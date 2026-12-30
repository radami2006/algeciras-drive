import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { beam, block, face, tube } from '../scene/monument.js';
import { arch, edgesOf, flag, frame, pane, prism, replace, ringOf } from '../scene/fixtures.js';
import { group } from './lineakit.js';
import { luck } from './campo.js';
import { placards } from '../scene/placards.js';

// La Línea: bullring, stadium, sports hall, covered market, market stalls, bus station,
// hospital, theatre, congress palace, hotel and parish churches. Outlines: Catastro
// INSPIRE and OpenStreetMap (ODbL); heights: PNOA-LiDAR surface model of
// 2.5 m (IGN, CC BY 4.0); plan of the stands: PNOA orthophoto. What each front
// looks like, by eye, from Google Street View (2014 to 2025). Bay widths,
// mouldings and everything on the courtyard sides are approximate.
const GLASS = 0x2f4652, WHITE = 0xf5f3ec, OCRE = 0xd49a3a, TILE = 0xb0603f, IRON = 0x1f2426, CREAM = 0xe6d6b4;
const signs = placards(), y0 = elevation;
const board = (text, back = '#f7f4e8', ink = '#3a2c22') => signs.board(text, { back, ink, edge: null });
const hangOn = (e, t, Y, row, w, h, r = .2) => signs.hang(row, e.x + e.u * t + e.nx * r, Y, e.z + e.v * t + e.nz * r, w, h, atan2(-e.nx, e.nz));
const foot = q => q.reduce((m, p) => max(m, y0(...p)), -9), low = q => q.reduce((m, p) => min(m, y0(...p)), 99);
const band = (q, y, Y, k, grow = .12) => prism(q, y, Y, k, k, grow);
const longest = q => edgesOf(q).reduce((b, e) => e.d > b.d ? e : b);
// Evenly spaced openings: draw(t) at each.
const along = (e, pitch, from, draw) => { const len = e.d - 2 * from, n = floor(len / pitch); for (let i = 0; i < n; i++) draw(from + len * (i + .5) / n, i, n) };
// Tiled roof of two slopes over a frame, ridge along v.
const gable = (F, u, U, v, V, h, H, k = TILE, wall = WHITE, over = .35) => {
  const m = (u + U) / 2;
  F.face([[u - over, v - over, h - .1], [u - over, V + over, h - .1], [m, V + over, H], [m, v - over, H]], k);
  F.face([[U + over, v - over, h - .1], [U + over, V + over, h - .1], [m, V + over, H], [m, v - over, H]], k);
  for (const w of [v, V]) F.face([[u, w, h - .1], [U, w, h - .1], [m, w, H - .12]], wall)
};
const cross = (F, u, v, h, s = 1) => { F.box(u, v, h, .1, 1.5 * s, .1, IRON); F.box(u, v, h + s, .7 * s, .1, .1, IRON) };

// ---- bullring (1883) ----
// White, wine-red doors and a ring of small windows of three lights under the
// tiles; only the half towards calle Alemania and the garden has its frame of
// ochre pilasters. Height of the wall: from photographs, 11 m; the surface model says less.
group(6000, () => {
  replace(8328.9, -4241.7, 11);
  const cx = 8354.9, cz = -4208.6, Y = y0(cx, cz), n = 56, R = 42, RED = 0x8f2430;
  const at = (r, i, h) => [cx + r * cos(i * 2 * PI / n), Y + h, cz + r * sin(i * 2 * PI / n)];
  for (let i = 0; i < n; i++) {
    const strip = (r, h, S, H, k) => face([at(r, i, h), at(r, i + 1, h), at(S, i + 1, H), at(S, i, H)], k);
    strip(R, -1.5, R, 10.7, WHITE); strip(R, 10.7, R + .5, 10.7, 0xc98a5a); strip(R + .5, 10.65, R + .5, 10.9, 0xc07048); strip(R + .5, 10.9, R - 6.6, 11.7, TILE); strip(R - 6.6, 11.7, R - 6.6, 11, 0x5b3a24);
    for (let k = 0; k < 8; k++) { const r = R - 1 - k * 1.75, h = 7.8 - k * .83; strip(r, h, r - 1.75, h, k % 2 ? 0xc9c3b4 : 0xb9b2a2); strip(r - 1.75, h, r - 1.75, h - .83, 0xa59c88) }
    strip(27, 1.2, 27, .1, WHITE); strip(27, .12, 25.2, .12, 0xd0a866); strip(25.2, 0, 25.2, 1.35, 0xa3261f); strip(25.2, .12, 0, .16, 0xdcc193);
    if (i % 2 === 0) { const c = at(R - 6.5, i, 0); block(c[0], Y + 4.6, c[2], .2, 6.4, .2, 0xf1efe6) }
    const A = at(R, i, 0), B = at(R, i + 1, 0), d = hypot(B[0] - A[0], B[2] - A[2]), e = { x: A[0], z: A[2], u: (B[0] - A[0]) / d, v: (B[2] - A[2]) / d }; e.nx = e.v; e.nz = -e.u;
    const framed = i >= 12 && i < 44, gate = i % 14 === 7, m = d / 2;
    if (framed) { strip(R + .14, 5.7, R + .14, 6.05, OCRE); strip(R + .14, 10.3, R + .14, 10.7, OCRE); pane(e, 0, .5, Y - .6, Y + 10.6, OCRE, .16) }
    if (gate) { arch(e, m, 4, Y, Y + 4.1, OCRE, .12); arch(e, m, 3.3, Y, Y + 3.7, RED, .18); pane(e, m - .04, m + .04, Y, Y + 3.5, 0x5b1620, .2) }
    else if (i % 2) { arch(e, m, 1.8, Y, Y + 2.9, RED, .14); pane(e, m - .03, m + .03, Y, Y + 2.7, 0x5b1620, .16) }
    else if (i % 4 === 0) { pane(e, m - .55, m + .55, Y + 1.3, Y + 2.5, RED, .1); pane(e, m - .42, m + .42, Y + 1.42, Y + 2.38, 0x2b3238, .14) }
    pane(e, m - 1.05, m + 1.05, Y + 7.05, Y + 9.1, framed ? OCRE : 0xe2dccd, .1); pane(e, m - .85, m + .85, Y + 7.25, Y + 8.9, 0x2b3238, .14);
    for (const o of [-.28, .28]) pane(e, m + o - .04, m + o + .04, Y + 7.25, Y + 8.9, WHITE, .17); for (const h of [7.8, 8.35]) pane(e, m - .85, m + .85, Y + h, Y + h + .06, WHITE, .17)
  }
  for (const i of [50, 52, 54, 0]) { const p = at(R - .6, i, 0); flag(p[0], p[2], Y + 11, 3.4, ['linea', 'andalucia', 'eu', 'spain'][[50, 52, 54, 0].indexOf(i)]) }
  signs.hang(board('PLAZA DE TOROS', '#f7f4e8', '#8f2430'), cx, Y + 6.1, cz + R + .3, 6, .5, 0)
});

// ---- municipal stadium, as rebuilt: grey concrete round four stands ----
group(5000, () => {
  const Q = [8892.4, -3216.1, 8895.2, -3109.5, 8898.4, -3109.6, 8898.7, -3102.3, 8904.6, -3102.5, 8904.6, -3098.6, 8908.4, -3098.6, 8913.1, -3094.5, 8913.2, -3090.1, 8917.3, -3090.1, 8917.3, -3085.2, 8925, -3085.4, 8925, -3090.1, 8993.2, -3092.1, 8993.4, -3087.5, 9001.1, -3087.7, 9001, -3092.6, 9004.7, -3092.6, 9004.5, -3097.4, 9008.2, -3101.7, 9013.2, -3101.7, 9013.1, -3105.7, 9018.5, -3105.7, 9019.1, -3113.4, 9015.5, -3219.7, 9014.3, -3226.8, 9008.7, -3226.6, 9008.7, -3230.8, 9004.2, -3230.7, 9000.5, -3234.1, 9000.3, -3238.9, 8995.7, -3238.8, 8995.5, -3243.9, 8988.2, -3243.8, 8988.3, -3238.8, 8920.2, -3236.9, 8919.9, -3241.4, 8911.9, -3241.1, 8912.3, -3236.2, 8908.1, -3236, 8908.2, -3231.3, 8904.3, -3227.5, 8899.8, -3227.3, 8900, -3223, 8894.9, -3222.9, 8895.1, -3216.1];
  replace(8892.5, -3210.3, 10);
  const q = ringOf(Q), cx = 8956.6, cz = -3164.2, a = -.0277, Y = y0(cx, cz) + .1, F = frame(cx, cz, a, Y), GREY = 0xbfc0bd, PALE = 0xcfccc2, DARK = 0x24282c;
  const sheet = (u, U, v, V, k, h = 0, H = h) => F.face([[u, v, h], [U, v, H], [U, V, H], [u, V, h]], k);
  const base = low(q) - 1;
  prism(q, base, Y + 6.9, GREY, null); prism(q, Y + 6.6, Y + 6.9, 0x9b9991, null, .08); prism(q, base, Y + .7, 0x8d8b84, null, .05);
  // Inner face and coping of the same wall, so it reads as a wall and not a sheet.
  const inner = prism(q, Y, Y + 6.9, 0xa5a39b, null, -.4); q.forEach((p, i) => { const j = (i + 1) % q.length; face([[...[p[0], Y + 6.9, p[1]]], [q[j][0], Y + 6.9, q[j][1]], [inner[j][0], Y + 6.9, inner[j][1]], [inner[i][0], Y + 6.9, inner[i][1]]], PALE) });
  for (const e of edgesOf(q)) {
    if (e.d > 1.5) solidBox((e.x + e.X) / 2 - e.nx * .4, (e.z + e.Z) / 2 - e.nz * .4, e.d, .9, atan2(e.v, e.u));
    // Vertical joints of the panels; shutters under the long sides.
    if (e.d > 12) along(e, 6, .3, (t, i) => { pane(e, t - 3, t - 2.92, base, Y + 6.6, 0x8f8d86, .03); if (i % 3 === 1) pane(e, t - 1.4, t + 1.4, base, Y + 2.9, 0x43484c, .04) })
  }
  // Concourse, stands of prefabricated concrete and the pitch.
  sheet(-61, 61, -73, 73, 0xbdb9ae, .02);
  const stand = (n, run, tread, top, line) => { for (let k = 0; k < n; k++) { const h = top - (top - 1) * k / n, H = top - (top - 1) * (k + 1) / n; run(k * tread, (k + 1) * tread, h, k % 2 ? 0xe2dfd6 : 0xd3d0c6, false); run((k + 1) * tread, H, h, 0x9d9b93, true) } };
  const rows = (sgn, vertical, from, l0, l1, n, tread, top) => stand(n, (p, r, h, k, riser) => {
    const c = o => from - sgn * o, P = (o, w, t) => vertical ? [c(o), w, t] : [w, c(o), t];
    if (riser) F.face([P(p, l0, r), P(p, l1, r), P(p, l1, h), P(p, l0, h)], k); else F.face([P(p, l0, h), P(p, l1, h), P(r, l1, h), P(r, l0, h)], k)
  }, tread, top);
  rows(1, true, 60.4, -57, 57, 11, 1.65, 5.3); rows(-1, true, -49.4, -48, 48, 6, 1.7, 4.4);
  rows(-1, false, -73, -36, 33, 9, 1.65, 5.3); rows(1, false, 73, -36, 33, 9, 1.65, 5.3);
  for (let i = 0; i < 6; i++) { const v = -47 + i * 18.8; for (let k = 0; k < 10; k++) F.box(59.4 - k * 1.65, v, 0, 1.7, 5.3 - k * .39 + .2, 1.1, 0xb4b1a7) }
  sheet(-37, 41.5, -56, 56.5, 0x6f8f5a, .06);
  const u0 = 1.6, line = (u, U, v, V) => sheet(u + u0, U + u0, v, V, 0xf4f3ee, .12), A = 34, B = 51.5;
  for (let i = 0; i < 12; i++) sheet(u0 - A - 1.4, u0 + A + 1.4, -54 + i * 9, -45 + i * 9, i % 2 ? 0x4f8a45 : 0x477f3f, .09);
  line(-A, A, -B, -B + .14); line(-A, A, B - .14, B); line(-A, -A + .14, -B, B); line(A - .14, A, -B, B); line(-A, A, -.07, .07);
  for (let i = 0; i < 32; i++) { const p = r => [[i, 9.08], [i + 1, 9.08], [i + 1, 9.22], [i, 9.22]].map(([j, r]) => [u0 + r * cos(j * PI / 16), r * sin(j * PI / 16), .12]); F.face(p(), 0xf4f3ee) }
  for (const s of [1, -1]) {
    for (const [w, l] of [[20.16, 16.5], [9.16, 5.5]]) { const v = s * (B - l); line(-w, w, v - .07, v + .07); for (const u of [-w, w]) line(u - .07, u + .07, min(v, s * B), max(v, s * B)) }
    for (const u of [-3.66, 3.66]) F.box(u0 + u, s * B, 0, .12, 2.44, .12, 0xffffff); F.box(u0, s * B, 2.4, 7.44, .12, .12, 0xffffff)
  }
  // Corner blocks set across the chamfers, with the gates under them.
  for (const [u, v, r, name] of [[-48, -64.5, PI / 4, 'P1'], [48.5, -65.5, -PI / 4, 'P2'], [48.5, 65, PI / 4, 'P3'], [-47, 65.5, -PI / 4, 'P4']]) {
    const s = Math.sign(v), G = frame(...[0, 2].map(i => F.at(u, v)[i]), a - r, Y);
    G.box(0, 0, -1, 15, 9.4, 8.4, 0xc6c7c4); G.box(0, 0, 8.2, 15.2, .4, 8.6, 0xd6d3ca); G.box(0, s * 4.23, 0, 5.4, 4.4, .1, DARK); for (const o of [-2.1, -.7, .7, 2.1]) G.box(o, s * 4.3, 0, .1, 4.4, .1, 0x8f969a);
    const p = G.at(-5.4, s * 4.32, 5.8); signs.hang(board(name, '#c6c7c4', '#24282c'), ...p, 1.8, .9, s > 0 ? -G.a : PI - G.a)
  }
  // Main stand: a white plinth, three dark floors of glass and the canted roof.
  const l = 47;
  F.box(-56, 0, -1, 11.6, 4.8, l * 2, 0xeeece6); F.box(-56, 0, 3.8, 11.8, 5.9, l * 2 + .4, DARK); F.box(-56, 0, 9.6, 12.2, .35, l * 2 + .8, 0xeeece6);
  for (let i = 0; i < 40; i++) { const v = -l + 1.2 + i * 2.35; for (const h of [4.2, 7]) F.box(-61.93, v, h, .06, 2.3, 2, (i + h) % 3 ? 0x53707c : 0x3f5863); if (i % 5 === 2) F.box(-61.84, v, 0, .08, 2.7, 1.8, 0x3f4a50) }
  F.box(-61.95, 0, 6.65, .1, .22, l * 2 + .4, 0xeeece6);
  const roof = [[-63.4, 12.2], [-58, 13.1], [-52, 12.5], [-45, 11.1]];
  for (let i = 0; i < 3; i++) for (const d of [0, .35]) F.face([[roof[i][0], -l - 1, roof[i][1] + d], [roof[i][0], l + 1, roof[i][1] + d], [roof[i + 1][0], l + 1, roof[i + 1][1] + d], [roof[i + 1][0], -l - 1, roof[i + 1][1] + d]], d ? 0xe4e4e0 : 0x33393d);
  F.box(-63.4, 0, 12.1, .16, .55, l * 2 + 2, DARK); F.box(-45, 0, 11, .16, .55, l * 2 + 2, DARK);
  for (let i = 0; i <= 15; i++) { const v = -l + .5 + i * 6.2; F.box(-61.4, v, 9.6, .25, 2.8, .25, DARK); beam(F.at(-50.4, v, 9.6), F.at(-45.4, v, 11.1), .2, DARK) }
  // Four floodlight masts, as in the photographs, by the corners.
  for (const [u, v] of [[-44, -58], [45, -59], [45, 59], [-43, 59]]) { F.tube(u, v, 0, .5, .24, 30, 0xb9bfbe, 8); const t = atan2(-u, v); for (let k = 0; k < 4; k++) { F.box(u, v, 26.4 + k * 1.15, 4.6, .12, .3, 0x9aa1a2, 0, t); for (let j = 0; j < 5; j++) { const o = -1.9 + j * .95; F.box(u + o * cos(t), v + o * sin(t), 26.5 + k * 1.15, .6, .55, .35, 0xf2f4ee, .7, t) } } }
  signs.hang(board('ESTADIO MUNICIPAL DE LA LÍNEA', '#24282c', '#f4f3ee'), ...F.at(-62.1, 0, 5.75), 16, 1, -PI / 2 - a)
});

// ---- municipal sports hall: white and blue under a segmental vault ----
group(3000, () => {
  const p = replace(8779.3, -3305.1, 12); if (!p) return;
  const q = ringOf(p), Y = foot(q), BLUE = 0x3f74b0, S = 0x6b9bd0;
  prism(q, Y - 1.5, Y + 9.6, WHITE, null); band(q, Y - 1.5, Y + 1, BLUE, .06);
  const [NW, SW, SE, NE] = q, m = 12, L = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], rise = t => 9.9 + 2.2 * (1 - (2 * t - 1) ** 2);
  for (let i = 0; i < m; i++) { const t = i / m, T = (i + 1) / m, w = L(NW, SW, t), W = L(NW, SW, T), e = L(NE, SE, t), E = L(NE, SE, T); face([[w[0], Y + rise(t), w[1]], [e[0], Y + rise(t), e[1]], [E[0], Y + rise(T), E[1]], [W[0], Y + rise(T), W[1]]], i > 6 && i < 9 ? 0xdfe3e4 : 0xeceeec) }
  for (const [A, B] of [[NW, SW], [NE, SE]]) face([[A[0], Y + 9.5, A[1]], ...Array.from({ length: m + 1 }, (_, i) => { const w = L(A, B, i / m); return [w[0], Y + rise(i / m), w[1]] }), [B[0], Y + 9.5, B[1]]], BLUE);
  for (const e of edgesOf(q)) {
    const long = e.d > 50;
    along(e, 5.4, .1, (t, i, n) => {
      const w = e.d / n / 2;
      pane(e, t - w, t - w + .5, Y, Y + 7.2, BLUE, .14);
      if (i === 0 || i === n - 1) { for (const o of [-1.1, 1.1]) { pane(e, t + o - .75, t + o + .75, Y + 3.8, Y + 6.2, 0x7f97a4, .1); for (const j of [-.25, .25]) pane(e, t + o + j - .04, t + o + j + .04, Y + 3.8, Y + 6.2, WHITE, .13); pane(e, t + o - .75, t + o + .75, Y + 4.9, Y + 5, WHITE, .13) } if (i) pane(e, t - 1.9, t + 1.9, Y, Y + 3, BLUE, .1) }
      else { pane(e, t - w + .6, t + w - .1, Y + 5.6, Y + 6.8, 0x5b7382, .1); for (let j = 1; j < 5; j++) pane(e, t - w + j * w * .4, t - w + j * w * .4 + .06, Y + 5.6, Y + 6.8, WHITE, .12); pane(e, t - w + .6, t + w - .1, Y + 1.7, Y + 2.7, 0xdfe5e8, .1) }
      // Little squares of two blues scattered over the top band.
      for (let j = 0; j < 7; j++) { const r = (sin(i * 12.9 + j * 78.2 + e.x) * 43758.5) % 1, o = t - w + .5 + Math.abs(r) * (2 * w - 1); pane(e, o, o + .42, Y + 7.6 + (j % 3) * .55, Y + 8.02 + (j % 3) * .55, j % 2 ? BLUE : S, .08) }
    });
    pane(e, 0, e.d, Y + 7.1, Y + 7.4, BLUE, .15); pane(e, 0, e.d, Y + 9.3, Y + 9.6, BLUE, .15); pane(e, 0, e.d, Y + 3.2, Y + 3.4, BLUE, .15);
    if (long) hangOn(e, e.d * (e.nz < 0 ? .62 : .4), Y + 7.6, board('POLIDEPORTIVO MUNICIPAL', '#f5f3ec', '#2a5f9e'), 14, 1.2, .2)
  }
});

// ---- market of La Concepción, as rebuilt: smooth white walls, tall slots of glass, thin eaves ----
group(2500, () => {
  const p = replace(8041.5, -3651.9, 9.2); if (!p) return;
  const q = ringOf(p), Y = foot(q), W = 0xf7f6f1, PALE = 0xdcdcd6;
  prism(q, Y - 1.5, Y + 8.2, W, null); prism(q, Y + 8.6, Y + 8.95, W, 0xe4e4de, 1.5); prism(q, Y + 8.2, Y + 8.6, 0x9fa8aa, null, -.5); band(q, Y - 1.5, Y + .3, PALE, .04);
  for (const e of edgesOf(q)) {
    along(e, 5.2, 1.6, (t, i) => {
      for (const o of [-1.15, .75]) { pane(e, t + o - .5, t + o + .7, Y + 4.4, Y + 7.3, PALE, .04); pane(e, t + o - .4, t + o + .6, Y + 4.5, Y + 7.2, 0x55707c, .08) }
      if (i % 3 === 1) { pane(e, t - 1.3, t + 1.3, Y, Y + 3, 0xc3c7c6, .07); for (const o of [-.65, 0, .65]) pane(e, t + o - .03, t + o + .03, Y, Y + 3, 0x8d9394, .1) } else if (i % 3 === 0) pane(e, t - .5, t + .5, Y, Y + 2.3, 0xcfd2d0, .07)
    });
    hangOn(e, e.d / 2, Y + 3.35, board('MERCADO DE LA CONCEPCIÓN', '#f7f6f1', '#3f5d70'), 8, .62, .14)
  }
  // Raised hall in the middle, from the orthophoto and the surface model.
  const c = q.reduce((s, v) => [s[0] + v[0] / 4, s[1] + v[1] / 4], [0, 0]), ring = (k, h) => q.map(v => [c[0] + (v[0] - c[0]) * k, Y + h, c[1] + (v[1] - c[1]) * k]);
  const A = ring(.62, 8.9), B = ring(.62, 10.4), C = ring(.02, 11.6);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([A[i], A[j], B[j], B[i]], 0x8fa3ab); face([B[i], B[j], C[j], C[i]], 0xdfe3e3) }
});

// ---- bus station: beige walls, a strip of high windows and a deep concrete fascia ----
group(1500, () => {
  const p = replace(8055.5, -3121.6, 6.5); if (!p) return;
  const q = ringOf(p), Y = foot(q), CON = 0xc4b48c;
  prism(q, Y - 1.5, Y + 4, 0xefdfb4, 0xa7a196); band(q, Y - 1.5, Y + 1.3, 0xb8936c, .06); band(q, Y + 3.7, Y + 4.1, CON, .5);
  prism(q, Y + 4, Y + 4.8, 0x6b7f86, null, -1.6); prism(q, Y + 4.8, Y + 6.6, CON, 0xb3ab9c, -1.1);
  for (const e of edgesOf(q)) if (e.d > 9) along(e, 4.2, .6, (t, i) => i % 3 === 1 ? pane(e, t - 1.5, t + 1.5, Y, Y + 2.9, GLASS, .1) : pane(e, t - .9, t + .9, Y + 1.6, Y + 2.9, 0x4a6470, .1));
  const e = longest(q), s = edgesOf(q).filter(k => k.nz < -.3 && k.d > 9)[0] ?? e;
  for (const k of new Set([e, s])) hangOn(k, k.d / 2, Y + 5.2, board('ESTACIÓN DE AUTOBUSES', '#c4b48c', '#4a3a2c'), 11, .9, -.9)
});

// ---- market stalls of calle Focona: two rows of steel sheds with roller shutters ----
// Grey shutters between posts, white sheet above and a low roof on a brown frame.
group(1200, () => {
  const STALLS = [[8265.6, -3225.4], [8256.2, -3198.5], [8263.1, -3168.5], [8254.3, -3157.4], [8250.5, -3088.6], [8249.1, -3069.3], [8257.7, -3083.6], [8259.4, -3056.8], [8260.8, -3083], [8262.2, -3108.9], [8264.4, -3149.9], [8264.4, -3153.9], [8273.3, -3182], [8274.3, -3205.6], [8275.9, -3234.9], [8266.6, -3244.7], [8266.5, -3266.9], [8246.6, -3017.1], [8257.1, -3004.5], [8247.3, -3043.4], [8258.4, -3030.4]];
  const NAMES = ['FRUTAS LA VEGA', 'FLORES MARINA', 'BAZAR LEVANTE', 'CALZADOS RUIZ', 'TELAS PALMA', 'EL RINCÓN DEL PAN', 'BOLSOS NÁCAR'], FRAME = 0x4a3226, GREY = 0xa3a7ab;
  const boards = NAMES.map(n => board(n, '#f4f4f0', '#2f6a3c'));
  STALLS.forEach(([x, z], n) => {
    const p = replace(x, z, 4.6); if (!p) return;
    const q = ringOf(p), Y = foot(q), e = longest(q), roof = n === 3 ? 0xa04a40 : 0xe4e6e6;
    prism(q, Y - 1, Y + 2.9, GREY, null); prism(q, Y + 2.9, Y + 4, 0xeceeee, null, .04);
    for (const k of edgesOf(q)) {
      const c = max(1, Math.round(k.d / 3.2)), w = k.d / c;
      for (let i = 0; i <= c; i++) { const t = min(k.d - .12, max(.12, i * w)); pane(k, t - .12, t + .12, Y - .5, Y + 4, FRAME, .1) }
      for (let i = 0; i < c; i++) for (let h = .35; h < 2.8; h += .35) pane(k, i * w + .2, (i + 1) * w - .2, Y + h, Y + h + .05, 0x868a8f, .06);
      if (k.d > 12) for (const i of [1, 4]) if (i < c && luck(k.x + i, k.z) > .35) hangOn(k, (i + .5) * w, Y + 3.4, boards[floor(luck(k.z, i) * 7)], min(2.9, w - .3), .7, .14)
    }
    const W = q.reduce((m, v) => max(m, abs((v[0] - e.x) * e.nx + (v[1] - e.z) * e.nz)), 0), s = 1, F = frame(e.x + e.u * e.d / 2 - e.nx * W / 2 * s, e.z + e.v * e.d / 2 - e.nz * W / 2 * s, atan2(e.nz, e.nx), Y);
    gable(F, -W / 2, W / 2, -e.d / 2, e.d / 2, 4.05, 5.3, roof, 0xeceeee, .7);
    for (const v of [-e.d / 2 - .7, e.d / 2 + .7]) for (const o of [-1, 1]) F.face([[o * (W / 2 + .7), v, 3.75], [0, v, 5.1], [0, v, 5.32], [o * (W / 2 + .7), v, 3.97]], FRAME)
  })
});

// ---- hospital: a stone podium and two ward wings joined by a bar ----
group(5000, () => {
  const p = replace(7793.8, -5013.7, 13); if (!p) return;
  const q = ringOf(p), Y = foot(q), B1 = 0xcdbb98, B2 = 0xb9a784, W = 0x51626a, PALE = 0xe9e6dd;
  // Stone courses with ribbon windows; solid: a share of each front is left blind.
  const storeys = (r, y, n, k = B1, solid = 0) => {
    prism(r, y - (y === Y ? 2 : 0), y + n * 4, k, 0x9b9890);
    for (const [j, e] of edgesOf(r).entries()) if (e.d > 5) {
      for (let c = 1; c < n * 4; c++) pane(e, 0, e.d, y + c - .03, y + c + .03, B2, .03);
      for (let i = 0; i < n; i++) {
        const from = .8 + solid * (e.d - 1.6) * ((i * 7 + j * 3) % 5 / 4), to = min(e.d - .8, from + (1 - solid) * (e.d - 1.6)), h = y + i * 4;
        pane(e, from, to, h + 1.35, h + 1.75, PALE, .06); pane(e, from, to, h + 1.75, h + 2.95, W, .08); for (let t = from + 1.3; t < to; t += 1.3) pane(e, t - .06, t + .06, h + 1.75, h + 2.95, PALE, .11);
        // Framed boxes that stand out of the ward fronts.
        if (n > 3 && i > 1 && e.d > 18 && (i + j) % 2) { const t = from + (to - from) * .35, G = frame(e.x + e.u * t, e.z + e.v * t, atan2(e.v, e.u), h), s = e.nx * -sin(G.a) + e.nz * cos(G.a) > 0 ? 1 : -1; G.box(0, s * .4, 1.2, 8, 2.2, 1, 0x5d6468); G.box(0, s * .93, 1.5, 7.4, 1.6, .06, 0x2c363b) }
      }
    }
  };
  storeys(q, Y, 2, B1, .25);
  const box = (x, z, X, Z, w) => { const d = hypot(X - x, Z - z), n = [-(Z - z) / d * w / 2, (X - x) / d * w / 2]; return [[x + n[0], z + n[1]], [X + n[0], Z + n[1]], [X - n[0], Z - n[1]], [x - n[0], z - n[1]]] };
  // Blocks over the podium, from the 2.5 m surface model.
  storeys(box(7750, -4985, 7778, -4924, 19), Y + 8, 1); storeys(box(7780, -5005, 7808, -4943, 18), Y + 8, 1); storeys(box(7788, -5040, 7862, -5055, 22), Y + 8, 1, B2);
  storeys(box(7825, -5006, 7828, -4966, 19), Y + 8, 5, B1, .35); storeys(box(7828, -4966, 7848, -4926, 19), Y + 8, 5, B1, .35); storeys(box(7879, -5001, 7880, -4954, 18), Y + 8, 5, B1, .5); storeys(box(7836, -4962, 7872, -4962, 13), Y + 8, 5, B1, .2);
  // Heliport on the roof.
  const hx = 7866.5, hz = -5021.5, H = Y + 30;
  tube(hx, Y + 7, hz, 13, 13, 22.4, B1, 28); tube(hx, H - .7, hz, 17, 17.4, .7, 0x8f8d86, 28, 0x7f8280);
  const ringAt = (r, R, k, n = 28) => { for (let i = 0; i < n; i++) { const c = (s, j) => [hx + s * cos(j * 2 * PI / n), H + .06, hz + s * sin(j * 2 * PI / n)]; face([c(r, i), c(r, i + 1), c(R, i + 1), c(R, i)], k) } };
  ringAt(12.6, 13.2, 0xf2f2ee); ringAt(8, 8.5, 0xd9a94a); block(hx, H, hz, 8, .12, 2.6, 0xf2f2ee, .25); block(hx, H, hz, 2.6, .13, 8, 0xf2f2ee, .25);
  for (const e of edgesOf(q).filter(e => e.d > 40).slice(0, 2)) hangOn(e, e.d / 2, Y + 8.2, board('HOSPITAL DE LA LÍNEA', '#cbbfa6', '#1f5d43'), 14, 1.3, .25);
  // Porch of the main entrance, to the car park.
  const g = edgesOf(q).find(e => hypot(e.x - 7742.2, e.z + 4968.5) < 1); if (g) { const G = frame(g.x + g.u * g.d * .5, g.z + g.v * g.d * .5, atan2(g.v, g.u), Y), s = g.nx * -sin(G.a) + g.nz * cos(G.a) > 0 ? 1 : -1; G.box(0, s * 4, 4, 22, .7, 8.6, 0xe4dcc8); for (const u of [-10, -3.4, 3.4, 10]) G.box(u, s * 7.6, -1, .5, 5, .5, 0x8f8878); G.box(0, s * .1, 0, 14, 3.4, .2, GLASS) }
});

// Plain body of a parish church: walls, dado, cornice and either a flat top or
// a hipped tiled roof that follows the outline.
const hall = (q, Y, h, wall, { dado, trim, tile, ridge = 2.4, flat = 0xb9ab90 } = {}) => {
  prism(q, Y - 1.5, Y + h, wall, tile ? null : flat);
  if (dado) band(q, Y - 1.5, Y + 1, dado, .05);
  if (trim) band(q, Y + h - .35, Y + h + .05, trim, .16);
  if (tile) {
    const c = q.reduce((s, v) => [s[0] + v[0] / q.length, s[1] + v[1] / q.length], [0, 0]), e = longest(q);
    // Every corner climbs to its own point of the ridge, drawn along the longest wall.
    const top = q.map(v => { const t = ((v[0] - c[0]) * e.u + (v[1] - c[1]) * e.v) * .72; return [c[0] + e.u * t, Y + h + ridge, c[1] + e.v * t] });
    q.forEach((v, i) => { const j = (i + 1) % q.length, W = q[j]; face([[v[0], Y + h, v[1]], [W[0], Y + h, W[1]], top[j], top[i]], tile) })
  }
};
const round = (e, t, y, r, k, out) => face(Array.from({ length: 16 }, (_, j) => { const s = t + r * cos(j * PI / 8); return [e.x + e.u * s + e.nx * out, y + r * sin(j * PI / 8), e.z + e.v * s + e.nz * out] }), k);
// Edge that starts at a corner, and a frame on it whose v grows towards the street.
const edgeAt = (q, x, z) => edgesOf(q).reduce((b, e) => hypot(e.x - x, e.z - z) < hypot(b.x - x, b.z - z) ? e : b);
const onEdge = (e, t, Y) => { const s = e.u * e.nz - e.v * e.nx > 0 ? 1 : -1, F = frame(e.x + e.u * t, e.z + e.v * t, atan2(e.v, e.u), Y); return { F, s } };

// ---- La Atunara: iglesia del Carmen ----
// White with blue edges: a tiled nave along the beach, two round windows and
// a door between them under a small bell gable.
group(3000, () => {
  const p = replace(9349.6, -5153.3, 6.8); if (!p) return;
  const q = ringOf(p), Y = foot(q), e = edgeAt(q, 9317.9, -5149.8), BLUE = 0x4f8fc4, a = atan2(e.v, e.u);
  hall(q, Y, 4.8, WHITE, { trim: BLUE }); band(q, Y - 1.5, Y + .8, BLUE, .05);
  // Nave: the long arm of the outline, tiled on both slopes.
  const F = frame((9349.6 + 9347.9) / 2, (-5153.3 - 5144.2) / 2, atan2(e.nz, e.nx), Y), dir = Math.sign((9330 - F.x) * -sin(F.a) + (-5150 - F.z) * cos(F.a));
  gable(F, -4.7, 4.7, dir > 0 ? 0 : -24, dir > 0 ? 24 : 0, 4.8, 6.9, 0xc87a50);
  const t = e.d * .53, { F: M, s: o } = onEdge(e, t, Y);
  for (const k of [-5.9, 7.8, 11.4]) { round(e, t + k, Y + 3, 1.05, BLUE, .1); round(e, t + k, Y + 3, .8, 0x2b3238, .14) }
  for (const k of [-7.4, -3.2, 3.2, 9.6]) pane(e, t + k - .22, t + k + .22, Y - .5, Y + 4.5, k * k > 40 ? WHITE : BLUE, .2);
  // Back wall: buttresses under little tiled caps, a round window among them.
  const k = edgesOf(q).filter(k => k.nz < -.7 && k.d > 8).sort((a, b) => b.d - a.d)[0];
  if (k) for (let i = 0; i < floor(k.d / 3.2); i++) { const t = 1.6 + i * 3.2; if (i % 4 === 1) round(k, t, Y + 3.2, .62, 0x2b3238, .12); else { pane(k, t - .3, t + .3, Y - .5, Y + 3.5, WHITE, .24); pane(k, t - .5, t + .5, Y + 3.5, Y + 3.7, TILE, .32) } }
  M.box(0, o * .3, -1, 4.2, 6.6, .8, WHITE); for (const u of [-2, 2]) { M.box(u, o * .75, -1, .4, 6.2, .2, BLUE); M.box(u, o * .5, 5.4, .5, 1, .5, WHITE); M.tube(u, o * .5, 6.4, .3, .02, .7, BLUE, 6) } M.box(0, o * .4, 5.2, 4.6, .3, 1.1, BLUE);
  arch(e, t, 2.7, Y, Y + 3.9, BLUE, .78); arch(e, t, 2, Y, Y + 3.5, 0x33281f, .84);
  M.box(0, o * .3, 5.5, 2.2, 2, .8, WHITE); M.box(0, o * .3, 7.5, 2.6, .22, 1.1, BLUE); for (const v of [o * .72, -o * .1]) M.face([[-1.3, v, 7.7], [1.3, v, 7.7], [0, v, 8.6]], WHITE);
  arch(e, t, 1, Y + 5.8, Y + 7.3, 0xa9cbe4, .74); M.tube(0, o * .8, 6.3, .3, .12, .5, 0x8a6a34, 8); cross(M, 0, o * .3, 8.5, .8);
  for (const u of [-3.6, 3.6]) { M.tube(u, o * 1.8, 0, .5, .4, .5, 0xb8926a, 8); M.tube(u, o * 1.8, .5, .7, .4, 1.3, 0x4a7d3e, 7) }
});

// ---- San Bernardo: twin towers with blue and white spires ----
group(3000, () => {
  const p = replace(9018.8, -4345, 7); if (!p) return;
  const q = ringOf(p), Y = foot(q), A = [8996.6, -4330.4], B = [9009.8, -4324.8], d = hypot(A[0] - B[0], A[1] - B[1]);
  // Front at the south-west end (v = 0), between the towers; the hall runs away from it.
  const a = atan2(A[1] - B[1], A[0] - B[0]), F = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, a, Y), g = Math.sign((9010 - F.x) * -sin(a) + (-4341 - F.z) * cos(a)), L = 20;
  hall(q, Y, 5.6, WHITE, { trim: OCRE, tile: 0xc27a4c, ridge: 2.8 }); band(q, Y - 1.5, Y + .5, 0xd9d4c6, .05);
  const out = -g * 1.1;
  F.face([[-d / 2, out, -1], [d / 2, out, -1], [d / 2, out, 6.4], [0, out, 9], [-d / 2, out, 6.4]], WHITE); F.box(0, out + g * .4, -1, d, 7.3, .7, WHITE);
  for (const s of [1, -1]) { F.face([[s * d / 2, out - g * .06, 6.2], [0, out - g * .06, 8.8], [0, out - g * .06, 9.35], [s * d / 2, out - g * .06, 6.75]], OCRE); for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) F.box(s * (d / 2 + .9), g * (6 + i * 2.7 + j * .3), 3.4, .5, 1.3, .12, 0x9aa3a5) }
  const e = { x: F.at(-d / 2, out)[0], z: F.at(-d / 2, out)[2], u: cos(a), v: sin(a), nx: sin(a) * g, nz: -cos(a) * g };
  arch(e, d / 2, 3, Y, Y + 4, OCRE, .1); arch(e, d / 2, 2.3, Y, Y + 3.6, 0x4a3020, .16); for (const o of [-3, 3]) arch(e, d / 2 + o, 1.2, Y + 2, Y + 4.4, GLASS, .1); cross(F, 0, out, 9.1, 1.2);
  for (const [s, h] of [[-1, 10.6], [1, 11.8]]) {
    const u = s * d / 2, v = -g * .4, w = 3.1;
    F.box(u, v, -1.5, w, h - 2, w, WHITE); F.box(u, v, h - 3.6, w + .7, .5, w + .7, OCRE); F.box(u, v, h - 3.1, w - .5, 2.7, w - .5, WHITE); F.box(u, v, h - .4, w + .5, .4, w + .5, OCRE);
    for (const [U, V, W, D] of [[0, 1, 1.2, .08], [0, -1, 1.2, .08], [1, 0, .08, 1.2], [-1, 0, .08, 1.2]]) F.box(u + U * (w - .5) / 2, v + V * (w - .5) / 2, h - 2.7, W, 1.9, D, 0x4a4238);
    // Spire: courses of blue and white tiles in turn.
    const m = 7, r = k => (w + .3) / 2 * (1 - k / m);
    for (let k = 0; k < m; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const c = (t, k) => { const g = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = g[i], Q = g[(i + 1) % 4]; return [u + (P[0] + (Q[0] - P[0]) * t) * r(k), v + (P[1] + (Q[1] - P[1]) * t) * r(k), h + k * .5] };
      F.face([c(j / 4, k), c((j + 1) / 4, k), c((j + 1) / 4, k + 1), c(j / 4, k + 1)], (j + k) % 2 ? 0x3f6fae : 0xf2f2ee)
    }
    cross(F, u, v, h + m * .5, .7)
  }
});

// ---- San Pío X: ochre walls, a stepped bell wall over calle del Ángel ----
group(2500, () => {
  const p = replace(8119.8, -4115.5, 11); if (!p) return;
  const q = ringOf(p), Y = foot(q), PEACH = 0xf0c48c, RED = 0xb9684e;
  hall(q, Y, 10.4, PEACH, { dado: RED, trim: 0xd9a066, tile: TILE, ridge: 2.4 });
  for (const e of edgesOf(q)) if (e.d > 9) along(e, 4.2, .8, t => { pane(e, t - 2.1, t - 1.7, Y - 1, Y + 10, 0xe2ad72, .12); pane(e, t - .5, t + .5, Y + 7, Y + 9, 0x7a5236, .08); pane(e, t - .5, t + .5, Y + 3, Y + 5, 0x7a5236, .08) });
  const F = frame(8147.6, -4096.4, atan2(-4090.9 + 4099.7, 8147.5 - 8150.6), Y);
  F.box(0, 0, -1.5, 5.6, 17.2, 4.2, PEACH); F.box(2.2, 0, 15.7, 1.2, 1.8, 4.2, PEACH); F.box(-3.4, 0, -1.5, 1.4, 13.4, 3.4, PEACH); F.box(-4.5, 0, -1.5, 1.2, 11.6, 3, PEACH); F.box(2.2, 0, 17.5, 1.5, .25, 4.5, TILE); F.box(-.6, 0, 15.7, 4.2, .9, .1, 0xb9bfbe);
  for (const h of [6, 10]) F.box(-3.4, 0, h, .7, 1.6, 3.5, 0x7a5236); cross(F, 2.2, 0, 17.6, 1)
});

// ---- santuario del Sagrado Corazón: a low ochre hall behind a white sheet porch ----
group(2000, () => {
  const p = replace(7187.2, -4400.4, 8); if (!p) return;
  const q = ringOf(p), Y = foot(q), OC = 0xe6cf98;
  hall(q, Y, 5.6, OC, { flat: 0xa89c80 });
  const c = [7203, -4385], inner = q.map(v => [c[0] + (v[0] - c[0]) * .62, c[1] + (v[1] - c[1]) * .62]); prism(inner, Y + 5.6, Y + 8.4, OC, 0xa89c80);
  for (const e of edgesOf(q)) if (e.d > 6) for (let i = 0; i < floor((e.d - 2) / .5); i++) pane(e, 1 + i * .5, 1.22 + i * .5, Y + .6, Y + 3, 0x9a5a3a, .08);
  // Porch towards calle Virgen Purísima Concepción.
  const e = edgeAt(q, 7210.8, -4404.1), { F, s } = onEdge(edgeAt(q, 7204.5, -4401.5), 3, Y);
  F.face([[-6, s * 1, 4.6], [6, s * 1, 4.6], [4.4, s * 7.5, 4.6], [-4.4, s * 7.5, 4.6]], 0xd9dde0); F.face([[-6, s * 1, 6.2], [6, s * 1, 6.2], [4.4, s * 7.5, 6.2], [-4.4, s * 7.5, 6.2]], 0xeef0f1);
  for (const [A, B] of [[[-6, 1], [-4.4, 7.5]], [[-4.4, 7.5], [4.4, 7.5]], [[4.4, 7.5], [6, 1]]]) F.face([[A[0], s * A[1], 4.6], [B[0], s * B[1], 4.6], [B[0], s * B[1], 6.2], [A[0], s * A[1], 6.2]], 0xf2f4f5, -1);
  for (const u of [-3.6, 3.6]) F.tube(u, s * 6.6, -1, .22, .22, 5.6, 0xb9684e, 8); F.box(0, s * .4, 0, 3, 3.4, .5, 0x8a4a2a)
});

// ---- San José: folded brick walls, a bell lantern and a tall cross ----
group(2500, () => {
  const p = replace(8528.1, -4433.3, 8.6); if (!p) return;
  const q = ringOf(p), Y = foot(q), BRICK = 0xc4744e, D = 0xa85c3c;
  prism(q, Y - 1.5, Y + 8.4, BRICK, 0xa07a62); for (let i = 0; i < 14; i++) band(q, Y + i * .6, Y + i * .6 + .05, D, .02); band(q, Y + 8.2, Y + 8.5, D, .06);
  for (const e of edgesOf(q)) if (e.d > 7) { const m = e.d / 2; for (const o of [-2, 0, 2]) for (let k = 0; k < 4; k++) pane(e, m + o - .3, m + o + .3, Y + 2.2 + k * 1.1, Y + 3 + k * 1.1, 0x33281f, .06) }
  // Porches at the two folded corners of the street side.
  for (const [x, z] of [[8509.3, -4457.4], [8525.5, -4451.3]]) { const e = edgeAt(q, x, z), t = min(4, e.d / 2); pane(e, t - 2.4, t + 2.4, Y, Y + 3.3, 0x2b2320, .08); pane(e, t - 2.6, t + 2.6, Y + 3.3, Y + 3.9, D, .3) }
  const F = frame(8517, -4452, 0, Y); F.box(-1.5, -4.6, -1, 1.1, 12, 1.3, BRICK); F.tube(-3.4, -5.4, 0, .11, .08, 18, 0x7d8285, 6); F.box(-3.4, -5.4, 16, 2.6, .16, .16, 0x7d8285);
  for (let i = 0; i < 6; i++) { const c = 2 + 1.7 * cos(i * PI / 3), d = 1 + 1.7 * sin(i * PI / 3); F.tube(c, d, 8.4, .07, .07, 3, IRON, 5); F.tube(2 + 1.1 * cos(i * PI / 3), 1 + 1.1 * sin(i * PI / 3), 9.4, .34, .14, .6, 0x5a5348, 7) }
  F.tube(2, 1, 11.3, 2, .1, 1, IRON, 8); cross(F, 2, 1, 12.2, 1)
});

// ---- San Pedro: ochre with red pilasters, a rose window and a stone portal ----
group(2500, () => {
  const p = replace(7699.9, -4041.1, 13); if (!p) return;
  const q = ringOf(p), Y = foot(q), OC = 0xecd596, RED = 0xb8464a, ST = 0xd9c9a8;
  hall(q, Y, 11.6, OC, { dado: RED, trim: RED, tile: TILE, ridge: 2.2 });
  for (const e of edgesOf(q)) if (e.d > 10) along(e, 5.2, .1, (t, i, n) => { if (e.x === 7699.9) return; const w = e.d / n / 2; pane(e, t - w, t - w + .8, Y - 1, Y + 11.4, RED, .22); { pane(e, t - .75, t + .75, Y + 5.6, Y + 8.2, RED, .1); pane(e, t - .5, t + .5, Y + 5.9, Y + 7.9, 0x33383a, .14) } });
  // East front: a gable over the rose window, and the bell tower on its left corner.
  const e = edgeAt(q, 7699.9, -4041.1), m = 12.7, { F, s } = onEdge(e, m, Y), k = edgeAt(q, 7699.9, -4041.1).u * cos(F.a) + e.v * sin(F.a);
  F.box(0, s * .1, -1.5, 14.6, 13, .9, OC); F.face([[-7.5, s * .56, 11.2], [7.5, s * .56, 11.2], [0, s * .56, 14.4]], OC);
  for (const u of [-7, 7]) F.box(u, s * .5, -1.5, .9, 13, .6, RED);
  for (const o of [-1, 1]) F.face([[o * 7.9, s * .75, 11], [0, s * .75, 14.2], [0, s * .75, 15], [o * 7.9, s * .75, 11.8]], RED), F.face([[o * 7.9, s * .75, 11.8], [0, s * .75, 15], [0, s * -.6, 15], [o * 7.9, s * -.6, 11.8]], RED);
  round(e, m, Y + 9.4, 1.6, RED, .66); round(e, m, Y + 9.4, 1.25, OC, .7); round(e, m, Y + 9.4, 1, 0x3a4a52, .74);
  F.box(0, s * .7, -1, 5.4, 5, .8, ST); F.box(0, s * .8, 4, 6, .4, 1.1, ST); arch(e, m, 2.6, Y, Y + 3.5, 0x4a3020, 1.15); for (const u of [-2.4, 2.4]) { F.box(u, s * 1.2, -1, .5, 5, .3, 0xc9b88f); F.tube(u, s * .9, 4.4, .4, .04, 1.9, ST, 4) } F.box(0, s * .9, 4.4, .28, 2.2, .3, ST); F.box(0, s * .9, 5.7, 1.2, .28, .3, ST);
  { const u = -(m - 2.4) * k, v = -s * 2; F.box(u, v, -1.5, 5, 19.5, 5, OC); for (const [U, V] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.box(u + U * 2.3, v + V * 2.3, -1.5, .8, 19.5, .8, RED); F.box(u, v, 13, 5.6, .5, 5.6, RED); F.box(u, v, 18, 5.8, .5, 5.8, RED); for (const [U, V, w, d] of [[0, 2.55, 1.5, .06], [0, -2.55, 1.5, .06], [2.55, 0, .06, 1.5], [-2.55, 0, .06, 1.5]]) { F.box(u + U, v + V, 14.2, w, 3, d, 0x4a4238); for (const h of [4.6, 8.6]) { F.box(u + U, v + V, h - .2, w ? w * .9 : w, 2, d * .9, RED); F.box(u + U * 1.02, v + V * 1.02, h, w * .6, 1.6, d * .6, 0x33383a) } } F.tube(u, v, 18.5, 3.6, .1, 3, TILE, 4); cross(F, u, v, 21.4, 1) }
  // Lantern over the crossing, read from the surface model.
  const T = frame(7667, -4041, atan2(-4060.1 + 4041.1, 7693.3 - 7699.9), Y); T.box(0, 0, 8, 6, 6, 6, OC); T.box(0, 0, 13.6, 6.5, .4, 6.5, RED); T.tube(0, 0, 14, 4.4, .1, 2.6, TILE, 4)
});

// ---- Santiago Apóstol: white block and stone, a porch on ochre columns, a round brick tower ----
group(2500, () => {
  const p = replace(8866.9, -3584.8, 8.5); if (!p) return;
  const q = ringOf(p), Y = foot(q), SAND = 0xd2b184, W = 0xf1efe8;
  hall(q, Y, 7.6, SAND, { flat: 0xaaa497 }); band(q, Y - 1.5, Y + 1.6, W, .06);
  const e = edgeAt(q, 8866.6, -3569.9), { F, s } = onEdge(e, 13, Y);
  pane(e, 17, e.d - .3, Y - .5, Y + 4.4, W, .1); for (let i = 0; i < 24; i++) if (i % 8 < 6) pane(e, 18 + i * .55, 18.28 + i * .55, Y + 1.7, Y + 2.8, 0x3a3f40, .14);
  pane(e, 11.4, 14.6, Y, Y + 4, 0x6b3a22, .12); pane(e, 12.96, 13.04, Y, Y + 4, 0x3a2014, .15);
  F.box(0, s * 3.2, 4.8, 15, .7, 7, 0xd9b98c); F.box(0, s * 3.2, 5.5, 15.2, .15, 7.2, 0xb0603f); for (const u of [-6.6, 0, 6.6]) { F.tube(u, s * 6, -1, .42, .42, 5, 0xe0a860, 12); F.tube(u, s * 6, 4, .12, .12, .9, W, 6) }
  // Calle Santiago: courses of pale block and five tall lights behind bars.
  const w = edgesOf(q).filter(e => e.d > 6 && e.nx < -.7).sort((a, b) => b.d - a.d)[0];
  if (w) { pane(w, 0, w.d, Y - .5, Y + 7.5, 0xd6d3cb, .07); for (let h = .8; h < 7.4; h += 1.3) pane(w, 0, w.d, Y + h, Y + h + .45, 0xc4c0b6, .09); for (let i = 0; i < 5; i++) pane(w, w.d / 2 - 2.6 + i * 1.1, w.d / 2 - 1.9 + i * 1.1, Y + 1.4, Y + 4.2, 0x2b3238, .12) }
  tube(8922.6, Y - 1.5, -3566.6, 2.6, 2.6, 15.6, 0xb87a54, 14, 0x9a6242); for (let i = 0; i < 10; i++) tube(8922.6, Y + 1.4 * i, -3566.6, 2.63, 2.63, .06, 0x96583a, 14); tube(8922.6, Y + 14.1, -3566.6, 1.2, .05, 5, 0x5d6468, 6); solidBox(8922.6, -3566.6, 5, 5, 0)
});

// ---- teatro Paseo de La Velada: a pale box with two dark lines of little windows ----
group(2500, () => {
  const p = replace(8273.5, -3991.4, 12.6); if (!p) return;
  const q = ringOf(p), Y = foot(q), PALE = 0xe9dcd4, DARK = 0xb3a39c;
  prism(q, Y - 1.5, Y + 9.2, PALE, 0xb5aca4); band(q, Y - 1.5, Y + .5, 0xbcaea6, .05); band(q, Y + 9, Y + 9.3, 0xd6c8c0, .08);
  for (const e of edgesOf(q)) if (e.d > 24) for (const y of [4, 6.6]) { pane(e, 0, e.d, Y + y, Y + y + .55, DARK, .05); along(e, 1.7, 3, t => { pane(e, t - .3, t + .3, Y + y - .02, Y + y + .56, 0x8a6a4a, .08); pane(e, t - .2, t + .2, Y + y + .08, Y + y + .46, 0x2b3238, .1) }) }
  // Stage house and the raised hall behind it.
  const F = frame(8284.5, -3981, atan2(-3990.2 + 3957.5, 8297.9 - 8292.8), Y); F.box(8, 0, 9.2, 12, 4.2, 14, PALE); F.box(-6, 0, 9.2, 16, 2.2, 13, PALE); F.box(8, 0, 13.3, 12.3, .25, 14.3, 0xd6c8c0);
  // Entrance to calle del Teatro: a tall opening and slanted lattices.
  const e = edgeAt(q, 8272.4, -3960.9), m = e.d / 2; arch(e, m, 7.4, Y, Y + 8.4, 0xd9b98c, .1); pane(e, m - 2.6, m + 2.6, Y, Y + 4.2, 0x3a4a52, .16); for (let i = 0; i < 12; i++) pane(e, m - 3.4 + i * .6, m - 3.3 + i * .6, Y, Y + 4.2, WHITE, .2);
  for (const o of [-1, 1]) for (let i = 0; i < 8; i++) { const t = m + o * (5 + i * .5); pane(e, t - .06, t + .06, Y + .3, Y + 4, WHITE, .2) }
  hangOn(e, m, Y + 5.2, board('TEATRO PASEO DE LA VELADA', '#e9dcd4', '#5a3a2a'), 6.6, .6, .24)
});

// ---- hotel of avenida del Ejército: white parapets over red recesses on a slate base ----
group(6000, () => {
  const p = replace(7814.4, -3169, 27.6), y = replace(7847.6, -3151.6, 4.6); if (!p || !y) return;
  const q = ringOf(p), Y = foot(q), RED = 0x8f3226, BAND = 0xefe6da, n = 7, h0 = 6.6, step = 3;
  prism(q, Y - 1.5, Y + h0, 0x9a8468, null, .1); prism(q, Y + h0, Y + h0 + n * step, RED, 0xb0a89c, -1.3);
  prism(ringOf(y), Y - 1.5, Y + 4.6, 0x9a8468, 0xb7afa2);
  for (let i = 0; i <= n; i++) { const b = Y + h0 + i * step; if (i < n) { prism(q, b - .05, b + 1.4, BAND, null, .12); prism(q, b - .15, b, 0xd9cfc2, 0xc9bfb0, .1) } else { prism(q, b - .5, b + .5, BAND, null, .12); prism(q, b - .2, b, 0xd9cfc2, 0xb0a89c, .1) } }
  const slate = [0x8a6a48, 0xa89a80, 0x5f6a70, 0x7a4e30, 0xc0b090, 0x6d6456];
  for (const e of edgesOf(q)) {
    if (e.d > 3) for (let i = 0; i < floor(e.d / 1.3); i++) for (let k = 0; k < 6; k++) { const r = Math.abs(sin(i * 12.9 + k * 78.2 + e.x) * 43758.5) % 1; if (r < .72) pane(e, i * 1.3 + r * .4, i * 1.3 + 1.2, Y + k * 1.05, Y + k * 1.05 + 1, slate[floor(r * 8)], .13) }
    if (e.d > 9) {
      along(e, 4.4, .5, (t, i) => { pane(e, t - 1.4, t + 1.4, Y, Y + 3, i % 3 ? 0xa84a3c : GLASS, .17); pane(e, t - 1.3, t + 1.3, Y + 3.9, Y + 5.6, 0x3a4a52, .17) });
      // Glazed doors at the back of the balconies and the walls between rooms.
      const r = { ...e, x: e.x - e.nx * 1.3, z: e.z - e.nz * 1.3 };
      along(e, 4, 1.4, t => { for (let k = 0; k < n; k++) pane(r, t - 1.1, t + 1.1, Y + h0 + k * step, Y + h0 + k * step + 2.3, 0x33424a, .05); const G = frame(e.x + e.u * (t + 2) - e.nx * .6, e.z + e.v * (t + 2) - e.nz * .6, atan2(e.v, e.u), Y); G.box(0, 0, h0, .16, n * step, 1.2, RED) })
    }
  }
  const e = edgesOf(q).filter(k => k.nz < -.7).reduce((b, k) => k.d > b.d ? k : b); hangOn(e, e.d / 2, Y + h0 + n * step + .6, board('HOTEL CAMPO DE LA VERJA', '#efe6da', '#7a2a20'), 16, 1.6, .2)
});

// ---- palacio de congresos: cream drum with a glazed front to the frontier ----
group(5000, () => {
  const p = replace(7892.6, -3136.4, 12); if (!p) return;
  const q = ringOf(p), Y = foot(q), C = 0xe9dcc0;
  prism(q, Y - 1.5, Y + 11.4, C, 0xb9b0a0); band(q, Y - 1.5, Y + 1, 0xb5a78c, .05); band(q, Y + 11, Y + 11.5, 0xd6c8aa, .14);
  // Auditorium above, higher towards its front.
  const c = [7862, -3104], up = (k, h, H, kol) => prism([[7848, -3118], [7879, -3107], [7871, -3079], [7853, -3083]].map(v => [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k]), Y + h, Y + H, kol, 0xa9a59b); up(1, 11.4, 15.4, C); up(.8, 15.4, 18.4, 0xdfe0dc);
  for (const e of edgesOf(q)) if (e.d > 9 && e.nz < .75) along(e, 3.6, 1, (t, i) => i % 2 ? pane(e, t - 1.4, t + 1.4, Y + 6.4, Y + 7.6, 0x4a6470, .08) : 0);
  const e = edgeAt(q, 7852.6, -3080.9), { F, s } = onEdge({ ...e, u: .94, v: .342, nx: -.342, nz: .94 }, 9, Y), w = 11.4;
  F.box(0, s * .4, 11, w * 2 + 2, 6, 2, C); F.box(0, s * 1, -1, w * 2, 12, 1, 0x3f7fa8); for (let i = 0; i < 9; i++) F.box(0, s * 1.6, 3.2 + i * .9, w * 2, .1, .3, i % 2 ? 0x2a5670 : 0xbcd8e6);
  for (let i = 0; i <= 6; i++) F.box(-w + i * w / 3, s * 2, -1, .55, 12, .8, C); F.box(0, s * 1.55, 0, w * 2 - 1, 2.8, .1, 0x2c363b);
  signs.hang(board('PALACIO DE CONGRESOS Y EXPOSICIONES', '#e9dcc0', '#8a6a4a'), ...F.at(0, s * 1.5, 13.4), 19, 1.3, F.a + (s > 0 ? 0 : PI))
});

signs.finish();
