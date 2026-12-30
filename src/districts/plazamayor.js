import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, floor, hypot, max, min, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { box, cylinder, quad } from '../scene/world.js';
import { shrub } from '../scene/vegetation.js';
import { ID, sheet, terrace } from '../scene/barrios.js';
import { localFrame } from '../scene/landmarks.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { cristina } from './cristina.js';
import { verboom } from './verboom.js';
register({ get plazamayor() { return plazamayor } });

// Edificio Plaza Mayor, its garden court and the stretch of Avenida Capitán
// Ontañón between the building and the park, now for people on foot.
// The outline is the cadastre's (OSM relation 17989224); the court, its six
// beds, the light wells and the set-back attic were traced on the PNOA
// orthophoto (IGN, CC BY 4.0). How the fronts are put together (cream walls,
// brick balconies with a dark grille, brick piers below, lattice panels on the
// quiet sides) comes from looking at every side in Google Street View, images
// of 2018 to 2025, by eye. No photograph or texture is included. The shop
// names are of this game. Measures are approximate, and so is the inner side.
const plazamayor = (() => {
  const { site, edges, tree, bench, bin, hedge, PM_OUT } = cristina;
  const G = (x, z) => elevation(x, z);
  const luck = (a, b = 0) => abs(sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1;
  const PM_IN = [[-704, -552.5], [-659.5, -575.5], [-668.6, -637], [-713.4, -613.3]];
  const BASE = 15.8, FIRST = BASE + 4.1, FLOORS = 6, H = 3, EAVES = FIRST + FLOORS * H, TOP = EAVES + 3.1;
  const CREAM = 0xe9dfca, BRICK = 0x9b5d4a, DARK = 0x8d5241, SLAB = 0xefe8d8, IRON = 0x23282a;
  // B wide brick balcony · b narrow one · W window · F French window · C corner.
  const WIDTH = { C: 5.4, B: 4.4, b: 2.8, W: 2.8, F: 2.4 };
  const RUN = ['W', 'b', 'F', 'W', 'B', 'W', 'F', 'b', 'W', 'B'];
  // South, east, north, west. From: the floor where the balconies begin.
  const SIDES = [
    { from: 0, shops: ['luna', 'luna', 'puerta', 'luna'], awning: 1 },
    { from: 0, shops: ['rejilla', 'rejilla', 'garaje', 'rejilla', 'rejilla', 'puerta'] },
    { from: 1, shops: ['panel', 'panel', 'panel', 'puerta'] },
    { from: 1, shops: ['luna', 'luna', 'cierre', 'luna', 'puerta'], quiet: .3 }
  ];
  const PANES = { luna: 27, puerta: 24, cierre: 25 };
  const FASCIA = [0x1c1d20, 0x2466a8, 0x1c1d20, 0x1f6f86, 0x2466a8];

  function bays(d) {
    const list = ['C']; let len = WIDTH.C * 2, k = 0;
    while (len + WIDTH[RUN[k % RUN.length]] < d) { const c = RUN[k++ % RUN.length]; list.push(c); len += WIDTH[c] }
    list.push('C');
    let a = 0;
    return list.map(c => { const w = WIDTH[c] * d / len; a += w; return [c, a - w, a] })
  }

  function facade(e, side, court, detail) {
    const { d, pt, light } = e, plaza = !court && side === 0, S = SIDES[side];
    const wall = (a, b, y, Y, k, r = 0, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), k, light * f);
    const flat = (a, b, y, r, R, k, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, y, R), pt(a, y, R), k, light * f);
    const cheek = (t, y, Y, r, R, k, f = .8) => quad(pt(t, y, r), pt(t, y, R), pt(t, Y, R), pt(t, Y, r), k, light * f);
    const pane = (a, b, y, Y, id, n, m, k, r = 0) => sheet(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), id, n, m, k, light, court, luck(e.x + a, e.z));
    const street = t => plaza && t < d - 1.5 ? verboom.D : G(e.x + e.u * t, e.z + e.v * t);
    // ---- ground floor: brick piers, and what fills the bays between them
    const n = max(1, Math.round(d / 4.6)), w = d / n;
    for (let k = 0; k < n; k++) {
      const a = k * w, b = a + w, s = max(street(a), street(b)), foot = min(G(e.x + e.u * a, e.z + e.v * a), G(e.x + e.u * b, e.z + e.v * b)) - .6;
      wall(a, b, foot, FIRST, BRICK);
      const l = a + .42, r = b - .42, top = FIRST - .72;
      // West: the northern third has no shops, only lattices.
      const kind = court ? (k % 3 ? 'panel' : 'puerta') : S.quiet && k / n < S.quiet ? 'rejilla' : side === 1 && k < 3 ? (k ? 'luna' : 'cierre') : S.shops[k % S.shops.length];
      if (kind === 'rejilla') {
        // Cream painted brick, the upper third laid open like a chessboard.
        wall(l, r, s + .1, top, 0xe2d3ab, .03);
        const h = (top - s) * .36, cols = Math.round((r - l) / .24), rows = max(3, Math.round(h / .2));
        if (!detail) wall(l, r, top - h, top, 0xa89a78, .05);
        else for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2)
          wall(l + (r - l) * i / cols, l + (r - l) * (i + 1) / cols, top - h + h * j / rows + .03, top - h + h * (j + 1) / rows, 0x3a332a, .045)
      } else if (kind === 'panel') {
        wall(l, r, s + .25, top, 0xeee6d4, .03);
        for (const [p, q] of [[.1, .45], [.55, .9]]) {
          const A = l + (r - l) * p, B = l + (r - l) * q, y = s + .95, Y = min(top - .2, y + 1.45);
          wall(A - .06, B + .06, y - .06, Y + .06, 0xf4f3ee, .05);
          if (!detail) wall(A, B, y, Y, 0xb9bdb9, .06);
          else for (let j = 0; j < 9; j++) wall(A, B, y + (Y - y) * j / 9, y + (Y - y) * (j + .62) / 9, 0x7d8583, .065)
        }
      } else if (kind === 'garaje') {
        wall(l, r, s, top, 0x3b4148, .03);
        for (let y = s + .1; y < top - .75; y += detail ? .22 : .7) wall(l + .1, r - .1, y, y + (detail ? .18 : .5), 0xcfd2d0, .05);
        wall(l, r, top - .62, top - .1, 0x2b3138, .06)
      } else {
        pane(l, r, s + .04, min(top, s + 3), PANES[kind], 1, 1, 0xffffff, .04);
        if (s + 3 < top) wall(l, r, s + 3, top, 0x33383a, .03);
        if (!court && kind !== 'puerta') {
          wall(l, r, top - .62, top, FASCIA[(k + side) % 5], .12);
          flat(l, r, top, 0, .12, FASCIA[(k + side) % 5], 1.1);
          flat(l, r, top - .62, 0, .12, 0x202224, .6)
        }
        if (detail && !court && (S.awning ? k % 2 : k % 4 === 1)) {
          const kk = S.awning ? 0xe4d9c0 : 0xdfd6c2;
          quad(pt(l, top - .1, .14), pt(r, top - .1, .14), pt(r, top - .75, 1.7), pt(l, top - .75, 1.7), kk, light * 1.05);
          wall(l, r, top - .97, top - .75, kk, 1.7, .95)
        }
      }
    }
    // Brick string course over the shops.
    wall(0, d, FIRST - .34, FIRST + .12, DARK, .1);
    flat(0, d, FIRST + .12, 0, .1, DARK, 1.1);
    // ---- six floors of homes
    const list = bays(d);
    for (const [c, a, b] of list) {
      const m = (a + b) / 2;
      if (c === 'W') pane(a, b, FIRST, EAVES, ID.lisa, 1, FLOORS, CREAM);
      else if (c === 'F') {
        pane(a, b, FIRST, EAVES, ID.lisa, 1, FLOORS, CREAM);
        for (let j = 0; j < FLOORS; j++) {
          // The window runs down to the floor behind a black rail.
          const y = FIRST + j * H;
          wall(m - .62, m + .62, y + .2, y + 1.02, 0x3d4a50, .02);
          if (detail) {
            for (const s of [-.62, 0, .62]) wall(m + s - .03, m + s + .03, y + .2, y + 1.02, 0xeceae2, .03);
            hub.front(pt(m - .75, y + .15, .1), pt(m + .75, y + .15, .1), pt(m + .75, y + 1.1, .1), pt(m - .75, y + 1.1, .1), 64, 1, 1, light * .6)
          }
        }
      } else {
        const from = c === 'C' && !court ? max(0, S.from) : S.from, out = c === 'C' ? .95 : 1.25, p = c === 'C' ? a : a + .2, q = c === 'C' ? b : b - .2;
        if (from) { pane(a, b, FIRST, FIRST + from * H, ID.corrida, max(1, Math.round((b - a) / 2.4)), from, CREAM) }
        pane(a, b, FIRST + from * H, EAVES, ID.fondo, 1, FLOORS - from, CREAM, .02);
        for (let j = from; j < FLOORS; j++) {
          const y = FIRST + j * H, own = luck(e.x + a * 3, j * 7 + e.z);
          // Slab, brick parapet and the low black grille along its top.
          flat(p, q, y - .12, 0, out, SLAB, .6);
          wall(p, q, y - .12, y + .08, SLAB, out + .02);
          wall(p, q, y + .08, y + .92, BRICK, out);
          cheek(p, y - .12, y + .92, 0, out, BRICK); cheek(q, y - .12, y + .92, 0, out, BRICK, .72);
          flat(p, q, y + .92, out - .14, out + .02, 0xc58a70, 1.1);
          if (!detail) continue;
          flat(p, q, y + .1, 0, out, 0xb98d74, .9);
          wall(p, q, y + .08, y + .92, 0xd9cdb8, out - .14, .7);
          hub.front(pt(p, y + .93, out - .06), pt(q, y + .93, out - .06), pt(q, y + 1.25, out - .06), pt(p, y + 1.25, out - .06), 64, max(1, Math.round((q - p) / .9)), 1, light * .55);
          // Some neighbours glazed theirs in, others let an awning down.
          if (own < (c === 'C' ? .4 : .14)) pane(p + .02, q - .02, y + .94, y + H - .14, ID.galeria, 1, 1, 0xffffff, out - .03);
          else if (own > .82 && !low) {
            const Y = y + H - .22, k = [0xc9793f, 0xd9b26a, 0x4d7d62, 0xe5dcc6][floor(own * 991) % 4];
            quad(pt(p + .1, Y, out - .2), pt(q - .1, Y, out - .2), pt(q - .1, Y - .75, out + .5), pt(p + .1, Y - .75, out + .5), k, light)
          }
        }
        // The balcony stack ends in a brick parapet round the attic terrace.
        flat(p, q, EAVES - .12, 0, out, SLAB, .6);
        wall(p, q, EAVES - .12, EAVES + .95, BRICK, out);
        cheek(p, EAVES - .12, EAVES + .95, 0, out, BRICK); cheek(q, EAVES - .12, EAVES + .95, 0, out, BRICK, .72);
        flat(p, q, EAVES + .95, out - .2, out, 0xc58a70, 1.1);
        wall(p, q, EAVES, EAVES + .95, 0xd9cdb8, out - .2, .7);
        flat(p, q, EAVES + .02, 0, out, 0xc78a5e)
      }
    }
    // Parapet of the attic terrace between the balconies.
    for (const [c, a, b] of list) if (c === 'W' || c === 'F') {
      wall(a, b, EAVES - .02, EAVES + .95, CREAM, .04);
      wall(a, b, EAVES, EAVES + .95, 0xcfc3ae, -.2, .75);
      flat(a, b, EAVES + .95, -.2, .06, SLAB, 1.1)
    }
    // ---- attic, set back behind a tiled terrace, with steel pergolas
    const back = court ? -2.2 : -3;
    flat(0, d, EAVES + .01, back, 0, 0xc4865c);
    pane(-back, d + back, EAVES, TOP, ID.lisa, max(1, Math.round((d + 2 * back) / 3.4)), 1, CREAM, back);
    wall(-back - .1, d + back + .1, TOP, TOP + .5, SLAB, back + .1);
    flat(-back - .1, d + back + .1, TOP + .5, back - .25, back + .1, SLAB, 1.1);
    if (!court && detail) for (const [c, a, b] of list) {
      if (c !== 'C' && c !== 'B' || luck(a, e.z) < .35) continue;
      for (const t of [a + .3, b - .3]) { const p = pt(t, 0, .6); box(p[0], EAVES, p[2], .09, 2.7, .09, 0x4a3f3a) }
      for (let r = .75; r > back + .1; r -= .55) { const p = pt((a + b) / 2, 0, r); box(p[0], EAVES + 2.7, p[2], b - a, .08, .1, 0x4a3f3a, atan2(e.v, e.u)) }
    }
  }

  const outer = edges(PM_OUT), inner = edges(PM_IN, true);
  outer.forEach((e, i) => site(...[(e.x + e.X) / 2, (e.z + e.Z) / 2], detail => facade(e, i, false, detail)));
  inner.forEach((e, i) => site(...[(e.x + e.X) / 2, (e.z + e.Z) / 2], detail => facade(e, i, true, detail)));

  // ---- the roof between both attics: gravel, light wells and lift rooms
  const WELLS = [[-724.2, -601.4, 6.4, 9.4], [-720.8, -581, 6.6, 9], [-717.6, -564, 6.4, 8.8], [-715, -547, 6.6, 6.2],
    [-662, -643, 6, 6.4], [-658.8, -625.4, 6.4, 8.6], [-656, -607.4, 6.6, 9.6], [-652.4, -588.6, 6.4, 9.4]];
  site(-690, -594, detail => {
    const near = o => PM_IN.reduce((m, q) => hypot(q[0] - o[0], q[1] - o[1]) < hypot(m[0] - o[0], m[1] - o[1]) ? q : m);
    PM_OUT.forEach((o, i) => { const q = PM_OUT[(i + 1) % 4]; terrace([o, q, near(q), near(o)].flat(), EAVES - .02, 0xc4865c) });
    // Same ring pulled in on both sides, at the height of the attic roof.
    const pull = (r, k) => { const c = [-688.5, -594.5]; return r.map(([x, z]) => { const l = hypot(x - c[0], z - c[1]); return [x + (c[0] - x) * k / l, z + (c[1] - z) * k / l] }) };
    const A = pull(PM_OUT, 4), B = pull(PM_IN, -3);
    A.forEach((o, i) => terrace([o, A[(i + 1) % 4], B[(i + 1) % 4], B[i]].flat(), TOP + .02, 0x9d9a92));
    for (const [x, z, w, d] of WELLS) {
      const a = .155;
      box(x, TOP, z, w + .5, .75, d + .5, SLAB, -a);
      box(x, TOP + .4, z, w, .37, d, 0x5b2f25, -a);
      box(x + 1.4 * sin(-a), TOP, z - d / 2 - 2.6, 4.2, 2.5, 3.2, CREAM, -a);
      box(x + 1.4 * sin(-a), TOP + 2.5, z - d / 2 - 2.6, 4.5, .14, 3.5, 0xb05a40, -a);
      if (detail) for (const [u, v] of [[-5, 4], [5.2, -3]]) { box(x + u, TOP, z + v, 1.1, .8, .5, 0xd9dcdb, .4); cylinder(x + u * .8, z - v, TOP, .03, 3.2, 0x6a6e6d, 4) }
    }
  });

  // ================================================================ court ==
  const OCTAGON = [[-703.2, -601], [-701, -610.4], [-687.4, -617.4], [-676.2, -612.2], [-670.4, -583.4], [-674.6, -574.2], [-689, -566.6], [-698, -570.6]];
  const BEDS = [
    [[-698, -602], [-696, -606], [-687, -612], [-682.5, -611.5], [-683, -609], [-688, -607], [-694, -601.5]],
    [[-684.5, -605.5], [-680, -607], [-678.5, -598], [-681, -596], [-684.5, -600]],
    [[-699, -597], [-696, -600], [-694, -599], [-693, -590], [-696, -588], [-698.5, -590]],
    [[-681.5, -592], [-678, -593.5], [-677, -583], [-679, -580.5], [-681.5, -583]],
    [[-696.5, -585], [-692, -585.5], [-691, -580], [-694, -578], [-696.5, -580]],
    [[-693, -574], [-685, -580.5], [-680.5, -580], [-680.5, -576], [-685, -573], [-690, -572]]
  ];
  BEDS.forEach((ring, k) => {
    const c = ring.reduce(([x, z], [a, b]) => [x + a / ring.length, z + b / ring.length], [0, 0]);
    site(...c, detail => {
      for (let i = 0; i < ring.length; i++) hedge(ring[i], ring[(i + 1) % ring.length], .7, .75);
      if (detail) for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 1.1 + (i % 3) * .5; shrub(c[0] + r * sin(a), G(...c) + .1, c[1] + r * sin(a + 1.57), .8, 1.1 + .3 * (i % 2), detail) }
    });
    tree(c[0], c[1], ['shade', 'flowering', 'shade', 'shade', 'flowering', 'shade'][k]);
    const [p, q] = [ring[0], ring[ring.length - 1]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = hypot(m[0] + 688, m[1] + 592) || 1;
    const x = m[0] - (m[0] + 688) / l * 1.6, z = m[1] - (m[1] + 592) / l * 1.6;
    hub.add(x, z, detail => { if (detail) bench(x, z, atan2(-592 - z, -688 - x) - PI / 2) })
  });

  // =============================================== avenida Capitán Ontañón ==
  // Pale slabs from wall to wall since the traffic left, two rows of trees.
  const STREET = [[-762.4, -606.4], [-758.2, -579.6], [-747.4, -507.8], [-742.4, -473.6], [-734, -471.4], [-724.4, -464.4], [-717, -466.6], [-722.8, -508.3], [-725.9, -526.1], [-741.9, -615.1], [-749.5, -611.2]];
  const east = z => -725.9 + 16 * (z + 526.1) / 89, west = z => -746.6 + (z + 500) * .1505;
  const line = (c, p, w, k) => { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (const q of p) c.lineTo(...q); c.stroke() };
  const fill = (c, p, k) => { c.fillStyle = k; c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); c.fill() };
  const ground = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    ground(c, x, z, detail);
    if (x > -630 || x + 120 < -770 || z > -460 || z + 120 < -670) return;
    c.save();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    fill(c, STREET, '#b7b3aa');
    // Bands of darker granite across the avenue, every other slab course.
    for (let q = -604; q < -476; q += 6.2) line(c, [[west(q) + 1.4, q], [min(-717, -725.9 + (q + 526.1) * .18), q - .9]], .9, '#96938c');
    line(c, [[-757.6, -604], [-744.6, -512], [-737.4, -474]], .5, '#85827b');
    line(c, [[-748, -608], [-734.6, -530], [-729.4, -512]], .5, '#85827b');
    // Terracotta court with its octagonal band.
    fill(c, PM_IN, '#c39a80');
    c.lineJoin = 'miter';
    line(c, [...OCTAGON, OCTAGON[0], OCTAGON[1]], 3.8, '#9a6350');
    for (const r of BEDS) fill(c, r, '#55603a');
    if (detail) for (let q = -640; q < -550; q += 2.4) line(c, [[-716, q], [-656, q]], .03, '#a88068');
    c.restore()
  };
  const LAMPS = [];
  for (let z = -601, k = 0; z < -480; z += 12.5, k++) {
    const E = east(z), W = west(z);
    LAMPS.push([W + 3.4, z + 3], [E - 6.4, z - 3]);
    for (const [x, q, a] of [[W + 2.7, z + 8, PI / 2], [E - 5, z + 2.6, -PI / 2]]) {
      hub.add(x, q, detail => { if (detail) iron(x, q, a) });
      hub.add(x, q + 1.7, detail => { if (detail) basket(x, q + 1.7) })
    }
  }
  // Benches of black slats and black bins, as all over these streets.
  function iron(x, z, a) {
    localFrame(x, z, a, () => {
      for (const u of [-.86, .86]) { box(u, 0, 0, .06, .43, .5, IRON); box(u, .43, -.24, .06, .45, .06, IRON); box(u, .62, 0, .06, .05, .5, IRON) }
      for (let k = 0; k < 5; k++) box(0, .43, -.2 + k * .1, 1.8, .035, .075, IRON);
      for (let k = 0; k < 3; k++) box(0, .55 + k * .12, -.25, 1.8, .08, .035, IRON)
    })
  }
  function basket(x, z) { box(x, 0, z, .46, .95, .46, 0x2a2f31); box(x, .95, z, .52, .07, .52, 0x1b1f20) }
  // Dark posts with a lantern for the road and a lower one for the pavement.
  for (const [x, z] of LAMPS) {
    hub.add(x, z, detail => {
      cylinder(x, z, 0, .15, 1.1, IRON, 8);
      cylinder(x, z, 1.1, .075, 6.1, IRON, 8);
      for (const [s, y] of [[1, 6.9], [-1, 5.2]]) { box(x + s * .45, y, z, .95, .06, .06, IRON); cylinder(x + s * .95, z, y - .14, .3, .1, 0xe9e4cf, detail ? 12 : 6); cylinder(x + s * .95, z, y - .04, .34, .12, IRON, detail ? 12 : 6) }
    });
    solidCircle(x, z, .16)
  }
  // The terrace of the cafés, under its white awning, half way along.
  for (const [z, n] of [[-566, 4], [-590, 3]]) {
    const E = east(z), x = E - 5.4, a = -.177;
    hub.add(x, z, detail => localFrame(x, z, a + PI / 2, () => {
      const w = n * 2.6;
      for (const u of [-w / 2, 0, w / 2]) for (const v of [-1.9, 1.9]) box(u, 0, v, .09, v < 0 ? 2.55 : 2.8, .09, 0xc9ccca);
      quad([-w / 2 - .2, 2.6, -2.2], [w / 2 + .2, 2.6, -2.2], [w / 2 + .2, 2.95, 2.2], [-w / 2 - .2, 2.95, 2.2], 0xefece2, 1.08);
      quad([-w / 2 - .2, 2.35, -2.2], [w / 2 + .2, 2.35, -2.2], [w / 2 + .2, 2.6, -2.2], [-w / 2 - .2, 2.6, -2.2], 0xe3dfd2);
      if (detail) for (let k = 0; k < n; k++) for (const v of [-.9, .9]) {
        const u = -w / 2 + (k + .5) * 2.6;
        cylinder(u, v, 0, .035, .7, 0xa9adac, 5); cylinder(u, v, .7, .36, .03, 0xe9e9e4, 10);
        for (const [i, j] of [[.62, 0], [-.62, 0], [0, .6]]) { box(u + i, .42, v + j, .4, .04, .4, 0xdedfda); box(u + i * 1.3, .46, v + j * 1.3, i ? .04 : .4, .36, i ? .4 : .04, 0xdedfda); box(u + i, 0, v + j, .06, .42, .06, 0x9a9e9d) }
      }
    }));
    solidBox(x, z, 4.2, n * 2.6, a)
  }
  // Names on the avenue side.
  {
    const e = outer[3], a = atan2(e.v, e.u);
    for (const [t, text, w, back] of [[36, 'MODAS CORALINA', 4.4, '#1c1d20'], [46, 'CLÍNICA DENTAL LEVANTE', 6, '#2466a8'], [58, 'ÓPTICA EL ESTRECHO', 5, '#1f6f86'], [70, 'CAFÉ DEL PARQUE', 4.4, '#1c1d20'], [84, 'LIBRERÍA ONTAÑÓN', 4.8, '#2466a8']]) {
      const p = e.pt(t, 0, .16);
      waterfrontLabel(p[0], p[2], a, 0, FIRST - 1.03 - G(p[0], p[2]), 0, w, .5, text, '#ffffff', 'bold', back)
    }
  }
  return { PM_IN, TOP, facade }
})();

export { plazamayor };
