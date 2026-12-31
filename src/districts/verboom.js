import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, rampObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, box, cells, col, colors, cylinder, disc, meshIndices, polygon, pos, quad, tri } from '../scene/world.js';
import { roadWidth } from '../scene/markings.js';
import { shrub } from '../scene/vegetation.js';
import { terrace } from '../scene/barrios.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { foliageTint } from './paseo.js';
import { cristina } from './cristina.js';
register({ get verboom() { return verboom } });

// Plaza Marqués de Verboom (OSM way 262672383): the flat stone deck of the
// three-level public car park between the Edificio Plaza Mayor, the salmon
// brick block to the west and the red brick block to the south. The deck keeps
// one level; the hillside falls away beneath it, so the east side ends in a
// retaining wall over Calle Periodista José Luis Tobalina, the south access
// climbs by stairs from Calle Fuerte Santiago and the car park is entered from
// below, at the end of the street that rises from Virgen del Carmen.
// The layout was measured on the IGN PNOA orthophoto and checked, again in
// December 2026, against Google Street View (by eye), the cadastre, OpenStreetMap, the car park operator's and local press
// photographs and Juanjo Novella's portfolio, used only as references. No
// photograph or texture is included.
const verboom = (() => {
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
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // Edges of a ring with their outward normals, lit as building() does.
  function edges(r) {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length];
      s += a * d - c * b
    }
    const n = Math.sign(s), out = [];
    for (let i = 0; i < r.length; i++) {
      const [x, z] = r[i], [X, Z] = r[(i + 1) % r.length], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d;
      out.push({
        i, x, z, X, Z, d, u, v, nx: v * n, nz: -u * n,
        light: .8 + .24 * (v - u * .65) * n,
        pt: (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r]
      })
    }
    return out
  }

  // ------------------------------------------------------------- frame --
  // t runs east along the Plaza Mayor front, s south into the square.
  const VA = [-725.3, -521.4], VU = [.874, -.486], VN = [.486, .874];
  const A = atan2(VU[1], VU[0]);
  const P = (t, s) => [VA[0] + VU[0] * t + VN[0] * s, VA[1] + VU[1] * t + VN[1] * s];
  const TS = (x, z) => [(x - VA[0]) * VU[0] + (z - VA[1]) * VU[1], (x - VA[0]) * VN[0] + (z - VA[1]) * VN[1]];

  // Outline of the deck, up to the faces of the three blocks around it.
  const DECK = [[-725.9, -526.1], [-633.5, -573.8], [-634.8, -571.7], [-629.1, -522.3], [-626.4, -520.8],
    [-624.3, -515.1], [-648, -505.3], [-660, -499.9], [-668, -496.4], [-680.1, -492.1], [-678.5, -488.3], [-682, -485.3],
    [-688.2, -481.6], [-692.1, -483.8], [-697.9, -521.9], [-722.8, -508.3], [-724.8, -518.2]];
  const DECK_FLAT = DECK.flat();
  const inDeck = (x, z) => insideRing(x, z, DECK_FLAT);
  // One level for the whole square, clear of the highest ground it covers.
  const D = (() => {
    let high = 0;
    for (let x = -726; x < -624; x += .6)
      for (let z = -574; z < -481; z += .6)
        if (inDeck(x, z)) high = max(high, G(x, z));
    return high + .03
  })();
  // Collision: the deck is a floor at D that walkers and cars stand on.
  floorObstacle(DECK_FLAT, D);
  // A parapet stops whoever stands on the deck, or below it at the foot of the
  // wall. Its crest is measured from the deck, not from the ground beneath.
  const parapet = (a, b) => { localObstacle([...a, ...b]).crest = D + .95 };
  // Pedestrians do not know the stairs. They walk at ground level, so a plain
  // low wall at the head turns them back and the player passes over it.
  const headOfStairs = (a, b) => localObstacle([...a, ...b]);

  // Car ramp beside the west block and the stairs that climb next to it.
  const RAMP = [[-688.2, -481.6], [-682, -485.3], [-673.2, -469.7], [-679.6, -464.9]];
  const STAIR = [[-682, -485.3], [-678.5, -488.3], [-670.7, -469.2], [-673.2, -469.7]];
  // Retaining wall along Tobalina, from the Plaza Mayor to the south block.
  const EAST = [[-634.8, -571.7], [-629.1, -522.3], [-626.4, -520.8], [-624.3, -515.1]];

  // ---------------------------------------------- generic volumes off --
  // The west and south blocks get their own fronts. The cadastral footprints
  // stay as collision, and their heights are kept.
  const BLOCKS = [
    [-692.1, -483.8, 'west'], [-681.3, -466.1, 'west'],
    [-624.3, -515.1, 'south'], [-640.6, -509.1, 'south'], [-646.5, -501.5, 'south'], [-660.7, -500.8, 'south']
  ];
  const blockAt = p => BLOCKS.find(([a, b]) => abs(p[0] - a) < .05 && abs(p[1] - b) < .05);
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (blockAt(p)) return;
    return cadastral(h, p, detail, style)
  };

  // ============================================================= floor ==
  const faces = (() => {
    const vs = DECK.map(([x, z]) => new T.Vector2(x, z));
    const f = T.ShapeUtils.triangulateShape(vs, []);
    const pts = vs.map(v => [v.x, v.y]);
    return f.map(i => i.map(j => pts[j]))
  })();

  function clip(subject, triangle) {
    const [a, b, c] = triangle;
    const turn = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    let out = subject;
    for (let k = 0; k < 3 && out.length; k++) {
      const p = triangle[k], q = triangle[(k + 1) % 3];
      const side = v => ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])) * turn;
      const next = [];
      for (let i = 0; i < out.length; i++) {
        const u = out[i], v = out[(i + 1) % out.length], su = side(u), sv = side(v);
        if (su >= 0) next.push(u);
        if (su * sv < 0) next.push(lerp(u, v, su / (su - sv)))
      }
      out = next
    }
    return out
  }

  // Contact shade where the paving meets walls and solid furniture.
  const shadeLines = [];
  for (let i = 0; i < DECK.length; i++) {
    // Walls of the blocks; the open east side and the west arm have none.
    if ([1, 2, 3, 15, 16].includes(i)) continue;
    shadeLines.push([DECK[i], DECK[(i + 1) % DECK.length]])
  }
  function shadeBox(t, s, w, d, a = A) {
    const [x, z] = P(t, s), u = [cos(a) * w / 2, sin(a) * w / 2], v = [-sin(a) * d / 2, cos(a) * d / 2];
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + u[0] * i + v[0] * j, z + u[1] * i + v[1] * j]);
    for (let i = 0; i < 4; i++) shadeLines.push([c[i], c[(i + 1) % 4]])
  }

  function shadeAt(x, z, lines) {
    let near = 1.4;
    for (const [a, b] of lines) {
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < near) near = d
    }
    return .68 + .32 * min(1, near / 1.4)
  }

  // A flat patch of the deck: clipped to the outline and shaded per vertex.
  function patch(ring, y, color, lines) {
    let shapes = [ring];
    if (!ring.every(([x, z]) => inDeck(x, z))) shapes = faces.map(f => clip(ring, f)).filter(s => s.length > 2);
    const c = col(color);
    for (const s of shapes) {
      const first = pos.length / 3;
      for (const [x, z] of s) {
        const f = shadeAt(x, z, lines);
        pos.push(x, y, z);
        colors.push(c.r * f, c.g * f, c.b * f)
      }
      for (let i = 1; i + 1 < s.length; i++) meshIndices.push(first, first + i, first + i + 1)
    }
  }
  const rect = (t, s, T1, S1) => [P(t, s), P(T1, s), P(T1, S1), P(t, S1)];

  const QUARTZITE = [0xc9ba9c, 0xc9ba9c, 0xb9b3a7, 0xb9b3a7, 0xb99b85, 0xd2c8b3, 0xd2c8b3, 0xc3ae8c, 0xaea99f, 0xccbda1];
  const GREY = [0xaeaca5, 0xa5a39d, 0xb6b4ad];

  // Row by row: whole it would take the time of a frame.
  function* paving(detail) {
    const big = !detail || low;
    const ds = big ? 1.8 : .9, dt = big ? 2.6 : 1.3;
    const lines = shadeLines;
    for (const f of faces) patch(f, D - .012, 0xaa9f8d, lines);
    yield;
    let row = 0;
    for (let s = -9; s < 63; s += ds, row++) {
      const hits = shadeLines.filter(([a, b]) => {
        const p = TS(...a)[1], q = TS(...b)[1];
        return min(p, q) < s + ds + 1.5 && max(p, q) > s - 1.5
      });
      for (let t = -9 + (row % 2) * dt * .5; t < 108; t += dt) {
        const mt = t + dt / 2, ms = s + ds / 2;
        const h = abs(sin(floor(t * 7.31) * 12.9898 + row * 78.233) * 43758.5453) % 1;
        // Square grey flags at the western mouth and along the arcade.
        const grey = ms < 0 || mt < 27 - 14 * ms / 50;
        const list = grey ? GREY : QUARTZITE;
        patch(rect(t + .012, s + .012, t + dt - .012, s + ds - .012), D, list[floor(h * list.length)], hits)
      }
      if (row % 3 === 2) yield
    }
    // Double bands of dark granite across the square and a drainage channel.
    const band = (t, s, T1, S1, color, y = .006) => {
      const n = max(1, Math.ceil(max(T1 - t, S1 - s) / 4));
      for (let i = 0; i < n; i++)
        patch(T1 - t > S1 - s ? rect(t + (T1 - t) * i / n, s, t + (T1 - t) * (i + 1) / n, S1)
          : rect(t, s + (S1 - s) * i / n, T1, s + (S1 - s) * (i + 1) / n), D + y, color, lines)
    };
    for (const t of [30.7, 46.5, 62.5, 78.5])
      for (const o of [-.6, .6]) band(t + o - .17, .2, t + o + .17, 45, 0x5d5a57);
    band(32, 23.9, 87, 24.1, 0x3f4140, .009);
    band(-4, .1, 101, .45, 0x6c6863, .008);
    if (detail && !low) for (let t = 32; t < 87; t += .25) band(t, 23.92, t + .07, 24.08, 0x17191a, .011);
    // Flush grilles of the water jets.
    for (const [t, s] of [[37, 20.5], [53, 20.5], [68.5, 20.5], [37, 32], [53, 32], [69, 32]]) {
      const [x, z] = P(t, s);
      disc(x, D + .012, z, .55, .55, 0x8c8f8e, 14);
      disc(x, D + .014, z, .4, .4, 0x2b2f30, 14);
      if (detail) for (let k = -2; k <= 2; k++) box(x + VN[0] * k * .14, D + .014, z + VN[1] * k * .14, .66, .006, .035, 0x9a9d9c, A)
    }
  }

  site(-690, -500, detail => paving(detail));

  // ========================================================= furniture ==
  const black = 0x23272a, steel = 0x6f7476, alu = 0xc4c8c8, stone = 0xc9bc9f, stoneDark = 0x8f826c;
  const on = (t, s, fn) => {
    const [x, z] = P(t, s);
    site(x, z, detail => fn(x, z, detail))
  };

  // Black posts carrying two lanterns on a V.
  function lamp(x, z, y, detail) {
    cylinder(x, z, y, .13, .5, black, 8);
    cylinder(x, z, y + .5, .065, 3.7, black, 8);
    for (const s of [-1, 1]) {
      const X = x + VU[0] * s * .55, Z = z + VU[1] * s * .55;
      quad([x, y + 4.1, z], [x, y + 4.2, z], [X, y + 4.68, Z], [X, y + 4.58, Z], black, 1);
      // A cone of white glass, open upwards, under a flat lid.
      const n = detail ? 10 : 6;
      for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
        quad([X + .07 * cos(a), y + 4.6, Z + .07 * sin(a)], [X + .07 * cos(b), y + 4.6, Z + .07 * sin(b)],
          [X + .3 * cos(b), y + 5.05, Z + .3 * sin(b)], [X + .3 * cos(a), y + 5.05, Z + .3 * sin(a)], 0xefece0, .9 + .1 * cos(a))
      }
      cylinder(X, Z, y + 5.05, .33, .05, 0x5a5f61, n)
    }
  }
  for (const t of [31, 46.5, 62, 77])
    for (const s of [6.4, 19, 31]) on(t + (s > 10 ? .1 : 1.6), s, (x, z, detail) => lamp(x, z, D, detail));

  // Perforated black steel benches.
  function bench(x, z, a, y, detail) {
    localFrame(x, z, a, () => {
      for (const u of [-.78, .78]) box(u, y, 0, .07, .42, .46, black);
      if (detail && !low) {
        for (let k = 0; k < 5; k++) box(0, y + .42, -.2 + k * .1, 1.85, .035, .066, black);
        for (let k = 0; k < 3; k++) box(0, y + .57 + k * .11, -.27 - k * .025, 1.85, .07, .035, black)
      } else {
        box(0, y + .41, 0, 1.85, .05, .48, black);
        box(0, y + .56, -.28, 1.85, .3, .05, black)
      }
    })
  }
  for (const [t, s, a] of [[35, 3.9, 0], [55, 22.6, PI], [70.5, 22.6, PI], [39.5, 34, PI], [57, 34, PI], [73, 34, PI],
      [82.5, 30, -PI / 2], [30, 25, PI / 2], [45, 45.2, PI], [70, 45.5, PI]]) {
    on(t, s, (x, z, detail) => bench(x, z, A + a, D, detail));
    shadeBox(t, s, 1.9, .5, A + a)
  }

  // Tall white pots, square and tapered, each with a ball of ficus on its stem.
  function pot(x, z, y, seed, detail) {
    const at = (r, h, i) => [x + r * cos(A + PI / 4 + i * PI / 2), y + h, z + r * sin(A + PI / 4 + i * PI / 2)], rnd = generator(seed);
    for (let i = 0; i < 4; i++) quad(at(.34, 0, i), at(.34, 0, i + 1), at(.56, .8, i + 1), at(.56, .8, i), 0xe4e3dc, .82 + .2 * cos(i * PI / 2 + .6));
    quad(at(.54, .76, 0), at(.54, .76, 1), at(.54, .76, 2), at(.54, .76, 3), 0x4a3b2c, 1);
    cylinder(x, z, y + .7, .045, .75, 0x6b5a45, 6);
    for (let i = 0; i < (detail ? 5 : 3); i++) shrub(x + .14 * cos(i * 2.4), y + 1.3 + .12 * (i % 3), z + .14 * sin(i * 2.4), .62 + .1 * rnd(), .85, detail)
  }
  for (const [t, s] of [[29, 3.4], [44.5, 9.5], [60, 6.2], [79.5, 8.5], [29, 33.5], [47, 40.5], [80, 39], [95, 9],
      [86, 33.5], [20, 8]]) {
    on(t, s, (x, z, detail) => pot(x, z, D, floor(t * 31 + s), detail));
    shadeBox(t, s, 1, 1)
  }

  // Pergolas: a flat slatted roof on thin posts over stone benches.
  const pergolaAngle = atan2(VU[1] * 15 + VN[1] * 3, VU[0] * 15 + VN[0] * 3);
  for (const t0 of [33.5, 48.8, 64]) {
    on(t0 + 7.3, 11.1, (x, z, detail) => localFrame(x, z, pergolaAngle, () => {
      const post = 0x2a2e30;
      for (const u of [-7.1, -2.4, 2.4, 7.1])
        for (const v of [-1.55, 1.55]) box(u, D, v, .1, 2.95, .1, post);
      for (const v of [-1.55, 1.55]) box(0, D + 2.95, v, 14.6, .16, .12, post);
      const step = detail && !low ? .42 : 1.1;
      for (let u = -7.2; u <= 7.21; u += step) box(u, D + 3.11, 0, step * .5, .05, 3.6, 0x3b3f40);
      for (const v of [-1.8, 1.8]) box(0, D + 3.08, v, 14.8, .14, .08, post)
    }));
    // Stone benches under the western end.
    for (const s of [9.6, 13]) {
      const [x, z] = P(t0 + 2.6, s);
      site(x, z, detail => {
        box(x, D, z, 4.4, .42, .62, stone, A);
        box(x, D + .42, z, 4.55, .09, .72, 0xddd3bd, A);
        if (detail) for (let k = -2; k <= 2; k++) box(x + VU[0] * k * .9, D, z + VU[1] * k * .9, .025, .421, .63, stoneDark, A)
      });
      shadeBox(t0 + 2.6, s, 4.5, .7)
    }
  }

  // Long dark stone benches by the south-western corner.
  for (const [t, s] of [[16.3, 37.2], [17, 45.4], [22, 44.6]]) {
    on(t, s, (x, z) => {
      box(x, D, z, 4.6, .46, 1.15, 0x55565a, A + PI / 2);
      box(x, D + .46, z, 4.75, .1, 1.3, 0x6b6c70, A + PI / 2)
    });
    shadeBox(t, s, 4.7, 1.3, A + PI / 2)
  }
  // Ventilation shafts of the car park: long dark boxes of louvres, chest high,
  // some with a perforated bench along one side.
  for (const [t, s, w, d, seatSide] of [[90.2, 12.8, 5, 4.6, 1], [89, 19.6, 4, 2.6, -1], [85.4, 29.4, 5.4, 2.4, 1], [58, 27.5, 5.2, 2.2, -1]]) {
    on(t, s, (x, z, detail) => {
      box(x, D, z, w, 1.12, d, 0x3d4042, A);
      box(x, D + 1.12, z, w + .16, .1, d + .16, 0x55595a, A);
      if (detail) for (let k = 1; k < 9; k++) box(x, D + .12 * k, z, w + .05, .05, d + .05, k % 2 ? 0x54595b : 0x2b2e30, A);
      const o = seatSide * (d / 2 + .32);
      bench(x - sin(A) * o, z + cos(A) * o, A + (seatSide < 0 ? PI : 0), D, detail)
    });
    shadeBox(t, s, w, d)
  }

  // Blue square with a white letter, as on the car park signs.
  function sign(x, z, a, y, size, text) {
    waterfrontLabel(x, z, a, 0, y - G(x, z), 0, size, size, text, '#ffffff', 'bold', '#1557a8')
  }

  // Stair and lift kiosks of the car park: stone cubes with a glazed door.
  function pavilion(t, s, w, d, roof, doorSide) {
    const [x, z] = P(t, s);
    site(x, z, detail => localFrame(x, z, A + (doorSide < 0 ? PI : 0), () => {
      box(0, D, 0, w, 2.85, d, stone);
      box(0, D, 0, w + .1, .35, d + .1, stoneDark);
      box(0, D + 2.85, 0, w + .45, .2, d + .45, 0xd9cfb8);
      box(0, D + 3.05, 0, w + .2, .08, d + .2, roof);
      box(-w * .12, D + 3.13, -d * .1, w * .45, .32, d * .45, 0x5b6062);
      box(-w * .12, D + 3.45, -d * .1, w * .5, .06, d * .5, 0x8c9293);
      // Glazed door and a narrow window.
      box(w * .12, D, d / 2 + .02, 1.7, 2.35, .04, 0x2f3b40);
      for (const u of [-.85, 0, .85]) box(w * .12 + u, D, d / 2 + .05, .06, 2.38, .04, alu);
      box(w * .12, D + 2.32, d / 2 + .05, 1.76, .07, .04, alu);
      box(-w * .32, D + 1.1, d / 2 + .02, .8, 1.15, .04, 0x44555c);
      if (detail) {
        for (let y = .7; y < 2.8; y += .55) {
          box(-w * .46, D + y, d / 2, w * .08, .025, .03, stoneDark);
          box(0, D + y, -d / 2, w, .025, .03, stoneDark);
          for (const e of [-1, 1]) box(e * w / 2, D + y, 0, .03, .025, d, stoneDark)
        }
      }
    }));
    const a = A + (doorSide < 0 ? PI : 0), o = d / 2 + .09;
    sign(x - sin(a) * o + cos(a) * w * .36, z + cos(a) * o + sin(a) * w * .36, a, D + 2.3, .62, 'P');
    shadeBox(t, s, w, d)
  }
  pavilion(40.2, 16, 5, 5.2, 0x8e918f, -1);
  pavilion(59.2, 41.2, 6.8, 4.2, 0x7a5a45, -1);

  // Blue P, information and lift sign on a post.
  {
    const [x, z] = P(44.6, 18.3);
    site(x, z, () => {
      cylinder(x, z, D, .06, 3.2, steel, 8);
      for (const y of [2.55, 3.2, 3.85]) box(x, D + y - .3, z, .66, .6, .07, 0x1557a8, A)
    });
    shadeBox(44.6, 18.3, .2, .2);
    for (const [text, y] of [['P', 3.85], ['i', 3.2], ['⇅', 2.55]]) {
      waterfrontLabel(x, z, A, 0, D + y - G(x, z), .05, .55, .55, text, '#ffffff');
      waterfrontLabel(x, z, A + PI, 0, D + y - G(x, z), .05, .55, .55, text, '#ffffff')
    }
  }

  // The blue board of the car park on its two posts, towards Tobalina.
  {
    const [x, z] = P(80.6, 14.6), a = A + PI / 2 + .2;
    site(x, z, () => localFrame(x, z, a, () => {
      for (const u of [-.95, .95]) box(u, D, 0, .07, 2.9, .07, 0x9ba2a4);
      box(0, D + 2.05, 0, 2.5, .95, .06, 0x2d62b4)
    }));
    for (const turn of [0, PI]) for (const [text, u, y, h, w] of [['P', -.85, 2.52, .72, .62], ['PARKING VERBOOM', .3, 2.74, .24, 1.5], ['APARCA AQUÍ', .3, 2.36, .3, 1.5]])
      waterfrontLabel(x, z, a + turn, u, D + y - G(x, z), .05, w, h, text, '#ffffff', 'bold');
    shadeBox(80.6, 14.6, 2.4, .2, a)
  }

  // Stone wall with the plaque of the 2007 inauguration.
  {
    const [x, z] = P(23, 17.5), a = A + PI / 2;
    site(x, z, detail => localFrame(x, z, a, () => {
      box(0, D, 0, 3, 1.35, .55, stone);
      box(0, D + 1.35, 0, 3.15, .12, .68, 0xddd3bd);
      for (const side of [-1, 1]) {
        box(0, D + .28, side * .29, 2.1, .88, .03, 0xe4e8e6);
        if (detail) box(-.93 * side, D + .86, side * .31, .14, .2, .01, 0x8a2f2a)
      }
    }));
    for (const turn of [0, PI])
      for (const [text, y, h, w] of [['PLAZA MARQUÉS DE VERBOOM', .98, .16, 1.6],
          ['INAUGURADA POR EL ILMO. SR. ALCALDE DE ALGECIRAS', .76, .09, 1.55],
          ['D. TOMÁS HERRERA HORMIGO', .63, .11, 1.2], ['EL DÍA 2 DE MARZO DE 2007', .48, .09, 1.1]])
        waterfrontLabel(x, z, a + turn, 0, D + y - G(x, z), .312, w, h, text, '#26333a');
    shadeBox(23, 17.5, 3.1, .7, a)
  }

  // ------------------------------------------- Novella's corten screen --
  // "Sin título" (2007), on the edge over Tobalina: two curved sheets of
  // weathering steel facing each other, cut into the branches of a sea fan,
  // after the gorgonians of the bay. Traced on the orthophoto and on Street View.
  {
    const x = -634.7, z = -546.4, TALL = 8.6;
    site(x, z, detail => localFrame(x, z, PI / 2 + .115, () => {
      const strands = detail && !low ? 15 : 9, steps = detail && !low ? 40 : 16, W = 2.5;
      for (const face of [-1, 1]) {
        const at = (u, y) => {
          const a = (u - .5) * 2, bow = .52 * (1 - a * a);
          return [a * W / 2, D + y, face * (bow + .06)]
        };
        // Branches sway, meet their neighbours and part again.
        const u = (i, y) => (i + .5) / strands + .036 * sin(y * 2.3 + i * 2.4 + face) + .016 * sin(y * 5.1 + i * 1.3);
        for (let i = 0; i < strands; i++) {
          const top = TALL - .5 * abs(sin(i * 1.9 + face));
          for (let j = 0; j < steps; j++) {
            const y = top * j / steps, Y = top * (j + 1) / steps, w = .62 / strands * (.72 + .28 * sin(y * 3.7 + i * 5));
            const a = u(i, y), b = u(i, Y), k = (i * 7 + j * 5) % 4, c = k === 0 ? 0x6b3a26 : k === 1 ? 0x7d4730 : 0x5b3325;
            quad(at(max(0, a - w), y), at(min(1, a + w), y), at(min(1, b + w), Y), at(max(0, b - w), Y), c, face > 0 ? 1 : .8);
            // Twigs across to the next branch.
            if (i < strands - 1 && (i * 5 + j * 3) % 7 < 2) {
              const p = u(i + 1, Y);
              quad(at(a, y), at(min(1, a + w * .6), y), at(p, Y + .12), at(p - w * .6, Y + .12), c, face > 0 ? .95 : .78)
            }
          }
        }
      }
      box(0, D, 0, W + .1, .05, 1.2, 0x5b3325)
    }));
    solidBox(x, z, 1.2, 2.6, .115)
  }

  // ----------------------------------------------------------- terraces --
  function chair(x, z, a, detail) {
    localFrame(x, z, a, () => {
      box(0, D + .43, 0, .44, .045, .44, alu);
      box(0, D + .6, -.22, .44, .3, .04, alu);
      if (detail) for (const u of [-.2, .2]) {
        box(u, D, .18, .035, .43, .035, steel);
        box(u, D, -.2, .035, .88, .035, steel)
      }
      else box(0, D, 0, .08, .43, .08, steel)
    })
  }

  function table(t, s, seed, detail) {
    const [x, z] = P(t, s), rnd = generator(seed);
    cylinder(x, z, D, .035, .7, steel, 6);
    cylinder(x, z, D, .24, .03, steel, 8);
    cylinder(x, z, D + .7, .38, .035, 0xd9dcdb, detail ? 12 : 8);
    const n = low ? 2 : 3 + (rnd() < .5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const a = rnd() * .5 + k * 2 * PI / n;
      chair(x + .68 * cos(a), z + .68 * sin(a), a + PI / 2, detail)
    }
  }

  function umbrella(x, z, color, detail) {
    cylinder(x, z, D, .04, 2.55, alu, 6);
    cylinder(x, z, D, .26, .09, 0x45484a, 8);
    const n = 8, r = 1.45;
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n + PI / 8, b = (i + 1) * 2 * PI / n + PI / 8;
      const p = [x + r * cos(a), D + 2.22, z + r * sin(a)], q = [x + r * cos(b), D + 2.22, z + r * sin(b)];
      tri([x, D + 2.78, z], p, q, color, .86 + .2 * cos(a + .7));
      if (detail) quad(p, q, [q[0], q[1] - .14, q[2]], [p[0], p[1] - .14, p[2]], color, .8 + .2 * cos(a))
    }
  }

  // Red umbrellas by the western mouth, white ones at the eastern end.
  for (const [t0, color, s0] of [[5, 0xb83a30, .6], [17, 0xb83a30, .2], [34, 0xb83a30, 1.4]]) {
    for (let k = 0; k < 3; k++) {
      const t = t0 + k * 3.1, s = s0 + 1.6 + (k % 2) * .6;
      on(t, s, (x, z, detail) => {
        umbrella(x, z, color, detail);
        table(t, s + .15, floor(t * 17), detail)
      })
    }
  }
  // Wheeled A-frames carry a cream canvas along the eastern end, between
  // planters of brown steel with a glass screen.
  for (const [t0, t1, s] of [[82, 98, 3.1]]) {
    const w = t1 - t0, tm = (t0 + t1) / 2;
    on(tm, s, (x, z, detail) => localFrame(x, z, A, () => {
      const pale = 0xb4b8b8, brown = 0x5e3427, y1 = D + 2.75;
      for (let k = 0; k <= 5; k++) {
        const u = -w / 2 + .4 + k * (w - .8) / 5;
        for (const v of [-1.15, 1.15]) {
          quad([u - .06, D + .1, v], [u + .06, D + .1, v], [u + .06, y1, 0], [u - .06, y1, 0], pale, 1);
          quad([u, D + .1, v - .06], [u, D + .1, v + .06], [u, y1, .06], [u, y1, -.06], pale, .85);
          if (detail) cylinder(u, v, D, .08, .12, 0x2b2e30, 6)
        }
      }
      box(0, y1, 0, w, .14, .14, 0x3c4143);
      for (const v of [-1, 1]) quad([-w / 2, y1, 0], [w / 2, y1, 0], [w / 2, y1 - .42, v * 2.1], [-w / 2, y1 - .42, v * 2.1], 0xe9dfc8, v > 0 ? 1.05 : .92);
      for (let k = 0; k < 5; k++) {
        const u = -w / 2 + (k + .5) * w / 5;
        box(u, D, 2, w / 5 - .7, .62, .42, brown);
        box(u, D + .62, 2.16, w / 5 - .7, .72, .03, 0xa9c0bf);
        if (detail) for (let q = 0; q < 5; q++) shrub(u - 1 + q * .5, D + .58, 1.95, .4, .55, detail)
      }
    }));
    for (let k = 0; k < 6; k++) for (const v of [-.9, .7]) on(t0 + 1.4 + k * 2.6, s + v, (x, z, detail) => table(t0 + 1.4 + k * 2.6, s + v, 400 + k * 9 + floor(v * 3), detail))
  }
  // Awning structures: white with a brown front, and a dark one.
  for (const [t0, t1, roof, front1] of [[43.5, 57, 0xe9e7e0, 0x6d4632], [62, 76, 0x3b4146, 0x2c3033]]) {
    const tm = (t0 + t1) / 2, w = t1 - t0;
    on(tm, 2.6, (x, z, detail) => localFrame(x, z, A, () => {
      for (let k = 0; k <= 3; k++) {
        const u = -w / 2 + .12 + k * (w - .24) / 3;
        box(u, D, 2.05, .1, 2.6, .1, steel);
        box(u, D, -2.05, .1, 2.75, .1, steel)
      }
      quad([-w / 2, D + 2.92, -2.4], [w / 2, D + 2.92, -2.4], [w / 2, D + 2.68, 2.4], [-w / 2, D + 2.68, 2.4], roof, 1.08);
      quad([-w / 2, D + 2.4, 2.4], [w / 2, D + 2.4, 2.4], [w / 2, D + 2.68, 2.4], [-w / 2, D + 2.68, 2.4], front1, 1);
      for (const e of [-1, 1])
        quad([e * w / 2, D + 2.68, 2.4], [e * w / 2, D + 2.92, -2.4], [e * w / 2, D + 2.45, -2.4], [e * w / 2, D + 2.45, 2.4], front1, .85);
      // Planter screens closing the terrace toward the square.
      for (let u = -w / 2 + 1.2; u < w / 2 - 1; u += 2.6) {
        box(u, D, 2.35, 1.5, .55, .3, 0x34383a);
        if (detail) box(u, D + .55, 2.35, 1.5, .5, .05, 0x8fa2a6)
      }
    }));
    let seed = floor(t0 * 7);
    for (let t = t0 + 1.4; t < t1 - 1; t += 2.6)
      for (const s of [1.5, 3.6]) {
        const n = seed++;
        on(t, s, (x, z, detail) => table(t, s, n, detail))
      }
  }

  // ---------------------------------------------------------- west arm --
  // Bollards and one step between the square and Capitán Ontañón.
  const WEST = [[-725.9, -526.1], [-724.8, -518.2], [-723.5, -509.5], [-722.8, -508.3]];
  for (let i = 0; i < WEST.length - 1; i++) {
    const a = WEST[i], b = WEST[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]);
    const u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, nx = -v, nz = u;
    const m = lerp(a, b, .5);
    site(...m, () => {
      for (const [out, top] of [[.36, D - .17], [0, D]]) {
        const p = [a[0] + nx * out, a[1] + nz * out], q = [b[0] + nx * out, b[1] + nz * out];
        quad([p[0], G(...p) - .4, p[1]], [q[0], G(...q) - .4, q[1]], [q[0], max(G(...q), top), q[1]],
          [p[0], max(G(...p), top), p[1]], 0xa29d93, .92);
        quad([p[0], max(G(...p) + .02, top), p[1]], [q[0], max(G(...q) + .02, top), q[1]],
          [q[0] - nx * .4, max(G(...q) + .02, top), q[1] - nz * .4], [p[0] - nx * .4, max(G(...p) + .02, top), p[1] - nz * .4],
          0xc3bfb5, 1.05)
      }
    });
    // The step up from the pavement, on foot only.
    {
      const p = [a[0] + nx * .75, a[1] + nz * .75], q = [b[0] + nx * .75, b[1] + nz * .75], o = [m[0] + nx * .75, m[1] + nz * .75];
      rampObstacle([...a, ...b, ...q, ...p], {x0: o[0], z0: o[1], x1: m[0], z1: m[1], y0: min(D, G(...o)), y1: D})
    }
    // None on the short return beside the block: its gap has to let a person by.
    if (d > 2) for (let t = .7; t < d; t += 1.55) {
      const x = a[0] + u * t - nx * .35, z = a[1] + v * t - nz * .35;
      site(x, z, () => bollard(x, z, D));
      solidCircle(x, z, .14)
    }
  }

  function bollard(x, z, y) {
    cylinder(x, z, y - .1, .075, .98, black, 8);
    cylinder(x, z, y + .88, .1, .07, black, 8);
    cylinder(x, z, y + .72, .09, .035, steel, 8)
  }

  // Green kiosk at the western access: two pitched halves either side of a
  // white valley gutter running north to south, counter towards the park.
  {
    const x = -729.2, z = -511.3, y = G(x, z), turn = -.12;
    site(x, z, detail => localFrame(x, z, turn, () => {
      const green = 0x41695a, roof = 0x33574a;
      box(0, y - .4, 0, 5.6, 2.9, 5, green);
      box(0, y - .4, 0, 5.7, .55, 5.1, 0x8d8a80);
      for (const e of [-1, 1]) {
        const u = e * 1.55;
        for (const w of [-2.9, 2.9])
          tri([u - 1.55, y + 2.5, w], [u + 1.55, y + 2.5, w], [u, y + 3.2, w], roof, w > 0 ? 1 : .8);
        quad([u - 1.6, y + 2.47, 2.95], [u, y + 3.2, 2.95], [u, y + 3.2, -2.95], [u - 1.6, y + 2.47, -2.95], roof, .88);
        quad([u + 1.6, y + 2.47, 2.95], [u, y + 3.2, 2.95], [u, y + 3.2, -2.95], [u + 1.6, y + 2.47, -2.95], roof, 1.14)
      }
      box(0, y + 2.46, 0, .28, .1, 5.9, 0xe8e7e0);
      box(-2.82, y + .95, 0, .05, 1.2, 4.2, 0x1d2629);
      box(-2.95, y + .88, 0, .3, .08, 4.4, 0xbfc4bd);
      if (detail) for (let k = 0; k < 12; k++)
        box(-2.86, y + 1.02 + (k % 3) * .07, -1.85 + k * .33, .02, .4, .26, [0xc6463a, 0x2f6fae, 0xe2c25a, 0xe9e7df, 0x58a06a][k % 5]);
      if (detail && !low) for (const w of [-2.52, 2.52])
        for (let k = -2; k <= 2; k++) box(k * 1.1, y + .15, w, .05, 2.35, .03, roof)
    }));
    solidBox(x, z, 5.8, 5.2, turn)
  }

  // ============================================== Tobalina retaining wall ==
  // Coursed beige stone rising from the pavement, a coping and an iron rail.
  const STAIRS_AT = [1.2, 7.4]; // stair flight along the first stretch
  function railing(a, b, ya, yb, light = .9) {
    const d = hypot(b[0] - a[0], b[1] - a[1]);
    front([a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + 1.05, b[1]], [a[0], ya + 1.05, a[1]], 64,
      max(1, Math.round(d / 1.1)), 1, light);
    quad([a[0], ya + 1.04, a[1]], [b[0], yb + 1.04, b[1]], [b[0], yb + 1.11, b[1]], [a[0], ya + 1.11, a[1]], 0x22282a, 1)
  }
  for (let i = 0; i < EAST.length - 1; i++) {
    const a = EAST[i], b = EAST[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]);
    const u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, nx = v, nz = -u;
    const at = (t, out = 0) => [a[0] + u * t + nx * out, a[1] + v * t + nz * out];
    const light = .8 + .24 * (nx + .65 * nz);
    const cuts = [0];
    if (i === 0) cuts.push(...STAIRS_AT);
    cuts.push(d);
    for (let c = 0; c < cuts.length - 1; c++) {
      const steps = Math.ceil((cuts[c + 1] - cuts[c]) / 3);
      const open = i === 0 && cuts[c] === STAIRS_AT[0];
      for (let k = 0; k < steps; k++) {
        const t = cuts[c] + (cuts[c + 1] - cuts[c]) * k / steps, T1 = cuts[c] + (cuts[c + 1] - cuts[c]) * (k + 1) / steps;
        site(...at((t + T1) / 2), detail => {
          const p = at(t, .06), q = at(T1, .06), gp = G(...p), gq = G(...q), band = D - .92;
          // Irregular slabs of slate and quartzite above, dark steel panels below.
          quad([p[0], gp - .6, p[1]], [q[0], gq - .6, q[1]], [q[0], D, q[1]], [p[0], D, p[1]], 0xb9ac94, light);
          const steelFrom = i === 0 && t > 14 || i === 1;
          const face = (a, b, y, Y, k, f = 1, o = .08) => { const l = at(a, o), r = at(b, o); quad([l[0], y, l[1]], [r[0], y, r[1]], [r[0], Y, r[1]], [l[0], Y, l[1]], k, light * f) };
          for (let y = D, row = 0; row < (steelFrom ? 1 : 6) && y > min(gp, gq); y -= .92, row++) {
            const n = detail ? 5 : 2;
            for (let k = 0; k < n; k++) {
              const a = t + (T1 - t) * k / n, b = t + (T1 - t) * (k + 1) / n, h = abs(sin(a * 91.7 + row * 37.1) * 43758.5) % 1;
              face(a + .015, b - .015, y - .9, y - .02, [0xb7a98c, 0xa3a298, 0xc6b48f, 0x9a9b93, 0xb99f7c, 0xadab9f][floor(h * 6)])
            }
          }
          if (steelFrom) {
            const low0 = min(gp, gq) - .1;
            face(t, T1, low0, band, 0x474c59, 1, .1);
            face(t, T1, band - .05, band, 0x2e323b, 1, .12);
            if (detail) { for (let y = band - .95; y > low0; y -= .95) face(t, T1, y, y + .03, 0x5d6370, 1, .11); for (const k of [0, .5]) face(t + (T1 - t) * k, t + (T1 - t) * k + .035, low0, band, 0x333842, 1, .112) }
          } else if (i === 2 && detail) {
            // Doors of the transformer room and of the lift.
            face(t + .3, t + 1.5, max(gp, gq), max(gp, gq) + 2.2, 0x4f8fae, 1, .1); face(t + 1.8, min(T1, t + 2.7), max(gp, gq), max(gp, gq) + 2.2, 0x4a4f52, 1, .1)
          }
          // Coping over the edge of the deck.
          const f = at(t, .2), g = at(T1, .2), h = at(T1, -.25), j = at(t, -.25);
          quad([f[0], D - .06, f[1]], [g[0], D - .06, g[1]], [g[0], D + .08, g[1]], [f[0], D + .08, f[1]], 0xc9c3b4, light);
          quad([f[0], D + .08, f[1]], [g[0], D + .08, g[1]], [h[0], D + .08, h[1]], [j[0], D + .08, j[1]], 0xcfc9ba, 1.05);
          if (open) return;
          if (!detail) { railing(at(t, -.02), at(T1, -.02), D + .08, D + .08); return }
          // Plain bars between square posts, with a crossed band under the rail.
          const bars = low ? 8 : 20, Q = (k, y) => { const m = at(t + (T1 - t) * k, -.02); return [m[0], D + y, m[1]] }, w = .012 / (T1 - t), ink = 0x3c4244;
          for (const y of [.18, .86, 1.1]) quad(Q(0, y), Q(1, y), Q(1, y + .04), Q(0, y + .04), ink);
          for (let k = 1; k < bars; k++) quad(Q(k / bars - w, .1), Q(k / bars + w, .1), Q(k / bars + w, .88), Q(k / bars - w, .88), ink);
          for (let k = 0; k < bars / 2; k++) for (const [a, b] of [[0, 1], [1, 0]]) quad(Q((k + a) * 2 / bars, .88), Q((k + a) * 2 / bars + w, .88), Q((k + b) * 2 / bars + w, 1.1), Q((k + b) * 2 / bars, 1.1), ink);
          const o = at(t, -.02); box(o[0], D + .06, o[1], .07, 1.12, .07, ink, atan2(v, u))
        })
      }
    }
    if (i === 0) {
      // Steps down to the pavement, facing the road.
      const [t0, t1] = STAIRS_AT, foot = G(...at((t0 + t1) / 2, 3.6));
      const n = Math.ceil((D - foot) / .165), rise = (D - foot) / n, tread = .32;
      site(...at((t0 + t1) / 2, 1.5), detail => {
        for (let k = 1; k < n; k++) {
          const o0 = .2 + (k - 1) * tread, o1 = o0 + tread, y = D - k * rise;
          const p = at(t0, o0), q = at(t1, o0), r = at(t1, o1), s = at(t0, o1);
          quad([p[0], y, p[1]], [q[0], y, q[1]], [r[0], y, r[1]], [s[0], y, s[1]], 0xcfc6b2, 1.06);
          quad([s[0], y - rise, s[1]], [r[0], y - rise, r[1]], [r[0], y, r[1]], [s[0], y, s[1]], 0xa99f8b, light);
          if (detail) quad([s[0], y - .025, s[1]], [r[0], y - .025, r[1]], [r[0], y + .004, r[1]], [s[0], y + .004, s[1]], 0x7c7466, 1);
          for (const [c0, c1] of [[p, s], [q, r]])
            quad([c0[0], min(G(...c0), y) - .5, c0[1]], [c1[0], min(G(...c1), y) - .5, c1[1]], [c1[0], y, c1[1]], [c0[0], y, c0[1]], 0xb7a98d, .9)
        }
        for (const t of [t0 + .06, (t0 + t1) / 2, t1 - .06]) {
          const p = at(t, .1), q = at(t, .2 + (n - 1) * tread);
          quad([p[0], D + .95, p[1]], [q[0], foot + 1.1, q[1]], [q[0], foot + 1.16, q[1]], [p[0], D + 1.01, p[1]], 0x22282a, 1);
          for (let k = 0; k <= 3; k++) {
            const m = lerp(p, q, k / 3), y = D - (D - foot) * k / 3;
            cylinder(m[0], m[1], y - .2, .03, 1.2, 0x22282a, 6)
          }
        }
      });
      const end = .2 + (n - 1) * tread, top = at((t0 + t1) / 2, .2), low0 = at((t0 + t1) / 2, end);
      rampObstacle([...at(t0, 0), ...at(t1, 0), ...at(t1, end), ...at(t0, end)],
        {x0: low0[0], z0: low0[1], x1: top[0], z1: top[1], y0: foot, y1: D});
      headOfStairs(at(t0, .1), at(t1, .1));
      parapet(at(0), at(t0));
      parapet(at(t1), at(d))
    } else parapet(a, b)
  }

  // Pavement below the wall: bollards along the kerb, two benches, a tall
  // lamp and the round planter beside the steps.
  // Low black bollards one by one, as mapped in OpenStreetMap (ODbL).
  for (const [x, z] of [[-649.4, -474.4], [-654.4, -472], [-645.2, -476.7], [-640.3, -479.5], [-628.3, -485.6], [-632.6, -589.5], [-632.3, -586],
      [-634.1, -583.9], [-633.3, -579.5], [-631.4, -578.9], [-631, -576.9], [-630.1, -573.4], [-629.1, -567], [-628.4, -563.7], [-627.8, -560.1],
      [-626.8, -555.6], [-626.1, -551.2], [-625.5, -547.1], [-624.8, -543.5], [-624.1, -540.2], [-623.7, -537.2], [-623, -534.4], [-622.7, -531.1],
      [-624.3, -530.3], [-626.4, -529.8], [-625.6, -525.6], [-623.7, -526], [-621.6, -525.7], [-621.2, -523.3], [-620.8, -520.8], [-622.4, -518.6],
      [-624.2, -518], [-623.6, -515.7], [-621.7, -515.2], [-621.4, -513.7], [-620.6, -510.2], [-620, -506.8], [-619.6, -505.2], [-618.1, -503.9],
      [-616.8, -502.5], [-616.5, -500.5], [-616, -498.4], [-615.7, -496.2], [-615.2, -494.4], [-614.9, -492.2], [-610, -501.4], [-608.8, -495.3],
      [-610.4, -505.4], [-611.4, -510.6], [-612.8, -516.7], [-613.7, -521.5], [-614.3, -525.6], [-614.5, -528], [-616.3, -537.9], [-617, -540.7],
      [-617.4, -544.2], [-617.9, -547.2], [-618.4, -550.2], [-618.9, -553.2], [-619.4, -556.2], [-620, -559.2], [-620.5, -562.1], [-621, -565.1],
      [-621.5, -568.1], [-622.1, -571.1], [-622.6, -574.1], [-623.1, -577.1], [-623.7, -580.1]]) {
    const n = nearest(x, z), need = roadWidth(n.s) / 2 + .35, k = n.dist < need ? need / (n.dist || 1) : 1, X = n.x + (x - n.x) * k, Z = n.z + (z - n.z) * k;
    site(X, Z, () => { const y = G(X, Z); cylinder(X, Z, y - .1, .085, .66, black, 8); cylinder(X, Z, y + .56, .07, .05, black, 8); cylinder(X, Z, y + .42, .095, .03, steel, 8) });
    solidCircle(X, Z, .14)
  }
  // The far pavement ends in a grey railing over the plot below.
  {
    const line = [[-613.2, -542.2], [-616.9, -562.1], [-620.8, -584.1]];
    for (let i = 1; i < line.length; i++) for (let k = 0; k < 9; k++) {
      const a = lerp(line[i - 1], line[i], k / 9), b = lerp(line[i - 1], line[i], (k + 1) / 9);
      site(...a, () => { railing(a, b, G(...a) + .05, G(...b) + .05, .8); cylinder(a[0], a[1], G(...a) - .1, .045, 1.3, 0x6c7274, 6) });
      localObstacle([...a, ...b])
    }
  }
  for (const z of [-553, -542]) {
    const x = -634.8 + (z + 571.7) * 5.7 / 49.4 + .85;
    site(x, z, detail => bench(x, z, -PI / 2 - .115, G(x, z) - .03, detail));
    solidBox(x, z, .6, 1.9, -.115)
  }
  {
    const x = -630.9, z = -547.4;
    site(x, z, () => {
      const y = G(x, z);
      cylinder(x, z, y - .2, .16, .9, black, 10);
      cylinder(x, z, y + .7, .085, 6.2, black, 10);
      for (const s of [-1, 1]) {
        box(x + s * .42, y + 6.75, z, .85, .07, .07, black);
        cylinder(x + s * .85, z, y + 6.5, .24, .26, 0xf1ead0, 10);
        cylinder(x + s * .85, z, y + 6.76, .3, .07, black, 10)
      }
    });
    solidCircle(x, z, .2)
  }
  {
    const x = -631.9, z = -563.4;
    site(x, z, detail => pot(x, z, G(x, z) - .04, 77, detail));
    solidCircle(x, z, .7)
  }

  // ======================================================= south access ==
  // Paved slope from Fuerte Santiago up to the square, beside the south block.
  {
    const across = (u, side) => side ? lerp(STAIR[3], STAIR[0], u) : lerp(STAIR[2], STAIR[1], u);
    const foot = G(-671.9, -469.4);
    const parts = [];
    const n = 14;
    for (let k = 1; k <= n; k++) parts.push([(k - 1) / n, k / n, foot + (D - foot) * (k - 1) / n, foot + (D - foot) * k / n]);
    site(-675, -478, detail => {
      for (const [a, b, y, Y] of parts) {
        const p = across(a, 0), q = across(a, 1), r = across(b, 1), s = across(b, 0);
        quad([p[0], y, p[1]], [q[0], y, q[1]], [r[0], Y, r[1]], [s[0], Y, s[1]], 0xb3aea3, 1.05);
        if (detail) quad([p[0], y + .006, p[1]], [q[0], y + .006, q[1]], [q[0] + (r[0] - q[0]) * .03, y + .012, q[1] + (r[1] - q[1]) * .03], [p[0] + (s[0] - p[0]) * .03, y + .012, p[1] + (s[1] - p[1]) * .03], 0x827d73, 1);
        for (const [c0, c1] of [[p, s], [q, r]])
          quad([c0[0], G(...c0) - .5, c0[1]], [c1[0], G(...c1) - .5, c1[1]], [c1[0], Y, c1[1]], [c0[0], y, c0[1]], 0xa9a49a, .88)
      }
    });
    // It climbs from the street at STAIR[2] up to the deck at STAIR[1].
    rampObstacle(STAIR.flat(), {x0: STAIR[2][0], z0: STAIR[2][1], x1: STAIR[1][0], z1: STAIR[1][1], y0: foot, y1: D});
    headOfStairs(STAIR[0], STAIR[1])
  }
  // The open ramp down into the block, walled and gated at the street.
  {
    const [a, b, c, d] = RAMP;
    const wall = (p, q, hp, hq, detail) => {
      const l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, Math.ceil(l / 3));
      for (let k = 0; k < n; k++) {
        const s = lerp(p, q, k / n), t = lerp(p, q, (k + 1) / n);
        const hs = hp + (hq - hp) * k / n, ht = hp + (hq - hp) * (k + 1) / n;
        quad([s[0], G(...s) - .5, s[1]], [t[0], G(...t) - .5, t[1]], [t[0], ht, t[1]], [s[0], hs, s[1]], 0xa7a399, .9);
        quad([s[0], hs, s[1]], [t[0], ht, t[1]], [t[0], ht + .11, t[1]], [s[0], hs + .11, s[1]], 0xc2beb3, 1.05)
      }
    };
    site(-681, -475, detail => {
      wall(d, a, G(...d) + 1.05, D - .12, detail);
      wall(b, c, G(...b) + .95, G(...c) + .95, detail);
      // Head of the ramp: the wall of the deck with a lowered shutter.
      wall(a, b, D, D, detail);
      const p = lerp(a, b, .1), q = lerp(a, b, .9);
      const nx = .49, nz = .87;
      const at = (m, y, o) => [m[0] + nx * o, y, m[1] + nz * o];
      quad(at(p, G(...p) - .1, .03), at(q, G(...q) - .1, .03), at(q, D - .75, .03), at(p, D - .75, .03), 0x17191a, 1);
      quad(at(p, D - .75, .05), at(q, D - .75, .05), at(q, D, .05), at(p, D, .05), 0xb4b0a5, 1);
      railing(a, b, D + .1, D + .1);
      // Yellow kerb between the two lanes and a green post at its end.
      const e = lerp(a, b, .5), f = lerp(d, c, .5);
      for (let k = 0; k < 6; k++) { const m = lerp(e, f, .1 + k * .13), o = lerp(e, f, .1 + (k + 1) * .13); box((m[0] + o[0]) / 2, G(...m) - .05, (m[1] + o[1]) / 2, .24, .2, hypot(o[0] - m[0], o[1] - m[1]), 0xd9a63a, atan2(f[1] - e[1], f[0] - e[0]) - PI / 2) }
      const g = lerp(e, f, .93); for (let k = 0; k < 4; k++) cylinder(g[0], g[1], G(...g) + k * .25, .11, .25, k % 2 ? 0xe9e9e4 : 0x1f7f68, 8)
    });
    localObstacle(RAMP.flat()).crest = D + .95;
    // Corners of the deck with a drop and no building against them.
    const gaps = [[[-633.5, -573.8], EAST[0]], [RAMP[0], [-692.1, -483.8]]];
    for (const [p, q] of gaps) {
      parapet(p, q);
      site(...lerp(p, q, .5), () => railing(p, q, D + .02, D + .02))
    }
  }

  // ================================================= car park entrance ==
  // At the foot of the deck, facing east down the street from the avenue: a
  // salmon rendered front with dark louvres, the vehicle door, a lift tower
  // on the right and the pedestrian stairs on the left.
  const FACE = -601.2, BACK = -603.8, NORTH = -551, SOUTH = -535.6, ROOF = G(-601, -544) + 4.5;
  {
    const salmon = 0xdca184, peach = 0xe6b79b;
    site(-602.5, -543, detail => {
      const ground = (x, z) => G(x, z);
      const wall = (x, z, X, Z, color, f) =>
        quad([x, ground(x, z) - .6, z], [X, ground(X, Z) - .6, Z], [X, ROOF, Z], [x, ROOF, z], color, f);
      for (let z = NORTH; z < SOUTH - .01; z += 3.85) wall(FACE, z, FACE, min(SOUTH, z + 3.85), salmon, 1.02);
      wall(FACE, NORTH, BACK, NORTH, peach, .8);
      wall(BACK, SOUTH, FACE, SOUTH, peach, .95);
      wall(BACK, NORTH, BACK, SOUTH, peach, .86);
      quad([BACK, ROOF, NORTH], [FACE, ROOF, NORTH], [FACE, ROOF, SOUTH], [BACK, ROOF, SOUTH], 0xaaa69d, 1.05);
      // Parapet, cornice and handrail.
      box(FACE - .08, ROOF, (NORTH + SOUTH) / 2, .4, .45, SOUTH - NORTH + .2, peach);
      box(FACE - .06, ROOF + .45, (NORTH + SOUTH) / 2, .52, .1, SOUTH - NORTH + .3, 0xe9ddc8);
      railing([FACE - .1, NORTH], [FACE - .1, SOUTH], ROOF + .5, ROOF + .5);
      const face = (z0, z1, y0, y1, o, color, f = 1) =>
        quad([FACE + o, y0, z1], [FACE + o, y0, z0], [FACE + o, y1, z0], [FACE + o, y1, z1], color, f);
      // Two bands of louvred openings.
      for (const [y0, y1] of [[ROOF - 1.05, ROOF - .45]]) {
        for (let z = NORTH + .7; z < SOUTH - 1.6; z += 2.45) {
          face(z, z + 1.8, y0, y1, .02, 0x2b2f31);
          if (detail) for (let y = y0 + .1; y < y1; y += .14) face(z, z + 1.8, y, y + .045, .04, 0x777d7f)
        }
      }
      // Vehicle door: a dark mouth over the descending lane.
      const z0 = -546.6, z1 = -540.2, y = G(FACE, -543.4);
      face(z0 - .25, z1 + .25, y - .2, y + 3.15, .03, 0xe9ddc8);
      face(z0, z1, y - .2, y + 2.9, .05, 0x15181a);
      face(z0, z1, y + 2.35, y + 2.9, .07, 0x3a4043);
      if (detail) for (let k = 0; k < 9; k++) face(z0 + .3 + k * .7, z0 + .62 + k * .7, y + 2.38, y + 2.56, .09, 0xe0b52e);
      face(z1 + .7, z1 + 1.8, y - .1, y + 2.2, .04, 0x2f3b40);
      face(z1 + 1.22, z1 + 1.28, y - .1, y + 2.2, .06, alu);
      // Red and white barrier arm.
      cylinder(FACE + .75, z0 + .2, y - .1, .14, 1.15, 0x8b9093, 8);
      for (let k = 0; k < 10; k++)
        box(FACE + .75, y + .9, z0 + .5 + k * .57, .1, .11, .57, k % 2 ? 0xe9e7df : 0xc23a2e)
    });
    // Lift tower: glass in a corten frame.
    site(-602.6, -552.4, detail => {
      const x = -602.5, z = -552.4, g = G(x, z) - .6, top = ROOF + 2.6, rust = 0x70503c;
      for (const i of [-1, 1])
        for (const j of [-1, 1]) box(x + i * 1.2, g, z + j * 1.2, .24, top - g, .24, rust);
      box(x, g, z, 2.3, top - g - .1, 2.3, 0x6f8d98);
      for (let y = G(x, z) + 1.4; y < top; y += 1.45) box(x, y, z, 2.64, .12, 2.64, rust);
      box(x, top, z, 2.95, .28, 2.95, rust);
      if (detail) for (const i of [-.4, .4]) {
        box(x + 1.17, g, z + i, .03, top - g, .05, rust);
        box(x + i, g, z - 1.17, .05, top - g, .03, rust)
      }
    });
    solidBox((FACE + BACK) / 2, (NORTH + SOUTH) / 2, FACE - BACK, SOUTH - NORTH);
    solidBox(-602.5, -552.4, 2.7, 2.7);
    solidBox(-600.45, -543.4, .5, 6.6);
    waterfrontLabel(-601.1, -543.4, -PI / 2, 0, ROOF - 1.5 - G(-601.1, -543.4), 0, 5.6, .55,
      'PARKING PÚBLICO VERBOOM', '#ffffff', 'bold', '#1557a8');
    sign(-601.12, -537.3, -PI / 2, ROOF - 1.6, .85, 'P');
    // Black bollards keeping the door corner clear.
    for (const z of [-549.6, -548, -538]) {
      const x = -600.4;
      site(x, z, () => bollard(x, z, G(x, z)));
      solidCircle(x, z, .14)
    }
  }
  // Pedestrian stairs up to Tobalina (OSM steps 1211368175 and 1211368174).
  {
    const path = [[-601, -534.6], [-601.2, -526], [-612.6, -524.35]];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]);
      const u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, nx = -v * 1.2, nz = u * 1.2;
      const ga = G(...a), gb = G(...b), n = Math.round(d / .55);
      site(...lerp(a, b, .5), detail => {
        let last = ga;
        for (let k = 0; k < n; k++) {
          const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n);
          const y = max(ga + (gb - ga) * (k + 1) / n, max(G(...p), G(...q))) + .04;
          const c = (m, s, h) => [m[0] + nx * s, h, m[1] + nz * s];
          quad(c(p, -1, y), c(p, 1, y), c(q, 1, y), c(q, -1, y), 0xcdc5b3, 1.05);
          quad(c(p, -1, last - .05), c(p, 1, last - .05), c(p, 1, y), c(p, -1, y), 0x9d9585, .9);
          if (detail) quad(c(p, -1, y - .02), c(p, 1, y - .02), c(p, 1, y + .006), c(p, -1, y + .006), 0x6f695d, 1);
          for (const s of [-1, 1]) {
            quad(c(p, s, G(...p) - .5), c(q, s, G(...q) - .5), c(q, s, y + .75), c(p, s, y + .75), 0xe3d6bd, s > 0 ? .95 : .82);
            quad(c(p, s * 1.14, y + .75), c(q, s * 1.14, y + .75), c(q, s * .84, y + .75), c(p, s * .84, y + .75), 0xf0e8d5, 1.08);
            quad(c(p, s * .84, y - .1), c(q, s * .84, y - .1), c(q, s * .84, y + .75), c(p, s * .84, y + .75), 0xd3c5aa, .86);
            quad(c(p, s, y + .98), c(q, s, y + .98), c(q, s, y + 1.04), c(p, s, y + 1.04), 0x53595b, 1);
            if (k % 3 === 0) box(p[0] + nx * s, y + .75, p[1] + nz * s, .05, .27, .05, 0x53595b)
          }
          last = y
        }
      });
      const side = (t, s) => [a[0] + u * t + nx * s, a[1] + v * t + nz * s];
      rampObstacle([...side(-.15, -1), ...side(d + .15, -1), ...side(d + .15, 1), ...side(-.15, 1)],
        {x0: a[0], z0: a[1], x1: b[0], z1: b[1], y0: ga, y1: gb});
      // The low walls either side leave the turn between both flights open.
      const t0 = i ? 1.5 : .1, t1 = i ? d - .1 : d - 1.5;
      for (const e of [-1, 1]) localObstacle([...side(t0, e), ...side(t1, e)])
    }
  }

  // ============================================================ blocks ==
  // Upright rectangle on a facade, from t0 to t1 along the edge.
  const panel = (e, t0, t1, y0, y1, o, color, f = 1) =>
    quad(e.pt(t0, y0, o), e.pt(t1, y0, o), e.pt(t1, y1, o), e.pt(t0, y1, o), color, e.light * f);
  const shelf = (e, t0, t1, y, o0, o1, color, f = 1.05) =>
    quad(e.pt(t0, y, o0), e.pt(t1, y, o0), e.pt(t1, y, o1), e.pt(t0, y, o1), color, f);

  function windowAt(e, t, y, w, h, rnd, detail, trim) {
    const r = rnd();
    if (detail) panel(e, t - w / 2 - .09, t + w / 2 + .09, y - .09, y + h + .09, .025, trim);
    panel(e, t - w / 2, t + w / 2, y, y + h, .045, r < .5 ? 0x34464f : 0x283840);
    if (!detail) return;
    panel(e, t - w / 2, t + w / 2, y + h * .55, y + h, .05, 0x587381, .95);
    panel(e, t - .025, t + .025, y, y + h, .065, trim);
    if (rnd() < .62) {
      const drop = h * (.18 + .55 * rnd());
      panel(e, t - w / 2, t + w / 2, y + h - drop, y + h, .07, rnd() < .7 ? 0xd9d4c6 : 0x9aa09c);
      if (!low) for (let k = .12; k < drop; k += .14)
        panel(e, t - w / 2, t + w / 2, y + h - k, y + h - k + .018, .075, 0x8d897e)
    }
    shelf(e, t - w / 2 - .12, t + w / 2 + .12, y - .09, 0, .13, trim)
  }

  function block(ring, h, kind, detail) {
    const level = G(...ring[0]), top = level + h, rnd = generator(floor(abs(ring[0][0] * 37 + ring[0][1])));
    const west = kind === 'west';
    const wall = west ? 0x9d5545 : 0xad7465, cream = west ? 0x9d5545 : 0xcfc0a6, white = west ? 0x4a3f3b : 0xe6dfd0;
    terrace(ring.flat(), top, west ? 0xc08a70 : 0xd6cbb8);
    for (const e of edges(ring)) {
      const ground = t => G(e.x + e.u * t, e.z + e.v * t);
      // Fronts onto the square stand on the deck; the rest follow the street.
      const plaza = e.d > 1.5 && [.2, .5, .8].some(f => inDeck(e.x + e.u * e.d * f + e.nx * 2, e.z + e.v * e.d * f + e.nz * 2));
      const floorY = plaza ? D : min(ground(0), ground(e.d));
      const head = plaza ? D + 3.75 : min(floorY + 4.3, max(ground(0), ground(e.d)) + 3.5);
      const bays = max(1, Math.round(e.d / (west ? 3.2 : 3.4))), bay = e.d / bays;
      // Base below the ground floor.
      quad(e.pt(0, ground(0) - .6), e.pt(e.d, ground(e.d) - .6), e.pt(e.d, floorY + .02), e.pt(0, floorY + .02), 0x8b8172, e.light);
      const arcade = plaza && west && e.d > 6;
      if (arcade) {
        // Square cream pillars with the shop fronts set back behind them.
        for (let k = 0; k <= bays; k++) {
          const t = min(e.d - .3, max(.3, k * bay));
          panel(e, t - .28, t + .28, D, head - .55, 0, cream);
          panel(e, t - .28, t + .28, D, head - .55, -.56, cream, .8);
          for (const s of [-.28, .28])
            quad(e.pt(t + s, D, -.56), e.pt(t + s, D, 0), e.pt(t + s, head - .55, 0), e.pt(t + s, head - .55, -.56), cream, e.light * .85)
        }
        panel(e, 0, e.d, D, head - .55, -1.9, 0xd9ccb1, .72);
        shelf(e, 0, e.d, head - .55, -1.9, 0, 0xbfb299, .66);
        panel(e, 0, e.d, head - .55, head, 0, cream);
        shelf(e, 0, e.d, D + .006, -1.9, 0, 0x9c9a94, .66)
      } else panel(e, 0, e.d, floorY, head, 0, west ? plaza ? cream : 0xd9c9ab : plaza ? cream : 0xe4dccb);
      // Glazing, shutters and doors of the ground floor.
      const back = arcade ? -1.86 : .03;
      for (let k = 0; k < bays && e.d > 2; k++) {
        const a = k * bay + .45, b = (k + 1) * bay - .45;
        if (b - a < .8) continue;
        const y = plaza ? D : max(ground(a), ground(b));
        const hh = min(2.75, head - y - .75);
        if (hh < 1.4) continue;
        const r = rnd();
        if (!plaza && r < .2) {
          panel(e, a, b, y, y + hh, back, 0x8e9292);
          if (detail) for (let q = .2; q < hh; q += .2) panel(e, a, b, y + q, y + q + .025, back + .012, 0x6d7172)
        } else if (r < (plaza ? .12 : .4)) {
          const m = (a + b) / 2;
          panel(e, m - .75, m + .75, y, y + hh, back, 0x5b3b2b);
          panel(e, m - .025, m + .025, y, y + hh, back + .012, 0x33211a)
        } else {
          panel(e, a, b, y, y + hh, back, 0x2b383e);
          panel(e, a, b, y + hh * .72, y + hh, back + .008, 0x4c636d);
          if (detail) {
            for (let q = a; q <= b + .01; q += (b - a) / 3) panel(e, q - .03, q + .03, y, y + hh, back + .016, 0xb9bdbc);
            panel(e, a, b, y + hh - .5, y + hh - .44, back + .02, 0xb9bdbc);
            panel(e, a, b, y, y + .16, back + .024, 0x55585a)
          }
        }
      }
      // Upper floors.
      const floors = max(1, Math.round((top - head - .25) / 3.05)), fh = (top - .25 - head) / floors;
      // Towards the streets the south block is pale stone, with salmon panels
      // under the windows from the second floor up and at both corners.
      const pale = !west && !plaza;
      panel(e, 0, e.d, head, top + .55, 0, pale ? 0xe0d6c4 : wall);
      panel(e, 0, e.d, head, head + .28, .12, cream);
      shelf(e, 0, e.d, head + .28, 0, .12, cream);
      panel(e, 0, e.d, top - .25, top + .05, .16, cream);
      shelf(e, 0, e.d, top + .05, 0, .16, cream);
      shelf(e, 0, e.d, top + .55, -.25, .05, cream);
      panel(e, 0, e.d, top, top + .55, -.25, 0xbcae98, .8);
      if (e.d < 2.6) continue;
      for (let f = 0; f < floors; f++) {
        const y = head + f * fh;
        if (pale && f) {
          panel(e, .7, e.d - .7, y - .5, y + .82, .03, 0xc58d77);
          if (e.d > 14) for (const t of [.35, e.d - 3.6]) panel(e, t, t + 3.25, y - .5, y + fh - .5, .02, 0xb87663)
        }
        if (detail && !low && west) panel(e, 0, e.d, y + .28, y + .38, .02, 0x9d5741);
        for (let k = 0; k < bays; k++) {
          const t = (k + .5) * bay;
          if (bay < 2) continue;
          const wide = west ? (k % 4 === 1 ? 1.9 : 1) : (k % 3 === 1 ? 2.2 : 1.45);
          windowAt(e, t, y + .95, min(wide, bay - .7), 1.42, rnd, detail, white);
          // Stacks of white balconies on the salmon block, in pairs.
          if (west && k % 4 === 1 && e.d > 9) {
            const l = t - 1.25, r = t + 1.25, o = .85, pale = 0xe9e6de;
            panel(e, l, r, y - .05, y + 1.02, o, pale);
            for (const s of [l, r]) quad(e.pt(s, y - .05, 0), e.pt(s, y - .05, o), e.pt(s, y + 1.02, o), e.pt(s, y + 1.02, 0), pale, e.light * .82);
            shelf(e, l, r, y - .05, 0, o, pale, .6); shelf(e, l, r, y + .12, 0, o, 0xb9b2a6)
          }
        }
      }
      // Vertical bands of the south block.
      if (!west) for (let k = 0; k <= bays; k += 3) {
        const t = min(e.d - .33, max(.33, k * bay));
        panel(e, t - .32, t + .32, head, top + .55, .24, pale ? 0xe0d6c4 : cream);
        for (const s of [-.32, .32])
          quad(e.pt(t + s, head, 0), e.pt(t + s, head, .24), e.pt(t + s, top + .55, .24), e.pt(t + s, top + .55, 0), pale ? 0xe0d6c4 : cream, e.light * .82)
      }
      // Black pergola at the foot of the south block, facing the square.
      if (!west && plaza && e.d > 5) {
        for (let t = .4; t < e.d; t += 3.4) box(e.x + e.u * t + e.nx * 2.3, D, e.z + e.v * t + e.nz * 2.3, .12, 3.05, .12, black, atan2(e.v, e.u));
        panel(e, 0, e.d, D + 2.95, D + 3.12, 2.36, black);
        const step = detail && !low ? .5 : 1.4;
        for (let t = .25; t < e.d; t += step) shelf(e, t, t + step * .4, D + 3.12, 0, 2.36, 0x2d3133, 1)
      }
    }
    // Lift rooms and aerials.
    const [cx, cz] = ring.reduce(([x, z], [a, b]) => [x + a / ring.length, z + b / ring.length], [0, 0]);
    if (h > 15) {
      box(cx, top, cz, 4.2, 2.3, 3.2, cream, A);
      box(cx, top + 2.3, cz, 4.4, .14, 3.4, 0xb5aa98, A);
      if (detail) cylinder(cx + 2.9, cz + .6, top, .03, 3.4, 0x5c5f5d, 4)
    }
  }
  for (const [h, f] of buildings) {
    const spec = blockAt(f);
    if (!spec) continue;
    const ring = [];
    for (let i = 0; i < f.length; i += 2) ring.push([f[i], f[i + 1]]);
    site(f[0], f[1], detail => block(ring, h, spec[2], detail))
  }

  // ------------------------------------------------- shops and offices --
  // Real businesses of the square (OpenStreetMap nodes and the operators'
  // own listings), on boards over the arcades. Other bays stay unnamed.
  {
    // Edificio Plaza Mayor front, from its western corner.
    const origin = [-725.9, -526.1], u = [.889, -.458], a = atan2(u[1], u[0]);
    for (const [t, text, color, back, w] of [
        [9, 'LA CORVINA', '#ffffff', '#2d3a3f', 4.6], [20, 'EL GATO DEL FARERO', '#f6e9cf', '#5a2e22', 6.4],
        [36, 'PASTA FRESCA', '#ffffff', '#2e6b43', 4.8], [46, 'BRASA VIVA', '#ffd14a', '#1d1d1f', 5.6],
        [68, 'EL COLMADO DE LA BAHÍA', '#f4ecd8', '#274a5c', 6.4], [96, 'LA SOBREMESA LARGA', '#ffffff', '#17171a', 7]]) {
      const x = origin[0] + u[0] * t, z = origin[1] + u[1] * t;
      waterfrontLabel(x, z, a, 0, 19.47 - G(x, z), .58, w, .56, text, color, 'bold', back)
    }
    // West block, facing the square and Fuerte Santiago.
    const e0 = [-692.1, -483.8], e1 = [-697.9, -521.9];
    for (const [f, text, color, back, w] of [[.44, 'MONTEPÍO LA BOCANA', '#ffffff', '#1f4a7a', 5.4],
        [.74, 'muela sana', '#ffffff', '#00856f', 3]]) {
      const [x, z] = lerp(e0, e1, f);
      waterfrontLabel(x, z, atan2(e1[1] - e0[1], e1[0] - e0[0]) + PI, 0, D + 3.47 - G(x, z), .09, w, .46, text, color, 'bold', back)
    }
    waterfrontLabel(-690.4, -462.72, 0, 0, 3.15, .12, 4.4, .62, 'Pizzería La Leña', '#ffffff', 'bold', '#0b5394')
  }

  // ========================================================== the ground ==
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -590 || x + 120 < -740 || z > -450 || z + 120 < -580) return;
    c.save();
    const ring = (r, color) => {
      c.fillStyle = color;
      c.beginPath();
      for (const p of r) c.lineTo(...p);
      c.closePath();
      c.fill()
    };
    const line = (p, w, color) => {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      for (const q of p) c.lineTo(...q);
      c.stroke()
    };
    // Concrete of the ramp with its two lanes.
    ring(RAMP, '#77756f');
    line([lerp(RAMP[0], RAMP[1], .5), lerp(RAMP[3], RAMP[2], .5)], .14, '#d5d3c8');
    ring(STAIR, '#aaa393');
    // Contact shade at the foot of the retaining wall and the entrance front.
    for (const [p, w] of [[EAST, 0], [[[FACE, NORTH], [FACE, SOUTH]], 0]]) {
      line(p, 2.2, '#1d211c14');
      line(p, 1.2, '#1d211c22');
      line(p, .5, '#1d211c38')
    }
    // Grey flags and painted arrows before the car park door.
    ring([[FACE, NORTH], [-598.3, NORTH], [-598.3, SOUTH], [FACE, SOUTH]], '#a9a69e');
    if (detail) for (let q = NORTH; q < SOUTH; q += .6) line([[FACE, q], [-598.3, q]], .025, '#88857e');
    for (const q of [-545.2, -541.6])
      ring([[-600.4, q], [-599.5, q - .42], [-599.5, q - .14], [-598.6, q - .14], [-598.6, q + .14], [-599.5, q + .14],
        [-599.5, q + .42]], '#eeece2');
    c.restore()
  };

  // Keep the mapped street trees off the deck.
  const planted = cristina.planted;
  cristina.planted = (x, z) => planted(x, z) || inDeck(x, z);

  return { D, DECK, inDeck }
})();

export { verboom };
