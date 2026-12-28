import { hub } from '../../core/hub.js';
import { T, scene } from '../../scene/world.js';
import { craftModel } from '../../scene/craftmodels.js';
import { crash, thud, tone } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { addStep } from '../pasos.js';
import { addLooks, painted } from '../staging.js';
import { addThings } from '../platos/util.js';
import { bare, gap, wrap } from './acto1-pasos.js';
import { Nave, SEATS, crewed, keep, sitter, swims } from './acto1-mar.js';
import { glow } from './acto1-rescate.js';
import { berth, climb, cluster } from './acto3-2-fiesta.js';

// H19: two boats across the Strait, the load, the levante, and the way back for Grillo.
const { PI, sin, cos, min, max, hypot, abs, atan2, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), swell = (x, z) => hub.waveHeight?.(x, z) || 0;
SEATS.patrullera ??= [];

const FARDO = [[0, .2, 0, .62, .4, .44, 0x6d6552], [0, .2, 0, .64, .05, .46, 0x3a3a34], [0, .2, 0, .06, .42, .46, 0x3a3a34]];
addThings({
  fardoGoma: () => FARDO.map(b => [...b]),
  // Water inside a boat, up to the shins.
  anegada: () => [[0, 0, .6, 1.5, .02, 3.9, 0x1c3a42], [0, 0, -1.7, 1.0, .02, .8, 0x1c3a42]],
  vacia: () => [[0, .0, 0, .26, .3, .18, 0xd8dcd6], [0, .18, 0, .08, .07, .08, 0x2f5f9a], [0, .16, .05, .05, .04, .12, 0xd8dcd6]],
  // The light on the arch of the old boat, put out.
  apagado: () => [[0, 2.36, 1.96, .1, .12, .1, 0x1c2226]],
  // Marks for what is drawn from here: Saúl's watch from close by, at an hour, and a light that sweeps the water.
  esfera152: () => [[0, -.004, 0, .001, .001, .001, 0]], esfera249: () => [[0, -.004, 0, .001, .001, .001, 0]], barrido: () => [[0, 0, 0, .001, .001, .001, 0]], chapuzon: () => [[0, 0, 0, .001, .001, .001, 0]]
});
addLooks({
  // Grillo with the vest on. The man of the other boat.
  GrilloChaleco: {colour: '#c9dd6b', kind: 'jacket', skin: 0xcb9068, top: 0xe2602a, bottom: 0x23262d, hair: 0x241813, face: 6, tall: .95, wide: 1.0, idle: true},
  PatrónAlba: {colour: '#b8b0a0', kind: 'jacket', skin: 0xb97f58, top: 0x2f3a34, bottom: 0x2b2f33, hair: 0x15110f, face: 5, tall: 1.02, wide: 1.08}
});

// ---- the watch with the green dial ----
const dials = new Map();
function dial(h, m) {
  const key = h + ':' + m; if (dials.has(key)) return dials.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), P = 256; g.translate(P, P);
  const q = g.createRadialGradient(-60, -80, 20, 0, 0, 256); q.addColorStop(0, '#2f7f5c'); q.addColorStop(1, '#123c2b'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 254, 0, 7); g.fill();
  const hand = (a, l, w, col, back = 30) => { g.save(); g.rotate(a); g.fillStyle = '#0008'; g.fillRect(-w / 2 + 4, -l + 5, w, l + back); g.fillStyle = col; g.fillRect(-w / 2, -l, w, l + back); g.restore() };
  for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * PI / 30); g.fillStyle = '#e8eee6'; if (i % 5) g.fillRect(-1.5, -236, 3, 12); else g.fillRect(-5, -236, 10, i % 15 ? 34 : 48); g.restore() }
  g.fillStyle = '#dfe8dc'; g.font = '600 26px Georgia, serif'; g.textAlign = 'center'; g.fillText('AUTOMATIC', 0, 96);
  hand((h % 12 + m / 60) * PI / 6, 128, 17, '#f2f4ee'); hand(m * PI / 30, 196, 11, '#f2f4ee'); hand(.62 * 2 * PI, 210, 3, '#d8b04a', 50); g.fillStyle = '#c7ccd0'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; dials.set(key, t); return t
}
// The case, the dial and the strap round the wrist, lit enough to be read at night. y is up through the glass.
function watch(h, m) {
  const arm = [[.031, .029, .1, 0xc98f66, .04], [.043, .04, .14, 0x1f6b45, -.085], [.029, .034, .06, 0xc98f66, .112]].map(([r, q, l, c, x]) => { const o = new T.Mesh(new T.CylinderGeometry(r, q, l, 14).rotateZ(PI / 2), painted(c)); o.scale.y = .78; o.position.set(x, -.0235, 0); return o });
  const add = (geo, color, y, k = {}) => { const o = new T.Mesh(geo, new T.MeshBasicMaterial({ color, fog: false, ...k })); o.position.y = y; return o }, R = .021;
  return [add(new T.CylinderGeometry(R * 1.16, R * 1.1, .009, 40), 0x7f878c, .003), add(new T.CylinderGeometry(R * 1.08, R * 1.16, .003, 40), 0xaeb6ba, .009), add(new T.CircleGeometry(R, 48).rotateX(-PI / 2), 0xb9c4bc, .0112, { map: dial(h, m) }),
    ...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => { const o = add(new T.BoxGeometry(.021 - i * .0006, .0035, .0085), i % 2 ? 0x8b9398 : 0x757d82, .003 - i * i * .0016); o.position.z = s * (.0275 + i * .0082); o.rotation.x = s * i * .22; return o })), add(new T.CylinderGeometry(.0028, .0028, .006, 10).rotateZ(PI / 2), 0x9aa2a6, .004)].map((o, i, l) => { if (i === l.length - 1) o.position.x = R * 1.25; return o }).concat(arm)
}

// ---- a beam over the water ----
const haze = k => new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: k } },
  vertexShader: 'varying float d; void main(){ d = clamp(-position.z, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float k; varying float d; void main(){ gl_FragColor = vec4(vec3(.86, .94, 1.) * k * pow(1. - d, 1.5), 1.); }'
});
const pool = (() => { let map; return () => map ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffffffd0'); q.addColorStop(.45, '#ffffff70'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c) })() })();
class Beam {
  constructor(reach, k = .16, wide = .13) {
    this.reach = reach; this.held = wide < .1; this.g = new T.Group(); this.cone = new T.Mesh(new T.CylinderGeometry(wide, .002, 1, 24, 6, true).rotateX(-PI / 2).translate(0, 0, -.5), haze(k)); this.lamp = glow(); this.lamp.material.color.set(0xeaf4ff);
    this.spot = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: pool(), color: 0xbfd6e2, transparent: true, opacity: .5, depthWrite: false, depthTest: false, fog: false, blending: T.AdditiveBlending })); this.spot.renderOrder = 6;
    for (const m of [this.cone, this.spot]) m.frustumCulled = false; scene.add(this.g, this.spot, this.lamp); this.g.add(this.cone); this.show(false)
  }
  // From x, y, z towards bearing a; it meets the sea at `d` metres.
  at(x, y, z, a, d = this.reach * .6) { this.show(true); this.g.position.set(x, y, z); this.g.rotation.set(-atan2(y, d), -a, 0, 'YXZ'); this.g.scale.setScalar(this.reach); this.lamp.position.set(x, y, z); this.lamp.scale.setScalar(1.5 + this.reach * .012); const X = x + sin(a) * d, Z = z - cos(a) * d; this.spot.position.set(X, swell(X, Z) + .1, Z); this.spot.rotation.y = -a; this.spot.scale.set(d * (this.held ? .55 : .3), 1, d * (this.held ? 1.1 : .95)) }
  show(on) { this.g.visible = this.spot.visible = on; this.lamp.visible = on && !this.held }
}
const type = () => { const t = hub.story; return t?.mission?.steps[t.step]?.type };
let sweep = null, torch = null, clock = 0;
(function look() {
  requestAnimationFrame(look); const now = performance.now() / 1000, f = hub.cinema?.film, up = f?.built && !f.back ? f : null; clock = now;
  if (up) for (const [k, h, m] of [['esfera152', 1, 52], ['esfera249', 2, 49]]) { const o = up.things.get(k); if (o && !o.g.userData.done) { o.g.userData.done = true; o.g.add(...watch(h, m)) } }
  if (up?.cast.has('GrilloChaleco') && up.cast.has('Grillo')) up.cast.get('GrilloChaleco').talk = up.cast.get('Grillo').talk;
  const c = up?.things.get('chapuzon'); if (c && !c.o.hide && !c.g.userData.done) { c.g.userData.done = true; hiss(.5); thud() }
  const b = up?.things.get('barrido'); if (b) { sweep ??= new Beam(420, .2); const p = b.g.position; if (b.o.hide) sweep.show(false); else sweep.at(p.x, p.y, p.z, (b.o.from ?? 0) + (b.o.wide ?? .5) * sin(now * .6), 190) }
  else if (up || type() !== 'cruce') sweep?.show(false);
  if (up || type() !== 'foco') torch?.show(false)
})();

// ---- Grillo's boat ----
const other = o => keep('grillo', o.from, o.to, () => { const b = new Nave('lancha', { x: o.x, z: o.z, a: o.a, paint: 0x7d8f96 }, []); return { b, off: () => b.off() } }).b;
const manned = b => { b.crew ??= crewed(b.g, 'lancha', [sitter('GrilloChaleco', 0)]); return b };
// Beside the player's boat, as fast as it takes. `top`: his ceiling.
function abreast(b, side, back, top) { const X = hub.x + cos(hub.angle) * side - sin(hub.angle) * back, Z = hub.z + sin(hub.angle) * side + cos(hub.angle) * back, d = hypot(X - b.x, Z - b.z); b.path = d > 9 ? [[X, Z]] : b.path && [[X + sin(hub.angle) * 30, Z - cos(hub.angle) * 30]]; b.top = min(top, max(0, hub.speed) + clamp((d - 9) * .5, -2, 14)); if (d <= 9) { b.path = hub.speed > 2 ? [[b.x + sin(hub.angle) * 40, b.z - cos(hub.angle) * 40]] : null } return d }
const mineOf = s => berth('suya', s.boat).c;
// On foot or in the water by mistake: back aboard.
const aboard = (s, S) => { const c = mineOf(s); if (!hub.walker && hub.craft === c) return true; S.note = 'Vuelve a tu lancha'; if (hub.walker && gap(c) < 11) S.prompt = ['Subir a la lancha', () => climb(c)]; return false };
const bales = (n, where) => { const g = []; for (let i = 0; i < n; i++) { const [x, y, z] = where[i]; for (const [X, Y, Z, w, h, d, c] of FARDO) g.push([X + x, Y + y, Z + z, w, h, d, c]) } return g };
const DECK = [[-.45, .5, -1.7], [.4, .5, -1.7], [-.45, .5, -1.2], [.4, .5, -1.2], [-.02, .9, -1.45], [-.45, .5, 3.0], [.4, .5, 3.0], [-.02, .9, 3.0], [-.02, .5, -2.2], [-.45, .9, -1.45], [.42, .9, -1.45], [-.45, .9, 3.0]], HIS = [[-.38, .3, -.1], [.0, .3, 1.2], [-.5, .3, 1.2], [-.25, .7, 1.2], [.5, .3, 1.2], [.25, .7, 1.2]];
// What is on a deck, drawn again when it changes.
function load(model, key, n, where) { if (!model) return; const u = model.userData; if (u[key + 'n'] === n && (u[key]?.parent || !n)) return; u[key]?.removeFromParent(); u[key + 'n'] = n; u[key] = n ? cluster(bales(n, where)) : null; if (n) model.add(u[key]) }

// Holds the player's boat beside another one, `side` metres to its right.
function moor(n, side, dt) { const k = min(1, dt * 1.4), q = hub.craft; hub.keys = {}; hub.speed = 0; q.v = q.slide = q.spin = 0; hub.x += (n.x + cos(n.a) * side - hub.x) * k; hub.z += (n.z + sin(n.a) * side - hub.z) * k; hub.angle += wrap(n.a - hub.angle) * k }
// {type: 'costa', boat, other, text}: aboard the boat on the beach, with Grillo going for his.
addStep('costa', {
  enter(s, S) { bare(); S.new = true },
  play(s, S, dt, api) {
    const c = mineOf(s), b = other(s.other); if (S.new) {
      // Everything back on the beach, after a failure too.
      S.new = false; b.crew?.removeFromParent(); b.crew?.dispose?.(); b.crew = null; b.path = null; Object.assign(b, { x: s.other.x, z: s.other.z, a: s.other.a, v: 0, sink: 0, list: 0 }); load(b.g, 'fardos', 0, HIS); load(c.model, 'suyos', 0, DECK); if (hypot(c.x - s.boat.x, c.z - s.boat.z) > 30) { if (hub.craft === c && hub.walker) hub.shedCraft(); if (hub.craft !== c) hub.leaveCraft(c, s.boat) } }
    if (!hub.walker) { if (hub.craft === c) { manned(other(s.other)); return api.next() } S.note = hub.craft ? 'Esa no: la otra' : s.text; return }
    if (gap(c) < 13) S.prompt = ['Empujar la lancha y subir', () => { thud(); climb(c) }]
  },
  aims: s => [{ x: s.boat.x, z: s.boat.z, r: 4, over: 2.8 }]
});
// {type: 'cruce', x, z, r, boat, other, patrol: {path, v, say, near}, why}: across, lights out, with Grillo alongside. A patrol boat goes by with
// its light: whoever stays in it is seen.
addStep('cruce', {
  enter(s, S) { bare(); S.seen = 0 },
  play(s, S, dt, api) {
    const b = manned(other(s.other)); if (!aboard(s, S)) return; const far = abreast(b, 9.5, -9, 43), o = s.patrol;
    if (far > 260) { b.x = hub.x + cos(hub.angle) * 40; b.z = hub.z + sin(hub.angle) * 40 }
    const p = keep('patrulla', s.id, s.id, () => { const [x, z] = o.path[0], n = new Nave('patrullera', { x, z, a: atan2(o.path[1][0] - x, z - o.path[1][1]), paint: 0xffffff }, ['Agente']); const round = () => n.go([...o.path.slice(1), o.path[0]], o.v, round); round(); return { n, off: () => { n.off(); sweep?.show(false) } } }).n;
    sweep ??= new Beam(300, .2); const a = p.a + 1.9 * sin(S.t * .42); sweep.at(p.x, 5.2, p.z, a, 130);
    const d = gap(p), off = abs(wrap(atan2(hub.x - p.x, p.z - hub.z) - a)), lit = d < 215 && off < .16 + 6 / max(20, d) || d < 45;
    if (!S.told && d < 480) { S.told = true; api.say(o.say) }
    S.seen = clamp(S.seen + (lit ? (d < 90 ? .8 : .5) : -.12) * dt, 0, 1); S.note = lit ? '¡Sal de la luz!' : d < 420 ? 'Esquiva la luz de la patrullera' : s.text;
    if (S.seen >= 1 || d < 11) return api.fail(s.why); if (gap(s) < s.r) { if (S.told && !S.free) { S.free = true; api.say(o.clear) } api.next() }
  },
  aims: s => [{ x: s.x, z: s.z, r: 12, y: 0 }]
});
// {type: 'lejos', x, z, a, title, below, clock, other}: some hours of sea nobody needs to sail; both boats are there afterwards.
addStep('lejos', {
  play(s, S, dt, api) {
    const c = document.getElementById('curtain'); hub.keys = {}; if (hub.craft) hub.craft.v *= .97;
    if (!S.on) { if (api.talking() && S.t < 12) return; S.on = true; S.k = 0; c.children[0].textContent = s.title || ''; c.children[1].textContent = s.below || ''; c.classList.add('on') }
    S.k += dt;
    if (S.k > .9 && !S.moved) {
      S.moved = true; hub.setHour(s.clock, true); if (hub.walker) climb(mineOf(s)); hub.x = s.x; hub.z = s.z; hub.angle = hub.camAngle = s.a; hub.speed = 0; const q = hub.craft; if (q) { q.v = q.slide = q.spin = 0; q.x = s.x; q.z = s.z; q.a = s.a }
      if (s.other) { const b = manned(other(s.other)); b.x = s.x + cos(s.a) * 15; b.z = s.z + sin(s.a) * 15; b.a = s.a; b.v = 0; b.path = null } hub.lastChunk = null; hub.invalidate()
    }
    if (S.k > 2.9) { c.classList.remove('on'); api.next() }
  },
  aims: () => []
});
// {type: 'cargar', x, z, a, who, count, boat, other, verb, meet, lines, done}: alongside the boat that waits, taking the load over when both hulls are level.
const CREST = t => sin(t * 1.9) * .75 + .25 * sin(t * 3.1);
addStep('cargar', {
  enter(s, S) { bare(); S.n = 0; S.wait = 0 },
  play(s, S, dt, api) {
    const b = manned(other(s.other)), n = keep('alba', s.id, s.keep || s.id, () => { const q = new Nave('semirrigida', { x: s.x, z: s.z, a: s.a, paint: 0x1d2226 }, s.who); return { q, off: () => q.off() } }).q; if (!aboard(s, S)) return;
    const d = gap(n), c = mineOf(s); load(c.model, 'suyos', S.n * 2, DECK); load(b.g, 'fardos', S.n, HIS); load(n.g, 'fardos', 6 - S.n > 0 ? 6 - S.n : 0, DECK);
    if (hypot(b.x - n.x, b.z - n.z) > 220) { b.x = n.x + 34; b.z = n.z - 30 }
    b.path = null; if (hypot(b.x - n.x, b.z - n.z) > 9) { b.path = [[n.x + cos(n.a) * 4.6, n.z + sin(n.a) * 4.6]]; b.top = min(14, hypot(b.x - n.x, b.z - n.z) * .4) } else b.a += wrap(n.a - b.a) * min(1, dt);
    if (!S.met) { S.note = d > 22 ? s.text : 'Suelta gas y arrímate'; if (d < 22 && abs(hub.speed) < 5) { S.met = true; api.say(s.meet) } return }
    // Made fast to it, gunwale to gunwale, until everything is over.
    moor(n, -3.2, dt);
    if (S.n >= s.count) { S.note = s.text2; if (!api.talking() && (S.end = (S.end || 0) + dt) > .6) api.next(); return }
    // The swell brings the two gunwales level now and then; that is when it is passed over.
    S.wait -= dt; const h = CREST(S.t), level = abs(h) < .3; S.note = 'Pasa la carga cuando las dos lanchas estén a la misma altura (' + S.n + '/' + s.count + ')';
    if (S.wait <= 0 && !api.talking()) { S.prompt = [level ? s.verb + ' · ¡Ahora!' : s.verb, () => { if (level) { S.n++; S.wait = .7; thud(); api.say(s.lines[S.n - 1]) } else { S.wait = 1.3; crash(.3); api.say([s.slip[S.slips = ((S.slips ?? -1) + 1) % s.slip.length]]) } }] }
  },
  aims: s => [{ x: s.x, z: s.z, r: 8, y: 0, over: 4 }]
});
// {type: 'levante', path: [[x, z], …], boat, other, call, slow: [[metres, lines], …], stop, back}: home with the load; the wind gets up and Grillo stays behind.
addStep('levante', {
  enter(s, S) { bare(); S.k = 0; S.gone = 0 },
  play(s, S, dt, api) {
    const b = manned(other(s.other)), c = mineOf(s); if (!aboard(s, S)) return; load(c.model, 'suyos', 12, DECK); load(b.g, 'fardos', 6, HIS);
    const end = s.path.at(-1), left = hypot(b.x - end[0], b.z - end[1]), all = S.all ??= left, k = clamp(1 - left / all, 0, 1), d = gap(b); c.v = min(c.v, 27);
    if (!S.go) { S.go = true; b.go(s.path, 20, () => { S.stop = true; api.say(s.stop) }) }
    // From smooth to black: his engine takes water little by little.
    if (k > .3 && !S.wind) { S.wind = true; hub.setWeather('levante', false); hub.setHour(1.5, true); api.say(s.call) }
    if (b.path) b.top = k < .3 ? min(26, max(10, hub.speed + 1)) : 17 - 9 * k; b.sink = max(0, k - .3) * .28; b.list = .1 * max(0, k - .4) * sin(S.t * 1.3);
    const q = s.slow[S.gone]; if (q && k > q[0] && !api.talking()) { S.gone++; api.say(q[1]) }
    if (d > 420) { S.lost = (S.lost || 0) + dt; S.note = 'Has dejado atrás a Grillo: da la vuelta'; if (S.lost > 12 && !api.talking()) { S.lost = 1; api.say(s.back) } return } S.lost = 0;
    S.note = S.stop ? d < 17 ? abs(hub.speed) > 3 ? 'Suelta gas' : 'Ponte borda con borda' : 'Grillo se ha parado: vuelve a por él' : !S.wind ? s.text : d > 150 ? 'Grillo se queda atrás: espéralo' : 'No pierdas a Grillo de vista';
    if (S.stop && d < 17 && abs(hub.speed) < 3.5 && !api.talking()) api.next()
  },
  aims: (s, S) => { const b = other(s.other); return S.wind || S.stop ? [{ x: b.x, z: b.z, r: 5, y: 0, over: 4 }] : [{ x: s.path.at(-1)[0], z: s.path.at(-1)[1], r: 12, y: 0 }] }
});
// Static on the radio, louder as there is less of him.
const hiss = k => { const ac = sfxContext(); if (!ac) return; const n = ac.sampleRate * .5 | 0, q = ac.createBuffer(1, n, ac.sampleRate), d = q.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = .8; g.gain.value = k; s.buffer = q; s.connect(f); f.connect(g); g.connect(hub.master || ac.destination); s.start(); tone(ac, ac.currentTime, 1250, 1240, .04, k * .5) };
// {type: 'playa', x, z, r, boat, top, hours: [from, to], radio: [[part of the way, lines], …]}: the load to the beach, heavy and slow. Grillo's radio goes by
// the way covered, so that nobody misses how it ends. Nothing here can be done sooner.
addStep('playa', {
  enter(s, S) { bare(); S.i = 0; S.best = 0 },
  play(s, S, dt, api) {
    const c = mineOf(s); if (!aboard(s, S)) return; load(c.model, 'suyos', s.empty ? 0 : 12, DECK); const p = hub.craft; if (s.other) { const b = manned(other(s.other)), u = b.g.userData; b.path = null; b.sink = .3; if (!u.oscura) { u.oscura = cluster([[0, 2.36, 1.96, .1, .12, .1, 0x1c2226]]); b.g.add(u.oscura) } }
    if (!s.empty && p.v > s.top) p.v += (s.top - p.v) * min(1, dt * 2);
    const left = gap(s); S.all ??= left; S.best = max(S.best, clamp(1 - left / S.all, 0, 1));
    const h = s.hours[0] + (s.hours[1] - s.hours[0]) * S.best; if (abs(hub.clock.hour - h) > .012) hub.setHour(h, true);
    const q = s.radio[S.i]; if (q && S.best >= q[0] && !api.talking()) { S.i++; hiss(s.empty ? .05 : .02 + .05 * S.best); api.say(q[1]) }
    if (left < s.r && (s.empty || abs(hub.speed) < 5) && (S.i >= s.radio.length || s.empty) && !api.talking()) return api.next(); if (left < s.r && !s.empty && abs(hub.speed) >= 5) S.note = 'Suelta gas'
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r > 40 ? 12 : 7, y: 0 }]
});
// {type: 'descargar', x, z, count, verb, lines, boat}: hands on the beach take it from the bow, one at a time.
addStep('descargar', {
  enter(s, S) { bare(); S.n = 0; S.wait = 0 },
  play(s, S, dt, api) {
    const c = mineOf(s); if (!aboard(s, S)) return; load(c.model, 'suyos', 12 - S.n * 2, DECK); if (gap(s) > 30) { S.note = 'Arrímate a la orilla'; return } const done = S.n >= s.count; moor({ x: s.x, z: s.z, a: done ? PI / 2 : -PI / 2 }, 0, dt); S.wait -= dt; S.note = s.text + ' (' + S.n + '/' + s.count + ')';
    // They come and go with it between the boat and the dunes.
    api.actors.filter(n => s.crew.includes(n.who)).forEach((n, i) => { if (!n.trip || n.trip.i >= n.trip.pts.length) n.trip = { pts: [[s.x - 13 - i, s.z - 3 + i * 5], [s.x - 36, s.z - 6 + i * 9]], v: 3.4, i: 0, stop: .5, t: i * .8 } });
    if (done) { if (!api.talking() && abs(wrap(hub.angle - PI / 2)) < .25) api.next(); return } if (S.wait <= 0) S.prompt = [s.verb, () => { S.n++; S.wait = 1.1; thud(); api.say(s.lines[S.n - 1]) }]
  },
  aims: s => [{ x: s.x, z: s.z, r: 7, y: 0 }]
});
// {type: 'foco', x, z, r, boat, clues: [{x, z, what, say}], wreck: {x, z}, quiet: [[seconds, lines], …]}: the light goes where one looks. What floats leads down
// the wind, from one thing to the next, to the boat that has turned over.
const afloat = (kind, x, z) => { const g = kind === 'casco' ? craftModel('lancha', { paint: 0x7d8f96 }) : cluster({ garrafa: [[0, 0, 0, .3, .34, .22, 0xd8dcd6], [0, .22, 0, .09, .09, .09, 0x2f5f9a]], fardo: FARDO, remo: [[0, 0, 0, .07, .06, 2.1, 0xc9b27e], [0, 0, -1.1, .2, .04, .5, 0xe2602a]], gorra: [[0, .03, 0, .24, .12, .24, 0x6a2f2c], [0, 0, -.18, .22, .03, .16, 0x6a2f2c]] }[kind]); g.rotation.order = 'YXZ'; g.scale.setScalar(kind === 'casco' ? 1 : 1.9); scene.add(g); let lit = null; if (kind !== 'casco') g.material = lit = new T.MeshBasicMaterial({ fog: false }); return { g, lit, x, z, kind, a: random() * 6 } };
addStep('foco', {
  enter(s, S) { bare(); S.i = 0; S.look = 0; S.talks = null },
  play(s, S, dt, api) {
    const all = keep('restos', s.id, s.id, () => { const list = [...s.clues.map(q => afloat(q.what, q.x, q.z)), afloat('casco', s.wreck.x, s.wreck.z)]; return { list, off() { for (const o of list) o.g.removeFromParent() } } }).list;
    for (const o of all) { const big = o.kind === 'casco', h = swell(o.x, o.z); o.g.position.set(o.x, h + (big ? .34 : .02), o.z); o.g.rotation.set(.1 * sin(clock * 1.1 + o.a), o.a, (big ? PI : 0) + .13 * sin(clock * 1.4 + o.a)) }
    torch ??= new Beam(64, .1, .085); if (!aboard(s, S)) { torch.show(false); return }
    const a = hub.camAngle ?? hub.angle, X = hub.x + sin(hub.angle) * 2.4, Z = hub.z - cos(hub.angle) * 2.4; const q = all[S.i], wreck = S.i === all.length - 1, d = hypot(q.x - X, q.z - Z), off = abs(wrap(atan2(q.x - X, Z - q.z) - a)); torch.at(X, 2.5 + swell(hub.x, hub.z), Z, a, off < .35 ? clamp(d, 16, 48) : 36);
    for (const o of all) if (o.lit) { const D = hypot(o.x - X, o.z - Z), e = abs(wrap(atan2(o.x - X, Z - o.z) - a)); o.lit.color.setScalar(.05 + .95 * clamp(1.5 - e / .16, 0, 1) * clamp(1.6 - D / 50, 0, 1)) }
    S.idle = (S.idle || 0) + dt;
    S.look = clamp(S.look + (d < (wreck ? 75 : 62) && off < .2 + 3 / max(6, d) ? .9 : -.5) * dt, 0, 1);
    S.note = S.look > .15 ? 'Hay algo ahí' : gap(s) > s.r ? 'Vuelve a donde lo dejaste' : s.text;
    if (S.look >= 1 && !S.known) { S.known = true; api.say(wreck ? s.found : s.clues[S.i].say); S.idle = 0; api.aim() }
    if (S.known && !wreck) { S.i++; S.known = false; S.look = 0 } if (wreck && S.known) { S.note = 'Acércate'; if (d < 17) { if (abs(hub.speed) > 4) S.note = 'Suelta gas'; else if (!api.talking()) return api.next() } }
    // Too long with nothing: which way the wind pushes.
    if (S.idle > 34 && !S.known && !api.talking()) { S.idle = 8; const e = wrap(atan2(q.x - hub.x, hub.z - q.z)), way = ['al norte', 'al nordeste', 'al este', 'al sudeste', 'al sur', 'al sudoeste', 'al oeste', 'al noroeste'][(Math.round(e / (PI / 4)) + 8) % 8]; api.say([[s.hint[0], s.hint[1][S.h = ((S.h ?? -1) + 1) % s.hint[1].length].replace('{lado}', way)]]) }
  },
  aims: (s, S) => { const q = S.known && s.wreck; return q ? gap(q) > 95 ? [{ x: q.x, z: q.z, r: 5, y: 0 }] : [] : gap(s) > s.r ? [{ x: s.x, z: s.z, r: 14, y: 0 }] : [] }
});
