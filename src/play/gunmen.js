import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { elevation } from '../core/terrain.js';
import { freeSpot, insideBuilding, resolveMove, standHeight } from '../core/roam.js';
import { archetypes, cycleLength, dress } from '../scene/people.js';
import { fighters } from '../scene/pedestrians.js';
import { carAt, carsNear } from '../scene/wrecks.js';
import { loosen } from '../scene/traffic.js';
import { streetKinds } from '../scene/streetcars.js';
import { gunMesh, setGun } from '../scene/gunmodels.js';
import { reloadSnd } from '../scene/sfx.js';
import { scene } from '../scene/world.js';
import { armoury } from './armoury.js';

// People with a gun of their own: the lookouts who guard a stash by the
// water, and the officers who get out of their patrol car. They warn first,
// then look for something to hide behind, lean out to fire a burst and duck
// to reload. They miss more the further away and the faster the target.
const {hypot, atan2, sin, cos, min, max, PI, random} = Math;
const AIM_P = [[1.5, -.20, .05, 0], [1.46, -.36, .10, 0]], AIM_L = [[.95, .10, .85, 0], [1.38, -.30, .22, 0]];
const REST_P = [.04, .10, .16, .4], REST_L = [[.35, .05, 1.0, 0], [.75, -.30, .85, 0]], HANDS_UP = [2.7, .25, .5, 0];
const pick = a => a[Math.floor(random() * a.length)];
const near = (a, b) => hypot(a.x - b.x, a.z - b.z);
const target = () => hub.walker || hub;
const ground = (x, z) => standHeight(x, z, elevation(x, z));
const feet = p => p.y ?? hub.car?.position.y ?? ground(p.x, p.z);

// ---- lookouts ----
// Each place: where, how many and with what (indices of WEAPONS), what the
// stash is worth. Quiet for ten
// minutes after it has been taken.
const SPOTS = [
  {name: 'Alijo de El Rinconcillo', x: -66, z: -3634, men: 4, arms: [4, 2, 11, 1], cash: 1400, prize: 2},
  {name: 'Alijo de Palmones', x: 456, z: -4960, men: 4, arms: [3, 10, 1, 2], cash: 1700, prize: 3},
  {name: 'Alijo de Getares', x: -352, z: 4298, men: 3, arms: [10, 2, 11], cash: 1100, prize: 7},
  {name: 'Alijo de La Atunara', x: 9268, z: -4668, men: 5, arms: [13, 4, 12, 11, 10], cash: 2400, prize: 4}
];
for (const s of SPOTS) s.rest = 0;
let clock = 0, box, live = null;
const drops = [], guns = [];

function recruit(kind, side, x, z, h, weapon, hp) {
  const n = {x, z, y: ground(x, z), h, v: 0, fall: 0, air: 0, vy: 0, flip: 0, vflip: 0, vx: 0, vz: 0, st: 0, t: 0, phase: random(), live: true,
    armed: true, side, weapon, hp, left: WEAPONS[weapon].mag, state: 'idle', wait: random(), think: random() * .4, low: 0, up: 0, burst: 0, stun: 0, home: {x, z}, seed: random() * 9};
  dress(n, archetypes.findIndex(a => a.name === kind));
  fighters.push(n);
  return n
}
function post(s) {
  live = s; s.guards = [];
  for (let i = 0; i < s.men; i++) {
    const a = i / s.men * 2 * PI + .6, spot = freeSpot(s.x + 5 * cos(a), s.z + 5 * sin(a), 0, true);
    if (!spot || near(spot, s) > 25) continue;
    const n = recruit(i % 2 ? 'dockworker' : 'jacket', 'narco', spot.x, spot.z, a, s.arms[i % s.arms.length], 40);
    n.group = s; s.guards.push(n)
  }
  // What they came in, left across the sand: something to hide behind.
  if (!s.cars?.some(c => !c.dead && near(c, s) < 20)) {
    const kind = k => streetKinds.findIndex(o => o.name === k);
    s.cars = [['pickup', 0x2b3036, 7, .4], ['van', 0xd8d4ca, 2.6, 2.2], ['crossover', 0x5a2222, 4.6, -1.1]].flatMap(([k, paint, a, h]) => {
      const x = s.x + 8.5 * cos(a), z = s.z + 8.5 * sin(a), i = kind(k);
      if (i < 0 || !streetKinds[i].batch || !resolveMove(x, z, h, true)) return [];
      const c = loosen(i, paint, x, z, h); c.knocked = 1e9; return [c]
    })
  }
  if (!box) {
    box = new THREE.Group();
    const mat = [0x6d5a3c, 0x57482f, 0x7a6748].map(c => new THREE.MeshBasicMaterial({color: c}));
    // Bales wrapped in sacking, as they come off the boats.
    [[-.45, .24, 0], [.42, .24, .1], [0, .24, .62], [-.02, .70, .22]].forEach(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.78, .46, .54), mat[i % 3]); m.position.set(x, y, z); m.rotation.y = i * .25; box.add(m) });
    scene.add(box)
  }
  box.position.set(s.x, ground(s.x, s.z), s.z); box.visible = true
}
function leave(s) {
  for (const n of s.guards || []) drop(n);
  for (const c of s.cars || []) c.knocked = 1; s.cars = null;
  s.guards = null; if (box) box.visible = false; live = null
}
const drop = n => { const i = fighters.indexOf(n); if (i >= 0) fighters.splice(i, 1); if (n.mesh) { n.mesh.visible = false; guns.push(n.mesh); n.mesh = null } };
function prompt(p) {
  if (!live || live.taken || !hub.walker || near(p, live) > 2.4) return null;
  if (live.guards.some(n => n.live && n.st !== 1 && n.state !== 'yield')) return ['El alijo está vigilado'];
  return ['Coger el alijo · ' + live.cash + ' €', () => {
    const s = live, w = WEAPONS[s.prize];
    hub.action.cash += s.cash; const fresh = armoury.give(s.prize, w.lot * 2);
    hub.teleportNotice('+' + s.cash + ' € · ' + (fresh ? w.name : 'Munición de ' + w.name.toLowerCase()));
    s.rest = clock + 600; s.taken = true; box.visible = false
  }]
}

// ---- officers ----
function officer(u, i) {
  const side = i % 2 ? -1 : 1, x = u.x + cos(u.a) * side * 1.7 - sin(u.a) * (i > 1 ? 1.6 : 0), z = u.z + sin(u.a) * side * 1.7 + cos(u.a) * (i > 1 ? 1.6 : 0);
  const spot = resolveMove(x, z, 0, true, true) || {x: u.x, z: u.z}, heavy = u.type === 'swat';
  const n = recruit('policia', 'cop', spot.x, spot.z, PI - u.a, heavy ? i % 2 ? 4 : 12 : 1, heavy ? 75 : 48);
  n.unit = u; n.vest = true; n.state = 'fight'; n.wait = .5 + random() * .5;
  if (!i) shout(n, hub.street?.say(n, 'halt', true) || '¡Alto, policía!');
}
const crewOf = u => fighters.filter(n => n.unit === u && n.live && n.st !== 1).length;
function aboard(u) {
  for (const n of fighters.filter(n => n.unit === u && n.st !== 1)) { u.crew++; drop(n) }
  u.out = 0; u.v = 0
}
function dismiss() { for (const n of fighters) if (n.side === 'cop' && n.st !== 1) n.state = 'leave' }

// ---- words over their heads ----
let said, saidBy, saidT = 0;
const V = new THREE.Vector3();
function shout(n, words) {
  if (!said) { said = document.createElement('div'); said.id = 'said'; document.body.append(said) }
  said.textContent = words; saidBy = n; saidT = 2.6
}
function words(dt) {
  if (!said) return;
  saidT -= dt;
  V.set(saidBy.x, (saidBy.y ?? 0) + 2.1, saidBy.z).project(hub.camera);
  said.hidden = saidT <= 0 || V.z > 1 || !!hub.mode;
  if (!said.hidden) said.style.transform = 'translate(' + ((V.x + 1) / 2 * innerWidth).toFixed(1) + 'px,' + ((1 - V.y) / 2 * innerHeight).toFixed(1) + 'px) translate(-50%,-100%)'
}

// ---- seeing, hiding, moving ----
// Is there anything solid between two points at their own heights?
function open3(ax, ay, az, bx, by, bz, cars, skip) {
  if (hub.smokeBetween?.(ax, ay, az, bx, by, bz)) return false;
  const d = hypot(bx - ax, bz - az), k = max(2, Math.ceil(d / .9));
  for (let i = 1; i < k; i++) {
    const t = i / k, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
    if (insideBuilding(x, z, y) || y < elevation(x, z) - .1) return false;
    const c = cars.length && carAt(cars, x, y, z); if (c && c !== skip) return false
  }
  return true
}
const height = n => (1.72 - .55 * n.low) * n.tall;
function sees(n, p, low) {
  const cars = carsNear((n.x + p.x) / 2, (n.z + p.z) / 2, near(n, p) / 2 + 4), y = feet(p);
  return open3(n.x, n.y + (low ? .75 : 1.4), n.z, p.x, y + (hub.walker ? p.crouch ? .75 : 1.25 : .9), p.z, cars, null)
}
// The closest place from which the player cannot see somebody crouching.
function hide(n, p) {
  const spots = [], cars = carsNear(n.x, n.z, 13), taken = fighters.filter(o => o !== n && o.cover).map(o => o.cover);
  for (const c of cars) { if (Math.abs(c.v || c.speed || 0) > 1) continue; const d = near(c, p) || 1; spots.push([c.x + (c.x - p.x) / d * 2, c.z + (c.z - p.z) / d * 2]) }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI + n.seed, r = 3 + i % 3 * 2.5; spots.push([n.x + r * cos(a), n.z + r * sin(a)]) }
  let best = null, score = 1e9;
  for (const [x, z] of spots) {
    if (insideBuilding(x, z, elevation(x, z) + 1) || taken.some(t => hypot(t.x - x, t.z - z) < 1.3)) continue;
    const d = hypot(x - p.x, z - p.z); if (d < 6) continue;
    const q = resolveMove(x, z, 0, true, true); if (!q || hypot(q.x - x, q.z - z) > .8) continue;
    const s = hypot(x - n.x, z - n.z) + Math.abs(d - 18) * .3; if (s >= score) continue;
    if (open3(x, ground(x, z) + .8, z, p.x, feet(p) + 1.3, p.z, cars.concat(carsNear(p.x, p.z, 8)), null)) continue;
    score = s; best = {x, z}
  }
  return best
}
// Step towards (x, z) at `v`, round whatever is in the way.
function walk(n, x, z, v, dt) {
  const d = hypot(x - n.x, z - n.z); if (d < .25) { n.v = 0; return true }
  const go = min(d, v * (n.lame ? .5 : 1) * dt), a = atan2(x - n.x, z - n.z);
  for (const off of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8]) {
    const s = off * (n.seed > 4.5 ? 1 : -1), X = n.x + sin(a + s) * go, Z = n.z + cos(a + s) * go, q = resolveMove(X, Z, 0, false, true);
    if (!q || insideBuilding(q.x, q.z, elevation(q.x, q.z) + 1)) continue;
    if (hypot(q.x - n.x, q.z - n.z) < go * .3) continue;
    n.x = q.x; n.z = q.z; n.v = go / dt; n.th = a + s; return false
  }
  n.v = 0; n.stuck = true; return false
}
const face = (n, h, rate) => { const e = atan2(sin(h - n.h), cos(h - n.h)); n.h += max(-rate, min(rate, e)) };

// ---- shooting ----
const muzzle = new THREE.Vector3();
function fire(n, p, d) {
  const w = WEAPONS[n.weapon], walker = hub.walker, y = feet(p);
  n.left--; n.kick = 1;
  if (n.mesh) n.mesh.localToWorld(muzzle.set(0, n.info.y, n.info.muzzle)); else muzzle.set(n.x, n.y + 1.4, n.z);
  // From about even at ten metres to one in ten at fifty; hard to hit on the
  // run, crouched, in a car, or with a leg or an arm hurt.
  const speed = walker ? p.speed || 0 : Math.abs(hub.speed), skill = (n.side === 'cop' ? .60 : .55) * (n.lame ? .75 : 1);
  const odds = skill * max(.12, 1.15 - d / 48) * (walker ? speed > 4 ? .5 : speed > 1 ? .75 : 1 : .55) * (walker && p.crouch ? .75 : 1) * (n.fresh > 0 ? .35 : 1) * (n.sore > 0 ? .4 : 1) * (hub.smokeBetween?.(n.x, n.y + 1.4, n.z, p.x, y + 1.2, p.z) ? .15 : 1), hit = random() < odds;
  const off = hit ? .12 : .5 + random() * 1.1, a = random() * 2 * PI;
  hub.shotFx(muzzle, {x: p.x + cos(a) * off + (hit ? 0 : (p.x - n.x) * .4), y: y + 1.2 + (random() - .4) * off, z: p.z + sin(a) * off + (hit ? 0 : (p.z - n.z) * .4)}, w.snd, .45 * (.7 + .4 * w.jolt));
  hub.alarm?.(n.x, n.z, 26);
  if (hit) hub.police.hurt((w.bite || 7) * (w.pellets > 1 ? max(.35, 1.2 - d / 22) : 1) * (walker ? 1 : .6), n)
}

// ---- hurt and killed ----
function rouse(n) {
  const all = n.group ? n.group.guards : [n];
  for (const o of all) if (o.live && o.st !== 1 && (o.state === 'idle' || o.state === 'warn')) { o.state = 'fight'; o.wait = .3 + random() * .7; o.fresh = 1.2; o.cover = null; o.think = 0 }
}
function wound(n, v) {
  rouse(n);
  // Where it lands tells: the leg gives way, the head snaps, a round in the
  // chest turns the shoulders, and the big ones put them back a step.
  const hard = v.push > 4 || v.dmg > 20, across = v.x === undefined ? 0 : v.x * cos(n.h) - v.z * sin(n.h), along = v.x === undefined ? 0 : v.x * sin(n.h) + v.z * cos(n.h);
  n.stun = max(n.stun, v.shock ? 6 : v.fire ? .3 : v.leg ? .8 : hard ? .65 : .32); n.zap = v.shock ? 6 : 0; if (v.leg) n.lame = true;
  n.hit = {t: 0, for: v.leg ? .8 : hard ? .65 : .4, leg: !!v.leg, head: !!v.head, lean: along * (hard ? .5 : .28), twist: across * .8 + (random() - .5) * .3}; n.sore = hard ? 1.6 : .9;
  if (hard && v.x !== undefined) { n.x += v.x * .001; n.vx = v.x * 1.6; n.vz = v.z * 1.6 }
  if (v.fire) { n.cover = null; n.seek = 0 }
  if (n.side === 'cop') { if (!n.hurt) { n.hurt = true; hub.police.crime('robo') } return }
  // The last one standing, badly hurt, may give up.
  const mates = n.group?.guards.filter(o => o !== n && o.live && o.st !== 1).length;
  if (!mates && n.hp < 16 && n.state !== 'yield' && random() < .5) { n.state = 'yield'; shout(n, '¡Vale, vale! ¡Para ti!') }
}
function fell(n) {
  if (!n.hushed) rouse(n); n.cover = null;
  const m = guns.pop() || gunMesh(n.weapon); setGun(m, n.weapon); if (!m.parent) scene.add(m); m.visible = true;
  m.position.set(n.x + .5, n.y + .05, n.z + .2); m.rotation.set(0, random() * 6, PI / 2);
  if (n.mesh) { n.mesh.visible = false; guns.push(n.mesh); n.mesh = null }
  drops.push({m, n, x: n.x, z: n.z, weapon: n.weapon, cash: n.side === 'cop' ? 0 : 20 * Math.round(2 + random() * 6), t: 90});
  if (drops.length > 12) lift(0);
  if (n.side === 'cop') hub.police.crime('cop')
}
function lift(i) { const d = drops[i]; d.m.visible = false; guns.push(d.m); drops.splice(i, 1) }
function collect(dt) {
  const p = hub.walker;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.t -= dt;
    // It lands beside whoever was carrying it, wherever they slid to.
    if (d.n && d.t > 87.5) { d.x = d.n.x; d.z = d.n.z; d.m.position.set(d.x + .5, d.n.y + .05, d.z + .2) }
    if (d.t <= 0) { lift(i); continue }
    if (!p || hypot(p.x - d.x, p.z - d.z) > 1.5) continue;
    const w = WEAPONS[d.weapon], fresh = !armoury.owned[d.weapon], n = fresh ? (armoury.give(d.weapon, w.mag), 0) : armoury.supply(d.weapon, w.mag);
    if (!fresh && !n && !d.cash) continue;
    if (d.cash) hub.action.cash += d.cash;
    hub.teleportNotice([fresh ? w.name : n ? '+' + n + ' balas de ' + w.name.toLowerCase() : '', d.cash ? '+' + d.cash + ' €' : ''].filter(Boolean).join(' · '));
    if (fresh || n) reloadSnd(.6);
    lift(i)
  }
}

// ---- one person, one frame ----
function mind(n, p, d, dt) {
  const w = WEAPONS[n.weapon], to = atan2(p.x - n.x, p.z - n.z), police = hub.police, cop = n.side === 'cop';
  n.wait -= dt; n.think -= dt; n.stun -= dt; n.fresh = max(0, (n.fresh || 0) - dt);
  let aim = false, low = false; n.v = 0;
  if (n.state === 'yield') { n.arms = [HANDS_UP, HANDS_UP]; face(n, to, dt * 4); return pose(n, false, true, dt) }
  if (n.state === 'leave') { n.gone = (n.gone || 0) + dt; if (n.unit && !n.unit.gone && near(n, n.unit) > 2.2) { walk(n, n.unit.x, n.unit.z, 1.6, dt); face(n, n.th ?? n.h, dt * 6) } return pose(n, false, false, dt) }
  n.sore = max(0, (n.sore || 0) - dt); if (n.zap > 0) n.zap -= dt;
  if (n.stun > 0) {
    // Knocked back a step, unless something is in the way.
    if (n.vx || n.vz) { const q = resolveMove(n.x + n.vx * dt, n.z + n.vz * dt, 0, false, true), k = Math.exp(-dt * 6); if (q && !insideBuilding(q.x, q.z, elevation(q.x, q.z) + 1)) { n.x = q.x; n.z = q.z } n.vx *= k; n.vz *= k; if (hypot(n.vx, n.vz) < .1) n.vx = n.vz = 0 }
    return pose(n, n.up > .5 && !n.zap && !n.hit?.leg, n.low > .5, dt)
  }
  n.vx = n.vz = 0;
  if (n.think <= 0) { n.think = .3 + random() * .2; n.clear = d < 75 && sees(n, p, false) }
  if (n.state === 'idle') {
    face(n, d < 16 && n.clear ? to : n.h + sin(clock * .4 + n.seed) * .3 * dt, dt * 3);
    if (n.clear && police.threat < .3 && d < 34) return rouse(n);
    if (n.clear && d < 13 && hub.walker) { n.state = 'warn'; n.wait = 5; if (saidT <= 0) shout(n, pick(['Aquí no hay nada que ver. Tira.', '¿Te has perdido? Pues date la vuelta.', 'Media vuelta. No lo repito.'])) }
  } else if (n.state === 'warn') {
    aim = n.wait < 3; face(n, to, dt * 5);
    if (d > 20) { n.state = 'idle' }
    else if (n.wait <= 0 || d < 3.5 || p.aiming && hub.weapon && n.wait < 4.2 || police.threat < .3) rouse(n)
  } else {
    // An officer facing a single star wants an arrest, not a shootout.
    const calm = cop && police.stars < 3 && police.threat > (police.stars < 2 ? 6 : 14);
    if (n.left <= 0) { if (!(n.load > 0)) { n.load = w.load + .5; if (d < 40) reloadSnd(w.load) } low = true; if ((n.load -= dt) <= 0) n.left = w.mag }
    if (calm) {
      n.cover = null; aim = n.clear && d > 2.6;
      if (d > 1.6) walk(n, p.x, p.z, d > 9 ? 4.6 : 3.2, dt);
      face(n, to, dt * 7)
    } else {
      if (n.side === 'narco' && d > 85) { n.state = 'idle'; n.cover = null; return pose(n, false, false, dt) }
      // Look again for a hiding place every few seconds, or when outflanked.
      if (!n.cover && (n.seek = (n.seek || 0) - dt) <= 0) { n.seek = 2 + random(); n.cover = hide(n, p); n.held = 0 }
      if (n.cover && near(n, n.cover) > .5 && !n.stuck) { walk(n, n.cover.x, n.cover.z, 4.8, dt); face(n, n.th ?? to, dt * 9); aim = false; if ((n.held += dt) > 5) n.cover = null }
      else {
        n.stuck = false; face(n, to, dt * 7); aim = true;
        n.duck = (n.duck ?? 1) - dt;
        if (n.duck <= 0) { n.peek = !n.peek; n.duck = n.peek ? 1.8 + random() * 1.6 : 1 + random() * 1.4 }
        if (n.cover) { low ||= !n.peek; if (low && n.think > .28 && sees(n, p, true)) n.cover = null }
        else if (!n.clear || d > 38) { walk(n, p.x, p.z, n.clear ? 2.6 : 4.2, dt); if (!n.clear) face(n, n.th ?? to, dt * 9) }
        else if (d < 7) walk(n, n.x - sin(to) * 3, n.z - cos(to) * 3, 1.8, dt)
      }
      const turned = Math.abs(atan2(sin(to - n.h), cos(to - n.h))) < .22;
      if (aim && !low && turned && n.up > .9 && n.low < .3 && n.clear && n.left > 0 && d < min(70, w.range) && police.hp > 0) {
        if (n.wait <= 0) {
          if (n.burst <= 0) n.burst = w.auto ? 3 + Math.floor(random() * 3) : 1 + Math.floor(random() * 2);
          fire(n, p, d);
          n.wait = --n.burst > 0 ? w.auto ? w.cool * 1.25 : .3 : .75 + random() * .9 + d * .012
        }
      }
    }
  }
  pose(n, aim, low, dt)
}
// Limbs, stride and the gun in the hands.
function pose(n, aim, low, dt) {
  const long = WEAPONS[n.weapon].pose !== 'pistol' && WEAPONS[n.weapon].pose !== 'smg', k = min(1, dt * 9), gives = n.state === 'yield';
  n.up += ((aim ? 1 : 0) - n.up) * min(1, dt * 8); if (aim && n.up > .97) n.up = 1;
  n.low += ((low ? 1 : 0) - n.low) * min(1, dt * 7);
  const A = gives ? n.arms : aim ? long ? AIM_L : AIM_P : long ? REST_L : [REST_P, REST_P];
  for (let i = 0; i < 4; i++) { n.armR[i] += (A[0][i] - n.armR[i]) * k; n.armL[i] += (A[1][i] - n.armL[i]) * k }
  n.phase = (n.phase + n.v * dt / cycleLength(max(.6, n.v))) % 1;
  n.shove = max(0, (n.shove || 0) - dt); n.kick = max(0, (n.kick || 0) - dt * 9);
  n.gait[0] = n.phase; n.gait[1] = n.v / n.tall; n.gait[2] = .55 * n.low; n.gait[3] = n.look.face;
  n.head[2] = -.06 * n.low - .04 * n.up + n.shove * .3; n.head[3] = 0; n.head[1] = 0; n.y = ground(n.x, n.z);
  const h = n.hit;
  if (h && (h.t += dt) < h.for) {
    const k = sin(PI * min(1, h.t / h.for) ** .55); n.head[2] -= h.leg ? 0 : h.lean * k; n.head[3] = h.twist * k; if (h.head) n.head[1] = .5 * k;
    if (h.leg) { n.gait[2] = max(n.gait[2], .42 * k); n.head[2] -= .3 * k }
    if (!h.leg) { n.armL[0] += .5 * k * dt * 9; n.armL[1] += .5 * k * dt * 9 }
  }
  if (n.zap > 0) { const k = min(1, n.zap * 2); n.gait[2] = .5 * k; n.head[2] = (-.42 - .05 * sin(clock * 61)) * k; n.head[3] = .07 * sin(clock * 47); n.head[1] = -.2 }
  if (gives) { if (n.mesh) n.mesh.visible = false; return }
  n.mesh ??= guns.pop() || gunMesh(n.weapon); if (!n.mesh.parent) scene.add(n.mesh);
  n.info = setGun(n.mesh, n.weapon); n.mesh.visible = !n.hidden;
  // Aimed: before the eyes. At rest: beside the thigh, or across the body.
  const p = target(), pitch = atan2(feet(p) + 1.2 - n.y - 1.4, near(n, p)), u = n.up, fx = sin(n.h), fz = cos(n.h), F = long ? .16 + .12 * u : .06 + .46 * u, S = long ? .13 - .02 * u : .24 - .16 * u, Y = (long ? 1.08 + .27 * u : .80 + .58 * u) * n.tall - .55 * n.low;
  n.mesh.position.set(n.x + fx * (F - .04 * n.kick) - fz * S, n.y + Y, n.z + fz * (F - .04 * n.kick) + fx * S);
  n.mesh.rotation.set((long ? -.5 : -1.35) * (1 - u) + (pitch + .1 * n.kick) * u, n.h + PI + (long ? .6 : 0) * (1 - u), 0, 'YXZ')
}

// Returns true while anybody armed is about.
function tick(dt) {
  if (hub.action?.interior.position) { for (const n of fighters) if (n.mesh) n.mesh.visible = false; if (said) said.hidden = true; return false }
  clock += dt;
  const p = target();
  words(dt); collect(dt);
  if (live && (near(p, live) > 210 || live.taken && near(p, live) > 90 || hub.story?.active)) { live.taken = false; leave(live) }
  if (!live && !hub.story?.active && !hub.flight) for (const s of SPOTS) if (clock > s.rest && near(p, s) < 150) { post(s); break }
  for (const u of new Set(fighters.map(n => n.unit).filter(Boolean))) {
    const crew = fighters.filter(n => n.unit === u && n.st !== 1);
    if (u.gone || u.dying) continue;
    if (!crew.length) { if (u.out) { u.out = 0; u.idle = true } continue }
    // The player drives off: back to the car and after them.
    if (u.out && hub.police.stars && (!hub.walker || near(p, u) > 55) && (near(p, u) > 26)) aboard(u)
  }
  for (const n of [...fighters]) {
    const d = near(n, p);
    if (n.st === 1) { if (n.t > 25 || d > 170) drop(n); continue }
    if (n.side === 'cop' && (n.gone > 9 || d > 130)) { drop(n); continue }
    mind(n, p, d, dt)
  }
  return !!(fighters.length || drops.length || saidT > 0)
}
hub.gunmen = {shout, dismiss, officer, crewOf, fell, wound, spots: SPOTS, get cops() { return fighters.filter(n => n.side === 'cop') },
  nearest: p => fighters.reduce((m, n) => n.side === 'cop' && n.st !== 1 && n.state !== 'leave' ? min(m, near(n, p)) : m, Infinity)};
export { tick, prompt };
