import * as THREE from 'three';
import { hub } from '../core/hub.js';

// Pooled tyre smoke sprites and skid-mark decals. Everything is created on
// first use and recycled; nothing is allocated while driving.
const SMOKE = 64, MARKS = 360;
let smoke, marks, ready = false, nextSmoke = 0, nextMark = 0, live = 0, acc = 0;
const markAge = new Float32Array(MARKS).fill(99), markData = new Float32Array(MARKS * 4);
const dummy = new THREE.Object3D();

function init() {
  ready = true;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  smoke = [];
  for (let i = 0; i < SMOKE; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xe6e6e6, opacity: 0 }));
    s.visible = false;
    s.userData = { age: 9, life: 1, vx: 0, vy: 0, vz: 0, size: 1 };
    hub.scene.add(s);
    smoke.push(s)
  }
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);
  marks = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0x0b0b0b, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), MARKS);
  marks.frustumCulled = false;
  marks.renderOrder = 1;
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, dummy.matrix);
  marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  marks.count = 0; marks.visible = false;
  hub.scene.add(marks)
}

function puff(px, py, pz, amount, big) {
  const s = smoke[nextSmoke++ % SMOKE], d = s.userData;
  d.age = 0;
  d.life = .9 + Math.random() * .7 + amount * .4;
  d.size = (big ? 1.4 : .9) + Math.random() * .6;
  d.vx = (Math.random() - .5) * 1.2;
  d.vy = .5 + Math.random() * .7;
  d.vz = (Math.random() - .5) * 1.2;
  d.o = Math.min(.8, .25 + amount * .5);
  s.position.set(px, py, pz);
  s.visible = true
}

function mark(px, py, pz, ang, len) {
  const i = nextMark++ % MARKS;
  markAge[i] = 0;
  markData.set([px, py, pz, ang], i * 4);
  dummy.position.set(px, py + .05, pz);
  dummy.rotation.set(0, -ang, 0);
  dummy.scale.set(.22, 1, Math.max(.3, len));
  dummy.updateMatrix();
  marks.setMatrixAt(i, dummy.matrix);
  marks.count = Math.min(nextMark, MARKS);
  marks.visible = true;
  marks.instanceMatrix.addUpdateRange(i * 16, 16);
  marks.instanceMatrix.needsUpdate = true
}

// wheelsAt: list of [x, z] rear tyre positions. amount 0..1.
function tyreEffects(dt, wheelsAt, y, ang, amount, len, burnout) {
  if (!ready) { if (!amount || !hub.scene) return; init() }
  if (amount > .05) {
    acc += dt * (14 + amount * 26);
    while (acc >= 1) {
      acc -= 1;
      for (const [wx, wz] of wheelsAt) {
        if (Math.random() < .6) puff(wx, y + .15, wz, amount, burnout);
      }
    }
    if (!burnout || Math.random() < .5) for (const [wx, wz] of wheelsAt) mark(wx, y, wz, ang, len)
  }
  live = 0;
  for (const s of smoke) {
    const d = s.userData;
    if (!s.visible) continue;
    d.age += dt;
    if (d.age >= d.life) { s.visible = false; s.material.opacity = 0; continue }
    live++;
    const k = d.age / d.life;
    s.position.x += d.vx * dt; s.position.y += d.vy * dt; s.position.z += d.vz * dt;
    s.scale.setScalar(d.size * (1 + k * 3.2));
    s.material.opacity = d.o * (1 - k) * (1 - k)
  }
  let from = MARKS, to = 0, left = false;
  const rows = marks.instanceMatrix.array;
  for (let i = 0; i < MARKS; i++) {
    if (markAge[i] > 40) continue;
    markAge[i] += dt; left = true;
    if (markAge[i] > 14) {
      // Narrower and narrower: only the first column of the matrix changes.
      const f = .22 * Math.max(0, 1 - (markAge[i] - 14) / 26), a = markData[i * 4 + 3];
      rows[i * 16] = f * Math.cos(a); rows[i * 16 + 2] = f * Math.sin(a);
      from = Math.min(from, i); to = i
    }
  }
  marks.visible = left;
  if (from <= to) { marks.instanceMatrix.addUpdateRange(from * 16, (to - from + 1) * 16); marks.instanceMatrix.needsUpdate = true }
}

const effectsLive = () => live > 0;
(hub.spares ||= []).push(() => { if (!ready) init() });
export { tyreEffects, effectsLive };
