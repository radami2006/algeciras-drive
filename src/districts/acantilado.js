import { elevations, gridWidth } from '../core/terrain.js';
import { nearest } from '../core/network.js';

// The relief ends in a step at the sea, so the cliffs of San Garcia, La
// Ballenera and the road to the lighthouse stood in teeth of six metres. As
// core/shores.js does for beaches, the edge of the land is softened; here it
// becomes a narrow strip of shingle and then the cliff. Runs before the city is
// drawn. Heights are stored in twentieths of a metre.
const REACH = 5, UNIT = 20, { ceil, exp, floor, log, max, min, round } = Math;
const bell = [];
for (let i = -REACH; i <= REACH; i++) bell.push(exp(-i * i / 7));
const total = bell.reduce((a, b) => a + b, 0);
const COAST = [[150, 1560, 860, 2290], [440, 2230, 900, 2830], [-250, 4600, 1000, 5260]];
if (elevations) for (const [x0, z0, x1, z1] of COAST) {
  const i0 = floor((x0 + 10560) / 6), j0 = floor((z0 + 9240) / 6), w = ceil((x1 - x0) / 6), d = ceil((z1 - z0) / 6), h = elevations;
  const row = new Float32Array(w * (d + 2 * REACH)), put = [];
  for (let j = -REACH; j < d + REACH; j++) for (let i = 0; i < w; i++) {
    let t = 0;
    for (let k = -REACH; k <= REACH; k++) if (h[(j + j0) * gridWidth + i + i0 + k] >= 2) t += bell[k + REACH];
    row[(j + REACH) * w + i] = t / total
  }
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    let m = 0;
    for (let k = 0; k <= 2 * REACH; k++) m += row[(j + k) * w + i] * bell[k];
    m /= total;
    if (m < .05 || m > .985) continue;
    const at = (j + j0) * gridWidth + i + i0, now = h[at], road = nearest((i + i0) * 6 - 10560, (j + j0) * 6 - 9240);
    const free = road ? max(0, min(1, (road.dist - road.s.w / 2 - 2.5) / 7)) : 1;
    if (!free) continue;
    // Metres from the softened edge, nearly, and the height that goes with them.
    const away = 6.95 * log(m / (1 - m)), level = UNIT * (away < 7 ? max(-1, away * .16) : 1.12 + (away - 7) * 1.25);
    put.push(at, round(now + ((now < 2 ? min(level, 30) : min(now, level)) - now) * free))
  }
  for (let k = 0; k < put.length; k += 2) h[put[k]] = put[k + 1]
}
