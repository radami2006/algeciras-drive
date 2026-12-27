import * as THREE from 'three';
import { BLACK, BUILD, CREAM, DARK, DECK, FULL, GEL, GLASS, GREY, LAMP, PANE, RED, RUBBER, SEAT, STEEL, TEAK, WHITE, boatHull, bucket, cleat, cushion, flag, hex, lerp, smooth, topside, workshop } from './craftbodies.js';
import { PAINT, TRIM } from './carbodies.js';
import { FIN, FOIL, H, between, girth, nav, over, ring, sideMark } from './aircraft.js';

// The jet fighter and the tactical transport of the air force, the jet ski
// and the sailing yacht. Drawn from the general shape of their classes (a
// twin-engined canard delta, a high-wing twin turboprop with a ramp), of no
// particular make. Nose or bow to -z, wheels or waterline at y = 0.
const HEAD = 2, TAIL = 3;
const { min, max, sin, cos, PI, abs } = Math;
const HAZE = hex(0x8b949b), DIM = hex(0x6c757c), SOOT = hex(0x2a2725), HOT = hex(0x4a4038);
// A flying surface out to one side: stations [x, y, z of the leading edge,
// chord, thickness].
const plane = (W, s, list, col = FULL, what = PAINT, foil = FIN) => W.loft(list.map(([x, y, z, c, t]) => foil.map(([u, v]) => [s * x, y + v * t, z + u * c])), col, what);
const upright = (W, x, list, col = FULL, what = PAINT) => W.loft(list.map(([y, z, c, t]) => FIN.map(([u, v]) => [x + v * t, y, z + u * c])), col, what);
// A square of the sheet laid on a side, or flat on a wing.
const decal = (W, s, x, z0, z1, y0, y1, uv, lean = 0) => W.mark([[y0, 0], [y1, 1]].map(([y, k]) => [0, .5, 1].map(t => [s * (x + k * lean), y, s < 0 ? lerp(z0, z1, t) : lerp(z1, z0, t)])), uv, [s, 0, 0]);
const ROUNDEL = [.005, .02, .245, .98], CROSS = [.256, .02, .494, .98], NUMBER = [.51, .5, .99, 1], FORCE = [.51, 0, .99, .5];

// Afterburner: a violet sheath around a blue-white core that swells and pinches
// into shock diamonds. Colours fade to black, which adds nothing to the picture.
function plume(xs) {
  const at = [], tint = [], index = [], N = 12, R = 26, LONG = 5.2;
  const shell = (x, radius, colour) => {
    const base = at.length / 3;
    for (let i = 0; i <= R; i++) {
      const u = i / R, r = radius(u), [cr, cg, cb] = colour(u);
      for (let j = 0; j < N; j++) { const q = j * 2 * Math.PI / N; at.push(x + r * Math.cos(q), r * Math.sin(q), u * LONG); tint.push(cr, cg, cb) }
      if (i) for (let j = 0; j < N; j++) { const a = base + (i - 1) * N + j, b = base + (i - 1) * N + (j + 1) % N; index.push(a, a + N, b, b, a + N, b + N) }
    }
  };
  const beat = u => .5 + .5 * Math.cos(u * 5 * 2 * Math.PI);
  for (const x of xs) {
    shell(x, u => .33 * (1 - u * .72), u => { const f = (1 - u) ** 1.3; return [.34 * f, .13 * f, .95 * f] });
    shell(x, u => (.07 + .15 * beat(u)) * (1 - u * .8), u => { const f = (1 - u) ** .8, d = .35 + .65 * beat(u); return [.45 * f * d, .8 * f * d, 1.3 * f * d] });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index);
  return g
}
BUILD.caza = () => {
  const W = workshop();
  const S = [[-7.95, 1.94, 1.97, 2.0, .05], [-7.3, 1.8, 1.98, 2.14, .32], [-6.3, 1.63, 2.0, 2.32, .64], [-5.2, 1.5, 2.04, 2.48, .9], [-4.3, 1.42, 2.08, 2.56, 1.04], [-3.2, 1.36, 2.1, 2.62, 1.16], [-2.3, 1.3, 2.1, 2.92, 1.32], [-.9, 1.24, 2.06, 2.98, 1.86],
    [1.2, 1.2, 2.02, 2.88, 2.2], [3.6, 1.24, 2.0, 2.7, 2.14], [5.4, 1.36, 2.0, 2.52, 1.94], [6.3, 1.48, 2.0, 2.42, 1.74]];
  const open = (i, j) => i > 2 && i < 6 && j > H + 1 && j < 2 * H - 2;
  W.loft(S.map(s => ring(s, 2.4, 2.4)), (i, j) => open(i, j) ? null : i < 2 ? DIM : j < H ? HAZE : FULL, (i, j) => i < 2 || j < H ? TRIM : PAINT);
  W.tube([[0, 1.97, -7.9], [0, 1.97, -8.7]], [.025, .008], STEEL, TRIM, 6);
  // Cockpit: tub, ejection seat, panel and the bubble over them.
  W.quad([-.4, 1.75, -5.1], [.4, 1.75, -5.1], [.42, 1.75, -2.4], [-.42, 1.75, -2.4], DARK, TRIM, [0, 1, 0]);
  W.block(-.36, .36, 1.75, 2.5, -5.0, -4.72, BLACK); W.block(-.3, .3, 2.5, 2.56, -4.95, -4.75, DARK);
  for (const x of [-.2, .02]) W.quad([x, 2.22, -4.715], [x + .18, 2.22, -4.715], [x + .18, 2.42, -4.715], [x, 2.42, -4.715], hex(0x2c6d58), TRIM, [0, 0, 1]);
  W.stack([[1.78, .44, .44, -3.6, .3], [1.98, .46, .46, -3.6, .3]], SEAT); W.stack([[1.95, .42, .14, -3.3, .3], [2.75, .4, .14, -3.2, .3], [2.95, .3, .12, -3.17, .5]], BLACK);
  const dome = [[-5.3, 0, 2.42, 2.45, .5], [-4.85, 0, 2.4, 2.86, .8], [-4.2, 0, 2.4, 3.12, .92], [-3.4, 0, 2.42, 3.2, .94], [-2.7, 0, 2.5, 3.1, .84], [-2.0, 0, 2.62, 2.96, .6]].map(s => over(s, 2.2));
  W.sheet(dome, GLASS, TRIM, p => [p[0], p[1] - 2.2, (p[2] + 3.6) * .3]);
  for (const i of [1, 4]) W.tube(dome[i], .025, DIM, TRIM, 5); W.tube(dome.map(r => r[0]), .022, DIM, TRIM, 5); W.tube(dome.map(r => r.at(-1)), .022, DIM, TRIM, 5);
  // Intakes under the belly, split down the middle.
  const duct = (z, y0, y1, w, x) => [[x - w, y0, z], [x + w, y0, z], [x + w * 1.05, y1, z], [x - w * 1.05, y1, z]];
  for (const s of [-1, 1]) {
    W.loft([duct(-2.7, .86, 1.5, .36, s * .4), duct(-1.2, .84, 1.5, .38, s * .42), duct(1.5, .96, 1.5, .42, s * .44), duct(3.4, 1.25, 1.5, .4, s * .44)], HAZE, TRIM, 0);
    const m = duct(-2.62, .9, 1.44, .32, s * .4); W.quad(...m, BLACK, TRIM, [0, 0, -1]);
    // Exhausts: petals round a dark throat.
    W.tube([[s * .47, 1.95, 5.9], [s * .47, 1.95, 6.7], [s * .47, 1.95, 7.35]], [.5, .47, .38], (i, j) => i ? (j % 2 ? HOT : SOOT) : DIM, TRIM, 14, 0);
    W.tube([[s * .47, 1.95, 7.36], [s * .47, 1.95, 6.6]], [.37, .3], SOOT, TRIM, 14); W.tube([[s * .47, 1.95, 7.36], [s * .47, 1.95, 7.3]], [.385, .3], HOT, TRIM, 14, 0);
    // Delta with its elevons, canard ahead of it.
    plane(W, s, [[.75, 1.86, -1.7, 7.5, .42], [2.2, 1.84, .55, 5.1, .3], [4.0, 1.81, 3.3, 2.45, .18], [5.35, 1.79, 4.75, 1.05, .1]]);
    W.quad([s * 1.3, 1.92, 5.0], [s * 5.0, 1.84, 5.32], [s * 5.0, 1.84, 5.345], [s * 1.3, 1.92, 5.03], DIM, TRIM, [0, 1, 0]);
    plane(W, s, [[.42, 2.18, -5.35, 1.25, .1], [1.0, 2.12, -4.95, .95, .07], [1.95, 2.0, -4.3, .42, .04]]);
    // Pods at the tips; missiles under the wing on their pylons.
    W.tube([[s * 5.42, 1.8, 3.9], [s * 5.42, 1.8, 4.3], [s * 5.42, 1.8, 6.0], [s * 5.42, 1.8, 6.3]], [.02, .1, .1, .04], HAZE, TRIM, 8);
    for (const [x, z] of [[2.1, 1.3], [3.3, 2.7]]) {
      W.block(s * x - .04, s * x + .04, 1.6, 1.82, z + .5, z + 1.8, DIM);
      W.tube([[s * x, 1.5, z - .75], [s * x, 1.5, z - .4], [s * x, 1.5, z + 2.3]], [.015, .08, .08], (i) => i ? GEL : DIM, TRIM, 8);
      for (const q of [z - .1, z + 1.9]) for (const a of [PI / 4, 3 * PI / 4]) W.both([s * x - .24 * cos(a), 1.5 - .24 * sin(a), q + .28], [s * x + .24 * cos(a), 1.5 + .24 * sin(a), q + .28], [s * x + .06 * cos(a), 1.5 + .06 * sin(a), q], [s * x - .06 * cos(a), 1.5 - .06 * sin(a), q], DIM)
    }
    nav(W, s, s * 5.42, 1.92, 4.6);
    decal(W, s, .115, 5.3, 6.5, 3.55, 4.55, CROSS, -.03);
    sideMark(W, (z, y) => girth(between(S, z), y, 2.4), -6.55, -5.5, 1.85, 2.12, NUMBER, 3);
    // Roundels, above on the port wing and on both sides aft of the canard.
    sideMark(W, (z, y) => girth(between(S, z), y, 2.4), -2.05, -1.55, 1.85, 2.4, ROUNDEL, 3);
  }
  W.mark([[2.6, 0], [1.4, 1]].map(([z]) => [-3.0, -2.4, -1.8].map(x => [x, 2.01, z + .6])), ROUNDEL, [0, 1, 0]);
  // Fin with its intake and lamp; the brake and dorsal spine.
  upright(W, 0, [[2.45, 1.7, 4.9, .3], [2.95, 3.0, 3.6, .26], [4.0, 4.6, 2.35, .17], [5.15, 6.1, 1.25, .1]]);
  W.block(-.09, .09, 5.12, 5.24, 6.1, 7.4, DIM); W.tube([[0, 4.2, 6.95], [0, 4.2, 7.02]], .05, RED, TAIL, 6);
  W.stack([[2.7, .7, 4.6, .6, .6], [3.02, .42, 4.2, .5, .7], [3.08, .2, 3.6, .5, .8]], FULL, PAINT, 2);
  W.tube([[.42, 2.52, -2.9], [.42, 2.52, -2.1]], [.05, .05], SOOT, TRIM, 7);
  // Undercarriage and its doors, folded away in flight.
  const L = workshop();
  L.tube([[0, 1.45, -3.6], [0, .3, -3.8]], .06, STEEL, TRIM, 7); L.wheel(1e-4, .28, -3.8, .28, .2, 2); L.block(-.1, .1, .62, .82, -3.92, -3.86, LAMP, HEAD);
  for (const s of [-1, 1]) { L.tube([[s * 1.1, 1.7, 1.6], [s * 1.62, .4, 1.7]], .07, STEEL, TRIM, 7); L.wheel(s * 1.72, .38, 1.7, .38, .24, 2); L.block(min(s * 1.2, s * 1.24), max(s * 1.2, s * 1.24), .85, 1.6, .9, 2.5, HAZE); L.block(min(s * .16, s * .18), max(s * .16, s * .18), .8, 1.4, -4.0, -3.2, HAZE) }
  // Reheat: two cones, shown and stretched by the throttle.
  const F = workshop();
  for (const s of [-1, 1]) F.tube([[s * .47, 0, 0], [s * .47, 0, .5], [s * .47, 0, 1.6]], [.3, .24, .02], (i) => i ? hex(0xff8a3a) : hex(0xcfe0ff), HEAD, 10, 0);
  return { body: W.finish(), marks: 'aire', paint: 0x7b858d, parts: { gear: { at: [0, 0, 0], geometry: L.finish() }, flame: { at: [0, 1.95, 7.1], geometry: F.finish() }, burn: { at: [0, 1.95, 7.05], geometry: plume([-.47, .47]), glow: true } } }
};

BUILD.transporte = () => {
  const W = workshop();
  const S = [[-12.2, 1.7, 1.95, 2.2, .3], [-11.9, 1.4, 1.95, 2.55, 1.0], [-11.2, 1.1, 1.95, 2.95, 1.7], [-10.3, .92, 1.95, 3.45, 2.2], [-9.2, .82, 1.95, 3.72, 2.5], [-7.5, .78, 1.95, 3.8, 2.66], [3.5, .78, 1.95, 3.8, 2.66], [5.2, 1.0, 2.1, 3.8, 2.6], [7.4, 1.75, 2.6, 3.82, 2.2], [9.6, 2.55, 3.1, 3.8, 1.5], [11.4, 3.1, 3.4, 3.76, .8], [12.2, 3.35, 3.5, 3.7, .3]];
  W.loft(S.map(s => ring(s, 2.6, 2.6)), (i, j) => j > 1 && j < H - 2 ? HAZE : FULL, (i, j) => j > 1 && j < H - 2 ? TRIM : PAINT);
  const side = (z, y) => girth(between(S, z), y);
  for (const s of [-1, 1]) {
    // Flight deck glazing, following the nose.
    const G = (z, y) => [s * (side(z, y) + .02), y, z];
    for (const [a, b, c, d] of [[-11.05, -10.45, -10.85, -10.45], [-10.38, -9.75, -10.38, -9.8]]) W.quad(G(a, 2.42), G(b, 2.42), G(d, 2.95), G(c, 3.0), PANE, TRIM, [s, .3, -.3]);
    { const p = ring([-11.42, 1.2, 1.95, 2.86, 1.52], 2.6, 2.6), q = ring([-10.72, 1, 1.95, 3.28, 1.98], 2.6, 2.6), at = (r, i) => s > 0 ? r[(H + i) % (2 * H)] : r[2 * H - i]; for (const i of [2, 3]) W.pane(at(p, i), at(p, i + 1), at(q, i + 1), at(q, i), .05, PANE, [s * .2, .8, -1], .03) }
    // Round windows, the crew door, the para door and the sponsons.
    for (let z = -6.8; z < 4; z += 1.5) W.tube([[s * (side(z, 2.5) - .02), 2.5, z], [s * (side(z, 2.5) + .02), 2.5, z]], .17, PANE, TRIM, 10);
    const frame = (z0, z1, y0, y1) => { const n = 4; for (const z of [z0, z1]) for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n), x = y => s * (side(z, y) + .012); W.quad([x(a), a, z - .015], [x(a), a, z + .015], [x(b), b, z + .015], [x(b), b, z - .015], DIM, TRIM, [s, 0, 0]) } for (const y of [y0, y1]) W.quad([s * (side(z0, y) + .012), y - .015, z0], [s * (side(z1, y) + .012), y - .015, z1], [s * (side(z1, y) + .012), y + .015, z1], [s * (side(z0, y) + .012), y + .015, z0], DIM, TRIM, [s, 0, 0]) };
    frame(-9.1, -8.3, 1.1, 2.9); frame(3.0, 4.0, 1.15, 2.9);
    W.loft([[-2.6, .1, .2], [-1.6, .5, .5], [2.6, .55, .55], [4.4, .12, .2]].map(([z, w, h]) => Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4; return [s * (1.3 + w * .55 + w * .55 * cos(a)), 1.12 + h * sin(a), z] })), HAZE);
    // Wing with nacelles, flaps and lamps at the tips.
    plane(W, s, [[0, 3.92, -2.3, 3.1, 3.0], [4.4, 3.95, -2.3, 3.0, 2.8], [8.8, 4.15, -1.95, 2.3, 2.1], [12.7, 4.35, -1.6, 1.5, 1.3], [12.95, 4.36, -1.35, .9, .5]], FULL, PAINT, FOIL);
    for (const [a, b] of [[1.5, 3.4], [4.9, 8.6]]) W.quad([s * a, 4.13, .12], [s * b, 4.24, -.18], [s * b, 4.24, -.14], [s * a, 4.13, .16], DIM, TRIM, [0, 1, 0]);
    W.tube([[s * 3.9, 3.62, -5.05], [s * 3.9, 3.62, -4.6], [s * 3.9, 3.66, -3.2], [s * 3.9, 3.7, -.4], [s * 3.9, 3.78, 1.6]], [.3, .5, .6, .52, .1], (i) => i ? FULL : DIM, PAINT, 12);
    W.quad([s * 3.9 - .24, 3.08, -4.86], [s * 3.9 + .24, 3.08, -4.86], [s * 3.9 + .26, 3.3, -4.95], [s * 3.9 - .26, 3.3, -4.95], BLACK, TRIM, [0, -.2, -1]); W.tube([[s * 4.42, 3.5, -1.9], [s * 4.56, 3.5, -1.3]], .13, SOOT, TRIM, 8);
    nav(W, s, s * 12.98, 4.38, -1.1);
    plane(W, s, [[0, 4.35, 9.6, 2.5, .28], [4.9, 4.45, 10.4, 1.35, .14], [5.15, 4.46, 10.7, .8, .07]]);
    decal(W, s, .17, 10.9, 12.4, 6.3, 7.8, CROSS, -.02);
    sideMark(W, side, -.6, .9, 1.7, 3.0, ROUNDEL, 5); sideMark(W, side, -6.6, -1.6, 2.86, 3.34, FORCE); sideMark(W, side, 5.4, 7.2, 2.95, 3.35, NUMBER)
  }
  W.mark([[1, 0], [0, 1]].map(([q]) => [-10.4, -9.6, -8.8].map(x => [x, 4.42 + (abs(x) - 8.8) * .035, -1.7 + q * 1.3 + (abs(x) - 8.8) * .06])), ROUNDEL, [0, 1, 0]);
  upright(W, 0, [[3.7, 6.2, 5.8, .3], [4.5, 8.0, 4.3, .34], [6.4, 9.4, 3.2, .26], [8.3, 10.6, 2.2, .18], [8.5, 11.0, 1.6, .08]]);
  W.tube([[0, 8.5, 11.8], [0, 8.66, 11.8]], .06, RED, TAIL, 7); W.stack([[3.76, 1.6, 4.2, -.9, .4], [4.12, 1.3, 3.6, -.9, .5]], FULL, PAINT, 2);
  // Ramp seam under the tail.
  for (const s of [-1, 1]) W.tube([[s * .95, 1.0, 5.0], [s * .8, 1.86, 7.5], [s * .5, 2.62, 9.5]], .02, DIM, TRIM, 4);
  const L = workshop();
  L.tube([[0, 1.0, -9.4], [0, .36, -9.5]], .08, STEEL, TRIM, 7); for (const s of [-1, 1]) L.wheel(s * .2, .36, -9.5, .36, .2, 2); L.block(-.16, .16, .66, .84, -9.66, -9.58, LAMP, HEAD);
  for (const s of [-1, 1]) for (const z of [-.1, 1.2]) { L.tube([[s * 1.5, 1.0, z], [s * 1.75, .48, z]], .09, STEEL, TRIM, 7); L.wheel(s * 1.86, .48, z, .48, .3, 2) }
  const prop = way => {
    const P = workshop();
    P.tube([[0, 0, .1], [0, 0, -.05], [0, 0, -.35], [0, 0, -.6]], [.27, .27, .17, .01], DIM, TRIM, 12);
    for (let k = 0; k < 6; k++) { const a = k * PI / 3, c = cos(a), s = sin(a); P.loft([[.2, .16, 1.1], [.7, .24, .8], [1.4, .22, .5], [1.92, .1, .4]].map(([r, w, t]) => [[1, 0], [0, .5], [-1, 0], [0, -.5]].map(([u, v]) => { const q = u * w / 2 * cos(t) * way, d = -.12 + u * w / 2 * sin(t) + v * .04; return [r * c - q * s, r * s + q * c, d] })), i => i > 1 ? hex(0xd9dcda) : DARK) }
    return P.finish()
  };
  return { body: W.finish(), marks: 'aire', paint: 0x7d878c, parts: { gear: { at: [0, 0, 0], geometry: L.finish() }, prop: { at: [-3.9, 3.62, -5.05], geometry: prop(1) }, prop2: { at: [3.9, 3.62, -5.05], geometry: prop(1) } } }
};

BUILD.motoagua = () => {
  const W = workshop();
  const S = smooth([[-1.68, -1.45, .28, .02, .4, .03, .62], [-1.45, -1.25, .02, .16, .3, .26, .6], [-1.0, -.95, -.14, .34, .16, .44, .54], [-.2, -.2, -.2, .48, .08, .56, .48], [.8, .8, -.2, .5, .06, .57, .46], [1.55, 1.55, -.18, .48, .06, .55, .46]], 4);
  boatHull(W, S, { side: DARK, bottom: hex(0x1b2023), band: null, rub: BLACK, rubR: .04 });
  // Deck: footwells, bonnet in the owner's colour, seat and steering column.
  W.sheet(S.map(s => [-1, -.55, 0, .55, 1].map(x => [x * s[5], s[6] - .02, s[0]])), RUBBER, TRIM, [0, 1, 0]);
  const arch = (z, w, y0, y1) => Array.from({ length: 9 }, (_, i) => { const a = i * PI / 8; return [w * cos(a), y0 + (y1 - y0) * sin(a) ** .8, z] });
  W.loft([arch(-1.62, .1, .5, .64), arch(-1.35, .3, .48, .78), arch(-.95, .42, .46, .95), arch(-.55, .4, .46, 1.05), arch(-.25, .28, .46, .98)], (i, j) => j === 3 || j === 4 ? WHITE : FULL, (i, j) => j === 3 || j === 4 ? TRIM : PAINT);
  W.loft([arch(-.3, .2, .46, .92), arch(.1, .21, .46, .86), arch(.7, .23, .46, .84), arch(1.2, .22, .46, .9), arch(1.42, .16, .46, .8)], (i, j) => j > 1 && j < 6 ? BLACK : FULL, (i, j) => j > 1 && j < 6 ? TRIM : PAINT);
  for (const s of [-1, 1]) {
    W.sheet([[-1.3, .34], [-.8, .47], [0, .54], [1.1, .55]].map(([z, x]) => [[s * (x + .03), .44, z], [s * (x - .02), .56, z], [s * (x - .12), .56, z]]), FULL, PAINT, [s, .6, 0]);
    W.tube([[s * .06, 1.1, -.62], [s * .26, 1.14, -.52], [s * .4, 1.1, -.42]], .018, BLACK, TRIM, 6); W.tube([[s * .27, 1.14, -.51], [s * .42, 1.09, -.41]], .028, RUBBER, TRIM, 7);
    W.tube([[s * .34, .98, -.8], [s * .5, 1.08, -.82]], .02, DARK, TRIM, 5); W.block(min(s * .44, s * .6), max(s * .44, s * .6), 1.03, 1.14, -.86, -.8, DARK)
  }
  W.loft([arch(-.86, .2, 1.0, 1.05), arch(-.66, .16, 1.0, 1.2), arch(-.5, .1, 1.0, 1.14)], DARK); W.quad([-.12, 1.03, -.88], [.12, 1.03, -.88], [.1, 1.24, -.72], [-.1, 1.24, -.72], PANE, TRIM, [0, .5, -1]);
  W.tube([[0, .84, 1.4], [-.16, .86, 1.5], [0, .88, 1.56], [.16, .86, 1.5]], .02, STEEL, TRIM, 5, 0, true); W.stack([[.36, .7, .34, 1.7, .4], [.42, .72, .36, 1.7, .4]], RUBBER); W.tube([[0, .02, 1.5], [0, .02, 1.72]], [.11, .08], GREY, TRIM, 9);
  return { body: W.finish(), paint: 0xd8392c }
};

// An eleven-metre sloop. The sails are parts of their own: they are hoisted,
// swing with the wind and come down.
BUILD.velero = () => {
  const W = workshop();
  const S = smooth([[-5.6, -5.0, .55, .02, .75, .03, 1.42], [-5.0, -4.4, .1, .22, .5, .42, 1.36], [-3.4, -3.1, -.2, .78, .3, 1.06, 1.24], [-1, -1, -.42, 1.3, .16, 1.55, 1.12], [1.6, 1.6, -.42, 1.45, .14, 1.68, 1.06], [4.2, 4.2, -.18, 1.3, .22, 1.52, 1.06], [5.4, 5.4, .16, 1.1, .4, 1.34, 1.08]], 5);
  boatHull(W, S, { side: WHITE, bottom: hex(0x7a2a24), band: j => j === 3, rub: STEEL, rubR: .03 });
  const at = z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = max(0, min(1, (z - a[0]) / (b[0] - a[0]))); return a.map((v, k) => lerp(v, b[k], t)) };
  // Teak deck around the cockpit well, coachroof with its ports.
  const Z = S.map(s => s[0]), well = [1.5, 4.6];
  W.sheet(S.filter(s => s[0] <= well[0]).concat([at(well[0])]).map(s => [-1, -.5, 0, .5, 1].map(x => [x * s[5], s[6] + .05 * (1 - x * x), s[0]])), TEAK, TRIM, [0, 1, 0]);
  W.sheet([at(well[1]), ...S.filter(s => s[0] > well[1])].map(s => [-1, 0, 1].map(x => [x * s[5], s[6], s[0]])), TEAK, TRIM, [0, 1, 0]);
  for (const s of [-1, 1]) {
    W.sheet([1.5, 2.6, 3.6, 4.6].map(z => { const q = at(z); return [[s * q[5], q[6], z], [s * (q[5] - .3), q[6] + .02, z], [s * .82, q[6] + .16, z], [s * .8, .78, z], [s * .42, .78, z], [s * .4, .42, z]] }), (i, j) => j === 3 ? TEAK : j ? GEL : TEAK, TRIM, p => [p[1] > .9 ? 0 : -s, 1, 0]);
    const rail = Z.filter(z => z > -5.4).map(z => { const q = at(z); return [s * (q[5] - .06), q[6] + .62, z] });
    W.tube(rail, .012, STEEL, TRIM, 4); W.tube(rail.map(p => [p[0], p[1] - .3, p[2]]), .008, STEEL, TRIM, 4); for (let z = -4.6; z < 5.3; z += 1.6) { const q = at(z); W.tube([[s * (q[5] - .06), q[6], z], [s * (q[5] - .06), q[6] + .64, z]], .014, STEEL, TRIM, 5, 0) }
    for (const z of [-4.2, 4.9]) cleat(W, s * (at(z)[5] - .14), at(z)[6], z);
    W.tube([[s * 1.1, 1.22, 2.6], [s * 1.1, 1.4, 2.6]], .09, STEEL, TRIM, 9);
    // Shrouds over the spreaders.
    W.tube([[s * 1.5, 1.1, -.5], [s * .95, 7.4, -.9], [0, 13.6, -.9]], .012, STEEL, TRIM, 4); W.tube([[0, 7.4, -.9], [s * .95, 7.4, -.9]], .025, STEEL, TRIM, 5);
    W.mark([.45, .75].map(f => [0, .25, .5, .75, 1].map(t => { const z = s < 0 ? lerp(2.4, 4.9, t) : lerp(4.9, 2.4, t); return topside(at(z), f, s) })), [0, 0, 1, 1], [s, .1, 0])
  }
  W.quad([-.42, .42, 1.5], [.42, .42, 1.5], [.42, .42, 4.6], [-.42, .42, 4.6], TEAK, TRIM, [0, 1, 0]); W.quad([-.82, .42, 4.6], [.82, .42, 4.6], [.82, 1.2, 4.6], [-.82, 1.2, 4.6], GEL, TRIM, [0, 0, -1]);
  const roof = [[1.12, 1.7, 5.1, -1.0, .4], [1.5, 1.56, 4.7, -1.0, .4], [1.62, 1.3, 4.3, -1.0, .5]].map(l => W.plan(l, 3)); W.loft(roof, WHITE, TRIM, 2);
  for (const s of [-1, 1]) for (const [a, b] of [[-2.5, -1.2], [-.8, .7]]) W.quad([s * .845, 1.24, a], [s * .845, 1.24, b], [s * .8, 1.42, b], [s * .8, 1.42, a], PANE, TRIM, [s, .2, 0]);
  W.quad([-.3, .78, 1.49], [.3, .78, 1.49], [.3, 1.55, 1.42], [-.3, 1.55, 1.42], hex(0x4a3524), TRIM, [0, 0, 1]); W.stack([[1.6, .56, .56, -2.2, .3], [1.68, .52, .52, -2.2, .3]], PANE);
  // Wheel on its pedestal, helmsman's bench, sprayhood.
  W.stack([[.42, .26, .22, 3.7, .5], [1.2, .2, .18, 3.7, .5], [1.32, .3, .2, 3.7, .5]], WHITE); W.helm(0, 1.24, 3.86, .42, .25); W.block(-.7, .7, .78, .9, 4.2, 4.58, TEAK);
  const hood = [.62, 1.0].map((k, i) => Array.from({ length: 9 }, (_, j) => { const a = j * PI / 8; return [.86 * cos(a), 1.5 + k * .62 * sin(a), .5 + i * .85] })); const clear = c => (i, j) => j > 1 && j < 6 ? GLASS : c; W.sheet(hood, clear(hex(0x27445c)), TRIM, p => [p[0], 1, -.4]); W.sheet(hood, clear(hex(0x1c3142)), TRIM, p => [-p[0], -1, .4]);
  // Mast, stays, pulpits, flag, keel and rudder.
  W.tube([[0, 1.5, -.9], [0, 8, -.9], [0, 13.8, -.9]], [.085, .08, .055], hex(0xd3d7d8), TRIM, 9); W.tube([[0, 13.7, -.9], [0, 1.5, -5.5]], .014, STEEL, TRIM, 4); W.tube([[0, 13.7, -.9], [0, 1.2, 5.3]], .012, STEEL, TRIM, 4);
  W.tube([[-.4, 1.4, -4.7], [-.36, 2.02, -4.8], [0, 2.06, -5.5], [.36, 2.02, -4.8], [.4, 1.4, -4.7]], .018, STEEL, TRIM, 6); W.tube([[-1.25, 1.1, 4.4], [-1.25, 1.75, 4.5], [-1.15, 1.75, 5.3], [1.15, 1.75, 5.3], [1.25, 1.75, 4.5], [1.25, 1.1, 4.4]], .018, STEEL, TRIM, 6);
  W.tube([[0, 13.8, -.9], [0, 13.92, -.9]], .05, LAMP, HEAD, 7); W.block(-.1, -.02, 1.98, 2.06, -5.52, -5.44, RED, TAIL); flag(W, .9, 1.1, 5.2, 1);
  W.loft([[-.35, -.9, 2.2, .3], [-1.9, -.4, 1.5, .22]].map(([y, z, c, t]) => FIN.map(([u, v]) => [v * t * 2, y, z + u * c])), hex(0x4a2320)); W.loft([[.3, 4.5, .6, .1], [-1.2, 4.6, .4, .08]].map(([y, z, c, t]) => FIN.map(([u, v]) => [v * t * 2, y, z + u * c])), hex(0x4a2320));
  // Sails, bellied to one side; the shader has no wind, so the shape is still.
  const CLOTH = hex(0xf3f1e8), sail = (foot, luff, top) => {
    const Q = workshop(), rows = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, c = foot * (1 - t) ** .85 + .06, y = luff * t, row = []; for (let j = 0; j <= 5; j++) { const u = j / 5; row.push([sin(PI * u ** .8) * c * .11, y, top * t + u * c]) } rows.push(row) }
    Q.sheet(rows, (i, j) => i === 7 ? FULL : CLOTH, i => i === 7 ? PAINT : TRIM, [1, 0, 0]); Q.sheet(rows.map(r => r.map(p => [p[0] - .012, p[1], p[2]])), (i) => i === 7 ? FULL : CLOTH, i => i === 7 ? PAINT : TRIM, [-1, 0, 0]);
    return Q.finish()
  };
  const B = workshop(); B.tube([[0, 0, .1], [0, 0, 4.3]], .06, hex(0xd3d7d8), TRIM, 8); B.tube([[0, .13, .2], [0, .15, 4.1]], [.13, .09], hex(0x27445c), TRIM, 8);
  return { body: W.finish(), marks: 'velero', paint: 0x27506e, parts: { boom: { at: [0, 2.5, -.82], geometry: B.finish() }, mayor: { at: [0, 2.6, -.8], geometry: sail(4.1, 10.6, 0) }, foque: { at: [0, 1.75, -5.35], geometry: sail(4.2, 11.2, 4.15) } } }
};
