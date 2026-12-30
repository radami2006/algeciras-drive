import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { beam, block, face, tube } from '../scene/monument.js';
import { arch, edgesOf, flag, frame, group, lantern, pane, prism, replace, ringOf } from '../scene/fixtures.js';
import { placards } from '../scene/placards.js';

// La Línea: bullring, stadium, sports hall, covered market, bus station,
// hospital, congress palace, hotel and parish churches. Outlines: Catastro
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
// White, wine-red doors and small windows of three lights under a tiled ring;
// only the half towards calle Alemania has its frame of ochre pilasters.
group(6000, () => {
  replace(8328.9, -4241.7, 7.4);
  const cx = 8354.9, cz = -4208.6, Y = y0(cx, cz), n = 48, R = 42, RED = 0x8f2430;
  const at = (r, i, h) => [cx + r * cos(i * 2 * PI / n), Y + h, cz + r * sin(i * 2 * PI / n)];
  for (let i = 0; i < n; i++) {
    const strip = (r, h, S, H, k) => face([at(r, i, h), at(r, i + 1, h), at(S, i + 1, H), at(S, i, H)], k);
    strip(R, -1.5, R, 7.1, WHITE); strip(R, 7.1, R + .5, 7.1, 0xc98a5a); strip(R + .5, 7.05, R - 6.6, 8, TILE); strip(R - 6.6, 8, R - 6.6, 7.3, 0x5b3a24);
    for (let k = 0; k < 8; k++) { const r = R - 1 - k * 1.75; strip(r, 5.2 - k * .52, r - 1.75, 5.2 - k * .52, k % 2 ? 0xc9c3b4 : 0xb9b2a2); strip(r - 1.75, 5.2 - k * .52, r - 1.75, 4.68 - k * .52, 0xa59c88) }
    strip(27, 1.1, 27, .1, WHITE); strip(27, .12, 25.2, .12, 0xd0a866); strip(25.2, 0, 25.2, 1.35, 0xa3261f); strip(25.2, .12, 0, .16, 0xdcc193);
    if (i % 2 === 0) { const c = at(R - 6.5, i, 0); block(c[0], Y + 3, c[2], .2, 4.4, .2, 0xf1efe6) }
    const A = at(R, i, 0), B = at(R, i + 1, 0), d = hypot(B[0] - A[0], B[2] - A[2]), e = { x: A[0], z: A[2], u: (B[0] - A[0]) / d, v: (B[2] - A[2]) / d }; e.nx = e.v; e.nz = -e.u;
    const east = A[0] > cx + 6, gate = i % 12 === 6;
    if (east) { strip(R + .14, 3.5, R + .14, 3.85, OCRE); strip(R + .14, 6.7, R + .14, 7.1, OCRE); pane(e, 0, .5, Y - .6, Y + 7, OCRE, .16) }
    if (gate) { arch(e, d / 2, 3.9, Y, Y + 3.7, OCRE, .12); arch(e, d / 2, 3.3, Y, Y + 3.4, RED, .18); pane(e, d / 2 - .04, d / 2 + .04, Y, Y + 3.2, 0x5b1620, .2) }
    else if (i % 2) { arch(e, d / 2, 1.7, Y, Y + 2.7, RED, .14); pane(e, d / 2 - .03, d / 2 + .03, Y, Y + 2.5, 0x5b1620, .16) }
    if (i % 2 === 0 || east) {
      pane(e, d / 2 - 1.05, d / 2 + 1.05, Y + 4.5, Y + 6, east ? OCRE : 0xd8d2c2, .1); pane(e, d / 2 - .9, d / 2 + .9, Y + 4.62, Y + 5.88, 0x2b3238, .14);
      for (const o of [-.3, .3]) pane(e, d / 2 + o - .04, d / 2 + o + .04, Y + 4.62, Y + 5.88, WHITE, .17); pane(e, d / 2 - .9, d / 2 + .9, Y + 5.4, Y + 5.47, WHITE, .17)
    }
  }
  for (const i of [9, 11, 13, 15]) { const p = at(R - .6, i, 0); flag(p[0], p[2], Y + 7.2, 3.4, ['spain', 'andalucia', 'linea', 'spain'][(i - 9) / 2]) }
  signs.hang(board('PLAZA DE TOROS', '#f7f4e8', '#8f2430'), cx, Y + 3.85, cz + R + .3, 6, .5, 0)
});

// ---- municipal stadium, as rebuilt: grey concrete round four stands ----
group(5000, () => {
  const Q = [8892.4, -3216.1, 8895.2, -3109.5, 8898.4, -3109.6, 8898.7, -3102.3, 8904.6, -3102.5, 8904.6, -3098.6, 8908.4, -3098.6, 8913.1, -3094.5, 8913.2, -3090.1, 8917.3, -3090.1, 8917.3, -3085.2, 8925, -3085.4, 8925, -3090.1, 8993.2, -3092.1, 8993.4, -3087.5, 9001.1, -3087.7, 9001, -3092.6, 9004.7, -3092.6, 9004.5, -3097.4, 9008.2, -3101.7, 9013.2, -3101.7, 9013.1, -3105.7, 9018.5, -3105.7, 9019.1, -3113.4, 9015.5, -3219.7, 9014.3, -3226.8, 9008.7, -3226.6, 9008.7, -3230.8, 9004.2, -3230.7, 9000.5, -3234.1, 9000.3, -3238.9, 8995.7, -3238.8, 8995.5, -3243.9, 8988.2, -3243.8, 8988.3, -3238.8, 8920.2, -3236.9, 8919.9, -3241.4, 8911.9, -3241.1, 8912.3, -3236.2, 8908.1, -3236, 8908.2, -3231.3, 8904.3, -3227.5, 8899.8, -3227.3, 8900, -3223, 8894.9, -3222.9, 8895.1, -3216.1];
  replace(8892.5, -3210.3, 10);
  const q = ringOf(Q), cx = 8956.6, cz = -3164.2, a = -.0277, Y = y0(cx, cz) + .1, F = frame(cx, cz, a, Y), GREY = 0xb2b0a8, PALE = 0xcfccc2, DARK = 0x24282c;
  const sheet = (u, U, v, V, k, h = 0, H = h) => F.face([[u, v, h], [U, v, H], [U, V, H], [u, V, h]], k);
  const base = low(q) - 1;
  prism(q, base, Y + 5.6, GREY, null); prism(q, Y + 5.3, Y + 5.6, 0x9b9991, null, .08); prism(q, base, Y + .7, 0x8d8b84, null, .05);
  // Inner face and coping of the same wall, so it reads as a wall and not a sheet.
  const inner = prism(q, Y, Y + 5.6, 0xa5a39b, null, -.4); q.forEach((p, i) => { const j = (i + 1) % q.length; face([[...[p[0], Y + 5.6, p[1]]], [q[j][0], Y + 5.6, q[j][1]], [inner[j][0], Y + 5.6, inner[j][1]], [inner[i][0], Y + 5.6, inner[i][1]]], PALE) });
  for (const e of edgesOf(q)) {
    if (e.d > 1.5) solidBox((e.x + e.X) / 2 - e.nx * .4, (e.z + e.Z) / 2 - e.nz * .4, e.d, .9, atan2(e.v, e.u));
    // Vertical joints of the panels; shutters under the long sides.
    if (e.d > 12) along(e, 6, .3, (t, i) => { pane(e, t - 3, t - 2.92, base, Y + 5.3, 0x8f8d86, .03); if (i % 3 === 1) pane(e, t - 1.4, t + 1.4, base, Y + 2.9, 0x43484c, .04) })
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
    G.box(0, 0, -1, 15, 8, 8.4, 0xbab8b0); G.box(0, 0, 6.8, 15.2, .4, 8.6, 0xd6d3ca); G.box(0, s * 4.23, 0, 5.4, 3.6, .1, DARK); for (const o of [-2.1, -.7, .7, 2.1]) G.box(o, s * 4.3, 0, .1, 3.6, .1, 0x8f969a);
    const p = G.at(-5.4, s * 4.32, 5.2); signs.hang(board(name, '#bab8b0', '#24282c'), ...p, 1.8, .9, s > 0 ? -G.a : PI - G.a)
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
  const p = replace(8779.3, -3305.1, 12.4); if (!p) return;
  const q = ringOf(p), Y = foot(q), BLUE = 0x2a5f9e, S = 0x4d7fb8;
  prism(q, Y - 1.5, Y + 9.6, WHITE, null); band(q, Y - 1.5, Y + 1, BLUE, .06);
  const [NW, SW, SE, NE] = q, m = 12, L = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], rise = t => 9.6 + 2.7 * (1 - (2 * t - 1) ** 2);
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

// ---- market of La Concepción: two storeys of white arches ----
group(2500, () => {
  const p = replace(8041.5, -3651.9, 9.7); if (!p) return;
  const q = ringOf(p), Y = foot(q), BLUE = 0x2f66a6;
  prism(q, Y - 1.5, Y + 8.4, WHITE, null); band(q, Y - 1.5, Y + .5, 0xb9b2a4, .06); band(q, Y + 4.2, Y + 4.55, 0xe4e0d4, .2); band(q, Y + 8, Y + 8.4, 0xe4e0d4, .3);
  for (const e of edgesOf(q)) {
    along(e, 4.1, 1, (t, i, n) => {
      const door = i === floor(n / 2);
      arch(e, t, 3, Y + .1, Y + 3.9, 0xe4e0d4, .06); arch(e, t, 2.5, Y + .1, Y + 3.65, door ? 0x3f5d70 : 0x6f93b8, .1); arch(e, t, 2.7, Y + 4.8, Y + 7.6, 0xe4e0d4, .06); arch(e, t, 2.3, Y + 4.95, Y + 7.4, 0x7fa3c4, .1);
      for (const [y, h] of [[.1, 3.6], [4.95, 2.4]]) { for (const o of [-.6, 0, .6]) pane(e, t + o - .04, t + o + .04, Y + y, Y + y + h - .3, WHITE, .14); pane(e, t - 1.15, t + 1.15, Y + y + h * .5, Y + y + h * .5 + .08, BLUE, .15) }
    });
    hangOn(e, e.d / 2, Y + 8.5, board('MERCADO DE LA CONCEPCIÓN', '#f5f3ec', '#2f66a6'), 9, .75, .32)
  }
  // Blue tiles: a hipped ring round the middle hall and its lantern.
  const c = q.reduce((s, v) => [s[0] + v[0] / 4, s[1] + v[1] / 4], [0, 0]), ring = (k, h) => q.map(v => [c[0] + (v[0] - c[0]) * k, Y + h, c[1] + (v[1] - c[1]) * k]);
  const A = ring(1.015, 8.4), B = ring(.8, 11), C = ring(.6, 8.7), D = ring(.6, 10.4), E = ring(.02, 12);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; for (const [P, Q, k] of [[A, B, 0x3b6fa8], [B, C, 0x3767a0], [C, D, WHITE], [D, E, 0xc9d3da]]) face([P[i], P[j], Q[j], Q[i]], k) }
});

// ---- bus station: cream walls between a brown base and a deep canopy ----
group(1500, () => {
  const p = replace(8055.5, -3121.6, 6.5); if (!p) return;
  const q = ringOf(p), Y = foot(q), BROWN = 0x9a5f3f;
  prism(q, Y - 1.5, Y + 5.4, CREAM, 0xa7a196); band(q, Y - 1.5, Y + .9, BROWN, .06); prism(q, Y + 4.9, Y + 5.5, 0x5f3d2c, 0x5f3d2c, 1.7); prism(q, Y + 5.5, Y + 7, CREAM, 0xb3ab9c, -2.6);
  for (const e of edgesOf(q)) if (e.d > 9) along(e, 4.2, .6, (t, i) => i % 3 === 1 ? pane(e, t - 1.5, t + 1.5, Y, Y + 3, GLASS, .1) : pane(e, t - 1.4, t + 1.4, Y + 1.9, Y + 3.1, 0x4a6470, .1));
  const e = longest(q), s = edgesOf(q).filter(k => k.nz < -.3 && k.d > 9)[0] ?? e;
  for (const k of new Set([e, s])) hangOn(k, k.d / 2, Y + 5.7, board('ESTACIÓN DE AUTOBUSES', '#e6d6b4', '#5f3d2c'), 11, .9, .2)
});

// ---- hospital: long beige bands, stepping up to the ward block ----
group(5000, () => {
  const p = replace(7793.8, -5013.7, 13); if (!p) return;
  const q = ringOf(p), Y = foot(q), B1 = 0xcbbfa6, B2 = 0xb3a78f, W = 0x51626a;
  const storeys = (r, y, n, k = B1) => {
    prism(r, y - (y === Y ? 2 : 0), y + n * 4, k, 0x9b9890);
    for (let i = 0; i < n; i++) { band(r, y + i * 4 + 3.4, y + i * 4 + 4.05, B2, .16); for (const e of edgesOf(r)) if (e.d > 5) { pane(e, .8, e.d - .8, y + i * 4 + 1.3, y + i * 4 + 2.9, W, .08); along(e, 2.6, .8, t => pane(e, t - 1.42, t - 1.18, y + i * 4 + 1.3, y + i * 4 + 2.9, k, .12)) } }
  };
  storeys(q, Y, 2);
  const box = (x, z, X, Z, w) => { const d = hypot(X - x, Z - z), n = [-(Z - z) / d * w / 2, (X - x) / d * w / 2]; return [[x + n[0], z + n[1]], [X + n[0], Z + n[1]], [X - n[0], Z - n[1]], [x - n[0], z - n[1]]] };
  // Blocks over the podium, from the 2.5 m surface model.
  storeys(box(7750, -4985, 7778, -4924, 19), Y + 8, 1); storeys(box(7780, -5005, 7808, -4943, 18), Y + 8, 1); storeys(box(7788, -5040, 7862, -5055, 22), Y + 8, 1, B2);
  storeys(box(7806, -5000, 7822, -4962, 19), Y + 8, 4); storeys(box(7826, -4958, 7842, -4925, 24), Y + 8, 4); storeys(box(7864, -4999, 7873, -4966, 21), Y + 8, 4);
  // Heliport on the roof.
  const hx = 7866.5, hz = -5021.5, H = Y + 28;
  tube(hx, Y + 7, hz, 16, 16, 20.6, B1, 28); tube(hx, H - .7, hz, 17, 17.4, .7, 0x8f8d86, 28, 0x7f8280);
  const ringAt = (r, R, k, n = 28) => { for (let i = 0; i < n; i++) { const c = (s, j) => [hx + s * cos(j * 2 * PI / n), H + .06, hz + s * sin(j * 2 * PI / n)]; face([c(r, i), c(r, i + 1), c(R, i + 1), c(R, i)], k) } };
  ringAt(12.6, 13.2, 0xf2f2ee); ringAt(8, 8.5, 0xd9a94a); block(hx, H, hz, 8, .12, 2.6, 0xf2f2ee, .25); block(hx, H, hz, 2.6, .13, 8, 0xf2f2ee, .25);
  for (const e of edgesOf(q).filter(e => e.d > 40).slice(0, 2)) hangOn(e, e.d / 2, Y + 8.2, board('HOSPITAL DE LA LÍNEA', '#cbbfa6', '#1f5d43'), 14, 1.3, .25);
  // Porch of the main entrance, to the car park.
  const g = edgesOf(q).find(e => hypot(e.x - 7742.2, e.z + 4968.5) < 1); if (g) { const G = frame(g.x + g.u * g.d * .5, g.z + g.v * g.d * .5, atan2(g.v, g.u), Y), s = g.nx * -sin(G.a) + g.nz * cos(G.a) > 0 ? 1 : -1; G.box(0, s * 4, 4, 22, .7, 8.6, 0xe4dcc8); for (const u of [-10, -3.4, 3.4, 10]) G.box(u, s * 7.6, -1, .5, 5, .5, 0x8f8878); G.box(0, s * .1, 0, 14, 3.4, .2, GLASS) }
});

// ---- La Atunara: iglesia del Carmen ----
// A white hall with ochre edges and a grey-green dado, round windows to the
// street, and a small bell gable in the middle of the side over the square.
group(3000, () => {
  const p = replace(9349.6, -5153.3, 6.8); if (!p) return;
  const q = ringOf(p), Y = foot(q), e = longest(q), a = atan2(e.v, e.u), G = 0x7d8c80;
  prism(q, Y - 1.5, Y + 5.4, WHITE, 0xb9ab90); band(q, Y - 1.5, Y + 1.5, G, .05); band(q, Y + 5.1, Y + 5.45, OCRE, .16);
  // Nave: the long arm of the outline, tiled on both slopes.
  const s = [9349.6, -5153.3], t = [9347.9, -5144.2], F = frame((s[0] + t[0]) / 2, (s[1] + t[1]) / 2, atan2(e.nz, e.nx), Y), dir = Math.sign((9330 - F.x) * -sin(F.a) + (-5150 - F.z) * cos(F.a));
  gable(F, -4.7, 4.7, dir > 0 ? 0 : -37, dir > 0 ? 37 : 0, 5.4, 7.9);
  for (const k of edgesOf(q)) if (k.d > 20) along(k, 5, 1, (o, i) => { if (i % 2) { const c = []; for (let j = 0; j < 12; j++) c.push([k.x + k.u * (o + .62 * cos(j * PI / 6)) + k.nx * .1, Y + 3.7 + .62 * sin(j * PI / 6), k.z + k.v * (o + .62 * cos(j * PI / 6)) + k.nz * .1]); face(c, 0x2b3238) } pane(k, o - 2.6, o - 2.2, Y - .5, Y + 5, 0xeceae2, .22); pane(k, o - .5, o + .5, Y + 5.05, Y + 5.2, TILE, .3) });
  const g = edgesOf(q).filter(k => k.d > 20).sort((A, B) => A.nz - B.nz)[0], M = frame(g.x + g.u * g.d * .62, g.z + g.v * g.d * .62, atan2(g.v, g.u), Y), o = g.nx * -sin(M.a) + g.nz * cos(M.a) > 0 ? 1 : -1;
  M.box(0, o * .3, -1, 4.6, 7.4, .8, WHITE); for (const u of [-2.2, 2.2]) M.box(u, o * .75, -1, .4, 7.4, .2, OCRE); M.box(0, o * .4, 6.3, 5, .3, 1.1, OCRE);
  arch(g, g.d * .62, 2.6, Y, Y + 3.9, OCRE, .78); arch(g, g.d * .62, 1.9, Y, Y + 3.5, 0x5b3a24, .84);
  M.box(0, o * .3, 6.6, 2.4, 2.5, .8, WHITE); M.box(0, o * .3, 9.1, 2.8, .25, 1.1, OCRE); M.face([[-1.4, o * .72, 9.3], [1.4, o * .72, 9.3], [0, o * .72, 10.3]], WHITE); M.face([[-1.4, -o * .1, 9.3], [1.4, -o * .1, 9.3], [0, -o * .1, 10.3]], WHITE);
  arch(g, g.d * .62, 1.1, Y + 7, Y + 8.8, 0x9fbdd0, .74); M.tube(0, o * .8, 7.6, .34, .14, .55, 0x8a6a34, 8); cross(M, 0, o * .3, 10.2);
  for (const u of [-3.2, 3.2]) { M.tube(u, o * 1.6, 0, .5, .4, .5, 0xb8926a, 8); M.tube(u, o * 1.6, .5, .55, .3, 1, 0x4a7d3e, 7) }
});

// ---- San Bernardo: twin towers with blue and white spires ----
group(3000, () => {
  const p = replace(9018.8, -4345, 7); if (!p) return;
  const q = ringOf(p), Y = foot(q), A = [9018.8, -4345], B = [9005.1, -4351], d = hypot(A[0] - B[0], A[1] - B[1]);
  const a = atan2(A[1] - B[1], A[0] - B[0]), F = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, a, Y), L = 21.2;
  // Front at the north end (v = 0); the hall runs away from it.
  prism(q, Y - 1.5, Y + 5.6, WHITE, null); band(q, Y + 5.3, Y + 5.7, OCRE, .2); band(q, Y - 1.5, Y + .5, 0xd9d4c6, .05); gable(F, -d / 2, d / 2, 0, L, 5.6, 8.6);
  for (const s of [1, -1]) { F.face([[s * (d / 2 + .3), -.3, 5.5], [0, -.3, 8.8], [0, -.3, 9.2], [s * (d / 2 + .3), -.3, 5.9]], OCRE); for (let i = 0; i < 6; i++) F.box(s * d / 2, 4 + i * 2.8, 3.5, .14, 1.3, 1.7, GLASS) }
  const e = { x: B[0], z: B[1], u: cos(a), v: sin(a), nx: sin(a), nz: -cos(a) };
  arch(e, d / 2, 3, Y, Y + 4, OCRE, .1); arch(e, d / 2, 2.3, Y, Y + 3.6, 0x4a3020, .16); cross(F, 0, -.1, 8.9, 1.2);
  for (const [s, h] of [[-1, 9.6], [1, 11.4]]) {
    const u = s * (d / 2 + .3), v = 1.4, w = 3.6;
    F.box(u, v, -1.5, w, h - 2, w, WHITE); F.box(u, v, h - 3.6, w + .7, .45, w + .7, OCRE); F.box(u, v, h - 3.2, w - .5, 2.8, w - .5, WHITE); F.box(u, v, h - .4, w + .5, .4, w + .5, OCRE);
    for (const [U, V, W, D] of [[0, 1, 1.2, .08], [0, -1, 1.2, .08], [1, 0, .08, 1.2], [-1, 0, .08, 1.2]]) { F.box(u + U * (w - .5) / 2, v + V * (w - .5) / 2, h - 2.7, W, 1.9, D, 0x35424a) }
    F.tube(u, v, h - 2.4, .42, .18, .7, 0x8a6a34, 8);
    // Spire: courses of blue and white tiles in turn.
    const m = 6, r = k => (w + .3) / 2 * (1 - k / m);
    for (let k = 0; k < m; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const c = (t, k) => { const g = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = g[i], Q = g[(i + 1) % 4]; return [u + (P[0] + (Q[0] - P[0]) * t) * r(k), v + (P[1] + (Q[1] - P[1]) * t) * r(k), h + k * .48] };
      F.face([c(j / 4, k), c((j + 1) / 4, k), c((j + 1) / 4, k + 1), c(j / 4, k + 1)], (j + k) % 2 ? 0x2f5f9a : 0xf2f2ee)
    }
    cross(F, u, v, h + m * .48, .8)
  }
});

signs.finish();
