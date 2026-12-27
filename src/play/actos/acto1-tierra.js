import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { skyU } from '../../scene/skystate.js';
import { beep, clink, thud } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { painted } from '../staging.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, some, wrap } from './acto1-pasos.js';
import { Nave } from './acto1-mar.js';

// Act 1 on land: field glasses, the three signs of the wind, and the hose of a boat.
const { hypot, sin, PI, cos, min, max, atan2 } = Math;

// ---- field glasses ----
// Any step with `lentes: true`: the right button, or L, raises them.
const css = document.createElement('style');
css.textContent = '#lentes{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .15s}#lentes.on{opacity:1}#lentes svg{width:100%;height:100%;display:block}';
document.head.append(css);
const glass = document.createElement('div'); glass.id = 'lentes';
glass.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><path style="stroke:none" fill="#06100f" fill-rule="evenodd" d="M-40-40H200V130H-40ZM80 13A40 40 0 1 0 80 77A40 40 0 1 0 80 13Z"/><g stroke="#dff3e8" stroke-width=".18" opacity=".6"><path d="M80 41V49M76 45H84"/></g></svg>';
document.body.append(glass);
let held = false, raised = false;
const typing = () => hub.mode || hub.cinema?.on;
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'l' && !e.repeat && !typing()) held = !held });
const lensOn = () => { const s = hub.story.cur; return !!(hub.walker && s?.lentes && !typing() && !hub.walker.task && (held || hub.walker.aiming)) };
{
  const was = hub.holdView;
  hub.holdView = () => {
    was?.();
    const on = lensOn(), w = hub.walker, c = hub.camera;
    if (on !== raised) { raised = on; glass.classList.toggle('on', on); if (on) clink(.15) }
    if (!on) return;
    c.position.set(w.x + sin(w.yaw) * .35, (w.drawY ?? w.y) + 1.62, w.z - cos(w.yaw) * .35); c.zoom = 6.5; c.updateProjectionMatrix()
  }
}
// How far, in radians, the middle of the view is from a point.
function off(p) {
  const w = hub.walker, dx = p[0] - w.x, dy = p[1] - (w.y + 1.62), dz = p[2] - w.z, d = hypot(dx, dz);
  return hypot(wrap(atan2(dx, -dz) - w.yaw), atan2(dy, d) - w.pitch * 1)
}

// ---- the sky before the levante ----
// `cielo: [[step, {nube, giro}]]` in a mission: from that step on, how much of the cloud holds on to the Rock
// (0 to 1), and the flag of the Llano: 0 hangs, 1 goes round and round, 2 streams from the east.
const sky = { nube: 0, giro: 0 };
let flag = null, lastT = 0;
const POLE = [-397, -372];
function hoist() {
  const g = new T.Group(), y = elevation(...POLE), H = 19;
  const pole = new T.Mesh(new T.CylinderGeometry(.07, .13, H, 8), painted(0xe4e4de)); pole.position.y = H / 2; g.add(pole);
  const cloth = new T.Group(); cloth.position.y = H - 3.6; g.add(cloth);
  const strips = [0x1f7a45, 0xf4f3ee, 0x1f7a45].map((tone, i) => { const m = new T.Mesh(new T.PlaneGeometry(5, 1.1, 14, 1).translate(2.5, 2.75 - i * 1.1, 0), painted(tone)); m.material.side = T.DoubleSide; m.userData.flat = m.geometry.attributes.position.array.slice(); cloth.add(m); return m });
  g.position.set(POLE[0], y, POLE[1]); scene.add(g); return { g, cloth, strips, a: 0 }
}
// The cloud itself: a row of soft puffs lying on the ridge, thicker over the top.
let puffs = null;
function cap(t) {
  if (!puffs && sky.nube > .02) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    q.addColorStop(0, '#ffffffd8'); q.addColorStop(.45, '#ffffff96'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(c); puffs = new T.Group();
    for (let i = 0; i < 64; i++) {
      const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })), u = (i * .618) % 1, v = (i * .414) % 1, mid = sin(u * PI);
      const w = (i * .755) % 1;
      s.position.set(8260 + 160 * v, 295 + 70 * mid + 95 * v * mid, -1950 + 1850 * u); s.scale.set(190 + 210 * w, 70 + 95 * w * (.4 + .6 * mid), 1); s.userData = { z: s.position.z, k: .5 + .5 * mid, i }; puffs.add(s)
    }
    scene.add(puffs)
  }
  if (!puffs) return;
  puffs.visible = sky.nube > .02; if (!puffs.visible) return;
  const day = 1 - .85 * (skyU.nightK?.value || 0);
  for (const s of puffs.children) { const d = s.userData; s.position.z = d.z + 60 * sin(t * .05 + d.i); s.material.opacity = min(1, sky.nube) * d.k * (.75 + .2 * sin(t * .11 + d.i * 2)); s.material.color.setRGB(day * .97, day * .97, day) }
}
function wave(dt, t) {
  const m = hub.story.mission, i = hub.story.step, no = k => m.steps.findIndex(s => s.id === k), at = m?.cielo?.findLast(([k]) => i >= no(k))?.[1];
  if (!m?.cielo) { if (flag) { flag.g.removeFromParent(); flag = null } sky.nube = sky.giro = 0; return cap(t) }
  const to = at || { nube: 0, giro: 0 }, k = min(1, dt * .35); sky.nube += ((to.nube || 0) - sky.nube) * k; sky.giro += ((to.giro || 0) - sky.giro) * k;
  skyU.capK.value = max(skyU.capK.value, sky.nube); cap(t);
  flag ??= hoist(); const F = flag, spin = sky.giro > .5 && sky.giro < 1.5;
  F.a += spin ? dt * .75 * (1 + .5 * sin(t * .7)) : wrap((sky.giro >= 1.5 ? PI : .4) - F.a) * min(1, dt); F.cloth.rotation.y = -F.a;
  // With no wind it hangs along the pole.
  const full = sky.giro >= 1.5 ? 1 : .32 + .5 * min(1, sky.giro);
  for (const s of F.strips) {
    const p = s.geometry.attributes.position, q = s.userData.flat;
    for (let j = 0; j < p.count; j++) { const u = q[j * 3], h = q[j * 3 + 1]; p.setXYZ(j, u * full + .02, h - u * (1 - full) * .72 - .06 * u, (sin(u * 1.7 - t * (3 + 5 * full)) * .32 + .12 * sin(u * 3.1 - t * 7)) * min(1, u * .5)) }
    p.needsUpdate = true; s.geometry.computeVertexNormals()
  }
}
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) { was?.apply(this, a); const now = performance.now() / 1000, dt = min(.1, now - lastT); lastT = now; if (!hub.mode) wave(dt, now) }
}
const PLACES = { nube: [8510, 470, -1200], bandera: [POLE[0] + 1, 0, POLE[1]] };
const spotOf = v => { const p = PLACES[v] || v; return v === 'bandera' ? [p[0], elevation(p[0], p[2]) + 17, p[2]] : p };

// {type: 'mirar', lentes: true, x, z, r, minY, list: [{at: 'nube' | 'bandera' | [x, y, z], name, seconds, near, say}]}: look at each thing
// with the glasses, held in the middle of the view for some seconds.
addStep('mirar', {
  enter(s, S) { bare(); S.todo = s.list.map((q, i) => i); S.seen = 0; S.quiet = .5; if (typeof held === 'boolean') held = false },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w || !api.there({ on: 'foot', x: s.x, z: s.z, r: s.r, minY: s.minY })) { S.note = s.back || s.text; return }
    if (!S.todo.length) { if (!api.talking()) api.next(); return }
    if (!lensOn()) { S.note = 'Coge los prismáticos (botón derecho o L) y busca: ' + S.todo.map(i => s.list[i].name).join(', '); return }
    const i = S.todo.find(i => off(spotOf(s.list[i].at)) < (s.list[i].wide || .055));
    if (i === undefined) { S.seen = max(0, S.seen - dt); S.note = 'Busca: ' + S.todo.map(i => s.list[i].name).join(', '); return }
    if (S.on !== i) { S.on = i; S.seen = 0 }
    const q = s.list[i], T = q.seconds || 3.5; S.seen += dt; S.note = q.doing || 'Mira bien, sin moverte'; S.note += ' ' + '●'.repeat(min(4, 1 + S.seen / T * 4 | 0));
    if (S.seen >= T) { S.todo.splice(S.todo.indexOf(i), 1); S.seen = 0; S.on = null; beep(); api.say(q.say) }
  },
  aims: s => s.x === undefined ? [] : gap(s) > s.r ? [{ x: s.x, z: s.z, r: 3, y: s.minY }] : []
});

// ---- the outboard of somebody else ----
// {type: 'manguito', x, z, r, times, jokes: [[lines], ...], look, done}: work on the engine while a friend makes
// them laugh. They look round between jokes: whoever is caught with his hands in it is found out.
addStep('manguito', {
  enter(s, S) { bare(); S.n = 0; S.joke = 0; S.eye = -1; S.risk = 0 },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) { S.note = 'Baja del coche'; return }
    const close = gap(s) < s.r, busy = S.work > 0;
    if (!S.begun) { S.note = s.text; if (close && w.crouch) { S.begun = true; api.say(s.jokes[0]); S.joke = 1; S.eye = 0; S.clock_ = 7 } else if (close) S.note = 'Agáchate (Z) detrás de los motores'; return }
    // They laugh for a while and then they look at the boat for a moment.
    S.clock_ -= dt; if (S.clock_ <= 0) { S.eye = S.eye ? 0 : 1; S.clock_ = S.eye ? 3.2 : 6.5; if (S.eye) api.say([some(s.look)]); else { api.say(s.jokes[S.joke % s.jokes.length]); S.joke++ } }
    const looking = S.eye === 1 && S.clock_ < 2.6;
    S.risk = max(0, S.risk + (looking && (busy || !w.crouch) && gap(s) < 14 ? .9 : -.25) * dt);
    if (S.risk >= 1) return api.fail('Te han pillado con las manos en el motor');
    S.note = (looking ? 'Están mirando: quieto y agachado' : S.eye === 1 ? 'Se vuelven: suelta' : 'Se están riendo: ahora') + ' (' + S.n + '/' + s.times + ')';
    if (!close) { S.note = 'Vuelve a los motores'; S.work = 0; return }
    if (busy) {
      hub.keys = {}; if ((S.beat = (S.beat || 0) - dt) <= 0) { S.beat = .4; clink(.18) }
      if ((S.work -= dt) <= 0) { S.n++; thud(); if (S.n >= s.times) { api.say(s.done); return api.next() } } return
    }
    if (w.crouch) S.prompt = [s.verb || 'Aflojar el manguito', () => { S.work = 1.5 }]; else S.note = 'Agáchate (Z)'
  },
  aims: s => [{ x: s.x, z: s.z, r: 1.6 }]
});
// ---- the time of the wind, told by telephone ----
// {type: 'parte', title, about, options: [[label, lines]], good, why}: one answer is right; with any other the mission is lost.
addStep('parte', {
  enter(s, S) { bare(); S.said = null; S.asked = false },
  play(s, S, dt, api) {
    if (api.talking()) return;
    if (S.said !== null) return S.said === s.good ? api.next() : api.fail(s.why);
    if (!S.asked) { S.asked = true; hub.story.ask('Llamada a Chano', s.title, s.about, s.options.map(([t, lines], i) => [t, () => { S.said = i; api.say(lines) }])) }
  },
  aims: () => []
});
// `traer: {at, x, z, a}` in a mission: after that step the player's own car, left far away, stands there.
let fetched = null;
function fetch_() {
  const m = hub.story.mission, q = m?.traer; if (!q) { fetched = null; return }
  if (fetched === m || hub.story.step <= m.steps.findIndex(s => s.id === q.at) || !hub.walker || hub.craft) return;
  fetched = m; if (hypot(hub.x - q.x, hub.z - q.z) < 400) return;
  hub.x = q.x; hub.z = q.z; hub.angle = q.a || 0; hub.speed = 0; hub.cy = null; hub.lastChunk = null
}
// `atrezo: [{que, x, z, y, a, from, to}]` in a mission: things that stand in the street, and `barcos`, boats that lie there.
const placed = new Map();
function dressing() {
  const m = hub.story.mission, i = hub.story.step, no = k => m.steps.findIndex(s => s.id === k), p = hub.walker || hub;
  for (const o of [...placed.keys()]) if (!m?.atrezo?.includes(o) && !m?.barcos?.includes(o) || i > no(o.to) || i < no(o.from)) { placed.get(o).off(); placed.delete(o) }
  for (const o of [...m?.atrezo || [], ...m?.barcos || []]) {
    const on = i >= no(o.from) && i <= no(o.to); if (!on) continue;
    if (!placed.has(o) && hypot(p.x - o.x, p.z - o.z) < 420) {
      if (m.barcos?.includes(o)) { const b = new Nave(o.kind, o, o.crew || []); placed.set(o, { b, off: () => b.off() }) }
      else { const g = copy(o.que); g.position.set(o.x, o.y ?? hub.standHeight(o.x, o.z, elevation(o.x, o.z)), o.z); g.rotation.y = -(o.a || 0); placed.set(o, { g, off: () => g.removeFromParent() }) }
    }
    const q = placed.get(o); if (q?.g) q.g.visible = !hub.cinema?.on
  }
}
{ const was = scene.onBeforeRender; scene.onBeforeRender = function (...a) { was?.apply(this, a); dressing(); fetch_() } }
export { lensOn, off, sky };
