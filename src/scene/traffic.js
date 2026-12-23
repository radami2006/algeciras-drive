import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { abs, atan2, cos, hypot, index, junctions, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, overWater, standHeight } from '../core/roam.js';
import { streetKinds , localKind} from '../vehicle/kinds.js';
import { sunUniforms } from './daylight.js';
import { randomCrew } from './crew.js';
import { crash } from './sfx.js';

// Moving traffic around the player. Each car follows the road network in
// the right-hand lane, picks an exit at every junction and slows behind the
// car ahead. Two cars that meet share the blow by their weight: the one
// rammed is knocked away sliding and spinning, and the player loses speed. A car
// that has been knocked about rejoins the nearest road once it stops. A hit
// also throws it up, pitching and rolling; one that lands on its roof, or
// a parked car shoved off its spot (loose), stays where it ends up.
const COUNT = 26, NEAR = 70, FAR = 230, GONE = 280;
const EVERYDAY = [0, 0, 0, 1, 1, 1, 2, 3, 3, 4, 5, 5, 5, 6, 6, 8, 9, 9, 10, 7, 11, 12, 0, 1, 5];
const PAINTS = [0xf2f2ef, 0xf2f2ef, 0xb9bec4, 0x8d939a, 0x1c1f24, 0x1c1f24, 0xb3191f, 0x1f4e9a, 0x2d6e9e, 0x2f5d3a, 0xe0b21a, 0xd46a1c, 0x6d2433];
const cars = [];
hub.trafficCars = cars;

const lane = s => min(2.2, s.w * .24);
const cruise = s => s.w < 6 ? 8 : s.w < 8 ? 11.5 : 14.5;
const ends = (s, dir) => dir > 0 ? [s.X, s.Z] : [s.x, s.z];

// A random road segment some distance from (px, pz), from the road index.
function roadNear(px, pz, rMin, rMax) {
  for (let tries = 0; tries < 12; tries++) {
    const a = Math.random() * 6.283, r = rMin + Math.random() * (rMax - rMin);
    const x = px + cos(a) * r, z = pz + sin(a) * r;
    const list = index.get(Math.floor(x / 48) * 10000 + Math.floor(z / 48));
    if (!list?.length) continue;
    const s = list[Math.floor(Math.random() * list.length)];
    // Bridges and tunnels are drawn apart from the street network: their
    // segments lie on the ground under the deck, so traffic keeps off them.
    if (s.d < 6 || s.route.structure) continue;
    return s
  }
  return null
}

function place(c, s, dir, t) {
  c.s = s; c.dir = dir; c.t = t;
  c.v = c.cruise = cruise(s) * (.8 + Math.random() * .35);
  const p = lanePoint(c);
  c.x = p.x; c.z = p.z; c.a = p.a
}

function lanePoint(c) {
  const s = c.s, u = c.dir > 0 ? c.t / s.d : 1 - c.t / s.d;
  const fx = (s.X - s.x) / s.d * c.dir, fz = (s.Z - s.z) / s.d * c.dir, off = lane(s);
  return {x: s.x + (s.X - s.x) * u - fz * off, z: s.z + (s.Z - s.z) * u + fx * off, a: atan2(fx, -fz)}
}

function body(kind) {
  return {kind, color: new THREE.Color(), matrix: new THREE.Matrix4(), bounds: new THREE.Sphere(new THREE.Vector3(), 3),
    knocked: 0, held: 0, slow: 0, vx: 0, vz: 0, spin: 0, hitT: 0, y: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, loose: false,
    // Wheel angle, steering, brake lights and lights for the shader, and who rides inside.
    drive: {x: 0, y: 0, z: 0, w: 0}, crew: null}
}
// A parked car hit by the player joins the moving cars as a loose body.
function loosen(kind, paint, x, z, a) {
  const c = body(kind);
  c.color.setHex(paint);
  c.x = x; c.z = z; c.a = a; c.loose = true; c.knocked = 1e9; c.v = 0;
  cars.push(c);
  return c
}
// Sound of a hit at speed v (m/s), fainter away from the player.
function bang(v, x, z) {
  const far = hypot(x - hub.x, z - hub.z);
  if (far < 3.4 && !hub.walker) { hub.story?.hit(v); hub.jolt?.(v) }
  if (far < 120) crash(min(1, v / 30) * max(.15, 1 - far / 120))
}
hub.bang = bang;

function spawnCar(px, pz, rMin) {
  const s = roadNear(px, pz, rMin, FAR);
  if (!s) return null;
  const c = body(localKind(EVERYDAY[Math.floor(Math.random() * EVERYDAY.length)], s.x, s.z));
  const kind = streetKinds[c.kind];
  c.color.setHex(kind.fixed ? kind.coat : PAINTS[Math.floor(Math.random() * PAINTS.length)]);
  c.crew = randomCrew(kind);
  place(c, s, Math.random() < .5 ? 1 : -1, Math.random() * s.d);
  // Never on top of another car.
  if (hypot(c.x - hub.x, c.z - hub.z) < 14 || cars.some(o => hypot(o.x - c.x, o.z - c.z) < 11)) return null;
  return c
}

// At the end of a segment, take another road leaving the junction; turn
// back only at a dead end.
function nextRoad(c) {
  const [jx, jz] = ends(c.s, c.dir), j = junctions.get(jx + ',' + jz);
  const options = j ? j.links.filter(l => l !== c.s && !l.route.structure) : [];
  if (!options.length) { c.dir = -c.dir; c.t = 0; return }
  const l = options[Math.floor(Math.random() * options.length)];
  const forward = l.x === jx && l.z === jz;
  c.s = l; c.dir = forward ? 1 : -1; c.t = 0;
  c.cruise = cruise(l) * (.8 + Math.random() * .35)
}

// Overlap of two cars as rectangles (half width, half length): the push
// that separates b from a along the shallowest axis, or null.
function overlap(ax, az, aa, aw, al, bx, bz, ba, bw, bl) {
  const axes = [[cos(aa), sin(aa)], [sin(aa), -cos(aa)], [cos(ba), sin(ba)], [sin(ba), -cos(ba)]];
  const dx = bx - ax, dz = bz - az;
  let best = Infinity, nx = 0, nz = 0;
  for (const [ux, uz] of axes) {
    const ra = aw * abs(ux * cos(aa) + uz * sin(aa)) + al * abs(ux * sin(aa) - uz * cos(aa));
    const rb = bw * abs(ux * cos(ba) + uz * sin(ba)) + bl * abs(ux * sin(ba) - uz * cos(ba));
    const d = dx * ux + dz * uz, gap = ra + rb - abs(d);
    if (gap <= 0) return null;
    if (gap < best) { best = gap; nx = d < 0 ? -ux : ux; nz = d < 0 ? -uz : uz }
  }
  return {depth: best, nx, nz}
}

// lift: how hard the hit throws the car up (m/s), with some pitch and roll.
function knock(c, vx, vz, spin, lift = 0, side = 0) {
  if (!c.loose) c.knocked = 2.5 + Math.random();
  c.vx = vx; c.vz = vz; c.spin = spin;
  c.v = 0;
  if (lift > .5) {
    c.vy = Math.max(c.vy, lift);
    c.vr += side * lift * .55 + (Math.random() - .5) * lift * .3;
    c.vp += (Math.random() - .5) * lift * .5
  }
}

// Nobody stays in a car on its roof: they climb out and run, and it is left
// where it lies.
function abandon(c) {
  if (!c.crew) return;
  c.crew.forEach((who, i) => hub.ejectDriver?.(c.x + cos(c.a) * (i % 2 ? 1.7 : -1.7), c.z + sin(c.a) * (i % 2 ? 1.7 : -1.7)));
  c.crew = null; c.loose = true
}

// Back on the road after a knock: the nearest segment, facing the way the
// car points, in its lane.
function rejoin(c) {
  const list = index.get(Math.floor(c.x / 48) * 10000 + Math.floor(c.z / 48)) || [];
  let best = null;
  for (const s of list) {
    if (s.route.structure) continue;
    const dx = s.X - s.x, dz = s.Z - s.z, t = max(0, min(1, ((c.x - s.x) * dx + (c.z - s.z) * dz) / (s.d * s.d)));
    const d = hypot(c.x - s.x - dx * t, c.z - s.z - dz * t);
    if (!best || d < best.d) best = {s, d, t}
  }
  if (!best || best.d > 12) return false;
  const s = best.s, along = sin(c.a) * (s.X - s.x) - cos(c.a) * (s.Z - s.z), dir = along >= 0 ? 1 : -1;
  c.s = s; c.dir = dir; c.t = dir > 0 ? best.t * s.d : (1 - best.t) * s.d;
  c.cruise = cruise(s) * (.8 + Math.random() * .35);
  return true
}

const wrap = a => atan2(sin(a), cos(a));
const tumble = new THREE.Quaternion(), euler = new THREE.Euler(), lift = new THREE.Vector3(), spot = new THREE.Vector3(), unit = new THREE.Vector3(1, 1, 1);
function updateTraffic(dt) {
  if (hub.flat || hub.flight || !hub.car) return false;
  const px = hub.walker?.x ?? hub.x, pz = hub.walker?.z ?? hub.z;
  for (let i = cars.length - 1; i >= 0; i--)
    // Far away, or stuck for long where nobody is near enough to notice.
    if (!cars[i].guide && hypot(cars[i].x - px, cars[i].z - pz) > (cars[i].held > 12 ? NEAR : GONE)) cars.splice(i, 1);
  const moving = cars.filter(c => !c.loose).length;
  let budget = 3;
  let running = moving;
  while (running < COUNT && budget--) {
    running++;
    const c = spawnCar(px, pz, !cars.spawned ? 25 : NEAR);
    if (c) cars.push(c)
  }
  cars.spawned = true;

  // The player's car as an obstacle and a battering ram.
  const kind = streetKinds[hub.carKind ?? 0], half = kind.length / 2, mine = kind.wide / 2 + .04;
  const weight = hub.vehicleType ? 6000 : kind.drive.mass, night = sunUniforms.lampK.value;
  const airborne = hub.car.position.y - elevation(hub.x, hub.z) > 1.3;
  const pvx = sin(hub.angle) * hub.speed, pvz = -cos(hub.angle) * hub.speed;

  // Parked cars the player drives into come loose and join the bodies.
  if (!airborne && !hub.walker && hub.parkedNear)
    for (const p of hub.parkedNear()) {
      if (abs(p.x - hub.x) > 7 || abs(p.z - hub.z) > 7) continue;
      if (overlap(hub.x, hub.z, hub.angle, mine, half, p.x, p.z, p.a, streetKinds[p.kind].wide / 2, (streetKinds[p.kind]?.length ?? 4.4) / 2)) hub.unpark(p)
    }
  for (const c of cars) {
    const len = (streetKinds[c.kind]?.length ?? 4.4) / 2;
    c.hitT = max(0, c.hitT - dt);
    if (c.knocked > 0) {
      // Sliding after a hit: friction, spin, and walls stop it.
      c.knocked -= dt;
      const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt;
      if (insideBuilding(nx, nz, elevation(nx, nz) + .5 + c.y) || overWater(nx, nz)) {
        const sp = hypot(c.vx, c.vz);
        if (sp > 4) bang(sp * .7, c.x, c.z);
        c.vx *= -.3; c.vz *= -.3
      } else { c.x = nx; c.z = nz }
      // In the air it flies on, tumbling; on the ground it slides to a stop.
      c.vy -= 14 * dt; c.y += c.vy * dt;
      c.pitch += c.vp * dt; c.roll += c.vr * dt;
      if (c.y <= 0) {
        c.y = 0;
        if (c.vy < -3) { bang(-c.vy * 1.4, c.x, c.z); c.vy *= -.25; c.vp *= .5; c.vr *= .5 }
        else {
          c.vy = 0;
          // Settle on its wheels, its side or its roof, whichever is nearest.
          const flat = Math.round(c.roll / (Math.PI / 2)) * (Math.PI / 2);
          c.roll += (flat - c.roll) * min(1, dt * 6); c.pitch += (0 - c.pitch) * min(1, dt * 6);
          c.vr *= Math.exp(-6 * dt); c.vp *= Math.exp(-6 * dt)
        }
        const f = Math.exp(-1.6 * dt);
        c.vx *= f; c.vz *= f
      }
      c.a += c.spin * dt; c.spin *= Math.exp(-(c.y > 0 ? .3 : 1.8) * dt);
      const upright = abs(wrap(c.roll)) < .3;
      if (!upright && c.knocked < 1 && c.knocked > 0) {
        c.knocked = 1e9;
        abandon(c)
      }
      if (c.knocked <= 0 && c.y === 0 && hypot(c.vx, c.vz) < 1 && !c.guide && !rejoin(c)) c.knocked = .5
      if (c.knocked <= 0) { c.roll = c.pitch = 0 }
    } else if (c.guide) c.guide(c, dt); // on a route of its own (play/story.js)
    else {
      // Keep a gap behind whatever is ahead in the lane, the player included.
      // Speeds follow a steady braking curve down to a bumper gap of 2 m.
      let limit = c.cruise, blocker = null;
      const fx = sin(c.a), fz = -cos(c.a);
      const ahead = (ox, oz, reach, wide, who) => {
        const dx = ox - c.x, dz = oz - c.z, along = dx * fx + dz * fz, side = abs(dx * fz - dz * fx);
        if (along <= 0 || along > 34 || side >= wide) return;
        const v = Math.sqrt(10 * max(0, along - len - reach - 2));
        if (v < limit) { limit = v; blocker = who }
      };
      for (const o of cars) {
        if (o === c || abs(o.x - c.x) > 34 || abs(o.z - c.z) > 34) continue;
        const same = fx * sin(o.a) - fz * cos(o.a);
        // Oncoming cars pass close by on narrow streets. When cars from
        // different streets wait for each other, the one that waits longest goes.
        if (same < .5 && c.held > 3 && !(o.loose || o.held > c.held)) continue;
        ahead(o.x, o.z, (streetKinds[o.kind]?.length ?? 4.4) / 2, same < -.6 ? 1.3 : 2.1, o)
      }
      ahead(hub.x, hub.z, half, 2.1, hub);
      if (hub.walker) ahead(hub.walker.x, hub.walker.z, .5, 1.9, hub);
      const before = c.v;
      c.v = max(0, c.v + max(-11 * dt, min(2.6 * dt, limit - c.v)));
      c.slow = c.slow * Math.exp(-dt * 6) + (before - c.v);
      c.held = c.v < .3 && blocker && blocker !== hub ? c.held + dt : c.v > 2 ? 0 : c.held;
      // Offset from the lane (a turn, a knock) fades out by itself, so the
      // body never trails behind the distance it has really covered.
      const from = lanePoint(c), s0 = c.s, d0 = c.dir;
      let ox = c.x - from.x, oz = c.z - from.z;
      c.t += c.v * dt;
      while (c.t > c.s.d) { c.t -= c.s.d; nextRoad(c) }
      const p = lanePoint(c);
      if (c.s !== s0 || c.dir !== d0) { ox = c.x + fx * c.v * dt - p.x; oz = c.z + fz * c.v * dt - p.z }
      const keep = Math.exp(-dt * min(4, .4 + c.v * .5));
      c.x = p.x + ox * keep; c.z = p.z + oz * keep;
      const turn = wrap(p.a - c.a) * min(1, dt * min(5, c.v));
      c.a += turn;
      c.drive.x -= c.v * dt / streetKinds[c.kind].shape.r;
      c.drive.y += (max(-.5, min(.5, -turn / dt * 2.6 / max(2, c.v))) - c.drive.y) * min(1, dt * 7);
      c.drive.z = c.v < .4 && blocker || c.slow > .12 ? 1 : 0
    }

    // Rammed by the player: the traffic car flies off, the player barely slows.
    if (!airborne && !hub.walker && c.y < 1.2) {
      const hit = overlap(hub.x, hub.z, hub.angle, mine, half, c.x, c.z, c.a, streetKinds[c.kind].wide / 2, len);
      if (hit) {
        c.x += hit.nx * hit.depth; c.z += hit.nz * hit.depth;
        const into = pvx * hit.nx + pvz * hit.nz;
        if (into > 1 && c.hitT <= 0) {
          // An inelastic blow, a fifth of it bouncing back.
          const share = weight / (weight + (c.dead ? .7 : 1) * streetKinds[c.kind].drive.mass);
          const push = into * share * 1.2 + .6;
          const turn = (hit.nx * pvz - hit.nz * pvx) / max(1, abs(hub.speed));
          // Hit from the side it rolls away; head-on it rears up.
          const side = (hit.nx * cos(c.a) + hit.nz * sin(c.a));
          knock(c, hit.nx * push + pvx * .12, hit.nz * push + pvz * .12, turn * (1 + into * .1) + (Math.random() - .5) * min(1, into * .1),
            into > 13 ? (into - 13) * .16 + .6 : 0, side);
          const lost = into * (1 - share) * 1.2 * abs(hit.nx * sin(hub.angle) - hit.nz * cos(hub.angle));
          hub.speed = Math.sign(hub.speed) * max(0, abs(hub.speed) - lost * .8);
          c.hitT = .25;
          bang(into, c.x, c.z)
        }
      }
    }
  }

  // Knocked cars shunt the cars they slide into.
  for (const c of cars) {
    if (c.knocked <= 0) continue;
    const sp = hypot(c.vx, c.vz);
    if (sp < 2) continue;
    for (const o of cars) {
      if (o === c || abs(o.x - c.x) > 6 || abs(o.z - c.z) > 6) continue;
      const hit = overlap(c.x, c.z, c.a, streetKinds[c.kind].wide / 2, (streetKinds[c.kind]?.length ?? 4.4) / 2, o.x, o.z, o.a, streetKinds[o.kind].wide / 2, (streetKinds[o.kind]?.length ?? 4.4) / 2);
      if (!hit) continue;
      o.x += hit.nx * hit.depth; o.z += hit.nz * hit.depth;
      const into = c.vx * hit.nx + c.vz * hit.nz;
      if (into > 1) {
        knock(o, o.vx + hit.nx * into * .7, o.vz + hit.nz * into * .7, (Math.random() - .5) * min(2, into * .2), into > 13 ? (into - 13) * .14 : 0, (Math.random() - .5) * 2);
        c.vx -= hit.nx * into * .5; c.vz -= hit.nz * into * .5;
        if (o.hitT <= 0) { bang(into, o.x, o.z); o.hitT = .3 }
      }
    }
    // And the parked cars they slide into come loose too.
    if (hub.parkedNear) for (const p of hub.parkedNear()) {
      if (abs(p.x - c.x) > 6 || abs(p.z - c.z) > 6) continue;
      const hit = overlap(c.x, c.z, c.a, streetKinds[c.kind].wide / 2, (streetKinds[c.kind]?.length ?? 4.4) / 2, p.x, p.z, p.a, streetKinds[p.kind].wide / 2, (streetKinds[p.kind]?.length ?? 4.4) / 2);
      if (!hit) continue;
      const o = hub.unpark(p), into = max(0, c.vx * hit.nx + c.vz * hit.nz);
      knock(o, hit.nx * into * .7, hit.nz * into * .7, (Math.random() - .5) * min(2, into * .2), into > 13 ? (into - 13) * .14 : 0, (Math.random() - .5) * 2);
      c.vx -= hit.nx * into * .5; c.vz -= hit.nz * into * .5;
      bang(into, o.x, o.z); o.hitT = .3
    }
  }

  for (const c of cars) {
    const y = standHeight(c.x, c.z, elevation(c.x, c.z)) + .002 + c.y;
    if (c.pitch || c.roll) {
      // Tumble about the body's middle rather than its base.
      tumble.setFromEuler(euler.set(c.pitch, -c.a, c.roll, 'YXZ'));
      lift.set(0, .7, 0).applyQuaternion(tumble);
      c.matrix.compose(spot.set(c.x - lift.x, y + .7 - lift.y, c.z - lift.z), tumble, unit)
    } else {
      // On its wheels the body follows the slope of the street.
      const u = cos(c.a), v = sin(c.a), e = 1.2, m = c.matrix.makeRotationY(-c.a).setPosition(c.x, y, c.z).elements;
      if (!c.y) {
        const across = (elevation(c.x + u * e, c.z + v * e) - elevation(c.x - u * e, c.z - v * e)) / (2 * e), along = (elevation(c.x - v * e, c.z + u * e) - elevation(c.x + v * e, c.z - u * e)) / (2 * e);
        if (abs(across) < .4) m[1] = across;
        if (abs(along) < .4) m[9] = along
      }
    }
    c.drive.w = c.loose || c.dead || !c.crew ? 0 : night;
    if (c.loose || c.knocked > 0) c.drive.z = 0;
    c.bounds.center.set(c.x, y + .84, c.z)
  }
  return cars.length > 0
}
hub.updateTraffic = updateTraffic;

export { updateTraffic, loosen, bang, knock, cars as trafficCars };
