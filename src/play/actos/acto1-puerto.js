import { hub } from '../../core/hub.js';
import { solidBox } from '../../core/roam.js';
import { elevation } from '../../core/terrain.js';
import { clink, crash, thud } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { painted, person } from '../staging.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, some, wrap } from './acto1-pasos.js';
import { Nave, afloat, keep } from './acto1-mar.js';
import { word } from './acto1-marisma.js';
import { addThings } from '../platos/util.js';

// Act 1, a Monday: the yard tractor and its trailers in the morning, and three men in the water after it.
const { hypot, sin, cos, PI, min, max, abs, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ground = (x, z) => hub.standHeight(x, z, elevation(x, z));
const built = list => { const g = new T.Group(); for (const [x, y, z, w, h, d, tone, r] of list) { const m = new T.Mesh(r ? new T.CylinderGeometry(h / 2, h / 2, w, 14).rotateZ(PI / 2) : new T.BoxGeometry(w, h, d), painted(tone)); m.position.set(x, y, z); m.castShadow = true; g.add(m) } scene.add(g); return g };

addThings({
  casco: () => [[0, .06, 0, .2, .1, .24, 0xf0c93a], [0, .115, 0, .15, .03, .19, 0xf0c93a], [0, .015, -.02, .24, .02, .32, 0xe0b82a], [0, .08, -.122, .06, .05, .006, 0x2f5f7a]],
  // What goes overboard: a bale in black plastic and tape.
  fardo: () => [[0, .2, 0, .66, .38, .44, 0x23262a], [0, .2, 0, .67, .06, .45, 0xb99f69], [0, .2, 0, .07, .39, .45, 0xb99f69]],
  // For a night after the sea: a blanket over the shoulders of whoever sits, and an armchair.
  manta: () => [[0, 1.2, .16, .44, .2, .04, 0x7a3a2c], [0, .98, .19, .5, .28, .04, 0x7a3a2c], [-.2, 1.3, .05, .16, .035, .22, 0x7a3a2c], [.2, 1.3, .05, .16, .035, .22, 0x7a3a2c], [-.265, 1.13, .04, .035, .34, .22, 0x6b3024], [.265, 1.13, .04, .035, .34, .22, 0x6b3024], [0, .9, .212, .5, .025, .004, 0xe0c27a], [0, 1.04, .212, .5, .025, .004, 0xe0c27a]],
  sillon: () => [[0, .22, 0, .78, .3, .74, 0x4a5a3a], [0, .4, -.03, .56, .1, .62, 0x56683f], [0, .72, .34, .78, .8, .16, 0x4a5a3a], [-.36, .52, -.02, .13, .22, .74, 0x56683f], [.36, .52, -.02, .13, .22, .74, 0x56683f], ...[[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]].map(([x, z]) => [x, .035, z, .06, .07, .06, 0x3a2418])],
  estuche: () => [[0, .02, 0, .13, .04, .1, 0x2f5140], [0, .042, 0, .115, .004, .085, 0xe9e2cf], [0, .075, .052, .13, .1, .012, 0x2f5140]],
  // The steel watch, its face and its back.
  acero: () => [[0, .006, 0, .046, .012, .046, 0xc7ccd0], [0, .013, 0, .037, .002, .037, 0x1f6a4a], [0, .0145, -.007, .0022, .001, .013, 0xf4f1e8], [.005, .0145, 0, .011, .001, .0022, 0xf4f1e8], ...Array.from({ length: 12 }, (_, i) => [.0155 * sin(i * PI / 6), .0145, -.0155 * cos(i * PI / 6), .0018, .001, .0018, 0xe9e2cf]), [.026, .006, 0, .006, .006, .008, 0xb8bec4], ...[.033, .046, .059, .072].flatMap(z => [[0, .005, z, .026, .007, .011, 0xb8bec4], [0, .005, -z, .026, .007, .011, 0xb8bec4]])],
  dorso: () => [[0, .006, 0, .046, .012, .046, 0xc7ccd0], [0, .0125, 0, .04, .001, .04, 0xd9dde0], ...word('S. B.', -.0085, -.011, .00095, 0x2b3036, .0135), ...word('A LA', -.007, -.002, .00095, 0x2b3036, .0135), ...word('HORA', -.007, .007, .00095, 0x2b3036, .0135), ...[.033, .046, .059, .072].flatMap(z => [[0, .005, z, .026, .007, .011, 0xb8bec4], [0, .005, -z, .026, .007, .011, 0xb8bec4]])],
  // On the wrist of whoever holds it out: a band and its green face.
  pulsera: () => [[0, .005, .1, .07, .07, .022, 0xb8bec4], [0, .043, .1, .038, .01, .038, 0xc7ccd0], [0, .049, .1, .03, .002, .03, 0x1f6a4a]],
  // The letter from the bank that everybody wanted.
  cancelada: () => [[0, .003, 0, .16, .004, .22, 0xf4f1e8], [-.03, .0055, -.09, .07, .001, .012, 0x2f5f7a], ...Array.from({ length: 6 }, (_, i) => [-.008 * (i % 2), .0055, .02 + i * .013, .12 - .02 * (i % 3), .001, .003, 0x8d939a]), ...word('DEUDA', -.038, -.055, .0038, 0x2b3036, .0056), ...word('CANCELADA', -.0665, -.028, .0038, 0xa8332a, .0056)]
});

// ---- the yard tractor ----
// `tractora: {from, to}` in a mission: between those steps the vehicle of the mission is drawn as a tractor of the
// port, with half a cab and a plate for the trailers behind. -z is the front, as in the street cars.
const YELLOW = 0xe0a21f, DARK = 0x22262a, GLASS = 0x1c2c33;
const tractor = () => built([
  [0, .78, .1, 1, .3, 5, DARK], [-.42, 1.02, -1.75, 1.55, .5, 1.7, YELLOW], [-.42, 1.72, -1.1, 1.5, .95, .1, GLASS], [-.42, 1.72, -2.42, 1.5, .95, .06, GLASS], [-1.15, 1.72, -1.78, .06, .95, 1.3, GLASS], [.31, 1.72, -1.78, .06, .95, 1.3, GLASS],
  ...[[-1.15, -2.42], [.31, -2.42], [-1.15, -1.1], [.31, -1.1]].map(([x, z]) => [x, 1.72, z, .09, 1, .09, YELLOW]), [-.42, 2.26, -1.76, 1.6, .1, 1.5, YELLOW], [-.42, 2.38, -1.76, .3, .16, .3, 0xe2602a],
  [.8, 1.0, -1.7, .75, .5, 1.6, DARK], [.95, 1.75, -.95, .13, 1.5, .13, 0x8d9392], [0, .62, -2.62, 2.3, .4, .16, DARK], [-.85, .72, -2.71, .3, .16, .04, 0xfff0c8], [.85, .72, -2.71, .3, .16, .04, 0xfff0c8],
  [0, 1.0, 1.35, 1.05, .1, 1.1, 0x5c6166], [0, .66, 2.55, 2.2, .2, .12, DARK], [-.85, .68, 2.62, .28, .14, .03, 0xb3191f], [.85, .68, 2.62, .28, .14, .03, 0xb3191f],
  ...[-1, 1].flatMap(s => [[s * .98, .5, -1.7, .32, 1, 1, 0x17181a, 1], [s * .98, .5, 1.35, .5, 1, 1, 0x17181a, 1], [s * .99, .5, -1.7, .34, .5, .5, 0xa9adb1, 1], [s * .99, .5, 1.35, .52, .5, .5, 0xa9adb1, 1]])
]);
const LONG = 5.4, AXLE = 9.4;
// A semitrailer with its box, lying at x, z and pointing to a; towed, its axle follows the plate of the tractor.
class Remolque {
  constructor(x, z, a, tone) {
    const ribs = Array.from({ length: 19 }, (_, i) => [-1, 1].map(s => [s * 1.215, 2.5, -5.7 + i * .635, .05, 2.4, .28, tone]));
    this.g = built([[0, 2.52, 0, 2.42, 2.56, 12.1, tone], ...ribs.flat(), [0, 1.08, 0, 1, .28, 12.4, 0x3a4043], [0, 1.2, 0, 2.4, .08, 12.2, DARK], [0, 2.52, 6.07, 2.36, 2.44, .04, 0xc4c6c1], ...[-.9, -.32, .32, .9].map(u => [u, 2.52, 6.12, .05, 2.3, .05, 0x5c6166]), [0, 2.9, -6.07, 1.5, .5, .03, 0xf0ebdd],
      ...[-.8, .8].map(u => [u, .5, -3.4, .15, 1, .15, 0x74797a]), ...[3.0, 4.3].flatMap(v => [-1, 1].map(s => [s * .98, .5, v, .5, 1, 1, 0x17181a, 1])), [0, .7, 6.1, 2.3, .16, .1, DARK], [-.9, .72, 6.17, .3, .12, .03, 0xb3191f], [.9, .72, 6.17, .3, .12, .03, 0xb3191f]]);
    this.legs = this.g.children.filter(m => m.position.z === -3.4); Object.assign(this, { x, z, a, on: false, ox: 0, oz: 0 }); this.block(); this.lie()
  }
  get front() { return { x: this.x + sin(this.a) * LONG, z: this.z - cos(this.a) * LONG } }
  block(on = true) { if (this.box) this.box.disabled = true; this.box = on ? solidBox(this.x, this.z, 2.5, 12.6, this.a, 'wall') : null }
  lie() { this.g.position.set(this.x, ground(this.x, this.z), this.z); this.g.rotation.y = -this.a; for (const l of this.legs) l.visible = !this.on }
  hitch() { this.block(false); const h = plate(), f = this.front; this.on = true; this.ox = f.x - h.x; this.oz = f.z - h.z }
  drop() { this.on = false; this.block(); this.lie() }
  step(dt) {
    if (!this.on) return; const h = plate(), k = Math.exp(-dt * 5); this.ox *= k; this.oz *= k;
    const hx = h.x + this.ox, hz = h.z + this.oz, rx = this.x - sin(this.a) * (AXLE - LONG), rz = this.z + cos(this.a) * (AXLE - LONG);
    // It cannot fold further than the back of the cab.
    const fold = clamp(wrap(atan2(hx - rx, rz - hz) - hub.angle), -1.35, 1.35); this.a = wrap(hub.angle + fold);
    this.x = hx - sin(this.a) * LONG; this.z = hz + cos(this.a) * LONG; this.lie()
  }
  off() { this.block(false); this.g.removeFromParent() }
}
const plate = () => ({ x: hub.x - sin(hub.angle) * 1.35, z: hub.z + cos(hub.angle) * 1.35 });
const paintBay = b => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffc23d }); for (const [x, z, w, d] of [[-1.75, 0, .16, 14], [1.75, 0, .16, 14], [0, 7, 3.66, .16], [0, -7, 3.66, .16]]) { const q = new T.Mesh(new T.BoxGeometry(w, .03, d), m); q.position.set(x, .04, z); g.add(q) } g.position.set(b.x, ground(b.x, b.z), b.z); g.rotation.y = -b.a; scene.add(g); return g };
let truck = null;
// With a trailer behind, the view goes up and back, over the box, and swings slower than the tractor.
let rigged = false;
function rig() {
  if (rigged) return; rigged = true;
  const was = hub.driverCamera; let far = 0, turn = 0, last = 0;
  hub.driverCamera = function (...a) {
    const inside = was.apply(this, a), now = performance.now() / 1000, dt = min(.1, now - last); last = now;
    const on = !a[0] && !hub.walker && hub.story?.cur?.type === 'remolque', r = on && hub.story.mission.tractora ? yard().list.find(q => q.r.on)?.r : null;
    if (!on) { far = 0; return inside }
    if (far < .01) turn = hub.camAngle;
    far += ((r ? 1 : .35) - far) * min(1, dt * 1.8); turn = wrap(turn + wrap(hub.camAngle - turn) * min(1, dt * 4));
    const d = 7.5 + 12.5 * far, h = 3.2 + 6.6 * far, y = ground(hub.x, hub.z), c = hub.camera;
    c.position.set(hub.x - sin(turn) * d, y + h, hub.z + cos(turn) * d); c.rotation.order = 'YXZ'; c.rotation.set(-atan2(h - 1.4, d + 5), -turn, 0);
    if (hub.cabin) hub.cabin.visible = false; return true
  }
}
const yard = () => keep('patio', 'cabeza', 'tercero', () => {
  rig();
  const m = hub.story.mission, list = m.steps.filter(s => s.type === 'remolque').map((s, i) => { const r = new Remolque(...s.from, s.tone); return { s, r, bay: null } });
  return { list, off() { for (const q of list) { q.r.off(); q.bay?.removeFromParent() } } }
});
// {type: 'remolque', from: [x, z, a], bay: {x, z, a}, tone, hooked: [lines], slow: [lines], text, drop}: hitch that trailer and
// leave it between the painted lines.
addStep('remolque', {
  enter(s, S) {
    bare(); const y = yard(), i = y.list.findIndex(q => q.s === s);
    // After a retry the ones before are where they were left, and this one waits in its place.
    y.list.forEach((q, j) => { q.bay?.removeFromParent(); q.bay = null; const [x, z, a] = j < i ? [q.s.bay.x, q.s.bay.z, q.r.done ?? q.s.bay.a] : q.s.from; if (j < i && q.r.placed) return; if (q.r.on) q.r.on = false; Object.assign(q.r, { x, z, a }); q.r.block(); q.r.lie() });
    S.q = y.list[i]; S.shy = 0
  },
  play(s, S, dt, api) {
    const y = yard(), q = S.q ??= y.list.find(q => q.s === s), r = q.r, v = hub.speed;
    if (!api.aboard()) { S.note = 'Vuelve a la cabeza tractora'; return }
    if (!r.on) {
      const h = plate(), f = r.front, d = hypot(h.x - f.x, h.z - f.z), bend = abs(wrap(hub.angle - r.a));
      S.note = d > 16 ? s.text : bend > .75 ? 'Ponte delante del remolque, mirando hacia donde mira él' : d > 3.4 ? 'Marcha atrás, despacio, hasta el enganche' : abs(v) > 1.6 ? 'Para' : 'Engánchalo';
      if (d < 3.4 && bend < .75 && abs(v) < 1.6) S.prompt = ['Enganchar', () => { crash(.35); r.hitch(); q.bay = paintBay(s.bay); api.say(s.hooked) }];
      return
    }
    if (v > 9.5) { hub.speed = max(9.5, v - 9 * dt); if ((S.shy -= dt) <= 0 && !api.talking()) { S.shy = 40; api.say(s.slow) } }
    const b = s.bay, dx = r.x - b.x, dz = r.z - b.z, along = dx * sin(b.a) - dz * cos(b.a), across = dx * cos(b.a) + dz * sin(b.a), t = wrap(r.a - b.a), turn = abs(t) > PI / 2 ? wrap(t + PI) : t;
    const fits = abs(along) < 2.4 && abs(across) < 1.35 && abs(turn) < .2;
    S.note = hypot(dx, dz) > 22 ? s.drop : fits ? abs(v) < .7 ? 'En su sitio' : 'Ahí: para' : abs(across) < 2.6 && abs(along) < 9 ? abs(turn) >= .2 ? 'Endereza el remolque' : abs(across) >= 1.35 ? 'Un poco más centrado entre las líneas' : 'Casi: mételo entero entre las líneas' : 'Mételo entre las líneas amarillas';
    if (fits && abs(v) < .7) S.prompt = ['Soltar el remolque', () => { crash(.3); r.drop(); r.placed = true; r.done = r.a; q.bay?.removeFromParent(); q.bay = null; api.next() }]
  },
  aims: (s, S, api) => { const c = api.car(), r = S.q?.r; if (!api.aboard() && c) return [{ x: c.x, z: c.z, r: 3, over: 3 }]; return !r ? [] : r.on ? [{ x: s.bay.x, z: s.bay.z, r: 4, over: 7 }] : [{ ...r.front, r: 2.4 }] }
});
{
  const was = scene.onBeforeRender; let last = 0;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); const now = performance.now() / 1000, dt = min(.1, now - last); last = now;
    const m = hub.story?.mission, w = m?.tractora, i = hub.story?.step, no = k => m.steps.findIndex(s => s.id === k), c = w && i >= no(w.from) && i <= no(w.to) && hub.story.car, film = hub.cinema?.on;
    if (w && i >= no('cabeza') && i <= no('tercero')) { const y = yard(); for (const q of y.list) { if (!hub.mode && !film) q.r.step(dt); q.r.g.visible = !film; q.r.g.updateMatrixWorld(true) } }
    if (!c || film) { if (truck) truck.visible = false; return }
    truck ??= tractor(); truck.visible = true;
    if (c.mine && !hub.walker) { truck.position.set(hub.x, hub.car.position.y, hub.z); truck.rotation.y = -hub.angle; if (hub.carSkin) hub.carSkin.visible = false }
    else { const b = c.body || c; truck.position.set(c.x, ground(c.x, c.z), c.z); truck.rotation.y = -(b.a ?? hub.angle); if (c.body) c.body.y = -7 }
    truck.updateMatrixWorld(true)
  }
}

// ---- the levante, from a small boat ----
// Out of the breakwater the sea comes from the east: whoever goes across it, and fast, ends up under the boat.
function swell(s, S, dt, api, k = 1) {
  const v = abs(hub.speed), cross = abs(cos(hub.angle)), out = !s.lee || hub.x > s.lee; S.lean ??= 0;
  S.lean = clamp(S.lean + (out && cross > .62 ? (.03 + .0085 * v) * (cross - .4) * 1.7 * k : -.3) * dt, 0, 1); sway = S.lean;
  if (S.lean > .4 && !(S.told > S.t)) { S.told = S.t + 11; thud(); if (!api.talking()) api.say([some(s.sway)]) }
  if (S.lean >= 1) { api.fail(s.over); return true }
  return false
}
let sway = 0;
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); const t = hub.story?.cur?.type, c = hub.craft; if (t !== 'travesia' && t !== 'rescate') sway = 0;
    if (sway > .02 && c?.kind.boat && !hub.walker && c.model) { c.model.rotation.z = sway * .5 * (cos(hub.angle) > 0 ? 1 : -1) + .06 * sway * sin(performance.now() / 160); c.model.updateMatrixWorld(true) }
  }
}
const risk = S => S.lean > .55 ? '¡Vas a volcar! Pon la proa a la ola o suelta gas' : S.lean > .2 ? 'La ola te coge de lado' : null;
// {type: 'travesia', via: [[x, z], ...], r, lee, sway: [lines], over}: by boat from point to point, with that sea.
addStep('travesia', {
  enter(s, S) { bare(); S.n = 0 },
  play(s, S, dt, api) {
    afloat(s, S); if (hub.walker || !hub.craft?.kind.boat) { S.note = 'Vuelve a la lancha'; return }
    if (swell(s, S, dt, api, s.sea)) return;
    // Points already left behind do not count.
    for (let i = s.via.length - 1; i >= S.n; i--) if (hypot(hub.x - s.via[i][0], hub.z - s.via[i][1]) < s.r) { S.n = i + 1; api.aim(); break }
    S.note = risk(S) || s.text; if (S.n >= s.via.length) api.next()
  },
  aims: (s, S) => { const p = s.via[min(S.n || 0, s.via.length - 1)]; return [{ x: p[0], z: p[1], r: 16, y: 0 }] }
});
// {type: 'rescate', x, z, men: [{who, say, slip, up}], dump, tempt}: a boat going down and three men in the water. Close, slow and
// with the bow to the sea; the first try the wave takes him away, and one has to go round.
const wreck = s => keep('naufragio', 'salir', 'rescate', () => {
  const b = new Nave('lancha', { x: s.x, z: s.z, a: 1.9, paint: 0x3a4148 }); b.list = .42; b.sink = .55;
  const men = s.men.map((q, i) => { const n = person(q.look || q.who); n.eye = null; n.beside = n.acts = n.said = n.down = false; n.under = n.trip = n.cue = null; return { n, q, x: s.x + [-9, 5, 8][i], z: s.z + [6, -7, 3][i], k: i * 2, in: false } });
  const load = Array.from({ length: 6 }, (_, i) => { const g = copy('fardo'); g.visible = false; return { g, x: s.x, z: s.z, t: 2 + i * 1.4, i } });
  return { b, men, load, off() { b.off(); for (const l of load) l.g.removeFromParent() } }
});
addStep('rescate', {
  enter(s, S) { bare(); wreck(s); S.i = 0; S.slips = 0 },
  play(s, S, dt, api) {
    afloat(s, S); const k = wreck(s), q = k.men[S.i]; if (hub.walker || !hub.craft?.kind.boat) { S.note = 'Vuelve a la lancha'; return }
    if (swell(s, S, dt, api, .7)) return; k.b.sink = min(1.5, k.b.sink + dt * .006);
    const near = hypot(hub.x - s.x, hub.z - s.z); if (near < 120 && !S.seen) { S.seen = true; api.say(s.dump) } if (S.seen) S.wet = (S.wet || 0) + dt;
    for (const l of k.load) if (S.wet > l.t) { const u = min(1, (S.wet - l.t) / .8), a = l.i * 1.05 + .4, d = u * (4 + l.i); if (!l.g.visible) { l.g.visible = true; thud() } l.x = k.b.x + sin(a) * d; l.z = k.b.z - cos(a) * d; l.g.position.set(l.x, (u < 1 ? 1.4 * sin(u * PI) + 1 - u : 0) + (hub.waveHeight?.(l.x, l.z) || 0) - .05, l.z); l.g.rotation.set(.2 * sin(S.t + l.i), a, .2 * cos(S.t * .8 + l.i)) }
    for (const m of k.men) {
      if (m.in) continue; const n = m.n; if (!api.actors.includes(n)) api.actors.push(n);
      m.x -= .28 * dt; n.x = m.x; n.z = m.z; n.y = (hub.waveHeight?.(m.x, m.z) || 0) - 1.28 + .08 * sin(S.t * 2 + m.k); n.gait[1] = 0;
      n.armR[0] = -2.7 + .35 * sin(S.t * 5 + m.k); n.armR[1] = .3; n.armL[0] = -1.1 + .4 * sin(S.t * 4 + m.k); n.armL[1] = .7
    }
    const d = gap(q), v = abs(hub.speed);
    if (d < 2.6 && v > 7) return api.fail('Le has pasado por encima');
    if (S.hold > 0) { hub.speed *= Math.exp(-3 * dt); S.note = 'Tira de él'; if ((S.hold -= dt) <= 0) { q.in = true; const i = api.actors.indexOf(q.n); if (i >= 0) api.actors.splice(i, 1); thud(); S.i++; k.aboard = k.men.filter(m => m.in).map(m => m.q.ride || m.q.who); api.say(q.q.up); api.aim(); if (S.i >= k.men.length) return api.next() } return }
    const name = ('a ' + q.q.name).replace('a el ', 'al '); S.note = risk(S) || (d > 90 ? s.text : d > 7 ? 'Acércate despacio ' + name + ', con la proa a la ola' : v > 3.4 ? 'Suelta gas' : 'Cógelo de la mano');
    if (d < 7 && v < 3.4) S.prompt = ['Agarrar ' + name, () => {
      if (q.q.slip && !q.slipped) { q.slipped = true; crash(.3); q.x -= 24; q.z += 17; api.say(q.q.slip); api.aim() } else { S.hold = 1.4; clink(.2) }
    }]
  },
  aims: (s, S) => { const q = wreck(s).men[S.i]; return !q ? [] : gap(s) > 140 ? [{ x: s.x, z: s.z, r: 14, y: 0 }] : [{ x: q.x, z: q.z, r: 2, y: 0, over: 2.4 }] }
});
