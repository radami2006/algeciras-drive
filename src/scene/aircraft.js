import { BLACK, BUILD, CREAM, DARK, FULL, GEL, GLASS, GREY, LAMP, PANE, RED, RUBBER, SEAT, STEEL, WHITE, bucket, hex, lerp, workshop } from './craftbodies.js';
import { PAINT, TRIM } from './carbodies.js';

// The aeroplane, the helicopters, the armoured 4x4 and the battle tank, on the
// same workshop as the boats.
const HEAD = 2, TAIL = 3, GREEN = 7;
const { min, max, abs, sin, cos, sqrt, PI, sign } = Math;
const power = (v, e) => sign(v) * abs(v) ** (2 / e);
// A fuselage section [z, bottom, belt, top, width]: a lower and an upper half
// that meet at the belt. H points each, from port round below to starboard,
// then back over the top.
const H = 9;
const under = ([z, yb, yo, , w], e = 2.7) => Array.from({ length: H + 1 }, (_, i) => { const a = PI + i * PI / H; return [power(cos(a), e) * w / 2, yo + power(sin(a), e) * (yo - yb), z] });
const over = ([z, , yo, yt, w], e = 2.5) => Array.from({ length: H + 1 }, (_, i) => { const a = i * PI / H; return [power(cos(a), e) * w / 2, yo + power(sin(a), e) * (yt - yo), z] });
const ring = (s, e, f) => [...under(s, e), ...over(s, f).slice(1, -1)];
const between = (S, z) => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = (z - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], t)) };
// Half width of a section at a height.
const girth = ([, yb, yo, yt, w], y, e = 2.6) => { const q = min(1, y < yo ? (yo - y) / (yo - yb) : (y - yo) / (yt - yo)); return w / 2 * max(0, 1 - q ** e) ** (1 / e) };
const FOIL = [[0, 0], [.03, .035], [.12, .078], [.3, .1], [.62, .075], [1, .006], [.62, -.018], [.3, -.036], [.08, -.03]];
const FIN = [[0, 0], [.08, .035], [.35, .05], [1, .004], [.35, -.05], [.08, -.035]];
// Text along the side of a body, reading towards the right on both sides.
function sideMark(W, half, z0, z1, y0, y1, uv, n = 5) {
  for (const s of [-1, 1]) {
    const row = y => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), z = s < 0 ? lerp(z0, z1, t) : lerp(z1, z0, t); return [s * half(z, y), y, z] });
    W.mark([0, .5, 1].map(k => row(lerp(y0, y1, k))), uv, [s, 0, 0])
  }
}
const nav = (W, s, x, y, z) => W.block(x - .05, x + .05, y - .035, y + .035, z - .07, z + .07, s < 0 ? RED : hex(0x1fae5a), s < 0 ? TAIL : GREEN);

BUILD.avioneta = () => {
  const W = workshop();
  const nose = [[-2.98, 1.0, 1.3, 1.6, .5], [-2.88, .88, 1.32, 1.72, .82], [-2.45, .76, 1.4, 1.82, 1.04], [-1.9, .69, 1.5, 1.87, 1.12], [-1.4, .65, 1.58, 1.9, 1.16]];
  const tub = [nose.at(-1), [-.4, .64, 1.58, 0, 1.18], [.7, .65, 1.58, 0, 1.17], [1.55, .68, 1.58, 0, 1.12]];
  const tail = [[1.55, .68, 1.58, 2.3, 1.12], [2.2, .82, 1.6, 2.18, .92], [3.0, 1.02, 1.6, 1.96, .66], [3.9, 1.24, 1.6, 1.8, .38], [4.6, 1.42, 1.62, 1.74, .14]];
  // White above, a cheat line under the windows in the owner's colour, and a
  // pale belly.
  const stripe = j => j === 1 || j === H - 2, col = (_, j) => stripe(j) ? FULL : j > 1 && j < H - 2 ? GEL : WHITE, what = (_, j) => stripe(j) ? PAINT : TRIM;
  W.loft(nose.map(s => ring(s)), col, what);
  W.sheet(tub.map(s => under(s)), col, what, p => [p[0], p[1] - 1.58, 0]);
  W.sheet(tub.map(s => under([s[0], s[1] + .05, s[2], 0, s[4] - .07])), CREAM, TRIM, p => [-p[0], 1.6 - p[1], 0]);
  W.loft(tail.map(s => ring(s)), col, what);
  W.quad([-.42, .78, -1.35], [.42, .78, -1.35], [.42, .78, 1.5], [-.42, .78, 1.5], SEAT, TRIM, [0, 1, 0]);
  // Glasshouse: windscreen, doors, rear windows; posts and roof.
  const base = over(nose.at(-1)), head = base.map((p, i) => [lerp(.5, -.5, i / H), 2.3 - .02 * abs(2 * i / H - 1), -.7]);
  W.sheet([base, head], GLASS, TRIM, p => [p[0], .7, -1]);
  W.tube(head, .025, WHITE, TRIM, 5);
  const post = (s, z, k = .028) => W.tube([[s * .575, 1.56, z], [s * .505, 2.3, z]], k, WHITE, TRIM, 5);
  for (const s of [-1, 1]) {
    const B = z => [s * .578, 1.58, z], R = z => [s * .505, 2.29, z];
    W.quad(B(-1.4), R(-.7), R(.3), B(.3), GLASS, TRIM, [s, 0, 0]); W.quad(B(.36), R(.36), R(1.45), B(1.52), GLASS, TRIM, [s, 0, 0]);
    W.tube([B(-1.4), R(-.7)], .028, WHITE, TRIM, 5); post(s, .33); post(s, 1.5);
    W.tube([[s * .505, 2.3, -.72], [s * .505, 2.3, 1.5]], .03, WHITE, TRIM, 5); W.tube([[s * .58, 1.58, -1.4], [s * .59, 1.58, 0], [s * .565, 1.58, 1.55]], .02, WHITE, TRIM, 5);
    // Door outline and handle.
    const x = y => girth([0, .64, 1.58, 9, 1.18], y, 2.7) + .004;
    for (const z of [-.86, .33]) for (let i = 0; i < 4; i++) { const a = lerp(.86, 1.56, i / 4), b = lerp(.86, 1.56, (i + 1) / 4); W.quad([s * x(a), a, z - .006], [s * x(a), a, z + .006], [s * x(b), b, z + .006], [s * x(b), b, z - .006], GREY, TRIM, [s, 0, 0]) }
    W.quad([s * x(.86), .855, -.86], [s * x(.86), .855, .33], [s * x(.87), .867, .33], [s * x(.87), .867, -.86], GREY, TRIM, [s, 0, 0]);
    W.block(min(s * .585, s * .605), max(s * .585, s * .605), 1.46, 1.49, .12, .26, STEEL)
  }
  W.quad([-.5, 2.31, -.72], [.5, 2.31, -.72], [.5, 2.31, 1.6], [-.5, 2.31, 1.6], WHITE, TRIM, [0, 1, 0]); W.quad([-.5, 2.27, -.7], [.5, 2.27, -.7], [.5, 2.27, 1.55], [-.5, 2.27, 1.55], CREAM, TRIM, [0, -1, 0]);
  // Panel with dials, two yokes, four seats.
  W.block(-.5, .5, 1.28, 1.72, -1.38, -1.16, DARK);
  for (const x of [-.36, -.22, -.08, .1, .24]) for (const y of [1.44, 1.58]) W.tube([[x, y, -1.165], [x, y, -1.15]], .05, LAMP, TRIM, 8);
  for (const s of [-1, 1]) { W.tube([[s * .28, 1.4, -1.16], [s * .28, 1.4, -.86]], .014, STEEL, TRIM, 5); W.tube([[s * .28 - .13, 1.5, -.86], [s * .28 - .11, 1.4, -.86], [s * .28 + .11, 1.4, -.86], [s * .28 + .13, 1.5, -.86]], .017, BLACK, TRIM, 5) }
  for (const x of [-.28, .28]) for (const z of [-.33, .72]) {
    W.stack([[.95, .42, .44, z, .4, x], [1.1, .44, .46, z, .4, x]], CREAM);
    W.stack([[1.08, .42, .1, z + .23, .6, x], [1.5, .42, .12, z + .3, .6, x], [1.66, .34, .08, z + .32, .8, x]], CREAM); W.stack([[1.68, .2, .07, z + .33, .7, x], [1.84, .2, .07, z + .34, .7, x]], CREAM)
  }
  // Wings: an aerofoil, tapered beyond the struts, with a little dihedral.
  const wing = x => { const t = max(0, abs(x) - 2.6) / 2.75, c = 1.52 - .42 * t; return FOIL.map(([u, v]) => [x, 2.37 + abs(x) * .03 + v * c * 1.05, -.8 + .12 * t + u * c]) };
  const X = [0, .55, 1.6, 2.6, 4, 4.95, 5.35];
  for (const s of [-1, 1]) {
    W.loft([...X.map(x => wing(s * x)), wing(s * 5.42).map(p => [p[0], lerp(p[1], 2.55, .6), lerp(p[2], -.1, .25)])], i => i > 4 ? FULL : WHITE, i => i > 4 ? PAINT : TRIM, 2);
    // Gaps of the flaps and ailerons.
    const up = (x, u) => { const w = wing(s * x), a = w[4], b = w[5], t = (u - .62) / .38; return [s * x, lerp(a[1], b[1], t) + .004, lerp(a[2], b[2], t)] };
    for (const [a, b] of [[.62, 2.75], [2.78, 5.1]]) W.quad(up(a, .74), up(b, .74), up(b, .75), up(a, .75), GREY, TRIM, [0, 1, 0]);
    for (const x of [.62, 2.765, 5.1]) W.quad(up(x, .74), up(x + .014, .74), up(x + .014, 1), up(x, 1), GREY, TRIM, [0, 1, 0]);
    W.tube([[s * 1.35, 2.545, -.3], [s * 1.35, 2.57, -.3]], .06, STEEL, TRIM, 9);
    // Strut, with fairings, and lights at the tip.
    W.loft([[.54, .86, .02], [2.55, 2.43, .02]].map(([x, y, z]) => FIN.map(([u, v]) => [s * (x + v * .4), y - v * .5, z - .1 + u * .2])), WHITE);
    nav(W, s, s * 5.4, 2.55, -.3);
    // Main gear: a sprung leg, a wheel and its spat.
    W.loft([[.4, .76, .2], [.8, .6, .16], [1.14, .32, .12]].map(([x, y, d]) => W.plan([0, .06, d, .42, .8]).map(p => [s * x, y + p[0], p[2]])), WHITE);
    W.wheel(s * 1.22, .23, .42, .23, .15, 2);
    W.tube([[s * 1.22, .3, -.02], [s * 1.22, .32, .12], [s * 1.22, .34, .4], [s * 1.22, .34, .66], [s * 1.22, .32, .98]], [.05, .15, .175, .13, .02], FULL, PAINT, 10);
    // Tailplane.
    W.loft([[.03, 3.82, 1.0], [1.0, 3.98, .84], [1.72, 4.1, .66]].map(([x, z, c]) => FIN.map(([u, v]) => [s * x, 1.64 + v * c, z + u * c])), i => i ? WHITE : WHITE);
    W.quad([s * .1, 1.665, 4.42], [s * 1.68, 1.655, 4.46], [s * 1.68, 1.655, 4.472], [s * .1, 1.665, 4.432], GREY, TRIM, [0, 1, 0])
  }
  // Fin with a dorsal fillet, painted, and the rudder's gap.
  W.loft([[1.72, 2.7, 2.0], [1.9, 3.35, 1.42], [2.35, 3.72, 1.12], [2.95, 4.08, .8], [3.02, 4.2, .62]].map(([y, z, c]) => FIN.map(([u, v]) => [v * c * .85, y, z + u * c])), i => FULL, PAINT);
  for (const s of [-1, 1]) W.quad([s * .036, 1.95, 4.32], [s * .03, 2.95, 4.55], [s * .029, 2.95, 4.562], [s * .035, 1.95, 4.332], WHITE, TRIM, [s, 0, 0]);
  W.tube([[0, 3.02, 4.5], [0, 3.1, 4.5]], .04, RED, TAIL, 7);
  // Nose wheel.
  W.tube([[0, .8, -2.12], [0, .3, -2.22]], .04, STEEL, TRIM, 7); W.wheel(1e-4, .21, -2.22, .21, .13, 2);
  W.tube([[0, .28, -2.6], [0, .3, -2.48], [0, .32, -2.22], [0, .32, -2.0], [0, .3, -1.72]], [.04, .13, .15, .11, .02], FULL, PAINT, 10);
  // Intakes beside the spinner, landing light, exhaust, aerials, pitot.
  for (const s of [-1, 1]) W.pane([s * .13, 1.38, -2.985], [s * .13, 1.5, -2.985], [s * .24, 1.47, -2.96], [s * .24, 1.38, -2.96], .001, BLACK, [0, 0, -1], .02);
  W.stack([[.98, .26, .06, -2.93, .7], [1.09, .26, .06, -2.97, .7]], LAMP, HEAD); W.tube([[.2, .8, -2.4], [.24, .6, -2.25], [.24, .55, -2.0]], .035, GREY, TRIM, 7);
  W.tube([[0, 2.52, .9], [0, 2.86, 1.05]], .014, WHITE, TRIM, 5); W.tube([[-3.4, 2.38, -.66], [-3.4, 2.3, -.78], [-3.4, 2.3, -1.0]], .012, STEEL, TRIM, 5); W.tube([[0, 1.98, 2.8], [0, 2.1, 3.05]], .01, GREY, TRIM, 4);
  // Registration on both sides and on the port wing.
  sideMark(W, (z, y) => girth(between(tail, z), y), 1.78, 3.1, 1.36, 1.66, [0, 0, 1, 1]);
  { const u = (x, q) => { const w = wing(x), a = w[3], b = w[4]; return [x, lerp(a[1], b[1], q), lerp(a[2], b[2], q)] }; W.mark([[1, 0], [0, 1]].map(([q]) => [-4.2, -3.6, -3, -2.6].map(x => u(x, q))), [0, 0, 1, 1], [0, 1, 0]) }
  // Propeller: a spinner and two twisted blades.
  const P = workshop();
  P.tube([[0, 0, .04], [0, 0, -.04], [0, 0, -.16], [0, 0, -.27], [0, 0, -.33]], [.155, .155, .125, .065, .01], FULL, PAINT, 12);
  for (const s of [-1, 1]) P.loft([[.1, .1, 1.1, .05], [.3, .15, .75, .035], [.6, .15, .45, .024], [.85, .12, .3, .018], [.86, .12, .3, .018], [.97, .06, .25, .012]].map(([r, c, a, t]) => [[1, 0], [.3, 1], [-1, 0], [.3, -1]].map(([u, v]) => { const q = u * c / 2, k = v * t / 2; return [s * r, s * (q * cos(a) - k * sin(a)), -.08 + q * sin(a) + k * cos(a)] })), i => i === 4 ? hex(0xe3b62f) : DARK);
  return { body: W.finish(), marks: 'avioneta', paint: 0x1f5f86, parts: { prop: { at: [0, 1.3, -2.98], geometry: P.finish(), paint: 0xd9dcda } } }
};

// A light twin helicopter with an enclosed tail rotor. Army: gun, rockets.
// Rescue: white, with doors, belly and tail in the colour of the service.
function helicopter(army, rescue = false) {
  const W = workshop();
  const S = [[-3.0, .98, 1.15, 1.32, .24], [-2.82, .74, 1.17, 1.62, .78], [-2.4, .56, 1.2, 2.0, 1.24], [-1.75, .46, 1.24, 2.34, 1.54], [-.95, .43, 1.28, 2.48, 1.64], [.1, .43, 1.3, 2.52, 1.66], [1.2, .5, 1.36, 2.5, 1.56], [1.95, .84, 1.56, 2.42, 1.2], [2.6, 1.42, 1.85, 2.3, .7], [3.4, 1.62, 1.95, 2.26, .5], [4.9, 1.84, 2.04, 2.24, .32]];
  const skin = army ? FULL : WHITE, dress = army ? PAINT : TRIM;
  const n = 2 * H, upper = j => j >= H, glazed = (i, j) => i < 4 && upper(j) && !(i === 3 && (j === H + 3 || j === H + 4 || j === H + 5)) || i > 0 && i < 3 && (j === 1 || j === 2 || j === H - 2 || j === H - 3);
  // Green belly and tail behind a slanted edge, on the police machine.
  const green = (i, j) => !army && (i > 5 && (j < H || i > 6) || i > 2 && j > 1 && j < H - 2);
  W.loft(S.map(s => ring(s, 2.6, 2.4)), (i, j) => glazed(i, j) ? GLASS : green(i, j) ? FULL : skin, (i, j) => green(i, j) ? PAINT : dress);
  // Frames of the glass, along and across.
  for (const j of [0, H, H + 4, H + 5]) W.tube(S.slice(0, 5).map(s => ring(s, 2.6, 2.4)[j]), .024, army ? DARK : skin, TRIM, 5);
  for (const i of [2, 3]) W.tube(ring(S[i], 2.6, 2.4).slice(H), .022, army ? DARK : skin, TRIM, 5);
  // Cabin: floor, bulkhead, panel, seats.
  W.quad([-.6, .72, -2.3], [.6, .72, -2.3], [.7, .72, .1], [-.7, .72, .1], SEAT, TRIM, [0, 1, 0]);
  W.quad([-.72, .62, .08], [.72, .62, .08], [.78, 1.5, .08], [-.78, 1.5, .08], DARK, TRIM, [0, 0, -1]); W.quad([-.78, 1.5, .08], [.78, 1.5, .08], [.42, 2.44, .08], [-.42, 2.44, .08], DARK, TRIM, [0, 0, -1]);
  W.stack([[.72, .3, .3, -2.1, .3], [1.1, .7, .2, -2.12, .3], [1.36, .74, .18, -2.1, .4]], DARK);
  for (const x of [-.36, .36]) { bucket(W, x, .6, -1.02, SEAT, DARK); W.tube([[x, .74, -1.55], [x, 1.16, -1.45]], .018, BLACK, TRIM, 5) }
  // Doors, with windows behind the pilots.
  for (const s of [-1, 1]) {
    const x = (z, y) => s * (girth(between(S, z), y) + .006);
    for (const z of [-.9, .12, 1.1]) for (let i = 0; i < 6; i++) { const a = lerp(.62, 2.2, i / 6), b = lerp(.62, 2.2, (i + 1) / 6); W.quad([x(z, a), a, z - .008], [x(z, a), a, z + .008], [x(z, b), b, z + .008], [x(z, b), b, z - .008], GREY, TRIM, [s, 0, 0]) }
    for (const [a, b] of [[-.8, .0], [.24, .98]]) for (const [c, d] of [[1.36, 1.72], [1.72, 2.06]]) W.quad([x(a, c), c, a], [x(b, c), c, b], [x(b, d), d, b], [x(a, d), d, a], PANE, TRIM, [s, .1, 0]);
    // Skids.
    W.tube([[s * 1.02, .3, -2.35], [s * 1.04, .1, -2.15], [s * 1.05, .06, -1.85], [s * 1.05, .06, 1.35]], .045, DARK, TRIM, 7);
    for (const z of [-1.35, .75]) W.tube([[0, .5, z], [s * .5, .47, z], [s * .88, .3, z], [s * 1.05, .06, z]], .04, DARK, TRIM, 7, 0);
    W.block(min(s * .92, s * 1.12), max(s * .92, s * 1.12), .34, .37, -1.3, .7, DARK);
    // Tailplane with end plates; exhausts.
    W.loft([[.1, 4.2, .62], [1.15, 4.3, .5]].map(([X, z, c]) => FIN.map(([u, v]) => [s * X, 2.08 + v * c, z + u * c])), FULL, PAINT);
    W.loft([[1.72, 4.42, .5], [2.1, 4.25, .6], [2.55, 4.45, .45]].map(([y, z, c]) => FIN.map(([u, v]) => [s * 1.16 + v * c * .7, y, z + u * c])), skin, dress);
    W.tube([[s * .3, 2.72, 1.35], [s * .38, 2.74, 1.75], [s * .42, 2.74, 1.95]], [.13, .13, .15], GREY, TRIM, 10); W.tube([[s * .42, 2.74, 1.955], [s * .42, 2.74, 1.965]], .125, BLACK, TRIM, 10);
    nav(W, s, s * 1.18, 2.1, 4.3)
  }
  // Engine housing, mast.
  W.stack([[2.36, 1.16, 3.0, .45, .5], [2.68, 1.08, 2.7, .4, .5], [2.88, .74, 1.9, .3, .6], [2.96, .4, 1.1, .2, .7]], FULL, PAINT, 2, 3);
  for (const s of [-1, 1]) W.quad([s * .565, 2.5, -.75], [s * .565, 2.5, -.15], [s * .545, 2.66, -.15], [s * .545, 2.66, -.7], BLACK, TRIM, [s, .1, 0]);
  W.tube([[0, 2.9, .1], [0, 3.2, .1]], .08, GREY, TRIM, 8);
  // Tail: a fin round the fan, and its duct.
  const C = [2.16, 5.45], R = .56, N = 18, shell = (r, x, k) => [x, C[0] + r * sin(k * 2 * PI / N), C[1] + r * cos(k * 2 * PI / N)];
  for (let k = 0; k < N; k++) {
    const m = [0, sin((k + .5) * 2 * PI / N), cos((k + .5) * 2 * PI / N)];
    for (const s of [-1, 1]) W.quad(shell(R, s * .12, k), shell(R, s * .12, k + 1), shell(.74, s * .07, k + 1), shell(.74, s * .07, k), FULL, PAINT, [s, 0, 0]);
    W.quad(shell(R, -.12, k), shell(R, -.12, k + 1), shell(R, .12, k + 1), shell(R, .12, k), DARK, TRIM, m.map(v => -v)); W.quad(shell(.74, -.07, k), shell(.74, -.07, k + 1), shell(.74, .07, k + 1), shell(.74, .07, k), FULL, PAINT, m)
  }
  W.loft([[2.7, 5.0, 1.0], [3.1, 5.4, .72], [3.5, 5.7, .52]].map(([y, z, c]) => FIN.map(([u, v]) => [v * c, y, z + u * c])), FULL, PAINT);
  W.loft([[1.62, 5.05, .8], [1.3, 5.3, .5]].map(([y, z, c]) => FIN.map(([u, v]) => [v * c, y, z + u * c])), FULL, PAINT);
  W.tube([[0, 3.5, 5.95], [0, 3.6, 5.95]], .05, RED, TAIL, 7);
  // Camera ball, searchlight, wire cutters, aerials.
  W.tube([[0, .56, -2.35], [0, .44, -2.35]], .06, DARK, TRIM, 7); W.stack([[.2, .16, .16, -2.35, 1], [.27, .27, .27, -2.35, 1], [.38, .27, .27, -2.35, 1], [.45, .16, .16, -2.35, 1]], DARK, TRIM, 3, 3); W.quad([-.07, .28, -2.5], [.07, .28, -2.5], [.07, .37, -2.5], [-.07, .37, -2.5], PANE, TRIM, [0, 0, -1]);
  if (!army && !rescue) W.tube([[.78, .4, -.6], [.78, .4, -.86]], [.13, .16], LAMP, HEAD, 10);
  W.tube([[0, 2.42, -1.4], [0, 2.72, -1.5]], .015, DARK, TRIM, 4); W.tube([[0, 2.27, 3.0], [0, 2.5, 3.1]], .012, WHITE, TRIM, 4);
  if (army) for (const s of [-1, 1]) {
    // Stub wings with a rocket pod and a gun.
    W.loft([[.7, .5], [1.5, .38]].map(([x, c]) => FIN.map(([u, v]) => [s * x, 1.0 + v * c, -.45 + u * c])), FULL, PAINT);
    W.tube([[s * 1.4, .8, -1.1], [s * 1.4, .8, -1.0], [s * 1.4, .8, .3], [s * 1.4, .8, .42]], [.17, .19, .19, .12], hex(0x3a4128), TRIM, 12);
    for (let i = 0; i < 7; i++) { const a = i * PI / 3, r = i ? .11 : 0; W.tube([[s * 1.4 + r * cos(a), .8 + r * sin(a), -1.105], [s * 1.4 + r * cos(a), .8 + r * sin(a), -1.115]], .035, BLACK, TRIM, 6) }
    W.block(s * 1.4 - .03, s * 1.4 + .03, .9, 1.02, -.4, 0, DARK)
  }
  sideMark(W, (z, y) => girth(between(S, z), y), army ? .2 : -.75, army ? 1.5 : 1.1, army ? .95 : 1.0, army ? 1.22 : 1.3, army ? [.01, .5, .73, 1] : [.01, 0, .73, .5]);
  sideMark(W, (z, y) => girth(between(S, z), y), 3.0, 3.4, 1.92, 2.1, [.771, .0625, .918, .375], 2);
  // Main rotor: hub and four drooping blades.
  const Q = workshop();
  Q.tube([[0, -.1, 0], [0, .12, 0]], .13, GREY, TRIM, 9);
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + .3, at = (r, u, v) => [r * cos(a) - u * sin(a), v - .012 * r * r * .6, r * sin(a) + u * cos(a)];
    Q.loft([[.1, .1, .07], [.6, .11, .06], [.75, .28, .035], [4.7, .28, .028], [4.72, .28, .028], [4.95, .2, .02]].map(([r, c, t]) => [at(r, -c / 2, 0), at(r, -c / 4, t), at(r, c / 2, 0), at(r, -c / 4, -t / 2)]), i => i === 4 ? hex(0xe3b62f) : i ? hex(0x2a2d2f) : GREY)
  }
  const F = workshop();
  F.tube([[-.05, 0, 0], [.05, 0, 0]], .12, GREY, TRIM, 9);
  for (let k = 0; k < 8; k++) { const a = k * PI / 4, c = cos(a), s = sin(a); F.both([-.03, .1 * s - .04 * c, .1 * c + .04 * s], [.03, .1 * s + .04 * c, .1 * c - .04 * s], [.02, .54 * s + .05 * c, .54 * c - .05 * s], [-.02, .54 * s - .05 * c, .54 * c + .05 * s], STEEL) }
  return { body: W.finish(), marks: army ? 'ejercito' : rescue ? 'rescate' : 'guardia', paint: army ? 0x5a6338 : rescue ? 0xd2502a : 0x14563c, seats: [[-.36, .92, -1.06], [.36, .92, -1.06]],
    parts: { rotor: { at: [0, 3.18, .1], geometry: Q.finish() }, fan: { at: [0, ...C], geometry: F.finish() } }, lamps: army || rescue ? [] : [[0, .36, .6], [0, 2.62, 2.05]] }
}
BUILD.heli = () => helicopter(false);
BUILD.gunship = () => helicopter(true);
BUILD.helicoptero = () => helicopter(false, true);

// Armoured 4x4: the tactical vehicle of the Guardia Civil, or the army's with
// a gun on the roof.
function armoured(army) {
  const W = workshop(), body = (list, what = PAINT, col = FULL, caps = 3) => W.loft(list.map(([z, w0, y0, w1, y1, w2, y2]) => [[-w0, y0, z], [-w1, y1, z], [-w2, y2, z], [w2, y2, z], [w1, y1, z], [w0, y0, z]]), col, what, caps);
  const zf = -1.62, zr = 1.5, r = .5, track = .94;
  // Chassis, bonnet, cabin, cargo body.
  body([[-2.3, .5, .5, .55, .7, .5, .78], [2.35, .5, .5, .55, .7, .5, .78]], TRIM, BLACK);
  body([[-2.42, .7, .72, .86, .98, .74, 1.2], [-2.3, .76, .68, .9, 1.04, .78, 1.28], [-1.02, .82, .62, 1.0, 1.14, .9, 1.46]]);
  const cab = [[-1.04, .82, .6, 1.0, 1.32, .92, 1.46], [-.52, .82, .56, 1.0, 1.32, .8, 2.14], [.95, .82, .56, 1.0, 1.32, .8, 2.18], [2.12, .8, .62, .99, 1.32, .8, 2.02], [2.42, .76, .72, .94, 1.3, .8, 1.72]];
  body(cab);
  const wall = (z, y) => { const c = between(cab, z); return y < c[4] ? lerp(c[1], c[3], (y - c[2]) / (c[4] - c[2])) : lerp(c[3], c[5], (y - c[4]) / (c[6] - c[4])) };
  for (const s of [-1, 1]) {
    const P = (z, y, d = .01) => [s * (wall(z, y) + d), y, z], patch = (z0, z1, y0, y1, c, d, t = 0) => W.quad(P(z0 + t, y0, d), P(z1, y0, d), P(z1, y1, d), P(z0, y1, d), c, TRIM, [s, .1, 0]);
    // Two doors and a rear hatch with thick little windows and their frames.
    for (const z of [-.42, .32, 1.06]) { patch(z - .008, z + .008, .62, 1.3, BLACK, .008); patch(z - .008, z + .008, 1.34, 2.06, BLACK, .008) }
    patch(-.42, 1.06, .605, .62, BLACK, .008);
    for (const [a, b] of [[-.36, .22], [.42, .96], [1.3, 1.78]]) { patch(a, b, 1.46, 1.92, DARK, .02); patch(a + .05, b - .05, 1.51, 1.87, PANE, .03); for (const y of [1.5, 1.88]) for (const z of [a + .03, b - .03]) W.block(min(s * (wall(z, y) + .02), s * (wall(z, y) + .04)), max(s * (wall(z, y) + .02), s * (wall(z, y) + .04)), y - .015, y + .015, z - .015, z + .015, GREY) }
    for (const z of [.16, .92]) W.block(min(s * 1.0, s * 1.05), max(s * 1.0, s * 1.05), 1.18, 1.22, z - .1, z + .04, BLACK);
    for (const z of [-.42, .36]) for (const y of [.8, 1.12]) W.tube([[s * (wall(z, y) + .02), y - .05, z], [s * (wall(z, y) + .02), y + .05, z]], .025, DARK, TRIM, 6);
    // Mudguards over both wheels, step, snorkel, mirror.
    for (const c of [zf, zr]) {
      const A = Array.from({ length: 8 }, (_, i) => .22 + i * (PI - .44) / 7), g = (R, x, a) => [s * x, r + R * sin(a), c - R * cos(a)];
      W.sheet(A.map(a => [g(.64, .7, a), g(.64, 1.14, a), g(.6, 1.18, a), g(.55, 1.17, a)]), FULL, PAINT, p => [s * .3, p[1] - r, p[2] - c]); W.sheet(A.map(a => [g(.6, .7, a), g(.55, 1.17, a)]), BLACK, TRIM, p => [0, r - p[1], c - p[2]]);
      W.wheel(s * track, r, c, r, .32, c === zf ? 1 : 2, army ? hex(0x4c5532) : hex(0x23382f));
      W.tube([[0, r, c], [s * .8, r, c]], .07, BLACK, TRIM, 6)
    }
    W.block(min(s * .8, s * 1.12), max(s * .8, s * 1.12), .44, .49, -.85, .78, BLACK);
    W.tube([[s * 1.0, 1.36, -.86], [s * 1.2, 1.5, -.9]], .018, BLACK, TRIM, 5); W.block(min(s * 1.12, s * 1.32), max(s * 1.12, s * 1.32), 1.46, 1.78, -.96, -.88, BLACK); W.quad([s * 1.14, 1.49, -.875], [s * 1.3, 1.49, -.875], [s * 1.3, 1.75, -.875], [s * 1.14, 1.75, -.875], STEEL, TRIM, [0, 0, 1]);
    // Lamps, front and rear; towing eyes.
    W.tube([[s * .63, .98, -2.4], [s * .63, .98, -2.46]], .13, DARK, TRIM, 10); W.tube([[s * .63, .98, -2.46], [s * .63, .98, -2.475]], .1, LAMP, HEAD, 10);
    W.block(min(s * .7, s * .84), max(s * .7, s * .84), 1.14, 1.2, -2.4, -2.33, hex(0xd27812));
    W.block(min(s * .72, s * .88), max(s * .72, s * .88), .92, 1.12, 2.36, 2.47, hex(0x9c1512), TAIL); W.tube([[s * .4, .58, -2.62], [s * .4, .68, -2.7], [s * .4, .76, -2.62]], .025, STEEL, TRIM, 5);
    // Panes of the split windscreen.
    W.pane([s * .03, 1.48, -1.03], [s * .9, 1.48, -1.03], [s * .79, 2.12, -.535], [s * .03, 2.12, -.535], .055, DARK, [0, .6, -1], .008); W.pane([s * .05, 1.52, -1.0], [s * .86, 1.52, -1.0], [s * .75, 2.08, -.565], [s * .05, 2.08, -.565], .07, PANE, [0, .6, -1], .02);
    W.tube([[s * .4, 1.5, -1.05], [s * .55, 1.84, -.79]], .01, BLACK, TRIM, 4)
  }
  W.tube([[.95, 1.2, -1.3], [1.03, 1.45, -1.05], [.98, 2.2, -.5], [.98, 2.32, -.62]], .05, BLACK, TRIM, 7);
  // Grille, bumper with winch, bonnet vents.
  W.quad([-.48, .8, -2.445], [.48, .8, -2.445], [.46, 1.14, -2.44], [-.46, 1.14, -2.44], BLACK, TRIM, [0, 0, -1]);
  for (let i = 0; i < 6; i++) W.block(-.46, .46, .82 + i * .055, .84 + i * .055, -2.475, -2.44, FULL, PAINT);
  W.stack([[.48, 1.9, .26, -2.52, .5], [.52, 2.0, .3, -2.52, .5], [.7, 2.0, .3, -2.52, .5], [.74, 1.9, .26, -2.52, .5]], BLACK); W.tube([[-.24, .62, -2.68], [.24, .62, -2.68]], .07, GREY, TRIM, 8);
  W.quad([-.26, .5, -2.68], [.26, .5, -2.68], [.26, .6, -2.68], [-.26, .6, -2.68], hex(0xe9e9e2), TRIM, [0, 0, -1]);
  for (const x of [-.36, .36]) for (let i = 0; i < 4; i++) W.block(x - .2, x + .2, 1.33 + i * .03, 1.36 + i * .03, -1.86 + i * .1, -1.81 + i * .1, BLACK);
  // Back: door, spare wheel, ladder, plate.
  W.quad([-.44, .78, 2.43], [.44, .78, 2.43], [.44, 1.66, 2.435], [-.44, 1.66, 2.435], DARK, TRIM, [0, 0, 1]); W.quad([-.42, .8, 2.445], [.42, .8, 2.445], [.42, 1.64, 2.445], [-.42, 1.64, 2.445], FULL, PAINT, [0, 0, 1]); W.quad([-.24, 1.36, 2.46], [.24, 1.36, 2.46], [.24, 1.58, 2.46], [-.24, 1.58, 2.46], PANE, TRIM, [0, 0, 1]);
  W.tube([[0, 1.02, 2.46], [0, 1.02, 2.68]], .4, DARK, TRIM, 16); W.tube([[0, 1.02, 2.68], [0, 1.02, 2.7]], .22, GREY, TRIM, 12);
  W.block(-1.0, 1.0, .5, .68, 2.36, 2.5, BLACK); W.quad([-.26, .54, 2.51], [.26, .54, 2.51], [.26, .64, 2.51], [-.26, .64, 2.51], hex(0xe9e9e2), TRIM, [0, 0, 1]);
  // Roof: hatch, rails, aerials, and the light bar or the gun.
  W.stack([[2.16, .74, .74, .35, 1], [2.24, .7, .7, .35, 1]], DARK, TRIM, 3, 4);
  for (const s of [-1, 1]) { W.tube([[s * .72, 2.1, -.3], [s * .72, 2.3, -.24], [s * .72, 2.3, 1.7], [s * .72, 2.06, 1.78]], .022, BLACK, TRIM, 5); W.tube([[s * .7, 1.95, 2.2], [s * .74, 3.0, 2.5]], .009, BLACK, TRIM, 4) }
  for (const z of [.9, 1.3, 1.68]) W.tube([[-.72, 2.3, z], [.72, 2.3, z]], .018, BLACK, TRIM, 5);
  if (army) {
    // Gun behind a shield, cans and rolled canvas on the rack.
    W.tube([[0, 2.24, .3], [0, 2.52, .3]], .05, DARK, TRIM, 7); W.block(-.08, .08, 2.5, 2.64, 0, .55, DARK); W.tube([[0, 2.58, 0], [0, 2.58, -.95]], [.035, .022], DARK, TRIM, 7); W.block(.08, .24, 2.46, 2.62, .15, .4, hex(0x4c5532));
    for (const s of [-1, 1]) W.both([s * .07, 2.38, -.12], [s * .5, 2.38, .02], [s * .46, 2.84, .06], [s * .07, 2.88, -.08], FULL, PAINT);
    W.tube([[-.62, 2.42, 1.55], [.62, 2.42, 1.55]], .12, hex(0x7a7350), TRIM, 9);
    for (const x of [-.45, -.1, .25]) W.stack([[2.32, .28, .16, 1.15, .3, x], [2.68, .28, .16, 1.15, .3, x]], hex(0x434a2c))
  } else W.block(-.62, .62, 2.17, 2.22, -.42, -.2, BLACK);
  // Letters on the bonnet's side, doors and tail.
  const D = (z, y) => wall(z, y) + .004;
  if (army) { sideMark(W, D, 1.12, 2.2, 1.12, 1.31, [.01, 0, .73, .5], 2); sideMark(W, D, -.36, -.12, 1.04, 1.16, [.771, .0625, .918, .375], 2) }
  else {
    sideMark(W, D, 1.12, 2.2, 1.12, 1.31, [.01, .5, .73, 1], 2); sideMark(W, D, -.3, .1, .74, 1.24, [.775, .47, .905, 1], 2); sideMark(W, D, .5, .8, 1.02, 1.18, [.771, .0625, .918, .375], 2);
  }
  return { body: W.finish(.4), marks: army ? 'ejercito' : 'guardia', paint: army ? 0x5a6338 : 0x17352b, track, wheel: r, lamps: army || rescue ? [] : [[-.33, 2.29, -.31], [.33, 2.29, -.31]] }
}
BUILD.swat = () => armoured(false);
BUILD.jeep = () => armoured(true);

// Battle tank of the army: seven road wheels a side behind skirts, and a
// turret with a wedge front that turns on its own.
BUILD.tank = () => {
  const W = workshop(), camo = hex(0x474f2f), r = .35;
  // Hull: a narrow tub between the tracks and a wide deck over them.
  W.loft([[-3.45, .62, .95], [-2.9, .42, 1.1], [3.3, .42, 1.1], [3.62, .7, 1.1]].map(([z, a, b]) => [[-1.02, a, z], [-1.02, b, z], [1.02, b, z], [1.02, a, z]]), hex(0x2b3020));
  W.loft([[-3.72, .92, 1.02], [-3.5, .92, 1.12], [-1.95, .98, 1.47], [2.2, .98, 1.47], [2.45, .98, 1.56], [3.66, 1.0, 1.56], [3.74, 1.08, 1.46]].map(([z, a, b]) => [[-1.72, a, z], [-1.72, b - .06, z], [-1.6, b, z], [1.6, b, z], [1.72, b - .06, z], [1.72, a, z]]), FULL, PAINT);
  for (const s of [-1, 1]) {
    // Track: a belt of links over idler, road wheels and sprocket.
    const arc = (z, y, R, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = lerp(a, b, i / n); return [y + R * sin(t), z + R * cos(t)] });
    const path = [...arc(-3.12, .66, .37, PI * 1.32, PI * .5, 7), ...Array.from({ length: 21 }, (_, i) => [1.02 - .03 * sin(i * PI / 5) ** 2, lerp(-2.8, 2.8, i / 20)]), ...arc(3.12, .68, .38, PI * .5, -PI * .32, 7), ...Array.from({ length: 27 }, (_, i) => [.0, lerp(2.62, -2.62, i / 26)])];
    path.forEach((a, i) => {
      const b = path[(i + 1) % path.length], q = [(a[0] + b[0]) / 2 - .55, (a[1] + b[1]) / 2 * .2], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      const k = n[0] * q[0] + n[1] * q[1] < 0 ? -1 : 1, P = (x, v, d) => [s * x, max(.0, v[0] + n[0] * k * d), v[1] + n[1] * k * d], c = i % 2 ? DARK : hex(0x2a2b28), out = [0, n[0] * k, n[1] * k];
      W.quad(P(1.06, a, .02), P(1.68, a, .02), P(1.68, b, .02), P(1.06, b, .02), c, TRIM, out); W.quad(P(1.06, a, -.06), P(1.68, a, -.06), P(1.68, b, -.06), P(1.06, b, -.06), BLACK, TRIM, out.map(v => -v));
      W.quad(P(1.68, a, .02), P(1.68, b, .02), P(1.68, b, -.06), P(1.68, a, -.06), c, TRIM, [s, 0, 0])
    });
    for (let i = 0; i < 7; i++) W.wheel(s * 1.42, r + .03, lerp(-2.45, 2.45, i / 6), r, .42, 2, hex(0x4a5232));
    W.wheel(s * 1.42, .66, -3.12, .3, .4, 2, hex(0x4a5232)); W.wheel(s * 1.42, .68, 3.12, .32, .4, 2, hex(0x3a3f2a));
    // Skirts: heavy plates forward, lighter ones aft; mudflaps.
    for (let i = 0; i < 7; i++) { const a = -3.5 + i * .97, b = a + .945, h = i < 3; W.block(min(s * 1.7, s * (h ? 1.82 : 1.76)), max(s * 1.7, s * (h ? 1.82 : 1.76)), i === 0 ? .72 : .6, 1.24, a, b, i % 3 === 1 ? camo : FULL, i % 3 === 1 ? TRIM : PAINT) }
    W.block(min(s * 1.1, s * 1.7), max(s * 1.1, s * 1.7), .5, .96, 3.66, 3.7, BLACK); W.block(min(s * 1.1, s * 1.7), max(s * 1.1, s * 1.7), .62, .96, -3.72, -3.68, BLACK);
    // Headlamps, rear lamps, towing cables, round engine grilles.
    W.block(min(s * 1.2, s * 1.42), max(s * 1.2, s * 1.42), 1.12, 1.26, -3.42, -3.3, DARK); W.block(min(s * 1.23, s * 1.39), max(s * 1.23, s * 1.39), 1.14, 1.24, -3.43, -3.42, LAMP, HEAD);
    W.block(min(s * 1.4, s * 1.6), max(s * 1.4, s * 1.6), 1.2, 1.3, 3.72, 3.77, hex(0x9c1512), TAIL);
    W.tube([[s * 1.5, 1.5, -1.6], [s * 1.52, 1.5, 0], [s * 1.5, 1.5, 2.0]], .025, GREY, TRIM, 5);
    W.tube([[s * .72, 1.56, 3.0], [s * .72, 1.59, 3.0]], .42, camo, TRIM, 16); W.tube([[s * .72, 1.59, 3.0], [s * .72, 1.6, 3.0]], .35, BLACK, TRIM, 16);
    for (const a of [0, PI / 3, 2 * PI / 3]) W.tube([[s * .72 - .34 * cos(a), 1.605, 3 - .34 * sin(a)], [s * .72 + .34 * cos(a), 1.605, 3 + .34 * sin(a)]], .014, camo, TRIM, 4);
    W.quad([s * .15, 1.0, 3.755], [s * .95, 1.0, 3.755], [s * .95, 1.36, 3.755], [s * .15, 1.36, 3.755], BLACK, TRIM, [0, 0, 1])
  }
  for (let i = 0; i < 6; i++) W.block(-.95, .95, 1.02 + i * .06, 1.05 + i * .06, 3.75, 3.78, camo);
  // Driver's hatch and periscopes, spare links on the bow.
  W.stack([[1.44, .72, .6, -1.72, .5, .55], [1.51, .68, .56, -1.72, .5, .55]], camo); for (const x of [.36, .55, .74]) W.block(x - .07, x + .07, 1.44, 1.54, -2.12, -2.04, PANE);
  for (let i = 0; i < 6; i++) W.block(-.95 + i * .33, -.68 + i * .33, .98, 1.12, -3.62, -3.5, DARK);
  // Turret, about the centre of its ring.
  const Q = workshop(), half = (y, p) => [...p.map(([x, z]) => [x, y, z]), ...p.slice().reverse().map(([x, z]) => [-x, y, z])];
  Q.tube([[0, -.12, 0], [0, .06, 0]], 1.05, DARK, TRIM, 20, 0);
  Q.loft([half(.04, [[.34, -1.62], [1.18, -.95], [1.3, .1], [1.24, 1.75]]), half(.4, [[.34, -2.5], [1.36, -1.5], [1.42, .1], [1.34, 1.82]]), half(.78, [[.34, -1.6], [1.12, -.95], [1.24, .1], [1.18, 1.8]])], FULL, PAINT);
  Q.loft([half(.16, [[1.2, 1.7], [1.2, 2.55]]), half(.7, [[1.2, 1.7], [1.2, 2.62]])], camo);
  // Mantlet and gun, with its thermal sleeve and fume extractor.
  Q.block(-.34, .34, .1, .72, -1.75, -1.0, camo);
  Q.tube([[0, .4, -1.7], [0, .4, -2.3]], [.2, .15], camo, TRIM, 12);
  Q.tube([[0, .4, -2.3], [0, .4, -3.7], [0, .4, -3.72], [0, .4, -3.95], [0, .4, -4.45], [0, .4, -4.5], [0, .4, -6.1], [0, .4, -6.22]], [.105, .098, .098, .14, .14, .09, .082, .088], FULL, PAINT, 12);
  Q.tube([[0, .4, -6.221], [0, .4, -6.23]], .06, BLACK, TRIM, 10); for (const z of [-2.9, -3.4, -4.9, -5.5]) Q.tube([[0, .4, z], [0, .4, z + .03]], .108, camo, TRIM, 12);
  // Sights, hatches, machine gun, smoke dischargers, baskets, aerials.
  Q.block(.5, .95, .76, 1.04, -.95, -.35, FULL, PAINT); Q.block(.55, .9, .82, .98, -.965, -.95, PANE);
  Q.tube([[.55, .78, .15], [.55, 1.02, .15], [.55, 1.24, .15]], [.17, .16, .15], FULL, PAINT, 10); Q.block(.45, .65, 1.05, 1.18, -.02, 0, PANE);
  for (const [x, z] of [[.55, .75], [-.55, .6]]) { Q.stack([[.76, .84, .84, z, 1, x], [.86, .8, .8, z, 1, x]], camo, TRIM, 3, 4); for (let i = 0; i < 6; i++) { const a = i * PI / 3; Q.block(x + .36 * cos(a) - .05, x + .36 * cos(a) + .05, .84, .92, z + .36 * sin(a) - .05, z + .36 * sin(a) + .05, PANE) } }
  Q.tube([[-.55, .86, .2], [-.55, 1.08, .2]], .03, DARK, TRIM, 6); Q.block(-.6, -.5, 1.05, 1.16, -.1, .45, DARK); Q.tube([[-.55, 1.11, -.1], [-.55, 1.11, -.65]], .02, DARK, TRIM, 6);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) for (const y of [.42, .6]) Q.tube([[s * 1.38, y, .55 + i * .2], [s * 1.56, y + .08, .5 + i * .2]], .05, DARK, TRIM, 7);
    Q.tube([[s * 1.05, .7, 2.5], [s * 1.12, 2.6, 2.7]], .011, BLACK, TRIM, 4);
    for (const y of [.25, .5, .7]) Q.tube([[s * 1.22, y, 1.9], [s * 1.24, y, 2.62]], .014, GREY, TRIM, 4)
  }
  for (const y of [.25, .5, .72]) Q.tube([[-1.24, y, 2.64], [1.24, y, 2.64]], .014, GREY, TRIM, 4);
  Q.tube([[-.8, .62, 2.35], [.8, .62, 2.35]], .16, hex(0x7a7350), TRIM, 9);
  sideMark(Q, (z, y) => lerp(1.42, 1.24, (y - .4) / .38) + .01 - max(0, z - .1) * .035, -.35, .35, .44, .68, [.771, .0625, .918, .375], 2);
  sideMark(W, () => 1.765, .5, 1.3, .82, 1.02, [.01, 0, .73, .5], 2);
  return { body: W.finish(.5), marks: 'ejercito', paint: 0x5a6338, wheel: r, track: 1.42, parts: { turret: { at: [0, 1.6, -.1], geometry: Q.finish(.5) } } }
};

export { BUILD, FIN, FOIL, H, between, girth, nav, over, ring, sideMark, under };