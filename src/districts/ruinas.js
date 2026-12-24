import { cos, floor, hypot, max, sin, atan2 } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { solidBox } from '../core/roam.js';
import { add, quad } from '../scene/world.js';

// A broken wall of rubble from (x, z) to (X, Z): the top rises and falls and
// some stretches are gone. low and high are the least and greatest heights.
const luck = (a, b = 0) => { const v = sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - floor(v) };
export function ruin(x, z, X, Z, { low = .4, high = 1.8, thick = .8, gap = .12, tones = [0xa89a7c, 0x9b8d70, 0xb6a98a] } = {}) {
  const L = hypot(X - x, Z - z), n = max(1, Math.ceil(L / 2.6)), u = (X - x) / L, v = (Z - z) / L, a = atan2(v, u), w = thick / 2;
  const top = k => { const r = luck(x + u * k * L / n, z + v * k * L / n); return low + (high - low) * r * r };
  for (let k = 0; k < n; k++) {
    const s = k * L / n, e = s + L / n, mx = x + u * (s + e) / 2, mz = z + v * (s + e) / 2;
    if (luck(mz, mx) < gap) continue;
    const h0 = top(k), h1 = top(k + 1), hm = (h0 + h1) / 2 + .35 * (luck(mx, 3) - .5), tone = tones[floor(luck(mx, mz) * tones.length)];
    add(mx, mz, detail => {
      const g = elevation(mx, mz), p = (t, o, y) => { const px = x + u * t - v * o, pz = z + v * t + u * o; return [px, y < 0 ? -.8 : elevation(px, pz) - g + y, pz] };
      const cuts = detail ? [[s, h0], [(s + e) / 2, hm], [e, h1]] : [[s, h0], [e, h1]];
      for (let i = 1; i < cuts.length; i++) {
        const [A, H] = cuts[i - 1], [B, K] = cuts[i];
        quad(p(A, w, -1), p(B, w, -1), p(B, w, K), p(A, w, H), tone, .95);
        quad(p(B, -w, -1), p(A, -w, -1), p(A, -w, H), p(B, -w, K), tone, .8);
        quad(p(A, w, H), p(B, w, K), p(B, -w, K), p(A, -w, H), tone, 1.12)
      }
      for (const [t, h] of [[s, h0], [e, h1]]) quad(p(t, -w, -1), p(t, w, -1), p(t, w, h), p(t, -w, h), tone, .88)
    });
    if ((h0 + h1) / 2 > .35) solidBox(mx, mz, L / n, thick, a, 'wall')
  }
}
