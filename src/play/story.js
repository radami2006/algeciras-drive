import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { $ } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { npcs } from '../scene/pedestrians.js';
import { nearest } from '../core/network.js';
import { scene } from '../scene/world.js';
import { streetKinds } from '../scene/streetcars.js';
import { loosen, trafficCars } from '../scene/traffic.js';
import { cycleLength } from '../scene/people.js';
import { seatPerson } from '../scene/crew.js';
import { route } from './police.js';
import { onRun, run, getOption } from '../core/save.js';
import { sfxContext } from '../vehicle/engine.js';
import { FORMAT, missions, byId } from '../story/missions.js';
import { utter, prepare, silence } from './voices.js';
import { beep, clink, crash, ring } from '../scene/sfx.js';
import { Eyes, Flock, Cans, Toy, sendOff, painted, person, COLOURS } from './staging.js';
import { Battle, Hunt, Gear, crumb } from './battle.js';
import { play as playScene, stop as cutFilm, Player, at } from './cinema.js';
import { scenes } from '../story/scenes.js';
import { steps as extra } from './pasos.js';

// Plays the missions of src/story/missions.js (the format is explained there):
// where they start, the objective in hand, what people say, how a mission
// fails and what it pays. Progress is kept in the saved run (play/savegame.js).
const {hypot, sin, cos, PI, min, max, abs} = Math;
const RATE = 1 / 60, WORDS = {casa: 'Casa', nombre: 'Nombre', rastro: 'Rastro'};
const WHY = {dead: 'No has salido de esta', arrest: 'Te han detenido', time: 'Has llegado tarde', wreck: 'El coche ha quedado para el desguace', far: 'Has dejado el coche atrás', quit: 'Misión abandonada',
  seen: 'Te han visto', bad: 'Demasiados avisos falsos', cargo: 'La carga se ha derramado', lost: 'Se te ha escapado', close: 'Se han dado cuenta de que los sigues', fell: 'Has dejado tu puesto',
  ward: 'Le han dado demasiadas veces', holes: 'Han agujereado la carga', caught: 'Te han cortado el paso y se han llevado el cabo', badge: 'Has disparado a un agente'};

// ---- saved progress ----
// Steps can be called by name (`id`) wherever a mission points at one.
for (const m of missions) {
  const no = v => typeof v === 'string' ? m.steps.findIndex(s => s.id === v) : v;
  for (const a of [...m.cast || [], ...m.props || [], ...m.gear || [], m.cans, m.buoy, m.cargo].filter(o => o && typeof o === 'object')) { for (const k of ['from', 'to']) if (a[k] !== undefined) { const v = no(a[k]); if (v < 0) console.error(m.id, 'no step', a[k]); a[k] = v } a.from ??= 0; a.to ??= a.from }
}
const sceneOf = (part, i = step) => { const o = scenes[mission.id]?.[part], s = mission.steps[i]; return o?.[s.id] ?? o?.[i] };
const saved = run.s ??= {};
saved.d ??= []; saved.f ??= [];
// What was saved of the story before this one is no use: it starts from the beginning.
function renew() { if (saved.v !== FORMAT) { for (const k in saved) delete saved[k]; Object.assign(saved, {v: FORMAT, d: [], f: []}) } }
renew();
const done = id => saved.d.includes(id);
// Who the player is: whoever the next mission is about; Saúl once all are done.
onRun(() => {
  if (mission) { hush(); dropCar(); leave() }
  offered = hello = false; calling = 0;
  for (const k in saved) delete saved[k];
  Object.assign(saved, {d: [], f: []}, run.s);
  run.s = saved; renew(); hub.hero = lead(); hub.rewear?.()
});
const lead = () => (missions.find(m => !done(m.id)) || {player: 'saul'}).player;
hub.hero = lead();
const open = () => missions.filter(m => !done(m.id) && m.requires.every(done));

// ---- what is going on ----
let mission = null, step = 0, S = null;      // current mission, step index, its state
let J = null;                                // the odd job in hand, inside a step of several
let battle = null, hunt = null, gale = 0;    // a gunfight, cars behind the player, the wind in it
let offered = false;                         // a mission left half way, already offered
const cur = () => J && J.i >= 0 ? J.list[J.j].steps[J.i] : mission?.steps[step];
let car = null;                              // the mission's own vehicle
let deed = null;                             // what the player has done: tags, gains, suspicion, shaking
let veil = null;                             // a cut to black in progress
let check = null;                            // where a retry starts from
let calling = 0;                             // seconds until the call for the next mission
let armed = true, panelOpen = false, hello = false, outro = null, ending = null;
const lines = [];                            // what is still to be said
let spoken = null;

// ---- on screen ----
const css = document.createElement('style');
css.textContent = `
#job{position:fixed;left:var(--pad);top:calc(var(--pad) + 84px);max-width:min(400px,34vw);color:var(--cal);text-shadow:var(--edge2);pointer-events:none;opacity:0;transition:opacity .4s}
#job.on{opacity:1}
#job b{display:block;font:800 22px/1.05 Rotulo;color:var(--mint);margin-bottom:4px}
#job span{display:block;font:650 21px/1.22 Texto}
#job i{display:block;font:800 34px/1 Rotulo;margin-top:7px;font-variant-numeric:tabular-nums;font-style:normal}
#job i.short{color:#ff8a63}
#job u{display:block;width:190px;height:5px;margin-top:9px;background:#0c2a31b8;text-decoration:none}
#job u::after{content:"";display:block;height:100%;width:100%;background:var(--mint);transform-origin:left;transform:scaleX(var(--k,1))}
#job u.risk::after{background:#ff8a63}
#lines{position:fixed;left:50%;bottom:8.5%;transform:translateX(-50%);width:max-content;max-width:min(760px,47vw);text-align:center;font:650 25px/1.28 Texto;color:#fff;text-shadow:0 1px 2px #06191e,0 0 6px #06191e,0 0 16px #06191ec0;pointer-events:none;text-wrap:balance}
#lines b{font:inherit;font-weight:800}
#sheet{position:fixed;inset:0;z-index:15;display:flex;align-items:center;justify-content:flex-start;padding-left:9vw;background:linear-gradient(90deg,#0c2a31f0 0 34%,#0c2a3199 62%,transparent)}
#job[hidden],#sheet[hidden],#stamp[hidden],#lines[hidden]{display:none}
#sheet div{max-width:560px;color:var(--cal)}
#sheet small,#stamp small{font:650 19px Texto;letter-spacing:0;color:var(--mint);margin:0 0 6px;text-transform:none}
#sheet h1{font:850 clamp(52px,6vw,88px)/.9 Rotulo;margin:0 0 18px}
#sheet p{font:500 21px/1.35 Texto;margin:0 0 26px}
#sheet button{display:block;width:100%;height:auto;min-width:380px;margin:0 0 9px;padding:14px 18px;border:0;border-radius:2px;background:#f4ecdb1f;color:var(--cal);font:650 21px/1.15 Texto;text-align:left;cursor:pointer}
#sheet button small{display:block;text-align:left;color:inherit;opacity:.75;font-size:16px;margin:4px 0 0}
#sheet button:is(:hover,:focus-visible){background:var(--mint);color:#0c2a31;outline:0}
#stamp{position:fixed;left:50%;top:27%;transform:translateX(-50%);text-align:center;color:var(--cal);text-shadow:var(--edge2);pointer-events:none;animation:stamp .5s ease-out}
#stamp h1{font:850 clamp(54px,7vw,112px)/.9 Rotulo;margin:0}
#stamp p{font:650 24px/1.3 Texto;margin:12px 0 0;color:var(--mint)}
@keyframes stamp{from{opacity:0;transform:translateX(-50%) scale(1.08)}}
@media(prefers-reduced-motion:reduce){#stamp{animation:none}}
body:has(#overlay:not([hidden])) :is(#job,#lines,#stamp),body.flying :is(#job,#lines,#stamp),body:has(#sheet:not([hidden])) :is(#job,#lines,#stamp,#toast,.notice,#cross,#weaponName,#boardHint){visibility:hidden}
#sheet~*{pointer-events:auto}
#story{margin:0 0 16px;font:500 17px/1.35 Texto;color:var(--cal)}#story b{font-weight:700;color:var(--mint)}`;
document.head.append(css);
const el = (id, html = '') => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; document.body.append(d); return d };
const job = el('job', '<b></b><span></span><i hidden></i><u hidden></u>'), said = el('lines'), stamp = el('stamp'), sheet = el('sheet', '<div></div>');
said.hidden = stamp.hidden = sheet.hidden = true;
said.setAttribute('aria-live', 'polite');
const [jobName, jobText, jobTime, jobBar] = job.children;
const put = (e, t) => { if (e.textContent !== t) e.textContent = t };

let stampT = 0;
function title(small, big, below = '', time = 4) {
  stamp.innerHTML = '<small></small><h1></h1><p></p>';
  stamp.children[0].textContent = small; stamp.children[1].textContent = big; stamp.children[2].textContent = below;
  stamp.hidden = true; stamp.offsetWidth; stamp.hidden = false;
  stampT = time
}
// Lines are read one after another, each for as long as it takes to read.
function say(list) { for (const l of list || []) lines.push(l); prepare(lines) }
// Where a voice comes from: whoever is on stage, someone at hand, or a call.
function whence(who) {
  if (who === (hub.hero === 'saul' ? 'Saúl' : 'Nerea')) return null;
  const on = actors.find(n => n.who === who);
  if (on) return on;
  return hub.passenger && riding.includes(who) ? null : {phone: true}
}
function speak(dt) {
  if (spoken && (spoken.t -= dt) > 0) return;
  const next = lines.shift();
  spoken = null;
  if (!next) { said.hidden = true; return }
  const [who, text] = next;
  spoken = {t: 1.5 + text.length * .056};
  said.innerHTML = '<b></b><span></span>';
  said.firstChild.textContent = who + ': '; said.firstChild.style.color = COLOURS[who] || '#e6a92f';
  said.lastChild.textContent = text;
  said.hidden = false;
  prepare(lines);
  acting = who;
  for (const [orders, list] of live) direct(orders[list.indexOf(next)]);
  const mine = spoken;
  utter(next, whence(who), long => { if (mine === spoken) mine.t = max(mine.t, long + .35) })
}
function hush() { silence(); lines.length = 0; spoken = null; said.hidden = true }

// A sheet over the paused game with a few choices.
function ask(small, big, text, choices) {
  panelOpen = true;
  hub.releaseMouse?.();
  hub.mode = 'story'; hub.keys = {};
  const box = sheet.firstChild;
  box.innerHTML = '<small></small><h1></h1><p></p>';
  box.children[0].textContent = small; box.children[1].textContent = big; box.children[2].textContent = text;
  box.children[2].hidden = !text;
  for (const [label, act, note] of choices) {
    const b = document.createElement('button');
    b.textContent = label;
    if (note) { const s = document.createElement('small'); s.textContent = note; b.append(s) }
    b.onclick = () => { shut(); act?.() };
    box.append(b)
  }
  sheet.hidden = false;
  sheet.lastChoice = choices.at(-1)[1];
  box.querySelector('button').focus()
}
function shut() {
  panelOpen = false; sheet.hidden = true;
  hub.mode = ''; hub.last = 0; hub.keys = {};
  document.activeElement?.blur();
  hub.invalidate()
}
addEventListener('keydown', e => {
  if (!panelOpen) return;
  e.stopImmediatePropagation();
  const all = [...sheet.querySelectorAll('button')], i = all.indexOf(document.activeElement), k = e.key.toLowerCase();
  const to = k === 'arrowdown' || k === 's' ? 1 : k === 'arrowup' || k === 'w' ? -1 : 0;
  if (to) { e.preventDefault(); all[(i + to + all.length) % all.length].focus() }
  else if (k === 'escape') { const act = sheet.lastChoice; shut(); act?.() }
  else if (!['enter', ' ', 'tab'].includes(k)) e.preventDefault()
}, true);

// ---- the light over a destination ----
const glow = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.NormalBlending,
  uniforms: {tint: {value: new THREE.Color(0xffb52e)}, time: {value: 0}},
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 tint;uniform float time;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,1.7)*.62+.3*smoothstep(.05,.0,abs(vUv.y-fract(time*.45))*1.)*(1.-vUv.y);gl_FragColor=vec4(tint,a);\n#include <colorspace_fragment>\n}'
});
const beamGlow = glow.clone();
beamGlow.uniforms.tint = glow.uniforms.tint; beamGlow.uniforms.time = {value: -1};
function makeLight() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1, 10, 1, true).translate(0, .5, 0), beamGlow);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({color: 0xffb52e, fog: false}));
  g.add(ring, beam, gem);
  for (const m of g.children) { m.frustumCulled = false; m.renderOrder = 4 }
  g.visible = false;
  scene.add(g);
  return {g, ring, beam, gem}
}
const lights = [makeLight(), makeLight()];
let time = 0;
function shine(targets) {
  lights.forEach((l, i) => {
    const t = targets[i];
    l.g.visible = !!t && !hub.flight;
    if (!t) return;
    const p = hub.walker || hub, d = hypot(t.x - p.x, t.z - p.z), y = t.y ?? max(0, elevation(t.x, t.z));
    l.g.position.set(t.x, y, t.z);
    const r = min(t.r, 5);
    l.ring.scale.set(r, 1.7, r);
    l.ring.visible = !t.over;
    // Far away the thin beam rises above the roofs.
    l.beam.visible = d > 26 && !t.over;
    l.beam.scale.set(max(.7, d * .006), 34 + min(60, d * .06), max(.7, d * .006));
    const k = max(.16, min(5, d * .013));
    l.gem.scale.set(k, k * 1.45, k);
    l.gem.position.y = (t.over ? t.over : d > 26 ? 5 : 2.9) + k * 1.4 + sin(time * 2.6) * .16;
    l.gem.rotation.y = time * 1.7
  })
}

// ---- people and things placed by a mission ----
// The same person, in a seat of the car.
const seated = (who, i) => { const n = mission?.cast.find(a => a.who === who && a.ride > 1)?.ride; return seatPerson(actor(who), n || i + 1, -.25) };
const cast = new Map();
// `as`: the same person with other clothes (another name of LOOKS).
function actor(who, as) {
  if (!cast.has(who) || as !== undefined && cast.get(who).as !== as) cast.set(who, Object.assign(person(as || who), {who, as: as || ''}));
  return cast.get(who)
}
const actors = [];
let riding = [];
function stage() {
  actors.length = 0;
  for (const a of mission?.cast || []) {
    if (step >= a.from && step <= a.to) actor(a.who, a.as || '');
    if (step < a.from || step > a.to || a.ride && S?.outside !== a.who || a.job !== undefined && a.job !== J?.j) continue;
    const n = actor(a.who);
    if (a.follow && n.beside || n.cue === a) { actors.push(n); continue }
    n.cue = a; n.trip = a.path ? {pts: a.path, v: a.v ?? 1.3, i: 0, loop: a.loop, stop: a.stop ?? 0, t: a.wait ?? 0} : null; n.hits = 0; n.down = n.duck = false;
    const p = hub.walker || hub;
    const by = a.follow || a.ride; rise(n);
    const [side, back] = Array.isArray(a.follow) ? a.follow : [-1.9, 0];
    n.x = by ? p.x + cos(hub.angle) * side - sin(hub.angle) * back : a.x; n.z = by ? p.z + sin(hub.angle) * side + cos(hub.angle) * back : a.z; n.y = a.y ?? hub.standHeight(n.x, n.z, elevation(n.x, n.z)); n.h = PI - (a.a || 0); n.head[0] = 0;
    if (!live.length) { n.acts = n.said = false; players.delete(n) }
    n.eye = a.eye && {...a.eye, h: n.h, k: Math.random() * 6}; n.beside = !!a.follow; n.side = Array.isArray(a.follow) ? a.follow : null; n.gait[1] = 0;
    actors.push(n)
  }
  const list = (mission?.cast || []).filter(a => a.ride && step >= a.from && step <= a.to && S?.outside !== a.who && !S?.boarding).map(a => a.who);
  if (list.join() !== riding.join()) { riding = list; hub.passenger = list.length ? list.map(seated) : null; hub.rewear?.() }
  for (const n of cast.values()) if (!actors.includes(n)) { n.beside = false; n.cue = null }
  eyes.set(actors.filter(n => n.eye)); flock.set(mission?.steps[step]?.birds);
  gear.set(mission?.gear?.find(g => step >= g.from && step <= g.to)?.list || null);
  cans.on(!!mission?.cans && step >= mission.cans.from && step <= mission.cans.to);
  // The buoy of the story, or those of a course.
  const s = cur(), at = s?.type === 'gates' ? s.spots : mission?.buoy && step <= mission.buoy.to ? [mission.buoy] : [];
  while (buoys.length < at.length) { const b = buoy.clone(); buoys.push(b); scene.add(b) }
  buoys.forEach((b, i) => { b.visible = i < at.length; if (at[i]) b.position.set(at[i].x, 0, at[i].z) })
}
// People who act while the player keeps the control: orders given line by
// line (`live` in story/scenes.js), and hands that move with the voice.
const players = new Map();
let live = [], acting = '';
const spotOf = v => typeof v === 'string' ? v === 'player' ? [(hub.walker || hub).x, ((hub.walker || hub).y ?? 0) + 1.5, (hub.walker || hub).z] : (n => n && [n.x, n.y + 1.55, n.z])(actors.find(n => n.who === v)) : at(v);
function playerOf(n) {
  let p = players.get(n);
  if (!p) { p = new Player(n.who); p.n = n; p.R = [...n.armR, 0]; p.L = [...n.armL, 0]; players.set(n, p) }
  return p
}
function direct(orders) {
  for (const [who, o] of Object.entries(orders || {})) { const n = actors.find(n => n.who === who); if (n) { n.acts = true; playerOf(n).order(o) } }
}
function act(dt) {
  const p = hub.walker || hub;
  for (const n of actors) {
    if (n.trip && travel(n, dt)) continue;
    if (n.under) { cower(n, p, dt); continue }
    if (!n.eye && !n.beside && (n.acts || spoken && acting === n.who || n.said)) {
      const q = playerOf(n);
      q.talk = spoken && acting === n.who ? 1 : 0; n.said = true;
      if (!n.acts) { q.face = 'player'; q.eyes = 'player' }
      q.step(dt, spotOf); continue
    }
    n.head[2] = -.02 + .014 * sin(time * 1.6);
    if (n.eye) { n.h = n.eye.h + n.eye.sweep * sin(time * .55 + n.eye.k); n.gait[1] = 0; continue }
    if (n.beside) { beside(n, p, dt); continue }
    // They look at whoever comes close.
    const near = hypot(n.x - p.x, n.z - p.z) < 14, to = near ? Math.atan2(p.x - n.x, p.z - n.z) : n.h;
    const d = Math.atan2(sin(to - n.h), cos(to - n.h));
    n.h += near ? max(-dt * 2.4, min(dt * 2.4, d)) : 0;
    n.gait[0] = .25
  }
  for (const b of buoys) if (b.visible) { b.position.y = (hub.tide?.(b.position.x, b.position.z) || 0) + sin(time * 1.4) * .09; b.rotation.set(sin(time * 1.1) * .12, 0, cos(time * .9) * .12) }
}
// Goes from point to point; false once there, unless it goes round and round.
function travel(n, dt) {
  const t = n.trip; if ((t.t -= dt) > 0) return t.busy;
  const q = t.pts[t.i]; if (!q) return false;
  const dx = q[0] - n.x, dz = q[1] - n.z, d = hypot(dx, dz);
  if (d < .25) { t.i++; t.t = t.stop; n.gait[1] = n.v = 0; if (t.i >= t.pts.length && t.loop) t.i = 0; return t.i < t.pts.length && !t.stop }
  stride(n, dx, dz, d, min(t.v, d * 3 + .4), dt); return true
}
function stride(n, dx, dz, d, v, dt) {
  const X = n.x + dx / d * v * dt, Z = n.z + dz / d * v * dt; n.v = v;
  if (!insideBuilding(X, Z, elevation(X, Z) + 1) || d > 12) { n.x = X; n.z = Z }
  const e = Math.atan2(dx, dz) - n.h; n.h += Math.atan2(sin(e), cos(e)) * min(1, dt * 8);
  n.y = hub.standHeight(n.x, n.z, elevation(n.x, n.z)); n.phase = (n.phase + v * dt / cycleLength(max(.6, v))) % 1;
  n.gait[0] = n.phase; n.gait[1] = v; n.gait[2] = 0
}
// Out of cover: up, and the hands where they were.
function rise(n) { n.under = null; n.duck = false; if (n.arms) { [n.armR, n.armL] = n.arms; n.arms = null; n.gait[2] = n.head[2] = 0 } }
// Under fire: down behind the nearest thing there is, hands over the head.
function cower(n, p, dt) {
  n.arms ??= [[...n.armR], [...n.armL]];
  const u = n.under, k = min(1, dt * 7);
  if (u.at && hypot(u.at[0] - n.x, u.at[1] - n.z) > .4) return stride(n, u.at[0] - n.x, u.at[1] - n.z, hypot(u.at[0] - n.x, u.at[1] - n.z), 4.6, dt);
  n.v = n.gait[1] = 0; n.duck = true; n.gait[2] += (.6 - n.gait[2]) * k; n.head[2] += (-.38 - n.head[2]) * k;
  for (let i = 0; i < 4; i++) { n.armR[i] += ([2.1, -.1, 1.7, 0][i] - n.armR[i]) * k; n.armL[i] += ([2.1, -.1, 1.7, 0][i] - n.armL[i]) * k }
}
// Walks with the player, a step behind and to one side, or where `follow` says:
// [metres to the right, metres behind].
function beside(n, p, dt) {
  const yaw = p.heading ?? p.yaw ?? hub.angle, [side, back] = n.side || [-1.3, .7], tx = p.x + cos(yaw) * side - sin(yaw) * back, tz = p.z + sin(yaw) * side + cos(yaw) * back;
  let dx = tx - n.x, dz = tz - n.z, d = hypot(dx, dz);
  if (d > 40) { n.x = tx; n.z = tz; d = 0 }
  const v = n.v = max(0, min(6.2, (d - .35) * 2.4)); n.gait[2] = 0;
  if (v > .15) {
    const X = n.x + dx / d * v * dt, Z = n.z + dz / d * v * dt;
    if (!insideBuilding(X, Z, elevation(X, Z) + 1) || d > 12) { n.x = X; n.z = Z }
    const e = Math.atan2(dx, dz) - n.h; n.h += Math.atan2(sin(e), cos(e)) * min(1, dt * 8);
  }
  n.y = hub.standHeight(n.x, n.z, elevation(n.x, n.z));
  n.phase = (n.phase + v * dt / cycleLength(max(.6, v))) % 1;
  n.gait[0] = n.phase; n.gait[1] = v; n.gait[2] = 0
}
const eyes = new Eyes(scene), flock = new Flock(scene), cans = new Cans(scene), toy = new Toy(scene), gear = new Gear();
const buoy = new THREE.Group(), buoys = [buoy];
{
  const orange = painted(0xe2602a), dark = painted(0x26292c);
  const body = new THREE.Mesh(new THREE.SphereGeometry(.42, 12, 8), orange), mast = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.3, 5), dark), flag = new THREE.Mesh(new THREE.BoxGeometry(.42, .28, .02), dark);
  body.position.y = .12; mast.position.y = .95; flag.position.set(.22, 1.44, 0);
  buoy.add(body, mast, flag); buoy.visible = false;
  scene.add(buoy)
}

// ---- the mission's vehicle ----
const aboard = () => !!car?.mine && !hub.walker && hub.carKind === car.kind && !hub.vehicleType;
function place(v) {
  const kind = streetKinds.findIndex(k => k.name === v.kind);
  if (!streetKinds[kind].batch) return;
  // At the kerb, pointing along the street, clear of the player's own car.
  let {x, z, a} = v;
  const n = !v.exact && nearest(x, z, true), P = hub.walker;
  const free = (X, Z) => hypot(X - hub.x, Z - hub.z) > 7 && (!P || hypot(X - P.x, Z - P.z) > 4) && !insideBuilding(X, Z, elevation(X, Z) + 1);
  if (n && n.dist < 12) {
    const dx = n.s.X - n.s.x, dz = n.s.Z - n.s.z, d = n.s.d || 1, off = max(0, n.s.w / 2 - 1.15);
    a = Math.atan2(dx, -dz);
    spots: for (const along of [0, 9, -9, 16, -16]) for (const side of [1, -1]) {
      const X = n.x + (dx * along - dz * off * side) / d, Z = n.z + (dz * along + dx * off * side) / d;
      if (free(X, Z)) { x = X; z = Z; break spots }
    }
  }
  for (let i = trafficCars.length - 1; i >= 0; i--) if (hypot(trafficCars[i].x - x, trafficCars[i].z - z) < 8) trafficCars.splice(i, 1);
  const body = loosen(kind, streetKinds[kind].fixed ? streetKinds[kind].coat : v.paint, x, z, a);
  body.knocked = 1e9; if (v.flat) body.flat = v.flat;
  car = {kind, body, x, z, hp: 100, mine: false, v}
}
function follow() {
  if (!car) return;
  if (car.mine) {
    if (hub.carKind === car.kind && !hub.vehicleType) { car.x = hub.x; car.z = hub.z; return }
    // Another car was taken: this one stays where it was left.
    car.mine = false;
    car.body = trafficCars.find(c => c.kind === car.kind && hypot(c.x - car.x, c.z - car.z) < 6) || null
  }
  if (car.body && trafficCars.includes(car.body)) {
    car.x = car.body.x; car.z = car.body.z;
    if (car.body.dead) return 'wreck'
  }
  if (!hub.walker && hub.carKind === car.kind && hypot(hub.x - car.x, hub.z - car.z) < 5) { car.mine = true; car.body = null; return }
  const p = hub.walker || hub;
  if (hypot(p.x - car.x, p.z - car.z) > 270 && car.mine !== undefined && !car.v.loose) return 'far'
}
// The player, at the wheel of it.
function wheel() { hub.board({src: 'traffic', car: car.body}); hub.walker = null; hub.camAngle = hub.angle; hub.speed = 0; hub.updateControls(); follow() }
function dropCar() {
  if (car?.body) { const i = trafficCars.indexOf(car.body); if (i >= 0) trafficCars.splice(i, 1) }
  car = null
}
// Every knock the player's car takes (scene/traffic.js, play/game.js).
function hit(v) {
  if (!mission || !aboard() || !mission.fail.includes('vehicleDestroyed')) return;
  deed.shake += max(0, v - 1.5) * .045;
  car.hp -= max(0, v - 3) * 1.5
}

// ---- running a mission ----
// A scene, if there is one and it can be shown now: what was being said gives way.
function film(sc, ctx) {
  if (!sc || !hub.cinema.ready || hunt?.near(90) || battle?.men.length) return false;
  hush();
  return playScene(sc, ctx)
}
const blank = () => ({tags: {}, gains: [], seen: 0, shake: 0, holes: 0});
const copy = d => ({...d, tags: {...d.tags}, gains: [...d.gains], seen: 0});
let retry = false;
const shown = new Set();                     // scenes of steps already seen
function begin(m, from = null) {
  // Some missions change hands half way: `hero` in the step where they do.
  const hero = m.steps.slice(0, (from?.step || 0) + 1).findLast(s => s.hero)?.hero || m.player;
  if (hub.hero !== hero) { hub.hero = hero; hub.rewear?.() }
  live = [];
  endFights(true); offered = true; handover = false;
  mission = m; step = from ? from.step : 0; armed = false; outro = null; J = null;
  deed = from?.deed ? copy(from.deed) : blank();
  dropProps();
  dropCar(); hush();
  hub.clock.rate = RATE * (m.rate ?? .1);
  hub.setHour(from ? from.hour : m.hour, true);
  hub.setWeather(m.weather, true);
  check = from; hub.gunmen.mercy = (from?.falls || 0) > 1 ? 1.18 : 1;
  const small = !m.giver || m.giver === {saul: 'Saúl', nerea: 'Nerea'}[m.player] ? '' : 'Encargo de ' + m.giver, name = () => title(small, m.title, '', 4.2);
  let opening = false;
  if (!from) {
    check = {step: 0, x: m.start.x, z: m.start.z, hour: m.hour, g: hub.armoury.pack(), falls: check?.falls || 0}; delete saved.k;
    // The scene speaks the intro; without it the lines are read while playing.
    if (!retry) { shown.clear(); opening = film(scenes[m.id]?.open, {lines: m.intro, title: m.title, small, done(titled, broken) { if (!titled) name(); if (broken) lines.unshift(...m.intro) }}) }
    if (!opening) say(m.intro)
  }
  if (!opening) name();
  retry = false;
  enter();
  // Past the point where the mission's vehicle was taken, it waits near by.
  const got = from && m.steps.slice(0, step).findLast(s => s.type === 'steal');
  if (got && m.steps[step].type !== 'steal' && !m.steps.slice(0, step + 1).some(s => s.leaves)) { const c = from.car; place(c ? {...got.vehicle, x: c[0], z: c[1], a: c[2], exact: true} : {...got.vehicle, x: from.x, z: from.z, a: from.a, exact: false}); if (from.car === null && !from.w && car?.body) wheel(); aim(true) }
  // Whoever was coming behind at that point comes again.
  if (from && m.steps[step].chase === undefined) { const c = m.steps.slice(0, step).findLast(s => s.chase !== undefined)?.chase; if (c) { hunt?.stop(); hunt = new Hunt(c, say) } }
}
// What the steps of play/pasos.js may use.
const api = {next: g => next(g), fail: w => fail(w), say, hub, there: s => there(s), aboard: () => aboard(), prop, sendOff, route: (a, b) => route(a, b, 60000, true) || [b], aim: () => aim(true), car: () => car, talking: () => !!(spoken || lines.length), get deed() { return deed }, get actors() { return actors }};
function enter() {
  const s = cur(), first = s.ifs?.find(([k]) => k === '*' || (k.startsWith('tag:') ? deed.tags[k.slice(4)] : saved.f.includes(k)))?.[1];
  S = {t: 0, left: s.seconds ?? null, limit: s.limit ?? null, dived: false, stay: 0, talks: s.chat ? [...s.chat] : null};
  if (s.type === 'jobs') { J = {list: s.jobs, todo: s.jobs.map((q, i) => i), j: -1, i: -1}; S.left = null }
  if (s.type === 'board') S.boarding = true;
  // A second vehicle in the same mission: the first stays where it was left.
  if (s.type === 'steal' && car && car.v !== s.vehicle) car = null;
  if (s.type === 'errand') S.outside = s.who;
  if (s.type === 'gates') S.gate = 0;
  if (s.hour !== undefined && s.type !== 'cut') hub.setHour(s.hour, true);
  if (s.type === 'visit') { S.todo = s.spots.map((q, i) => i); S.left = null }
  if (s.type === 'watch') Object.assign(S, {queue: [...s.cars], wait: 2, out: [], good: 0, bad: 0, missed: 0});
  if (s.weather) hub.setWeather(s.weather, false);
  deed.seen = 0;
  if (s.gale !== undefined) gale = s.gale;
  if (s.ring) ring();
  toy.show(null);
  extra[s.type]?.enter?.(s, S, api);
  // Whoever shoots, and whoever comes behind; both go on until told otherwise.
  if (battle && !s.fight && !s.keepFight) { battle.close(); battle = null }
  if (s.fight) { battle?.close(); battle = new Battle({...s.fight, keep: s.fight.keep ? {own: true, includes: c => c === car?.body} : null}, say) }
  if (s.chase === false) { hunt?.leave(); hunt = null }
  else if (s.chase) { hunt?.stop(); hunt = new Hunt(s.chase, say) }
  if (s.police) hub.police.setStars(max(s.police, hub.police.stars));
  // The place where a retry resumes, once the drive there is done.
  if (s.save && step > check.step) {
    hub.emit('score', 'check');
    const w = hub.walker, p = w || hub;
    check = {step, x: p.x, z: p.z, a: w ? w.yaw : hub.angle, hour: hub.clock.hour, deed: copy(deed), g: hub.armoury.pack(), falls: 0};
    if (car) check.car = aboard() ? null : [car.x, car.z, car.body?.a ?? hub.angle];
    if (w) { check.w = 1; if (w.y > elevation(w.x, w.z) + 3) check.y = w.y }
    keepCheck()
  }
  stage(); shield(s); aim(true);
  // A step may open with a scene of its own, which says its lines.
  const sc = !J || s.type === 'jobs' ? sceneOf('at') : null, id = mission.id + step, acts = sceneOf('live');
  if (acts && s === mission.steps[step]) live.push([acts, s.say]);
  if (sc && !shown.has(id) && film(sc, {lines: s.say || []})) { shown.add(id); return }
  say(first); say(s.say)
}
// Those the player looks after take cover, or go on with their work.
function shield(s) {
  const W = hub.gunmen.wards; W.length = 0;
  for (const n of actors) if (n.under && !s.guard?.some(g => g.who === n.who)) rise(n)
  for (const g of s.guard || []) {
    const n = actors.find(n => n.who === g.who); if (!n) continue;
    n.hits = 0; n.under = g.at ? {at: g.at} : null; n.safe = 0;
    n.hit = () => { if (time < n.safe || ending) return; n.hits++; n.safe = time + 7; const l = g.hurt?.[n.hits - 1]; if (l) say([l]); if (n.hits >= 3) { n.down = true; fail('ward') } };
    W.push(n)
  }
}
// The friend who does not shoot but says where they come from.
function lookout(s) {
  if (!s.calls || !battle || lines.length || spoken || time < (S.callT ?? time + 3)) { S.callT ??= time + 3; return }
  const p = hub.walker || hub, yaw = hub.walker ? hub.walker.yaw : hub.angle, n = battle.men.filter(n => n.state === 'fight').sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0];
  if (!n) return;
  const b = Math.atan2(sin(Math.atan2(n.x - p.x, p.z - n.z) - yaw), cos(Math.atan2(n.x - p.x, p.z - n.z) - yaw)), side = abs(b) > 2.1 ? 'back' : b > .35 ? 'right' : b < -.35 ? 'left' : 'front';
  if (side === S.called) { S.callT = time + 3; return }
  S.called = side; S.callT = time + 7; const l = s.calls[side]; if (l) say([l[(S.calls = (S.calls || 0) + 1) % l.length]])
}
function next(gain) {
  if (gain) { deed.gains.push(gain); if (gain.tag) deed.tags[gain.tag] = (deed.tags[gain.tag] || 0) + 1 }
  // Inside one of several jobs: its next part, and then the jobs left.
  if (J && J.i >= 0) {
    const job = J.list[J.j];
    if (++J.i < job.steps.length) return enter();
    J.i = -1; J.todo.splice(J.todo.indexOf(J.j), 1); J.j = -1; if (job.done) say(job.done); if (job.cash) { const c = typeof job.cash === 'function' ? job.cash(deed.tags) : job.cash; hub.action.cash += c; hub.teleportNotice('+' + c + ' €') }
    if (J.todo.length) { S = {t: 0, left: null, limit: null, stay: 0}; stage(); return aim(true) }
  }
  J = null;
  step = gain?.to === 'end' ? mission.steps.length : step + 1;
  // Steps of one ending only: `when`, the tag of what was decided.
  while (mission.steps[step]?.when && !deed.tags[mission.steps[step].when]) step++;
  if (step >= mission.steps.length) return finish();
  enter()
}
function finish() {
  const m = mission, r = {cash: 0, ...m.reward}, end = m.ends?.find(e => !e.if || e.if(deed.tags)), gains = end ? [...deed.gains, end] : deed.gains;
  for (const g of gains) for (const [k, v] of Object.entries(g.reward || {})) r[k] = (r[k] || 0) + v;
  hub.emit('score', 'finish');
  saved.d.push(m.id); delete saved.k;
  for (const f of [...m.sets, ...gains.flatMap(g => g.sets || [])]) if (!saved.f.includes(f)) saved.f.push(f);
  for (const k in WORDS) if (r[k]) saved[k[0]] = (saved[k[0]] || 0) + r[k];
  // Every hole in the paintwork comes off the bill.
  if (m.holes) r.cash = max(0, r.cash - min(m.holes[1], deed.holes * m.holes[0]));
  if (r.cash) hub.action.cash += r.cash;
  const last = end?.outro || m.outro, close = scenes[m.id]?.close, tag = close && (typeof close === 'function' ? close(end?.sets?.[0], deed.tags) : close);
  leave();
  if (lead() !== hub.hero) handover = true; else if (open()[0]?.hail) calling = open()[0].wait ?? 9;
  hub.saveRun?.();
  const bits = [r.cash && '+' + r.cash + ' €', ...Object.keys(WORDS).map(k => r[k] && WORDS[k] + ' ' + (r[k] > 0 ? '+' : '−') + abs(r[k]))].filter(Boolean);
  outro = () => title(m.closing || 'Misión cumplida', m.title, bits.join('   '), 5.5);
  if (!film(tag, {lines: last, back: end?.leaves && (() => ashore(end.leaves))})) { say(last); if (end?.leaves) ashore(end.leaves) }
}
function leave() {
  // The people of the last step stay to say goodbye, then go.
  if (hub.passenger) { hub.passenger = null; riding = []; hub.rewear?.() }
  endFights(); toy.show(null);
  mission = S = check = deed = J = null; car = null; live = [];
  dropProps(); eyes.set([]); flock.set(null); cans.on(false);
  hub.clock.rate = RATE;
  for (const b of buoys) b.visible = false;
  job.classList.remove('on');
  aim(true)
}
// The fights end: at once, or by themselves out of sight.
function endFights(now) {
  if (now) { battle?.stop(); hunt?.stop(); gear.clear() } else { battle?.close(); hunt?.leave() }
  battle = hunt = null; gale = 0; hub.gale = 0; hub.gunmen && (hub.gunmen.wards.length = 0)
}
// ---- a mission left half way ----
// What the cookie keeps of it. With another number the mission starts over.
const mark = m => FORMAT + '.' + m.steps.length;
function keepCheck() {
  const c = check, r = v => Math.round(v * 10) / 10;
  saved.k = {v: mark(mission), i: mission.id, n: c.step, x: r(c.x), z: r(c.z), a: +c.a.toFixed(2), h: +c.hour.toFixed(2), g: c.g, t: c.deed.tags, r: c.deed.gains.map(o => ({r: o.reward, s: o.sets}))};
  if (c.car) saved.k.c = c.car.map(r);
  if (c.w) saved.k.w = 1; if (c.y) saved.k.y = r(c.y); if (c.deed.holes) saved.k.o = c.deed.holes;
  hub.saveRun?.()
}
function halfway() {
  const k = saved.k, m = k && byId[k.i];
  if (!k) return null;
  if (!m || done(m.id) || !m.requires.every(done)) { delete saved.k; return null }
  const good = k.v === mark(m) && k.n > 0 && k.n < m.steps.length && Number.isFinite(k.x) && Number.isFinite(k.z);
  return {m, from: good ? {step: k.n, x: k.x, z: k.z, a: k.a || 0, hour: k.h, g: k.g, w: k.w, y: k.y, car: k.c, falls: 0, deed: {...blank(), tags: {...k.t}, holes: k.o || 0, gains: (k.r || []).map(o => ({reward: o.r, sets: o.s}))}} : {step: 0, x: m.start.x, z: m.start.z}}
}
function fail(why) {
  if (!mission || ending) return;
  if (why !== 'quit') hub.emit('score', 'fail');
  const m = mission, from = check;
  if (why === 'dead') from.falls = (from.falls || 0) + 1;
  cutFilm(); hush();
  ending = {t: why === 'quit' ? 0 : 1.4, go() {
    dropCar(); leave(); actors.length = 0;
    if (why === 'quit') { delete saved.k; return title('', WHY.quit, '', 3) }
    ask('Misión fallida', m.title, (WHY[why] || why) + '.', [
      ['Volver a intentarlo', () => { again(m, from) }],
      ['Dejarlo para otro momento', () => { delete saved.k; hub.saveRun?.() }, 'Podrás empezarla de nuevo en ' + (m.start.place || 'el mismo sitio')]
    ])
  }};
  if (why !== 'quit') title('Misión fallida', WHY[why] || why, '', 1.4)
}
function again(m, from) {
  hub.police.clear('');
  hub.spawn(from.x, from.z, from.a);
  hub.police.hp = 100;
  if (from.g) hub.armoury.unpack(from.g);
  // Where it was reached on foot, on foot; the car waits in the nearest street.
  if (from.w) stand(from);
  retry = true; check = from;
  begin(m, from.step ? from : null);
  if (!from.step) hush(), say(m.steps[0].say)
}
// The player on foot, there: on a roof too.
function stand(s) {
  if (!hub.walker) hub.toggleVehicle();
  const w = hub.walker; if (!w) return;
  w.task = null; w.air = false;
  if (s.y !== undefined || hub.craft || hypot(hub.x - s.x, hub.z - s.z) >= 3.8) hub.teleport({x: s.x, z: s.z});
  // Beside the car, not inside it, when that is where the car was left.
  else { const q = hub.exitSpot(); if (q) hub.teleport(q) }
  if (s.y !== undefined) { w.y = w.lastY = w.drawY = s.y; w.lastX = s.x; w.lastZ = s.z; w.vx = w.vz = 0; w.water = null; w.placed = true }
  if (s.a !== undefined) w.yaw = w.heading = s.a
}

// Ashore after the last scene of a mission: `leaves` in one of its `ends`. The boat goes back to its mooring.
function ashore(s) {
  const c = hub.craft; hub.speed = 0;
  stand(s);
  if (hub.walker && c) { hub.x = s.x; hub.z = s.z; hub.shedCraft(); hub.leaveCraft(c, null) }
  $('toast').hidden = true
}

// ---- a cut to black, and the change of character ----
let handover = false;
function blackout(small, below, mid, after) {
  const c = $('curtain');
  c.children[0].textContent = small; c.children[1].textContent = below;
  c.classList.add('on');
  veil = {t: 0, mid, after}
}
function draw(dt) {
  hub.keys = {}; if (!hub.walker) hub.speed = 0;
  veil.t += dt;
  if (veil.mid && veil.t > .9) { const f = veil.mid; veil.mid = null; f(); hub.invalidate() }
  if (veil.t > 2.9) { const f = veil.after; veil = null; $('curtain').classList.remove('on'); f?.() }
}
function change() {
  handover = false;
  const m = open()[0], home = m?.home || {x: -162, z: 2500};
  blackout(lead() === 'saul' ? 'Saúl' : 'Nerea', m?.eve || '', () => {
    hub.hero = lead();
    hub.police.clear(''); hub.spawn(home.x, home.z); hub.police.hp = 100;
    if (m) { hub.setHour(m.hour - .4, true); hub.setWeather(m.weather, true) }
    hub.rewear?.(); hub.saveRun?.()
  }, () => { if (m) say(m.hail) })
}

// ---- vehicles on stage ----
const props = [];
function prop(kind, x, z, a, paint = 0xf2f2ef) {
  const k = streetKinds.findIndex(q => q.name === kind);
  const c = loosen(k, streetKinds[k].fixed ? streetKinds[k].coat : paint, x, z, a);
  props.push(c);
  return c
}
function dropProps() {
  for (const c of props) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) }
  props.length = 0
}
// Parked scenery cars of the mission, put down when the player is near.
function keepProps() {
  const p = hub.walker || hub;
  for (const q of mission.props) {
    const on = step >= q.from && step <= q.to && hypot(p.x - q.x, p.z - q.z) < 230;
    if (on && !(q.car && trafficCars.includes(q.car))) q.car = prop(q.kind, q.x, q.z, q.a, q.paint)
  }
}

// ---- lookout: tell the cars that matter from the rest ----
const some = list => list[Math.random() * list.length | 0];
function watch(s, dt) {
  const p = hub.walker || hub, name = c => streetKinds[c.kind].name, d = c => hypot(c.x - p.x, c.z - p.z);
  if ((p.y ?? 0) < s.minY - 3) return fail('fell');
  if (s.special && !S.odd && S.good + S.missed + S.bad >= s.special.after) { S.odd = 1; S.queue.unshift(s.special.kind); S.wait = 0 }
  if ((S.wait -= dt) <= 0 && S.queue.length) {
    const odd = S.odd === 1 && !!(S.odd = 2), kind = S.queue.shift(), lane = s.paths && S.queue.length % 3 === 1 ? s.paths : s.path, way = S.queue.length % 2 || odd ? lane : [...lane].reverse(), [a, b] = way.map(([x, z]) => ({x, z}));
    const road = [a, ...(route(a, b, 60000, true) || [b])], c = prop(kind, road[0].x, road[0].z, 0, odd ? s.special.paint : some([0xf2f2ef, 0x8d939a, 0x1f4e9a, 0xb3191f])); if (odd) c.odd = true;
    c.a = Math.atan2(road[1].x - road[0].x, -(road[1].z - road[0].z));
    S.out.push(sendOff(c, road, odd ? 7 : s.speed ?? 11.5, c => { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1); c.away = true }));
    S.wait = s.every
  }
  for (const c of S.out) {
    if (d(c) < s.reach) c.came = true;
    else if (c.came && !c.told && d(c) > s.reach + 12 && s.law.includes(name(c))) { c.told = true; S.missed++; say([some(s.missed)]) }
  }
  S.out = S.out.filter(c => !c.away);
  S.prompt = [s.verb || 'Avisar', () => {
    const c = trafficCars.filter(c => !c.told && s.law.includes(name(c)) && d(c) < s.reach).sort((a, b) => d(a) - d(b))[0];
    hush();
    const odd = trafficCars.find(c => c.odd && !c.told && d(c) < s.reach);
    if (odd) { odd.told = true; deed.tags.negro = 1; say(s.special.say); return }
    if (c) { c.told = true; S.good++; say([some(s.right)]) }
    else { S.bad++; const near = trafficCars.some(c => name(c) === 'police' && d(c) < s.reach); say([near ? s.local : some(s.wrong)]); if (S.bad >= 3) fail('bad') }
  }];
  S.note = s.text + ' · Avisos buenos: ' + S.good + ' · Falsos: ' + S.bad;
  if (!S.queue.length && !S.out.length && !lines.length && !spoken) { S.prompt = null; if (s.special && !deed.tags.negro) say(s.special.quiet); if (S.missed) deed.tags.fallo = 1; next() }
}

// ---- following a car without being noticed ----
function legs(from, path) { const road = [from]; for (const [x, z] of path) road.push(...(route(road.at(-1), {x, z}, 60000, true) || [{x, z}])); return road }
function tail(s, dt) {
  const p = hub.walker || hub, v = s.vehicle;
  if (!S.lead) {
    if (hypot(p.x - v.x, p.z - v.z) > s.spawnAt) return;
    const road = [{x: v.x, z: v.z}]; for (const [x, z] of s.path) road.push(...(route(road.at(-1), {x, z}, 60000, true) || [{x, z}]));
    S.lead = prop(v.kind, v.x, v.z, Math.atan2(road[1].x - v.x, -(road[1].z - v.z)), v.paint); S.road = road; aim(true)
  }
  const c = S.lead, d = hypot(p.x - c.x, p.z - c.z);
  if (!trafficCars.includes(c)) return fail('lost');
  if (c.knocked > 0 && c.guide || c.dead) return fail('close');
  if (!S.off) {
    if (d < 80 && !hub.walker) {
      S.off = true; say(s.go);
      const all = () => sendOff(c, S.road, s.speed, () => { S.there = true });
      // A stop that is no stop: it waits, turns round and comes back past the player.
      if (!s.feint) all();
      else sendOff(c, legs({x: c.x, z: c.z}, s.feint.path), s.speed, () => { S.halt = s.feint.seconds; say(s.feint.say); S.go = () => { S.road = legs({x: c.x, z: c.z}, s.path); S.easy = 14; say(s.feint.back); all() } })
    }
    return
  }
  if (S.halt > 0 && (S.halt -= dt) <= 0) S.go();
  S.easy = max(0, (S.easy || 0) - dt);
  if (S.easy || S.halt > 0) { S.note = S.halt > 0 ? 'Se ha parado: no te acerques' : 'Vuelve hacia ti: apártate y déjala pasar'; if (d > 14 || S.easy) return }
  if (S.there) { props.splice(props.indexOf(c), 1); return next() }
  S.note = d < s.near + 8 ? 'Estás demasiado cerca' : d > s.far - 40 ? 'Se te escapa' : null;
  deed.seen = max(0, deed.seen + (d < s.near ? .28 : d < s.near + 8 ? .06 : -.09) * dt);
  if (deed.seen >= 1) return fail('close');
  S.lost = d > s.far ? (S.lost || 0) + dt : 0;
  if (S.lost > 7) fail('lost')
}

// ---- a fragile load, and the levante on a tall van ----
function strain(dt) {
  if (!aboard()) { S.v = null; return }
  const v = hub.speed, a = hub.angle, turn = S.a === undefined || S.v == null ? 0 : Math.atan2(sin(a - S.a), cos(a - S.a)) / dt;
  const pull = S.v == null ? 0 : min(14, hypot((v - S.v) / dt, turn * v));
  S.v = v;
  S.pull = (S.pull || 0) + (pull - (S.pull || 0)) * min(1, dt * 7);
  deed.shake = max(0, deed.shake + (S.pull > 5.8 ? (S.pull - 5.8) * .032 : -.011) * dt);
  if (mission.gusts) {
    const gust = max(0, sin(time * .37) + .6 * sin(time * .91 + 1) - .45);
    hub.angle -= cos(a) * gust * .04 * min(1, abs(v) / 18) * dt
  }
  S.a = hub.angle;
  return deed.shake >= 1
}

// ---- a checkpoint on the road: wait, go round it, or leave the load ----
function control(s, dt) {
  const b = s.block, p = hub.walker || hub, d = hypot(p.x - b.x, p.z - b.z);
  if (S.over) return;
  if (!S.cars) {
    if (d > 250) return;
    const n = nearest(b.x, b.z, true), dx = (n.s.X - n.s.x) / n.s.d, dz = (n.s.Z - n.s.z) / n.s.d, a = Math.atan2(dx, -dz);
    S.cars = [prop('guardia', n.x - dz * 1.9, n.z + dx * 1.9, a + 1.2), prop('guardia', n.x + dz * 1.9 + dx * 7, n.z - dx * 1.9 + dz * 7, a - 1.2)];
    S.clock = b.seconds; say(b.say); aim(true)
  }
  if (d < 26) {
    S.over = true; S.clock = S.note = null; deed.tags.control = 1; say(b.caught); hub.police.setStars(2);
    return
  }
  const waiting = d < 230 && abs(hub.speed) < 1;
  if (waiting) S.clock -= dt;
  S.note = d < 230 ? waiting ? 'Espera a que levanten el control' : 'Hay un control: para y espera, da un rodeo o deja la carga' : null;
  if (S.clock <= 0) {
    S.over = true; S.clock = S.note = null; deed.tags.espera = 1; say(b.clear);
    for (const c of S.cars) sendOff(c, [{x: c.x, z: c.z}, ...(route(c, {x: b.off[0], z: b.off[1]}, 60000, true) || [])], 15)
  }
}

// Is the player where the step asks, and in the way it asks?
function there(s, x = s.x, z = s.z, r = s.r) {
  const w = hub.walker, p = w || hub;
  if (s.minY !== undefined && (w?.y ?? 0) < s.minY) return false;
  const swim = !!w && w.water !== null && w.water !== undefined;
  if (s.on === 'boat') return !w && !!hub.craft?.kind.boat && hypot(p.x - x, p.z - z) < r;
  if (s.on === 'car' && (w || hub.craft) || s.on === 'foot' && (!w || swim || w.task) || s.on === 'swim' && !swim) return false;
  if (hypot(p.x - x, p.z - z) >= r) return false;
  return !!w || s.pass || s.type === 'exit' || abs(hub.speed) < 9
}
// ---- jobs done with the hands ----
const ahead = (w, d) => { const y = w.heading ?? w.yaw; return [w.x + sin(y) * d, w.z - cos(y) * d] };
function chore(s, dt) {
  const w = hub.walker, p = w || hub;
  switch (s.type) {
    // Walk with a load that falls if one runs.
    case 'carry': {
      toy.show(w ? 'crates' : null); if (!w) return S.note = 'Las cajas van a pie';
      if (!S.lifted) { S.lifted = 1; hub.emit('chore', 'box') }
      const v = w.speed || 0; w.crouch = false;
      S.tip = max(0, (S.tip || 0) + (w.air ? 2.4 : v > 3 ? .5 : -.5) * dt);
      const [x, z] = ahead(w, .5); toy.put(x, (w.drawY ?? w.y) + .78, z, PI - (w.heading ?? 0), sin(time * 9) * .12 * S.tip);
      if (S.tip > .3) S.note = 'Más despacio, que se te caen';
      if (S.tip >= 1) { S.tip = 0; deed.tags[s.tag] = (deed.tags[s.tag] || 0) + 1; crash(.4); say([some(s.oops)]) }
      if (there({...s, on: 'foot'})) { hub.emit('chore', 'box'); next() } return
    }
    // Something that gets away downhill, or up in the air.
    case 'catch': {
      const q = S.toy ??= {x: s.path[0][0], z: s.path[0][1], i: 1, r: 0}, to = s.path[q.i], d = hypot(q.x - p.x, q.z - p.z);
      if (to) { const v = s.v * (d > 26 ? .25 : d < 5 ? 1.05 : .8), l = hypot(to[0] - q.x, to[1] - q.z), k = min(1, v * dt / (l || 1)); q.a = Math.atan2(to[0] - q.x, to[1] - q.z); q.x += (to[0] - q.x) * k; q.z += (to[1] - q.z) * k; q.r += v * dt; if (k >= 1) q.i++ }
      const low = s.toy === 'can', y = hub.standHeight(q.x, q.z, elevation(q.x, q.z));
      toy.show(s.toy); toy.put(q.x, y + (low ? .06 + abs(sin(q.r * 3)) * .05 : 2.1 + sin(time * 2.2) * .25), q.z, q.a || 0, low ? 0 : sin(time * 1.7) * .15, low ? q.r * 14 : 0);
      if (low && to && (S.tin = (S.tin ?? 0) - dt) <= 0) { S.tin = .16; clink(.5) }
      if (w && d < (s.reach || 1.9) && S.t > .6) { toy.show(null); if (!low) hub.emit('chore', 'balloon'); next() }
      return
    }
    // Leaflets for whoever walks by, whether they want them or not.
    case 'hand': {
      S.n ??= 0; S.given ??= new Set(); S.pause = max(0, (S.pause || 0) - dt);
      S.note = s.text + ' (' + S.n + '/' + s.count + ')';
      if (S.n >= s.count) return next();
      if (!w || S.pause) return;
      const on = npcs.filter(n => n.live && n.st === 0 && !S.given.has(n)), n = on.find(n => hypot(n.x - w.x, n.z - w.z) < 2.8);
      S.dry = on.some(n => hypot(n.x - w.x, n.z - w.z) < 30) ? 0 : (S.dry || 0) + dt;
      const give = l => { S.n++; S.pause = .7; if (l) { hush(); say([l]) } };
      if (n) S.prompt = ['Ofrecer un folleto', () => { S.given.add(n); give(s.told[S.n % s.told.length]) }];
      else if (S.dry > 8) S.prompt = ['Dejar uno en un parabrisas', () => { S.pause = 1.6; give() }];
      return
    }
    // Down and quiet until somebody has gone by.
    case 'still': {
      const calm = w?.crouch && !(w.speed > .25);
      if (S.t > 5) deed.seen = max(0, deed.seen + (calm ? -.2 : w?.crouch ? .4 : .55) * dt);
      S.note = calm ? null : w?.crouch ? 'Quieto' : 'Agáchate y no te muevas';
      if (deed.seen >= 1) return fail('seen');
      if ((S.left -= dt) <= 0) next(); return
    }
    // The passenger gets out, does something and comes back.
    case 'errand': {
      const n = actors.find(n => n.who === s.who); if (!n) return stage();
      if (!S.leg) { if (w || abs(hub.speed) > .6) return S.note = 'Para el coche'; S.leg = 1; n.trip = {pts: s.path, v: 1.5, i: 0, stop: 0, t: .5, busy: true}; S.left = s.seconds }
      else if (S.leg === 1 && n.trip.i >= s.path.length && (S.left -= dt) <= 0) { S.leg = 2; say(s.back) }
      else if (S.leg === 2) {
        const c = {x: hub.x + cos(hub.angle) * 1.6, z: hub.z + sin(hub.angle) * 1.6}, dx = c.x - n.x, dz = c.z - n.z, d = hypot(dx, dz); n.trip = null;
        if (d > .8) { n.trip = {pts: [[c.x, c.z]], v: S.hurry ? 3.4 : 1.7, i: 0, stop: 0, t: 0} }
        if (d < 1.4 && !w) { S.outside = null; stage(); next() }
      }
      return
    }
    // Into the car, all of them.
    case 'board': {
      const last = s.who.map(who => actors.find(n => n.who === who)).filter(Boolean);
      if (w || s.car && !aboard()) return;
      const near = last.every(n => hypot(n.x - hub.x, n.z - hub.z) < 26);
      if (!near) return S.note = 'Acércales el coche';
      if (abs(hub.speed) > 1.2) return S.note = 'Para, que suban';
      let in_ = true; last.forEach((n, i) => { const k = i ? 1.7 : -1.7, c = [hub.x + cos(hub.angle) * k, hub.z + sin(hub.angle) * k], d = hypot(c[0] - n.x, c[1] - n.z); rise(n); if (d > 1.7) { in_ = false; n.trip = {pts: [c], v: 4.4, i: 0, stop: 0, t: 0} } });
      if (in_ || S.t > 25) next(); return
    }
    // Between buoys, in a boat.
    case 'gates': {
      const boat = hub.craft?.kind.boat, g = s.spots[S.gate];
      if (!boat) { const c = (hub.fleet || []).filter(c => c.kind.boat && !c.kind.sail).sort((a, b) => hypot(a.x - s.boat[0], a.z - s.boat[1]) - hypot(b.x - s.boat[0], b.z - s.boat[1]))[0]; S.boat = c; S.note = s.board; return }
      S.boat = null; S.note = s.text + ' (' + S.gate + '/' + s.spots.length + ')';
      if (hypot(hub.x - g.x, hub.z - g.z) < (g.r || 14)) { S.gate++; say(g.say); beep(); if (S.gate >= s.spots.length) next(); else aim(true) }
      return
    }
    // The gun goes away.
    case 'unarm': {
      if (!hub.weapon) return next();
      S.prompt = [s.verb || 'Guardar el arma', () => { hub.selectWeapon(0); next() }]
    }
  }
}
// What is dragged: too fast and it catches, too slow and it is silent.
function drag(dt) {
  const v = hub.walker?.speed || 0;
  if (S.snag) { S.note = 'Se han enganchado: párate a soltarlas'; if (v < .3 && (S.snag -= dt) <= 0) S.snag = 0; return true }
  S.rush = max(0, (S.rush || 0) + (v > 3 ? .55 : -.8) * dt); S.mute = v < .4 ? (S.mute || 0) + dt : 0;
  if (S.rush > 1) { S.rush = 0; S.snag = .9; crash(.3); if (!deed.tags.enganche) { deed.tags.enganche = 1; say(mission.cans.snag) } }
  S.note = S.rush > .4 ? 'Más despacio, que se enganchan' : S.mute > 4 ? 'Si te paras, dejan de sonar' : null;
  return false
}
hub.on('horn', () => { if (mission && S?.leg && !S.hurry) { const s = cur(); S.hurry = 1; S.left = min(S.left, .6); say(s.horn) } });
hub.on('holed', e => {
  if (!mission || ending || !(e.own ? aboard() : e.car && e.car === car?.body) || time < (S.hole || 0)) return;
  S.hole = time + .3; deed.holes++;
  deed.tags.agujero = 1;
  if (!mission.cargo) return;
  if (aboard()) deed.shake += .1;
  else if (cur().frail) { S.leak = (S.leak || 0) + 1; if (S.leak >= 3) fail('holes'); else say([some(cur().frail)]) }
});

function play(dt) {
  const s = cur();
  S.t += dt; S.prompt = S.note = null; crumb();
  if (S.t > (s.galeAt ?? 1e9)) gale = 1;
  hub.gale = (hub.gale || 0) + (max(gale, mission.gale || 0) - (hub.gale || 0)) * min(1, dt * .5);
  hunt?.step(dt);
  const won = battle?.step(dt) === 'won';
  if (S.talks?.length && S.t > S.talks[0][0] && !lines.length && !spoken) say(S.talks.shift()[1]);
  lookout(s);
  // A noise to draw them away.
  if (s.lure && battle && !S.lured && hub.walker && hypot(hub.walker.x - s.lure.x, hub.walker.z - s.lure.z) < s.lure.r) S.prompt = [s.lure.verb, () => { S.lured = true; say(s.lure.say); battle.lure(s.lure.x, s.lure.z); S.alarm = 8 }];
  if (S.alarm > 0) { const was = S.alarm; S.alarm -= dt; if ((was * 2 | 0) !== (S.alarm * 2 | 0)) beep() }
  // A car that will not go far.
  if (s.lame && !hub.walker && !hub.craft && !aboard()) { hub.speed *= 1 - min(1, dt * 1.6); S.note = s.lame }
  const chased = s.clear && !!hunt?.near(70);
  const lost = follow();
  if (lost && mission.fail.includes('vehicleDestroyed')) return fail(lost);
  if (car && car.hp <= 0) return fail('wreck');
  if (S.limit !== null && (S.limit -= dt) <= 0) {
    if (!s.soft) return fail('time');
    if (!S.late) { S.late = true; deed.tags.tarde = 1; say(s.late) }
    S.limit = 0
  }
  if (mission.cargo && strain(dt)) return fail('cargo');
  if (mission.props) keepProps();
  const stars = hub.police.stars;
  switch (s.type) {
    case 'talk': if (!lines.length && !spoken) next(); break;
    case 'goto': {
      const stuck = s.drag && hub.walker && drag(dt);
      if (chased && there(s)) S.note = 'No puedes parar con ellos detrás: piérdelos';
      else if (!stuck && there(s)) next(); break
    }
    case 'fight':
      if (won) next(); else if (s.escape && there({on: 'any', ...s.escape})) next(s.escape);
      else if (s.seconds !== undefined) S.left = battle.left;
      break;
    case 'jobs': {
      const i = J.todo.find(i => there({on: 'foot', r: 6, ...J.list[i]}));
      if (i !== undefined) { J.j = i; J.i = 0; enter() }
      break
    }
    case 'carry': case 'catch': case 'hand': case 'still': case 'errand': case 'board': case 'gates': case 'unarm': chore(s, dt); break;
    case 'ride': S.left ??= s.seconds; if (!hub.walker && abs(hub.speed) > 3 && (S.left -= dt) <= 0) next(); break;
    case 'enter': if (!hub.walker && S.t > .3) next(); break;
    case 'steal': {
      const p = hub.walker || hub;
      if (!car && hypot(p.x - s.vehicle.x, p.z - s.vehicle.z) < s.spawnAt) { place(s.vehicle); aim(true) }
      // The scene before left them in it: at the wheel already.
      if (s.inside && car?.body && !hub.walker?.task) wheel();
      if (aboard()) next(battle?.alarmed ? {tag: 'ruido'} : undefined);
      break
    }
    case 'drive':
      if (s.block) control(s, dt);
      if (s.drop && car && hub.walker && hypot(hub.walker.x - car.x, hub.walker.z - car.z) > 55) { say(s.drop.say); return next(s.drop) }
      if (aboard() && there(s)) { if (chased) S.note = 'No puedes parar con ellos detrás: piérdelos'; else next() } break;
    case 'exit': if (hub.walker && !hub.walker.task && (s.x === undefined || there(s))) next(); break;
    case 'dive': if (S.dived) next(); break;
    case 'wait': if (there(s) && (S.left -= dt) <= 0) next(); break;
    case 'hold': {
      const p = hub.walker || hub;
      S.far = hypot(p.x - s.away.x, p.z - s.away.z) > s.away.r;
      if (!stars) hub.police.setStars(s.relight);
      else if (S.far && (S.left -= dt) <= 0) next();
      break
    }
    case 'lose': if (!stars && S.t > .5) next(); break;
    case 'branch': {
      const w = hub.walker;
      S.stay = w && !(w.speed > .4) && !lines.length && !spoken ? S.stay + dt : 0;
      for (const o of s.options) if (o.stay ? S.stay > o.stay : !(s.clear && hunt?.near(60)) && there({...o, type: 'goto'})) {
        // What was chosen: a scene, or lines acted out around the player.
        const own = scenes[mission.id], orders = own?.live?.[o.id];
        if (orders) live.push([orders, o.say]);
        if (!film(own?.option?.[o.id], {lines: o.say})) say(o.say);
        return next(o)
      }
      break
    }
    case 'choice':
      if (s.phone && !S.rung) { S.rung = 1; ring() }
      if (S.t > (s.phone ? 2.4 : .2) && !lines.length && !spoken && !hub.mode) ask(s.small || '', s.title, s.about || '', s.options.map(o => [o.text, () => { if (s.first && !S.tried) { S.tried = 1; clink(.8); return say(s.first) } say(o.say); next(o) }, o.note]));
      break;
    case 'visit': {
      const i = S.todo.find(i => there({on: s.on, r: s.r || 7, ...s.spots[i]}));
      if (i === undefined) { S.left = null; break }
      const q = s.spots[i], verb = q.verb || s.verb;
      // Something to do there, and not only be there.
      if (!verb && q.start && S.met !== i) { S.met = i; say(q.start) }
      if (verb && S.work !== i) { S.left = null; if (!hub.walker?.task) S.prompt = [verb, () => { S.work = i; S.left = null; say(q.start) }]; break }
      if (verb) { hub.keys = {}; S.note = q.doing || s.doing || verb; if ((S.beat = (S.beat || 0) - dt) <= 0) { S.beat = .55; clink(.25) } }
      S.left = (S.left ?? q.seconds ?? s.seconds ?? 3) - dt;
      if (S.left > 0 || verb && (lines.length || spoken)) break;
      const end = () => { S.work = S.left = null; S.todo.splice(S.todo.indexOf(i), 1); say(q.say); if (q.cash) hub.action.cash += q.cash; if (!S.todo.length) next(); else aim(true) };
      if (q.ask) ask(q.ask.small || '', q.ask.title, q.ask.about || '', q.ask.options.map(o => [o.text, () => { say(o.say); if (o.cash) hub.action.cash += o.cash; if (o.tag) deed.tags[o.tag] = 1; end() }]));
      else end()
      break
    }
    case 'cut': if (!S.cut && !lines.length && !spoken) { S.cut = true; blackout(s.title || '', s.below || '', () => {
      if (s.hour !== undefined) hub.setHour(s.hour, true);
      if (s.x !== undefined) stand(s)
    }, () => next()) } break;
    case 'watch': watch(s, dt); break;
    case 'tail': tail(s, dt); break;
    case 'sneak': {
      const p = hub.walker || hub, rate = hub.walker ? eyes.look(p) : 1.5 * (S.t > 4 && hypot(p.x - s.x, p.z - s.z) < 260);
      if (flock.step(dt, p, !p.crouch && (p.speed ?? 9) > 3)) { deed.seen += .34; if (!S.scared) { S.scared = true; say(s.scare) } }
      deed.seen = max(0, deed.seen + (rate || -.12) * dt);
      if (deed.seen >= 1) { if (!s.soft) return fail(s.why || 'seen'); if (!S.caught) { S.caught = true; deed.tags[s.soft] = 1; say(s.seen) } deed.seen = .99 }
      if (there({on: 'foot', ...s})) next();
      break
    }
    default: extra[s.type]?.play(s, S, dt, api)
  }
}
hub.on('swim', e => {
  const s = mission?.steps[step];
  if (s?.type === 'dive' && S.t > .3 && e.state === 'dive' && hypot(e.x - s.x, e.z - s.z) < s.r) S.dived = true
});

// ---- where to: lights, chart and route ----
let dots = 0, goals = [], way = [], wayFor = '', wayT = 0, wayX = 0, wayZ = 0, drawn = '';
function aims() {
  if (!mission && hub.waypoint) return [{...hub.waypoint, r: 5, mark: true}];
  if (!mission) return open().length && !hub.police.stars ? [{...missionStart(), start: true}] : [];
  const s = cur();
  if (extra[s.type]) return extra[s.type].aims?.(s, S, api) || [];
  if (s.type === 'jobs') return J.todo.map(i => ({r: 6, ...J.list[i]}));
  if (s.type === 'catch') return S.toy ? [{x: S.toy.x, z: S.toy.z, r: 2, over: s.toy === 'can' ? .8 : 3.6}] : [{x: s.path[0][0], z: s.path[0][1], r: 2, over: 3}];
  if (s.type === 'gates') return S.boat ? [{x: S.boat.x, z: S.boat.z, r: 4, over: 2.6}] : [{r: 14, y: 0, ...s.spots[min(S.gate, s.spots.length - 1)]}];
  if (s.type === 'fight') return s.escape ? [{r: 6, ...s.escape}] : s.x !== undefined && hypot((hub.walker || hub).x - s.x, (hub.walker || hub).z - s.z) > (s.r || 40) ? [{x: s.x, z: s.z, r: 5}] : [];
  if (s.type === 'board' && !(s.car && !aboard())) { const n = actors.find(n => n.who === s.who[0]); return n ? [{x: n.x, z: n.z, r: 3, over: 1.95}] : [] }
  if (['hand', 'still', 'errand', 'unarm'].includes(s.type)) return [];
  if (car && !aboard() && mission.fail.includes('vehicleDestroyed') && ['steal', 'drive', 'hold', 'lose', 'board'].includes(s.type)) return [{x: car.x, z: car.z, r: 3, over: 2.7}];
  if (s.type === 'steal') return [{x: s.vehicle.x, z: s.vehicle.z, r: 6}];
  if (s.type === 'branch') return s.options.filter(o => o.x !== undefined);
  if (s.type === 'visit') return S.todo.map(i => ({r: s.r || 7, ...s.spots[i]}));
  if (s.type === 'tail') return S.lead ? [{x: S.lead.x, z: S.lead.z, r: 3, over: 2.9}] : [{...s.vehicle, r: 6}];
  if (s.type === 'watch' || s.type === 'cut' || s.type === 'choice') return [];
  if (s.type === 'hold' || s.type === 'lose' || s.x === undefined) return [];
  // In a car at a place to be reached on foot, or on foot where a car is
  // needed, the light still marks the place.
  // Over the head of whoever is waited for.
  const who = actors.find(n => hypot(n.x - s.x, n.z - s.z) < 9);
  if (who && s.type !== 'goto') return [{x: who.x, z: who.z, r: 3, over: 1.95}];
  return [{...s, y: s.minY}]
}
const missionStart = () => open()[0].start;
// The street route to the goal, redone when the player strays from it.
function aim(now) {
  seek(now);
  // The small map is redrawn only if the goals or the line changed.
  let look = way.length + ',' + (way[0]?.x ?? '');
  for (const g of goals) look += ';' + g.x + ',' + g.z;
  if (now || look !== drawn) { drawn = look; hub.miniX = undefined }
}
function seek(now) {
  goals = aims();
  const p = hub.walker || hub;
  let g = goals.length === 1 ? goals[0] : null;
  if (g?.mark) {
    if (hypot(g.x - p.x, g.z - p.z) < 22) { hub.waypoint = null; goals = aims(); g = null; hub.teleportNotice?.('Has llegado') }
    // Across the Strait the streets lead to the ferry.
    else if (!hub.craft && p.z > 10200 !== g.z > 10200 && hub.ferryPorts) g = {...hub.ferryPorts[p.z > 10200 ? 1 : 0], r: 5}
  }
  if (!g || g.minY !== undefined || hypot(g.x - p.x, g.z - p.z) < 60) { way = []; wayFor = ''; return }
  const id = g.x + ',' + g.z;
  if (!now && id === wayFor) {
    let best = Infinity, at = 0;
    for (let i = 0; i < way.length; i++) {
      const a = way[max(0, i - 1)], b = way[i], ux = b.x - a.x, uz = b.z - a.z, l = ux * ux + uz * uz;
      const t = l ? max(0, min(1, ((p.x - a.x) * ux + (p.z - a.z) * uz) / l)) : 0, d = hypot(a.x + ux * t - p.x, a.z + uz * t - p.z);
      if (d < best) { best = d; at = i }
    }
    if (best < 45) { if (at > 1) way.splice(0, at - 1); return }
  }
  // Standing off the streets, the answer would be the same again.
  if (!now && id === wayFor && hypot(p.x - wayX, p.z - wayZ) < 12) return;
  wayFor = id; wayX = p.x; wayZ = p.z;
  way = route(p, g, 60000, true) || [];
  // From a car park cut off from the street map, start at a street near by.
  for (let i = 0; !way.length && i < 16; i++) {
    const r = i < 8 ? 45 : 100, q = {x: p.x + cos(i * PI / 4) * r, z: p.z + sin(i * PI / 4) * r};
    way = route(q, g, 60000, true) || [];
    if (way.length) way.unshift({x: p.x, z: p.z})
  }
  if (!way.length) wayT = 5;
}
// Drawn by gps() in play/game.js, in metres.
function chart(c, scale, big, px, pz) {
  if (way.length > 1) {
    c.lineJoin = c.lineCap = 'round';
    for (const [w, col] of [[big ? 7 : 13, '#0c2a31'], [big ? 4 : 8, '#ffb52e']]) {
      c.strokeStyle = col; c.lineWidth = w / scale;
      c.beginPath();
      way.forEach((q, i) => i ? c.lineTo(q.x, q.z) : c.moveTo(q.x, q.z));
      c.stroke()
    }
  }
  // Whoever is after the player, once they have shown themselves.
  c.fillStyle = '#e2442f'; c.strokeStyle = '#0c2a31'; c.lineWidth = 3 / scale;
  for (const n of battle?.men || []) if (n.state !== 'idle' || n.out) { c.beginPath(); c.arc(n.x, n.z, (big ? 6 : 8) / scale, 0, 7); c.fill(); c.stroke() }
  for (const o of hunt?.cars || []) { const r = (big ? 7 : 9) / scale; c.fillRect(o.x - r, o.z - r, r * 2, r * 2); c.strokeRect(o.x - r, o.z - r, r * 2, r * 2) }
  for (const g of goals) {
    let {x, z} = g;
    const d = hypot(x - px, z - pz), edge = 176 / scale;
    if (!big && d > edge) { x = px + (x - px) * edge / d; z = pz + (z - pz) * edge / d }
    const r = (big ? 13 : 17) / scale;
    c.beginPath();
    c.moveTo(x, z - r); c.lineTo(x + r, z); c.lineTo(x, z + r); c.lineTo(x - r, z); c.closePath();
    c.fillStyle = g.mark ? '#cf5a33' : '#ffb52e'; c.fill();
    c.lineWidth = 4 / scale; c.strokeStyle = '#0c2a31'; c.stroke()
  }
}

// ---- the workshop ----
let ringing = 0;
function offer(dt) {
  const list = open(), p = hub.walker || hub;
  if (!list.length || handover || veil) return;
  // Somebody closed the game in the middle of a mission.
  if (!offered && !hub.mode && !lines.length && !spoken && !hub.walker?.task) {
    offered = true; const h = halfway();
    if (h) { hello = true; return ask('A medias', h.m.title, h.from.step ? '' : 'Esta misión ha cambiado desde la última vez: empieza desde el principio.', [[h.from.step ? 'Seguir donde lo dejaste' : 'Empezarla', () => again(h.m, h.from)], ['Dejarlo para otro momento', () => { delete saved.k; hub.saveRun?.() }, 'Podrás empezarla de nuevo en ' + (h.m.start.place || 'el mismo sitio')]]) }
  }
  if (!hello && !lines.length && !spoken && !outro) {
    // The first call of a fresh run. Browsers keep silent until the first key
    // or click, so it waits for that, though not for long.
    if (!sfxContext() && getOption('sound') !== 'off' && (ringing += dt) < 9) return;
    hello = true;
    if (list[0].hail && !saved.d.length) say(list[0].hail)
  }
  // The call for the next one, a while after the last.
  if (calling > 0 && !lines.length && !spoken && !outro && !hub.police.stars && (calling -= dt) <= 0) { ring(); say(list[0].hail) }
  const at = missionStart(), d = hypot(p.x - at.x, p.z - at.z);
  if (d > at.r + 14) armed = true;
  if (!armed || d > at.r || hub.police.stars || !hub.walker && abs(hub.speed) > 3 || hub.walker?.task || lines.length && saved.d.length || outro) return;
  if (list.length === 1) return begin(list[0]);
  armed = false;
  ask(at.place, '¿Qué toca?', '', [...list.map(m => [m.title, () => begin(m), m.giver === 'Nerea' ? 'Asunto propio' : 'Encargo de ' + m.giver]), ['Nada por ahora', null]])
}

// ---- every frame ----
let slow = 0;
const clockText = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function tick(dt) {
  if (document.body.hasAttribute('data-loading')) return false;
  time += dt;
  glow.uniforms.time.value = time % 100;
  if (stampT > 0 && (stampT -= dt) <= 0) stamp.hidden = true;
  if (ending) {
    ending.t -= dt;
    if (ending.t <= 0) { const go = ending.go; ending = null; go() }
  } else if (veil) draw(dt);
  else if (mission) play(dt);
  else { offer(dt); if (gear.list?.length && hypot(gear.list[0][1] - (hub.walker || hub).x, gear.list[0][2] - (hub.walker || hub).z) > 90) gear.clear() }
  speak(dt);
  if (outro && !lines.length && !spoken) { const show = outro; outro = null; show(); actors.length = 0 }
  if (handover && !outro && !lines.length && !spoken && stampT <= 0 && !veil) change();
  act(dt);
  cans.step(dt);
  wayT -= dt;
  if (wayT <= 0) { wayT = .5; aim(false) }
  // The dots of the small map move even if the player does not.
  if ((battle?.alarmed || hunt?.cars.length) && time > dots) { dots = time + .25; hub.miniX = undefined }
  shine(goals);
  // Objective, ten times a second.
  slow -= dt;
  if (slow <= 0) {
    slow = .1;
    const s = cur();
    job.classList.toggle('on', !!s && !ending);
    if (s) {
      put(jobName, mission.title);
      let text = s.text || '';
      if (s.type === 'hold' && !S.far) text = s.farther || 'Aléjate más';
      if (car && !aboard() && ['drive', 'hold', 'lose'].includes(s.type) && mission.fail.includes('vehicleDestroyed')) text = s.back || (s.drop ? 'Vuelve al volante, o aléjate para abandonar la carga' : 'Vuelve al volante');
      else if (S.note) text = S.note;
      if (s.type === 'jobs') text += ' (' + (s.jobs.length - J.todo.length) + '/' + s.jobs.length + ')';
      if (battle && !battle.over && battle.alarmed && s.type !== 'hand') { const k = battle.men.length; if (k) text += ' · Quedan ' + k }
      if (s.type === 'visit') text += ' (' + (s.spots.length - S.todo.length) + '/' + s.spots.length + ')';
      if (s.type === 'branch') text += ': ' + s.options.map(o => o.text.charAt(0).toLowerCase() + o.text.slice(1)).join(', o ');
      put(jobText, text);
      const t = S.limit ?? S.clock ?? (s.type === 'hold' || s.type === 'wait' || s.type === 'fight' && s.timer && (s.timer === true || deed.tags[s.timer]) ? S.left : null);
      jobTime.hidden = t === null || s.type === 'wait' && !there(s);
      if (t !== null) { put(jobTime, clockText(max(0, Math.ceil(t)))); jobTime.classList.toggle('short', S.limit !== null && t < 30) }
      const sly = s.type === 'sneak' || s.type === 'tail' || s.type === 'still' || s.type === 'carry', ward = hub.gunmen.wards[0];
      jobBar.hidden = !(sly || ward || car && aboard() && mission.fail.includes('vehicleDestroyed'));
      jobBar.classList.toggle('risk', sly || ward?.hits > 1);
      jobBar.style.setProperty('--k', sly ? min(1, s.type === 'carry' ? S.tip || 0 : deed.seen) : ward ? 1 - ward.hits / 3 : max(0, mission.cargo ? 1 - deed.shake : (car?.hp ?? 100) / 100))
    }
  }
  const p = hub.walker || hub;
  return !!(mission || ending || spoken || lines.length || stampT > 0 || goals.some(g => hypot(g.x - p.x, g.z - p.z) < 250))
}

// ---- pause menu ----
const note = document.createElement('div'), quit = document.createElement('button');
note.id = 'story'; quit.textContent = 'Abandonar la misión';
$('menu').querySelector('h1').after(note);
$('showControls').after(quit);
quit.onclick = () => { hub.closeMenu(); fail('quit') };
new MutationObserver(() => {
  if ($('overlay').hidden) return;
  quit.hidden = !mission;
  note.textContent = '';
  const add = (b, t) => { const x = document.createElement('b'); x.textContent = b; note.append(x, t) };
  if (mission) add(mission.title, ' · ' + (cur().text || ''));
  else if (open().length) add('Historia', ' · Te esperan en: ' + missionStart().place);
  else add('Historia', !missions.length ? ' · Pronto' : missions.at(-1).id === 'H25' ? ' · Fin' : ' · Fin del acto ' + ['', 'I', 'II', 'III', 'IV'][missions.at(-1).act] + '. Continuará');
  const marks = Object.keys(WORDS).filter(k => saved[k[0]]).map(k => WORDS[k] + ' ' + saved[k[0]]);
  if (marks.length) note.append(document.createElement('br'), marks.join(' · '))
}).observe($('overlay'), {attributes: true, attributeFilter: ['hidden']});

// How the police chase ended (play/police.js calls onEnd; action.js too).
hub.on('chase', result => { if (mission && result !== 'escape') fail(result) });

// A scene by itself, to look at it: tools/film.py. part: open, close, or the id of
// a step or an option.
function show(id, name = 'open', end = 0) {
  const [part, ...next] = name.split('.');
  const m = byId[id], sc = scenes[id] || {}, own = [...m.steps, ...m.steps.flatMap(s => s.options || [])].find(s => s.id === part), e = m.ends?.[end];
  let what = part === 'open' ? sc.open : part === 'close' ? typeof sc.close === 'function' ? sc.close(e?.sets?.[0], {}) : sc.close : sc.at?.[part] || sc.option?.[part];
  for (const _ of next) what = what?.then;
  if (sc.at?.[part]?.hour === undefined) hub.setHour(own?.hour ?? m.hour, true);
  return !!what && playScene(what, {lines: part === 'open' ? m.intro : part === 'close' ? e?.outro || m.outro : own.say || [], title: part === 'open' ? m.title : ''})
}
// `open.then`: the scene that goes on from `open`.
const partsOf = id => { const sc = scenes[id] || {}, find = p => p === 'open' ? sc.open : p === 'close' ? sc.close : sc.at?.[p] || sc.option?.[p]; return [sc.open && 'open', ...Object.keys(sc.at || {}), ...Object.keys(sc.option || {}), sc.close && 'close'].filter(Boolean).flatMap(p => { const out = [p]; for (let q = find(p)?.then; q; q = q.then) out.push(out.at(-1) + '.then'); return out }) };
hub.story = {show, parts: partsOf, ask, tick, chart, hit, get actors() { return hub.cinema.on ? hub.cinema.actors : actors }, begin: (id, from) => begin(byId[id], from), again: (id, from) => again(byId[id], from || {step: 0, ...byId[id].start}), halfway, fail, saved, open, say,
  get active() { return !!(mission || ending || hub.cinema.on) }, get mission() { return mission }, get step() { return step }, get prompt() { return S?.prompt }, get deed() { return deed }, get veil() { return veil }, get car() { return car }, get state() { return S }, get battle() { return battle }, get hunt() { return hunt }, get job() { return J }, get cur() { return cur() }, next,
  // Only the men of a mission shoot: the law has not noticed, or is on its way.
  get armed() { return !!battle && !battle.over || !!hunt && !hunt.gone }, get quiet() { return !!battle && !battle.over || !!hunt && !hunt.gone },
  badge() { if (mission) fail('badge') },
  dim() { for (const l of lights) l.g.visible = false; for (const m of eyes.fans) m.visible = false },
  reroute() { wayFor = ''; aim(true) },
  get talking() { return !!(spoken || lines.length) }, get goals() { return goals }, get way() { return way }, get panel() { return panelOpen }, get check() { return check }};
