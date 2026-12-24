import { PI, atan2, cos, floor, nearest, sin } from '../core/network.js';
import { insideRing } from '../core/roam.js';
import { parked, parkingColors } from '../scene/streets.js';

// Bays of the car parks rebuilt in the north of the city. It loads before
// parking.js, which builds every parked car of the map in one go; the lines
// are painted by the modules that draw each place.
const chance = (a, b) => Math.abs(sin(a * 12.9 + b * 78.2) * 43758.5) % 1;
const POOLS = [-1788.6,-378.1,-1846.2,-316.5,-1848.6,-309.4,-1846.5,-302.2,-1836.3,-291.6,-1817.3,-281,-1807.8,-279.6,-1747.6,-343.6,-1746.3,-349.7,-1786.1,-378.1];
// [ring, x, z, direction of the row, offsets of the rows, reach, share taken]
const LOTS = [[POOLS, -1800, -330, atan2(28, -26), [-13, -7.6, 8, 13.4, 25, 30.4], 34, .5]];
const bays = [];
for (const [ring, x, z, a, rows, reach, share] of LOTS) for (const t of rows) for (let s = -reach; s <= reach; s += 2.7) {
  const X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t;
  if (![[-2, -2.6], [2, 2.6], [2, -2.6], [-2, 2.6]].every(([i, j]) => insideRing(X + i, Z + j, ring)) || (nearest(X, Z)?.dist ?? 99) < 5.5) continue;
  bays.push([X, Z, a]); if (chance(s, t + x) < share) parked(X, Z, a + (chance(t, s) < .5 ? 0 : PI), parkingColors[floor(chance(s + 5, t) * parkingColors.length)])
}

export { bays };
