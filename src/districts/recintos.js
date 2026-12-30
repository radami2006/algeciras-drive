import { register } from '../core/hub.js';
import { PI } from '../core/network.js';
import { quad } from '../scene/world.js';
import { along, buried, bushAt, fence, floorOf, kerb, light, openFronts, palmAt, track, treeAt } from './surkit.js';
import { bench, fountain, luck, roadGap, site } from './campo.js';
register({ get recintos() { return recintos } });

// Walls of the schools, parks and squares of southern Algeciras. Outlines:
// OpenStreetMap (ODbL), checked on the PNOA orthophoto (IGN, CC BY 4.0).
// Materials, colours and furniture: by eye from Google Street View (2024 to
// 2026). Heights, the number of bars and the kind of each tree are approximate.

// What each quarter closes its plots with.
const OCHRE = 0xdba94c, CREAM = 0xd9c9a3, BLUE = 0x7288a0, CLAY = 0xdc9468, WHITE = 0xf2f0e9, IRON = 0x2e3230, GREEN = 0x2c6a4b;
const W = {
  ochre: { h: 1.5, t: .24, k: OCHRE, base: [.3, 0xb98a3a] }, ochreLow: { h: .6, t: .3, k: OCHRE, cap: [0xc79640, .04, .08] },
  lattice: { h: 1.35, t: .24, k: OCHRE, base: [.3, 0xb98a3a], lat: [.36, 0xf4f1ea], cap: [0xe9e4d8, .0, .04] },
  balusters: { h: .55, t: .24, k: CREAM, cap: [0xeee6d3, .04, .08], bars: [.62, 0xf1ebdc, .19], rails: [[.78, .16]], rail: 0xefe7d5, pier: [2, .42, .84, CREAM], step: 2 },
  blue: { h: .9, t: .26, k: BLUE, bars: [1.35, 0xeef0f0, .12], pier: [1, .4, 1.5, BLUE], step: 3.2 },
  clay: { h: .95, t: .24, k: CLAY, mesh: 1.75, post: [0x8f9694, 1, .06], rails: [[.62, .04], [1.2, .04]], rail: 0xa9aeab, pier: [1, .4, 1.85, CLAY], step: 3.1 },
  panels: { h: 1.05, t: .24, k: 0xe9e5da, mesh: 1.25, post: [0x33373a, 1, .07], rails: [[1.25, .05], [.06, .05]], rail: 0x33373a, pier: [1, .3, 1.3, 0xefece2], step: 3 },
  iron: { h: .22, t: .26, k: 0xb8b0a0, bars: [1.25, IRON, .15], post: [IRON, 1, .06], step: 2.4 },
  green: { h: .4, t: .22, k: 0xbab3a4, mesh: 1.7, post: [GREEN, 1, .06], step: 2.6 }, white: { h: 2, t: .22, k: WHITE, base: [.35, 0xa9a59a] },
  plaster: { h: 2.3, t: .24, k: 0xe5dcc6, base: [.4, 0x9c9484] }, stone: { h: .55, t: .35, k: 0xcfc3a8, cap: [0xb8ab8f, .05, .09] },
  old: { h: 3.6, t: .4, k: 0xd8cfbd, base: [1.1, 0xab9778], cap: [0x9b7a5c, .08, .12] }
};
const put = (line, kind, more) => fence(line, more ? { ...W[kind], ...more } : W[kind]);

openFronts.push([-45, 2270, 20, 2400]);

// ------------------------------------------------------------ El Saladillo
// Instituto El Saladillo and, across the street, instituto García Lorca: apricot
// pillars and steel mesh, with the blue wall of the second towards its courts.
put([-970.3, 877.7, -973.8, 887.4, -881.9, 924, -917.7, 1032.7, -1018.1, 998.4, -1020.3, 993.5, -1020.9, 988.2, -1013.5, 973.5, -1015, 970.5, -1004.2, 940.1], 'clay');
put([-1000.8, 939.1, -999.3, 934.7, -1000.7, 931.8, -984.3, 883, -978.9, 878.5, -970.3, 877.7], 'clay');
put([-1021.5, 1011.1, -884.8, 1057, -882.8, 1058.4, -880.8, 1062.7, -880.9, 1065.1, -904.5, 1119.5, -907.2, 1121.4, -910.4, 1121.5, -952, 1107.6], 'clay');
put([-952, 1107.6, -1045.6, 1076.4, -1048.4, 1072.8, -1049, 1068.3, -1030, 1015.7, -1026.5, 1012, -1021.5, 1011.1], 'blue');
// The store of calle Reyes Católicos: a long white wall with a red and a green band.
{
  const nodes = fence([-758, 947.4, -708.4, 953, -707.4, 930, -710, 902], { h: 2.7, t: .24, k: 0xf3f3f1, smooth: 5 });
  for (let i = 0; i + 1 < nodes.length; i++) {
    const p = nodes[i], q = nodes[i + 1];
    if ([0, .33, .67, 1].some(t => roadGap(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t) < .25)) continue;
    site((p.x + q.x) / 2, (p.z + q.z) / 2, () => { for (const [y, h, c] of [[2.2, .3, 0xc2403c], [1.62, .26, 0x2f7048]]) for (const s of [-.135, .135]) quad([p.x + p.nx * s, p.h + y, p.z + p.nz * s], [q.x + q.nx * s, q.h + y, q.z + q.nz * s], [q.x + q.nx * s, q.h + y + h, q.z + q.nz * s], [p.x + p.nx * s, p.h + y + h, p.z + p.nz * s], c) })
  }
}
// Plaza Filántropa Emilia de Gamir: worn setts, ochre kerbs round its trees.
const GAMIR = [-752.5, 902.7, -753.2, 900.5, -755, 899.2, -767.3, 896.5, -769.8, 896.6, -771.9, 898.1, -775.5, 909.9, -774.3, 911.4, -762.3, 917.7, -760.1, 917.6, -759, 917.1, -752.5, 902.7];
floorOf(GAMIR, 'grey', { order: 7.1, turn: .4, edge: '#c79a4a', wide: .4 });
for (const [x, z, r] of [[-769, 900.5, 3.4], [-770.6, 908.4, 3], [-762, 912.4, 3.6], [-757, 903.4, 3.2]]) {
  kerb(Array.from({ length: 9 }, (_, i) => [x + 1.3 * Math.cos(i * PI / 4), z + 1.3 * Math.sin(i * PI / 4)]).flat(), 0xc79a4a, .34, .26); treeAt(x, z, r, 7.4, 1, 1)
}
bench(-764, 904, 1.2); bench(-761.5, 907.6, -1.9);
// The hill of the Pomponio Mela park: lamps along its walks, and its round.
const HILL = [[-895.2, 1123.4, -879.1, 1133.5, -865.3, 1135, -837.5, 1146.4, -785.4, 1161.5, -720.7, 1156.4], [-777.1, 1160.8, -753.8, 1143.8, -737.7, 1126.7, -730, 1115.5], [-789.2, 1109.7, -779.5, 1108.7, -768.9, 1105.3, -748.1, 1101.2], [-791, 1140.2, -778.9, 1137, -768.7, 1126.9, -768.9, 1105.3], [-827.1, 1149.4, -820.3, 1134.4, -800.4, 1121.3]];
for (const p of HILL) { track(p, 2.8, '#b5ab9b', { order: 7.2, edge: '#9b9080' }); for (const [x, z, a] of along(p, 24, 8, 2.2)) light(x, z, 'arm', a, 6); for (const [x, z, a] of along(p, 38, 20, -2.1)) if (roadGap(x, z) > 1.6) bench(x, z, a) }
floorOf(Array.from({ length: 20 }, (_, i) => [-797.6 + 10 * Math.cos(i * PI / 10), 1112.2 + 10 * Math.sin(i * PI / 10)]).flat(), '#b5ab9b', { order: 7.25, edge: '#9b9080' });
buried.push([-900, 1090, -640, 1240]);
// Entre dos Aguas, with its orchard, and the wall of CEIP Gloria Fuertes.
put([-690.8, 1331.2, -636.7, 1345.8, -638.2, 1349.8, -631.5, 1352.4, -624.8, 1399.9, -621.2, 1420.1, -624.1, 1430.5, -656.2, 1431.9, -658.2, 1434.1, -722.3, 1437, -732.6, 1369.8, -720, 1370.2, -703.2, 1374.4], 'green');
put([-741, 1318, -693, 1336], 'green');

// ---------------------------------------------------------------- La Piñera
// CEIP Andalucía: mesh frames towards calle Iro, a blind limed wall towards Espíritu Santo.
put([-1267.6, 760.2, -1238.8, 825.3, -1204.6, 851.3, -1181.3, 859.2, -1138.5, 734.7], 'panels');
put([-1138.5, 734.7, -1169, 722.2, -1173, 722.3, -1267.6, 760.2], 'white', { h: 2.1, k: 0xe6e2d6, mesh: 1.2, post: [GREEN, 2, .07] });
// The green wall of calle Agustín Moriche, under the slope of the football ground.
put([-1497, 1207, -1520, 1238, -1548, 1273, -1567, 1297, -1592, 1330], 'white', { h: 1.2, t: .4, k: 0x557f45, base: null });
// The court of calle Espíritu Santo and its rail.
put([-1396, 789, -1352, 771], 'iron', { h: 0, bars: null, rails: [[1, .06], [.55, .05]], rail: 0x4a4038, post: [0x4a4038, 1, .06], step: 2 });
// The old gaol beside the CEIP Virgen del Pilar keeps its high wall.
put([-991.2, 757.4, -1052, 737.6, -1046, 716, -1027, 667.4, -1022, 671, -955, 691, -962, 716, -978, 757, -991.2, 757.4], 'old');
put([-1050.1, 695.7, -1056.5, 715.9, -1055.6, 716.2, -1062.5, 733.5, -1065, 737.4, -1073.9, 734.6, -1105.6, 717.6, -1114.8, 714, -1111.7, 705.1, -1109.8, 705.7, -1099.4, 674.6], 'ochre', { bars: [.9, IRON, .16] });
// The park of calle Segre: a retaining wall towards calle Andalucía, lawn and lamps.
put([-1299, 528, -1287, 519.6, -1262, 518.4, -1254, 526], 'ochreLow', { h: 1, t: .35 });
put([-1303, 536, -1290, 566, -1268, 603, -1252, 634, -1232, 668, -1222, 673.5], 'stone', { h: .4 });
for (const p of [[-1252.7, 598.1, -1252.1, 578.2, -1266.7, 557.9, -1286.6, 536.4, -1291.6, 527.8], [-1202.5, 672.2, -1180.2, 657.5, -1163.4, 653.2, -1154.2, 634.1, -1137, 607.1, -1125.2, 601.9], [-1183.6, 659.4, -1215, 652.7, -1234.5, 659.1]]) for (const [x, z, a] of along(p, 22, 6, 1.8)) light(x, z, 'arm', a, 6.4);

// ------------------------------------------------------------- La Bajadilla
// Avenida Agua Marina: the long wall of cream block under wire, round the school.
put([-1348, 143.6, -1322, 164, -1302, 181.6, -1286, 198.6], 'plaster', { h: 2.4, k: 0xeadfc2, base: [.8, 0xe0cda4], mesh: 1.1, post: [GREEN, 2, .07], step: 2.8 });
put([-1356, 98, -1329, 113, -1339, 138], 'plaster', { h: 1.7, k: 0xc9bda6 });
put([-1424, 874, -1408, 877.4, -1386, 878.4, -1368, 879], 'plaster', { h: 1, k: 0xa79c8c, base: null });
put([-1452, 903, -1430, 906.6, -1402, 921, -1380, 934], 'ochre', { h: 1.5, k: 0xc99a44 });

// --------------------------------------------------------------- Los Pastores
put([-1766, 2085, -1756, 2058, -1700, 2068, -1668, 2098], 'ochre', { base: [.3, 0xb0503a], cap: [0xb0503a, .03, .1] });
// The playground of calle Los Albañiles under its rubber trees.
floorOf([-1629, 1888, -1600, 1880, -1594, 1902, -1622, 1910], 'concrete', { order: 7.1 });
put([-1597, 1876, -1592, 1902, -1622, 1912], 'iron', { h: .5, k: 0xb58a6a });

// ------------------------------------------------------------- Sotorrebolo
// Two linear parks with a walk down the middle, and the round square between.
for (const p of [[-1109.9, 2455.5, -1062, 2420.4], [-1052, 2413, -975, 2356.1], [-877, 2282.3, -960.3, 2343.3]]) { track(p, 2.4, '#c7b795', { order: 7.2 }); for (const [x, z, a] of along(p, 21, 6, 2)) light(x, z, 'arm', a, 5.6); for (const [x, z, a] of along(p, 27, 14, -1.9)) if (roadGap(x, z) > 1.6) bench(x, z, a) }
for (const [x, z] of [[-1096, 2432], [-1091, 2436.5], [-1087, 2430], [-1100, 2438], [-1074, 2425], [-1012, 2369], [-944, 2322], [-938, 2318]]) palmAt(x, z, 4.6 + 2 * luck(x, z));
put([-1066.9, 2406.2, -996.9, 2353.7], 'stone', { h: .16, t: .2, cap: null });
buried.push([-1360, 1900, -840, 2480]);
// The wire of the estate above calle Torre Bahía, over a cream plinth.
put([-1222, 2196, -1240, 2212, -1262, 2232], 'iron', { h: .7, k: 0xeadfc6, bars: [1.2, 0xeceae2, .15], post: [0xeceae2, 1, .06] });
put([-1161, 1985, -1207, 1931, -1290, 1957], 'green', { h: .3 });

// -------------------------------------------------- San García and La Juliana
// Colegio Montecalpe: ochre wall with white lattice, black railings to the west.
put([-503.5, 2434.6, -455, 2418.4, -400.8, 2399.6], 'lattice');
put([-505, 2443.6, -515.1, 2611.3, -415.3, 2617.2], 'ochre', { h: 1.1, bars: [1.2, IRON, .16], post: [IRON, 1, .07], step: 2.8 });
put([-415.3, 2617.2, -400.8, 2399.6], 'ochre');
// The walk between calle La Carpa and calle Fragata, its lawns and balustrade.
const CARPA = [-519, 2684.6, -258.1, 2700, -248.1, 2709.7, -228, 2737.2];
track(CARPA, 3.4, '#c9bb9c', { order: 7.3, edge: '#a99c82' }); track([-609.5, 2679.6, -533, 2683.6], 3.4, '#c9bb9c', { order: 7.3, edge: '#a99c82' });
track([-228, 2737.2, -221.5, 2669.9, -213.3, 2647], 2.6, '#c9bb9c', { order: 7.3 });
put([-518.2, 2679.4, -450.7, 2679.4, -378.6, 2684.5, -299.7, 2688.6, -231, 2692.8], 'balusters');
put([-517, 2629.6, -450, 2633.4, -451.2, 2678], 'balusters');
put([-518.4, 2623.4, -454, 2627], 'stone', { h: .7, k: 0xe6dcc4 });
for (const s of [-1, 1]) for (const [x, z] of along([-515, 2684.8, -262, 2699.8], 12.5, 5 + s * 2, s * 4.2)) treeAt(x, z, 1.4 + .7 * luck(x, z), 3.6 + 1.6 * luck(z, x), 1, 1);
for (const [x, z, a] of along(CARPA, 26, 9, 2.3)) light(x, z, 'arm', a, 5.4);
for (const [x, z, a] of along(CARPA, 44, 24, -2.2)) bench(x, z, a);
// Plaza de Ceuta: ochre kerb wall, black railings, a fountain among tipu trees.
floorOf([-157.9, 2355.8, -194.7, 2354.3, -193.4, 2325.6, -154.4, 2312.4], 'slab', { order: 7.1, turn: .1 });
floorOf([-191.5, 2351, -191, 2328, -183, 2325, -182, 2351], 'lawn', { order: 7.15, edge: '#c79a4a' }); floorOf([-160, 2352, -158, 2317.4, -167, 2320.4, -168.6, 2352], 'lawn', { order: 7.15, edge: '#c79a4a' });
put([-168, 2316.9, -154.4, 2312.4, -157.2, 2347], 'ochreLow'); put([-194.4, 2351, -193.4, 2325.6, -174, 2319], 'green', { h: .25, mesh: 1.2 });
fountain(-176, 2333, 2.4);
for (const [x, z, r] of [[-187, 2331, 4], [-186, 2345, 3.6], [-163, 2323, 4.4], [-163.5, 2341, 3.8]]) treeAt(x, z, r, 8.4, 1, 1);
for (const [x, z, a] of [[-180.6, 2329, .3], [-171, 2329.4, 2.8], [-180.4, 2340, -.3]]) bench(x, z, a);
// The hillside park of calle Santa Teresa Jornet.
for (const p of [[-630.8, 2278.5, -618.5, 2282.3, -591.7, 2274], [-626.8, 2270.4, -559.7, 2294.7], [-670.7, 2312.6, -583.8, 2325.7, -578.6, 2322.7, -559.1, 2299.7], [-554.2, 2293.5, -532.6, 2263.6]]) { track(p, 2.2, '#c2b393', { order: 7.2 }); for (const [x, z, a] of along(p, 24, 7, 1.8)) light(x, z, 'arm', a, 5.6) }
floorOf(Array.from({ length: 16 }, (_, i) => [-556.2 + 4.6 * Math.cos(i * PI / 8), 2296.8 + 4.6 * Math.sin(i * PI / 8)]).flat(), 'slab', { order: 7.3 });
// CEIP San García, CEIP Caetaria and the private school of San García.
put([-984.4, 2638.3, -889.7, 2769.4, -788, 2696.5, -882.7, 2565.4, -984.4, 2638.3], 'ochre', { h: .9, mesh: 1.3, post: [GREEN, 1, .06], step: 2.8 });
// Polideportivo El Loren stands over the yellow wall of the car park next door,
// and the bays on the deck have a parapet with globe lamps.
put([-4.5, 2464, -.5, 2402, -14, 2397, -70, 2388.6], 'white', { h: 2.7, k: 0xe9b93a, base: [.4, 0x3f6a4a] }); put([-70, 2388.6, -88, 2456, -55, 2461, -4.5, 2464], 'white', { h: 1.3, k: 0xe9b93a, mesh: 1.4, post: [GREEN, 1, .07], base: [.3, 0x3f6a4a] });
put([-41.4, 2302.4, -39.4, 2284.6, -34, 2281.4, -5, 2275.4], 'ochre', { h: 1.1 }); put([-41.4, 2302.4, -12, 2310], 'ochre', { h: 1.1 });
for (const [x, z] of [[-38.4, 2301], [-24.5, 2304.6], [-36, 2284], [-20, 2280.4], [-7, 2277.6], [-1, 2338], [-6.5, 2372]]) light(x, z, 'globe');
// The grove of washingtonias over the lawn of avenida 28 de Febrero.
for (const [x, z] of [[-349, 2352], [-345, 2345], [-338, 2350.5], [-336, 2341], [-329, 2347], [-327, 2337], [-321, 2345], [-318, 2334.5], [-313, 2342.5], [-343, 2336], [-333, 2331], [-325, 2328.5]]) palmAt(x, z, 8 + 6 * luck(x, z));
floorOf([-352, 2356, -308, 2345.6, -308.6, 2341.6, -352.6, 2351.6], 'lawn', { order: 7.05 });
for (const [x, z] of [[-157.6, 2316], [-160, 2318.4], [-157.4, 2319.4], [-162.4, 2316.6], [-160.2, 2322]]) palmAt(x, z, 7 + 3 * luck(x, z));
// The white mesh of the supermarket of calle Deimos.
put([-236, 1588.6, -163.4, 1577.4], 'iron', { h: .25, k: 0xcfcabd, bars: null, mesh: 1.5, post: [0xe6e7e4, 1, .06], step: 2.8 });
put([93.4, 2399, 172, 2403.4], 'green', { hedge: [2.5, .5] });

// --------------------------------------------------- El Rodeo and the marina
put([-303, 1737, -258, 1717, -233, 1709, -228, 1716], 'green'); put([-264.3, 1612.9, -255.4, 1643, -246, 1672, -236, 1700], 'green');
// The red hedge along the bays of the N-350.
fence([-177, 1529.6, -169, 1540.4, -160.6, 1551.4], { hedge: [1.1, .5], stop: false });
// The painted playground by the marina road.
const PLAY = [40, 1480.4, 78.6, 1480.4, 77.6, 1495.4, 41.4, 1489.6];
floorOf(PLAY, '#b99a86', { order: 7.6, edge: '#8f8a80' });
for (const [x, z, r, c] of [[46, 1484, 3, '#c97a5a'], [56, 1485.6, 3.4, '#8fa7b4'], [66, 1487, 3.2, '#c97a5a'], [73, 1488, 2.6, '#d2b25e'], [51, 1488, 2, '#d2b25e'], [61, 1482.6, 1.8, '#7f9f8a']]) floorOf(Array.from({ length: 16 }, (_, i) => [x + r * Math.cos(i * PI / 8), z + r * .7 * Math.sin(i * PI / 8)]).flat(), c, { order: 7.7 });
put([39.4, 1479.6, 79.4, 1479.6], 'iron', { h: 0, bars: [1.05, 0x3f7f9a, .14] });

// ----------------------------------------------------------------- Getares
put([-985.5, 3099.5, -926.7, 3056.6], 'white', { h: 1.2, bars: [1, 0xe8e8e2, .15] });
// The strip of lawn between the car park and calle Playa Algetares: green wire.
const STRIP = [-469, 3292, -443, 3330, -412.5, 3374, -380, 3424];
for (const [x, z] of along(STRIP, 3, 0)) openFronts.push([x - 5, z - 5, x + 5, z + 5]);
for (const s of [-3.4, 3.4]) put(along(STRIP, 12, 0, s).flatMap(q => [q[0], q[1]]), 'green', { h: .2, mesh: 1.4 });
// The long bed of oleanders and the blue island of the beach car park.
floorOf([-326, 3432, -318, 3427, -309, 3430, -304, 3438, -306, 3449, -314, 3455, -327, 3452], '#6f9bb0', { order: 7.65 });
for (const [x, z] of [[-320, 3435], [-313, 3434], [-318, 3441], [-310, 3441], [-320, 3448], [-313, 3448], [-316, 3437.6]]) palmAt(x, z, 5 + 2 * luck(x, z));
for (const [x, z] of along([-463, 3289, -430, 3345, -395, 3403, -348, 3455], 8.5, 3)) { const q = luck(x, z); if (q < .75) bushAt(x, z, 1.4 + q, 1.8 + q) }

const recintos = { W };
export { recintos };
