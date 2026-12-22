import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cells, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { boulder } from '../scene/vegetation.js';
import { getares } from './getares.js';
import { taller } from './taller.js';
register({ get playa() { return playa } });

// What people and the sea leave on the sand of Getares: parasols, hired
// loungers, boats of the shore fishermen, pedal boats, nets for games, bathing
// buoys and the rocks at both ends of the beach. Generic furniture on the
// mapped sand; the positions are approximate and no business is copied.
// The way of the second mission, from the road at (-433, 3646) to the water at
// (-250, 3600), stays free of anything solid.
const playa = (() => {
  const { SHORE, inBeach, clear, chiringuito, boardwalk, lifeguard, P, at, WALK, SHOPS } = getares;
  const luck = (a, b = 0) => {
    let h = Math.imul(floor(a * 97) ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(floor(b * 89) + 0x2f6e2b1, 0x85ebca77);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296
  };
  function site(x, z, fn) { const k = key(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(fn) }

  // Frame of the shore at z, d metres from the water: +n looks at the sea.
  function shore(z, d) {
    let i = 1;
    while (i < SHORE.length - 2 && SHORE[i][1] < z) i++;
    const a = SHORE[max(0, i - 3)], b = SHORE[min(SHORE.length - 1, i + 3)], A = SHORE[i - 1], B = SHORE[i], t = max(0, min(1, (z - A[1]) / (B[1] - A[1])));
    const l = hypot(b[0] - a[0], b[1] - a[1]), tx = (a[0] - b[0]) / l, tz = (a[1] - b[1]) / l, nx = -tz, nz = tx;
    return { x: A[0] + (B[0] - A[0]) * t - nx * d, z: z - nz * d, p: { tx, tz, nx, nz } }
  }
  const taken = [];
  const free = (x, z, r) => inBeach(x, z) && elevation(x, z) > .95 && elevation(x, z) < 4 && !taken.some(([X, Z, R]) => hypot(X - x, Z - z) < R + r) && (nearest(x, z)?.dist ?? 99) > 6;
  for (const s of SHOPS) for (const d of [8, 14, 19]) { const c = at(s, d); taken.push([c.x, c.z, 6.5]) }
  for (const s of WALK) for (let d = 4; d < 30; d += 4) { const c = at(s, d); taken.push([c.x, c.z, 2.2]) }
  // Nothing solid or low in the way of the car and the swimmer of P02.
  for (let i = 0; i <= 24; i++) taken.push([-433 + 200 * i / 24, 3646 - 52 * i / 24, 5]);

  // South of the promenade: two more bars and four ways to the water.
  for (const [z, k] of [[3795, 1], [4215, 3]]) { const c = shore(z, 46); chiringuito(c, k); taken.push([c.x + c.p.nx * 12, c.z + c.p.nz * 12, 12]) }
  for (const z of [3725, 3868, 4150, 4400]) { const c = shore(z, 40); boardwalk(c); for (let d = 4; d < 34; d += 4) taken.push([c.x + c.p.nx * d, c.z + c.p.nz * d, 2.6]) }
  for (const z of [3760, 3940, 4120, 4300, 4470]) { const c = shore(z, 27); lifeguard(c); for (const d of [12, 18]) taken.push([c.x + c.p.nx * d, c.z + c.p.nz * d, 3]) }

  // ----------------------------------------------------------- parasols --
  const CLOTH = [0x2f7fa8, 0xd0503a, 0xf0c24a, 0x3f8f62, 0xe88a3a, 0xf2efe4, 0xb23a5e, 0x5fb0b5];
  function parasol(x, z, r, a, tone, other, detail) {
    const y = elevation(x, z), n = detail ? 8 : 5, lean = .22, cx = x + lean * cos(a), cz = z + lean * sin(a);
    quad([x - .025, y, z], [x + .025, y, z], [cx + .025, y + 2.05, cz], [cx - .025, y + 2.05, cz], 0xe4e2da, 1);
    if (detail) quad([x, y, z - .025], [x, y, z + .025], [cx, y + 2.05, cz + .025], [cx, y + 2.05, cz - .025], 0xe4e2da, .85);
    for (let i = 0; i < n; i++) {
      const b = a + i * 2 * PI / n, c = b + 2 * PI / n, Y = q => y + 1.72 - .3 * r * cos(q - a) * .5;
      tri([cx, y + 2.12, cz], [cx + r * cos(b), Y(b), cz + r * sin(b)], [cx + r * cos(c), Y(c), cz + r * sin(c)], i & 1 ? other : tone, .96 + .12 * sin(b))
    }
  }
  function towel(x, z, a, tone, stripe) {
    const y = elevation(x, z) + .05, u = [cos(a), sin(a)], v = [-u[1], u[0]], q = (s, t) => { const X = x + u[0] * s + v[0] * t, Z = z + u[1] * s + v[1] * t; return [X, elevation(X, Z) + .05, Z] };
    quad(q(-.9, -.42), q(.9, -.42), q(.9, .42), q(-.9, .42), tone, 1.05);
    for (const s of [-.7, .55]) quad(q(s, -.42).map((k, i) => i === 1 ? k + .015 : k), q(s + .16, -.42).map((k, i) => i === 1 ? k + .015 : k), q(s + .16, .42).map((k, i) => i === 1 ? k + .015 : k), q(s, .42).map((k, i) => i === 1 ? k + .015 : k), stripe, 1.05);
    return y
  }
  function chair(x, z, a, tone) {
    localFrame(x, z, a, () => {
      const y = .02;
      quad([-.28, y + .3, -.3], [.28, y + .3, -.3], [.28, y + .36, .28], [-.28, y + .36, .28], tone, 1);
      quad([-.28, y + .3, -.3], [.28, y + .3, -.3], [.28, y + .92, -.55], [-.28, y + .92, -.55], tone, .9);
      for (const s of [-.29, .29]) { box(s, 0.01, .2, .03, .35, .03, 0xd9dcdc); box(s, 0.01, -.35, .03, .5, .03, 0xd9dcdc) }
    })
  }
  // Each party: a parasol, two or three towels, a cool box and sometimes chairs.
  function party(x, z, i) {
    const r = luck(x, z), a = r * 6.28, tone = CLOTH[floor(luck(z, x) * 8)], other = luck(i, 3) < .55 ? 0xf5f2e8 : tone;
    add(x, z, detail => {
      parasol(x, z, 1 + .25 * r, a, tone, other, detail);
      if (!detail) return;
      const n = low ? 1 : 2 + (r > .6), b = -.35 + .7 * luck(i, 5);
      for (let k = 0; k < n; k++) towel(x - 1.2 + k * 1.15, z + (k % 2 ? 1.15 : -1.05), b + .12 * k, CLOTH[(floor(r * 40) + k * 3) % 8], 0xf3efe2);
      if (low) return;
      box(x + .55, .01, z + .2, .42, .32, .28, luck(i, 9) < .5 ? 0x2f6fa0 : 0xd0503a, r); box(x + .55, .33, z + .2, .44, .06, .3, 0xf3f1ea, r);
      if (r > .45) for (const s of [-1, 1]) chair(x + 1.5, z + s * .55, PI / 2 + .3 * s, CLOTH[(floor(r * 70) + 2) % 8])
    })
  }
  let count = 0;
  for (let z = 3205; z < 4530; z += 5.2) for (const row of [0, 1, 2]) {
    // Full near the promenade and the bars, almost empty towards the river.
    const crowd = (z < 3660 ? .62 : z < 3830 || z > 4170 && z < 4260 ? .5 : .17) * [1, .72, .4][row];
    if (luck(z, row) > crowd) continue;
    const c = shore(z + 3 * luck(row, z), 9.5 + row * 6.5 + 3.5 * luck(z, row + 7));
    if (!free(c.x, c.z, 2.1)) continue;
    taken.push([c.x, c.z, 2.1]); party(c.x, c.z, count++)
  }

  // Loungers for hire under thatch, in two rows before three of the bars.
  function hire(c, cols, tone) {
    const { p } = c, turn = atan2(-p.nx, p.nz);
    for (let i = 0; i < cols; i++) for (const row of [0, 1]) {
      const u = (i - (cols - 1) / 2) * 4.1, v = row * 4.4, x = c.x + p.tx * u + p.nx * v, z = c.z + p.tz * u + p.nz * v;
      if (!free(x, z, 1.4)) continue;
      taken.push([x, z, 2]);
      add(x, z, detail => localFrame(x, z, turn, () => {
        cylinder(0, 0, 0.01, .05, 2.2, 0x8a6a43, 5);
        const n = detail ? 9 : 5;
        for (let k = 0; k < n; k++) {
          const a = k * 2 * PI / n, b = a + 2 * PI / n;
          tri([0, 2.65, 0], [1.35 * cos(a), 1.98, 1.35 * sin(a)], [1.35 * cos(b), 1.98, 1.35 * sin(b)], k & 1 ? 0xb99a58 : 0xc8aa68, .95 + .12 * sin(a))
        }
        for (const s of [-.85, .85]) {
          box(s, .26, .35, .62, .07, 1.3, tone);
          quad([s - .31, .33, -.3], [s + .31, .33, -.3], [s + .31, .72, -.92], [s - .31, .72, -.92], tone, 1.05);
          if (detail) for (const v of [-.2, .9]) box(s, .01, v, .56, .26, .05, 0xe9e7df)
        }
        if (detail) box(0, .01, .25, .4, .4, .4, 0xe9e7df)
      }))
    }
  }
  for (const [z, d, n, tone] of [[3508, 26, 6, 0x2f7fa8], [3428, 21, 5, 0xe9e2cf], [3822, 24, 5, 0x3f8f62], [4244, 24, 4, 0xe9e2cf]]) hire(shore(z, d), n, tone);

  // ------------------------------------------------- boats on the sand --
  const HULLS = [[3985, 24, 4.6, 0x2f7f92], [3991, 26, 5.1, 0xf2efe6], [3997, 23, 4.4, 0xb5442f], [4004, 25, 5.4, 0x3f7f5a], [4011, 24, 4.7, 0xe0a93a], [4019, 27, 5.2, 0x5b7f9a]];
  HULLS.forEach(([z0, d, L, tone], i) => {
    const c = shore(z0, d), a = atan2(c.p.nx, -c.p.nz) + .5 * (luck(i, 2) - .5), over = i % 3 === 2;
    solidBox(c.x, c.z, 1.7, L, a, 'wall'); taken.push([c.x, c.z, 4]);
    add(c.x, c.z, detail => localFrame(c.x, c.z, a, () => {
      if (!over) { taller.boat(L, 1.8, .82, tone, 0x3a3f40, 0, detail, -.06); if (detail) for (const s of [-.5, .6]) box(s, .34, .1, .07, .05, L * .6, 0xc9a56e, .05); return }
      // Bottom up, on two timbers.
      for (const v of [-1.1, 1.1]) box(0, .01, v, 1.9, .16, .16, 0x7d5a38);
      const S = [[-.5, .05], [-.3, .74], [0, 1], [.3, .95], [.5, .82]];
      for (let k = 1; k < S.length; k++) for (const s of [-1, 1]) {
        const [t, w] = S[k - 1], [T, W] = S[k], y = q => .18 + .72 * (.35 + .65 * q);
        quad([s * w * .9, .17, t * L], [s * W * .9, .17, T * L], [s * W * .72, .62, T * L], [s * w * .72, .62, t * L], tone, s > 0 ? 1 : .85);
        quad([s * w * .72, .62, t * L], [s * W * .72, .62, T * L], [0, y(W), T * L], [0, y(w), t * L], 0xe6dfcc, s > 0 ? 1.05 : .92)
      }
    }))
  });
  // Nets, floats and pots beside them.
  for (const [z0, d, k] of [[3994, 31, 0x2f6b62], [4008, 31, 0x2f5f7a]]) {
    const c = shore(z0, d);
    add(c.x, c.z, detail => {
      blob(c.x, .1, c.z, 1.2, .5, .9, k, 7);
      if (detail) for (let i = 0; i < 7; i++) blob(c.x + 1.1 * cos(i * 2.4), .35 + .15 * sin(i), c.z + .8 * sin(i * 2.4), .13, .13, .13, 0xe07a2f, 5)
    })
  }

  // Pedal boats for hire at the edge of the water.
  for (let i = 0; i < 6; i++) {
    const c = shore(3684 + i * 4.2, 8.5), a = atan2(c.p.nx, -c.p.nz), tone = [0xf0c24a, 0xd0503a, 0x2f7fa8][i % 3];
    solidBox(c.x, c.z, 1.7, 3.2, a, 'wall'); taken.push([c.x, c.z, 2.6]);
    add(c.x, c.z, detail => localFrame(c.x, c.z, a, () => {
      for (const s of [-.62, .62]) { box(s, .02, .1, .46, .46, 2.8, tone); quad([s - .23, .48, -1.3], [s + .23, .48, -1.3], [s + .12, .42, -1.75], [s - .12, .42, -1.75], tone, 1.1); quad([s - .23, .03, -1.3], [s + .23, .03, -1.3], [s + .12, .42, -1.75], [s - .12, .42, -1.75], tone, .8) }
      box(0, .4, .2, 1.3, .1, 1.9, 0xf3f1ea);
      for (const s of [-.33, .33]) { box(s, .5, .55, .52, .12, .5, 0xf3f1ea); box(s, .55, .85, .52, .55, .1, 0xf3f1ea) }
      if (detail) { box(0, .5, -.35, .9, .3, .12, tone); box(0, .8, -.3, .06, .22, .06, 0x33393b) }
    }))
  }

  // Two nets for volleyball and a pair of goals.
  for (const [z0, d] of [[3335, 19], [3905, 25]]) {
    const c = shore(z0, d), { p } = c, Q = (u, v) => [c.x + p.nx * u + p.tx * v, c.z + p.nz * u + p.tz * v];
    for (const [u, v, r] of [[0, 0, 5.5], [0, 6, 4], [0, -6, 4]]) taken.push([...Q(u, v), r]);
    for (const u of [-4.4, 4.4]) solidCircle(...Q(u, 0), .15, 'post');
    site(c.x, c.z, detail => {
      const y = elevation(c.x, c.z), A = Q(-4.4, 0), B = Q(4.4, 0);
      for (const e of [A, B]) cylinder(e[0], e[1], elevation(...e), .05, 2.5, 0xd0503a, 6);
      for (const [h, t, k] of [[2.35, .08, 0xf6f4ec], [1.5, .06, 0xf6f4ec], ...(detail ? [[1.71, .02, 0x3a4042], [1.92, .02, 0x3a4042], [2.13, .02, 0x3a4042]] : [])]) quad([A[0], y + h, A[1]], [B[0], y + h, B[1]], [B[0], y + h + t, B[1]], [A[0], y + h + t, A[1]], k);
      if (!detail) return;
      for (let i = 1; i < 22; i++) { const X = A[0] + (B[0] - A[0]) * i / 22, Z = A[1] + (B[1] - A[1]) * i / 22; quad([X - p.nx * .01, y + 1.5, Z - p.nz * .01], [X + p.nx * .01, y + 1.5, Z + p.nz * .01], [X + p.nx * .01, y + 2.38, Z + p.nz * .01], [X - p.nx * .01, y + 2.38, Z - p.nz * .01], 0x3a4042) }
      const line = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), ox = -(b[1] - a[1]) / l * .04, oz = (b[0] - a[0]) / l * .04; for (let i = 0; i < 6; i++) { const f = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = f(i / 6), n = f((i + 1) / 6), h = q => elevation(...q) + .05; quad([m[0] - ox, h(m), m[1] - oz], [n[0] - ox, h(n), n[1] - oz], [n[0] + ox, h(n), n[1] + oz], [m[0] + ox, h(m), m[1] + oz], 0x2f7fa8) } };
      const k = [Q(-4, -8), Q(4, -8), Q(4, 8), Q(-4, 8)];
      for (let i = 0; i < 4; i++) line(k[i], k[(i + 1) % 4])
    })
  }
  for (const s of [-1, 1]) {
    const c = shore(4090 + s * 17, 22), a = s > 0 ? 0 : PI;
    for (const u of [-1.6, 1.6]) solidCircle(c.x + u, c.z, .12, 'post');
    taken.push([c.x, c.z, 3]);
    add(c.x, c.z, () => localFrame(c.x, c.z, a, () => {
      for (const u of [-1.6, 1.6]) { box(u, 0.01, 0, .1, 2, .1, 0xf6f4ec); quad([u - .03, 2, 0], [u + .03, 2, 0], [u + .03, .05, .95], [u - .03, .05, .95], 0xf6f4ec, .9) }
      box(0, 1.95, 0, 3.3, .1, .1, 0xf6f4ec)
    }))
  }

  // -------------------------------------------------------------- buoys --
  for (let z = 3230; z < 4500; z += 45) {
    const c = shore(z, -68), gate = floor((z - 3230) / 45) % 9 === 4;
    if (elevation(c.x, c.z) > -.2) continue;
    site(c.x, c.z, () => {
      blob(c.x, .1, c.z, .42, .42, .42, gate ? 0xd0392b : 0xf0b62a, 7);
      if (gate) cylinder(c.x, c.z, .3, .05, 1.1, 0xd0392b, 5)
    })
  }

  // -------------------------------------------------------------- rocks --
  // Low reefs at the foot of the slopes that close the beach.
  function reef(z0, z1, n, spread, seed) {
    for (let i = 0; i < n; i++) {
      const c = shore(z0 + (z1 - z0) * luck(i, seed), -5 + spread * luck(seed, i)), r = .6 + 1.7 * luck(i, seed + 5) ** 2;
      const y = elevation(c.x, c.z);
      if (y < -1.6 || (nearest(c.x, c.z)?.dist ?? 99) < 9) continue;
      if (r > .9) solidCircle(c.x, c.z, r * .85, 'wall');
      site(c.x, c.z, detail => boulder(c.x, y - .08, c.z, r, detail))
    }
  }
  reef(2990, 3068, 34, 12, 11);
  reef(4538, 4600, 30, 16, 23);

  // Litter bins in pairs, in sight from the ways to the water.
  for (const z of [3300, 3400, 3500, 3680, 3780, 3880, 4060, 4170, 4330]) {
    const c = shore(z, 30);
    if (!free(c.x, c.z, 1)) continue;
    solidCircle(c.x, c.z, .55, 'post');
    add(c.x, c.z, () => { for (const [s, k] of [[-.42, 0x3f7f5a], [.42, 0xf0c24a]]) { cylinder(c.x, c.z + s, 0.01, .3, .9, k, 8); cylinder(c.x, c.z + s, .91, .32, .07, 0x33393b, 8) } })
  }
  return { count, shore }
})();

export { playa };
