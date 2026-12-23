import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, quad } from '../scene/world.js';
import { beam, block, face, tube } from '../scene/monument.js';
import { blockedAt } from '../scene/vegetation.js';
import { luck, roadGap, site } from './campo.js';

// The pieces of heavy plant: vessels, columns, chimneys, coolers, pipe racks
// and tanks. industria.js and fabricas.js place them. Bodies go to the one
// mesh of the landmarks; site() adds what is only seen from the street.
const STEEL = 0x9ba1a0, PALE = 0xc9ccc8, CREAM = 0xe9e5d8, GREY = 0x959c9b, PIPES = [0xc3c6c1, 0xa8adab, 0xb9a27a, 0x8d9694, 0xd8d6cb, 0x9b6a4a];
const ground = (x, z) => elevation(x, z) - .4;

// ---------------------------------------------------------------------- pieces
const rail = (x, y, z, r, detail) => { // guard rail round a platform
  if (!detail || low) return;
  const n = max(8, Math.round(r * 1.2));
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n, b = a + 2 * PI / n, A = [x + r * cos(a), z + r * sin(a)], B = [x + r * cos(b), z + r * sin(b)];
    for (const h of [.55, 1.05]) quad([A[0], y + h, A[1]], [B[0], y + h, B[1]], [B[0], y + h + .06, B[1]], [A[0], y + h + .06, A[1]], 0xd8c35a);
    quad([A[0], y, A[1]], [A[0] + .06, y, A[1] + .06], [A[0] + .06, y + 1.1, A[1] + .06], [A[0], y + 1.1, A[1]], 0xd8c35a)
  }
};
const lampAt = (x, y, z) => block(x, y, z, .5, .4, .5, 0xffdc9a, 0, 1);
const red = (x, y, z) => block(x, y, z, .8, .8, .8, 0xff3a22, 0, 1);
function pipe(a, b, r, c) { // six-sided, any direction
  const d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, w = b.map((v, i) => (v - a[i]) / d), h = hypot(w[0], w[2]);
  const s = h > .01 ? [w[2] / h, 0, -w[0] / h] : [1, 0, 0], t = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]];
  const at = (p, i) => { const q = i * PI / 3; return p.map((v, k) => v + r * (cos(q) * s[k] + sin(q) * t[k])) };
  for (let i = 0; i < 6; i++) face([at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], c)
}
function drum(a, b, r, c) { // horizontal vessel with dished ends on two saddles
  const n = 10, d = hypot(b[0] - a[0], b[2] - a[2]), u = (b[0] - a[0]) / d, v = (b[2] - a[2]) / d;
  const at = (s, q, i) => { const w = i * 2 * PI / n; return [a[0] + u * s - v * q * cos(w), a[1] + q * sin(w), a[2] + v * s + u * q * cos(w)] };
  for (const [s, q, S, Q] of [[-r * .5, r * .5, 0, r], [0, r, d, r], [d, r, d + r * .5, r * .5]]) for (let i = 0; i < n; i++) face([at(s, q, i), at(s, q, i + 1), at(S, Q, i + 1), at(S, Q, i)], c);
  for (const s of [-r * .5, d + r * .5]) face(Array.from({ length: n }, (_, i) => at(s, r * .5, i)), c);
  for (const s of [d * .2, d * .8]) block(a[0] + u * s, ground(a[0], a[2]), a[2] + v * s, .8, a[1] - ground(a[0], a[2]), r * 1.5, 0xa9a69b, atan2(v, u))
}
function column(x, z, r, h, c) {
  const y = ground(x, z), n = r > 1.6 ? 12 : 8;
  tube(x, y, z, r * 1.12, r * 1.05, 3, 0xa9a69b, n); tube(x, y + 3, z, r, r, h - 3 - r * .7, c, n); tube(x, y + h - r * .7, z, r, r * .45, r * .7, c, n);
  const step = max(6, h / 5), a = luck(x, z) * 6;
  for (let k = step; k < h - 2; k += step) { tube(x, y + k, z, r + 1.05, r + 1.05, .16, GREY, n); if (floor(k) % 2 || !low) lampAt(x + (r + 1) * cos(a), y + k + 1.4, z + (r + 1) * sin(a)) }
  pipe([x + (r + .5) * cos(a + 2), y + 2, z + (r + .5) * sin(a + 2)], [x + (r + .5) * cos(a + 2), y + h + .6, z + (r + .5) * sin(a + 2)], .22 + r * .06, PALE);
  pipe([x + (r + .5) * cos(a + 2), y + h + .6, z + (r + .5) * sin(a + 2)], [x, y + h - .2, z], .22 + r * .06, PALE);
  if (h > 38) red(x, y + h, z);
  solidCircle(x, z, r * 1.1, 'wall');
  site(x, z, detail => {
    for (let k = step; k < h - 2; k += step) rail(x, y + k + .16, z, r + 1, detail);
    if (detail) { const X = x + (r + .35) * cos(a), Z = z + (r + .35) * sin(a); for (const s of [-.25, .25]) box(X - s * sin(a), y, Z + s * cos(a), .06, h - 1, .06, 0xd8c35a); if (!low) for (let k = .6; k < h - 1; k += .9) box(X, y + k, Z, .05, .05, .5, 0xd8c35a, a) }
  })
}
function chimney(x, z, r, h, bands = 0, c = 0xc9c5ba) {
  const y = ground(x, z), n = 14, m = 8, R = t => r * (1 - .42 * t);
  for (let k = 0; k < m; k++) tube(x, y + h * k / m, z, R(k / m), R((k + 1) / m), h / m, bands && k > m - 4 ? k % 2 ? 0xb8402f : 0xe9e6dc : c, n, 0x2f2d2b);
  for (const t of h > 60 ? [.5, .97] : [.9]) { tube(x, y + h * t, z, R(t) + 1.1, R(t) + 1.1, .2, GREY, n); red(x + R(t) + .8, y + h * t + .3, z); red(x - R(t) - .8, y + h * t + .3, z); site(x, z, detail => rail(x, y + h * t + .2, z, R(t) + 1.05, detail)) }
  solidCircle(x, z, r, 'wall')
}
// Air coolers: a deck on legs, fans above and inclined bundles below.
function coolers(x, z, a, L, W, h) {
  const y = ground(x, z), u = cos(a), v = sin(a), at = (s, t) => [x + u * s - v * t, z + v * s + u * t], n = max(2, Math.round(L / 6));
  block(x, y + h, z, L, 1.5, W, PALE, a); block(x, y + h - .5, z, L + 1.6, .25, W + 1.8, GREY, a);
  for (let i = 0; i <= n; i++) for (const t of [-1, 1]) { const [X, Z] = at((i / n - .5) * L, t * W * .45); block(X, y, Z, .4, h, .4, GREY, a) }
  for (let i = 0; i < n; i++) { const [X, Z] = at(((i + .5) / n - .5) * L, 0); tube(X, y + h + 1.5, Z, min(L / n, W) * .43, min(L / n, W) * .46, .9, 0xb1b6b3, 10, 0x3f4547); if (i % 2) lampAt(...[at(((i + .5) / n - .5) * L, W * .55)].flatMap(([X, Z]) => [X, y + h - 1, Z])) }
  for (const t of [-.25, .1, .3]) { const A = at(-L / 2, t * W), B = at(L / 2, t * W); pipe([A[0], y + h * .55, A[1]], [B[0], y + h * .55, B[1]], .24, PIPES[floor(luck(x, t) * 6)]) }
  for (let i = 0; i < 2; i++) solidBox(...at((i ? .5 : -.5) * L, 0), 1, W, a, 'wall')
}
// Open structure of beams with drums on its floors and a zigzag of stairs.
function frame(x, z, a, L, W, floors, h = 5) {
  const y = ground(x, z), u = cos(a), v = sin(a), at = (s, t) => [x + u * s - v * t, z + v * s + u * t], H = floors * h, m = max(1, Math.round(L / 7));
  for (let i = 0; i <= m; i++) for (const t of [-.5, .5]) { const [X, Z] = at((i / m - .5) * L, t * W); block(X, y, Z, .45, H + .3, .45, 0xa29f93, a) }
  for (let k = 1; k <= floors; k++) {
    block(x, y + k * h, z, L + .5, .4, W + .5, 0x8d918e, a);
    for (const t of [-.52, .52]) { const A = at(-L / 2, t * W), B = at(L / 2, t * W); face([[A[0], y + k * h + .4, A[1]], [B[0], y + k * h + .4, B[1]], [B[0], y + k * h + .55, B[1]], [A[0], y + k * h + .55, A[1]]], 0xd8c35a); lampAt(...(k % 2 ? [A[0], y + k * h - .8, A[1]] : [B[0], y + k * h - .8, B[1]])) }
    if (k < floors + 1) { const q = luck(x + k, z), s = (q - .5) * L * .4; const A = at(s - L * .22, (luck(k, x) - .5) * W * .3), B = at(s + L * .22, (luck(k, x) - .5) * W * .3), r = min(1.5, h * .3); q < .5 ? tube(...[at(s, 0)].flatMap(([X, Z]) => [X, y + k * h + .4, Z]), r, r, h * .8, PALE, 9) : pipe([A[0], y + k * h + 1.6, A[1]], [B[0], y + k * h + 1.6, B[1]], r * .8, q > .75 ? CREAM : PALE) }
  }
  for (let k = 0; k < floors; k++) { const s = k % 2 ? 1 : -1, A = at(-s * L * .4, W * .5 + 1.1), B = at(s * L * .4, W * .5 + 1.1); beam([A[0], y + k * h, A[1]], [B[0], y + (k + 1) * h, B[1]], .9, GREY) }
  solidBox(x, z, L, W, a, 'wall');
  site(x, z, detail => { if (detail && !low) for (let k = 1; k <= floors; k++) for (const t of [-.52, .52]) for (let i = 0; i <= L; i += 2) { const [X, Z] = at(i - L / 2, t * W); box(X, y + k * h + .4, Z, .06, 1.1, .06, 0xd8c35a) } })
}
function furnace(x, z, a) {
  const y = ground(x, z), u = cos(a), v = sin(a);
  for (const s of [-5, 0, 5]) for (const t of [-3, 3]) block(x + u * s - v * t, y, z + v * s + u * t, .6, 2.6, .6, 0xa29f93, a);
  block(x, y + 2.4, z, 12, 9, 7.4, 0xcfccc0, a); for (const s of [-6, -3, 0, 3, 6]) block(x + u * s, y + 2.4, z + v * s, .3, 9, 7.8, GREY, a);
  block(x, y + 11.4, z, 9, 3, 4.4, 0xc4c1b5, a); block(x, y + 14.4, z, 5, 2.4, 3, 0xc4c1b5, a); chimney(x, z, 1.9, 42 + 12 * luck(x, z)); solidBox(x, z, 12, 7.4, a, 'wall')
}
function drums(x, z, a) {
  const y = ground(x, z), u = cos(a), v = sin(a);
  for (const t of [-4.2, 0, 4.2]) { const r = 1.1 + .7 * luck(x + t, z), L = 5 + 3 * luck(z, t); drum([x - u * L - v * t, y + r + 1.4, z - v * L + u * t], [x + u * L - v * t, y + r + 1.4, z + v * L + u * t], r, luck(t, x) < .5 ? CREAM : PALE); solidBox(x - v * t, z + u * t, L * 2, r * 2, a, 'wall') }
}
function sphere(x, z, r) {
  const y = ground(x, z), Y = y + r * 1.18 + 1, n = 14, m = 8, P = (i, j) => { const b = PI * j / m - PI / 2, a = i * 2 * PI / n; return [x + r * cos(b) * cos(a), Y + r * sin(b), z + r * cos(b) * sin(a)] };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) face(j ? j < m - 1 ? [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i, m)] : [P(i, 0), P(i + 1, 1), P(i, 1)], 0xf2f0e8);
  for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9, X = x + r * cos(a), Z = z + r * sin(a); tube(X, y, Z, .3, .3, Y - y, 0xd6d5cd, 6); const b = a + 2 * PI / 9, c = [x + r * cos(b), z + r * sin(b)]; beam([X, y + .6, Z], [c[0], Y - 1, c[1]], .09, GREY); beam([c[0], y + .6, c[1]], [X, Y - 1, Z], .09, GREY) }
  tube(x, Y + r - .15, z, 1.5, 1.5, .3, GREY, 8); red(x, Y + r + .5, z);
  // Stairs climb round the shell.
  for (let i = 0; i < 12; i++) { const f = t => { const b = -.25 + 1.6 * t, a = 1 + 2.4 * t, q = (r + .5) * cos(b); return [x + q * cos(a), Y + (r + .5) * sin(b), z + q * sin(a)] }; beam(f(i / 12), f((i + 1) / 12), .7, 0x9aa09d) }
  solidCircle(x, z, r * .98, 'wall');
  site(x, z, detail => rail(x, Y + r + .15, z, 1.45, detail))
}
function tank(x, z, r, h, k) {
  const y = elevation(x, z) - .8, n = r > 14 ? 20 : r > 5 ? 14 : 9, c = [0xf1efe6, 0xe9e7dc, 0xf1efe6, 0xdadcd6][floor(k * 4)], floating = r > 15;
  tube(x, y, z, r, r, h + .8, c, n, floating ? 0x8f9593 : 0xdfdfd8);
  tube(x, y + h * .93, z, r + .25, r + .25, .35, 0xa9aca9, n, floating ? 0x8f9593 : 0xbfc0bb);
  if (!floating && r > 4) tube(x, y + h + .8, z, r, r * .12, r * .13, 0xe3e2da, n);
  if (r > 6) { // stairs along a third of the shell, rust under the rim, one stripe
    const a = k * 6.28, f = t => [x + (r + .5) * cos(a + 7 / r * 2 * t), y + .8 + h * t, z + (r + .5) * sin(a + 7 / r * 2 * t)];
    for (let i = 0; i < 7; i++) beam(f(i / 7), f((i + 1) / 7), .8, 0x8f9493);
    tube(x, y, z, r + .05, r + .05, 1.5, 0xa79f8c, n)
  } else block(x + r + .3, y, z, .6, h + 1, .5, 0x8f9493);
  solidCircle(x, z, r, 'wall');
  site(x, z, detail => {
    if (r > 5) rail(x, y + h + .85, z, r - .2, detail);
    if (!detail) return;
    if (r > 9 && !low) for (let i = 0; i < 18; i++) { const a = i * PI / 9 + .1, q = luck(i, x); quad([x + (r + .06) * cos(a), y + h * (.9 - .4 * q), z + (r + .06) * sin(a)], [x + (r + .06) * cos(a + .02), y + h * (.9 - .4 * q), z + (r + .06) * sin(a + .02)], [x + (r + .06) * cos(a + .025), y + h * .93, z + (r + .06) * sin(a + .025)], [x + (r + .06) * cos(a - .005), y + h * .93, z + (r + .06) * sin(a - .005)], 0xb99f80) }
    const a = k * 6.28 + 3.6, e = r + 5; box(x + e * cos(a), y + .9, z + e * sin(a), 10, .45, .45, 0xc3c6c1, a); box(x + (r + 9) * cos(a), y + .6, z + (r + 9) * sin(a), 1, 1.5, 1, 0xb23a2c, a)
  })
}
// Pipe corridor on steel bents: three levels, wide enough to walk under.
const corridors = [];
function rack(x, z, X, Z, W = 7, levels = 2, base = 5.2) {
  const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, a = atan2(v, u), n = max(1, Math.round(d / 11));
  corridors.push([x, z, X, Z, W]);
  const at = (s, t) => [x + u * s - v * t, z + v * s + u * t], y = s => ground(...at(s, 0)) + base;
  for (let i = 0; i < n; i++) {
    const s = i * d / n, S = (i + 1) * d / n, c = at((s + S) / 2, 0), over = roadGap(...c) < 5;
    if (blockedAt(...c, W * .3) || elevation(...c) < .6) continue;
    for (const q of [s, ...(i === n - 1 ? [S] : [])]) for (const t of [-.5, .5]) {
      const p = at(q, t * W); if (roadGap(...p) < 1) continue;
      const g = ground(...p); block(p[0], g, p[1], .5, y(q) - g + (levels - 1) * 2.6 + .6, .5, 0x9b9a90, a); solidBox(p[0], p[1], .6, .6, a, 'wall')
    }
    const A = y(s) + (over ? 1.2 : 0), B = y(S) + (over && i < n - 1 ? 1.2 : 0);
    for (let l = 0; l < levels; l++) {
      const b = at(s, 0); block(b[0], A + l * 2.6, b[1], .45, .45, W + .6, GREY, a);
      for (let j = 0, t = -W * .42; t < W * .44; j++) { const r = [.24, .4, .16, .3, .52, .2][floor(luck(j + l * 9, W) * 6)], o = t + r, P = at(s, o), Q = at(S, o); if (l < 1 || luck(j, l) > .25) pipe([P[0], A + .45 + r + l * 2.6, P[1]], [Q[0], B + .45 + r + l * 2.6, Q[1]], r, PIPES[floor(luck(l * 7 + j, 2) * 6)]); t += 2 * r + .22 }
    }
    if (i % 3 === 0) lampAt(...[at(s, W * .56)].flatMap(([X, Z]) => [X, A - .5, Z]))
  }
}
const inRack = (x, z, r) => corridors.some(([a, b, c, d, w]) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return hypot(x - a - u * t, z - b - v * t) < r + w / 2 });

export { STEEL, PALE, CREAM, GREY, PIPES, ground, rail, lampAt, red, pipe, drum, column, chimney, coolers, frame, furnace, drums, sphere, tank, corridors, rack, inRack };
