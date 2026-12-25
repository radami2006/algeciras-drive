import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, floor, hypot, key, max, min, nearest, routes, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, box, cells, cylinder, disc, pick, polygon, quad, tri } from '../scene/world.js';
import { leafQuad, shrub, spray, stem } from '../scene/vegetation.js';
import { terrace } from '../scene/barrios.js';
import { front, frontTint } from '../scene/facades.js';
import { arcFace, localFrame } from '../scene/landmarks.js';
import { parked, parkingColors, zebra } from '../scene/streets.js';
import { laneInk, roadWidth } from '../scene/markings.js';
import { foliageTint, streetPoint } from './paseo.js';
register({ get reconquista() { return reconquista } });

// Plaza de la Constitución and the heart of La Reconquista: the two traffic
// islands, the 1977 stainless steel sculpture by Luis Alberto Arata (eleven
// triangular sheets in an ascending spiral, donated by Acerinox), the national
// flag mast, the LA RECONQUISTA letters, the Palacio de Justicia (Plaza de la
// Constitución s/n), the Parroquia de San Antonio de Padua, the Pabellón Juan
// Arrabal and the CEIP Santa Teresa de Jesús, the Centro Cívico La Reconquista
// arcade with Farmacia La Reconquista and the Parking Magallanes ramp, the
// Monte Cassino hall and the brick residential towers around them.
// Footprints come from the cadastre and OpenStreetMap (church way 271753330,
// court way 267024387, pavilion way 1348680278, islands ways 695821552 and
// 1318754977, sculpture node 13135918582, flagpole node 10608986307, pharmacy
// node 10146531951, Monte Cassino node 13135918583, kiosk node 2725364342).
// Massing, colours and signs follow press and public photographs and the IGN
// orthophoto, used only as references. No photograph or texture is included.
const reconquista = (() => {
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }

  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const G = (x, z) => elevation(x, z);

  // The streets of the section. Príncipe de España continues as principe.js
  // west of x = -1135 and Fuerzas Armadas as fuerzasarmadas.js south of
  // z = -780. Only scenery inside this box is replaced.
  const inside = (x, z) => x > -1137 && x < -933 && z > -1013 && z < -780;

  // ----------------------------------------------------- footprints --
  const find = (a, b) => buildings.find(([, p]) => abs(p[0] - a) < .05 && abs(p[1] - b) < .05)?.[1];
  const ring = p => {
    const r = [];
    for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]);
    return r
  };
  const FOOT = {
    court: find(-1034.2, -828.6), courtHut: find(-1031.4, -818),
    pavilion: find(-1034.3, -942.9), pavilionAnnex: find(-1032.8, -942.7),
    church: find(-1041.7, -923.2),
    towerWest: find(-1101.9, -896), towerNorth: find(-977.2, -929), towerSouth: find(-1030.6, -798.9),
    podium: find(-915.2, -934.9), civic: find(-952.6, -908.4), stair: find(-944.9, -898.5),
    cassino: find(-962.3, -864.1), cassinoLow: find(-959.3, -832.5), cassinoHut: find(-951.3, -835.7),
    schoolA: find(-1107, -1003.8), schoolB: find(-1118.4, -988.7), schoolC: find(-1053.6, -999.2)
  };
  const replacedSet = new Set(Object.values(FOOT).filter(Boolean));
  // Residential slabs around the square are faced in exposed brick.
  const brickSet = new Map();
  for (const [a, b, c] of [[-973.8, -799.7, 3], [-980.5, -817.1, 5], [-1053.3, -792.5, 3], [-1126.6, -802.2, 5],
      [-1117, -797.8, 3], [-1008.6, -978, 5], [-950.3, -938.5, 3], [-957.8, -956.6, 5]]) {
    const p = find(a, b);
    if (p) brickSet.set(p, c)
  }
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (replacedSet.has(p)) return;
    const tone = brickSet.get(p);
    if (tone === undefined) return cadastral(h, p, detail, style);
    // The first draw picks the palette. Facades 3 and 5 are brick.
    const shared = hub.rand;
    let first = true;
    hub.rand = () => first ? (first = false, (tone + .5) / 8) : shared();
    try {
      cadastral(h, p, detail, style)
    } finally {
      hub.rand = shared
    }
  };

  // Generic street trees and park groves are replanted below.
  let planting = false;
  const groveBase = hub.grove, palmBase = hub.palm;
  hub.grove = (x, z, small, y, detail) => {
    if (!planting && inside(x, z)) return;
    return groveBase(x, z, small, y, detail)
  };
  hub.palm = (x, z, h) => {
    if (!planting && inside(x, z)) return;
    return palmBase(x, z, h)
  };
  function plant(x, z, fn) {
    add(x, z, detail => {
      planting = true;
      try {
        fn(detail)
      } finally {
        planting = false
      }
    })
  }

  // ------------------------------------------------------ geometry --
  function area(r) {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length];
      s += a * d - c * b
    }
    return s / 2
  }

  // Each edge of a ring with its outward normal, in the convention of building().
  function edges(r) {
    const n = Math.sign(area(r)), out = [];
    for (let i = 0; i < r.length; i++) {
      const [x, z] = r[i], [X, Z] = r[(i + 1) % r.length], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d, nx = v * n, nz = -u * n;
      out.push({
        i, x, z, X, Z, d, u, v, nx, nz, flip: n > 0,
        light: .8 + .24 * (nx + .65 * nz),
        pt: (t, y, r = 0) => [x + u * t + nx * r, y, z + v * t + nz * r]
      })
    }
    return out
  }

  function inset(r, d) {
    const s = Math.sign(area(r)), out = [];
    for (let i = 0; i < r.length; i++) {
      const p = r[(i + r.length - 1) % r.length], c = r[i], q = r[(i + 1) % r.length];
      const n = (a, b) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l * s]
      };
      const a = n(p, c), b = n(c, q), m = [a[0] + b[0], a[1] + b[1]];
      const k = d / max(.35, (m[0] * a[0] + m[1] * a[1]));
      out.push([c[0] + m[0] * k, c[1] + m[1] * k])
    }
    return out
  }

  function flat(r, y, color) {
    terrace(r.flat(), y, color)
  }

  // A facade panel from the shared atlas with a per-channel tint.
  function panel(a, b, c, d, cell, cols, rows, light, reverse, rgb) {
    const start = frontTint.length;
    front(a, b, c, d, cell, cols, rows, light, reverse);
    if (rgb)
      for (let j = start; j < frontTint.length; j += 3) {
        frontTint[j] *= rgb[0];
        frontTint[j + 1] *= rgb[1];
        frontTint[j + 2] *= rgb[2]
      }
  }

  // Vertical quad along an edge between two distances, at an offset.
  function face(e, t0, t1, y0, y1, color, out = 0, f = 1) {
    quad(e.pt(t0, y0, out), e.pt(t1, y0, out), e.pt(t1, y1, out), e.pt(t0, y1, out), color, e.light * f)
  }

  // A foundation that meets the sloping ground under a wall.
  function footing(e, t0, t1, top, color, out = .02) {
    const n = max(1, Math.ceil((t1 - t0) / 4));
    for (let k = 0; k < n; k++) {
      const a = t0 + (t1 - t0) * k / n, b = t0 + (t1 - t0) * (k + 1) / n;
      const ga = G(...e.pt(a, 0, out + .3).filter((_, i) => i !== 1)) - .5,
        gb = G(...e.pt(b, 0, out + .3).filter((_, i) => i !== 1)) - .5;
      if (min(ga, gb) >= top) continue;
      quad(e.pt(a, min(ga, top), out), e.pt(b, min(gb, top), out), e.pt(b, top, out), e.pt(a, top, out), color,
        e.light)
    }
  }
  const ground2 = p => G(p[0], p[2]);

  // A ledge projecting from a wall (slab edge, coping or sill).
  function ledge(e, t0, t1, y, h, depth, color) {
    face(e, t0, t1, y, y + h, color, depth, 1.04);
    quad(e.pt(t0, y + h, 0), e.pt(t1, y + h, 0), e.pt(t1, y + h, depth), e.pt(t0, y + h, depth), color, 1.12);
    quad(e.pt(t0, y, 0), e.pt(t1, y, 0), e.pt(t1, y, depth), e.pt(t0, y, depth), color, .62)
  }

  // A prism between two points in a local vertical plane. P maps (u, v, w)
  // to world coordinates, with w pointing out of the plane.
  function bar(P, u0, v0, u1, v1, thick, depth, color, f = 1) {
    const l = hypot(u1 - u0, v1 - v0) || 1, du = (u1 - u0) / l, dv = (v1 - v0) / l;
    const pu = -dv * thick / 2, pv = du * thick / 2, eu = du * thick / 2, ev = dv * thick / 2;
    const c = [[u0 - pu - eu, v0 - pv - ev], [u1 - pu + eu, v1 - pv + ev], [u1 + pu + eu, v1 + pv + ev],
      [u0 + pu - eu, v0 + pv - ev]];
    quad(P(...c[0], depth), P(...c[1], depth), P(...c[2], depth), P(...c[3], depth), color, f * 1.06);
    if (depth > .04)
      for (let i = 0; i < 4; i++) {
        const a = c[i], b = c[(i + 1) % 4];
        quad(P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], depth), P(a[0], a[1], depth), color,
          f * [.78, 1.12, .7, .92][i])
      }
  }

  // Block capitals for signs and the freestanding letters, in a unit cell.
  const FONT = {
    A: [[0, 0, 0, .8], [0, .8, .2, 1], [.2, 1, .8, 1], [.8, 1, 1, .8], [1, .8, 1, 0], [0, .48, 1, .48]],
    B: [[0, 0, 0, 1], [0, 1, .78, 1], [.78, 1, .9, .88], [.9, .88, .9, .6], [.9, .6, .76, .5], [0, .5, .8, .5],
      [.8, .5, 1, .38], [1, .38, 1, .12], [1, .12, .85, 0], [.85, 0, 0, 0]],
    C: [[1, 1, .2, 1], [.2, 1, 0, .8], [0, .8, 0, .2], [0, .2, .2, 0], [.2, 0, 1, 0]],
    D: [[0, 0, 0, 1], [0, 1, .7, 1], [.7, 1, 1, .7], [1, .7, 1, .3], [1, .3, .7, 0], [.7, 0, 0, 0]],
    E: [[1, 1, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0], [0, .5, .78, .5]],
    F: [[1, 1, 0, 1], [0, 1, 0, 0], [0, .5, .78, .5]],
    G: [[1, .85, .85, 1], [.85, 1, .2, 1], [.2, 1, 0, .8], [0, .8, 0, .2], [0, .2, .2, 0], [.2, 0, 1, 0],
      [1, 0, 1, .45], [1, .45, .55, .45]],
    I: [[.5, 0, .5, 1]],
    J: [[1, 1, 1, .15], [1, .15, .85, 0], [.85, 0, .15, 0], [.15, 0, 0, .15], [0, .15, 0, .3]],
    K: [[0, 0, 0, 1], [0, .45, 1, 1], [.32, .62, 1, 0]],
    L: [[0, 1, 0, 0], [0, 0, 1, 0]],
    M: [[0, 0, 0, 1], [0, 1, .5, .42], [.5, .42, 1, 1], [1, 1, 1, 0]],
    N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
    O: [[.2, 0, 0, .2], [0, .2, 0, .8], [0, .8, .2, 1], [.2, 1, .8, 1], [.8, 1, 1, .8], [1, .8, 1, .2],
      [1, .2, .8, 0], [.8, 0, .2, 0]],
    P: [[0, 0, 0, 1], [0, 1, .85, 1], [.85, 1, 1, .85], [1, .85, 1, .6], [1, .6, .85, .45], [.85, .45, 0, .45]],
    Q: [[.2, 0, 0, .2], [0, .2, 0, .8], [0, .8, .2, 1], [.2, 1, .8, 1], [.8, 1, 1, .8], [1, .8, 1, .2],
      [1, .2, .8, 0], [.8, 0, .2, 0], [.6, .25, 1.05, -.12]],
    R: [[0, 0, 0, 1], [0, 1, .85, 1], [.85, 1, 1, .85], [1, .85, 1, .6], [1, .6, .85, .45], [.85, .45, 0, .45],
      [.45, .45, 1, 0]],
    S: [[1, .9, .9, 1], [.9, 1, .1, 1], [.1, 1, 0, .9], [0, .9, 0, .6], [0, .6, .1, .5], [.1, .5, .9, .5],
      [.9, .5, 1, .4], [1, .4, 1, .1], [1, .1, .9, 0], [.9, 0, 0, 0]],
    T: [[0, 1, 1, 1], [.5, 1, .5, 0]],
    U: [[0, 1, 0, .2], [0, .2, .2, 0], [.2, 0, .8, 0], [.8, 0, 1, .2], [1, .2, 1, 1]],
    Ó: [[.2, 0, 0, .2], [0, .2, 0, .8], [0, .8, .2, 1], [.2, 1, .8, 1], [.8, 1, 1, .8], [1, .8, 1, .2],
      [1, .2, .8, 0], [.8, 0, .2, 0], [.42, 1.16, .66, 1.32]],
    Í: [[.5, 0, .5, 1], [.4, 1.16, .64, 1.32]]
  };
  const glyphWidth = ch => ch === ' ' ? .55 : ch === 'I' || ch === 'Í' ? .32 : 1;

  // Writes str centred on u = 0 with capitals of height size. P as in bar().
  function lettering(P, str, size, thick, depth, color, f = 1) {
    const gap = .36, width = [...str].reduce((s, ch) => s + glyphWidth(ch) + gap, -gap) * size * .72;
    let u = -width / 2;
    for (const ch of str) {
      const w = glyphWidth(ch) * size * .72, strokes = FONT[ch];
      if (strokes)
        for (const [a, b, c, d] of strokes) {
          const shift = ch === 'I' || ch === 'Í' ? -.34 * size * .72 : 0;
          bar(P, u + shift + a * size * .72, b * size, u + shift + c * size * .72, d * size, thick, depth, color, f)
        }
      u += w + gap * size * .72
    }
    return width
  }

  // A sign plane on an edge: u along the edge from t, v up from y.
  const onEdge = (e, t, y, out) => (u, v, w) => e.pt(t + u, y + v, out + w);

  function signBoard(e, t, y, w, h, out, color, text, ink, size) {
    const P = onEdge(e, t, y, out);
    quad(P(-w / 2, 0, 0), P(w / 2, 0, 0), P(w / 2, h, 0), P(-w / 2, h, 0), color, e.light);
    for (const s of [-1, 1]) quad(P(s * w / 2, 0, -out + .01), P(s * w / 2, 0, 0), P(s * w / 2, h, 0),
      P(s * w / 2, h, -out + .01), color, e.light * .8);
    if (text) lettering((u, v, d) => P(u, v + (h - size) / 2, d), text, size, size * .15, .02, ink, 1.15)
  }

  // ------------------------------------------------------- furniture --
  function lamp(x, z, a, h = 9.2, detail = true) {
    const g = G(x, z);
    cylinder(x, z, g - .2, .11, .9, 0x6d7270, 8);
    cylinder(x, z, g + .7, .075, h - .7, 0x8a908e, 7);
    if (!detail) return;
    const ux = sin(a), uz = -cos(a);
    // Curved bracket and flat LED luminaire over the carriageway.
    box(x + ux * .55, g + h - .08, z + uz * .55, .06, .06, 1.15, 0x8a908e, a + PI / 2);
    box(x + ux * 1.22, g + h - .17, z + uz * 1.22, .34, .13, .72, 0x5b6062, a + PI / 2);
    box(x + ux * 1.22, g + h - .19, z + uz * 1.22, .26, .02, .56, 0xf2efd8, a + PI / 2)
  }

  function bin(x, z, detail) {
    if (!detail) return;
    const g = G(x, z);
    cylinder(x, z, g, .025, .95, 0x3c4442, 5);
    box(x, g + .45, z + .12, .42, .52, .34, 0x4f6a55);
    box(x, g + .97, z + .12, .44, .04, .36, 0x3f5546)
  }

  // White precast benches in front of the court, as in its photographs.
  function block(x, z, a, l = 2) {
    box(x, G(x, z) - .1, z, l, .55, .52, 0xe8e6df, a)
  }

  function bench(x, z, a) {
    localFrame(x, z, a, () => {
      const g = G(x, z);
      for (const u of [-.8, .8]) box(u, g, 0, .08, .44, .5, 0x2f3533);
      for (let j = 0; j < 4; j++) box(0, g + .42, -.2 + j * .13, 1.9, .05, .1, 0x8c5a3a);
      for (let j = 0; j < 2; j++) box(0, g + .58 + j * .15, -.27, 1.9, .1, .05, 0x7e5034)
    })
  }

  // Wheelie bins of the municipal collection: rest, packaging, paper, glass.
  function containers(x, z, a) {
    const kinds = [0x6b716c, 0x6b716c, 0xe1b524, 0x2f5f9e, 0x3d7a43];
    localFrame(x, z, a, () => {
      kinds.forEach((c, i) => {
        const u = (i - 2) * 1.72, g = G(x + u * cos(a), z + u * sin(a));
        if (i === 4) {
          cylinder(u, 0, g, .72, 1.4, c, 10);
          disc(u, g + 1.4, 0, .5, .5, 0x335f38, 10);
          return
        }
        box(u, g, 0, 1.55, 1.15, 1.1, c);
        box(u, g + 1.15, -.05, 1.6, .18, 1.2, i < 2 ? 0x585e5a : c);
        box(u, g + .82, .57, 1.2, .08, .04, 0x2a2d2c)
      })
    })
  }

  function roundSign(x, z, a, kind, h = 2.1) {
    const g = G(x, z);
    localFrame(x, z, a, () => {
      cylinder(0, 0, g, .04, h + .3, 0x8c9190, 6);
      if (kind === 'ahead') {
        arcFace(0, g + h, .05, .34, 0xf2f2ec);
        arcFace(0, g + h, .06, .31, 0x1d5fa8);
        // A white arrow turning right: obligatory direction around the islands.
        tri([-.15, g + h - .18, .075], [-.03, g + h - .18, .075], [-.03, g + h + .02, .075], 0xf6f5ee);
        tri([-.15, g + h - .18, .075], [-.03, g + h + .02, .075], [-.15, g + h + .02, .075], 0xf6f5ee);
        tri([-.15, g + h - .02, .075], [.06, g + h - .02, .075], [.06, g + h + .1, .075], 0xf6f5ee);
        tri([-.15, g + h - .02, .075], [.06, g + h + .1, .075], [-.15, g + h + .1, .075], 0xf6f5ee);
        tri([.06, g + h - .1, .075], [.2, g + h + .04, .075], [.06, g + h + .18, .075], 0xf6f5ee)
      } else if (kind === 'crossing') {
        box(0, g + h - .32, .05, .62, .62, .03, 0x1d5fa8);
        box(0, g + h - .26, .07, .46, .46, .02, 0xf5f4ee);
        tri([-.17, g + h - .22, .09], [.17, g + h - .22, .09], [0, g + h + .09, .09], 0x22201d);
        box(.03, g + h - .17, .085, .05, .2, .01, 0xf5f4ee)
      } else if (kind === 'parking') {
        box(0, g + h - .32, .05, .6, .6, .03, 0x1d5fa8);
        lettering((u, v, w) => [u, g + h - .25 + v, .07 + w], 'P', .44, .09, .015, 0xf6f5ee)
      }
    })
  }

  function kiosk(x, z, a) {
    localFrame(x, z, a, () => {
      const g = G(x, z);
      box(0, g - .3, 0, 2.3, .45, 2.1, 0x8c8a84);
      box(0, g + .15, 0, 2.2, 2.25, 2, 0x2f6b4f);
      box(0, g + .95, 1.01, 1.8, 1.05, .02, 0xe9e6d6);
      box(0, g + 2.4, 0, 2.6, .22, 2.4, 0xeceae2);
      box(0, g + 2.62, 0, 2.2, .14, 2, 0x2f6b4f)
    })
  }

  // ------------------------------------------------------------ trees --
  function limb(a, b, r, R, tint, n = 6) {
    const p = (i, t) => {
      const ang = 2 * PI * i / n, w = r + (R - r) * t;
      return [a[0] + (b[0] - a[0]) * t + w * cos(ang), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + w * sin(ang)]
    };
    for (let i = 0; i < n; i++) leafQuad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), 5, tint, 0, 1, i / n, (i + 1) / n)
  }

  function cluster(x, y, z, r, type, light, rnd, n) {
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = r * .38 * rnd();
      const w = r * (.8 + .35 * rnd()), h = r * (1.3 + .35 * rnd());
      spray(x + cos(a) * d, y - h * .52 + (rnd() - .5) * r * .4, z + sin(a) * d, w, h, a + PI / 2, type,
        light * (.82 + .3 * rnd()), (rnd() - .5) * r * .7)
    }
  }

  // A broad tree in coordinates relative to the ground, for plant().
  function broadTree(x, z, h, spread, rnd, detail, type = 0, tint = .86, color = null) {
    const dense = detail && !low, first = frontTint.length;
    const lean = rnd() * 6.28, forkY = h * .33;
    const fork = [x + cos(lean) * .3, forkY, z + sin(lean) * .3];
    limb([x, -.45, z], fork, .34 * h / 10, .27 * h / 10, 1.25, dense ? 8 : 5);
    const limbs = dense ? 6 : 4, crown = spread * .62;
    for (let i = 0; i < limbs; i++) {
      const a = lean + i * 2 * PI / limbs + (rnd() - .5) * .7;
      const reach = spread * (.5 + .4 * rnd()), top = forkY + (h - forkY) * (.55 + .35 * rnd());
      const end = [x + cos(a) * reach, top, z + sin(a) * reach];
      limb(fork, end, .16 * h / 10, .05, 1.2, dense ? 5 : 3);
      cluster(...end, crown, type, tint, rnd, dense ? 4 : 2)
    }
    cluster(fork[0], h - crown * .3, fork[2], crown * 1.15, type, tint * 1.08, rnd, dense ? 4 : 2);
    if (color) foliageTint(first, ...color)
  }

  // Canary Island date palm: a thick trunk and a dense, arching crown.
  function canaryPalm(x, z, h, rnd, detail) {
    const q = Math.sqrt(h / 6), lean = rnd() * 6.28;
    const X = x + .15 * cos(lean), Z = z + .15 * sin(lean);
    stem(x, -.3, z, X, h, Z, .45 * q, .4 * q, 4, low ? 7 : 11);
    stem(X, h - .6, Z, X, h + .35, Z, .42 * q, .52 * q, 4, 8);
    const count = detail && !low ? 46 : 22, steps = low ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + lean, tier = i / count, u = cos(angle), v = sin(angle);
      const r = (2.4 + 1.5 * sin(tier * PI) + .3 * cos(i * 13.4)) * q;
      const rise = (tier * 4.6 - 2.9) * q;
      const point = (t, s) => {
        const w = s * (.55 + .3 * sin(t * PI)) * q, d = r * t;
        return [X + d * u - w * v, h + .2 + rise * t + 3.2 * q * t * (1 - t), Z + d * v + w * u]
      };
      for (let j = 0; j < steps; j++)
        leafQuad(point(j / steps, -1), point(j / steps, 1), point((j + 1) / steps, 1), point((j + 1) / steps, -1),
          i < 3 ? 10 : 6, .58 + tier * .7, j / steps, (j + 1) / steps)
    }
  }

  // Tall date palms (Phoenix dactylifera) in front of the court.
  function datePalm(x, z, h, rnd, detail) {
    const lean = rnd() * 6.28, X = x + .5 * cos(lean), Z = z + .5 * sin(lean);
    stem(x, -.3, z, X, h, Z, .26, .21, 4, low ? 6 : 9);
    stem(X, h - .5, Z, X, h + .25, Z, .24, .36, 4, 7);
    const count = detail && !low ? 30 : 16, steps = low ? 3 : 5;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996 + lean, tier = i / count, u = cos(angle), v = sin(angle);
      const r = 2.3 + 1.2 * sin(tier * PI), rise = tier * 4 - 2.6;
      const point = (t, s) => {
        const w = s * (.36 + .2 * sin(t * PI)), d = r * t;
        return [X + d * u - w * v, h + .1 + rise * t + 2.4 * t * (1 - t), Z + d * v + w * u]
      };
      for (let j = 0; j < steps; j++)
        leafQuad(point(j / steps, -1), point(j / steps, 1), point((j + 1) / steps, 1), point((j + 1) / steps, -1),
          i < 2 ? 10 : 6, .6 + tier * .62, j / steps, (j + 1) / steps)
    }
  }

  // Oleander and pittosporum masses on the islands and in the gardens.
  function hedge(x, z, r, h, detail, tint = null) {
    const first = frontTint.length;
    shrub(x, -.15, z, r, h, detail);
    if (tint) foliageTint(first, ...tint)
  }

  // ======================================================== the square ==
  // Two islands at the meeting of Fray Bartolomé, Príncipe de España and
  // Fuerzas Armadas. The west one carries the sculpture, the national flag and
  // the letters; the east one a large Canary palm among oleanders.
  const WEST = ring(areas.find(([k, p]) => k === 'grass' && abs(p[0] + 1025.9) < .05 && abs(p[1] + 860.4) < .05)?.[1] ||
    [-1025.9, -860.4, -1034.6, -866.5, -1031.9, -868.9, -1020, -872.9, -1017.6, -871.1, -1020.8, -862, -1023.5, -860.5]);
  const EAST = ring(areas.find(([k, p]) => k === 'park' && abs(p[0] + 1002.7) < .05 && abs(p[1] + 874.4) < .05)?.[1] ||
    [-1002.7, -874.4, -999.2, -871.6, -999.2, -867.1, -1004.7, -857.9, -1009.7, -856.9, -1012.6, -861.8, -1010.5, -867.3,
      -1006.4, -873.3]);
  // Smooth outlines for the kerbs.
  function rounded(r, steps = 4) {
    let pts = r;
    for (let k = 0; k < 2; k++) {
      const next = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        next.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75])
      }
      pts = next
    }
    return pts
  }
  const WEST_KERB = rounded(WEST), EAST_KERB = rounded(EAST);
  const centroid = r => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
  const [wx, wz] = centroid(WEST), [ex, ez] = centroid(EAST);
  const SCULPTURE = [-1024.2, -865.9], FLAG = [-1021.6, -868.8];

  function kerbRing(r, detail) {
    const n = r.length;
    for (let i = 0; i < n; i++) {
      const a = r[i], b = r[(i + 1) % n];
      const ga = G(...a), gb = G(...b);
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l * .14, nz = -(b[0] - a[0]) / l * .14;
      const s = Math.sign(area(r));
      const ox = nx * s, oz = nz * s;
      // Outer face, top and an inner lip of the granite kerb.
      quad([a[0] + ox, ga - .05, a[1] + oz], [b[0] + ox, gb - .05, b[1] + oz], [b[0] + ox, gb + .16, b[1] + oz],
        [a[0] + ox, ga + .16, a[1] + oz], 0xd2cfc6, .92);
      quad([a[0] + ox, ga + .16, a[1] + oz], [b[0] + ox, gb + .16, b[1] + oz], [b[0] - ox, gb + .16, b[1] - oz],
        [a[0] - ox, ga + .16, a[1] - oz], 0xe2dfd6, 1.08);
      if (detail) quad([a[0] - ox, ga + .16, a[1] - oz], [b[0] - ox, gb + .16, b[1] - oz], [b[0] - ox, gb + .1, b[1] - oz],
        [a[0] - ox, ga + .1, a[1] - oz], 0xb9b5aa, .8)
    }
    // A raised bed of soil and lawn inside the kerb.
    const bed = inset(r, .14);
    const tris = T.ShapeUtils.triangulateShape(bed.map(([x, z]) => new T.Vector2(x, z)), []);
    for (const [i, j, k] of tris) {
      const p = [bed[i], bed[j], bed[k]].map(([x, z]) => [x, G(x, z) + .12, z]);
      tri(p[0], p[1], p[2], 0x5f7d3c, .96)
    }
  }

  // Luis Alberto Arata, 1977: eleven folded triangular stainless sheets in an
  // ascending spiral beside a tall blade, on a dark stone plinth.
  function sculpture(detail) {
    const [cx, cz] = SCULPTURE, g = G(cx, cz) + .12;
    const steel = 0xc7cdd0, a0 = .1;
    box(cx, g - .3, cz, 3.3, .75, 2.5, 0x3d3c3a, a0);
    box(cx, g + .45, cz, 3.4, .08, 2.6, 0x4c4a47, a0);
    const top = g + .53;
    const S = 1.3, W = (u, y, v) => [cx + S * (u * cos(a0) - v * sin(a0)), top + S * y, cz + S * (u * sin(a0) + v * cos(a0))];
    // The blade: a tall folded triangle rising from the west end of the base.
    const b0 = W(-1.25, 0, -.45), b1 = W(-.35, 0, .1), b2 = W(-.9, 0, .55), apex = W(-.75, 5.4, 0);
    tri(b0, b1, apex, steel, 1.18);
    tri(b1, b2, apex, steel, .78);
    tri(b2, b0, apex, steel, .95);
    // The fan: eleven sheets hinged on a rising spine and opening in a spiral
    // that curls back over the base like the flight of a cape.
    const spine = t => W(-.1 + .6 * t, .25 + 2.9 * t, .1 - .2 * t);
    const rim = t => {
      const ang = -1.1 + 4.3 * t, r = 1.05 + 1.75 * sin(PI * min(1, t * 1.15)) + .2 * t;
      return W(.4 + r * cos(ang), 1.05 + 3.9 * t - 1.1 * t * t, r * sin(ang) * .82)
    };
    for (let k = 0; k < 11; k++) {
      const t0 = k / 11, t1 = (k + 1) / 11, tm = (k + .5) / 11;
      const hinge = spine(tm), p0 = rim(t0), p1 = rim(t1);
      // Each sheet is folded once along its middle, so it catches the sun twice.
      const mid = rim(tm), lift = [mid[0], mid[1] + (k % 2 ? .28 : -.18), mid[2]];
      const shade = .82 + .3 * sin(k * 1.7) + (k % 2 ? .12 : 0);
      tri(hinge, p0, lift, steel, shade);
      tri(hinge, lift, p1, steel, shade * .86 + .1);
      if (detail) {
        // Bright edges where the sheets overlap.
        const e0 = [p0[0], p0[1] + .04, p0[2]];
        tri(p0, e0, lift, 0xf1f4f5, 1.1)
      }
    }
    // A stem joining the fan to the plinth.
    tri(W(-.35, 0, -.2), W(.35, 0, .25), spine(.12), steel, .9);
    tri(W(.35, 0, .25), W(.2, 0, -.4), spine(.12), steel, 1.12)
  }

  // A Spanish flag on a tall mast. The cloth ripples in fixed folds.
  function flag(detail) {
    const [x, z] = FLAG, g = G(x, z) + .12;
    cylinder(x, z, g - .1, .32, .5, 0x8b8f8c, 10);
    cylinder(x, z, g + .4, .14, 6, 0xe7e8e4, 9);
    cylinder(x, z, g + 6.4, .1, 12.4, 0xe7e8e4, 8);
    disc(x, g + 18.85, z, .14, .14, 0xd9c065, 8);
    if (!detail && low) return;
    const L = 6, H = 4, cols = detail && !low ? 10 : 5, top = g + 18.3, dir = 2.35;
    const ux = cos(dir), uz = sin(dir);
    const p = (s, t) => {
      const d = s * L, wave = .35 * s * sin(s * 5.2 + .7) + .08 * sin(t * 3);
      return [x + ux * d - uz * wave, top - t * H - s * .25, z + uz * d + ux * wave]
    };
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < 4; j++) {
        const color = j === 0 || j === 3 ? 0xc0172b : 0xf2be1a;
        const s0 = i / cols, s1 = (i + 1) / cols, t0 = j / 4, t1 = (j + 1) / 4;
        quad(p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1), color, .88 + .2 * cos(s0 * 5.2 + .7))
      }
  }

  // Freestanding white capitals on the lawn, facing the approach from
  // Fuerzas Armadas and the court.
  function letters(detail) {
    const a = WEST[2], b = WEST[3];
    const l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    const nx = uz * Math.sign(area(WEST)), nz = -ux * Math.sign(area(WEST));
    const mx = (a[0] + b[0]) / 2 - nx * 1.15, mz = (a[1] + b[1]) / 2 - nz * 1.15;
    const g = G(mx, mz) + .1;
    const P = (u, v, w) => [mx - ux * u + nx * (w - .06), g + v, mz - uz * u + nz * (w - .06)];
    box(mx, g - .05, mz, 10.6, .14, .42, 0xd8d6cf, atan2(uz, ux));
    lettering(P, 'LA RECONQUISTA', .78, .17, detail ? .14 : .1, 0xf7f7f2, 1.06)
  }

  // ===================================================== the court ==
  // Palacio de Justicia: white render on a grey stone base, small square
  // windows with cream blinds, and a two-storey portico on four pink granite
  // piers in front of a mauve recessed facade (photographs 2019-2024).
  function court(detail) {
    const r = ring(FOOT.court), E = edges(r);
    const north = E.reduce((a, b) => b.d > a.d && b.nz < 0 ? b : a);
    const F = 15.15, top = F + 13;
    const white = 0xeceae4, stone = 0x9b9890, pink = 0xb98f86, mauve = 0x9c8d97;
    for (const e of E) {
      const base = min(G(...[e.x, e.z]), G(e.X, e.Z));
      const isNorth = e === north;
      const low0 = min(F, base);
      // South and east faces drop to the lower yard: one more storey there.
      const rows = max(1, Math.round((top - 1.2 - max(low0 + .6, F - 4.2)) / 3.25));
      footing(e, 0, e.d, low0 + .9, stone);
      if (isNorth) {
        const c = e.d / 2, half = 9.2;
        // Plain wings either side of the portico.
        for (const [t0, t1] of [[0, c - half], [c + half, e.d]]) {
          face(e, t0, t1, F - .6, F + 1, stone);
          panel(e.pt(t0, F + 1), e.pt(t1, F + 1), e.pt(t1, top - 1), e.pt(t0, top - 1), 98,
            max(1, Math.round((t1 - t0) / 3.3)), 3, e.light, e.flip, [1.12, 1.12, 1.13]);
          face(e, t0, t1, top - 1, top, white)
        }
        // Upper floors over the portico.
        panel(e.pt(c - half, F + 7.6), e.pt(c + half, F + 7.6), e.pt(c + half, top - 1), e.pt(c - half, top - 1), 98,
          6, 1, e.light, e.flip, [1.12, 1.12, 1.13]);
        face(e, c - half, c + half, top - 1, top, white);
        face(e, c - half, c + half, F + 7.1, F + 7.6, white, .02, 1.02);
        quad(e.pt(c - half, F + 7.1, 0), e.pt(c + half, F + 7.1, 0), e.pt(c + half, F + 7.1, -4.6),
          e.pt(c - half, F + 7.1, -4.6), 0xd9d6ce, .7);
        // Recessed mauve wall with the glazed entrance and the flag balcony.
        face(e, c - half, c + half, F, F + 7.1, mauve, -4.6, .92);
        for (const s of [-1, 1]) {
          const t = c + s * half;
          quad(e.pt(t, F, 0), e.pt(t, F, -4.6), e.pt(t, F + 7.1, -4.6), e.pt(t, F + 7.1, 0), white, .84)
        }
        quad(e.pt(c - half, F + .02, 0), e.pt(c + half, F + .02, 0), e.pt(c + half, F + .02, -4.6),
          e.pt(c - half, F + .02, -4.6), 0xb3aca3, 1);
        if (detail) {
          panel(e.pt(c - 3.4, F + .05, -4.55), e.pt(c + 3.4, F + .05, -4.55), e.pt(c + 3.4, F + 3.3, -4.55),
            e.pt(c - 3.4, F + 3.3, -4.55), 50, 2, 1, e.light, e.flip);
          for (const s of [-1, 1]) panel(e.pt(c + s * 6.6 - 1.4, F + 4.1, -4.55), e.pt(c + s * 6.6 + 1.4, F + 4.1, -4.55),
            e.pt(c + s * 6.6 + 1.4, F + 6.4, -4.55), e.pt(c + s * 6.6 - 1.4, F + 6.4, -4.55), 98, 1, 1, e.light, e.flip);
          // Balcony with the flags of Spain, Andalucía and Europe.
          ledge(e, c - 2.6, c + 2.6, F + 3.9, .18, -3.2, 0xe9e6de);
          face(e, c - 2.6, c + 2.6, F + 4.08, F + 4.95, 0xece9e2, -3.25);
          const colors = [[0xc0172b, 0xf2be1a, 0xc0172b], [0x0a7a3c, 0xf5f5f0, 0x0a7a3c], [0x1d3f94, 0x1d3f94, 0x1d3f94]];
          colors.forEach((stripes, k) => {
            const t = c - 1.4 + k * 1.4, p0 = e.pt(t, F + 5, -3.4);
            cylinder(p0[0], p0[2], F + 4.95, .025, 2.6, 0xd8d8d2, 5);
            for (let j = 0; j < 3; j++) {
              const y = F + 7.4 - j * .3;
              quad(e.pt(t, y, -3.4), e.pt(t + .05, y, -2.5), e.pt(t + .05, y - .3, -2.5), e.pt(t, y - .3, -3.4), stripes[j], 1)
            }
          });
          // Name over the door.
          lettering(onEdge(e, c, F + 3.55, -4.5), 'PALACIO DE JUSTICIA', .26, .045, .02, 0x3d3a38, 1)
        }
        // Four piers in pink granite carry the upper floors.
        for (let k = 0; k < 4; k++) {
          const t = c - half + 1.4 + k * (2 * half - 2.8) / 3, p = e.pt(t, F, -.55);
          box(p[0], F - .1, p[2], .95, 7.2, .95, pink, atan2(e.v, e.u))
        }
      } else {
        face(e, 0, e.d, low0 - .3, low0 + .9, stone);
        const y0 = max(low0 + .9, F - 4.2);
        panel(e.pt(0, y0), e.pt(e.d, y0), e.pt(e.d, top - 1), e.pt(0, top - 1), e.d < 6 ? 109 : 98,
          max(1, Math.round(e.d / 3.3)), rows, e.light, e.flip, [1.12, 1.12, 1.13]);
        face(e, 0, e.d, top - 1, top, white)
      }
      // A thin coping and the shadow line under it.
      ledge(e, 0, e.d, top - .05, .18, .12, 0xf1efe9)
    }
    flat(r, top, 0x9c9a94);
    if (!detail) return;
    // The west half has a red waterproofed roof with a pyramid skylight.
    const west = r.map(([x, z]) => [x, z]).filter(([x]) => x < -1072);
    const cut = [[-1072, -839.6], [-1072, -812.3]];
    flat([...west.slice().sort((a, b) => a[1] - b[1]), ...cut.slice().reverse()].length > 3 ?
      [[-1114.1, -817.1], [-1107.4, -800], [-1072, -813.9], [-1072, -830.8]] : west, top + .03, 0xa3604c);
    const sky = [-1092, -817];
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + .37, b = a + PI / 2;
      tri([sky[0] + 3 * cos(a), top + .05, sky[1] + 3 * sin(a)], [sky[0] + 3 * cos(b), top + .05, sky[1] + 3 * sin(b)],
        [sky[0], top + 1.3, sky[1]], 0x8fa3ad, .8 + .2 * cos(a))
    }
    // Plant on the roof: condensers, a lift overrun and ducting.
    const rnd = generator(1212);
    for (let i = 0; i < 9; i++) {
      const t = .15 + .7 * rnd(), p = north.pt(north.d * t, 0, -6 - rnd() * 8);
      box(p[0], top, p[2], 1.4, .9, 1, 0xc9c8c2, atan2(north.v, north.u))
    }
    const lift = north.pt(north.d * .62, 0, -9);
    box(lift[0], top, lift[2], 3.2, 2.6, 2.6, 0xe1ded7, atan2(north.v, north.u));
    // Transformer hut in the garden.
    const hut = ring(FOOT.courtHut);
    for (const e of edges(hut)) {
      face(e, 0, e.d, G(e.x, e.z) - .4, G(e.x, e.z) + 2.6, 0xd6d2c8);
      ledge(e, 0, e.d, G(e.x, e.z) + 2.6, .12, .08, 0xb8b4aa)
    }
    flat(hut, G(...hut[0]) + 2.72, 0x8d8a84)
  }

  // ==================================================== the parish ==
  // Low hall in pale ochre brick with dark green fascias, a taller centre,
  // the parish name in green capitals and a steel cross on a mast in front.
  function church(detail) {
    const r = ring(FOOT.church), E = edges(r);
    const F = 16.15, eave = F + 4.6, brick = 0xd8bb8c;
    const front = E.find(e => abs(e.x + 1056.1) < .1 && abs(e.z + 896.3) < .1) || E[0];
    for (const e of E) {
      footing(e, 0, e.d, F, 0x8d8475);
      face(e, 0, e.d, F, eave, brick);
      if (detail) face(e, 0, e.d, F + .9, F + 1.05, 0xbf9f72, .02);
      // Dark green fascia with a pale soffit line.
      face(e, 0, e.d, eave, eave + .7, 0x2f4a3b, .14, .95);
      quad(e.pt(0, eave, 0), e.pt(e.d, eave, 0), e.pt(e.d, eave, .14), e.pt(0, eave, .14), 0xd7d2c3, .7);
      quad(e.pt(0, eave + .7, 0), e.pt(e.d, eave + .7, 0), e.pt(e.d, eave + .7, .14), e.pt(0, eave + .7, .14), 0x3d5a48, 1.1)
    }
    flat(r, eave + .65, 0x8f8f88);
    // Clerestory over the nave, lit by a band of glass under its fascia.
    const nave = [[-1054.8, -903.5], [-1043.4, -908.1], [-1048.8, -921.4], [-1060.2, -916.8]];
    const top = F + 7.4;
    for (const e of edges(nave)) {
      face(e, 0, e.d, eave + .6, top - .7, brick);
      if (detail) face(e, .4, e.d - .4, top - 1.5, top - .75, 0x5d7f8e, .03, 1.1);
      face(e, 0, e.d, top - .7, top, 0x2f4a3b, .12, .95);
      quad(e.pt(0, top, 0), e.pt(e.d, top, 0), e.pt(e.d, top, .12), e.pt(0, top, .12), 0x3d5a48, 1.1)
    }
    flat(nave, top - .05, 0x8a8a83);
    if (!detail) return;
    // Main front: timber doors, carriage lamps and the name of the parish.
    const c = front.d / 2;
    panel(front.pt(c - 2.2, F, .04), front.pt(c + 2.2, F, .04), front.pt(c + 2.2, F + 3, .04), front.pt(c - 2.2, F + 3, .04),
      18, 2, 1, front.light, front.flip, [.62, .5, .42]);
    face(front, c - 2.4, c + 2.4, F + 3, F + 3.15, 0xd5cbb4, .1);
    const P = onEdge(front, c + .6, eave - 2.05, .05);
    lettering((u, v, w) => P(u, v + 1.12, w), 'PARROQUIA', .36, .07, .04, 0x2f5a3d);
    lettering((u, v, w) => P(u, v + .58, w), 'SAN ANTONIO', .36, .07, .04, 0x2f5a3d);
    lettering(P, 'DE PADUA', .36, .07, .04, 0x2f5a3d);
    for (const s of [-1, 1]) {
      const p = front.pt(c + s * 3.1, F + 2.5, .25);
      box(p[0], p[1], p[2], .22, .36, .22, 0x26221f);
      box(p[0], p[1] + .08, p[2], .16, .2, .16, 0xf3e3b0)
    }
    // The saint in green relief on the west wing.
    const S = onEdge(front, c - 5.4, F + 1.1, .05);
    bar(S, 0, 0, .1, 1.5, .34, .04, 0x2f6b4a);
    bar(S, .1, 1.5, .05, 1.95, .26, .04, 0x2f6b4a);
    bar(S, -.2, 1.1, .5, 1.25, .16, .04, 0x2f6b4a);
    // Three steps across the front of the forecourt.
    for (let k = 0; k < 3; k++) {
      const out = 9.4 - k * .55, y = G(...front.pt(c, 0, 9).filter((_, i) => i !== 1)) + k * .17;
      const a = front.pt(-3, 0, out), b = front.pt(front.d + 3, 0, out);
      box((a[0] + b[0]) / 2, y - .25, (a[2] + b[2]) / 2, front.d + 6, .42, .55, 0xe0dcd2, atan2(front.v, front.u))
    }
    const pad = [front.pt(-3, 0, .2), front.pt(front.d + 3, 0, .2), front.pt(front.d + 3, 0, 8.1), front.pt(-3, 0, 8.1)];
    polygon(pad.flatMap(p => [p[0], p[2]]), F + .02, 0xcfc8ba);
    // Planter with the stone cross base and the steel cross on its mast.
    const m = front.pt(c - 1.2, 0, 4.2);
    box(m[0], F, m[2], 1.3, .5, 1.3, 0xb9533b, atan2(front.v, front.u));
    cylinder(m[0], m[2], F + .5, .11, 9.3, 0x4b4d4c, 8);
    const arm = atan2(front.v, front.u);
    box(m[0], F + 7.6, m[2], 2.8, .2, .2, 0x4b4d4c, arm)
  }

  // ================================================ Pabellón Juan Arrabal ==
  // Sports hall of the CEIP Santa Teresa: orange brick to 3.6 m, white ribbed
  // cladding above and a shallow roof with transverse rooflights.
  function pavilion(detail) {
    const r = ring(FOOT.pavilion), E = edges(r);
    const F = 15.1, eave = F + 7.6, ridge = F + 8.7;
    const long = E.filter(e => e.d > 30), ends = E.filter(e => e.d <= 30);
    for (const e of E) {
      footing(e, 0, e.d, F, 0x7c5a48);
      panel(e.pt(0, F), e.pt(e.d, F), e.pt(e.d, F + 3.6), e.pt(0, F + 3.6), 96, max(1, Math.round(e.d / 3)),
        1, e.light, e.flip, [1.08, 1, .98]);
      ledge(e, 0, e.d, F + 3.55, .14, .08, 0xd8d3c7);
      face(e, 0, e.d, F + 3.69, eave, 0xe9ebe7);
      if (detail && !low)
        for (let t = .45; t < e.d; t += .9) face(e, t, t + .12, F + 3.75, eave - .05, 0xc9cdcb, .04);
      face(e, 0, e.d, eave - .4, eave, 0xdadcd8, .1);
      if (detail)
        for (let t = 3; t < e.d - 2; t += 6) face(e, t, t + 4.2, F + 5.9, F + 6.7, 0x6e8590, .02, 1.05)
    }
    // Gable ends and the roof.
    const [a, b] = long;
    const mid = t => [(a.x + a.u * t + b.X - b.u * t) / 2, (a.z + a.v * t + b.Z - b.v * t) / 2];
    const pA = t => [a.x + a.u * t, a.z + a.v * t], pB = t => [b.X - b.u * t, b.Z - b.v * t];
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const t0 = a.d * k / steps, t1 = a.d * (k + 1) / steps;
      const A0 = pA(t0), A1 = pA(t1), B0 = pB(t0), B1 = pB(t1), M0 = mid(t0), M1 = mid(t1);
      quad([A0[0], eave, A0[1]], [A1[0], eave, A1[1]], [M1[0], ridge, M1[1]], [M0[0], ridge, M0[1]], 0xd9dbd6, 1.06);
      quad([B0[0], eave, B0[1]], [B1[0], eave, B1[1]], [M1[0], ridge, M1[1]], [M0[0], ridge, M0[1]], 0xd2d4cf, .9);
      if (detail) {
        // Rooflight strips across the slopes.
        const tm = (t0 + t1) / 2, A = pA(tm), B = pB(tm), M = mid(tm), w = .7;
        for (const [P0, P1] of [[A, M], [B, M]]) {
          const y0 = eave + .04, y1 = ridge + .04;
          quad([P0[0] - a.u * w, y0, P0[1] - a.v * w], [P0[0] + a.u * w, y0, P0[1] + a.v * w],
            [P1[0] + a.u * w, y1, P1[1] + a.v * w], [P1[0] - a.u * w, y1, P1[1] - a.v * w], 0x8a7f6c, 1)
        }
      }
    }
    for (const e of ends) {
      const m = [(e.x + e.X) / 2, (e.z + e.Z) / 2];
      tri([e.x, eave, e.z], [e.X, eave, e.Z], [m[0], ridge, m[1]], 0xe4e6e2, e.light)
    }
    // Entrance and name on the end facing the parish.
    const south = ends.reduce((p, e) => e.z + e.Z > p.z + p.Z ? e : p);
    if (detail) {
      const c = south.d * .3;
      face(south, c - 1.2, c + 1.2, F, F + 2.6, 0x1f4f9a, .04, 1);
      face(south, c + 3, c + 5.4, F, F + 2.6, 0x1f4f9a, .04, 1);
      signBoard(south, south.d * .55, F + 4.4, 9.6, 1.25, .1, 0x1d3a7a, 'PABELLÓN JUAN ARRABAL', 0xf4f4ee, .7)
    }
    // Annex along the east side.
    const annex = ring(FOOT.pavilionAnnex);
    for (const e of edges(annex)) {
      footing(e, 0, e.d, F, 0x7c5a48);
      face(e, 0, e.d, F, F + 1.2, 0xb4643f);
      face(e, 0, e.d, F + 1.2, F + 4, 0xeeece6);
      if (detail && e.d > 10) panel(e.pt(.5, F + 1.6), e.pt(e.d - .5, F + 1.6), e.pt(e.d - .5, F + 3.2),
        e.pt(.5, F + 3.2), 110, max(1, Math.round(e.d / 2.6)), 1, e.light, e.flip);
      ledge(e, 0, e.d, F + 4, .2, .1, 0xd9d5cb)
    }
    flat(annex, F + 4.15, 0xb5b3ad)
  }

  // School blocks of the CEIP Santa Teresa de Jesús along Príncipe de España.
  function school(p, detail) {
    const r = ring(p), E = edges(r);
    const F = min(...r.map(q => G(...q))) + .2, top = F + 6.9;
    for (const e of E) {
      footing(e, 0, e.d, F, 0x7c5a48);
      face(e, 0, e.d, F - .1, F + .9, 0xb4643f);
      if (e.d > 4) panel(e.pt(0, F + .9), e.pt(e.d, F + .9), e.pt(e.d, top - .6), e.pt(0, top - .6), 93,
        max(1, Math.round(e.d / 3.6)), 2, e.light, e.flip, [1.04, 1.04, 1.06]);
      else face(e, 0, e.d, F + .9, top - .6, 0xedebe5);
      face(e, 0, e.d, top - .6, top, 0xb4643f, .02);
      ledge(e, 0, e.d, top, .12, .08, 0xe0dbd0)
    }
    flat(r, top + .1, 0xbdbab3)
  }

  // ========================================= Centro Cívico La Reconquista ==
  // A single-storey arcade with roof parking reached by a ramp, two upper
  // floors of the civic centre and the pharmacy under the west corner.
  const PODIUM_F = 16.05;
  function arcade(detail) {
    const r = ring(FOOT.podium), E = edges(r), F = PODIUM_F, roof = F + 4.3;
    const ochre = 0xd29a3a, terracotta = 0xb4532f, concrete = 0x9f9c93;
    // Faces: 0 north-west, 1 west, 2 south-west (to the square) and the rest.
    const west = E.find(e => abs(e.x + 988.5) < .1), southWest = E.find(e => abs(e.x + 978.1) < .1);
    for (const e of E) {
      const open = e === west || e === southWest;
      footing(e, 0, e.d, F, 0x8b867b);
      if (!open) {
        face(e, 0, e.d, F - .2, F + .9, 0xd8b45b);
        panel(e.pt(0, F + .9), e.pt(e.d, F + .9), e.pt(e.d, F + 3.5), e.pt(0, F + 3.5), 34,
          max(1, Math.round(e.d / 3.2)), 1, e.light, e.flip);
        face(e, 0, e.d, F + 3.5, roof, 0xeeeae0)
      } else {
        // Shopfronts set 2.8 m back behind square piers.
        const depth = -2.8;
        face(e, 0, e.d, F - .02, F + .02, 0xbfb5a2, 0);
        quad(e.pt(0, F + .03, 0), e.pt(e.d, F + .03, 0), e.pt(e.d, F + .03, depth), e.pt(0, F + .03, depth), 0xc6b9a2, 1);
        const bays = max(1, Math.round(e.d / 4.6));
        for (let k = 0; k < bays; k++) {
          const t0 = e.d * k / bays, t1 = e.d * (k + 1) / bays;
          const pharmacy = e === southWest && k === 0;
          const cell = pharmacy ? 50 : [34, 52, 36, 49][(k + e.i) % 4];
          panel(e.pt(t0, F + .05, depth), e.pt(t1, F + .05, depth), e.pt(t1, F + 3.3, depth), e.pt(t0, F + 3.3, depth),
            cell, 1, 1, e.light * .9, e.flip, pharmacy ? [.9, 1.05, 1.02] : null);
          if (pharmacy) face(e, t0 + .2, t1 - .2, F + .05, F + 1, 0x3a8f8a, depth + .02, 1)
        }
        face(e, 0, e.d, F + 3.3, F + 3.4, 0xb8b2a6, depth);
        // Soffit and fascia of the canopy slab.
        quad(e.pt(0, F + 3.4, depth), e.pt(e.d, F + 3.4, depth), e.pt(e.d, F + 3.4, .15), e.pt(0, F + 3.4, .15),
          0xe2ddd2, .78);
        face(e, 0, e.d, F + 3.4, roof, concrete, .15, 1);
        for (let k = 0; k <= bays; k++) {
          const t = min(e.d - .3, max(.3, e.d * k / bays)), p = e.pt(t, 0, -.3);
          const color = e === southWest && k <= 1 || e === west && k >= bays - 1 ? terracotta : ochre;
          box(p[0], F, p[2], .55, 3.4, .55, color, atan2(e.v, e.u))
        }
      }
      // Parapet of the roof car park.
      face(e, 0, e.d, roof, roof + 1, concrete, 0, .96);
      quad(e.pt(0, roof + 1, 0), e.pt(e.d, roof + 1, 0), e.pt(e.d, roof + 1, -.2), e.pt(0, roof + 1, -.2), 0xb9b5ab, 1.1);
      if (detail) face(e, 0, e.d, roof + .95, roof + 1.05, 0xe2b432, .02, 1.05)
    }
    flat(r, roof, 0x8f8e89);
    // Steps from the square up to the arcade, in front of the pharmacy.
    if (southWest) {
      for (let k = 0; k < 5; k++) {
        const out = 2.2 - k * .42, y = F - .85 + k * .17;
        const a = southWest.pt(-1.5, 0, out), b = southWest.pt(7.5, 0, out);
        box((a[0] + b[0]) / 2, y - .3, (a[2] + b[2]) / 2, 9, .47, .5, 0xd9d3c7, atan2(southWest.v, southWest.u))
      }
      if (detail) {
        // Brick planters on both sides of the stair.
        for (const t of [-1.9, 8]) {
          const p = southWest.pt(t, 0, 1);
          box(p[0], G(p[0], p[2]) - .2, p[2], .9, .85, 1.8, 0xa35a3e, atan2(southWest.v, southWest.u))
        }
        // Pharmacy sign with its green cross over the corner.
        signBoard(southWest, 3.6, F + 3.45, 6.6, .85, .2, 0x13804f, 'FARMACIA', 0xf7f7f0, .5);
        const cross = southWest.pt(.4, F + 3.1, 1.1);
        localFrame(cross[0], cross[2], atan2(southWest.v, southWest.u), () => {
          box(0, cross[1] - .45, 0, .14, .9, .05, 0x1fae5b);
          box(0, cross[1] - .15, 0, .14, .3, .65, 0x1fae5b);
          box(0, cross[1] - .45, 0, .16, .9, .3, 0x1fae5b)
        });
        signBoard(southWest, 12.8, F + 3.45, 7.6, .9, .2, 0x1d4f9c, 'PARKING MAGALLANES', 0xf6f6f0, .42)
      }
    }
    if (west && detail) signBoard(west, west.d * .7, F + 3.5, 6.2, .75, .2, 0xf1ede2, 'CAFETERÍA CENTRO', 0x7a2b22, .38);
    // The ramp climbs along the square front to the roof car park.
    if (southWest) {
      const t0 = 9.5, t1 = southWest.d + 1.2, w = 4.6, rise = t => {
        const s = max(0, min(1, (t - t0) / (t1 - t0)));
        return G(...southWest.pt(t0, 0, 3).filter((_, i) => i !== 1)) * (1 - s) + roof * s
      };
      const n = detail ? 10 : 4;
      for (let k = 0; k < n; k++) {
        const a = t0 + (t1 - t0) * k / n, b = t0 + (t1 - t0) * (k + 1) / n, ya = rise(a), yb = rise(b);
        quad(southWest.pt(a, ya, .4), southWest.pt(b, yb, .4), southWest.pt(b, yb, .4 + w), southWest.pt(a, ya, .4 + w),
          0x77746e, 1.02);
        for (const out of [.4, .4 + w]) {
          const ga = G(...southWest.pt(a, 0, out).filter((_, i) => i !== 1)) - .3,
            gb = G(...southWest.pt(b, 0, out).filter((_, i) => i !== 1)) - .3;
          quad(southWest.pt(a, ga, out), southWest.pt(b, gb, out), southWest.pt(b, yb + .85, out), southWest.pt(a, ya + .85, out),
            0xb3afa5, southWest.light);
          quad(southWest.pt(a, ya + .85, out), southWest.pt(b, yb + .85, out), southWest.pt(b, yb + 1, out),
            southWest.pt(a, ya + 1, out), 0xe0b030, southWest.light * 1.05);
          quad(southWest.pt(a, ya + 1, out - .1), southWest.pt(b, yb + 1, out - .1), southWest.pt(b, yb + 1, out + .1),
            southWest.pt(a, ya + 1, out + .1), 0xe2b432, 1.1)
        }
      }
      const tail = [southWest.pt(t0, rise(t0), .4), southWest.pt(t0, rise(t0), .4 + w)];
      quad(tail[0], tail[1], [tail[1][0], tail[1][1] - .8, tail[1][2]], [tail[0][0], tail[0][1] - .8, tail[0][2]], 0x8e8a82, .8)
    }
    // Two floors of the civic centre, white with ochre piers.
    const civic = ring(FOOT.civic), CE = edges(civic), top = roof + 6.4;
    for (const e of CE) {
      if (e.d < 3) {
        face(e, 0, e.d, roof, top, 0xeeeae0);
        continue
      }
      panel(e.pt(0, roof), e.pt(e.d, roof), e.pt(e.d, top - .9), e.pt(0, top - .9), 93,
        max(1, Math.round(e.d / 3.8)), 2, e.light, e.flip, [1.05, 1.03, 1]);
      face(e, 0, e.d, top - .9, top, 0xa5a197, .05);
      if (detail)
        for (let t = 0; t <= e.d; t += e.d / max(1, Math.round(e.d / 7.6))) {
          const p = e.pt(min(e.d - .25, max(.25, t)), 0, .18);
          box(p[0], roof, p[2], .42, top - roof - .9, .36, ochre, atan2(e.v, e.u))
        }
    }
    flat(civic, top, 0x9d9b95);
    const stair = ring(FOOT.stair);
    for (const e of edges(stair)) face(e, 0, e.d, roof, roof + 3.2, 0xe5e0d4);
    flat(stair, roof + 3.2, 0x8f8d88);
    if (detail) {
      // Painted bays on the roof deck.
      const deck = southWest;
      for (let t = 2; t < deck.d - 2; t += 2.5) {
        const a = deck.pt(t, roof + .02, -4.5), b = deck.pt(t, roof + .02, -9.5);
        quad(a, [a[0] + deck.u * .12, a[1], a[2] + deck.v * .12], [b[0] + deck.u * .12, b[1], b[2] + deck.v * .12], b,
          0xe8e6dc, 1)
      }
    }
  }

  // ===================================================== Monte Cassino ==
  // A low hall with blue-grey cladding, large pale panels above and raised
  // green and white capitals.
  function cassino(detail) {
    const r = ring(FOOT.cassino), E = edges(r), F = 14.45, top = F + 8.2;
    const west = E.reduce((a, b) => b.d > 18 && b.nx < a.nx ? b : a);
    for (const e of E) {
      footing(e, 0, e.d, F, 0x7e7a73);
      face(e, 0, e.d, F - .1, F + .5, 0x5c656c);
      if (e === west || e.d > 20) {
        const doors = e === west;
        panel(e.pt(0, F + .5), e.pt(e.d, F + .5), e.pt(e.d, F + 3.6), e.pt(0, F + 3.6), doors ? 51 : 34,
          max(1, Math.round(e.d / 3.6)), 1, e.light, e.flip, doors ? [.82, .92, 1.02] : [.82, .9, 1]);
        face(e, 0, e.d, F + 3.6, F + 4, 0x55626c, .12)
      } else face(e, 0, e.d, F + .5, F + 4, 0x6b7a86);
      // Large pale composite panels with dark joints.
      const panels = max(1, Math.round(e.d / 2.4));
      for (let k = 0; k < panels; k++) {
        const t0 = e.d * k / panels + .03, t1 = e.d * (k + 1) / panels - .03;
        face(e, t0, t1, F + 4.05, F + 6.05, 0xe6e4de, .05, 1 + .03 * sin(k * 2.1));
        face(e, t0, t1, F + 6.11, top - .05, 0xdedcd5, .05, 1 + .03 * cos(k * 1.7))
      }
      face(e, 0, e.d, F + 4, top, 0x4c5358, 0, .9);
      ledge(e, 0, e.d, top - .05, .2, .12, 0xd4d2cb)
    }
    flat(r, top, 0x6f6e6a);
    if (detail) {
      for (const [e, t] of [[west, west.d * .5], [E.find(e => abs(e.x + 962.3) < .1) || west, 12]]) {
        const P = onEdge(e, t, F + 5.05, .1);
        lettering(P, 'MONTE CALIZO', .95, .17, .12, 0x1f7a44, 1.05)
      }
      // Canopy over the doors.
      ledge(west, west.d * .35, west.d * .65, F + 3.2, .16, 1.6, 0x46525a)
    }
    // The low annex behind with a white roof.
    const annex = ring(FOOT.cassinoLow);
    for (const e of edges(annex)) {
      footing(e, 0, e.d, F, 0x7e7a73);
      face(e, 0, e.d, F, F + 4, 0xe3e1da);
      ledge(e, 0, e.d, F + 4, .14, .08, 0xcfccc4);
      // Storeroom lights under the roof, joints and downpipes break the long wall.
      if (e.d < 5) continue;
      const bays = max(1, Math.round(e.d / 4.2)), w = e.d / bays;
      for (let k = 0; k < bays; k++) {
        const m = (k + .5) * w;
        face(e, m - 1.3, m + 1.3, F + 2.3, F + 3.35, 0x8d9594, .03);
        panel(e.pt(m - 1.2, F + 2.4, .05), e.pt(m + 1.2, F + 2.4, .05), e.pt(m + 1.2, F + 3.25, .05), e.pt(m - 1.2, F + 3.25, .05), 34, 1, 1, e.light, e.flip, [.82, .9, 1]);
        face(e, k * w - .05 + (k ? 0 : .1), k * w + .05 + (k ? 0 : .1), F - .1, F + 4, k % 2 ? 0xbdb9ae : 0x9aa09c, k % 2 ? .02 : .1)
      }
      face(e, 0, e.d, F - .1, F + .35, 0x9c978b, .04)
    }
    flat(annex, F + 4.12, 0xe9e8e2);
    const hut = ring(FOOT.cassinoHut);
    for (const e of edges(hut)) face(e, 0, e.d, G(e.x, e.z) - .4, F + 3, 0xd9d6cf);
    flat(hut, F + 3, 0x8d8b85)
  }

  // ============================================ exposed brick towers ==
  // Orange brick, cream slab edges and continuous cream balcony fronts, as
  // on the towers that frame the square in its photographs.
  function tower(p, floors, opts, detail) {
    const r = ring(p), E = edges(r);
    const F = opts.floor, ground = 3.6, storey = 2.95, top = F + ground + storey * (floors - 1) + .3;
    const tint = opts.tint || [1, 1, 1];
    for (const e of E) {
      footing(e, 0, e.d, F, 0x8a8278);
      const cols = max(1, Math.round(e.d / 3.1));
      // Ground floor: shops on the street fronts, entrances elsewhere.
      if (e.d > 3) {
        const shops = opts.shops?.(e);
        for (let k = 0; k < cols; k++) {
          const t0 = e.d * k / cols, t1 = e.d * (k + 1) / cols, h = abs(sin(p[0] * 7 + e.i * 3 + k * 11));
          const cell = shops ? (k % 4 === 1 ? 17 : h < .45 ? 34 : h < .7 ? 49 : 36) : k % 3 === 1 ? 18 : 96;
          panel(e.pt(t0, F), e.pt(t1, F), e.pt(t1, F + ground - .35), e.pt(t0, F + ground - .35), cell, 1, 1, e.light,
            e.flip, cell === 96 ? tint : null)
        }
      } else face(e, 0, e.d, F, F + ground - .35, 0xb06a4c);
      face(e, 0, e.d, F + ground - .35, F + ground, 0xe6dccb, .06);
      panel(e.pt(0, F + ground), e.pt(e.d, F + ground), e.pt(e.d, top - .3), e.pt(0, top - .3), e.d > 3 ? 92 : 96, cols,
        floors - 1, e.light, e.flip, tint);
      face(e, 0, e.d, top - .3, top + .7, 0xe8e0d0, .03);
      if (!detail) continue;
      const balcony = opts.balconies?.(e) && e.d > 6;
      for (let j = 1; j < floors; j++) {
        const y = F + ground + storey * (j - 1);
        if (balcony) {
          // Cream parapets on the projecting balconies, alternating with
          // closed bays on the outer columns.
          const t0 = e.d > 12 ? e.d / cols : 0, t1 = e.d - t0;
          quad(e.pt(t0, y, 0), e.pt(t1, y, 0), e.pt(t1, y, 1.05), e.pt(t0, y, 1.05), 0xd9d1c0, .62);
          quad(e.pt(t0, y + .16, 0), e.pt(t1, y + .16, 0), e.pt(t1, y + .16, 1.05), e.pt(t0, y + .16, 1.05), 0xcfc6b4, 1.1);
          face(e, t0, t1, y, y + 1.08, 0xf0e8d6, 1.05, 1.02);
          for (const t of [t0, t1]) quad(e.pt(t, y, 0), e.pt(t, y, 1.05), e.pt(t, y + 1.08, 1.05), e.pt(t, y + 1.08, 0),
            0xe6dcc8, .86);
          if (t0 > 0) ledge(e, 0, t0, y, .2, .08, 0xe7dece), ledge(e, t1, e.d, y, .2, .08, 0xe7dece)
        } else if (!low || j % 2) ledge(e, 0, e.d, y - .05, .22, .07, 0xe7dece)
      }
    }
    flat(r, top + .5, 0xb7b2a7);
    if (!detail) return;
    // Roof plant: lift overrun, water tanks and aerials.
    const [cx, cz] = centroid(r), rnd = generator(floor(p[0] * 13));
    box(cx, top + .5, cz, 3.2, 2.4, 2.6, 0xe1d7c6, atan2(E[0].v, E[0].u));
    for (let i = 0; i < 3; i++) cylinder(cx + 3 + rnd() * 2, cz - 2 + rnd() * 4, top + .5, .55, 1.3, 0xe9e9e4, 9);
    for (let i = 0; i < 2; i++) cylinder(cx - 3 + rnd() * 2, cz - 2 + rnd() * 3, top + .5, .03, 3.5, 0x6a6e70, 4)
  }

  // ======================================================== register ==
  const centre = p => centroid(ring(p));
  if (FOOT.court) site(...centre(FOOT.court), court);
  if (FOOT.church) site(...centre(FOOT.church), church);
  if (FOOT.pavilion && FOOT.pavilionAnnex) site(...centre(FOOT.pavilion), pavilion);
  for (const p of [FOOT.schoolA, FOOT.schoolB, FOOT.schoolC]) if (p) site(...centre(p), detail => school(p, detail));
  if (FOOT.podium && FOOT.civic && FOOT.stair) site(...centre(FOOT.podium), arcade);
  if (FOOT.cassino && FOOT.cassinoLow && FOOT.cassinoHut) site(...centre(FOOT.cassino), cassino);
  if (FOOT.towerWest) site(...centre(FOOT.towerWest), detail => tower(FOOT.towerWest, 12, {
    floor: 16, tint: [1.12, 1.02, .98],
    shops: e => e.nz > .3, balconies: e => e.nz > .3 || e.nx > .6
  }, detail));
  if (FOOT.towerNorth) site(...centre(FOOT.towerNorth), detail => tower(FOOT.towerNorth, 9, {
    floor: 13.7, tint: [1, .95, .9],
    shops: e => e.nx > .5, balconies: e => e.nx > .5 || e.nz > .5
  }, detail));
  if (FOOT.towerSouth) site(...centre(FOOT.towerSouth), detail => tower(FOOT.towerSouth, 9, {
    floor: 11.2, tint: [1.08, .98, .94],
    shops: e => e.nx > .6, balconies: e => e.nx > .5 || e.nz < -.5
  }, detail));

  site(wx, wz, detail => {
    kerbRing(WEST_KERB, detail);
    sculpture(detail);
    flag(detail);
    if (detail) {
      letters(detail);
      roundSign(-1017.9, -866.5, PI / 2 + .35, 'ahead', 1.9)
    }
  });
  site(ex, ez, detail => {
    kerbRing(EAST_KERB, detail);
    if (detail) roundSign(-1009.2, -873, PI + .6, 'ahead', 1.9)
  });

  // Distance from a point to the edge of the nearest carriageway.
  const zoneSegments = segments.filter(s => min(s.x, s.X) < -925 && max(s.x, s.X) > -1145 &&
    min(s.z, s.Z) < -770 && max(s.z, s.Z) > -1020);
  function margin(x, z) {
    let best = Infinity;
    for (const s of zoneSegments) {
      const dx = s.X - s.x, dz = s.Z - s.z, t = max(0, min(1, ((x - s.x) * dx + (z - s.z) * dz) / (s.d * s.d)));
      best = min(best, hypot(x - s.x - t * dx, z - s.z - t * dz) - roadWidth(s) / 2)
    }
    return best
  }
  // Inside a building footprint (cadastral walls registered in roam.js).
  const indoors = (x, z) => {
    for (const o of solids.get(key(x, z, obstacleCell)) || [])
      if (o.type === 'wall' && o.p.length >= 8 && insideRing(x, z, o.p)) return true;
    return false
  };
  const skipped = [];
  const clear = (x, z, m, what) => margin(x, z) >= m || (skipped.push([what, x, z]), false);
  // Moves a point straight away from the nearest carriageway until it keeps
  // the margin m, by at most 3 m. Returns null if that is not possible.
  function setBack(x, z, m) {
    for (let k = 0; k < 8; k++) {
      const d = margin(x, z);
      if (d >= m) return [x, z];
      const e = .25, gx = margin(x + e, z) - margin(x - e, z), gz = margin(x, z + e) - margin(x, z - e), l = hypot(gx, gz);
      if (!l) break;
      x += gx / l * min(3, m - d + .05);
      z += gz / l * min(3, m - d + .05)
    }
    return margin(x, z) >= m ? [x, z] : null
  }

  // ------------------------------------------------------ vegetation --
  const rndTrees = generator(1977);
  const trees = [];
  // The islands.
  trees.push(['canary', -1031.6, -867.6, 3.2], ['canary', -1019.6, -869.6, 2.6], ['canary', ex - .3, ez + .2, 5.4]);
  // Palacio de Justicia: date palms on the forecourt and evergreens in the garden.
  for (const [x, z] of [[-1100, -828.5], [-1092, -831.4], [-1066.6, -840.8], [-1058.6, -843.6], [-1049, -847.6]])
    trees.push(['date', x, z, 10 + rndTrees() * 3]);
  for (const [x, z, h] of [[-1027.5, -823.5, 11], [-1021.5, -816.5, 10], [-1033, -843, 8]])
    trees.push(['broad', x, z, h]);
  // The parish garden and the trees by the arcade and the hall.
  for (const [x, z, h] of [[-1037.5, -895.5, 9.5], [-1028.5, -899.5, 10.5], [-1019, -893.5, 9], [-1047.5, -891.2, 7],
      [-991.5, -885.6, 7.5], [-1009, -917, 8.5], [-1030.6, -934, 7], [-1021.5, -948, 7.5]])
    trees.push(['broad', x, z, h]);
  trees.push(['canary', -1060.3, -899.6, 4.2], ['canary', -1027.2, -888.6, 3.6]);
  // The small roundabout at the north end of Fray Bartolomé.
  trees.push(['broad', -1094.5, -925.6, 7.5], ['date', -1091.6, -929.4, 9]);
  for (const tree of trees) {
    const [kind, , , h] = tree, at = setBack(tree[1], tree[2], kind === 'canary' ? 1.5 : 1.9);
    if (!at || indoors(...at)) {
      skipped.push(tree);
      continue
    }
    const [x, z] = at;
    const seedValue = floor(abs(x * 31 + z * 7));
    plant(x, z, detail => {
      const rnd = generator(seedValue);
      if (kind === 'canary') canaryPalm(x, z, h, rnd, detail);
      else if (kind === 'date') datePalm(x, z, h, rnd, detail);
      else broadTree(x, z, h, h * .48, rnd, detail, rnd() < .3 ? 1 : 0, .8 + .15 * rnd())
    });
    solidCircle(x, z, kind === 'date' ? .32 : .45)
  }
  // Oleanders, pittosporum and low hedges.
  const hedges = [];
  for (const [x, z] of [[-1029.7, -868.3], [-1024.3, -868.9], [-1022.8, -866.4], [-1030.4, -866.4]])
    hedges.push([x, z, .9, .9, [1.02, .92, .95]]);
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * PI / 7;
    hedges.push([ex + 2.2 * cos(a) * .6, ez + 3.6 * sin(a) * .9, .8, .8, i % 2 ? [1.15, .85, .9] : null])
  }
  for (const [x, z] of [[-1040, -838], [-1031, -836], [-1027, -830], [-1040.6, -826.8], [-1033.6, -812.6],
      [-1043.4, -898.6], [-1032.4, -903.6], [-1015, -899.6], [-1052.6, -894.4]])
    hedges.push([x, z, 1.1, 1, null]);
  for (const [x, z, r, h, tint] of hedges)
    if (insideRing(x, z, WEST.flat()) || insideRing(x, z, EAST.flat()) || clear(x, z, r + .3, 'hedge')) plant(x, z, detail => hedge(x, z, r, h, detail, tint));

  // ------------------------------------------------- streets: parking --
  const routeNamed = (name, x, z) => {
    const hit = nearest(x, z, true);
    return hit && hit.s.name === name ? hit.s.route : null
  };
  // Fray Bartolomé is mapped as two one-way carriageways.
  const fray = routeNamed('Calle de Fray Bartolomé', -1060, -863.5);
  const fraySouth = routeNamed('Calle de Fray Bartolomé', -1060, -856.5);
  const principe = routeNamed('Avenida Príncipe de España', -1018, -945);
  const bays = [], rowsPainted = [];
  // Nose-in bays at an angle to the kerb. side 1 is right of the way.
  function battery(route, from, to, side, angle, skip = []) {
    if (!route) return;
    const pitch = 2.5 / sin(angle), depth = 5;
    const rnd = generator(floor(from * 7 + route.id));
    const row = [];
    for (let t = from; t <= to; t += pitch) {
      if (skip.some(([a, b]) => t > a && t < b)) continue;
      const e = streetPoint(route, t, side * roadWidth(route.parts[0]) / 2);
      const ux = e.s.dx, uz = e.s.dz, nx = -uz * side, nz = ux * side;
      // Long axis of the bay, pointing away from the carriageway.
      const lx = cos(angle) * ux + sin(angle) * nx, lz = cos(angle) * uz + sin(angle) * nz;
      const reach = depth / sin(angle) * .5;
      const cx = e.x + nx * (depth / 2 + 1.05), cz = e.z + nz * (depth / 2 + 1.05);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, q]) => [cx + lx * q * reach * .9 + ux * s * 1.2,
        cz + lz * q * reach * .9 + uz * s * 1.2]);
      if (corners.some(([x, z]) => indoors(x, z))) continue;
      const near = nearest(cx, cz);
      if (near && near.s.route !== route && near.dist < roadWidth(near.s) / 2 + 2.6) continue;
      row.push({ x: cx, z: cz, ux, uz, nx, nz, lx, lz });
      if (rnd() < .8) {
        const a = atan2(-lx, lz) + (rnd() < .82 ? 0 : PI);
        parked(cx - lx * .2, cz - lz * .2, a, pick(parkingColors))
      }
    }
    rowsPainted.push({ row, angle, depth });
    bays.push(...row)
  }
  // Parallel bays along the kerb.
  function lane(route, from, to, side, skip = []) {
    if (!route) return;
    const rnd = generator(floor(from * 13 + route.id));
    const row = [];
    for (let t = from; t <= to; t += 5.4) {
      if (skip.some(([a, b]) => t > a && t < b)) continue;
      const e = streetPoint(route, t, side * (roadWidth(route.parts[0]) / 2 + 1.15));
      const near = nearest(e.x, e.z);
      if (near && near.s.route !== route && near.dist < roadWidth(near.s) / 2 + 3) continue;
      if (indoors(e.x, e.z)) continue;
      row.push({ x: e.x, z: e.z, ux: e.s.dx, uz: e.s.dz });
      if (rnd() < .78) parked(e.x, e.z, atan2(-e.s.dx, e.s.dz) + (rnd() < .5 ? PI : 0), pick(parkingColors))
    }
    rowsPainted.push({ row, angle: 0, depth: 2.2 });
    bays.push(...row)
  }
  // North kerb of Fray Bartolomé, from the island to Maestre Santiago.
  if (fray) {
    const tAt = (x, z) => {
      let best = 0, bd = Infinity;
      for (let t = 0; t < fray.length; t += 1) {
        const p = streetPoint(fray, t);
        const d = hypot(p.x - x, p.z - z);
        if (d < bd) [bd, best] = [d, t]
      }
      return best
    };
    const a = tAt(-1030, -872), b = tAt(-1101, -846), j = tAt(-1066.3, -859), zc = tAt(-1058, -858.2);
    battery(fray, min(a, b) + 2, max(a, b) - 2, 1, 1.05, [[j - 6, j + 6], [zc - 4, zc + 4]])
  }
  // Nose-in cars on the forecourt along the west front of Monte Cassino.
  if (FOOT.cassino) {
    const e = edges(ring(FOOT.cassino)).reduce((a, b) => b.d > 18 && b.nx < a.nx ? b : a);
    for (const [k, t] of [5, 7.6, 10.2, 15.4, 18, 20.6].entries()) {
      const p = e.pt(t, 0, 3.1);
      if (t > e.d - 1.5 || margin(p[0], p[2]) < 2.6 || indoors(p[0], p[2])) continue;
      parked(p[0], p[2], atan2(e.nx, -e.nz), parkingColors[(k * 5 + 2) % parkingColors.length]);
      bays.push({ x: p[0], z: p[2] })
    }
  }
  // Príncipe de España: parallel parking on both kerbs north of the stop.
  if (principe) {
    lane(principe, 26, 112, 1, [[44, 56]]);
    lane(principe, 22, 112, -1, [[60, 70]])
  }

  // ------------------------------------------- streets: furniture --
  const furniture = [];
  const alongRoute = (route, from, to, step, side, offset, fn) => {
    if (!route) return;
    for (let t = from; t <= to; t += step) {
      const p = streetPoint(route, t, side * (roadWidth(route.parts[0]) / 2 + offset));
      if (!inside(p.x, p.z) || indoors(p.x, p.z)) continue;
      const near = nearest(p.x, p.z);
      if (near && near.dist < roadWidth(near.s) / 2 + .6) continue;
      fn(p.x, p.z, atan2(p.s.dx, -p.s.dz) + (side > 0 ? -PI / 2 : PI / 2), p)
    }
  };
  const lamps = [];
  alongRoute(fray, 14, 125, 26, 1, 10.6, (x, z, a) => lamps.push([x, z, a]));
  alongRoute(fraySouth, 8, 100, 26, 1, 2.6, (x, z, a) => lamps.push([x, z, a]));
  alongRoute(principe, 8, 120, 27, 1, 3.6, (x, z, a) => lamps.push([x, z, a]));
  alongRoute(principe, 21, 120, 27, -1, 3.6, (x, z, a) => lamps.push([x, z, a]));
  // Fuerzas Armadas up to the joint with fuerzasarmadas.js at z = -780.
  for (const [x, z, side] of [[-1013.5, -830, -1], [-1004, -803, -1], [-995.5, -784, -1], [-983.5, -797, 1]]) {
    const at = setBack(x, z, .9);
    if (at && !indoors(...at)) lamps.push([...at, side < 0 ? 1.95 : -1.2])
  }
  for (const [x, z, a] of lamps) {
    site(x, z, detail => lamp(x, z, a, 9.2, detail));
    solidCircle(x, z, .2)
  }
  // Benches, bins, containers and signs.
  const court0 = FOOT.court ? edges(ring(FOOT.court)).reduce((a, b) => b.d > a.d && b.nz < 0 ? b : a) : null;
  if (court0)
    for (const t of [8, 14, 20, 54, 60, 66]) {
      const p = court0.pt(t, 0, 6.2);
      furniture.push(['block', p[0], p[2], atan2(court0.v, court0.u)])
    }
  furniture.push(['bin', -1046.2, -851.6], ['bin', -1085.3, -840.2], ['bin', -1012.5, -884.2], ['bin', -994.8, -876.2],
    ['bin', -1041.4, -893.2], ['bench', -1035.4, -891.6, .35], ['bench', -1024.3, -896.1, .35],
    ['bench', -1046, -889.3, .35], ['containers', -1012.2, -957.6, 1.17],
    ['kiosk', -1059, -872.7, -.35], ['sign', -1061.2, -853.6, 1.22 + PI, 'crossing'], ['sign', -1055.3, -864.3, 1.22, 'crossing'],
    ['sign', -1003.6, -827.8, -.3, 'crossing'],
    ['sign', -1030.1, -876.5, -.35 + PI, 'parking']);
  const furnitureMargin = { containers: 1.3, sign: .6, bin: .8, bench: 1, block: 1, kiosk: 1.6 };
  for (const item of furniture) {
    const [kind, , , a, extra] = item, at = setBack(item[1], item[2], furnitureMargin[kind]);
    if (!at || indoors(...at)) {
      skipped.push(item);
      continue
    }
    const [x, z] = at;
    site(x, z, detail => {
      if (!detail && kind !== 'kiosk' && kind !== 'containers') return;
      if (kind === 'block') block(x, z, a);
      else if (kind === 'bin') bin(x, z, detail);
      else if (kind === 'bench') bench(x, z, a);
      else if (kind === 'containers') containers(x, z, a);
      else if (kind === 'kiosk') kiosk(x, z, a);
      else if (kind === 'sign') roundSign(x, z, a, extra)
    });
    if (kind === 'containers') solidBox(x, z, 8.8, 1.5, a);
    if (kind === 'kiosk') solidBox(x, z, 2.4, 2.2, a);
    if (kind === 'sign') solidCircle(x, z, .12)
  }

  // Zebra crossings on the approaches to the square.
  const crossingAt = (route, x, z, width) => {
    if (!route) return;
    const hit = nearest(x, z, true);
    const s = hit.s.route === route ? hit.s : route.parts.reduce((a, b) =>
      hypot((b.x + b.X) / 2 - x, (b.z + b.Z) / 2 - z) < hypot((a.x + a.X) / 2 - x, (a.z + a.Z) / 2 - z) ? b : a);
    zebra(hit.x, hit.z, atan2(s.dx, -s.dz), width ?? roadWidth(s) - .26)
  };
  crossingAt(fray, -1058.2, -858.4);
  crossingAt(principe, -1004.3, -912);
  crossingAt(routeNamed('Avenida Principe de España', -993.1, -885), -993.1, -885);
  crossingAt(routeNamed('Avenida de las Fuerzas Armadas', -1010.2, -822), -1007.4, -822, 13.5);
  crossingAt(routeNamed('Calle Maestre Santiago', -1112, -833), -1112, -833);

  // Collisions for the monument and its mast; the cadastral footprints
  // already stop the car at every building.
  solidBox(...SCULPTURE, 3.4, 2.6, .1);
  solidCircle(...FLAG, .36);
  if (FOOT.church) {
    const front = edges(ring(FOOT.church)).find(e => abs(e.x + 1056.1) < .1 && abs(e.z + 896.3) < .1);
    if (front) {
      const m = front.pt(front.d / 2 - 1.2, 0, 4.2);
      solidBox(m[0], m[2], 1.3, 1.3, atan2(front.v, front.u))
    }
  }
  if (FOOT.podium) {
    const e = edges(ring(FOOT.podium)).find(e => abs(e.x + 978.1) < .1);
    if (e) {
      const a = e.pt(9.5, 0, .4), b = e.pt(e.d + 1.2, 0, .4), c = e.pt(e.d + 1.2, 0, 5), d = e.pt(9.5, 0, 5);
      localObstacle([a[0], a[2], b[0], b[2], c[0], c[2], d[0], d[2]])
    }
  }

  // ------------------------------------------------- ground painting --
  function fillRing(c, r, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.fill()
  }

  function strokeRing(c, r, w, color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.stroke()
  }
  const courtRing = FOOT.court ? ring(FOOT.court) : null;
  const GARDEN = ring(areas[39]?.[0] === 'park' ? areas[39][1] : []);
  const CHURCH_GARDEN = [[-1061.5, -897.5], [-1013.5, -917.5], [-1008.5, -905], [-1012, -891.5], [-1030, -884.6],
    [-1057, -890]];

  // Before the streets: gardens, forecourts and the cycle lane.
  function paintBefore(c, detail) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    if (GARDEN.length > 2) {
      fillRing(c, GARDEN, '#8d8660');
      if (detail) {
        c.fillStyle = '#7a7350';
        for (let i = 0; i < 40; i++) {
          const x = -1045 + 30 * abs(sin(i * 12.9)), z = -850 + 40 * abs(sin(i * 7.3));
          if (insideRing(x, z, GARDEN.flat())) c.fillRect(x, z, 1.2 + abs(sin(i)), .8)
        }
      }
    }
    fillRing(c, CHURCH_GARDEN, '#7a8450');
    c.strokeStyle = '#cfc6b5';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-1050, -893);
    c.lineTo(-1040, -899);
    c.lineTo(-1022, -896);
    c.lineTo(-1014, -906);
    c.stroke();
    // Light slabs on the court forecourt.
    if (courtRing) {
      const e = edges(courtRing).reduce((a, b) => b.d > a.d && b.nz < 0 ? b : a);
      const slab = [e.pt(-2, 0, 0), e.pt(e.d + 1, 0, 0), e.pt(e.d + 1, 0, 9.2), e.pt(-2, 0, 9.2)].map(p => [p[0], p[2]]);
      fillRing(c, slab, '#d3cfc5');
      if (detail) {
        c.strokeStyle = '#bdb8ac';
        c.lineWidth = .05;
        c.beginPath();
        for (let t = 0; t < e.d; t += 1.2) {
          const a = e.pt(t, 0, 0), b = e.pt(t, 0, 9.2);
          c.moveTo(a[0], a[2]);
          c.lineTo(b[0], b[2])
        }
        c.stroke()
      }
    }
    c.restore()
  }

  const CYCLE = [[-1108, -840], [-1095, -843.5], [-1080, -848.5], [-1065, -852.5], [-1050, -856.5], [-1040, -857],
    [-1031, -854], [-1023.5, -849], [-1018.5, -841], [-1014.5, -830], [-1011, -818], [-1004.5, -802], [-999.5, -789],
    [-997.6, -780]].map(([px, pz]) => setBack(px, pz, 1.2)).filter(Boolean);

  // fuerzasarmadas.js narrows the two long carriageways of the avenue to 6.6 m
  // and paints them south of z = -780. The stretch up to their north ends
  // belongs here and repeats its section: double centre line, lane lines at
  // 3.15 m and edge lines at 6.02 m from the axis. Without that file the ways
  // keep their generic width and markings and nothing is painted.
  const avenueWays = routes.filter(r => r.name === 'Avenida de las Fuerzas Armadas' && r.length > 300 &&
    r.parts.every(s => s.w < 7));
  function paintAvenue(c, detail) {
    if (avenueWays.length !== 2) return;
    const wayX = (route, z) => {
      for (const s of route.parts)
        if (z >= min(s.z, s.Z) - .01 && z <= max(s.z, s.Z) + .01 && abs(s.Z - s.z) > .01)
          return s.x + (s.X - s.x) * (z - s.z) / (s.Z - s.z);
      return null
    };
    const axis = [];
    for (let z = -814.8; z < -780; z += 2.9) axis.push(z);
    axis.push(-780);
    const mids = axis.map(z => [(wayX(avenueWays[0], z) + wayX(avenueWays[1], z)) / 2, z]);
    const [p0, p1] = [mids[0], mids.at(-1)];
    const l = hypot(p1[0] - p0[0], p1[1] - p0[1]), u = (p1[0] - p0[0]) / l, v = (p1[1] - p0[1]) / l;
    const lines = [[-.27, .12, []], [.27, .12, []], [-3.15, .14, [3, 4.5]], [3.15, .14, [3, 4.5]]];
    if (detail) lines.push([-6.02, .1, [1.4, 1.2]], [6.02, .1, [1.4, 1.2]]);
    c.save();
    c.lineCap = 'butt';
    for (const [off, width, dash] of lines) {
      c.lineWidth = width;
      c.strokeStyle = abs(off) > 6 ? '#d8d6cd' : laneInk;
      c.setLineDash(dash);
      c.beginPath();
      for (const [px, pz] of mids) c.lineTo(px + v * off, pz - u * off);
      c.stroke()
    }
    c.setLineDash([]);
    c.restore()
  }

  // After the streets: the islands, bays, cycle lane and contact shadows.
  function paintAfter(c, detail) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    for (const r of [WEST_KERB, EAST_KERB]) {
      strokeRing(c, r, 1, '#55544e');
      fillRing(c, r, '#d9d6cd');
      fillRing(c, inset(r, .3), '#5d7a38')
    }
    // Parking bays: darker asphalt, white lines at the bay angle.
    for (const { row, angle, depth } of rowsPainted) {
      if (!row.length) continue;
      for (const b of row) {
        const w = angle ? 2.5 / sin(angle) : 5.4, half = angle ? depth / 2 + 1.05 : 1.1;
        const P = (s, q) => [b.x + b.ux * s + (angle ? b.nx : 0) * q, b.z + b.uz * s + (angle ? b.nz : 0) * q];
        if (angle) {
          fillRing(c, [P(-w / 2 - .02, -half + .2), P(w / 2 + .02, -half + .2), P(w / 2 + .02, half), P(-w / 2 - .02, half)],
            '#5c5c5b');
          c.strokeStyle = '#e8e5da';
          c.lineWidth = .11;
          c.beginPath();
          const off = depth / Math.tan(angle) / 2;
          c.moveTo(...P(-w / 2 - off, -half + .25));
          c.lineTo(...P(-w / 2 + off, half - .05));
          c.stroke()
        } else {
          const nx = -b.uz, nz = b.ux;
          const Q = (s, q) => [b.x + b.ux * s + nx * q, b.z + b.uz * s + nz * q];
          fillRing(c, [Q(-2.7, -1.1), Q(2.7, -1.1), Q(2.7, 1.1), Q(-2.7, 1.1)], '#626262');
          c.strokeStyle = '#e3e0d4';
          c.lineWidth = .1;
          c.beginPath();
          c.moveTo(...Q(-2.7, -1.1));
          c.lineTo(...Q(-2.7, 1.1));
          c.stroke()
        }
      }
    }
    // Green cycle lane on the pavement: south kerb of Fray Bartolomé, round
    // the court garden and down the west side of Fuerzas Armadas.
    if (detail) {
      c.lineWidth = 1.7;
      c.strokeStyle = '#4f7d5b';
      c.beginPath();
      for (const [px, pz] of CYCLE) c.lineTo(px, pz);
      c.stroke();
      c.setLineDash([.6, .6]);
      c.lineWidth = .08;
      c.strokeStyle = '#eef0e8';
      c.stroke();
      c.setLineDash([])
    }
    paintAvenue(c, detail);
    // Contact shadows under the monument, kiosk and containers.
    for (const [x, z, r] of [[...SCULPTURE, 2.6], [-1059, -872.7, 1.8], [-1012.2, -957.6, 3]]) {
      const g = c.createRadialGradient(x, z, .2, x, z, r);
      g.addColorStop(0, '#1b1d1a70');
      g.addColorStop(1, '#1b1d1a00');
      c.fillStyle = g;
      c.fillRect(x - r, z - r, 2 * r, 2 * r)
    }
    c.restore()
  }
  const touches = (x, z) => x < -930 && x + 120 > -1140 && z < -775 && z + 120 > -1015;
  const groundBefore = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    groundBefore(c, x, z, detail);
    if (touches(x, z)) paintBefore(c, detail)
  };
  const streetsBase = hub.paintStreets;
  hub.paintStreets = (c, tile, x, z, detail) => {
    streetsBase(c, tile, x, z, detail);
    if (touches(x, z)) paintAfter(c, detail)
  };

  return { skipped, margin, inside, SCULPTURE, FLAG, WEST, EAST, bays, lamps, FOOT, PODIUM_F }
})();

export { reconquista };
