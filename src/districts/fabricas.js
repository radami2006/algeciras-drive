import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { luck, open } from './campo.js';
import { sheet } from './campohitos.js';
import { CLAD, CREAM, beam, drum, GREY, PALE, RED, SHELL, SOOT, WINE, along, base, block, claim, coolers, dim, face, frame, gallery, ground, grove, heap, jetty, lampAt, letters, nave, pipe, plot, rect, red, shaft, ship, towerCrane, tube, yard, settle } from './naves.js';

// The works round the head of the bay, each on its own plot: the stainless
// steel mill of Acerinox, the coal station of Los Barrios, the combined-cycle
// plants of San Roque, Campo de Gibraltar and Bahia de Algeciras, the plastics
// works of Guadarranque and the shipyard of Campamento.
// Outlines come from OpenStreetMap; chimneys, bays, conveyors and docks were
// read off the PNOA orthophoto and press pictures of the coal station, the dry
// dock and the resin tower. No source gave heights: all are approximate, and
// so are the colours of the mill and what stands inside its yards.
const ACERINOX = [535,-5722,309,-5577,322,-5553,86,-5408,79,-5378,276,-5253,303,-5259,365,-5324,389,-5333,416,-5274,812,-5076,933,-5183,989,-5210,1167,-5315,1167,-5368,1265,-5413,1291,-5398,1374,-5177,1446,-5019,1609,-5090,1548,-5160,1801,-5267,1910,-5021,1975,-5037,1826,-5388,1842,-5395,1703,-5691,1530,-6085,1340,-6036,1198,-5998,1036,-5973];
const TERMICA = [1214,-6348,1276,-6077,1315,-6061,1527,-6122,1586,-6081,1639,-5959,1591,-5942,1703,-5691,1906,-5254,1958,-5123,1985,-5124,2030,-5021,2056,-5032,2095,-4944,2144,-4934,2049,-5152,2325,-5282,2273,-5372,2295,-5375,2300,-5380,2281,-5415,2218,-5606,2183,-5646,2161,-5639,2123,-5729,2058,-5980,1855,-6388,1801,-6428,1761,-6482,1728,-6492];
const ASTILLERO = [5604,-4996,5542,-4955,5503,-4947,5352,-4934,5330,-5002,5320,-5001,5324,-4956,5087,-4931,5115,-4916,5236,-4927,5246,-4859,5223,-4827,5236,-4747,5267,-4687,5111,-4671,5113,-4653,5614,-4707,5674,-4507,5639,-4495,5296,-4454,5301,-4410,5218,-4407,5256,-4368,5710,-4443,5662,-4867];
const RESINAS = [2276,-8037,2318,-7789,2334,-7729,2523,-7532,2555,-7490,2667,-7524,3097,-8325,3047,-8511,2756,-8396,2814,-8250];
const CICLO_SR = [2300,-7540,2555,-7330,2555,-7290,2400,-6890,2310,-6890], CICLO_BA = [4020,-6060,4480,-6040,4700,-6040,4930,-5900,4650,-5760,4330,-5760,4020,-5840];

// ------------------------------------------------------------------- Acerinox
const TURN = -.285; // the mill lies this far off the compass
{
  yard(ACERINOX);
  plot(ACERINOX, [
    [866, -5671, 15, { wall: 0xb5b0a8, roof: 0x8d8887, bay: 26, rise: 3, vent: 3, axis: TURN }],
    [1378, -5587, 20, { wall: 0xa9a39c, roof: 0x9b9390, bay: 28, rise: 3.4, vent: 2, axis: TURN }],
    [1590, -5619, 32, { wall: 0x9a8f8b, roof: 0x84736f, bay: 21, rise: 3.6, vent: 1, axis: TURN }],
    [1596, -5516, 17, { wall: 0xb9b3aa, roof: 0xa09a94, bay: 26, vent: 3, axis: TURN }],
    [914, -5319, 16, { wall: 0xd5d3cb, roof: 0xb4b2ac, stripe: 0x35649a, axis: TURN }],
    [1057, -5571, 14, { wall: 0xc9c5bb, roof: 0xb3aea6, axis: TURN }], [899, -5501, 13, { wall: 0xc9c5bb, roof: 0xb3aea6 }], [810, -5376, 12, { roof: 0xb4b2ac, stripe: 0x35649a }], [1354, -5798, 11], [532, -5567, 9]
  ], { wall: SHELL }, 200);
  // Halls that rise over the common roof: the hot mill, its furnaces and the
  // melt shop, black with smoke on the picture.
  const y = base(866, -5671);
  for (const [x, z, L, W, from, h, look] of [
    [855, -5668, 330, 40, 15, 11, { wall: 0x8d8583, roof: SOOT, vent: 1 }], [905, -5722, 250, 26, 15, 6, { wall: 0x9b9492, roof: 0x7d7575 }], [1118, -5812, 78, 190, 15, 7, { wall: 0xc4c1b7, roof: 0xaaa6a0 }],
    [1470, -5668, 210, 30, 20, 15, { wall: 0x8d8280, roof: 0x6f5f5d, vent: 1 }]]) nave(rect(x, z, L > W ? TURN : TURN, L, W), h, { ...look, base: from, level: y, axis: TURN });
  // The two vertical annealing towers, the tallest and darkest of the mill.
  for (const [x, z, h] of [[1170.5, -5644.3, 64], [907, -5507, 58]]) {
    block(x, y - 1, z, 42, h + 1, 21, WINE, TURN, CLAD); block(x, y + h, z, 43, 1.2, 22, 0xe5e1d6, TURN); block(x, y + h + 1.2, z, 28, 3, 10, 0xd8d3c6, TURN);
    for (let k = 9; k < h; k += 11) { block(x, y + k, z, 42.8, .5, 21.8, 0x3f2124, TURN); for (const s of [-15, 0, 15]) { const e = [x + cos(TURN) * s + sin(TURN) * 10.7, z + sin(TURN) * s - cos(TURN) * 10.7], f = [x + cos(TURN) * s - sin(TURN) * 10.7, z + sin(TURN) * s + cos(TURN) * 10.7]; for (const q of [e, f]) block(q[0], y + k + 4, q[1], 4, 1.6, .3, 0xa79c84, TURN, luck(q[0], k) < .6 ? .9 : 0) } }
    for (const s of [-20, 20]) for (const t of [-9.5, 9.5]) red(x + cos(TURN) * s - sin(TURN) * t, y + h + 1.6, z + sin(TURN) * s + cos(TURN) * t); solidBox(x, z, 42, 21, TURN, 'building').rise = h
  }
  for (const [x, z, r, h, c] of [[742, -5648, 2.4, 52, 0xb7b1a6], [812, -5700, 2.2, 46, 0xb7b1a6], [892, -5690, 2.8, 60, 0xa9a197], [985, -5722, 2.2, 48, 0xc2bcb0], [1060, -5690, 1.8, 42, 0xc2bcb0], [1420, -5684, 2.6, 58, 0xa9a197], [1530, -5700, 3, 66, 0xb7b1a6], [690, -5560, 1.6, 34, 0xc2bcb0]]) shaft(x, z, r, h, c, [[.86, .93], [.96, 1]], .2);
  // Dust plant of the melt shop: bag houses, hoppers and the great ducts.
  for (const [x, z] of [[1563, -5732], [1592, -5742]]) {
    const g = base(x, z), a = TURN + PI / 2; if (!open(x, z, 12, 1)) continue;
    block(x, g + 6, z, 52, 17, 17, 0x7f7c78, a, CLAD); block(x, g + 23, z, 53, .6, 18, GREY, a);
    for (let s = -21; s < 24; s += 10.5) for (const t of [-5, 5]) { const X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; tube(X, g + 1.6, Z, .5, 4.4, 4.6, 0x918e88, 4); block(X, g, Z, .5, 6, .5, GREY, a) }
    solidBox(x, z, 52, 17, a, 'building').rise = 23
  }
  for (const t of [0, 6]) { pipe([1520 + t, y + 37, -5672], [1563 + t, y + 30, -5712], 2.3, 0x8d8882); pipe([1563 + t, y + 30, -5712], [1563 + t, y + 16, -5722], 2.3, 0x8d8882) }
  // Clarifiers and the water works in the north corner.
  for (const [x, z, r] of [[1502, -5763, 15], [1446, -5764, 7], [1677, -5566, 11], [1313, -5876, 8], [1322, -5855, 6]]) { if (!open(x, z, r, 1)) continue; const g = base(x, z); tube(x, g - 1, z, r, r, 3, 0xb7b3a6, 20, 0x35504f); beam([x - r, g + 2.6, z], [x + r, g + 2.6, z], 1.2, GREY); tube(x, g + 2, z, 1, 1, 1.6, GREY, 8); solidCircle(x, z, r, 'wall') }
  // Slag, lime and scrap by the water, coils and slabs under the open sky.
  for (const [x, z, r, h, c] of [[1425, -5330, 17, 9, 0xd4d0c6], [1460, -5270, 22, 11, 0xc9c5ba], [1445, -5210, 16, 8, 0xd9d6cd], [1480, -5140, 21, 10, 0xc2beb3], [1520, -5095, 13, 6, 0xd4d0c6], [1545, -5330, 19, 9, 0x77706a], [1590, -5280, 16, 8, 0x847a72], [1625, -5335, 14, 7, 0x6b655f], [1575, -5235, 13, 6, 0x9a8f86], [1690, -5400, 18, 6, 0xa2694f], [1725, -5345, 15, 5, 0xb07a5c], [1770, -5330, 10, 4, 0x5f86a0]]) if (open(x, z, r * .7, 1)) heap(x, z, r, h, c);
  for (let i = 0; i < 150; i++) { // scrap thrown about the heaps
    const x = 1530 + 110 * luck(i, 1), z = -5350 + 130 * luck(1, i), s = .6 + 1.7 * luck(i, i); if (open(x, z, 1.5, .5)) block(x, base(x, z) - .1, z, s * 1.7, s * .6, s, [0x6f6a66, 0x8a5f49, 0x989a98, 0x55595b][i % 4], i)
  }
  for (const [x0, z0, n, m] of [[1395, -5445, 9, 4], [1235, -5440, 6, 3], [700, -5250, 8, 4], [470, -5505, 6, 3], [620, -5545, 5, 3]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const s = i * 4.6, t = j * 5.4, x = x0 + s * cos(TURN) - t * sin(TURN), z = z0 + s * sin(TURN) + t * cos(TURN), g = base(x, z); if (!open(x, z, 1.4, 1) || luck(x, z) < .15) continue;
    // A coil lies on its side: a ring with a dark eye.
    const a = TURN, c = [0xc6cacb, 0xb1b7b9, 0xd3d3cd][floor(luck(z, x) * 3)]; drum([x - .7 * cos(a), g + 1.05, z - .7 * sin(a)], [x + .7 * cos(a), g + 1.05, z + .7 * sin(a)], 1, c); solidCircle(x, z, .9, 'wall')
  }
  grove([850, -5385, 880, -5480, 1060, -5555, 1190, -5560, 1195, -5510, 1010, -5450, 905, -5375], 90); grove([1165, -5385, 1265, -5400, 1330, -5220, 1300, -5190, 1190, -5260], 60); grove([420, -5290, 520, -5360, 570, -5330, 540, -5250, 470, -5245], 30);
  // A bulk carrier takes the berth inside the basin.
  ship(1838, -5118, atan2(-262, -110), 150, 22, -.6, 9.5, { hull: 0x2b4a63, boot: 0x8c3a2e, deck: 0x7a4a3c, gear: 3, dish: 0, wet: .22 });
  letters('ACERINOX', 1170.5 - sin(TURN) * 10.8, y + 50, -5644.3 + cos(TURN) * 10.8, -sin(TURN), cos(TURN), 34, 6.4)
}

// --------------------------------------------------- the coal station
{
  yard(TERMICA, '#8a867b');
  // Settling ponds that the map leaves out: two here and one in the refinery.
  for (const [ring, ink] of [[[1707, -5793, 1734, -5801, 1753, -5744, 1726, -5740], '#4a6f7c'], [[1688, -5833, 1720, -5850, 1728, -5828, 1695, -5812], '#8a8f6e'], [[3562, -5738, 3580, -5746, 3638, -5748, 3642, -5712, 3636, -5686, 3562, -5682], '#565c60']]) { const m = dim(ring); yard(ring.map((q, i) => q + (q - (i % 2 ? m.z : m.x)) * .07), '#b4afa3', 2); yard(ring, ink, 2.1) }
  const store = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - 1556, d.z + 6322) < 12 && d.area > 20000 });
  plot(TERMICA, [[1556, -6322, 30, null], [1787, -5904, 30, { wall: 0xaab3b2, roof: 0x8b8f8c, bay: 21, vent: 2 }], [2031, -5281, 17, { wall: 0x9c978d, roof: 0x7f7a73, bay: 38, rise: 6, panes: false }], [1814, -5803, 29, { wall: 0x8e9594, roof: 0x9aa09d, bay: 14, panes: false }], [1669, -6002, 11, { bay: 12 }], [1769, -6048, 12], [1847, -6102, 10], [1829, -5875, 24, { wall: 0xaab3b2 }], [1799, -5844, 64, null]]);
  // The domed coal store: pale sheet hung from red trusses outside the roof.
  if (store) {
    const { x, z } = dim(store[1]), a = -.285, L = 224, W = 182, g = base(x, z), u = cos(a), v = sin(a), P = (s, t, y) => [x + u * s - v * t, g + y, z + v * s + u * t], E = 12, K = 30;
    const roof = t => K - (K - E) * abs(t) / (W / 2);
    for (const e of [-1, 1]) {
      face([P(-L / 2, e * W / 2, -1.5), P(L / 2, e * W / 2, -1.5), P(L / 2, e * W / 2, E), P(-L / 2, e * W / 2, E)], 0xd9d6cc, CLAD); face([P(-L / 2, e * W / 2, E), P(L / 2, e * W / 2, E), P(L / 2, 0, K), P(-L / 2, 0, K)], 0xd6d4cb, CLAD);
      face([P(e * L / 2, -W / 2, -1.5), P(e * L / 2, W / 2, -1.5), P(e * L / 2, W / 2, E), P(e * L / 2, 0, K), P(e * L / 2, -W / 2, E)], 0xdedbd1, CLAD);
      for (let i = 0; i < 14; i++) {
        const s = (i + .5) * L / 14 - L / 2, A = e * W / 2, B = e * W * .16, n = 6, top = q => P(s, A + (B - A) * q, roof(A + (B - A) * q) + 7.5 * (1 - q) + .5), bot = q => P(s, A + (B - A) * q, roof(A + (B - A) * q) + .4);
        pipe(P(s, A + e * .8, -1), P(s, A + e * .8, E + 8), .42, RED); pipe(P(s, A + e * 6, -1), P(s, A + e * .8, E + 8), .34, RED); pipe(top(0), top(1), .42, RED);
        for (let k = 0; k < n; k++) { pipe(bot(k / n), top((k + .5) / n), .2, RED); pipe(top((k + .5) / n), bot((k + 1) / n), .2, RED) }
        solidBox(P(s, A + e * 6, 0)[0], P(s, A + e * 6, 0)[2], .9, .9, a, 'wall')
      }
    }
    for (const t of [-2, 2]) face([P(-L * .44, t, K - .6), P(L * .44, t, K - .6), P(L * .44, t, K + 2.4), P(-L * .44, t, K + 2.4)], 0x7d6660); face([P(-L * .44, -2.6, K + 2.4), P(L * .44, -2.6, K + 2.4), P(L * .44, 2.6, K + 2.4), P(-L * .44, 2.6, K + 2.4)], 0x8f7a73);
  }
  shaft(1818, -5710, 9.4, 228, 0x9f9c95, [[.862, .882], [.902, .922], [.942, .962], [.982, 1]], .34);
  // Boiler house: a hung furnace in an open steel frame, bunkers and ducts.
  const g = base(1797, -5846), a = -.285, at = (s, t) => [1797 + cos(a) * s - sin(a) * t, -5846 + sin(a) * s + cos(a) * t], B = (s, t, y, l, h, w, c, k = CLAD) => { const [x, z] = at(s, t); block(x, g + y, z, l, h, w, c, a, k) };
  B(0, 0, 12, 34, 46, 28, 0x9fabad); B(0, 0, 58, 25, 6, 18, 0x8b9798); B(-6, 0, 64, 8, 5, 8, 0xb9beba); B(0, -17, 0, 38, 40, 7, 0xb4bab6);
  for (const s of [-21, -10.5, 0, 10.5, 21]) for (const t of [-18.5, 18.5]) { const [x, z] = at(s, t); block(x, g - 1, z, .9, 63, .9, 0xa6a49a, a) }
  for (let k = 8; k < 62; k += 9) { for (const t of [-18.5, 18.5]) B(0, t, k, 43, .5, 1.6, 0x8d918e, 0); for (const s of [-21, 21]) B(s, 0, k, 1.6, .5, 37, 0x8d918e, 0); for (const s of [-14, 0, 14]) for (const t of [-19, 19]) lampAt(at(s, t)[0], g + k + 1.6, at(s, t)[1]) }
  for (const [s, t] of [[-20, -18], [20, 18], [-20, 18], [20, -18]]) red(at(s, t)[0], g + 63, at(s, t)[1]);
  pipe([1803, g + 24, -5826], [1812, g + 24, -5782], 3, 0x8d9594); pipe([1812, g + 24, -5782], [1817, g + 20, -5719], 3, 0x8d9594);
  // Gypsum plant beside the stack, and the ash silo near the shore.
  for (const [x, z, r, h, c] of [[1846, -5748, 7, 34, 0xc7cbc6], [1862, -5732, 5, 22, 0xb9beba], [1838, -5686, 4, 16, PALE], [1850, -5670, 6, 13, CREAM]]) if (open(x, z, r, .5)) { tube(x, base(x, z) - 1, z, r, r, h, c, 14); tube(x, base(x, z) + h - 1, z, r, r * .3, r * .5, 0xaeb3ae, 14); solidCircle(x, z, r, 'wall') }
  if (open(2140, -5522, 12, 1)) { const y = base(2140, -5522); tube(2140, y - 1, -5522, 11, 11, 49, 0xaca9a1, 20, 0x8f8c84); for (const h of [12, 24, 36]) tube(2140, y + h, -5522, 11.15, 11.15, .8, 0x928f87, 20); block(2134, y + 46, -5522, 13, 12, 9, 0xb4b1a8, .2, CLAD); red(2140, y + 59, -5522); solidCircle(2140, -5522, 11, 'wall') }
  // Coal came off the ship on belts all the way to the store and the bunkers.
  gallery([[2112, -4950, 11], [2047, -5165, 12], [1950, -5352, 14], [1908, -5458, 17], [2160, -5567, 15], [2010, -5852, 16], [1876, -5806, 34], [1812, -5862, 56]]);
  gallery([[2160, -5567, 15], [1846, -6236, 12], [1806, -6385, 20], [1700, -6372, 26]]); gallery([[2172, -5561, 9], [1862, -6232, 9]], 4, false);
  // The L-shaped berth and its grab unloader.
  jetty(2131, -4928, 1806, -4797, 19, 3.8);
  { const x = 2060, z = -4899, a = atan2(131, -325), u = cos(a), v = sin(a), P = (s, t, h) => [x + u * s - v * t, 3.8 + h, z + v * s + u * t], c = 0x8b9596;
    for (const s of [-8, 8]) for (const t of [-7.5, 7.5]) pipe(P(s, t, 0), P(s * .7, t, 24), .8, c); for (const t of [-7.5, 7.5]) { pipe(P(-6, t, 24), P(6, t, 24), .7, c); pipe(P(-8, t, 6), P(8, t, 6), .5, c) } block(...P(0, 0, 24), 11, 7, 18, 0xa9b0ae, a, CLAD);
    for (const s of [-2.5, 2.5]) { pipe(P(s, 24, 30), P(s, -44, 34), .6, c); pipe(P(s, 0, 46), P(s, -40, 35), .2, c); pipe(P(s, 0, 46), P(s, 22, 31), .2, c); pipe(P(s, 0, 31), P(s, 0, 46), .45, c) } for (let t = -40; t < 22; t += 7) beam(P(-2.5, t, 32), P(2.5, t + 3.5, 32), .3, c); tube(...P(0, 4, 14), 1, 5, 7, 0x7d8586, 4); red(...P(0, 0, 47)); red(...P(0, -44, 35)) }
  grove([1905, -5700, 1890, -5790, 1970, -5800, 2030, -5690, 2060, -5600, 1960, -5570, 1990, -5650], 70); grove([1290, -6200, 1400, -6190, 1420, -6140, 1300, -6120], 20)
}

// -------------------------------------------------- combined-cycle plants
// Turbine hall, waste-heat boiler with its drums and one plain stack per unit.
function unit(sx, sz, hx, hz, reach, h = 62) {
  const a = atan2(hz - sz, hx - sx), u = cos(a), v = sin(a), g = base(sx, sz), at = (s, t) => [sx + u * s - v * t, sz + v * s + u * t], B = (s, t, y, l, k, w, c, f = 0) => { const [x, z] = at(s, t); block(x, g + y, z, l, k, w, c, a, f) };
  shaft(sx, sz, 3.6, h, 0xaaa69d, [[.93, 1, 0x8d5647]], .06); B(5, 0, 6, 9, 14, 7, 0x9aa3a3);
  B(17, 0, 3, 17, 24, 12, 0x98a2a3, CLAD); B(17, 0, 27, 18, .5, 14, GREY); for (const k of [9, 16, 22]) { B(17, 0, k, 18.6, .3, 14.6, GREY); for (const t of [-7, 7]) lampAt(at(17, t)[0], g + k + 1.6, at(17, t)[1]) }
  for (const s of [11, 17, 23]) { const A = at(s, -4), C = at(s, 4); drum([A[0], g + 29, A[1]], [C[0], g + 29, C[1]], 1, PALE) } for (const s of [9, 25]) for (const t of [-6, 6]) B(s, t, -1, .6, 5, .6, 0xa6a49a);
  if (reach > 28) { B((26 + reach) / 2, 0, 4, reach - 25, 8, 6, 0x8f9a9b); B(reach - 5, 0, 12, 9, 10, 13, 0xc7ccc9, CLAD) } for (const t of [-9, 9]) pipe([...at(8, t * .6)].flatMap((q, i) => i ? [g + 20, q] : [q]), [...at(reach, t)].flatMap((q, i) => i ? [g + 9, q] : [q]), .5, PALE);
  solidBox(...at(15, 0), 26, 13, a, 'building').rise = 27
}
function wetCells(p, H, n) { // a row of cooling cells with a fan on each
  const a = along(p), { x, z } = dim(p), g = base(x, z), q = p.map((e, i) => i % 2 ? 0 : (e - x) * cos(a) + (p[i + 1] - z) * sin(a)), L = 2 * max(...q), W = dim(p).area / L; claim(p, H);
  block(x, g - 1, z, L, 3, W, 0xa09c91, a); block(x, g + 2, z, L * .99, H - 4, W * .86, 0x59605f, a); block(x, g + H - 3, z, L, 3, W, 0xb9beba, a, CLAD);
  for (let i = 0; i <= n; i++) for (const t of [-.47, .47]) { const s = (i / n - .5) * L; block(x + cos(a) * s - sin(a) * t * W, g + 1, z + sin(a) * s + cos(a) * t * W, .9, H - 3, .9, 0xa8a59b, a) }
  for (let i = 0; i < n; i++) { const s = ((i + .5) / n - .5) * L, X = x + cos(a) * s, Z = z + sin(a) * s; tube(X, g + H, Z, 6.2, 5.6, 3.4, 0xc6cac6, 14, 0x2f3638); for (let k = 0; k < 4; k++) beam([X, g + H + 3.45, Z], [X + 5.2 * cos(k * PI / 2 + i), g + H + 3.45, Z + 5.2 * sin(k * PI / 2 + i)], .9, 0x9aa19e) }
}
{
  yard(CICLO_SR, '#a39f95'); yard(CICLO_BA, '#96938a', .9);
  for (const [x, z] of [[2410, -7173], [2388, -7071]]) { const b = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - x, d.z - z) < 9 && d.area > 900 }); if (b) wetCells(b[1], 12, 5) }
  plot(CICLO_SR, [[2418, -7234, 24, { wall: 0xb9bfb8, roof: 0x9aa195, bay: 33, rise: 2, stripe: 0x5a7f78 }], [2420, -7308, 24, { wall: 0xb9bfb8, roof: 0x9aa195, bay: 33, rise: 2, stripe: 0x5a7f78 }], [2359, -7457, 9, { roof: 0x9aa195 }], [2428, -7260, 11], [2434, -7334, 11]]);
  unit(2482, -7320, 2420, -7313, 31); unit(2479, -7247, 2418, -7240, 31);
  plot(CICLO_BA, [[4244, -5961, 25, { wall: 0xd3d5cf, roof: 0xe0dfd8, bay: 44, rise: 1.6, stripe: 0x4d8ca0 }], [4251, -5900, 25, { wall: 0xd3d5cf, roof: 0xe0dfd8, bay: 44, rise: 1.6, stripe: 0x4d8ca0 }], [4597, -5863, 27, { wall: 0xb3b2a9, roof: 0x8b8880, bay: 36, rise: 2 }], [4657, -5926, 14, { wall: 0xddd8c9, roof: 0xd8d0be, bay: 49, rise: 5 }], [4452, -5886, 22, { wall: 0xaeb8ba, roof: 0xc3c6c1, bay: 20 }], [4489, -5870, 22, { wall: 0xaeb8ba, roof: 0xc3c6c1, bay: 20 }]]);
  unit(4174, -5959, 4244, -5961, 46); unit(4181, -5896, 4251, -5898, 46); unit(4438, -5827, 4447, -5866, 24, 70); unit(4469.5, -5815, 4481, -5850, 24, 70)
}

// ------------------------------------------------- the plastics works
{
  yard(RESINAS, '#918e86', .9);
  // Resin towers: a concrete frame of open floors with blue sheet on the first
  // bays, vessels on top and a stair tower at one end.
  const tower = (x, z, a, L, W, n, h = 5.6) => {
    if (!open(x, z, min(L, W) * .5, 1)) return;
    const y = base(x, z), P = (s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t], H = n * h, B = (s, t, k, l, g, w, c, f = 0) => { const q = P(s, t); block(q[0], y + k, q[1], l, g, w, c, a, f) }, m = max(2, Math.round(L / 7));
    for (let i = 0; i <= m; i++) for (const t of [-.5, 0, .5]) B((i / m - .5) * L, t * W, -1, .8, H + 1, .8, 0xb9b4a8);
    for (let k = 1; k <= n; k++) { B(0, 0, k * h - .5, L + 1, .7, W + 1, 0xb0aba0); for (const t of [-.54, .54]) { for (const s of [-.3, .1, .4]) lampAt(P(s * L, t * W)[0], y + k * h - 1.2, P(s * L, t * W)[1]); B(0, t * W, k * h + 1.1, L, .12, .12, 0xd8c35a) } if (k < n) for (let i = 0; i < m; i++) if (luck(i + k, x) < .6) { const q = P(((i + .5) / m - .5) * L, (luck(k, i) - .5) * W * .5); tube(q[0], y + (k - 1) * h + .2, q[1], 1.6, 1.6, h * .8, [CREAM, PALE, 0xaab4b6][i % 3], 9) } }
    B(-L * .34, 0, 0, L * .3, H * .82, W * .99, 0x4f7391, CLAD); B(L * .5 + 2.6, 0, 0, 5, H + 4, 7, 0xb9b4a8); for (const s of [-.2, .1, .3]) { const q = P(s * L, 0); tube(q[0], y + H, q[1], 2.2, 2.2, 7 + 5 * luck(s, z), PALE, 11); red(q[0], y + H + 12, q[1]) }
    solidBox(x, z, L, W, a, 'building').rise = H
  };
  const silos = (x, z, a, n, m, r, h) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = (i - (n - 1) / 2) * r * 2.15, t = (j - (m - 1) / 2) * r * 2.15, X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; if (!open(X, Z, r, .8)) continue; const y = base(X, Z); tube(X, y + 3, Z, r * .3, r, 3, 0xb4b8b5, 12); tube(X, y + 6, Z, r, r, h - 6, 0xd3d6d2, 12); tube(X, y + h, Z, r, r * .2, r * .4, 0xc2c6c2, 12); for (let k = 0; k < 4; k++) block(X + r * .8 * cos(k * PI / 2), y, Z + r * .8 * sin(k * PI / 2), .35, 6, .35, GREY); solidCircle(X, Z, r, 'wall') } };
  const b = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - 2918, d.z + 8254) < 14 && d.area > 2000 }); if (b) { claim(b[1], 34); const d = dim(b[1]), y = base(d.x, d.z); nave(b[1], 9, { wall: 0x9ea7a8, roof: 0x8f9391, panes: false }); for (const [s, t, h] of [[-22, 4, 34], [0, -3, 41], [22, 5, 30]]) frame(d.x + s, d.z + t, -.25, 15, 13, Math.round(h / 5)) }
  const T2 = -.27;
  plot(RESINAS, [[2869, -8102, 13, { wall: 0xe0ded5, roof: 0xe6e4dc, stripe: 0x3f78a8, bay: 35 }], [2484, -8061, 13, { wall: 0x9db7c9, roof: 0x84a5bd, stripe: 0x3f78a8 }], [2840, -8319, 11, { wall: 0xc2aaa2, roof: 0xa8827a }], [3006, -8414, 11, { wall: 0xd8d5cb, roof: 0xbdbab1 }]]);
  for (const [x, z, L, W, n] of [[2648, -8033, 30, 18, 6], [2679, -8080, 22, 16, 7], [2523, -7970, 32, 18, 6], [2721, -7975, 22, 16, 7], [2560, -7935, 26, 14, 4], [2853, -8000, 28, 14, 5], [2800, -8068, 30, 13, 3], [2525, -7890, 24, 14, 4], [2936, -8006, 26, 12, 4]]) tower(x, z, T2, L, W, n);
  silos(2526, -7860, T2, 3, 1, 5.5, 26); silos(2836, -7946, T2, 3, 2, 5, 25); silos(2600, -8005, T2, 6, 2, 2.4, 19); silos(2775, -8015, T2, 5, 2, 2.4, 19); shaft(2690, -8052, 2.6, 62, 0x8d8f8c, [[.9, 1]], .15); shaft(2508, -7930, 1.9, 48, 0xb0aca2, [[.9, 1]], .15);
  for (const [x, z, a, L, W] of [[2755, -8165, 1.31, 44, 11], [2765, -8140, 1.31, 30, 9]]) if (open(x, z, 6, 1)) coolers(x, z, a, L, W, 7);
  // Containers wait for their granulate along the south road.
  const CAN = [0x2f6f8c, 0xa5482f, 0x3f7a55, 0xd0c9b8, 0xc78a2e, 0x7b3f52];
  for (const [x0, z0, n, m] of [[2465, -7800, 13, 2], [2560, -7838, 9, 3], [2885, -8060, 14, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = i * 6.6, t = j * 2.7, x = x0 + s * cos(T2) - t * sin(T2), z = z0 + s * sin(T2) + t * cos(T2), k = 1 + floor(luck(x, z) * 3); if (!open(x, z, 2.6, .8)) continue; for (let l = 0; l < k; l++) block(x, base(x, z) + l * 2.6, z, 6.06, 2.55, 2.44, CAN[floor(luck(x + l, z) * 6)], T2); solidBox(x, z, 6.1, 2.44, T2, 'building').rise = k * 2.6 }
}

// ------------------------------------------------------------ the shipyard
{
  yard(ASTILLERO, '#8f897e');
  plot(ASTILLERO, [[5537, -4934, 15, { wall: 0xcfc6b6, roof: 0x9c746b, bay: 20, rise: 3, vent: 2 }], [5423, -4917, 9, { wall: 0xcfc6b6, roof: 0x9c746b }]], {}, 120);
  const a = -.077, at = (s, t) => [5440 + cos(a) * s - sin(a) * t, -4792 + sin(a) * s + cos(a) * t], y = .75;
  // The graving dock lies in the ground of the map, which is low there: walls
  // stand over it instead, with the bottom stained by rust.
  yard(rect(...at(0, 0), a, 384, 46), '#6d5a4e', 1.7);
  for (let i = 0; i < 26; i++) yard(rect(...at(-180 + 360 * luck(i, 4), -20 + 40 * luck(4, i)), a + (luck(i, 9) - .5), 8 + 22 * luck(i, 2), 2 + 6 * luck(2, i)), ['#8a5a41', '#4f463f', '#7d6a58'][i % 3], 1.8);
  for (const t of [-24.5, 24.5]) for (let k = 0; k < 3; k++) { const q = at(0, t + Math.sign(t) * k * 1.4); block(q[0], y - 1.5, q[1], 386, 3.6 + k * 2, 1.5, [0x9a9488, 0x8d877c, 0xa9a397][k], a) } for (const t of [-24.5, 24.5]) solidBox(...at(0, t + Math.sign(t) * 1.4), 386, 4.2, a, 'building').rise = 6;
  { const q = at(-191, 0); block(q[0], -3, q[1], 9, 9.6, 48, 0x8c3f36, a); solidBox(q[0], q[1], 9, 48, a, 'building').rise = 6 }
  for (let s = 30; s < 176; s += 6) { const q = at(s, 0); block(q[0], y, q[1], 1.6, 1.6, 4, 0x6b5138, a) }
  const s = at(116, 0); ship(s[0], s[1], a, 118, 20, y + 1.5, 15, { hull: 0x2f6a52, boot: 0x9c3b2f, deck: 0x4c7a63, gear: 0, wet: .5 });
  for (let i = -5; i < 6; i++) for (const e of [-1, 1]) { const p = at(116 + i * 10, e * 23), q = at(116 + i * 10, e * 10); pipe([p[0], y + 4.6, p[1]], [q[0], y + 9, q[1]], .28, 0x7b5a3a) }
  jetty(5088, -4929, 5326, -4951, 11, 2.6); jetty(5108, -4664, 5262, -4678, 17, 2.6);
  ship(5211, -4964, a + PI, 160, 24, -.6, 9, { hull: 0xa23a2e, boot: 0x6d2a24, deck: 0x9b4a3c, dish: 0, wet: .22 }); ship(5230, -4650, a, 178, 27, -.6, 12, { hull: 0xb04a37, boot: 0x3b2f2c, deck: 0x9b4a3c, gear: 4, dish: 0, wet: .2 }); ship(5500, -4681, a + PI, 176, 27, -.6, 14, { hull: 0x8f9896, boot: 0x7d3027, deck: 0x9aa39f, gear: 4, dish: 0, wet: .25 });
  // The floating dock: a rusty pontoon between two high side walls.
  { const c = [5511, -4520], u = cos(a), v = sin(a), P = (s, t) => [c[0] + u * s - v * t, c[1] + v * s + u * t], B = (s, t, k, l, h, w, q, f = 0) => { const e = P(s, t); block(e[0], k, e[1], l, h, w, q, a, f) };
    B(0, 0, -1, 226, 3.4, 48, 0x9a6242); for (const t of [-21.5, 21.5]) { B(0, t, 2.4, 206, 13, 5, 0x5d6468); B(0, t, 15.4, 206, .5, 6, 0x8d918e); for (let s = -96; s < 100; s += 16) { B(s, t - Math.sign(t) * 2.6, 6, 9, 3, .3, 0x2f3639); lampAt(P(s, t)[0], 17, P(s, t)[1]) } B(-60, t, 15.9, 12, 5, 4, CREAM); B(70, t, 15.9, 8, 4, 4, CREAM) } for (let s = -90; s < 95; s += 7) B(s, 0, 2.4, 1.6, 1.3, 4, 0x5d4632); localObstacle(rect(...c, a, 226, 48), 'building', 15).rise = 15 }
  for (const [x, z, h, q, c] of [[5395, -4842, 48, .4], [5520, -4752, 52, 2.6], [5335, -4752, 42, -.6, 0xd0a02c], [5470, -4852, 38, 1.9, 0xd0a02c], [5560, -4470, 44, -2.2]]) towerCrane(x, z, h, q, c);
  for (let i = 0; i < 70; i++) { const x = 5290 + 330 * luck(i, 3), z = (i % 2 ? -4900 : -4745) + 40 * luck(3, i); if (!open(x, z, 4, 1)) continue; const k = luck(x, z), g = base(x, z); if (k < .5) { for (let l = 0; l < 2 + floor(k * 6); l++) block(x, g + l * .35, z, 7 + 4 * k, .28, 2.6, [0x8a5a41, 0x6d6a66, 0x9b7a5e][floor(k * 6)], a + k) } else if (k < .8) block(x, g, z, 6.1, 2.6, 2.44, [0x2f6f8c, 0xa5482f, 0xd0c9b8][floor(k * 10) % 3], a); else heap(x, z, 4, 1.8, 0x7a5240); solidCircle(x, z, 2.2, 'wall') }
  letters('ASTILLERO', ...((q) => [q[0], base(5537, -4934) + 9, q[1]])([5537 - sin(-.13) * 21.6, -4934 + cos(-.13) * 21.6]), -sin(-.13), cos(-.13), 44, 4.6, '#2d3f4c')
}
settle();

export { ACERINOX, ASTILLERO, TERMICA };
