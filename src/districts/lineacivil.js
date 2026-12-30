import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { block, face, tube } from '../scene/monument.js';
import { arch, bench, built, clearOf, edgesOf, flag, frame, lantern, pane, prism, replace, ringOf, spot, wall } from '../scene/fixtures.js';
import { group } from './lineakit.js';
import { placards } from '../scene/placards.js';

// La Línea: the public buildings round avenida del Ejército, the Saccone
// gardens and plaza de la Constitución. Outlines and storeys: Catastro INSPIRE
// and OpenStreetMap (ODbL); what each front looks like, by eye, from Google
// Street View (2014 to 2025), standing in the same spot in the game. Bay widths,
// mouldings and everything over two metres up are approximate.
const GLASS = 0x2f4652, DARK = 0x23292c, WHITE = 0xf4f1e8, IRON = 0x1f2426;
const signs = placards(), y0 = elevation;
const board = (text, back = '#f7f4e8', ink = '#3a2c22') => signs.board(text, { back, ink, edge: null });
const footOf = q => q.reduce((m, p) => max(m, y0(...p)), -9);
const hangOn = (e, t, Y, row, w, h, r = .16) => signs.hang(row, e.x + e.u * t + e.nx * r, Y, e.z + e.v * t + e.nz * r, w, h, atan2(-e.nx, e.nz));

// Rows of windows on one edge. rows: [sill, height, width, kind]
function windows(e, Y, rows, { pitch = 3, trim = WHITE, glass = GLASS, from = 1.2, to = 1.2, bars = true, frame: grow = .2, sill = true } = {}) {
  const len = e.d - from - to, n = floor(len / pitch);
  if (n < 1) return;
  for (let i = 0; i < n; i++) {
    const t = from + len * (i + .5) / n;
    for (const [y, h, w, kind = 'flat'] of rows) {
      const a = Y + y, b = a + h;
      if (kind === 'arch') { arch(e, t, w + grow * 2, a - grow * .5, b + grow, trim, .05); arch(e, t, w, a, b, glass, .09, .25) }
      else { pane(e, t - w / 2 - grow, t + w / 2 + grow, a - grow, b + grow, trim, .05); pane(e, t - w / 2, t + w / 2, a, b, glass, .09, .25) }
      if (bars) { pane(e, t - .04, t + .04, a, b, trim, .12); if (h > 1.4) pane(e, t - w / 2, t + w / 2, a + h * .62, a + h * .62 + .07, trim, .12) }
      if (sill && kind !== 'door') pane(e, t - w / 2 - .3, t + w / 2 + .3, a - grow - .14, a - grow, trim, .2)
    }
  }
}
const band = (q, y, Y, k, grow = .15) => prism(q, y, Y, k, k, grow);
const quoins = (q, Y, h, k, w = .55) => { for (const e of edgesOf(q)) if (e.d > 2.5) for (let y = 0, i = 0; y < h; y += .5, i++) { const l = w + (i % 2) * .3; pane(e, 0, l, Y + y, Y + min(h, y + .44), k, .07); pane(e, e.d - l, e.d, Y + y, Y + min(h, y + .44), k, .07) } };

// ---- town hall (1990s): a fan of pale stone with a curved glass front ----
group(6000, () => {
  const p = replace(8006.5, -3288.9, 12.8); if (!p) return;
  const q = ringOf(p), Y = footOf(q), STONE = 0xd9cbb0;
  prism(q, Y - 1.5, Y + 12.4, STONE, 0xa9a49a); band(q, Y + 12.2, Y + 13, 0xc9bb9f, .12); band(q, Y - 1.5, Y + .45, 0xb9ab90, .06);
  for (const e of edgesOf(q)) {
    const mx = (e.x + e.X) / 2, mz = (e.z + e.Z) / 2;
    if (mx < 8011 && mz < -3282.5) {
      // Set-back porch with white columns, then two floors of curtain wall.
      pane(e, 0, e.d, Y + .1, Y + 3.9, 0x4d5a5c, .05); pane(e, 0, e.d, Y + 3.9, Y + 4.5, WHITE, .5);
      pane(e, 0, e.d, Y + 4.6, Y + 12.1, 0x1d262b, .5);
      const n = max(2, Math.round(e.d / 1.45));
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = e.d * i / n + .07, b = e.d * (i + 1) / n - .07, y = Y + 4.8 + j * 1.2 + (j > 2 ? .25 : 0); pane(e, a, b, y, y + 1.08, [0x7f9aa6, 0x98b0b8, 0x6d8792][(i * 5 + j * 3) % 3], .56, .2) }
      for (let t = 1; t < e.d; t += 3.4) { const x = e.x + e.u * t + e.nx * .35, z = e.z + e.v * t + e.nz * .35; tube(x, Y - .4, z, .2, .2, 4.5, WHITE, 10) }
      face([[e.x, Y + 3.9, e.z], [e.X, Y + 3.9, e.Z], [e.X + e.nx * .5, Y + 3.9, e.Z + e.nz * .5], [e.x + e.nx * .5, Y + 3.9, e.z + e.nz * .5]], WHITE);
      face([[e.x, Y + 12.4, e.z], [e.X, Y + 12.4, e.Z], [e.X + e.nx * .7, Y + 12.3, e.Z + e.nz * .7], [e.x + e.nx * .7, Y + 12.3, e.z + e.nz * .7]], 0xc9bb9f)
    } else if (e.d > 3) windows(e, Y, [[1, 1.7, 1.5], [5, 1.8, 1.5], [9, 1.8, 1.5]], { pitch: 2.5, trim: 0x3a4246, from: .5, to: .5, frame: .08, sill: false })
  }
  const g = edgesOf(q).find(e => e.x < 8005 && e.z < -3298);
  if (g) hangOn(g, g.d / 2, Y + 4.2, board('EXCMO. AYUNTAMIENTO', '#e9e3d2', '#2b2f33'), 6, .5, .56);
  for (const [i, k] of ['linea', 'andalucia', 'spain', 'eu'].entries()) { const at = spot(7999, -3303 + i * 3, .3, 6); if (at) flag(...at, y0(...at) - .2, 8.4, k) }
});

// ---- conservatory, the old barracks beside it: ochre pilasters on yellow ----
group(4000, () => {
  const p = replace(8007.9, -3316.8, 8.4); if (!p) return;
  const q = ringOf(p), Y = footOf(q), Y1 = 0xe8cf8e, OCRE = 0xc9923f;
  prism(q, Y - 1.5, Y + 7.6, Y1, 0xa5a098); band(q, Y - 1.5, Y + .8, OCRE, .08); band(q, Y + 3.75, Y + 4.05, OCRE, .14); band(q, Y + 7.1, Y + 7.6, OCRE, .28); band(q, Y + 7.6, Y + 8.4, Y1, -.05);
  for (const e of edgesOf(q)) {
    windows(e, Y, [[1, 1.9, 1, 'arch'], [4.7, 1.8, 1]], { pitch: 3, trim: OCRE });
    if (e.d > 6) for (let i = 0, n = Math.round(e.d / 6); i <= n; i++) { const t = max(.35, min(e.d - .35, e.d * i / n)); pane(e, t - .3, t + .3, Y, Y + 7.2, OCRE, .13); block(e.x + e.u * t, Y + 8.3, e.z + e.v * t, .5, .5, .5, OCRE, atan2(e.v, e.u)) }
  }
  const e = edgesOf(q).sort((a, b) => b.d - a.d)[0]; hangOn(e, e.d / 2, Y + 4.2, board('CONSERVATORIO MUÑOZ MOLLEDA', '#e8cf8e', '#4a3418'), 7, .45, .2)
});

// ---- museum of Cruz Herrera: the villa of the Saccone gardens ----
group(4000, () => {
  const p = replace(8013.6, -3373.8, 9); if (!p) return;
  const q = ringOf(p), Y = footOf(q) + .9, W = 0xeee3c4, S = 0x8f8778, C = 0xd4b483;
  prism(q, Y - 2.4, Y + 7.6, W, 0x6f7478); band(q, Y - 2.4, Y + .1, 0x77736a, .12); band(q, Y + 3.9, Y + 4.15, C, .14); band(q, Y + 7.1, Y + 7.6, C, .35); quoins(q, Y, 7.1, S);
  for (const e of edgesOf(q)) {
    if (e.nx > .7 && e.d > 30) {
      // Front: a tower at each end and three arches with a balcony between.
      const a = e.d / 2 - 7.2, b = e.d / 2 + 7.2;
      for (const [f, t] of [[0, 5], [e.d - 5, e.d]]) { const F = { ...e, x: e.x + e.u * f, z: e.z + e.v * f, d: t - f }; pane(F, 0, F.d, Y, Y + 9.4, W, .3); for (const s of [.3, F.d - .3]) pane(F, s - .3, s + .3, Y, Y + 9.2, S, .36); pane(F, -.2, F.d + .2, Y + 9.2, Y + 9.7, C, .5); for (const y of [1, 5]) { pane(F, F.d / 2 - .85, F.d / 2 + .85, Y + y - .25, Y + y + 2.5, S, .37); arch(F, F.d / 2, 1.1, Y + y, Y + y + 2.2, DARK, .42, .2) }
        const x = F.x + F.u * F.d / 2 - e.nx * 2, z = F.z + F.v * F.d / 2 - e.nz * 2; block(x, Y + 7.4, z, 5, 2.2, 4.4, W, atan2(e.v, e.u)); tube(x, Y + 9.6, z, .3, .05, 1, S, 6) }
      for (const [f, t] of [[5.4, a], [b, e.d - 5.4]]) { const F = { ...e, x: e.x + e.u * f, z: e.z + e.v * f, d: t - f }; windows(F, Y, [[1, 2, 1.1, 'arch'], [5, 1.8, 1, 'arch']], { pitch: 2.6, trim: S, from: 0, to: 0 }) }
      pane(e, a, b, Y, Y + 3.9, 0x6b5a45, .06);
      for (let i = 0; i < 3; i++) {
        const t = a + 2.4 + i * 4.8; arch(e, t, 1.6, Y, Y + 2.7, 0x3a2a1c, .1);
        // Arches stand two metres out, on columns.
        for (let k = 0; k < 10; k++) { const P = f => { const h = PI * f / 10; return [t - cos(h) * 2, Y + 2 + sin(h) * 1.7] }, [T, H] = P(k), [U, V] = P(k + 1), at = (s, h) => [e.x + e.u * s + e.nx * 2, h, e.z + e.v * s + e.nz * 2]; face([at(T, H), at(U, V), at(U, Y + 4.1), at(T, Y + 4.1)], W) }
      }
      for (let i = 0; i <= 3; i++) { const t = a + i * 4.8, x = e.x + e.u * t + e.nx * 2, z = e.z + e.v * t + e.nz * 2; tube(x, Y - .1, z, .24, .2, 2.2, S, 9); block(x, Y + 2, z, .8, 2.1, .4, W, atan2(e.v, e.u)) }
      const mid = (r, w, d, y, h, k) => block(e.x + e.u * e.d / 2 + e.nx * r, Y + y, e.z + e.v * e.d / 2 + e.nz * r, w, h, d, k, atan2(e.v, e.u));
      mid(1.1, 15.4, 2.6, 4.05, .3, C); for (let t = -7; t <= 7; t += .5) block(e.x + e.u * (e.d / 2 + t) + e.nx * 2.2, Y + 4.35, e.z + e.v * (e.d / 2 + t) + e.nz * 2.2, .16, .7, .16, W); mid(2.2, 15, .26, 5.05, .14, C);
      mid(1.4, 15.4, 3, -1.6, 1.6, 0xb9b2a2); for (let i = 0; i < 5; i++) mid(3 + i * .4, 11, .5, -1.6, 1.4 - i * .28, 0xc9c2b2);
      windows({ ...e, x: e.x + e.u * a, z: e.z + e.v * a, d: 14.4 }, Y, [[4.6, 2.2, 1.1, 'arch']], { pitch: 4.8, trim: S, from: 0, to: 0 });
      hangOn(e, e.d / 2, Y + 7.8, board('MUSEO CRUZ HERRERA', '#eee3c4', '#5a4630'), 6, .5, .4);
      for (const [i, k] of ['andalucia', 'spain', 'linea'].entries()) flag(e.x + e.u * (e.d / 2 - 2 + i * 2) + e.nx * .4, e.z + e.v * (e.d / 2 - 2 + i * 2) + e.nz * .4, Y + 7.4, 3.4, k)
    } else windows(e, Y, [[1, 2, 1.1, 'arch'], [5, 1.8, 1, 'arch']], { pitch: 4, trim: S })
  }
});

// ---- museum of the isthmus: the Comandancia of 1865, terracotta render ----
group(5000, () => {
  const p = replace(8315, -3444.7, 12.4); if (!p) return;
  const q = ringOf(p), Y = footOf(q), R = 0xc27f5c, S = 0xa8623f;
  prism(q, Y - 1.5, Y + 9.6, R, 0xb3a68c); band(q, Y - 1.5, Y + .9, 0x9c5a3b, .08); band(q, Y + 4.7, Y + 5.05, S, .15); band(q, Y + 9.1, Y + 9.6, S, .4); band(q, Y + 9.6, Y + 10.4, R, -.05); quoins(q, Y, 9, 0xb4704d, .6);
  for (const e of edgesOf(q)) {
    windows(e, Y, [[1.3, 2.3, 1.15], [5.9, 2.1, 1.15]], { pitch: 3.6, trim: S });
    // Raised centre with its three tall windows.
    const w = min(8, e.d * .36), a = e.d / 2 - w / 2, F = { ...e, x: e.x + e.u * a, z: e.z + e.v * a, d: w };
    pane(F, 0, w, Y, Y + 11.6, R, .35); for (const t of [0, w]) { const x = F.x + F.u * t, z = F.z + F.v * t; face([[x, Y, z], [x + e.nx * .35, Y, z + e.nz * .35], [x + e.nx * .35, Y + 11.6, z + e.nz * .35], [x, Y + 11.6, z]], S) }
    pane(F, -.2, w + .2, Y + 11.4, Y + 11.9, S, .55); pane(F, 0, w, Y + 4.7, Y + 5.05, S, .45);
    block(F.x + F.u * w / 2 - e.nx * 1.4, Y + 9.5, F.z + F.v * w / 2 - e.nz * 1.4, w, 2.3, 3, R, atan2(e.v, e.u));
    for (let i = 0; i < 3; i++) { const t = w * (i + .5) / 3; pane(F, t - .8, t + .8, Y + 5.7, Y + 8.5, S, .4); pane(F, t - .55, t + .55, Y + 5.9, Y + 8.3, GLASS, .44, .25); pane(F, t - .04, t + .04, Y + 5.9, Y + 8.3, WHITE, .47); i === 1 ? arch(F, t, 1.7, Y, Y + 3.6, 0x4a2f20, .42) : pane(F, t - .5, t + .5, Y + 1.3, Y + 3.5, GLASS, .42, .25) }
  }
  const e = edgesOf(q).filter(e => e.nx < -.7)[0]; if (e) hangOn(e, e.d / 2, Y + 4.2, board('MUSEO DEL ISTMO', '#c27f5c', '#fff4e4'), 5, .5, .5)
});

// ---- university school of teachers: brick-red square round its court ----
group(4000, () => {
  const p = replace(8067, -3362, 8.4); if (!p) return;
  const q = ringOf(p), Y = footOf(q), R = 0xbd7a5c, S = 0xf0e8dc, COURT = [[8087, -3368], [8112, -3350], [8095, -3324], [8070, -3340]];
  // Roof as a ring: the court stays open in its middle.
  prism(q, Y - 1.5, Y + 7.8, R, 0x9d978e); band(q, Y - 1.5, Y + .7, 0x9a5a44, .07); band(q, Y + 3.8, Y + 4.05, S, .12); band(q, Y + 7.4, Y + 7.9, S, .26);
  prism(COURT, Y + 7.82, Y + 8.7, 0xa8a298, 0xbab39f, .5); prism(COURT, Y + 7.82, Y + 8.72, 0x8f8a80, 0xc4bda8, 0);
  for (const e of edgesOf(q)) windows(e, Y, [[1, 2, 1.1], [4.9, 1.8, 1.1]], { pitch: 3.2, trim: S });
  const e = edgesOf(q).filter(e => e.d > 40 && e.nz < 0)[0]; if (e) hangOn(e, e.d / 2, Y + 4.3, board('ESCUELA DE MAGISTERIO', '#bd7a5c', '#fff4e4'), 6.5, .5, .2)
});

// ---- battery of San Fernando: what is left of the lines of 1730 ----
group(1500, () => {
  const p = replace(7965.2, -3309.7, 1.8); if (!p) return;
  const q = ringOf(p), Y = footOf(q); prism(q, Y - 1.5, Y + 1.5, 0x9d9279, 0x7f8a55); prism(q, Y + 1.5, Y + 1.9, 0xaaa088, null, .05);
  for (const e of edgesOf(q)) for (let t = .4, i = 0; t < e.d - .8; t += .9, i++) for (let j = 0; j < 3; j++) pane(e, t + (j % 2) * .4, t + (j % 2) * .4 + .72, Y - .2 + j * .55, Y + .22 + j * .55, [0xb3a78c, 0x8d836c, 0xa3987c][(i * 3 + j) % 3], .04)
});

// ---- plaza de la Constitución ----
group(1800, () => {
  // Fountain of the Constitution: two rings and the jets.
  const f = frame(8234, -3360, 0);
  f.tube(0, 0, -.3, 7.4, 7.4, .95, 0xe9e4d6, 28, 0x58a9bd); f.tube(0, 0, .3, 3.9, 3.9, .75, 0xe9e4d6, 22, 0x67b7c8); f.tube(0, 0, .8, 1.2, 1, .9, 0xd9d3c2, 12, 0x67b7c8);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; f.tube(3 * cos(a), 3 * sin(a), 1, .05, .12, 1.3, 0xe6f1f4, 4) } f.tube(0, 0, 1.5, .1, .35, 2.6, 0xe6f1f4, 5);
  solidCircle(8234, -3360, 7.5, 'post');
  // Glazed bus shelters of the north side, and the pergola of the middle.
  const roof = (x, z, w, d, a, h, k) => { const F = frame(x, z, a); F.box(0, 0, h, w, .22, d, k); for (const u of [-w / 2 + .3, 0, w / 2 - .3]) for (const v of [-d / 2 + .25, d / 2 - .25]) F.box(u, v, -.3, .14, h + .3, .14, 0x5b3a32); return F };
  { const F = roof(8269, -3477, 10, 4.6, 0, 2.9, 0x8a3f35); F.box(0, -2, .3, 9, 2, .06, 0x9fb6bd); F.box(0, -1.4, .45, 7, .08, .5, 0x8f989a); solidBox(8269, -3479, 9, .3, 0) }
  for (const [x, z, w] of [[8254.5, -3344, 20], [8254, -3336, 17]]) { const F = roof(x, z, w, 5, .02, 3.2, 0xd8d2c4); for (let u = -w / 2 + 1; u < w / 2; u += 1.4) F.box(u, 0, 3.22, .22, .3, 5.6, 0xc9c2b2) }
  // Salmon planters with palms, as on the whole square.
  for (const [x, z, a, l] of [[8264, -3455, 1, 13], [8285, -3440, 1.2, 12], [8280, -3408, .5, 9], [8276, -3395, 1.1, 14], [8238, -3410, 1.3, 10]]) { const F = frame(x, z, a); F.box(0, 0, -.4, l, 1, 3.6, 0xc9705c); F.box(0, 0, .58, l - .5, .06, 3.1, 0x5f7f3c); F.box(0, 0, .5, l + .1, .12, .3, 0xd98a74); for (let u = -l / 2 + 1; u < l / 2; u += 1.5) F.tube(u, .4 * sin(u * 9), .55, .7, .4, .75, u % 3 > 1 ? 0x3f7038 : 0x5b8b45, 6); if (clearOf(x, z, 1.8)) solidBox(x, z, l, 3.6, a) }
  for (let i = 0; i < 14; i++) { const x = 8262 + (i % 5) * 9, z = -3390 + floor(i / 5) * 21; if (built(x, z, 1) || !clearOf(x, z, 1.5)) continue; i % 2 ? bench(x, z, i) : (lantern(x, z, 5.2, 0xe9ece8), solidCircle(x, z, .14, 'post')) }
});

// ---- tourist office: grey slab roofs cut by two white blades ----
group(2500, () => {
  const p = replace(8293.6, -3273.4, 7); if (!p) return;
  const q = ringOf(p), Y = footOf(q); prism(q, Y - 1.5, Y + 6, 0xeeeade, 0x6f7681); prism(q, Y - 1.5, Y + .5, 0x9a9588, null, .06);
  for (const e of edgesOf(q)) if (e.d > 5) { pane(e, 1, e.d - 1, Y + .6, Y + 3, 0x2f7f8a, .06, .3); for (let t = 1; t <= e.d - 1; t += 1.6) pane(e, t - .05, t + .05, Y + .6, Y + 3, WHITE, .1) }
  for (const [x, z, a, l] of [[8290, -3266, 1.1, 17], [8301, -3262, 1.1, 17]]) block(x, Y, z, l, 8.2, .5, 0xf4f1e8, a);
  const e = edgesOf(q).filter(e => e.nz < -.5).sort((a, b) => b.d - a.d)[0]; if (e) hangOn(e, e.d / 2, Y + 4.6, board('OFICINA DE TURISMO', '#eeeade', '#1f6f7a'), 5, .6)
});

const keep = hub.keepClear;
hub.keepClear = (x, z) => x > 8215 && x < 8300 && z > -3482 && z < -3318 || hypot(x - 8020, z + 3355) < 16 || !!keep?.(x, z);
const names = signs.finish();
export { names };
