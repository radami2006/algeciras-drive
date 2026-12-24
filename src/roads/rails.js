import { elevation } from '../core/terrain.js';
import { segments } from '../core/network.js';

// Railways of the map: the line from Algeciras to Los Barrios and San Roque,
// with its station tracks, those of the port and that of Tangier. Alignments
// from OpenStreetMap (through Overture), except the one of Tangier, which goes
// on from the platforms and is approximate. The ground is not touched: the
// track lies on it, on banks where it dips, on bridges over the roads that
// pass below and in a gallery under the motorway. Levels are estimated.
const { abs, ceil, floor, hypot, max, min } = Math;
const DATA = {
  MAIN: [-831.8, 386, -916.7, 378.6, -947.7, 375.5, -1032.5, 367.9, -1221.1, 347.6, -1309.8, 339.5, -1354.5, 334.3, -1386.6, 331.1, -1542.2, 317.1, -1610.9, 310.6, -1640.2, 306.5, -1691.4, 296.3, -1723.2, 287.7, -1757.2, 277.1, -1802.2, 259.6, -1827.5, 248.2, -1876.9, 222.8, -1927, 192.2, -1951.6, 174.3, -2012.1, 124, -2075.3, 76, -2118.6, 49, -2153.2, 31.7, -2187.3, 20.6, -2219.5, 14.9, -2255.8, 11.4, -2296.4, 13.9, -2340.7, 22.1, -2389.4, 39.6, -2439.2, 64.4, -2518, 109.8, -2556.4, 128.9, -2574.4, 137.3, -2593.3, 145.2, -2610.5, 151.5, -2632.8, 158.6, -2659.2, 164.4, -2685.2, 167.7, -2729.2, 171.1, -2747.8, 170.2, -2764, 168.9, -2809.6, 160.4, -2860.2, 144.4, -2910.4, 116.6, -2962.2, 77.3, -2986.5, 49.6, -3000.8, 31.2, -3022.7, 0.6, -3034, -20.4, -3051.6, -57.6, -3060.1, -87.7, -3067.1, -116.4, -3070.1, -136.4, -3071.6, -155.6, -3071.2, -194.8, -3068.8, -224.3, -3064.2, -253.4, -3056.8, -281.9, -3022.4, -367.4, -2980.7, -466.4, -2940.1, -565, -2924.4, -618.8, -2918.5, -667.3, -2919, -718, -2922.7, -752.2, -2993.1, -1149.9, -3007.7, -1195.3, -3025.5, -1237.7, -3054.1, -1278.4, -3095, -1323.8, -3142.2, -1360, -3197.6, -1400.7, -3214.4, -1412.3, -3245.9, -1437.4, -3270.4, -1459.8, -3287.3, -1477.1, -3322.1, -1520, -3340.7, -1547.9, -3353, -1570.8, -3366.8, -1599.7, -3378.8, -1628.8, -3392.7, -1676.4, -3401.8, -1723.9, -3404.2, -1757.4, -3404.7, -1793.4, -3401.9, -1832.5, -3394.3, -1874.1, -3383.5, -1912.4, -3372.2, -1942.4, -3363.8, -1963.7, -3350.7, -1990.6, -3319.1, -2041.6, -3241, -2166.2, -3218.6, -2216.2, -3203.2, -2270.9, -3192.4, -2327.8, -3167, -2497.3, -3152.6, -2543.8, -3138.8, -2581.9, -3115.9, -2633.4, -3022.7, -2845.4, -2976.1, -2951.9, -2950.7, -3006.4, -2932.8, -3034.6, -2901.2, -3073.6, -2877.5, -3096.5, -2829.4, -3130.4, -2704.7, -3209.1, -2661.9, -3237.9, -2620.7, -3272.7, -2587.9, -3305.5, -2558.1, -3341.5, -2531.1, -3383.3, -2512.6, -3419.2, -2484, -3488.6, -2469.3, -3557.8, -2396.1, -4192.2, -2376.6, -4353.9, -2369.7, -4396.9, -2355, -4456.2, -2331.8, -4510, -2305.7, -4557, -2271.2, -4600.7, -2219.7, -4649.8, -2169.7, -4685.6, -2107.1, -4722.6, -1792.8, -4891.1, -1708.1, -4936.3, -1342.1, -5134, -1316.1, -5147.3, -927.4, -5358.2, -876, -5391.8, -849.1, -5412.8, -823.6, -5434.4, -774, -5484.5, -303.7, -6056.7, -294.2, -6067.7, -90.2, -6314.5, -18.3, -6390.4, 476, -6894.2, 489.8, -6908.6, 912.6, -7335.8, 954.4, -7388.7, 986.2, -7440.2, 1013.1, -7497.1, 1030.9, -7548.3, 1043.9, -7603.4, 1052.4, -7677.2, 1056.3, -7747.1, 1070.8, -8156.1, 1079.1, -8298.7, 1082.9, -8416, 1082.2, -8511.3, 1075, -8554, 1066.5, -8591, 1055.9, -8625.8, 1016.4, -8708.8, 777.6, -9143.3, 615.8, -9435.8],
  YARD: [-107.3, 833.1, -99, 818.3, -80.1, 787.9, -73.7, 779.4, -69.6, 774.5, -59.8, 763.9, -50.4, 755, -36.6, 742.8, -23.5, 733.9, -10, 726.4, 9.4, 718.5, 22.4, 713.9, 34.9, 710.2, 53.7, 707.2, 78.9, 705.2, 88.2, 704.7, 195.9, 701.1, 279.2, 700.2, 299.3, 700.3, 310.6, 701.4, 320.7, 703.1, 332, 705.5, 342, 708.2, 361.4, 714.9, 381.3, 724.2, 403.4, 737.6, 550.1, 836.1, 767, 955.8, 778.9, 960.9, 789.2, 964.5, 802.5, 967.9, 815.7, 970.7, 830.5, 972.7, 844.2, 974, 859.7, 973.4, 875.5, 972.5, 892.6, 969.5, 910.1, 964.9, 929.3, 957.3, 947.1, 948.9, 963.9, 938.8, 979.6, 927.6, 998.6, 909.2, 1013.9, 892.4, 1023.2, 876.6, 1030.6, 863.2, 1039.1, 844.2, 1045.4, 824.5, 1049.7, 800.6, 1051.6, 780.7, 1051.4, 765.3, 1050.3, 735.9, 1026.9, 5.8, 1026.2, -20.7],
  SPUR: [1050.3, 735.9, 1048.9, 720.6, 1044.5, 692.6, 1043.5, 683.5, 1042.8, 673.1, 1024.1, 91.1, 1020.9, -20.2],
  ROQUE1: [915, -8893.3, 888.8, -8932.4, 741.3, -9194.5, 717.8, -9239.5, 612.6, -9425.1, 574.3, -9498.5],
  ROQUE2: [894.4, -8930.8, 873.4, -8975.9, 648.2, -9387.5],
};
const LOOSE = .42, FLUSH = .07, STEP = 4;

function sample(flat) {
  let p = [];
  for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]);
  p = p.flatMap((a, i) => { const b = p[i + 1]; return !b ? [a] : [...(i ? [] : [a]), [a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]] });
  const out = [{ x: p[0][0], z: p[0][1] }];
  let run = 0, next = STEP;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], u = p[i][0] - a, v = p[i][1] - b, d = hypot(u, v);
    while (next <= run + d) { const t = (next - run) / d; out.push({ x: a + u * t, z: b + v * t }); next += STEP }
    run += d
  }
  return out
}
// Where the streets of the map cut a line.
function cuts(pts) {
  const out = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = min(x0, p.x); x1 = max(x1, p.x); z0 = min(z0, p.z); z1 = max(z1, p.z) }
  for (const s of segments) {
    if (s.route.structure || s.route.lane || max(s.x, s.X) < x0 || min(s.x, s.X) > x1 || max(s.z, s.Z) < z0 || min(s.z, s.Z) > z1) continue;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], u = b.x - a.x, v = b.z - a.z, X = s.X - s.x, Z = s.Z - s.z, k = u * Z - v * X;
      if (abs(a.x - (s.x + s.X) / 2) > s.d || abs(a.z - (s.z + s.Z) / 2) > s.d || abs(k) < .001 * s.d * STEP) continue;
      const t = ((s.x - a.x) * Z - (s.z - a.z) * X) / k, f = ((s.x - a.x) * v - (s.z - a.z) * u) / k;
      if (t < 0 || t >= 1 || f < 0 || f >= 1) continue;
      out.push({ s: (i + t) * STEP, x: a.x + u * t, z: a.z + v * t, dx: X / s.d, dz: Z / s.d, road: s, slant: min(3, 1 / max(.34, abs(k) / (s.d * STEP))) })
    }
  }
  return out.sort((a, b) => a.s - b.s)
}
// over: roads crossed by a bridge, [x, z]; tunnels: ranges under ground, by
// distance or [x, z]; level: metres at the start with the rails on the ground;
// flush: rails set in the paving; grade: the steepest slope allowed.
function lay(id, flat, { over = [], tunnels: ranges = [], level = 0, flush = false, grade = .025, start = null, still = false } = {}) {
  const pts = sample(flat), n = pts.length, crossings = [], low = new Array(n), kind = new Array(n).fill(flush ? 'flush' : 'loose');
  for (let i = 0; i < n; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], l = hypot(b.x - a.x, b.z - a.z) || 1, p = pts[i];
    p.dx = (b.x - a.x) / l; p.dz = (b.z - a.z) / l;
    p.g = elevation(p.x, p.z);
    low[i] = max(p.g, elevation(p.x - p.dz * 2.6, p.z + p.dx * 2.6), elevation(p.x + p.dz * 2.6, p.z - p.dx * 2.6)) + (flush ? FLUSH : LOOSE);
    if (low[i] < 1.3 && !flush) { low[i] = 2.6; kind[i] = 'bridge' }
  }
  const place = q => { if (!Array.isArray(q)) return q; let d = Infinity, s = 0; pts.forEach((p, i) => { const e = hypot(p.x - q[0], p.z - q[1]); if (e < d) { d = e; s = i * STEP } }); return s };
  const tunnels = ranges.map(r => r.map(place));
  for (let i = 0; i * STEP < level; i++) { kind[i] = 'crossing'; low[i] = pts[i].g + .1 }
  for (const c of cuts(pts)) {
    const bridge = over.some(([x, z]) => hypot(x - c.x, z - c.z) < 34), half = (c.road.w / 2 + (bridge ? 3.5 : 1)) * c.slant, k = c.s / STEP;
    if (tunnels.some(([a, b]) => c.s > a && c.s < b)) continue;
    for (let i = max(0, floor(k - half / STEP)); i <= min(n - 1, ceil(k + half / STEP)); i++) {
      if (bridge) { kind[i] = 'bridge'; low[i] = max(low[i], elevation(c.x, c.z) + 6.5) }
      else { if (kind[i] === 'loose') kind[i] = 'crossing'; low[i] = max(pts[i].g, low[i] - LOOSE) + FLUSH }
    }
    if (!bridge) crossings.push(c)
  }
  // Two bridges with hardly a gap between them are one.
  for (let i = 1, last = -99; i < n; i++) if (kind[i] === 'bridge') { if (i - last < 9) for (let j = last + 1; j < i; j++) kind[j] = 'bridge'; last = i }
  for (const [a, b] of tunnels) for (let i = ceil(a / STEP); i <= b / STEP; i++) { low[i] = -Infinity; kind[i] = 'tunnel' }
  if (start !== null) low[0] = start;
  const y = low.slice(), G = grade * STEP;
  for (let r = 0; r < 3; r++) {
    for (let i = 1; i < n; i++) y[i] = max(y[i], y[i - 1] - G);
    for (let i = n - 2; i >= 0; i--) y[i] = max(y[i], y[i + 1] - G);
    const m = y.slice(), R = flush ? 2 : 8;
    for (let i = 0; i < n; i++) { let t = 0, w = 0; for (let j = max(0, i - R); j <= min(n - 1, i + R); j++) { t += m[j]; w++ } y[i] = max(low[i], t / w) }
  }
  pts.forEach((p, i) => { p.s = i * STEP; p.y = y[i]; p.kind = kind[i] });
  const length = (n - 1) * STEP;
  return {
    id, pts, crossings, length, flush, tunnels, still,
    // Beyond either end the track goes straight on.
    pose(s, out = {}) {
      const k = max(0, min(n - 1.0001, s / STEP)), i = floor(k), t = k - i, a = pts[i], b = pts[i + 1], e = s < 0 ? s : s > length ? s - length : 0;
      out.dx = (b.x - a.x) / STEP; out.dz = (b.z - a.z) / STEP;
      out.x = a.x + (b.x - a.x) * t + out.dx * e; out.z = a.z + (b.z - a.z) * t + out.dz * e; out.y = a.y + (b.y - a.y) * t;
      return out
    },
    nearest(x, z) { let d = Infinity, s = 0; for (const p of pts) { const q = hypot(p.x - x, p.z - z); if (q < d) { d = q; s = p.s } } return { s, d } }
  }
}
// At Algeciras it starts on the northern track of districts/estacionhospital.js
// and runs with it to the single line, 410 m to the west.
const yardTrack = Array.from({ length: 42 }, (_, i) => { const s = i * 10, t = max(0, min(1, (s - 200) / 120)), w = -9 + 21 * t * t * (3 - 2 * t); return [-833 - .9928 * s - .1197 * w, 380 - .1197 * s + .9928 * w] }).flat();
const main = lay('main', [...yardTrack, ...DATA.MAIN.slice(DATA.MAIN.findIndex((v, i) => i % 2 === 0 && v < -1300))], {
  over: [[-2601, 148], [-2621, 155], [-2892, -3082], [-1982, -4789], [-1967, -4797], [-299, -6061], [483, -6901]],
  tunnels: [[[-2141, 42], [-2211, 14]]], level: 204, grade: .03
});
// Tracks where nothing runs: their crossings share the barriers beside them.
const siding = (id, o) => lay(id, DATA[id], { still: true, ...o });
const yard = lay('yard', DATA.YARD, { flush: true });
const lines = [main, yard, siding('SPUR', { flush: true }), siding('ROQUE1'), siding('ROQUE2')];
// Tangier: straight on from the platforms of tangerville.js to a tunnel in the
// hill; a second track joins it from the platform beside.
const o = [3718, 17714], L = hypot(204, 354), u = 204 / L, v = 354 / L, P = (t, s) => [o[0] + u * t + v * s, o[1] + v * t - u * s];
const tangier = lay('tangier', [...P(6, 23.2), ...P(330, 23.2), ...P(1300, 23.2)], { grade: .03, tunnels: [[1204, 1300]] });
lines.push(tangier, lay('tangier2', [...P(330, 13), ...P(400, 13.4), ...P(470, 17), ...P(540, 21.5), ...P(610, 23.2)], { grade: .03, still: true }));

export { lines, main, tangier, yard };
