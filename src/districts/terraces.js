import { elevations, elevation, gridDepth, gridWidth } from '../core/terrain.js';
import { abs, floor, hypot, max, min, sin } from '../core/network.js';
import { quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { site } from './campo.js';

// Made ground: banks, ramps, sunk courts and raised terraces that the six-metre
// relief cannot hold. A plan is a list of rectangles in the axes of a building
// (s along it, w across), each with its height: a number or a function of s
// and w. The relief goes just under them, and they are drawn with clean edges.
// O: origin; U: unit vector of s. w grows to the right of s seen from above.
function terraces(O, U, patches) {
  const V = [-U[1], U[0]], angle = Math.atan2(U[1], U[0]);
  const at = (s, w) => [O[0] + U[0] * s + V[0] * w, O[1] + U[1] * s + V[1] * w];
  const into = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * V[0] + (z - O[1]) * V[1]];
  const height = (p, s, w) => typeof p.h === 'function' ? p.h(s, w) : p.h;
  const over = (s, w) => patches.find(p => s >= p.s[0] && s <= p.s[1] && w >= p.w[0] && w <= p.w[1]);
  const natural = new Map();
  const ground = (x, z) => elevation(x, z);
  // Height of the made ground, or of the relief outside it.
  const surface = (s, w) => { const p = over(s, w); return p ? height(p, s, w) : ground(...at(s, w)) };
  {
    const ends = patches.flatMap(p => p.s.flatMap(s => p.w.map(w => at(s, w))));
    const X0 = min(...ends.map(e => e[0])), X1 = max(...ends.map(e => e[0])), Z0 = min(...ends.map(e => e[1])), Z1 = max(...ends.map(e => e[1]));
    for (let j = max(0, floor((Z0 + 9240) / 6)); j <= min(gridDepth - 1, (Z1 + 9240) / 6 + 1); j++) for (let i = floor((X0 + 10560) / 6); i <= (X1 + 10560) / 6 + 1; i++) {
      const x = i * 6 - 10560, z = j * 6 - 9240, [s, w] = into(x, z);
      if (!over(s, w)) continue;
      // The lowest made ground that the triangles of this node can reach.
      let low = Infinity;
      for (let a = -5; a <= 5; a += 2.5) for (let b = -5; b <= 5; b += 2.5) {
        const [S, W] = into(x + a, z + b), p = over(S, W);
        low = min(low, p ? height(p, S, W) - (p.sink ?? .14) : ground(x + a, z + b))
      }
      natural.set(j * gridWidth + i, Math.round(low * 20))
    }
    for (const [k, v] of natural) elevations[k] = v
  }
  const shade = (i, j) => .95 + .1 * abs(sin(i * 12.99 + j * 78.23) * 43758.5 % 1);
  function draw(detail) {
    for (const p of patches) {
      if (p.hidden) continue;
      const flat = typeof p.h !== 'function', step = p.step || (flat ? 60 : 2), ds = p.s[1] - p.s[0], dw = p.w[1] - p.w[0];
      const n = max(1, Math.ceil(ds / step)), m = max(1, Math.ceil(dw / step)), y = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) y.push(height(p, p.s[0] + ds * i / n, p.w[0] + dw * j / m));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = p.s[0] + ds * i / n, b = p.s[0] + ds * (i + 1) / n, c = p.w[0] + dw * j / m, d = p.w[0] + dw * (j + 1) / m, k = i * (m + 1) + j;
        const A = [a, y[k], c], B = [b, y[k + m + 1], c], C = [b, y[k + m + 2], d], D = [a, y[k + 1], d], f = p.grass ? shade(i, j) : 1;
        if ((i + j) % 2) { tri(A, B, C, p.color, f); tri(A, C, D, p.color, f) } else { tri(A, B, D, p.color, f); tri(B, C, D, p.color, f) }
      }
      if (detail && p.joints) for (let s = p.s[0] + p.joints; s < p.s[1]; s += p.joints) { const Y = w => height(p, s, w) + .012; quad([s - .02, Y(p.w[0]), p.w[0]], [s + .02, Y(p.w[0]), p.w[0]], [s + .02, Y(p.w[1]), p.w[1]], [s - .02, Y(p.w[1]), p.w[1]], 0x8f8b81) }
    }
  }
  // A wall between two points whose foot and top follow functions or numbers.
  function wall(s0, w0, s1, w1, foot, top, color, light = 1, thick = 0) {
    const n = max(1, Math.round(hypot(s1 - s0, w1 - w0) / 2)), F = (f, s, w) => typeof f === 'function' ? f(s, w) : f, d = hypot(s1 - s0, w1 - w0), u = (s1 - s0) / d, v = (w1 - w0) / d, r = thick / 2;
    for (let i = 0; i < n; i++) {
      const a = [s0 + (s1 - s0) * i / n, w0 + (w1 - w0) * i / n], b = [s0 + (s1 - s0) * (i + 1) / n, w0 + (w1 - w0) * (i + 1) / n];
      const fa = F(foot, ...a), fb = F(foot, ...b), ta = F(top, ...a), tb = F(top, ...b);
      if (ta - fa < .03 && tb - fb < .03) continue;
      for (const e of thick ? [-r, r] : [0]) quad([a[0] - v * e, fa, a[1] + u * e], [b[0] - v * e, fb, b[1] + u * e], [b[0] - v * e, tb, b[1] + u * e], [a[0] - v * e, ta, a[1] + u * e], color, light);
      if (thick) quad([a[0] + v * r, ta, a[1] - u * r], [b[0] + v * r, tb, b[1] - u * r], [b[0] - v * r, tb, b[1] + u * r], [a[0] - v * r, ta, a[1] + u * r], color, light * 1.1)
    }
  }
  // `fn` may be a generator: large works are then built in several steps.
  const place = fn => site(O[0], O[1], function* (detail) {
    let steps, done = false;
    localFrame(O[0], O[1], angle, () => { steps = fn(detail) });
    while (steps?.next && !done) {
      localFrame(O[0], O[1], angle, () => { done = steps.next().done });
      if (!done) yield
    }
  });
  return { at, into, over, surface, draw, wall, place, angle, O, U }
}

export { terraces };
