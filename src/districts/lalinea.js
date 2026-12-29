import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, nearest, roads, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { cityOutline, makeOutline, partitionScenery } from '../scene/panorama.js';
import { palm } from '../scene/vegetation.js';
import { add } from '../scene/world.js';
import { PARADES } from '../scene/precincts.js';
import { armour } from '../scene/seawall.js';
import { beam, block, face, tube } from '../scene/monument.js';
import { arch, bench, built, clearOf, edgesOf, flag, frame, group, lantern, paint, pane, prism, quays, rampart, replace, ringOf, spot, wall } from '../scene/fixtures.js';
import { patera, pontoon, trawler } from '../scene/moorings.js';
import { placards } from '../scene/placards.js';

// La Línea de la Concepción: the square of the church, the high street, the
// town hall, the bullring, the bunkers of the isthmus, the open frontier, the
// two promenades, and La Atunara with its beach and harbour. Positions and
// outlines come from OpenStreetMap (December 2026). Forms after:
//   guiarepsol.com, Iglesia de la Inmaculada Concepción (1879, three naves,
//   white front with yellow edges),
//   grupo.us.es/puertosandaluces/pdf/Ficha_Atunara.pdf (church among the
//   fishermen's houses, boats once drawn up on the sand, harbour),
//   en.wikipedia.org/wiki/La_Atunara.
// Approximate for want of a measured source: the town hall, the arcades of
// the bullring, the bell gable of the Carmen and every height.
const WHITE = 0xf7f1e2, YELLOW = 0xe2ae45, IRON = 0x1d2325, CONCRETE = 0xa9a493;
const signs = placards();
const plate = (name, sub) => signs.board(name, { back: '#f7f4e8', ink: '#1f3f7a', sub });
const y0 = elevation;

// ---- ground ----
const road = name => roads.filter(r => r[0] === name).map(r => r[2]);
paint([6900, -5900, 9700, -2560], [
  ['#bfae92', [7926, -3566, 7950, -3572, 7958, -3610, 7984, -3603, 8000, -3570, 7998, -3500, 7930, -3496, 7916, -3530]],
  ['#bfae92', [7990, -3335, 7992, -3262, 8046, -3262, 8060, -3310, 8030, -3335]],
  ['#bfae92', [8236, -3418, 8300, -3418, 8300, -3372, 8236, -3372]],
  ['#bfae92', [8300, -4262, 8410, -4262, 8410, -4154, 8300, -4154]],
  ...['real', 'doctor', 'paz', 'isabel'].flatMap(k => { const [w, ...line] = PARADES[k]; return [['#c2b197', { line, w: w * 2 + 1 }], ['#a3917a', { line, w: w * .9 }, true]] }),
  // Radial bands round the fountain.
  ...Array.from({ length: 8 }, (_, i) => ['#9c8469', { line: [7960, -3546, 7960 + 26 * cos(i * PI / 4), -3546 + 26 * sin(i * PI / 4)], w: .7 }, true]),
  // The open frontier: one paved square on both sides of the old line.
  ['#b8ab96', [8262, -2790, 8380, -2790, 8380, -2700, 8262, -2700]],
  ['#5f6061', [8296, -2782, 8374, -2782, 8374, -2728, 8296, -2728]],
  ...Array.from({ length: 28 }, (_, i) => ['#d9d6cb', { line: [8299 + i * 2.7, -2782, 8299 + i * 2.7, -2777], w: .14 }, true]),
  ...Array.from({ length: 28 }, (_, i) => ['#d9d6cb', { line: [8299 + i * 2.7, -2733, 8299 + i * 2.7, -2728], w: .14 }, true]),
  ...Array.from({ length: 28 }, (_, i) => ['#d9d6cb', { line: [8299 + i * 2.7, -2761, 8299 + i * 2.7, -2750], w: .14 }, true]),
  // Promenades and the quays of the fishing harbour.
  ...['Paseo del Mediterráneo', 'Paseo Marítimo / Calle Santa María', 'Avenida de España', 'Avenida Príncipe de Asturias'].flatMap(n => road(n).filter(p => p[0] < 7900 || p[0] > 9080)).map(line => ['#c4b08f', { line, w: 26 }]),
  ['#a8a49a', [9340, -5530, 9420, -5530, 9500, -5510, 9640, -5470, 9640, -5545, 9500, -5555, 9340, -5760, 9400, -5760, 9400, -5470]],
  ['#a8a49a', [9345, -5520, 9480, -5530, 9480, -5440, 9345, -5420]],
  ['#a8a49a', [7290, -3010, 7345, -2860, 7640, -2990, 7800, -2920, 7830, -2960, 7600, -3240, 7560, -3480, 7150, -3340, 7170, -3240]]
]);

// ---- church of the Inmaculada and its square ----
group(6000, () => {
  replace(7963.5, -3603, 13);
  // u along the front, v out into the square.
  const a = .263, F = frame(7965.7, -3570.4, a), W = 18.4, D = 32;
  const wallOf = (u, U, v, V, h, k = WHITE) => F.box((u + U) / 2, (v + V) / 2, -1, U - u, h + 1, V - v, k);
  wallOf(-W / 2, W / 2, -D, -.4, 7.6); wallOf(-4.9, 4.9, -D, -.4, 11.4);
  // Roofs: lean-to tiles over the aisles, a pitched one over the nave.
  const T = 0xb0603f;
  for (const s of [1, -1]) {
    F.face([[s * (W / 2 + .3), -D, 7.6], [s * (W / 2 + .3), -.6, 7.6], [s * 4.9, -.6, 9.4], [s * 4.9, -D, 9.4]], T);
    F.face([[s * 5.2, -D, 11.3], [s * 5.2, -.6, 11.3], [0, -.6, 13.4], [0, -D, 13.4]], T);
    F.face([[s * W / 2, -D, 7.6], [s * 4.9, -D, 7.6], [s * 4.9, -D, 9.4]], WHITE); F.face([[-4.9, -D, 11.4], [4.9, -D, 11.4], [0, -D, 13.4]], WHITE);
    for (let i = 0; i < 6; i++) { const v = -4.5 - i * 4.8; F.box(s * W / 2, v, 3.4, .16, 2.4, 1.1, 0x2b3a42); F.box(s * W / 2, v, 3, .3, .3, 1.7, YELLOW); F.box(s * 4.95, v, 9.8, .12, 1.1, .9, 0x2b3a42); F.box(s * W / 2, v - 2.4, -.5, .7, 7.4, .7, WHITE) }
  }
  // Front: five bays, yellow pilasters and cornices, bell gable on top.
  F.face([[-W / 2, 0, -1], [W / 2, 0, -1], [W / 2, 0, 8.2], [5.2, 0, 9.8], [5.2, 0, 12.4], [0, 0, 14.6], [-5.2, 0, 12.4], [-5.2, 0, 9.8], [-W / 2, 0, 8.2]], WHITE);
  for (const u of [-W / 2 + .35, W / 2 - .35, -4.85, 4.85]) F.box(u, .08, -.6, .75, Math.abs(u) > 6 ? 8.6 : 12.8, .3, YELLOW);
  F.box(0, .12, 7.9, W + .3, .42, .42, YELLOW); F.box(0, .12, 12.2, 10.8, .4, .42, YELLOW); F.box(0, .06, -.6, W + .2, 1.3, .24, 0xb9a98a);
  for (const s of [1, -1]) { F.face([[s * 5.2, .18, 9.7], [s * W / 2, .18, 8.1], [s * W / 2, .18, 8.5], [s * 5.2, .18, 10.1]], YELLOW); F.face([[0, .2, 14.4], [s * 5.4, .2, 12.2], [s * 5.4, .2, 12.6], [0, .2, 14.9]], YELLOW) }
  const e = { x: F.at(-W / 2, 0)[0], z: F.at(-W / 2, 0)[2], u: cos(a), v: sin(a), nx: -sin(a), nz: cos(a) }, y = F.y;
  arch(e, W / 2, 4.2, y, y + 5.6, YELLOW, .1); arch(e, W / 2, 3.2, y, y + 5, 0x5b3a24, .16); pane(e, W / 2 - .05, W / 2 + .05, y, y + 4.8, 0x2f1d12, .19);
  for (const s of [-6.9, 6.9]) { arch(e, W / 2 + s, 2.4, y, y + 3.9, YELLOW, .1); arch(e, W / 2 + s, 1.7, y, y + 3.5, 0x5b3a24, .16); arch(e, W / 2 + s, 1.4, y + 4.9, y + 7, YELLOW, .1); arch(e, W / 2 + s, .9, y + 5.1, y + 6.75, 0x2b3a42, .15) }
  { const ring = (r, k, o) => { const q = []; for (let i = 0; i < 14; i++) q.push(F.at(r * cos(i * PI / 7), o, 9.9 + r * sin(i * PI / 7))); face(q, k) }; ring(1.55, YELLOW, .1); ring(1.15, 0x2b3a42, .16) }
  F.box(0, -.3, 14.2, 5.4, 4.2, 1.1, WHITE); F.box(0, -.3, 18.3, 6, .35, 1.4, YELLOW); F.face([[-2.9, .28, 18.6], [2.9, .28, 18.6], [0, .28, 20.4]], WHITE); F.face([[-2.9, -.9, 18.6], [2.9, -.9, 18.6], [0, -.9, 20.4]], WHITE);
  for (const s of [1, -1]) F.face([[s * 3, .4, 18.6], [0, .4, 20.6], [0, -1, 20.6], [s * 3, -1, 18.6]], YELLOW);
  for (const s of [-1.25, 1.25]) { arch(e, W / 2 + s, 1.5, y + 14.8, y + 17.8, 0x8fb3cf, .3); F.tube(s, .1, 15.6, .55, .2, .95, 0x8a6a34, 8) }
  F.box(0, -.3, 20.5, .12, 1.7, .12, IRON); F.box(0, -.3, 21.4, .9, .12, .12, IRON)
});
group(600, () => {
  // Fountain of the Three Graces, palms, benches and lanterns.
  const f = frame(7960, -3546, 0);
  f.tube(0, 0, -.3, 4.2, 4.2, .85, 0xcfc4ae, 16, 0x3f7f96); f.tube(0, 0, -.3, 4.5, 4.45, .55, 0xb9ab90, 16, 0xcfc4ae); f.tube(0, 0, .3, .7, .45, 1.5, 0xcfc4ae, 8);
  f.tube(0, 0, 1.7, .5, 1.6, .35, 0xcfc4ae, 12, 0x3f7f96);
  for (let i = 0; i < 3; i++) { const q = i * 2.09, u = .3 * cos(q), v = .3 * sin(q); f.tube(u, v, 2, .2, .15, .9, 0x4d5a4c, 6); f.tube(u, v, 2.9, .19, .1, .5, 0x4d5a4c, 6); f.tube(u, v, 3.4, .1, .09, .22, 0x4d5a4c, 6) }
  f.tube(0, 0, 3.6, .9, .95, .16, 0x4d5a4c, 10);
  solidCircle(7960, -3546, 4.4, 'post');
  for (let i = 0; i < 8; i++) { const q = i * PI / 4 + .39, x = 7960 + 11 * cos(q), z = -3546 + 10 * sin(q); if (built(x, z, 1) || !clearOf(x, z, 1.4)) continue; i % 2 ? lantern(x, z, 4) : bench(x, z, q + PI / 2) }
  // Terraces of the bars.
  for (let i = 0; i < 16; i++) {
    const x = 7974 + (i % 4) * 4.4, z = -3530 + floor(i / 4) * 5, y = y0(x, z);
    if (built(x, z, 1.4) || !clearOf(x, z, 1.5)) continue;
    block(x, y, z, .06, 2.4, .06, 0xc9c9c4); tube(x, y + 2.2, z, 1.7, .1, .5, i % 2 ? 0xf1e9d2 : 0xb23a2c, 4); tube(x, y + .7, z, .4, .4, .05, 0xd9d6cb, 8);
    for (let j = 0; j < 3; j++) block(x + .8 * cos(j * 2.1), y, z + .8 * sin(j * 2.1), .42, .8, .42, 0x9a6a3c, j)
  }
  // Calle Real: lamps, benches and orange trees in tubs, down the middle.
  for (const k of ['real', 'doctor', 'paz']) {
    const [w, ...line] = PARADES[k];
    let n = 0, carry = 9;
    for (let i = 2; i < line.length; i += 2) {
      const x = line[i - 2], z = line[i - 1], d = hypot(line[i] - x, line[i + 1] - z), u = (line[i] - x) / d, v = (line[i + 1] - z) / d, a = atan2(v, u);
      for (; carry < d; carry += 13) {
        const s = n++ % 2 ? 1 : -1, X = x + u * carry - v * (w - .9) * s, Z = z + v * carry + u * (w - .9) * s, y = y0(X, Z);
        if (built(X, Z, .5) || !clearOf(X, Z, .8)) continue;
        if (n % 3 === 0) { lantern(X, Z, 3.8); solidCircle(X, Z, .14, 'post') }
        else if (n % 3 === 1) { bench(X, Z, a + (s > 0 ? PI : 0)); solidBox(X, Z, 1.9, .55, a) }
        else { tube(X, y - .1, Z, .5, .6, .7, 0x9d5a3c, 8, 0x4a3524); tube(X, y + .5, Z, .07, .06, 1.1, 0x5b4632, 5); tube(X, y + 1.4, Z, .5, .95, .5, 0x3c6a34, 7); tube(X, y + 1.9, Z, .95, .35, .75, 0x4a7d3e, 7); for (let j = 0; j < 5; j++) block(X + .8 * cos(j * 1.3), y + 1.7 + .1 * j, Z + .8 * sin(j * 1.3), .14, .14, .14, 0xe88a2c); solidCircle(X, Z, .6, 'post') }
      }
      carry -= d
    }
  }
  const hang = (row, x, z, w, h, up, d = w) => { const s = wall(x, z, d); if (s) signs.hang(row, s.x, y0(s.x, s.z) + up, s.z, w, h, s.a) };
  for (const [name, x, z] of [['CALLE REAL', 7996, -3551], ['CALLE REAL', 8128, -3518], ['CALLE REAL', 8240, -3474], ['PLAZA DE LA IGLESIA', 7940, -3548], ['CALLE DOCTOR VILLAR', 8050, -3500]]) hang(plate(name), x, z, 1.5, .34, 2.9);
  hang(signs.board('MUSEO DEL ISTMO', { back: '#f7f4e8', ink: '#7a2f24' }), 8306, -3440, 4.4, .55, 3.7);
  hang(signs.board('MUSEO CRUZ HERRERA', { back: '#f7f4e8', ink: '#7a2f24' }), 8006, -3352, 4.8, .55, 3.7);
  hang(signs.board('MERCADO DE LA CONCEPCIÓN', { back: '#f7f4e8', ink: '#1f5d43' }), 8069, -3655, 6, .7, 4)
});

// ---- town hall ----
group(5000, () => {
  const q = ringOf(replace(8006.5, -3288.9, 11.4)), Y = y0(8021, -3288);
  prism(q, Y - 1.5, Y + 11.2, WHITE, 0xb08a6a); prism(q, Y - 1.5, Y + 1.1, 0xb9a98a, null, .08);
  prism(q, Y + 4.3, Y + 4.65, 0xd59f4a, null, .16); prism(q, Y + 10.4, Y + 11, 0xd59f4a, null, .3); prism(q, Y + 11.2, Y + 12, WHITE, null, -.1);
  for (const e of edgesOf(q)) {
    const n = floor(e.d / 2.9);
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n;
      arch(e, t, 1.7, Y + .2, Y + 3.9, 0xd59f4a, .06); arch(e, t, 1.25, Y + .2, Y + 3.6, 0x2f3f46, .1);
      for (const h of [5.1, 7.9]) { pane(e, t - .8, t + .8, Y + h, Y + h + 2.2, 0xd59f4a, .06); pane(e, t - .58, t + .58, Y + h + .1, Y + h + 2, 0x2f3f46, .1, .3); pane(e, t - .04, t + .04, Y + h + .1, Y + h + 2, WHITE, .13) }
    }
  }
  const s = [8001, -3303];
  for (const [i, k] of ['andalucia', 'spain', 'linea', 'eu'].entries()) { const at = spot(s[0] - 3, s[1] + i * 3.4, .4, 8); if (at) flag(...at, y0(...at) - .2, 9.6, k) }
  const e = edgesOf(q).sort((a, b) => b.d - a.d)[0], t = e.d / 2;
  signs.hang(signs.board('AYUNTAMIENTO', { back: '#f7f4e8', ink: '#5b3a24', edge: null }), e.x + e.u * t + e.nx * .15, Y + 9.6, e.z + e.v * t + e.nz * .15, 6, .75, atan2(-e.nx, e.nz))
});

// ---- bullring (1883) ----
group(6000, () => {
  replace(8328.9, -4241.7, 9.4);
  const cx = 8355, cz = -4208.6, Y = y0(cx, cz), n = 40, R = 41.6;
  const at = (r, i, h) => [cx + r * cos(i * 2 * PI / n), Y + h, cz + r * sin(i * 2 * PI / n)];
  for (let i = 0; i < n; i++) {
    const band = (r, h, S, H, k) => face([at(r, i, h), at(r, i + 1, h), at(S, i + 1, H), at(S, i, H)], k);
    band(R, -1.5, R, 9.4, WHITE); band(R + .12, -1.5, R + .12, .9, 0xb5482f); band(R + .2, 4.5, R + .2, 4.95, YELLOW); band(R + .25, 8.8, R + .25, 9.4, YELLOW);
    band(R, 9.4, R - .8, 9.4, YELLOW); band(R - .8, 9.4, R - 6.4, 7.6, 0xb0603f); band(R - 6.4, 7.6, R - 6.4, 7.2, 0x5b3a24);
    // Stands, passage, barrier and sand.
    for (let k = 0; k < 9; k++) { const r = R - 1 - k * 1.7; band(r, 6 - k * .56, r - 1.7, 6 - k * .56, k % 2 ? 0xcfc4ae : 0xbfb294); band(r - 1.7, 6 - k * .56, r - 1.7, 5.44 - k * .56, 0xa99c80) }
    band(25.3, 1.52, 25.3, .1, WHITE); band(25.3, .12, 22, .12, 0xd0a866); band(22, 0, 22, 1.35, 0xa3261f); band(22, .12, 0, .16, 0xdcb673);
    if (i % 2 === 0) { const c = at(R - 6.4, i, 0); block(c[0], Y + 4, c[2], .22, 3.4, .22, 0xf1efe6) }
    const A = at(R, i, 0), B = at(R, i + 1, 0), d = hypot(B[0] - A[0], B[2] - A[2]), e = { x: A[0], z: A[2], u: (B[0] - A[0]) / d, v: (B[2] - A[2]) / d }; e.nx = e.v; e.nz = -e.u;
    const gate = i % 10 === 5;
    arch(e, d / 2, gate ? 4.4 : 2.7, Y, Y + (gate ? 4.4 : 3.9), YELLOW, .14); arch(e, d / 2, gate ? 3.6 : 2.1, Y, Y + (gate ? 4 : 3.55), gate ? 0x8f2430 : 0x3a2f28, .2);
    arch(e, d / 2, 2.3, Y + 5.5, Y + 8.3, YELLOW, .14); arch(e, d / 2, 1.7, Y + 5.7, Y + 8, 0x3a2f28, .2)
  }
  for (const i of [0, 10, 20, 30]) { const p = at(R - .4, i, 0); flag(p[0], p[2], Y + 9.2, 3.6, i % 20 ? 'andalucia' : 'spain') }
  signs.hang(signs.board('PLAZA DE TOROS', { back: '#f7f4e8', ink: '#8f2430', edge: null }), 8355, Y + 4.95, -4208.6 + R + .5, 7, .6, 0)
});

// ---- stadium ----
group(5000, () => {
  replace(8892.4, -3216.1, 10);
  const cx = 8955.5, cz = -3164, Y = y0(cx, cz), a = .035, n = 44;
  // Super-ellipse rings: 63 x 77 m half axes outside, the pitch inside.
  const at = (A, B, i, h) => { const q = i * 2 * PI / n, c = cos(q), s = sin(q), u = A * Math.sign(c) * Math.abs(c) ** .42, v = B * Math.sign(s) * Math.abs(s) ** .42; return [cx + u * cos(a) - v * sin(a), Y + h, cz + u * sin(a) + v * cos(a)] };
  for (let i = 0; i < n; i++) {
    const band = (A, B, h, C, D, H, k) => face([at(A, B, i, h), at(A, B, i + 1, h), at(C, D, i + 1, H), at(C, D, i, H)], k);
    band(62, 76, -1.5, 62, 76, 10, i % 4 < 2 ? 0xe9e4d5 : 0xdcd5c2); band(62.1, 76.1, 8.6, 62.1, 76.1, 9.7, 0x1f3f7a);
    for (let k = 0; k < 7; k++) { const r = 62 - k * 2.6; band(r, r + 14, 10 - k * 1.25, r - 2.6, r + 11.4, 10 - k * 1.25, k % 3 ? 0xd9d6cb : 0xf4f3ee); band(r - 2.6, r + 11.4, 10 - k * 1.25, r - 2.6, r + 11.4, 8.75 - k * 1.25, i % 6 < 3 ? 0x2f5f9a : 0xb9b5a8) }
    band(43.8, 57.8, 1.25, 43.8, 57.8, .1, 0xf4f3ee)
  }
  const F = frame(cx, cz, a, Y + .15), sheet = (u, U, v, V, k, h = 0) => F.face([[u, v, h], [U, v, h], [U, V, h], [u, V, h]], k);
  sheet(-43, 43, -57, 57, 0x8a5a48);
  for (let i = 0; i < 10; i++) sheet(-33, 33, -50 + i * 10, -40 + i * 10, i % 2 ? 0x5f8f45 : 0x558240, .05);
  const line = (u, U, v, V) => sheet(u, U, v, V, 0xf4f3ee, .09);
  line(-32, 32, -49, -48.8); line(-32, 32, 48.8, 49); line(-32, -31.8, -49, 49); line(31.8, 32, -49, 49); line(-32, 32, -.1, .1);
  for (const s of [1, -1]) { line(-20, 20, s * 32.6 - .1, s * 32.6 + .1); for (const u of [-20, 20]) line(u - .1, u + .1, min(s * 32.6, s * 49), max(s * 32.6, s * 49)); for (const u of [-3.66, 3.66]) F.box(u, s * 49, 0, .12, 2.44, .12, 0xffffff); F.box(0, s * 49, 2.4, 7.4, .12, .12, 0xffffff) }
  for (const [u, v] of [[-52, -64], [52, -64], [-52, 64], [52, 64]]) { F.tube(u, v, 0, .5, .25, 30, 0xb9bfbe, 6); F.box(u * .985, v * .985, 28.5, 5, 3, .5, 0xe9ece8, 1, atan2(-u, v)) }
});

// ---- bunkers of the isthmus and Fort Santa Bárbara ----
// Low concrete works with firing slits; heights estimated.
group(1200, () => {
  for (const [x, z] of [[8592.3, -3289.3], [8968.5, -3378.3], [8798.1, -3372.3], [7838.8, -3369.9], [8330.5, -3006.9], [8340.9, -3197], [8672.3, -2983.2], [9186.3, -4196.8], [8033.9, -3015.6], [8387.2, -3436.7]]) {
    const p = replace(x, z, 2.5);
    if (!p) continue;
    const q = ringOf(p), Y = q.reduce((n, v) => n + y0(...v), 0) / q.length;
    prism(q, Y - 1.5, Y + 1.9, CONCRETE, null); prism(q, Y + 1.9, Y + 2.5, 0xb9b4a2, 0x9d9a86, .35);
    for (const e of edgesOf(q)) { if (e.d < 3) continue; for (let t = 2; t < e.d - 1; t += 4.4) { pane(e, t - .7, t + .7, Y + 1.05, Y + 1.4, 0x1b1c1a, .04); pane(e, t - .85, t + .85, Y + .95, Y + 1.03, 0x8a8674, .06) } }
  }
  const board = signs.board('BÚNKER', { back: '#6b3f1f', ink: '#ffffff', sub: 'Defensas del Campo de Gibraltar, 1939-1945' });
  for (const [x, z, a] of [[8602, -3276, 0], [9178, -4182, 1.4], [8345, -3182, 0]]) { const at = spot(x, z, .8, 14); if (at) { const y = y0(...at); block(at[0], y, at[1], .1, 1.5, .1, 0x7a5a3a); signs.hang(board, at[0], y + 1.1, at[1], 1.8, .5, a, true) } }
});
rampart([9066, -3379, 9145, -3360], 1.5, { merlons: false, thick: 1.6 });
rampart([9066, -3379, 9072, -3320, 9104, -3300, 9139, -3315, 9145, -3360], 1.3, { merlons: false, thick: 1.6 });

// ---- the open frontier ----
// The fence came down in July 2026: a canopy without gates, the footing with a
// few cut posts, and the names of the two towns.
group(1500, () => {
  const gate = nearest(8252, -2782);
  if (gate) {
    const s = gate.s, a = atan2(s.Z - s.z, s.X - s.x), x = gate.x, z = gate.z, y = y0(x, z), F = frame(x, z, a, y), span = [];
    for (const side of [-1, 1]) {
      let v = side * 8.2;
      while (Math.abs(v) < 26 && [-6, 0, 6].some(u => !clearOf(...[0, 2].map(k => F.at(u, v)[k]), .6))) v += side;
      span.push(v);
      for (const u of [-6, 6]) { const [X, , Z] = F.at(u, v); F.box(u, v, -.3, .45, 6, .45, 0xd6d6d0); solidBox(X, Z, .5, .5, a) }
    }
    const width = span[1] - span[0] + 4.6, mid = (span[0] + span[1]) / 2;
    F.box(0, mid, 5.7, 15, .9, width, 0xeeece4); F.box(0, mid, 5.85, 15.1, .5, width + .1, 0x1f3f6d);
    for (const v of [-4, 4]) F.box(0, v, 5.6, 2.4, .12, .4, 0xfff2cf, 1);
    const south = signs.board('GIBRALTAR', { back: '#1f3f6d', ink: '#ffffff', edge: null }), north = signs.board('LA LÍNEA DE LA CONCEPCIÓN', { back: '#1f3f6d', ink: '#ffffff', edge: null, face: '700 32px Verdana, sans-serif' });
    for (const side of [1, -1]) { const [X, , Z] = F.at(side * 7.6, 0), toSouth = F.at(side * 7.6, 0)[2] > z; signs.hang(toSouth ? north : south, X, y + 5.95, Z, 8, .5, atan2(-cos(a) * side, sin(a) * side)) }
  }
  for (let x = 7660; x < 9060; x += 5) {
    const z = -2757 + 8 * sin((x - 7660) / 400), y = y0(x, z);
    if (y < .3 || !clearOf(x, z, 3) || !clearOf(x + 5, z, 3) || built(x, z, 3) || x > 8290 && x < 8380) continue;
    block(x + 2.5, y - .3, z, 5, .36, .5, 0xa8a79f);
    if (x % 3 === 0) block(x, y, z, .12, .5 + x % 7 * .09, .12, 0x7f8788)
  }
  for (const [x, z, k] of [[8268, -2796, 'spain'], [8268, -2800, 'andalucia'], [8268, -2804, 'linea']]) { const at = spot(x, z, .5, 14); if (at) flag(...at, y0(...at) - .2, 9.6, k) }
  // Monument to the Spanish workers in Gibraltar (form approximate).
  { const at = spot(8252, -2905, 2, 22); if (at) { const f = frame(...at, .2); f.box(0, 0, -.2, 4, .8, 3, 0xcfc4ae); f.box(-.9, 0, .6, .7, 3.4, .7, 0x5b4a3a); f.box(.6, .2, .6, .5, 1.1, .4, 0x6b5a44); f.tube(.6, .2, 1.7, .26, .2, .7, 0x6b5a44, 6); f.tube(.6, .2, 2.4, .13, .12, .28, 0x6b5a44, 6); f.tube(1.2, .2, .7, .42, .42, .08, 0x3a3a38, 10); solidBox(...at, 4, 3, .2) } }
});

// ---- promenades ----
// Palms, lanterns, benches and a white balustrade between the road and the sand.
const palms = [];
group(900, () => {
  // Levante faces the open sea; Poniente, the bay and the marina.
  const seen = [], levante = road('Paseo del Mediterráneo').concat(road('Paseo Marítimo / Calle Santa María')), poniente = road('Avenida de España').concat(road('Avenida Príncipe de Asturias')).filter(p => p[0] < 7900);
  let n = 0;
  for (const p of [...levante, ...poniente]) for (const west of poniente.includes(p) ? [1, -1] : [0]) for (let i = 2; i < p.length; i += 2) {
    const x = p[i - 2], z = p[i - 1], d = hypot(p[i] - x, p[i + 1] - z), u = (p[i] - x) / d, v = (p[i + 1] - z) / d, a = atan2(v, u), s = v > 0 ? -1 : 1;
    const side = west || (-v * s > 0 ? s : -s), sea = (X, Z) => west ? [22, 38, 55].some(q => y0(X - v * side * q, Z + u * side * q) < .2) : X >= x && !(y0(X + 60, Z) > .2 && y0(X + 90, Z) > .2);
    for (let t = 1.5; t < d; t += 3) {
      const X = x + u * t - v * side * 11.2, Z = z + v * t + u * side * 11.2;
      if (!sea(X, Z) || !clearOf(X, Z, 2.4) || built(X, Z, 1.4) || y0(X, Z) < 1 || seen.some(q => hypot(q[0] - X, q[1] - Z) < 2.4)) continue;
      seen.push([X, Z]); n++;
      const y = y0(X, Z), f = frame(X, Z, a, y);
      // Balustrade with openings to the beach.
      if (n % 14 > 1) { f.box(0, 0, -.4, 3.1, .75, .34, WHITE); f.box(0, 0, .78, 3.1, .12, .4, 0xe7dcc2); for (let k = -1; k < 2; k++) f.box(k, 0, .34, .2, .45, .2, WHITE); solidBox(X, Z, 3, .4, a) }
      const in3 = f.at(0, -side * 2.6);
      if (!clearOf(in3[0], in3[2], .6)) continue;
      if (n % 7 === 3) palms.push([in3[0], in3[2]]);
      else if (n % 7 === 6) { lantern(in3[0], in3[2], 4.6, 0xe9ece8); solidCircle(in3[0], in3[2], .14, 'post') }
      else if (n % 14 === 8) bench(in3[0], in3[2], a + (side > 0 ? 0 : PI))
    }
  }
});
for (const [x, z] of palms) { add(x, z, () => palm(x, z, 6.4 + 2.4 * Math.abs(sin(x + z)))); solidCircle(x, z, .25, 'post') }
for (let i = 0; i < 4; i++) { const at = spot(7960 + 15 * cos(i * PI / 2 + .8), -3546 + 14 * sin(i * PI / 2 + .8), 1, 8); if (at) { add(...at, () => palm(...at, 8.2)); solidCircle(...at, .25, 'post') } }

// ---- La Atunara: the beach ----
const crates = (x, z, a, n) => { const f = frame(x, z, a); for (let i = 0; i < n; i++) f.box((i % 3) * .62, floor(i / 6) * .45, .02 + floor(i % 6 / 3) * .3, .58, .28, .4, [0x2f6f9c, 0xd9702e, 0xf1efe6, 0x3f8f62][(i * 7 + floor(x)) % 4]) };
const nets = (x, z, r, k) => { const y = y0(x, z) - .1; tube(x, y, z, r, r * .55, .42, k, 9); tube(x, y + .4, z, r * .55, .1, .22, k, 7); for (let i = 0; i < 9; i++) block(x + r * .8 * cos(i * 1.9), y + .32, z + r * .8 * sin(i * 1.9), .17, .15, .17, 0xe8842c, i) };
group(1300, () => {
  // Boats drawn up on the sand as they used to be, bows to the sea.
  let n = 0;
  for (const [z, Z, step] of [[-5120, -4860, 11], [-4770, -4560, 12], [-4540, -4470, 14]]) for (let q = z; q < Z; q += step) {
    // Last dry sand, seen from the sea.
    let x = 9480;
    while (x > 9200 && y0(x, q) < .5) x -= 2;
    const r = Math.abs(sin(q * 12.9)) , X = x - 9 - r * 13;
    if (Math.abs(q + 4650) < 13 || !clearOf(X, q, 6) || built(X, q, 4) || y0(X, q) < .6) continue;
    const l = 4.6 + r * 1.7, a = -.25 + r * .5;
    patera(X, y0(X, q) - .06, q, l, a, q);
    solidBox(X, q, l, l * .32, a); n++;
    for (const u of [-1.2, 1.2]) block(X + u, y0(X + u, q) - .1, q, .22, .2, 2.2, 0x7a5a3a, a);
    if (n % 3 === 0) nets(X - 5.2, q + 3.4, 1.1, [0x2f6b5a, 0x7a5a3a, 0x2f5f8a][n % 9 / 3 | 0]);
    if (n % 4 === 1) crates(X - 4.6, q - 3, r * 3, 4 + n % 5);
    if (n % 5 === 2) { const y = y0(X - 9, q); block(X - 9, y - .1, q, 1.1, .5, .8, 0x4f6a70, a); tube(X - 9, y + .4, q, .3, .3, .5, 0x8a5a3a, 8); beam([X - 9, y + .6, q], [X - 2, y0(X - 2, q) + .4, q], .04, 0x3a3a38); solidBox(X - 9, q, 1.1, .9, a) }
  }
  // Nets hung to dry between poles.
  for (const [x, z] of [[9270, -4748], [9312, -4990], [9268, -4600]]) {
    const at = spot(x, z, 5.6, 24);
    if (!at) continue;
    const y = y0(...at), k = [0x2f6b5a, 0x7a5a3a, 0x2f5f8a][floor(x) % 3];
    for (let i = 0; i < 4; i++) tube(at[0] - 4.5 + i * 3, y - .3, at[1], .06, .05, 2.6, 0x7a5a3a, 5);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const u = at[0] - 4.5 + i * 3 + j * .43; beam([u, y + 2.2 - .5 * sin(j / 6 * PI), at[1]], [u, y + .35, at[1]], .035, k) }
    for (let i = 0; i < 3; i++) for (let h = 0; h < 4; h++) beam([at[0] - 4.5 + i * 3, y + 2.1 - h * .5, at[1]], [at[0] - 1.5 + i * 3, y + 2.1 - h * .5, at[1]], .035, k)
  }
  // The rooms where the crews keep their gear: low white sheds, painted doors.
  for (let i = 0; i < 9; i++) {
    const x = 9268 + sin(i) * .4, z = -4735 + i * 5.2;
    if (!clearOf(x, z, 4) || built(x, z, 4) || Math.abs(z + 4650) < 16) continue;
    const f = frame(x, z, PI / 2), k = [0x2f6f9c, 0x3f8f62, 0xb23a2c, 0x2f7f8a][i % 4];
    f.box(0, 0, -.5, 5, 3.3, 4.4, WHITE); f.box(0, 0, 2.8, 5.1, .2, 4.8, i % 2 ? 0xe7dcc2 : 0xb0603f);
    for (const s of [1, -1]) { f.box(-.9, s * 2.21, 0, 1.3, 2.1, .06, k); f.box(1.3, s * 2.21, 1.1, .8, .7, .06, 0x2b3a42) }
    solidBox(x, z, 5, 4.4, PI / 2)
  }
  // Bar of the beach and rowing boats turned into its sign.
  const at = spot(9276, -4860, 7.6, 40);
  if (at) {
    const f = frame(...at, 1.45), y = f.y;
    f.box(0, 0, -.5, 8, 3.2, 4.6, WHITE); f.box(0, 0, 2.7, 8.6, .16, 5.4, 0xd8c79a); f.box(0, 2.32, 1, 5, 1.2, .08, 0x2b3a42); f.box(0, 2.5, .95, 5.2, .1, .6, 0x2f6f9c); f.box(0, 4.6, 2.5, 8, .1, 4.2, 0xcdb37a);
    for (const u of [-3.8, 0, 3.8]) f.box(u, 6.6, -.3, .12, 2.9, .12, 0x7a5a3a);
    signs.hang(signs.board('CHIRINGUITO LA TRAÍÑA', { back: '#f7f4e8', ink: '#2f6f9c' }), f.at(0, 2.42)[0], y + 2.25, f.at(0, 2.42)[2], 4.6, .5, 1.45);
    for (const [u, v] of [[-2.6, 4.4], [0, 4.6], [2.6, 4.4]]) { f.tube(u, v, 0, .06, .06, .72, IRON, 5); f.tube(u, v, .7, .5, .5, .06, 0xf1efe6, 8); for (const s of [-.8, .8]) f.box(u + s, v, 0, .4, .45, .4, 0x2f6f9c) }
    solidBox(...at, 8, 4.6, 1.45)
  }
  // The club of the smugglers of the story (docs/HISTORIA.md), buoy orange.
  const club = wall(9276, -4899, 4.4, 60);
  if (club) signs.hang(signs.board('PEÑA EL VOLADOR', { back: '#f7f4e8', ink: '#d2601a', sub: 'La Atunara · fundada en 1971' }), club.x, y0(club.x, club.z) + 2.75, club.z, 4, .62, club.a);
  // Names on the roundabout and "El Atún" on its lawn.
  const r = [9271, -4812], y = y0(...r);
  if (clearOf(...r, 2)) {
    const f = frame(...r, .4, y);
    f.tube(0, 0, -.2, 3, 2.7, .8, 0xcfc4ae, 14); f.box(0, 0, .6, .5, 1.7, .4, 0x8d9492);
    const body = [[-2.9, .1, .1], [-2.2, .35, .24], [-.8, .82, .5], [.6, .86, .52], [1.9, .5, .36], [2.7, .1, .1]], m = 8, p = ([u, h, w], j) => f.at(u, w * cos(j * 2 * PI / m), 2.9 + u * .18 + h * sin(j * 2 * PI / m));
    for (let i = 0; i + 1 < body.length; i++) for (let j = 0; j < m; j++) face([p(body[i], j), p(body[i], j + 1), p(body[i + 1], j + 1), p(body[i + 1], j)], j < 4 ? 0x2f4a5c : 0xb9c4c8);
    f.face([[-2.7, 0, 2.4], [-3.7, 0, 3.7], [-3.1, 0, 2.4], [-3.6, 0, 1.2]], 0x2f4a5c); f.face([[.3, 0, 3.7], [-.5, 0, 4.7], [-.6, 0, 3.6]], 0xe0b23a); f.face([[-.8, 0, 2], [-1.6, 0, 1.2], [-1.6, 0, 2.1]], 0xe0b23a);
    solidCircle(...r, 3, 'post')
  }
});

// ---- La Atunara: church and harbour ----
group(3000, () => {
  // Iglesia del Carmen: a plain hall with a bell gable to the street.
  const q = ringOf(replace(9349.6, -5153.3, 6.4)), Y = y0(9326, -5150);
  prism(q, Y - 1.5, Y + 6.2, WHITE, 0xb0603f); prism(q, Y - 1.5, Y + .9, 0x5f93b8, null, .07); prism(q, Y + 5.8, Y + 6.3, 0x5f93b8, null, .2);
  for (const e of edgesOf(q)) for (let t = 3.4; t < e.d - 2; t += 5) { arch(e, t, 1.3, Y + 2.2, Y + 4.8, 0x5f93b8, .05); arch(e, t, .9, Y + 2.4, Y + 4.6, 0x2b3a42, .1) }
  const e = edgesOf(q).reduce((b, k) => k.d > 8 && k.nx < b.nx ? k : b, { nx: 2 });
  if (e.d) {
    const t = e.d / 2, f = frame(e.x + e.u * t, e.z + e.v * t, atan2(e.v, e.u), Y), s = e.nx * -sin(f.a) + e.nz * cos(f.a) > 0 ? 1 : -1, w = e.d;
    f.face([[-w / 2, s * .1, 0], [w / 2, s * .1, 0], [w / 2, s * .1, 6.4], [2.2, s * .1, 8.6], [-2.2, s * .1, 8.6], [-w / 2, s * .1, 6.4]], WHITE);
    f.box(0, 0, 8, 4.2, 3.4, .8, WHITE); f.face([[-2.4, s * .42, 11.4], [2.4, s * .42, 11.4], [0, s * .42, 12.9]], 0x5f93b8); f.box(0, 0, 11.2, 4.7, .25, 1.1, 0x5f93b8);
    arch(e, t, 2.8, Y, Y + 4.2, 0x5f93b8, .14); arch(e, t, 2.1, Y, Y + 3.8, 0x5b3a24, .2);
    for (const o of [-1, 1]) { arch(e, t + o, 1.1, Y + 8.6, Y + 10.8, 0x8fb3cf, .5); f.tube(o, s * .3, 9.3, .4, .16, .7, 0x8a6a34, 7) }
    f.box(0, 0, 12.8, .1, 1.3, .1, IRON); f.box(0, 0, 13.5, .7, .1, .1, IRON);
    // Our Lady of Carmen on a column, looking at the boats.
    const at = spot(9243, -5152, 1.2, 16);
    if (at) { const g = frame(...at, 0); g.tube(0, 0, -.2, 1.1, 1, .7, 0xcfc4ae, 8); g.tube(0, 0, .5, .4, .34, 2, WHITE, 8); g.tube(0, 0, 2.5, .42, .22, 1.2, 0x7a5a3a, 8); g.tube(0, 0, 3.4, .3, .18, .4, 0xf1efe6, 6); g.tube(0, 0, 3.8, .14, .12, .26, 0xe7c9a8, 6); g.tube(0, 0, 4.1, .2, .24, .1, 0xe0b23a, 8); solidCircle(...at, 1.1, 'post') }
  }
});
quays([[9360, -5800, 9570, -5430]], { stone: 0xb3aa98, paving: 0xc9c2b2 });
quays([[7080, -3500, 7830, -2850]]);
armour([9572, -5790, 9900, -5420]);
// Rubble under the promenade of Poniente, up to where its beach begins.
armour([6900, -4120, 7290, -3700]);
group(3000, () => {
  // The long row of lockers of the shipowners, one storey with coloured doors.
  const q = ringOf(replace(9393.3, -5627.5, 4.4)), Y = q.reduce((n, v) => n + max(1, y0(...v)), 0) / q.length;
  prism(q, Y - 3, Y + 4.2, WHITE, 0xb9ab90); prism(q, Y + 3.9, Y + 4.4, 0x2f6f9c, null, .25);
  for (const e of edgesOf(q)) for (let t = 2.2, i = 0; t < e.d - 1.5; t += 4, i++) { pane(e, t - 1, t + 1, Y, Y + 2.6, [0x2f6f9c, 0x3f8f62, 0x2f6f9c, 0xb23a2c][i % 4], .06); pane(e, t + 1.35, t + 2.1, Y + 1.7, Y + 2.4, 0x2b3a42, .06) }
  // Fish market.
  const l = ringOf(replace(9449, -5517.2, 7)), L = y0(9436, -5507);
  prism(l, L - 2, L + 6.6, 0xf1efe6, 0xc9ccc8); prism(l, L + 4.7, L + 6.8, 0x2f6f9c, null, .3); prism(l, L + 3.2, L + 3.5, 0xe9ece8, null, 2.2);
  for (const e of edgesOf(l)) { if (e.d < 12) continue; for (let t = 3; t < e.d - 2; t += 5.2) pane(e, t - 1.7, t + 1.7, L, L + 3, 0x5b7a86, .06); const s = signs.board('LONJA DE LA ATUNARA', { back: '#2f6f9c', ink: '#ffffff', edge: null }); signs.hang(s, e.x + e.u * e.d / 2 + e.nx * .42, L + 5.1, e.z + e.v * e.d / 2 + e.nz * .42, min(12, e.d * .7), 1.3, atan2(-e.nx, e.nz)) }
  // Pontoons with the small boats, trawlers along the quays, ice, crates, crane.
  pontoon(9458, -5699, 9500, -5708, { size: 6.5, mix: 0, fill: .7 }); pontoon(9481, -5757, 9492, -5712, { size: 6.5, mix: 0, fill: .7 });
  for (const [x, z, X, Z] of [[9428, -5588, 9462, -5590], [9430, -5620, 9464, -5622], [9430, -5652, 9464, -5654]]) pontoon(x, z, X, Z, { size: 7, mix: 0, fill: .85 });
  let k = 0;
  for (let x = 9455; x < 9590; x += 16) {
    let z = -5520;
    while (z > -5600 && (y0(x, z) > .15 || y0(x + 6, z) > .15 || y0(x - 6, z) > .15)) z -= 2;
    if (z < -5598) continue;
    trawler(x, z - 5.4, 11 + 2.4 * Math.abs(sin(x)), k++ % 2 ? PI : 0, x * 3.1)
  }
  for (let i = 0; i < 9; i++) { const at = spot(9410 + i * 17, -5536 + (i % 3) * 5, 1.4, 14); if (at) i % 3 ? crates(...at, i, 9) : nets(...at, 1.3, [0x2f6b5a, 0x7a5a3a, 0x2f5f8a][i / 3 | 0]) }
  { const at = spot(9466, -5530, 1.6, 18); if (at) { const f = frame(...at, 1.2); f.tube(0, 0, -.2, .8, .7, .8, 0x8d9492, 8); f.box(0, 0, .5, .5, 5.5, .5, 0xe9b83a); beam(f.at(0, 0, 5.8), f.at(6, 0, 7.6), .4, 0xe9b83a); beam(f.at(6, 0, 7.5), f.at(6, 0, 3), .06, IRON); solidCircle(...at, .8, 'post') } }
  // Lights at the ends of the breakwaters: green to starboard, red to port.
  for (const [x, z, c] of [[9620, -5668, 0x2f8f4a], [9478, -5548, 0xc0151c]]) { const at = spot(x, z, .9, 40); if (at) { const y = y0(...at); tube(at[0], y - .3, at[1], .9, .7, 5, c, 10); tube(at[0], y + 4.7, at[1], .4, .4, .7, 0xfff0b8, 8, c, 1); solidCircle(...at, .9, 'post') } }
});

// ---- Alcaidesa marina, on the bay side ----
group(1500, () => {
  const fill = low || lite ? .4 : .75, o = { fill, size: 9, mix: .55 };
  for (const l of [[7414, -3128, 7542, -3186], [7438, -3078, 7565, -3135], [7461, -3027, 7587, -3085], [7480, -2984, 7607, -3042], [7674, -2980, 7758, -3018], [7659, -3014, 7744, -3052], [7643, -3048, 7727, -3086], [7631, -3075, 7715, -3115], [7612, -3116, 7694, -3153], [7594, -3157, 7670, -3193]]) pontoon(...l, o);
  for (const l of [[7200, -3252, 7169, -3319], [7231, -3269, 7201, -3334], [7264, -3284, 7233, -3349], [7293, -3296, 7265, -3363], [7328, -3306, 7296, -3377], [7360, -3321, 7328, -3391], [7391, -3336, 7360, -3405], [7424, -3350, 7393, -3420], [7462, -3361, 7432, -3438], [7496, -3377, 7463, -3452]]) pontoon(...l, { fill, size: 7, mix: .25 });
  pontoon(7369, -3079, 7270, -3032, { size: 17, big: true, fill })
});

const free = hub.keepClear;
hub.keepClear = (x, z) => x > 7926 && x < 8000 && z > -3606 && z < -3498 || x > 8296 && x < 8376 && z > -2790 && z < -2700 || x > 8236 && x < 8300 && z > -3420 && z < -3370 || hypot(x - 8355, z + 4208) < 52 || x > 9385 && x < 9700 && z > -6460 && z < -5425 || hypot(x - 9271, z + 4812) < 7 || !!free?.(x, z);
const names = signs.finish();

// ---- the city from afar ----
// Its outline was built before precincts.js corrected the storeys.
{
  const fresh = makeOutline();
  cityOutline.geometry.dispose();
  cityOutline.geometry = fresh.geometry;
  cityOutline.userData.reduced = fresh.userData.reduced;
  cityOutline.geometry.setDrawRange(0, low ? fresh.userData.reduced : Infinity);
  fresh.material.dispose();
  partitionScenery(cityOutline, cityOutline.geometry, 650, fresh.userData.reduced)
}

export { names };
