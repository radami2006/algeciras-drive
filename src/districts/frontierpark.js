import { PI, floor, sin } from '../core/network.js';
import { parked, parkingColors } from '../scene/streets.js';

// The car park of the open frontier, painted in lalinea.js. It loads before
// parking.js, which builds every parked car of the map in one go.
// Cars of the people who now walk or drive across.
for (const [z, a] of [[-2779.4, 0], [-2758, PI], [-2753, 0], [-2730.6, PI]]) for (let i = 0; i < 27; i++) {
  const r = Math.abs(sin(i * 12.9 + z) * 43758.5) % 1;
  if (r < .62) parked(8300.35 + i * 2.7, z, a, parkingColors[floor(r * 30) % parkingColors.length])
}
