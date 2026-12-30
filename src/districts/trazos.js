import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { floor, hypot, max, min } from '../core/network.js';
import { localObstacle } from '../core/roam.js';
import { quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { site } from './campo.js';

// Long things drawn as one line: walls, railings, parapets, canopies and the
// bands of a front. Everything is in absolute heights and neighbouring pieces
// share their ends, mitred at the corners, so that nothing goes up in steps.
// A path is a list of [x, z, ...]; r is the distance to its right-hand side
// (its left-hand side with side = -1) seen in the direction of travel.
function trace(points, side = 1, closed = false) {
  const p = closed ? [...points, points[0]] : points, n = p.length, s = [0], dir = [], nor = [];
  for (let i = 1; i < n; i++) { const u = p[i][0] - p[i - 1][0], v = p[i][1] - p[i - 1][1], d = hypot(u, v) || 1e-6; dir.push([u / d, v / d]); s.push(s[i - 1] + d) }
  for (let i = 0; i < n; i++) {
    const a = dir[i - 1] || (closed ? dir[n - 2] : dir[0]), b = dir[i] || (closed ? dir[0] : dir[n - 2]), k = max(.35, 1 + a[0] * b[0] + a[1] * b[1]);
    nor.push([-(a[1] + b[1]) / k * side, (a[0] + b[0]) / k * side])
  }
  const L = s[n - 1], seg = t => { let i = 0; while (i < n - 2 && s[i + 1] <= t + 1e-6) i++; return i };
  const at = (t, r = 0, i = seg(t)) => { const f = max(0, min(1, (t - s[i]) / (s[i + 1] - s[i] || 1))), a = nor[i], b = nor[i + 1]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f + (a[0] + (b[0] - a[0]) * f) * r, p[i][1] + (p[i + 1][1] - p[i][1]) * f + (a[1] + (b[1] - a[1]) * f) * r] };
  // A column of the points interpolated along the path.
  const value = (t, c) => { const i = seg(t), f = (t - s[i]) / (s[i + 1] - s[i] || 1); return p[i][c] + (p[i + 1][c] - p[i][c]) * f };
  const light = i => { const [u, v] = dir[i]; return .8 + .2 * max(0, u * side * .9 - v * side * .2) + .06 * Math.abs(v) };
  const Y = (y, t) => typeof y === 'function' ? y(t) : y;
  const T = { p, s, L, at, seg, value, side, angle: i => Math.atan2(dir[i][1], dir[i][0]), point: (t, y, r = 0, i) => { const q = at(t, r, i); return [q[0], Y(y, t), q[1]] } };
  // Upright and level strips between a and b, which must lie on one stretch.
  T.wall = (a, b, y0, y1, color, r = 0, f = 1) => { const i = seg((a + b) / 2), k = light(i) * f; quad(T.point(a, y0, r, i), T.point(b, y0, r, i), T.point(b, y1, r, i), T.point(a, y1, r, i), color, k) };
  T.flat = (a, b, y, r, R, color, f = 1.05) => { const i = seg((a + b) / 2); quad(T.point(a, y, r, i), T.point(b, y, r, i), T.point(b, y, R, i), T.point(a, y, R, i), color, f) };
  T.slope = (a, b, y, r, Y1, R, color, f = 1) => { const i = seg((a + b) / 2); quad(T.point(a, y, r, i), T.point(b, y, r, i), T.point(b, Y1, R, i), T.point(a, Y1, R, i), color, f) };
  T.cheek = (t, y0, y1, r, R, color, f = .85, i = seg(t)) => quad(T.point(t, y0, r, i), T.point(t, y0, R, i), T.point(t, y1, R, i), T.point(t, y1, r, i), color, f);
  // A solid of rectangular section along the path.
  T.bar = (a, b, y0, y1, r, R, color, ends) => { T.wall(a, b, y0, y1, color, R); T.wall(a, b, y0, y1, color, r, .84); T.flat(a, b, y1, r, R, color); if (ends) { T.cheek(a, y0, y1, r, R, color, .9, seg((a + b) / 2)); T.cheek(b, y0, y1, r, R, color, .9, seg((a + b) / 2)) } };
  T.pane = (a, b, y0, y1, id, n, m, color, r = 0, seed = 0) => { const i = seg((a + b) / 2), k = light(i); sheet(T.point(a, y0, r, i), T.point(b, y0, r, i), T.point(b, y1, r, i), T.point(a, y1, r, i), id, n, m, color, k, false, seed) };
  // Pieces of at most `step` metres that never straddle a corner. fn(a, b, detail, k)
  T.run = (from, to, step, fn) => {
    let k = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = max(from, s[i]), b = min(to, s[i + 1]), m = Math.ceil((b - a) / step - 1e-3);
      if (b - a < .02) continue;
      for (let j = 0; j < m; j++) { const A = a + (b - a) * j / m, B = a + (b - a) * (j + 1) / m, q = at((A + B) / 2), o = k++; site(q[0], q[1], detail => fn(A, B, detail, o)) }
    }
  };
  // What stops cars and walkers along it.
  T.solid = (from, to, r, R, type = 'wall') => { for (let i = 0; i < n - 1; i++) { const a = max(from, s[i]), b = min(to, s[i + 1]); if (b - a > .05) localObstacle([...at(a, r, i), ...at(b, r, i), ...at(b, R, i), ...at(a, R, i)], type) } };
  return T
}
// Height of the ground along a path, smoothed over `reach` metres either way.
function ground(T, reach = 9, r = 0) {
  const n = max(1, Math.round(T.L / 3)), raw = [], out = [];
  for (let i = 0; i <= n; i++) raw.push(elevation(...T.at(T.L * i / n, r)));
  const w = Math.round(reach / 3);
  for (let i = 0; i <= n; i++) { let t = 0, c = 0; for (let j = max(0, i - w); j <= min(n, i + w); j++) { t += raw[j]; c++ } out.push(t / c) }
  return t => { const q = max(0, min(n - 1e-6, t / T.L * n)), i = floor(q); return out[i] + (out[i + 1] - out[i]) * (q - i) }
}
const plus = (f, h) => typeof f === 'number' ? f + h : t => f(t) + h;

// Masonry wall with coping. top: number or function of the distance.
function wall(points, { side = 1, h = 2, top, w = .22, color = 0xe9e4d8, cap = 0xcfc8b8, foot = -.8, solid = true, base, piers = 0, coping = .08, reach = 9 } = {}) {
  const T = trace(points, side), G = ground(T, reach), Y = top ?? plus(G, h), F = t => G(t) + foot;
  T.run(0, T.L, 9, (a, b, detail) => {
    T.bar(a, b, F, plus(Y, -coping), -w / 2, w / 2, color, true);
    if (coping) T.bar(a, b, plus(Y, -coping), Y, -w / 2 - .05, w / 2 + .05, cap, true);
    if (base) for (const r of [-w / 2 - .02, w / 2 + .02]) T.wall(a, b, F, plus(G, base[0]), base[1], r);
    if (piers && detail) for (let t = Math.ceil(a / piers) * piers; t < b; t += piers) T.bar(max(a, t - .17), min(b, t + .17), F, plus(Y, .06), -w / 2 - .06, w / 2 + .06, color, true)
  });
  if (solid) T.solid(0, T.L, -w / 2, w / 2);
  return T
}
// Fence: posts, a low plinth, and rails, bars or mesh between them.
function fence(points, { side = 1, h = 1.6, top, plinth = 0, plinthColor = 0xd8d2c4, color = 0x9ba3a3, kind = 'bars', every = 2.5, solid = true, reach = 9, rows = 4, base } = {}) {
  const T = trace(points, side), G = base === undefined ? ground(T, reach) : () => base, P = plus(G, plinth), Y = top ?? plus(P, h);
  T.run(0, T.L, every, (a, b, detail) => {
    if (plinth) { T.bar(a, b, plus(G, -.8), P, -.12, .12, plinthColor, true) }
    const i = T.seg((a + b) / 2);
    T.bar(a, min(b, a + .07), plus(P, -.1), plus(Y, .04), -.035, .035, color, true);
    T.wall(a, b, plus(Y, -.05), Y, color); T.flat(a, b, Y, -.025, .025, color);
    if (kind === 'rails') { for (let k = 1; k <= rows; k++) { const y = plus(P, h * (k - .5) / (rows + .5)); T.wall(a, b, y, plus(y, detail ? .05 : .07), color) } }
    else {
      T.wall(a, b, plus(P, .1), plus(P, .15), color);
      const row = kind === 'mesh' ? 70 : 64, n = max(1, Math.round((b - a) / (kind === 'mesh' ? 1.4 : .9)));
      if (kind === 'solid') T.wall(a + .07, b, plus(P, .15), plus(Y, -.05), color, 0, .92);
      else if (kind === 'mesh') { if (detail) for (let k = 1; k < 5; k++) T.wall(a, b, plus(P, .1 + (h - .15) * k / 5), plus(P, .118 + (h - .15) * k / 5), color); if (detail) for (let k = 1; k < 10; k++) { const t = a + (b - a) * k / 10; T.wall(t - .008, t + .008, plus(P, .1), plus(Y, -.05), color) } }
      else if (detail) hub.front(T.point(a, plus(P, .12), 0, i), T.point(b, plus(P, .12), 0, i), T.point(b, plus(Y, -.04), 0, i), T.point(a, plus(Y, -.04), 0, i), row, n, 1, .8);
      else for (let t = a + .5; t < b; t += .5) T.wall(t, t + .05, plus(P, .12), plus(Y, -.04), color)
    }
  });
  if (solid) T.solid(0, T.L, -.1, .1);
  return T
}

export { ID, trace, ground, plus, wall, fence };
