import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, solidCircle } from '../core/roam.js';
import { T, box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { parkedCars } from '../scene/streets.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { DECK, EDGE, RAMPS } from '../roads/plataforma.js';
import { luck, roadGap, site, tree } from './campo.js';
import { claim } from './naves.js';
import { ID, fence, ground, trace, wall } from './trazos.js';
register({ get puertaeuropa() { return puertaeuropa } });

// The shopping centre beside exit 106 of the A-7, with its cinemas: a level
// deck on two open floors of car park, and on it a long curved building with a
// front of coloured strips, a white stretch with the big names, a red one and
// the cinemas at the western end. Outline and mall limits: OpenStreetMap
// (ODbL); roof, skylights, solar panels and bays: PNOA orthophoto (IGN, CC BY
// 4.0); heights: MDT and LiDAR of the IGN. Fronts by eye from Google Street
// View (images of 2025), none of them included. Names are of this game; the
// lengths of the coloured strips are drawn by lot and the back yard and the
// inside of the car park are only hinted at.
const TOP = 56.4, CINE = 59.2, WHITE = 0xe9e9e4, CONCRETE = 0xb9b3a6, RUST = 0x9d8f7c, RED = 0xb23a30, STEEL = 0x9aa3a7, DARK = 0x1f2529;
const MALL = [[-2017, -631.6], [-2014.3, -624.7], [-1978.5, -640.9], [-1951.6, -641.5], [-1935.8, -639.1], [-1938.3, -619.1], [-1943.5, -608.8], [-1952, -593.4], [-1960.6, -582.8], [-1973, -571.3], [-1985.1, -561.5],
  [-2005.1, -550.3], [-2030.6, -538.6], [-2042.6, -532.6], [-2056.6, -524.8], [-2071.4, -512], [-2081.8, -502.3], [-2094, -486.5], [-2104.4, -473.9], [-2119.4, -458.3], [-2133.4, -447.5], [-2151.6, -501.6], [-2153.5, -505.5],
  [-2139.9, -517], [-2135.4, -521.5], [-2122.8, -534.2], [-2111.8, -547.7], [-2092.7, -570.1], [-2074.8, -590.5], [-2061.9, -604.8], [-2034.1, -624]];
const CINEMA = [[-2133.4, -447.5], [-2147.7, -438.5], [-2170.3, -429.6], [-2192.2, -424.8], [-2195, -430.9], [-2205.8, -426.6], [-2226.1, -467.9], [-2151.6, -501.6]];
for (const [x, z] of [[-2062, -545.2], [-2172.1, -455.2], [-2201.2, -440.2]]) { const b = buildings.find(([, p]) => insideRing(x, z, p)); if (b) claim(b[1], 11.5) }

// ---------------------------------------------------------------- the deck ==
const D = trace(EDGE.map(e => [e[0], e[1], e[2]]), -1), foot = t => D.value(t, 2), S0 = D.s[1], S1 = D.L;
const gate = (() => { let t = 0, best = 99; for (let s = S0; s < S1; s += .5) { const q = D.at(s), d = hypot(q[0] + 2010, q[1] + 496.2); if (d < best) { best = d; t = s } } return t })();
const MOUTH = [gate - 4, gate + 4];
// Solid ground laid over the relief behind the brink: 13 m deep.
for (let i = 1; i < EDGE.length - 1; i++) {
  const p = [...D.at(D.s[i], .3, i), ...D.at(D.s[i + 1], .3, i), ...D.at(D.s[i + 1], -13, i), ...D.at(D.s[i], -13, i)], o = floorObstacle(p, DECK + .02);
  o.fill = true
}
const OPEN = ([a, b]) => a < MOUTH[1] && b > MOUTH[0];
D.run(S0, S1, 8, (a, b, detail, k) => {
  const i = D.seg((a + b) / 2);
  // Top of the slab, only where the relief falls away beneath it.
  for (let r = .3; r > -13.4; r -= 1.7) {
    const q = r - 1.7, low = [[a, r], [b, r], [a, q], [b, q], [(a + b) / 2, (r + q) / 2]].some(([t, w]) => elevation(...D.at(t, w, i)) < DECK - .015);
    if (low) D.flat(a, b, DECK + .02, r, q, r > -1 ? 0xb8b3a8 : 0x6b6b6a, 1)
  }
  D.wall(a, b, DECK - 1, DECK + .1, CONCRETE, .3);
  D.flat(a, b, DECK - 1, .3, -.6, 0x7d776b, .7);
  if (OPEN([a, b])) return;
  D.bar(a, b, DECK, DECK + .32, -.05, .3, 0xc2bcae);
  if (foot(a) > 43) { D.wall(a, b, t => foot(t) - 2, DECK - .9, CONCRETE, .2); return }
  // Two storeys behind steel slats, with the floor between them.
  const mid = 41.1, two = foot((a + b) / 2) < 39.6;
  D.wall(a, b, t => foot(t) - 2.5, DECK - .9, 0x181a1b, -.55);
  D.bar(a, b, mid - .45, mid, -.5, .22, CONCRETE);
  D.bar(a, b, t => foot(t) - 2.5, t => foot(t) + .35, -.5, .12, RUST);
  const n = detail ? 1 : 3, gap = .3 * n, wine = luck(k, 3) < .28;
  if (wine) D.wall(a + 1, b - 1, t => foot(t) + .4, t => foot(t) + 2.6, 0x6e2a1f, -.5);
  for (const [y0, y1, on] of [[mid + .15, DECK - 1.05, 1], [0, mid - .55, two]]) if (on) for (let y = y1; y > (y0 || foot((a + b) / 2) + .5); y -= gap) D.wall(a, b, y - .09 * n, y, 0x77756d, -.3);
  D.bar(max(a, a + .02), a + .62, t => foot(t) - 2, DECK - .95, -.4, .5, 0xc6c0b3, true);
  if (k % 4 === 3) D.bar(b - .72, b - .12, t => foot(t) - 2, DECK - .95, -.4, .5, 0xc6c0b3, true)
});
D.solid(S0, MOUTH[0], -.1, .3); D.solid(MOUTH[1], S1, -.1, .3);
for (const [a, b] of [[S0, MOUTH[0]], [MOUTH[1], S1]]) D.run(a, b, 2.2, (p, q, detail) => {
  const y = DECK + .3;
  D.bar(p, p + .07, y, y + 1.12, .06, .13, STEEL, true);
  for (let k = 0; k < (detail ? 5 : 3); k++) { const h = y + 1.08 - k * (detail ? .21 : .4); D.wall(p, q, h, h + .05, STEEL, .1) }
});
// Doors of the car park, where the lanes from the slip road go in.
for (const [x, z] of [[-2166.1, -423.8], [-2206.2, -417]]) {
  let t = 0, best = 99; for (let s = S0; s < S1; s += .5) { const q = D.at(s), d = hypot(q[0] - x, q[1] - z); if (d < best) { best = d; t = s } }
  const c = D.at(t);
  site(...c, () => { const y = elevation(...D.at(t, 3)); D.wall(t - 3, min(S1, t + 3), y - 1, y + 3, 0x0f1112, .53); D.wall(t - 3.3, min(S1, t + 3.3), y + 3, y + 3.5, 0xe2b63c, .56); for (const s of [-3.3, 3]) D.bar(t + s, min(S1, t + s + .3), y - 1, y + 3.5, .1, .6, 0xd8d3c6, true) })
}
// The ramp of the slip road is held by a low wall of the same concrete.
{ // It is held outside by a wall that climbs with it; at its foot, the door of the lower floors.
  const R = trace(RAMPS[0], -1), q = [R.s[1] + 8, R.s[2], (R.s[2] + R.s[3]) / 2, R.s[3], R.L - 5].map(t => [...R.at(t, 3.4), R.value(t, 2) + .95]), K = trace(q);
  wall(q, { top: t => K.value(t, 2), color: CONCRETE, cap: 0xc9c3b6, w: .3, foot: -6 });
  const [x, z] = [-1995.6, -497.7], a = atan2(1.8, -2.6) + PI / 2, u = [cos(a), sin(a)], v = [-sin(a), cos(a)], P = (i, j) => [x + u[0] * i + v[0] * j, z + u[1] * i + v[1] * j];
  // The bank between the ramp, the door and the parapet is shut in by one wall, level with the ramp and paved on top.
  const A = [...P(-3.9, 3.5), 43.1], C = [...P(-3.9, -3.5), 43.8], E = [...D.at(MOUTH[1], .15), DECK], I = [...P(3.9, 3.5), 43.1], B = trace([A, C, E]);
  wall([A, C, E], { top: t => B.value(t, 2) + .35, color: CONCRETE, cap: 0xc9c3b6, w: .3, foot: -6 });
  const top = [A, C, E, [...R.at(R.L, 3.4), DECK], [...R.at(R.s[3], 3.4), 43.7], I];
  site(x, z, () => {
    const y = elevation(-1991, -501), W = (i, I, y0, y1, j, c) => { const p = P(i, j), q = P(I, j); for (const [a, b] of [[p, q], [q, p]]) quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, 1) };
    for (let k = 2; k < top.length; k++) { const T = [top[0], top[k - 1], top[k]].map(q => [q[0], q[2] + .08, q[1]]); tri(...T, 0x77736b, 1); tri(T[0], T[2], T[1], 0x77736b, 1) }
    const jamb = P(3.7, 0); box(jamb[0], y - 2, jamb[1], .5, 6.2, 7, CONCRETE, a); const near = P(-3.6, 3.2); box(near[0], y - 2, near[1], .7, 6.2, .7, 0xc6c0b3, a);
    W(-3.9, 3.9, y + 3, 43.55, 3.5, 0xc6c0b3); W(-3.5, 3.5, y - 1, 43, -.5, 0x101213)
  });
  localObstacle([...P(-3.9, -1), ...P(3.9, -1), ...P(3.9, 1), ...P(-3.9, 1)], 'wall')
}

// ---------------------------------------------------------- the long front ==
const F = trace(MALL.slice(4, 21), -1), at = i => F.s[i - 4], GLASS = at(5), WHITES = at(18), REDS = F.L;
const STRIPS = [0x2457a8, 0x5c94cf, 0x9fc1dc, 0xc3cfd6, 0x7ea48c, 0xc7a254, 0x9b3d35, 0xb9c4c9, 0x2f6cbd, 0x86aecb, 0xd6d9d6, 0x46759f];
const ROWS = 9, FIN = [DECK + 4.7, TOP + .5], rows = [];
for (let j = 0; j < ROWS; j++) {
  const list = []; let s = 0, k = floor(luck(j, 77) * 12);
  while (s < REDS) { const w = 5 + 24 * luck(s, j * 7 + 1); k = (k + 1 + floor(luck(s, j) * 9)) % 12; list.push([s, s + w, STRIPS[j === 0 && k % 3 ? 0 : j === ROWS - 2 && k % 2 ? 6 : k]]); s += w }
  rows.push(list)
}
F.run(0, REDS, 7, (a, b, detail, k) => {
  const white = a >= WHITES - .1;
  if (white) {
    F.wall(a, b, DECK - 1, TOP + 1.4, WHITE);
    if (detail) { F.wall(a, a + .05, DECK, TOP + 1.4, 0xc9cac6, .01); for (const y of [DECK + 3.6, DECK + 7.2]) F.wall(a, b, y, y + .04, 0xcfd0cb, .01) }
    F.flat(a, b, TOP + 1.4, 0, -.6, 0xd5d6d1); F.wall(a, b, TOP, TOP + 1.4, 0xcfd0cb, -.6, .8);
    return
  }
  // Shop windows set back behind white columns, under a grey steel canopy.
  F.wall(a, b, DECK - 1, FIN[0], 0xe4e3dd);
  if (k % 5 === 4) { F.pane(a + .4, b - .4, DECK, DECK + 3.3, 24, 1, 1, 0xffffff, .05) }
  else F.pane(a + .3, b - .3, DECK, DECK + 3.4, 27, 1, 1, 0xffffff, .05, luck(k, 4));
  if (a > at(9)) {
    F.slope(a, b, DECK + 3.9, 7.4, DECK + 4.5, .1, 0x8f979b); F.slope(a, b, DECK + 3.75, 7.4, DECK + 4.3, .1, 0x5d6468, .8);
    F.wall(a, b, DECK + 3.55, DECK + 3.95, 0xc4c9cb, 7.42);
    const q = F.point(a, 0, 6.8); if (roadGap(q[0], q[2]) > -.4) cylinder(q[0], q[2], DECK - elevation(q[0], q[2]), .16, 3.7, 0xe6e6e2, detail ? 10 : 6);
  }
  // The coloured strips stand off the wall and lap over each other.
  F.wall(a, b, FIN[0], FIN[1], 0x8b949a, .05); F.flat(a, b, FIN[0], .05, .8, 0x596066, .75);
  const h = (FIN[1] - FIN[0]) / ROWS;
  rows.forEach((list, j) => {
    const y = FIN[1] - (j + 1) * h, r = .45 + .25 * (j % 2);
    for (const [s, e, c] of list) if (e > a && s < b) { const p = max(a, s), q = min(b, e); F.wall(p, q, y + .06, y + h * .93, c, r); if (detail) F.flat(p, q, y + h * .93, r, r - .25, c, 1.12) }
  });
  F.wall(a, b, TOP, TOP + .5, 0xcfd2d0, -.4, .8)
});
for (let t = at(9) + 3.5; t < WHITES; t += 7) { const q = F.at(t, 6.8); if (roadGap(...q) > -.4) solidCircle(q[0], q[1], .18) }
// The gable of the square: white base with a glazed corner, the strips, and a
// steel frame over the roof that carries the name.
F.run(0, GLASS, 1.6, (a, b, detail) => {
  if (!detail) return;
  F.bar(a, a + .1, TOP + .5, TOP + 3, .5, .6, 0x4d5b66, true);
  for (const y of [TOP + 1.5, TOP + 2.9]) F.wall(a, b, y, y + .1, 0x4d5b66, .56)
});
F.run(0, F.L, 14, (a, b, detail) => { if (detail) for (let y = DECK + 7; y < TOP; y += 2.5) F.wall(a, a + .06, y - 2, y, 0x6d7982, .8) });

// ------------------------------------------------------- red front and cinema
const R = trace(CINEMA.slice(0, 4), -1), C = trace(CINEMA.slice(3), -1);
R.run(0, R.L, 8, (a, b, detail, k) => {
  const grille = b < 9;
  const c = grille ? 0x5d6a72 : RED, y1 = grille ? TOP + 2 : TOP + 1.5;
  R.wall(a, b, DECK - 1, y1, c, grille ? .3 : .5); R.flat(a, b, y1, .5, -.5, 0x8c2f27);
  if (grille) { for (let y = DECK + 1; y < y1; y += detail ? .35 : .9) R.wall(a, b, y, y + .16, 0x88959c, .36); return }
  R.wall(a, b, DECK, DECK + .5, 0x8a8a86, .52);
  if (detail) for (const s of [0, .5]) R.wall(a + (b - a) * s, a + (b - a) * s + .04, DECK + .5, y1, 0x8f2e26, .51);
  // Slots with slats, here and there.
  for (let j = 0; j < 4; j++) { const v = luck(k * 3 + j, 9); if (v > .52) continue; const y = DECK + 3.4 + j * 2.2, w = 3 + 3 * v, s = a + (b - a - w) * luck(j, k); R.wall(s, s + w, y, y + .95, 0x7a2620, .53); if (detail) for (let q = .1; q < .95; q += .2) R.wall(s, s + w, y + q, y + q + .09, 0x9b3f36, .56) }
});
R.solid(0, R.L, 0, .5);
C.run(0, C.L, 9, (a, b, detail) => {
  const i = C.seg((a + b) / 2), sign = i === 1;
  C.wall(a, b, i > 2 ? t => min(DECK, elevation(...C.at(t, 1))) - 1 : DECK - 1, CINE, sign ? 0xdfe2e2 : 0xeeeeea);
  C.flat(a, b, CINE, .02, -.7, 0xd3d5d2); C.wall(a, b, CINE - .9, CINE, 0xc9cbc8, -.7, .8);
  if (detail) { C.wall(a, a + .04, DECK - 1, CINE, 0xcdcfcb, .012); if (i > 2) { const y = DECK + 11; C.wall((a + b) / 2 - 1.6, (a + b) / 2 + 1.6, y, y + .9, 0xb9bdbb, .02) } }
});
// The wall between the red front and the taller cinema hall behind it.
const B = trace([[-2136.6, -453.6], [-2148.7, -445.4], [-2171.1, -436.6], [-2195.2, -431]], -1);
B.run(0, B.L, 9, (a, b) => { B.wall(a, b, TOP - .5, CINE, 0xe9e9e4); B.flat(a, b, CINE, .02, -.7, 0xd3d5d2) });
// The louvred cage beside the entrance, below the name of the cinemas.
const CAGE = trace([[-2195.6, -424.8], [-2196.6, -422.7], [-2205.4, -425.4], [-2206, -426.4]], -1);
CAGE.run(0, CAGE.L, 4, (a, b, detail) => { CAGE.wall(a, b, DECK, DECK + 5, 0x4c5459, -.05); for (let y = DECK + .1; y < DECK + 5; y += detail ? .26 : .8) CAGE.wall(a, b, y, y + .13, 0xaab2b5, .02) });
CAGE.solid(0, CAGE.L, -.2, 0);

// ------------------------------------------------------------------- roofs ==
const cap = (ring, y, color) => { const v = ring.map(([x, z]) => new T.Vector2(x, z)); for (const t of T.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t.map(i => ring[i]); site((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, () => tri([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], color)) } };
cap(MALL, TOP, 0xe2dac7); cap([...CINEMA.slice(0, 1), [-2136.6, -453.6], [-2148.7, -445.4], [-2171.1, -436.6], [-2195.2, -431], [-2192.2, -424.8], [-2170.3, -429.6], [-2147.7, -438.5]], TOP + 1.4, 0x55585b);
cap([[-2136.6, -453.6], [-2148.7, -445.4], [-2171.1, -436.6], [-2195.2, -431], ...CINEMA.slice(5)], CINE - .1, 0x4e5154);
const on = (x, z, a, y, fn) => site(x, z, detail => { const h = y - elevation(x, z); localFrame(x, z, a, () => fn(detail, h)) });
const slab = (x, z, w, d, a, y, h, color, f) => { const u = cos(a), v = sin(a), P = (i, j, q) => [x + u * w / 2 * i - v * d / 2 * j, y + q, z + v * w / 2 * i + u * d / 2 * j], c = [P(-1, -1, h), P(1, -1, h), P(1, 1, h), P(-1, 1, h)], b = [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)]; quad(...c, color, f || 1.05); for (let i = 0; i < 4; i++) quad(b[i], b[(i + 1) % 4], c[(i + 1) % 4], c[i], color, [.95, .85, 1, .8][i]) };
const TILT = -.43;
for (const [x, z, w, d] of [[-2059.7, -583.1, 11, 24], [-2026.7, -608.3, 22, 20], [-2004.3, -613.9, 13, 18], [-1995.3, -568.2, 35, 13], [-2019.2, -557.9, 16, 15], [-1971.5, -582.2, 14, 9], [-1958.4, -612, 10, 21], [-2040.7, -546.6, 15, 12], [-2053.7, -535.4, 16, 9], [-2070.9, -524.2, 17, 7], [-2137.8, -498.1, 13, 9], [-2102.4, -491.5, 21, 8], [-2122.9, -471.9, 12, 10]])
  for (let r = -d / 2 + 1; r < d / 2; r += 2) { const X = x - sin(TILT) * r, Z = z + cos(TILT) * r; site(X, Z, detail => { const u = cos(TILT) * w / 2, v = sin(TILT) * w / 2, p = -sin(TILT) * .9, q = cos(TILT) * .9; quad([X - u - p, TOP + .55, Z - v - q], [X + u - p, TOP + .55, Z + v - q], [X + u + p, TOP + .25, Z + v + q], [X - u + p, TOP + .25, Z - v + q], 0x26304a); if (detail) for (let s = -.5; s <= .51; s += 1 / Math.round(w / 2)) quad([X + 2 * u * s - p - .03, TOP + .57, Z + 2 * v * s - q], [X + 2 * u * s - p + .03, TOP + .57, Z + 2 * v * s - q], [X + 2 * u * s + p + .03, TOP + .27, Z + 2 * v * s + q], [X + 2 * u * s + p - .03, TOP + .27, Z + 2 * v * s + q], 0x8d97a8) }) }
// Skylights over the two arcades and the great hall.
for (const [x, z, w, d, a] of [[-2012, -582.6, 8, 17, TILT], [-2002.4, -586.8, 8, 17, TILT], [-1993, -590.9, 8, 17, TILT], [-2036.5, -570.9, 35, 3.6, -.5], [-2032, -565.5, 31, 2.6, -.5], [-2073, -546.6, 35, 3.6, -.72], [-2068, -541.6, 31, 2.6, -.72], [-2103.6, -515.9, 32, 3.6, -.87], [-2099.1, -511.2, 28, 2.6, -.87], [-2133.1, -486.9, 6, 7, TILT], [-2124.2, -490.6, 6, 7, TILT], [-2129.1, -479.2, 6, 7, TILT], [-2122.6, -482.7, 6, 7, TILT]])
  site(x, z, detail => { slab(x, z, w + .5, d + .5, a, TOP, .7, 0xd9d6cc); slab(x, z, w, d, a, TOP + .7, .35, 0x6f9c98); if (detail) for (let s = -w / 2 + 1.4; s < w / 2; s += 1.4) slab(x + cos(a) * s, z + sin(a) * s, .09, d, a, TOP + 1.05, .04, 0xdfe5e2) });
for (const [x, z, w, d, h, c] of [[-2042.5, -595.3, 13, 16, 2.6, 0xc9c5ba], [-1984.6, -623.3, 14, 24, 2.8, 0xbfc2bf], [-1972.4, -599, 14, 12, 2.4, 0xc9c5ba], [-2072.4, -565.3, 10, 13, 2.4, 0xcbbfa8], [-2085.6, -552.9, 6, 7, 1.8, 0xc4c1b8], [-2111.7, -531.7, 15, 16, 2.8, 0xdadad4], [-2128.5, -515.8, 18, 9, 3.2, 0x565b5e], [-2121.9, -505.2, 11, 8, 2.2, 0xc9c5ba], [-2123.1, -523.7, 9, 8, 3.4, 0x9c5a50]])
  site(x, z, detail => { slab(x, z, w, d, TILT, TOP, h, c); if (detail) for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * w * .3, v = (i > 2 ? .24 : -.24) * d; slab(x + cos(TILT) * u - sin(TILT) * v, z + sin(TILT) * u + cos(TILT) * v, w * .2, d * .26, TILT, TOP + h, .8, i % 2 ? 0xd7dad8 : 0x8f9799) } });
// Plant and lattice girder along the two gutters of the cinema roof.
for (const [x, z, w] of [[-2186.2, -465.2, 66], [-2179.2, -441.8, 54]]) site(x, z, detail => { for (let s = -w / 2; s < w / 2; s += 4.4) if (luck(s, x) < .8) slab(x + cos(-.42) * s, z + sin(-.42) * s, 3.2, 1.8, -.42, CINE, 1.1 + luck(s, z), [0xc8ccca, 0x8f989b, 0xdadcd8][floor(luck(s, 5) * 3)]) });

// ------------------------------------------------------------------- names ==
const name = (P, t, y, r, w, h, text, color, style, back) => { const q = P.at(t, r), i = P.seg(t); waterfrontLabel(q[0], q[1], P.angle(i) + PI, 0, y - elevation(...q), 0, w, h, text, color, style, back) };
const mid = (P, i) => (P.s[i] + P.s[i + 1]) / 2;
name(F, mid(F, 0), TOP + 2.2, .9, 17, 3, 'Puerta del Estrecho', '#1f4f9d', '700');
name(F, mid(F, 0) + 1, TOP - 2.2, .95, 11, 1.5, 'Centro Comercial', '#1f4f9d', '700');
{ // The white stretch: names cut out in colour on the bare wall.
  const w = WHITES, a = F.s[15], b = F.s[16];
  name(F, w + 5.2, TOP - .6, .1, 8.6, 2.2, 'zarpa', '#b3292f', 'italic 700'); name(F, w + 15.6, TOP - .6, .1, 11.5, 2.5, 'LEVANTERA', '#3f8fc9', '400');
  name(F, a + 6.4, TOP - 3.4, .1, 11, 1.9, 'MARISMA', '#17803e', '900'); name(F, w + 5.4, TOP - 3.5, .1, 3.6, 1.2, 'nortea', '#e8efe9', '700', '#2f8a6b'); name(F, w + 10.6, TOP - 3.5, .1, 2.6, 1.2, 'TM', '#ffffff', '900', '#15181b');
  name(F, a + 6, TOP - .8, .1, 7, 1.5, 'hogar bahía', '#c28a2a', '700')
}
name(R, 40, TOP + 3.1, .3, 20, 2.8, 'Puerta del Estrecho', '#2f5fae', '700');
name(R, 41, TOP + .3, .56, 11, 1.3, 'Centro Comercial', '#e9ece9', '700');
name(C, mid(C, 1), CINE - 5.2, .12, 9.6, 1.7, 'CINES ESTRECHO', '#15181b', '900');
name(C, mid(C, 1), CINE - 6.9, .12, 8.2, 1.2, 'P R E M I U M', '#23282c', '400 small-caps');
// Its emblem: an open ring with a sail inside, black on the wall.
{
  const t = mid(C, 1), [x, z] = C.at(t, .1), i = 1, u = cos(C.angle(i)), v = sin(C.angle(i)), P = (s, y) => [x + u * s, y, z + v * s], Y = CINE - 2.6;
  site(x, z, () => {
    for (let k = 0; k < 20; k++) { const a = -.6 + k * .24, b = a + .25, r = 1.45, q = 1.02 + .2 * sin(k * .15); quad(P(r * cos(a), Y + r * sin(a)), P(r * cos(b), Y + r * sin(b)), P(q * cos(b), Y + q * sin(b)), P(q * cos(a), Y + q * sin(a)), 0x15181b) }
    tri(P(-.5, Y - .5), P(.55, Y - .35), P(.1, Y + .75), 0x15181b); quad(P(-.9, Y - .95), P(.9, Y - .8), P(.7, Y - .6), P(-.7, Y - .72), 0x15181b)
  })
}
// The wave of the centre, twice: ochre arc over blue ones on the roof line.
for (const [P, t, r, s] of [[F, F.s[2] + 1, 1.1, 1], [R, 27, .4, .95]]) {
  const [x, z] = P.at(t, r), a = P.angle(P.seg(t)), u = cos(a), v = sin(a), Q = (e, y) => [x + u * e * s, TOP + y * s, z + v * e * s];
  site(x, z, () => { for (const [k, y, w, c] of [[0, 2.6, .5, 0xd0a052], [1, 2.1, .42, 0x4f8fc7], [2, 1.5, .4, 0x2457a8]]) for (let i = 0; i < 14; i++) { const f = e => y + 1.3 * sin(e * .62 + k * .9) * (1 - abs(e) / 9), e = -6 + i * .86; quad(Q(e, f(e) - w), Q(e + .9, f(e + .9) - w), Q(e + .9, f(e + .9)), Q(e, f(e)), c) } })
}

// -------------------------------------------------- the foot of the building
// Paved bank between the car park and the slip road, its low wall, billboards
// on blue posts and the two transformer houses.
const LOW = trace([[-2005, -487.7], [-2022, -479.7], [-2052, -467.8], [-2093.1, -449.8], [-2122.1, -435], [-2150.1, -420.8]], -1);
wall(LOW.p, { h: 1.05, color: RUST, cap: 0xaba291, w: .32, foot: -1.5 });
const board = (x, z, a, w = 5, h = 3.2) => {
  if (roadGap(x, z) < 1) return;
  on(x, z, a, elevation(x, z), detail => {
    for (const s of [-w / 2 - .2, w / 2 + .2]) { box(s, 0, 0, .26, 6.6, .26, 0x2f6fc2); box(s, 6.6, 0, .4, .3, .4, 0xe0a63a); if (detail) for (const y of [3.4, 5.2]) box(s, y, 0, .36, .2, .36, 0xe0a63a) }
    box(0, 2.7, 0, w, h, .16, 0xe8e8e4);
  });
  const q = [x - sin(a) * .1, z + cos(a) * .1]; waterfrontLabel(q[0], q[1], a, 0, 2.7 + h / 2, 0, w - .3, h - .3, ['LEVANTE EN VENTA · 3 DORM.', 'ÓPTICA MIRADOR', 'MUEBLES LA BAHÍA'][floor(luck(x, z) * 3)], ['#f3efe2', '#1d3340', '#f7f1df'][floor(luck(x, z) * 3)], '900', ['#1b2a30', '#e6dfcc', '#8d2f28'][floor(luck(x, z) * 3)]);
  for (const s of [-w / 2 - .2, w / 2 + .2]) solidCircle(x + cos(a) * s, z + sin(a) * s, .18)
};
board(-2019, -484.2, -.35); board(-2072, -462.7, -.4); board(-1939.9, -566.3, -1.0); board(-2114.1, -445.7, -.5); board(-2044, -475.2, -.38);
for (const [x, z] of [[-2087.1, -458.6], [-2097.7, -453.8]]) { on(x, z, -.42, elevation(x, z), detail => { box(0, -.8, 0, 7.4, 3.7, 3.2, 0xe6e2d8); box(0, 2.9, 0, 7.7, .16, 3.5, 0x9b4238); for (const s of [-2.3, 0, 2.3]) { box(s, .1, 1.62, 1.5, 2.3, .06, 0x54362d); if (detail) box(s, 1.7, 1.66, .3, .3, .02, 0xe3b62f) } }) }
// Palms on the bank over the motorway and lamps on the deck.
for (let i = 0; i < 15; i++) { const t = i / 14, x = -1912 - 92 * t - 12 * t * t, z = -556 + 76 * t + 12 * t * t; if (roadGap(x, z) > 1.6) tree(x, z, 'palm', luck(x, z)) }
for (const [x, z] of [[-2080.1, -473.2], [-2052, -482.7], [-2024, -494.2], [-1997, -512.2], [-1970.9, -541.2], [-1949.9, -570.3], [-2122.1, -449.7], [-2152.1, -432.2]]) if (roadGap(x, z) > .5) {
  on(x, z, 0, DECK, (detail, h) => { cylinder(0, 0, h, .09, 8, 0x8d9698, 6); for (const s of [-1, 1]) box(s * .7, h + 7.9, 0, 1.2, .1, .3, 0x9aa3a5) }); solidCircle(x, z, .12)
}
// Chargers in white and red along the eastern bays.
for (let i = 0; i < 6; i++) { const x = -1951.2 - i * 2.6 * .54, z = -577.8 + i * 2.6 * .84; on(x, z, -1, DECK, (d, h) => { box(0, h, 0, .5, 1.75, .28, 0xf1f1ef); box(0, h + .4, .15, .2, 1.1, .03, 0xc4252c) }) }

// --------------------------------------------------------------- the back ==
// Stained concrete along the street of Mirador de la Bahía; above it only the
// tops of the white panels show.
{
  const Q = [[-2245.2, -479], [-2230.2, -479.8], [-2210.8, -485], [-2190.2, -494], [-2171.1, -504.2], [-2151.5, -520.2], [-2136.7, -534.6], [-2109.1, -565.9], [-2082.5, -598.5], [-2060.6, -621.1], [-2042, -636.5]], W = trace(Q), G = ground(W, 12, 2);
  wall(Q, { top: t => G(t) + 2.3, color: 0xa39d90, cap: 0x8f897c, w: .4, foot: -3 });
  const K = trace(MALL.slice(21), 1);
  K.run(0, K.L, 7, (a, b, detail) => { K.wall(a, b, 40, TOP + .9, 0xe8e7e1); K.flat(a, b, TOP + .9, 0, -.5, 0xd3d3cd); if (detail) for (let s = a; s < b; s += 2.4) K.wall(s, s + .05, 48, TOP + .9, 0xc0bfb8, .01) });
  const N = trace(MALL.slice(0, 5), -1);
  N.run(0, N.L, 7, (a, b, detail) => { N.wall(a, b, 40, TOP + .9, 0xe8e7e1); N.flat(a, b, TOP + .9, 0, -.5, 0xd3d3cd); if (detail) N.wall(a, a + .05, 46, TOP + .9, 0xc0bfb8, .01) });
  // Yard of the deliveries, seen through perforated sheet.
  fence([[-2010, -660.3], [-2000, -662.8], [-1983, -664.3], [-1959.9, -658.9], [-1954, -657.6]], { h: 2.7, plinth: .5, kind: 'solid', color: 0x8d9296, every: 2.4, plinthColor: 0xc9c5ba })
}
// West of the cinema: the blank white hoarding over the spiral of the exit.
wall([[-2253.8, -472.2], [-2252.6, -451.2], [-2248.8, -433.6]], { h: 5.6, color: 0xefefeb, cap: 0xcfcfca, w: .35, foot: -2 });

// ------------------------------------------------------------------ ground ==
const paintBefore = hub.groundDetails, SQUARE = [[-1909.9, -632.3], [-1914.9, -604.3], [-1922.9, -589.3], [-1937.9, -588.3], [-1951.9, -594.3], [-1942.9, -609.3], [-1937.4, -619.3], [-1934.9, -640.3], [-1927.9, -655.3], [-1920.9, -648.3]];
const YARD = [[-2225.2, -468.2], [-2207.2, -428.2], [-2209.2, -420.2], [-2242.2, -430.2], [-2249.2, -436.2], [-2252.2, -472.2]];
hub.groundDetails = (c, x, z, detail) => {
  paintBefore(c, x, z, detail);
  if (x > -1895 || x + 120 < -2255 || z > -400 || z + 120 < -662) return;
  const fill = (p, k) => { c.fillStyle = k; c.beginPath(); for (const q of p) c.lineTo(q[0], q[1]); c.closePath(); c.fill() };
  c.save();
  // Bank of dark setts, from the wall to the foot of the car park.
  fill([...EDGE.slice(8), ...LOW.p.slice().reverse()], '#8a7f72');
  fill(YARD, '#a8a59c'); fill(SQUARE, '#8d8c88');
  // Between the marked bays and the brink the deck is bare asphalt.
  c.save(); c.beginPath(); for (const q of [...EDGE.slice(1), [-2206.2, -428.2], [-2194.2, -424.2], [-2170.1, -429.2], [-2133.1, -447.2], [-2104.1, -473.2], [-2098.1, -468.2], [-2062, -481.2], [-2022, -500.2], [-1992, -523.2], [-1966.9, -544.2], [-1936.9, -586.3]]) c.lineTo(q[0], q[1]); c.closePath(); c.fillStyle = '#6d6d6b'; c.fill(); c.restore();
  if (detail) {
    c.strokeStyle = '#75746f'; c.lineWidth = .05; c.beginPath();
    for (let q = -660; q < -585; q += 1.2) { c.moveTo(-1950, q); c.lineTo(-1905, q + 6) } c.save(); c.clip(new Path2D('M' + SQUARE.map(q => q.join(' ')).join('L') + 'Z')); c.stroke(); c.restore()
  }
  c.restore()
};
const free = hub.keepClear, RING = [...EDGE.flatMap(e => [e[0] + 5, e[1] + 7]), -2252.2, -430.2, -2252.2, -478.2, -2152.1, -508.2, -2062, -612.3, -2012, -664.3, -1926.9, -656.3, -1909.9, -632.3, -1917.9, -592.3];
hub.keepClear = (x, z) => x > -2255 && x < -1900 && z > -668 && z < -405 && insideRing(x, z, RING) || !!free?.(x, z);
// Cars on the outer bays stand on the slab, not on the relief under it.
let lifted = 0;
for (const car of parkedCars) if (car.matrix && car.x < -1930 && car.x > -2110 && car.z > -600 && car.z < -455 && insideRing(car.x, car.z, RING) && elevation(car.x, car.z) < DECK - .02) { const e = car.matrix.elements; e[1] = e[9] = 0; e[13] = DECK + .022; car.bounds.center.y = DECK + .86; lifted++ }

const puertaeuropa = { DECK, TOP, lifted };
export { puertaeuropa };
