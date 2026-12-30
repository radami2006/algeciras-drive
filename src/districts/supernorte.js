import { hub, register } from '../core/hub.js';
import { PI, atan2, buildings, cos, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, solidCircle } from '../core/roam.js';
import { box, cylinder, quad } from '../scene/world.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { FLOOR, PLOT } from '../roads/plataforma.js';
import { luck, open, paint, pathOf, roadGap, site, tree } from './campo.js';
import { claim } from './naves.js';
import { trace, wall } from './trazos.js';
register({ get supernorte() { return supernorte } });

// The supermarket beside El Pajarete: a grey box of ribbed metal with long
// strips of glass, raised on pillars over its car park, and a glazed corner
// with two signs towards the avenue. Outline, bays and solar panels: PNOA
// orthophoto (IGN, CC BY 4.0) and OpenStreetMap (ODbL); fronts by eye from
// Google Street View (images of 2025), none of them included. The name is of
// this game, heights are approximate and the car park under it is only hinted at.
const GREY = 0xb4b8b9, PALE = 0xc6cacb, FRAME = 0x6d7579, WHITE = 0xe9e8e2, PLUM = '#46306f', Y = FLOOR, LOW = 3.3, TOP = 9.4;
const hit = buildings.find(([, p]) => insideRing(-1905, -707, p));
let bays = 0;
if (hit) {
  claim(hit[1], TOP);
  // Corners from the south-western one: south front, east, north and west.
  const A = [-1937.3, -705.1], B = [-1882.4, -688.2], ring = [A, B, [-1870.8, -718.7], [-1878.6, -721.1], [-1880.1, -716.2], [-1931.8, -732.3]];
  const F = trace(ring, 1, true), inner = F.at(1, 1), side = insideRing(inner[0], inner[1], hit[1]) ? -1 : 1, P = side > 0 ? F : trace(ring, -1, true), S = P.s;
  const south = S[1], east = S[2], glazed = (a, b) => a > south - 11 && b < south + 15;
  P.run(0, P.L, 6, (a, b, detail) => {
    const back = a > east - .1, glass = glazed(a, b);
    if (back) P.wall(a, b, Y - 1, Y + LOW, 0xa9aba8, 0, .8);
    else if (glass) P.pane(a, b, Y - .05, Y + LOW + .1, 27, 1, 1, 0xffffff, 0, luck(a, 3));
    else {
      // Dark depth of the car park behind the pillars.
      P.wall(a, b, Y - .5, Y + LOW, 0x23272a, -4.5); P.flat(a, b, Y + .03, 0, -4.5, 0x5c5d5d, .8); P.flat(a, b, Y + LOW, 0, -4.5, 0x8b8f8f, .6);
      P.bar(a, a + .45, Y - .5, Y + LOW, -.75, -.3, WHITE, true)
    }
    if (glass) {
      for (let k = 0; k < 2; k++) P.pane(a, b, Y + LOW + .1 + k * 2.6, Y + LOW + .1 + (k + 1) * 2.6, 27, 1, 1, 0xd9eef2, 0, luck(a, k));
      for (const t of [a, (a + b) / 2]) P.wall(t, t + .09, Y, Y + LOW + 5.3, FRAME, .03);
      for (const y of [LOW, LOW + 2.65, LOW + 5.25]) P.wall(a, b, Y + y, Y + y + .14, FRAME, .03);
      P.wall(a, b, Y + LOW + 5.3, Y + TOP + .5, GREY, .06)
    } else {
      P.wall(a, b, Y + LOW, Y + TOP, PALE);
      if (!back) { P.wall(a + .15, b - .15, Y + 6.5, Y + 7.6, 0x35505c, .03); P.wall(a, b, Y + 7.6, Y + 7.7, FRAME, .05); P.wall(a, b, Y + 6.4, Y + 6.5, FRAME, .05) }
      if (detail) for (let y = LOW + .5; y < TOP; y += .5) if (back || y < 6.3 || y > 7.8) P.wall(a, b, Y + y, Y + y + .05, 0xa3a8aa, .02);
      P.wall(a, b, Y + TOP - .12, Y + TOP + .5, GREY, .06)
    }
    P.flat(a, b, Y + TOP + .5, .06, -.4, 0xa6abac); P.wall(a, b, Y + TOP, Y + TOP + .5, 0x9da2a3, -.4, .8)
  });
  // Roof, with the panels in strips across it.
  const mid = [-1904, -710], u = [.9557, .2942], v = [.2942, -.9557], at = (s, t) => [A[0] + u[0] * s + v[0] * t, A[1] + u[1] * s + v[1] * t], y = Y + TOP;
  site(...mid, detail => {
    quad([A[0], y, A[1]], [B[0], y, B[1]], [ring[4][0], y, ring[4][1]], [ring[5][0], y, ring[5][1]], 0xcfc6bb, 1.05); quad([B[0], y, B[1]], [ring[2][0], y, ring[2][1]], [ring[3][0], y, ring[3][1]], [ring[4][0], y, ring[4][1]], 0xcfc6bb, 1.05);
    for (let i = 0; i < 11; i++) { const s = 3 + i * 4.7, d = i < 5 ? 18 : 12, q = [[s, 2.5, .25], [s + 3.9, 2.5, .55], [s + 3.9, d, .55], [s, d, .25]].map(([a, b, h]) => { const e = at(a, b); return [e[0], y + h, e[1]] }); quad(...q, 0x27344c, 1.05) }
    const m = at(36, 20); box(m[0], y, m[1], 17, 1.7, 5, 0xe4e4e0, atan2(u[1], u[0])); if (detail) for (const k of [-5, 0, 5]) box(m[0] + u[0] * k, y + 1.7, m[1] + u[1] * k, 2.6, .8, 2.2, 0xb9bdbc, atan2(u[1], u[0]))
  });
  // Two cubes with the sign over the glazed corner and one on a post.
  const cube = (x, z, h, a, s) => { site(x, z, () => box(x, h, z, s, s, .5, 0x46306f, a)); for (const k of [-1, 1]) { const f = a + (k < 0 ? PI : 0), q = [x - sin(f) * .28, z + cos(f) * .28]; waterfrontLabel(q[0], q[1], f, 0, h + s / 2 - elevation(q[0], q[1]), 0, s * .92, s * .3, 'nortea', '#ffffff', '900', PLUM) } };
  const q0 = P.at(south - 5, .1), q1 = P.at(south + 6, .1); cube(q0[0], q0[1], Y + TOP - .4, P.angle(0), 2.5); cube(q1[0], q1[1], Y + TOP - .4, P.angle(1), 2.5);
  { const [x, z] = [-1889, -678.6]; if (open(x, z, .6, .4)) { solidCircle(x, z, .3); site(x, z, () => box(x, Y - .6, z, .7, 7.2, .45, 0x4d565b, .3)); cube(x, z, Y + 6.4, .3, 2.6) } }
  // The plot: a low white wall to the street, boulders under the corner and
  // the tall wall of the cut behind.
  wall([[-1918, -683.6], [-1908, -682.4], [-1889, -677.2], [-1881, -677.6]], { top: Y + .75, color: WHITE, cap: 0xd6d4cb, w: .3, foot: -1.5 });
  wall([[-1941.5, -714], [-1929.4, -733.6], [-1893, -724.3], [-1880, -726.8], [-1868, -722.8]], { top: Y + 4.6, color: 0xe3e1da, cap: 0xcfccc2, w: .4, foot: -5 });
  const R = trace([[-1886, -675.4], [-1877, -674], [-1868.5, -678], [-1863.5, -688]]);
  for (let s = 0, k = 0; s < R.L; s += 1.5, k++) { const [x, z] = R.at(s), w = 1.2 + .7 * luck(k, 5); if (roadGap(x, z) > .8) site(x, z, () => box(x, elevation(x, z) - .4, z, w, 1 + .5 * luck(k, 2), 1.1, luck(k, 9) > .5 ? 0xcabfa8 : 0xb8ac96, luck(k, 7) * 3)) }
  for (const [x, z] of [[-1911, -680.3], [-1922, -676.5], [-1884, -676], [-1871, -681], [-1864.6, -694], [-1862, -706]]) if (open(x, z, .5, 1)) tree(x, z, 'palm', luck(x, z) * .3);
  // Asphalt and bays: along the front, round the east side and at the back.
  const plot = pathOf(PLOT.flat());
  paint([-1942, -734, -1862, -676], 8, c => {
    c.fillStyle = '#6a6a69'; c.fill(plot); c.strokeStyle = '#e8e6df'; c.lineWidth = .12; c.beginPath();
    const line = (s, t, S0, T0) => { const p = at(s, t), q = at(S0, T0); c.moveTo(...p); c.lineTo(...q); bays++ };
    for (let s = 17; s < 45; s += 2.6) line(s, -.8, s, -5.8);
    for (let s = 4; s < 14; s += 2.6) line(s, -.8, s, -5.4);
    for (let t = 14; t < 30; t += 2.6) line(58.8 - (t - 14) * .02, t, 63.8, t);
    for (let s = 8; s < 46; s += 2.6) line(s, 27.6, s, 32);
    c.stroke();
    c.fillStyle = '#4f8fbf'; for (const t of [1.5, 5, 8.5]) { c.beginPath(); for (const e of [[58.8, t], [63.8, t], [63.8, t + 2.4], [58.8, t + 2.4]]) c.lineTo(...at(...e)); c.fill() }
    c.fillStyle = '#e8e6df'; for (let t = -1; t > -14; t -= 1) { c.beginPath(); for (const e of [[14.4, t], [16.2, t], [16.2, t - .5], [14.4, t - .5]]) c.lineTo(...at(...e)); c.fill() }
  });
}
const free = hub.keepClear, KEEP = PLOT.flat();
hub.keepClear = (x, z) => x > -1945 && x < -1860 && z > -736 && z < -674 && insideRing(x, z, KEEP) || !!free?.(x, z);
const supernorte = { bays: () => bays };
export { supernorte };
