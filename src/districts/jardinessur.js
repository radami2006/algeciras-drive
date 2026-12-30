import { register } from '../core/hub.js';
import { blockedAt, oleander } from '../scene/vegetation.js';
import { fence, floorOf, islands, keep, kerb, light, track, treeAt } from './surkit.js';
import { bench, fountain, paint } from './campo.js';
import { add } from '../scene/world.js';
import { crown } from '../scene/shadetrees.js';
register({ get jardinessur() { return jardinessur } });

// Small gardens and yards of the south traced from the PNOA orthophoto (IGN, CC BY
// 4.0). Plan and crowns are measured on it; heights are approximate.

// ---------------------------- the garden where avenida Gesto por la Paz lands
const GARDEN = [-777.6, 555, -770, 552.5, -763, 562, -752.5, 588, -745.5, 604, -748, 607.5, -757, 606.4, -781, 602.8, -788.6, 600, -789.2, 590, -783, 570];
const CIRCLE = [-771.9, 586.6];
const BEDS = [
  [-775.4, 557.6, -771.6, 558.6, -770.2, 565, -772, 573, -777, 579.6, -780, 586, -780.6, 592.6, -784.6, 599.4, -787.6, 599, -787.4, 588, -783.4, 577, -781.4, 569],
  [-768.6, 570.4, -762.4, 578.6, -767.4, 578.2], [-763.4, 581, -757, 595, -761.4, 592, -766, 585.4],
  [-782.6, 600.2, -779.4, 593.4, -775.6, 591.4, -768.4, 591.6, -762.6, 597.4, -752.8, 601.6, -754, 604.6, -766, 603.4]
];
keep(GARDEN);
floorOf(GARDEN, 'slab', { order: 6.8 });
for (const bed of BEDS) { floorOf(bed, 'lawn', { order: 7.1 }); kerb([...bed, bed[0], bed[1]], 0xcdc4b2, .14, .16) }
{ const ring = Array.from({ length: 24 }, (_, i) => [CIRCLE[0] + 4 * Math.cos(i * Math.PI / 12), CIRCLE[1] + 4 * Math.sin(i * Math.PI / 12)]); floorOf(ring, 'cream', { order: 7.2, edge: '#b3a78f' }) }
fountain(...CIRCLE, 1.3);
for (const [x, z, r, h] of [[-777.4, 571.4, 5.2, 8], [-766, 576.6, 5.4, 8.4], [-773, 594.6, 6, 8.6]]) treeAt(x, z, r, h, 0, .74);
for (const [x, z] of [[-770.4, 601.8], [-762.6, 601.8], [-759.6, 600.6], [-755.8, 602.4]]) for (const [dx, dz] of [[-.7, 0], [.7, .3], [0, -.7]]) add(x, z, detail => oleander(x + dx, z + dz, 2.6, 0, detail));
for (const a of [.6, 2.5, 5.4]) { const x = CIRCLE[0] + 5.3 * Math.cos(a), z = CIRCLE[1] + 5.3 * Math.sin(a); if (!blockedAt(x, z, .6)) bench(x, z, a + Math.PI / 2) }
light(-769.6, 581, 'globe'); light(-765, 599, 'globe');

// ------------------------------- the planter in the roundabout of calle Cielo
{
  const [X, Z] = [-1315.4, 3396.8], ring = Array.from({ length: 21 }, (_, i) => [X + 3.6 * Math.cos(i * Math.PI / 10), Z + 3.6 * Math.sin(i * Math.PI / 10)]);
  islands.push({ x: X, z: Z, r: 7, near: 9, color: 0xb9a07e, dome: .03, draw: detail => { for (const [i, [dx, dz, r, h]] of [[-1.5, -1.6, 1.3, 2.4], [1.6, -.4, 1.4, 2.8], [1.1, 1.6, 1.1, 1.8], [-1.6, 1.2, .8, 1.1]].entries()) { const x = X + dx, z = Z + dz; crown(x, z, r, h + .5, { leaf: i % 2, tint: .9, detail }) } } });
  fence(ring, { h: .62, t: .3, k: 0xb5674a, cap: [0xc27a5a, .05, .07], step: 1.2, smooth: 3, stop: true, gate: -1 })
}

// ------------------------------- the playground on calle José de Espronceda
// Red court round the two grey ones that canchas.js already draws, inside a
// cream wall with taller piers and green wire (Street View, by eye).
const STREET = [-1023.5, 1288, -1034, 1296, -1047, 1307.6, -1053.6, 1315, -1057, 1328, -1057, 1344, -1053.6, 1353.6, -1046, 1361.6, -1035, 1368, -1015, 1372.6, -990, 1377, -957, 1380];
const RED = [-987, 1305, -1023.5, 1288.6, -1033, 1297, -1045, 1308.4, -1051.4, 1316, -1054, 1329, -1054, 1343, -1050.4, 1352.6, -1044, 1359.6, -1034, 1365.4, -1014, 1369.6, -988, 1373];
keep(RED);
floorOf(RED, '#a8685a', { order: 5.5 });
floorOf([-1030.6, 1319, -986.4, 1318, -986.4, 1357.6, -1030.6, 1359], '#a9a59e', { order: 5.6 });
paint([-1048, 1334, -1034, 1348], 7.6, c => { c.strokeStyle = '#e2ddd2'; c.lineWidth = .1; c.strokeRect(-1045.6, 1335, 9.8, 12); c.beginPath(); c.moveTo(-1045.6, 1341); c.lineTo(-1035.8, 1341); c.stroke() });
const CREAMY = { h: .85, t: .26, k: 0xe3d6b4, pier: [1, .36, 1.75, 0xe3d6b4], gates: [[-1051, 1312, 3.6, 'half', 0x2a6b4c, 2.4]], mesh: 1.6, post: [0x2f6a4c, 1, .05], step: 3.4, smooth: 3 };
fence(STREET, CREAMY);
fence([-1023.5, 1288, -984.5, 1304.4, -968, 1300.6, -942, 1291.6], { h: .4, t: .22, k: 0xb9b2a2, mesh: 1.8, post: [0x2f6a4c, 1, .06], step: 3 });
for (const [x, z, r, h] of [[-1043, 1303.6, 3.6, 7.4], [-1036.6, 1300.4, 3.2, 6.6], [-1050, 1317.6, 2.8, 8], [-1033.6, 1324, 2.4, 4.6], [-1054.6, 1340, 1.6, 3.2], [-1003, 1314, 1.7, 3.4], [-982, 1325, 4, 7], [-977, 1336, 3.4, 6], [-984, 1346, 3, 5.6], [-983.4, 1353, 3, 5.6], [-990.4, 1360, 3.8, 7]]) treeAt(x, z, r, h, r > 3 ? 0 : 1, .84);

// ------------------------------------- the corner of calle Paco de Lucía
// Green cycle track round a bed of dry grass, and the white wall behind it.
const LANE = [-832.4, 1694.6, -829, 1696.4, -824.4, 1700.4, -820, 1703, -815, 1704, -809, 1703.4, -803, 1701.4, -798, 1698.4, -792, 1694, -786, 1688.8, -780, 1684, -773, 1678.6];
track(LANE, 2.1, '#5f7f5c', { order: 7.3 });
paint([-834, 1676, -772, 1706], 7.4, c => { c.strokeStyle = '#dcdccf'; c.lineWidth = .1; c.setLineDash([1, 1.4]); c.beginPath(); for (let i = 0; i < LANE.length; i += 2) c.lineTo(LANE[i], LANE[i + 1]); c.stroke(); c.setLineDash([]) });
floorOf([-826, 1685, -816, 1685, -807.4, 1692, -808, 1696, -811, 1700, -818, 1700.4, -826, 1696], 'lawn', { order: 7.1, edge: '#b3a78f', wide: .2 });
fence([-807, 1693, -803, 1689.8, -794, 1690.6, -789, 1687.2, -783, 1682.8], { h: .9, t: .24, k: 0xf0eee8, step: 2.6 });

const jardinessur = { beds: BEDS.length };
export { jardinessur };
