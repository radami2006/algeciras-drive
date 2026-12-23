import { cos, floor, hypot, max, sin } from '../core/network.js';
import { floorObstacle } from '../core/roam.js';
import { elevation } from '../core/terrain.js';
import { beam, block, face } from './monument.js';

// Pontoons and small craft for the marinas and the fishing beaches of the
// isthmus. Generic hulls, drawn into the landmark mesh of the caller; no real
// boat, name or builder is copied.
const luck = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };

// Hull along a (0 = bow to +x turned by a), from its waterline y.
function hull(x, y, z, l, w, h, a, side, deck, sheer = .35) {
  const c = cos(a), s = sin(a), at = (u, v, t) => [x + u * c - v * s, y + t, z + u * s + v * c];
  const plan = [[-.5, .42], [-.2, .5], [.15, .46], [.36, .26], [.5, 0]];
  const top = plan.map(([u, v], i) => [u * l, v * w, h + (i > 2 ? sheer * (i - 2) * .5 : 0)]), foot = plan.map(([u, v]) => [u * l * .93, v * w * .72, -.4]);
  for (const q of [1, -1]) for (let i = 0; i < 4; i++) {
    const m = (p) => at(p[0], p[1] * q, p[2]);
    face([m(foot[i]), m(foot[i + 1]), m(top[i + 1]), m(top[i])], side)
  }
  face([at(top[0][0], top[0][1], h), at(top[0][0], -top[0][1], h), at(foot[0][0], -foot[0][1], -.4), at(foot[0][0], foot[0][1], -.4)], side);
  face([...top.map(p => at(p[0], p[1], p[2] - .12)), ...top.slice(0, 4).reverse().map(p => at(p[0], -p[1], p[2] - .12))], deck);
  return at
}
const WHITE = [0xf4f3ee, 0xf4f3ee, 0xe9ecec, 0x23364a, 0xf1ead8, 0x8f2f2a];
// kind: 'sail', 'motor' or 'yacht'.
function boat(x, z, l, a, kind, seed = x + z) {
  const r = luck(seed, l), w = kind === 'yacht' ? l * .24 : l * .31, h = .55 + l * .055, tone = WHITE[floor(r * WHITE.length)];
  const at = hull(x, .1, z, l, w, h, a, tone, 0xd9cdb2);
  const box = (u, v, t, L, W, H, k) => { const [X, , Z] = at(u, v, 0); block(X, .1 + t, Z, L, H, W, k, a) };
  if (kind === 'sail') {
    box(l * .06, 0, h - .1, l * .34, w * .5, .5, 0xf2f1ec);
    box(l * .06, 0, h + .05, l * .3, w * .53, .18, 0x26343c);
    const m = at(l * .1, 0, 0), H = l * 1.18;
    block(m[0], h, m[2], .13, H, .13, 0xd4d7d6, a);
    box(-l * .13, 0, h + 1.15, l * .42, .28, .3, [0x2f5f8a, 0xe9e4d5, 0x7a2f2a][floor(r * 3)]);
    beam([m[0], h + H, m[2]], at(l * .47, 0, h + .4), .05, 0x6b7274);
    beam([m[0], h + H, m[2]], at(-l * .46, 0, h + .2), .05, 0x6b7274)
  } else {
    const tiers = kind === 'yacht' ? 3 : 1;
    for (let k = 0; k < tiers; k++) {
      const L = l * (.52 - k * .11), W = w * (.8 - k * .12), u = -l * (.02 + k * .05), t = h - .1 + k * 1.75;
      box(u, 0, t, L, W, 1.6, 0xf4f3ee);
      box(u + L * .02, 0, t + .7, L * .97, W + .06, .55, 0x1f2c34)
    }
    if (kind === 'yacht') { box(-l * .16, 0, h + 5, .9, .5, 1.7, 0xe3e6e4); box(-l * .16, 0, h + 5.5, .2, w * .4, .15, 0xe3e6e4) }
    else box(-l * .02, 0, h + 1.5, l * .4, w * .7, .1, 0xf4f3ee)
  }
}
// Open wooden boat of the beach fishermen: high bow, bright strakes. y is the
// keel, so it can lie on the sand (heel leans it over).
const PAINT = [[0x2f6f9c, 0xf1efe6], [0xf1efe6, 0x2f7f6a], [0xb23a2c, 0xf1efe6], [0x3f8f62, 0xf0c24a], [0xf0c24a, 0x2f6f9c], [0xe9e4d5, 0xb23a2c]];
function patera(x, y, z, l, a, seed = x) {
  const [main, trim] = PAINT[floor(luck(seed, z) * PAINT.length)], w = l * .32, c = cos(a), s = sin(a), at = (u, v, t) => [x + u * c - v * s, y + t, z + u * s + v * c];
  const plan = [[-.5, .34, .82], [-.25, .48, .72], [.1, .5, .72], [.34, .3, .9], [.5, 0, 1.25]], foot = plan.map(([u, v]) => [u * l * .88, v * w * .5, 0]);
  for (const q of [1, -1]) for (let i = 0; i < 4; i++) {
    const A = plan[i], B = plan[i + 1], p = (P, f, k) => { const F = foot[plan.indexOf(P)], u = P[0] * l, v = P[1] * w; return at(F[0] + (u - F[0]) * k, (F[1] + (v - F[1]) * k) * q, P[2] * k) };
    face([p(A, 0, 0), p(B, 0, 0), p(B, 0, .68), p(A, 0, .68)], main);
    face([p(A, 0, .68), p(B, 0, .68), p(B, 0, 1), p(A, 0, 1)], trim)
  }
  const T = plan[0];
  face([at(-l * .5, T[1] * w, T[2]), at(-l * .5, -T[1] * w, T[2]), at(-l * .44, -w * .17, 0), at(-l * .44, w * .17, 0)], main);
  // Bottom boards and thwarts.
  face([at(-l * .44, w * .3, .3), at(l * .2, w * .36, .3), at(l * .4, 0, .4), at(l * .2, -w * .36, .3), at(-l * .44, -w * .3, .3)], 0x9b7a50);
  for (const u of [-.28, 0, .22]) { const [X, , Z] = at(u * l, 0, 0); block(X, y + .5, Z, .24, .07, w * (u > .2 ? .6 : .88), 0xb08a5a, a) }
}
// Inshore fishing boat with its wheelhouse, for the harbour of La Atunara.
function trawler(x, z, l, a, seed = x) {
  const [main, trim] = PAINT[floor(luck(seed, z) * PAINT.length)], w = l * .33, h = l * .12;
  const at = hull(x, .1, z, l, w, h, a, main, 0x9b7a50, l * .1);
  const box = (u, v, t, L, W, H, k) => { const [X, , Z] = at(u, v, 0); block(X, .1 + t, Z, L, H, W, k, a) };
  box(-l * .12, 0, h - .1, l * .24, w * .56, 2.1, 0xf1efe6);
  box(-l * .12, 0, h + 1.15, l * .25, w * .58, .5, 0x22323a);
  box(-l * .12, 0, h + 2, l * .28, w * .64, .12, trim);
  const m = at(l * .08, 0, 0);
  block(m[0], h, m[2], .14, l * .55, .14, 0xc9c4b4, a);
  beam([m[0], h + l * .5, m[2]], at(l * .46, 0, h + .9), .05, 0x4a4f50);
  beam([m[0], h + l * .5, m[2]], at(-l * .4, 0, h + 1.6), .05, 0x4a4f50);
  box(-l * .36, 0, h, l * .1, w * .5, .8, 0x5b6b70);
  for (let k = 0; k < 3; k++) box(l * (.16 + k * .06), (k - 1) * w * .12, h - .05, .7, .5, .4, [0x2f7f8f, 0xd9702e, 0x3f8f62][k])
}

// Floating walkway from (x, z) to (X, Z), with berths on one or both sides.
// size: length of the boats; mix: share of sailing boats.
function pontoon(x, z, X, Z, { size = 9, sides = [1, -1], mix = .5, wide = 2, fill = .8, gap = 0, big = false } = {}) {
  const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, a = Math.atan2(v, u), wet = (p, q) => elevation(p, q) < .15;
  block((x + X) / 2, .05, (z + Z) / 2, d, .5, wide, 0xb9ae98, a);
  block((x + X) / 2, .1, (z + Z) / 2, d + .1, .3, wide + .12, 0x8d9290, a);
  const step = size * .36 + 1.1, n = floor((d - 3 - gap) / step);
  for (const s of sides) for (let i = 0; i < n; i++) {
    const t = gap + 2 + step * (i + .5), r = luck(x + i * 3 + s, z), l = size * (.8 + .32 * r), off = wide / 2 + .7 + l / 2;
    const bx = x + u * t - v * s * off, bz = z + v * t + u * s * off;
    if (i % 2 === 0) block(x + u * (t + step / 2) - v * s * (wide / 2 + size * .36), .1, z + v * (t + step / 2) + u * s * (wide / 2 + size * .36), .6, .3, size * .72, 0xb9ae98, a);
    if (r * 7 % 1 > fill || !wet(bx, bz) || !wet(bx - v * s * l * .5, bz + u * s * l * .5)) continue;
    const kind = big ? 'yacht' : r * 13 % 1 < mix ? 'sail' : 'motor';
    boat(bx, bz, l, a + (s > 0 ? 1 : -1) * Math.PI / 2 * (r * 29 % 1 < .7 ? 1 : -1), kind, bx + bz)
  }
  for (let t = 6; t < d; t += 12) block(x + u * t, .5, z + v * t, .22, .95, .22, 0xe9ecec, a);
  const p = u * wide * .6, q = v * wide * .6;
  floorObstacle([x - q, z + p, X - q, Z + p, X + q, Z - p, x + q, z - p], .56);
  return max(1, n)
}

export { boat, hull, luck, patera, pontoon, trawler };
