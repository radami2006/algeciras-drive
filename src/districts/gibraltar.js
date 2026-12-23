import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { floorObstacle, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low, lite } from '../core/graphics.js';
import { hub } from '../core/hub.js';
import { PARADES } from '../scene/precincts.js';
import { armour } from '../scene/seawall.js';
import { beam, block, face, tube } from '../scene/monument.js';
import { arch, bench, built, clearOf, edgesOf, flag, frame, group, lantern, paint, pane, prism, quays, rampart, replace, ringOf, spot } from '../scene/fixtures.js';
import { patera, pontoon } from '../scene/moorings.js';
import { placards } from '../scene/placards.js';

// Gibraltar: the walled town, the marinas, the airfield, the fortress, the
// cable car, Catalan Bay and Europa Point. Positions and outlines come from
// OpenStreetMap (December 2026). Forms after:
//   gibraltarheritagetrust.org.gi (Old Town, walls and bastions),
//   visitgibraltar.gi (history walk, cable car, Europa Point),
//   en.wikipedia.org (Main Street; Moorish Castle; Ibrahim-al-Ibrahim Mosque,
//   minaret of 71 m; Europa Point Lighthouse, 49 m above the sea).
// Sizes not given there are estimates. Shops, boats and the yacht hotel carry
// invented names; streets and public buildings keep their own.
const RED = 0xc0151c, IRON = 0x1d2325, LIME = 0xcbbd9f;
const signs = placards();
const plate = name => signs.board(name, { back: '#f4f2ea', ink: '#14181b' });

// ---- ground ----
const loop = (...p) => p;
paint([6880, -2700, 9160, 0], [
  // Airfield: mown grass between the strips, concrete stands, taxiways.
  ['#828b5c', loop(9021, -2259, 9088, -2314, 9096, -2465, 9104, -2536, 8942, -2599, 8834, -2601, 8700, -2647, 8568, -2642, 8506, -2612, 8481, -2594, 8356, -2589, 8309, -2556, 8245, -2551, 8210, -2478, 8022, -2469, 7821, -2412, 7660, -2414, 7440, -2410, 7219, -2392, 7209, -2248, 7514, -2251, 7691, -2257, 8145, -2275, 8166, -2223, 8210, -2212, 8194, -2150, 8211, -2118, 8378, -2050, 8443, -2144, 8502, -2152, 8515, -2251, 8609, -2264, 8705, -2244)],
  ['#a7a69f', loop(8541, -2584, 8546, -2485, 8336, -2475, 8331, -2570)],
  ['#a7a69f', loop(8284, -2266, 8283, -2217, 8269, -2173, 8352, -2134, 8382, -2180, 8418, -2156, 8440, -2206, 8436, -2272, 8385, -2254, 8312, -2267)],
  ['#a7a69f', loop(8625, -2634, 8718, -2605, 8693, -2524, 8722, -2494, 8567, -2491, 8584, -2521)],
  ...[[8294, -2316, 8295, -2262], [8428, -2318, 8430, -2268], [8666, -2608, 8631, -2503, 8598, -2479], [8790, -2470, 8771, -2487, 8370, -2479], [8339, -2359, 8313, -2346, 8294, -2316, 8274, -2344, 8236, -2355], [8476, -2365, 8444, -2349, 8428, -2318, 8412, -2346, 8379, -2361], [8794, -2403, 8790, -2470], [8417, -2369, 8393, -2392, 8386, -2436, 8398, -2460, 8422, -2472]].map(line => ['#5e5f60', { line, w: 17 }]),
  ['#5a5b5c', { line: [7235, -2312, 7367, -2317, 8896, -2384, 8993, -2388], w: 46 }],
  ...[[8294, -2316, 8295, -2262], [8428, -2318, 8430, -2268], [8790, -2470, 8771, -2487, 8370, -2479], [8417, -2369, 8393, -2392, 8386, -2436, 8398, -2460, 8422, -2472]].map(line => ['#d9b23c', { line, w: .35 }, true]),
  ...[[8351, -2566, 8353, -2500], [8392, -2568, 8396, -2480], [8433, -2570, 8437, -2480], [8473, -2572, 8477, -2482], [8520, -2574, 8523, -2484]].map(line => ['#d9b23c', { line, w: .3 }, true]),
  // Forecourt of the terminal and the way in from the border.
  ['#a9a295', loop(8262, -2705, 8357, -2705, 8364, -2618, 8325, -2596, 8300, -2602, 8262, -2640)],
  // Town: everything between the walls is paved.
  ['#a59c8c', loop(7690, -1700, 7776, -1745, 7850, -1765, 7976, -1684, 7978, -1590, 7945, -1430, 7930, -1200, 7905, -1000, 7880, -760, 7860, -548, 7757, -575, 7704, -690, 7664, -815, 7665, -1010, 7662, -1200, 7668, -1310, 7700, -1480)],
  ['#a59c8c', loop(7560, -1880, 7700, -1850, 7860, -1880, 7850, -2060, 7690, -2062, 7560, -2060)],
  ['#b9ab93', loop(7812, -1688, 7836, -1700, 7916, -1640, 7893, -1588, 7826, -1610)],
  ...Array.from({ length: 6 }, (_, i) => ['#8f7f72', { line: [7822 + i * 14, -1607 - i * 5.4, 7842 + i * 13, -1688 + i * 8.6], w: .6 }, true]),
  ['#b3a58e', loop(7705, -1220, 7752, -1220, 7752, -1180, 7705, -1180)],
  // Red and grey setts of the high street, with a drain down the middle.
  ...['main', 'south', 'irish'].flatMap(k => { const [w, ...line] = PARADES[k]; return [['#a58f80', { line, w: w * 2 }], ['#9b8e7c', { line, w: w * 1.1 }, true], ['#7f7263', { line, w: .35 }, true]] }),
  // Promenade of Catalan Bay.
  ['#b5a995', { line: [8893, -1115, 8903, -1060, 8908, -1000, 8900, -940, 8897, -900], w: 5 }]
]);

// ---- the high street and the squares ----
const furniture = [];
const along = (line, step, offset, draw) => {
  let carry = step / 2, n = 0;
  for (let i = 2; i < line.length; i += 2) {
    const x = line[i - 2], z = line[i - 1], d = hypot(line[i] - x, line[i + 1] - z), u = (line[i] - x) / d, v = (line[i + 1] - z) / d;
    for (; carry < d; carry += step) { const s = n++ % 2 ? 1 : -1; draw(x + u * carry - v * offset * s, z + v * carry + u * offset * s, atan2(v, u), s, n, x + u * carry, z + v * carry) }
    carry -= d
  }
};
// Red telephone box, type K6 of 1935, and the pillar box of the Royal Mail.
function phoneBox(x, z, a = 0) {
  const f = frame(x, z, a, elevation(x, z) - .1);
  f.box(0, 0, 0, .98, .35, .98, RED);
  for (const [u, v] of [[-.41, -.41], [.41, -.41], [-.41, .41], [.41, .41]]) f.box(u, v, .3, .13, 2.1, .13, RED);
  f.box(0, 0, .3, .8, 1.75, .8, 0x8fa9b0);
  for (let i = 0; i < 4; i++) { const q = i * PI / 2, u = cos(q) * .405, v = sin(q) * .405; for (const s of [-.2, .2]) f.box(u - sin(q) * s, v + cos(q) * s, .3, .04, 1.75, .04, RED, 0, q); for (let k = 1; k < 8; k++) f.box(u, v, .3 + k * .22, .035, .03, .72, RED, 0, q); f.box(cos(q) * .45, sin(q) * .45, 2.1, .06, .16, .66, 0xf4f3ee, 1, q) }
  f.box(0, 0, 2.05, .9, .35, .9, RED); f.box(0, 0, 2.4, .78, .12, .78, RED); f.box(0, 0, 2.52, .5, .08, .5, RED);
  solidBox(x, z, 1, 1, a)
}
function pillarBox(x, z, a = 0) {
  const f = frame(x, z, a, elevation(x, z) - .05);
  f.tube(0, 0, 0, .27, .27, .18, 0x17191b, 10); f.tube(0, 0, .18, .23, .23, 1.15, RED, 10); f.tube(0, 0, 1.33, .29, .27, .14, RED, 10); f.tube(0, 0, 1.47, .25, .04, .08, RED, 10);
  f.box(0, .235, 1.15, .24, .05, .02, 0x17191b); f.box(0, .24, .75, .17, .22, .02, 0xf4f3ee);
  solidCircle(x, z, .3, 'post')
}
const namePost = (row, x, z, a, w = 1.9) => {
  const y = elevation(x, z);
  for (const s of [-1, 1]) block(x + cos(a) * s * w * .42, y - .2, z + sin(a) * s * w * .42, .07, 1.35, .07, IRON, a);
  signs.hang(row, x, y + .72, z, w, w / 8 + .06, a, true)
};
group(420, () => {
  for (const name of ['main', 'south', 'irish']) {
    const [w, ...line] = PARADES[name];
    along(line, 19, w - .75, (x, z, a, s, n, cx, cz) => {
      if (!clearOf(x, z, .5) || built(x, z, .3)) return;
      if (n % 3 === 1) { lantern(x, z, 3.5); solidCircle(x, z, .14, 'post') }
      else if (n % 3 === 2) { bench(x, z, a + (s > 0 ? PI : 0)); solidBox(x, z, 1.9, .55, a) }
      else { const y = elevation(x, z); tube(x, y - .1, z, .42, .55, .62, IRON, 8, 0x4a3524); for (let i = 0; i < 7; i++) tube(x + .3 * cos(i * 2.4), y + .5, z + .3 * sin(i * 2.4), .17, .05, .28 + .1 * (i % 3), [0x3f7a3a, 0xc83a5a, 0x3f7a3a, 0xf0c24a][i % 4], 5); solidCircle(x, z, .5, 'post') }
    });
    // Bunting from wall to wall, in the colours of the two flags.
    along(line, 31, 0, (x, z, a) => {
      if (!clearOf(x, z, 1)) return;
      const y = elevation(x, z) + 6.6, W = w + 1.2, p = t => [x - sin(a) * t * W, y - .8 * (1 - t * t), z + cos(a) * t * W];
      for (let i = 0; i < 10; i++) {
        const A = p(-1 + i * .2), B = p(-.8 + i * .2), M = [(A[0] + B[0]) / 2, min(A[1], B[1]) - .42, (A[2] + B[2]) / 2];
        beam(A, B, .02, 0xd8d8d2); face([A, B, M], [0xc8202c, 0xf4f3ee, 0x1f3a78][i % 3])
      }
    })
  }
  // Boxes by the post office, in both squares, by the cathedral and south.
  for (const [x, z, a, n] of [[7797, -1262, 1.4, 1], [7826, -1625, .6, 2], [7893, -1624, 2.4, 2], [7716, -1214, 0, 1], [7768, -1112, 1.5, 1], [7823, -800, 1.6, 1], [7828, -610, 1.3, 1], [8904, -1045, 1.5, 1], [8532, 2130, .3, 2], [7762, -1505, .4, 1], [7905, -355, 0, 1]]) {
    const at = spot(x, z, 1.3, 14);
    if (!at) continue;
    for (let i = 0; i < n; i++) phoneBox(at[0] + cos(a) * i * 1.25, at[1] + sin(a) * i * 1.25, a);
    pillarBox(at[0] - cos(a) * 1.3, at[1] - sin(a) * 1.3, a)
  }
  // Street names on low posts, as the Government puts them up.
  for (const [name, x, z, a] of [['CASEMATES SQUARE', 7842, -1618, .3], ['MAIN STREET', 7824, -1588, 1.4], ['MAIN STREET', 7782, -1236, 1.4], ['IRISH TOWN', 7751, -1514, 1.2], ['JOHN MACKINTOSH SQUARE', 7742, -1212, 0], ['CATHEDRAL SQUARE', 7756, -925, 1.4], ['CONVENT PLACE', 7812, -800, 1.4], ['SOUTHPORT GATES', 7846, -556, .2], ['OCEAN VILLAGE PROMENADE', 7702, -1945, .4], ['CATALAN BAY', 8892, -1080, 1.4], ['EUROPA POINT', 8520, 2110, .2], ['QUEENSWAY', 7640, -700, 1.2], ['LANDPORT TUNNEL', 7944, -1668, -.6]]) {
    const at = spot(x, z, .9, 12);
    if (at) namePost(plate(name), ...at, a, name.length > 16 ? 2.8 : 1.9)
  }
  // Tables of the cafés in Casemates Square.
  for (let i = 0; i < 26; i++) {
    const t = i % 13, row = floor(i / 13), x = 7836 + t * 5.2 + row * 2, z = -1684 + t * 4 + 5 + row * 4.5;
    if (built(x, z, 1.2) || !clearOf(x, z, 1.5)) continue;
    const y = elevation(x, z), k = [0x1f5d43, 0x8f2430, 0xe9e2d0][floor(t / 5)];
    tube(x, y, z, .04, .04, 2.3, 0xc9c9c4, 5); tube(x, y + 2.1, z, 1.5, .1, .55, k, 8); tube(x, y + .7, z, .42, .42, .05, 0xf1efe6, 8);
    for (let j = 0; j < 3; j++) { const u = x + .75 * cos(j * 2.1 + i), v = z + .75 * sin(j * 2.1 + i); block(u, y, v, .4, .45, .4, 0x7a5a3a, j * 2.1 + i); block(u + .18 * cos(j * 2.1 + i), y + .4, v + .18 * sin(j * 2.1 + i), .06, .45, .4, 0x7a5a3a, j * 2.1 + i) }
  }
  for (const [x, z, h, k] of [[7826, -1672, 11, 'gibraltar'], [7899, -1621, 11, 'union'], [7728, -1190, 9, 'gibraltar'], [7802, -792, 9, 'union'], [7655, -1196, 9, 'union']]) { const at = spot(x, z, .4, 14); if (at) { flag(at[0], at[1], elevation(...at) - .2, h, k); solidCircle(at[0], at[1], .12, 'post') } }
  for (const [x, z, a] of [[7716, -1206, 0], [7726, -1192, PI], [7740, -1206, 0]]) if (!built(x, z, 1)) bench(x, z, a)
});

// ---- walls of the fortress ----
const WORKS = [
  [8084, 1902, 8072, 1932, 8089, 1979, 8088, 1996, 8083, 2000, 8085, 2006, 8086, 2018, 8084, 2019, 8084, 2023, 8088, 2022, 8086, 2046, 8097, 2049, 8097, 2053, 8101, 2057, 8113, 2084, 8130, 2110, 8126, 2118, 8130, 2136, 8151, 2120, 8196, 2145, 8209, 2136, 8284, 2184, 8282, 2198, 8395, 2292, 8476, 2288, 8485, 2306, 8488, 2306],
  [8546, 2196, 8545, 2129, 8558, 2089, 8551, 2084, 8567, 2062, 8583, 2055, 8596, 1999, 8615, 1976, 8618, 1967],
  [7757, -475, 7768, -388, 7812, -361, 7825, -206, 7840, -133, 7814, -124, 7800, -97, 7800, -94, 7804, -88, 7849, -80, 7882, 64, 7896, 67],
  [7847, -1847, 7800, -1782, 7808, -1767, 7782, -1745],
  [7875, -1780, 7854, -1794, 7826, -1753, 7831, -1718],
  [8066, -1564, 8062, -1560, 8064, -1543, 8061, -1542, 8059, -1539, 8063, -1534, 8051, -1527, 8062, -1503],
  [8073, -1499, 8088, -1482, 8115, -1511, 8114, -1516, 8108, -1531],
  [7971, -1648, 7970, -1639, 7973, -1625],
  [8019, -1476, 8018, -1480, 8047, -1487, 8079, -1521, 8080, -1520, 8048, -1485, 8019, -1476],
  [7771, -1738, 7743, -1715, 7730, -1725, 7651, -1691, 7667, -1622],
  [7978, -1586, 7898, -1535, 7935, -1480],
  [7601, 575, 7608, 572, 7658, 624, 7653, 642, 7661, 653, 7677, 652, 7687, 665, 7703, 714, 7694, 729, 7693, 733, 7699, 744, 7703, 747],
  [7834, 824, 7838, 824, 7863, 844, 7877, 843, 7901, 932, 7885, 961, 7890, 1027, 7882, 1045],
  [7783, -536, 7939, -552, 7939, -554, 7984, -560, 8059, -567, 8059, -542, 8078, -520, 8082, -501],
  [8118, -551, 8103, -548, 8106, -541, 8112, -536, 8112, -527, 8104, -495, 8128, -499],
  [7849, -80, 7882, 64, 7896, 67, 7905, 163, 7893, 170, 7892, 194, 7912, 202, 7911, 323, 7885, 340, 7850, 440, 7769, 518, 7757, 535, 7752, 554, 7753, 564, 7762, 584, 7764, 654, 7725, 657, 7714, 652],
  [8054, -1680, 8036, -1684, 8025, -1670, 8002, -1681, 7988, -1670, 7871, -1759, 7883, -1775],
  [7675, -1547, 7665, -1544, 7641, -1480, 7671, -1470],
  [7831, -1718, 7812, -1692, 7813, -1691, 7790, -1663, 7784, -1658, 7780, -1659, 7778, -1674, 7746, -1696, 7686, -1672, 7701, -1619, 7725, -1609, 7722, -1544, 7696, -1538, 7676, -1488, 7696, -1480, 7694, -1470],
  [7702, -1479, 7666, -1308, 7656, -1309, 7651, -1292, 7651, -1271, 7660, -1271, 7659, -1213, 7663, -1213],
  [7663, -1183, 7659, -1183, 7657, -1115, 7634, -1114, 7630, -1122, 7616, -1116, 7595, -1078, 7605, -1042, 7609, -1038, 7614, -1035, 7626, -1033, 7628, -1039, 7650, -1040, 7665, -852, 7641, -839, 7659, -803, 7674, -808, 7704, -715, 7690, -707, 7696, -668, 7723, -674, 7758, -580, 7742, -568, 7757, -475],
  [8226, -233, 8274, -239, 8275, -229, 8343, -236, 8344, -225, 8409, -231, 8410, -218, 8476, -224, 8476, -216],
  [8115, -1553, 8132, -1562, 8142, -1560, 8148, -1546],
  [7802, -489, 7835, -508, 7834, -531, 7831, -531, 7830, -542],
  [7942, -520, 7975, -511, 8018, -530, 8018, -563],
  [7959, -1433, 7983, -1443, 7978, -1449, 8005, -1461],
  [7956, -1427, 7972, -1413, 7978, -1406, 7980, -1401],
  [7970, -1670, 7968, -1674, 7926, -1645],
  [8357, 2260, 8373, 2256, 8387, 2272, 8396, 2271, 8398, 2284, 8414, 2291],
  [8492, 2302, 8501, 2294, 8505, 2285],
  [8453, 1243, 8454, 1240, 8451, 1243, 8437, 1247, 8434, 1252, 8450, 1259, 8456, 1254, 8468, 1264, 8478, 1273, 8475, 1280, 8488, 1295, 8514, 1296, 8520, 1285, 8614, 1297, 8617, 1310, 8656, 1320, 8655, 1305, 8650, 1288, 8655, 1286, 8654, 1284, 8649, 1280, 8644, 1281, 8628, 1253, 8627, 1232, 8636, 1226],
  [7734, -668, 7735, -668, 7764, -586],
  [7735, -680, 7733, -690, 7708, -686, 7705, -700, 7708, -700, 7707, -703, 7719, -707, 7681, -826, 7669, -822, 7663, -835, 7683, -845],
  [8084, -1559, 8075, -1552, 8072, -1541, 8082, -1520],
  [8099, -1550, 8098, -1553, 8090, -1549, 8084, -1559],
  [8019, -1475, 8046, -1483],
  [8084, -1559, 8074, -1572, 8066, -1567, 8051, -1590, 8043, -1584, 8027, -1608, 8021, -1604, 8017, -1610, 8007, -1603]
];
for (const line of WORKS) {
  const [x, z] = line, castle = x > 8000 && x < 8160 && z > -1620 && z < -1470, upper = elevation(x, z) > 60;
  rampart(line, castle ? 7 : upper ? 3.2 : 4.6, { merlons: castle || z < -400, thick: castle ? 1.8 : 1.4 })
}
// Guns on the lower line and at Europa Point; the 100-ton gun of 1870 and
// the 9.2-inch gun of O'Hara's Battery, seen from outside.
const cannon = (x, z, a, s = 1) => {
  const f = frame(x, z, a);
  for (const v of [-.45, .45]) { f.box(-.2, v * s, 0, 1.7 * s, .55 * s, .16 * s, 0x5a4632); for (const u of [-.8, .5]) f.box(u * s, v * 1.25 * s, 0, .42 * s, .42 * s, .1 * s, IRON) }
  const p = f.at(-1 * s, 0, .75 * s), q = f.at(1.5 * s, 0, 1 * s), w = .36 * s, n = 8;
  for (let i = 0; i < n; i++) { const r = (P, g, j) => [P[0] - sin(a) * cos(j * 2 * PI / n) * g, P[1] + sin(j * 2 * PI / n) * g, P[2] + cos(a) * cos(j * 2 * PI / n) * g]; face([r(p, w * .75, i), r(p, w * .75, i + 1), r(q, w * .45, i + 1), r(q, w * .45, i)], 0x24282a) }
  solidBox(x, z, 2.4 * s, 1.3 * s, a)
};
group(900, () => {
  for (const [x, z, a] of [[7690, -1236, PI], [7674, -1140, PI], [7821, -1676, 2.6], [7845, -575, PI / 2], [7712, -1500, PI], [8508, 2182, 1.9], [8520, 2186, 1.8]]) { const at = spot(x, z, 1.3, 14); if (at) cannon(...at, a) }
  // The 100-ton gun: barrel of 9.9 m on its iron carriage.
  { const at = spot(7734, 812, 5, 26); if (at) { const f = frame(...at, 2.6); f.tube(0, 0, -.5, 7.5, 7.2, 1, 0xb5a585, 18); cannon(...at, 2.6, 3.4) } }
  { const at = spot(8730, 688, 5, 26); if (at) { const f = frame(...at, PI / 2); f.tube(0, 0, -.8, 6.4, 6.2, 1.4, 0xb9b2a2, 18); f.box(-1, 0, .6, 5, 2.8, 4.4, 0x7f8a78); beam(f.at(1, 0, 2.6), f.at(10.5, 0, 4.4), .75, 0x6f7a6a); solidBox(...at, 7, 6, PI / 2) } }
  flag(8111, -1546, elevation(8111, -1546) + 25, 9, 'union');
  // Aerials on the summits.
  for (const [u, v, h] of [[8736, -1536, 44], [8737, -1460, 36], [8724, 664, 40], [8618, 172, 30], [8484, -349, 26]]) {
    tube(u, elevation(u, v) - 1, v, .8, .25, h, 0xc9c9c4, 6);
    block(u, elevation(u, v) + h - 1, v, .7, .7, .7, 0xff3a22, 0, 1)
  }
});

// ---- cable car ----
// Grand Parade, the middle station by the Apes' Den and the top station.
group(9000, () => {
  const stop = [[7917, -317, 11], [8198, -384, 9], [8326, -418, 26], [8429, -444, 18], [8474, -455, 9]], top = stop.map(([u, v, h]) => [u, elevation(u, v) + h, v]);
  for (const i of [2, 3]) { const [u, y, v] = top[i], b = elevation(u, v); for (const s of [-1.3, 1.3]) { beam([u + s * 1.6, b - 2, v - 1.6], [u + s * .3, y, v], .4, 0x8d9492); beam([u + s * 1.6, b - 2, v + 1.6], [u + s * .3, y, v], .4, 0x8d9492) } block(u, y, v, 1, .7, 7.4, 0x8d9492, .24); solidBox(u, v, 4.6, 4.6, 0) }
  for (const i of [0, 1, 4]) { const [u, y, v] = top[i]; block(u, y - 1.2, v, 9, 1, 8, 0xe9e4d5, .24); block(u, y - 4, v, 8.4, 2.8, 7.4, 0x3d4a50, .24) }
  for (let i = 0; i < 4; i++) for (const side of [-2.6, 2.6]) {
    const a = top[i], b = top[i + 1], sag = i ? 5 : 13;
    const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) * .5, a[2] + (b[2] - a[2]) * t + side];
    for (let k = 0; k < 6; k++) beam(p(k / 6), p((k + 1) / 6), .13, 0x3b4040);
    if (i === 0 && side > 0 || i === 1 && side < 0) {
      const [x, y, z] = p(.46), f = frame(x, z, .24, y);
      f.box(0, 0, -3.1, .16, 3.1, .16, 0x3b4040); f.box(0, 0, -5.5, 3.6, 2.5, 2.1, 0xc33f2e); f.box(0, 0, -4.6, 3.66, 1.1, 2.16, 0x22323a); f.box(0, 0, -3.02, 3.7, .14, 2.2, 0xf1efe6)
    }
  }
});

// ---- Europa Point ----
group(12000, () => {
  // Lighthouse of 1841: white shaft with a broad red band.
  replace(8564.1, 2254.4, 18);
  let x = 8564.6, z = 2258.3, y = elevation(x, z) - .5;
  tube(x, y, z, 4.6, 4.4, 2.6, 0xefece2, 16); tube(x, y + 2.6, z, 3.4, 3.1, 4.6, 0xf4f2ea, 16);
  tube(x, y + 7.2, z, 3.1, 2.85, 4.6, 0xb8261f, 16); tube(x, y + 11.8, z, 2.85, 2.6, 4.8, 0xf4f2ea, 16);
  tube(x, y + 16.6, z, 3.4, 3.5, .5, 0xdedbd0, 16);
  for (let i = 0; i < 16; i++) { const p = (j, h) => [x + 3.4 * cos(j * PI / 8), y + h, z + 3.4 * sin(j * PI / 8)]; beam(p(i, 17.1), p(i, 18.1), .07, 0xf4f2ea); beam(p(i, 18.1), p(i + 1, 18.1), .07, 0xf4f2ea) }
  tube(x, y + 17.1, z, 1.7, 1.7, 2.6, 0xfff0b8, 12, 0x39413f, 1); tube(x, y + 19.7, z, 2, .12, 1.5, 0x39413f, 12);
  for (let k = 0; k < 3; k++) for (const q of [.4, 2.5, 4.6]) { const r = 3.35 - k * .22, h = 4.2 + k * 4.2; block(x + r * cos(q), y + h, z + r * sin(q), .12, 1.1, .6, 0x2b3a40, q) }
  // Ibrahim-al-Ibrahim Mosque (1997): white walls with pointed openings,
  // stepped parapet, dome, and the minaret with its green spire.
  const p = replace(8472.4, 1981, 9), q = ringOf(p), Y = elevation(8495, 1998), W = 0xf7f0de;
  prism(q, Y - 3, Y + 8.2, W, 0xd9d5c8);
  prism(q, Y + 7.3, Y + 7.6, 0x8fb39a, null, .12); prism(q, Y + 8.1, Y + 8.5, 0xe0c998, null, .14);
  for (const e of edgesOf(q)) {
    const n = floor(e.d / 3.1);
    for (let i = 0; i < n; i++) {
      const t = e.d * (i + .5) / n;
      arch(e, t, 1.75, Y + .6, Y + 5.6, 0xe0c998, .06); arch(e, t, 1.3, Y + .8, Y + 5.2, 0x2c4a4c, .1);
      pane(e, t - .65, t + .65, Y + 2.7, Y + 2.82, W, .13); pane(e, t - .04, t + .04, Y + .8, Y + 5, W, .13)
    }
    for (let t = .4; t < e.d - .5; t += 1.3) { pane(e, t, t + .7, Y + 8.4, Y + 9.05, W, -.05); pane(e, t + .18, t + .52, Y + 9.05, Y + 9.5, W, -.05) }
  }
  const [dx, dz] = [8497, 1997];
  tube(dx, Y + 8, dz, 7.2, 7.2, 2.2, W, 20);
  for (let i = 0; i < 20; i += 2) block(dx + 7.2 * cos(i * PI / 10), Y + 8.6, dz + 7.2 * sin(i * PI / 10), .12, 1.1, .8, 0x2c4a4c, i * PI / 10);
  for (let k = 0; k < 5; k++) tube(dx, Y + 10.2 + 6.6 * sin(k * PI / 10), dz, 6.9 * cos(k * PI / 10), max(.05, 6.9 * cos((k + 1) * PI / 10)), 6.6 * (sin((k + 1) * PI / 10) - sin(k * PI / 10)), 0xe9e4d6, 20);
  tube(dx, Y + 16.7, dz, .12, .04, 1.8, 0xd9b23c, 6);
  x = 8482; z = 2017.5; y = elevation(x, z) - 1;
  const m = frame(x, z, .13, y), shaft = (h, H, w) => { m.box(0, 0, h, w, H, w, W); for (let i = 0; i < 4; i++) { const g = i * PI / 2; for (let k = 0; k < H / 9 - .4; k++) { const u = cos(g) * w / 2, v = sin(g) * w / 2; m.box(u, v, h + 2.5 + k * 9, .08, 5.6, w * .5, 0xd8c69c, 0, g); m.box(u, v, h + 3 + k * 9, .16, 4.4, w * .24, 0x2c4a4c, 0, g) } } };
  shaft(0, 45, 6.4); m.box(0, 0, 44, 6.5, 1.6, 6.5, 0x5d9478); m.box(0, 0, 45.6, 7.6, .7, 7.6, 0xe0c998);
  for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) m.box(cos(i * PI / 2) * 3.6 - sin(i * PI / 2) * j * 1.4, sin(i * PI / 2) * 3.6 + cos(i * PI / 2) * j * 1.4, 46.3, .8, 1.3, .8, W);
  shaft(46.3, 13, 3.8); m.box(0, 0, 58.6, 4.4, .5, 4.4, 0xe0c998);
  m.tube(0, 0, 59.1, 2.1, 1.9, 1.4, W, 12); m.tube(0, 0, 60.5, 2.2, .1, 7, 0x3f8a68, 12); for (const [t, r] of [[67.4, .45], [68.4, .32], [69.2, .22]]) m.tube(0, 0, t, r, r * .4, .7, 0xd9b23c, 8);
  solidBox(x, z, 6.4, 6.4, .13)
});

// ---- the yacht hotel and the floating pavilions of the marinas ----
const FLOATS = [[7543.3, -2189], [7583.1, -2188.9], [7628, -2134.8], [7628.2, -2162], [7626.3, -2191.2], [7686.7, -2052.3], [7721, -2039.5],
  [7726.8, -1943.4], [7745.2, -1970.3], [7730.4, -1888.8], [7708.7, -1916.3], [7690.3, -1899.3], [7673.4, -1916.8], [7663.8, -1927.8]];
group(9000, () => {
  // Seven decks, 142 m. The real ship is a hotel; this one has another name.
  const hull = ringOf(replace(7685.7, -2078, 21)), step = (k, bow, stern, side) => {
    // Shrink towards the axis of the ship, and draw both ends in.
    const o = [7738, -2054], u = [.964, .266], v = [-.266, .964];
    return hull.map(([x, z]) => { const a = (x - o[0]) * u[0] + (z - o[1]) * u[1], b = (x - o[0]) * v[0] + (z - o[1]) * v[1], A = max(-68 + bow, min(66 - stern, a)), t = b * side; return [o[0] + A * u[0] + t * v[0], o[1] + A * u[1] + t * v[1]] })
  };
  prism(hull, -1.5, 5.4, 0xf4f4f1, 0xc9b48c); prism(hull, .3, .9, 0x24507e, null, .1);
  for (const e of edgesOf(hull)) for (let t = 2; t < e.d - 1; t += 3.4) pane(e, t, t + 1.5, 2.6, 3.7, 0x22323c, .08, .4);
  let y = 5.4;
  for (let k = 0; k < 6; k++) {
    const ring = step(k, 7 + k * 6, 3 + k * 3, .94 - k * .055), h = 2.75;
    prism(ring, y, y + h, 0x2a3a44, null); prism(ring, y, y + .75, 0xf4f4f1, null, .12); prism(ring, y + h - .45, y + h, 0xf4f4f1, 0xd9cba8, .7);
    for (const e of edgesOf(ring)) for (let t = 3; t < e.d; t += 4.2) pane(e, t, t + .5, y + .7, y + h, 0xf4f4f1, .1);
    y += h
  }
  const f = frame(7738, -2054, .27, y);
  f.box(12, 0, 0, 9, 4.4, 5, 0xf4f4f1); f.box(12, 0, 2.4, 9.1, .9, 5.1, 0x24507e); f.box(-8, 0, 0, 1.2, 6, 4, 0xf4f4f1); f.tube(-8, 0, 6, .12, .05, 6, 0xdfe2e0, 6); f.tube(-8, 2, 5.6, .9, .9, 1.1, 0xf4f4f1, 10);
  const name = signs.board('L E V A N T E R', { back: '#f4f4f1', ink: '#1c3f66', edge: null, face: 'italic 700 44px Georgia, serif' });
  for (const side of [1, -1]) { const [x, , z] = frame(7738, -2054, .27, 0).at(12, side * 2.56); signs.hang(name, x, y + 1.1, z, 8, 1, .27 + (side > 0 ? 0 : PI)) }
  // Restaurants afloat on their own decks (form approximate).
  for (const [x, z] of FLOATS) {
    const q = ringOf(replace(x, z, 6)), e = edgesOf(q);
    prism(q, -.8, .9, 0x8a7a62, 0xb39b74, 2.2); prism(q, .9, 5.6, 0xf1ede2, null); prism(q, 5.4, 5.8, 0x2f5f6f, 0xe9e4d6, 1.1);
    for (const s of e) for (let t = 1.2; t + 2.4 < s.d; t += 3.4) { pane(s, t, t + 2.5, 1, 4.6, 0x24363e, .06, .5); pane(s, t + 1.2, t + 1.3, 1, 4.6, 0xf1ede2, .1) }
  }
});

// ---- marinas ----
quays([[7030, -2120, 7900, -250], [7080, -3500, 7830, -2850]]);
armour([6450, -250, 8150, 1900]);
// Pontoons after OpenStreetMap; the boats on them are generic.
const fill = low || lite ? .45 : .82;
const deck = (x, z, X, Z, options = {}) => {
  pontoon(x, z, X, Z, { fill, ...options });
  const d = hypot(X - x, Z - z), u = (X - x) / d * 1.2, v = (Z - z) / d * 1.2;
  floorObstacle([x - v, z + u, X - v, Z + u, X + v, Z - u, x + v, z - u], .56)
};
group(1500, () => {
  // Marina Bay and Ocean Village.
  deck(7420, -2205, 7658, -2208, { size: 11, sides: [1], mix: .4 });
  deck(7707, -2224, 7713, -2085, { size: 11 });
  deck(7762, -2226, 7769, -2071, { size: 11 });
  deck(7811, -2202, 7828, -2075, { size: 10, mix: .6 });
  deck(7640, -2100, 7819, -2084, { size: 9, sides: [-1], mix: .3 });
  deck(7625, -2094, 7613, -2050, { size: 9 });
  deck(7688, -2030, 7738, -1989, { size: 8, mix: .2 });
  deck(7818, -2015, 7826, -1964, { size: 8, sides: [1], mix: .3 });
  // Queensway Quay.
  for (const l of [[7530, -600, 7638, -636], [7674, -530, 7579, -498], [7691, -476, 7575, -436]]) deck(...l, { size: 12, mix: .55 });
  deck(7513, -659, 7609, -691, { size: 16, big: true });
  for (const l of [[7452, -912, 7504, -930], [7460, -890, 7512, -908], [7468, -868, 7519, -887], [7477, -847, 7527, -865], [7490, -824, 7536, -841], [7500, -794, 7546, -811]]) deck(...l, { size: 7, mix: .2 })
});
group(1500, () => {
  // Small boats marina at Mid Harbour.
  for (const l of [[7115, -1182, 7191, -1209], [7127, -1150, 7208, -1180], [7138, -1120, 7239, -1156], [7149, -1090, 7256, -1127], [7161, -1057, 7274, -1099], [7172, -1025, 7287, -1067], [7186, -997, 7296, -1036], [7192, -970, 7307, -1011], [7202, -942, 7316, -985], [7212, -916, 7327, -958], [7222, -889, 7325, -927]]) deck(...l, { size: 7, mix: .12 })
});

// ---- airfield ----
group(2600, () => {
  // An airliner on the civil apron, in no real livery.
  const plane = (x, z, a, k) => {
    const f = frame(x, z, a), R = 1.9, n = 10, ring = [[-18.5, .15, 4.6], [-15, 1, 3.9], [-10, 1.8, 3.4], [-4, R, 3.3], [12, R, 3.3], [15.5, 1.5, 3.15], [17.6, .7, 2.8], [18.2, .05, 2.7]];
    const p = ([u, r, c], j) => f.at(u, r * cos(j * 2 * PI / n), c + r * sin(j * 2 * PI / n));
    for (let i = 0; i + 1 < ring.length; i++) for (let j = 0; j < n; j++) face([p(ring[i], j), p(ring[i], j + 1), p(ring[i + 1], j + 1), p(ring[i + 1], j)], j > 5 && j < 9 ? 0xdfe2e2 : i > 5 && (j === 1 || j === 2 || j === 3) ? 0x22303a : 0xf4f5f3);
    for (const s of [1, -1]) {
      f.face([[4.5, s * 1.5, 2.5], [-3.2, s * 1.5, 2.5], [-6.6, s * 17, 3.8], [-4.9, s * 17, 3.8]], 0xc9cdcd); f.face([[-6.6, s * 17, 3.8], [-4.9, s * 17, 3.8], [-6.4, s * 17.3, 5.6], [-7.4, s * 17.3, 5.6]], k);
      f.face([[-14.4, s * .5, 4.5], [-17, s * .5, 4.5], [-18.6, s * 6, 4.9], [-17.4, s * 6, 4.9]], 0xc9cdcd);
      f.box(2.6, s * 5.8, .75, 3.6, 1.6, 1.6, k); f.box(4.3, s * 5.8, .9, .3, 1.3, 1.3, 0x22282b);
      f.box(-1.6, s * 2.8, 0, 1, 1.6, .5, IRON);
      for (let u = -12; u < 14; u += 1.2) f.face([[u, s * 1.86, 3.75], [u + .5, s * 1.86, 3.75], [u + .5, s * 1.8, 4.15], [u, s * 1.8, 4.15]], 0x22303a)
    }
    f.face([[-12.6, 0, 4.9], [-17.8, 0, 4.7], [-19.2, 0, 10.4], [-17.4, 0, 10.4]], k); f.box(13.4, 0, 0, .6, 1.5, .35, IRON);
    localObstacle([f.at(18, 2), f.at(-18, 2), f.at(-18, -2), f.at(18, -2)].flatMap(q => [q[0], q[2]]), 'wall', 5)
  };
  plane(8436, -2540, -PI / 2, 0xd9702e); plane(8650, -2556, -1.9, 0x3f6f8f);
  // Steps and a baggage train beside the stand.
  { const f = frame(8428, -2552, 0); f.box(-1, 0, 0, 1.6, .7, 3.4, 0xe9b83a); for (let i = 0; i < 4; i++) f.box(-6 - i * 3, 5, .3, 2.2, .7, 1.4, [0x4a6f8f, 0x8f5a3a][i % 2]) }
  // Control tower over the military side (height estimated).
  { const at = spot(8290, -2150, 3.4, 40); if (at) { const f = frame(...at, .4); f.box(0, 0, -1, 5.4, 15, 5.4, 0xe9e4d6); f.box(0, 0, 14, 7.6, .5, 7.6, 0xd6d2c6); f.tube(0, 0, 14.5, 3.6, 4.2, 2.7, 0x2f4650, 8, 0xd6d2c6, .4); f.tube(0, 0, 17.2, 4.4, 4.2, .5, 0xe9e4d6, 8); f.tube(0, 0, 17.7, .08, .04, 5, 0xc9c9c4, 5); solidBox(...at, 5.4, 5.4, .4) } }
  // Name of the terminal over its door, and the flags.
  const air = signs.board('GIBRALTAR INTERNATIONAL AIRPORT', { back: '#f4f4f1', ink: '#1c3f66', edge: null, face: '700 27px Verdana, sans-serif' });
  signs.hang(air, 8359, elevation(8353, -2672) + 10.4, -2672, 30, 2.6, PI / 2);
  for (const [i, k] of ['gibraltar', 'union'].entries()) { const at = spot(8340, -2700 + i * 5, .5, 14); if (at) flag(...at, elevation(...at) - .2, 10, k) }
  // Lamps and lifted barriers where the road crosses the runway.
  for (const [X, Z] of [[8236, -2300], [8240, -2400]]) for (const w of [-14, 14]) {
    const near = nearest(X + w, Z);
    if (!near) continue;
    const s = near.s, a = atan2(s.Z - s.z, s.X - s.x);
    for (const side of [1, -1]) {
      const at = spot(near.x - sin(a) * (s.w / 2 + 1.4) * side, near.z + cos(a) * (s.w / 2 + 1.4) * side, .4, 6);
      if (!at) continue;
      const y = elevation(...at);
      block(at[0], y, at[1], .5, 1.1, .5, 0xf0c93a, a); for (let k = 0; k < 6; k++) block(at[0], y + 1 + k * .8, at[1], .14, .8, .14, k % 2 ? 0xf4f3ee : RED, a);
      solidBox(at[0], at[1], .5, .5, a)
    }
  }
  const stop = signs.board('STOP WHEN LIGHTS SHOW', { back: '#b3151c', ink: '#ffffff', sub: 'AIRCRAFT CROSSING' });
  for (const [x, z, a] of [[8252, -2432, PI], [8222, -2272, 0], [8262, -2424, PI], [8212, -2280, 0]]) { const at = spot(x, z, .6, 10); if (at) { const y = elevation(...at); block(at[0], y, at[1], .1, 2.6, .1, 0xc9c9c4); signs.hang(stop, at[0], y + 2, at[1], 3.2, .8, a, true) } }
});

// ---- entrance from the land frontier, English road signs ----
group(700, () => {
  const post = (x, z, a, rows, w = 3.4) => {
    const at = spot(x, z, .5, 12);
    if (!at) return;
    const y = elevation(...at);
    for (const s of [-1, 1]) block(at[0] + cos(a) * s * w * .35, y - .2, at[1] + sin(a) * s * w * .35, .1, 2 + rows.length * .55, .1, 0x9aa09e, a);
    rows.forEach((r, i) => signs.hang(r, at[0], y + 1.75 + (rows.length - 1 - i) * .54, at[1], w, .52, a, true));
    solidBox(at[0], at[1], w * .7, .15, a)
  };
  const welcome = signs.board('WELCOME TO GIBRALTAR', { back: '#a3161d', ink: '#ffffff' }), right = signs.board('DRIVE ON THE RIGHT', { back: '#f4f3ee', ink: '#a3161d' }),
    green = t => signs.board(t, { back: '#0f5a3c', ink: '#ffffff' }), brown = t => signs.board(t, { back: '#6b3f1f', ink: '#ffffff' });
  const centre = green('City Centre  ↑'), east = green('Catalan Bay  Europa Point'), airport = green('Airport  →'), rock = brown('Upper Rock Nature Reserve'), cable = brown('Cable Car  ↑'), point = brown('Europa Point Lighthouse');
  post(8262, -2690, .3, [welcome, right]); post(8224, -2240, .3, [centre, east]); post(8246, -2620, .3, [airport]);
  post(7900, -350, 1, [cable, rock]); post(8480, 2060, .2, [point]); post(7960, -1770, .9, [centre, east]); post(8560, -1960, 1.6, [east])
});

// ---- Catalan Bay, macaques ----
group(520, () => {
  for (let i = 0; i < 11; i++) {
    const x = 8921 + 9 * sin(i * 2.3), z = -1092 + i * 17;
    if (elevation(x, z) > .5 && elevation(x, z) < 4 && !built(x, z, 3) && clearOf(x, z, 2)) { patera(x, elevation(x, z) - .05, z, 4.6 + (i % 3) * .5, .25 * sin(i * 4), i * 3.7); solidBox(x, z, 4.4, 1.5, 0) }
  }
  // Barbary macaques where people see them: the den, the stations, the ridge.
  const ape = (x, z, a, small) => {
    const s = small ? .6 : 1, f = frame(x, z, a, elevation(x, z)), k = 0x8a7350, dark = 0x6e5a3e;
    f.tube(0, 0, 0, .21 * s, .13 * s, .46 * s, k, 6); f.box(.05 * s, 0, .43 * s, .2 * s, .2 * s, .19 * s, k); f.box(.15 * s, 0, .45 * s, .07 * s, .12 * s, .13 * s, 0xc79a86);
    for (const v of [-.13, .13]) { f.box(.17 * s, v * s, 0, .3 * s, .11 * s, .1 * s, dark); f.box(.14 * s, v * s, .1 * s, .08 * s, .3 * s, .08 * s, dark) }
  };
  for (const [x, z, n] of [[8217, -249, 5], [8206, -380, 3], [8462, -462, 5], [8478, -330, 3], [8500, -120, 3], [8590, 300, 3], [8318, -20, 3]]) for (let i = 0; i < n; i++) {
    const at = spot(x + 7 * sin(i * 2.7 + x), z + 7 * cos(i * 3.9 + z), .3, 12);
    if (at) ape(...at, i * 2.3 + x, i % 3 === 2)
  }
});

const free = hub.keepClear;
hub.keepClear = (x, z) => x > 8236 && x < 8360 && z > -2800 && z < -2590 || x > 7812 && x < 7912 && z > -1700 && z < -1588 || x > 7200 && x < 9100 && z > -2560 && z < -2250 || x > 7700 && x < 7760 && z > -1222 && z < -1178 || x > 8560 && x < 8569 && z > 2254 && z < 2263 || !!free?.(x, z);
const lettering = signs.finish();

export { lettering };
