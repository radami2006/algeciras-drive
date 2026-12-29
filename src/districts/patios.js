import { PI, atan2, buildings, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, insideRing, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { hub } from '../core/hub.js';
import { add, box, quad } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { shrub } from '../scene/vegetation.js';
import { luck, open, paint, pathOf, roadGap, site } from './campo.js';

// Yards that were bare ground: the plots of the Cortijo Real estate, paved and
// full of trailers, and the roofless rows of a derelict yard at
// (-538, 1273). Outlines and rows were placed by eye over the PNOA
// orthophoto (https://www.ign.es/wms-inspire/pnoa-ma); walls, heights, colours and
// what each trailer looks like are approximate.

// ------------------------------------------------------------- Cortijo Real
const CONCRETE = '#a3a19b', ASPHALT = '#82817d', EARTH = '#a8946f', OIL = '#6f6d69';
const PLOTS = [
  [ASPHALT, [-2700, 1790, -2662, 1765, -2618, 1742, -2597, 1778, -2582, 1812, -2628, 1838, -2645, 1815, -2676, 1830]], // haulier
  [CONCRETE, [-2760, 1690, -2700, 1668, -2660, 1688, -2640, 1712, -2618, 1742, -2705, 1786, -2742, 1715]],
  [EARTH, [-2612, 1836, -2582, 1818, -2566, 1854, -2600, 1866]],
  [CONCRETE, [-2676, 1832, -2628, 1838, -2612, 1836, -2600, 1866, -2566, 1854, -2546, 1884, -2502, 1972, -2494, 2006, -2546, 2030, -2562, 2016, -2608, 1984, -2640, 1900]],
  [CONCRETE, [-2742, 1960, -2664, 1918, -2640, 1966, -2648, 1984, -2714, 2020, -2730, 1996]],
  [CONCRETE, [-2558, 2032, -2494, 2000, -2470, 2052, -2510, 2066, -2536, 2078]],
  [CONCRETE, [-2700, 2040, -2628, 2006, -2608, 2042, -2596, 2092, -2640, 2140, -2660, 2150, -2705, 2070]],
  [ASPHALT, [-2752, 2090, -2690, 2066, -2660, 2150, -2720, 2180, -2752, 2140]],
  [CONCRETE, [-2670, 2150, -2560, 2098, -2526, 2170, -2508, 2235, -2500, 2280, -2560, 2300, -2652, 2262, -2684, 2242, -2700, 2212]],
  [OIL, [-2686, 2240, -2640, 2218, -2596, 2262, -2562, 2246, -2560, 2300, -2590, 2288, -2640, 2268]],
  [OIL, [-2520, 2126, -2452, 2090, -2428, 2118, -2500, 2164]],
  [CONCRETE, [-2508, 2170, -2428, 2126, -2392, 2212, -2458, 2258, -2474, 2238]]
];
paint([-2764, 1664, -2388, 2304], 5, c => {
  c.lineJoin = 'round';
  for (const [k, p] of PLOTS) { const q = pathOf(p); c.fillStyle = k; c.fill(q); c.strokeStyle = '#77746c66'; c.lineWidth = .5; c.stroke(q) }
  for (let i = 0; i < 260; i++) {
    const [, p] = PLOTS[i % PLOTS.length], a = Math.floor(luck(i, 5) * p.length / 2) * 2, b = Math.floor(luck(5, i) * p.length / 2) * 2, t = luck(i, i);
    c.fillStyle = ['#6a676240', '#b9b6ad3c', '#5d5a5530'][i % 3]; c.beginPath();
    c.ellipse(p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t, 1 + 4 * luck(i, 2), 1 + 2 * luck(2, i), i, 0, 2 * PI); c.fill()
  }
});

// A trailer without its tractor: the box on legs and three axles.
const PAINTS = [0x9b4a40, 0xc8a24a, 0xd9d8d0, 0x4c7193, 0x8f3f3a, 0xe4e2da, 0x6f8f7c, 0xb9b7ae];
let trailers = 0;
function trailer(x, z, a, k = trailers) {
  if (!open(x, z, 1.4, 1.5) || [-5, 5].some(s => { const u = x + cos(a) * s, v = z + sin(a) * s; return roadGap(u, v) < 2 || insideBuilding(u, v, elevation(u, v) + .5) })) return;
  trailers++; solidBox(x, z, 12.6, 2.5, a, 'vehicle');
  add(x, z, detail => localFrame(x, z, a, () => {
    const c = PAINTS[k % PAINTS.length];
    box(0, 1.25, 0, 12.4, 2.6, 2.46, c); box(0, 1.05, 0, 12.5, .2, 2.2, 0x2f3436);
    if (!detail) return;
    for (const s of [-4.9, -3.6, -2.3]) for (const q of [-1, 1]) box(s, 0, q * 1.02, .96, .96, .36, 0x1f2223);
    for (const q of [-.8, .8]) box(4, 0, q, .14, 1.1, .14, 0x8b9092);
    for (const s of low ? [] : [-4, -2, 0, 2, 4]) for (const q of [-1.25, 1.25]) box(s, 1.3, q, .08, 2.5, .04, 0xc9c8c1)
  }))
}
// x, z of the first, step to the next, how many, heading.
const ACROSS = -.5, UP = 1.07;
for (const [x, z, u, v, n, a] of [
  [-2694, 1792, 3.6, -1.9, 7, UP], [-2654, 1772, 3.6, -1.9, 6, UP], [-2614, 1762, 1.7, 3.3, 14, ACROSS], [-2704, 1690, 0, 0, 0, 0],
  [-2634, 1722, 1.5, 3.4, 4, ACROSS], [-2630, 1836, 3.8, -1.7, 5, UP], [-2510, 2012, 1.6, 3.6, 5, ACROSS], [-2706, 2114, 1.6, 3.6, 7, ACROSS], [-2744, 2154, 1.6, 3.4, 4, ACROSS]
]) for (let i = 0; i < n; i++) trailer(x + u * i, z + v * i, a);
hub.patioTrailers = trailers;

// ----------------------------------------------------- Las Palomas, Alamillos
// Open bays where ten car shades used to stand, and the little square inside
// the gallery of Los Alamillos.
const BAYS = [[-1949.5, -1504.8, -1958, -1501.4, -1934.8, -1445.9, -1926.3, -1449.4], [-1963.7, -1499.1, -1972.2, -1495.7, -1949, -1440.1, -1940.5, -1443.6], [-1962.8, -1434.4, -1954.3, -1437.9, -1977.5, -1493.6, -1986.1, -1490.2], [-1991.5, -1488, -1997.7, -1485.5, -1998.2, -1484.3, -1985.9, -1453.3, -1982.6, -1448.6, -1976, -1429, -1968.2, -1432.2], [-1921.1, -1436.8, -1929.6, -1433.3, -1904.7, -1374.2, -1896.5, -1378.5], [-1918.6, -1368.4, -1910, -1372.1, -1934.9, -1431, -1943.5, -1427.5], [-1924.9, -1366, -1949.1, -1425.2, -1957.2, -1421.8, -1933, -1362.7], [-1970.8, -1416.1, -1947, -1357.5, -1938.7, -1360.4, -1962.6, -1419.5], [-1983.9, -1369.5, -1979, -1371.2, -1977, -1366.2, -1972.7, -1368, -1989.1, -1408.5, -1998.1, -1404.8], [-1964.1, -1360.7, -1959.4, -1362.7, -1957.8, -1358.7, -1953.1, -1360.2, -1975, -1414.4, -1984.2, -1410.6]];
paint([-2004, -1524, -1890, -1350], 6, c => {
  c.lineJoin = 'round';
  for (const p of BAYS) {
    const q = pathOf(p); c.fillStyle = c.strokeStyle = '#7d7c78'; c.lineWidth = 5; c.fill(q); c.stroke(q); if (p.length > 8) continue;
    const e = [0, 1, 2, 3].map(i => [p[i * 2], p[i * 2 + 1]]), k = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]) > hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]) ? 0 : 1;
    const [a, b, d, f] = [e[k], e[k + 1], e[(k + 2) % 4], e[(k + 3) % 4]], n = Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 2.5), at = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
    c.strokeStyle = '#d9d8d0'; c.lineWidth = .12; c.beginPath(); for (let i = 0; i <= n; i++) { c.moveTo(...at(a, b, i / n)); c.lineTo(...at(f, d, i / n)) } c.moveTo(...at(a, f, .5)); c.lineTo(...at(b, d, .5)); c.stroke()
  }
});
paint([-922, -2800, -880, -2760], 6, c => {
  for (const [k, p] of [['#a8705c', [-920, -2797, -882, -2792, -886, -2764, -920, -2762]], ['#cbbb9c', [-910, -2789, -889, -2786, -892, -2769, -908, -2768]]]) { c.fillStyle = k; c.fill(pathOf(p)) }
  c.fillStyle = '#6f7d4e'; c.beginPath(); c.arc(-900, -2778, 1.6, 0, 7); c.fill()
});

// ------------------------------------------------------------- solar roofs
// Sheds covered with panels on the orthophoto: a point on the roof and the part
// of its length that they take.
for (const [x, z, from, to] of [[-40, -1470, .28, .98], [-2595, 2188, .04, .98], [-2580, 2228, .04, .86], [-2478, 2122, .04, .96], [-20, -1292, .03, .97], [-20, -1280, .03, .97]]) {
  const b = buildings.find(([, p]) => insideRing(x, z, p)); if (!b) continue;
  const [h, p] = b; let best = 0, a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, d = hypot(p[j] - p[i], p[j + 1] - p[i + 1]); if (d > best) { best = d; a = atan2(p[j + 1] - p[i + 1], p[j] - p[i]) } }
  const u = cos(a), v = sin(a), S = [], Q = []; for (let i = 0; i < p.length; i += 2) { S.push(p[i] * u + p[i + 1] * v); Q.push(p[i + 1] * u - p[i] * v) }
  const flip = v < 0, s0 = min(...S), L = max(...S) - s0, q0 = min(...Q), W = max(...Q) - q0, y = elevation(p[0], p[1]) + h, step = 2.3;
  for (let s = L * from + 1; s + 1.8 < L * to; s += step) for (const [t, T] of [[.05, .47], [.53, .95]]) {
    const at = (m, n, r = 0) => { const e = s0 + (flip ? L - m : m), f = q0 + W * n; return [e * u - f * v, y + r, e * v + f * u] }, c = [at(s, t, .22), at(s + 1.8, t, .4), at(s + 1.8, T, .4), at(s, T, .22)];
    if (c.every(k => insideRing(k[0], k[2], p))) site(c[0][0], c[0][2], () => { quad(...c, 0x39465a, 1); quad(c[3], c[2], c[1], c[0], 0x39465a, 1) })
  }
}

// ------------------------------------------------------------- derelict rows
// Five double rows of roofless rooms, their cross walls half fallen.
{
  const A = atan2(-23.4, 34.1), L = 41.3, u = [cos(A), sin(A)], n = [-sin(A), cos(A)], O = [-562.8, 1272.6];
  const ring = [-566.5, 1267.5, -531, 1243, -505, 1281, -541, 1305];
  paint([-568, 1242, -504, 1306], 7, c => {
    const q = pathOf(ring); c.fillStyle = '#9d8a6b'; c.fill(q); c.save(); c.clip(q);
    for (let i = 0; i < 90; i++) { c.fillStyle = ['#7d6d5455', '#b7a68666', '#77805a55'][i % 3]; c.beginPath(); c.ellipse(-566 + 62 * luck(i, 1), 1243 + 62 * luck(1, i), 1 + 2.4 * luck(i, 4), .8 + luck(4, i), i, 0, 2 * PI); c.fill() }
    c.restore()
  });
  const WALL = [0xb7a78c, 0xa8977d, 0xc4b69c, 0x9c8b74];
  const wall = (s, t, l, along, h, k) => {
    const x = O[0] + u[0] * s + n[0] * t, z = O[1] + u[1] * s + n[1] * t, a = along ? A : A + PI / 2;
    if (roadGap(x, z) < 1.2) return;
    solidBox(x, z, l, .3, a, 'wall').height = h;
    add(x, z, () => box(x, -.3, z, l, h + .3, .3, WALL[k % 4], a))
  };
  for (let row = 0; row < 6; row++) {
    const t = row * 7.62 - 4.5;
    for (let i = 0; i < 9; i++) {
      const s = (i + .5) * L / 9, r = luck(row * 7 + 1, i), l = L / 9;
      wall(s, t, r < .2 ? l * .5 : l, true, .8 + 1.9 * r, i + row);        // the back wall, uneven
      if (luck(i, row + 3) > .3) wall(s - l * .28, t + 4.2, l * .42, true, .5 + 1.5 * luck(i, row), i + 1); // the front, all doorways
      if (i && luck(row, i + 9) > .25) wall(i * l, t + 2.1, 4, false, .6 + 1.6 * luck(row + 2, i), i + 2)
    }
  }
  for (let i = 0; i < 26; i++) {
    const s = L * luck(i, 21), t = -4 + 42 * luck(21, i), x = O[0] + u[0] * s + n[0] * t, z = O[1] + u[1] * s + n[1] * t;
    if (open(x, z, .5, 1)) add(x, z, detail => { if (detail || i % 2) shrub(x, 0, z, .6 + .6 * luck(i, 8), .7 + .7 * luck(8, i)) })
  }
}
