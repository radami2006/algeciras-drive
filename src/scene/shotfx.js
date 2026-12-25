import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { insideTown, overWater } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { nearest } from '../core/network.js';
import { atm } from './skystate.js';
import { scene } from './world.js';
import * as sound from './sfx.js';

// What a shot leaves behind: flash and its light, tracers, sparks, dust,
// blood, smoke, fire, brass and holes. Sparks, puffs, flames and tracers are
// all one batch of quads, so a firefight costs one draw call however big it
// gets. Every pool has a fixed size and is made and compiled at the start.
const {PI, sin, cos, min, max, hypot, random} = Math;
const CAP = 380, TRACERS = 22;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), U = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), E = new THREE.Euler();
let quads, A, light, flashes, brass, holes, cracks, warmFor = 3, cursor = 0, alive = 0, clinkAt = 0, clock = 0;
const bits = Array.from({length: CAP}, () => ({t: 1, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 0, fall: 0, s0: 0, s1: 0, r: 1, g: 1, b: 1, a: 1, add: 0, tile: 0, rot: 0, spin: 0, long: 0, wait: 0}));
const tracers = Array.from({length: TRACERS}, () => ({t: 0, dur: 1, k: 1, from: new THREE.Vector3(), to: new THREE.Vector3()}));

function art(w, draw) { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
// Four pictures in one: a woolly puff, a round glow, a splinter and a flame.
const atlas = () => art(256, g => {
  const disc = (x, y, r, a, hard = 0) => { const d = g.createRadialGradient(x, y, r * hard, x, y, r); d.addColorStop(0, 'rgba(255,255,255,' + a + ')'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
  disc(64, 64, 50, .5); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + 28 * Math.sqrt(i / 26); disc(64 + r * cos(a), 64 + r * sin(a), 15 + i * 7 % 11, .26) }
  disc(192, 64, 60, .55); disc(192, 64, 26, 1, .3);
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, 146); g.lineTo(92, 176); g.lineTo(76, 236); g.lineTo(34, 198); g.fill();
  g.save(); g.beginPath(); g.rect(128, 128, 128, 128); g.clip(); for (let i = 0; i < 16; i++) { const k = i / 15; disc(192 + 7 * sin(k * 7), 222 - 78 * k, 28 * (1 - k * .82), .42) } g.restore()
});
function build() {
  const geo = new THREE.InstancedBufferGeometry(), n = CAP + TRACERS;
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  A = {}; for (const [k, s] of [['iPos', 4], ['iDir', 4], ['iCol', 4], ['iMix', 2]]) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); A[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, A[k]) }
  light = {value: new THREE.Vector3(1, 1, 1)};
  quads = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: {map: {value: atlas()}, light, blaze: atm.blaze}, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    // iPos: where and how big. iDir: half a streak, and which picture.
    // iMix: how much it glows, and its turn.
    vertexShader: `attribute vec4 iPos,iDir,iCol; attribute vec2 iMix; uniform vec3 light; uniform vec4 blaze; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      void main(){
        vec4 eye=viewMatrix*vec4(iPos.xyz,1.); vec2 c=position.xy; float s=iPos.w;
        if(dot(iDir.xyz,iDir.xyz)>0.){
          vec3 along=(viewMatrix*vec4(iDir.xyz,0.)).xyz, side=cross(along,eye.xyz);
          s=max(s,-eye.z*.0011); eye.xyz+=along*c.y+side/max(length(side),1e-5)*c.x*s;
        } else { float a=cos(iMix.y),b=sin(iMix.y); eye.xy+=vec2(c.x*a-c.y*b,c.x*b+c.y*a)*s; }
        float tile=iDir.w; vUv=vec2((c.x*.5+.5)*.5+mod(tile,2.)*.5,(c.y*.5+.5)*.5+(tile<1.5?.5:0.));
        vec3 d=iPos.xyz-blaze.xyz; vec3 lit=light+vec3(1.,.66,.32)*blaze.w/(1.+dot(d,d)*.2);
        vAdd=iMix.x; vCol=vec4(iCol.rgb*mix(lit,vec3(1.),vAdd),iCol.a*mix(1.,smoothstep(.15,1.1,-eye.z),step(.3,s)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
      void main(){
        float a=texture2D(map,vUv).a*vCol.a; if(a<.004)discard;
        gl_FragColor=vec4(vCol.rgb,1.);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-vAdd));
      }`
  }));
  quads.frustumCulled = false; quads.renderOrder = 5; geo.instanceCount = 1; scene.add(quads);
  const star = art(128, (g, s) => {
    g.translate(s / 2, s / 2); const glow = g.createRadialGradient(0, 0, 0, 0, 0, s / 2); glow.addColorStop(0, 'rgba(255,252,232,1)'); glow.addColorStop(.16, 'rgba(255,222,140,.95)'); glow.addColorStop(.46, 'rgba(255,138,46,.3)'); glow.addColorStop(1, 'rgba(255,90,20,0)');
    g.fillStyle = glow; for (let i = 0; i < 7; i++) { g.rotate(2 * PI / 7 + .1 * (i % 2)); g.beginPath(); g.moveTo(-s * .07, 0); g.lineTo(0, -s * (i % 2 ? .28 : .48)); g.lineTo(s * .07, 0); g.fill() } g.beginPath(); g.arc(0, 0, s * .23, 0, 7); g.fill()
  });
  flashes = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: star, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false})); m.frustumCulled = false; m.renderOrder = 6; m.userData.t = 0; m.scale.setScalar(1e-4); scene.add(m); return m });
  brass = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0055, .0065, .026, 6), new THREE.MeshBasicMaterial({color: 0xffffff}), CASES); brass.frustumCulled = false;
  M.makeScale(0, 0, 0); for (let i = 0; i < CASES; i++) { brass.setMatrixAt(i, M); brass.setColorAt(i, BRASS) } scene.add(brass);
  holes = new Marks(70, art(64, (g, s) => {
    g.translate(s / 2, s / 2); const d = g.createRadialGradient(0, 0, 2, 0, 0, 26); d.addColorStop(0, 'rgba(14,12,11,1)'); d.addColorStop(.26, 'rgba(24,21,19,.95)'); d.addColorStop(.34, 'rgba(120,112,100,.55)'); d.addColorStop(1, 'rgba(120,112,100,0)'); g.fillStyle = d; g.fillRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = 'rgba(20,18,16,.7)'; for (let i = 0; i < 6; i++) { const a = i * 1.1 + .3; g.beginPath(); g.moveTo(cos(a) * 7, sin(a) * 7); g.lineTo(cos(a + .2) * (13 + i % 3 * 4), sin(a + .2) * (13 + i % 3 * 4)); g.stroke() }
  }));
  cracks = new Marks(24, art(128, (g, s) => {
    g.translate(s / 2, s / 2); g.fillStyle = 'rgba(238,247,248,.5)'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = 'rgba(8,12,14,.95)'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(240,248,250,.85)'; g.lineWidth = 1.4; for (let i = 0; i < 13; i++) { const a = i * 2 * PI / 13 + .2 * sin(i * 5), l = 26 + i * 13 % 34; g.beginPath(); g.moveTo(cos(a) * 6, sin(a) * 6); g.lineTo(cos(a + .08) * l * .5, sin(a + .08) * l * .5); g.lineTo(cos(a - .04) * l, sin(a - .04) * l); g.stroke() }
    g.lineWidth = 1; for (const r of [15, 27]) { g.beginPath(); for (let i = 0; i <= 13; i++) { const a = i * 2 * PI / 13, q = r * (1 + .15 * sin(i * 3)); g.lineTo(cos(a) * q, sin(a) * q) } g.stroke() }
  }))
}

// ---- loose bits ----
const C = new THREE.Color();
function bit(x, y, z, o) {
  let i = cursor, k = 0; while (k++ < CAP && (bits[i].t < bits[i].life)) i = (i + 1) % CAP;
  // All taken: the next of the short-lived ones makes room.
  if (k > CAP) for (k = 0; k < CAP && bits[i].life > 5; k++) i = (i + 1) % CAP;
  cursor = (i + 1) % CAP; const b = bits[i];
  b.t = -(o.wait || 0); b.life = o.life; b.x = x; b.y = y; b.z = z; b.vx = o.vx || 0; b.vy = o.vy || 0; b.vz = o.vz || 0; b.drag = o.drag || 0; b.fall = o.fall || 0; b.s0 = o.s0; b.s1 = o.s1 ?? o.s0;
  C.setHex(o.c); const k2 = o.glow || 1; b.r = C.r * k2; b.g = C.g * k2; b.b = C.b * k2; b.a = o.a ?? 1; b.add = o.add || 0; b.tile = o.tile || 0; b.rot = random() * 6.28; b.spin = (random() - .5) * (o.spin || 0); b.long = o.long || 0; if (b.tile === 3) b.rot = (random() - .5) * .5;
  return b
}
const wild = k => (random() - .5) * 2 * k;
// Sparks off along n, `k` of them.
function sparks(at, n, k, v = 5, c = 0xffc56a) {
  for (let i = 0; i < k; i++) { const s = v * (.35 + random()); bit(at.x, at.y, at.z, {life: .16 + random() * .28, vx: n.x * s + wild(s * .6), vy: n.y * s + wild(s * .5) + 1, vz: n.z * s + wild(s * .6), fall: 13, drag: 1.5, s0: .008, s1: .003, c, glow: 1.6, add: 1, tile: 1, long: .022}) }
}
function puff(at, n, c, size, life, a = .5, v = 1.2, o = {}) { bit(at.x, at.y, at.z, {life: life * (.8 + random() * .4), vx: n.x * v + wild(.25), vy: n.y * v + .25 + random() * .3, vz: n.z * v + wild(.25), drag: 3.2, s0: size * .25, s1: size, c, a, spin: 1.5, ...o}) }
function shards(at, n, c, k, v, size) { for (let i = 0; i < k; i++) { const s = v * (.3 + random()); bit(at.x, at.y, at.z, {life: .4 + random() * .4, vx: n.x * s + wild(s * .5), vy: n.y * s + wild(s * .4) + 1.2, vz: n.z * s + wild(s * .5), fall: 11, s0: size * (.5 + random()), c, a: .95, tile: 2, spin: 24}) } }
// The ground of a street, or earth and sand: decides what a round throws up.
function soil(x, z) { const r = nearest(x, z); return r && r.dist < r.s.w / 2 + 5 || insideTown(x, z) ? 'street' : 'earth' }
// A round lands: on what, where, facing which way and how hard (1: a pistol).
function strike(what, at, n, k = 1) {
  if (!quads) build();
  if (what === 'body') { for (let i = 0; i < 2; i++) puff(at, n, 0x7a1a12, .24 * k, .32, .7, 1.4); shards(at, n, 0x6e140e, 4, 2.6, .017); return }
  if (what === 'metal') { sparks(at, n, 5 + 3 * k | 0, 6); bit(at.x, at.y, at.z, {life: .07, s0: .16 * k, s1: .05, c: 0xffd890, glow: 1.4, add: 1, tile: 1}); return }
  if (what === 'glass') { shards(at, n, 0xcfe6e8, 10, 3.4, .022); puff(at, n, 0xe6f1f2, .34, .3, .5, .8); return }
  if (what === 'tyre') { puff(at, n, 0x3a3a3a, .35, .4, .5); puff(at, n, 0xc9c9c6, .5, .5, .3, 3); return }
  if (what === 'water') {
    for (let i = 0; i < 5; i++) bit(at.x, at.y, at.z, {life: .5 + random() * .25, vx: wild(.4), vy: 2.6 + random() * 3 * k, vz: wild(.4), fall: 9.8, s0: .05, s1: .17, c: 0xeaf5f6, a: .75}); puff(at, n, 0xe6f2f3, .8, .55, .45, .1); return
  }
  if (what === 'earth') { for (let i = 0; i < 3; i++) puff(at, n, i ? 0x9c8462 : 0x7d6748, .55 * k, .75, .6, 1.6 + i * 1.3); shards(at, n, 0x6d5a40, 5, 3.6, .02); return }
  // A wall or the street: a cough of dust, chips, now and then a spark.
  const wall = what === 'wall'; puff(at, n, wall ? 0xcabfac : 0x99958c, .5 * k, .6, .6, 1.7); puff(at, n, wall ? 0xdcd3c2 : 0xaaa69d, .34 * k, .9, .4, .7); shards(at, n, wall ? 0xb9ab95 : 0x6f6c67, 4, 3.2, .019); if (!wall || random() < .3) sparks(at, n, 3, 4)
}

// ---- flash, light and streaks ----
let glow = 0, glowFor = .06;
function shine(at, k, time = .06) { if (k < glow) return; const b = atm.blaze.value; b.x = at.x; b.y = at.y; b.z = at.z; glow = k; glowFor = time }
function flashAt(at, size, first = false) {
  if (!quads) build();
  const f = flashes.reduce((a, o) => o.userData.t < a.userData.t ? o : a);
  f.position.copy(at); f.scale.setScalar(size * (.8 + random() * .5)); f.material.rotation = random() * 7; f.material.depthTest = !first; f.userData.t = .05; f.userData.born = true; f.userData.mine = first; f.visible = true;
  shine(at, min(1.6, .5 + size * 1.6))
}
function streakAt(from, to, k = 1) {
  if (!quads) build();
  const s = tracers.reduce((a, o) => o.t < a.t ? o : a);
  s.from.copy(from); s.to.copy(to); s.k = k; s.born = true; s.dur = s.t = max(.035, min(.2, from.distanceTo(to) / 480))
}
// The flash at the muzzle of the first-person weapon goes along with it.
function followMuzzle(where) { if (flashes) for (const f of flashes) if (f.userData.t > 0 && f.userData.mine) where(f.position) }

// ---- brass ----
const CASES = 36, BRASS = new THREE.Color(0xb98a3c), SHELL = new THREE.Color(0xa3281c), cases = Array.from({length: CASES}, () => ({t: 9, rest: true, p: new THREE.Vector3(), v: new THREE.Vector3(), a: 0, s: 0, g: 0, k: 1}));
let caseAt = 0;
function eject(at, right, shell = false, k = 1) {
  if (!quads) build();
  const s = cases[caseAt]; brass.setColorAt(caseAt, shell ? SHELL : BRASS); brass.instanceColor.needsUpdate = true; caseAt = (caseAt + 1) % CASES;
  s.p.copy(at); s.v.copy(right).multiplyScalar(1.5 + random()); s.v.x += wild(.3); s.v.y += 1.7 + random() * .8; s.v.z += wild(.3);
  s.a = random() * 6; s.s = 9 + random() * 16; s.t = 0; s.rest = false; s.k = shell ? 2.1 : k; s.g = deckHeight(at.x + right.x * .6, at.z + right.z * .6, hub.walker?.track ?? null) + .008
}
function stepBrass(dt) {
  let moved = false;
  for (let i = 0; i < CASES; i++) {
    const s = cases[i]; if (s.t > 8) continue;
    s.t += dt; if (s.rest && s.t <= 8) continue; moved = true;
    if (s.t > 8) { brass.setMatrixAt(i, M.makeScale(0, 0, 0)); continue }
    s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.a += s.s * dt;
    if (s.p.y < s.g) { s.p.y = s.g; if (s.v.y < -1) { if (clock > clinkAt) { clinkAt = clock + .07; sound.located(s.p, () => sound.clink(({sand:.035,earth:.08,wood:.17,metal:.51})[hub.groundSound] ?? .3), 3, 25) } s.v.y *= -.35; s.v.x *= .5; s.v.z *= .5; s.s *= .5 } else { s.rest = true; s.a = PI / 2 } }
    M.makeRotationFromEuler(E.set(s.a, s.s, PI / 2)); M.scale(U.setScalar(s.k)); M.setPosition(s.p); brass.setMatrixAt(i, M)
  }
  brass.material.color.setRGB(light.value.x * .75, light.value.y * .75, light.value.z * .75);
  if (moved) brass.instanceMatrix.needsUpdate = true
}

// ---- holes ----
// The oldest gives way to the newest. One in a car is kept in the car's own
// axes and goes where it goes.
class Marks {
  constructor(cap, map) {
    this.cap = cap; this.at = 0; this.dents = new Map();
    const m = this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3}), cap);
    m.frustumCulled = false; M.makeScale(0, 0, 0); for (let i = 0; i < cap; i++) m.setMatrixAt(i, M); scene.add(m)
  }
  next() { const i = this.at; this.dents.delete(i); this.at = (i + 1) % this.cap; this.mesh.visible = true; return i }
  put(at, n, size) { Q.setFromUnitVectors(Z, n); M.compose(V.copy(at).addScaledVector(n, .012), Q, U.setScalar(size)); this.mesh.setMatrixAt(this.next(), M); this.mesh.instanceMatrix.needsUpdate = true }
  fix(c, h, size) {
    const n = V.set(0, 0, 0).setComponent(Math.abs(h.face) - 1, Math.sign(h.face)); Q.setFromUnitVectors(Z, n);
    const local = new THREE.Matrix4().compose(U.set(h.x, h.y, h.z).addScaledVector(n, .015), Q, new THREE.Vector3().setScalar(size)), i = this.next();
    this.dents.set(i, {c, local}); this.keep(i)
  }
  keep(i) { const d = this.dents.get(i); this.mesh.setMatrixAt(i, d.c.matrix ? M.multiplyMatrices(d.c.matrix, d.local) : M.makeScale(0, 0, 0)); this.mesh.instanceMatrix.needsUpdate = true }
  drop(i) { this.dents.get(i).c = {}; this.keep(i); this.dents.delete(i) }
  move(from, to) { for (const [i, d] of this.dents) if (d.c === from) { if (to) d.c = to; else this.drop(i) } }
  follow() {
    if (!this.dents.size) return;
    const parked = hub.parkedNear?.() || [];
    for (const [i, {c}] of this.dents) {
      const there = c.own ? c.skin === hub.carSkin : !c.dead && (hub.trafficCars.includes(c) || hub.police?.units.includes(c));
      if (there && c.matrix) this.keep(i); else if (c.own || !c.matrix || !parked.includes(c)) this.drop(i)
    }
  }
}
const hole = (at, n) => { if (!quads) build(); holes.put(at, n, .75 + random() * .5) };
function dent(c, h, glass) {
  if (!quads) build();
  if (c.own) { if (c.skin !== hub.carSkin) hub.marksMoved(c, null); c.skin = hub.carSkin }
  if (glass) cracks.fix(c, h, 1.7 + random() * .7); else holes.fix(c, h, .75 + random() * .3)
}
hub.marksMoved = (from, to) => { holes?.move(from, to); cracks?.move(from, to) };
// Sparks and bits of glass where two cars meet (traffic.js).
const UP = new THREE.Vector3(0, 1, 0);
hub.sparks = (x, y, z, k) => {
  if (!quads) build();
  V.set(x, y, z); sparks(V, UP, 4 + k * 12 | 0, 4 + 4 * k); if (k > .3) shards(V, UP, 0xcfe6e8, 6 * k | 0, 4, .022); puff(V, UP, 0x8f8b84, .6 + k, .5, .3)
};

// ---- fire on the ground and clouds of smoke ----
const fires = [], clouds = [];
// onBurn(x, z, y, R, dt) is told about each fire every frame (gunplay.js).
function burnAt(x, y, z) { if (!quads) build(); if (fires.length > 3) fires.shift(); const f = {x, y, z, t: 0, life: 9, R: 2.6, due: 0, bite: 0}; fires.push(f); for (let i = 0; i < 16; i++) flame(f, 1.5); for (let i = 0; i < 12; i++) { const a = random() * 6.28; bit(x, y + .2, z, {life: .5 + random() * .4, vx: cos(a) * 3.5, vy: 2 + random() * 2, vz: sin(a) * 3.5, fall: 10, s0: .10, s1: .04, c: 0xffa040, glow: 1.4, add: 1, tile: 1}) } }
function flame(f, k = 1) {
  const a = random() * 6.28, r = f.R * Math.sqrt(random()) * .92, edge = 1 - r / f.R * .55, fade = min(1, (f.life - f.t) / 2);
  bit(f.x + r * cos(a), f.y + .2 * edge * k, f.z + r * sin(a), {life: .45 + random() * .4, vy: .9 + 1.5 * edge * k, vx: wild(.2), vz: wild(.2), s0: (.55 + .5 * edge) * k * fade, s1: .16, c: random() < .3 ? 0xffb43a : 0xff6a12, glow: 1.25, a: .85, add: .6, tile: 3})
}
function smokeAt(x, y, z) {
  if (!quads) build(); if (clouds.length > 2) clouds.shift(); clouds.push({x, y, z, t: 0, life: 16, R: 0});
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 2.9 * Math.sqrt(i / 22); bit(x + .3 * cos(a), y + .4, z + .3 * sin(a), {wait: i * .05, life: 15 + random() * 2, vx: cos(a) * r * 1.7, vy: .5 + (i % 3) * .75, vz: sin(a) * r * 1.7, drag: 1.7, s0: .5, s1: 2.5 + random() * .6, c: i % 2 ? 0xc9ccca : 0xaeb3b2, a: .95, spin: .16}) }
}
// Does smoke stand between two points? Each cloud counts as a ball.
hub.smokeBetween = (ax, ay, az, bx, by, bz) => {
  for (const c of clouds) {
    if (c.R < 1) continue;
    const dx = bx - ax, dy = by - ay, dz = bz - az, k = max(0, min(1, ((c.x - ax) * dx + (c.y + 1.3 - ay) * dy + (c.z - az) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
    if (hypot(ax + dx * k - c.x, (ay + dy * k - c.y - 1.3) * 1.2, az + dz * k - c.z) < c.R) return true
  }
  return false
};
// The gun's own breath, and the fireworks of an explosion.
function breathe(at, d, k, first) { puff(at, d, 0xc9c6be, (first ? .16 : .5) * k, .5, first ? .22 : .32, first ? .7 : 1.6) }
function burst(x, y, z, R) {
  if (!quads) build(); const k = R / 8; V.set(x, y + .3, z);
  sparks(V, UP, 20, 15 * k + 4); shards(V, UP, 0x2c2a27, 12, 11 * k, .05);
  for (let i = 0; i < 7; i++) { const a = i * .9; bit(x + cos(a) * k, y + .6, z + sin(a) * k, {life: .3 + random() * .25, vx: cos(a) * 7 * k, vy: 2 + random() * 5 * k, vz: sin(a) * 7 * k, drag: 4, s0: 1.1 * k, s1: 2.6 * k, c: 0xff9a34, glow: 1.4, a: .85, add: .85}) }
  for (let i = 0; i < 8; i++) { const a = i * .785; bit(x + cos(a) * k, y + .5, z + sin(a) * k, {wait: .08, life: 1.5 + random(), vx: cos(a) * 5 * k, vy: 1.4 + random() * 2, vz: sin(a) * 5 * k, drag: 2.2, s0: 1.2 * k, s1: 3.6 * k, c: i % 2 ? 0x4a4640 : 0x6a655c, a: .7, spin: .8}) }
  shine({x, y: y + 1.5, z}, 3.2, .35)
}
const zaps = [];
// The two wires of the shock gun, with their crackle.
function wire(from, to, time) { zaps.push({from: from.clone(), to: to.clone(), t: time}); if (zaps.length > 3) zaps.shift() }

// ---- each frame ----
function step(dt, onBurn) {
  if (!quads) build();
  clock += dt;
  for (const f of flashes) { // Shown for one frame at least, however slow the frame.
    if (f.userData.born) f.userData.born = false; else if (f.userData.t > 0 ? (f.userData.t -= dt) <= 0 : !warmFor) f.visible = false }
  if (brass && caseAt >= 0) stepBrass(dt);
  holes.follow(); cracks.follow();
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i]; f.t += dt; if (f.t > f.life) { fires.splice(i, 1); continue }
    for (f.due += dt * 34; f.due > 1; f.due--) { flame(f); if (random() < .14) puff(U.set(f.x + wild(1.2), f.y + 1.3, f.z + wild(1.2)), UP, 0x3a3733, 1.5, 1.6, .35, 1.6, {drag: .8}) }
    shine({x: f.x, y: f.y + .9, z: f.z}, min(1, (f.life - f.t) / 2) * (.55 + .12 * sin(clock * 23) + .07 * sin(clock * 41)), .12); onBurn?.(f, dt)
  }
  for (let i = clouds.length - 1; i >= 0; i--) { const c = clouds[i]; c.t += dt; c.R = 3.4 * min(1, c.t / 1.6) * (c.t > c.life - 3 ? .5 : 1); if (c.t > c.life) clouds.splice(i, 1) }
  for (let i = zaps.length - 1; i >= 0; i--) {
    const z = zaps[i]; z.t -= dt; if (z.t <= 0) { zaps.splice(i, 1); continue }
    streakAt(z.from, z.to, -1); for (let k = 0; k < 2; k++) { V.lerpVectors(z.from, z.to, random()); bit(V.x, V.y, V.z, {life: .07, s0: .05, s1: .02, c: 0x9fd8ff, glow: 1.8, add: 1, tile: 1}) }
  }
  // The light of the shot dies away in two or three frames.
  if (glow > 0) { atm.blaze.value.w = glow * (.45 + .75 * atm.nightK.value); glow -= dt * max(.5, glow) / glowFor; if (glow <= .02) { glow = 0; atm.blaze.value.w = 0 } }
  const P = A.iPos.array, D = A.iDir.array, K = A.iCol.array, X = A.iMix.array; let n = 0;
  for (const b of bits) {
    if (b.t >= b.life) continue;
    b.t += dt; if (b.t < 0) continue; if (b.t >= b.life) continue;
    const drag = b.drag ? Math.exp(-b.drag * dt) : 1; b.vx *= drag; b.vz *= drag; b.vy = b.vy * drag - b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rot += b.spin * dt;
    const k = b.t / b.life, grown = b.s1 > b.s0 ? 1 - (1 - k) ** (b.life > 5 ? 9 : 2.4) : k, o = n * 4;
    P[o] = b.x; P[o + 1] = b.y; P[o + 2] = b.z; P[o + 3] = b.s0 + (b.s1 - b.s0) * grown; D[o] = b.vx * b.long; D[o + 1] = b.vy * b.long; D[o + 2] = b.vz * b.long; D[o + 3] = b.tile;
    K[o] = b.r; K[o + 1] = b.g; K[o + 2] = b.b; K[o + 3] = b.a * (b.life > 5 ? min(1, (1 - k) * 5) : b.tile === 2 ? 1 : 1 - k * k); X[n * 2] = b.add; X[n * 2 + 1] = b.rot; n++
  }
  for (const s of tracers) {
    if (s.t <= 0) continue;
    if (s.born) s.born = false; else s.t -= dt; const k = 1 - max(0, s.t) / s.dur, wireK = s.k < 0, a = wireK ? 0 : max(0, k - .22), b = wireK ? 1 : min(1, k + .16), o = n * 4; if (wireK) s.t = 0;
    V.lerpVectors(s.from, s.to, (a + b) / 2); U.subVectors(s.to, s.from).multiplyScalar((b - a) / 2); if (U.lengthSq() < .01) continue;
    P[o] = V.x; P[o + 1] = V.y; P[o + 2] = V.z; P[o + 3] = wireK ? .003 : .011 * s.k; D[o] = U.x; D[o + 1] = U.y; D[o + 2] = U.z; D[o + 3] = 1; K[o] = wireK ? .5 : 1.5; K[o + 1] = wireK ? .8 : 1.05; K[o + 2] = wireK ? 1.3 : .5; K[o + 3] = .9; X[n * 2] = wireK ? .6 : 1; X[n * 2 + 1] = 0; n++
  }
  alive = n; light.value.set(0, 0, 0).addScaledVector(atm.skyAmbient.value, 1.15).addScaledVector(atm.sunTint.value, .5);
  // The first frames draw one of each, unseen, so that nothing compiles later.
  if (warmFor) { warmFor--; if (!n) { P.fill(0, 0, 4); n = 1 } }
  else { holes.mesh.visible &&= holes.at > 0 || holes.mesh.userData.full; brass.visible = cases.some(s => s.t <= 8); cracks.mesh.visible &&= cracks.at > 0 || cracks.mesh.userData.full; for (const m of [holes, cracks]) if (m.at === m.cap - 1) m.mesh.userData.full = true }
  quads.visible = n > 0; quads.geometry.instanceCount = n;
  if (n) for (const k in A) { const a = A[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true }
}
// Whether anything is still in motion, so that the frame loop goes on.
const restless = () => alive > 0 || fires.length > 0 || clouds.length > 0 || zaps.length > 0 || cases.some(s => !s.rest && s.t < 8);

export { breathe, burnAt, burst, dent, eject, fires, flashAt, followMuzzle, hole, restless, shine, smokeAt, soil, sparks, step, streakAt, strike, wire };
