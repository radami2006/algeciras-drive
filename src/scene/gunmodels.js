import * as THREE from 'three';
import { WEAPONS } from '../core/weapons.js';
import { sunUniforms, lightGLSL } from './daylight.js';
import { SHADE } from './people.js';

// Every weapon as a solid model. Metres, muzzle towards -Z, up +Y, and the
// origin in the web of the right hand. The same mesh is seen in the hands of
// the player and of everybody else, in first person, on the shelves of the
// gun shops and, drawn side on, as the picture in the wheel.
const {PI, sin, cos, abs, max, min, hypot} = Math;
const STEEL = 0x34373c, BLACK = 0x1d1f23, DARK = 0x121316, POLY = 0x26282b, WORN = 0x5b6067, BRASS = 0xb98a3c, WOOD = 0x6b3d20, WOOD2 = 0x55301a, OLIVE = 0x4d5738, SAND = 0x8a7a58, RED = 0xa8321c;

class Gun {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = [] }
  vert(a, n, c, g) { this.p.push(...a); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.g.push(g) }
  // A flat polygon, its corners in order seen from outside.
  face(pts, color, gloss = .3) {
    const [a, b, d] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = hypot(...n) || 1, c = new THREE.Color(color); n = n.map(e => e / l);
    for (let i = 1; i < pts.length - 1; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) this.vert(q, n, c, gloss)
  }
  // A side view [[z, y], …] given width w across x, its edges bevelled.
  prof(line, w, color, {b = .004, gloss = .3, x = 0, b2} = {}) {
    let area = 0;
    for (let i = 0; i < line.length; i++) { const [a, q] = line[i], [s, t] = line[(i + 1) % line.length]; area += a * t - s * q }
    const P = area > 0 ? line : [...line].reverse(), n = P.length, h = w / 2, e = min(b, h * .9), deep = b2 ?? e;
    const inner = P.map((p, i) => {
      const a = P[(i + n - 1) % n], c = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1;
      const nu = [-u[1] / lu, u[0] / lu], nv = [-v[1] / lv, v[0] / lv], k = 1 + nu[0] * nv[0] + nu[1] * nv[1], f = e / max(.35, k);
      return [p[0] + (nu[0] + nv[0]) * f, p[1] + (nu[1] + nv[1]) * f]
    });
    const at = (p, X) => [x + X, p[1], p[0]], tris = THREE.ShapeUtils.triangulateShape(inner.map(p => new THREE.Vector2(...p)), []);
    // Seen from +x, z runs to the left: anticlockwise in (z, y) turns clockwise.
    for (const t of tris) { this.face([t[2], t[1], t[0]].map(i => at(inner[i], h)), color, gloss); this.face(t.map(i => at(inner[i], -h)), color, gloss) }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face([at(P[i], h - deep), at(P[j], h - deep), at(P[j], deep - h), at(P[i], deep - h)], color, gloss);
      this.face([at(inner[i], h), at(inner[j], h), at(P[j], h - deep), at(P[i], h - deep)], color, gloss + .15);
      this.face([at(inner[j], -h), at(inner[i], -h), at(P[i], deep - h), at(P[j], deep - h)], color, gloss + .15)
    }
    return this
  }
  box(z, y, l, h, w, color, o) { return this.prof([[z - l / 2, y - h / 2], [z + l / 2, y - h / 2], [z + l / 2, y + h / 2], [z - l / 2, y + h / 2]], w, color, {b: .002, ...o}) }
  // A bent bar of thickness t along a line in the side view.
  bar(line, t, w, color, o) {
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = line[i], [c, d] = line[i + 1], l = hypot(c - a, d - b) || 1, u = (c - a) / l * t / 2, v = (d - b) / l * t / 2;
      this.prof([[a - u + v, b - v - u], [c + u + v, d + v - u], [c + u - v, d + v + u], [a - u - v, b - v + u]], w, color, {b: .001, ...o})
    }
    return this
  }
  // A lathe along `axis`: rows of [position, radius].
  lathe(rows, y, color, {n = 12, x = 0, z = 0, gloss = .45, axis = 'z', cap = color, flat = 1} = {}) {
    const c = new THREE.Color(color), put = (t, r, a) => axis === 'z' ? [x + r * cos(a), y + r * sin(a) * flat, t] : axis === 'y' ? [x + r * cos(a) * flat, t, z - r * sin(a)] : [t, y + r * cos(a), z + r * sin(a)];
    const way = (a, s) => axis === 'z' ? [cos(a), sin(a), s] : axis === 'y' ? [cos(a), s, -sin(a)] : [s, cos(a), sin(a)];
    for (let i = 0; i < rows.length - 1; i++) {
      const [t, r] = rows[i], [T, R] = rows[i + 1], s = (r - R) / ((T - t) || 1e-9), l = 1 / hypot(1, max(-9, min(9, s)));
      for (let k = 0; k < n; k++) {
        const a = k * 2 * PI / n, b = (k + 1) * 2 * PI / n, na = way(a, max(-9, min(9, s))).map(e => e * l), nb = way(b, max(-9, min(9, s))).map(e => e * l);
        const q = [[put(t, r, a), na], [put(t, r, b), nb], [put(T, R, b), nb], [put(T, R, a), na]];
        for (const j of [0, 1, 2, 0, 2, 3]) this.vert(q[j][0], q[j][1], c, gloss)
      }
    }
    for (const [i, s] of [[0, -1], [rows.length - 1, 1]]) if (cap !== null && rows[i][1] > .0005) {
      const k = new THREE.Color(cap), m = way(0, s).map((e, j) => (axis === 'z' ? j === 2 : axis === 'y' ? j === 1 : j === 0) ? s : 0);
      for (let j = 0; j < n; j++) { this.vert(put(rows[i][0], 0, 0), m, k, .2); this.vert(put(rows[i][0], rows[i][1], j * 2 * PI / n), m, k, .2); this.vert(put(rows[i][0], rows[i][1], (j + 1) * 2 * PI / n), m, k, .2) }
    }
    return this
  }
  tube(z, Z, y, r, color, o) { return this.lathe([[z, r], [Z, r]], y, color, o) }
  // The dark bore at the muzzle.
  bore(z, y, r) { return this.tube(z - .0012, z + .002, y, r, DARK, {cap: 0x050506, gloss: 0}) }
  // Small raised or cut lines across a face, for grips and slides.
  ribs(z0, z1, count, y0, y1, w, color, slant = 0, t = .0018) {
    for (let i = 0; i < count; i++) { const z = z0 + (z1 - z0) * (count > 1 ? i / (count - 1) : 0); this.bar([[z, y0], [z + slant, y1]], t, w, color, {gloss: .1, b: .0004}) }
    return this
  }
  guard(z0, z1, y, drop, w, color = STEEL) { const m = (z0 + z1) / 2, r = (z1 - z0) / 2; return this.bar([[z0, y], [z0 + r * .12, y - drop * .72], [m - r * .45, y - drop], [m + r * .45, y - drop], [z1 - r * .12, y - drop * .72], [z1, y]], .0042, w, color) }
  trigger(z, y) { return this.bar([[z, y], [z - .004, y - .012], [z - .001, y - .022]], .004, .007, WORN) }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('gloss', new THREE.Float32BufferAttribute(this.g, 1));
    return g
  }
}

// ---- fittings ----
function silencer(G, z, y, l = .16, r = .017) { G.lathe([[z - l, r * .8], [z - l + .006, r], [z - .012, r], [z, r * .72]], y, BLACK, {n: 14, gloss: .25}); for (const k of [.25, .5, .75]) G.tube(z - l * k - .002, z - l * k + .002, y, r * 1.03, DARK, {n: 14, gloss: .1}); G.bore(z - l, y, r * .4); return z - l }
// A closed optic on a rail: its axis is where the eye goes.
function optic(G, z, y, l = .075, r = .017) {
  G.box(z, y - r - .009, l * .8, .012, .022, BLACK); G.box(z, y - r - .003, l * .5, .008, .014, STEEL);
  G.lathe([[z - l / 2, r], [z - l / 2 + .012, r * 1.05], [z - l / 2 + .02, r * .86], [z + l / 2 - .016, r * .86], [z + l / 2 - .008, r], [z + l / 2, r]], y, BLACK, {n: 16, cap: null, gloss: .35});
  // The far lens is a thin ring of coated glass; the eye sees through it.
  G.lathe([[z + l / 2, r], [z + l / 2, r * .84], [z - l / 2, r * .84], [z - l / 2, r]].reverse(), y, 0x15171a, {n: 16, cap: null, gloss: .5});
  G.lathe([[y + r * .7, .0065], [y + r * 1.45, .0065]], 0, STEEL, {axis: 'y', z, n: 10}); G.lathe([[r * .7, .006], [r * 1.35, .006]], y, STEEL, {axis: 'x', z, n: 10});
  return y
}
function foregrip(G, z, y) { G.prof([[z - .014, y], [z + .014, y], [z + .012, y - .02], [z + .015, y - .075], [z - .015, y - .075], [z - .012, y - .02]], .026, POLY, {b: .006}); G.ribs(z - .009, z + .009, 4, y - .068, y - .028, .0268, DARK) }

// ---- the weapons: each returns where the muzzle, the sights, the port and
// the left hand are ----
const BUILD = {
  pistol(G, m) {
    // Slide with bevelled top, serrations front and back, and its port.
    G.prof([[.036, .040], [.036, .062], [.029, .070], [-.150, .070], [-.160, .062], [-.160, .040]], .027, STEEL, {b: .005, gloss: .5});
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) G.bar([[.030 - i * .006, .044], [.028 - i * .006, .063]], .0022, .001, DARK, {x: s * .0135, gloss: .05, b: .0002}); for (let i = 0; i < 4; i++) G.bar([[-.128 - i * .006, .044], [-.130 - i * .006, .063]], .0022, .001, DARK, {x: s * .0135, gloss: .05, b: .0002}) }
    G.box(-.048, .063, .046, .013, .011, WORN, {x: .0092, gloss: .8}); G.box(-.074, .060, .008, .006, .002, STEEL, {x: .0138});
    G.tube(-.1645, -.150, .055, .0085, WORN, {gloss: .7}); G.bore(-.1645, .055, .0055);
    // Frame, light rail, slide stop and take-down lever.
    G.prof([[.032, .040], [.040, .034], [.034, .022], [-.030, .016], [-.082, .016], [-.090, .022], [-.146, .022], [-.146, .040]], .025, POLY, {b: .003, gloss: .2});
    G.ribs(-.134, -.100, 4, .021, .0245, .0262, DARK, 0, .0032); G.box(-.012, .034, .034, .005, .0285, WORN); G.box(-.070, .032, .010, .007, .0285, WORN); G.box(.020, .036, .008, .006, .031, WORN);
    G.guard(-.082, -.026, .018, .040, .011, POLY); G.trigger(-.046, .018);
    // Grip: swept, with a beavertail, finger grooves and a stippled panel.
    G.prof([[.046, .030], [.030, .022], [.033, .004], [.045, -.030], [.056, -.072], [.052, -.082], [.004, -.082], [-.003, -.068], [-.002, -.052], [-.010, -.044], [-.010, -.026], [-.018, -.018], [-.026, .018]], .030, POLY, {b: .007, gloss: .15});
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) G.bar([[-.004 + i * .0062, .000 - i * .001], [.012 + i * .0056, -.062]], .0017, .0009, DARK, {x: s * .0151, gloss: 0, b: .0002});
    G.box(.029, m & 2 ? -.100 : -.087, .050, m & 2 ? .036 : .010, .028, m & 2 ? STEEL : BLACK);
    for (const s of [-1, 1]) G.box(.028, .0745, .007, .009, .0065, DARK, {x: s * .0072}); G.box(-.147, .074, .006, .008, .0045, 0xd9d4c4); G.bar([[.036, .058], [.044, .066]], .006, .007, WORN);
    let muzzle = -.166, sight = .0775; if (m & 1) muzzle = silencer(G, -.160, .055, .135, .0155); if (m & 8) { sight = optic(G, -.015, .101, .05, .0145) }
    return {muzzle, y: .055, sight, port: [.016, .066, -.048], left: [-.012, -.026, .008], mag: [.03, -.09]}
  },
  smg(G, m) {
    // Squared receiver with rail, cocking handle and a perforated shroud.
    G.prof([[.120, .030], [.120, .076], [.112, .084], [-.170, .084], [-.176, .078], [-.176, .030], [-.030, .026]], .040, BLACK, {b: .006, gloss: .32});
    G.box(-.030, .0875, .270, .006, .020, DARK); for (let i = 0; i < 17; i++) G.box(.094 - i * .0152, .0925, .0075, .006, .021, STEEL);
    G.box(-.030, .066, .062, .020, .006, WORN, {x: .0185, gloss: .7}); G.box(.040, .070, .05, .005, .042, STEEL); G.lathe([[.018, .0045], [.040, .006]], .070, STEEL, {axis: 'x', z: -.112, n: 8});
    G.lathe([[-.300, .017], [-.296, .019], [-.180, .019], [-.176, .021]], .056, STEEL, {n: 12}); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { G.lathe([[s * .0165, .0058], [s * .0196, .0058]].sort((a, b) => a[0] - b[0]), .056, DARK, {axis: 'x', z: -.206 - i * .024, n: 8, gloss: 0, cap: 0x08090a}) }
    G.tube(-.326, -.296, .056, .0098, STEEL, {gloss: .6}); G.bore(-.326, .056, .0055);
    // Magazine well, straight magazine with its seams, and the front hand.
    G.prof([[-.078, .030], [-.082, -.012], [-.132, -.012], [-.136, .030]], .036, BLACK, {b: .004}); const l = m & 2 ? .235 : .165;
    G.prof([[-.084, -.004], [-.080, -.004 - l], [-.120, -.010 - l], [-.128, -.004]], .025, STEEL, {b: .004, gloss: .45}); G.ribs(-.112, -.096, 3, -.02 - l * .8, -.03, .0256, DARK); G.prof([[-.077, -.002 - l], [-.077, -.012 - l], [-.123, -.018 - l], [-.123, -.008 - l]], .029, BLACK);
    G.guard(-.076, -.022, .028, .042, .012, BLACK); G.trigger(-.044, .028);
    G.prof([[.030, .030], [.028, .012], [.046, -.072], [.040, -.080], [.004, -.080], [-.002, -.070], [-.006, -.040], [-.022, .028]], .032, POLY, {b: .008, gloss: .12}); for (let i = 0; i < 6; i++) G.bar([[.002 + i * .001, -.012 - i * .010], [.034 + i * .002, -.008 - i * .010]], .002, .0328, DARK, {gloss: 0, b: .0004});
    // Side-folding stock, opened out.
    G.box(.128, .056, .018, .046, .034, STEEL); G.bar([[.132, .072], [.300, .066]], .010, .010, STEEL); G.bar([[.132, .042], [.230, .034], [.300, -.030]], .010, .010, STEEL); G.prof([[.296, .076], [.312, .078], [.318, -.040], [.302, -.044]], .034, POLY, {b: .005});
    G.box(-.150, .104, .012, .024, .004, STEEL); for (const s of [-1, 1]) G.box(-.150, .106, .014, .028, .003, BLACK, {x: s * .010});
    let muzzle = -.327, sight = .112; if (m & 1) muzzle = silencer(G, -.318, .056, .175, .019); if (m & 4) foregrip(G, -.158, .030);
    if (m & 8) sight = optic(G, -.020, .1235, .07, .018); else { G.box(.080, .1015, .014, .012, .022, BLACK); for (const s of [-1, 1]) G.box(.080, .110, .012, .012, .005, BLACK, {x: s * .0085}) }
    return {muzzle, y: .056, sight, port: [.022, .066, -.030], left: m & 4 ? [-.004, -.012, -.158] : [-.006, .020, -.165], mag: [-.105, -.1]}
  },
  shotgun(G) {
    // Receiver, twin tubes, ventilated rib and heat-worn barrel.
    G.prof([[.080, .024], [.096, .044], [.088, .072], [.066, .082], [-.150, .082], [-.158, .076], [-.158, .024], [-.040, .018]], .038, STEEL, {b: .007, gloss: .5});
    G.box(-.052, .058, .070, .024, .004, WORN, {x: .0185, gloss: .85}); G.box(-.045, .0205, .075, .006, .020, DARK); G.box(.030, .036, .012, .008, .040, WORN);
    G.tube(-.640, -.150, .066, .0118, STEEL, {gloss: .6, n: 14}); G.bore(-.640, .066, .0088); G.box(-.395, .0815, .480, .004, .008, STEEL); for (let i = 0; i < 12; i++) G.box(-.180 - i * .038, .0785, .008, .004, .006, STEEL); G.lathe([[.0835, .003], [.0885, .0035], [.0905, .0015]], 0, BRASS, {axis: 'y', z: -.628, n: 8});
    G.lathe([[-.585, .0095], [-.578, .0135], [-.150, .0135]], .037, STEEL, {gloss: .5, n: 14}); G.box(-.560, .050, .016, .050, .018, BLACK);
    // Ribbed walnut fore-end.
    G.prof([[-.250, .014], [-.242, .024], [-.242, .050], [-.250, .058], [-.408, .058], [-.418, .050], [-.418, .022], [-.408, .014]], .046, WOOD, {b: .012, gloss: .28}); for (let i = 0; i < 11; i++) G.box(-.268 - i * .0125, .036, .0035, .040, .0475, WOOD2, {b: .008});
    G.guard(-.074, -.016, .020, .040, .012); G.trigger(-.042, .020);
    // Stock with a semi-pistol grip, rubber pad and a sleeve of shells.
    G.prof([[.090, .070], [.066, .030], [.010, .020], [-.012, .016], [-.004, -.018], [.020, -.052], [.048, -.058], [.070, -.032], [.120, -.022], [.340, -.082], [.352, .040], [.150, .060]], .040, WOOD, {b: .013, gloss: .3});
    G.prof([[.338, -.084], [.360, -.088], [.372, .040], [.350, .042]], .041, 0x2a1a14, {b: .006, gloss: .05}); for (let i = 0; i < 5; i++) G.bar([[.006 + i * .006, -.006 - i * .003], [.030 + i * .006, -.044]], .0018, .0412, WOOD2, {b: .0004});
    G.prof([[.160, .062], [.270, .052], [.262, -.066], [.166, -.038]], .043, BLACK, {b: .010, gloss: .08}); for (let i = 0; i < 5; i++) { G.lathe([[-.045 - i * .0012, .0095], [.020 - i * .0024, .0095]], 0, RED, {axis: 'y', z: .178 + i * .0195, x: .024, n: 9, gloss: .35}); G.lathe([[-.057 - i * .0012, .0104], [-.045 - i * .0012, .0104]], 0, BRASS, {axis: 'y', z: .178 + i * .0195, x: .024, n: 9, gloss: .9}) }
    return {muzzle: -.642, y: .066, sight: .0925, port: [.022, .058, -.052], left: [0, .012, -.330], mag: [-.05, .02], pump: true}
  },
  rifle(G, m) {
    // Stamped receiver with its ribbed cover, wooden furniture and gas tube.
    G.prof([[.096, .020], [.100, .048], [-.176, .048], [-.182, .022], [-.030, .012], [.060, .012]], .036, STEEL, {b: .004, gloss: .4}); G.prof([[.098, .046], [.096, .064], [.082, .076], [-.136, .076], [-.146, .066], [-.146, .046]], .034, BLACK, {b: .009, gloss: .5}); for (let i = 0; i < 6; i++) G.box(.062 - i * .030, .0725, .006, .010, .0352, STEEL, {b: .006});
    G.box(-.072, .056, .066, .015, .003, WORN, {x: .0165, gloss: .85}); G.lathe([[.014, .0045], [.046, .0055]], .056, STEEL, {axis: 'x', z: -.098, n: 8}); G.bar([[.030, .036], [-.060, .026]], .007, .040, STEEL, {gloss: .5}); for (const z of [-.150, -.02, .075]) G.lathe([[-.019, .003], [.019, .003]], .032, WORN, {axis: 'x', z, n: 7});
    G.prof([[-.176, .046], [-.176, .066], [-.184, .074], [-.216, .072], [-.216, .046]], .032, STEEL, {b: .005}); G.box(-.205, .080, .032, .010, .018, STEEL);
    // Handguards: lower with palm swells, upper over the gas tube.
    G.prof([[-.196, .018], [-.196, .050], [-.336, .050], [-.340, .022], [-.300, .010], [-.236, .008]], .044, WOOD, {b: .012, gloss: .35}); G.prof([[-.216, .054], [-.216, .072], [-.226, .078], [-.324, .078], [-.332, .072], [-.332, .054]], .032, WOOD, {b: .010, gloss: .35}); for (const s of [-1, 1]) for (const z of [-.245, -.285]) G.box(z, .064, .024, .006, .002, DARK, {x: s * .0158});
    G.tube(-.420, -.330, .068, .0085, STEEL); G.tube(-.560, -.176, .044, .0085, STEEL, {gloss: .6}); G.prof([[-.400, .034], [-.400, .060], [-.408, .076], [-.424, .074], [-.426, .034]], .020, STEEL); G.tube(-.540, -.340, .026, .0028, WORN, {n: 6});
    // Front sight tower and slanted brake.
    G.prof([[-.500, .034], [-.500, .054], [-.508, .088], [-.522, .088], [-.530, .054], [-.530, .034]], .020, STEEL, {b: .003}); G.bar([[-.503, .100], [-.505, .110]], .003, .003, WORN); for (const s of [-1, 1]) G.bar([[-.508, .086], [-.505, .112]], .010, .003, STEEL, {x: s * .009}); G.bar([[-.515, .086], [-.515, .1035]], .0035, .003, WORN);
    G.prof([[-.555, .032], [-.555, .056], [-.594, .056], [-.602, .046], [-.590, .032]], .024, STEEL, {b: .006, gloss: .55}); G.bore(-.5975, .044, .006);
    // Curved magazine: a fan of ribbed segments.
    const arc = m & 2 ? 9 : 6, pts = []; for (let i = 0; i <= arc; i++) { const a = i * .115; pts.push([-.116 - .30 * (1 - cos(a)) - .012 * i / 6, .014 - .30 * sin(a), a]) }
    for (let i = 0; i < arc; i++) { const [z, y, a] = pts[i], [Z, Y, A] = pts[i + 1], w = .031; G.prof([[z + w * cos(a), y - w * sin(a) * .4], [Z + w * cos(A), Y - w * sin(A) * .4 - .001], [Z - w * cos(A), Y + w * sin(A) - .001], [z - w * cos(a), y + w * sin(a)]], .026, i % 2 ? 0x2b2d31 : STEEL, {b: .003, gloss: .45}) }
    { const [z, y, a] = pts[arc], w = .034; G.prof([[z + w * cos(a), y - w * sin(a) * .4], [z + w * cos(a) - .006, y - w * sin(a) * .4 - .01], [z - w * cos(a) - .006, y + w * sin(a) - .01], [z - w * cos(a), y + w * sin(a)]], .029, BLACK) } G.bar([[-.074, .014], [-.070, -.014]], .006, .010, WORN);
    G.guard(-.070, -.016, .014, .036, .012); G.trigger(-.040, .014);
    G.prof([[.026, .014], [.030, -.010], [.052, -.078], [.046, -.086], [.012, -.084], [.004, -.070], [-.004, -.030], [-.018, .013]], .031, WOOD, {b: .009, gloss: .3}); for (let i = 0; i < 6; i++) G.bar([[.004 + i * .0055, -.018], [.018 + i * .0055, -.070]], .0016, .0318, WOOD2, {b: .0004});
    G.prof([[.096, .056], [.096, .014], [.150, .004], [.334, -.072], [.342, .024], [.150, .050]], .036, WOOD, {b: .012, gloss: .32}); G.prof([[.332, -.074], [.344, -.076], [.352, .024], [.340, .027]], .037, WORN, {b: .003, gloss: .6}); G.lathe([[-.02, .006], [.02, .006]], -.008, STEEL, {axis: 'x', z: .27, n: 8});
    let muzzle = -.600, sight = .1035; if (m & 1) muzzle = silencer(G, -.575, .044, .19, .020); if (m & 4) foregrip(G, -.285, .012);
    if (m & 8) { G.box(-.010, .0835, .11, .010, .020, BLACK); sight = optic(G, -.010, .1175, .085, .019) } else { G.bar([[-.200, .086], [-.156, .092]], .006, .014, BLACK); for (const s of [-1, 1]) G.box(-.158, .0985, .006, .008, .005, BLACK, {x: s * .0045}) }
    return {muzzle, y: .044, sight, port: [.02, .058, -.072], left: m & 4 ? [-.003, -.028, -.285] : [-.004, .006, -.265], mag: [-.12, -.12]}
  },
  sniper(G, m) {
    // Aluminium chassis in sand, fluted barrel and a cheek rest.
    G.prof([[.100, .010], [.108, .046], [-.190, .046], [-.360, .040], [-.372, .032], [-.360, .012], [-.190, .008], [-.040, .010]], .044, SAND, {b: .009, gloss: .2}); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) G.box(-.220 - i * .028, .026, .017, .009, .002, DARK, {x: s * .0215});
    G.lathe([[-.150, .0165], [.090, .0165], [.098, .013]], .058, STEEL, {n: 14, gloss: .55}); G.box(-.030, .066, .075, .014, .010, WORN, {x: .0125, gloss: .85}); G.lathe([[.098, .013], [.128, .0145], [.134, .011]], .058, BLACK, {n: 12});
    G.lathe([[.012, .005], [.048, .005]], .050, WORN, {axis: 'x', z: .066, n: 8, gloss: .8}); G.lathe([[.046, .006], [.052, .011], [.066, .011], [.071, .006]], .046, BLACK, {axis: 'x', z: .066, n: 10});
    G.lathe([[-.820, .0098], [-.400, .0115], [-.180, .0165], [-.150, .0175]], .058, STEEL, {n: 14, gloss: .5}); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; G.box(-.560, .058 + .0098 * sin(a), .30, .003, .003, DARK, {x: .0098 * cos(a), gloss: .1, b: .0005}) }
    G.lathe([[-.880, .015], [-.874, .0172], [-.826, .0172], [-.820, .013]], .058, BLACK, {n: 12}); for (let i = 0; i < 3; i++) G.box(-.838 - i * .013, .058, .005, .014, .0352, 0x070708, {gloss: 0}); G.bore(-.880, .058, .006);
    // Stock: skeleton with an adjustable comb and a thick butt pad.
    G.prof([[.100, .046], [.104, .012], [.150, .006], [.330, -.060], [.366, -.066], [.372, .036], [.330, .040]], .036, SAND, {b: .010, gloss: .2}); G.prof([[.180, .006], [.310, -.036], [.314, .012], [.190, .024]], .0375, DARK, {b: .004, gloss: 0}); G.prof([[.150, .046], [.158, .066], [.290, .066], [.300, .044]], .034, BLACK, {b: .010, gloss: .15}); for (const z of [.18, .27]) G.lathe([[.034, .005], [.050, .005]], 0, WORN, {axis: 'y', z, n: 8}); G.prof([[.364, -.070], [.388, -.074], [.396, .040], [.370, .042]], .038, 0x17181a, {b: .008, gloss: .05});
    G.guard(-.074, -.018, .012, .036, .012, BLACK); G.trigger(-.042, .012); G.prof([[.030, .012], [.032, -.008], [.050, -.078], [.044, -.086], [.008, -.084], [.002, -.070], [-.006, -.030], [-.020, .012]], .033, BLACK, {b: .010, gloss: .12}); G.ribs(.008, .034, 5, -.070, -.020, .0338, DARK, -.010);
    const l = m & 2 ? .100 : .062; G.prof([[-.078, .012], [-.076, -l], [-.140, -l - .006], [-.142, .012]], .026, STEEL, {b: .004}); G.ribs(-.128, -.092, 3, -l + .008, -.004, .0266, DARK);
    // Scope: bell, turrets and coated glass, on two rings.
    const y = .112; G.lathe([[-.205, .024], [-.196, .0265], [-.150, .0265], [-.120, .0155], [.050, .0155], [.072, .0205], [.118, .0215], [.124, .019]], y, BLACK, {n: 18, gloss: .4, cap: 0x2a3f58}); G.lathe([[y + .012, .010], [y + .032, .0105], [y + .034, .008]], 0, STEEL, {axis: 'y', z: -.030, n: 12}); G.lathe([[.012, .010], [.031, .0105], [.033, .008]], y, STEEL, {axis: 'x', z: -.030, n: 12}); for (const z of [-.085, .030]) { G.tube(z - .009, z + .009, y, .0185, STEEL, {n: 14}); G.box(z, .087, .020, .026, .020, STEEL) } G.box(-.028, .0745, .17, .006, .022, BLACK);
    // Bipod, folded forward under the fore-end.
    G.box(-.335, .006, .030, .014, .034, BLACK); for (const s of [-1, 1]) { G.tube(-.520, -.330, .006, .0062, STEEL, {x: s * .016, n: 8}); G.tube(-.540, -.518, .006, .0085, BLACK, {x: s * .016, n: 8}) }
    let muzzle = -.882; if (m & 1) muzzle = silencer(G, -.822, .058, .22, .022);
    return {muzzle, y: .058, sight: y, port: [.02, .066, -.030], left: [-.004, .004, -.270], mag: [-.11, -.06], bolt: true}
  },
  rpg(G) {
    const y = .060; G.lathe([[-.440, .0215], [-.432, .024], [-.090, .024], [-.086, .0265], [.330, .0265], [.350, .024], [.430, .024], [.520, .047], [.540, .049]], y, OLIVE, {n: 16, gloss: .22, cap: 0x0b0c0b});
    G.lathe([[-.070, .031], [-.060, .0335], [.200, .0335], [.210, .031]], y, WOOD, {n: 16, gloss: .3}); for (const z of [-.02, .06, .14]) G.tube(z - .003, z + .003, y, .0345, WOOD2, {n: 16}); for (const z of [-.095, .235, .335, .425]) G.tube(z - .006, z + .006, y, .029, STEEL, {n: 16});
    G.prof([[.030, .034], [.030, .010], [.048, -.066], [.042, -.074], [.008, -.072], [-.004, -.020], [-.022, .034]], .030, WOOD, {b: .009}); G.guard(-.076, -.022, .034, .036, .012); G.trigger(-.046, .034); G.box(-.046, .032, .11, .014, .026, STEEL); G.prof([[-.120, .034], [-.150, .034], [-.156, -.050], [-.128, -.052]], .028, WOOD, {b: .009});
    // Optical sight on the left, iron leaf in front.
    G.box(-.052, .098, .030, .022, .020, STEEL, {x: -.030}); G.prof([[-.010, .104], [-.012, .150], [-.080, .150], [-.092, .134], [-.092, .104]], .030, BLACK, {b: .005, x: -.040}); G.lathe([[-.010, .012], [.020, .014], [.030, .012]], .128, BLACK, {x: -.040, n: 12, cap: 0x2a3f58}); G.bar([[-.300, .080], [-.300, .122]], .004, .016, STEEL);
    // The rocket: ogive, ring, cone and booster.
    G.lathe([[-.900, .003], [-.888, .010], [-.862, .013], [-.850, .020], [-.760, .042], [-.735, .0445], [-.700, .0435], [-.610, .024], [-.560, .0205], [-.440, .0205]], y, 0x59613c, {n: 18, gloss: .28}); G.tube(-.742, -.730, y, .0455, BRASS, {n: 18, gloss: .8}); G.lathe([[-.904, .002], [-.890, .0105], [-.864, .0135]], y, WORN, {n: 12, gloss: .8}); G.tube(-.590, -.580, y, .0225, 0xc8b04a, {n: 14});
    return {muzzle: -.90, y, sight: .128, port: null, left: [0, -.010, -.138], mag: [-.6, .06]}
  },
  grenade(G) {
    G.lathe([[-.062, .010], [-.054, .024], [-.034, .032], [-.010, .0325], [.010, .026], [.018, .015]], 0, OLIVE, {axis: 'y', n: 14, z: 0, gloss: .22}); for (const y of [-.044, -.026, -.008]) G.lathe([[y - .0015, .0325], [y + .0015, .0325]], 0, 0x343c26, {axis: 'y', n: 14, gloss: .05}); for (let i = 0; i < 7; i++) { const a = i * 2 * PI / 7; G.box(.0318 * cos(a), -.024, .003, .040, .003, 0x343c26, {x: .0318 * sin(a), gloss: .05, b: .0005}) }
    G.lathe([[.016, .012], [.022, .0135], [.036, .0125], [.040, .008]], 0, WORN, {axis: 'y', n: 12, gloss: .7}); G.bar([[-.004, .041], [.018, .042], [.034, .020], [.038, -.030]], .003, .012, WORN, {gloss: .8}); const R = .012; for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = a + PI / 5; G.bar([[-.026 + R * cos(a), .030 + R * sin(a)], [-.026 + R * cos(b), .030 + R * sin(b)]], .0022, .0022, WORN, {x: -.004, gloss: .8}) } G.tube(-.020, .016, .030, .0014, WORN, {n: 6}); G.lathe([[-.036, .0331], [-.031, .0331]], 0, 0xd2b53a, {axis: 'y', n: 14, gloss: .2});
    return {muzzle: -.04, y: 0, sight: .05, port: null, left: null}
  },
  sticky(G) {
    G.prof([[-.075, -.030], [.075, -.030], [.075, .010], [-.075, .010]], .100, 0x7d6a48, {b: .008, gloss: .12}); for (const x of [-.0165, .0165]) G.box(0, -.010, .152, .043, .002, 0x5c4d33, {x}); for (const z of [-.045, .045]) G.box(z, -.010, .016, .043, .103, DARK, {gloss: .1});
    G.prof([[-.028, .010], [.030, .010], [.030, .028], [-.028, .028]], .048, BLACK, {b: .004}); G.box(-.006, .0288, .024, .002, .030, 0x23462c, {gloss: .9}); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) G.box(.012 + i * .0055, .0290, .0035, .002, .006, WORN, {x: (j - 1) * .010}); G.lathe([[.028, .004], [.034, .0035]], 0, 0xff2a14, {axis: 'y', z: -.023, x: .017, n: 8, gloss: 1});
    for (const [x, c] of [[-.030, 0xb42318], [-.036, 0xd9b01f], [.034, 0x2a5fa8]]) G.bar([[-.050, .012], [-.030, .022], [.010, .020], [.040, .013]], .003, .003, c, {x}); G.bar([[-.026, .028], [-.060, .058]], .0025, .0025, WORN, {x: -.02}); for (const x of [-.034, .034]) for (const z of [-.055, .055]) G.lathe([[-.038, .013], [-.030, .013]], 0, WORN, {axis: 'y', x, z, n: 10, gloss: .8});
    return {muzzle: -.08, y: 0, sight: .05, port: null, left: null}
  },
  // Not carried: only pictured in the wheel, as a closed fist.
  fists(G) { hand(G, 1, 0xc98d68, 0xdba32c, true); return {muzzle: 0, y: 0, sight: 0, port: null, left: null} }
};

// A hand closed round a grip at the origin, with its forearm: side 1 right,
// -1 left. The arm leaves backwards and down; `fist` makes it straight.
function hand(G, side, skin, sleeve, fist = false) {
  const s = side, dark = new THREE.Color(skin).multiplyScalar(.82).getHex(), o = {gloss: .12};
  if (fist) {
    // Back of the hand, four curled fingers with their knuckles, the thumb
    // across them, wrist and rolled sleeve.
    G.prof([[.052, -.030], [.054, .026], [.030, .040], [-.026, .044], [-.040, .036], [-.040, -.034], [.020, -.040]], .078, skin, {b: .014, ...o});
    for (let i = 0; i < 4; i++) {
      const y = .030 - i * .0205, r = .0112 - (i === 3) * .0012;
      G.prof([[-.030, y + r], [-.056, y + r * .9], [-.066, y + r * .2], [-.064, y - r * .7], [-.052, y - r], [-.030, y - r]], .078 - (i === 3) * .008, i % 2 ? dark : skin, {b: .005, ...o})
    }
    G.prof([[.012, .000], [-.030, .012], [-.062, -.004], [-.064, -.022], [-.040, -.024], [.006, -.026]], .024, skin, {x: -s * .046, b: .007, ...o});
    G.lathe([[.040, .032], [.075, .0285], [.115, .032], [.150, .037]], 0, skin, {n: 12, ...o, flat: .92}); G.lathe([[.128, .043], [.136, .047], [.158, .047], [.164, .044]], 0, sleeve, {n: 14, gloss: .05}); G.lathe([[.160, .044], [.30, .056]], 0, sleeve, {n: 12, gloss: .05}); return
  }
  // Palm behind the grip, four fingers round its front, thumb along the side.
  G.prof([[.044, .014], [.052, -.020], [.044, -.064], [.012, -.070], [-.004, -.050], [-.008, .006], [.014, .024]], .030, skin, {x: s * .026, b: .010, ...o});
  for (let i = 0; i < 4; i++) { const y = -.004 - i * .0182, z = -.018 + i * .0065, r = .0098 - (i === 3) * .0012; G.lathe([[s > 0 ? -.024 : -.034, r * .8], [s > 0 ? -.018 : -.028, r], [s > 0 ? .028 : .018, r], [s > 0 ? .034 : .024, r * .8]], y, i % 2 ? dark : skin, {axis: 'x', z, n: 9, ...o}); G.lathe([[z - .004, r * .95], [z + .030, r]], y, skin, {x: -s * .023, n: 8, ...o}); G.lathe([[z - .002, r], [z + .036, r * 1.05]], y, skin, {x: s * .030, n: 8, ...o}) }
  G.lathe([[-.052, .0075], [-.044, .0098], [-.004, .0105], [.024, .013]], .014, skin, {x: -s * .0215, n: 9, ...o});
}
// The forearm of the first-person view, apart so that it can point at the
// elbow whatever the hand does: along +Z from the wrist.
function forearm(skin, sleeve, trim) {
  const G = new Gun();
  G.lathe([[-.012, .024], [.020, .0265], [.075, .030], [.12, .034]], 0, skin, {n: 12, gloss: .12, flat: .84}); G.lathe([[.088, .037], [.092, .042], [.112, .042], [.116, .040]], 0, trim, {n: 14, gloss: .05, flat: .88}); G.lathe([[.114, .041], [.150, .046], [.230, .049], [.330, .058], [.480, .064]], 0, sleeve, {n: 14, gloss: .05, flat: .9});
  G.lathe([[.034, .0285], [.050, .0295]], 0, BLACK, {n: 12, gloss: .3, flat: .86}); return G.geometry()
}
function fistGeometry(skin, sleeve) { const G = new Gun(); hand(G, 1, skin, sleeve, true); return G.geometry() }
function handGeometry(side, skin) { const G = new Gun(); hand(G, side, skin, 0); return G.geometry() }

// ---- material ----
// Lit like the people who carry them, plus a tight highlight on the steel.
// `lens` narrows or widens the first-person copy without touching the
// camera, and `near` brings it in front of any wall.
function gunMaterial(first = false) {
  return new THREE.ShaderMaterial({
    uniforms: {...sunUniforms, lens: {value: 1}}, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute float gloss; uniform float lens; varying vec3 vN,vWorld,vCol; varying float vGloss; ${first ? 'varying vec3 vEye;' : ''}
      void main(){
        vec4 at=vec4(position,1.); vec3 m=normal;
        #ifdef USE_INSTANCING
          at=instanceMatrix*at; m=mat3(instanceMatrix)*m;
        #endif
        vec4 world=modelMatrix*at; vN=mat3(modelMatrix)*m; vWorld=world.xyz; vCol=color; vGloss=gloss;
        gl_Position=projectionMatrix*viewMatrix*world;
        // Far from the origin the world's numbers are too coarse for something
        // this close to the eye: place it from the camera instead.
        ${first ? 'vec4 eye=modelViewMatrix*at; vEye=-(eye.xyz*mat3(viewMatrix)); gl_Position=projectionMatrix*eye; gl_Position.xy*=lens; gl_Position.z=gl_Position.z*.08-gl_Position.w*.92;' : ''}
      }`,
    fragmentShader: lightGLSL + SHADE + `varying vec3 vN,vWorld,vCol; varying float vGloss; ${first ? 'varying vec3 vEye;' : ''}
      void main(){
        vec3 N=normalize(vN), V=normalize(${first ? 'vEye' : 'cameraPosition-vWorld'}); if(dot(N,V)<0.)N=-N;
        vec3 c=litPerson(vCol*1.25,N,vWorld,1.), H=normalize(V+sunVector), R=reflect(-V,N);
        float open=1.-shelter(vWorld,N), f=pow(1.-max(0.,dot(N,V)),4.);
        c+=vGloss*(sunTint*pow(max(0.,dot(N,H)),mix(14.,60.,vGloss))*.55*open+skyFill(R)*(.07+.35*f));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
}
let shared;
const worldMaterial = () => shared ??= gunMaterial();

// ---- cache: one geometry per weapon and set of fittings ----
const made = new Map();
function gunModel(i, mods = 0) {
  const key = i * 16 + mods;
  if (!made.has(key)) { const G = new Gun(), info = BUILD[WEAPONS[i].id](G, mods); made.set(key, {geometry: G.geometry(), info}) }
  return made.get(key)
}
function gunMesh(i, mods = 0) {
  const m = new THREE.Mesh(gunModel(i, mods).geometry, worldMaterial());
  m.frustumCulled = false; m.userData.key = i * 16 + mods; return m
}
// Swap what a mesh shows; returns the model's measurements.
function setGun(mesh, i, mods = 0) {
  const key = i * 16 + mods, m = gunModel(i, mods);
  if (mesh.userData.key !== key) { mesh.geometry = m.geometry; mesh.userData.key = key }
  return m.info
}

// ---- pictures ----
// The model seen from the right-hand side, muzzle to the right, drawn in two
// tones of one ink or in its own colours, `w` by `h` pixels.
const pictures = new Map();
function gunPicture(i, mods = 0, {w = 480, h = 200, ink = null, raw = false} = {}) {
  const key = [i, mods, w, h, ink].join();
  if (pictures.has(key)) return pictures.get(key);
  const {geometry} = gunModel(i, mods), P = geometry.attributes.position.array, N = geometry.attributes.normal.array, C = geometry.attributes.color.array;
  // A little from above and in front, so that the tops of things show.
  const yaw = !i ? .5 : WEAPONS[i].thrown ? .75 : .13, tip = !i ? .3 : WEAPONS[i].thrown ? .42 : .12, turn = (x, y, z) => { const X = -z * cos(yaw) - x * sin(yaw), Z = x * cos(yaw) - z * sin(yaw); return [X, y * cos(tip) - Z * sin(tip), Z * cos(tip) + y * sin(tip)] };
  const list = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let k = 0; k < P.length; k += 9) {
    const q = [0, 3, 6].map(o => turn(P[k + o], P[k + o + 1], P[k + o + 2])), n = turn((N[k] + N[k + 3] + N[k + 6]) / 3, (N[k + 1] + N[k + 4] + N[k + 7]) / 3, (N[k + 2] + N[k + 5] + N[k + 8]) / 3);
    if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) < 0 && n[2] < 0 || n[2] < -.02) continue;
    for (const [x, y] of q) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y) }
    list.push({q, d: q[0][2] + q[1][2] + q[2][2], lit: .42 + .42 * max(0, n[1] * .8 + n[2] * .45 - n[0] * .15) + .22 * max(0, n[2]), c: [C[k], C[k + 1], C[k + 2]]})
  }
  const s = 2, canvas = document.createElement('canvas'); canvas.width = w * s; canvas.height = h * s;
  const g = canvas.getContext('2d'), zoom = min(w * .94 / (x1 - x0), h * .9 / (y1 - y0)) * s, ox = (canvas.width - (x1 - x0) * zoom) / 2 - x0 * zoom, oy = (canvas.height + (y1 - y0) * zoom) / 2 + y0 * zoom;
  // Painter's order fails across long triangles, so each pixel keeps its depth.
  const W = canvas.width, H = canvas.height, depth = new Float32Array(W * H).fill(-1e9), image = g.createImageData(W, H), D = image.data, base = ink && new THREE.Color(ink);
  for (const t of list) {
    const [a, b, c] = t.q.map(([x, y, z]) => [x * zoom + ox, oy - y * zoom, z]), det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (abs(det) < 1e-6) continue;
    let r, gg, bl;
    if (base) { const lum = t.c[0] * .3 + t.c[1] * .55 + t.c[2] * .15, k = min(1, (.58 + min(.42, Math.sqrt(lum) * .8)) * (.5 + t.lit * .8)); r = base.r * k; gg = base.g * k; bl = base.b * k } else [r, gg, bl] = t.c.map(v => min(1, (v * 1.9 + .012) * t.lit * 1.25));
    const rgb = [r, gg, bl].map(v => 255 * (base ? v : v ** (1 / 2.2)));
    for (let y = max(0, Math.ceil(min(a[1], b[1], c[1]) - .5)); y <= min(H - 1, max(a[1], b[1], c[1]) + .5); y++) for (let x = max(0, Math.ceil(min(a[0], b[0], c[0]) - .5)); x <= min(W - 1, max(a[0], b[0], c[0]) + .5); x++) {
      const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / det, v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / det, q = 1 - u - v; if (u < -.002 || v < -.002 || q < -.002) continue;
      const z = u * a[2] + v * b[2] + q * c[2], o = y * W + x; if (z <= depth[o]) continue; depth[o] = z; D[o * 4] = rgb[0]; D[o * 4 + 1] = rgb[1]; D[o * 4 + 2] = rgb[2]; D[o * 4 + 3] = 255
    }
  }
  // Where one part stands in front of another, a darker line.
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const o = y * W + x; if (depth[o] < -1e8) continue; const e = max(depth[o + 1], depth[o - 1], depth[o + W], depth[o - W]) - depth[o]; if (e > .006) { const k = base ? .45 : .5; D[o * 4] *= k; D[o * 4 + 1] *= k; D[o * 4 + 2] *= k } }
  g.putImageData(image, 0, 0);
  const small = document.createElement('canvas'); small.width = w; small.height = h; const f = small.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(canvas, 0, 0, w, h);
  if (raw) return small;
  const url = small.toDataURL(); pictures.set(key, url); return url
}

export { Gun, gunModel, gunMesh, setGun, gunMaterial, worldMaterial, gunPicture, handGeometry, fistGeometry, forearm };
