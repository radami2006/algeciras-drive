import { hub, register } from '../core/hub.js';
import { cypress } from './paseo.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cylinder, disc, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, freshTrees, oleander, palm, shrub } from '../scene/vegetation.js';
import { crown } from '../scene/shadetrees.js';
import { crossingNear, parked, parkedCars, parkingColors } from '../scene/streets.js';
import { bench, farmland, luck, open, paint, pathOf, roadGap, site, tables, townOfBarrios, wayGap } from './campo.js';
import { runs } from '../roads/medians.js';
import { lanes } from './pavimentosbarrios.js';
import { CROWNS } from './arbolesbarrios.js';
import { HEDGES, LAWNS, BASINS, POOLS, WALLS } from './losbarriosdatos.js';
register({ get losbarrios() { return losbarrios } });

// Los Barrios: ground, trees and furniture of the town. The squares, the parks
// and the avenues are measured on the PNOA orthophoto (Instituto Geografico
// Nacional, CC BY 4.0); pools, lawns, walls and hedges come from OpenStreetMap;
// what stands on them was seen in Google Street View (images of 2014 to 2025),
// for reference only. Buildings of their own are in losbarrioshitos.js. The
// size of private pools and the height of walls are approximate.
const numbers = s => s.split('\n').map(r => r.split(' ').map(v => v / 10));
const boundsOf = p => {
  let x = 1e9, z = 1e9, X = -1e9, Z = -1e9;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  return [x, z, X, Z]
};
const counts = { trees: 0, pools: 0, walls: 0, lamps: 0 };

// ---------------------------------------------------------------- open places
// Paved ground, over the plain paving of campo.js. tone, joint, slab in metres
// and direction of the joints.
const SQUARES = [];
function square(ring, tone, joint, step, a = 0, more) {
  const b = boundsOf(ring), path = pathOf(ring), cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, R = hypot(b[2] - b[0], b[3] - b[1]) / 2 + 1;
  SQUARES.push(ring);
  paint(b, 6.4, c => {
    c.save(); c.fillStyle = tone; c.fill(path); c.clip(path); c.translate(cx, cz); c.rotate(a);
    c.strokeStyle = joint; c.lineWidth = .07; c.beginPath();
    for (let s = -R; s < R; s += step) { c.moveTo(s, -R); c.lineTo(s, R); c.moveTo(-R, s); c.lineTo(R, s) }
    c.stroke(); c.restore();
    if (more) { c.save(); more(c); c.restore() }
  })
}
const slab = (ring, tone, order = 6.6, edge) => { const path = pathOf(ring); paint(boundsOf(ring), order, c => { c.fillStyle = tone; c.fill(path); if (edge) { c.strokeStyle = edge; c.lineWidth = .3; c.stroke(path) } }) };
const turned = (c, x, z, a, draw) => { c.save(); c.translate(x, z); c.rotate(a); draw(); c.restore() };

// --------------------------------------------------------------- street things
// Whatever is mapped on the lane, wider in the game, stands at its nearest side.
const aside = (x, z, gap = .5) => {
  if (roadGap(x, z) >= gap) return [x, z];
  for (let r = .4; r < 6; r += .4) for (let i = 0; i < 16; i++) { const X = x + r * cos(i * PI / 8), Z = z + r * sin(i * PI / 8); if (roadGap(X, Z) >= gap && !blockedAt(X, Z, .3)) return [X, Z] }
  return [x, z]
};
const terrace = (x, z, a, tone) => { [x, z] = aside(x, z, 1.7); if (roadGap(x, z) >= 1.7) tables(x, z, a, tone) };
const IRON = 0x1f2524;
// The black lamps of the town: one lantern, or two on scrolled arms.
function lantern(x, z, a, arms = 1, h = 4.4, globe = false) {
  [x, z] = aside(x, z, .3);
  if (blockedAt(x, z, .15)) return;
  counts.lamps++;
  solidCircle(x, z, .14);
  add(x, z, detail => {
    const n = detail ? 8 : 5, u = cos(a), v = sin(a);
    cylinder(x, z, 0, .16, .9, IRON, n); cylinder(x, z, .9, .07, h - .9, IRON, n);
    for (const s of arms === 1 ? [0] : [-1, 1]) {
      const X = x + u * s * .75, Z = z + v * s * .75, y = arms === 1 ? h : h - .1;
      if (s) { box((x + X) / 2, h - .35, (z + Z) / 2, .8, .07, .07, IRON, a); if (detail) box((x + X) / 2, h - .75, (z + Z) / 2, .5, .05, .05, IRON, a) }
      if (globe) { cylinder(X, Z, y - .3, .06, .3, IRON, 5); cylinder(X, Z, y - .05, .2, .4, 0xf6f2e4, n) }
      else { cylinder(X, Z, y - .3, .1, .3, IRON, 5); cylinder(X, Z, y, .19, .42, 0xf1ead0, 6); cylinder(X, Z, y + .42, .24, .1, IRON, 6); if (detail) cylinder(X, Z, y + .52, .1, .2, IRON, 5) }
    }
    if (arms > 1 && detail) cylinder(x, z, h, .04, .55, IRON, 5)
  })
}
// Crown of a laurel clipped as a drum over a bare trunk.
function clipped(x, z, r, h = 4.4, foot = 1.7) {
  [x, z] = aside(x, z, .8);
  solidCircle(x, z, .25);
  add(x, z, detail => {
    cylinder(x, z, -.2, .16, foot + .5, 0x7a6a55, 6);
    const n = detail ? 11 : 7;
    for (const [q, y, H] of [[r, foot, h - foot - .4], [r * .82, foot, h - foot]]) cylinder(x, z, y, q, H, 0x3f6130, n);
    if (detail) for (let i = 0; i < 9; i++) { const a = i * .7, k = r * .86; shrub(x + k * cos(a), foot + (h - foot) * (.05 + .3 * (i % 3) / 2), z + k * sin(a), r * .34, (h - foot) * .55, !low) }
  })
}
const orange = (x, z, r = 1.5, h = 3.6) => { [x, z] = aside(x, z); if (blockedAt(x, z, .3)) return; solidCircle(x, z, .16); add(x, z, detail => crown(x, z, r, h, { leaf: 1, tint: .92 + .2 * luck(x, z), clear: .4, detail })) };
const shade = (x, z, r, h, leaf = 0) => { [x, z] = aside(x, z, .8); solidCircle(x, z, .2 + r * .06); add(x, z, detail => crown(x, z, r, h, { leaf, tint: .9 + .15 * luck(x, z), clear: .3, detail })) };
const date = (x, z, h) => { if (blockedAt(x, z, .3)) return; solidCircle(x, z, .28); add(x, z, () => palm(x, z, h)) };
function hedge(pts, w, h) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / 3)), a = atan2(Z - z, X - x);
    if (d < .3) continue;
    localObstacle([x, z, X, Z], 'kerb');
    for (let j = 0; j < n; j++) {
      const p = [x + (X - x) * j / n, z + (Z - z) * j / n], q = [x + (X - x) * (j + 1) / n, z + (Z - z) * (j + 1) / n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      site(...m, detail => {
        const nx = -sin(a) * w / 2, nz = cos(a) * w / 2, y = elevation(...p), Y = elevation(...q), at = (P, e, s, k) => [P[0] + nx * s, e + k, P[1] + nz * s];
        for (const s of [-1, 1]) quad(at(p, y, s, -.2), at(q, Y, s, -.2), at(q, Y, s * .9, h), at(p, y, s * .9, h), 0x4d6d35, s > 0 ? 1 : .8);
        quad(at(p, y, -.9, h), at(q, Y, -.9, h), at(q, Y, .9, h), at(p, y, .9, h), 0x5f8140, 1.05);
        if (detail && !low) shrub(m[0], elevation(...m) + h - .5, m[1], w * .55, .62, false)
      })
    }
  }
}
// A straight wall in absolute heights: both ends of a panel are shared with
// its neighbours. rail: iron bars over it.
function wall(pts, h, tone, { cap = 0xd8cfbc, thick = .2, rail = 0, iron = 0x39423f } = {}) {
  const line = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], n = max(1, Math.round(hypot(X - x, Z - z) / 5));
    for (let j = 0; j < n; j++) line.push([x + (X - x) * j / n, z + (Z - z) * j / n])
  }
  line.push(pts.at(-1));
  for (let i = 0; i + 1 < line.length; i++) {
    const p = line[i], q = line[i + 1], d = hypot(q[0] - p[0], q[1] - p[1]);
    if (d < .05) continue;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (roadGap(...m) < .35 || roadGap(...p) < 0 || roadGap(...q) < 0) continue;
    counts.walls += d;
    localObstacle([...p, ...q], 'wall');
    const nx = -(q[1] - p[1]) / d * thick / 2, nz = (q[0] - p[0]) / d * thick / 2;
    site(...m, detail => {
      const y = elevation(...p), Y = elevation(...q), at = (P, e, s, k) => [P[0] + nx * s, e + k, P[1] + nz * s];
      for (const s of [-1, 1]) { quad(at(p, y, s, -.6), at(q, Y, s, -.6), at(q, Y, s, h), at(p, y, s, h), tone, s > 0 ? 1 : .84); quad(at(p, y, s * 1.3, h), at(q, Y, s * 1.3, h), at(q, Y, s * 1.3, h + .08), at(p, y, s * 1.3, h + .08), cap, s > 0 ? 1 : .84) }
      quad(at(p, y, -1.3, h + .08), at(q, Y, -1.3, h + .08), at(q, Y, 1.3, h + .08), at(p, y, 1.3, h + .08), cap, 1.08);
      for (const [P, e, s] of [[p, y, 1], [q, Y, -1]]) quad(at(P, e, -s, -.6), at(P, e, s, -.6), at(P, e, s, h), at(P, e, -s, h), tone, .9);
      if (!rail) return;
      const bar = (t, T, lo, hi) => { const g = (r, k) => [p[0] + (q[0] - p[0]) * r, y + (Y - y) * r + h + k, p[1] + (q[1] - p[1]) * r]; quad(g(t, lo), g(T, lo), g(T, hi), g(t, hi), iron) };
      bar(0, 1, .12, .17); bar(0, 1, rail - .06, rail); bar(0, .05 / d, 0, rail + .05);
      if (detail) for (let t = .16; t < d; t += low ? .4 : .2) bar(t / d, (t + .03) / d, .1, rail)
    })
  }
}

// ------------------------------------------------------- plaza de la Iglesia
{
  const S = [-4771, -6143, -4766, -6154, -4759, -6166, -4750, -6167, -4729, -6146, -4727, -6139, -4741, -6112, -4752, -6110, -4748, -6122, -4769, -6136];
  square(S, '#aca79c', '#8b867c', 2.4, .42);
  for (const [x, z, r] of [[-4757.8, -6153.6, 1.9], [-4761.4, -6148, 2.7], [-4763.8, -6142.4, 2], [-4732.2, -6141.4, 2.1], [-4734.8, -6135.4, 1.9], [-4736.6, -6129.6, 1.6]]) clipped(x, z, r);
  for (const [x, z] of [[-4749.4, -6152.2], [-4741, -6148.2], [-4746.4, -6129.2], [-4761, -6135.6]]) orange(x, z, 1.45, 3.4);
  for (const [x, z] of [[-4744.6, -6118.4], [-4746.4, -6114.6]]) shade(x, z, 2, 4.6, 1);
  for (const [x, z, a] of [[-4736.2, -6138.9, 1.2], [-4737.9, -6135.4, 1.2], [-4739.4, -6131.6, 1.2], [-4760.4, -6142.2, -1.95], [-4759.4, -6146.4, -1.95]]) bench(x, z, a);
  for (const [x, z] of [[-4738, -6143.6], [-4742.6, -6132.6], [-4760.6, -6139], [-4748, -6162.6]]) lantern(x, z, .4, 2, 5, true);
  // Old stone fountain with its trough.
  const F = [-4744.4, -6149.6];
  solidBox(...F, 2, 1.6, .5, 'wall');
  add(...F, detail => localFrame(...F, .5, () => {
    box(0, -.1, 0, 2.2, .5, 1.7, 0xa38c69); box(0, .4, -.1, 1.5, 1.1, 1, 0xb39a75); box(0, 1.5, -.1, 1.8, .22, 1.25, 0xc3ab86); box(0, 1.72, -.1, 1, .5, .8, 0xb39a75);
    if (detail) { cylinder(0, -.1, 2.2, .3, .35, 0xc3ab86, 8); box(0, .95, .43, .12, .1, .2, 0x55504a) }
  }));
  // The glazed terrace of the bar and its parasols.
  const T = [-4759, -6159.2], a = 2.02;
  solidBox(...T, 9.4, 4, a, 'wall');
  add(...T, detail => localFrame(...T, a, () => {
    box(0, -.2, 0, 9.4, 1, 4, 0xf0eee6); box(0, .8, 0, 9.3, 1.6, 3.9, 0x2b2f33); box(0, 2.4, 0, 9.7, .22, 4.3, 0xf2f0ea);
    if (detail) for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) box(i * 1.16, .8, s * 1.98, .09, 1.6, .06, 0xf2f0ea)
  }));
  terrace(-4754.4, -6161.4, a, 0xf3f0e6); terrace(-4754.6, -6148.6, a, 0xf3f0e6)
}

// --------------------------------------------- plaza of the bandstand, Hercules
{
  const S = [-4752, -5960, -4738, -5957, -4727, -5950, -4735.5, -5935, -4744, -5911, -4750.5, -5899.5, -4738, -5891, -4766, -5892, -4772, -5897, -4770, -5905.4, -4788, -5914, -4795, -5920, -4780, -5927, -4766, -5931, -4758, -5936, -4751, -5950];
  square(S, '#b3aea3', '#97928a', 1.8, .5, c => {
    // Chequered floor before the bandstand and the carpet of pebbles behind it.
    turned(c, -4750.4, -5929, .5, () => { for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d9d5cb' : '#8f8d88'; c.fillRect(i, j, 1, 1) } });
    turned(c, -4758, -5915.6, .36, () => { c.fillStyle = '#b39187'; c.fillRect(-4.4, -7, 8.8, 14); c.strokeStyle = '#cdc6ba'; c.lineWidth = .22; c.strokeRect(-3.9, -6.5, 7.8, 13); for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(0, i * 2.4, 1, 0, 2 * PI); c.stroke() } })
  });
  // The red street round it.
  slab([-4799, -5925, -4796, -5914, -4788, -5915, -4770, -5921, -4764, -5930, -4762, -5937, -4772, -5933, -4780, -5924], '#ad8074', 6.7, '#c9c2b4');
  for (const [x, z] of [[-4754.6, -5943.4], [-4757.6, -5937], [-4760.6, -5930], [-4767.8, -5918.4], [-4770.4, -5913], [-4771, -5902.6], [-4763, -5898.4], [-4733.4, -5946.6], [-4736.6, -5941], [-4739, -5935.4], [-4746.6, -5922.6], [-4749.6, -5916.6], [-4753, -5910], [-4756, -5905], [-4748, -5953.6], [-4738.6, -5954.4], [-4750.6, -5949]]) orange(x, z, 1.7, 3.9);
  for (const [x, z, a] of [[-4756.4, -5933.6, 2.08], [-4764.6, -5924, 2.08], [-4742.8, -5928.6, -1.06], [-4751.4, -5913.4, -1.06], [-4769.6, -5908, 2.08]]) bench(x, z, a);
  for (const [x, z] of [[-4763.4, -5921], [-4745, -5925.8], [-4767, -5900], [-4741, -5932]]) lantern(x, z, .5, 1);
  // Bandstand: eight posts under a sheet roof.
  const [x, z] = [-4744.8, -5942.4], R = 4.4;
  solidCircle(x, z, R - .3, 'wall');
  add(x, z, detail => {
    const at = (i, r, y) => [x + r * cos((i + .5) * PI / 4), y, z + r * sin((i + .5) * PI / 4)];
    for (let i = 0; i < 8; i++) {
      const f = .85 + .15 * sin(i * PI / 4 + .8);
      quad(at(i, R, -.3), at(i + 1, R, -.3), at(i + 1, R, .9), at(i, R, .9), 0xe8e2d4, f); tri(at(i, R, .9), at(i + 1, R, .9), [x, .9, z], 0xa8674f);
      const p = at(i, R - .3, 0); cylinder(p[0], p[2], .9, .08, 3, IRON, 6);
      quad(at(i, R + .5, 3.8), at(i + 1, R + .5, 3.8), at(i + 1, R + .5, 4.1), at(i, R + .5, 4.1), 0x6e7577, f); tri(at(i, R + .5, 4.1), at(i + 1, R + .5, 4.1), [x, 5.7, z], 0x9da3a4, f); tri(at(i, R + .5, 3.8), at(i + 1, R + .5, 3.8), [x, 4, z], 0xd8d4c8, .7);
      if (detail && i !== 5) { const A = at(i, R - .3, 1.8), B = at(i + 1, R - .3, 1.8); for (const y of [0, -.4, -.8]) quad([A[0], A[1] + y, A[2]], [B[0], B[1] + y, B[2]], [B[0], B[1] + y + .05, B[2]], [A[0], A[1] + y + .05, A[2]], IRON) }
    }
    cylinder(x, z, 5.6, .1, .9, 0x6e7577, 6)
  });
  // Long steel pergola towards the avenue, its bed and its balustrade.
  slab([-4749, -5898.6, -4738, -5892.6, -4744, -5887.8, -4754, -5891], '#8d9a62', 6.8);
  const P = [-4754, -5890.6], a = .3;
  site(...P, detail => localFrame(...P, a, () => {
    const g = elevation(...P);
    for (let i = -4; i <= 4; i++) { cylinder(i * 2.6, 0, g - .2, .07, 3, 0x3a3432, 6); box(i * 2.6, g + 2.7, 0, .08, .08, 3, 0x3a3432) }
    box(0, g + 2.8, 0, 21.6, .07, 3.1, 0x4b4543); if (detail) for (const s of [-3, 0, 3]) { box(s * 2.4, g, .3, 2, .45, .5, 0xb9b3a6) }
  }));
  for (let i = -4; i <= 4; i++) solidCircle(P[0] + i * 2.6 * cos(a), P[1] + i * 2.6 * sin(a), .1, 'post');
  wall([[-4766, -5890.4], [-4743.6, -5883.6]], .35, 0xe9e5da, { rail: .65, iron: 0xe9e5da, thick: .3 });
  // Two old rubber trees that shade the corner.
  shade(-4752.4, -5878.4, 7, 13); shade(-4747.4, -5866.6, 7.6, 13.4);
  for (const [x, z] of [[-4774.6, -5852.4], [-4771, -5848.8], [-4766.4, -5848.4], [-4759.4, -5850], [-4753.6, -5849.6], [-4755, -5854.6], [-4774, -5858]]) orange(x, z, 1.9, 4);
  square([-4781, -5858, -4756, -5853, -4752, -5843, -4778, -5844], '#b5aa9a', '#8a5f52', 1.2, .3);
  terrace(-4762, -5853.6, .3, 0xf4f2ea); terrace(-4761.6, -5848.4, .3, 0xf4f2ea);
  // Gardens on the other corner of the avenue: four beds behind low hedges.
  for (const [u, v, r, k] of [[-4705.4, -5897, 4.4, 5], [-4695, -5894.4, 4.2, 5], [-4709.2, -5886.6, 4.2, 8], [-4697.4, -5883.4, 4.4, 5]]) {
    const ring = Array.from({ length: k }, (_, i) => { const a = (i + .5) * 2 * PI / k + .3; return [u + r * cos(a), v + r * sin(a)] });
    if (ring.some(p => roadGap(...p) < .6)) continue;
    slab(ring.flat(), '#a08f62', 6.8, '#d0c8b8'); hedge([...ring, ring[0]], .6, .7)
  }
  shade(-4705, -5897.6, 2.6, 6); date(-4697.4, -5883.6, 7.6); date(-4695.6, -5886, 6.4); shade(-4706, -5885, 1.8, 4)
}
// Hercules standing between two lions, back to back with the plaza, on an
// octagon with the tiles of the towns of the Campo; a ring of pebbles outside.
{
  const [x, z] = [-4728.6, -5874.6];
  solidCircle(x, z, 6.4, 'wall');
  (hub.fountainSounds ||= []).push({ x, z });
  add(x, z, detail => {
    const n = detail ? 32 : 16, PALE = 0xece6d8, OCHRE = 0x94643a, GREY = 0x6d7468;
    const at = (i, m, r, y) => [x + r * cos((i + .5) * 2 * PI / m), y, z + r * sin((i + .5) * 2 * PI / m)];
    const ring = (m, r, y, R, Y, k, f = 1) => { for (let i = 0; i < m; i++) quad(at(i, m, r, y), at(i + 1, m, r, y), at(i + 1, m, R, Y), at(i, m, R, Y), k, f * (.86 + .16 * sin(i * 2 * PI / m + .8))) };
    ring(n, 6.6, -.4, 6.4, .12, 0xcfcac0); ring(n, 6.4, .12, 5.4, .3, 0xa9a498, 1.1);
    ring(n, 5.4, .1, 5.4, 1, PALE); ring(n, 5.46, .9, 5.46, 1.04, 0x3f6b52); ring(n, 5.46, 1.04, 5, 1.04, 0xf5f1e6, 1.1); ring(n, 5, 1.04, 5, .3, PALE, .8);
    disc(x, .62, z, 5, 5, 0xc9c3b4, n);
    ring(8, 3.5, .3, 3.5, 1.9, PALE); ring(8, 3.62, 1.9, 3.62, 2.12, 0xf5f1e6); ring(8, 3.62, 2.12, .1, 2.14, 0xe2dccd, 1.08);
    if (detail) for (let i = 0; i < 8; i++) {
      const A = at(i, 8, 3.54, 0), B = at(i + 1, 8, 3.54, 0), g = (t, y) => [A[0] + (B[0] - A[0]) * t, y, A[2] + (B[2] - A[2]) * t];
      quad(g(.08, 1.3), g(.92, 1.3), g(.92, 1.8), g(.08, 1.8), 0xf6f3ea); quad(g(.12, 1.34), g(.5, 1.34), g(.5, 1.5), g(.12, 1.5), 0x3f6b52); quad(g(.72, 1.34), g(.88, 1.34), g(.88, 1.72), g(.72, 1.72), i % 2 ? 0xd0a33a : 0xa83a34);
      for (const t of [.25, .5, .75]) quad(g(t - .03, .62), g(t + .03, .62), g(t + .03, 1.2), g(t - .03, 1.2), 0x7d9a82)
    }
    localFrame(x, z, .25, () => {
      // The lions walk forward (+z), a hand of the hero on each mane.
      for (const s of [-1, 1]) {
        const X = s * 1.15;
        blob(X, 3.62, -.35, .42, .46, .95, OCHRE, 8); blob(X, 3.85, .62, .5, .62, .52, 0x7c5230, 8); blob(X, 4.02, 1.12, .28, .3, .34, OCHRE, 7);
        for (const [u, v] of [[-.24, .75], [.24, .5], [-.24, -.95], [.24, -.7]]) { box(X + u, 2.14, v, .2, 1.3, .24, OCHRE); if (detail) box(X + u, 2.14, v + .12, .24, .16, .36, OCHRE) }
        if (detail) { box(X, 3, -1.36, .07, .75, .07, OCHRE); blob(X, 2.95, -1.4, .11, .16, .11, 0x7c5230, 5) }
        // Leg, thigh, arm.
        box(s * .24, 2.14, -.15, .27, .95, .32, GREY); blob(s * .22, 3.4, -.15, .2, .5, .22, GREY, 7);
        blob(s * .62, 4.95, .02, .34, .17, .17, GREY, 6); blob(s * .92, 4.65, .25, .14, .3, .22, GREY, 6)
      }
      blob(0, 3.9, -.15, .36, .32, .26, GREY, 8); blob(0, 4.6, -.12, .46, .6, .3, GREY, 8); cylinder(0, -.1, 5.1, .12, .2, GREY, 6); blob(0, 5.42, -.06, .2, .25, .22, GREY, 7)
    })
  })
}

// ------------------------------------------------- park of the covered market
{
  slab([-4690, -5822, -4662, -5815, -4648, -5784, -4646, -5776, -4655, -5778, -4676, -5776, -4693, -5786, -4701, -5806], '#a39a6d', 6.2);
  square([-4684, -5780, -4672, -5776, -4640, -5772, -4634, -5748, -4640, -5727, -4680, -5722, -4692, -5745, -4694, -5768], '#b1aca2', '#96918a', 2.2, .3);
  // Sunken stage: rings of steps, and the hedges round it.
  const [x, z] = [-4677, -5793], oct = r => Array.from({ length: 8 }, (_, i) => [x + r * cos((i + .5) * PI / 4), z + r * sin((i + .5) * PI / 4)]).flat();
  [[9.2, '#b9b3a7'], [7.6, '#a29c91'], [6.8, '#bdb7ab'], [6, '#a29c91'], [5.2, '#c3bdb1']].forEach(([r, k], i) => slab(oct(r), k, 6.8 + i * .01, '#8d887d'));
  hedge([[-4689.6, -5802.6], [-4687.6, -5807.4], [-4675, -5809], [-4671, -5804.6]], 1.2, .9); hedge([[-4663, -5811], [-4658, -5800], [-4656, -5790]], 1.2, .9); hedge([[-4668, -5783.4], [-4661, -5779]], 1.2, .9); hedge([[-4689, -5777], [-4683, -5782.4]], 1.2, .9);
  // Playgrounds on green rubber inside a fence of coloured stakes.
  for (const ring of [[[-4660, -5766], [-4646, -5766], [-4641.6, -5757], [-4642.6, -5751], [-4658.4, -5755]], [[-4682, -5757.4], [-4676.6, -5753], [-4675.4, -5746], [-4684, -5741], [-4689, -5746]]]) {
    slab(ring.flat(), '#4f8f55', 6.8);
    const m = [ring.reduce((t, p) => t + p[0], 0) / 5, ring.reduce((t, p) => t + p[1], 0) / 5];
    for (let i = 0; i < 5; i++) {
      const p = ring[i], q = ring[(i + 1) % 5], d = hypot(q[0] - p[0], q[1] - p[1]), c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      if (i === 3) continue;
      localObstacle([...p, ...q], 'wall');
      site(...c, detail => { const k = detail ? floor(d / .3) : floor(d / 1.2); for (let j = 0; j < k; j++) { const u = p[0] + (q[0] - p[0]) * j / k, v = p[1] + (q[1] - p[1]) * j / k; box(u, elevation(u, v) - .1, v, detail ? .13 : .5, 1, .05, [0xd8433a, 0xf0c53a, 0x3d8a4c, 0x3572b8][j % 4], atan2(q[1] - p[1], q[0] - p[0])) } })
    }
    slide(...m, 0xd8433a, 0x3572b8)
  }
  for (const [x, z, a] of [[-4664, -5777, .3], [-4671, -5755, 1.2], [-4648.6, -5742, -1.4], [-4650, -5730, -1.1], [-4681, -5731, .9], [-4686, -5768, 1.4]]) if (open(x, z, 1, .5)) bench(x, z, a);
  for (const [x, z] of [[-4664, -5782], [-4655, -5772], [-4642, -5745], [-4683, -5738], [-4691, -5770], [-4690, -5792]]) if (open(x, z, .3, .3)) lantern(x, z, .3)
}
function slide(x, z, tone, post) {
  if (!open(x, z, 1.6, .5)) return;
  solidBox(x, z, 3.6, 1.8, .4, 'wall');
  add(x, z, detail => localFrame(x, z, .4, () => {
    for (const u of [-1.3, -.1]) for (const v of [-.6, .6]) box(u, 0, v, .11, 2.6, .11, post);
    box(-.7, 1.25, 0, 1.4, .1, 1.4, 0xf0c53a); for (const s of [-1, 1]) quad([-1.5, 2.5, s * .85], [.1, 2.5, s * .85], [.1, 3.1, 0], [-1.5, 3.1, 0], tone, s > 0 ? 1 : .85);
    quad([-.02, 1.32, -.3], [-.02, 1.32, .3], [2.2, .2, .3], [2.2, .2, -.3], 0xe9e6dd, 1.05); if (detail) for (const v of [-.33, .33]) quad([-.02, 1.32, v], [2.2, .2, v], [2.2, .44, v], [-.02, 1.6, v], tone)
  }))
}

// ------------------------------------------------------ avenida Jose Chamizo
// Straight from Hercules to the bull: a bed of grass at each side of the two
// carriageways, and beyond it a service lane with cars against the pavement.
{
  const T = [.9531, .3026], N = [.3026, -.9531], O = [-4671.8, -5855.3], turn = atan2(T[1], T[0]);
  const at = (X, o) => { const t = (X - O[0] - N[0] * o) / T[0]; return [O[0] + T[0] * t + N[0] * o, O[1] + T[1] * t + N[1] * o] };
  const strip = (x, X, o, w) => [...at(x, o - w / 2), ...at(X, o - w / 2), ...at(X, o + w / 2), ...at(x, o + w / 2)];
  for (const [x, X, o] of [[-4666, -4562, 9.8], [-4555, -4500, 9.8], [-4700, -4665, -8.4], [-4649, -4588, -8.4], [-4563, -4470, -8.4]]) {
    const ring = strip(x, X, o, 4.4), s = Math.sign(o);
    slab(ring, '#55565a', 6.3, '#c9c3b6');
    for (let u = x + 5; u < X - 4; u += 5.7) {
      const [a, b] = at(u, o + s * 1.15);
      if (luck(a, b) < .3 || blockedAt(a, b, 1) || crossingNear(a, b, 4) || roadGap(a, b) < 1.2) continue;
      const n = parkedCars.length;
      parked(a, b, turn + PI / 2 + (s > 0 ? PI : 0), parkingColors[floor(luck(b, a) * parkingColors.length)], true);
      if (parkedCars.length > n) hub.standCar(parkedCars.at(-1))
    }
  }
  for (const [x, X, o] of [[-4704, -4674, 6.7], [-4666, -4633, 6.7], [-4628, -4563, 6.7], [-4551, -4500, 6.7], [-4483, -4462, 6.7], [-4702, -4663, -5.6], [-4651, -4633, -5.6], [-4628, -4587, -5.6], [-4557, -4467, -5.6]]) {
    slab(strip(x, X, o, 1.9), '#7a9150', 6.7, '#d3cdc0')
  }
  // The middle: a low brick planter with white gravel, clipped bushes, lamps.
  for (let x = -4700, k = 0; x < -4456; x += 3.6, k++) {
    const a = at(x, .2), b = at(x + 3.6, .2), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (crossingNear(...m, 4.4) || roadGap(...m) < .3) continue;
    localObstacle([...a, ...b], 'kerb');
    site(...m, detail => {
      const y = elevation(...a), Y = elevation(...b), g = (P, e, s, h) => [P[0] + N[0] * s, e + h, P[1] + N[1] * s];
      for (const s of [-.42, .42]) quad(g(a, y, s, -.2), g(b, Y, s, -.2), g(b, Y, s, .3), g(a, y, s, .3), 0x9c5a44, s > 0 ? 1 : .85);
      quad(g(a, y, -.42, .3), g(b, Y, -.42, .3), g(b, Y, .42, .3), g(a, y, .42, .3), 0xb5afa2);
      for (const [P, e] of [[a, y], [b, Y]]) quad(g(P, e, -.42, -.2), g(P, e, .42, -.2), g(P, e, .42, .3), g(P, e, -.42, .3), 0x8c503c)
    });
    if (k % 7 === 3) lantern(...m, turn + PI / 2, 2, 5.4);
    else if (k % 2) add(...m, detail => { shrub(m[0], .25, m[1], .5, 1.15, detail); if (k % 4 === 1) shrub(m[0], .9, m[1], .4, 1, detail) })
  }
  // Tall date palms and royal palms of the beds, one by one over the orthophoto.
  for (const [x, z] of [[-4649.7, -5856.9], [-4638, -5837.7], [-4625.6, -5841.8], [-4611.2, -5830.8], [-4603.6, -5825.3], [-4601.6, -5843.9], [-4600.2, -5830.1], [-4576.8, -5817.1], [-4574.7, -5822.6], [-4572, -5830.1], [-4565.8, -5817.1], [-4566.5, -5812.3], [-4555.5, -5828.8], [-4532.1, -5802.6], [-4524.6, -5799.2], [-4516.3, -5795.8], [-4514.9, -5801.3], [-4492.9, -5798.5]]) {
    const [X, Z] = aside(x, z, .5);
    if (!crossingNear(X, Z, 2.5)) date(X, Z, 8 + 5 * luck(x, z))
  }
}

// --------------------------------------------------- pergola of calle Alcaria
// A corner of brick posts and timber under a vine, on a chequered floor with a
// low tiled wall and railings to the street. Plan fitted to the island that the
// lanes of the game leave.
{
  const O = [[-4648.7, -6009.2], [-4651.2, -6001], [-4641.5, -6002.6]], I = [[-4646.6, -6008.6], [-4648, -6003.8], [-4642.4, -6005]];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], posts = L => [L[0], mix(L[0], L[1], .5), L[1], mix(L[1], L[2], .5), L[2]];
  square([-4649, -6010, -4653, -6001, -4650, -5998, -4640.6, -6001, -4641.4, -6005.4, -4645.6, -6010], '#d3c3ac', '#a4584a', .5, .3);
  const o = posts(O), i = posts(I), top = max(...o.map(p => elevation(...p))) + 2.7;
  for (const p of [...o, ...i]) solidBox(...p, .46, .46, .3, 'wall');
  for (let k = 0; k < 4; k++) wall([o[k], o[k + 1]], .5, 0xf0eee6, { cap: 0x4a68a8, thick: .3, rail: .7 });
  site(-4647, -6004.6, detail => {
    const beam = (a, b, y, w, h) => box((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, hypot(b[0] - a[0], b[1] - a[1]) + .5, h, w, 0x5d4634, atan2(b[1] - a[1], b[0] - a[0]));
    for (const p of [...o, ...i]) { const y = elevation(...p) - .2; box(p[0], y, p[1], .44, top - y, .44, 0xa9705a, .3) }
    for (let k = 0; k < 4; k++) {
      beam(o[k], o[k + 1], top, .2, .26); beam(i[k], i[k + 1], top, .2, .26);
      for (let t = 0; t < 1; t += .25) {
        const a = mix(o[k], o[k + 1], t), b = mix(i[k], i[k + 1], t); beam(a, b, top + .24, .1, .16);
        for (const v of detail ? [-.05, .3, .65, 1.02] : [.1, .8]) { const q = mix(a, b, v), l = luck(q[0], q[1]); shrub(q[0], top + .1 - .5 * l * (v < 0 || v > 1), q[1], .62 + .3 * l, .55 + .3 * l, detail) }
      }
    }
  })
}

// ------------------------------------------------------------ recinto ferial
// The fairground between the two avenues is one esplanade of bare concrete and
// beaten earth, empty but for cars, with the pale floors of the booths. Drawn
// over the orthophoto; which cars stand there is approximate.
const FAIR = [-4490, -5659, -4487, -5608, -4481, -5544, -4467, -5471, -4438, -5341, -4450, -5331, -4509, -5343, -4530, -5358, -4635, -5598, -4630, -5614, -4519, -5665];
{
  // The walk along the avenue: cream and pink paving under palms and cypresses.
  square([-4525, -5351, -4546, -5344, -4650, -5586, -4632, -5601], '#cfc0ac', '#b39c8c', 1.6, 1.17);
  // Tones the ground shader takes for smooth concrete and for beaten earth.
  slab(FAIR, '#aeaeac', 6.45, '#c9c4b8');
  for (const ring of [[-4557, -5650, -4519, -5664, -4497, -5656, -4495, -5632, -4541, -5608], [-4540, -5604, -4501, -5618, -4497, -5560, -4488, -5503, -4498, -5506], [-4505, -5413, -4483, -5421, -4490, -5490, -4478, -5488, -4460, -5400, -4442, -5344, -4452, -5335, -4508, -5346, -4522, -5362, -4504, -5376, -4500, -5390]]) slab(ring, '#c0a97c', 6.46);
  for (const ring of [[-4578, -5596, -4564, -5604, -4552, -5586, -4573, -5578], [-4571, -5576, -4551, -5584, -4541, -5562, -4561, -5554], [-4559, -5549, -4538, -5557, -4525, -5527, -4546, -5519], [-4543, -5517, -4523, -5523, -4516, -5506, -4530, -5499, -4536, -5503]]) slab(ring, '#cbc0b3', 6.47, '#a8a49a');
  slab([-4586, -5639, -4576, -5642, -4560, -5602, -4569, -5601], '#b8a498', 6.47, '#a08c82');
  paint(boundsOf(FAIR), 6.48, c => {
    c.save(); c.clip(pathOf(FAIR)); c.lineCap = 'butt';
    const line = (w, tone, ...q) => { c.lineWidth = w; c.strokeStyle = tone; c.beginPath(); for (let i = 0; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]); c.stroke() };
    line(8, '#9c9c9b', -4567, -5640, -4492, -5493, -4482, -5440); line(4.6, '#989897', -4541, -5470, -4500, -5396); line(6, '#a2a2a1', -4546, -5402, -4476, -5430); line(3, '#a2a2a1', -4590, -5600, -4541, -5478);
    // Joints of the concrete, five metres apart.
    c.globalAlpha = .55;
    for (let k = -30; k < 60; k++) line(.07, '#7f7c74', -4640 + k * 5 * .92, -5600 + k * 5 * -.39, -4530 + k * 5 * .92, -5345 + k * 5 * -.39);
    for (let k = 0; k < 60; k++) line(.07, '#7f7c74', -4640 + k * 5 * .4, -5610 + k * 5 * .92, -4500 + k * 5 * .4, -5670 + k * 5 * .92);
    c.restore()
  });
  const row = (x, z, X, Z, step, turn, rate) => {
    const d = hypot(X - x, Z - z);
    for (let t = 0; t < d; t += step) {
      const a = x + (X - x) * t / d, b = z + (Z - z) * t / d;
      if (luck(a, b) > rate || blockedAt(a, b, 1.1) || roadGap(a, b) < 1.6 || crossingNear(a, b, 4)) continue;
      const n = parkedCars.length;
      parked(a, b, turn, parkingColors[floor(luck(b, a) * parkingColors.length)], true);
      if (parkedCars.length > n) hub.standCar(parkedCars.at(-1))
    }
  };
  row(-4499.4, -5598, -4494, -5534, 3.3, 0, .8); row(-4557, -5648, -4545, -5618, 3.1, .35, .75); row(-4553, -5651, -4531, -5655, 3, 1.25, .7);
  row(-4531, -5626, -4500, -5638, 4.4, 1.25, .6); row(-4596, -5621, -4585, -5588, 4.6, 1.2, .5); row(-4497, -5399, -4485, -5402, 3, 1.4, .8);
  // Rows of trees as mapped in OpenStreetMap, heights from the LiDAR: old laurels
  // down the middle and by the east avenue; on the west one tall fan palms and
  // clipped cypresses in turn, with double lanterns.
  const along = (x, z, X, Z, step, fn) => { const n = Math.round(hypot(X - x, Z - z) / step); for (let i = 0; i <= n; i++) { const a = x + (X - x) * i / n, b = z + (Z - z) * i / n; if (open(a, b, .35, .4)) fn(a, b, i) } };
  const laurel = (r, h) => (x, z) => shade(x, z, r * (.85 + .3 * luck(x, z)), h * (.88 + .24 * luck(z, x)));
  along(-4611, -5622, -4557, -5498, 9, laurel(4.6, 12.5)); along(-4552, -5487, -4546, -5474, 7, laurel(4.4, 12));
  along(-4487, -5642, -4458, -5434, 9, laurel(2.7, 6)); along(-4454, -5421, -4434, -5334, 9, laurel(2.7, 6));
  // The rows of both kerbs, set back as far as the lane of the game asks for.
  for (const [side, ...r] of [[1, -4636, -5587, -4590, -5479], [1, -4587, -5471, -4540, -5362], [-1, -4645, -5583, -4599, -5474], [-1, -4597, -5469, -4550, -5357]]) {
    const d = hypot(r[2] - r[0], r[3] - r[1]), nx = side * (r[3] - r[1]) / d, nz = -side * (r[2] - r[0]) / d, n = Math.round(d / 7.5);
    for (let i = 0; i <= n; i++) {
      let x = r[0] + (r[2] - r[0]) * i / n, z = r[1] + (r[3] - r[1]) * i / n, k = 0;
      while (k++ < 9 && !open(x, z, .35, .5)) { x += nx * .4; z += nz * .4 }
      if (k > 9 || crossingNear(x, z, 3)) continue;
      if (i % 6 === 3) lantern(x, z, 1.17, 2, 5.4);
      else if (i % 2) { solidCircle(x, z, .25); add(x, z, detail => cypress(x, z, elevation(x, z), 4.6 + luck(x, z), detail)) }
      else date(x, z, 10 + 3.5 * luck(x, z))
    }
  }
  if (open(-4490, -5489, 3, 1)) { solidBox(-4490, -5489, 6, 7, .2, 'wall'); add(-4490, -5489, () => localFrame(-4490, -5489, .2, () => { box(0, -.2, 0, 6, 3, 7, 0xe9e5da); box(0, 2.8, 0, 6.6, .22, 7.6, 0xc9c3b6); for (const v of [-1.8, 1.8]) box(3.02, 0, v, .06, 2.1, .9, 0x4d6a5a) })) }
}

// ----------------------------------------------------------- round La Montera
// Paving in a ring, the wide red and white steps to the avenue, lawns.
{
  const C = [-4375, -5434.5], arc = (r, a, b, k = 24) => Array.from({ length: k + 1 }, (_, i) => { const t = a + (b - a) * i / k; return [C[0] + r * cos(t), C[1] + r * sin(t)] }).flat();
  square([...arc(53, PI * .42, PI * 1.62), ...arc(38, PI * 1.62, PI * .42)], '#b9b4aa', '#98938a', 2.6, 0);
  square([-4447, -5450, -4432, -5449, -4428, -5434, -4430, -5414, -4437, -5415], '#b9b4aa', '#98938a', 2.6, .1, c => {
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#d8d2c6' : '#a8594d'; c.beginPath(); c.moveTo(-4446 + i * 1.3, -5449); c.lineTo(-4444.8 + i * 1.3, -5449); c.lineTo(-4435.2 + i * 1.3, -5415); c.lineTo(-4436.4 + i * 1.3, -5415); c.fill() }
  });
  slab([-4455, -5486, -4425, -5488, -4412, -5484, -4429, -5466, -4434, -5451, -4446, -5453], '#6f8f4c', 6.2, '#cbc5b8');
  for (const [x, z, r] of [[-4398.6, -5475.6, 4.4], [-4389.4, -5480, 4.4], [-4381, -5480.6, 3.7], [-4372.6, -5480.4, 3], [-4364.8, -5479, 3.6], [-4356.4, -5476, 4.2], [-4394.4, -5391.6, 4.4], [-4384.4, -5389.4, 3.6], [-4376, -5389, 3], [-4353, -5394, 3.8]]) clipped(x, z, r, 7.4, 2.2);
  for (const [x, z] of [[-4412, -5480], [-4394, -5487], [-4373, -5488], [-4422, -5414], [-4412, -5392], [-4390, -5383], [-4434, -5439], [-4433, -5427]]) if (open(x, z, .3, .3)) lantern(x, z, .3, 2, 5);
  for (const [x, z, h] of [[-4428, -5474, 9], [-4424.6, -5470, 8], [-4430.4, -5467, 8.6], [-4425.6, -5399, 8.4], [-4421.4, -5394, 9], [-4417, -5397.6, 7.6]]) date(x, z, h)
}

// ------------------------------------------------------- polideportivo San Rafael
// Padel courts, the two pools without water, and the garden of the avenue.
{
  const a = 1.241, turf = '#79885c';
  for (const [x, z, t] of [[-4153.5, -6195.7, 0], [-4143.4, -6192.3, 0], [-4127.3, -6186.6, 0], [-4115.4, -6182.6, 0], [-4152.2, -6172.6, 1], [-4132.4, -6165.8, 1]]) {
    const A = -a + (t ? PI / 2 : 0), u = [cos(A), sin(A)], v = [-u[1], u[0]], P = (p, q) => [x + u[0] * p + v[0] * q, z + u[1] * p + v[1] * q];
    const ring = [P(-10, -5), P(10, -5), P(10, 5), P(-10, 5)];
    paint(boundsOf(ring.flat()), 6.8, c => { const line = (...q) => { c.beginPath(); q.forEach(k => c.lineTo(...P(...k))); c.stroke() }; c.fillStyle = turf; c.fill(pathOf(ring.flat())); c.strokeStyle = '#eef0e8'; c.lineWidth = .12; line([-7, -5], [-7, 5]); line([7, -5], [7, 5]); line([-7, 0], [7, 0]); c.strokeStyle = '#3f4a3a'; line([0, -5], [0, 5]) });
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = hypot(q[0] - p[0], q[1] - p[1]), end = i % 2;
      if (blockedAt(...m, .1)) return;
      localObstacle([...p, ...q], 'wall');
      site(...m, detail => {
        const g = (k, y) => { const X = p[0] + (q[0] - p[0]) * k, Z = p[1] + (q[1] - p[1]) * k; return [X, elevation(X, Z) + y, Z] }, bar = (y, h = .06) => quad(g(0, y), g(1, y), g(1, y + h), g(0, y + h), 0x2c4a63);
        bar(2.95); bar(0, .12); if (end) bar(3.95);
        for (let k = 0; k <= d; k += detail ? 2 : 10) { const e = g(k / d, 0); box(e[0], e[1] - .1, e[2], .08, end || k < 4.1 || k > d - 4.1 ? 4.1 : 3.1, .08, 0x2c4a63) }
        if (detail && !end) for (let y = .7; y < 2.9; y += .55) bar(y, .03)
      })
    });
    site(x, z, detail => { const p = P(0, -5), q = P(0, 5), y = elevation(x, z); if (detail) quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + .9, q[1]], [p[0], y + .9, p[1]], 0x4a5552) })
  }
  for (const [x, z, L, W] of [[-4276.2, -6338.2, 50, 19.6], [-4232, -6317, 25.6, 15.4]]) {
    const u = [.28, -.96], P = (p, q) => [x + u[0] * p - u[1] * q, z + u[1] * p + u[0] * q], ring = (e = 0) => [P(-L / 2 - e, -W / 2 - e), P(L / 2 + e, -W / 2 - e), P(L / 2 + e, W / 2 + e), P(-L / 2 - e, W / 2 + e)].flat();
    slab(ring(1.6), '#b3a88f', 6.6); slab(ring(), '#c5d0cf', 6.7, '#e6e6de');
    paint(boundsOf(ring()), 6.9, c => {
      c.save(); c.clip(pathOf(ring())); c.strokeStyle = '#8ea3a8'; c.lineWidth = .3; for (let q = -W / 2 + 2.4; q < W / 2; q += 2.5) { c.beginPath(); c.moveTo(...P(-L / 2, q)); c.lineTo(...P(L / 2, q)); c.stroke() }
      for (let i = 0; i < 26; i++) { const p = P((luck(i, L) - .5) * L, (luck(L, i) - .5) * W); c.fillStyle = i % 2 ? '#dfe3de' : '#a49c88'; c.beginPath(); c.ellipse(...p, .5 + 2 * luck(i, 3), .4 + luck(3, i), i, 0, 2 * PI); c.fill() }
      c.restore()
    })
  }
  square([-4305, -6148, -4275.6, -6140.6, -4259, -6189, -4291, -6198], '#b4afa5', '#97928a', 3, .32, c => {
    c.fillStyle = '#758b57'; c.strokeStyle = '#d9d4c8'; c.lineWidth = .4;
    for (const [x, z] of [[-4293.5, -6162.6], [-4284.2, -6160], [-4274.4, -6156.4], [-4296.5, -6153.4], [-4287, -6150.8], [-4277.4, -6148]]) turned(c, x, z, .32, () => { c.beginPath(); c.roundRect(-3.2, -2.5, 6.4, 5, 1.1); c.fill(); c.stroke() });
    c.strokeStyle = '#c9b48c'; for (const r of [3.4, 1.5]) { c.beginPath(); c.arc(-4281.4, -6153.4, r, 0, 2 * PI); c.stroke() }
  });
  wall([[-4306, -6147.4], [-4274, -6139.6], [-4196, -6118.4]], 1.9, 0xefece2)
}

// -------------------------------------------------- between the carriageways
// Planters of brick and white gravel, clipped cypresses, sago palms and black
// lamps with two lanterns along the middle of the avenues.
for (const run of runs) {
  const mid = run.pts[run.pts.length >> 1];
  if (run.kind === 'paved' || !townOfBarrios(mid.x, mid.z) || run.pts.length < 5) continue;
  let t = 0, k = 0;
  for (let i = 1; i < run.pts.length - 1; i++) {
    const p = run.pts[i], q = run.pts[i + 1]; t += hypot(p.x - run.pts[i - 1].x, p.z - run.pts[i - 1].z);
    if (t < 5.4 || p.gap < 1 || crossingNear(p.x, p.z, 3.6) || p.kind === 'kerb' && p.gap < 1.1) continue;
    t = 0; k++;
    const { x, z } = p, a = atan2(q.z - p.z, q.x - p.x);
    if (k % 5 === 1) lantern(x, z, a + PI / 2, 2, 5.4);
    else if (k % 5 === 3 && p.gap > 1.8) add(x, z, detail => { cylinder(x, z, .1, .2, .5, 0x6b5640, 6); for (let i = 0; i < (detail ? 13 : 7); i++) { const b = i * 2.4, r = 1.05, y = .6; tri([x, y, z], [x + r * cos(b - .13), y + .55, z + r * sin(b - .13)], [x + r * cos(b + .13), y + .55, z + r * sin(b + .13)], 0x4a7038, .85 + .3 * (i % 2)); tri([x + r * cos(b - .13), y + .55, z + r * sin(b - .13)], [x + r * cos(b + .13), y + .55, z + r * sin(b + .13)], [x + 1.6 * r * cos(b), y + .2, z + 1.6 * r * sin(b)], 0x3f6330, 1) } });
    else if (luck(x, z) < .7) add(x, z, detail => { const h = 1.5 + 1.1 * luck(z, x), r = .45 + .15 * luck(x, k); cylinder(x, z, 0, .07, .5, 0x6b5640, 5); shrub(x, .2, z, r, h * .7, detail); shrub(x, .2 + h * .45, z, r * .7, h * .6, detail) });
    else if (p.gap > 2.2) add(x, z, detail => oleander(x, z, 1.5, 0, detail))
  }
}

// ----------------------------------------------------- pools, lawns and walls
const basins = numbers(BASINS), POOL_TILE = '#4fb0cf';
for (const [X, Z, l, w, turn, round] of basins) {
  // numbers() has already divided by ten.
  const x = X, z = Z, a = turn / 10, L = l / 2, W = w / 2;
  counts.pools++;
  paint([x - 9, z - 9, x + 9, z + 9], 7, c => turned(c, x, z, a, () => {
    const shape = e => { c.beginPath(); if (round) c.ellipse(0, 0, L + e, W + e, 0, 0, 2 * PI); else c.rect(-L - e, -W - e, 2 * (L + e), 2 * (W + e)) };
    shape(.7); c.fillStyle = '#d9d2c3'; c.fill(); shape(0); c.fillStyle = POOL_TILE; c.fill(); c.strokeStyle = '#eef4f2'; c.lineWidth = .25; c.stroke()
  }))
}
for (const p of numbers(POOLS)) {
  const [x, z] = p;
  if (basins.some(b => hypot(b[0] - x, b[1] - z) < 7)) continue;
  if (p.length > 2) {
    const path = pathOf(p), b = boundsOf(p);
    paint([b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1], 7, c => { c.lineJoin = 'round'; c.strokeStyle = '#d9d2c3'; c.lineWidth = 2; c.stroke(path); c.fillStyle = '#4fb0cf'; c.fill(path); c.strokeStyle = '#eef4f2'; c.lineWidth = .3; c.stroke(path) });
    counts.pools++; continue
  }
  // Only a point on the map: a common size, turned like the house beside it.
  let near = null, best = 24;
  for (const [, q] of buildings) { const d = hypot(q[0] - x, q[1] - z); if (d < best) { best = d; near = q } }
  const a = near ? atan2(near[3] - near[1], near[2] - near[0]) : 0, k = luck(x, z), L = 2.6 + 1.6 * k, W = 1.5 + .8 * luck(z, x);
  if (blockedAt(x, z, .6) || roadGap(x, z) < 2) continue;
  counts.pools++;
  paint([x - 6, z - 6, x + 6, z + 6], 7, c => turned(c, x, z, a, () => {
    const shape = e => { c.beginPath(); if (k < .3) c.ellipse(0, 0, L + e, W + .3 + e, 0, 0, 2 * PI); else c.rect(-L - e, -W - e, 2 * (L + e), 2 * (W + e)) };
    shape(.8); c.fillStyle = '#d9d2c3'; c.fill(); shape(0); c.fillStyle = '#4fb0cf'; c.fill(); c.strokeStyle = '#eef4f2'; c.lineWidth = .25; c.stroke()
  }))
}
for (const p of numbers(LAWNS)) {
  const path = pathOf(p), dry = luck(p[0], p[1]);
  paint(boundsOf(p), 5.6, c => { c.fillStyle = dry < .45 ? '#8f955f' : '#7f9656'; c.fill(path); c.strokeStyle = '#cbc3b3'; c.lineWidth = .28; c.stroke(path) })
}
const pairs = p => { const q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); return q };
for (const p of numbers(WALLS)) wall(pairs(p), 1.5 + .4 * luck(p[0], p[1]), luck(p[1], p[0]) < .75 ? 0xf0ece0 : 0xdcc6a0);
for (const p of numbers(HEDGES)) hedge(pairs(p), .8, 1.1);
// The plots out of town close to the lane with a wall of bare block, rendered
// or white, and an iron gate, wherever a house stands behind. The line of the
// lane and the houses are measured; the plots, about 24 m wide, are not.
const PLOT = ['e8c791', 'e9e4d8', 'dcc08c', 'efe9dd', 'a89c8a'].map(s => parseInt(s, 16)), GATE = [0x39423f, 0x4a5f4c, 0x6d5140];
const homes = buildings.filter(([, p]) => farmland(p[0], p[1])).map(([, p]) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1] } return [x * 2 / p.length, z * 2 / p.length] });
for (const r of lanes) for (const side of [-1, 1]) {
  let at = 0, run = [], gate = false;
  const close = () => { if (run.length > 1) { const k = luck(run[0][0], run[0][1]); wall(run, gate ? 1.75 : 1.5 + .5 * k, gate ? GATE[floor(k * 3)] : PLOT[floor(k * 5)], gate ? { thick: .08, cap: 0x39423f } : {}) } run = [] };
  for (const s of r.parts) {
    const d = hypot(s.X - s.x, s.Z - s.z), u = (s.X - s.x) / d, v = (s.Z - s.z) / d, off = side * (s.w / 2 + 1.7);
    for (let t = 0; t < d; t += 4, at++) {
      const x = s.x + u * t - v * off, z = s.z + v * t + u * off, inside = [x - v * side * 16, z + u * side * 16];
      const free = !blockedAt(x, z, .5) && roadGap(x, z) > 1.2 && wayGap(x, z) > .6 && homes.some(q => hypot(q[0] - inside[0], q[1] - inside[1]) < 21);
      if (!free) { close(); continue }
      run.push([x, z]);
      if (at % 6 === 5 || gate) { close(); gate = at % 6 === 5; run.push([x, z]) }
    }
  }
  close()
}

// --------------------------------------------------------------------- trees
// Each crown measured on the orthophoto and the LiDAR. Same packing as
// arboledascopas.js, with the height in the last digits.
const KINDS = [{ leaf: 0, tint: .82 }, { leaf: 1, tint: 1 }, { leaf: 2, tint: .95 }, { leaf: 7, tint: 1.02 }, { leaf: 12, tint: .92 }];
const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(35 + i)).filter(c => !'\\`$'.includes(c)).slice(0, 88).join('');
const digit = new Map([...A].map((c, i) => [c, i]));
const planted = (x, z) => SQUARES.some(r => insideRing(x, z, r));
const stands = t => elevation(t.x, t.z) > .6 && roadGap(t.x, t.z) > .45 && wayGap(t.x, t.z) > .2 && !blockedAt(t.x, t.z, .3);
function plant(t, y, detail) {
  if (t.ok === undefined && (t.ok = stands(t))) solidCircle(t.x, t.z, min(.45, .12 + .045 * t.r));
  if (!t.ok) return;
  const k = KINDS[t.kind], wells = freshTrees.length;
  crown(t.x, t.z, t.r, t.h, { leaf: k.leaf, tint: k.tint * (.92 + .16 * luck(t.z, t.x)), clear: t.h > 5 ? .32 : .2, wood: t.r > 4, y, detail });
  if (t.far ??= roadGap(t.x, t.z) > 4) freshTrees.length = wells
}
const crowns = [];
for (const row of CROWNS.split('\n')) {
  const [i, j] = row.split(' ', 2).map(Number), code = row.slice(row.indexOf(' ', row.indexOf(' ') + 1) + 1), wood = [];
  for (let c = 0; c < code.length; c += 4) {
    let n = 0;
    for (let q = 0; q < 4; q++) n = n * 88 + digit.get(code[c + q]);
    const at = floor(n / 80) % 57600, t = { x: i * 120 + floor(at / 240) / 2, z: j * 120 + at % 240 / 2, r: 1.2 + floor(n / 10) % 8 * 1.1, kind: n % 5, h: 2.5 + 1.6 * floor(n / 4608000) };
    if (planted(t.x, t.z)) continue;
    counts.trees++; crowns.push(t); wood.push(t)
  }
  if (wood.length) site(i * 120 + 60, j * 120 + 60, detail => { for (const t of wood) plant(t, elevation(t.x, t.z), detail) })
}

// Where houses stand close together the trees are the measured ones only.
const HOUSES = new Map(), cell = (x, z) => floor(x / 45) * 10000 + floor(z / 45);
for (const [, p] of buildings) if (townOfBarrios(p[0], p[1])) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = cell(p[0] + i * 45, p[1] + j * 45); HOUSES.set(k, (HOUSES.get(k) || 0) + 1) }
const others = hub.keepClear;
hub.keepClear = (x, z) => townOfBarrios(x, z) && ((HOUSES.get(cell(x, z)) || 0) > (farmland(x, z) ? 2 : 5) || planted(x, z) || insideRing(x, z, FAIR)) || !!others?.(x, z);

const losbarrios = { counts, crowns };
export { clipped, date, hedge, lantern, orange, pairs, shade, slab, slide, square, wall, losbarrios };
