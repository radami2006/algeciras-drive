import { PI, cos, hypot, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { T, scene } from './world.js';
import { foliage } from './vegetation.js';
import { lightMaterial } from './daylight.js';

// Street furniture as instanced models: every kind is built once and drawn in
// one call, wherever it stands. ambient.js decides what goes where.
// Models stand on y = 0, x runs along the street and +z looks at the reader
// (away from the wall behind them).

// ---- model builder ----
// slot: 0 own colour, 1 tinted by the instance, 2 lit after dark.
const shade = new T.Color();
class Model {
  constructor() { this.p = []; this.c = []; this.s = []; this.i = [] }
  quad(a, b, c, d, k, slot = 0, f = 1) {
    const n = this.p.length / 3;
    shade.set(k);
    for (const q of [a, b, c, d]) { this.p.push(...q); this.c.push(shade.r * f, shade.g * f, shade.b * f); this.s.push(slot) }
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
    return this
  }
  // Foot at y, turned by a around its own axis. sides: how many of the four walls.
  box(x, y, z, w, h, d, k, { slot = 0, a = 0, lid = true, under = false } = {}) {
    const c = cos(a), s = sin(a), P = (i, j, t) => [x + i * w / 2 * c - j * d / 2 * s, y + t * h, z + i * w / 2 * s + j * d / 2 * c];
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4]; this.quad(P(...A, 0), P(...B, 0), P(...B, 1), P(...A, 1), k, slot, [.8, .92, 1, .88][i]) }
    if (lid) this.quad(...q.map(v => P(...v, 1)), k, slot, 1.06);
    if (under) this.quad(...q.map(v => P(...v, 0)), k, slot, .6);
    return this
  }
  // Rings [y, radius] around an axis; open at both ends unless the radius is 0.
  lathe(x, z, rows, k, { n = 6, slot = 0, sx = 1, sz = 1 } = {}) {
    for (let r = 1; r < rows.length; r++) for (let i = 0; i < n; i++) {
      const at = ([y, q], j) => [x + q * sx * cos(j * 2 * PI / n), y, z + q * sz * sin(j * 2 * PI / n)];
      const f = .9 + .12 * sin(i * 2 * PI / n + .7);
      if (rows[r][1] < .001) this.tri(at(rows[r - 1], i), at(rows[r - 1], i + 1), at(rows[r], 0), k, slot, f);
      else if (rows[r - 1][1] < .001) this.tri(at(rows[r - 1], 0), at(rows[r], i + 1), at(rows[r], i), k, slot, f);
      else this.quad(at(rows[r - 1], i), at(rows[r - 1], i + 1), at(rows[r], i + 1), at(rows[r], i), k, slot, f)
    }
    return this
  }
  tri(a, b, c, k, slot = 0, f = 1) {
    const n = this.p.length / 3;
    shade.set(k);
    for (const q of [a, b, c]) { this.p.push(...q); this.c.push(shade.r * f, shade.g * f, shade.b * f); this.s.push(slot) }
    this.i.push(n, n + 1, n + 2);
    return this
  }
  // A bar between two points, two crossed strips w wide.
  bar(a, b, w, k, slot = 0) {
    const d = hypot(b[0] - a[0], b[2] - a[2]), u = d > .01 ? (b[2] - a[2]) / d * w / 2 : w / 2, v = d > .01 ? (a[0] - b[0]) / d * w / 2 : 0;
    this.quad([a[0] - u, a[1], a[2] - v], [a[0] + u, a[1], a[2] + v], [b[0] + u, b[1], b[2] + v], [b[0] - u, b[1], b[2] - v], k, slot);
    if (d > .01) this.quad([a[0], a[1] - w / 2, a[2]], [a[0], a[1] + w / 2, a[2]], [b[0], b[1] + w / 2, b[2]], [b[0], b[1] - w / 2, b[2]], k, slot, .9);
    else this.quad([a[0], a[1], a[2] - w / 2], [a[0], a[1], a[2] + w / 2], [b[0], b[1], b[2] + w / 2], [b[0], b[1], b[2] - w / 2], k, slot, .9);
    return this
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('slot', new T.Float32BufferAttribute(this.s, 1));
    g.setIndex(this.i);
    return g
  }
}
const steel = 0x8d9496, iron = 0x23292b, white = 0xf2efe6, wood = 0x8a5f38, dark = 0x2f3436, cream = 0xe9e2cf, tone = 0xffffff;

function chair(m, x, z, a, k, slot) {
  const c = cos(a), s = sin(a), P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
  m.quad(P(-.2, .45, -.2), P(.2, .45, -.2), P(.2, .45, .2), P(-.2, .45, .2), k, slot);
  m.quad(P(-.2, .52, .2), P(.2, .52, .2), P(.2, .84, .25), P(-.2, .84, .25), k, slot, .9);
  for (const u of [-.19, .19]) { m.quad(P(u, 0, -.19), P(u, .45, -.19), P(u, .45, -.15), P(u, 0, -.15), steel); m.quad(P(u, 0, .2), P(u, .84, .25), P(u, .84, .21), P(u, 0, .16), steel, 0, .85) }
}
const MODELS = {
  // Terraces. The seats are at (±.72, 0) and (0, ±.72).
  mesa(m) {
    m.lathe(0, 0, [[0, .22], [.03, .04], [.71, .04], [.72, .36], [.74, .001]], 0xb9bdbb, { n: 7 });
    for (const [x, z, a] of [[-.72, 0, PI / 2], [.72, 0, -PI / 2], [0, .72, 0]]) chair(m, x, z, a, tone, 1)
  },
  sombrilla(m) {
    m.bar([0, 0, 0], [0, 2.45, 0], .05, 0xd9d5c8);
    m.lathe(0, 0, [[1.98, 1.32], [2.12, 1.32], [2.62, .001]], tone, { n: 8, slot: 1 });
    m.lathe(0, 0, [[0, .24], [.1, .22], [.1, .001]], 0x9a9a92)
  },
  barril(m) {
    m.lathe(0, 0, [[0, .24], [.45, .31], [.9, .24], [.9, .36], [.95, .36], [.95, .001]], 0x7d5230, { n: 7 });
    for (const x of [-.75, .75]) { m.lathe(x, 0, [[.68, .17], [.73, .17], [.73, .001]], tone, { n: 6, slot: 1 }); for (const q of [-.13, .13]) m.bar([x + q, 0, q], [x + q * .7, .7, q * .7], .03, iron) }
  },
  picnic(m) {
    m.box(0, .7, 0, 1.6, .06, .7, 0x9a7448, { under: false });
    for (const z of [-.68, .68]) m.box(0, .42, z, 1.6, .05, .26, 0x8f6b42);
    for (const x of [-.55, .55]) { m.bar([x, 0, -.72], [x, .72, .1], .08, 0x7a5a38); m.bar([x, 0, .72], [x, .72, -.1], .08, 0x7a5a38) }
  },
  rattan(m) { // two chairs side by side that look at the street
    m.lathe(0, .1, [[0, .16], [.03, .035], [.7, .035], [.71, .3], [.73, .001]], 0xd9d5c8, { n: 7 });
    for (const x of [-.55, .55]) chair(m, x, -.25, PI, 0xb98d52, 0)
  },
  jardinera(m) { m.box(0, 0, 0, 1.3, .42, .38, tone, { slot: 1 }); for (const x of [-.42, 0, .42]) m.lathe(x, 0, [[.42, .2], [.62, .24], [.86, .001]], 0x4f7b3c, { n: 5 }) },
  maceta(m) {
    m.lathe(0, 0, [[0, .16], [.36, .23], [.36, .001]], 0xb0583a);
    m.lathe(0, 0, [[.34, .1], [.52, .3], [.8, .22], [.98, .001]], 0x4b7f3a, { n: 5 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; m.tri([.27 * cos(a), .62, .27 * sin(a)], [.3 * cos(a + .4), .7, .3 * sin(a + .4)], [.2 * cos(a + .2), .82, .2 * sin(a + .2)], tone, 1) }
  },
  pizarra(m) { for (const s of [-1, 1]) { m.quad([-.3, 0, s * .26], [.3, 0, s * .26], [.3, 1, s * .03], [-.3, 1, s * .03], 0x6b4a2c); m.quad([-.25, .22, s * .235], [.25, .22, s * .235], [.25, .94, s * .07], [-.25, .94, s * .07], 0x22282a) } },
  // Kiosks and stalls
  quiosco(m) {
    m.box(0, 0, 0, 2.5, 1, 1.7, tone, { slot: 1, lid: false }).box(0, 1, -.35, 2.5, 1.2, 1, 0xd9d3c4, { lid: false });
    m.box(0, 1, .1, 2.6, .06, 1.9, 0xc9c2b0);
    for (const x of [-1.2, 1.2]) m.bar([x, 1, .8], [x, 2.3, .8], .07, steel);
    m.box(0, 2.2, 0, 2.8, .14, 2.1, cream, { under: true }).box(0, 2.34, 0, 2.6, .34, 1.8, tone, { slot: 1 });
    m.quad([-1.1, 1.12, .16], [1.1, 1.12, .16], [1.1, 2.1, .16], [-1.1, 2.1, .16], 0x5b4636, 2);
    for (let i = 0; i < 7; i++) m.box(-1.05 + i * .35, 1.06, .62, .28, .05 + .05 * (i % 3), .4, [0xc8453a, 0x2f6d8c, 0xe0b04a, 0xf4f1ea, 0x4f7d62][i % 5])
  },
  puesto(m) {
    m.box(0, 0, 0, 2.4, .82, 1.05, wood);
    for (const x of [-1.15, 1.15]) { m.bar([x, 0, -.62], [x, 2.5, -.62], .06, cream); m.bar([x, 0, .72], [x, 2.1, .72], .06, cream) }
    for (let i = 0; i < 6; i++) { const a = -1.35 + i * .45, k = i % 2; m.quad([a, 2.08, .98], [a + .45, 2.08, .98], [a + .45, 2.55, -.8], [a, 2.55, -.8], k ? white : tone, k ? 0 : 1); m.quad([a, 1.84, .98], [a + .45, 1.84, .98], [a + .45, 2.08, .98], [a, 2.08, .98], k ? white : tone, k ? 0 : 1, .92) }
    for (let i = 0; i < 6; i++) { const x = -.98 + i % 3 * .98, z = i < 3 ? .26 : -.24; m.box(x, .82, z, .84, .13, .44, 0xb48a55); m.lathe(x, z, [[.93, .34], [1.08, .001]], [0xd8542c, 0xe3b233, 0x6f9a3d, 0xb53a34, 0xe58a2e, 0x7d4a7e][i], { n: 5, sz: .55 }) }
  },
  carro(m) { // a handcart with fruit, or with sweets under glass
    m.box(0, .72, 0, 1.6, .16, .85, tone, { slot: 1 });
    m.lathe(-.38, 0, [[.88, .4], [1.1, .001]], 0xe58a2e, { n: 6, sz: .85 }); m.lathe(.36, 0, [[.88, .4], [1.08, .001]], 0xc9b24a, { n: 6, sz: .85 });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const p = q => [.1 + .36 * cos(q * PI / 4), .36 + .36 * sin(q * PI / 4), s * .5]; m.tri([.1, .36, s * .5], p(i), p(i + 1), i % 2 ? 0x4a3526 : 0x7a5a38) }
    for (const z of [-.3, .3]) m.bar([.8, .78, z], [1.45, .92, z], .05, wood);
    m.bar([-.68, 0, .3], [-.68, .72, .3], .05, wood).bar([-.68, 0, -.3], [-.68, .72, -.3], .05, wood);
    m.bar([-.7, .8, 0], [-.7, 2.1, 0], .04, steel); m.lathe(-.1, 0, [[2, .95], [2.4, .001]], tone, { n: 6, slot: 1 })
  },
  cajas(m) { for (const [x, y, z, a, k] of [[0, 0, 0, .1, 0xb48a55], [0, .3, .02, -.08, 0x3f6d8c], [.55, 0, .05, .3, 0xb0503a], [.02, .6, 0, .2, 0xb48a55]]) m.box(x, y, z, .5, .28, .36, k, { a }) },
  // Municipal things
  papelera(m) { m.lathe(0, 0, [[.1, .2], [.8, .24], [.84, .26], [.84, .001]], tone, { n: 7, slot: 1 }); m.lathe(0, 0, [[0, .16], [.1, .16]], dark, { n: 5 }) },
  contenedor(m) {
    m.quad([-.62, .16, .45], [.62, .16, .45], [.68, 1.2, .55], [-.68, 1.2, .55], 0x646c6e).quad([-.62, .16, -.45], [.62, .16, -.45], [.68, 1.2, -.55], [-.68, 1.2, -.55], 0x646c6e, 0, .7);
    for (const s of [-1, 1]) { m.quad([s * .62, .16, -.45], [s * .62, .16, .45], [s * .68, 1.2, .55], [s * .68, 1.2, -.55], 0x5b6365); for (const z of [-.36, .36]) m.box(s * .5, 0, z, .12, .18, .1, 0x1b1d1e) }
    m.quad([-.72, 1.2, .6], [.72, 1.2, .6], [.72, 1.36, .1], [-.72, 1.36, .1], tone, 1).quad([-.72, 1.36, .1], [.72, 1.36, .1], [.72, 1.28, -.6], [-.72, 1.28, -.6], tone, 1, .9);
    m.quad([-.72, 1.1, .6], [.72, 1.1, .6], [.72, 1.2, .6], [-.72, 1.2, .6], tone, 1, .8)
  },
  cubo(m) { m.box(0, .08, 0, .5, .86, .52, tone, { slot: 1, lid: false }).box(0, .94, .02, .56, .09, .6, tone, { slot: 1 }); for (const x of [-.2, .2]) m.box(x, 0, -.24, .07, .18, .16, 0x15171a) },
  banco(m) { for (const x of [-.75, .75]) m.box(x, 0, 0, .07, .43, .44, iron).bar([x, .42, -.2], [x, .86, -.3], .06, iron); for (const z of [-.13, .02, .17]) m.box(0, .43, z, 1.8, .04, .12, tone, { slot: 1 }); for (const y of [.56, .72]) m.box(0, y, -.26 - (y - .56) * .2, 1.8, .11, .04, tone, { slot: 1 }) },
  poyete(m) { m.box(0, 0, 0, 1.9, .42, .48, 0xcfc8ba).box(0, .42, 0, 2, .06, .54, tone, { slot: 1 }) },
  buzon(m) { m.box(0, 0, 0, .3, .5, .26, 0x3a3f42).box(0, .5, 0, .48, .72, .4, 0xe9b81c); m.box(0, 1.22, 0, .52, .08, .44, 0xd9a914); m.quad([-.16, 1, .205], [.16, 1, .205], [.16, 1.06, .205], [-.16, 1.06, .205], 0x23282a).quad([-.17, .66, .205], [.17, .66, .205], [.17, .88, .205], [-.17, .88, .205], 0x24469c) },
  pilarbox(m) { m.lathe(0, 0, [[0, .27], [.22, .27]], 0x16191b, { n: 9 }).lathe(0, 0, [[.22, .24], [1.36, .24], [1.36, .3], [1.46, .3], [1.58, .001]], 0xc01c24, { n: 9 }); m.quad([-.12, 1.2, .245], [.12, 1.2, .245], [.12, 1.25, .245], [-.12, 1.25, .245], 0x14100f).quad([-.08, .92, .245], [.08, .92, .245], [.08, 1.08, .245], [-.08, 1.08, .245], white) },
  cabina(m) {
    m.box(0, 0, 0, .9, .28, .9, 0xb21a22).box(0, 2.08, 0, .94, .22, .94, 0xb21a22).box(0, 2.3, 0, .8, .12, .8, 0xc8202a);
    for (const x of [-.42, .42]) for (const z of [-.42, .42]) m.bar([x, .28, z], [x, 2.08, z], .1, 0xc8202a);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, P = (u, y, o = .41) => [u * cos(a) + o * sin(a), y, o * cos(a) - u * sin(a)]; m.quad(P(-.38, .3), P(.38, .3), P(.38, 2.06), P(-.38, 2.06), 0x7d8f92, 2, .8); m.quad(P(-.03, .3, .43), P(.03, .3, .43), P(.03, 2.06, .43), P(-.03, 2.06, .43), 0xc8202a); for (const y of [.75, 1.2, 1.65]) m.quad(P(-.38, y, .43), P(.38, y, .43), P(.38, y + .04, .43), P(-.38, y + .04, .43), 0xc8202a); m.quad(P(-.36, 2.13, .475), P(.36, 2.13, .475), P(.36, 2.25, .475), P(-.36, 2.25, .475), white, 2) }
  },
  parada(m) { // the shelter opens to +z, towards the kerb
    for (const x of [-1.75, 1.75]) m.bar([x, 0, -.55], [x, 2.35, -.55], .08, dark).bar([x, 0, .45], [x, 2.35, .45], .06, dark);
    m.box(0, 2.32, -.02, 3.9, .11, 1.5, tone, { slot: 1, under: true });
    m.quad([-1.7, .3, -.56], [1.7, .3, -.56], [1.7, 2.1, -.56], [-1.7, 2.1, -.56], 0x8fa9ae, 0, .9);
    m.box(-.3, .42, -.3, 2.3, .06, .34, 0x9a7448); for (const x of [-1.2, .6]) m.bar([x, 0, -.3], [x, .42, -.3], .06, dark);
    m.box(1.73, .35, -.05, .1, 1.7, 1, 0xd8dcd8, { slot: 2 })
  },
  armario(m) { m.box(0, 0, 0, .95, 1.15, .36, tone, { slot: 1 }).box(0, 1.15, 0, 1, .05, .42, 0x9a9d96).quad([-.01, .1, .19], [.01, .1, .19], [.01, 1.1, .19], [-.01, 1.1, .19], 0x4a5052) },
  bolardo(m) { m.lathe(0, 0, [[0, .09], [.72, .075], [.78, .1], [.9, .001]], tone, { n: 6, slot: 1 }) },
  fuente(m) { m.box(0, 0, 0, .42, .95, .42, 0x3f5b50).lathe(0, .3, [[.62, .12], [.7, .22], [.66, .001]], 0x3f5b50, { n: 6 }).box(0, .95, 0, .5, .1, .5, 0x36503f).lathe(0, 0, [[1.05, .2], [1.35, .001]], 0x3f5b50, { n: 4 }) },
  moto(m) {
    for (const z of [-.62, .6]) for (let i = 0; i < 7; i++) { const p = q => [0, .27 + .27 * sin(q * 2 * PI / 7), z + .27 * cos(q * 2 * PI / 7)]; m.tri([0, .27, z], p(i), p(i + 1), i % 2 ? 0x17191b : 0x2a2d30) }
    m.box(0, .3, -.38, .3, .42, .62, tone, { slot: 1 }).box(0, .72, -.35, .28, .1, .72, 0x1d1f21).box(0, .26, .1, .3, .08, .5, 0x3a3e41);
    m.quad([-.2, .3, .36], [.2, .3, .36], [.16, .98, .28], [-.16, .98, .28], tone, 1).quad([-.17, .3, .5], [.17, .3, .5], [.12, .98, .34], [-.12, .98, .34], tone, 1);
    m.bar([-.32, 1, .24], [.32, 1, .24], .05, 0x1d1f21).bar([0, .3, .6], [0, 1, .3], .07, steel); m.quad([-.08, .84, .4], [.08, .84, .4], [.08, .96, .38], [-.08, .96, .38], 0xe9e6d8)
  },
  // Works
  valla(m) { for (const y of [.35, .7, 1.05]) m.bar([-1.1, y, 0], [1.1, y, 0], .05, 0xe0b020); for (const x of [-1.1, -.55, 0, .55, 1.1]) m.quad([x - .02, .1, 0], [x + .02, .1, 0], [x + .02, 1.08, 0], [x - .02, 1.08, 0], 0xe0b020); for (const x of [-.9, .9]) m.box(x, 0, 0, .06, .06, .6, 0x9a8a30); m.quad([-.45, .72, .03], [.45, .72, .03], [.45, 1, .03], [-.45, 1, .03], white).quad([-.45, .72, .035], [0, .72, .035], [.2, 1, .035], [-.25, 1, .035], 0xc8342a) },
  cono(m) { m.box(0, 0, 0, .34, .04, .34, 0x2a2a2a).lathe(0, 0, [[.04, .14], [.3, .09]], 0xe0592a).lathe(0, 0, [[.3, .09], [.42, .07]], white).lathe(0, 0, [[.42, .07], [.66, .02]], 0xe0592a) },
  acopio(m) { m.lathe(-.5, 0, [[0, .85], [.35, .5], [.6, .001]], 0xb59a6d, { n: 7 }).box(.75, 0, .1, .9, .5, .6, 0xb8704c, { a: .2 }).box(.75, .5, .1, .45, .22, .6, 0xc27a55, { a: .2 }); m.lathe(1.5, .1, [[0, .28], [.75, .28], [.75, .001]], 0x2f6d8c, { n: 7 }) },
  andamio(m) { // 2.4 m of scaffold, two decks; people walk underneath
    for (const x of [-1.2, 1.2]) for (const z of [.05, 1.05]) m.bar([x, 0, z], [x, 7, z], .06, steel);
    for (const y of [2.6, 4.7, 6.7]) { m.box(0, y, .55, 2.4, .06, 1, 0xa97b4a, { under: true }); for (const h of [.5, 1]) if (y < 6) m.bar([-1.2, y + h, 1.05], [1.2, y + h, 1.05], .04, 0xd9a13b) }
    m.bar([-1.2, 2.6, 1.05], [1.2, 4.7, 1.05], .04, steel);
    m.quad([-1.2, 2.7, 1.1], [1.2, 2.7, 1.1], [1.2, 7, 1.1], [-1.2, 7, 1.1], 0x4f7d62, 0, .95)
  },
  // Walls, gates and railings that close a street
  tapia(m) { m.box(0, -.8, 0, 1, 2.9, .22, tone, { slot: 1, lid: false }).box(0, 2.1, 0, 1.02, .1, .34, 0xd9cfba, { under: true }).box(0, -.8, .02, 1, 1.12, .24, 0xa39882, { lid: true }) },
  cancela(m) { for (const x of [-.5, .5]) m.box(x, -.5, 0, .05, 2.45, .05, tone, { slot: 1 }); for (const y of [.12, 1.1, 1.85]) m.bar([-.5, y, 0], [.5, y, 0], .05, tone, 1); for (let i = -3; i < 4; i++) m.quad([i * .13 - .012, .12, 0], [i * .13 + .012, .12, 0], [i * .13 + .012, 1.98, 0], [i * .13 - .012, 1.98, 0], tone, 1) },
  machon(m) { m.box(0, -.8, 0, .42, 3.05, .42, tone, { slot: 1 }).box(0, 2.25, 0, .54, .12, .54, 0xd9cfba).lathe(0, 0, [[2.37, .12], [2.5, .16], [2.66, .001]], 0xd9cfba) },
  baranda(m) { for (const x of [-.5, .5]) m.box(x, -.4, 0, .06, 1.45, .06, tone, { slot: 1 }); for (const y of [.15, .55, 1]) m.bar([-.5, y, 0], [.5, y, 0], .055, tone, 1) },
  malla(m) { for (const x of [-.5, .5]) m.bar([x, -.5, 0], [x, 1.95, 0], .06, 0x8f928c); for (let i = -4; i < 4; i++) { const x = i / 8; for (const s of [0, 1]) m.quad([x + s * .125, .05, 0], [x + s * .125 + .01, .05, 0], [x + (1 - s) * .125 + .01, 1.9, 0], [x + (1 - s) * .125, 1.9, 0], 0x9a9d95) } m.bar([-.5, 1.9, 0], [.5, 1.9, 0], .04, 0x8f928c).box(0, -.5, 0, 1, .62, .16, 0xbdb5a4) },
  mirilla(m) { m.lathe(0, 0, [[0, .24], [.08, .2], [.12, .05], [1.12, .05]], 0x3c5560).box(0, 1.12, .05, .34, .24, .42, 0x3c5560).box(0, .02, -.45, .5, .12, .3, 0xb9b3a4); for (const x of [-.09, .09]) m.lathe(x, .28, [[1.15, .06], [1.31, .06], [1.31, .001]], 0x1b2022, { n: 5 }) },
  peldano(m) { m.box(0, -1.2, 0, 2.4, 1.2, .62, 0xcfc6b2) },
  // An outside flight, 4 m long and 1 m high before scaling; it climbs towards +x.
  escalera(m) { for (let i = 0; i < 10; i++) m.box(-1.8 + i * .4, i * .1, 0, .4, .1, 1.1, 0xc9beaa); for (const s of [-1, 1]) m.quad([-2, 0, s * .55], [2, 0, s * .55], [2, 1, s * .55], [-2, 0, s * .55], 0xe4dccb); m.quad([2, 0, -.55], [2, 0, .55], [2, 1, .55], [2, 1, -.55], 0xe4dccb) },
  tumbona(m) { m.box(0, .3, 0, .62, .06, 1, tone, { slot: 1 }).quad([-.31, .34, -.5], [.31, .34, -.5], [.31, 1, -.95], [-.31, 1, -.95], tone, 1); for (const x of [-.27, .27]) m.box(x, 0, 0, .05, .3, 1, wood) },
  antena(m) { m.bar([0, 0, 0], [0, 2.6, 0], .05, steel); for (const y of [2.1, 2.3, 2.5]) m.bar([-.5 + (y - 2) * .5, y, 0], [.5 - (y - 2) * .5, y, 0], .03, steel) },
  // Between and on the walls
  tendedero(m) { // 2.2 m, on two brackets out of the wall
    for (const x of [-1.1, 1.1]) m.quad([x, 0, 0], [x, 0, .8], [x, -.05, .8], [x, -.05, 0], steel);
    for (const z of [.55, .75]) m.quad([-1.1, 0, z], [1.1, 0, z], [1.1, -.015, z], [-1.1, -.015, z], white);
    const cloth = [[-1, .5, .75, 0xf4f1ea], [-.42, .32, .6, 0x5f8fae], [-.02, .34, .85, tone], [.4, .6, .5, 0xe7d3c0]];
    for (const [x, w, h, k] of cloth) m.quad([x, -h, .78], [x + w, -h, .8], [x + w, 0, .75], [x, 0, .75], k, k === tone ? 1 : 0);
    for (const [x, w, h, k] of [[-.85, .3, .7, 0x3f5f7a], [-.2, .5, .55, tone], [.55, .34, .8, 0xb7533c]]) m.quad([x, -h, .56], [x + w, -h, .57], [x + w, 0, .55], [x, 0, .55], k, k === tone ? 1 : 0)
  },
  toldo(m) { // one metre wide, stretched along the shop
    m.quad([-.5, 0, .04], [.5, 0, .04], [.5, -.42, 1.1], [-.5, -.42, 1.1], tone, 1).quad([-.5, -.42, 1.1], [.5, -.42, 1.1], [.5, -.62, 1.1], [-.5, -.62, 1.1], tone, 1, .88);
    for (const x of [-.5, .5]) m.tri([x, 0, .04], [x, -.42, 1.1], [x, -.42, .04], tone, 1, .8)
  },
  // Animals
  gato(m) {
    m.lathe(0, -.03, [[0, .1], [.12, .11], [.24, .06], [.27, .001]], tone, { n: 5, slot: 1, sz: 1.35 }).lathe(0, .06, [[.22, .03], [.27, .065], [.34, .055], [.37, .001]], tone, { n: 5, slot: 1 });
    for (const s of [-1, 1]) m.tri([s * .06, .34, .05], [s * .02, .36, .05], [s * .05, .42, .05], tone, 1, .9).box(s * .045, 0, .1, .035, .17, .035, tone, { slot: 1, lid: false });
    m.quad([.05, .02, -.12], [.09, .02, -.12], [.2, .03, .04], [.17, .03, .06], tone, 1, .85)
  },
  gaviota(m) {
    m.lathe(0, 0, [[.13, .001], [.17, .09], [.24, .08], [.27, .001]], white, { n: 6, sz: 2 }).lathe(0, .13, [[.24, .05], [.33, .05], [.38, .001]], white, { n: 5 });
    m.quad([-.1, .24, .04], [0, .27, .02], [0, .24, -.27], [-.07, .2, -.24], 0x9aa5ac).quad([.1, .24, .04], [0, .27, .02], [0, .24, -.27], [.07, .2, -.24], 0x9aa5ac);
    m.tri([-.02, .34, .17], [.02, .34, .17], [0, .32, .27], 0xe3a02c); for (const s of [-.035, .035]) m.quad([s, 0, 0], [s + .015, 0, 0], [s + .015, .15, 0], [s, .15, 0], 0xe3a02c)
  },
  perro(m) { // trots towards +z
    m.box(0, .28, 0, .2, .22, .52, tone, { slot: 1, under: true }).box(0, .42, .32, .15, .16, .17, tone, { slot: 1, under: true }).box(0, .43, .43, .08, .08, .1, 0x2a2320);
    for (const s of [-1, 1]) { m.tri([s * .07, .57, .3], [s * .03, .57, .3], [s * .07, .66, .29], tone, 1, .8); for (const z of [-.2, .2]) m.box(s * .07, 0, z, .055, .3, .06, tone, { slot: 1, lid: false }) }
    m.bar([0, .47, -.25], [0, .64, -.38], .05, tone, 1); m.box(0, .45, .24, .21, .05, .06, 0xb3362c)
  },
  balon(m) { m.lathe(0, 0, [[0, .001], [.05, .09], [.11, .11], [.17, .09], [.22, .001]], white, { n: 6 }); m.quad([-.05, .07, .105], [.05, .07, .105], [.05, .16, .105], [-.05, .16, .105], 0x1b1d20) },
  nevera(m) { m.box(0, 0, 0, .55, .34, .36, tone, { slot: 1 }).box(0, .34, 0, .57, .07, .38, white).lathe(.55, .05, [[0, .13], [.27, .16]], 0x3f6d8c) }
};

// ---- materials ----
// An instanced copy of the street material: tint and glow by slot.
function instanced(mat, kind, head = '', body = '') {
  lightMaterial(mat, kind);
  const lit = mat.onBeforeCompile, id = mat.customProgramCacheKey;
  mat.customProgramCacheKey = () => id.call(mat) + '-kit';
  mat.onBeforeCompile = function(shader, renderer) {
    lit.call(this, shader, renderer);
    shader.vertexShader = head + shader.vertexShader.replace('vStreetPos=(modelMatrix*vec4(position,1.)).xyz;', 'vStreetPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
    if (body === 'kit') {
      shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
        vColor=color; vLit=slot>1.5?1.:0.;
        #ifdef USE_INSTANCING_COLOR
          if(slot>.5 && slot<1.5) vColor*=instanceColor;
        #endif`);
      shader.fragmentShader = 'varying float vLit;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*vec3(1.,.8,.52)*vLit*lampK*1.5;\n#include <opaque_fragment>')
    } else if (body === 'card') {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv=card.xy+uv*card.zw; vLit=glow;');
      shader.fragmentShader = 'varying float vLit;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        // Shop windows shine after dark: the bright and warm parts of the picture.
        outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.62)*vLit*lampK*1.15;
        #include <opaque_fragment>`)
    }
  };
  return mat
}
const paint = instanced(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), 'objects', 'attribute float slot;varying float vLit;\n', 'kit');

// One instanced batch per model, filled again whenever the player has moved on.
const pools = new Map();
const CAP = { mesa: 90, bolardo: 90, tapia: 130, baranda: 110, malla: 110, toldo: 140, papelera: 60, tendedero: 90, peldano: 160, naranjo: 110, platano: 110 };
function pool(kind) {
  let q = pools.get(kind);
  if (q) return q;
  let g, m;
  const cap = CAP[kind] || 48;
  if (kind === 'naranjo' || kind === 'platano') { g = tree(kind); m = new T.InstancedMesh(g, leaves(), cap) }
  else { const b = new Model(); MODELS[kind](b); m = new T.InstancedMesh(g = b.geometry(), paint, cap) }
  m.setColorAt(0, shade.set(0xffffff));
  m.name = 'kit-' + kind;
  m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(m);
  q = { m, cap: m.instanceMatrix.count, tris: g.index.count / 3 };
  pools.set(kind, q);
  return q
}
const triangles = kind => kind === 'card' ? 2 : pool(kind).tris;

// Small street trees with the leaves of vegetation.js (negative u: cut-out
// leaves in the shadow pass too).
let leafy = null;
function leaves() {
  if (leafy) return leafy;
  leafy = new T.MeshBasicMaterial({ map: foliage.map, side: T.DoubleSide, vertexColors: true, alphaTest: .34, alphaToCoverage: true });
  leafy.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv.x=-vMapUv.x;') };
  return instanced(leafy, 'foliage')
}
function tree(kind) {
  const p = [], uv = [], c = [], ix = [], big = kind === 'platano', H = big ? 3.4 : 1.7;
  const card = (a, b, d, e, id, light) => {
    const n = p.length / 3, u = id % 4, v = Math.floor(id / 4);
    p.push(...a, ...b, ...d, ...e);
    for (const [s, t] of [[0, 1], [1, 1], [1, 0], [0, 0]]) { uv.push(-(u + .007 + .986 * s) / 4, (v + .007 + .986 * t) / 4); const f = light * (t ? .74 : 1.04); c.push(f, f, f) }
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3)
  };
  for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5, b = a + 2 * PI / 5, r = big ? .15 : .09; card([r * cos(a), -.3, r * sin(a)], [r * cos(b), -.3, r * sin(b)], [r * .7 * cos(b), H + .4, r * .7 * sin(b)], [r * .7 * cos(a), H + .4, r * .7 * sin(a)], 5, 1) }
  const n = big ? 7 : 5, R = big ? 1.15 : .5, W = big ? 1.75 : .95;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, q = i ? R : .1, x = q * cos(a), z = q * sin(a), y = H + (i ? .5 : 1.1) * (big ? 1.3 : .8), s = W * (1 + .15 * sin(i * 7.7)), f = i ? .95 + .2 * cos(a - .6) : 1.2;
    for (const [t, k] of [[a + 1.57, 1], [a + .2, .82]]) card([x - cos(t) * s, y - s * .95, z - sin(t) * s], [x + cos(t) * s, y - s * .95, z + sin(t) * s], [x + cos(t) * s - sin(t) * .4 * s, y + s * 1.1, z + sin(t) * s + cos(t) * .4 * s], [x - cos(t) * s - sin(t) * .4 * s, y + s * 1.1, z - sin(t) * s + cos(t) * .4 * s], big ? 1 : 7, f * k)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g
}

// ---- cards: shop fronts, signs, posters and graffiti on one sheet ----
const SHEET = 2048;
const F = 256, FRONTS = 16, SIGN_Y = 512, SIGNS_W = 512, SIGNS_H = 64, POSTER_Y = 1408, TAG_Y = 1600, BADGE_Y = 1856;
// [text, back, ink, font, kind, second line (Arabic in Tangier)]
const NAMES = {
  es: [
    ['BAR EL REMO', '#1f5a68', '#f6efd9', 'Georgia', 'bar'], ['CAFETERÍA MAREA ALTA', '#5b3a24', '#f3dfb4', 'Georgia', 'bar'], ['FREIDURÍA LA BOYA', '#f0e7d2', '#b3362c', 'Verdana', 'bar'], ['BODEGUITA CASILDA', '#6f2430', '#f3dfb4', 'Georgia', 'bar'],
    ['PANADERÍA LA MIGA', '#e9c98a', '#5b3420', 'Georgia', 'pan'], ['FRUTAS EL HUERTO', '#3f7a3f', '#ffffff', 'Verdana', 'fruta'], ['ULTRAMARINOS PILAR', '#f4efe2', '#2f4a6b', 'Georgia', 'fruta'], ['FARMACIA', '#ffffff', '#1f8a4a', 'Verdana', 'farma'],
    ['PELUQUERÍA ONDAS', '#e9b8c4', '#4a2434', 'Verdana', 'moda'], ['MODAS CELINDA', '#2b2f36', '#e8dcc6', 'Georgia', 'moda'], ['FERRETERÍA LA TUERCA', '#d9a12c', '#1f2326', 'Verdana', 'tienda'], ['BAZAR MIL COSAS', '#b3362c', '#ffe9a8', 'Verdana', 'tienda'],
    ['MÓVILES BUENA SEÑAL', '#24469c', '#ffffff', 'Verdana', 'tienda'], ['AUTOESCUELA EMBRAGUE', '#f4f1ea', '#c8342a', 'Verdana', 'oficina'], ['CLÍNICA DENTAL MOLAR', '#dff0ef', '#1f6d78', 'Verdana', 'oficina'], ['INMOBILIARIA UMBRAL', '#2c6470', '#ffffff', 'Verdana', 'oficina'],
    ['PESCADOS LA TRAÍÑA', '#2a6f9c', '#ffffff', 'Verdana', 'fruta'], ['TALLER BIELA Y HNOS.', '#3a3f42', '#f0b92a', 'Verdana', 'taller']],
  gi: [
    ['THE BARBARY LANTERN', '#17382c', '#e8c877', 'Georgia', 'pub'], ['THE IDLE CAPSTAN', '#4a1f24', '#f0dfb8', 'Georgia', 'pub'], ['MACKEREL SKY · FISH & CHIPS', '#1f4a6b', '#ffffff', 'Georgia', 'pub'], ['HALYARD WINES & SPIRITS', '#1d2325', '#d9b45a', 'Georgia', 'shop'],
    ['PARASOL PERFUMES', '#f1e8dc', '#5a2f3f', 'Georgia', 'shop'], ['TIDEWAY JEWELLERS', '#23304a', '#e6d6a8', 'Georgia', 'shop'], ['CORNER NEWSAGENT', '#c8342a', '#ffffff', 'Verdana', 'shop'], ['QUARTERDECK BARBERS', '#f4f1ea', '#1f3a78', 'Georgia', 'shop'], ['STRAIT CAMERAS', '#2b2f36', '#f0c93a', 'Verdana', 'shop'], ['THE COPPER KETTLE TEA ROOM', '#5d7f6b', '#fdf6e4', 'Georgia', 'pub']],
  ma: [
    ['CAFÉ DES VAGUES', '#1f5f6a', '#f7f0dd', 'Georgia', 'cafe', 'مقهى الأمواج'], ['CAFÉ ANNAJAH', '#5b3a24', '#f3dfb4', 'Georgia', 'cafe', 'مقهى النجاح'], ['BOULANGERIE EL BARAKA', '#e9c98a', '#5b3420', 'Georgia', 'pan', 'مخبزة البركة'], ['ALIMENTATION GÉNÉRALE ANNOUR', '#b3362c', '#ffffff', 'Verdana', 'hanout', 'مواد غذائية النور'],
    ['PHARMACIE DU DÉTROIT', '#ffffff', '#1f8a4a', 'Verdana', 'farma', 'صيدلية المضيق'], ['TÉLÉBOUTIQUE ATLAS', '#24469c', '#ffffff', 'Verdana', 'hanout', 'مخدع هاتفي الأطلس'], ['SALON DE COIFFURE YASMINE', '#e9b8c4', '#4a2434', 'Verdana', 'moda', 'صالون حلاقة ياسمين'], ['LAITERIE AL AMAL', '#dff0f5', '#24568c', 'Verdana', 'hanout', 'محلبة الأمل'],
    ['LIBRAIRIE AL MAARIFA', '#f4efe2', '#2f4a6b', 'Georgia', 'tienda', 'مكتبة المعرفة'], ['BOUCHERIE ASSALAM', '#8c2a28', '#ffffff', 'Verdana', 'hanout', 'مجزرة السلام'], ['PRESSING AL ANAKA', '#2c8a8c', '#ffffff', 'Verdana', 'oficina', 'مصبنة الأناقة'], ['QUINCAILLERIE AL FATH', '#d9a12c', '#1f2326', 'Verdana', 'taller', 'عقاقير الفتح']]
};
const signs = Object.entries(NAMES).flatMap(([town, list]) => list.map((n, i) => ({ town, i, text: n[0], back: n[1], ink: n[2], font: n[3], kind: n[4], sub: n[5] })));
// Which windows go with each trade, and which one hangs at night.
const WINDOWS = { bar: [0, 1], pub: [12, 12], cafe: [0, 1], pan: [2], fruta: [3], farma: [4], moda: [5], tienda: [6, 7], oficina: [8], taller: [9], shop: [13], hanout: [3, 14] };
const SHUTTERS = [10, 11], GARAGE = 15;
const unit = v => v / SHEET;
const rect = (x, y, w, h) => [unit(x + 1), unit(y + 1), unit(w - 2), unit(h - 2)];
const CARD = {
  front: i => rect(i % 8 * F, Math.floor(i / 8) * F, F, F),
  sign: i => rect(i % 4 * SIGNS_W, SIGN_Y + Math.floor(i / 4) * SIGNS_H, SIGNS_W, SIGNS_H),
  poster: i => rect(i * 128, POSTER_Y, 128, 192),
  tag: i => rect(i % 8 * 256, TAG_Y + Math.floor(i / 8) * 128, 256, 128),
  badge: i => rect(i * 128, BADGE_Y, 128, 128)
};
const TAGS = 16, POSTERS = { es: [0, 7], gi: [7, 11], ma: [11, 16] }, BADGES = 16;

function sheetCanvas() {
  const unit = lite ? .25 : low ? .5 : 1, canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET * unit;
  const c = canvas.getContext('2d');
  c.scale(unit, unit);
  let s = 977;
  const r = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
  const fill = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
  const fade = (x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); fill(x, y, w, h, g) };
  const text = (t, x, y, w, size, k, font = 'Verdana', weight = 700) => { c.fillStyle = k; c.font = `${weight} ${size}px ${font}, "DejaVu Sans", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y, w) };
  const any = a => a[Math.floor(r() * a.length)];
  const goods = ['#c8453a', '#e0b04a', '#2f6d8c', '#f4f1ea', '#4f7d62', '#d8703a', '#7d4a7e'];
  const slats = (x, y, w, h, a, b) => { fill(x, y, w, h, a); for (let t = y; t < y + h; t += 9) { fill(x, t + 6, w, 3, b); fill(x, t, w, 1, '#ffffff28') } };
  // Every front: render, plinth, an opening with reveal; the interior goes from
  // dark at the ceiling to the lit things on show.
  const room = (x, y, w, h, warm = '#6b4f32') => { fill(x - 5, y - 5, w + 10, h + 5, '#3a332b'); fade(x, y, w, h, '#1a1714', warm); for (let i = 0; i < 4; i++) fill(x + w * (.12 + i * .22), y + 9, w * .12, 4, '#ffe9b8') };
  const shine = (x, y, w, h) => { c.fillStyle = '#cfe4ee1c'; c.beginPath(); c.moveTo(x + w * .1, y + h); c.lineTo(x + w * .45, y); c.lineTo(x + w * .66, y); c.lineTo(x + w * .31, y + h); c.fill() };
  const frame = (x, y, w, h, k, n) => { for (let i = 0; i <= n; i++) fill(x + (w - 6) * i / n, y, 6, h, k); fill(x, y, w, 6, k); fill(x, y + h * .22, w, 4, k) };
  const door = (x, y, w, k, glass = true) => { fill(x, y, w, 256 - y, k); if (glass) { fade(x + 8, y + 10, w - 16, 256 - y - 40, '#26333a', '#7a6242'); shine(x + 8, y + 10, w - 16, 256 - y - 40) } fill(x + w - 12, y + (256 - y) * .52, 4, 26, '#d9c07a') };
  for (let i = 0; i < FRONTS; i++) {
    c.save(); c.translate(i % 8 * F, Math.floor(i / 8) * F); c.beginPath(); c.rect(0, 0, F, F); c.clip();
    const wall = ['#8a5b3a', '#d9cdb8', '#d9b98a', '#cfd6c8', '#e6eeec', '#d8c3c8', '#c9c3b4', '#aeb6b8', '#d3dadb', '#8d8f8a', '#b9b1a2', '#a7a79f', '#1f3a30', '#2a3348', '#d6e0dc', '#d9d0bd'][i];
    fill(0, 0, F, F, wall);
    for (let k = 0; k < 40; k++) fill(r() * F, r() * F, 1 + r() * 30, 1 + r() * 3, r() < .5 ? '#0000000b' : '#ffffff0e');
    fade(0, 214, F, 42, '#2d241a00', '#2d241a60');
    if (i < 2) { // bar: counter, bottles, stools, a door
      room(14, 40, 150, 170, '#a9773f');
      for (let k = 0; k < 15; k++) fill(20 + k * 9.6, 78 + k % 3 * 3, 6, 24, any(['#3f6b3a', '#8c3b2b', '#d9b45a', '#e9e2cf']));
      fill(16, 104, 146, 4, '#6b4a2c'); fill(16, 158, 146, 52, i ? '#7a4a2a' : '#4a5f58'); fill(16, 154, 146, 7, '#d9cbb0');
      for (const x of [40, 84, 128]) { fill(x, 172, 16, 6, '#b3362c'); fill(x + 6, 178, 4, 34, '#24282a') }
      frame(14, 40, 150, 170, i ? '#5b3a24' : '#2b3b38', 2); shine(20, 46, 138, 160); door(182, 36, 58, i ? '#5b3a24' : '#2b3b38')
    } else if (i === 2) { // bakery
      room(12, 40, 160, 160, '#c98a4a');
      for (let y = 0; y < 3; y++) { fill(18, 100 + y * 34, 148, 4, '#7a5a38'); for (let k = 0; k < 9; k++) { c.fillStyle = any(['#c98a3e', '#b5722c', '#dba95a']); c.beginPath(); c.ellipse(27 + k * 16, 94 + y * 34, 8, 6, 0, 0, 7); c.fill() } }
      frame(12, 40, 160, 160, '#6b4426', 1); shine(16, 46, 150, 150); door(188, 36, 56, '#6b4426')
    } else if (i === 3) { // fruit on the pavement
      room(12, 34, 232, 222, '#6f5a38');
      for (let y = 0; y < 3; y++) for (let k = 0; k < 6; k++) { fill(16 + k * 38, 122 + y * 40, 35, 26, '#b48a55'); const g = any(['#d8542c', '#e3b233', '#6f9a3d', '#b53a34', '#e58a2e', '#8a5a8c', '#d8cf8a']); for (let q = 0; q < 9; q++) { c.fillStyle = g; c.beginPath(); c.arc(21 + k * 38 + q % 5 * 6.6, 120 + y * 40 + Math.floor(q / 5) * 6, 5, 0, 7); c.fill() } }
      for (let k = 0; k < 18; k++) fill(18 + k * 12.6, 62, 9, 26, any(goods)); fill(14, 90, 228, 4, '#8a6a44')
    } else if (i === 4) { // chemist
      room(12, 40, 160, 168, '#dfe9e4'); for (let y = 0; y < 4; y++) { fill(18, 82 + y * 32, 148, 3, '#b9c6c2'); for (let k = 0; k < 13; k++) fill(20 + k * 11.3, 62 + y * 32, 8, 19, any(['#ffffff', '#cfe4ee', '#7fc09a', '#f0d6c0'])) }
      frame(12, 40, 160, 168, '#f4f6f4', 2); shine(16, 44, 150, 160); door(186, 36, 58, '#f4f6f4')
    } else if (i === 5) { // clothes
      room(12, 40, 160, 172, '#b09a82'); for (const [x, k] of [[36, '#b3465a'], [84, '#2f5a7a'], [130, '#e0c05a']]) { fill(x + 6, 92, 12, 14, '#e6d6c4'); fill(x, 106, 24, 46, k); fill(x + 3, 152, 18, 42, '#2b2f36') }
      frame(12, 40, 160, 172, '#22262a', 1); shine(16, 44, 150, 164); door(188, 36, 56, '#22262a')
    } else if (i === 6 || i === 7) { // shelves full of things
      room(12, 40, 164, 168, i === 6 ? '#9a8660' : '#7f8f94'); for (let y = 0; y < 5; y++) { fill(16, 86 + y * 28, 156, 3, '#5b5146'); for (let k = 0; k < 12; k++) { const h = 9 + r() * 15; fill(18 + k * 12.8, 86 + y * 28 - h, 10, h, any(goods)) } }
      frame(12, 40, 164, 168, i === 6 ? '#8a8f90' : '#e4e6e2', 2); shine(16, 44, 156, 160); door(190, 36, 54, i === 6 ? '#8a8f90' : '#e4e6e2')
    } else if (i === 8) { // office with blinds and notices
      fade(12, 40, 160, 168, '#33454d', '#8fa3a6'); for (let y = 44; y < 120; y += 7) fill(12, y, 160, 4, '#e6e8e2c0'); for (let k = 0; k < 6; k++) fill(24 + k * 24, 134 + k % 2 * 8, 18, 25, any(['#ffffff', '#f4e6b8', '#dfe9f0']));
      frame(12, 40, 160, 168, '#dfe3e2', 2); door(186, 36, 58, '#dfe3e2')
    } else if (i === 9) { // workshop, open wide
      room(16, 34, 224, 222, '#4a4a48'); fill(30, 150, 84, 62, '#3f6d8c'); fill(44, 130, 54, 24, '#8fa9b4'); fill(36, 208, 20, 20, '#17191b'); fill(90, 208, 20, 20, '#17191b');
      for (let k = 0; k < 8; k++) fill(140 + k * 11, 70 + k % 3 * 4, 5, 24, '#b9bdbb'); fill(136, 104, 98, 5, '#7a5a38'); for (let k = 0; k < 3; k++) { c.strokeStyle = '#1b1d1e'; c.lineWidth = 9; c.beginPath(); c.arc(210, 222 - k * 24, 14, 0, 7); c.stroke() }
    } else if (i === 10 || i === 11) { // rolled down
      fill(10, 34, 236, 222, '#5b554d'); slats(14, 38, 228, 218, i === 10 ? '#a9adaa' : '#7f938c', '#00000038'); fill(110, 236, 36, 7, '#33363a');
      if (i === 11) { c.strokeStyle = '#d8563a'; c.lineWidth = 11; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(40, 190); for (let k = 1; k < 9; k++) c.quadraticCurveTo(40 + k * 20 - 10, 110 + (k % 2) * 96, 40 + k * 20, 150 + (k % 3) * 18); c.stroke(); c.strokeStyle = '#f4e6c0'; c.lineWidth = 3; c.stroke() }
    } else if (i === 12) { // pub: panelled wood and small panes
      for (const x of [10, 134]) { room(x, 52, 78, 110, '#a9773f'); for (let a = 0; a < 5; a++) fill(x + a * 19, 52, 3, 110, '#d9c79a'); for (let a = 0; a < 4; a++) fill(x, 52 + a * 36, 78, 3, '#d9c79a'); fill(x, 176, 78, 60, '#284a3e'); fill(x + 7, 184, 64, 44, '#1a3128') }
      door(94, 44, 36, '#6f2430'); door(218, 44, 34, '#6f2430'); for (const x of [30, 160]) for (let k = 0; k < 6; k++) { c.fillStyle = any(['#c8384a', '#e58aa8', '#4b7f3a']); c.beginPath(); c.arc(x + k * 8, 46 + k % 2 * 7, 7, 0, 7); c.fill() }
    } else if (i === 13) { // duty-free window
      room(12, 46, 104, 156, '#d9c9a0'); room(140, 46, 104, 156, '#d9c9a0'); for (const x of [16, 144]) for (let y = 0; y < 4; y++) { fill(x, 92 + y * 30, 96, 3, '#ffffff90'); for (let k = 0; k < 8; k++) fill(x + 3 + k * 12, 74 + y * 30, 7, 18, any(['#d9a13b', '#f4f1ea', '#7a3f58', '#3f5f7a', '#b98a4a'])) }
      shine(12, 46, 104, 156); shine(140, 46, 104, 156); door(118, 40, 20, '#e6d6a8', false)
    } else if (i === 14) { // hanout: a counter in a hole in the wall
      room(38, 40, 180, 216, '#8a6a3e'); for (let y = 0; y < 5; y++) { fill(42, 78 + y * 24, 172, 3, '#6b4f32'); for (let k = 0; k < 15; k++) fill(44 + k * 11.3, 62 + y * 24, 9, 16, any(goods)) }
      fill(42, 194, 172, 62, '#2f7f86'); fill(38, 188, 180, 8, '#e9e2cf'); for (let k = 0; k < 6; k++) fill(48 + k * 28, 174, 20, 15, any(goods)); fill(4, 60, 28, 40, '#c8342a'); fill(8, 66, 20, 8, '#ffffff')
    } else { // garage door
      fill(12, 26, 232, 230, '#6b6458'); fill(18, 32, 220, 224, '#7a5a3c'); for (let k = 0; k < 11; k++) fill(18 + k * 20, 32, 3, 224, '#4a3422'); fill(126, 32, 5, 224, '#33241a'); fill(18, 70, 220, 7, '#4a3422'); fill(18, 200, 220, 7, '#4a3422'); fill(140, 150, 7, 22, '#d9c07a');
      fill(98, 88, 60, 44, '#f4f1ea'); text('VADO', 128, 101, 52, 15, '#24469c'); text('24 h', 128, 119, 52, 14, '#c8342a')
    }
    c.restore()
  }
  signs.forEach((q, i) => {
    const x = i % 4 * SIGNS_W, y = SIGN_Y + Math.floor(i / 4) * SIGNS_H;
    fill(x, y, SIGNS_W, SIGNS_H, q.back); fade(x, y, SIGNS_W, SIGNS_H, '#ffffff20', '#00000024');
    c.strokeStyle = q.ink; c.globalAlpha = .55; c.lineWidth = 2; c.strokeRect(x + 6, y + 6, SIGNS_W - 12, SIGNS_H - 12); c.globalAlpha = 1;
    if (q.sub) { text(q.sub, x + 392, y + 33, 210, 32, q.ink, 'Tahoma'); text(q.text, x + 146, y + 34, 262, 25, q.ink, q.font) }
    else text(q.text, x + 256, y + 35, 474, 38, q.ink, q.font)
  });
  // Posters: invented concerts, fairs, lost pets and boat trips.
  const POSTER = [['CIRCO', 'MONTELUZ', 'LLANO DEL PUERTO', '#c8342a', '#ffe27a'], ['CONCIERTO', 'LOS PONIENTES', 'SÁBADO 22:00', '#1f2a44', '#f0b0c0'], ['SE BUSCA', 'GATO PIRATA', 'RECOMPENSA', '#f4f1ea', '#22282a'], ['FERIA', 'DEL BARRIO', 'CASETAS Y BAILE', '#2f7a5a', '#ffe9a8'], ['CLASES', 'DE GUITARRA', 'A DOMICILIO', '#e0b04a', '#3a2418'], ['TORNEO', 'FÚTBOL SALA', 'INSCRÍBETE', '#24568c', '#ffffff'], ['VERANO', 'TEATRO', 'EN LA PLAZA', '#7a3f6a', '#f8e4c0'],
    ['JAZZ', 'ON THE ROCK', 'FRIDAY 8 PM', '#23304a', '#f0c93a'], ['REGATTA', 'STRAIT CUP', 'ALL WELCOME', '#1f6d8c', '#ffffff'], ['CAR BOOT', 'SALE', 'SUNDAY 9 AM', '#e9b83a', '#23282a'], ['QUIZ', 'NIGHT', 'EVERY THURSDAY', '#5a2430', '#f4e6c8'],
    ['CONCERT', 'NUIT DU DÉTROIT', 'حفل موسيقي', '#23304a', '#f0c93a'], ['CIRQUE', 'ÉTOILE', 'سيرك النجمة', '#b3362c', '#ffe9a8'], ['TOURNOI', 'DE FOOTBALL', 'دوري كرة القدم', '#2f7a5a', '#ffffff'], ['COURS', 'DE FRANÇAIS', 'دروس الفرنسية', '#f4f1ea', '#24469c'], ['FESTIVAL', 'DU THÉ', 'مهرجان الشاي', '#3f7a5a', '#fdf0c8']];
  POSTER.forEach(([a, b, d, back, ink], i) => {
    const x = i * 128, y = POSTER_Y;
    fill(x, y, 128, 192, '#e9e4d6'); fill(x + 5, y + 5, 118, 182, back);
    c.fillStyle = ink; c.globalAlpha = .28; c.beginPath(); c.arc(x + 64, y + 112, 36, 0, 7); c.fill(); c.globalAlpha = 1;
    for (let k = 0; k < 7; k++) { c.fillStyle = ink; c.globalAlpha = .5; c.beginPath(); c.moveTo(x + 64, y + 112); c.arc(x + 64, y + 112, 34, k * .9, k * .9 + .4); c.fill() } c.globalAlpha = 1;
    text(a, x + 64, y + 30, 108, 25, ink); text(b, x + 64, y + 58, 108, 15, ink); text(d, x + 64, y + 168, 108, 14, ink)
  });
  // Graffiti, on a transparent ground.
  ['LEVANTE', 'KARMA', 'SUR', 'ZOE+DANI', 'MAR', 'RUIDO', 'NIDO', '11207', 'POSO', 'OLA', 'TREN', 'LUNA', 'KIO', 'BRISA', 'ECO', 'SAL'].forEach((w, i) => {
    const x = i % 8 * 256, y = TAG_Y + Math.floor(i / 8) * 128, k = ['#d8563a', '#2f7f9c', '#e0a93a', '#4f8a5a', '#8a4a8c', '#24282a', '#e58aa8', '#f4f1ea'][i * 3 % 8];
    c.save(); c.beginPath(); c.rect(x, y, 256, 128); c.clip(); c.translate(x + 128, y + 66); c.rotate(-.06 + .02 * (i % 5));
    c.font = i % 3 ? '900 68px "Arial Black", Arial, sans-serif' : 'italic 700 62px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (i % 3) { c.lineWidth = 14; c.strokeStyle = '#1b1d20'; c.strokeText(w, 0, 0, 216); c.fillStyle = k; c.fillText(w, 0, 0, 216); c.globalAlpha = .5; c.fillStyle = '#ffffff'; c.fillText(w, -2, -4, 212); c.globalAlpha = .75; c.fillStyle = k; c.fillText(w, 0, 0, 216) }
    else { c.lineWidth = 5; c.strokeStyle = k; c.strokeText(w, 0, 0, 216); c.beginPath(); c.moveTo(-90, 40); c.quadraticCurveTo(0, 26, 96, 44); c.stroke() }
    c.restore()
  });
  // Hanging signs and plates.
  const badge = (i, back, draw) => { const x = i * 128, y = BADGE_Y; c.save(); c.translate(x, y); fill(0, 0, 128, 128, back); draw(); c.restore() };
  badge(0, '#0f2f1f', () => { fill(48, 16, 32, 96, '#39e07a'); fill(16, 48, 96, 32, '#39e07a') });
  badge(1, '#5b3a24', () => { text('CAFÉ', 64, 40, 110, 34, '#f3dfb4', 'Georgia'); text('· bar ·', 64, 84, 110, 28, '#f3dfb4', 'Georgia') });
  badge(2, '#b3362c', () => { text('TAPAS', 64, 46, 112, 32, '#fff3d0'); text('y vinos', 64, 86, 110, 24, '#fff3d0', 'Georgia') });
  badge(3, '#24469c', () => { text('TABACOS', 64, 66, 112, 24, '#f0c93a') });
  badge(4, '#17382c', () => { text('ALES', 64, 42, 112, 36, '#e8c877', 'Georgia'); text('& PIES', 64, 86, 112, 30, '#e8c877', 'Georgia') });
  badge(5, '#1f5f6a', () => { text('CAFÉ', 64, 38, 110, 32, '#f7f0dd', 'Georgia'); text('مقهى', 64, 88, 110, 42, '#f7f0dd', 'Tahoma') });
  badge(6, '#f4f1ea', () => { text('SE VENDE', 64, 36, 116, 23, '#c8342a'); text('solar', 64, 68, 110, 24, '#24282a'); text('Sin intermediarios', 64, 100, 116, 12, '#24282a') });
  badge(7, '#f4f1ea', () => { text('CAMINO', 64, 48, 112, 24, '#24282a'); text('PARTICULAR', 64, 80, 116, 18, '#24282a') });
  badge(8, '#f4f1ea', () => { text('PRIVATE', 64, 48, 112, 25, '#a8202a'); text('ROAD', 64, 82, 112, 28, '#a8202a') });
  badge(9, '#f4f1ea', () => { text('ملك خاص', 64, 42, 116, 32, '#24282a', 'Tahoma'); text('PROPRIÉTÉ PRIVÉE', 64, 88, 116, 13, '#24282a') });
  badge(10, '#2c6470', () => { text('MIRADOR', 64, 64, 116, 24, '#ffffff') });
  badge(11, '#24568c', () => { fill(22, 26, 84, 58, '#ffffff'); fill(30, 34, 68, 24, '#24568c'); fill(32, 84, 14, 12, '#ffffff'); fill(82, 84, 14, 12, '#ffffff'); text('BUS', 64, 110, 110, 20, '#ffffff') });
  badge(12, '#e0b04a', () => { text('OBRAS', 64, 46, 116, 30, '#22282a'); text('disculpen', 64, 86, 116, 20, '#22282a') });
  badge(13, '#e0b04a', () => { text('TRAVAUX', 64, 40, 116, 24, '#22282a'); text('أشغال', 64, 86, 116, 40, '#22282a', 'Tahoma') });
  badge(14, '#e0b04a', () => { text('WORKS', 64, 46, 116, 30, '#22282a'); text('sorry', 64, 86, 116, 20, '#22282a') });
  badge(15, '#7a5a38', () => { text('PAN', 64, 64, 112, 46, '#f3dfb4', 'Georgia') });
  return canvas
}
let cards = null;
const CARDS = 700;
function cardPool() {
  if (cards) return cards;
  const g = new T.BufferGeometry();
  // One metre square, foot at 0, looking at +z.
  g.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3));
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const map = new T.CanvasTexture(sheetCanvas());
  map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = low ? 2 : 4;
  const mat = instanced(new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: .4 }), 'objects', 'attribute vec4 card;attribute float glow;varying float vLit;\n', 'card');
  const m = new T.InstancedMesh(g, mat, CARDS);
  g.setAttribute('card', new T.InstancedBufferAttribute(new Float32Array(CARDS * 4), 4).setUsage(T.DynamicDrawUsage));
  g.setAttribute('glow', new T.InstancedBufferAttribute(new Float32Array(CARDS), 1).setUsage(T.DynamicDrawUsage));
  m.name = 'kit-cards'; m.count = 0; m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.layers.set(2);
  scene.add(m);
  return cards = { m, cap: CARDS, tris: 2 }
}

// Column-major matrix of a thing at (x, y, z) that looks along (nx, nz).
function placed(x, y, z, nx, nz, sx = 1, sy = 1, sz = 1, out = new Float32Array(16)) {
  out[0] = nz * sx; out[1] = 0; out[2] = -nx * sx;
  out[4] = 0; out[5] = sy; out[6] = 0;
  out[8] = nx * sz; out[9] = 0; out[10] = nz * sz;
  out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
  return out
}
const send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true };

export { BADGES, CARD, GARAGE, MODELS, POSTERS, SHUTTERS, TAGS, WINDOWS, cardPool, placed, pool, pools, send, signs, triangles };
