import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, index, key, max, min, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, cylinder, polygon, quad, scene, tri } from '../scene/world.js';
import { palm, tuft } from '../scene/vegetation.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { waterfrontSigns } from '../scene/waterfront.js';
register({ get mirador() { return mirador } });

// El Mirador: the coastal plateau between the end of El Rinconcillo and the
// Acceso Norte junction (Algeciras, about 36.153 N 5.447 W). Beside the N-357
// stands a hotel, under an invented name, on its cadastral footprint, with a pool
// terrace and a car park; behind it terraced rows of three and four storey
// flats with red tile roofs, courtyard lanes, gardens and parked cars; the
// plateau ends in a belvedere, a stair down the slope and a boardwalk along the
// south end of Playa de El Rinconcillo with its dune planting. Umbrella pines,
// oleander and agave cover the embankments of the N-357 and its ramps.
// The hotel outline is cadastral and the lines of the N-357 and its streets
// come from OpenStreetMap. The flats follow the typical terraced developments
// of the coast and are an interpretation placed on empty plateau ground; no
// photograph, texture or map tile is bundled.
const mirador = (() => {
  // Private generator: the district never consumes the shared random sequence.
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const choose = (r, list) => list[floor(r() * list.length)];
  const G = (x, z) => elevation(x, z);
  // Geometry drawn in absolute world coordinates (nothing is lifted).
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // The area this module owns.
  const BOUNDS = { x0: -770, x1: -440, z0: -2140, z1: -2030 };
  const inZone = (x, z) => x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1;

  // ------------------------------------------------------------ streets --
  function segmentDistance(x, z, ax, az, bx, bz) {
    const u = bx - ax, v = bz - az;
    const t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
    return hypot(x - ax - u * t, z - az - v * t)
  }
  // Metres from the point to the edge of the nearest carriageway.
  function roadGap(x, z) {
    let best = 60;
    const k = key(x, z, 48);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const s of index.get(k + i * 10000 + j) || [])
          best = min(best, segmentDistance(x, z, s.x, s.z, s.X, s.Z) - s.w / 2);
    return best
  }

  // ----------------------------------------------------------- helpers --
  const sign = p => {
    let s = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      s += p[i] * p[j + 1] - p[j] * p[i + 1]
    }
    return Math.sign(s)
  };
  // Oriented rectangle as a flat ring.
  const rect = (cx, cz, len, dep, a) => {
    const c = cos(a), s = sin(a), out = [];
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const U = u * len / 2, V = v * dep / 2;
      out.push(cx + U * c - V * s, cz + U * s + V * c)
    }
    return out
  };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const tint = (first, r, g, b) => {
    for (let j = first; j < frontTint.length; j += 3) { frontTint[j] *= r; frontTint[j + 1] *= g; frontTint[j + 2] *= b }
  };
  // Points along a polyline every `step` metres: callback gets x, z, heading.
  function along(poly, step, fn, start = 0) {
    let carry = start;
    for (let i = 0; i < poly.length - 1; i++) {
      const [x, z] = poly[i], [X, Z] = poly[i + 1], d = hypot(X - x, Z - z), a = atan2(Z - z, X - x);
      for (; carry <= d; carry += step) fn(x + (X - x) * carry / d, z + (Z - z) * carry / d, a);
      carry -= d
    }
  }
  const polyLength = poly => poly.slice(1).reduce((n, p, i) => n + hypot(p[0] - poly[i][0], p[1] - poly[i][1]), 0);

  // The generic cadastral hotel and its outbuildings are replaced here; their
  // footprints still block movement through roam.js.
  const HOTEL_FIRST = [-614, -2096];
  const hotelRecord = buildings.find(b => b[1][0] === HOTEL_FIRST[0] && b[1][1] === HOTEL_FIRST[1]);
  const HOTEL = hotelRecord ? hotelRecord[1] : null;
  const ANNEX_FIRST = [-613.9, -2097.2];
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    if (HOTEL && ((p[0] === HOTEL_FIRST[0] && p[1] === HOTEL_FIRST[1]) ||
        (p[0] === ANNEX_FIRST[0] && p[1] === ANNEX_FIRST[1]))) return;
    return cadastral(h, p, detail, style)
  };

  // ------------------------------------------------------------ palette --
  const wallTone = [0xf1ead8, 0xeadcc0, 0xe9c9a4, 0xf0e2b8, 0xdfe6df, 0xe9d2c0, 0xf3efe6, 0xe6c58f];
  const tileA = 0xc0603f, tileB = 0xa9503a, tileC = 0xb55a3b;
  const concrete = 0xb4b1a8, concreteDark = 0x85827a, steel = 0xa9aeab, timber = 0x8a6540;

  // --------------------------------------------------------- the extrusion --
  // Walls, balconies, cornice and parapet of a footprint. o: floors, gh
  // (ground storey), cell (palette 0-7), balcony, glass(edge index, d, x, z).
  function extrude(p, o, detail) {
    const n = sign(p), fh = 3.05, gh = o.gh || 3.4, floors = o.floors, bay = o.bay || 3.45;
    let base = -Infinity;
    for (let i = 0; i < p.length; i += 2) base = max(base, G(p[i], p[i + 1]));
    base += .12;
    const H = base + gh + (floors - 1) * fh + .15;
    const color = o.cell || 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d, light = .8 + .24 * (v - u * .65) * n;
      const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
      const band = (y0, y1, k, r = 0) => quad(pt(0, y0, r), pt(d, y0, r), pt(d, y1, r), pt(0, y1, r), k, light);
      const edge = i / 2;
      if (d < 2.1) { band(min(G(x, z), G(X, Z)) - .6, H, wallTone[color]); continue }
      // Plinth, running down to the ground on a slope.
      quad(pt(0, G(x, z) - .6), pt(d, G(X, Z) - .6), pt(d, base + .45), pt(0, base + .45), 0x8d867a, light);
      const cols = max(1, Math.round(d / bay));
      const glazed = o.glass && o.glass(edge, d, x, z, u, v, n);
      if (glazed) {
        const first = frontTint.length;
        front(pt(0, base + .45), pt(d, base + .45), pt(d, base + gh - .1), pt(0, base + gh - .1), 61,
          max(1, d / 3.4), 1, light, n > 0);
        tint(first, .86, 1.08, .88);
        band(base + gh - .1, base + gh + .12, 0xd9d4c6, .02)
      } else {
        front(pt(0, base + .45), pt(d, base + .45), pt(d, base + gh), pt(0, base + gh),
          16 + (color + edge) % 8, cols, 1, light, n > 0)
      }
      if (floors > 1) {
        const cell = (o.balcony && d > 3.2 ? 8 : 0) + (color + (edge & 1)) % 8;
        front(pt(0, base + gh), pt(d, base + gh), pt(d, H - .15), pt(0, H - .15), cell, cols, floors - 1, light, n > 0)
      }
      // Cornice and the face of the roof parapet.
      band(H - .18, H + .05, 0xeee6d3, .02);
      if (o.parapet) {
        band(H + .05, H + o.parapet, wallTone[color], 0);
        quad(pt(0, H + o.parapet, -.08), pt(d, H + o.parapet, -.08), pt(d, H + o.parapet, .16), pt(0, H + o.parapet, .16), 0xeee8da)
      }
      if (!detail || low) continue;
      quad(pt(0, H - .24), pt(d, H - .24), pt(d, H - .24, .17), pt(0, H - .24, .17), 0xbdb2a0);
      if (o.balcony && d > 3.2 && floors > 1) {
        const step = (H - .15 - base - gh) / (floors - 1), width = d / cols, depth = min(1.1, width * .3);
        const trim = 0xeee8dc;
        for (let f = 1; f < floors; f++) {
          const y = base + gh + (f - 1) * step + step * .087, top = y + .17;
          band(y, top, trim, depth);
          for (const Y of [y, top]) quad(pt(0, Y), pt(d, Y), pt(d, Y, depth), pt(0, Y, depth), 0xd8cebc);
          front(pt(0, top, depth), pt(d, top, depth), pt(d, top + .93, depth), pt(0, top + .93, depth), 64, cols, 1, light);
          for (const t of [0, d]) {
            quad(pt(t, y), pt(t, y, depth), pt(t, top, depth), pt(t, top), trim);
            front(pt(t, top), pt(t, top, depth), pt(t, top + .93, depth), pt(t, top + .93), 64, 1, 1, light)
          }
        }
      }
      // Entrance canopy and step on the longest ground-floor fronts.
      if (o.doors && d > 6) {
        for (let k = 0; k < floor(d / 9); k++) {
          const t = 4.5 + k * 9;
          quad(pt(t - 1.3, base + 2.55, .01), pt(t + 1.3, base + 2.55, .01), pt(t + 1.3, base + 2.55, 1.2), pt(t - 1.3, base + 2.55, 1.2), 0x5a5f61);
          quad(pt(t - 1.3, base + .06, .01), pt(t + 1.3, base + .06, .01), pt(t + 1.3, base + .06, 1.4), pt(t - 1.3, base + .06, 1.4), 0xb9b4a8)
        }
      }
    }
    return { base, H }
  }

  // Red tile roof on an oriented rectangle: hipless gable, courses of tile.
  function gable(c, y, rise, wall, detail) {
    const ca = cos(c.a), sa = sin(c.a);
    const W = (u, v, yy) => [c.cx + u * ca - v * sa, yy, c.cz + u * sa + v * ca];
    const L = c.len / 2 + .5, D = c.dep / 2 + .55, e = y - .2;
    const A = W(-L, -D, e), B = W(L, -D, e), C = W(L, D, e), Dd = W(-L, D, e);
    const r0 = W(-L, 0, y + rise), r1 = W(L, 0, y + rise);
    const strips = detail && !low ? 7 : 2;
    for (let k = 0; k < strips; k++) {
      const t0 = k / strips, t1 = (k + 1) / strips, col = k % 2 ? tileB : tileA, col2 = k % 2 ? tileA : tileC;
      quad(lerp3(A, r0, t0), lerp3(B, r1, t0), lerp3(B, r1, t1), lerp3(A, r0, t1), col, 1.04);
      quad(lerp3(Dd, r0, t0), lerp3(C, r1, t0), lerp3(C, r1, t1), lerp3(Dd, r0, t1), col2, .86)
    }
    // Gable ends and the overhang eave boards.
    for (const u of [-c.len / 2, c.len / 2]) {
      tri(W(u, -c.dep / 2, y), W(u, c.dep / 2, y), W(u, 0, y + rise * .93), wall, u < 0 ? .88 : .94)
    }
    quad(W(-L, -D, e - .02), W(L, -D, e - .02), W(L, -D, e - .26), W(-L, -D, e - .26), 0xe6dbc3, .95);
    quad(W(-L, D, e - .02), W(L, D, e - .02), W(L, D, e - .26), W(-L, D, e - .26), 0xe6dbc3, .8);
    // Ridge tiles, chimneys and antennas.
    box((r0[0] + r1[0]) / 2, y + rise - .02, (r0[2] + r1[2]) / 2, c.len + 1, .16, .34, 0x9e4a34, c.a);
    if (detail && !low) {
      for (const f of [-.3, .25]) {
        const q = W(c.len * f, D * .35, 0);
        box(q[0], y + rise * .5, q[2], .7, 1.5, .7, 0xd8cfbe, c.a);
        box(q[0], y + rise * .5 + 1.5, q[2], .86, .1, .86, 0x7e756a, c.a)
      }
      const q = W(c.len * .1, -D * .3, 0);
      box(q[0], y + rise * .6, q[2], .06, 3, .06, 0x777c7e);
      box(q[0], y + rise * .6 + 2.4, q[2], .08, .06, 1.2, 0x777c7e, c.a)
    }
  }

  // Low wall of whitewashed masonry or hedge with collision.
  function wall(ax, az, bx, bz, h, c, thick = .24, block = true) {
    const d = hypot(bx - ax, bz - az);
    if (d < .1) return;
    const nx = -(bz - az) / d * thick / 2, nz = (bx - ax) / d * thick / 2;
    const n = max(1, Math.round(d / 6));
    for (let i = 0; i < n; i++) {
      const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
      site((x0 + x1) / 2, (z0 + z1) / 2, () => {
        const y0 = min(G(x0, z0), G(x1, z1)) - .4, ya = G(x0, z0) + h, yb = G(x1, z1) + h;
        quad([x0 + nx, y0, z0 + nz], [x1 + nx, y0, z1 + nz], [x1 + nx, yb, z1 + nz], [x0 + nx, ya, z0 + nz], c, .95);
        quad([x1 - nx, y0, z1 - nz], [x0 - nx, y0, z0 - nz], [x0 - nx, ya, z0 - nz], [x1 - nx, yb, z1 - nz], c, .8);
        quad([x0 + nx, ya, z0 + nz], [x1 + nx, yb, z1 + nz], [x1 - nx, yb, z1 - nz], [x0 - nx, ya, z0 - nz], 0xe9e3d3)
      })
    }
    if (block) localObstacle([ax, az, bx, bz], 'wall')
  }

  // --------------------------------------------------------------- props --
  const paints = [0xd7d9d4, 0x859195, 0x234467, 0xefece6, 0x8f1819, 0x2d323d, 0xb2b9bc, 0xd7d8d1, 0x46494f, 0x5893a8, 0xe3e1dd, 0x9f9e96];
  function car(x, z, a, paint) {
    const len = 4.2;
    solidBox(x, z, len, 1.8, a, 'vehicle');
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, .32, 0, len, .52, 1.78, paint);
      box(-.1, .84, 0, len * .56, .5, 1.58, paint, 0);
      box(-.1, .86, 0, len * .56 + .02, .4, 1.6, 0x1d2a33, 0);
      box(-.1, 1.34, 0, len * .5, .04, 1.5, paint);
      if (detail) for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 1.32, 0, sz * .8, .62, .5, .22, 0x151718);
      box(len / 2 - .02, .5, 0, .04, .16, 1.4, 0xd8d6cc);
      box(-len / 2 + .02, .55, 0, .04, .14, 1.3, 0x7d1d1d)
    }))
  }
  function lamp(x, z, a) {
    solidCircle(x, z, .2);
    add(x, z, detail => localFrame(x, z, a, () => {
      cylinder(0, 0, 0, .06, 6.2, 0x7f8582, 7);
      cylinder(0, 0, 0, .12, .8, 0x4e5551, 7);
      box(.6, 6.1, 0, 1.3, .08, .14, 0x7f8582);
      box(1.15, 6.02, 0, .55, .12, .3, 0xeceae0);
      if (detail) box(1.15, 6.14, 0, .4, .06, .22, 0x5e6360)
    }))
  }
  function bin(x, z) {
    solidCircle(x, z, .3);
    add(x, z, detail => { if (detail) { cylinder(x, z, 0, .27, .87, 0x56625a, 8); cylinder(x, z, .87, .29, .08, 0x39413d, 9) } })
  }
  function bench(x, z, a) {
    solidBox(x, z, 1.9, .6, a);
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, .44, 0, 1.8, .06, .5, timber);
      box(0, .75, -.22, 1.8, .38, .05, timber);
      for (const s of [-.8, .8]) box(s, 0, 0, .08, .45, .45, 0x35393a)
    }))
  }
  // Umbrella pine, the signature tree of the coast road.
  function pine(x, z, h, r) {
    solidCircle(x, z, .35);
    const lean = r() * .8 - .4, top = h * .72, spread = h * (.3 + .08 * r());
    add(x, z, detail => {
      cylinder(x, z, 0, .26, top * .55, 0x5b4636, 6);
      cylinder(x + lean * .5, z, top * .5, .2, top * .5, 0x6a5240, 5);
      const cx = x + lean, g = 0x3f6030, g2 = 0x4b7036, g3 = 0x365428;
      blob(cx, top, z, spread, h * .2, spread * .9, g, 7);
      blob(cx - spread * .45, top - .8, z + spread * .3, spread * .65, h * .15, spread * .6, g2, 6);
      blob(cx + spread * .4, top - .6, z - spread * .35, spread * .6, h * .14, spread * .55, g3, 6);
      if (detail && !low) blob(cx + .5, top + h * .12, z + .3, spread * .55, h * .1, spread * .5, g2, 6)
    })
  }
  function shrub(x, z, s, c, bloom) {
    add(x, z, () => {
      blob(x, 0, z, s, s * .8, s, c, 6);
      if (bloom) {
        blob(x + s * .2, s * .55, z, s * .6, s * .3, s * .6, bloom, 5)
      }
    })
  }
  function agave(x, z, s) {
    add(x, z, () => {
      for (let i = 0; i < 12; i++) {
        const a = i * 2.39996, l = s * (1.05 - .25 * (i % 3) / 2), tilt = .4 + .45 * (i % 4) / 3;
        const c = cos(a), d = sin(a), w = .1 * s;
        const tip = [x + c * l * cos(tilt), .1 + l * sin(tilt) * .85, z + d * l * cos(tilt)];
        tri([x - d * w, .02, z + c * w], [x + d * w, .02, z - c * w], tip, 0x7d9a8c, .85 + .25 * cos(a - .6));
        tri([x - d * w, .02, z + c * w], [x, .16, z], tip, 0x91ab9c, 1.02)
      }
    })
  }
  const grass = (x, z, h) => add(x, z, detail => { if (detail) tuft(x, 0, z, h) });

  // ------------------------------------------------------------- the hotel --
  // Seven storeys on the cadastral outline, glazed lobby on the street side,
  // balconies to the sea, a plant room and a signboard on the roof.
  const HOTEL_FLOORS = 7;
  let hotelTop = 0;
  if (HOTEL) {
    const c = [0, 0];
    for (let i = 0; i < HOTEL.length; i += 2) { c[0] += HOTEL[i] * 2 / HOTEL.length; c[1] += HOTEL[i + 1] * 2 / HOTEL.length }
    site(c[0], c[1], detail => {
      const r = extrude(HOTEL, {
        floors: HOTEL_FLOORS, gh: 4.1, cell: 6, balcony: true, parapet: 1.05, doors: false, bay: 3.6,
        // The long front on the street (north) side is the glazed lobby.
        glass: (e, d, x, z, u, v, n) => -u * n < -.5 && d > 8
      }, detail);
      hotelTop = r.H;
      polygon(HOTEL, r.H, 0x8f908b);
      // Set-back top floor terrace: parapet cap and the lift head.
      const cy = r.H + 1.05;
      box(c[0] + 8, cy - 1.05, c[1] - 2, 6.2, 3.3, 4.4, 0xe6e2d6);
      box(c[0] + 8, cy + 2.25, c[1] - 2, 6.4, .2, 4.6, 0x77736b);
      box(c[0] - 12, cy - 1.05, c[1] + 1, 3.5, 1.4, 3, 0xc8cac5);
      box(c[0] - 12, cy + .35, c[1] + 1, 3.6, .12, 3.1, 0x80827e);
      cylinder(c[0] - 4, c[1] + 3, cy - 1.05, 1.15, 2.4, 0xd7d9d2, 10);
      cylinder(c[0] - 4, c[1] + 3, cy + 1.35, 1.2, .12, 0x6d706c, 10);
      if (detail && !low) {
        for (let k = 0; k < 7; k++) box(c[0] - 18 + k * 1.5, cy - 1.05, c[1] + 4, 1.2, .9 + .12 * k, .05, 0x1d2a3d, -.5);
        for (let k = 0; k < 4; k++) box(c[0] + 14 + k * 2.2, cy - .6, c[1] - 6, 1.7, .6, 1.2, 0xc9ccc7);
        box(c[0] + 14, cy - 1.05, c[1] + 4, .08, 6.5, .08, 0x777c7e);
        box(c[0] + 14, cy + 4.5, c[1] + 4, 1.6, .06, .06, 0x777c7e)
      }
    });
    // Signboard on the roof edge facing the N-357 (the west end) and the street.
    const sign = document.createElement('canvas');
    sign.width = 1024; sign.height = 160;
    const g = sign.getContext('2d');
    g.fillStyle = '#7a3a2a'; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#f2f0e8';
    g.font = '600 62px "Barlow","Segoe UI",Arial'; g.textAlign = 'center';
    g.fillText('HOTEL CALIMA', 512, 78);
    g.font = '500 40px "Barlow","Segoe UI",Arial';
    g.fillText('habitaciones con terraza', 512, 130);
    g.strokeStyle = '#f2f0e8'; g.lineWidth = 5; g.strokeRect(10, 10, 1004, 140);
    const texture = new T.CanvasTexture(sign);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    // North face (the street side), standing on the parapet and facing -Z.
    const sx = -625, sz = -2116.2, top = G(sx, sz) + .12 + 4.1 + 6 * 3.05 + .15 + .85;
    const board = new T.Mesh(new T.PlaneGeometry(14, 1.5), new T.MeshBasicMaterial({
      map: texture, polygonOffset: true, polygonOffsetFactor: -1
    }));
    board.rotation.y = PI;
    board.position.set(sx, top, sz);
    board.updateMatrix();
    board.matrixAutoUpdate = false;
    board.layers.set(2);
    waterfrontSigns.push({ label: board, cell: key(sx, sz) });
    scene.add(board)
  }

  // Pool terrace south of the hotel (the cadastre has a low annex there).
  const POOL_DECK = rect(-600, -2092.2, 26, 8, 0), PX = -600, PZ = -2092.2;
  site(PX, PZ, detail => {
    const y = max(G(-613, -2096), G(-587, -2088.5)) + .12;
    polygon(POOL_DECK, y, 0xdad2bf);
    // Pool basin 14 x 4, water just under the coping.
    quad([PX - 7, y + .03, PZ - 2], [PX + 7, y + .03, PZ - 2], [PX + 7, y + .03, PZ + 2], [PX - 7, y + .03, PZ + 2], 0x41a9c4);
    for (const s of [-1, 1]) box(PX, y, PZ + s * 2.15, 14.6, .1, .3, 0xf0ede4);
    for (const s of [-1, 1]) box(PX + s * 7.15, y, PZ, .3, .1, 4.3, 0xf0ede4);
    if (detail && !low) {
      const r = generator(55);
      for (let k = 0; k < 7; k++) {
        const lx = -611 + k * 3.4, lz = -2089.4;
        box(lx, y, lz, 1.9, .3, .7, 0xf2efe6, .02);
        box(lx + .6, y + .2, lz, .8, .06, .7, 0xe6e2d8, .5);
        if (k % 2 === 0) {
          const col = choose(r, [0x1d5d8f, 0xe3dac4, 0xb2432f]);
          cylinder(lx + 1.5, lz - .2, y, .04, 2.2, 0xd8d6cf, 5);
          for (let q = 0; q < 8; q++) {
            const a = q * PI / 4, b = a + PI / 4;
            tri([lx + 1.5, y + 2.55, lz - .2], [lx + 1.5 + 1.3 * cos(a), y + 2.15, lz - .2 + 1.3 * sin(a)],
              [lx + 1.5 + 1.3 * cos(b), y + 2.15, lz - .2 + 1.3 * sin(b)], col, q % 2 ? 1 : .85)
          }
        }
      }
    }
  });
  // Glass balustrade round the terrace and a thatched pool bar.
  for (const [a, b] of [[[-613, -2088.2], [-587, -2088.2]], [[-587, -2088.2], [-587, -2096]]]) wall(a[0], a[1], b[0], b[1], 1.1, 0xcfe0e0, .06, true);
  site(-589.5, -2090.8, () => {
    const y = G(-589.5, -2090.8);
    box(-589.5, y, -2090.8, 3.2, 2.4, 2.6, 0xd9cbb0, .02);
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3, b = a + PI / 3;
      tri([-589.5, y + 3.5, -2090.8], [-589.5 + 2.8 * cos(a), y + 2.4, -2090.8 + 2.6 * sin(a)], [-589.5 + 2.8 * cos(b), y + 2.4, -2090.8 + 2.6 * sin(b)], i % 2 ? 0xb99a5e : 0xa88747)
    }
  });
  localObstacle(rect(-589.5, -2090.8, 3.2, 2.6, .02), 'wall');

  // --------------------------------------------------------- terraced flats --
  // Three rows of flats on the plateau; each row steps down a storey towards
  // the sea. Blocks: [cx, cz, length, depth, floors, palette].
  const BLOCKS = [
    [-596, -2079, 32, 13.5, 4, 0], [-566, -2079, 20, 13.5, 4, 3],
    [-596, -2058, 32, 13, 3, 1], [-566, -2058, 20, 13, 3, 5],
    [-596, -2037.5, 32, 12, 3, 2], [-566, -2037.5, 20, 12, 3, 4]
  ];
  for (const [cx, cz, len, dep, floors, tone] of BLOCKS) {
    const ring = rect(cx, cz, len, dep, 0);
    localObstacle(ring, 'building');
    site(cx, cz, detail => {
      const r = extrude(ring, {
        floors, gh: 3.1, cell: tone, balcony: true, doors: true,
        glass: () => false
      }, detail);
      polygon(ring, r.H, 0xb8b1a4);
      gable({ cx, cz, len, dep, a: 0 }, r.H, 2.5 + (dep - 12) * .35, wallTone[tone], detail);
      // Stair core on the north face, with its own roof.
      const sx = cx + (len > 25 ? -3 : 0), sz = cz - dep / 2 - 1.1;
      box(sx, r.base, sz, 3.4, r.H - r.base + .6, 2.2, wallTone[tone]);
      box(sx, r.H + .6, sz, 3.8, .2, 2.6, 0xe8e0cc);
      if (detail && !low) {
        const f = frontTint.length;
        front([sx - 1.1, r.base + 1, sz - 1.12], [sx + 1.1, r.base + 1, sz - 1.12], [sx + 1.1, r.H - .6, sz - 1.12], [sx - 1.1, r.H - .6, sz - 1.12], 61, 1, floors - 1, .92);
        tint(f, .86, 1.08, .88)
      }
    })
  }
  // Courtyard lanes and gardens are painted; low walls enclose each row.
  const LANES = [[-620, -2072, -552, -2065], [-620, -2051.5, -552, -2044]];
  wall(-613.5, -2030.2, -553.5, -2030.2, 1.0, 0xf1ece0, .22, true);

  // ---------------------------------------------------------- parked cars --
  {
    const r = generator(4177);
    // Rows beside the lanes and on the hotel car park.
    for (const [z, x0, x1] of [[-2069.3, -617, -555], [-2048.6, -617, -555]])
      for (let x = x0; x < x1; x += 5.1) if (r() < .62) car(x + (r() - .5) * .5, z, 0 + (r() < .5 ? 0 : PI), choose(r, paints));
    // Hotel car park: bays of 2.6 m in two facing rows.
    for (let k = 0; k < 9; k++) for (const [z, a] of [[-2121.5, PI / 2], [-2111.5, -PI / 2]]) {
      if (r() < .45) continue;
      car(-584 + k * 2.65, z, a, choose(r, paints))
    }
    // Cars on the forecourt road and beside the hotel's west garden.
    for (const [x, z, a] of [[-644, -2122.4, .02], [-632, -2121.6, .03], [-670, -2100, 1.57]]) if (roadGap(x, z) > 1.6) car(x, z, a, choose(r, paints))
  }

  // ----------------------------------------------- belvedere and the stair --
  // Platform at the plateau edge with a railing to the sea, benches and lamps.
  const TERRACE = { x0: -546, x1: -518, z0: -2124, z1: -2108 };
  {
    const T0 = TERRACE, cx = (T0.x0 + T0.x1) / 2, cz = (T0.z0 + T0.z1) / 2;
    const y = max(G(T0.x0, T0.z0), G(T0.x0, T0.z1)) + .12;
    site(cx, cz, detail => {
      // Slab with a skirt walling the slope on the sea and south sides.
      quad([T0.x0, y, T0.z0], [T0.x1, y, T0.z0], [T0.x1, y, T0.z1], [T0.x0, y, T0.z1], 0xcbbfa8);
      for (const [ax, az, bx, bz] of [[T0.x1, T0.z0, T0.x1, T0.z1], [T0.x0, T0.z1, T0.x1, T0.z1], [T0.x0, T0.z0, T0.x1, T0.z0]]) {
        const n = 6;
        for (let i = 0; i < n; i++) {
          const x0 = ax + (bx - ax) * i / n, z0 = az + (bz - az) * i / n, x1 = ax + (bx - ax) * (i + 1) / n, z1 = az + (bz - az) * (i + 1) / n;
          quad([x0, G(x0, z0) - .5, z0], [x1, G(x1, z1) - .5, z1], [x1, y, z1], [x0, y, z0], 0xa59d8c, .92)
        }
      }
      if (detail) {
        for (let x = T0.x0 + 2; x < T0.x1; x += 2) quad([x - .01, y + .006, T0.z0], [x + .01, y + .006, T0.z0], [x + .01, y + .006, T0.z1], [x - .01, y + .006, T0.z1], 0xa49c8a);
        for (let z = T0.z0 + 2; z < T0.z1; z += 2) quad([T0.x0, y + .006, z - .01], [T0.x1, y + .006, z - .01], [T0.x1, y + .006, z + .01], [T0.x0, y + .006, z + .01], 0xa49c8a)
      }
      // Steel and timber balustrade on the east edge and half of the south and north.
      const runs = [[T0.x1 - .2, T0.z0 + .2, T0.x1 - .2, T0.z1 - .2], [T0.x0 + 8, T0.z1 - .2, T0.x1 - .2, T0.z1 - .2], [T0.x0 + 8, T0.z0 + .2, T0.x1 - 3.6, T0.z0 + .2]];
      for (const [ax, az, bx, bz] of runs) {
        const L = hypot(bx - ax, bz - az), n = max(1, Math.round(L / 1.9));
        for (let i = 0; i <= n; i++) box(ax + (bx - ax) * i / n, y, az + (bz - az) * i / n, .07, 1.08, .07, steel);
        for (const hh of detail ? [.35, .6, .85] : [.5]) quad([ax, y + hh, az], [bx, y + hh, bz], [bx, y + hh + .02, bz], [ax, y + hh + .02, az], 0xa9aeab);
        quad([ax, y + 1.08, az - .05], [bx, y + 1.08, bz - .05], [bx, y + 1.08, bz + .05], [ax, y + 1.08, az + .05], timber)
      }
      // Information board and a coin telescope.
      box(T0.x1 - 1.2, y, cz + 3, .12, 1.3, 1.6, 0x35566e);
      box(T0.x1 - 1.14, y + 1.3, cz + 3, .2, .08, 1.7, 0x2b2f31);
      box(T0.x1 - 1, y, cz - 2.5, .22, 1.35, .22, 0x2f4a60);
      box(T0.x1 - .85, y + 1.35, cz - 2.5, .6, .18, .2, 0x2f4a60, .3)
    });
    for (const z of [cz - 4, cz, cz + 4]) bench(T0.x1 - 2.4, z, PI / 2 - .0);
    lamp(T0.x0 + 2, T0.z0 + 1, 0);
    lamp(T0.x0 + 2, T0.z1 - 1, 0);
    lamp(T0.x1 - 2.5, cz, PI);
    bin(T0.x0 + 3.5, T0.z1 - 1);
    // The platform is solid except for its open sides.
    localObstacle([T0.x1 - .1, T0.z0 + 3, T0.x1 - .1, T0.z1], 'wall');
    // Stair from the south-east corner down the slope to the beach.
    const STAIR = [[T0.x1 - 1, T0.z0], [-506, -2127], [-496, -2128.5], [-488, -2128]];
    site(-495, -2126, () => {
      along(STAIR, .62, (x, z, a) => {
        const gy = G(x, z), ox = cos(a + PI / 2), oz = sin(a + PI / 2);
        box(x, gy - .3, z, .62, .35, 2.1, 0xb7b1a4, a);
        quad([x - ox * 1.1, gy + .06, z - oz * 1.1], [x + ox * 1.1, gy + .06, z + oz * 1.1], [x + ox * 1.1 + cos(a) * .3, gy + .06, z + oz * 1.1 + sin(a) * .3], [x - ox * 1.1 + cos(a) * .3, gy + .06, z - oz * 1.1 + sin(a) * .3], 0xc4beb0)
      });
      let k = 0;
      along(STAIR, 3.1, (x, z, a) => {
        if (k++ === 0) return;
        for (const s of [-1.15, 1.15]) {
          const px = x + cos(a + PI / 2) * s, pz = z + sin(a + PI / 2) * s, gy = G(px, pz);
          box(px, gy, pz, .07, 1.05, .07, steel)
        }
      });
    });
  }

  // ---------------------------------------------------------- the boardwalk --
  const BOARD = [[-488, -2128], [-474, -2129.5], [-463, -2128.5], [-456, -2126]];
  site(-444, -2132, detail => {
    along(BOARD, 1.0, (x, z, a) => {
      const y = G(x, z) + .32, ox = cos(a + PI / 2), oz = sin(a + PI / 2);
      for (let k = 0; k < 2; k++) {
        const x0 = x + cos(a) * .5 * k, z0 = z + sin(a) * .5 * k;
        quad([x0 - ox * 1.5, y, z0 - oz * 1.5], [x0 + ox * 1.5, y, z0 + oz * 1.5], [x0 + ox * 1.5 + cos(a) * .46, y, z0 + oz * 1.5 + sin(a) * .46], [x0 - ox * 1.5 + cos(a) * .46, y, z0 - oz * 1.5 + sin(a) * .46], k ? 0xb5895a : 0xa5794b)
      }
      quad([x - ox * 1.5, y - .3, z - oz * 1.5], [x + ox * 1.5, y - .3, z + oz * 1.5], [x + ox * 1.5, y, z + oz * 1.5], [x - ox * 1.5, y, z - oz * 1.5], 0x6d5238, .75)
    });
    // Posts and rope rails on the sea side.
    let i = 0;
    along(BOARD, 3, (x, z, a) => {
      const ox = cos(a + PI / 2), oz = sin(a + PI / 2), y = G(x, z) + .32;
      for (const s of [-1.5, 1.5]) cylinder(x + ox * s, z + oz * s, y - .05, .045, 1.0, 0x7d5d3b, 5);
      if (detail && !low && i++ > 0) for (const s of [-1.5, 1.5]) {
        const px = x - cos(a) * 3 + ox * s, pz = z - sin(a) * 3 + oz * s;
        quad([px, y + .85, pz], [x + ox * s, y + .85, z + oz * s], [x + ox * s, y + .9, z + oz * s], [px, y + .9, pz], 0xd5c9aa)
      }
    });
    // Landing stairs down to the sand every thirty metres.
    for (const t of [12, 26]) {
      let found = null;
      along(BOARD, 1e9, (x, z, a) => { found = [x, z, a] }, t);
      if (!found) continue;
      const [x, z, a] = found, ox = cos(a + PI / 2), oz = sin(a + PI / 2);
      for (let s = 1; s <= 3; s++) {
        const px = x + ox * (1.5 + s * .55), pz = z + oz * (1.5 + s * .55);
        box(px, G(px, pz) + .32 - s * .1, pz, .55, .1, 2.2, 0xa5794b, a)
      }
    }
  });
  along(BOARD, 16, (x, z, a) => lamp(x + cos(a + PI / 2) * 1.9, z + sin(a + PI / 2) * 1.9, a));
  for (const t of [8, 22]) along(BOARD, 1e9, (x, z, a) => bench(x - cos(a + PI / 2) * 1.9, z - sin(a + PI / 2) * 1.9, a), t);
  

  // ----------------------------------------------------- planting and dunes --
  {
    const r = generator(9071);
    const placed = [];
    const free = (x, z, rad, gap) => roadGap(x, z) > gap && !placed.some(([a, b, q]) => hypot(a - x, b - z) < rad + q) &&
      !(HOTEL && insideRing(x, z, HOTEL)) && !BLOCKS.some(([cx, cz, l, d]) => abs(x - cx) < l / 2 + 2.5 && abs(z - cz) < d / 2 + 3);
    // Umbrella pines and oleander on the embankment between the N-357 and the
    // hotel street, and in the green wedge inside the ramp.
    for (let z = -2138; z < -2034; z += 7.5) for (const x0 of [-686, -678, -672]) {
      const x = x0 + (r() - .5) * 3.5, zz = z + (r() - .5) * 4;
      if (r() < .4 || !free(x, zz, 3.2, 4.2) || !inZone(x, zz)) continue;
      placed.push([x, zz, 3.2]);
      pine(x, zz, 8 + r() * 5, r)
    }
    for (let z = -2136; z < -2036; z += 4.6) for (const x0 of [-690.5, -664.2]) {
      const x = x0 + (r() - .5) * 1.2, zz = z + (r() - .5) * 2;
      if (!free(x, zz, 1, 3.6) || r() < .3) continue;
      placed.push([x, zz, 1.1]);
      shrub(x, zz, .9 + r() * .5, choose(r, [0x4e6e3a, 0x5a7d41, 0x3f5e33]), r() < .55 ? choose(r, [0xd96a8b, 0xf0dbe1, 0xc94f72]) : 0)
    }
    // The west park inside the N-357 loop.
    const PARK = [-750, -2066, -756, -2073, -762, -2121, -734, -2124, -723, -2118, -715, -2106, -710, -2091, -711, -2052, -713, -2030, -740, -2030];
    for (let i = 0; i < 90; i++) {
      const x = -762 + r() * 50, z = -2124 + r() * 94;
      if (!insideRing(x, z, PARK) || !free(x, z, 3.4, 5.2) || !inZone(x, z)) continue;
      placed.push([x, z, 3.4]);
      pine(x, z, 9 + r() * 5, r)
    }
    for (let i = 0; i < 70; i++) {
      const x = -762 + r() * 50, z = -2124 + r() * 94;
      if (!insideRing(x, z, PARK) || !free(x, z, .9, 4.6) || !inZone(x, z)) continue;
      placed.push([x, z, .9]);
      if (r() < .4) agave(x, z, .8 + r() * .5);
      else shrub(x, z, .8 + r() * .7, choose(r, [0x56753d, 0x6a8a45, 0x405e35]), r() < .4 ? 0xe8c64a : 0)
    }
    // Hotel garden: palms and hedges along the west and south fronts.
    for (const [x, z] of [[-658, -2095.5], [-659, -2108], [-657, -2088], [-612, -2089.5], [-588, -2086.5]]) {
      if (roadGap(x, z) < 2.2) continue;
      add(x, z, () => palm(x, z, 7 + r() * 2.4));
      solidCircle(x, z, .3)
    }
    for (let z = -2116; z < -2090; z += 2.4) {
      shrub(-657.6, z, .75, 0x4e6e3a, r() < .4 ? 0xf0dbe1 : 0)
    }
    // Courtyard trees and gardens between the rows.
    for (const row of [-2090, -2068.6, -2047.3]) for (let x = -614; x < -552; x += 9) {
      if (r() < .3) continue;
      const z = row + (r() - .5) * .8;
      if (!free(x, z, 1.8, 2)) continue;
      placed.push([x, z, 1.8]);
      add(x, z, () => { cylinder(x, z, 0, .14, 2.4, 0x6c5642, 5); blob(x, 2.2, z, 1.4, 1.2, 1.4, 0x6f8e42, 6) })
    }
    // Dune planting, tufts of marram and agave on the sand behind the beach.
    for (let i = 0; i < 160; i++) {
      const x = -496 + r() * 90, z = -2139 + r() * 29, e = G(x, z);
      if (e < .8 || e > 5 || x > -420 || roadGap(x, z) < 7) continue;
      // Keep the boardwalk and its stair clear.
      let near = Infinity;
      along(BOARD, 1.5, (px, pz) => { near = min(near, hypot(px - x, pz - z)) });
      if (near < 3) continue;
      if (r() < .22) agave(x, z, .7 + r() * .6);
      else if (r() < .35) shrub(x, z, .55 + r() * .4, choose(r, [0x8b9a5a, 0x7a8b4f, 0xa2a869]), 0);
      else grass(x, z, .55 + r() * .5)
    }
  }

  // -------------------------------------------------------------- ground --
  // Sand, courtyard lanes, lawns, car park markings, pool deck, paths.
  const trace = (c, poly) => { c.beginPath(); for (let i = 0; i < poly.length; i += 2) c.lineTo(poly[i], poly[i + 1]); c.closePath() };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > BOUNDS.x1 + 20 || x + 120 < BOUNDS.x0 - 20 || z > BOUNDS.z1 + 10 || z + 120 < BOUNDS.z0 - 10) return;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    const clip = (a, b, A, B) => !(A < x || a > x + 120 || B < z || b > z + 120);
    // Embankment grass on the verge of the N-357 and under the hotel.
    if (clip(-692, -2138, -660, -2034)) {
      c.fillStyle = '#8c9f62';
      for (let Z = -2138; Z < -2034; Z += 1.5) {
        let run = null;
        for (let X = -692; X <= -664; X += 1.5) {
          const ok = X < -664 && roadGap(X + .75, Z + .75) > 2.4;
          if (ok && run === null) run = X;
          if (!ok && run !== null) { c.fillRect(run, Z, X - run, 1.56); run = null }
        }
      }
    }
    // Lawns round each block: a garden ring beneath the walls.
    for (const [cx, cz, len, dep] of BLOCKS) {
      if (!clip(cx - len / 2 - 8, cz - dep / 2 - 8, cx + len / 2 + 8, cz + dep / 2 + 8)) continue;
      trace(c, rect(cx, cz, len, dep, 0));
      c.lineWidth = 7; c.strokeStyle = '#9aa772'; c.stroke();
      c.lineWidth = 2.4; c.strokeStyle = '#e4dccb'; c.stroke()
    }
    // Courtyard lanes: asphalt with kerbs and a white centre dash.
    for (const [x0, z0, x1, z1] of LANES) {
      if (!clip(x0, z0, x1, z1)) continue;
      c.fillStyle = '#d4cec0'; c.fillRect(x0 - .1, z0 - .35, x1 - x0 + .2, z1 - z0 + .7);
      c.fillStyle = '#6f7378'; c.fillRect(x0, z0, x1 - x0, z1 - z0);
      if (detail) {
        c.strokeStyle = '#d9d8cf'; c.lineWidth = .1; c.setLineDash([2, 2.4]);
        c.beginPath(); c.moveTo(x0, (z0 + z1) / 2); c.lineTo(x1, (z0 + z1) / 2); c.stroke(); c.setLineDash([])
      }
    }
    // Access lane from the street end to the hotel car park.
    if (clip(-608, -2123, -586, -2114)) { c.fillStyle = '#6f7378'; c.fillRect(-607, -2121.7, 20, 4.6) }
    // Hotel car park and its bays.
    if (clip(-588, -2126, -560, -2106)) {
      c.fillStyle = '#6a6e73'; c.fillRect(-588, -2126, 28, 20);
      c.fillStyle = '#d4cec0'; c.fillRect(-588.3, -2126.3, 28.6, .3); c.fillRect(-588.3, -2106.3, 28.6, .3);
      if (detail) {
        c.fillStyle = '#e1e0d8';
        for (let k = 0; k < 11; k++) { c.fillRect(-587.4 + k * 2.65, -2124.5, .09, 4.8); c.fillRect(-587.4 + k * 2.65, -2114.3, .09, 4.8) }
      }
    }
    // Hotel pavement in front of the lobby, and the west garden path.
    if (clip(-650, -2127, -600, -2113)) {
      c.fillStyle = '#d6cdb9'; c.fillRect(-645, -2118.2, 38, 1.9);
      c.fillStyle = '#c9bfa8'; c.fillRect(-628, -2118.6, 6, 2.2);
      c.strokeStyle = '#d9d0bc'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(-663, -2108); c.lineTo(-656, -2112); c.lineTo(-656, -2118); c.stroke()
    }
    // Belvedere approach: paved path from the street end to the platform.
    if (clip(-610, -2124, -516, -2108)) {
      c.strokeStyle = '#bdb4a2'; c.lineWidth = 4.4;
      c.beginPath(); c.moveTo(-606, -2119); c.lineTo(-560, -2118); c.lineTo(-546, -2117); c.stroke();
      c.strokeStyle = '#d3cbb9'; c.lineWidth = 3.6; c.stroke()
    }
    // Sand beach and dunes behind it: only where the ground is low and flat.
    if (clip(-515, -2140, -410, -2106)) {
      const sand = ['#eadfc4', '#e5d8b9', '#efe5cd', '#e0d3b4'];
      for (let Z = max(floor(z / 2) * 2, -2140); Z < min(z + 120, -2106); Z += 2)
        for (let X = max(floor(x / 2) * 2, -515); X < min(x + 120, -410); X += 2) {
          const e = G(X + 1, Z + 1);
          if (e < .3 || e > 5.5 || roadGap(X + 1, Z + 1) < 3) continue;
          c.fillStyle = sand[(floor(X / 2) * 7 + floor(Z / 2) * 3 & 3)];
          c.fillRect(X, Z, 2.06, 2.06)
        }
      // Beach access paths: worn sand tracks from the boardwalk to the water.
      c.strokeStyle = '#f2e9d2'; c.lineWidth = 1.4;
      for (const [ax, az, bx, bz] of [[-474, -2127.5, -470, -2121], [-463, -2126.5, -459, -2120]]) {
        c.beginPath(); c.moveTo(ax, az); c.lineTo(bx, bz); c.stroke()
      }
      // Boardwalk shadow line under the deck.
      c.strokeStyle = '#4b3d2c33'; c.lineWidth = 3.8;
      c.beginPath();
      BOARD.forEach(([px, pz], i) => i ? c.lineTo(px, pz) : c.moveTo(px, pz));
      c.stroke()
    }
    // Pool terrace slab (paint reaches the deck edge).
    if (clip(-614, -2097, -586, -2088)) { trace(c, POOL_DECK); c.fillStyle = '#d9d0bb'; c.fill() }
    c.restore()
  };

  return { inZone, BOUNDS }
})();

export { mirador };
