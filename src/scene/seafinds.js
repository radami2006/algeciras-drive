import { PI, cos, hypot, sin } from '../core/network.js';
import { T } from './world.js';

// What lies on the bed: the small shapes that are repeated, and the few big
// ones with a place of their own. All invented; the places are approximate.
let P, C, tone = [1, 1, 1], base = null;
const paint = hex => { tone = [(hex >> 16) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255] };
const tri = (...v) => { for (const q of v) { const w = base ? base(q) : q; P.push(...w); C.push(...tone) } };
const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d) };
const turned = (x, y, z, a, draw) => { const old = base, c = cos(a), s = sin(a); base = q => { const w = [x + q[0] * c - q[2] * s, y + q[1], z + q[0] * s + q[2] * c]; return old ? old(w) : w }; draw(); base = old };
function box(x, y, z, w, h, d) {
  const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  quad(v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1));
  quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)); quad(v(1, 0, 0), v(1, 0, 1), v(1, 1, 1), v(1, 1, 0));
  quad(v(0, 1, 0), v(1, 1, 0), v(1, 1, 1), v(0, 1, 1)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1))
}
// A turned body: profile of [radius, height], round the upright axis.
function lathe(profile, n = 7, bump = 0) {
  const at = (k, i) => { const [r, y] = profile[k], a = i % n * 2 * PI / n, b = 1 + bump * sin(i % n * 5.3 + k * 2.9); return [r * b * cos(a), y, r * b * sin(a)] };
  for (let k = 0; k + 1 < profile.length; k++) for (let i = 0; i < n; i++) quad(at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i))
}
function bar(a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, up = Math.abs(d[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0];
  const u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]], m = hypot(...u), U = u.map(v => v / m * r), V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]].map(v => v / l);
  const c = (o, i) => { const [s, t] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return [0, 1, 2].map(k => o[k] + U[k] * s + V[k] * t) };
  for (let i = 0; i < 4; i++) quad(c(a, i), c(a, i + 1), c(b, i + 1), c(b, i))
}
const amphora = () => { paint(0xb8734a); lathe([[.02, 0], [.1, .12], [.17, .38], [.16, .58], [.06, .72], [.055, .88], [.08, .92]], 7); for (const s of [-1, 1]) bar([s * .06, .86, 0], [s * .17, .66, 0], .018) };
const chest = () => { paint(0x5a3d24); box(0, 0, 0, .8, .4, .5); paint(0x6b4a2c); box(0, .4, .02, .82, .14, .5); paint(0xc9a24a); for (const x of [-.3, .3]) box(x, 0, 0, .07, .56, .53); box(0, .32, .26, .12, .14, .04) };
const tyre = (x, y, z) => turned(x, y, z, 0, () => { paint(0x25292a); lathe([[.2, .02], [.38, .02], [.38, .18], [.2, .18], [.2, .02]], 8) });
const anchor = () => {
  paint(0x6b4632);
  bar([0, .12, -.9], [0, .3, 1], .07); bar([-.65, .34, .8], [.65, .34, .8], .05);
  for (const s of [-1, 1]) { bar([0, .12, -.9], [s * .55, .3, -.62], .07); bar([s * .55, .3, -.62], [s * .75, .5, -.25], .06) }
  for (let i = 0; i < 6; i++) box(.1 * sin(i * 2), .02, 1.15 + i * .24, .12, .09, .2)
};
const PARTS = [
  () => { paint(0x6a675a); lathe([[.3, -.3], [.95, .05], [.8, .55], [.35, .85], [.01, .9]], 7, .16) },
  () => { paint(0x2a1a2c); lathe([[.02, 0], [.09, .05], [.08, .12], [.01, .15]], 6); for (let i = 0; i < 22; i++) { const a = i * 2.4, e = .15 + 1.25 * (i / 22), r = .26, c = [0, .07, 0], t = [r * cos(a) * cos(e), .07 + r * sin(e), r * sin(a) * cos(e)], w = .012; tri([c[0] - w * sin(a), c[1], w * cos(a)], [c[0] + w * sin(a), c[1], -w * cos(a)], t) } },
  () => { paint(0xd2562e); for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5, q = (r, t, y) => [r * cos(a + t), y, r * sin(a + t)]; tri([0, .07, 0], q(.07, -.63, .02), q(.26, 0, .02)); tri([0, .07, 0], q(.26, 0, .02), q(.07, .63, .02)) } },
  anchor,
  () => tyre(0, 0, 0),
  () => { paint(0x8d8c80); box(0, -.2, 0, 1.7, 1.15, 1.2); paint(0x6f7059); box(0, .95, 0, 1.5, .03, 1); paint(0x5b4632); bar([-.25, .9, 0], [-.25, 1.15, 0], .03); bar([.25, .9, 0], [.25, 1.15, 0], .03); bar([-.25, 1.15, 0], [.25, 1.15, 0], .03) },
  () => { paint(0x3d6b5a); const y = (x, z) => .34 * Math.max(0, 1 - hypot(x, z) / 1.5) * (1.2 + sin(x * 5 + z * 3)); const rope = (a, b) => { const l = hypot(b[0] - a[0], b[2] - a[2]), u = (b[2] - a[2]) / l * .016, v = (a[0] - b[0]) / l * .016; quad([a[0] - u, a[1], a[2] - v], [a[0] + u, a[1], a[2] + v], [b[0] + u, b[1], b[2] + v], [b[0] - u, b[1], b[2] - v]) };
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) { const p = (u, v) => { const x = (i + u) * .45, z = (j + v) * .45; return [x, .03 + y(x, z), z] }; rope(p(0, 0), p(1, 0)); rope(p(0, 0), p(0, 1)) } paint(0xd98a2e); for (let k = 0; k < 5; k++) turned(1.2 * cos(k), .1, 1.2 * sin(k), 0, () => lathe([[.01, 0], [.09, .09], [.01, .18]], 4)) },
  () => { paint(0xa8583f); lathe([[.12, .02], [.2, .2], [.17, .38], [.02, .46]], 7); for (let i = 0; i < 8; i++) { const a = i * PI / 4, q = (r, t, y) => [r * cos(a + t), y, r * sin(a + t)]; bar(q(.1, 0, .08), q(.36, .25, .05), .035); bar(q(.36, .25, .05), q(.58, -.05, .03), .022) } },
  amphora, chest,
  () => { paint(0xe0b21a); lathe([[.09, 0], [.1, .05], [.1, .5], [.04, .6], [.03, .68]], 8); paint(0x333a3c); box(0, .66, 0, .14, .05, .05) }
];
const geometry = () => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  return g
};
// All the small shapes in one geometry; each instance shows one of them.
function partsGeometry() {
  P = []; C = [];
  const part = [];
  PARTS.forEach((draw, i) => { draw(); while (part.length < P.length / 3) part.push(i) });
  const g = geometry();
  g.setAttribute('part', new T.Float32BufferAttribute(part, 1));
  return g
}

// ---- the big finds. x across, z along (bow at -z), y up from the bed ----
const HULL = [[-12.5, .1, 3.9], [-11, 1.3, 3.5], [-8, 2.6, 3.1], [-3, 3.2, 2.7], [4, 3.2, 2.6], [9, 2.9, 2.8], [12, 2.4, 3.1]];
const DRAW = {
  // A steel fishing boat, open amidships: in by the hold, out by the torn side.
  trawler() {
    const line = (k, s) => { const [z, w, h] = HULL[k]; return [[s * w * .12, -.6, z + (k ? 0 : 1.8)], [s * w * .75, .3, z + (k ? 0 : 1.1)], [s * w, 1.5, z], [s * w, h, z]] };
    for (const s of [-1, 1]) for (let k = 0; k + 1 < HULL.length; k++) {
      const a = line(k, s), b = line(k + 1, s);
      for (let i = 0; i < 3; i++) {
        if (s === 1 && k === 3 && i > 0) continue;            // the tear
        paint(i === 2 ? 0x2f5a6e : 0x7a4430); quad(a[i], b[i], b[i + 1], a[i + 1])
      }
      paint(0x5d3b2a); bar(a[1], a[3], .06); bar(b[0], b[1], .05)
    }
    paint(0x7a4430); const e = line(6, 1), f = line(6, -1); for (let i = 0; i < 3; i++) quad(e[i], f[i], f[i + 1], e[i + 1]);
    paint(0x6d5b41); quad([-1.3, 3.1, -11], [1.3, 3.1, -11], [3, 2.6, -4], [-3, 2.6, -4]);
    quad([-3, 2.45, 3.4], [3, 2.45, 3.4], [2.3, 2.7, 11.8], [-2.3, 2.7, 11.8]);
    for (const s of [-1, 1]) quad([s * 1.7, 2.5, -4], [s * 3.1, 2.5, -4], [s * 3.1, 2.45, 3.4], [s * 1.7, 2.45, 3.4]);
    // Wheelhouse with empty windows.
    paint(0xb9b39c); for (const s of [-1, 1]) { box(s * 1.6, 2.5, 6.4, .1, 1.1, 3.6); box(s * 1.6, 4.4, 6.4, .1, .4, 3.6); for (const z of [4.65, 6.4, 8.15]) box(s * 1.6, 3.6, z, .12, .8, .2) }
    box(0, 2.5, 4.6, 3.2, 1.1, .1); box(0, 4.8, 6.4, 3.7, .12, 4.2); box(-1.1, 2.5, 8.2, 1, 2.3, .1);
    paint(0x6b4632); bar([0, 4.8, 7.5], [.8, 9.4, 8.2], .09); bar([0, 2.8, -6], [-1.2, 7.8, -6.6], .11); bar([-1.2, 7.6, -6.6], [.7, 9.2, 8.2], .025); bar([0, 3.4, -9], [3.6, .6, -4], .06);
    for (let i = 0; i < 5; i++) box(-1 + i % 3 * .9, -.4, -2 + i * .8, .7, .5, .6);
    turned(4.6, -.1, 9, .7, anchor)
  },
  container() {
    paint(0x9c4a2c); const w = 2.44, h = 2.6, l = 12.2;
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) { const z = -l / 2 + i * l / 24, d = i % 2 ? .07 : 0; quad([s * (w / 2 - d), 0, z], [s * (w / 2 - d), 0, z + l / 24], [s * (w / 2 - d), h, z + l / 24], [s * (w / 2 - d), h, z]) }
    quad([-w / 2, h, -l / 2], [w / 2, h, -l / 2], [w / 2, h, l / 2], [-w / 2, h, l / 2]); quad([-w / 2, 0, -l / 2], [w / 2, 0, -l / 2], [w / 2, 0, l / 2], [-w / 2, 0, l / 2]); quad([-w / 2, 0, -l / 2], [w / 2, 0, -l / 2], [w / 2, h, -l / 2], [-w / 2, h, -l / 2]);
    paint(0x7f3a22); for (const s of [-1, 1]) quad([s * w / 2, 0, l / 2], [s * (w / 2 + .9), 0, l / 2 + .8], [s * (w / 2 + .9), h, l / 2 + .8], [s * w / 2, h, l / 2]);
    // Its load, half in and half out: washing machines and a few tyres.
    for (let i = 0; i < 9; i++) turned(-.7 + i % 3 * .7 + (i > 5 ? sin(i) * 2 : 0), .05 + (i < 3 ? .85 : 0), i < 6 ? 2 + (i % 2) * 2.4 : 7 + i % 3 * 1.5, i > 5 ? i : 0, () => { paint(0xd8dad4); box(0, 0, 0, .62, .84, .6); paint(0x2b3438); box(0, .28, .31, .34, .34, .02) });
    for (let i = 0; i < 4; i++) tyre(2.6 + sin(i * 2) * .8, .02 + (i > 2 ? .2 : 0), 3 + cos(i * 2) * .9)
  },
  // A light aircraft that ran out of runway.
  plane() {
    paint(0xe4e4da); const f = [[-3.2, .25, .5], [-2.4, .5, .6], [-.4, .62, .75], [1.6, .4, .75], [4.2, .13, .9]];
    for (let k = 0; k + 1 < f.length; k++) for (let i = 0; i < 6; i++) { const p = (n, j) => { const [z, r, y] = f[n], a = j * PI / 3; return [r * cos(a), y + r * sin(a), z] }; if (k === 1 && (i === 1)) continue; quad(p(k, i), p(k, i + 1), p(k + 1, i + 1), p(k + 1, i)) }
    paint(0xa8392c); box(-3, 1.35, -.6, 5.4, .1, 1.4); turned(1.6, .9, -.5, .25, () => box(1.4, 0, 0, 3, .1, 1.4)); box(0, .95, 3.9, 2.9, .06, .7); quad([0, .9, 3.3], [0, .9, 4.4], [0, 2.1, 4.5], [0, 2.1, 4]);
    paint(0x33383a); box(0, .45, -3.3, 1.9, .12, .06); bar([-.8, .5, -1], [-1.1, 0, -1], .05); bar([.8, .5, -1], [1, 0, -1], .05)
  },
  // The boat that nobody has lost.
  narco() {
    paint(0x33474f); const f = [[-6, .05, .8], [-5, .7, .75], [-2.5, 1.15, .7], [3, 1.15, .7], [5, .8, .75], [6.2, .1, .9]];
    for (let k = 0; k + 1 < f.length; k++) for (let i = 0; i < 8; i++) { const p = (n, j) => { const [z, r, y] = f[n], a = j * PI / 4; return [r * cos(a), y + r * .75 * sin(a), z] }; if (k === 2 && i === 2) continue; quad(p(k, i), p(k, i + 1), p(k + 1, i + 1), p(k + 1, i)) }
    paint(0x3d555e); box(0, 1.5, 1.4, .9, .55, 1.2); paint(0x11181a); box(0, 1.75, .79, .7, .18, .03); paint(0x222b2e); bar([.3, 1.9, 2], [.3, 3, 2], .04);
    paint(0x8a6d43); for (let i = 0; i < 9; i++) turned(1.9 + sin(i * 2.1) * .9, 0, -1 + i * .42, i, () => box(0, 0, 0, .55, .3, .4))
  },
  // A small car of the sixties, on its wheels in the mud.
  car() {
    paint(0x9fb8a8); box(0, .32, 0, 1.36, .42, 3.2); paint(0x8fa898); for (const s of [-1, 1]) { bar([s * .6, .74, -.7], [s * .5, 1.35, -.25], .04); bar([s * .6, .74, 1.3], [s * .5, 1.35, .7], .04) } box(0, 1.33, .22, 1.12, .06, 1.1);
    paint(0x24292a); for (const s of [-1, 1]) for (const z of [-1, 1.05]) turned(s * .62, .26, z, 0, () => { for (let i = 0; i < 8; i++) { const p = (j, r, x) => [x, r * cos(j * PI / 4), r * sin(j * PI / 4)]; quad(p(i, .27, -.08), p(i + 1, .27, -.08), p(i + 1, .27, .08), p(i, .27, .08)); tri([s * .08, 0, 0], p(i, .27, s * .08), p(i + 1, .27, s * .08)) } });
    paint(0xe9e4c8); for (const s of [-1, 1]) box(s * .48, .5, -1.62, .2, .18, .05)
  },
  // Cargo of a Roman coaster: Getares made and shipped salted fish.
  amphorae() {
    for (let i = 0; i < 34; i++) {
      const r = 3.4 * Math.sqrt((i + .5) / 34), a = i * 2.4, lean = .9 + .6 * sin(i * 7), old = base, c = cos(lean), s = sin(lean), t = i * 1.7;
      base = q => { const y = q[1] * c - q[2] * s, z = q[1] * s + q[2] * c; return [r * cos(a) + q[0] * cos(t) - z * sin(t), y + .1, r * sin(a) * 1.6 + q[0] * sin(t) + z * cos(t)] };
      amphora(); base = old
    }
    paint(0x5b4a34); for (let i = -4; i < 5; i++) bar([-1.8, .02, i * .9], [1.8, .1, i * .9 + .2], .07)
  }
};
function siteGeometry(kind) { P = []; C = []; base = null; DRAW[kind](); return geometry() }
// loot: across, along, height over the bed, shape, euros, words.
const SITES = [
  { kind: 'trawler', x: 426, z: 1840, a: .7, roll: .2, up: .3, loot: [[0, -2.5, .1, 9, 900, 'La caja del patrón'], [.8, 7, 2.7, 8, 180, 'Ánfora que recogió la red'], [5.5, -6, 0, 10, 0, 'Aire de una botella olvidada']] },
  { kind: 'container', x: -262, z: -330, a: 1.3, roll: .06, loot: [[0, -4.6, .1, 9, 450, 'Maleta con billetes mojados'], [3.2, 5, 0, 10, 0, 'Aire de una botella olvidada']] },
  { kind: 'amphorae', x: -112, z: 3560, a: .3, loot: [[1, 0, .3, 8, 350, 'Ánfora de salazón entera'], [-1.6, 3, .2, 8, 260, 'Ánfora de garum']] },
  { kind: 'narco', x: 2900, z: 16398, a: 2.1, roll: .15, loot: [[2, 3.6, .1, 9, 800, 'Un fardo que nadie va a reclamar'], [-3, 0, 0, 10, 0, 'Aire de una botella olvidada']] },
  { kind: 'plane', x: 7545, z: -2415, a: -1.2, pitch: .12, loot: [[0, .3, .5, 9, 400, 'Cartera del piloto']] },
  { kind: 'car', x: -72, z: 1400, a: .5, loot: [[0, .9, .6, 9, 250, 'Guantera con duros de plata']] },
  { kind: 'plane', x: -90, z: -3300, a: 2.4, roll: .3, loot: [[1.4, 1, .2, 9, 300, 'Reloj de bolsillo']] },
  { x: -176, z: 3556, a: 0, loot: [[0, 0, 0, 8, 90, 'Cuello de ánfora']] },
  { x: -200, z: 3700, a: 0, loot: [[0, 0, 0, 9, 120, 'Monedas romanas de Traducta']] },
  { x: -120, z: -3440, a: 0, loot: [[0, 0, 0, 8, 90, 'Botijo sin una grieta']] },
  { x: 2700, z: 16560, a: 0, loot: [[0, 0, 0, 9, 140, 'Cofrecillo de latón']] }
];
export { SITES, partsGeometry, siteGeometry };
