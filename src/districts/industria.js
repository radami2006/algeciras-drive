import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, bayTanks, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { landBase } from '../scene/landcover.js';
import { box, quad } from '../scene/world.js';
import { armour } from '../scene/seawall.js';
import { beam, block, face, raiseField, tube } from '../scene/monument.js';
import { blockedAt } from '../scene/vegetation.js';
import { inBay, luck, open, paint, pathOf, roadGap, site } from './campo.js';
import { models } from './campohitos.js';

// Heavy industry at the head of the bay: the Gibraltar-San Roque refinery and
// its pier, the chemical works of Guadarranque, the combined-cycle plants and
// the coal station of Los Barrios. Outlines of tanks, sheds, pipe corridors
// and the pier come from OpenStreetMap; the process blocks, rows of coolers,
// spheres and chimneys were placed over the PNOA orthophoto. No source gave
// heights, so those, the flare and the single vessels are approximate.
// One mesh, drawn at any distance, holds the bodies; cells add what is only
// seen from the street.
const SITES = [[2990,-5879,2973,-5862,2918,-5850,2887,-5819,2878,-5773,2886,-5746,2900,-5727,2932,-5707,2979,-5701,3013,-5667,3047,-5655,3095,-5662,3133,-5661,3163,-5684,3188,-5685,3204,-5671,3214,-5633,3230,-5609,3250,-5595,3278,-5586,3309,-5590,3351,-5612,3390,-5604,3431,-5616,3477,-5611,3494,-5620,3519,-5649,3563,-5659,3575,-5678,3571,-5745,3600,-5790,3620,-5800,3668,-5800,3688,-5790,3702,-5769,3706,-5728,3722,-5699,3837,-5711,3853,-5705,3866,-5688,3956,-5699,3975,-5708,4002,-5704,4020,-5710,4030,-5730,4022,-5810,4032,-5826,4051,-5834,4103,-5825,4128,-5799,4144,-5794,4193,-5808,4222,-5832,4265,-5832,4289,-5842,4309,-5842,4331,-5826,4346,-5775,4434,-5775,4463,-5764,4493,-5775,4520,-5761,4560,-5760,4599,-5748,4678,-5768,4694,-5802,4699,-5835,4734,-5859,4757,-5910,4756,-5930,4732,-5964,4752,-6026,4748,-6040,4726,-6067,4733,-6097,4757,-6117,4779,-6118,4840,-6056,4860,-6050,4900,-6079,4905,-6120,4880,-6146,4834,-6173,4833,-6191,4842,-6199,4838,-6213,4811,-6246,4797,-6252,4770,-6250,4736,-6265,4727,-6282,4727,-6322,4701,-6354,4672,-6372,4662,-6385,4662,-6442,4687,-6471,4711,-6526,4706,-6565,4717,-6590,4723,-6628,4714,-6649,4641,-6682,4620,-6699,4577,-6697,4553,-6710,4526,-6714,4500,-6736,4478,-6734,4463,-6722,4458,-6708,4477,-6667,4471,-6626,4507,-6575,4509,-6554,4487,-6524,4473,-6492,4449,-6478,4427,-6478,4409,-6495,4404,-6527,4388,-6553,4387,-6583,4358,-6633,4336,-6645,4312,-6671,4274,-6670,4246,-6687,4132,-6718,4116,-6731,4097,-6762,4042,-6788,4022,-6791,3992,-6782,3974,-6788,3964,-6799,3957,-6822,3984,-6875,3978,-6914,3960,-6933,3928,-6945,3904,-6963,3871,-6969,3839,-6954,3823,-6925,3825,-6845,3841,-6804,3831,-6771,3731,-6732,3690,-6727,3672,-6713,3649,-6673,3594,-6668,3565,-6646,3556,-6611,3570,-6565,3556,-6530,3557,-6493,3547,-6477,3494,-6457,3461,-6408,3423,-6402,3398,-6413,3381,-6459,3349,-6496,3304,-6484,3275,-6461,3256,-6419,3219,-6392,3196,-6339,3143,-6322,3119,-6303,3105,-6272,3102,-6225,3052,-6183,3049,-6156,3038,-6136,3052,-6088,3046,-6046,3034,-6032,2998,-6012,2982,-5984,2980,-5951,2997,-5909],[3888,-8267,3697,-8197,3690,-8172,3719,-8101,3745,-8095,3924,-8164,3931,-8177,3930,-8192,3906,-8254],[3433,-6743,3445,-6684,3457,-6671,3472,-6667,3493,-6676,3548,-6723,3579,-6733,3598,-6753,3597,-6790,3615,-6826,3615,-6845,3606,-6864,3576,-6881,3542,-6871,3528,-6852,3518,-6807,3441,-6759],[2275,-8012,2288,-7974,2324,-7919,2327,-7855,2353,-7821,2351,-7802,2330,-7764,2338,-7727,2449,-7606,2468,-7602,2509,-7621,2528,-7621,2545,-7607,2557,-7571,2550,-7550,2528,-7538,2310,-7535,2310,-7391,2302,-7259,2310,-7165,2301,-7070,2310,-7042,2310,-6887,2551,-6883,2557,-7524,2575,-7542,2618,-7550,2644,-7598,2705,-7626,2724,-7644,2762,-7712,2763,-7754,2805,-7791,2823,-7828,2826,-7870,2874,-7929,2878,-7975,2912,-8004,2923,-8033,2926,-8070,2972,-8100,2982,-8133,3013,-8165,3016,-8210,3029,-8225,3060,-8240,3065,-8265,3055,-8284,3038,-8291,3017,-8285,2994,-8268,2970,-8268,2955,-8279,2933,-8317,2906,-8324,2845,-8299,2814,-8309,2786,-8305,2759,-8312,2697,-8291,2653,-8308,2580,-8286,2551,-8287,2506,-8269,2485,-8281,2464,-8318,2440,-8323,2421,-8313,2372,-8254,2334,-8140,2285,-8109,2281,-8077,2260,-8043,2264,-8025],[2721,-7113,2693,-7130,2653,-7070,2653,-7044,2675,-7022,2685,-6998,2706,-6979,2721,-6975,2760,-6979,2803,-6951,2821,-6951,2839,-6960,2941,-7076,2939,-7094,2920,-7112,2894,-7120,2862,-7144,2816,-7141,2789,-7171,2742,-7115],[2312,-6336,2327,-6234,2335,-6222,2351,-6217,2464,-6237,2505,-6311,2526,-6324,2550,-6322,2563,-6314,2579,-6269,2597,-6256,2659,-6268,2718,-6295,2737,-6326,2768,-6346,2774,-6399,2790,-6419,2823,-6440,2836,-6475,2827,-6505,2788,-6554,2769,-6567,2738,-6574,2724,-6587,2719,-6699,2619,-6702,2603,-6717,2593,-6749,2575,-6767,2561,-6771,2543,-6765,2479,-6703,2401,-6699,2399,-6635,2378,-6600,2381,-6564,2373,-6551,2345,-6531,2341,-6487,2330,-6469,2330,-6385],[1674,-5632,1686,-5601,1713,-5589,1736,-5595,1769,-5616,1801,-5612,1836,-5620,2008,-5621,2010,-5846,1988,-5906,1702,-5909,1700,-5712,1694,-5697,1668,-5667],[1762,-7659,1749,-7588,1755,-7562,1777,-7542,1807,-7541,1837,-7561,1948,-7602,1963,-7625,1967,-7685,1951,-7708,1926,-7716,1832,-7681,1789,-7682],
  // Quays of the steelworks and the power station, and the yard of Campamento.
  [1375,-5440,1700,-5560,1760,-5560,1990,-5500,2180,-5560,2325,-5450,2325,-4775,1360,-4775],[5112,-4935,5440,-4930,5690,-4905,5690,-4605,5050,-4605]];
const STEEL = 0x9ba1a0, PALE = 0xc9ccc8, CREAM = 0xe9e5d8, GREY = 0x959c9b, PIPES = [0xc3c6c1, 0xa8adab, 0xb9a27a, 0x8d9694, 0xd8d6cb, 0x9b6a4a];
const inside = (x, z) => SITES.some(p => insideRing(x, z, p));
const ground = (x, z) => elevation(x, z) - .4;
// The refinery is laid out a little off the compass.
const TILT = -.115, U = [cos(TILT), sin(TILT)], V = [-sin(TILT), cos(TILT)];

// ---------------------------------------------------------------------- ground
for (const p of SITES) {
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 2) b = [min(b[0], p[i]), min(b[1], p[i + 1]), max(b[2], p[i]), max(b[3], p[i + 1])];
  const path = pathOf(p);
  paint(b, 1, c => { c.fillStyle = '#8b8981'; c.fill(path) })
}
// A bund and a ring of clean gravel round each tank.
for (const [x, z, r] of bayTanks) paint([x - r - 14, z - r - 14, x + r + 14, z + r + 14], 2, c => {
  const R = r + 9; c.lineWidth = 1.1; c.strokeStyle = '#6f6d66'; c.fillStyle = '#9b9990'; c.beginPath(); c.arc(x, z, R, 0, 2 * PI); c.fill(); c.stroke();
  c.fillStyle = '#7b786f'; c.beginPath(); c.arc(x, z, r + 1.4, 0, 2 * PI); c.fill()
});
// Yards of the sheds.
for (const [, p, style] of buildings) {
  if (style !== 3 || !inBay(p[0], p[1])) continue;
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 2) b = [min(b[0], p[i]), min(b[1], p[i + 1]), max(b[2], p[i]), max(b[3], p[i + 1])];
  const path = pathOf(p);
  paint([b[0] - 11, b[1] - 11, b[2] + 11, b[3] + 11], 1, c => { c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = '#8b8981'; c.stroke(path) })
}

// ---------------------------------------------------------------------- pieces
const rail = (x, y, z, r, detail) => { // guard rail round a platform
  if (!detail || low) return;
  const n = max(8, Math.round(r * 1.2));
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n, b = a + 2 * PI / n, A = [x + r * cos(a), z + r * sin(a)], B = [x + r * cos(b), z + r * sin(b)];
    for (const h of [.55, 1.05]) quad([A[0], y + h, A[1]], [B[0], y + h, B[1]], [B[0], y + h + .06, B[1]], [A[0], y + h + .06, A[1]], 0xd8c35a);
    quad([A[0], y, A[1]], [A[0] + .06, y, A[1] + .06], [A[0] + .06, y + 1.1, A[1] + .06], [A[0], y + 1.1, A[1]], 0xd8c35a)
  }
};
const lampAt = (x, y, z) => block(x, y, z, .5, .4, .5, 0xffdc9a, 0, 1);
const red = (x, y, z) => block(x, y, z, .8, .8, .8, 0xff3a22, 0, 1);
function pipe(a, b, r, c) { // six-sided, any direction
  const d = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, w = b.map((v, i) => (v - a[i]) / d), h = hypot(w[0], w[2]);
  const s = h > .01 ? [w[2] / h, 0, -w[0] / h] : [1, 0, 0], t = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]];
  const at = (p, i) => { const q = i * PI / 3; return p.map((v, k) => v + r * (cos(q) * s[k] + sin(q) * t[k])) };
  for (let i = 0; i < 6; i++) face([at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], c)
}
function drum(a, b, r, c) { // horizontal vessel with dished ends on two saddles
  const n = 10, d = hypot(b[0] - a[0], b[2] - a[2]), u = (b[0] - a[0]) / d, v = (b[2] - a[2]) / d;
  const at = (s, q, i) => { const w = i * 2 * PI / n; return [a[0] + u * s - v * q * cos(w), a[1] + q * sin(w), a[2] + v * s + u * q * cos(w)] };
  for (const [s, q, S, Q] of [[-r * .5, r * .5, 0, r], [0, r, d, r], [d, r, d + r * .5, r * .5]]) for (let i = 0; i < n; i++) face([at(s, q, i), at(s, q, i + 1), at(S, Q, i + 1), at(S, Q, i)], c);
  for (const s of [-r * .5, d + r * .5]) face(Array.from({ length: n }, (_, i) => at(s, r * .5, i)), c);
  for (const s of [d * .2, d * .8]) block(a[0] + u * s, ground(a[0], a[2]), a[2] + v * s, .8, a[1] - ground(a[0], a[2]), r * 1.5, 0xa9a69b, atan2(v, u))
}
function column(x, z, r, h, c) {
  const y = ground(x, z), n = r > 1.6 ? 12 : 8;
  tube(x, y, z, r * 1.12, r * 1.05, 3, 0xa9a69b, n); tube(x, y + 3, z, r, r, h - 3 - r * .7, c, n); tube(x, y + h - r * .7, z, r, r * .45, r * .7, c, n);
  const step = max(6, h / 5), a = luck(x, z) * 6;
  for (let k = step; k < h - 2; k += step) { tube(x, y + k, z, r + 1.05, r + 1.05, .16, GREY, n); if (floor(k) % 2 || !low) lampAt(x + (r + 1) * cos(a), y + k + 1.4, z + (r + 1) * sin(a)) }
  pipe([x + (r + .5) * cos(a + 2), y + 2, z + (r + .5) * sin(a + 2)], [x + (r + .5) * cos(a + 2), y + h + .6, z + (r + .5) * sin(a + 2)], .22 + r * .06, PALE);
  pipe([x + (r + .5) * cos(a + 2), y + h + .6, z + (r + .5) * sin(a + 2)], [x, y + h - .2, z], .22 + r * .06, PALE);
  if (h > 38) red(x, y + h, z);
  solidCircle(x, z, r * 1.1, 'wall');
  site(x, z, detail => {
    for (let k = step; k < h - 2; k += step) rail(x, y + k + .16, z, r + 1, detail);
    if (detail) { const X = x + (r + .35) * cos(a), Z = z + (r + .35) * sin(a); for (const s of [-.25, .25]) box(X - s * sin(a), y, Z + s * cos(a), .06, h - 1, .06, 0xd8c35a); if (!low) for (let k = .6; k < h - 1; k += .9) box(X, y + k, Z, .05, .05, .5, 0xd8c35a, a) }
  })
}
function chimney(x, z, r, h, bands = 0, c = 0xc9c5ba) {
  const y = ground(x, z), n = 14, m = 8, R = t => r * (1 - .42 * t);
  for (let k = 0; k < m; k++) tube(x, y + h * k / m, z, R(k / m), R((k + 1) / m), h / m, bands && k > m - 4 ? k % 2 ? 0xb8402f : 0xe9e6dc : c, n, 0x2f2d2b);
  for (const t of h > 60 ? [.5, .97] : [.9]) { tube(x, y + h * t, z, R(t) + 1.1, R(t) + 1.1, .2, GREY, n); red(x + R(t) + .8, y + h * t + .3, z); red(x - R(t) - .8, y + h * t + .3, z); site(x, z, detail => rail(x, y + h * t + .2, z, R(t) + 1.05, detail)) }
  solidCircle(x, z, r, 'wall')
}
// Air coolers: a deck on legs, fans above and inclined bundles below.
function coolers(x, z, a, L, W, h) {
  const y = ground(x, z), u = cos(a), v = sin(a), at = (s, t) => [x + u * s - v * t, z + v * s + u * t], n = max(2, Math.round(L / 6));
  block(x, y + h, z, L, 1.5, W, PALE, a); block(x, y + h - .5, z, L + 1.6, .25, W + 1.8, GREY, a);
  for (let i = 0; i <= n; i++) for (const t of [-1, 1]) { const [X, Z] = at((i / n - .5) * L, t * W * .45); block(X, y, Z, .4, h, .4, GREY, a) }
  for (let i = 0; i < n; i++) { const [X, Z] = at(((i + .5) / n - .5) * L, 0); tube(X, y + h + 1.5, Z, min(L / n, W) * .43, min(L / n, W) * .46, .9, 0xb1b6b3, 10, 0x3f4547); if (i % 2) lampAt(...[at(((i + .5) / n - .5) * L, W * .55)].flatMap(([X, Z]) => [X, y + h - 1, Z])) }
  for (const t of [-.25, .1, .3]) { const A = at(-L / 2, t * W), B = at(L / 2, t * W); pipe([A[0], y + h * .55, A[1]], [B[0], y + h * .55, B[1]], .24, PIPES[floor(luck(x, t) * 6)]) }
  for (let i = 0; i < 2; i++) solidBox(...at((i ? .5 : -.5) * L, 0), 1, W, a, 'wall')
}
// Open structure of beams with drums on its floors and a zigzag of stairs.
function frame(x, z, a, L, W, floors, h = 5) {
  const y = ground(x, z), u = cos(a), v = sin(a), at = (s, t) => [x + u * s - v * t, z + v * s + u * t], H = floors * h, m = max(1, Math.round(L / 7));
  for (let i = 0; i <= m; i++) for (const t of [-.5, .5]) { const [X, Z] = at((i / m - .5) * L, t * W); block(X, y, Z, .45, H + .3, .45, 0xa29f93, a) }
  for (let k = 1; k <= floors; k++) {
    block(x, y + k * h, z, L + .5, .4, W + .5, 0x8d918e, a);
    for (const t of [-.52, .52]) { const A = at(-L / 2, t * W), B = at(L / 2, t * W); face([[A[0], y + k * h + .4, A[1]], [B[0], y + k * h + .4, B[1]], [B[0], y + k * h + .55, B[1]], [A[0], y + k * h + .55, A[1]]], 0xd8c35a); lampAt(...(k % 2 ? [A[0], y + k * h - .8, A[1]] : [B[0], y + k * h - .8, B[1]])) }
    if (k < floors + 1) { const q = luck(x + k, z), s = (q - .5) * L * .4; const A = at(s - L * .22, (luck(k, x) - .5) * W * .3), B = at(s + L * .22, (luck(k, x) - .5) * W * .3), r = min(1.5, h * .3); q < .5 ? tube(...[at(s, 0)].flatMap(([X, Z]) => [X, y + k * h + .4, Z]), r, r, h * .8, PALE, 9) : pipe([A[0], y + k * h + 1.6, A[1]], [B[0], y + k * h + 1.6, B[1]], r * .8, q > .75 ? CREAM : PALE) }
  }
  for (let k = 0; k < floors; k++) { const s = k % 2 ? 1 : -1, A = at(-s * L * .4, W * .5 + 1.1), B = at(s * L * .4, W * .5 + 1.1); beam([A[0], y + k * h, A[1]], [B[0], y + (k + 1) * h, B[1]], .9, GREY) }
  solidBox(x, z, L, W, a, 'wall');
  site(x, z, detail => { if (detail && !low) for (let k = 1; k <= floors; k++) for (const t of [-.52, .52]) for (let i = 0; i <= L; i += 2) { const [X, Z] = at(i - L / 2, t * W); box(X, y + k * h + .4, Z, .06, 1.1, .06, 0xd8c35a) } })
}
function furnace(x, z, a) {
  const y = ground(x, z), u = cos(a), v = sin(a);
  for (const s of [-5, 0, 5]) for (const t of [-3, 3]) block(x + u * s - v * t, y, z + v * s + u * t, .6, 2.6, .6, 0xa29f93, a);
  block(x, y + 2.4, z, 12, 9, 7.4, 0xcfccc0, a); for (const s of [-6, -3, 0, 3, 6]) block(x + u * s, y + 2.4, z + v * s, .3, 9, 7.8, GREY, a);
  block(x, y + 11.4, z, 9, 3, 4.4, 0xc4c1b5, a); block(x, y + 14.4, z, 5, 2.4, 3, 0xc4c1b5, a); chimney(x, z, 1.9, 42 + 12 * luck(x, z)); solidBox(x, z, 12, 7.4, a, 'wall')
}
function drums(x, z, a) {
  const y = ground(x, z), u = cos(a), v = sin(a);
  for (const t of [-4.2, 0, 4.2]) { const r = 1.1 + .7 * luck(x + t, z), L = 5 + 3 * luck(z, t); drum([x - u * L - v * t, y + r + 1.4, z - v * L + u * t], [x + u * L - v * t, y + r + 1.4, z + v * L + u * t], r, luck(t, x) < .5 ? CREAM : PALE); solidBox(x - v * t, z + u * t, L * 2, r * 2, a, 'wall') }
}
function sphere(x, z, r) {
  const y = ground(x, z), Y = y + r * 1.18 + 1, n = 14, m = 8, P = (i, j) => { const b = PI * j / m - PI / 2, a = i * 2 * PI / n; return [x + r * cos(b) * cos(a), Y + r * sin(b), z + r * cos(b) * sin(a)] };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) face(j ? j < m - 1 ? [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] : [P(i, j), P(i + 1, j), P(i, m)] : [P(i, 0), P(i + 1, 1), P(i, 1)], 0xf2f0e8);
  for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9, X = x + r * cos(a), Z = z + r * sin(a); tube(X, y, Z, .3, .3, Y - y, 0xd6d5cd, 6); const b = a + 2 * PI / 9, c = [x + r * cos(b), z + r * sin(b)]; beam([X, y + .6, Z], [c[0], Y - 1, c[1]], .09, GREY); beam([c[0], y + .6, c[1]], [X, Y - 1, Z], .09, GREY) }
  tube(x, Y + r - .15, z, 1.5, 1.5, .3, GREY, 8); red(x, Y + r + .5, z);
  // Stairs climb round the shell.
  for (let i = 0; i < 12; i++) { const f = t => { const b = -.25 + 1.6 * t, a = 1 + 2.4 * t, q = (r + .5) * cos(b); return [x + q * cos(a), Y + (r + .5) * sin(b), z + q * sin(a)] }; beam(f(i / 12), f((i + 1) / 12), .7, 0x9aa09d) }
  solidCircle(x, z, r * .98, 'wall');
  site(x, z, detail => rail(x, Y + r + .15, z, 1.45, detail))
}
function tank(x, z, r, h, k) {
  const y = elevation(x, z) - .8, n = r > 14 ? 20 : r > 5 ? 14 : 9, c = [0xf1efe6, 0xe9e7dc, 0xf1efe6, 0xdadcd6][floor(k * 4)], floating = r > 15;
  tube(x, y, z, r, r, h + .8, c, n, floating ? 0x8f9593 : 0xdfdfd8);
  tube(x, y + h * .93, z, r + .25, r + .25, .35, 0xa9aca9, n, floating ? 0x8f9593 : 0xbfc0bb);
  if (!floating && r > 4) tube(x, y + h + .8, z, r, r * .12, r * .13, 0xe3e2da, n);
  if (r > 6) { // stairs along a third of the shell, rust under the rim, one stripe
    const a = k * 6.28, f = t => [x + (r + .5) * cos(a + 7 / r * 2 * t), y + .8 + h * t, z + (r + .5) * sin(a + 7 / r * 2 * t)];
    for (let i = 0; i < 7; i++) beam(f(i / 7), f((i + 1) / 7), .8, 0x8f9493);
    tube(x, y, z, r + .05, r + .05, 1.5, 0xa79f8c, n)
  } else block(x + r + .3, y, z, .6, h + 1, .5, 0x8f9493);
  solidCircle(x, z, r, 'wall');
  site(x, z, detail => {
    if (r > 5) rail(x, y + h + .85, z, r - .2, detail);
    if (!detail) return;
    if (r > 9 && !low) for (let i = 0; i < 18; i++) { const a = i * PI / 9 + .1, q = luck(i, x); quad([x + (r + .06) * cos(a), y + h * (.9 - .4 * q), z + (r + .06) * sin(a)], [x + (r + .06) * cos(a + .02), y + h * (.9 - .4 * q), z + (r + .06) * sin(a + .02)], [x + (r + .06) * cos(a + .025), y + h * .93, z + (r + .06) * sin(a + .025)], [x + (r + .06) * cos(a - .005), y + h * .93, z + (r + .06) * sin(a - .005)], 0xb99f80) }
    const a = k * 6.28 + 3.6, e = r + 5; box(x + e * cos(a), y + .9, z + e * sin(a), 10, .45, .45, 0xc3c6c1, a); box(x + (r + 9) * cos(a), y + .6, z + (r + 9) * sin(a), 1, 1.5, 1, 0xb23a2c, a)
  })
}
// Pipe corridor on steel bents: three levels, wide enough to walk under.
const corridors = [];
function rack(x, z, X, Z, W = 7, levels = 2, base = 5.2) {
  const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, a = atan2(v, u), n = max(1, Math.round(d / 11));
  corridors.push([x, z, X, Z, W]);
  const at = (s, t) => [x + u * s - v * t, z + v * s + u * t], y = s => ground(...at(s, 0)) + base;
  for (let i = 0; i < n; i++) {
    const s = i * d / n, S = (i + 1) * d / n, c = at((s + S) / 2, 0), over = roadGap(...c) < 5;
    if (blockedAt(...c, W * .3) || elevation(...c) < .6) continue;
    for (const q of [s, ...(i === n - 1 ? [S] : [])]) for (const t of [-.5, .5]) {
      const p = at(q, t * W); if (roadGap(...p) < 1) continue;
      const g = ground(...p); block(p[0], g, p[1], .5, y(q) - g + (levels - 1) * 2.6 + .6, .5, 0x9b9a90, a); solidBox(p[0], p[1], .6, .6, a, 'wall')
    }
    const A = y(s) + (over ? 1.2 : 0), B = y(S) + (over && i < n - 1 ? 1.2 : 0);
    for (let l = 0; l < levels; l++) {
      const b = at(s, 0); block(b[0], A + l * 2.6, b[1], .45, .45, W + .6, GREY, a);
      for (let j = 0, t = -W * .42; t < W * .44; j++) { const r = [.24, .4, .16, .3, .52, .2][floor(luck(j + l * 9, W) * 6)], o = t + r, P = at(s, o), Q = at(S, o); if (l < 1 || luck(j, l) > .25) pipe([P[0], A + .45 + r + l * 2.6, P[1]], [Q[0], B + .45 + r + l * 2.6, Q[1]], r, PIPES[floor(luck(l * 7 + j, 2) * 6)]); t += 2 * r + .22 }
    }
    if (i % 3 === 0) lampAt(...[at(s, W * .56)].flatMap(([X, Z]) => [X, A - .5, Z]))
  }
}
const inRack = (x, z, r) => corridors.some(([a, b, c, d, w]) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return hypot(x - a - u * t, z - b - v * t) < r + w / 2 });

// ------------------------------------------------------------------- the layout
const SPHERES = [[2847, -7030], [2844, -7068], [2865, -7049], [2829, -7010], [2826, -7049], [2808, -7030], [2790, -7010], [2812, -6991], [1794, -7584], [1801, -7639], [1926, -7673], [1891, -7659], [1883, -7621], [1855, -7645], [1847, -7606], [1920, -7635], [2870, -8213], [2849, -8205], [3766, -6706], [3780, -6688], [3410, -6323], [3440, -6271], [3497, -6303], [3563, -6298], [3594, -6322], [3595, -6256], [3626, -6279], [3630, -6241], [3571, -6351]];
for (const [x, z, r, h] of bayTanks) SPHERES.some(([X, Z]) => hypot(X - x, Z - z) < 3.5) ? sphere(x, z, min(r, 12)) : tank(x, z, r, h, luck(x, z));
// Round sheds on the map are tanks too.
for (const [h, p, style] of buildings) {
  if (style !== 3 || p.length < 16 || !inBay(p[0], p[1])) continue;
  const n = p.length / 2; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += p[2 * i] / n; z += p[2 * i + 1] / n }
  let r = 0, e = Infinity; for (let i = 0; i < n; i++) { const d = hypot(p[2 * i] - x, p[2 * i + 1] - z); r = max(r, d); e = min(e, d) }
  if (e < r * .9 || r > 45 || r < 2) continue;
  models.set(p, () => {}); tank(x, z, r, r > 20 ? 6 : max(h, min(14, r * 1.1)), luck(x, z))
}
// Corridors read off the photograph, broken where a street or a shed stands.
const run = (x, z, X, Z, W, l) => { const n = max(1, Math.round(hypot(X - x, Z - z) / 66)); for (let i = 0; i < n; i++) rack(x + (X - x) * i / n, z + (Z - z) * i / n, x + (X - x) * (i + 1) / n, z + (Z - z) * (i + 1) / n, W, l) };
run(3625, -6196, 3955, -6234, 8, 3); run(3700, -6196, 3719, -6064, 7, 2); run(3790, -6204, 3808, -6076, 7, 2); run(3880, -6214, 3897, -6086, 7, 2);
run(3640, -6014, 3965, -6051, 8, 3); run(3640, -5932, 3965, -5969, 8, 3); run(3660, -5868, 3975, -5904, 7, 2);
run(3633, -6010, 3652, -5835, 9, 3); run(3300, -6151, 3585, -6184, 7, 2); run(3280, -5843, 3585, -5880, 7, 2); run(3000, -5812, 3250, -5841, 6, 2);
run(4015, -6218, 4310, -6253, 6, 2); run(3990, -6460, 4120, -6475, 6, 2); run(2420, -6560, 2700, -6560, 6, 2); run(3650, -5828, 3720, -5700, 7, 2);
for (const c of [[3835, -5853, 4.2, 105, 1], [3908, -5823, 3.8, 88, 1], [3820, -6000, 3.2, 70, 0], [3808, -5820, 1.9, 46, 0], [3828, -5822, 1.9, 46, 0], [3848, -5824, 1.9, 46, 0], [3868, -5826, 1.9, 46, 0],
  [4245, -5915, 3.4, 65, 0], [4245, -5985, 3.4, 65, 0], [4392, -6070, 3.4, 65, 0], [4392, -5890, 3.3, 60, 0], [2430, -7180, 3.4, 65, 0], [2430, -7120, 3.4, 65, 0], [4075, -6500, 2.4, 58, 0], [2560, -6600, 2.4, 52, 0], [1820, -5722, 7.6, 200, 1]]) {
  // Slide to the nearest free ground.
  for (let i = 0; i < 90; i++) { const q = 1.6 * Math.sqrt(i) * 1.6, a = i * 2.4, x = c[0] + q * cos(a), z = c[1] + q * sin(a); if (!open(x, z, c[2] + 1, 2) || inRack(x, z, c[2] + .5)) continue; chimney(x, z, ...c.slice(2)); break }
}
function plant(x0, z0, X, Z, seed, dense = 1) {
  const cx = (x0 + X) / 2, cz = (z0 + Z) / 2, w = (X - x0) / 2, d = (Z - z0) / 2, fits = (x, z, L, W) => { for (const s of [-1, 0, 1]) for (const t of [-1, 0, 1]) { const a = x + U[0] * s * L / 2 + V[0] * t * W / 2, b = z + U[1] * s * L / 2 + V[1] * t * W / 2; if (!open(a, b, 1.6, 2.2) || inRack(a, b, 1.6)) return false } return true };
  // Large pieces first, then vessels in the gaps.
  for (const [step, pass] of [[13, 0], [7.5, 1]]) for (let t = -d; t <= d; t += step) for (let s = -w; s <= w; s += step) {
    const x = cx + s * U[0] + t * V[0], z = cz + s * U[1] + t * V[1], q = luck(x + seed, z), k = luck(z, x + seed);
    if (!inside(x, z) || k > dense) continue;
    if (!pass) {
      const turn = q * 7 % 1 < .3, a = TILT + (turn ? PI / 2 : 0), ok = (L, W) => turn ? fits(x, z, W, L) : fits(x, z, L, W);
      if (q < .3 && ok(27, 9)) coolers(x, z, a, 25, 7.5, 9 + floor(q * 20)); else if (q < .52 && ok(17, 11)) frame(x, z, a, 15, 8, 3 + floor(k * 4)); else if (q < .57 && ok(15, 10)) furnace(x, z, a); else if (q < .8 && ok(17, 13)) drums(x, z, a); else if (q > .9 && ok(8, 8)) column(x, z, 2 + q, 30 + 26 * k, k < .5 ? CREAM : PALE)
    } else if (q < .75 && fits(x, z, 4.6, 4.6)) { const r = .6 + 1.1 * k; if (q < .5) column(x, z, r, 11 + 24 * luck(k, q), [CREAM, PALE, STEEL][floor(q * 6)]); else { const y = ground(x, z); tube(x, y, z, r, r, 3 + 4 * k, q < .62 ? CREAM : PALE, 9); pipe([x, y + 2.6 + 4 * k, z], [x + 3, y + 2.6 + 4 * k, z], .2, PALE); block(x + 3, y, z, .4, 2.8 + 4 * k, .4, GREY); solidCircle(x, z, r, 'wall') } }
  }
}
plant(3615, -6200, 3955, -6062, 1); plant(3625, -6030, 3972, -5812, 2); plant(4012, -6225, 4330, -6120, 3, .5); plant(3925, -6640, 4210, -6475, 4, .8); plant(4000, -6380, 4320, -6275, 5, .45); plant(2400, -6700, 2720, -6480, 6, .6); plant(2330, -6470, 2500, -6300, 7, .6); plant(4350, -6130, 4460, -5960, 8, .3); plant(4030, -6050, 4120, -5880, 9, .5); plant(1740, -5900, 1960, -5760, 10, .35);

// The flare: a guyed lattice on the free ground west of the units.
for (let i = 0; i < 200; i++) {
  const x = 3585 + 5 * Math.sqrt(i) * cos(i * 2.4), z = -6205 + 5 * Math.sqrt(i) * sin(i * 2.4);
  if (!open(x, z, 6, 3) || inRack(x, z, 5)) continue;
  const y = ground(x, z), H = 78, at = (k, h) => { const r = 3.4 * (1 - h / H * .72), a = k * 2 * PI / 3; return [x + r * cos(a), y + h, z + r * sin(a)] };
  for (let h = 0; h < H; h += 6) for (let k = 0; k < 3; k++) { pipe(at(k, h), at(k, h + 6), .16, h % 24 < 12 ? 0xb8402f : 0xe9e6dc); beam(at(k, h), at(k + 1, h + 6), .16, GREY); beam(at(k, h), at(k + 1, h), .16, GREY) }
  tube(x, y, z, .55, .5, H + 3, 0x8a8d8c, 8); tube(x, y + H + 3, z, .7, 1.4, 2.6, 0xffb040, 8, 0xffd070, 2); tube(x, y + H + 5.6, z, 1.4, .01, 6.5, 0xff8a24, 8, 0xff8a24, 2);
  for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + .5, X = x + 5 * cos(a), Z = z + 5 * sin(a); block(X, ground(X, Z), Z, 1, 1, 1, 0xa9a69b) }
  red(x + 1.4, y + H, z); solidCircle(x, z, 3.4, 'wall'); break
}
// Coal station: boiler house, domed store and covered conveyors.
{
  const y = ground(1790, -5655); let ok = open(1790, -5655, 20, 1);
  if (ok) { for (let j = 0; j < 5; j++) { const f = t => 21 * Math.sqrt(1 - t * t); tube(1790, y + 3 + 14 * j / 5, -5655, f(j / 5), f((j + 1) / 5), 14 / 5, j % 2 ? 0xd6d6cf : 0xe3e2db, 18) } tube(1790, y, -5655, 21, 21, 3, 0xb7b3a6, 18); solidCircle(1790, -5655, 21, 'wall') }
  if (open(1772, -5862, 14, 1)) { block(1772, ground(1772, -5862), -5862, 34, 58, 26, 0xa9b3b4); for (let k = 1; k < 8; k++) block(1772, ground(1772, -5862) + k * 7, -5862, 34.6, .5, 26.6, 0x7b8587); block(1772, ground(1772, -5862) + 58, -5862, 20, 6, 14, 0x8f9a9b); solidBox(1772, -5862, 34, 26, 0, 'wall') }
}

// ------------------------------------------------------------------------ pier
// Trestle, side jetty and the long berth with its dolphins and loading arms.
{
  const deck = (x, z, X, Z, w, y = 5.2) => {
    const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, a = atan2(v, u), n = max(1, Math.round(d / 14)), at = (s, t) => [x + u * s - v * t, z + v * s + u * t];
    block((x + X) / 2, y, (z + Z) / 2, d, .7, w, 0xb4b0a4, a);
    for (let i = 0; i <= n; i++) for (const t of [-.36, .36]) { const [p, q] = at(i * d / n, t * w); if (roadGap(p, q) > 1) tube(p, min(-4, ground(p, q)), q, .45, .45, y + 4, 0x7d7a70, 7) }
    for (let j = 0; j < 5; j++) { const t = w * (-.4 + j * .1), r = [.32, .5, .26, .4, .3][j], A = at(0, t), B = at(d, t); pipe([A[0], y + 1.2 + r, A[1]], [B[0], y + 1.2 + r, B[1]], r, PIPES[j]) }
    for (const t of [-.5, .5]) { const A = at(0, t * w), B = at(d, t * w); beam([A[0], y + 1.7, A[1]], [B[0], y + 1.7, B[1]], .1, 0xd8c35a); localObstacle([...A, ...B], 'guardrail') }
    for (let i = 1; i < n; i += 3) { const [p, q] = at(i * d / n, w * .46); block(p, y, q, .16, 6, .16, GREY); lampAt(p, y + 6, q) }
  };
  deck(3726, -5628, 3753, -5411, 7); deck(3753, -5411, 3772, -5227, 7); deck(3753, -5411, 3866, -5424, 9); deck(3465, -5194, 3772, -5227, 11); deck(3772, -5227, 4112, -5265, 11); deck(3310, -5132, 3465, -5194, 7);
  for (const [x, z] of [[3235, -5100], [3310, -5132], [3364, -5154], [4156, -5270], [4185, -5273], [3560, -5190], [3660, -5201], [3870, -5224], [3990, -5238], [3890, -5427]]) { tube(x, -5, z, 5, 5, 10.6, 0xa8a498, 10); block(x, 5.6, z, .8, 1.2, .8, 0x2f3537); lampAt(x + 2, 7, z); solidCircle(x, z, 5, 'wall') }
  for (const [x, z] of [[3610, -5209], [3618, -5210], [3626, -5211], [3634, -5212], [3930, -5244], [3938, -5245], [3946, -5246], [3806, -5417], [3814, -5418]]) { tube(x, 5.9, z, .7, .5, 7, 0xd8d6cb, 8); beam([x, 12.9, z], [x + 1, 20, z + 5], .5, 0xd8d6cb); beam([x + 1, 20, z + 5], [x + 1, 11, z + 9], .4, 0xd8d6cb) }
  for (const x of [3590, 3955]) { const z = -5194 - (x - 3465) * .108; block(x, 5.9, z - 1, 12, 5, 7, CREAM, TILT); block(x, 10.9, z - 1, 13, .4, 8, GREY, TILT) }
  // A product tanker alongside.
  const L = 172, B = 28, a = atan2(-38, 340), c = [3942, -5246 + 6 + B / 2 + 2.5], at = (s, t, y) => [c[0] + cos(a) * s - sin(a) * t, y, c[1] + sin(a) * s + cos(a) * t], half = s => { const q = s / (L / 2); return B / 2 * (q > .72 ? Math.sqrt(max(0, 1 - ((q - .72) / .28) ** 2)) : q < -.86 ? .72 + 2 * (q + 1) : 1) };
  const cuts = [-1, -.93, -.86, -.4, 0, .4, .72, .8, .88, .94, .98, 1].map(q => q * L / 2);
  for (let i = 1; i < cuts.length; i++) for (const e of [-1, 1]) { const s = cuts[i - 1], S = cuts[i], w = half(s) * e, W = half(S) * e; face([at(s, w * .94, -1), at(S, W * .94, -1), at(S, W, 2.2), at(s, w, 2.2)], 0x9b3a2c); face([at(s, w, 2.2), at(S, W, 2.2), at(S, W, 9.5), at(s, w, 9.5)], 0x25364a) ; if (e > 0) face([at(s, w, 9.5), at(S, W, 9.5), at(S, -W, 9.5), at(s, -w, 9.5)], 0x7d4436) }
  face([at(-L / 2, -half(-L / 2), -1), at(-L / 2, half(-L / 2), -1), at(-L / 2, half(-L / 2), 9.5), at(-L / 2, -half(-L / 2), 9.5)], 0x25364a);
  const on = (s, t, y, l, h, w, k) => { const p = at(s, t, y); block(p[0], y, p[2], l, h, w, k, a) };
  on(-66, 0, 9.5, 15, 11, 23, 0xf0eee6); on(-65, 0, 20.5, 11, 3, 27, 0xf0eee6); on(-59.4, 0, 21.2, .2, 1.4, 24, 0x23333d); on(-76, 0, 9.5, 7, 16, 8, 0x25364a); on(-76, 0, 25.5, 5, 1.5, 6, 0xc8702c);
  for (let k = 0; k < 3; k++) for (const y of [12.4, 15.4, 18.4]) on(-58.4, 0, y, .15, .9, 21, 0x33434d);
  for (const t of [-1.6, -.6, .5, 1.6]) { const p = at(-56, t, 11), q = at(68, t, 11); pipe(p, q, .32, t < 0 ? 0xc9ccc8 : 0xb9a27a) } on(0, 0, 9.5, 4, 1.6, 25, 0x9b9a90); for (const s of [-4, 6]) { on(s, 0, 9.5, 1, 11, 1, 0xe0ddd2); } on(74, 0, 9.5, .7, 13, .7, 0xe0ddd2);
  for (let s = -45; s < 66; s += 18) for (const t of [-7, 7]) on(s, t, 9.5, 2, 1.1, 2, 0x5f3a30);
  localObstacle([at(-L / 2, -10, 0), at(-L / 2, 10, 0), at(L * .4, 13, 0), at(L / 2, 0, 0), at(L * .4, -13, 0)].flatMap(p => [p[0], p[2]]), 'wall')
}

// ----------------------------------------------------------------------- fences
// Concrete posts, wire and a strand of barbs along the edge of each site.
const wire = [];
for (const p of SITES) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
  const d = hypot(p[i] - p[j], p[i + 1] - p[j + 1]), n = max(1, Math.round(d / 5));
  for (let k = 0; k < n; k++) {
    const f = t => [p[j] + (p[i] - p[j]) * t, p[j + 1] + (p[i + 1] - p[j + 1]) * t], A = f(k / n), B = f((k + 1) / n), m = f((k + .5) / n);
    if ([A, B, m].some(q => roadGap(...q) < 1.6 || elevation(...q) < .7 || blockedAt(...q, .4))) continue;
    wire.push([...A, ...B]);
    site(...m, detail => {
      const y = elevation(...A), Y = elevation(...B);
      box(A[0], y - .3, A[1], .14, 2.9, .14, 0xb9b6ab, atan2(B[1] - A[1], B[0] - A[0]));
      if (detail) hub.front([A[0], y, A[1]], [B[0], Y, B[1]], [B[0], Y + 2.2, B[1]], [A[0], y + 2.2, A[1]], 64, 5, 2, .55);
      for (const h of [2.2, 2.5]) quad([A[0], y + h, A[1]], [B[0], Y + h, B[1]], [B[0], Y + h + .04, B[1]], [A[0], y + h + .04, A[1]], 0x7f8785)
    })
  }
}
// Quay cranes: a portal on four legs, a cab and a luffing jib.
for (const [x0, z0, a] of [[1520, -5080, 1.2], [1870, -5075, .4], [2085, -5160, .3], [2130, -5050, .3], [5180, -4870, 2.9], [5150, -4760, 3.3]]) for (let i = 0; i < 60; i++) {
  const x = x0 + 4 * Math.sqrt(i) * cos(i * 2.4), z = z0 + 4 * Math.sqrt(i) * sin(i * 2.4);
  if (!open(x, z, 7, 2)) continue;
  const y = ground(x, z), u = cos(a), v = sin(a), P = (s, t, h) => [x + u * s - v * t, y + h, z + v * s + u * t], c = 0xd0a02c;
  for (const s of [-5, 5]) for (const t of [-5, 5]) { const A = P(s, t, 0); block(A[0], y, A[2], 1, 14, 1, c, a); solidBox(A[0], A[2], 1.2, 1.2, a, 'wall') }
  block(x, y + 14, z, 11.4, 1.4, 11.4, c, a); tube(x, y + 15.4, z, 2, 2, 3, GREY, 10); block(x, y + 18.4, z, 9, 5, 5, CREAM, a); const k = P(3.6, 3.4, 18.6); block(k[0], k[1], k[2], 2.4, 3, 2, 0x33434d, a);
  for (const t of [-1.3, 1.3]) { pipe(P(3, t, 21), P(33, t * .4, 42), .35, c); for (let q = 0; q < 6; q++) beam(P(3 + q * 5, t * (1 - q * .1), 21 + q * 3.5), P(5.5 + q * 5, -t * (1 - q * .1), 22.7 + q * 3.5), .22, c) }
  pipe(P(-2, 0, 23), P(-1, 0, 35), .4, c); pipe(P(-1, 0, 35), P(33, 0, 42), .09, GREY); pipe(P(33, 0, 42), P(33, 0, 14), .07, GREY); block(...P(33, 0, 12.6), 1.2, 1.4, 1.2, GREY); red(...P(33, 0, 42)); break
}
// Rock slopes on the quays of the steelworks and the power station, of
// Campamento and of the small harbour of Puente Mayorga.
armour([1340, -5460, 2340, -4780]); armour([5070, -5000, 5700, -4580]); armour([4560, -5700, 4690, -5420]); armour([5110, -5300, 5310, -5190]);
for (const q of wire) localObstacle(q, 'wall');

// ------------------------------------------------------------- the open ground
// Between the units lie laydown yards, light masts and strips gone wild. The
// lattice is irregular and invented; it only uses ground that is still free.
{
  const RUST = [0x8d5a3f, 0xa0714d, 0x7f7f7a, 0xb9a27a], CAN = [0x2f6f8c, 0xa5482f, 0x3f7a55, 0xd0c9b8, 0xc78a2e];
  for (let gx = 1350; gx < 5700; gx += 21) for (let gz = -8320; gz < -4600; gz += 21) {
    const x = gx + 9 * luck(gx, gz), z = gz + 9 * luck(gz, gx), q = luck(x, z), k = luck(z, x);
    if (!inside(x, z) || !open(x, z, 7, 2) || inRack(x, z, 5) || !inside(x + 9, z) || !inside(x - 9, z) || !inside(x, z + 9) || !inside(x, z - 9)) continue;
    const a = TILT + (k < .4 ? PI / 2 : 0), u = cos(a), v = sin(a), y = ground(x, z), at = (s, t) => [x + u * s - v * t, z + v * s + u * t];
    if (q < .44) { // weeds have it back
      const p = []; for (let i = 0; i < 11; i++) { const b = i * 2 * PI / 11, r = 9 + 8 * luck(i + x, z); p.push(x + r * 1.25 * cos(b), z + r * sin(b)) }
      paint([x - 24, z - 24, x + 24, z + 24], 1.5, c => { c.fillStyle = landBase; c.fill(pathOf(p)) })
    } else if (q < .59) { // stacked pipe
      for (let l = 0; l < 3; l++) for (let i = 0; i < 6 - l; i++) { const A = at(-5.5, (i - (5 - l) / 2) * .92), B = at(5.5, (i - (5 - l) / 2) * .92); pipe([A[0], y + .95 + l * .78, A[1]], [B[0], y + .95 + l * .78, B[1]], .43, RUST[floor(k * 4)]) }
      solidBox(x, z, 11, 5, a, 'wall')
    } else if (q < .75) { // containers and site huts
      for (let i = 0; i < 2 + floor(k * 3); i++) { const p = at(0, (i - 1) * 3.1), c = CAN[floor(luck(i, x) * 5)]; block(p[0], y, p[1], 6.1, 3, 2.44, c, a); block(p[0], y + 3, p[1], 6.2, .12, 2.5, 0xb9bbb5, a); solidBox(...p, 6.1, 2.44, a, 'wall') }
    } else if (q < .8) { // light mast
      tube(x, y, z, .28, .16, 20, STEEL, 7); tube(x, y + 20, z, 1.2, 1.2, .25, GREY, 8); for (let i = 0; i < 4; i++) lampAt(x + 1.2 * cos(i * PI / 2), y + 19.4, z + 1.2 * sin(i * PI / 2)); solidCircle(x, z, .5, 'wall')
    } else if (q < .88) { // substation with its transformers
      block(x, y, z, 9, 4.6, 5.5, CREAM, a); block(x, y + 4.6, z, 9.5, .35, 6, 0xb9bbb5, a); for (const s of [-2.6, 0, 2.6]) { const p = at(s, 5); block(p[0], y, p[1], 1.7, 2.4, 1.5, 0x8fa08f, a) } const d = at(0, 2.78); block(d[0], y, d[1], 1.6, 2.9, .1, 0x3f6a78, a); solidBox(x, z, 9, 5.5, a, 'wall')
    } else if (q < .95) { // road tanker
      const p = at(5.4, 0); block(p[0], y + .9, p[1], 2.3, 2.7, 2.4, [0xf0eee6, 0xb5342a, 0x2f5f8c][floor(k * 3)], a); block(...[at(6.4, 0)].flatMap(([X, Z]) => [X, y + 2.1, Z]), .4, 1, 2.1, 0x26343c, a); const A = at(-5.4, 0), B = at(3.6, 0); pipe([A[0], y + 2.45, A[1]], [B[0], y + 2.45, B[1]], 1.18, PALE);
      for (const s of [-4.8, -3.6, 2.6, 5.2]) for (const t of [-1, 1]) { const w = at(s, t); block(w[0], y + .4, w[1], .95, .95, .35, 0x24272a, a) } solidBox(x, z, 13, 2.5, a, 'wall')
    } else drums(x, z, a)
  }
}
const industria = raiseField();
export { industria };
