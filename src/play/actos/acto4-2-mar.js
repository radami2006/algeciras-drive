import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { T, scene } from '../../scene/world.js';
import { atm } from '../../scene/skystate.js';
import { crash, thud, tick } from '../../scene/sfx.js';
import { addStep } from '../pasos.js';
import { bare, gap, some } from './acto1-pasos.js';
import { Nave, keep } from './acto1-mar.js';
import { glow } from './acto1-rescate.js';
import { painted } from '../staging.js';
import { seaUniforms } from '../../scene/sea.js';

// Act 4, H25: the crossing, the branches on the road, the levante of half past one, the sea in sets of three,
// what is decided without a sound, and the last trip.
const { hypot, sin, cos, atan2, PI, min, max, abs, exp, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), stepNo = (m, id) => m.steps.findIndex(s => s.id === id);
const after = f => { const was = scene.onBeforeRender; scene.onBeforeRender = function (...a) { was?.apply(this, a); f() } };
const between = (m, q) => q && hub.story.step >= stepNo(m, q.from) && hub.story.step <= stepNo(m, q.to);

// ---- at the helm ----
// The player at the helm of that boat, there: after a cut, or when a step is tried again.
function helm(type, [x, z, a]) {
  const c = (hub.fleet || []).filter(c => c.type === type).sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0]; if (!c) return;
  if (hub.craft === c && !hub.walker) { hub.x = c.x = x; hub.z = c.z = z; hub.angle = hub.camAngle = c.a = a; c.v = c.slide = c.spin = hub.speed = 0; hub.lastChunk = null; return }
  if (hub.craft === c) hub.shedCraft(); hub.leaveCraft(c, { x, z, a }); hub.takeWheel({ src: 'craft', car: c }); hub.angle = hub.camAngle = a
}
const steering = type => !hub.walker && hub.craft?.type === type;
// `barco: [x, z, a]` and `cual` in a step that begins afloat.
const afloat = (s, S) => { if (S.helm) return; S.helm = true; if (!steering(s.cual) || gap({ x: s.barco[0], z: s.barco[1] }) > 1500) helm(s.cual, s.barco) };

// {type: 'doblar', cual, barco: [x, z, a], title, below, clock}: down to black, and further on with the same boat.
addStep('doblar', {
  play(s, S, dt, api) {
    const c = document.getElementById('curtain'); hub.keys = {};
    if (!S.on) { if (api.talking() && S.t < 12) return; S.on = true; S.k = 0; c.children[0].textContent = s.title || ''; c.children[1].textContent = s.below || ''; c.classList.add('on') }
    S.k += dt; if (S.k > .9 && !S.moved) { S.moved = true; if (s.clock !== undefined) hub.setHour(s.clock, true); helm(s.cual, s.barco); hub.invalidate() }
    if (S.k > 3) { c.classList.remove('on'); api.next() }
  },
  aims: () => []
});
// {type: 'rumbo', cual, barco, via: [[x, z], …], r}: with that boat, from point to point.
addStep('rumbo', {
  enter(s, S) { bare(); S.n = 0 },
  play(s, S, dt, api) {
    if (hub.walker && S.helm) { S.note = 'Vuelve al timón'; if (!hub.walker.task) S.prompt = ['Volver al timón', () => { S.helm = false }]; return }
    afloat(s, S); for (let i = s.via.length - 1; i >= S.n; i--) if (gap({ x: s.via[i][0], z: s.via[i][1] }) < s.r) { S.n = i + 1; api.aim(); break }
    if (S.n >= s.via.length && !api.talking()) api.next()
  },
  aims: (s, S) => { const p = s.via[min(S.n || 0, s.via.length - 1)]; return [{ x: p[0], z: p[1], r: 16, y: 0 }] }
});
// {type: 'timon', cual, x, z, r, verb}: aboard that boat, which waits at its mooring.
addStep('timon', {
  play(s, S, dt, api) {
    if (steering(s.cual)) return api.next();
    const c = S.boat ??= (hub.fleet || []).filter(c => c.type === s.cual).sort((a, b) => hypot(a.home.x - s.x, a.home.z - s.z) - hypot(b.home.x - s.x, b.home.z - s.z))[0]; if (!c) return;
    if (!S.near) { S.near = true; if (hypot(c.x - c.home.x, c.z - c.home.z) > 20) { if (hub.craft === c) hub.shedCraft(); hub.leaveCraft(c, null) } }
    if (!hub.walker) { S.note = 'Baja del coche'; return }
    if (gap(c) < 15) S.prompt = [s.verb, () => hub.takeWheel(hub.craft === c ? { src: 'own', car: hub } : { src: 'craft', car: c })]
  },
  aims: (s, S) => [{ x: S.boat?.x ?? s.x, z: S.boat?.z ?? s.z, r: 4, over: 2.6 }]
});
// {type: 'desembarco', cual, barco, x, z, r, armas: [[number, rounds]]}: by sea up to there, and ashore.
addStep('desembarco', {
  play(s, S, dt, api) {
    if (hub.walker && S.t > 2) S.helm = true; else afloat(s, S);
    if (!S.given) { S.given = true; for (const [i, n] of s.armas || []) hub.armoury.give(i, n) }
    const w = hub.walker, d = gap(s);
    if (w) { if (d < s.r && w.water == null) return api.next(); S.note = w.water != null ? 'Nada hasta la arena' : s.back; return }
    S.note = d < 60 ? abs(hub.speed) > 4 ? 'Suelta gas, que te oyen' : 'Acércate a la arena y baja' : s.text
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});

// ---- the wind of half past one ----
// `vendaval: {from, golpe, a, to, mar, say}` in a mission: from `golpe`, `a` seconds after it begins, it is half past one and
// the levante comes in all at once; it lasts up to `to`, with a sea `mar` times the usual. Before, from `from`, it closes in.
let blowing = false, told = null, clock = 0;
function weather(m, dt) {
  const q = m?.vendaval, film = hub.cinema?.on;
  if (!q || !between(m, q)) {
    if (blowing) { blowing = false; hub.storm = 0 } told = null;
    if (q && !film && hub.story.step > stepNo(m, q.to) && hub.weather.kind === 'levante') hub.setWeather('despejado', true);
    return
  }
  const i = hub.story.step, g = stepNo(m, q.golpe), S = hub.story.state, on = i > g || i === g && (S?.t || 0) > q.a;
  if (!on) return;
  if (!blowing) { blowing = true; if (i === g && told !== m.id) { told = m.id; hub.setHour(1.5, true); thud(); crash(.3); S.golpe = 1; hub.gale = 1 } }
  if (S?.golpe === 1 && !hub.story.talking) { S.golpe = 2; q.say && hub.story.say?.(q.say) }
  if (!film && hub.weather.kind !== 'levante') hub.setWeather('levante', true);
  hub.storm = film ? min(q.mar, q.escena ?? .7) : q.mar
}

// ---- what falls on the road ----
// `ramas: {from, to, cada}` in a mission: at the wheel, a branch now and then, somewhere ahead.
const fallen = []; let next = 3, limb = null;
function bough() {
  if (!limb) {
    const list = [], add = (g, k) => { const n = g.index ? g.toNonIndexed() : g, c = new T.Color(k), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); n.setAttribute('color', new T.BufferAttribute(a, 3)); list.push(n) };
    const stick = (a, b, r0, r1) => { const u = new T.Vector3(...a), v = new T.Vector3(...b).sub(u), l = v.length(); add(new T.CylinderGeometry(r1, r0, l, 7).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())).translate(...a), 0x5a4632) };
    stick([-1.9, .16, 0], [.6, .3, .1], .13, .09); stick([.6, .3, .1], [2, .5, -.5], .09, .04); stick([-.4, .22, 0], [.7, .5, 1.2], .07, .03); stick([0, .25, 0], [1, .3, -1.2], .06, .03);
    for (let i = 0; i < 46; i++) { const t = i / 46, r = .25 + .9 * t, a = i * 2.4; add(new T.IcosahedronGeometry(.17 + .1 * ((i * 7) % 5) / 5, 0).scale(1.5, .55, 1).rotateY(a).translate(-.2 + 2.2 * t, .32 + .35 * sin(i * 1.7) ** 2, r * sin(a)), [0x4d6240, 0x5d7248, 0x3f5236][i % 3]) }
    const out = new T.BufferGeometry(); for (const n of ['position', 'normal', 'color']) out.setAttribute(n, new T.Float32BufferAttribute(list.flatMap(g => [...g.attributes[n].array]), 3));
    const mat = painted(0xffffff).clone(); mat.vertexColors = true; limb = { geo: out, mat }
  }
  const m = new T.Mesh(limb.geo, limb.mat); m.frustumCulled = false; m.castShadow = true; scene.add(m); return m
}
const sweep = () => { for (const b of fallen) b.m.removeFromParent(); fallen.length = 0 };
function branches(m, dt) {
  if (!between(m, m?.ramas) || hub.cinema?.on) { if (fallen.length) sweep(); return }
  if (!hub.walker && abs(hub.speed) > 9 && (next -= dt) <= 0) {
    next = (blowing ? .5 : 1) * (m.ramas.cada || 5) * (.7 + .7 * random());
    const d = 30 + abs(hub.speed) * 1.5, k = (random() - .5) * 7, x = hub.x + sin(hub.angle) * d + cos(hub.angle) * k, z = hub.z - cos(hub.angle) * d + sin(hub.angle) * k, g = bough();
    fallen.push({ m: g, x, z, y: 9, v: 0, g: max(0, hub.standHeight(x, z, elevation(x, z))), a: random() * 6 })
  }
  for (const b of fallen) {
    if (b.y > 0) { b.v += 14 * dt; b.y = max(0, b.y - b.v * dt); if (!b.y && hypot(b.x - hub.x, b.z - hub.z) < 45) { thud(); crash(.12) } }
    b.m.position.set(b.x, b.g + b.y, b.z); b.m.rotation.set(b.y * .12, b.a, b.y * .09);
    if (!b.hit && !hub.walker && b.y < 1.2 && hypot(b.x - hub.x, b.z - hub.z) < 2.3) { b.hit = true; hub.speed *= .45; crash(.5); thud(); b.a += .8 }
  }
  while (fallen.length > 12 || fallen[0] && hypot(fallen[0].x - hub.x, fallen[0].z - hub.z) > 260) fallen.shift().m.removeFromParent()
}

// ---- the sea of that night ----
// Waves come from the east in threes, the third one the worst, and after them there is a while of rest. Each front
// is a ridge that is seen coming, white on top, and it lifts whatever floats.
const LONG = 260, WIDE = 11, V = 12, fronts = [];
const bend = v => 7 * sin(v * .014 + 1) + 4 * sin(v * .031);
const shape = u => exp(-((u < 0 ? u / WIDE * 1.5 : u / WIDE) ** 2));           // steeper on the side it falls to
const ridge = (f, x, z) => { const v = z - f.z; return shape(x - f.x - bend(v)) * clamp((LONG - abs(v)) / 60, 0, 1) };
let plain = null, wall = null;
// What floats rides them too.
function ride() {
  if (plain || !hub.waveHeight) return; plain = hub.waveHeight;
  hub.waveHeight = (x, z) => { let h = plain(x, z); for (const f of fronts) { const p = ridge(f, x, z); if (p > .01) h = h * (1 - p) + f.h * p } return h }
}
function crest() {
  if (!wall) {
    const U = [-26, -18, -13, -9.5, -7, -5, -3.6, -2.4, -1.3, -.4, .6, 2, 4, 7, 11, 16, 22, 30], N = 130, pos = [], col = [], idx = [];
    for (let j = 0; j <= N; j++) { const v = -LONG + 2 * LONG * j / N; U.forEach((u, i) => {
      const p = shape(u) * clamp((LONG - abs(v)) / 60, 0, 1); pos.push(u + bend(v), p - (1 - p) * .55, v);
      // Foam on the lip, broken, and hanging in streaks down the face.
      const n = .5 + .5 * sin(v * 1.9 + 3 * sin(v * .37)) * cos(v * .73 + u), lip = clamp(1 - abs(u + 1.6) / 2.6, 0, 1), face = u < -2 && u > -11 ? .35 * n * n : 0, back = u > 0 && u < 9 ? .22 * n : 0, w = clamp(lip * (.5 + .7 * n) + face + back, 0, 1), d = .5 + .5 * p;
      col.push(.03 * d + .74 * w, .085 * d + .77 * w, .1 * d + .76 * w)
    }) }
    const K = U.length; for (let j = 0; j < N; j++) for (let i = 0; i < K - 1; i++) { const a = j * K + i; idx.push(a, a + K, a + 1, a + 1, a + K, a + K + 1) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    wall = { g, m: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }) }
  }
  const m = new T.Mesh(wall.g, wall.m); m.frustumCulled = false; scene.add(m); return m
}
const flat = () => { for (const f of fronts) f.m.removeFromParent(); fronts.length = 0 };
// Water that comes over the side.
const spray = (() => { let p = null, life = 0, v; return {
  burst(k) { if (!p) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(240 * 3), 3)); p = new T.Points(g, new T.PointsMaterial({ color: 0xdfeaea, size: .34, transparent: true, opacity: .8, depthWrite: false })); p.frustumCulled = false; scene.add(p) }
    const a = p.geometry.attributes.position, y = hub.craft?.y || 0; v = []; life = 1.5; for (let i = 0; i < 240; i++) { a.setXYZ(i, hub.x + 2 + random() * 1.5, y + .8 + random(), hub.z + (random() - .5) * 9); v.push([-(3 + 7 * random()) * k, (3 + 6 * random()) * k, (random() - .5) * 5]) } p.visible = true },
  step(dt) { if (!p?.visible) return; if ((life -= dt) <= 0) { p.visible = false; return } const a = p.geometry.attributes.position; v.forEach((q, i) => { q[1] -= 11 * dt; a.setXYZ(i, a.getX(i) + q[0] * dt, a.getY(i) + q[1] * dt, a.getZ(i) + q[2] * dt) }); a.needsUpdate = true; p.material.opacity = min(.8, life) }
} })();
let lurch = 0, heave = 0;
const SIZES = [1.9, 2.5, 3.7], APART = [0, 74, 158];
// One moment of it. S.agua: how full of water she is, from 0 to 1.
function storm(s, S, dt, api) {
  const k = s.fuerza ?? 1, out = hub.x > (s.abrigo ?? -1e9); S.agua ??= .05; S.calma ??= s.espera ?? 7; S.sets ??= 0;
  for (const f of [...fronts]) {
    f.x -= V * dt; f.z = hub.z; const d = hub.x - f.x - bend(0);
    if (!f.past && d > 0) {
      f.past = true; const face = sin(hub.angle), v = hub.speed, w = f.h / 3.7; let got = 0, said = null;
      if (face > .55) { if (v > 7.4) { got = .15 * w; said = s.deprisa } else { got = .015; if (f.n === 2) said = s.bien } }
      else { got = (face < -.5 ? .26 : .4) * w; said = face < -.5 ? s.popa : s.lado; lurch = 1; hub.x -= 1.5 * w }
      heave = w; S.agua += got; thud(); if (got > .05) { crash(.25 + .5 * w); spray.burst(.6 + w * .5) }
      if (said && !api.talking()) api.say([some(said)])
    }
    if (d > 60) { f.m.removeFromParent(); fronts.splice(fronts.indexOf(f), 1) }
  }
  const coming = fronts.filter(f => !f.past), near = coming.length ? min(...coming.map(f => f.x - hub.x)) : 999;
  if (!fronts.length || !coming.length) {
    // The rest between one set and the next: she pumps the water out.
    S.agua = max(0, S.agua - .035 * dt);
    if (S.set) { S.set = false; S.calma = s.calma ?? 14; if (!api.talking()) api.say([some(s.ahora)]) }
    if (out && !S.claro && (S.calma -= dt) <= 0) {
      S.set = true; const far = 165; SIZES.forEach((h, n) => { const f = { n, h: h * k, x: hub.x + far + APART[n], z: hub.z, m: crest() }; f.m.scale.y = f.h; f.m.position.set(f.x, 0, f.z); fronts.push(f) });
      if (!api.talking() || !S.sets) api.say(S.sets ? [some(s.vienen)] : s.primera); S.sets++
    }
  }
  if (S.agua >= 1) { api.fail(s.why); return true }
  const cubos = S.agua > .12 ? ' · Agua a bordo ' + '●'.repeat(clamp(Math.round(S.agua * 5), 1, 5)) + '○'.repeat(5 - clamp(Math.round(S.agua * 5), 1, 5)) : '';
  const bow = sin(hub.angle) > .55;
  S.note = (coming.length ? (coming.length > 1 ? 'Vienen ' + ({ 2: 'dos', 3: 'tres' })[coming.length] : 'Viene la mala') + (bow ? hub.speed > 7.4 && near < 70 ? ': afloja, que la proa cae a plomo' : ': bien, aguanta la proa al este' : ': pon la proa al este y despacio') : S.sets ? 'Ahora. Entre tanda y tanda, al rumbo' : s.text) + cubos;
  return false
}
// {type: 'temporal', cual, barco, x, z, r, abrigo, fuerza, primera, vienen, ahora, bien, lado, popa, deprisa, why}: by boat up to there.
// {…, naufrago: [x, z], cerca, donde: {n, s, e, o: [lines]}}: up to somebody who is only a lamp, somewhere round there.
const wreck = p => keep('naufrago', 'busca', 'cabo', () => {
  const b = new Nave('semirrigida', { x: p[0], z: p[1], a: .7, paint: 0x23272b, adrift: true }, ['Chano']), lamp = glow(); b.list = .3; b.sink = .55; lamp.scale.setScalar(2.2); scene.add(lamp);
  return { b, lamp, off() { b.off(); lamp.removeFromParent() } }
});
addStep('temporal', {
  enter() { bare(); ride(); flat() },
  play(s, S, dt, api) {
    ride(); if (S.helm && !steering(s.cual)) { S.note = 'Vuelve al timón'; if (hub.walker && !(hub.walker.task)) S.prompt = ['Volver al timón', () => { S.helm = false }]; return }
    afloat(s, S); if (storm(s, S, dt, api)) return;
    if (!s.naufrago) { if (api.there({ on: 'any', x: s.x, z: s.z, r: s.r })) { flat(); api.next() } return }
    const { b, lamp } = wreck(s.naufrago), d = gap(b), t = performance.now() / 1000;
    lamp.position.set(b.x, b.y + 1.9, b.z); lamp.visible = t % 1.7 < .9;
    if (d < 620 && (S.ask = (S.ask ?? 4) - dt) <= 0 && !api.talking() && d > 60) { S.ask = 21; const x = hub.x - b.x, z = hub.z - b.z; api.say(abs(x) > abs(z) ? x > 0 ? s.donde.e : s.donde.o : z > 0 ? s.donde.s : s.donde.n) }
    if (d < s.cerca && !S.seen) { S.seen = true; api.say(s.visto); api.aim() }
    S.claro = S.seen && d < 120;   // beside him the sea gives a rest: no other set begins
    if (d < 7 && hub.speed > 4.5) return api.fail(s.encima);
    if (d < 34) S.note = abs(hub.speed) > 2 ? 'Es él. Despacio, que no se lo lleve la proa' : 'Ponte a su lado y para';
    if (d < 19 && abs(hub.speed) < 2.2) { flat(); hub.keys = {}; api.next() }
  },
  aims: (s, S) => s.naufrago ? S.seen ? [{ x: s.naufrago[0], z: s.naufrago[1], r: 8, y: 0 }] : [{ x: s.x, z: s.z, r: s.r, y: 0 }] : [{ x: s.x, z: s.z, r: s.r, y: 0 }]
});

// ---- without a sound ----
// `silencio: {from, to}` in a mission: the game makes no noise at all, and the sea hardly moves the boat.
let mute = false;
function silence(m) {
  const on = !!between(m, m?.silencio) && !hub.cinema?.on, g = hub.master?.gain;
  if (on === mute) { if (on && g) g.value = 0; return }
  mute = on; if (g) { g.cancelScheduledValues(0); g.value = on ? 0 : hub.volume ?? 1 }
}

// `luz: [boat or null, x, y, z, how strong]` in a scene: a lamp there, at night. y is above the deck, or from the sea.
let lit = false;
function lantern() {
  const f = hub.cinema?.film, q = f?.built && !f.back && f.sc.luz, b = atm.blaze.value;
  if (!q) { if (lit) { lit = false; b.w = 0 } return }
  lit = true; const B = q[0] && f.boats.get(q[0]), [x, z] = B ? B.out(q[1], q[3]) : [q[1], q[3]]; b.set(x, (B ? B.y : 0) + q[2], z, q[4])
}

// The Remedios of a scene keeps the sea out of its hull, as the player's does.
function dryDeck() {
  const f = hub.cinema?.film, b = f?.built && !f.back && f.boats?.get('remedios'); if (!b) return;
  seaUniforms.hullAt.value.set(b.x, b.z, sin(b.a), cos(b.a)); seaUniforms.hullSize.value.set(1.6, 4.9)
}

const tilt = { a: 0, b: 0 };
let then = 0;
after(() => {
  const now = performance.now() / 1000, dt = min(.1, now - then); then = now;
  const m = hub.story?.mission, c = hub.craft, type = hub.story?.cur?.type, film = hub.cinema?.on;
  lantern(); dryDeck(); if (film && blowing && m?.vendaval) hub.storm = min(m.vendaval.mar, m.vendaval.escena ?? .7);   // gentler while a scene is told
  if (hub.mode) { silence(m); return }
  weather(m, dt); branches(m, dt); silence(m); spray.step(dt);
  if (fronts.length && (type !== 'temporal' || film)) flat();
  for (const f of fronts) f.m.position.set(f.x, 0, f.z);
  lurch = max(0, lurch - dt * .55); heave = max(0, heave - dt * .8);
  if (type === 'temporal' && !film && c?.model && !hub.walker) {
    let slope = 0; for (const f of fronts) slope += (ridge(f, hub.x + 2, hub.z) - ridge(f, hub.x - 2, hub.z)) / 4 * f.h;
    const a = hub.angle, r = c.model.rotation; if (r.x !== tilt.x || r.z !== tilt.z) { tilt.a = r.x; tilt.b = r.z }   // the frame may be drawn more than once
    r.x = tilt.a + clamp(slope * sin(a), -.5, .5) * .75; r.z = tilt.b + clamp(slope * cos(a), -.5, .5) * .75 + lurch * .42 * sin(lurch * 7) + .035 * sin(now * 1.3); tilt.x = r.x; tilt.z = r.z; c.model.updateMatrixWorld(true)
  }
  if (m?.id === 'H25' && type === 'choice') { hub.keys = {}; hub.speed = 0; if (c) c.v = 0 }
});

// ---- to see the other ending ----
// With the story finished, on the quay, H25 can be played again; what was decided the first time stays written. Not as soon as it ends: only on coming back.
let asked = 0;
setInterval(() => {
  const st = hub.story, k = st?.saved; if (st?.mission?.id === 'H25' || hub.cinema.on) asked = 1; if (!k?.d?.includes('H25') || st.active || hub.mode || !hub.walker) return;
  const d = hypot(hub.walker.x + 137, hub.walker.z - 1185); if (d > 40) asked = 0; if (d > 7 || asked) return; asked = 1; tick();
  st.ask('Muelle de El Saladillo', 'El último levante', 'Puedes volver a la noche del 4 de noviembre y llegar otra vez hasta el cabo.', [
    ['Volver a esa noche', () => { k.d.splice(k.d.indexOf('H25'), 1); st.begin('H25') }], ['Quedarse en el muelle', () => {}, k.f?.includes('final_vuelvo') && k.f.includes('final_hora') ? 'Ya has visto los dos finales' : k.f?.includes('final_vuelvo') ? 'Viste el final en que lanza el cabo' : 'Viste el final en que mira el reloj']])
}, 700);
