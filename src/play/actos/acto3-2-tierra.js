import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { T, scene } from '../../scene/world.js';
import { crash, thud } from '../../scene/sfx.js';
import { npcs } from '../../scene/pedestrians.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { addSet } from '../rooms.js';
import { addStep } from '../pasos.js';
import { person } from '../staging.js';
import { boxes } from '../platos/util.js';
import { bare, copy, gap } from './acto1-pasos.js';
import { Player } from '../cinema.js';
import { keep } from './acto1-mar.js';

// H17 on land: the office of the barracks, a car on fire, and the man who comes too late.
const { PI, sin, cos, min, max, hypot, abs, atan2, random } = Math;

// ---- Quiroga's office, in the barracks of the Guardia Civil --------------
// x -2.7..2.7, z -4.6..0; the door is in the side z = 0, at x = 1.7. Window at the back.
//   Quiroga at her desk     {x: -.9, z: -3.55, a: Math.PI, pose: 'sitTable'}     the desk top is .76 high, at [-.9, .76, -2.8]
//   the visitor's chair     {x: -.9, z: -2.0, a: 0, pose: 'sit'}
//   on the edge, level with whoever is in that chair   {x: .02, z: -2.35, a: -1.9, pose: 'sit'} (a low box of papers)
//   Toñi asleep on the sofa {x: 2.12, z: -2.62, y: .02, a: Math.PI, pose: 'sitLie'}   her head is at [2.12, .62, -3.2]
//   the doorway             {x: 1.7, z: -.7, a: 0}      by the board of photographs  {x: -2.05, z: -1.5, a: -Math.PI / 2}
// stage: {puerta: 'abierta' | 'cerrada'}, {chaqueta: false} the sofa without the uniform jacket.
addSet({
  id: 'cuartel',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: PI, ambient: 1.25, night: .3, ground: 0x5d6058, warm: 0xffe6bd });
    const W = 2.7, B = -4.6, H = 2.7, wall = 0xd9dccf, olive = 0x5c6a48, wood = 0x8a6440, steel = 0x7f8a86, dark = 0x2b3036;
    t.slab('terrazo', -W, W, B, 0, 0, 0xb5b0a0); t.slab('techo', -W, W, B, 0, H, 0xe2e0d6, true); t.slab('terrazo', .6, W, 0, 2.6, 0, 0xa39e90);
    t.walls('yeso', -W, W, B, 0, H, wall, { gaps: [['s', W + 1.2, W + 2.2, 2.1]], plinth: olive });
    t.walls('yeso', .6, W, .12, 2.6, H, 0xc9ccbf, { sides: 'swe', plinth: olive });
    // The window with its blind, a lamp in the yard beyond.
    t.at(-.9, 0, B, 0, () => { t.window(0, 1.05, 1.5, 1.15, { frame: 0xe8e6dc, bars: [1, 0] }); for (let i = 0; i < 9; i++) t.box('liso', 0, 1.74 + i * .055, .1, 1.5, .008, .05, 0xd9d5c4, { skip: '' }) });
    // Desk: lamp, screen, a pile of files, the notebook she writes in.
    t.table(-.9, -2.8, 1.7, .8, { h: .76, col: wood, leg: 0x4a4f52 }); t.box('madera', -1.5, .08, -2.85, .42, .64, .7, wood);
    t.at(-1.42, .76, -3.0, .5, () => t.screen(0, 0, 0, PI, 0x3f5f58)); t.lathe('metal', -.2, .76, -3.02, [[.08, 0], [.012, .02], [.012, .34]], olive, 10); t.lathe('liso', -.2, 1.06, -2.98, [[.13, 0], [.07, .11], [0, .12]], olive, 14); t.lathe('luz', -.2, 1.064, -2.98, [[0, -.02], [.055, 0], [0, .01]], 0xfff0c8, 8);
    for (let i = 0; i < 4; i++) t.box('liso', -.42 + .01 * (i % 2), .76 + i * .026, -2.6, .24, .024, .32, [0xc9b27e, 0x8fa08a, 0xd8d2c0, 0xc9b27e][i]);
    t.chair(-.9, -3.7, 0, { col: dark }); t.chair(-.9, -1.85, PI, { col: olive });
    // Boxes nobody has opened since she moved in.
    const crate = (x, y, z, w, h, d, text, k = 0xb98d56) => { t.block('liso', x, y, z, w, h, d, k); t.box('liso', x, y + h - .002, z, .07, .006, d + .004, 0xd8c79a, { skip: '' }); t.at(x, y, z + d / 2, 0, () => t.sign(0, h * .5, .004, w * .7, h * .36, text, { back: '#f1ead8', ink: '#2b3036', px: 220, lit: false })) };
    crate(.02, 0, -2.42, .52, .42, .44, 'ALMERÍA 3/9'); crate(-2.35, 0, -3.95, .55, .42, .5, 'ALMERÍA 1/9'); crate(-2.32, .42, -3.98, .5, .36, .46, 'ALMERÍA 2/9', 0xae844e); crate(-1.72, 0, -4.2, .5, .4, .46, 'RADIO · 2015', 0xc0986a); crate(.55, 0, -4.2, .56, .44, .5, 'CASA'); crate(.58, .44, -4.22, .5, .34, .44, 'LIBROS', 0xae844e); crate(1.12, 0, -4.24, .46, .36, .44, 'VARIOS');
    // The sofa, along the wall; the flag and the board.
    t.block('tela', 2.2, 0, -2.6, .86, .44, 1.95, 0x5b5346); t.box('tela', 2.58, .44, -2.6, .16, .42, 1.95, 0x4f483d); for (const z of [-3.52, -1.68]) t.box('tela', 2.2, .44, z, .84, .17, .13, 0x4f483d); t.box('tela', 2.12, .44, -3.32, .46, .1, .3, 0xd6d0bf);
    t.at(-W, 0, -1.75, PI / 2, () => {
      t.box('madera', 0, .98, .02, 1.9, 1.12, .03, 0xa9794c); t.sign(-.42, 1.56, .04, .92, .92, (g, w, h) => {
        // The chart of the Strait with its threads, and the photographs since February.
        g.fillStyle = '#b8d0d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3d9bd'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .1); g.lineTo(w * .74, h * .22); g.lineTo(w * .72, h * .42); g.lineTo(w * .64, h * .2); g.lineTo(w * .4, h * .22); g.lineTo(w * .36, h * .48); g.lineTo(0, h * .62); g.fill(); g.beginPath(); g.moveTo(0, h); g.lineTo(w * .2, h * .88); g.lineTo(w * .72, h * .8); g.lineTo(w * .8, h * .7); g.lineTo(w, h); g.fill();
        g.strokeStyle = '#b8322a'; g.lineWidth = 3; for (const [x, y] of [[.76, .3], [.52, .24], [.4, .36], [.86, .14]]) { g.beginPath(); g.moveTo(w * .66, h * .78); g.lineTo(w * x, h * y); g.stroke(); g.fillStyle = '#b8322a'; g.beginPath(); g.arc(w * x, h * y, 6, 0, 7); g.fill() } g.fillStyle = '#2b3036'; g.font = `600 ${h * .045}px Verdana`; g.fillText('Estrecho de Gibraltar', w * .24, h * .68) }, { lit: false, px: 420 });
      for (let i = 0; i < 6; i++) t.sign(.26 + (i % 3) * .24, 1.76 - (i / 3 | 0) * .34, .042, .2, .27, (g, w, h) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); g.fillStyle = ['#5a6f74', '#746a58', '#4d5d50'][i % 3]; g.fillRect(w * .07, h * .06, w * .86, h * .74); const X = w * (.36 + .07 * (i % 4)); g.fillStyle = i % 3 === 1 ? '#c9b896' : '#3f7a52'; g.beginPath(); g.ellipse(X, h * .8, w * .2, h * .26, 0, PI, 0); g.fill(); g.fillStyle = '#c99068'; g.beginPath(); g.arc(X, h * .42, w * .11, 0, 7); g.fill(); g.fillStyle = '#1d1512'; g.beginPath(); g.arc(X, h * .38, w * .115, PI, 0); g.fill(); g.fillStyle = '#2b3036'; g.font = `600 ${h * .085}px Verdana`; g.fillText(['3 FEB', '19 FEB', '8 MAR', '2 ABR', '27 ABR', '14 MAY'][i], w * .1, h * .93) }, { lit: false, px: 128 })
    });
    t.rod('madera', [-2.45, 0, -.35], [-2.45, 2.15, -.35], .016, 0x7a4a2a, 6); t.box('tela', -2.3, 1.12, -.35, .26, .9, .03, 0xb3282a, { skip: '' }); t.box('tela', -2.3, 1.42, -.33, .27, .32, .03, 0xe0b53a, { skip: '' });
    t.block('metal', -1.5, 0, -.3, .9, 1.35, .42, steel); for (let i = 0; i < 4; i++) t.at(-1.5, 0, -.51, PI, () => { t.box('metal', 0, .05 + i * .325, .01, .82, .3, .015, 0x929da1); t.box('metal', 0, .2 + i * .325, .025, .16, .02, .02, dark) }); t.lathe('liso', -1.7, 1.35, -.3, [[.07, 0], [.08, .1], [.05, .15]], 0x3a2418, 12);
    t.at(1.7, 0, 0, PI, () => { for (const s of [-1, 1]) t.box('madera', s * .54, 0, -.03, .08, 2.16, .18, 0x6b6a58); t.box('madera', 0, 2.1, -.03, 1.16, .08, .18, 0x6b6a58) });
    this.abierta = boxes(kit.scene, [[0, 1.04, .48, .045, 2.06, .96, 0x8b8f78], [-.04, 1.0, .84, .05, .03, .11, 0xc6cbcd]], { x: 1.22, z: .06 });
    this.cerrada = boxes(kit.scene, [[0, 1.04, 0, .96, 2.06, .045, 0x8b8f78], [.36, 1.0, -.04, .11, .03, .05, 0xc6cbcd]], { x: 1.7, z: .03 });
    // The uniform jacket over whoever sleeps: rounded, with its badge.
    const g = new T.PlaneGeometry(.78, 1.0, 16, 16).rotateX(-PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), side = max(0, abs(x) - .2); P.setY(i, .735 - side * side * 5.2 - max(0, z - .2) * .16 + .009 * sin(x * 24 + z * 9) * cos(z * 15)) }
    g.computeVertexNormals(); this.chaqueta = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x55613f, side: T.DoubleSide })); this.chaqueta.position.set(2.1, 0, -2.68); this.chaqueta.rotation.y = .06; kit.scene.add(this.chaqueta);
    this.escudo = boxes(kit.scene, [[-.2, .742, -.12, .09, .006, .11, 0xb3282a], [-.2, .746, -.12, .06, .006, .07, 0xe0b53a], [.02, .744, .1, .012, .006, .7, 0x2f3823]], { x: 2.1, z: -2.68, a: .06 });
    t.lamp(-.2, 1.3, -2.8, 0xffcf8f, 2.6, 5.2); t.lamp(1.7, 2.3, 1.2, 0xeaf2ff, 1.5, 5); t.lamp(.6, 2.45, -1.2, 0xfff0d8, .9, 6);
    t.done(); this.stage({})
  },
  stage({ puerta = 'cerrada', chaqueta = true }) { this.abierta.visible = puerta === 'abierta'; this.cerrada.visible = puerta !== 'abierta'; this.chaqueta.visible = this.escudo.visible = chaqueta; this.t.lights[1].userData.power = puerta === 'abierta' ? 1.5 : 0 }
});

// ---- a car on fire ----
let blaze = null, soot = null;
const painter = (n, stops) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), q = g.createRadialGradient(n / 2, n * .58, 0, n / 2, n * .52, n * .48); for (const [k, v] of stops) q.addColorStop(k, v); g.fillStyle = q; g.fillRect(0, 0, n, n); return new T.CanvasTexture(c) };
class Hoguera {
  constructor(x, z, a) {
    blaze ??= painter(64, [[0, '#fff6c8'], [.25, '#ffc34a'], [.55, '#f0601890'], [1, '#c0200000']]); soot ??= painter(64, [[0, '#ffffffb0'], [.6, '#ffffff50'], [1, '#ffffff00']]);
    this.x = x; this.z = z; this.a = a; this.t = 0; this.k = 0; this.y = elevation(x, z); this.g = new T.Group(); scene.add(this.g);
    const sprite = (map, o) => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, ...o })); this.g.add(s); return s };
    this.smoke = Array.from({ length: 16 }, (_, i) => ({ s: sprite(soot, { color: 0x17191c }), k: i / 16, r: random() * 6 }));
    this.fire = Array.from({ length: 30 }, (_, i) => ({ s: sprite(blaze, { blending: T.AdditiveBlending }), k: random(), u: (random() - .5) * 1.5, v: (random() - .5) * 3.7, w: .8 + random() * .7 }));
    // What it lights: the ground about it, and the air.
    this.pool = new T.Mesh(new T.CircleGeometry(11, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: soot, color: 0xff8a2c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.pool.position.set(x, this.y + .12, z); this.g.add(this.pool);
    this.halo = sprite(soot, { color: 0xff7a22, blending: T.AdditiveBlending }); this.halo.position.set(x, this.y + 1.6, z)
  }
  step(dt) {
    this.t += dt; this.k = min(1, this.k + dt * .5); const f = .85 + .15 * sin(this.t * 11) * sin(this.t * 7.3), c = cos(this.a), s = sin(this.a);
    for (const q of this.fire) { q.k += dt * q.w; if (q.k > 1) { q.k -= 1; q.u = (random() - .5) * 1.5; q.v = (random() - .5) * 3.7 } const h = (1 - q.k) * 1.55 * this.k * (.8 + .4 * q.w); q.s.position.set(this.x + q.u * c - q.v * s, this.y + .55 + q.k * 2.6 * this.k, this.z + q.u * s + q.v * c); q.s.scale.set(h * .8, h * 1.35, 1); q.s.material.opacity = min(1, q.k * 6) * (1 - q.k) * this.k }
    for (const q of this.smoke) { q.k = (q.k + dt * .13) % 1; q.s.position.set(this.x + sin(q.r + q.k * 3) * .6 + q.k * 3.4, this.y + 2.2 + q.k * 13, this.z + cos(q.r) * .6 - q.k * 1.2); q.s.scale.setScalar(1.6 + q.k * 6.5); q.s.material.opacity = .62 * min(1, q.k * 5) * (1 - q.k) * this.k }
    this.pool.material.opacity = .5 * f * this.k; this.halo.scale.setScalar(12 * f); this.halo.material.opacity = .2 * f * this.k
  }
  off() { this.g.removeFromParent(); for (const o of this.g.children) o.material.dispose() }
}
// The fire stays while the mission is between two of its steps.
function burn(o, api) {
  return keep('hoguera', o.from, o.to, () => {
    // Nobody strolls by a fire. Whatever the street had parked there gives its place.
    for (const c of hub.parkedNear?.() || []) if (hypot(c.x - o.x, c.z - o.z) < 4) hub.unpark(c);
    const h = new Hoguera(o.x, o.z, o.a), car = api.prop(o.kind, o.x, o.z, o.a, 0x1c1a19); let last = performance.now(); crash(.8); thud();
    h.g.children[0].onBeforeRender = () => { const now = performance.now(), dt = min(.1, (now - last) / 1000); last = now; if (!hub.mode) h.step(dt); for (const n of npcs) if (hypot(n.x - o.x, n.z - o.z) < 45) n.live = false }; h.g.children[0].frustumCulled = false; for (const c of h.g.children) c.frustumCulled = false;
    return { h, car, off: () => h.off() }
  })
}
// A hedge to hide behind: {x, z, a}, from one step to another.
function hedge(s) { if (s.hedge) keep('seto', s.fire.from, s.fire.to, () => { const g = copy('seto'), o = s.hedge; g.position.set(o.x, elevation(o.x, o.z) - .06, o.z); g.rotation.y = -(o.a || 0); return { off: () => g.removeFromParent() } }) }
// {type: 'incendio', fire: {kind, x, z, a, from, to}, x, z, r, who, why}: the car goes up and one gets away from there with
// `who` behind, crouching past whoever watches (`eye` in the cast).
addStep('incendio', {
  enter(s, S, api) { bare(); burn(s.fire, api); hub.emit('ears') },
  play(s, S, dt, api) {
    burn(s.fire, api); hedge(s); const w = hub.walker; if (!w) { S.note = 'A pie, por los jardines'; return }
    S.bar = watched(api, w, dt, S); S.note = S.seen > .4 ? '¡Agáchate, que miran!' : null;
    if (S.seen >= 1) return api.fail(s.why); if (api.there({ on: 'foot', ...s })) api.next()
  },
  aims: s => [s]
});
// Who of the cast sees them, and how much: as in a `sneak`, for steps that do more than that.
function watched(api, w, dt, S) {
  let rate = 0; for (const n of api.actors) if (n.eye) { const d = hypot(w.x - n.x, w.z - n.z), reach = n.eye.reach * (w.crouch ? .55 : 1), a = atan2(w.x - n.x, w.z - n.z) - n.h; if (d < reach && (d < 2.2 || abs(atan2(sin(a), cos(a))) < .62) && clear(n, w, d)) rate = max(rate, .35 + 1.3 * (1 - d / reach)) }
  return S.seen = max(0, min(1, (S.seen || 0) + (rate || -.14) * dt))
}
const clear = (n, w, d) => { for (let i = 1; i < d; i += 1.2) if (hub.insideBuilding(n.x + (w.x - n.x) * i / d, n.z + (w.z - n.z) * i / d, n.y + 1.4)) return false; return true };

// {type: 'tresmetros', x, z, r, fire, car: {kind, paint, x, z, path: [[x, z], …], v}, walk: [[x, z, seconds, lines], …], away, hand, open, loud, why}:
// down behind the wall with a hand on Toñi's mouth while Saúl gets out of his car and calls her. Getting up or moving
// gives them away; so does letting her answer. `ward`: {who, as, x, z, a}, the one beside her.
addStep('tresmetros', {
  enter(s, S, api) { bare(); burn(s.fire, api); S.seen = 0; S.i = -1; S.hush = false; S.q = new Player(s.ward.who, null, s.ward.as) },
  play(s, S, dt, api) {
    burn(s.fire, api); hedge(s); const w = hub.walker; if (!w) return;
    // Down beside her; and, from when she covers her mouth, very still.
    const t = api.actors.find(n => n.who === s.ward.who);
    if (t) {
      const q = S.q; if (q.n !== t) { q.n = t; q.order({ pose: 'crouch', eyes: 'car' }) }
      const dx = s.ward.x - t.x, dz = s.ward.z - t.z; if (hypot(dx, dz) > .15 && !q.walk) q.order({ walk: [[s.ward.x, s.ward.z]], v: 1.4 });
      if (S.hush && q.pose !== 'callada') q.order({ pose: 'callada' });
      t.trip = { pts: [], t: 1e9, busy: true }; q.talk = 0; q.step(dt, v => Array.isArray(v) ? [v[0], elevation(v[0], v[1]) + 1.2, v[1]] : S.man ? [S.man.x, S.man.y + 1.5, S.man.z] : [s.fire.x, t.y + 1.2, s.fire.z]); if (!q.walk) q.face = 'car'
    }
    if (gap(s) > s.r + (S.car ? 1.2 : 0)) { S.note = 'Vuelve detrás del seto'; if (S.car && gap(s) > s.r + 6) return api.fail(s.why); if (!S.car) return }
    if (!S.car) {
      const c = S.car = api.prop(s.car.kind, s.car.x, s.car.z, atan2(s.car.path[0][0] - s.car.x, s.car.z - s.car.path[0][1]), s.car.paint);
      api.sendOff(c, [{ x: c.x, z: c.z }, ...s.car.path.map(([x, z]) => ({ x, z }))], s.car.v, () => { S.in = true }); S.since = 0
    }
    S.since += dt;
    if (S.since < 1.3) { const a = atan2(s.fire.x - w.x, w.z - s.fire.z) - w.yaw; w.yaw += atan2(sin(a), cos(a)) * min(1, dt * 4); if (w.heading !== undefined) w.heading = w.yaw }
    if (!S.man && (S.in || S.since > 14)) {
      const n = S.man = person('Saúl'), c = S.car; Object.assign(n, { x: c.x - cos(c.a) * 1.5, z: c.z - sin(c.a) * 1.5, h: PI - c.a, acts: false }); n.y = hub.standHeight(n.x, n.z, elevation(n.x, n.z)); thud(); S.i = 0; S.stay = 0; n.trip = { pts: [s.walk[0].slice(0, 2)], v: 4.6, i: 0, stop: 0, t: .4 }
    }
    if (S.man && !api.actors.includes(S.man)) api.actors.push(S.man);
    if (S.man && !S.gone) {
      const n = S.man, q = s.walk[S.i];
      if (hypot(q[0] - n.x, q[1] - n.z) < .5) {
        if (!S.said) { S.said = true; S.stay = q[2]; api.say(q[3]); if (S.i === 1) S.call = 6 }
        n.trip = null; n.acts = true;
        if ((S.stay -= dt) <= 0) { S.said = false; if (++S.i >= s.walk.length) { S.gone = true; n.acts = false; n.trip = { pts: s.away, v: 4.4, i: 0, stop: 0, t: 0 } } else { n.acts = false; n.trip = { pts: [s.walk[S.i].slice(0, 2)], v: s.walk[S.i][4] || 3.2, i: 0, stop: 0, t: 0 } } }
      }
    }
    // She is about to answer him.
    if (!S.hush && S.call !== undefined && (S.call -= dt) <= 0) { S.hush = true; api.say(s.loud); return api.fail('Toñi ha contestado y os han oído') }
    const n = S.man, d = n ? hypot(n.x - w.x, n.z - w.z) : 99, still = w.crouch && !(w.speed > .3);
    S.seen = max(0, min(1, S.seen + (n && d < 16 && !still ? (w.crouch ? .5 : .8) : -.2) * dt));
    if (S.seen >= 1) return api.fail(s.why);
    S.note = S.hush || !n ? still || !n ? S.gone ? 'Espera a que se aleje' : s.text : w.crouch ? 'Quieta' : 'Agáchate (Z) y no te muevas' : 'Tápale la boca a Toñi';
    if (n && !S.hush) S.prompt = [s.hand, () => { S.hush = true; S.call = undefined; api.say(s.open) }];
    if (S.gone && (d > 24 || !n.trip || n.trip.i >= s.away.length) && !api.talking()) { S.end = (S.end || 0) + dt; if (S.end > 1.2) api.next() }
  },
  aims: s => gap(s) > s.r ? [{ x: s.x, z: s.z, r: s.r }] : []
});
export { Hoguera, watched };
