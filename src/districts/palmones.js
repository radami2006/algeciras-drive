import { register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, routes, sin } from '../core/network.js';
import { localObstacle, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, quad } from '../scene/world.js';
import { blockedAt, palm } from '../scene/vegetation.js';
import { roadWidth } from '../scene/markings.js';
import { luck, roadGap, site } from './campo.js';
import { CLAD, block, claim, dim, face, lampAt, nave, pipe, settle, tube } from './naves.js';
import { cloth, gallery } from './laminas.js';
import { lit } from './claras.js';
register({ get palmones() { return palmones } });

// What stands out in the village of Palmones: the church with its belfry, the
// ruined watchtower of the park, the white school and the tall home for the
// elderly by the beach, the blue sheds at the entrance, the long block walls
// of the steel works and of the football ground, and the rows of fan palms.
// Plans: cadastre and OpenStreetMap (ODbL). Heights: PNOA-LiDAR (IGN, CC BY
// 4.0), and storeys counted on the street for the school, newer than the
// flight. Fronts by eye from Google Street View, December 2026. The sides that
// no street sees are approximate.
const find = (x, z) => { const p = buildings.find(([, q]) => q[0] === x && q[1] === z)?.[1]; if (!p) console.warn('Palmones: no outline at', x, z); return p };
const kit = gallery(1024, 512);
const sidesOf = p => { const n = p.length, { turn } = dim(p); return Array.from({ length: n / 2 }, (_, k) => { const i = k * 2, A = [p[i], p[i + 1]], B = [p[(i + 2) % n], p[(i + 3) % n]], d = hypot(B[0] - A[0], B[1] - A[1]) || 1; return { A, B, d, o: [(B[1] - A[1]) / d * turn, -(B[0] - A[0]) / d * turn], turn } }) };
const mid = p => { const e = []; for (let i = 0; i < p.length; i += 2) e.push(elevation(p[i], p[i + 1])); return e.sort((a, b) => a - b)[e.length >> 1] };
// Cloth or card on a side, r metres out of it, seen from outside.
const dress = (c, s, y0, y1, r = .06, card = null, from = 0, to = 1) => {
  const P = t => [s.A[0] + (s.B[0] - s.A[0]) * t + s.o[0] * r, s.A[1] + (s.B[1] - s.A[1]) * t + s.o[1] * r];
  let A = P(from), B = P(to); if (s.turn > 0) [A, B] = [B, A];
  card ? kit.put(card, A, B, y0, y1) : c.put(A, B, y0, y1)
};
// The sheet is packed on its first use, so every card is made here.
const upright = text => kit.card(70, 420, (c, w, h) => { c.fillStyle = '#cda680'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f4f8c'; c.font = '800 40px Arial, sans-serif'; c.textAlign = 'center'; [...text].forEach((l, i) => c.fillText(l, w / 2, 40 + i * 41)) });
const S = {
  school: kit.name('COLEGIO', null, '#4e4b46', { w: 420, h: 70, font: '700 54px Arial, sans-serif' }),
  home: kit.name('DE MAYORES', '#cda680', '#2f4f8c', { w: 500, h: 90, font: '800 70px Arial, sans-serif' }),
  care: upright('RESIDENCIA'), bay: upright('LA BAHÍA')
};
const plain = { skin: 0, plinth: null, bay: 0, panes: false, doors: false };

// ------------------------------------------------------------------- church
const church = find(148, -5125.1);
if (church) {
  claim(church, 6.4); const { warm, slab, walls, light } = lit();
  const A = [143.4, -5102.7], B = [151.7, -5101.1], L = mid(church), d = hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], o = [-u[1], u[0]], a = atan2(u[1], u[0]);
  nave(church, 5.6, { ...plain, wall: 0xf4ead3, roof: 0xb0694a, trim: 0xb0694a, level: L });
  const P = (s, y, r) => [A[0] + u[0] * s + o[0] * r, L + y, A[1] + u[1] * s + o[1] * r], W = 0xf6ecd6, bx = (s, S, y, Y, r, R, c, g = 0) => { const m = P((s + S) / 2, y, (r + R) / 2); slab(m[0], m[1], m[2], S - s, Y - y, R - r, c, a) };
  // Front wall: stepped gable, ochre pilaster, deep arch with its iron gate.
  bx(-.6, d + .6, -1, 6.6, 0, .5, W); bx(d - .5, d + .7, -.5, 6.4, .5, .62, 0xdcb06a); bx(-.8, d + .8, 6.5, 6.8, -.1, .7, W);
  bx(d * .22, d * .78, 6.8, 7.7, 0, .5, W); bx(d * .3, d * .7, 7.7, 8.4, 0, .5, W);
  // Belfry with one tall opening over the ridge, tiled top and cross.
  const c = d / 2; for (const s of [-1, 1]) bx(c + s * .82 - .3, c + s * .82 + .3, 8.4, 11.2, 0, .5, W);
  bx(c - 1.12, c + 1.12, 8.3, 8.8, -.05, .55, W); bx(c - 1.3, c + 1.3, 11.1, 11.4, -.15, .65, W); for (const s of [0, 1]) warm([P(c + (s ? 1.12 : -1.12), 11.4, 0), P(c, 12.5, 0), P(c, 12.5, .5), P(c + (s ? 1.12 : -1.12), 11.4, .5)], W); for (const r of [0, .5]) warm([P(c - 1.12, 11.4, r), P(c + 1.12, 11.4, r), P(c, 12.5, r)], W);
  bx(c - .52, c + .52, 8.9, 11, .2, .26, 0x3c6fae); bx(c - .22, c + .22, 9.2, 10.6, .27, .32, 0xf3efe4); bx(c - .04, c + .04, 12.4, 13.5, .2, .3, 0x2b2b2c); bx(c - .3, c + .3, 12.95, 13.05, .2, .3, 0x2b2b2c);
  const arch = (r, y, k, w) => { const pts = [P(c - w, y, r), P(c + w, y, r)]; for (let i = 0; i <= 12; i++) pts.push(P(c + w * cos(i * PI / 12), 2.5 + w * sin(i * PI / 12), r)); warm(pts, k) };
  arch(.52, 0, 0xd9d2c2, 2); arch(.54, 0, 0x6f6a60, 1.86); bx(c - .8, c + .8, 0, 2.7, .55, .57, 0x5a2d20);
  for (let i = -6; i <= 6; i++) { const s = i * .3; pipe(P(c + s, 0, .66), P(c + s, 2.5 + Math.sqrt(max(0, 3.4 - s * s)), .66), .025, 0x222324) } for (const y of [.1, 1.2, 2.5]) pipe(P(c - 1.84, y, .66), P(c + 1.84, y, .66), .035, 0x222324);
  walls(sidesOf(church), L - 1, L + 5.6, 0xf4ead3);
  light((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
  lampAt(...P(d - 1.4, 3.6, .7))
}

// -------------------------------------------------------- tower of Entrerríos
{
  const { warm, slab, light } = lit(), x = 780.4, z = -5034.6, L = elevation(x, z), n = 14, turn = .32;
  const R = (k, t) => (4.1 - 1.15 * t) * (.96 + .07 * luck(k % n, floor(t * 9) + 3)), top = k => 8 + 2.2 * luck(k % n, 5), P = (k, t) => { const a = turn + k * 2 * PI / n, q = R(k, t); return [x + q * cos(a), L - .5 + (top(k) + .5) * t, z + q * sin(a)] };
  const STONE = [0xb9a58a, 0xa8957c, 0xc4b196, 0x9a8a74, 0xb09b80];
  for (let k = 0; k < n; k++) for (let j = 0; j < 13; j++) { const t = j / 13, T = (j + 1) / 13; warm([P(k, t), P(k + 1, t), P(k + 1, T), P(k, T)], STONE[floor(luck(k * 7 + j, j) * 5)]) }
  warm(Array.from({ length: n }, (_, k) => P(k, .93)), 0x8a7a63);
  // The breach on the side of the path, and loose stones at the foot.
  for (let i = 0; i < 16; i++) { const a = luck(i, 2) * 2 * PI, r = 4.6 + 1.8 * luck(2, i), X = x + r * cos(a), Z = z + r * sin(a); slab(X, elevation(X, Z) - .1, Z, .5 + .5 * luck(i, 8), .3 + .3 * luck(i, 9), .5, STONE[i % 5], a) }
  light(x, z);
  const own = buildings.find(([, q]) => hypot(q[0] - 782, q[1] + 5038.8) < 3); if (own) claim(own[1], 9); else solidCircle(x, z, 4, 'wall')
}

// ------------------------------------------------------------- white school
const cole = cloth(1024, 256, 21.6, (c, w, h) => {
  c.fillStyle = '#f3ead6'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9dad7'; for (const y of [.33, .66]) c.fillRect(0, h * y, w, 3);
  for (let j = 0; j < 3; j++) for (let k = 0; k < 6; k++) { const x = k * w / 6 + 26, y = h * (j / 3 + .1); c.fillStyle = '#c4c6c4'; c.fillRect(x - 3, y - 3, 126, 52); c.fillStyle = luck(k, j) < .25 ? '#5b676c' : '#2f393e'; c.fillRect(x, y, 120, 46); c.fillStyle = '#dcdcd8'; c.fillRect(x + 58, y, 4, 46) }
}, 'c*=vec3(1.42,1.22,1.06);c+=vec3(1.,.8,.5)*lampK*step(t.r,.4)*.25;');
const school = find(914, -5023.9);
if (school) {
  const L = mid(school), n = school.length, bare = { ...plain, wall: 0xf3e9d4, roof: 0xc9c7c0, trim: 0xe2e2de, level: L }; claim(school, 11.4); nave(school, 11.2, bare);
  for (const s of sidesOf(school)) if (s.d > 9) dress(cole, s, L + .1, L + 11);
  // Porch of pale stone in the long front to calle Almadraba, with the name.
  const f = sidesOf(school).reduce((b, s) => s.d > b.d ? s : b), a = atan2(f.B[1] - f.A[1], f.B[0] - f.A[0]), Q = (t, r) => [f.A[0] + (f.B[0] - f.A[0]) * t + f.o[0] * r, f.A[1] + (f.B[1] - f.A[1]) * t + f.o[1] * r];
  const m = Q(.5, 1.4); block(m[0], L + 3.1, m[1], 12, 1.7, 3, 0xcfc3ae, a); for (const t of [.42, .58]) { const q = Q(t, 2.4); block(q[0], L - .5, q[1], .6, 3.7, .6, 0xcfc3ae, a) }
  dress(null, f, L + 3.4, L + 4.5, 2.95, S.school, .43, .57); lampAt(...[Q(.5, 1.6)].map(q => [q[0], L + 2.8, q[1]])[0])
}

// ------------------------------------------------------ home for the elderly
const home = find(863.1, -4868.1);
const flats = cloth(512, 512, 13.2, (c, w, h) => {
  c.fillStyle = '#cda680'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < 6; j++) { const y = h * (j + .24) / 6; c.fillStyle = '#e2c7a4'; c.fillRect(0, h * (j + .92) / 6, w, 7); for (let k = 0; k < 4; k++) { const x = k * w / 4 + 26; c.fillStyle = '#e9d7bd'; c.fillRect(x - 4, y - 4, 84, 48); c.fillStyle = luck(k, j) < .3 ? '#d9d4c6' : '#48535a'; c.fillRect(x, y, 76, 40); c.fillStyle = '#e9d7bd'; c.fillRect(x + 36, y, 4, 40) } }
}, 'c+=vec3(1.,.8,.5)*lampK*step(t.r,.42)*.4;');
if (home) {
  const L = mid(home); claim(home, 18.6); nave(home, 18.2, { ...plain, wall: 0xd2ab84, roof: 0xa9653f, trim: 0xe2c7a4, level: L });
  for (const s of sidesOf(home)) { if (s.d > 3.4) dress(flats, s, L + .1, L + 18); if (s.d > 9) { dress(null, s, L + 16.2, L + 18.1, .12, S.home, .2, .8); dress(null, s, L + 7, L + 18, .14, S.care, s.turn > 0 ? .86 : .01, s.turn > 0 ? .99 : .14); dress(null, s, L + 7, L + 18, .14, S.bay, s.turn > 0 ? .01 : .86, s.turn > 0 ? .14 : .99) } }
}

// ------------------------------------------- blue sheds of the access road
const blue = find(-58.6, -5252.3);
if (blue) {
  const L = mid(blue); claim(blue, 7.2);
  nave(blue, 7, { wall: 0x4f86b8, roof: 0xb7ad98, trim: 0x3d6f9e, plinth: 0xd9c791, bay: 16, rise: 1.8, level: L, panes: false, axis: atan2(-5238.8 + 5349.9, -30.7 - 26.3) + PI / 2 });
  // The end by the roundabout is grey, with red panels over a band of glass.
  const s = sidesOf(blue).find(e => e.d > 100), P = (t, r, y) => [s.A[0] + (s.B[0] - s.A[0]) * t + s.o[0] * r, L + y, s.A[1] + (s.B[1] - s.A[1]) * t + s.o[1] * r];
  if (s) for (let k = 0; k < 12; k++) { const t = .46 + k * .044, T = t + .044; face([P(t, .08, 4.4), P(T, .08, 4.4), P(T, .08, 7.9), P(t, .08, 7.9)], k % 3 === 1 ? 0xc2413a : 0x9aa1a5, CLAD); face([P(t, .1, 3.3), P(T, .1, 3.3), P(T, .1, 4.4), P(t, .1, 4.4)], 0x47565e, .2); face([P(t, .08, -.5), P(T, .08, -.5), P(T, .08, 3.3), P(t, .08, 3.3)], 0xcfc4ae) }
}
for (const c of [kit, cole, flats]) c.hang();
settle();

// ----------------------------------------------- walls in one straight piece
// A line of the ground beside a street, `off` metres from its axis to the left
// or, below zero, to the right of the way it is written.
const street = (names, from, to) => {
  const list = routes.filter(r => names.includes(r.name) && r.parts.every(s => s.x > -260 && s.x < 1300 && s.z < -4780 && s.z > -5420)), ends = [];
  for (const r of list) ends.push([r.parts[0], r.parts.at(-1), r]);
  const out = [], used = new Set(); let [x, z] = from;
  for (let g = 0; g < 60; g++) {
    let best = null, bd = 3; for (const [a, b, r] of ends) if (!used.has(r)) for (const [p, q, flip] of [[a.x, a.z, false], [b.X, b.Z, true]]) { const d = hypot(p - x, q - z); if (d < bd) { bd = d; best = [r, flip] } }
    if (!best) break; const [r, flip] = best; used.add(r);
    const pts = [[r.parts[0].x, r.parts[0].z], ...r.parts.map(s => [s.X, s.Z])]; if (flip) pts.reverse(); for (const p of pts) if (!out.length || hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) > .5) out.push(p);
    [x, z] = out.at(-1); if (hypot(x - to[0], z - to[1]) < 3) break
  }
  return out
};
const beside = (line, off) => line.map(([x, z], i) => { const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + (b[1] - a[1]) / d * off, z - (b[0] - a[0]) / d * off] });
function split(line, step) { const out = []; let t = 0; for (let i = 1; i < line.length; i++) { const [x, z] = line[i - 1], [X, Z] = line[i], d = hypot(X - x, Z - z); for (; t < d; t += step) out.push([x + (X - x) * t / d, z + (Z - z) * t / d]); t -= d } out.push(line.at(-1)); return out }
// Joints share their heights, so the coping never steps; it breaks off at a
// street that comes in.
function screen(line, h, ink, { cap = 0xc9c2b2, wire = false, piers = 0, thick = .22, gap = 1 } = {}) {
  const pts = split(line, 4), ground = pts.map(([x, z]) => elevation(x, z)), top = ground.map((_, i) => { let s = 0, n = 0; for (let k = -3; k <= 3; k++) if (ground[i + k] !== undefined) { s += ground[i + k]; n++ } return max(s / n, ground[i] - .4) + h }), ok = pts.map(([x, z]) => roadGap(x, z) > gap && !blockedAt(x, z, .2));
  for (let i = 1; i < pts.length; i++) {
    if (!ok[i] || !ok[i - 1]) continue;
    const [x, z] = pts[i - 1], [X, Z] = pts[i], d = hypot(X - x, Z - z); if (d < .3) continue;
    const nx = (Z - z) / d * thick / 2, nz = -(X - x) / d * thick / 2, m = [(x + X) / 2, (z + Z) / 2], b = min(ground[i], ground[i - 1]) - .6, t = top[i - 1], T = top[i], k = typeof ink === 'function' ? ink(i) : ink;
    localObstacle([x, z, X, Z], 'wall');
    site(...m, detail => {
      for (const e of [-1, 1]) quad([x + nx * e, b, z + nz * e], [X + nx * e, b, Z + nz * e], [X + nx * e, T, Z + nz * e], [x + nx * e, t, z + nz * e], k, e > 0 ? 1 : .84);
      const q = 1.35; quad([x + nx * q, t, z + nz * q], [X + nx * q, T, Z + nz * q], [X - nx * q, T, Z - nz * q], [x - nx * q, t, z - nz * q], cap, 1.05); for (const e of [-1, 1]) quad([x + nx * q * e, t - .12, z + nz * q * e], [X + nx * q * e, T - .12, Z + nz * q * e], [X + nx * q * e, T, Z + nz * q * e], [x + nx * q * e, t, z + nz * q * e], cap, .9);
      if (piers && i % piers === 0) for (const e of [-1, 1]) { const u = (X - x) / d * .22, v = (Z - z) / d * .22; quad([X - u + nx * 1.5 * e, b, Z - v + nz * 1.5 * e], [X + u + nx * 1.5 * e, b, Z + v + nz * 1.5 * e], [X + u + nx * 1.5 * e, T, Z + v + nz * 1.5 * e], [X - u + nx * 1.5 * e, T, Z - v + nz * 1.5 * e], 0x68785c, 1) }
      if (detail && !low) {
        // Joints of the blocks, and coils of wire on brackets.
        for (let c = .55; c < h - .1; c += .6) for (const e of [-1.03, 1.03]) quad([x + nx * e, t - c, z + nz * e], [X + nx * e, T - c, Z + nz * e], [X + nx * e, T - c + .025, Z + nz * e], [x + nx * e, t - c + .025, z + nz * e], k, .72);
        if (wire) for (let s = 0; s < 8; s++) { const p = s / 8, P = (s + 1) / 8, at = (r, y) => [x + (X - x) * r, t + (T - t) * r + y, z + (Z - z) * r]; quad(at(p, .05), at(P - .02, .62), at(P, .62), at(p + .02, .05), 0x8d9290, 1); quad(at(p, .62), at(P - .02, .05), at(P, .05), at(p + .02, .62), 0x8d9290, .9) }
      }
    })
  }
}
const ROJAS = street(['Calle Anguila', 'Avenida Don Manuel Moreno Rojas'], [409, -5274], [890, -5030]), ANGUILA = street(['Calle Anguila'], [165, -5315], [409, -5274]);
// The steel works: cream blocks with wire on top along the north side.
screen(beside(ROJAS, 6.6), 2.9, i => i % 9 ? 0xd6cbb2 : 0xc9bea4, { wire: true });
screen(beside(ANGUILA, 6.4), 3, 0xd9cfb8, { wire: true });
// Football ground: white panels between green piers.
screen(beside(ROJAS.filter(([x]) => x > 486 && x < 620), -7.6), 2.2, i => floor(i / 2) % 7 === 2 ? 0x56584f : 0xe9e8e0, { cap: 0x68785c, piers: 2 });
screen([[487, -5063], [531, -5134], [570, -5181]], 1.6, 0xd9d4c6);
// White pickets in front of the school.
const YARD = [[863, -4981.5], [855.3, -4994.2], [892.7, -5026.2]];
for (let i = 1; i < YARD.length; i++) { const [x, z] = YARD[i - 1], [X, Z] = YARD[i], d = hypot(X - x, Z - z), n = Math.round(d / 2.4); localObstacle([x, z, X, Z], 'wall'); for (let j = 0; j < n; j++) { const at = (t, y) => [x + (X - x) * (j + t) / n, y, z + (Z - z) * (j + t) / n], m = at(.5, 0); site(m[0], m[2], detail => { const g = elevation(m[0], m[2]), s = detail ? 9 : 3; quad(at(0, g - .4), at(1, g - .4), at(1, g + .45), at(0, g + .45), 0xe4e2da, 1); for (let k = 0; k < s; k++) quad(at(k / s, g + .4), at((k + .5) / s, g + .4), at((k + .5) / s, g + 2.1), at(k / s, g + 2.1), 0xf4ead6, 1) }) } }

// ------------------------------------------------------------- rows of palms
let palms = 0;
function row(line, step, first = 4) {
  let t = first; for (let i = 1; i < line.length; i++) { const [x, z] = line[i - 1], [X, Z] = line[i], d = hypot(X - x, Z - z); for (; t < d; t += step) { const a = x + (X - x) * t / d, b = z + (Z - z) * t / d; if (roadGap(a, b) < .5 || blockedAt(a, b, .5)) continue; palms++; solidCircle(a, b, .28); add(a, b, () => palm(a, b, 9 + 4 * luck(a, b))) } t -= d }
}
row(beside(ROJAS, -5), 11);
const ESTEROS = street(['Calle Esteros'], [-38, -5170], [78, -5370]), ACCESS = [[52, -5396], [-117, -5299], [-170, -5280]];
row(beside(ESTEROS, -5.6), 12); row(beside(ESTEROS, -11), 12, 10);
row(beside(ACCESS, -7.4), 14);

const palmones = { palms, lines: { ROJAS, ANGUILA, ESTEROS, ACCESS } };
export { palmones, sidesOf };
