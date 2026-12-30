import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, cos, floor, hypot, min, nearest, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { cane } from '../scene/vegetation.js';
import { bench, lamp, open, paint, site, tables, tree } from './campo.js';
import { luck, pick, wayNear } from './ladera.js';

// The gaps between the houses of the western quarters, put to use: small
// squares, playgrounds, courts, washing lines and kitchen gardens. The places
// are real open ground on the map (no street, path or building crosses them);
// what stands on each is an interpretation. [use, x, z, radius]
const PLACES = [
  ['domino', -1488, -227, 5.9], ['tendedero', -1386, -161, 8], ['pista', -1734, 7, 16.3], ['tendedero', -1494, -371, 12.3],
  ['plaza', -1260, -95, 16.3], ['pista', -1218, -347, 13.3], ['domino', -1230, 61, 8.7], ['tendedero', -1764, -599, 6.5],
  ['tendedero', -1944, -227, 11.6], ['domino', -2820, 709, 6.8], ['tendedero', -2688, 91, 7.2], ['huerto', -2934, 37, 14.9],
  ['merendero', -2838, 127, 16.3], ['tendedero', -2544, 55, 7.2], ['pista', -2736, 241, 12.9], ['huerto', -2784, 379, 16.3],
  ['domino', -2748, 1597, 6.9], ['tendedero', -2304, 1687, 6.5], ['rincon', -2136, 1843, 8.7], ['tendedero', -2112, 1717, 11.5],
  ['juegos', -3108, 1573, 8.9], ['juegos', -3774, 1357, 15.3], ['domino', -2988, 1549, 6], ['domino', -2892, 1477, 14.6],
  ['plaza', -3552, 1225, 15], ['juegos', -3234, 1357, 14.1], ['plaza', -3456, 1267, 12.3], ['juegos', -3840, 1411, 10.8],
  ['domino', -2946, 1411, 10.8], ['tendedero', -2274, 1795, 11.3], ['rincon', -2898, 1159, 6.7], ['domino', -3252, 1681, 6.8],
  ['huerto', -3474, 1357, 15.3], ['pista', -3774, 1447, 16.3], ['domino', -3078, 1267, 5.9], ['tendedero', -2112, 2677, 5.9],
  ['plaza', -2868, 1333, 9.3], ['domino', -2814, 1393, 8.6], ['tendedero', -2802, 1285, 7.6], ['rincon', -3162, 1069, 6.8],
  ['huerto', -3570, 1381, 16.3], ['plaza', -3636, 1231, 12.3], ['huerto', -3156, 1471, 16.3], ['merendero', -3672, 1309, 14.4],
  ['huerto', -2874, 1639, 16.3], ['rincon', -3042, 2587, 6.8], ['domino', -2946, 1015, 6.5], ['merendero', -3336, 1375, 15.3],
  ['huerto', -2970, 1291, 12.7], ['tendedero', -3348, 1741, 9.3], ['juegos', -3414, 1801, 9.3], ['rincon', -3384, 1279, 6.3],
  ['domino', -2058, 1759, 8.8], ['tendedero', -1668, 1969, 8.7], ['rincon', -1968, 1555, 8.4], ['domino', -1638, 2107, 8.2],
  ['plaza', -1980, 1765, 16.3], ['plaza', -1782, 1795, 10.9], ['pista', -1596, 2023, 16.3], ['tendedero', -1992, 1687, 8.6],
  ['tendedero', -2046, 1627, 10.8], ['pista', -1866, 1783, 16.3], ['huerto', -1824, 2065, 16.3], ['merendero', -1878, 1501, 16.3],
  ['domino', -1896, 1915, 6.8], ['pista', -2046, 2617, 16.3], ['rincon', -2064, 1873, 6.7], ['plaza', -1404, 475, 13.8],
  ['tendedero', -1518, 853, 6.8], ['rincon', -1278, 523, 8.4], ['tendedero', -1464, 409, 12.4], ['plaza', -1584, 163, 15.3],
  ['plaza', -1830, 229, 10.8], ['domino', -1278, 427, 8.7], ['tendedero', -1488, 169, 7.3], ['tendedero', -1356, 193, 9.1],
  ['juegos', -1524, 337, 12.4], ['pista', -1692, 229, 15.3], ['domino', -1968, 133, 15.9], ['domino', -1524, 241, 8.1],
  ['tendedero', -1254, 259, 7.4], ['huerto', -1584, 295, 13.8], ['domino', -1362, 121, 8.6], ['tendedero', -1260, 703, 8.6],
  ['domino', -1572, -641, 6.4], ['juegos', -1692, -863, 9.8], ['domino', -1440, -437, 10.8], ['domino', -1266, -611, 7.2],
  ['tendedero', -1542, -803, 7.6], ['pista', -1428, -557, 15.9], ['juegos', -1248, -761, 11.2], ['merendero', -1344, -659, 16.3],
  ['domino', -1566, 1015, 7], ['tendedero', -1776, 1267, 8.4], ['rincon', -1776, 1351, 7.8]
];

const KERB = '#8f8577', PAVE = '#b9ad99', EARTH = '#b59a72';
// The south has its real squares and ground instead (suelos.js and the districts there).
for (const [use, x, z, R] of PLACES) {
  if (z > 300 || x < -1250 && z > -300) continue;
  const road = nearest(x, z), a = road ? Math.atan2(road.s.Z - road.s.z, road.s.X - road.s.x) : luck(x, z) * PI, own = luck(x, z, 71);
  const c = cos(a), s = sin(a);
  const at = (u, v) => [x + u * c - v * s, z + u * s + v * c];
  // Every piece asks for its own room: other modules furnish the town too.
  const free = (u, v, r) => { const [X, Z] = at(u, v); return open(X, Z, r, 1.2) && !wayNear(X, Z, r + 1.2) };
  const put = (u, v, w, d, y, h, k, turn = 0) => { const [X, Z] = at(u, v); box(X, elevation(X, Z) + y, Z, w, h, d, k, a + turn) };
  const piece = (u, v, r, fn, solid = [r * 1.6, r * 1.6], type) => {
    if (!free(u, v, r)) return;
    const [X, Z] = at(u, v);
    if (solid) solidBox(X, Z, ...solid, a, type);
    site(X, Z, fn)
  };
  const plant = (u, v, kind) => { if (free(u, v, .9)) tree(...at(u, v), kind, own) };
  const sit = (u, v, turn) => { if (free(u, v, 1.3)) bench(...at(u, v), a + turn) };
  const light = (u, v) => { if (free(u, v, .4)) lamp(...at(u, v)) };
  // Ground in the frame of the place. A round one follows no wall.
  const floorOf = (L, W, draw) => {
    const r = hypot(L, W);
    paint([x - r, z - r, x + r, z + r], 2, g => { g.save(); g.translate(x, z); g.rotate(a); draw(g, L, W); g.restore() })
  };
  const paved = (tone = PAVE, r = R) => floorOf(r, r, g => {
    g.beginPath();
    if (own * 19 % 1 < .55 && use !== 'juegos') g.rect(-r * .82, -r * .66, r * 1.64, r * 1.32); else g.arc(0, 0, r, 0, 2 * PI); g.fillStyle = tone; g.fill();
    g.save(); g.clip(); g.strokeStyle = '#8f857733'; g.lineWidth = .06;
    for (let i = -r; i < r; i += 1.2) { g.beginPath(); g.moveTo(i, -r); g.lineTo(i, r); g.moveTo(-r, i); g.lineTo(r, i); g.stroke() }
    g.restore(); g.strokeStyle = KERB; g.lineWidth = .28; g.stroke()
  });
  // A round bed with a bench-high wall and a tree.
  const bed = (u, v, r, kind) => {
    if (!free(u, v, r + .4)) return;
    const [X, Z] = at(u, v);
    solidCircle(X, Z, r, 'wall');
    tree(X, Z, kind, own);
    site(X, Z, detail => {
      const y = elevation(X, Z), n = detail ? 10 : 6;
      cylinder(X, Z, y - .5, r, .95, pick(own * 7 % 1, [0xefe9da, 0xb5653f, 0xc9bfa9]), n);
      cylinder(X, Z, y + .4, r - .25, .1, 0x6d5a3e, n)
    })
  };
  const planter = (u, v) => piece(u, v, .8, detail => {
    put(u, v, 1.5, .7, -.2, .75, 0xc4bba8);
    const [X, Z] = at(u, v), y = elevation(X, Z) + .5;
    if (detail) for (let i = 0; i < 7; i++) { const q = i * 2.4, X1 = X + (i - 3) * .19 * c, Z1 = Z + (i - 3) * .19 * s; tri([X1, y, Z1], [X1 + .28 * cos(q), y + .5, Z1 + .28 * sin(q)], [X1 + .28 * cos(q + 1.6), y + .42, Z1 + .28 * sin(q + 1.6)], i % 3 ? 0x4c7a3b : pick(own, [0xc5473f, 0xe0a93a, 0xd98ab0])) }
  }, [1.5, .7]);

  if (use === 'plaza') {
    paved();
    bed(0, 0, 1.7, pick(own, ['orange', 'palm', 'shade']));
    for (let i = 0; i < 4; i++) { const q = i * PI / 2 + PI / 4; sit(R * .55 * cos(q), R * .55 * sin(q), q + PI / 2) }
    for (let i = 0; i < 4; i++) { const q = i * PI / 2; if (R > 9) plant(R * .74 * cos(q), R * .74 * sin(q), 'orange'); else if (i % 2) planter(R * .7 * cos(q), R * .7 * sin(q)) }
    light(R * .8 * cos(.8), R * .8 * sin(.8)); if (R > 10) light(-R * .8 * cos(.8), -R * .8 * sin(.8));
    if (R > 11) for (const u of [-1, 1]) planter(u * R * .42, 0)
  } else if (use === 'juegos') {
    paved('#c08a62', min(R, 9.5));
    const tone = pick(own * 5 % 1, [0xb3452f, 0x2f6d8c, 0x4f8a5a]), gold = 0xe0a93a;
    // Swings.
    piece(-R * .32, -R * .2, 2, detail => {
      const u = -R * .32, v = -R * .2;
      for (const i of [-1.7, 1.7]) for (const j of [-.7, .7]) { const A = at(u + i, v + j), B = at(u + i, v), y = elevation(...A) - .1, Y = elevation(...B) + 2.3; quad([A[0] - .04, y, A[1]], [A[0] + .04, y, A[1]], [B[0] + .04, Y, B[1]], [B[0] - .04, Y, B[1]], tone); quad([A[0], y, A[1] - .04], [A[0], y, A[1] + .04], [B[0], Y, B[1] + .04], [B[0], Y, B[1] - .04], tone, .85) }
      put(u, v, 3.5, .09, 2.26, .09, tone);
      if (detail) for (const i of [-.8, .8]) { put(u + i, v, .46, .22, .5, .05, 0x2b2e30); for (const j of [-.2, .2]) put(u + i + j, v, .02, .02, .55, 1.72, 0x9aa19f) }
    }, [3.6, 1.6], 'post');
    // A slide with its ladder.
    piece(R * .3, R * .22, 1.9, detail => {
      const u = R * .3, v = R * .22, [X, Z] = at(u, v), y = elevation(X, Z), P = (i, j, h) => { const q = at(u + i, v + j); return [q[0], y + h, q[1]] };
      quad(P(-.8, -.3, 1.6), P(-.8, .3, 1.6), P(1.7, .3, .25), P(1.7, -.3, .25), gold, 1.1);
      for (const j of [-.3, .3]) quad(P(-.8, j, 1.6), P(1.7, j, .25), P(1.7, j, .45), P(-.8, j, 1.85), tone);
      put(u - 1.15, v, .7, .7, 1.52, .1, tone);
      for (const j of [-.3, .3]) { put(u - 1.45, v + j, .06, .06, -.1, 2.4, tone); put(u - .85, v + j, .06, .06, -.1, 2.4, tone) }
      if (detail) for (let i = 1; i < 5; i++) put(u - 1.55, v, .06, .6, i * .32, .05, 0x9aa19f)
    }, [3.4, .9]);
    if (R > 9.5) piece(R * .3, -R * .38, 1.3, () => { put(R * .3, -R * .38, 2.5, .22, .5, .1, gold); put(R * .3, -R * .38, .2, .3, -.1, .62, tone); for (const i of [-1.05, 1.05]) put(R * .3 + i, -R * .38, .05, .3, .6, .3, tone) }, [2.4, .4]);
    sit(0, R * .68, 0); sit(-R * .68, .5, PI / 2);
    plant(R * .7, R * .55, 'shade'); plant(-R * .6, R * .6, 'orange'); light(R * .75, -R * .3)
  } else if (use === 'pista') {
    const L = min(R * .84, 13), W = L * .58;
    floorOf(L, W, g => {
      g.fillStyle = pick(own, ['#9a9f95', '#8d6a55', '#6f8f86']); g.fillRect(-L, -W, 2 * L, 2 * W);
      g.strokeStyle = '#eceade'; g.lineWidth = .1;
      g.strokeRect(-L + .5, -W + .5, 2 * L - 1, 2 * W - 1);
      g.beginPath(); g.moveTo(0, -W + .5); g.lineTo(0, W - .5); g.moveTo(2, 0); g.arc(0, 0, 2, 0, 2 * PI); g.stroke();
      for (const q of [-1, 1]) g.strokeRect(q * (L - .5) - (q > 0 ? 3 : 0), -2.6, 3, 5.2)
    });
    // Two goals and nothing in between.
    for (const q of [-1, 1]) piece(q * (L - .45), 0, .4, detail => {
      const u = q * (L - .45);
      for (const v of [-1.5, 1.5]) put(u, v, .11, .11, -.2, 2.25, v < 0 ? 0xf2f1ea : 0xf2f1ea);
      put(u, 0, .11, 3.1, 2, .11, 0xf2f1ea);
      if (detail && !low) { const P = (i, v, h) => { const m = at(u + i, v); return [m[0], elevation(...at(u, 0)) + h, m[1]] }; hub.front(P(q * .9, -1.5, 0), P(q * .9, 1.5, 0), P(0, 1.5, 2.05), P(0, -1.5, 2.05), 64, 4, 2, .8) }
    }, [.2, 3.1], 'post');
    sit(-L * .4, W + 1.3, PI); sit(L * .4, W + 1.3, PI); light(0, W + 1.2); light(0, -W - 1); plant(L * .8, W + 2, 'shade'); plant(-L * .8, W + 2, 'pine')
  } else if (use === 'tendedero') {
    paved(own < .5 ? '#a9a294' : EARTH, R * .9);
    // Lines shared by the neighbours, with the day's washing.
    const n = R > 8 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const v = (i - (n - 1) / 2) * 2.1, l = min(3.4, R * .55);
      for (const u of [-l, l]) piece(u, v, .3, () => { put(u, v, .09, .09, -.2, 2.2, 0x7f8784); put(u, v, .07, .9, 1.94, .06, 0x7f8784) }, [.14, .14]);
      if (free(0, v, .5)) site(...at(0, v), detail => {
        const P = (u, h) => { const q = at(u, v), A = elevation(...at(-l, v)), B = elevation(...at(l, v)); return [q[0], A + (B - A) * (u + l) / 2 / l + h, q[1]] };
        quad(P(-l, 1.94), P(l, 1.94), P(l, 1.96), P(-l, 1.96), 0x55595a);
        if (detail && luck(x + i, z, 3) < .85) sheet(P(-l * .86, .85), P(l * .86, .85), P(l * .86, 1.95), P(-l * .86, 1.95), ID.cloth, Math.max(1, Math.round(l * .7)), 1, 0xffffff, 1.02)
      })
    }
    sit(0, R * .74, PI); plant(R * .7, -R * .5, 'orange'); if (R > 8) plant(-R * .74, R * .5, 'shade'); planter(-R * .6, -R * .62)
  } else if (use === 'domino') {
    paved(pick(own, [PAVE, '#c2b190', '#b3a596']), R * .92);
    if (free(0, 0, 2.4)) tables(...at(0, 0), a, pick(own * 3 % 1, [0xa83a2a, 0x2f6d8c, 0xe4d9bd, 0x4f7a3a]));
    plant(-R * .66, -R * .5, 'shade'); plant(R * .66, R * .5, own < .5 ? 'orange' : 'palm');
    sit(-R * .5, R * .6, .5); light(R * .7, -R * .45); planter(R * .1, -R * .72)
  } else if (use === 'rincon') {
    paved(PAVE, R * .8);
    bed(0, 0, 1.4, own < .5 ? 'orange' : 'shade'); sit(0, R * .52, PI); sit(-R * .54, 0, PI / 2); planter(R * .55, 0); light(R * .45, -R * .5)
  } else if (use === 'merendero') {
    paved(EARTH, R * .75);
    for (const [u, v] of [[-R * .35, 0], [R * .3, R * .25], [R * .2, -R * .4]]) piece(u, v, 1.5, () => {
      put(u, v, 1.9, .8, .7, .08, 0x9a6b42); for (const i of [-.6, .6]) put(u + i, v, .12, .6, -.2, .92, 0x7d5434);
      for (const j of [-.8, .8]) { put(u, v + j, 1.9, .3, .4, .07, 0x9a6b42); for (const i of [-.6, .6]) put(u + i, v + j, .1, .2, -.2, .62, 0x7d5434) }
    }, [1.9, 1.9]);
    for (const [u, v, k] of [[-.7, -.6, 'pine'], [.75, -.1, 'pine'], [-.3, .7, 'shade'], [.45, .65, 'pine']]) plant(u * R, v * R, k);
    light(-R * .7, .4)
  } else if (use === 'huerto') {
    // Beds of vegetables behind a cane fence, a shed and a water drum.
    const L = R * .74, W = R * .56, rows = floor(W * 2 / 1.5);
    floorOf(L, W, g => {
      g.fillStyle = '#8a6a48'; g.fillRect(-L, -W, 2 * L, 2 * W);
      g.strokeStyle = '#6f5236'; g.lineWidth = .45;
      for (let i = 0; i < rows; i++) { const v = -W + (i + .5) * 2 * W / rows; g.beginPath(); g.moveTo(-L + .6, v); g.lineTo(L - 3.4, v); g.stroke() }
    });
    for (let i = 0; i < rows; i++) {
      const v = -W + (i + .5) * 2 * W / rows, crop = floor(luck(x + i, z, 8) * 4), n = floor((2 * L - 4.4) / (crop === 1 ? 1.1 : .8));
      if (free(-1.5, v, .3)) site(...at(-1.5, v), detail => {
        if (!detail) return;
        for (let k = 0; k < n; k++) {
          const u = -L + 1 + k * (crop === 1 ? 1.1 : .8), [X, Z] = at(u, v), y = elevation(X, Z);
          if (crop === 1) { // Tomatoes and beans on canes.
            const lean = .12 * (luck(k, v) - .5);
            for (const q of [-.22, .22]) tri([X - q * s, y, Z + q * c], [X - q * s + .05, y, Z + q * c], [X + lean, y + 1.45, Z + lean], 0xb99a5c);
            for (let q = 0; q < (low ? 2 : 5); q++) { const b = q * 2.3 + k * 1.7, h = .3 + q * .22, r = .34 - q * .035; tri([X, y + h, Z], [X + r * cos(b), y + h + .2, Z + r * sin(b)], [X + r * cos(b + 1.3), y + h - .06, Z + r * sin(b + 1.3)], q === 3 && k % 3 ? 0xc5472f : q % 2 ? 0x4f7a38 : 0x638f45) }
          } else for (let q = 0; q < (low ? 2 : 4); q++) { const b = q * 1.6 + k, h = [.3, 0, .45, .22][crop]; tri([X, y + .02, Z], [X + .3 * cos(b), y + h, Z + .3 * sin(b)], [X + .3 * cos(b + .9), y + h * .8, Z + .3 * sin(b + .9)], [0x6f9a4a, 0, 0x4c7a3b, 0x8aa85a][crop]) }
        }
      })
    }
    // Reed screens on three sides; the side of the shed stays open.
    for (const [u0, v0, u1, v1] of [[-L, -W, L, -W], [-L, W, L, W], [-L, -W, -L, W]]) {
      const n = Math.round(hypot(u1 - u0, v1 - v0) / 2.6);
      for (let i = 0; i < n; i++) {
        const U = u0 + (u1 - u0) * (i + .5) / n, V = v0 + (v1 - v0) * (i + .5) / n, w = hypot(u1 - u0, v1 - v0) / n, along = u0 !== u1;
        piece(U, V, .4, () => {
          const A = at(along ? U - w / 2 : U, along ? V : V - w / 2), B = at(along ? U + w / 2 : U, along ? V : V + w / 2), y = elevation(...A), Y = elevation(...B), H = 1.15 + .15 * luck(i, x);
          quad([A[0], y - .1, A[1]], [B[0], Y - .1, B[1]], [B[0], Y + H, B[1]], [A[0], y + H, A[1]], i % 3 ? 0xb39a63 : 0xa28a56, .95);
          box(A[0], y - .2, A[1], .08, H + .4, .08, 0x7d6644)
        }, along ? [w, .12] : [.12, w])
      }
    }
    piece(L - 1.5, 0, 1.5, detail => {
      put(L - 1.5, 0, 2.6, 2.2, -.4, 2.6, pick(own, [0xe9e2d0, 0xb0714f, 0x8fa09a])); put(L - 1.5, 0, 3, 2.7, 2.2, .1, 0xa8a49a);
      if (detail) put(L - 2.83, 0, .06, .8, 0, 1.8, 0x4f7a62)
    }, [2.6, 2.2], 'post');
    piece(L - 1.5, W * .6, .5, () => { const [X, Z] = at(L - 1.5, W * .6); cylinder(X, Z, elevation(X, Z) - .1, .42, 1.1, 0x2f6f96, 8) }, [.8, .8]);
    plant(L + 1.4, -W * .7, 'orange'); plant(-L - 1.6, W * .5, 'shade');
    if (free(-L - 1.6, -W * .5, 1)) { const [X, Z] = at(-L - 1.6, -W * .5); site(X, Z, detail => cane(X, Z, 2.6, elevation(X, Z), detail)) }
  }
}
