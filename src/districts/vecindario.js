import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { floor, max, min } from '../core/network.js';
import { low } from '../core/graphics.js';
import { cylinder, quad, tri } from '../scene/world.js';
import { barrios, planOf } from '../scene/barrios.js';
register({ get vecindario() { return vecindario } });

// The streets of the south of the town, house by house. scene/barrios.js gives
// every footprint a family with its own doors and windows; here the large blind
// walls of the area get the openings of a rear, and each home its own door,
// garage, canopy, plinth and pots, so that a row does not repeat one front.
// Everything is an interpretation: no real house, name or number is copied.
const vecindario = (() => {
  // The same draw as scene/barrios.js, to find where it put doors and garages.
  const wallHash = (a, b = 0, c = 0) => {
    let h = Math.imul(floor(a * 10) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(floor(b * 10) + 0x632be5ab, 0x85ebca77) ^ Math.imul(c + 11, 0xc2b2ae3d);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296
  };
  // The quarters of the north, without El Paseo and La Reconquista's own fronts.
  const north = (x, z) => x > -3200 && x < 300 && z > -4800 && z < -950 && !(x > -1840 && x < -1130 && z > -1310) && !(x > -1140 && x < -930 && z > -1015);
  const inZone = p => p[0] > -1500 && p[0] < 1700 && p[1] > 850 && p[1] < 6300 || north(p[0], p[1]);
  const tuned = new Set();
  // Walls above a lower neighbour, and blind ends of blocks. Some murals stay.
  function tune(h, p, style) {
    if (tuned.has(p)) return;
    tuned.add(p);
    const plan = planOf(h, p, style);
    // A substation or a pump house is a small rendered box, not a steel shed.
    if (plan.family === 'nave' && plan.area < 90) plan.family = 'obra';
    if (plan.family === 'nave') return;
    for (const e of plan.edges) {
      if (e.kind !== 'party' && e.kind !== 'gable' || e.d < 5.5) continue;
      const tall = h - max(0, e.from > -1e9 ? e.from : 0), own = wallHash(e.mx, e.mz, 3);
      if (tall < 2.9) continue;
      if (own < .1 && tall > 8.5 && e.d > 8 && e.d < 24) continue;
      if (e.d > 12 || tall * e.d > 60 || own > .3) e.kind = 'rear'
    }
  }
  const base = hub.building;
  hub.building = (h, p, detail, style) => {
    if (!inZone(p)) return base(h, p, detail, style);
    tune(h, p, style);
    base(h, p, detail, style);
    if (detail && !hub.modelled?.has(p) && p !== hub.truchaFootprint) dress(h, p, barrios.plans.get(p))
  };

  const pick = (r, list) => list[min(list.length - 1, floor(r * list.length))];
  // Place of the door in the panel of each family: middle, half width, top.
  const LEAF = { pesca: [.5, .14, .83], chalet: [.5, .2, .72], bloque: [.5, .25, .775], ladrillo: [.5, .26, .81], adosado: [.5, .19, .775], obra: [.504, .17, .83] };
  const PAINT = [0x6b3f26, 0x7d5233, 0x5a3a28, 0x3f5f45, 0x8c3b2b, 0xe9e6dc, 0x39434a, 0x9a6a3a, 0x2b4a63, 0xb0b5b2];
  const PLINTH = [0xb9aa92, 0x8d9290, 0xa9673f, 0x96705a, 0xd9cdb4, 0x7d6a58];

  function dress(h, p, plan) {
    const { family, floors, own, main, n, level } = plan, leaf = LEAF[family];
    if (!leaf) return;
    const bay = family === 'pesca' ? 3.1 : family === 'chalet' ? 3.7 : family === 'obra' ? 3.3 : 3.4;
    for (const e of plan.edges) {
      if (e.kind !== 'front' || e.d < 2.1) continue;
      const { x, z, d, u, v } = e, light = .8 + .24 * (v - u * .65) * n;
      const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
      const street = t => elevation(x + u * t, z + v * t) - level;
      const cols = max(1, Math.round(d / bay)), w = d / cols, ground = min(h - .18, 3.25);
      const doorBay = floor(cols * (cols > 3 ? .5 : own < .5 ? 0 : .99));
      const face = (a, b, y, Y, k, r, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), k, light * f);
      // Slab with a front, a top and an underside.
      const slab = (a, b, y, H, out, k) => {
        face(a, b, y, y + H, k, out);
        quad(pt(a, y + H), pt(b, y + H), pt(b, y + H, out), pt(a, y + H, out), k, light * 1.1);
        quad(pt(a, y), pt(b, y), pt(b, y, out), pt(a, y, out), k, light * .6);
        for (const t of [a, b]) quad(pt(t, y), pt(t, y, out), pt(t, y + H, out), pt(t, y + H), k, light * .75)
      };
      const plinth = pick(wallHash(p[0], p[1], 31), PLINTH), dado = family === 'adosado' && own * 71 % 1 < .7;
      for (let k = 0; k < cols; k++) {
        const a = k * w, b = a + w, sill = min(ground - 1.6, .11 + (street(a) + street(b)) / 2), H = ground - sill;
        const r = wallHash(p[0] + k, p[1] + e.i, 2), q = wallHash(p[1] - k, p[0], 17 + e.i), s = wallHash(p[0], p[1] + k, 23);
        const doors = e === main && (floors > 2 ? k % 6 === min(cols - 1, 2) : k === doorBay);
        const garage = !doors && e === main && cols > 1 && r < .6 && (family === 'adosado' || family === 'obra');
        const m = a + w * leaf[0], half = w * leaf[1], top = sill + H * leaf[2];
        if (doors) {
          if (q > .22) door(m, half, sill, top, q, s, face);
          if (family === 'pesca' || family === 'adosado' || family === 'obra') canopy(m, family === 'adosado' ? w * .37 : half + .35, top, family === 'adosado', s, slab, pt, light);
          if (family === 'adosado' && s >= .5) face(m - w * .36, m + w * .36, sill + H * .815, sill + H * .925, 0xefe9da, .035);
          if (s > .3) lampAndNumber(m + half + .3, sill, slab, s);
          if (!low && q < .55 && !(plan.look && e.gap < 1)) pot(pt(m - half - .42, 0, .34), street(m), q);
        } else if (garage) {
          if (s > .25) gate(a + w * .11, b - w * .11, sill + .02, sill + H * (family === 'adosado' ? .82 : .8), s, face)
        } else if (!low && q > .8 && !(plan.look && e.gap < 1)) pot(pt(a + w * .5, 0, .34), street(a + w * .5), q);
        // A plinth of its own colour, open at the doors.
        if (dado) {
          const Y = sill + .28 + .5 * (own * 37 % 1);
          for (const [A, B] of doors ? [[a, m - half - .06], [m + half + .06, b]] : garage ? [[a, a + w * .1], [b - w * .1, b]] : [[a, b]]) if (B - A > .05) face(A, B, sill - .1, Y, plinth, .035)
        }
      }
      // The rainwater pipe marks where one home ends.
      if (floors < 4 && d > 4 && !low) slab(.04, .16, street(0), h - street(0) - .25, .12, pick(own * 7 % 1, [0xb7b2a6, 0xd9d5c8, 0x8c5a3f]))
    }
  }

  function door(m, half, y, Y, q, s, face) {
    const k = pick((q - .22) / .78, PAINT), dark = .72;
    face(m - half - .09, m + half + .09, y, Y + .09, s < .5 ? 0xefe9da : 0xb9a98f, .03);
    face(m - half, m + half, y, Y, k, .045);
    const kind = floor(s * 4), H = Y - y;
    if (kind === 0) { // Six panels.
      for (const c of [-.5, .5]) for (const [t, l] of [[.06, .3], [.4, .24], [.68, .26]]) face(m + half * (c - .36), m + half * (c + .36), y + H * t, y + H * (t + l), k, .055, dark)
    } else if (kind === 1) { // Glazed upper half with bars.
      face(m - half * .72, m + half * .72, y + H * .46, y + H * .93, 0x22303a, .055);
      for (const c of [-.36, 0, .36]) face(m + half * c - .02, m + half * c + .02, y + H * .46, y + H * .93, 0xd8d6cc, .065);
      face(m - half * .72, m + half * .72, y + H * .1, y + H * .36, k, .055, dark)
    } else if (kind === 2) { // Vertical boards and a small pane.
      for (let c = -.75; c < 1; c += .37) face(m + half * c, m + half * c + .03, y, Y, k, .055, .6);
      face(m - .16, m + .16, y + H * .66, y + H * .84, 0x22303a, .06)
    } else { // Leaf and side light.
      face(m + half * .42, m + half * .92, y + H * .06, y + H * .94, 0x2b3a46, .055);
      face(m - half * .8, m + half * .26, y + H * .54, y + H * .9, k, .055, dark);
      face(m - half * .8, m + half * .26, y + H * .1, y + H * .46, k, .055, dark)
    }
    face(m + half * .3, m + half * .3 + .05, y + H * .42, y + H * .52, 0xd8b45f, .075)
  }
  function gate(a, b, y, Y, s, face) {
    const kind = floor((s - .25) / .75 * 4), k = pick(s * 53 % 1, [0xe4e1d6, 0x7d5233, 0x3f5f45, 0x9aa3a3, 0x2f5a6b, 0x8c4a34]);
    face(a - .08, b + .08, y, Y + .08, 0xe9e2d0, .03);
    face(a, b, y, Y, k, .045);
    const H = Y - y, W = b - a;
    if (kind === 0) for (let i = 1; i < 5; i++) face(a, b, y + H * i / 5 - .025, y + H * i / 5, k, .055, .6);
    else if (kind === 1) for (let i = 1; i < 9; i++) face(a + W * i / 9 - .015, a + W * i / 9 + .015, y, Y, k, .055, .6);
    else if (kind === 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) face(a + W * (i + .1) / 4, a + W * (i + .9) / 4, y + H * (j + .14) / 4, y + H * (j + .86) / 4, j === 3 ? 0x2b3a46 : k, .055, j === 3 ? 1 : .8);
    else { face(a + W / 2 - .02, a + W / 2 + .02, y, Y, k, .055, .5); for (const c of [.08, .58]) face(a + W * c, a + W * (c + .34), y + H * .66, y + H * .9, 0x2b3a46, .055) }
  }
  function canopy(m, reach, y, drawn, s, slab, pt, light) {
    // The panel of the terraced houses already shows a row of tiles, which a
    // canopy has to cover whole or leave alone.
    const a = m - reach, b = m + reach, Y = y + .2;
    if (s < (drawn ? .5 : .25)) return;
    if (s < .5) slab(a, b, Y, .12, .8, 0xe9e2d0);
    else if (s < .78) {
      // Two rows of roof tiles on brackets.
      quad(pt(a, Y + .42, .02), pt(b, Y + .42, .02), pt(b, Y, .85), pt(a, Y, .85), 0xb9694c, light * 1.05);
      quad(pt(a, Y + .34, .02), pt(b, Y + .34, .02), pt(b, Y - .08, .85), pt(a, Y - .08, .85), 0x7c4a35, light * .7);
      quad(pt(a, Y - .08, .85), pt(b, Y - .08, .85), pt(b, Y, .85), pt(a, Y, .85), 0x9a5138, light);
      if (!low) for (let t = a + .14; t < b; t += .28) tri(pt(t - .05, Y + .02, .86), pt(t + .05, Y + .02, .86), pt(t, Y + .45, .02), 0xd18a60, light * 1.1);
    } else {
      const k = [0x174a58, 0x4f7a3a, 0xa9672f][floor(s * 97) % 3];
      quad(pt(a, Y + .35, .02), pt(b, Y + .35, .02), pt(b, Y - .02, .95), pt(a, Y - .02, .95), k, light * 1.05);
      quad(pt(a, Y - .2, .95), pt(b, Y - .2, .95), pt(b, Y - .02, .95), pt(a, Y - .02, .95), k, light * .85)
    }
  }
  function lampAndNumber(t, y, slab, s) {
    slab(t, t + .2, y + 1.62, .16, .03, s < .65 ? 0x2f5a86 : 0xf3efe2);
    if (!low) { slab(t + .02, t + .18, y + 2.05, .28, .16, 0x2a2f31); slab(t - .02, t + .28, y + 1.05, .3, .1, s < .5 ? 0xb9bdba : 0x3f5f45) }
  }
  function pot(at, y, q) {
    const [x, , z] = at, k = [0xb3603f, 0x8d5a3c, 0xe4e0d2, 0x2f6d8c][floor(q * 91) % 4], r = .17 + .06 * (q * 13 % 1);
    cylinder(x, z, y + .01, r, .36, k, 6);
    const g = [0x4c7a3b, 0x5d8a44, 0x3c6636][floor(q * 57) % 3], H = .35 + .5 * (q * 29 % 1);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + q * 9, X = x + .3 * Math.cos(a), Z = z + .3 * Math.sin(a);
      tri([x, y + .34, z], [X + .1 * Math.sin(a), y + .34 + H, Z - .1 * Math.cos(a)], [X - .1 * Math.sin(a), y + .3 + H * .7, Z + .1 * Math.cos(a)], i === 2 && q * 7 % 1 < .6 ? 0xc5473f : g, 1)
    }
  }
  return { tune, inZone, dress }
})();

export { vecindario };
