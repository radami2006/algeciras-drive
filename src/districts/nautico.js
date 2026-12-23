import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, sea, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, rampObstacle, solidCircle, solids } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { T, add, box, cells, cylinder, mesh, pos, quad, scene, tri } from '../scene/world.js';
import { front } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { fanPalm, grove, shrub } from '../scene/vegetation.js';
import { waterfrontLabel, waterfrontLight } from '../scene/waterfront.js';
import { promenadeBays, settleBerth } from '../scene/harbour.js';
import { yardFinish } from './puertovivo.js';
register({ get nautico() { return nautico } });

// Real Club Náutico de Algeciras (RCNA) and the marina of El Saladillo.
//
// Place: OpenStreetMap way 153163184, "Real Club Náutico de Algeciras", on the
// southern shore of the dock, beside the mole; 36 07' 02.6" N 5 26' 18.6" W in
// the listing of the Andalusian tourist board. Plan of the grounds, pontoons,
// fingers and head platforms measured on the PNOA orthophoto (IGN, WMS
// pnoa-ma, consulted December 2026): two-storey white wing, tiled lower wing,
// marquees, 25 m pool, court, two padel courts, sailing school and boat yard.
// Elevations after photographs, looked at only as a reference:
//   andalucia.org/en/algeciras-sports-real-club-nautico-de-algeciras
//   acna-andalucia.es/rcn-algeciras
//   straitmagazine.com/puertos/rcn-algeciras (110 berths, services)
// Approximate: the north and west elevations, every height, interiors, the
// use of each shed, the boats, and which pontoons belong to the club (the two
// easternmost here; the others belong to other clubs). The club's badge and
// burgee are not reproduced: the flags are Spain, Andalusia and a plain one.
const nautico = (() => {
  const WHITE = 0xf0eee6, SHADE = 0xd3d1c8, TILE = 0x7783ab, TILE2 = 0x6b769c, CONCRETE = 0xc3c0b6, GLASS = 0x23363f, FRAME = 0xb9bdba;
  const hash = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
  const rect = (x, z, X, Z) => [x, z, X, z, X, Z, x, Z];
  // A solid whose roof is h above the ground at its first corner.
  const solid = (p, h) => localObstacle(p, 'building', h);
  const low1 = (p, h) => { const o = localObstacle(p, 'wall'); o.height = h; return o };

  // The houses that the generic facade drew on these footprints, and the
  // breakwater of the fishing dock, drawn as a warehouse.
  const old = [[165.7, 1401.4], [150.4, 1397.9], [208.4, 1434.7], [130.7, 1450.6], [289.5, 1213]];
  const gone = new Set(buildings.map(b => b[1]).filter(p => old.some(q => p[0] === q[0] && p[1] === q[1])));
  const others = hub.building;
  hub.building = (h, p, detail, style) => gone.has(p) ? undefined : others(h, p, detail, style);
  // Their garden walls, palms and shrubs go as well: whatever another module
  // drew entirely inside the grounds. The probe draws each piece once.
  const inside = (x, z) => x > 126 && x < 175.5 && z > 1382.6 && z < 1458 || x >= 175.5 && x < 228.5 && z > 1433.4 && z < 1458;
  for (const list of solids.values()) for (let i = list.length - 1; i >= 0; i--) {
    const { p } = list[i];
    if (gone.has(p) || p.every((v, k) => k & 1 || inside(v, p[k + 1]))) list.splice(i, 1)
  }
  const seed = hub.seed;
  if (!pos.length && !hub.fronts.length) for (const k of new Set([126, 200, 228].flatMap(x => [1383, 1440, 1458].map(z => key(x, z))))) {
    const kept = (cells.get(k) || []).filter(piece => {
      try { piece(true) } catch { /* Needs a module that comes later: keep it. */ }
      const all = [pos, hub.fronts];
      const own = all.some(a => a.length) && all.every(a => { for (let i = 0; i < a.length; i += 3) if (!inside(a[i], a[i + 2])) return false; return true });
      if (pos.length) mesh().geometry.dispose();
      hub.flushFronts(new T.Object3D());
      return !own
    });
    if (cells.has(k)) cells.set(k, kept)
  }
  hub.seed = seed;

  // ------------------------------------------------------------- walls --
  // One face of a building between two plan points, seen from the left of the
  // way from a to b turned outwards by (n, m). windows: [from, to, sill, head,
  // panes, kind], from and to in metres along the wall.
  function wall(x, z, X, Z, n, m, H, colour, windows = [], detail = true) {
    const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, light = .84 + .2 * (m * .8 - n * .35);
    const at = (t, y, r = 0) => [x + u * t + n * r, y, z + v * t + m * r];
    const flat = (t, T, y, Y, r, c, f = 1) => quad(at(t, y, r), at(T, y, r), at(T, Y, r), at(t, Y, r), c, light * f);
    flat(0, d, 0, H, 0, colour);
    if (colour === TILE && detail) for (let y = .55; y < H; y += .55) flat(0, d, y, y + .05, .012, TILE2);
    for (const [t, T, y, Y, panes = 1, kind = 'glass'] of windows) {
      flat(t - .07, T + .07, y - .07, Y + .07, .03, kind === 'door' ? 0x9fae9a : FRAME);
      flat(t, T, y, Y, .045, kind === 'shutter' ? 0x3f6d93 : kind === 'door' ? 0x5d7568 : GLASS);
      if (kind === 'shutter') { if (detail) for (let k = y + .3; k < Y; k += .3) flat(t, T, k, k + .04, .06, 0x315977); continue }
      if (!detail) continue;
      for (let i = 1; i < panes; i++) flat(t + (T - t) * i / panes - .035, t + (T - t) * i / panes + .035, y, Y, .06, FRAME);
      // Sky in the upper half of a pane here and there.
      for (let i = 0; i < panes; i++) if (hash(x + i * 3, z + t) < .45) flat(t + (T - t) * (i + .08) / panes, t + (T - t) * (i + .92) / panes, y + (Y - y) * .55, Y - .06, .052, 0x5f7f8c);
      quad(at(t - .1, y - .07, .02), at(T + .1, y - .07, .02), at(T + .1, y - .07, .16), at(t - .1, y - .07, .16), SHADE)
    }
  }
  function volume(x, z, X, Z, H, colour, sides = {}, roof = 0xb6b3aa, detail = true) {
    wall(x, z, X, z, 0, -1, H, colour, sides.n, detail);
    wall(X, z, X, Z, 1, 0, H, colour, sides.e, detail);
    wall(X, Z, x, Z, 0, 1, H, colour, (sides.s || []).map(([a, b, ...r]) => [X - x - b, X - x - a, ...r]), detail);
    wall(x, Z, x, z, -1, 0, H, colour, (sides.w || []).map(([a, b, ...r]) => [Z - z - b, Z - z - a, ...r]), detail);
    quad([x, H, z], [X, H, z], [X, H, Z], [x, H, Z], roof, 1.02);
    // Parapet.
    const w = X - x, d = Z - z, a = (x + X) / 2, b = (z + Z) / 2;
    for (const s of [-1, 1]) {
      box(a, H, b + s * (d / 2 - .12), w + .1, .4, .3, SHADE);
      box(a + s * (w / 2 - .12), H, b, .3, .4, d + .1, SHADE)
    }
  }
  // Tent roof over a rectangle, with a slight curve towards the peak.
  function tent(x, z, X, Z, eave, peak, colour) {
    const a = (x + X) / 2, b = (z + Z) / 2, q = (x0, z0, k) => [a + (x0 - a) * k, 0, b + (z0 - b) * k];
    const c = [[x, z], [X, z], [X, Z], [x, Z]];
    for (let i = 0; i < 4; i++) {
      const [p, r] = [c[i], c[(i + 1) % 4]], f = [.86, .98, 1.08, .94][i], lift = (g, y) => [g[0], y, g[2]], mid = eave + (peak - eave) * .4;
      quad(lift(q(...p, 1), eave), lift(q(...r, 1), eave), lift(q(...r, .42), mid), lift(q(...p, .42), mid), colour, f);
      tri(lift(q(...p, .42), mid), lift(q(...r, .42), mid), [a, peak, b], colour, f * 1.03);
      quad(lift(q(...p, 1), eave - .28), lift(q(...r, 1), eave - .28), lift(q(...r, 1), eave), lift(q(...p, 1), eave), colour, f * .9);
      cylinder(p[0] + (a - p[0]) * .03, p[1] + (b - p[1]) * .03, .01, .07, eave - .1, 0xe8e6de, 6)
    }
  }
  const post = (x, z, h, c = 0xe8e6de, r = .06) => cylinder(x, z, .01, r, h, c, 6);
  // Wooden table and white-framed chairs, as on the terrace.
  function table(x, z, a) {
    localFrame(x, z, a, () => {
      box(0, .7, 0, 1.3, .06, .8, 0xb9824a);
      for (const s of [-1, 1]) {
        box(s * .55, .01, 0, .06, .7, .7, WHITE);
        box(s * .35, .42, s * .8, .5, .05, .46, 0xb9824a);
        box(s * .35, .01, s * .8, .44, .42, .4, 0xe6e4dc);
        box(s * .35, .46, s * 1.02, .5, .42, .05, 0xb9824a)
      }
    })
  }
  function parasol(x, z) {
    post(x, z, 2.35, 0x8b6a45, .05);
    for (let i = 0; i < 9; i++) {
      const p = k => [x + 1.35 * cos(k * 2 * PI / 9), 2, z + 1.35 * sin(k * 2 * PI / 9)];
      tri(p(i), p(i + 1), [x, 2.85, z], 0xb39a68, .8 + .25 * sin(i * .7 + 1));
      const a = p(i), b = p(i + 1);
      quad([a[0], 1.8, a[2]], [b[0], 1.8, b[2]], b, a, 0x9a8456)
    }
  }
  const lounger = (x, z, a) => localFrame(x, z, a, () => {
    box(0, .22, .2, .62, .08, 1.3, WHITE);
    quad([-.31, .3, -.45], [.31, .3, -.45], [.31, .75, -.95], [-.31, .75, -.95], WHITE);
    for (const s of [-1, 1]) box(s * .24, .01, .2, .05, .22, 1.1, 0xcfcdc5)
  });
  // Clipped hedge with the mesh fence behind it.
  function hedge(x, z, X, Z, h = 1.75) {
    const d = hypot(X - x, Z - z), n = max(1, Math.round(d / 2.2)), a = atan2(Z - z, X - x);
    for (let i = 0; i < n; i += 12) {
      const e = min(n, i + 12), p = k => [x + (X - x) * k / n, z + (Z - z) * k / n], m = p((i + e) / 2);
      add(m[0], m[1], detail => {
        for (let k = i; k < e; k++) {
          const q = p(k + .5), r = hash(q[0], q[1]);
          box(q[0], 0, q[1], d / n + .04, h - .08 + r * .1, .86 + r * .12, [0x3d5a2b, 0x456431, 0x375226][floor(r * 2.99)], a);
          if (detail && !low && r > .35) shrub(q[0], h - .75, q[1], .5, .62, false)
        }
      })
    }
    low1([x - sin(a) * .5, z + cos(a) * .5, X - sin(a) * .5, Z + cos(a) * .5, X + sin(a) * .5, Z - cos(a) * .5, x + sin(a) * .5, z - cos(a) * .5], h)
  }
  function meshFence(x, z, X, Z, h = 1.9) {
    const d = hypot(X - x, Z - z), n = max(1, Math.round(d / 2.6)), a = atan2(Z - z, X - x);
    add((x + X) / 2, (z + Z) / 2, () => {
      front([x, .02, z], [X, .02, Z], [X, h, Z], [x, h, z], 64, n, 1, 1);
      for (let i = 0; i <= n; i++) box(x + (X - x) * i / n, .01, z + (Z - z) * i / n, .07, h + .05, .07, 0x2c4436, a)
    });
    low1([x, z, X, Z, X + .08 * sin(a), Z - .08 * cos(a), x + .08 * sin(a), z - .08 * cos(a)], h)
  }

  // --------------------------------------------------------- clubhouse --
  add(142, 1405, detail => {
    // Two-storey wing: narrow windows below, a ribbon above, the restaurant
    // and its terrace towards the dock.
    volume(128.3, 1401.5, 155.8, 1408.3, 7, WHITE, {
      n: [[2, 5.4, .9, 2.5, 3], [22, 26, .1, 2.6, 4], [1.6, 8.6, 4.2, 5.75, 6], [9.6, 18.4, 4.2, 5.75, 7], [19.4, 26, 4.2, 5.75, 5]],
      s: [[1, 7, 1.05, 1.7, 5], [1, 5.4, 4.3, 5.35, 4], [6.2, 8.4, 4.3, 5.35, 2], [17, 21.2, 4.75, 5.45, 3], [21.8, 27, 4.75, 5.45, 4]],
      e: [[1.2, 5.6, 4.2, 5.75, 4]], w: [[1, 5.8, 4.2, 5.75, 4], [1.6, 3, 1, 2.4, 1]]
    }, 0x9b9891, detail);
    if (detail) for (let i = 0; i < 4; i++) { box(139.8 + i * 1.5, 7, 1404.6, 1.1, .85, .9, 0xe2e2dc); box(139.8 + i * 1.5, 7.2, 1404.12, .7, .5, .05, 0x59646a) }
    box(142, 7.05, 1403.4, 23, .1, .16, 0x77746d);
    // Radio masts.
    box(150.3, 7, 1407, .1, 7.5, .1, 0xb9c0c2);
    for (const y of [10, 12.2]) box(150.3, y, 1407, 1.5, .06, .06, 0xb9c0c2);
    // Link and stair block, with a covered upper terrace in a concrete frame.
    volume(145, 1408.3, 155.8, 1411, 3.5, WHITE, { s: [[2, 10, 1.9, 2.6, 5]] }, 0x9b9891, detail);
    volume(139.2, 1408.3, 145, 1420.2, 3.3, WHITE, { w: [[2.4, 5.4, .05, 2.45, 3, 'door'], [7, 11, 1, 1.7, 3]], s: [[.9, 4.6, .9, 2.4, 2]] }, 0xc3bba9, detail);
    box(142.1, 6.15, 1414.25, 5.9, .5, 11.95, CONCRETE);
    box(139.5, 0, 1419, .55, 6.2, 2.4, CONCRETE);
    for (const [x, z] of [[144.7, 1419.9], [144.7, 1414.4], [139.5, 1412.6]]) box(x, 3.3, z, .55, 2.9, .55, CONCRETE);
    for (const y of [3.85, 4.15, 4.45]) box(142.1, y, 1420, 4.7, .05, .05, 0xe9e7df);
    // Porch over the main door.
    box(138, 2.75, 1412.2, 2.6, .22, 4.2, CONCRETE);
    for (const z of [1410.4, 1414]) post(136.9, z, 2.75, CONCRETE, .12);
    // Low wing faced with lilac tile: changing rooms and bar of the pool.
    volume(145, 1413.2, 162.8, 1419.2, 3.95, TILE, {
      s: [[.7, 2.7, 1.85, 2.35, 2], [3.5, 5.3, 1.85, 2.35, 3], [5.7, 8.6, 1.85, 2.35, 4], [8.9, 9.7, 1.95, 2.35, 1], [9.95, 10.7, 1.95, 2.35, 1],
        [11.1, 14.1, 1.85, 2.35, 3], [14.4, 15.5, 1.85, 2.35, 1], [8.9, 9.7, .05, 1.85, 1, 'door'], [9.95, 10.7, .05, 1.85, 1, 'door']],
      e: [[1.2, 3.4, .05, 2.4, 2, 'door']], n: [[2, 10, 1.85, 2.5, 5]]
    }, 0x8e8b84, detail);
    box(154.8, .01, 1420, 2.4, .16, 1.5, 0xa9a69c);
    if (detail) for (const x of [147.9, 150.5, 155, 158.8]) box(x, 2.7, 1419.35, .22, .22, .3, 0xe9e7df);
    // Courtyard awning.
    quad([146, 2.9, 1411], [156, 2.9, 1411], [156, 2.6, 1413], [146, 2.6, 1413], 0xe7e2d3)
  });
  for (const [p, h] of [[rect(128.3, 1401.5, 155.8, 1408.3), 7], [rect(145, 1408.3, 155.8, 1411), 3.5], [rect(139.2, 1408.3, 145, 1420.2), 3.3], [rect(145, 1413.2, 162.8, 1419.2), 3.95]]) solid(p, h);

  // Terraces, marquees and the sheds along the eastern side.
  add(152, 1398, detail => {
    // Green awning on white posts.
    quad([135.6, 2.6, 1396.2], [150, 2.6, 1396.2], [150, 3.3, 1401.4], [135.6, 3.3, 1401.4], 0x4e6b3c, 1);
    quad([135.6, 2.3, 1396.2], [150, 2.3, 1396.2], [150, 2.6, 1396.2], [135.6, 2.6, 1396.2], 0x3f5930, .9);
    for (let i = 0; i <= 5; i++) post(135.8 + i * 2.8, 1396.4, 2.5);
    volume(150.4, 1397, 153.2, 1400.6, 2.6, WHITE, { n: [[.6, 2.2, 1, 1.9, 2]] }, 0x8f8c86, detail);
    // White marquee with four peaks, then the small beige one.
    for (const i of [0, 1]) for (const j of [0, 1]) tent(155.7 + i * 5.1, 1391.5 + j * 5.1, 160.8 + i * 5.1, 1396.6 + j * 5.1, 2.85, 4.7, 0xf6f5f0);
    tent(156.4, 1405.1, 162.2, 1411.7, 2.7, 4.3, 0xd9cfb4);
    // Glazed screen on the windward sides, framed in white.
    for (let i = 0; i < 6; i++) {
      box(155.75 + i * 1.7, .01, 1391.5, .08, 2.6, .08, WHITE);
      box(156.6 + i * 1.7, .01, 1391.5, 1.62, .55, .05, WHITE);
      box(156.6 + i * 1.7, 1.55, 1391.5, 1.62, .06, .05, WHITE)
    }
    if (detail) {
      for (const [x, z, a] of [[137.5, 1398.4, .1], [141, 1398.9, 1.5], [144.6, 1398.3, .1], [148, 1398.8, 1.6], [158, 1394, 0], [162, 1393.8, 1.5], [158.4, 1398.6, 1.6], [163, 1398.8, .1], [158, 1407.4, .1], [160.6, 1409.4, 1.5],
        [136.6, 1393.4, .2], [140.4, 1393.8, 1.4], [152, 1394, .1]]) table(x, z, a)
    }
  });
  for (let i = 0; i <= 5; i++) solidCircle(135.8 + i * 2.8, 1396.4, .08);
  solid(rect(150.4, 1397, 153.2, 1400.6), 2.6);
  low1(rect(155.7, 1391.4, 164.3, 1391.6), 1.5);
  function shed(x, z, X, Z, H, sides, hip = false) {
    add((x + X) / 2, (z + Z) / 2, detail => {
      volume(x, z, X, Z, H, 0xe4e2d9, sides, 0x9fa3a5, detail);
      const a = (x + X) / 2, e = .25, r = H + .95, k = hip ? 2.8 : 0, y = H + .38;
      quad([x - e, y, z - e], [x - e, y, Z + e], [a, r, Z + e - k], [a, r, z - e], 0xa3a8ab, .92);
      quad([X + e, y, z - e], [X + e, y, Z + e], [a, r, Z + e - k], [a, r, z - e], 0xa3a8ab, 1.06);
      tri([x - e, y, Z + e], [X + e, y, Z + e], [a, r, Z + e - k], 0xb4b9bb);
      tri([x - e, y, z - e], [X + e, y, z - e], [a, r, z - e], 0xb4b9bb)
    });
    solid(rect(x, z, X, Z), H + .4)
  }
  shed(166.6, 1394.2, 173.4, 1401.4, 2.7, { w: [[1, 3, .05, 2.2, 2, 'door'], [4, 6.4, 1, 2, 2]], n: [[1.5, 5, 1, 2, 3]] });
  shed(168.1, 1401.7, 173.6, 1422, 2.6, { w: [[1.5, 4.5, 1, 2, 3], [6, 7.6, .05, 2.2, 2, 'door'], [9, 12, 1, 2, 3], [14, 15.6, .05, 2.2, 2, 'door'], [16.6, 19, 1, 2, 2]], s: [[1.6, 4, 1, 2, 2]] }, true);
  shed(167.8, 1379.1, 173.8, 1382.2, 2.5, { n: [[1, 2.6, .05, 2.1, 1, 'shutter'], [3.4, 5, .05, 2.1, 1, 'shutter']] });

  // -------------------------------------------------------------- pool --
  const POOL = [139.9, 1433, 165.7, 1446.8], SMALL = [168.4, 1440, 174.1, 1445.9];
  add(152, 1440, detail => {
    for (const [i, [x, z, X, Z]] of [POOL, SMALL].entries()) {
      const c = 0xefeee8, e = .55;
      quad([x, .05, z], [X, .05, z], [X, .05, Z], [x, .05, Z], 0x3fa9cf, 1.05);
      // Coping, and a darker band where the far wall shows through the water.
      for (const [a, b, A, B] of [[x - e, z - e, X + e, z], [x - e, Z, X + e, Z + e], [x - e, z, x, Z], [X, z, X + e, Z]]) quad([a, .11, b], [A, .11, b], [A, .11, B], [a, .11, B], c, 1.02);
      quad([x, .06, z], [X, .06, z], [X, .06, z + .5], [x, .06, z + .5], 0x2b86ad);
      if (i) continue;
      for (let k = 0; k < 6; k++) quad([x + 2, .07, z + 1.3 + k * 2.25], [X - 2, .07, z + 1.3 + k * 2.25], [X - 2, .07, z + 1.55 + k * 2.25], [x + 2, .07, z + 1.55 + k * 2.25], 0x1f5f86);
      // Ladders and starting blocks.
      for (const [a, b] of [[x + 3, z], [X - 3, z], [x + 3, Z], [X - 3, Z]]) for (const s of [-.28, .28]) box(a + s, .05, b, .05, .95, .5, 0xd9dee0);
      if (detail) for (let k = 0; k < 6; k++) box(x - .9, .02, z + 1.4 + k * 2.25, .6, .55, .55, 0xe9e8e2)
    }
    // Lifeguard's hut, white with a red awning, and life rings on the wall.
    volume(128.2, 1444.2, 131.4, 1449.6, 2.5, WHITE, { e: [[1, 2, .05, 2.1, 1, 'door'], [3, 4.6, 1, 1.9, 2]] }, 0xd2cfc5, detail);
    quad([131.4, 2.5, 1444.2], [131.4, 2.5, 1449.6], [134.6, 2.15, 1449.6], [134.6, 2.15, 1444.2], 0xa8443a, 1.05);
    for (const z of [1444.4, 1449.4]) post(134.4, z, 2.15);
    if (detail) for (const [x, z] of [[131.5, 1444.9], [131.5, 1449.2]]) { cylinder(x, z, 1.2, .05, .8, 0xd8542c, 6); box(x + .03, 1.3, z, .08, .6, .6, 0xd8542c); box(x + .06, 1.45, z, .08, .3, .3, WHITE) }
  });
  solid(rect(128.2, 1444.2, 131.4, 1449.6), 2.5);
  // The water can be swum: roam.js treats a mapped pond the same way.
  for (const p of [POOL, SMALL]) localObstacle(rect(...p), 'water');
  // Straw parasols on the lawns, from the orthophoto.
  const SHADES = [[144.5, 1423.7], [150.1, 1423.3], [144.2, 1428.3], [150, 1428.3], [157.3, 1423.3], [162.6, 1422.8], [157.3, 1428.3], [162.4, 1427.5],
    [141.9, 1451.4], [147.5, 1450.9], [153, 1450.8], [159.1, 1450.6], [165, 1450.6], [138.4, 1454.8], [144.8, 1454.2], [150.7, 1453.9], [156.3, 1453.9], [161.9, 1453.8]];
  add(153, 1452, detail => {
    for (const [i, [x, z]] of SHADES.entries()) {
      parasol(x, z);
      if (detail) { lounger(x - 1.3, z + .2, hash(i) - .5); if (i % 3) lounger(x + 1.2, z + .3, .4 - hash(i, 3)) }
    }
  });
  for (const [x, z] of SHADES) solidCircle(x, z, .06);
  for (const f of [[138.3, 1431.4, 152.6, 1431.4], [155.6, 1431.4, 167, 1431.4], [167, 1431.4, 167, 1447.8], [138.3, 1431.4, 138.3, 1443.8]]) meshFence(...f, 1.05);

  // ------------------------------------------------------------ courts --
  const COURT = [128.4, 1424.7, 138, 1443.9];
  add(133, 1434, () => {
    for (const s of [-1, 1]) {
      const z = 1434.3 + s * 8.9;
      box(133.2, .01, z + s * .5, .16, 3.5, .16, 0x2e4d63);
      box(133.2, 3.1, z, .14, .14, 1.2, 0x2e4d63);
      box(133.2, 2.9, z - s * .55, 1.8, 1.05, .06, WHITE);
      for (let k = 0; k < 8; k++) box(133.2 + .22 * cos(k * PI / 4), 3.03, z - s * .85 + .22 * sin(k * PI / 4), .18, .03, .05, 0xd8542c, k * PI / 4 + PI / 2)
    }
  });
  for (const s of [-1, 1]) solidCircle(133.2, 1434.3 + s * 9.4, .12);
  // Two padel courts: glass at the ends, wire mesh above and along the sides.
  const PADEL = [[177.9, 1437, 187.9, 1456.3], [188.8, 1437, 198.6, 1456.3]];
  for (const [x, z, X, Z] of PADEL) {
    add((x + X) / 2, (z + Z) / 2, () => {
      const steel = 0x27506a, b = (z + Z) / 2;
      for (const e of [z, Z]) {
        for (let i = 0; i <= 5; i++) box(x + (X - x) * i / 5, .01, e, .08, 4, .08, steel);
        for (const y of [2.95, 3.95]) box((x + X) / 2, y, e, X - x, .06, .06, steel);
        front([x, 3, e], [X, 3, e], [X, 3.95, e], [x, 3.95, e], 64, 5, 1, 1);
      }
      for (const e of [x, X]) for (const s of [-1, 1]) {
        const c = s < 0 ? z : Z;
        for (let i = 0; i <= 4; i++) box(e, .01, c - s * i * 2, .08, i > 2 ? 3 : 4, .08, steel);
        front([e, .02, c], [e, .02, c - s * 8], [e, 3, c - s * 8], [e, 3, c], 64, 4, 2, 1)
      }
      for (const e of [x, X]) box(e, .01, b, .1, 1.05, .1, steel);
      front([x, .02, b], [X, .02, b], [X, .92, b], [x, .92, b], 64, 9, 1, 1);
      box((x + X) / 2, .9, b, X - x, .07, .05, WHITE)
    });
    for (const e of [z, Z]) low1(rect(x, e - .05, X, e + .05), 3);
    for (const e of [x, X]) { low1(rect(e - .05, z, e + .05, z + 8), 3); low1(rect(e - .05, Z - 8, e + .05, Z), 3) }
    low1(rect(x, (z + Z) / 2 - .04, X, (z + Z) / 2 + .04), .92)
  }

  // ----------------------------------------------------- sailing school --
  add(205.5, 1444.5, detail => volume(199.9, 1435, 211.1, 1454.1, 4.1, WHITE, {
    e: [[1, 4.4, .05, 3, 1, 'shutter'], [5.4, 8.8, .05, 3, 1, 'shutter'], [9.8, 13.2, .05, 3, 1, 'shutter'], [14.6, 17.6, 1.4, 2.6, 3]],
    n: [[1, 4, 1.5, 2.6, 3], [5, 6.2, .05, 2.2, 1, 'door'], [7.4, 10.2, 1.5, 2.6, 3]], w: [[2, 8, 2.6, 3.2, 5], [11, 17, 2.6, 3.2, 5]]
  }, 0xcbb99c, detail));
  solid(rect(199.9, 1435, 211.1, 1454.1), 4.1);

  // ------------------------------------------------- boats, bow to -z ----
  // Beyond a few hundred metres each boat keeps its hull, cabin and mast.
  let distant = false;
  // Plan stations of a hull: length, breadth at deck, breadth at waterline.
  function shell(L, beam, h, colour, stripe, deck = 0xe9e6dc, sail = false) {
    const S = sail ? [[-.5, .03, .02, 1.12], [-.34, .56, .4, 1.06], [-.12, .92, .76, 1], [.14, 1, .82, .97], [.5, .7, .5, 1]] :
      [[-.5, .05, .02, 1.2], [-.38, .6, .34, 1.12], [-.2, .92, .7, 1.04], [.08, 1, .86, 1], [.5, .94, .84, .97]];
    let last = null;
    if (distant) S.splice(1, 2);
    for (const [v, r, q, y] of S) {
      const w = beam * r / 2, f = beam * q / 2, z = v * L, k = v < -.3 ? z + L * .05 : z;
      const p = [[-w, h * y, z], [-(w * .6 + f * .4), h * .42, (z + k) / 2], [-f, .06, k], [-f * .8, -.4, k], [f * .8, -.4, k], [f, .06, k], [w * .6 + f * .4, h * .42, (z + k) / 2], [w, h * y, z]];
      if (last) {
        for (const j of [0, 1, 2, 4, 5, 6]) quad(last[j], p[j], p[j + 1], last[j + 1], j === 2 || j === 4 ? stripe : colour, j < 3 ? .86 : .97);
        quad(last[0], p[0], p[7], last[7], deck, 1.05)
      }
      last = p
    }
    quad(last[0], last[7], last[6], last[1], colour, .92);
    quad(last[1], last[6], last[5], last[2], colour, .84)
  }
  const outboard = (z, x = 0) => {
    if (distant) return;
    box(x, .55, z, .4, .8, .5, 0x22282b);
    box(x, -.4, z + .1, .16, 1, .28, 0x2c3336)
  };
  const MODELS = [
    // Pilothouse boat for a day's fishing: the most usual one here.
    { l: 6.9, w: 2.5, share: .3, draw() {
      shell(6.8, 2.5, .95, 0xf4f3ee, 0x27506a);
      box(0, .5, 1.9, 1.9, .5, 2.2, 0xcfd2cc);
      box(0, .95, -.55, 1.65, .55, 2, 0xf4f3ee);
      box(0, 1.5, -.45, 1.6, .72, 1.75, 0x22363f);
      box(0, 2.22, -.35, 1.75, .1, 2.3, 0xf4f3ee);
      if (!low) { for (const s of [-1, 1]) for (const z of [-1.3, -.45, .4]) box(s * .79, 1.5, z, .07, .74, .09, 0xf4f3ee); for (const s of [-1, 1]) box(s * .5, 1.35, -2.1, .04, .04, 1.9, 0xd4dadb); box(.4, 2.3, .3, .03, 1.5, .03, 0xe8e6de) }
      outboard(3.5)
    } },
    // Open launch with a console.
    { l: 5.8, w: 2.2, share: .2, draw() {
      shell(5.7, 2.2, .75, 0xf4f3ee, 0x8d2f28, 0xd9d6cb);
      box(0, .5, .9, 1.6, .32, 3, 0xb9b4a4);
      box(.2, .75, .3, .8, .55, .55, 0xf0eee6);
      quad([-.25, 1.3, .1], [.65, 1.3, .1], [.55, 1.75, .35], [-.15, 1.75, .35], 0x4c6b77);
      box(0, .75, 1.7, 1.4, .4, .5, 0x2f5878);
      if (!low) for (const s of [-1, 1]) box(s * .6, 1.05, -1.7, .04, .04, 1.4, 0xd4dadb);
      outboard(3)
    } },
    // The same size under a blue cover.
    { l: 6.2, w: 2.3, share: .14, draw() {
      shell(6.1, 2.3, .8, 0xefeee8, 0x27506a);
      const q = [[-2.2, .2, .86], [-.6, .95, 1.55], [1, 1.05, 1.3], [2.7, 1, .95]];
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const [z, w, y] = q[i], [Z, W, Y] = q[i + 1];
        quad([s * w, .78, z], [s * W, .78, Z], [0, Y, Z], [0, y, z], 0x2b5f94, s > 0 ? 1.05 : .85)
      }
      outboard(3.2)
    } },
    // Sloop with its mainsail under a cover.
    { l: 9.8, w: 3.1, share: .16, sail: true, draw() {
      shell(9.8, 3.1, 1.15, 0xf6f5f0, 0x8d2f28, 0xd8d2c0, true);
      sloop(9.8, 12.6, 0x27508a)
    } },
    // A bigger one, dark blue.
    { l: 11.8, w: 3.5, share: .08, sail: true, draw() {
      shell(11.8, 3.5, 1.3, 0x27405c, 0xb9382e, 0xd8d2c0, true);
      sloop(11.8, 15.4, 0xe9e6dc)
    } },
    // Motor yacht with a flying bridge.
    { l: 11.6, w: 3.7, share: .07, draw() {
      shell(11.6, 3.7, 1.55, 0xf7f6f2, 0x24333c);
      box(0, 1.55, .4, 3, 1, 5.6, 0xf7f6f2);
      box(0, 1.95, .3, 3.06, .55, 4.9, 0x1d3038);
      quad([-1.5, 1.6, -2.4], [1.5, 1.6, -2.4], [1.3, 2.55, -1.5], [-1.3, 2.55, -1.5], 0x1d3038);
      box(0, 2.55, .9, 3.1, .16, 5.6, 0xf7f6f2);
      box(0, 2.7, .6, 2.5, .5, 2.8, 0xf0eee6);
      quad([-1.1, 3.2, -.75], [1.1, 3.2, -.75], [1, 3.6, -.45], [-1, 3.6, -.45], 0x46626e);
      for (const s of [-1, 1]) box(s * 1.35, 2.7, 2.5, .16, 1.5, .5, 0xf7f6f2);
      box(0, 4.15, 2.5, 2.86, .16, .7, 0xf7f6f2);
      box(0, .6, 5.95, 2.9, .12, .9, 0xb98d5c);
      if (!low) for (const s of [-1, 1]) box(s * 1.35, 2.1, -3.4, .04, .05, 3, 0xd4dadb)
    } },
    // Wooden launch of the local kind.
    { l: 5.6, w: 2.1, share: .05, draw() {
      shell(5.6, 2.1, .85, 0x2f6f88, 0xb9382e, 0xb98d5c);
      box(0, .86, 0, 2.02, .1, 5, 0xe9e6dc);
      box(0, .9, .3, 1.1, .7, 1.1, 0xf0eee6);
      box(0, 1.6, .3, 1.3, .08, 1.4, 0x2f6f88);
      cylinder(0, -1.2, .9, .05, 2.6, 0xb98d5c, 5)
    } }
  ];
  function sloop(L, mast, cover) {
    const z = -L * .1;
    box(0, 1.1, -L * .06, L * .17, .42, L * .34, 0xf6f5f0);
    box(0, 1.24, -L * .06, L * .172, .17, L * .28, 0x26363e);
    box(0, .95, L * .28, L * .19, .22, L * .27, 0xb98d5c);
    // Spray hood, wheel, mast, boom and the furled headsail.
    quad([-L * .09, 1.2, L * .15], [L * .09, 1.2, L * .15], [L * .08, 1.95, L * .1], [-L * .08, 1.95, L * .1], cover, .8);
    quad([-L * .08, 1.95, L * .1], [L * .08, 1.95, L * .1], [L * .09, 1.35, -.02 * L], [-L * .09, 1.35, -.02 * L], cover);
    cylinder(0, z, 1.1, .085, mast, 0xdfe3e4, 6);
    box(0, 2.2, L * .1, .3, .34, L * .4, cover);
    const line = (a, b, r, c) => { const w = r / 2; quad([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], c); quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], c) };
    line([0, 1.3, -L * .47], [0, mast * .93, z - .2], .17, 0xeceae2);
    line([0, 1.2, L * .49], [0, mast + 1, z], .035, 0x9aa3a6);
    if (low) return;
    for (const s of [-1, 1]) {
      line([s * L * .15, 1.15, z + .2], [s * L * .055, mast * .55, z], .035, 0x9aa3a6);
      line([s * L * .055, mast * .55, z], [0, mast + .9, z], .035, 0x9aa3a6);
      box(s * L * .15, 1.65, 0, .03, .03, L * .74, 0xd4dadb)
    }
    box(0, mast * .55, z, L * .12, .05, .09, 0xdfe3e4)
  }

  // --------------------------------------------------------- pontoons ----
  // Shore end, head, breadth of the head platform, fingers, share of berths
  // taken, share of sailing boats and width of the access.
  const PIERS = [
    // Northern and western sides: one platform, boats moored by the bow.
    [14.5, 964, 16.6, 1059.6, 13, 0, .93, .06], [46.8, 964, 49.1, 1055.6, 0, 0, .95, .04], [78.7, 964, 81, 1055.6, 0, 0, .95, .04], [110.1, 964, 112.8, 1055.6, 0, 0, .95, .08],
    [140.9, 964, 142.7, 1055, 0, 0, .9, .04], [174.4, 963.6, 176.5, 1051.5, 0, 0, .95, .04], [211.6, 963.2, 213.3, 1038, 0, 0, .9, .08],
    [-138.6, 996.4, -25, 991.6, 13, 0, .92, .04], [-137.2, 1028, -21.5, 1024, 14, 0, .92, .06], [-135.8, 1059.6, -21, 1055.6, 14, 0, .92, .1], [-134, 1104, 1, 1098.6, 16, 0, .88, .5],
    // Southern shore, with fingers. The last two are the club's.
    [-104.9, 1296, -107, 1234.5, 13.7, 7, .92, .03], [-80.7, 1306.6, -83.6, 1221.7, 13.7, 7, .9, .05], [-56.8, 1317, -60.2, 1220.6, 14, 7, .94, .05], [-27.8, 1329.3, -31.4, 1219.6, 17.9, 7, .93, .12],
    [8.5, 1344.4, 4, 1218, 17.5, 7, .93, .45], [46.3, 1360, 40.5, 1216.5, 18.4, 8, .62, .5]
  ];
  const ON = .62, decks = MODELS.map(() => []), WOOD = 0xb39b7c, EDGE = 0xd9d6cb;
  const T4 = (x, z, a, u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
  const plate = (x, z, a, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => T4(x, z, a, u, v));
  let berths = 0, basin = 0;
  function moor(model, x, z, a) {
    const m = MODELS[model], grown = .93 + .14 * hash(x, z);
    decks[model].push([x, z, a, grown, basin]);
    berths++;
    const l = m.l * grown / 2, w = m.w * grown / 2;
    const p = [[0, -l], [w * .85, -l * .45], [w, l], [-w, l], [-w * .85, -l * .45]].flatMap(([u, v]) => T4(x, z, a, u, v));
    localObstacle(p, 'building', 1.05 - elevation(p[0], p[1]))
  }
  PIERS.forEach(([x, z, X, Z, head, fingers, taken, sails], index) => {
    const L = hypot(X - x, Z - z), a = atan2(-(X - x), Z - z), gang = fingers ? 11 : 8.5, half = fingers ? 1.15 : 1, club = index > PIERS.length - 3;
    basin = index < 7 ? 0 : index < 11 ? 1 : 2;
    const ground = elevation(x, z);
    // Local v runs from the shore to the head.
    localFrame(x, z, a, () => {
      // Hinged gangway with handrails.
      const g0 = ground + .06, slope = t => g0 + (ON - g0) * t;
      quad([-.75, g0, 0], [.75, g0, 0], [.75, ON + .04, gang], [-.75, ON + .04, gang], 0x9ba0a0);
      quad([-.75, g0 - .2, 0], [.75, g0 - .2, 0], [.75, ON - .16, gang], [-.75, ON - .16, gang], 0x6d7476);
      for (const s of [-.78, .78]) {
        quad([s, g0 - .2, 0], [s, g0 + .1, 0], [s, ON + .14, gang], [s, ON - .16, gang], 0xc3c8c8);
        for (const y of low ? [1.02] : [.55, 1.02]) quad([s, g0 + y, 0], [s, g0 + y + .06, 0], [s, ON + y + .06, gang], [s, ON + y, gang], 0xd9dddc);
        for (let i = 0; i <= 5; i++) box(s, slope(i / 5), gang * i / 5, .05, 1.05, .05, 0xd9dddc)
      }
      // Floating platform: concrete edge, boards, floats below.
      box(0, .18, (gang + L) / 2, half * 2, ON - .2, L - gang, EDGE);
      quad([-half + .2, ON + .005, gang + .1], [half - .2, ON + .005, gang + .1], [half - .2, ON + .005, L - .1], [-half + .2, ON + .005, L - .1], WOOD);
      if (!low) for (let v = gang + 8; v < L - 3; v += 12) quad([-half + .2, ON + .01, v], [half - .2, ON + .01, v], [half - .2, ON + .01, v + .1], [-half + .2, ON + .01, v + .1], 0x8c7a62);
      if (head) {
        box(0, .18, L + .9, head, ON - .2, 2.2, EDGE);
        quad([-head / 2 + .2, ON + .005, L], [head / 2 - .2, ON + .005, L], [head / 2 - .2, ON + .005, L + 1.8], [-head / 2 + .2, ON + .005, L + 1.8], WOOD);
        for (const s of [-1, 1]) cylinder(s * (head / 2 - .5), L + .9, ON, .09, 1.1, 0xc33a2c, 6)
      }
      // Water and power pedestals with a light, mooring cleats, life rings.
      for (let v = gang + 4, i = 0; v < L - 2; v += low ? 18 : 9, i++) {
        box((i % 2 ? 1 : -1) * (half - .22), ON, v, .24, 1, .24, club ? 0x2f5f94 : 0xe7e5dc);
        box((i % 2 ? 1 : -1) * (half - .22), ON + 1, v, .26, .14, .26, 0xf3e2a8);
        if (low) continue;
        for (const s of [-1, 1]) { box(s * (half - .1), ON, v + 2.2, .12, .09, .34, 0x3a4246); box(s * (half - .1), ON, v - 2.2, .12, .09, .34, 0x3a4246) }
        if (i % 4 === 1) { box(0, ON, v + 1, .06, 1.3, .06, 0xe7e5dc); box(0, ON + .75, v + 1, .5, .5, .1, 0xd8542c) }
      }
      // Gate at the head of the gangway: open by day.
      const y = ground;
      for (const s of [-1, 1]) { box(s * 1.05, y - .3, -.6, .16, 2.8, .16, 0x35536b); box(s * 1.75, y, -.6, 1.3, 1.9, .06, 0x5f7a8c) }
      box(0, y + 2.4, -.6, 2.3, .3, .14, 0x35536b);
      box(1.02, y + .1, -1.35, .07, 2.1, 1.4, 0x6f8898)
    });
    // Solid underfoot, like the quays: a gangway in short steps, then decks.
    const deck = (p, y) => { floorObstacle(p, y).fill = true };
    for (let v = 0; v < gang; v += .5) deck(plate(x, z, a, -.8, .8, v, v + .52), ground + .06 + (ON - ground - .06) * min(1, (v + .25) / gang));
    // The gate lets people through, not cars.
    for (const s of [-1, 1]) low1(plate(x, z, a, min(s * .98, s * 2.4), max(s * .98, s * 2.4), -.7, -.5), 1.9);
    for (let v = gang; v < L; v += 30) deck(plate(x, z, a, -half, half, v, min(L, v + 30)), ON);
    if (head) deck(plate(x, z, a, -head / 2, head / 2, L - .2, L + 2), ON);
    // Boats along both sides, two to each bay between fingers.
    for (const side of [-1, 1]) {
      let v = gang + 2.2, n = 0;
      while (v < L - 2.4) {
        const r = hash(v + index * 7.3, side * 3 + x), sail = r < sails, pickOf = hash(x + side, v * 1.7);
        let model;
        // The bigger boats lie towards the head.
        const far = (v - gang) / (L - gang);
        if (sail) model = far > .45 && pickOf < .35 ? 4 : 3;
        else if (far > .6 && pickOf < .16) model = 5;
        else model = pickOf < .45 ? 0 : pickOf < .7 ? 1 : pickOf < .93 ? 2 : 6;
        const m = MODELS[model], room = m.w + .55;
        if (v + room > L - 1) break;
        const at = v + room / 2, reach = half + .5 + m.l * .52;
        if (hash(v * 3.1, x + side * 5) < taken * (lite ? .5 : 1)) {
          const [bx, bz] = T4(x, z, a, side * reach, at);
          // Bow in or stern to the pontoon.
          moor(model, bx, bz, a + side * (hash(at, x) < .7 ? 1 : -1) * PI / 2)
        }
        v += room;
        if (fingers && n++ % 2) {
          const f = T4(x, z, a, side * (half + fingers / 2), v + .3);
          localFrame(f[0], f[1], a, () => { box(0, .2, 0, fingers, ON - .24, .55, EDGE); if (!low) box(side * (fingers / 2 - .3), ON - .04, 0, .1, .5, .1, 0xd9dddc) });
          deck(plate(x, z, a, ...(side > 0 ? [half, half + fingers] : [-half - fingers, -half]), v, v + .6), ON - .04);
          v += .7
        }
      }
    }
    // A visitor lies along the head platform.
    if (head && hash(index, 9) < .75) {
      const model = index % 3 === 1 ? 5 : index % 2 ? 4 : 3, c = T4(x, z, a, 0, L + 2.4 + MODELS[model].w / 2);
      moor(model, c[0], c[1], a + (index % 2 ? 1 : -1) * PI / 2)
    }
  });
  // Yachts alongside the mole, as in the orthophoto.
  for (const [m, x, z, a] of [[5, 168.8, 1296.5, .02], [0, 169.9, 1316, .03], [4, 167.4, 1250, .02], [3, 166.8, 1237, PI]]) moor(m, x, z, a);

  // The rescue launch, orange with a white deckhouse.
  localFrame(168.6, 1338, .03, () => {
    shell(20.5, 4.6, 1.9, 0xe2592a, 0x24333c, 0xc9502a);
    box(0, 1.9, .6, 3.4, 1.5, 7, 0xe2592a);
    box(0, 3.4, -.6, 3, 1.4, 3.8, 0xe8e6de);
    box(0, 3.7, -.6, 3.06, .8, 3.86, 0x1d3038);
    box(0, 4.8, -.4, 3.3, .14, 4.2, 0xe2592a);
    for (const s of [-1, 1]) box(s * 2.15, 1.35, 0, .3, .3, 15, 0x23292c);
    cylinder(0, .6, 4.9, .09, 3.2, 0xe8e6de, 6);
    box(0, 6.6, .6, 1.8, .14, .5, 0xe8e6de);
    box(0, 1.9, 6.6, 2.4, .5, 3, 0x3a4246)
  });
  solid(plate(168.6, 1338, .03, -2.2, 2.2, -8, 10), 1.95 - elevation(...T4(168.6, 1338, .03, -2.2, -8)));
  settleBerth();

  // --------------------------------------------------- boats on the hard --
  const cradle = (x, z, a, l) => localFrame(x, z, a, () => {
    for (const v of [-l * .22, l * .24]) {
      box(0, .02, v, 2.6, .14, .16, 0x3f6d93);
      for (const s of [-1, 1]) { box(s * 1.2, .02, v, .1, 1.55, .1, 0x3f6d93); quad([s * 1.2, 1.5, v - .1], [s * 1.2, 1.5, v + .1], [s * .8, 1.75, v + .1], [s * .8, 1.75, v - .1], 0x8c7a62) }
    }
    box(0, .05, 0, .14, .1, l * .6, 0x3f6d93);
    for (const v of [-l * .24, 0, l * .22]) box(0, .14, v, .5, .62, .3, 0x9a7a4c)
  });
  const lift = (model, x, z, a, y) => localFrame(x, z, a, () => {
    const start = hub.pos.length;
    MODELS[model].draw();
    for (let i = start + 1; i < hub.pos.length; i += 3) hub.pos[i] += y
  });
  function optimist(x, z, a, sail) {
    localFrame(x, z, a, () => {
      const c = [[-.45, -1.1], [.45, -1.1], [.56, .3], [.5, 1.15], [-.5, 1.15], [-.56, .3]], y = .42, Y = .82;
      for (let i = 0; i < 6; i++) { const [p, q] = [c[i], c[(i + 1) % 6]]; quad([p[0] * .8, y, p[1] * .92], [q[0] * .8, y, q[1] * .92], [q[0], Y, q[1]], [p[0], Y, p[1]], 0xf4f3ee, .8 + .05 * i) }
      quad([-.45, .6, -1.05], [.45, .6, -1.05], [.5, .6, 1.1], [-.5, .6, 1.1], 0xc9ccc6);
      box(0, .12, .3, 1.1, .08, .08, 0x9aa3a6);
      for (const s of [-1, 1]) box(s * .6, .04, .3, .12, .36, .36, 0xb9382e);
      if (!sail) return;
      box(0, .6, -.75, .05, 2.4, .05, 0xd9dddc);
      quad([0, 1, -.72], [.25, 1, 1.05], [.2, 3.1, .75], [0, 2.7, -.7], 0xf7f6f2, 1.05);
      box(.08, 1.9, .1, .03, .3, .7, 0xd8542c)
    })
  }
  const HARD = [[3, 215.4, 1452, .1, 1.05], [0, 219.6, 1452.8, -.08, .8], [6, 223.4, 1453, .15, .75], [2, 224.4, 1436.4, 1.5, .8]];
  add(219, 1446, detail => {
    for (const [m, x, z, a, y] of HARD) { cradle(x, z, a, MODELS[m].l); lift(m, x, z, a, y) }
    for (let i = 0; i < 9; i++) optimist(213.6 + (i % 3) * 2.3, 1436 + floor(i / 3) * 3.1, .06 * (i % 4), detail && i % 4 === 1);
    // Rack for boards and spars against the southern fence.
    if (detail) for (const x of [221.6, 224, 226]) { box(x, .02, 1444.4, .08, 2, .08, 0x5f7a8c); for (let k = 0; k < 3; k++) box(x, .5 + k * .6, 1444.4, .08, .06, 1.2, 0x5f7a8c) }
    if (detail) for (let k = 0; k < 3; k++) box(223.8, .58 + k * .6, 1444.3 + k * .1, 5.2, .1, .6, [0xf0eee6, 0xe9c558, 0x7fb0bd][k])
  });
  for (const [m, x, z, a] of HARD) solid(plate(x, z, a, -MODELS[m].w / 2, MODELS[m].w / 2, -MODELS[m].l / 2, MODELS[m].l / 2), 2.3);
  low1(rect(212.8, 1434.8, 219, 1443.4), .8);
  low1(rect(221.2, 1443.8, 226.4, 1445), 2);
  // An Optimist as an ornament on the front lawn.
  add(163.9, 1386.4, () => { optimist(163.9, 1386.4, .4, true); cylinder(163.9, 1386.4, .01, 1.6, .18, 0xd6d1c2, 10) });

  // One draw call per model and basin, with a plainer set for the distance.
  const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), tint = new T.Color();
  const CENTRES = [[113, 1010], [-70, 1048], [20, 1280]], near = CENTRES.map(() => new T.Group()), far = CENTRES.map(() => new T.Group());
  CENTRES.forEach(([x, z], i) => {
    const lod = new T.LOD();
    lod.position.set(x, 0, z);
    for (const group of [near[i], far[i]]) group.position.set(-x, 0, -z);
    lod.addLevel(near[i], 0);
    lod.addLevel(far[i], lite ? 200 : 380);
    scene.add(lod)
  });
  const PLAIN = [
    [6.8, 2.5, .95, 0xf4f3ee, 0x27506a, () => box(0, .95, -.45, 1.65, 1.35, 2, 0x8b9698)],
    [5.7, 2.2, .75, 0xf4f3ee, 0x8d2f28, () => box(.2, .75, .5, .9, .8, 1.4, 0x9ba2a0)],
    [6.1, 2.3, .8, 0xefeee8, 0x27506a, () => box(0, .8, .4, 1.5, .55, 4.2, 0x2b5f94)],
    [9.8, 3.1, 1.15, 0xf6f5f0, 0x8d2f28, () => { box(0, 1.1, -.6, 1.7, .45, 3.3, 0xf6f5f0); box(0, 2.2, 1, .3, .34, 3.9, 0x27508a); cylinder(0, -1, 1.1, .09, 12.6, 0xdfe3e4, 4) }],
    [11.8, 3.5, 1.3, 0x27405c, 0xb9382e, () => { box(0, 1.1, -.7, 2, .6, 4, 0xf6f5f0); box(0, 2.2, 1.2, .3, .34, 4.7, 0xe9e6dc); cylinder(0, -1.2, 1.1, .09, 15.4, 0xdfe3e4, 4) }],
    [11.6, 3.7, 1.55, 0xf7f6f2, 0x24333c, () => { box(0, 1.55, .4, 3, 1, 5.6, 0x9aa5a8); box(0, 2.55, .9, 3.1, .3, 5.6, 0xf7f6f2); box(0, 2.85, .6, 2.5, .5, 2.8, 0xf0eee6) }],
    [5.6, 2.1, .85, 0x2f6f88, 0xb9382e, () => box(0, .9, .3, 1.1, .8, 1.1, 0xf0eee6)]
  ];
  MODELS.forEach((m, i) => {
    m.draw();
    const full = mesh(yardFinish).geometry;
    distant = true;
    shell(...PLAIN[i].slice(0, 5), 0xe0dccf, !!m.sail);
    PLAIN[i][5]();
    distant = false;
    const plain = mesh(yardFinish).geometry;
    for (let b = 0; b < CENTRES.length; b++) {
      const list = decks[i].filter(q => q[4] === b);
      if (list.length) for (const [g, group] of [[full, near[b]], [plain, far[b]]]) {
        const fleet = new T.InstancedMesh(g, yardFinish, list.length);
        list.forEach(([x, z, a, k], n) => {
          fleet.setMatrixAt(n, M.compose(new T.Vector3(x, hash(z, x) * .05, z), Q.setFromAxisAngle(UP, -a), new T.Vector3(k, k, k)));
          const s = .9 + .1 * hash(x, z * 3);
          fleet.setColorAt(n, tint.setRGB(s, s * (.98 + .02 * hash(z)), s * (.94 + .06 * hash(x))))
        });
        fleet.computeBoundingSphere();
        fleet.layers.enable(1);
        group.add(fleet)
      }
    }
  });

  // --------------------------------------------- enclosure and planting --
  hedge(133.5, 1383.2, 174.6, 1383.2);
  hedge(126.4, 1384.6, 126.9, 1409);
  hedge(127.3, 1417.4, 128, 1457.6);
  hedge(128, 1457.6, 177.4, 1457.6);
  hedge(174.8, 1383.2, 175.6, 1427);
  hedge(175.8, 1430.6, 175.9, 1435, 1.5);
  meshFence(176.6, 1435.1, 211.4, 1434.2);
  meshFence(211.4, 1433.4, 227.2, 1432.8);
  meshFence(227.2, 1432.8, 227.6, 1441.4);
  meshFence(227.7, 1447.4, 228, 1457.4);
  meshFence(228, 1457.4, 177.4, 1457.6);
  meshFence(126.4, 1384.6, 133.5, 1383.2);
  // Main gate on the street, with the name of the club on the wall beside it.
  const GATE = [126.9, 1409, 127.3, 1417.4];
  add(127, 1413, () => {
    for (const z of [1409.2, 1417.2]) { box(127, 0, z, .7, 2.3, .7, WHITE); box(127, 2.3, z, .9, .12, .9, SHADE) }
    // Sliding gate, drawn open behind the hedge.
    for (const y of [.25, 1.75]) box(128.1, y, 1421, .07, .08, 6.6, 0x2c4436);
    for (let i = 0; i <= 13; i++) box(128.1, .25, 1417.8 + i * .5, .05, 1.55, .05, 0x2c4436);
    // Porter's intercom and a barrier raised beside the lane.
    box(128.6, 0, 1409.9, .3, 1.25, .3, 0x5f7a8c);
    box(128.4, 0, 1416.7, .35, 1.05, .35, 0xd9a427);
    box(128.4, 1, 1416.7, .1, 4.6, .1, 0xf0eee6)
  });
  solid(rect(126.65, 1408.85, 127.35, 1409.55), 2.3);
  solid(rect(126.65, 1416.85, 127.35, 1417.55), 2.3);
  low1(rect(128, 1417.6, 128.2, 1424.4), 1.8);
  const NAME = 'REAL CLUB NÁUTICO DE ALGECIRAS';
  // Labels need the height of the ground under them, already in place here.
  waterfrontLabel(142, 1401.5, PI, 0, 6.42, .1, 15.5, .72, NAME, '#1d3f66');
  waterfrontLabel(128.3, 1404.9, PI / 2, 0, 6.35, .1, 6.3, .5, 'REAL CLUB NÁUTICO', '#1d3f66');
  waterfrontLabel(139.2, 1412.2, PI / 2, 0, 3.17, 2.4, 1.6, .36, 'RCNA', '#1d3f66');
  waterfrontLabel(211.1, 1452.1, -PI / 2, 0, 3.3, .1, 3.6, .5, 'ESCUELA DE VELA', '#1d3f66');

  // Flags beside the northern lawn.
  add(168, 1388, () => {
    [[0xb5272d, 0xe9b92c, 0xb5272d], [0x2c7a4b, 0xf4f3ee, 0x2c7a4b], [0x2b5f94, 0xf4f3ee, 0x2b5f94]].forEach((c, i) => {
      const x = 166.6 + i * 2.6, z = 1386.2, h = i ? 8.4 : 9.6;
      cylinder(x, z, .01, .07, h, 0xe8e6de, 7);
      cylinder(x, z, .01, .35, .2, 0xbab7ac, 8);
      const p = (t, k) => [x + .08 + 1.75 * t, h - .15 - 1.15 * k, z + .22 * sin(t * 5.5 + i) * t];
      for (let k = 0; k < 3; k++) for (let t = 0; t < 5; t++) {
        const s = i ? [0, 1 / 3, 2 / 3, 1] : [0, .25, .75, 1];
        quad(p(t / 5, s[k]), p((t + 1) / 5, s[k]), p((t + 1) / 5, s[k + 1]), p(t / 5, s[k + 1]), c[k], .9 + .16 * cos(t * 1.3 + i))
      }
    })
  });
  for (let i = 0; i < 3; i++) solidCircle(166.6 + i * 2.6, 1386.2, .09);

  // Washingtonias and plane trees of the front garden.
  const PALMS = [[138, 1389, 8.2], [145.8, 1387.6, 9], [148, 1388.8, 7.6], [151.2, 1386.8, 8.8], [153.4, 1390, 7.4]];
  const TREES = [[129.2, 1391, 0], [132, 1387, 1], [135.4, 1388.2, 0], [141.6, 1385.6, 1], [130.6, 1396.8, 1], [134.4, 1415.6, 1], [135.6, 1420.4, 1], [172, 1430, 1]];
  for (const [x, z, h] of PALMS) { add(x, z, () => fanPalm(x, z, h, x * 1.7, 1.05)); solidCircle(x, z, .26) }
  for (const [x, z, small] of TREES) { add(x, z, detail => grove(x, z, !!small, 0, detail)); solidCircle(x, z, .28) }

  // ---------------------------------------------- mole, shore and dike --
  function parapet(points, h, w, c, type = 'wall') {
    for (let i = 0; i + 3 < points.length; i += 2) {
      const [x, z, X, Z] = points.slice(i, i + 4), d = hypot(X - x, Z - z), a = atan2(Z - z, X - x), n = max(1, Math.round(d / 40));
      for (let k = 0; k < n; k++) {
        const t = (k + .5) / n, m = [x + (X - x) * t, z + (Z - z) * t];
        add(m[0], m[1], () => {
          for (let j = 0; j < 4; j++) {
            const q = t + ((j + .5) / 4 - .5) / n, b = [x + (X - x) * q, z + (Z - z) * q], up = elevation(...b) - elevation(...m);
            box(b[0], up - .3, b[1], d / n / 4 + .02, h + .3, w, c, a);
            box(b[0], up + h, b[1], d / n / 4 + .02, .1, w + .14, 0xc3c0b6, a)
          }
        })
      }
      const u = -sin(a) * w / 2, v = cos(a) * w / 2;
      const o = localObstacle([x - u, z - v, X - u, Z - v, X + u, Z + v, x + u, z + v], type);
      o.height = h
    }
  }
  // Wall between the roadway of the mole and its rocks.
  parapet([181.6, 1222, 185.6, 1300, 187.6, 1412], 1.15, .5, 0xaeaba0);
  // Crown wall of the breakwater that shelters the dock.
  parapet([304.5, 1218.5, 455, 1045.8], 1.5, .8, 0xaeaba0);
  // Edge of the plots behind the parking bays, with openings.
  for (const [x, z, a, n] of promenadeBays) for (let k = x < -100 ? 3 : 0; k < n; k += 12) {
    const e = min(n, k + 11), at = t => [x + cos(a) * t * 2.6 - sin(a) * 7.9, z + sin(a) * t * 2.6 + cos(a) * 7.9];
    parapet([...at(k), ...at(e)], .55, .3, 0xb4b1a6)
  }
  // Low black bollards and lamps along the promenade.
  const SHORE = [];
  for (let i = 323; i <= 327; i++) SHORE.push([sea[2 * i], sea[2 * i + 1]]);
  SHORE.reverse();
  for (let i = 0; i < 4; i++) {
    const [x, z] = SHORE[i], [X, Z] = SHORE[i + 1], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    for (let t = 4; t < d - 2; t += 24) {
      const ax = x + u * t - v * 1.1, az = z + v * t + u * 1.1;
      add(ax, az, detail => {
        waterfrontLight(ax, az, 6.2);
        if (detail) for (let k = 1; k < 5 && t + k * 5 < d - 1; k++) {
          const bx = ax + u * k * 5 + v * .4, bz = az + v * k * 5 - u * .4, up = elevation(bx, bz) - elevation(ax, az);
          cylinder(bx, bz, up - .1, .14, .52, 0x24282b, 6);
          cylinder(bx, bz, up + .38, .2, .1, 0x24282b, 6)
        }
      });
      solidCircle(ax, az, .1)
    }
  }
  // Harbour office of the mole head.
  add(181, 1217.6, detail => volume(176.8, 1215.4, 185.2, 1219.8, 2.9, WHITE, { s: [[1, 3.4, 1, 2.1, 2], [4.6, 5.8, .05, 2.2, 1, 'door']], n: [[1, 7.4, 1, 2.1, 5]] }, 0xe3e1d8, detail));
  solid(rect(176.8, 1215.4, 185.2, 1219.8), 2.9);
  // Slipway of the outer basin, where the school launches its dinghies.
  localFrame(222.5, 1418.2, 0, () => {
    const y = elevation(222.5, 1424) + .05;
    quad([-8.5, y, 0], [8.5, y, 0], [8.5, -.9, -17.5], [-8.5, -.9, -17.5], 0xb7b3a7);
    for (let i = 1; i < 10; i++) { const t = i / 10; quad([-8.3, y - (y + .9) * t + .02, -17.5 * t], [8.3, y - (y + .9) * t + .02, -17.5 * t], [8.3, y - (y + .9) * (t + .008) + .02, -17.5 * (t + .008)], [-8.3, y - (y + .9) * (t + .008) + .02, -17.5 * (t + .008)], 0x8f8b80) }
    for (const s of [-1, 1]) { quad([s * 8.5, y, 0], [s * 8.5, -.9, -17.5], [s * 8.5, -2.4, -17.5], [s * 8.5, -2.4, 0], 0x8f8b80); box(s * 8.5, y - 3.2, 0, .5, 3.4, .5, 0x9b978b) }
  });
  settleBerth();
  rampObstacle(rect(214, 1400.7, 231, 1418.2), { x0: 222.5, z0: 1400.7, x1: 222.5, z1: 1418.2, y0: -.9, y1: elevation(222.5, 1424) + .05 }).disabled = true;

  // ------------------------------------------------------- ground paint --
  // Roads here run over concrete, with the promenade beside them.
  (hub.yardGrounds ||= []).push([-20, 1330, 90, 1370, 165, 1366, 152, 1210, 200, 1210, 200, 1382, 60, 1384, -20, 1352]);
  const shape = (c, p, colour) => {
    c.fillStyle = colour;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill()
  };
  const PAVE = '#a9a096', LAWN = '#7f9a56', TURF = '#6f8a55', GREY = '#a6a5a1';
  const base = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    base(c, x, z, detail);
    if (x > 480 || x + 120 < -160 || z > 1480 || z + 120 < 1020) return;
    const r = (a, b, A, B, colour) => { c.fillStyle = colour; c.fillRect(a, b, A - a, B - b) };
    const frame = (a, b, A, B, w = .06) => { c.lineWidth = w; c.strokeRect(a, b, A - a, B - b) };
    c.save();
    c.lineJoin = 'round';
    // Mole and dike in concrete; the promenade in pink paving.
    shape(c, [153, 1213, 196, 1213, 188.4, 1224, 192, 1330, 196, 1418, 178, 1428, 176, 1374, 173.7, 1370, 169.2, 1225, 153, 1226], GREY);
    shape(c, [256, 1220.6, 389, 1064, 440, 1012, 480, 1030, 460.7, 1049.3, 310, 1222.4, 284, 1240, 277, 1240.3], '#adaba3');
    c.lineWidth = 11;
    c.strokeStyle = '#c5a78f';
    c.beginPath();
    for (const [a, b] of SHORE) c.lineTo(a - 1, b + 5.4);
    c.stroke();
    c.lineWidth = .35;
    c.strokeStyle = '#d6cfc0';
    c.beginPath();
    for (const [a, b] of SHORE) c.lineTo(a, b + .4);
    c.stroke();
    // Parking bays and the pavement behind them.
    for (const [X, Z, a, n] of promenadeBays) {
      c.save();
      c.translate(X, Z);
      c.rotate(a);
      c.fillStyle = '#aba79c';
      c.fillRect(-1, 7.6, n * 2.6 + 3, 3.6);
      c.fillStyle = '#6f6f6d';
      c.fillRect(-1, 0, n * 2.6 + 3, 7.7);
      c.fillStyle = '#e4e2da';
      for (let k = 0; k <= n; k++) c.fillRect(k * 2.6 - .05, 2.9, .1, 4.8);
      c.restore()
    }
    // Grounds of the club.
    shape(c, [126.4, 1383.2, 174.8, 1383.2, 176, 1434.6, 177.4, 1457.6, 128, 1457.6], PAVE);
    r(127, 1383.8, 174.2, 1391, LAWN);
    r(127, 1391, 134, 1400.6, LAWN);
    r(128.6, 1408.6, 139, 1409.4, LAWN);
    shape(c, [122.6, 1409.6, 133.2, 1409.6, 133.2, 1416.8, 122.9, 1416.8], '#8d8c8a');
    r(133.4, 1413.8, 139, 1423.6, LAWN);
    r(139.4, 1420.8, 152.6, 1431.2, LAWN);
    r(155.2, 1420.8, 165.2, 1431.2, LAWN);
    r(128.6, 1450, 167.4, 1457.2, LAWN);
    r(168, 1448, 176.4, 1457.2, LAWN);
    r(134.2, 1391, 155.4, 1396.2, '#9d8069');
    r(135.4, 1396.2, 150.2, 1401.5, '#9d8069');
    r(155.6, 1391.4, 166, 1401.9, '#9d8069');
    // Basketball court.
    r(...COURT, '#8f9a8c');
    c.strokeStyle = '#eceade';
    frame(128.9, 1425.2, 137.5, 1443.4, .08);
    c.beginPath();
    c.moveTo(128.9, 1434.3); c.lineTo(137.5, 1434.3);
    c.moveTo(134.8, 1434.3); c.arc(133.2, 1434.3, 1.6, 0, 7);
    for (const s of [-1, 1]) {
      const g = 1434.3 + s * 9.1;
      c.moveTo(131.6, g); c.lineTo(131.9, g - s * 4.6); c.lineTo(134.5, g - s * 4.6); c.lineTo(134.8, g);
      c.moveTo(137.2, g); c.arc(133.2, g, 4, s > 0 ? 0 : PI, s > 0 ? PI : 0, true)
    }
    c.stroke();
    for (const [a, b, A, B] of PADEL) {
      r(a - .4, b - .4, A + .4, B + .4, GREY);
      r(a, b, A, B, TURF);
      c.strokeStyle = '#eceade';
      c.lineWidth = .07;
      c.beginPath();
      for (const s of [-1, 1]) { c.moveTo(a, (b + B) / 2 + s * 6.7); c.lineTo(A, (b + B) / 2 + s * 6.7) }
      c.moveTo((a + A) / 2, (b + B) / 2 - 6.7); c.lineTo((a + A) / 2, (b + B) / 2 + 6.7);
      c.stroke()
    }
    // Yard of the sailing school and the apron of the slipway.
    shape(c, [199, 1434.4, 227.4, 1433, 228, 1457.4, 199, 1457.4], '#b0ada4');
    shape(c, [196, 1418, 214, 1418.5, 232, 1418, 238, 1424, 238, 1450, 228, 1450, 227.4, 1433, 177, 1434.5, 177, 1428, 190, 1426], GREY);
    c.restore()
  };
  // Nothing wild grows on the grounds, the mole or the pavement.
  const clear = hub.keepClear;
  hub.keepClear = (x, z) => x > 125 && x < 236 && z > 1370 && z < 1459 || x > 150 && x < 198 && z > 1208 && z < 1430 ||
    x > -152 && x < -124 && z > 945 && z < 1292 || x > -152 && x < 230 && z > 945 && z < 968 || !!clear?.(x, z);

  return { piers: PIERS.length, berths, gate: GATE, pool: POOL }
})();

export { nautico };
