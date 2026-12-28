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
import { openSet, inSolid, interior } from './rooms.js';
import * as sfx from '../scene/sfx.js';
import { craftModel } from '../scene/craftmodels.js';
import { seatPerson } from '../scene/crew.js';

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
#cine .card.mid{left:0;right:0;bottom:44vh}#cine .card.mid h1{text-align:center;font-size:clamp(90px,15vw,240px);letter-spacing:.06em}
#cine .card small{display:block;font:650 22px Texto;color:var(--mint);margin:0 0 4px}
#cine .card h1{font:850 clamp(56px,7.4vw,120px)/.88 Rotulo;margin:0;text-transform:none;text-align:left}
#cine .skip{position:absolute;right:3vw;bottom:3.4vh;font:650 17px Texto;color:var(--cal);opacity:0;transition:opacity .25s}
#cine .skip u{display:block;height:3px;margin-top:5px;background:var(--mint);transform:scaleX(0);transform-origin:left;text-decoration:none}
#cine .skip.on{opacity:.85}
body:has(#overlay:not([hidden])) #cine{visibility:hidden}`;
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
  // Seated: the seat is DOWN below where the hips are when one stands.
  sit: [[.55, .05, .75, 0], [.55, .05, .75, 0], .03, 0, .43], sitTable: [[.62, -.05, 1.32, 0], [.62, -.05, 1.32, 0], -.12, 0, .43], sitSlump: [[.5, .02, .7, 0], [.5, .02, .7, 0], -.38, -.3, .43], sitBack: [[.3, .2, .9, 0], [.3, .2, .9, 0], .16, .05, .43],
  sitDrive: [[1.02, .02, .62, 0], [1.02, .02, .62, 0], .06, 0, .43], sitPhone: [[.6, .38, 2.66, 0, .25], [.55, .05, .75, 0], .03, 0, .43], sitGive: [[1.0, .02, .5, 0], [.62, -.05, 1.32, 0], -.16, 0, .43], sitEat: [[.75, -.1, 1.75, 0], [.62, -.05, 1.32, 0], -.16, -.12, .43], sitFloor: [[.7, .02, .5, 0], [.7, .02, .5, 0], -.2, -.1, .78],
  // Flat on the back, across a bed: the hips at the mark, the shins inside the mattress.
  sitLie: [[.12, .16, .5, 0], [.12, .16, .5, 0], 1.42, -.1, .43],
  steer: [[.95, .02, .6, 0], [.95, .02, .6, 0]], drink: [[.85, -.08, 1.9, 0], REST], overhead: [[2.35, .12, .75, 0], [2.2, .05, .95, 0], .06, .3], work: [[.75, -.1, 1.0, 0], [.75, -.1, 1.0, 0], -.22, -.3], hug: [[1.25, -.2, .55, 0], [1.25, -.2, .55, 0], -.1], weep: [[1.0, -.18, 2.1, 0], [1.0, -.18, 2.1, 0], -.25, -.45], aim: [[1.45, -.05, .08, 0], [1.4, -.2, .3, 0]], handsUp: [[2.5, .3, .6, 0], [2.5, .3, .6, 0]],
  behind: [[-.42, -.1, .7, 0], [-.42, -.1, .7, 0]], notes: [[.7, -.12, 1.35, 0], [.5, -.12, 1.5, 0], -.04, -.2], wave: [[2.5, .35, .5, 0], REST]
};
const seated = pose => pose.startsWith('sit');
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
  constructor(who, hero, as = who) {
    this.n = person(as); this.n.who = who; this.who = who; this.t = Math.random() * 9; this.walk = null; this.pose = 'rest'; this.talk = 0; this.face = this.eyes = null; this.nod = this.turn = this.lean = this.twist = this.drop_ = 0;
    this.R = [...REST, 0]; this.L = [...REST, 0];
    if (hero) {
      // Whoever the player can be is drawn with the player's own figure.
      if (!figures[hero]) {
        const {mesh, bones} = createHero(hero), fig = new THREE.Group(), phone = new THREE.Mesh(new THREE.BoxGeometry(.012, .145, .07), painted(0x15181b, .4));
        phone.position.set(-.035, -.36, -.02); bones[BONE.foreR].add(phone);
        fig.add(mesh, shade());
        figures[hero] = {fig, mesh, bones, phone}
      }
      Object.assign(this, figures[hero]);
      (film?.set?.scene || world).add(this.fig); this.mesh.material.uniforms.indoor.value = film?.set ? 1 : 0
    }
  }
  // Puts them at a mark: {x, z, y, a, pose, face, eyes, walk, v}.
  mark(o) {
    const n = this.n;
    // On the deck of a boat of the scene the marks are the boat's own.
    if (o.on !== undefined) this.deck = film.boats.get(o.on) || null;
    if (o.x !== undefined) { this.walk = null; if (this.deck) this.own = {x: o.x, z: o.z, y: o.y || 0, h: this.own?.h ?? PI}; else { n.x = o.x; n.z = o.z; this.floor = o.y } }
    if (o.a !== undefined) { if (this.deck) this.own.h = PI - o.a; else n.h = PI - o.a; this.face = null }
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
    const B = this.deck, W = this.own;
    if (B) { const p = B.out(W.x, W.z); n.x = p[0]; n.z = p[1]; n.h = W.h - B.a }
    if (this.walk) {
      const [x, z] = B ? B.out(...this.walk[0]) : this.walk[0], dx = x - n.x, dz = z - n.z, d = hypot(dx, dz);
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
    if (B) { const p = B.in(n.x, n.z); W.x = p[0]; W.z = p[1]; W.h = n.h + B.a; n.y = B.y + W.y + W.x * sin(-B.roll) + W.z * sin(-B.pitch) }
    else n.y = this.floor ?? (film?.set ? film.set.floor(n.x, n.z, 0) : hub.standHeight(n.x, n.z, elevation(n.x, n.z)));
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
    n.gait[0] = n.phase; n.gait[1] = seated(this.pose) && this.drop_ > .3 ? -1 : n.v < .03 ? 0 : n.v / n.tall; n.gait[2] = this.drop_; n.gait[3] = n.look.face + (this.pose === 'phone' ? 16 : 0);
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
      if (n.gait[1] < 0) { B[t].rotation.set(1.5, 0, side * .06); B[t + 1].rotation.x = -1.5; B[t + 2].rotation.set(0, 0, 0) }
      else { B[t].rotation.set(ik.hip, -c * .07, side * .035); B[t + 1].rotation.x = ik.knee; B[t + 2].rotation.set(sole * go - ik.hip - ik.knee, 0, -side * .035) }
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
export const parts = {
  // The green-strapped backpack of P06.
  bag: () => [[0, .2, 0, .31, .4, .18, 0x2b3a44], [0, .13, -.11, .25, .2, .07, 0x24313a], [0, .41, 0, .27, .05, .15, 0x1d272e], [-.1, .22, .1, .05, .36, .03, 0x3f7a52], [.1, .22, .1, .05, .36, .03, 0x3f7a52], [0, .47, .03, .09, .05, .02, 0x3f7a52]],
  cash: () => [[0, .03, 0, .15, .05, .08, 0x9db59a], [.02, .08, .01, .15, .05, .08, 0xa9bca2], [0, .055, 0, .03, .115, .085, 0xc96a2e]],
  note: () => [[0, .0, 0, .13, .008, .07, 0xa9bca2], [0, .01, .01, .13, .008, .07, 0x9db59a]],
  rope: () => [[0, .04, 0, .34, .08, .34, 0xc9b27e], [0, .11, 0, .27, .07, .27, 0xb99f69], [.2, .02, .1, .3, .04, .05, 0xc9b27e]],
  buoy: () => [[0, .2, 0, .42, .36, .42, 0xe2602a], [0, .6, 0, .05, .6, .05, 0x26292c]],
  watch: () => [[0, 0, 0, .05, .012, .04, 0xd8b04a]],
  can: () => [[0, .06, 0, .08, .12, .08, 0xb8bec4], [.12, .06, .05, .08, .12, .08, 0xc0392b], [-.1, .06, .08, .08, .12, .08, 0xd8a62a], [.02, .06, .16, .08, .12, .08, 0x2f7d6b]],
  // Held upright or laid on a table: the origin is where the hand or the table is.
  sobre: () => [[0, .005, 0, .22, .008, .11, 0xe9e2cf], [0, .011, -.02, .2, .004, .05, 0xd8cfb8]],
  libreta: () => [[0, .01, 0, .1, .02, .15, 0x2f4a3a], [0, .012, .004, .092, .017, .146, 0xefe8d4]],
  carta: () => [[0, .003, 0, .15, .004, .21, 0xf4f1e8], [0, .006, -.07, .1, .002, .02, 0x8a2f2a]],
  taza: () => [[0, .045, 0, .075, .09, .075, 0xe8e4da], [0, .088, 0, .06, .006, .06, 0x3a2418], [.05, .045, 0, .025, .05, .012, 0xe8e4da]],
  plato: () => [[0, .01, 0, .24, .02, .24, 0xf2efe6], [0, .028, 0, .15, .02, .14, 0xc98a3a]],
  llaves: () => [[0, .01, 0, .025, .008, .06, 0xb8bec4], [.02, .01, .04, .03, .008, .03, 0x2b3036]],
  // The old boat key with its float of green cork.
  llave: () => [[0, .012, 0, .018, .012, .075, 0xa8a08a], [0, .012, .05, .035, .012, .03, 0xa8a08a], [.0, .025, -.085, .045, .045, .08, 0x5f8a62]],
  reloj: () => [[0, .006, 0, .045, .012, .045, 0xc7ccd0], [0, .013, 0, .034, .003, .034, 0x1f5a41], [0, .004, .045, .022, .006, .05, 0x9aa0a4], [0, .004, -.045, .022, .006, .05, 0x9aa0a4]],
  bocadillo: () => [[0, .03, 0, .2, .055, .065, 0xc98f4a], [.06, .03, 0, .1, .065, .075, 0xe8e6e0]],
  carpeta: () => [[0, .012, 0, .24, .024, .32, 0x2f5f7a], [0, .012, .004, .23, .02, .316, 0xf4f1e8]],
  foto: () => [[0, .09, 0, .15, .18, .015, 0x6b3f22], [0, .09, .009, .12, .15, .004, 0xcfd8d6]],
  radio: () => [[0, .08, 0, .06, .16, .035, 0x1d2226], [.018, .2, 0, .012, .1, .012, 0x1d2226], [0, .1, .019, .04, .03, .004, 0x7fb7a0]],
  pistola: () => [[0, .0, -.06, .03, .035, .18, 0x1b1e21], [0, -.05, .01, .03, .09, .045, 0x26292c]],
  linterna: () => [[0, 0, -.06, .035, .035, .16, 0x1d2226], [0, 0, -.145, .05, .05, .02, 0xfff0c0]],
  bidon: () => [[0, .42, 0, .5, .84, .5, 0x2f5f7a], [0, .28, 0, .53, .03, .53, 0x24495e], [0, .57, 0, .53, .03, .53, 0x24495e]],
  caja: () => [[0, .2, 0, .5, .4, .4, 0xb98d56], [0, .401, 0, .06, .004, .4, 0xd8c79a]],
  jerry: () => [[0, .22, 0, .3, .42, .16, 0x2f5f9a], [0, .46, .0, .16, .05, .04, 0x24303a], [.42, .22, .05, .3, .42, .16, 0xb23a2c], [.42, .46, .05, .16, .05, .04, 0x24303a], [-.4, .22, .1, .3, .42, .16, 0x2f5f9a]]
};
function thing(o) {
  const g = new THREE.Group();
  for (const [x, y, z, w, h, d, c] of parts[o.kind]()) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), film.set ? new THREE.MeshLambertMaterial({color: c}) : painted(c)); m.position.set(x, y, z); g.add(m) }
  g.rotation.y = -(o.a || 0);
  (film.set?.scene || world).add(g);
  return g
}

// ---- boats ----
// Moored, adrift or under way; people and things stand on their decks.
class Boat {
  constructor(o) {
    // `berth`: the one the player can take, at its mooring; that one is put away meanwhile.
    const own = o.berth && (hub.fleet || []).find(c => c.type === o.kind && (o.berth === true || c.place === o.berth));
    if (own) { o = {x: own.home.x, z: own.home.z, a: own.home.a, ...o}; this.real = own; if (own.model) { this.was = own.model.visible; own.model.visible = false } }
    Object.assign(this, {x: o.x, z: o.z, a: o.a || 0, y: 0, roll: 0, pitch: 0, v: 0, t: Math.random() * 9, sea: o.sea ?? .35, list: o.list || 0, sink: o.sink || 0});
    this.g = craftModel(o.kind, {paint: o.paint, crew: o.crew}); this.g.rotation.order = 'YXZ'; world.add(this.g); this.order(o); this.step(0)
  }
  order(o) {
    if (o.x !== undefined) { this.x = o.x; this.z = o.z; this.path = null }
    for (const k of ['a', 'sea', 'list', 'sink', 'swell']) if (o[k] !== undefined) this[k] = o[k];
    if (o.path) { this.path = o.path.map(p => [...p]); this.top = o.v || 6 } else if (o.v !== undefined) this.top = o.v;
    if (o.hide !== undefined) this.g.visible = !o.hide
  }
  // Between the deck and the world; -z is the bow.
  out(x, z) { const c = cos(this.a), s = sin(this.a); return [this.x + x * c - z * s, this.z + x * s + z * c] }
  in(x, z) { const c = cos(this.a), s = sin(this.a), X = x - this.x, Z = z - this.z; return [X * c + Z * s, Z * c - X * s] }
  step(dt) {
    this.t += dt;
    const to = this.path?.[0], d = to && hypot(to[0] - this.x, to[1] - this.z);
    if (to && d < 2.5) { this.path.shift(); if (!this.path.length) this.path = null }
    this.v += ((this.path ? this.top : 0) - this.v) * min(1, dt * .9);
    if (this.path) this.a += clamp(wrap(atan2(this.path[0][0] - this.x, -(this.path[0][1] - this.z)) - this.a), -dt * .7, dt * .7);
    this.x += sin(this.a) * this.v * dt; this.z -= cos(this.a) * this.v * dt;
    const t = this.t, k = this.sea;
    this.y = (hub.tide?.(this.x, this.z) || 0) + (this.swell ? this.swell * (hub.waveHeight?.(this.x, this.z) || 0) : 0) + k * (.16 * sin(t * 1.1) + .09 * sin(t * 1.9 + 1)) - this.sink;
    this.roll = k * (.07 * sin(t * .93) + .04 * sin(t * 1.63 + 2)) + this.list; this.pitch = k * (.05 * sin(t * .81 + 1)) + min(.06, this.v * .006);
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(this.pitch, -this.a, this.roll)
  }
}

// ---- what a camera can see ----
const ground = (x, z) => film?.set ? film.set.floor(x, z, 0) : max(0, hub.standHeight(x, z, elevation(x, z)));
const floorOf = (x, z) => film?.set ? film.set.floor(x, z, 0) : max(0, elevation(x, z));
const solid = (x, y, z) => film?.set ? y < floorOf(x, z) + .05 || inSolid(film.set, x, y, z) : y < floorOf(x, z) + .12 || insideBuilding(x, z, y);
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
const point = v => typeof v === 'string' ? film.cast.get(v)?.head() || film.cars.get(v) && [film.cars.get(v).x, floorOf(film.cars.get(v).x, film.cars.get(v).z) + .9, film.cars.get(v).z] || film.boats.get(v) && [film.boats.get(v).x, film.boats.get(v).y + 1.2, film.boats.get(v).z] || film.things.get(v)?.g.position.toArray() : v.length > 3 ? v : [v[0], v[1] + ground(v[0], v[2]), v[2]];
const at = v => typeof v === 'string' ? point(v) : v.length === 2 ? [v[0], ground(...v) + 1.5, v[1]] : point(v);

const near = at, aboard = (B, v) => { const [x, z] = B.out(v[0], v[2]); return [x, B.y + v[1], z, 1] };
// The camera of a shot: from a place, round a person or over a shoulder.
function rigOf(s) {
  const on = film.cast.get(s.on), B = film.boats.get(s.boat), at = v => B && typeof v !== 'string' ? aboard(B, v) : near(v);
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
  const cars = film.set || s.boat ? [] : (hub.parkedNear?.() || []).concat([...film.cars.values()].filter(c => c !== film.cars.get(s.look) && c !== film.cars.get(s.follow)));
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
  // Whoever has walked in since the scene began goes too.
  if (film.sc.crowd === false && !film.set && film.spot) for (const n of npcs) if (hypot(n.x - film.spot.x, n.z - film.spot.z) < 40) n.live = false;
  for (const [who, o] of Object.entries(s.set || {})) film.cast.get(who)?.mark(o);
  for (const [who, o] of Object.entries(s.do || {})) film.cast.get(who)?.order(o);
  for (const [id, o] of Object.entries(s.cars || {})) drive(film.cars.get(id), o);
  for (const [id, o] of Object.entries(s.boats || {})) film.boats.get(id)?.order(o);
  for (const [id, o] of Object.entries(s.things || {})) Object.assign(film.things.get(id).o, {held: undefined}, o);
  if (s.stage) dressSet(s.stage);
  if (s.weather || s.sound) happen({weather: s.weather, now: s.now, sound: s.sound});
  for (const p of film.cast.values()) p.step(.001, near);
  for (const o of film.things.values()) lay(o);
  focus(s);
  film.rig = frameOf(s);
  const q = film.rig.s, c = film.rig.cam, B = film.boats.get(q.boat), at = v => B && typeof v !== 'string' ? aboard(B, v) : near(v), to = q.to ? at(q.to) : q.move ? shift(film.rig, q.move) : c;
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
  if (n && !film.set && hypot(n.x - w.x, n.z - w.z) > 40) { w.x = w.lastX = n.x; w.z = w.lastZ = n.z; w.y = w.drawY = w.lastY = n.y ?? ground(n.x, n.z) }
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
  if (film.set) return;
  const c = film.rig.cam, l = film.rig.look, dx = l[0] - c[0], dz = l[2] - c[2], d = min(40, hypot(dx, dz)) || 1, u = hypot(dx, dz) || 1;
  const near = (x, z, r) => { const t = clamp(((x - c[0]) * dx + (z - c[2]) * dz) / u, 0, d); return hypot(c[0] + dx / u * t - x, c[2] + dz / u * t - z) < r };
  hub.car.visible = film.carSeen && !film.sc.noCar && !near(hub.x, hub.z, 3.4) && ![...film.cast.values()].some(p => hypot(p.n.x - hub.x, p.n.z - hub.z) < 3.2);
  for (let i = trafficCars.length - 1; i >= 0; i--) { const q = trafficCars[i]; if (!film.own.has(q) && !q.loose && near(q.x, q.z, 5)) trafficCars.splice(i, 1) }
}

function start(sc, ctx) {
  const real = hub.walker, p = real || hub, spot = sc.at || {x: p.x, z: p.z};
  film = {sc, ctx, phase: 'in', dark: 0, wait: 0, shots: shotsOf(sc, ctx.lines), cast: new Map(), cars: new Map(), boats: new Map(), things: new Map(), set: null, own: new Set(trafficCars.filter(c => c.loose || c.guide)),
    real, hour: hub.clock.hour, rate: hub.clock.rate, god: hub.police.god, weather: hub.weather.kind, carSeen: hub.car.visible, titled: false, spot, far: !sc.set && hypot(spot.x - p.x, spot.z - p.z) > 70};
  film.order = new Map((ctx.lines || []).map((l, i) => [l, i]));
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
  const {sc, spot} = film;
  if (sc.set) {
    // In a room of its own: the city waits outside.
    const s = film.set = openSet(sc.set); s.t.cast = () => [...film.cast.values()].filter(p => !p.fig && !p.hidden).map(p => p.n); s.t.enter(); film.staged = {}; dressSet(sc.stage)
  }
  const y = film.set ? 0 : spot.y ?? ground(spot.x, spot.z);
  if (!film.set) hub.walker = {x: spot.x, z: spot.z, y, drawY: y, lastX: spot.x, lastZ: spot.z, lastY: y, yaw: 0, heading: 0, pitch: 0, speed: 0, vx: 0, vz: 0, stamina: 1, breath: 1, water: null, air: false, inside: true, track: null, double: true};
  if (sc.hour !== undefined) hub.setHour(sc.hour, true);
  if (sc.weather) hub.setWeather(sc.weather, true);
  for (const [id, o] of Object.entries(sc.boats || {})) film.boats.set(id, new Boat(o));
  for (const [who, o] of Object.entries(sc.people || {})) { const p = new Player(who, HEROES[o.as || who], o.as); film.cast.set(who, p); p.mark(o); p.step(.001, at) }
  for (const [id, o] of Object.entries(sc.cars || {})) {
    const k = streetKinds.findIndex(q => q.name === o.kind);
    for (let i = trafficCars.length - 1; i >= 0; i--) if (!film.own.has(trafficCars[i]) && hypot(trafficCars[i].x - o.x, trafficCars[i].z - o.z) < 7) trafficCars.splice(i, 1);
    const c = loosen(k, streetKinds[k].fixed ? streetKinds[k].coat : o.paint ?? 0xf2f2ef, o.x, o.z, o.a || 0);
    film.own.add(c); film.cars.set(id, c); c.film = true;
    // Who rides in it: {name: seat}, 0 at the wheel.
    if (o.crew) c.crew = Object.entries(o.crew).map(([who, seat]) => seatPerson(person(who), seat, seat ? -.2 : 0)); drive(c, o)
  }
  for (const [id, o] of Object.entries(sc.things || {})) film.things.set(id, {o: {...o}, g: thing(o)});
  film.spot = spot; if (sc.crowd === false && !film.set) for (const n of npcs) if (hypot(n.x - spot.x, n.z - spot.z) < 40) n.live = false;
  hub.lastChunk = film.far ? null : hub.lastChunk
}
const HEROES = {Nerea: 'nerea', 'Saúl': 'saul'};
const loaded = () => !!film.set || !hub.queue.some(q => q.distance < 170 ** 2);

// A long line is read in parts, a few sentences at a time, so that it never
// covers the face of whoever says it; the voice is still one.
function pieces(text) {
  if (text.length < 170) return [text];
  const out = [''];
  for (const s of text.match(/[^.?!…]+[.?!…»]*\s*/g)) if (out.at(-1) && (out.at(-1) + s).length > 125) out.push(s); else out[out.length - 1] += s;
  return out
}
function speak(dt) {
  if (film.line && (film.line.t -= dt) > 0) {
    const l = film.line; if (l.parts.length < 2) return true;
    let at = (1 - l.t / l.all) * l.size, i = 0; while (i < l.parts.length - 1 && at > l.parts[i].length) at -= l.parts[i++].length;
    if (sub.children[1].textContent !== l.parts[i]) sub.children[1].textContent = l.parts[i];
    return true
  }
  for (const p of film.cast.values()) p.talk = 0;
  // What happens as a line starts (`acts`): it may keep the line waiting.
  const now = film.sc.acts?.[film.order.get(film.queue[0])];
  if (now && film.acted !== film.queue[0]) { film.acted = film.queue[0]; happen(now); film.pause = now.wait || 0 }
  if (film.pause > 0) { film.pause -= dt; film.line = null; sub.hidden = true; return true }
  const next = film.queue.shift();
  film.line = null; sub.hidden = true;
  if (!next) return false;
  const [who, text] = next, long = 1.4 + text.length * .056, mine = film.line = {t: long, all: long, size: text.length, parts: pieces(text)}, p = film.cast.get(who);
  if (p) p.talk = 1;
  sub.children[0].textContent = who + ': '; sub.children[0].style.color = COLOURS[who] || '#e6a92f';
  sub.children[1].textContent = mine.parts[0]; sub.hidden = false;
  prepare(film.queue);
  // Over the telephone unless we are with whoever speaks.
  const line = !p || film.sc.phone && film.shot.on !== who;
  utter(next, line ? {phone: true} : null, long => { if (film?.line === mine) mine.t = mine.all = long + .4 });
  return true
}
// What a scene does not say of its set stays as it was.
function dressSet(o) { Object.assign(film.staged, o); film.set?.stage?.(film.staged) }
function happen(o) {
  for (const [who, q] of Object.entries(o.do || {})) film.cast.get(who)?.[q.x === undefined && q.on === undefined ? 'order' : 'mark'](q);
  for (const [id, q] of Object.entries(o.cars || {})) drive(film.cars.get(id), q);
  for (const [id, q] of Object.entries(o.boats || {})) film.boats.get(id)?.order(q);
  for (const [id, q] of Object.entries(o.things || {})) Object.assign(film.things.get(id).o, {held: undefined}, q);
  if (o.stage) dressSet(o.stage);
  if (o.weather) hub.setWeather(o.weather, !!o.now);
  if (!o.sound) return;
  // Heard over the silence of the world.
  const out = hub.master; hub.master = hub.stage || out;
  try { if (typeof o.sound === 'string') sfx[o.sound]?.(); else o.sound() } finally { hub.master = out }
}
function pace(dt) {
  for (const b of film.boats.values()) { b.step(dt); if (b.real?.model) b.real.model.visible = false }
  if (film.set) film.set.tick(dt, AWAY);
  // Traffic waits outside the frame.
  const c = hub.camera.position;
  for (const q of trafficCars) {
    if (film.own.has(q) || q.loose || !q.path) continue;
    if (hypot(q.x - c.x, q.z - c.z) < 15 || [...film.cast.values()].some(p => hypot(p.n.x - q.x, p.n.z - q.z) < 13)) q.v = 0
  }
  for (const p of film.cast.values()) p.step(dt, at);
  for (const q of film.things.values()) lay(q, dt)
}
const AWAY = {x: 999, z: 999, y: 0};
function lay({o, g}, dt = 0) {
    g.visible = !o.hide;
    if (o.fly) {
      // Thrown: from where it was, with a push [x, y, z] in metres a second.
      o.fly = [o.fly[0], o.fly[1] - 9.8 * dt, o.fly[2]]; g.position.x += o.fly[0] * dt; g.position.y += o.fly[1] * dt; g.position.z += o.fly[2] * dt; g.rotation.x += dt * 3.1; g.rotation.z += dt * 1.7;
      if (g.position.y < -.4) o.fly = null, o.hide = true;
      return
    }
    const p = o.held && film.cast.get(o.held);
    const b = film.boats.get(o.on);
    if (p) { p.hand(g.position); g.position.y -= o.drop ?? 0; g.rotation.y = p.n.h + PI }
    else if (b) { const [x, z] = b.out(o.x, o.z); g.position.set(x, b.y + (o.y ?? 0) + o.x * sin(-b.roll) + o.z * sin(-b.pitch), z); g.rotation.set(b.pitch, -b.a - (o.a || 0), b.roll, 'YXZ') }
    else g.position.set(o.x, (o.y ?? 0) + (o.abs ? 0 : ground(o.x, o.z)), o.z)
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
  if (held > HOLD && film.phase !== 'out') { film.phase = 'out'; film.skipped = true; held = 0; film.dark = max(film.dark, .6); silence(); sub.hidden = true }
  if (film.phase === 'in') {
    // Down to black, set the stage, wait for the streets, and open.
    film.dark = min(1, film.dark + dt / .3);
    if (film.dark === 1) { if (!film.built) { film.built = true; build() } film.wait += dt; if (film.wait > .12 && loaded() || film.wait > 7) { film.phase = 'play'; cut(0) } }
  } else if (film.phase === 'play') {
    film.t += dt;
    pace(dt);
    const s = film.shot, talking = s.wait > film.t ? true : speak(dt);
    const long = max(s.t || 0, s.say?.length ? 0 : s.t || 2.5), last = film.i === film.shots.length - 1;
    // `title: 'LEVANTE'`: words of its own, in the middle of the picture.
    const words = typeof s.title === 'string' ? s.title : film.titled ? '' : film.ctx.title;
    if (s.title && words && film.carded !== s) { film.carded = s; film.titled = true; const own = typeof s.title === 'string'; card.classList.toggle('mid', own); card.children[0].textContent = own ? '' : film.ctx.small || ''; card.children[1].textContent = words; card.children[1].style.fontSize = own && words.length > 14 ? 'clamp(40px,4.4vw,72px)' : ''; film.card = 0 }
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
      // Another scene goes on from this one (`then`), without the game in between.
      if (film.sc.then && !film.skipped) { const f = film; film = null; start(f.sc.then, {...f.ctx, title: f.titled ? '' : f.ctx.title, done: (titled, broken) => f.ctx.done?.(titled || f.titled, broken)}); film.dark = 1; film.far ||= f.far; return }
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
  if (f.set) { const c = f.set.camera; f.set.t.cast = null; f.set.stage?.({}); if (c.zoom !== 1) { c.zoom = 1; c.updateProjectionMatrix() } if (interior.room) interior.room.t?.enter(); f.set = null }
  else hub.walker = f.real;
  if (hub.weather.kind !== f.weather) hub.setWeather(f.weather, true);
  hub.clock.rate = f.rate;
  if (hub.clock.hour !== f.hour) hub.setHour(f.hour, true);
  hub.police.god = f.god; hub.car.visible = f.carSeen;
  hub.camera.rotation.order = 'YXZ';
  if (hub.camera.zoom !== 1) { hub.camera.zoom = 1; hub.camera.updateProjectionMatrix() }
  for (const c of f.cars.values()) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) }
  for (const p of f.cast.values()) p.drop();
  for (const {g} of f.things.values()) { g.removeFromParent(); for (const m of g.children) { m.geometry.dispose(); m.material.dispose() } }
  for (const b of f.boats.values()) { world.remove(b.g); if (b.real?.model) b.real.model.visible = true; b.g.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) if (m.uniforms?.drive) m.dispose() }) }
  f.cast.clear(); f.cars.clear(); f.boats.clear(); f.things.clear();
  // `back`: the player goes on from another place, which has to load before the picture opens.
  if (f.ctx.back && (!f.sc.then || f.skipped)) { f.ctx.back(); f.far = true; hub.invalidate() }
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
  const c = film?.set?.camera || hub.camera;
  if (!film?.rig || film.back) return film?.last ? put(film.last) : false;
  const s = film.rig.s, say = film.shot.say?.length ? film.shot.say.reduce((n, l) => n + 1.4 + l[1].length * .062, 0) : 0;
  const span = max(film.shot.t || 0, say, 1.5), t = min(1, film.t / span), k = s.ease === false ? t : mix(t, soft(t), .75), L = film.rig.look, A = film.rig.cam;
  from.set(mix(A[0], film.to[0], k), mix(A[1], film.to[1], k), mix(A[2], film.to[2], k));
  const b = film.lookTo;
  if (s.follow) {
    // Stays with someone, or a car, who moves; with `ride` the camera goes along.
    const p = point(s.follow) || L, q = film.seen ??= {id: null};
    if (q.id !== film.i) { q.id = film.i; q.p = p; q.from = p }
    const e = 1 - exp(-6 * .03);
    q.p = q.p.map((v, i) => mix(v, p[i], e));
    aimAt.set(L[0] + q.p[0] - q.from[0], L[1] + q.p[1] - q.from[1], L[2] + q.p[2] - q.from[2]);
    if (s.ride) from.add(aimAt).sub(new THREE.Vector3(...L))
  } else aimAt.set(mix(L[0], b[0], k), mix(L[1], b[1], k), mix(L[2], b[2], k));
  // On board, the camera goes up and down with the boat, and along with it.
  const B = film.boats.get(s.boat || !s.still && film.cast.get(s.on)?.deck && [...film.boats].find(q => q[1] === film.cast.get(s.on).deck)?.[0]);
  if (B) { const q = film.deck?.i === film.i ? film.deck : film.deck = {i: film.i, x: B.x, z: B.z, y: B.y}, d = new THREE.Vector3(B.x - q.x, (B.y - q.y) * .8, B.z - q.z); from.add(d); aimAt.add(d); if (s.on || s.boat) aimAt.y += (B.y - q.y) * .2 }
  const y = max(floorOf(from.x, from.z) + .15, from.y); from.y = y;
  const w = film.t, h = s.hand ?? .35;
  film.last = {p: from.clone(), a: aimAt.clone(), lens: mix(s.lens || 35, s.lensTo || s.lens || 35, k), sway: [h * .0038 * (sin(w * 1.13) + .5 * sin(w * 2.71 + 1)), h * .003 * (sin(w * .87 + 2) + .5 * sin(w * 2.29)), (s.roll || 0) + h * .0016 * sin(w * .7)]};
  put(film.last);
  return c
}
function put(o) {
  const c = film?.set?.camera || hub.camera;
  if (film?.set && c.aspect !== hub.camera.aspect) { c.aspect = hub.camera.aspect; c.updateProjectionMatrix() }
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
const ready = () => !hub.cinema.off && !film && !hub.police.stars && !(hub.craft && !hub.craft.kind.boat) && !hub.flight && !(hub.airborne && !hub.craft) && !hub.walker?.task && !hub.lost;
function play(sc, ctx) {
  if (!sc || !ready()) return false;
  try { return start(sc, ctx) } catch (error) { console.error('cinema', error); film && (film.ctx.done = null); close(); return false }
}
// A set is drawn by itself; until it is built, and once it is left, the city or
// the room the player is in.
function render() { view(); hub.post.draw(film.set.scene, film.set.camera, true) }
hub.cinema = {off: false, render, get set() { return film?.built && film.set }, get covers() { return !!film?.built && !film.back }, play, step, stop, get ready() { return ready() }, view: () => !!view(), Player, skip() { if (film) { film.phase = 'out'; film.skipped = true; silence() } }, cut,
  get on() { return !!film }, get film() { return film }, get actors() { return film && !film.set ? [...film.cast.values()].filter(p => !p.fig && !p.hidden).map(p => p.n) : [] }};
export { play, stop, Player, at };
