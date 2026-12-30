import { elevation } from '../core/terrain.js';
import { PI, cos, floor, max, min, sin } from '../core/network.js';
import { edgesOf, frame, group, pane, arch, prism, replace, ringOf } from '../scene/fixtures.js';
import { face, tube } from '../scene/monument.js';

// Public buildings of the old town of Gibraltar on their OpenStreetMap outlines,
// after Google Street View (December 2026, by eye): City Hall, the Convent and
// its guardhouse, St Mary the Crowned, the Sacred Heart and the glazed block of
// Main Street. Heights are estimates; backs, roofs and the clock tower of
// St Mary are approximate.
const WHITE = 0xf2efe7, GLASS = 0x27353c, IRON = 0x1d2325, STONE = 0xbdb5a4;
const groundOf = q => min(...q.map(([x, z]) => elevation(x, z)));
const at = (e, t, r, y) => [e.x + e.u * t + e.nx * r, y, e.z + e.v * t + e.nz * r];
const slab = (e, t, T, y, Y, r, k, foot = false) => {
  face([at(e, t, r, y), at(e, T, r, y), at(e, T, r, Y), at(e, t, r, Y)], k);
  face([at(e, t, 0, Y), at(e, T, 0, Y), at(e, T, r, Y), at(e, t, r, Y)], k);
  face([at(e, t, 0, y), at(e, T, 0, y), at(e, T, r, y), at(e, t, r, y)], k);
  if (!foot) for (const s of [t, T]) face([at(e, s, 0, y), at(e, s, r, y), at(e, s, r, Y), at(e, s, 0, Y)], k)
};
const railing = (e, t, T, y, r) => {
  slab(e, t, T, y - .16, y, r, 0xd8d2c2);
  for (const h of [.08, .92]) pane(e, t, T, y + h, y + h + .05, IRON, r - .04);
  for (let s = t; s <= T + .01; s += .22) pane(e, s, s + .035, y + .1, y + .93, IRON, r - .04)
};
// A sash with its open louvred shutters; tall ones reach the floor.
const sash = (e, t, y, h, w, shutter) => {
  pane(e, t - w / 2 - .1, t + w / 2 + .1, y - .1, y + h + .1, WHITE, .05);
  pane(e, t - w / 2, t + w / 2, y, y + h, GLASS, .08, .15);
  pane(e, t - .03, t + .03, y, y + h, WHITE, .1); pane(e, t - w / 2, t + w / 2, y + h * .5, y + h * .5 + .06, WHITE, .1);
  if (shutter !== undefined) for (const s of [-1, 1]) {
    const c = t + s * (w * .75 + .08); pane(e, c - w / 4, c + w / 4, y, y + h, shutter, .09);
    pane(e, c - w / 4 + .06, c + w / 4 - .06, y + h * .52, y + h * .56, IRON, .1)
  }
};

// ---- City Hall ----
group(1100, () => {
  const p = replace(7687.1, -1223.9, 17.4), q = ringOf(p), y = groundOf(q), H = y + 16.4, K = 0xece4da, G = 0x2f5a45;
  prism(q, y - 1, H, K, 0xb9b0a2); prism(q, y - 1, y + 3.9, 0xefe8da, null, .1);
  for (let h = .5; h < 3.8; h += .55) prism(q, y + h, y + h + .05, 0xcfc4b0, null, .12);
  prism(q, y + 3.8, y + 4.15, WHITE, null, .25); prism(q, y + 12.5, y + 12.85, WHITE, null, .4); prism(q, H - .1, H + .25, WHITE, null, .3);
  for (const e of edgesOf(q)) {
    for (let t = .3; t < e.d - .2; t += .42) pane(e, t, t + .16, H + .25, H + .95, WHITE, .1);
    pane(e, 0, e.d, H + .92, H + 1.1, WHITE, .14);
    if (e.d < 3) continue;
    const n = max(1, Math.round(e.d / 3.1));
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n;
      sash(e, t, y + 1.2, 1.9, 1.05, G); sash(e, t, y + 4.6, 2.9, 1.1, G); sash(e, t, y + 8.7, 2.5, 1.1, G); sash(e, t, y + 13.3, 1.6, 1, G);
      for (const h of [4.5, 8.6]) railing(e, t - 1.25, t + 1.25, y + h, .55)
    }
    if (e.nx > .7 && e.d > 10) {
      // Porch on the square.
      const c = e.d / 2 + 4; slab(e, c - 3.6, c + 3.6, y - .5, y + 4.1, 2.2, 0xefe8da, true);
      for (const s of [c - 3.6, c + 3.6]) face([at(e, s, 0, y - .5), at(e, s, 2.2, y - .5), at(e, s, 2.2, y + 4.1), at(e, s, 0, y + 4.1)], 0xe2d9c8);
      pane(e, c - .8, c + .8, y, y + 3, 0x241a14, 2.24); for (const s of [-2.3, 2.3]) pane(e, c + s - .4, c + s + .4, y + 1, y + 2.9, GLASS, 2.24, .2);
      pane(e, c - 3.7, c + 3.7, y + 3.4, y + 3.65, WHITE, 2.3)
    }
  }
});

// ---- the Convent and its guardhouse ----
group(1000, () => {
  const p = replace(7835.3, -808.9, 13), q = ringOf(p), y = groundOf(q), H = y + 12, B = 0x5b3f33;
  prism(q, y - 1.5, H, 0xefe6d4, 0xa58f78); prism(q, y - 1.5, y + .9, 0xb8ae9c, null, .08);
  for (const h of [4, 8]) prism(q, y + h, y + h + .22, WHITE, null, .12); prism(q, H - .3, H + .1, WHITE, null, .4);
  for (const e of edgesOf(q)) {
    const n = floor(e.d / 3.5);
    for (let i = 0; i < n; i++) { const t = e.d * (i + .5) / n; sash(e, t, y + 1.4, 1.9, 1, B); sash(e, t, y + 4.9, 2.2, 1, B); sash(e, t, y + 8.8, 1.9, 1, B) }
  }
  // White Doric portico over the pavement: four columns, clock in the pediment.
  const g = ringOf(replace(7836, -804.7, 5.8)), Y = groundOf(g), sides = edgesOf(g), front = sides.filter(e => e.nx < -.7).sort((a, b) => b.d - a.d)[0], back = sides.filter(e => e.nx > .7).sort((a, b) => b.d - a.d)[0];
  const deep = 2.6, h = 4.1, L = front.d, M = L / 2, top = Y + h + .7 + 1.9;
  for (const e of sides) { const s = e === front ? deep : 0; pane(e, 0, e.d, Y - .5, Y + h + .7, WHITE, -s) }
  pane(front, 0, L, Y - .3, Y + .12, STONE, 0);
  slab(front, -.3, L + .3, Y + h, Y + h + .7, .3, WHITE);
  for (let t = .1; t < L; t += .8) pane(front, t, t + .4, Y + h + .3, Y + h + .55, IRON, .32);
  for (let i = 0; i < 4; i++) { const [x, , z] = at(front, .5 + (L - 1) * i / 3, -.4, 0); tube(x, Y - .2, z, .42, .34, h + .2, WHITE, 12); tube(x, Y + h - .25, z, .36, .5, .25, WHITE, 12) }
  pane(front, M - .75, M + .75, Y, Y + 2.9, IRON, -deep + .06); pane(front, M - 1, M + 1, Y, Y + 3.2, STONE, -deep + .04);
  const l = at(front, -.35, .35, Y + h + .7), r = at(front, L + .35, .35, Y + h + .7), a = at(front, M, .35, top), bl = at(back, back.d + .2, 0, Y + h + .7), br = at(back, -.2, 0, Y + h + .7), b = at(back, back.d / 2, 0, top);
  face([l, r, a], WHITE); face([bl, br, b], WHITE); face([l, a, b, bl], 0xa0948a); face([r, a, b, br], 0xa0948a);
  for (const [R, k, o] of [[.62, IRON, .38], [.5, WHITE, .4]]) face(Array.from({ length: 14 }, (_, i) => at(front, M + R * cos(i * PI / 7), o, Y + h + 1.45 + R * sin(i * PI / 7))), k)
});

// ---- Cathedral of St Mary the Crowned ----
group(1100, () => {
  const p = replace(7795, -1093.5, 13), q = ringOf(p), y = groundOf(q), H = y + 11.5, K = 0xf0e3da;
  prism(q, y - 1, H, K, 0xb7a894); prism(q, y - 1, y + .8, 0x7d95a0, null, .06); prism(q, H - .4, H, WHITE, null, .3);
  for (const e of edgesOf(q)) {
    if (e.d < 7) continue;
    const front = e.nx < -.7;
    for (const t of [.02, e.d - .92]) for (let h = 0; h < 11; h += .9) pane(e, t + (h / .9 % 2 > .5 ? .12 : 0), t + .9 - (h / .9 % 2 > .5 ? .12 : 0), y + h, y + h + .78, WHITE, .1);
    if (front) {
      const M = e.d / 2; // two-storey west front with a curved gable
      face([at(e, 1, 0, H), at(e, e.d - 1, 0, H), at(e, e.d - 4, 0, H + 1.4), at(e, M + 3, 0, H + 2.6), at(e, M, 0, H + 4.4), at(e, M - 3, 0, H + 2.6), at(e, 4, 0, H + 1.4)], K);
      for (const s of [-8.3, -3.4, 3.4, 8.3]) pane(e, M + s - .45, M + s + .45, y, H - .4, WHITE, .16);
      arch(e, M, 3.4, y, y + 5.2, WHITE, .1); arch(e, M, 2.4, y, y + 4.6, 0x5a3322, .16);
      for (const s of [-5.8, 5.8]) { pane(e, M + s - .75, M + s + .75, y, y + 3.1, WHITE, .1); pane(e, M + s - .55, M + s + .55, y, y + 2.9, 0x6b3a22, .15); pane(e, M + s - 1, M + s + 1, y + 5.6, y + 9.2, WHITE, .08); pane(e, M + s - .8, M + s + .8, y + 5.8, y + 9, GLASS, .12, .2) }
      for (const [R, k, o] of [[1.35, WHITE, .1], [1, GLASS, .14]]) face(Array.from({ length: 16 }, (_, i) => at(e, M + R * cos(i * PI / 8), o, y + 8 + R * sin(i * PI / 8))), k)
    } else for (let i = 0, n = floor(e.d / 5.5); i < n; i++) { const t = e.d * (i + .5) / n; arch(e, t, 1.9, y + 5, y + 9, WHITE, .07); arch(e, t, 1.45, y + 5.2, y + 8.75, GLASS, .11, .2) }
  }
  // Clock tower beside the front, in three stages.
  const f = frame(7773, -1067.5, -.235, y - .5);
  f.box(0, 0, 0, 5, 16.5, 5, K); f.box(0, 0, 16.3, 5.6, .5, 5.6, WHITE); f.box(0, 0, 16.8, 4.1, 4.2, 4.1, K); f.box(0, 0, 21, 4.7, .4, 4.7, WHITE); f.tube(0, 0, 21.4, 1.7, .1, 2.2, 0x9aa6a4, 8);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, u = cos(a), v = sin(a); f.box(u * 2.06, v * 2.06, 17.6, .08, 2.6, 1.5, GLASS, 0, a); f.box(u * 2.52, v * 2.52, 13.3, .08, 1.9, 1.9, WHITE, .2, a); f.box(u * 2.57, v * 2.57, 14.2, .06, .8, .1, IRON, 0, a) }
});

// ---- Church of the Sacred Heart ----
group(1300, () => {
  const p = replace(8043.1, -1034, 16), q = ringOf(p), y = groundOf(q), H = y + 9.5, K = 0xb5b2aa, L = 0xd2cdc1;
  prism(q, y - 3, H, K, 0x8b8578); prism(q, H - .4, H, L, null, .2);
  // Nave above the aisles, along the long way of the plan, with its gables.
  const s = [8034.5, -999.5], n = [8038, -1031], d = Math.hypot(n[0] - s[0], n[1] - s[1]), f = frame(...s, Math.atan2(n[1] - s[1], n[0] - s[0]), H), w = 3.6;
  for (const v of [-w, w]) { f.face([[0, v, -1], [d, v, -1], [d, v, 4], [0, v, 4]], K); f.face([[0, v * 1.12, 3.7], [d, v * 1.12, 3.7], [d, 0, 7.6], [0, 0, 7.6]], 0x8c7f78); for (let u = 3; u < d - 2; u += 4) f.box(u, v, 1, 1.1, 2, .16, GLASS, .15) }
  for (const u of [0, d]) f.face([[u, -w, -1], [u, w, -1], [u, w, 4], [u, 0, 7.9], [u, -w, 4]], K);
  for (const o of [-.06, d + .06]) for (const [R, k] of [[1.6, L], [1.2, GLASS]]) { const e = o < 0 ? o - (R < 1.5 ? .04 : 0) : o + (R < 1.5 ? .04 : 0); f.face(Array.from({ length: 16 }, (_, i) => [e, R * cos(i * PI / 8), 3 + R * sin(i * PI / 8)]), k) }
  for (const e of edgesOf(q)) {
    if (e.d < 5) continue;
    const m = max(1, Math.round(e.d / 4.6));
    for (let i = 0; i < m; i++) {
      const t = e.d * (i + .5) / m, W = 1.7, spring = y + 5.6, tip = y + 7.4, o = (g, k, r) => face([at(e, t - W / 2 - g, r, y + 2.6 - g), at(e, t + W / 2 + g, r, y + 2.6 - g), at(e, t + W / 2 + g, r, spring), at(e, t + W * .32, r, spring + 1.1 + g), at(e, t, r, tip + g), at(e, t - W * .32, r, spring + 1.1 + g), at(e, t - W / 2 - g, r, spring)], k);
      o(.25, L, .06); o(0, GLASS, .1); pane(e, t - .07, t + .07, y + 2.6, y + 6.6, L, .14)
    }
    for (let i = 0; i <= m; i++) { const [x, , z] = at(e, min(e.d - .3, max(.3, e.d * i / m)), .45, 0), b = frame(x, z, Math.atan2(e.v, e.u), y - 3); b.box(0, 0, 0, .8, 11.6, 1, L); b.tube(0, 0, 11.6, .4, .02, 2.2, L, 4) }
  }
});

// ---- the glazed block of Main Street ----
group(800, () => {
  const p = replace(7802, -1057.3, 19), q = ringOf(p), y = groundOf(q), W = 0xe9e9e6, c = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]);
  prism(q, y - 1, y + 13.2, W, 0xbdbab2); prism(q, y - 1, y + 3.3, 0x26282a, null, .03); prism(q, y + 3.1, y + 4.1, WHITE, null, .9); 
  const inner = q.map(([x, z]) => [c[0] + (x - c[0]) * .86, c[1] + (z - c[1]) * .84]);
  prism(inner, y + 13, y + 18.6, WHITE, 0xbdbab2); prism(inner, y + 18.3, y + 18.8, WHITE, null, .5);
  for (const e of edgesOf(q)) {
    const n = max(1, Math.round(e.d / 1.55));
    for (let i = 0; i < n; i++) {
      const a = e.d * i / n + .05, b = e.d * (i + 1) / n - .05;
      for (let k = 0; k < 3; k++) { const h = y + 4.3 + k * 2.95; pane(e, a, b, h + 1, h + 2.55, [0x3d4c56, 0x35434c, 0x465660][(i * 5 + k) % 3], .04, (i * 7 + k * 3) % 5 ? 0 : .3); pane(e, a, b, h, h + .95, 0x6d7780, .04) }
      if (e.d > 6 && i % 3 !== 2) pane(e, a, b, y + .3, y + 2.8, 0x4a4a44, .06, .5)
    }
    for (let k = 0; k <= 3; k++) pane(e, 0, e.d, y + 4.05 + k * 2.95, y + 4.3 + k * 2.95, W, .14)
  }
  for (const e of edgesOf(inner)) for (let j = 0; j < 2; j++) for (let t = 1; t + 1.6 < e.d; t += 2.6) pane(e, t, t + 1.6, y + 14.2 + j * 2.6, y + 15.6 + j * 2.6, GLASS, .05, .2)
});
