import { register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { hypot, min } from '../core/network.js';
import { sheet } from '../scene/barrios.js';
import { open } from './campo.js';
import { ID, fence, trace, wall } from './trazos.js';
register({ get recintosnorte() { return recintosnorte } });

// What closes the schools and sports grounds of the north: each kind of wall
// and railing as it is seen from the street. Outlines: OpenStreetMap (ODbL);
// walls, railings and colours by eye from Google Street View (images up to
// 2025), none of them included. Heights are approximate, one kind stands for
// the whole outline of each place, and the gates are the gaps that a street, a
// building or a path leaves in it.
const RINGS = {
  adal: [[-2347.2, -1984.6], [-2336.6, -2010.5], [-2369, -2022.8], [-2367.7, -2026.6], [-2371.2, -2027.8], [-2367.7, -2037.6], [-2370.4, -2038.7], [-2364.2, -2055.6], [-2413.5, -2073], [-2426.1, -2054.7], [-2431.8, -2046.4], [-2437.6, -2036.4], [-2440.2, -2032], [-2440.1, -2023.1], [-2428.1, -2017.4], [-2430.6, -2009.9], [-2402.7, -1997.7], [-2400.4, -1999.6], [-2395.7, -1997.9], [-2395.4, -1995.1], [-2371.6, -1987.5]],
  patio: [[-881.4, -2525.8], [-897.2, -2508], [-899.2, -2505.1], [-859.2, -2484.1], [-846.7, -2508.8]],
  blanca: [[-2314.7, -1284], [-2249.4, -1263.6], [-2264.3, -1218.1], [-2266.8, -1206.2], [-2268.1, -1195.7], [-2268.3, -1181.8], [-2267.6, -1175.4], [-2264.3, -1163.5], [-2257.9, -1141.5], [-2330.4, -1103.1], [-2341.4, -1132.8], [-2343.3, -1159], [-2341.4, -1182.6], [-2339, -1202.2], [-2334.3, -1223.3], [-2324.1, -1257.8]],
  espe: [[-2296.1, -1322.2], [-2285.4, -1317.9], [-2261.9, -1279.5], [-2243.1, -1290.1], [-2260.3, -1316.8], [-2248.6, -1326.6], [-2244.8, -1330.8], [-2236.3, -1341.2], [-2232, -1345.9], [-2222.4, -1357.1], [-2218.1, -1361.8], [-2213.2, -1367.1], [-2206.9, -1374.1], [-2223.5, -1389], [-2227.2, -1392.3], [-2223.3, -1396.6], [-2222.9, -1401.2], [-2222.8, -1405.6], [-2226.9, -1403.4], [-2235.8, -1396.3], [-2247.3, -1386.3], [-2265.9, -1365], [-2279.4, -1347.6], [-2287.4, -1336.7]],
  clara: [[-2203.6, -1417], [-2199.8, -1418.5], [-2200.2, -1419.8], [-2198.8, -1420.4], [-2196.2, -1420.6], [-2193.7, -1420.3], [-2191.6, -1418.9], [-2192.5, -1418.1], [-2189.8, -1417.1], [-2184.3, -1415.8], [-2178.3, -1415.1], [-2173.2, -1416.2], [-2171.5, -1416.8], [-2135.1, -1361.1], [-2142, -1356.7], [-2147.8, -1356.2], [-2156.9, -1354.1], [-2163.6, -1352.8]],
  bern: [[-1243.6, -1494.4], [-1141.4, -1536.1], [-1107.9, -1451.9], [-1211.2, -1410.5]],
  vmar: [[-755.5, -1157.3], [-697.6, -1185.1], [-693.1, -1172.9], [-675.3, -1179.8], [-676.9, -1139.3], [-719.5, -1123.3], [-727.8, -1147.1], [-748.7, -1138.3]],
  torre: [[-662.3, -2011], [-667.1, -2008.3], [-670.7, -2003.4], [-675.9, -1982], [-701.6, -1928.7], [-708, -1922.6], [-707, -1913.2], [-681, -1912.9], [-595.5, -1907.4], [-567.7, -1905.6], [-563.1, -2000], [-564.4, -2002.6], [-566.6, -2005], [-570.3, -2006.5], [-579.2, -2006.9]],
  inma: [[-1283.3, -2588.1], [-1204.1, -2586.2], [-1203.7, -2584.9], [-1178.9, -2582.9], [-1187.3, -2562.4], [-1189.6, -2551], [-1190.7, -2541.2], [-1191.7, -2509.2], [-1192, -2498.6], [-1189.2, -2498.1], [-1190, -2462.1], [-1207.2, -2463.1], [-1207.4, -2461.5], [-1287.3, -2465.4], [-1286.9, -2478.5], [-1285.9, -2503.7], [-1285.6, -2528.2], [-1284.4, -2558.8]],
  pinos: [[-2092.7, -2834.8], [-2046.9, -2839.6], [-1925.2, -2826], [-1925.2, -2724.5], [-2082.2, -2737.6], [-2086.3, -2760.9], [-2085.6, -2796.2], [-2090.2, -2816.3]],
  fpal: [[-2014.6, -1180.4], [-2098.8, -1178.2], [-2099, -1188.6], [-2109.5, -1188.3], [-2112.4, -1299.1], [-2101.8, -1299.3], [-2102.1, -1309.4], [-2018.1, -1311.7]],
  tala: [[-616, -1851.6], [-586, -1840.7], [-584.9, -1840.2], [-611.9, -1747.4], [-779.7, -1809.1], [-758.5, -1863.7], [-748.1, -1875], [-734.8, -1882.7], [-723.3, -1885.5], [-716.9, -1886.1], [-710.8, -1902.9], [-682.9, -1904.6], [-606.9, -1875.1]],
  tino: [[-1324, -593.7], [-1288.8, -511.9], [-1326, -504.3], [-1358.8, -498.3], [-1364.7, -500.9], [-1345.3, -551.3]],
  baelo: [[-1746.5, -825.1], [-1771.1, -782.3], [-1775.1, -736.5], [-1716.5, -713.8], [-1663.5, -743.5], [-1635.9, -790.7], [-1652.3, -792.5], [-1659.6, -787.5], [-1663.3, -788], [-1667.9, -793.9], [-1692, -796.2], [-1699.5, -796.8], [-1708.7, -799.4], [-1718.5, -803.4], [-1726.1, -807.4], [-1727.2, -808.2], [-1731.7, -811.2], [-1737.4, -815.4], [-1741.1, -819.1]],
  isla: [[-1593.8, -861.2], [-1508.6, -850.8], [-1464.8, -845.7], [-1458, -844.9], [-1445.7, -843.5], [-1422.8, -902.8], [-1551.7, -954.9], [-1560.8, -952.5]],
  puerta: [[-1495.2, -790.5], [-1486.6, -790.5], [-1482, -791.7], [-1475.7, -793.6], [-1468.7, -796.7], [-1463.3, -799.5], [-1460.7, -803.4], [-1456.8, -811.5], [-1452.7, -822.2], [-1445.7, -843.5], [-1458, -844.9], [-1464.8, -845.7], [-1508.6, -850.8], [-1593.8, -861.2], [-1616.3, -802.4], [-1610.6, -800.1], [-1535.8, -793.8], [-1522.7, -792.7]],
  gibr: [[-1547.9, -401.7], [-1544.7, -399.9], [-1546.4, -397.4], [-1544.3, -396.4], [-1545, -394.8], [-1541.1, -392.9], [-1542.2, -390.9], [-1536.6, -387.9], [-1532, -385.4], [-1527, -382.7], [-1522.5, -380.3], [-1513.6, -375.5], [-1517.4, -368.7], [-1468.3, -324.2], [-1442.1, -372.7], [-1448.6, -375.7], [-1451.4, -369.5], [-1457.4, -372.9], [-1466.4, -377.9], [-1470.6, -380.2], [-1455.9, -404.7], [-1451.7, -411.8], [-1449.4, -410.4], [-1448.7, -411.8], [-1438.5, -406.1], [-1439.9, -404], [-1427.8, -397.7], [-1413.2, -427.1], [-1510.4, -467.4]]
};
const OCHRE = 0xd9a441, WHITE = 0xefede6, GREY = 0x8f959b, ZINC = 0xa9b0b2, CEMENT = 0xc9bda6;
// Stretches of a ring that nothing crosses, with their corners.
function stretches(ring, inset) {
  let area = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1] });
  const T = trace(ring, area > 0 ? 1 : -1, true), out = [];
  let run = null;
  const close = () => { if (run && run[1] - run[0] > 6) out.push(run); run = null };
  for (let s = 0; s <= T.L; s += 1) { if (open(...T.at(s, inset), .3, .8)) { if (run) run[1] = s; else run = [s, s] } else close() }
  close();
  return out.map(([a, b]) => [T.at(a, inset), ...T.s.slice(1, -1).filter(s => s > a + .5 && s < b - .5).map(s => T.at(s, inset, T.seg(s))), T.at(b, inset)])
}
// Ivy over a fence: a rough green curtain, thicker at the foot.
function ivy(points, y0, y1) {
  const T = trace(points);
  T.run(0, T.L, 5, (a, b) => { const i = T.seg((a + b) / 2), g = t => elevation(...T.at(t)); for (const r of [-.22, .22]) sheet(T.point(a, g(a) + y0, r, i), T.point(b, g(b) + y0, r, i), T.point(b, g(b) + y1, r, i), T.point(a, g(a) + y1, r, i), ID.hedge, (b - a) / 1.7, 1.4, 0xd8e6c4, r > 0 ? 1 : .85) })
}
// Uneven stretches of a run, with bare fence between them.
function tufts(points) {
  const T = trace(points), out = [];
  for (let s = 3, k = 0; s < T.L - 3; k++) { const e = min(T.L, s + 5 + (k * 7) % 9); out.push([T.at(s), ...T.s.slice(1, -1).filter(t => t > s + .3 && t < e - .3).map(t => T.at(t)), T.at(e)]); s = e + 6 + (k * 5) % 8 }
  return out
}
const piers = (points, every, h, color) => wall(points, { h, w: .02, coping: 0, solid: false, piers: every, color });
const KIND = {
  // Ochre wall with piers and dark bars between them, some of it under ivy.
  adalides: p => { fence(p, { h: 1.25, plinth: .95, plinthColor: OCHRE, color: 0x23282b, every: 2.4 }); piers(p, 4.8, 2.2, OCHRE); if (p[0][0] > -2375) for (const q of tufts(p)) ivy(q, .7, 2.3) },
  // Rendered wall under a galvanised railing.
  zinc: p => fence(p, { h: 1.35, plinth: .85, plinthColor: CEMENT, color: ZINC, every: 2.5 }),
  // White wall, with the bars in the colours of the rainbow by stretches.
  colours: p => { const T = trace(p); for (let s = 0, k = 0; s < T.L - .5; s += 12, k++) { const e = min(T.L, s + 12), q = [T.at(s), ...T.s.slice(1, -1).filter(t => t > s + .3 && t < e - .3).map(t => T.at(t)), T.at(e)]; fence(q, { h: 1.1, plinth: 1, plinthColor: WHITE, color: [0x6a4a9c, 0x2f77b8, 0x2f8a66, 0x5fae3a, 0xe0b83a, 0xdd7f30, 0xc9403a][k % 7], every: 2.4 }) } },
  // Tall grey wall with green netting over it.
  nursery: p => fence(p, { h: 1.3, plinth: 1.9, plinthColor: GREY, color: 0x2f6a48, kind: 'mesh', every: 3 }),
  ochre: p => fence(p, { h: 1.5, plinth: .95, plinthColor: 0xd98f45, color: 0xb2aca0, every: 3.2 }),
  yellow: p => wall(p, { h: 2.4, color: 0xd9a648, cap: 0xcf9a3c }),
  block: p => wall(p, { h: 2.1, color: 0xd6ccb8, cap: 0xb9ae9a, piers: 5 }),
  stone: p => wall(p, { h: 1.35, color: 0xd8c9a8, cap: 0xe6dcc6 }),
  green: p => { fence(p, { h: 1.6, plinth: .9, plinthColor: 0x9bb06c, color: 0x9aa4a0, kind: 'mesh', every: 3 }); ivy(p, .5, 2.9) },
  // Low wall painted brick red under dark green netting.
  red: p => fence(p, { h: 1.15, plinth: 1, plinthColor: 0xb8604c, color: 0x24382f, kind: 'mesh', every: 2.6 }),
  // Sand wall with a ridge of tiles, and a green curtain over it.
  tiles: p => { wall(p, { h: 1.45, color: 0xcdb794, cap: 0xb5613f, w: .3, coping: .14 }); fence(p, { h: 1.1, plinth: 1.45, plinthColor: 0xcdb794, color: 0x2c5347, kind: 'solid', every: 3, solid: false }) },
  // White wall with a band of lattice near the top.
  lattice: p => { wall(p, { h: 2, color: 0xdedfe8, cap: 0xe8e8ee, w: .24 }); const T = trace(p); T.run(0, T.L, 4.2, (a, b, detail) => { if (b - a < 2) return; const g = t => elevation(...T.at(t)); for (const r of [-.14, .14]) { T.wall(a + .4, b - .4, t => g(t) + 1.3, t => g(t) + 1.8, 0x8a857c, r); if (detail) for (let k = 0; k < 5; k++) T.wall(a + .4, b - .4, t => g(t) + 1.32 + k * .11, t => g(t) + 1.36 + k * .11, 0xe4e4ea, r * 1.06) } }) },
  mesh: p => fence(p, { h: 2, plinth: .3, color: 0x5f7a6b, kind: 'mesh', every: 3 }),
  white: p => { fence(p, { h: 1.3, plinth: .9, plinthColor: WHITE, color: 0xdfe2e0, every: 2.6 }); piers(p, 5.2, 2.2, WHITE) }
};
const PLACES = [['adal', 'adalides'], ['patio', 'stone'], ['blanca', 'zinc'], ['espe', 'colours'], ['clara', 'nursery'], ['bern', 'ochre'], ['vmar', 'yellow'], ['torre', 'green'], ['inma', 'block'],
  ['pinos', 'tiles'], ['fpal', 'mesh'], ['tala', 'mesh'], ['tino', 'lattice'], ['baelo', 'mesh'], ['isla', 'red'], ['puerta', 'red'], ['gibr', 'zinc']];
let length = 0;
for (const [k, kind] of PLACES) for (const p of stretches(RINGS[k], .35)) { KIND[kind](p); for (let i = 1; i < p.length; i++) length += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) }

const recintosnorte = { length };
export { recintosnorte };
