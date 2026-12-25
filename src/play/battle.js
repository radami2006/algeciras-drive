import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { elevation } from '../core/terrain.js';
import { floorAt, localObstacle, overWater } from '../core/roam.js';
import { nearest } from '../core/network.js';
import { streetKinds } from '../scene/streetcars.js';
import { loosen, trafficCars } from '../scene/traffic.js';
import { scene } from '../scene/world.js';
import { sendOff, painted } from './staging.js';
import { route } from './police.js';
import { ground, forget } from './tactics.js';

// The gunfights of the missions, from data (the format is in story/missions.js):
// waves of men who come from somewhere, the cars they come in, how long to
// hold out, and the things left about to hide behind. play/gunmen.js moves them.
const {hypot, sin, cos, atan2, PI, abs, min, max} = Math;
const me = () => hub.walker || hub, eye = () => { const p = me(); return {x: p.x, z: p.z, y: p.y ?? elevation(p.x, p.z)} };
const far = (a, b) => hypot(a.x - b.x, a.z - b.z);

class Battle {
  // o: {waves, gap, seconds, max, keep, near}; say speaks lines of the story.
  constructor(o, say) {
    this.o = o; this.say = say; this.i = 0; this.t = 0; this.rest = o.wait ?? 0; this.squads = []; this.cars = []; this.begun = !o.near; this.over = false;
  }
  get men() { return this.squads.flatMap(q => q.men).filter(hub.gunmen.standing) }
  get alarmed() { return this.men.some(n => n.state !== 'idle') }
  get left() { return this.o.seconds ? max(0, this.o.seconds - this.t) : null }
  launch(w) {
    const g = hub.gunmen, q = g.squad('narco', {max: w.max ?? this.o.max ?? 3, wide: this.o.wide ?? 1, keep: this.o.keep});
    this.squads.push(q); if (w.say) this.say(w.say);
    if (w.car) return this.arrive(w, q);
    for (const f of w.foes) { const at = f.idle || f.here ? {x: f.x, z: f.z} : this.entry(f); g.enlist(q, {...f, ...at}) }
  }
  // Where a man comes from: his place if it is out of sight, or one that is.
  entry(f) {
    const p = eye(), x = f.x, z = f.z, G = ground(p.x, p.z, x, z) || ground(p.x, p.z), d = hypot(x - p.x, z - p.z);
    if (!G?.ready) return {x, z};
    const c = G.cell(x, z);
    if (d > 26 && (c < 0 || !G.clear(p.x, p.y + 1.6, p.z, x, G.y[c] + 1.4, z))) return {x, z};
    const at = G.hidden(p, p.x, p.z, 34, 50, atan2(x - p.x, z - p.z));
    return at && (!at.seen || d < 26) ? at : {x, z}
  }
  // A car pulls up and they get out of it.
  arrive(w, q) {
    const v = w.car, kind = streetKinds.findIndex(k => k.name === v.kind), [a, b] = [v.path[0], v.path.at(-1)].map(([x, z]) => ({x, z}));
    const road = v.path.length > 2 ? v.path.map(([x, z]) => ({x, z})) : [a, ...(route(a, b, 60000, true) || []), b].filter((p, i, l) => !i || far(p, l[i - 1]) > 1);
    const c = loosen(kind, v.paint ?? 0x15181c, a.x, a.z, atan2(road[1].x - a.x, -(road[1].z - a.z))); c.foe = true; this.cars.push(c);
    let out = false;
    const leave = () => {
      if (out) return; out = true;
      w.foes.forEach((f, i) => { const s = i % 2 ? 1 : -1, k = i > 1 ? 1.4 : 0; hub.gunmen.enlist(q, {...f, x: c.x + cos(c.a) * 1.8 * s - sin(c.a) * k, z: c.z + sin(c.a) * 1.8 * s + cos(c.a) * k}) })
    };
    q.coming = true; const done = () => { leave(); q.coming = false };
    sendOff(c, road, v.v ?? 15, done); this.late = {t: 16, done}
  }
  step(dt) {
    if (this.over) return 'won';
    if (!this.begun) { const [x, z, r] = this.o.near; if (hypot(me().x - x, me().z - z) > r) return; this.begun = true }
    this.t += dt;
    if (this.late && (this.late.t -= dt) <= 0) { this.late.done(); this.late = null }
    // The ground has to be known to find where they come from out of sight.
    if (!this.known) { const p = me(); if (ground(p.x, p.z)?.ready || (this.look = (this.look || 0) + dt) > 2.5) this.known = true; else { this.t -= dt; return } }
    const W = this.o.waves, busy = this.squads.some(q => q.coming || q.men.some(hub.gunmen.standing));
    // The next wave: at its time, or a breath after the last man of this one.
    if (this.i < W.length) {
      const w = W[this.i];
      if (w.at !== undefined ? this.t >= w.at || !busy && this.t > w.at * .7 : !busy && (this.rest -= dt) <= 0) { this.i++; this.rest = this.o.gap ?? 12; this.launch(w) }
    } else if (!this.o.seconds && !busy) return this.end();
    if (this.o.seconds && this.t >= this.o.seconds) return this.end()
  }
  end() { this.over = true; this.rout(); return 'won' }
  // Whoever is left goes.
  rout() { for (const q of this.squads) { q.broken = true; for (const n of q.men) if (hub.gunmen.standing(n)) { n.state = 'flee'; n.post = n.route = null } } }
  // Two of those who have not noticed anything go and see what the noise is.
  lure(x, z) {
    for (const n of this.men.filter(n => n.state === 'idle').sort((a, b) => far(a, {x, z}) - far(b, {x, z})).slice(0, 2)) {
      const was = n.beat, home = [n.x, n.z]; n.beat = {pts: [[x + (n.seed - 4.5) * .4, z + 2], home], stop: 9, i: 0, t: 0};
      setTimeout(() => { if (n.state === 'idle') n.beat = was || {pts: [n.beat.pts[1]], stop: 999, i: 0, t: 0} }, 26000)
    }
  }
  stop() { for (const q of this.squads) { for (const n of [...q.men]) if (n.live) hub.gunmen.drop(n); hub.gunmen.disband(q) } for (const c of this.cars) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) } this.squads = []; this.cars = [] }
  // Over, but nothing vanishes in front of the player.
  close() { this.rout(); for (const c of this.cars) if (trafficCars.includes(c)) c.knocked = 1e9 }
}

// ---- cars that come after the player ----
// They take the way the player has taken, crumb by crumb, and go straight for
// them once in sight. Whoever sits beside the driver leans out and shoots.
const crumbs = [];
function drop() {
  const p = me(), last = crumbs.at(-1);
  if (hub.craft || last && hypot(last.x - p.x, last.z - p.z) < 6) return;
  if (last && hypot(last.x - p.x, last.z - p.z) > 60) crumbs.length = 0;
  crumbs.push({x: p.x, z: p.z, deck: hub.walker ? hub.walker.track ?? null : hub.carPassage ?? null}); if (crumbs.length > 90) crumbs.shift()
}
const wrap = a => atan2(sin(a), cos(a));
const TONES = {shirt: [0x22252b, 0x3a3d42, 0x2b3036]};
function rider(seat) { const c = h => new THREE.Color(h); return {seat, skin: c([0xd9a07c, 0xc98e68, 0xa9704c][Math.random() * 3 | 0]), hair: c([0x1b1512, 0x2c1d15][Math.random() * 2 | 0]), shirt: c(TONES.shirt[Math.random() * 3 | 0]), long: false, size: 1, turn: 0} }
class Hunt {
  // o: {cars: [{kind, paint, arm, from}], say, off: {x, z, r, say}, lose}
  constructor(o, say) { this.o = o; this.say = say; this.t = 0; this.out = []; this.i = 0; this.squad = null; this.gone = false; this.wait = o.wait ?? 0; crumbs.length = min(crumbs.length, 60) }
  get cars() { return this.out.filter(c => !c.quit) }
  get count() { return this.cars.length + (this.squad ? hub.gunmen.lineup(this.squad).length : 0) + (this.i < this.o.cars.length ? 1 : 0) }
  near(r) { const p = me(); return this.cars.some(c => far(c, p) < r) || !!this.squad && hub.gunmen.lineup(this.squad).some(n => far(n, p) < r) }
  put(v) {
    const p = me(); let at = v.from && {x: v.from[0], z: v.from[1]};
    if (at && far(at, p) < 24 || !at) {
      // On the player's own trail, some way back.
      let d = 0; at = null;
      for (let i = crumbs.length - 1; i > 0; i--) { d += far(crumbs[i], crumbs[i - 1]); if (d > 62 + this.i * 16) { at = crumbs[i - 1]; break } }
      if (!at) for (let i = 0; i < 24 && !at; i++) { const a = (hub.walker ? hub.walker.yaw : hub.angle) + PI + (Math.random() - .5) * i * .25, r = 65 + i * 3, n = nearest(p.x + sin(a) * r, p.z - cos(a) * r, true); if (n && n.dist < 30 && far(n, p) > 45 && !n.s.route?.structure) at = {x: n.x, z: n.z} }
      if (!at) return false
    }
    const kind = streetKinds.findIndex(k => k.name === v.kind), c = loosen(kind, v.paint ?? 0x15181c, at.x, at.z, atan2(p.x - at.x, -(p.z - at.z)), at.deck || null);
    Object.assign(c, {loose: false, knocked: 0, foe: true, crew: v.arm === null ? [rider(0)] : [rider(0), rider(1)], arm: v.arm === undefined ? 'pistol' : v.arm, hp: v.hp ?? 90, aimT: 2 + Math.random() * 2, way: null, wayT: 0, k: 0, jam: 0});
    c.guide = (c, dt) => this.drive(c, dt); this.out.push(c); return true
  }
  drive(c, dt) {
    const p = me(), d = far(c, p), on = !!hub.walker, T = streetKinds[c.kind];
    // Follow the trail from the crumb closest by, or the streets to it.
    let to = null;
    const seen = d < 46 && this.line(c, p);
    if (seen) { to = {x: p.x, z: p.z}; c.way = null; c.k = 0 }
    else {
      let best = -1, bd = 34; for (let i = 0; i < crumbs.length; i++) { const e = far(crumbs[i], c); if (e < bd) { bd = e; best = i } }
      if (best >= 0) { let i = min(crumbs.length - 1, best + 1); while (i < crumbs.length - 1 && far(crumbs[i], c) < 8) i++; to = crumbs[i]; c.deck = crumbs[best].deck; c.way = null }
      else { if (!c.way?.length || (c.wayT -= dt) <= 0) { c.way = route(c, p, 9000) || [{x: p.x, z: p.z}]; c.wayT = 2.5 } while (c.way.length > 1 && far(c, c.way[0]) < 7) c.way.shift(); to = c.way[0] }
    }
    const turn = wrap(atan2(to.x - c.x, -(to.z - c.z)) - c.a), lead = on ? 0 : max(0, hub.speed);
    let v = on ? min(15, max(0, (d - 17) * 1.2)) : min(T.drive?.top ? min(44, T.drive.top) : 40, max(lead + (d - (this.o.gap ?? 13)) * .4, d > 30 ? 13 : 0));
    if (this.o.tail) v = min(v, max(0, lead + (d - 26) * .5));
    // Against a wall or a kerb: back out turning, and on.
    if (c.jam > .9 && !(c.back > 0) && c.jam - (c.tried || 0) > .9) { c.back = 1; c.tried = c.jam }
    if (c.jam <= 0) c.tried = 0;
    const back = (c.back = max(0, (c.back || 0) - dt)) > 0;
    if (abs(turn) > .35) v *= max(.35, 1.2 - abs(turn) * .75); if (c.flat) v *= .6;
    // Not into the back of whoever is in the way.
    for (const o of trafficCars) if (o !== c && !o.dead) { const dx = o.x - c.x, dz = o.z - c.z, along = dx * sin(c.a) - dz * cos(c.a), side = dx * cos(c.a) + dz * sin(c.a); if (along > 0 && along < 11 && abs(side) < 2.1) { c.a -= Math.sign(side || 1) * .9 * dt; v = min(v, max(5, abs(o.v || 0) + along * .6)) } }
    if (back) v = -6;
    const was = c.v; c.v += max(-13 * dt, min(6.5 * dt, v - c.v));
    const bend = max(-1, min(1, turn * 2.4)) * min(1.9, .35 + abs(c.v) * .16) * dt; if (abs(c.v) > .4) c.a += abs(turn) < abs(bend) ? turn : bend;
    const X = c.x + sin(c.a) * c.v * dt, Z = c.z - cos(c.a) * c.v * dt, q = hub.resolveMove(X, Z, c.a, false, false, c.deck, c.y);
    if (q && hypot(q.x - X, q.z - Z) < .9) { c.x = q.x; c.z = q.z; if (q.contact) c.v *= 1 - dt * 1.5 } else c.v *= -.25;
    const r = T.shape.r; c.drive.x -= c.v * dt / r; c.drive.y += (max(-.5, min(.5, -turn)) - c.drive.y) * min(1, dt * 6); c.drive.z = c.v < was - .03 ? 1 : 0;
    // On foot beside them: they get out.
    if (on && seen && d < 26 && abs(c.v) < 2.5 && c.arm) return this.alight(c);
    if (c.arm && seen && !c.crew?.find(w => w.seat === 1)?.dead && (c.aimT -= dt) <= 0) {
      const W = WEAPONS.find(w => w.id === c.arm); c.shots = (c.shots || 0) + 1;
      const from = {x: c.x + cos(c.a) * .95, y: c.matrix.elements[13] + 1.12, z: c.z + sin(c.a) * .95};
      hub.gunmen.round(from, {x: p.x, y: (p.y ?? hub.car.position.y) + .85, z: p.z}, .036 * hub.gunmen.mercy * (c.shots % 4 < 2 ? 1.6 : 1), W, {side: 'narco', x: c.x, z: c.z}, {skip: c, force: .8});
      c.aimT = c.shots % 4 ? W.auto ? .13 : .42 : 1.5 + Math.random() * 1.3
    }
  }
  // How long it has been getting nowhere, by the ground it covers. Stuck or
  // left behind: back on the trail where nobody is looking.
  keep(c, d, p, dt) {
    const pace = hypot(c.x - (c.wasX ?? c.x), c.z - (c.wasZ ?? c.z)) / max(dt, .001); c.wasX = c.x; c.wasZ = c.z;
    c.jam = pace < 1.2 && d > 22 ? c.jam + dt : max(0, c.jam - dt * 2);
    if (this.o.slack || !(c.jam > 3.4 || d > 125) || d < 62 || crumbs.length < 13 || this.seen(c)) return;
    const i = crumbs.findLastIndex(o => far(o, p) > 62), o = crumbs[i], n = crumbs[i + 1] || p; if (!o || far(o, p) > d) return;
    if (trafficCars.some(q => q !== c && far(q, o) < 6)) return;
    c.x = c.wasX = o.x; c.z = c.wasZ = o.z; c.deck = o.deck; c.a = atan2(n.x - o.x, -(n.z - o.z)); c.v = hub.walker ? 6 : max(6, hub.speed * .8);
    c.jam = c.back = c.knocked = c.spin = c.roll = c.pitch = c.vx = c.vz = c.y = c.vy = 0; c.way = null
  }
  line(c, p) { return hub.police.clearLine(c, p) }
  seen(c) { const f = hub.camera.getWorldDirection(new THREE.Vector3()), q = hub.camera.position; return (c.x - q.x) * f.x + (c.z - q.z) * f.z > 0 && this.line(c, me()) }
  alight(c) {
    this.squad ??= hub.gunmen.squad('narco', {max: 2}); this.squad.broken = false;
    for (const w of c.crew || []) if (!w.dead) { const s = w.seat % 2 ? 1.8 : -1.8; hub.gunmen.enlist(this.squad, {x: c.x + cos(c.a) * s, z: c.z + sin(c.a) * s, arm: w.seat ? c.arm : 'pistol'}) }
    this.quit(c); c.crew = null; c.loose = true; c.knocked = 1e9; c.vx = c.vz = 0
  }
  quit(c) { c.quit = true; c.guide = null; c.foe = true }
  step(dt) {
    this.t += dt; drop();
    if (this.gone) return;
    if ((this.wait -= dt) <= 0 && this.i < this.o.cars.length && crumbs.length) { if (this.put(this.o.cars[this.i])) { if (!this.i && this.o.say) this.say(this.o.say); this.i++; this.wait = 1.2 } else this.wait = .6 }
    const p = me();
    for (const c of this.cars) {
      if (!trafficCars.includes(c) || c.dead || c.loose || !c.crew || c.crew.find(w => !w.seat)?.dead) { this.quit(c); continue }
      const d = far(c, p); c.away = d > (this.o.lose ?? 190) || this.o.slack && d > 95 && !this.line(c, p) ? (c.away || 0) + dt : 0;
      this.keep(c, d, p, dt);
      if (c.away > 4) { this.quit(c); const i = trafficCars.indexOf(c); if (d > 120 && i >= 0) trafficCars.splice(i, 1) }
    }
    const o = this.o.off; if (o && (o.seconds ? this.t > o.seconds : hypot(p.x - o.x, p.z - o.z) < o.r)) this.leave(o.say)
  }
  // They turn back.
  leave(say) {
    if (this.gone) return; this.gone = true; if (say && this.out.length) this.say(say);
    for (const c of this.cars) { this.quit(c); c.path = null; c.knocked = 0; c.loose = false; c.v = 0 }
    if (this.squad) { this.squad.broken = true; for (const n of hub.gunmen.lineup(this.squad)) n.state = 'flee' }
  }
  stop() { for (const c of this.out) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) } if (this.squad) { for (const n of [...this.squad.men]) hub.gunmen.drop(n); hub.gunmen.disband(this.squad) } this.out = []; this.gone = true }
}

// ---- things to hide behind ----
const paint = {}, tone = c => paint[c] ??= painted(c);
const SHAPES = {
  // Hull of a boat ashore, a stack of pallets, concrete blocks, drums, a low wall.
  boat: {w: 1.9, l: 5.2, h: 1.15, build(g) {
    const s = new THREE.Shape(); s.moveTo(-.55, 0); s.lineTo(.55, 0); s.lineTo(.95, .9); s.lineTo(-.95, .9);
    const hull = new THREE.ExtrudeGeometry(s, {depth: 3.8, bevelEnabled: false}).translate(0, .18, -1.4);
    const bow = new THREE.ConeGeometry(.98, 1.5, 4).rotateY(PI / 4).rotateX(-PI / 2).scale(.98, .46, 1).translate(0, .66, -2.1);
    g.add(new THREE.Mesh(hull, tone(0x2f6f8f)), new THREE.Mesh(bow, tone(0x2f6f8f)), new THREE.Mesh(new THREE.BoxGeometry(2.0, .1, 3.9).translate(0, 1.1, .5), tone(0xe9e2cf)), new THREE.Mesh(new THREE.BoxGeometry(1.5, .1, .3).translate(0, 1.18, .9), tone(0x8a6a42)));
    for (const z of [-.9, 1.6]) g.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, .2, .18).translate(0, .1, z), tone(0x6d5a3c)))
  }},
  pallets: {w: 1.25, l: 1.25, h: 1.25, build(g) { for (let i = 0; i < 8; i++) for (const x of [-.45, 0, .45]) g.add(new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 1.2 : .3, .09, i % 2 ? .3 : 1.2).translate(i % 2 ? 0 : x, .08 + i * .155, i % 2 ? x : 0), tone(i % 3 ? 0x9a7a4c : 0x84663c))) }},
  block: {w: .7, l: 2.4, h: 1, build(g) { g.add(new THREE.Mesh(new THREE.BoxGeometry(.7, .4, 2.4).translate(0, .2, 0), tone(0x9b9a94)), new THREE.Mesh(new THREE.BoxGeometry(.34, .7, 2.4).translate(0, .66, 0), tone(0xaaa9a2))) }},
  drums: {w: 1.3, l: 1.3, h: 1.1, build(g) { [[-.32, -.32, 0x2f5f7f], [.34, -.28, 0x7a3a2a], [-.28, .36, 0x3a5a3a], [.34, .36, 0x2f5f7f]].forEach(([x, z, c]) => g.add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 1.05, 14).translate(x, .53, z), tone(c)))) }},
  wall: {w: .4, l: 5, h: 1.05, build(g) { g.add(new THREE.Mesh(new THREE.BoxGeometry(.36, 1, 5).translate(0, .5, 0), tone(0xd9d2c0)), new THREE.Mesh(new THREE.BoxGeometry(.46, .1, 5.1).translate(0, 1.03, 0), tone(0xb5694a))) }}
};
class Gear {
  constructor() { this.made = [] }
  // list: [[kind, x, z, a], ...]
  set(list) {
    if (list === this.list) return; this.clear(); this.list = list;
    for (const [kind, x, z, a = 0] of list || []) {
      const S = SHAPES[kind], g = new THREE.Group(); S.build(g); if (overWater(x, z)) continue;
      g.position.set(x, floorAt(x, z, elevation(x, z)), z); g.rotation.y = -a; g.updateMatrixWorld(true); scene.add(g);
      const p = []; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + .5 * (u * S.w * cos(a) - v * S.l * sin(a)), z + .5 * (u * S.w * sin(a) + v * S.l * cos(a)));
      const solid = localObstacle(p, 'wall'); solid.height = S.h; solid.hard = true; this.made.push({g, solid})
    }
    if (list?.length) forget(list[0][1], list[0][2])
  }
  clear() { for (const {g, solid} of this.made) { scene.remove(g); g.traverse(o => o.geometry?.dispose()); solid.p.fill(1e7); solid.disabled = true } if (this.made.length && this.list) forget(this.list[0][1], this.list[0][2]); this.made = []; this.list = null }
}
export { Battle, Hunt, Gear, drop as crumb };
