import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { solidBox } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { blob, box, cells, cylinder, quad, tri } from '../scene/world.js';
import { arcFace, localFrame } from '../scene/landmarks.js';
import { parkingColors } from '../scene/streets.js';
import { italia } from './italia.js';
register({ get cementerio() { return cementerio } });

// The old municipal cemetery of Algeciras (Cementerio Municipal antiguo, where
// Paco de Lucía is buried), on the Carretera del Cementerio. It fills the plot
// east of the road, between the road and the green slope above the bay: a
// walled block about 85 m by 165 m that follows the road. Layout after the
// aerial view: a continuous ring of whitewashed niche galleries with grey roofs
// round the inside of the wall, two transverse galleries dividing the ground
// into three courts, a court of pantheons and small graves at the north, a
// central garden with cypresses and pines, the tomb of Paco de Lucía and a
// chapel in the middle, and a court packed with pantheons at the south. The
// main gate is on the road side, with a parking lane along the road. The plot is
// the reserved polygon exposed by italia.js (a levelled terrace). The galleries,
// pantheons, tomb and garden are interpretations. No photograph or texture is
// bundled. The wooded park west of the road is left to the generic park pass.
const cementerio = (() => {
  const G = (x, z) => elevation(x, z);
  // A private generator, so the cemetery never consumes the shared sequence.
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const choose = (r, list) => list[floor(r() * list.length)];
  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // ------------------------------------------------------------ extent --
  // The reserved plot (italia.js), as a polygon of [x, z]; fall back to the
  // same measured quadrilateral.
  const PLOT = (typeof italia !== 'undefined' && italia.CEMETERY) || [[-712, -1700], [-622, -1700], [-586, -1495], [-676, -1495]];
  // Frame: s runs south along the road side of the plot, w runs east.
  const O = PLOT[0], dd = [PLOT[3][0] - PLOT[0][0], PLOT[3][1] - PLOT[0][1]], dl = hypot(...dd);
  const D = [dd[0] / dl, dd[1] / dl], E = [D[1], -D[0]];
  const A0 = atan2(D[1], D[0]);
  const P = (s, w) => [O[0] + D[0] * s + E[0] * w, O[1] + D[1] * s + E[1] * w];
  const TS = (x, z) => [(x - O[0]) * D[0] + (z - O[1]) * D[1], (x - O[0]) * E[0] + (z - O[1]) * E[1]];
  const PLOC = PLOT.map(p => TS(...p));
  const WALL = (() => {
    const wEast = min(PLOC[1][1], PLOC[2][1]) - 1.2;
    const sSouth = min(PLOC[3][0], PLOC[2][0]) - 3.2;
    const sNorth = max(PLOC[0][0], PLOC[1][0]) + 2;
    const s1 = sSouth, s0 = max(sNorth, s1 - 165);
    return { s0, s1, w0: 2.5, w1: wEast }
  })();
  const { s0: S0, s1: S1, w0: W0, w1: W1 } = WALL;
  const plotRing = [];
  for (const [x, z] of PLOT) plotRing.push(x, z);
  const bounds = (() => {
    const c = [[S0 - 8, W0 - 12], [S0 - 8, W1 + 3], [S1 + 8, W1 + 3], [S1 + 8, W0 - 12]].map(([s, w]) => P(s, w));
    return { x0: min(...c.map(p => p[0])), x1: max(...c.map(p => p[0])), z0: min(...c.map(p => p[1])), z1: max(...c.map(p => p[1])) }
  })();

  // ------------------------------------------------------------ layout --
  const T = 2.6, WALK = 1.4, EDGE_IN = T + WALK;        // gallery thickness and roofed walk
  const CROSS_T = T + 2 * WALK;                           // transverse gallery with its two walks
  const inner = { s0: S0 + EDGE_IN, s1: S1 - EDGE_IN, w0: W0 + EDGE_IN, w1: W1 - EDGE_IN };
  const courtLen = (inner.s1 - inner.s0 - 2 * CROSS_T) / 3;
  const CROSS_S = [inner.s0 + courtLen + CROSS_T / 2, inner.s0 + 2 * courtLen + 1.5 * CROSS_T];
  const COURTS = [
    { s0: inner.s0, s1: CROSS_S[0] - CROSS_T / 2 },
    { s0: CROSS_S[0] + CROSS_T / 2, s1: CROSS_S[1] - CROSS_T / 2 },
    { s0: CROSS_S[1] + CROSS_T / 2, s1: inner.s1 }
  ];
  const AVE_W = (W0 + W1) / 2;                            // central avenue, along s
  const GAPS = [W0 + (W1 - W0) * .2, AVE_W, W0 + (W1 - W0) * .8];
  const GAP_H = 2.2;
  const mid = COURTS[1];
  const GATE_S = mid.s1 - 12, GATE_OPEN = 5.4;
  const GARDEN = { s0: mid.s0 + 8, s1: GATE_S - 8, w0: inner.w0 + 18, w1: inner.w1 - 18 };
  const CHAPEL = { width: 8.4, depth: 8 };
  const chapelFront = P(GATE_S, inner.w1 - CHAPEL.depth - 1.8), chapelA = faceAngleOf([-E[0], -E[1]]);
  function faceAngleOf(d) { return atan2(d[0], -d[1]) }
  const faceAngle = faceAngleOf;
  const TOMB = { s: mid.s0 + 9, w: inner.w0 + 7 };

  const WHITE = 0xf1eee6, LIME = 0xe8e4d8, STONE = 0xb4b0a5, DARKSTONE = 0x8a8780, TILE = 0xb4573b, SLATE = 0x4d5256, GREY_ROOF = 0x7b8086;
  const PLAQUES = [0x3f3d3b, 0x2f3032, 0x56504a, 0x45484a, 0x62584c, 0x37393b];
  const FLOWERS = [0xc2372f, 0xd9b436, 0xf0f0ea, 0xdd7aa6, 0x7d4fa6, 0xd8742a];

  const solids = [];   // [x, z, length, width, angle]
  const solid = (x, z, w, d, a) => { solids.push([x, z, w, d, a]); solidBox(x, z, w, d, a) };

  // Ground heights through a frame centred at (cx, cz) turned by a.
  const grounder = (cx, cz, a) => {
    const c = cos(a), s = sin(a);
    return (X, Z) => G(cx + X * c - Z * s, cz + X * s + Z * c)
  };
  // Footing walls that follow the ground under a rectangle, up to y.
  function foot(g, x0, z0, x1, z1, y, c) {
    const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4];
      quad([a[0], g(...a) - .5, a[1]], [b[0], g(...b) - .5, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], c, [.8, .62, .52, .72][i])
    }
  }
  const meanGround = (g, x0, z0, x1, z1) => (g(x0, z0) + g(x1, z0) + g(x1, z1) + g(x0, z1)) / 4;

  // ------------------------------------------------------------ galleries --
  // dir 's': long axis along the road (local +Z is west); dir 'w': long axis
  // across (local +Z is south). face: Z side that carries niches, 0 for both.
  const galleries = [];
  const ANG = { s: A0, w: A0 - PI / 2 };
  function addGallery(dir, cs, cw, from, to, face, perimeter) {
    const n = max(1, Math.ceil((to - from) / 12)), len = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const c = from + len * (i + .5);
      const p = dir === 's' ? P(c, cw) : P(cs, c);
      galleries.push({ x: p[0], z: p[1], a: ANG[dir], len, face, perimeter, seed: floor(c * 13 + (dir === 's' ? cw : cs) * 7), pos: i * len })
    }
  }
  // Perimeter: west (face east), east (face west), north and south.
  {
    const gs0 = GATE_S - GATE_OPEN / 2 - .45, gs1 = GATE_S + GATE_OPEN / 2 + .45;
    addGallery('s', 0, W0 + T / 2, S0, gs0, -1, true);
    addGallery('s', 0, W0 + T / 2, gs1, S1, -1, true);
    addGallery('s', 0, W1 - T / 2, S0, S1, 1, true);
    addGallery('w', S0 + T / 2, 0, W0 + T, W1 - T, 1, true);
    addGallery('w', S1 - T / 2, 0, W0 + T, W1 - T, -1, true);
    // Transverse galleries with openings for the avenue and two side walks.
    for (const cs of CROSS_S) {
      let a = W0 + T;
      for (const g of GAPS) { addGallery('w', cs, 0, a, g - GAP_H, 0, false); a = g + GAP_H }
      addGallery('w', cs, 0, a, W1 - T, 0, false)
    }
  }
  const POST = 5.5;
  function drawGallery(g, detail) {
    const r = generator(g.seed), gr = grounder(g.x, g.z, g.a), len = g.len, per = g.perimeter;
    const y0 = meanGround(gr, -len / 2, -T / 2, len / 2, T / 2) + .16;
    const H = per ? 3.7 : 2.7, rows = 4, hn = rows * .52 + .3;
    localFrame(g.x, g.z, g.a, () => {
      foot(gr, -len / 2, -T / 2 - .06, len / 2, T / 2 + .06, y0, STONE);
      box(0, y0, 0, len, H, T, WHITE);
      // Coping on the wall, gentle roofs over the walk.
      if (per) {
        const f = g.face;
        box(0, y0 + H, -f * (T / 2 - .2), len + .1, .14, .7, 0xcfcbbf);
        // Street side: grey dado, piers every few metres and rain marks.
        const out = -f * T / 2;
        box(0, y0 - .6, out, len, 1.35, .1, 0xaeaa9f);
        const piers = max(1, Math.round(len / 5.5));
        for (let i = 0; i < piers; i++) {
          const X = -len / 2 + (i + .5) * len / piers;
          box(X, y0 - .6, out, .5, H + .78, .24, 0xe4dfd1);
          box(X, y0 + H + .14, out, .66, .12, .4, 0xb98a63);
          if (!detail || low) continue;
          for (let k = 0; k < 4; k++) {
            const x = X + .5 + r() * (len / piers - 1.1), w = .1 + .22 * r(), h = .5 + 1.3 * r(), z = out - f * .012;
            if (x + w < len / 2) quad([x, y0 + H - h, z], [x + w * .6, y0 + H - h, z], [x + w, y0 + H, z], [x, y0 + H, z], 0xcdc8ba, 1)
          }
        }
        // Monopitch roof from the wall over the walk, on slender posts.
        const yb = y0 + H - .05, yf = y0 + 3.05, zb = -f * (T / 2 + .1), zf = f * (T / 2 + WALK + .05);
        quad([-len / 2, yb, zb], [len / 2, yb, zb], [len / 2, yf, zf], [-len / 2, yf, zf], GREY_ROOF, .92);
        quad([-len / 2, yf - .1, zf], [len / 2, yf - .1, zf], [len / 2, yf, zf], [-len / 2, yf, zf], 0xcfcbbf, 1);
        for (let x = -len / 2 + ((POST - (g.pos % POST)) % POST); x <= len / 2 + .01; x += POST)
          box(x, y0, f * (T / 2 + WALK - .1), .22, 3.0, .22, WHITE)
      } else {
        const e = T / 2 + WALK, yt = y0 + H;
        quad([-len / 2, yt - .05, -T / 2], [len / 2, yt - .05, -T / 2], [len / 2, yt + .9, 0], [-len / 2, yt + .9, 0], GREY_ROOF, .8);
        quad([-len / 2, yt + .9, 0], [len / 2, yt + .9, 0], [len / 2, yt - .15, e], [-len / 2, yt - .15, e], GREY_ROOF, 1);
        quad([-len / 2, yt + .9, 0], [len / 2, yt + .9, 0], [len / 2, yt - .15, -e], [-len / 2, yt - .15, -e], GREY_ROOF, .86);
        for (const sg of [1, -1]) for (let x = -len / 2 + ((POST - (g.pos % POST)) % POST); x <= len / 2 + .01; x += POST)
          box(x, y0, sg * (e - .1), .22, yt - y0 - .15, .22, WHITE)
      }
      // Niches: bands in the distance, plaques and flowers close up.
      const cols = max(2, floor((len - .6) / .8)), pitch = (len - .8) / (cols - 1);
      for (const sg of g.face ? [g.face] : [1, -1]) {
        const Z = sg * (T / 2 + .008);
        for (let j = 0; j < rows; j++) {
          const yc = y0 + .26 + .26 + j * .52;
          if (!(detail && !lite)) {
            quad([-len / 2 + .3, yc - .19, Z], [len / 2 - .3, yc - .19, Z], [len / 2 - .3, yc + .19, Z], [-len / 2 + .3, yc + .19, Z], 0x8d8a82, sg > 0 ? .95 : .8);
            continue
          }
          for (let i = 0; i < cols; i++) {
            const X = -len / 2 + .4 + i * pitch, q = r();
            const x0 = X - .31, x1 = X + .31;
            if (q < .22) { quad([x0, yc - .21, Z], [x1, yc - .21, Z], [x1, yc + .21, Z], [x0, yc + .21, Z], 0xd2cec2, 1); continue }
            quad([x0, yc - .21, Z], [x1, yc - .21, Z], [x1, yc + .21, Z], [x0, yc + .21, Z], 0xbdb9ae, 1);
            const Z2 = Z + sg * .006;
            quad([x0 + .05, yc - .16, Z2], [x1 - .05, yc - .16, Z2], [x1 - .05, yc + .16, Z2], [x0 + .05, yc + .16, Z2], PLAQUES[floor(r() * PLAQUES.length)], 1);
            if (q > .74 && !low) {
              const f = choose(r, FLOWERS), Z3 = Z + sg * .03;
              quad([X - .13, yc - .21, Z3], [X + .13, yc - .21, Z3], [X + .16, yc - .04, Z3], [X - .16, yc - .04, Z3], f, 1);
              quad([X - .05, yc - .04, Z3], [X + .05, yc - .04, Z3], [X + .05, yc + .1, Z3], [X - .05, yc + .1, Z3], 0x3f6a34, 1)
            }
          }
        }
      }
    })
  }
  for (const g of galleries) {
    site(g.x, g.z, detail => drawGallery(g, detail));
    solid(g.x, g.z, g.len, T + .2, g.a)
  }

  // ---------------------------------------------------------- pantheons --
  const pantheons = [], graveRows = [];
  const PCOL = [0xece8dc, 0xdcd3be, 0xa9a69f, 0xc9ac9f, 0x8f9193, 0xe4dfd0, 0xbfc3bd];
  const AVE_CLEAR = [AVE_W - GAP_H - .4, AVE_W + GAP_H + .4];
  const GATE_CLEAR = { s0: GATE_S - 10, s1: GATE_S + 10, w1: inner.w0 + 16 };
  function pantheonRow(sFront, dir, seed, w0, w1, depth) {
    // dir -1: front looks north (body runs south); +1: front looks south.
    const r = generator(seed);
    let w = w0;
    while (w < w1 - 3.6) {
      const W = choose(r, [3.6, 4.2, 4.2, 4.8, 5.4]), gap = .7 + r() * .7;
      if (w + W > AVE_CLEAR[0] && w < AVE_CLEAR[1]) { w = AVE_CLEAR[1]; continue }
      if (w + W > w1) break;
      const f = P(sFront, w + W / 2), fd = [D[0] * dir, D[1] * dir];
      const o = { x: f[0], z: f[1], a: faceAngle(fd), W, D: depth, H: 3 + r() * .9, wall: choose(r, PCOL), roof: floor(r() * 3), tile: r() < .5 ? TILE : SLATE, seed: floor(r() * 1e6), s: sFront, w: w + W / 2, dir };
      pantheons.push(o);
      w += W + gap
    }
  }
  const UNIT = 8, DEPTH = 3.95;
  function fillCourt(court, nU, kinds, seed) {
    const aisle = (court.s1 - court.s0 - nU * UNIT) / (nU + 1);
    for (let u = 0; u < nU; u++) {
      const su = court.s0 + aisle * (u + 1) + UNIT * u;
      if (kinds[u] === 'g') { for (let k = 0; k < 3; k++) graveRow(su + 1.1 + k * 2.9, inner.w0 + .8, inner.w1 - .8, seed + u * 31 + k); continue }
      pantheonRow(su, -1, seed + u * 7, inner.w0 + .6, inner.w1 - .6, DEPTH);
      pantheonRow(su + UNIT, 1, seed + u * 7 + 3, inner.w0 + .6, inner.w1 - .6, DEPTH)
    }
    return aisle
  }
  // -------------------------------------------------------------- graves --
  const SLABS = [0xe4e0d4, 0xb4b0a6, 0xd2cbb8, 0x3e3e41, 0xa9a39a];
  function graveRow(s, w0, w1, seed, skip) {
    const r = generator(seed), row = [];
    for (let w = w0 + .9; w < w1 - .9; w += 1.75) {
      if (w > AVE_CLEAR[0] - .5 && w < AVE_CLEAR[1] + .5) continue;
      if (skip && skip(s, w)) continue;
      if (r() < .07) continue;
      row.push({ s, w, c: choose(r, SLABS), kind: floor(r() * 3), f: r() < .34 ? choose(r, FLOWERS) : 0 })
    }
    if (!row.length) return;
    // One item per row, in pieces of about 30 m so each lands in its own cell.
    for (let i = 0; i < row.length; i += 16) {
      const part = row.slice(i, i + 16), m = P(s, part[0].w);
      graveRows.push({ x: m[0], z: m[1], row: part })
    }
  }

  const aisleN = fillCourt(COURTS[0], 4, ['p', 'p', 'g', 'p'], 100);
  const aisleS = fillCourt(COURTS[2], 4, ['p', 'p', 'p', 'p'], 400);
  // Middle court: graves along the west and east strips and round the garden.
  {
    const skip = (s, w) => {
      if (abs(s - GATE_S) < 3.6) return true;
      if (s > GARDEN.s0 - 1.5 && s < GARDEN.s1 + 1.5 && w > GARDEN.w0 - 1.5 && w < GARDEN.w1 + 1.5) return true;
      if (abs(w - TOMB.w) < 3.2 && abs(s - TOMB.s) < 4.5) return true;
      if (w > inner.w1 - CHAPEL.depth - 3.8 && abs(s - GATE_S) < 6.4) return true;
      if (s > GATE_S - 15 && s < GATE_S - 3 && w < inner.w0 + 12) return true;   // lodge
      return false
    };
    for (let s = mid.s0 + 1.2, k = 0; s < mid.s1 - 1; s += 3.1, k++) graveRow(s, inner.w0, inner.w1, 700 + k, skip)
  }
  // Drop any pantheon that strays past the galleries.
  for (let i = pantheons.length - 1; i >= 0; i--) {
    const o = pantheons[i];
    const c = [[-o.W / 2, 0], [o.W / 2, 0], [-o.W / 2, o.D], [o.W / 2, o.D]].map(([X, Z]) => {
      const cs = cos(o.a), sn = sin(o.a);
      return TS(o.x + X * cs - Z * sn, o.z + X * sn + Z * cs)
    });
    if (c.some(([s, w]) => s < inner.s0 - .1 || s > inner.s1 + .1 || w < inner.w0 - .1 || w > inner.w1 + .1)) pantheons.splice(i, 1)
  }
  function drawPantheon(o, detail) {
    const { W, D, H } = o, r = generator(o.seed), g = grounder(o.x, o.z, o.a);
    const y0 = meanGround(g, -W / 2, -.5, W / 2, D) + .22;
    const yT = y0 + H, rise = 1.15 + r() * .5;
    const door = [0x2b2b2d, 0x3a2f27, 0x22282b][floor(r() * 3)];
    localFrame(o.x, o.z, o.a, () => {
      foot(g, -W / 2 - .1, -.12, W / 2 + .1, D, y0, DARKSTONE);
      box(0, y0, D / 2, W, H, D, o.wall);
      // Steps.
      foot(g, -.95, -.75, .95, -.05, y0 - .06, STONE);
      box(0, y0 - .06, -.4, 1.9, .06, .7, 0xc9c5ba);
      box(0, y0 - .02, -.22, 1.9, .02, .26, 0xd7d3c7);
      // Roof.
      if (o.roof < 2) {
        const e = .22;
        quad([-W / 2 - e, yT, -.3], [-W / 2 - e, yT, D + .1], [0, yT + rise, D + .1], [0, yT + rise, -.3], o.tile, .82);
        quad([W / 2 + e, yT, D + .1], [W / 2 + e, yT, -.3], [0, yT + rise, -.3], [0, yT + rise, D + .1], o.tile, 1);
        tri([-W / 2, yT, 0], [W / 2, yT, 0], [0, yT + rise, 0], o.wall, .96);
        quad([-W / 2 - e, yT - .12, -.3], [W / 2 + e, yT - .12, -.3], [W / 2 + e, yT, -.3], [-W / 2 - e, yT, -.3], 0xcfcabd, 1);
        if (detail) {
          box(0, yT + rise - .02, .3, .14, .85, .14, 0xd9d5c9);
          box(0, yT + rise + .45, .3, .5, .12, .14, 0xd9d5c9)
        }
      } else {
        box(0, yT - .02, D / 2 - .05, W + .34, .2, D + .4, 0xd5d1c5);
        box(0, yT + .18, D / 2, W - .2, .1, D - .3, 0xcbc7bb);
        box(0, yT + .28, D / 2, .7, .5, .7, 0xd9d5c9);
        if (detail) {
          box(0, yT + .78, D / 2, .16, 1.1, .16, 0xd9d5c9);
          box(0, yT + 1.18, D / 2, .62, .14, .16, 0xd9d5c9)
        }
      }
      // Door under a stone surround, with a name plate above.
      const dh = min(2.4, H - .3);
      quad([-.78, y0, -.02], [.78, y0, -.02], [.78, y0 + dh + .15, -.02], [-.78, y0 + dh + .15, -.02], 0xc9c5ba, 1);
      quad([-.56, y0, -.04], [.56, y0, -.04], [.56, y0 + dh - .05, -.04], [-.56, y0 + dh - .05, -.04], door, 1);
      if (detail) {
        for (const X of [-.34, -.11, .11, .34]) quad([X - .02, y0 + .15, -.06], [X + .02, y0 + .15, -.06], [X + .02, y0 + dh - .12, -.06], [X - .02, y0 + dh - .12, -.06], 0x16171a, 1);
        quad([-.5, y0 + dh + .25, -.03], [.5, y0 + dh + .25, -.03], [.5, y0 + dh + .5, -.03], [-.5, y0 + dh + .5, -.03], 0x4d4a45, 1);
      }
      // Vases and flowers at the foot of the wall.
      if (detail && !low) for (const X of [-1.05, 1.05]) {
        const f = choose(r, FLOWERS);
        box(X, y0 - .03, -.5, .34, .4, .34, 0xb9b5aa);
        box(X, y0 + .37, -.5, .3, .3, .3, f)
      }
    })
  }
  for (const o of pantheons) {
    site(o.x, o.z, detail => drawPantheon(o, detail));
    const c = [o.x - sin(o.a) * o.D / 2, o.z + cos(o.a) * o.D / 2];
    solid(c[0], c[1], o.W + .3, o.D + .1, o.a)
  }
  function drawGraves(gr, detail) {
    for (const t of gr.row) {
      const p = P(t.s, t.w), y = G(p[0], p[1]) - .02;
      box(p[0], y, p[1], 2.1, .16, 1.05, t.c, A0);
      box(p[0], y + .16, p[1], 1.9, .05, .85, 0xcbc6b8, A0);
      // Headstone (north end of the slab, so at -s).
      const hs = P(t.s - 1.05, t.w);
      if (t.kind === 0) box(hs[0], y, hs[1], .14, .82, .82, t.c === 0x3e3e41 ? 0x2a2a2c : 0xd9d5c9, A0);
      else {
        box(hs[0], y, hs[1], .14, .96, .18, 0xd9d5c9, A0);
        if (detail) box(hs[0], y + .6, hs[1], .14, .15, .62, 0xd9d5c9, A0)
      }
      if (t.f && detail && !low) {
        const fp = P(t.s - .6, t.w);
        box(fp[0], y + .21, fp[1], .5, .12, .5, t.f, A0)
      }
    }
  }

  for (const gr of graveRows) site(gr.x, gr.z, detail => drawGraves(gr, detail));
  // The tomb of Paco de Lucía: a plain white marble slab on a kerb, a headstone
  // with a small dark plaque, flowers, and a cypress behind it.
  const tomb = P(TOMB.s, TOMB.w);
  site(tomb[0], tomb[1], detail => {
    const [x, z] = tomb, y = G(x, z) - .02, a = A0;
    const at = (ds, dw) => P(TOMB.s + ds, TOMB.w + dw);
    box(x, y, z, 2.9, .28, 1.7, 0xd6d2c6, a);
    box(x, y + .28, z, 2.5, .1, 1.3, 0xf2f0ea, a);
    const hd = at(-1.35, 0);
    box(hd[0], y, hd[1], .2, 1.05, 1.25, 0xe9e6de, a);
    // Dark plaque on the headstone, facing the south end of the plot.
    const pl = at(-1.23, 0);
    box(pl[0], y + .55, pl[1], .06, .36, .7, 0x2a2a2d, a);
    if (detail) {
      box(pl[0], y + .94, pl[1], .05, .06, .5, 0xcfa83a, a);
      const fl = at(.9, 0);
      for (const [dw, c] of [[-.45, 0xc2372f], [-.15, 0xf0f0ea], [.15, 0xd9b436], [.45, 0xdd7aa6]]) {
        const q = at(.5, dw);
        box(q[0], y + .38, q[1], .22, .22, .22, c, a)
      }
      for (const dw of [-1.15, 1.15]) {
        const q = at(-1.3, dw);
        box(q[0], y, q[1], .34, .42, .34, 0xb9b5aa, a);
        box(q[0], y + .42, q[1], .3, .3, .3, dw < 0 ? 0xc2372f : 0xf0f0ea, a)
      }
    }
  });
  solid(tomb[0], tomb[1], 2.9, 1.7, A0);

  // ----------------------------------------------------------- the chapel --
  function drawChapel(detail) {
    const W = CHAPEL.width, D = CHAPEL.depth, H = 5.3, rise = 2.5;
    const g = grounder(chapelFront[0], chapelFront[1], chapelA);
    const y0 = meanGround(g, -W / 2, -2.6, W / 2, D) + .3;
    const yT = y0 + H;
    localFrame(chapelFront[0], chapelFront[1], chapelA, () => {
      foot(g, -W / 2 - .15, -.1, W / 2 + .15, D + .1, y0, DARKSTONE);
      box(0, y0, D / 2, W, H, D, WHITE);
      // Ochre skirting.
      for (const [X0, Z0, X1, Z1] of [[-W / 2, -.02, W / 2, -.02], [-W / 2 - .02, 0, -W / 2 - .02, D], [W / 2 + .02, 0, W / 2 + .02, D]])
        quad([X0, y0, Z0], [X1, y0, Z1], [X1, y0 + .8, Z1], [X0, y0 + .8, Z0], 0xb59c6a, .94);
      // Gabled tile roof, ridge along Z, with eaves.
      const e = .45;
      quad([-W / 2 - e, yT - .1, -.5], [-W / 2 - e, yT - .1, D + .3], [0, yT + rise, D + .3], [0, yT + rise, -.5], TILE, .8);
      quad([W / 2 + e, yT - .1, D + .3], [W / 2 + e, yT - .1, -.5], [0, yT + rise, -.5], [0, yT + rise, D + .3], TILE, 1);
      tri([-W / 2, yT, 0], [W / 2, yT, 0], [0, yT + rise, 0], WHITE, .98);
      tri([-W / 2, yT, D], [W / 2, yT, D], [0, yT + rise, D], WHITE, .8);
      // Bell gable (espadaña) rising from the front wall.
      const gy = yT + rise;
      box(0, yT - .2, .18, 3.2, rise + 1.9, .5, WHITE);
      tri([-1.7, gy + 1.65, .4], [1.7, gy + 1.65, .4], [0, gy + 2.7, .4], WHITE, 1);
      tri([-1.7, gy + 1.65, -.1], [1.7, gy + 1.65, -.1], [0, gy + 2.7, -.1], WHITE, 1);
      quad([-1.75, gy + 1.5, -.12], [1.75, gy + 1.5, -.12], [1.75, gy + 1.68, -.12], [-1.75, gy + 1.68, -.12], 0xcfcabd, 1);
      quad([-.38, gy + .25, -.11], [.38, gy + .25, -.11], [.38, gy + 1.15, -.11], [-.38, gy + .25 + .9, -.11], 0x232628, 1);
      arcFace(0, gy + 1.1, -.11, .38, 0x232628, 1);
      cylinder(0, .18, gy + .5, .22, .38, 0x6e5a2b, 8);
      box(0, gy + 2.7, .18, .14, .95, .14, 0xd9d5c9);
      box(0, gy + 3.15, .18, .6, .13, .14, 0xd9d5c9);
      // Porch: a flat roof on two piers over the door.
      box(0, yT - 1.45, -1.3, 5.6, .3, 2.7, 0xd5d1c5);
      for (const X of [-2.55, 2.55]) box(X, y0, -2.35, .55, yT - 1.45 - y0, .55, WHITE);
      box(0, y0 - .1, -1.1, 5.4, .1, 2.6, 0xc9c5ba);
      foot(g, -2.7, -2.5, 2.7, -.1, y0 - .1, STONE);
      // Pointed door, rose window, side windows.
      quad([-1.05, y0, -.03], [1.05, y0, -.03], [1.05, y0 + 2.7, -.03], [-1.05, y0 + 2.7, -.03], 0x3b2d22, 1);
      arcFace(0, y0 + 2.7, -.03, 1.05, 0x3b2d22, .8);
      quad([-1.3, y0, -.02], [1.3, y0, -.02], [1.3, y0 + 2.75, -.02], [-1.3, y0 + 2.75, -.02], 0xcfcabd, 1);
      arcFace(0, y0 + 2.75, -.02, 1.3, 0xcfcabd, .8);
      arcFace(0, yT - .95, -.04, .55, 0x2b3a4a, 1);
      if (detail) {
        for (const sg of [-1, 1]) for (const Z of [2.4, 5.4, 8.4]) {
          const X = sg * (W / 2 + .03);
          quad([X, y0 + 1.9, Z - .45], [X, y0 + 1.9, Z + .45], [X, y0 + 3.9, Z + .45], [X, y0 + 3.9, Z - .45], 0x2b3a4a, 1);
          quad([X + sg * .01, y0 + 3.9, Z - .45], [X + sg * .01, y0 + 3.9, Z + .45], [X + sg * .01, y0 + 3.95, Z + .45], [X + sg * .01, y0 + 3.95, Z - .45], 0xcfcabd, 1)
        }
        // Buttresses along the flanks.
        for (const sg of [-1, 1]) for (const Z of [3.9, 6.9]) box(sg * (W / 2 + .2), y0, Z, .45, yT - y0 - .4, .5, LIME)
      }
    })
  }
  site(chapelFront[0], chapelFront[1], drawChapel);
  {
    const c = [chapelFront[0] - sin(chapelA) * CHAPEL.depth / 2, chapelFront[1] + cos(chapelA) * CHAPEL.depth / 2];
    solid(c[0], c[1], CHAPEL.width + 1, CHAPEL.depth, chapelA)
  }

  // ------------------------------------------------------------- the lodge --
  const lodge = P(GATE_S - 9, inner.w0 + 3.6), HUTC = lodge, hutA = A0 + PI, hutLen = 9, hutWid = 5.4;
  function drawLodge(detail) {
    const L = hutLen, Wd = hutWid, g = grounder(HUTC[0], HUTC[1], hutA);
    const y0 = meanGround(g, -L / 2, -Wd / 2, L / 2, Wd / 2) + .2, H = 3.3, rise = 1.7;
    const yT = y0 + H;
    localFrame(HUTC[0], HUTC[1], hutA, () => {
      foot(g, -L / 2, -Wd / 2, L / 2, Wd / 2, y0, DARKSTONE);
      box(0, y0, 0, L, H, Wd, WHITE);
      // Gabled roof, ridge along the long axis.
      const e = .4;
      quad([-L / 2 - e, yT - .1, -Wd / 2 - e], [L / 2 + e, yT - .1, -Wd / 2 - e], [L / 2 + e, yT + rise, 0], [-L / 2 - e, yT + rise, 0], TILE, .82);
      quad([L / 2 + e, yT - .1, Wd / 2 + e], [-L / 2 - e, yT - .1, Wd / 2 + e], [-L / 2 - e, yT + rise, 0], [L / 2 + e, yT + rise, 0], TILE, 1);
      tri([-L / 2, yT, -Wd / 2], [-L / 2, yT, Wd / 2], [-L / 2, yT + rise, 0], WHITE, .85);
      tri([L / 2, yT, Wd / 2], [L / 2, yT, -Wd / 2], [L / 2, yT + rise, 0], WHITE, .95);
      box(L / 4, yT + .4, -.7, .6, 1.8, .6, 0xcfc9bb);   // chimney
      // Door and windows on the cemetery side (+Z), windows on the road side.
      for (const sg of [1, -1]) {
        const Z = sg * (Wd / 2 + .02);
        for (const X of sg > 0 ? [-3, 3] : [-3, 0, 3]) {
          quad([X - .5, y0 + 1, Z], [X + .5, y0 + 1, Z], [X + .5, y0 + 2.4, Z], [X - .5, y0 + 2.4, Z], 0x2b3a4a, 1);
          quad([X - .58, y0 + 2.4, Z], [X + .58, y0 + 2.4, Z], [X + .58, y0 + 2.5, Z], [X - .58, y0 + 2.5, Z], 0xcfcabd, 1);
          if (detail) quad([X - .02, y0 + 1, Z + sg * .01], [X + .02, y0 + 1, Z + sg * .01], [X + .02, y0 + 2.4, Z + sg * .01], [X - .02, y0 + 2.4, Z + sg * .01], 0xe8e5dc, 1)
        }
      }
      quad([-.55, y0, Wd / 2 + .03], [.55, y0, Wd / 2 + .03], [.55, y0 + 2.3, Wd / 2 + .03], [-.55, y0 + 2.3, Wd / 2 + .03], 0x4d3a2a, 1);
      quad([-.7, y0, Wd / 2 + .02], [.7, y0, Wd / 2 + .02], [.7, y0 + 2.4, Wd / 2 + .02], [-.7, y0 + 2.4, Wd / 2 + .02], 0xcfcabd, 1)
    })
  }
  site(HUTC[0], HUTC[1], drawLodge);
  solid(HUTC[0], HUTC[1], hutLen, hutWid, hutA);

  // ---------------------------------------------------------------- gate --
  const gateP = P(GATE_S, W0);
  function drawGate(detail) {
    const g = grounder(gateP[0], gateP[1], A0);
    localFrame(gateP[0], gateP[1], A0, () => {
      const hw = GATE_OPEN / 2 + .45;
      for (const sg of [-1, 1]) {
        const X = sg * hw, y0 = g(X, 0);
        foot(g, X - .5, -.5, X + .5, .5, y0 + .3, DARKSTONE);
        box(X, y0 + .3, 0, .9, 3.5, .9, WHITE);
        box(X, y0 + 3.7, 0, 1.15, .22, 1.15, LIME);
        box(X, y0 + 3.92, 0, .7, .14, .7, 0xcfcabd);
        if (detail) {
          cylinder(X, 0, y0 + 4.06, .3, .36, 0xd9d5c9, 8)
        }
      }
      // Iron leaves, open: pushed back against the pillars. Bars of a closed
      // gate would block the entrance on screen but not for the car.
      const yb = g(0, 0) + .2;
      for (const sg of [-1, 1]) {
        const X0 = sg * (GATE_OPEN / 2 - .05), X1 = sg * (GATE_OPEN / 2 - 1.5);
        // Leaf folded back at an angle: bars along its length.
        for (let i = 0; i <= 7; i++) {
          const X = X0 + (X1 - X0) * i / 7, Z = -.04 + .0 * i;
          quad([X - .02, yb, Z], [X + .02, yb, Z], [X + .02, yb + 2.1, Z], [X - .02, yb + 2.1, Z], 0x16181b, 1)
        }
        quad([X0, yb + .15, -.04], [X1, yb + .15, -.04], [X1, yb + .25, -.04], [X0, yb + .25, -.04], 0x16181b, 1);
        quad([X0, yb + 1.95, -.04], [X1, yb + 1.95, -.04], [X1, yb + 2.05, -.04], [X0, yb + 2.05, -.04], 0x16181b, 1)
      }
      // Lintel board with pale letter blocks.
      const yl = g(0, 0) + 3.45, hh = hw;
      box(0, yl, 0, hh * 2 + .9, .1, .12, 0x16181b);
      box(0, yl + .1, 0, hh * 2 - .5, .72, .22, 0x2d3236);
      if (detail) for (let i = 0; i < 10; i++) {
        const X = -2.2 + i * .49;
        quad([X - .12, yl + .26, -.12], [X + .12, yl + .26, -.12], [X + .12, yl + .72, -.12], [X - .12, yl + .72, -.12], 0xd8d3c4, 1);
        quad([X - .12, yl + .26, .12], [X + .12, yl + .26, .12], [X + .12, yl + .72, .12], [X - .12, yl + .72, .12], 0xd8d3c4, 1)
      }
      // A cross at the top.
      box(0, yl + .82, 0, .16, .9, .16, 0xd9d5c9);
      box(0, yl + 1.2, 0, .6, .14, .16, 0xd9d5c9)
    })
  }
  site(gateP[0], gateP[1], drawGate);
  for (const sg of [-1, 1]) {
    const c = P(GATE_S + sg * (GATE_OPEN / 2 + .45), W0);
    solid(c[0], c[1], 1.1, 1.1, A0)
  }

  // --------------------------------------------------------------- cypress --
  // Cypresses along the avenue and round the garden, stone pines in the garden.
  const cypresses = [], pines = [];
  (() => {
    const r = generator(909);
    const put = (list, s, w, hh, rr) => {
      const p = P(s, w);
      if (list.some(t => hypot(t.x - p[0], t.z - p[1]) < 3.2)) return;
      list.push({ x: p[0], z: p[1], h: hh, r: rr, seed: floor(r() * 1e6) })
    };
    const cyp = (s, w) => put(cypresses, s, w, 8.5 + r() * 4, .68 + r() * .3);
    // Garden: a ring of cypresses, pines in the lawns.
    for (let s = GARDEN.s0; s <= GARDEN.s1; s += 5) { cyp(s, GARDEN.w0); cyp(s, GARDEN.w1) }
    for (let w = GARDEN.w0 + 5; w < GARDEN.w1; w += 5.5) { cyp(GARDEN.s0, w); cyp(GARDEN.s1, w) }
    for (let i = 0; i < 9; i++) {
      const s = GARDEN.s0 + 3 + r() * (GARDEN.s1 - GARDEN.s0 - 6), w = GARDEN.w0 + 3 + r() * (GARDEN.w1 - GARDEN.w0 - 6);
      if (abs(w - AVE_W) < 4) continue;
      put(pines, s, w, 5.5 + r() * 2.5, 2.2 + r() * .8)
    }
    cyp(TOMB.s - 2.6, TOMB.w + 3); cyp(TOMB.s + 3.4, TOMB.w - 3.6);
    // Entrance walk and the avenue in the courts.
    for (let w = W0 + 6; w < chapelFront[0] * 0 + inner.w1 - CHAPEL.depth - 3; w += 6.2) { cyp(GATE_S - 3, w); cyp(GATE_S + 3, w) }
    for (const c of [COURTS[0], COURTS[2]]) for (let s = c.s0 + 1.5; s < c.s1 - 1; s += 8) { cyp(s, AVE_W - 2.7); cyp(s + 4, AVE_W + 2.7) }
    // Corner trees of the middle court.
    for (const [s, w] of [[mid.s0 + 3, inner.w0 + 3], [mid.s0 + 3, inner.w1 - 3], [mid.s1 - 3, inner.w0 + 3], [mid.s1 - 3, inner.w1 - 3]]) cyp(s, w)
  })();
  function drawCypress(t, detail) {
    const r = generator(t.seed), g = G(t.x, t.z);
    const n = lite ? 4 : low ? 5 : 7, lean = (r() - .5) * .35;
    const prof = detail && !low
      ? [[0, .5], [.1, 1.04], [.34, 1], [.62, .74], [.84, .42], [1, 0]]
      : [[0, .6], [.18, 1], [.58, .78], [1, 0]];
    const greens = [0x2c4a2e, 0x2f5031, 0x294429];
    const base = greens[t.seed % 3];
    let prev;
    for (const [fy, fr] of prof) {
      const y = g - .3 + fy * t.h, rad = t.r * fr, ring = [];
      for (let i = 0; i < n; i++) {
        const a = i * PI * 2 / n + t.seed * .001;
        ring.push([t.x + lean * fy * t.h * .25 + rad * cos(a), y, t.z + rad * sin(a)])
      }
      if (prev) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(prev[i], prev[j], ring[j], ring[i], base, .78 + .3 * sin(i * 2.1 + t.seed) + (fy > .5 ? .1 : 0))
      }
      prev = ring
    }
  }
  for (const t of cypresses) site(t.x, t.z, detail => drawCypress(t, detail));
  function drawPine(t, detail) {
    const g = G(t.x, t.z), r = generator(t.seed), lean = (r() - .5) * .5;
    cylinder(t.x, t.z, g - .3, .26, t.h * .72, 0x5a4632, 6);
    const n = lite ? 5 : 7;
    for (const [dx, dz, k] of [[0, 0, 1], [lean * 1.4, -lean, .72], [-lean, lean * 1.6, .66]])
      blob(t.x + dx * 1.6, g + t.h * (.8 + (1 - k) * .1), t.z + dz * 1.6, t.r * k, t.h * .17 * k + .5, t.r * k, 0x3f6a34, n)
  }
  for (const t of pines) site(t.x, t.z, detail => drawPine(t, detail));
  const lamps = [];
  for (const c of COURTS) for (let s = c.s0 + 4; s < c.s1; s += 18) lamps.push(P(s, AVE_W - 2.2));
  for (const [x, z] of lamps) site(x, z, () => {
    const y = G(x, z);
    cylinder(x, z, y, .08, 3.3, 0x1f2326, 6);
    box(x, y + 3.3, z, .4, .32, .4, 0xe8dca8);
    box(x, y + 3.62, z, .52, .08, .52, 0x1f2326)
  });
  // Stone benches round the garden.
  for (const [s, w] of [[GARDEN.s0 + 1.5, AVE_W - 7], [GARDEN.s0 + 1.5, AVE_W + 7], [GARDEN.s1 - 1.5, AVE_W - 7], [GARDEN.s1 - 1.5, AVE_W + 7]]) {
    const p = P(s, w);
    site(p[0], p[1], () => { const y = G(p[0], p[1]); box(p[0], y + .35, p[1], .5, .12, 1.8, 0xcfc8b6, A0); box(p[0], y, p[1] + 0, .4, .36, 1.5, 0xb4b0a5, A0) })
  }
  // Calvary cross at the centre of the garden.
  const calvary = P((GARDEN.s0 + GARDEN.s1) / 2, AVE_W);
  site(calvary[0], calvary[1], () => {
    const [x, z] = calvary, y = G(x, z) + .02;
    for (let i = 0; i < 3; i++) box(x, y + i * .24, z, 3.2 - i * .7, .26, 3.2 - i * .7, 0xc9c5ba - i * 0x010101, A0);
    box(x, y + .72, z, .6, 2.6, .6, 0xcfcabd, A0);
    box(x, y + 3.2, z, .5, 2.3, .5, 0xd9d5c9, A0);
    box(x, y + 4.4, z, 1.8, .45, .5, 0xd9d5c9, A0)
  });
  solid(calvary[0], calvary[1], 3.2, 3.2, A0);

  // ------------------------------------------------- parked cars on the road --
  function miniCar(x, z, a, paint, detail) {
    const y = G(x, z) + .05, dark = 0x1f2326, cabin = 0x303c44;
    box(x, y + .28, z, 1.78, .62, 4.1, paint, a);
    const cx = x + sin(a) * -.18, cz = z + cos(a) * -.18;
    box(cx, y + .9, cz, 1.58, .5, 2.2, cabin, a);
    box(cx, y + 1.38, cz, 1.5, .08, 1.9, paint, a);
    if (detail) for (const [sx, sz] of [[-.8, -1.3], [.8, -1.3], [.8, 1.3], [-.8, 1.3]]) {
      const wx = x + cos(a) * sx - sin(a) * sz, wz = z + sin(a) * sx + cos(a) * sz;
      box(wx, y, wz, .22, .6, .62, dark, a)
    }
  }
  const cars = [];
  (() => {
    const r = generator(31);
    const ca = atan2(-D[0], D[1]);
    for (let s = S0 - 2; s < S1 + 4; s += 5.6) {
      if (r() > .62) continue;
      const p = P(s, -3.15);
      cars.push({ x: p[0], z: p[1], a: ca + (r() < .5 ? 0 : PI) + (r() - .5) * .05, paint: parkingColors[floor(r() * parkingColors.length)] })
    }
  })();
  for (const c of cars) {
    site(c.x, c.z, detail => miniCar(c.x, c.z, c.a, c.paint, detail));
    solid(c.x, c.z, 1.82, 4.2, c.a)
  }

  // --------------------------------------------------------- ground paint --
  const PAVE = '#c9c2ae', PATH = '#d9d3c1', PLAZA = '#cdc6b3', ASPHALT = '#5f6062', LAWN = '#7d9a53', LAWN2 = '#74924c';
  const trace = (c, poly) => { c.beginPath(); poly.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.closePath() };
  const rect = (c, s0, w0, s1, w1) => trace(c, [P(s0, w0), P(s1, w0), P(s1, w1), P(s0, w1)]);
  const fill = (c, s0, w0, s1, w1, color) => { c.fillStyle = color; rect(c, s0, w0, s1, w1); c.fill() };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > bounds.x1 + 4 || x + 120 < bounds.x0 - 4 || z > bounds.z1 + 4 || z + 120 < bounds.z0 - 4) return;
    c.save();
    // Road side: sidewalk and a parallel parking lane.
    fill(c, S0 - 7, -1.9, S1 + 7, W0 + .2, '#cfc8b5');
    fill(c, S0 - 7, -4.4, S1 + 7, -1.9, ASPHALT);
    c.fillStyle = '#e4e1d4';
    for (let s = S0 - 7; s <= S1 + 7; s += 5.6) { rect(c, s, -4.4, s + .1, -2.2); c.fill() }
    // The ground inside the wall, then the courts' aisles and the avenue.
    fill(c, S0, W0, S1, W1, PAVE);
    fill(c, S0, AVE_W - 1.6, S1, AVE_W + 1.6, PATH);
    for (const co of [COURTS[0], COURTS[2]]) {
      const nU = 4, a = (co.s1 - co.s0 - nU * UNIT) / (nU + 1);
      for (let u = 0; u <= nU; u++) {
        const sa = co.s0 + (a + UNIT) * u;
        fill(c, sa, inner.w0, sa + a, inner.w1, PAVE);
        fill(c, sa + a / 2 - 1.1, inner.w0, sa + a / 2 + 1.1, inner.w1, PATH)
      }
    }
    // Middle court: lawn, crossed by paths, and the entrance walk.
    fill(c, GARDEN.s0, GARDEN.w0, GARDEN.s1, GARDEN.w1, LAWN);
    for (let i = 0; i < 6; i++) fill(c, GARDEN.s0 + 2 + i * 3.4, GARDEN.w0 + 2, GARDEN.s0 + 3.5 + i * 3.4, GARDEN.w1 - 2, LAWN2);
    fill(c, GARDEN.s0, AVE_W - 1.2, GARDEN.s1, AVE_W + 1.2, PATH);
    fill(c, (GARDEN.s0 + GARDEN.s1) / 2 - 1.2, GARDEN.w0, (GARDEN.s0 + GARDEN.s1) / 2 + 1.2, GARDEN.w1, PATH);
    fill(c, GATE_S - 1.7, W0 - 3.5, GATE_S + 1.7, inner.w1 - CHAPEL.depth - 1.5, PATH);
    fill(c, GATE_S - 6, W0 - 4, GATE_S + 6, W0 + 8, PLAZA);
    c.beginPath(); c.arc(...calvary, 4.8, 0, PI * 2); c.fillStyle = PLAZA; c.fill();
    // Walks beside the galleries: a cleaner strip under the roofs.
    fill(c, S0 + T, W0 + T, S1 - T, W0 + EDGE_IN, '#d3ccb9');
    fill(c, S0 + T, W1 - EDGE_IN, S1 - T, W1 - T, '#d3ccb9');
    fill(c, S0 + T, W0 + T, S0 + EDGE_IN, W1 - T, '#d3ccb9');
    fill(c, S1 - EDGE_IN, W0 + T, S1 - T, W1 - T, '#d3ccb9');
    for (const cs of CROSS_S) fill(c, cs - CROSS_T / 2, W0 + T, cs + CROSS_T / 2, W1 - T, '#d3ccb9');
    c.restore()
  };

  return { plot: PLOT, rect: WALL, inner, courts: COURTS, galleries, pantheons, graveRows, cypresses, pines, cars, solids, gate: gateP, P, TS, GATE_S }
})();

export { cementerio };
