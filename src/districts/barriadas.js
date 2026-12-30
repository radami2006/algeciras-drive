import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, floor, hypot, key, max, min, segments, sin } from '../core/network.js';
import { insideRing, insideTown, localObstacle, solidBox, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, box, cylinder, pavement, quad, scene, tri } from '../scene/world.js';
import { front } from '../scene/facades.js';
import { planOf } from '../scene/barrios.js';
import { localFrame } from '../scene/landmarks.js';
import { roadWidth } from '../scene/markings.js';
import { carparks } from '../roads/carparks.js';
import { parked, parkedCars, parkingColors } from '../scene/streets.js';
import { blockedAt, shrub } from '../scene/vegetation.js';
import { bench, lamp, luck, paint, pathOf, roadGap, site, tables, tree } from './campo.js';

// The ground between the houses of the south: El Saladillo and La Piñera first,
// then San García and Getares. The map gives streets and footprints and nothing
// in between, so the blocks stood in a meadow. Here the pavement reaches the
// doors, and what is left over becomes what these estates are made of: courts,
// small squares, play areas, bowls, washing lines, beds with a hedge, trees in
// their wells and earth where people leave the car.
//
// Streets and footprints are the mapped ones. Every square, court, kiosk and
// name in this file is invented, and so are their places: they go wherever the
// ground is free and level.
const X0 = -1500, Z0 = 850, X1 = 700, Z1 = 4450, S = 2, W = (X1 - X0) / S, H = (Z1 - Z0) / S;
const humble = (x, z) => x < -350 && z < 2150;
// The hospital and the headland have modules of their own.
const theirs = (x, z) => x > -540 && x < -90 && z > 1960 && z < 2300 || x > 150 && z > 1500 && z < 2950 || x > -350 && z < 1560;
const inside = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && !theirs(x, z) && insideTown(x, z);
const boundsOf = p => { let x = 1e9, z = 1e9, X = -1e9, Z = -1e9; for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) } return [x, z, X, Z] };

// ------------------------------------------------------------- homes nearby
const homes = [], near = new Map(), known = new Map();
for (const [h, p, style] of buildings) {
  if (style === 3 || p[0] < X0 - 60 || p[0] > X1 || p[1] < Z0 - 60 || p[1] > Z1) continue;
  const b = boundsOf(p), x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2;
  let best = 0, a = 0;
  for (let i = 0; i < p.length; i += 2) { const u = p[(i + 2) % p.length] - p[i], v = p[(i + 3) % p.length] - p[i + 1], d = hypot(u, v); if (d > best) { best = d; a = atan2(v, u) } }
  const home = { h, p, style, x, z, a, r: hypot(b[2] - b[0], b[3] - b[1]) / 2 };
  homes.push(home); known.set(p, home);
  const k = key(x, z, 40);
  if (!near.has(k)) near.set(k, []);
  near.get(k).push(home)
}
const around = (x, z, r) => {
  const list = [];
  for (let i = floor((x - r) / 40); i <= floor((x + r) / 40); i++) for (let j = floor((z - r) / 40); j <= floor((z + r) / 40); j++)
    for (const b of near.get(i * 10000 + j) || []) if (hypot(b.x - x, b.z - z) - b.r * .7 < r) list.push(b);
  return list
};

// ----------------------------------------------------------------- pavement
// Between the front doors and the kerb, and round the blocks. Mapped parks and
// courts keep their colour, and footpaths and cycle lanes are laid again on top.
const JOINT = '#a4998680';
const before = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => {
  const tile = pavement.get(key(x, z));
  if (tile && x + 120 > X0 && x < X1 && z + 120 > Z0 && z < Z1) {
    const wide = new Path2D(), small = new Path2D();
    let any = false;
    for (const p of tile.shadows) {
      const b = known.get(p);
      if (!b || theirs(b.x, b.z)) continue;
      if (b.close === undefined) b.close = around(b.x, b.z, 34).length;
      if (b.close < 4 && b.h < 9) continue;
      any = true;
      (b.h > 9 || humble(b.x, b.z) ? wide : small).addPath(pathOf(p))
    }
    if (any) {
      c.save();
      if (tile.zones.length) {
        const open = new Path2D(); open.rect(x - 20, z - 20, 160, 160);
        for (const q of tile.zones) open.addPath(q.path);
        c.clip(open, 'evenodd')
      }
      c.lineJoin = 'round';
      c.strokeStyle = '#b8ae9d';
      c.lineWidth = 12.4; c.stroke(wide);
      c.lineWidth = 7; c.stroke(small);
      c.restore();
      hub.paintPaths(c, tile, z)
    }
  }
  before(c, x, z, detail)
};

// ------------------------------------------------------------- free ground
// A plan of the south at two metres to the pixel with everything that stands or
// is painted there, and from it the distance to the nearest of them.
const room = new Float32Array(W * H), trodden = new Uint8Array(W * H);
{
  const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H;
  const c = sheet.getContext('2d', { willReadFrequently: true });
  const reset = () => c.setTransform(1 / S, 0, 0, 1 / S, -X0 / S, -Z0 / S);
  reset();
  // Paint laid by the other districts and by the schools.
  const mine = hub.groundDetails, seen = new Set();
  const ways = () => {
    c.lineWidth = 4; seen.clear();
    for (const [, p] of areas) if (p[0] > X0 - 400 && p[0] < X1 + 400 && p[1] > Z0 - 400 && p[1] < Z1 + 400) c.fill(pathOf(p));
    for (let x = floor(X0 / 120) * 120; x < X1; x += 120) for (let z = floor(Z0 / 120) * 120; z < Z1; z += 120)
      for (const w of pavement.get(key(x, z))?.walks || []) if (!seen.has(w)) { seen.add(w); c.stroke(w.path) }
  };
  for (let x = floor(X0 / 120) * 120; x < X1; x += 120) for (let z = floor(Z0 / 120) * 120; z < Z1; z += 120) {
    if (!pavement.has(key(x, z))) continue;
    c.save(); c.beginPath(); c.rect(x, z, 120, 120); c.clip(); before(c, x, z, false); c.restore(); reset()
  }
  hub.groundDetails = mine;
  ways();
  const worn = c.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) trodden[i] = worn[i * 4 + 3] > 60 ? 1 : 0;
  c.fillStyle = c.strokeStyle = '#000'; c.lineCap = c.lineJoin = 'round';
  for (const [rings] of carparks) for (const p of rings) if (p[0] > X0 - 200 && p[0] < X1 + 200 && p[1] > Z0 - 200 && p[1] < Z1 + 200) c.fill(pathOf(p));
  const solid = new Set();
  for (const list of solids.values()) for (const o of list) if (o.type !== 'limit' && o.right > X0 && o.left < X1 && o.bottom > Z0 && o.top < Z1) solid.add(o);
  for (const o of solid) { c.beginPath(); c.moveTo(o.p[0], o.p[1]); for (let i = 2; i < o.p.length; i += 2) c.lineTo(o.p[i], o.p[i + 1]); c.closePath(); c.fill(); c.lineWidth = 1; c.stroke() }
  for (const s of segments) if (max(s.x, s.X) > X0 && min(s.x, s.X) < X1 && max(s.z, s.Z) > Z0 && min(s.z, s.Z) < Z1) { c.lineWidth = roadWidth(s) + 4; c.beginPath(); c.moveTo(s.x, s.z); c.lineTo(s.X, s.Z); c.stroke() }
  const ink = c.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) room[i] = ink[i * 4 + 3] > 40 ? 0 : 1e4;
  const look = (i, o, k) => { if (room[i + o] + k < room[i]) room[i] = room[i + o] + k };
  for (let j = 1; j < H - 1; j++) for (let i = j * W + 1; i < (j + 1) * W - 1; i++) { look(i, -1, S); look(i, -W, S); look(i, -W - 1, S * 1.414); look(i, -W + 1, S * 1.414) }
  for (let j = H - 2; j > 0; j--) for (let i = (j + 1) * W - 2; i > j * W; i--) { look(i, 1, S); look(i, W, S); look(i, W + 1, S * 1.414); look(i, W - 1, S * 1.414) }
}
const freeAt = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 ? room[floor((x - X0) / S) + floor((z - Z0) / S) * W] : 0;

// ----------------------------------------------------------------- pieces
const taken = [], placed = [];
const at = (x, z, a) => (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
function fits(x, z, a, L, D, rise, spare = 1) {
  if (taken.some(t => hypot(t[0] - x, t[1] - z) < t[2] + hypot(L, D) / 2)) return false;
  const P = at(x, z, a);
  let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) {
    const q = P((i / 8 - .5) * L, (j / 6 - .5) * D);
    if (freeAt(...q) < spare + S) return false;
    const y = elevation(...q); lo = min(lo, y); hi = max(hi, y)
  }
  return lo > 1.5 && hi - lo < rise
}
// Paint in the axes of a piece.
function pad(x, z, a, L, D, order, draw) {
  const r = hypot(L, D) / 2 + 1;
  paint([x - r, z - r, x + r, z + r], order, c => { c.translate(x, z); c.rotate(a); draw(c, L / 2, D / 2) })
}
const tiled = (c, l, d, fill, step, line = JOINT) => {
  c.fillStyle = fill; c.fillRect(-l, -d, 2 * l, 2 * d);
  c.strokeStyle = line; c.lineWidth = .12; c.beginPath();
  for (let u = -l; u <= l; u += step) { c.moveTo(u, -d); c.lineTo(u, d) }
  for (let v = -d; v <= d; v += step) { c.moveTo(-l, v); c.lineTo(l, v) }
  c.stroke()
};
const TREES = ['wood', 'orange', 'wood', 'orange', 'wood', 'pine'];
// A tree in a square well cut in the paving.
function planted(x, z, kind, well = true) {
  if (blockedAt(x, z, .8) || roadGap(x, z) < 1.6) return;
  tree(x, z, kind, luck(x, z));
  if (well) pad(x, z, 0, 1.7, 1.7, 7, c => { c.fillStyle = '#d2c8b4'; c.fillRect(-.85, -.85, 1.7, 1.7); c.fillStyle = '#6d5943'; c.fillRect(-.66, -.66, 1.32, 1.32) })
}
const put = (P, a, u, v, turn = 0) => { const [x, z] = P(u, v); if (!blockedAt(x, z, .5)) bench(x, z, a + turn) };
const light = (P, u, v) => { const [x, z] = P(u, v); if (!blockedAt(x, z, .3)) lamp(x, z) };

// Wire all round, on posts, with a gap on each long side. Panel by panel, so
// that it follows the ground.
function wire(x, z, a, L, D, h, tone, gate = 3) {
  const P = at(x, z, a), l = L / 2, d = D / 2, ring = [[-l, -d], [l, -d], [l, d], [-l, d]];
  for (let k = 0; k < 4; k++) {
    const A = ring[k], B = ring[(k + 1) % 4], len = hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(len / gate);
    for (let i = 0; i < n; i++) {
      if (!(k % 2) && i === n >> 1) continue;
      const p = P(A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n), q = P(A[0] + (B[0] - A[0]) * (i + 1) / n, A[1] + (B[1] - A[1]) * (i + 1) / n);
      localObstacle([...p, ...q], 'wall', h);
      site((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, detail => {
        const y = elevation(...p), Y = elevation(...q);
        if (h > 1.5) { if (detail) front([p[0], y, p[1]], [q[0], Y, q[1]], [q[0], Y + h, q[1]], [p[0], y + h, p[1]], 64, 3, 2, .6) }
        else for (let j = 0; j < (detail ? 9 : 3); j++) { const t = (j + .5) / (detail ? 9 : 3), X = p[0] + (q[0] - p[0]) * t, Z = p[1] + (q[1] - p[1]) * t, g = y + (Y - y) * t; quad([X - .05 * cos(a + k * PI / 2), g + .08, Z - .05 * sin(a + k * PI / 2)], [X + .05 * cos(a + k * PI / 2), g + .08, Z + .05 * sin(a + k * PI / 2)], [X + .05 * cos(a + k * PI / 2), g + h, Z + .05 * sin(a + k * PI / 2)], [X - .05 * cos(a + k * PI / 2), g + h, Z - .05 * sin(a + k * PI / 2)], [0xc8452f, 0xe0b04a, 0x2f7f8c, 0x4f8a57][j % 4]) }
        for (const [X, Z, g] of [[...p, y], [...q, Y]]) box(X, g - .2, Z, .08, h + .25, .08, tone, a);
        for (const t of h > 1.5 ? [h] : [.22, h - .12]) quad([p[0], y + t - .03, p[1]], [q[0], Y + t - .03, q[1]], [q[0], Y + t + .04, q[1]], [p[0], y + t + .04, p[1]], tone)
      })
    }
  }
}

const SPORT = [['#3f6f8f', '#7d8f78'], ['#5b7f63', '#a4634a'], ['#96543f', '#6d7f74']];
function court(x, z, a, L = 30, D = 16) {
  const P = at(x, z, a), [play, edge] = SPORT[floor(luck(x, z) * 3)], l = L / 2, d = D / 2;
  pad(x, z, a, L + 3, D + 3, 6, (c, m, n) => {
    c.fillStyle = '#b8ae9d'; c.fillRect(-m, -n, 2 * m, 2 * n);
    c.fillStyle = edge; c.fillRect(-l, -d, L, D); c.fillStyle = play; c.fillRect(1.2 - l, 1.1 - d, L - 2.4, D - 2.2);
    c.strokeStyle = '#e9e6da'; c.lineWidth = .11; c.strokeRect(1.2 - l, 1.1 - d, L - 2.4, D - 2.2);
    c.beginPath(); c.moveTo(0, 1.1 - d); c.lineTo(0, d - 1.1); c.stroke();
    c.beginPath(); c.arc(0, 0, 2, 0, 2 * PI); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (l - 1.2), 0, 5.4, s > 0 ? PI / 2 : -PI / 2, s > 0 ? 1.5 * PI : PI / 2); c.stroke() }
  });
  for (const s of [-1, 1]) {
    const [X, Z] = P(s * (l - .9), 0);
    solidBox(X, Z, .5, 3.1, a, 'wall');
    add(X, Z, detail => localFrame(X, Z, a, () => {
      for (const v of [-1.5, 1.5]) cylinder(0, v, 0, .06, 2, 0xefece2, 6);
      box(0, 1.94, 0, .12, .12, 3.1, 0xefece2);
      cylinder(s * .3, 0, 0, .08, 3.5, 0x5c6a6c, 6); box(-s * .1, 2.85, 0, .06, 1.05, 1.7, 0xf0eee6);
      if (detail) { box(-s * .15, 3, 0, .05, .5, .62, 0xc8452f); box(-s * .38, 2.98, 0, .45, .05, .45, 0xd9622f); box(s * .1, 2.95, 0, .5, .08, .08, 0x5c6a6c) }
    }))
  }
  wire(x, z, a, L + .8, D + .8, 2.7, 0x5f7a6c);
  put(P, a, -6, d + 2.2, PI); put(P, a, 6, d + 2.2, PI); light(P, -l - 1.3, d + 1.5); light(P, l + 1.3, -d - 1.5)
}

// Swings, a tower with its slide, a seesaw and a spring rocker on rubber.
function toys(x, z, a) {
  const P = at(x, z, a), T1 = [0xc8452f, 0x2f7f8c, 0x4f8a57][floor(luck(x, z) * 3)], T2 = 0xe0b04a;
  const swing = P(-4.6, 0), tower = P(2.2, -1.4), rock = P(3.4, 3), see = P(-.8, 3.2);
  solidBox(...swing, 1.2, 4.4, a, 'post'); solidBox(...tower, 3.6, 1.7, a, 'wall');
  add(...swing, detail => localFrame(...swing, a, () => {
    for (const v of [-2.1, 2.1]) for (const s of [-1, 1]) quad([s * .75 - .06, 0.01, v], [s * .75 + .06, 0.01, v], [.05, 2.3, v], [-.05, 2.3, v], T1);
    box(0, 2.24, 0, .1, .1, 4.3, T1);
    for (const v of [-1, 1]) { box(.1, .48, v, .22, .05, .5, 0x2a2f31); if (detail) for (const s of [-.22, .22]) quad([.09, .5, v + s], [.12, .5, v + s], [.02, 2.26, v + s], [-.01, 2.26, v + s], 0x9aa3a3) }
  }));
  add(...tower, detail => localFrame(...tower, a, () => {
    for (const u of [-1.5, -.2]) for (const v of [-.65, .65]) box(u, 0, v, .11, 2.5, .11, T2);
    box(-.85, 1.2, 0, 1.4, .1, 1.4, T1);
    for (const s of [-1, 1]) tri([-1.65, 2.5, s * .8], [-.05, 2.5, s * .8], [-.85, 3.25, 0], T1, s > 0 ? 1.05 : .85);
    for (const u of [-1.65, -.05]) tri([u, 2.5, -.8], [u, 2.5, .8], [-.85, 3.25, 0], T1, .95);
    quad([-.15, 1.28, -.3], [-.15, 1.28, .3], [1.8, .2, .3], [1.8, .2, -.3], 0xd8dcd8, 1.1);
    if (!detail) return;
    for (const v of [-.32, .32]) quad([-.15, 1.28, v], [1.8, .2, v], [1.8, .42, v], [-.15, 1.55, v], T2);
    for (let i = 0; i < 4; i++) box(-1.62, .25 + i * .27, 0, .06, .06, 1.1, 0x59646a)
  }));
  add(...rock, () => localFrame(...rock, a + 1, () => { cylinder(0, 0, 0, .1, .4, 0x59646a, 6); box(0, .4, 0, .95, .4, .16, 0x3f7f9a); box(.4, .75, 0, .24, .34, .16, 0x3f7f9a); box(0, .5, 0, .3, .1, .46, T2) }));
  add(...see, () => localFrame(...see, a + .3, () => { box(0, 0, 0, .3, .5, .3, 0x59646a); quad([-1.6, .3, -.12], [-1.6, .3, .12], [1.6, .75, .12], [1.6, .75, -.12], T1); quad([-1.6, .24, -.12], [-1.6, .24, .12], [1.6, .69, .12], [1.6, .69, -.12], T1, .7); for (const s of [-1, 1]) box(s * 1.2, .4 + s * .2, 0, .06, .4, .4, 0x2a2f31) }))
}
const rubber = (c, l, d, x, z) => {
  c.fillStyle = '#a4634a'; c.fillRect(-l, -d, 2 * l, 2 * d);
  for (let i = 0; i < 6; i++) { c.fillStyle = ['#4d7f8c', '#c39a45', '#6d8f64'][i % 3]; c.beginPath(); c.arc((luck(i, x) - .5) * l * 1.6, (luck(z, i) - .5) * d * 1.5, .7 + 1.2 * luck(i, i), 0, 2 * PI); c.fill() }
};
function play(x, z, a, L = 16, D = 12) {
  const P = at(x, z, a), l = L / 2, d = D / 2;
  pad(x, z, a, L, D, 6, () => {}); pad(x, z, a, L, D, 6, c => tiled(c, l, d, '#b9ae9b', 1.6)); pad(x, z, a, L - 3, D - 3, 6.2, (c, m, n) => rubber(c, m, n, x, z));
  toys(x, z, a); wire(x, z, a, L - 2.6, D - 2.6, .95, 0x59646a, 2.6);
  put(P, a, -4, d - .5, PI); put(P, a, 4, d - .5, PI); light(P, l - .3, -d + .3);
  for (const u of [-l + .4, l - .4]) planted(...P(u, d - .6), 'wood')
}

// A square: paving in two tones, trees and benches round it, and in the middle
// a kiosk with its tables, a play area or a round bed.
const signs = [];
const NAMES = ['KIOSCO LA CANDELA', 'BAR EL TARAJE', 'KIOSCO MARISA', 'EL RINCÓN DE LOLA', 'BAR LAS CUATRO ESQUINAS', 'KIOSCO EL VARAL'];
function kiosk(x, z, a) {
  if (blockedAt(x, z, 2)) return;
  const k = [0x1f5a68, 0x4f7a4a, 0x9a4a35][signs.length % 3];
  solidBox(x, z, 4, 2.8, a, 'building').rise = 2.9;
  add(x, z, detail => localFrame(x, z, a, () => {
    box(0, 0, 0, 4, 1.05, 2.8, k); box(0, 1.05, -.2, 4, 1.65, 2.4, 0xece6d6); box(0, 2.7, 0, 4.5, .16, 3.3, 0xe4ddca); box(0, 1.02, 1.42, 4.1, .08, .5, 0xc9c0ac);
    box(0, 1.15, 1.02, 3.3, 1.2, .06, 0x2b3436);
    quad([-2.1, 2.55, 1.45], [2.1, 2.55, 1.45], [2.1, 2.2, 2.7], [-2.1, 2.2, 2.7], k, 1.15);
    if (!detail) return;
    for (let i = 0; i < 6; i++) box(-1.35 + i * .54, 1.16, 1.06, .3, .32 + .2 * (i % 3), .05, [0xc8452f, 0xe0b04a, 0x4f8a57][i % 3]);
    box(-1.1, 2.86, -.6, .9, .55, .7, 0xb9bdba); for (const s of [-1, 1]) box(s * .9, 0, 2.05, .34, .72, .34, 0x8a5f38)
  }));
  if (signs.length < NAMES.length) signs.push([x, z, a]);
  const [u, v] = at(x, z, a)(0, 5.6); if (!blockedAt(u, v, 2.4)) tables(u, v, a, k)
}
let squares = 0;
function square(x, z, a, L = 24, D = 17, heart = squares++ % 3) {
  const P = at(x, z, a), l = L / 2, d = D / 2, [fill, band] = [['#b9ae9b', '#9c5f4a'], ['#b5a48f', '#8a8378'], ['#beb3a4', '#a9835f']][floor(luck(z, x) * 3)];
  pad(x, z, a, L, D, 6, c => {
    tiled(c, l, d, fill, 1.6);
    c.strokeStyle = band; c.lineWidth = .7; c.strokeRect(.6 - l, .6 - d, L - 1.2, D - 1.2); c.strokeRect(5 - l, 4.4 - d, L - 10, D - 8.8);
    c.lineWidth = .4; c.beginPath(); for (const s of [-1, 1]) for (const t of [-1, 1]) { c.moveTo(s * l, t * d); c.lineTo(s * (l - 5), t * (d - 4.4)) } c.stroke()
  });
  const sort = ['orange', 'wood'][floor(luck(x, z) * 2)];
  for (let u = -l + 2.6, i = 0; u <= l - 2; u += (L - 5.2) / 4, i++) for (const s of [-1, 1]) {
    if (i % 2 === 0) planted(...P(u, s * (d - 2.5)), sort);
    else put(P, a, u, s * (d - 2.7), s > 0 ? PI : 0)
  }
  light(P, -l + 1, 0); light(P, l - 1, 0);
  if (heart === 0 && signs.length < NAMES.length) kiosk(...P(0, -1.6), a);
  else if (heart < 2) { pad(x, z, a, 12.5, 8.6, 6.4, (c, m, n) => rubber(c, m, n, x, z)); toys(...P(0, 0), a) }
  else {
    solidCircle(x, z, 2.7, 'wall');
    add(x, z, detail => {
      cylinder(x, z, 0, 2.7, .45, 0xd8cfbb, detail ? 14 : 8); cylinder(x, z, .3, 2.4, .2, 0x6d5943, detail ? 14 : 8);
      for (let i = 0; i < 7; i++) { const b = i * .9, X = x + 1.6 * cos(b), Z = z + 1.6 * sin(b); shrub(X, .4, Z, .5, .55, detail) }
    });
    tree(x, z, 'palm', .8)
  }
}
function garden(x, z, a, L = 18, D = 12) {
  const P = at(x, z, a), l = L / 2, d = D / 2;
  pad(x, z, a, L, D, 6, c => {
    c.fillStyle = '#c4baa8'; c.fillRect(-l, -d, L, D); c.fillStyle = '#7f9160'; c.fillRect(.3 - l, .3 - d, L - .6, D - .6);
    c.fillStyle = '#b8ae9d'; c.fillRect(-l, -.9, L, 1.8); c.fillRect(-.9, -d, 1.8, D); c.beginPath(); c.arc(0, 0, 2.5, 0, 2 * PI); c.fill()
  });
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    if (s === t) planted(...P(s * (l - 3), t * (d - 2.6)), TREES[floor(luck(x + s, z + t) * 6)], false);
    const [X, Z] = P(s * (l / 2 + .5), t * (d - .7));
    solidBox(X, Z, l - 1.8, .7, a, 'kerb');
    add(X, Z, detail => { box(X, 0, Z, l - 1.8, .72, .7, 0x4a6b35, a); if (detail && !low) for (const q of [-2.4, 0, 2.4]) shrub(X + q * cos(a), .45, Z + q * sin(a), .6, .5, false) })
  }
  put(P, a, -2.2, -1.9); put(P, a, 2.2, 1.9, PI); light(P, 1.5, -1.6)
}
// Bowls: a strip of sand between boards, and who watches sits in the shade.
function bowls(x, z, a, L = 16, D = 7) {
  const P = at(x, z, a), l = L / 2;
  pad(x, z, a, L, D, 6, c => { tiled(c, l, D / 2, '#b8ae9d', 1.6); c.fillStyle = '#a58e67'; c.fillRect(1 - l, -D / 2 + .8, L - 2, 3.6) });
  add(...P(0, -.9), () => localFrame(...P(0, -.9), a, () => { for (const s of [-1, 1]) { box(0, .01, s * 1.85, L - 2, .2, .12, 0x8a6238); box(s * (l - 1), .01, 0, .12, .2, 3.7, 0x8a6238) } }));
  put(P, a, -3.6, 2.4, PI); put(P, a, 3.6, 2.4, PI); planted(...P(0, 2.5), 'wood'); planted(...P(-l + 1, 2.5), 'orange'); planted(...P(l - 1, 2.5), 'orange')
}
const CLOTH = [0xf2efe6, 0xb3465a, 0x3f6d8c, 0xe0b04a, 0x7fa39a, 0xf2efe6, 0xd8703a, 0xc9d3d6];
function lines(x, z, a, L = 9, D = 5.5) {
  pad(x, z, a, L + 1, D + 1, 6, (c, l, d) => tiled(c, l, d, '#aaa598', 2));
  for (const u of [-L / 2, L / 2]) for (const v of [-1.8, 0, 1.8]) solidCircle(...at(x, z, a)(u, v), .08);
  add(x, z, detail => localFrame(x, z, a, () => {
    for (const s of [-1, 1]) { for (const v of [-1.8, 0, 1.8]) box(s * L / 2, 0, v, .08, 2, .08, 0x6f8c86); box(s * L / 2, 1.95, 0, .08, .08, 3.9, 0x6f8c86) }
    for (const v of [-1.8, 0, 1.8]) {
      quad([-L / 2, 1.93, v], [L / 2, 1.93, v], [L / 2, 1.96, v], [-L / 2, 1.96, v], 0x3f4547);
      for (let u = -L / 2 + .5, i = 0; u < L / 2 - 1; i++) {
        const q = luck(x + u * 7, z + v * 5), w = .45 + q * 1.1;
        if (q > .3) quad([u, 1.94, v], [u + w, 1.94, v], [u + w, 1.94 - .5 - .75 * (q * 7 % 1), v + .12 * (q - .4)], [u, 1.94 - .5 - .75 * (q * 7 % 1), v + .12 * (q - .6)], CLOTH[floor(q * 97) % 8], .97);
        u += w + .12
      }
    }
  }))
}
// Bare earth by the street with the cars of the neighbours, in two loose rows.
function dirt(x, z, a, L = 28, D = 16) {
  const P = at(x, z, a), n = floor(L / 2.9);
  pad(x, z, a, L + 6, D + 6, 5, (c, l, d) => {
    c.fillStyle = '#a58e67'; c.beginPath();
    for (let i = 0; i <= 28; i++) { const b = i * PI / 14, q = .86 + .14 * luck(i % 28, x), s = min(1 / max(.01, abs(cos(b))), 1 / max(.01, abs(sin(b)))); c.lineTo(cos(b) * min(1.12, s) * l * q, sin(b) * min(1.12, s) * d * q) } c.fill();
    c.strokeStyle = '#96805c'; c.lineWidth = .5; for (const v of [-.9, .9]) { c.beginPath(); c.moveTo(-l * .85, v); c.lineTo(l * .85, v + .4); c.stroke() }
  });
  // A track to the nearest street.
  let best = null;
  for (let r = 6; r < 30 && !best; r += 1) for (let i = 0; i < 24 && !best; i++) { const X = x + r * cos(i * PI / 12), Z = z + r * sin(i * PI / 12); if (roadGap(X, Z) < .4) best = [X, Z] }
  if (best) paint([min(x, best[0]) - 3, min(z, best[1]) - 3, max(x, best[0]) + 3, max(z, best[1]) + 3], 5, c => { c.strokeStyle = '#a58e67'; c.lineWidth = 4.2; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x, z); c.lineTo(...best); c.stroke() });
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [X, Z] = P(-L / 2 + 1.5 + i * 2.9 + .3 * luck(i, x), s * (D / 2 - 2.6 + .4 * luck(z, i)));
    if (luck(X, Z) < .42 || blockedAt(X, Z, 2) || best && hypot(X - best[0], Z - best[1]) < 6) continue;
    const count = parkedCars.length;
    parked(X, Z, a + (s > 0 ? 0 : PI) + .12 * (luck(Z, X) - .5), parkingColors[floor(luck(Z, i) * parkingColors.length)]);
    if (parkedCars.length > count) hub.standCar(parkedCars.at(-1))
  }
}

// Municipal green with paved walks, trees along them and a bench now and then.
function green(ring, walks) {
  const b = boundsOf(ring), path = pathOf(ring);
  paint(b, 4, c => { c.fillStyle = c.strokeStyle = '#8a9068'; c.lineJoin = 'round'; c.lineWidth = 3; c.fill(path); c.stroke(path) });
  for (const p of walks) {
    const line = pathOf(p, false);
    paint(boundsOf(p).map((v, i) => v + (i < 2 ? -3 : 3)), 5.5, c => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#9c8f7b'; c.lineWidth = 3.5; c.stroke(line); c.strokeStyle = '#bdb2a0'; c.lineWidth = 3.1; c.stroke(line) });
    for (let i = 2, k = 0; i < p.length; i += 2) {
      const u = p[i] - p[i - 2], v = p[i + 1] - p[i - 1], d = hypot(u, v), a = atan2(v, u);
      for (let t = 5; t < d - 3; t += 7, k++) {
        const s = k % 2 ? 1 : -1, x = p[i - 2] + u * t / d, z = p[i - 1] + v * t / d, q = [x - v / d * s * 3.2, z + u / d * s * 3.2];
        if (taken.some(o => hypot(o[0] - q[0], o[1] - q[1]) < o[2] + 1.5) || roadGap(...q) < 2.5) continue;
        if (k % 4 === 3) { if (!blockedAt(...q, 1.4)) bench(...q, a + (s > 0 ? PI : 0)) } else if (k % 6 === 2) { if (!blockedAt(...q, .4)) lamp(...q) } else planted(...q, k % 3 ? 'wood' : 'pine', false)
      }
    }
  }
}

// --------------------------------------------------------------- the places
const KITS = { court: [court, 34, 20, 1.5, 230], square: [square, 24, 17, 2, 165], play: [play, 16, 12, 1.5, 200], dirt: [dirt, 30, 18, 2.6, 190], bowls: [bowls, 16, 7, .8, 300], garden: [garden, 18, 12, 2.4, 120], lines: [lines, 10, 6.5, .9, 95] };
function make(kind, x, z, a, L, D) {
  const [draw, l, d] = KITS[kind];
  placed.push([kind, Math.round(x), Math.round(z)]);
  taken.push([x, z, hypot(L || l, D || d) / 2]);
  draw(x, z, a, ...(L ? [L, D] : []))
}
// Garden walls of the detached houses of San García and Getares. A plot grows
// from the house until it meets a street, a path or the next plot.
const plots = [];
const barred = (x, z, own) => {
  if (roadGap(x, z) < 2.3 || trodden[floor((x - X0) / S) + floor((z - Z0) / S) * W]) return true;
  if (plots.some(q => hypot(q.x - x, q.z - z) < 40 && insideRing(x, z, q.ring))) return true;
  for (const b of around(x, z, 3)) if (!own.parts.includes(b) && insideRing(x, z, b.p)) return true;
  // Walls and posts already there; the house itself does not count.
  return blockedAt(x, z, .35) && !blockedByHouse(x, z, own)
};
const blockedByHouse = (x, z, own) => own.parts.some(b => [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(([u, v]) => insideRing(x + u, z + v, b.p)));
// One house is often drawn as two or three footprints that touch.
const touching = (a, b) => {
  for (const [p, q] of [[a.p, b.p], [b.p, a.p]]) for (let i = 0; i < p.length; i += 2) for (let j = 0, k = q.length - 2; j < q.length; k = j, j += 2) {
    const u = q[j] - q[k], v = q[j + 1] - q[k + 1], t = max(0, min(1, ((p[i] - q[k]) * u + (p[i + 1] - q[k + 1]) * v) / (u * u + v * v || 1)));
    if (hypot(p[i] - q[k] - t * u, p[i + 1] - q[k + 1] - t * v) < .7) return true
  }
  return false
};
const houses = [], met = new Set();
for (const b of homes) {
  if (met.has(b) || humble(b.x, b.z)) continue;
  met.add(b);
  const parts = [b];
  for (let i = 0; i < parts.length && parts.length < 9; i++) for (const q of around(parts[i].x, parts[i].z, parts[i].r + 1)) if (!met.has(q) && touching(parts[i], q)) { met.add(q); parts.push(q) }
  const o = boundsOf(parts.flatMap(q => q.p)), main = parts.reduce((m, q) => q.r > m.r ? q : m);
  houses.push({ x: (o[0] + o[2]) / 2, z: (o[1] + o[3]) / 2, r: hypot(o[2] - o[0], o[3] - o[1]) / 2, h: max(...parts.map(q => q.h)), a: main.a, parts, p: parts.flatMap(q => q.p) })
}
const residential = (x, z) => x > X0 && x < X1 && z > 1560 && z < Z1 && insideTown(x, z) && !(x > -540 && x < -90 && z > 1960 && z < 2300) && !(x > 400 && z > 2200 && z < 2950);
for (const b of houses) {
  if (!residential(b.x, b.z) || b.parts.length > 6 || b.h > 8 || b.r > 19 || b.r < 5) continue;
  const { x, z, a, p } = b, P = at(x, z, a), size = [1e9, 1e9, -1e9, -1e9];
  for (let i = 0; i < p.length; i += 2) { const u = (p[i] - x) * cos(a) + (p[i + 1] - z) * sin(a), v = (p[i + 1] - z) * cos(a) - (p[i] - x) * sin(a); size[0] = min(size[0], u); size[1] = min(size[1], v); size[2] = max(size[2], u); size[3] = max(size[3], v) }
  const grow = [0, 0, 0, 0];
  for (let step = 1; step <= 6; step++) for (let k = 0; k < 4; k++) {
    if (grow[k] !== step - 1) continue;
    const g = [...grow]; g[k]++;
    const [u0, v0, u1, v1] = [size[0] - g[0], size[1] - g[1], size[2] + g[2], size[3] + g[3]], line = k === 0 ? [u0, v0, u0, v1] : k === 1 ? [u0, v0, u1, v0] : k === 2 ? [u1, v0, u1, v1] : [u0, v1, u1, v1];
    let clear = true;
    for (let t = 0; clear && t <= 8; t++) clear = !barred(...P(line[0] + (line[2] - line[0]) * t / 8, line[1] + (line[3] - line[1]) * t / 8), b);
    if (clear) grow[k]++
  }
  if (min(...grow) < 2) continue;
  const [u0, v0, u1, v1] = [size[0] - grow[0], size[1] - grow[1], size[2] + grow[2], size[3] + grow[3]], ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const ys = ring.map(q => elevation(...P(...q))); if (max(...ys) - min(...ys) > 5) continue;
  plots.push({ x, z, ring: ring.flatMap(q => P(...q)) }); taken.push([x, z, hypot(u1 - u0, v1 - v0) / 2]);
  const q = luck(x, z), wall = [0xf2efe4, 0xe9dcc0, 0xf6f3ea][floor(q * 3)], hedge = q * 7 % 1 < .5;
  let gate = 0; ring.forEach((A, k) => { const B = ring[(k + 1) % 4], m = roadGap(...P((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)), o = ring[gate], O = ring[(gate + 1) % 4]; if (m < roadGap(...P((o[0] + O[0]) / 2, (o[1] + O[1]) / 2))) gate = k });
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, R = hypot(u1 - u0, v1 - v0) / 2 + 1, A = ring[gate], B = ring[(gate + 1) % 4];
  // Lawn, a paved path to the gate, and a pool where there is room for one.
  const side = [1, 3].find(k => grow[k] >= 5), pool = side && !low && q * 13 % 1 < .4 && max(...ys) - min(...ys) < 1.6;
  paint([x - R - 6, z - R - 6, x + R + 6, z + R + 6], 3, c => {
    c.translate(x, z); c.rotate(a); c.fillStyle = q * 5 % 1 < .7 ? '#8a9068' : '#b5a992'; c.fillRect(u0, v0, u1 - u0, v1 - v0);
    c.strokeStyle = '#bdb2a0'; c.lineWidth = 2.2; c.beginPath(); c.moveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2); c.lineTo(mu, mv); c.stroke(); c.strokeRect(size[0], size[1], size[2] - size[0], size[3] - size[1]);
    if (pool) { const v = side === 1 ? v0 + 2.5 : v1 - 2.5; c.fillStyle = '#c9c0ae'; c.fillRect(mu - 3.4, v - 1.9, 6.8, 3.8); c.fillStyle = '#3f93a8'; c.fillRect(mu - 2.7, v - 1.25, 5.4, 2.5) }
  });
  ring.forEach((C, k) => {
    const D = ring[(k + 1) % 4], d = hypot(D[0] - C[0], D[1] - C[1]), n = max(1, Math.round(d / 4.4)), runs = [];
    if (k === gate) { const m = 1.5 / d; runs.push([0, .5 - m], [.5 + m, 1]) } else for (let i = 0; i < n; i++) runs.push([i / n, (i + 1) / n]);
    for (const [s, t] of runs) {
      const e = P(C[0] + (D[0] - C[0]) * s, C[1] + (D[1] - C[1]) * s), f = P(C[0] + (D[0] - C[0]) * t, C[1] + (D[1] - C[1]) * t), w = a + k * PI / 2, nx = -sin(w) * .1, nz = cos(w) * .1;
      localObstacle([e[0] + nx, e[1] + nz, f[0] + nx, f[1] + nz, f[0] - nx, f[1] - nz, e[0] - nx, e[1] - nz], 'wall', 1.1);
      site((e[0] + f[0]) / 2, (e[1] + f[1]) / 2, () => {
        const y = elevation(...e), Y = elevation(...f), band = (o, h0, h1, tone, l) => quad([e[0] + nx * o, y + h0, e[1] + nz * o], [f[0] + nx * o, Y + h0, f[1] + nz * o], [f[0] + nx * o, Y + h1, f[1] + nz * o], [e[0] + nx * o, y + h1, e[1] + nz * o], tone, l);
        for (const o of [-1, 1]) band(o, -.6, .95, wall, o > 0 ? 1 : .84);
        for (const [X, Z, g] of [[...e, y], [...f, Y]]) quad([X - nx, g - .5, Z - nz], [X + nx, g - .5, Z + nz], [X + nx, g + .95, Z + nz], [X - nx, g + .95, Z - nz], wall, .9);
        const lid = (h, o, tone) => quad([e[0] - nx * o, y + h, e[1] - nz * o], [f[0] - nx * o, Y + h, f[1] - nz * o], [f[0] + nx * o, Y + h, f[1] + nz * o], [e[0] + nx * o, y + h, e[1] + nz * o], tone, 1.06);
        lid(.95, 1.3, 0xb9694c);
        if (hedge) { for (const o of [-3, 3]) band(o, .7, 1.65, 0x4a6b35, o > 0 ? 1 : .78); lid(1.65, 3, 0x56793d) }
      })
    }
  });
  const corner = P(u1 - 1.6, v1 - 1.6); if (q * 11 % 1 < .5 && !blockedAt(...corner, 1.3)) tree(...corner, q < .5 ? 'orange' : 'wood', q)
}

// By hand, the two wide grounds of El Saladillo: under the towers of Antonio
// Machado and between Reyes Católicos and the houses of Federico Mayo.
make('square', -722, 1396, .1);
make('court', -648, 992, 1.35);
make('square', -628, 1066, 1.2);
{
  const spots = [];
  for (let z = Z0 + 6; z < Z1 - 6; z += 6) for (let x = X0 + 6; x < X1 - 6; x += 6) {
    if (freeAt(x, z) < 5 || !inside(x, z)) continue;
    const list = around(x, z, humble(x, z) ? 45 : 38);
    if (list.length < 3) continue;
    let b = list[0];
    for (const q of list) if (hypot(q.x - x, q.z - z) - q.r < hypot(b.x - x, b.z - z) - b.r) b = q;
    spots.push([x, z, b.a, freeAt(x, z), list.some(q => q.h > 9), hypot(b.x - x, b.z - z)])
  }
  spots.sort((a, b) => b[3] - a[3]);
  for (const kind of ['court', 'square', 'play', 'dirt', 'bowls', 'garden', 'lines']) {
    const [, L, D, rise, gap] = KITS[kind], done = placed.filter(q => q[0] === kind).map(q => q.slice(1));
    // The tightest space that holds it leaves the wide ones for the next.
    for (const [x, z, a, r, tall] of kind === 'court' || kind === 'square' ? spots : [...spots].reverse()) {
      const poor = humble(x, z), apart = poor ? gap : gap * 1.7;
      if (r < D / 2 + 1 || !poor && (kind === 'lines' || kind === 'dirt' || kind === 'court') || !tall && (kind === 'lines' || kind === 'court')) continue;
      if (kind === 'dirt' && roadGap(x, z) > 20 || done.some(q => hypot(q[0] - x, q[1] - z) < apart)) continue;
      const turn = [a, a + PI / 2].find(t => fits(x, z, t, L, D, rise));
      if (turn === undefined) continue;
      done.push([x, z]); make(kind, x, z, turn)
    }
  }
  // Trees in what is left near the homes.
  for (let z = Z0 + 5; z < Z1; z += 9) for (let x = X0 + 5; x < X1; x += 9) {
    const q = luck(x, z), X = x + 5 * luck(z, x) - 2.5, Z = z + 5 * q - 2.5, poor = humble(X, Z);
    if (q > (poor ? .34 : .18) || freeAt(X, Z) < 2 || !inside(X, Z) || taken.some(t => hypot(t[0] - X, t[1] - Z) < t[2] + 1)) continue;
    const list = around(X, Z, 13);
    if (!list.length || blockedAt(X, Z, 2)) continue;
    planted(X, Z, TREES[floor(luck(Z, X) * 6)])
  }
}

green([-801, 1308, -765, 1312, -737, 1325, -734, 1372, -692, 1380, -692, 1398, -716, 1432, -732, 1432, -748, 1394, -784, 1337],
  [[-806, 1303, -770, 1318, -742, 1332, -738, 1372, -728, 1384], [-782, 1366, -756, 1370, -738, 1372], [-738, 1408, -726, 1430]]);
green([-686, 978, -662, 962, -626, 970, -609, 1008, -604, 1050, -594, 1092, -594, 1120, -618, 1132, -652, 1132, -666, 1100],
  [[-684, 1012, -652, 1022, -632, 1050], [-652, 1022, -608, 1026], [-630, 1082, -634, 1106, -660, 1116], [-634, 1106, -596, 1106]]);

// Beds along the blind foot of the blocks: a kerb, earth and a hedge.
for (const { h, p, style, x, z } of homes) {
  if (h < 9 || !humble(x, z) || !inside(x, z)) continue;
  for (const e of planOf(h, p, style).edges) {
    if (e.kind !== 'rear' && e.kind !== 'gable' || e.d < 6 || luck(e.mx, e.mz) > .6) continue;
    const X = e.mx + e.nx * 1.15, Z = e.mz + e.nz * 1.15, L = min(e.d - 1.6, 14), a = atan2(e.v, e.u);
    if ([-.45, 0, .45].some(t => { const u = X + e.u * L * t + e.nx * .5, v = Z + e.v * L * t + e.nz * .5; return blockedAt(u, v, .5) || roadGap(u, v) < 2.6 }) || abs(elevation(X + e.u * L / 2, Z + e.v * L / 2) - elevation(X - e.u * L / 2, Z - e.v * L / 2)) > .7) continue;
    solidBox(X, Z, L, 1.5, a, 'kerb');
    add(X, Z, detail => {
      box(X, 0, Z, L, .3, 1.5, 0xcfc6b3, a); box(X, .2, Z, L - .3, .13, 1.2, 0x6d5943, a);
      const n = detail ? floor(L / 1.6) : 0;
      for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, q = luck(X + i, Z); if (q > .2) shrub(X + e.u * L * t, .3, Z + e.v * L * t, .42 + .3 * q, .5 + .5 * q, false) }
    })
  }
}

// ---------------------------------------------------- the names, on one sheet
if (signs.length) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64 * signs.length;
  const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px Arial';
  const points = [], uvs = [], n = signs.length;
  signs.forEach(([x, z, a], i) => {
    g.fillStyle = ['#1f5a68', '#4f7a4a', '#9a4a35'][i % 3]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = '#f6f1e2'; g.fillText(NAMES[i], 256, i * 64 + 34, 490);
    const y = elevation(x, z) + 2.86, P = at(x, z, a), A = P(-1.9, 1.62), B = P(1.9, 1.62), t = 1 - i / n, b = 1 - (i + 1) / n;
    points.push(A[0], y, A[1], B[0], y, B[1], B[0], y + .5, B[1], A[0], y, A[1], B[0], y + .5, B[1], A[0], y + .5, A[1]); uvs.push(0, b, 1, b, 1, t, 0, b, 1, t, 0, t)
  });
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.BufferGeometry(); mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3)); mesh.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  scene.add(new T.Mesh(mesh, hub.lightMaterial(new T.MeshBasicMaterial({ map, side: T.DoubleSide }), 'sign')))
}
hub.barriadas = { placed, plots, freeAt };

export { court, dirt, garden, make, pad, placed, planted, square };
