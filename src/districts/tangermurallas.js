import { elevation } from '../core/terrain.js';
import { atan2, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { box, quad } from '../scene/world.js';
import { painted, panel, site } from './tangerkit.js';
import { roadGap } from './tangersuelo.js';

// The walls of the medina and the kasbah as one line of stone: every stretch
// shares its ends with the next, the parapet has its own height and the foot
// goes down to the ground on the outside. Traced in OpenStreetMap; look taken
// by eye from the spherical photographs of the place de la Kasbah in Google
// Maps. Heights are approximate.
const rnd = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
const SAND = 0xd5c3a0, DARK = 0xb9a683;

// Lime render worn down to the rubble below, with the holes of the scaffolds.
const rubble = seed => painted(c => {
  const shade = (k, l) => `hsl(${k + 4 * rnd(seed, l)},${24 + 10 * rnd(l, seed)}%,${l}%)`;
  c.fillStyle = shade(39, 70); c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 11) for (let x = -10 * rnd(y, seed); x < 256;) {
    const w = 11 + 16 * rnd(x + seed, y), worn = rnd(floor(x / 42) + seed * 5, floor(y / 36)) + y / 620;
    if (worn > .52) { c.fillStyle = shade(36, 56 + 17 * rnd(y, x + seed)); c.beginPath(); c.ellipse(x + w / 2, y + 5.5, w / 2 - .8, 4.7, 0, 0, 7); c.fill() }
    x += w
  }
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${rnd(i, seed) < .5 ? '120,104,78' : '238,226,198'},.13)`; c.beginPath(); c.ellipse(256 * rnd(i, 1 + seed), 256 * rnd(i, 2 + seed), 14 + 34 * rnd(i, 3), 8 + 20 * rnd(i, 4), 0, 0, 7); c.fill() }
  for (let i = 0; i < 3; i++) for (const y of [60, 132]) { c.fillStyle = '#5b4f3c'; c.fillRect(34 + i * 84, y + 8 * rnd(i, y), 5, 6) }
  c.fillStyle = 'rgba(94,80,56,.35)'; c.fillRect(0, 238, 256, 18); c.fillStyle = 'rgba(248,238,214,.4)'; c.fillRect(0, 0, 256, 5)
});
export const STONES = [rubble(1), rubble(2), rubble(3)];
const DEEP = 8;

// lines: x, z, x, z… cut(x, z) says where a street or a gate goes through.
export function rampart(lines, cut, { rise = 5.8, thick = 1.7, merlons = true } = {}) {
  for (const p of lines) {
    const pts = [];
    for (let i = 0; i < p.length; i += 2) {
      if (!i) { pts.push([p[0], p[1]]); continue }
      const x = p[i - 2], z = p[i - 1], n = max(1, Math.ceil(hypot(p[i] - x, p[i + 1] - z) / 5.5));
      for (let k = 1; k <= n; k++) pts.push([x + (p[i] - x) * k / n, z + (p[i + 1] - z) * k / n])
    }
    const N = pts.length, closed = hypot(pts[0][0] - pts[N - 1][0], pts[0][1] - pts[N - 1][1]) < .5;
    const around = i => closed ? (i + N - 1) % (N - 1) : max(0, min(N - 1, i));
    const side = pts.map((_, i) => {
      const a = pts[closed ? around(i - 1) : max(0, i - 1)], b = pts[closed ? around(i + 1) : min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l * thick / 2, (b[0] - a[0]) / l * thick / 2]
    });
    // The parapet follows the higher side of the ground, eased along the wall.
    let top = pts.map(([x, z], i) => max(...[-3, 0, 3].map(o => elevation(x + side[i][0] * o, z + side[i][1] * o))) + rise);
    for (let r = 0; r < 3; r++) top = top.map((y, i) => (top[around(i - 1)] + 2 * y + top[around(i + 1)]) / 4);
    for (let i = 1; i < N; i++) {
      const [x, z] = pts[i - 1], [X, Z] = pts[i], l = hypot(X - x, Z - z);
      if (l < .2 || [.1, .5, .9].some(t => cut(x + (X - x) * t, z + (Z - z) * t)) || [.1, .5, .9].some(t => roadGap(x + (X - x) * t, z + (Z - z) * t) < 1.4) || elevation(x, z) < .8) continue;
      const y = top[i - 1], Y = top[i], g = min(elevation(x + side[i][0] * 4, z + side[i][1] * 4), elevation(x - side[i][0] * 4, z - side[i][1] * 4), elevation(x, z), elevation(X, Z)) - 1.2;
      const P = (k, s, h) => { const q = k ? pts[i] : pts[i - 1], o = side[k ? i : i - 1]; return [q[0] + o[0] * s, h, q[1] + o[1] * s] };
      for (const s of [-1, 1]) {
        const [a, b] = s > 0 ? [0, 1] : [1, 0], H = k => k ? Y : y;
        panel(STONES[floor(3 * rnd(i, x))], P(a, s, H(a) - DEEP), P(b, s, H(b) - DEEP), P(b, s, H(b)), P(a, s, H(a)), 3600)
      }
      site((x + X) / 2, (z + Z) / 2, detail => {
        quad(P(0, -1, y), P(1, -1, Y), P(1, 1, Y), P(0, 1, y), SAND, 1.05);
        if (g < min(y, Y) - DEEP) for (const s of [-1, 1]) quad(P(0, s, g), P(1, s, g), P(1, s, Y - DEEP), P(0, s, y - DEEP), DARK, .9);
        // Ends at a gate or a street.
        for (const k of [0, 1]) { const h = k ? Y : y; quad(P(k, -1, g), P(k, 1, g), P(k, 1, h), P(k, -1, h), SAND, .85) }
        if (!merlons || !detail && l < 3) return;
        const a = atan2(Z - z, X - x), n = max(1, floor(l / 1.75));
        for (let m = 0; m < n; m++) { const t = (m + .5) / n, q = [x + (X - x) * t + side[i][0] * .6, z + (Z - z) * t + side[i][1] * .6]; box(q[0], y + (Y - y) * t - .1, q[1], .98, 1.05, .62, SAND, a) }
      });
      solidBox((x + X) / 2, (z + Z) / 2, l, thick, atan2(Z - z, X - x))
    }
  }
}
// A tower on its own ring, of the same stone.
export function bastion(ring, rise, merlons = true) {
  const n = ring.length / 2, pts = Array.from({ length: n }, (_, i) => [ring[2 * i], ring[2 * i + 1]]), y = max(...pts.map(q => elevation(...q))) + rise, g = min(...pts.map(q => elevation(...q))) - 1;
  const cx = pts.reduce((s, q) => s + q[0], 0) / n, cz = pts.reduce((s, q) => s + q[1], 0) / n;
  pts.forEach(([x, z], i) => {
    const [X, Z] = pts[(i + 1) % n], l = hypot(X - x, Z - z), m = max(1, Math.round(l / 6)), a = atan2(Z - z, X - x);
    for (let k = 0; k < m; k++) {
      const p = t => [x + (X - x) * t / m, z + (Z - z) * t / m], [A, B] = [p(k), p(k + 1)], h = max(g, y - DEEP * 1.2);
      panel(STONES[(i + k) % 3], [A[0], h, A[1]], [B[0], h, B[1]], [B[0], y, B[1]], [A[0], y, A[1]], 3600)
    }
    site(cx, cz, () => {
      quad([x, g, z], [X, g, Z], [X, max(g, y - DEEP * 1.2), Z], [x, max(g, y - DEEP * 1.2), z], DARK, .9);
      if (i > 1) quad([pts[0][0], y - .5, pts[0][1]], [pts[i - 1][0], y - .5, pts[i - 1][1]], [x, y - .5, z], [x, y - .5, z], SAND, 1);
      if (merlons) for (let k = floor(l / 1.75), j = 0; j < k; j++) { const t = (j + .5) / k; box(x + (X - x) * t + (cx - x) * .02, y - .1, z + (Z - z) * t + (cz - z) * .02, .98, 1.05, .62, SAND, a) }
    });
    solidBox((x + X) / 2, (z + Z) / 2, l, .8, a)
  });
  return y
}
