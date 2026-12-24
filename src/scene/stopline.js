import { hub } from '../core/hub.js';

// Cars of the traffic brake before a line while it is closed. Each stop is
// [x, z, dx, dz, half]: a point of the line, the way it is approached and half
// the width of the road. Called every frame before the traffic moves.
function holdTraffic(stops) {
  for (const c of hub.trafficCars || []) {
    if (c.loose || c.knocked > 0) continue;
    for (const [x, z, u, v, half] of stops) {
      const dx = x - c.x, dz = z - c.z, ahead = dx * u + dz * v - 2.6;
      if (ahead < -1 || ahead > 45 || Math.abs(dx * v - dz * u) > half || Math.sin(c.a) * u - Math.cos(c.a) * v < .6) continue;
      c.v = Math.min(c.v, Math.sqrt(8 * Math.max(0, ahead)))
    }
  }
}
export { holdTraffic };
