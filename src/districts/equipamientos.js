import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { luck, open, tree } from './campo.js';
import { edgesOf, missing } from './comercios.js';
import { GREY, beam, block, claim, clear, dim, face, lampAt, letters, nave, pipe, settle, tube, yard } from './naves.js';

// Public places of the northern half that the cadastre extract leaves out or
// gives as plain blocks: the municipal sports hall, the ground of La
// Bombonera, playing courts, a few statues and some missing
// buildings. Outlines come from OpenStreetMap, everything else from the PNOA
// orthophoto. Heights, statues and wall colours are approximate.
const near = (x, z, r) => { let best = null; for (const [, q] of buildings) { const c = dim(q), d = hypot(c.x - x, c.z - z); if (d < r && c.area > 90) { r = d; best = q } } return best };
const frame = (x, z, a) => (s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t];
const quadOf = (P, s, t, S, T) => [P(s, t), P(S, t), P(S, T), P(s, T)].flat();
function lines(P, list, w = .1, ink = '#eeece2') { for (const [s, t, S, T] of list) { const d = hypot(S - s, T - t), u = (S - s) / d * w / 2, v = (T - t) / d * w / 2; yard([P(s - v, t + u), P(S - v, T + u), P(S + v, T - u), P(s + v, t - u)].flat(), ink, 2.8) } }
const box = (l, w) => [[-l, -w, l, -w], [l, -w, l, w], [l, w, -l, w], [-l, w, -l, -w]];
const ring = (r, s, e, x = 0, z = 0, n = 12) => Array.from({ length: n }, (_, i) => { const a = s + (e - s) * i / n, b = s + (e - s) * (i + 1) / n; return [x + r * cos(a), z + r * sin(a), x + r * cos(b), z + r * sin(b)] });
function goal(P, s, w, h) { const e = Math.sign(s), g = elevation(...P(s, 0)), A = P(s, -w), B = P(s, w), C = P(s + e * 1.5, -w), D = P(s + e * 1.5, w); for (const q of [A, B]) { pipe([q[0], g - .2, q[1]], [q[0], g + h, q[1]], .07, 0xf4f2ea); solidCircle(q[0], q[1], .15) } pipe([A[0], g + h, A[1]], [B[0], g + h, B[1]], .07, 0xf4f2ea); for (const [q, r] of [[A, C], [B, D]]) pipe([q[0], g + h, q[1]], [r[0], g, r[1]], .04, 0xc9ccc8) }
const mast = (x, z, h) => { const y = elevation(x, z); pipe([x, y - .4, z], [x, y + h, z], .14, GREY); for (const a of [0, PI / 2]) block(x, y + h - .3, z, 1.8, .5, .3, 0xd9dcd8, a); lampAt(x, y + h - .6, z); solidBox(x, z, .4, .4, 0, 'post') };
// Wire fence on posts along a ring, open where a gate is given.
function fence(p, h, gates = [], c = 0x8fa39a) {
  for (const e of edgesOf(p)) for (let s = 0; s < e.d - .5; s += 5) {
    const S = min(e.d, s + 5), A = e.at(s), B = e.at(S), m = e.at((s + S) / 2); if (gates.some(([x, z, r]) => hypot(m[0] - x, m[1] - z) < r)) continue;
    const a = elevation(...A), b = elevation(...B); pipe([A[0], a - .3, A[1]], [A[0], a + h, A[1]], .05, c);
    for (let k = 1; k <= (low ? 2 : 4); k++) { const y = h * k / (low ? 2 : 4); beam([A[0], a + y, A[1]], [B[0], b + y, B[1]], .05, c) }
    solidBox(...m, S - s, .2, e.a, 'wall').rise = h
  }
}
function football(x, z, a, L, W, ink = '#4d7f47', ink2 = '#548a4d') {
  const P = frame(x, z, a), l = L / 2 - 2.5, w = W / 2 - 2.5; yard(quadOf(P, -L / 2, -W / 2, L / 2, W / 2), ink, 2.5); if (ink2) for (let i = 0; i < 12; i += 2) yard(quadOf(P, -L / 2 + i * L / 12, -W / 2, -L / 2 + (i + 1) * L / 12, W / 2), ink2, 2.6);
  lines(P, [...box(l, w), [0, -w, 0, w], ...ring(9, 0, 2 * PI, 0, 0, 24), ...[-1, 1].flatMap(e => [[e * l, -20, e * (l - 16), -20], [e * (l - 16), -20, e * (l - 16), 20], [e * (l - 16), 20, e * l, 20], [e * l, -9, e * (l - 5.5), -9], [e * (l - 5.5), -9, e * (l - 5.5), 9], [e * (l - 5.5), 9, e * l, 9]])], .16); for (const e of [-1, 1]) goal(P, e * l, 3.66, 2.44);
  return P
}
function court(x, z, a, kind, ink) {
  const P = frame(x, z, a), tennis = kind === 'tennis', l = tennis ? 11.9 : 13, w = tennis ? 5.5 : 7; yard(quadOf(P, -l - 3, -w - 1.6, l + 3, w + 1.6), ink, 2.5);
  lines(P, tennis ? [...box(l, w), [-l, -4.1, l, -4.1], [-l, 4.1, l, 4.1], [-6.4, -4.1, -6.4, 4.1], [6.4, -4.1, 6.4, 4.1], [-6.4, 0, 6.4, 0]] : [...box(l, w), [0, -w, 0, w], ...ring(1.8, 0, 2 * PI), ...ring(6, PI / 2, PI * 1.5, l, 0), ...ring(6, -PI / 2, PI / 2, -l, 0)]);
  if (tennis) { const A = P(0, -6), B = P(0, 6), y = elevation(x, z); for (const q of [A, B]) pipe([q[0], y - .3, q[1]], [q[0], y + 1.1, q[1]], .05, 0x3b4a45); for (const h of [.3, .65, 1]) beam([A[0], y + h, A[1]], [B[0], y + h, B[1]], h === 1 ? .08 : .03, 0xe9e8e2); solidBox(x, z, .2, 12, a, 'wall').rise = 1 }
  else for (const e of [-1, 1]) { const q = P(e * (l + .8), 0), v = P(e * (l - .2), 0), y = elevation(...q); pipe([q[0], y - .3, q[1]], [q[0], y + 3.5, q[1]], .08, GREY); pipe([q[0], y + 3.4, q[1]], [v[0], y + 3.3, v[1]], .06, GREY); block(v[0], y + 2.8, v[1], .07, 1.05, 1.8, 0xf1efe6, a); solidCircle(...q, .15) }
}

// ----------------------------------------- the sports hall of San José Artesano
{ // A handball court under a pale blue pyramid, the pool beside it.
  const all = [-1042.4,-1400.8,-1025.2,-1353,-1012.4,-1357.6,-1009.6,-1350,-1020.4,-1346.2,-1010.9,-1319.7,-950.7,-1341.2,-956.8,-1358.3,-947.4,-1361.6,-954.9,-1382.5,-963.9,-1379.3,-969.1,-1393.7,-967.6,-1394.2,-976.1,-1417.8,-993.4,-1411.6,-995.5,-1417.6];
  buildings.push([6, all, 1]); localObstacle(all, 'building', 6).rise = 6; claim(all, 6); const es = edgesOf(all), CREAM = 0xe7dfcd, BLUE = 0x8fb6d8, DEEP = 0x2f5f8f, look = { trim: DEEP, plinth: null, skin: 0, bay: 0, panes: false, doors: false }, { level: L } = nave(all, 6, { ...look, wall: CREAM, roof: 0xa5a199 });
  const hall = [-1042,-1400.6,-995.8,-1417.2,-978.6,-1370,-1025,-1353.2], pool = [-1020.2,-1346,-1010.8,-1320,-951,-1341.4,-960.4,-1367.4];
  localObstacle(hall, 'building', 13).rise = 13;
  const A = nave(hall, 12, { ...look, wall: CREAM, roof: BLUE, level: L }), c = dim(hall); for (const e of edgesOf(hall)) { const o = [e.at(-.6, .6), e.at(e.d + .6, .6)]; face([[o[0][0], A.top + .4, o[0][1]], [o[1][0], A.top + .4, o[1][1]], [c.x, A.top + 5.4, c.z]], BLUE); for (let s = 6; s < e.d; s += 6) { const q = e.at(s, .2); block(q[0], L, q[1], .7, 12, .5, 0xd2c8b4, e.a); const p = e.at(s, .5), t = 1 - Math.abs(s / e.d - .5) * 2; if (!low) beam([p[0], A.top + .5, p[1]], [p[0] + (c.x - p[0]) * t * .98, A.top + .5 + 5 * t, p[1] + (c.z - p[1]) * t * .98], .16, 0x7fa6c8) } const m = e.at(e.d / 2, .1); block(m[0], L + 8.4, m[1], e.d - 1, 2, .14, 0x56707c, e.a, .25) }
  const B = nave(pool, 7.6, { ...look, wall: CREAM, roof: BLUE, level: L, bay: 40, rise: 2.4 }); for (const e of edgesOf(pool)) if (e.d > 40) { const m = e.at(e.d / 2, .1); block(m[0], L + 2.4, m[1], e.d - 4, 3.6, .14, 0x6a8f9c, e.a, .3); for (let s = 4; s < e.d - 2; s += 4) { const q = e.at(s, .2); block(q[0], L + 2.4, q[1], .2, 3.6, .2, 0xe9e6dc, e.a) } }
  { const x = -962.4, z = -1369.6, n = 6, g = L; tube(x, g + 5.9, z, 10, 9.4, 2, 0xdcd4c2, n); tube(x, g + 7.9, z, 9.8, .3, 2.6, BLUE, n) }
  // The way in, on the corner towards the avenue.
  const f = es.filter(e => e.d > 15 && e.mx > -962).sort((a, b) => b.mx - a.mx)[0], m = f.at(f.d / 2, 2.2), y = elevation(...f.at(f.d / 2, 5)); block(m[0], y + 3.6, m[1], 16, .5, 4.6, DEEP, f.a); const g = f.at(f.d / 2, .14); block(g[0], y, g[1], 12, 3.2, .2, 0x3d5a62, f.a, .35); for (const s of [-7, 7]) { const q = f.at(f.d / 2 + s, 4); block(q[0], y - .5, q[1], .4, 4.2, .4, 0xe9e6dc, f.a); solidBox(...q, .4, .4, f.a, 'post') }
  { const q = f.at(f.d / 2, 4.58); letters('PABELLÓN CIUDAD DE ALGECIRAS', q[0], y + 4.2, q[1], f.nx, f.nz, 15, 1.4, '#24507c') } for (const s of [-4, 4]) { const q = f.at(f.d / 2 + s, 2.4); lampAt(q[0], y + 3.4, q[1]) }
  const a = -.36 + PI / 2; for (const [x, z] of [[-1034.6, -1425.2], [-1023.6, -1430.2], [-1012.6, -1435.2], [-1001, -1440]]) court(x, z, a - .06, 'tennis', '#5e7f5c'); court(-986.5, -1449, a - .06, 'basket', '#5f8468');
  for (const [x, z] of [[-1052,-1382],[-1056,-1396],[-1046,-1414],[-1050,-1366],[-1040,-1352],[-1036,-1338],[-1028,-1326],[-944,-1398],[-938,-1384],[-934,-1372],[-950,-1404],[-958,-1416],[-938,-1410],[-962,-1430],[-930,-1398],[-1062,-1410],[-934,-1352]]) if (open(x, z, 1, 1.4)) tree(x, z, luck(x, z) < .4 ? 'pine' : 'grove', luck(z, x))
}

// ------------------------------------------------------------ football ground
{ // La Bombonera, which the extract gives as a building the size of the pitch.
  const p = near(-1933, -1986, 14); if (p) clear(p);
  const a = atan2(22.2, 83.3), P = football(-1932, -1985.6, a, 86, 56, '#39513f', '#3e5845'); fence(quadOf(P, -44.5, -29.5, 44.5, 34), 3, [[...P(20, 34), 6], [...P(-30, 34), 5]]);
  const m = P(6, 31.4), y = elevation(...m); for (let k = 0; k < 4; k++) { const q = P(6, 30.6 + k * .8); block(q[0], elevation(...q) - .6, q[1], 34, 1 + k * .42, .85, 0xb9b5a8, a) } solidBox(...m, 34, 3.4, a, 'wall').rise = 1.6;
  for (const s of [-8, 0, 8, 16, 22]) { const q = P(s, 33); pipe([q[0], y, q[1]], [q[0], y + 4.4, q[1]], .09, 0xd9dcd8) } { const q = P(7, 31.4); block(q[0], y + 4.4, q[1], 34, .16, 4.4, 0x3d78ad, a) }
  for (const s of [-40, 40]) for (const t of [-31, 31]) { const q = P(s, t); if (open(q[0], q[1], .4, .6)) mast(q[0], q[1], 15) }
  for (const [s, t] of [[-28, -28], [28, -28]]) { const q = P(s, t); block(q[0], elevation(...q), q[1], 6, 1.9, 1.4, 0x4a7fae, a); solidBox(...q, 6, 1.4, a, 'wall') }
  const g = P(20, 34.4); letters('CAMPO MUNICIPAL LA BOMBONERA', g[0], elevation(...g) + 3.1, g[1], -sin(a), cos(a), 12, 1.1, '#f4f2ea', '#24507c')
}
for (const [x, z, a, ink] of [[-1666, -857, 1.71, '#7fa0b8'], [-1685, -841, .14, '#7fa0b8']]) { const p = near(x, z, 10); if (p) { clear(p); yard(p, '#8ea6b4', 2.4) } court(x, z, a, 'basket', ink) }

// -------------------------------------------------------- buildings left out
missing([-1293.3,-2666.5,-1271.2,-2664.2,-1270.7,-2669,-1248.2,-2666.6,-1253.1,-2621.5,-1299.6,-2626.4,-1297.2,-2649.2,-1295.1,-2648.9], 7, { roof: 0xd9d0b8, bay: 24, trim: 0xb9b09a }, 0);
missing([-1403.1,-2841.5,-1442.9,-2840.4,-1466.5,-2863.4,-1446.4,-2883.8], 6.4, { roof: 0xc9c4b4, bay: 14 }, 0);
missing([-1187.1,-1837.3,-1128.8,-1817,-1118.1,-1848.4,-1141.1,-1856.5,-1144.1,-1848.8,-1159.6,-1854.3,-1157.2,-1861.3,-1181.3,-1870.6,-1190.1,-1844], 6.8, { wall: 0xb9765a, roof: 0xa8705c, trim: 0xe6decb });
missing([-2223.5,-1389,-2274.8,-1332.3,-2264.1,-1322.7,-2255.2,-1332.5,-2248.6,-1326.6,-2244.8,-1330.8,-2251.1,-1336.4,-2242.1,-1346.4,-2236.3,-1341.2,-2232,-1345.9,-2238.8,-1352,-2228.9,-1363,-2222.4,-1357.1,-2218.1,-1361.8,-2224.9,-1367.9,-2220,-1373.3,-2213.1,-1367.2,-2206.9,-1374.1], 6.8, { wall: 0xe7dcc4, trim: 0x8c4a35 });
missing([-2285.3,-1317.9,-2261.9,-1279.5,-2243.1,-1290,-2260.3,-1316.8,-2264.1,-1322.7,-2274.8,-1332.3], 6.8, { wall: 0xe7dcc4, trim: 0x8c4a35 });
for (const p of [[-590.3,-3820,-533,-3816.5,-534,-3800.6,-591.3,-3804.1], [-519.1,-3806.3,-529.7,-3811.4,-504.4,-3863.1,-493.8,-3858], [-588.4,-3838.1,-542.3,-3834.9,-543.2,-3822.7,-589.3,-3825.9], [-539,-3830.6,-522.1,-3864.2,-511.4,-3858.8,-528.3,-3825.2]]) missing(p, 6.6, { wall: 0xf1ece0, trim: 0xa8705c });
missing([-2393.5,-1481.3,-2375.4,-1501.7,-2366.2,-1500.6,-2354.7,-1490.6,-2355.3,-1484.1,-2373.3,-1463.6], 4.6, { wall: 0xe6dcc6, trim: 0x2f6b50 });
missing([-1322.2,-594.2,-1315.4,-610.6,-1311.1,-608.8,-1309.6,-613,-1306.8,-612.2,-1308,-607.9,-1306.7,-603.4,-1302.5,-604.4,-1292.2,-578.8,-1301.4,-574.5,-1307.2,-589.9,-1313.5,-592.8,-1320.7,-589.9], 6.8, { wall: 0xe9dfca, trim: 0x2f6b50 });
missing([-1020.2,-799.1,-1005.9,-804.6,-1002.5,-795.7,-1003.3,-795.4,-1000.9,-789.4,-1000.3,-789.6,-997,-781.3,-1011.2,-775.9], 16, { wall: 0xb06a4f, roof: 0xb0604c, trim: 0xe9e2d2 });
missing([-1004.5,-757.2,-990.4,-762.4,-987.2,-753.9,-988.1,-753.5,-986,-747.9,-985,-748.3,-981.6,-739.2,-995.9,-734], 16, { wall: 0xb06a4f, roof: 0xe4e1d6, trim: 0xe9e2d2 });
missing([-591.6,-3151.5,-577.8,-3151.9,-576.8,-3121.1,-590.7,-3120.7], 6.8, { wall: 0xf1ece0, roof: 0x9a6a4c, trim: 0x9a6a4c });

// ------------------------------------------------------------- wooded parks
// Pines and broad-leaved trees where the orthophoto shows a canopy and the map
// had a bare lawn: trees, share of pines, outline of the park.
for (const [n, pines, p] of [
  [64, 0.85, [-789,-1729,-785,-1732,-780,-1736,-775,-1741,-770,-1742,-762,-1739,-753,-1730,-740,-1714,-734,-1704,-727,-1690,-723,-1670,-718,-1646,-702,-1564,-692,-1502,-691,-1481,-691,-1473,-694,-1469,-709,-1468,-722,-1471,-736,-1490,-753,-1531,-761,-1558,-787,-1694,-792,-1712,-792,-1718,-791,-1723]],
  [30, 0.6, [-857,-2735,-841,-2791,-837,-2832,-834,-2836,-794,-2832,-763,-2823,-734,-2806,-710,-2787,-689,-2761,-677,-2735,-712,-2748,-744,-2744,-766,-2705,-802,-2723,-821,-2729,-841,-2733]],
  [30, 0.7, [-934,-2575,-936,-2576,-937,-2580,-938,-2586,-937,-2588,-913,-2620,-883,-2669,-868,-2702,-861,-2723,-838,-2723,-801,-2714,-780,-2703,-768,-2698,-802,-2636,-824,-2606,-858,-2564,-867,-2567,-875,-2567,-881,-2565,-886,-2562,-890,-2558,-892,-2556]],
  [26, 0.3, [-1175,-2429,-1107,-2425,-1099,-2570,-1111,-2572,-1135,-2580,-1141,-2582,-1159,-2586,-1163,-2581,-1172,-2560,-1174,-2545,-1174,-2524,-1177,-2458,-1178,-2430]],
  [14, 0.2, [-750,-2066,-756,-2073,-762,-2121,-734,-2124,-723,-2118,-715,-2106,-710,-2091,-711,-2052,-713,-2024,-725,-2025,-724,-2039,-729,-2039,-727,-2065]],
  [30, 0.1, [-1045,-1978,-1046,-1923,-1033,-1914,-995,-1913,-995,-1887,-952,-1885,-951,-1854,-937,-1854,-937,-1825,-921,-1822,-915,-1871,-940,-1872,-936,-1924,-904,-1924,-900,-1986,-960,-1989,-970,-1975,-998,-1976,-1029,-1977]],
  [14, 0.3, [-907,-1340,-894,-1306,-809,-1337,-825,-1376,-848,-1365]],
  [14, 0.6, [-2430,-1581,-2490,-1634,-2556,-1561,-2496,-1508,-2490,-1515,-2476,-1531,-2463,-1545,-2454,-1555,-2446,-1564]]]) {
  const xs = p.filter((_, i) => !(i % 2)), zs = p.filter((_, i) => i % 2), x0 = min(...xs), z0 = min(...zs), w = max(...xs) - x0, h = max(...zs) - z0, set = [];
  for (let i = 0; i < n * 9 && set.length < (low ? n / 2 : n); i++) { const x = x0 + w * luck(i, x0), z = z0 + h * luck(z0, i + 7); if (insideRing(x, z, p) && open(x, z, 1.2, 2.2) && set.every(q => hypot(q[0] - x, q[1] - z) > 6.5)) { set.push([x, z]); tree(x, z, luck(x, z) < pines ? 'pine' : 'grove', luck(z, x)) } }
}
// The semicircle of old trees round the fountain of the Virgin of La Palma.
for (let i = 0; i < 9; i++) { const a = PI * (1.02 + i * .12), x = -1564.6 + 13.5 * cos(a), z = -671 + 13.5 * sin(a); if (open(x, z, .8, 1)) tree(x, z, 'grove', .8) }

// --------------------------------------------------------------------- statues
// Robed figure on a stone pedestal. Shapes are generic, not copies of the works.
function statue(x, z, a, h = 2.4, c = 0xe9e6dc, base = 1.8) {
  if (!open(x, z, .9, .5)) return; const y = elevation(x, z), k = h / 2.4, P = frame(x, z, a), B = y + base;
  block(x, y - .4, z, 2.2, .75, 2.2, 0xb3aa98, a); block(x, y + .35, z, 1.2, base - .35, 1.2, 0xcfc6b2, a); tube(x, B, z, .46 * k, .26 * k, 1.5 * k, c, 9); tube(x, B + 1.5 * k, z, .3 * k, .16 * k, .42 * k, c, 9); tube(x, B + 1.92 * k, z, .17 * k, .15 * k, .3 * k, c, 9);
  for (const s of [-1, 1]) { const S = P(s * .28 * k, 0), E = P(s * .2 * k, .36 * k); pipe([S[0], B + 1.8 * k, S[1]], [E[0], B + 1.35 * k, E[1]], .09 * k, c) } tube(x, B + 2.24 * k, z, .2 * k, .24 * k, .14 * k, 0xc9a54a, 8); solidBox(x, z, 2.2, 2.2, a, 'wall').rise = base; lampAt(...(q => [q[0], y + .4, q[1]])(P(0, 1.3)))
}
statue(-1098, -128, 0); statue(-1565, -674, PI, 2.4, 0xe9e6dc, 2.2); statue(-912, -332, PI, 2, 0xe9e6dc, 1.4);
{ // Monument to the kite (pandero) in its roundabout: a low arch, a child and two kites.
  const x = -1424.5, z = -1018.6, a = -.12, y = elevation(x, z), P = frame(x, z, a), BRONZE = 0x6b5a3c;
  yard(quadOf(P, -4, -2, 4, 2), '#b9b2a2', 2.6); block(x, y - .3, z, 6.4, .8, 2, 0xc3baa6, a); block(...(q => [q[0], y + .5, q[1]])(P(0, -.4)), 5, 1.1, .6, 0xd8cfba, a);
  for (const [s, k] of [[-1.6, 1], [1.4, .8]]) { const q = P(s, .4), B = y + .5; for (const e of [-.12, .12]) { const f = P(s + e * k, .4); pipe([f[0], B, f[1]], [f[0], B + .7 * k, f[1]], .08 * k, BRONZE) } tube(q[0], B + .7 * k, q[1], .2 * k, .17 * k, .55 * k, BRONZE, 8); tube(q[0], B + 1.3 * k, q[1], .13 * k, .12 * k, .24 * k, BRONZE, 8);
    const K = P(s + 1.5, -.8), H = B + 5.4 * k, f = P(s + .3, .5); pipe([q[0], B + 1.15 * k, q[1]], [f[0], B + 1.6 * k, f[1]], .06, BRONZE); pipe([f[0], B + 1.6 * k, f[1]], [K[0], H, K[1]], .035, 0x4a4a46);
    const six = r => Array.from({ length: 6 }, (_, i) => { const t = i * PI / 3, u = P(s + 1.5 + r * cos(t), -.8); return [u[0], H + r * sin(t), u[1]] }), R = six(.95 * k), C = [0xc8372d, 0xe8b93a, 0x2f6fa8]; for (let i = 0; i < 6; i++) face([[K[0], H, K[1]], R[i], R[(i + 1) % 6]], C[i % 3]);
    for (let i = 0; i < 5; i++) { const u = P(s + 1.5 + sin(i) * .25, -.8); block(u[0], H - 1.4 * k - i * .42, u[1], .3, .16, .06, C[i % 3], a) } }
  solidBox(x, z, 6.4, 2, a, 'wall')
}
settle();
