import { register } from '../core/hub.js';
import { blockedAt, oleander } from '../scene/vegetation.js';
import { fence, floorOf, islands, keep, kerb, light, treeAt } from './surkit.js';
import { bench, fountain } from './campo.js';
import { add } from '../scene/world.js';
import { crown } from '../scene/shadetrees.js';
register({ get jardinessur() { return jardinessur } });

// Two small gardens of the south traced from the PNOA orthophoto (IGN, CC BY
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
const jardinessur = { beds: BEDS.length };
export { jardinessur };
