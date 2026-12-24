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
  // part: what moves by itself in the hands of the player (viewmodel.js):
  // 0 the body, 1 slide, bolt or pump, 2 magazine, 3 what swings open.
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.m = []; this.part = 0 }
  vert(a, n, c, g) { this.m.push(this.part); this.p.push(...a); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.g.push(g) }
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
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('gloss', new THREE.Float32BufferAttribute(this.g, 1)); g.setAttribute('part', new THREE.Uint8BufferAttribute(this.m, 1));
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
    G.part = 1; G.prof([[.036, .040], [.036, .062], [.029, .070], [-.150, .070], [-.160, .062], [-.160, .040]], .027, STEEL, {b: .005, gloss: .5});
    for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) G.bar([[.030 - i * .006, .044], [.028 - i * .006, .063]], .0022, .001, DARK, {x: s * .0135, gloss: .05, b: .0002}); for (let i = 0; i < 4; i++) G.bar([[-.128 - i * .006, .044], [-.130 - i * .006, .063]], .0022, .001, DARK, {x: s * .0135, gloss: .05, b: .0002}) }
    G.box(-.048, .063, .046, .013, .011, WORN, {x: .0092, gloss: .8}); G.box(-.074, .060, .008, .006, .002, STEEL, {x: .0138});
    G.tube(-.1645, -.150, .055, .0085, WORN, {gloss: .7}); G.bore(-.1645, .055, .0055);
    G.part = 0;
    // Frame, light rail, slide stop and take-down lever.
    G.prof([[.032, .040], [.040, .034], [.034, .022], [-.030, .016], [-.082, .016], [-.090, .022], [-.146, .022], [-.146, .040]], .025, POLY, {b: .003, gloss: .2});
    G.ribs(-.134, -.100, 4, .021, .0245, .0262, DARK, 0, .0032); G.box(-.012, .034, .034, .005, .0285, WORN); G.box(-.070, .032, .010, .007, .0285, WORN); G.box(.020, .036, .008, .006, .031, WORN);
    G.guard(-.082, -.026, .018, .040, .011, POLY); G.trigger(-.046, .018);
    // Grip: swept, with a beavertail, finger grooves and a stippled panel.
    G.prof([[.046, .030], [.030, .022], [.033, .004], [.045, -.030], [.056, -.072], [.052, -.082], [.004, -.082], [-.003, -.068], [-.002, -.052], [-.010, -.044], [-.010, -.026], [-.018, -.018], [-.026, .018]], .030, POLY, {b: .007, gloss: .15});
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) G.bar([[-.004 + i * .0062, .000 - i * .001], [.012 + i * .0056, -.062]], .0017, .0009, DARK, {x: s * .0151, gloss: 0, b: .0002});
    G.part = 2; G.prof([[-.002, .016], [.022, .016], [.046, -.084], [.012, -.084]], .019, STEEL, {b: .002, gloss: .5}); G.box(.029, m & 2 ? -.100 : -.087, .050, m & 2 ? .036 : .010, .028, m & 2 ? STEEL : BLACK); G.part = 1;
    for (const s of [-1, 1]) G.box(.028, .0745, .007, .009, .0065, DARK, {x: s * .0072}); G.box(-.147, .074, .006, .008, .0045, 0xd9d4c4); G.bar([[.036, .058], [.044, .066]], .006, .007, WORN); G.part = 0;
    let muzzle = -.166, sight = .0775; if (m & 1) muzzle = silencer(G, -.160, .055, .135, .0155); if (m & 8) { sight = optic(G, -.015, .101, .05, .0145) }
    return {muzzle, y: .055, sight, port: [.016, .066, -.048], left: [-.012, -.026, .008], mag: [.03, -.09], slide: .036, act: 'slide', rack: [-.004, .062, .010]}
  },
  smg(G, m) {
    // Squared receiver with rail, cocking handle and a perforated shroud.
    G.prof([[.120, .030], [.120, .076], [.112, .084], [-.170, .084], [-.176, .078], [-.176, .030], [-.030, .026]], .040, BLACK, {b: .006, gloss: .32});
    G.box(-.030, .0875, .270, .006, .020, DARK); for (let i = 0; i < 17; i++) G.box(.094 - i * .0152, .0925, .0075, .006, .021, STEEL);
    G.box(-.030, .066, .062, .020, .006, WORN, {x: .0185, gloss: .7}); G.box(.040, .070, .05, .005, .042, STEEL); G.part = 1; G.lathe([[-.040, .006], [-.018, .0045]], .070, STEEL, {axis: 'x', z: -.112, n: 8}); G.part = 0;
    G.lathe([[-.300, .017], [-.296, .019], [-.180, .019], [-.176, .021]], .056, STEEL, {n: 12}); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { G.lathe([[s * .0165, .0058], [s * .0196, .0058]].sort((a, b) => a[0] - b[0]), .056, DARK, {axis: 'x', z: -.206 - i * .024, n: 8, gloss: 0, cap: 0x08090a}) }
    G.tube(-.326, -.296, .056, .0098, STEEL, {gloss: .6}); G.bore(-.326, .056, .0055);
    // Magazine well, straight magazine with its seams, and the front hand.
    G.prof([[-.078, .030], [-.082, -.012], [-.132, -.012], [-.136, .030]], .036, BLACK, {b: .004}); const l = m & 2 ? .235 : .165; G.part = 2;
    G.prof([[-.084, -.004], [-.080, -.004 - l], [-.120, -.010 - l], [-.128, -.004]], .025, STEEL, {b: .004, gloss: .45}); G.ribs(-.112, -.096, 3, -.02 - l * .8, -.03, .0256, DARK); G.prof([[-.077, -.002 - l], [-.077, -.012 - l], [-.123, -.018 - l], [-.123, -.008 - l]], .029, BLACK);
    G.part = 0; G.guard(-.076, -.022, .028, .042, .012, BLACK); G.trigger(-.044, .028);
    G.prof([[.030, .030], [.028, .012], [.046, -.072], [.040, -.080], [.004, -.080], [-.002, -.070], [-.006, -.040], [-.022, .028]], .032, POLY, {b: .008, gloss: .12}); for (let i = 0; i < 6; i++) G.bar([[.002 + i * .001, -.012 - i * .010], [.034 + i * .002, -.008 - i * .010]], .002, .0328, DARK, {gloss: 0, b: .0004});
    // Side-folding stock, opened out.
    G.box(.128, .056, .018, .046, .034, STEEL); G.bar([[.132, .072], [.300, .066]], .010, .010, STEEL); G.bar([[.132, .042], [.230, .034], [.300, -.030]], .010, .010, STEEL); G.prof([[.296, .076], [.312, .078], [.318, -.040], [.302, -.044]], .034, POLY, {b: .005});
    G.box(-.150, .104, .012, .024, .004, STEEL); for (const s of [-1, 1]) G.box(-.150, .106, .014, .028, .003, BLACK, {x: s * .010});
    let muzzle = -.327, sight = .112; if (m & 1) muzzle = silencer(G, -.318, .056, .175, .019); if (m & 4) foregrip(G, -.158, .030);
    if (m & 8) sight = optic(G, -.020, .1235, .07, .018); else { G.box(.080, .1015, .014, .012, .022, BLACK); for (const s of [-1, 1]) G.box(.080, .110, .012, .012, .005, BLACK, {x: s * .0085}) }
    return {muzzle, y: .056, sight, port: [.022, .066, -.030], left: m & 4 ? [-.004, -.012, -.158] : [-.006, .020, -.165], mag: [-.105, -.1], slide: .055, act: 'bolt', rack: [-.034, .070, -.112]}
  },
  shotgun(G) {
    // Receiver, twin tubes, ventilated rib and heat-worn barrel.
    G.prof([[.080, .024], [.096, .044], [.088, .072], [.066, .082], [-.150, .082], [-.158, .076], [-.158, .024], [-.040, .018]], .038, STEEL, {b: .007, gloss: .5});
    G.box(-.052, .058, .070, .024, .004, WORN, {x: .0185, gloss: .85}); G.box(-.045, .0205, .075, .006, .020, DARK); G.box(.030, .036, .012, .008, .040, WORN);
    G.tube(-.640, -.150, .066, .0118, STEEL, {gloss: .6, n: 14}); G.bore(-.640, .066, .0088); G.box(-.395, .0815, .480, .004, .008, STEEL); for (let i = 0; i < 12; i++) G.box(-.180 - i * .038, .0785, .008, .004, .006, STEEL); G.lathe([[.0835, .003], [.0885, .0035], [.0905, .0015]], 0, BRASS, {axis: 'y', z: -.628, n: 8});
    G.lathe([[-.585, .0095], [-.578, .0135], [-.150, .0135]], .037, STEEL, {gloss: .5, n: 14}); G.box(-.560, .050, .016, .050, .018, BLACK);
    // Ribbed walnut fore-end.
    G.part = 1; G.prof([[-.250, .014], [-.242, .024], [-.242, .050], [-.250, .058], [-.408, .058], [-.418, .050], [-.418, .022], [-.408, .014]], .046, WOOD, {b: .012, gloss: .28}); for (let i = 0; i < 11; i++) G.box(-.268 - i * .0125, .036, .0035, .040, .0475, WOOD2, {b: .008});
    G.part = 0; G.guard(-.074, -.016, .020, .040, .012); G.trigger(-.042, .020);
    // Stock with a semi-pistol grip, rubber pad and a sleeve of shells.
    G.prof([[.090, .070], [.066, .030], [.010, .020], [-.012, .016], [-.004, -.018], [.020, -.052], [.048, -.058], [.070, -.032], [.120, -.022], [.340, -.082], [.352, .040], [.150, .060]], .040, WOOD, {b: .013, gloss: .3});
    G.prof([[.338, -.084], [.360, -.088], [.372, .040], [.350, .042]], .041, 0x2a1a14, {b: .006, gloss: .05}); for (let i = 0; i < 5; i++) G.bar([[.006 + i * .006, -.006 - i * .003], [.030 + i * .006, -.044]], .0018, .0412, WOOD2, {b: .0004});
    G.prof([[.160, .062], [.270, .052], [.262, -.066], [.166, -.038]], .043, BLACK, {b: .010, gloss: .08}); for (let i = 0; i < 5; i++) { G.lathe([[-.045 - i * .0012, .0095], [.020 - i * .0024, .0095]], 0, RED, {axis: 'y', z: .178 + i * .0195, x: .024, n: 9, gloss: .35}); G.lathe([[-.057 - i * .0012, .0104], [-.045 - i * .0012, .0104]], 0, BRASS, {axis: 'y', z: .178 + i * .0195, x: .024, n: 9, gloss: .9}) }
    return {muzzle: -.642, y: .066, sight: .0925, port: [.022, .058, -.052], left: [0, .012, -.330], mag: [-.05, .02], slide: .085, act: 'pump'}
  },
  rifle(G, m) {
    // Stamped receiver with its ribbed cover, wooden furniture and gas tube.
    G.prof([[.096, .020], [.100, .048], [-.176, .048], [-.182, .022], [-.030, .012], [.060, .012]], .036, STEEL, {b: .004, gloss: .4}); G.prof([[.098, .046], [.096, .064], [.082, .076], [-.136, .076], [-.146, .066], [-.146, .046]], .034, BLACK, {b: .009, gloss: .5}); for (let i = 0; i < 6; i++) G.box(.062 - i * .030, .0725, .006, .010, .0352, STEEL, {b: .006});
    G.box(-.072, .056, .066, .015, .003, WORN, {x: .0165, gloss: .85}); G.part = 1; G.lathe([[.014, .0045], [.046, .0055]], .056, STEEL, {axis: 'x', z: -.098, n: 8}); G.part = 0; G.bar([[.030, .036], [-.060, .026]], .007, .040, STEEL, {gloss: .5}); for (const z of [-.150, -.02, .075]) G.lathe([[-.019, .003], [.019, .003]], .032, WORN, {axis: 'x', z, n: 7});
    G.prof([[-.176, .046], [-.176, .066], [-.184, .074], [-.216, .072], [-.216, .046]], .032, STEEL, {b: .005}); G.box(-.205, .080, .032, .010, .018, STEEL);
    // Handguards: lower with palm swells, upper over the gas tube.
    G.prof([[-.196, .018], [-.196, .050], [-.336, .050], [-.340, .022], [-.300, .010], [-.236, .008]], .044, WOOD, {b: .012, gloss: .35}); G.prof([[-.216, .054], [-.216, .072], [-.226, .078], [-.324, .078], [-.332, .072], [-.332, .054]], .032, WOOD, {b: .010, gloss: .35}); for (const s of [-1, 1]) for (const z of [-.245, -.285]) G.box(z, .064, .024, .006, .002, DARK, {x: s * .0158});
    G.tube(-.420, -.330, .068, .0085, STEEL); G.tube(-.560, -.176, .044, .0085, STEEL, {gloss: .6}); G.prof([[-.400, .034], [-.400, .060], [-.408, .076], [-.424, .074], [-.426, .034]], .020, STEEL); G.tube(-.540, -.340, .026, .0028, WORN, {n: 6});
    // Front sight tower and slanted brake.
    G.prof([[-.500, .034], [-.500, .054], [-.508, .088], [-.522, .088], [-.530, .054], [-.530, .034]], .020, STEEL, {b: .003}); G.bar([[-.503, .100], [-.505, .110]], .003, .003, WORN); for (const s of [-1, 1]) G.bar([[-.508, .086], [-.505, .112]], .010, .003, STEEL, {x: s * .009}); G.bar([[-.515, .086], [-.515, .1035]], .0035, .003, WORN);
    G.prof([[-.555, .032], [-.555, .056], [-.594, .056], [-.602, .046], [-.590, .032]], .024, STEEL, {b: .006, gloss: .55}); G.bore(-.5975, .044, .006);
    // Curved magazine: a fan of ribbed segments.
    const arc = m & 2 ? 9 : 6, pts = []; for (let i = 0; i <= arc; i++) { const a = i * .115; pts.push([-.116 - .30 * (1 - cos(a)) - .012 * i / 6, .014 - .30 * sin(a), a]) }
    G.part = 2; for (let i = 0; i < arc; i++) { const [z, y, a] = pts[i], [Z, Y, A] = pts[i + 1], w = .031; G.prof([[z + w * cos(a), y - w * sin(a) * .4], [Z + w * cos(A), Y - w * sin(A) * .4 - .001], [Z - w * cos(A), Y + w * sin(A) - .001], [z - w * cos(a), y + w * sin(a)]], .026, i % 2 ? 0x2b2d31 : STEEL, {b: .003, gloss: .45}) }
    { const [z, y, a] = pts[arc], w = .034; G.prof([[z + w * cos(a), y - w * sin(a) * .4], [z + w * cos(a) - .006, y - w * sin(a) * .4 - .01], [z - w * cos(a) - .006, y + w * sin(a) - .01], [z - w * cos(a), y + w * sin(a)]], .029, BLACK) } G.part = 0; G.bar([[-.074, .014], [-.070, -.014]], .006, .010, WORN);
    G.guard(-.070, -.016, .014, .036, .012); G.trigger(-.040, .014);
    G.prof([[.026, .014], [.030, -.010], [.052, -.078], [.046, -.086], [.012, -.084], [.004, -.070], [-.004, -.030], [-.018, .013]], .031, WOOD, {b: .009, gloss: .3}); for (let i = 0; i < 6; i++) G.bar([[.004 + i * .0055, -.018], [.018 + i * .0055, -.070]], .0016, .0318, WOOD2, {b: .0004});
    G.prof([[.096, .056], [.096, .014], [.150, .004], [.334, -.072], [.342, .024], [.150, .050]], .036, WOOD, {b: .012, gloss: .32}); G.prof([[.332, -.074], [.344, -.076], [.352, .024], [.340, .027]], .037, WORN, {b: .003, gloss: .6}); G.lathe([[-.02, .006], [.02, .006]], -.008, STEEL, {axis: 'x', z: .27, n: 8});
    let muzzle = -.600, sight = .1035; if (m & 1) muzzle = silencer(G, -.575, .044, .19, .020); if (m & 4) foregrip(G, -.285, .012);
    if (m & 8) { G.box(-.010, .0835, .11, .010, .020, BLACK); sight = optic(G, -.010, .1175, .085, .019) } else { G.bar([[-.200, .086], [-.156, .092]], .006, .014, BLACK); for (const s of [-1, 1]) G.box(-.158, .0985, .006, .008, .005, BLACK, {x: s * .0045}) }
    return {muzzle, y: .044, sight, port: [.02, .058, -.072], left: m & 4 ? [-.003, -.028, -.285] : [-.004, .006, -.265], mag: [-.12, -.12], slide: .06, act: 'bolt', rack: [.040, .056, -.098]}
  },
  sniper(G, m) {
    // Aluminium chassis in sand, fluted barrel and a cheek rest.
    G.prof([[.100, .010], [.108, .046], [-.190, .046], [-.360, .040], [-.372, .032], [-.360, .012], [-.190, .008], [-.040, .010]], .044, SAND, {b: .009, gloss: .2}); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) G.box(-.220 - i * .028, .026, .017, .009, .002, DARK, {x: s * .0215});
    G.lathe([[-.150, .0165], [.090, .0165], [.098, .013]], .058, STEEL, {n: 14, gloss: .55}); G.box(-.030, .066, .075, .014, .010, WORN, {x: .0125, gloss: .85}); G.lathe([[.098, .013], [.128, .0145], [.134, .011]], .058, BLACK, {n: 12});
    G.part = 1; G.lathe([[.012, .005], [.048, .005]], .050, WORN, {axis: 'x', z: .066, n: 8, gloss: .8}); G.lathe([[.046, .006], [.052, .011], [.066, .011], [.071, .006]], .046, BLACK, {axis: 'x', z: .066, n: 10}); G.part = 0;
    G.lathe([[-.820, .0098], [-.400, .0115], [-.180, .0165], [-.150, .0175]], .058, STEEL, {n: 14, gloss: .5}); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + .3; G.box(-.560, .058 + .0098 * sin(a), .30, .003, .003, DARK, {x: .0098 * cos(a), gloss: .1, b: .0005}) }
    G.lathe([[-.880, .015], [-.874, .0172], [-.826, .0172], [-.820, .013]], .058, BLACK, {n: 12}); for (let i = 0; i < 3; i++) G.box(-.838 - i * .013, .058, .005, .014, .0352, 0x070708, {gloss: 0}); G.bore(-.880, .058, .006);
    // Stock: skeleton with an adjustable comb and a thick butt pad.
    G.prof([[.100, .046], [.104, .012], [.150, .006], [.330, -.060], [.366, -.066], [.372, .036], [.330, .040]], .036, SAND, {b: .010, gloss: .2}); G.prof([[.180, .006], [.310, -.036], [.314, .012], [.190, .024]], .0375, DARK, {b: .004, gloss: 0}); G.prof([[.150, .046], [.158, .066], [.290, .066], [.300, .044]], .034, BLACK, {b: .010, gloss: .15}); for (const z of [.18, .27]) G.lathe([[.034, .005], [.050, .005]], 0, WORN, {axis: 'y', z, n: 8}); G.prof([[.364, -.070], [.388, -.074], [.396, .040], [.370, .042]], .038, 0x17181a, {b: .008, gloss: .05});
    G.guard(-.074, -.018, .012, .036, .012, BLACK); G.trigger(-.042, .012); G.prof([[.030, .012], [.032, -.008], [.050, -.078], [.044, -.086], [.008, -.084], [.002, -.070], [-.006, -.030], [-.020, .012]], .033, BLACK, {b: .010, gloss: .12}); G.ribs(.008, .034, 5, -.070, -.020, .0338, DARK, -.010);
    const l = m & 2 ? .100 : .062; G.part = 2; G.prof([[-.078, .012], [-.076, -l], [-.140, -l - .006], [-.142, .012]], .026, STEEL, {b: .004}); G.ribs(-.128, -.092, 3, -l + .008, -.004, .0266, DARK); G.part = 0;
    // Scope: bell, turrets and coated glass, on two rings.
    const y = .112; G.lathe([[-.205, .024], [-.196, .0265], [-.150, .0265], [-.120, .0155], [.050, .0155], [.072, .0205], [.118, .0215], [.124, .019]], y, BLACK, {n: 18, gloss: .4, cap: 0x2a3f58}); G.lathe([[y + .012, .010], [y + .032, .0105], [y + .034, .008]], 0, STEEL, {axis: 'y', z: -.030, n: 12}); G.lathe([[.012, .010], [.031, .0105], [.033, .008]], y, STEEL, {axis: 'x', z: -.030, n: 12}); for (const z of [-.085, .030]) { G.tube(z - .009, z + .009, y, .0185, STEEL, {n: 14}); G.box(z, .087, .020, .026, .020, STEEL) } G.box(-.028, .0745, .17, .006, .022, BLACK);
    // Bipod, folded forward under the fore-end.
    G.box(-.335, .006, .030, .014, .034, BLACK); for (const s of [-1, 1]) { G.tube(-.520, -.330, .006, .0062, STEEL, {x: s * .016, n: 8}); G.tube(-.540, -.518, .006, .0085, BLACK, {x: s * .016, n: 8}) }
    let muzzle = -.882; if (m & 1) muzzle = silencer(G, -.822, .058, .22, .022);
    return {muzzle, y: .058, sight: y, port: [.02, .066, -.030], left: [-.004, .004, -.270], mag: [-.11, -.06], slide: .075, act: 'turn', rack: [.060, .046, .066]}
  },
  rpg(G) {
    const y = .060; G.lathe([[-.440, .0215], [-.432, .024], [-.090, .024], [-.086, .0265], [.330, .0265], [.350, .024], [.430, .024], [.520, .047], [.540, .049]], y, OLIVE, {n: 16, gloss: .22, cap: 0x0b0c0b});
    G.lathe([[-.070, .031], [-.060, .0335], [.200, .0335], [.210, .031]], y, WOOD, {n: 16, gloss: .3}); for (const z of [-.02, .06, .14]) G.tube(z - .003, z + .003, y, .0345, WOOD2, {n: 16}); for (const z of [-.095, .235, .335, .425]) G.tube(z - .006, z + .006, y, .029, STEEL, {n: 16});
    G.prof([[.030, .034], [.030, .010], [.048, -.066], [.042, -.074], [.008, -.072], [-.004, -.020], [-.022, .034]], .030, WOOD, {b: .009}); G.guard(-.076, -.022, .034, .036, .012); G.trigger(-.046, .034); G.box(-.046, .032, .11, .014, .026, STEEL); G.prof([[-.120, .034], [-.150, .034], [-.156, -.050], [-.128, -.052]], .028, WOOD, {b: .009});
    // Optical sight on the left, iron leaf in front.
    G.box(-.052, .098, .030, .022, .020, STEEL, {x: -.030}); G.prof([[-.010, .104], [-.012, .150], [-.080, .150], [-.092, .134], [-.092, .104]], .030, BLACK, {b: .005, x: -.040}); G.lathe([[-.010, .012], [.020, .014], [.030, .012]], .128, BLACK, {x: -.040, n: 12, cap: 0x2a3f58}); G.bar([[-.300, .080], [-.300, .122]], .004, .016, STEEL);
    // The rocket: ogive, ring, cone and booster.
    G.part = 2; G.lathe([[-.900, .003], [-.888, .010], [-.862, .013], [-.850, .020], [-.760, .042], [-.735, .0445], [-.700, .0435], [-.610, .024], [-.560, .0205], [-.440, .0205]], y, 0x59613c, {n: 18, gloss: .28}); G.tube(-.742, -.730, y, .0455, BRASS, {n: 18, gloss: .8}); G.lathe([[-.904, .002], [-.890, .0105], [-.864, .0135]], y, WORN, {n: 12, gloss: .8}); G.tube(-.590, -.580, y, .0225, 0xc8b04a, {n: 14}); G.part = 0;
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
  knife(G) {
    // A deck knife: full tang, scales on three rivets and a clipped point.
    G.prof([[-.014, .013], [-.014, -.011], [-.030, -.012], [-.125, -.010], [-.162, .001], [-.180, .012], [-.120, .014]], .0034, 0x9aa3ab, {b: .0014, gloss: .95}); G.prof([[-.030, -.0118], [-.125, -.0098], [-.160, .000], [-.122, -.004], [-.030, -.005]], .0038, 0xc9d0d5, {b: .0016, gloss: 1});
    G.box(-.012, .001, .008, .034, .014, WORN, {gloss: .8}); G.prof([[-.008, .013], [-.008, -.010], [.020, -.014], [.055, -.009], [.090, -.016], [.104, -.010], [.106, .010], [.092, .015], [.050, .012], [.020, .015]], .019, 0x3b2418, {b: .006, gloss: .35});
    for (const z of [.014, .048, .082]) G.lathe([[-.0102, .0032], [.0102, .0032]], 0, BRASS, {axis: 'x', z, n: 8, gloss: .9}); G.lathe([[-.006, .0045], [.006, .0045]], 0, DARK, {axis: 'x', z: .098, n: 8});
    return {muzzle: -.18, y: 0, sight: .05, port: null, left: null}
  },
  revolver(G, m) {
    // Heavy frame, ribbed barrel with a full lug, and a fluted cylinder.
    const y = .062, c = .046; G.prof([[.030, .024], [.040, .050], [.026, .070], [-.004, .076], [-.102, .076], [-.108, .070], [-.108, .060], [-.018, .066], [-.014, .028], [-.108, .026], [-.108, .016], [-.030, .012], [.010, .010]], .024, STEEL, {b: .004, gloss: .7});
    G.tube(-.262, -.104, y, .0105, STEEL, {gloss: .75, n: 14}); G.bore(-.262, y, .0062); G.box(-.182, .0755, .158, .007, .009, STEEL, {gloss: .6}); for (let i = 0; i < 5; i++) G.box(-.128 - i * .024, .0725, .012, .004, .0095, DARK, {gloss: 0});
    G.prof([[-.106, .056], [-.106, .034], [-.236, .036], [-.246, .044], [-.246, .056]], .017, STEEL, {b: .005, gloss: .65}); G.prof([[-.226, .078], [-.250, .078], [-.246, .089], [-.240, .089]], .0035, RED, {gloss: .4}); for (const s of [-1, 1]) G.box(.010, .080, .010, .008, .005, DARK, {x: s * .006});
    G.part = 1; G.prof([[.020, .058], [.034, .054], [.044, .072], [.056, .082], [.050, .088], [.034, .080]], .009, WORN, {b: .002, gloss: .6});
    G.part = 3; G.lathe([[-.098, .0195], [-.094, .0215], [-.026, .0215], [-.022, .0200]], c, 0x3d4147, {n: 18, gloss: .8});
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, b = i * PI / 3; G.box(-.074, c + .0205 * sin(a), .044, .006, .006, DARK, {x: .0205 * cos(a), gloss: .2, b: .002}); G.lathe([[-.0225, .0062], [-.0195, .0062]], c + .0135 * sin(b), BRASS, {x: .0135 * cos(b), n: 8, gloss: .9}); G.lathe([[-.0995, .0050], [-.0975, .0050]], c + .0135 * sin(b), 0x8a4a32, {x: .0135 * cos(b), n: 8}) } G.tube(-.130, -.098, c, .0032, WORN, {n: 8});
    G.part = 0; G.guard(-.078, -.020, .014, .038, .010); G.trigger(-.044, .014);
    G.prof([[.030, .028], [.024, .012], [.030, -.016], [.050, -.062], [.056, -.082], [.036, -.090], [.010, -.082], [.004, -.050], [-.012, -.020], [-.016, .012], [.004, .022]], .031, WOOD, {b: .009, gloss: .45}); for (const s of [-1, 1]) { G.lathe([[s * .0152, .006], [s * .0162, .006]].sort((a, b) => a[0] - b[0]), -.008, BRASS, {axis: 'x', z: .014, n: 10, gloss: .9}); for (let i = 0; i < 5; i++) G.bar([[.012 + i * .005, -.026], [.022 + i * .005, -.066]], .0014, .0008, WOOD2, {x: s * .0156, b: .0002}) }
    const sight = m & 8 ? optic(G, -.040, .106, .055, .0150) : .0855;
    return {muzzle: -.264, y, sight, port: null, left: [-.012, -.030, .006], mag: [-.060, .030], act: 'drum', axis: c}
  },
  sawnoff(G) {
    // Two short barrels side by side on a hinge, and a cut-down stock.
    const y = .056; G.part = 3; for (const s of [-1, 1]) { G.tube(-.330, -.062, y, .0128, STEEL, {x: s * .0132, n: 14, gloss: .6}); G.tube(-.332, -.328, y, .0136, WORN, {x: s * .0132, n: 14, gloss: .7}); G.tube(-.3332, -.330, y, .0102, 0x050506, {x: s * .0132, gloss: 0, n: 12}); G.tube(-.064, -.0595, y, .0108, BRASS, {x: s * .0132, n: 12, gloss: .9}); G.tube(-.060, -.0588, y, .0036, WORN, {x: s * .0132, n: 8, gloss: .6}) }
    G.box(-.200, .0665, .250, .004, .008, STEEL); G.lathe([[.0685, .0028], [.0735, .0028]], 0, BRASS, {axis: 'y', z: -.318, n: 8}); G.prof([[-.072, .044], [-.072, .024], [-.090, .018], [-.190, .022], [-.208, .032], [-.208, .046]], .046, WOOD, {b: .010, gloss: .35}); for (let i = 0; i < 9; i++) G.bar([[-.096 - i * .011, .024], [-.104 - i * .011, .042]], .0018, .0466, WOOD2, {b: .0004});
    G.part = 0; G.prof([[.050, .046], [.036, .066], [.006, .072], [-.058, .070], [-.058, .034], [-.076, .026], [-.074, .012], [-.030, .008], [.020, .012]], .040, WORN, {b: .007, gloss: .7}); for (const s of [-1, 1]) { G.bar([[-.050, .026], [-.012, .034], [.018, .028]], .0022, .001, BRASS, {x: s * .0203, gloss: .8, b: .0002}); G.prof([[.016, .066], [.032, .064], [.040, .078], [.034, .084], [.024, .078]], .007, STEEL, {x: s * .010, b: .002}) } G.bar([[.030, .072], [.052, .076]], .005, .012, STEEL);
    G.guard(-.072, -.012, .012, .036, .012); G.trigger(-.032, .012); G.trigger(-.050, .012);
    G.prof([[.046, .056], [.030, .012], [-.004, .010], [.010, -.022], [.044, -.066], [.070, -.076], [.088, -.058], [.078, -.020], [.064, .022]], .036, WOOD, {b: .012, gloss: .35}); G.bar([[.034, -.050], [.058, -.036]], .014, .0375, 0x1c1c1e, {b: .004, gloss: .05}); G.bar([[.042, -.062], [.068, -.048]], .010, .0378, 0x26262a, {b: .004, gloss: .05});
    return {muzzle: -.333, y, sight: .0735, port: null, left: [-.002, .008, -.140], mag: [-.055, .060], act: 'break', hinge: [.026, -.070]}
  },
  carbine(G, m) {
    // Flat-top receiver, free-floated handguard with slots, collapsible stock.
    G.prof([[.086, .020], [.090, .064], [.080, .078], [-.150, .078], [-.156, .070], [-.156, .030], [-.060, .018]], .034, 0x3a4046, {b: .005, gloss: .3}); G.prof([[.040, .022], [-.060, .020], [-.068, -.004], [-.122, -.010], [-.132, .030]], .032, 0x30353b, {b: .005, gloss: .25}); G.box(-.060, .0815, .290, .006, .020, DARK); for (let i = 0; i < 17; i++) G.box(.076 - i * .0165, .086, .008, .005, .021, BLACK);
    G.box(-.050, .058, .058, .018, .003, WORN, {x: .0165, gloss: .8}); G.box(-.086, .054, .012, .014, .006, BLACK, {x: .019}); G.lathe([[-.019, .0055], [.019, .0055]], .034, WORN, {axis: 'x', z: .010, n: 8}); G.part = 1; G.prof([[.090, .070], [.112, .070], [.112, .080], [.090, .080]], .032, BLACK, {b: .003}); G.part = 0;
    G.lathe([[-.400, .0215], [-.394, .0235], [-.162, .0235], [-.156, .0215]], .056, 0x2b3036, {n: 8, gloss: .25}); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) G.box(-.186 - i * .036, .056, .022, .009, .002, 0x08090a, {x: s * .0225, gloss: 0, b: .0004});
    G.tube(-.500, -.398, .056, .0085, STEEL, {gloss: .6}); G.lathe([[-.548, .0110], [-.542, .0125], [-.504, .0125], [-.498, .0100]], .056, BLACK, {n: 12, gloss: .5}); for (let i = 0; i < 3; i++) G.box(-.516 - i * .010, .056, .004, .008, .0262, 0x060607, {gloss: 0}); G.bore(-.548, .056, .0055);
    const l = m & 2 ? .165 : .118; G.part = 2; G.prof([[-.070, .000], [-.064, -.040], [-.050, -l], [-.100, -l - .012], [-.118, -.044], [-.122, .000]], .024, 0x4a4f45, {b: .004, gloss: .2}); G.ribs(-.108, -.080, 3, -l + .008, -.020, .0246, DARK, .010); G.prof([[-.048, -l], [-.050, -l - .008], [-.102, -l - .020], [-.102, -l - .010]], .028, BLACK); G.part = 0;
    G.guard(-.062, -.012, .020, .036, .011, BLACK); G.trigger(-.036, .020); G.prof([[.030, .022], [.030, -.006], [.050, -.076], [.042, -.084], [.010, -.082], [.004, -.068], [-.004, -.028], [-.018, .020]], .030, POLY, {b: .009, gloss: .12}); G.ribs(.010, .030, 5, -.068, -.018, .0308, DARK, -.010);
    G.tube(.088, .230, .054, .0145, BLACK, {n: 12, gloss: .4}); G.prof([[.150, .074], [.300, .074], [.306, .064], [.306, -.048], [.290, -.050], [.246, .006], [.158, .034]], .034, POLY, {b: .007, gloss: .15}); G.prof([[.190, .030], [.276, -.004], [.284, .034], [.200, .040]], .0348, 0x08090a, {b: .002, gloss: 0}); G.prof([[.302, -.050], [.316, -.052], [.318, .072], [.304, .072]], .036, 0x141416, {b: .005, gloss: .05});
    let muzzle = -.550, sight; if (m & 1) muzzle = silencer(G, -.505, .056, .18, .0185); if (m & 4) foregrip(G, -.300, .034);
    if (m & 8) sight = optic(G, -.010, .1175, .085, .019); else { // An open ring sight of its own.
      sight = .116; G.box(-.020, .092, .040, .010, .022, BLACK); G.lathe([[-.030, .0185], [-.030, .0215], [-.012, .0215], [-.012, .0185], [-.030, .0185]].reverse(), sight, BLACK, {n: 18, cap: null, gloss: .35}) }
    return {muzzle, y: .056, sight, port: [.02, .058, -.050], left: m & 4 ? [-.003, -.008, -.300] : [-.004, .018, -.275], mag: [-.095, -.09], slide: .035, act: 'charge', rack: [-.006, .076, .104]}
  },
  lmg(G, m) {
    // A long receiver with a lid, the box that hangs from it and its belt.
    G.prof([[.130, .010], [.134, .060], [-.210, .060], [-.216, .052], [-.216, .006], [-.060, .000], [.080, .000]], .046, 0x3b403a, {b: .006, gloss: .35}); for (let i = 0; i < 4; i++) G.lathe([[-.0245, .0035], [.0245, .0035]], .022, WORN, {axis: 'x', z: .10 - i * .085, n: 7}); G.box(-.035, .040, .080, .018, .003, DARK, {x: .0235, gloss: .1});
    G.part = 3; G.prof([[.064, .060], [.060, .078], [.046, .086], [-.130, .086], [-.146, .078], [-.150, .060]], .044, 0x30342f, {b: .006, gloss: .4}); for (let i = 0; i < 5; i++) G.box(.030 - i * .030, .087, .014, .003, .030, DARK, {gloss: .1}); G.part = 0;
    G.box(-.040, .058, .120, .008, .038, WORN, {gloss: .7}); G.part = 2; G.prof([[.010, .000], [.010, -.118], [-.004, -.128], [-.112, -.128], [-.124, -.118], [-.124, .000]], .082, OLIVE, {b: .008, gloss: .2, x: -.012}); G.box(-.057, -.062, .096, .010, .085, 0x3d452c, {x: -.012, b: .003}); G.box(-.057, .003, .050, .010, .030, 0x3d452c, {x: -.030});
    for (let i = 0; i < 9; i++) { const a = i / 8, X = -.052 + .030 * a, Y = .000 + .064 * Math.sin(a * 1.6); G.lathe([[-.078, .0020], [-.066, .0052], [-.024, .0056]], Y, BRASS, {x: X, n: 7, gloss: .9}) } G.part = 0;
    G.part = 1; G.lathe([[.020, .0050], [.052, .0065]], .034, WORN, {axis: 'x', z: -.140, n: 8}); G.part = 0;
    G.lathe([[-.720, .0100], [-.480, .0118], [-.214, .0150]], .040, STEEL, {n: 14, gloss: .5}); for (let i = 0; i < 9; i++) G.tube(-.262 - i * .020, -.256 - i * .020, .040, .0190, 0x24272a, {n: 14, gloss: .3}); G.lathe([[-.780, .0165], [-.772, .0175], [-.728, .0130], [-.716, .0110]], .040, BLACK, {n: 12, gloss: .5}); G.bore(-.780, .040, .0070); G.tube(-.560, -.214, .012, .0070, STEEL, {n: 10});
    G.prof([[-.214, .030], [-.214, -.004], [-.232, -.014], [-.420, -.006], [-.430, .010], [-.430, .028]], .048, POLY, {b: .010, gloss: .15}); for (let i = 0; i < 6; i++) G.box(-.250 - i * .028, .010, .012, .020, .0488, DARK, {gloss: 0, b: .002}); G.bar([[-.200, .060], [-.170, .118], [-.260, .122], [-.268, .060]], .009, .012, BLACK);
    for (const s of [-1, 1]) { G.tube(-.640, -.440, .008, .0062, STEEL, {x: s * .020, n: 8}); G.box(-.646, .008, .014, .016, .018, BLACK, {x: s * .020}) } G.box(-.446, .012, .030, .018, .052, BLACK); G.prof([[-.660, .050], [-.660, .092], [-.668, .098], [-.676, .092], [-.680, .050]], .006, STEEL, {b: .001}); for (const s of [-1, 1]) G.box(.040, .096, .012, .022, .005, BLACK, {x: s * .008}); G.box(.040, .088, .016, .008, .024, BLACK);
    G.guard(-.066, -.012, .002, .036, .012); G.trigger(-.038, .002); G.prof([[.032, .004], [.036, -.020], [.054, -.082], [.046, -.092], [.012, -.090], [.006, -.074], [-.002, -.034], [-.016, .002]], .032, POLY, {b: .009, gloss: .12}); G.ribs(.012, .034, 5, -.076, -.026, .0328, DARK, -.010);
    G.prof([[.130, .054], [.130, .014], [.190, .010], [.330, -.060], [.352, -.062], [.356, .056], [.200, .062]], .040, POLY, {b: .010, gloss: .18}); G.prof([[.350, -.064], [.366, -.066], [.370, .056], [.354, .058]], .042, 0x141416, {b: .006, gloss: .05}); if (m & 4) foregrip(G, -.330, -.010);
    return {muzzle: -.782, y: .040, sight: .0985, port: [.026, .034, -.040], left: m & 4 ? [-.003, -.050, -.330] : [-.004, -.010, -.320], mag: [-.060, -.10], slide: .07, act: 'charge', rack: [.050, .034, -.140], lid: [.062, -.148]}
  },
  launcher(G) {
    // A wide drum between a short fat barrel and a skeleton stock.
    const y = .062; G.prof([[.080, .024], [.090, .060], [.076, .096], [.030, .110], [.004, .110], [.004, .012], [.050, .010]], .040, 0x3a3d3a, {b: .007, gloss: .3}); G.box(-.056, .118, .180, .010, .018, BLACK); G.box(-.056, .006, .150, .012, .024, BLACK); G.prof([[-.126, .004], [-.126, .118], [-.142, .112], [-.146, .014]], .050, 0x3a3d3a, {b: .006, gloss: .3});
    G.part = 3; G.lathe([[-.120, .044], [-.114, .047], [-.006, .047], [0, .043]], y, OLIVE, {n: 20, gloss: .25}); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, b = i * PI / 2; G.lathe([[-.1215, .0165], [-.1195, .0165]], y + .026 * sin(a), 0xb58a2c, {x: .026 * cos(a), n: 12, gloss: .6}); G.lathe([[-.002, .0175], [.0015, .0175]], y + .026 * sin(a), BRASS, {x: .026 * cos(a), n: 12, gloss: .8}); G.box(-.060, y + .0455 * sin(b), .090, .010, .010, 0x343c26, {x: .0455 * cos(b), gloss: .1, b: .003}) } G.part = 0;
    G.lathe([[-.345, .0250], [-.340, .0270], [-.326, .0270], [-.322, .0245], [-.146, .0245]], y + .026, BLACK, {n: 18, gloss: .4}); G.tube(-.3465, -.344, y + .026, .0205, 0x050506, {n: 16, gloss: 0}); for (let i = 0; i < 4; i++) G.tube(-.190 - i * .034, -.182 - i * .034, y + .026, .0262, 0x26282b, {n: 18, gloss: .2});
    G.prof([[-.170, .060], [-.176, .046], [-.186, -.030], [-.206, -.034], [-.216, -.026], [-.214, .046], [-.220, .062]], .030, POLY, {b: .008, gloss: .12}); G.ribs(-.206, -.190, 4, -.022, .036, .0306, DARK);
    G.prof([[-.140, .122], [-.150, .160], [-.158, .160], [-.160, .122]], .004, STEEL, {b: .001}); for (const s of [-1, 1]) G.box(.010, .140, .008, .034, .004, STEEL, {x: s * .010}); G.box(.010, .126, .012, .008, .026, BLACK);
    G.guard(-.060, -.010, .008, .038, .012); G.trigger(-.034, .008); G.prof([[.030, .014], [.034, -.012], [.052, -.076], [.044, -.086], [.010, -.084], [.004, -.068], [-.004, -.028], [-.016, .010]], .032, POLY, {b: .009, gloss: .12}); G.ribs(.010, .032, 5, -.070, -.020, .0326, DARK, -.010);
    G.bar([[.084, .080], [.290, .066]], .014, .014, STEEL); G.bar([[.080, .040], [.200, .020], [.290, -.030]], .012, .012, STEEL); G.prof([[.286, .080], [.304, .082], [.312, -.044], [.292, -.046]], .040, 0x141416, {b: .007, gloss: .05});
    return {muzzle: -.347, y: y + .026, sight: .150, port: null, left: [-.002, .010, -.196], mag: [-.060, .040], act: 'drum', axis: y}
  },
  molotov(G) {
    // A beer bottle, half full, with a burning rag in its neck.
    G.lathe([[-.090, .026], [-.086, .031], [.010, .031], [.034, .024], [.056, .0125], [.086, .0115], [.088, .0140], [.096, .0140]], 0, 0x3e6a3a, {axis: 'y', n: 16, gloss: 1}); G.lathe([[-.060, .0316], [-.006, .0316]], 0, 0xd8c79a, {axis: 'y', n: 16, gloss: .05}); G.lathe([[-.044, .0319], [-.022, .0319]], 0, 0xa8321c, {axis: 'y', n: 16, gloss: .05});
    G.lathe([[.094, .0100], [.108, .0130], [.122, .0085], [.130, .0020]], 0, 0xcabfa6, {axis: 'y', n: 9, gloss: 0}); G.prof([[-.010, .100], [.004, .104], [.018, .074], [.010, .050], [.004, .070]], .012, 0xb8ab90, {b: .002, gloss: 0, x: .010}); G.lathe([[.116, .0100], [.134, .0135], [.158, .0075], [.180, .0010]], 0, 0xffa62a, {axis: 'y', n: 7, gloss: 0});
    return {muzzle: -.04, y: .150, sight: .05, port: null, left: null}
  },
  smoke(G) {
    G.lathe([[-.074, .026], [-.070, .0285], [.022, .0285], [.028, .024], [.034, .014]], 0, 0x8f9a92, {axis: 'y', n: 18, gloss: .3}); for (const [a, b, c] of [[.004, .012, 0xe6e2d4], [-.058, -.052, 0xe6e2d4]]) G.lathe([[a, .0290], [b, .0290]], 0, c, {axis: 'y', n: 18, gloss: .1}); for (let i = 0; i < 6; i++) { const a = i * PI / 3; G.lathe([[.0285, .0032], [.0300, .0032]], 0, 0x08090a, {axis: 'y', x: .018 * cos(a), z: .018 * sin(a), n: 7, gloss: 0}) }
    G.lathe([[.030, .011], [.052, .011], [.056, .008]], 0, WORN, {axis: 'y', n: 10, gloss: .7}); G.bar([[-.004, .055], [.018, .056], [.032, .036], [.036, -.040]], .003, .011, WORN, {gloss: .8}); const R = .011; for (let i = 0; i < 10; i++) { const a = i * PI / 5, b = a + PI / 5; G.bar([[-.024 + R * cos(a), .046 + R * sin(a)], [-.024 + R * cos(b), .046 + R * sin(b)]], .0022, .0022, WORN, {gloss: .8}) }
    return {muzzle: -.04, y: 0, sight: .05, port: null, left: null}
  },
  shock(G) {
    // Blunt plastic body in yellow and black, two darts behind a square mouth.
    const Y = 0xd8a818; G.prof([[.040, .034], [.044, .058], [.032, .072], [-.092, .072], [-.108, .062], [-.108, .030], [-.030, .022]], .036, Y, {b: .008, gloss: .3}); G.box(-.030, .073, .096, .006, .020, BLACK); for (const s of [-1, 1]) { G.prof([[.022, .040], [.018, .056], [-.066, .058], [-.080, .040]], .002, BLACK, {x: s * .0178, b: .0006}); G.bar([[-.024, .056], [-.034, .048], [-.026, .049], [-.036, .041]], .0028, .001, Y, {x: s * .0192, b: .0002}) }
    G.part = 2; G.prof([[-.106, .066], [-.106, .030], [-.142, .034], [-.146, .040], [-.146, .060], [-.142, .065]], .034, BLACK, {b: .005, gloss: .2}); for (const s of [-1, 1]) { G.box(-.1465, .048, .003, .016, .010, 0x7d838a, {x: s * .0082, gloss: .8}); G.lathe([[-.152, .0008], [-.146, .0022]], .048, WORN, {x: s * .0082, n: 6, gloss: .9}) } G.part = 0;
    G.box(.0405, .052, .003, .012, .018, 0x2f8f4a, {gloss: .9}); G.box(-.066, .020, .040, .012, .018, BLACK); G.guard(-.074, -.022, .024, .040, .012, BLACK); G.trigger(-.044, .022);
    G.prof([[.040, .036], [.032, .020], [.040, -.024], [.052, -.074], [.046, -.084], [.004, -.084], [-.002, -.064], [-.010, -.040], [-.012, -.018], [-.022, .026]], .031, BLACK, {b: .008, gloss: .12}); G.ribs(.004, .030, 6, -.068, -.014, .0316, DARK, -.006); for (const s of [-1, 1]) G.box(.026, .078, .008, .008, .005, BLACK, {x: s * .007}); G.box(-.070, .078, .006, .007, .004, Y);
    return {muzzle: -.150, y: .048, sight: .0805, port: null, left: [-.012, -.026, .008], mag: [-.124, .034], act: 'slide', slide: 0}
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
    uniforms: {...sunUniforms, lens: {value: 1}, ...(first ? {parts: {value: [0, 1, 2, 3].map(() => new THREE.Matrix4())}} : {})}, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute float gloss; uniform float lens; ${first ? 'attribute float part; uniform mat4 parts[4];' : ''} varying vec3 vN,vWorld,vCol; varying float vGloss; ${first ? 'varying vec3 vEye;' : ''}
      void main(){
        vec4 at=vec4(position,1.); vec3 m=normal;
        ${first ? 'if(part>.5){ mat4 own=parts[int(part+.5)]; at=own*at; m=mat3(own)*m; }' : ''}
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
