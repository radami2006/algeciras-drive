import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { PI, atan2, cos, hypot, nearest, sin } from '../core/network.js';
import { floorAt, insideBuilding, overWater, resolveMove } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { lite, low } from '../core/graphics.js';
import { scene } from './world.js';
import { cry, thud, crash, step, horn } from './sfx.js';
import { aiming, aimCross, carArmed, fx, gunHud, shotLit } from './gunplay.js';
import { Crowd, archetypes, cycleLength, dress } from './people.js';
import { transport } from '../data/transport.js';

// Motorways and national roads (A-7, N-340, N-350, N-357) have no pavement.
const highways = new Set(Object.values(transport.refs).flat());
const walkable = s => s && !highways.has(s.route.id) && s.w >= 3 && s.w <= 16;
// On a pavement: clear of every carriageway's edge, beside a street with a
// pavement, and not on a median strip between two carriageways.
// Inside a busy area and off the carriageway.
function freeGround(x, z, i) {
  const [cx, cz, R] = HOT[i], r = nearest(x, z);
  return hypot(x - cx, z - cz) < R + 10 && !(r && r.dist < r.s.w / 2 + .8)
}
function onPavement(x, z, margin = .8) {
  const r = nearest(x, z);
  if (!r) return false;
  if (r.dist < r.s.w / 2 + margin || !walkable(r.s)) return false;
  // Look across: another carriageway just beyond means a median.
  const ux = (x - r.x) / r.dist, uz = (z - r.z) / r.dist, far = nearest(x + ux * 4, z + uz * 4);
  return !(far && far.s.route !== r.s.route && far.dist < far.s.w / 2 + 1)
}

// The crowd: figures, clothes and instancing live in scene/people.js; this
// file decides who is about, where they go and how they react.
const CAP = 150, BASE = 64, DETAIL = 60;
let crowdMesh;
const npcs = [], fighters = [], FREE_ARMS = archetypes.map(a => a.arms[0][3] >= 1 && a.arms[1][3] >= .6);
const JOGGER = archetypes.findIndex(a => a.run);
let frame = 0, settled = false, shotHeard = false;
const base = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), size = new THREE.Vector3();

function init() {
  crowdMesh = new Crowd(scene, hub.camera, CAP);
  for (let i = 0; i < CAP; i++) {
    const n = {x: 0, z: 0, y: 0, h: 0, th: 0, sp: 1.3, v: 0, st: 0, t: 0, fall: 0, phase: Math.random(), live: false, seed: Math.random() * 100};
    dress(n, i % archetypes.length);
    npcs.push(n)
  }
}

// Busy pedestrian areas: [x, z, radius, extra crowd 0..1]. Near one, more
// people spawn and some stroll freely inside it instead of along a street.
const HOT = [
  [-738, -400, 85, 1],    // Parque María Cristina
  [-670, -515, 45, .9],   // Plaza Marqués de Verboom
  [-626, -151, 38, 1],    // Plaza Alta
  [-474, 80, 40, .7],     // Mercado Torroja
  [-391, -397, 130, .8],  // Llano Amarillo and the seafront promenade
  [-440, 3635, 260, 1],   // Playa de Getares
  [-222, -3525, 220, .9], // Playa de El Rinconcillo
  [-353, 377, 50, .5],    // Kursaal
  [1259, 16166, 48, 1],   // Tangier: Zoco Grande
  [1450, 16050, 70, 1],   // Zoco Chico and Rue Siaghine
  [1500, 15960, 75, .8],  // Rue Mouahidines
  [1348, 15712, 34, .7],  // Kasbah
  [1372, 16538, 36, .8],  // Terrasse des Paresseux
  [2620, 16860, 150, 1],  // the Corniche and the beach
  [3300, 17080, 130, .8], // its eastern half
  [3630, 17540, 50, .8],  // station square
  [2360, 16460, 90, .5]   // Tanja Marina Bay
];
const TANGIER = 10200;
// How crowded the player's surroundings are (0..1) and the busiest area.
function crowd(P) {
  let best = 0, zone = -1;
  HOT.forEach(([x, z, r, k], i) => {
    const f = k * Math.max(0, Math.min(1, 1 - (hypot(P.x - x, P.z - z) - r) / 120));
    if (f > best) { best = f; zone = i }
  });
  return {best, zone}
}
// How many people are out at each hour, as a share of the busiest: a rise to
// midday, a lull after lunch, the evening stroll, almost nobody at four.
const HOURS = [.26, .18, .13, .1, .1, .14, .24, .42, .6, .72, .84, .95, 1, 1, .88, .74, .72, .8, .9, .96, .92, .76, .55, .38];
function bustle() {
  const h = ((hub.clock?.hour ?? 13) % 24 + 24) % 24, i = Math.floor(h), k = h - i;
  const wet = hub.weather?.kind === 'lluvia' ? .55 : 1;
  return (HOURS[i] * (1 - k) + HOURS[(i + 1) % 24] * k) * wet
}
// Who turns up depends on the hour and on the place.
function pickKind(n) {
  const h = hub.clock?.hour ?? 13, port = n.x > -480 && n.z > -900 && n.z < 700, beach = n.zone === 5 || n.zone === 6;
  const w = {dockworker: port ? 3 : .7, student: h > 7 && h < 21 ? 2 : .8, flatcap: h > 8 && h < 21 ? 1.5 : .2, trolley: h > 8 && h < 15 ? 1.8 : h < 21 ? .7 : 0,
    jogger: h > 6 && h < 10 || h > 18 && h < 22 ? 1.4 : .5, fisher: beach || port ? 1.6 : .3, nurse: .8, traveller: port ? 2.4 : .7,
    football: h > 15 && h < 21 ? 1.4 : h > 9 && h < 21 ? .7 : 0, office: 1.4, phone: 1.6};
  // Beyond the strait the street has its own people.
  const south = n.z > TANGIER, t = {djellaba: 2.2, elder: 1.3, lalla: 2.4, hijabjeans: 2.6, jacket: 2.6, student: 1.4, office: 1, phone: 1.2, traveller: .9,
    jogger: .4, football: w.football, nurse: .2, fisher: .2, dockworker: n.x > 1700 && n.z < 16000 ? 1.5 : .2};
  const list = archetypes.map(a => south ? t[a.name] ?? 0 : a.south || a.cast ? 0 : w[a.name] ?? 1);
  let r = Math.random() * list.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= list[i]) < 0) return i;
  return 0
}
hub.bustle = bustle;
// ---- errands: places of scene/ambient.js where somebody has something to do ----
const KIND = name => archetypes.findIndex(a => a.name === name);
const FISHER = KIND('fisher'), COLLARS = [0x6b4a2c, 0x2a2622, 0xc9a06a, 0xe9e2d4, 0x8a6a48].map(k => new THREE.Color(k));
let errands = [], errandsAt = 0;
function errand(n, P) {
  const now = performance.now();
  if (now - errandsAt > 1500) { errandsAt = now; errands = hub.ambient?.spots(P, low ? 80 : 125) || [] }
  if (!errands.length) return false;
  const s = errands[Math.random() * errands.length | 0];
  let k = 0;
  for (const o of npcs) if (o.live && o.spot === s) k++;
  if (k >= s.n || inSight(s.x, s.z) || s.type === 'football' && (k || low)) return false;
  const y = floorAt(s.x, s.z, deckHeight(s.x, s.z, null));
  if (s.type === 'football') return kickOff(n, s, y);
  // Waiting side by side, or queueing one behind the other.
  const line = s.type === 'bus' ? [s.dx * (k - 1) * .95, s.dz * (k - 1) * .95] : [-sin(s.h) * k * .85, -cos(s.h) * k * .85], x = s.x + line[0], z = s.z + line[1];
  if (!resolveMove(x, z, 0, false, true, null) || insideBuilding(x, z, y + .5)) return false;
  place(n, {x, z, y}, -1, s.h);
  n.dog = null; n.spot = s; n.v = 0;
  if (s.type === 'fish') { dress(n, FISHER); n.mode = 'stand'; n.mt = 1e6; return true }
  if (n.kind === JOGGER) dress(n, KIND('phone'));
  n.mode = s.type === 'bus' ? (Math.random() < .4 && FREE_ARMS[n.kind] ? 'phone' : 'watch') : 'stand';
  n.mt = s.type === 'bus' ? 40 + Math.random() * 90 : 12 + Math.random() * 25;
  return true
}
// A game of football in a square: they pass the ball to one another.
const PLAYERS = archetypes.map((a, i) => i).filter(i => FREE_ARMS[i] && !archetypes[i].cast && !archetypes[i].south && !archetypes[i].stoop && !archetypes[i].child);
let ball = null;
function kickOff(n, s, y) {
  if (ball?.team.some(o => o.live && o.game === ball)) return false;
  const team = [n];
  for (const o of npcs) { if (team.length >= s.n) break; if (!o.live && o !== n) team.push(o) }
  if (team.length < 4) return false;
  ball = {x: s.x, z: s.z, y, h: 0, s: 1, vx: 0, vz: 0, c: new THREE.Color(0xffffff), team, cx: s.x, cz: s.z, to: n, frame: 0};
  team.forEach((o, i) => {
    const a = i * 2 * PI / team.length;
    place(o, {x: s.x + sin(a) * 4.6, z: s.z + cos(a) * 4.6, y}, -1, a + PI);
    if (PLAYERS.length) dress(o, PLAYERS[Math.random() * PLAYERS.length | 0]);
    Object.assign(o, {spot: s, game: ball, mode: 'play', post: a, dog: null, v: 0})
  });
  return true
}
function kickabout(n, dt) {
  const g = n.game;
  if (g.frame !== frame) {
    g.frame = frame;
    g.x += g.vx * dt; g.z += g.vz * dt; g.h += hypot(g.vx, g.vz) * dt;
    const k = Math.max(0, 1 - .8 * dt); g.vx *= k; g.vz *= k;
    const d = hypot(g.x - g.cx, g.z - g.cz);
    if (d > 6.3) { const u = (g.x - g.cx) / d, v = (g.z - g.cz) / d, out = g.vx * u + g.vz * v; if (out > 0) { g.vx -= 1.6 * out * u; g.vz -= 1.6 * out * v } g.x = g.cx + u * 6.3; g.z = g.cz + v * 6.3 }
  }
  if (!g.to.live || g.to.game !== g) g.to = n;
  const chase = g.to === n, tx = chase ? g.x : g.cx + sin(n.post + .3 * sin(frame * .004 + n.seed)) * 4.4, tz = chase ? g.z : g.cz + cos(n.post) * 4.4, d = hypot(tx - n.x, tz - n.z);
  if (chase && d < .55) {
    const mates = g.team.filter(o => o !== n && o.live && o.game === g), o = mates[Math.random() * mates.length | 0];
    if (o) { const l = hypot(o.x - g.x, o.z - g.z) || 1, v = 2.2 + l * .85; g.vx = (o.x - g.x) / l * v; g.vz = (o.z - g.z) / l * v; g.to = o }
  }
  n.th = d > .6 ? atan2(tx - n.x, tz - n.z) : atan2(g.x - n.x, g.z - n.z);
  n.v += ((chase ? Math.min(3.3, 1.2 + d) : d > .6 ? 1.5 : 0) - n.v) * Math.min(1, dt * 4);
  if (n.v < .02) n.v = 0;
  n.h = turn(n.h, n.th, 5 * dt);
  n.x += sin(n.h) * n.v * dt; n.z += cos(n.h) * n.v * dt;
  n.phase = (n.phase + n.v * dt / (cycleLength(n.v / n.tall) * n.tall)) % 1
}
// Dogs keep to their owner's side.
const dogs = [];
function walkDog(n, dt, now) {
  const g = n.dog, tx = n.x + sin(n.h) * .55 + cos(n.h) * .5, tz = n.z + cos(n.h) * .55 - sin(n.h) * .5, d = hypot(tx - g.x, tz - g.z);
  if (d > 6) { g.x = tx; g.z = tz }
  else if (d > .08) { const m = Math.min(d, (n.v + d * 1.5) * dt); g.x += (tx - g.x) / d * m; g.z += (tz - g.z) / d * m; if (n.v > .1) g.h = turn(g.h, atan2(tx - g.x, tz - g.z), 5 * dt) }
  g.y = n.y + (n.v > .3 ? .02 * Math.abs(sin(now * 9 + n.seed)) : 0);
  dogs.push(g)
}
// Free ground inside an area: off every carriageway, buildings and water.
function zoneSpot(i) {
  const [cx, cz, R] = HOT[i];
  for (let k = 0; k < 5; k++) {
    const a = Math.random() * PI * 2, r = R * Math.sqrt(Math.random()), x = cx + sin(a) * r, z = cz + cos(a) * r;
    const near = nearest(x, z);
    if (near && near.dist < near.s.w / 2 + .8 || overWater(x, z) || !resolveMove(x, z, 0, false, true, null)) continue;
    const y = floorAt(x, z, deckHeight(x, z, null));
    if (!insideBuilding(x, z, y + .5)) return {x, z, y}
  }
}
// Once the street is populated nobody appears in front of the camera.
function inSight(x, z) {
  if (!settled) return false;
  const c = hub.camera, dx = x - c.position.x, dz = z - c.position.z, d = hypot(dx, dz);
  if (d > 75 || d < .01) return d < .01;
  c.getWorldDirection(v3);
  return (dx * v3.x + dz * v3.z) / (d * (hypot(v3.x, v3.z) || 1)) > .55
}
const FRESH = {hp: 28, st: 0, t: 0, fall: 0, air: 0, vy: 0, flip: 0, vflip: 0, vx: 0, vz: 0, v: 0, mode: 'walk', mt: 0, gaze: 0, dodge: 0, live: true, spot: null, game: null, dog: null, lost: false};
function place(n, spot, zone, th) {
  Object.assign(n, FRESH, spot, {zone, th, h: th});
  dress(n, pickKind(n));
  n.sp = archetypes[n.kind].pace * (.85 + Math.random() * .3);
  n.v = n.sp;
  if (n.kind !== JOGGER && FREE_ARMS[n.kind] && Math.random() < (n.z > TANGIER ? .015 : .075)) n.dog = {x: n.x, z: n.z, y: n.y, h: th, s: .8 + Math.random() * .4, c: COLLARS[Math.random() * COLLARS.length | 0]}
}
function spawn(n, P) {
  if (Math.random() < .4 && errand(n, P)) return true;
  const c = crowd(P);
  if (c.zone >= 0 && Math.random() < .2 + .6 * c.best) {
    const p = zoneSpot(c.zone);
    if (p && !inSight(p.x, p.z)) {
      place(n, p, c.zone, Math.random() * PI * 2);
      if (Math.random() < .3) gather(n, 1 + (Math.random() * 3 | 0));
      else if (Math.random() < .3) pause(n);
      return true
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = Math.random() * PI * 2, r = 25 + Math.random() * 115;
    const r0 = nearest(P.x + sin(a) * r, P.z + cos(a) * r);
    if (!r0 || !walkable(r0.s)) continue;
    const s = r0.s, side = Math.random() < .5 ? 1 : -1, off = s.w * .5 + 1.4 + Math.random() * 1.2;
    const x = r0.x - s.dz * side * off, z = r0.z + s.dx * side * off;
    if (inSight(x, z) || !onPavement(x, z, 1) || !resolveMove(x, z, 0, false, true, null) || overWater(x, z)) continue;
    const y = floorAt(x, z, deckHeight(x, z, null));
    if (insideBuilding(x, z, y + .5)) continue;
    place(n, {x, z, y}, -1, atan2(s.dx, s.dz) + (Math.random() < .5 ? 0 : PI));
    if (Math.random() < .14) gather(n, 1);
    return true
  }
  n.live = false;
  return false
}
// ---- what people do when nothing is wrong ----
const PAUSES = ['stand', 'phone', 'watch'];
function pause(n) {
  if (n.kind === JOGGER) return;
  n.mode = archetypes[n.kind].phone ? 'phone' : PAUSES[Math.random() * 3 | 0];
  if (n.mode === 'phone' && !FREE_ARMS[n.kind] && !archetypes[n.kind].phone) n.mode = 'watch';
  n.mt = 5 + Math.random() * 14
}
const resume = n => { n.mode = 'walk'; n.mt = 0 };
// Bring people who are not out yet to stand round n and talk.
function gather(n, count) {
  if (n.kind === JOGGER) return;
  const R = .5 + count * .14, a0 = n.h, cx = n.x + sin(a0) * R, cz = n.z + cos(a0) * R, talk = 14 + Math.random() * 30, all = [n];
  for (const o of npcs) {
    if (all.length > count) break;
    if (o.live || o === n) continue;
    const a = a0 + PI + all.length * 2 * PI / (count + 1), x = cx + sin(a) * R, z = cz + cos(a) * R;
    if (insideBuilding(x, z, n.y + .5) || overWater(x, z) || !(n.zone >= 0 ? freeGround(x, z, n.zone) : onPavement(x, z, .6)) || !resolveMove(x, z, 0, false, true, null)) break;
    place(o, {x, z, y: floorAt(x, z, deckHeight(x, z, null))}, n.zone, a + PI);
    if (o.kind === JOGGER) dress(o, archetypes.findIndex(k => k.name === 'phone'));
    all.push(o)
  }
  if (all.length > 1) all.forEach((o, i) => chat(o, cx, cz, talk, i))
}
function chat(n, x, z, time, turnNo) { Object.assign(n, {mode: 'chat', mt: time, gx: x, gz: z, turnNo, v: 0}) }
// Keep people apart; two who meet on their way may stop for a word.
function mingle(i) {
  const n = npcs[i];
  for (let j = i + 1; j < CAP; j++) {
    const o = npcs[j];
    if (!o.live || o.st !== 0) continue;
    const dx = o.x - n.x, dz = o.z - n.z;
    if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) continue;
    const d = hypot(dx, dz);
    if (d < .55) { const k = (.55 - d) / (d || 1) * .5; if (n.mode === 'walk') { n.x -= dx * k; n.z -= dz * k } if (o.mode === 'walk') { o.x += dx * k; o.z += dz * k } }
    else if (n.mode === 'walk' && o.mode === 'walk' && d > .8 && n.kind !== JOGGER && o.kind !== JOGGER && cos(n.h - o.h) < -.2 && Math.random() < .05) {
      const cx = (n.x + o.x) / 2, cz = (n.z + o.z) / 2, time = 7 + Math.random() * 14;
      chat(n, cx, cz, time, 0); chat(o, cx, cz, time, 1)
    }
  }
}
function flee(n, from) {
  if (n.st === 1) return;
  // Whoever was off the pavement has to find the way back to it.
  if (n.spot) { n.lost = n.spot.type === 'fish' || n.spot.type === 'football'; n.spot = n.game = null }
  n.st = 2; n.t = 0; n.sp = 3.6 + Math.random() * .8; resume(n);
  n.th = atan2(n.x - from.x, n.z - from.z) + (Math.random() - .5) * .6
}
const alarm = (from, R) => { for (const n of npcs) if (n.live && n.st === 0 && hypot(n.x - from.x, n.z - from.z) < R) flee(n, from) };

// The horn: whoever is in front of the car gets out of the way.
hub.honk = () => {
  horn();
  for (const n of npcs) {
    if (!n.live || n.st !== 0) continue;
    const dx = n.x - hub.x, dz = n.z - hub.z, ahead = dx * sin(hub.angle) - dz * cos(hub.angle), side = dx * cos(hub.angle) + dz * sin(hub.angle);
    if (ahead > 0 && ahead < 22 && Math.abs(side) < 3.5) flee(n, {x: n.x - cos(hub.angle) * (side < 0 ? -1 : 1), z: n.z - sin(hub.angle) * (side < 0 ? -1 : 1)})
  }
};

// Reactions to the player: people make room, look at someone sprinting past,
// put their hands up at gunpoint and jump out of the way of a car.
function notice(n, d, w, dt) {
  if (w) {
    const sprint = w.act === 'sprint' || w.act === 'run' || !w.act && w.moving && hub.keys?.shift;
    if (d < 16 && sprint && Math.random() < dt * 3) n.gaze = 1.2 + Math.random();
    else if (d < 3 && Math.random() < dt * .8) n.gaze = .8 + Math.random();
    if (d < 14 && aiming()) {
      const ahead = (n.x - w.x) * sin(w.yaw) - (n.z - w.z) * cos(w.yaw);
      if (ahead / (d || 1) > .94) { n.mode = 'hands'; n.mt = 1.4; n.gaze = 1; n.call = 0; return }
    }
    if (Math.abs(n.y - (w.y ?? n.y)) > 1.2) return;
    if (d < .48) {
      // Shoulder contact: they give way, never the player.
      const k = (.48 - d) / (d || 1), x = n.x + (n.x - w.x) * k, z = n.z + (n.z - w.z) * k;
      if (!insideBuilding(x, z, n.y + .5)) { n.x = x; n.z = z }
      n.gaze = 1.6; n.shove = .35
    } else if (w.moving && d < (sprint ? 4.5 : 2.2)) {
      const fx = sin(w.heading), fz = -cos(w.heading), ahead = (n.x - w.x) * fx + (n.z - w.z) * fz, lat = (n.x - w.x) * -fz + (n.z - w.z) * fx;
      if (ahead > 0 && Math.abs(lat) < .75) { n.dodge = .45; const s = lat < 0 ? -1 : 1; n.ox = -fz * s; n.oz = fx * s; n.gaze = Math.max(n.gaze, .8) }
    }
  } else if (Math.abs(hub.speed) > 7 && d < 6 + Math.abs(hub.speed) * .45) {
    const s = Math.sign(hub.speed), fx = sin(hub.angle) * s, fz = -cos(hub.angle) * s, dx = n.x - hub.x, dz = n.z - hub.z, ahead = dx * fx + dz * fz, lat = dx * -fz + dz * fx;
    if (ahead > 0 && Math.abs(lat) < 2.2) { const k = lat < 0 ? -1 : 1; n.st = 2; n.t = 3; n.sp = 4.4; resume(n); n.th = atan2(-fz * k, fx * k); n.h = turn(n.h, n.th, dt * 9) }
  }
}

// Arms [forward, outward, elbow, swing], head and spine for what someone is
// doing, eased from the last pose.
const RUN_ARM = [.12, .12, 1.4, 1.1], UP_ARM = [2.55, .42, .55, 0], LIMP = [1.1, .95, .3, 0], CROSSED = [.62, -.30, 1.62, 0], PHONE_ARM = [.60, -.02, 1.62, .03];
const gesture = [0, 0, 0, 0];
function stance(n, P, dt, now) {
  const a = archetypes[n.kind], k = Math.min(1, dt * 8), free = FREE_ARMS[n.kind];
  let R = a.arms[0], L = a.arms[1], yaw = 0, nod = 0, lean = -(a.stoop || 0), twist = 0, phone = !!a.phone && n.st === 0 && n.mode !== 'chat';
  const s = now + n.seed;
  if (n.st === 1) { R = LIMP; L = LIMP; nod = .25 }
  else if (n.st === 2) { if (R[3] > .3 || a.phone) R = RUN_ARM; if (L[3] > .3) L = RUN_ARM; lean -= .16 }
  else if (n.mode === 'hands') { R = UP_ARM; if (L[3] >= .1) L = UP_ARM; lean += .08; phone = false }
  else if (n.mode === 'chat') {
    // Speakers take turns of about four seconds.
    const talking = Math.floor(now / 4 + n.gx * 7) % 2 === n.turnNo % 2;
    nod = talking ? .04 * sin(s * 5) : -.06 + .07 * Math.max(0, sin(s * 3)); twist = .06 * sin(s * .9);
    if (free || a.phone) {
      if (talking) {
        gesture[0] = .55 + .28 * sin(s * 3.1); gesture[1] = .12 + .14 * sin(s * 2.3); gesture[2] = 1.15 + .35 * sin(s * 3.7 + 1);
        R = gesture
      } else if (n.seed > 45) { R = CROSSED; L = CROSSED } else R = a.phone ? [.03, .1, .16, 1] : R
    }
  } else if (n.mode === 'phone' || phone) { phone = true; R = PHONE_ARM; nod = -.36 }
  else if (n.mode === 'watch') { yaw = .8 * sin(s * .35) * sin(s * .9); twist = yaw * .3 }
  else if (n.mode === 'stand') { yaw = .35 * sin(s * .5); lean += .012 * sin(s * 1.6) }
  if (n.gaze > 0) {
    const to = atan2(P.x - n.x, P.z - n.z), rel = atan2(sin(to - n.h), cos(to - n.h));
    if (Math.abs(rel) < 2) { yaw = Math.max(-1.05, Math.min(1.05, rel)); nod = Math.max(nod, 0); twist = yaw * .25 }
  }
  if (n.shove > 0) { n.shove -= dt; lean += .25 * n.shove / .35 }
  for (let i = 0; i < 4; i++) { n.armR[i] += (R[i] - n.armR[i]) * k; n.armL[i] += (L[i] - n.armL[i]) * k }
  const H = n.head, G = n.gait;
  H[0] += (yaw - H[0]) * Math.min(1, dt * 6); H[1] += (nod - H[1]) * k; H[2] += (lean - H[2]) * k; H[3] += (twist - H[3]) * k;
  G[0] = n.phase; G[1] = n.st === 1 ? 0 : n.v / n.tall; G[2] = 0; G[3] = n.look.face + (phone ? 16 : 0)
}

// A driver dragged out of their car (scene/parking.js): a pedestrian at
// (x, z) who runs away from the player.
hub.ejectDriver = (x, z) => {
  if (!crowdMesh) return;
  const P = hub.walker || {x: hub.x, z: hub.z};
  const n = npcs.find(o => !o.live) || npcs.reduce((a, o) => hypot(o.x - P.x, o.z - P.z) > hypot(a.x - P.x, a.z - P.z) ? o : a);
  const th = atan2(x - P.x, z - P.z);
  Object.assign(n, FRESH, {x, z, y: floorAt(x, z, deckHeight(x, z, null)), h: th, th, st: 2, sp: 3.6, zone: -1});
  // Nobody drives with a trolley, a rod or a ball in their hands.
  const seated = archetypes.map((a, i) => i).filter(i => (FREE_ARMS[i] || archetypes[i].phone) && !archetypes[i].child && !archetypes[i].cast && !archetypes[i].run && (z > TANGIER || !archetypes[i].south));
  dress(n, seated[Math.random() * seated.length | 0]);
  cry()
};

function topple(n, P) {
  n.st = 1; n.t = 0;
  for (const o of npcs) if (o.live && o.st === 0 && hypot(o.x - n.x, o.z - n.z) < 30) flee(o, P)
}

// Knocked down: thrown up by vy (m/s) if given, tumbling head over heels,
// then slides with friction and lies until respawned.
function knock(n, vx, vz, vy = 0) {
  const first = n.st !== 1;
  n.st = 1; n.t = 0; n.vx = vx; n.vz = vz;
  if (vy > 0) { n.vy = Math.max(n.vy || 0, vy); n.vflip = (2 + vy * .9) * (Math.random() < .8 ? 1 : -1) }
  if (first) {
    if (!vy) thud(); cry();
    if (n.armed) hub.gunmen.fell(n);
    else { n.call = 0; if (hub.police?.blame !== false) hub.police?.crime('kill', n) }
  }
}
const turn = (a, b, m) => a + Math.max(-m, Math.min(m, atan2(sin(b - a), cos(b - a))));

// Car footprint ~1.9 x 4.5 m: shove or knock down whoever it overlaps.
function carHit(n) {
  if (n.st === 1) return;
  const dx = n.x - hub.x, dz = n.z - hub.z, a = hub.angle;
  const lat = dx * cos(a) + dz * sin(a), lon = dx * sin(a) - dz * cos(a);
  if (Math.abs(lat) > .95 + .25 || Math.abs(lon) > 2.25 + .25) return;
  const sp = hub.speed, fx = sin(a), fz = -cos(a), sd = lat < 0 ? -1 : 1;
  if (Math.abs(sp) < 2) {
    // Gentle shove sideways out of the footprint.
    n.x += cos(a) * sd * .08; n.z += sin(a) * sd * .08;
    return
  }
  // The heavy car flings them ahead and up, harder the faster it goes, and
  // only loses a little speed.
  const v = Math.abs(sp), m = v * 1.05 + 1.5, dir = Math.sign(sp);
  knock(n, fx * dir * m + cos(a) * sd * m * .35, fz * dir * m + sin(a) * sd * m * .35, v > 4 ? Math.min(11, 1.2 + v * .3) : 0);
  crash(Math.min(1, v / 35) * .7);
  hub.speed *= v > 10 ? .98 : .99
}

// Returns true while pedestrians are animating (keeps the frame loop awake).
function updatePeds(dt) {
  const cross = document.getElementById('cross'), w = hub.walker;
  const P = w || {x: hub.x, z: hub.z}, off = hub.flat || lite;
  aimCross(cross, w);
  gunHud(dt, !hub.flat && (!!w || carArmed()));
  const cast = !hub.flat && hub.story?.actors || [];
  if ((!off || cast.length || fighters.length) && !crowdMesh) init();
  // Weapons work without a crowd too: Lite has none.
  const burning = fx(dt);
  if (!crowdMesh) return burning;
  crowdMesh.begin();
  // The people of the mission in hand are there in every quality.
  for (const n of cast) draw(n, hypot(n.x - P.x, n.z - P.z));
  // So are the armed ones (play/gunmen.js), who move by themselves.
  for (const n of fighters) { if (!w && n.st !== 1 && n.live) carHit(n); if (n.st === 1) tumble(n, hypot(n.x - P.x, n.z - P.z), dt); draw(n, hypot(n.x - P.x, n.z - P.z)) }
  if (off) { for (const n of npcs) n.live = false; settled = false; crowdMesh.end(); return burning || !!cast.length || !!fighters.length }
  const want = Math.min(CAP - 6, Math.round((low ? 28 : BASE) * (1 + crowd(P).best * (low ? .6 : 1)) * bustle()) - Math.round((hub.ambient?.seated || 0) * .35));
  // A shot (its flash still lit) sends everyone near running.
  const loud = shotLit();
  if (loud) { if (!shotHeard) alarm(P, Math.min(45, loud * .5)); shotHeard = true } else shotHeard = false;
  frame++;
  const now = performance.now() / 1000;
  dogs.length = 0;
  let alive = 0, close = 0;
  for (const n of npcs) {
    if (!n.live) continue;
    const d = hypot(n.x - P.x, n.z - P.z);
    if (d > 170 || n.st === 1 && n.t > 9) n.live = false;
    else { alive++; if (d < 120) close++ }
  }
  // Somewhere new: fill the street at once, before anyone looks.
  if (!close) settled = false;
  let births = settled ? 2 : 10;
  for (let i = 0; i < CAP; i++) {
    const n = npcs[i];
    if (!n.live) {
      if (alive >= want || births <= 0) continue;
      births--;
      if (!spawn(n, P)) continue;
      alive++
    }
    const d = hypot(n.x - P.x, n.z - P.z);
    // Fewer people as the evening ends: those out of sight go home.
    if (alive > want + 4 && n.st === 0 && d > 12 && (d > 110 || !inSight(n.x, n.z)) && Math.random() < dt * .4) { n.live = false; alive--; continue }
    if (n.dog && d < 75) walkDog(n, dt, now);
    if (n.st !== 1) live(n, i, d, w, P, dt);
    if (n.st === 1) tumble(n, d, dt);
    stance(n, P, dt, now);
    draw(n, d)
  }
  if (alive >= want * .9) settled = true;
  hub.ambient?.live('perro', dogs);
  hub.ambient?.live('balon', ball?.team.some(o => o.live && o.game === ball) ? [ball] : []);
  crowdMesh.end();
  return !!w || burning || !!fighters.length
}
function tumble(n, d, dt) {
  n.t += dt; n.fall = Math.min(1, n.fall + dt * 3.2);
  // In the air: fly and tumble; landing bounces once, then they slide.
  if (n.air > 0 || n.vy > 0) {
    n.vy -= 14 * dt; n.air += n.vy * dt; n.flip += n.vflip * dt;
    n.t = Math.min(n.t, 1);
    if (n.air <= 0) {
      n.air = 0;
      if (n.vy < -4) { n.vy *= -.3; n.vflip *= .5; if (d < 60) thud() }
      else { n.vy = 0; n.vflip = 0; n.flip = Math.round(n.flip / (2 * PI)) * 2 * PI }
    }
  }
  if (n.vx || n.vz) {
    const nx = n.x + n.vx * dt, nz = n.z + n.vz * dt;
    if (!overWater(nx, nz) && !insideBuilding(nx, nz, n.y + n.air + .5)) { n.x = nx; n.z = nz; n.y = floorAt(n.x, n.z, deckHeight(n.x, n.z, null)) }
    else { n.vx *= -.2; n.vz *= -.2 }
    const k = n.air > 0 ? Math.max(0, 1 - .2 * dt) : Math.max(0, 1 - 3.2 * dt);
    n.vx *= k; n.vz *= k;
    if (!n.air && n.vx * n.vx + n.vz * n.vz < .04) n.vx = n.vz = 0
  }
}
function live(n, i, d, w, P, dt) {
  if (!w && d < 60) { carHit(n); if (n.st === 1) return }
  if (n.st === 0 && d < 45) notice(n, d, w, dt);
  if (n.gaze > 0) n.gaze -= dt;
  if (n.st === 2) { n.t += dt; if (n.t > 5) { n.st = 0; resume(n); n.sp = archetypes[n.kind].pace * (.85 + Math.random() * .3) } }
  if (n.mode === 'play' && n.game) return kickabout(n, dt);
  if (n.st === 0 && n.mode !== 'walk') {
    n.mt -= dt;
    if (n.mode === 'chat') n.th = atan2(n.gx - n.x, n.gz - n.z);
    else if (n.mode === 'hands') n.th = atan2(P.x - n.x, P.z - n.z);
    if (n.mt <= 0) {
      if (n.mode === 'hands') flee(n, P);
      else { n.th = n.h + (n.mode === 'chat' ? PI * (.6 + Math.random() * .8) : (Math.random() - .5) * 2); n.spot = null; resume(n) }
    }
  }
  if ((frame + i) % 8 === 0 && n.st === 0 && d < 70) mingle(i);
  const still = n.st === 0 && n.mode !== 'walk';
  if (!still && (frame + i) % 4 === 0 && d < 150) {
    const ax = n.x + sin(n.h) * 1.3, az = n.z + cos(n.h) * 1.3;
    if (n.lost) { const r = nearest(n.x, n.z); if (!r || onPavement(n.x, n.z)) n.lost = false; else n.th = atan2(r.x - n.x, r.z - n.z) }
    const hit = resolveMove(ax, az, 0, false, true, null);
    if (!hit || overWater(ax, az) || hypot(hit.x - ax, hit.z - az) > .15 || insideBuilding(ax, az, n.y + .5) || !(n.lost || (n.zone >= 0 ? freeGround(ax, az, n.zone) : onPavement(ax, az)))) {
      // Never step onto the carriageway: turn back.
      n.th = n.h + PI * (.75 + Math.random() * .5);
      n.t = Math.min(n.t, 4.5)
    } else if (n.st === 0 && n.zone >= 0) {
      // Stroll about the square, park or beach, and stop now and then.
      if (Math.random() < .05) n.th += (Math.random() - .5) * 1.8;
      if (Math.random() < .004) pause(n)
    } else if (n.st === 0) {
      // Wander along the pavement, parallel to the street: veer away
      // from the kerb, drift back when too far, and only take a random
      // turn when the way ahead stays clear of any road.
      const r = nearest(n.x, n.z);
      if (r) {
        let along = atan2(r.s.dx, r.s.dz);
        if (cos(along - n.h) < 0) along += PI;
        const away = atan2(n.x - r.x, n.z - r.z), edge = r.dist - r.s.w / 2;
        if (edge < 1.6) n.th = turn(along, away, .6);
        else if (edge > 6) n.th = turn(along, away + PI, .35);
        else if (Math.random() < .04) {
          const th = n.h + (Math.random() - .5) * 1.4;
          if (onPavement(n.x + sin(th) * 3, n.z + cos(th) * 3, 1.5)) n.th = th
        } else if (!onPavement(n.x + sin(n.th) * 3, n.z + cos(n.th) * 3, 1.2)) n.th = turn(along, away, .3);
        if (edge > 1.8 && Math.random() < .0015) pause(n)
      }
    }
    n.y = floorAt(n.x, n.z, deckHeight(n.x, n.z, null))
  }
  // Slow down to turn, speed up smoothly, stand still when busy.
  const sharp = Math.abs(atan2(sin(n.th - n.h), cos(n.th - n.h))), aim = still ? 0 : n.sp * (sharp > 1.2 && n.st === 0 ? .45 : 1);
  n.v += (aim - n.v) * Math.min(1, dt * (n.st === 2 ? 7 : 4));
  if (n.v < .02) n.v = 0;
  n.h = turn(n.h, n.th, (n.st === 2 ? 6 : 3) * dt);
  n.x += sin(n.h) * n.v * dt; n.z += cos(n.h) * n.v * dt;
  if (n.dodge > 0) {
    n.dodge -= dt;
    const x = n.x + n.ox * 1.5 * dt, z = n.z + n.oz * 1.5 * dt;
    if (!insideBuilding(x, z, n.y + .5) && !overWater(x, z)) { n.x = x; n.z = z }
  }
  const before = n.phase;
  n.phase = (n.phase + n.v * dt / (cycleLength(n.v / n.tall) * n.tall)) % 1;
  if (n.st === 2 && d < 25 && (before < .5) !== (n.phase < .5)) step()
}
function draw(n, d) {
  const f = n.fall;
  e.set(f * PI / 2 + (n.flip || 0), n.h + PI, 0, 'YXZ');
  q.setFromEuler(e);
  size.set(n.wide * n.tall, n.tall, n.wide * n.tall);
  base.compose(v3.set(n.x, n.y + .13 * f + (n.air || 0), n.z), q, size);
  // Nobody is drawn with the camera inside their head.
  const c = hub.camera.position;
  if (hypot(n.x - c.x, n.z - c.z) < .75 && Math.abs(n.y + 1 - c.y) < 1.6) return;
  // Some slack around the limit, so nobody flickers between both figures.
  n.far = d > DETAIL + (n.far ? -2 : 2);
  crowdMesh.put(n, base, n.far, d < 90 && !n.air && f < .5)
}
// Everybody a shot or a blast can reach.
const everyone = () => fighters.length ? npcs.concat(fighters) : npcs;
hub.people = npcs;

export { cry, everyone, fighters, flee, knock, npcs, topple, turn, updatePeds };
