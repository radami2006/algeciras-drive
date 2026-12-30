import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, floor, hypot, max, min } from '../core/network.js';
import { insideRing, solids, solidLists } from '../core/roam.js';
import { T, add, box, cylinder, quad, tri } from '../scene/world.js';
import { front } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { laneGap } from '../scene/streets.js';
import { hull, settleBerth } from '../scene/harbour.js';
register({ get estacion() { return estacion } });

// Estación Marítima of the Port of Algeciras (passenger and ferry terminal,
// Muelle de la Galera) and the quay in front of it.
//
// The outlines are the OpenStreetMap footprints already in city.js: the long
// terminal building (first corner 2.8, -69.1), its taller south-west wing, two
// stair/lift towers, and the narrow booth islands and the canopy that cover the
// vehicle boarding lanes. The generic residential facade that facades.js gave
// them is replaced here. Two floors with a covered walkway to a berthed ferry
// follow public descriptions of the terminal. Facade rhythm, colours, quay
// furniture and vessels are interpretations; every ferry company is invented.
// No photograph or texture is bundled.
//
// Everything is static, merged into the cell streaming of world.js and, for the
// ships, into the harbour batches. The ferry that sails is in puertovivo.js.
const estacion = (() => {
  const G = (x, z) => elevation(x, z);
  const N = [.581, .814];                       // from the quay towards the water
  const WATER = N;

  // ---------------------------------------------------------- footprints --
  const TERM = [2.8, -69.1, -3.6, -77.4, -32.2, -55.5, -35.5, -55.7, -37.5, -54.7, -39.5, -50.8, -39.1, -48.6, -36.8, -46.1,
    -33.5, -45.5, -31.1, -46.3, -19.9, -31.5, -23.9, -28.5, -16.1, -18.2, -12.3, -21.0, -8.5, -16.0, -17.4, -9.5, -28.7, -24.6,
    -35.4, -19.5, -6.4, 19.0, 0.2, 14.1, -6.9, 4.7, 2.1, -1.9, 6.7, 4.1, 2.9, 7.0, 10.8, 17.3, 14.8, 14.2, 24.5, 27.0, 18.8, 31.4,
    14.5, 25.5, -14.0, 47.3, -12.3, 49.5, -30.4, 63.2, -32.2, 60.9, -60.6, 82.6, -56.3, 88.4, -74.4, 102.4, -58.1, 124.1, -11.4,
    88.6, -8.6, 92.3, 9.7, 78.5, 6.9, 74.8, 53.8, 39.6, 44.0, 26.5, 63.7, 11.4, 57.0, 2.7, 58.8, 1.4, 58.5, 0.3, 59.6, -1.7, 72.5,
    -11.3, 53.6, -35.9, 59.6, -40.5, 61.3, -37.2, 63.8, -39.3, 57.7, -47.2, 71.2, -57.9, 52.2, -84.6, 48.6, -86.5, 44.6, -86.6,
    41.0, -84.8, 38.6, -81.6, 38.0, -77.6, 38.9, -74.5, 49.5, -61.0, 48.2, -60.0, 44.9, -64.4, 42.3, -62.3, 44.9, -59.9, 39.1,
    -55.1, 19.1, -81.4];
  const WING = [-88.4, 99.7, -138.5, 125.8, -136.7, 129.3, -146.4, 134.4, -143.4, 141.5, -133.2, 136.2, -119.3, 163.6, -77.8, 142.0,
    -74.4, 139.2, -74.0, 140.0, -69.1, 137.5, -74.5, 126.4, -71.1, 124.5, -74.1, 119.3, -77.3, 121.1];
  const TOWER_W = [-163.3, 143.1, -159.9, 150.1, -148.6, 144.3, -151.6, 137.1];
  const TOWER_E = [-62.6, 118.2, -64.5, 115.6, -68.2, 117.7, -66.7, 120.4];
  // Narrow booth islands (ticket and document control) and the covered lane.
  const ISLAND_A = [-231.3, 216.1, -186.6, 196.8, -150.3, 178.9, -151.7, 177.4, -232.4, 214.1];
  const ISLAND_B = [-236.3, 206.6, -158.4, 169.0, -153.5, 168.2, -155.8, 163.6, -156.8, 163.6, -239.0, 201.4];
  const LANES_C = [-159.9, 150.1, -163.3, 143.1, -246.7, 186.5, -242.5, 194.6, -162.4, 155.6, -157.7, 154.3, -153.0, 154.5,
    -151.0, 155.4, -147.4, 159.5, -139.2, 173.6, -136.8, 172.5, -148.6, 144.3];
  const SHED_D = [-119.3, 163.6, -133.2, 136.2, -143.4, 141.5, -131.5, 169.9];

  const FIRST = [TERM, WING, TOWER_W, TOWER_E, ISLAND_A, ISLAND_B, LANES_C, SHED_D].map(p => p[0] + ',' + p[1]);
  const mine = (p) => FIRST.includes(p[0] + ',' + p[1]);

  // The old blocks stay in city.js for collision (roam.js), except the open
  // lanes: cars have to be able to drive under the canopies.
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (mine(p)) return;
    return cadastral(h, p, detail, style)
  };
  for (const q of [ISLAND_A, ISLAND_B, LANES_C, SHED_D]) {
    const b = buildings.find(e => e[1][0] === q[0] && e[1][1] === q[1]);
    if (!b) continue;
    for (const list of solidLists(b[1])) {
      for (let i = list.length - 1; i >= 0; i--) if (list[i].p === b[1]) list.splice(i, 1)
    }
  }

  // ------------------------------------------------------------- helpers --
  const sign = p => {
    let s = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      s += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    return Math.sign(s)
  };
  const centre = p => {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1] }
    return [x * 2 / p.length, z * 2 / p.length]
  };
  const colour = {
    white: 0xe9ebe7, grey: 0xb9bcb8, dark: 0x2b3b46, concrete: 0xa7a9a4, teal: 0x0b5a73, steel: 0x8e969b,
    roof: 0xc4c7c2
  };

  // Roof surface split into triangles so each one streams with its own cell.
  function roofOf(p, y, c) {
    const pts = [];
    for (let i = 0; i < p.length; i += 2) pts.push(new T.Vector2(p[i], p[i + 1]));
    for (const f of T.ShapeUtils.triangulateShape(pts, [])) {
      const t = f.map(i => [p[i * 2], y, p[i * 2 + 1]]);
      add((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3, () => tri(t[0], t[1], t[2], c))
    }
  }

  // A rectangular steel member between two points of a local vertical plane.
  function beam(a, b, w, h, c) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = hypot(dx, dz) || 1;
    const sx = -dz / l * w / 2, sz = dx / l * w / 2;
    const P = [[a, -1], [a, 1], [b, 1], [b, -1]].map(([q, s]) => [q[0] + sx * s, q[1], q[2] + sz * s]);
    const top = P.map(q => [q[0], q[1] + h, q[2]]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(P[i], P[j], top[j], top[i], c, [.74, .96, .62, .88][i])
    }
    quad(...top, c, 1.12)
  }

  // Ribbon windows under a sun-shade on every floor above height from.
  function ribbons(pt, d, from, H, light, detail) {
    const strip = (y, Y, r, c, f = 1) => quad(pt(0, y, r), pt(d, y, r), pt(d, Y, r), pt(0, Y, r), c, light * f);
    for (let y = from; y < H - 2.4; y += 3.75) {
      const Y = min(H - .1, y + 3.75), sill = y + 1, head = min(Y - .5, sill + 1.75);
      strip(y, sill, .02, 0xe6e2d4);
      strip(sill, head, -.12, 0x1d3540, 1.1);
      strip(head, Y, .02, 0xe6e2d4);
      quad(pt(0, head, .55), pt(d, head, .55), pt(d, head + .1, 0), pt(0, head + .1, 0), 0xc58a3a, light);
      quad(pt(0, sill, .02), pt(d, sill, .02), pt(d, sill, -.12), pt(0, sill, -.12), 0xb9b6aa);
      // Lighter panes here and there, blinds half down.
      const panes = Math.round(d / 1.78);
      for (let k = 0; k < panes; k++) {
        const t = d * k / panes, e = (k * 7 + floor(y * 3)) % 5;
        if (e < 2) quad(pt(t, sill + e * .8, -.1), pt(t + d / panes, sill + e * .8, -.1), pt(t + d / panes, head, -.1), pt(t, head, -.1), e ? 0xa8b4b2 : 0x3f6472, light);
        if (detail) quad(pt(t - .05, sill, -.02), pt(t + .05, sill, -.02), pt(t + .05, head, -.02), pt(t - .05, head, -.02), 0xd9d8ce, light)
      }
    }
  }
  // Landward and side walls: a glazed ground floor between piers, then ribbon
  // windows under a sun-shade on every floor, in the terminal's blue and ochre.
  function land(pt, d, H, light, n, detail) {
    const bay = d / max(1, Math.round(d / 7.1)), count = Math.round(d / bay), flip = n > 0;
    const strip = (y, Y, r, c, f = 1) => quad(pt(0, y, r), pt(d, y, r), pt(d, Y, r), pt(0, Y, r), c, light * f);
    front(pt(0, .5), pt(d, .5), pt(d, 4.1), pt(0, 4.1), 61, max(1, Math.round(d / 3.2)), 1, light, flip);
    strip(4.1, 4.9, .06, 0x1f6f7a);
    quad(pt(0, 4.1, 1.5), pt(d, 4.1, 1.5), pt(d, 4.1, 0), pt(0, 4.1, 0), 0xc9c8bd, .8);
    quad(pt(0, 4.35, 1.5), pt(d, 4.35, 1.5), pt(d, 4.35, 0), pt(0, 4.35, 0), 0xe7e5da, 1.1);
    strip(4.1, 4.35, 1.5, 0xf0eee4);
    ribbons(pt, d, 4.9, H, light, detail);
    // Piers from the pavement to the parapet, and downpipes near the player.
    for (let k = 0; k <= count; k++) {
      const t = max(.35, min(d - .35, k * bay)), w = .35;
      quad(pt(t - w, 0, .4), pt(t + w, 0, .4), pt(t + w, H, .4), pt(t - w, H, .4), 0xf0ede2, light);
      for (const e of [-w, w]) quad(pt(t + e, 0, 0), pt(t + e, 0, .4), pt(t + e, H, .4), pt(t + e, H, 0), 0xcac6b8, light * .86);
      if (detail && k % 3 === 1) quad(pt(t + .5, 0, .1), pt(t + .62, 0, .1), pt(t + .62, H, .1), pt(t + .5, H, .1), 0x7b8788, light)
    }
  }

  // ------------------------------------------------------- the extrusion --
  // Walls of one footprint: an anchored piece per edge so far cells stream with
  // the nearest edge.
  function walls(p, H, opts = {}) {
    const n = sign(p);
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = hypot(X - x, Z - z);
      if (d < .4) continue;
      const u = (X - x) / d, v = (Z - z) / d, ox = v * n, oz = -u * n;
      const facing = ox * WATER[0] + oz * WATER[1];
      add((x + X) / 2, (z + Z) / 2, detail => {
        const pt = (t, y, r = 0) => [x + u * t + ox * r, y, z + v * t + oz * r];
        const light = .8 + .24 * (v - u * .65) * n;
        if (d < 2.1) { quad(pt(0, 0), pt(d, 0), pt(d, H), pt(0, H), colour.concrete, light); return }
        quad(pt(0, 0), pt(d, 0), pt(d, .5), pt(0, .5), 0x77746c, light);
        if (opts.harbour && facing > .55 && d > 8) {
          // Water side: tall glazing below, a cream fascia and the upper hall.
          front(pt(0, .5), pt(d, .5), pt(d, 5.9), pt(0, 5.9), 61, max(1, Math.round(d / 3.2)), 2, light, n > 0);
          quad(pt(0, 5.9), pt(d, 5.9), pt(d, 6.9), pt(0, 6.9), 0xd8d6cc, light);
          ribbons(pt, d, 6.9, H, light, detail)
        } else if (d < 6) {
          // Short returns and the lift towers: the same floors, without piers.
          front(pt(0, .5), pt(d, .5), pt(d, 4.1), pt(0, 4.1), 61, max(1, Math.round(d / 3.2)), 1, light, n > 0);
          quad(pt(0, 4.1), pt(d, 4.1), pt(d, 4.9), pt(0, 4.9), 0x1f6f7a, light);
          ribbons(pt, d, 4.9, H, light, detail)
        } else land(pt, d, H, light, n, detail);
        quad(pt(0, H - .1), pt(d, H - .1), pt(d, H + .75, .12), pt(0, H + .75, .12), colour.white, light);
        quad(pt(0, H + .75, .12), pt(d, H + .75, .12), pt(d, H + .75), pt(0, H + .75), 0xcfd1cc, light);
        if (!detail || !opts.harbour || facing < .55 || d < 14) return;
        // Cantilevered arrivals canopy over the pavement, on slim columns.
        const depth = 4.2, y = 5.9;
        quad(pt(0, y, 0), pt(d, y, 0), pt(d, y, depth), pt(0, y, depth), colour.white, 1.1);
        quad(pt(0, y - .35, depth), pt(d, y - .35, depth), pt(d, y, depth), pt(0, y, depth), colour.teal, light);
        quad(pt(0, y - .35, depth), pt(d, y - .35, depth), pt(d, y - .35, 0), pt(0, y - .35, 0), 0xbfc2bd, .9);
        const k = max(2, Math.round(d / 8));
        for (let s = 0; s <= k; s++) {
          const q = pt(d * s / k, 0, depth - .3);
          cylinder(q[0], q[2], 0, .17, y - .35, colour.white, 6)
        }
      })
    }
  }

  function roofDetail(p, H, seed0) {
    // Plant enclosures and skylights on the flat roof (nearby cells only).
    const [cx, cz] = centre(p);
    let s = seed0;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      minX = min(minX, p[i]); maxX = max(maxX, p[i]); minZ = min(minZ, p[i + 1]); maxZ = max(maxZ, p[i + 1])
    }
    const count = min(26, max(2, Math.round(Math.sqrt((maxX - minX) * (maxZ - minZ)) / 5)));
    for (let k = 0, put = 0; k < 200 && put < count; k++) {
      const x = minX + r() * (maxX - minX), z = minZ + r() * (maxZ - minZ);
      if (!insideRing(x, z, p) || !insideRing(x + 3, z + 3, p) || !insideRing(x - 3, z - 3, p) ||
          !insideRing(x + 3, z - 3, p) || !insideRing(x - 3, z + 3, p)) continue;
      put++;
      const w = 2 + r() * 3.5, d = 2 + r() * 3, h = .9 + r() * 1.3, a = .6;
      const shade = r() < .5 ? 0xd1d3cf : 0x9ea3a4, cap = r() < .5;
      add(x, z, detail => {
        if (!detail) return;
        box(x, H, z, w, h, d, shade, a);
        if (cap) box(x, H + h, z, w * .8, .12, d * .8, 0x6c7377, a)
      })
    }
  }

  // ------------------------------------------------------------- terminal --
  walls(TERM, 12.4, { harbour: true });
  roofOf(TERM, 12.4 + .02, colour.roof);
  roofDetail(TERM, 12.5, 1301);
  walls(WING, 18.9, { harbour: true });
  roofOf(WING, 18.9 + .02, colour.roof);
  roofDetail(WING, 19, 2711);
  for (const t of [TOWER_W, TOWER_E]) {
    walls(t, 18.9);
    roofOf(t, 18.92, colour.roof);
    const [x, z] = centre(t);
    // Lift motor room and aerial on the stair towers.
    add(x, z, detail => {
      box(x, 18.9, z, 2.4, 1.8, 2.4, 0xd5d7d2, 0);
      if (detail) box(x, 20.7, z, .16, 5.2, .16, 0x9aa0a4)
    })
  }

  // Terminal name above the water-side hall, and the lane signs.
  const faceAngle = (nx, nz) => atan2(-nx, nz);
  function sign2(x, z, nx, nz, y, w, h, text, ink, back) {
    const a = faceAngle(nx, nz);
    add(x, z, () => localFrame(x, z, a, () => box(0, y - .15, -.18, w + .6, h + .3, .3, 0x1b2c35)));
    waterfrontLabel(x, z, a, 0, y, 0, w, h, text, ink, 'bold', back)
  }
  {
    // On the parapet of the long water-side face (edge from -58.1,124.1 to -11.4,88.6).
    const mx = (-58.1 + -11.4) / 2, mz = (124.1 + 88.6) / 2;
    sign2(mx + N[0] * .45, mz + N[1] * .45, N[0], N[1], 12.4 + .9, 20, 2.3, 'ESTACIÓN MARÍTIMA', '#ffffff', '#0b5a73');
    // The two halls on the landward face (edge from -6.4,19.0 to -35.4,-19.5).
    const lx = -20.9, lz = -.3, nx = -.799, nz = .602;
    for (const [k, text] of [[-12, 'SALIDAS'], [12, 'LLEGADAS']])
      sign2(lx + nx * 1.75 + k * .602, lz + nz * 1.75 + k * .799, nx, nz, 4.75, 6.4, .9, text, '#ffffff', '#1f6f7a');
  }

  // ------------------------------------------------------ boarding lanes --
  // A rectangle covering the lanes of a narrow island: axis from the two
  // farthest corners of the footprint.
  function axisOf(p) {
    let best = 0, A, B;
    for (let i = 0; i < p.length; i += 2) for (let j = i + 2; j < p.length; j += 2) {
      const d = hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
      if (d > best) { best = d; A = [p[i], p[i + 1]]; B = [p[j], p[j + 1]] }
    }
    return [A, B, best]
  }
  const ROOF_Y = 5.3;
  function laneCanopy(A, B, len, hw, fascia, name) {
    const a = atan2(B[1] - A[1], B[0] - A[0]), u = (B[0] - A[0]) / len, v = (B[1] - A[1]) / len;
    const k = max(1, Math.round(len / 40));
    for (let s = 0; s < k; s++) {
      const t0 = len * s / k, t1 = len * (s + 1) / k, mx = A[0] + u * (t0 + t1) / 2, mz = A[1] + v * (t0 + t1) / 2;
      add(mx, mz, detail => {
        box(mx, ROOF_Y, mz, t1 - t0, .45, hw * 2, colour.white, a);
        box(mx, ROOF_Y - .1, mz, t1 - t0 + .05, .3, hw * 2 + .05, fascia, a);
        const n = max(2, Math.round((t1 - t0) / 9));
        for (let i = 0; i <= n; i++) if (s === 0 || i) {
          const t = t0 + (t1 - t0) * i / n;
          for (const side of [-1, 1]) {
            const x = A[0] + u * t - v * hw * .86 * side, z = A[1] + v * t + u * hw * .86 * side;
            cylinder(x, z, 0, .2, ROOF_Y, 0xd3d5d0, 6)
          }
        }
        if (detail) for (let i = 0; i < 3; i++) {
          // Strip lights under the roof.
          const t = (t0 + t1) / 2 + (i - 1) * 8;
          box(A[0] + u * t, ROOF_Y - .15, A[1] + v * t, .3, .06, hw * 1.6, 0xf1f1e4, a + PI / 2 * 0)
        }
      })
    }
    return a
  }
  function booths(A, B, len, spacing) {
    const a = atan2(B[1] - A[1], B[0] - A[0]), u = (B[0] - A[0]) / len, v = (B[1] - A[1]) / len;
    for (let t = 8; t < len - 6; t += spacing) {
      const x = A[0] + u * t, z = A[1] + v * t;
      if ([-3, 0, 3].some(k => laneGap(x + u * k, z + v * k) < 1.2)) continue;
      const arm = laneGap(x + u * 2.9 - v * 2.4, z + v * 2.9 + u * 2.4) > 0;
      add(x, z, detail => {
        box(x, 0, z, 4.6, 2.9, 1.9, 0xe3e5e1, a);
        box(x, 1.05, z, 4.7, 1.2, 1.95, 0x28414d, a);
        box(x, 2.9, z, 5, .18, 2.2, 0x0f5a8f, a);
        if (detail) {
          // Kerb island and a barrier arm on the lane side.
          box(x, 0, z, 8, .18, 2.6, 0xb7b7b0, a);
          if (arm) box(x + u * 2.9 - v * 2.4, 1.0, z + v * 2.9 + u * 2.4, 3.6, .1, .1, 0xd33a2c, a + PI / 2)
        }
      })
    }
  }
  {
    const [A1, B1, l1] = axisOf(ISLAND_A), [A2, B2, l2] = axisOf(ISLAND_B);
    laneCanopy(A1, B1, l1, 3.0, 0x1b4f85);
    laneCanopy(A2, B2, l2, 3.3, 0xc4571c);
    booths(A1, B1, l1, 17);
    booths(A2, B2, l2, 17);
    // Waiting lanes: the covered L-shaped area.
    const [A3, B3, l3] = axisOf(LANES_C);
    laneCanopy(A3, B3, l3, 5.2, 0x0a3f78);
    booths(A3, B3, l3, 22);
    roofOf(LANES_C, ROOF_Y + .47, colour.white);
    for (let i = 14; i < LANES_C.length; i += 2) {
      const x = LANES_C[i], z = LANES_C[i + 1];
      add(x, z, () => cylinder(x, z, 0, .2, ROOF_Y, 0xd3d5d0, 6))
    }
    const [A4, B4, l4] = axisOf(SHED_D);
    laneCanopy(A4, B4, l4, 5.8, 0x1f6b43);
    // Company signs on the roof, at the end where vehicles arrive, facing them.
    const place = (A, B, text, back, w) => {
      const [N0, S0] = A[1] < B[1] ? [A, B] : [B, A], l = hypot(N0[0] - S0[0], N0[1] - S0[1]);
      const dx = (N0[0] - S0[0]) / l, dz = (N0[1] - S0[1]) / l;
      sign2(N0[0] + dx * 1.2, N0[1] + dz * 1.2, dx, dz, ROOF_Y + .75, w, 1.5, text, '#ffffff', back)
    };
    place(A1, B1, 'NAVES TRAFALUZ', '#1b4f85', 12);
    place(A2, B2, 'VELOZSUR', '#c4571c', 8);
    place(A3, B3, 'LÍNEA ALBORADA', '#0a3f78', 11);
  }

  // ---------------------------------------------- quay edge and the ships --
  // Find the water edge by marching from inland along the quay normal.
  const edgeFrom = (x, z) => {
    for (let t = 0; t < 400; t += .5) {
      const X = x + N[0] * t, Z = z + N[1] * t;
      if (G(X, Z) <= .3) return [X - N[0] * .25, Z - N[1] * .25]
    }
    return null
  };
  const EDGE = [];
  for (let k = -4; k <= 47; k++) {
    const ox = 53 - .84 * 8 * k, oz = 11 + .54 * 8 * k;
    const e = G(ox, oz) > .3 ? edgeFrom(ox, oz) : null;
    if (e && (!EDGE.length || hypot(e[0] - EDGE.at(-1)[0], e[1] - EDGE.at(-1)[1]) > 3)) EDGE.push(e)
  }
  const edgeIndex = (x, z) => {
    let best = 0, d = Infinity;
    EDGE.forEach((e, i) => { const q = hypot(e[0] - x, e[1] - z); if (q < d) { d = q; best = i } });
    return best
  };
  // Unit vector along the quay pointing south-west at an edge point.
  const along = i => {
    const a = EDGE[max(0, i - 2)], b = EDGE[min(EDGE.length - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  };
  const sw = t => (t[1] < 0 ? [-t[0], -t[1]] : t);
  // Ship alignment: local +z lies along the quay (south-west), local -x faces it.
  const shipAngle = t => atan2(-t[0], t[1]);

  const GREY_HULL = 0xf3f3ee;
  function fastFerry(x, z, a, trim) {
    localFrame(x, z, a, () => {
      hull(68, 15.4, 0, 6.2, GREY_HULL);
      box(0, 6.2, 3, 12.6, 2.9, 44, GREY_HULL);
      box(0, 7.25, 3, 12.72, .95, 42, 0x1f3947);
      box(0, 9.1, 0, 11.4, 2.7, 33, GREY_HULL);
      box(0, 10.3, 0, 11.52, .95, 31, 0x1f3947);
      box(0, 11.8, -11, 9.6, 2.5, 7.5, GREY_HULL);
      box(0, 12.5, -11, 9.7, 1.0, 7.6, 0x1f3947);
      box(0, 14.3, -11, 10, .3, 8, 0xd5d8d4);
      box(0, 14.6, -11, .35, 6.5, .35, 0xcfd3d5);
      for (const s of [-1, 1]) {
        box(s * 5.2, 11.8, 14, 1.8, 3.7, 4.6, trim);
        // Side door on the quay side and the lifeboat stations.
        if (s < 0) box(-7.72, 3.5, 0, .3, 2.4, 3.4, 0x28414d)
      }
      box(0, 6.2, 31, 12, .5, 4, 0xbfc4c4);
      // Livery stripe along the main deck.
      for (const s of [-1, 1]) box(s * 7.74, 5.2, 0, .1, .9, 56, trim)
    })
  }

  // Berths along the water front of the terminal. The two gangways reach the
  // side doors of the fast ferries at the front of the long hall.
  const BERTHS = [];
  function berth(rx, rz, L, beam, draw) {
    const e = edgeFrom(rx, rz);
    if (!e) return;
    const i = edgeIndex(e[0], e[1]), t = sw(along(i));
    const c = [e[0] + N[0] * (beam / 2 + 4), e[1] + N[1] * (beam / 2 + 4)];
    draw(c[0], c[1], shipAngle(t));
    BERTHS.push({ e, c, t, beam })
  }
  berth(-48, 108, 68, 15.4, (x, z, a) => fastFerry(x, z, a, 0x0a4f9c));
  // The big ferry of the long berth sails: puertovivo.js draws it, and its
  // home position is the one below.
  BERTHS.push({ e: [90.5, 60.5], c: [99.7, 73], t: [-.804, .594], beam: 24 });
  // Another fast ferry on the quay of the vehicle lanes.
  berth(-166, 190, 68, 15.4, (x, z, a) => fastFerry(x, z, a, 0xd0541a));
  settleBerth();

  // Bollards, fenders and coping are in puertovivo.js.

  // --------------------------------------------- pedestrian walkways -------
  // From the hall wall, at first-floor level, over the road and apron to the
  // telescopic gangway that lands on the ferry's side door.
  function pasarela(B) {
    const door = [B.c[0] - N[0] * B.beam / 2, B.c[1] - N[1] * B.beam / 2];
    // Wall point: march inland from the quay edge until inside the footprint.
    let wall = null;
    for (let t = 0; t < 120; t += .25) {
      const x = door[0] - N[0] * t, z = door[1] - N[1] * t;
      if (insideRing(x, z, TERM)) { wall = [x + N[0] * .25, z + N[1] * .25]; break }
    }
    if (!wall) return;
    const L = hypot(door[0] - wall[0], door[1] - wall[1]);
    const a = faceAngle(N[0], N[1]);
    add(wall[0] + N[0] * L * .5, wall[1] + N[1] * L * .5, detail => localFrame(wall[0], wall[1], a, () => {
      const y0 = 5.6, w = 3.3, h = 2.9, e = L - 9;
      // Gallery: glazed sides, white soffit and roof, dark floor.
      box(0, y0 - .45, e / 2, w, .45, e, 0xe4e6e2);
      box(0, y0 + h, e / 2, w + .5, .35, e, 0xf1f2ee);
      front([-w / 2, y0, .02], [-w / 2, y0, e], [-w / 2, y0 + h, e], [-w / 2, y0 + h, .02], 61, e / 3.2, 1, 1, true);
      front([w / 2, y0, e], [w / 2, y0, .02], [w / 2, y0 + h, .02], [w / 2, y0 + h, e], 61, e / 3.2, 1, 1, true);
      for (let t = 4; t < e; t += 8) {
        box(0, y0, t, w + .15, h, .18, 0xdfe1dd);
      }
      // Two steel trestles, outside the carriageway.
      for (const t of [e * .52, e - 2]) {
        for (const s of [-1, 1]) box(s * 1.35, 0, t, .55, y0 - .45, .55, 0xd1d4d0);
        box(0, y0 - 1.1, t, 3.6, .55, .7, 0xd1d4d0)
      }
      // Boarding head: a glazed box on the quay, then the sloping telescopic span.
      box(0, y0 - .45, e + 2.5, 4.6, .45, 5.4, 0xe4e6e2);
      box(0, y0, e + 2.5, 4.7, h, 5.5, 0xe9ebe7);
      box(0, y0 + .5, e + 2.52, 4.76, 1.7, 5.54, 0x28414d);
      box(0, y0 + h, e + 2.5, 5.2, .35, 5.9, 0x0b5a73);
      box(0, 0, e + 4.2, 1.1, y0 - .45, 1.1, 0xd1d4d0);
      beam([0, y0 - .25, e + 5.2], [0, 1.65, L - .35], 2.5, .5, 0xcfd3d5);
      for (const s of [-1, 1]) beam([s * 1.2, y0 - .25 + .5, e + 5.2], [s * 1.2, 1.65 + .5, L - .35], .12, 1.1, 0xe2e4e0)
    }))
  }
  for (const B of BERTHS.slice(0, 2)) pasarela(B);

  // The two roundabouts on the approach (-177.7, 42.8 and -311.1, 109.7) are dressed
  // by roundabouts.js, which fits every unclaimed OSM ring.

  // ------------------------------------------------------- ground paint ----
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > 150 || x + 120 < -340 || z > 330 || z + 120 < -20 || EDGE.length < 3) return;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    const trace = off => {
      c.beginPath();
      EDGE.forEach(([ex, ez], i) => {
        const X = ex - N[0] * off, Z = ez - N[1] * off;
        i ? c.lineTo(X, Z) : c.moveTo(X, Z)
      })
    };
    if (detail) {
      // Bollard shadows and the white check marks of each berth.
      c.strokeStyle = '#f3f2ea'; c.lineWidth = .18;
      trace(9); c.setLineDash([2, 6]); c.stroke(); c.setLineDash([])
    }
    c.restore()
  };

  return { EDGE, BERTHS }
})();

export { estacion };
