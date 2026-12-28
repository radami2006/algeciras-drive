import { hub } from '../../core/hub.js';
import { solidBox } from '../../core/roam.js';
import { craftModel } from '../../scene/craftmodels.js';
import { crewMesh, seatCrew, uploadCrew } from '../../scene/crew.js';
import { clink, thud } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { painted, person } from '../staging.js';
import { addStep } from '../pasos.js';
import { bare, gap, object, wrap } from './acto1-pasos.js';

// Act 1 at sea: who rides in the player's boat, the boats of other people, and
// the steps done afloat or under water.
const { hypot, sin, cos, PI, min, max, abs, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

// ---- people in boats ----
// Seats that the hero does not use, in the axes of each hull (-z is the bow).
const SEATS = {
  lancha: [[-.45, .7, .14], [-.4, .62, 1.7], [.4, .62, 1.7]],
  semirrigida: [[0, 1.02, 1.98], [-.36, 1.02, 2.98], [.36, 1.02, 2.98]],
  pesquero: [[.95, .95, 2.1], [-.95, .95, 2.1], [0, .95, 3]]
};
const HELM = { lancha: [.45, .7, .14], semirrigida: [0, 1.02, .98], pesquero: [0, 1.12, -1.3] };
const sitter = (who, seat = 1) => { const l = person(who).look, c = v => new T.Color(v); return { seat, skin: c(l.skin), hair: c(l.hair), shirt: c(l.top), long: who === 'Nerea' || who === 'Encarna', size: 1, turn: -.2 } };
function crewed(model, type, people) {
  const mesh = crewMesh(people.length); mesh.count = people.length;
  people.forEach((p, i) => seatCrew(mesh, i, null, p.at || (p.seat === 0 ? HELM[type] : SEATS[type][people[0].seat === 0 ? i - 1 : i]), p));
  uploadCrew(mesh); model.add(mesh); return mesh
}
// Whoever rides with the player (`ride` in the cast) sits in the boat too.
const mates = { mesh: null, list: null, model: null };
function seatMates() {
  const c = hub.craft, on = c?.kind.boat && !hub.walker && SEATS[c.type] && hub.passenger || null;
  if (mates.list === on && (!on || mates.model === c.model)) return;
  mates.mesh?.removeFromParent(); mates.mesh?.dispose?.(); mates.mesh = null;
  mates.list = on; mates.model = c?.model;
  if (on) mates.mesh = crewed(c.model, c.type, on)
}

// ---- other people's boats ----
// They follow points at sea, ride the waves and leave some foam.
const foam = new T.MeshBasicMaterial({ color: 0xe9f3f1, transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide });
const waves = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -.5, 0, 0, -3.2, 0, 13, 0, 0, 0, .5, 0, 0, 3.2, 0, 13, -.5, 0, 1, .5, 0, 1, 0, 0, 9], 3));
const navy = new Set();
class Nave {
  constructor(type, o, people = []) {
    Object.assign(this, { type, x: o.x, z: o.z, a: o.a || 0, v: 0, top: 0, path: null, list: 0, sink: 0, t: Math.random() * 9 });
    this.g = craftModel(type, { paint: o.paint }); this.g.rotation.order = 'YXZ'; scene.add(this.g);
    if (people.length) this.crew = crewed(this.g, type, people.map((who, i) => sitter(who, i && !o.adrift ? 1 : o.adrift ? 1 : 0)));
    this.wake = new T.Mesh(waves, foam); this.wake.position.y = .1; scene.add(this.wake); this.g.visible = o.hide !== true; navy.add(this); this.step(0)
  }
  go(path, v, then) { this.path = path.map(p => [...p]); this.top = v; this.then = then }
  step(dt) {
    this.t += dt; const to = this.path?.[0];
    if (to && hypot(to[0] - this.x, to[1] - this.z) < 6) { this.path.shift(); if (!this.path.length) { this.path = null; const f = this.then; this.then = null; f?.() } }
    this.v += ((this.path ? this.top : 0) - this.v) * min(1, dt * .8);
    if (this.path) this.a += clamp(wrap(atan2(this.path[0][0] - this.x, this.z - this.path[0][1]) - this.a), -dt * 1.1, dt * 1.1);
    this.x += sin(this.a) * this.v * dt; this.z -= cos(this.a) * this.v * dt; this.lie()
  }
  lie() {
    const lift = (u, v) => hub.waveHeight?.(this.x + u * cos(this.a) - v * sin(this.a), this.z + u * sin(this.a) + v * cos(this.a)) || 0, l = 3.2;
    const bow = lift(0, -l), stern = lift(0, l), left = lift(-1.2, 0), right = lift(1.2, 0);
    this.y = (bow + stern + left + right) / 4 - this.sink;
    this.g.position.set(this.x, this.y + .03 * sin(this.t * 1.4), this.z);
    this.g.rotation.set(clamp((bow - stern) / (2 * l) * .8, -.2, .2) + min(.08, this.v * .006), -this.a, clamp((right - left) / 2.4 * .6, -.22, .22) + this.list + .02 * sin(this.t * 1.1));
    this.wake.visible = this.g.visible && this.v > 2; this.wake.position.set(this.x - sin(this.a) * 2, this.y + .08, this.z + cos(this.a) * 2); this.wake.rotation.y = -this.a; this.wake.scale.set(1, 1, min(1.5, this.v / 9))
  }
  off() { navy.delete(this); this.wake.removeFromParent(); this.g.removeFromParent(); this.crew?.dispose?.() }
}

// The boat the player has just jumped off, taken by somebody else: it goes and
// comes by itself, always as the player's own.
const loose = { c: null };
function letGo(who, pts, v, then) {
  const c = hub.craft; if (!c?.kind.boat) return;
  release(); const p = sitter(who, 0); Object.assign(loose, { c, pts: pts.map(q => [...q]), v: 0, top: v, then, mesh: crewed(c.model, c.type, [p]), id: hub.story.mission?.id })
}
function release() { if (!loose.c) return; loose.mesh.removeFromParent(); loose.c = null }
function sailAlone(dt) {
  const L = loose, c = L.c; if (!c) return;
  if (hub.craft !== c || !hub.walker || hub.story.mission?.id !== L.id) return release();
  const to = L.pts[0]; L.v += ((to ? L.top : 0) - L.v) * min(1, dt * .7);
  if (to) {
    hub.angle += clamp(wrap(atan2(to[0] - hub.x, hub.z - to[1]) - hub.angle), -dt * 1.1, dt * 1.1);
    if (hypot(to[0] - hub.x, to[1] - hub.z) < 7) { L.pts.shift(); if (!L.pts.length) { L.v = 0; const f = L.then; L.then = null; f?.() } }
  }
  hub.x += sin(hub.angle) * L.v * dt; hub.z -= cos(hub.angle) * L.v * dt; c.x = hub.x; c.z = hub.z; c.a = hub.angle
}

// ---- what stays through several steps ----
// Kept while the mission goes on between two of its steps, by name.
const kept = new Map();
const keep = (name, from, to, make) => { if (!kept.has(name)) kept.set(name, { id: hub.story.mission.id, from, to, ...make() }); return kept.get(name) };
function keepAll() {
  if (!kept.size) return;
  const m = hub.story.mission, no = k => m.steps.findIndex(s => s.id === k), i = hub.story.step;
  for (const [name, k] of kept) if (m?.id !== k.id || i < no(k.from) || i > no(k.to)) { k.off(); kept.delete(name) }
}
// `tow: {what, from, to}` in a mission: something that floats behind the player's boat.
const rear = { x: 0, z: 0, g: null };
function tow() {
  const m = hub.story.mission, t = m?.tow, no = k => m.steps.findIndex(s => s.id === k), c = hub.craft, s = m?.steps[hub.story.step];
  const on = t && c?.kind.boat && !hub.walker && hub.story.step >= no(t.from) && hub.story.step <= no(t.to);
  // After a cut to somewhere else the boat goes back to its mooring.
  if (s?.type === 'cut' && s.x !== undefined && hub.walker && c?.kind.boat && gap(s) < 9 && gap({ x: hub.x, z: hub.z }) > 150) hub.shedCraft();
  if (!on) { if (rear.g) { rear.g.visible = false; rear.g = null } return }
  if (!rear.g) { rear.g = object(t.what); rear.g.visible = true; rear.g.scale.setScalar(1.5); rear.x = hub.x - sin(hub.angle) * 8; rear.z = hub.z + cos(hub.angle) * 8 }
  const X = hub.x - sin(hub.angle) * 3.6, Z = hub.z + cos(hub.angle) * 3.6, dx = X - rear.x, dz = Z - rear.z, d = hypot(dx, dz) || 1;
  if (d > 4.4) { rear.x += dx / d * (d - 4.4); rear.z += dz / d * (d - 4.4) }
  rear.g.position.set(rear.x, (hub.waveHeight?.(rear.x, rear.z) || 0) - .1, rear.z); rear.g.rotation.set(-.35, -hub.angle, .1 * sin(last * 2))
}
let last = 0;
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a);
    const now = performance.now() / 1000, dt = min(.1, now - last); last = now;
    keepAll(); seatMates(); tow();
    const film = hub.cinema?.on;
    for (const n of navy) { if (film) { n.shown ??= n.g.visible; n.g.visible = n.wake.visible = false; continue } if (n.shown !== undefined) { n.g.visible = n.shown; n.shown = undefined } if (!hub.mode) n.step(dt) }
    if (!film && !hub.mode) sailAlone(dt)
  }
}

// ---- the water of Getares, with a father's buoy in it ----
const BUOY = [-170, 3600], ROCK = [-184, 3613];
const stone = (n, tone) => {
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .16 * sin(x * 5 + n) * cos(z * 4 + n * 2) + .1 * sin(y * 7 + n); p.setXYZ(i, x * k, y * k, z * k) }
  g.computeVertexNormals(); const m = new T.Mesh(g, painted(tone)); m.castShadow = true; return m
};
let wall = null;
function cove() {
  return keep('cala', 'agua', 'recoger', () => {
    const g = new T.Group(), [x, z] = BUOY, bed = hub.seaBed(x, z), [X, Z] = ROCK, deep = hub.seaBed(X, Z);
    const add = (geo, tone, px, py, pz) => { const m = new T.Mesh(geo, painted(tone)); m.position.set(px, py, pz); g.add(m); return m };
    const rope = add(new T.CylinderGeometry(.028, .028, 1, 6), 0xc9b27e, x, bed / 2, z), tail = add(new T.CylinderGeometry(.022, .022, 2.1, 5), 0xc9b27e, x + 1, bed + .35, z + .4); rope.scale.y = -bed - .1; tail.rotation.set(0, -.38, PI / 2 - .12);
    add(new T.BoxGeometry(.8, .5, .8), 0x8d8f88, x, bed + .25, z); add(new T.TorusGeometry(.13, .03, 6, 12), 0x4a4540, x, bed + .58, z);
    const drum = object('bidon'); drum.visible = true; drum.position.set(x + 2, bed - .05, z + .8); drum.rotation.set(.12, .5, .1);
    for (const [dx, dy, dz, r, h, d, n] of [[0, -.4, 0, 2.7, 2.0, 2.2, 1], [1.7, -1.3, 1.1, 1.8, 1.4, 1.6, 4], [-1.6, -1.1, -1.2, 1.9, 1.3, 1.7, 8], [.4, deep + .6, .3, 3.6, 2.6, 3.1, 2]]) { const m = stone(n, n % 2 ? 0x6b655a : 0x5d584f); m.position.set(X + dx, dy, Z + dz); m.scale.set(r, h, d); g.add(m) }
    wall ??= solidBox(X, Z, 4, 3.2, .3, 'wall'); wall.disabled = false;
    scene.add(g);
    return { g, rope, drum, off() { g.removeFromParent(); drum.visible = false; wall.disabled = true } }
  })
}
const under = w => !!w && w.water != null && w.y < w.water - 1.35 - .5;
// The pontoons are a long step away from some moorings: over the side from there too.
const near = c => gap(c) < 11;
const climb = c => hub.takeWheel(hub.craft === c ? { src: 'own', car: hub } : { src: 'craft', car: c });
const swims = w => !!w && w.water !== null && w.water !== undefined;

// `boat: [x, z, a]` in a step that begins at sea: tried again from there, the player is back at the helm.
function afloat(s, S) {
  if (S.helm) return; S.helm = true; if (!s.boat || hub.craft && !hub.walker) return;
  const [x, z, a] = s.boat, c = (hub.fleet || []).filter(c => c.type === 'semirrigida').sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0]; if (!c) return;
  if (hub.craft === c) hub.shedCraft(); hub.leaveCraft(c, { x, z, a }); hub.takeWheel({ src: 'craft', car: c })
}
// {type: 'embarcar', boat: [x, z]}: aboard the boat that waits near that point.
addStep('embarcar', {
  play(s, S, dt, api) {
    S.boat ??= (hub.fleet || []).filter(c => c.kind.boat && SEATS[c.type] && c.type !== 'pesquero').sort((a, b) => hypot(a.x - s.boat[0], a.z - s.boat[1]) - hypot(b.x - s.boat[0], b.z - s.boat[1]))[0];
    // After a night that went wrong the boat is wherever it was left: it is brought to its berth.
    if (!S.near) { S.near = true; const b = S.boat; if (b && hub.walker && hypot(b.x - s.boat[0], b.z - s.boat[1]) > 80) { if (hub.craft === b) hub.shedCraft(); hub.leaveCraft(b, null) } }
    if (!hub.walker && hub.craft?.kind.boat) return SEATS[hub.craft.type] ? api.next() : (S.note = 'Ese no: coge la lancha');
    if (hub.walker && S.boat && near(S.boat)) S.prompt = ['Subir a la lancha', () => climb(S.boat)]
  },
  aims: (s, S) => [{ x: (S.boat?.x ?? s.boat[0]), z: (S.boat?.z ?? s.boat[1]), r: 4, over: 2.6 }]
});
// {type: 'tirarse', x, z, r, who, away: [[x, z]], v}: stop the boat there and go over the side; `who` takes the helm and leaves.
addStep('tirarse', {
  enter() { bare(); cove() },
  play(s, S, dt, api) {
    cove(); const w = hub.walker;
    if (w) { if (swims(w) && gap(s) < 60) { letGo(s.who, s.away, s.v || 11); return api.next() } S.note = 'Vuelve a la lancha y acércate a la boya'; return }
    if (gap(s) > s.r) return;
    S.note = abs(hub.speed) < 2 ? 'Tírate al agua' : 'Suelta gas y deja que se pare';
    if (abs(hub.speed) < 2) S.prompt = ['Tirarte al agua', () => hub.toggleVehicle()]
  },
  aims: s => [{ x: s.x, z: s.z, r: 6, y: 0 }]
});
// {type: 'fondo', x, z, r, times, verb, done: [[lines], ...], up}: something done on the sea bed, with the breath one has.
addStep('fondo', {
  enter() { bare(); cove() },
  play(s, S, dt, api) {
    cove(); const w = hub.walker, n = S.n || 0; if (!swims(w)) { S.note = 'Vuelve al agua'; return }
    const bed = hub.seaBed(s.x, s.z), low = w.y < bed + 1.6, close = gap(s) < (s.r || 2.3);
    if (S.work > 0) {
      if (!low || !close) { S.work = 0; return }
      hub.keys = {}; w.vx = w.vz = 0; S.note = s.doing;
      if ((S.beat = (S.beat || 0) - dt) <= 0) { S.beat = .5; clink(.2) }
      if ((S.work -= dt) <= 0) { S.n = n + 1; thud(); api.say(s.done?.[n]); if (S.n >= s.times) return api.next() } return
    }
    const more = s.times > 1 ? ' (' + n + '/' + s.times + ')' : '';
    S.note = w.breath < .3 && under(w) ? 'Te falta el aire: sube con Espacio' : !close ? s.text + more : low ? s.verb + more : 'Baja hasta el fondo con Z' + more;
    if (close && low) S.prompt = [s.verb, () => { S.work = 1.7 }]
  },
  aims: s => [{ x: s.x, z: s.z, r: 1.6, y: 0 }]
});
// {type: 'esconder', rock: [x, z], come, leave, crew, stay}: somebody comes in a boat for what is on the bed. Head
// above the water in sight of them, and they see it. Behind the rock one can breathe.
addStep('esconder', {
  enter() { bare(); cove() },
  play(s, S, dt, api) {
    const sea = cove(), w = hub.walker; if (!swims(w)) { S.note = 'Vuelve al agua, junto a la boya'; return }
    if (!S.on) { if (under(w)) { S.note = 'Sube a respirar'; return } if (S.said === undefined) { S.said = 1; api.say(s.air) } if (api.talking()) { S.note = s.text; return } S.on = 1; S.seen = 0 }
    S.boat ??= keep('otros', hub.story.cur.id, hub.story.cur.id, () => { const [x, z] = s.come[0], b = new Nave('semirrigida', { x, z, a: atan2(s.come[1][0] - x, z - s.come[1][1]), paint: 0x23272b }, s.crew); b.go(s.come.slice(1), 13, () => { S.here = 0 }); return { b, off: () => b.off() } }).b;
    const b = S.boat, d = w ? hypot(b.x - w.x, b.z - w.z) : 99, [X, Z] = s.rock;
    if (S.here !== undefined && !S.gone) {
      S.here += dt; if (S.here > s.stay * .55 && sea.drum.visible) { sea.drum.visible = false; thud(); api.say(s.take) }
      if (S.here > s.stay) { S.gone = true; b.go(s.leave, 15) }
    }
    // The line from the boat to the head passes through the rock.
    let hid = under(w);
    if (!hid && w) { const ux = w.x - b.x, uz = w.z - b.z, l = ux * ux + uz * uz || 1, t = clamp(((X - b.x) * ux + (Z - b.z) * uz) / l, 0, 1); hid = hypot(b.x + ux * t - X, b.z + uz * t - Z) < 2.6 && t > .3 }
    S.seen = clamp((S.seen || 0) + (hid ? -.3 : d < 32 ? .75 : d < 75 ? .28 : 0) * dt, 0, 1);
    S.note = S.seen > .45 ? '¡Te van a ver! Abajo' : hid && under(w) ? w.breath < .35 ? 'Sal a respirar detrás de la roca' : 'Aguanta abajo hasta que se vayan' : hid ? 'Aquí no te ven: quédate detrás de la roca' : 'Escóndete: bajo el agua o detrás de la roca';
    if (S.seen >= 1) return api.fail('Te han visto junto a la boya');
    if (S.gone && d > 62) { b.g.visible = false; api.next() }
  },
  aims: s => [{ x: s.rock[0], z: s.rock[1], r: 3, y: 0 }]
});
// {type: 'recoger', from: [x, z], who}: the boat comes back for the player, who climbs on again.
addStep('recoger', {
  enter(s, S) { bare(); S.wait = .5 },
  play(s, S, dt, api) {
    if (!hub.walker && hub.craft?.kind.boat) return api.next();
    const w = hub.walker; if (!w) return;
    if (!S.sent && (S.wait -= dt) <= 0) {
      S.sent = true;
      // After a retry the boat may have gone home: it is brought back from round the point.
      const c = hub.craft?.kind.boat ? hub.craft : (hub.fleet || []).filter(c => c.type === 'lancha').sort((a, b) => hypot(a.x - w.x, a.z - w.z) - hypot(b.x - w.x, b.z - w.z))[0];
      if (hub.craft !== c) { c.x = s.from[0]; c.z = s.from[1]; c.a = PI; S.c = c; const n = keep('vuelve', hub.story.cur.id, hub.story.cur.id, () => { const b = new Nave('lancha', { x: s.from[0], z: s.from[1], a: atan2(w.x - s.from[0], s.from[1] - w.z), paint: 0x24707a }, [s.who]); return { b, off: () => b.off() } }).b; if (c.model) c.model.visible = false; n.go([[w.x + 8, w.z - 5]], 14, () => { hub.leaveCraft(c, { x: n.x, z: n.z, a: n.a }); if (c.model) c.model.visible = true; n.g.visible = false; n.wake.visible = false; S.come = c }) }
      else { hub.x = s.from[0]; hub.z = s.from[1]; letGo(s.who, [[w.x + 9, w.z - 6]], 14, () => { S.come = c }) }
    }
    if (!S.come) { S.note = s.text; return }
    S.note = 'Sube a la lancha'; if (near(S.come)) S.prompt = ['Subir a la lancha', () => climb(S.come)]
  },
  aims: (s, S) => S.come ? [{ x: S.come.x, z: S.come.z, r: 3, over: 2.6, y: 0 }] : []
});
export { Nave, afloat, keep, sitter, crewed, letGo, under, swims, stone, SEATS, HELM };
