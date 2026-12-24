import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, overWater } from '../core/roam.js';
import { streetKinds } from '../vehicle/kinds.js';
import { loosen, trafficCars } from '../scene/traffic.js';
import { scene as world } from '../scene/world.js';
import { npcs } from '../scene/pedestrians.js';
import { archetypes, createHero, cycleLength, dutyOf, legIK, BONE, HIP, ANKLE, WAIST, NECK, SHOULDER, ELBOW, SHX } from '../scene/people.js';
import { utter, prepare, silence } from './voices.js';
import { person, painted, sendOff, COLOURS } from './staging.js';

// Plays the scenes of src/story/scenes.js in the world of the game: shots,
// people who walk and talk, cars, subtitles and fades. While one runs a double
// stands in for the player, so the real one is not touched: the streets load
// around the double, and the player is put back as they were.
const {hypot, sin, cos, tan, atan2, PI, min, max, abs, exp} = Math;
const wrap = a => atan2(sin(a), cos(a)), clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = t => t * t * (3 - 2 * t);
const HOLD = .85;                 // seconds the skip key is held
let film = null, spaceDown = false, held = 0, hintT = 0;

// ---- on screen ----
const css = document.createElement('style');
css.textContent = `
body.film > :not(#game,#overlay,#cine,#intro,#curtain,#sheet,script,style){visibility:hidden!important}
#cine{position:fixed;inset:0;z-index:9;pointer-events:none;overflow:hidden}
#cine>i{position:absolute;left:0;right:0;height:10.5vh;background:#05090a;transition:transform .5s}
#cine>i.t{top:0;transform:translateY(-100%)}#cine>i.b{bottom:0;transform:translateY(100%)}
#cine.on>i{transform:none}
#cine .veil{position:absolute;inset:0;background:#05090a;opacity:0}
#cine.out .veil{transition:opacity .45s}
#cine p{position:absolute;left:50%;bottom:13.5vh;transform:translateX(-50%);margin:0;width:max-content;max-width:min(800px,56vw);text-align:center;font:650 25px/1.28 Texto;color:#fff;text-shadow:0 1px 2px #06191e,0 0 6px #06191e,0 0 16px #06191e}
#cine p b{font-weight:800}
#cine .card{position:absolute;left:6vw;bottom:17vh;color:var(--cal);text-shadow:var(--edge2);opacity:0}
#cine .card small{display:block;font:650 22px Texto;color:var(--mint);margin:0 0 4px}
#cine .card h1{font:850 clamp(56px,7.4vw,120px)/.88 Rotulo;margin:0;text-transform:none;text-align:left}
#cine .skip{position:absolute;right:3vw;bottom:3.4vh;font:650 17px Texto;color:var(--cal);opacity:0;transition:opacity .25s}
#cine .skip u{display:block;height:3px;margin-top:5px;background:var(--mint);transform:scaleX(0);transform-origin:left;text-decoration:none}
#cine .skip.on{opacity:.85}
body:has(#overlay:not([hidden])) #cine :is(p,.card,.skip){visibility:hidden}`;
document.head.append(css);
const cine = document.createElement('div');
cine.id = 'cine'; cine.setAttribute('aria-live', 'polite');
cine.innerHTML = '<div class="veil"></div><i class="t"></i><i class="b"></i><div class="card"><small></small><h1></h1></div><p hidden><b></b><span></span></p><div class="skip">Mantén Espacio para saltar<u></u></div>';
document.body.append(cine);
const veil = cine.querySelector('.veil'), card = cine.querySelector('.card'), sub = cine.querySelector('p'), skip = cine.querySelector('.skip');

// ---- keys ----
// Only Escape (pause) and the sound reach the game. The help to skip shows
// for a moment after any other key.
const running = () => film && !hub.mode;
function key(e) {
  const k = e.key.toLowerCase();
  if (e.type === 'keyup') { if (k === ' ') { if (spaceDown) e.stopImmediatePropagation(); spaceDown = false } return }
  // The key that ended a scene does nothing else until it is let go.
  if (!running()) { if (k === ' ' && spaceDown && e.repeat) { e.preventDefault(); e.stopImmediatePropagation() } return }
  if (k === 'escape' || k === 'v' || k === 'f1' || k === 'f5' || k === 'f11' || k === 'f12' || e.ctrlKey || e.altKey || e.metaKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!e.repeat) hintT = 2.6;
  if (k === ' ') spaceDown = true
}
addEventListener('keydown', key, true);
addEventListener('keyup', key, true);
addEventListener('blur', () => { spaceDown = false });
for (const t of ['mousedown', 'wheel', 'click', 'mousemove', 'contextmenu', 'pointerdown']) addEventListener(t, e => {
  if (!running() || e.target?.closest?.('#overlay,#sheet')) return;
  if (t === 'mousedown') hintT = 2.6;
  if (t !== 'pointerdown' && t !== 'mousemove') e.preventDefault();
  e.stopImmediatePropagation()
}, {capture: true, passive: false});

// ---- people ----
// Arms are [forward, outward, elbow, swing, twist] as in scene/people.js, right
// first; only the heroes have the twist. Then the lean, the nod and how far down.
const REST = [.04, .1, .22, .9];
export const POSES = {
  rest: [REST, REST], phone: [[.6, .38, 2.66, 0, .25], REST], crossed: [[.5, .06, 1.55, 0, 1.05], [.62, .06, 1.6, 0, 1.05]],
  hips: [[-.28, .62, 1.25, 0], [-.28, .62, 1.25, 0]], pockets: [[-.12, .2, .55, .1], [-.12, .2, .55, .1]],
  point: [[1.35, .12, .12, 0], REST], hold: [[.55, -.1, 1.05, 0], [.55, -.1, 1.05, 0]], give: [[.95, .02, .5, 0], REST], carry: [[.03, .14, .1, .2], REST],
  rail: [[.78, .06, .55, 0], [.78, .06, .55, 0], -.2], reach: [[1.0, .05, .3, 0], [.5, .12, .5, 0], -.62, .1], stoop: [[.8, .1, .3, 0], [.8, .1, .3, 0], -.75, .1],
  up: [[.04, .1, .22, 0], REST, .08, .28], brow: [[1.5, .22, 2.05, 0], REST, .03, .1], cuffed: [[-.5, -.12, .55, 0], [-.5, -.12, .55, 0], -.12, -.18], down: [REST, REST, -.05, -.32],
  crouch: [[.72, .1, .75, 0], [.95, .05, .95, 0], -.42, .34, .34], kneel: [[1.15, .02, .35, 0], [.9, .05, .5, 0], -.55, .05, .3],
  behind: [[-.42, -.1, .7, 0], [-.42, -.1, .7, 0]], notes: [[.7, -.12, 1.35, 0], [.5, -.12, 1.5, 0], -.04, -.2], wave: [[2.5, .35, .5, 0], REST]
};
// The soft shadow under the feet.
function shade() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(.42, 20).rotateX(-PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 p;void main(){p=position.xz/.42;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(.02,.03,.05,.5*pow(max(0.,1.-length(p)),.8));}'}));
  m.position.y = .035; m.renderOrder = 2;
  return m
}
const ik = {hip: 0, knee: 0}, figures = {};
class Player {
  constructor(who, hero) {
    this.n = person(who); this.who = who; this.t = Math.random() * 9; this.walk = null; this.pose = 'rest'; this.talk = 0; this.face = this.eyes = null; this.nod = this.turn = this.lean = this.twist = this.drop_ = 0;
    this.R = [...REST, 0]; this.L = [...REST, 0];
    if (hero) {
      // Whoever the player can be is drawn with the player's own figure.
      if (!figures[hero]) {
        const {mesh, bones} = createHero(hero), fig = new THREE.Group(), phone = new THREE.Mesh(new THREE.BoxGeometry(.012, .145, .07), painted(0x15181b, .4));
        phone.position.set(-.035, -.36, -.02); bones[BONE.foreR].add(phone);
        fig.add(mesh, shade()); world.add(fig);
        figures[hero] = {fig, mesh, bones, phone}
      }
      Object.assign(this, figures[hero])
    }
  }
  // Puts them at a mark: {x, z, y, a, pose, face, eyes, walk, v}.
  mark(o) {
    const n = this.n;
    if (o.x !== undefined) { n.x = o.x; n.z = o.z; this.floor = o.y; this.walk = null }
    if (o.a !== undefined) { n.h = PI - o.a; this.face = null }
    this.order(o);
    if (o.pose) { const P = POSES[o.pose] || POSES.rest; for (let i = 0; i < 5; i++) { this.R[i] = P[0][i] || 0; this.L[i] = P[1][i] || 0 } this.lean = P[2] || 0; this.nod = P[3] || 0; this.drop_ = P[4] || 0 }
  }
  order(o) {
    if (o.pose) this.pose = o.pose;
    if ('face' in o) this.face = o.face;
    if ('eyes' in o) this.eyes = o.eyes;
    if (o.walk) { this.walk = o.walk.map(p => [...p]); this.v = o.v || 1.35 }
    if (o.hide !== undefined) this.hidden = o.hide
  }
  step(dt, at) {
    const n = this.n, k = min(1, dt * 7);
    this.t += dt;
    let v = 0;
    if (this.walk) {
      const [x, z] = this.walk[0], dx = x - n.x, dz = z - n.z, d = hypot(dx, dz);
      if (d < .12) { this.walk.shift(); if (!this.walk.length) this.walk = null }
      else {
        const go = min(this.v, max(.45, d * 1.6 + (this.walk.length > 1 ? 9 : 0))), e = wrap(atan2(dx, dz) - n.h);
        n.h += e * min(1, dt * 6); v = go * max(.15, cos(e));
        n.x += dx / d * min(d, v * dt); n.z += dz / d * min(d, v * dt)
      }
    } else if (this.face) {
      const p = at(this.face), e = p ? wrap(atan2(p[0] - n.x, p[2] - n.z) - n.h) : 0;
      if (abs(e) > .06) n.h += clamp(e, -dt * 2.6, dt * 2.6)
    }
    n.v += (v - n.v) * min(1, dt * 9);
    n.y = this.floor ?? hub.standHeight(n.x, n.z, elevation(n.x, n.z));
    n.phase = (n.phase + n.v * dt / (cycleLength(max(.5, n.v / n.tall)) * n.tall)) % 1;
    // Arms, spine and head.
    const P = POSES[this.pose] || POSES.rest, s = this.t, free = this.pose !== 'cuffed';
    let [R, L, lean = 0, nod = 0, drop = 0] = P, turn = 0, twist = .03 * sin(s * .7);
    lean += .014 * sin(s * 1.6);
    if (this.talk > 0) {
      nod += .05 * sin(s * 5.1) + .035 * sin(s * 8.3); twist += .05 * sin(s * 1.7); lean -= .02;
      const G = this.gesture ??= [0, 0, 0, 0], loose = a => a === REST || this.pose === 'hold';
      G[0] = .52 + .26 * sin(s * 2.7); G[1] = .1 + .12 * sin(s * 2.1); G[2] = 1.12 + .32 * sin(s * 3.3 + 1); G[3] = 0;
      if (free && sin(s * .9) > -.35) { if (loose(R) && this.pose !== 'phone') R = G; else if (loose(L)) L = G }
    } else nod += .03 * sin(s * .8);
    const e = this.eyes && at(this.eyes);
    if (e) {
      const d = hypot(e[0] - n.x, e[2] - n.z);
      turn = clamp(wrap(atan2(e[0] - n.x, e[2] - n.z) - n.h), -1.1, 1.1); nod += clamp(atan2(e[1] - n.y - 1.56 * n.tall, max(.3, d)), -.5, .5); twist += turn * .22
    } else turn = .12 * sin(s * .5);
    for (let i = 0; i < 5; i++) { this.R[i] += ((R[i] || 0) - this.R[i]) * k; this.L[i] += ((L[i] || 0) - this.L[i]) * k }
    this.nod += (nod - this.nod) * k; this.turn += (turn - this.turn) * min(1, dt * 5); this.lean += (lean - this.lean) * k; this.twist += (twist - this.twist) * k;
    this.drop_ += (drop - this.drop_) * min(1, dt * 5);
    n.head[0] = this.turn; n.head[1] = this.nod; n.head[2] = this.lean - (archetypes[n.kind].stoop || 0); n.head[3] = this.twist;
    for (let i = 0; i < 4; i++) { n.armR[i] = this.R[i]; n.armL[i] = this.L[i] }
    n.gait[0] = n.phase; n.gait[1] = n.v < .03 ? 0 : n.v / n.tall; n.gait[2] = this.drop_; n.gait[3] = n.look.face + (this.pose === 'phone' ? 16 : 0);
    if (this.fig) this.rig()
  }
  // The same pose on the bones of a hero.
  rig() {
    const n = this.n, B = this.bones, go = min(1, n.v / .6), v = n.v, w = 2 * PI, c = cos(w * n.phase) * go, C = cycleLength(max(.5, v)), D = dutyOf(v), amp = min(1, v / 3.2);
    this.fig.position.set(n.x, n.y, n.z); this.fig.rotation.y = n.h + PI; this.fig.visible = !this.hidden; this.phone.visible = this.pose === 'phone';
    const drop = -.005 - this.drop_ - go * (.03 + .014 * cos(2 * w * n.phase));
    B[BONE.pelvis].position.set(0, HIP + drop, 0); B[BONE.pelvis].rotation.set(0, c * .1, sin(w * n.phase) * go * .045);
    B[BONE.chest].rotation.set(this.lean, this.twist - c * mix(.13, .26, amp), 0);
    B[BONE.head].rotation.set(this.nod, this.turn - this.twist * .6 + c * .1, .02 * sin(this.t * .9), 'YXZ');
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1, t = i ? BONE.thighL : BONE.thighR, u = i ? BONE.upperL : BONE.upperR, A = i ? this.L : this.R;
      const q = (n.phase + (i ? .5 : 0)) % 1, span = C * D, s = q < D ? .5 - q / D : -.5 + soft((q - D) / (1 - D)), lift = q < D ? 0 : sin(PI * (q - D) / (1 - D)) * .1, sole = q < D ? 0 : -.5 * (1 - (q - D) / (1 - D));
      legIK(s * span * go + (go < 1 ? side * .03 * (1 - go) : 0), HIP + drop - ANKLE - lift * go, ik);
      B[t].rotation.set(ik.hip, -c * .07, side * .035); B[t + 1].rotation.x = ik.knee; B[t + 2].rotation.set(sole * go - ik.hip - ik.knee, 0, -side * .035);
      const sw = -side * c * mix(.34, .72, amp) * A[3];
      B[u].rotation.set(A[0] + sw, side * A[4], side * A[1]); B[u + 1].rotation.x = A[2] + max(0, sw) * .35
    }
    this.mesh.material.uniforms.blink.value = (this.t * .31) % 1 < .035 || (this.t * .17 + .4) % 1 < .02 ? 1 : 0
  }
  head() { const n = this.n; return [n.x, n.y + (1.56 - this.drop_) * n.tall, n.z] }
  // Where the right hand is, for what it carries.
  hand(out) {
    const n = this.n, A = this.R, q = new THREE.Quaternion(), e = new THREE.Euler(), arm = new THREE.Vector3(0, -(ELBOW - .8), 0);
    arm.applyQuaternion(q.setFromEuler(e.set(A[2], 0, 0))).add(new THREE.Vector3(0, ELBOW - SHOULDER, 0));
    arm.applyQuaternion(q.setFromEuler(e.set(A[0], A[4], A[1]))).add(new THREE.Vector3(SHX, SHOULDER - WAIST, 0));
    arm.applyQuaternion(q.setFromEuler(e.set(n.head[2], n.head[3], 0))); arm.y += WAIST - this.drop_; arm.multiplyScalar(n.tall);
    arm.applyQuaternion(q.setFromEuler(e.set(0, n.h + PI, 0)));
    return out.set(n.x + arm.x, n.y + arm.y, n.z + arm.z)
  }
  drop() { if (this.fig) this.fig.visible = false }
}

// ---- things ----
const parts = {
  // The green-strapped backpack of P06.
  bag: () => [[0, .2, 0, .31, .4, .18, 0x2b3a44], [0, .13, -.11, .25, .2, .07, 0x24313a], [0, .41, 0, .27, .05, .15, 0x1d272e], [-.1, .22, .1, .05, .36, .03, 0x3f7a52], [.1, .22, .1, .05, .36, .03, 0x3f7a52], [0, .47, .03, .09, .05, .02, 0x3f7a52]],
  cash: () => [[0, .03, 0, .15, .05, .08, 0x9db59a], [.02, .08, .01, .15, .05, .08, 0xa9bca2], [0, .055, 0, .03, .115, .085, 0xc96a2e]],
  note: () => [[0, .0, 0, .13, .008, .07, 0xa9bca2], [0, .01, .01, .13, .008, .07, 0x9db59a]],
  rope: () => [[0, .04, 0, .34, .08, .34, 0xc9b27e], [0, .11, 0, .27, .07, .27, 0xb99f69], [.2, .02, .1, .3, .04, .05, 0xc9b27e]],
  buoy: () => [[0, .2, 0, .42, .36, .42, 0xe2602a], [0, .6, 0, .05, .6, .05, 0x26292c]],
  watch: () => [[0, 0, 0, .05, .012, .04, 0xd8b04a]],
  can: () => [[0, .06, 0, .08, .12, .08, 0xb8bec4], [.12, .06, .05, .08, .12, .08, 0xc0392b], [-.1, .06, .08, .08, .12, .08, 0xd8a62a], [.02, .06, .16, .08, .12, .08, 0x2f7d6b]],
  jerry: () => [[0, .22, 0, .3, .42, .16, 0x2f5f9a], [0, .46, .0, .16, .05, .04, 0x24303a], [.42, .22, .05, .3, .42, .16, 0xb23a2c], [.42, .46, .05, .16, .05, .04, 0x24303a], [-.4, .22, .1, .3, .42, .16, 0x2f5f9a]]
};
function thing(o) {
  const g = new THREE.Group();
  for (const [x, y, z, w, h, d, c] of parts[o.kind]()) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), painted(c)); m.position.set(x, y, z); g.add(m) }
  g.rotation.y = -(o.a || 0);
  world.add(g);
  return g
}

// ---- what a camera can see ----
const ground = (x, z) => max(0, hub.standHeight(x, z, elevation(x, z)));
const floorOf = (x, z) => max(0, elevation(x, z));
const solid = (x, y, z) => y < floorOf(x, z) + .12 || insideBuilding(x, z, y);
// How much of the way from a to b is free, seen from b: 1 is all of it.
function free(a, b, cars) {
  const d = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.ceil(min(d, 80) / .3);
  for (let i = 1; i <= n; i++) {
    const t = i / n * min(1, 80 / d), x = b[0] + (a[0] - b[0]) * t, y = b[1] + (a[1] - b[1]) * t, z = b[2] + (a[2] - b[2]) * t;
    if (t * d > .5 && solid(x, y, z)) return max(0, t - .5 / d);
    if (y < floorOf(x, z) + 1.55) for (const c of cars) if (hypot(c.x - x, c.z - z) < 1.5) return max(0, t - .8 / d)
  }
  return 1
}

// ---- a scene ----
const point = v => typeof v === 'string' ? film.cast.get(v)?.head() || film.cars.get(v) && [film.cars.get(v).x, floorOf(film.cars.get(v).x, film.cars.get(v).z) + .9, film.cars.get(v).z] : v.length > 3 ? v : [v[0], v[1] + ground(v[0], v[2]), v[2]];
const at = v => typeof v === 'string' ? point(v) : v.length === 2 ? [v[0], ground(...v) + 1.5, v[1]] : point(v);

// The camera of a shot: from a place, round a person or over a shoulder.
function rigOf(s) {
  const on = film.cast.get(s.on);
  let look = s.look ? at(s.look) : on?.head(), cam;
  if (s.cam) cam = at(s.cam);
  else if (s.over) {
    const o = film.cast.get(s.over).head(), dx = look[0] - o[0], dz = look[2] - o[2], d = hypot(dx, dz) || 1, side = s.side || 1, back = s.back ?? .95;
    cam = [o[0] - dx / d * back - dz / d * .5 * side, o[1] + (s.up ?? .12), o[2] - dz / d * back + dx / d * .5 * side];
    look = [look[0] - dz / d * .16 * side, look[1] - .03, look[2] + dx / d * .16 * side]
  } else {
    const [deg, dist, up = 0] = s.from || [25, 1.7, 0], a = on.n.h + deg * PI / 180;
    cam = [look[0] + sin(a) * dist, look[1] + up, look[2] + cos(a) * dist];
    // The look room: the face goes to one third, towards where it is turned.
    const lead = s.lead ?? -Math.sign(deg || 1) * .14 * dist / 1.7;
    look = [look[0] + cos(a) * lead, look[1] - (s.low ?? .06), look[2] - sin(a) * lead]
  }
  return {cam, look}
}
function frameOf(s) {
  const cars = (hub.parkedNear?.() || []).concat([...film.cars.values()].filter(c => c !== film.cars.get(s.look) && c !== film.cars.get(s.follow)));
  const target = s.on || typeof s.look === 'string';
  let best = null, most = -1;
  for (const o of [s, ...(s.alt || []).map(a => ({...s, cam: undefined, from: undefined, over: undefined, move: undefined, ...a}))]) {
    const r = rigOf(o), clear = target ? free(r.cam, typeof o.look === 'string' || !o.look ? point(o.on || o.look) : r.look, cars) : solid(...r.cam) ? 0 : 1;
    r.s = o;
    if (clear > most) { most = clear; best = r }
    if (clear === 1) break
  }
  if (most < 1) {
    // Nothing is clean: come closer until it is, or rise out of what is in the way.
    if (target) best.cam = best.cam.map((v, i) => mix(best.look[i], v, max(.12, most)));
    else for (let i = 0; i < 60 && solid(...best.cam); i++) best.cam[1] += 1
  }
  film.clear = most;
  return best
}

function cut(i) {
  const s = film.shots[i];
  film.i = i; film.shot = s; film.t = 0; film.line = null; film.queue = [...s.say || []]; film.off = false;
  for (const [who, o] of Object.entries(s.set || {})) film.cast.get(who)?.mark(o);
  for (const [who, o] of Object.entries(s.do || {})) film.cast.get(who)?.order(o);
  for (const [id, o] of Object.entries(s.cars || {})) drive(film.cars.get(id), o);
  for (const [id, o] of Object.entries(s.things || {})) Object.assign(film.things.get(id).o, {held: undefined}, o);
  for (const p of film.cast.values()) p.step(.001, at);
  focus(s);
  film.rig = frameOf(s);
  const q = film.rig.s, c = film.rig.cam, to = q.to ? at(q.to) : q.move ? shift(film.rig, q.move) : c;
  // A move that would end inside something stops before it.
  film.to = to === c ? c : c.map((v, k) => mix(v, to[k], free(to, c, [])));
  film.lookTo = q.lookTo ? at(q.lookTo) : film.rig.look;
  if (s.hour !== undefined) hub.setHour(s.hour, true);
  prepare(film.queue);
  clearView()
}
// The double goes with whoever is in the picture, for the detail near them.
const placeOf = s => film.cast.get(s.on)?.n || (s.focus ? {x: s.focus[0], z: s.focus[1]} : null);
function focus(s) {
  const n = placeOf(s), w = hub.walker;
  if (n && hypot(n.x - w.x, n.z - w.z) > 40) { w.x = w.lastX = n.x; w.z = w.lastZ = n.z; w.y = w.drawY = w.lastY = n.y ?? ground(n.x, n.z) }
}
// [right, up, forward] of the camera, in metres.
function shift({cam, look}, [r, u, f]) {
  const dx = look[0] - cam[0], dz = look[2] - cam[2], d = hypot(dx, dz) || 1;
  return [cam[0] - dz / d * r + dx / d * f, cam[1] + u, cam[2] + dx / d * r + dz / d * f]
}
function drive(c, o) {
  if (!c) return;
  if (o.x !== undefined) { c.x = o.x; c.z = o.z; if (o.a !== undefined) c.a = o.a }
  if (o.path) sendOff(c, [{x: c.x, z: c.z}, ...o.path.map(([x, z]) => ({x, z}))], o.v || 9)
}
// The player's own car is out of the picture when it stands in the way.
function clearView() {
  const c = film.rig.cam, l = film.rig.look, dx = l[0] - c[0], dz = l[2] - c[2], d = min(40, hypot(dx, dz)) || 1, u = hypot(dx, dz) || 1;
  const near = (x, z, r) => { const t = clamp(((x - c[0]) * dx + (z - c[2]) * dz) / u, 0, d); return hypot(c[0] + dx / u * t - x, c[2] + dz / u * t - z) < r };
  hub.car.visible = film.carSeen && !film.sc.noCar && !near(hub.x, hub.z, 3.4) && ![...film.cast.values()].some(p => hypot(p.n.x - hub.x, p.n.z - hub.z) < 3.2);
  for (let i = trafficCars.length - 1; i >= 0; i--) { const q = trafficCars[i]; if (!film.own.has(q) && !q.loose && near(q.x, q.z, 5)) trafficCars.splice(i, 1) }
}

function start(sc, ctx) {
  const real = hub.walker, p = real || hub, spot = sc.at || {x: p.x, z: p.z};
  film = {sc, ctx, phase: 'in', dark: 0, wait: 0, shots: shotsOf(sc, ctx.lines), cast: new Map(), cars: new Map(), things: new Map(), own: new Set(trafficCars.filter(c => c.loose || c.guide)),
    real, hour: hub.clock.hour, rate: hub.clock.rate, god: hub.police.god, weather: hub.weather.kind, carSeen: hub.car.visible, titled: false, spot, far: hypot(spot.x - p.x, spot.z - p.z) > 70};
  hub.keys = {}; held = hintT = 0; hub.story.dim();
  hub.police.god = true; hub.clock.rate = 0;
  prepare(film.shots.flatMap(s => s.say || []));
  document.body.classList.add('film'); cine.classList.remove('out'); cine.classList.add('on');
  return true
}
// Shots with `each` become one for every line, on whoever speaks.
function shotsOf(sc, lines = []) {
  const out = [], line = l => typeof l === 'number' ? lines[l] : l;
  for (const s of sc.shots) {
    if (!s.each) { out.push({...s, say: s.say?.map(line).filter(Boolean)}); continue }
    let last = null;
    for (const l of lines.slice(s.first || 0, s.last)) {
      if (last?.speaker === l[0]) { last.say.push(l); continue }
      const views = [].concat(s.each[l[0]] || s.each.else || []), n = out.filter(o => o.speaker === l[0]).length;
      last = {...views[n % views.length], speaker: l[0], say: [l]}; out.push(last)
    }
  }
  return out
}
// Behind the black: the double, the people, the cars and the sky of the scene.
function build() {
  const {sc, spot} = film, y = spot.y ?? ground(spot.x, spot.z);
  hub.walker = {x: spot.x, z: spot.z, y, drawY: y, lastX: spot.x, lastZ: spot.z, lastY: y, yaw: 0, heading: 0, pitch: 0, speed: 0, vx: 0, vz: 0, stamina: 1, breath: 1, water: null, air: false, inside: true, track: null, double: true};
  if (sc.hour !== undefined) hub.setHour(sc.hour, true);
  if (sc.weather) hub.setWeather(sc.weather, true);
  for (const [who, o] of Object.entries(sc.people || {})) { const p = new Player(who, HEROES[who]); film.cast.set(who, p); p.mark(o); p.step(.001, at) }
  for (const [id, o] of Object.entries(sc.cars || {})) {
    const k = streetKinds.findIndex(q => q.name === o.kind);
    for (let i = trafficCars.length - 1; i >= 0; i--) if (!film.own.has(trafficCars[i]) && hypot(trafficCars[i].x - o.x, trafficCars[i].z - o.z) < 7) trafficCars.splice(i, 1);
    const c = loosen(k, streetKinds[k].fixed ? streetKinds[k].coat : o.paint ?? 0xf2f2ef, o.x, o.z, o.a || 0);
    film.own.add(c); film.cars.set(id, c); c.film = true; drive(c, o)
  }
  for (const [id, o] of Object.entries(sc.things || {})) film.things.set(id, {o: {...o}, g: thing(o)});
  if (sc.crowd === false) for (const n of npcs) if (hypot(n.x - spot.x, n.z - spot.z) < 40) n.live = false;
  hub.lastChunk = film.far ? null : hub.lastChunk
}
const HEROES = {Nerea: 'nerea', 'Saúl': 'saul'};
const loaded = () => !hub.queue.some(q => q.distance < 170 ** 2);

function speak(dt) {
  if (film.line && (film.line.t -= dt) > 0) return true;
  for (const p of film.cast.values()) p.talk = 0;
  const next = film.queue.shift();
  film.line = null; sub.hidden = true;
  if (!next) return false;
  const [who, text] = next, mine = film.line = {t: 1.4 + text.length * .056}, p = film.cast.get(who);
  if (p) p.talk = 1;
  sub.children[0].textContent = who + ': '; sub.children[0].style.color = COLOURS[who] || '#e6a92f';
  sub.children[1].textContent = text; sub.hidden = false;
  prepare(film.queue);
  // Over the telephone unless we are with whoever speaks.
  const line = !p || film.sc.phone && film.shot.on !== who;
  utter(next, line ? {phone: true} : null, long => { if (film?.line === mine) mine.t = long + .4 });
  return true
}
function pace(dt) {
  // Traffic waits outside the frame.
  const c = hub.camera.position;
  for (const q of trafficCars) {
    if (film.own.has(q) || q.loose || !q.path) continue;
    if (hypot(q.x - c.x, q.z - c.z) < 15 || [...film.cast.values()].some(p => hypot(p.n.x - q.x, p.n.z - q.z) < 13)) q.v = 0
  }
  for (const p of film.cast.values()) p.step(dt, at);
  for (const {o, g} of film.things.values()) {
    g.visible = !o.hide;
    if (o.fly) {
      // Thrown: from where it was, with a push [x, y, z] in metres a second.
      o.fly[1] -= 9.8 * dt; g.position.x += o.fly[0] * dt; g.position.y += o.fly[1] * dt; g.position.z += o.fly[2] * dt; g.rotation.x += dt * 3.1; g.rotation.z += dt * 1.7;
      if (g.position.y < -.4) o.fly = null, o.hide = true;
      continue
    }
    const p = o.held && film.cast.get(o.held);
    if (p) { p.hand(g.position); g.position.y -= o.drop ?? 0; g.rotation.y = p.n.h + PI } else g.position.set(o.x, (o.y ?? 0) + (o.abs ? 0 : ground(o.x, o.z)), o.z)
  }
}
// One frame of the scene; the game stands still meanwhile.
function step(dt) {
  if (!film) return false;
  try { advance(dt) } catch (error) { console.error('cinema', error); close(true) }
  return true
}
function advance(dt) {
  hub.keys = {};
  if (!film.back) hub.clock.rate = 0;
  hintT = max(0, hintT - dt);
  held = spaceDown ? held + dt : 0;
  skip.classList.toggle('on', hintT > 0 || held > 0);
  skip.lastChild.style.transform = `scaleX(${min(1, held / HOLD)})`;
  if (held > HOLD && film.phase !== 'out') { film.phase = 'out'; held = 0; film.dark = max(film.dark, .6); silence(); sub.hidden = true }
  if (film.phase === 'in') {
    // Down to black, set the stage, wait for the streets, and open.
    film.dark = min(1, film.dark + dt / .3);
    if (film.dark === 1) { if (!film.built) { film.built = true; build() } film.wait += dt; if (film.wait > .12 && loaded() || film.wait > 7) { film.phase = 'play'; cut(0) } }
  } else if (film.phase === 'play') {
    film.t += dt;
    pace(dt);
    const s = film.shot, talking = s.wait > film.t ? true : speak(dt);
    const long = max(s.t || 0, s.say?.length ? 0 : s.t || 2.5), last = film.i === film.shots.length - 1;
    if (s.title && !film.titled && film.ctx.title) { film.titled = true; card.children[0].textContent = film.ctx.small || ''; card.children[1].textContent = film.ctx.title; film.card = 0 }
    if (film.card !== undefined) { film.card += dt; card.style.opacity = clamp(film.card / .6, 0, 1) * clamp((min(4.2, long) - film.card) / .6, 0, 1) * (s.title ? 1 : 0) }
    if (!talking) film.rest = (film.rest || 0) + dt; else film.rest = 0;
    const over = !talking && film.t >= long && film.rest > (s.hold ?? .15);
    const fade = s.fade || 0;
    film.dark = film.i === 0 || film.shot.open ? max(0, film.dark - dt / (s.open || .7)) : 0;
    if (over) {
      if (last) film.phase = 'out';
      else { if (fade) film.dark = 1; cut(film.i + 1) }
    } else if (fade && !talking && film.t > long - fade) film.dark = clamp((film.t - long + fade) / fade, 0, 1)
  } else {
    film.dark = min(1, film.dark + dt / .35);
    if (film.built) pace(dt);
    if (film.dark === 1) {
      if (!film.back) { film.back = true; film.wait = 0; restore() }
      film.wait += dt;
      if (!film.far || film.wait > .1 && loaded() || film.wait > 7) return close()
    }
  }
  veil.style.opacity = film.dark
}
// Everything as it was before the scene.
function restore() {
  const f = film;
  silence(); sub.hidden = true; card.style.opacity = 0;
  hub.walker = f.real;
  if (f.sc.weather && f.sc.weather !== f.weather) hub.setWeather(f.weather, true);
  hub.clock.rate = f.rate;
  if (hub.clock.hour !== f.hour) hub.setHour(f.hour, true);
  hub.police.god = f.god; hub.car.visible = f.carSeen;
  hub.camera.rotation.order = 'YXZ';
  if (hub.camera.zoom !== 1) { hub.camera.zoom = 1; hub.camera.updateProjectionMatrix() }
  for (const c of f.cars.values()) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) }
  for (const p of f.cast.values()) p.drop();
  for (const {g} of f.things.values()) { world.remove(g); for (const m of g.children) { m.geometry.dispose(); m.material.dispose() } }
  f.cast.clear(); f.cars.clear(); f.things.clear();
  if (f.far) hub.lastChunk = null
}
function close(broken) {
  const f = film;
  if (!f) return;
  if (!f.back) { f.back = true; try { restore() } catch (error) { console.error('cinema', error) } }
  film = null;
  document.body.classList.remove('film');
  cine.classList.remove('on'); cine.classList.add('out'); skip.classList.remove('on');
  veil.style.opacity = 0;
  hub.keys = {}; hub.invalidate();
  f.ctx.done?.(f.titled, broken)
}
// Drops the scene without going on (the mission is given up).
function stop() { if (film) { film.ctx.done = null; close() } }

// The picture: called instead of the player's camera.
const from = new THREE.Vector3(), aimAt = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4();
function view() {
  const c = hub.camera;
  if (!film?.rig || film.back) return film?.last ? put(film.last) : false;
  const s = film.rig.s, say = film.shot.say?.length ? film.shot.say.reduce((n, l) => n + 1.4 + l[1].length * .062, 0) : 0;
  const span = max(film.shot.t || 0, say, 1.5), t = min(1, film.t / span), k = s.ease === false ? t : mix(t, soft(t), .75), L = film.rig.look, A = film.rig.cam;
  from.set(mix(A[0], film.to[0], k), mix(A[1], film.to[1], k), mix(A[2], film.to[2], k));
  const b = film.lookTo;
  if (s.follow) {
    // Stays with someone, or a car, who moves; with `ride` the camera goes along.
    const p = point(s.follow), q = film.seen ??= {id: null};
    if (q.id !== film.i) { q.id = film.i; q.p = p; q.from = p }
    const e = 1 - exp(-6 * .03);
    q.p = q.p.map((v, i) => mix(v, p[i], e));
    aimAt.set(L[0] + q.p[0] - q.from[0], L[1] + q.p[1] - q.from[1], L[2] + q.p[2] - q.from[2]);
    if (s.ride) from.add(aimAt).sub(new THREE.Vector3(...L))
  } else aimAt.set(mix(L[0], b[0], k), mix(L[1], b[1], k), mix(L[2], b[2], k));
  const y = max(floorOf(from.x, from.z) + .15, from.y); from.y = y;
  const w = film.t, h = s.hand ?? .35;
  film.last = {p: from.clone(), a: aimAt.clone(), lens: mix(s.lens || 35, s.lensTo || s.lens || 35, k), sway: [h * .0038 * (sin(w * 1.13) + .5 * sin(w * 2.71 + 1)), h * .003 * (sin(w * .87 + 2) + .5 * sin(w * 2.29)), (s.roll || 0) + h * .0016 * sin(w * .7)]};
  put(film.last);
  return c
}
function put(o) {
  const c = hub.camera;
  c.position.copy(o.p);
  c.quaternion.setFromRotationMatrix(m4.lookAt(o.p, o.a, up));
  c.rotation.reorder('YXZ');
  c.rotation.x += o.sway[0]; c.rotation.y += o.sway[1]; c.rotation.z += o.sway[2];
  const zoom = tan(c.fov * PI / 360) * o.lens / 12;
  if (abs(c.zoom - zoom) > 1e-4) { c.zoom = zoom; c.updateProjectionMatrix() }
  if (hub.walker?.double) { hub.walker.yaw = -c.rotation.y; hub.walker.pitch = c.rotation.x }
  return true
}

// Whether a scene may be shown now; if not, the mission goes on in words.
const ready = () => !hub.cinema.off && !film && !hub.police.stars && !hub.craft && !hub.flight && !hub.action?.interior.position && !hub.airborne && !hub.walker?.task && !hub.lost;
function play(sc, ctx) {
  if (!sc || !ready()) return false;
  try { return start(sc, ctx) } catch (error) { console.error('cinema', error); film && (film.ctx.done = null); close(); return false }
}
hub.cinema = {off: false, play, step, stop, get ready() { return ready() }, view: () => !!view(), Player, skip() { if (film) { film.phase = 'out'; silence() } },
  get on() { return !!film }, get film() { return film }, get actors() { return film ? [...film.cast.values()].filter(p => !p.fig && !p.hidden).map(p => p.n) : [] }};
export { play, stop, Player, at };
