import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, segments, sin } from '../core/network.js';
import { blockedAt, fanPalm, oleander, palm, shrub } from '../scene/vegetation.js';
import { insideBuilding, insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cylinder, quad } from '../scene/world.js';
import { front } from '../scene/facades.js';
import { crossingNear } from '../scene/streets.js';
import { luck, open, roadGap, site, tree, wayGap } from './campo.js';
import { beam, block, claim, face, lampAt, letters, pipe, settle, tube, yard } from './naves.js';

// Avenida Carlos Cano, the southern entrance of the port and the fences
// between the port, the marina and the roundabout of the yacht club.
//
// Lines come from the PNOA orthophoto: the median with a palm every twelve
// metres, the trees along the eastern side, the white canopy over the control
// lanes, the old harbour crane on the lawn beside them. Heights are estimated.
// The canopy was dark red until the works of 2022; the orthophoto is later.
const KERB = 0xc9c3b4, STEEL = 0x8d9698;

// ------------------------------------------------------------------ fences
// White mesh on posts, on a low wall where asked. It opens at every road.
function fence(p, { h = 2.1, wall = 0, tone = 0xe4e6e1 } = {}) {
  for (let i = 2; i < p.length; i += 2) {
    const x = p[i - 2], z = p[i - 1], u = p[i] - x, v = p[i + 1] - z, d = hypot(u, v), n = max(1, Math.round(d / 2.6)), a = atan2(v, u);
    const at = k => [x + u * k / n, z + v * k / n], runs = [];
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const m = at(k + .5), free = k < n && roadGap(...m) > 1.5 && !insideBuilding(...m, elevation(...m) + .5) && elevation(...m) > .5;
      if (free && from < 0) from = k;
      if (from >= 0 && (!free || k - from === 8)) { runs.push([from, k]); from = free ? k : -1 }
    }
    for (const [s, e] of runs) {
      const A = at(s), B = at(e), sx = -sin(a) * .06, sz = cos(a) * .06;
      localObstacle([A[0] + sx, A[1] + sz, B[0] + sx, B[1] + sz, B[0] - sx, B[1] - sz, A[0] - sx, A[1] - sz], 'wall', h + wall);
      site((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, () => {
        for (let k = s; k < e; k++) {
          const q = at(k), r = at(k + 1), y = elevation(...q), Y = elevation(...r);
          if (wall) for (const g of [1, -1]) quad([q[0] + sx * 2 * g, y - .3, q[1] + sz * 2 * g], [r[0] + sx * 2 * g, Y - .3, r[1] + sz * 2 * g], [r[0] + sx * 2 * g, Y + wall, r[1] + sz * 2 * g], [q[0] + sx * 2 * g, y + wall, q[1] + sz * 2 * g], 0xd8d2c2, g > 0 ? 1 : .84);
          if (wall) quad([q[0] + sx * 2.4, y + wall, q[1] + sz * 2.4], [r[0] + sx * 2.4, Y + wall, r[1] + sz * 2.4], [r[0] - sx * 2.4, Y + wall, r[1] - sz * 2.4], [q[0] - sx * 2.4, y + wall, q[1] - sz * 2.4], 0xbdb6a5, 1.05);
          front([q[0], y + wall + .04, q[1]], [r[0], Y + wall + .04, r[1]], [r[0], Y + wall + h, r[1]], [q[0], y + wall + h, q[1]], 64, 1, 1, 1);
          box(q[0], y - .2, q[1], .08, h + wall + .3, .08, tone, a);
          for (const t of low ? [h] : [.25, h]) quad([q[0], y + wall + t - .05, q[1]], [r[0], Y + wall + t - .05, r[1]], [r[0], Y + wall + t, r[1]], [q[0], y + wall + t, q[1]], tone)
        }
        const y = elevation(...B); box(B[0], y - .2, B[1], .08, h + wall + .3, .08, tone, a)
      })
    }
  }
}

// ------------------------------------------------------------------ avenue
const parts = segments.filter(s => s.name === 'Avenida Carlos Cano' && s.route.oneWay);
const near = (x, z, s) => { const t = max(0, min(s.d, (x - s.x) * s.dx + (z - s.z) * s.dz)); return [s.x + s.dx * t, s.z + s.dz * t] };
// Middle of the gap between a carriageway and the one that runs against it.
function middle(x, z, s) {
  let best = null, d = 14;
  for (const o of parts) {
    if (o.dx * s.dx + o.dz * s.dz > -.6) continue;
    const q = near(x, z, o), e = hypot(q[0] - x, q[1] - z); if (e < d) { d = e; best = q }
  }
  return best && d > 7.7 && d < 10.6 ? { x: (x + best[0]) / 2, z: (z + best[1]) / 2, w: min(2.3, d - 7), out: [(x - best[0]) / d, (z - best[1]) / d] } : null
}
const east = [], band = [];
{
  // Follow the eastern carriageways and take a step every metre and a half.
  const order = new Map();
  for (const s of parts) { if (!order.has(s.route)) order.set(s.route, []); order.get(s.route).push(s) }
  for (const list of order.values()) {
    const steps = [];
    let left = 0;
    for (const s of list) { for (let t = left; t < s.d; t += 1.5) { const x = s.x + s.dx * t, z = s.z + s.dz * t; steps.push([x, z, middle(x, z, s), s]) } left = 1.5 - (s.d - left) % 1.5 }
    const m = steps.find(q => q[2]); if (!m || m[2].out[0] < 0) continue;
    east.push(steps)
  }
}
const bed = m => m && !crossingNear(m.x, m.z, 5.5) && roadGap(m.x, m.z) > .75;
for (const steps of east) {
  let run = 0;
  for (let i = 0; i + 1 < steps.length; i++) {
    const m = steps[i][2], n = steps[i + 1][2];
    if (!bed(m) || !bed(n)) { run = 0; continue }
    const a = atan2(n.z - m.z, n.x - m.x), l = hypot(n.x - m.x, n.z - m.z) + .06, x = (m.x + n.x) / 2, z = (m.z + n.z) / 2, k = run++ % 12, w = min(m.w, n.w);
    // Eighteen metres to a bed: a paved strip with the lamp, planting, a palm
    // in the middle and planting again.
    solidBox(x, z, l, w, a, 'kerb');
    const paved = k === 0, palmAt = k === 6, tall = floor(run / 12) % 2 === 0;
    add(x, z, detail => {
      box(x, 0, z, l, .19, w, KERB, a);
      if (!paved) box(x, .1, z, l, .13, w - .34, 0x6b5a43, a);
      if (!paved && !palmAt) {
        const q = luck(x, z), h = tall ? .62 + q * .16 : .4 + q * .1;
        box(x, .16, z, l, h, w - .72, [0x3f5e2c, 0x486a33, 0x39552a][floor(q * 2.99)], a);
        if (detail && !low && tall && q > .45) shrub(x, .3, z, .55, .6, false)
      }
    });
    if (palmAt) { solidCircle(x, z, .3); add(x, z, () => palm(x, z, 6 + luck(x, z) * 1.8)) }
    if (paved && floor(run / 12) % 2 === 1) {
      solidCircle(x, z, .14);
      add(x, z, detail => {
        cylinder(x, z, .1, .09, 9, 0x8b9294, detail ? 8 : 5);
        for (const s of [-1, 1]) { const X = x - sin(a) * s, Z = z + cos(a) * s; box(x - sin(a) * s * .8, 9, z + cos(a) * s * .8, .08, .09, 1.6, 0x8b9294, a); box(X - sin(a) * s * .6, 8.9, Z + cos(a) * s * .6, .28, .14, .72, 0xd7d8cb, a) }
      })
    }
  }
  // The eastern side: street trees by the kerb and a belt of taller ones
  // behind, thick as far as the park and thinner past the second roundabout.
  for (let i = 3; i < steps.length; i++) {
    const [x, z, m, s] = steps[i]; if (!m) continue;
    const [u, v] = m.out, at = o => [x + u * o, z + v * o];
    band.push([x + u * 9, z + v * 9]);
    if (i % 6 === 0) { const q = at(5.4), r = luck(...q); if (r > .12 && open(q[0], q[1], 1, .6) && wayGap(...q) > .4 && !crossingNear(q[0], q[1], 7)) tree(q[0], q[1], 'orange', r) }
    const thick = z < 1790, rows = z < 1570 ? [11, 16, 21] : thick ? [9.5, 14] : [10];
    rows.forEach((o, j) => {
      if ((i + j * 3) % (thick ? 5 : 8)) return;
      const r = luck(x + o, z - o), q = at(o + r * 2.6 - 1.3);
      if (r > .16 && open(q[0], q[1], 1.6, 1) && wayGap(...q) > .6) tree(q[0], q[1], r > .62 ? 'pine' : 'wood', r)
    })
  }
}
// The park between the avenue and the gardens to the east.
const PARK = [-108, 1592, -30, 1588, 24, 1604, 26, 1690, 4, 1672, -22, 1652, -56, 1664];
for (let i = 0; i < 150; i++) {
  const x = -108 + 134 * luck(i, 31), z = 1588 + 102 * luck(57, i), r = luck(x, z);
  if (!insideRing(x, z, PARK) || hypot(x + 12, z - 1630) < 13 || !open(x, z, 1.8, 2) || wayGap(x, z) < .8 || blockedAt(x, z, 2.4)) continue;
  if (band.some(q => hypot(q[0] - x, q[1] - z) < 7)) continue;
  tree(x, z, r > .4 ? 'pine' : 'wood', r)
}

// ---------------------------------------------------------- port entrance
// Local frame of the canopy: s across the lanes, t along them, into the port.
const C = [-127.4, 910.7], A = .486, P = (s, t) => [C[0] + s * cos(A) + t * sin(A), C[1] + s * sin(A) - t * cos(A)];
const G = elevation(...C);
{
  const B = (s, t, y, l, h, w, c, g = 0) => { const p = P(s, t); block(p[0], G + y, p[1], l, h, w, c, A, g) };
  yard([...P(-22, -40), ...P(16, -34), ...P(19, 16), ...P(16, 45), ...P(-20, 45), ...P(-23, 5)], '#a7a297', 1.2);

  // Roof: five shallow bays across the lanes behind a deep white fascia.
  const E = [[-20.6, -7.3], [-19.7, 14.5], [-16, 17.6], [16.7, 15.2], [20.2, 2], [20.7, -16.3]].map(q => P(...q));
  const Y = G + 6.3, T = Y + 1.25, ring = y => E.map(p => [p[0], y, p[1]]);
  face(ring(T - .1), 0xe9e9e4); face(ring(Y + .1).reverse(), 0xb9bcb8);
  E.forEach((p, i) => { const q = E[(i + 1) % E.length]; face([[p[0], Y, p[1]], [q[0], Y, q[1]], [q[0], T, q[1]], [p[0], T, p[1]]], 0xf1f1ec); beam([p[0], Y + .12, p[1]], [q[0], Y + .12, q[1]], .26, 0x2b5d86) });
  for (let k = 0; k < 5; k++) { const t = -9 + k * 5.6, a = P(-18.6, t), b = P(17.4, t - (k ? 0 : 1)); beam([a[0], T + .02, a[1]], [b[0], T + .02, b[1]], .34, 0xc6c9c5) }
  for (let k = 0; k < 6; k++) { const t = -8 + k * 4.6, a = P(-18.4, t), b = P(18, t - 1); beam([a[0], Y - .25, a[1]], [b[0], Y - .25, b[1]], .3, STEEL) }
  for (const [s, t] of [[-6.7, -9.5], [-6.7, 13.6], [3.7, -9.8], [3.9, 13.8], [16.3, -11.5], [16.3, 11.8], [-18.2, -5.5], [-17.6, 13.4]]) {
    const p = P(s, t); if (roadGap(...p) < .35) continue;
    B(s, t, -.5, .45, 6.9, .45, 0xdfe1dd); B(s, t, 0, .7, 1.1, .7, 0xe0b52c); solidBox(p[0], p[1], .7, .7, A, 'post')
  }

  // The offices and booths that the cadastre maps under it.
  const own = [[-139, 890], [-137, 913], [-129, 919]].map(([x, z]) => buildings.find(b => hypot(b[1][0] - x, b[1][1] - z) < 2.5)?.[1]);
  own.forEach((p, i) => {
    if (!p) return;
    claim(p, 3.1);
    const L = p.length / 2;
    for (let k = 0; k < L; k++) {
      const a = [p[k * 2], p[k * 2 + 1]], b = [p[(k * 2 + 2) % p.length], p[(k * 2 + 3) % p.length]], d = hypot(b[0] - a[0], b[1] - a[1]);
      const band = (y, h, c, g = 0, e = 0) => { const nx = (b[1] - a[1]) / d * e, nz = -(b[0] - a[0]) / d * e; for (const s of e ? [1, -1] : [1]) face([[a[0] + nx * s, G + y, a[1] + nz * s], [b[0] + nx * s, G + y, b[1] + nz * s], [b[0] + nx * s, G + y + h, b[1] + nz * s], [a[0] + nx * s, G + y + h, a[1] + nz * s]], c, g) };
      band(-.4, 3.5, 0xecebe5); if (d < .8) continue;
      band(0, .5, 0x2b5d86, 0, .03); band(1.1, 1.25, 0x2b3a42, 0, .04);
      for (let t = 0; t <= d; t += d / max(1, Math.round(d / 1.9))) { const x = a[0] + (b[0] - a[0]) * t / d, z = a[1] + (b[1] - a[1]) * t / d; block(x, G + 1.05, z, .12, 1.35, .12, 0xecebe5, A) }
    }
    const r = []; for (let k = 0; k < p.length; k += 2) r.push([p[k], G + 3.1, p[k + 1]]);
    if (i) { const s = i === 1 ? -6.7 : 3.6; B(s, 2.7, 3.05, 3, .22, 23, 0xdadcd7) } else B(-20.4, 2.5, 3.05, 3.6, .22, 22, 0xdadcd7)
  });

  // Each lane: a kerbed end with bollards, an arm standing open, its lights.
  for (const [s, side] of [[-7.75, -1], [-5.6, 1], [5.4, 1]]) {
    const p = P(s, -10.6);
    B(s, -10.6, 0, .4, 1.15, .5, 0xe0b52c); const q = P(s + side * .8, -10.6), y = G + 1.05;
    for (let k = 0; k < 6; k++) { const f = k / 6 * 4.4, g = f + .73; beam([p[0] + (q[0] - p[0]) * f / 4.4, y + f, p[1] + (q[1] - p[1]) * f / 4.4], [p[0] + (q[0] - p[0]) * g / 4.4, y + g, p[1] + (q[1] - p[1]) * g / 4.4], .12, k % 2 ? 0xf2f1ea : 0xc8322b) }
  }
  for (const s of [-6.7, 3.6]) for (const t of [-13, 15.6]) for (const e of [-.5, .5]) { const p = P(s + e, t); if (roadGap(...p) > .15) { tube(p[0], G - .2, p[1], .12, .12, 1.1, 0x2b6fae, 8); tube(p[0], G + .45, p[1], .125, .125, .22, 0xf2f1ea, 8); solidCircle(p[0], p[1], .12) } }
  for (const [s, ok] of [[-11.5, 0], [-1.9, 1], [9.2, 1]]) for (const [t, n] of [[-12.6, 1], [15.9, 0]]) { const go = ok === n; B(s, t, 4.95, .9, .9, .2, 0x1d2224); B(s, t + (n ? -.14 : .14), 5.15, .5, .5, .06, go ? 0x39d46a : 0xe2382c, 1) }
  for (const s of [-13, -3.4, 7, 14]) for (const t of [-6, 3, 11]) { const p = P(s, t); lampAt(p[0], Y - .55, p[1]) }
  { const n = [-sin(A), cos(A)], p = P(-3, -12.05), q = P(12.5, -14.75); // on the slanting southern edge
    const a = E[5], b = E[0], l = hypot(b[0] - a[0], b[1] - a[1]); let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if (nx * n[0] + nz * n[1] < 0) { nx = -nx; nz = -nz }
    const on = f => [a[0] + (b[0] - a[0]) * f + nx * .12, a[1] + (b[1] - a[1]) * f + nz * .12], c = on(.5), e = on(.9);
    letters('PUERTO DE ALGECIRAS', c[0], Y + .22, c[1], nx, nz, 15, .95, '#1d4a70'); letters('ACCESO SUR', e[0], Y + .3, e[1], nx, nz, 5.2, .7, '#1d4a70') }
}
// Palms and beds between the control and the railway.
for (const [x, z] of [[-157.5, 907.2], [-160, 910.2], [-162.4, 912], [-165.4, 915.7], [-173.4, 918.8], [-177, 921.8], [-180.1, 923.7], [-164.2, 924.9], [-178.9, 935.9], [-172, 940]])
  if (roadGap(x, z) > 1) { solidCircle(x, z, .3); add(x, z, () => palm(x, z, 6.6 + luck(x, z) * 2.4)) }
for (let i = 0; i < 16; i++) { const x = -158 - luck(i, 3) * 9, z = 913 + i * .95; if (open(x, z, .8, 1.2)) add(x, z, detail => oleander(x, z, 1.3 + luck(x, z) * .5, 0, detail)) }

yard([-250, 958, -234, 964, -214, 968.5, -186, 969, -209, 1022, -222, 1018, -230, 1008, -238, 980], '#67794a', 1.3);
// The old harbour crane, kept on the lawn inside a stone kerb with palms.
{
  const x = -229.5, z = 973.8, g = elevation(x, z), a = -.55, u = cos(a), v = sin(a), c = 0x8f9a98, R = (s, t, y) => [x + u * s - v * t, g + y, z + v * s + u * t];
  tube(-223, elevation(-223, 981) - .4, 981, 10.4, 10.4, .95, 0xb7a98d, 28, 0x5d6b3a); solidCircle(-223, 981, 10.4, 'kerb');
  for (const s of [-2.6, 2.6]) for (const t of [-2.6, 2.6]) { pipe(R(s, t, 0), R(s * .62, t * .62, 8.4), .24, c); const p = R(s, t, 0); block(p[0], g, p[2], 1.2, .9, .8, 0x6d7776, a); solidCircle(p[0], p[2], .5) }
  for (const y of [3, 5.8]) { const k = 2.6 * (1 - .38 * y / 8.4); for (const e of [-1, 1]) { pipe(R(-k, e * k, y), R(k, e * k, y), .1, c); pipe(R(e * k, -k, y), R(e * k, k, y), .1, c) } }
  for (const e of [-1, 1]) { pipe(R(-2.4, e * 2.4, .8), R(1.9, e * 1.9, 5.8), .08, c); pipe(R(e * 2.4, 2.4, .8), R(e * 1.9, -1.9, 5.8), .08, c) }
  tube(x, g + 8.4, z, 2.3, 2.3, .6, 0x6d7776, 16);
  const cab = R(-.6, 0, 0); block(cab[0], g + 9, cab[2], 5, 3.1, 3.2, 0xa9b2ae, a); block(cab[0], g + 12.1, cab[2], 5.4, .25, 3.6, 0x6d7776, a);
  const eye = R(1.9, 0, 0); block(eye[0], g + 10.3, eye[2], .2, 1.3, 2.4, 0x27343a, a);
  const tip = 21, top = 23.5, jib = f => [1.6 + (tip - 1.6) * f, .85 - .6 * f, 9.6 + (top - 9.6) * f];
  for (const e of [-1, 1]) for (const h of [0, 1]) { const p = jib(0), q = jib(1); pipe(R(p[0], e * p[1], p[2] + h * 1.3), R(q[0], e * q[1], q[2] + h * .3), .09, c) }
  for (let k = 0; k < 9; k++) for (const e of [-1, 1]) { const p = jib(k / 9), q = jib((k + 1) / 9), H = f => 1.3 - f; pipe(R(p[0], e * p[1], p[2] + (k % 2 ? H(k / 9) : 0)), R(q[0], e * q[1], q[2] + (k % 2 ? 0 : H((k + 1) / 9))), .05, c) }
  pipe(R(-2.6, 0, 12.2), R(-2, 0, 17), .12, c); pipe(R(1.6, 0, 12.2), R(-2, 0, 17), .12, c); pipe(R(-2, 0, 17), R(tip, 0, top + .3), .045, 0x4a5254);
  pipe(R(tip, 0, top), R(tip, 0, 9), .04, 0x4a5254); { const p = R(tip, 0, 8.2); block(p[0], p[1], p[2], .5, .9, .4, 0xd1a52a, a) }
  for (const [s, t, h] of [[5, 1.5, 7.4], [7.2, 6, 6.4], [2.5, 6.6, 8], [-2.4, 12.6, 6.8], [4.5, 12.2, 7.6], [9.6, 10.4, 6]]) { const X = -229.5 + s, Z = 973.8 + t; if (roadGap(X, Z) < 1.5) continue; solidCircle(X, Z, .3); add(X, Z, () => fanPalm(X, Z, h, s, .9)) }
  for (let i = 0; i < 26; i++) { const r = 9 * Math.sqrt(luck(i, 5)), b = i * 2.4, X = -223 + r * cos(b), Z = 981 + r * sin(b); if (hypot(X - x, Z - z) > 5) add(X, Z, detail => shrub(X, .4, Z, .8 + luck(X, Z) * .5, 1, detail)) }
}
settle();

// ------------------------------------------------- fences: port and marina
// North of the railway, from the depot to the control.
fence([-330, 941.5, -250, 940.5, -217, 934, -186, 919.5, -160, 903.5, -151, 896.5]);
// South of it, along the bed of palms.
fence([-153, 918, -170, 922, -186, 930.5, -204, 940, -236, 946.5]);
// From the eastern end of the canopy round the trailers and behind the quay.
fence([-116.4, 935.2, -120.8, 945.2, -82, 945.2, -20, 945.2, 55, 945.2], { wall: .5 });
// Between the approach to the port and the street of the marina.
fence([-157, 976, -166, 995, -187, 1037, -212, 1083], { h: 1.5 });
// The yard of the workshop towards the roundabout: a gate twelve metres wide.
fence([-183, 1290, -181, 1301.5, -172, 1304.8, -165.6, 1300.4], { wall: .5, h: 1.7 });
fence([-155.6, 1292, -149.6, 1286.8], { wall: .5, h: 1.7 });
for (const [x, z] of [[-165.2, 1300], [-156, 1292.3]]) { solidBox(x, z, .7, .7, -.7, 'wall'); add(x, z, () => { box(x, 0, z, .7, 2.6, .7, 0xe7e2d3, -.7); box(x, 2.6, z, .9, .16, .9, 0x2b5d86, -.7) }) }
// The plot south of the roundabout and of the promenade, with its own way in.
fence([-176.5, 1346.5, -168.5, 1340, -164.5, 1331, -163.5, 1320, -160, 1311.5, -145, 1300.6, -132, 1304, -126.5, 1323], { wall: .5, h: 1.6 });
fence([-126.5, 1323, -36.5, 1360.3], {}); // the gate of varadero.js
fence([-27.5, 1364, 58, 1399.5, 112, 1399.5, 116.5, 1464, 101, 1473.5, 84, 1468], {});
fence([84, 1468, 69, 1463.5, 42, 1461.5, -49, 1465.5, -69, 1463.5, -94, 1458.5, -124, 1446, -140, 1436, -163, 1418.5, -206, 1380.5, -221, 1364, -203, 1349, -188, 1347.8], {});
// Wooden rail round the lawn west of the roundabout.
fence([-233, 1281, -211.5, 1303, -209.5, 1316, -217, 1332, -227, 1339, -234, 1338, -242, 1318, -247, 1308.5], { h: .95, tone: 0x8a6a45 });

const under = hub.keepClear;
hub.keepClear = (x, z) => x > -186 && x < -100 && z > 880 && z < 950 || x > -240 && x < -205 && z > 962 && z < 994 ||
  z > 1330 && z < 2260 && x > -300 && x < 120 && band.some(q => hypot(q[0] - x, q[1] - z) < 13) || !!under?.(x, z);

export { fence };
