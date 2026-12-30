import { PI, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { parkingColors, standing } from '../scene/streets.js';
import { lamp, luck, paint, pathOf, site } from './campo.js';
import { claim, letters, settle } from './naves.js';
import { terraces } from './terraces.js';

// Pabellón Polideportivo Ciudad de Algeciras Doctor Juan Carlos Mateo (opened
// in 1988), between calle Hermanos Portilla, Susana Marcos, avenida de España
// and Maestro Millán Picazo. Two concrete halls with blue-framed windows under
// pale blue metal: the arena, square, with a low pyramid over it, and the long
// pool hall, that stands on a bank above Hermanos Portilla. Between them runs a
// low building, with an eight-sided pool at the corner of the entrance. Padel
// courts, a basketball court and gardens fill the rest of the plot, closed by
// concrete posts and mesh. Plan: PNOA orthophoto and cadastre. Levels: IGN
// terrain model. Fronts, fence and bank: Google Street View from the four
// streets (December 2026), only as a reference. The yards that no street shows,
// the heights of the inner roofs and the fronts between the halls are approximate.
const BASE = buildings.find(b => b[1].some((v, i) => !(i % 2) && Math.abs(v + 1041.4) < .06 && Math.abs(b[1][i + 1] + 1400.2) < .06))[1];
const O = [-1010, -1385], U = [.397, .918], UP = 23.9, DOWN = 20.9;
const BEIGE = 0xc8b793, PALE = 0xd3c7ab, RIB = 0xb9a681, METAL = 0xbcc5cb, BLUE = 0x4a76a8, ROOF = 0xaebccb, GLASS = 0x2d4a7d, FRAME = 0x6d93cc, TAR = 0x77736b;
claim(BASE, 9); settle();

const V = [-U[1], U[0]], at = (s, w) => [O[0] + U[0] * s + V[0] * w, O[1] + U[1] * s + V[1] * w];
const street = {}, kerb = w => street[Math.round(w)] ??= elevation(...at(69.6, w));
const slope = (s, w) => { const t = max(0, min(1, (s - 63.4) / 5.6)); return DOWN + (kerb(w) + .25 - DOWN) * t };
const land = terraces(O, U, [
  { s: [36, 63], w: [-24, 27], h: DOWN, hidden: true },
  { s: [62.3, 69.2], w: [-34, 41], h: slope, color: 0x84784c, grass: true, step: 2 },
  { s: [45, 62.3], w: [-38, -24], h: DOWN, hidden: true }
]);

const wall = (a, b, c, d, y0, y1, k, f = 1) => quad([a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], k, f);
const flat = (s0, s1, w0, w1, y, k, f = 1) => quad([s0, y, w0], [s1, y, w0], [s1, y, w1], [s0, y, w1], k, f);
// A low block: walls down to the ground, a projecting concrete band, a tar roof.
function block(s0, s1, w0, w1, y0, y1, k = PALE) {
  for (const [a, b, c, d, f] of [[s0, w1, s1, w1, .84], [s1, w1, s1, w0, 1], [s1, w0, s0, w0, .92], [s0, w0, s0, w1, .74]]) {
    wall(a, b, c, d, y0, y1, k, f); const o = .16, n = b === d ? [0, b === w1 ? o : -o] : [a === s1 ? o : -o, 0];
    wall(a + n[0], b + n[1], c + n[0], d + n[1], y1 - 1.35, y1, 0xc3b08a, f); quad([a, y1 - 1.35, b], [c, y1 - 1.35, d], [c + n[0], y1 - 1.35, d + n[1]], [a + n[0], y1 - 1.35, b + n[1]], 0x9d8d6e, f * .7); quad([a, y1, b], [c, y1, d], [c + n[0], y1, d + n[1]], [a + n[0], y1, b + n[1]], 0xd8ccb2, 1.05)
  }
  flat(s0, s1, w0, w1, y1 - .3, TAR)
}
// One side of a hall in bays: ribs, tall gridded windows, a row of slits below
// and the ribbed metal of the eaves leaning out over them. `out` is the outer
// normal; (a, b) to (c, d) the foot of the wall.
function side(a, b, c, d, out, foot, base, top, bays, light, detail, { blank = [], eave = METAL, slits = true, deep = 2 } = {}) {
  const L = hypot(c - a, d - b), u = (c - a) / L, v = (d - b) / L, P = (t, y, r = 0) => [a + u * t + out[0] * r, y, b + v * t + out[1] * r];
  const face = (t, T, y, Y, r, k, f = light) => quad(P(t, y, r), P(T, y, r), P(T, Y, r), P(t, Y, r), k, f), step = L / bays, sill = base + 3.5, head = top - deep - .25;
  face(0, L, foot, top, 0, BEIGE); face(0, L, base + 2.85, sill, .12, 0xd6caae); face(0, L, head, top - deep + .1, .12, 0xd6caae);
  for (let i = 0; i <= bays; i++) { const t = min(L - .55, max(0, i * step - .28)); face(t, t + .55, foot, top - deep, .42, RIB); if (detail) for (const e of [t, t + .55]) quad(P(e, foot), P(e, foot, .42), P(e, top - deep, .42), P(e, top - deep), RIB, light * .74) }
  for (let i = 0; i < bays; i++) {
    const t = i * step + .5, T = (i + 1) * step - .5; if (blank.includes(i)) continue;
    face(t, T, sill, head, .05, GLASS); const n = 5, m = 4;
    if (detail) { for (let k = 0; k <= n; k++) face(t + (T - t) * k / n - .05, t + (T - t) * k / n + .05, sill, head, .1, FRAME); for (let k = 0; k <= m; k++) face(t, T, sill + (head - sill) * k / m - .05, sill + (head - sill) * k / m + .05, .1, FRAME) }
    else face(t, T, (sill + head) / 2 - .1, (sill + head) / 2 + .1, .1, FRAME);
    if (slits) for (const [q, Q] of [[t + .35, (t + T) / 2 - .35], [(t + T) / 2 + .35, T - .35]]) { face(q, Q, base + 1.75, base + 2.4, .05, 0x27395c); if (detail) for (let x = q; x < Q; x += .28) face(x, x + .05, base + 1.7, base + 2.45, .09, 0x3f69b5) }
  }
  // The eaves: metal sheet, wider at the foot, with its ribs.
  const lean = (t, T, r, k, f) => quad(P(t, top - deep, .62 + r), P(T, top - deep, .62 + r), P(T, top, .3 + r), P(t, top, .3 + r), k, f);
  lean(-.4, L + .4, 0, eave, light * 1.04); quad(P(0, top - deep), P(L, top - deep), P(L, top - deep, .62), P(0, top - deep, .62), 0x8a8f92, light * .6);
  if (detail) for (let t = 0; t < L; t += .62) lean(t, t + .16, .035, 0x8f9aa2, light)
}

const H = { s0: -26, s1: 24, w0: -26, w1: 24.5, top: UP + 9.6 }, Q = { s0: 36.4, s1: 62.3, w0: -23.6, w1: 26, top: DOWN + 9.7 };
land.place(detail => {
  land.draw(detail);
  // The arena and its pyramid, with four ridges and a few brighter sheets.
  const look = { eave: BLUE, slits: false, deep: 1.7 };
  side(H.s0, H.w1, H.s1, H.w1, [0, 1], UP - 1.5, UP + .8, H.top, 8, .84, detail, look); side(H.s1, H.w1, H.s1, H.w0, [1, 0], UP - 1, UP + .8, H.top, 8, 1, detail, look);
  side(H.s1, H.w0, H.s0, H.w0, [0, -1], UP - 1, UP + .8, H.top, 8, .92, detail, look); side(H.s0, H.w0, H.s0, H.w1, [-1, 0], UP - 1, UP + .8, H.top, 8, .74, detail, look);
  const c = [-1, H.top + 3.9, -.8], E = [[H.s0, H.w1], [H.s1, H.w1], [H.s1, H.w0], [H.s0, H.w0]].map(([s, w]) => [s + Math.sign(s + 1) * .35, H.top, w + Math.sign(w) * .35]);
  for (let i = 0; i < 4; i++) {
    const a = E[i], b = E[(i + 1) % 4]; tri(a, b, c, ROOF, [.94, 1.08, 1, .86][i]);
    const r = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = hypot(r[0], r[2]), x = -r[2] / l * .22, z = r[0] / l * .22; quad([a[0] - x, a[1] + .1, a[2] - z], [a[0] + x, a[1] + .1, a[2] + z], [c[0] + x, c[1] + .1, c[2] + z], [c[0] - x, c[1] + .1, c[2] - z], 0x86a3c6);
    if (detail) for (let k = 1; k < 24; k++) { const t = k / 24, f = 1 - Math.abs(2 * t - 1), p = [a[0] + (b[0] - a[0]) * t, a[1] + .06, a[2] + (b[2] - a[2]) * t], m = [(a[0] + b[0]) / 2, H.top, (a[2] + b[2]) / 2], q = [p[0] + (c[0] - m[0]) * f, H.top + .06 + (c[1] - H.top) * f, p[2] + (c[2] - m[2]) * f], g = [(b[0] - a[0]) * .0011, (b[2] - a[2]) * .0011]; quad([p[0] - g[0], p[1], p[2] - g[1]], [p[0] + g[0], p[1], p[2] + g[1]], [q[0] + g[0], q[1], q[2] + g[1]], [q[0] - g[0], q[1], q[2] - g[1]], 0x93a4b5) }
  }

  // The pool hall over the bank: an uneven ridge, its south front in eight bays.
  side(Q.s1, Q.w1, Q.s1, Q.w0, [1, 0], DOWN - 1.2, DOWN, Q.top, 8, 1, detail, { blank: [0], deep: 1.9 });
  side(Q.s0, Q.w1, Q.s1, Q.w1, [0, 1], DOWN - 2, DOWN, Q.top, 4, .84, detail, { blank: [0, 3], deep: 1.9 });
  wall(Q.s0, Q.w0, Q.s0, Q.w1, UP - 1, Q.top, BEIGE, .74); wall(Q.s0, Q.w0, Q.s1, Q.w0, DOWN, Q.top, METAL, .9);
  const R = 43.8, top = Q.top + 1.9, o = .3;
  quad([Q.s0 - o, Q.top, Q.w0 - o], [Q.s0 - o, Q.top, Q.w1 + o], [R, top, Q.w1 + o], [R, top, Q.w0 - o], 0x8eabd0, .92); quad([Q.s1 + o, Q.top, Q.w1 + o], [Q.s1 + o, Q.top, Q.w0 - o], [R, top, Q.w0 - o], [R, top, Q.w1 + o], 0xa3b9d4, 1.06);
  for (const w of [Q.w0, Q.w1]) tri([Q.s0, Q.top, w], [Q.s1, Q.top, w], [R, top, w], METAL, .85);
  if (detail) for (let w = Q.w0; w < Q.w1; w += 1.24) { quad([Q.s1 + o, Q.top + .05, w], [Q.s1 + o, Q.top + .05, w + .14], [R, top + .05, w + .14], [R, top + .05, w], 0xc1cedd); quad([Q.s0 - o, Q.top + .05, w], [Q.s0 - o, Q.top + .05, w + .14], [R, top + .05, w + .14], [R, top + .05, w], 0xb0c4de) }

  // Low buildings: east of the arena, between the halls, and the entrance.
  block(-18, 22, -38, H.w0 - .3, UP - 1, UP + 4.6); block(H.s1 + .4, Q.s0, -26, 14, DOWN, UP + 4.4); block(31.5, Q.s0, 14, 26, UP - 2, UP + 3.4);
  block(45, 61.2, -37, Q.w0 - .2, DOWN - .8, DOWN + 7.9);
  for (const [s, r] of [[-9, 8], [4, 8]]) for (let i = 0; i < 6; i++) { const a = i * PI / 6, b = a + PI / 6, y = UP + 4.3; quad([s, y + sin(a) * 1.1, -35.6 + cos(a)], [s + r, y + sin(a) * 1.1, -35.6 + cos(a)], [s + r, y + sin(b) * 1.1, -35.6 + cos(b)], [s, y + sin(b) * 1.1, -35.6 + cos(b)], 0xb9c8d2, .8 + .3 * sin(a)) }
  if (detail) for (const [s, w] of [[26, 5], [26, -1], [26, -7], [26, -13], [26, -19], [-13, -30], [-7, -30], [5, -30], [17, -30], [47.5, -26], [47.5, -31], [56, -26], [60, -31]]) { box(s, s > 44 ? DOWN + 7.6 : UP + 4.1, w, 1.4, .7, 1.8, 0xc9c5ba); box(s, s > 44 ? DOWN + 8.3 : UP + 4.8, w, 1.2, .1, 1.6, 0x8f938f) }
  // Openings of the entrance block: tall pale panes, small squares below them.
  for (const w of [-27, -31.2, -34.6]) { for (const [y, h, g] of [[DOWN + 3.3, 2.7, .55], [DOWN + .9, 1, .45]]) { wall(61.25, w - g, 61.25, w + g, y, y + h, w < -34 ? 0x33496f : 0xa9bcc4); for (const e of [-g, 0, g]) box(61.28, y, w + e, .06, h, .07, FRAME); for (const e of [0, h / 2, h]) box(61.28, y + e, w, .06, .07, g * 2, FRAME) } }
  // The way in, under a heavy canopy, faces the paved yard.
  wall(48.5, -37.05, 57, -37.05, DOWN, DOWN + 3, 0x2b3438); block(47.6, 58, -40.4, -37, DOWN + 3.1, DOWN + 4.6); for (const s of [48.2, 57.4]) box(s, DOWN - .6, -39.9, .5, 3.8, .5, RIB);
  if (detail) for (let s = 48.5; s <= 57; s += 1.42) box(s, DOWN, -37.1, .09, 3, .08, FRAME);
  cylinder(58.6, -33, DOWN + 7, .3, 3.6, 0xb8bcbc, 10);

  // The eight-sided pool: pale walls, a faceted blue roof, a flat middle.
  const N = [[23, -38.5], [23.4, -43], [27.6, -47.8], [32.2, -47.9], [44.6, -35.6], [45, -31.2], [40, -26.8], [35.6, -26.6]], m = [34, -37.2], I = N.map(([s, w]) => [m[0] + (s - m[0]) * .42, m[1] + (w - m[1]) * .42]), y1 = UP + 3.9, y2 = UP + 5.8;
  N.forEach(([s, w], i) => { const [a, b] = N[(i + 1) % 8], [p, q] = I[i], [r, t] = I[(i + 1) % 8], f = .86 + .14 * sin(i * .8);
    wall(s, w, a, b, DOWN, y1, 0xdfe2e0, f); const g = hypot(a - s, b - w), M = max(1, Math.round(g / 2.2)); if (detail) for (let k = 0; k < M; k++) { const e = (k + .14) / M, h = (k + .86) / M, n = 1.004; wall(m[0] + (s + (a - s) * e - m[0]) * n, m[1] + (w + (b - w) * e - m[1]) * n, m[0] + (s + (a - s) * h - m[0]) * n, m[1] + (w + (b - w) * h - m[1]) * n, y1 - 1.9, y1 - .5, 0x3c5a86, 1) }
    quad([s, y1, w], [a, y1, b], [r, y2, t], [p, y2, q], 0xafc2d9, f * 1.08); tri([p, y2, q], [r, y2, t], [m[0], y2 + .1, m[1]], 0xa3947c, 1) });
  // Raised green terrace along the low building.
  wall(-16.4, -44.2, 10, -44.2, UP - .8, UP + .9, PALE, .92); wall(10, -44.2, 10, -38, UP - .8, UP + .9, PALE, 1); wall(-16.4, -44.2, -16.4, -38, UP - .8, UP + .9, PALE, .74); flat(-16.4, 10, -44, -38, UP + .35, 0x86a58c);
  // Transformer house by the avenue.
  const g = elevation(...at(-64, -26)); for (const [a, b, c2, d, f] of [[-67.4, -20.6, -61, -20.6, .84], [-61, -20.6, -61, -31, 1], [-61, -31, -67.4, -31, .92], [-67.4, -31, -67.4, -20.6, .76]]) { wall(a, b, c2, d, g - 1, g + 3.9, 0xe0d2c4, f); wall(a * 1.001, b * 1.003, c2 * 1.001, d * 1.003, g + 3.9, g + 4.15, 0x9c5f45, f) } flat(-67.4, -61, -31, -20.6, g + 4.05, 0xb58b73)
});
{ const [x, z] = at(-64.2, -25.8); solidBox(x, z, 6.4, 10.4, Math.atan2(U[1], U[0])) }
{ const [x, z] = at(52.8, -40.6); letters('PABELLÓN CIUDAD DE ALGECIRAS', x, DOWN + 3.5, z, -V[0], -V[1], 9, .75, '#2f5f9a') }

// ---------------------------------------------------------------------- courts
const PADEL = [[7, '#8ea68b'], [-6, '#8ea68b'], [-20, '#638a5b'], [-32, '#a6b6a6']], BALL = [-48.8, -47], TURN = Math.atan2(U[1], U[0]);
paint([-1090, -1490, -920, -1290], 7, c => {
  c.save(); c.translate(...O); c.rotate(TURN);
  const r = (s0, s1, w0, w1, k) => { c.fillStyle = k; c.fillRect(s0, w0, s1 - s0, w1 - w0) };
  r(-61, -28, -55, 14, '#ab9181'); r(-36.2, -27, -57, 24, '#a5948a'); r(-34, 33, 24.6, 33, '#a9a59b'); r(-28, 24, -56, -44, '#a59a8b'); r(22, 66, -72, -36, '#b3ad9f'); r(24, 31.6, 14, 26, '#8fa595');
  c.save(); c.translate(52, -58); c.rotate(-.55); for (const v of [-9, 0, 9]) { c.fillStyle = '#b98568'; c.fillRect(-14, v, 28, 1.6) } c.restore();
  r(-6, 5, -64, -53, '#5a5654');
  c.strokeStyle = '#edf0ea'; c.lineWidth = .09;
  for (const [w, ink] of PADEL) { r(-57.4, -36.3, w - 5.4, w + 5.4, '#7a7f76'); r(-56.8, -36.8, w - 5, w + 5, ink); c.strokeRect(-53.75, w - 5, 13.9, 10); c.beginPath(); c.moveTo(-53.75, w); c.lineTo(-39.85, w); c.stroke() }
  const [s, w] = BALL; r(s - 11.4, s + 11.4, w - 7.6, w + 7.6, '#4f7f68'); c.strokeRect(s - 11, w - 7.2, 22, 14.4); c.beginPath(); c.moveTo(s, w - 7.2); c.lineTo(s, w + 7.2); c.stroke(); c.beginPath(); c.arc(s, w, 1.7, 0, 7); c.stroke();
  for (const e of [-1, 1]) { r(s + e * 11 - (e > 0 ? 5.2 : 0), s + e * 11 + (e > 0 ? 0 : 5.2), w - 2.3, w + 2.3, '#a8534c'); c.strokeRect(s + e * 11 - (e > 0 ? 5.2 : 0), w - 2.3, 5.2, 4.6); c.beginPath(); c.arc(s + e * 9.6, w, 6.3, e > 0 ? PI / 2 : -PI / 2, e > 0 ? 3 * PI / 2 : PI / 2); c.stroke() }
  c.restore()
});
const ringOf = (s0, s1, w0, w1) => [[s0, w0], [s1, w0], [s1, w1], [s0, w1]].flatMap(p => at(...p));
for (const [w] of PADEL) {
  const s0 = -56.8, s1 = -36.8, [x, z] = at(-46.8, w); for (const s of [s0, s1]) solidBox(...at(s, w), .2, 10, TURN, 'wall'); for (const e of [-5, 5]) for (const s of [s0 + 2, s1 - 2]) solidBox(...at(s, w + e), 4, .2, TURN, 'wall');
  site(x, z, detail => { const y = elevation(x, z); localFrame(...O, TURN, () => {
    // Glass at the ends, mesh over it and along the sides, a net across.
    for (const s of [s0, s1]) { for (let k = 0; k <= 5; k++) box(s, y, w - 5 + k * 2, .08, 4, .08, 0x2f4a78); if (detail) for (const h of [.05, 3, 4]) box(s, y + h, w, .06, .05, 10, 0x2f4a78); wall(s, w - 5, s, w + 5, y + .1, y + .16, 0xcfe0dd) }
    for (const e of [-5, 5]) for (let k = 0; k <= 10; k++) { const s = s0 + k * 2, h = k < 2 || k > 8 ? 4 : 3; if (k !== 5) box(s, y, w + e, .07, h, .07, 0x2f4a78); if (detail && k < 10 && k !== 4 && k !== 5) for (let v = .4; v < h; v += .52) box(s + 1, y + v, w + e, 2, .025, .02, 0x6f86a8) }
    wall(s0 + 10, w - 5, s0 + 10, w + 5, y + .78, y + .9, 0xf0f0ea); if (detail) for (let v = .12; v < .78; v += .13) wall(s0 + 10, w - 5, s0 + 10, w + 5, y + v, y + v + .015, 0x2b2f31)
  }) })
}
{ const [s, w] = BALL, [x, z] = at(s, w); for (const e of [-1, 1]) solidCircle(...at(s + e * 11.8, w), .2);
  site(x, z, detail => { const y = elevation(x, z); localFrame(...O, TURN, () => {
    for (const e of [-1, 1]) { cylinder(s + e * 11.8, w, y - .2, .1, 3.3, 0x43566a, 7); box(s + e * 11.1, y + 3, w, 1.5, .1, .1, 0x43566a); box(s + e * 10.4, y + 2.75, w, .06, 1.05, 1.8, 0xecebe4); for (let k = 0; k < 8; k++) { const a = k * PI / 4; box(s + e * 10.05 + cos(a) * .23, y + 2.98, w + sin(a) * .23, .1, .03, .1, 0xd0622c) }
      for (let k = 0; k <= 4; k++) box(s + e * 12.3, y - .2, w - 7.6 + k * 3.8, .07, 3.6, .07, 0x5b6a62); if (detail) for (let v = .3; v < 3.4; v += .5) box(s + e * 12.3, y + v, w, .02, .025, 15.2, 0x6f7d76) }
  }) }) }
// Three slides in a star on dark rubber.
{ const [x, z] = at(-.5, -58.5); solidCircle(x, z, 1); site(x, z, () => { const y = elevation(x, z); cylinder(x, z, y, .6, 2, 0x7a5b43, 6); for (let k = 0; k < 3; k++) { const a = TURN + .5 + k * 2 * PI / 3, u = cos(a), v = sin(a), r = .4; quad([x + u * .5 - v * r, y + 1.9, z + v * .5 + u * r], [x + u * .5 + v * r, y + 1.9, z + v * .5 - u * r], [x + u * 4 + v * r, y + .3, z + v * 4 - u * r], [x + u * 4 - v * r, y + .3, z + v * 4 + u * r], 0xd9c04a, 1) } }) }

// ------------------------------------------------------------------- the fence
// Concrete posts and white mesh on a low wall; gates in three of the streets.
const RING = [[-71, 44], [-70.4, -8], [-69.6, -30], [-68, -64], [-61, -73.5], [34, -72.6], [38.6, -72.4], [58, -71.6], [68.6, -58], [69.3, -43], [69.3, -38.6], [68.9, 42], [58, 51.6], [-28, 52.4], [-58, 52.6], [-71, 44]], GATES = [[4, 6], [9, 10]];
for (let i = 0; i < RING.length - 1; i++) {
  const [s, w] = RING[i], [S, W] = RING[i + 1], L = hypot(S - s, W - w), n = max(1, Math.round(L / 4.7)), gate = i === 5 || i === 9;
  localObstacle([...at(s, w), ...at(S, W)], 'wall');
  for (let k = 0; k < n; k++) {
    const p = at(s + (S - s) * k / n, w + (W - w) * k / n), q = at(s + (S - s) * (k + 1) / n, w + (W - w) * (k + 1) / n);
    site((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, detail => {
      const a = elevation(...p), b = elevation(...q), g = max(a, b), foot = min(a, b) - .5, d = hypot(q[0] - p[0], q[1] - p[1]), turn = Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], base = gate ? 0 : .62;
      box(p[0], a - .5, p[1], .42, g - a + 3.5, .3, 0xb0a48d, turn);
      if (!gate) box(m[0], foot, m[1], d, g + base - foot, .22, 0xc0b295, turn);
      const at2 = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t], bar = (t, T, y, Y) => quad(at2(t, y), at2(T, y), at2(T, Y), at2(t, Y), 0xd2d4cf, 1), low = g + base + .05, high = g + base + 2.1;
      for (const y of detail ? [low, low + .5, low + 1, low + 1.5, high] : [low, high]) bar(.04, .96, y, y + .03);
      const N = detail ? 26 : 5; for (let j = 1; j < N; j++) bar(j / N - .0028, j / N + .0028, low, high)
    })
  }
}

const others = hub.keepClear, clear = [ringOf(-62, -34, -56, 15), ringOf(-30, 33, 24, 34), ringOf(-8, 7, -66, -52), ringOf(-17, 11, -45, -38), ringOf(61, 63.4, -38, 27)];
hub.keepClear = (x, z) => x > -1090 && x < -920 && z > -1480 && z < -1290 && clear.some(r => insideRing(x, z, r)) || !!others?.(x, z);
// Cars of the staff beside the arena.
[-19, -14.6, -7, 5.5, 11, 17].forEach((s, i) => { const [x, z] = at(s, 29); standing(x, z, TURN + PI / 2 + PI / 2 + (i % 2 ? .12 : 0), parkingColors[floor(luck(s, i) * parkingColors.length)]) });
for (const [s, w] of [[-34, 18], [-34, -14], [-33, -50], [12, -50], [42, -56], [60, -50], [28, 31]]) lamp(...at(s, w));
