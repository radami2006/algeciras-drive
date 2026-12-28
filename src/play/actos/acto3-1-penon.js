import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { insideBuilding } from '../../core/roam.js';
import { npcs } from '../../scene/pedestrians.js';
import { beep, clink, cry, thud, tone, whoosh } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { T, scene } from '../../scene/world.js';
import { addLooks, painted } from '../staging.js';
import { POSES } from '../cinema.js';
import { addThings } from '../platos/util.js';
import { addStep } from '../pasos.js';
import { bare, gap, lend, object, wrap } from './acto1-pasos.js';

// H13: greetings in Main Street with somebody taking pictures, the walk behind him,
// the cable car, and the camera on top of the Rock.
const { hypot, sin, cos, atan2, PI, min, max, abs } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), here = () => hub.walker || hub;

addLooks({
  Ferrer: {colour: '#b9c7a0', kind: 'jacket', skin: 0xc88d68, top: 0x7d7a5e, bottom: 0x39435a, hair: 0x3a2a1e, face: 6, tall: 1.02, wide: 1, idle: true},
  Pitaluga: {colour: '#d9c08a', kind: 'flatcap', skin: 0xd3a07c, top: 0x2f5f7a, bottom: 0x4b4a48, hair: 0xb8b4ad, face: 7, tall: .97, wide: 1.12, idle: true},
  Bossano: {colour: '#e0a8b0', kind: 'office', skin: 0xd8a680, top: 0xb04a4a, bottom: 0x2b3036, hair: 0x9b958d, face: 3, tall: .94, wide: 1.06, idle: true},
  Crucerista1: {kind: 'jacket', skin: 0xe0b594, top: 0xe8e4d8, bottom: 0x8a8472, hair: 0xc9b27e, face: 1, tall: 1.05, wide: 1.1, idle: true},
  Crucerista2: {kind: 'office', skin: 0xe0b594, top: 0x5f9ab0, bottom: 0xd8d4c8, hair: 0xb8b4ad, face: 3, tall: .96, wide: 1.05, idle: true},
  Crucerista3: {kind: 'flatcap', skin: 0xd8a680, top: 0xb3602f, bottom: 0x5a6a74, hair: 0x8a857c, face: 7, tall: 1, wide: 1.12, idle: true},
  Crucerista4: {kind: 'student', skin: 0xe0b594, top: 0x8a3f6a, bottom: 0x2f4a70, hair: 0x8a4a2a, face: 0, tall: .97, wide: .95, idle: true},
  Crucerista5: {kind: 'jacket', skin: 0xb97f58, top: 0x3f7a8a, bottom: 0xb8a98c, hair: 0x241813, face: 6, tall: 1.03, wide: 1.02, idle: true},
  Crucerista6: {kind: 'office', skin: 0xd8a680, top: 0xd8a62a, bottom: 0x4b4a48, hair: 0x5b3522, face: 3, tall: .95, wide: 1, idle: true},
  Crucerista7: {kind: 'jacket', skin: 0xe0b594, top: 0x4a6a8a, bottom: 0x23262d, hair: 0xb8b4ad, face: 7, tall: 1.02, wide: 1.14, idle: true},
  Crucerista8: {kind: 'flatcap', skin: 0xc88d68, top: 0xa8b0a0, bottom: 0x3d4a3e, hair: 0x8a857c, face: 2, tall: .97, wide: 1.05, idle: true},
  Crucerista9: {kind: 'student', skin: 0xd8a680, top: 0xe0d8c0, bottom: 0x39435a, hair: 0x2b1a15, face: 4, tall: .99, wide: .97, idle: true}
});
// Arms open, to keep somebody from going by.
Object.assign(POSES, {
  abierto: [[.55, .95, .3, 0], [.55, .95, .3, 0], -.04]
});
addThings({
  camara: () => [[0, 0, 0, .15, .1, .07, 0x1b1e21], [0, .06, 0, .06, .03, .05, 0x26292c], [0, 0, -.11, .085, .085, .17, 0x101214], [0, 0, -.2, .09, .09, .02, 0x5a6a80]],
  mochilaGris: () => [[0, .2, 0, .32, .4, .2, 0x4a5054], [0, .14, -.12, .24, .2, .07, 0x3a4044], [-.1, .24, .11, .05, .34, .03, 0x23272a], [.1, .24, .11, .05, .34, .03, 0x23272a]],
  carne: () => [[0, .003, 0, .086, .004, .054, 0xe8efe6], [-.026, .006, .002, .022, .002, .03, 0xc88d68], [.016, .006, -.016, .046, .002, .009, 0x2f6a45], [.014, .006, .004, .04, .002, .004, 0x5a6a60], [.014, .006, .014, .034, .002, .004, 0x5a6a60]],
  tarjeta: () => [[0, .002, 0, .024, .003, .032, 0x1d3a6a], [0, .004, -.006, .018, .001, .012, 0xe8e4da]],
  mono: () => [[0, .2, .02, .26, .34, .24, 0x8a7350], [0, .46, -.05, .19, .19, .19, 0x8a7350], [0, .44, -.15, .12, .12, .05, 0xc79a86], [-.11, .08, -.1, .09, .12, .28, 0x6e5a3e], [.11, .08, -.1, .09, .12, .28, 0x6e5a3e]]
});

// ---- somebody of a step, moved by it ----
// Drawn with the people of the mission, but the step says what they do: `p.order({pose, eyes, face, walk, v})`.
class Extra {
  constructor(who, x, z, a = 0, pose = 'rest') {
    this.p = new hub.cinema.Player(who); this.n = this.p.n; this.n.phase = Math.random();
    this.n.trip = { pts: [], i: 0, v: 0, t: 1e9, busy: true }; this.p.mark({ x, z, a, pose })
  }
  get x() { return this.n.x } get z() { return this.n.z }
  order(o) { this.p.order(o) }
  step(dt, api) {
    this.n.trip.t = 1e9; if (!api.actors.includes(this.n)) api.actors.push(this.n);
    this.p.step(dt, v => v === 'player' ? [here().x, (here().y ?? 0) + 1.5, here().z] : typeof v === 'string' ? (n => n && [n.x, n.y + 1.55, n.z])(api.actors.find(n => n.who === v)) : v.length === 2 ? [v[0], elevation(...v) + 1.5, v[1]] : [v[0], v[1] + (v[3] ? 0 : elevation(v[0], v[2])), v[2]])
  }
}
// Nothing built between two points, at the height of the eyes.
function sees(a, b) {
  const d = hypot(a.x - b.x, a.z - b.z), ya = (a.y ?? elevation(a.x, a.z)) + 1.5, yb = (b.y ?? elevation(b.x, b.z)) + 1.3;
  for (let t = 1.5; t < d - .5; t += 1.5) { const k = t / d; if (insideBuilding(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, ya + (yb - ya) * k)) return false }
  return true
}
const shutter = () => { const ac = sfxContext(); if (!ac) return; const t = ac.currentTime; tone(ac, t, 2600, 1500, .02, .09, 'square'); tone(ac, t, 1900, 900, .03, .08, 'square', .06) };
const dots = k => '●'.repeat(Math.ceil(clamp(k, 0, 1) * 5)) + '○'.repeat(5 - Math.ceil(clamp(k, 0, 1) * 5));
// To black and back, with something done in between. True while it lasts.
function dark(S, dt) {
  const b = S.black; if (!b) return false;
  const c = document.getElementById('curtain'); b.t += dt; hub.keys = {};
  if (!b.on) { b.on = true; c.children[0].textContent = b.title; c.children[1].textContent = b.below; c.classList.add('on') }
  if (b.mid && b.t > .9) { const f = b.mid; b.mid = null; f(); hub.lastChunk = null; hub.invalidate() }
  if (b.t > 2.3) { S.black = null; c.classList.remove('on'); b.after?.() }
  return true
}
const black = (S, title, below, mid, after) => { S.black = { t: 0, title, below, mid, after }; lend(S, () => document.getElementById('curtain').classList.remove('on')) };
function put(x, z, a, y) {
  const w = hub.walker; if (!w) return;
  w.task = null; w.x = w.lastX = x; w.z = w.lastZ = z; w.y = w.drawY = w.lastY = y ?? hub.standHeight(x, z, elevation(x, z)); w.vx = w.vz = w.vj = 0; w.air = false; w.crouch = false; w.cam = null; w.safe = null; if (a !== undefined) w.yaw = w.heading = a
}

// ---- greetings, and somebody with a camera ----
// {type: 'saludos', who, stops: [{x, z, r, greet: [lines], foto: [x, z], off: [x, z], seen: [lines]}]}: walk with whoever greets
// everybody. After each greeting a shutter is heard: whoever takes the pictures has to be found by looking at him.
let last = null;               // where he was left, for the step after
addStep('saludos', {
  enter(s, S) { bare(); S.i = 0; S.cam = object('camara'); lend(S, () => { S.cam.visible = false }) },
  play(s, S, dt, api) {
    const w = hub.walker, q = s.stops[S.i]; if (!w) { S.note = 'Baja del coche'; return }
    S.who?.step(dt, api);
    S.cam.visible = !!S.who && !hub.cinema.on; if (S.who) { S.who.p.hand(S.cam.position); S.cam.rotation.y = S.who.n.h + PI }
    if (!q) { if (!api.talking()) api.next(); return }
    if (!S.met) { if (gap(q) < q.r) { S.met = true; S.wait = 1; api.say(q.greet); api.aim() } return }
    if (api.talking() && !S.shot) { S.note = 'Espera a que Medrano acabe de saludar'; return }
    if (!S.shot) { S.shot = true; S.look = 0; const [x, z] = q.foto; S.who = new Extra(s.who, x, z, atan2(w.x - x, z - w.z), 'brow'); S.who.order({ face: 'player', eyes: 'player' }); S.click = .2 }
    const f = S.who, d = hypot(f.x - w.x, f.z - w.z), off = abs(wrap(atan2(f.x - w.x, w.z - f.z) - w.yaw));
    if (S.found) { if ((S.found -= dt) <= 0) { S.i++; S.met = S.shot = S.found = false; api.aim() } return }
    if ((S.click -= dt) <= 0) { S.click = 2.6; shutter() }
    S.note = off < .5 ? 'Míralo bien, entre la gente' : wrap(atan2(f.x - w.x, w.z - f.z) - w.yaw) > 0 ? 'Suena un clic de cámara a tu derecha: búscalo con la mirada' : 'Suena un clic de cámara a tu izquierda: búscalo con la mirada';
    S.look = max(0, S.look + (off < .13 && sees(w, f) ? dt : -dt * .5));
    if (S.look > .9 || d < 7) { beep(); api.say(q.seen); f.order({ pose: 'rest', face: null, eyes: null, walk: [q.off], v: 2.1 }); S.found = 2.4; last = f }
  },
  aims: (s, S) => { const q = s.stops[S.i]; return q && !S.met ? [{ x: q.x, z: q.z, r: q.r }] : [] }
});

// ---- behind somebody on foot ----
// {type: 'seguirle', who, path: [[x, z], ...], v, turns: [index, ...], near, far, warn: [[lines]]}: he stops at some points of
// the path and looks back. Then one has to be far, behind something, or among people.
addStep('seguirle', {
  enter(s, S) { bare(); let [x, z] = s.path[0]; if (last && hypot(last.x - x, last.z - z) < 30) ({ x, z } = last); last = null; S.f = new Extra(s.who, x, z, 0); S.i = 1; S.risk = 0; S.lost = 0; S.calm = 3 },
  play(s, S, dt, api) {
    const w = hub.walker, f = S.f, p = here(), d = hypot(f.x - p.x, f.z - p.z); f.step(dt, api);
    if (!w) S.note = 'Síguelo a pie, que en coche te ve';
    // Among people: anybody but him and those of the story.
    const near = o => o !== f.n && hypot(o.x - p.x, o.z - p.z) < 3, crowd = api.actors.some(n => n.who.startsWith('Crucerista') && near(n)) || npcs.some(n => n.live && near(n));
    if (S.halt > 0) {
      S.halt -= dt; const looks = S.halt < s.stay && S.halt > .4;
      if (looks && !S.back) { S.back = true; f.order({ face: 'player', eyes: 'player' }) }
      const seen = looks && d < 34 && !crowd && w && sees(f, w);
      if (seen) S.risk += (d < 16 ? .5 : .26) * dt;
      S.note = !looks ? 'Se para: métete entre la gente' : crowd ? 'Mira hacia atrás: no te muevas del grupo' : d >= 34 || !w || !sees(f, w) ? 'Mira hacia atrás: no te ve' : 'Te está mirando: métete entre la gente';
      if (S.halt <= 0) { S.back = false; f.order({ face: null, eyes: null, pose: 'rest' }) }
    } else if (!f.p.walk) {
      if (S.i >= s.path.length) { if (d < 45) return api.next(); S.note = 'Se te va: corre' }
      else {
        const run = []; while (S.i < s.path.length) { run.push(s.path[S.i++]); if (s.turns.includes(S.i - 1)) break }
        f.order({ walk: run, v: s.v }); S.next = s.turns.includes(S.i - 1)
      }
    } else if (S.next && f.p.walk.length === 1 && hypot(f.p.walk[0][0] - f.x, f.p.walk[0][1] - f.z) < .5) { f.p.walk = null; S.next = false; S.halt = s.stay + 1.6; f.order({ pose: 'phone' }); const l = s.warn?.[S.n = S.n ?? 0]; S.n++; if (l && !api.talking()) api.say(l) }
    if (!(S.halt > 0)) {
      if (d < s.near) { S.risk += .3 * dt; S.note = 'Demasiado cerca: déjale unos metros' } else S.risk = max(0, S.risk - .1 * dt);
      if (d > s.far - 18) S.note = 'Se te escapa entre la gente: corre'
    }
    S.lost = d > s.far ? S.lost + dt : 0;
    if (S.risk > .12) S.note = (S.note || 'Sospecha') + ' · ' + dots(S.risk);
    if (S.risk >= 1) return api.fail('Se ha dado cuenta de que lo sigues');
    if (S.lost > 6) return api.fail('Lo has perdido entre la gente')
  },
  aims: (s, S) => S.f ? [{ x: S.f.x, z: S.f.z, r: 2, over: 2 }] : []
});

// ---- the cable car ----
// {type: 'teleferico', up, seconds, to: {x, z, a}, who, mates: 'name name', looks: [seconds, ...], title, below, landed, under}: a ride in the cabin,
// with the view of the bay. Going up, `who` is in the cabin ahead and looks back now and then: down, under the window.
const STOPS = [[7917, -317, 11], [8198, -384, 9], [8326, -418, 26], [8429, -444, 18], [8474, -455, 9]];
// On the side of each span where no other cabin hangs: they change over inside the middle station.
function cable() {
  const top = STOPS.map(([x, z, h]) => [x, elevation(x, z) + h, z]), pts = [];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, a = top[i], b = top[i + 1], sag = i ? 5 : 13;
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) * .5, a[2] + (b[2] - a[2]) * t + 2.6 * clamp((i + t - 1) * 45, -1, 1)])
  }
  const long = [0]; for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + hypot(...pts[i].map((v, k) => v - pts[i - 1][k])));
  return { long: long.at(-1), at(s) { s = clamp(s, 0, long.at(-1) - .01); let i = 1; while (long[i] < s) i++; const k = (s - long[i - 1]) / (long[i] - long[i - 1]); return pts[i].map((v, j) => pts[i - 1][j] + (v - pts[i - 1][j]) * k) } }
}
const HANG = 5.5, cabins = [];
// Open windows all round; the floor at 0 and the arm up to the cable.
function cabin(i) {
  if (cabins[i]) return cabins[i];
  const g = new T.Group(), add = (x, y, z, w, h, d, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), painted(c, .2)); m.position.set(x, y, z); m.frustumCulled = false; g.add(m) };
  add(0, -.06, 0, 3.6, .12, 2.1, 0x3a4044); add(0, 2.86, 0, 3.7, .12, 2.2, 0xf1efe6); add(0, 4.15, 0, .16, 2.6, .16, 0x3b4040); add(0, 5.45, 0, 1.2, .16, .22, 0x3b4040);
  for (const s of [-1, 1]) {
    add(s * 1.77, .48, 0, .06, .96, 2.1, 0xc33f2e); add(0, .48, s * 1.02, 3.6, .96, .06, 0xc33f2e); add(s * 1.77, 2.72, 0, .06, .2, 2.1, 0xc33f2e); add(0, 2.72, s * 1.02, 3.6, .2, .06, 0xc33f2e);
    add(0, 1, s * .97, 3.5, .05, .07, 0xd8dcd8); for (const x of [-1.76, -.6, .6, 1.76]) add(x, 1.8, s * 1.02, .06, 1.7, .06, 0x8a2f26)
  }
  scene.add(g); g.visible = false; return cabins[i] = g
}
addStep('teleferico', {
  enter(s, S) {
    bare(); S.risk = 0; S.s = 0; const line = S.line = cable(), v = line.long / s.seconds;
    S.at = q => line.at(s.up ? q : line.long - q); S.speed = v;
    const mine = S.mine = cabin(0), his = S.his = s.who ? cabin(1) : null;
    lend(S, () => { mine.visible = false; if (his) his.visible = false; const w = hub.walker; if (w && S.boarded) { w.task = null; w.thirdPerson = true; w.crouch = false; w.cam = null } });
    black(S, s.title, s.below, () => {
      const w = hub.walker; if (!w) return; S.boarded = true; w.thirdPerson = false; w.crouch = false; w.yaw = s.up ? PI / 2 + .1 : -PI / 2; w.pitch = s.up ? .38 : -.12;
      const ride = () => { const [x, y, z] = S.at(S.s); const o = { x: x + (s.up ? 1 : -1) * .7, z: z + .1, y: y - HANG, water: null }; o.lastX = o.x; o.lastZ = o.z; o.lastY = o.drawY = o.y; return o };
      Object.assign(w, ride()); w.cam = null; w.vx = w.vz = 0; w.air = false; w.task = { act: 'idle', t: 0, dur: 1e6, at: ride };
      mine.visible = true; if (his) { his.visible = true; S.f = new Extra(s.who, 0, 0, PI / 2) }
      S.mates = s.mates?.split(' ').map((who, i) => new Extra(who, 0, 0, i ? 2.4 : .6)) || []
    })
  },
  play(s, S, dt, api) {
    if (S.black) dark(S, dt);
    const w = hub.walker; if (S.end) { if (!S.black) api.next(); return }
    if (!S.boarded || !w) return;
    S.s = min(S.line.long, S.s + S.speed * dt * min(1, .25 + S.s / 12) * min(1, .2 + (S.line.long - S.s) / 14));
    const place = (g, q) => { const [x, y, z] = S.at(q); g.position.set(x, y - HANG, z); g.rotation.set(.012 * sin(S.t * .9), -.24, .008 * sin(S.t * .7)); return [x, y - HANG, z] };
    const [x, y, z] = place(S.mine, S.s), sway = hub.cinema.on ? 0 : .014 * sin(S.t * 1.3);
    S.mates.forEach((m, i) => { m.n.x = x + [-1.2, -1.35][i]; m.n.z = z + [-.5, .45][i]; m.p.floor = y; m.step(dt, api) });
    w.y = w.drawY = y + sway; w.act = S.low ? 'crouch' : 'idle'; w.crouch = !!S.low;
    if (S.f) {
      const lead = min(S.line.long, S.s + 24), [X, Y, Z] = place(S.his, lead); S.f.n.x = X + .3; S.f.n.z = Z; S.f.p.floor = Y;
      const t = s.looks.find(t => S.t > t && S.t < t + 4.6), looks = t !== undefined && S.t > t + 1.7;
      if (t !== S.turn) { S.turn = t; if (t === undefined) S.f.order({ face: [X + 60, Y, Z, 1], eyes: null, pose: 'rest' }); else S.f.order({ pose: 'phone' }) }
      if (looks && !S.back) S.f.order({ face: 'player', eyes: 'player' }); S.back = looks;
      S.f.step(dt, api);
      if (looks && !S.low) S.risk += .42 * dt; else S.risk = max(0, S.risk - .05 * dt);
      S.note = t === undefined ? s.text : S.low ? 'Quieto: está mirando hacia tu cabina' : looks ? 'Te está viendo: agáchate' : 'Se va a volver: agáchate bajo la ventana';
      if (S.risk > .1) S.note += ' · ' + dots(S.risk);
      if (S.risk >= 1) return api.fail('Te ha reconocido desde la otra cabina')
    }
    S.prompt = s.up ? [S.low ? 'Levantarte' : 'Agacharte bajo la ventana', () => { S.low = !S.low; whoosh() }] : null;
    if (S.s >= S.line.long - .3 && !api.talking() || S.s >= S.line.long - .02 && S.t > s.seconds + 25) { S.end = true; black(S, s.landed, s.under, () => { S.boarded = false; S.mine.visible = false; if (S.his) S.his.visible = false; w.thirdPerson = true; put(s.to.x, s.to.z, s.to.a) }) }
  },
  aims: () => []
});

// ---- the camera he leaves on his backpack ----
// {type: 'quitar', who, x, z, bag: [x, z], monos: [[x, z], ...], place: {x, z, a}, turn: [lines], ape: [lines]}: he takes pictures,
// writes them down and looks behind him. The camera is only within reach while he writes.
const ROUND = [['foto', 6], ['mira', 2.8], ['apunta', 6.5]];
addStep('quitar', {
  enter(s, S) {
    bare(); S.f = new Extra(s.who, s.x, s.z, -PI / 2); S.risk = 0; S.k = 0; S.left_ = 3; S.mode = 'foto'; S.f.order({ pose: 'brow' });
    S.cam = object('camara'); S.bag = object('mochilaGris'); const y = elevation(...s.bag); S.bag.position.set(s.bag[0], y, s.bag[1]); S.bag.visible = S.cam.visible = true;
    S.apes = s.monos.map(([x, z], i) => { const g = object('mono').clone(); g.visible = true; g.position.set(x, elevation(x, z), z); g.rotation.y = i * 2.1; scene.add(g); return { g, x, z, t: 0 } });
    lend(S, () => { S.cam.visible = S.bag.visible = false; for (const a of S.apes) a.g.removeFromParent() })
  },
  play(s, S, dt, api) {
    const w = hub.walker, f = S.f; f.step(dt, api); if (!w) { S.note = 'A pie'; return }
    const d = hypot(f.x - w.x, f.z - w.z), v = w.speed || 0, by = hypot(s.bag[0] - w.x, s.bag[1] - w.z);
    if ((S.left_ -= dt) <= 0) {
      S.k = (S.k + 1) % 3; [S.mode, S.left_] = ROUND[S.k];
      if (S.mode === 'foto') f.order({ pose: 'brow', face: [s.x - 30, 0, s.z + 4], eyes: null }); else if (S.mode === 'apunta') f.order({ pose: 'notes', face: [s.x - 30, 0, s.z + 4], eyes: null }); else f.order({ pose: 'rest', face: [s.x - 2, 0, s.z - 30], eyes: null });
      if (S.mode === 'mira' && !S.told) { S.told = true; api.say(s.turn) }
    }
    if (S.mode === 'foto' && (S.click = (S.click ?? 1) - dt) <= 0) { S.click = 1.7; if (d < 40) shutter() }
    if (S.mode === 'apunta') { S.cam.position.set(s.bag[0], elevation(...s.bag) + .46, s.bag[1]); S.cam.rotation.y = 1 } else { f.p.hand(S.cam.position); S.cam.rotation.y = f.n.h + PI }
    // The macaques give the alarm.
    for (const a of S.apes) {
      a.t = max(0, a.t - dt); a.g.position.y = elevation(a.x, a.z) + (a.t > 5 ? .25 * abs(sin(a.t * 9)) : 0);
      if (!a.t && hypot(a.x - w.x, a.z - w.z) < (w.crouch ? 1.7 : v > 3 ? 7 : 4)) { a.t = 7; cry(); if (d < 45) { S.risk += .22; S.mode = 'mira'; S.k = 1; S.left_ = 3.2; f.order({ pose: 'rest', face: [a.x, 0, a.z], eyes: [a.x, 0, a.z] }); if (!S.aped) { S.aped = true; api.say(s.ape) } } }
    }
    const front = abs(wrap(atan2(w.x - f.x, w.z - f.z) - f.n.h)) < .75, looks = S.mode === 'mira' && front && d < (w.crouch ? 15 : 34) && sees(f, w);
    const heard = S.mode !== 'mira' && !w.crouch && d < (v > 3 ? 15 : v > .4 ? 7 : 0);
    S.risk = max(0, S.risk + (looks ? w.crouch ? .3 : .7 : heard ? .55 : -.07) * dt);
    S.note = S.mode === 'mira' ? 'Mira hacia atrás: quieto' + (w.crouch ? '' : ' y agachado (Z)') : by > 16 ? s.text : S.mode === 'foto' ? 'Tiene la cámara en las manos: espera a que apunte' : w.crouch ? 'Está escribiendo: ahora' : 'Está escribiendo: ahora, agachado (Z)';
    if (S.risk > .08) S.note += ' · ' + dots(S.risk);
    if (S.risk >= 1) return api.fail('Te ha visto venir y se ha ido con las fotos');
    if (S.mode === 'apunta' && by < 1.7) S.prompt = ['Coger la cámara', () => { clink(.3); S.cam.visible = false; put(s.place.x, s.place.z, s.place.a); api.next() }]
  },
  aims: (s, S) => S.f ? [{ x: s.x, z: s.z, r: 2, over: 2 }] : []
});

// ---- away, without laying a hand on him ----
// {type: 'sintocar', who, from: [x, z], x, z, r, lines: [[lines]]}: he stands in the way with his arms open; a touch is what he needs.
addStep('sintocar', {
  enter(s, S) { bare(); S.f = new Extra(s.who, ...s.from, 0, 'hips'); S.f.order({ face: 'player', eyes: 'player' }); S.q = 0; S.talk_ = 5 },
  play(s, S, dt, api) {
    const w = hub.walker, f = S.f; if (!w) return; if (hub.weapon) bare();
    const d = hypot(f.x - w.x, f.z - w.z), gx = s.x - w.x, gz = s.z - w.z, g = hypot(gx, gz) || 1, passed = hypot(f.x - s.x, f.z - s.z) > g + 1;
    // Between the player and the way out, a few steps ahead of where they are going.
    const k = min(g - 1, max(2.2, min(7, d * .8))), tx = passed ? w.x : w.x + gx / g * k + (w.vx || 0) * .35, tz = passed ? w.z : w.z + gz / g * k + (w.vz || 0) * .35, l = hypot(tx - f.x, tz - f.z);
    const v = S.t < 1.2 ? 0 : passed ? 4.1 : min(3.7, l * 2.2); f.order({ walk: v > .3 && l > .3 && d > 1.15 ? [[tx, tz]] : null, v, face: 'player', eyes: 'player' }); if (!(v > .3 && l > .3 && d > 1.15)) f.p.walk = null;
    f.p.pose = d < 6 ? 'abierto' : 'rest'; f.step(dt, api);
    S.note = d < 3 ? 'No lo toques: esquívalo' : s.text;
    if (d < .78) { thud(); return api.fail(s.why) }
    if ((S.talk_ -= dt) <= 0 && !api.talking() && s.lines[S.q]) { api.say(s.lines[S.q++]); S.talk_ = 6 }
    if (api.there({ ...s, on: 'foot' })) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});

// ---- what is seen through a camera ----
// A scene with `visor: true` is framed like the screen of a camera; a shot with `rec: 'text'` writes it in the corner.
const css = document.createElement('style');
css.textContent = '#visor{position:absolute;inset:0;opacity:0;font:650 22px Texto;color:#eef3ee;text-shadow:0 1px 3px #000}#visor.on{opacity:1}#visor svg{width:100%;height:100%;display:block}#visor span{position:absolute;right:10.5vw;top:20vh}#visor u{position:absolute;left:10.5vw;top:20vh;text-decoration:none}';
document.head.append(css);
const visor = document.createElement('div'); visor.id = 'visor';
visor.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="none"><g fill="none" stroke="#eef3ee" stroke-width=".35"><path d="M13 24V16H25M147 24V16H135M13 66V74H25M147 66V74H135M76 45H84M80 41V49"/></g></svg><u></u><span></span>';
document.getElementById('cine').prepend(visor);
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); const f = hub.cinema?.film, on = !!f?.sc.visor && f.phase === 'play' && f.dark < .5; visor.classList.toggle('on', on); if (!on) return;
    const [n, day] = (f.shot.rec || '').split('|'); if (visor.children[2].textContent !== day) { visor.children[1].textContent = n; visor.children[2].textContent = day; shutter() }
  }
}
export { Extra, sees, dark, black, put, dots, shutter, here };
