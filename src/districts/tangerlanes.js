import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { floor, hypot, index, junctions, key, max, min, roads, routes, segments } from '../core/network.js';
import { low } from '../core/graphics.js';
import { quad } from '../scene/world.js';
import { carve, site } from './tangerkit.js';

// The lanes of the medina and the kasbah that the first survey left out, the
// passages under houses that join the ends of others, and the network of all
// of them for people on foot. Lines come from OpenStreetMap (© its
// contributors, ODbL), read through the Overpass API in December 2026.
// First number: 0 lane, 1 steps, 2 passage under a building.
const MAPPED = [
  [0, 1115, 16080, 1117, 16107], [0, 1085, 16054, 1087, 16054, 1090, 16054, 1095, 16055, 1100, 16055, 1102, 16055, 1104, 16055, 1105, 16056, 1106, 16057, 1107, 16057, 1107, 16058, 1111, 16063],
  [1, 1484, 16242, 1482, 16240, 1486, 16237], [0, 1123, 15779, 1106, 15792], [1, 1123, 15779, 1131, 15772, 1139, 15779, 1141, 15778, 1143, 15777], [0, 1085, 15701, 1094, 15700],
  [0, 1126, 15654, 1145, 15651, 1158, 15651, 1179, 15652, 1183, 15647, 1204, 15648, 1214, 15648] /* Rue Riad Sultan */, [0, 1226, 16178, 1246, 16171],
  [0, 1256, 16153, 1252, 16144, 1250, 16138], [1, 1110, 15687, 1121, 15692], [0, 1296, 15656, 1316, 15657, 1330, 15661, 1335, 15662, 1339, 15663, 1344, 15665] /* Rue Riad Sultan */,
  [2, 1255, 15652, 1296, 15656] /* Rue Riad Sultan */, [0, 1494, 16111, 1493, 16098, 1490, 16093, 1472, 16096], [0, 1435, 16163, 1417, 16170, 1405, 16174], [0, 1435, 16163, 1432, 16159],
  [0, 1576, 16142, 1569, 16128, 1564, 16106], [0, 1460, 16200, 1461, 16198, 1468, 16190, 1474, 16184], [0, 1426, 15938, 1420, 15922, 1414, 15910], [0, 1333, 16001, 1343, 16021],
  [0, 1435, 16163, 1439, 16169], [0, 1324, 15785, 1327, 15792] /* Rue Sidi Khalil */, [0, 1386, 15679, 1385, 15689, 1393, 15698], [0, 1191, 15711, 1191, 15720, 1191, 15737],
  [1, 1376, 15810, 1381, 15815, 1393, 15816], [0, 1248, 15937, 1224, 15944], [0, 1431, 15703, 1422, 15742], [0, 1582, 15706, 1579, 15713, 1577, 15720] /* Rue Borji */,
  [2, 1094, 15700, 1105, 15696], [1, 1199, 15837, 1204, 15835, 1211, 15833, 1215, 15834, 1217, 15838, 1227, 15849], [1, 1199, 15837, 1201, 15844] /* Rue Sidi Mohamed Ben Allal */,
  [0, 1304, 15642, 1253, 15629, 1233, 15623, 1190, 15603, 1183, 15608, 1127, 15594, 1114, 15602, 1095, 15602], [1, 1629, 16041, 1619, 16046] /* American Steps */,
  [0, 1503, 16028, 1503, 16022, 1493, 16022], [0, 1493, 16008, 1493, 16012], [0, 1279, 16049, 1270, 16049, 1244, 16049], [0, 1106, 16155, 1119, 16170, 1130, 16183],
  [0, 1265, 16179, 1267, 16191, 1268, 16196], [0, 1272, 16160, 1292, 16153, 1299, 16151], [0, 1278, 16217, 1282, 16212, 1285, 16208], [0, 1380, 16221, 1377, 16223],
  [0, 1287, 16143, 1310, 16139], [0, 1344, 16185, 1342, 16192, 1335, 16198, 1319, 16202, 1317, 16204],
  [0, 1143, 15777, 1149, 15772, 1152, 15769, 1154, 15766, 1154, 15762, 1153, 15758, 1154, 15755, 1155, 15748], [0, 1556, 15859, 1545, 15859],
  [0, 1322, 15774, 1323, 15779, 1324, 15785] /* Rue Sidi Khalil */, [1, 1352, 15764, 1361, 15777, 1373, 15783], [1, 1352, 15764, 1354, 15779, 1362, 15788],
  [1, 1350, 15806, 1363, 15813, 1371, 15815], [0, 1126, 15654, 1123, 15660, 1115, 15677, 1110, 15687, 1105, 15696] /* Rue Riad Sultan */, [0, 1322, 15774, 1313, 15774, 1307, 15774],
  [1, 1393, 15816, 1397, 15790], [1, 1393, 15816, 1396, 15822], [1, 1397, 15825, 1400, 15831], [0, 1397, 15790, 1389, 15795, 1379, 15807, 1376, 15810, 1371, 15815],
  [0, 1126, 15713, 1125, 15704, 1124, 15698, 1123, 15695, 1121, 15692], [0, 1344, 15665, 1343, 15674, 1343, 15679, 1338, 15715, 1336, 15736], [1, 1611, 16120, 1623, 16125, 1625, 16127],
  [2, 1307, 16101, 1316, 16118], [0, 1692, 15954, 1701, 15953], [0, 1701, 16037, 1692, 15954], [0, 1327, 15737, 1336, 15737],
  [0, 1516, 15650, 1516, 15649, 1517, 15649, 1517, 15648, 1530, 15642], [0, 1678, 15735, 1681, 15733, 1675, 15729], [0, 1543, 15671, 1543, 15670, 1542, 15668, 1540, 15667],
  [0, 1615, 15715, 1582, 15706], [0, 1685, 15773, 1679, 15769, 1673, 15764], [0, 1673, 15764, 1668, 15762, 1666, 15754, 1673, 15739, 1678, 15735],
  [0, 1224, 15648, 1229, 15648, 1255, 15652] /* Rue Riad Sultan */, [2, 1214, 15648, 1224, 15648] /* Rue Riad Sultan */, [1, 1604, 15870, 1586, 15871],
  [0, 1447, 15586, 1456, 15595, 1472, 15606, 1494, 15619, 1517, 15631, 1526, 15635, 1537, 15638, 1567, 15651, 1592, 15657, 1609, 15660, 1664, 15672, 1675, 15674, 1689, 15677, 1699, 15680, 1704, 15682],
  [0, 1537, 15638, 1539, 15633, 1542, 15627, 1545, 15620],
  [0, 1702, 15756, 1687, 15768, 1685, 15773, 1674, 15806, 1670, 15827, 1670, 15849, 1671, 15863, 1674, 15867, 1679, 15875, 1688, 15921, 1688, 15927], [0, 1692, 15954, 1690, 15944, 1689, 15931],
  [0, 1689, 15931, 1688, 15927], [0, 1669, 16156, 1669, 16153], [2, 1493, 16012, 1493, 16020], [0, 1122, 16069, 1142, 16065, 1156, 16062], [0, 1236, 16020, 1226, 16000],
  [0, 1236, 16020, 1255, 15999], [0, 1250, 16076, 1270, 16049], [0, 1248, 16032, 1270, 16049], [0, 1525, 15671, 1521, 15685], [0, 1315, 15816, 1312, 15798], [1, 1319, 15736, 1327, 15737],
  [1, 1248, 15937, 1254, 15933], [1, 1122, 15681, 1115, 15677], [0, 1125, 15683, 1121, 15692], [0, 1690, 15944, 1670, 15946], [0, 1659, 16141, 1670, 16142],
  [0, 1559, 15870, 1566, 15867, 1567, 15857, 1574, 15845], [1, 1545, 15859, 1539, 15859], [0, 1155, 15748, 1157, 15742, 1161, 15729, 1164, 15721],
  [0, 1379, 16122, 1385, 16122, 1385, 16119, 1395, 16115], [0, 1323, 15779, 1310, 15778], [0, 1682, 15663, 1681, 15670], [0, 1123, 15660, 1117, 15660, 1102, 15685, 1100, 15687]
];
// Approximate: not on the map. The shortest way from the end of a blind lane
// to the next one, as a covered passage (sabat, 3), steps (4) or a short piece
// of open lane (5), so that the medina can be walked in circuits.
const JOINED = [
  [5, 1258, 16092, 1244, 16092, 1224, 16076, 1220, 16058],
  [5, 1220, 16058, 1185, 16063, 1153, 16062], [3, 1503, 16083, 1490, 16093], [3, 1494, 16111, 1494, 16122], [4, 1426, 16214, 1408, 16228], [4, 1632, 16069, 1645, 16058],
  [3, 1360, 16033, 1364, 16044], [3, 1522, 16103, 1544, 16108], [3, 1174, 15664, 1175, 15652], [3, 1190, 15676, 1203, 15676], [3, 1150, 15666, 1150, 15651], [3, 1250, 15768, 1250, 15757],
  [3, 1163, 15775, 1153, 15768], [3, 1284, 15829, 1274, 15831], [3, 1186, 15791, 1188, 15812], [3, 1427, 15676, 1428, 15664], [3, 1491, 15897, 1491, 15904], [5, 1469, 15887, 1467, 15904],
  [3, 1447, 15784, 1474, 15779], [5, 1603, 15800, 1609, 15815], [5, 1635, 15723, 1637, 15718], [3, 1537, 15724, 1540, 15707], [3, 1505, 15834, 1507, 15823], [3, 1330, 15976, 1333, 16001],
  [4, 1638, 16012, 1648, 16009], [4, 1674, 15777, 1679, 15769], [5, 1606, 16122, 1611, 16120], [5, 1085, 16054, 1076, 16058], [5, 1085, 15701, 1094, 15700], [4, 1576, 16142, 1589, 16157],
  [3, 1460, 16200, 1446, 16206], [3, 1426, 15938, 1428, 15949], [4, 1095, 15602, 1069, 15622], [3, 1310, 16139, 1323, 16132], [5, 1307, 15774, 1310, 15778], [5, 1307, 16101, 1306, 16098],
  [3, 1395, 16115, 1418, 16108], [5, 1100, 15687, 1108, 15691], [5, 1447, 15586, 1451, 15581], [5, 1704, 15682, 1706, 15675], [5, 1545, 15620, 1543, 15627], [5, 1702, 15756, 1711, 15761],
  [5, 1701, 16037, 1710, 16036], [5, 1285, 16208, 1280, 16207]
];
const LINKS = [...MAPPED, ...JOINED];
// Lanes that stay blind, each with something at its end.
const BLIND = [[1258, 16092, 'fountain'], // this one gives onto the garden
  [1573, 16088, 'workshop'], [1386, 15679, 'door']];

// Way through the houses that the map data has on top of a lane.
function openLanes(lanes, covered) {
  const ways = [];
  for (const [kind, ...p] of lanes) ways.push({ p, half: kind > 1 ? 1.9 : 1.5, cover: covered.has(p[0] + ',' + p[1]) });
  for (const [kind, ...p] of LINKS) ways.push({ p, half: kind === 2 || kind === 3 ? 1.4 : 1.6, cover: kind === 2 || kind === 3 });
  return carve(ways)
}

// ---- steps ----
const TREAD = low ? 1.1 : .62;
for (const [kind, ...p] of LINKS) if (kind === 1 || kind === 4) for (let i = 2; i < p.length; i += 2) {
  const x = p[i - 2], z = p[i - 1], l = hypot(p[i] - x, p[i + 1] - z), u = (p[i] - x) / l, v = (p[i + 1] - z) / l;
  if (Math.abs(elevation(x, z) - elevation(p[i], p[i + 1])) < .06 * l) continue;
  for (let s = 0; s < l; s += 12) site(x + u * s, z + v * s, detail => {
    if (!detail) return;
    for (let t = s; t < min(l, s + 12); t += TREAD) {
      const e = min(l, t + TREAD), a = elevation(x + u * t, z + v * t), b = elevation(x + u * e, z + v * e), y = max(a, b) + .02, w = 1.45;
      const at = (d, o, h) => [x + u * d - v * o, h, z + v * d + u * o], low = b > a ? t : e, h = min(a, b) - .1;
      quad(at(t, -w, y), at(t, w, y), at(e, w, y), at(e, -w, y), 0xc9bfa9, 1.05);
      quad(at(low, -w, h), at(low, w, h), at(low, w, y), at(low, -w, y), 0xa89d88, .8)
    }
  })
}

// ---- the network on foot ----
// The lanes join the junctions of the streets, so that the way shown on the
// map runs through them. They count as structures, which cars, their markings
// and the patrol cars leave alone.
const feet = new Map();
function footNetwork(lanes) {
  const rows = [...lanes, ...LINKS].map(([kind, ...p]) => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]));
  const foot = (q, a, b) => {
    const u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((q[0] - a[0]) * u + (q[1] - a[1]) * v) / (u * u + v * v || 1)));
    return [hypot(q[0] - a[0] - u * t, q[1] - a[1] - v * t), a[0] + u * t, a[1] + v * t]
  };
  const spurs = [];
  // Ends that stop short of another lane or of a street reach it.
  for (const row of rows) for (const end of [0, row.length - 1]) {
    const q = row[end];
    if (rows.some(r => r.some((o, i) => (r !== row || i !== end) && o[0] === q[0] && o[1] === q[1])) || junctions.has(q[0] + ',' + q[1])) continue;
    let best = null;
    for (const r of rows) if (r !== row) for (let i = 1; i < r.length; i++) {
      const d = foot(q, r[i - 1], r[i]);
      if (d[0] < 3 && (!best || d[0] < best.d)) best = { d: d[0], r, i }
    }
    if (best) best.r.splice(best.i, 0, q)
  }
  // The mapped streets have their own nodes: a short piece goes to the nearest.
  const seen = new Set(rows.flat().map(q => q[0] + ',' + q[1]));
  for (const k of seen) {
    if (junctions.has(k)) continue;
    const q = k.split(',').map(Number);
    let best = null;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of index.get(key(q[0] + i * 48, q[1] + j * 48, 48)) || []) {
      const d = foot(q, [s.x, s.z], [s.X, s.Z]);
      if (d[0] < 3 && (!best || d[0] < best.d)) best = { d: d[0], s }
    }
    if (!best) continue;
    const { s } = best, a = hypot(s.x - q[0], s.z - q[1]), b = hypot(s.X - q[0], s.Z - q[1]);
    if (a < 60) spurs.push([q, [s.x, s.z]]);
    if (b < 60) spurs.push([q, [s.X, s.Z]])
  }
  for (const pts of [...rows, ...spurs]) {
    const route = { id: routes.length, name: '', w: 2.4, length: 0, parts: [], structure: 'foot', foot: true, ring: false, oneWay: false, lanes: 1, urban: true, country: false, phase: 0, path: new Path2D() };
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], [X, Z] = pts[i], d = hypot(X - x, Z - z);
      if (!d) continue;
      const s = { x, z, X, Z, w: route.w, d, dx: (X - x) / d, dz: (Z - z) / d, name: '', route, start: route.length };
      s.left = s.right = null; s.before = route.parts.at(-1) || null; s.after = null;
      if (s.before) s.before.after = s;
      route.length += d;
      route.parts.push(s);
      route.path.moveTo(x, z); route.path.lineTo(X, Z);
      for (const [a, b] of [[x, z], [X, Z]]) {
        const k = a + ',' + b, j = junctions.get(k) || { count: 0, a, b, width: 0, links: [] };
        j.links.push(s); j.count++; j.width = max(j.width, route.w);
        junctions.set(k, j)
      }
      // The search for the nearest street has to know about lanes before they
      // join it: a patrol car would look for a way into one (network.js).
      if (hub.footways) segments.push(s);
      const k = floor(x / 48) + ',' + floor(z / 48);
      if (!feet.has(k)) feet.set(k, new Set());
      feet.get(k).add(route)
    }
    if (!route.parts.length) continue;
    roads.push([route.name, route.w, pts.flat()]);
    routes.push(route)
  }
  // The round map, loaded later, draws the lanes near the player too.
  const wrap = () => {
    const streets = hub.localRoutes;
    if (!streets) return void setTimeout(wrap, 400);
    hub.localRoutes = (x, z, radius) => {
      const near = streets(x, z, radius);
      for (let i = floor((x - radius) / 48) - 1; i <= floor((x + radius) / 48); i++) for (let j = floor((z - radius) / 48) - 1; j <= floor((z + radius) / 48); j++) for (const r of feet.get(i + ',' + j) || []) near.add(r);
      return near
    }
  };
  wrap()
}

export { BLIND, LINKS, footNetwork, openLanes };
