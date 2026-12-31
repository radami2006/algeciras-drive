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
import { ACERINOX, ASTILLERO, TERMICA } from './fabricas.js';
import { STEEL, PALE, CREAM, GREY, PIPES, ground, lampAt, red, pipe, column, chimney, coolers, frame, furnace, drums, sphere, tank, corridors, rack, inRack } from './planta.js';

// Heavy industry at the head of the bay: the Gibraltar-San Roque refinery and
// its pier, the chemical works of Guadarranque, the combined-cycle plants and
// the coal station of Los Barrios. Outlines of tanks, sheds, pipe corridors
// and the pier come from OpenStreetMap; the process blocks, rows of coolers,
// spheres and chimneys were placed over the PNOA orthophoto. No source gave
// heights, so those, the flare and the single vessels are approximate.
// One mesh, drawn at any distance, holds the bodies; cells add what is only
// seen from the street.
const SITES = [[2990,-5879,2973,-5862,2918,-5850,2887,-5819,2878,-5773,2886,-5746,2900,-5727,2932,-5707,2979,-5701,3013,-5667,3047,-5655,3095,-5662,3133,-5661,3163,-5684,3188,-5685,3204,-5671,3214,-5633,3230,-5609,3250,-5595,3278,-5586,3309,-5590,3351,-5612,3390,-5604,3431,-5616,3477,-5611,3494,-5620,3519,-5649,3563,-5659,3575,-5678,3571,-5745,3600,-5790,3620,-5800,3668,-5800,3688,-5790,3702,-5769,3706,-5728,3722,-5699,3837,-5711,3853,-5705,3866,-5688,3956,-5699,3975,-5708,4002,-5704,4020,-5710,4030,-5730,4022,-5810,4032,-5826,4051,-5834,4103,-5825,4128,-5799,4144,-5794,4193,-5808,4222,-5832,4265,-5832,4289,-5842,4309,-5842,4331,-5826,4346,-5775,4434,-5775,4463,-5764,4493,-5775,4520,-5761,4560,-5760,4599,-5748,4678,-5768,4694,-5802,4699,-5835,4734,-5859,4757,-5910,4756,-5930,4732,-5964,4752,-6026,4748,-6040,4726,-6067,4733,-6097,4757,-6117,4779,-6118,4840,-6056,4860,-6050,4900,-6079,4905,-6120,4880,-6146,4834,-6173,4833,-6191,4842,-6199,4838,-6213,4811,-6246,4797,-6252,4770,-6250,4736,-6265,4727,-6282,4727,-6322,4701,-6354,4672,-6372,4662,-6385,4662,-6442,4687,-6471,4711,-6526,4706,-6565,4717,-6590,4723,-6628,4714,-6649,4641,-6682,4620,-6699,4577,-6697,4553,-6710,4526,-6714,4500,-6736,4478,-6734,4463,-6722,4458,-6708,4477,-6667,4471,-6626,4507,-6575,4509,-6554,4487,-6524,4473,-6492,4449,-6478,4427,-6478,4409,-6495,4404,-6527,4388,-6553,4387,-6583,4358,-6633,4336,-6645,4312,-6671,4274,-6670,4246,-6687,4132,-6718,4116,-6731,4097,-6762,4042,-6788,4022,-6791,3992,-6782,3974,-6788,3964,-6799,3957,-6822,3984,-6875,3978,-6914,3960,-6933,3928,-6945,3904,-6963,3871,-6969,3839,-6954,3823,-6925,3825,-6845,3841,-6804,3831,-6771,3731,-6732,3690,-6727,3672,-6713,3649,-6673,3594,-6668,3565,-6646,3556,-6611,3570,-6565,3556,-6530,3557,-6493,3547,-6477,3494,-6457,3461,-6408,3423,-6402,3398,-6413,3381,-6459,3349,-6496,3304,-6484,3275,-6461,3256,-6419,3219,-6392,3196,-6339,3143,-6322,3119,-6303,3105,-6272,3102,-6225,3052,-6183,3049,-6156,3038,-6136,3052,-6088,3046,-6046,3034,-6032,2998,-6012,2982,-5984,2980,-5951,2997,-5909],[3888,-8267,3697,-8197,3690,-8172,3719,-8101,3745,-8095,3924,-8164,3931,-8177,3930,-8192,3906,-8254],[3433,-6743,3445,-6684,3457,-6671,3472,-6667,3493,-6676,3548,-6723,3579,-6733,3598,-6753,3597,-6790,3615,-6826,3615,-6845,3606,-6864,3576,-6881,3542,-6871,3528,-6852,3518,-6807,3441,-6759],[2275,-8012,2288,-7974,2324,-7919,2327,-7855,2353,-7821,2351,-7802,2330,-7764,2338,-7727,2449,-7606,2468,-7602,2509,-7621,2528,-7621,2545,-7607,2557,-7571,2550,-7550,2528,-7538,2310,-7535,2310,-7391,2302,-7259,2310,-7165,2301,-7070,2310,-7042,2310,-6887,2551,-6883,2557,-7524,2575,-7542,2618,-7550,2644,-7598,2705,-7626,2724,-7644,2762,-7712,2763,-7754,2805,-7791,2823,-7828,2826,-7870,2874,-7929,2878,-7975,2912,-8004,2923,-8033,2926,-8070,2972,-8100,2982,-8133,3013,-8165,3016,-8210,3029,-8225,3060,-8240,3065,-8265,3055,-8284,3038,-8291,3017,-8285,2994,-8268,2970,-8268,2955,-8279,2933,-8317,2906,-8324,2845,-8299,2814,-8309,2786,-8305,2759,-8312,2697,-8291,2653,-8308,2580,-8286,2551,-8287,2506,-8269,2485,-8281,2464,-8318,2440,-8323,2421,-8313,2372,-8254,2334,-8140,2285,-8109,2281,-8077,2260,-8043,2264,-8025],[2721,-7113,2693,-7130,2653,-7070,2653,-7044,2675,-7022,2685,-6998,2706,-6979,2721,-6975,2760,-6979,2803,-6951,2821,-6951,2839,-6960,2941,-7076,2939,-7094,2920,-7112,2894,-7120,2862,-7144,2816,-7141,2789,-7171,2742,-7115],[2312,-6336,2327,-6234,2335,-6222,2351,-6217,2464,-6237,2505,-6311,2526,-6324,2550,-6322,2563,-6314,2579,-6269,2597,-6256,2659,-6268,2718,-6295,2737,-6326,2768,-6346,2774,-6399,2790,-6419,2823,-6440,2836,-6475,2827,-6505,2788,-6554,2769,-6567,2738,-6574,2724,-6587,2719,-6699,2619,-6702,2603,-6717,2593,-6749,2575,-6767,2561,-6771,2543,-6765,2479,-6703,2401,-6699,2399,-6635,2378,-6600,2381,-6564,2373,-6551,2345,-6531,2341,-6487,2330,-6469,2330,-6385],[1674,-5632,1686,-5601,1713,-5589,1736,-5595,1769,-5616,1801,-5612,1836,-5620,2008,-5621,2010,-5846,1988,-5906,1702,-5909,1700,-5712,1694,-5697,1668,-5667],[1762,-7659,1749,-7588,1755,-7562,1777,-7542,1807,-7541,1837,-7561,1948,-7602,1963,-7625,1967,-7685,1951,-7708,1926,-7716,1832,-7681,1789,-7682],
  ACERINOX, TERMICA, ASTILLERO];
const boxes = SITES.map(p => { const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] });
const inside = (x, z) => SITES.some((p, i) => { const b = boxes[i]; return x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && insideRing(x, z, p) });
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

// ------------------------------------------------------------------- the layout
const SPHERES = [[2847, -7030], [2844, -7068], [2865, -7049], [2829, -7010], [2826, -7049], [2808, -7030], [2790, -7010], [2812, -6991], [1794, -7584], [1801, -7639], [1926, -7673], [1891, -7659], [1883, -7621], [1855, -7645], [1847, -7606], [1920, -7635], [2870, -8213], [2849, -8205], [3766, -6706], [3780, -6688], [3410, -6323], [3440, -6271], [3497, -6303], [3563, -6298], [3594, -6322], [3595, -6256], [3626, -6279], [3630, -6241], [3571, -6351]];
for (const [x, z, r, h] of bayTanks) SPHERES.some(([X, Z]) => hypot(X - x, Z - z) < 3.5) ? sphere(x, z, min(r, 12)) : tank(x, z, r, h, luck(x, z));
// Round sheds on the map are tanks too.
for (const [h, p, style] of buildings) {
  if (style !== 3 || p.length < 16 || !inBay(p[0], p[1]) || models.has(p)) continue;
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
  [4075, -6500, 2.4, 58, 0], [2560, -6600, 2.4, 52, 0]]) {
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
plant(3615, -6200, 3955, -6062, 1); plant(3625, -6030, 3972, -5812, 2); plant(4012, -6225, 4330, -6120, 3, .5); plant(3925, -6640, 4210, -6475, 4, .8); plant(4000, -6380, 4320, -6275, 5, .45); plant(2400, -6700, 2720, -6480, 6, .6); plant(2330, -6470, 2500, -6300, 7, .6); plant(4350, -6130, 4460, -5990, 8, .3); plant(4030, -6050, 4120, -5880, 9, .5); plant(2420, -8010, 2590, -7880, 11, .5); plant(2610, -8110, 2760, -7930, 12, .5); plant(2790, -8050, 2960, -7950, 13, .4);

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
    // Block walls beside the village of Palmones: palmones.js.
    if (m[0] > 160 && m[0] < 910 && m[1] > -5330 && m[1] < -5000) continue;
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
  for (let gx = 80; gx < 5700; gx += 21) for (let gz = -8320; gz < -4600; gz += 21) {
    const x = gx + 9 * luck(gx, gz), z = gz + 9 * luck(gz, gx), k = luck(z, x), own = [ACERINOX, TERMICA, ASTILLERO].some(p => insideRing(x, z, p));
    // The plants of fabricas.js keep tidier yards.
    const q = own ? luck(x, z) * 2.6 : luck(x, z); if (q > 1) continue;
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
