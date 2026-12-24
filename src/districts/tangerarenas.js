import { gridWidth, elevation, south, southZ } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle, solidCircle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { palm } from '../scene/vegetation.js';
import { add, quad, tri } from '../scene/world.js';
import { bare, pave } from './tangersuelo.js';
import { clear, frame, lettering, painted, panel, publish, slab } from './tangerkit.js';

// The two great rings of Tangier. The bullring of 1950, now a cultural centre:
// white arcade, three storeys of brick between white bands, windows of pierced
// blocks and a crown of open arches. The Grand Stade: three leaning shells of
// pale panels, blue seats and a membrane roof round the pitch. Outlines follow
// OpenStreetMap (© its contributors, ODbL); fronts were compared with
//   https://fr.le360.ma/culture/tanger-en-images-la-facade-de-la-plaza-de-toros-fait-peau-neuve_2ZBSCTHR5VDIFORZKGRPNNHVQU/
//   https://elfarodeceuta.es/ayuntamiento-tanger-pinta-plaza-toros/
//   https://www.sbp.de/en/project/grand-stade-de-tanger/
// Heights and everything indoors are approximate.
const fill = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
const middle = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += 2 * p[i] / p.length; z += 2 * p[i + 1] / p.length } return [x, z] };

// One floor for the whole ring; the ground outside stays as it is.
function level(ring, y) {
  const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2);
  for (let i = floor((min(...xs) + 10560) / 6); i <= (max(...xs) + 10560) / 6; i++) for (let j = floor((min(...zs) - southZ) / 6); j <= (max(...zs) - southZ) / 6; j++)
    if (insideRing(i * 6 - 10560, j * 6 + southZ, ring)) south[i + j * gridWidth] = Math.round(y * 20)
}
const scaled = (p, k) => { const [x, z] = middle(p); return p.map((v, i) => i % 2 ? z + (v - z) * k : x + (v - x) * k) };

// ---- the bullring ----
const BRICK = '#b0593a', LIMEWASH = '#f6f3ea';
function pierced(c, x, y, w, h, round) {
  c.save(); c.beginPath();
  if (round) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, PI, 0); c.lineTo(x + w, y + h) } else c.rect(x, y, w, h);
  c.closePath(); c.fillStyle = '#3a322c'; c.fill(); c.lineWidth = 9; c.strokeStyle = LIMEWASH; c.stroke(); c.clip();
  c.lineWidth = 3; c.strokeStyle = '#ece6d8';
  for (let a = x - h; a < x + w; a += 11) { c.beginPath(); c.moveTo(a, y); c.lineTo(a + h, y + h); c.moveTo(a + h, y); c.lineTo(a, y + h); c.stroke() }
  c.restore()
}
const STOREYS = painted(c => {
  fill(c, 0, 0, 256, 256, BRICK);
  for (let y = 0; y < 256; y += 5) { fill(c, 0, y, 256, 1, '#d79a7c60'); for (let x = y % 10; x < 256; x += 12) fill(c, x, y, 1, 5, '#8a402690') }
  for (const [y, h, round] of [[14, 50, false], [96, 52, true], [180, 52, false]]) for (const x of [58, 146]) pierced(c, x, y, 52, h, round);
  for (const y of [0, 78, 162, 246]) fill(c, 0, y, 256, 10, LIMEWASH)
});
const ground = (leaf, glow) => painted(c => {
  fill(c, 0, 0, 256, 256, LIMEWASH); fill(c, 0, 236, 256, 20, '#cfc8b8');
  c.beginPath(); c.moveTo(66, 256); c.lineTo(66, 112); c.arc(128, 112, 62, PI, 0); c.lineTo(190, 256); c.closePath(); c.fillStyle = leaf; c.fill(); c.clip();
  if (glow) { fill(c, 66, 50, 124, 206, '#2c3438'); fill(c, 66, 118, 124, 6, '#d8d2c2'); for (let x = 66; x < 192; x += 31) fill(c, x, 50, 4, 206, '#d8d2c2'); fill(c, 70, 190, 116, 66, '#f0c98a66') }
  else for (let x = 66; x < 190; x += 12) fill(c, x, 50, 2, 206, '#6b3a1c')
});
const DOOR = ground('#a8622f', false), GLAZED = ground('#2c3438', true);

function bullring() {
  const p = clear((x, z) => hypot(x - 2741, z - 18367) < 8)[0]?.[1];
  if (!p) return;
  const [X, Z] = middle(p), R = 41.5, N = 32, G = 4.6, TOP = 14.6;
  // The gate turns to the street it stands closest to.
  let way = 0, best = 1e9;
  for (let i = 0; i < N; i++) { const a = (i + .5) * 2 * PI / N, r = nearest(X + 52 * cos(a), Z + 52 * sin(a)); if (r && r.dist < best) { best = r.dist; way = i } }
  const y = elevation(X + 40 * cos((way + .5) * 2 * PI / N), Z + 40 * sin((way + .5) * 2 * PI / N));
  const circle = (r, n = N) => Array.from({ length: n }, (_, i) => [X + r * cos(i * 2 * PI / n), Z + r * sin(i * 2 * PI / n)]).flat();
  level(circle(R + 1, 48), y);
  pave(circle(R + 5, 48), '#cbbfa8'); pave(circle(22.5, 32), '#d9b878');
  const white = 0xf6f3ea, d = 2 * R * sin(PI / N);
  const wedge = (i, r0, r1, h0, h1, h2, tone, light = 1) => {
    const a = i * 2 * PI / N, b = a + 2 * PI / N, at = (t, r, h) => [X + r * cos(t), y + h, Z + r * sin(t)];
    quad(at(a, r0, h1), at(b, r0, h1), at(b, r1, h2), at(a, r1, h2), tone, light * (.94 + .1 * sin(a)));
    if (h0 < h1) quad(at(a, r0, h0), at(b, r0, h0), at(b, r0, h1), at(a, r0, h1), white, light * .86)
  };
  for (let i = 0; i < N; i++) {
    const a = (i + .5) * 2 * PI / N, nx = cos(a), nz = sin(a), r = R * cos(PI / N), w = { x: X + nx * r, z: Z + nz * r, nx, nz, tx: nz, tz: -nx }, f = frame(w, y), h = d / 2, light = .86 + .14 * max(0, nx * .5 + nz * .8), gate = i === way;
    if (gate) {
      // A passage through the building, as wide as a lorry.
      slab(f, -h, h, G - .5, G, -.4, 0, white, light);
      for (const s of [-1, 1]) { slab(f, s > 0 ? h - .9 : -h, s > 0 ? h : -h + .9, -3, G, -.4, .05, white, light); const A = f(s * (h - .9), 0, 0), B = f(s * (h - .9), 0, -(R - 23)); quad(A, B, [B[0], y + G, B[2]], [A[0], y + G, A[2]], 0xe4ddcd, .8) }
      quad(f(-h, G, 0), f(h, G, 0), f(h, G, -10), f(-h, G, -10), 0xe4ddcd, .6)
    } else {
      panel(i % 4 === way % 4 ? DOOR : GLAZED, f(-h, 0, 0), f(h, 0, 0), f(h, G, 0), f(-h, G, 0), 5000, .25);
      quad(f(-h, -4, 0), f(h, -4, 0), f(h, 0, 0), f(-h, 0, 0), 0xcfc8b8, light);
      // Behind the front: the wedge of the stands is solid.
      const c = (r, t) => [X + r * cos(t), Z + r * sin(t)], A = i * 2 * PI / N, B = A + 2 * PI / N;
      localObstacle([...c(R, A), ...c(R, B), ...c(23, B), ...c(23, A)], 'building', TOP)
    }
    panel(STOREYS, f(-h, G, 0), f(h, G, 0), f(h, TOP, 0), f(-h, TOP, 0), 6000, .1);
    // White pilaster on the joint, the deep cornice and the parapet.
    slab(f, -h - .32, -h + .32, gate || (i + N - 1) % N === way ? G : 0, TOP, 0, .32, white, light);
    quad(f(-h, TOP, .3), f(h, TOP, .3), f(h, TOP + .5, 1.5), f(-h, TOP + .5, 1.5), 0xd8d2c3, light * .7);
    quad(f(-h - .1, TOP + .5, 1.5), f(h + .1, TOP + .5, 1.5), f(h + .1, TOP + 1.1, 1.5), f(-h - .1, TOP + 1.1, 1.5), white, light);
    quad(f(-h - .1, TOP + 1.1, 1.5), f(h + .1, TOP + 1.1, 1.5), f(h, TOP + 1.1, -.6), f(-h, TOP + 1.1, -.6), white, 1.05);
    // Crown of open arches, two to a bay.
    const n = low ? 4 : 6;
    for (const m of [-h / 2, h / 2]) for (let k = 0; k < n; k++) {
      const A = PI * k / n, B = PI * (k + 1) / n, q = (t, e, o) => f(m - e * cos(t), TOP + 1.1 + e * sin(t) * 1.05, o), E = h / 2 + .12, I = h / 2 - .2;
      for (const o of [.9, 1.3]) quad(q(A, I, o), q(B, I, o), q(B, E, o), q(A, E, o), white, o > 1 ? light : light * .8);
      quad(q(A, E, .9), q(B, E, .9), q(B, E, 1.3), q(A, E, 1.3), white, 1.08)
    }
    // The stands: the barrier, two tiers with their aisle and the gallery.
    if (!gate) { wedge(i, 22.4, 23, 0, 1.5, 1.5, 0x9c3b2c); wedge(i, 23, 30, 1.5, 2.1, 5.2, 0xcfc4ad); wedge(i, 30, 31, 5.2, 5.2, 5.2, 0xb9ae98) } else wedge(i, 23, 31, G, G + .7, 5.2, 0xcfc4ad);
    wedge(i, 31, 39, 5.2, 6.4, 11, i % 4 === 1 ? 0xb9ae98 : 0xd6ccb6); wedge(i, 39, R, 11, 13.2, 15.7, white, .9)
  }
  // Name over the gate, and the lettering seen from the road.
  const t = (way + .5) * 2 * PI / N, w = { x: X + (R + .35) * cos(t), z: Z + (R + .35) * sin(t), nx: cos(t), nz: sin(t), tx: sin(t), tz: -cos(t) }, f = frame(w, y);
  panel(lettering('PLAZA DE TOROS', 'ساحة الثيران', '#f6f3ea', '#8a3a24', '#8a3a24'), f(-3, G + .2, 0), f(3, G + .2, 0), f(3, G + 3.2, 0), f(-3, G + 3.2, 0), 900, .5);
  bare.push([X - 48, Z - 48, X + 48, Z + 48, circle(R + 6, 32)]);
  for (let i = 0; i < 20; i++) { const a = (i + .5) * PI / 10, x = X + (R + 7) * cos(a), z = Z + (R + 7) * sin(a), g = nearest(x, z); if (g && g.dist < g.s.w / 2 + 2.5 || Math.abs(Math.atan2(sin(a - t), cos(a - t))) < .2) continue; add(x, z, () => palm(x, z, 7.5 + i % 3)); solidCircle(x, z, .3) }
}

// ---- the Grand Stade ----
const SHELL = painted(c => {
  fill(c, 0, 0, 256, 256, '#eee0c2');
  for (let i = -256; i < 256; i += 16) { c.fillStyle = i / 16 % 2 ? '#f8f0dd' : '#dfcda6'; c.beginPath(); c.moveTo(i, 256); c.lineTo(i + 10, 256); c.lineTo(i + 138, 0); c.lineTo(i + 128, 0); c.fill() }
  for (let x = 0; x < 256; x += 64) fill(c, x, 0, 2, 256, '#a8946c90');
  for (let y = 0; y < 256; y += 64) fill(c, 0, y, 256, 2, '#a8946c70');
  fill(c, 0, 0, 256, 7, '#fffaf0'); fill(c, 0, 244, 256, 12, '#8f7c58')
});
const SEATS = painted(c => {
  fill(c, 0, 0, 256, 256, '#3f86c9');
  const tones = ['#2f6fb4', '#e9eef0', '#5fa3da', '#1f4f8a', '#f4f6f6', '#3f86c9'];
  for (let y = 0; y < 32; y++) { for (let x = 0; x < 32; x++) fill(c, x * 8, y * 8, 7, 6, tones[floor(Math.abs(sin(x * 12.9 + y * 78.2) * 4375.5) % 1 * 6)]); fill(c, 0, y * 8 + 6, 256, 2, '#20364a') }
  for (const x of [0, 124]) fill(c, x, 0, 8, 256, '#cfd3d2')
});
function stadium() {
  const p = clear((x, z, q) => hypot(x + 2793, z - 20964) < 26 && q.length > 60)[0]?.[1];
  if (!p) return;
  const n = p.length / 2, [X, Z] = middle(p);
  let way = 0, best = 1e9;
  for (let i = 0; i < n; i++) { const x = X + (p[2 * i] - X) * 1.12, z = Z + (p[2 * i + 1] - Z) * 1.12, r = nearest(x, z); if (r && r.dist < best) { best = r.dist; way = i } }
  let y = 0;
  for (let i = 0; i < n; i++) y += elevation(p[2 * i], p[2 * i + 1]) / n;
  level(scaled(p, .99), y);
  const at = (i, k, h) => [X + (p[2 * (i % n)] - X) * k, y + h, Z + (p[2 * (i % n) + 1] - Z) * k];
  const strip = (i, k0, h0, k1, h1, tone, light = 1) => quad(at(i, k0, h0), at(i + 1, k0, h0), at(i + 1, k1, h1), at(i, k1, h1), tone, light);
  const skin = (uv, i, k0, h0, k1, h1, glow = 0) => { const a = [at(i, k0, h0), at(i + 1, k0, h0), at(i + 1, k1, h1), at(i, k1, h1)]; panel(uv, ...a, 9000, glow) };
  for (let i = 0; i < n; i++) {
    const gate = i === way, wave = 1.6 * sin(i * 4 * PI / n);
    // Glass foot, then three shells, each leaning out over the one below.
    if (!gate) { strip(i, .955, -9, .955, 4.5, 0x46555c, .8); skin(SHELL, i, .965, 4, 1, 14 + wave, .12) }
    else { const f0 = at(i, .955, 0), f1 = at(i + 1, .955, 0); strip(i, .965, 8, 1, 14 + wave, 0xf3ead4, .95); strip(i, .965, 8, .56, 8, 0xd8d2c2, .6); for (const e of [i, i + 1]) quad(at(e, .955, 0), at(e, .56, 0), at(e, .56, 8), at(e, .955, 8), 0xd8d2c2, .8) }
    skin(SHELL, i, .985, 13 + wave, 1.025, 24 + wave, .12); skin(SHELL, i, 1.005, 23 + wave, 1, 35, .12);
    strip(i, 1, 14 + wave, .985, 13 + wave, 0x9a8860, .6); strip(i, 1.025, 24 + wave, 1.005, 23 + wave, 0x9a8860, .6);
    // Membrane roof on its white ring, open over the pitch.
    strip(i, 1, 35, .8, 38, 0xf0f1ee, i % 2 ? 1.06 : .97); strip(i, .8, 38, .6, 34.5, 0xe6e9e8, i % 2 ? 1.04 : .95);
    strip(i, .6, 34.5, .6, 33, 0xffffff, .95); strip(i, .6, 33, .97, 31.5, 0xb9bfc0, .7);
    // Two tiers of seats over the ring of boxes.
    if (!gate) { strip(i, .54, 0, .54, 1.2, 0xf2f2ee, .9); skin(SEATS, i, .54, 1.2, .72, 10, .1) } else skin(SEATS, i, .6, 8.4, .72, 10, .1);
    strip(i, .72, 10, .73, 14, 0x33424a, .8); skin(SEATS, i, .73, 14, .96, 30, .1);
    if (!gate) {
      const a = at(i, 1, 0), b = at(i + 1, 1, 0), c = at(i + 1, .54, 0), d = at(i, .54, 0);
      localObstacle([a, b, c, d].flatMap(q => [q[0], q[2]]), 'building', 35)
    }
  }
  // Lamps under the edge of the roof.
  for (let i = 0; i < n; i += 2) { const a = at(i, .61, 32.4), b = at(i + 1, .61, 32.4), c = at(i + 1, .625, 32.4), d = at(i, .625, 32.4); quad(a, b, c, d, 0xfff6da, 1.3) }
  // Track of tartan round the grass, and the paving of the esplanade.
  pave(scaled(p, 1.07), '#c4bba6'); pave(scaled(p, .56), '#5d8a4a');
  const PITCH = [-2841, 20922, -2773, 20899, -2742, 21001, -2809, 21026];
  for (let k = 0; k < 10; k++) { const e = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [A, B, C, D] = [0, 2, 4, 6].map(i => PITCH.slice(i, i + 2)); pave([...e(A, D, k / 10), ...e(B, C, k / 10), ...e(B, C, (k + 1) / 10), ...e(A, D, (k + 1) / 10)], k % 2 ? '#4f8f3e' : '#5fa04a') }
  const a = at(way, 1, 0), b = at(way + 1, 1, 0), nx = (a[0] + b[0]) / 2 - X, nz = (a[2] + b[2]) / 2 - Z, l = hypot(nx, nz), f = frame({ x: (a[0] + b[0]) / 2 + nx / l * 1.5, z: (a[2] + b[2]) / 2 + nz / l * 1.5, nx: nx / l, nz: nz / l, tx: nz / l, tz: -nx / l }, y);
  panel(lettering('GRAND STADE', 'الملعب الكبير لطنجة', '#a83224', '#ffffff', '#ffffff', '800', 'Verdana, sans-serif'), f(-11, 8.2, 0), f(11, 8.2, 0), f(11, 19.2, 1.5), f(-11, 19.2, 1.5), 3000, .7);
  const span = [0, 1].map(q => p.filter((_, i) => i % 2 === q));
  bare.push([min(...span[0]) - 20, min(...span[1]) - 20, max(...span[0]) + 20, max(...span[1]) + 20, scaled(p, 1.08)])
}
if (south) { bullring(); stadium(); publish() }
