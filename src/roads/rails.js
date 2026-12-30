import { elevation } from '../core/terrain.js';
import { DATA } from './raildata.js';
import { segments } from '../core/network.js';
import { localObstacle } from '../core/roam.js';

// Railways of the map: the line from Algeciras to Los Barrios and San Roque,
// with its station tracks, those of the port and that of Tangier. Alignments
// from OpenStreetMap (through Overture), except the one of Tangier, which goes
// on from the platforms and is approximate. The ground is not touched: the
// track lies on it, on banks where it dips, on bridges over the roads that
// pass below and in a gallery under the motorway. Levels are estimated.
const { abs, ceil, floor, hypot, max, min } = Math;
const LOOSE = .42, FLUSH = .07, STEP = 4;

function sample(flat) {
  let p = [];
  for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
  p = p.flatMap((a, i) => { const b = p[i + 1]; return !b ? [a] : [...(i ? [] : [a]), [a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] });
  const out = [{ x: p[0][0], z: p[0][1] }];
  let run = 0, next = STEP;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], u = p[i][0] - a, v = p[i][1] - b, d = hypot(u, v);
    while (next <= run + d) { const t = (next - run) / d; out.push({ x: a + u * t, z: b + v * t }); next += STEP }
    run += d
  }
  return out
}
// Where the streets of the map cut a line.
function cuts(pts) {
  const out = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = min(x0, p.x); x1 = max(x1, p.x); z0 = min(z0, p.z); z1 = max(z1, p.z) }
  const parts = [];
  for (let i = 0; i < pts.length - 1; i += 16) {
    const q = { from: i, to: min(pts.length - 1, i + 16), x: Infinity, z: Infinity, X: -Infinity, Z: -Infinity };
    for (let k = i; k < q.to; k++) { const p = pts[k]; q.x = min(q.x, p.x); q.X = max(q.X, p.x); q.z = min(q.z, p.z); q.Z = max(q.Z, p.z) }
    parts.push(q)
  }
  for (const s of segments) {
    if (s.route.structure || s.route.lane || max(s.x, s.X) < x0 || min(s.x, s.X) > x1 || max(s.z, s.Z) < z0 || min(s.z, s.Z) > z1) continue;
    const mx = (s.x + s.X) / 2, mz = (s.z + s.Z) / 2, r = s.d + .01;
    for (const q of parts) if (mx > q.x - r && mx < q.X + r && mz > q.z - r && mz < q.Z + r) for (let i = q.from; i < q.to; i++) {
      const a = pts[i], b = pts[i + 1], u = b.x - a.x, v = b.z - a.z, X = s.X - s.x, Z = s.Z - s.z, k = u * Z - v * X;
      if (abs(a.x - (s.x + s.X) / 2) > s.d || abs(a.z - (s.z + s.Z) / 2) > s.d || abs(k) < .001 * s.d * STEP) continue;
      const t = ((s.x - a.x) * Z - (s.z - a.z) * X) / k, f = ((s.x - a.x) * v - (s.z - a.z) * u) / k;
      if (t < 0 || t >= 1 || f < 0 || f >= 1) continue;
      out.push({ s: (i + t) * STEP, x: a.x + u * t, z: a.z + v * t, dx: X / s.d, dz: Z / s.d, road: s, slant: min(3, 1 / max(.34, abs(k) / (s.d * STEP))) })
    }
  }
  return out.sort((a, b) => a.s - b.s)
}
// over: roads crossed by a bridge, [x, z]; tunnels: ranges under ground, by
// distance or [x, z]; level: metres at the start with the rails on the ground;
// flush: rails set in the paving; grade: the steepest slope allowed.
function lay(id, flat, { over = [], tunnels: ranges = [], level = 0, flush = false, grade = .025, start = null, still = false } = {}) {
  const pts = sample(flat), n = pts.length, crossings = [], low = new Array(n), kind = new Array(n).fill(flush ? 'flush' : 'loose');
  for (let i = 0; i < n; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1, p = pts[i];
    p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l;
    p.g = elevation(p.x, p.z);
    low[i] = max(p.g, elevation(p.x - p.dz * 2.6, p.z + p.dx * 2.6), elevation(p.x + p.dz * 2.6, p.z - p.dx * 2.6)) + (flush ? FLUSH : LOOSE);
    if (low[i] < 1.3 && !flush) { low[i] = 2.6; kind[i] = 'bridge' }
  }
  const place = q => { if (!Array.isArray(q)) return q; let d = Infinity, s = 0; pts.forEach((p, i) => { const e = hypot(p.x - q[0], p.z - q[1]); if (e < d) { d = e; s = i * STEP } }); return s };
  const tunnels = ranges.map(r => r.map(place));
  for (let i = 0; i * STEP < level; i++) { kind[i] = 'crossing'; low[i] = pts[i].g + .1 }
  for (const c of cuts(pts)) {
    const bridge = over.some(([x, z]) => hypot(x - c.x, z - c.z) < 34), half = (c.road.w / 2 + (bridge ? 3.5 : 1)) * c.slant, k = c.s / STEP;
    if (tunnels.some(([a, b]) => c.s > a && c.s < b)) continue;
    for (let i = max(0, floor(k - half / STEP)); i <= min(n - 1, ceil(k + half / STEP)); i++) {
      if (bridge) { kind[i] = 'bridge'; low[i] = max(low[i], elevation(c.x, c.z) + 6.5) }
      else { if (kind[i] === 'loose') kind[i] = 'crossing'; low[i] = max(pts[i].g, low[i] - LOOSE) + FLUSH }
    }
    if (!bridge) crossings.push(c)
  }
  // Two bridges with hardly a gap between them are one.
  for (let i = 1, last = -99; i < n; i++) if (kind[i] === 'bridge') { if (i - last < 9) for (let j = last + 1; j < i; j++) kind[j] = 'bridge'; last = i }
  for (const [a, b] of tunnels) for (let i = ceil(a / STEP); i <= b / STEP; i++) { low[i] = -Infinity; kind[i] = 'tunnel' }
  if (start !== null) low[0] = start;
  const y = low.slice(), G = grade * STEP;
  for (let r = 0; r < 3; r++) {
    for (let i = 1; i < n; i++) y[i] = max(y[i], y[i - 1] - G);
    for (let i = n - 2; i >= 0; i--) y[i] = max(y[i], y[i + 1] - G);
    const m = y.slice(), R = flush ? 2 : 8;
    for (let i = 0; i < n; i++) { let t = 0, w = 0; for (let j = max(0, i - R); j <= min(n - 1, i + R); j++) { t += m[j]; w++ } y[i] = max(low[i], t / w) }
  }
  pts.forEach((p, i) => { p.s = i * STEP; p.y = y[i]; p.kind = kind[i] });
  const length = (n - 1) * STEP;
  return {
    id, pts, crossings, length, flush, tunnels, still,
    // Beyond either end the track goes straight on.
    pose(s, out = {}) {
      const k = max(0, min(n - 1.0001, s / STEP)), i = floor(k), t = k - i, a = pts[i], b = pts[i + 1], e = s < 0 ? s : s > length ? s - length : 0;
      out.dx = (b.x - a.x) / STEP; out.dz = (b.z - a.z) / STEP;
      out.x = a.x + (b.x - a.x) * t + out.dx * e; out.z = a.z + (b.z - a.z) * t + out.dz * e; out.y = a.y + (b.y - a.y) * t;
      return out
    },
    nearest(x, z) { let d = Infinity, s = 0; for (const p of pts) { const q = hypot(p.x - x, p.z - z); if (q < d) { d = q; s = p.s } } return { s, d } }
  }
}
// At Algeciras it starts on the northern track of districts/estacionhospital.js
// and runs with it to the single line, 410 m to the west.
const yardTrack = Array.from({ length: 42 }, (_, i) => { const s = i * 10, t = max(0, min(1, (s - 200) / 120)), w = -9 + 21 * t * t * (3 - 2 * t); return [-833 - .9928 * s - .1197 * w, 380 - .1197 * s + .9928 * w] }).flat();
const main = lay('main', [...yardTrack, ...DATA.MAIN.slice(DATA.MAIN.findIndex((v, i) => i % 2 === 0 && v < -1300))], {
  over: [[-2601, 148], [-2621, 155], [-2892, -3082], [-1982, -4789], [-1967, -4797], [-299, -6061], [483, -6901]],
  tunnels: [[[-2141, 42], [-2211, 14]]], level: 204, grade: .03
});
// Tracks where nothing runs: their crossings share the barriers beside them.
const siding = (id, o) => lay(id, DATA[id], { still: true, ...o });
const yard = lay('yard', DATA.YARD, { flush: true });
const lines = [main, yard, siding('SPUR', { flush: true }), siding('ROQUE1'), siding('ROQUE2')];
// Tangier: straight on from the platforms of tangerville.js to a tunnel in the
// hill; a second track joins it from the platform beside.
const o = [3718, 17714], L = hypot(204, 354), u = 204 / L, v = 354 / L, P = (t, s) => [o[0] + u * t + v * s, o[1] + v * t - u * s];
const tangier = lay('tangier', [...P(6, 23.2), ...P(330, 23.2), ...P(1300, 23.2)], { grade: .03, tunnels: [[1204, 1300]] });
lines.push(tangier, lay('tangier2', [...P(330, 13), ...P(400, 13.4), ...P(470, 17), ...P(540, 21.5), ...P(610, 23.2)], { grade: .03, still: true }));

// Nothing is planted, parked or built on the tracks by what is loaded after
// this: the strip stops no one (disabled), but whoever looks for a clear spot
// finds it taken.
for (const { pts } of lines) for (let i = 0; i + 1 < pts.length; i += 4) {
  const a = pts[i], b = pts[min(pts.length - 1, i + 4)], w = 3.4;
  if ([a, pts[min(pts.length - 1, i + 2)], b].some(p => p.kind === 'tunnel' || p.kind === 'crossing' || p.kind === 'bridge')) continue;
  localObstacle([a.x + a.dz * w, a.z - a.dx * w, b.x + b.dz * w, b.z - b.dx * w, b.x - b.dz * w, b.z + b.dx * w, a.x - a.dz * w, a.z + a.dx * w], 'wall').disabled = true
}

export { lines, main, tangier, yard };
