import * as THREE from 'three';
import { Crowd, HIP, archetypes, dress, reachArm } from './people.js';

// The people who ride in vehicles. No vehicle model has anybody in it: each
// rider is a person of the street (scene/people.js) put in one of its seats, so
// whoever is seen at the wheel is who gets out, with the same face and clothes,
// and leaves the seat empty. The player's own figure is seated by
// vehicle/driver.js.
//
// A seat is [x, y, z, floor]: the top of the cushion and the height of the floor
// under it. A grip is the wheel or the bars: {x, y, z, r, tilt} or {bars}.
const { cos, sin, max, min, PI } = Math;
const INDEX = Object.fromEntries(archetypes.map((a, i) => [a.name, i]));
// Nobody drives with a trolley, a rod or a ball in their hands.
const DRIVERS = archetypes.map((a, i) => i).filter(i => !archetypes[i].cast && !archetypes[i].child && !archetypes[i].run && !['trolley', 'fisher'].includes(archetypes[i].name));
const HELMETS = [0x15171a, 0xe9e9e4, 0xb3191f, 0x2b4f8f, 0x8d939a, 0xd8a01c];
const pick = list => list[Math.floor(Math.random() * list.length)];

// Somebody for a seat: a given kind of person, or whoever drives there.
function rider(seat, name = null, south = false) {
  const n = { seat };
  dress(n, name ? INDEX[name] : pick(DRIVERS.filter(i => south ? archetypes[i].south || Math.random() < .3 : !archetypes[i].south)) ?? INDEX.dockworker);
  n.turn = seat ? (Math.random() - .5) * .9 : (Math.random() - .5) * .16;
  return n
}
// Somebody who already exists (the cast of a mission) takes a seat.
const seatPerson = (n, seat, turn = 0) => ({ seat, turn, kind: n.kind, look: n.look, tall: n.tall, wide: n.wide, gait: [0, 0, 0, n.look.face], armR: [0, 0, 0, 0], armL: [0, 0, 0, 0], head: [0, 0, 0, 0] });
// The same person on foot: what they look like passes over to n.
function wears(n, who) {
  dress(n, who.kind);
  n.look = who.look; n.tall = who.tall; n.wide = who.wide; n.gait[3] = who.look.face
}
// Who rides in a vehicle: always a driver, at times one or two more. Those of a
// service wear its uniform.
const STAFF = { ambulance: 'nurse', guardia: 'agente' };
function randomCrew(kind, south = false) {
  const seats = kind.body.seats.length, one = i => rider(i, kind.uniform ? STAFF[kind.band] || 'policia' : null, south), out = [one(0)];
  if (kind.helmet) {
    if (Math.random() < .2) out.push(one(1));
    for (const p of out) { p.helmet = pick(HELMETS); p.turn *= .3 }
    return out
  }
  // A bus fills up and empties; the driver sits alone in front.
  if (kind.name === 'bus') { for (let i = 1; i < seats; i++) if (Math.random() < .55) out.push(one(i)); return out }
  if (kind.uniform) {
    out.push(one(1));
    if (kind.band === 'ambulance') for (const p of out) p.look = { ...p.look, top: kind.uniform, bottom: 0x24304a };
    return out
  }
  if (Math.random() < .42) out.push(one(1));
  if (kind.band === 'taxi' && seats > 3 && Math.random() < .6) out.push(one(3));
  else if (seats > 3 && Math.random() < .18) out.push(one(Math.random() < .5 ? 2 : 3));
  return out
}

// Where a hand holds the wheel, turned by `turn` (positive to the right).
function hold(grip, side, turn, out) {
  if (grip.bars) { out[0] = grip.x + side * grip.r; out[1] = grip.y; out[2] = grip.z; return out }
  const a = (side > 0 ? .3 : PI - .3) - max(-1, min(1, turn));
  out[0] = grip.x + grip.r * cos(a); out[1] = grip.y + grip.r * sin(a) * cos(grip.tilt); out[2] = grip.z - grip.r * sin(a) * sin(grip.tilt) + .02;
  return out
}
// How folded the legs are in a seat this high over the floor: 0 stretched out
// in a car, 1 upright on a bus.
const upright = seat => max(0, min(.99, (seat[1] - (seat[3] ?? seat[1] - .3) - .26) / .26));

const at = [0, 0, 0], M = new THREE.Matrix4(), size = new THREE.Vector3(), SINK = .02, FAR = 42;
// All of them in a few draw calls. begin, then seat() for each, then end.
class Riders {
  constructor(scene, camera) { this.camera = camera; this.make = () => new Crowd(scene, camera, 110, false); this.crews = new Set() }
  begin() { this.crowd ??= this.make(); this.crowd.begin() }
  // who sits at `seat` of a vehicle placed at `matrix`; grip only for the one
  // driving, turned by `turn`.
  seat(who, seat, matrix, grip, turn = 0, astride = false) {
    if (who.gone) return;
    const s = min(who.tall, 1.01), hip = seat[1] - SINK, e = this.camera.matrixWorld.elements;
    M.makeScale(who.wide * s, s, who.wide * s).setPosition(seat[0], hip - HIP * s, seat[2]).premultiply(matrix);
    const m = M.elements, d = (m[12] - e[12]) ** 2 + (m[13] - e[13]) ** 2 + (m[14] - e[14]) ** 2;
    who.gait[0] = upright(seat); who.gait[1] = astride ? -3 : -2; who.gait[2] = 0; who.gait[3] = who.look.face + (who.helmet ? 32 : 0);
    // Shot at the wheel: slumped over it.
    if (who.dead) { who.head[0] = .3; who.head[1] = -.5; who.head[2] = -.7; reachArm(1, .2, HIP + .1, -.3, who.armR); reachArm(-1, -.2, HIP + .1, -.3, who.armL) }
    else {
      const lean = astride ? -.16 : 0;
      who.head[0] = who.turn; who.head[1] = -lean * .8; who.head[2] = lean;
      for (const side of [-1, 1]) {
        if (grip) { hold(grip, side, turn, at); at[0] = (at[0] - seat[0]) / (who.wide * s); at[1] = (at[1] - hip) / s + HIP; at[2] = (at[2] - seat[2]) / (who.wide * s) }
        else { at[0] = side * .1; at[1] = HIP + .12; at[2] = -.3 }
        reachArm(side, ...at, side > 0 ? who.armR : who.armL, lean)
      }
    }
    who.head[3] = 0;
    this.crowd.put(who, M, d > FAR * FAR, false);
    if (who.helmet && d < FAR * FAR) this.crowd.helmet(who, M)
  }
  // A crew that hangs from one object: a police unit, the player's passengers.
  board(list, seats, grip = null, astride = false) {
    const o = new THREE.Object3D();
    o.userData = { list, seats, grip, astride, turn: 0, scene: false };
    for (const c of this.crews) if (c.userData.scene && !rooted(c)) this.crews.delete(c);
    this.crews.add(o);
    return o
  }
  end() {
    for (const o of this.crews) {
      const u = o.userData;
      if (!shown(o)) continue;
      u.scene = true;
      for (const who of u.list) if (u.seats[who.seat]) this.seat(who, u.seats[who.seat], o.matrixWorld, who.seat ? null : u.grip, u.turn, u.astride)
    }
    this.crowd.end()
  }
}
function rooted(o) { while (o.parent) o = o.parent; return !!o.isScene }
function shown(o) { for (; o.parent; o = o.parent) if (!o.visible) return false; return !!o.isScene }

let riders = null;
const ridersOf = (scene, camera) => riders ??= new Riders(scene, camera);
const board = (...a) => riders.board(...a);

export { board, hold, rider, randomCrew, ridersOf, seatPerson, upright, wears };
