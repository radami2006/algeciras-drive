import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, min, segments, sin } from '../core/network.js';
import { localObstacle, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, quad, scene } from './world.js';
import { roadGap, site } from '../districts/campo.js';
import { OPEN, bed, line, railAt } from '../roads/accesosur.js';
import { sfxContext } from '../vehicle/engine.js';
import { sunUniforms } from './daylight.js';
import { tone, located } from './sfx.js';
import './trainbodies.js';
import { holdTraffic } from './stopline.js';
import { craftModel } from './craftmodels.js';
import { lines, main, tangier, yard } from '../roads/rails.js';
import { pave, platform, reveal } from './trackbed.js';

// The railways. First the branch of the port: ballast and sleepers in the
// cutting, flush rails in the paving after it and the mouth of the tunnel.
// Then the lines of roads/rails.js (Algeciras, Los Barrios, San Roque, the
// yard of the port and Tangier), the stations, the level crossings and the
// trains. Each train is a plain function of time: away from the player it is
// neither placed nor drawn. Stations and services approximate, liveries invented.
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
// Mouth of a tunnel: a concrete frame in the bank, black inside. (dx, dz) goes
// out of it; long: metres of gallery behind the frame, where no hill hides it.
function mouth(q, dx, dz, level, long = 0) {
  const a = atan2(dz, dx), y = level - .5, at = (u, r) => [q.x + dx * u - dz * r, q.z + dz * u + dx * r];
  site(q.x, q.z, () => {
    const wall = (u, r, w, h, d, Y, c) => { const p = at(u, r); box(p[0], Y, p[1], d, h, w, c, a) };
    for (const s of [-1, 1]) { wall(1, s * 3.9, 2.2, 6.4, 6, y - .4, 0xaaa79d); wall(4, s * 5.4, 1, 3.4, 9, y - .4, 0x9f9c92) }
    wall(1, 0, 10, 1.5, 6, y + 6, 0xb6b3a9); wall(1.1, 0, 10.6, .3, 6.4, y + 7.5, 0xcfccc1);
    if (long) { for (const s of [-1, 1]) wall(-long / 2, s * 3.9, 2, 7.2, long, y - .6, 0xa5a298); wall(-long / 2, 0, 9.8, .9, long, y + 6.2, 0xb0ada3) }
    const A = at(1.2, -2.8), B = at(1.2, 2.8);
    quad([A[0], y - .4, A[1]], [B[0], y - .4, B[1]], [B[0], y + 6, B[1]], [A[0], y + 6, A[1]], 0x0d0f10)
  });
  for (const s of [-1, 1]) for (const u of long ? [-24, -20, -16, -12, -8, -4, 0, 3, 6] : [0, 3, 6]) { const p = at(u, s * 4.6); solidCircle(p[0], p[1], 1.3) }
}
{
  const q = railAt(0);
  mouth(q, q.dx, q.dz, rails[0]);
  // Buffer stop at the far end.
  const e = railAt(LENGTH - .1), b = atan2(e.dz, e.dx);
  site(e.x, e.z, () => { const Y = rails.at(-1); box(e.x, Y, e.z, .5, 1.3, 2.6, 0xb23a2c, b); box(e.x + e.dx * .8, Y, e.z + e.dz * .8, 1.6, .8, 2.2, 0xa29d92, b) });
  solidCircle(e.x, e.z, 1.3)
}

for (const l of lines) pave(l);
for (const [a, b] of main.tunnels) { const A = main.pose(a), B = main.pose(b); mouth(A, -A.dx, -A.dz, A.y); mouth(B, B.dx, B.dz, B.y) }
{ const A = main.pose(main.length - 30), B = tangier.pose(tangier.tunnels[0][0]); mouth(A, -A.dx, -A.dz, A.y, 30); mouth(B, -B.dx, -B.dz, B.y) }
// Buffer stops of the dead ends.
for (const [l, s] of [[yard, yard.length - .3], ...lines.filter(l => /^SPUR/.test(l.id)).map(l => [l, /SPUR/.test(l.id) ? l.length - .3 : .3])]) {
  const e = l.pose(s), k = s > 1 ? 1 : -1, b = atan2(e.dz, e.dx);
  site(e.x, e.z, () => { box(e.x, e.y, e.z, .5, 1.3, 2.6, 0xb23a2c, b); box(e.x + e.dx * k * .9, e.y - .3, e.z + e.dz * k * .9, 1.6, 1, 2.2, 0xa29d92, b) })
}

// ---------------------------------------------------------- level crossings
// Where a street meets the rails: barriers and lights on the side that traffic
// comes from. hub.levelCrossings tells drivers when to wait.
const crossings = hub.levelCrossings ||= [], own = [], arms = [];
function crossing({ x, z, s: at0, dx, dz, slant, road }, line) {
  const c = { x, z, r: 4 + 2.6 * slant, s: at0, line, closed: false, stops: [] };
  crossings.push(c); own.push(c);
  const single = road.route.oneWay || road.route.ring, back = 3 + 2.4 * slant, reach = single ? road.w : road.w / 2;
  for (const e of single ? [1] : [1, -1]) {
    // Right-hand kerb before the rails, looking along the way of travel.
    let right = road.w / 2 + .5, px, pz;
    for (const most = right + 9; right < most; right += .5) { px = x - dx * e * back - dz * e * right; pz = z - dz * e * back + dx * e * right; if (roadGap(px, pz) > .4) break }
    arms.push({ x: px, z: pz, y: elevation(px, pz), a: atan2(-dx * e, dz * e), l: reach + right - road.w / 2 - .5, c });
    c.stops.push([x - dx * e * (back + 1), z - dz * e * (back + 1), dx * e, dz * e, road.w / 2 + 1]);
    solidCircle(px, pz, .3);
    site(px, pz, () => { const y = elevation(px, pz), g = atan2(dz, dx); box(px, y - .2, pz, .5, 1.25, .5, 0xd9d6cb, g); box(px, y, pz, .1, 3.1, .1, 0x4b5154, g); box(px, y + 2.35, pz, .22, .8, .75, 0x1e2224, g) })
  }
}
for (const s of segments) if (!s.route.structure && !s.route.lane) for (let i = 0; i < line.length - 1; i++) {
  if (line[i].s < OPEN - 20) continue;
  const a = line[i], b = line[i + 1], u = b.x - a.x, v = b.z - a.z, X = s.X - s.x, Z = s.Z - s.z, k = u * Z - v * X;
  if (abs(k) < .001 * s.d * 4) continue;
  const t = ((s.x - a.x) * Z - (s.z - a.z) * X) / k, f = ((s.x - a.x) * v - (s.z - a.z) * u) / k;
  if (t < 0 || t >= 1 || f < 0 || f >= 1) continue;
  crossing({ x: a.x + u * t, z: a.z + v * t, s: a.s + 4 * t, dx: X / s.d, dz: Z / s.d, slant: min(3, 1 / max(.34, abs(k) / (s.d * 4))), road: s }, 'port')
}
for (const l of lines) if (!l.still) for (const c of l.crossings) crossing(c, l.id);
const mat = new THREE.Matrix4(), turn = new THREE.Quaternion(), tilt = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(0, 0, 1), at = new THREE.Vector3(), size = new THREE.Vector3();
// One bar in red and white, shared by every crossing, and the two lights.
const barGeometry = new THREE.BoxGeometry(1, .1, .06, 8, 1, 1).translate(.5, 0, 0).toNonIndexed();
{
  const p = barGeometry.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, r = floor(x * 7.99) % 2; for (let j = 0; j < 3; j++) c.set(r ? [.85, .84, .8] : [.62, .1, .07], (i + j) * 3) }
  barGeometry.setAttribute('color', new THREE.BufferAttribute(c, 3))
}
const bars = new THREE.InstancedMesh(barGeometry, new THREE.MeshBasicMaterial({ vertexColors: true }), 60);
const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a18, toneMapped: false }), 60);
bars.count = lights.count = 0;
bars.frustumCulled = lights.frustumCulled = false;
bars.visible = lights.visible = false;
scene.add(bars, lights);

// --------------------------------------------------------------- stations --
// Platforms with lamps, benches and the name of the place. The hall and the
// canopies of Algeciras are in districts/caridad.js, those of Tangier in
// districts/tangerville.js.
const STOPS = { algeciras: 14, barrios: main.nearest(-1658, -4962).s, roque: main.nearest(949, -8832).s };
function nameboard(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#17474f'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#e8e3d4'; g.fillRect(0, 78, 512, 5);
  g.font = '700 50px Verdana, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 42, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t })
}
const plates = [];
function station(l, from, to, sides, w, text, roofed) {
  const board = nameboard(text), q = {};
  for (const k of sides) {
    platform(l, from, to, k, w);
    const put = (s, r, fn) => { l.pose(s, q); const x = q.x - q.dz * r * k, z = q.z + q.dx * r * k, y = q.y + .55, a = atan2(q.dz, q.dx); site(x, z, () => fn(x, y, z, a)); return [x, y, z, a] };
    for (let s = from + 12; s < to - 6; s += 24) {
      const p = put(s, 1.72 + w - .5, (x, y, z, a) => { box(x, y, z, .14, 4.6, .14, 0x4b5154, a); box(x + sin(a) * .8 * k, y + 4.5, z - cos(a) * .8 * k, .26, .12, 1.8, 0xe8e3d4, a) });
      solidCircle(p[0], p[2], .15);
      put(s + 6, 1.72 + w - .8, (x, y, z, a) => { box(x, y + .4, z, 2, .08, .5, 0x8a5f3a, a); for (const e of [-.8, .8]) box(x + cos(a) * e, y, z + sin(a) * e, .1, .4, .45, 0x2f3a36, a) })
    }
    for (const s of [from + 20, (from + to) / 2, to - 20]) {
      const [x, y, z, a] = put(s, 1.72 + w - .5, (x, y, z, a) => { for (const e of [-1.7, 1.7]) box(x + cos(a) * e, y, z + sin(a) * e, .09, 2.9, .09, 0x4b5154, a); box(x, y + 2.05, z, 3.5, .72, .08, 0x17474f, a) });
      // The face towards the track.
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .64), board), n = [sin(a) * k, -cos(a) * k];
      m.position.set(x + n[0] * .06, y + 2.41, z + n[1] * .06); m.rotation.y = atan2(n[0], n[1]); m.visible = false; scene.add(m); plates.push(m)
    }
    if (roofed) for (let s = (from + to) / 2 - 14; s <= (from + to) / 2 + 14; s += 7) {
      put(s, 1.72 + w * .62, (x, y, z, a) => { box(x, y, z, .2, 3.5, .2, 0x6e787b, a); box(x, y + 3.5, z, 7.1, .16, w * .95, 0xd9dcd6, a); box(x, y + 3.3, z, 7.1, .2, .2, 0x8d9698, a) })
    }
  }
}
// Algeciras: platform 1 of districts/estacionhospital.js, brought up to the
// track; Los Barrios and San Roque, their own.
platform(main, 0, 190, -1, 2.8, .24);
station(main, STOPS.barrios - 56, STOPS.barrios + 56, [1, -1], 3.6, 'Los Barrios', true);
station(main, STOPS.roque - 56, STOPS.roque + 56, [-1], 3.6, 'San Roque', true);

// ----------------------------------------------------------------- trains --
// Distance run after t seconds of a trip of d metres that starts and ends at rest.
function travel(t, d, top, pull) {
  const v = min(top, Math.sqrt(d * pull)), up = v / pull, run = d - v * up;
  if (t < up) return [pull * t * t / 2, pull * t];
  if (t < up + run / v) return [v * up / 2 + (t - up) * v, v];
  const r = max(0, 2 * up + run / v - t);
  return [d - pull * r * r / 2, pull * r]
}
const lasting = (d, top, pull) => { const v = min(top, Math.sqrt(d * pull)); return 2 * v / pull + (d - v * v / pull) / v };
// stops: [distance, seconds of wait]; the train goes from one to the next and
// back again, always on the same route.
function timetable(stops, top, pull) {
  const legs = [], turn = [...stops, ...stops.slice(1, -1).reverse(), stops[0]];
  let total = 0;
  for (let i = 0; i + 1 < turn.length; i++) {
    const [a, wait] = turn[i], b = turn[i + 1][0], t = lasting(abs(b - a), top, pull);
    legs.push([total, wait, t, a, b]); total += wait + t
  }
  return { total, at(t) { const l = legs.findLast(l => t >= l[0]) || legs[0], [d, v] = travel(max(0, t - l[0] - l[1]), abs(l[4] - l[3]), top, pull), k = Math.sign(l[4] - l[3]); return t - l[0] < l[1] ? [l[3], 0] : [l[3] + k * d, k * v] } }
}
const portPose = (s, o) => { const q = railAt(max(0, min(LENGTH, s))), e = s < 0 ? s : 0; o.x = q.x + q.dx * e; o.z = q.z + q.dz * e; o.y = s < 0 ? rails[0] : topAt(s); return o };
// Where the way to the outer yard leaves the branch.
const FORK = line.reduce((b, p) => hypot(p.x + 107, p.z - 833) < hypot(b.x + 107, b.z - 833) ? p : b).s;
const byLine = (id, shift = 0) => own.filter(c => c.line === id).map(c => [c, c.s + shift]);
const ROUTES = {
  port: { pose: portPose, length: LENGTH, inside: 0, marks: byLine('port') },
  yard: { pose: (s, o) => s < FORK ? portPose(s, o) : yard.pose(s - FORK, o), length: FORK + yard.length, inside: 0, marks: [...byLine('port').filter(m => m[1] < FORK), ...byLine('yard', FORK)] },
  main: { pose: (s, o) => main.pose(s, o), length: main.length, inside: -99, outside: main.length - 24, hidden: main.tunnels, marks: byLine('main') },
  tangier: { pose: (s, o) => tangier.pose(s, o), length: tangier.length, inside: -99, outside: tangier.tunnels[0][0] + 26, marks: byLine('tangier') }
};
const GOODS = [['locomotora', 19.8], ['vagon40', 14.9, 0x9c3f2c], ['vagon20', 14.9, 0x3e6d8c], ['vagon40', 14.9, 0xc9c4b4], ['vagon40', 14.9, 0x2f6b52], ['vagon20', 14.9, 0xc27a2a], ['vagon40', 14.9, 0x34424f]];
const UNIT = c => [['automotor', 24.4, c], ['coche', 23.6, c], ['cola', 24.4, c]];
const long = fleet => fleet.reduce((n, v) => n + v[1] + .5, 0);
const goods = long(GOODS), unit = long(UNIT());
const trains = [
  // Containers: to the buffers of the inner quay and to the outer yard in turn.
  { id: 'goods', fleet: GOODS, run: [['port', timetable([[-20, 80], [LENGTH - 6, 70]], 8.5, .28)], ['yard', timetable([[-20, 80], [FORK + yard.length - 40, 90]], 9.5, .28)]], clock: 40 },
  { id: 'local', fleet: UNIT(0x1f7a6c), run: [['main', timetable([[STOPS.algeciras + unit / 2, 100], [STOPS.barrios + unit / 2, 30], [STOPS.roque + unit / 2, 30], [main.length + unit, 60]], 33, .55)]], clock: 60 },
  { id: 'rabat', fleet: UNIT(0x9a4a2a), run: [['tangier', timetable([[8 + unit, 90], [tangier.length + unit, 150]], 22, .5)]], clock: 20 }
];
for (const t of trains) { t.length = long(t.fleet); t.total = t.run.reduce((n, r) => n + r[1].total, 0); t.struck = -9 }
// At rest on the second track of the station and in the yard.
const resting = [[lines.find(l => l.id === 'SPUR'), 200, GOODS.slice(1, 5)]].flatMap(([l, s, fleet]) => {
  let e = s;
  return fleet.map(([type, len, paint]) => { const c = e + len / 2; e += len + .5; return { type, paint, len, s: c, line: l } })
});
const parkedCars = resting.map(r => {
  const A = r.line.pose(r.s - r.len * .33), B = r.line.pose(r.s + r.len * .33), d = hypot(A.x - B.x, A.z - B.z);
  const u = (A.x - B.x) / d, v = (A.z - B.z) / d, x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, h = r.len / 2;
  const at = (i, j) => [x + u * h * i - v * 1.5 * j, z + v * h * i + u * 1.5 * j];
  localObstacle([...at(-1, -1), ...at(1, -1), ...at(1, 1), ...at(-1, 1)], 'building', 4);
  return { ...r, x, z, y: (A.y + B.y) / 2, a: atan2(-u, -v), pitch: atan2(A.y - B.y, d) }
});
const EYE = new THREE.Vector3(), A = {}, B = {}, MID = {};
let clock = 0, bell = 0, beat = 0;
function locate(t) {
  let c = t.clock % t.total;
  for (const [route, table] of t.run) { if (c < table.total) { [t.head, t.pace] = table.at(c); t.route = ROUTES[route]; return } c -= table.total }
}
// Places the carriages. Those under ground or in a gallery are not drawn.
function show(t) {
  let s = t.head;
  const r = t.route, night = sunUniforms.nightK.value > .3 ? 1 : 0;
  t.cars ??= t.fleet.map(([type, , paint]) => { const m = craftModel(type, { paint }); m.rotation.order = 'YXZ'; scene.add(m); return m });
  t.fleet.forEach(([, l], i) => {
    const c = s - l / 2, m = t.cars[i];
    s -= l + .5;
    m.visible = c + l / 2 > r.inside && c < (r.outside ?? Infinity) && !(r.hidden || []).some(([a, b]) => c - l * .5 > a && c + l * .5 < b);
    if (!m.visible) return;
    r.pose(c + l * .33, A); r.pose(c - l * .33, B);
    const dx = A.x - B.x, dz = A.z - B.z, d = hypot(dx, dz);
    m.position.set((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    m.rotation.set(atan2(A.y - B.y, d), atan2(-dx, -dz), 0);
    m.userData.box = { x: m.position.x, z: m.position.z, y: m.position.y, u: dx / d, v: dz / d, l: l / 2 };
    m.userData.lights.w = night
  })
}
const hide = t => { if (t.drawn) { t.cars.forEach(m => { m.visible = false }); t.drawn = false } };
// Keep the player out of the wagons; a moving train hurts.
function bump(t) {
  const w = hub.walker;
  if (hub.craft) return;
  const x = w ? w.x : hub.x, z = w ? w.z : hub.z, y = w ? w.y ?? elevation(x, z) : hub.cy ?? elevation(x, z), r = w ? .35 : 1.1;
  for (const m of t.cars) if (m.visible) {
    const b = m.userData.box, dx = x - b.x, dz = z - b.z, along = dx * b.u + dz * b.v, side = dx * b.v * -1 + dz * b.u;
    if (abs(along) > b.l + r * 1.6 || abs(side) > 1.5 + r || y > b.y + 4 || y < b.y - 3) continue;
    const fast = abs(t.pace), ends = b.l + r * 1.6 - abs(along) < 1.5 + r - abs(side), o = ends ? (along < 0 ? -1 : 1) * (b.l + r * 1.6 - abs(along) + .05) : (side < 0 ? -1 : 1) * (1.5 + r - abs(side) + .05);
    const mx = ends ? b.u * o : -b.v * o, mz = ends ? b.v * o : b.u * o;
    if (w) { w.x += mx; w.z += mz; if (fast > 2 && clock - t.struck > .8) { hub.police.hurt(min(100, fast * 7)); t.struck = clock } }
    else {
      const hard = min(20, fast + abs(hub.speed || 0) * .28);
      hub.shiftCar(mx * 1.05, mz * 1.05, 0) || hub.shiftCar(-b.v * (side < 0 ? -.8 : .8), b.u * (side < 0 ? -.8 : .8), 0);
      hub.speed = 0;
      if (hard > 2 && clock - t.struck > 3) { if (!hub.police?.god) hub.wear = max(0, hub.wear - hard * 2.2); hub.jolt?.(hard); t.struck = clock }
    }
    return
  }
}
function whistle(gain) {
  const ac = sfxContext?.(); if (!ac) return;
  for (const f of [311, 370, 466]) tone(ac, ac.currentTime, f, f * .985, 1.6, .05 * gain, 'sawtooth')
}
// Whether a train is on a crossing or about to reach it: some nine seconds.
function shutting(t, s) {
  const tail = t.head - t.length, warn = max(ZONE + 25, abs(t.pace) * 9);
  if (abs(t.pace) < .05) return s > tail - 4 && s < t.head + 4;
  return t.pace > 0 ? s > tail - 6 && s < t.head + warn : s < t.head + 6 && s > tail - warn
}
const ARMED = 60;
const close = [];
hub.updateTrain = dt => {
  clock += dt; beat -= dt;
  for (const t of trains) t.clock += dt;
  const p = hub.flight ? hub.camera.position : hub.walker || hub;
  if (hub.action?.interior?.position) { trains.forEach(hide); bars.visible = lights.visible = false; return false }
  EYE.copy(hub.camera.position);
  if (beat < 0) {
    beat = .4; reveal(EYE);
    for (const m of plates) m.visible = hypot(m.position.x - EYE.x, m.position.z - EYE.z) < 220;
    for (const c of parkedCars) {
      const near = hypot(c.x - EYE.x, c.z - EYE.z) < (low ? 350 : 700);
      if (near && !c.m) { c.m = craftModel(c.type, { paint: c.paint }); c.m.rotation.order = 'YXZ'; c.m.position.set(c.x, c.y, c.z); c.m.rotation.set(c.pitch, c.a, 0); scene.add(c.m) }
      if (c.m) c.m.visible = near
    }
  }
  let moving = false;
  close.length = 0;
  for (const c of own) if (hypot(c.x - p.x, c.z - p.z) < 600) close.push(c);
  for (const c of close) c.closed = false;
  for (const t of trains) {
    locate(t); t.route.pose(t.head - t.length / 2, MID);
    const r = hypot(MID.x - p.x, MID.z - p.z);
    if (close.length) for (const [c, s] of t.route.marks) if (!c.closed && close.includes(c) && shutting(t, s)) c.closed = true;
    if (r > (low ? 900 : 1700)) { hide(t); continue }
    show(t); t.drawn = true;
    if (!hub.flight) bump(t);
    if (abs(t.pace) < .05) { t.blown = false; continue }
    moving = true;
    if (!t.blown && r < 400) { located(MID, () => whistle(1), 55, 400, r); t.blown = true }
  }
  bars.visible = close.length > 0; lights.visible = false;
  if (!close.length) return moving;
  bell += dt;
  let n = 0, i = 0;
  for (const a of arms) if (close.includes(a.c) && i < ARMED) {
    a.up = min(1, max(0, (a.up ?? 1) + (a.c.closed ? -dt : dt) / 3));
    moving ||= a.up < 1;
    turn.setFromAxisAngle(UP, -a.a); tilt.setFromAxisAngle(AXIS, a.up * 1.45);
    bars.setMatrixAt(i++, mat.compose(at.set(a.x, a.y + 1.05, a.z), turn.multiply(tilt), size.set(a.l, 1, 1)));
    if (a.c.closed) { const o = bell % 1 < .5 ? .2 : -.2; lights.setMatrixAt(n++, mat.compose(at.set(a.x + cos(a.a) * o, a.y + 2.75, a.z + sin(a.a) * o), turn.identity(), size.setScalar(1))) }
  }
  bars.count = i; lights.count = n; lights.visible = n > 0;
  bars.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
  bars.material.color.setScalar(max(.22, 1 - .8 * sunUniforms.nightK.value));
  for (const c of close) if (c.closed) holdTraffic(c.stops);
  return moving
};
const [first] = trains;
hub.trains = trains;
hub.train = { get head() { return first.head }, get pace() { return first.pace }, get length() { return first.length }, set clock(v) { first.clock = v }, get clock() { return first.clock }, LENGTH, topAt };
