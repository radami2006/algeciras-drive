import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { PI, atan2, cos, hypot, nearest, sin } from '../core/network.js';
import { floorAt, insideBuilding, overWater, resolveMove } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { lite, low } from '../core/graphics.js';
import { scene } from './world.js';
import { pistol, rifle, launch, boom, switchClick, aimClick, impact, cry, thud, crash, step, punch, whoosh, horn, reloadSnd, dry, tick, beep, detClick, smg, shotgun, sniper } from './sfx.js';
import { WEAPONS } from '../core/weapons.js';
import { carsNear, carAt, damageCar, blastCars, updateWrecks } from './wrecks.js';
const SFX = {pistol, rifle, launch, punch, whoosh, smg, shotgun, sniper};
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
const npcs = [], FREE_ARMS = archetypes.map(a => a.arms[0][3] >= 1 && a.arms[1][3] >= .6);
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
  [-353, 377, 50, .5]     // Kursaal
];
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
  const list = archetypes.map(a => w[a.name] ?? 1);
  let r = Math.random() * list.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= list[i]) < 0) return i;
  return 0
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
const FRESH = {hp: 28, st: 0, t: 0, fall: 0, air: 0, vy: 0, flip: 0, vflip: 0, vx: 0, vz: 0, v: 0, mode: 'walk', mt: 0, gaze: 0, dodge: 0, live: true};
function place(n, spot, zone, th) {
  Object.assign(n, FRESH, spot, {zone, th, h: th});
  dress(n, pickKind(n));
  n.sp = archetypes[n.kind].pace * (.85 + Math.random() * .3);
  n.v = n.sp
}
function spawn(n, P) {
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
    if (w.aiming && d < 11 && !WEAPONS[weapon].melee) {
      const ahead = (n.x - w.x) * sin(w.yaw) - (n.z - w.z) * cos(w.yaw);
      if (ahead / (d || 1) > .94) { n.mode = 'hands'; n.mt = 1.4; n.gaze = 1; return }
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
  const seated = archetypes.map((a, i) => i).filter(i => (FREE_ARMS[i] || archetypes[i].phone) && !archetypes[i].child && !archetypes[i].run);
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
  if (first) { if (!vy) thud(); cry(); if (hub.police?.blame !== false) hub.police?.crime('kill') }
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
  hudUpdate(dt, !hub.flat && (!!w || carArmed()));
  const cast = !hub.flat && hub.story?.actors || [];
  if ((!off || cast.length) && !crowdMesh) init();
  // Weapons work without a crowd too: Lite has none.
  const burning = fx(dt);
  if (!crowdMesh) return burning;
  crowdMesh.begin();
  // The people of the mission in hand are there in every quality.
  for (const n of cast) draw(n, hypot(n.x - P.x, n.z - P.z));
  if (off) { for (const n of npcs) n.live = false; settled = false; crowdMesh.end(); return burning || !!cast.length }
  const want = Math.min(CAP - 6, Math.round((low ? 28 : BASE) * (1 + crowd(P).best * (low ? .6 : 1)) * bustle()));
  // A shot (its flash still lit) sends everyone near running.
  if (shotT > 0) { if (!shotHeard) alarm(P, 34); shotHeard = true } else shotHeard = false;
  frame++;
  const now = performance.now() / 1000;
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
    if (n.st !== 1) live(n, i, d, w, P, dt);
    if (n.st === 1) tumble(n, d, dt);
    stance(n, P, dt, now);
    draw(n, d)
  }
  if (alive >= want * .9) settled = true;
  crowdMesh.end();
  return !!w || burning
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
  if (n.st === 0 && n.mode !== 'walk') {
    n.mt -= dt;
    if (n.mode === 'chat') n.th = atan2(n.gx - n.x, n.gz - n.z);
    else if (n.mode === 'hands') n.th = atan2(P.x - n.x, P.z - n.z);
    if (n.mt <= 0) {
      if (n.mode === 'hands') flee(n, P);
      else { n.th = n.h + (n.mode === 'chat' ? PI * (.6 + Math.random() * .8) : (Math.random() - .5) * 2); resume(n) }
    }
  }
  if ((frame + i) % 8 === 0 && n.st === 0 && d < 70) mingle(i);
  const still = n.st === 0 && n.mode !== 'walk';
  if (!still && (frame + i) % 4 === 0 && d < 150) {
    const ax = n.x + sin(n.h) * 1.3, az = n.z + cos(n.h) * 1.3;
    const hit = resolveMove(ax, az, 0, false, true, null);
    if (!hit || overWater(ax, az) || hypot(hit.x - ax, hit.z - az) > .15 || insideBuilding(ax, az, n.y + .5) || !(n.zone >= 0 ? freeGround(ax, az, n.zone) : onPavement(ax, az))) {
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

// ---- weapons: hub.weapon indexes WEAPONS (core/weapons.js) ----
const N = WEAPONS.length;
// The game starts in the car with the gun put away (fists); getting out
// brings back the weapon last carried on foot.
let weapon = 0, footWeapon = 1, onFoot = false, held = false, hud, hudT = 0, shake = 0;
hub.weapon = weapon;
// Rounds left in each magazine, and the reload under way.
const rounds = WEAPONS.map(w => w.mag ?? 0);
let loading = 0, bloom = 0, recoil = 0, sinceShot = 9, hitT = 0, hitMark;
function reload() {
  const w = WEAPONS[weapon];
  if (vehicleGun() || !w.mag || loading > 0 || rounds[weapon] >= w.mag || !canArm()) return;
  loading = w.load; held = false;
  reloadSnd(w.load)
}
hub.reload = reload;
hub.trigger = on => trigger(on);
hub.people = npcs;
hub.selectWeapon = i => selectWeapon(i);
hub.ammo = () => ({left: rounds[weapon], mag: WEAPONS[weapon].mag ?? 0, loading});
let hudText = '';
function hudUpdate(dt, on) {
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'weaponName';
    hud.innerHTML = '<svg viewBox="-24 -12 48 24"></svg><b></b><i></i><span></span>';
    document.body.appendChild(hud)
  }
  hud.hidden = !on;
  const own = vehicleGun(), w = gun(), count = own || !w.mag ? '' : loading > 0 ? '··' : String(rounds[weapon]);
  const text = w.name + count + weapon;
  if (hudText !== text) {
    hudText = text;
    hud.children[0].innerHTML = own ? '' : ICONS[weapon];
    hud.children[1].textContent = count;
    hud.children[2].textContent = count && loading <= 0 ? '/' + w.mag : '';
    hud.children[3].textContent = w.name;
    hud.classList.toggle('low', !!w.mag && !own && loading <= 0 && rounds[weapon] <= w.mag * .2);
    hud.classList.toggle('bare', w.melee === true)
  }
  if (hudT > 0) hudT -= dt;
  hud.classList.toggle('fresh', hudT > 0 || loading > 0)
}
// The mark over the crosshair when a shot lands.
function landed(kill) {
  hitMark ??= document.getElementById('hit');
  hitMark.classList.toggle('kill', kill);
  hitMark.classList.remove('on'); void hitMark.offsetWidth; hitMark.classList.add('on');
  hitT = .3; tick(kill)
}
// Who holds the gun: the walker, or the driver leaning out of the car
// (drive-by). In the car the fists mean the gun is put away.
const carGun = {x: 0, y: 0, z: 0, track: null, pitch: 0, aimK: 0, car: true};
const canArm = () => !hub.flat && !hub.flight && !!(hub.walker || hub.car);
// In a police or army vehicle the trigger fires the vehicle's own weapon,
// whatever is in the weapon wheel.
const VEHICLE_GUNS = {
  swat: {...WEAPONS[4], name: 'Ametralladora', cool: .09},
  jeep: {...WEAPONS[4], name: 'Ametralladora pesada', dmg: 20, cool: .12, push: 5},
  heli: {...WEAPONS[4], name: 'Ametralladora', dmg: 16, cool: .08, range: 150},
  gunship: {name: 'Cohetes', cool: .45, rocket: true, R: 8},
  tank: {name: 'Cañón', cool: 1.4, rocket: true, R: 11, power: 500},
  ufo: {name: 'Rayo alienígena', cool: 0, beam: true, R: 3.2}
};
const vehicleGun = () => !hub.walker && VEHICLE_GUNS[hub.vehicleType];
const gun = () => vehicleGun() || WEAPONS[weapon];
const carArmed = () => !hub.walker && canArm() && !gun().melee;
function shooter() {
  if (hub.walker) return hub.walker;
  if (!canArm()) return null;
  carGun.x = hub.x; carGun.z = hub.z; carGun.track = hub.carPassage || null;
  carGun.y = hub.car.position.y;
  return carGun
}
// From the car the shot goes where the camera looks (no aim assist): a ray
// from the camera, a little above its axis since the chase camera looks
// down at the car. Look up (mouse) to hit helicopters.
const aimFrom = new THREE.Vector3(), aimDir = new THREE.Vector3();
function carAim() {
  const cam = hub.camera;
  cam.getWorldDirection(aimDir);
  aimDir.y += .12; aimDir.normalize();
  aimFrom.copy(cam.position)
}
const crossAt = new THREE.Vector3();
let carMuzzle = null;
// How far a shot can stray now, in the units of a weapon's spread.
const strayNow = (w, p) => w.spread === undefined ? .012 : w.spread * (1 - .5 * (p?.aimK || 0)) * (p?.moving ? 1.5 : 1) + bloom;
function openCross(cross) {
  const w = gun(), cam = hub.camera;
  if (!cam) return;
  const px = Math.tan(strayNow(w, hub.walker) / 2) / Math.tan(cam.fov * PI / 360) * cam.zoom * innerHeight / 2;
  cross.style.setProperty('--gap', Math.min(90, w.melee ? 0 : 4 + px).toFixed(1) + 'px');
  cross.classList.toggle('dot', !!w.melee)
}
function aimCross(cross, w) {
  if (!!w !== onFoot) {
    onFoot = !!w;
    if (!onFoot) { footWeapon = weapon || footWeapon; weapon = 0 }
    else if (!weapon) weapon = footWeapon;
    hub.weapon = weapon; held = false; loading = 0
  }
  hub.driveBy = 0;
  if (!cross) return;
  const armed = !w && carArmed() && !!hub.camera && !!hub.aimWindowArm;
  if (!armed) carMuzzle = hub.aimWindowArm?.(null);
  if (w || armed) openCross(cross);
  if (w && !hub.flat) { cross.hidden = false; cross.style.left = cross.style.top = ''; cross.classList.remove('locked'); return }
  if (!armed) { cross.hidden = true; return }
  carAim();
  carMuzzle = vehicleGun() ? hub.aimWindowArm(null) : hub.aimWindowArm(aimDir, weapon);
  // Which window the arm is out of: the camera moves over that shoulder.
  hub.driveBy = aimDir.x * cos(hub.angle) + aimDir.z * sin(hub.angle) > .2 ? 1 : -1;
  crossAt.copy(aimFrom).addScaledVector(aimDir, 30).project(hub.camera);
  cross.hidden = crossAt.z > 1;
  cross.style.left = ((crossAt.x + 1) / 2 * innerWidth) + 'px';
  cross.style.top = ((1 - crossAt.y) / 2 * innerHeight) + 'px';
  cross.classList.remove('locked')
}
function selectWeapon(i) {
  if (!canArm()) return;
  i = ((i % N) + N) % N;
  if (i === weapon) return;
  weapon = i; held = false; loading = 0;
  hub.weapon = weapon;
  hudT = 1.6;
  switchClick()
}
const cycleWeapon = (dir = 1) => selectWeapon(weapon + dir);

// ---- weapon wheel: hold Tab, move the mouse towards a segment, release ----
// Silhouettes, muzzle to the right, in a box of 48 by 24.
const ICONS = [
  '<path d="M-10-5q0-4 4-4H6q5 0 5 5v6q0 6-6 6H-5q-5 0-5-5Z"/><path d="M-5-8v7m5-8v8m5-8v8" class="cut"/>',
  '<path d="M-15-8H15v6H1l-2 4h-4l-3 9h-9l3-13Z"/><path d="M15-7h2v3h-2Z"/>',
  '<path d="M-20-6H8v-1h6v2h5v3h-5v3H4L2 9h-6l1-8h-6l-2 7h-7l2-8h-4Z"/>',
  '<path d="M-23-3l9-3H22v3H4v3H-6l-5 1-9 6h-3Z"/><path d="M-1 1h15v3H-1Z"/>',
  '<path d="M-23-4h8l3-3H8v2h14v2H8v3H2l3 9h-5l-4-9h-4l-2 6h-6l2-6h-4l-9 4Z"/>',
  '<path d="M-24-2l8-2h18v-1h22v2H4v3h-8l-2 7h-5l1-6-12 4Z"/><path d="M-9-10H4v4H-9Z"/>',
  '<path d="M-21-5H9v7h-30Z"/><path d="M9-7l12 5L9 4Z"/><path d="M-7 2h5v8h-5ZM2 2h4v6H2Z"/>',
  '<circle cx="0" cy="3" r="8"/><path d="M-3-10h6v5h-6Z"/><path d="M3-9l7 6-2 2-6-5Z"/>',
  '<path d="M-14-4h28V9h-28Z"/><path d="M-8-9h6v5h-6Z"/><circle cx="7" cy="2" r="3" class="cut"/>'
];
let wheel, wheelSeg, wheelMid, wheelSel = 0, wheelX = 0, wheelY = 0, tabTimer = 0, tabDown = false;
function buildWheel() {
  wheel = document.createElement('div');
  wheel.id = 'wheel';
  const R = 182, r = 92, a = 2 * PI / N, f = (rad, ang) => (190 + rad * sin(ang)).toFixed(1) + ' ' + (190 - rad * cos(ang)).toFixed(1);
  let svg = '<svg viewBox="0 0 380 380">';
  for (let i = 0; i < N; i++) {
    const a0 = (i - .5) * a + .018, a1 = (i + .5) * a - .018, m = (R + r) / 2;
    svg += '<g class="seg"><path d="M' + f(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + f(R, a1) + ' L' + f(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + f(r, a0) + 'Z"/>' +
      '<g transform="translate(' + f(m, i * a) + ') scale(1.25)">' + ICONS[i] + '</g><text x="' + (190 + (r + 12) * sin(i * a)).toFixed(1) + '" y="' + (194 - (r + 12) * cos(i * a)).toFixed(1) + '">' + (i + 1) + '</text></g>'
  }
  wheel.innerHTML = svg + '</svg><p><b></b><span></span></p>';
  wheelSeg = [...wheel.querySelectorAll('.seg')];
  wheelMid = wheel.querySelector('p');
  document.body.appendChild(wheel)
}
function wheelPaint() {
  wheelSeg.forEach((s, i) => { s.classList.toggle('pick', i === wheelSel); s.classList.toggle('held', i === weapon) });
  const w = WEAPONS[wheelSel];
  wheelMid.children[0].textContent = w.name;
  wheelMid.children[1].textContent = w.mag ? rounds[wheelSel] + ' de ' + w.mag : ''
}
function openWheel() {
  if (!canArm() || hub.wheel) return;
  if (!wheel) buildWheel();
  wheelSel = weapon;
  wheelX = sin(weapon * 2 * PI / N) * 70; wheelY = -cos(weapon * 2 * PI / N) * 70;
  hub.wheel = true; held = false;
  wheel.classList.add('on');
  wheelPaint()
}
function closeWheel(apply) {
  if (!hub.wheel) return;
  hub.wheel = false;
  wheel.classList.remove('on');
  if (apply) selectWeapon(wheelSel)
}
function wheelMove(dx, dy) {
  wheelX += dx; wheelY += dy;
  const l = hypot(wheelX, wheelY);
  if (l > 130) { wheelX *= 130 / l; wheelY *= 130 / l }
  if (l < 25) return;
  const ang = (atan2(wheelX, -wheelY) + 2 * PI) % (2 * PI), i = Math.round(ang / (2 * PI / N)) % N;
  if (i !== wheelSel) { wheelSel = i; wheelPaint() }
}
// Tab down starts a timer; past 200 ms the wheel opens, otherwise a tap on
// release cycles to the next weapon.
function wheelKey(down) {
  if (down) {
    if (tabDown) return;
    tabDown = true;
    tabTimer = setTimeout(openWheel, 200)
  } else {
    if (!tabDown) return;
    tabDown = false; clearTimeout(tabTimer);
    if (hub.wheel) closeWheel(true); else cycleWeapon()
  }
}

// Scope overlay + zoom for weapons with a zoom FOV.
let scope, zFov, zBase = 63;
function zoomStep(dt, w) {
  const cam = hub.camera, wp = WEAPONS[weapon];
  if (!cam) return;
  if (zFov === undefined || Math.abs(cam.fov - zFov) > 1e-3) zBase = cam.fov;
  const on = !!(w && w.aiming && wp.zoom && !hub.flat);
  const want = on ? wp.zoom : zBase;
  if (Math.abs(cam.fov - want) > .02) { cam.fov += (want - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix() }
  zFov = cam.fov;
  if (!scope && on) {
    scope = document.createElement('div');
    scope.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at center,transparent 0,transparent 27vmin,rgba(0,0,0,.92) 27.6vmin),linear-gradient(#000,#000) center/100% 1px no-repeat,linear-gradient(#000,#000) center/1px 100% no-repeat;display:none';
    document.body.appendChild(scope)
  }
  if (scope) scope.style.display = on && zBase - cam.fov > (zBase - wp.zoom) * .7 ? 'block' : 'none'
}

let flash, tracers, shotT = 0, cool = 0;
const rockets = [], blasts = [], nades = [];
let rocketGeo, rocketMats, blastGeo, nadeGeo, nadeMat;
function fx(dt) {
  cool -= dt;
  const p = hub.walker;
  if (hub.punchT > 0) hub.punchT -= dt;
  if (hub.throwT > 0) hub.throwT -= dt;
  if (hub.wheel && !canArm()) closeWheel(false);
  zoomStep(dt, p);
  if (loading > 0 && (loading -= dt) <= 0) { loading = 0; rounds[weapon] = WEAPONS[weapon].mag; hudT = .4 }
  sinceShot += dt;
  bloom *= Math.exp(-dt * 7);
  // The muzzle climbs with each shot and settles once the firing stops.
  if (p && recoil > 1e-4 && sinceShot > .09) { const down = recoil * Math.min(1, dt * 9); p.pitch -= down; recoil -= down }
  if (hitT > 0 && (hitT -= dt) <= 0) hitMark.classList.remove('on');
  stepChips(dt);
  if (held && gun().auto && cool <= 0 && canArm() && !hub.flat) fire();
  const beaming = ufoBeam(dt, held && !!gun().beam && canArm() && !hub.flat);
  if (shake > 0) {
    shake -= dt;
    if (p) p.pitch += (Math.random() - .5) * .05 * Math.min(1, shake * 3)
  }
  if (flash) {
    if (shotT > 0) { shotT -= dt; if (shotT <= 0) { flash.visible = false; for (const t of tracers) t.visible = false } }
  }
  for (const r of rockets) if (r.live) stepRocket(r, dt);
  for (const g of nades) if (g.live) stepNade(g, dt);
  for (const b of blasts) if (b.live) stepBlast(b, dt);
  stepSticky(dt);
  return updateWrecks(dt) || beaming
}
function setupFx() {
  flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({color: 0xffd36a, fog: false}));
  const tm = new THREE.LineBasicMaterial({color: 0xfff0b0, fog: false});
  tracers = [];
  for (let i = 0; i < 8; i++) {
    const t = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), tm);
    t.visible = false; t.frustumCulled = false; scene.add(t); tracers.push(t)
  }
  flash.visible = flash.frustumCulled = false; scene.add(flash)
}
// Dust, sparks or spray where each round lands.
const chips = [];
let chipGeo;
function chip(at, colour, size) {
  chipGeo ??= new THREE.IcosahedronGeometry(.5, 1);
  let c = chips.find(o => !o.live);
  if (!c) {
    if (chips.length >= 14) c = chips.reduce((a, o) => o.t > a.t ? o : a);
    else {
      c = {m: new THREE.Mesh(chipGeo, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false})), live: false, t: 0};
      c.m.frustumCulled = false; scene.add(c.m); chips.push(c)
    }
  }
  c.m.material.color.setHex(colour); c.m.position.copy(at); c.size = size; c.t = 0; c.live = c.m.visible = true
}
function stepChips(dt) {
  for (const c of chips) {
    if (!c.live) continue;
    c.t += dt;
    const k = c.t / .4;
    if (k >= 1) { c.live = c.m.visible = false; continue }
    c.m.scale.setScalar(c.size * (.25 + k * .8));
    c.m.material.opacity = .65 * (1 - k)
  }
}

// March a ray from the camera; stops at ground, building, a street car
// (car) or a standing NPC.
// The player's UFO beam: a steady green column from the saucer to where the
// camera points, burning whatever it touches with small blasts.
let beamMesh = null, beamT = 0, beamOn = false;
const beamEnd = new THREE.Vector3(), beamStart = new THREE.Vector3();
function ufoBeam(dt, on) {
  if (!on) {
    if (beamMesh) beamMesh.visible = false;
    beamOn = false;
    return false
  }
  if (!beamMesh) {
    beamMesh = new THREE.Group();
    for (const [r0, r1, color, opacity] of [[.35, 1.1, 0x7dff6a, .45], [.12, .4, 0xe8ffe0, .9]])
      beamMesh.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 1, 12, 1, true).translate(0, -.5, 0).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})));
    beamMesh.frustumCulled = false;
    beamMesh.traverse(o => o.frustumCulled = false);
    scene.add(beamMesh)
  }
  const p = shooter();
  if (!p) return false;
  if (!beamOn) { beamOn = true; beamT = 0; hub.action?.reportShot(); launch() }
  carAim();
  const {t, car} = march(p, aimFrom, aimDir, 160, false);
  beamEnd.copy(aimFrom).addScaledVector(aimDir, t);
  muzzlePos(beamStart, hub.camera);
  beamStart.y = hub.car.position.y + .4;
  const len = beamStart.distanceTo(beamEnd);
  beamMesh.position.copy(beamStart);
  beamMesh.lookAt(beamEnd);
  beamMesh.scale.set(1 + Math.random() * .15, 1 + Math.random() * .15, len);
  beamMesh.visible = true;
  if (car) damageCar(car, 320 * dt);
  beamT -= dt;
  if (beamT <= 0) { beamT = .12; explode(beamEnd.x, beamEnd.y + .3, beamEnd.z, VEHICLE_GUNS.ufo.R) }
  return true
}
function march(p, c, d, maxT, npcsToo) {
  const from = hypot(c.x - p.x, c.z - p.z) + .5;
  let t = from, victim = null, car = null, end = maxT;
  // People are upright cylinders: solved exactly, so nobody slips between
  // two samples of the ray.
  const flat = d.x * d.x + d.z * d.z;
  if (npcsToo && flat > 1e-6) for (const n of npcs) {
    if (!n.live || n.st === 1) continue;
    const ox = c.x - n.x, oz = c.z - n.z, b = ox * d.x + oz * d.z, disc = b * b - flat * (ox * ox + oz * oz - .13);
    if (disc < 0) continue;
    const u = (-b - Math.sqrt(disc)) / flat, y = c.y + d.y * u;
    if (u > from && u < end && y > n.y && y < n.y + 1.85 * (n.tall || 1)) { end = u; victim = n }
  }
  const mx = c.x + d.x * maxT / 2, mz = c.z + d.z * maxT / 2, cars = carsNear(mx, mz, maxT / 2 + 4);
  const blocked = u => {
    const x = c.x + d.x * u, y = c.y + d.y * u, z = c.z + d.z * u;
    car = null;
    if (y <= deckHeight(x, z, p.track) || y < 0 && overWater(x, z) || insideBuilding(x, z, y)) return true;
    return !!(cars.length && (car = carAt(cars, x, y, z)))
  };
  for (; t < end; t += .6) if (blocked(t)) {
    // Close in on the surface itself.
    let lo = Math.max(from, t - .6), hi = t;
    for (let i = 0; i < 5; i++) { const mid = (lo + hi) / 2; if (blocked(mid)) hi = mid; else lo = mid }
    blocked(hi);
    return {t: hi, victim: null, car, solid: true}
  }
  return {t: end, victim, car: null, solid: !!victim}
}
function muzzlePos(m, cam) {
  // A vehicle's gun: on its roof, towards the front.
  if (vehicleGun()) return m.set(hub.x + sin(hub.angle) * 1.5, hub.car.position.y + 2.3, hub.z - cos(hub.angle) * 1.5);
  if (!hub.walker) {
    if (carMuzzle) { hub.car.updateMatrixWorld(true); return carMuzzle.getWorldPosition(m) }
    return m.copy(aimFrom)
  }
  const muzzle = hub.driver?.visible && hub.driver.userData.muzzle;
  if (muzzle) { hub.driver.updateMatrixWorld(true); muzzle.getWorldPosition(m) }
  else m.copy(cam.localToWorld(new THREE.Vector3(.18, -.15, -.6)));
  return m
}

function fire() {
  const p = shooter();
  if (!p || hub.flat || hub.wheel || cool > 0) return;
  const w = gun();
  // Fists in the car: the gun is away and the trigger does nothing.
  if (p.car && w.melee) return;
  const own = !!vehicleGun();
  if (!own && w.mag) {
    if (loading > 0) return;
    if (rounds[weapon] <= 0) { dry(); return reload() }
    rounds[weapon]--
  }
  cool = w.cool; sinceShot = 0;
  if (!flash) setupFx();
  const cam = hub.camera;
  let d, c;
  if (p.car) { carAim(); d = aimDir.clone(); c = aimFrom.clone(); if (w.sticky || w.grenade) c.y += .5 }
  else { d = cam.getWorldDirection(new THREE.Vector3()); c = cam.position }
  if (w.melee) return punchNpc(p, d);
    hub.action?.reportShot();
  p.aim = 2.5;
  if (w.rocket) return rocket(p, c, d, cam, w);
  // The UFO's beam runs for as long as the trigger is held (ufoBeam).
  if (w.beam) return;
  if (w.grenade) return grenade(p, c, d, cam);
  if (w.sticky) return stickyThrow(d, cam);
  const spread = strayNow(w, hub.walker), m = muzzlePos(new THREE.Vector3(), cam), dir = new THREE.Vector3(), at = new THREE.Vector3();
  const victims = new Map();
  let carHits = 0, wrecked = false, solid = false;
  for (let i = 0; i < w.pellets; i++) {
    dir.set(d.x + (Math.random() - .5) * spread, d.y + (Math.random() - .5) * spread, d.z + (Math.random() - .5) * spread).normalize();
    const hit = march(p, c, dir, w.range + 6, true), {t, victim, car} = hit;
    if (car) { damageCar(car, w.dmg); carHits++; wrecked ||= !!car.dead }
    at.copy(c).addScaledVector(dir, t);
    const tr = tracers[i], pos = tr.geometry.attributes.position;
    pos.setXYZ(0, m.x, m.y, m.z); pos.setXYZ(1, at.x, at.y, at.z); pos.needsUpdate = true; tr.visible = true;
    if (hit.solid) { solid = true; if (w.pellets === 1 || i % 2 === 0) chip(at, victim ? 0x8d3326 : car ? 0xffd27a : 0xb9b2a4, victim ? .3 : car ? .35 : .6) }
    if (victim) {
      const v = victims.get(victim) || {dmg: 0, x: dir.x, z: dir.z};
      // A shot to the head counts for three.
      v.dmg += w.dmg * (at.y > victim.y + 1.5 * (victim.tall || 1) ? 3 : 1);
      victims.set(victim, v)
    }
  }
  flash.position.copy(m); flash.scale.setScalar(.8 + Math.random() * .7); flash.visible = true; shotT = .05;
  p.pitch += w.kick; recoil += w.kick * .75;
  bloom = Math.min(.07, bloom + w.kick * (hub.walker?.aimK > .5 ? .45 : 1));
  shake = Math.max(shake, w.kick * 3 + .01);
  let down = false;
  for (const [n, v] of victims) {
    n.hp = (n.hp ?? 28) - v.dmg;
    if (n.hp > 0) {
      // Wounded: thrown off balance, and away as fast as they can.
      flee(n, p);
      if (hub.police?.blame !== false) hub.police?.crime('hit');
      continue
    }
    down = true;
    const l = hypot(v.x, v.z) || 1;
    // closer hits push harder (shotgun at point blank)
    const k = w.push * (w.pellets > 1 ? Math.max(.3, 1 - hypot(n.x - p.x, n.z - p.z) / w.range) * 1.6 : 1);
    topple(n, p); knock(n, v.x / l * k, v.z / l * k)
  }
  if (victims.size || carHits) landed(down || wrecked);
  if (victims.size) cry(); else if (solid) impact();
  if (carHits) thud();
  SFX[w.snd]();
  if (!own && w.mag && !rounds[weapon]) held = false
}
// Puños: hit whoever is within 1.5 m in front.
function punchNpc(p, d) {
  hub.punchT = .25;
  SFX.punch();
  const l = hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l;
  for (const n of npcs) {
    if (!n.live || n.st === 1) continue;
    const dx = n.x - p.x, dz = n.z - p.z, dd = hypot(dx, dz);
    if (dd < 1.5 && (dd < .5 || (dx * fx + dz * fz) / dd > .5)) { topple(n, p); knock(n, fx * 6, fz * 6); return }
  }
  // Or the car in front.
  const car = carAt(carsNear(p.x, p.z, 8), p.x + fx * 1.1, (p.y ?? 0) + 1, p.z + fz * 1.1, .25);
  if (car) { damageCar(car, WEAPONS[0].dmg); thud() }
}
// Left button: pull the trigger (automatic weapons keep firing while held).
function trigger(on) {
  held = on && !(loading > 0);
  if (on) fire()
}

// ---- grenades: thrown in an arc, bounce once, blow up after 2.5 s ----
function grenade(p, c, d, cam) {
  if (!nadeGeo) { nadeGeo = new THREE.IcosahedronGeometry(.09, 1); nadeMat = new THREE.MeshBasicMaterial({color: 0x4d5a3a}) }
  let g = nades.find(o => !o.live);
  if (!g) {
    if (nades.length >= 4) return;
    const mesh = new THREE.Mesh(nadeGeo, nadeMat); mesh.frustumCulled = false; scene.add(mesh);
    g = {mesh, live: false, v: new THREE.Vector3(), t: 0, bounced: false}; nades.push(g)
  }
  muzzlePos(g.mesh.position, cam);
  g.v.set(d.x * 13, d.y * 13 + 4.5, d.z * 13);
  g.t = 0; g.bounced = false; g.live = g.mesh.visible = true;
  hub.throwT = .3;
  SFX.whoosh()
}
function stepNade(g, dt) {
  const pos = g.mesh.position, v = g.v, tr = hub.walker?.track ?? null;
  g.t += dt;
  if (g.t >= 2.5) { g.live = g.mesh.visible = false; explode(pos.x, pos.y, pos.z, 5); return }
  v.y -= 20 * dt;
  const ox = pos.x, oz = pos.z;
  pos.addScaledVector(v, dt);
  if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; v.x *= -.4; v.z *= -.4 }
  const gy = deckHeight(pos.x, pos.z, tr) + .09;
  if (pos.y <= gy) {
    pos.y = gy;
    if (!g.bounced && v.y < -1) { g.bounced = true; v.y *= -.4; v.x *= .6; v.z *= .6; thud() }
    else { v.y = 0; v.x *= Math.max(0, 1 - 6 * dt); v.z *= Math.max(0, 1 - 6 * dt) }
  }
}

// ---- sticky bombs: thrown, stick on contact, X detonates all of them ----
const stickies = [];
let stkGeo, stkMat, ledGeo, ledMat, stkOrder = 0;
function stickyThrow(d, cam) {
  if (!stkGeo) {
    stkGeo = new THREE.BoxGeometry(.18, .07, .13); stkMat = new THREE.MeshBasicMaterial({color: 0x3a3d40});
    ledGeo = new THREE.SphereGeometry(.025, 6, 4); ledMat = new THREE.MeshBasicMaterial({color: 0xff2010, fog: false})
  }
  let b = stickies.find(o => o.st === 0);
  if (!b) {
    if (stickies.length < 5) {
      const g = new THREE.Group(), led = new THREE.Mesh(ledGeo, ledMat);
      led.position.y = .05; g.add(new THREE.Mesh(stkGeo, stkMat), led);
      g.frustumCulled = false; scene.add(g);
      b = {g, led, st: 0, v: new THREE.Vector3(), t: 0, att: null, lx: 0, ly: 0, lz: 0, ord: 0, fuse: 0}; stickies.push(b)
    } else b = stickies.reduce((a, o) => o.ord < a.ord ? o : a)
  }
  muzzlePos(b.g.position, cam);
  if (!hub.walker) b.g.position.y += .5;
  b.v.set(d.x * 12, d.y * 12 + 4, d.z * 12);
  b.st = 1; b.t = 0; b.att = null; b.fuse = 0; b.ord = ++stkOrder; b.g.visible = true; b.led.visible = true;
  hub.throwT = .3;
  SFX.whoosh()
}
function stickAt(b, att) {
  b.st = 2; b.att = att; b.t = 0; beep();
  const pos = b.g.position;
  if (att === 'car') {
    const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - deckHeight(hub.x, hub.z, null)
  } else if (att?.street) {
    const c = att.street, a = c.a, dx = pos.x - c.x, dz = pos.z - c.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - c.matrix.elements[13]
  } else if (att) { b.lx = pos.x - att.x; b.ly = pos.y - att.y; b.lz = pos.z - att.z }
}
function stepSticky(dt) {
  const tr = hub.walker?.track ?? null;
  for (const b of stickies) {
    if (!b.st) continue;
    const pos = b.g.position;
    b.t += dt;
    if (b.st === 1) {
      if (b.t > 6) { b.st = 0; b.g.visible = false; continue }
      const v = b.v; v.y -= 20 * dt;
      const ox = pos.x, oz = pos.z;
      pos.addScaledVector(v, dt);
      if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; stickAt(b, null); continue }
      let hit = false;
      for (const n of npcs) if (n.live && n.st !== 1 && Math.abs(n.x - pos.x) < .5 && Math.abs(n.z - pos.z) < .5 && pos.y > n.y && pos.y < n.y + 1.8) { stickAt(b, n); hit = true; break }
      if (hit) continue;
      const sc = carAt(carsNear(pos.x, pos.z, 6), pos.x, pos.y, pos.z, .1);
      if (sc) { stickAt(b, {street: sc}); continue }
      if (!hub.walker) {
        const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
        if (Math.abs(dx * cos(a) + dz * sin(a)) < 1 && Math.abs(dx * sin(a) - dz * cos(a)) < 2.3 && pos.y - deckHeight(hub.x, hub.z, null) < 1.6) { stickAt(b, 'car'); continue }
      }
      const gy = deckHeight(pos.x, pos.z, tr) + .04;
      if (pos.y <= gy) { pos.y = gy; stickAt(b, null) }
    } else {
      const att = b.att;
      if (att === 'car') {
        const a = hub.angle;
        pos.set(hub.x + b.lx * cos(a) + b.lz * sin(a), deckHeight(hub.x, hub.z, null) + b.ly, hub.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att?.street) {
        const c = att.street, a = c.a;
        pos.set(c.x + b.lx * cos(a) + b.lz * sin(a), c.matrix.elements[13] + b.ly, c.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att) pos.set(att.x + b.lx, att.y + b.ly, att.z + b.lz);
      if (b.fuse > 0) {
        b.fuse -= dt;
        b.led.visible = true;
        if (b.fuse <= 0) { b.st = 0; b.g.visible = false; explode(pos.x, pos.y, pos.z, 8, att?.street && !att.street.dead ? att.street : null); continue }
      } else b.led.visible = (b.t % 1) < .12
    }
  }
}
// X: detonate every placed bomb, 80 ms apart; the oldest goes first.
function detonate() {
  const live = stickies.filter(b => b.st === 2 && !b.fuse).sort((a, b) => a.ord - b.ord);
  if (!live.length) return false;
  detClick();
  live.forEach((b, i) => b.fuse = .08 * (i + 1) + .1);
  return true
}

// ---- RPG ----
function rocket(p, c, d, cam, w = WEAPONS[weapon]) {
  if (!rocketGeo) {
    rocketGeo = [new THREE.CylinderGeometry(.06, .06, .7, 6).rotateX(PI / 2), new THREE.ConeGeometry(.06, .2, 6).rotateX(PI / 2).translate(0, 0, .45),
      new THREE.IcosahedronGeometry(.13, 0).translate(0, 0, -.42)];
    rocketMats = [new THREE.MeshBasicMaterial({color: 0x555a50}), new THREE.MeshBasicMaterial({color: 0x8a2a1a}), new THREE.MeshBasicMaterial({color: 0xffb040, fog: false})]
  }
  let r = rockets.find(o => !o.live);
  if (!r) {
    if (rockets.length >= 4) return;
    const g = new THREE.Group();
    rocketGeo.forEach((geo, i) => g.add(new THREE.Mesh(geo, rocketMats[i])));
    g.frustumCulled = false; scene.add(g);
    r = {g, live: false, dist: 0, dir: new THREE.Vector3()};
    rockets.push(r)
  }
  const m = muzzlePos(r.g.position, cam);
  const {t} = march(p, c, d, 150, false);
  r.dir.set(c.x + d.x * t - m.x, c.y + d.y * t - m.y, c.z + d.z * t - m.z);
  if (r.dir.lengthSq() < 1) r.dir.copy(d);
  r.dir.normalize();
  r.g.lookAt(m.x + r.dir.x, m.y + r.dir.y, m.z + r.dir.z);
  r.g.visible = r.live = true; r.dist = 0; r.R = w.R || 8; r.power = w.power;
  p.pitch += .03; shake = Math.max(shake, .12);
  launch()
}
function stepRocket(r, dt) {
  const pos = r.g.position, p = hub.walker;
  let left = 60 * dt;
  const cars = carsNear(pos.x, pos.z, left + 8);
  while (left > 0) {
    const s = Math.min(1, left); left -= s;
    pos.addScaledVector(r.dir, s); r.dist += s;
    const {x, y, z} = pos;
    let bang = r.dist > 150 || y <= deckHeight(x, z, p?.track ?? null) || insideBuilding(x, z, y) || (y < 1.5 && overWater(x, z));
    if (!bang) for (const n of npcs) if (n.live && n.st !== 1 && Math.abs(n.x - x) < .6 && Math.abs(n.z - z) < .6 && y > n.y - .2 && y < n.y + 1.9) { bang = true; break }
    // A rocket that hits a car blows it up outright.
    const car = !bang && cars.length ? carAt(cars, x, y, z, .15) : null;
    if (bang || car) { r.live = r.g.visible = false; explode(x, y, z, r.R, car, r.power); return }
  }
  r.g.children[2].scale.setScalar(.8 + Math.random() * .6)
}
// power: hp taken from a car at the centre (falls off to the edge); direct:
// the car hit, destroyed outright.
function explode(x, y, z, R = 8, direct = null, power = R * 30) {
  if (!blastGeo) blastGeo = new THREE.IcosahedronGeometry(1, 1);
  let b = blasts.find(o => !o.live);
  if (!b) {
    if (blasts.length >= 3) b = blasts[0];
    else {
      const fl = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0xffa030, transparent: true, depthWrite: false, fog: false}));
      const smoke = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0x6e6a62, transparent: true, depthWrite: false}));
      for (const o of [fl, smoke]) { o.frustumCulled = false; scene.add(o) }
      b = {fl, smoke, live: false, t: 0, x: 0, y: 0, z: 0}; blasts.push(b)
    }
  }
  Object.assign(b, {live: true, t: 0, x, y, z, sc: R / 8});
  b.fl.visible = b.smoke.visible = true;
  const P = hub.walker || {x: hub.x, z: hub.z}, dist = hypot(x - P.x, z - P.z);
  boom(Math.max(.3, 1 - dist / 200));
  if (dist < 25 * R / 8) shake = Math.max(shake, .5 * (1 - dist / 25) + .1);
  for (const n of npcs) {
    if (!n.live) continue;
    const dx = n.x - x, dz = n.z - z, dd = hypot(dx, dz);
    if (dd < R) {
      const k = (1 - dd / R) * 12 + 5, ux = dd > .1 ? dx / dd : 1, uz = dd > .1 ? dz / dd : 0;
      knock(n, ux * k, uz * k)
    } else if (dd < R * 3.75 && n.st === 0) { n.st = 2; n.t = 0; n.sp = 3.6; n.th = atan2(dx, dz) }
  }
  blastCars(x, y, z, R, direct, power);
  hub.police?.blastPlayer(x, y, z, R * .9)
}
hub.explode = explode;
function stepBlast(b, dt) {
  b.t += dt;
  const f = b.t / .35, s = b.t / 1.3;
  b.fl.visible = f < 1;
  if (f < 1) {
    b.fl.position.set(b.x, b.y, b.z); b.fl.scale.setScalar((1 + f * 6) * b.sc);
    b.fl.material.opacity = .9 * (1 - f)
  }
  if (s >= 1) { b.live = false; b.smoke.visible = false; return }
  b.smoke.position.set(b.x, b.y + s * 3 * b.sc, b.z); b.smoke.scale.setScalar((2 + s * 7) * b.sc);
  b.smoke.material.opacity = .55 * (1 - s)
}

export { detonate, updatePeds, trigger, cycleWeapon, selectWeapon, wheelKey, wheelMove, aimClick };
