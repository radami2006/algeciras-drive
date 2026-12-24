import { hub } from '../core/hub.js';

// Cars of the traffic brake before a line while it is closed. Each stop is
// [x, z, dx, dz, half]: a point of the line, the way it is approached and half
// the width of the road. Called every frame before the traffic moves.
function holdTraffic(stops) {
  for (const c of hub.trafficCars || []) {
    if (c.loose || c.knocked > 0) continue;
    for (const [x, z, u, v, half] of stops) {
      const dx = x - c.x, dz = z - c.z, ahead = dx * u + dz * v - 2.6;
      if (ahead < (c.v < .3 ? -4 : -1) || ahead > 45 || Math.abs(dx * v - dz * u) > half || Math.sin(c.a) * u - Math.cos(c.a) * v < .6) continue;
      // At the line the brake also takes off what the traffic adds each frame.
      c.v = ahead < .3 ? Math.min(c.v, 0) : Math.min(c.v, Math.sqrt(8 * (ahead - .3)))
    }
  }
}
export { holdTraffic };
