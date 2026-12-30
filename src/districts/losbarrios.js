import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cylinder, disc, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt, freshTrees, oleander, palm, shrub } from '../scene/vegetation.js';
import { crown } from '../scene/shadetrees.js';
import { crossingNear, parked, parkingColors } from '../scene/streets.js';
import { bench, luck, open, paint, pathOf, roadGap, site, tables, townOfBarrios, wayGap } from './campo.js';
import { runs } from '../roads/medians.js';
import { CROWNS } from './arbolesbarrios.js';
import { HEDGES, LAWNS, POOLS, WALLS } from './losbarriosdatos.js';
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
const IRON = 0x1f2524;
// The black lamps of the town: one lantern, or two on scrolled arms.
function lantern(x, z, a, arms = 1, h = 4.4, globe = false) {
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
  solidCircle(x, z, .25);
  add(x, z, detail => {
    cylinder(x, z, -.2, .16, foot + .5, 0x7a6a55, 6);
    const n = detail ? 11 : 7;
    for (const [q, y, H] of [[r, foot, h - foot - .4], [r * .82, foot, h - foot]]) cylinder(x, z, y, q, H, 0x3f6130, n);
    if (detail) for (let i = 0; i < 9; i++) { const a = i * .7, k = r * .86; shrub(x + k * cos(a), foot + (h - foot) * (.05 + .3 * (i % 3) / 2), z + k * sin(a), r * .34, (h - foot) * .55, !low) }
  })
}
const orange = (x, z, r = 1.5, h = 3.6) => { if (blockedAt(x, z, .3)) return; solidCircle(x, z, .16); add(x, z, detail => crown(x, z, r, h, { leaf: 1, tint: .92 + .2 * luck(x, z), clear: .4, detail })) };
const shade = (x, z, r, h, leaf = 0) => { solidCircle(x, z, .2 + r * .06); add(x, z, detail => crown(x, z, r, h, { leaf, tint: .9 + .15 * luck(x, z), clear: .3, detail })) };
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
  tables(-4754.4, -6161.4, a, 0xf3f0e6); tables(-4754.6, -6148.6, a, 0xf3f0e6)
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
  tables(-4762, -5853.6, .3, 0xf4f2ea); tables(-4761.6, -5848.4, .3, 0xf4f2ea);
  // Gardens on the other corner of the avenue: four beds behind low hedges.
  for (const [u, v, r, k] of [[-4705.4, -5897, 4.4, 5], [-4695, -5894.4, 4.2, 5], [-4709.2, -5886.6, 4.2, 8], [-4697.4, -5883.4, 4.4, 5]]) {
    const ring = Array.from({ length: k }, (_, i) => { const a = (i + .5) * 2 * PI / k + .3; return [u + r * cos(a), v + r * sin(a)] });
    if (ring.some(p => roadGap(...p) < .6)) continue;
    slab(ring.flat(), '#a08f62', 6.8, '#d0c8b8'); hedge([...ring, ring[0]], .6, .7)
  }
  shade(-4705, -5897.6, 2.6, 6); date(-4697.4, -5883.6, 7.6); date(-4695.6, -5886, 6.4); shade(-4706, -5885, 1.8, 4)
}
// Hercules between two lions, in bronze, over a stepped fountain.
{
  const [x, z] = [-4728.6, -5874.6];
  solidCircle(x, z, 6, 'wall');
  (hub.fountainSounds ||= []).push({ x, z });
  add(x, z, detail => {
    const n = detail ? 28 : 14, PALE = 0xe6dfcf, BRONZE = 0x7a5232;
    cylinder(x, z, -.4, 6.2, .75, PALE, n); cylinder(x, z, .3, 5.9, .12, 0xcfc7b5, n); disc(x, .44, z, 5.5, 5.5, 0x6fa7ae, n);
    cylinder(x, z, .3, 4.1, .8, PALE, 8); disc(x, 1.12, z, 3.6, 3.6, 0x6fa7ae, 8); cylinder(x, z, 1, 2.6, .7, 0xd9d0bd, 8);
    // Two lions rearing at his sides; he holds them apart.
    for (const s of [-1, 1]) localFrame(x + s * 1.35, z, s > 0 ? 0 : PI, () => {
      blob(.35, 2.25, 0, .8, .75, .5, BRONZE, 6); blob(-.35, 2.65, 0, .62, .72, .6, 0x8a6038, 6); blob(-.62, 3.1, 0, .42, .42, .4, BRONZE, 6);
      for (const q of [-.22, .22]) { box(.6, 1.7, q, .2, .75, .18, BRONZE); box(-.45, 1.7, q, .18, .95, .16, BRONZE) }
      if (detail) box(1.1, 2.1, 0, .6, .08, .08, BRONZE)
    });
    for (const s of [-.2, .2]) box(x + s, 1.7, z, .26, 1.25, .3, 0x6c4a2e);
    box(x, 2.9, z, .7, .35, .42, 0x6c4a2e); box(x, 3.2, z, .82, .75, .45, BRONZE); cylinder(x, z, 3.95, .1, .15, BRONZE, 6); blob(x, 4.25, z, .22, .27, .24, 0x6c4a2e, 7);
    for (const s of [-1, 1]) box(x + s * .75, 3.55, z, .8, .2, .22, BRONZE)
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
const SHAPES = [[1, 1, 1, 1], [1, .8, 1, .8], [.7, 1, .7, 1]];
for (const p of numbers(POOLS)) {
  const [x, z] = p;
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
hub.keepClear = (x, z) => townOfBarrios(x, z) && ((HOUSES.get(cell(x, z)) || 0) > 5 || planted(x, z)) || !!others?.(x, z);

const losbarrios = { counts, crowns };
export { clipped, date, hedge, lantern, orange, pairs, shade, slab, slide, square, wall, losbarrios };
