import { modelKit, lerp } from './modelkit.js';

// Ships of the bay, drawn to general proportions of each class. Owners, names
// and colours are invented and come from the livery of each vessel (shipping.js).
// near: the full model; otherwise the silhouette seen from the far shore.
const { PI, abs, cos, max, min, sin } = Math;
const WHITE = 0xf1efe8, GLASS = 0x141d23, GREY = 0x8d9698, DARK = 0x2b3336, BUFF = 0xd9b98a, ORANGE = 0xdb6a24, STEEL = 0x5f6b70;

// Hull with a raked, flared bow and a tapering stern. D is the height of the
// deck, bulwark how far the plating rises over it.
function hull(k, { L, B, D, rake = L * .05, bow = .24, fine = 1.55, sheer = .2, stern = .1, tuck = .4, boot = .13, band = null, bulwark = 0, side = 0xffffff, sideMark = 1, under = 0x7e2f2a, deck = GREY }, near) {
  const T = near ? [0, .012, .04, .08, .13, .19, .26, .36, .62, .82, .91, .97, 1] : [0, .05, .14, .3, .84, 1];
  const rise = t => D * (1 + sheer * max(0, 1 - t / (bow * 1.25)) ** 1.7);
  const top = t => t < bow ? max(.02, (1 - (1 - t / bow) ** 2.1) ** .72) : 1 - stern * max(0, (t - .8) / .2) ** 2;
  const foot = t => { const b = min(.6, bow * fine); return (t < b ? max(.01, 1 - (1 - t / b) ** 1.75) : 1) * (1 - tuck * max(0, (t - .82) / .18) ** 1.6) };
  const heights = near ? [-1.2, 0, boot, .34, .6, .82, 1] : [-1.2, boot, .55, 1];
  const point = (t, h, s) => {
    const y = h < 0 ? h : rise(t) * h, q = max(0, h), b = B / 2 * lerp(foot(t), top(t), q ** 1.35);
    return [s * b, y, -L / 2 + t * L + rake * (1 - q) * max(0, 1 - t / .22) ** 1.4 - (t > .9 ? (1 - q) * (t - .9) * L * .12 : 0)]
  };
  const wet = near ? 2 : 1, stripe = near ? 5 : 9;
  for (const s of [-1, 1]) k.loft(T.map(t => heights.map(h => point(t, h, s))), (i, j) => j < wet ? under : band !== null && j === stripe ? band : side, (i, j) => j < wet ? 0 : band !== null && j === stripe ? 2 : sideMark);
  k.face([...heights.map(h => point(1, h, -1)), ...heights.map(h => point(1, h, 1)).reverse()], side, sideMark);
  const floor = t => rise(t) - (t < bow * 1.1 ? max(bulwark, .02) : .02);
  for (let i = 1; i < T.length; i++) {
    const a = T[i - 1], b = T[i], p = (t, s) => { const q = point(t, floor(t) / rise(t), s); return [q[0] * .97, floor(t), q[2] + (t < .02 ? 1 : 0)] };
    k.face([p(a, -1), p(a, 1), p(b, 1), p(b, -1)], deck)
  }
  return { rise, floor, half: t => B / 2 * top(t) }
}
// Railing along a line on deck.
function rail(k, x, y, z, X, Z, near) {
  if (!near) return;
  for (const h of [.55, 1.05]) k.bar([x, y + h, z], [X, y + h, Z], .045, WHITE, 4);
  const n = max(1, Math.round(Math.hypot(X - x, Z - z) / 5));
  for (let i = 0; i <= n; i++) k.box(lerp(x, X, i / n), y, lerp(z, Z, i / n), .08, 1.08, .08, WHITE)
}
function mast(k, x, y, z, h, near) {
  k.bar([x, y, z], [x, y + h, z + h * .06], .38, WHITE, near ? 6 : 4, .16);
  if (!near) return;
  k.box(x, y + h * .55, z, 5.2, .18, .3, WHITE); k.box(x, y + h * .75, z - .5, 3.4, .24, .34, 0xd7dcdb);
  k.box(x, y + h * .4, z - .7, .9, .8, .9, WHITE); k.bar([x + 1.6, y + h * .55, z], [x + 1.6, y + h * .95, z], .05, WHITE, 4)
}
// A block of cabins: rows of windows on every side.
function block(k, x, y, z, w, h, d, decks, near, c = WHITE) {
  k.box(x, y, z, w, h, d, c);
  const t = h / decks;
  for (let i = 0; i < decks; i++) {
    const v = y + t * i + t * .4, q = t * .32;
    for (const s of [-1, 1]) { k.glaze(x + s * (w / 2 + .03), v, z - d / 2 + .5, z + d / 2 - .5, q); k.glazeAcross(x - w / 2 + .5, x + w / 2 - .5, v, z + s * (d / 2 + .03), q) }
    if (near && i) k.box(x, y + t * i - .08, z, w + .7, .16, d + .7, 0xe2e0d8)
  }
}
function lifeboat(k, x, y, z, s) {
  k.loft([[-3.9, .15], [-3, .95], [0, 1.25], [3, .95], [3.9, .15]].map(([u, r]) => Array.from({ length: 6 }, (_, i) => [x + r * cos(i * PI / 3), y + r * .95 * sin(i * PI / 3) + (r < .5 ? .3 : 0), z + u])), ORANGE, 0, true);
  k.box(x, y + .9, z + 1.6, 1.1, .7, 1.4, ORANGE);
  for (const q of [-2.7, 2.7]) { k.box(x - s * 1.4, y - 1.3, z + q, .3, 3.7, .35, WHITE); k.box(x - s * .6, y + 2.2, z + q, 1.8, .28, .35, WHITE) }
}

const MODELS = {
  // Ro-pax ferry. Hull and after deck keep the sizes of FERRY in harbour.js:
  // 131 m by 24, the deck at 9.7 m open and flat from z = 50 to 63.
  ferry(near) {
    const k = modelKit(), D = 9.62;
    hull(k, { L: 131, B: 24, D, rake: 9, bow: .3, sheer: .34, stern: .05, tuck: .22, band: 0xffffff, side: WHITE, sideMark: 0, under: 0x23343c, deck: 0x4f6d68, bulwark: 1 }, near);
    // Two tiers of saloons, a recess for the boats and the officers' deck.
    const plan = (z0, z1, w, y, h, lean, c = WHITE) => {
      const X = w / 2, n = w * .3;
      const q = [[-X, z1], [-X, z0 + 7], [-n, z0], [n, z0], [X, z0 + 7], [X, z1]];
      for (let i = 0; i < 5; i++) {
        const [a, b] = q[i], [A, B] = q[i + 1], front = i > 0 && i < 4, u = front ? lean : 0;
        k.face([[a, y, b], [A, y, B], [A * (front || i === 4 ? .99 : 1), y + h, B + (i < 4 ? lean : 0)], [a * .99, y + h, b + (i > 0 ? lean : 0)]], c);
        const l = Math.hypot(A - a, B - b), nx = (B - b) / l, nz = -(A - a) / l, o = .04, f = .06, at = (t, v) => [lerp(a, A, t) + nx * o, y + v, lerp(b, B, t) + nz * o + u * v / h];
        k.face([at(f, h * .36), at(1 - f, h * .36), at(1 - f, h * .74), at(f, h * .74)], 0xeceae4, 3, [[0, 0], [l * (1 - 2 * f), 0], [l * (1 - 2 * f), 1], [0, 1]])
      }
      k.face([[X, y, z1], [-X, y, z1], [-X, y + h, z1], [X, y + h, z1]], c);
      k.face(q.map(([x, z], i) => [x * .99, y + h, z + (i > 0 && i < 5 ? lean : 0)]), 0xd3d8d4)
    };
    plan(-46, 49, 23.4, 9.6, 3.1, .9); plan(-44, 48, 23.2, 12.7, 3.1, 1.1);
    plan(-41, 40, 17.6, 15.8, 3, 1); plan(-39, 34, 19.6, 18.8, 2.9, 1.2);
    for (const s of [-1, 1]) {
      // Livery: a sweep of colour along the side, and the name of the line.
      k.face([[s * 12.04, 3.2, 44], [s * 12.04, 3.2, 8], [s * 12.04, 7.9, -8], [s * 12.04, 7.9, 50]], 0xffffff, 1);
      k.face([[s * 12.05, 3.2, 8], [s * 12.05, 3.2, 3.5], [s * 12.05, 7.9, -12.5], [s * 12.05, 7.9, -8]], 0xffffff, 2);
      k.name(s, 12.09, 3.7, 9, 42, 3.7, WHITE);
      if (near) {
        k.glaze(s * 12.06, 7.95, -20, 44, .8, 8);
        k.box(s * 12.1, 9.35, 4, .35, .3, 88, 0x39464c);
        for (const z of [-22, -8, 6, 20]) lifeboat(k, s * 11.1, 17.1, z, s);
        rail(k, s * 11.1, 9.62, 50, s * 11.1, 63, near); rail(k, s * 9.6, 21.7, -28, s * 9.6, 32, near);
        for (const z of [-54, -50]) k.box(s * 4.2, 9.7, z, 1.8, 1.2, 1.6, DARK);
        k.box(s * 7.3, 1.2, 64.9, .7, 7.2, 1, 0xd9a427)
      } else k.box(s * 11.1, 15.9, -1, 1.7, 2.1, 50, ORANGE);
      // Twin funnels with the colours of the line.
      k.loft([[21.7, 0], [27.5, .7], [30.4, 1]].map(([y, q]) => [[2.1, -5], [2.1, 4.6], [-2.1, 4.6], [-2.1, -5]].map(([u, v]) => [s * 6.6 + u * (1 - q * .1), y, 25 + v * (1 - q * .12) + q * 1.4])), 0xffffff, i => i ? 2 : 1, true);
      k.box(s * 6.6, 30.4, 26.4, 3.4, .5, 7, DARK);
      if (near) for (const q of [-2, 0, 2]) k.bar([s * 6.6, 30.6, 26.4 + q], [s * 6.6, 32.4, 27 + q], .38, DARK, 6);
      k.box(s * 13.1, 21.6, -33, 2.6, 3, 4.4, WHITE); k.glaze(s * 14.43, 22.7, -35, -31, 1.3, 4, GLASS)
    }
    // Bridge: a wall of glass leaning outwards over the bow.
    k.box(0, 21.6, -31, 24, 3.1, 8, WHITE);
    k.face([[-12, 22.6, -35.04], [12, 22.6, -35.04], [12, 24.2, -35.5], [-12, 24.2, -35.5]], GLASS, 4);
    k.box(0, 24.7, -31, 25.4, .35, 9.4, 0xdedcd3);
    mast(k, 0, 25, -28, 9, near);
    if (near) { for (const s of [-1, 1]) { k.box(s * 4.5, 25, -29, 1.5, 1.7, 1.5, WHITE); k.box(s * 5, 21.7, 8, 3, 1.6, 5, 0xc9cec9) } rail(k, -11.1, 9.62, 63, 11.1, 63, near); k.bar([0, 12.5, -61], [0, 19, -60], .14, WHITE, 5) }
    // Stern door.
    k.box(0, 1.4, 65.3, 13.6, 6.4, .5, 0x76858a);
    return k
  },
  // Feeder container ship, 212 m.
  container(near) {
    const k = modelKit(), L = 212, D = 12.4;
    const h = hull(k, { L, B: 32, D, rake: 12, bow: .25, sheer: .3, stern: .06, tuck: .3, under: 0x7c3029, deck: 0x6f4236, bulwark: 1.3 }, near);
    // Bays of boxes: the shader paints each container (mark 5).
    const bays = 13, first = -80;
    for (let i = 0; i < bays; i++) {
      const z = first + i * 13.7 + (i > 8 ? 17 : 0), tiers = [2, 4, 5, 5, 4, 6, 5, 6, 4, 5, 6, 4, 3][i], w = i === 0 ? 20 : i === 1 ? 26 : 30;
      if (z > 96) break;
      const y = D + 1.1, H = tiers * 2.6, Z0 = z - 6.1, Z1 = z + 6.1, X = w / 2;
      for (const s of [-1, 1]) {
        k.face([[s * X, y, Z0], [s * X, y, Z1], [s * X, y + H, Z1], [s * X, y + H, Z0]], WHITE, 5, [[0, i], [1, i], [1, i], [0, i]]);
        k.face([[-X, y, z + s * 6.1], [X, y, z + s * 6.1], [X, y + H, z + s * 6.1], [-X, y + H, z + s * 6.1]], WHITE, 5, [[2, i], [2, i], [2, i], [2, i]])
      }
      k.face([[-X, y + H, Z0], [X, y + H, Z0], [X, y + H, Z1], [-X, y + H, Z1]], WHITE, 5, [[3, i], [3, i], [3, i], [3, i]]);
      k.box(0, D, z, w, 1.1, 12.4, STEEL);
      if (near) for (const s of [-1, 1]) for (const x of [-X, -X / 3, X / 3, X]) k.box(x * .99, D, z + 6.85, .5, 8.5, .5, 0x93503a);
      if (near) k.box(0, D + 8.2, z + 6.85, w, .5, .8, 0x93503a)
    }
    block(k, 0, D, 44.5, 27, 21, 12, 7, near);
    k.box(0, D + 21, 44, 33, 2.9, 8, WHITE); k.glazeAcross(-16.2, 16.2, D + 22, 39.96, 1.4, -.2, 4, GLASS);
    for (const s of [-1, 1]) k.glaze(s * 16.54, D + 22, 40.4, 47.4, 1.4, 4, GLASS);
    mast(k, 0, D + 24, 43, 9, near);
    // Funnel behind the house.
    k.box(0, D, 55, 9, 24, 7, 0xffffff, 1); k.box(0, D + 17, 55, 9.1, 3, 7.1, 0xffffff, 2); k.box(0, D + 24, 55, 7.6, 1.6, 5.6, DARK);
    for (const s of [-1, 1]) {
      k.name(s, 16.1, D * .5, -38, 34, 5.2, WHITE);
      if (near) { lifeboat(k, s * 15.2, D + 7, 49, s); for (const z of [-97, -92, 99]) k.box(s * (z < 0 ? 3.4 : 8), h.floor(z < 0 ? .04 : .97), z, 2, 1.4, 2.6, DARK) }
    }
    k.bar([0, D * 1.2, -96], [0, D * 1.2 + 12, -96], .5, BUFF, near ? 6 : 4, .22);
    return k
  },
  // Product tanker, 183 m: pipes and manifold amidships, everything else aft.
  tanker(near) {
    const k = modelKit(), D = 9.6;
    const h = hull(k, { L: 183, B: 32, D, rake: 6, bow: .19, sheer: .22, stern: .1, tuck: .42, boot: .3, under: 0x8c3328, deck: 0x7c3d30, bulwark: 1.1 }, near);
    block(k, 0, D, 66, 25, 14.4, 13, 5, near);
    k.box(0, D + 14.4, 65, 32, 2.8, 8, WHITE); k.glazeAcross(-15.8, 15.8, D + 15.4, 60.96, 1.35, -.2, 4, GLASS);
    mast(k, 0, D + 17.2, 64, 8, near);
    k.box(0, D, 78, 11, 19, 8, 0xffffff, 1); k.box(0, D + 13, 78, 11.1, 3, 8.1, 0xffffff, 2); k.box(0, D + 19, 78, 8, 1.6, 5.6, DARK);
    // Catwalk and cargo lines down the middle.
    k.box(0, D + 2.2, -10, 2, .25, 132, 0xb7bcb4);
    for (const x of near ? [-3.2, -2.1, 2.1, 3.2] : [2.6]) k.bar([x, D + 1.2, -72], [x, D + 1.2, 56], .42, 0xa9b0ab, near ? 6 : 4);
    for (const z of near ? [-4, -1.4, 1.2, 3.8] : [0]) k.bar([-14, D + 1.5, z], [14, D + 1.5, z], near ? .36 : .8, 0xa9b0ab, near ? 6 : 4);
    for (const s of [-1, 1]) {
      // Hose cranes beside the manifold.
      k.bar([s * 7, D, 8], [s * 7, D + 11, 8], .9, BUFF, near ? 8 : 4, .7); k.bar([s * 7, D + 10.6, 8], [s * 7.6, D + 12.4, -9], .45, BUFF, near ? 6 : 4);
      k.name(s, 16.1, D * .42, -22, 34, 4, WHITE);
      if (!near) continue;
      for (let z = -66; z < 56; z += 15) { k.bar([s * 9, D, z], [s * 9, D + 2, z], .55, 0xb9bfb8, 7); k.box(s * 12.5, D, z + 6, 1.7, .9, 1.7, 0x8f9a94) }
      rail(k, s * 15.6, D, -56, s * 15.6, 58, near); lifeboat(k, s * 13.6, D + 6, 68, s);
      k.box(s * 3.4, h.floor(.05), -82, 2, 1.3, 2.6, DARK)
    }
    if (near) for (let z = -68; z < 56; z += 8) k.box(0, D, z, .3, 2.3, .3, 0xb7bcb4);
    k.bar([0, D * 1.15, -80], [0, D * 1.15 + 11, -80], .45, BUFF, near ? 6 : 4, .2);
    return k
  },
  // Harbour tug, 30 m, with its fender round the bow.
  tug(near) {
    const k = modelKit(), D = 3;
    hull(k, { L: 30, B: 11, D, rake: 1.2, bow: .34, fine: 1.15, sheer: .45, stern: .12, tuck: .3, boot: .2, band: 0x191c1e, under: 0x6d2a24, deck: 0x7d4a3a, bulwark: .9 }, near);
    block(k, 0, D - .1, -2, 7, 2.7, 10, 1, near);
    k.box(0, D + 2.6, -3, 5.6, 1, 6, 0xffffff, 2);
    // Wheelhouse, glazed all round.
    k.loft([[2.4, 2.1], [2.75, 2.45]].map(([u, v], i) => [[-u, -v], [u, -v], [u, v], [-u, v]].map(([x, z]) => [x, D + 3.6 + i * 2.1, z - 3.4])), GLASS, 4, true);
    k.box(0, D + 5.7, -3.4, 6, .35, 5.6, WHITE);
    k.bar([0, D + 6, -2.8], [0, D + 11, -2.4], .16, WHITE, 5, .08); k.box(0, D + 8.6, -2.7, 2.4, .12, .2, WHITE);
    for (const s of [-1, 1]) { k.box(s * 2.3, D + 2.6, 2, 1.3, 4.4, 1.7, 0xffffff, 1); k.box(s * 2.3, D + 7, 2, 1.1, .5, 1.4, DARK) }
    if (near) {
      k.box(0, D - .3, 7.6, 2.6, 1.5, 2.2, DARK); k.bar([-1.6, D + .6, 7.6], [1.6, D + .6, 7.6], .75, 0x3d6f8a, 8);
      for (const s of [-1, 1]) for (let z = -7; z <= 12; z += 3.8) k.box(s * 5.5, 1.5, z, .4, 1.1, 1.3, 0x17191a);
      for (let i = -3; i <= 3; i++) k.bar([i * 1.05, D * 1.35, -14.5 + abs(i) ** 1.5 * .5], [i * .9, D * .7, -13.7 + abs(i) ** 1.5 * .62], .5, 0x17191a, 6)
    }
    return k
  },
  pilot(near) {
    const k = modelKit(), D = 1.5;
    hull(k, { L: 15.5, B: 4.8, D, rake: 1.6, bow: .42, sheer: .3, boot: .14, under: 0x22292c, side: 0xffffff, deck: 0x596468, bulwark: .15 }, near);
    k.loft([[1.75, -3, 2.6], [1.5, -1.7, 2.4]].map(([x, a, b], i) => [[-x, a], [x, a], [x, b], [-x, b]].map(([u, v]) => [u, D - .1 + i * 2, v])), GLASS, 4, true);
    k.box(0, D - .1, .1, 3.6, .75, 5.8, ORANGE); k.box(0, D + 1.9, .4, 3.2, .22, 4.6, ORANGE);
    k.bar([0, D + 2, 1.4], [0, D + 4.6, 1.8], .07, WHITE, 5); k.box(0, D + 3, 1.5, 1.7, .14, .3, WHITE);
    for (const s of [-1, 1]) { k.name(s, 2.44, .55, -1.5, 4.5, .85, WHITE); rail(k, s * 1.9, D, -2.6, s * 2, 7, near) }
    return k
  },
  // Coastal fishing boat: high bow, wheelhouse forward, gallows and net drum.
  trawler(near) {
    const k = modelKit(), D = 2.1;
    hull(k, { L: 19, B: 6, D, rake: 1.6, bow: .4, fine: 1.2, sheer: .75, stern: .1, boot: .16, band: 0xffffff, under: 0x6d2b22, deck: 0x9b7a50, bulwark: .7 }, near);
    k.box(0, D - .1, -2.4, 3.7, 2.3, 4.4, WHITE);
    k.loft([[1.6, -3.9, -1], [1.75, -4.15, -.9]].map(([x, a, b], i) => [[-x, a], [x, a], [x, b], [-x, b]].map(([u, v]) => [u, D + 2.2 + i * 1.5, v])), GLASS, 4, true);
    k.box(0, D + 3.7, -2.5, 4, .2, 3.9, 0xffffff, 1);
    k.bar([0, D + 3.8, -1.8], [0, D + 8.6, -1.6], .1, BUFF, 5, .05); k.box(0, D + 6.6, -1.7, 1.6, .1, .14, BUFF);
    for (const s of [-1, 1]) k.bar([s * 2.3, D - .2, 7.6], [s * 1.7, D + 4, 7.9], .12, BUFF, 5);
    k.bar([-1.75, D + 4, 7.9], [1.75, D + 4, 7.9], .12, BUFF, 5);
    if (near) {
      k.bar([0, D + 7.6, -1.7], [0, D + 4, 7.9], .035, DARK, 3); k.bar([0, D + 7.6, -1.7], [0, D + 1.4, -9], .035, DARK, 3);
      k.bar([-1.3, D + .9, 5.4], [1.3, D + .9, 5.4], .8, 0x2f7f6a, 8);
      for (let i = 0; i < 4; i++) k.box(-1.4 + i % 2 * .95, D - .1, 1.2 + (i >> 1) * .8, .85, .5, .65, [0x2f7f8f, 0xd9702e, 0xe9e4d5, 0x2f7f8f][i]);
      k.box(1.5, D - .1, 2, 1, .7, 1.4, ORANGE)
    }
    for (const s of [-1, 1]) k.name(s, 3.02, 1, -4.5, .5, .8, WHITE);
    return k
  },
  // Sloop under main and jib, heeled by the model itself.
  sail(near) {
    const k = modelKit(), D = 1.15;
    hull(k, { L: 11.5, B: 3.6, D, rake: .9, bow: .5, sheer: .2, stern: .25, boot: .16, band: 0xffffff, side: WHITE, sideMark: 0, under: 0x24343d, deck: 0xc9ab7c }, near);
    k.box(0, D - .1, -.6, 1.9, .5, 4, WHITE); for (const s of [-1, 1]) k.glaze(s * .97, D + .08, -2.3, 1.2, .2, 4, GLASS);
    k.bar([0, D, -1.2], [0, 15.4, -1], .09, 0xd4d9d9, 5, .06); k.bar([0, D + 1.2, -1.1], [.9, D + 1.3, 3.6], .07, 0xd4d9d9, 5);
    // Sails with a little belly to leeward.
    const cloth = (a, b, c, belly, mark) => { const rows = [], n = near ? 5 : 2; for (let i = 0; i <= n; i++) { const t = i / n, row = []; for (let j = 0; j <= n; j++) { const u = j / n, p = [0, 1, 2].map(q => lerp(lerp(a[q], b[q], u), c[q], t)); p[0] += belly * sin(PI * u) * sin(PI * min(1, t + .12)) * (1 - t * .5); row.push(p) } rows.push(row) } k.loft(rows, (i, j) => mark && i === 2 ? 0xffffff : 0xf6f4ec, i => mark && i === 2 ? 1 : 0) };
    cloth([0, D + 1.35, -1], [.9, D + 1.4, 3.5], [0, 15.1, -.9], .75, 0); cloth([0, D + .5, -5.4], [.9, D + .7, -.4], [0, 13.6, -1.1], .6, near);
    if (near) { k.bar([0, 13.8, -1.1], [0, D + .3, -5.6], .025, 0x8c9596, 3); k.bar([0, 15.2, -.9], [0, D, 5.5], .025, 0x8c9596, 3); k.box(.4, D - .2, 3.9, .4, 1.25, .4, 0x2b4a63) }
    return k
  }
};
// Length and beam for lights, wakes and collisions, and the height of a hit.
const SHIPS = {
  ferry: { length: 131, beam: 24, top: 22, mast: 34, light: [33, -28] }, container: { length: 212, beam: 32, top: 27, mast: 45, light: [45, 43] },
  tanker: { length: 183, beam: 32, top: 9.6, mast: 34, light: [34.5, 64] }, tug: { length: 30, beam: 11, top: 5, mast: 14, light: [13.8, -2.4] },
  pilot: { length: 15.5, beam: 4.8, top: 3, mast: 6, light: [6, 1.8] }, trawler: { length: 19, beam: 6, top: 4, mast: 10, light: [10.6, -1.6] },
  sail: { length: 11.5, beam: 3.6, top: 2, mast: 15, light: [15.4, -1] }
};

export { MODELS, SHIPS, hull, rail, block, WHITE, GLASS, DARK };
