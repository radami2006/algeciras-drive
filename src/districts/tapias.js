import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { atan2, cos, floor, hypot, max, min, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { cylinder, add, box, quad, tri } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { roadWidth } from '../scene/markings.js';
import { crossingNear } from '../scene/streets.js';
import { blockedAt } from '../scene/vegetation.js';
import { roadGap, site, tree } from './campo.js';
import { leaf, raise, skin } from './muros.js';
import { inZone as onSlope, luck, pick, wayNear } from './ladera.js';
register({ get tapias() { return tapias } });

// Garden walls of the estates of detached and terraced houses in the south of
// Algeciras and in Guadacorte, and the wooden poles of its older quarters. Checked by eye in
// Google Street View, nine points in each quarter (C. Trucha, C. Delfin, C.
// Rosa de los Vientos, C. Venus, C. Corbeta, C. Poseidon, C. Microscopio, C.
// Torre de San Garcia, C. Triton, Ctra. al Cobre, C. Padre Jorge...): white walls
// with a row of tiles, stone with a hedge over it, salmon walls with pillars and
// iron, brick lattice, metal garage gates. Which plot has which is by lot.
const LIME = 0xf7f4ea, IVORY = 0xf0e2c4, SALMON = 0xdd9379, PINK = 0xe0a093, OCHRE = 0xe6ba83, STONE = 0xc4ab88, RED = 0xb04a40;
// [name, x0, z0, x1, z1, walls, and the odds of plain, lattice, stone, pillars and hedge]
const ESTATES = [
  ['San García', -350, 1450, 1400, 2700, [LIME, LIME, LIME, IVORY, SALMON], [.36, .16, .22, .18, .08]],
  ['La Juliana', -900, 2150, -350, 2700, [PINK, OCHRE, LIME, IVORY], [.42, .12, .14, .26, .06]],
  ['El Saladillo', -900, 1500, -350, 2150, [LIME, IVORY, OCHRE], [.5, .14, .1, .22, .04]],
  ['Getares', -1500, 2700, 700, 4400, [LIME, LIME, IVORY, SALMON, OCHRE], [.36, .12, .26, .18, .08]],
  // Guadacorte: the streets named after birds, painters and composers.
  ['Guadacorte', 760, -7800, 1600, -6570, [LIME, LIME, LIME, IVORY, OCHRE, RED], [.54, .05, .14, .07, .2]],
  ['Los Cortijillos', -100, -7060, 430, -6680, [LIME, LIME, LIME, IVORY, SALMON], [.62, .05, .13, .12, .08]],
  ['Los Cortijillos', -600, -6700, -30, -6090, [LIME, IVORY, IVORY, LIME, SALMON], [.56, .05, .19, .14, .06]]
];
const estateAt = (x, z) => ESTATES.find(q => x > q[1] && z > q[2] && x < q[3] && z < q[4]);
const KINDS = ['plain', 'lattice', 'stone', 'pillars', 'hedge'];
const roofAt = (x, z) => {
  for (const o of solids.get(floor(x / 20) * 10000 + floor(z / 20)) || []) if (o.type === 'building' && o.rise && x > o.left && x < o.right && z > o.top && z < o.bottom && insideRing(x, z, o.p)) return o.rise;
  return 0
};
const counts = { plots: 0, metres: 0, poles: 0 };

const plots = [];
for (const s of segments) {
  if (s.d < 14 || s.w > 10 || s.route.structure || s.route.highwayRef || s.route.ring || s.route.country) continue;
  const estate = estateAt((s.x + s.X) / 2, (s.z + s.Z) / 2);
  if (!estate) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, o = roadWidth(s) / 2 + 2.7;
  for (const side of [-1, 1]) {
    const nx = -v * side, nz = u * side;
    let run = [];
    const close = () => { if (run.length > 2) plots.push({ run, estate, seed: luck(run[0].x, run[0].z, 3) }); run = [] };
    for (let t = 2.5; t < s.d - 2; t += 2.5) {
      const x = s.x + u * t + nx * o, z = s.z + v * t + nz * o;
      // Somebody's house stands behind, and not against the pavement.
      let deep = 0;
      for (let k = 1; k < 30 && !deep; k += 1.5) { const h = roofAt(x + nx * k, z + nz * k); if (h) deep = h < 11 ? k : -1 }
      if (deep < 1.6 || hub.noPlots?.(x, z) || roadGap(x, z) < 2.3 || crossingNear(x, z, 4) || wayNear(x, z, 3) || blockedAt(x, z, .5) || blockedAt(x + nx * .8, z + nz * .8, .3)) { close(); continue }
      run.push({ x, z, y: elevation(x, z), nx, nz });
      // The next neighbour begins where this one ends.
      if (run.length > 5 + floor(3 * luck(s.x + t, s.z, 5))) { const last = run.at(-1); close(); run = [last] }
    }
    close()
  }
}
// What the camera saw, plot by plot: the point it stood on, its bearing, and the
// wall that was in front. Read by eye in Google Street View (2024 to 2026).
// skin, tone, height | base: [height, skin, tone] | lat: [height, sheet, tone] |
// bars: [height, tone] | tiles, cap, hedge | garage and door: [kind, tone]
const W = 0xf4f3ee, CLAY = 0xb9603f, BLACK = 0x25292b, GREEN = 0x274b3a, WOOD = 0x6b4128;
const SEEN = [
  [173, 2704, 357, { skin: 'split', tone: 0xf4ead2, H: .95, lat: [.75, 'honeycomb', 0xb0563c], pier: 0xc99a62, door: ['sheet', 0x3a3a34] }],
  [317, 2454, 226, { tone: W, H: 1.55, base: [.55, 'rubble', 0xffffff], tiles: 1, garage: ['sheet', 0x17191b], door: ['sheet', 0x17191b] }],
  [152, 2515, 142, { tone: 0xf3e2d4, H: 1.75, base: [.35, 'rubble', 0xffffff], tiles: 1 }], [152, 2515, 125, { tone: W, H: 1.75, base: [.5, 'brick', 0xffffff] }],
  [335, 2598, 183, { tone: W, H: 1.7, garage: ['slats', 0xe8e8e6] }], [335, 2598, 150, { skin: 'rubble', H: 1.05, lat: [.5, 'lattice', W], tiles: 1 }],
  [275, 2556, 240, { tone: W, H: 1.3, base: [.5, 'rubble', 0xd8b49a], bars: [.5, 0x3d332c], garage: ['slats', 0x1f4c3c] }], [275, 2556, 290, { skin: 'split', tone: 0xffffff, H: 1.45, bars: [.7, 0x24303d], cap: 1 }],
  [417, 2605, 286, { tone: 0xf3ecdf, H: 2, base: [.75, 'split', 0xe8c79a], pier: 0xe3c194 }], [382, 2503, 142, { skin: 'rubble', H: 1.2, hedge: 2.3, door: ['bars', BLACK] }],
  [142, 2667, 226, { tone: W, H: 1.65, garage: ['sheet', 0x17513a], door: ['sheet', 0x17513a] }], [283, 2496, 315, { skin: 'rubble', tone: 0xe9dcc4, H: 1.5, tiles: 1, garage: ['bars', 0x3a322c] }],
  [240, 2733, 3, { skin: 'split', H: 1.6, garage: ['sheet', 0x22332d], door: ['bars', BLACK] }], [202, 2733, 93, { tone: 0xe5a982, H: 1.6, garage: ['sheet', BLACK] }],
  [62, 2791, 226, { tone: W, H: 1.35, base: [1.05, 'rubble', 0xffffff], lat: [.6, 'lattice', 0xb05a42], garage: ['sheet', 0x1c2b2b], door: ['bars', BLACK] }],
  [181, 2793, 267, { tone: W, H: 1.9, lat: [.35, 'honeycomb', CLAY], garage: ['sheet', 0x43322a] }], [66, 2744, 142, { skin: 'rubble', tone: 0xe4e0d6, H: 1, lat: [.5, 'lattice', 0xa5533c], hedge: 2.2 }],
  [161, 1757, 59, { tone: W, H: 1.7, cap: 1 }], [161, 1757, 80, { tone: 0xdfe5cf, H: 1.9 }], [157, 1624, 150, { tone: W, H: 1.75, base: [.7, 'rubble', 0xd9d2c2], cap: 1, door: ['sheet', 0x2f343b], garage: ['sheet', 0x3b4a5c] }],
  [11, 1723, 289, { tone: 0xe9bb55, H: 1.75, tiles: 1, door: ['sheet', 0xd9d6cc] }], [11, 1723, 320, { tone: W, H: 1.75, tiles: 1 }], [1, 1553, 319, { tone: W, H: 2, tiles: 1, door: ['sheet', 0xeeeeea] }],
  [140, 1893, 144, { tone: 0xc3b0b3, H: 1.75, pier: 0xc3b0b3, cap: 1, door: ['sheet', 0x25463c] }], [66, 1631, 324, { tone: W, H: 1.5, lat: [.4, 'lattice', 0xe5d3b0], garage: ['sheet', GREEN], door: ['sheet', GREEN] }],
  [65, 1797, 171, { tone: W, H: 1.7, door: ['sheet', 0x1f4c3c] }], [150, 1824, 49, { tone: W, H: 1.35, pier: 0xb0593c, garage: ['sheet', 0x6e4426], door: ['sheet', 0x5b6268] }],
  [142, 1943, 132, { tone: W, H: 1.7, garage: ['bars', 0xeceae4] }], [123, 1969, 214, { skin: 'brick', tone: 0xffffff, H: .75, bars: [.75, BLACK], pier: 0xb0593c, garage: ['bars', BLACK], door: ['bars', BLACK] }],
  [-185, 1917, 27, { tone: 0xeab394, H: 1.6, base: [.3, 'plaster', 0xc9b8a4], tiles: 1, garage: ['slats', 0x1f3d33], door: ['bars', 0x25343c] }], [-155, 1799, 111, { skin: 'split', tone: 0xf6e2c2, H: 1.65, cap: 1, garage: ['sheet', 0xeceae4], door: ['sheet', 0xeceae4] }],
  [-324, 1822, 130, { skin: 'rubble', tone: 0xd5b8a4, H: 2, tiles: 1, garage: ['slats', 0x6e3a26], door: ['sheet', 0x6e3a26] }], [-372, 1623, 68, { skin: 'plaster', tone: 0xd98b55, H: 1.2, base: [.7, 'brick', 0xf0b8a0], pier: 0xd98b55, bars: [.6, 0x8a8d90], door: ['sheet', 0x8a8d90] }],
  [-372, 1623, 95, { tone: 0xf0dfb8, H: 1.35, wire: [.8, 'cloth', 0x20483a] }], [-312, 1591, 215, { tone: 0xcfcabd, H: .45, wire: [1.4, 'wire', 0x2f6a4c], hedge: 1.9 }],
  [-336, 1545, 123, { tone: 0xe9bd70, H: 1.35, base: [.85, 'rubble', 0xc6c6c0], lat: [.45, 'lattice', W], garage: ['sheet', BLACK], door: ['half', BLACK] }], [-314, 1870, 226, { tone: 0xe6b04a, H: 1.4, bars: [.7, 0x3c2f28] }],
  [287, 2332, 300, { tone: 0xf0ddd2, H: 1.55, tiles: 1, hedge: 2.2 }], [105, 2285, 130, { tone: W, H: 1.25, base: [.55, 'brick', 0xffffff], bars: [.6, 0x3a2f2a], pier: W }], [499, 2354, 60, { skin: 'rubble', tone: 0xffffff, H: 2, tiles: 1 }],
  [-1044, 3346, 87, { tone: 0xc27a72, H: 1.7, garage: ['slats', 0x352b28] }], [-1044, 3346, 105, { skin: 'concrete', tone: 0xe6d8bc, H: 1.4 }], [-1008, 3310, 267, { tone: 0xeadfc4, H: 1.5, tiles: 1, door: ['sheet', BLACK] }], [-1008, 3310, 240, { tone: 0xeadfc4, H: 1.2, hedge: 2.3 }],
  [-707, 3338, 248, { tone: 0xeee4c8, H: 1.7, hedge: 2.2 }], [-899, 3281, 88, { tone: 0xdca57a, H: 1.7, garage: ['sheet', 0x2f4038], hedge: 2 }], [-895, 3374, 338, { tone: 0xe9d9c2, H: 2.4, bars: [.7, BLACK], pier: 0xe9d9c2 }], [-922, 3358, 80, { tone: 0xead9c4, H: 2.3, cap: 1, garage: ['sheet', 0x1d4a3c] }],
  [1459, -6797, 183, { tone: 0xe6dcc6, H: 1.7, cap: 1 }], [1355, -6791, 119, { tone: W, H: 1.9, tiles: 1, garage: ['slats', 0x1d2326], door: ['sheet', 0x4a2f26] }], [1429, -6774, 92, { tone: 0xe9e0cc, H: 1.6, door: ['bars', BLACK] }],
  [1300, -7000, 294, { tone: 0xf3efe2, H: 1.9 }], [1280, -7108, 292, { tone: W, H: .5, hedge: 2.2 }],
  [1386, -6928, 119, { tone: W, H: 1.9, tiles: 1 }], [1338, -7016, 4, { skin: 'rubble', tone: 0xffffff, H: .9, hedge: 2.3, door: ['sheet', 0xeceae4] }],
  [1223, -6928, 134, { tone: 0xd99a3c, H: 1.9, tiles: 1 }], [1298, -7083, 1, { tone: W, H: 1.8, door: ['sheet', 0x3a3431] }],
  [-1452, 3243, 195, { skin: 'brick', tone: 0xf0c9a8, H: 2, tiles: 1, garage: ['bars', 0x3b2a22], door: ['bars', 0x3b2a22] }], [-1443, 3624, 251, { tone: 0xf0c89c, H: 2.1, tiles: 1, garage: ['slats', 0x3d5a3c], door: ['sheet', 0x3a4238] }], [-1287, 3491, 226, { skin: 'split', tone: 0xf6e4c8, H: 1.8, garage: ['bars', 0x8d8f8c] }], [-1292, 3584, 236, { skin: 'split', tone: 0xfaf0da, H: 2.2 }],
  [-647, 1706, 83, { tone: W, H: .55, lat: [.55, 'lattice', 0xb0563c], tiles: 0, door: ['bars', 0x2c6a4b] }], [-762, 1803, 167, { tone: W, H: .75, lat: [.6, 'lattice', W] }], [-617, 1851, 141, { skin: 'block', tone: 0xffffff, H: 1.9 }], [-945, 1393, 116, { skin: 'rubble', H: 1, lat: [.45, 'lattice', W], garage: ['sheet', BLACK], door: ['sheet', BLACK] }]
];
// The front gardens of the detached houses (barrios.js) as plots of their own:
// the front in panels, its door where it was, and the two returns to the house.
const yards = (hub.yards || []).map(y => {
  const run = [], sides = [], node = (p, nx, nz) => ({ x: p[0], z: p[1], y: elevation(p[0], p[1]), nx, nz }), at = s => [y.a[0] + (y.b[0] - y.a[0]) * s / y.L, y.a[1] + (y.b[1] - y.a[1]) * s / y.L];
  const split = (s, S) => { const n = max(1, Math.round((S - s) / 2.5)); for (let i = 0; i < n; i++) run.push(node(at(s + (S - s) * i / n), y.nx, y.nz)) };
  split(0, y.s); const door = run.length; run.push(node(at(y.s), y.nx, y.nz)); split(y.S, y.L); run.push(node(at(y.L), y.nx, y.nz));
  for (const [p, q, f] of (y.rest || [[y.c, y.a], [y.b, y.d]]).map(r => [...r, 1])) { const L = hypot(q[0] - p[0], q[1] - p[1]); if (L > .6) sides.push([node(p, -(q[1] - p[1]) / L * f, (q[0] - p[0]) / L * f), node(q, -(q[1] - p[1]) / L * f, (q[0] - p[0]) / L * f)]) }
  return { run, sides, door, seed: y.own, tone: y.tone, yard: true }
});
hub.yardsDrawn = true;
const seenAt = new Map(), missed = [];
{
  // The first stretch of wall that the view meets.
  for (const [x, z, h, wall] of SEEN) {
    const u = sin(h * Math.PI / 180), v = -cos(h * Math.PI / 180); let best = 24, hit = null;
    for (const plot of [...plots, ...yards]) for (const p of plot.run) { const dx = p.x - x, dz = p.z - z, a = dx * u + dz * v, b = Math.abs(dx * v - dz * u); if (a > 0 && a < best && b < 1.6 + a * .12) { best = a; hit = plot } }
    if (hit && !seenAt.has(hit)) seenAt.set(hit, wall)
    else if (!hit) missed.push([x, z, h])
  }
}
const METAL = [0x2b2f31, 0x5b2f28, 0xe8e6de, 0x2f5a46, 0x6f7678, WOOD];
function guess(kind, tone, seed) {
  const metal = pick(seed * 11 % 1, METAL), wall = { tone, H: { plain: 1.75, lattice: 1.05, stone: 1.35, pillars: 1, hedge: .35 }[kind], garage: [seed * 19 % 1 < .45 ? 'slats' : 'sheet', metal], door: [seed * 29 % 1 < .5 ? 'bars' : 'sheet', metal] };
  if (kind === 'plain') { wall.tiles = 1; if (seed * 17 % 1 < .5) wall.base = [.5, seed * 41 % 1 < .3 ? 'brick' : seed * 41 % 1 < .5 ? 'split' : 'rubble', 0xffffff] }
  if (kind === 'lattice') wall.lat = seed * 47 % 1 < .5 ? [.6, 'honeycomb', CLAY] : [.6, 'lattice', W];
  if (kind === 'stone') { wall.skin = seed * 61 % 1 < .3 ? 'split' : 'rubble'; wall.tone = 0xffffff; if (seed * 43 % 1 < .5) wall.hedge = 2.1; else wall.tiles = 1 }
  if (kind === 'pillars') { wall.bars = [.75, seed * 23 % 1 < .5 ? BLACK : 0xe9e7df]; wall.pier = tone }
  if (kind === 'hedge') wall.hedge = 1.95;
  return wall
}
counts.seen = seenAt.size;
for (const plot of plots) {
  const { run, estate, seed } = plot, tone = pick(seed * 7 % 1, estate[5]), n = run.length - 1;
  let odds = seed * 31 % 1, k = 0;
  while (k < 4 && (odds -= estate[6][k]) > 0) k++;
  const own = seenAt.get(plot), wall = { ...guess(own ? 'pillars' : KINDS[k], tone, seed), ...(own ? { bars: 0, pier: 0 } : 0), ...own };
  // One panel is the door, and the garage takes the one beside it.
  const way = 1 + floor(seed * 53 % 1 * (n - 1)), garage = n > 3 ? (way + 1 < n ? way + 1 : way - 1) : -1, T = .2;
  counts.plots++; counts.metres += n * 2.5;
  for (let i = 0; i < n; i++) {
    const p = run[i], q = run[i + 1];
    const at = (t, r, y) => [p.x + (q.x - p.x) * t + p.nx * r, p.y + (q.y - p.y) * t + y, p.z + (q.z - p.z) * t + p.nz * r];
    localObstacle([p.x, p.z, q.x, q.z, q.x + p.nx * T, q.z + p.nz * T, p.x + p.nx * T, p.z + p.nz * T], 'wall');
    if (i === garage) { entrance(at, wall, wall.garage, 0, 1, T); continue }
    if (i === way) { panel(at, wall, 0, .27, i, T); entrance(at, wall, wall.door, .27, .73, T); panel(at, wall, .73, 1, i, T); continue }
    panel(at, wall, 0, 1, i, T, seed)
  }
  // Something grows behind some of the walls.
  if (seed * 71 % 1 < .5) {
    const m = run[floor(n / 2)], r = seed * 97 % 1, x = m.x + m.nx * 2.2, z = m.z + m.nz * 2.2;
    if (!blockedAt(x, z, 1.3) && roadGap(x, z) > 3.5) tree(x, z, r < .34 ? 'palm' : r < .72 ? 'orange' : r < .86 ? 'pine' : 'shade', r)
  }
}

for (const yard of yards) {
  const { run, sides, door, seed } = yard, own = seenAt.get(yard), k = floor(seed * 47) % 5, tone = seed * 13 % 1 < .5 ? yard.tone : pick(seed * 7 % 1, [LIME, LIME, IVORY, SALMON]);
  const wall = { ...guess(own ? 'pillars' : KINDS[k], tone, seed), ...(own ? { bars: 0, pier: 0 } : 0), ...own }, T = .2;
  const span = (p, q) => (t, r, y) => [p.x + (q.x - p.x) * t + p.nx * r, p.y + (q.y - p.y) * t + y, p.z + (q.z - p.z) * t + p.nz * r];
  for (let i = 0; i + 1 < run.length; i++) { const at = span(run[i], run[i + 1]), L = hypot(run[i + 1].x - run[i].x, run[i + 1].z - run[i].z); if (i === door) entrance(at, wall, L > 2.2 ? wall.garage || wall.door : wall.door, 0, 1, T, L); else if (L > .3) panel(at, wall, 0, 1, i, T, seed, L) }
  // Between neighbours the wall is a plain one, in steps that follow the ground.
  for (const [p, q] of sides) {
    const L = hypot(q.x - p.x, q.z - p.z), n = max(1, Math.round(L / 5)), node = t => { const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; return { x, z, y: elevation(x, z), nx: p.nx, nz: p.nz } };
    for (let i = 0; i < n; i++) panel(span(node(i / n), node((i + 1) / n)), { ...wall, pier: 0, bars: 0, lat: 0, base: 0, H: max(1.3, wall.H) }, 0, 1, 0, T, 0, L / n)
  }
}

// A stretch of wall from s to S of a panel two and a half metres long.
function panel(at, wall, s, S, i, T, seed = 0, L = 2.5) {
  const { tone = 0xffffff, H, base, lat, bars, tiles, cap, hedge, pier, wire } = wall, u = i * 2.5 + s * L, U = i * 2.5 + S * L, top = H + (lat ? lat[0] : 0);
  const on = (name, r, y, Y, k, f) => skin(name, at(s, r, y), at(S, r, y), at(S, r, Y), at(s, r, Y), u, U, y, Y, k, f);
  for (const r of [-.006, T + .006]) { on(wall.skin || 'plaster', r, base ? base[0] : -.5, H, tone, 1); if (base) on(base[1], r + (r < 0 ? -.03 : .03), -.5, base[0], base[2], 1) }
  if (lat) on(lat[1], T / 2, H, top, lat[2]);
  if (bars) on('bars', T / 2, H, H + bars[0], bars[1]);
  if (wire) on(wire[1], T / 2, H, H + wire[0], wire[2]);
  if (tiles) for (const r of [-.13, T + .13]) skin('tile', at(s, r, top - .05), at(S, r, top - .05), at(S, T / 2, top + .16), at(s, T / 2, top + .16), u, U, 0, .3, 0xffffff, r < 0 ? 1 : .92);
  const m = at((s + S) / 2, 0, 0);
  site(m[0], m[2], detail => {
    const side = (r, y, Y, k, f) => quad(at(s, r, y), at(S, r, y), at(S, r, Y), at(s, r, Y), k, f), lid = (r, R, y, k) => quad(at(s, r, y), at(S, r, y), at(S, R, y), at(s, R, y), k, 1.06);
    side(0, -.5, H, tone, 1); side(T, -.5, H, tone, .82); lid(0, T, H, tone);
    if (base) lid(-.03, 0, base[0], base[2] === 0xffffff ? 0xb9a583 : base[2]);
    if (lat) { lid(T / 2 - .05, T / 2 + .05, top, lat[2]); }
    if (cap) { for (const r of [-.05, T + .05]) side(r, top - .02, top + .06, 0xe9e3d4, 1); lid(-.05, T + .05, top + .06, 0xe9e3d4) }
    if (bars) for (const y of [H + .08, H + bars[0] - .08]) side(T / 2, y, y + .04, bars[1], 1);
    if (pier && s === 0) {
      const h = top + (bars ? bars[0] : 0) + .08, w = .32 / L;
      for (const r of [-.06, T + .06]) quad(at(0, r, -.5), at(w, r, -.5), at(w, r, h), at(0, r, h), pier, r < 0 ? 1.04 : .8);
      for (const t of [0, w]) quad(at(t, -.06, -.5), at(t, T + .06, -.5), at(t, T + .06, h), at(t, -.06, h), pier, .86);
      quad(at(-.02, -.1, h + .07), at(w + .02, -.1, h + .07), at(w + .02, T + .1, h + .07), at(-.02, T + .1, h + .07), 0xf2ead8, 1.1); quad(at(-.02, -.1, h), at(w + .02, -.1, h), at(w + .02, -.1, h + .07), at(-.02, -.1, h + .07), 0xf2ead8, 1)
    }
    if (hedge) {
      for (const [r, f] of [[.04, 1], [T + .4, .78]]) sheet(at(s, r, H - .05), at(S, r, H - .05), at(S, r, hedge), at(s, r, hedge), ID.hedge, .6 * L * (S - s), 1, 0xffffff, f);
      sheet(at(s, .04, hedge), at(S, .04, hedge), at(S, T + .4, hedge), at(s, T + .4, hedge), ID.hedge, .6 * L * (S - s), .4, 0xffffff, 1.1)
    } else if (detail && !low && !bars && seed * 59 % 1 < .24 && i % 2) {
      // Bougainvillea spilling over the wall.
      for (let k = 0; k < 70; k++) {
        const t = luck(k, seed * 90, i), y = top + .3 - 1.3 * luck(k, seed * 50, i + 9) ** 1.6, r = -.08 - .22 * luck(k, i, 7), e = .028 + .026 * luck(i, k, 2);
        tri(at(t - e, r, y), at(t + e, r + .06, y - .03), at(t, r - .03, y + .13), k % 3 ? pick(luck(k, i, 1), [0xc23a78, 0xd45a92, 0xa82f6c]) : 0x567d3c, .9 + .25 * luck(k, 3))
      }
    }
  })
}
// A closed gate between two pillars, with a little roof of tiles over some doors.
function entrance(at, wall, [kind, metal], s, S, T, L = 2.5) {
  const door = (S - s) * L < 1.7, h = max(2.05, min(2.3, wall.H + (wall.lat ? wall.lat[0] : 0))), k = wall.pier || (wall.skin && wall.skin !== 'plaster' ? 0xe6dcc6 : wall.tone ?? 0xf0eee6), w = (door ? .25 : .18) / L, m = at((s + S) / 2, 0, 0), roof = wall.tiles && door;
  const a = at(s + w, .1, 0), b = at(S - w, .1, 0);
  leaf(a, b, h - .05, kind, metal, { frame: kind !== 'slats' });
  if (roof) for (const r of [-.28, T + .28]) skin('tile', at(s - .03, r, h + .22), at(S + .03, r, h + .22), at(S + .03, T / 2, h + .5), at(s - .03, T / 2, h + .5), 0, (S - s + .06) * L, 0, .3, 0xffffff, r < 0 ? 1 : .92);
  for (const t of [s, S - w]) for (const r of [-.056, T + .056]) skin('plaster', at(t, r, -.5), at(t + w, r, -.5), at(t + w, r, h + .12), at(t, r, h + .12), t * L, (t + w) * L, -.5, h, k);
  site(m[0], m[2], () => {
    for (const t of [s, S - w]) {
      for (const r of [-.05, T + .05]) quad(at(t, r, -.5), at(t + w, r, -.5), at(t + w, r, h + .12), at(t, r, h + .12), k, r < 0 ? 1.03 : .8);
      for (const e of [t, t + w]) quad(at(e, -.05, -.5), at(e, T + .05, -.5), at(e, T + .05, h + .12), at(e, -.05, h + .12), k, .86);
      quad(at(t - .01, -.08, h + .12), at(t + w + .01, -.08, h + .12), at(t + w + .01, T + .08, h + .12), at(t - .01, T + .08, h + .12), 0xe6dcc6, 1.1)
    }
    if (roof || kind === 'slats') for (const r of [-.05, T + .05]) quad(at(s, r, h - .05), at(S, r, h - .05), at(S, r, h + .24), at(s, r, h + .24), k, r < 0 ? 1 : .8)
  })
}

// ------------------------------------------------------------------- poles
// Creosoted poles, and some of concrete, along one side of the streets where
// the cables never went underground.
const OLD = [[-1500, 850, -900, 2150], [-900, 900, -350, 2150]];
const wired = (x, z) => onSlope(x, z) && x > -3700 || OLD.some(q => x > q[0] && z > q[1] && x < q[2] && z < q[3]);
for (const s of segments) {
  if (s.d < 30 || s.w > 9.5 || !s.name || s.route.structure || s.route.highwayRef || s.route.ring || hub.noPoles?.((s.x + s.X) / 2, (s.z + s.Z) / 2) || !wired(s.x, s.z) || !wired(s.X, s.Z) || luck(s.name.length, s.name.charCodeAt(1), 4) > .62) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, side = luck(s.name.charCodeAt(0), s.name.length, 6) < .5 ? 1 : -1, o = roadWidth(s) / 2 + .5;
  const wood = luck(s.x, s.z, 8) < .7, line = [];
  for (let t = 5; t < s.d - 4; t += 27) for (const e of [0, 2, -2, 4, 6]) {
    const x = s.x + u * (t + e) - v * side * o, z = s.z + v * (t + e) + u * side * o;
    if (roadGap(x, z) < .38 || crossingNear(x, z, 3) || wayNear(x, z, 1.2) || blockedAt(x, z, .3)) continue;
    line.push([x, z, elevation(x, z)]); break
  }
  line.forEach(([x, z, y], i) => {
    solidCircle(x, z, .13); counts.poles++;
    const H = 7.4 + .8 * luck(x, z, 2), tone = wood ? 0x5e4a36 : 0xb1ab9f;
    add(x, z, detail => {
      cylinder(x, z, 0, .13, H * .5, tone, detail && !low ? 7 : 4); cylinder(x, z, H * .5, .1, H * .5, tone, detail && !low ? 7 : 4);
      if (!detail) return;
      box(x, H - .5, z, 1.1, .1, .1, tone, atan2(u, -v));
      for (const q of [-.45, .45]) box(x - v * q, H - .4, z + u * q, .08, .16, .08, 0xd8d6cc);
      if (luck(z, x, 3) < .4) box(x - u * .16, H - 1.7, z - v * .16, .34, .5, .2, 0x8b8f8c, atan2(v, u))
    });
    const q = line[i + 1];
    if (!q || hypot(q[0] - x, q[1] - z) > 40) return;
    site((x + q[0]) / 2, (z + q[1]) / 2, detail => {
      if (!detail || low) return;
      for (const [k, h, sag, w] of [[-.45, H - .28, .5, .025], [.45, H - .28, .55, .025], [0, H - 1.1, .8, .055]]) {
        const at = t => [x - v * k + (q[0] - x) * t, y + h + (q[2] - y) * t - sag * 4 * t * (1 - t), z + u * k + (q[1] - z) * t];
        for (let j = 0; j < 7; j++) { const A = at(j / 7), B = at((j + 1) / 7); quad(A, B, [B[0], B[1] + w, B[2]], [A[0], A[1] + w, A[2]], 0x262624) }
      }
    })
  })
}

raise();
const tapias = { ESTATES, counts, plots, missed };
export { tapias };
