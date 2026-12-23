import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { insideRing, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { T, add, blob, box, cells, cylinder, polygon, quad, scene, tri } from '../scene/world.js';
import { grove, palm, tuft } from '../scene/vegetation.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { seat, tube, waterfrontSigns } from '../scene/waterfront.js';
import { roadWidth } from '../scene/markings.js';
import { foliageTint, streetPoint } from './paseo.js';
import { roundaboutSign } from '../scene/streetlife.js';
register({ get camara() { return camara } });

// Cámara de Comercio del Campo de Gibraltar and the stretch of the Paseo de la
// Cornisa / Avenida Juan Pérez Arriete beside it (Algeciras, 36.1426 N 5.4471 W).
//
// The pavilion (OSM way 'Cámara de Comercio del Campo de Gibraltar', architect
// Fernando Visedo Manzanares, opened February 2006) is a long two-sided glass
// box under a deep dark fascia, standing on a grassed bank with a terrace in
// front of its west face, a timber-railed stair at one end, a ramp to the car
// park below and a green mesh fence round the plot. The cadastral footprint
// (core plus a north-east annex) is kept for collision; the generic block is
// replaced here. The terrace, fascia, stair, bank and fence follow the
// Wikimedia Commons photograph 'Cámara comercio Algeciras.JPG' (Falconaumanni,
// CC BY-SA 3.0) and the plan and views of the Paseo Cornisa on Commons. The
// outline was measured from OpenStreetMap and the cadastre. Those images were
// used only as references; no photograph or texture is bundled. The annex, the
// back of the building and the interior are interpretations.
const camara = (() => {
  const G = (x, z) => elevation(x, z);
  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // ------------------------------------------------------------- frame --
  // S runs south along the long axis of the pavilion, W runs west, towards
  // the avenue and the terrace. Local Z of localFrame() is W.
  const O = [-636.65, -1399.35], U = [.1948, .9808], V = [-.9808, .1948];
  const A = atan2(U[1], U[0]);
  const P = (s, w) => [O[0] + U[0] * s + V[0] * w, O[1] + U[1] * s + V[1] * w];
  const TS = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * V[0] + (z - O[1]) * V[1]];
  const GL = (s, w) => G(...P(s, w));
  const frame = fn => localFrame(O[0], O[1], A, fn);

  // Finished floor of the terrace and the pavilion.
  const D = 16.3;
  const SLAB = { s0: -23.2, s1: 22.9, w0: -12.7, w1: 12.7 };
  const CORE = { s0: -22, s1: 18.6, w0: -11.5, w1: 6 };
  const SOFFIT = D + 3.5, ROOF = D + 3.95, TOP = D + 4.9;

  // Cadastral footprint of the whole building, as drawn in city.js.
  const CADASTRE = [-606.8, -1426.8, -606.9, -1422, -601.3, -1423.3, -600.9, -1421.7, -607, -1420.3, -607.1, -1419.2,
    -603.2, -1417.5, -604, -1415.6, -597.4, -1412.5, -587.2, -1434.9, -593.7, -1438, -598, -1428.7, -600.5, -1440.4,
    -631.2, -1433.9, -629.6, -1426.5, -647.7, -1422.6, -638.6, -1379.9, -620.5, -1383.8, -628.7, -1422.2];
  // The north-east annex: the cadastral outline east of the glass pavilion.
  const ANNEX = [[-628.7, -1422.2], [-606.8, -1426.8], [-606.9, -1422], [-601.3, -1423.3], [-600.9, -1421.7],
    [-607, -1420.3], [-607.1, -1419.2], [-603.2, -1417.5], [-604, -1415.6], [-597.4, -1412.5], [-587.2, -1434.9],
    [-593.7, -1438], [-598, -1428.7], [-600.5, -1440.4], [-631.2, -1433.9], [-629.6, -1426.5]].map(p => TS(...p));
  const annexFloor = (() => {
    let h = 0;
    for (const [s, w] of ANNEX) h = max(h, GL(s, w));
    return h + .25
  })();
  const ANNEX_ROOF = annexFloor + 3.45;

  // Plot boundary and the openings through it, in S, W.
  const FENCE = [[-39, 22.5], [21, 22.5], [33, 19.5], [33, -12], [12, -26], [0, -38], [-8, -47], [-20, -59],
    [-24, -62], [-39, -62], [-39, 22.5]];
  const TRENCH = { s0: 7.5, s1: 12, w0: 13.5, w1: 22.5 };
  const STAIR = { s0: 22.5, s1: 33, w0: 0, w1: 3 };

  // The cadastre box and its mapped neighbours are replaced here. The old
  // footprint still blocks movement through roam.js.
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (abs(p[0] + 606.8) < .05 && abs(p[1] + 1426.8) < .05) return;
    return cadastral(h, p, detail, style)
  };

  // ------------------------------------------------------------ helpers --
  const wall = (s0, w0, s1, w1, y0, y1, c, f = 1) =>
    quad([s0, y0, w0], [s1, y0, w1], [s1, y1, w1], [s0, y1, w0], c, f);
  // Wall of a ring whose foot follows the ground.
  const footing = (s0, w0, s1, w1, top, c, f = 1) =>
    quad([s0, GL(s0, w0) - .5, w0], [s1, GL(s1, w1) - .5, w1], [s1, top, w1], [s0, top, w0], c, f);
  // Teal-green glazing: the shared glass panel is blue, so pull it towards green.
  const glass = (s0, w0, s1, w1, y0, y1, pane = 6.4) => {
    const d = hypot(s1 - s0, w1 - w0), first = frontTint.length;
    front([s0, y0, w0], [s1, y0, w1], [s1, y1, w1], [s0, y1, w0], 61, max(1, d / pane), 1, 1);
    for (let j = first; j < frontTint.length; j += 3) {
      frontTint[j] *= .86; frontTint[j + 1] *= 1.08; frontTint[j + 2] *= .88
    }
  };
  const rectLoop = (r, y) => [[r.s0, y, r.w0], [r.s1, y, r.w0], [r.s1, y, r.w1], [r.s0, y, r.w1]];
  // A flat horizontal rectangle at height y (local coordinates).
  const slab = (s0, w0, s1, w1, y, c, f = 1) => quad([s0, y, w0], [s1, y, w0], [s1, y, w1], [s0, y, w1], c, f);

  const charcoal = 0x23272b, charcoalEdge = 0x3a3f45, cream = 0xd8d3c6, concrete = 0xa7a59d, concreteDark = 0x77766f;
  const steel = 0xb4b8b5, timber = 0x7b5a3c, fenceGreen = 0x1f4d34;

  // ---------------------------------------------------------- the bank --
  // The glass pavilion stands on a grass bank that rises about three metres
  // from the pavement to the terrace. Height as a function of the distance
  // outside the slab.
  const bank = (s, w) => {
    const ds = max(SLAB.s0 - s, 0, s - SLAB.s1), dw = max(SLAB.w0 - w, 0, w - SLAB.w1);
    return D - .55 - .34 * hypot(ds, dw)
  };
  const inside = (r, s, w) => s >= r.s0 - .01 && s <= r.s1 + .01 && w >= r.w0 - .01 && w <= r.w1 + .01;
  const bankSurface = (s, w) => max(GL(s, w) + .05, bank(s, w));

  function drawBank(detail) {
    const step = 1.5, S0 = -30, S1 = 36, W0 = -18, W1 = 24;
    const nS = (S1 - S0) / step + 1, nW = (W1 - W0) / step + 1;
    const h = new Float32Array(nS * nW);
    for (let i = 0; i < nS; i++) for (let j = 0; j < nW; j++) h[i * nW + j] = bankSurface(S0 + i * step, W0 + j * step);
    const greens = [0x66863f, 0x628440, 0x688842, 0x648640, 0x6a8a43];
    for (let i = 0; i < nS - 1; i++) for (let j = 0; j < nW - 1; j++) {
      const s = S0 + i * step, w = W0 + j * step, m = [s + step / 2, w + step / 2];
      if (inside(TRENCH, ...m) || inside(STAIR, ...m)) continue;
      // Under the deck the bank is never seen.
      if (m[0] > SLAB.s0 && m[0] < SLAB.s1 && m[1] > SLAB.w0 && m[1] < SLAB.w1) continue;
      const a = h[i * nW + j], b = h[(i + 1) * nW + j], c = h[(i + 1) * nW + j + 1], d = h[i * nW + j + 1];
      if (max(a, b, c, d) < GL(m[0], m[1]) + .1) continue;
      const color = greens[floor(abs(sin(i * 12.9898 + j * 78.233) * 43758.5453)) % 5];
      const pa = [s, a, w], pb = [s + step, b, w], pc = [s + step, c, w + step], pd = [s, d, w + step];
      if ((i + j) % 2) { tri(pa, pb, pc, color); tri(pa, pc, pd, color) }
      else { tri(pa, pb, pd, color); tri(pb, pc, pd, color) }
    }
    // Concrete cheeks of the ramp and of the cutting for the stair. Each rises
    // to the surface of the bank beside it.
    const cheek = (s0, w0, s1, w1) => {
      const n = max(1, Math.round(hypot(s1 - s0, w1 - w0) / step));
      for (let i = 0; i < n; i++) {
        const a = [s0 + (s1 - s0) * i / n, w0 + (w1 - w0) * i / n], b = [s0 + (s1 - s0) * (i + 1) / n, w0 + (w1 - w0) * (i + 1) / n];
        const ta = max(GL(...a) + .05, bank(...a)), tb = max(GL(...b) + .05, bank(...b));
        if (max(ta - GL(...a), tb - GL(...b)) < .12) continue;
        quad([a[0], GL(...a) - .3, a[1]], [b[0], GL(...b) - .3, b[1]], [b[0], tb, b[1]], [a[0], ta, a[1]], concrete, .94)
      }
    };
    cheek(TRENCH.s0, TRENCH.w0, TRENCH.s0, TRENCH.w1);
    cheek(TRENCH.s1, TRENCH.w0, TRENCH.s1, TRENCH.w1);
    cheek(STAIR.s0, STAIR.w0, STAIR.s1, STAIR.w0);
    cheek(STAIR.s0, STAIR.w1, STAIR.s1, STAIR.w1);
    // End wall of the ramp, below the terrace, with the roller shutter.
    const eW = TRENCH.w0;
    const base = GL(TRENCH.s0, eW), top = bank(TRENCH.s0, eW);
    wall(TRENCH.s0, eW, TRENCH.s1, eW, base - .3, top, concrete, 1);
    const door = (TRENCH.s0 + TRENCH.s1) / 2;
    wall(door - 1.85, eW - .02, door + 1.85, eW - .02, base, base + 2.35, 0x2c3234);
    wall(door - 1.95, eW - .03, door + 1.95, eW - .03, base + 2.35, base + 2.6, concreteDark);
    if (detail) for (let y = base + .12; y < base + 2.3; y += .13)
      wall(door - 1.85, eW - .04, door + 1.85, eW - .04, y, y + .04, 0x454c4e);
    for (const s of [door - 1.92, door + 1.92]) box(s, base, eW - .02, .12, 2.62, .12, 0x8f938f)
  }

  // ------------------------------------------------------------ deck etc. --
  function drawTerrace(detail) {
    // Slab edge beam, flush with the face of the bank.
    for (const [s0, w0, s1, w1] of [[SLAB.s0, SLAB.w1, SLAB.s1, SLAB.w1], [SLAB.s1, SLAB.w1, SLAB.s1, SLAB.w0]])
      wall(s0, w0, s1, w1, D - .55, D, 0xaaa89f, .96);
    // Deck paving: grey flags with a darker joint every three metres.
    slab(SLAB.s0, CORE.w1, SLAB.s1, SLAB.w1, D, 0xb2aea4);
    slab(CORE.s1, SLAB.w0, SLAB.s1, CORE.w1, D, 0xb2aea4);
    if (detail) {
      for (let s = SLAB.s0 + 1.5; s < SLAB.s1; s += 3) quad([s - .012, D + .006, CORE.w1], [s + .012, D + .006, CORE.w1],
        [s + .012, D + .006, SLAB.w1], [s - .012, D + .006, SLAB.w1], 0x8d897f);
      for (let w = CORE.w1 + 1.6; w < SLAB.w1; w += 1.6) quad([SLAB.s0, D + .006, w - .012], [SLAB.s1, D + .006, w - .012],
        [SLAB.s1, D + .006, w + .012], [SLAB.s0, D + .006, w + .012], 0x8d897f)
    }
  }

  function drawPavilion(detail) {
    const sw = CORE.w1, ss = CORE.s1;
    // Glass curtain wall: teal panes between aluminium mullions.
    glass(CORE.s0, sw, ss, sw, D + .12, SOFFIT - .02);
    glass(ss, sw, ss, CORE.w0, D + .12, SOFFIT - .02, 4.8);
    glass(CORE.s0, CORE.w0, CORE.s0, sw, D + .12, SOFFIT - .02, 4.8);
    glass(ss, CORE.w0, CORE.s0, CORE.w0, D + .12, SOFFIT - .02);
    // Low aluminium cill, mullion lines, and the dark shell behind the glass.
    for (const [s0, w0, s1, w1] of [[CORE.s0, sw, ss, sw], [ss, sw, ss, CORE.w0], [CORE.s0, CORE.w0, CORE.s0, sw],
      [ss, CORE.w0, CORE.s0, CORE.w0]]) {
      wall(s0, w0, s1, w1, D, D + .13, 0x3b4347);
      wall(s0, w0, s1, w1, SOFFIT - .1, SOFFIT, 0x3b4347)
    }
    // The entrance: a pair of glazed doors in the west face under the sign.
    const door = -3.2;
    box(door, D, sw + .05, 3.4, .06, .22, 0xcfcfc8);
    for (const s of [door - 1.7, door - .02, door + 1.7]) box(s, D + .06, sw + .06, .09, 2.45, .09, 0xc8cbc7);
    box(door, D + 2.5, sw + .06, 3.5, .1, .1, 0xc8cbc7);
    wall(door - 1.62, sw + .08, door - .1, sw + .08, D + .1, D + 2.46, 0x1a252a);
    wall(door + .06, sw + .08, door + 1.62, sw + .08, D + .1, D + 2.46, 0x1a252a);
    for (const s of [door - .28, door + .24]) box(s, D + 1, sw + .12, .035, .8, .035, 0xe5e6e0);
    // Mat and light-grey threshold slab at the entrance.
    slab(door - 2, sw, door + 2, sw + 1.3, D + .01, 0x8a8e8b);

    // Roof slab and the fascia that runs round it.
    const r = SLAB, k = .22;
    slab(r.s0, r.w0, r.s1, r.w1, ROOF, 0x5a5e60);
    // Soffit of the overhang, seen from the terrace.
    slab(r.s0, CORE.w1, r.s1, r.w1, SOFFIT, cream);
    slab(CORE.s1, r.w0, r.s1, CORE.w1, SOFFIT, cream);
    const outer = [[r.s0, r.w1], [r.s1, r.w1], [r.s1, r.w0], [r.s0, r.w0]];
    const inner = [[r.s0 + k, r.w1 - k], [r.s1 - k, r.w1 - k], [r.s1 - k, r.w0 + k], [r.s0 + k, r.w0 + k]];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [outer[i], outer[(i + 1) % 4]], [c, d] = [inner[i], inner[(i + 1) % 4]];
      // outer face, drip edge under the fascia, parapet inner face and coping
      wall(a[0], a[1], b[0], b[1], SOFFIT, TOP, charcoal, [1.02, .84, .74, .78][i]);
      wall(a[0], a[1], b[0], b[1], SOFFIT - .002, SOFFIT + .07, 0xcdc7b8);
      wall(c[0], c[1], d[0], d[1], ROOF, TOP, 0x383c40);
      quad([a[0], TOP, a[1]], [b[0], TOP, b[1]], [d[0], TOP, d[1]], [c[0], TOP, c[1]], 0x4a4f55)
    }
    if (detail) {
      // Joints of the cladding panels along the west and south fascia.
      for (let s = r.s0 + 3.4; s < r.s1 - .1; s += 3.4)
        quad([s - .018, SOFFIT + .07, r.w1 + .008], [s + .018, SOFFIT + .07, r.w1 + .008],
          [s + .018, TOP - .02, r.w1 + .008], [s - .018, TOP - .02, r.w1 + .008], charcoalEdge);
      for (let w = r.w0 + 3.4; w < r.w1 - .1; w += 3.4)
        quad([r.s1 + .008, SOFFIT + .07, w - .018], [r.s1 + .008, SOFFIT + .07, w + .018],
          [r.s1 + .008, TOP - .02, w + .018], [r.s1 + .008, TOP - .02, w - .018], charcoalEdge);
      for (let s = r.s0 + 3.4; s < r.s1 - .1; s += 3.4)
        quad([s - .018, SOFFIT + .07, r.w0 - .008], [s + .018, SOFFIT + .07, r.w0 - .008],
          [s + .018, TOP - .02, r.w0 - .008], [s - .018, TOP - .02, r.w0 - .008], 0x30353a);
      // Roof plant: two air handlers, a service hatch and small vents.
      box(-8.5, ROOF, -4.5, 3, 1.15, 1.8, 0xc9ccc7);
      box(-8.5, ROOF + 1.15, -4.5, 3.1, .08, 1.9, 0x8f9391);
      box(-3.5, ROOF, -6, 2.6, 1.05, 1.6, 0xc9ccc7);
      box(-3.5, ROOF + 1.05, -6, 2.7, .08, 1.7, 0x8f9391);
      box(-14, ROOF, -2, 2.4, 2.3, 2.8, 0xb7bab4);
      box(-14, ROOF + 2.3, -2, 2.5, .1, 2.9, 0x4d5154);
      for (const s of [-10.2, -4.9]) box(s, ROOF, 8, .9, .55, .9, 0x6f7477)
    }
  }

  // Aluminium and timber balustrade round the terrace.
  function drawRail(detail) {
    const y0 = D, hh = 1.06;
    const runs = [[SLAB.s0 + .3, SLAB.w1 - .22, SLAB.s1 - .22, SLAB.w1 - .22],
      [SLAB.s1 - .22, SLAB.w1 - .22, SLAB.s1 - .22, STAIR.w1 + .6],
      [SLAB.s1 - .22, STAIR.w0 - .6, SLAB.s1 - .22, SLAB.w0 + .3]];
    for (const [s0, w0, s1, w1] of runs) {
      const L = hypot(s1 - s0, w1 - w0), n = max(1, Math.round(L / 1.95));
      for (let i = 0; i <= n; i++) {
        const t = i / n, s = s0 + (s1 - s0) * t, w = w0 + (w1 - w0) * t;
        box(s, y0, w, .07, hh, .07, steel);
        if (detail && i < n) {
          const s2 = s0 + (s1 - s0) * (i + 1) / n, w2 = w0 + (w1 - w0) * (i + 1) / n;
          for (const y of [.3, .56, .82]) wall(s, w, s2, w2, y0 + y, y0 + y + .018, 0xa9aeab)
        }
      }
      if (!detail) wall(s0, w0, s1, w1, y0 + .2, y0 + hh - .1, 0xaeb3b0, .9);
      // Timber handrail.
      quad([s0, y0 + hh, w0 - .045], [s1, y0 + hh, w1 - .045], [s1, y0 + hh, w1 + .045], [s0, y0 + hh, w0 + .045], timber);
      wall(s0, w0 - .045, s1, w1 - .045, y0 + hh - .07, y0 + hh, 0x5f452e);
      wall(s0, w0 + .045, s1, w1 + .045, y0 + hh - .07, y0 + hh, 0x6b4d33)
    }
  }

  // Stair from the terrace to the pavement at the south end.
  function drawStair(detail) {
    const w = (STAIR.w0 + STAIR.w1) / 2, half = .95;
    const foot = GL(STAIR.s1 - 2.4, w) + .06;
    const n = Math.round((D - foot) / .175), rise = (D - foot) / n, tread = .3;
    for (let i = 0; i < n; i++) {
      const s = SLAB.s1 + i * tread, top = D - (i + 1) * rise;
      box(s + tread / 2, top - .5, w, tread, .5, half * 2, 0xb9b6ad);
      wall(s, w - half, s, w + half, top, top + rise, 0x9e9b92, .88)
    }
    const run = n * tread;
    // Side stringers, steel posts and the timber handrails.
    for (const side of [-1, 1]) {
      const W = w + side * (half + .05);
      quad([SLAB.s1, D - .5, W], [SLAB.s1 + run, foot - .55, W], [SLAB.s1 + run, foot, W], [SLAB.s1, D, W], 0x8e8c85, .9);
      const a = [SLAB.s1, D + .95, W], b = [SLAB.s1 + run, foot + .95, W];
      quad([a[0], a[1], a[2] - .045], [b[0], b[1], b[2] - .045], [b[0], b[1], b[2] + .045], [a[0], a[1], a[2] + .045], timber);
      for (let i = 0; i <= n; i += 3) box(SLAB.s1 + i * tread, D - i * rise, W, .06, .96, .06, steel);
      if (detail) for (const f of [.3, .6]) {
        const q0 = [SLAB.s1, D + .95 * f, W], q1 = [SLAB.s1 + run, foot + .95 * f, W];
        quad([q0[0], q0[1], q0[2] - .01], [q1[0], q1[1], q1[2] - .01], [q1[0], q1[1] + .02, q1[2] + .01],
          [q0[0], q0[1] + .02, q0[2] + .01], 0xa9aeab)
      }
    }
    // Landing at the foot, with grey flags.
    slab(SLAB.s1 + run, w - 1.2, STAIR.s1, w + 1.2, foot + .01, 0xaaa69b)
  }

  // Plinth, ventilation louvres and the north-east annex.
  function drawPlinth(detail) {
    // Concrete beam under the slab edge on the north and east sides, where
    // the ground stays close to the terrace and no bank hides it.
    for (const [s0, w0, s1, w1] of [[SLAB.s0, SLAB.w1, SLAB.s0, SLAB.w0], [SLAB.s0, SLAB.w0, SLAB.s1, SLAB.w0]]) {
      const n = max(1, Math.ceil(hypot(s1 - s0, w1 - w0) / 6));
      for (let i = 0; i < n; i++) {
        const a = [s0 + (s1 - s0) * i / n, w0 + (w1 - w0) * i / n], b = [s0 + (s1 - s0) * (i + 1) / n, w0 + (w1 - w0) * (i + 1) / n];
        footing(a[0], a[1], b[0], b[1], D - .02, concrete, .88)
      }
    }
    if (detail) {
      // Louvred vents of the car park on the east side.
      for (let s = -17; s < 14; s += 7.2) {
        const g = GL(s, SLAB.w0);
        if (D - g < 1.15) continue;
        wall(s, SLAB.w0 - .02, s + 3.4, SLAB.w0 - .02, g + .25, g + .95, 0x2a2f31);
        for (let y = g + .32; y < g + .92; y += .12) wall(s, SLAB.w0 - .04, s + 3.4, SLAB.w0 - .04, y, y + .04, 0x5d6567)
      }
    }
  }

  function drawAnnex(detail) {
    const ring = ANNEX, n = ring.length;
    let sign = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = ring[i], [c, d] = ring[(i + 1) % n];
      sign += a * d - c * b
    }
    sign = Math.sign(sign);
    for (let i = 0; i < n; i++) {
      const [s0, w0] = ring[i], [s1, w1] = ring[(i + 1) % n];
      const len = hypot(s1 - s0, w1 - w0);
      if (len < .6) continue;
      // The short seam against the glass pavilion carries no front.
      if (w0 > -13 && w1 > -13 && s0 > -26 && s1 > -26) continue;
      const g0 = GL(s0, w0), g1 = GL(s1, w1);
      const light = .8 + .22 * ((w1 - w0) / len * sign);
      quad([s0, g0 - .5, w0], [s1, g1 - .5, w1], [s1, ANNEX_ROOF - 1.05, w1], [s0, ANNEX_ROOF - 1.05, w0], 0xe3dfd3, light);
      if (len > 2.4) {
        const y0 = annexFloor + .8, y1 = annexFloor + 2.35;
        if (y0 > g0 && y0 > g1) {
          const inset = .06;
          const nx = (w1 - w0) / len * sign, nz = -(s1 - s0) / len * sign;
          const first = frontTint.length;
          front([s0 + nx * inset, y0, w0 + nz * inset], [s1 + nx * inset, y0, w1 + nz * inset],
            [s1 + nx * inset, y1, w1 + nz * inset], [s0 + nx * inset, y1, w0 + nz * inset], 61, max(1, len / 4.8), 1, light);
          for (let j = first; j < frontTint.length; j += 3) {
            frontTint[j] *= .86; frontTint[j + 1] *= 1.08; frontTint[j + 2] *= .88
          }
        }
      }
      // Dark fascia with a pale drip edge, like the pavilion.
      quad([s0, ANNEX_ROOF - 1.05, w0], [s1, ANNEX_ROOF - 1.05, w1], [s1, ANNEX_ROOF + .45, w1], [s0, ANNEX_ROOF + .45, w0], charcoal, light);
      wall(s0, w0, s1, w1, ANNEX_ROOF - 1.07, ANNEX_ROOF - .99, 0xcdc7b8)
    }
    polygon(ring.flat(), ANNEX_ROOF - .02, 0x585c5f);
    polygon(ring.flat(), ANNEX_ROOF + .45, 0x4a4f55);
    if (detail) {
      box(-27, ANNEX_ROOF, -24, 2.6, 1, 1.6, 0xc9ccc7);
      box(-25, ANNEX_ROOF, -37, 1.4, 1.4, 1.4, 0xb7bab4);
      box(-24, ANNEX_ROOF, -18, 1.2, .5, 1.2, 0x6f7477)
    }
  }

  // ------------------------------------------------------------- fence --
  // Welded green mesh panels 2 m high, steel posts every 2.5 m, a sliding gate
  // over the ramp and a small gate at the foot of the stair.
  const GATE_RAMP = [TRENCH.s0 - .2, TRENCH.s1 + .2], GATE_STAIR = [.1, 2.9];
  const gated = (k, a, b) => {
    const s = (a[0] + b[0]) / 2, w = (a[1] + b[1]) / 2;
    return k === 0 && s > GATE_RAMP[0] && s < GATE_RAMP[1] || k === 2 && w > GATE_STAIR[0] && w < GATE_STAIR[1]
  };
  function drawFence(detail) {
    const mesh = (s0, w0, s1, w1) => {
      const y0 = GL(s0, w0), y1 = GL(s1, w1);
      const first = frontTint.length;
      front([s0, y0 + .08, w0], [s1, y1 + .08, w1], [s1, y1 + 2.08, w1], [s0, y0 + 2.08, w0], 64, hypot(s1 - s0, w1 - w0) / 2.5, 1, 1);
      for (let j = first; j < frontTint.length; j += 3) {
        frontTint[j] *= .32; frontTint[j + 1] *= 1.35; frontTint[j + 2] *= .75
      }
    };
    for (let k = 0; k < FENCE.length - 1; k++) {
      const [s0, w0] = FENCE[k], [s1, w1] = FENCE[k + 1];
      const L = hypot(s1 - s0, w1 - w0), n = max(1, Math.round(L / 2.5));
      for (let i = 0; i < n; i++) {
        const a = [s0 + (s1 - s0) * i / n, w0 + (w1 - w0) * i / n], b = [s0 + (s1 - s0) * (i + 1) / n, w0 + (w1 - w0) * (i + 1) / n];
        if (!gated(k, a, b)) mesh(a[0], a[1], b[0], b[1]);
        box(a[0], GL(...a), a[1], .08, 2.16, .08, fenceGreen)
      }
      box(s1, GL(s1, w1), w1, .08, 2.16, .08, fenceGreen)
    }
    // Sliding gate over the ramp.
    const gate = (GATE_RAMP[0] + GATE_RAMP[1]) / 2, gw = GATE_RAMP[1] - GATE_RAMP[0], gy = GL(gate, 22.5);
    box(gate, gy + .08, 22.5, gw, .06, .08, fenceGreen);
    box(gate, gy + 1.97, 22.5, gw, .06, .08, fenceGreen);
    for (const s of [gate - gw / 2, gate + gw / 2]) box(s, gy, 22.5, .1, 2.15, .1, 0x1b4630);
    wall(gate - gw / 2, 22.5, gate + gw / 2, 22.5, gy + .12, gy + 1.95, 0x244f39);
    if (detail) for (let s = gate - gw / 2 + .2; s < gate + gw / 2; s += .22) box(s, gy + .1, 22.5, .03, 1.9, .03, 0x153a28);
    // Gate at the foot of the stair, hinged on the west post.
    const sg = GL(33, 1.5);
    for (const w of [GATE_STAIR[0], GATE_STAIR[1]]) box(33, sg, w, .1, 2.15, .1, 0x1b4630);
    wall(33, GATE_STAIR[0], 33, GATE_STAIR[1], sg + .1, sg + 1.95, 0x244f39);
    box(33, sg + .08, 1.5, .06, .06, 2.8, fenceGreen);
    box(33, sg + 1.95, 1.5, .06, .06, 2.8, fenceGreen);
    // The tall dark service cabinet beside the ramp.
    const cab = [14.2, 22.2];
    box(cab[0], GL(...cab), cab[1], 1.1, 1.85, .45, 0x3d322d);
    box(cab[0], GL(...cab) + 1.85, cab[1], 1.18, .06, .52, 0x59423a);
    if (detail) for (const t of [-.3, .1]) box(cab[0] + t, GL(...cab) + .9, cab[1] + .24, .26, .36, .01, 0xcdcac0)
  }

  // ------------------------------------------------- the pavilion at last --
  site(O[0], O[1], detail => {
    frame(() => {
      drawBank(detail);
      drawPlinth(detail);
      drawTerrace(detail);
      drawPavilion(detail);
      drawRail(detail);
      drawStair(detail);
      drawAnnex(detail);
      drawFence(detail)
    })
  });

  // Sign on the west fascia: two interlocked rings and the name.
  function logo(c, w, h) {
    c.clearRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#e9ebe9';
    c.lineWidth = h * .075;
    c.lineCap = 'round';
    const r = h * .27, cx = h * .42, cy = h * .5;
    for (const [dx, a0, a1] of [[0, .32, 1.68], [r * .55, .32, 1.68]]) {
      c.beginPath();
      c.arc(cx + dx, cy, r, a0 * PI, (2 - .32) * PI, false);
      c.stroke()
    }
    c.textBaseline = 'alphabetic';
    c.font = `600 ${h * .52}px "Barlow", "Segoe UI", Arial`;
    c.fillText('Cámara', h * 1.02, h * .62);
    c.font = `500 ${h * .24}px "Barlow", "Segoe UI", Arial`;
    c.fillText('de Comercio', h * 1.07, h * .88)
  }
  function label(x, z, a, u, y, v, w, h, draw, px = 256) {
    const sheet = document.createElement('canvas');
    sheet.width = Math.min(2048, Math.round(px * w / h));
    sheet.height = px;
    draw(sheet.getContext('2d'), sheet.width, sheet.height);
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const sign = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
      map: texture, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -1
    }));
    sign.rotation.y = -a;
    sign.position.set(x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a));
    sign.layers.set(2);
    sign.updateMatrix();
    sign.matrixAutoUpdate = false;
    waterfrontSigns.push({ label: sign, cell: key(x, z) });
    scene.add(sign)
  }
  label(O[0], O[1], A, -3.2, SOFFIT + .7, SLAB.w1 + .02, 7.6, 1.05, logo);

  // ----------------------------------------------- the paseo around it --
  // The red cycle path of the OSM extract runs along the shore as the Paseo de
  // la Cornisa east of the plot, and along the avenue on the west. Positive
  // offsets are to the sea (east path) or to the plot (west path); a frame
  // with the path heading as its angle faces that way with local +Z.
  const PATH_E = [[-642, -1319.4], [-584.8, -1409.4], [-565.5, -1460.2]];
  const PATH_W = [[-647.9, -1344.1], [-664, -1391.4], [-681.8, -1456.5]];
  const lengthOf = poly => poly.slice(1).reduce((n, p, i) => n + hypot(p[0] - poly[i][0], p[1] - poly[i][1]), 0);
  function pointOn(poly, t, off = 0) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [x, z] = poly[i], [X, Z] = poly[i + 1], d = hypot(X - x, Z - z);
      if (t <= d || i === poly.length - 2) {
        const tx = (X - x) / d, tz = (Z - z) / d, k = min(t, d) / d;
        return { x: x + (X - x) * k - tz * off, z: z + (Z - z) * k + tx * off, a: atan2(tz, tx), tx, tz }
      }
      t -= d
    }
  }
  const LEN_E = lengthOf(PATH_E), LEN_W = lengthOf(PATH_W);
  // Keep furniture out of the fenced plot, the buildings and the carriageway.
  const inPlot = (x, z) => insideRing(...TS(x, z), FENCE.flat());
  const free = (x, z, pad = 1.2) => !inPlot(x, z) && (nearest(x, z)?.dist ?? 99) > 6.2 && elevation(x, z) > 4 &&
    !solidAt(x, z, pad);
  function solidAt(x, z, pad) {
    const list = solids.get(key(x, z, obstacleCell));
    if (!list) return false;
    for (const o of list) {
      if (o.type === 'water' || o.type === 'limit') continue;
      if (x < o.left + 3 - pad || x > o.right - 3 + pad || z < o.top + 3 - pad || z > o.bottom - 3 + pad) continue;
      if (o.type === 'building' && insideRing(x, z, o.p)) return true;
      const p = o.p;
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length, u = p[k] - p[j], v = p[k + 1] - p[j + 1], l2 = u * u + v * v || 1;
        const t = max(0, min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / l2));
        if (hypot(x - p[j] - u * t, z - p[j + 1] - v * t) < pad) return true
      }
    }
    return false
  }

  // Shore lamp: grey tapered pole with a hooked arm and a round white dish,
  // as in the Commons views of the Paseo Cornisa.
  function lamp(x, z, a, dir) {
    add(x, z, detail => localFrame(x, z, a, () => {
      cylinder(0, 0, 0, .062, 6.3, 0x8f948f, 8);
      cylinder(0, 0, 0, .12, .95, 0x59635f, 8);
      box(0, 0, 0, .34, .1, .34, 0x4c5551);
      const s = dir;
      tube([[0, 6.15, 0], [0, 6.55, .35 * s], [0, 6.62, .95 * s], [0, 6.52, 1.45 * s]], .042, 0x8f948f);
      cylinder(0, 1.5 * s, 6.46, .44, .08, 0xeceae0, 10);
      cylinder(0, 1.5 * s, 6.54, .17, .13, 0x646b69, 8);
      if (detail) {
        cylinder(0, 1.5 * s, 6.38, .4, .07, 0xc9c8bd, 10);
        cylinder(0, 0, 4.9, .09, .5, 0x5e6a63, 6)
      }
    }));
    solidCircle(x, z, .22)
  }
  function bollard(x, z) {
    add(x, z, () => {
      cylinder(x, z, 0, .072, .92, 0x181a1b, 8);
      cylinder(x, z, .78, .088, .06, 0x2d3032, 8);
      blob(x, .92, z, .08, .08, .08, 0x181a1b, 6)
    });
    solidCircle(x, z, .12)
  }
  function bin(x, z) {
    add(x, z, detail => {
      if (!detail) return;
      cylinder(x, z, 0, .27, .87, 0x56625a, 9);
      cylinder(x, z, .87, .29, .085, 0x39413d, 10)
    });
    solidCircle(x, z, .3)
  }
  function bench(x, z, a) {
    add(x, z, detail => { if (detail) seat(x, z, a) });
    solidBox(x, z, 2.7, .9, a)
  }

  // Dry-stone retaining wall on the sea side of the shore path, in short
  // courses of grey and ochre limestone.
  const STONES = [0xb4a083, 0xa38d72, 0xbfae92, 0x93826b, 0xaa9a80];
  function stoneWall(poly, off, t0, t1) {
    for (let t = t0; t < t1; t += 9.6) {
      const m = pointOn(poly, t + 4.8, off), t2 = min(t1, t + 9.6);
      add(m.x, m.z, detail => {
        for (let u = t; u < t2; u += 1.2) {
          const p = pointOn(poly, u + .6, off);
          const h = .74 + .17 * sin(u * 3.7 + 1.1) + .06 * sin(u * 11), c = STONES[floor(abs(sin(u * 12.99)) * 17) % 5];
          localFrame(p.x, p.z, p.a, () => {
            box(0, 0, 0, 1.28, h, .66, c);
            if (detail) {
              box(0, h, 0, 1.3, .13, .72, 0xc7b9a0);
              box(.1, h * .45, .34, .6, .22, .02, 0x8c7a62)
            }
          })
        }
      });
    }
    // Block movement towards the drop, in long straight pieces.
    for (let t = t0; t < t1; t += 8) {
      const a = pointOn(poly, t, off), b = pointOn(poly, min(t1, t + 8), off);
      localObstacle([a.x, a.z, b.x, b.z], 'wall')
    }
  }
  stoneWall(PATH_E, 3.15, 14, LEN_E - 3);

  // Lamps, benches and bins along the shore path.
  for (let t = 24; t < LEN_E - 6; t += 27) {
    const p = pointOn(PATH_E, t, -3.15);
    if (free(p.x, p.z)) lamp(p.x, p.z, p.a, 1)
  }
  for (const t of [41, 96]) {
    const p = pointOn(PATH_E, t, 2.15);
    bench(p.x, p.z, p.a);
    const q = pointOn(PATH_E, t + 3.3, 2.2);
    bin(q.x, q.z)
  }
  // Lamps and bollards along the avenue-side pavement.
  for (let t = 8; t < LEN_W - 18; t += 26) {
    const p = pointOn(PATH_W, t, 2.5);
    if (free(p.x, p.z, .6)) lamp(p.x, p.z, p.a, -1)
  }
  for (const t of [19, 24, 29, 34, 39]) {
    const p = pointOn(PATH_W, t, 2.35);
    if (free(p.x, p.z, .3)) bollard(p.x, p.z)
  }
  for (const [t, off] of [[48, 2.2], [88, 2.2]]) {
    const p = pointOn(PATH_W, t, off);
    if (free(p.x, p.z, .6)) { bin(p.x, p.z) }
  }
  { const p = pointOn(PATH_W, 56, 2.45); if (free(p.x, p.z, .6)) bench(p.x, p.z, p.a + PI) }

  // Palms and olives on the shore lawn, tall grass beyond the wall.
  function foliage() {
    const taken = [];
    const spot = (x, z, r) => !taken.some(([X, Z, R]) => hypot(x - X, z - Z) < r + R);
    const put = (x, z, r, fn) => {
      if (!free(x, z, r * .5) || !spot(x, z, r)) return;
      taken.push([x, z, r]);
      add(x, z, fn)
    };
    for (let t = 20; t < LEN_E - 10; t += 24) {
      const p = pointOn(PATH_E, t, -6.8 - 3.2 * sin(t * 2.1));
      put(p.x, p.z, 3.4, () => palm(p.x, p.z, 7.1 + 1.6 * abs(sin(t))))
    }
    for (let t = 16; t < LEN_E - 6; t += 11) {
      const p = pointOn(PATH_E, t, -10 - 6 * abs(sin(t * 1.7)));
      put(p.x, p.z, 2.4, detail => {
        const first = frontTint.length;
        grove(p.x, p.z, true, 0, detail);
        foliageTint(first, .84, .96, .9)
      })
    }
    for (let t = 12; t < LEN_E - 8; t += 3.6) {
      const p = pointOn(PATH_E, t, 5.2 + 1.1 * sin(t * 3.1));
      if (elevation(p.x, p.z) < 6 || !free(p.x, p.z, .2)) continue;
      add(p.x, p.z, detail => { if (detail) tuft(p.x, 0, p.z, .95 + .5 * abs(sin(t))) })
    }
  }
  foliage();

  // -------------------------------------------------- the roundabout --
  // Blue chevron boards on the island facing each entry, and the circular
  // roundabout sign at the three entries which lack one.
  const CENTRE = [-710.8, -1436.1];
  for (const [ex, ez] of [[-687.6, -1421], [-735, -1445], [-700, -1460]]) {
    const d = hypot(ex - CENTRE[0], ez - CENTRE[1]), ux = (ex - CENTRE[0]) / d, uz = (ez - CENTRE[1]) / d;
    const x = CENTRE[0] + ux * 16.1, z = CENTRE[1] + uz * 16.1, a = atan2(ux, -uz);
    add(x, z, detail => localFrame(x, z, a, () => {
      for (const s of [-.62, .62]) cylinder(s, 0, 0, .045, 1.55, 0x757b7a, 6);
      box(0, 1.05, .02, 1.8, .76, .07, 0x165ca2);
      box(0, 1.03, .07, 1.74, .7, .02, 0x1d68b5);
      if (detail) for (let k = -2; k <= 2; k++) {
        const x0 = k * .31;
        quad([x0 - .09, 1.2, .09], [x0 + .05, 1.4, .09], [x0 - .05, 1.4, .09], [x0 - .2, 1.2, .09], 0xf2f2ea);
        quad([x0 - .09, 1.2, .09], [x0 - .2, 1.2, .09], [x0 - .05, 1.0, .09], [x0 + .06, 1.0, .09], 0xf2f2ea)
      }
    }));
    solidBox(x, z, 1.9, .3, a)
  }
  for (const [id, back] of [[1449, 12.5], [127, 12], [129, 12]]) {
    const route = routes.find(r => r.id === id);
    if (!route) continue;
    const w = roadWidth(route.parts.at(-1)) * .5 + 1.15;
    const p = streetPoint(route, route.length - back, w);
    const h = nearest(p.x, p.z);
    if (h && h.dist < roadWidth(h.s) * .5 + .3) continue;
    roundaboutSign(p.x, p.z, p.a)
  }

  // ------------------------------------------------------------ ground --
  // Lawn between the avenue and the shore, concrete shore path, paver
  // pavement with its pink cycle strip, and the apron of the car park.
  const LAWN = [-645.6, -1340, -560, -1340, -545, -1434, -673, -1434, -669, -1420, -661.7, -1392.2];
  function offsetLine(poly, off) {
    return poly.map((q, i) => {
      const a = pointOn(poly, i ? lengthOf(poly.slice(0, i + 1)) : 0, off);
      const b = i && i < poly.length - 1 ? pointOn(poly, lengthOf(poly.slice(0, i + 1)) + .01, off) : a;
      return [(a.x + b.x) / 2, (a.z + b.z) / 2]
    })
  }
  const trace = (c, poly) => { c.beginPath(); for (const [x, z] of poly) c.lineTo(x, z) };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -535 || x + 120 < -740 || z > -1330 || z + 120 < -1450) return;
    c.save();
    // Lawn, in short runs along 1.5 m rows.
    c.fillStyle = '#899968';
    // The texture has a small margin; past the tile no pale seam shows.
    const x0 = max(x - 3, -675), x1 = min(x + 123, -535), z0 = max(z - 3, -1436), z1 = min(z + 123, -1340);
    for (let Z = floor(z0 / 1.5) * 1.5; Z < z1; Z += 1.5) {
      let run = null;
      for (let X = floor(x0 / 1.5) * 1.5; X <= x1; X += 1.5) {
        const ok = X < x1 && insideRing(X + .75, Z + .75, LAWN) && elevation(X + .75, Z + .75) > 5.5;
        if (ok && run === null) run = X;
        if (!ok && run !== null) { c.fillRect(run, Z, X - run, 1.56); run = null }
      }
    }
    c.lineCap = c.lineJoin = 'round';
    // Shore path in grey concrete with a drainage channel each side.
    for (const [w, color] of [[5.3, '#8e8b82'], [4.8, '#b9b6ac'], [4.4, '#c9c6bc']]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      trace(c, PATH_E);
      c.stroke()
    }
    if (detail) {
      c.lineWidth = .055;
      c.strokeStyle = '#a3a096';
      for (let t = 2; t < LEN_E; t += 3.1) {
        const a = pointOn(PATH_E, t, -2.15), b = pointOn(PATH_E, t, 2.15);
        c.beginPath(); c.moveTo(a.x, a.z); c.lineTo(b.x, b.z); c.stroke()
      }
    }
    // Avenue-side pavement: grey flags with the pink cycle strip.
    for (const [w, color] of [[4.9, '#948f85'], [4.5, '#b7b2a7']]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      trace(c, PATH_W);
      c.stroke()
    }
    c.lineWidth = 1.55;
    c.strokeStyle = '#c39a8d';
    c.lineCap = 'butt';
    trace(c, offsetLine(PATH_W, -1.3));
    c.stroke();
    if (detail) {
      c.lineWidth = .05;
      c.strokeStyle = '#8f8a80';
      for (let t = 1; t < LEN_W; t += 1.6) {
        const a = pointOn(PATH_W, t, -2.15), b = pointOn(PATH_W, t, 2.15);
        c.beginPath(); c.moveTo(a.x, a.z); c.lineTo(b.x, b.z); c.stroke()
      }
    }
    // Apron and car-park ramp, and the landing of the stair.
    c.translate(O[0], O[1]);
    c.rotate(A);
    c.fillStyle = '#8f8d86';
    c.fillRect(TRENCH.s0, TRENCH.w0, TRENCH.s1 - TRENCH.s0, 26.4 - TRENCH.w0);
    c.fillStyle = '#e1ded2';
    c.fillRect(TRENCH.s0 - .02, 24.1, TRENCH.s1 - TRENCH.s0 + .04, .12);
    c.fillStyle = '#a7a398';
    c.fillRect(STAIR.s1 - 3.3, STAIR.w0 - .3, 3.6, STAIR.w1 - STAIR.w0 + .6);
    // Contact shade of the bank at the toe of the fence line.
    c.strokeStyle = '#1d211c1c';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-39, 22.5); c.lineTo(21, 22.5); c.lineTo(33, 19.5);
    c.stroke();
    c.restore()
  };

  // ----------------------------------------------------- collision --
  // roam.js already blocks the cadastral footprint. The plot is fenced.
  for (let k = 0; k < FENCE.length - 1; k++) {
    const [s0, w0] = FENCE[k], [s1, w1] = FENCE[k + 1];
    const n = max(1, Math.round(hypot(s1 - s0, w1 - w0) / 8));
    for (let i = 0; i < n; i++) {
      const a = P(s0 + (s1 - s0) * i / n, w0 + (w1 - w0) * i / n), b = P(s0 + (s1 - s0) * (i + 1) / n, w0 + (w1 - w0) * (i + 1) / n);
      localObstacle([...a, ...b], 'wall')
    }
  }

  return { D, O, P, TS, inPlot }
})();

export { camara };
