import { elevation } from '../core/terrain.js';
import { PI, cos, hypot, sin } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { add, box } from '../scene/world.js';
import { blockedAt, fanPalm, grove, palm, shrub } from '../scene/vegetation.js';
import { frame } from '../scene/fixtures.js';
import { group } from './lineakit.js';
import { luck, paint, roadGap } from './campo.js';

// The roundabouts of La Línea, one by one: size, turn, kerb, ground and
// planting of each island as on the PNOA orthophoto (IGN, CC BY 4.0); the kerbs
// painted by turns blue and white and the monuments, by eye, from Google Street
// View (2014 to 2025). Heights and the exact place of each plant are approximate.
// x, z, half length, half width, turn, kerb (d painted, k black and white, b blue, w white, t brick), ground, planting:
//   Pn,r fan palms round a circle, Bn,r shrubs, Tn,r trees, Hr hedge, Cr,colour disc
const G = { grass: '#75874d', dry: '#a99a68', dirt: '#ab8f68', gravel: '#bdb8aa', white: '#d3cfc3' };
const ISLANDS = [
  [8745.5, -2829.9, 16, 16, 0, 'd', '#5f8a6c', 'C11.2,#d3cfc3 H10.6 P9,8 B6,4'],
  [8805.6, -4471.6, 6.8, 6.8, 0, 'w', G.grass, 'P3,2 B4,1.2'],
  [7502.9, -4477.9, 6, 6, 0, 'd', G.dirt, 'T1,1.5'],
  [7301.7, -4486.3, 8.6, 8.6, 0, 'b', G.dirt, 'T1,3'],
  [8033.4, -3884.1, 9.9, 5.1, 1.5, 'w', G.gravel, 'B4,4'],
  [9560.4, -8015, 6, 5.4, 1.5, 'w', G.grass, 'T3,2.6'],
  [9745.7, -8293.8, 20, 20, 0, 't', G.white, 'B11,12'],
  [7724.6, -2816.5, 11, 11, 0, 'w', G.white, 'P5,8.6 B4,4'],
  [7919.9, -2851.4, 16, 16, 0, 'w', G.white, 'B8,12.4'],
  [9217.6, -7865.7, 4.6, 4.6, 0, 'd', G.dirt, 'H3.6 B3,1.6'],
  [7132.3, -3860.3, 25.4, 17.6, .42, 'd', G.grass, 'P8,16 B8,8'],
  [8409, -7634, 25, 25, 0, 'w', G.dry, 'B4,13 T2,9'],
  [7853.2, -5129.8, 9.9, 9.9, 0, 'd', G.dry, 'P4,5.6 B4,3'],
  [7646.2, -4996.4, 9.6, 9.6, 0, 'd', G.grass, 'C8.6,#6d6a44 H7.4 H5.4 H3.4 T1,.4'],
  [9444.7, -7930.8, 8.5, 8.5, 0, 'd', G.dirt, 'P5,4.4'],
  [8966, -8458.6, 5.7, 5.7, 0, 'd', G.grass, 'T2,2.4'],
  [8909.4, -8434.6, 3.6, 3.6, 0, 'd', G.grass, 'H2.4'],
  [8522.7, -8839.7, 12.5, 12.5, 0, 't', G.grass, 'B9,9.6'],
  [8371.5, -5224.3, 10.6, 10.6, 0, 'b', G.gravel, 'C9,#a39b62 C6,#bdb8aa H8 P5,3.4'],
  [9107.1, -5170.2, 4.1, 4.1, 0, 'd', G.white, 'B5,2.4'],
  [9270.3, -4813.5, 15.5, 15.5, 0, 'd', G.dry, 'B6,10'],
  [9202.8, -4133.9, 8.9, 6.7, 1.55, 'd', G.gravel, ''],
  [8340.3, -3305.7, 7.7, 7.7, 0, 'w', G.white, 'H2 T1,.2'],
  [7789.6, -3170.7, 12.4, 12.4, 0, 'k', G.gravel, 'B14,10.6 C7,#6d6a44 H6.4'],
  [6910.6, -4705.9, 9.5, 9.5, 0, 'b', G.grass, 'T2,4 B3,6'],
  [7088, -4921.2, 10.2, 10.2, 0, 'w', G.grass, 'P4,6.4 H4.4'],
  [9035.3, -4912.9, 16, 5.4, -.58, 'd', G.white, ''],
  [7460.5, -3597.2, 25, 17, .92, 'd', G.grass, 'E.66,#ab8f68 P16,10 B8,6'],
  [8203.1, -3304, 13, 13, 0, 'd', G.grass, 'B8,10.4 B6,5'],
  [6909.2, -4555.7, 14.4, 14.4, 0, 'd', G.gravel, 'B7,8 B4,3.4 T1,2'],
  [7988.6, -3237.7, 5.8, 5.8, 0, 'w', G.grass, 'B4,2'],
  [7485.4, -4604.2, 3.3, 3.3, 0, 'd', G.white, 'B4,1.7']
];
const BLUE = 0x2f62a8, WHITE = 0xf0efea, KINDS = { d: [BLUE, WHITE], k: [0x24272b, WHITE], b: [0x3f6fae, 0x4a7ab8], w: [0xe9e6dc, 0xdedace], t: [0xb0674c, 0xb97358] };
const counts = { islands: 0, stones: 0, plants: 0 };
for (const [X, Z, A, B, turn, kerb, ground, plan] of ISLANDS) {
  const at = (t, k) => { const u = A * k * cos(t), v = B * k * sin(t); return [X + u * cos(turn) - v * sin(turn), Z + u * sin(turn) + v * cos(turn)] };
  // The carriageway of the game may be a little wider than the real one.
  const N = 36, fits = k => { for (let i = 0; i < N; i++) if (roadGap(...at(i * 2 * PI / N, k)) < .3) return false; return true };
  let k = 1.24;
  while (k > .55 && !fits(k)) k -= .02;
  if (k <= .55) { console.warn('lineaglorietas.js: no room', X, Z); continue }
  counts.islands++;
  const R = A * k + 1, oval = (c, m, tone) => { c.beginPath(); c.ellipse(X, Z, A * k * m, B * k * m, turn, 0, 7); c.fillStyle = tone; c.fill() };
  paint([X - R, Z - R, X + R, Z + R], 4, c => {
    oval(c, 1, ground);
    for (const p of plan.split(' ')) { const [n, tone] = p.slice(1).split(','); if (p[0] === 'C') oval(c, n / A, tone); if (p[0] === 'E') oval(c, +n, tone) }
  });
  // Kerbstones of about a metre, by turns; an even number of them.
  let long = 0;
  for (let i = 0; i < 72; i++) long += hypot(...[0, 1].map(j => at((i + 1) * PI / 36, k)[j] - at(i * PI / 36, k)[j]));
  const n = Math.round(long / 1.15 / 2) * 2, tones = KINDS[kerb];
  for (let i = 0, t = 0; i < n; i++) {
    const p = at(t, k), s = long / n;
    // Steps of equal length along the oval.
    let e = t; for (let j = 0; j < 6; j++) { const q = at(e, k); e += (s - hypot(q[0] - p[0], q[1] - p[1])) / Math.max(1, B * k) } const q = at(i === n - 1 ? 2 * PI : e, k);
    t = e;
    const x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, d = hypot(q[0] - p[0], q[1] - p[1]); counts.stones++;
    add(x, z, () => box(x, -.15, z, d + .02, .45, .3, tones[i % 2], Math.atan2(q[1] - p[1], q[0] - p[0])))
  }
  for (const [j, p] of plan.split(' ').entries()) {
    if (!p || 'CE'.includes(p[0])) continue;
    const [m, r] = p.slice(1).split(',').map(Number), hedge = p[0] === 'H', count = hedge ? Math.round(m * k * 2 * PI / 1.3) : m, reach = (hedge ? m : r) / A * k;
    for (let i = 0; i < count; i++) {
      const w = luck(X + i, Z + j), a = (i + (hedge ? 0 : w * .5)) * 2 * PI / count + j, [x, z] = at(a, reach);
      if (!hedge && blockedAt(x, z, .6)) continue;
      counts.plants++;
      if ('PT'.includes(p[0])) solidCircle(x, z, .28);
      add(x, z, detail => {
        if (p[0] === 'P') w < .7 ? fanPalm(x, z, 5 + 4 * w, w * 40, .9) : palm(x, z, 5 + w);
        else if (p[0] === 'T') grove(x, z, w < .5, 0, detail);
        else shrub(x, .05, z, hedge ? .85 : .7 + w * .5, hedge ? .75 : .6 + w * .5, detail)
      })
    }
  }
}

// ---- arches of the northern end of avenida de España ----
// An oval walk of brick pillars under bent arches, with jars lying among palms.
group(1000, () => {
  const f = frame(7132.3, -3860.3, .42), n = 12, p = i => [12.6 * cos(i * 2 * PI / n), 8 * sin(i * 2 * PI / n)];
  for (let i = 0; i < n; i++) {
    const [u, v] = p(i), [U, V] = p(i + 1), d = hypot(U - u, V - v), a = Math.atan2(V - v, U - u);
    f.box(u, v, -.2, .75, 2.9, .75, 0xa8603f); f.box(u, v, 2.6, .95, .5, .95, 0x5a3a2c); f.box(u, v, 1.7, .8, .16, .8, 0x4f7a52);
    solidCircle(...(([x, , z]) => [x, z])(f.at(u, v)), .5);
    const bow = (t, r) => [u + (U - u) * t, v + (V - v) * t, 3 + r * sin(t * PI)];
    for (let j = 0; j < 8; j++) for (const w of [-.22, .22]) {
      const q = (t, r) => { const b = bow(t, r); return [b[0] - sin(a) * w, b[1] + cos(a) * w, b[2]] }, s = j / 8, t = (j + 1) / 8, R = d * .46;
      f.face([q(s, R), q(t, R), q(t, R + .42), q(s, R + .42)], 0x6a4030);
      if (w > 0) { const o = (b, m) => [b[0] + sin(a) * m, b[1] - cos(a) * m, b[2]]; f.face([q(s, R + .42), q(t, R + .42), o(q(t, R + .42), .44), o(q(s, R + .42), .44)], 0x7d4c39); f.face([q(s, R), q(t, R), o(q(t, R), .44), o(q(s, R), .44)], 0x53301f) }
    }
  }
  for (const [u, v, s] of [[15, 2, 1.1], [-14.6, -3, 1], [-3, 10, 1.2], [6, -10, 1]]) { f.tube(u, v, -.1, .4 * s, .85 * s, .9 * s, 0xb5684a, 10); f.tube(u, v, .8 * s, .85 * s, .4 * s, .7 * s, 0xb5684a, 10); f.tube(u, v, 1.5 * s, .32 * s, .45 * s, .25 * s, 0xc27a5a, 10) }
});
// Flagpole of the roundabout of Carlos III, white, on a stepped base.
group(1600, () => {
  const f = frame(8203.1, -3304, 0);
  f.box(0, 0, -.2, 3.4, .6, 3.4, 0xe6e2d8); f.box(0, 0, .4, 2.2, .5, 2.2, 0xf0eee8); f.tube(0, 0, .9, .3, .12, 24, 0xf4f4f2, 8);
  f.face([[.1, 0, 21.4], [4.8, .25, 21.2], [4.8, .25, 24.4], [.1, 0, 24.6]], 0xb8232a); f.face([[.1, .02, 22.2], [4.8, .27, 22], [4.8, .27, 23.6], [.1, .02, 23.8]], 0xe8b62c); f.face([[.1, -.02, 22.2], [4.8, .23, 22], [4.8, .23, 23.6], [.1, -.02, 23.8]], 0xe8b62c);
  solidCircle(8203.1, -3304, 1.9)
});
// Terracotta panel at the gate of La Atunara.
group(500, () => { const f = frame(9266, -4806, .1); f.box(0, 0, -.2, 2.6, 3.7, .5, 0x9c4f38); f.box(0, .27, .4, 1.8, 2.5, .06, 0xe9e0cc); f.box(0, .31, 1.9, .9, .7, .04, 0x2f6f9c); f.box(-3.4, .4, -.2, 3, .9, .5, 0xb0674c); solidCircle(9266, -4806, 1.3) });
// Bands of flowers of the roundabout by the park.
for (let i = 0; i < 4; i++) for (const r of [2.8, 4.2, 5.6]) { const a = PI / 4 + i * PI / 2, x = 8340.3 + r * cos(a), z = -3305.7 + r * sin(a); if (roadGap(x, z) > 1) add(x, z, detail => shrub(x, 0, z, .8, .4, detail)) }
