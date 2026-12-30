import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, floor, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { insideRing, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { add, box, cells, col, cylinder, polygon, quad, tri } from '../scene/world.js';
import { grove, palm, tuft } from '../scene/vegetation.js';
import { front, frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { laneGap, parkingColors } from '../scene/streets.js';
import { seat, tube } from '../scene/waterfront.js';
import { roadWidth } from '../scene/markings.js';
import { streetPoint } from './paseo.js';
register({ get italia() { return italia } });

// The headland north of the Cámara de Comercio, from the roundabout at the
// end of the Paseo de la Cornisa to the landfall of the Acceso Norte bridge:
// the Avenida de Italia plateau between the N-357 and the bay, down to Punta
// Paredones. Footprints are cadastral (city.js), the ground profile is the IGN
// surface (a levelled platform at 18 m carries the athletics ground, the
// reservoir stands on the 16 m terrace above the cliff) and the layout follows
// an aerial view of the area. Facades reuse the shared panel sheet; no
// photograph or texture is bundled. Everything not measured -- the stand, the
// court furniture, the roofs -- is an interpretation.
const italia = (() => {
  const G = (x, z) => elevation(x, z);
  // A private generator, so the district never consumes the shared sequence
  // that places the rest of the city's trees and parked cars.
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const hashed = (x, z) => generator(floor(x * 7.3) * 7919 ^ floor(z * 5.1));
  const choose = (r, list) => list[floor(r() * list.length)];
  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // Bounds of the district. The Cámara plot ends at z -1437 and the Acceso
  // Norte landfall begins at z -2186.
  const BOX = { x0: -748, x1: -440, z0: -2186, z1: -1437 };
  const inBox = (x, z) => x > BOX.x0 && x < BOX.x1 && z > BOX.z0 && z < BOX.z1;
  // El Mirador (mirador.js) owns the hotel, its annex and the terraced flats
  // on the plateau; nothing of the ground, lawn or planting is drawn there.
  const MIR = { x0: -770, x1: -440, z0: -2140, z1: -2030 };
  const inMir = (x, z) => x > MIR.x0 && x < MIR.x1 && z > MIR.z0 && z < MIR.z1;
  // The old municipal cemetery (cementerio.js) fills the plot east of the
  // Carretera Cementerio (road (-716,-1671) to (-684,-1487)): a walled block
  // about 90 m by 150 m that follows the road, ending 25-30 m short of the
  // promenade. Nothing of this district is drawn inside it; the ground is one
  // flat terrace at 19 m.
  const CEMETERY = [[-712, -1700], [-622, -1700], [-586, -1495], [-676, -1495]];
  const inCem = (x, z, pad = 0) => {
    let inside = false;
    for (let i = 0, j = CEMETERY.length - 1; i < CEMETERY.length; j = i++) {
      const [a, b] = CEMETERY[i], [c, d] = CEMETERY[j];
      if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside
    }
    if (inside || !pad) return inside;
    return [[-pad, 0], [pad, 0], [0, -pad], [0, pad]].some(([u, v]) => inCem(x + u, z + v))
  };
  const MIRADOR_LOTS = ['-614,-2096', '-613.9,-2097.2',
    // The business centre next to the Cámara (zonafranca.js).
    '-644,-1474.5', '-661.7,-1466.4', '-585.7,-1483'];

  // Car parks (axis-aligned), used for markings and to keep planting out.
  const LOTS = [[-745, -1847, -722, -1806]];
  const inLot = (x, z) => LOTS.some(([a, b, c, d]) => x > a - 2 && x < c + 2 && z > b - 2 && z < d + 2);

  // ----------------------------------------------------- the levelled ground --
  // The IGN surface is a lumpy 14-22 m slope here. The six-metre grid is
  // regraded once, at load, into three flat terraces joined by smooth
  // embankments: the promenade at 14.6 m (the level at which the Cámara's shore
  // path ends), the plateau of the stadium, the sports hall and the housing at
  // 18 m, and the complex plateau with its car park at 19 m. Road corridors,
  // the Mirador, the Cámara plot, the sea and the cemetery side of the avenue
  // keep the original grid, and the free nodes between them are relaxed to a
  // smooth surface so every edge meets its neighbour without a step.
  const HP = 14.6, HA = 18, HB = 19;
  const CAMARA_END = [-565.5, -1460.2];
  // The path hugs the top of the green slope; smooth the raw edge into an axis.
  const AX = (() => {
    const zs = [], xs = [];
    for (let z = -1466; z >= -1976; z -= 6) {
      let x = -700;
      while (x < -380 && G(x, z) >= 12) x += 1;
      zs.push(z); xs.push(x - 11)
    }
    for (let pass = 0; pass < 80; pass++) for (let i = 1; i < xs.length - 1; i++) xs[i] = (xs[i - 1] + 2 * xs[i] + xs[i + 1]) / 4;
    const out = [CAMARA_END.slice()];
    zs.forEach((z, i) => {
      // Leave the Cámara along its own heading, then follow the shore.
      const w = max(0, min(1, (CAMARA_END[1] - z) / 80)), line = CAMARA_END[0] + (CAMARA_END[1] - z) * .381;
      out.push([line * (1 - w) + xs[i] * w, z])
    });
    return out
  })();
  const axisDist = (x, z) => {
    let best = Infinity;
    for (let i = 0; i < AX.length - 1; i++) {
      const [a, b] = AX[i], [c, d] = AX[i + 1], u = c - a, v = d - b, l2 = u * u + v * v;
      const t = max(0, min(1, ((x - a) * u + (z - b) * v) / l2));
      best = min(best, hypot(x - a - u * t, z - b - v * t))
    }
    return best
  };
  const axisX = z => {
    for (let i = 0; i < AX.length - 1; i++) if (z <= AX[i][1] && z >= AX[i + 1][1])
      return AX[i][0] + (AX[i + 1][0] - AX[i][0]) * (AX[i][1] - z) / (AX[i][1] - AX[i + 1][1]);
    return AX[AX.length - 1][0]
  };
  (function levelGround() {
    if (typeof elevations === 'undefined' || !elevations) return;
    const NX0 = -744, NX1 = -474, NZ0 = -2028, NZ1 = -1458;
    const nx = (NX1 - NX0) / 6 + 1, nz = (NZ1 - NZ0) / 6 + 1;
    const H = new Float32Array(nx * nz), free = new Uint8Array(nx * nz), floor0 = new Float32Array(nx * nz).fill(-99);
    const k = (i, j) => (NX0 + 6 * i + 10560) / 6 + ((NZ0 + 6 * j + 9240) / 6) * gridWidth;
    // The avenue and the cemetery side of it are not this district's ground.
    const avenue = z => -737 + .223 * (z + 1720);
    const apart = (h, extra) => !h || h.dist > roadWidth(h.s) * .5 + 7 + extra;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = NX0 + 6 * i, z = NZ0 + 6 * j, o = j * nx + i, e = elevations[k(i, j)] * .05;
      H[o] = e;
      if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1 || e < 3 || inMir(x, z) || (z > -1752 && x < avenue(z) + 10) ||
        !apart(nearest(x, z), 0)) continue;
      const ax = axisX(z), far = apart(nearest(x, z), 12);
      if (axisDist(x, z) <= 7 && z <= -1464 && z >= -1972) { H[o] = HP; continue }
      if (inCem(x, z) && apart(nearest(x, z), 3)) { H[o] = HB; continue }
      if (far && x <= ax - 24) {
        if (z <= -1770 && z >= -1992 && x >= -730) { H[o] = HA; continue }
        if (z >= -1752 && z <= -1506 && x >= avenue(z) + 30) { H[o] = HB; continue }
      }
      free[o] = 1;
      // Seaward of the promenade the shore keeps its own height: the slope is
      // never cut below the original ground, only capped at the promenade level.
      if (x > ax) floor0[o] = min(e, HP)
    }
    // Terrace and protected nodes keep their height; relax the free ones.
    for (let it = 0; it < 2500; it++) for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = j * nx + i;
      if (free[o]) H[o] = max(floor0[o], H[o] + (((H[o - 1] + H[o + 1] + H[o - nx] + H[o + nx]) / 4) - H[o]) * 1.7)
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v = Math.round(H[j * nx + i] * 20);
      if (v !== elevations[k(i, j)]) elevations[k(i, j)] = v
    }
  })();

  const concrete = 0xa9a79e, concreteDark = 0x77766f, steel = 0x9aa09f, white = 0xeeeee8;

  // ------------------------------------------------------- the cadastre --
  // Footprints of the district, replaced here. roam.js still blocks them.
  const lots = new Map(), skipped = new Map();
  for (const [h, p, style] of buildings) {
    let cx = 0, cz = 0;
    for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1] }
    cx /= p.length / 2; cz /= p.length / 2;
    if (cx > -700 && cx < BOX.x1 && cz > BOX.z0 && cz < BOX.z1 && !MIRADOR_LOTS.includes(p[0] + ',' + p[1]))
      (inCem(cx, cz) ? skipped : lots).set(p[0] + ',' + p[1], { h, p, style, cx, cz })
  }
  const generic = hub.building;
  hub.building = (h, p, detail, style) => {
    if (lots.has(p[0] + ',' + p[1]) || skipped.has(p[0] + ',' + p[1])) return;
    return generic(h, p, detail, style)
  };

  const ringArea = p => {
    let a = 0;
    for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1] }
    return a / 2
  };

  // What each lot is, from where it stands along the avenue.
  function roleOf(b) {
    if (b.cz > -1500) return 'complex';
    if (b.cz > -1800) return 'hut';
    if (b.cz > -1910) return 'sports';
    if (b.cz > -2062) return 'depot';
    return 'admin'
  }
  const PALETTE = {
    complex: { ids: [4, 0], band: 0x8b3d31, roof: 0x7b7f80, plinth: 0x8b8578 },
    admin: { ids: [7, 2], band: 0x45607a, roof: 0x8a8e8c, plinth: 0x827c70 },
    depot: { ids: [36, 34], band: 0x5b6670, roof: 0xa4a8a3, plinth: 0x8a8578 },
    sports: { ids: [4, 2], band: 0x2a5a9a, roof: 0xb86a4c, plinth: 0x8a8578 },
    hut: { ids: [2, 6], band: 0x9a8a72, roof: 0xb86a4c, plinth: 0x8a8578 }
  };

  // A tiled or corrugated roof over a four-cornered plan, ridge along its
  // longer axis. Corners are [x, z].
  function gable(q, top, rise, tile, wallColor) {
    const len = (a, b) => hypot(q[b][0] - q[a][0], q[b][1] - q[a][1]);
    if (len(0, 1) < len(1, 2)) q = [q[1], q[2], q[3], q[0]];
    const mid = (a, b) => [(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2];
    const m0 = mid(0, 3), m1 = mid(1, 2);
    const V = (p, y) => [p[0], y, p[1]];
    const r0 = V(m0, top + rise), r1 = V(m1, top + rise);
    // Eaves overhang .35 m: push the ridge-side slopes out a touch.
    const out = (p, m, k) => [p[0] + (p[0] - m[0]) * k, p[1] + (p[1] - m[1]) * k];
    const e0 = out(q[0], m0, .1), e3 = out(q[3], m0, .1), e1 = out(q[1], m1, .1), e2 = out(q[2], m1, .1);
    quad(V(e0, top - .25), V(e1, top - .25), r1, r0, tile, .95);
    quad(V(e2, top - .25), V(e3, top - .25), r0, r1, tile, .76);
    tri(V(q[0], top), V(q[3], top), r0, wallColor, .96);
    tri(V(q[1], top), V(q[2], top), r1, wallColor, .86)
  }

  function drawLot(b, detail) {
    const { h, p } = b, role = roleOf(b), pal = PALETTE[role], r = hashed(b.cx, b.cz);
    let top0 = Infinity, F = -Infinity;
    for (let i = 0; i < p.length; i += 2) { const g = G(p[i], p[i + 1]); F = max(F, g); top0 = min(top0, g) }
    F += .15;
    const floors = max(1, Math.round((h - .6) / 3.05)), H = max(3.4, floors * 3.05 + .6);
    const top = F + H, orient = Math.sign(ringArea(p)) || 1;
    const idFor = k => pal.ids[(k + floor(b.cx)) & 1];
    const n = p.length / 2, rect = n === 4;
    const sloped = role === 'hut';
    const roofY = sloped ? top : top - .35;
    let longest = { d: 0 };
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const u = (X - x) / d, v = (Z - z) / d;
      let nx = v * orient, nz = -u * orient;
      if (insideRing((x + X) / 2 + nx * .3, (z + Z) / 2 + nz * .3, p)) { nx = -nx; nz = -nz }
      const pt = (t, y, k = 0) => [x + u * t + nx * k, y, z + v * t + nz * k];
      const light = .8 + .24 * (nz * -.35 - nx * .65);
      const gl = Math.min(G(x, z), G(X, Z)) - .6;
      // Plinth that follows the ground, then the facade, then a coloured band.
      quad(pt(0, gl), pt(d, gl), pt(d, F + .32), pt(0, F + .32), pal.plinth, light);
      if (d < 1.6) { quad(pt(0, F + .32), pt(d, F + .32), pt(d, top), pt(0, top), 0xe3dac8, light); continue }
      const bay = role === 'depot' ? 5.2 : 3.6, cols = max(1, Math.round(d / bay));
      front(pt(0, F + .32), pt(d, F + .32), pt(d, top - .3), pt(0, top - .3), idFor(i >> 1), cols, floors, light,
        orient > 0);
      quad(pt(0, top - .32), pt(d, top - .32), pt(d, top + (sloped ? 0 : .45)), pt(0, top + (sloped ? 0 : .45)),
        pal.band, light * 1.02);
      if (!sloped) {
        // Coping and the inside face of the parapet.
        quad(pt(0, top + .45, .14), pt(d, top + .45, .14), pt(d, top + .45, -.3), pt(0, top + .45, -.3), 0xd7d3c8);
        quad(pt(0, top - .3, -.3), pt(d, top - .3, -.3), pt(d, top + .45, -.3), pt(0, top + .45, -.3), 0xbfbab0, .9)
      }
      if (d > longest.d) longest = { d, x, z, u, v, nx, nz, pt }
    }
    // Roof.
    if (sloped && rect) {
      const q = [];
      for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]);
      gable(q, top, 1.35 + r() * .5, pal.roof, 0xe3dac8)
    } else {
      polygon(p, roofY + (sloped ? 0 : .02), pal.roof);
      if (detail) {
        const bb = [Infinity, Infinity, -Infinity, -Infinity];
        for (let i = 0; i < p.length; i += 2) {
          bb[0] = min(bb[0], p[i]); bb[2] = max(bb[2], p[i]); bb[1] = min(bb[1], p[i + 1]); bb[3] = max(bb[3], p[i + 1])
        }
        const count = min(7, 2 + floor(abs(ringArea(p)) / 220));
        for (let k = 0, tries = 0; k < count && tries < 40; tries++) {
          const x = bb[0] + r() * (bb[2] - bb[0]), z = bb[1] + r() * (bb[3] - bb[1]), s = 1 + r() * 1.3;
          if (![[-s, -s], [s, -s], [s, s], [-s, s]].every(([a, c]) => insideRing(x + a * 1.2, z + c * 1.2, p))) continue;
          k++;
          const roofTop = top - .35;
          if (r() < .55) {
            box(x, roofTop, z, 1.6 * s, .95, 1.1 * s, 0xc9cbc7);
            cylinder(x, z, roofTop + .95, .42 * s, .05, 0x3b4143, 10)
          } else box(x, roofTop, z, 2 + r() * 2, 1.7 + r() * 1.2, 2 + r() * 2, 0xd6d2c6)
        }
      }
    }
    // An entrance on the longest wall: glazed doors under a flat canopy.
    const e = longest;
    if (e.pt && (role === 'complex' || role === 'admin' || role === 'sports') && e.d > 14) {
      const t0 = e.d * .5 - 3.4, t1 = e.d * .5 + 3.4, y0 = F + .32;
      front(e.pt(t0, y0, .06), e.pt(t1, y0, .06), e.pt(t1, y0 + 2.7, .06), e.pt(t0, y0 + 2.7, .06), 61, 3, 1, 1);
      quad(e.pt(t0 - 1, y0 + 3.05, 0), e.pt(t1 + 1, y0 + 3.05, 0), e.pt(t1 + 1, y0 + 3.05, 3), e.pt(t0 - 1, y0 + 3.05, 3), 0x3c4245);
      quad(e.pt(t0 - 1, y0 + 3.05, 3), e.pt(t1 + 1, y0 + 3.05, 3), e.pt(t1 + 1, y0 + 3.3, 3), e.pt(t0 - 1, y0 + 3.3, 3), 0xdedfd9);
      for (const t of [t0 - .8, t1 + .8]) {
        const c = e.pt(t, y0, 2.8);
        cylinder(c[0], c[2], y0, .1, 2.8, 0xbfc2bf, 8)
      }
      // Steps and a ramp up to the door.
      quad(e.pt(t0 - 1, y0 + .02, .02), e.pt(t1 + 1, y0 + .02, .02), e.pt(t1 + 1, y0 + .02, 3.2), e.pt(t0 - 1, y0 + .02, 3.2), 0xb4b0a5)
    }
  }
  for (const b of lots.values()) site(b.cx, b.cz, detail => drawLot(b, detail));

  // ------------------------------------------------------- parked cars --
  // Small, merged car models: the shared fleet is instanced from a list that
  // is closed before this file loads.
  function miniCar(x, z, a, paint, detail) {
    const y = G(x, z) + .05, c = col(paint);
    const dark = 0x1f2326, cabin = 0x303c44;
    box(x, y + .28, z, 1.78, .62, 4.1, paint, a);
    const cx = x + sin(a) * -.18, cz = z + cos(a) * -.18;
    box(cx, y + .9, cz, 1.58, .5, 2.2, cabin, a);
    box(cx, y + 1.38, cz, 1.5, .08, 1.9, paint, a);
    if (detail) {
      for (const [sx, sz] of [[-.8, -1.3], [.8, -1.3], [-.8, 1.3], [.8, 1.3]]) {
        const wx = x + cos(a) * sx - sin(a) * sz, wz = z + sin(a) * sx + cos(a) * sz;
        box(wx, y, wz, .22, .6, .62, dark, a)
      }
    }
    return c
  }
  const carsPlaced = [];
  // Rows of bays along a line from (x, z) at angle a, cars nose-in towards v.
  function bayRow(x, z, a, count, nose, seed, fill = .72) {
    const r = generator(seed), u = [cos(a), sin(a)];
    for (let i = 0; i < count; i++) {
      if (r() > fill) continue;
      const cx = x + u[0] * (i + .5) * 2.6, cz = z + u[1] * (i + .5) * 2.6;
      const heading = a + (r() < .5 ? PI : 0);
      const paint = parkingColors[floor(r() * parkingColors.length)];
      carsPlaced.push([cx, cz, heading, paint]);
      site(cx, cz, detail => miniCar(cx, cz, heading, paint, detail));
      solidBox(cx, cz, 1.82, 4.2, heading, 'vehicle')
    }
  }

  // ---------------------------------------------------- the athletics ground --
  // A six-lane oval of straights S and end radius, with a pitch inside and a
  // covered stand on the hillside to the south. U runs east along the long
  // axis, V south.
  const SC = [-652, -1816], SA = .09, S = 44, R0 = 26, LANE = 1.22, R1 = R0 + 6 * LANE, RF = R1 + 3.2;
  const SU = [cos(SA), sin(SA)], SV = [-sin(SA), cos(SA)];
  const SP = (u, v) => [SC[0] + SU[0] * u + SV[0] * v, SC[1] + SU[1] * u + SV[1] * v];
  const ST = (x, z) => [(x - SC[0]) * SU[0] + (z - SC[1]) * SU[1], (x - SC[0]) * SV[0] + (z - SC[1]) * SV[1]];
  const YS = G(...SC);
  // Capsule boundary points at radius r from the axis.
  function capsule(r, n = 16) {
    const out = [];
    for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; out.push([S / 2 + r * cos(a), r * sin(a)]) }
    for (let i = 0; i <= n; i++) { const a = PI / 2 + PI * i / n; out.push([-S / 2 + r * cos(a), r * sin(a)]) }
    return out
  }
  const inCapsule = (x, z, r) => {
    const [u, v] = ST(x, z), du = max(0, abs(u) - S / 2);
    return hypot(du, v) < r
  };
  const GATE_U = -S / 2 - RF;

  function drawStadium(detail) {
    const Y = YS;
    // ---- perimeter fence: welded mesh 2.4 m, posts every 4.5 m, a gate west.
    const ring = capsule(RF, 14);
    const world = ring.map(([u, v]) => SP(u, v));
    const tint = (first, r, g, b) => { for (let j = first; j < frontTint.length; j += 3) { frontTint[j] *= r; frontTint[j + 1] *= g; frontTint[j + 2] *= b } };
    for (let i = 0; i < world.length; i++) {
      const A = world[i], B = world[(i + 1) % world.length];
      const mu = (ring[i][0] + ring[(i + 1) % ring.length][0]) / 2, mv = (ring[i][1] + ring[(i + 1) % ring.length][1]) / 2;
      const gate = mu < GATE_U + 5 && abs(mv) < 5.5;
      if (!gate) {
        const first = frontTint.length;
        front([A[0], Y + .1, A[1]], [B[0], Y + .1, B[1]], [B[0], Y + 2.5, B[1]], [A[0], Y + 2.5, A[1]], 64,
          hypot(B[0] - A[0], B[1] - A[1]) / 2.5, 1, 1);
        tint(first, .32, 1.3, .6);
        localObstacle([A[0], A[1], B[0], B[1]], 'wall')
      }
      box(A[0], Y, A[1], .1, 2.6, .1, 0x1f4d34)
    }
    if (detail) {
      // Padlocked gate leaves, open outward.
      for (const s of [-1, 1]) {
        const g = SP(GATE_U + .2, s * 5.2), h = SP(GATE_U - 2.8, s * 7.4);
        quad([g[0], Y + .1, g[1]], [h[0], Y + .1, h[1]], [h[0], Y + 2.2, h[1]], [g[0], Y + 2.2, g[1]], 0x1b4630)
      }
    }
    // ---- stand: ten steps of concrete with blue and white seat sections.
    const ROWS = 11, rise = .43, run = .88, v0 = RF + 1.8, len = 66;
    for (let k = 0; k < ROWS; k++) {
      const v = v0 + k * run + run / 2, c = SP(0, v), top = Y + .5 + (k + 1) * rise;
      box(c[0], Y - .5, c[1], len, top - Y + .5, run, concreteDark, SA);
      // Seats on each tread: eight blocks, alternating colours, aisles between.
      const seatY = top;
      for (let s = 0; s < 8; s++) {
        const u = -len / 2 + 4 + s * (len - 8) / 8 + (len - 8) / 16, q = SP(u, v + .08);
        const seat = ((s + k) & 1) ? 0x2a4f9c : 0xe8e9e4;
        box(q[0], seatY, q[1], (len - 8) / 8 - .9, .38, .5, seat, SA)
      }
    }
    // Steps up each aisle and the front wall under the first row.
    const f0 = SP(0, v0 - .25);
    box(f0[0], Y, f0[1], len, 1.15, .3, 0xd9d7cd, SA);
    // Back wall with the press box, and the cantilever roof on slim columns.
    const vb = v0 + ROWS * run + .4, back = SP(0, vb), yb = Y + .5 + ROWS * rise;
    box(back[0], Y - .5, back[1], len + 2, yb - Y + 4.3, .5, 0xc9c6bb, SA);
    const pb = SP(0, vb - .5);
    box(pb[0], yb + 1.7, pb[1], 11, 2.6, 2.2, 0x2a3135, SA);
    const gA = SP(-5.3, vb - 1.6), gB = SP(5.3, vb - 1.6);
    front([gA[0], yb + .65, gA[1]], [gB[0], yb + .65, gB[1]], [gB[0], yb + 2.75, gB[1]], [gA[0], yb + 2.75, gA[1]], 61, 4, 1, 1);
    const roofLow = yb + 2.8, roofHigh = yb + 4.7, vr0 = v0 - .5, vr1 = vb + 1.2;
    const P = (u, v, y) => { const q = SP(u, v); return [q[0], y, q[1]] };
    for (const [u0, u1] of [[-len / 2 - 1, len / 2 + 1]]) {
      quad(P(u0, vr0, roofLow), P(u1, vr0, roofLow), P(u1, vr1, roofHigh), P(u0, vr1, roofHigh), 0xdfe2de, 1.0);
      quad(P(u0, vr0, roofLow - .28), P(u1, vr0, roofLow - .28), P(u1, vr1, roofHigh - .28), P(u0, vr1, roofHigh - .28), 0x6c7270, .85);
      quad(P(u0, vr0, roofLow - .28), P(u1, vr0, roofLow - .28), P(u1, vr0, roofLow), P(u0, vr0, roofLow), 0x2a5a9a, 1);
    }
    for (let u = -len / 2 + 1; u <= len / 2; u += 9.4) {
      const c = SP(u, vb - .7);
      cylinder(c[0], c[1], Y, .17, roofHigh - Y - .3, steel, 8)
    }
    // Stand ends: side walls following the stairs.
    for (const s of [-1, 1]) {
      const c = SP(s * (len / 2 + .3), v0 + ROWS * run / 2);
      box(c[0], Y - .5, c[1], .4, (yb - Y) + .5, ROWS * run + 1.2, 0xc9c6bb, SA)
    }
    solidBox(...SP(0, vb - 4), len + 2, ROWS * run + 4, SA, 'wall');
    // ---- west terrace: a low bank of three steps behind the gate side.
    for (let k = 0; k < 3; k++) {
      const c = SP(0, -RF - 1.6 - k * .9);
      box(c[0], Y - .4, c[1], 30, .4 + .42 * (k + 1), .9, concreteDark, SA)
    }
    // ---- goals, corner flags, dugouts.
    for (const s of [-1, 1]) {
      const gx = s * 45;
      for (const q of [-3.66, 3.66]) { const c = SP(gx, q); cylinder(c[0], c[1], Y, .06, 2.44, white, 6) }
      const a = SP(gx, -3.66), b = SP(gx, 3.66);
      box((a[0] + b[0]) / 2, Y + 2.38, (a[1] + b[1]) / 2, .12, .12, 7.4, white, SA);
      if (detail) {
        const bu = SP(gx + s * 2.2, 0);
        quad([a[0], Y + 2.4, a[1]], [b[0], Y + 2.4, b[1]], [bu[0] + SV[0] * 3.66, Y + .3, bu[1] + SV[1] * 3.66], [bu[0] - SV[0] * 3.66, Y + .3, bu[1] - SV[1] * 3.66], 0xe8e8e4, .55)
      }
    }
    for (const [u, v] of [[-44, -25], [44, -25], [-44, 25], [44, 25]]) {
      const c = SP(u, v);
      cylinder(c[0], c[1], Y, .015, 1.6, 0xeeeeee, 4);
      quad([c[0], Y + 1.6, c[1]], [c[0] + .5, Y + 1.5, c[1]], [c[0] + .5, Y + 1.3, c[1]], [c[0], Y + 1.4, c[1]], 0xd8452a)
    }
    for (const u of [-6, 6]) {
      const c = SP(u, -RF + 1.4);
      box(c[0], Y, c[1], 4.4, .5, .55, 0x35383b, SA);
      box(c[0], Y + 1.5, c[1] - .5, 4.6, .08, 1.6, 0xdfe6e6, SA);
      for (const t of [-2.1, 2.1]) box(c[0] + cos(SA) * t, Y, c[1] + sin(SA) * t, .08, 1.55, .08, steel)
    }
    // ---- floodlight masts at the four corners, a bank of lamps each.
    for (const [u, v] of [[-62, -40], [62, -40], [-62, 40], [62, 40]]) {
      const c = SP(u, v), base = G(c[0], c[1]);
      cylinder(c[0], c[1], base - .3, .32, 2.2, 0x8f938f, 8);
      cylinder(c[0], c[1], base, .16, 26, 0x9fa3a0, 8);
      for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++)
        box(c[0] + SU[0] * (q - 1.5) * 1.1, base + 24.6 + r * .85, c[1] + SU[1] * (q - 1.5) * 1.1, 1.0, .7, .45, 0xe7e9e0, SA);
      box(c[0], base + 24.3, c[1], 4.8, .1, .12, 0x6b706d, SA);
      solidCircle(c[0], c[1], .45)
    }
  }
  site(SC[0], SC[1], drawStadium);
  // A stand and fence this long reach into the neighbouring cells.
  for (const [du, dv] of [[-50, 0], [50, 0], [0, 40], [0, -40]]) { const q = SP(du, dv); site(q[0], q[1], () => {}) }

  // Paint the oval, the pitch and its lines on the terrace.
  function paintStadium(c) {
    c.save();
    c.translate(SC[0], SC[1]);
    c.rotate(SA);
    const path = r => {
      c.beginPath();
      c.moveTo(-S / 2, -r); c.lineTo(S / 2, -r); c.arc(S / 2, 0, r, -PI / 2, PI / 2); c.lineTo(-S / 2, r);
      c.arc(-S / 2, 0, r, PI / 2, PI * 1.5); c.closePath()
    };
    path(RF + .5); c.fillStyle = '#9d998e'; c.fill();
    path(R1); c.fillStyle = '#a5472f'; c.fill();
    path(R0); c.fillStyle = '#6a9744'; c.fill();
    // Mown stripes across the infield.
    c.save(); path(R0); c.clip();
    c.fillStyle = '#76a24e';
    for (let u = -R0 - S / 2; u < S / 2 + R0; u += 8) c.fillRect(u, -R0, 4, 2 * R0);
    c.restore();
    // Lane lines.
    c.strokeStyle = '#efe9dc';
    c.lineWidth = .07;
    for (let k = 0; k <= 6; k++) { path(R0 + k * LANE); c.stroke() }
    // Pitch lines, 90 by 50.
    c.lineWidth = .13;
    c.strokeStyle = '#f5f5ee';
    const PL = 45, PW = 25;
    c.strokeRect(-PL, -PW, 2 * PL, 2 * PW);
    c.beginPath(); c.moveTo(0, -PW); c.lineTo(0, PW); c.stroke();
    c.beginPath(); c.arc(0, 0, 7.5, 0, PI * 2); c.stroke();
    c.beginPath(); c.arc(0, 0, .25, 0, PI * 2); c.fillStyle = '#f5f5ee'; c.fill();
    for (const s of [-1, 1]) {
      c.strokeRect(s > 0 ? PL - 14 : -PL, -16, 14, 32);
      c.strokeRect(s > 0 ? PL - 5 : -PL, -7.5, 5, 15);
      c.beginPath(); c.arc(s * (PL - 10), 0, .25, 0, PI * 2); c.fill();
      c.beginPath(); c.arc(s * (PL - 10), 0, 7.5, s > 0 ? PI - .93 : -.93, s > 0 ? PI + .93 : .93); c.stroke()
    }
    // Finish line and relay marks on the south straight.
    c.fillStyle = '#f5f5ee';
    c.fillRect(14, R0, .4, 6 * LANE);
    c.fillRect(-22, R0, .15, 6 * LANE);
    // Long-jump runway and pit beside the north straight, inside the fence.
    c.fillStyle = '#c9a56f';
    c.fillRect(-18, -RF + .3, 7, 2.2);
    c.restore()
  }

  // ---------------------------------------------------------- the pitch --
  // The football pitch on the terrace above the cliff (OSM 550863135,
  // leisure=pitch, sport=soccer): artificial turf painted on the ground with
  // its markings, a tall ball-stop fence and two goals. The shore cycleway
  // runs outside its sea side, so nothing stands there but the fence.
  const RESV = [-549, -2089.1, -495.6, -2086.6, -500.1, -1993.5, -553.5, -1996];
  const RC = [(RESV[0] + RESV[2] + RESV[4] + RESV[6]) / 4, (RESV[1] + RESV[3] + RESV[5] + RESV[7]) / 4];
  const RA = atan2(RESV[3] - RESV[1], RESV[2] - RESV[0]), RU = [cos(RA), sin(RA)], RV = [-sin(RA), cos(RA)];
  const RW = 53, RL = 93;
  const RP = (u, v) => [RC[0] + RU[0] * u + RV[0] * v, RC[1] + RU[1] * u + RV[1] * v];
  const inReservoir = (x, z, pad = 0) => {
    const du = x - RC[0], dv = z - RC[1], u = du * RU[0] + dv * RU[1], v = du * RV[0] + dv * RV[1];
    return abs(u) < RW / 2 + pad && abs(v) < RL / 2 + pad
  };
  function drawReservoir(detail) {
    // Ball-stop fence 1.2 m outside the turf, 4 m high, with a gate on the
    // inland side.
    const FW = RW / 2 + 1.2, FL = RL / 2 + 1.2;
    const corners = [[-FW, -FL], [FW, -FL], [FW, FL], [-FW, FL], [-FW, -FL]];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [corners[k], corners[k + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), nseg = Math.round(L / 3);
      for (let i = 0; i < nseg; i++) {
        const A0 = RP(a[0] + (b[0] - a[0]) * i / nseg, a[1] + (b[1] - a[1]) * i / nseg);
        const B0 = RP(a[0] + (b[0] - a[0]) * (i + 1) / nseg, a[1] + (b[1] - a[1]) * (i + 1) / nseg);
        const gate = k === 3 && abs(i - nseg / 2) < 1;
        const ga = G(...A0), gb = G(...B0);
        if (!gate) {
          const first = frontTint.length;
          front([A0[0], ga + .05, A0[1]], [B0[0], gb + .05, B0[1]], [B0[0], gb + 4, B0[1]], [A0[0], ga + 4, A0[1]], 64, 3 / 2.5, 1, 1);
          for (let j = first; j < frontTint.length; j += 3) { frontTint[j] *= .45; frontTint[j + 1] *= .9; frontTint[j + 2] *= .8 }
          localObstacle([A0[0], A0[1], B0[0], B0[1]], 'wall')
        }
        box(A0[0], ga, A0[1], .1, 4.1, .1, 0x3f4a46)
      }
    }
    // Goals on the two short sides: posts, crossbar and a back frame.
    for (const end of [-1, 1]) {
      const v = end * (RL / 2 - .3);
      for (const u of [-3.66, 3.66]) {
        const q = RP(u, v), g = G(...q);
        box(q[0], g, q[1], .12, 2.44, .12, 0xf4f4f0, RA);
        const r = RP(u, v + end * 1.8);
        box(r[0], G(...r), r[1], .06, 1.6, .06, 0xd8d8d2, RA)
      }
      const c = RP(0, v);
      box(c[0], G(...c) + 2.38, c[1], 7.44, .12, .12, 0xf4f4f0, RA);
      if (detail) {
        const n = RP(0, v + end * 1.1);
        box(n[0], G(...n) + 1.6, n[1], 7.3, .04, 1.9, 0xe8e8e0, RA)
      }
    }
  }
  site(RC[0], RC[1], drawReservoir);
  for (const [u, v] of [[0, 40], [0, -40], [20, 0]]) { const q = RP(u, v); site(q[0], q[1], () => {}) }

  function paintReservoir(c) {
    c.save();
    c.translate(RC[0], RC[1]);
    c.rotate(RA);
    // Kerb and turf in mown stripes across the pitch.
    c.fillStyle = '#9d9a90';
    c.fillRect(-RW / 2 - 1.8, -RL / 2 - 1.8, RW + 3.6, RL + 3.6);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#3f8547' : '#4a9152';
      c.fillRect(-RW / 2, -RL / 2 + i * RL / 12, RW, RL / 12 + .02)
    }
    // Markings: touchlines, halfway line, centre circle, penalty areas.
    c.strokeStyle = '#f1f1ea';
    c.lineWidth = .12;
    const m = 1.2, w = RW - 2 * m, l = RL - 2 * m;
    c.strokeRect(-w / 2, -l / 2, w, l);
    c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.stroke();
    c.beginPath(); c.arc(0, 0, 9.15, 0, PI * 2); c.stroke();
    for (const end of [-1, 1]) {
      const y = end * l / 2;
      c.strokeRect(-20.15, end > 0 ? y - 16.5 : y, 40.3, 16.5);
      c.strokeRect(-9.16, end > 0 ? y - 5.5 : y, 18.32, 5.5);
      c.fillStyle = '#f1f1ea';
      c.beginPath(); c.arc(0, y - end * 11, .2, 0, PI * 2); c.fill();
      c.beginPath(); c.arc(0, y - end * 11, 9.15, end > 0 ? PI + .93 : .93, end > 0 ? 2 * PI - .93 : PI - .93); c.stroke()
    }
    c.restore()
  }

  // ---------------------------------------------------------------- courts --
  // The two small mapped pitches beside the sports hall: fenced multi-sport
  // courts with painted lines, goals and a floodlight each.
  const courts = [];
  for (const [kind, q] of areas) {
    if (kind !== 'pitch') continue;
    let cx = 0, cz = 0;
    for (let i = 0; i < q.length; i += 2) { cx += q[i]; cz += q[i + 1] }
    cx /= q.length / 2; cz /= q.length / 2;
    if (cx < -700 || !inBox(cx, cz) || inMir(cx, cz) || inReservoir(cx, cz, 10)) continue;
    const a = atan2(q[3] - q[1], q[2] - q[0]), u = [cos(a), sin(a)], v = [-sin(a), cos(a)];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < q.length; i += 2) {
      const du = (q[i] - cx) * u[0] + (q[i + 1] - cz) * u[1], dv = (q[i] - cx) * v[0] + (q[i + 1] - cz) * v[1];
      u0 = min(u0, du); u1 = max(u1, du); v0 = min(v0, dv); v1 = max(v1, dv)
    }
    courts.push({ cx, cz, a, u, v, L: u1 - u0, W: v1 - v0, q })
  }
  const inCourt = (x, z, pad = 0) => courts.some(c => {
    const du = (x - c.cx) * c.u[0] + (z - c.cz) * c.u[1], dv = (x - c.cx) * c.v[0] + (z - c.cz) * c.v[1];
    return abs(du) < c.L / 2 + pad && abs(dv) < c.W / 2 + pad
  });
  function drawCourt(c, detail) {
    const P = (u, v) => [c.cx + c.u[0] * u + c.v[0] * v, c.cz + c.u[1] * u + c.v[1] * v];
    const hl = c.L / 2 + 1.6, hw = c.W / 2 + 1.6;
    const ring = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
    // Terrace under the court: a concrete plinth levelling the slope.
    let top = -Infinity;
    for (const [u, v] of ring) top = max(top, G(...P(u, v)));
    top += .12;
    box(c.cx, G(c.cx, c.cz) - 1.2, c.cz, c.L + 3.2, top - G(c.cx, c.cz) + 1.2, c.W + 3.2, 0x8f8c82, c.a);
    for (let k = 0; k < 4; k++) {
      const A = P(...ring[k]), B = P(...ring[(k + 1) % 4]), n = max(1, Math.round(hypot(B[0] - A[0], B[1] - A[1]) / 2.5));
      for (let i = 0; i < n; i++) {
        const x0 = A[0] + (B[0] - A[0]) * i / n, z0 = A[1] + (B[1] - A[1]) * i / n;
        const x1 = A[0] + (B[0] - A[0]) * (i + 1) / n, z1 = A[1] + (B[1] - A[1]) * (i + 1) / n;
        const first = frontTint.length;
        front([x0, top, z0], [x1, top, z1], [x1, top + 3.2, z1], [x0, top + 3.2, z0], 64, hypot(x1 - x0, z1 - z0) / 2.5, 1, 1);
        for (let j = first; j < frontTint.length; j += 3) { frontTint[j] *= .6; frontTint[j + 1] *= .72; frontTint[j + 2] *= .8 }
        box(x0, top, z0, .09, 3.3, .09, 0x3f484c)
      }
      localObstacle([A[0], A[1], B[0], B[1]], 'wall')
    }
    // Surface (a raised, painted slab) and goals on the short ends.
    const Q = (u, v, y) => { const p = P(u, v); return [p[0], y, p[1]] };
    quad(Q(-c.L / 2, -c.W / 2, top + .03), Q(c.L / 2, -c.W / 2, top + .03), Q(c.L / 2, c.W / 2, top + .03), Q(-c.L / 2, c.W / 2, top + .03), 0x3f7c68);
    const line = (u0, v0, u1, v1, w = .09) => {
      const dx = u1 - u0, dv = v1 - v0, d = hypot(dx, dv) || 1, nu = -dv / d * w / 2, nv = dx / d * w / 2;
      quad(Q(u0 - nu, v0 - nv, top + .045), Q(u1 - nu, v1 - nv, top + .045), Q(u1 + nu, v1 + nv, top + .045), Q(u0 + nu, v0 + nv, top + .045), 0xeceae0)
    };
    const hL = c.L / 2 - .4, hW = c.W / 2 - .4;
    line(-hL, -hW, hL, -hW); line(hL, -hW, hL, hW); line(hL, hW, -hL, hW); line(-hL, hW, -hL, -hW); line(0, -hW, 0, hW);
    for (let i = 0; i < 24; i++) { const a0 = i * PI / 12, a1 = (i + 1) * PI / 12; line(3 * cos(a0), 3 * sin(a0), 3 * cos(a1), 3 * sin(a1)) }
    for (const s of [-1, 1]) {
      const g = s * (c.L / 2 - .4);
      for (const t of [-1.5, 1.5]) { const p = P(g, t); cylinder(p[0], p[1], top, .05, 2, 0xf1f1ec, 6) }
      const a = P(g, -1.5), b = P(g, 1.5);
      box((a[0] + b[0]) / 2, top + 1.95, (a[1] + b[1]) / 2, .1, .1, 3.1, 0xf1f1ec, c.a);
      line(s * (c.L / 2 - 4.4), -3.2, s * (c.L / 2 - 4.4), 3.2);
    }
    if (detail) {
      // One lamp post at the corner of each court.
      const p = P(hl + .4, hw + .4);
      cylinder(p[0], p[1], top, .08, 8, 0x8f938f, 6);
      box(p[0], top + 8, p[1], 1.2, .4, .5, 0xe7e9e0, c.a)
    }
  }
  for (const c of courts) site(c.cx, c.cz, detail => drawCourt(c, detail));

  // ----------------------------------------------------------- the shore path --
  // A concrete path with a pink cycle strip along the top of the green slope,
  // continuing the Paseo de la Cornisa north from the Cámara de Comercio. The
  // path is painted into the ground texture, so it lies exactly on the terrain.
  // The axis of the levelled promenade (see levelGround), flat at HP. It ends
  // in a small round plaza 20 m short of the reservoir fence.
  const PATH = AX.map(p => p.slice());
  const lengthOf = poly => poly.slice(1).reduce((n, p, i) => n + hypot(p[0] - poly[i][0], p[1] - poly[i][1]), 0);
  const PLEN = lengthOf(PATH);
  // Past the round plaza the mapped shore cycleway (OSM 51341351) carries on
  // north outside the sea side of the football pitch to the promenade under
  // the Acceso Norte bridge.
  const NORTH = [PATH[PATH.length - 1].slice(), [-495, -1993], [-489, -2045], [-485, -2094], [-503, -2118], [-526, -2138], [-541, -2160]];
  const nearNorth = (x, z, pad) => {
    for (let i = 0; i < NORTH.length - 1; i++) {
      const [a, b] = NORTH[i], [c, d] = NORTH[i + 1], u = c - a, v = d - b, l2 = u * u + v * v;
      const t = max(0, min(1, ((x - a) * u + (z - b) * v) / l2));
      if (hypot(x - a - u * t, z - b - v * t) < pad) return true
    }
    return false
  };
  // Other modules' trees keep off the path too.
  const otherClear = hub.keepClear;
  const [west, east] = [0, 1].map(i => (i ? max : min)(...NORTH.map(p => p[0])) + (i ? 3 : -3)), [top, foot] = [0, 1].map(i => (i ? max : min)(...NORTH.map(p => p[1])) + (i ? 3 : -3));
  hub.keepClear = (x, z) => x > west && x < east && z > top && z < foot && nearNorth(x, z, 3) || !!otherClear?.(x, z);
  function pointOn(t, off = 0) {
    for (let i = 0; i < PATH.length - 1; i++) {
      const [x, z] = PATH[i], [X, Z] = PATH[i + 1], d = hypot(X - x, Z - z);
      if (t <= d || i === PATH.length - 2) {
        const tx = (X - x) / d, tz = (Z - z) / d, k = min(t, d) / d;
        return { x: x + (X - x) * k - tz * off, z: z + (Z - z) * k + tx * off, a: atan2(tz, tx) }
      }
      t -= d
    }
  }

  // ----------------------------------------------------------- furniture --
  const solidAt = (x, z, pad) => {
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
  };
  const lotRoom = (x, z, pad) => {
    for (const b of lots.values()) if (insideRing(x, z, b.p) || nearRing(x, z, b.p, pad)) return false;
    return true
  };
  function nearRing(x, z, p, pad) {
    for (let j = 0; j < p.length; j += 2) {
      const k = (j + 2) % p.length, u = p[k] - p[j], v = p[k + 1] - p[j + 1], l2 = u * u + v * v || 1;
      const t = max(0, min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / l2));
      if (hypot(x - p[j] - u * t, z - p[j + 1] - v * t) < pad) return true
    }
    return false
  }
  const roadFree = (x, z, pad = 2.2) => {
    const h = nearest(x, z);
    return !h || h.dist > roadWidth(h.s) * .5 + pad
  };
  const free = (x, z, pad = 1.2) => inBox(x, z) && !inMir(x, z) && !inCem(x, z, 3) && roadFree(x, z) && G(x, z) > 3 && !inCapsule(x, z, RF + 2.5) &&
    !inReservoir(x, z, 7) && !nearNorth(x, z, 3.5) && !inCourt(x, z, 6) && !inStand(x, z) && !inLot(x, z) && lotRoom(x, z, 2) && !solidAt(x, z, pad);
  const inStand = (x, z) => { const [u, v] = ST(x, z); return abs(u) < 36 && v > RF && v < RF + 18 };

  function lamp(x, z, a, dir) {
    add(x, z, detail => localFrame(x, z, a, () => {
      cylinder(0, 0, 0, .06, 6.3, 0x8f948f, 8);
      cylinder(0, 0, 0, .12, .9, 0x59635f, 8);
      tube([[0, 6.15, 0], [0, 6.55, .35 * dir], [0, 6.62, .95 * dir], [0, 6.52, 1.45 * dir]], .04, 0x8f948f);
      cylinder(0, 1.5 * dir, 6.46, .42, .08, 0xeceae0, 10);
      if (detail) cylinder(0, 1.5 * dir, 6.38, .38, .07, 0xc9c8bd, 10)
    }));
    solidCircle(x, z, .22)
  }
  function bench(x, z, a) {
    add(x, z, detail => { if (detail) seat(x, z, a) });
    solidBox(x, z, 2.7, .9, a)
  }

  // Shore path: lamps, benches, a timber rail on the seaward side.
  for (let t = 14; t < PLEN - 8; t += 31) {
    const p = pointOn(t, -3.1);
    if (free(p.x, p.z, .6)) lamp(p.x, p.z, p.a, 1)
  }
  for (let t = 46; t < PLEN - 20; t += 83) {
    const p = pointOn(t, 2.7);
    if (free(p.x, p.z, .6)) bench(p.x, p.z, p.a + PI)
  }
  function drawRail(t0, t1) {
    const m = pointOn((t0 + t1) / 2, 3.4);
    site(m.x, m.z, detail => {
      for (let t = t0; t < t1; t += 2.4) {
        const a = pointOn(t, 3.4), b = pointOn(min(t1, t + 2.4), 3.4), ga = G(a.x, a.z), gb = G(b.x, b.z);
        box(a.x, ga, a.z, .12, 1.1, .12, 0x6d4b30);
        for (const y of [.5, .95]) quad([a.x, ga + y, a.z], [b.x, gb + y, b.z], [b.x, gb + y + .09, b.z], [a.x, ga + y + .09, a.z], 0x7c5a3c)
      }
    });
  }
  for (let t = 12; t < PLEN - 10; t += 14.4) drawRail(t, min(PLEN - 10, t + 14.4));
  for (let t = 12; t < PLEN - 10; t += 8) {
    const a = pointOn(t, 3.4), b = pointOn(min(PLEN - 10, t + 8), 3.4);
    localObstacle([a.x, a.z, b.x, b.z], 'wall')
  }

  // Trees. Palms and umbrella pines along the path, olives and pines on the
  // slope, shade trees in the car parks and round the stadium and plots.
  function foliage() {
    const r = generator(20261218), taken = [];
    const spot = (x, z, rad) => !taken.some(([X, Z, R]) => hypot(x - X, z - Z) < rad + R);
    const put = (x, z, rad, fn) => {
      if (!free(x, z, rad * .5) || !spot(x, z, rad)) return;
      taken.push([x, z, rad]);
      add(x, z, fn);
      solidCircle(x, z, .28)
    };
    for (let t = 10; t < PLEN - 6; t += 19 + r() * 9) {
      const p = pointOn(t, -5.5 - r() * 3);
      put(p.x, p.z, 3.2, () => palm(p.x, p.z, 6.4 + r() * 2.2))
    }
    for (let t = 8; t < PLEN - 6; t += 6.5) {
      const p = pointOn(t, 5.8 + r() * 6);
      if (G(p.x, p.z) < 4) continue;
      put(p.x, p.z, 2.3, detail => grove(p.x, p.z, r() < .6, 0, detail))
    }
    // Green slope between the path and the avenue and round the plots.
    for (let i = 0; i < 160; i++) {
      const x = -740 + r() * 290, z = -2180 + r() * 735;
      const k = r();
      if (!free(x, z, 1.8) || G(x, z) > 20.5) continue;
      if (k < .5) put(x, z, 2.4, detail => grove(x, z, r() < .5, 0, detail));
      else if (k < .75) put(x, z, 3, () => palm(x, z, 5.8 + r() * 3))
      else put(x, z, 1.4, detail => { if (detail) tuft(x, 0, z, .8 + r() * .6) })
    }
    // Avenue-side planting beside the stadium car park.
    for (const [x, z] of [[-740, -1850], [-740, -1808], [-725, -1850], [-725, -1806]])
      put(x, z, 2.6, detail => grove(x, z, false, 0, detail))
  }

  // ---------------------------------------------------------- car parks --
  // The stadium car park on the west end of the terrace, the complex car park
  // and the service roads of the depot.
  bayRow(-742.4, -1846, PI / 2, 15, 0, 771, .68);
  bayRow(-727.6, -1846, PI / 2, 15, 0, 773, .62);
  // Depot yard and admin forecourt: cars along the service roads.
  function roadSide(id, from, to, side, seed, fill) {
    const route = routes.find(r => r.id === id);
    if (!route) return;
    const r = generator(seed);
    for (let t = from; t < min(to, route.length - 3); t += 5.4) {
      if (r() > fill) continue;
      const p = streetPoint(route, t, side * (roadWidth(route.parts[0]) / 2 + 1.35));
      if (!inBox(p.x, p.z) || inCem(p.x, p.z, 3) || G(p.x, p.z) < 8 || solidAt(p.x, p.z, 1.4) || !lotRoom(p.x, p.z, 1.6) || laneGap(p.x, p.z) < .5) continue;
      const heading = atan2(p.s.dz, p.s.dx) - PI / 2 + (r() < .5 ? 0 : PI);
      const paint = parkingColors[floor(r() * parkingColors.length)];
      site(p.x, p.z, detail => miniCar(p.x, p.z, heading, paint, detail));
      solidBox(p.x, p.z, 1.82, 4.2, heading, 'vehicle')
    }
  }
  roadSide(186, 6, 120, 1, 801, .5);
  roadSide(186, 6, 120, -1, 802, .35);
  roadSide(183, 8, 180, 1, 803, .4);
  roadSide(2346, 8, 130, -1, 804, .45);

  // The promenade, from the Cámara's shore path to the plaza: a grey path with
  // the pink cycle strip on the inland side, edge lines and bike symbols. The
  // strip also runs back along the Cámara's own shore path, which has none, so
  // the lane is one continuous line from the Paseo de la Cornisa to the plaza.
  const CYC = [[-642, -1319.4], [-584.8, -1409.4], ...AX];
  const shiftLine = (poly, off) => poly.map((p, i) => {
    const a = poly[max(0, i - 1)], b = poly[min(poly.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (b[1] - a[1]) / d * off, p[1] + (b[0] - a[0]) / d * off]
  });
  const CYC_LEN = lengthOf(CYC);
  function along(poly, t, off = 0) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [x, z] = poly[i], [X, Z] = poly[i + 1], d = hypot(X - x, Z - z);
      if (t <= d || i === poly.length - 2) {
        const tx = (X - x) / d, tz = (Z - z) / d, k = min(t, d) / d;
        return { x: x + (X - x) * k - tz * off, z: z + (Z - z) * k + tx * off, a: atan2(tz, tx) }
      }
      t -= d
    }
  }
  function paintPromenade(c) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    for (const [w, color] of [[5.3, '#8e8b82'], [4.8, '#b9b6ac'], [4.4, '#c9c6bc']]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      trace(c, PATH);
      c.stroke()
    }
    // Round plaza at the north end.
    const E = PATH[PATH.length - 1];
    for (const [r, color] of [[7.6, '#8e8b82'], [7.1, '#b9b6ac'], [6.7, '#c9c6bc']]) {
      c.fillStyle = color;
      c.beginPath(); c.arc(E[0], E[1], r, 0, PI * 2); c.fill()
    }
    // The path on to the bridge, the same concrete with the cycle strip.
    for (const [w, color] of [[3.9, '#8e8b82'], [3.4, '#b9b6ac'], [3, '#c9c6bc']]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      trace(c, NORTH);
      c.stroke()
    }
    c.lineWidth = 1.3;
    c.strokeStyle = '#c39a8d';
    trace(c, NORTH.slice(1));
    c.stroke();
    // Cycle strip, 1.5 m, with a white line on each side.
    c.lineCap = 'butt';
    c.lineWidth = 1.5;
    c.strokeStyle = '#c39a8d';
    trace(c, shiftLine(CYC, -1.3));
    c.stroke();
    c.lineWidth = .1;
    c.strokeStyle = '#ece8dc';
    for (const off of [-.5, -2.1]) { trace(c, shiftLine(CYC, off)); c.stroke() }
    // Bike symbols every 55 m, pointing north.
    c.lineCap = 'round';
    c.strokeStyle = '#f1eee6';
    c.lineWidth = .07;
    for (let t = 30; t < CYC_LEN - 8; t += 55) {
      const p = along(CYC, t, -1.3);
      c.save();
      c.translate(p.x, p.z);
      c.rotate(p.a);
      for (const wx of [-.42, .42]) { c.beginPath(); c.arc(wx, 0, .24, 0, PI * 2); c.stroke() }
      c.beginPath();
      c.moveTo(-.42, 0); c.lineTo(-.12, -.26); c.lineTo(.2, -.26); c.lineTo(.42, 0);
      c.moveTo(-.12, -.26); c.lineTo(.02, 0); c.lineTo(.2, -.26);
      c.moveTo(.2, -.26); c.lineTo(.3, -.44);
      c.moveTo(-.2, -.36); c.lineTo(-.04, -.36);
      c.stroke();
      c.restore()
    }
    c.restore()
  }

  // ------------------------------------------------------------ ground --
  // Lawn on the slopes and plots, pavements round the buildings, car park
  // asphalt with bay lines, the stadium, the reservoir and the shore path.
  const hash2 = (x, z) => abs(sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  const GRASS = ['#879869', '#8a9b6b', '#849566', '#8b9c6c', '#869768'];
  const SLOPE = ['#718958', '#6e8656', '#738b5a'];
  const trace = (c, poly) => { c.beginPath(); for (const [x, z] of poly) c.lineTo(x, z) };
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > BOX.x1 || x + 120 < BOX.x0 || z > BOX.z1 || z + 120 < BOX.z0) { paintPromenade(c); return }
    c.save();
    // ---- lawn, in 3 m cells, clipped to what is not paved.
    // The texture has a 2 px margin; run the cells past the tile so no pale seam shows.
    const STEP = 3, x0 = max(x - 3, BOX.x0), x1 = min(x + 123, BOX.x1), z0 = max(z - 3, BOX.z0), z1 = min(z + 123, BOX.z1);
    for (let Z = floor(z0 / STEP) * STEP; Z < z1; Z += STEP) {
      for (let X = floor(x0 / STEP) * STEP; X < x1; X += STEP) {
        const mx = X + STEP / 2, mz = Z + STEP / 2, e = G(mx, mz);
        if (e < 3.2 || e > 21.5 || !inBox(mx, mz) || inMir(mx, mz) || inCem(mx, mz, 3)) continue;
        const h = nearest(mx, mz);
        if (h && h.dist < roadWidth(h.s) * .5 + 2.4) continue;
        if (inCapsule(mx, mz, RF + .6) || inReservoir(mx, mz, 8) || nearNorth(mx, mz, 3) || inLot(mx, mz) || inCourt(mx, mz, 2.6) || hub.courtAt?.(mx, mz, 2)) continue;
        if (!lotRoom(mx, mz, 4.2)) continue;
        const [u, v] = ST(mx, mz);
        if (abs(u) < 34 && v > RF - 1 && v < RF + 16) continue;
        const k = hash2(X, Z);
        c.fillStyle = e < 11 ? SLOPE[floor(k * 3)] : GRASS[floor(k * 5)];
        c.fillRect(X - .02, Z - .02, STEP + .04, STEP + .04)
      }
    }
    // ---- pavements round the buildings.
    c.lineJoin = 'round';
    c.strokeStyle = '#a9a69b';
    c.fillStyle = '#a9a69b';
    for (const b of lots.values()) {
      if (b.cx < x - 40 || b.cx > x + 160 || b.cz < z - 40 || b.cz > z + 160 || inMir(b.cx, b.cz)) continue;
      const ring = [];
      for (let i = 0; i < b.p.length; i += 2) ring.push([b.p[i], b.p[i + 1]]);
      c.lineWidth = 7;
      trace(c, ring); c.closePath(); c.stroke()
    }
    for (const k of courts) {
      c.save(); c.translate(k.cx, k.cz); c.rotate(k.a);
      c.fillStyle = '#9d998e'; c.fillRect(-k.L / 2 - 2.6, -k.W / 2 - 2.6, k.L + 5.2, k.W + 5.2);
      c.restore()
    }
    // ---- the car parks.
    for (const [a, b, d, e] of LOTS) {
      c.fillStyle = '#5f6062';
      c.fillRect(a, b, d - a, e - b)
    }
    c.fillStyle = '#e7e4d8';
    for (let i = 0; i <= 15; i++) {
      c.fillRect(-745, -1846 + i * 2.6, 5.2, .09);
      c.fillRect(-730.2, -1846 + i * 2.6, 5.2, .09)
    }
    // ---- sports ground, reservoir, shore path.
    paintReservoir(c);
    paintStadium(c);
    paintPromenade(c);
    // Footpaths to the stadium gate and the reservoir.
    c.strokeStyle = '#b9b6ac';
    c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(-745, -1816); c.lineTo(-752, -1816); c.stroke();
    c.restore()
  };

  foliage();
  // Shade trees in the stadium car park islands.
  for (const [x, z] of [[-736, -1812], [-736, -1824], [-736, -1836]])
    add(x, z, detail => grove(x, z, true, 0, detail));

  return { SC, SA, RC, PATH, CEMETERY, bounds: BOX, lots }
})();

export { italia };
