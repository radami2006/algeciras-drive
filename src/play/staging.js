import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { streetKinds } from '../vehicle/kinds.js';
import { trafficCars } from '../scene/traffic.js';
import { sunUniforms } from '../scene/daylight.js';
import { archetypes, dress } from '../scene/people.js';
import { clink } from '../scene/sfx.js';

// Things the missions put on stage: what a lookout can see, a flock of
// flamingos, the string of cans, and cars that drive a route of their own.
const {hypot, sin, cos, PI, min, max, abs, atan2} = Math;
const wrap = a => atan2(sin(a), cos(a));

// The scene has no lamps of its own: small props take the light of the day here.
const matte = (shine = 0) => new THREE.ShaderMaterial({
  uniforms: {paint: {value: new THREE.Color(0xffffff)}, sunTint: sunUniforms.sunTint, skyAmbient: sunUniforms.skyAmbient, sunVec: sunUniforms.sunVec},
  vertexShader: `varying vec3 c,n,w;uniform vec3 paint;
    void main(){
      mat4 M=modelMatrix;c=paint;
      #ifdef USE_INSTANCING
        M=M*instanceMatrix;
      #endif
      #ifdef USE_INSTANCING_COLOR
        c*=instanceColor;
      #endif
      n=mat3(M)*normal;w=(M*vec4(position,1.)).xyz-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);
    }`,
  fragmentShader: `uniform vec3 sunTint,skyAmbient,sunVec;varying vec3 c,n,w;
    void main(){
      vec3 N=normalize(n),S=normalize(sunVec);
      float gloss=pow(max(0.,dot(reflect(normalize(w),N),S)),24.)*${shine.toFixed(2)};
      gl_FragColor=vec4(c*(skyAmbient*(.9+.25*N.y)+sunTint*max(0.,dot(N,S))*.8)+sunTint*gloss,1.);
      #include <colorspace_fragment>
    }`
});
const painted = (c, shine) => { const m = matte(shine); m.uniforms.paint.value.set(c); return m };

// ---- lookouts ----
// Each one sees a fan in front of him; crouching halves how far.
const WIDE = .62;
class Eyes {
  constructor(scene) { this.scene = scene; this.fans = []; this.list = [] }
  set(list) {
    this.list = list;
    while (this.fans.length < list.length) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1, 18, PI / 2 - WIDE, WIDE * 2).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({color: 0xffd25e, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, fog: false}));
      m.renderOrder = 4; m.visible = false; this.scene.add(m); this.fans.push(m)
    }
    this.fans.forEach((m, i) => { m.visible = i < list.length })
  }
  // How fast suspicion grows (per second) with the player at p.
  look(p) {
    let rate = 0;
    const deep = p.water !== null && p.water !== undefined ? p.act === 'dive' ? .12 : .6 : 1;
    this.list.forEach((n, i) => {
      const reach = n.eye.reach * deep * (p.crouch ? .55 : 1), dx = p.x - n.x, dz = p.z - n.z, d = hypot(dx, dz), m = this.fans[i];
      const seen = d < reach && (d < 2.2 || abs(wrap(atan2(dx, dz) - n.h)) < WIDE) && this.clear(n, p, d);
      if (seen) rate = max(rate, .35 + 1.3 * (1 - d / reach));
      m.position.set(n.x, n.y + .25, n.z); m.rotation.y = n.h + PI; m.scale.set(reach, 1, reach);
      m.material.color.setHex(seen ? 0xff5a3c : 0xffd25e); m.material.opacity = seen ? .34 : .2
    });
    return rate
  }
  clear(n, p, d) {
    for (let t = 2; t < d; t += 2) { const x = n.x + (p.x - n.x) * t / d, z = n.z + (p.z - n.z) * t / d; if (insideBuilding(x, z, n.y + 1.4)) return false }
    return true
  }
}

// ---- flamingos ----
const PER = 9;
class Flock {
  constructor(scene) { this.scene = scene; this.groups = []; this.key = null }
  build() {
    const parts = [], pink = new THREE.Color(0xf0a3a0), dark = new THREE.Color(0x2b2226), leg = new THREE.Color(0xd9787c);
    const add = (g, c) => { const n = g.toNonIndexed(), k = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < k.length; i += 3) c.toArray(k, i); parts.push([n.attributes.position.array, n.attributes.normal.array, k]) };
    add(new THREE.SphereGeometry(.2, 7, 5).scale(.8, .75, 1.5).translate(0, .92, 0), pink);
    add(new THREE.ConeGeometry(.12, .3, 5).rotateX(PI / 2).translate(0, .9, .38), pink);
    add(new THREE.CylinderGeometry(.03, .045, .5, 5).rotateX(-.35).translate(0, 1.2, -.33), pink);
    add(new THREE.CylinderGeometry(.03, .03, .26, 5).rotateX(1.0).translate(0, 1.46, -.5), pink);
    add(new THREE.SphereGeometry(.065, 6, 4).translate(0, 1.5, -.62), pink);
    add(new THREE.ConeGeometry(.032, .17, 5).rotateX(PI + .5).translate(0, 1.41, -.7), dark);
    for (const s of [-.05, .05]) add(new THREE.CylinderGeometry(.013, .013, .8, 4).translate(s, .4, .02), leg);
    const join = i => { const out = new Float32Array(parts.reduce((n, p) => n + p[i].length, 0)); let o = 0; for (const p of parts) { out.set(p[i], o); o += p[i].length } return new THREE.BufferAttribute(out, 3) };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', join(0)); g.setAttribute('normal', join(1)); g.setAttribute('color', join(2));
    this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: {sunTint: sunUniforms.sunTint, skyAmbient: sunUniforms.skyAmbient, sunVec: sunUniforms.sunVec},
      vertexShader: 'attribute vec3 color;varying vec3 c,n;void main(){c=color;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform vec3 sunTint,skyAmbient,sunVec;varying vec3 c,n;void main(){gl_FragColor=vec4(c*c*(skyAmbient*(.9+.2*n.y)+sunTint*max(0.,dot(normalize(n),normalize(sunVec)))*.8),1.);\n#include <colorspace_fragment>\n}'
    }), PER * 4);
    this.mesh.frustumCulled = false; this.scene.add(this.mesh)
  }
  // spots: [[x, z], ...]
  set(spots) {
    if (spots === this.key) return;
    this.key = spots; this.groups = [];
    if (this.mesh) this.mesh.visible = !!spots;
    if (!spots) return;
    if (!this.mesh) this.build();
    this.mesh.visible = true;
    this.groups = spots.slice(0, 4).map(([x, z]) => ({x, z, t: -1, birds: Array.from({length: PER}, (_, i) => ({x: x + cos(i * 2.4) * (1 + i * .55), z: z + sin(i * 2.4) * (1 + i * .55), a: Math.random() * 6.28, s: .9 + Math.random() * .2, k: Math.random() * 6}))}))
  }
  // Moves them; true when the player has just frightened a group.
  step(dt, p, loud) {
    let scared = false, i = 0;
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const g of this.groups) {
      if (g.t < 0 && hypot(g.x - p.x, g.z - p.z) < (loud ? 17 : 6.5)) { g.t = 0; g.a = atan2(g.x - p.x, g.z - p.z); scared = true }
      if (g.t >= 0) g.t += dt;
      for (const b of g.birds) {
        const t = max(0, g.t - b.k * .08), y = max(0, elevation(b.x, b.z));
        if (g.t < 0) { e.set(0, b.a + .3 * sin(hub.clock?.hour * 900 + b.k), 0); v.set(b.x, y - .1, b.z); s.setScalar(b.s) }
        else { e.set(-.5, g.a + PI, .5 * sin(t * 14 + b.k)); v.set(b.x + sin(g.a) * t * 8, y + t * 3.4, b.z + cos(g.a) * t * 8); s.setScalar(t > 14 ? 0 : b.s) }
        this.mesh.setMatrixAt(i++, m.compose(v, q.setFromEuler(e), s))
      }
    }
    if (this.mesh) { this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true }
    return scared
  }
}

// ---- cans on a string ----
class Cans {
  constructor(scene) { this.scene = scene; this.want = false; this.clinkT = 0; this.at = [] }
  on(yes) {
    this.want = yes;
    if (yes && !this.mesh) {
      const g = new THREE.CylinderGeometry(.045, .045, .12, 10).rotateZ(PI / 2);
      this.mesh = new THREE.InstancedMesh(g, matte(.5), 7);
      [0xb8bec4, 0xc0392b, 0xd8a62a, 0x2f7d6b, 0xb8bec4, 0x2d5c9e, 0xc96a2e].forEach((c, i) => this.mesh.setColorAt(i, new THREE.Color(c)));
      this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(24), 3)), new THREE.LineBasicMaterial({color: 0xd9cfb8}));
      for (const m of [this.mesh, this.line]) { m.frustumCulled = false; this.scene.add(m) }
    }
    if (this.mesh) this.mesh.visible = this.line.visible = yes && !!hub.walker;
    if (!yes) this.at = []
  }
  step(dt) {
    const p = hub.walker;
    if (!this.want) return;
    this.mesh.visible = this.line.visible = !!p;
    if (!p) return;
    if (!this.at.length || hypot(this.at[0].x - p.x, this.at[0].z - p.z) > 8) this.at = Array.from({length: 7}, (_, i) => ({x: p.x - sin(p.heading ?? 0) * (1 + i * .3), z: p.z + cos(p.heading ?? 0) * (1 + i * .3), r: i}));
    const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), L = this.line.geometry.attributes.position;
    let from = p, gap = .95, moved = 0;
    L.setXYZ(0, p.x, (p.y ?? elevation(p.x, p.z)) + .85, p.z);
    this.at.forEach((c, i) => {
      const dx = from.x - c.x, dz = from.z - c.z, d = hypot(dx, dz);
      if (d > gap) { const k = (d - gap) / d; c.x += dx * k; c.z += dz * k; c.r += (d - gap) * 16; moved = max(moved, (d - gap) / max(dt, .001)) }
      const y = hub.standHeight(c.x, c.z, elevation(c.x, c.z)) + .05 + abs(sin(c.r * .7)) * .03;
      e.set(c.r, atan2(dx, dz) + .4 * sin(c.r * .4), 0, 'YXZ');
      this.mesh.setMatrixAt(i, m.compose(v.set(c.x, y, c.z), q.setFromEuler(e), one));
      L.setXYZ(i + 1, c.x, y, c.z);
      from = c; gap = .3
    });
    this.mesh.instanceMatrix.needsUpdate = L.needsUpdate = true;
    this.clinkT -= dt;
    if (moved > .6 && this.clinkT <= 0) { clink(min(1, moved / 5)); this.clinkT = .07 + Math.random() * .16 }
  }
}

// ---- cars on a route ----
// Sends a car of the traffic along path [{x, z}, ...] at speed v; done() at the end.
function sendOff(c, path, v, done) {
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  const total = at.at(-1), spot = s => {
    s = max(0, min(total - .01, s));
    let i = 1; while (i < at.length - 1 && at[i] < s) i++;
    const a = path[i - 1], b = path[i], d = at[i] - at[i - 1] || 1, k = (s - at[i - 1]) / d, fx = (b.x - a.x) / d, fz = (b.z - a.z) / d;
    // Keeps to the right-hand lane.
    return {x: a.x + (b.x - a.x) * k - fz * 1.9, z: a.z + (b.z - a.z) * k + fx * 1.9}
  };
  let s = 0, waited = 0;
  c.knocked = 0; c.loose = false; c.v = 0; c.vx = c.vz = c.spin = 0; c.pitch = c.roll = 0;
  c.left = () => total - s; c.gone = () => s;
  c.guide = (c, dt) => {
    const near = spot(s + 5), far = spot(s + 16), here = spot(s);
    const bend = abs(wrap(atan2(far.x - near.x, -(far.z - near.z)) - c.a));
    let top = min(v, max(4.5, v * (1.15 - bend * .85)), Math.sqrt(5 * max(0, total - s)) + .4);
    // Waits for whoever is stopped in front, then edges past.
    const fx = sin(c.a), fz = -cos(c.a), block = (o, r) => { const dx = o.x - c.x, dz = o.z - c.z, along = dx * fx + dz * fz; return along > 0 && along < r && abs(dx * fz - dz * fx) < 1.8 };
    const stop = !hub.walker && block(hub, 8.5) || hub.walker && block(hub.walker, 7) || trafficCars.some(o => o !== c && abs(o.x - c.x) < 10 && abs(o.z - c.z) < 10 && block(o, 8.5));
    if (stop && waited < 3) { top = 0; waited += dt } else if (!stop) waited = max(0, waited - dt);
    const before = c.v;
    c.v += max(-9 * dt, min(3 * dt, top - c.v));
    s += c.v * dt;
    const p = spot(s), keep = Math.exp(-dt * 2.5), ox = c.x + fx * c.v * dt - p.x, oz = c.z + fz * c.v * dt - p.z;
    c.x = p.x + ox * keep; c.z = p.z + oz * keep;
    const turn = c.v > .3 ? wrap(atan2(near.x - c.x, -(near.z - c.z)) - c.a) * min(1, dt * 5) : 0;
    c.a += turn;
    c.drive.x -= c.v * dt / streetKinds[c.kind].shape.r;
    c.drive.y += (max(-.5, min(.5, -turn / dt * 2.6 / max(2, c.v))) - c.drive.y) * min(1, dt * 7);
    c.drive.z = c.v < before - .02 || c.v < .3 ? 1 : 0;
    if (hypot(here.x - c.x, here.z - c.z) > 30) { c.x = p.x; c.z = p.z }
    if (s >= total - .6) { c.guide = null; c.loose = true; c.knocked = 1e9; c.v = 0; done?.(c) }
  };
  return c
}

// ---- the people of the story ----
const COLOURS = {Nerea: '#e6a92f', Saúl: '#8fd0b4', Encarna: '#e9a08a', Curro: '#9cc6e0', Toñi: '#d6b3e0', Grillo: '#c9dd6b', Chano: '#e3c39a', Cotán: '#e58f8f', Medrano: '#e0b8c8', Rovira: '#a9b8ff', Quiroga: '#a8d8a0', 'Quiroga joven': '#a8d8a0', Samira: '#f0c987', Tessa: '#b0d4e8', Quini: '#c7a9a0', Dani: '#7fd8e0', Loli: '#f0b8b0',
  Patrón: '#b8b0a0', 'El de la lancha': '#b8b0a0', Agente: '#b9c7a0', Matón: '#d9a59a', Recadero: '#c7a9a0', Vigilante: '#b8b0a0', Tendero: '#c9b38a', Radio: '#cfd8d6', Señora: '#d8b8c8'};
const LOOKS = {
  // Saúl: green windbreaker, dark curls and a backpack. Curro: cap and stoop.
  'Saúl': {kind: 'student', skin: 0xd49a72, top: 0x3f7a52, bottom: 0x23262d, hair: 0x1d1512, face: 1, tall: 1.02, wide: .97, idle: true},
  Curro: {kind: 'flatcap', skin: 0xbf8259, top: 0x3e4f5c, bottom: 0x3d5a3e, hair: 0xb8b4ad, face: 2, tall: .97, wide: 1.05},
  Nerea: {kind: 'nerea', skin: 0xcf9470, top: 0xdba32c, bottom: 0x1d5968, hair: 0x2b1a15, face: 0, tall: .97, wide: .95, idle: true},
  Encarna: {kind: 'office', skin: 0xd3a07c, top: 0x7a5c86, bottom: 0x39435a, hair: 0x9b958d, face: 3, tall: .93, wide: 1.08, idle: true},
  Toñi: {kind: 'dockworker', skin: 0xc88d68, top: 0x3c5a78, bottom: 0x27384e, hair: 0x3a241a, face: 4, tall: .98, wide: 1, idle: true},
  Grillo: {kind: 'jacket', skin: 0xcb9068, top: 0x6a2f2c, bottom: 0x23262d, hair: 0x241813, face: 6, tall: .95, wide: .93, idle: true},
  Quini: {kind: 'jacket', skin: 0xb97f58, top: 0x2b3036, bottom: 0x4b4a48, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.06},
  // Cotán, who sells used cars: fifty, a dark coat and good shoes. And his men.
  Cotán: {kind: 'jacket', skin: 0xd3a07c, top: 0x23272f, bottom: 0x2d3138, hair: 0x8a857c, face: 7, tall: .99, wide: 1.08, idle: true},
  Matón: {kind: 'jacket', skin: 0xb97f58, top: 0x2b3036, bottom: 0x23262d, hair: 0x15110f, face: 5, tall: 1.04, wide: 1.08},
  Recadero: {kind: 'jacket', skin: 0xcb9068, top: 0x4a4238, bottom: 0x2f3a4a, hair: 0x241813, face: 1, tall: .98, wide: .98},
  Agente: {kind: 'agente', skin: 0xc88d68, top: 0x55613f, bottom: 0x3f4a30, hair: 0x241813, face: 1, tall: 1.02, wide: 1.02},
  Agente2: {kind: 'agente', skin: 0xb97f58, top: 0x55613f, bottom: 0x3f4a30, hair: 0x15110f, face: 5, tall: 1, wide: 1.04},
  Vigilante: {kind: 'jacket', skin: 0xc88d68, top: 0x2f3d56, bottom: 0x23262d, hair: 0x241813, face: 6, tall: 1, wide: 1.06},
  Vigía: {kind: 'jacket', skin: 0xb97f58, top: 0x33475c, bottom: 0x23262d, hair: 0x15110f, face: 1, tall: 1, wide: 1.02},
  Vigía2: {kind: 'jacket', skin: 0xcb9068, top: 0x54604a, bottom: 0x2f4a70, hair: 0x241813, face: 7, tall: .98, wide: 1.05},
  // Medrano, hotels: linen jacket. Rovira, plain clothes. Quiroga, Civil Guard.
  Medrano: {kind: 'jacket', skin: 0xd8a680, top: 0xc9b896, bottom: 0x3a4658, hair: 0x5a4a3a, face: 7, tall: 1.01, wide: 1.12, idle: true},
  Rovira: {kind: 'jacket', skin: 0xc88d68, top: 0x5a5148, bottom: 0x2f3138, hair: 0x8a857c, face: 5, tall: 1.02, wide: 1.06, idle: true},
  Quiroga: {kind: 'agente', skin: 0xcf9470, top: 0x55613f, bottom: 0x3f4a30, hair: 0x3a241a, face: 0, tall: .97, wide: .97, idle: true},
  Samira: {kind: 'office', skin: 0xb98560, top: 0x2f5f6a, bottom: 0x2b3036, hair: 0x1d1512, face: 4, tall: .97, wide: 1, idle: true},
  Tessa: {kind: 'office', skin: 0xe0b594, top: 0xd8d4c8, bottom: 0x23262d, hair: 0x8a4a2a, face: 0, tall: .98, wide: .94, idle: true},
  Loli: {kind: 'trolley', skin: 0xcf9470, top: 0x3a3d42, bottom: 0x23262d, hair: 0x5b3522, face: 3, tall: .92, wide: 1.1, idle: true},
  Dani: {kind: 'student', skin: 0xcb8f68, top: 0xc8542f, bottom: 0x2f4a70, hair: 0x1d1512, face: 1, tall: 1.04, wide: 1, idle: true},
  Patrón: {kind: 'jacket', skin: 0xb97f58, top: 0x33475c, bottom: 0x3a3d42, hair: 0x15110f, face: 5, tall: 1.02, wide: 1.08},
  Patrón2: {kind: 'jacket', skin: 0xcb9068, top: 0x54604a, bottom: 0x23262d, hair: 0x241813, face: 7, tall: .98, wide: 1.04},
  'El de la lancha': {kind: 'jacket', skin: 0xb97f58, top: 0x2b3036, bottom: 0x4b4a48, hair: 0x15110f, face: 5, tall: 1.05, wide: 1.1},
  Tendero: {kind: 'flatcap', skin: 0xc88d68, top: 0x6d5640, bottom: 0x3d4a3e, hair: 0xb8b4ad, face: 7, tall: .98, wide: 1.12},
  // Men and women of the docks who wait for a name on a list.
  Peón: {kind: 'dockworker', skin: 0xb97f58, top: 0xa8552f, bottom: 0x3a3d42, hair: 0x15110f, face: 5, tall: 1.03, wide: 1.05},
  Peón2: {kind: 'dockworker', skin: 0xd3a07c, top: 0x4b5a4a, bottom: 0x27384e, hair: 0x8a857c, face: 7, tall: .98, wide: 1.06},
  Peón3: {kind: 'jacket', skin: 0xc88d68, top: 0x4a4238, bottom: 0x2f4a70, hair: 0x241813, face: 1, tall: 1, wide: 1},
  // The watchmaker: sixty, a good jumper, always on time.
  Chano: {kind: 'jacket', skin: 0xc88d68, top: 0x5a3f4a, bottom: 0x3a3d42, hair: 0xc4beb4, face: 2, tall: .98, wide: 1.03, idle: true}
};
// Two acts may have the same person: whoever came first stays.
// People of one act only: addLooks({Paco: {colour: '#c9b38a', kind: 'flatcap', skin, top, bottom, hair, face, tall, wide}}).
function addLooks(list) { for (const [who, {colour, ...look}] of Object.entries(list)) { if (LOOKS[who]) { console.info('look already there: ' + who); continue } LOOKS[who] = look; if (colour) COLOURS[who] = colour } }
// Someone of the story, dressed: a figure of the crowd (scene/people.js).
function person(who) {
  const o = LOOKS[who], n = {who, x: 0, z: 0, y: 0, h: 0, v: 0, fall: 0, air: 0, phase: 0};
  dress(n, archetypes.findIndex(a => a.name === o.kind));
  Object.assign(n.look, {skin: o.skin, top: o.top, bottom: o.bottom, hair: o.hair, face: o.face});
  n.gait[3] = o.face; n.tall = o.tall; n.wide = o.wide;
  if (o.idle) n.armR = [.04, .07, .2, 1];
  return n
}
// ---- things carried or chased: a stack of crates, a balloon, a can ----
class Toy {
  constructor(scene) { this.scene = scene; this.made = {}; this.on = null }
  build(kind) {
    const g = new THREE.Group(), add = (geo, c, shine) => { const m = new THREE.Mesh(geo, painted(c, shine)); m.frustumCulled = false; g.add(m) };
    if (kind === 'crates') for (let i = 0; i < 4; i++) {
      const y = i * .235;
      for (const s of [-1, 1]) for (const h of [.05, .15]) { add(new THREE.BoxGeometry(.52, .07, .02).translate(0, y + h, s * .19), 0xb98d56); add(new THREE.BoxGeometry(.02, .07, .38).translate(s * .26, y + h, 0), 0xa87d49) }
      add(new THREE.BoxGeometry(.5, .02, .37).translate(0, y + .01, 0), 0x94703f);
      for (const [x, z] of [[-.13, -.07], [.12, -.08], [0, .08]]) add(new THREE.SphereGeometry(.105, 9, 7).scale(1.15, 1, 1).translate(x, y + .13, z), 0xc9b23c)
    }
    if (kind === 'balloon') {
      add(new THREE.SphereGeometry(.24, 12, 9).scale(.72, .8, 1.5), 0x2f86b8, .7);
      add(new THREE.ConeGeometry(.09, .3, 8).rotateX(PI / 2).translate(0, -.03, .45), 0x2f86b8, .7);
      add(new THREE.ConeGeometry(.11, .26, 5).rotateX(-.5).translate(0, .24, -.05), 0x25709c, .5);
      add(new THREE.ConeGeometry(.17, .28, 4).scale(1, 1, .4).rotateX(-PI / 2).translate(0, .02, -.45), 0x25709c, .5);
      add(new THREE.SphereGeometry(.13, 8, 6).scale(.9, .6, 1.8).translate(0, -.11, .08), 0xdfeaf0, .6);
      add(new THREE.CylinderGeometry(.006, .006, 1.3, 4).translate(0, -.8, 0), 0xe9e2cf)
    }
    if (kind === 'can') { add(new THREE.CylinderGeometry(.05, .05, .13, 12).rotateZ(PI / 2), 0xc0392b, .5); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.046, .046, .006, 12).rotateZ(PI / 2).translate(s * .066, 0, 0), 0xc9ced2, .7) }
    g.visible = false; this.scene.add(g); return g
  }
  show(kind) { if (kind === this.on) return; hub.toting = kind === 'crates'; if (this.on) this.made[this.on].visible = false; this.on = kind; if (kind) (this.made[kind] ??= this.build(kind)).visible = true }
  put(x, y, z, a = 0, lean = 0, roll = 0) { const g = this.made[this.on]; g.position.set(x, y, z); g.rotation.set(roll, a, lean, 'YXZ') }
}
export { Eyes, Flock, Cans, Toy, sendOff, painted, person, addLooks, COLOURS };
