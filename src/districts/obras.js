import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, solidBox } from '../core/roam.js';
import { box, quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { blockedAt } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { luck, paint, pathOf, roadGap, site } from './campo.js';
register({ get obras() { return obras } });

// What stands in the town and no cadastre lists: the housing left half built
// over calle Escritora Emilia Danero and calle Empresaria María Trelles, the
// canopies of the port gates, and the yards of containers and trailers of
// Cortijo Real, Los Pinos and Palmones. Outlines traced on the PNOA orthophoto,
// heights from the normalised surface model of the PNOA-LiDAR (both of the
// Instituto Geográfico Nacional, CC BY 4.0); the look of the unfinished blocks
// by eye from Google Street View in December 2026. How many containers each
// stack holds is drawn by lot, up to the height measured.

const BRICK = 0xb98a63, SLAB = 0xa7a196, DARK = 0x4a4642;
// a -> b is the open side, in metres; the brick back is on its right, seen
// from above with north up.
const wing = (ax, az, bx, bz, depth, floors, look = {}) => {
  const L = hypot(bx - ax, bz - az), a = atan2(bz - az, bx - ax), x = (ax + bx) / 2 - sin(a) * depth / 2, z = (az + bz) / 2 + cos(a) * depth / 2;
  const at = (u, v) => elevation(x + cos(a) * u - sin(a) * v, z + sin(a) * u + cos(a) * v), corners = [at(-L / 2, -depth / 2), at(L / 2, -depth / 2), at(L / 2, depth / 2), at(-L / 2, depth / 2)];
  const base = (min(...corners) + max(...corners)) / 2, low = min(...corners) - .8, H = 3.05, top = floors * H, D = depth, bays = max(2, Math.round(L / 4.6)), w = L / bays;
  solidBox(x, z, L, depth, a);
  site(x, z, detail => localFrame(x, z, a, () => {
    // Storeys: slab, edge beam and the row of columns behind it.
    for (let f = 0; f <= floors; f++) box(0, base + f * H - .3, 0, L, .3, D, f === floors && look.tiled ? 0x9a5a42 : SLAB);
    box(0, low, 0, L, base - low, D - .4, 0x8d877c);
    for (let k = 0; k <= bays; k++) for (const v of [-D / 2 + .35, D * .12]) if (detail || k % 2 === 0) box(-L / 2 + .2 + k * (w - .4 / bays), base, v, .34, top - .3, .34, SLAB);
    // Shadow inside, brick partitions between the flats and the blind ends.
    for (const s of [-1, 1]) box(s * (L / 2 - .14), low, look.stair && s === look.stair ? 0 : .2, .28, top + base - low + (look.stair === s ? 2.4 : .5), D - .2, BRICK);
    if (look.stair) box(look.stair * (L / 2 - 2), base, D * .1, 4, top + 2.2, D * .75, BRICK);
    if (detail) for (let k = 1; k < bays; k++) if (k % 2 === 0) for (let f = 0; f < floors; f++) if (luck(x + k, z + f) < .8) box(-L / 2 + k * w, base + f * H, D * .16, .14, H - .3, D * .62, 0xa87c5a);
    // The back: brick with the holes of the windows, dark behind them.
    for (let f = 0; f < floors; f++) {
      const y = base + f * H;
      box(0, y, D / 2 - .5, L - .6, H - .3, .1, DARK);
      if (!detail) { box(0, y, D / 2 - .15, L, 1.1, .2, BRICK); box(0, y + 2.3, D / 2 - .15, L, .5, .2, BRICK); continue }
      for (let k = 0; k < bays; k++) {
        const u = -L / 2 + (k + .5) * w, hole = luck(x + k * 3, z + f * 7) < .3 ? 2.1 : 1.3, side = (w - hole) / 2;
        box(u, y, D / 2 - .12, w, 1, .22, BRICK); box(u, y + 2.25, D / 2 - .12, w, .5, .22, BRICK);
        for (const s of [-1, 1]) box(u + s * (w - side) / 2, y + 1, D / 2 - .12, side, 1.25, .22, BRICK)
      }
      // Terraces of the row houses: a brick parapet along the open side.
      if (look.terrace && f) box(0, y, -D / 2 - .5, L, .95, .16, 0xb07650);
      if (look.terrace && f) box(0, y - .25, -D / 2 - .3, L, .25, .8, SLAB)
    }
    if (look.tiled) {
      const y = base + top, r = 1.9, slope = (v0, v1, l) => sheet([-L / 2 - .2, y, v0], [L / 2 + .2, y, v0], [L / 2 + .2, y + r, v1], [-L / 2 - .2, y + r, v1], ID.tile, L / 2.6, 1.6, 0xe0a383, l);
      slope(-D / 2 - .7, 0, 1.05); slope(D / 2 + .3, 0, .95);
      for (const s of [-1, 1]) quad([s * L / 2, y, -D / 2], [s * L / 2, y, D / 2], [s * L / 2, y + r, 0], [s * L / 2, y + r, 0], BRICK, .9)
    } else if (detail) for (let k = 0; k <= bays; k++) if (luck(x - k, z) < .7) box(-L / 2 + .2 + k * (w - .4 / bays), base + top, -D / 2 + .35, .3, .9, .3, SLAB)
  }))
};
// Blocks of four storeys in two wings, the stair at the far end of each.
const V = [
  [-2937.2, 874.8, -2917.1, 872.6, 11.6, -1],
  [-2916.2, 873.1, -2900.0, 858.1, 11.0, 1],
  [-2934.1, 838.6, -2912.6, 835.1, 9.8, -1],
  [-2913.2, 834.6, -2898.1, 819.4, 11.8, 1],
  [-2939.9, 915.3, -2918.8, 912.0, 9.0, -1],
  [-2918.4, 911.3, -2902.1, 894.1, 10.6, 1],
  [-2890.2, 871.6, -2869.5, 883.9, 8.8, -1],
  [-2868.5, 887.6, -2857.4, 906.4, 8.4, 1],
  [-2887.4, 834.2, -2864.9, 848.7, 9.0, -1],
  [-2864.4, 848.7, -2855.0, 867.2, 8.6, 1],
  [-2892.9, 909.0, -2870.6, 924.4, 9.2, -1],
  [-2869.7, 925.8, -2860.1, 944.2, 8.1, 1]
];
for (const [x, z, X, Z, d, stair] of V) wing(x, z, X, Z, d, 4, { stair });
// Rows of houses: two of them roofed with tiles, the rest bare slabs.
const rows = [
  [-3272.5, 1042.2, -3254.8, 961.6, 12.6, 3, { terrace: 1, tiled: 1 }],
  [-3246.4, 936.3, -3231.9, 905.5, 11.2, 3, { terrace: 1, tiled: 1 }],
  [-3227.9, 944.7, -3212.7, 911, 11.5, 3, { terrace: 1 }],
  [-3196.3, 960.5, -3178.4, 924.3, 11.2, 3, { terrace: 1 }],
  [-3216.8, 1045.8, -3214.2, 986.8, 11, 2, {}]
];
for (const r of rows) wing(...r);
paint([-3222, 1048, -3204, 1115], 8, c => { c.fillStyle = '#b3aea4'; c.fill(pathOf([-3216.7, 1052, -3206.8, 1052, -3208.3, 1078, -3208.5, 1112, -3218, 1112, -3217, 1080])) });

// -------------------------------------------------------------- canopies
const canopy = (x, z, L, D, a, h, roof, depth = .9) => {
  const y = Math.max(...[-1, 0, 1].flatMap(s => [-1, 1].map(t => elevation(x + cos(a) * L / 2 * s - sin(a) * D / 2 * t, z + sin(a) * L / 2 * s + cos(a) * D / 2 * t)))) + h - depth, feet = [], n = max(2, Math.round(L / 9));
  for (let k = 0; k <= n; k++) for (const t of [-.42, .42]) {
    // A column that would stand in a lane moves along the roof or is left out.
    for (const slip of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const u = (k / n - .5) * (L - 1.6) + slip; if (Math.abs(u) > L / 2 - .5) continue; const v = t * D, X = x + cos(a) * u - sin(a) * v, Z = z + sin(a) * u + cos(a) * v; if (roadGap(X, Z) > .45) { feet.push([u, v, elevation(X, Z)]); solidBox(X, Z, .5, .5, a); break } }
  }
  site(x, z, detail => localFrame(x, z, a, () => {
    box(0, y, 0, L, depth, D, roof); box(0, y - .06, 0, L - .5, .06, D - .5, 0xd8dbdc);
    for (const [u, v, g] of feet) box(u, g - .3, v, .42, y - g + .3, .42, 0xc9ced0);
    if (detail && D > 20) for (let k = 0; k < 8; k++) box((k - 3.5) * L / 9.4, y + depth, 0, 2.9, .12, 9.5, 0xaebcc2)
  }));
  return feet.length
};
const feet = [canopy(-59.2, -107, 60, 25.8, .951, 7, 0xf0f0ec, 1.3), canopy(-119.6, -85.4, 37.8, 17.9, 1.1, 6.4, 0xf0f0ec, 1.2), canopy(-2706.3, -3084.9, 19, 8.3, -1.204, 6, 0xe4d9c0), canopy(-1486.4, -484.2, 21, 8.2, .98, 3.3, 0xd6b06c, .5)];

// ----------------------------------------------- containers and trailers
const PAINTS = [0x944230, 0x326b83, 0x4c9589, 0xc3b89f, 0x773f3b, 0xbb7243, 0xe1dfd3, 0x818993, 0x496780, 0xa8564a], REDS = [0x9a4a3c, 0xa5503f, 0x8d4437, 0xb0604a], counts = { boxes: 0, trailers: 0 };
const yards = [];
// x, z, length of the row, its direction, levels, kind.
const row = (x, z, L, a, levels, kind) => {
  const n = max(1, floor(L / (kind === 't' ? 3.1 : 2.55))), step = L / n, deep = kind === 't' ? 13.6 : 12.2, sparse = kind === 't' ? .8 : 1;
  const free = [];
  for (let i = 0; i < n; i++) { const u = (i + .5) * step - L / 2, X = x + cos(a) * u, Z = z + sin(a) * u; if (luck(X, Z) > sparse || [-.5, 0, .5].some(t => roadGap(X - sin(a) * t * deep, Z + cos(a) * t * deep) < 1.6 || blockedAt(X - sin(a) * t * deep, Z + cos(a) * t * deep, 1.4))) continue; free.push([u, X, Z, i]); solidBox(X, Z, step, deep, a) }
  if (!free.length) return;
  yards.push([x, z, L / 2 + 8, a]);
  site(x, z, detail => {
    for (const [u, X, Z, i] of free) {
      const g = min(elevation(X - sin(a) * deep * .45, Z + cos(a) * deep * .45), elevation(X, Z), elevation(X + sin(a) * deep * .45, Z - cos(a) * deep * .45));
      if (kind === 't') {
        box(X, g + 1.15, Z, 2.5, 2.75, 13.5, luck(i, X) < .82 ? 0xf1f1ed : PAINTS[floor(luck(X, i) * 10)], a); box(X, g + .75, Z, 1.1, .4, 12.6, 0x3b3d3f, a);
        if (detail) for (const t of [-.36, -.27, .3]) box(X - sin(a) * t * deep, g - .05, Z + cos(a) * t * deep, 2.3, .95, t > 0 ? .25 : 1, 0x26282a, a);
        continue
      }
      const high = max(1, levels - floor(luck(i >> 2, x) * 1.9)), group = PAINTS[floor(luck(i >> 2, z) * 10)];
      for (let k = 0; k < high; k++) {
        const c = kind === 'r' ? REDS[floor(luck(i, k + x) * 4)] : luck(i + k * 7, x) < .5 ? group : PAINTS[floor(luck(i * 3 + k, z) * 10)];
        box(X, g + k * 2.62, Z, 2.44, 2.59, deep, c, a);
        if (detail) for (const s of [-1, 1]) { const q = deep / 2 + .02, EX = X - sin(a) * q * s, EZ = Z + cos(a) * q * s; for (const o of [-.55, .55]) box(EX + cos(a) * o, g + k * 2.62 + .15, EZ + sin(a) * o, .07, 2.3, .06, 0xcfcfc8, a) }
      }
    }
  });
  counts[kind === 't' ? 'trailers' : 'boxes'] += free.length
};

const GROUNDS = [
  [[-3261, 1729, -3242, 1750, -3176, 1886, -3151, 1948, -3118, 2003, -3188, 2049, -3219, 2010, -3250, 1933, -3300, 1843, -3300, 1766], '#8f8e8a'],
  [[-3157, 1855, -3098, 1820, -3067, 1832, -3057, 1882, -3098, 1900, -3137, 1902], '#97948c'],
  [[-2225, 2304, -2185, 2273, -2124, 2272, -2096, 2270, -2096, 2326, -2030, 2326, -2030, 2518, -2100, 2501, -2122, 2496, -2228, 2453], '#c7bba2'],
  [[-2050, -3600, -1925, -3600, -1925, -3302, -2097, -3302, -2097, -3440, -2078, -3520], '#cfc6b2']
];
for (const [p, k] of GROUNDS) {
  const xs = p.filter((v, i) => !(i % 2)), zs = p.filter((v, i) => i % 2);
  paint([min(...xs) - 2, min(...zs) - 2, max(...xs) + 2, max(...zs) + 2], 3, c => { c.fillStyle = k; c.fill(pathOf(p)) })
}
const D = PI / 180;
for (const r of [
  [-3236, 1783, 106, 59 * D, 4], [-3249, 1822, 122, 57.5 * D, 4], [-3261, 1829, 104, 57.5 * D, 3], [-3279, 1867, 98, 65 * D, 3], [-3198, 1867, 62, 56 * D, 2],
  ...[-19.2, -6.4, 6.4, 19.2].map(o => [-3090.5 + cos(-24 * D) * o, 1859 + sin(-24 * D) * o, 60, 66 * D, 4, 'r']), [-3140, 1874.6, 46, 62 * D, 3], [-3176, 2001, 38, -28 * D + PI / 2 - PI / 2, 3], [-3170, 2013, 38, -28 * D, 3],
  [-2153.6, 2283, 58, 0, 1, 't'], [-2199, 2295, 24, -35 * D, 1, 't'], [-2174, 2319, 30, 28 * D, 1, 't'], [-2104.5, 2326, 62, PI / 2, 1, 't'], [-2175, 2412, 22, 75 * D, 1, 't'], [-2127, 2439, 50, -70 * D, 1, 't'], [-2167.5, 2459.5, 42, 17 * D, 1, 't'], [-2040, 2375.6, 45, PI / 2, 1, 't'], [-2079, 2372.5, 36, PI / 2, 1, 't'], [-2200, 2372.5, 44, 38 * D, 2], [-2065, 2487, 40, 40 * D, 1, 't'], [-2093, 2509, 30, 30 * D, 1, 't'],
  [-2048, -3429, 27, 4 * D, 4], [-2048, -3415.5, 27, 4 * D, 4], [-2050, -3379, 28, 4 * D, 4], [-2050, -3364.5, 32, 4 * D, 4], [-2047, -3350, 25, 4 * D, 3], [-2049, -3334, 32, 4 * D, 4],
  [-2041, -3516, 14, 6 * D, 3], [-2042, -3502, 15, 6 * D, 3], [-2043, -3488, 18, 6 * D, 4], [-2043, -3474, 20, 6 * D, 4], [-2045, -3459, 20, 6 * D, 3],
  [-2010, -3571, 26, 24 * D, 4], [-2016, -3557, 22, 24 * D, 4], [-2022, -3544, 20, 24 * D, 3], [-2090, -3379, 15, 3 * D, 3], [-2090, -3364, 17, 3 * D, 3], [-2090, -3348, 17, 3 * D, 3], [-2090, -3332, 18, 3 * D, 4], [-2084, -3463, 15, 3 * D, 2], [-2084, -3447, 16, 3 * D, 3], [-2062, -3529, 18, 16 * D, 3], [-2068, -3503, 18, 16 * D, 3],
  [-2003, -3367, 20, 4 * D, 4], [-1995, -3351, 14, 4 * D, 3], [-2001, -3336, 22, 4 * D, 3], [-2002, -3316, 23, 4 * D, 3], [-1977, -3532, 17, 0, 4], [-1968, -3563, 19, 2 * D, 3], [-2009, -3458, 15, 12 * D, 3], [-2006, -3443, 17, 12 * D, 3], [-2004, -3428, 17, 12 * D, 3], [-2075, -3309, 20, 6 * D, 3], [-2050, -3309, 22, 6 * D, 3], [-2025, -3309, 22, 6 * D, 3],
  // Lorries waiting on the esplanade beside the tug berth.
  [57, -356, 14, 57 * D, 1, 't'], [17, -351, 16, 57 * D, 1, 't'], [5, -278.5, 16, 98 * D, 1, 't'], [25, -263, 14, 57 * D, 1, 't'], [-14, -341, 12, 57 * D, 1, 't'], [30, -294, 10, 147 * D - PI / 2, 1, 't']
]) row(...r);

const inGround = (x, z) => GROUNDS.some(([p]) => insideRing(x, z, p)), before = hub.keepClear;
hub.keepClear = (x, z) => (z > 1720 && z < 2520 && x < -2025 || z < -3295 && x < -1920 && x > -2110) && inGround(x, z) || !!before?.(x, z);
const obras = { feet, counts, wings: V.length + rows.length };
export { obras };
