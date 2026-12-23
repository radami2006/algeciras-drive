import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { abs, atan2, cos, hypot, index, junctions, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, overWater, resolveMove, standHeight } from '../core/roam.js';
import { streetKinds , localKind} from '../vehicle/kinds.js';
import { sunUniforms } from './daylight.js';
import { randomCrew } from './crew.js';
import { crash } from './sfx.js';
import { collide, meet, overlap } from './bodies.js';

// Moving traffic around the player. Each car follows the road network in
// the right-hand lane, picks an exit at every junction and slows behind the
// car ahead. Whatever meets, the player, traffic, loose cars or the police,
// shares the blow by weight, speed and point of contact (bodies.js). A car
// that has been knocked about rejoins the nearest road once it stops, unless
// it was hit too hard to go on: then its people get out. One that lands on
// its roof, or a parked car shoved off its spot (loose), stays where it is.
// How many cars drive about; the admin panel changes it.
hub.trafficCount = 26;
const NEAR = 70, FAR = 230, GONE = 280;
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
    knocked: 0, held: 0, fear: 0, bail: 0, hard: 0, slow: 0, vx: 0, vz: 0, spin: 0, hitT: 0, y: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, loose: false,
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
  if (far < .5 && !hub.walker) { hub.story?.hit(v); hub.jolt?.(v) }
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
  c.bail = 0; c.loose = true; c.knocked = 1e9;
  if (!c.crew) return;
  for (const who of c.crew) if (!who.dead) { const side = who.seat % 2 ? 1.7 : -1.7; hub.ejectDriver?.(c.x + cos(c.a) * side, c.z + sin(c.a) * side) }
  c.crew = c.crew.filter(who => who.dead);
  if (!c.crew.length) c.crew = null
}
// Nobody steering any more: it rolls on as it was going until it stops.
function stall(c) {
  const [vx, vz] = velocity(c);
  c.vx = vx; c.vz = vz; c.spin += (Math.random() - .5) * .8; c.v = 0;
  c.loose = true; c.knocked = 1e9; c.bail = 1.5
}
// Gunfire near (x, z): drivers put their foot down.
hub.alarm = (x, z, r) => { for (const c of cars) if (c.crew && !c.guide && !c.loose && hypot(c.x - x, c.z - z) < r) c.fear = max(c.fear, 7) };

// ---- the bodies that can meet ----
const velocity = c => c.knocked > 0 || c.loose ? [c.vx, c.vz] : [sin(c.a) * c.v, -cos(c.a) * c.v];
function carBody(c) {
  const k = streetKinds[c.kind], [vx, vz] = velocity(c);
  return {x: c.x, z: c.z, a: c.a, w: k.wide / 2, l: k.length / 2, m: k.drive.mass * (c.dead ? .75 : 1), vx, vz, c,
    move(dx, dz) {
      const X = c.x + dx, Z = c.z + dz, to = resolveMove(X, Z, c.a, false, false, null, c.y);
      if (!to || hypot(to.x - X, to.z - Z) > .5) return false;
      c.x = this.x = to.x; c.z = this.z = to.z;
      return !to.contact
    },
    kick(dvx, dvz, spin) {
      const dv = hypot(dvx, dvz);
      // A nudge only stops a car that is under control.
      if (dv < 1.2 && !c.loose && c.knocked <= 0) { c.v = max(0, c.v + dvx * sin(c.a) - dvz * cos(c.a)); return }
      const rise = dv > 13 ? (dv - 13) * .13 + .5 : 0, side = (dvx * cos(c.a) + dvz * sin(c.a)) / (dv || 1);
      knock(c, vx + dvx, vz + dvz, max(-4, min(4, (c.knocked > 0 ? c.spin : 0) + spin)), rise, side);
      if (dv > 9) c.hard = 1
    }}
}
// The player's car takes the part of a blow along its way as speed; the rest
// shoves it sideways and round for a moment, against its tyres.
const shove = {x: 0, z: 0, spin: 0};
function playerBody() {
  if (hub.craft || hub.car.position.y - elevation(hub.x, hub.z) > 1.3 && !hub.carPassage) return null;
  const T = hub.police?.TYPES[hub.vehicleType], k = streetKinds[hub.carKind ?? 0], v = hub.walker ? 0 : hub.speed, way = hub.course ?? hub.angle;
  return {x: hub.x, z: hub.z, a: hub.angle, w: T?.hw ?? k.wide / 2, l: T?.hl ?? k.length / 2,
    // Somewhat heavier than it is, so that the chase goes on.
    m: hub.vehicleType === 'tank' ? 30000 : T ? 6000 : k.drive.mass * 1.5, vx: sin(way) * v + shove.x, vz: -cos(way) * v + shove.z, mine: true,
    move(dx, dz) { const ok = hub.shiftCar(dx, dz, 0); this.x = hub.x; this.z = hub.z; return ok },
    kick(dvx, dvz, spin) {
      const along = hub.walker ? 0 : dvx * sin(way) - dvz * cos(way);
      if (!hub.walker) hub.speed += along;
      shove.x += dvx - along * sin(way); shove.z += dvz + along * cos(way);
      shove.spin = max(-2.4, min(2.4, shove.spin + spin * .8))
    }}
}
const rolling = u => !u.T.air && !u.T.sea && !u.dying && !u.gone;
function unitBody(u) {
  const f = sin(u.a), g = -cos(u.a);
  return {x: u.x, z: u.z, a: u.a, w: u.hw, l: u.hl, m: u.type === 'tank' ? 30000 : u.type === 'patrol' ? 1600 : 3200, vx: f * (u.v || 0) + (u.px || 0), vz: g * (u.v || 0) + (u.pz || 0), u,
    move(dx, dz) {
      const X = u.x + dx, Z = u.z + dz;
      if (insideBuilding(X, Z, elevation(X, Z) + 1) || overWater(X, Z)) return false;
      u.x = this.x = X; u.z = this.z = Z; return true
    },
    kick(dvx, dvz, spin) {
      const along = dvx * f + dvz * g;
      u.v = (u.v || 0) + along; u.px = (u.px || 0) + dvx - along * f; u.pz = (u.pz || 0) + dvz - along * g;
      u.spin = max(-2.5, min(2.5, (u.spin || 0) + spin))
    }}
}
// The two meet: share it out, then noise, sparks, dents and frayed nerves.
let mineT = 0;
function clash(A, B, dt) {
  const hit = meet(A, B, dt);
  if (!hit) return;
  const r = collide(A, B, hit);
  if (!r || r.close < 1) return;
  for (const [body, dv] of [[A, r.a], [B, r.b]]) {
    if (body.c) hub.dentCar?.(body.c, dv);
    else if (body.u) hub.dentCar?.(body.u, dv)
  }
  const mine = A.mine || B.mine, c = B.c || A.c;
  if (mine && mineT <= 0 && !hub.walker && r.close > 1.5) {
    // As hard as the change in speed it left her with.
    mineT = .25; const v = 2 * (A.mine ? r.a : r.b);
    hub.story?.hit(v); hub.jolt?.(v);
    if (B.u?.type === 'tank' && r.close > 3) hub.police.hurt(15)
  }
  if (c ? c.hitT <= 0 : r.close > 2) {
    if (c) c.hitT = .25;
    const far = hypot(r.x - hub.x, r.z - hub.z);
    if (far < 120) crash(min(1, r.close / 30) * max(.15, 1 - far / 120));
    if (r.close > 4) hub.sparks?.(r.x, elevation(r.x, r.z) + .6, r.z, min(1, r.close / 22))
  }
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

const parkedBody = p => ({x: p.x, z: p.z, a: p.a, w: streetKinds[p.kind].wide / 2, l: streetKinds[p.kind].length / 2});
const playerHalf = () => hub.police?.TYPES[hub.vehicleType]?.hl ?? streetKinds[hub.carKind ?? 0].length / 2;
let clock = 0;
// What is left of the shoves, against the tyres.
function settle(dt, units) {
  if (shove.x || shove.z || shove.spin) {
    if (hub.craft) shove.x = shove.z = shove.spin = 0;
    else {
      if (!hub.shiftCar(shove.x * dt, shove.z * dt, shove.spin * dt)) { shove.x *= .3; shove.z *= .3; shove.spin *= .3 }
      const v = hypot(shove.x, shove.z), k = v > 9 * dt ? 1 - 9 * dt / v : 0;
      shove.x *= k; shove.z *= k; shove.spin *= Math.exp(-4.5 * dt);
      if (abs(shove.spin) < .01) shove.spin = 0
    }
  }
  for (const u of units) {
    if (!u.px && !u.pz && !u.spin) continue;
    if (!unitBody(u).move(u.px * dt, u.pz * dt)) u.px = u.pz = 0;
    u.a += u.spin * dt; u.spin *= Math.exp(-4 * dt);
    const v = hypot(u.px, u.pz), k = v > 9 * dt ? 1 - 9 * dt / v : 0;
    u.px *= k; u.pz *= k; if (abs(u.spin) < .01) u.spin = 0
  }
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
  while (running < hub.trafficCount && budget--) {
    running++;
    const c = spawnCar(px, pz, !cars.spawned ? 25 : NEAR);
    if (c) cars.push(c)
  }
  cars.spawned = true;

  const half = playerHalf(), night = sunUniforms.lampK.value, units = (hub.police?.units || []).filter(rolling);
  mineT -= dt;
  settle(dt, units);
  const me = playerBody();
  // Parked cars the player drives into come loose and join the bodies.
  if (me && hub.parkedNear && hypot(me.vx, me.vz) > .3)
    for (const p of hub.parkedNear()) if (abs(p.x - hub.x) < 7 && abs(p.z - hub.z) < 7 && overlap(me, parkedBody(p))) hub.unpark(p);
  for (const c of cars) {
    const len = (streetKinds[c.kind]?.length ?? 4.4) / 2;
    c.hitT = max(0, c.hitT - dt);
    c.fear = max(0, c.fear - dt);
    // Out and away on foot, once the car is slow enough.
    if (c.bail > 0 && (c.bail -= dt) <= 0) { if (hypot(...velocity(c)) < 3 && !c.y) abandon(c); else c.bail = .3 }
    if (c.knocked > 0) {
      // Sliding after a hit: the wheels roll, the tyres hold it sideways, and
      // it glances off walls.
      c.knocked -= dt;
      const sp = hypot(c.vx, c.vz);
      if (sp > .02) {
        const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt, to = resolveMove(nx, nz, c.a, false, false, null, c.y);
        if (!to) { if (sp > 4 && c.hitT <= 0) { bang(sp * .7, c.x, c.z); c.hitT = .3 } hub.dentCar?.(c, sp * .8); c.vx *= -.2; c.vz *= -.2 }
        else {
          if (to.contact) {
            const ox = to.x - nx, oz = to.z - nz, l = hypot(ox, oz) || 1, into = -(c.vx * ox + c.vz * oz) / l;
            if (into > 0) {
              c.vx += ox / l * into * 1.2; c.vz += oz / l * into * 1.2; c.spin *= .6;
              if (into > 3 && c.hitT <= 0) { bang(into * .8, c.x, c.z); c.hitT = .3; hub.dentCar?.(c, into) }
            }
          }
          c.x = to.x; c.z = to.z
        }
      }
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
        const f = sin(c.a), g = -cos(c.a), along = c.vx * f + c.vz * g, across = -c.vx * g + c.vz * f;
        const braked = c.crew && !c.crew[0].dead || c.dead ? 6 : c.bail ? 1.6 : 4;
        const a = Math.sign(along) * max(0, abs(along) - braked * dt), b = Math.sign(across) * max(0, abs(across) - 8 * dt);
        c.vx = f * a - g * b; c.vz = g * a + f * b
      }
      c.a += c.spin * dt; c.spin *= Math.exp(-(c.y > 0 ? .3 : 1.8) * dt);
      const upright = abs(wrap(c.roll)) < .3;
      if (!upright && c.knocked < 1 && c.knocked > 0) {
        c.knocked = 1e9;
        abandon(c)
      }
      if (c.knocked <= 0) {
        // Not before it has come to rest; too hard a knock ends the trip.
        if (c.y || hypot(c.vx, c.vz) > 1) c.knocked = .2;
        else if (!c.guide && c.hard) { c.hard = 0; abandon(c) }
        else if (!c.guide && !rejoin(c)) c.knocked = .5
        if (c.knocked <= 0) { c.roll = c.pitch = c.spin = 0; c.vx = c.vz = 0 }
      }
    } else if (c.guide) c.guide(c, dt); // on a route of its own (play/story.js)
    else {
      // Keep a gap behind whatever is ahead in the lane, the player included.
      // Speeds follow a steady braking curve down to a bumper gap of 2 m.
      let limit = c.cruise * (c.fear ? 1.6 : 1) * (c.flat ? .45 : 1), blocker = null;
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
      for (const u of units) if (abs(u.x - c.x) < 34 && abs(u.z - c.z) < 34) ahead(u.x, u.z, u.hl, 1.7, u);
      ahead(hub.x, hub.z, half, 2.1, hub);
      // Frightened and boxed in: they leave the car.
      if (c.fear > 0 && c.v < 1 && !c.bail && Math.random() < dt * .8) c.bail = .4;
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
    // Run over on foot.
    const w = hub.walker;
    if (w && !w.inside && c.y < 1 && (w.hitT ?? 0) < clock) {
      const [vx, vz] = velocity(c), sp = hypot(vx, vz), dx = w.x - c.x, dz = w.z - c.z;
      if (sp > 3.5 && abs(dx * cos(c.a) + dz * sin(c.a)) < streetKinds[c.kind].wide / 2 + .3 && abs(dx * sin(c.a) - dz * cos(c.a)) < len + .3 && abs((w.y ?? 0) - standHeight(c.x, c.z, elevation(c.x, c.z))) < 1.2) {
        w.hitT = clock + .8; hub.police?.hurt(min(60, (sp - 2) * 3), c); hub.jolt?.(0); crash(min(.4, sp / 40));
        for (const k of [1.6, .8]) { const to = resolveMove(w.x + vx / sp * k, w.z + vz / sp * k, 0, false, true, w.track ?? null); if (to) { w.x = to.x; w.z = to.z; break } }
      }
    }
  }
  clock += dt;

  // Who meets whom. Two cars that keep to their lanes are left to the road.
  if (me) {
    for (const c of cars) if (c.y < 1.2 && abs(c.x - hub.x) < 9 && abs(c.z - hub.z) < 9) clash(playerBody() || me, carBody(c), dt);
    for (const u of units) if (abs(u.x - hub.x) < 9 && abs(u.z - hub.z) < 9) clash(playerBody() || me, unitBody(u), dt)
  }
  for (const u of units) for (const c of cars) if (c.y < 1.2 && abs(c.x - u.x) < 9 && abs(c.z - u.z) < 9 && (abs(u.v || 0) > .5 || c.knocked > 0)) clash(unitBody(u), carBody(c), dt);
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (c.knocked <= 0 || c.y > 1.2) continue;
    const moves = hypot(c.vx, c.vz) > .3;
    for (let k = 0; k < cars.length; k++) {
      const o = cars[k];
      if (o === c || o.y > 1.2 || abs(o.x - c.x) > 8 || abs(o.z - c.z) > 8 || o.knocked > 0 && k < i || !moves && hypot(...velocity(o)) < .3) continue;
      clash(carBody(c), carBody(o), dt)
    }
    // And the parked cars they slide into come loose too.
    if (moves && hub.parkedNear) for (const p of hub.parkedNear()) {
      if (abs(p.x - c.x) > 8 || abs(p.z - c.z) > 8 || !overlap(carBody(c), parkedBody(p))) continue;
      const o = hub.unpark(p); if (o) clash(carBody(c), carBody(o), dt)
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
        // Down on whichever wheels have burst (1 2 front, 4 8 rear; left, right).
        const b = c.flat || 0, n = i => b & i ? 1 : 0, lean = (n(1) + n(4) - n(2) - n(8)) * .035, dip = (n(1) + n(2) - n(4) - n(8)) * .018;
        if (abs(across) < .4) m[1] = across + lean;
        if (abs(along) < .4) m[9] = along + dip
      }
    }
    c.drive.w = c.loose || c.dead || !c.crew ? 0 : night;
    if (c.loose || c.knocked > 0) c.drive.z = 0;
    c.bounds.center.set(c.x, y + .84, c.z)
  }
  return cars.length > 0
}
hub.updateTraffic = updateTraffic;

export { updateTraffic, loosen, bang, knock, cars as trafficCars, abandon, stall };
