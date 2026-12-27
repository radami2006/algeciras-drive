import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { elevation } from '../core/terrain.js';
import { freeSpot, insideBuilding, resolveMove, standHeight, stopsShot } from '../core/roam.js';
import { ELBOW, HIP, SHOULDER, SHX, WAIST, archetypes, cycleLength, dress } from '../scene/people.js';
import { wears } from '../scene/crew.js';
import { fighters, npcs } from '../scene/pedestrians.js';
import { carAt, carsNear, ownCar, rayCar, shootCar } from '../scene/wrecks.js';
import { loosen } from '../scene/traffic.js';
import { streetKinds } from '../scene/streetcars.js';
import { gunMesh, setGun } from '../scene/gunmodels.js';
import { reloadSnd } from '../scene/sfx.js';
import { scene } from '../scene/world.js';
import { armoury } from './armoury.js';
import { ground as terrain, survey } from './tactics.js';

// People with a gun of their own: the lookouts who guard a stash by the
// water, the officers who get out of their patrol car, and the men of the
// missions (play/battle.js). They move in squads. Each one knows where the
// player was last seen, not where the player is. They run from cover to cover
// (play/tactics.js), step out to fire a burst and go back in, a few at a time,
// while others work their way round; and a squad that has lost half its men runs.
const {hypot, atan2, sin, cos, min, max, abs, PI, random} = Math;
const pick = a => a[Math.floor(random() * a.length)];
const near = (a, b) => hypot(a.x - b.x, a.z - b.z);
const target = () => hub.walker || hub;
const ground = (x, z) => standHeight(x, z, elevation(x, z));
const feet = p => p.y ?? hub.car?.position.y ?? ground(p.x, p.z);
const wrap = a => atan2(sin(a), cos(a));

// ---- squads ----
// How each kind of man fights, by what he carries: how far he likes to be, how
// widely he shoots (radians), and whether he comes closer or goes round.
const ROLES = {
  guard: {want: 19, wide: .015, stay: 3},
  push: {want: 7, wide: .04, stay: 1, comes: true},
  flank: {want: 15, wide: .024, stay: 2, round: true},
  far: {want: 40, wide: .0085, stay: 2}
};
const ROLE = {smg: 'flank', shotgun: 'push', sawnoff: 'push', rifle: 'far', carbine: 'far', sniper: 'far', lmg: 'far'};
const squads = [];
// max: how many may be out shooting at once. keep: cars nobody may shoot at.
function squad(side, o = {}) {
  const q = {side, men: [], count: 0, max: 3, wide: 1, keep: null, breaks: side !== 'cop', broken: false, mem: null, axis: 0, ...o};
  squads.push(q); return q
}
const standing = n => n.live && n.st !== 1 && n.state !== 'yield' && n.state !== 'flee' && !n.away;
const lineup = q => q.men.filter(standing);
const police = squad('cop', {max: 3});
squads.length = 0; squads.push(police);
// Half of them down: the others have had enough.
function tally(q) {
  if (!q.breaks || q.broken || !q.count) return;
  const left = lineup(q);
  if (left.length > q.count / 2 || !left.length) return;
  if (q.count === 1) return;
  q.broken = true;
  let first = true;
  for (const n of left) { n.state = 'flee'; n.post = n.route = null; if (first) { cry(n, 'rout', '¡Vámonos! ¡Vámonos de aquí!'); first = false } }
}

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
    armed: true, side, weapon, hp, left: WEAPONS[weapon].mag, state: 'idle', think: random() * .4, low: 0, up: 0, ready: 0, stun: 0, home: {x, z}, seed: random() * 9,
    role: ROLE[WEAPONS[weapon].id] || 'guard', act: 'plan', wait: .2 + random() * .6, bursts: 0, sp: 0, vh: 0, lean: 0};
  dress(n, archetypes.findIndex(a => a.name === kind));
  fighters.push(n);
  return n
}
const join = (q, n) => { n.squad = q; q.men.push(n); return n };
function post(s) {
  live = s; s.guards = []; s.squad = squad('narco', {max: 3});
  for (let i = 0; i < s.men; i++) {
    const a = i / s.men * 2 * PI + .6, spot = freeSpot(s.x + 5 * cos(a), s.z + 5 * sin(a), 0, true);
    if (!spot || near(spot, s) > 25) continue;
    const n = recruit(i % 2 ? 'dockworker' : 'jacket', 'narco', spot.x, spot.z, a, s.arms[i % s.arms.length], 40);
    join(s.squad, n).voice = i % 2 ? 'Matón' : 'Recadero'; s.guards.push(n)
  }
  s.squad.count = s.guards.length;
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
const disband = q => { const i = squads.indexOf(q); if (i >= 0 && q !== police) squads.splice(i, 1) };
function leave(s) {
  for (const n of s.guards || []) drop(n);
  for (const c of s.cars || []) c.knocked = 1; s.cars = null;
  s.guards = null; disband(s.squad); if (box) box.visible = false; live = null
}
const drop = n => { n.away = true; const m = n.squad?.men.indexOf(n); if (n.squad === police && m >= 0) police.men.splice(m, 1); const i = fighters.indexOf(n); if (i >= 0) fighters.splice(i, 1); if (n.mesh) { n.mesh.visible = false; guns.push(n.mesh); n.mesh = null } };
function prompt(p) {
  if (!live || live.taken || !hub.walker || near(p, live) > 2.4) return null;
  if (live.guards.some(n => n.live && n.st !== 1 && n.state !== 'yield' && n.state !== 'flee' && !n.away)) return ['El alijo está vigilado'];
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
  // Whoever was in that seat, which stays empty.
  const who = u.riders?.userData.list.find(w => !w.gone && !w.dead);
  const n = recruit('policia', 'cop', spot.x, spot.z, PI - u.a, heavy ? i % 2 ? 4 : 12 : 1, heavy ? 75 : 48);
  if (who) { who.gone = true; wears(n, who); n.rider = who }
  join(police, n); n.unit = u; n.vest = true; n.state = 'fight'; n.wait = .5 + random() * .5; n.mem = {x: target().x, z: target().z, y: feet(target()), t: clock};
  if (!i) shout(n, hub.street?.say(n, 'halt', true) || '¡Alto, policía!');
}
const crewOf = u => fighters.filter(n => n.unit === u && n.live && n.st !== 1).length;
function aboard(u) {
  for (const n of fighters.filter(n => n.unit === u && n.st !== 1)) { u.crew++; if (n.rider) n.rider.gone = false; drop(n) }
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

// A shout of one of the men: heard, if there is a voice for it, and read. Not
// all at once: one of a kind every few seconds.
const hoarse = {};
function cry(n, when, words) {
  if (clock < (hoarse[when] || 0) || clock < (hoarse.any || 0)) return;
  hoarse[when] = clock + 9; hoarse.any = clock + 1.6;
  const said = n.side === 'narco' ? hub.street?.say(n, when, true) : null;
  if (near(n, target()) < 45 && !hub.story?.talking) shout(n, said || words)
}

// ---- seeing ----
// Is there anything solid between two points at their own heights?
function open3(ax, ay, az, bx, by, bz, cars, skip) {
  if (hub.smokeBetween?.(ax, ay, az, bx, by, bz)) return false;
  const d = hypot(bx - ax, bz - az), k = max(2, Math.ceil(d / .7));
  for (let i = 1; i < k; i++) {
    const t = i / k, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
    if (stopsShot(x, z, y) || y < elevation(x, z) - .1) return false;
    const c = cars.length && carAt(cars, x, y, z); if (c && c !== skip) return false
  }
  return true
}
const between = (n, p, d) => { const list = carsNear((n.x + p.x) / 2, (n.z + p.z) / 2, d / 2 + 4), own = p !== hub && ownCar(); if (own) list.push(own); return list };
function sees(n, p, low, at = n) {
  return open3(at.x, n.y + (low ? .75 : 1.45), at.z, p.x, feet(p) + (p === hub ? .9 : p.crouch || p.duck ? .75 : 1.25), p.z, between(at, p, hypot(at.x - p.x, at.z - p.z)), null)
}
// Dark hours and the dust of the levante shorten what they see and shoot at.
const dark = () => { const h = hub.clock?.hour ?? 12; return h < 6.6 || h > 20.6 };
const BEAM = .3;
function sight(n, p) {
  if (n.torch) return abs(wrap(atan2(p.x - n.x, p.z - n.z) - n.h)) < BEAM * 1.2 ? 38 : 9;
  return (dark() ? 52 : 78) * (p.crouch ? .8 : 1) * (hub.gale > .3 ? .6 : 1)
}
// Whoever they may shoot at: the player, or somebody the player looks after.
const wards = [];
function prey(n) {
  const p = target();
  if (n.side === 'cop' || !wards.length) return p;
  if (n.pick && clock < n.pickT && (n.pick === p || wards.includes(n.pick))) return n.pick;
  n.pickT = clock + 4 + random() * 4;
  const w = pick(wards);
  return n.pick = !w.down && (random() < .22 || near(n, w) < near(n, p) * .4) ? w : p
}
// Tells the others within a shout where the player is.
function tell(n, p, how = 1) {
  const m = {x: p.x, z: p.z, y: feet(p), t: clock};
  n.mem = m;
  for (const o of n.squad?.men || []) if (o !== n && standing(o) && near(o, n) < 42 * how && (!o.mem || o.mem.t < clock - .4)) { o.mem = {...m}; if (o.state === 'idle' || o.state === 'warn') rouse(o) }
  if (n.squad) n.squad.mem = m
}
// A shot gives away whoever fires it, to those near enough to hear it.
function hear(p, loud) {
  for (const n of fighters) {
    if (n.side === 'cop' || !standing(n) || n.deaf) continue;
    const d = near(n, p); if (d > min(110, loud)) continue;
    const off = d * .06;
    if (!n.mem || n.mem.t < clock - 1) n.mem = {x: p.x + (random() - .5) * off, z: p.z + (random() - .5) * off, y: feet(p), t: clock - .5};
    if (n.state === 'idle' || n.state === 'warn') rouse(n)
  }
}
// A round of the player's going past: heads down.
function whizz(o, d, far) {
  for (const n of fighters) {
    if (!standing(n) || n.state === 'idle') continue;
    const t = (n.x - o.x) * d.x + (n.y + 1.2 - o.y) * d.y + (n.z - o.z) * d.z; if (t < 1 || t > far + 1.5) continue;
    if (hypot(o.x + d.x * t - n.x, o.y + d.y * t - n.y - 1.2, o.z + d.z * t - n.z) < 1.3) n.shy = .9 + random() * .7
  }
}

// ---- moving ----
function move(n, dx, dz, v, dt) {
  // Room between them.
  for (const o of fighters) if (o !== n && o.st !== 1) { const d = near(o, n); if (d < .95 && d > .01) { dx += (n.x - o.x) / d * (.95 - d) * 2; dz += (n.z - o.z) / d * (.95 - d) * 2 } }
  const l = hypot(dx, dz); if (l < 1e-4) { n.sp = 0; return false }
  n.sp += max(-14 * dt, min(9 * dt, v * (n.lame ? .5 : 1) - n.sp));
  const go = n.sp * dt, X = n.x + dx / l * go, Z = n.z + dz / l * go, q = resolveMove(X, Z, 0, false, true);
  if (!q || insideBuilding(q.x, q.z, elevation(q.x, q.z) + 1) || hypot(q.x - X, q.z - Z) > .6) { n.sp *= .5; return false }
  const G = n.G; if (G?.ready) { const c = G.cell(q.x, q.z), b = G.cell(n.x, n.z); if (c >= 0 && c !== b && G.car[c] && !(b >= 0 && G.car[b])) { n.sp *= .5; return false } }
  n.v = hypot(q.x - n.x, q.z - n.z) / max(dt, .001); n.x = q.x; n.z = q.z; n.th = atan2(dx, dz); return true
}
// Along the way to (x, z); true once there. shy: keeps out of sight if it can.
function go(n, x, z, v, dt, shy = null) {
  const d = hypot(x - n.x, z - n.z);
  if (d < .3) { n.sp = 0; n.route = null; return true }
  if (n.route && hypot(n.route.x - x, n.route.z - z) > 1.2) n.route = null;
  if (!n.route) {
    const G = n.G, here = G?.ready && G.holds(x, z, 1) && G.holds(n.x, n.z, 1);
    const pts = !here || G.straight(n.x, n.z, x, z) ? [[x, z]] : G.way(n.x, n.z, x, z, shy);
    if (pts === undefined) { n.sp = 0; return false }
    if (!pts) { n.lost = true; n.sp = 0; return false }
    n.route = {x, z, pts, i: 0}; n.seenAt = [n.x, n.z, clock + 1]
  }
  const r = n.route, [px, pz] = r.pts[r.i], dx = px - n.x, dz = pz - n.z, e = hypot(dx, dz);
  if (e < (r.i === r.pts.length - 1 ? .3 : .55)) { if (++r.i >= r.pts.length) { n.route = null; n.sp = 0; return true } return false }
  // Slows for the last step and for a sharp corner.
  move(n, dx, dz, r.i === r.pts.length - 1 ? min(v, 1 + e * 3) : v, dt);
  if (clock > n.seenAt[2]) {
    if (hypot(n.x - n.seenAt[0], n.z - n.seenAt[1]) < .35) { n.route = null; if ((n.jams = (n.jams || 0) + 1) > 2) { n.jams = 0; n.lost = true } move(n, -dz + (random() - .5), dx + (random() - .5), v, dt * 3) }
    else n.jams = 0;
    n.seenAt = [n.x, n.z, clock + 1]
  }
  return false
}
const face = (n, h, rate) => { const e = wrap(h - n.h); n.h += max(-rate, min(rate, e)) };

// ---- shooting ----
const muzzle = new THREE.Vector3(), ray = new THREE.Vector3(), wagon = {own: true, crew: null};
// Where the player was a moment ago: they aim at that, so running helps.
const trail = [];
function lagged(p) { if (p !== target()) return p; const t = clock - .13; for (const o of trail) if (o.t <= t) return o; return p }
// A round from `m` towards `at`, wide by so much: what it meets on its way.
// care: a car nobody may hit; then it is not fired. Returns true if it was.
function round(m, at, wide, w, who, {care = null, skip = null, force = 1} = {}) {
  const p = target(), y = feet(p), a = random() * 2 * PI, r = wide * Math.sqrt(-2 * Math.log(max(1e-6, random())));
  ray.set(at.x - m.x, at.y - m.y, at.z - m.z); const flat = hypot(ray.x, ray.z) || 1, len = ray.length();
  const side = r * cos(a), rise = r * sin(a) * .8;
  ray.set(ray.x / len - ray.z / flat * side, ray.y / len + rise, ray.z / len + ray.x / flat * side).normalize();
  const reach = min(95, w.range + 10), list = carsNear(m.x + ray.x * reach / 2, m.z + ray.z * reach / 2, reach / 2 + 4);
  let end = reach, met = null, into = null;
  if (hub.walker) { const own = ownCar(); if (own) list.push(own) }
  else if (!hub.craft) { const T = hub.police.TYPES[hub.vehicleType]; list.push(Object.assign(wagon, {x: hub.x, z: hub.z, a: hub.angle, kind: hub.carKind ?? 0, T, type: hub.vehicleType, hw: T?.hw, hl: T?.hl, h: T?.h, matrix: hub.car.matrixWorld})) }
  for (const c of list) { if (c === skip || c.dead) continue; const h = rayCar(c, m, ray); if (h && h.t > .3 && h.t < end) { end = h.t; met = c; into = h } }
  // People stand upright: the closest the ray comes to each.
  const meet = (o, foot, tall) => { const t = ((o.x - m.x) * ray.x + (o.z - m.z) * ray.z) / (ray.x * ray.x + ray.z * ray.z); if (t < .3 || t > end) return 0; const h = m.y + ray.y * t; return hypot(m.x + ray.x * t - o.x, m.z + ray.z * t - o.z) < .3 && h > foot && h < foot + tall ? t : 0 };
  let hit = null;
  if (hub.walker) { const t = meet(p, y, p.crouch ? 1.15 : 1.75); if (t) { end = t; hit = p; met = null } }
  for (const o of wards) if (who.side !== 'cop' && !o.down) { const t = meet(o, o.y, o.duck ? 1.1 : 1.7); if (t) { end = t; hit = o; met = null } }
  for (let t = .5; t < end; t += .45) { const x = m.x + ray.x * t, h = m.y + ray.y * t, z = m.z + ray.z * t; if (stopsShot(x, z, h) || h < elevation(x, z) - .05) { end = t; hit = met = null; break } }
  if (care && met && (care === met || care.includes?.(met) || met === wagon && care.own)) return false;
  // Nor across a friend, nor with a neighbour in the way.
  if (who.squad) for (const o of who.squad.men) if (o !== who && standing(o) && meet(o, o.y - .3, 2.1)) return false;
  for (const o of npcs) if (o.live && o.st !== 1 && abs(o.x - m.x) < reach && meet(o, o.y - .3, 2.1)) return false;
  const back = hit || met ? 0 : .7;
  hub.shotFx(m, {x: m.x + ray.x * (end - back), y: m.y + ray.y * (end - back), z: m.z + ray.z * (end - back)}, w.snd, .45 * (.7 + .4 * w.jolt));
  const bite = (w.bite || 7) * (w.pellets > 1 ? max(.3, 1.2 - end / 20) : 1) * force;
  if (hit === p) hub.police.hurt(bite, who);
  else if (hit) hit.hit?.(who, bite);
  else if (met === wagon) {
    // The bodywork takes most of it; the glass does not.
    if (into.cabin && random() < .5) hub.police.hurt(bite * .75, who); else if (!hub.police.god) hub.wear = max(0, hub.wear - bite * .35);
    hub.emit?.('holed', {own: true, bite})
  } else if (met) { const was = hub.police.blame; hub.police.blame = false; shootCar(met, into, w.dmg * .35); hub.police.blame = was; hub.emit?.('holed', {car: met, bite}) }
  return true
}
function fire(n, p, d) {
  const w = WEAPONS[n.weapon];
  if (n.mesh) n.mesh.localToWorld(muzzle.set(0, n.info.y, n.info.muzzle)); else muzzle.set(n.x, n.y + 1.4, n.z);
  const q = lagged(p), v = p === hub ? abs(hub.speed) : p.speed || 0;
  // Twice as wide at first and settling; wider at whoever runs, when hurt, in
  // the dark, in the wind, and once somebody has died here twice.
  const wide = ROLES[n.role].wide * (n.shots ? n.shots > 1 ? 1 : 1.2 : 1.7) * (v > 4 ? 1.5 : v > 1 ? 1.15 : 1) * (n.sore > 0 ? 1.7 : 1) * (n.shy > 0 ? 1.4 : 1) * (n.lame ? 1.2 : 1) * (dark() && !n.torch ? 1.3 : 1) * (1 + 1.8 * (hub.gale || 0)) * (n.v > .5 ? 1.6 : 1) * (n.squad?.wide ?? 1) * (n.side === 'cop' ? 1 : hub.gunmen.mercy) * (n.side === 'cop' ? .95 : 1);
  if (!round(muzzle, {x: q.x, y: feet(p) + (p === hub ? .95 : p.crouch || p.duck ? .7 : 1.15), z: q.z}, wide, w, n, {care: n.squad?.keep})) return false;
  n.left--; n.kick = 1; n.shots++;
  hub.alarm?.(n.x, n.z, 26); return true
}

// ---- hurt and killed ----
function rouse(n) {
  const all = n.squad ? n.squad.men.filter(o => o === n || near(o, n) < 45) : [n];
  let first = true;
  for (const o of all) if (standing(o) && (o.state === 'idle' || o.state === 'warn')) {
    o.state = 'fight'; o.act = 'plan'; o.wait = .25 + random() * .6; o.post = null; o.think = 0;
    o.mem ??= n.mem ? {...n.mem} : {x: target().x, z: target().z, y: feet(target()), t: clock - .3};
    if (first && n.side === 'narco') { first = false; cry(o, 'spot', '¡Ahí está!') }
  }
}
function wound(n, v) {
  if (n.state === 'yield') return;
  rouse(n);
  // Where it lands tells: the leg gives way, the head snaps, a round in the
  // chest turns the shoulders, and the big ones put them back a step.
  const hard = v.push > 4 || v.dmg > 20, across = v.x === undefined ? 0 : v.x * cos(n.h) - v.z * sin(n.h), along = v.x === undefined ? 0 : v.x * sin(n.h) + v.z * cos(n.h);
  n.stun = max(n.stun, v.shock ? 6 : v.fire ? .3 : v.leg ? .8 : hard ? .65 : .32); n.zap = v.shock ? 6 : 0; if (v.leg) n.lame = true;
  n.hit = {t: 0, for: v.leg ? .8 : hard ? .65 : .4, leg: !!v.leg, head: !!v.head, lean: along * (hard ? .5 : .28), twist: across * .8 + (random() - .5) * .3}; n.sore = hard ? 1.6 : .9;
  if (hard && v.x !== undefined) { n.x += v.x * .001; n.vx = v.x * 1.6; n.vz = v.z * 1.6 }
  if (v.x !== undefined && n.state === 'fight') { const p = target(); n.mem = {x: p.x, z: p.z, y: feet(p), t: clock} }
  // This place is no good any more.
  if (n.act !== 'run') { n.act = 'plan'; n.wait = 0; n.post = null } n.bursts = 0;
  if (n.side === 'cop') { hub.story?.badge(); if (!n.hurt) { n.hurt = true; hub.police.crime('robo') } return }
  if (n.state === 'fight') cry(n, 'hit', '¡Me ha dado!');
  // The last one standing, badly hurt, gives up.
  if (n.hp < 17 && n.state === 'fight' && !n.brave && !lineup(n.squad || {men: []}).some(o => o !== n) && random() < .7) surrender(n)
}
function surrender(n, words = '¡Vale, vale! ¡Para ti!') { n.state = 'yield'; n.route = null; cry(n, 'yield', words); n.squad && tally(n.squad) }
function fell(n) {
  if (n.side === 'cop') hub.story?.badge();
  if (n.state !== 'flee' && !n.hushed) rouse(n);
  n.post = n.route = null;
  const m = guns.pop() || gunMesh(n.weapon); setGun(m, n.weapon); if (!m.parent) scene.add(m); m.visible = true;
  m.position.set(n.x + .5, n.y + .05, n.z + .2); m.rotation.set(0, random() * 6, PI / 2);
  if (n.mesh) { n.mesh.visible = false; guns.push(n.mesh); n.mesh = null }
  drops.push({m, n, x: n.x, z: n.z, weapon: n.weapon, cash: n.side === 'cop' || n.state === 'flee' ? 0 : 20 * Math.round(2 + random() * 6), t: 90});
  if (drops.length > 12) lift(0);
  if (n.side === 'cop') hub.police.crime('cop');
  if (n.squad) tally(n.squad)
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
// Where to fight from next, by the kind of man he is.
function plan(n, m) {
  const G = n.G, R = ROLES[n.role], q = n.squad; n.post = null; n.lost = false; n.bursts = 0;
  if (!G?.ready) return false;
  const danger = {x: m.x, z: m.z, y: m.y}, d = near(n, m), taken = (q?.men || []).filter(o => o !== n && o.post && standing(o)).map(o => o.post);
  let want = n.want ?? R.want, side = null, reach = 26, tight = 1.1;
  if (R.comes) { want = max(5.5, min(d - 6, 20)); tight = 1.7 }
  if (R.round && q) {
    // From the side the others are not on.
    const others = lineup(q).filter(o => o !== n && !ROLES[o.role].round); let a = 0, b = 0; for (const o of others) { a += sin(atan2(o.x - m.x, o.z - m.z)); b += cos(atan2(o.x - m.x, o.z - m.z)) }
    side = (others.length ? atan2(a, b) : atan2(n.x - m.x, n.z - m.z)) + (n.seed > 4.5 ? 1.25 : -1.25); reach = 38
  }
  if (n.role === 'far') reach = 34;
  const cars = carsNear((n.x + m.x) / 2, (n.z + m.z) / 2, d / 2 + 30);
  const c = G.cover(n, danger, {want, side, reach, taken, tight, least: n.role === 'far' ? 16 : 5,
    // The cells are coarse: the real line decides.
    check: (x, z) => open3(x, ground(x, z) + 1.45, z, m.x, m.y + 1.2, m.z, cars, null)});
  if (c) { n.post = c; if (R.round && random() < .5) cry(n, 'flank', '¡Voy por el lado!') }
  return !!c
}
const outs = q => q ? q.men.reduce((k, o) => k + (standing(o) && o.out ? 1 : 0), 0) : 0;
function mind(n, dt) {
  const w = WEAPONS[n.weapon], p = prey(n), d = near(n, p), cop = n.side === 'cop', law = hub.police, R = ROLES[n.role];
  n.wait -= dt; n.think -= dt; n.stun -= dt; n.v = 0; n.shy = max(0, (n.shy || 0) - dt); n.sore = max(0, (n.sore || 0) - dt); if (n.zap > 0) n.zap -= dt;
  const to = atan2(p.x - n.x, p.z - n.z);
  if (n.state === 'yield') { face(n, to, dt * 4); return pose(n, 'up', false, dt) }
  if (n.stun > 0) {
    n.out = false;
    // Knocked back a step, unless something is in the way.
    if (n.vx || n.vz) { const q = resolveMove(n.x + n.vx * dt, n.z + n.vz * dt, 0, false, true), k = Math.exp(-dt * 6); if (q && !insideBuilding(q.x, q.z, elevation(q.x, q.z) + 1)) { n.x = q.x; n.z = q.z } n.vx *= k; n.vz *= k; if (hypot(n.vx, n.vz) < .1) n.vx = n.vz = 0 }
    return pose(n, 'ready', n.low > .5, dt)
  }
  n.vx = n.vz = 0;
  if (n.state === 'leave') { n.out = false; n.gone = (n.gone || 0) + dt; if (n.unit && !n.unit.gone && near(n, n.unit) > 2.2) { go(n, n.unit.x, n.unit.z, 1.6, dt); face(n, n.th ?? n.h, dt * 6) } return pose(n, 'rest', false, dt) }
  // The ground both stand on, measured as soon as anybody is near.
  if (d < 95 && (!n.G || clock > n.Gt)) { n.Gt = clock + 1 + random(); const m = n.mem || p; n.G = terrain(n.x, n.z, m.x, m.z) || terrain(n.x, n.z) }
  if (n.state === 'flee') return run(n, dt);
  if (n.think <= 0) {
    n.think = .18 + random() * .14;
    const ahead = abs(wrap(to - n.h)) < (n.state === 'idle' ? 1.15 : 1.9) || d < 5;
    n.clear = d < sight(n, p) && ahead && sees(n, p, n.low > .6);
    if (n.clear && n.state === 'fight') tell(n, p)
  }
  if (n.state === 'idle') { if (n.beat) stroll(n, dt); else face(n, d < 16 && n.clear ? to : n.h + sin(clock * .4 + n.seed) * .3 * dt, dt * 3);
    // Those with something to guard notice little by little, less if one crouches.
    if (n.hot) { const r = n.hot * (p.crouch ? .55 : 1) * (dark() ? .85 : 1); n.wary = max(0, (n.wary || 0) + (n.clear && d < r ? .4 + 1.5 * (1 - d / r) : -.2) * dt) }
    if (n.clear && !n.calm && (law.threat < .3 && d < 34) || n.wary > .9) { tell(n, p); rouse(n); return pose(n, 'ready', false, dt) }
    if (n.clear && !n.calm && !n.hot && d < 13 && hub.walker) { n.state = 'warn'; n.wait = 5; if (saidT <= 0) shout(n, pick(['Aquí no hay nada que ver. Tira.', '¿Te has perdido? Pues date la vuelta.', 'Media vuelta. No lo repito.'])) }
    return pose(n, 'rest', false, dt)
  }
  if (n.state === 'warn') {
    face(n, to, dt * 5);
    if (d > 20) n.state = 'idle';
    else if (n.wait <= 0 || d < 3.5 || p.aiming && hub.weapon && n.wait < 4.2 || law.threat < .3) { tell(n, p); rouse(n) }
    return pose(n, n.wait < 3 ? 'aim' : 'ready', false, dt)
  }
  // An officer facing a single star wants an arrest, not a shootout.
  if (cop && law.stars < 3 && law.threat > (law.stars < 2 ? 6 : 14)) {
    n.out = false; n.post = null; n.act = 'plan';
    if (d > 1.6) go(n, p.x, p.z, d > 9 ? 4.6 : 3.2, dt); face(n, n.v > .5 && d > 7 ? n.th : to, dt * 7);
    return pose(n, n.clear && d > 2.6 && d < 14 ? 'aim' : 'run', false, dt)
  }
  if (!cop && !n.mission && d > 95) { n.state = 'idle'; n.post = n.mem = null; n.out = false; return pose(n, 'rest', false, dt) }
  fight(n, p, d, to, w, R, dt)
}
function fight(n, p, d, to, w, R, dt) {
  const m = n.mem ||= {x: p.x, z: p.z, y: feet(p), t: clock}, old = clock - m.t, q = n.squad, at = atan2(m.x - n.x, m.z - n.z);
  // Loading: the magazine out and in, with the head down.
  if (n.load > 0 && (n.load -= dt) <= 0) n.left = w.mag;
  const empty = n.left <= 0;
  if (empty && !(n.load > 0)) { n.load = (w.shells ? 2.4 : w.load) + .5; n.out = false; if (d < 40) reloadSnd(w.load); cry(n, 'reload', '¡Cargando!'); if (n.act === 'out') { n.act = n.post ? 'in' : 'plan'; n.wait = 0 } }
  const hand = n.load > 0 ? 'load' : 'ready';
  // Nobody has seen the player for a while: they go and look, two by two.
  if (old > 7 && !n.stay && n.act !== 'hunt') { n.act = 'hunt'; n.out = false; n.post = n.route = null; n.hunt = null; cry(n, 'seek', '¿Dónde se ha metido?') }
  switch (n.act) {
    case 'plan':
      n.out = false;
      if (n.wait > 0) { face(n, at, dt * 7); return pose(n, hand, n.shy > 0, dt) }
      n.wait = .4 + random() * .5;
      if (plan(n, m)) { n.act = 'run'; n.long = clock + 11; n.shyly = R.round }
      else if (d > R.want + 14 && !n.stay || R.comes && d > 8) { n.act = 'near'; n.long = clock + 2.5 }
      else { n.act = 'stand'; n.long = clock + 2 + random() * 2 }
      break;
    case 'run': {
      const c = n.post; if (!c || n.lost || clock > n.long) { n.act = 'plan'; n.wait = 0; break }
      if (go(n, c.x, c.z, 5.3, dt, n.shyly ? {x: m.x, z: m.z, y: m.y} : null)) { n.act = 'hide'; n.wait = .15 + random() * .9; n.lookT = clock + .5; break }
      // Met on the way, and too close to run past.
      if (n.clear && d < 7 && !empty) { n.act = 'stand'; n.long = clock + 1.6; n.post = null; break }
      face(n, n.v > .3 ? n.th : at, dt * 9); return pose(n, n.load > 0 && n.v < 1 ? 'load' : 'run', false, dt)
    }
    case 'near':
      if (clock > n.long || n.clear && d < R.want + 6) { n.act = 'plan'; n.wait = 0; break }
      go(n, m.x, m.z, 4.2, dt); face(n, n.th ?? at, dt * 8); return pose(n, 'run', false, dt);
    case 'hide': {
      const c = n.post; if (!c) { n.act = 'plan'; break }
      if (near(n, c) > .35) go(n, c.x, c.z, 2.6, dt);
      face(n, at, dt * 6);
      // Seen where he hides: they have come round him.
      if (clock > n.lookT) { n.lookT = clock + .45; if (old < 2 && sees(n, p, true) && d < 60) { n.act = 'plan'; n.wait = .1; break } }
      if (n.wait <= 0 && !(n.load > 0) && n.shy <= 0) {
        if (n.bursts >= R.stay && !n.stay && random() < .7) { n.act = 'plan'; n.wait = 0; break }
        if (outs(q) < (q?.max ?? 3)) { n.act = 'out'; n.out = true; n.shots = 0; n.long = clock + 2.2; n.aimT = .4 + random() * .4; break }
        n.wait = .3 + random() * .4;
        if (R.comes || R.round) { n.act = 'plan'; break }
      }
      return pose(n, hand, true, dt)
    }
    case 'out': {
      const c = n.post; if (!c || n.shy > .4 && n.shots) { n.act = 'in'; break }
      if (!c.low && hypot(n.x - c.px, n.z - c.pz) > .28) go(n, c.px, c.pz, 2.6, dt);
      face(n, n.clear ? to : at, dt * 8); pose(n, 'aim', false, dt);
      if (n.clear) { if ((n.aimT -= dt) <= 0) burst(n, p, d, w, dt) }
      else if (clock > n.long) { n.act = 'in'; n.bursts += 2 }
      if (n.done) { n.done = false; n.bursts++; n.act = 'in' }
      return
    }
    case 'in': {
      const c = n.post; n.out = false; if (!c) { n.act = 'plan'; n.wait = 0; break }
      face(n, at, dt * 7);
      if (c.low || go(n, c.x, c.z, 2.8, dt)) { n.act = 'hide'; n.lookT = clock + .3; n.wait = .5 + random() * .9; if (n.left < w.mag * .3) n.left = 0 }
      return pose(n, hand, c.low, dt)
    }
    // Nothing to hide behind: shoots on the move, sideways, or from one knee.
    case 'stand': {
      const turn = outs(q) < (q?.max ?? 3); if (!n.out && turn && !empty) { n.out = true; n.shots = 0; n.aimT = .45 + random() * .35 }
      face(n, n.clear ? to : at, dt * 8);
      if (n.role !== 'far' && d > 4) { const s = sin(clock * .7 + n.seed) > 0 ? 1 : -1; if (d < 40) move(n, cos(at) * s + (d > 24 ? sin(at) * .6 : d < 9 ? -sin(at) * .7 : 0), -sin(at) * s + (d > 24 ? cos(at) * .6 : d < 9 ? -cos(at) * .7 : 0), 1.3, dt) }
      pose(n, n.out && !empty ? 'aim' : hand, n.role === 'far' && !n.out || n.load > 0, dt);
      if (n.out && n.clear && !empty && (n.aimT -= dt) <= 0) burst(n, p, d, w, dt);
      if (n.done) { n.done = false; n.out = false; n.aimT = .8 + random() }
      if (clock > n.long) { n.out = false; n.act = 'plan'; n.wait = 0 }
      return
    }
    case 'hunt': {
      if (old < 1.5) { n.act = 'plan'; n.wait = .1; break }
      const h = n.hunt ||= {i: 0, to: [m.x + (n.seed - 4.5) * .7, m.z + (n.seed * 7 % 9 - 4.5) * .7], t: 0};
      if (h.t > 0) { h.t -= dt; n.h += sin(clock * 1.3 + n.seed) * dt * 1.2 }
      else if (go(n, h.to[0], h.to[1], h.i ? 2 : 2.8, dt) || n.lost) {
        n.lost = false; h.i++; h.t = .8 + random() * 1.4;
        if (h.i > 7 && !n.mission) { n.state = 'idle'; n.mem = null; n.act = 'plan'; break }
        // Men of a mission end by finding out.
        if (h.i > 3 && n.mission) { const s = q.mem || m, k = target(); h.to = [k.x + (random() - .5) * 26, k.z + (random() - .5) * 26] }
        else { const a = random() * 6.28, r = 5 + random() * 9; h.to = [m.x + sin(a) * r, m.z + cos(a) * r] }
        const c = n.G?.ready ? n.G.close(...h.to, 5) : -1; if (c >= 0) h.to = n.G.at(c)
      } else face(n, n.th ?? n.h, dt * 6);
      return pose(n, 'ready', false, dt)
    }
  }
  pose(n, hand, n.act === 'hide' || n.act === 'plan' && n.low > .5, dt)
}
// A burst, once the gun is up and on the target.
function burst(n, p, d, w, dt) {
  // Too far for what he carries: no use standing there.
  if (d > min(85, w.range)) { n.done = true; n.bursts = 9; return }
  if (n.up < .9 || n.low > .3 || n.left <= 0 || abs(wrap(atan2(p.x - n.x, p.z - n.z) - n.h)) > .22 || hub.police.hp <= 0) return;
  if ((n.cool = (n.cool || 0) - dt) > 0) return;
  n.burst ||= w.auto ? 3 + Math.floor(random() * 3) : w.burst ? 3 : w.pellets > 1 ? 1 : 2 + Math.floor(random() * 2);
  // Something or somebody in the line: he holds his fire.
  if (!fire(n, p, d)) { n.burst = 0; n.done = true; return }
  n.cool = w.auto ? w.cool * 1.35 : w.burst ? .075 : w.pellets > 1 ? .75 : .34 + random() * .14;
  if (--n.burst <= 0) { n.cool = .45 + random() * .4; if ((n.volley = (n.volley ?? 1) - 1) < 0 || n.shy > 0) { n.volley = null; n.done = true } }
}
// Away, out of sight, and gone.
function run(n, dt) {
  const p = target(), d = near(n, p); n.out = false;
  if (!n.exit || n.lost) { n.lost = false; const G = n.G; n.exit = G?.ready && G.hidden({x: p.x, y: feet(p), z: p.z}, n.x, n.z, 14, 46, atan2(n.x - p.x, n.z - p.z)) || {x: n.x + (n.x - p.x) / d * 40, z: n.z + (n.z - p.z) / d * 40}; n.fled = n.fled || clock }
  if (go(n, n.exit.x, n.exit.z, 5.6, dt)) n.exit = null;
  if (clock - n.fled > 5 && (d > 48 || clock > (n.gazeT || 0) && (n.gazeT = clock + .5) && d > 22 && !sees(n, p, false)) || clock - n.fled > 24 && d > 30) { drop(n); return }
  face(n, n.th ?? n.h, dt * 9); pose(n, 'run', false, dt)
}
// A round on foot between a few points, for whoever has nothing to do yet.
function stroll(n, dt) {
  const b = n.beat; b.i ??= 0; b.t ??= 0;
  if (b.t > 0) { b.t -= dt; n.h += sin(clock * .8 + n.seed) * dt * .5; return }
  if (go(n, ...b.pts[b.i], 1.25, dt) || n.lost) { n.lost = false; b.i = (b.i + 1) % b.pts.length; b.t = b.stop ?? 2.5 }
  face(n, n.th ?? n.h, dt * 4)
}

// ---- limbs, stride and the gun in the hands ----
// Right arm, left arm: forward, outward, elbow, swing; then the lean.
const HANDS = {
  short: {rest: [[.04, .10, .16, .4], [.04, .10, .16, .7], 0], run: [[.30, .06, 1.30, .8], [.10, .10, 1.25, 1], .24], ready: [[.72, -.16, .80, 0], [.80, -.36, .72, 0], .05], aim: [[1.5, -.20, .05, 0], [1.46, -.36, .10, 0], .04], load: [[.95, -.10, .85, 0], [.70, -.30, 1.15, 0], .06], up: [[2.7, .25, .5, 0], [2.7, .25, .5, 0], 0]},
  long: {rest: [[.35, .05, 1.0, 0], [.75, -.30, .85, 0], 0], run: [[.42, .10, 1.25, .25], [.95, -.28, .95, .2], .26], ready: [[.62, .10, 1.05, 0], [1.10, -.28, .45, 0], .06], aim: [[.95, .10, .85, 0], [1.38, -.30, .22, 0], .05], load: [[.55, .12, 1.10, 0], [.80, -.26, .95, 0], .08], up: [[2.7, .25, .5, 0], [2.7, .25, .5, 0], 0]}
};
const RAISED = {rest: 0, run: .12, ready: .5, load: .42, aim: 1, up: 0};
const hand = [0, 0, 0];
// Where the right hand is, by the same turns as the shader of the crowd.
function grip(n) {
  const A = n.armR, c = cos(2 * PI * n.phase) * min(1, n.v * 2), amp = min(1, n.v / 3.2), sw = -c * (.34 + .38 * amp * amp * (3 - 2 * amp)) * A[3];
  const k = A[2] + max(0, sw) * .35, reach = .80 - ELBOW;
  let x = 0, y = reach * cos(k) + ELBOW - SHOULDER, z = reach * sin(k), t;
  t = x * cos(A[1]) - y * sin(A[1]); y = x * sin(A[1]) + y * cos(A[1]); x = t;
  const f = A[0] + sw; t = y * cos(f) - z * sin(f); z = y * sin(f) + z * cos(f); y = t;
  x += SHX; y += SHOULDER - WAIST;
  const w = n.head[3] - c * (.13 + .13 * amp); t = x * cos(w) + z * sin(w); z = z * cos(w) - x * sin(w); x = t;
  const l = n.head[2]; t = y * cos(l) - z * sin(l); z = y * sin(l) + z * cos(l); y = t + WAIST - n.gait[2];
  hand[0] = x * n.wide * n.tall; hand[1] = y * n.tall; hand[2] = z * n.wide * n.tall
}
function pose(n, how, low, dt) {
  const long = WEAPONS[n.weapon].pose !== 'pistol' && WEAPONS[n.weapon].pose !== 'smg', set = HANDS[long ? 'long' : 'short'], A = set[how], k = min(1, dt * (how === 'aim' ? 11 : 9)), gives = how === 'up';
  const aim = how === 'aim';
  n.up += (RAISED[how] - n.up) * min(1, dt * 9); if (aim && n.up > .97) n.up = 1;
  n.low += ((low ? 1 : 0) - n.low) * min(1, dt * 7); n.lean += (A[2] - n.lean) * min(1, dt * 7);
  for (let i = 0; i < 4; i++) { n.armR[i] += (A[0][i] - n.armR[i]) * k; n.armL[i] += (A[1][i] - n.armL[i]) * k }
  // Magazine out, a new one from the belt, and in.
  if (how === 'load') { const s = sin(clock * 5.2 + n.seed); n.armL[0] += (.35 * s) * k; n.armL[2] += .45 * s * k }
  // The crowd stops walking gradually; so do their feet.
  n.vh += (n.v - n.vh) * min(1, dt * 12); if (n.vh < .05) n.vh = 0;
  n.phase = (n.phase + n.v * dt / cycleLength(max(.6, n.v))) % 1;
  n.shove = max(0, (n.shove || 0) - dt); n.kick = max(0, (n.kick || 0) - dt * 9);
  n.gait[0] = n.phase; n.gait[1] = n.vh / n.tall; n.gait[2] = .55 * n.low; n.gait[3] = n.look.face;
  n.head[0] = how === 'ready' && n.act === 'hunt' ? .5 * sin(clock * 1.1 + n.seed) : 0;
  n.head[2] = -.06 * n.low - n.lean + n.shove * .3; n.head[3] = 0; n.head[1] = 0; n.y = ground(n.x, n.z);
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
  // In the hand; aimed, in line with the eye.
  grip(n);
  const p = prey(n), pitch = atan2(feet(p) + 1.1 - n.y - 1.4, max(1, near(n, p))), u = n.up, s = u * u * (3 - 2 * u), a = n.h + PI, F = long ? .28 : .52, S = long ? .11 : .08;
  const x = hand[0] + (S - hand[0]) * s, y = hand[1] + .02 + ((1.35 + .03 * !long) * n.tall - .55 * n.low - hand[1]) * s, z = hand[2] + (-F + .04 * n.kick - hand[2]) * s;
  n.mesh.position.set(n.x + x * cos(a) + z * sin(a), n.y + y, n.z + z * cos(a) - x * sin(a));
  n.mesh.rotation.set((long ? -.42 : -1.0) * (1 - s) + (pitch + .1 * n.kick) * s, a + (long ? .55 : 0) * (1 - s), 0, 'YXZ')
}
// Down: the knees go first, then the arms.
function crumple(n) {
  const f = n.fall, k = sin(PI * min(1, f));
  n.gait[1] = 0; n.gait[2] = .5 * k; n.head[2] = -.35 * k * (n.prone || 1); n.head[3] = .3 * sin(n.seed) * f; n.head[1] = .25 * f;
  const r = [.25 + 1.3 * k + .5 * f * (n.seed % 1), .25 + .7 * f, .5, 0], l = [.1 + .9 * k, .35 + .6 * f * (n.seed * 3 % 1), .7, 0];
  for (let i = 0; i < 4; i++) { n.armR[i] += (r[i] - n.armR[i]) * .25; n.armL[i] += (l[i] - n.armL[i]) * .25 }
}

// ---- torches ----
const beams = [];
let glow = null;
function halo() {
  if (glow) return glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.12, '#ffffffc0'); r.addColorStop(.4, '#ffffff30'); r.addColorStop(1, '#ffffff00');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return glow = new THREE.CanvasTexture(c)
}
function torches() {
  let i = 0;
  for (const n of fighters) {
    if (!n.torch || n.st === 1 || n.state === 'yield') continue;
    let b = beams[i++];
    if (!b) {
      b = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 20, 1, true).translate(0, -.5, 0).rotateX(-PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
        vertexShader: 'varying float k;varying vec3 n,v;void main(){k=position.z;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float k;varying vec3 n,v;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(1.,.93,.75,.42*pow(1.-clamp(k,0.,1.),1.8)*e*e);}'}));
      b.frustumCulled = false; b.renderOrder = 5; scene.add(b);
      b.spot = new THREE.Mesh(new THREE.CircleGeometry(1, 22).rotateX(-PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3,
        vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(1.,.93,.75,.34*pow(max(0.,1.-length(p)),1.2));}'}));
      b.spot.frustumCulled = false; b.spot.renderOrder = 4; scene.add(b.spot);
      // What dazzles when it points at you.
      b.glare = new THREE.Sprite(new THREE.SpriteMaterial({map: halo(), color: 0xfff0c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); b.glare.renderOrder = 6; scene.add(b.glare); beams.push(b)
    }
    const y = n.y + 1.3 - .5 * n.low, r = 15; b.visible = b.spot.visible = b.glare.visible = true;
    b.position.set(n.x + sin(n.h) * .3, y, n.z + cos(n.h) * .3); b.rotation.set(.07, n.h, 0, 'YXZ'); b.scale.set(r * BEAM, r * BEAM, r);
    const X = n.x + sin(n.h) * 11, Z = n.z + cos(n.h) * 11; b.spot.position.set(X, max(0, elevation(X, Z)) + .08, Z); b.spot.rotation.y = n.h + PI; b.spot.scale.set(3.2, 1, 6.5);
    const c = hub.camera, u = c.position.x - n.x, w = c.position.z - n.z, d = hypot(u, w) || 1, f = max(0, (u * sin(n.h) + w * cos(n.h)) / d);
    b.glare.position.set(n.x + sin(n.h) * .5, y, n.z + cos(n.h) * .5); b.glare.scale.setScalar(.35 + 1.9 * f ** 6); b.glare.material.opacity = .25 + .75 * f ** 4
  }
  for (; i < beams.length; i++) beams[i].visible = beams[i].spot.visible = beams[i].glare.visible = false
}

// Returns true while anybody armed is about.
function tick(dt) {
  if (hub.action?.interior.position) { for (const n of fighters) if (n.mesh) n.mesh.visible = false; if (said) said.hidden = true; return false }
  clock += dt;
  const p = target();
  trail.unshift({x: p.x, z: p.z, t: clock}); if (trail.length > 40) trail.length = 40;
  words(dt); collect(dt); if (fighters.length || hub.story?.armed) survey(dt);
  if (live && (near(p, live) > 210 || live.taken && near(p, live) > 90 || hub.story?.active)) { live.taken = false; leave(live) }
  if (!live && !hub.story?.active && !hub.flight) for (const s of SPOTS) if (clock > s.rest && near(p, s) < 150) { post(s); break }
  if (police.men.length) for (const u of new Set(fighters.map(n => n.unit).filter(Boolean))) {
    const crew = fighters.filter(n => n.unit === u && n.st !== 1);
    if (u.gone || u.dying) continue;
    if (!crew.length) { if (u.out) { u.out = 0; u.idle = true } continue }
    // The player drives off: back to the car and after them.
    if (u.out && hub.police.stars && (!hub.walker || near(p, u) > 55) && (near(p, u) > 26)) aboard(u)
  }
  for (const n of [...fighters]) {
    const d = near(n, p);
    if (n.st === 1) { if (n.out) n.out = false; if (n.t > (n.mission ? 45 : 25) || d > 170) drop(n); else crumple(n); continue }
    if (n.side === 'cop' && (n.gone > 9 || d > 130)) { drop(n); continue }
    mind(n, dt)
  }
  torches();
  return !!(fighters.length || drops.length || saidT > 0)
}
// Men for a mission: {x, z, a, arm, role, hp, kind, ...}. See play/battle.js.
function enlist(q, o) {
  const i = max(1, WEAPONS.findIndex(w => w.id === (o.arm || 'pistol'))), spot = freeSpot(o.x, o.z, 0, true) || o, n = recruit(o.kind || pick(['jacket', 'jacket', 'jacket', 'flatcap']), 'narco', spot.x, spot.z, PI - (o.a ?? 0), i, o.hp ?? 42);
  if (o.role) n.role = o.role;
  Object.assign(n, {mission: true, voice: o.voice || (n.seed > 4.5 ? 'Matón' : 'Recadero'), want: o.want, torch: !!o.torch, brave: !!o.brave, stay: !!o.stay, hot: o.hot, calm: !!o.calm, deaf: !!o.deaf, beat: o.beat && {pts: o.beat, stop: o.stop}, name: o.name});
  if (o.who) wears(n, o.who);
  if (o.look) Object.assign(n.look, o.look);
  join(q, n); q.count++;
  if (!o.idle) { const p = target(); n.state = 'fight'; n.mem = {x: p.x, z: p.z, y: feet(p), t: clock} }
  return n
}
// mercy: how much wider they shoot once somebody has died twice in one place.
hub.gunmen = {mercy: 1, shout, cry, dismiss, officer, crewOf, fell, wound, hear, whizz, squad, enlist, disband, drop, rouse, surrender, standing, lineup, round, wards, squads, spots: SPOTS, get clock() { return clock }, get men() { return fighters }, get cops() { return fighters.filter(n => n.side === 'cop') },
  nearest: p => fighters.reduce((m, n) => n.side === 'cop' && n.st !== 1 && n.state !== 'leave' ? min(m, near(n, p)) : m, Infinity)};
export { tick, prompt };
