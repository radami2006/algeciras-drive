import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { palm } from '../scene/vegetation.js';
import { add, blob, box, cylinder, quad, tri } from '../scene/world.js';
import { beam, block, free, raiseField, tube } from '../scene/monument.js';
import { pave } from './tangersuelo.js';
import { BLIND, LINKS, footNetwork, openLanes } from './tangerlanes.js';
import { rampart } from './tangermurallas.js';
import { board, chair, clear, cone, frame, lettering, near, painted, panel, site, slab, table, wallAt } from './tangerkit.js';

// The old city of Tangier: its walls and gates, the lanes with their arches,
// the markets, the kasbah and the two squares, the Zoco Chico and the Zoco
// Grande. Lines of walls, gates, lanes, cannons and buildings come from
// OpenStreetMap (© its contributors, ODbL). Shapes and heights were compared
// with descriptions and are approximate:
//   https://en.wikipedia.org/wiki/Grand_Socco
//   https://archnet.org/sites/8455 (kasbah) and /sites/8456 (great mosque)
// Shops and cafés are invented; streets, gates and public buildings are real.
const rnd = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
const pick = (r, list) => list[min(list.length - 1, floor(r * list.length))];
const LIME = 0xf4f3ec, OCHRE = 0xead7b4, STONE = 0xdcc49c, WOOD = 0x6b4326;
const under = (x, z) => near.some(([, p]) => Math.abs(p[0] - x) < 110 && Math.abs(p[1] - z) < 110 && insideRing(x, z, p));

// The two squares, open again.
const PETIT = [1459, 16047, 1459, 16034.5, 1491, 16035, 1496, 16030.5, 1512, 16034, 1514, 16046, 1500, 16049, 1494, 16045];
const BORJ = [1583, 15935, 1617, 15941, 1634, 15974, 1621, 15982, 1596, 15996, 1581, 15979];
const MECHOUAR = [1331, 15727, 1335, 15682, 1364, 15682, 1364, 15712, 1358, 15738, 1337, 15737];
clear((x, z, p, h, style) => p.length < 14 && (insideRing(x, z, PETIT) || insideRing(x, z, MECHOUAR) || insideRing(x, z, BORJ)));

// First number: 0 quiet lane, 1 some shops, 2 market street.
const LANES = [
  [2,1280,16095,1286,16098,1294,16103,1320,16092,1324,16090,1335,16085,1362,16075,1381,16067,1406,16060,1447,16048,1459,16045,1460,16045],
  [0,1561,15876,1576,15910,1575,15916,1576,15922,1583,15941,1582,15959,1580,15979],
  [0,1117,16063,1111,16063,1106,16066,1105,16072,1107,16077,1112,16079,1118,16079,1121,16075,1122,16069,1119,16064,1117,16063],
  [0,1201,16012,1207,16021,1214,16037,1218,16049],
  [0,1065,16033,1080,16031,1102,16030,1141,16027,1151,16026,1160,16025,1166,16024,1178,16021,1187,16017,1201,16012,1202,16008,1201,16003],
  [0,1207,16021,1236,16020,1248,16032,1244,16049,1218,16049,1220,16058],
  [0,1580,15979,1597,15999,1620,16035,1620,16039,1619,16046],
  [2,1294,16103,1292,16111,1290,16124,1288,16134,1287,16143],
  [0,1343,15679,1364,15677,1367,15686,1366,15692,1367,15696,1374,15702,1380,15706,1383,15709,1387,15714,1395,15731,1397,15736],
  [0,1217,16204,1219,16199,1226,16178,1209,16169,1204,16165],
  [0,1271,16173,1273,16169,1273,16164,1272,16160,1269,16156,1265,16154,1261,16153,1256,16153,1252,16155,1249,16158,1246,16162,1246,16166,1246,16171,1249,16175,1252,16178,1256,16180,1261,16180,1265,16179,1269,16176,1271,16173],
  [0,1546,16147,1548,16136,1546,16126,1544,16117,1544,16108,1548,16097,1548,16080,1542,16070,1543,16060],
  [0,1362,16075,1368,16091,1377,16112,1379,16122,1380,16136,1387,16145,1381,16156],
  [0,1472,16055,1449,16060,1448,16064,1445,16069,1446,16086,1454,16101,1452,16108,1462,16116,1465,16120],
  [2,1460,16045,1472,16043,1491,16040,1495,16035,1499,16032,1503,16028,1516,16022,1525,16018,1547,16006,1565,15991,1572,15985,1580,15979],
  [0,1503,16083,1501,16068,1494,16061,1496,16045,1496,16044],
  [2,1425,15879,1439,15888,1447,15894,1454,15902,1464,15923,1466,15936,1466,15941,1466,15947,1466,15966,1464,16004,1460,16013,1459,16021,1459,16034,1460,16045],
  [1,1619,16046,1609,16041,1591,16050,1584,16055,1570,16059,1547,16060,1543,16060,1534,16056,1506,16047,1496,16044,1491,16040],
  [0,1518,15982,1519,15996,1525,16018],
  [1,1465,16120,1462,16125,1458,16130,1447,16142,1436,16152,1432,16159],
  [2,1405,16174,1390,16162,1381,16156,1369,16146,1362,16133,1357,16110,1353,16102,1341,16089,1335,16085],
  [0,1550,15940,1531,15945,1531,15951,1534,15978,1524,15982,1518,15982,1493,15983],
  [1,1465,16120,1469,16113,1472,16109,1472,16096,1471,16079,1470,16064,1472,16055,1472,16046,1472,16043],
  [0,1426,16214,1409,16190,1403,16181,1405,16174],
  [0,1439,16169,1440,16180,1439,16189,1449,16212,1453,16218,1461,16226,1470,16221,1485,16236,1486,16237],
  [1,1493,16008,1493,15983,1493,15976,1492,15954,1492,15947,1493,15940,1479,15940,1466,15941],
  [0,1597,15999,1613,15990,1627,15982,1639,15975],
  [0,1456,16163,1474,16184,1480,16189,1491,16200,1508,16190,1524,16187,1534,16179,1539,16168,1541,16163,1546,16147],
  [0,1544,16108,1554,16108,1564,16106,1574,16104,1580,16102,1586,16100,1606,16095,1621,16088,1625,16082,1632,16069],
  [0,1494,16122,1523,16125,1537,16125,1546,16126],
  [0,1398,15917,1406,15944,1409,15950,1419,15951,1434,15948,1452,15949,1466,15947],
  [0,1507,15909,1502,15939,1501,15950,1492,15954],
  [0,1439,15888,1430,15898,1414,15910,1398,15917,1369,15926,1349,15930,1334,15931],
  [1,1329,15928,1334,15931,1347,15950,1358,15960,1370,15974,1382,15987,1400,16003,1410,16039,1398,16044],
  [0,1508,16190,1499,16172,1494,16162,1488,16150,1483,16142],
  [1,1360,16033,1358,16018,1356,16007,1348,16001,1338,16001,1333,16001,1304,16017],
  [0,1522,16103,1523,16115,1523,16125,1519,16136,1512,16146,1502,16157,1494,16162],
  [0,1524,15917,1531,15905,1536,15896,1540,15879,1539,15875,1539,15859,1539,15843,1540,15821,1552,15819],
  [0,1288,15985,1292,15992,1304,16017,1313,16036,1322,16050,1325,16060,1324,16090],
  [0,1576,15922,1558,15923,1545,15923,1535,15922,1524,15917,1507,15909,1499,15904,1477,15905,1454,15902],
  [0,1325,16060,1363,16045,1381,16038,1389,16044,1398,16044,1404,16052,1406,16060],
  [0,1228,15877,1242,15908,1249,15921,1254,15933],
  [0,1382,15987,1377,15993,1366,16002,1356,16007],
  [0,1434,15948,1441,15962,1442,15976,1438,15986,1431,15996],
  [0,1312,15874,1316,15893,1319,15903,1323,15917,1329,15928],
  [0,1329,15928,1314,15938,1301,15947,1294,15961,1288,15985],
  [0,1479,16135,1486,16129,1507,16140,1512,16146,1527,16162,1539,16168],
  [0,1460,16013,1447,16008,1439,16004,1431,15996,1422,16001,1400,16003],
  [0,1588,16114,1569,16128,1556,16137,1548,16136],
  [0,1545,15923,1550,15940,1551,15950,1560,15971,1572,15985],
  [0,1314,15938,1312,15947,1310,15957,1306,15971,1306,15982,1292,15992],
  [0,1215,15856,1220,15855,1227,15849,1230,15843,1252,15836,1266,15837],
  [0,1174,15664,1164,15703],
  [0,1250,15768,1266,15768,1275,15766,1278,15778,1285,15802],
  [0,1163,15775,1163,15767,1166,15763,1185,15757],
  [0,1284,15829,1297,15819,1311,15816,1315,15816,1329,15816,1341,15813,1350,15805],
  [0,1186,15791,1183,15765,1185,15757,1186,15748,1191,15749,1191,15737],
  [0,1410,15867,1406,15868,1393,15875,1380,15885,1361,15899,1338,15912,1323,15917],
  [0,1202,15690,1216,15694,1212,15715],
  [0,1577,15720,1562,15711,1556,15710,1525,15705,1507,15702,1491,15694,1487,15692,1474,15700,1463,15702,1452,15705,1431,15703,1403,15702,1388,15705,1380,15706],
  [0,1204,15648,1203,15680,1202,15690],
  [0,1427,15676,1420,15688,1407,15686,1398,15692,1393,15698,1388,15705],
  [0,1371,15814,1366,15827,1355,15833,1334,15836,1330,15843,1330,15852,1330,15868],
  [0,1185,15757,1169,15752,1155,15748,1132,15735,1124,15722,1126,15713],
  [0,1190,15676,1187,15699,1185,15709],
  [0,1398,15782,1377,15782,1373,15783,1362,15788,1356,15791,1350,15805],
  [0,1397,15736,1399,15754,1399,15759,1398,15782,1396,15790],
  [0,1319,15903,1304,15908,1276,15915,1265,15919,1249,15921],
  [0,1150,15666,1148,15682,1146,15686,1141,15685,1125,15683,1121,15681],
  [0,1188,15812,1211,15807,1224,15805,1237,15804,1245,15803,1257,15801,1271,15801,1285,15802,1301,15799,1312,15798,1317,15797,1327,15792,1329,15793],
  [1,1126,15713,1141,15714,1157,15718,1164,15721,1170,15724,1184,15730,1191,15737,1196,15738,1206,15744,1210,15755],
  [0,1396,15822,1389,15827,1382,15834,1376,15841,1376,15860],
  [0,1121,15692,1164,15703,1171,15705,1185,15709,1191,15711,1200,15713,1212,15715],
  [0,1271,15801,1271,15808,1272,15819,1274,15832,1266,15837],
  [0,1406,15858,1381,15859,1376,15860,1354,15863,1341,15866,1330,15868,1312,15874,1296,15875,1281,15871,1277,15871,1269,15871,1252,15870,1240,15871,1228,15877],
  [0,1483,15797,1473,15809,1467,15824,1471,15831,1477,15835],
  [0,1496,15807,1491,15817,1486,15829,1479,15829,1477,15835,1475,15840,1464,15860,1458,15863,1451,15868,1429,15871,1421,15874],
  [0,1491,15897,1503,15896,1515,15898,1531,15905],
  [0,1540,15821,1528,15823,1508,15823,1490,15820],
  [0,1615,15715,1609,15726,1601,15733,1590,15735,1584,15736,1578,15735],
  [0,1467,15824,1462,15827,1450,15829,1441,15830,1430,15834,1426,15846,1405,15851],
  [0,1476,15766,1493,15767,1505,15768,1519,15770,1526,15759,1529,15751],
  [0,1575,15916,1567,15912,1550,15904,1536,15896],
  [0,1635,15723,1632,15730,1628,15749,1622,15760,1610,15769,1589,15771,1571,15764],
  [0,1556,15710,1556,15703,1550,15703,1551,15696,1534,15686,1520,15685,1512,15684,1503,15685,1491,15694],
  [0,1469,15887,1490,15890,1492,15876,1502,15875,1512,15877,1524,15878,1532,15875,1539,15875],
  [0,1447,15784,1433,15800,1417,15817,1397,15824],
  [0,1555,15808,1532,15807,1513,15811,1502,15811,1496,15807,1488,15802,1483,15797,1476,15789,1474,15779,1476,15766,1473,15757,1456,15746,1422,15742,1407,15741,1397,15740],
  [0,1603,15800,1582,15786,1589,15771],
  [0,1452,15705,1457,15722,1458,15734,1458,15740,1456,15746],
  [0,1096,15979,1098,15983,1102,15984,1108,15984,1144,15980,1169,15977,1187,15975,1195,15975,1206,15974,1220,15974,1229,15973,1240,15972],
  [0,1228,15877,1215,15856,1201,15844],
  [0,1304,15642,1314,15645,1321,15647,1325,15652,1329,15652,1348,15656,1348,15660,1344,15665],
  [0,1629,16041,1644,16057,1651,16065,1654,16074],
  [0,1162,16188,1130,16183,1089,16173],
  [1,1459,16021,1491,16022,1493,16022],
  [0,1244,16049,1244,16067,1250,16076,1257,16088,1258,16092],
  [0,1315,16118,1336,16156,1342,16155,1352,16168,1388,16216,1380,16221],
  [0,1374,16219,1342,16239,1339,16242],
  [0,1057,16003,1083,16018,1102,16030,1115,16036,1130,16042,1139,16045,1146,16047,1153,16051,1155,16058,1156,16062],
  [0,1336,15737,1347,15738,1350,15742,1353,15752],
  [0,1458,15734,1485,15721,1487,15712,1491,15694],
  [0,1574,15761,1571,15764,1568,15769,1563,15780,1560,15793,1555,15808,1552,15819,1559,15830,1559,15841,1556,15859,1559,15870,1561,15876],
  [0,1529,15751,1533,15743,1537,15724],
  [0,1505,15834,1515,15838,1526,15840,1539,15843],
  [0,1202,15928,1200,15932,1198,15939,1197,15946,1196,15951,1196,15962,1195,15975],
  [0,1317,16204,1321,16212,1339,16242],
  [0,1100,15882,1097,15953,1096,15979],
  [0,1432,16159,1416,16130,1424,16128,1416,16101,1425,16096,1435,16089,1446,16086],
  [0,1439,16169,1448,16168,1456,16163,1465,16157,1483,16142],
  [0,1343,16021,1313,16036,1308,16037,1285,16047,1279,16049],
  [0,1329,15793,1335,15797,1350,15805],
  [1,1210,15755,1216,15758,1268,15756,1306,15753,1307,15735,1318,15736],
  [0,1202,15690,1200,15713],
  [0,1266,15837,1269,15849,1274,15864,1277,15871],
  [0,1483,16142,1479,16135,1468,16123,1465,16120],
  [0,1529,15751,1547,15758,1562,15759,1574,15761],
  [0,1254,15933,1288,15985],
  [0,1145,15849,1137,15850,1131,15851,1126,15853,1120,15857,1116,15861,1112,15869,1112,15874,1110,15882,1110,15884],
  [0,1540,15666,1520,15654,1517,15651,1530,15642,1537,15638],
  [0,1678,15735,1675,15728,1652,15724,1641,15720,1619,15709,1584,15698,1582,15706],
  [0,1429,16277,1437,16279,1487,16280,1504,16265,1532,16252,1567,16238,1555,16214,1576,16197,1573,16182,1570,16178,1567,16175],
  [0,1387,16222,1413,16254],
  [0,1381,16228,1387,16222,1397,16214,1422,16246,1413,16254,1405,16260],
  [0,1463,15658,1493,15664,1499,15669,1515,15670,1525,15671,1543,15672],
  [0,1350,15656,1386,15655,1419,15663,1429,15664,1463,15658],
  [0,1574,15761,1578,15739,1578,15735,1577,15726,1577,15720],
  [0,1658,16058,1642,16044,1638,16012],
  [0,1582,15959,1592,15958,1597,15961,1610,15986,1613,15990],
  [0,1674,15867,1604,15870],
  [0,1586,15871,1587,15878,1588,15902,1581,15919,1583,15929,1583,15941],
  [0,1400,15830,1405,15848,1406,15858,1410,15867,1421,15874,1425,15879],
  [0,1353,15752,1352,15764,1347,15775,1329,15793],
  [0,1306,15982,1314,15981,1320,15981,1330,15976],
  [0,1688,15927,1633,15919,1633,15937,1641,15940],
  [0,1088,16145,1110,16113,1117,16107,1139,16089,1157,16074,1156,16062],
  [0,1139,16089,1143,16071,1142,16065,1142,16054,1146,16047,1174,16027,1207,16021],
  [0,1574,15845,1580,15843,1575,15863,1579,15877,1587,15878],
  [0,1604,15870,1604,15914,1633,15919],
  [0,1604,15870,1609,15815,1621,15815,1633,15796,1674,15777],
  [0,1606,16122,1602,16127,1596,16125,1588,16114,1580,16102,1573,16088]
];
// Rue Riad Sultan and others had houses of the map data on top; the arcade of
// the market is the only one of these lanes under a building.
const AMRAH = [1393, 15729, 1396, 15754, 1405, 15754, 1407, 15741, 1395, 15731];
clear((x, z, p) => p.length < 14 && insideRing(x, z, AMRAH));
const MOUTHS = openLanes(LANES, new Set(['1315,16118']));
footNetwork(LANES);
for (const [kind, ...p] of LINKS) LANES.push([0, ...p]);

// ---- painted panels ----
const fill = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
const dot = (c, x, y, a, b, k) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill() };
const lozenge = (c, x, y, a, b, k) => { c.fillStyle = k; c.beginPath(); c.moveTo(x, y - b); c.lineTo(x + a, y); c.lineTo(x, y + b); c.lineTo(x - a, y); c.closePath(); c.fill() };
const rug = (ground, a, b, d) => painted(c => {
  fill(c, 0, 0, 256, 256, ground); fill(c, 10, 10, 236, 236, a); fill(c, 22, 22, 212, 212, ground);
  for (let y = 0; y < 5; y++) {
    fill(c, 22, 28 + y * 42, 212, 5, b);
    for (let x = 0; x < 6; x++) { lozenge(c, 40 + x * 35, 53 + y * 42, 16, 17, x + y & 1 ? a : d); lozenge(c, 40 + x * 35, 53 + y * 42, 7, 8, b) }
  }
  for (let x = 4; x < 256; x += 9) { fill(c, x, 0, 3, 9, '#efe6d0'); fill(c, x, 247, 3, 9, '#efe6d0') }
});
const RUGS = [rug('#8f2f27', '#2a2f45', '#e8d7a8', '#c9822f'), rug('#e9e0c9', '#7a4a2c', '#2b2b2b', '#b9542f'), rug('#27506b', '#b23a2a', '#efe3c0', '#d9a441'), rug('#b9632c', '#5b2f22', '#f0dcae', '#2f6a66')];
const SLIPPERS = painted(c => {
  fill(c, 0, 0, 256, 256, '#7b5433');
  const tones = ['#e8c23a', '#b3352c', '#f1efe6', '#2f7f8f', '#d9772f', '#3b3026', '#7fae5c', '#c46a8f'];
  for (let y = 0; y < 7; y++) {
    fill(c, 0, 34 + y * 36, 256, 3, '#4a3018');
    for (let x = 0; x < 9; x++) { const k = tones[(x * 3 + y * 5) % 8]; for (const s of [0, 12]) { dot(c, 12 + x * 28 + s, 20 + y * 36, 5, 13, k); dot(c, 12 + x * 28 + s, 26 + y * 36, 3.4, 6, '#2a1a1080') } }
  }
});
const PLATES = painted(c => {
  fill(c, 0, 0, 256, 256, '#e9e3d4');
  const tones = ['#1f5f9a', '#2c8a66', '#d9a02f', '#b3452c'];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const X = 26 + x * 51, Y = 26 + y * 51, k = tones[(x + y * 2) % 4];
    dot(c, X + 2, Y + 3, 23, 23, '#00000030'); dot(c, X, Y, 23, 23, '#f7f4ea'); dot(c, X, Y, 19, 19, k); dot(c, X, Y, 14, 14, '#f7f4ea');
    for (let i = 0; i < 8; i++) lozenge(c, X + 9 * cos(i * PI / 4), Y + 9 * sin(i * PI / 4), 3, 3, tones[(x + y * 2 + 1) % 4]);
    dot(c, X, Y, 4, 4, k)
  }
});
const GOWNS = painted(c => {
  fill(c, 0, 0, 256, 256, '#cfc6b4'); fill(c, 0, 14, 256, 5, '#5b4632');
  ['#7a4f33', '#efe9da', '#2f5f78', '#9a9a92', '#5f7f54', '#a9443a', '#d9b36a'].forEach((k, i) => {
    const x = 20 + i * 36;
    c.fillStyle = k; c.beginPath(); c.moveTo(x - 6, 22); c.lineTo(x + 6, 22); c.lineTo(x + 21, 60); c.lineTo(x + 15, 82); c.lineTo(x + 17, 244); c.lineTo(x - 17, 244); c.lineTo(x - 15, 82); c.lineTo(x - 21, 60); c.closePath(); c.fill();
    fill(c, x - 1, 24, 3, 74, '#00000038'); dot(c, x, 34, 8, 12, '#00000026'); fill(c, x + 9, 80, 5, 164, '#00000018')
  })
});
const BRASS = painted(c => {
  fill(c, 0, 0, 256, 256, '#3a2a1f');
  for (let i = 0; i < 26; i++) {
    const x = 20 + (i * 61) % 226, y = 30 + (i * 43) % 200, k = ['#d9a441', '#b9742f', '#c9ccca', '#a83a2a', '#2f7f8f'][i % 5];
    fill(c, x - 1, y - 26, 2, 16, '#1b1410'); lozenge(c, x, y, 12, 19, k); lozenge(c, x, y, 7, 12, '#ffe9ae'); fill(c, x - 6, y - 13, 12, 3, k)
  }
});
const ZELLIGE = painted(c => {
  fill(c, 0, 0, 256, 256, '#f1ede0');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = 16 + x * 32, Y = 16 + y * 32, k = ['#1f6f8a', '#2c8a66', '#d9a02f', '#2b2f45'][(x + y * 3) % 4];
    for (let i = 0; i < 2; i++) { c.save(); c.translate(X, Y); c.rotate(i * PI / 4); fill(c, -10, -10, 20, 20, k); c.restore() }
    dot(c, X, Y, 5, 5, '#f1ede0'); lozenge(c, X + 16, Y + 16, 5, 5, '#8c3b2b')
  }
});
// The interlaced lozenges (sebka) of the minarets, in tile.
const sebka = (back, line, inner) => painted(c => {
  fill(c, 0, 0, 256, 256, back);
  for (let y = -1; y < 5; y++) for (let x = 0; x < 5; x++) { const X = x * 64 + (y & 1 ? 32 : 0), Y = y * 56 + 28; lozenge(c, X, Y, 30, 54, line); lozenge(c, X, Y, 22, 42, inner); lozenge(c, X, Y, 9, 18, line) }
  fill(c, 0, 0, 256, 10, line); fill(c, 0, 246, 256, 10, line)
});
const SEBKA = [sebka('#c9563c', '#f3ead2', '#2f7f9a'), sebka('#e9dfc4', '#2c8a66', '#f7f3e6'), sebka('#8a4c40', '#c4917a', '#7a4238')];
const DATES = painted(c => {
  fill(c, 0, 0, 256, 256, '#5b3f28');
  ['#d8752a', '#7a2f1c', '#c9a33a', '#5f8f3a', '#e0a93a', '#8f3a2a', '#a8672f', '#e9d9a8', '#4f6f2f'].forEach((k, i) => {
    const X = i % 3 * 85 + 3, Y = floor(i / 3) * 85 + 3;
    fill(c, X, Y, 80, 80, '#3a2818');
    for (let j = 0; j < 40; j++) dot(c, X + 8 + (j * 29) % 66, Y + 8 + (j * 17) % 66, 8, 7, k + (j % 3 ? '' : 'c0'))
  })
});

// ---- stalls ----
// w: a wall found by wallAt(); y: ground at its foot; r: chance.
function stall(w, y, kind, r) {
  const f = frame(w, y), W = 2.7, hang = (uv, u, h, a, H, o = .07) => panel(uv, f(u - a / 2, h, o), f(u + a / 2, h, o), f(u + a / 2, h + H, o), f(u - a / 2, h + H, o), 190);
  const draw = detail => {
    const at = (u, o) => { const p = f(u, 0, o); return [p[0], elevation(p[0], p[2]), p[2]] };
    // Awning: a cloth on two poles from the wall.
    const k = pick(r, [0x2f6a66, 0xe7dcc0, 0xa83a2a, 0x2f5f86, 0xd9b36a, 0xefe9da]);
    quad(f(-W / 2, 2.62, .04), f(W / 2, 2.62, .04), f(W / 2, 2.22, 1.25), f(-W / 2, 2.22, 1.25), k, 1.05);
    quad(f(-W / 2, 2.22, 1.25), f(W / 2, 2.22, 1.25), f(W / 2, 2.05, 1.26), f(-W / 2, 2.05, 1.26), k, .85);
    if (!detail) return;
    if (kind === 0) {
      // Rolled rugs on end and a stack of folded ones.
      for (const [u, h, c] of [[-1.15, 1.5, 0x8f2f27], [-.95, 1.35, 0x27506b], [1.05, 1.45, 0xb9632c]]) { const p = at(u, .22); cylinder(p[0], p[2], p[1], .11, h, c, 6) }
      for (let i = 0; i < 4; i++) slab(f, .2, .95, .02 + i * .13, .14 + i * .13, .1, .62, pick(rnd(r, i), [0x8f2f27, 0xe9e0c9, 0x27506b, 0xb9632c]))
    } else if (kind === 1) {
      // Sacks of spices, each with its cone.
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const p = at(-1.05 + i * .68, .34 + j * .5), c = pick(rnd(r * 9 + i, j), [0xc9452f, 0xe2a02e, 0x8a5a2a, 0xd8cf5a, 0x6f8a3c, 0xb9742f, 0x5b2f22]);
        cylinder(p[0], p[2], p[1], .25, .34 + (1 - j) * .16, 0xd8c8a2, 7); cone(p[0], p[1] + .34 + (1 - j) * .16, p[2], .22, .22, c)
      }
    } else if (kind === 2) {
      slab(f, -1.2, 1.2, .5, .56, .1, .7, WOOD);
      for (let i = 0; i < 8; i++) slab(f, -1.1 + i * .29, -.92 + i * .29, .56, .63, .15 + i % 2 * .22, .4 + i % 2 * .22, pick(rnd(i, r), [0xe8c23a, 0xb3352c, 0xf1efe6, 0x2f7f8f, 0xd9772f]))
    } else if (kind === 3) {
      // Pots and tagines on the ground.
      for (let i = 0; i < 6; i++) {
        const p = at(-1.15 + i * .46, .3 + i % 2 * .3), c = pick(rnd(i * 3, r), [0xb9673f, 0x1f6f8a, 0xe9e3d4, 0x2c8a66, 0xd9a02f]);
        if (i % 3 === 1) { cylinder(p[0], p[2], p[1], .2, .09, c, 8); cone(p[0], p[1] + .09, p[2], .18, .3, c, 8) }
        else blob(p[0], p[1] + .24, p[2], .17, .24, .17, c, 7)
      }
    } else if (kind === 4) {
      // Crates of fruit tilted to the street.
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const u = -1.2 + i * .62, o = .15 + (1 - j) * .5, h = .28 + j * .3;
        slab(f, u, u + .55, .02, h, o, o + .46, 0x9a7248);
        const c = pick(rnd(i * 5 + j, r * 3), [0xe08a2c, 0xb3352c, 0x5f8f3a, 0xe2c23a, 0x7a2f4a, 0x9fbf5a]);
        for (let q = 0; q < 6; q++) { const p = f(u + .1 + q % 3 * .17, h + .04, o + .12 + floor(q / 3) * .2); blob(p[0], p[1], p[2], .085, .08, .085, c, 5) }
      }
    } else {
      // Leather poufs and baskets.
      for (let i = 0; i < 4; i++) { const p = at(-1 + i * .65, .45), c = pick(rnd(i * 7, r), [0xa9672f, 0x8c3b2b, 0xe9e0c9, 0xd9b36a]); cylinder(p[0], p[2], p[1], .26, .3, c, 8); cylinder(p[0], p[2], p[1] + .3, .2, .05, c, 8) }
    }
  };
  if (kind === 0) for (const u of [-.78, .62]) hang(RUGS[floor(rnd(u, r) * 4)], u, .55, 1.15, 1.75);
  else if (kind === 2) hang(SLIPPERS, 0, .75, 2.3, 1.45);
  else if (kind === 3) hang(PLATES, 0, .8, 2.2, 1.45);
  else if (kind === 5) hang(rnd(r, 4) < .5 ? GOWNS : BRASS, 0, .55, 2.3, 1.65);
  else if (kind === 1) hang(DATES, 0, 1.05, 2.2, 1.15);
  site(w.x, w.z, draw);
  const c = f(0, 0, .4);
  solidBox(c[0], c[2], 2.4, .8, atan2(w.tz, w.tx), 'guardrail')
}

// ---- arches ----
// Arch over a lane between two walls: g and G metres to each side.
function arch(x, z, a, g, G, y, deep, room, tone = LIME) {
  const s = sin(a), c = -cos(a), W = g + G, spring = 2.25, rise = min(1.35, W * .42), top = spring + rise + .45;
  // u across the lane from the middle point, o along it.
  const f = (u, h, o) => [x + (u + (G - g) / 2) * -c + o * s, y + h, z + (u + (G - g) / 2) * s + o * c];
  const n = low ? 6 : 10, pts = Array.from({ length: n + 1 }, (_, i) => { const t = PI * i / n; return [-cos(t) * (W / 2 - .28), spring + sin(t) * rise] });
  for (const o of [-deep / 2, deep / 2]) {
    for (let i = 0; i < n; i++) quad(f(pts[i][0], pts[i][1], o), f(pts[i + 1][0], pts[i + 1][1], o), f(pts[i + 1][0], top, o), f(pts[i][0], top, o), tone, o > 0 ? .98 : .84);
    for (const q of [-1, 1]) quad(f(q * W / 2, -.4, o), f(q * (W / 2 - .28), -.4, o), f(q * (W / 2 - .28), top, o), f(q * W / 2, top, o), tone, o > 0 ? .98 : .84)
  }
  for (let i = 0; i < n; i++) quad(f(pts[i][0], pts[i][1], -deep / 2), f(pts[i + 1][0], pts[i + 1][1], -deep / 2), f(pts[i + 1][0], pts[i + 1][1], deep / 2), f(pts[i][0], pts[i][1], deep / 2), tone, .62);
  for (const q of [-1, 1]) quad(f(q * (W / 2 - .28), -.4, -deep / 2), f(q * (W / 2 - .28), -.4, deep / 2), f(q * (W / 2 - .28), spring, deep / 2), f(q * (W / 2 - .28), spring, -deep / 2), tone, .74);
  const roof = room ? top + 2.7 : top;
  if (room) for (const o of [-deep / 2, deep / 2]) {
    quad(f(-W / 2, top, o), f(W / 2, top, o), f(W / 2, roof, o), f(-W / 2, roof, o), tone, o > 0 ? .98 : .84);
    const e = o + Math.sign(o) * .03;
    quad(f(-.42, top + .75, e), f(.42, top + .75, e), f(.42, top + 1.95, e), f(-.42, top + 1.95, e), 0x24333c, .9);
    for (const u of [-.42, -.02, .38]) quad(f(u, top + .75, e * 1.01), f(u + .05, top + .75, e * 1.01), f(u + .05, top + 1.95, e * 1.01), f(u, top + 1.95, e * 1.01), 0x2f6d8c)
  }
  quad(f(-W / 2, roof, -deep / 2), f(W / 2, roof, -deep / 2), f(W / 2, roof, deep / 2), f(-W / 2, roof, deep / 2), tone, 1.12)
}

// ---- the lanes ----
const CLEAR = [[1478, 16040, 26], [1350, 15703, 24], [1259, 16166, 60]];
let arches = 0, stalls = 0;
for (const [kind, ...p] of LANES) {
  let left = 6, stallAt = 4, cloth = 6, lamp = 7;
  for (let i = 2; i < p.length; i += 2) {
    const x0 = p[i - 2], z0 = p[i - 1], u = p[i] - x0, v = p[i + 1] - z0, l = hypot(u, v), dx = u / l, dz = v / l, a = atan2(dx, -dz);
    for (let s = 1; s < l; s += 1) {
      const x = x0 + dx * s, z = z0 + dz * s;
      left--; stallAt--; cloth--;
      // Iron lanterns on brackets, turn about on each side.
      if (--lamp <= 0) {
        const side = rnd(z, 11) < .5 ? 1 : -1, w = wallAt(x, z, -dz * side, dx * side, 5);
        lamp = w ? 19 : 2;
        if (w && w.left > .5 && w.right > .5) {
          const f = frame(w, elevation(w.x + w.nx * .5, w.z + w.nz * .5));
          site(w.x, w.z, detail => {
            slab(f, -.02, .02, 3.62, 3.67, 0, .5, 0x23282b);
            const p = f(0, 3.18, .42), t = atan2(w.tz, w.tx);
            box(p[0], p[1], p[2], .22, .36, .22, 0xf3e8bd, t);
            if (detail) { box(p[0], p[1] + .36, p[2], .3, .08, .3, 0x23282b, t); box(p[0], p[1] - .05, p[2], .26, .05, .26, 0x23282b, t) }
          })
        }
      }
      if (CLEAR.some(([a, b, r]) => hypot(a - x, b - z) < r)) continue;
      if (left > 0 && (stallAt > 0 || !kind) && (cloth > 0 || kind < 2)) continue;
      const R = wallAt(x, z, -dz, dx, 6), L = wallAt(x, z, dz, -dx, 6), r = rnd(x, z);
      if (!R || !L) continue;
      const wide = R.d + L.d, flat = -R.nx * -dz - R.nz * dx > .97 && -L.nx * dz - L.nz * -dx > .97;
      const y = elevation(x, z);
      // A stall leaves at least a metre and a half to walk.
      if (kind && stallAt <= 0) {
        const w = r < .5 ? R : L;
        stallAt = kind > 1 ? 2 : 6;
        if (wide > 2.7 && w.left > 1.5 && w.right > 1.5 && w.d < 5) {
          stall({ ...w }, elevation(w.x + w.nx * .4, w.z + w.nz * .4), floor(rnd(z, x) * 6), r);
          stallAt = kind > 1 ? 2.4 + 4 * r : 9 + 12 * r; stalls++
        }
      }
      if (left <= 0 && flat && wide < (kind ? 4.6 : 4.2) && wide > 1.7 && min(R.left, R.right, L.left, L.right) > 1.2 && min(R.h, L.h) > 5) {
        const room = r < .4 && min(R.h, L.h) > 7, deep = room ? 3.6 : .55;
        const tone = pick(rnd(z, 3), [LIME, LIME, 0xf3e6c8, 0xe3edf2]), g = L.d, G = R.d;
        site(x, z, () => arch(x, z, a, g, G, y, deep, room, tone));
        left = 34 + 40 * rnd(x, 7); arches++
      } else if (left <= 0) left = 3;
      // Reed mats and cloths stretched over the market streets.
      if (kind > 1 && cloth <= 0 && wide < 9 && min(R.h, L.h) > 4.6) {
        cloth = 5 + 5 * r;
        const k = pick(rnd(z, 9), [0xe9dcb8, 0x2f6a66, 0xe9e4d5, 0xb9632c, 0x2f5f86, 0xd9c08a]), h = 3.75 + .5 * r, H = h + .35, e = 1.3 + r;
        site(x, z, detail => {
          const n = detail && !low ? 5 : 2, at = (t, o) => [x + -dz * (-L.d + wide * t) + dx * o, y + h + (H - h) * t - .32 * sin(PI * t), z + dx * (-L.d + wide * t) + dz * o];
          for (let j = 0; j < n; j++) quad(at(j / n, -e), at((j + 1) / n, -e), at((j + 1) / n, e), at(j / n, e), k, .82 + .3 * (j % 2))
        })
      }
    }
  }
}
// Arches at the mouths of the covered passages.
const drawn = [];
for (const m of MOUTHS) {
  if (drawn.some(d => hypot(d.x - m.x, d.z - m.z) < 4.5)) continue;
  drawn.push(m);
  const y = elevation(m.x, m.z), a = atan2(m.u, -m.v);
  const [R, L] = [1, -1].map(q => wallAt(m.x + m.u * .8, m.z + m.v * .8, -m.v * q, m.u * q, m.half + 1) || wallAt(m.x - m.u * .8, m.z - m.v * .8, -m.v * q, m.u * q, m.half + 1));
  if (R && L && m.h > 4.2) site(m.x, m.z, () => arch(m.x, m.z, a, m.half, m.half, y, .5, false, OCHRE))
}
// What there is at the end of the lanes that stay blind.
for (const [x, z, what] of BLIND) {
  let w = null;
  for (let i = 0; i < 16; i++) { const t = i * PI / 8, q = wallAt(x, z, cos(t), sin(t), 6); if (q && q.left > 1.1 && q.right > 1.1 && (!w || q.d < w.d)) w = q }
  if (!w) continue;
  const y = elevation(w.x + w.nx * .5, w.z + w.nz * .5), f = frame(w, y), HORSE = Array.from({ length: 13 }, (_, i) => { const t = -.35 + (PI + .7) * i / 12; return [.78 * cos(t), 1.75 + .78 * sin(t)] });
  if (what === 'fountain') {
    // Wall fountain: tiled niche, spout and basin.
    board(ZELLIGE, w, y, 2, .55, 0, .06, 260, 0, 1.9);
    site(w.x, w.z, () => {
      slab(f, -1.1, 1.1, 2.45, 2.65, 0, .3, OCHRE); slab(f, -1.15, -1, 0, 2.45, 0, .16, OCHRE); slab(f, 1, 1.15, 0, 2.45, 0, .16, OCHRE);
      slab(f, -.95, .95, -.2, .5, 0, .6, 0xe9e4d5); quad(f(-.82, .46, .52), f(.82, .46, .52), f(.82, .51, .05), f(-.82, .51, .05), 0x6fa9b5);
      slab(f, -.05, .05, 1, 1.08, .05, .28, 0xb9862f)
    });
    const c = f(0, 0, .3); solidBox(c[0], c[2], 1.9, .6, atan2(w.tz, w.tx), 'guardrail')
  } else {
    // Studded door under a horseshoe arch; a workshop has it open.
    const open = what === 'workshop';
    site(w.x, w.z, () => {
      slab(f, -1.15, 1.15, -.1, 3, 0, .1, open ? LIME : OCHRE);
      for (let i = 1; i < 13; i++) quad(f(0, 1.6, .13), f(HORSE[i - 1][0], HORSE[i - 1][1], .13), f(HORSE[i][0], HORSE[i][1], .13), f(0, 1.6, .13), open ? 0x2b2119 : 0x2f6a66);
      quad(f(-.72, 0, .13), f(.72, 0, .13), f(.72, 1.75, .13), f(-.72, 1.75, .13), open ? 0x2b2119 : 0x2f6a66);
      if (!open) for (let h = .3; h < 2.2; h += .3) for (const u of [-.55, -.3, .3, .55]) slab(f, u - .03, u + .03, h, h + .06, .13, .16, 0xd6a93a);
      if (open) { slab(f, 1.3, 2.3, .7, .78, .1, .7, WOOD); slab(f, 1.35, 1.45, 0, .7, .15, .65, WOOD); slab(f, 2.15, 2.25, 0, .7, .15, .65, WOOD) }
    });
    if (!open) board(ZELLIGE, w, y, 2.2, 3.05, 0, .05, 260, 0, .6);
    else board(BRASS, w, y, .9, .9, -1.75, .06, 200, 0, 1.3)
  }
}
// The lanes are stone.
for (const [kind, ...p] of LANES) for (let i = 2; i < p.length; i += 2) {
  const x = p[i - 2], z = p[i - 1], X = p[i], Z = p[i + 1], l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, w = kind > 1 ? 3 : 1.9;
  pave([x - v * w - u, z + u * w - v, X - v * w + u, Z + u * w + v, X + v * w + u, Z - u * w + v, x + v * w - u, z - u * w - v], kind > 1 ? '#b7ab96' : '#aaa292')
}

// ---- walls and gates ----
const WALL = [[1686, 15740, 1693, 15731, 1693, 15725, 1696, 15723, 1696, 15702, 1702, 15699, 1704, 15695, 1704, 15690, 1702, 15685, 1698, 15683, 1694, 15682, 1690, 15684, 1686, 15687, 1685, 15691, 1686, 15695, 1656, 15710, 1624, 15688, 1577, 15676, 1570, 15688, 1544, 15675, 1515, 15672, 1498, 15671, 1492, 15665, 1463, 15659, 1430, 15666, 1419, 15665, 1385, 15657, 1368, 15659, 1348, 15660, 1320, 15656, 1296, 15653, 1255, 15649, 1224, 15646, 1206, 15646, 1175, 15644, 1180, 15610, 1124, 15597, 1112, 15623, 1110, 15631, 1099, 15629, 1092, 15655, 1086, 15661, 1091, 15682, 1070, 15681, 1063, 15688, 1072, 15697, 1093, 15697],
  [1094, 15704, 1098, 15721, 1109, 15721, 1118, 15732, 1125, 15751, 1141, 15778, 1202, 15872, 1243, 15926, 1284, 15993, 1308, 16037, 1321, 16057, 1320, 16092, 1350, 16151, 1403, 16208, 1442, 16246, 1453, 16256, 1459, 16258, 1485, 16236, 1505, 16220, 1565, 16174, 1623, 16125, 1644, 16078, 1647, 16068, 1641, 16060, 1629, 16045],
  [1655, 16046, 1637, 15980], [1626, 15979, 1634, 15974, 1618, 15942, 1584, 15935, 1579, 15921, 1584, 15898, 1579, 15881, 1571, 15860, 1592, 15814, 1607, 15801, 1623, 15792, 1630, 15782, 1654, 15743, 1668, 15733, 1675, 15735]];
const GATES = [
  // x, z, direction of the way through, half width, name
  [1268, 16123.5, .5, -1, 2.3, 'Bab Fahs', 'باب الفحص', LIME], [1353, 15752, -.1, 1, 2.2, 'Bab el-Assa', 'باب العصا'], [1348, 15660, 0, 1, 2.1, 'Bab Bhar', 'باب البحر'],
  [1105, 15696, 1, -.25, 3, 'Bab Kasbah', 'باب القصبة'], [1627, 15982, 1, -.55, 2.4, 'Bab Marsa', 'باب المرسى']
];
const onLane = (x, z) => LANES.some(([, ...p]) => {
  for (let i = 2; i < p.length; i += 2) {
    const u = p[i] - p[i - 2], v = p[i + 1] - p[i - 1], t = max(0, min(1, ((x - p[i - 2]) * u + (z - p[i - 1]) * v) / (u * u + v * v)));
    if (hypot(x - p[i - 2] - u * t, z - p[i - 1] - v * t) < 1.9) return true
  }
  return false
});
rampart(WALL, (x, z) => onLane(x, z) || GATES.some(g => hypot(g[0] - x, g[1] - z) < g[4] + 1.6));
// Horseshoe gateway between two piers, w metres of half width.
function gate([x, z, dx, dz, w, fr, ar]) {
  const tone = 0xd9c7a2;
  const l = hypot(dx, dz), s = dx / l, c = dz / l, a = atan2(s, -c), y = elevation(x, z), W = w + 1.3, H = w * 1.1 + 4.4;
  site(x, z, () => {
    arch(x, z, a, w + .3, w + .3, y, 2.4, false, 0xc99f74);
    const f = (u, h, o) => [x + u * -c + o * s, y + h, z + u * s + o * c];
    for (const q of [-1, 1]) slab(f, q * w + (q < 0 ? -1.3 : 0), q * w + (q < 0 ? 0 : 1.3), -1, H, -1.5, 1.5, tone, .98), quad(f(q * w, -1, -1.5), f(q * (w + 1.3), -1, -1.5), f(q * (w + 1.3), H, -1.5), f(q * w, H, -1.5), tone, .84);
    const t = 2.7 + min(1.35, (2 * w + .6) * .42);
    if (H > t) for (const o of [-1.25, 1.25]) quad(f(-w, t, o), f(w, t, o), f(w, H, o), f(-w, H, o), tone, .92);
    for (let u = -W + .4; u < W; u += 1.2) for (const o of [-1.2, 1.2]) { const q = f(u, H, o); box(q[0], q[1], q[2], .7, .8, .5, tone, a) }
  });
  const name = lettering(fr, ar, '#f3ead2', '#2b4a63', '#2b4a63');
  for (const q of [-1, 1]) { const w2 = { x: x + q * s * 1.53, z: z + q * c * 1.53, tx: -q * -c, tz: -q * s, nx: q * s, nz: q * c }; board(name, w2, y, 1.7, H - 1.15, 0, .03) }
  for (const q of [-1, 1]) solidBox(x + q * (w + .65) * -c, z + q * (w + .65) * s, 1.3, 3, atan2(s, -c), 'wall')
}
// Bab Fahs: a tall white front with a pointed horseshoe arch inside a square
// frame, under a crest of green tile.
function whiteGate([x, z, dx, dz, w, fr, ar]) {
  const l = hypot(dx, dz), s = dx / l, c = dz / l, a = atan2(s, -c), y = elevation(x, z), W = w + 1.3, H = 8.6, D = 1.5, spring = 3.3;
  const f = (u, h, o) => [x + u * -c + o * s, y + h, z + u * s + o * c], white = 0xffffff;
  // Half of the arch: it swells over the capitals and closes in a point.
  const half = [[w, -1], [w, spring], [w + .22, spring + .5], [w + .2, spring + 1.1], [w - .15, spring + 1.75], [w - .75, spring + 2.35], [w * .32, spring + 2.85], [0, spring + 3.1]];
  site(x, z, () => {
    for (const o of [-D, D]) for (const q of [-1, 1]) {
      for (let i = 1; i < half.length; i++) {
        const [u, h] = half[i - 1], [U, J] = half[i];
        quad(f(q * u, h, o), f(q * W, h, o), f(q * W, J, o), f(q * U, J, o), white, o > 0 ? 1 : .92)
      }
      quad(f(0, spring + 3.1, o), f(q * W, spring + 3.1, o), f(q * W, H, o), f(0, H, o), white, o > 0 ? 1 : .92);
      // Raised frame and mouldings.
      const e = o * 1.06;
      quad(f(q * (W - .55), 0, e), f(q * (W - .4), 0, e), f(q * (W - .4), H - 1, e), f(q * (W - .55), H - 1, e), 0xdcd9cf);
      quad(f(0, H - 1.15, e), f(q * (W - .4), H - 1.15, e), f(q * (W - .4), H - 1, e), f(0, H - 1, e), 0xdcd9cf);
      quad(f(q * (w + .02), spring - .3, e), f(q * (w + .5), spring - .3, e), f(q * (w + .5), spring, e), f(q * (w + .02), spring, e), 0xdcd9cf);
      // Sloping crest of tile.
      quad(f(0, H, o * 1.25), f(q * (W + .15), H, o * 1.25), f(q * (W + .15), H + 1.1, 0), f(0, H + 1.1, 0), 0x2c7a55)
    }
    for (const q of [-1, 1]) {
      for (let i = 1; i < half.length; i++) { const [u, h] = half[i - 1], [U, J] = half[i]; quad(f(q * u, h, -D), f(q * u, h, D), f(q * U, J, D), f(q * U, J, -D), white, .7) }
      quad(f(q * W, -1, -D), f(q * W, -1, D), f(q * W, H, D), f(q * W, H, -D), white, .85);
      quad(f(q * W, H, -D), f(q * W, H, D), f(q * W, H + 1, 0), f(q * W, H, -D), white, .85)
    }
  });
  const name = lettering(fr, ar, '#f3ead2', '#2b4a63', '#2b4a63');
  for (const q of [-1, 1]) {
    board(name, { x: x + q * s * 1.6 + (w + .55) * -c, z: z + q * c * 1.6 + (w + .55) * s, tx: q * c, tz: -q * s, nx: q * s, nz: q * c }, y, .8, 2.1, 0, .03);
    solidBox(x + q * (w + .65) * -c, z + q * (w + .65) * s, 1.3, 3, atan2(s, -c), 'wall')
  }
}
for (const g of GATES) if (!under(g[0], g[1])) (g[7] === LIME ? whiteGate : gate)(g);

// The terrace of Borj al-Hajoui, over the harbour.
pave(BORJ, '#bdb29c');
for (const [x, z] of [[1595, 15952], [1606, 15958], [1612, 15966]]) { const y = elevation(x, z); site(x, z, () => { box(x, y + .4, z, 1.9, .08, .5, 0x8a5f3a, .5); for (const s of [-.75, .75]) box(x + s * cos(.5), y - .1, z + s * sin(.5), .1, .5, .42, 0x2f3a36, .5) }); solidBox(x, z, 1.9, .6, .5, 'guardrail') }
// Old guns of the batteries, pointing to the bay.
for (const [x, z, a] of [[1590, 15683, .5], [1597, 15686, .5], [1584, 15682, .5], [1620, 15966, 1.4], [1612, 15976, 1.5], [1604, 15984, 1.6], [1132, 15612, .1], [1169, 15619, .2]]) {
  const y = elevation(x, z), u = sin(a), v = -cos(a);
  if (under(x, z)) continue;
  block(x, y - .3, z, 1, .85, 1.9, 0x6b4a32, a);
  beam([x - u * 1.1, y + .8, z - v * 1.1], [x + u * 1.7, y + 1.15, z + v * 1.7], .42, 0x2b2e2f);
  for (const q of [-.55, .55]) tube(x + q * cos(a) + u * .5, y, z + q * sin(a) + v * .5, .35, .35, .3, 0x3a2f28, 8);
  solidBox(x, z, 1.4, 2.8, a, 'guardrail')
}

// ---- minarets ----
// Square shafts with panels of tile; the mosque of the kasbah has eight sides.
function tiled(x, z, w, y, H, uv, a = 0, share = .72) {
  for (let i = 0; i < 4; i++) {
    const t = a + i * PI / 2, nx = cos(t), nz = sin(t), b = { x: x + nx * w / 2, z: z + nz * w / 2, nx, nz, tx: nz, tz: -nx };
    board(uv, b, y, w * share, 0, 0, .1, 900, 0, H)
  }
}
export function sidiBouAbid(x, z) {
  // Red brick shaft with a lattice of the same brick, from 1917.
  const y = elevation(x, z) - .5, w = 5, brick = 0xbb7c6c;
  block(x, y, z, w, 25, w, brick);
  tiled(x, z, w, y + 7.5, 7, SEBKA[2]); tiled(x, z, w, y + 16, 7, SEBKA[2]);
  for (const h of [6.6, 15.2, 23.6]) block(x, y + h, z, w + .25, .45, w + .25, 0xb9745f);
  block(x, y + 25, z, w + .5, .5, w + .5, 0xb9745f);
  for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { block(x + i * 1.1, y + 25.5, z + s * 2.5, .65, .9, .3, brick); block(x + s * 2.5, y + 25.5, z + i * 1.1, .3, .9, .65, brick) }
  block(x, y + 25, z, 2.3, 4.8, 2.3, brick); tiled(x, z, 2.3, y + 26.2, 2.6, SEBKA[1]);
  tube(x, y + 29.8, z, 1.4, .12, 1.5, 0x2c8a66, 8);
  for (let k = 0; k < 3; k++) tube(x, y + 31.2 + k * .8, z, .34 - k * .08, .34 - k * .08, .5, 0xd6a93a, 6);
  solidBox(x, z, w, w, 0)
}
{
  const x = 1286, z = 15745, y = elevation(x, z) - 1, R = 2.7;
  tube(x, y, z, R, R, 25, 0xf4efe2, 8);
  for (const h of [9.5, 17, 23.6]) tube(x, y + h, z, R + .15, R + .15, .4, 0xe0d3b2, 8);
  for (let i = 0; i < 8; i++) {
    const t = (i + .5) * PI / 4, nx = cos(t), nz = sin(t), r = R * cos(PI / 8), b = { x: x + nx * r, z: z + nz * r, nx, nz, tx: nz, tz: -nx };
    for (const [h, H] of [[10.5, 5.6], [18, 5]]) board(SEBKA[1], b, y, 1.7, h, 0, .08, 900, 0, H)
  }
  tube(x, y + 25, z, R + .3, R + .3, .5, 0xe0d3b2, 8); tube(x, y + 25.5, z, 1.25, 1.25, 4, 0xf4efe2, 8); tube(x, y + 29.5, z, 1.45, .1, 1.5, 0x2c8a66, 8);
  for (let k = 0; k < 3; k++) tube(x, y + 31 + k * .7, z, .3 - k * .07, .3 - k * .07, .45, 0xd6a93a, 6)
}

// ---- the kasbah ----
{
  // Lamps, a bench and pots of geraniums along the square.
  for (const [x, z] of [[1344, 15690], [1358, 15690], [1343, 15718], [1354, 15719]]) {
    if (under(x, z)) continue;
    const y = elevation(x, z);
    site(x, z, detail => {
      cylinder(x, z, y, .09, 3.3, 0x23282b, 6); box(x, y + 3.3, z, .36, .5, .36, 0xf3e8bd);
      if (detail) { blob(x + .9, y + .55, z, .34, .4, .34, 0x4c7a3b, 6); cylinder(x + .9, z, y, .26, .4, 0xb3603f, 7) }
    });
    solidCircle(x, z, .12)
  }
}

// ---- the Zoco Chico ----
// thin: a single row of tables, where a lane passes in front.
function cafeRow(x, z, dx, dz, u0, u1, uv, tone, thin = false) {
  const w = wallAt(x, z, dx, dz, 24);
  if (!w) return;
  const y = elevation(w.x + w.nx, w.z + w.nz), f = frame(w, y), a = max(u0, -w.left + .3), b = min(u1, w.right - .3);
  if (b - a < 2) return;
  site(w.x + w.nx, w.z + w.nz, detail => {
    quad(f(a, 3.25, .05), f(b, 3.25, .05), f(b, 2.6, 2.9), f(a, 2.6, 2.9), tone, 1.06);
    quad(f(a, 2.6, 2.9), f(b, 2.6, 2.9), f(b, 2.35, 2.91), f(a, 2.35, 2.91), tone, .86);
    if (!detail) return;
    for (let u = a + .8; u < b - .5; u += 1.75) for (const o of thin ? [.6] : low ? [1.3] : [1.1, 2.5]) {
      const p = f(u, 0, o), g = elevation(p[0], p[2]);
      table(p[0], g, p[2], 0xe4e0d2);
      for (const s of [-.6, .6]) { const q = f(u + s, 0, o - .12); chair(q[0], elevation(q[0], q[2]), q[2], w.nx, w.nz, s < 0 ? 0xb98d52 : 0xa3773f) }
    }
  });
  board(uv, w, y, 3, 3.35, (a + b) / 2, .1, 320, .25);
  const c = f((a + b) / 2, 0, thin ? .5 : 1.7);
  solidBox(c[0], c[2], b - a, thin ? .9 : 1.8, atan2(w.tz, w.tx), 'guardrail')
}
pave([1457, 16049, 1457, 16031, 1491, 16033, 1496, 16029, 1514, 16033, 1514, 16048, 1494, 16047], '#c3b8a2');
cafeRow(1474, 16040, 0, -1, -8, 8, lettering('Café Nassim', 'مقهى النسيم', '#7a3b22', '#f7efd8'), 0xa83a2a);
cafeRow(1480, 16040, 0, 1, -6, 6, lettering('Café El Bahja', 'مقهى البهجة', '#1f5f4e', '#f7efd8'), 0x2f6a66);
cafeRow(1503, 16040, .3, 1, -5, 5, lettering('Pension Zaytoun', 'نزل الزيتون', '#f1e6cc', '#5b3418', '#5b3418'), 0xe7dcc0, true);
{
  const w = wallAt(1466, 16042, -1, -.3, 20);
  if (w) board(lettering('Place Souk Dakhel', 'ساحة السوق الداخل', '#1f4f8a', '#ffffff'), w, elevation(w.x + w.nx, w.z + w.nz), 1.1, 2.7)
}
// Street plates, where the map gives both names.
for (const [x, z, dx, dz, fr, ar] of [[1214, 15853, 1, .3, 'Rue Ibn Batouta', 'زنقة ابن بطوطة'], [1446, 16080, 1, 0, 'Rue Ouezzane', 'زنقة وزان'], [1390, 15878, .4, -1, 'Rue Sebou', 'زنقة سبو'], [1629, 16041, 1, 1, 'American Steps', 'دروج الأمريكية']]) {
  const w = wallAt(x, z, dx, dz, 9);
  if (w) board(lettering(fr, ar, '#1f4f8a', '#ffffff'), w, elevation(w.x + w.nx, w.z + w.nz), .9, 2.6, 0, .06, 120)
}

// ---- the Zoco Grande ----
// Place du 9 Avril 1947: beds and palms around a marble fountain.
const SOCCO = { x: 1259, z: 16166, a: 44, b: 25 };
{
  const { x, z, a, b } = SOCCO, ring = (k, t0 = 0, t1 = 2 * PI, n = 40) => Array.from({ length: n + 1 }, (_, i) => t0 + (t1 - t0) * i / n).flatMap(t => [x + a * k * cos(t), z + b * k * sin(t)]);
  pave(ring(1.06), '#c2b49a');
  for (let i = 0; i < 4; i++) {
    const t0 = i * PI / 2 + .26, t1 = (i + 1) * PI / 2 - .26;
    const outer = ring(.9, t0, t1, 14), inner = [];
    for (let k = 14; k >= 0; k--) { const t = t0 + (t1 - t0) * k / 14; inner.push(x + a * .46 * cos(t), z + b * .56 * sin(t)) }
    pave([...outer, ...inner], '#7f9a5c');
    for (const [t, q] of [[.22, .76], [.5, .7], [.78, .76]]) {
      const X = x + a * q * cos(t0 + (t1 - t0) * t), Z = z + b * q * sin(t0 + (t1 - t0) * t);
      add(X, Z, () => palm(X, Z, 9 + 2.5 * rnd(X, Z)));
      solidCircle(X, Z, .3)
    }
    // Low hedge round the bed, flowers inside, two palms.
    const edge = [...outer, ...inner];
    for (let k = 0; k < edge.length; k += 2) {
      const X = edge[k], Z = edge[k + 1], U = edge[(k + 2) % edge.length], V = edge[(k + 3) % edge.length], y = elevation(X, Z), Y = elevation(U, V), l = hypot(U - X, V - Z);
      if (l < .2) continue;
      const nx = -(V - Z) / l * .22, nz = (U - X) / l * .22;
      site(X, Z, () => {
        for (const s of [-1, 1]) quad([X + nx * s, y - .2, Z + nz * s], [U + nx * s, Y - .2, V + nz * s], [U + nx * s, Y + .5, V + nz * s], [X + nx * s, y + .5, Z + nz * s], 0x4f7a3a, s > 0 ? .95 : .75);
        quad([X - nx, y + .5, Z - nz], [U - nx, Y + .5, V - nz], [U + nx, Y + .5, V + nz], [X + nx, y + .5, Z + nz], 0x5f8f49, 1.1)
      })
    }
    for (let k = 0; k < 26; k++) {
      const t = t0 + (t1 - t0) * (.08 + .84 * rnd(k, i)), q = .6 + .24 * rnd(i, k), X = x + a * q * cos(t), Z = z + b * q * sin(t);
      site(X, Z, detail => { if (detail) blob(X, elevation(X, Z) + .22, Z, .34, .26, .34, pick(rnd(k, 5), [0xc9452f, 0xe2b03a, 0xc46a8f, 0x5f8f49, 0xf1efe6]), 5) })
    }
  }
  const y = elevation(x, z), MARBLE = 0xf1eee6;
  tube(x, y - .8, z, 6.2, 6.2, 1.35, MARBLE, 24, 0x9cc4c4); tube(x, y + .55, z, 6.35, 6.35, .14, 0xffffff, 24, 0x9cc4c4);
  tube(x, y + .3, z, .7, .5, 1.7, MARBLE, 10); tube(x, y + 2, z, .5, 2.1, .45, MARBLE, 16, 0x7fbcc4);
  tube(x, y + 2.2, z, .4, .28, 1.2, MARBLE, 8); tube(x, y + 3.4, z, .25, 1, .3, MARBLE, 12, 0x7fbcc4); tube(x, y + 3.6, z, .12, .03, 1.5, 0xe9f4f6, 5);
  for (let i = 0; i < 10; i++) { const t = i * PI / 5; for (let k = 0; k < 4; k++) { const at = q => [x + (4.9 - 3.4 * q) * cos(t), y + .7 + 2.6 * q - 2.1 * q * q, z + (4.9 - 3.4 * q) * sin(t)]; beam(at(k / 4), at((k + 1) / 4), .06, 0xe4f1f4) } }
  solidCircle(x, z, 6.3, 'wall');
  const seats = [];
  for (let i = 0; i < 12; i++) { const t = (i + .5) * PI / 6; if (Math.abs(sin(2 * t)) > .3) seats.push(t) }
  for (const t of seats) {
    const X = x + 11.5 * cos(t), Z = z + 10.5 * sin(t), g = elevation(X, Z), n = atan2(-sin(t), -cos(t));
    site(X, Z, detail => {
      box(X, g + .4, Z, .5, .08, 1.9, 0x8a5f3a, n);
      if (detail) { box(X - .24 * cos(n), g + .5, Z - .24 * sin(n), .07, .5, 1.9, 0x8a5f3a, n); for (const s of [-.75, .75]) box(X - s * sin(n), g - .1, Z + s * cos(n), .42, .5, .1, 0x2f3a36, n) }
    });
    solidBox(X, Z, .6, 1.9, n, 'guardrail')
  }
}
// The cinema on the south side, and terraces along the square.
{
  const w = wallAt(1256, 16196, 0, 1, 60);
  if (w) {
    const y = elevation(w.x + w.nx, w.z + w.nz), f = frame(w, y), a = max(-7, -w.left + .2), b = min(7, w.right - .2), H = min(w.h + 1.6, 10);
    site(w.x + w.nx, w.z + w.nz, () => {
      slab(f, a, b, 3.5, 3.85, 0, 2.2, 0xf4ead0); slab(f, a, b, H - .7, H, 0, .5, 0xb3352c);
      for (const u of [a + .25, b - .75]) slab(f, u, u + .5, -1, H, 0, .4, 0xf4ead0);
      quad(f(a + .8, 0, .1), f(b - .8, 0, .1), f(b - .8, 3.2, .1), f(a + .8, 3.2, .1), 0x27333a, .9);
      for (let u = a + .8; u < b - .7; u += 1.45) quad(f(u, 0, .13), f(u + .1, 0, .13), f(u + .1, 3.2, .13), f(u, 3.2, .13), 0xe9e4d5)
    });
    board(lettering('CINÉMA RIF', 'سينما الريف', '#b3352c', '#fff6e0', '#f0c25a', '800', 'Verdana, sans-serif'), w, y, 5.2, 4.3, (a + b) / 2, .3, 500, .5);
    for (const [u, k, t] of [[a + 1.9, '#27506b', 'Ciné-club'], [b - 1.9, '#c98b2f', 'Matinée']]) board(painted(c => {
      fill(c, 0, 0, 256, 256, k); for (let i = 0; i < 7; i++) lozenge(c, 128, 130, 104 - i * 14, 96 - i * 13, i % 2 ? k : '#f0e3c0');
      c.fillStyle = '#ffffff'; c.font = '800 34px Verdana, sans-serif'; c.textAlign = 'center'; c.fillText(t, 128, 236)
    }), w, y, 1.3, .8, u, .18, 200, .3, 1.9)
  }
  cafeRow(1240, 16192, -.15, 1, -5, 5, lettering('Café Al Manar', 'مقهى المنار', '#27506b', '#f7efd8'), 0x2f5f86);
  cafeRow(1296, 16178, 1, .5, -5, 5, lettering('Salon de thé Jasmin', 'قاعة شاي الياسمين', '#5f7f54', '#fff8e4'), 0xe7dcc0);
  const n = wallAt(1283, 16145, .8, -1, 30);
  if (n) board(lettering('Place du 9 Avril', 'ساحة 9 أبريل', '#1f4f8a', '#ffffff'), n, elevation(n.x + n.nx, n.z + n.nz), 1.3, 3)
}
raiseField();

export { SOCCO, arches, stalls, under, OCHRE, LIME };
