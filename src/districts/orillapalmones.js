import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, hypot, max, min, routes, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt } from '../scene/vegetation.js';
import { bench, luck, paint, roadGap, site } from './campo.js';
import { along, bays, floorOf, palmAt, track } from './surkit.js';
import { claim, nave, settle } from './naves.js';
import { lit } from './claras.js';
import { sidesOf } from './palmones.js';
import { gallery } from './laminas.js';
register({ get orillapalmones() { return orillapalmones } });

// The river side of Palmones: the red and grey promenade, the name of the
// village in white letters, the car parks, the square of the compass rose with
// its playground, the sports hall, the bar of the beach and the shades on the
// sand, and the black swan-neck lamps of avenida de Andalucía. Lines, bays and
// boards measured on the PNOA orthophoto (IGN, CC BY 4.0); names and outlines
// from OpenStreetMap (ODbL); lamps, letters and colours by eye from Google
// Street View (images of 2021 to 2025). The number of parked cars, the place of
// each lamp and the inside of the bar are approximate.
const G = elevation, count = { lamps: 0, shades: 0 };

// --------------------------------------------------------------- promenade
// West end, beyond the stretch that campohitos.js draws.
const outer = [-46, -5128, -36, -5118, -27.9, -5112.6, 57.1, -5056.9, 62.2, -5053.5], inner = [-48, -5133, -37.8, -5119, -31.2, -5119.9, 58.8, -5059.1, 62.4, -5056.7];
track(outer, 5, '#c3b8a7', { order: 7, edge: '#93897a' }); track(inner, 2, '#a5644f', { order: 7.1 });
for (const [x, z, a] of along(outer, 21, 8)) if (!blockedAt(x, z, .8) && roadGap(x, z) > 1) bench(x, z, a);

// ------------------------------------------------------- letters of the village
{
  const kit = gallery(1024, 256), name = kit.name('PALMONES', null, '#f4f2ec', { w: 1000, h: 200, font: '900 190px Arial, sans-serif', fill: .98 });
  // From left to right as the road sees them.
  const A = [-84.2, -5158.4], B = [-97.2, -5165.2], d = hypot(B[0] - A[0], B[1] - A[1]), u = (B[0] - A[0]) / d, v = (B[1] - A[1]) / d, y = max(G(...A), G(...B)) + .1;
  for (let k = 0; k < 7; k++) { const o = k * .045; kit.put(name, [A[0] + v * o, A[1] - u * o], [B[0] + v * o, B[1] - u * o], y, y + 2) }
  kit.hang();
  const x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2, a = atan2(v, u);
  if (roadGap(x, z) > 1) solidBox(x, z, d, .5, a, 'wall');
  site(x, z, () => box(x, y - .9, z, d + .6, .95, .9, 0xb9b1a2, a))
}

// ---------------------------------------------------------------- car parks
const ASPHALT = '#66625c';
// Behind the sports hall, the one of the market days.
floorOf([143.5, -5088.4, 213.7, -5076.3, 213, -5070.5, 228.8, -5067.2, 219.6, -5020.2, 135.8, -5042.9, 138.9, -5055.2, 133.3, -5057.3], ASPHALT, { order: 7 });
bays(154, -5085, 192, -5079.3, { full: .85 }); bays(200, -5076.8, 226, -5073, { full: .8 });
bays(150, -5071.2, 224.5, -5063.1, { full: .72 }); bays(150, -5066.3, 224.5, -5058.2, { full: .5 });
bays(150, -5057.4, 221, -5049.4, { full: .45 }); bays(150, -5052.5, 221, -5044.5, { full: .42 });
bays(140, -5044.6, 152, -5041.5, { full: .7 }); bays(174, -5036.2, 219, -5025, { full: .62 });
// Bins in their row.
for (let i = 0; i < 6; i++) { const x = 162 + i * 2.5, z = -5040 + i * .7; if (blockedAt(x, z, .7)) continue; solidBox(x, z, 1.7, 1.2, .27, 'wall'); add(x, z, () => { box(x, .1, z, 1.7, 1.2, 1.15, 0x4b4f4e, .27); box(x, 1.3, z, 1.75, .16, 1.2, i === 1 ? 0x3d7d4b : 0x5a5f5d, .27) }) }
// Square in front of the surgery.
floorOf([-26.5, -5176.2, -6, -5167.3, -13.4, -5153.1, 1.2, -5145.9, 6.9, -5159.5, 28.1, -5149.8, 19.1, -5132.9, -26.6, -5156.2, -28.9, -5165.5], ASPHALT, { order: 7 });
bays(6.8, -5161.8, .6, -5148.2, { side: -1, full: .85 }); bays(27, -5150, 19.4, -5134.6, { full: .7 }); bays(-24.6, -5174.8, -8.4, -5167.6, { full: .35 });
bays(30, -5121.8, 50, -5117.4, { turn: 2.05, full: .85 });
// Beside the beach, on gravel.
floorOf([766.8, -4837.4, 766.2, -4833.6, 779.9, -4827.3, 811, -4822, 812.7, -4833.7, 807.9, -4836.6, 801.2, -4845.5, 787.2, -4839, 771.9, -4836.1], 'gravel', { order: 7 });
bays(781, -4831.4, 811, -4826.4, { full: .85, lines: false }); bays(786, -4841.4, 800, -4844, { full: .5, lines: false });
// Slanting bays of the street of the park.
bays(352, -5001.6, 399, -5002, { turn: 1.1, full: .8 }); bays(409, -4999.6, 457, -4990.4, { turn: 1.15, full: .8 });

// The park between the houses and the river: trodden earth under the trees,
// green only in one hollow.
const PARK = [637.2, -4891.7, 611, -4913.9, 585.9, -4932.2, 559.9, -4944.7, 520.3, -4965.8, 475, -4985.1, 462, -4982.8, 382, -4997.5, 359.5, -4993.9, 347.9, -4992.9, 324.5, -4996, 301, -4987.7, 307.9, -4977.3, 335.9, -4962.9, 370.6, -4955, 418.9, -4943, 453.7, -4934, 509.7, -4918, 593.7, -4896, 632.3, -4884];
floorOf(PARK, 'park', { order: 3 }); floorOf([464, -4962, 480, -4972, 500, -4966, 512, -4950, 500, -4940, 478, -4944], 'lawn', { order: 3.1 });

// ------------------------------------------- square of the compass rose
{
  const ring = [288, -5063, 345, -5059, 341, -5042, 332, -5020, 287, -5021];
  floorOf(ring, '#bdb3a2', { order: 6.6, edge: '#948a7b' });
  const x = 311, z = -5043.6;
  paint([x - 17, z - 17, x + 17, z + 17], 7, c => {
    c.translate(x, z); c.strokeStyle = '#a7988a'; c.lineWidth = .35; for (const r of [6.5, 15.5]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke() }
    // Eight points, half of each in a darker tone.
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .09, R = i % 2 ? 10.5 : 15; for (const s of [-1, 1]) { c.fillStyle = s > 0 ? '#8c6f63' : '#a88a7a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(R * cos(a), R * sin(a)); c.lineTo(4 * cos(a + s * PI / 8), 4 * sin(a + s * PI / 8)); c.fill() } }
    c.fillStyle = '#7b7268'; c.beginPath(); c.arc(0, 0, 1.9, 0, 7); c.fill()
  });
  // Red and sand-coloured pools of rubber under the games.
  for (const [k, ...p] of [['#a5604c', 284, -5011, 292, -5015, 300, -5012, 296, -5006, 288, -5004], ['#c7ad86', 288, -5016, 298, -5016, 297, -5009, 291, -5003, 287, -5006], ['#a5604c', 298, -5011, 306, -5015, 313, -5012, 310, -5006, 301, -5006], ['#a5604c', 301, -4999, 310, -5004, 316, -5000, 314, -4995, 303, -4994.6], ['#c7ad86', 316, -4997.5, 322, -5005, 325, -5001, 324, -4996.4], ['#a5604c', 320, -5008, 324, -5014, 328.5, -5012.5, 326, -5002, 322, -5001]]) paint([282, -5020, 332, -4992], 6.4, c => { c.fillStyle = k; c.beginPath(); const n = p.length / 2, m = i => [(p[i * 2 % (2 * n)] + p[(i * 2 + 2) % (2 * n)]) / 2, (p[(i * 2 + 1) % (2 * n)] + p[(i * 2 + 3) % (2 * n)]) / 2]; c.moveTo(...m(0)); for (let i = 1; i <= n; i++) c.quadraticCurveTo(p[i * 2 % (2 * n)], p[(i * 2 + 1) % (2 * n)], ...m(i)); c.fill() });
  for (const [a, b] of [[311, -5022], [317, -5021.6], [324, -5020], [286, -5026], [313, -5031]]) palmAt(a, b, 7 + 3 * luck(a, b));
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .5, X = x + 18.4 * cos(a), Z = z + 17 * sin(a); if (!blockedAt(X, Z, 1.2) && roadGap(X, Z) > 1) bench(X, Z, a + PI / 2) }
}

// --------------------------------------------------- swan-neck lamps, in black
function swan(x, z, a) {
  if (blockedAt(x, z, .15) || roadGap(x, z) < .25) return;
  count.lamps++; solidCircle(x, z, .12);
  add(x, z, detail => {
    const K = 0x1c2022, n = detail ? 8 : 4; cylinder(x, z, 0, .15, .7, K, n); cylinder(x, z, .7, .06, 4, K, n);
    localFrame(x, z, a, () => {
      const m = detail ? 8 : 3, P = i => [.5 - .5 * cos(i * PI / m), 4.7 + .55 * sin(i * PI / m)];
      for (let i = 0; i < m; i++) { const [p, y] = P(i), [q, Y] = P(i + 1); for (const s of [-.035, .035]) quad([p, y, s], [q, Y, s], [q, Y + .07, s], [p, y + .07, s], K); quad([p, y + .07, -.035], [q, Y + .07, -.035], [q, Y + .07, .035], [p, y + .07, .035], K) }
      const w = detail ? 8 : 4; for (let i = 0; i < w; i++) { const b = i * 2 * PI / w, c = b + 2 * PI / w; tri([1, 4.72, 0], [1 + .27 * cos(b), 4.42, .27 * sin(b)], [1 + .27 * cos(c), 4.42, .27 * sin(c)], K) } box(1, 4.38, 0, .26, .06, .26, 0xf2e6c2)
    })
  })
}
for (const r of routes) {
  if (!/^Avenida( de)? Andaluc[ií]a$/.test(r.name || '') || r.structure || !r.parts.every(s => s.x > -120 && s.x < 700 && s.z < -4850 && s.z > -5200)) continue;
  const w = (hub.roadWidth?.(r.parts[0]) ?? 6) / 2 + .55, line = [r.parts[0].x, r.parts[0].z, ...r.parts.flatMap(s => [s.X, s.Z])];
  for (const [x, z, a] of along(line, 22, 6, w)) swan(x, z, a - PI / 2)
}
for (const [x, z, a] of along(inner, 26, 12, -1.6)) swan(x, z, a + PI / 2);

// --------------------------------------------------------------- sports hall
const at0 = n => buildings.find(([, p]) => p[0] === 225.7 && p[1] === -5020.4 && p.length === n)?.[1], hall = at0(8), annex = at0(16);
if (hall) {
  // Blank white walls with a row of high windows; the changing rooms are lower.
  const { warm, walls, light } = lit(), L = G(243, -5042), sides = sidesOf(hall);
  claim(hall, 8.6); nave(hall, 8.2, { skin: 0, wall: 0xf1ede2, roof: 0xd6d3ca, trim: 0xcfc9ba, plinth: null, bay: 0, panes: false, doors: false, level: L });
  walls(sides, L - 1, L + 8.6, 0xf1ece0); walls(sides, L - 1, L + 1.1, 0xb9ab95, .09);
  for (const s of sides) if (s.d > 40) for (let t = 3; t + 5 < s.d; t += 7) { const at = (e, y) => [s.A[0] + (s.B[0] - s.A[0]) * e / s.d + s.o[0] * .1, L + y, s.A[1] + (s.B[1] - s.A[1]) * e / s.d + s.o[1] * .1]; warm([at(t, 6), at(t + 5, 6), at(t + 5, 7.2), at(t, 7.2)], 0x4d5c63) }
  if (annex) { claim(annex, 3.6); nave(annex, 3.3, { skin: 0, wall: 0xf1ede2, roof: 0xb9a28c, trim: 0xcfc9ba, plinth: null, bay: 0, panes: false, doors: false, level: L }); walls(sidesOf(annex), L - 1, L + 3.7, 0xf1ece0) }
  light(243, -5042)
}

// ------------------------------------------------------ bar of the beach
const bar = buildings.find(([, p]) => p[0] === 818.4 && p[1] === -4798.8)?.[1];
if (bar) {
  claim(bar, 4.4); const { warm, slab, light } = lit();
  // Marquee of three white ridges on a deck, open towards the sand.
  const C = [811.2, -4808.6], a = atan2(-4798.8 + 4813.6, 818.4 - 797.6), g = max(1, G(...C)), at = (s, t, y) => [C[0] + s * cos(a) - t * sin(a), g + y, C[1] + s * sin(a) + t * cos(a)], W = 0xf4f2ea;
  const m = at(0, 0, 0); slab(m[0], g - 1.4, m[2], 25.5, 1.65, 13.4, 0xa78f6c, a);
  for (let k = 0; k < 3; k++) {
    const s = -12 + k * 8, S = s + 8, c = s + 4;
    for (const [p, q] of [[s, c], [S, c]]) warm([at(p, -6, 2.7), at(p, 6, 2.7), at(q, 6, 4.3), at(q, -6, 4.3)], W);
    for (const t of [-6, 6]) warm([at(s, t, 2.7), at(S, t, 2.7), at(c, t, 4.3)], 0xe9e6dc);
    warm([at(s, -6, .2), at(S, -6, .2), at(S, -6, 2.7), at(s, -6, 2.7)], 0xe9e6dc);
    for (const t of [-6, 6]) for (const e of [s, S]) { const p = at(e, t, 0); slab(p[0], g, p[2], .12, 2.7, .12, 0xd9d9d3, a) }
  }
  for (const s of [-12, 12]) warm([at(s, -6, .2), at(s, 1, .2), at(s, 1, 2.7), at(s, -6, 2.7)], 0xe2dfd4);
  const b = at(-2, -3.4, .2); slab(b[0], b[1], b[2], 12, 1.1, .8, 0x7a5a3a, a)
  light(...C)
}
settle();

// --------------------------------------------------------------- the beach
// Boards over the sand, from the car park and from calle Almadraba.
for (const line of [[826, -4804, 858, -4812.5, 905, -4846, 926, -4862, 956, -4888], [838, -4830, 857, -4811], [903, -4873, 917, -4852], [928, -4895, 942, -4878]]) {
  track(line, 1.9, '#9c8568', { order: 8, edge: '#7f6b52' })
}
function shade(x, z, r, h, k) {
  if (G(x, z) < .7 || blockedAt(x, z, .6)) return; count.shades++; solidCircle(x, z, .14);
  add(x, z, detail => { const n = detail ? 10 : 5; cylinder(x, z, 0, .06, h, 0x7a5c3c, 5); for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = a + 2 * PI / n; tri([x + r * cos(a), h - .5, z + r * sin(a)], [x + r * cos(b), h - .5, z + r * sin(b)], [x, h + .2, z], k, .88 + .14 * sin(a)) } })
}
for (const [x, z] of [[886, -4836], [876, -4827], [891, -4824], [880, -4807], [893, -4804], [866, -4795], [880, -4763], [903, -4837], [915, -4839], [931, -4850], [903, -4823], [941, -4858], [870, -4779], [924, -4801], [898, -4784]]) shade(x, z, 1.35, 2.4, 0x9a7b50);
for (const [x, z, k] of [[895, -4787, 0x3f74b5], [921, -4803, 0xf0ede2], [933, -4819, 0x4f8fb8], [900, -4777, 0xc4583c], [888, -4762, 0x2f64a8], [956, -4855, 0xe2b23c], [929, -4826, 0x3f74b5]]) shade(x, z, .95, 2.1, k);
// Lifeguards' post and the square pavilion by the end of the boards.
for (const [x, z, w, h, k, turn] of [[867, -4773.5, 2.6, 4.2, 0xa8432f, .7], [950, -4877, 6.4, 3.2, 0xcbb48a, .72]]) if (G(x, z) > .5 && !blockedAt(x, z, 1)) {
  solidBox(x, z, w, w, turn, 'wall');
  add(x, z, detail => localFrame(x, z, turn, () => {
    const r = w / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) box(s * (r - .15), -.3, t * (r - .15), .16, h + .3, .16, 0x8a6a45);
    if (h > 4) { box(0, 1.9, 0, w, .14, w, 0x9b7a50); for (const t of [-1, 1]) { box(0, 2.7, t * r, w, .08, .06, 0x9b7a50); box(t * r, 2.7, 0, .06, .08, w, 0x9b7a50) } if (detail) for (let i = 0; i < 6; i++) box(r + .9 - i * .16, .3 * i, 0, .3, .06, .8, 0x9b7a50) }
    const e = r + .35, q = [[-e, h, -e], [e, h, -e], [e, h, e], [-e, h, e]]; for (let i = 0; i < 4; i++) tri(q[i], q[(i + 1) % 4], [0, h + w * .3, 0], k, .85 + .07 * i)
  }))
}

const orillapalmones = { count };
export { orillapalmones };
