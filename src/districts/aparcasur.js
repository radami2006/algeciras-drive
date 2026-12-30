import { register } from '../core/hub.js';
import { cos, floor, hypot, max, min, sin } from '../core/network.js';
import { blockedAt } from '../scene/vegetation.js';
import { parkingColors, standing } from '../scene/streets.js';
import { luck, paint, roadGap } from './campo.js';
register({ get aparcasur() { return aparcasur } });

// Car parks of the south, row by row: Sotorrebolo, the hospital, Getares beach,
// the marina, the shops of San García and the squares between the blocks of El
// Saladillo and La Piñera. Every row was traced on the PNOA orthophoto (IGN, CC
// BY 4.0): each entry is the line of the noses of its cars, the side on which
// they stand (1 to the right of the way it is drawn, -1 to the left, 2 both), the
// share of bays taken in the photo and, if they are not square to the row, their
// turn. Which bays are the empty ones, and the colours, are drawn by lot.
const ROWS = [
  // Sotorrebolo: Nortea, Baldo, the restaurants and the stores.
  [-1357, 1978, -1331, 1970.4, 1, .5], [-1287, 1980.5, -1263, 1992, 1, .2], [-1318, 2017, -1268, 2006.5, -1, .3], [-1258, 2020, -1219, 2041.5, 1, .55], [-1216, 2045, -1201, 2067, 1, .4],
  [-1241, 1966.6, -1220, 1960.6, -1, .8], [-1205, 1955, -1192, 1945.5, 1, .6], [-1156, 2057, -1127, 2037.5, -1, .5], [-1147, 2093, -1124, 2077, -1, .7], [-1123, 2075, -1111, 2060, -1, .3], [-1146, 2098, -1121, 2132, -1, .85], [-1206, 2003, -1194, 2030, -1, .35],
  // The hospital: the long park of the west and the terraces of the east.
  [-506.5, 2083, -476, 2203, -1, .85], [-489.5, 2081, -461.5, 2199, 2, .95], [-476.5, 2097, -449, 2199, 1, .7], [-389.4, 1984, -388.6, 2006, -1, .7],
  [-259, 2024, -186, 2006.5, 2, .12], [-259, 2042.5, -178, 2023.5, 2, .12], [-228, 2058, -170, 2041, 2, .14], [-216, 2078, -168, 2061, -1, .1], [-392, 2178, -323, 2166.5, 1, .7], [-416, 2183, -404, 2195, 1, .7],
  // Playa de Getares.
  [-391, 3377, -371, 3414, 2, .92], [-371, 3414, -344, 3444, 2, .92], [-388, 3344, -362, 3391, 2, .85], [-362, 3391, -327, 3424, 2, .9], [-405, 3312, -389, 3340, -1, .7], [-397, 3318, -371, 3362, -1, .5], [-371, 3362, -352, 3394, -1, .75], [-428, 3265, -411, 3296, -1, .4], [-326, 3463, -305, 3465, 1, .7],
  // The marina and the shops of El Rodeo.
  [-128, 1301.5, -40, 1336.5, -1, .28], [-40, 1336.5, 64, 1378.5, -1, .28], [74, 1385.5, 113, 1385, -1, .35], [-225, 1589.5, -203, 1586, 1, .4], [-216, 1609, -165, 1602, -1, .45], [-158, 1600, -154.5, 1620, -1, .4], [-172, 1579, -166, 1597, -1, .3], [-179, 1522, -160, 1549, -1, .75], [-190, 1521, -186, 1542, -1, .6],
  // The shops of avenida 28 de Febrero.
  [-37.5, 2284, -14, 2278, 1, .6], [-39, 2301, -10, 2302, -1, .5], [2.5, 2280, 0.5, 2302, 2, .7], [16.5, 2322, 7, 2390, 1, .85], [-6, 2338, -2, 2372, -1, .35], [184, 2388, 252, 2391, 1, .22],
  // El Saladillo.
  [-840, 1220.5, -798, 1217.5, -1, .85], [-781, 1216, -735, 1213, -1, .8], [-785, 1235, -743, 1231, -1, .8], [-717, 1238, -711, 1276, 2, .75], [-705.5, 1236, -701, 1262, -1, .8], [-690, 1226, -667, 1223.5, -1, .8],
  [-894, 1356, -860, 1391, 2, .8], [-908, 1357, -874, 1396, 2, .75], [-877, 1351, -850, 1377, 2, .55], [-792, 1313, -766, 1311, 1, .5], [-782, 1322, -758, 1326, 1, .7], [-778, 1390, -748, 1425, 2, .7], [-837, 1417, -822, 1440, 1, .6], [-821, 1412, -808, 1432, 1, .6],
  [-893, 1281, -838, 1296, -1, .6], [-880, 1289, -838, 1301, 1, .5], [-1028, 1099, -950, 1125, -1, .3], [-1024, 1114, -948, 1139, -1, .22], [-703, 1131, -689, 1164, 1, .15], [-693, 1200, -668, 1160, -1, .4], [-899, 984, -906, 1027, 1, .85], [-893.6, 984, -900, 1025, -1, .8], [-863, 1004, -868, 1040, 1, .75],
  [-759, 1503, -763, 1535, 1, .7], [-772, 1590, -780, 1650, 1, .6], [-653, 1505, -656, 1590, 1, .5], [-375, 1850, -374, 1900, -1, .9], [-403, 1850, -402, 1898, -1, .6],
  // La Piñera: the bays of calle Guadalquivir and the yards of its blocks.
  [-1370, 1036, -1311, 1100, 1, .85], [-1359, 1029, -1301, 1095, -1, .5], [-1398, 1064, -1356, 1091, 2, .75], [-1412, 1080, -1372, 1109, 2, .75], [-1349, 984, -1329, 1002, 1, .4], [-1310, 958, -1294, 971, 1, .7], [-1289, 575, -1272, 556, 1, .3], [-1251, 680, -1239, 695, -1, .5], [-1222, 703, -1205, 700, 1, .4],
  // The dirt car park under the railway sidings, and the lot of the marina.
  [-1126, 472, -1110, 456, 2, .85], [-1110, 479, -1088, 454, 2, .85], [-1088, 476, -1079, 468.5, 2, .7], [-1110, 438.6, -1053, 446, 1, .8], [-1152, 475, -1097, 508, -1, .75],
  [-214, 1131, -146, 1131, 2, .3], [-214, 1149, -146, 1149, 2, .35], [-214, 1164, -146, 1164, -1, .6],
  // La Bajadilla: the yards behind avenida Agua Marina.
  [-1520, 82, -1527, 118, 1, .8], [-1504, 99, -1482, 99, 1, .8], [-1490, 117, -1466, 118, -1, .7], [-1407, 96, -1409, 122, 1, .85], [-1656, 84, -1606, 78, 1, .6], [-1488, 78, -1466, 82, 1, .7], [-1418, 266, -1420, 298, -1, .6]
];
let taken = 0, free = 0;
for (const [x, z, X, Z, side, full, turn = Math.PI / 2] of ROWS) for (const s of side === 2 ? [-1, 1] : [side]) {
  const d = hypot(X - x, Z - z), n = floor(d / 2.5), u = (X - x) / d, v = (Z - z) / d, a = Math.atan2(v, u) + turn * s, p = cos(a), q = sin(a), deep = 4.8;
  const good = [];
  for (let i = 0; i < n; i++) {
    const cx = x + u * (i + .5) * 2.5 + p * deep / 2, cz = z + v * (i + .5) * 2.5 + q * deep / 2;
    if ([-2.2, 0, 2.2].some(t => roadGap(cx + p * t, cz + q * t) < .9) || [-1.7, 0, 1.7].some(t => blockedAt(cx + p * t, cz + q * t, 1))) continue;
    good.push(i); free++;
    if (luck(cx, cz) > full) continue;
    taken++; standing(cx, cz, a + Math.PI / 2 + (luck(cz, cx) < .35 ? Math.PI : 0), parkingColors[floor(luck(cz, cx + 3) * parkingColors.length)])
  }
  if (good.length) paint([min(x, X) - deep, min(z, Z) - deep, max(x, X) + deep, max(z, Z) + deep], 7.6, c => {
    c.strokeStyle = '#d9d6cb'; c.lineWidth = .11; c.beginPath();
    for (const i of good) for (const k of [i, i + 1]) { const A = x + u * k * 2.5, B = z + v * k * 2.5; c.moveTo(A, B); c.lineTo(A + p * deep, B + q * deep) }
    c.stroke()
  })
}
const aparcasur = { rows: ROWS.length, bays: free, taken };
export { aparcasur };
