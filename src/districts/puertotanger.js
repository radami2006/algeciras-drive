import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, routes, sin } from '../core/network.js';
import { floorObstacle, insideBuilding, solidBox, solidCircle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { palm } from '../scene/vegetation.js';
import { T, add, box, cover, cylinder, mesh, quad, scene, tri } from '../scene/world.js';
import { yardFinish } from './puertovivo.js';
import { QUAY, pave, roadGap, wet } from './tangersuelo.js';
import { board, clear, glazing, hall, lattice, lettering, publish, site } from './tangerkit.js';

// The harbour of Tangier Ville: the passenger terminal, the two marinas with
// their pontoons, the fishing boats and the lights of the moles. Lines from
// OpenStreetMap (© its contributors, ODbL); heights and fronts approximate.
//   https://lematin.ma (opening of Tanja Marina Bay, 2018)
//   https://ibiblio.org/lighthouse/marnw.htm (mole light)
const rnd = (a, b = 0) => { const s = sin(a * 91.345 + b * 47.853) * 43758.5453; return s - floor(s) };

// ---- the passenger terminal ----
const GLASS = glazing(), LATTICE = lattice();
const NECK = [1952.9, 15540.7, 1989.5, 15575.1, 2001.4, 15616.4, 2028.6, 15608.8, 1975.3, 15522.7];
const DRUM = [2014.3, 15667.3, 2026.8, 15666.9, 2042.5, 15659.8, 2045.9, 15648.4, 2042.9, 15634.4, 2038.9, 15621.8, 2028.6, 15608.8, 2001.4, 15616.4, 1999.4, 15635.8, 1999.9, 15645.5, 2004.5, 15652.4, 2008.6, 15662.9];
clear((x, z) => hypot(x - 1989, z - 15572) < 12 || hypot(x - 2021, z - 15643) < 6);
{
  hall(NECK, QUAY, 10.5, { uv: GLASS, alt: LATTICE, bay: 8, storey: 4.6 });
  const sides = hall(DRUM, QUAY, 15, { uv: GLASS, alt: GLASS, bay: 6, storey: 6.6, over: 2.6, crown: 1.4 });
  const name = lettering('GARE MARITIME', 'المحطة البحرية', '#f4f3ee', '#1d4f6b', '#f4f3ee', '800', 'Verdana, sans-serif'), port = lettering('TANGER VILLE', 'طنجة المدينة', '#f4f3ee', '#1d4f6b', '#f4f3ee', '800', 'Verdana, sans-serif');
  // One name towards the city, another towards the ships.
  for (const [dx, dz, uv] of [[-1, .1, name], [.8, .6, port], [-.1, 1, name]]) {
    const e = sides.reduce((a, b) => b.nx * dx + b.nz * dz - (b.d < 9 ? .3 : 0) > a.nx * dx + a.nz * dz - (a.d < 9 ? .3 : 0) ? b : a);
    board(uv, e, QUAY, min(11, e.d), 7.6, e.d / 2, .5, 1500, .7)
  }
}

// ---- pontoons ----
const FINGERS = [[2673, 16188, 2686, 16205],
  [2648, 16206, 2661, 16223],
  [2120, 16509, 2171, 16582],
  [2142, 16494, 2194, 16566],
  [2163, 16478, 2216, 16549],
  [2185, 16462, 2238, 16533],
  [2206, 16446, 2259, 16518],
  [2228, 16430, 2280, 16502],
  [2256, 16410, 2309, 16481],
  [2286, 16387, 2339, 16459],
  [2316, 16365, 2368, 16437],
  [2350, 16340, 2403, 16411],
  [2392, 16310, 2445, 16381],
  [2448, 16273, 2499, 16341],
  [2517, 16222, 2568, 16291],
  [2730, 16170, 2770, 16256],
  [2627, 16222, 2605, 16192],
  [2526, 16156, 2558, 16133],
  [2511, 16136, 2543, 16113],
  [2497, 16116, 2529, 16093],
  [2482, 16096, 2514, 16073],
  [2572, 16100, 2544, 16061],
  [2600, 16079, 2571, 16041],
  [2660, 16079, 2611, 16012],
  [2692, 16028, 2656, 15979],
  [2097, 16479, 2052, 16415],
  [2134, 16452, 2088, 16389],
  [2169, 16427, 2124, 16363],
  [2184, 16318, 2231, 16378],
  [2317, 16221, 2364, 16286],
  [2244, 16274, 2288, 16336],
  [2402, 16159, 2446, 16221],
  [2695, 15950, 2731, 15999]];
const MAINS = [[2226, 16287, 2420, 16146], [2184, 16318, 2043, 16422], [2519, 16079, 2695, 15950], [2614, 16231, 2707, 16163], [2514, 16073, 2558, 16133], [2673, 15966, 2661, 15950], [2649, 15984, 2637, 15968], [2579, 16035, 2567, 16019], [2519, 16079, 2505, 16060], [2226, 16287, 2214, 16271], [2131, 16356, 2119, 16340], [2420, 16146, 2408, 16130], [2673, 16188, 2650, 16156]];
const DECK = .62;
function pontoon([x, z, X, Z], w) {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, p = (t, o, y) => [x + u * t - v * o, y, z + v * t + u * o], h = w / 2;
  const n = max(1, Math.round(l / 12));
  for (let k = 0; k < n; k++) quad(p(l * k / n, -h, DECK), p(l * (k + 1) / n, -h, DECK), p(l * (k + 1) / n, h, DECK), p(l * k / n, h, DECK), k % 2 ? 0xb39a78 : 0xbda686);
  for (const s of [-h, h]) quad(p(0, s, -.3), p(l, s, -.3), p(l, s, DECK), p(0, s, DECK), 0xd6d4cb, .8);
  for (const t of [0, l]) quad(p(t, -h, -.3), p(t, h, -.3), p(t, h, DECK), p(t, -h, DECK), 0xd6d4cb, .7);
  // Piles that hold it, and the posts with water and light.
  for (let t = 5; t < l; t += 16) { const q = p(t, h + .15); cylinder(q[0], q[2], -3, .17, 5.4, 0x4c555a, low ? 5 : 7) }
  if (!lite) for (let t = 9; t < l; t += 12) { const q = p(t, -h + .25); box(q[0], DECK, q[2], .22, .95, .22, 0xf0eee6, 0); box(q[0], DECK + .95, q[2], .24, .14, .24, 0x2f7fa0, 0) }
  floorObstacle([p(0, -h), p(l, -h), p(l, h), p(0, h)].flatMap(q => [q[0], q[2]]), DECK).fill = true
}
for (const f of FINGERS) pontoon(f, 2.2);
for (const f of MAINS) pontoon(f, 3);

publish();

// ---- boats ----
function hull(l, w, h, c, line, deck = 0xe9e2d0) {
  const S = [[l / 2, .84, .92], [l * .1, 1, .94], [-l * .25, .84, 1.02], [-l * .42, .42, 1.12], [-l / 2, .03, 1.18]];
  for (let i = 1; i < S.length; i++) {
    const [a, b, d] = S[i - 1], [A, B, D] = S[i];
    for (const s of [-1, 1]) {
      const p = (z, k, y) => [s * w / 2 * k, y, z];
      quad(p(a, b * .72, -.35), p(A, B * .6, -.35), p(A, B * .97, D * h - .22), p(a, b * .97, d * h - .22), c, s > 0 ? .98 : .86);
      quad(p(a, b * .97, d * h - .22), p(A, B * .97, D * h - .22), p(A, B, D * h), p(a, b, d * h), line, 1)
    }
    quad([-w / 2 * b, d * h, a], [w / 2 * b, d * h, a], [w / 2 * B, D * h, A], [-w / 2 * B, D * h, A], deck, 1.05)
  }
  quad([-w * .3, -.35, l / 2], [w * .3, -.35, l / 2], [w * .42, h * .92, l / 2], [-w * .42, h * .92, l / 2], c, .8)
}
const MODELS = [
  // Motor cruiser, ketch-rigged yacht, sloop, open launch, fishing boat.
  [11, 3.6, () => { hull(11, 3.6, 1.5, 0xf7f7f4, 0x24435c); box(0, 1.4, .6, 2.7, 1.05, 5.4, 0x33505f); box(0, 2.45, .9, 3, .22, 5.8, 0xf7f7f4); box(0, 1.4, -2.6, 2.1, .5, 1.9, 0xf7f7f4); box(0, 2.67, .5, 2, .55, 2, 0xe9e6dc); box(0, 2.67, 2.6, .12, 1.3, .12, 0xf7f7f4) }],
  [14, 4.1, () => { hull(14, 4.1, 1.6, 0x233f5c, 0xf2efe4, 0xc9a673); box(0, 1.55, .2, 2.4, .6, 6, 0xf6f5f0); box(0, 1.75, .2, 2.44, .22, 5.2, 0x2d3f49); cylinder(0, -1.4, 1.5, .1, 17, 0xe2e6e6, 5); box(0, 2.75, 1.5, .28, .32, 5.6, 0xe9e2cd); for (const s of [-1, 1]) tri([0, 18, -1.4], [0, 1.6, -6.9], [s * .04, 1.6, -6.9], 0xd5d9d9) }],
  [10, 3.2, () => { hull(10, 3.2, 1.25, 0xf7f7f4, 0xa33a2e, 0xd8c39c); box(0, 1.2, -.2, 1.8, .5, 3.6, 0xf6f5f0); box(0, 1.35, -.2, 1.84, .18, 3, 0x2d3f49); cylinder(0, -1.1, 1.1, .08, 13, 0xe2e6e6, 5); box(0, 2.2, 1.1, .24, .28, 4.2, 0x27508a) }],
  [6.4, 2.4, () => { hull(6.4, 2.4, .95, 0xf7f7f4, 0x2f7f8f); box(0, .9, .1, 1.2, .8, 1.2, 0x7b8a90); box(0, .5, 2.9, .4, 1.1, .5, 0x24292c) }],
  [9, 3.1, () => { hull(9, 3.1, 1.5, 0x2f6fa6, 0xf0ede2, 0xb98f5e); box(0, 1.4, 2, 1.8, 1.9, 1.9, 0xf0ede2); box(0, 2.4, 1.98, 1.86, .5, 1.5, 0x2c3a41); box(0, 3.3, 2, 2.1, .14, 2.2, 0x2f6fa6); cylinder(0, -1.6, 1.3, .07, 4.2, 0xd8d2c2, 5); box(-.5, 1.4, -.2, 1.1, .45, 1.3, 0xd98a34); box(.6, 1.4, .2, .8, .3, .9, 0x3f7f6a) }]
];
const slips = MODELS.map(() => []), share = lite ? .35 : low ? .55 : .82;
const afloat = (x, z, a, l, w) => [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [-.7, .7]].every(([u, v]) => wet(x + u * w * .7 * cos(a) + v * (l / 2 + 1) * sin(a), z + u * w * .7 * sin(a) - v * (l / 2 + 1) * cos(a)));
FINGERS.forEach(([x, z, X, Z], i) => {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l;
  // Room up to the next pontoon decides the length of the boats.
  const gap = FINGERS.reduce((m, f, j) => j === i ? m : min(m, Math.abs(((f[0] + f[2] - x - X) * -v + (f[1] + f[3] - z - Z) * u) / 2) + (hypot(f[0] - x, f[1] - z) > 110 ? 99 : 0) || 99), 99);
  for (const s of [-1, 1]) for (let t = 4; t < l - 2;) {
    const r = rnd(x + t, z + s), pool = gap > 32 ? [1, 0, 2, 1] : gap > 25 ? [2, 0, 2, 3] : [3], m = pool[floor(r * pool.length)], [L, W] = MODELS[m];
    if (t + W > l) break;
    const o = s * (1.7 + L / 2), q = t + W / 2, px = x + u * q - v * o, pz = z + v * q + u * o, a = atan2(-v * s, -u * s);
    if (rnd(t, i * 3 + s) < share && afloat(px, pz, a, L, W)) { slips[m].push([px, pz, a]); solidBox(px, pz, W * .9, L * .92, a, 'guardrail') }
    t += W + 1.1
  }
});
// Fishing boats, side by side at the inner basin and behind the west mole.
for (const [x, z, dx, dz, n, a] of [[1742, 15812, 4.2, 0, 9, 0], [1870, 15912, 0, 4.2, 9, PI / 2], [1762, 16094, 4.2, 0, 9, 0]])
  for (let i = 0; i < n; i++) {
    const X = x + dx * i, Z = z + dz * i;
    if (rnd(X, Z) < .85 && hypot(X - 1850, Z - 15850) > 24 && afloat(X, Z, a, 8, 2.6)) { slips[4].push([X, Z, a]); solidBox(X, Z, 2.8, 8.4, a, 'guardrail') }
  }
const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), tint = new T.Color(), ONE = new T.Vector3(1, 1, 1);
MODELS.forEach(([, , draw], i) => {
  if (!slips[i].length) return;
  draw();
  const g = mesh(yardFinish).geometry, fleet = new T.InstancedMesh(g, yardFinish, slips[i].length);
  slips[i].forEach(([x, z, a], n) => {
    fleet.setMatrixAt(n, M.compose(new T.Vector3(x, -.05 + .06 * rnd(z, x), z), Q.setFromAxisAngle(UP, -a), ONE));
    const k = .9 + .1 * rnd(x, z);
    fleet.setColorAt(n, i === 4 ? tint.setHex([0xffffff, 0xcfe8d2, 0xffe3c4, 0xe6f0ff][n % 4]) : tint.setRGB(k, k, k * .98))
  });
  fleet.computeBoundingSphere();
  fleet.layers.enable(1);
  scene.add(fleet)
});

// ---- the moles ----
// Square lattice tower in red and white bands at the end of the great mole.
{
  const x = 3034, z = 15408, y = max(QUAY, elevation(x, z)), H = 15;
  box(x, y, z, 5, 1, 5, 0xd6d1c4);
  for (let k = 0; k < 5; k++) {
    const a = 1.7 - k * .2, b = 1.7 - (k + 1) * .2, Y = y + 1 + k * 2.8, W = Y + 2.8, c = k % 2 ? 0xf3f1ea : 0xb5302a;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      quad([x + i * a - .12, Y, z + j * a], [x + i * a + .12, Y, z + j * a], [x + i * b + .12, W, z + j * b], [x + i * b - .12, W, z + j * b], c);
      quad([x + i * a, Y, z + j * a - .12], [x + i * a, Y, z + j * a + .12], [x + i * b, W, z + j * b + .12], [x + i * b, W, z + j * b - .12], c, .85);
      const [I, J] = [-j, i];
      quad([x + i * a, Y, z + j * a], [x + i * a, Y + .16, z + j * a], [x + I * b, W, z + J * b], [x + I * b, W - .16, z + J * b], c, .9)
    }
  }
  box(x, y + H, z, 2.4, .25, 2.4, 0xb5302a); cylinder(x, z, y + H + .25, .5, 1.1, 0xf8d0c0, 8); box(x, y + H + 1.35, z, 1.3, .2, 1.3, 0xb5302a);
  solidBox(x, z, 5, 5, 0)
}
for (const [x, z, c] of [[2882, 16246, 0x2c8a4e], [2754, 16240, 0xb5302a], [2215, 15842, 0x2c8a4e]]) {
  const y = max(QUAY, elevation(x, z));
  cylinder(x, z, y, 1, .5, 0xd6d1c4, 10); cylinder(x, z, y + .5, .42, 5, c, 9); box(x, y + 5.5, z, 1.3, .12, 1.3, 0xf3f1ea); cylinder(x, z, y + 5.6, .3, .7, 0xf3f1ea, 8);
  solidCircle(x, z, .6)
}
publish();

// ---- the open ground ----
// Car park, planted islands and palms along the drives of the port.
{
  const bays = new Path2D(), box2 = [1790, 15590, 1990, 15790];
  const row = (x, z, a, n) => { const u = cos(a), v = sin(a); for (let i = 0; i <= n; i++) { const X = x + u * i * 2.6, Z = z + v * i * 2.6; if (roadGap(X, Z) < 6) continue; bays.moveTo(X, Z); bays.lineTo(X - v * 5, Z + u * 5); bays.lineTo(X - v * 5 + u * .16, Z + u * 5 + v * .16); bays.lineTo(X + u * .16, Z + v * .16); bays.closePath() } };
  for (let k = 0; k < 4; k++) row(1885, 15700 + k * 19, -.02, 40);
  cover(...box2, 'zones', { path: bays, color: '#e4e2d6', edge: 0 });
  // Paving in front of the terminal and round the basin of the marina.
  pave([1965, 15660, 1996, 15655, 2003, 15672, 2046, 15668, 2056, 15640, 2070, 15640, 2070, 15690, 1968, 15690], '#cbbfa8');
  pave([1905, 15592, 1950, 15560, 1984, 15584, 1994, 15650, 1965, 15652, 1930, 15640], '#7f9a5c');
  pave([1770, 16345, 1990, 16260, 2300, 16040, 2520, 15905, 2530, 15925, 2310, 16075, 2000, 16292, 1775, 16372], '#7f9a5c');
  pave([2055, 16395, 2675, 15945, 2660, 15925, 2040, 16372], '#cbbfa8')
}
for (const route of routes) {
  const o = route.parts[0];
  if (!o || route.structure || o.x < 1725 || o.x > 2760 || o.z < 15500 || o.z > 16640 || route.length < 40 || o.z > 16400 && o.x < 2140 && o.z > 16500) continue;
  for (const s of route.parts) for (let t = 9 - s.start % 18; t < s.d; t += 18) {
    if (t < 0) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
    for (const q of [-1, 1]) {
      const x = s.x + u * t - v * q * (s.w / 2 + 2.6), z = s.z + v * t + u * q * (s.w / 2 + 2.6);
      if (roadGap(x, z) < 1.6 || wet(x, z) || wet(x + 3, z) || wet(x - 3, z) || wet(x, z + 3) || wet(x, z - 3) || insideBuilding(x, z, 3) || hypot(x - 2147, z - 15612) < 90) continue;
      add(x, z, () => palm(x, z, 8 + 2.5 * rnd(x, z)));
      solidCircle(x, z, .3)
    }
  }
}

// ---- quayside ----
// Lamps along the pontoons, and boxes and nets on the quay of the fishermen.
hub.tangerLamp = (x, z, a, tone = 0xf2f2ee) => {
  const y = elevation(x, z), u = cos(a), v = sin(a);
  site(x, z, detail => {
    cylinder(x, z, y, .1, 7, tone, detail ? 7 : 4);
    for (const s of [-1, 1]) { box(x + u * s * .7, y + 6.7, z + v * s * .7, 1.5, .09, .1, tone, a); box(x + u * s * 1.5, y + 6.62, z + v * s * 1.5, .75, .12, .3, 0xf7e9bf, a) }
    if (detail) cylinder(x, z, y, .2, .6, 0x2f6d8c, 8)
  });
  solidCircle(x, z, .16)
};
for (const [x, z, X, Z] of [[2040, 16410, 2690, 15935], [2160, 16606, 2735, 16185]]) {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, s = z > 16500 ? 1 : -1;
  for (let t = 14; t < l; t += 34) { const px = x + u * t - v * s * 4 * -1, pz = z + v * t + u * s * 4 * -1; if (!wet(px, pz)) hub.tangerLamp(px, pz, atan2(v, u) + PI / 2) }
}
for (let i = 0; i < 16; i++) {
  const x = 1744 + i * 7.6, z = 15797 - 2 * rnd(i, 3), y = QUAY + .14;
  if (wet(x, z - 1) || hypot(x - 1850, z - 15850) < 20) continue;
  site(x, z, detail => {
    if (i % 3) for (let k = 0; k < (detail ? 5 : 2); k++) box(x + (k % 3) * .75, y + floor(k / 3) * .32, z, .7, .3, .45, [0x2f7fa0, 0xd98a34, 0xe9e6dc][(i + k) % 3], .1 * k);
    else for (let k = 0; k < 5; k++) { const a = k * 2 * PI / 5, b = a + 2 * PI / 5; tri([x, y + .7, z], [x + 1.4 * cos(a), y, z + 1.1 * sin(a)], [x + 1.4 * cos(b), y, z + 1.1 * sin(b)], k % 2 ? 0x3f7f6a : 0x4d8f78, .9 + .05 * k) }
  });
  solidBox(x + .5, z, 2.2, 1, 0, 'guardrail')
}
