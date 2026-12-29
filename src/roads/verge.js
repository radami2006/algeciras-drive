import { PI, cos, hypot, key, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, insideRing } from '../core/roam.js';
import { laneGap } from '../scene/streets.js';
import { corners } from './junctions.js';

// Where street furniture may stand. Nothing with a post belongs on a
// carriageway, nor on the asphalt that the kerb radii add at a junction.

// Metres from a point to the nearest asphalt; negative on it.
function roadGap(x, z) {
  let gap = laneGap(x, z);
  for (const q of corners.get(key(x, z)) || []) {
    if (q.plain || !insideRing(x, z, [q.X, q.Z, ...q.A, q.ox, q.oz, ...q.B])) continue;
    gap = min(gap, q.r - hypot(x - q.ox, z - q.oz))
  }
  return gap
}
const free = (x, z, gap) => roadGap(x, z) >= gap && !insideBuilding(x, z, elevation(x, z) + .5);

// The place for a post wanted at (x, z): there, or farther out along (u, v),
// or the closest pavement around. Null where there is none within reach.
function verge(x, z, u, v, gap = .3, reach = 5) {
  for (let t = 0; t <= reach; t += .25) if (free(x + u * t, z + v * t, gap)) return { x: x + u * t, z: z + v * t };
  for (let r = .5; r <= reach + 2; r += .5) for (let i = 0; i < 16; i++) {
    const X = x + r * cos(i * PI / 8), Z = z + r * sin(i * PI / 8);
    if (free(X, Z, gap)) return { x: X, z: Z }
  }
  return null
}

// The post of a traffic light at a crossing (x, z) of a street w wide that
// runs along (u, v); e tells which way the traffic it stops is going. The
// streets draw the post and roadlife.js lights its lamps in the same place.
const posts = new Map();
function signalPost(x, z, u, v, w, e) {
  const id = x + ',' + z + ',' + e;
  if (!posts.has(id)) {
    const r = w * .5 + .51;
    posts.set(id, verge(x - e * v * r - e * u * 2.7, z + e * u * r - e * v * 2.7, -e * v, e * u))
  }
  return posts.get(id)
}

export { roadGap, verge, signalPost };
