import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { insideRing, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { T, add, blob, box, cells, cylinder, disc, polygon, quad, scene } from '../scene/world.js';
import { grove, palm, stem, tuft } from '../scene/vegetation.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { seat, tube, waterfrontSigns } from '../scene/waterfront.js';
import { roadWidth } from '../scene/markings.js';
import { foliageTint, streetPoint } from './paseo.js';
import { crown } from '../scene/shadetrees.js';
import { claim, settle } from './naves.js';
import { terraces } from './terraces.js';
import { roundaboutSign } from '../scene/streetlife.js';
register({ get camara() { return camara } });

// Cámara de Comercio del Campo de Gibraltar and the stretch of the Paseo de la
// Cornisa / Avenida Juan Pérez Arriete beside it (Algeciras, 36.1426 N 5.4471 W).
//
// Architect Fernando Visedo Manzanares, opened in February 2006. A long glass
// storey under a dark fascia stands on concrete columns: at the south end the
// street runs in under it, level, and only the north-west corner has a grass
// bank, beside the ramp that goes down to the garage. Behind it a stone
// esplanade, level with the glass storey, falls towards the shore.
// Heights: IGN terrain model, 5 m (street 12.6 m, esplanade 16.3 m, foot of the
// ramp 9.7 m). Plan: PNOA orthophoto and cadastre. Fronts, bank, ramp, stair,
// gates and trees: Google Street View from the avenue (December 2026) and the
// Wikimedia Commons photograph 'Cámara comercio Algeciras.JPG' (Falconaumanni,
// CC BY-SA 3.0). Those images were used only as references; no photograph or
// texture is bundled. The side to the sea has no street imagery: its fronts and
// the interior are interpretations.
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

  // Floor of the glass storey and of the esplanade, the street-level paving
  // under it, and the foot of the garage ramp.
  const D = 16.3, F = 12.6, LOW = 9.75;
  const SLAB = { s0: -23.3, s1: 22.5, w0: -13, w1: 11.7 };
  const CORE = { s0: -22.4, s1: 19.6, w0: -12.5, w1: 8.7 };
  const DECK = { s0: -22.6, s1: 21.6, w1: 13.2 };
  const SOFFIT = D + 2.85, ROOF = D + 3.45, TOP = D + 4.2;
  const RAMP = { s0: -27, s1: -23.3 }, FRONT = 24.4;
  const smooth = t => (t = max(0, min(1, t))) * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * max(0, min(1, t));

  // --------------------------------------------------------- made ground --
  const kerbAt = {};
  const kerb = s => kerbAt[Math.round(s * 2)] ??= GL(s, FRONT + 2.2);
  const rampAt = (s, w) => lerp(kerb(-25), LOW, (20.5 - w) / 21);
  const northLawn = (s, w) => lerp(kerb(s), D + .05, smooth((FRONT - w) / 11));
  const bank = (s, w) => { const g = lerp(kerb(s), F, (FRONT - w) / 14); return g + max(0, D - .45 - g) * smooth((9 - s) / 27) * smooth((FRONT + .4 - w) / 11) };
  const esplanade = s => lerp(D, F - .1, (s + 14) / 34);
  const GRASS = 0x748c42, DRY = 0x9c8c62, STONE = 0xb9b1a0, PAVED = 0x9d998f;
  const land = terraces(O, U, [
    { s: [RAMP.s0, RAMP.s1], w: [SLAB.w0, FRONT], h: rampAt, color: 0x9a978f, step: 3, sink: .25 },
    { s: [-41.4, RAMP.s0], w: [-14, FRONT], h: northLawn, color: GRASS, grass: true },
    { s: [-41.4, -31.8], w: [-60, -14], h: D + .05, color: DRY, grass: true, step: 4 },
    { s: [RAMP.s1, 9], w: [6.5, FRONT], h: bank, color: GRASS, grass: true, step: 1.6 },
    { s: [RAMP.s1, 9], w: [SLAB.w0, 6.5], h: F, color: PAVED, hidden: true },
    { s: [9, 14.6], w: [-13, FRONT - .2], h: (s, w) => lerp(kerb(s), F, (FRONT - w) / 9), color: 0xb0a996, joints: 1.4, step: 3 },
    { s: [14.6, 23.5], w: [-13, 13.2], h: F, color: PAVED, joints: 1.4 },
    { s: [14.6, 29], w: [13.2, FRONT - 1], h: (s, w) => lerp(kerb(s), F, (FRONT - w) / 9), color: GRASS, grass: true },
    { s: [-31.8, -25], w: [-35, -14], h: D, color: 0x77746d },
    { s: [-27, -25], w: [-14, -13], h: D, color: STONE },
    { s: [-25, -13.2], w: [-35, -13], h: esplanade, color: STONE, joints: 1.2, step: 4 },
    { s: [-13.2, 10], w: [-34, -18.4], h: s => min(esplanade(s), F + .5 - .5 * smooth((s + 13) / 23)), color: 0xaaa190, joints: 1.6, step: 4 },
    { s: [-13.2, 24], w: [-18.4, -13], h: esplanade, color: STONE, joints: 1.2, step: 4 },
    { s: [10, 24], w: [-26, -18.4], h: esplanade, color: STONE, joints: 1.2, step: 4 }
  ]);
  const { surface, wall: raise } = land;

  // Garden block of the north-east: planted roofs level with the esplanade,
  // so that only the side to the sea shows a front.
  const GARDEN = [[[-31.9, -35], [-31.9, -45.4], [-19.8, -45.4], [-19.8, -35]],
    [[-19.8, -35.4], [-19.8, -45.4], [-16.6, -51], [-2.6, -42.8], [-9.5, -34.4]],
    [[-28, -51], [-23.6, -58], [-16.2, -53.2], [-20.4, -46]]];

  // Plot boundary in S, W, from the avenue round by the shore path.
  const FENCE = [[-41, FRONT], [10, FRONT], [29.6, 21.4], [30.5, 9], [38, 1.5], [45.5, -6], [29, -20.5], [12, -38], [-1, -46.5],
    [-14, -59], [-30, -63.5], [-41, -63.5], [-41, FRONT]];

  // The cadastre box and its mapped neighbours are replaced here. The old
  // footprint still blocks movement through roam.js.
  claim(buildings.find(b => abs(b[1][0] + 606.8) < .05 && abs(b[1][1] + 1426.8) < .05)[1], 8);
  settle();

  // ------------------------------------------------------------ helpers --
  const wall = (s0, w0, s1, w1, y0, y1, c, f = 1) =>
    quad([s0, y0, w0], [s1, y0, w1], [s1, y1, w1], [s0, y1, w0], c, f);
  // Teal-green glazing: the shared glass panel is blue, so pull it towards green.
  const glass = (s0, w0, s1, w1, y0, y1, pane = 6.4) => {
    const d = hypot(s1 - s0, w1 - w0), first = frontTint.length;
    front([s0, y0, w0], [s1, y0, w1], [s1, y1, w1], [s0, y1, w0], 61, max(1, d / pane), 1, 1);
    for (let j = first; j < frontTint.length; j += 3) {
      frontTint[j] *= .5; frontTint[j + 1] *= .84; frontTint[j + 2] *= .66
    }
  };
  // A flat horizontal rectangle at height y (local coordinates).
  const slab = (s0, w0, s1, w1, y, c, f = 1) => quad([s0, y, w0], [s1, y, w0], [s1, y, w1], [s0, y, w1], c, f);
  const charcoal = 0x2b2c2e, charcoalEdge = 0x45484c, cream = 0xc9c5b9, concrete = 0xa7a59d;
  const steel = 0xb9bdbb, timber = 0x6d5138, fenceGreen = 0x1f5a3c, slate = 0x43382f;

  // -------------------------------------------------- the street level --
  function drawFoot(detail) {
    // Walls of dark ledger stone set back under the slab, with glass towards
    // the drive, and open to the sea at the south end.
    const s0 = SLAB.s0 + .2, s1 = 13, w0 = -12.4, w1 = 6.5, top = D - .55;
    for (const [a, b, c, d, f] of [[s0, w1, s1, w1, 1], [s1, w1, s1, w0, .82], [s1, w0, s0, w0, .66]]) {
      wall(a, b, c, d, F - .4, top, slate, f);
      if (detail) for (let y = F + .22; y < top; y += .3) wall(a + (a === c ? .012 : 0), b + (b === d ? .012 : 0), c + (a === c ? .012 : 0), d + (b === d ? .012 : 0), y, y + .035, 0x2c241e, f)
    }
    glass(1.5, w1 + .05, 11.4, w1 + .05, F + .1, F + 2.75, 5);
    glass(s1 + .05, 4.8, s1 + .05, -5, F + .1, F + 2.75, 5);
    for (let s = 1.5; s <= 11.5; s += 1.98) box(s, F, w1 + .08, .07, 2.8, .07, 0x30383a);
    for (const y of [F + .02, F + 2.75]) box(6.45, y, w1 + .08, 9.95, .09, .09, 0x30383a);
    // Louvres of the plant rooms, high on the wall over the bank.
    for (let s = -20; s < -1; s += 6.4) { wall(s, w1 + .03, s + 4.6, w1 + .03, D - 1.45, D - .75, 0x1c1a19); if (detail) for (let y = D - 1.4; y < D - .78; y += .12) wall(s, w1 + .06, s + 4.6, w1 + .06, y, y + .05, 0x4b443d) }
    // Paving under the slab beyond the columns, and the columns themselves.
    slab(8.8, SLAB.w0, 23.5, 6.5, F + .01, PAVED);
    const post = (s, w) => { const y = surface(s, w) - .4; cylinder(s, w, y, .24, D - .5 - y, 0xa09c91, detail ? 12 : 6) };
    for (let s = -20.6; s < 22; s += 6.9) post(s, 10.9);
    for (const w of [3.6, -4.4, -12]) post(20.8, w)
  }

  function drawDeck(detail) {
    const e = DECK;
    // Slab of the storey and its projecting walkway: dark soffit, steel edge.
    slab(SLAB.s0, SLAB.w0, SLAB.s1, e.w1 - .3, D - .5, 0x55534f, .8);
    slab(SLAB.s0, SLAB.w0, SLAB.s1, CORE.w1, D - .02, 0x8b8a85);
    slab(e.s0, CORE.w1, e.s1, e.w1, D, 0xa8a59c);
    slab(CORE.s1, SLAB.w0, e.s1, CORE.w1, D, 0xa8a59c);
    wall(e.s0, e.w1, e.s1, e.w1, D - .16, D + .06, 0xc9ccc8);
    wall(e.s0, e.w1 - .3, e.s1, e.w1 - .3, D - .62, D - .16, 0x5a5c5b);
    wall(e.s1, e.w1, e.s1, SLAB.w0, D - .16, D + .06, 0xb9bcb8, .9);
    wall(e.s1 - .3, e.w1, e.s1 - .3, SLAB.w0, D - .62, D - .16, 0x4f5150, .9);
    wall(e.s0, e.w1, e.s0, CORE.w1, D - .62, D + .06, 0xb9bcb8, .7);
    wall(SLAB.s0, SLAB.w0, SLAB.s1, SLAB.w0, D - .62, D + .02, 0x8b8a84, .7);
    if (detail) for (let s = e.s0 + 1.3; s < e.s1; s += 3.45) box(s, D - .5, e.w1 - 1.2, .12, .34, 2.2, 0x6b6d6b)
  }

  function drawPavilion(detail) {
    const { s0, s1, w0, w1 } = CORE, dark = 0x20282a;
    glass(s0, w1, s1, w1, D + .1, SOFFIT); glass(s1, w1, s1, w0, D + .1, SOFFIT); glass(s0, w0, s0, w1, D + .1, SOFFIT); glass(s1, w0, s0, w0, D + .1, SOFFIT);
    for (const [a, b, c, d] of [[s0, w1, s1, w1], [s1, w1, s1, w0], [s0, w0, s0, w1], [s1, w0, s0, w0]]) {
      wall(a, b, c, d, D - .02, D + .14, dark);
      const L = hypot(c - a, d - b), n = Math.round(L / 1.95), out = b === d ? [0, Math.sign(b - w0 - 5) * .05] : [Math.sign(a) * .05, 0];
      if (detail) for (let i = 0; i <= n; i++) box(a + (c - a) * i / n + out[0], D, b + (d - b) * i / n + out[1], .07, SOFFIT - D, .07, dark);
      wall(a + out[0], b + out[1], c + out[0], d + out[1], D + 2.02, D + 2.09, dark)
    }
    // Dark interior seen through the glass on the avenue, and the pale door.
    box(-9.6, D, w1 + .06, 2.1, 2.5, .08, 0x15191a);
    for (const s of [-10.65, -9.6, -8.55]) box(s, D, w1 + .1, .09, 2.55, .07, 0xd9dad5);
    box(-9.6, D + 2.5, w1 + .1, 2.2, .1, .08, 0xd9dad5);

    const r = SLAB, k = .3;
    slab(r.s0 + k, r.w0 + k, r.s1 - k, r.w1 - k, ROOF, 0x66645f);
    slab(r.s0, r.w0, r.s1, r.w1, SOFFIT, cream);
    const outer = [[r.s0, r.w1], [r.s1, r.w1], [r.s1, r.w0], [r.s0, r.w0]];
    const inner = [[r.s0 + k, r.w1 - k], [r.s1 - k, r.w1 - k], [r.s1 - k, r.w0 + k], [r.s0 + k, r.w0 + k]];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [outer[i], outer[(i + 1) % 4]], [c, d] = [inner[i], inner[(i + 1) % 4]], long = b[0] - a[0], deep = b[1] - a[1], L = hypot(long, deep);
      wall(a[0], a[1], b[0], b[1], SOFFIT, TOP, charcoal, [1.05, .86, .74, .8][i]);
      wall(a[0], a[1], b[0], b[1], SOFFIT - .002, SOFFIT + .05, 0x8d8a82);
      wall(c[0], c[1], d[0], d[1], ROOF, TOP, 0x3a3c3e);
      quad([a[0], TOP, a[1]], [b[0], TOP, b[1]], [d[0], TOP, d[1]], [c[0], TOP, c[1]], 0x54585c);
      // Joints of the cladding, every 4.6 m on the avenue.
      if (detail) for (let t = 4.6; t < L - .5; t += 4.6) { const s = a[0] + long * t / L, w = a[1] + deep * t / L, n = [i === 1 ? .01 : i === 3 ? -.01 : 0, i === 0 ? .01 : i === 2 ? -.01 : 0], u = long / L * .02, v = deep / L * .02; wall(s - u + n[0], w - v + n[1], s + u + n[0], w + v + n[1], SOFFIT + .05, TOP, charcoalEdge) }
    }
    if (!detail) return;
    // Four rows of solar panels turned to the south, as on the orthophoto.
    for (const [s, w, a] of [[1, -5.8, .24], [5, -4.4, .24], [10, -2.9, .22], [13.4, -2.1, .22]]) localFrame(s, w, PI / 2 + a, () => quad([-5, ROOF + 1, .75], [5, ROOF + 1, .75], [5, ROOF + .3, -.75], [-5, ROOF + .3, -.75], 0x1c2840, 1.1));
    for (const [s, w] of [[-3, -3], [-2.6, -11], [8, -11], [15, -9], [16, -6]]) box(s, ROOF, w, .5, .4, .5, 0xc9c8c1)
  }

  // Leaning steel posts, four tubes and a flat timber rail.
  function drawRail(detail) {
    const e = DECK, y = D + .05, hh = 1.02;
    for (const [s0, w0, s1, w1, os, ow] of [[e.s0, e.w1 - .1, e.s1 - .1, e.w1 - .1, 0, .22], [e.s1 - .1, e.w1 - .1, e.s1 - .1, SLAB.w0, .22, 0]]) {
      const n = Math.round(hypot(s1 - s0, w1 - w0) / 1.72), P3 = (t, h) => [s0 + (s1 - s0) * t + os * h / hh, y + h, w0 + (w1 - w0) * t + ow * h / hh];
      for (let i = 0; i <= n; i++) { const a = P3(i / n, 0), b = P3(i / n, hh); tube([a, b], .035, steel) }
      if (detail) for (const h of [.22, .42, .62, .82]) tube([P3(0, h), P3(1, h)], .016, 0xc3c7c4);
      else wall(P3(0, .2)[0], P3(0, .2)[2], P3(1, .2)[0], P3(1, .2)[2], y + .2, y + .26, steel);
      const a = P3(0, hh), b = P3(1, hh), q = os ? [.06, 0] : [0, .06];
      quad([a[0] - q[0], a[1], a[2] - q[1]], [b[0] - q[0], b[1], b[2] - q[1]], [b[0] + q[0], b[1], b[2] + q[1]], [a[0] + q[0], a[1], a[2] + q[1]], timber, 1.1);
      wall(a[0] + q[0], a[2] + q[1], b[0] + q[0], b[2] + q[1], a[1] - .06, a[1], timber)
    }
  }

  // The ramp between its walls, the garage door, and the stair beside it.
  const STAIR = { s: -27.9, w0: 13.4, w1: 21.4 };
  function drawRamp(detail) {
    const lip = (s, w) => surface(s, w);
    raise(RAMP.s1, FRONT, RAMP.s1, 13, (s, w) => rampAt(s, w) - .3, (s, w) => bank(-23.2, w) + .18, 0xb5b1a5, .95, .22);
    raise(RAMP.s1, 13, RAMP.s1, SLAB.w0, LOW - .3, D - .5, 0x8f8c84, .7);
    raise(RAMP.s0, FRONT, RAMP.s0, SLAB.w0, (s, w) => rampAt(s, w) - .3, (s, w) => northLawn(s, w) + .15, 0xb5b1a5, .85, .22);
    raise(RAMP.s0, SLAB.w0, RAMP.s1, SLAB.w0, LOW - .3, D, 0x7d7a73, .8);
    // Roller doors towards the garage under the building.
    for (const w of [-9.5, -4.5]) { wall(RAMP.s1 - .03, w - 1.8, RAMP.s1 - .03, w + 1.8, LOW, LOW + 2.4, 0x3a4042); if (detail) for (let y = LOW + .1; y < LOW + 2.4; y += .16) wall(RAMP.s1 - .05, w - 1.8, RAMP.s1 - .05, w + 1.8, y, y + .04, 0x596063) }
    const n = 18, foot = kerb(STAIR.s) + .04, rise = (D - foot) / n, tread = (STAIR.w1 - STAIR.w0) / n;
    for (let i = 0; i < n; i++) { const y = foot + rise * (i + 1); box(STAIR.s, foot - .6, STAIR.w1 - tread * (i + .5), 1.5, y - foot + .6, tread, 0xb1ada2) }
    slab(STAIR.s - .75, SLAB.w1 - 6, STAIR.s + .75, STAIR.w0, D + .07, 0xb1ada2);
    slab(STAIR.s - .75, STAIR.w1, STAIR.s + .75, FRONT, foot + .05, 0xb1ada2);
    for (const side of [-.82, .82]) {
      const a = [STAIR.s + side, foot, STAIR.w1], b = [STAIR.s + side, D, STAIR.w0], c = [STAIR.s + side, D, 6];
      quad([a[0], a[1] - .5, a[2]], [b[0], b[1] - .9, b[2]], [b[0], b[1] + .2, b[2]], [a[0], a[1] + .25, a[2]], 0xc0bcb1, .9);
      for (const [p, q] of [[a, b], [b, c]]) {
        const up = h => [[p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]]], m = Math.round(hypot(q[2] - p[2], q[1] - p[1]) / 1.7);
        for (let i = 0; i <= m; i++) { const t = i / m, y = p[1] + (q[1] - p[1]) * t, w = p[2] + (q[2] - p[2]) * t; box(p[0], y, w, .05, 1.02, .05, steel) }
        if (detail) for (const h of [.3, .5, .7, .9]) tube(up(h), .014, 0xc3c7c4);
        const [A, B] = up(1.04); quad([A[0] - .07, A[1], A[2]], [B[0] - .07, B[1], B[2]], [B[0] + .07, B[1], B[2]], [A[0] + .07, A[1], A[2]], timber, 1.1); quad([A[0], A[1] - .09, A[2]], [B[0], B[1] - .09, B[2]], B, A, timber)
      }
    }
  }

  function drawEsplanade(detail) {
    // Skylights in the planted strip, the low walls of the sunken court.
    for (const w of [-16.6, -20.8, -26, -30, -33.4]) { cylinder(-27.4, w, D - .02, w % 2 ? 1 : .8, .34, 0xc6c8c2, 14); disc(-27.4, D + .33, w, .7, .7, 0x9fb4b4, 14) }
    raise(-13.2, -18.4, -13.2, -34, F, D + .45, 0xb6b0a2, .85, .3);
    raise(-13.2, -18.4, 10, -18.4, F - .3, s => esplanade(s) + .45, 0xb6b0a2, 1, .3);
    raise(-13.2, -34, 10, -34, (s, w) => GL(s, w) - .5, s => min(esplanade(s), F + .5) + .45, 0xb6b0a2, .8, .3);
    raise(-41.4, -60, -31.8, -60, (s, w) => GL(s, w - 3) - .5, D + .1, 0xb6b0a2, .8);
    raise(-31.8, -60, -31.8, -45.4, (s, w) => GL(s + 3, w) - .5, D + .1, 0xb6b0a2, .9);
    raise(-27, SLAB.w0, -27, SLAB.w0 - 1, D - .3, D, STONE);
    for (const ring of GARDEN) {
      polygon(ring.flat(), D + .22, DRY);
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length], L = hypot(c - a, d - b), foot = (s, w) => { const g = GL(s, w); return min(g, D) - .5 };
        raise(a, b, c, d, foot, D + .24, 0xcac4b5, .95); raise(a, b, c, d, D + .1, D + .42, 0xb8b3a6, 1, .3);
        // Glass where the wall faces the shore and there is a storey to see.
        const m = [(a + c) / 2, (b + d) / 2]; if (b > -45 && d > -45 || L < 5 || GL(...m) > D - 2.3) continue;
        const u = (c - a) / L, v = (d - b) / L, sg = insideRing(m[0] - v * .5, m[1] + u * .5, ring.flat()) ? 1 : -1, q = t => [a + u * t + v * .06 * sg, b + v * t - u * .06 * sg];
        const A = q(1), B = q(L - 1); glass(...A, ...B, D - 2.75, D - .5, 5);
        if (detail) for (let t = 1; t < L; t += 1.9) { const p = q(min(t, L - 1)); box(p[0], D - 2.8, p[1], .08, 2.35, .08, 0x30383a) }
      }
    }
  }

  // ------------------------------------------------------------- fence --
  // Welded green mesh 2 m high on slim posts: along the avenue, thin enough to
  // see the garden through. Gates to the ramp, the stair and the drive.
  function drawFence(detail) {
    const line = (a, b, h, r) => tube([[a[0], surface(...a) + h, a[1]], [b[0], surface(...b) + h, b[1]]], r, fenceGreen);
    for (let k = 0; k < FENCE.length - 1; k++) {
      const [s0, w0] = FENCE[k], [s1, w1] = FENCE[k + 1], L = hypot(s1 - s0, w1 - w0), n = max(1, Math.round(L / 2.5)), Q = t => [s0 + (s1 - s0) * t, w0 + (w1 - w0) * t];
      for (let i = 0; i < n; i++) {
        const a = Q(i / n), b = Q((i + 1) / n), y = surface(...a), Y = surface(...b), avenue = k < 3;
        box(a[0], y - .3, a[1], .06, 2.35, .06, fenceGreen);
        if (!detail || !avenue && i % 2) { line(a, b, 1.98, .02); line(a, b, .1, .02); continue }
        for (const h of [.08, .5, 1, 1.5, 1.95]) line(a, b, h, .016);
        // The wires, as hair-thin upright faces.
        const m = 22; for (let j = 1; j < m; j++) { const t = j / m, s = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t, g = y + (Y - y) * t, u = (b[0] - a[0]) / L * n * .004, v = (b[1] - a[1]) / L * n * .004; quad([s - u, g + .08, w - v], [s + u, g + .08, w + v], [s + u, g + 1.95, w + v], [s - u, g + 1.95, w - v], fenceGreen) }
      }
    }
    // Heavier frames of the gates, a brace on each side.
    for (const [s0, s1] of [[RAMP.s0, RAMP.s1], [-29.2, -27.3], [9, 14.6]]) {
      const w = FRONT + .06, y = surface(s0, FRONT) - .05;
      for (const s of [s0, (s0 + s1) / 2, s1]) box(s, y - .2, w, .1, 2.4, .1, 0x1b4c33);
      for (const h of [.1, 2.05]) box((s0 + s1) / 2, y + h, w, s1 - s0, .07, .07, 0x1b4c33)
    }
    // Service cabinets by the stair.
    for (const [s, w, a, b, h, c] of [[-29.9, 24, 1.1, .5, 1.9, 0x3f6b57], [-29, 23.2, .7, .5, 1.5, 0xcfcdc4]]) { const y = surface(s, w) - .1; box(s, y, w, a, h, b, c); box(s, y + h, w, a + .1, .07, b + .1, 0x59584f) }
    // Three flagpoles at the south end, and low posts beside the drive.
    [[21.5, 22.2, 0x2f8f4e, 0xf0efe8], [25, 21.6, 0xb8323a, 0xe2b63a], [28, 21, 0x2b4a94, 0x2b4a94]].forEach(([s, w, c, e]) => {
      const y = surface(s, w); cylinder(s, w, y - .2, .055, 9.2, 0xd8dad6, 7);
      for (let i = 0; i < 3; i++) { const a = [s + .03, w - .02], u = .16 * i, U2 = .16 * (i + 1); quad([a[0] + u * .4, y + 8.8 - i * .1, a[1] - u], [a[0] + U2 * .4, y + 8.6 - i * .1, a[1] - U2], [a[0] + U2 * .3, y + 6.5, a[1] - U2], [a[0] + u * .3, y + 6.6, a[1] - u], i === 1 ? e : c, .9 + .1 * i) }
    });
    for (const [s, w] of [[8.4, 21], [8.4, 16], [15.2, 19.5], [15.2, 14.6]]) { const y = surface(s, w); cylinder(s, w, y - .1, .09, .85, 0xcfcbbf, 8) }
  }

  // ------------------------------------------------------------- trees --
  // Each where the orthophoto has a crown; kinds and heights by Street View.
  const TREES = [[-35, 19.5, 4.6, 6.6, 1], [-6, 20, 3.4, 6.6, 0], [0, 20.4, 1.7, 3.4, 0], [6, 16.8, 2.8, 4.4, 1], [13, 17.6, 2.2, 4.8, 7],
    [18.6, 19.4, 4, 8.2, 12], [22.5, 16.4, 3.4, 7.4, 12], [27, 10.6, 3.2, 7, 0], [29, -12.6, 2.8, 5.4, 0], [-36, -16, 3, 6, 0], [-34.4, -25.4, 3.2, 6.2, 0],
    [-5, -36, 4.4, 7, 0], [5, -32, 4.4, 7, 0], [8.5, -39, 2.8, 5.6, 2], [14, -27.4, 1.2, 2.8, 0], [22, -25, 2, 4, 0]];
  const gone = hub.keepClear;
  hub.keepClear = (x, z) => x > -670 && x < -570 && z > -1450 && z < -1350 && insideRing(...TS(x, z), FENCE.flat()) || !!gone?.(x, z);
  for (const [s, w, r, h, leaf] of TREES) { const [x, z] = P(s, w); site(x, z, detail => crown(x, z, r, h, { leaf, y: surface(s, w), detail, tint: leaf === 7 ? 1.25 : .9 })); solidCircle(x, z, .3) }
  // The tall bare poplar in the middle of the bank.
  { const [x, z] = P(-10.5, 16.5), y = surface(-10.5, 16.5);
    site(x, z, detail => {
      stem(x, y - .4, z, x, y + 4, z, .24, .17, 5, 8); stem(x, y + 4, z, x + .1, y + 11.6, z, .17, .03, 5, 6);
      for (let i = 0; i < (detail ? 46 : 14); i++) { const a = i * 2.4, h = 2.2 + (i % 23) * .37, r = (1.25 - abs(h - 5) * .1) * (.7 + .3 * sin(i * 7)); stem(x, y + h, z, x + cos(a) * r, y + h + 2 + r, z + sin(a) * r, .045, .008, 5, 3) }
    }); solidCircle(x, z, .3) }

  // ------------------------------------------------- the pavilion at last --
  land.place(function* (detail) {
    land.draw(detail);
    yield;
    drawFoot(detail);
    yield;
    drawDeck(detail);
    yield;
    drawPavilion(detail);
    yield;
    drawRail(detail);
    yield;
    drawRamp(detail);
    yield;
    drawEsplanade(detail);
    yield;
    drawFence(detail)
  });

  // Sign on the west fascia: two nested letters C and the name in serif type.
  function logo(c, w, h) {
    c.clearRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = '#eceae4';
    for (const [x, r, k] of [[.4, .36, .1], [.5, .22, .075]]) { c.lineWidth = h * k; c.beginPath(); c.arc(h * x, h * .5, h * r, .3 * PI, 1.7 * PI); c.stroke() }
    c.textBaseline = 'alphabetic';
    c.font = `700 ${h * .5}px Georgia, "Times New Roman", serif`;
    c.fillText('ámara', h * .74, h * .6);
    c.font = `700 ${h * .24}px Georgia, "Times New Roman", serif`;
    c.fillText('de Comercio', h * .98, h * .9)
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
  label(O[0], O[1], A, -7.6, SOFFIT + .66, SLAB.w1 + .03, 3.9, 1.12, logo);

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
  stoneWall(PATH_E, 8.6, 10, LEN_E - 3);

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
      const p = pointOn(PATH_E, t, 10.4 + 1.1 * sin(t * 3.1));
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
  const LAWN = [-655, -1366, -622, -1366, -612, -1352, -560, -1340, -545, -1434, -669, -1434, -665, -1420, -660, -1392.2];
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
    // Avenue-side pavement: grey flags up to the fences, with the pink cycle strip.
    c.fillStyle = '#b7b2a7';
    c.beginPath();
    for (const [s, w] of [[-79, 24.3], [10, 24.3], [30, 21.2], [54, 17.3], [54, 24], [10, 28], [-79, 29]]) c.lineTo(...P(s, w));
    c.fill();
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

  return { D, O, U, FRONT, kerb, smooth, lerp, land, P, TS, inPlot, lengthOf, pointOn, label, PATH_E }
})();

export { camara };
