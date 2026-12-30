import { elevation } from '../core/terrain.js';
import { PI, cos, floor, hypot, max, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { blockedAt } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { frame, lantern, replace } from '../scene/fixtures.js';
import { group } from './lineakit.js';
import { bench, luck, paint, pathOf, roadGap } from './campo.js';
import { trace } from './trazos.js';

// Squares, fountains, statues and playgrounds of La Línea. Where each is:
// OpenStreetMap (ODbL, December 2026) and the PNOA orthophoto (IGN, CC BY
// 4.0); what it looks like, by eye, from Google Street View (2014 to 2025).
// The figures of the statues, and which games stand in each playground, are
// approximate.
const y0 = elevation, STONE = 0xa39a88, BRICK = 0xa8604a, BRONZE = 0x5d5140;
const flat = p => p.flat();

// ---- ground ----
const area = (ring, tone, order = 3) => { const p = flat(ring), xs = ring.map(q => q[0]), zs = ring.map(q => q[1]), path = pathOf(p); paint([Math.min(...xs), Math.min(...zs), max(...xs), max(...zs)], order, c => { c.fillStyle = tone; c.fill(path) }) };
// The Princesa Sofía park is dry sand under its trees, with worn paths.
const PARK = [[8616, -2888], [8702, -2861], [8720, -2869], [8728, -2884], [8726, -3018], [8708, -3018], [8709, -3039], [8722, -3039], [8723, -3096], [8718, -3245], [8711, -3288], [8694, -3299], [8354, -3293], [8341, -3284], [8326, -2928], [8529, -2915]];
area(PARK, '#ab9870', 2.2);
{
  const path = pathOf(flat(PARK)), box = [8326, -3299, 8728, -2861];
  paint(box, 2.3, c => {
    c.save(); c.clip(path);
    // Patches of dry grass, larger ones first.
    for (let i = 0; i < 420; i++) { const x = 8326 + luck(i, 3) * 402, z = -3299 + luck(i, 7) * 438, r = 2 + 6 * luck(i, 11) ** 2; c.fillStyle = ['rgba(150,138,98,.6)', 'rgba(160,146,104,.5)', 'rgba(186,170,128,.4)'][i % 3]; c.beginPath(); c.ellipse(x, z, r * 1.5, r, i, 0, 7); c.fill() }
    c.strokeStyle = '#b9a67c'; c.lineWidth = 3.4; c.lineCap = c.lineJoin = 'round';
    for (const l of [[8344, -2985, 8362, -2972, 8392, -2992, 8401, -2958, 8390, -2935], [8378, -3034, 8380, -3000, 8374, -2965, 8352, -2945], [8392, -2992, 8412, -3003], [8401, -2958, 8424, -2953, 8450, -2944, 8478, -2933], [8480, -3000, 8500, -2990, 8520, -2972], [8500, -3040, 8492, -2998, 8478, -2972]]) { c.beginPath(); for (let i = 0; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); c.stroke() }
    c.restore()
  })
}

// Plaza de la Constitución: grey slabs all over, with island beds of grass.
area([[8240, -3440], [8282, -3440], [8276, -3412], [8292, -3402], [8300, -3375], [8305, -3330], [8296, -3314], [8242, -3312], [8237, -3330], [8244, -3346], [8248, -3366], [8244, -3402], [8234, -3420]], '#b9b1a4', 3.1);
paint([8220, -3432, 8300, -3308], 3.2, c => { for (const [x, z, u, v, a] of [[8273, -3397, 4.6, 10, -.35], [8276, -3418, 5, 6, .3], [8230, -3322, 6, 5.6, 0], [8280, -3323, 4.4, 9, -.5], [8236, -3409, 4.6, 7, .3]]) { c.beginPath(); c.ellipse(x, z, u, v, a, 0, 7); c.fillStyle = '#7f8c55'; c.fill(); c.strokeStyle = '#cfc8b8'; c.lineWidth = .35; c.stroke() } });

// ---- open-air theatre of the park: fourteen concrete rows down to the stage ----
group(700, () => {
  replace(8431.5, -3026, 0); replace(8446.2, -3016.8, 0);
  const Y = y0(8428, -2996), f = frame(8433.5, -3002, .34, Y), K = 0xb9b4a8;
  f.box(0, -9, -1, 24, 1.12, 15, 0xbdb8ab);
  for (let i = 0; i < 14; i++) f.box(0, .9 + i * 1.85, -1.2, 25, 1.3 + i * .23, 1.85, i % 2 ? K : 0xafaa9e);
  for (const u of [-12.7, 12.7]) f.box(u, 14, -1, .35, 5, 27, 0xc9c4b7);
  // Stage, its back wall and the four piers of the lights.
  f.box(0, -17.5, -.5, 14, 1.4, 6, 0xb98a72); f.box(0, -21.6, -.5, 20, 6, 1.1, 0xd9d2c0);
  for (const [u, v] of [[-11, -15], [-11, -8], [11, -15], [11, -8]]) f.box(u, v, -.5, 2.2, 4.2, 2.4, 0xc4bfb2);
  for (const [u, v, w, d] of [[0, 14, 25, 26], [0, -21.6, 20, 1.1], [0, -17.5, 14, 6]]) { const [x, , z] = f.at(u, v); solidBox(x, z, w, d, .34) }
});

// ---- garden of Camarón: the long pool among low walls, columns and lanterns ----
{
  const POOL = [[7694, -3359], [7700, -3355], [7711, -3338], [7715, -3334], [7715, -3331], [7714, -3330], [7705, -3328], [7689, -3349], [7692, -3358]];
  area([[7685, -3364], [7699, -3377], [7713, -3368], [7724, -3356], [7732, -3341], [7734, -3324], [7704, -3324], [7684, -3347]], '#c3ad92');
  const wall = (points, columns) => {
    const T = trace(points), lift = t => { const [x, z] = T.at(t); return y0(x, z) };
    T.run(0, T.L, 3, (a, b, detail) => { const Y = (lift(a) + lift(b)) / 2; T.bar(a, b, Y - .4, Y + .72, -.2, .2, STONE, a < .1 || b > T.L - .1); T.bar(a, b, Y + .72, Y + .84, -.27, .27, BRICK, true); if (detail && !low) for (let t = a + .3, i = 0; t < b - .5; t += .72, i++) for (const r of [.215, -.215]) T.wall(t, t + .55, Y + .06 + (i % 2) * .34, Y + .32 + (i % 2) * .34, [0x8e8574, 0xb8ad98, 0x7f7a6e][(i * 5) % 3], r) });
    T.solid(0, T.L, -.27, .27);
    if (columns) for (let t = 4; t < T.L - 2; t += 8) { const [x, z] = T.at(t), i = Math.round(t / 8) % 2; group(400, () => { const y = y0(x, z) + .84, f = frame(x, z, 0, y); if (i) { f.box(0, 0, 0, .7, .25, .7, 0xcdbfa4); f.tube(0, 0, .25, .24, .2, 3.1, 0xcdbfa4, 10); f.tube(0, 0, 3.35, .2, .42, .32, 0xcdbfa4, 8); f.box(0, 0, 3.67, .85, .14, .85, 0xcdbfa4) } else lantern(x, z, 4.4, 0x1d2325, y) }) }
  };
  wall([[7699, -3377], [7706, -3373], [7713, -3368], [7720, -3360]], true); wall([[7723.5, -3355.5], [7728, -3348], [7731, -3341], [7733, -3331]], true);
  wall([[7693, -3364], [7700, -3360.5], [7706, -3355], [7712, -3347], [7716, -3340], [7719.5, -3331]]);
  group(600, () => {
    const Y = max(...POOL.map(q => y0(...q))), T = trace(POOL, 1, true);
    // Rim and water.
    for (let i = 0; i < POOL.length; i++) {
      const [x, z] = POOL[i], [X, Z] = POOL[(i + 1) % POOL.length], f = frame((x + X) / 2, (z + Z) / 2, Math.atan2(Z - z, X - x), Y);
      f.box(0, 0, -.8, hypot(X - x, Z - z) + .3, 1.3, .5, 0xd9d2c4)
    }
    const f = frame(0, 0, 0, Y); f.face(POOL.map(q => [q[0], q[1], .3]), 0xa9cdd2);
    // Low jets of foam along its axis.
    for (let i = 0; i < 9; i++) { const t = (i + .5) / 9, x = 7694 + 17 * t, z = -3355 + 23 * t; f.tube(x, z, .3, .5, .12, 1.1 + .5 * (i % 2), 0xf1f6f6, 6); f.tube(x, z, .3, 1.5, 1.5, .06, 0xe6f0f0, 10) }
  });
  for (const [x, z, r] of [[7695, -3353, 5], [7702, -3344, 6], [7709, -3334, 5]]) solidCircle(x, z, r, 'post');
}

// ---- fountains and roundabouts ----
// Kerb of blue and white stones round an island, as on every one in the town.
const ring = (f, r, h, k, y = 0) => { const n = Math.round(r * 2 * PI / 1.1 / 2) * 2; for (let i = 0; i < n; i++) { const a = i * 2 * PI / n; f.box(r * cos(a), r * sin(a), y, 2 * PI * r / n + .02, h, .3, k[i % 2], 0, a + PI / 2) } };
const KERB = [0x2f62a8, 0xf0efea];
// The Shark: a pool of turquoise tiles before a grassy bank with two bronze ovals.
group(1200, () => {
  const Y = y0(9002.5, -3327), f = frame(9002.5, -3327, .15, Y);
  f.tube(0, 0, -.6, 13, 13, .75, 0x7a8f58, 32, 0x86984f);
  f.tube(5, 0, .1, 8, 3.5, 1.2, 0x7f9450, 20); 
  for (const [u, v, r] of [[-7, -3.5, 4.4], [-7.6, 0, 4.6], [-7, 3.5, 4.4]]) f.tube(u, v, 0, r, r, .62, 0xd8d4c6, 20, 0x5fb8c4);
  for (const [u, v] of [[-8, -4], [-8.6, 0], [-8, 4], [-6, 2], [-6, -2]]) f.tube(u, v, .6, .05, .28, 1.9, 0xe9f3f5, 5);
  // Two rings, one inside the other, leaning.
  const oval = (v, w, h, t, k, tilt) => { const n = 28; for (let i = 0; i < n; i++) { const p = a => [2.5 + tilt * (h + h * sin(a)), v + w * cos(a), 1.2 + h + h * sin(a)], a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n, P = p(a), Q = p(b), s = (q, m) => [q[0], v + (q[1] - v) * m, 1.2 + h + (q[2] - 1.2 - h) * m], A = s(P, 1 - t), B = s(Q, 1 - t), d = .7, o = q => [q[0] + d, q[1], q[2]]; f.face([P, Q, B, A], k); f.face([o(P), o(Q), o(B), o(A)], k); f.face([P, Q, o(Q), o(P)], 0x8a6a38); f.face([A, B, o(B), o(A)], 0x6f5530) } };
  oval(-.4, 2.5, 4.3, .2, 0xa58350, -.12); oval(.5, 1.7, 2.6, .14, 0xc2a066, .02);
  solidCircle(9002.5, -3327, 12.6, 'wall')
});
// Fountain of the Wish, on the roundabout of calle Cartagena.
group(700, () => { const f = frame(8200, -5207, 0); ring(f, 6.2, .55, KERB, -.2); f.tube(0, 0, -.2, 6, 6, .6, 0x7c9156, 24); f.tube(0, 0, .2, 2.6, 2.6, .65, 0xd8d0bf, 16, 0x5f9aa6); f.tube(0, 0, .5, .3, .2, 1.5, 0xd8d0bf, 8); f.tube(0, 0, 1.9, .4, 1.2, .3, 0xd8d0bf, 12, 0x5f9aa6); solidCircle(8200, -5207, 6.2, 'wall') });
// Little basins of the squares: x, z, radius.
for (const [x, z, r] of [[8425, -3369, 2], [8246, -3483, 1.6], [8256, -3973, 2.4], [8173, -3451, 3], [8013.5, -3483.5, 3.2], [7997.5, -3488, 3.2], [7981.5, -3341.5, 1.4], [7983.7, -3397.3, 2.8], [7968, -3326.7, 2.3], [8073.5, -3066, 1.9], [7710, -3795, 1.5], [7509.5, -3571.5, 4], [8618, -4740, 4.4], [9071, -4247, 3.4]]) {
  if (roadGap(x, z) < r || blockedAt(x, z, r * .7)) continue;
  solidCircle(x, z, r);
  add(x, z, detail => {
    const n = detail ? 18 : 9;
    cylinder(x, z, -.3, r, .85, 0xd2c8b4, n); cylinder(x, z, .55, r + .08, .1, 0xe3dbca, n); cylinder(x, z, .5, r - .28, .17, 0x6aa6b2, n);
    cylinder(x, z, .5, .3, 1, 0xd2c8b4, 8); cylinder(x, z, 1.45, r * .34, .16, 0xe3dbca, n); cylinder(x, z, 1.6, .14, .55, 0xd2c8b4, 6);
    if (detail) for (let i = 0; i < 6; i++) { const a = i * PI / 3; cylinder(x + r * .55 * cos(a), z + r * .55 * sin(a), .6, .035, .8, 0xe8f2f4, 4) }
  })
}
// Brick beds of the avenue before the frontier.
for (const [x, z] of [[8276.5, -2905.5], [8294.5, -2905], [8342.5, -2905]]) if (roadGap(x, z) > 1.5) { solidBox(x, z, 15, 2, 0); add(x, z, () => { box(x, -.3, z, 15, .85, 2, BRICK); box(x, .55, z, 14.5, .06, 1.5, 0x6f8a4a) }) }

// Hoardings over the low bar before the frontier.
for (const [x, z, a] of [[8277, -2888, .1], [8291, -2888.4, -.1]]) add(x, z, detail => localFrame(x, z, a, () => { for (const u of [-3.2, 0, 3.2]) box(u, 3, 0, .22, 9.4, .22, 0x5f6468); box(0, 7.4, .2, 9, 5, .16, 0xe9ecec); box(0, 7.4, -.2, 9, 5, .16, 0xdfe6ea); if (detail) { box(0, 9.9, .31, 8.2, 1.3, .04, 0x2f6f9c); box(-1.8, 8, .31, 4.4, .5, .04, 0xc9702e) } }));

// ---- statues: a bronze on its plinth ----
// kind: s standing, m seated, b bust, a abstract block of steel.
for (const [x, z, kind, a = 0] of [[8383, -2997, 'a', .4], [8046, -3347, 's', 1.2], [8022, -3390, 'a', 0], [8012, -3389, 's', 0], [8027, -3387, 's', .3], [8495, -3733, 'b', 0], [8377, -4166, 'b', 1], [8584, -4506, 'b', 0], [8590, -3207, 's', .8], [8610, -3423, 'a', .5], [8702, -3637, 'b', 1.4], [7685, -3352, 'm', 2.2], [7726, -3512, 's', 0], [8500, -3578, 'a', 1], [9243, -5154, 's', .2], [8088, -3380, 'a', .2]]) {
  if (roadGap(x, z) < .8 || blockedAt(x, z, .7)) continue;
  solidCircle(x, z, .7);
  add(x, z, detail => localFrame(x, z, a, () => {
    const H = kind === 'b' ? 1.45 : kind === 'm' ? .5 : .9, w = kind === 'b' ? .6 : 1.15;
    box(0, -.1, 0, w + .3, .25, w + .3, 0xb9b0a0); box(0, .15, 0, w, H - .15, w, 0xd3cbbb);
    if (kind === 'a') { box(-.25, H, 0, .28, 2.4, .5, 0x6f7a80); box(.25, H + .3, 0, .3, 1.6, .45, 0x8a5a3a); box(0, H + 2, .05, 1.1, .3, .3, 0x6f7a80); return }
    const y = kind === 'b' ? H - .85 : kind === 'm' ? H - .1 : H;
    if (kind === 's') { for (const u of [-.12, .12]) box(u, y, 0, .18, .85, .22, BRONZE) }
    if (kind === 'm') { box(0, y, -.1, .7, .5, .5, 0x6f5a40); for (const u of [-.14, .14]) { box(u, y + .45, .15, .18, .17, .55, BRONZE); box(u, y, .4, .17, .5, .18, BRONZE) } }
    const t = kind === 'm' ? y + .5 : y + .85;
    box(0, t, 0, kind === 'b' ? .4 : .48, kind === 'b' ? .4 : .66, .28, BRONZE); const n = t + (kind === 'b' ? .4 : .66);
    cylinder(0, 0, n, .07, .1, BRONZE, 6); cylinder(0, 0, n + .06, .13, .27, BRONZE, detail ? 9 : 5);
    if (kind !== 'b' && detail) for (const u of [-1, 1]) box(u * .3, t + .05, kind === 'm' ? .12 : 0, .13, .58, .16, BRONZE)
  }))
}

// ---- playgrounds ----
const RUBBER = ['#b5563f', '#3f7f9a', '#c9a23c', '#5f8a4c'];
const GAMES = [
  // Tower with a slide.
  (detail, q) => {
    const k = [0xc8452f, 0x2f7f9a, 0xe0a030][floor(q * 3)];
    for (const u of [-1, .3]) for (const v of [-.65, .65]) box(u, 0, v, .12, 2.7, .12, 0x7a5a3a);
    box(-.35, 1.3, 0, 1.5, .1, 1.5, 0xd9a23a);
    for (const s of [-1, 1]) tri([-1.2, 2.7, s * .8], [.5, 2.7, s * .8], [-.35, 3.5, 0], k, s > 0 ? 1.05 : .85);
    quad([-1.2, 2.7, -.8], [-1.2, 2.7, .8], [-.35, 3.5, 0], [-.35, 3.5, 0], k, .9); quad([.5, 2.7, -.8], [.5, 2.7, .8], [-.35, 3.5, 0], [-.35, 3.5, 0], k, 1);
    quad([.35, 1.36, -.32], [.35, 1.36, .32], [2.6, .2, .32], [2.6, .2, -.32], 0xe8c33c, 1.1);
    if (detail) for (const v of [-.36, .36]) quad([.35, 1.36, v], [2.6, .2, v], [2.6, .45, v], [.35, 1.6, v], k)
  },
  // Swings.
  detail => { for (const u of [-1.7, 1.7]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(u, i * .55, s * (.9 - i * .22), .09, .6, .16, 0x2f7f9a); box(0, 2.2, 0, 3.6, .1, .1, 0xc8452f); if (detail) for (const u of [-.8, .8]) { box(u, .5, 0, .5, .06, .22, 0x23292b); for (const s of [-.22, .22]) box(u + s, .55, 0, .02, 1.65, .02, 0x8f979a) } },
  // Springers.
  (detail, q) => { for (const [u, k] of [[-.8, 0xe0a030], [.8, 0x4f9a5a]]) { cylinder(u, 0, 0, .1, .45, 0x4a4f51, 6); box(u, .45, 0, .3, .5, 1, k); box(u, .95, .32, .24, .4, .3, k) } }
];
const HALF = [2.6, 2, 1.3];
let built = 0;
// x, z, half length, half width, bearing, colour of the ground
for (const [x, z, L, W, a, k] of [[8236, -3378, 5, 2.6, 0, 2], [8226, -3343, 4.5, 4, 0, 0], [8195, -3951, 10, 7, .1, 1], [8028, -3214, 7, 5, 0, 0], [8532, -4204, 4, 3.4, 0, 3], [8522, -4206, 2.6, 2.4, 0, 0], [8309, -3244, 4.6, 3.8, 0, 1], [9040, -3541, 6, 10, 0, 2], [9069, -4500, 12, 5, 1.05, 1], [8655.5, -4524, 5.6, 4.2, 1.3, 0], [8660, -4542, 5.6, 4, 1.3, 1], [9082, -5160, 13, 5, -.25, 0], [8999, -5062, 6.6, 4.6, -.15, 2], [8985, -5064, 4.6, 4, -.2, 0], [8104, -6524, 6, 9, 0, 3], [8088, -5025, 3, 2.6, 0, 1], [8100, -5027, 3.6, 2.6, .1, 0], [8147, -5027, 3.4, 9, .05, 1], [8156, -5027, 2.8, 9, .05, 2], [8732, -4800, 4.6, 4, .1, 0], [7702, -3252, 12, 5, -.97, 1], [7805, -3047, 6, 8, .35, 0], [7552, -3664, 5, 5.4, .3, 1], [7142, -3909, 4.4, 4.4, .5, 2], [9497, -8231, 7, 20, .06, 0], [9520, -7940, 26, 12, -.6, 3], [8432, -2940, 28, 11, -.2, -1], [8059, -3320, 24, 6, -.7, -1], [8424, -3186, 7, 8, 0, 1]]) {
  const f = (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
  if (k >= 0) {
    const r = hypot(L, W);
    paint([x - r, z - r, x + r, z + r], 6, c => { c.save(); c.translate(x, z); c.rotate(a); c.fillStyle = '#cfc6b4'; c.fillRect(-L - .3, -W - .3, 2 * L + .6, 2 * W + .6); c.fillStyle = RUBBER[k]; c.fillRect(-L, -W, 2 * L, 2 * W); c.fillStyle = RUBBER[(k + 2) % 4]; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse((luck(x, i) - .5) * L * 1.4, (luck(z, i) - .5) * W * 1.4, 1.1 + L * .12, .8 + W * .14, i, 0, 7); c.fill() } c.restore() })
  }
  // Games in a loose grid; benches on two edges.
  for (let u = -L + 2.8, i = 0; u <= L - 1.2; u += 5.6) for (let v = -W + 2; v <= W - 1; v += 5.2, i++) {
    const g = i ? floor(luck(x + u, z + v) * 3) : 0, [X, Z] = f(u, W < 3.2 ? 0 : v), t = a + floor(luck(z + v, x + u) * 4) * PI / 2;
    if (hypot(X - x, Z - z) > hypot(L, W) - 1 && L > 4 || roadGap(X, Z) < HALF[g] || y0(X, Z) < .4 || blockedAt(X, Z, HALF[g] * .8)) continue;
    solidBox(X, Z, HALF[g] * 2, g ? 1.6 : 2, t); built++;
    add(X, Z, detail => localFrame(X, Z, t, () => GAMES[g](detail, luck(X, Z))))
  }
  for (const s of [-1, 1]) { const [X, Z] = f(0, s * (W + 1.3)); if (roadGap(X, Z) > 1 && !blockedAt(X, Z, 1.2)) bench(X, Z, a + (s > 0 ? PI : 0)) }
}

// ---- Levante promenade, southern half ----
// Brick-red squares between pale bands, a white kerb wall in pieces towards
// the sand, white benches, tall lamps and salt-burnt trees on the road side.
{
  const AXIS = [[9062, -2783], [9071, -2800], [9077, -2815], [9080, -2832], [9083.5, -2870], [9087, -2905], [9091, -2940], [9095, -2980], [9119, -3225], [9127.5, -3296], [9131, -3306], [9146, -3320], [9158, -3332]];
  const at = [];
  for (let i = 1, rest = 0; i < AXIS.length; i++) {
    const [x, z] = AXIS[i - 1], [X, Z] = AXIS[i], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    let t = rest; for (; t < d; t += 5) at.push([x + u * t, z + v * t, u, v]); rest = t - d
  }
  for (let k = 0; k < at.length; k += 12) {
    const part = at.slice(k, k + 13), xs = part.map(p => p[0]), zs = part.map(p => p[1]);
    paint([Math.min(...xs) - 5, Math.min(...zs) - 5, max(...xs) + 5, max(...zs) + 5], 5, c => {
      for (const [x, z, u, v] of part) {
        c.save(); c.transform(u, v, -v, u, x, z);
        c.fillStyle = '#c9bfae'; c.fillRect(-.3, -3.2, 5.7, 6.4); c.fillStyle = '#94604f'; c.fillRect(.35, -2.2, 4.3, 4.4);
        c.restore()
      }
    })
  }
  // The sand lies on the +v side of (u, v) turned right: x grows seawards.
  const bare = (x, z, q) => add(x, z, detail => localFrame(x, z, q * 6, () => {
    // Five limbs, each ending in a tuft of twigs, make a round crown.
    const h = 1.6 + q * .4, n = detail ? 13 : 5, spike = (A, B, w, k) => { const a = Math.atan2(B[2] - A[2], B[0] - A[0]); tri([A[0] - w * sin(a), A[1], A[2] + w * cos(a)], [A[0] + w * sin(a), A[1], A[2] - w * cos(a)], B, 0x54473d, k) };
    cylinder(0, 0, 0, .09, h, 0x5a4c40, 6);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26, r = i ? .55 : .1, L = [r * cos(a), h + (i ? .75 : 1.1) + .2 * luck(i, x), r * sin(a)];
      spike([0, h - .1, 0], [L[0] * 1.3, L[1] + .3, L[2] * 1.3], .07, .8);
      for (let j = 0; j < n; j++) { const b = j * 2.4 + i, e = -.35 + 1.5 * luck(j + i * 7, z), R = .75; spike([L[0] * .8, L[1] - .15, L[2] * .8], [L[0] + R * cos(b) * cos(e), L[1] + R * sin(e), L[2] + R * sin(b) * cos(e)], detail ? .03 : .08, .75 + .35 * luck(j, i)) }
    }
  }));
  at.forEach(([x, z, u, v], i) => {
    const sea = [-v, u][0] > 0 ? 1 : -1, off = o => [x - v * sea * o, z + u * sea * o], q = luck(x, z), a = Math.atan2(v, u);
    const free = (p, r) => roadGap(...p) > .5 && y0(...p) > .5 && !blockedAt(...p, r);
    const w = off(3.6);
    if (i % 9 > 1 && free(w, .4)) { solidBox(...w, 5, .4, a); add(...w, () => localFrame(...w, a, () => { box(0, -.3, 0, 5.02, .8, .36, 0xf0eee6) })) }
    const t = off(-4);
    if (i % 2 === 0 && free(t, .5)) { solidCircle(...t, .16, 'post'); bare(...t, q) }
    if (i % 6 === 3) { const l = off(-3.1); if (free(l, .4)) { solidCircle(...l, .14, 'post'); add(...l, () => localFrame(...l, a, () => { cylinder(0, 0, 0, .1, 8.5, 0xeceeec, 7); box(0, 8.45, -.5, .3, .1, 1.1, 0x8d9294) })) } }
    if (i % 6 === 0) { const b = off(2.4); if (free(b, 1)) { solidBox(...b, 1.8, .5, a); add(...b, () => localFrame(...b, a, () => { box(0, .38, 0, 1.8, .12, .5, 0xf3f1ea); for (const o of [-.7, .7]) box(o, 0, 0, .2, .4, .42, 0xe2dfd5) })) } }
    // The other pavement of the avenue has the same trees.
    if (i % 2 && z > -3215 && z < -2830) for (let o = -14; o > -30; o -= .5) { const p = off(o); if (roadGap(...p) > 1.6) { if (free(p, .5)) { solidCircle(...p, .16, 'post'); bare(...p, q) } break } }
  })
}

export const lineaplazas = { get games() { return built } };
