import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, solidBox, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, box, quad } from '../scene/world.js';
import { cityOutline } from '../scene/panorama.js';
import { landBase } from '../scene/landcover.js';
import * as solid from '../scene/monument.js';
import { luck, open, paint, pathOf, roadGap, site, tree } from './campo.js';
import { models, panel, raiseSheet, sheet } from './campohitos.js';
import * as plant from './planta.js';

// The works round the head of the bay, each on its own plot: the stainless
// steel mill of Acerinox, the coal station of Los Barrios, the combined-cycle
// plants of San Roque, Campo de Gibraltar and Bahia de Algeciras, the plastics
// works of Guadarranque and the shipyard of Campamento.
// Outlines come from OpenStreetMap; chimneys, bays, conveyors and docks were
// read off the PNOA orthophoto and press pictures of the coal station, the dry
// dock and the resin tower. No source gave heights: all are approximate, and
// so are the colours of the mill and what stands inside its yards.
const ACERINOX = [535,-5722,309,-5577,322,-5553,86,-5408,79,-5378,276,-5253,303,-5259,365,-5324,389,-5333,416,-5274,812,-5076,933,-5183,989,-5210,1167,-5315,1167,-5368,1265,-5413,1291,-5398,1374,-5177,1446,-5019,1609,-5090,1548,-5160,1801,-5267,1910,-5021,1975,-5037,1826,-5388,1842,-5395,1703,-5691,1530,-6085,1340,-6036,1198,-5998,1036,-5973];
const TERMICA = [1214,-6348,1276,-6077,1315,-6061,1527,-6122,1586,-6081,1639,-5959,1591,-5942,1703,-5691,1906,-5254,1958,-5123,1985,-5124,2030,-5021,2056,-5032,2095,-4944,2144,-4934,2049,-5152,2325,-5282,2273,-5372,2295,-5375,2300,-5380,2281,-5415,2218,-5606,2183,-5646,2161,-5639,2123,-5729,2058,-5980,1855,-6388,1801,-6428,1761,-6482,1728,-6492];
const ASTILLERO = [5604,-4996,5542,-4955,5503,-4947,5352,-4934,5330,-5002,5320,-5001,5324,-4956,5087,-4931,5115,-4916,5236,-4927,5246,-4859,5223,-4827,5236,-4747,5267,-4687,5111,-4671,5113,-4653,5614,-4707,5674,-4507,5639,-4495,5296,-4454,5301,-4410,5218,-4407,5256,-4368,5710,-4443,5662,-4867];
const RESINAS = [2276,-8037,2318,-7789,2334,-7729,2523,-7532,2555,-7490,2667,-7524,3097,-8325,3047,-8511,2756,-8396,2814,-8250];
const CICLO_SR = [2300,-7540,2555,-7330,2555,-7290,2400,-6890,2310,-6890], CICLO_BA = [4020,-6060,4480,-6040,4700,-6040,4930,-5900,4650,-5760,4330,-5760,4020,-5840];

// ---------------------------------------------------------------- vocabulary
// The landmark mesh takes its colours as linear light, which sinks the greys
// of sheet and concrete. Here they are given as they look on the photograph.
const { CREAM, GREY, PALE, coolers, frame, ground, lampAt, red } = plant, { raiseField } = solid, seen = new Map();
const tone = c => { let k = seen.get(c); if (k === undefined) { k = [16, 8, 0].reduce((t, n) => t | Math.round(255 * ((c >> n & 255) / 255) ** .56) << n, 0); seen.set(c, k) } return k };
const face = (p, c, g) => solid.face(p, tone(c), g), beam = (a, b, w, c) => solid.beam(a, b, w, tone(c));
const block = (x, y, z, w, h, d, c, a, g) => solid.block(x, y, z, w, h, d, tone(c), a, g);
const tube = (x, y, z, r, R, h, c, n, top = c, g) => solid.tube(x, y, z, r, R, h, tone(c), n, tone(top), g);
const pipe = (a, b, r, c) => plant.pipe(a, b, r, tone(c)), drum = (a, b, r, c) => plant.drum(a, b, r, tone(c));
const CLAD = -1, SHELL = 0xc4c1b7, ROOF = 0x9d9a96, SOOT = 0x716869, WINE = 0x5f2c31, RED = 0xb8392c;
const dim = p => { let x = 0, z = 0, a = 0; const n = p.length; for (let i = 0; i < n; i += 2) { x += p[i] * 2 / n; z += p[i + 1] * 2 / n; a += (p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]) / 2 } return { x, z, area: abs(a), turn: Math.sign(a) } };
const rect = (x, z, a, L, W) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [x + i * L / 2 * cos(a) - j * W / 2 * sin(a), z + i * L / 2 * sin(a) + j * W / 2 * cos(a)]);
const along = p => { let best = 0, a = 0; for (let i = 0; i < p.length; i += 2) { const u = p[(i + 2) % p.length] - p[i], v = p[(i + 3) % p.length] - p[i + 1], d = hypot(u, v); if (d > best) { best = d; a = atan2(v, u) } } return a };
// Spans of the line at offset v that lie inside the ring, on axes (u, v).
function spans(q, v) {
  const out = [];
  for (let i = 0; i < q.length; i++) { const [a, b] = q[i], [c, d] = q[(i + 1) % q.length]; if (b > v !== d > v) out.push(a + (c - a) * (v - b) / (d - b)) }
  out.sort((a, b) => a - b);
  return out.reduce((l, u, i) => (i % 2 ? l.at(-1).push(u) : l.push([u]), l), [])
}
const meet = (A, B) => A.flatMap(([a, b]) => B.map(([c, d]) => [max(a, c), min(b, d)])).filter(([a, b]) => b - a > 6);

// A mill shed: concrete plinth, corrugated sheet, a strip of cloudy panes that
// glow at night, and gabled bays with skylights over the whole plan.
function nave(p, H, { wall = SHELL, roof = ROOF, stripe = 0, bay = 22, rise = 2.8, vent = 0, panes = true, base = 0, level = NaN, axis = along(p), doors = true } = {}) {
  const { turn } = dim(p), n = p.length;
  if (Number.isNaN(level)) { const e = []; for (let i = 0; i < n; i += 2) e.push(elevation(p[i], p[i + 1])); level = e.sort((a, b) => a - b)[e.length >> 1] }
  const top = level + base + H, dx = cos(axis), dz = sin(axis), foot = base ? level + base : level - 1.5;
  for (let i = 0; i < n; i += 2) {
    const x = p[i], z = p[i + 1], X = p[(i + 2) % n], Z = p[(i + 3) % n], d = hypot(X - x, Z - z); if (d < .2) continue;
    const u = (X - x) / d, v = (Z - z) / d, o = v * turn, q = -u * turn, at = (s, y, r = 0) => [x + u * s + o * r, y, z + v * s + q * r], strip = (y, h, c, r, g = 0, s = 0, S = d) => face([at(s, y, r), at(S, y, r), at(S, y + h, r), at(s, y + h, r)], c, g);
    strip(foot, top + .5 - foot, wall, 0, CLAD);
    if (!base) strip(foot, 3.1, 0xa39e92, .06);
    if (stripe) strip(top - 1.9, 1.5, stripe, .06);
    strip(top + .2, .4, 0x6f7472, .12);
    if (d < 14) continue;
    if (panes && H > 8) for (let s = 3, k = 0; s + 9 < d; s += 11, k++) { const lit = luck(x + s, z) < .55; strip(top - H * .38, min(2.4, H * .14), lit ? 0xb3b09c : 0x7d8d92, .08, lit ? .9 : 0, s, s + 9) }
    if (base || !doors) continue;
    for (let s = 12 + 20 * luck(x, z); s + 7 < d; s += 38 + 30 * luck(z, s)) {
      const m = at(s + 3, 0, 5), h = min(5.6, H * .6);
      if (roadGap(m[0], m[2]) < 0) continue;
      strip(level - .1, h, [0x5c6e78, 0x8a8f8c, 0x4d5b52][floor(luck(s, x) * 3)], .1, 0, s, s + 6); strip(level + h - .1, .35, 0x3d4344, .16, 0, s - .3, s + 6.3);
      const l = at(s + 3, level + h + 1, .5); lampAt(...l);
      site(m[0], m[2], detail => { if (detail && !low) for (let y = .5; y < h; y += .5) quad(at(s, level + y, .13), at(s + 6, level + y, .13), at(s + 6, level + y + .06, .13), at(s, level + y + .06, .13), 0x3f4a50) })
    }
    const mid = at(d / 2, 0, 1);
    site(mid[0], mid[2], detail => { if (detail) for (let s = 1; s < min(d, 120); s += 13) { const A = at(s, 0, .16); box(A[0], level, A[2], .18, H + .3, .18, 0x7c807d, atan2(v, u)) } })
  }
  const ring = []; for (let i = 0; i < n; i += 2) ring.push(new T.Vector2(p[i], p[i + 1]));
  for (const t of T.ShapeUtils.triangulateShape(ring, [])) face(t.map(i => [ring[i].x, top, ring[i].y]), roof);
  // The bays, wherever the plan is wide enough to hold them.
  const q = ring.map(({ x, y }) => [x * dx + y * dz, y * dx - x * dz]), v0 = min(...q.map(e => e[1])), v1 = max(...q.map(e => e[1])), m = max(1, Math.round((v1 - v0) / bay)), w = (v1 - v0) / m;
  const P = (u, v, y) => [u * dx - v * dz, y, u * dz + v * dx];
  for (let k = 0; k < m; k++) {
    const a = v0 + k * w, b = a + w, c = a + w / 2;
    for (const [s, S] of meet(meet(spans(q, a + .3), spans(q, c)), spans(q, b - .3))) {
      face([P(s, a, top + .1), P(S, a, top + .1), P(S, c, top + rise), P(s, c, top + rise)], roof, CLAD); face([P(S, b, top + .1), P(s, b, top + .1), P(s, c, top + rise), P(S, c, top + rise)], roof, CLAD);
      for (const e of [s, S]) face([P(e, a, top), P(e, b, top), P(e, c, top + rise)], wall);
      if (vent && k % vent === 0 && S - s > 30) { const y = top + rise - .4, r = 1.7; for (const e of [-r, r]) face([P(s + 6, c + e, y), P(S - 6, c + e, y), P(S - 6, c + e, y + 1.9), P(s + 6, c + e, y + 1.9)], 0x5d5a5a); face([P(s + 6, c - r - .5, y + 1.9), P(S - 6, c - r - .5, y + 1.9), P(S - 6, c + r + .5, y + 1.9), P(s + 6, c + r + .5, y + 1.9)], 0x837f7c) }
      else for (let e = s + 10; e < S - 8; e += 24) for (const g of [-1, 1]) { const t = .3, T2 = .75, y = f => top + .22 + rise * f, V = f => c + g * w / 2 * (1 - f); face([P(e, V(t), y(t)), P(e + 3, V(t), y(t)), P(e + 3, V(T2), y(T2)), P(e, V(T2), y(T2))], 0xbccaca) }
    }
  }
  return { level, top }
}
// Take over a mapped footprint: no plain house there, near or far.
const taken = new Set();
function claim(p, h) {
  taken.add(p); models.set(p, () => {});
  const b = buildings.find(e => e[1] === p); if (b) b[0] = h;
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  for (let i = floor((x - 3) / 20); i <= (X + 3) / 20; i++) for (let j = floor((z - 3) / 20); j <= (Z + 3) / 20; j++) for (const o of solids.get(i * 10000 + j) || []) if (o.p === p) o.rise = h
}
const roundish = (p, d) => { if (p.length < 16) return false; let r = 0, e = Infinity; for (let i = 0; i < p.length; i += 2) { const t = hypot(p[i] - d.x, p[i + 1] - d.z); r = max(r, t); e = min(e, t) } return e > r * .9 };
// Every shed of a plot, with what is known of some of them: [x, z, height, look].
function plot(ring, special = [], look = {}, least = 160) {
  for (const [, p, style] of buildings) {
    if (style !== 3 || taken.has(p) || models.has(p) || !insideRing(p[0], p[1], ring)) continue;
    const d = dim(p); if (d.area < least || roundish(p, d)) continue;
    const s = special.find(([x, z]) => hypot(x - d.x, z - d.z) < 16), h = s ? s[2] : max(5, min(13, 4 + Math.sqrt(d.area) * .085));
    claim(p, h); if (s && s[3] === null) continue;
    nave(p, h, { ...look, bay: d.area > 2500 ? 22 : 14, rise: d.area > 2500 ? 2.6 : 1.6, wall: [SHELL, 0xb4b7b3, 0xd0c8b8][floor(luck(d.x, d.z) * 3)], ...(s && s[3] || {}) })
  }
}
const base = (x, z) => elevation(x, z);
function yard(ring, ink = '#8c8981', order = 1) {
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ring.length; i += 2) b = [min(b[0], ring[i]), min(b[1], ring[i + 1]), max(b[2], ring[i]), max(b[3], ring[i + 1])];
  const path = pathOf(ring); paint(b, order, c => { c.fillStyle = ink; c.fill(path) })
}
function grove(ring, n, kind = 'pine') {
  yard(ring, landBase, 1.6);
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ring.length; i += 2) b = [min(b[0], ring[i]), min(b[1], ring[i + 1]), max(b[2], ring[i]), max(b[3], ring[i + 1])];
  for (let i = 0; i < n; i++) { const x = b[0] + (b[2] - b[0]) * luck(i, b[0]), z = b[1] + (b[3] - b[1]) * luck(b[1], i); if (insideRing(x, z, ring) && open(x, z, 2.6, 1.5)) tree(x, z, kind, luck(x, z)) }
}
// A shaft in courses; rings name the painted ones by height.
function shaft(x, z, r, h, c, rings = [], taper = .36) {
  const y = ground(x, z), cuts = [...new Set([0, .25, .5, .75, 1, ...rings.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b), R = t => r * (1 - taper * t), n = r > 4 ? 18 : 12;
  for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], t = (a + b) / 2, k = rings.find(([p, q]) => t > p && t < q); tube(x, y + h * a, z, R(a), R(b), h * (b - a), k ? k[2] ?? RED : c, n, 0x2f2d2b) }
  for (const t of h > 120 ? [.33, .66, .985] : [.6, .97]) { tube(x, y + h * t, z, R(t) + 1.2, R(t) + 1.2, .3, GREY, n); for (const s of [0, PI / 2, PI, 3 * PI / 2]) red(x + (R(t) + 1) * cos(s), y + h * t + .5, z + (R(t) + 1) * sin(s)) }
  solidCircle(x, z, r, 'wall')
}
function heap(x, z, r, h, c) {
  const n = 11, y = base(x, z) - .3, at = (i, t) => { const k = r * (1 - t) * (.82 + .36 * luck(i % n + x, t * 9 + z)), a = i * 2 * PI / n; return [x + k * cos(a), y + h * t * (.9 + .2 * luck(z, i % n + t)), z + k * sin(a)] };
  for (const [a, b] of [[0, .55], [.55, .92]]) for (let i = 0; i < n; i++) face([at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], c);
  face(Array.from({ length: n }, (_, i) => at(i, .92)), c); solidCircle(x, z, r * .72, 'wall')
}
// Covered conveyor on trestles, with a transfer tower at every bend.
function gallery(points, w = 4, towers = true) {
  for (let i = 1; i < points.length; i++) {
    const [x, z, h] = points[i - 1], [X, Z, H] = points[i], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, A = base(x, z), a = max(A, 1) + h, b = max(base(X, Z), 1) + H, P = (s, t, y) => [x + u * s - v * t, a + (b - a) * s / d + y, z + v * s + u * t], r = w / 2;
    for (const t of [-r, r]) { face([P(0, t, 0), P(d, t, 0), P(d, t, 3), P(0, t, 3)], 0xa9aaa3, CLAD); for (let s = 6; s < d - 6; s += 17) face([P(s, t * 1.02, 1.5), P(s + 5, t * 1.02, 1.5), P(s + 5, t * 1.02, 2.3), P(s, t * 1.02, 2.3)], luck(s, x) < .4 ? 0xa39a80 : 0x5d6a6e, luck(s, x) < .4 ? 1 : 0) }
    face([P(0, -r, 0), P(d, -r, 0), P(d, r, 0), P(0, r, 0)], 0x6e6f6b); face([P(0, -r, 3), P(d, -r, 3), P(d, 0, 3.7), P(0, 0, 3.7)], 0x8f8b84); face([P(0, r, 3), P(d, r, 3), P(d, 0, 3.7), P(0, 0, 3.7)], 0x8f8b84);
    for (let s = 14; s < d - 8; s += 26) for (const t of [-r, r]) {
      const top = P(s, t, 0), f = t * 1.5, q = [top[0] - v * (f - t), top[2] + u * (f - t)], g = base(...q);
      if (roadGap(...q) < 1.2) continue;
      pipe([q[0], min(g, -3 + 3 * (g > 0)) - .3, q[1]], top, .34, 0x9c9a92); if (g > .3) solidBox(q[0], q[1], .7, .7, 0, 'wall')
    }
    if (towers && i < points.length - 1 && roadGap(X, Z) > 5) { const g = base(X, Z) - 1; block(X, g, Z, 9, b - g + 7, 9, 0xb9b6ac, atan2(v, u), CLAD); block(X, b + 6, Z, 9.6, .5, 9.6, GREY, atan2(v, u)); red(X, b + 7, Z); if (g > -.6) solidBox(X, Z, 9, 9, atan2(v, u), 'building').rise = b - g + 6 }
  }
}
// Hull with a pointed bow at +s and the house on the stern.
function ship(x, z, a, L, B, y, H, { hull = 0x9b3a2c, boot = 0x6d2a24, deck = 0x8c4a3c, house = 0xf0eee6, gear = 0, wet = .3, funnel = 0x25364a, dish = 1 } = {}) {
  const at = (s, t, h) => [x + cos(a) * s - sin(a) * t, y + h, z + sin(a) * s + cos(a) * t];
  const half = s => { const q = 2 * s / L; return B / 2 * (q > .62 ? Math.sqrt(max(.0004, 1 - ((q - .62) / .38) ** 2)) : q < -.86 ? .8 + .2 * (q + 1) / .14 : 1) }, cuts = [-1, -.86, -.4, 0, .4, .62, .74, .84, .92, .97, 1].map(q => q * L / 2);
  const low0 = s => half(s) * (dish ? .72 : .94), W = H * wet;
  for (let i = 1; i < cuts.length; i++) for (const e of [-1, 1]) {
    const s = cuts[i - 1], S = cuts[i];
    face([at(s, low0(s) * e, 0), at(S, low0(S) * e, 0), at(S, half(S) * e, W), at(s, half(s) * e, W)], boot); face([at(s, half(s) * e, W), at(S, half(S) * e, W), at(S, half(S) * e, H), at(s, half(s) * e, H)], hull);
    face([at(s, 0, H - .9), at(S, 0, H - .9), at(S, half(S) * e, H - .9), at(s, half(s) * e, H - .9)], deck); if (dish) face([at(s, 0, 0), at(S, 0, 0), at(S, low0(S) * e, 0), at(s, low0(s) * e, 0)], boot)
  }
  const e = -L / 2, h = half(e); face([at(e, -h * .72, 0), at(e, h * .72, 0), at(e, h, W), at(e, -h, W)], boot); face([at(e, -h, W), at(e, h, W), at(e, h, H), at(e, -h, H)], hull);
  const on = (s, t, k, l, g, w, c, glow = 0) => { const p = at(s, t, k); block(p[0], p[1], p[2], l, g, w, c, a, glow) }, D = H - .9, s0 = e + L * .1;
  on(s0, 0, D, L * .075, 12, B * .84, house); on(s0 + 1, 0, D + 12, L * .05, 2.8, B, house); on(s0 + L * .027 + 1, 0, D + 12.8, .3, 1.3, B * .9, 0x23333d);
  for (let k = 0; k < 4; k++) on(s0 + L * .0385, 0, D + 1.8 + k * 2.7, .2, .9, B * .74, luck(k, x) < .5 ? 0x8d8c7c : 0x33434d, luck(k, x) < .5 ? 1 : 0);
  on(e + L * .035, 0, D, L * .035, 15, B * .3, funnel); for (const s of [s0, L * .46]) { const p = at(s, 0, D + (s > 0 ? 9 : 19)); red(...p) } on(L * .455, 0, D, .5, 9, .5, 0xd8d6cb);
  for (let k = 0; k < gear; k++) { const s = L * (-.2 + .52 * k / max(1, gear - 1)); const A = at(s, 0, D), b = at(s, 0, D + 13), c = at(s + L * .12, 0, D + 12); tube(A[0], A[1], A[2], 1.1, .9, 13, 0xd9d3c2, 9); pipe(b, c, .5, 0xd9d3c2) }
  for (let k = 0; k < 5; k++) on(L * (-.24 + .148 * k), 0, D, L * .11, 1.6, B * .62, [0x6b3b31, 0x7c4a3b][k % 2]);
  localObstacle([at(e, -h, 0), at(e, h, 0), at(L * .32, B / 2, 0), at(L / 2, 0, 0), at(L * .32, -B / 2, 0)].flatMap(p => [p[0], p[2]]), 'building', H).rise = H
}
// Concrete deck on piles over the water, walkable.
function jetty(x, z, X, Z, w, top) {
  const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, a = atan2(v, u), P = (s, t) => [x + u * s - v * t, z + v * s + u * t];
  block((x + X) / 2, top - 1.2, (z + Z) / 2, d, 1.2, w, 0xb4b0a4, a); for (const t of [-.5, .5]) { const A = P(0, t * w), B = P(d, t * w); beam([A[0], top + .1, A[1]], [B[0], top + .1, B[1]], .5, 0xc99a24) }
  for (let s = 4; s < d; s += 11) for (const t of [-.4, .4]) { const p = P(s, t * w); tube(p[0], -5, p[1], .55, .55, top + 4, 0x8a867a, 7) }
  for (let s = 9; s < d; s += 26) { const p = P(s, w * .42); tube(p[0], top, p[1], .3, .24, .6, 0x23282b, 7); const l = P(s + 8, -w * .44); block(l[0], top, l[1], .2, 8, .2, GREY); lampAt(l[0], top + 8, l[1]) }
  floorObstacle([P(0, -w / 2), P(d, -w / 2), P(d, w / 2), P(0, w / 2)].flat(), top).fill = true
}
// Slewing tower crane of a yard.
function towerCrane(x, z, h, a, c = RED) {
  if (!open(x, z, 2.2, 1)) return;
  const y = ground(x, z), u = cos(a), v = sin(a), P = (s, t, k) => [x + u * s - v * t, y + k, z + v * s + u * t];
  block(x, y, z, 5, 1.4, 5, 0xa9a69b, a); for (let k = 0; k < h; k += 5) { const q = floor(k / 5) % 2 ? 0xf0eee6 : c; for (const s of [-1, 1]) for (const t of [-1, 1]) pipe(P(s, t, k), P(s, t, k + 5), .13, q); beam(P(-1, -1, k), P(1, 1, k + 5), .16, q); beam(P(1, -1, k), P(-1, 1, k + 5), .16, q) }
  block(...P(0, 0, h), 3, 2.6, 2.6, 0xf0eee6, a); for (const t of [-.8, .8]) pipe(P(-14, t, h + 2.8), P(44, t, h + 2.8), .16, c); pipe(P(0, 0, h + 9), P(40, 0, h + 4), .13, c); pipe(P(0, 0, h + 9), P(-13, 0, h + 3), .13, c); pipe(P(0, 0, h + 2), P(0, 0, h + 9), .3, c); pipe(P(0, 0, h + 4.4), P(44, 0, h + 4.4), .13, c);
  for (let s = 2; s < 44; s += 4) beam(P(s, 0, h + 2.8), P(s + 2, 0, h + 4.4), .14, c); block(...P(-12, 0, h + .4), 4, 2.6, 2, 0x8f8c84, a); pipe(P(30, 0, h + 2.8), P(30, 0, h * .45), .06, GREY); block(...P(30, 0, h * .45 - 1), 1, 1, .6, 0xc99a24, a); red(...P(0, 0, h + 9.3)); solidBox(x, z, 5, 5, a, 'wall')
}
function letters(text, x, y, z, nx, nz, w, h, ink = '#f3f1ea', back = null) {
  const map = sheet(1024, 192, c => { if (back) { c.fillStyle = back; c.fillRect(0, 0, 1024, 192) } c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 170px Arial, sans-serif'; const m = c.measureText(text).width; c.save(); c.translate(512, 102); c.scale(min(1.3, 960 / m), 1); c.fillText(text, 0, 0); c.restore() });
  const r = [nz * w / 2, -nx * w / 2], L = [x - r[0], z - r[1]], R = [x + r[0], z + r[1]];
  raiseSheet([L[0], y, L[1], R[0], y, R[1], R[0], y + h, R[1], L[0], y, L[1], R[0], y + h, R[1], L[0], y + h, L[1]], [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], panel(map))
}

// ------------------------------------------------------------------- Acerinox
const TURN = -.285; // the mill lies this far off the compass
{
  yard(ACERINOX);
  plot(ACERINOX, [
    [866, -5671, 15, { wall: 0xb5b0a8, roof: 0x8d8887, bay: 26, rise: 3, vent: 3, axis: TURN }],
    [1378, -5587, 20, { wall: 0xa9a39c, roof: 0x9b9390, bay: 28, rise: 3.4, vent: 2, axis: TURN }],
    [1590, -5619, 32, { wall: 0x9a8f8b, roof: 0x84736f, bay: 21, rise: 3.6, vent: 1, axis: TURN }],
    [1596, -5516, 17, { wall: 0xb9b3aa, roof: 0xa09a94, bay: 26, vent: 3, axis: TURN }],
    [914, -5319, 16, { wall: 0xd5d3cb, roof: 0xb4b2ac, stripe: 0x35649a, axis: TURN }],
    [1057, -5571, 14, { wall: 0xc9c5bb, roof: 0xb3aea6, axis: TURN }], [899, -5501, 13, { wall: 0xc9c5bb, roof: 0xb3aea6 }], [810, -5376, 12, { roof: 0xb4b2ac, stripe: 0x35649a }], [1354, -5798, 11], [532, -5567, 9]
  ], { wall: SHELL }, 200);
  // Halls that rise over the common roof: the hot mill, its furnaces and the
  // melt shop, black with smoke on the picture.
  const y = base(866, -5671);
  for (const [x, z, L, W, from, h, look] of [
    [855, -5668, 330, 40, 15, 11, { wall: 0x8d8583, roof: SOOT, vent: 1 }], [905, -5722, 250, 26, 15, 6, { wall: 0x9b9492, roof: 0x7d7575 }], [1118, -5812, 78, 190, 15, 7, { wall: 0xc4c1b7, roof: 0xaaa6a0 }],
    [1470, -5668, 210, 30, 20, 15, { wall: 0x8d8280, roof: 0x6f5f5d, vent: 1 }]]) nave(rect(x, z, L > W ? TURN : TURN, L, W), h, { ...look, base: from, level: y, axis: TURN });
  // The two vertical annealing towers, the tallest and darkest of the mill.
  for (const [x, z, h] of [[1170.5, -5644.3, 64], [907, -5507, 58]]) {
    block(x, y - 1, z, 42, h + 1, 21, WINE, TURN, CLAD); block(x, y + h, z, 43, 1.2, 22, 0xe5e1d6, TURN); block(x, y + h + 1.2, z, 28, 3, 10, 0xd8d3c6, TURN);
    for (let k = 9; k < h; k += 11) { block(x, y + k, z, 42.8, .5, 21.8, 0x3f2124, TURN); for (const s of [-15, 0, 15]) { const e = [x + cos(TURN) * s + sin(TURN) * 10.7, z + sin(TURN) * s - cos(TURN) * 10.7], f = [x + cos(TURN) * s - sin(TURN) * 10.7, z + sin(TURN) * s + cos(TURN) * 10.7]; for (const q of [e, f]) block(q[0], y + k + 4, q[1], 4, 1.6, .3, 0xa79c84, TURN, luck(q[0], k) < .6 ? .9 : 0) } }
    for (const s of [-20, 20]) for (const t of [-9.5, 9.5]) red(x + cos(TURN) * s - sin(TURN) * t, y + h + 1.6, z + sin(TURN) * s + cos(TURN) * t); solidBox(x, z, 42, 21, TURN, 'building').rise = h
  }
  for (const [x, z, r, h, c] of [[742, -5648, 2.4, 52, 0xb7b1a6], [812, -5700, 2.2, 46, 0xb7b1a6], [892, -5690, 2.8, 60, 0xa9a197], [985, -5722, 2.2, 48, 0xc2bcb0], [1060, -5690, 1.8, 42, 0xc2bcb0], [1420, -5684, 2.6, 58, 0xa9a197], [1530, -5700, 3, 66, 0xb7b1a6], [690, -5560, 1.6, 34, 0xc2bcb0]]) shaft(x, z, r, h, c, [[.86, .93], [.96, 1]], .2);
  // Dust plant of the melt shop: bag houses, hoppers and the great ducts.
  for (const [x, z] of [[1563, -5732], [1592, -5742]]) {
    const g = base(x, z), a = TURN + PI / 2; if (!open(x, z, 12, 1)) continue;
    block(x, g + 6, z, 52, 17, 17, 0x7f7c78, a, CLAD); block(x, g + 23, z, 53, .6, 18, GREY, a);
    for (let s = -21; s < 24; s += 10.5) for (const t of [-5, 5]) { const X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; tube(X, g + 1.6, Z, .5, 4.4, 4.6, 0x918e88, 4); block(X, g, Z, .5, 6, .5, GREY, a) }
    solidBox(x, z, 52, 17, a, 'building').rise = 23
  }
  for (const t of [0, 6]) { pipe([1520 + t, y + 37, -5672], [1563 + t, y + 30, -5712], 2.3, 0x8d8882); pipe([1563 + t, y + 30, -5712], [1563 + t, y + 16, -5722], 2.3, 0x8d8882) }
  // Clarifiers and the water works in the north corner.
  for (const [x, z, r] of [[1502, -5763, 15], [1446, -5764, 7], [1677, -5566, 11], [1313, -5876, 8], [1322, -5855, 6]]) { if (!open(x, z, r, 1)) continue; const g = base(x, z); tube(x, g - 1, z, r, r, 3, 0xb7b3a6, 20, 0x35504f); beam([x - r, g + 2.6, z], [x + r, g + 2.6, z], 1.2, GREY); tube(x, g + 2, z, 1, 1, 1.6, GREY, 8); solidCircle(x, z, r, 'wall') }
  // Slag, lime and scrap by the water, coils and slabs under the open sky.
  for (const [x, z, r, h, c] of [[1425, -5330, 17, 9, 0xd4d0c6], [1460, -5270, 22, 11, 0xc9c5ba], [1445, -5210, 16, 8, 0xd9d6cd], [1480, -5140, 21, 10, 0xc2beb3], [1520, -5095, 13, 6, 0xd4d0c6], [1545, -5330, 19, 9, 0x77706a], [1590, -5280, 16, 8, 0x847a72], [1625, -5335, 14, 7, 0x6b655f], [1575, -5235, 13, 6, 0x9a8f86], [1690, -5400, 18, 6, 0xa2694f], [1725, -5345, 15, 5, 0xb07a5c], [1770, -5330, 10, 4, 0x5f86a0]]) if (open(x, z, r * .7, 1)) heap(x, z, r, h, c);
  for (let i = 0; i < 150; i++) { // scrap thrown about the heaps
    const x = 1530 + 110 * luck(i, 1), z = -5350 + 130 * luck(1, i), s = .6 + 1.7 * luck(i, i); if (open(x, z, 1.5, .5)) block(x, base(x, z) - .1, z, s * 1.7, s * .6, s, [0x6f6a66, 0x8a5f49, 0x989a98, 0x55595b][i % 4], i)
  }
  for (const [x0, z0, n, m] of [[1395, -5445, 9, 4], [1235, -5440, 6, 3], [700, -5250, 8, 4], [470, -5505, 6, 3], [620, -5545, 5, 3]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const s = i * 4.6, t = j * 5.4, x = x0 + s * cos(TURN) - t * sin(TURN), z = z0 + s * sin(TURN) + t * cos(TURN), g = base(x, z); if (!open(x, z, 1.4, 1) || luck(x, z) < .15) continue;
    // A coil lies on its side: a ring with a dark eye.
    const a = TURN, c = [0xc6cacb, 0xb1b7b9, 0xd3d3cd][floor(luck(z, x) * 3)]; drum([x - .7 * cos(a), g + 1.05, z - .7 * sin(a)], [x + .7 * cos(a), g + 1.05, z + .7 * sin(a)], 1, c); solidCircle(x, z, .9, 'wall')
  }
  grove([850, -5385, 880, -5480, 1060, -5555, 1190, -5560, 1195, -5510, 1010, -5450, 905, -5375], 90); grove([1165, -5385, 1265, -5400, 1330, -5220, 1300, -5190, 1190, -5260], 60); grove([420, -5290, 520, -5360, 570, -5330, 540, -5250, 470, -5245], 30);
  // A bulk carrier takes the berth inside the basin.
  ship(1838, -5118, atan2(-262, -110), 150, 22, -.6, 9.5, { hull: 0x2b4a63, boot: 0x8c3a2e, deck: 0x7a4a3c, gear: 3, dish: 0, wet: .22 });
  letters('ACERINOX', 1170.5 - sin(TURN) * 10.8, y + 50, -5644.3 + cos(TURN) * 10.8, -sin(TURN), cos(TURN), 34, 6.4)
}

// --------------------------------------------------- the coal station
{
  yard(TERMICA, '#8a867b');
  const store = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - 1556, d.z + 6322) < 12 && d.area > 20000 });
  plot(TERMICA, [[1556, -6322, 30, null], [1787, -5904, 30, { wall: 0xaab3b2, roof: 0x8b8f8c, bay: 21, vent: 2 }], [2031, -5281, 17, { wall: 0x9c978d, roof: 0x7f7a73, bay: 38, rise: 6, panes: false }], [1814, -5803, 29, { wall: 0x8e9594, roof: 0x9aa09d, bay: 14, panes: false }], [1669, -6002, 11, { bay: 12 }], [1769, -6048, 12], [1847, -6102, 10], [1829, -5875, 24, { wall: 0xaab3b2 }], [1799, -5844, 64, null]]);
  // The domed coal store: pale sheet hung from red trusses outside the roof.
  if (store) {
    const { x, z } = dim(store[1]), a = -.285, L = 224, W = 182, g = base(x, z), u = cos(a), v = sin(a), P = (s, t, y) => [x + u * s - v * t, g + y, z + v * s + u * t], E = 12, K = 30;
    const roof = t => K - (K - E) * abs(t) / (W / 2);
    for (const e of [-1, 1]) {
      face([P(-L / 2, e * W / 2, -1.5), P(L / 2, e * W / 2, -1.5), P(L / 2, e * W / 2, E), P(-L / 2, e * W / 2, E)], 0xd9d6cc, CLAD); face([P(-L / 2, e * W / 2, E), P(L / 2, e * W / 2, E), P(L / 2, 0, K), P(-L / 2, 0, K)], 0xd6d4cb, CLAD);
      face([P(e * L / 2, -W / 2, -1.5), P(e * L / 2, W / 2, -1.5), P(e * L / 2, W / 2, E), P(e * L / 2, 0, K), P(e * L / 2, -W / 2, E)], 0xdedbd1, CLAD);
      for (let i = 0; i < 14; i++) {
        const s = (i + .5) * L / 14 - L / 2, A = e * W / 2, B = e * W * .16, n = 6, top = q => P(s, A + (B - A) * q, roof(A + (B - A) * q) + 7.5 * (1 - q) + .5), bot = q => P(s, A + (B - A) * q, roof(A + (B - A) * q) + .4);
        pipe(P(s, A + e * .8, -1), P(s, A + e * .8, E + 8), .42, RED); pipe(P(s, A + e * 6, -1), P(s, A + e * .8, E + 8), .34, RED); pipe(top(0), top(1), .42, RED);
        for (let k = 0; k < n; k++) { pipe(bot(k / n), top((k + .5) / n), .2, RED); pipe(top((k + .5) / n), bot((k + 1) / n), .2, RED) }
        solidBox(P(s, A + e * 6, 0)[0], P(s, A + e * 6, 0)[2], .9, .9, a, 'wall')
      }
    }
    for (const t of [-2, 2]) face([P(-L * .44, t, K - .6), P(L * .44, t, K - .6), P(L * .44, t, K + 2.4), P(-L * .44, t, K + 2.4)], 0x7d6660); face([P(-L * .44, -2.6, K + 2.4), P(L * .44, -2.6, K + 2.4), P(L * .44, 2.6, K + 2.4), P(-L * .44, 2.6, K + 2.4)], 0x8f7a73);
  }
  shaft(1818, -5710, 9.4, 228, 0x9f9c95, [[.862, .882], [.902, .922], [.942, .962], [.982, 1]], .34);
  // Boiler house: a hung furnace in an open steel frame, bunkers and ducts.
  const g = base(1797, -5846), a = -.285, at = (s, t) => [1797 + cos(a) * s - sin(a) * t, -5846 + sin(a) * s + cos(a) * t], B = (s, t, y, l, h, w, c, k = CLAD) => { const [x, z] = at(s, t); block(x, g + y, z, l, h, w, c, a, k) };
  B(0, 0, 12, 34, 46, 28, 0x9fabad); B(0, 0, 58, 25, 6, 18, 0x8b9798); B(-6, 0, 64, 8, 5, 8, 0xb9beba); B(0, -17, 0, 38, 40, 7, 0xb4bab6);
  for (const s of [-21, -10.5, 0, 10.5, 21]) for (const t of [-18.5, 18.5]) { const [x, z] = at(s, t); block(x, g - 1, z, .9, 63, .9, 0xa6a49a, a) }
  for (let k = 8; k < 62; k += 9) { for (const t of [-18.5, 18.5]) B(0, t, k, 43, .5, 1.6, 0x8d918e, 0); for (const s of [-21, 21]) B(s, 0, k, 1.6, .5, 37, 0x8d918e, 0); for (const s of [-14, 0, 14]) for (const t of [-19, 19]) lampAt(at(s, t)[0], g + k + 1.6, at(s, t)[1]) }
  for (const [s, t] of [[-20, -18], [20, 18], [-20, 18], [20, -18]]) red(at(s, t)[0], g + 63, at(s, t)[1]);
  pipe([1803, g + 24, -5826], [1812, g + 24, -5782], 3, 0x8d9594); pipe([1812, g + 24, -5782], [1817, g + 20, -5719], 3, 0x8d9594);
  // Gypsum plant beside the stack, and the ash silo near the shore.
  for (const [x, z, r, h, c] of [[1846, -5748, 7, 34, 0xc7cbc6], [1862, -5732, 5, 22, 0xb9beba], [1838, -5686, 4, 16, PALE], [1850, -5670, 6, 13, CREAM]]) if (open(x, z, r, .5)) { tube(x, base(x, z) - 1, z, r, r, h, c, 14); tube(x, base(x, z) + h - 1, z, r, r * .3, r * .5, 0xaeb3ae, 14); solidCircle(x, z, r, 'wall') }
  if (open(2140, -5522, 12, 1)) { const y = base(2140, -5522); tube(2140, y - 1, -5522, 11, 11, 49, 0xaca9a1, 20, 0x8f8c84); for (const h of [12, 24, 36]) tube(2140, y + h, -5522, 11.15, 11.15, .8, 0x928f87, 20); block(2134, y + 46, -5522, 13, 12, 9, 0xb4b1a8, .2, CLAD); red(2140, y + 59, -5522); solidCircle(2140, -5522, 11, 'wall') }
  // Coal came off the ship on belts all the way to the store and the bunkers.
  gallery([[2112, -4950, 11], [2047, -5165, 12], [1950, -5352, 14], [1908, -5458, 17], [2160, -5567, 15], [2010, -5852, 16], [1876, -5806, 34], [1812, -5862, 56]]);
  gallery([[2160, -5567, 15], [1846, -6236, 12], [1806, -6385, 20], [1700, -6372, 26]]); gallery([[2172, -5561, 9], [1862, -6232, 9]], 4, false);
  // The L-shaped berth and its grab unloader.
  jetty(2131, -4928, 1806, -4797, 19, 3.8);
  { const x = 2060, z = -4899, a = atan2(131, -325), u = cos(a), v = sin(a), P = (s, t, h) => [x + u * s - v * t, 3.8 + h, z + v * s + u * t], c = 0x8b9596;
    for (const s of [-8, 8]) for (const t of [-7.5, 7.5]) pipe(P(s, t, 0), P(s * .7, t, 24), .8, c); for (const t of [-7.5, 7.5]) { pipe(P(-6, t, 24), P(6, t, 24), .7, c); pipe(P(-8, t, 6), P(8, t, 6), .5, c) } block(...P(0, 0, 24), 11, 7, 18, 0xa9b0ae, a, CLAD);
    for (const s of [-2.5, 2.5]) { pipe(P(s, 24, 30), P(s, -44, 34), .6, c); pipe(P(s, 0, 46), P(s, -40, 35), .2, c); pipe(P(s, 0, 46), P(s, 22, 31), .2, c); pipe(P(s, 0, 31), P(s, 0, 46), .45, c) } for (let t = -40; t < 22; t += 7) beam(P(-2.5, t, 32), P(2.5, t + 3.5, 32), .3, c); tube(...P(0, 4, 14), 1, 5, 7, 0x7d8586, 4); red(...P(0, 0, 47)); red(...P(0, -44, 35)) }
  grove([1905, -5700, 1890, -5790, 1970, -5800, 2030, -5690, 2060, -5600, 1960, -5570, 1990, -5650], 70); grove([1290, -6200, 1400, -6190, 1420, -6140, 1300, -6120], 20)
}

// -------------------------------------------------- combined-cycle plants
// Turbine hall, waste-heat boiler with its drums and one plain stack per unit.
function unit(sx, sz, hx, hz, reach, h = 62) {
  const a = atan2(hz - sz, hx - sx), u = cos(a), v = sin(a), g = base(sx, sz), at = (s, t) => [sx + u * s - v * t, sz + v * s + u * t], B = (s, t, y, l, k, w, c, f = 0) => { const [x, z] = at(s, t); block(x, g + y, z, l, k, w, c, a, f) };
  shaft(sx, sz, 3.6, h, 0xaaa69d, [[.93, 1, 0x8d5647]], .06); B(5, 0, 6, 9, 14, 7, 0x9aa3a3);
  B(17, 0, 3, 17, 24, 12, 0x98a2a3, CLAD); B(17, 0, 27, 18, .5, 14, GREY); for (const k of [9, 16, 22]) { B(17, 0, k, 18.6, .3, 14.6, GREY); for (const t of [-7, 7]) lampAt(at(17, t)[0], g + k + 1.6, at(17, t)[1]) }
  for (const s of [11, 17, 23]) { const A = at(s, -4), C = at(s, 4); drum([A[0], g + 29, A[1]], [C[0], g + 29, C[1]], 1, PALE) } for (const s of [9, 25]) for (const t of [-6, 6]) B(s, t, -1, .6, 5, .6, 0xa6a49a);
  if (reach > 28) { B((26 + reach) / 2, 0, 4, reach - 25, 8, 6, 0x8f9a9b); B(reach - 5, 0, 12, 9, 10, 13, 0xc7ccc9, CLAD) } for (const t of [-9, 9]) pipe([...at(8, t * .6)].flatMap((q, i) => i ? [g + 20, q] : [q]), [...at(reach, t)].flatMap((q, i) => i ? [g + 9, q] : [q]), .5, PALE);
  solidBox(...at(15, 0), 26, 13, a, 'building').rise = 27
}
function wetCells(p, H, n) { // a row of cooling cells with a fan on each
  const a = along(p), { x, z } = dim(p), g = base(x, z), q = p.map((e, i) => i % 2 ? 0 : (e - x) * cos(a) + (p[i + 1] - z) * sin(a)), L = 2 * max(...q), W = dim(p).area / L; claim(p, H);
  block(x, g - 1, z, L, 3, W, 0xa09c91, a); block(x, g + 2, z, L * .99, H - 4, W * .86, 0x59605f, a); block(x, g + H - 3, z, L, 3, W, 0xb9beba, a, CLAD);
  for (let i = 0; i <= n; i++) for (const t of [-.47, .47]) { const s = (i / n - .5) * L; block(x + cos(a) * s - sin(a) * t * W, g + 1, z + sin(a) * s + cos(a) * t * W, .9, H - 3, .9, 0xa8a59b, a) }
  for (let i = 0; i < n; i++) { const s = ((i + .5) / n - .5) * L, X = x + cos(a) * s, Z = z + sin(a) * s; tube(X, g + H, Z, 6.2, 5.6, 3.4, 0xc6cac6, 14, 0x2f3638); for (let k = 0; k < 4; k++) beam([X, g + H + 3.45, Z], [X + 5.2 * cos(k * PI / 2 + i), g + H + 3.45, Z + 5.2 * sin(k * PI / 2 + i)], .9, 0x9aa19e) }
}
{
  yard(CICLO_SR, '#a39f95'); yard(CICLO_BA, '#96938a', .9);
  for (const [x, z] of [[2410, -7173], [2388, -7071]]) { const b = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - x, d.z - z) < 9 && d.area > 900 }); if (b) wetCells(b[1], 12, 5) }
  plot(CICLO_SR, [[2418, -7234, 24, { wall: 0xb9bfb8, roof: 0x9aa195, bay: 33, rise: 2, stripe: 0x5a7f78 }], [2420, -7308, 24, { wall: 0xb9bfb8, roof: 0x9aa195, bay: 33, rise: 2, stripe: 0x5a7f78 }], [2359, -7457, 9, { roof: 0x9aa195 }], [2428, -7260, 11], [2434, -7334, 11]]);
  unit(2482, -7320, 2420, -7313, 31); unit(2479, -7247, 2418, -7240, 31);
  plot(CICLO_BA, [[4244, -5961, 25, { wall: 0xd3d5cf, roof: 0xe0dfd8, bay: 44, rise: 1.6, stripe: 0x4d8ca0 }], [4251, -5900, 25, { wall: 0xd3d5cf, roof: 0xe0dfd8, bay: 44, rise: 1.6, stripe: 0x4d8ca0 }], [4597, -5863, 27, { wall: 0xb3b2a9, roof: 0x8b8880, bay: 36, rise: 2 }], [4657, -5926, 14, { wall: 0xddd8c9, roof: 0xd8d0be, bay: 49, rise: 5 }], [4452, -5886, 22, { wall: 0xaeb8ba, roof: 0xc3c6c1, bay: 20 }], [4489, -5870, 22, { wall: 0xaeb8ba, roof: 0xc3c6c1, bay: 20 }]]);
  unit(4174, -5959, 4244, -5961, 46); unit(4181, -5896, 4251, -5898, 46); unit(4438, -5827, 4447, -5866, 24, 70); unit(4469.5, -5815, 4481, -5850, 24, 70)
}

// ------------------------------------------------- the plastics works
{
  yard(RESINAS, '#918e86', .9);
  // Resin towers: a concrete frame of open floors with blue sheet on the first
  // bays, vessels on top and a stair tower at one end.
  const tower = (x, z, a, L, W, n, h = 5.6) => {
    if (!open(x, z, min(L, W) * .5, 1)) return;
    const y = base(x, z), P = (s, t) => [x + cos(a) * s - sin(a) * t, z + sin(a) * s + cos(a) * t], H = n * h, B = (s, t, k, l, g, w, c, f = 0) => { const q = P(s, t); block(q[0], y + k, q[1], l, g, w, c, a, f) }, m = max(2, Math.round(L / 7));
    for (let i = 0; i <= m; i++) for (const t of [-.5, 0, .5]) B((i / m - .5) * L, t * W, -1, .8, H + 1, .8, 0xb9b4a8);
    for (let k = 1; k <= n; k++) { B(0, 0, k * h - .5, L + 1, .7, W + 1, 0xb0aba0); for (const t of [-.54, .54]) { for (const s of [-.3, .1, .4]) lampAt(P(s * L, t * W)[0], y + k * h - 1.2, P(s * L, t * W)[1]); B(0, t * W, k * h + 1.1, L, .12, .12, 0xd8c35a) } if (k < n) for (let i = 0; i < m; i++) if (luck(i + k, x) < .6) { const q = P(((i + .5) / m - .5) * L, (luck(k, i) - .5) * W * .5); tube(q[0], y + (k - 1) * h + .2, q[1], 1.6, 1.6, h * .8, [CREAM, PALE, 0xaab4b6][i % 3], 9) } }
    B(-L * .34, 0, 0, L * .3, H * .82, W * .99, 0x4f7391, CLAD); B(L * .5 + 2.6, 0, 0, 5, H + 4, 7, 0xb9b4a8); for (const s of [-.2, .1, .3]) { const q = P(s * L, 0); tube(q[0], y + H, q[1], 2.2, 2.2, 7 + 5 * luck(s, z), PALE, 11); red(q[0], y + H + 12, q[1]) }
    solidBox(x, z, L, W, a, 'building').rise = H
  };
  const silos = (x, z, a, n, m, r, h) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = (i - (n - 1) / 2) * r * 2.15, t = (j - (m - 1) / 2) * r * 2.15, X = x + cos(a) * s - sin(a) * t, Z = z + sin(a) * s + cos(a) * t; if (!open(X, Z, r, .8)) continue; const y = base(X, Z); tube(X, y + 3, Z, r * .3, r, 3, 0xb4b8b5, 12); tube(X, y + 6, Z, r, r, h - 6, 0xd3d6d2, 12); tube(X, y + h, Z, r, r * .2, r * .4, 0xc2c6c2, 12); for (let k = 0; k < 4; k++) block(X + r * .8 * cos(k * PI / 2), y, Z + r * .8 * sin(k * PI / 2), .35, 6, .35, GREY); solidCircle(X, Z, r, 'wall') } };
  const b = buildings.find(([, p]) => { const d = dim(p); return hypot(d.x - 2918, d.z + 8254) < 14 && d.area > 2000 }); if (b) { claim(b[1], 34); const d = dim(b[1]), y = base(d.x, d.z); nave(b[1], 9, { wall: 0x9ea7a8, roof: 0x8f9391, panes: false }); for (const [s, t, h] of [[-22, 4, 34], [0, -3, 41], [22, 5, 30]]) frame(d.x + s, d.z + t, -.25, 15, 13, Math.round(h / 5)) }
  const T2 = -.27;
  plot(RESINAS, [[2869, -8102, 13, { wall: 0xe0ded5, roof: 0xe6e4dc, stripe: 0x3f78a8, bay: 35 }], [2484, -8061, 13, { wall: 0x9db7c9, roof: 0x84a5bd, stripe: 0x3f78a8 }], [2840, -8319, 11, { wall: 0xc2aaa2, roof: 0xa8827a }], [3006, -8414, 11, { wall: 0xd8d5cb, roof: 0xbdbab1 }]]);
  for (const [x, z, L, W, n] of [[2648, -8033, 30, 18, 6], [2679, -8080, 22, 16, 7], [2523, -7970, 32, 18, 6], [2721, -7975, 22, 16, 7], [2560, -7935, 26, 14, 4], [2853, -8000, 28, 14, 5], [2800, -8068, 30, 13, 3], [2525, -7890, 24, 14, 4], [2936, -8006, 26, 12, 4]]) tower(x, z, T2, L, W, n);
  silos(2526, -7860, T2, 3, 1, 5.5, 26); silos(2836, -7946, T2, 3, 2, 5, 25); silos(2600, -8005, T2, 6, 2, 2.4, 19); silos(2775, -8015, T2, 5, 2, 2.4, 19); shaft(2690, -8052, 2.6, 62, 0x8d8f8c, [[.9, 1]], .15); shaft(2508, -7930, 1.9, 48, 0xb0aca2, [[.9, 1]], .15);
  for (const [x, z, a, L, W] of [[2755, -8165, 1.31, 44, 11], [2765, -8140, 1.31, 30, 9]]) if (open(x, z, 6, 1)) coolers(x, z, a, L, W, 7);
  // Containers wait for their granulate along the south road.
  const CAN = [0x2f6f8c, 0xa5482f, 0x3f7a55, 0xd0c9b8, 0xc78a2e, 0x7b3f52];
  for (const [x0, z0, n, m] of [[2465, -7800, 13, 2], [2560, -7838, 9, 3], [2885, -8060, 14, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = i * 6.6, t = j * 2.7, x = x0 + s * cos(T2) - t * sin(T2), z = z0 + s * sin(T2) + t * cos(T2), k = 1 + floor(luck(x, z) * 3); if (!open(x, z, 2.6, .8)) continue; for (let l = 0; l < k; l++) block(x, base(x, z) + l * 2.6, z, 6.06, 2.55, 2.44, CAN[floor(luck(x + l, z) * 6)], T2); solidBox(x, z, 6.1, 2.44, T2, 'building').rise = k * 2.6 }
}

// ------------------------------------------------------------ the shipyard
{
  yard(ASTILLERO, '#8f897e');
  plot(ASTILLERO, [[5537, -4934, 15, { wall: 0xcfc6b6, roof: 0xa4564b, bay: 20, rise: 3, vent: 2 }], [5423, -4917, 9, { wall: 0xcfc6b6, roof: 0xa4564b }]], {}, 120);
  const a = -.077, at = (s, t) => [5440 + cos(a) * s - sin(a) * t, -4792 + sin(a) * s + cos(a) * t], y = .75;
  // The graving dock lies in the ground of the map, which is low there: walls
  // stand over it instead, with the bottom stained by rust.
  yard(rect(...at(0, 0), a, 384, 46), '#6d5a4e', 1.7);
  for (let i = 0; i < 26; i++) yard(rect(...at(-180 + 360 * luck(i, 4), -20 + 40 * luck(4, i)), a + (luck(i, 9) - .5), 8 + 22 * luck(i, 2), 2 + 6 * luck(2, i)), ['#8a5a41', '#4f463f', '#7d6a58'][i % 3], 1.8);
  for (const t of [-24.5, 24.5]) for (let k = 0; k < 3; k++) { const q = at(0, t + Math.sign(t) * k * 1.4); block(q[0], y - 1.5, q[1], 386, 3.6 + k * 2, 1.5, [0x9a9488, 0x8d877c, 0xa9a397][k], a) } for (const t of [-24.5, 24.5]) solidBox(...at(0, t + Math.sign(t) * 1.4), 386, 4.2, a, 'building').rise = 6;
  { const q = at(-191, 0); block(q[0], -3, q[1], 9, 9.6, 48, 0x8c3f36, a); solidBox(q[0], q[1], 9, 48, a, 'building').rise = 6 }
  for (let s = 30; s < 176; s += 6) { const q = at(s, 0); block(q[0], y, q[1], 1.6, 1.6, 4, 0x6b5138, a) }
  const s = at(116, 0); ship(s[0], s[1], a, 118, 20, y + 1.5, 15, { hull: 0x2f6a52, boot: 0x9c3b2f, deck: 0x4c7a63, gear: 0, wet: .5 });
  for (let i = -5; i < 6; i++) for (const e of [-1, 1]) { const p = at(116 + i * 10, e * 23), q = at(116 + i * 10, e * 10); pipe([p[0], y + 4.6, p[1]], [q[0], y + 9, q[1]], .28, 0x7b5a3a) }
  jetty(5088, -4929, 5326, -4951, 11, 2.6); jetty(5108, -4664, 5262, -4678, 17, 2.6);
  ship(5211, -4964, a + PI, 160, 24, -.6, 9, { hull: 0xa23a2e, boot: 0x6d2a24, deck: 0x9b4a3c, dish: 0, wet: .22 }); ship(5230, -4650, a, 178, 27, -.6, 12, { hull: 0xb04a37, boot: 0x3b2f2c, deck: 0x9b4a3c, gear: 4, dish: 0, wet: .2 }); ship(5500, -4681, a + PI, 176, 27, -.6, 14, { hull: 0x8f9896, boot: 0x7d3027, deck: 0x9aa39f, gear: 4, dish: 0, wet: .25 });
  // The floating dock: a rusty pontoon between two high side walls.
  { const c = [5511, -4520], u = cos(a), v = sin(a), P = (s, t) => [c[0] + u * s - v * t, c[1] + v * s + u * t], B = (s, t, k, l, h, w, q, f = 0) => { const e = P(s, t); block(e[0], k, e[1], l, h, w, q, a, f) };
    B(0, 0, -1, 226, 3.4, 48, 0x9a6242); for (const t of [-21.5, 21.5]) { B(0, t, 2.4, 206, 13, 5, 0x5d6468); B(0, t, 15.4, 206, .5, 6, 0x8d918e); for (let s = -96; s < 100; s += 16) { B(s, t - Math.sign(t) * 2.6, 6, 9, 3, .3, 0x2f3639); lampAt(P(s, t)[0], 17, P(s, t)[1]) } B(-60, t, 15.9, 12, 5, 4, CREAM); B(70, t, 15.9, 8, 4, 4, CREAM) } for (let s = -90; s < 95; s += 7) B(s, 0, 2.4, 1.6, 1.3, 4, 0x5d4632); localObstacle(rect(...c, a, 226, 48), 'building', 15).rise = 15 }
  for (const [x, z, h, q, c] of [[5395, -4842, 48, .4], [5520, -4752, 52, 2.6], [5335, -4752, 42, -.6, 0xd0a02c], [5470, -4852, 38, 1.9, 0xd0a02c], [5560, -4470, 44, -2.2]]) towerCrane(x, z, h, q, c);
  for (let i = 0; i < 70; i++) { const x = 5290 + 330 * luck(i, 3), z = (i % 2 ? -4900 : -4745) + 40 * luck(3, i); if (!open(x, z, 4, 1)) continue; const k = luck(x, z), g = base(x, z); if (k < .5) { for (let l = 0; l < 2 + floor(k * 6); l++) block(x, g + l * .35, z, 7 + 4 * k, .28, 2.6, [0x8a5a41, 0x6d6a66, 0x9b7a5e][floor(k * 6)], a + k) } else if (k < .8) block(x, g, z, 6.1, 2.6, 2.44, [0x2f6f8c, 0xa5482f, 0xd0c9b8][floor(k * 10) % 3], a); else heap(x, z, 4, 1.8, 0x7a5240); solidCircle(x, z, 2.2, 'wall') }
  letters('ASTILLERO', ...((q) => [q[0], base(5537, -4934) + 9, q[1]])([5537 - sin(-.13) * 21.6, -4934 + cos(-.13) * 21.6]), -sin(-.13), cos(-.13), 44, 4.6, '#2d3f4c')
}

// The far volumes of what was rebuilt go under the ground.
{
  const names = new Set([...taken].map(p => floor(p[0] * 10 + .5) + '_' + floor(p[1] * 10 + .5))), g = cityOutline.geometry, A = g.attributes.anchor.array, P = g.attributes.position.array;
  for (let i = 0; i < A.length; i += 4) if (names.has(floor(A[i] * 10 + .5) + '_' + floor(A[i + 1] * 10 + .5))) P[i / 4 * 3 + 1] = -90;
  g.attributes.position.needsUpdate = true
}
raiseField();

export { ACERINOX, ASTILLERO, TERMICA };
