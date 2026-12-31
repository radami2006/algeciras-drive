import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { abs, atan2, cos, hypot, index, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, overWater, resolveMove, standHeight } from '../core/roam.js';
import { deckHeight, projectRoad } from '../core/roadworks.js';
import { low } from '../core/graphics.js';
import { streetKinds, localKind } from '../vehicle/kinds.js';
import { sunUniforms } from './daylight.js';
import { randomCrew } from './crew.js';
import { crash, located } from './sfx.js';
import { collide, meet, overlap } from './bodies.js';
import { packed } from './streetcars.js';
import { allowed, arc, drop, extend, legAt, lightAt, line, meeting, path, prepare, remove, wrap } from './lanes.js';
import { crossStreets, showLights, toot, wail } from './roadlife.js';

// Moving traffic around the player. Each car follows a smooth line along its
// lane (lanes.js) with its front wheels, and the rear ones trail behind. It
// keeps its distance, waits at lights, crossings and junctions, changes lane,
// goes round what is stopped in the way and makes room for a siren. Whatever
// meets, the player, traffic, loose cars or the police, shares the blow by
// weight, speed and point of contact (bodies.js). A car that has been knocked
// about drives back to its lane once it stops, unless it was hit too hard to
// go on: then its people get out. One that lands on its roof, or a parked car
// shoved off its spot (loose), stays where it is.
//
// How many cars drive about on an ordinary street by day; the admin panel
// changes it. Avenues and motorways get more, the small hours far fewer.
hub.trafficCount = 26;
const NEAR = 60, FAR = 260, GONE = 300, FOG = low ? 330 : 540;
const cars = [];
hub.trafficCars = cars;
let clock = 0, serial = 0;

// ---- what drives where ----
const KIND = Object.fromEntries(streetKinds.map((k, i) => [k.name, i]));
const PAINTS = [0xf2f2ef, 0xf2f2ef, 0xf2f2ef, 0xb9bec4, 0xb9bec4, 0x8d939a, 0x8d939a, 0x1c1f24, 0x1c1f24, 0xb3191f, 0x1f4e9a, 0x2d6e9e, 0x2f5d3a, 0xe0b21a, 0xd46a1c, 0x6d2433];
const BOXES = [0x1d4f91, 0x9c3b22, 0x2f6b46, 0x8a8f94, 0xc46a1f, 0x7a1f2b, 0x3f7fa8, 0xd8d5c8];
const PORTS = [[-60, 500, 1400], [900, 1700, 1200], [2300, 15900, 900], [2600, -5200, 1500]];
const HOURS = [.3, .22, .18, .16, .18, .28, .5, .85, 1.1, 1, .95, 1, 1.05, 1.1, 1.1, 1, .95, 1.05, 1.15, 1.2, 1.1, .85, .6, .42];
const hourly = () => { const h = ((hub.clock?.hour ?? 13) % 24 + 24) % 24, i = Math.floor(h), k = h - i; return HOURS[i] * (1 - k) + HOURS[(i + 1) % 24] * k };
function pickKind(a, x, z) {
  const south = z > 10200, rock = x > 6900 && z < -2760, port = PORTS.some(([X, Z, r]) => hypot(x - X, z - Z) < r), h = hub.clock?.hour ?? 13;
  const night = h < 6.5 || h > 23, w = {saloon: 17, compact: 18, hatchback: 13, crossover: 15, sports: 2, pickup: 3, van: 9, delivery: 6, taxi: 5, police: 1.4, nacional: .8, guardia: .7, ambulance: .7, scooter: 8, moto: 4, bus: 3, lorry: 1.2};
  if (south) Object.assign(w, {saloon: 20, compact: 14, hatchback: 20, crossover: 8, sports: .6, van: 11, taxi: 22, police: 2.2, nacional: 0, guardia: 0, scooter: 11, moto: 2, bus: 3});
  else if (rock) Object.assign(w, {crossover: 17, sports: 4, scooter: 16, guardia: 0, nacional: 0, lorry: .5, delivery: 5});
  if (port) { w.lorry += 8; w.delivery += 4 }
  if (a.fast) { w.lorry += port ? 8 : 5; w.scooter = 1; w.bus = .8; w.taxi *= .5; w.saloon += 8; w.guardia += .8 }
  if (night) { w.lorry *= .5; w.bus = h > 23 || h < 1 ? 1 : 0; w.delivery *= .3; w.taxi *= 2.2; w.scooter *= .5 }
  else if (h > 7 && h < 12) w.delivery *= 1.6;
  if (a.W < 6.4) w.bus = w.lorry = 0;
  let r = Math.random() * Object.values(w).reduce((p, q) => p + q, 0);
  for (const k in w) if ((r -= w[k]) < 0) return localKind(KIND[k], x, z);
  return 0
}

// ---- out of sight ----
// Nothing comes or goes in front of the camera: behind it, beyond the haze or
// with a building or a hill in between.
const gaze = new THREE.Vector3();
function seen(x, z) {
  const eye = hub.camera;
  if (!eye) return false;
  const dx = x - eye.position.x, dz = z - eye.position.z, d = hypot(dx, dz);
  if (d > FOG) return false;
  if (d < 12) return true;
  eye.getWorldDirection(gaze);
  const l = hypot(gaze.x, gaze.z) || 1, wide = Math.atan(Math.tan((eye.fov || 60) * Math.PI / 360) * (eye.aspect || 1.8)) + .16;
  if ((dx * gaze.x + dz * gaze.z) / (d * l) < cos(min(1.5, wide)) && abs(gaze.y) < .8) return false;
  const y0 = eye.position.y, y1 = elevation(x, z) + 1.1, n = Math.ceil(d / 5);
  for (let i = 1; i < n; i++) {
    const k = i / n, X = eye.position.x + dx * k, Z = eye.position.z + dz * k, y = y0 + (y1 - y0) * k;
    if (elevation(X, Z) > y + .6 || insideBuilding(X, Z, y + .8)) return false
  }
  return true
}

// Somewhere on the streets, the big ones first: [arc, metres along it].
function roadNear(px, pz, rMin, rMax) {
  for (let tries = 0; tries < 24; tries++) {
    const a = Math.random() * 6.283, r = Math.sqrt(rMin * rMin + Math.random() * (rMax * rMax - rMin * rMin));
    const list = index.get(Math.floor((px + cos(a) * r) / 48) * 10000 + Math.floor((pz + sin(a) * r) / 48));
    if (!list?.length) continue;
    const s = list[Math.floor(Math.random() * list.length)], dir = Math.random() < .5 ? 1 : -1, way = allowed(s, dir) ? dir : -dir;
    if (s.d < 3) continue;
    const n = arc(s, way), t = Math.random() * s.d, w = n.fast ? 1 : n.ring ? 0 : n.s.route.lane ? .03 : n.W < 5.6 ? .16 : n.W < 7.4 ? .4 : .95;
    if (!n.live && !n.fast || Math.random() > w * min(1, s.d / 25)) continue;
    const d = hypot(n.x + n.u * t - px, n.z + n.v * t - pz);
    if (d < rMin || d > rMax) continue;
    return [n, t]
  }
  return null
}

function body(kind) {
  const k = streetKinds[kind];
  return {kind, color: new THREE.Color(), matrix: new THREE.Matrix4(), bounds: new THREE.Sphere(new THREE.Vector3(), 3),
    id: ++serial, path: null, r: 0, lane: 0, lat: 0, acc: 0, thought: 0, pace: .88 + Math.random() * .26, half: k.wide / 2, long: k.length / 2, nose: k.shape.axle[0], base: k.length - k.shape.axle[0] - k.shape.axle[1],
    heavy: !!k.heavy, bus: k.name === 'bus', deck: null, level: null, px: 0, pz: 0, stood: 0, red: -9, back: 0, tries: 0, turn: 0, avoid: null, pulled: false, shift: null, lead: null, honkT: 0, laneT: Math.random() * 5, wait: 0, bits: 0, plate: 1 + Math.floor(Math.random() * 250), siren: false,
    knocked: 0, held: 0, fear: 0, bail: 0, hard: 0, slow: 0, vx: 0, vz: 0, spin: 0, hitT: 0, y: 0, vy: 0, pitch: 0, roll: 0, vp: 0, vr: 0, loose: false,
    // Wheel angle, steering, brake lights and lights for the shader, and who rides inside.
    drive: {x: 0, y: 0, z: 0, w: 0}, crew: null}
}
// A parked car hit by the player joins the moving cars as a loose body.
// On a bridge or in a tunnel (deck: its track) it stays on that level.
function loosen(kind, paint, x, z, a, deck = null) {
  const c = body(kind);
  c.deck = deck;
  c.color.setHex(paint);
  c.x = x; c.z = z; c.a = a; c.loose = true; c.knocked = 1e9; c.v = 0;
  cars.push(c);
  return c
}
// Sound of a hit at speed v (m/s), fainter away from the player.
function bang(v, x, z) {
  const far = hypot(x - hub.x, z - hub.z);
  if (far < .5 && !hub.walker) { hub.story?.hit(v); hub.jolt?.(v) }
  if (far < 120) located({x, z}, () => crash(min(1, v / 30)), 12, 120)
}
hub.bang = bang;

function spawnCar(px, pz, rMin, fresh) {
  const far = Math.random() < .35 ? FOG + 40 : FAR, at = roadNear(px, pz, rMin, far);
  if (!at) return null;
  const [a, t] = at, off = a.off[Math.floor(Math.random() * a.off.length)], x = a.x + a.u * t - a.v * off, z = a.z + a.v * t + a.u * off;
  if (hypot(x - px, z - pz) > FAR + 20 && !a.fast && a.W < 9) return null;
  // Never on top of another car, nor on a junction.
  if (hypot(x - hub.x, z - hub.z) < 16 || cars.some(o => abs(o.x - x) < 26 && abs(o.z - z) < 26 && hypot(o.x - x, o.z - z) < 13 + (o.heavy ? 5 : 0))) return null;
  if (!fresh && seen(x, z)) return null;
  // Nor between the barriers of a level crossing, or on the runway of Gibraltar.
  if (abs(x - 8222) < 40 && abs(z + 2355) < 90 || hub.levelCrossings?.some(q => abs(q.x - x) < q.r + 9 && abs(q.z - z) < q.r + 9 && hypot(q.x - x, q.z - z) < q.r + 9)) return null;
  // On the ramp of a bridge that is not of this street there is no telling the level.
  if (!a.deck && projectRoad(x, z, null, 2)) return null;
  const kind = pickKind(a, x, z), k = streetKinds[kind], c = body(kind);
  c.color.setHex(k.fixed ? k.coat : k.name === 'lorry' ? BOXES[Math.floor(Math.random() * BOXES.length)] : PAINTS[Math.floor(Math.random() * PAINTS.length)]);
  c.crew = randomCrew(k, z > 10200);
  c.a = atan2(a.u, -a.v); c.x = x; c.z = z;
  if (c.heavy && cars.some(o => abs(o.x - x) < 18 && abs(o.z - z) < 18)) return null;
  path(c, a, t, a.off.indexOf(off));
  // Not inside a junction already spoken for.
  if (c.path.gates.some(g => g.in < c.r + c.nose + 1)) { drop(c); return null }
  // An emergency now and then.
  c.siren = !!k.beacon && Math.random() < (k.name === 'ambulance' ? .55 : .16);
  if (c.siren) c.pace = 1.35;
  settleOnPath(c);
  c.deck = onDeck(c);
  c.v = min(speedAt(c), a.speed) * .9;
  return c
}
const forget = c => { drop(c); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1) };

// lift: how hard the hit throws the car up (m/s), with some pitch and roll.
function knock(c, vx, vz, spin, lift = 0, side = 0) {
  if (!c.loose) c.knocked = 2.5 + Math.random();
  drop(c);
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
  drop(c);
  c.bail = 0; c.loose = true; c.knocked = 1e9;
  if (!c.crew) return;
  for (const who of c.crew) if (!who.dead) { const side = who.seat % 2 ? 1.7 : -1.7; hub.ejectDriver?.(c.x + cos(c.a) * side, c.z + sin(c.a) * side, who) }
  c.crew = c.crew.filter(who => who.dead);
  if (!c.crew.length) c.crew = null
}
// Nobody steering any more: it rolls on as it was going until it stops.
function stall(c) {
  const [vx, vz] = velocity(c);
  drop(c);
  c.vx = vx; c.vz = vz; c.spin += (Math.random() - .5) * .8; c.v = 0;
  c.loose = true; c.knocked = 1e9; c.bail = 1.5
}
// Gunfire near (x, z): drivers put their foot down.
hub.alarm = (x, z, r) => { for (const c of cars) if (c.crew && !c.guide && !c.loose && hypot(c.x - x, c.z - z) < r) c.fear = max(c.fear, 7) };

// ---- the bodies that can meet ----
const velocity = c => c.knocked > 0 || c.loose ? [c.vx, c.vz] : [sin(c.a) * c.v, -cos(c.a) * c.v];
function carBody(c) {
  const k = streetKinds[c.kind], [vx, vz] = velocity(c);
  return {x: c.x, z: c.z, a: c.a, w: k.wide / 2, l: k.length / 2, m: k.drive.mass * (c.dead ? .75 : 1), vx, vz, c, y: c.level,
    move(dx, dz) {
      const X = c.x + dx, Z = c.z + dz, to = resolveMove(X, Z, c.a, false, false, c.deck, c.y);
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
  if (hub.craft || !hub.carPassage && hub.car.position.y - elevation(hub.x, hub.z) > 1.3 && hub.car.position.y - standHeight(hub.x, hub.z, elevation(hub.x, hub.z), hub.car.position.y) > 1.3) return null;
  const T = hub.police?.TYPES[hub.vehicleType], k = streetKinds[hub.carKind ?? 0], v = hub.walker ? 0 : hub.speed, way = hub.course ?? hub.angle;
  return {x: hub.x, z: hub.z, y: hub.car.position.y, a: hub.angle, w: T?.hw ?? k.wide / 2, l: T?.hl ?? k.length / 2,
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
  return {x: u.x, z: u.z, y: u.y, a: u.a, w: u.hw, l: u.hl, m: u.type === 'tank' ? 30000 : u.type === 'patrol' ? 1600 : 3200, vx: f * (u.v || 0) + (u.px || 0), vz: g * (u.v || 0) + (u.pz || 0), u,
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
// One on the bridge and one beneath it never touch.
const apart = (y, q) => y != null && q != null && abs(y - q) > 2.4;
function clash(A, B, dt) {
  if (apart(A.y, B.y)) return;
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
    if (far < 120) located(r, () => crash(min(1, r.close / 30)), 12, 120);
    if (r.close > 4) hub.sparks?.(r.x, elevation(r.x, r.z) + .6, r.z, min(1, r.close / 22))
  }
}

// Back on the road after a knock: the lane that suits best how the car now
// stands, never one that runs the other way. It drives there from its spot.
function rejoin(c) {
  let best = null;
  const cx = Math.floor(c.x / 48), cz = Math.floor(c.z / 48), f = sin(c.a), g = -cos(c.a);
  for (const s of index.get(cx * 10000 + cz) || []) for (const dir of [1, -1]) {
    if (!allowed(s, dir)) continue;
    const a = arc(s, dir), t = max(0, min(a.len, (c.x - a.x) * a.u + (c.z - a.z) * a.v)), d = hypot(c.x - a.x - a.u * t, c.z - a.z - a.v * t);
    if (d > 14 || (a.deck ? c.deck !== a.deck : !!c.deck) && abs((a.deck ? deckHeight(c.x, c.z, a.deck) : elevation(c.x, c.z)) - (c.level ?? 0)) > 2) continue;
    const cost = d + (1 - f * a.u - g * a.v) * 4 + (a.live ? 0 : 6) + (a.ring ? 2 : 0);
    if (!best || cost < best.cost) best = {a, t, cost}
  }
  if (!best) return false;
  const off = (c.x - best.a.x) * -best.a.v + (c.z - best.a.z) * best.a.u;
  let lane = 0;
  best.a.off.forEach((o, i) => { if (abs(o - off) < abs(best.a.off[lane] - off)) lane = i });
  const reach = c.long - c.nose;
  path(c, best.a, best.t, lane, {x: c.x + f * reach, z: c.z + g * reach});
  c.lat = 0; c.shift = null; c.held = 0; c.v = 0; c.acc = 0; c.px = c.x; c.pz = c.z;
  return true
}

// ---- at the wheel ----
// Everything a driver has to look out for this frame.
const around = [], sirens = [];
function thing(x, z, a, w, l, vx, vz, y, ref, person = false) { around.push({x, z, f: sin(a), g: -cos(a), w, l, vx, vz, y, ref, person}) }
function lookAround(units) {
  around.length = sirens.length = 0;
  for (const c of cars) {
    const [vx, vz] = velocity(c);
    thing(c.x, c.z, c.a, c.half, c.long, vx, vz, c.level, c);
    if (c.siren && !c.loose && c.knocked <= 0) sirens.push(around.at(-1))
  }
  const T = hub.police?.TYPES[hub.vehicleType], k = streetKinds[hub.carKind ?? 0], w = hub.walker, v = w ? 0 : hub.speed || 0, way = hub.course ?? hub.angle, deep = hub.car.position.y;
  if (!hub.craft) {
    thing(hub.x, hub.z, hub.angle, T?.hw ?? k.wide / 2, T?.hl ?? k.length / 2, sin(way) * v, -cos(way) * v, deep, hub);
    if (hub.siren && !w) sirens.push(around.at(-1))
  }
  if (w && !w.inside) thing(w.x, w.z, w.yaw || 0, .35, .4, 0, 0, w.y ?? null, hub, true);
  for (const u of units) {
    thing(u.x, u.z, u.a, u.hw, u.hl, sin(u.a) * (u.v || 0), -cos(u.a) * (u.v || 0), u.y, u);
    if (!u.idle && abs(u.v || 0) > 4) sirens.push(around.at(-1))
  }
}
const toward = (v, to, step) => v < to ? min(to, v + step) : max(to, v - step);
// How far to the side of its line the car will be at distance r.
function lean(c, r) {
  const s = c.shift;
  if (!s) return c.keep ? c.lat : toward(c.lat, 0, .28 * (r - c.r));
  return r < s.to ? toward(c.lat, s.by, .28 * (r - c.r)) : toward(toward(c.lat, s.by, .28 * max(0, s.to - c.r)), 0, .28 * (r - s.to))
}
function seek(c) {
  const {R} = c.path;
  while (c.path.i > 0 && R[c.path.i] > c.r) c.path.i--;
  while (c.path.i < R.length - 2 && R[c.path.i + 1] <= c.r) c.path.i++;
  return c.path.i
}
function speedAt(c) {
  const {R, S} = c.path, i = seek(c);
  if (i >= R.length - 1) return S[i];
  return min(max(S[i], S[i + 1]), Math.sqrt(S[i + 1] ** 2 + (c.heavy ? 2.6 : 3.8) * max(0, R[i + 1] - c.r)))
}
// The nearest body in the strip the car is about to cover.
function scan(c, reach) {
  const {X, Z, R, U, V} = c.path, front = c.r + c.nose, end = front + reach, f = sin(c.a), g = -cos(c.a), first = seek(c);
  let best = null, least = reach;
  for (const b of around) {
    if (b.ref === c) continue;
    const dx = b.x - c.x, dz = b.z - c.z;
    if (abs(dx) > reach + 14 || abs(dz) > reach + 14 || dx * f + dz * g < -9 || apart(b.y, c.level)) continue;
    const facing = f * b.f + g * b.g, room = b.w + c.half + (b.person ? .5 : c.stood > 4 ? .05 : facing < -.6 ? .08 : .26), n = b.l > 3 ? 2 : b.l > 1 ? 1 : 0;
    for (let i = first; i < R.length - 1 && R[i] < end; i++) {
      const u = U[i], v = V[i], l = R[i + 1] - R[i], px = b.x - X[i], pz = b.z - Z[i], t0 = px * u + pz * v, s0 = pz * u - px * v;
      if (t0 < -b.l - 1 || t0 > l + b.l + 1 || abs(s0) > b.l + room + 5) continue;
      for (let k = -n; k <= n; k++) {
        const o = n ? k * (b.l - b.w) / n : 0, t = t0 + (b.f * u + b.g * v) * o;
        if (t < -.3 || t > l + .3) continue;
        const r = R[i] + t;
        if (r < front - .3 || r - b.w - front > least) continue;
        const side = s0 + (b.g * u - b.f * v) * o - lean(c, r);
        if (abs(side) > room) continue;
        least = r - b.w - front;
        best = {gap: least, v: b.vx * u + b.vz * v, r: r - b.w, b, ref: b.ref}
      }
    }
  }
  return best
}

const pressing = o => o.siren ? 20 : 0;
const weight = g => pressing(g.c) + g.a.rank - (g.turn < -.6 && !g.a.ring ? .4 : 0);
// Does o go before g? By rank of the street, then from the right, then the
// one who got there first.
function before(o, g) {
  const d = weight(o) - weight(g);
  if (abs(d) > .3) return d > 0;
  const cross = g.a.u * o.a.v - g.a.v * o.a.u;
  if (abs(cross) > .5 && clock - g.asked < 4) return cross < 0;
  return !!o.asked && o.asked < g.asked
}
// May this car enter the junction now?
function ask(g, chained = false) {
  const {c} = g, front = c.r + c.nose, pts = line(g);
  if (!pts) return false;
  g.asked ||= clock;
  if (c.fear) return g.granted = true;
  const lead = c.lead;
  if (lead && lead.r < g.in - .5 && !(lead.ref.path?.gates?.some(o => o.C === g.C && o.granted) && lead.v > .5)) return false;
  // Do not block it: there has to be room on the other side.
  if (lead && lead.r > g.in && lead.v < 1.5 && lead.r - g.out < 2 * c.long + 1 && !g.a.ring) return false;
  const T = (g.out - front + 2 * c.long) / max(3.5, (c.v + min(9, g.b.speed)) / 2 + 1);
  for (const o of g.C.gates) {
    if (o.c === c || o.c.loose || o.c.knocked > 0) continue;
    const m = meeting(g, o);
    if (!m) continue;
    const of = o.c.r + o.c.nose;
    if (o.granted || of > o.in + .5) { if (of - 2 * o.c.long > m.his + .4) continue; return false }
    if (!before(o, g) || clock - o.c.red < .4) continue;
    if (o.c.v < 1 && (o.c.stood > .8 || o.asked && clock - o.asked > .8)) continue;
    const d = o.in - of;
    // The longer the wait, the smaller the space that will do.
    if (d < 70 && d / max(3, o.c.v) < (T + 1) * max(.45, 1.1 - (clock - g.asked) * .03)) return false
  }
  // The player and the police respect no signs: keep clear of where they head.
  for (const b of around) {
    if (b.ref !== hub && !b.ref.T || apart(b.y, c.level)) continue;
    const v = hypot(b.vx, b.vz);
    if (v < 2.5 || abs(b.x - c.x) > 70 || abs(b.z - c.z) > 70) continue;
    for (let t = 0; t < min(T, 2.6); t += .3) for (let i = 0; i < pts.length; i += 6)
      if ((pts[i] - b.x - b.vx * t) ** 2 + (pts[i + 1] - b.z - b.vz * t) ** 2 < 5.5) return false
  }
  // Two junctions with no room to wait in between are taken in one go.
  const next = c.path.gates[c.path.gates.indexOf(g) + 1];
  if (!chained && next && !next.granted && next.in - g.out < 2 * c.long + 1 && !next.a.ring && !ask(next, true)) return false;
  return g.granted = true
}

// Go round something that will not move: on the left if nobody comes, or on
// the right if there is space.
function dodge(c, lead) {
  const leg = legAt(c.path, c.r), {a} = leg, b = lead.b, u = a.u, v = a.v, ox = c.x - a.x, oz = c.z - a.z, mine = oz * u - ox * v;
  const bx = b.x - a.x, bz = b.z - a.z, at = bz * u - bx * v, spread = abs(b.g * u - b.f * v) * b.l + abs(b.f * u + b.g * v) * b.w;
  if ((b.x - a.x) * u + (b.z - a.z) * v > a.len + 8) return false;
  for (const e of [-1, 1]) {
    const to = at + e * (spread + c.half + .45), by = to - leg.off;
    if (e < 0 ? to < -a.W / 2 + c.half - .5 : to > a.W / 2 - c.half + .8) continue;
    let free = true;
    for (const o of around) {
      if (o.ref === c || o === b || apart(o.y, c.level)) continue;
      const dx = o.x - c.x, dz = o.z - c.z, along = dx * u + dz * v, side = dz * u - dx * v + mine;
      const comes = -(o.vx * u + o.vz * v);
      if (along < -c.long - 1 || along > 16 + b.l * 2 + max(0, comes) * 5) continue;
      if (abs(side - to) < c.half + o.w + .4 + (along > 8 ? .5 : 0)) { free = false; break }
    }
    if (free) { c.shift = {by, to: lead.r + 2 * b.l + c.long + 1.5}; return true }
  }
  return false
}
// The lane beside, on roads with several: to pass, or back to the right.
function changeLane(c, top) {
  const leg = legAt(c.path, c.r), {a} = leg, n = a.off.length;
  if (n < 2 || a.ring || c.shift || abs(c.lat) > .3 || c.v < 3) return;
  const g = c.path.gates[0], lane = a.off.indexOf(leg.off), slow = c.lead && c.lead.gap < 12 + c.v * 1.6 && top - c.lead.v > 2.2;
  if (lane < 0 || g && (g.granted || g.in - c.r < 30)) return;
  if (!slow && (lane === n - 1 || Math.random() > .3)) return;
  for (const to of slow ? [lane - 1, lane + 1] : [lane + 1]) {
    if (to < 0 || to >= n) continue;
    const by = a.off[to] - leg.off;
    const free = around.every(b => {
      if (b.ref === c || apart(b.y, c.level)) return true;
      const dx = b.x - c.x, dz = b.z - c.z, along = dx * a.u + dz * a.v, side = dz * a.u - dx * a.v, vb = b.vx * a.u + b.vz * a.v;
      if (abs(side - by) > 2.3) return true;
      return along < -(c.long + b.l + 4 + max(0, vb - c.v) * 3.5) || along > c.long + b.l + (slow ? 14 : 34) + max(0, c.v - vb) * 3
    });
    if (!free) continue;
    const reach = c.long - c.nose, x = c.x + sin(c.a) * reach, z = c.z - cos(c.a) * reach, t = (x - a.x) * a.u + (z - a.z) * a.v;
    if (t < 0 || t > a.len) return;
    path(c, a, t, to);
    c.lat = (z - a.z) * a.u - (x - a.x) * a.v - a.off[to];
    c.laneT = 5 + Math.random() * 4;
    return
  }
}

function think(c) {
  const P = c.path, v = c.v, need = v * v / 4;
  extend(c, c.nose + max(42, need * 1.25 + 45));
  // A wide junction has to be seen to its far side before going in.
  for (let i = 0, n = 0; i < P.gates.length && n < 2; i++) {
    const g = P.gates[i];
    if (g.granted) continue;
    n++;
    if (P.last < g.out + 2) extend(c, g.out + 3 - c.r)
  }
  const front = c.r + c.nose, tail = front - 2 * c.long, leg = legAt(P, c.r);
  while (P.gates.length && tail > P.gates[0].out) remove(P.gates.shift());
  while (P.stops.length && P.stops[0].r < front - 1.4) P.stops.shift();
  c.lead = scan(c, max(18, need + v * 1.6 + 8));
  const lead = c.lead, who = lead?.ref;
  let top = speedAt(c) * (c.fear ? 1.4 : 1) * (c.flat ? .45 : 1), strong = c.heavy ? 1.1 : 2.3;
  if (c.shift && !c.shift.siren) top = min(top, 6);
  c.pulled = false;
  // Out of the way of a siren coming from behind, or towards us.
  for (const e of c.siren ? [] : sirens) {
    if (e.ref === c || apart(e.y, c.level)) continue;
    const f = sin(c.a), g = -cos(c.a), dx = e.x - c.x, dz = e.z - c.z, along = dx * f + dz * g, side = abs(dz * f - dx * g), same = f * e.f + g * e.g;
    if (side > 11 || !(same > .4 && along < 9 && along > -60 || same < -.4 && along > 0 && along < 60)) continue;
    const G = P.gates[0], inside = G && G.granted && front > G.in - 1;
    if (inside) continue;
    const {a, off} = leg, left = a.off.length > 1 && off === a.off[0], room = left ? -(a.W / 2 + off - c.half + .3) : a.W / 2 - off - c.half + .45;
    c.pulled = true;
    c.shift = {by: left ? min(-.4, room) : max(.4, min(1.9, room)), to: c.r + 24, siren: true};
    top = min(top, abs(along) < 32 ? 1.6 : 5)
  }
  if (!c.pulled && c.shift?.siren) c.shift = null;
  // Beside its line with somebody alongside: stay there until they are past.
  c.keep = !c.shift && abs(c.lat) > .25 && around.some(b => {
    if (b.ref === c || apart(b.y, c.level)) return false;
    const f = sin(c.a), g = -cos(c.a), dx = b.x - c.x, dz = b.z - c.z, side = dz * f - dx * g;
    return abs(dx * f + dz * g) < c.long + b.l + 1 && abs(side) < c.half + b.w + abs(c.lat) + .3 && side * c.lat < 0
  });

  let acc = v <= top ? strong * (1 - (v / max(.5, top)) ** 4) : -min(4.5, (v - top) * 1.6);
  if (lead) {
    const vl = max(-2, lead.v), wish = 1.7 + max(0, v * 1.1 + v * (v - vl) / (2 * Math.sqrt(strong * 2.4))), gap = max(.15, lead.gap);
    acc = min(acc, lead.gap < .5 ? -9 : strong * (1 - (v / max(.5, top)) ** 4 - (wish / gap) ** 2))
  }
  // A steady brake down to a line at distance r.
  const halt = r => { const d = r - front, k = v * v / (2 * max(.15, d - .2)); if (d < .5) acc = min(acc, -max(3, k)); else if (k > 1.5 || d < 3) acc = min(acc, -k * 1.06) };
  let held = false;
  c.stop = 0;
  // Where the map ends.
  if (P.end) halt(P.R.at(-1) - 1);
  for (const s of P.stops) {
    const d = s.r - front;
    if (d > need * 1.4 + 14) break;
    if (s.light && !c.fear) {
      const now = lightAt(s.light, clock), k = v * v / (2 * max(.3, d));
      if (now === 'red' && d > -.9 || now === 'amber' && k < 2.8 && d > 0) { if (c.siren) acc = min(acc, v > 5 ? -3 : acc); else { halt(s.r); c.red = clock; held = true; break } }
    }
    if (s.zebra && s.zebra.busy > clock && v * v / (2 * max(.3, d)) < 6 && !c.fear) { halt(s.r); c.red = clock; held = true; break }
    if (s.bus && !s.done) {
      if (d < 1.2 && v < .6) { s.done = true; c.wait = 6 + Math.random() * 6 }
      else { halt(s.r); if (d < 25 && !c.shift) c.shift = {by: min(1, max(0, leg.a.W / 2 - leg.off - c.half + .2)), to: s.r + 1} }
      break
    }
  }
  if (c.wait > 0) { acc = min(acc, v > .05 ? -3 : 0); c.stop = 1 }
  // Level crossings: hub.levelCrossings, a list of {x, z, r, closed}. Nobody
  // goes onto the rails either while the way out is taken.
  const queue = lead && lead.v < 1.5 && who !== hub;
  if (hub.levelCrossings) for (const q of hub.levelCrossings) {
    if (!q.closed && !queue || abs(q.x - c.x) > 90 || abs(q.z - c.z) > 90 || hypot(q.x - c.x - sin(c.a) * c.long, q.z - c.z + cos(c.a) * c.long) < q.r) continue;
    for (let i = seek(c); i < P.R.length - 1 && P.R[i] < front + need * 1.4 + 20; i++) {
      const ox = P.X[i] - q.x, oz = P.Z[i] - q.z, m = ox * P.U[i] + oz * P.V[i], k = m * m - ox * ox - oz * oz + q.r * q.r;
      if (k < 0) continue;
      const r = P.R[i] - m - Math.sqrt(k);
      if (r < P.R[i] - .5 || r > P.R[i + 1] || r < front - 1) continue;
      if (!q.closed && (lead.r < r - 1 || lead.r > r + 2 * Math.sqrt(k) + 2 * c.long + 1)) break;
      halt(r - 1); c.red = clock; held = true; break
    }
  }
  for (const g of P.gates) {
    if (g.granted) {
      // Changed its mind outside: somebody else may go.
      if (front < g.in - .3 && v < .3 && c.stood > 2.5) { g.granted = false; g.asked = clock }
      else continue
    }
    if (front > g.in + .9) { g.granted = true; continue }
    if (g.in - front > need * 1.35 + 10) break;
    if (held || !ask(g)) { halt(g.in); break }
  }
  c.acc = max(-9, acc);

  // Stuck behind something.
  if (lead && v < .4 && !c.pulled) {
    const other = who.path && who !== hub, still = !other || who.loose || who.wait > 0 || who.stood > 14 && !(clock - who.red < 2) || c.siren;
    if (who === hub && c.stood > 2 + c.pace && (c.honkT -= .1) <= 0) { toot(hypot(c.x - hub.x, c.z - hub.z), c.stood > 9, c); c.honkT = .6 + Math.random() * 1.6 }
    if (still && lead.v < .5 && c.stood > (who === hub ? 3.5 : 1) && !c.shift) dodge(c, lead);
    if (c.stood > 7 && !c.back && other && (who.lead?.ref !== c || c.id < who.id)) { c.back = 3.5; c.stood = 3 }
    else if (c.stood > 7 && !c.back && c.tries++ < 40 && !other && c.tries % 10 === 9) c.back = 3;
    if (c.stood > 22 && !P.gates[0]?.granted) reroute(c, leg)
  }
  if (c.shift && !c.shift.siren && c.stood > 6) c.shift = null;
  if (!c.pulled && c.laneT <= 0 && !held) changeLane(c, top);

  // Indicators: 1 left, 2 right.
  let turn = 0;
  if (c.stood > 12 && who?.loose || c.flat) turn = 3;
  else if (c.wait > 0 || c.pulled) turn = 2;
  else if (c.shift) turn = c.shift.by < c.lat - .2 ? 1 : c.shift.by > c.lat + .2 ? 2 : 0;
  else if (abs(c.lat) > .7) turn = c.lat > 0 ? 1 : 2;
  else for (const l of c.path.legs) if (l.r0 > c.r - 2 && l.r0 < c.r + 14 + v * 2.2 && abs(l.turn) > .5) { turn = l.turn < 0 ? 1 : 2; break }
  c.turn = turn
}
// Another way out of here than the one that is blocked.
function reroute(c, leg) {
  const reach = c.long - c.nose, x = c.x + sin(c.a) * reach, z = c.z - cos(c.a) * reach, {a} = leg, t = (x - a.x) * a.u + (z - a.z) * a.v;
  c.stood = 5;
  if (t < 0 || t > a.len) return;
  c.avoid = c.path.legs[c.path.legs.indexOf(leg) + 1]?.a.s;
  path(c, a, t, max(0, a.off.indexOf(leg.off)));
  c.lat = (z - a.z) * a.u - (x - a.x) * a.v - a.off[c.path.legs[0].a.off.indexOf(c.path.legs[0].off)]
}

// Front axle on the line, rear axle trailing: that gives the body its way of
// turning, long vehicles included.
function settleOnPath(c) {
  const {X, Z, U, V, R} = c.path, i = seek(c), t = c.r - R[i], real = i < X.length - 1 ? hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]) / (R[i + 1] - R[i]) : 1;
  const u = U[i], v = V[i], fx = X[i] + u * t * real - v * c.lat, fz = Z[i] + v * t * real + u * c.lat, rb = c.base - (c.long - c.nose);
  let dx = fx - c.x + sin(c.a) * rb, dz = fz - c.z - cos(c.a) * rb;
  const l = hypot(dx, dz) || 1, was = c.a;
  dx /= l; dz /= l;
  c.a = atan2(dx, -dz);
  c.x = c.px = fx - dx * (c.base - rb); c.z = c.pz = fz - dz * (c.base - rb);
  return wrap(c.a - was)
}
// Something has pushed it: find the line again from where it is.
function shoved(c) {
  const {X, Z, U, V} = c.path, i = seek(c), dx = c.x - c.px, dz = c.z - c.pz;
  c.lat += dz * U[i] - dx * V[i]; c.r = max(c.path.R[0], c.r + dx * U[i] + dz * V[i])
}
// The level it is on. A deck or a cutting reaches past its own street, often
// along the ramps of others: it is taken by its ends, and kept until it ends.
function onDeck(c) {
  const edge = q => q && min(q.s, q.track.length - q.s), P = c.path, {deck} = legAt(P, c.r).a;
  if (deck && edge(projectRoad(c.x, c.z, deck, 1)) > 0) return deck;
  if (c.deck && edge(projectRoad(c.x, c.z, c.deck, 1)) > 0) return c.deck;
  const q = projectRoad(c.x, c.z), {track, part} = q || {}, near = edge(q);
  if (!(near > 0 && near <= 7) || track.foot || part.span || abs(part.dx * sin(c.a) - part.dz * cos(c.a)) < .85) return null;
  // Only if its way goes on along it.
  let i = P.i;
  while (i < P.R.length - 1 && P.R[i] < c.r + 18) i++;
  return edge(projectRoad(P.X[i], P.Z[i], track)) > near + 5 ? track : null
}
function roll(c, dt) {
  if (abs(c.x - c.px) > .004 || abs(c.z - c.pz) > .004) shoved(c);
  const v0 = c.v;
  let turn = 0;
  c.wait = max(0, c.wait - dt); c.laneT -= dt; c.fear = max(0, c.fear);
  if (c.back > 0) {
    // Back up a little, looking behind.
    const d = min(c.back, 1.2 * dt), f = sin(c.a), g = -cos(c.a), me = {x: c.x - f * .7, z: c.z - g * .7, a: c.a, w: c.half + .1, l: c.long};
    if (around.some(b => b.ref !== c && abs(b.x - c.x) < 14 && abs(b.z - c.z) < 14 && !apart(b.y, c.level) && (b.x - c.x) * f + (b.z - c.z) * g < 0 && overlap(me, {x: b.x, z: b.z, a: atan2(b.f, -b.g), w: b.w, l: b.l}))) c.back = 0;
    else { c.back = max(0, c.back - d); c.x -= f * d; c.z -= g * d; shoved(c); c.px = c.x; c.pz = c.z; c.drive.x += d / streetKinds[c.kind].shape.r }
    c.v = 0; c.drive.z = -1
  } else {
    const v = c.v = max(0, c.v + c.acc * dt), {X, Z, R} = c.path, i = seek(c);
    if (v > 0 && i < R.length - 1) c.r = min(R.at(-1), c.r + v * dt * (R[i + 1] - R[i]) / (hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]) || 1));
    if (c.shift && c.r > c.shift.to) c.shift = null;
    c.lat = toward(c.lat, c.shift ? c.shift.by : c.keep ? c.lat : 0, min(1.7, .3 * v) * dt);
    if (v > .01 || c.lat) { turn = settleOnPath(c); c.deck = onDeck(c) }
    c.drive.x -= v * dt / streetKinds[c.kind].shape.r;
    c.slow = c.slow * Math.exp(-dt * 6) + (v0 - v);
    c.drive.z = v < .3 || c.slow > .1 ? 1 : 0
  }
  c.drive.y += (max(-.55, min(.55, -turn / dt * c.base / max(1.5, c.v))) - c.drive.y) * min(1, dt * 7);
  const lead = c.lead;
  c.stood = c.v < .35 && lead && lead.gap < 6 && !(clock - c.red < .3) ? c.stood + dt : c.v > 1.5 ? 0 : c.stood;
  c.held = c.v < .35 ? c.held + dt : c.v > 1.5 ? 0 : c.held;
  if (c.v > 3) c.tries = 0
}
// The bits for the shader: indicators and blue lights, on and off.
function flashing(turn, siren, id) {
  const t = clock + id * .137;
  return (t % .72 < .4 ? turn : 0) + (siren ? (clock * 5 % 2 < 1 ? 4 : 8) * (clock * 20 % 2 < 1.4 ? 1 : 0) : 0)
}

// How much traffic a place gets, by the size of the streets about.
let placeK = 1, placeT = 0;
function placeFactor(px, pz) {
  const cx = Math.floor(px / 48), cz = Math.floor(pz / 48);
  let big = 0, small = 0;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const s of index.get((cx + i) * 10000 + cz + j) || []) {
    const n = arc(s, allowed(s, 1) ? 1 : -1), d = min(60, s.d);
    if (n.fast) big += d * 2.2; else if (n.W >= 7.4) big += d; else if (!s.route.lane) small += d
  }
  return max(.45, min(1.6, .45 + big / 2200 + small / 7000))
}

const parkedBody = p => ({x: p.x, z: p.z, a: p.a, w: streetKinds[p.kind].wide / 2, l: streetKinds[p.kind].length / 2});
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
const tumble = new THREE.Quaternion(), euler = new THREE.Euler(), lift = new THREE.Vector3(), spot = new THREE.Vector3(), unit = new THREE.Vector3(1, 1, 1);
const driving = new Set();
let wasX = 1e9, wasZ = 1e9, fresh = 0, tick = 0;
function updateTraffic(dt) {
  if (hub.flight || !hub.car) return false;
  const px = hub.walker?.x ?? hub.x, pz = hub.walker?.z ?? hub.z;
  prepare(); clock += dt;
  if (hub.honk !== useHorn) { honk = hub.honk; hub.honk = useHorn }
  // A new place: fill it at once, before anyone looks.
  const jumped = hypot(px - wasX, pz - wasZ) > 60 || !cars.spawned;
  if (jumped) { fresh = 1; placeT = 0 }
  wasX = px; wasZ = pz; cars.spawned = true;
  // Cars that others took off the list (a mission, a theft) free their turns.
  if (placeT <= dt) { for (const c of driving) if (!cars.includes(c)) { drop(c); driving.delete(c) } }
  if ((placeT -= dt) <= 0) { placeT = 1.5; placeK = placeFactor(px, pz) }
  const target = Math.round(hub.trafficCount * min(low ? 1.15 : 1.5, hourly() * placeK));
  let running = 0, looks = 3;
  for (const c of cars) if (!c.loose) running++;
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i], d = hypot(c.x - px, c.z - pz);
    if (c.guide || d < 40) continue;
    // Far off, stuck for long, or one too many: gone when nobody sees it.
    if (d > FOG + 90 || (d > GONE || !c.loose && (c.held > 35 || c.path?.end && c.v < 8 && d > 70 || running > target + 3 && d > 90)) && looks-- > 0 && !seen(c.x, c.z)) { if (!c.loose) running--; forget(c) }
  }
  for (let budget = fresh > 0 ? 30 : 2; running < target && budget--;) {
    const c = spawnCar(px, pz, fresh > 0 ? 22 : NEAR, fresh > 0);
    if (c) { cars.push(c); driving.add(c); running++ }
  }
  fresh -= dt;

  const night = sunUniforms.lampK.value, units = (hub.police?.units || []).filter(rolling);
  mineT -= dt;
  settle(dt, units);
  const me = playerBody();
  // Parked cars the player drives into come loose and join the bodies.
  if (me && hub.parkedNear && hypot(me.vx, me.vz) > .3)
    for (const p of hub.parkedNear()) if (abs(p.x - hub.x) < 7 && abs(p.z - hub.z) < 7 && overlap(me, parkedBody(p))) hub.unpark(p);
  lookAround(units);
  crossStreets(dt, clock, cars, px, pz);
  showLights(clock, px, pz);
  for (const c of cars) {
    const len = c.long;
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
        const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt, to = resolveMove(nx, nz, c.a, false, false, c.deck, c.y);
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
    else if (!c.path) { if (!rejoin(c)) { c.v = 0; c.held += dt; c.drive.z = 1 } }
    else {
      c.thought -= dt;
      if (c.thought <= 0) { c.thought = hypot(c.x - px, c.z - pz) < 130 ? .07 : .15; think(c) }
      // Frightened and boxed in: they leave the car.
      if (c.fear > 0 && c.v < 1 && !c.bail && Math.random() < dt * .8) c.bail = .4;
      roll(c, dt)
    }
    // Run over on foot.
    const w = hub.walker;
    if (w && !w.inside && c.y < 1 && (w.hitT ?? 0) < clock) {
      const [vx, vz] = velocity(c), sp = hypot(vx, vz), dx = w.x - c.x, dz = w.z - c.z;
      if (sp > 3.5 && abs(dx * cos(c.a) + dz * sin(c.a)) < streetKinds[c.kind].wide / 2 + .3 && abs(dx * sin(c.a) - dz * cos(c.a)) < len + .3 && abs((w.y ?? 0) - (c.level ?? elevation(c.x, c.z))) < 1.2) {
        w.hitT = clock + .8; hub.police?.hurt(min(60, (sp - 2) * 3), c); hub.jolt?.(0); crash(min(.4, sp / 40));
        for (const k of [1.6, .8]) { const to = resolveMove(w.x + vx / sp * k, w.z + vz / sp * k, 0, false, true, w.track ?? null); if (to) { w.x = to.x; w.z = to.z; break } }
      }
    }
  }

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
      if (o === c || o.y > 1.2 || apart(c.level, o.level) || abs(o.x - c.x) > 8 || abs(o.z - c.z) > 8 || o.knocked > 0 && k < i || !moves && hypot(...velocity(o)) < .3) continue;
      clash(carBody(c), carBody(o), dt)
    }
    // And the parked cars they slide into come loose too.
    if (moves && !c.deck && hub.parkedNear) for (const p of hub.parkedNear()) {
      if (abs(p.x - c.x) > 8 || abs(p.z - c.z) > 8 || !overlap(carBody(c), parkedBody(p))) continue;
      const o = hub.unpark(p); if (o) clash(carBody(c), carBody(o), dt)
    }
  }

  for (const c of cars) {
    let floor = c.deck ? deckHeight(c.x, c.z, c.deck) : standHeight(c.x, c.z, elevation(c.x, c.z));
    // A step in the ground, as at the mouth of a short ramp, is smoothed over.
    if (c.ground !== undefined && abs(c.ground - floor) > .1 + abs(c.v || 0) * dt * .35 && abs(c.ground - floor) < 8 && !c.loose) c.step = (c.step || 0) + c.ground - floor;
    c.ground = floor;
    if (c.step) floor += c.step = abs(c.step) < .01 ? 0 : c.step * Math.exp(-dt * 5);
    c.level = floor;
    const y = floor + .002 + c.y;
    if (c.pitch || c.roll) {
      // Tumble about the body's middle rather than its base.
      tumble.setFromEuler(euler.set(c.pitch, -c.a, c.roll, 'YXZ'));
      lift.set(0, .7, 0).applyQuaternion(tumble);
      c.matrix.compose(spot.set(c.x - lift.x, y + .7 - lift.y, c.z - lift.z), tumble, unit)
    } else {
      // On its wheels the body follows the slope of the street, measured from
      // axle to axle.
      const u = cos(c.a), v = sin(c.a), e = .8, k = c.heavy ? c.base / 2 : 1.2, m = c.matrix.makeRotationY(-c.a).setPosition(c.x, y, c.z).elements;
      if (!c.y) {
        // Far off, the slope of three frames ago will do.
        const eye = hub.camera.position;
        if (c.across === undefined || (tick + c.id) % 4 === 0 || abs(c.x - eye.x) < 80 && abs(c.z - eye.z) < 80) {
        const h = c.deck ? (x, z) => deckHeight(x, z, c.deck) : elevation;
        const tail = h(c.x - v * k, c.z + u * k), nose = h(c.x + v * k, c.z - u * k), side = (h(c.x + u * e, c.z + v * e) - h(c.x - u * e, c.z - v * e)) / (2 * e);
        c.across = side; c.along = (tail - nose) / (2 * k); c.sit = (tail + nose) / 2 - floor
        }
        const { across, along } = c;
        // Down on whichever wheels have burst (1 2 front, 4 8 rear; left, right).
        const b = c.flat || 0, n = i => b & i ? 1 : 0, sag = (n(1) + n(4) - n(2) - n(8)) * .035, dip = (n(1) + n(2) - n(4) - n(8)) * .018;
        if (abs(across) < .4) m[1] = across + sag;
        if (abs(along) < .4) m[9] = along + dip;
        if (c.heavy) m[13] = floor + c.sit + .002
      }
    }
    const off = c.loose || c.dead || !c.crew;
    c.drive.w = packed(off ? 0 : night, off ? 0 : flashing(c.turn, c.siren, c.id), c.plate);
    if (c.loose || c.knocked > 0) c.drive.z = 0;
    c.bounds.radius = c.long + .8;
    c.bounds.center.set(c.x, y + .84, c.z)
  }
  tick++;
  let near = null, source;
  for (const e of sirens) {
    const d = hypot(e.x - px, e.z - pz);
    if (near === null || d < near) { near = d; source = e }
  }
  wail(near, source);
  if (hub.carSkin?.userData.flash) hub.carSkin.userData.flash.value = hub.siren ? flashing(0, true, 0) * 2 : 0;
  return cars.length > 0
}
hub.updateTraffic = updateTraffic;

// The horn moves people on, and in a car with blue lights it works the siren.
let honk = null;
hub.siren = false;
function useHorn() {
  hub.emit?.('horn', {});
  if (streetKinds[hub.carKind ?? 0].beacon && !hub.vehicleType) hub.siren = !hub.siren;
  else honk?.();
  // Whoever dawdles in front gets going, or lets her past.
  for (const c of cars) {
    if (c.loose || c.guide || !c.path) continue;
    const dx = c.x - hub.x, dz = c.z - hub.z, along = dx * sin(hub.angle) - dz * cos(hub.angle), side = abs(dx * cos(hub.angle) + dz * sin(hub.angle));
    if (along > 0 && along < 20 && side < 2.5 && cos(c.a - hub.angle) > .5 && !c.shift) { c.pace = min(1.25, c.pace + .12); c.shift = {by: .5, to: c.r + 30} }
  }
}

export { updateTraffic, loosen, bang, knock, cars as trafficCars, abandon, stall };
