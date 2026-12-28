import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { solidBox } from '../../core/roam.js';
import { craftModel } from '../../scene/craftmodels.js';
import { clink, crash, thud, whoosh, beep } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { addLooks, painted } from '../staging.js';
import { addThings } from '../platos/util.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, lend, object } from './acto1-pasos.js';
import { Extra, dots, sees } from './acto3-1-penon.js';

// H14: Yunes over the roofs of the medina, two men who came in the ferry, and the
// shipyard of Samira Lahrech on the quay below the walls.
const { hypot, sin, cos, atan2, PI, min, max, abs, floor } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

addLooks({
  Yunes: {colour: '#f0b45a', kind: 'student', skin: 0xb07a50, top: 0xd8492f, bottom: 0x2b3a4a, hair: 0x15100d, face: 6, tall: .96, wide: .9, idle: true},
  Hamido: {colour: '#c8b48c', kind: 'flatcap', skin: 0xa8734c, top: 0x3f5a6a, bottom: 0x4a4640, hair: 0xb8b4ad, face: 7, tall: .98, wide: 1.1, idle: true},
  Olmo: {colour: '#9fb0c4', kind: 'jacket', skin: 0xd3a07c, top: 0x3a4148, bottom: 0x23262d, hair: 0x4a4038, face: 7, tall: 1.05, wide: 1.12, idle: true},
  Cidón: {colour: '#b8a0b4', kind: 'jacket', skin: 0xc88d68, top: 0x6a6458, bottom: 0x2b3036, hair: 0x15100d, face: 6, tall: 1, wide: 1, idle: true},
  Carpintero1: {kind: 'flatcap', skin: 0xa8734c, top: 0x8a6a3a, bottom: 0x39435a, hair: 0x2b1a15, face: 2, tall: 1, wide: 1.04, idle: true},
  Carpintero2: {kind: 'jacket', skin: 0xb07a50, top: 0x2f6a5a, bottom: 0x3a3632, hair: 0x15100d, face: 6, tall: 1.02, wide: .98, idle: true},
  Carpintero3: {kind: 'student', skin: 0xb98560, top: 0xb8a06a, bottom: 0x2b3a4a, hair: 0x15100d, face: 1, tall: .98, wide: .95, idle: true}
});
const fruit = (n, r) => Array.from({ length: n }, (_, i) => { const a = i * 2.4, d = r * Math.sqrt((i + .5) / n); return [d * cos(a), 0, d * sin(a)] });
addThings({
  naranjas: () => [[0, .35, 0, 1.3, .1, .8, 0x7a5232], [0, .75, 0, 1.35, .08, .85, 0x8a6038], [-.55, .35, -.3, .07, .7, .07, 0x6a4628], [.55, .35, -.3, .07, .7, .07, 0x6a4628], [-.55, .35, .3, .07, .7, .07, 0x6a4628], [.55, .35, .3, .07, .7, .07, 0x6a4628], ...fruit(26, .55).map(([x, , z], i) => [x, .85 + (i < 9 ? .11 : 0), z * .65, .12, .12, .12, i % 4 ? 0xe8842a : 0xd96f1e])],
  naranjasSuelo: () => [[0, .3, .2, 1.35, .6, .08, 0x8a6038], [-.5, .1, -.2, .07, .07, .7, 0x6a4628], ...fruit(40, 2.1).map(([x, , z], i) => [x, .06, z, .12, .12, .12, i % 4 ? 0xe8842a : 0xd96f1e])]
});

// ---- roofs ----
// Height of the roof over a point, or -1 where there is none.
function roof(x, z) {
  let top = -1; const c = hub.obstacleCell;
  for (const b of hub.solids.get(floor(x / c) * 10000 + floor(z / c)) || []) if (b.type === 'building' && b.rise !== undefined && hub.insideRing(x, z, b.p)) top = max(top, elevation(b.p[0], b.p[1]) + b.rise);
  return top
}
// {type: 'azoteas', who, path: [[x, z], ...], calle: [[x, z], ...], v, far, brag: {point: [lines]}, call: [[lines], ...]}: he runs over the roofs
// and waits for nobody; the player goes after him by the lanes. A whistle makes him look back for a moment.
// An arrow over his head, seen through the houses.
let mark = null;
function arrow() {
  if (!mark) { mark = new T.Mesh(new T.ConeGeometry(.42, .9, 4).rotateX(PI), new T.MeshBasicMaterial({ color: 0xf0b45a, fog: false, depthTest: false, transparent: true, opacity: .9 })); mark.renderOrder = 30; mark.frustumCulled = false; scene.add(mark) }
  return mark
}
const along = (list, q) => { let b = 0, m = 1e9; list.forEach((p, i) => { const d = hypot(p[0] - q.x, p[1] - q.z); if (d < m) { m = d; b = i } }); return b };
addStep('azoteas', {
  enter(s, S) { bare(); lend(S, () => { arrow().visible = false }); const [x, z] = s.path[0]; S.f = new Extra(s.who, x, z, 0, 'hips'); S.y = roof(x, z); S.i = 0; S.halt = 1.4; S.lost = 0; S.calls = 0; S.quiet = 0; S.f.order({ face: 'player', eyes: 'player' }) },
  play(s, S, dt, api) {
    const f = S.f, p = hub.walker || hub, d = hypot(f.x - p.x, f.z - p.z), last = S.i >= s.path.length - 1;
    // The feet: on the roof below, ready for the one that comes, and through the air between two.
    const h = f.n.h, on = roof(f.x, f.z), next = f.p.walk ? roof(f.x + sin(h) * 1.7, f.z + cos(h) * 1.7) : on, goal = on < 0 ? max(S.ground ?? S.y, next) + .5 : max(on, next);
    if (on >= 0) S.ground = on;
    S.y += clamp(goal - S.y, -8 * dt, 9 * dt); f.p.floor = S.y; f.step(dt, api);
    if (on < 0 && !S.air) whoosh(); S.air = on < 0;
    const m = arrow(); m.visible = true; m.position.set(f.x, S.y + 2.9 + .18 * sin(S.t * 4), f.z); m.rotation.y = S.t * 1.6; m.scale.setScalar(clamp(d / 22, .8, 2));
    S.quiet -= dt;
    if (S.halt > 0) { if ((S.halt -= dt) <= 0 && !last) { const q = s.path[++S.i]; f.order({ pose: 'rest', face: null, eyes: null, walk: [q], v: s.v }) } }
    else if (!f.p.walk && !last) {
      const l = s.brag?.[S.i]; if (l && !api.talking()) api.say(l);
      if (l) { S.halt = 2.1; f.order({ pose: S.i % 2 ? 'hips' : 'point', face: 'player', eyes: 'player' }) } else { const q = s.path[++S.i]; f.order({ walk: [q], v: s.v }) }
    } else if (last && !f.p.walk) { if (!S.done) { S.done = true; f.order({ pose: 'hips', face: 'player', eyes: 'player' }) } if (d < s.near && !api.talking()) return api.next() }
    S.lost = d > s.far && along(s.calle, p) < along(s.calle, f) ? S.lost + dt : max(0, S.lost - dt * 2);
    S.note = S.lost > 0 ? 'Se te va por arriba: corre' : last && !f.p.walk ? 'Te espera al borde de la azotea' : s.text;
    if (S.lost > 9) return api.fail('Has perdido a Yunes entre las azoteas');
    if (S.quiet <= 0 && !last && hub.walker) S.prompt = ['Silbarle para que espere', () => {
      S.quiet = 13; beep(); S.halt = 2.8; if (f.p.walk) { S.i--; f.p.walk = null } f.order({ pose: 'hips', face: 'player', eyes: 'player' }); const l = s.call[S.calls++ % s.call.length]; if (!api.talking()) api.say(l)
    }]
  },
  // The light goes along the lane, by the point nearest to him.
  aims(s, S) { if (!S.f) return []; const b = s.calle[along(s.calle, S.f)]; return [{ x: b[0], z: b[1], r: 2.5 }] }
});

// ---- two men behind ----
// {type: 'sombra', who: [two names], seed: [[x, z], ...], quiet, carts: [{x, z, a}], spill: [lines], seen: [[lines], ...], lost: [lines]}: they walk
// where the player has walked. They are gone after `quiet` seconds without a sight of him; a cart upset in the way stops them.
addStep('sombra', {
  enter(s, S) {
    bare(); S.trail = s.seed.map(q => [...q]); S.men = s.who.map((w, i) => { const m = new Extra(w, s.seed[0][0] + i * 1.1, s.seed[0][1] + i * .9, 0); m.k = 1; m.stop = i * .5; return m }); S.hid = 0; S.said = 0; S.talk_ = 6;
    S.carts = s.carts.map(q => { const up = copy('naranjas'), down = copy('naranjasSuelo'); for (const g of [up, down]) { g.position.set(q.x, elevation(q.x, q.z), q.z); g.rotation.y = q.a || 0 } down.visible = false; return { ...q, up, down } });
    lend(S, () => { for (const c of S.carts) { c.up.removeFromParent(); c.down.removeFromParent() } })
  },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) { S.note = 'A pie, que por aquí no cabe un coche'; return }
    const end = S.trail.at(-1); if (hypot(w.x - end[0], w.z - end[1]) > .9) S.trail.push([w.x, w.z]);
    let seen = false, near = 1e9;
    S.men.forEach((m, i) => {
      const d = hypot(m.x - w.x, m.z - w.z), look = d < 46 && sees(m, w); near = min(near, d); seen ||= look;
      if ((m.stop -= dt) > 0) { m.p.walk = null; m.step(dt, api); return }
      while (m.k < S.trail.length - 1 && hypot(S.trail[m.k][0] - m.x, S.trail[m.k][1] - m.z) < .7) m.k++;
      const q = S.trail[m.k], v = look ? d > 9 ? 4.35 : 3.7 : S.hid > 8 ? 2.2 : 3.7;
      if (d > 1.2) m.order({ walk: [q], v, eyes: look ? 'player' : null }); else m.p.walk = null;
      m.step(dt, api);
      for (const c of S.carts) if (c.flat && !c['by' + i] && hypot(m.x - c.x, m.z - c.z) < 2.6) { c['by' + i] = true; m.stop = 5.5; m.order({ pose: 'hips' }); thud() }
    });
    if (near < 1.5) return api.fail('Te han alcanzado los hombres de Rovira');
    S.hid = seen ? max(0, S.hid - dt * 2.5) : S.hid + dt; S.gone = S.hid > 0 && !seen;
    if ((S.talk_ -= dt) <= 0 && seen && !api.talking() && s.seen[S.said]) { api.say(s.seen[S.said++]); S.talk_ = 9 }
    S.note = seen ? 'Te ven: dobla una esquina' + (near < 12 ? ', que los tienes encima' : '') : 'No te ven: aléjate y no te pares · ' + dots(1 - S.hid / s.quiet);
    if (S.hid > s.quiet) { api.say(s.lost); return api.next() }
    const c = S.carts.find(c => !c.flat && hypot(c.x - w.x, c.z - w.z) < 2.3);
    if (c) S.prompt = ['Volcar el puesto de naranjas', () => { c.flat = true; c.up.visible = false; c.down.visible = true; crash(.5); api.say(s.spill) }]
  },
  aims: (s, S) => (S.men || []).map(m => ({ x: m.x, z: m.z, r: 1.2, over: 2 }))
});

// ---- a hull on rails, and the winch that pulls it ----
// {type: 'cabrestante', x, z, r, pulls, call: [lines], slip: [[lines], ...], half: [lines]}: the handle has to be pulled when the men push.
const RAIL = { z: 15962, from: 1833, to: 1811.5 }; let pulled = 0;
addStep('cabrestante', {
  enter(s, S) { bare(); S.n = 0; S.beat = 0; S.miss = 0; pulled = 0 },
  play(s, S, dt, api) {
    const goal = S.n / s.pulls; pulled += clamp(goal - pulled, -dt * .12, dt * .09); yard.lay();
    if (!hub.walker || gap(s) > s.r) { S.note = 'Ponte en el cabrestante, junto a los raíles'; S.beat = 0; return }
    if (S.n >= s.pulls) { if (goal - pulled < .01 && !api.talking()) api.next(); S.note = 'Ya está arriba'; return }
    if (api.talking() && !S.on) return; S.on = true;
    S.beat += dt; const cycle = 2.6 - S.n * .09, k = S.beat % cycle, now = k > cycle - .75;
    if (now && !S.now) { beep(); S.pulled = false } if (!now && S.now && !S.pulled) S.pulled = false; S.now = now;
    S.note = (now ? '¡Ahora!' : 'Espera a que empujen…') + ' · ' + dots(S.n / s.pulls);
    if (!S.pulled || !now) S.prompt = ['Tirar de la palanca', () => {
      if (S.now && !S.pulled) { S.pulled = true; S.n++; clink(.5); thud(); if (S.n === (s.pulls >> 1)) api.say(s.half) }
      else if (!S.now) { S.n = max(0, S.n - 1); crash(.35); const l = s.slip[S.miss++]; if (l && !api.talking()) api.say(l); S.beat = 0 }
    }]
  },
  aims: s => [{ x: s.x, z: s.z, r: 1.6 }]
});

// ---- the shipyard ----
// A fishing boat like the Remedios, without her name on the bow.
const hull = paint => { const m = craftModel('pesquero', { paint }); m.children[1].removeFromParent(); return m };
// Between the wall and the water: a shed, two hulls on the stocks, the rails, timber and a crane.
//   the ribs of the new boat  (1789, 16018), the painted one (1789, 15990), the shed (1763, 15978), the tarpaulin (1769, 15967),
//   the winch (1806.5, 15962), the gate (1752, 16038).
const yard = {
  build() {
    const g = this.g = new T.Group(), by = new Map(), P = [], wall = (x, z, w, d, a = 0) => solidBox(x, z, w, d, a, 'wall');
    const base = 2, y0 = (x, z) => elevation(x, z);
    const box = (x, y, z, w, h, d, c, r = 0, tilt = 0) => { const b = new T.BoxGeometry(w, h, d); if (tilt) b.rotateZ(tilt); if (r) b.rotateY(-r); b.translate(x, y, z); if (!by.has(c)) by.set(c, []); by.get(c).push(b) };
    const wood = 0xb98d56, dark = 0x6b4a2c, pale = 0xd8b27a, rust = 0x8a4a2c, white = 0xf1ede2, blue = 0x2f6a9a, zinc = 0x9aa5a8;
    // The gate, with the name over it, and the fence along the road.
    { const x = 1752, y = y0(x, 16038); for (const z of [16033, 16043]) { box(x, y + 2.2, z, .3, 4.4, .3, dark); wall(x, z, .4, .4) } box(x, y + 4.3, 16038, .25, 1.1, 10.4, white);
      for (let z = 15990; z < 16031; z += 3) { const Y = y0(x, z); box(x, Y + .8, z, .09, 1.6, .09, dark); box(x, Y + 1.35, z + 1.5, .05, .12, 3, wood); box(x, Y + .75, z + 1.5, .05, .12, 3, wood) } wall(x, 16010.5, .2, 41);
      const c = document.createElement('canvas'); c.width = 1024; c.height = 108; const k = c.getContext('2d'); k.fillStyle = '#f1ede2'; k.fillRect(0, 0, 1024, 108); k.fillStyle = '#1f4f7a'; k.font = '700 58px Georgia'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('CHANTIER NAVAL LAHRECH', 512, 56);
      const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(10.2, 1.05), new T.MeshBasicMaterial({ map: m, color: 0xcfcbc2 })); q.position.set(x + s * .14, y + 4.3, 16038); q.rotation.y = s * PI / 2; g.add(q) } }
    // The shed, open to the yard.
    { const X = 1763, Z = 15978, y = y0(X, Z); for (const x of [-7, 7]) for (let i = 0; i < 5; i++) { box(X + x, y + 2.4, Z - 12 + i * 6, .3, 4.8, .3, dark); if (x > 0) wall(X + x, Z - 12 + i * 6, .35, .35) }
      for (let i = 0; i < 24; i++) box(X - 7, y + 2.2, Z - 11.5 + i, .08, 4.4, .94, i % 3 ? 0x8a7350 : 0x7c6646); wall(X - 7, Z, .3, 24); for (let i = 0; i < 14; i++) box(X - 6.5 + i, y + 2.2, Z - 12, .94, 4.4, .08, i % 3 ? 0x8a7350 : 0x7c6646); wall(X, Z - 12, 14, .3);
      for (const s of [-1, 1]) for (let i = 0; i < 13; i++) box(X + s * 3.75, y + 5.6, Z - 12 + i * 2, 7.8, .07, 1.92, i % 4 ? zinc : 0x8b9698, 0, -s * .22); for (let i = 0; i < 5; i++) { box(X, y + 4.75, Z - 12 + i * 6, 14, .22, .2, dark); box(X, y + 5.6, Z - 12 + i * 6, .18, 1.6, .18, dark) }
      // Benches, tools on the wall, a boiler to bend planks, drums, and an engine under a tarpaulin.
      for (const z of [-7, -1, 5]) { box(X - 5.4, y + .85, Z + z, 1.1, .12, 4, wood); for (const q of [-1.7, 1.7]) box(X - 5.4, y + .4, Z + z + q, .9, .8, .14, dark); wall(X - 5.4, Z + z, 1.1, 4) }
      for (let i = 0; i < 16; i++) box(X - 6.9, y + 1.9 + .3 * (i % 3), Z - 10 + i * 1.3, .06, .4 + .2 * (i % 2), .08, i % 2 ? zinc : 0x3a4044);
      for (let i = 0; i < 9; i++) box(X - 5.4 + .3 * sin(i * 3), y + .97, Z - 8.5 + i * 1.9, .3, .1 + .06 * (i % 3), .4, [blue, zinc, pale, rust][i % 4]);
      box(X + 1, y + .5, Z - 9.6, 6, .5, .5, zinc); box(X + 1, y + .15, Z - 9.6, 5, .3, .4, rust); wall(X + 1, Z - 9.6, 6, .6);
      for (const [a, b, c] of [[4.8, 9.6, blue], [5.6, 8.9, rust], [4.6, 8.6, blue]]) { box(X + a, y + .45, Z + b, .56, .9, .56, c); wall(X + a, Z + b, .6, .6) }
      box(X + 6, y + .55, Z - 11, 1.3, 1.1, 2, 0x5a6a62); box(X + 6, y + 1.15, Z - 11, .7, .3, 1.3, 0x5a6a62, .1); box(X + 6, y + .12, Z - 11, 1.8, .24, 2.4, dark); wall(X + 6, Z - 11, 1.6, 2.3) }
    // The boat being built: keel, stem, sternpost, ribs, and the first planks.
    { const X = 1789, Z = 16018, y = y0(X, Z) + .5, L = 15; box(X, y, Z, .28, .34, L, pale); for (let i = 0; i < 6; i++) box(X, y - .35, Z - 6.5 + i * 2.6, 1.1, .36, .4, dark);
      for (let i = 0; i < 9; i++) { const k = i / 8, r = new T.BoxGeometry(.2, .24, .8); r.rotateX(.25 + k * .55); r.translate(X, y + .1 + 2.6 * k, Z - L / 2 - 1.5 * k * k - .1); (by.get(pale) || by.set(pale, []).get(pale)).push(r) } box(X, y + 1.1, Z + L / 2 - .1, .24, 2.3, .3, pale);
      for (let i = 0; i < 15; i++) { const k = i / 14, z = Z - L / 2 + .9 + k * (L - 1.6), B = 2.25 * min(1, .28 + 1.5 * k) * (k > .8 ? 1 - (k - .8) * .9 : 1), H = 2.2 + .55 * (1 - k) * (1 - k);
        for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const a = j / 7, b = (j + 1) / 7, q = t => [B * sin(t * PI / 2) ** .75, H * (1 - cos(t * PI / 2)) * .75 + H * .25 * t], [u, v] = q(a), [U, V] = q(b), l = hypot(U - u, V - v); box(X + s * (u + U) / 2, y + .15 + (v + V) / 2, z, l + .05, .13, .14, wood, 0, s * atan2(V - v, U - u)) }
        if (i % 3 === 1) box(X, y + H + .02, z, B * 2, .1, .16, pale);
        if (i) { const K = (i - 1) / 14, C = 2.25 * min(1, .28 + 1.5 * K) * (K > .8 ? 1 - (K - .8) * .9 : 1); for (const s of [-1, 1]) for (const [t, h] of [[.98, 1], [.36, .2], [.26, .11]]) { const w0 = C * sin(t * PI / 2) ** .75, w1 = B * sin(t * PI / 2) ** .75, d = (L - 1.6) / 14; box(X + s * ((w0 + w1) / 2 + .09), y + .15 + H * h, z - d / 2, .06, .3, hypot(d, w1 - w0) + .04, pale, s * -atan2(w1 - w0, d)) } } }
      for (const s of [-1, 1]) for (const z of [-4.5, 0, 4.5]) { box(X + s * 2.9, y + .55, Z + z, .14, 2.4, .14, dark, 0, s * .5); }
      // A scaffold on the shore side.
      for (const z of [-5, 0, 5]) for (const q of [3.3, 4.3]) box(X - q, y + .9, Z + z, .1, 2.8, .1, zinc); box(X - 3.8, y + 1.1, Z, 1.1, .08, 11, wood); wall(X, Z, 5.2, L) }
    // The timber, sorted by lengths, and an old hand crane.
    for (const [x, z, n, l] of [[1772, 16012, 5, 7], [1774.5, 16012, 3, 7], [1772, 16024, 4, 5]]) { const y = y0(x, z); for (let j = 0; j < n; j++) for (let i = 0; i < 6; i++) box(x - .9 + i * .36, y + .2 + j * .17, z + .15 * sin(i * 3 + j), .3, .13, l - .3 * ((i + j) % 3), (i + j) % 3 ? pale : wood); for (const q of [-.35, .35]) box(x, y + .06, z + l * q, 2.3, .12, .16, dark); wall(x, z, 2.3, l) }
    { const x = 1801, z = 16002, y = y0(x, z); box(x, y + .3, z, 2, .6, 2, 0x8a8f8c); box(x, y + 4, z, .45, 7.4, .45, blue); box(x + 3, y + 7.4, z, 8.4, .4, .4, blue); box(x + 6.8, y + 5.6, z, .05, 3.6, .05, 0x23272a); box(x + 6.8, y + 3.7, z, .3, .4, .2, rust); wall(x, z, 2, 2) }
    // The rails, the winch and its cable.
    { const y = y0(1820, RAIL.z); for (const s of [-1, 1]) box(1822, y + .06, RAIL.z + s * 1.1, 30, .12, .14, rust); for (let i = 0; i < 16; i++) box(1808 + i * 1.9, y + .03, RAIL.z, .3, .07, 3, dark);
      box(1804.6, y + .35, RAIL.z, 1.6, .7, 1.8, 0x5a6266); box(1804.6, y + .95, RAIL.z, .7, .7, 1.4, rust); wall(1804.6, RAIL.z, 1.6, 1.8); this.y = y }
    // Pots, nets and floats by the water.
    for (let i = 0; i < 14; i++) { const x = 1834 + 1.3 * (i % 3), z = 16010 + (i / 3 | 0) * 1.5, y = y0(x, z); box(x, y + .3 + (i % 2) * .55, z, 1, .5, .8, [0x3f7a68, 0x5a6a62, 0x7a5a3a][i % 3]) } wall(1835.3, 16013, 3.6, 8);
    for (const [c, list] of by) { const pos = [], nor = []; for (const b of list) { const q = b.toNonIndexed(); pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array) } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); b.computeBoundingSphere(); g.add(new T.Mesh(b, painted(c, .12))) }
    // The painted one, and the one that is hauled up.
    const a = hull(0x2f7f8a); a.position.set(1789, y0(1789, 15990) + 1.05, 15990); g.add(a); solidBox(1789, 15990, 4.2, 12, 0, 'wall');
    for (const s of [-1, 1]) for (const z of [-3.5, 0, 3.5]) { const m = new T.Mesh(new T.BoxGeometry(.15, 1.9, .15), painted(dark, .1)); m.position.set(1789 + s * 2, y0(1789, 15990) + .8, 15990 + z); m.rotation.z = s * .5; g.add(m) }
    this.boat = hull(0xb8452f); this.boat.rotation.y = PI / 2; g.add(this.boat);
    this.rope = new T.Mesh(new T.BoxGeometry(1, .03, .03), painted(0x23272a, .1)); this.rope.frustumCulled = false; g.add(this.rope);
    this.crank = new T.Group(); for (const [x, y, w, h] of [[0, 0, .1, 1.3], [0, .6, .1, .1]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, y ? .5 : .1), painted(zinc, .4)); m.position.set(x, y, y ? .2 : 0); this.crank.add(m) } this.crank.position.set(1804.6, this.y + 1, RAIL.z + 1.1); g.add(this.crank);
    scene.add(g); this.lay()
  },
  lay() { const x = RAIL.from + (RAIL.to - RAIL.from) * pulled; this.boat.position.set(x + 6, this.y + 1.05, RAIL.z); this.rope.position.set((1805 + x) / 2, this.y + 1, RAIL.z); this.rope.scale.x = max(.1, x - 1805); this.crank.rotation.z = pulled * 60 }
};
// Built the first time somebody comes near; it stays there afterwards.
let made = false;
{ const was = scene.onBeforeRender; scene.onBeforeRender = function (...a) { was?.apply(this, a); const near = hypot(hub.x - 1790, hub.z - 15990) < 900; if (near && !made) { made = true; yard.build() } if (made) yard.g.visible = near } }
export { roof };
