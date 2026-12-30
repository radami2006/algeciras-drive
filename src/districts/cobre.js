import { register } from '../core/hub.js';
import { PI } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing } from '../core/roam.js';
import { along, bounds, bushAt, fence, floorOf, light, palmAt, treeAt } from './surkit.js';
import { quad } from '../scene/world.js';
import { bench, luck, paint, site } from './campo.js';
register({ get cobre() { return cobre } });

// The south-west: the park and grounds of La Yesera, Los Pastores and El Cobre.
// Outlines: OpenStreetMap (ODbL) and the PNOA orthophoto (IGN, CC BY 4.0).
// Colours of walls and furniture: by eye from Google Street View (2024 to 2026).
// Heights, the plots of the kitchen gardens and the kind of each tree are
// approximate.
const GREEN = 0x2c6a4b, POST = 0x8b9492;

// -------------------------------------------------------------- La Yesera
// Kitchen gardens beside avenida Diputación: a bed to each neighbour, cane
// hedges between them and a store of planks here and there.
const PLOTS = [-1486.6, 1196.6, -1441.4, 1137.6, -1408.6, 1149.8, -1468.8, 1210.4];
floorOf(PLOTS, '#8a7656', { order: 7.1 });
{
  const b = bounds(PLOTS), u = [.608, -.794], v = [.794, .608], beds = [];
  for (let i = -14; i < 14; i++) for (let j = -9; j < 9; j++) {
    const x = -1449 + u[0] * i * 4.4 + v[0] * j * 5.6, z = 1174 + u[1] * i * 4.4 + v[1] * j * 5.6;
    if ([[-2.2, -2.6], [2.2, -2.6], [2.2, 2.6], [-2.2, 2.6]].every(([p, q]) => insideRing(x + u[0] * p + v[0] * q, z + u[1] * p + v[1] * q, PLOTS))) beds.push([x, z])
  }
  paint(b, 7.2, c => {
    for (const [x, z] of beds) {
      const q = luck(x, z); c.save(); c.translate(x, z); c.rotate(Math.atan2(u[1], u[0]));
      c.fillStyle = ['#6f8347', '#7f8d50', '#7b6546', '#5f7640', '#94885a'][Math.floor(q * 5)]; c.fillRect(-1.8, -2.3, 3.6, 4.6);
      c.strokeStyle = '#6a573c'; c.lineWidth = .22; c.beginPath(); for (let k = -1.2; k <= 1.3; k += .8) { c.moveTo(k, -2.2); c.lineTo(k, 2.2) } c.stroke(); c.restore()
    }
  });
  for (const [x, z] of beds) { const q = luck(z, x); if (q < .34) bushAt(x + q * 3 - .5, z, .5 + q, .8 + 1.6 * q); else if (q > .93) treeAt(x, z, 1.5, 3, 12, 1) }
}
fence([...PLOTS, PLOTS[0], PLOTS[1]], { h: 0, mesh: 1.6, post: [0x7d6a52, 1, .08], step: 2.8 });
// The square with its paved labyrinth, between the court and the houses.
floorOf([-1463, 1246, -1425, 1251, -1427, 1276, -1462, 1276], '#c5b3a3', { order: 7, edge: '#d8d0c0' });
paint([-1446, 1255, -1422, 1281], 7.3, c => {
  c.save(); c.translate(-1434, 1267.6); c.rotate(-.06); c.fillStyle = '#a9776a'; c.fillRect(-10, -10, 20, 20); c.strokeStyle = '#dcd2c2'; c.lineWidth = .8;
  for (const r of [9.4, 6.6, 3.6]) c.strokeRect(-r, -r, 2 * r, 2 * r);
  c.beginPath(); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * PI / 2); c.moveTo(0, 1.6); c.lineTo(0, 9.4); c.moveTo(4.6, 6.6); c.lineTo(4.6, 9.4); c.moveTo(-4.6, 6.6); c.lineTo(-4.6, 9.4); c.restore() } c.stroke();
  c.beginPath(); c.arc(0, 0, 1.8, 0, 2 * PI); c.stroke(); c.restore()
});
for (const [x, z, a] of [[-1446.6, 1262, PI / 2], [-1446, 1273, PI / 2], [-1434, 1254.6, 0], [-1424, 1268, -PI / 2]]) bench(x, z, a);
for (const [x, z] of [[-1448, 1255], [-1423, 1256], [-1447.6, 1279], [-1460, 1249]]) light(x, z, 'arm', .4, 5.6);
// The wire of the court, and the high one of the football ground.
fence([-1509.4, 1242, -1504, 1268.6, -1464.4, 1274.4], { h: .3, t: .2, k: 0xb9b2a2, mesh: 2.6, post: [GREEN, 1, .07], step: 3 });
fence([-1486.2, 1307.6, -1484.5, 1294.9, -1543.6, 1280, -1575.8, 1376, -1531.5, 1390.7, -1517.8, 1381.1, -1509.1, 1350.6], { h: 1.1, t: .26, k: 0xd8d2c2, base: [.3, 0x64896a], mesh: 2.6, post: [POST, 1, .08], step: 3 });
for (const [x, z] of [[-1546, 1290], [-1563, 1343], [-1487, 1306], [-1504, 1350]]) light(x, z, 'tower', .3, 13);
// The church hall of calle Naturópata Diego Prieto keeps a yard of bare earth.
fence([-1601, 1208, -1580, 1200, -1561, 1219, -1596, 1267, -1613, 1254], { h: .9, t: .24, k: 0xe6dfcc, base: [.3, 0xa89a80], bars: [1.1, 0x4a4f4e, .16], post: [0x4a4f4e, 1, .06], step: 2.7 });
// The ravine park: lamps and benches along its two walks, palms by the street.
for (const [x, z, a] of along([-1674.9, 1238.7, -1653.8, 1227, -1639.7, 1212.1, -1606.8, 1162.2, -1589.2, 1140.8, -1575.8, 1127.9, -1550.5, 1092.6, -1529.9, 1072.9], 23, 6, 2)) light(x, z, 'arm', a, 5.6);
for (const [x, z, a] of along([-1639.7, 1212.1, -1606.8, 1162.2, -1589.2, 1140.8, -1575.8, 1127.9, -1550.5, 1092.6], 31, 12, -2.1)) bench(x, z, a);
for (const [x, z] of along([-1572, 1134, -1672, 1268], 9.4, 3, 2.6)) palmAt(x, z, 4 + 3 * luck(x, z));
fence([-1566.9, 1134.3, -1570, 1131.7, -1674, 1271.4], { h: .55, t: .32, k: 0xcbbfa6, cap: [0xb8ab8f, .04, .08], step: 3 });
fence([-1547.2, 1059.2, -1559.5, 1066.5, -1572.3, 1081.9, -1597.8, 1105.2, -1679.6, 1184.1, -1682.3, 1269.5], { h: .5, t: .35, k: 0xb7ab95, step: 3 });

// ------------------------------------------------------------ Los Pastores
// The municipal ground Juan Gandiaga: cream slabs run with rust, wire above them, four masts.
fence([-1816, 2030.1, -1883.2, 2059.4, -1834.6, 2170.1, -1767.3, 2140.8], { h: 1.9, t: .24, k: 0xe2d8c2, base: [.35, 0xa98f6e], mesh: 2.2, post: [POST, 1, .08], step: 3 });
fence([-1816, 2030.1, -1789, 2091.6], { h: 1.9, t: .24, k: 0xe2d8c2, base: [.35, 0xa98f6e], step: 3 });
for (const [x, z, a] of [[-1868, 2073, -1.1], [-1842, 2133, -1.1], [-1806, 2046, 2], [-1779, 2106, 2]]) light(x, z, 'tower', a, 18);
// The primary school and its two infant schools.
const APRICOT = { h: 1.7, t: .24, k: 0xe0a548, cap: [0xc98f3c, .02, .06], step: 2.8 };
const SCHOOL = { h: 1, t: .24, k: 0xefe6cf, base: [.35, 0xb98a5a], bars: [1.2, GREEN, .15], post: [GREEN, 1, .06], step: 2.7 };
fence([-1674.9, 2075, -1653.5, 2124.5, -1744.5, 2163.6, -1756.9, 2134.8, -1737.5, 2126.4, -1757.6, 2080, -1728, 2067.3, -1716.9, 2093.1, -1674.9, 2075], APRICOT);
fence([-1653.3, 2134.1, -1638.2, 2186, -1657.9, 2244.2, -1690.5, 2150, -1653.3, 2134.1], SCHOOL);
fence([-1811.5, 2027.4, -1857.1, 2047.5, -1879.8, 1993.7, -1829.1, 1987.3, -1811.5, 2027.4], SCHOOL);
for (const [x, z, r] of [[-1736, 2104, 5], [-1728, 2113, 5.4], [-1740, 2116, 4.6], [-1721, 2126, 4.4], [-1717, 2136, 4], [-1702, 2090, 3.8], [-1650, 2146, 4.4], [-1646, 2153, 3.6], [-1862, 1996, 3.6], [-1833, 2008, 4.6], [-1828, 2003, 3.6]]) treeAt(x, z, r, 4 + r, 0, .92);

// --------------------------------------------------------------- El Cobre
fence([-2786.3, 1234.4, -2763.7, 1319.9, -2757.2, 1344.6, -2790.4, 1353.6, -2797, 1351, -2819.7, 1277.7, -2827.5, 1245.1, -2786.3, 1234.4], { ...SCHOOL, k: 0xf1eee4, base: [.4, 0x7f9d74] });
for (const [x, z, r] of [[-2814, 1288, 6], [-2811, 1300, 4], [-2809, 1309, 4], [-2804, 1321, 5], [-2793, 1323, 2.4], [-2790, 1343, 2.8], [-2783, 1351, 3], [-2774, 1325, 3]]) treeAt(x, z, r, 4 + r, 0, .92);
// The bare ground opposite, where the quarter parks.
floorOf([-2788, 1379, -2779.4, 1376, -2781.4, 1368.8, -2777.5, 1364.9, -2760.7, 1360.5, -2741, 1436, -2753.5, 1429, -2770.9, 1440.4, -2777.7, 1429.4, -2784.3, 1409.1], 'gravel', { order: 7 });
// The red and green court and the playground of the estate.
fence([-2875, 1313, -2854.5, 1318.6, -2864, 1352, -2884.6, 1345.4, -2875, 1313], { h: .3, t: .2, k: 0xb9b2a2, mesh: 2.8, post: [GREEN, 1, .07], step: 3 });
floorOf([-2871, 1296, -2857, 1294.6, -2854.6, 1307, -2867, 1310.6], '#4a4947', { order: 7.2, edge: '#c9bfa8' });
for (const [x, z, r] of [[-2852, 1307, 5], [-2847, 1312, 4.4], [-2853.6, 1335, 4.6], [-2854, 1345, 4], [-2855, 1366, 4], [-2859, 1295, 3], [-2841, 1302, 4], [-2839, 1320, 3.6]]) treeAt(x, z, r, 4 + r, 0, .92);
for (const [x, z] of [[-2872, 1312], [-2857, 1353], [-2856, 1294]]) light(x, z, 'arm', .5, 6);
// The fire station of calle Andalucía: five deep concrete frames, a white
// shutter in each and its number painted across it in ochre.
{
  const A = [-1947.6, 416.6], B = [-1913.9, 369.3], d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], n = [-u[1], u[0]], SEG = { a: [-1, 2, 1, 2], b: [1, 0, 1, 2], c: [1, -2, 1, 0], d: [-1, -2, 1, -2], e: [-1, -2, -1, 0], f: [-1, 0, -1, 2], g: [-1, 0, 1, 0] };
  const LIT = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd' };
  site(-1931, 393, () => {
    const y = elevation(-1928, 396), at = (s, o, h) => [A[0] + u[0] * s + n[0] * o, y + h, A[1] + u[1] * s + n[1] * o];
    for (let k = 0; k < 5; k++) {
      const s = 4 + k * 7.2, S = s + 5.2;
      for (const [p, q, P, Q, c, l] of [[s, .1, S, .1, 0xf1f1ee, 1], [s - .4, 1.3, s, 1.3, 0xc4beb0, 1], [S, 1.3, S + .4, 1.3, 0xc4beb0, 1], [s, 0, s, 1.3, 0xc4beb0, .8], [S, 0, S, 1.3, 0xc4beb0, .9], [s - .4, 0, s - .4, 1.3, 0xc4beb0, .8], [S + .4, 0, S + .4, 1.3, 0xc4beb0, .9]]) quad(at(p, q, -.4), at(P, Q, -.4), at(P, Q, 5.6), at(p, q, 5.6), c, l);
      quad(at(s, .5, 4.2), at(S, .5, 4.2), at(S, .5, 5.6), at(s, .5, 5.6), 0xdad5c9, .96); quad(at(s - .4, 0, 5.6), at(S + .4, 0, 5.6), at(S + .4, 1.3, 5.6), at(s - .4, 1.3, 5.6), 0xc4beb0, 1.05);
      for (const g of LIT[5 - k]) { const [a, b, c, e] = SEG[g], m = (s + S) / 2, w = .24, p = (i, j, di, dj) => at(m + i * .8 + di, .13, 2.1 + j * .75 + dj); if (a === c) quad(p(a, b, -w, -w), p(a, b, w, -w), p(c, e, w, w), p(c, e, -w, w), 0xe0a22e, 1); else quad(p(a, b, -w, -w), p(c, e, w, -w), p(c, e, w, w), p(a, b, -w, w), 0xe0a22e, 1) }
    }
  })
}
fence([-1988.9, 394.8, -1929.9, 436.5, -1884.8, 373.2, -1943.7, 331.4, -1988.9, 394.8], { h: .5, t: .24, k: 0xcfc8b8, mesh: 1.8, post: [POST, 1, .07], step: 3 });

const cobre = { PLOTS };
export { cobre };
