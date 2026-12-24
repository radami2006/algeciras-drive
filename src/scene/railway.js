import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, segments, sin } from '../core/network.js';
import { solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, quad, scene } from './world.js';
import { roadGap, site } from '../districts/campo.js';
import { OPEN, bed, line, railAt } from '../roads/accesosur.js';
import { sfxContext } from '../vehicle/engine.js';
import { sunUniforms } from './daylight.js';
import { tone } from './sfx.js';
import './trainbodies.js';
import { craftModel } from './craftmodels.js';

// The railway of the port: ballast and sleepers in the cutting, flush rails
// in the paving after it, the mouth of the tunnel, the level crossings and a
// container train that comes and goes. The way the train moves is a plain
// function of time, so it costs nothing when nobody is near.
const LENGTH = line.at(-1).s, GAUGE = .834, ZONE = 60;
const rails = line.map(p => { const g = elevation(p.x, p.z) + .07, b = bed(min(p.s, OPEN)) + .42, t = max(0, min(1, (p.s - OPEN + 24) / 48)); return b * (1 - t) + g * t });
for (let k = 0; k < 4; k++) for (let i = 1; i < rails.length - 1; i++) if (line[i].s > OPEN - 40) rails[i] = max(elevation(line[i].x, line[i].z) + .05, (rails[i - 1] + 2 * rails[i] + rails[i + 1]) / 4);
const topAt = s => { const i = max(0, min(rails.length - 2, floor(s / 4))), t = max(0, min(1, (s - line[i].s) / 4)); return rails[i] + (rails[i + 1] - rails[i]) * t };
const P = (i, r, y) => { const q = railAt(line[i].s), a = railAt(max(0, line[i].s - 2)), n = hypot(q.dx + a.dx, q.dz + a.dz) || 1; return [line[i].x - (q.dz + a.dz) / n * r, rails[i] + y, line[i].z + (q.dx + a.dx) / n * r] };
const strip = (i, r, y, R, Y, c) => quad(P(i, r, y), P(i + 1, r, y), P(i + 1, R, Y), P(i, R, Y), c);

for (let i = 0; i < line.length - 1; i++) site(line[i].x, line[i].z, () => {
  const loose = line[i].s < OPEN + 4;
  for (const r of [-GAUGE, GAUGE]) {
    strip(i, r - .036, .006, r + .036, .006, 0xa9adab);
    if (loose && !low) for (const o of [-.036, .036]) strip(i, r + o, -.16, r + o, .006, 0x6b4f40)
    else if (!loose && !low) strip(i, r + (r < 0 ? .04 : -.04), .002, r + (r < 0 ? .1 : -.1), .002, 0x35373a)
  }
  if (!loose) return;
  strip(i, -1.7, -.16, 1.7, -.16, 0x8a8072);
  for (const s of [-1, 1]) strip(i, s * 1.7, -.16, s * 2.75, -.62, 0x7d7467);
  const a = atan2(line[i + 1].z - line[i].z, line[i + 1].x - line[i].x), n = low ? 3 : 6;
  for (let k = 0; k < n; k++) { const q = railAt(line[i].s + (k + .5) * 4 / n); box(q.x, topAt(line[i].s + (k + .5) * 4 / n) - .2, q.z, .26, .11, 2.6, 0xb2aca0, a) }
});
// Mouth of the tunnel: a concrete frame in the bank, black inside.
{
  const q = railAt(0), a = atan2(q.dz, q.dx), y = rails[0] - .5, at = (u, r) => [q.x + q.dx * u - q.dz * r, q.z + q.dz * u + q.dx * r];
  site(q.x, q.z, () => {
    const wall = (u, r, w, h, d, Y, c) => { const p = at(u, r); box(p[0], Y, p[1], d, h, w, c, a) };
    for (const s of [-1, 1]) { wall(1, s * 3.9, 2.2, 6.4, 6, y - .4, 0xaaa79d); wall(4, s * 5.4, 1, 3.4, 9, y - .4, 0x9f9c92) }
    wall(1, 0, 10, 1.5, 6, y + 6, 0xb6b3a9); wall(1.1, 0, 10.6, .3, 6.4, y + 7.5, 0xcfccc1);
    const A = at(1.2, -2.8), B = at(1.2, 2.8);
    quad([A[0], y - .4, A[1]], [B[0], y - .4, B[1]], [B[0], y + 6, B[1]], [A[0], y + 6, A[1]], 0x0d0f10)
  });
  for (const s of [-1, 1]) for (const u of [0, 3, 6]) { const p = at(u, s * 4.6); solidCircle(p[0], p[1], 1.3) }
  // Buffer stop at the far end.
  const e = railAt(LENGTH - .1), b = atan2(e.dz, e.dx);
  site(e.x, e.z, () => { const Y = rails.at(-1); box(e.x, Y, e.z, .5, 1.3, 2.6, 0xb23a2c, b); box(e.x + e.dx * .8, Y, e.z + e.dz * .8, 1.6, .8, 2.2, 0xa29d92, b) });
  solidCircle(e.x, e.z, 1.3)
}

// ---------------------------------------------------------- level crossings
// Where a street meets the flush rails: barriers and lights on the side that
// traffic comes from. hub.levelCrossings tells drivers when to wait.
const crossings = hub.levelCrossings ||= [], own = [], arms = [];
for (const s of segments) if (!s.route.structure && !s.route.lane) for (let i = 0; i < line.length - 1; i++) {
  if (line[i].s < OPEN - 20) continue;
  const a = line[i], b = line[i + 1], u = b.x - a.x, v = b.z - a.z, X = s.X - s.x, Z = s.Z - s.z, k = u * Z - v * X;
  if (abs(k) < .001 * s.d * 4) continue;
  const t = ((s.x - a.x) * Z - (s.z - a.z) * X) / k, f = ((s.x - a.x) * v - (s.z - a.z) * u) / k;
  if (t < 0 || t >= 1 || f < 0 || f >= 1) continue;
  const x = a.x + u * t, z = a.z + v * t, dx = X / s.d, dz = Z / s.d, slant = min(3, 1 / max(.34, abs(k) / (s.d * 4)));
  const c = { x, z, r: 4 + 2.6 * slant, s: a.s + 4 * t, closed: false };
  crossings.push(c); own.push(c);
  const back = 3 + 2.4 * slant, reach = s.route.oneWay || s.route.ring ? s.w : s.w / 2;
  for (const e of s.route.oneWay || s.route.ring ? [1] : [1, -1]) {
    // Right-hand kerb before the rails, looking along the way of travel.
    let right = s.w / 2 + .5, px, pz;
    for (const most = right + 5; right < most; right += .5) { px = x - dx * e * back - dz * e * right; pz = z - dz * e * back + dx * e * right; if (roadGap(px, pz) > .4) break }
    arms.push({ x: px, z: pz, y: elevation(px, pz), a: atan2(-dx * e, dz * e), l: reach + right - s.w / 2 - .5, c });
    solidCircle(px, pz, .3);
    site(px, pz, () => { const y = elevation(px, pz), g = atan2(dz, dx); box(px, y - .2, pz, .5, 1.25, .5, 0xd9d6cb, g); box(px, y, pz, .1, 3.1, .1, 0x4b5154, g); box(px, y + 2.35, pz, .22, .8, .75, 0x1e2224, g) })
  }
}
const mat = new THREE.Matrix4(), turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(0, 0, 1), at = new THREE.Vector3(), size = new THREE.Vector3();
// One bar in red and white, shared by every crossing, and the two lights.
const barGeometry = new THREE.BoxGeometry(1, .1, .06, 8, 1, 1).translate(.5, 0, 0).toNonIndexed();
{
  const p = barGeometry.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, r = floor(x * 7.99) % 2; for (let j = 0; j < 3; j++) c.set(r ? [.85, .84, .8] : [.62, .1, .07], (i + j) * 3) }
  barGeometry.setAttribute('color', new THREE.BufferAttribute(c, 3))
}
const bars = new THREE.InstancedMesh(barGeometry, new THREE.MeshBasicMaterial({ vertexColors: true }), max(1, arms.length));
const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a18, toneMapped: false }), max(1, arms.length));
bars.count = lights.count = 0;
bars.frustumCulled = lights.frustumCulled = false;
bars.visible = lights.visible = false;
scene.add(bars, lights);

// ------------------------------------------------------------------- train
const FLEET = [['locomotora', 19.8], ['vagon40', 14.9, 0x9c3f2c], ['vagon20', 14.9, 0x3e6d8c], ['vagon40', 14.9, 0xc9c4b4], ['vagon40', 14.9, 0x2f6b52], ['vagon20', 14.9, 0xc27a2a], ['vagon40', 14.9, 0x34424f]];
const TRAIN = FLEET.reduce((n, v) => n + v[1] + .5, 0), SPEED = 8.5, PULL = .28;
let cars = null, clock = 40, head = -20, pace = 0, near = false, bell = 0, struck = -9, blown = false, arm = 0;
// Distance run after t seconds of a trip of d metres that starts and ends at rest.
function travel(t, d) {
  const up = SPEED / PULL, run = d - SPEED * up;
  if (t < up) return [PULL * t * t / 2, PULL * t];
  if (t < up + run / SPEED) return [SPEED * up / 2 + (t - up) * SPEED, SPEED];
  const r = max(0, 2 * up + run / SPEED - t);
  return [d - PULL * r * r / 2, PULL * r]
}
const TRIP = LENGTH - 6 + 20, LAST = 2 * SPEED / PULL + (TRIP - SPEED * SPEED / PULL) / SPEED;
const REST = 70, AWAY = 80, ROUND = 2 * LAST + REST + AWAY;
// The engine leads on the way in and pushes on the way out.
function where(t) {
  t %= ROUND;
  if (t < LAST) { const [d, v] = travel(t, TRIP); return [-20 + d, v] }
  if (t < LAST + REST) return [LENGTH - 6, 0];
  if (t < 2 * LAST + REST) { const [d, v] = travel(t - LAST - REST, TRIP); return [LENGTH - 6 - d, -v] }
  return [-20, 0]
}
// Behind the mouth the track goes straight on into the hill.
function place(s) {
  if (s >= 0) { const q = railAt(s); return [q.x, topAt(s), q.z] }
  const q = railAt(0); return [q.x + q.dx * s, rails[0], q.z + q.dz * s]
}
function show() {
  cars ??= FLEET.map(([type, , paint]) => { const m = craftModel(type, { paint }); scene.add(m); return m });
  let s = head;
  FLEET.forEach(([, l], i) => {
    const c = s - l / 2, m = cars[i], A = place(c + l * .33), B = place(c - l * .33);
    m.visible = c + l / 2 > 0;
    m.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
    const dx = A[0] - B[0], dz = A[2] - B[2], d = hypot(dx, dz);
    m.rotation.order = 'YXZ';
    m.rotation.set(atan2(A[1] - B[1], d), atan2(-dx, -dz), 0);
    m.userData.box = { x: m.position.x, z: m.position.z, y: m.position.y, u: dx / d, v: dz / d, l: l / 2 };
    m.userData.lights.w = sunUniforms.nightK.value > .3 ? 1 : 0;
    s -= l + .5
  })
}
// Keep the player out of the wagons; a moving train hurts.
function bump() {
  const w = hub.walker, inCraft = hub.craft;
  if (inCraft) return;
  const x = w ? w.x : hub.x, z = w ? w.z : hub.z, y = w ? w.y ?? elevation(x, z) : hub.cy ?? elevation(x, z), r = w ? .35 : 1.1;
  for (const m of cars) if (m.visible) {
    const b = m.userData.box, dx = x - b.x, dz = z - b.z, along = dx * b.u + dz * b.v, side = dx * b.v * -1 + dz * b.u;
    if (abs(along) > b.l + r * 1.6 || abs(side) > 1.5 + r || y > b.y + 4 || y < b.y - 3) continue;
    const fast = abs(pace), ends = b.l + r * 1.6 - abs(along) < 1.5 + r - abs(side), o = ends ? (along < 0 ? -1 : 1) * (b.l + r * 1.6 - abs(along) + .05) : (side < 0 ? -1 : 1) * (1.5 + r - abs(side) + .05);
    const mx = ends ? b.u * o : -b.v * o, mz = ends ? b.v * o : b.u * o;
    if (w) { w.x += mx; w.z += mz; if (fast > 2 && clock - struck > .8) { hub.police.hurt(fast * 7); struck = clock } }
    else {
      const hard = fast + abs(hub.speed || 0) * .28;
      hub.shiftCar(mx * 1.05, mz * 1.05, 0) || hub.shiftCar(-b.v * (side < 0 ? -.8 : .8), b.u * (side < 0 ? -.8 : .8), 0);
      hub.speed = 0;
      if (hard > 2 && clock - struck > 3) { if (!hub.police?.god) hub.wear = max(0, hub.wear - hard * 2.2); hub.jolt?.(hard); struck = clock }
    }
    return
  }
}
function whistle(gain) {
  const ac = sfxContext?.(); if (!ac) return;
  for (const f of [311, 370, 466]) tone(ac, ac.currentTime, f, f * .985, 1.6, .05 * gain, 'sawtooth')
}
hub.updateTrain = dt => {
  clock += dt;
  [head, pace] = where(clock);
  const p = hub.flight ? hub.camera.position : hub.walker || hub;
  // Only the stretch of the port matters: a rough box, then the train itself.
  near = !hub.flat && p.x > -1300 && p.x < 700 && p.z > -500 && p.z < 1700 && !hub.action?.interior?.position;
  const tail = head - TRAIN, busy = abs(pace) > .05;
  let shut = false;
  for (const c of own) {
    c.closed = busy ? pace > 0 ? c.s > tail - 6 && c.s < head + ZONE + 25 : c.s < head + 6 && c.s > tail - ZONE - 25 : c.s > tail - 4 && c.s < head + 4;
    shut ||= c.closed
  }
  if (!near) { if (cars?.[0].visible || bars.visible) { cars?.forEach(m => m.visible = false); bars.visible = lights.visible = false } return false }
  show(); if (!hub.flight) bump();
  bars.visible = arms.length > 0; lights.visible = shut;
  bell += dt; arm = min(1, max(0, arm + (shut ? dt : -dt) / 3));
  let n = 0;
  arms.forEach((a, i) => {
    a.up = min(1, max(0, (a.up ?? 1) + (a.c.closed ? -dt : dt) / 3));
    turn.setFromAxisAngle(UP, -a.a); tilt.setFromAxisAngle(AXIS, a.up * 1.45);
    bars.setMatrixAt(i, mat.compose(at.set(a.x, a.y + 1.05, a.z), turn.multiply(tilt), size.set(a.l, 1, 1)));
    if (a.c.closed) { const o = bell % 1 < .5 ? .2 : -.2; lights.setMatrixAt(n++, mat.compose(at.set(a.x + cos(a.a) * o, a.y + 2.75, a.z + sin(a.a) * o), turn.identity(), size.setScalar(1))) }
  });
  bars.count = arms.length; lights.count = n;
  bars.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
  const day = max(.22, 1 - .8 * sunUniforms.nightK.value); bars.material.color.setScalar(day);
  if (busy && !blown && own.length) {
    const c = own[0], gap = pace > 0 ? c.s - head : tail - own.at(-1).s;
    if (gap > 0 && gap < 70) { const d = hypot(p.x - c.x, p.z - c.z); if (d < 400) whistle(1 - d / 400); blown = true }
  }
  if (!busy) blown = false;
  return busy
};
hub.train = { get head() { return head }, get pace() { return pace }, get length() { return TRAIN }, set clock(v) { clock = v }, get clock() { return clock }, LAST, REST, LENGTH, topAt, place };
