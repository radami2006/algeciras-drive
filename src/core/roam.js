import { hub, register } from './hub.js';
import { elevation, elevations, gridWidth, southDepth, southZ } from './terrain.js';
import { PI, areas, buildings, cos, floor, hypot, key, max, min, nearest, sea, sin } from './network.js';
import { perimeter } from '../data/boundary.js';
register({ get solids() { return solids }, get borderBands() { return borderBands }, get obstacleCell() { return obstacleCell }, get insideRing() { return insideRing }, set insideRing(v) { insideRing = v }, get insideWorld() { return insideWorld }, get insideTown() { return insideTown }, set insideTown(v) { insideTown = v }, get localObstacle() { return localObstacle }, set localObstacle(v) { localObstacle = v }, get solidBox() { return solidBox }, set solidBox(v) { solidBox = v }, get solidCircle() { return solidCircle }, set solidCircle(v) { solidCircle = v }, get noObstacles() { return noObstacles }, get cameraClearance() { return cameraClearance }, set cameraClearance(v) { cameraClearance = v }, get resolveMove() { return resolveMove }, set resolveMove(v) { resolveMove = v }, get freeSpot() { return freeSpot }, set freeSpot(v) { freeSpot = v }, get standHeight() { return standHeight }, get fillTop() { return fillTop }, get overWater() { return overWater }, get insideBuilding() { return insideBuilding } });

// Driving is independent of the street index. Test a short capsule against
// nearby edges, including when there are no mapped roads for kilometres.
const solids = new Map(),
  borderBands = new Map();
const obstacleCell = 20;
// How high each kind of obstacle stands, so a car in the air clears the low
// ones. Kerbs are mounted rather than avoided.
const KERB = .17, ROOF_STEP = .6;
const heights = { building: Infinity, limit: Infinity, parapet: Infinity,
  guardrail: .85, water: .3, vehicle: 1.45, kerb: KERB, wall: 1.1, post: 3 };

function insideRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if ((ring[i + 1] > z) !== (ring[j + 1] > z) &&
      x < (ring[j] - ring[i]) * (z - ring[i + 1]) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside;
  }
  return inside
}

// The car may leave the town outline: only the end of the terrain stops it.
function insideWorld(x, z) {
  return x > -10530 && x < -10560 + (gridWidth - 6) * 6 && z > -9210 && z < southZ + (southDepth - 6) * 6
}

function insideTown(x, z) {
  const edges = borderBands.get(floor(z / 40));
  if (!edges) return false;
  let inside = false;
  for (const [a, b, u, v] of edges) {
    if ((b > z) !== (b + v > z) && x < a + u * (z - b) / v) inside = !inside
  }
  return inside
}

function localObstacle(p, type = 'wall', rise) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    left = min(left, p[i]);
    right = max(right, p[i]);
    top = min(top, p[i + 1]);
    bottom = max(bottom, p[i + 1])
  }
  const obstacle = {
    p,
    type,
    height: heights[type] ?? 1.1,
    rise,
    left: left - 3,
    right: right + 3,
    top: top - 3,
    bottom: bottom + 3
  };
  // left, right, top and bottom are the footprint's bounds. Road decks assign
  // the height of their parapets to top as well: keep that as the crest.
  if (type === 'parapet') {
    const edge = obstacle.top;
    Object.defineProperty(obstacle, 'top', { get: () => edge, set: h => { obstacle.crest = h } })
  }
  for (let i = floor(obstacle.left / obstacleCell); i <= floor(obstacle.right / obstacleCell); i++) {
    for (let j = floor(obstacle.top / obstacleCell); j <= floor(obstacle.bottom / obstacleCell); j++) {
      const id = i * 10000 + j;
      if (!solids.has(id)) solids.set(id, []);
      solids.get(id).push(obstacle)
    }
  }
  return obstacle
}

// The lists of solids that can hold an obstacle of footprint p, instead of
// searching the whole bay for it.
function solidLists(p) {
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  const out = [];
  for (let i = floor((x - 3) / obstacleCell); i <= floor((X + 3) / obstacleCell); i++) for (let j = floor((z - 3) / obstacleCell); j <= floor((Z + 3) / obstacleCell); j++) {
    const list = solids.get(i * 10000 + j);
    if (list) out.push(list)
  }
  return out
}

function solidBox(x, z, w, d, a = 0, type) {
  const p = [];
  for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
    p.push(x + .5 * (u * w * cos(a) - v * d * sin(a)), z + .5 * (u * w * sin(a) + v * d * cos(a)))
  }
  return localObstacle(p, type)
}

// Untyped circles are bollards when thin, otherwise trees, lamps and posts.
function solidCircle(x, z, r, type = r < .2 ? 'wall' : 'post') {
  const p = [];
  for (let i = 0; i < 24; i++) p.push(x + r * cos(i * PI / 12), z + r * sin(i * PI / 12));
  localObstacle(p, type)
}

// Height the car rests on at a point: the ground, a kerbed island, or the
// roof of a building whose top is less than ROOF_STEP above y (the car's
// height), so a car that reaches a roof edge just below it climbs on.
function standHeight(X, Z, base, y = -Infinity) {
  let h = base;
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    const top = obj.type === 'kerb' ? base + KERB : obj.type === 'building' && (obj.fill || roofOf(obj) <= y + ROOF_STEP) ? roofOf(obj) : -Infinity;
    if (top > h && insideRing(X, Z, obj.p)) h = top
  }
  return h
}

// Whether a car whose underside is at y would be inside a building below its roof.
// The highest surface a walker can stand on at a point, at most reach above
// feet height y: the ground, kerbs, parked cars, walls, rails and roofs.
const STANDABLE = { kerb: 1, vehicle: 1, wall: 1, guardrail: 1, building: 1, ramp: 1 };
// A stair or ramp climbs linearly from y0 at (x0, z0) to y1 at (x1, z1).
function rampHeight(obj, X, Z) {
  const {x0, z0, x1, z1, y0, y1} = obj.slope, u = x1 - x0, v = z1 - z0;
  const t = max(0, min(1, ((X - x0) * u + (Z - z0) * v) / (u * u + v * v)));
  return y0 + (y1 - y0) * t
}
function rampObstacle(p, slope) {
  const obj = localObstacle(p, 'ramp');
  obj.slope = slope;
  return obj
}
// A raised walkable floor (a plaza deck): its top, at height y, as a roof
// that walkers, cars and pedestrians stand on.
function floorObstacle(p, y) {
  const obj = localObstacle(p, 'building', y - elevation(p[0], p[1]));
  obj.floor = true;
  return obj
}
// A floor marked fill is solid ground laid over the terrain (a quay apron):
// there is nothing beneath it, so everything stands on top whatever its height.
function fillTop(X, Z) {
  const list = solids.get(key(X, Z, obstacleCell));
  let top = -Infinity;
  if (list) for (const obj of list)
    if (obj.fill && X >= obj.left && X <= obj.right && Z >= obj.top && Z <= obj.bottom && insideRing(X, Z, obj.p)) top = max(top, roofOf(obj));
  return top
}
const onFill = (X, Z) => fillTop(X, Z) > -Infinity;
// Ground height for pedestrians: the terrain or a raised floor over it.
function floorAt(X, Z, base) {
  let h = base;
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (!obj.floor || X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    const top = roofOf(obj);
    if (top > h && insideRing(X, Z, obj.p)) h = top
  }
  return h
}
function walkTop(X, Z, base, y, reach = .45) {
  let h = base;
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (!STANDABLE[obj.type] || X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    const top = obj.type === 'kerb' ? base + KERB : obj.type === 'building' ? roofOf(obj) : obj.type === 'ramp' ? rampHeight(obj, X, Z) : base + obj.height;
    if (top > h && (top <= y + reach || obj.fill && base > .1) && insideRing(X, Z, obj.p)) h = top
  }
  return h
}

function insideBuilding(X, Z, y) {
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (obj.type !== 'building' || obj.fill || X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    if (roofOf(obj) > y + ROOF_STEP && insideRing(X, Z, obj.p)) return true
  }
  return false
}

// How high whatever stops a bullet reaches at a point: buildings to their very
// top, and the low things marked hard (a boat ashore, a stack of pallets).
function shieldTop(X, Z) {
  const list = solids.get(key(X, Z, obstacleCell));
  let top = -Infinity;
  if (list) for (const obj of list) {
    if (obj.type === 'building' ? obj.fill : !obj.hard) continue;
    if (X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    const h = obj.hard ? elevation(X, Z) + obj.height : roofOf(obj);
    if (h > top && insideRing(X, Z, obj.p)) top = h
  }
  return top
}
const stopsShot = (X, Z, y) => shieldTop(X, Z) > y;

// Whether a walker with feet at y would be inside a solid building (not under
// a raised plaza floor, which people may walk beneath).
function insideSolid(X, Z, y) {
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (obj.type !== 'building' || obj.floor || X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    if (roofOf(obj) > y + ROOF_STEP && insideRing(X, Z, obj.p)) return true
  }
  return false
}

// Open water: the sea, or a mapped water area that no road crosses.
// under: also the water beneath a quay apron, for swimmers.
function overWater(X, Z, under = false) {
  if (!under && onFill(X, Z)) return false;
  if (elevation(X, Z) < .1 || (!elevations && insideRing(X, Z, sea))) return true;
  const list = solids.get(key(X, Z, obstacleCell));
  if (list) for (const obj of list) {
    if (obj.type !== 'water' || X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
    const road = nearest(X, Z);
    if (road && road.dist < road.s.w / 2) continue;
    if (insideRing(X, Z, obj.p)) return true
  }
  return false
}
for (let i = 0; i < perimeter.length; i += 2) {
  const j = (i + 2) % perimeter.length,
    a = perimeter[i],
    b = perimeter[i + 1],
    u = perimeter[j] - a,
    v = perimeter[j + 1] - b;
  for (let k = floor(min(b, b + v) / 40); k <= floor(max(b, b + v) / 40); k++) {
    if (!borderBands.has(k)) borderBands.set(k, []);
    borderBands.get(k).push([a, b, u, v])
  }
}
for (const [h, p] of buildings) localObstacle(p, 'building', h);

// A building's roof stands its height above the ground at its first corner,
// as the facades draw it, so a car in the air can clear it and land on it.
// The terrain loads after this module, so measure the roof on first use.
function roofOf(obj) {
  if (obj.rise === undefined) return undefined;
  if (obj.roof === undefined && elevations) obj.roof = elevation(obj.p[0], obj.p[1]) + obj.rise;
  return obj.roof ?? Infinity
}
for (const [kind, p] of areas)
  if (kind === 'water') localObstacle(p, 'water');
solidBox(-754, -999, 96, 60, -1.55);
solidBox(-2262, -3674, 124, 145, .12);
const noObstacles = [];

// Query the same footprints as the physics code. Storing a second, densely
// sampled copy of every wall just for a 10 metre camera ray is expensive.
function cameraClearance(x, z, a, d, y = -Infinity) {
  const dx = -sin(a), dz = cos(a);
  const x1 = x + dx * (d + 1), z1 = z + dz * (d + 1);
  const left = min(x,x1), right = max(x,x1), top = min(z,z1), bottom = max(z,z1);
  for (let i = floor(left / obstacleCell); i <= floor(right / obstacleCell); i++)
    for (let j = floor(top / obstacleCell); j <= floor(bottom / obstacleCell); j++) {
      const list = solids.get(i * 10000 + j);
      if (!list) continue;
      for (const obj of list) {
        if (obj.type !== 'building' || roofOf(obj) < y || left > obj.right || right < obj.left ||
            top > obj.bottom || bottom < obj.top) continue;
        const p = obj.p;
        for (let k = 0, l = p.length - 2; k < p.length; l = k, k += 2) {
          const X = p[l] - x, Z = p[l+1] - z, u = p[k] - p[l], v = p[k+1] - p[l+1];
          const det = dx * v - dz * u;
          if (!det) continue;
          const s = (X * dz - Z * dx) / det;
          if (s < 0 || s > 1) continue;
          const t = (X * v - Z * u) / det;
          if (t > 0 && t < d + 1) d = max(.5, t - 1)
        }
      }
    }
  return d
}

function resolveMove(X, Z, a, placing = false, walking = false, track = null, lift = 0) {
  // A car in the air crosses the sea; it only stops on the ground.
  if (!insideWorld(X, Z) || lift < .3 && !onFill(X, Z) && (elevation(X, Z) < .1 || (!elevations && insideRing(X,Z,sea)))) return null;
  const deck=hub.roadMove(X,Z,a,placing,walking,track);
  if (deck!==undefined) return deck;
  const list = solids.get(key(X, Z, obstacleCell)) || noObstacles;
  const radius = walking ? .32 : 1.02, reach = walking ? 0 : 1;
  const dx = sin(a) * 1.14, dz = -cos(a) * 1.14;
  const y = elevation(X, Z) + lift;
  let contact = false;
  for (let pass = 0; pass < 3; pass++) {
    let corrected = false;
    for (const obj of list) {
      if (obj.disabled) continue;
      if (X < obj.left || X > obj.right || Z < obj.top || Z > obj.bottom) continue;
      // Drive up onto kerbed islands, and over whatever the car has jumped.
      // Raised floors never block walkers or placement: walkTop decides
      // whether a walker can step up onto them.
      if (obj.floor && (walking || placing || obj.fill)) continue;
      if (!placing && (obj.type === 'kerb' || walking && obj.type === 'ramp' || (obj.crest !== undefined ? y > obj.crest : obj.rise !== undefined ? y > roofOf(obj) - ROOF_STEP : lift > obj.height))) continue;
      // The player's heavy car shoves parked cars aside (see traffic.js)
      // instead of stopping at them.
      if (obj.type === 'vehicle' && !walking && !placing) continue;
      const p = obj.p;
      if (obj.type === 'water') {
        const road = nearest(X, Z);
        if (road && road.dist < road.s.w / 2) continue
      }
      if (placing && insideRing(X, Z, p)) return null;
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length,
          x0 = p[j],
          z0 = p[j + 1],
          u = p[k] - x0,
          v = p[k + 1] - z0;
        const len = u * u + v * v;
        if (!len) continue;
        for (let l = -reach; l <= reach; l++) {
          const rx = X + dx * l - x0,
            rz = Z + dz * l - z0,
            t = max(0, min(1, (rx * u + rz * v) / len));
          const nx = rx - u * t,
            nz = rz - v * t,
            d2 = nx * nx + nz * nz;
          if (d2 >= radius * radius) continue;
          if (placing || d2 < .000001) return null;
          const amount = (radius + .001) / Math.sqrt(d2) - 1;
          X += nx * amount;
          Z += nz * amount;
          corrected = contact = true
        }
      }
    }
    if (!corrected) break
  }
  if (contact && (!insideWorld(X, Z) || lift < .3 && !onFill(X, Z) && elevation(X, Z) < .1)) return null;
  return {
    x: X,
    z: Z,
    contact
  }
}
// Choose a clear spot near the selected map point, never inside a footprint.
function freeSpot(X, Z, a, walking = false, track = null) {
  if (!insideWorld(X, Z)) return null;
  for (let radius = 0; radius <= 75; radius += 3) {
    const steps = max(1, radius * 2);
    for (let i = 0; i < steps; i++) {
      const b = i * PI * 2 / steps;
      const pt = resolveMove(X + radius * cos(b), Z + radius * sin(b), a, true, walking, track);
      if (pt && (!walking || hub.outsideCoupe(pt.x,pt.z))) return pt
    }
  }
  return null
}

export { solidLists, insideWorld, solids, borderBands, obstacleCell, insideRing, insideTown, localObstacle, solidBox, solidCircle, noObstacles, cameraClearance, resolveMove, freeSpot, standHeight, overWater, insideBuilding, insideSolid, shieldTop, stopsShot, roofOf, walkTop, rampObstacle, floorObstacle, floorAt };
