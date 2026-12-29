import { PI, atan2, buildings, cos, hypot, max, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { hub } from '../core/hub.js';
import { add, box, cylinder, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { bench, lamp, luck, open, paint, pathOf } from './campo.js';
import { claim, settle } from './naves.js';

// Parque de las Acacias, the old garden of the Smith family, with Villa Smith in
// it, and the pool and tennis courts of the Hotel Reina Cristina next door. The
// land was bought about 1890 by the shipping agent William James Smith and has
// been a public park since 1975 (https://en.wikipedia.org/wiki/Parque_de_las_Acacias_de_Algeciras).
// Outline: OpenStreetMap. Earth tracks, clearings, the plan and roofs of the villa,
// the pool and the courts were placed over the PNOA orthophoto; the trees come from
// arboledas.js. The fronts of the villa, its heights, the lamps and the benches
// are approximate.
const RING = [-516.1, 591.6, -486.6, 599.4, -487.9, 621.6, -433.2, 636.8, -300, 682.3, -284, 640, -283, 598.9, -282, 579.7, -290.9, 586.7, -298.2, 573.1, -311.8, 558.3,
  -323.6, 530.8, -380.7, 547, -406.5, 552.5, -424.4, 561.6, -444.3, 564.9, -469.5, 572.5, -488.2, 580];
const TRACKS = [[-512, 595, -498, 593, -483, 591, -470, 589, -460, 580], [-470, 589, -450, 588, -440, 594, -424, 597, -404, 596, -391, 604, -378, 607, -362, 602, -350, 596, -333, 598, -327, 588, -321, 578, -313, 570, -311, 560],
  [-338, 612, -345, 622, -350, 634, -346, 645, -330, 646, -319, 640, -314, 626, -315, 611, -327, 600], [-391, 604, -388, 618, -376, 632, -362, 640, -350, 637], [-388, 618, -404, 628, -420, 628],
  [-314, 626, -304, 640, -298, 656], [-424, 597, -430, 612, -446, 622]];
const CLEAR = [[-372, 637, 13, 7], [-450, 589, 9, 5], [-390, 588, 8, 5], [-335, 603, 8, 6], [-302, 645, 10, 8], [-362, 583, 7, 5]];

paint([-520, 526, -278, 690], 7, c => {
  const q = pathOf(RING); c.save(); c.fillStyle = '#a08b66'; c.fill(q); c.clip(q);
  for (let i = 0; i < 420; i++) { const x = -516 + 236 * luck(i, 3), z = 530 + 155 * luck(7, i), r = 2 + 5 * luck(i, i); c.fillStyle = ['#8d7b6133', '#6f62492e', '#b89f7430', '#7d86552c'][i % 4]; c.beginPath(); c.ellipse(x, z, r, r * .6, luck(z, i) * 3, 0, 2 * PI); c.fill() }
  c.lineCap = c.lineJoin = 'round';
  for (const [w, k] of [[5, '#b59c7288'], [3.4, '#c0a67c']]) { c.strokeStyle = k; c.lineWidth = w; for (const t of TRACKS) c.stroke(pathOf(t, false)) }
  c.fillStyle = '#bfa57b'; for (const [x, z, r, s] of CLEAR) { c.beginPath(); c.ellipse(x, z, r, s, .3, 0, 2 * PI); c.fill() }
  c.restore()
});
for (const [t, side] of [[TRACKS[1], 1], [TRACKS[3], -1]]) for (let i = 0; i + 3 < t.length; i += 2) {
  const dx = t[i + 2] - t[i], dz = t[i + 3] - t[i + 1], d = hypot(dx, dz), u = dx / d, v = dz / d, at = r => [(t[i] + t[i + 2]) / 2 - v * r * side, (t[i + 1] + t[i + 3]) / 2 + u * r * side];
  const [x, z] = at(2.9); if (!open(x, z, .8, 1)) continue;
  if (i % 4) lamp(x, z); else bench(x, z, atan2(v, u) + (side > 0 ? PI : 0))
}

// ---------------------------------------------------------------- Villa Smith
{
  const plan = buildings.find(([, p]) => p[0] === -323 && p[1] === 611)?.[1];
  if (plan) claim(plan, 9.6);
  const X = -331.2, Z = 628.8, A = .262, W = 19.4, D = 20, F = 1.1, H = 9.2; // plinth and eaves
  const CREAM = 0xefe2c4, WHITE = 0xf8f4ea, SLATE = 0x6d7478, OCHRE = 0xa98a62, GREEN = 0x3f6a55, GLASS = 0x43565f, STONE = 0xc9bca2;
  add(X, Z, detail => localFrame(X, Z, A, () => {
    const w = W / 2, d = D / 2;
    box(0, -1.5, 0, W + .5, F + 1.5, D + .5, STONE); box(0, F, 0, W, H - F, D, CREAM);
    box(0, 4.95, 0, W + .3, .28, D + .3, WHITE); box(0, H - .35, 0, W + .9, .4, D + .9, WHITE);
    // A skirt of slate round a flat terrace, with the glass lantern of the stairs.
    const o = [[-w - .7, -d - .7], [w + .7, -d - .7], [w + .7, d + .7], [-w - .7, d + .7]], k = .72, y = H + .05, Y = H + 1.9;
    for (let i = 0; i < 4; i++) { const a = o[i], b = o[(i + 1) % 4]; quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0] * k, Y, b[1] * k], [a[0] * k, Y, a[1] * k], SLATE, [.8, .92, 1.05, .9][i]) }
    quad(...o.map(a => [a[0] * k, Y, a[1] * k]), OCHRE);
    box(0, Y, 0, 6.2, .8, 6.2, WHITE);
    for (let i = 0; i < 4; i++) { const g = q => [3 * cos(PI / 4 + q * PI / 2) * 1.3, Y + .8, 3 * sin(PI / 4 + q * PI / 2) * 1.3], a = g(i), b = g(i + 1), top = [0, Y + 3, 0]; tri(a, b, top, 0xa9c3cf, .85 + .1 * i); if (detail) for (const f of [0, .33, .66]) { const m = a.map((e, j) => e + (b[j] - e) * f); quad([m[0] - .05, m[1] + .03, m[2]], [m[0] + .05, m[1] + .03, m[2]], [.05, Y + 3.05, 0], [-.05, Y + 3.05, 0], WHITE) } }
    for (const [x, z] of [[-6.4, -7.2], [6.6, 1], [6.6, -5]]) { box(x, H + .4, z, .9, 3.1, .9, CREAM); box(x, H + 3.5, z, 1.1, .2, 1.1, WHITE) }
    // Two storeys of tall windows with green shutters on the four fronts.
    for (let f = 0; f < 4; f++) {
      const L = f % 2 ? D : W, e = f % 2 ? w : d, c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f], n = 5;
      const at = (t, r) => [t * c - (e + r) * s, t * s + (e + r) * c], put = (t, r, y, l, h, q, k) => { const [x, z] = at(t, r); box(x, y, z, l, h, q, k, f * PI / 2) };
      for (const t of [-L / 2 + .25, L / 2 - .25]) put(t, .06, F, .7, H - F - .3, .2, WHITE);
      for (let i = 0; i < n; i++) for (const [y, h] of [[F + .75, 2.5], [5.75, 2.35]]) {
        const t = (i - 2) * L / n, door = i === 2 && y < 3 && f !== 2;
        put(t, .05, door ? F : y, 1.2, door ? 3.1 : h, .12, luck(i + f, y) < .35 ? 0x8f8b74 : GLASS);
        if (!detail) continue;
        put(t, .1, (door ? F + 3.1 : y + h), 1.7, .22, .24, WHITE); if (!door) put(t, .12, y - .16, 1.6, .16, .3, WHITE);
        for (const q of [-1, 1]) put(t + q * .92, .12, door ? F : y, .58, door ? 3.1 : h, .1, GREEN);
        put(t, .13, door ? F : y, .07, door ? 3.1 : h, .06, WHITE)
      }
    }
    // The porch to the garden, on slim columns, with a balcony over it.
    box(0, -1.5, d + 1.7, 9.4, F + 1.5, 3.4, STONE); box(0, 4.55, d + 1.7, 9.8, .3, 3.7, WHITE);
    for (const x of [-4.4, -2.2, 2.2, 4.4]) cylinder(x, d + 3.1, F, .17, 3.5, WHITE, 8);
    for (const z of [d + 3.4]) { box(0, 5.65, z, 9.6, .1, .16, WHITE); for (let x = -4.7; x <= 4.71; x += detail ? .47 : 2.35) box(x, 4.85, z, .1, .8, .1, WHITE) }
    for (const x of [-4.7, 4.7]) box(x, 5.65, d + 1.7, .16, .1, 3.4, WHITE);
    // Flights of white steps at the porch and at the corner.
    for (let i = 0; i < 6; i++) { box(0, -1.2, d + 3.6 + i * .34, 3.6, 1.2 + F - i * .19, .34, WHITE); box(-w - .4 - i * .34, -1.2, d - 2.4, .34, 1.2 + F - i * .19, 3, WHITE) }
    // The later single-storey wing on the north.
    box(2.6, -1.5, -d - 4.7, 13.4, 5.6, 9.4, CREAM); box(2.6, 4.1, -d - 4.7, 13.9, .35, 9.9, WHITE); box(2.6, 4.45, -d - 4.7, 7.2, .25, 2.8, 0x9b9691);
    if (detail && !low) for (const x of [-2, .5, 5, 7.5]) { box(x, 1.2, -d - 9.42, 1.1, 1.7, .12, GLASS); box(x, 1.05, -d - 9.45, 1.5, .14, .2, WHITE) }
  }));
  const at = (u, v) => [X + u * cos(A) - v * sin(A), Z + u * sin(A) + v * cos(A)];
  for (const [u, v, w, d] of [[0, 0, W, D], [0, D / 2 + 1.7, 9.4, 3.4], [2.6, -D / 2 - 4.7, 13.4, 9.4]]) solidBox(...at(u, v), w, d, A, 'building')
}

// --------------------------------------------- pool and courts of the hotel
const POOL = Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 2 * PI, r = 1 + .16 * cos(2 * t) - .24 * max(0, -sin(t)) ** 3; return [-334 + 10.6 * r * cos(t), 702 + 7 * r * sin(t)] }).flat();
const scaled = (p, x, z, k) => p.map((v, i) => i % 2 ? z + (v - z) * k : x + (v - x) * k);
const COURTS = [[-541, 813], [-522.5, 817.5]], TURN = .24;
paint([-354, 684, -314, 722], 7, c => { c.fillStyle = '#d9d2c4'; c.fill(pathOf(scaled(POOL, -334, 702, 1.5))); c.strokeStyle = '#f2efe6'; c.lineWidth = 1; c.stroke(pathOf(scaled(POOL, -334, 702, 1.06))) });
paint([-560, 790, -505, 840], 7, c => {
  for (const [x, z] of COURTS) {
    c.save(); c.translate(x, z); c.rotate(TURN); c.fillStyle = '#9a5b4c'; c.fillRect(-8.6, -17.5, 17.2, 35); c.fillStyle = '#6d8a6a'; c.fillRect(-5.48, -11.9, 10.96, 23.8);
    c.strokeStyle = '#eeeee4'; c.lineWidth = .12; c.strokeRect(-5.48, -11.9, 10.96, 23.8); c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 4.1, -11.9); c.lineTo(s * 4.1, 11.9); c.moveTo(-4.1, s * 6.4); c.lineTo(4.1, s * 6.4) } c.moveTo(0, -6.4); c.lineTo(0, 6.4); c.stroke(); c.restore()
  }
});
localObstacle(POOL, 'wall', .4);
{
  const rim = scaled(POOL, -334, 702, 1.07), n = POOL.length / 2;
  let top = -99; for (let i = 0; i < rim.length; i += 2) top = max(top, elevation(rim[i], rim[i + 1]));
  add(-334, 702, detail => {
    const g = elevation(-334, 702), y = top - g + .16;
    polygon(POOL, y - .1, 0x3f9bb8);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = [POOL[i * 2], POOL[i * 2 + 1]], b = [POOL[j * 2], POOL[j * 2 + 1]], A = [rim[i * 2], rim[i * 2 + 1]], B = [rim[j * 2], rim[j * 2 + 1]];
      quad([a[0], y, a[1]], [b[0], y, b[1]], [B[0], y, B[1]], [A[0], y, A[1]], 0xf6f3ea); quad([A[0], y - 2, A[1]], [B[0], y - 2, B[1]], [B[0], y, B[1]], [A[0], y, A[1]], 0xe4ddcd)
    }
    if (detail) for (let i = 0; i < 9; i++) {
      // Loungers and straw parasols on the terrace.
      const t = .5 + i * .62, x = -334 + 15 * cos(t), z = 702 + 11 * sin(t), h = elevation(x, z) - g;
      box(x, h, z, .7, .34, 1.9, 0xf2efe6, t); if (i % 2) { cylinder(x + 1.2, z, h, .05, 2.2, 0x8a6a45, 5); for (let k = 0; k < 8; k++) { const p = k * PI / 4, q = p + PI / 4; tri([x + 1.2 + 1.5 * cos(p), h + 2, z + 1.5 * sin(p)], [x + 1.2 + 1.5 * cos(q), h + 2, z + 1.5 * sin(q)], [x + 1.2, h + 2.7, z], 0xc7a565, .8 + .05 * k) } }
    }
  })
}
for (const [x, z] of COURTS) add(x, z, detail => localFrame(x, z, TURN, () => {
  for (const s of [-1, 1]) { cylinder(s * 6.2, 0, 0, .06, 1.05, 0x3f4a45, 6); for (let u = -8.4; u <= 8.41; u += 4.2) cylinder(u, s * 17.4, 0, .05, 3.2, 0x5f6d66, 5) }
  if (detail) for (let k = 0; k < 6; k++) { box(0, .15 + k * .16, 0, 12.4, .03, .03, 0xe6e6de); for (const s of [-1, 1]) box(0, .3 + k * .55, s * 17.4, 16.8, .03, .03, 0x6f7d76) }
}));

const others = hub.keepClear;
hub.keepClear = (x, z) => hypot(x + 334, z - 702) < 13 || COURTS.some(([X, Z]) => { const u = (x - X) * cos(TURN) + (z - Z) * sin(TURN), v = (z - Z) * cos(TURN) - (x - X) * sin(TURN); return Math.abs(u) < 9.4 && Math.abs(v) < 18.4 }) || !!others?.(x, z);
settle();
