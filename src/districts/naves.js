import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, solidBox, solidCircle, solids, solidLists } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, box, quad } from '../scene/world.js';
import { cityOutline } from '../scene/panorama.js';
import { landBase } from '../scene/landcover.js';
import * as solid from '../scene/monument.js';
import { luck, open, paint, pathOf, roadGap, site, tree } from './campo.js';
import { models, panel, raiseSheet, sheet } from './campohitos.js';
import * as plant from './planta.js';

// Large sheds and what stands round them, shared by the factories, the prison
// and the shopping centres. A module places its pieces and then calls settle().
// The landmark mesh takes its colours as linear light, which sinks the greys
// of sheet and concrete. Here they are given as they look on the photograph.
const { CREAM, GREY, PALE, coolers, frame, ground, lampAt, red } = plant, seen = new Map();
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
function nave(p, H, { wall = SHELL, roof = ROOF, stripe = 0, skin = CLAD, trim = 0x6f7472, plinth = 0xa39e92, windows = 0, bay = 22, rise = 2.8, vent = 0, panes = true, base = 0, level = NaN, axis = along(p), doors = true } = {}) {
  const { turn } = dim(p), n = p.length;
  if (Number.isNaN(level)) { const e = []; for (let i = 0; i < n; i += 2) e.push(elevation(p[i], p[i + 1])); level = e.sort((a, b) => a - b)[e.length >> 1] }
  const top = level + base + H, dx = cos(axis), dz = sin(axis), foot = base ? level + base : level - 1.5;
  for (let i = 0; i < n; i += 2) {
    const x = p[i], z = p[i + 1], X = p[(i + 2) % n], Z = p[(i + 3) % n], d = hypot(X - x, Z - z); if (d < .2) continue;
    const u = (X - x) / d, v = (Z - z) / d, o = v * turn, q = -u * turn, at = (s, y, r = 0) => [x + u * s + o * r, y, z + v * s + q * r], strip = (y, h, c, r, g = 0, s = 0, S = d) => face([at(s, y, r), at(S, y, r), at(S, y + h, r), at(s, y + h, r)], c, g);
    strip(foot, top + .5 - foot, wall, 0, skin);
    if (!base) strip(foot, plinth === null ? 0 : 3.1, plinth || 0, .06);
    if (stripe) strip(top - 1.9, 1.5, stripe, .06);
    strip(top + .1, .5, trim, .12);
    // Rows of small barred windows, storey by storey.
    if (windows && d > 6) for (let y = level + 1.5; y < top - 1; y += windows) { const k = floor((d - 1.6) / 3.1), m = (d - k * 3.1) / 2; for (let j = 0; j < k; j++) { const lit = luck(x + j, y) < .4; strip(y, 1.05, lit ? 0x8a8672 : 0x35424b, .05, lit ? .8 : 0, m + j * 3.1 + .9, m + j * 3.1 + 2.2) } }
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
  if (!bay) { const ring = []; for (let i = 0; i < n; i += 2) ring.push(new T.Vector2(p[i], p[i + 1])); for (const t of T.ShapeUtils.triangulateShape(ring, [])) face(t.map(i => [ring[i].x, top, ring[i].y]), roof); return { level, top } }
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
let records = null;
function claim(p, h) {
  taken.add(p); (hub.modelled ||= new Set()).add(p); models.set(p, () => {});
  records ||= new Map(buildings.map(e => [e[1], e]));
  const b = records.get(p) || buildings.find(e => e[1] === p); if (b) b[0] = h;
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  for (let i = floor((x - 3) / 20); i <= (X + 3) / 20; i++) for (let j = floor((z - 3) / 20); j <= (Z + 3) / 20; j++) for (const o of solids.get(i * 10000 + j) || []) if (o.p === p) o.rise = h
}
// Take a mapped footprint away altogether: parking bays that the cadastre lists
// as buildings, for instance.
function clear(p) {
  claim(p, 3);
  for (const list of solidLists(p)) for (let i = list.length - 1; i >= 0; i--) if (list[i].p === p) list.splice(i, 1)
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
// The far volumes of what was rebuilt go under the ground; then everything
// placed since the last call becomes one mesh.
function settle() {
  const id = (x, z) => floor(x * 10 + .5) * 1e7 + floor(z * 10 + .5), names = new Set([...taken].map(p => id(p[0], p[1]))), g = cityOutline.geometry, A = g.attributes.anchor.array, P = g.attributes.position.array;
  for (let i = 0; i < A.length; i += 4) if (names.has(id(A[i], A[i + 1]))) P[i / 4 * 3 + 1] = -90;
  g.attributes.position.needsUpdate = true;
  taken.clear(); solid.raiseField()
}

export { CLAD, CREAM, beam, drum, GREY, PALE, RED, ROOF, SHELL, SOOT, WINE, along, base, block, claim, clear, coolers, dim, face, frame, gallery, ground, grove, heap, jetty, lampAt, letters, meet, nave, pipe, plot, rect, red, roundish, shaft, ship, spans, taken, tone, towerCrane, tube, yard, settle };
