import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { localObstacle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, blob, box, cells, cylinder, disc, polygon, quad, scene, tri } from '../scene/world.js';
import { grove, shrub, tuft } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { lightMaterial } from '../scene/daylight.js';
register({ get merinies() { return merinies } });

// Parque Arqueológico de las Murallas Meriníes, between Calle Alférez Villalta
// Medina and Calle Fuerte Santiago / Avenida Blas Infante. Excavated in 1997,
// opened in 2009: the southern curtain of the Villa Vieja with four solid
// towers (about 7 m square, restored to a little over 2 m; the eastern one left
// as found), the liza, the barbican on the scarp, a moat 4.4-8.2 m wide and
// about 3 m deep with battered rubble faces, the Puerta de Gibraltar (Bab
// al-Fonsario) in front of the wall and the single-arch Puente Meriní.
// Plan from OpenStreetMap: site 262672813, city wall 463065951, bridge
// 1542859699, paths 262672815, 1542859697, 1542859698, steps 1053408666 and
// 1202303255. Dimensions from Wikipedia (es) "Parque Arqueológico de las
// Murallas Meriníes de Algeciras" and the plans and photographs in the Wikimedia
// Commons category "Marinid Walls, Algeciras". No photograph or texture from
// any source is included: every surface is coursed geometry with vertex colour.
const merinies = (() => {
  // Local frame: U runs east-southeast along the curtain, V points south. The
  // moat and Calle Fuerte Santiago lie at negative V (north).
  const OX = -710.9, OZ = -400.4, UX = .93108, UZ = -.36482;
  const W = (u, v) => [OX + UX * u - UZ * v, OZ + UZ * u + UX * v];
  const H = (u, v) => elevation(...W(u, v));
  const P = (u, y, v) => {
    const [x, z] = W(u, v);
    return [x, y, z]
  };
  const clamp = (t, a = 0, b = 1) => max(a, min(b, t));
  const mix = (a, b, t) => a + (b - a) * t;

  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }

  function hash(a, b = 0, c = 0) {
    let h = Math.imul((a | 0) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul((b | 0) + 0x632be5ab, 0x85ebca77) ^
      Math.imul((c | 0) + 0x1b873593, 0xc2b2ae3d);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296
  }

  function site(u, v, fn) {
    const k = key(...W(u, v));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  function line(points, u) {
    if (u <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i];
      if (u <= c) return b + (d - b) * (u - a) / (c - a)
    }
    return points[points.length - 1][1]
  }

  // Street centre of Calle Alférez Villalta Medina and the northern site edge.
  const alferez = [[-27.9, -.1], [-5.1, 11.1], [68.6, 1.3], [88.8, 0], [118.1, 3.5]];
  const northEdge = [[18.7, -29.8], [66.1, -35], [117.2, -40.5], [137, -35], [143.5, -29.7]];
  // The mapped east end of the curtain falls on the pavement of the narrow
  // street, so shift it north until the wall clears it, as on the site plan.
  const shift = u => -(2 * clamp((u - 70) / 20) + .7 * clamp((u - 100) / 15.7));
  const wallLine = [[0, 0], [5.7, -.5], [12.7, -1.1], [33.5, -3.2], [41, -3.4], [63, -6.2], [69.6, -7.5], [90, -3.8],
    [96.9, -3.4], [115.7, 0]
  ].map(([u, v]) => [u, v + shift(u)]);
  const towers = [
    [[5.7, -.5], [5.4, -6.3], [12.3, -6.7], [12.7, -1.1], 2.3],
    [[33.5, -3.2], [33.5, -8.9], [40.5, -9.5], [41, -3.4], 2.45],
    [[63, -6.2], [62.6, -13.3], [69.8, -13.6], [69.6, -7.5], 2.6],
    // Torre 4 was left as excavated, with the courses robbed in 1379.
    [[90, -3.8], [90.8, -11.3], [97.2, -9.8], [96.9, -3.4], 1.2]
  ].map(t => [...t.slice(0, 4).map(([u, v]) => [u, v + shift(u)]), t[4]]);
  const thickness = 1.7;

  const N = u => line(northEdge, max(18.7, u));
  const C = u => N(u) + 1.4;
  const moatWidth = u => 8.2 - 3.8 * clamp((u - 6.5) / 129);
  const E = u => C(u) + moatWidth(u);
  const batter = 1.1;
  const moatStart = 6.5, moatEnd = 135.5;
  const samples = [];
  for (let u = moatStart; u < moatEnd + .01; u += 1.6) samples.push(min(u, moatEnd));
  if (samples[samples.length - 1] < moatEnd - .3) samples.push(moatEnd);
  const bottom = samples.map(u => min(H(u, C(u)), H(u, E(u))) - 3);
  for (let i = 1; i < bottom.length - 1; i++) bottom[i] = (bottom[i - 1] + 2 * bottom[i] + bottom[i + 1]) / 4;
  const moatBottom = u => {
    if (u <= samples[0]) return bottom[0];
    for (let i = 1; i < samples.length; i++)
      if (u <= samples[i]) return mix(bottom[i - 1], bottom[i], (u - samples[i - 1]) / (samples[i] - samples[i - 1]));
    return bottom[bottom.length - 1]
  };
  // Branch of the moat east of the gate, crossed by the Puente Meriní.
  const branch = { u0: 6.5, u1: 12.5, v0: -28.4, v1: -44 };
  const branchBottom = moatBottom(9.5);
  // The gate stands below the street on the west, inside a concrete wall.
  const gateA = [-8.4, -18], gateB = [6.5, -18], gateC = [6.5, -43.2];
  const gateFloor = min(H(...gateA), H(...gateB), H(...gateC), H(0, -26)) - 1.3;
  const westEdge = v => -15.1 + (v + 7.8) * 23.9 / -40;

  // Site outline. The south side keeps clear of the narrow street.
  const outline = [[-17.8, -1.9], [-.3, 4.5], [66.1, -2.06], [86.3, -3.85], [115.7, -.5], [118.3, -.2], [122, -17.4],
    [164.1, -8.4], [157.9, -20.3], [143.5, -29.7], [137, -35], [117.2, -40.5], [66.1, -35], [18.7, -29.8],
    [15.7, -48.1], [8.8, -47.8], [-15.1, -7.8]
  ];

  // Colours sampled by eye from the Commons photographs.
  const ASHLAR = {
    course: .42, block: .84, jitter: .35, relief: .04, joint: .024, missing: .09, core: 0xa59a84,
    palette: [0xc4a77c, 0xb79b70, 0xccb48c, 0xa98e67, 0xbcae90, 0xa38f72, 0xc9a274]
  };
  const RUBBLE = {
    course: .26, block: .44, jitter: .6, relief: .035, joint: .05, missing: .025, core: 0xb6ad98, rough: .32,
    palette: [0x9a8f7b, 0x8f8574, 0xa69a83, 0x857c6c, 0xab9e86, 0x948977, 0x9e8566, 0x8b8a80, 0xa39276]
  };
  const SCARP = {
    course: .24, block: .46, jitter: .6, relief: .035, joint: .05, missing: .012, core: 0x9a9280, rough: .32,
    palette: [0x8f8573, 0x9b8f7c, 0x7f7666, 0xa39784, 0x786f60, 0x958a77, 0x8a877e, 0x9a8264]
  };
  const MORTAR = {
    course: .3, block: .55, jitter: .6, relief: .025, joint: .07, missing: .3, core: 0xb4ab97, rough: .45,
    palette: [0xa59c89, 0x9a917f, 0xaea592, 0x8f8676]
  };
  const BRIDGE = {
    course: .3, block: .52, jitter: .4, relief: .03, joint: .03, missing: .01, core: 0x837d70,
    palette: [0x9f9a8c, 0x8f897c, 0xaaa392, 0x847e72, 0xb2a993, 0x968c7c]
  };
  const CORE = 0xb3aa95, CONCRETE = 0xb9b7ae, CORTEN = 0x7b4a2d, STEEL = 0xa5aaa8, DARK_STEEL = 0x50575a;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  function normalOf(a0, a1, c0, hint) {
    const p = sub(a1, a0), q = sub(c0, a0);
    let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const l = hypot(...n) || 1;
    n = n.map(k => k / l);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = n.map(k => -k);
    return n
  }

  // Coursed masonry on a quadrilateral face. a0/a1 are the bottom corners and
  // c0/c1 the top corners at running lengths s0/s1, so the bond carries on
  // across neighbouring pieces. Missing stones show the mortar core behind.
  function stoneFace(a0, a1, c0, c1, s0, s1, st, seed, hint, detail, weather = 1) {
    const n = normalOf(a0, a1, c0, hint);
    const back = .02 + st.relief * .3;
    const sink = p => [p[0] - n[0] * back, p[1] - n[1] * back, p[2] - n[2] * back];
    quad(sink(a0), sink(a1), sink(c1), sink(c0), st.core, .9);
    if (!detail) {
      quad(a0, a1, c1, c0, st.palette[seed % st.palette.length], .9);
      return
    }
    const scale = low ? 1.6 : 1;
    const ch = st.course * scale, bl = st.block * scale * (low ? 1.2 : 1), rough = (st.rough || .12) * ch;
    const level = k => (k + .32 * (hash(k, seed, 77) - .5)) * ch;
    const length = s1 - s0;
    if (length < .01) return;
    const point = (s, y) => {
      const f = (s - s0) / length;
      const b = lerp3(a0, a1, f), t = lerp3(c0, c1, f);
      const g = t[1] - b[1] > .001 ? (y - b[1]) / (t[1] - b[1]) : 0;
      return lerp3(b, t, g)
    };
    const lowAt = s => mix(a0[1], a1[1], (s - s0) / length), highAt = s => mix(c0[1], c1[1], (s - s0) / length);
    const yMin = min(a0[1], a1[1]), yMax = max(c0[1], c1[1]);
    const j = st.joint * scale;
    for (let k = floor(yMin / ch) - 1; level(k) < yMax; k++) {
      const y0 = level(k), y1 = level(k + 1);
      if (y1 <= yMin) continue;
      const offset = hash(k, seed) * bl;
      const edge = i => offset + i * bl + (i ? (hash(i, k, seed) - .5) * bl * st.jitter : 0);
      for (let i = floor((s0 - offset) / bl) - 1; edge(i) < s1; i++) {
        const p = edge(i), q = edge(i + 1);
        if (q <= s0) continue;
        const r = hash(i, k, seed + 7);
        if (r < st.missing) continue;
        const A = max(s0, p + (p > s0 ? j : 0)), B = min(s1, q - (q < s1 ? j : 0));
        if (B - A < .02) continue;
        const jag = n => (hash(i, k, seed + n) - .5) * rough;
        const loA = max(y0 + j + jag(21), lowAt(A)), hiA = min(y1 - j + jag(23), highAt(A));
        const loB = max(y0 + j + jag(25), lowAt(B)), hiB = min(y1 - j + jag(27), highAt(B));
        if (hiA - loA < .03 && hiB - loB < .03) continue;
        const out = st.relief * (.5 + hash(i, k, seed + 3));
        const lift = p => [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out];
        const h = hash(i, k, seed + 11);
        let colour = st.palette[floor(h * st.palette.length)];
        if (r > .985) colour = 0x6a6558;
        const ground = (lowAt(A) + lowAt(B)) / 2;
        const damp = weather * clamp((y0 - ground) / 1.1, 0, 1);
        const tone = (.84 + .2 * hash(i, k, seed + 5)) * (.8 + .2 * damp);
        quad(lift(point(A, loA)), lift(point(B, loB)), lift(point(B, max(loB, hiB))), lift(point(A, max(loA, hiA))),
          colour, tone)
      }
    }
  }

  // Board-marked concrete: horizontal pours with fine tone changes.
  function concreteFace(a0, a1, c0, c1, detail) {
    const bands = detail ? max(1, Math.round((max(c0[1], c1[1]) - min(a0[1], a1[1])) / .22)) : 1;
    for (let i = 0; i < bands; i++) {
      const t = i / bands, T = (i + 1) / bands;
      quad(lerp3(a0, c0, t), lerp3(a1, c1, t), lerp3(a1, c1, T), lerp3(a0, c0, T), CONCRETE,
        .9 + .07 * sin(i * 2.7) + (i % 3 === 0 ? -.03 : 0))
    }
  }

  // A low irregular crest of lime core along a ruined top.
  function rubbleTop(p0, p1, q0, q1, rnd, detail) {
    if (!detail) {
      quad(p0, p1, q1, q0, CORE, .97);
      return
    }
    const hump = (a, b, t) => {
      const p = lerp3(a, b, t);
      p[1] += .04 + .1 * rnd();
      return p
    };
    const m0 = hump(p0, q0, .5), m1 = hump(p1, q1, .5);
    quad(p0, p1, m1, m0, CORE, .93 + .1 * rnd());
    quad(m0, m1, q1, q0, CORE, .93 + .1 * rnd())
  }

  // Ruined curtain with a lime core faced with coursed rubble.
  function curtain(i, detail) {
    const [a, b] = [wallLine[i], wallLine[i + 1]];
    const length = hypot(b[0] - a[0], b[1] - a[1]);
    const du = (b[0] - a[0]) / length, dv = (b[1] - a[1]) / length;
    const iu = -dv * thickness, iv = du * thickness;
    const behind = towers.some(t => abs(t[0][0] - a[0]) < .01);
    const chunks = Math.ceil(length / 1.2);
    const rnd = generator(911 + i);
    let s = 0;
    for (let k = 0; k < i; k++) s += hypot(wallLine[k + 1][0] - wallLine[k][0], wallLine[k + 1][1] - wallLine[k][1]);
    const profile = t => {
      const g = s + t, east = clamp((g - 88) / 4);
      return mix(1.85, 1.05, east) + .32 * sin(g * .53 + 1.1) + .18 * sin(g * 1.71) + .22 * (hash(floor(g / 1.6), 4) - .5)
    };
    for (let c = 0; c < chunks; c++) {
      const t0 = length * c / chunks, t1 = length * (c + 1) / chunks;
      const o0 = [a[0] + du * t0, a[1] + dv * t0], o1 = [a[0] + du * t1, a[1] + dv * t1];
      const n0 = [o0[0] + iu, o0[1] + iv], n1 = [o1[0] + iu, o1[1] + iv];
      const top0 = H(...o0) + profile(t0), top1 = H(...o1) + profile(t1);
      const outer = [P(o0[0], H(...o0) - .35, o0[1]), P(o1[0], H(...o1) - .35, o1[1])];
      const inner = [P(n0[0], H(...n0) - .35, n0[1]), P(n1[0], H(...n1) - .35, n1[1])];
      const outerTop = [P(o0[0], top0, o0[1]), P(o1[0], top1, o1[1])];
      const innerTop = [P(n0[0], top0 - .05, n0[1]), P(n1[0], top1 - .05, n1[1])];
      const south = [-UZ * du - UX * dv, UX * du - UZ * dv];
      const hintOut = [-south[0], .2, -south[1]], hintIn = [south[0], .2, south[1]];
      if (!behind) stoneFace(outer[0], outer[1], outerTop[0], outerTop[1], s + t0, s + t1, RUBBLE, 31, hintOut, detail);
      stoneFace(inner[1], inner[0], innerTop[1], innerTop[0], -(s + t1), -(s + t0), RUBBLE, 37, hintIn, detail);
      rubbleTop(outerTop[0], outerTop[1], innerTop[0], innerTop[1], rnd, detail);
      if (detail && !low && rnd() < .35) {
        const m = lerp3(outerTop[0], innerTop[1], .5);
        tuft(m[0], m[1] - .03, m[2], .25 + .2 * rnd())
      }
    }
    // Free ends of the curtain.
    for (const [end, o] of [[i === 0, a], [i === wallLine.length - 2, b]]) {
      if (!end) continue;
      const t = o === a ? 0 : length, n = [o[0] + iu, o[1] + iv];
      const top = H(...o) + profile(t);
      stoneFace(P(o[0], H(...o) - .35, o[1]), P(n[0], H(...n) - .35, n[1]), P(o[0], top, o[1]), P(n[0], top, n[1]),
        0, thickness, RUBBLE, 41, [UX * (o === a ? -1 : 1), 0, UZ * (o === a ? -1 : 1)], detail)
    }
  }

  // Solid towers of rubble faced with ashlar.
  function tower([w, nw, ne, e, height], index, detail) {
    const ring = [w, nw, ne, e];
    const ref = min(...ring.map(p => H(...p)));
    const top = ref + height;
    const rnd = generator(400 + index);
    const torn = index === 3;
    const style = torn ? { ...ASHLAR, missing: .34 } : ASHLAR;
    let s = 0;
    for (let k = 0; k < 3; k++) {
      const a = ring[k], b = ring[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]);
      const out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      const hint = [UX * out[0] - UZ * out[1], .1, UZ * out[0] + UX * out[1]];
      // Ashlar survives in the lower courses; above it the lime-and-rubble
      // core stands slightly back from the face, as in the photographs.
      const crest = q => torn ? top - .35 * hash(floor(q * 1.4), index) : top - .06 * hash(floor(q * 2), index);
      const facing = q => min(crest(q) - .05, ref + (torn ? .55 : 1.05) + .55 * hash(floor(q / 1.3), index, 9));
      const m = max(2, Math.round(l / 1.3));
      const inset = [hint[0] * -.14, 0, hint[2] * -.14];
      const back = p => [p[0] + inset[0], p[1], p[2] + inset[2]];
      for (let j = 0; j < m; j++) {
        const f0 = j / m, f1 = (j + 1) / m, q0 = s + f0 * l, q1 = s + f1 * l;
        const p0 = [mix(a[0], b[0], f0), mix(a[1], b[1], f0)], p1 = [mix(a[0], b[0], f1), mix(a[1], b[1], f1)];
        stoneFace(P(p0[0], H(...p0) - .35, p0[1]), P(p1[0], H(...p1) - .35, p1[1]), P(p0[0], facing(q0), p0[1]),
          P(p1[0], facing(q1), p1[1]), q0, q1, style, 51 + index * 7, hint, detail, .8);
        stoneFace(back(P(p0[0], facing(q0) - .02, p0[1])), back(P(p1[0], facing(q1) - .02, p1[1])), back(P(p0[0], crest(q0), p0[1])),
          back(P(p1[0], crest(q1), p1[1])), q0, q1, MORTAR, 57 + index * 7, hint, detail);
        // Ledge where the facing stops.
        quad(P(p0[0], facing(q0), p0[1]), P(p1[0], facing(q1), p1[1]), back(P(p1[0], facing(q1), p1[1])),
          back(P(p0[0], facing(q0), p0[1])), CORE, 1.02)
      }
      s += l
    }
    // Core on top, running back into the curtain.
    const du = e[0] - w[0], dv = e[1] - w[1], l = hypot(du, dv);
    const back = [-dv / l * thickness, du / l * thickness];
    const corners = [[w[0] + back[0], w[1] + back[1]], w, nw, ne, e, [e[0] + back[0], e[1] + back[1]]];
    const flat = [];
    for (const [u, v] of corners) flat.push(...W(u, v));
    polygon(flat, top - .04, CORE);
    if (torn && detail) {
      // The excavated tower shows its stepped core and the robbed facing.
      const c = W((w[0] + ne[0]) / 2, (w[1] + ne[1]) / 2);
      box(c[0], top - .05, c[1], 3.2, .3, 2.6, 0xa39a86, atan2(UZ, UX));
      box(c[0] + .6, top + .2, c[1] - .4, 1.6, .22, 1.4, 0x9d947f, atan2(UZ, UX) + .2)
    }
    if (detail && !low)
      for (let k = 0; k < 4; k++) {
        const f = rnd(), g = rnd();
        const [u, v] = [mix(mix(w[0], e[0], f), mix(nw[0], ne[0], f), g), mix(mix(w[1], e[1], f), mix(nw[1], ne[1], f), g)];
        const [x, z] = W(u, v);
        if (rnd() < .6) tuft(x, top - .06, z, .2 + .25 * rnd());
        else box(x, top - .08, z, .4 + .4 * rnd(), .12 + .15 * rnd(), .5, 0xa69c88, rnd() * 3)
      }
  }

  // Remains of the gate-tower bonded to the west end of the curtain.
  function westGateTower(detail) {
    const ring = [[-8.6, -3.4], [-1.2, -3.8], [-.8, 2.2], [-8.2, 2.6]];
    const rnd = generator(77);
    for (let k = 0; k < 4; k++) {
      const a = ring[k], b = ring[(k + 1) % 4];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const top0 = H(...a) + .45 + .2 * hash(k, 3), top1 = H(...b) + .45 + .2 * hash(k + 1, 3);
      stoneFace(P(a[0], H(...a) - .3, a[1]), P(b[0], H(...b) - .3, b[1]), P(a[0], top0, a[1]), P(b[0], top1, b[1]),
        k * 9, k * 9 + l, RUBBLE, 61, [-(UX * out[0] - UZ * out[1]), 0, -(UZ * out[0] + UX * out[1])], detail)
    }
    const flat = [];
    for (const [u, v] of ring) flat.push(...W(u, v));
    polygon(flat, H(-4.7, -.6) + .5, CORE);
    rubbleTop(P(-7.5, H(-7.5, -2) + .55, -2), P(-2, H(-2, -2) + .52, -2), P(-7.5, H(-7.5, 1) + .5, 1),
      P(-2, H(-2, 1) + .5, 1), rnd, detail)
  }

  // Rough lime-and-stone antemural walls set between the towers.
  const antemurals = [[[15, -11.5], [29, -13.2]], [[45, -14.6], [56.5, -16.4]], [[74, -16.8], [85.5, -16.1]]];

  function antemural([a, b], index, detail) {
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    const nu = -(b[1] - a[1]) / l * .85, nv = (b[0] - a[0]) / l * .85;
    const rnd = generator(700 + index);
    const m = Math.ceil(l / 1.4);
    for (let k = 0; k < m; k++) {
      const f0 = k / m, f1 = (k + 1) / m;
      const p0 = [mix(a[0], b[0], f0), mix(a[1], b[1], f0)], p1 = [mix(a[0], b[0], f1), mix(a[1], b[1], f1)];
      const h0 = .35 + .35 * hash(k + index * 40, 9), h1 = .35 + .35 * hash(k + 1 + index * 40, 9);
      const q0 = [p0[0] + nu, p0[1] + nv], q1 = [p1[0] + nu, p1[1] + nv];
      const t0 = H(...p0) + h0, t1 = H(...p1) + h1;
      stoneFace(P(p0[0], H(...p0) - .2, p0[1]), P(p1[0], H(...p1) - .2, p1[1]), P(p0[0], t0, p0[1]), P(p1[0], t1, p1[1]),
        k * l / m, (k + 1) * l / m, MORTAR,
        71 + index, [UZ, .2, -UX], detail);
      stoneFace(P(q1[0], H(...q1) - .2, q1[1]), P(q0[0], H(...q0) - .2, q0[1]), P(q1[0], t1, q1[1]), P(q0[0], t0, q0[1]),
        -(k + 1) * l / m, -k * l / m, MORTAR,
        73 + index, [-UZ, .2, UX], detail);
      rubbleTop(P(p0[0], t0, p0[1]), P(p1[0], t1, p1[1]), P(q0[0], t0, q0[1]), P(q1[0], t1, q1[1]), rnd, detail)
    }
  }

  // Moat: battered rubble scarp and counterscarp, the barbican along the scarp
  // and a damp floor with moss and standing water.
  function moat(i, detail) {
    const u0 = samples[i], u1 = samples[i + 1];
    const e0 = E(u0), e1 = E(u1), c0 = C(u0), c1 = C(u1);
    const y0 = bottom[i], y1 = bottom[i + 1];
    const rnd = generator(1300 + i);
    // Scarp, facing north.
    stoneFace(P(u0, y0, e0 - batter), P(u1, y1, e1 - batter), P(u0, H(u0, e0) - .15, e0), P(u1, H(u1, e1) - .15, e1), u0, u1,
      SCARP, 81, [UZ, .4, -UX], detail);
    // Counterscarp, facing south. West of the branch the moat opens into it.
    const open = u1 <= branch.u1;
    const cu0 = max(u0, branch.u1), bu0 = max(u0, branch.u1 - batter);
    if (!open) stoneFace(P(u1, y1, c1 + batter), P(bu0, y0, c0 + batter), P(u1, H(u1, c1) - .12, c1),
      P(cu0, H(cu0, c0) - .12, c0), -u1, -bu0, SCARP, 83, [-UZ, .4, UX], detail);
    // Floor.
    const f0 = max(u0, branch.u0 + .3);
    const floor0 = [P(f0, y0, e0 - batter), P(u1, y1, e1 - batter), P(u1, y1, c1 + batter), P(f0, y0, c0 + batter)];
    const wet = hash(i, 17);
    quad(...floor0, wet < .25 ? 0x4a5238 : wet < .55 ? 0x5e6141 : 0x6a6250, .9 + .1 * rnd());
    if (detail && !low) {
      for (let k = 0; k < 3; k++) {
        const u = mix(u0, u1, rnd()), v = mix(e0 - batter, c0 + batter, rnd());
        const [x, z] = W(u, v);
        tuft(x, mix(y0, y1, .5) - .02, z, .2 + .3 * rnd())
      }
      if (wet < .25) {
        const [x, z] = W((u0 + u1) / 2, (e0 + c0) / 2);
        disc(x, mix(y0, y1, .5) + .03, z, .9, .6, 0x3c4a36, 7)
      }
    }
    // Coping on the counterscarp edge, at street level.
    if (open) {
      if (u1 > 8) barbican(max(u0, 8), u1, detail, rnd);
      return
    }
    const k0 = [cu0, c0], k1 = [u1, c1];
    const g0 = H(...k0), g1 = H(...k1);
    quad(P(k0[0], g0 + .1, k0[1] - .35), P(k1[0], g1 + .1, k1[1] - .35), P(k1[0], g1 + .1, k1[1] + .3),
      P(k0[0], g0 + .1, k0[1] + .3), 0xb2ab9a, .98);
    quad(P(k0[0], g0 - .45, k0[1] + .3), P(k1[0], g1 - .45, k1[1] + .3), P(k1[0], g1 + .1, k1[1] + .3),
      P(k0[0], g0 + .1, k0[1] + .3), 0x9f9886, .85);
    // Barbican on top of the scarp.
    if (u1 > 8) barbican(max(u0, 8), u1, detail, rnd)
  }

  function barbican(u0, u1, detail, rnd) {
    const e0 = E(u0), e1 = E(u1);
    const h = u => {
      const g = u * .37;
      return clamp(.55 + .38 * sin(g) + .22 * sin(u * 1.31 + 2) + .3 * (hash(floor(u / 2.2), 5) - .5), .08, 1.6)
    };
    const in0 = e0 + 1.4, in1 = e1 + 1.4;
    const t0 = H(u0, in0) + h(u0), t1 = H(u1, in1) + h(u1);
    stoneFace(P(u0, H(u0, e0) - .4, e0), P(u1, H(u1, e1) - .4, e1), P(u0, t0, e0), P(u1, t1, e1), u0, u1, RUBBLE, 91,
      [UZ, .2, -UX], detail);
    stoneFace(P(u1, H(u1, in1) - .3, in1), P(u0, H(u0, in0) - .3, in0), P(u1, t1 - .04, in1), P(u0, t0 - .04, in0), -u1,
      -u0, RUBBLE, 93, [-UZ, .2, UX], detail);
    rubbleTop(P(u0, t0, e0), P(u1, t1, e1), P(u0, t0 - .04, in0), P(u1, t1 - .04, in1), rnd, detail);
    if (detail && !low && rnd() < .3) {
      const [x, z] = W((u0 + u1) / 2, e0 + .7);
      tuft(x, (t0 + t1) / 2 - .03, z, .3)
    }
  }

  function moatEnds(detail) {
    // East end of the moat.
    const u = moatEnd, c = C(u), e = E(u), y = moatBottom(u);
    stoneFace(P(u, y, c + batter), P(u, y, e - batter), P(u, H(u, c), c), P(u, H(u, e), e), c, e, SCARP, 97,
      [-UX, .3, -UZ], detail);
    // Branch: east counterscarp and the floor.
    const { u0, u1, v0, v1 } = branch;
    stoneFace(P(u1 - batter, branchBottom, v1), P(u1 - batter, branchBottom, v0 + batter), P(u1, H(u1, v1), v1),
      P(u1, H(u1, v0), v0), v1, v0 + batter, SCARP, 99, [-UX, .4, -UZ], detail);
    quad(P(u0 + .3, branchBottom, v0 + batter), P(u1 - batter, branchBottom, v0 + batter),
      P(u1 - batter, branchBottom, v1), P(u0 + .3, branchBottom, v1), 0x575c3e, .9);
    if (detail && !low)
      for (let k = 0; k < 6; k++) {
        const [x, z] = W(u0 + .6 + 3.8 * hash(k, 1), v1 + 1 + 14 * hash(k, 2));
        tuft(x, branchBottom - .02, z, .3 + .25 * hash(k, 3))
      }
  }

  // Puerta de Gibraltar: three paved rooms inside an advanced gate-tower,
  // walls kept 0.35-1.1 m high. The east wall drops into the moat.
  function gate(detail) {
    const rnd = generator(1342);
    const y = gateFloor;
    // Floor and cobbles.
    const flat = [];
    for (const [u, v] of [gateA, gateB, gateC]) flat.push(...W(u, v));
    polygon(flat, y, 0x8f887a);
    if (detail) {
      const n = low ? 160 : 520;
      for (let k = 0; k < n; k++) {
        const v = -18.6 - 24 * rnd(), uMin = westEdge(v) + .9, uMax = 4.8;
        if (uMax <= uMin) continue;
        const u = mix(uMin, uMax, rnd()), s = .14 + .14 * rnd();
        const [x, z] = W(u, v);
        disc(x, y + .012 + .01 * rnd(), z, s, s * (.6 + .5 * rnd()), [0x9a9282, 0x7f796c, 0xa9a08e, 0x8b8476][k % 4], 5)
      }
    }
    // East wall over the branch of the moat.
    const east0 = 4.9, east1 = 6.5, eastTop = v => y + .95 + .18 * sin(v * .9) + .1 * hash(floor(v), 8);
    const pieces = 12;
    for (let k = 0; k < pieces; k++) {
      const v0 = mix(-18, -43.2, k / pieces), v1 = mix(-18, -43.2, (k + 1) / pieces);
      const inMoat = v => v < E(6.5) - .2;
      const base = v => inMoat(v) ? (v < branch.v0 ? branchBottom : moatBottom(6.8)) : H(east1 + .2, v) - .3;
      stoneFace(P(east1 + .3, base(v1), v1), P(east1 + .3, base(v0), v0), P(east1, eastTop(v1), v1), P(east1, eastTop(v0), v0),
        v1, v0, { ...ASHLAR, missing: .05 }, 101, [UX, .2, UZ], detail, .7);
      stoneFace(P(east0, y - .1, v0), P(east0, y - .1, v1), P(east0, eastTop(v0), v0), P(east0, eastTop(v1), v1), v0, v1,
        ASHLAR, 103, [-UX, .2, -UZ], detail);
      rubbleTop(P(east1, eastTop(v0), v0), P(east1, eastTop(v1), v1), P(east0, eastTop(v0), v0), P(east0, eastTop(v1), v1),
        rnd, detail)
    }
    // South wall against the liza, breached where the walkway passes.
    for (const [a, b] of [[-8.4, -.8], [2.3, 4.9]]) {
      const m = max(1, Math.round((b - a) / 1.5));
      for (let k = 0; k < m; k++) {
        const u0 = mix(a, b, k / m), u1 = mix(a, b, (k + 1) / m);
        const top = u => H(u, -17.6) + .25 + .2 * sin(u * 1.3);
        stoneFace(P(u0, H(u0, -17.8) - .3, -17.8), P(u1, H(u1, -17.8) - .3, -17.8), P(u0, top(u0), -17.8), P(u1, top(u1), -17.8),
          u0, u1, RUBBLE, 105, [-UZ, .1, UX], detail);
        stoneFace(P(u1, y - .1, -19.2), P(u0, y - .1, -19.2), P(u1, top(u1), -19.2), P(u0, top(u0), -19.2), -u1, -u0, ASHLAR,
          107, [UZ, .1, -UX], detail);
        rubbleTop(P(u0, top(u0), -17.8), P(u1, top(u1), -17.8), P(u0, top(u0), -19.2), P(u1, top(u1), -19.2), rnd, detail)
      }
    }
    // Cross walls with offset doorways (bent entrance).
    for (const [v, gapA, gapB, h] of [[-25.2, 2.1, 3.5, .8], [-33.4, .5, 1.9, .55]]) {
      const a = westEdge(v) + .7;
      for (const [s, t] of [[a, gapA], [gapB, east0]]) {
        if (t - s < .3) continue;
        const top = y + h + .15 * hash(floor(v), 3);
        stoneFace(P(s, y - .1, v), P(t, y - .1, v), P(s, top, v), P(t, top, v), s, t, ASHLAR, 109, [-UZ, .2, UX], detail);
        stoneFace(P(t, y - .1, v - .9), P(s, y - .1, v - .9), P(t, top, v - .9), P(s, top, v - .9), -t, -s, ASHLAR, 111,
          [UZ, .2, -UX], detail);
        rubbleTop(P(s, top, v), P(t, top, v), P(s, top, v - .9), P(t, top, v - .9), rnd, detail);
        for (const [e, sign] of [[s, -1], [t, 1]])
          stoneFace(P(e, y - .1, v), P(e, y - .1, v - .9), P(e, top, v), P(e, top, v - .9), 0, .9, ASHLAR, 113,
            [UX * sign, .2, UZ * sign], detail)
      }
    }
    // The first steps of the stair to the upper floor of the tower.
    for (let k = 0; k < 4; k++) {
      const [x, z] = W(-3.2, -20.4 - k * .34);
      box(x, y, z, 1.3, .18 * (k + 1), .36, k % 2 ? 0xa89c84 : 0xb3a68d, atan2(UZ, UX))
    }
  }

  // Concrete enclosure of the gate pit, capped in weathering steel, with the
  // relief lettering of the site name along its inner face.
  const westWall = [[-17.8, -1.9], [-15.1, -7.8], [gateA[0] + .1, gateA[1]], [gateC[0] - .05, gateC[1] - .05]];

  function enclosure(detail) {
    for (let k = 0; k < westWall.length - 1; k++) {
      const a = westWall[k], b = westWall[k + 1];
      const pit = k === 2;
      const m = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let j = 0; j < m; j++) {
        const p = [mix(a[0], b[0], j / m), mix(a[1], b[1], j / m)], q = [mix(a[0], b[0], (j + 1) / m), mix(a[1], b[1], (j + 1) / m)];
        const top = u => H(u[0] - 1.2, u[1] + .3) + 1.02;
        const low0 = pit ? gateFloor - .2 : H(...p) - .3, low1 = pit ? gateFloor - .2 : H(...q) - .3;
        concreteFace(P(p[0], low0, p[1]), P(q[0], low1, q[1]), P(p[0], top(p), p[1]), P(q[0], top(q), q[1]), detail);
        const back = [p[0] - .35, p[1]], back1 = [q[0] - .35, q[1]];
        concreteFace(P(back1[0], H(...back1) - .3, back1[1]), P(back[0], H(...back) - .3, back[1]), P(back1[0], top(q), back1[1]),
          P(back[0], top(p), back[1]), false);
        quad(P(p[0] + .03, top(p) + .07, p[1]), P(q[0] + .03, top(q) + .07, q[1]), P(back1[0] - .03, top(q) + .07, back1[1]),
          P(back[0] - .03, top(p) + .07, back[1]), CORTEN, 1);
        quad(P(p[0] + .03, top(p) - .32, p[1]), P(q[0] + .03, top(q) - .32, q[1]), P(q[0] + .03, top(q) + .07, q[1]),
          P(p[0] + .03, top(p) + .07, p[1]), CORTEN, .82)
      }
    }
    // North end of the branch: retaining wall with the blind arch of the
    // unexcavated moat.
    const v = branch.v1, a = 6.1, b = 12.9;
    const top = u => H(u, v - .6) + 1.02;
    const m = 3;
    for (let j = 0; j < m; j++) {
      const p = mix(a, b, j / m), q = mix(a, b, (j + 1) / m);
      concreteFace(P(q, branchBottom - .2, v), P(p, branchBottom - .2, v), P(q, top(q), v), P(p, top(p), v), detail);
      concreteFace(P(p, H(p, v - .38) - .3, v - .38), P(q, H(q, v - .38) - .3, v - .38), P(p, top(p), v - .38),
        P(q, top(q), v - .38), false);
      quad(P(p, top(p) + .07, v + .03), P(q, top(q) + .07, v + .03), P(q, top(q) + .07, v - .38), P(p, top(p) + .07, v - .38),
        CORTEN, 1)
    }
    const cx = 9.4, cy = branchBottom + 1.1, r = 1.35;
    let prev = null;
    for (let k = 0; k <= 12; k++) {
      const t = -.2 + (PI + .4) * k / 12;
      const inner = P(cx + r * cos(t), cy + r * sin(t), v + .02), outer = P(cx + (r + .3) * cos(t), cy + (r + .3) * sin(t), v + .02);
      if (prev) {
        quad(prev[0], inner, outer, prev[1], k % 2 ? 0xa45b3d : 0xb9714d, .95);
        tri(P(cx, cy, v + .01), prev[0], inner, 0x2a2622, 1)
      }
      prev = [inner, outer]
    }
    quad(P(cx - r * cos(.2), branchBottom, v + .01), P(cx + r * cos(.2), branchBottom, v + .01),
      P(cx + r * cos(.2), cy - r * sin(.2), v + .01), P(cx - r * cos(.2), cy - r * sin(.2), v + .01), 0x2a2622, 1)
  }

  function lettering() {
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 96;
    const c = canvas.getContext('2d');
    c.fillStyle = '#7b4a2d';
    c.fillRect(0, 0, 4096, 96);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? '#6b3c22' : '#8d5733';
      c.globalAlpha = .18;
      c.fillRect(Math.random() * 4096, Math.random() * 96, 3 + Math.random() * 12, 2 + Math.random() * 6)
    }
    c.globalAlpha = 1;
    c.font = '600 58px Georgia, "Times New Roman", serif';
    c.textBaseline = 'middle';
    const text = 'RECINTO ARQUEOLÓGICO DE LAS MURALLAS MERINÍES DE ALGECIRAS  ·  PUERTA DE GIBRALTAR';
    const w = c.measureText(text).width;
    const sx = min(1, 3900 / w);
    c.save();
    c.translate(98, 50);
    c.scale(sx * 1.05, 1);
    c.fillStyle = '#3e2414';
    c.fillText(text, 2, 3);
    c.fillStyle = '#a7683d';
    c.fillText(text, 0, 0);
    c.restore();
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const a = [westWall[2][0] + .05, westWall[2][1]], b = [westWall[3][0] + .05, westWall[3][1]];
    const length = hypot(b[0] - a[0], b[1] - a[1]);
    const top = u => H(u[0] - 1.2, u[1] + .3) + 1.02;
    const g = new T.PlaneGeometry(length, .34, 16, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = (p.getX(i) + length / 2) / length, yy = p.getY(i);
      const u = [mix(a[0], b[0], f), mix(a[1], b[1], f)];
      const [x, z] = W(...u);
      p.setXYZ(i, x, top(u) - .14 + yy, z)
    }
    g.computeBoundingSphere();
    const sign = new T.Mesh(g, lightMaterial(new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }), 'sign'));
    scene.add(sign);
    return sign
  }

  // Puente Meriní: one arch of brick with a band of small blind arches, over
  // the moat branch beside the gate. 3.5 m wide and about 7 m long.
  const deckY = max(H(4.9, -32.6), H(13.5, -32.6)) + .12;

  function bridge(detail) {
    const vs = -30.85, vn = -34.35, cx = 9.1, r = 1.9, spring = branchBottom + .45, centre = branchBottom + .65;
    const intrados = u => abs(u - cx) < r ? centre + Math.sqrt(r * r - (u - cx) ** 2) : spring;
    for (const [v, sign] of [[vs, 1], [vn, -1]]) {
      const face = [-UZ * sign, .1, UX * sign];
      const cols = detail ? 22 : 6;
      for (let k = 0; k < cols; k++) {
        const u0 = mix(6.55, 12.45, k / cols), u1 = mix(6.55, 12.45, (k + 1) / cols);
        const b0 = abs(u0 - cx) < r ? intrados(u0) : branchBottom, b1 = abs(u1 - cx) < r ? intrados(u1) : branchBottom;
        stoneFace(P(u0, b0, v), P(u1, b1, v), P(u0, deckY - .12, v), P(u1, deckY - .12, v), u0, u1, BRIDGE, 121, [face[0], 0, face[2]],
          detail)
      }
      // Brick voussoirs.
      const ring = (t, rr) => P(cx + rr * cos(t), centre + rr * sin(t), v + .04 * sign);
      const n = 16;
      for (let k = 0; k < n; k++) {
        const t0 = -.22 + (PI + .44) * k / n, t1 = -.22 + (PI + .44) * (k + 1) / n;
        quad(ring(t0, r), ring(t1, r), ring(t1, r + .42), ring(t0, r + .42), k % 2 ? 0xa3573a : 0xbb7350, .95)
      }
      // Alfiz and a blind horseshoe arch on each spandrel.
      const alfiz = (u0, u1, y0, y1) => quad(P(u0, y0, v + .05 * sign), P(u1, y0, v + .05 * sign), P(u1, y1, v + .05 * sign),
        P(u0, y1, v + .05 * sign), 0xa65d3f, .9);
      alfiz(6.6, 12.4, deckY - .45, deckY - .32);
      for (const bu of [6.95, 11.25]) {
        const by = centre + 1.15, br = .32;
        let prev = null;
        for (let k = 0; k <= 8; k++) {
          const t = -.35 + (PI + .7) * k / 8;
          const a = P(bu + br * cos(t), by + br * sin(t), v + .05 * sign), b = P(bu + (br + .12) * cos(t), by + (br + .12) * sin(t),
            v + .05 * sign);
          if (prev) {
            quad(prev[0], a, b, prev[1], 0xae6545, .95);
            tri(P(bu, by, v + .045 * sign), prev[0], a, 0x5c4c3d, 1)
          }
          prev = [a, b]
        }
        quad(P(bu - br * .94, by - .75, v + .045 * sign), P(bu + br * .94, by - .75, v + .045 * sign),
          P(bu + br * .94, by - br * .34, v + .045 * sign), P(bu - br * .94, by - br * .34, v + .045 * sign), 0x5c4c3d, 1)
      }
    }
    // Brick barrel under the arch.
    const n = 16;
    for (let k = 0; k < n; k++) {
      const t0 = -.22 + (PI + .44) * k / n, t1 = -.22 + (PI + .44) * (k + 1) / n;
      const a = t => P(cx + r * cos(t), centre + r * sin(t), vs), b = t => P(cx + r * cos(t), centre + r * sin(t), vn);
      quad(a(t0), a(t1), b(t1), b(t0), 0x8c4b33, .8 + .1 * (k % 2))
    }
    // Deck, kerbs and the galvanised handrails of the visitors' crossing.
    quad(P(4.9, deckY, vs), P(13.5, deckY, vs), P(13.5, deckY, vn), P(4.9, deckY, vn), 0xb9b1a0, 1);
    for (const v of [vs, vn]) {
      const [kx, kz] = W(9.2, v);
      box(kx, deckY - .15, kz, 8.6, .3, .22, 0xa7a08f, atan2(UZ, UX));
      railing([[4.9, v + (v === vs ? -.15 : .15)], [13.5, v + (v === vs ? -.15 : .15)]], () => deckY + .15, detail)
    }
  }

  // Galvanised tube railing along a local polyline. base(u, v) gives the foot.
  function railing(points, base, detail, height = 1) {
    for (let k = 0; k < points.length - 1; k++) {
      const a = points[k], b = points[k + 1];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const m = max(1, Math.round(l / 1.6));
      for (let j = 0; j < m; j++) {
        const p = [mix(a[0], b[0], j / m), mix(a[1], b[1], j / m)], q = [mix(a[0], b[0], (j + 1) / m), mix(a[1], b[1], (j + 1) / m)];
        const [x0, z0] = W(...p), [x1, z1] = W(...q);
        const y0 = base(...p), y1 = base(...q);
        const ang = atan2(z1 - z0, x1 - x0);
        cylinder(x0, z0, y0, .028, height, STEEL, detail ? 6 : 4);
        if (!detail) {
          quad([x0, y0 + height, z0], [x1, y1 + height, z1], [x1, y1 + height - .06, z1], [x0, y0 + height - .06, z0], STEEL, 1);
          continue
        }
        const rail = (h, w) => {
          const A = [x0, y0 + h, z0], B = [x1, y1 + h, z1];
          const s = w / 2, cx = -sin(ang) * s, cz = cos(ang) * s;
          quad([A[0] - cx, A[1] + s, A[2] - cz], [B[0] - cx, B[1] + s, B[2] - cz], [B[0] + cx, B[1] + s, B[2] + cz],
            [A[0] + cx, A[1] + s, A[2] + cz], STEEL, 1.05);
          quad([A[0] - cx, A[1] - s, A[2] - cz], [B[0] - cx, B[1] - s, B[2] - cz], [B[0] - cx, B[1] + s, B[2] - cz],
            [A[0] - cx, A[1] + s, A[2] - cz], STEEL, .85);
          quad([A[0] + cx, A[1] - s, A[2] + cz], [B[0] + cx, B[1] - s, B[2] + cz], [B[0] + cx, B[1] + s, B[2] + cz],
            [A[0] + cx, A[1] + s, A[2] + cz], STEEL, .85)
        };
        rail(height, .05);
        rail(height * .5, .035)
      }
      if (k === points.length - 2) {
        const [x1, z1] = W(...b);
        cylinder(x1, z1, base(...b), .028, height, STEEL, detail ? 6 : 4)
      }
    }
  }

  // Galvanised bar fence on a concrete upstand, as along both streets.
  function fence(points, detail, opening = () => false) {
    for (let k = 0; k < points.length - 1; k++) {
      const a = points[k], b = points[k + 1];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const m = max(1, Math.round(l / 2.2));
      for (let j = 0; j < m; j++) {
        const p = [mix(a[0], b[0], j / m), mix(a[1], b[1], j / m)], q = [mix(a[0], b[0], (j + 1) / m), mix(a[1], b[1], (j + 1) / m)];
        if (opening((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) continue;
        const [x0, z0] = W(...p), [x1, z1] = W(...q);
        const y0 = elevation(x0, z0), y1 = elevation(x1, z1);
        const nx = -(z1 - z0), nz = x1 - x0, nl = hypot(nx, nz) || 1;
        const ox = nx / nl * .12, oz = nz / nl * .12;
        quad([x0 - ox, y0 + .28, z0 - oz], [x1 - ox, y1 + .28, z1 - oz], [x1 + ox, y1 + .28, z1 + oz], [x0 + ox, y0 + .28, z0 + oz],
          CONCRETE, 1.05);
        for (const s of [-1, 1])
          quad([x0 + ox * s, y0 - .2, z0 + oz * s], [x1 + ox * s, y1 - .2, z1 + oz * s], [x1 + ox * s, y1 + .28, z1 + oz * s],
            [x0 + ox * s, y0 + .28, z0 + oz * s], CONCRETE, .88);
        box(x0, y0 + .28, z0, .07, 1.12, .07, STEEL);
        const rail = h => {
          quad([x0, y0 + h, z0], [x1, y1 + h, z1], [x1, y1 + h + .045, z1], [x0, y0 + h + .045, z0], STEEL, .95);
          quad([x0, y0 + h + .045, z0], [x1, y1 + h + .045, z1], [x1 + ox * .3, y1 + h + .045, z1 + oz * .3],
            [x0 + ox * .3, y0 + h + .045, z0 + oz * .3], STEEL, 1.1)
        };
        rail(.36);
        rail(1.34);
        if (!detail) {
          quad([x0, y0 + .36, z0], [x1, y1 + .36, z1], [x1, y1 + 1.36, z1], [x0, y0 + 1.36, z0], 0x8b908f, .55);
          continue
        }
        const len = hypot(x1 - x0, z1 - z0), bars = Math.round(len / .13);
        const tx = (x1 - x0) / len, tz = (z1 - z0) / len, w = .012, d = ox / .12 * .012, e = oz / .12 * .012;
        for (let i = 1; i < bars; i++) {
          const f = i / bars, x = mix(x0, x1, f), z = mix(z0, z1, f), y = mix(y0, y1, f);
          quad([x - tx * w, y + .3, z - tz * w], [x + tx * w, y + .3, z + tz * w], [x + tx * w, y + 1.36, z + tz * w],
            [x - tx * w, y + 1.36, z - tz * w], STEEL, .9);
          quad([x - d, y + .3, z - e], [x + d, y + .3, z + e], [x + d, y + 1.36, z + e], [x - d, y + 1.36, z - e], STEEL, .75)
        }
      }
      if (k === points.length - 2) {
        const [x1, z1] = W(...b);
        box(x1, elevation(x1, z1) + .28, z1, .07, 1.12, .07, STEEL)
      }
    }
  }

  // Raised steel walkway from the liza over the gate to the bridge.
  const walk = [[.9, -14.6], [.9, -31.4], [4.9, -32.6]];

  function walkway(detail) {
    const y0 = H(...walk[0]) + .06;
    const lengths = [0];
    for (let k = 1; k < walk.length; k++)
      lengths.push(lengths[k - 1] + hypot(walk[k][0] - walk[k - 1][0], walk[k][1] - walk[k - 1][1]));
    const total = lengths[lengths.length - 1];
    const deck = s => mix(y0, deckY, clamp(s / total));
    for (let k = 0; k < walk.length - 1; k++) {
      const a = walk[k], b = walk[k + 1];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const du = (b[0] - a[0]) / l, dv = (b[1] - a[1]) / l;
      const half = .95;
      const m = Math.ceil(l / 2.5);
      for (let j = 0; j < m; j++) {
        const f0 = j / m, f1 = (j + 1) / m;
        const p = [mix(a[0], b[0], f0), mix(a[1], b[1], f0)], q = [mix(a[0], b[0], f1), mix(a[1], b[1], f1)];
        const h0 = deck(lengths[k] + f0 * l), h1 = deck(lengths[k] + f1 * l);
        const L = [-dv * half, du * half];
        quad(P(p[0] + L[0], h0, p[1] + L[1]), P(q[0] + L[0], h1, q[1] + L[1]), P(q[0] - L[0], h1, q[1] - L[1]),
          P(p[0] - L[0], h0, p[1] - L[1]), 0x8f9290, 1.05);
        for (const s of [-1, 1]) {
          quad(P(p[0] + L[0] * s, h0, p[1] + L[1] * s), P(q[0] + L[0] * s, h1, q[1] + L[1] * s),
            P(q[0] + L[0] * s, h1 - .22, q[1] + L[1] * s), P(p[0] + L[0] * s, h0 - .22, p[1] + L[1] * s), DARK_STEEL, .9)
        }
        if (detail) {
          // Grating slots.
          for (let i = 0; i < 6; i++) {
            const t = (i + .5) / 6;
            const c = [mix(p[0], q[0], t), mix(p[1], q[1], t)], hh = mix(h0, h1, t) + .004;
            quad(P(c[0] + L[0] * .9, hh, c[1] + L[1] * .9), P(c[0] + L[0] * .9 + du * .06, hh, c[1] + L[1] * .9 + dv * .06),
              P(c[0] - L[0] * .9 + du * .06, hh, c[1] - L[1] * .9 + dv * .06), P(c[0] - L[0] * .9, hh, c[1] - L[1] * .9), 0x5f6462, 1)
          }
        }
        // Posts down to the floor of the gate.
        const foot = [p[0], p[1]];
        const ground = foot[1] < -18.3 ? gateFloor : H(...foot);
        if (h0 - ground > .3)
          for (const s of [-1, 1]) {
            const [x, z] = W(foot[0] + L[0] * s * .8, foot[1] + L[1] * s * .8);
            box(x, ground - .05, z, .12, h0 - ground - .1, .12, DARK_STEEL, atan2(UZ, UX))
          }
      }
      for (const s of [-1, 1]) {
        const off = [-dv * .98 * s, du * .98 * s];
        railing([[a[0] + off[0], a[1] + off[1]], [b[0] + off[0], b[1] + off[1]]],
          (u, v) => {
            let best = 0, d = Infinity;
            for (let t = 0; t <= 1.001; t += .05) {
              const c = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
              const dd = hypot(c[0] - u, c[1] - v);
              if (dd < d) {
                d = dd;
                best = t
              }
            }
            return deck(lengths[k] + best * l)
          }, detail)
      }
    }
  }

  // Stepped ramps down to the seafront and from Calle Baluarte.
  function stair(points, width, detail, side = true) {
    const [a, b] = points;
    const l = hypot(b[0] - a[0], b[1] - a[1]);
    const du = (b[0] - a[0]) / l, dv = (b[1] - a[1]) / l;
    const L = [-dv * width / 2, du * width / 2];
    const riser = .16;
    const at = t => [a[0] + du * t, a[1] + dv * t];
    const ground = t => {
      const c = at(t);
      return max(H(...c), H(c[0] + L[0], c[1] + L[1]), H(c[0] - L[0], c[1] - L[1]))
    };
    let t = 0, level = Math.ceil(ground(0) / riser) * riser + .02;
    const step = .25;
    while (t < l - .01) {
      let T = t;
      while (T < l && Math.ceil(ground(T) / riser) * riser + .02 >= level - .001) T = min(l, T + step);
      const p = at(t), q = at(T);
      quad(P(p[0] + L[0], level, p[1] + L[1]), P(q[0] + L[0], level, q[1] + L[1]), P(q[0] - L[0], level, q[1] - L[1]),
        P(p[0] - L[0], level, p[1] - L[1]), 0xc8c3b7, .97 + .05 * sin(t));
      if (detail) quad(P(q[0] + L[0], level + .002, q[1] + L[1]), P(q[0] - du * .06 + L[0], level + .002, q[1] - dv * .06 + L[1]),
        P(q[0] - du * .06 - L[0], level + .002, q[1] - dv * .06 - L[1]), P(q[0] - L[0], level + .002, q[1] - L[1]), 0x9d998f, 1);
      if (T >= l) break;
      const next = Math.ceil(ground(T) / riser) * riser + .02;
      quad(P(q[0] + L[0], next, q[1] + L[1]), P(q[0] - L[0], next, q[1] - L[1]), P(q[0] - L[0], level, q[1] - L[1]),
        P(q[0] + L[0], level, q[1] + L[1]), 0xaaa598, .82);
      // Upstands at both sides.
      if (side)
        for (const s of [-1, 1]) {
          const A = [p[0] + L[0] * s * 1.04, p[1] + L[1] * s * 1.04], B = [q[0] + L[0] * s * 1.04, q[1] + L[1] * s * 1.04];
          quad(P(A[0], H(...A) - .3, A[1]), P(B[0], H(...B) - .3, B[1]), P(B[0], level + .35, B[1]),
            P(A[0], level + .35, A[1]), CONCRETE, .86)
        }
      level = next;
      t = T
    }
  }

  // Interpretation lectern, steel with a plain graphic panel.
  function lectern(u, v, face) {
    const [x, z] = W(u, v), y = H(u, v);
    localFrame(x, z, face, () => {
      box(0, y, 0, .09, .86, .09, DARK_STEEL);
      box(0, y + .78, -.05, .92, .05, .64, DARK_STEEL);
      const tilt = .5;
      const p = (a, b) => [a, y + .9 + b * sin(tilt), -.05 + b * cos(tilt) * -1];
      quad(p(-.42, -.28), p(.42, -.28), p(.42, .28), p(-.42, .28), 0xd8cfb8, 1.05);
      quad(p(-.39, .12), p(.05, .12), p(.05, .25), p(-.39, .25), 0x6f3f27, 1);
      quad(p(.1, -.24), p(.39, -.24), p(.39, .18), p(.1, .18), 0xb59e74, .95)
    })
  }

  function globeLamp(u, v) {
    const [x, z] = W(u, v), y = H(u, v);
    cylinder(x, z, y, .07, 3.6, DARK_STEEL, 8);
    cylinder(x, z, y, .13, .45, DARK_STEEL, 8);
    blob(x, y + 3.92, z, .28, .28, .28, 0xf3f1e6, 8)
  }

  function bench(u, v, face) {
    const [x, z] = W(u, v), y = H(u, v);
    localFrame(x, z, face, () => {
      box(0, y - .1, 0, 1.9, .5, .5, 0xc1bdb2);
      box(0, y + .4, 0, 1.95, .06, .52, 0x8a6143)
    })
  }

  // Cages of stone shot from the siege of 1342-1344 and loose mouldings.
  function cage(u, v, rnd) {
    const [x, z] = W(u, v), y = H(u, v);
    for (let k = 0; k < 12; k++) {
      const a = k * PI / 6;
      box(x + .58 * cos(a), y, z + .58 * sin(a), .025, 1.15, .025, 0x4b4f4d)
    }
    for (const h of [.05, .6, 1.13]) {
      let prev = [x + .58, z];
      for (let k = 1; k <= 12; k++) {
        const a = k * PI / 6, p = [x + .58 * cos(a), z + .58 * sin(a)];
        quad([prev[0], y + h, prev[1]], [p[0], y + h, p[1]], [p[0], y + h + .03, p[1]], [prev[0], y + h + .03, prev[1]], 0x4b4f4d, 1);
        prev = p
      }
    }
    for (let k = 0; k < 26; k++) {
      const a = rnd() * 6.28, d = .4 * Math.sqrt(rnd()), r = .14 + .07 * rnd();
      blob(x + d * cos(a), y + r + .95 * rnd(), z + d * sin(a), r, r, r, [0xb7ae9c, 0xa69c88, 0xc2b8a5][k % 3], 5)
    }
  }

  function fragments(detail, rnd) {
    for (let k = 0; k < 7; k++) {
      const u = 74.5 + k * 1.3 + .3 * rnd(), v = -9.4 - .5 * rnd();
      const [x, z] = W(u, v), y = H(u, v);
      if (k === 3) {
        cylinder(x, z, y - .05, .32, .55, 0xd3ccbc, detail ? 10 : 6);
        continue
      }
      box(x, y - .05, z, .55 + .4 * rnd(), .35 + .25 * rnd(), .45 + .3 * rnd(), k % 2 ? 0xcdc5b3 : 0xbfb39b, rnd() * 3);
      if (detail && k % 2) box(x, y + .32, z, .5, .08, .4, 0xd6cfbf, rnd() * 3)
    }
  }

  // Register the scene in the 120 m cells it occupies.
  for (let i = 0; i < wallLine.length - 1; i++) {
    const m = [(wallLine[i][0] + wallLine[i + 1][0]) / 2, (wallLine[i][1] + wallLine[i + 1][1]) / 2];
    site(...m, detail => curtain(i, detail))
  }
  towers.forEach((t, i) => site(t[1][0], t[1][1], detail => tower(t, i, detail)));
  site(-4.7, -.6, detail => westGateTower(detail));
  antemurals.forEach((a, i) => site(...a[0], detail => antemural(a, i, detail)));
  for (let i = 0; i < samples.length - 1; i++) site(samples[i], C(samples[i]), detail => moat(i, detail));
  site(moatEnd, -30, detail => moatEnds(detail));
  site(0, -30, detail => {
    gate(detail);
    enclosure(detail);
    bridge(detail);
    walkway(detail)
  });
  // Fences along both streets, the viewpoint and the walkways.
  const southFence = [[-17.8, -1.9], [-.3, 4.5], [66.1, -2.06], [86.3, -3.85], [115.7, -.5]];
  site(30, 0, detail => fence(southFence.slice(0, 3), detail, (u) => u > -4.6 && u < -.4));
  site(90, 0, detail => fence(southFence.slice(2), detail));
  const counterscarp = [];
  for (let u = 12.5; u < moatEnd; u += 4) counterscarp.push([u, C(u) - .1]);
  counterscarp.push([moatEnd, C(moatEnd) - .1]);
  for (let k = 0; k < counterscarp.length - 1; k += 6) {
    const part = counterscarp.slice(k, k + 7);
    site(...part[0], detail => fence(part, detail))
  }
  site(15, -38, detail => {
    railing([[12.6, -44.2], [12.6, -28.6], [18.7, -28.6]], (u, v) => H(u, v) + .05, detail);
    railing([[6.1, -44.5], [12.6, -44.5]], (u, v) => H(u, v - .4) + 1.05, detail, .9);
    for (const v of [-46, -41.4, -36.8]) bench(16.6, v, atan2(UZ, UX) + PI / 2);
    globeLamp(17.6, -43.8);
    globeLamp(17.4, -31.2);
    lectern(14.2, -30.4, atan2(-UX, UZ));
    if (detail)
      for (let k = 0; k < 4; k++) {
        const [x, z] = W(17.9 + k * .45, -45 + k * 4.4);
        cylinder(x, z, elevation(x, z), .09, .75, DARK_STEEL, 8)
      }
    const g = W(15.1, -47.2);
    grove(g[0], g[1], false, elevation(...g), detail)
  });
  // Liza handrail between the barbican and the gravel path.
  const lizaRail = [];
  for (let u = 9; u < moatEnd; u += 4) lizaRail.push([u, E(u) + 1.85]);
  for (let k = 0; k < lizaRail.length - 1; k += 6) {
    const part = lizaRail.slice(k, k + 7);
    site(...part[0], detail => railing(part, (u, v) => H(u, v), detail, .95))
  }
  site(137, -24, detail => {
    stair([[121.8, -23.3], [153.3, -13.7]], 5.2, detail);
    stair([[118.6, 1.2], [126.4, -12.8]], 3, detail);
    lectern(118.8, -20.8, atan2(UZ, UX) + PI / 2)
  });
  site(105, -10, detail => {
    const rnd = generator(1344);
    if (detail) for (const [u, v] of [[103.8, -12.6], [106, -14.1], [108.4, -12.9]]) cage(u, v, rnd);
    fragments(detail, rnd)
  });
  site(59, -18.6, () => lectern(59, -18.6, atan2(UZ, UX) + PI / 2));
  site(2.7, -12.2, () => lectern(2.7, -12.2, atan2(UZ, UX) + PI / 2));
  // Low beacons along the walk.
  const walkLine = [[-.1, -13.7], [1.7, -13.9], [59.8, -21.1], [121.8, -23.3]];
  site(60, -20, detail => {
    if (!detail) return;
    for (let k = 0; k < walkLine.length - 1; k++) {
      const a = walkLine[k], b = walkLine[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 3; t < l; t += 7.5) {
        const u = a[0] + (b[0] - a[0]) * t / l, v = a[1] + (b[1] - a[1]) * t / l + 1.75;
        const [x, z] = W(u, v);
        disc(x, elevation(x, z) + .03, z, .11, .11, 0xe9e6da, 8)
      }
    }
  });
  const sign = lettering();

  // Remove the ground where the moat and the gate pit are excavated. The
  // street grades and the elevation model are not changed.
  const holes = [];
  const worldQuad = pts => pts.map(p => W(...p));
  holes.push(worldQuad([gateA, gateB, gateC]));
  holes.push(worldQuad([[branch.u0, branch.v0], [branch.u1, branch.v0], [branch.u1, branch.v1], [branch.u0, branch.v1]]));
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i], b = samples[i + 1];
    holes.push(worldQuad([[a, E(a)], [b, E(b)], [b, C(b)], [i === 0 ? branch.u1 - .01 : a, C(a)]]))
  }
  for (const h of holes) {
    let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity, s = 0;
    for (let i = 0; i < h.length; i++) {
      const [a, b] = h[i], [c, d] = h[(i + 1) % h.length];
      x = min(x, a), X = max(X, a), z = min(z, b), Z = max(Z, b);
      s += a * d - c * b
    }
    h.box = [x, z, X, Z];
    h.sign = Math.sign(s)
  }

  function clipHalf(poly, a, b, sign, keepInside) {
    const side = p => sign * ((b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      const sp = side(p), sq = side(q);
      const inP = keepInside ? sp >= 0 : sp < 0, inQ = keepInside ? sq >= 0 : sq < 0;
      if (inP) out.push(p);
      if (inP !== inQ) {
        const t = sp / (sp - sq);
        out.push(p.map((value, k) => value + (q[k] - value) * t))
      }
    }
    return out.length >= 3 ? out : null
  }

  function subtract(poly, h) {
    const pieces = [];
    let rest = poly;
    for (let i = 0; i < h.length && rest; i++) {
      const a = h[i], b = h[(i + 1) % h.length];
      const outside = clipHalf(rest, a, b, h.sign, false);
      if (outside) pieces.push(outside);
      rest = clipHalf(rest, a, b, h.sign, true)
    }
    return pieces
  }

  function carve(g, x, z) {
    if (x + 120 < -760 || x > -540 || z + 120 < -520 || z > -380) return g;
    const nearby = holes.filter(h => h.box[0] < x + 120 && h.box[2] > x && h.box[1] < z + 120 && h.box[3] > z);
    if (!nearby.length) return g;
    const { position, uv, color } = g.attributes;
    const vertex = i => [position.getX(i), position.getY(i), position.getZ(i), uv.getX(i), uv.getY(i), color.getX(i)];
    const count = g.index ? g.index.count : position.count;
    const points = [], texcoords = [], light = [];
    const at = i => g.index ? g.index.getX(i) : i;
    const reach = nearby.reduce((r, h) => [min(r[0], h.box[0]), min(r[1], h.box[1]), max(r[2], h.box[2]), max(r[3], h.box[3])], [Infinity, Infinity, -Infinity, -Infinity]);
    for (let i = 0; i < count; i += 3) {
      const ids = [at(i), at(i + 1), at(i + 2)];
      const xs = ids.map(k => position.getX(k)), zs = ids.map(k => position.getZ(k));
      if (max(...xs) < reach[0] || min(...xs) > reach[2] || max(...zs) < reach[1] || min(...zs) > reach[3]) {
        for (const k of ids) {
          points.push(position.getX(k), position.getY(k), position.getZ(k));
          texcoords.push(uv.getX(k), uv.getY(k));
          light.push(color.getX(k), color.getY(k), color.getZ(k))
        }
        continue
      }
      let polys = [ids.map(vertex)];
      for (const h of nearby) {
        const next = [];
        for (const p of polys) {
          let px = Infinity, pz = Infinity, PX = -Infinity, PZ = -Infinity;
          for (const v of p) px = min(px, v[0]), PX = max(PX, v[0]), pz = min(pz, v[2]), PZ = max(PZ, v[2]);
          if (PX < h.box[0] || px > h.box[2] || PZ < h.box[1] || pz > h.box[3]) next.push(p);
          else next.push(...subtract(p, h))
        }
        polys = next
      }
      for (const p of polys)
        for (let j = 1; j < p.length - 1; j++)
          for (const v of [p[0], p[j], p[j + 1]]) {
            points.push(v[0], v[1], v[2]);
            texcoords.push(v[3], v[4]);
            light.push(v[5], v[5], v[5])
          }
    }
    const patch = new T.BufferGeometry();
    patch.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    patch.setAttribute('uv', new T.Float32BufferAttribute(texcoords, 2));
    patch.setAttribute('color', new T.Float32BufferAttribute(light, 3));
    g.dispose();
    return patch
  }
  const quayCut = hub.cutQuay;
  hub.cutQuay = (g, x, z) => carve(quayCut(g, x, z), x, z);

  // Ground paint: gravel liza, the precast walk with weathering-steel edging,
  // paving on the viewpoint and the street-side strip.
  const pathOf = pts => {
    const p = new Path2D();
    for (const [u, v] of pts) p.lineTo(...W(u, v));
    return p
  };
  const area = pathOf(outline);
  area.closePath();
  const walkPath = pathOf(walkLine);
  const viewpoint = pathOf([[12.5, -28.4], [18.7, -29.8], [15.7, -48.1], [12.5, -48]]);
  viewpoint.closePath();
  const strip = pathOf([...counterscarp, ...[...counterscarp].reverse().map(([u]) => [u, N(u) + .05])]);
  strip.closePath();
  const wallFoot = pathOf([...wallLine.map(([u, v]) => [u, v + thickness + .2]), ...southFence.slice().reverse()]);
  wallFoot.closePath();
  // Parallel offsets of the walk, for the open joints of the precast grid.
  const offsets = [];
  for (const o of [-1.3, -.85, -.4, .05, .5, .95, 1.4]) {
    const p = new Path2D();
    for (let k = 0; k < walkLine.length; k++) {
      const a = walkLine[max(0, k - 1)], b = walkLine[min(walkLine.length - 1, k + 1)];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      p.lineTo(...W(walkLine[k][0] - (b[1] - a[1]) / l * o, walkLine[k][1] + (b[0] - a[0]) / l * o))
    }
    offsets.push(p)
  }
  // Planting between the wall and the walk (approximate): rosemary, dry grass
  // and a few small trees, clear of the towers and of the walk itself.
  const BEDS = [];
  {
    const rnd = generator(4417), walkAt = u => line(walkLine, u);
    for (let u = 15; u < 118; u += 5.2) {
      const wall = line(wallLine, u), walk = walkAt(u);
      if (towers.some(t => u > t[0][0] - 2.4 && u < t[2][0] + 2.4)) continue;
      BEDS.push([u + rnd(), mix(wall, walk, .3 + .2 * rnd()), 2.6 + 1.3 * rnd(), rnd()])
    }
    for (let u = 6; u < 124; u += 6.5) BEDS.push([u + rnd() * 2, mix(walkAt(u), E(max(u, moatStart)) + 1.85, .78), 1.3 + .5 * rnd(), .9]);
    for (const [u, v] of [[128, -20.5], [135, -25.5], [142, -22], [148, -18.6], [150, -10.4], [139, -12.6], [131, -14.9]]) BEDS.push([u, v, 2.6, rnd()])
  }
  BEDS.forEach(([u, v, r, q], i) => site(u, v, detail => {
    const rnd = generator(900 + i * 13), [x, z] = W(u, v);
    if (q < .36 && r > 2.2) grove(x, z, true, elevation(x, z), detail);
    for (let k = 0; k < (detail ? low ? 3 : 7 : 1); k++) {
      const a = rnd() * 2 * PI, d = r * .75 * Math.sqrt(rnd()), X = x + d * cos(a), Z = z + d * sin(a);
      if (k % 2 && detail) tuft(X, elevation(X, Z) - .03, Z, .3 + .35 * rnd());
      else shrub(X, elevation(X, Z), Z, .45 + .35 * rnd(), .5 + .35 * rnd(), detail)
    }
  }));
  // Benches facing the wall and floodlights at the foot of the towers.
  site(60, -12, detail => {
    for (const u of [24, 52, 79, 104]) bench(u, line(walkLine, u) + 2.5, atan2(UZ, UX) + PI);
    if (detail) for (const t of towers) for (const [u, v] of [[t[1][0] - 1, t[1][1] - 1], [t[2][0] + 1, t[2][1] - 1]]) {
      const [x, z] = W(u, v), y = elevation(x, z);
      box(x, y - .05, z, .3, .22, .2, 0x2c3234, atan2(UZ, UX));
      box(x, y + .17, z, .24, .04, .14, 0xf3e6bd, atan2(UZ, UX))
    }
  });
  const mottle = [];
  {
    const rnd = generator(97);
    for (let i = 0; i < 260; i++) mottle.push(...W(-15 + 140 * rnd(), -46 + 50 * rnd()), .6 + 1.6 * rnd(), rnd() < .5);
  }
  const details = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    details(c, x, z, detail);
    if (x + 120 < -740 || x > -540 || z + 120 < -500 || z > -380) return;
    c.save();
    // Compacted earth in the liza, with dry grass where nobody walks. The hues
    // fall in the band that the ground shader draws as soil and as turf.
    c.fillStyle = '#bfa67d';
    c.fill(area);
    c.clip(area);
    for (let i = 0; i < mottle.length; i += 4) {
      c.fillStyle = mottle[i + 3] ? '#b39b7490' : '#c9b08690';
      c.beginPath();
      c.arc(mottle[i], mottle[i + 1], mottle[i + 2] * 1.6, 0, 2 * PI);
      c.fill()
    }
    for (const [u, v, r] of BEDS) {
      const [x, z] = W(u, v);
      const g = c.createRadialGradient(x, z, r * .35, x, z, r);
      g.addColorStop(0, '#8b9560');
      g.addColorStop(.7, '#8b9560');
      g.addColorStop(1, '#8b956000');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, z, r, 0, 2 * PI);
      c.fill()
    }
    c.fillStyle = '#b7a07a';
    c.fill(wallFoot);
    c.fillStyle = '#b9b2a3';
    c.fill(viewpoint);
    c.fill(strip);
    c.lineJoin = 'round';
    c.lineCap = 'butt';
    c.strokeStyle = '#7b4a2d';
    c.lineWidth = 3.4;
    c.stroke(walkPath);
    // Precast concrete grid: mid grey, inside the paver band of the shader.
    c.strokeStyle = '#bfbbb2';
    c.lineWidth = 3.24;
    c.stroke(walkPath);
    if (detail) {
      c.setLineDash([.13, .32]);
      c.strokeStyle = '#9d988c';
      c.lineWidth = .13;
      for (const p of offsets) c.stroke(p);
      c.setLineDash([])
    }
    c.restore()
  };

  // Collisions: the whole enclosure is closed to cars.
  const ring = [];
  for (const [u, v] of outline) ring.push(...W(u, v));
  localObstacle(ring);

  return { frame: W, outline, gateFloor, deckY, sign, holes }
})();

export { merinies };
