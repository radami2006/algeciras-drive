import { hub } from '../core/hub.js';
import { PI, abs, atan2, bayRunway, cos, hypot, max, min, nearest, sin, tangerRunway } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { MODELS, PLANES } from './airliners.js';
import { makeFields } from './airpaths.js';
import { modelKit } from './modelkit.js';
import { beam, block, face, raiseField, tube } from './monument.js';
import { holdTraffic } from './stopline.js';
import { Squad, away, eye, lamp, rowOf, seen, shades, single } from './fleetkit.js';

// The airports of Gibraltar and Tangier at work: aircraft on their stands with
// the vehicles round them, hangars, signs and lamps of the runway, and one
// airliner at each that leaves and comes back every few minutes. Winston
// Churchill Avenue crosses the runway of Gibraltar: lights and half barriers
// close it before a movement, and nobody rolls while there is something on
// the runway, the player's aeroplane included. Terminals and towers are in the
// district modules. Layouts approximate; companies and liveries invented.
const fields = makeFields(bayRunway, tangerRunway);
const [GIB, TAN] = fields;
const AIR = {
  calima: [0xc2572a, 0xf0c457, 'Calima'], alba: [0x2c5f8a, 0xf1efe8, 'aeroalba'], viento: [0x1f7a6c, 0xe9e4d5, 'VIENTO SUR'], rif: [0x8a2a35, 0xe0b040, 'Rifair'], mares: [0x2b3f66, 0x62b0c0, 'Tres Mares']
};
const coat = ([a, b, name]) => [a, b, rowOf(name)];
const squads = { jet: new Squad(MODELS.jet, 14, { radius: 21, near: 420, far: 9000 }), prop: new Squad(MODELS.prop, 6, { radius: 16, near: 320, far: 5000 }) };

// ------------------------------------------------------- aircraft on stands --
const parkedAt = (type, livery, x, z, a) => ({ id: 'p' + x, type, coat: coat(livery), x, z, a, y: elevation(x, z), wheels: true, parked: true });
const planes = [
  parkedAt('prop', AIR.rif, 8352, -2478, 0), parkedAt('jet', AIR.mares, -7719.2, 22721, -.0969), parkedAt('prop', AIR.viento, -8010, 22880, -1.6),
  parkedAt('jet', AIR.calima, 8436, -2540, 0), parkedAt('jet', AIR.alba, -7587.6, 22708.9, -.088), parkedAt('jet', AIR.calima, -7652.6, 22715.9, -.087),
  parkedAt('jet', AIR.rif, -7782, 22724.9, -.08), parkedAt('jet', AIR.viento, -7873.9, 22727.9, -.078)
];
const EQUIPPED = new Set(planes.slice(0, 3));
for (const p of planes) {
  const { length, span, wide } = PLANES[p.type], c = cos(p.a), s = sin(p.a);
  p.solids = [solidBox(p.x, p.z, wide, length, p.a), solidBox(p.x - s * -2, p.z + c * -2, span, 4, p.a, 'guardrail')]
}
fields.forEach((f, i) => {
  f.plane = { id: 'f' + i, type: 'jet', coat: coat(i ? AIR.calima : AIR.alba), x: 0, z: 0, y: 0, a: 0, wheels: true };
  f.phase = 'stand'; f.wait = 45 + 30 * i; f.s = 0; f.v = 0; f.air = 0; f.climb = 0; f.lift = 0; f.night = 0;
  planes.push(f.plane);
  const at = f.push.pose(0, {});
  Object.assign(f.plane, { x: at.x, z: at.z, a: at.a + PI, y: elevation(at.x, at.z) })
});

// ----------------------------------------------------- what stands about --
const ground = (x, z) => elevation(x, z);
const clearSpot = (x, z, r = 2) => !insideBuilding(x, z, ground(x, z) + 1) && (nearest(x, z)?.dist ?? 99) > r;
// Local frame of an aircraft or building: v to its nose is negative.
const frame = (x, z, a) => (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
function piece(at, u, v, y, w, h, d, c, a, glow = 0) { const [x, z] = at(u, v); block(x, ground(x, z) + y, z, w, h, d, c, a, glow) }
// Stairs, belt loader, baggage train, bowser, generator and cones.
function service(x, z, a, type, busy) {
  const at = frame(x, z, a), { length: L, span } = PLANES[type], door = type === 'jet' ? [-1.98, -13.6, 2.75] : [-1.4, 5.4, 1.35], cart = (u, v, w, h, d, c, y = .35, b = a) => piece(at, u, v, y, w, h, d, c, b);
  const wheels = (u, v, w, d) => { for (const i of [-1, 1]) for (const j of [-1, 1]) piece(at, u + i * w * .42, v + j * d * .32, 0, .3, .7, .7, 0x1b1e20, a) };
  const solid = (u, v, w, d) => { const [X, Z] = at(u, v); solidBox(X, Z, w, d, a) };
  // Stairs on a lorry, against the forward door.
  {
    const [u, v, h] = door, n = 8, foot = 5.4 * h / 2.75 + 1;
    for (let i = 0; i < n; i++) cart(u - 1.1 - foot * (i + .5) / n, v, foot / n + .02, h * (1 - (i + .5) / n), 1.5, 0xd8dbd9, .1);
    cart(u - .5, v, 1.2, .12, 1.8, 0xb8bdbc, h); wheels(u - 1 - foot / 2, v, foot, 1.8);
    for (const s of [-.85, .85]) { const p = at(u - .4, v + s), q = at(u - 1.1 - foot, v + s); beam([p[0], ground(...p) + h + 1, p[1]], [q[0], ground(...q) + 1.1, q[1]], .09, 0x2c5f8a) }
    solid(u - 1.2 - foot / 2, v, foot, 1.8)
  }
  if (busy) {
    // Baggage tractor and its trailers beside the hold, with a belt loader.
    const v0 = type === 'jet' ? 3 : -5;
    cart(4.6, v0 + 5.6, 1.5, .8, 2.6, 0xe0a030); cart(4.6, v0 + 6.2, 1.4, .7, 1, 0x26323a, 1.1); wheels(4.6, v0 + 5.6, 1.6, 2.6);
    for (let i = 0; i < 3; i++) { const v = v0 + 9 + i * 3.3; cart(4.6, v, 1.6, .2, 2.7, 0x6b7476, .5); wheels(4.6, v, 1.6, 2.6); for (let k = 0; k < 4; k++) cart(4.25 + k % 2 * .7, v - .6 + (k >> 1) * 1.2, .62, .5 + .15 * ((i + k) % 3), 1, [0x2f4a5f, 0x7a2f2a, 0x33383a, 0x8a7350][(i + k * 3) % 4], .7) }
    solid(4.6, v0 + 11, 1.7, 13);
    // Fuel bowser under the starboard wing tip.
    const w = span * .36, b = L * .27 + 3;
    cart(w, b, 2.3, 1.9, 5.6, 0xe9ebe8, 1); cart(w, b - 4.2, 2.3, 2, 1.9, 0x2c7a5a, .5); cart(w, b - 5, 2.1, .8, .5, 0x1c2a31, 1.5); cart(w, b, 2.34, .35, 5.62, 0xc2572a, 1.7); wheels(w, b - 1.4, 2.4, 7.4);
    solid(w, b - 1, 2.4, 8);
    // Ground power beside the nose wheel.
    cart(2.6, -L * .4, 1.3, 1.1, 2.1, 0xe0b52a); wheels(2.6, -L * .4, 1.4, 2)
  }
  for (const [u, v] of [[-span / 2, 5], [span / 2, 5], [0, -L / 2 - 1.6], [0, L / 2 + 1.4], [-6, -L * .22], [6, -L * .22]]) { const [X, Z] = at(u, v), y = ground(X, Z); tube(X, y, Z, .24, .05, .72, 0xe0561f, 6); tube(X, y + .3, Z, .17, .13, .16, 0xf2f0ea, 6) }
}
for (const p of planes) if (EQUIPPED.has(p)) service(p.x, p.z, p.a, p.type, p.type === 'jet' || p.x > 0);

// Arched hangar of sheet steel, its doors half open to the apron (local -v).
function hangar(x, z, a, W, D, H, c, stripe) {
  if (![[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2], [0, 0]].every(([u, v]) => clearSpot(...frame(x, z, a)(u, v), 5))) return;
  const at = frame(x, z, a), y = ground(x, z) - .2, n = 10, rib = (i, v) => { const t = i / n * 2 - 1, [X, Z] = at(t * W / 2, v); return [X, y + H * .62 + H * .38 * (1 - t * t), Z] }, wall = (u, v, h) => { const [X, Z] = at(u, v); return [X, y + h, Z] };
  for (let i = 0; i < n; i++) { face([rib(i, -D / 2), rib(i + 1, -D / 2), rib(i + 1, D / 2), rib(i, D / 2)], 0xb9c0c0, -1); for (const v of [-D / 2, D / 2]) { const [A, B] = [rib(i, v), rib(i + 1, v)], u0 = (i / n * 2 - 1) * W / 2, u1 = ((i + 1) / n * 2 - 1) * W / 2, h = v < 0 ? H * .6 : 0; face([wall(u0, v, h), wall(u1, v, h), B, A], c, -1) } }
  for (const s of [-1, 1]) { face([wall(s * W / 2, -D / 2, 0), wall(s * W / 2, D / 2, 0), wall(s * W / 2, D / 2, H * .62), wall(s * W / 2, -D / 2, H * .62)], c, -1); for (let k = 0; k < 2; k++) piece(at, s * W * (.39 - k * .02) , -D / 2 - .3 - k * .4, 0, W * .2, H * .6, .3, k ? stripe : 0xd5d9d6, a, -1) }
  const floor = [[-W * .3, -D / 2 + .5], [W * .3, -D / 2 + .5], [W * .3, D / 2 - 1], [-W * .3, D / 2 - 1]].map(([u, v]) => wall(u, v, .28)); face(floor, 0x4a4f50);
  face([wall(-W * .3, -D / 2 + 9, 0), wall(W * .3, -D / 2 + 9, 0), wall(W * .3, -D / 2 + 9, H * .6), wall(-W * .3, -D / 2 + 9, H * .6)], 0x1d2427);
  piece(at, 0, -D / 2 - .15, H * .6, W, .5, .4, stripe, a); piece(at, -W * .36, -D / 2 - .3, H * .55, .7, .4, .3, 0xffe2b0, a, 1); piece(at, W * .36, -D / 2 - .3, H * .55, .7, .4, .3, 0xffe2b0, a, 1);
  const p = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]].flatMap(([u, v]) => at(u, v));
  localObstacle(p, 'building', H)
}
hangar(8745, -2505, PI, 46, 32, 13, 0xd9dcd6, 0x2c5f8a);
hangar(-8215, 22690, PI / 2, 50, 38, 14, 0xe6dfd0, 0x8a2a35); hangar(-8215, 22752, PI / 2, 50, 38, 14, 0xe6dfd0, 0x1f7a6c);
// Fire tenders on call beside their shed.
for (const [x, z, a] of [[8712, -2478, PI], [8706, -2478, PI], [-8180, 22645, PI / 2], [-8180, 22651, PI / 2]]) {
  const at = frame(x, z, a);
  piece(at, 0, 1, .7, 2.6, 2.3, 6.4, 0xd9e021, a); piece(at, 0, -3.3, .7, 2.6, 2.2, 2, 0xd9e021, a); piece(at, 0, -4.1, 1.7, 2.4, 1, .6, 0x1c2a31, a); piece(at, 0, .5, 1.3, 2.66, .4, 6.2, 0xb3271c, a); piece(at, 0, -3.2, 3, .5, .4, 1.4, 0xb8bdbc, a); piece(at, 0, -2.6, 2.95, 1.6, .22, .3, 0x2f6fd0, a, 1);
  for (const u of [-1.1, 1.1]) for (const v of [-2.8, 1.4, 3]) piece(at, u, v, 0, .5, 1.2, 1.2, 0x17191a, a);
  solidBox(x, z, 2.7, 9, a)
}

// ----------------------------------------------------------------- paint --
const flatten = (p, c, up = .045) => face(p.map(([x, z]) => [x, ground(x, z) + up, z]), c);
function ribbon(track, from, to, w, c, step = 8) {
  const p = {}; let last = null;
  for (let s = from; s <= to; s += step) {
    track.pose(s, p);
    const u = cos(p.a) * w / 2, v = sin(p.a) * w / 2, row = [[p.x - u, p.z - v], [p.x + u, p.z + v]];
    if (last && (nearest(p.x, p.z)?.dist ?? 99) > 5) flatten([last[0], last[1], row[1], row[0]], c);
    last = row
  }
}
// Runway numbers, 9 m high strokes read from the approach (strokes on a 2 by 4 grid).
const DIGIT = { 0: [[0, 0, 1, 0], [1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 0]], 1: [[.5, 0, .5, 2]], 2: [[0, 2, 1, 2], [1, 2, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], 7: [[0, 2, 1, 2], [1, 2, .4, 0]], 8: [[0, 0, 1, 0], [1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 0], [0, 1, 1, 1]], 9: [[0, 0, 1, 0], [1, 0, 1, 2], [1, 2, 0, 2], [0, 2, 0, 1], [0, 1, 1, 1]] };
function number(f, text, s, dir) {
  [...text].forEach((ch, i) => {
    for (const [a, b, A, B] of DIGIT[ch]) {
      // Reader looks along dir; right of the reader is +t.
      const pt = (q, r) => { const t = (i - (text.length - 1) / 2) * 6.6 + (q - .5) * 4.4; return f.on(s + dir * r * 6, dir * t) };
      const P = pt(a, b), R = pt(A, B), l = hypot(R[0] - P[0], R[1] - P[1]), u = (R[0] - P[0]) / l * .6, v = (R[1] - P[1]) / l * .6;
      flatten([[P[0] - u - v, P[1] - v + u], [R[0] + u - v, R[1] + v + u], [R[0] + u + v, R[1] + v - u], [P[0] - u + v, P[1] - v - u]], 0xe9e7df)
    }
  })
}
number(GIB, '27', 62, 1); number(GIB, '09', GIB.l - 62, -1); number(TAN, '28', 62, 1); number(TAN, '10', TAN.l - 62, -1);
for (const f of fields) {
  ribbon(f.push, 0, f.push.length, .3, 0xd9b030, 4);
  ribbon(f.out, 0, f.line - 30, .3, 0xd9b030);
  ribbon(f.arrival, f.slow, f.arrival.length, .3, 0xd9b030);
  // Holding position before the runway: two solid lines, two broken.
  const p = f.out.pose(f.hold, {}), at = frame(p.x, p.z, p.a);
  for (let k = 0; k < 4; k++) for (let u = -11; u < 11; u += k < 2 ? 22 : 2) flatten([at(u, 1 - k * .6), at(u + (k < 2 ? 22 : 1), 1 - k * .6), at(u + (k < 2 ? 22 : 1), 1.3 - k * .6), at(u, 1.3 - k * .6)], 0xd9b030)
}

// ------------------------------------------------- signs, sock and lamps --
for (const f of fields) {
  // Precision path lights, port side of the touchdown zone.
  f.papi = [0, 1, 2, 3].map(i => f.on(f.touchdown + 40, -(33 + i * 6)));
  for (const [x, z] of f.papi) { block(x, ground(x, z), z, 1, .55, 1.3, 0xd9702e, f.a); block(x - sin(f.a) * .7, ground(x, z) + .15, z + cos(f.a) * .7, .8, .3, .1, 0x1c2326, f.a) }
  // Distance boards and the lit names of the taxiways.
  const [sx, sz] = f.on(f.lineup + 60, f.name === 'gibraltar' ? 46 : -46);
  if (clearSpot(sx, sz, 6)) { block(sx, ground(sx, sz) + .3, sz, 2.6, 1, .25, 0xe0b52a, f.a, .4); for (const u of [-.8, .8]) block(sx + u * cos(f.a), ground(sx, sz), sz + u * sin(f.a), .1, .35, .1, 0x3a4144) }
  // Windsock on its mast, with a ring of white stones.
  const [wx, wz] = f.sock = f.on(f.touchdown + 130, f.name === 'gibraltar' ? -48 : 52);
  tube(wx, ground(wx, wz), wz, .12, .08, 6.2, 0xf1efe8, 6); block(wx, ground(wx, wz) + 6.2, wz, .3, .3, .3, 0xff3a22, 0, 1);
  for (let i = 0; i < 16; i++) { const q = i * PI / 8; block(wx + 4.5 * cos(q), ground(wx, wz) - .05, wz + 4.5 * sin(q), .9, .16, .9, 0xf1efe8, q) }
  solidCircle(wx, wz, .15);
  // Approach lamps before the threshold, where there is land.
  f.bars = [];
  for (let s = 12; s < 420; s += 30) for (const t of s === 312 ? [-9, -6, -3, 0, 3, 6, 9] : [-1.2, 1.2]) { const q = f.on(-s, t); f.bars.push([q[0], max(.4, ground(...q)) + 1.2, q[1]]); if (ground(...q) > .5 && clearSpot(...q, 6)) block(q[0], ground(...q), q[1], .12, 1.1, .12, 0xd9702e) }
  f.ends = Array.from({ length: 9 }, (_, i) => f.on(-1, -20 + i * 5)); f.far = Array.from({ length: 9 }, (_, i) => f.on(f.l + 1, -20 + i * 5));
  f.edges = []; const p = {}, line = [[f.out, 0, f.line], [f.arrival, f.slow, f.arrival.length]];
  for (const [t, a, b] of line) for (let s = a; s < b; s += 32) { t.pose(s, p); for (const q of [-11, 11]) { const e = [p.x + q * cos(p.a), p.z + q * sin(p.a)], [, side] = f.along(...e); if (abs(side) > 27 && clearSpot(...e, 5)) f.edges.push([e[0], ground(...e) + .35, e[1]]) } }
}

// ------------------------------------------------------------ the crossing --
const armModel = () => { const k = modelKit(); for (let i = 0; i < 7; i++) k.box(.36 + i * .72, -.06, 0, .72, .13, .1, i % 2 ? 0xf4f3ee : 0xc02a20); k.box(-.7, -.2, 0, 1, .4, .3, 0x3a4144); return k };
const sockModel = () => { const k = modelKit(); k.loft(Array.from({ length: 6 }, (_, i) => Array.from({ length: 8 }, (_, j) => { const r = .5 - i * .055, a = j * PI / 4; return [r * cos(a), r * sin(a) - i * i * .035, -.2 - i * .62] })), i => i % 2 ? 0xf4f3ee : 0xe0561f, 0, true); return k };
const arms = new Squad(armModel, 8, { radius: 6, near: 9e9, far: 700 }), socks = new Squad(sockModel, 2, { radius: 4, near: 9e9, far: 900 });
const sockets = fields.map((f, i) => ({ id: 'w' + i, x: f.sock[0], z: f.sock[1], y: ground(...f.sock) + 6, a: 0, coat: [0xffffff, 0xffffff, 0] }));
// Stop lines on the avenue and on the lane beside it: where, and which way the
// traffic it stops is going.
const gates = [[8224.5, -2426, PI], [8213.8, -2284, 0], [8236.6, -2426, PI], [8225.6, -2284, 0]].map(([at0, z, way], i) => {
  const n = nearest(at0, z), w = n.s.w / 2, x = n.x, Z = n.z, heading = atan2(n.s.X - n.s.x, n.s.z - n.s.Z), a = cos(heading) * cos(way) < 0 ? heading + PI : heading, reach = w + .8, right = [cos(a), sin(a)], post = [x + right[0] * (w + 1.1), Z + right[1] * (w + 1.1)], y = ground(...post);
  // Cabinet, twin lamps on a black board, the cross and the bell.
  block(post[0], y, post[1], .7, 1.15, .7, 0xe0b52a, a); block(post[0], y + 1.1, post[1], .14, 2.3, .14, 0xd4d8d6, a);
  const far = [x - right[0] * (w + 1.1), Z - right[1] * (w + 1.1)], faces = [];
  block(far[0], ground(...far), far[1], .14, 3.4, .14, 0xd4d8d6, a);
  for (const q of [post, far]) { const Y = ground(...q) + 2.7; block(q[0], Y, q[1], 1.5, .62, .12, 0x15191b, a); for (const s of [-.45, .45]) { faces.push([q[0] + right[0] * s - sin(a) * .1, Y + .31, q[1] + right[1] * s + cos(a) * .1]); tube(q[0] + right[0] * s, Y + .12, q[1] + right[1] * s, .2, .2, .38, 0x2a1512, 8) } solidBox(q[0], q[1], .6, .6, a) }
  // White stop line across the lane it closes.
  const back = [x - sin(a) * 2.2, Z + cos(a) * 2.2];
  flatten([[0, 0], [w - .2, 0], [w - .2, .5], [0, .5]].map(([u, v]) => [back[0] + right[0] * u - sin(a) * v, back[1] + right[1] * u + cos(a) * v]), 0xf1efe8, .06);
  const tip = [post[0] - right[0] * reach, post[1] - right[1] * reach], bar = localObstacle([post[0], post[1], tip[0], tip[1], tip[0] - sin(a) * .15, tip[1] + cos(a) * .15], 'wall');
  bar.disabled = true;
  return { id: 'g' + i, x: post[0], z: post[1], y: y + 1.05, a: a + PI, roll: 0, scale: reach / 5.3, coat: [0xffffff, 0xffffff, 0], line: [back[0], back[1], sin(a), -cos(a), w + 1], faces, bar }
});
raiseField();
let closed = false, warned = 0, open = 1;
const known = new WeakSet();
// The player rolling towards the avenue, or on short final, shuts it as well.
function mine() {
  const c = hub.craft;
  if (!c || c.kind.boat || c.kind.heli || hub.walker) return false;
  const [s, t] = GIB.along(hub.x, hub.z), to = (674 - s) * cos(hub.angle - GIB.a);
  return c.grounded ? abs(t) < 27 && s > -40 && s < GIB.l + 40 && to > -25 && hub.speed > 2 : c.y < 150 && abs(t) < 140 && to > -60 && to < 2400 && c.vy < .5 && abs(cos(hub.angle - GIB.a)) > .9
}
function crossing(dt) {
  const want = closed || mine();
  hub.airGates = want ? gates : null;
  warned = want ? warned + dt : 0;
  // Lamps first; the arms come down three seconds later.
  const to = want && warned > 3 ? 0 : 1;
  open += max(-dt / 3, min(dt / 3.5, to - open));
  for (const g of gates) { g.roll = open * 1.42; g.bar.disabled = open > .35 }
  if (want) holdTraffic(gates.map(g => g.line));
  // The traffic makes its cars on any road: not on the runway once it is shut.
  const cars = hub.trafficCars || [];
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (known.has(c)) continue;
    if (want && !c.guide && abs(c.x - 8222) < 40 && abs(c.z + 2355) < 74) cars.splice(i, 1);
    else known.add(c)
  }
}
const barred = () => warned > 7;

// --------------------------------------------------------- the movements --
// Anything on the runway ahead of s (m from its east end) within a wing.
function onStrip(f, x, z, from, to, side = 27) { const [s, t] = f.along(x, z); return s > from && s < to && abs(t) < side }
function busy(f, from, to, cars = true) {
  const who = hub.walker, craft = hub.craft;
  if (who && onStrip(f, who.x, who.z, from, to)) return true;
  if (craft && !who) { if (!craft.kind.boat && craft.y < 110 && onStrip(f, hub.x, hub.z, from - 60, to + 60, craft.grounded ? 27 : 70)) return true }
  else if (onStrip(f, hub.x, hub.z, from, to)) return true;
  return (hub.fleet || []).some(c => !c.kind.boat && c !== craft && onStrip(f, c.x, c.z, from, to)) ||
    cars && (hub.trafficCars || []).some(c => onStrip(f, c.x, c.z, from, to, f === GIB && abs(c.x - 8222) < 40 ? 66 : 27)) || (hub.police?.units || []).some(u => !u.T?.sea && !u.T?.air && onStrip(f, u.x, u.z, from, to))
}
// The player's aeroplane in the air close to a point.
const flying = (x, y, z, r) => { const c = hub.craft; return !!c && !c.kind.boat && !c.grounded && !hub.walker && hypot(hub.x - x, hub.z - z) < r && abs(c.y - y) < 90 };
const go = (f, phase, wait = 0) => { f.phase = phase; f.wait = wait; f.held = 0 };
const pose = {};
const approachHeight = d => d <= 0 ? 0 : d < 60 ? d * d * .0004 : d * .0524 - 1.7;
const slower = (v, to, dt, up, down) => v < to ? min(to, v + up * dt) : max(to, v - down * dt);

function move(f, dt) {
  const p = f.plane;
  f.wait -= dt;
  const sqrt = Math.sqrt;
  let track = null, astern = false;
  if (f.phase === 'stand') { f.v = 0; if (f.wait < 0) { f.s = 0; go(f, 'push') } return }
  if (f.phase === 'away') { p.hidden = true; if (f.wait < 0 && vacant(f) && !busy(f, -200, f.l + 200) && !flying(f.on(-1500)[0], 90, f.on(-1500)[1], 2500)) { f.s = 0; f.v = 78; f.over = 0; go(f, 'in') } return }
  p.hidden = false;
  if (f.phase === 'push') {
    track = f.push; astern = true;
    f.v = slower(f.v, min(2.2, .4 + (track.length - f.s) * .4), dt, .4, 1);
    f.s += f.v * dt;
    if (f.s > track.length - .5) { f.v = 0; f.s = 0; go(f, 'taxi', 9) }
  } else if (f.phase === 'taxi') {
    track = f.out;
    const stop = f.hold - PLANES[p.type].length * .42;
    track.pose(f.s, pose);
    const bend = min(9, sqrt(1.1 / max(.004, abs(pose.bend))));
    f.v = f.wait > 0 ? 0 : slower(f.v, ahead(f, 45) ? 0 : f.cleared ? bend : min(bend, sqrt(max(0, stop - f.s) * 1.2) + .1), dt, .9, 1.4);
    f.s += f.v * dt;
    // Short of the runway: wait for it to be free, then for the avenue.
    if (!f.cleared && f.s > stop - 2) {
      f.held += dt;
      if (busy(f, -150, f.l + 50, false) || flying(p.x, 40, p.z, 1800)) { f.held = 0; if (f === GIB) closed = false }
      else if (f !== GIB) f.cleared = f.held > 3;
      else { closed = true; f.cleared = barred() && !busy(f, -150, f.l + 50) }
    }
    if (f.cleared && f.s > f.line - 2) { f.v = min(f.v, 3); go(f, 'roll', 4) }
  } else if (f.phase === 'roll' || f.phase === 'climb') {
    track = f.out;
    const s = f.along(p.x, p.z)[0];
    if (f.phase === 'roll') {
      // Room to stop: brake for whatever has got on to the runway.
      const blocked = f.v < 42 && busy(f, s + 15, f.l) || f.wait > 0;
      f.v = blocked ? slower(f.v, 0, dt, 0, 4.5) : f.v + 2.7 * dt;
      // Kept waiting, it lets the road through for a while and tries again.
      f.held = blocked && !f.v ? f.held + dt : 0;
      if (f === GIB) closed = f.held % 34 < 20;
      if (f === GIB && closed && !barred() && s < 660) f.v = min(f.v, 0);
      if (f.v > 68 || f.v > 45 && s > f.l - 380) { f.from = f.s; go(f, 'climb') }
    } else {
      f.v = min(95, f.v + 1.6 * dt);
      const d = f.s - f.from;
      f.air = d * d / (d + 700) * .15;
      if (f === GIB && s > 760) closed = false;
      if (f.s > track.length - 200) { f.air = 0; f.cleared = false; go(f, 'away', 70 + 70 * Math.random()); return }
    }
    f.s += f.v * dt
  } else if (f.phase === 'in') {
    track = f.arrival;
    const left = f.land - f.s, s = f.along(p.x, p.z)[0];
    if (left > 0) {
      f.v = slower(f.v, left < 2600 ? 66 : 78, dt, 1.5, .8);
      if (f === GIB) closed = left < 3000;
      // Somebody on the runway, or the player's aeroplane ahead: go round.
      if (left < 1000 && left > 330 && (busy(f, -60, f.l) || f === GIB && !barred()) || left > 330 && flying(p.x, p.y, p.z, 420)) { f.over = approachHeight(left); f.from = f.s; f.air = f.over; go(f, 'round'); if (f === GIB) closed = false }
      else f.air = approachHeight(left)
    } else {
      f.air = 0;
      const goal = f.slow;
      track.pose(f.s, pose);
      const bend = min(12, sqrt(1.3 / max(.004, abs(pose.bend)))), brake = sqrt(81 + 2 * 3.2 * max(0, goal - f.s)), ends = sqrt(max(0, track.length - f.s) * 1.1);
      const front = f.v < 30 && ahead(f, 45);
      f.v = slower(f.v, front ? 0 : min(f.s < goal ? brake : bend, ends + .15), dt, 1, front ? 5 : 3.6);
      if (f === GIB && f.s > goal + 60 && s < 610) closed = false;
      if (f.s > track.length - .8) { f.v = 0; go(f, 'stand', 80 + 70 * Math.random()); Object.assign(p, { a: f.push.pose(0, pose).a + PI }) ; return }
    }
    f.s += f.v * dt
  } else if (f.phase === 'round') {
    // Straight on over the runway, climbing, and out to sea.
    track = f.arrival;
    f.v = min(88, f.v + 2 * dt); f.s += f.v * dt;
    const d = f.s - f.from;
    f.air = f.over + max(0, d - 120) * .1 ;
    const [x, z] = f.on(f.along(p.x, p.z)[0] + f.v * dt, 0);
    p.x = x; p.z = z; p.y = 4 + f.air; p.a = f.a; p.pitch = .12; p.roll = 0; p.wheels = d < 500;
    if (d > 7000) { f.air = 0; go(f, 'away', 40) }
    return
  }
  if (!track) return;
  track.pose(f.s, pose);
  p.x = pose.x; p.z = pose.z; p.a = pose.a + (astern ? PI : 0);
  // It gives way upwards to the player's aeroplane.
  f.lift += ((f.air > 30 && flying(p.x, p.y, p.z, 450) ? 70 : 0) - f.lift) * min(1, dt * .5);
  const floor = ground(p.x, p.z), hold = f.phase === 'climb' ? f.base ?? floor : f.phase === 'in' && f.air > 0 ? ground(...f.on(f.touchdown)) : floor;
  if (f.phase === 'roll') f.base = floor;
  p.y = max(floor, hold + f.air + f.lift);
  const rotate = f.phase === 'climb' ? min(.17, .05 + (f.s - f.from) * .0006) : f.phase === 'in' && f.air > 0 ? .035 + (f.air < 9 ? .04 : 0) : 0;
  p.pitch = (p.pitch || 0) + (rotate - (p.pitch || 0)) * min(1, dt * 1.2);
  p.roll = f.air > 20 ? -max(-.45, min(.45, pose.bend * f.v * f.v / 9.8)) : 0;
  p.wheels = f.air < 45 || f.phase === 'in' && f.air < 160
}
// Nobody has left another aircraft on its stand.
const vacant = f => !(hub.fleet || []).some(c => !c.kind.boat && hypot(c.x - f.stand[0], c.z - f.stand[1]) < 42);
// Someone in front of the nose of an aircraft that is taxiing.
function ahead(f, reach) {
  const p = f.plane, u = sin(p.a), v = -cos(p.a), test = (x, z) => { const dx = x - p.x, dz = z - p.z, d = dx * u + dz * v; return d > 8 && d < reach && abs(dx * v - dz * u) < 9 };
  return test(hub.x, hub.z) || !!hub.walker && test(hub.walker.x, hub.walker.z) || (hub.trafficCars || []).some(c => test(c.x, c.z)) || (hub.fleet || []).some(c => !c.kind.boat && test(c.x, c.z))
}
function drop(o) {
  for (let i = Math.floor(o.left / obstacleCell); i <= Math.floor(o.right / obstacleCell); i++) for (let j = Math.floor(o.top / obstacleCell); j <= Math.floor(o.bottom / obstacleCell); j++) {
    const l = solids.get(i * 10000 + j), k = l ? l.indexOf(o) : -1;
    if (k >= 0) l.splice(k, 1)
  }
}
// The player takes an aircraft off its stand: it is no longer part of the
// airport. If it was the one that flies the line, another comes in later.
let turn = 0;
function release(p) {
  for (const o of p.solids || []) drop(o);
  p.solids = null;
  const i = planes.indexOf(p), f = fields.find(f => f.plane === p);
  if (i >= 0) planes.splice(i, 1);
  if (!f) return;
  if (f.solid) { drop(f.solid); f.solid = null }
  f.plane = { ...p, id: p.id + '.' + ++turn, coat: coat(Object.values(AIR)[turn % 5]), hidden: true, craft: null };
  planes.push(f.plane);
  f.s = f.v = f.air = f.lift = 0; f.cleared = false;
  go(f, 'away', 90)
}
// Those that can be boarded now, and one on its own to be flown.
const standing = () => planes.filter(p => !p.hidden && (p.parked || fields.some(f => f.plane === p && f.phase === 'stand')));
const lone = (type, coat) => single(squads[type], coat);
const liveries = Object.values(AIR).map(coat);
// Its body is an obstacle while it is near the player and on the ground.
function outline(p) {
  const { length: L, wide: W, span } = PLANES[p.type], at = frame(p.x, p.z, p.a);
  return [[-W / 2, -L * .46], [W / 2, -L * .46], [W / 2, -2], [span * .32, 2], [span * .32, 5], [W / 2, 4], [W * .3, L * .48], [-W * .3, L * .48], [-W / 2, 4], [-span * .32, 5], [-span * .32, 2], [-W / 2, -2]].flatMap(([u, v]) => at(u, v))
}

// ------------------------------------------------------------------ lamps --
function beacon(p, t, night, moving) {
  const at = frame(p.x, p.z, p.a), k = PLANES[p.type], put = (u, y, v, c, g, w, day) => { const [x, z] = at(u, v); lamp(x, p.y + y + v * -sin(p.pitch || 0), z, c, g, w, day) };
  if (moving) {
    if (t % 1.1 < .12) { put(0, k.beacon[0], k.beacon[1], 0xff2a1c, 3.2, 1, true); put(0, 1.4, k.beacon[1], 0xff2a1c, 3, .8, true) }
    if ((t + .5) % 1.3 < .07) for (const s of [-1, 1]) put(s * k.wing[0], k.wing[1], k.wing[2], 0xffffff, 4, 1, true);
    if (p.wheels) for (const s of [-1.4, 1.4]) put(s, 2, -k.length * .33, 0xfff6e0, p.y - ground(p.x, p.z) > 3 ? 9 : 4, .9, true)
  }
  if (night > .02) { put(-k.wing[0], k.wing[1], k.wing[2], 0xff2a1c, 1.8, 1); put(k.wing[0], k.wing[1], k.wing[2], 0x18d060, 1.8, 1); put(0, k.fin[0] - 5, k.fin[1], 0xfff4dc, 1.6, 1) }
}
function lampsOf(f, d, night, t) {
  // White over red: four boxes, each split at its own angle.
  const [s] = f.along(eye.x, eye.z);
  if (s < f.touchdown && d < 6500) f.papi.forEach((box, i) => { const [x, z] = box, g = box.g ??= ground(x, z), e = atan2(eye.y - g - .4, hypot(eye.x - x, eye.z - z)) * 57.3; lamp(x, g + .5, z, e > 2.5 + i * .33 ? 0xffffff : 0xff1c10, 2, .95, true) });
  if (night < .02 || d > 5200) return;
  const step = lite ? 3 : low ? 2 : 1;
  for (let i = 0; i < f.bars.length; i += step) lamp(...f.bars[i], 0xfff2d0, 2.2, .9);
  const run = Math.floor(t * 2.2 % 1 * 14); lamp(...f.bars[min(f.bars.length - 1, (13 - run) * 2)], 0xffffff, 5, 1);
  for (let i = 0; i < 9; i += step) { const a = f.ends[i], b = f.far[i]; lamp(a[0], (a.g ??= ground(a[0], a[1])) + .4, a[1], 0x22e070, 2, 1); lamp(b[0], (b.g ??= ground(b[0], b[1])) + .4, b[1], 0xff2a1c, 2, 1) }
  if (d < 1500) for (let i = 0; i < f.edges.length; i += step) lamp(...f.edges[i], 0x2a62ff, 1.1, 1)
}

let clock = 0;
const WIND = { levante: PI * 1.5, poniente: PI * .5, lluvia: PI * .7 };
// Returns whether something moves within sight.
function updateAirfields(dt) {
  clock += dt;
  const night = hub.sunUniforms.lampK.value, q = hub.walker || hub;
  let alive = false;
  for (const f of fields) {
    const d = min(away(f.x, f.z), hypot(q.x - f.x, q.z - f.z)), p = f.plane, near = d < 5000;
    // Nobody about: the airport stands still.
    if (near) for (let left = dt; left > 0; left -= .05) move(f, min(.05, left));
    else if (away(p.x, p.z) > 5000 && f.phase !== 'stand' && f.phase !== 'away') { f.cleared = false; f.air = 0; go(f, 'away', 20); p.hidden = true; if (f === GIB) closed = false }
    if (!near) continue;
    lampsOf(f, d, night, clock);
    if (!p.hidden && f.phase !== 'stand') { alive ||= away(p.x, p.z) < 6000; if (seen(p.x, p.y, p.z, 25, 9000)) beacon(p, clock, night, true) }
    // Collision with the body.
    const close = !p.hidden && p.y - ground(p.x, p.z) < 6 && hypot(q.x - p.x, q.z - p.z) < 90;
    if (close) { if (f.v || !f.solid) { f.solid && drop(f.solid); f.solid = localObstacle(outline(p), 'building', 6) } } else if (f.solid) { drop(f.solid); f.solid = null }
    if (close && f.v > 12) { const [s, t] = [(q.x - p.x) * sin(p.a) - (q.z - p.z) * cos(p.a), (q.x - p.x) * cos(p.a) + (q.z - p.z) * sin(p.a)]; if (abs(s) < 20 && abs(t) < 3.4 && !hub.flight) hub.police?.hurt?.(100) }
  }
  if (away(GIB.x, GIB.z) < 5000 || hypot(q.x - GIB.x, q.z - GIB.z) < 5000) {
    crossing(dt);
    if (warned || open < 1) {
      alive ||= away(8219, -2354) < 900;
      if (warned && away(8219, -2354) < 1500) for (const g of gates) g.faces.forEach((c, i) => { if ((clock * 1.6 % 1 < .5) === (i % 2 === 0)) lamp(...c, 0xff2010, 1.5, 1, true) })
    }
  }
  for (const p of planes) if (!p.hidden && p.y - ground(p.x, p.z) < 40 && away(p.x, p.z) < 900) { const k = PLANES[p.type], h = p.y - ground(p.x, p.z); shades.add(p.x + h * .5, ground(p.x, p.z) + .09, p.z - h * .4, p.a, k.span, k.length, .42 / (1 + h * .06), 0) }
  for (const type in squads) squads[type].draw(planes.filter(p => p.type === type));
  const blow = WIND[hub.weather?.kind] ?? PI * .6;
  sockets.forEach((s, i) => { s.a = blow + .16 * sin(clock * .9 + i) + .07 * sin(clock * 3.1); s.pitch = hub.weather?.kind === 'despejado' ? -.55 + .06 * sin(clock) : -.12 + .05 * sin(clock * 2.3) });
  if (socks.draw(sockets)) alive ||= sockets.some(s => away(s.x, s.z) < 300);
  arms.draw(gates);
  return alive
}
hub.airfields = fields;

export { drop, fields, gates, liveries, lone, planes, release, standing, updateAirfields };
