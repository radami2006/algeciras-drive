import { modelKit } from './modelkit.js';

// Airliners of invented companies: a twin-jet of 37 m and a turboprop of
// 27 m, at the general proportions of their classes. The colours and the name
// are the livery of each aircraft (airfield.js). Nose to -z, wheels at y = 0.
const { PI, cos, sin } = Math;
const WHITE = 0xf4f4f1, METAL = 0xb9bfc1, DARK = 0x22282b, GLASS = 0x11181d;

function body(k, stations, near, tail) {
  const n = near ? 16 : 8;
  k.loft(stations.map(([z, r, y]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) * 2 * PI / n; return [r * cos(a), y + r * sin(a), z] })), WHITE, 0, true);
  // The tail cone wears the colour of the company, cut on a slant.
  k.loft(stations.filter(q => q[0] >= tail).map(([z, r, y]) => Array.from({ length: n }, (_, i) => { const a = (i + .5) * 2 * PI / n; return [(r + .025) * cos(a), y + (r + .025) * sin(a), z] })), (i, j) => i === 0 && sin((j + 1) * 2 * PI / n) > .2 ? null : 0xffffff, 1, true)
}
// Panes and doors laid on the skin: (z, angle over the horizon) on side s.
function skin(stations) {
  return (s, z, a, out = .035) => {
    let i = 1; while (i < stations.length - 1 && stations[i][0] < z) i++;
    const [A, B] = [stations[i - 1], stations[i]], t = (z - A[0]) / (B[0] - A[0]), r = A[1] + (B[1] - A[1]) * t + out;
    return [s * r * cos(a), A[2] + (B[2] - A[2]) * t + r * sin(a), z]
  }
}
function fittings(k, stations, near, panes, doors) {
  const at = skin(stations);
  for (const s of [-1, 1]) {
    // Each pane: [z front low, z back low, z front high, z back high, low angle, high angle, inner edge].
    for (const [z0, z1, z2, z3, a0, a1, b0, b1] of panes) k.face([at(s, z0, a0), at(s, z1, a1), at(s, z3, b1), at(s, z2, b0)], GLASS, 4);
    if (near) for (const [z, w, lo, hi] of doors) for (let i = 0; i < 4; i++) { const a = lo + (hi - lo) * i / 4, b = lo + (hi - lo) * (i + 1) / 4; k.face([at(s, z, a, .02), at(s, z + w, a, .02), at(s, z + w, b, .02), at(s, z, b, .02)], 0xcfd3d2) }
  }
}
// Tapered surface: root and tip are [x, y, z of the leading edge, chord, thickness].
function wing(k, [x, y, z, c, t], [X, Y, Z, C, S], colour, mark, near, upright = false) {
  const foil = near ? [[0, 0], [.12, .5], [.42, .42], [1, 0], [.42, -.3], [.12, -.36]] : [[0, 0], [.35, .5], [1, 0], [.35, -.35]];
  const ring = (px, py, pz, pc, pt) => foil.map(([u, v]) => upright ? [px + v * pt, py, pz + u * pc] : [px, py + v * pt, pz + u * pc]);
  k.loft([ring(x, y, z, c, t), ring(X, Y, Z, C, S)], colour, mark, true);
  k.face(ring(X, Y, Z, C, S), colour, mark)
}
const wheel = (k, x, z, r, w, near) => { for (const s of [-1, 1]) k.bar([x + s * w - .15, r, z], [x + s * w + .15, r, z], r, 0x17191a, near ? 10 : 5, r, 10) };

const MODELS = {
  jet(near) {
    const k = modelKit(), Y = 3.5, R = 1.97;
    const S0 = [[-18.6, .06, Y - .42], [-18.35, .5, Y - .4], [-17.6, 1.05, Y - .3], [-16.4, 1.55, Y - .13], [-14.6, 1.9, Y - .02], [-13, R, Y], [5, R, Y], [8.5, 1.9, Y + .07], [12, 1.52, Y + .42], [15.5, .92, Y + .92], [18.4, .3, Y + 1.32]];
    body(k, S0, near, 8);
    fittings(k, S0, near, [[-17.05, -16.7, -16.35, -16.0, 1.5, .93, 1.52, 1.02], [-16.66, -16.02, -15.95, -15.5, .88, .55, 1, .68], [-15.96, -15.2, -15.44, -14.95, .5, .36, .66, .6]], [[-14, .85, -.3, .62], [9.7, .85, -.3, .62]]);
    for (const s of [-1, 1]) {
      // Cabin windows and doors follow the curve of the side.
      k.face([[s * 1.99, Y + .32, -12.6], [s * 1.99, Y + .32, 8], [s * 1.9, Y + .72, 8], [s * 1.9, Y + .72, -12.6]], WHITE, 11, [[0, 0], [20.6, 0], [20.6, 1], [0, 1]]);
      k.name(s, 1.86, Y + .86, -12, -3.2, .92, 0xffffff, 7, -.42);
      // Wing with its bent trailing edge, fairing, winglet and flap tracks.
      const S = 16.9;
      wing(k, [s * 1.2, Y - 1.12, -4.4, 7.4, 1.05], [s * 6, Y - .72, -1.6, 4.1, .62], METAL, 0, near); wing(k, [s * 6, Y - .72, -1.6, 4.1, .62], [s * S, Y + .12, 4.6, 1.5, .24], METAL, 0, near);
      wing(k, [s * S, Y + .12, 4.6, 1.5, .24], [s * (S + .5), Y + 2.3, 6.1, .75, .12], 0xffffff, 1, near);
      wing(k, [s * .5, Y + 1.05, 13.5, 3.6, .4], [s * 6.2, Y + 1.5, 16.8, 1.3, .16], METAL, 0, near);
      // Engine: cowl in the company colour, polished lip, dark fan and cone.
      const ex = s * 5.7, ey = 1.72, n = near ? 14 : 7;
      k.turned(ex, ey, [[-5.2, .98], [-4.6, 1.12], [-2.9, 1.1], [-1.4, .82]], 0xffffff, n, 1);
      k.turned(ex, ey, [[-4.9, .8], [-5.22, .9], [-5.2, .99], [-5, 1.05]], 0xd9dcdc, n);
      k.turned(ex, ey, [[-4.7, .02], [-4.7, .84]], DARK, n); k.turned(ex, ey, [[-1.4, .82], [-1.4, .5], [-.7, .42], [-.2, .02]], 0x5b6062, n);
      k.face([[ex, ey + .9, -4], [ex, ey + 1, -1], [ex, Y - .55, .6], [ex, Y - .7, -1.7]], WHITE);
      if (near) k.turned(ex, ey, [[-5.05, .02], [-4.72, .3]], 0xc9cdcd, 8);
      wheel(k, s * 3.1, 1.7, .56, .42, near); k.box(s * 3.1, .5, 1.7, .22, 2, .22, METAL, 10)
    }
    k.turned(0, Y - 1.1, [[-5.6, .2], [-3.6, 1.25], [2.6, 1.25], [5, .2]], WHITE, near ? 12 : 6);
    // Fin with the emblem of the company.
    wing(k, [0, Y + 1.3, 10.6, 6.2, .5], [0, Y + 8, 16.9, 2.1, .22], 0xffffff, 1, near, true);
    for (const s of [-1, 1]) k.face([0, 1, 2, 3, 4, 5].map(i => [s * .2, Y + 4.9 + 1.15 * sin(i * PI / 3), 15.6 + 1.15 * cos(i * PI / 3)]), 0xffffff, 2);
    wheel(k, 0, -13.2, .38, .26, near); k.box(0, .4, -13.2, .16, 1.6, .16, METAL, 10);
    return k
  },
  // High-wing turboprop with a T-tail.
  prop(near) {
    const k = modelKit(), Y = 2.45, R = 1.4;
    const S0 = [[-13.5, .06, Y - .3], [-13.2, .45, Y - .28], [-12.3, .95, Y - .15], [-10.9, 1.3, Y - .02], [-9.5, R, Y], [4.6, R, Y], [8, 1.15, Y + .28], [11.5, .62, Y + .8], [13.4, .2, Y + 1.1]];
    body(k, S0, near, 4.6);
    fittings(k, S0, near, [[-12.05, -11.8, -11.45, -11.2, 1.48, .9, 1.52, 1.02], [-11.75, -11.2, -11.15, -10.75, .84, .5, .98, .66]], [[5.1, .75, -.5, .65]]);
    for (const s of [-1, 1]) {
      k.face([[s * 1.42, Y + .2, -8.8], [s * 1.42, Y + .2, 4.8], [s * 1.35, Y + .56, 4.8], [s * 1.35, Y + .56, -8.8]], WHITE, 11, [[0, 0], [13.6, 0], [13.6, 1], [0, 1]]);
      k.name(s, 1.31, Y + .66, -8.6, -2.6, .6, 0xffffff, 7, -.32);
      const w = Y + 1.5;
      wing(k, [0, w, -2.2, 2.7, .5], [s * 5.2, w, -2.2, 2.7, .46], METAL, 0, near); wing(k, [s * 5.2, w, -2.2, 2.7, .46], [s * 13.6, w + .3, -1.5, 1.5, .2], METAL, 0, near);
      const ex = s * 4.1, n = near ? 10 : 6;
      k.turned(ex, w - .35, [[-5.2, .2], [-4.7, .5], [-3.3, .62], [.6, .55], [2.6, .1]], 0xffffff, n, 1);
      k.turned(ex, w - .35, [[-5.75, .02], [-5.2, .22]], DARK, 8);
      // Six still blades: the disc they make when turning is a lantern's work.
      for (let i = 0; i < 6; i++) { const a = i * PI / 3, u = cos(a), v = sin(a); k.face([[ex + u * .2 - v * .12, w - .35 + v * .2 + u * .12, -5.3], [ex + u * .2 + v * .12, w - .35 + v * .2 - u * .12, -5.2], [ex + u * 1.95 + v * .13, w - .35 + v * 1.95 - u * .13, -5.2], [ex + u * 1.95 - v * .13, w - .35 + v * 1.95 + u * .13, -5.3]], DARK) }
      wheel(k, s * 2.05, .9, .45, .28, near); k.bar([s * 2.05, .45, .9], [s * 1.25, Y - .9, .9], .12, METAL, 5, .12, 10);
      wing(k, [0, Y + 6.3, 12.1, 1.9, .3], [s * 3.7, Y + 6.3, 12.7, 1.1, .14], METAL, 0, near)
    }
    k.turned(0, w0(Y), [[-3.4, .1], [-1.8, .6], [.6, .6], [2.4, .1]], WHITE, 8);
    wing(k, [0, Y + .95, 8.3, 4.6, .4], [0, Y + 6.4, 11.9, 2.2, .24], 0xffffff, 1, near, true);
    for (const s of [-1, 1]) k.face([0, 1, 2, 3, 4, 5].map(i => [s * .19, Y + 3.7 + .85 * sin(i * PI / 3), 12 + .85 * cos(i * PI / 3)]), 0xffffff, 2);
    wheel(k, 0, -10.6, .32, .2, near); k.box(0, .3, -10.6, .13, 1, .13, METAL, 10);
    return k
  }
};
const w0 = y => y + 1.35;
const PLANES = { jet: { length: 37.5, span: 34.8, wide: 4, height: 11.6, fin: [11.4, 18], wing: [17.2, 3.8, 5.5], beacon: [5.6, -2] }, prop: { length: 27.2, span: 27.2, wide: 2.8, height: 8.9, fin: [8.9, 12.5], wing: [13.6, 4.2, -1], beacon: [4.6, 0] } };

export { MODELS, PLANES };
