import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, junctions, max, min, routes, sin } from '../core/network.js';
import { insideBuilding, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { palm, shrub } from '../scene/vegetation.js';
import { localFrame } from '../scene/landmarks.js';
import { roadEnd, roadWidth } from '../scene/markings.js';
import { streetPoint } from '../districts/paseo.js';

// Central islands, chevron boards and splitter islands for the OSM roundabouts
// which no district module dresses by hand. Everything is merged into the
// ordinary streaming cells, so there is no per-frame work at all.
(() => {
  // Roundabouts other modules already model (waterfront, principe, camara,
  // reconquista, accesocentral) plus the areas of Getares and La Bajadilla/Centenario.
  const SKIP = [[-1459, -1219, 40], [-710.8, -1436, 45], [-683.1, -861.8, 45], [-506.4, -476.5, 30],
    [-1094, -927, 30], [-440, 3500, 650], [-190, 640, 380],
    [-434.7, 13.2, 20], [-383, -17.4, 25], [-311.3, 109.8, 30], [-4728.6, -5874.6, 20]];
  const SKIP_RECT = [-1800, -1350, -1050, -900];
  const skipped = (x, z) => SKIP.some(([X, Z, r]) => hypot(x - X, z - Z) < r) ||
    x > SKIP_RECT[0] && x < SKIP_RECT[2] && z > SKIP_RECT[1] && z < SKIP_RECT[3];

  // ---- group the ring ways of each roundabout and fit its circle ----
  const parent = new Map();
  const find = r => {
    while (parent.get(r) !== r) {
      parent.set(r, parent.get(parent.get(r)));
      r = parent.get(r)
    }
    return r
  };
  const ringRoutes = routes.filter(r => r.ring && r.parts.length);
  for (const r of ringRoutes) parent.set(r, r);
  for (const r of ringRoutes)
    for (const end of [false, true]) {
      const j = roadEnd(end ? r.parts.at(-1) : r.parts[0], end);
      for (const n of j?.links || [])
        if (n.route.ring && parent.has(n.route)) parent.set(find(n.route), find(r))
    }
  const groups = new Map();
  for (const r of ringRoutes) {
    const g = find(r);
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(r)
  }

  const rings = [];
  for (const rs of groups.values()) {
    const pts = [];
    let w = 0;
    for (const r of rs)
      for (const s of r.parts) {
        pts.push([s.x, s.z]);
        w = max(w, roadWidth(s))
      }
    pts.push([rs.at(-1).parts.at(-1).X, rs.at(-1).parts.at(-1).Z]);
    if (pts.length < 8) continue;
    // Kasa algebraic circle fit, centred on the mean for conditioning.
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, mz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    let suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
    for (const [x, z] of pts) {
      const u = x - mx, v = z - mz;
      suu += u * u; suv += u * v; svv += v * v;
      suuu += u * u * u; svvv += v * v * v; suvv += u * v * v; svuu += v * u * u
    }
    const det = suu * svv - suv * suv;
    if (abs(det) < 1e-6) continue;
    const b1 = .5 * (suuu + suvv), b2 = .5 * (svvv + svuu);
    const cu = (b1 * svv - b2 * suv) / det, cv = (suu * b2 - suv * b1) / det;
    const cx = mx + cu, cz = mz + cv;
    const R = Math.sqrt(cu * cu + cv * cv + (suu + svv) / pts.length);
    let err = 0;
    for (const [x, z] of pts) err += (hypot(x - cx, z - cz) - R) ** 2;
    if (Math.sqrt(err / pts.length) > R * .08 || R < 4.5 || R > 45 || skipped(cx, cz)) continue;
    const ri = R - w * .5 - .35;
    if (ri < 2) continue;
    rings.push({cx, cz, R, w, ri, routes: new Set(rs), ends: []})
  }

  // ---- approaches: non-ring ways whose end sits on a ring ----
  const byRoute = new Map();
  for (const ring of rings) for (const r of ring.routes) byRoute.set(r, ring);
  for (const route of routes) {
    if (route.ring || route.length < 14) continue;
    for (const end of [true, false]) {
      const s = end ? route.parts.at(-1) : route.parts[0];
      const j = roadEnd(s, end);
      const hit = j?.links.find(n => n.route.ring && byRoute.has(n.route));
      if (hit) byRoute.get(hit.route).ends.push({route, end})
    }
  }

  // ---- geometry ----
  const KERB = .17, KERB_COLOR = 0xcfcbbd;
  function hash(x, z) {
    const v = sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return v - floor(v)
  }

  function island(ring, detail) {
    const {cx, cz, ri} = ring, L = elevation(cx, cz);
    const N = max(16, min(40, Math.ceil(ri * 3.2)));
    const h = (x, z, o) => elevation(x, z) - L + o;
    const seed = hash(cx, cz), gravel = seed > .62 && ri > 5;
    const own = hub.islandOf?.(cx, cz);
    const topColor = own?.color ?? (gravel ? 0xb7a57e : seed > .3 ? 0x6e8e45 : 0x7a994d);
    const rim = [], inner = [], apron = ri - .45;
    for (let i = 0; i < N; i++) {
      const a = i * PI * 2 / N, c = cos(a), s = sin(a);
      rim.push([cx + ri * c, cz + ri * s]);
      inner.push([cx + apron * c, cz + apron * s])
    }
    const centre = [cx, h(cx, cz, KERB + (own ? own.dome ?? .04 : gravel ? .04 : .3)), cz];
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N, [x0, z0] = rim[i], [x1, z1] = rim[k], [u0, v0] = inner[i], [u1, v1] = inner[k];
      const t0 = h(x0, z0, KERB), t1 = h(x1, z1, KERB);
      // Kerb wall (sunk so it never floats on a slope), kerb top, then the planting.
      quad([x0, t0 - KERB - .5, z0], [x1, t1 - KERB - .5, z1], [x1, t1, z1], [x0, t0, z0], KERB_COLOR, .86);
      quad([x0, t0, z0], [x1, t1, z1], [u1, h(u1, v1, KERB), v1], [u0, h(u0, v0, KERB), v0], 0xe0dccd, 1.1);
      tri([u0, h(u0, v0, KERB), v0], [u1, h(u1, v1, KERB), v1], centre, topColor)
    }
    // A district that knows the real island dresses it (surkit.js).
    if (own) { own.draw?.(detail, (x, z) => h(x, z, KERB), apron); return }
    if (ri < 3) {
      if (detail) shrub(cx, h(cx, cz, KERB), cz, ri * .55, 1.1, detail);
      return
    }
    const place = (r, a, fn) => {
      const x = cx + r * cos(a), z = cz + r * sin(a);
      fn(x, z, h(x, z, KERB))
    };
    // Low shrub ring, a few clipped bushes at larger radii.
    const nShrub = floor(ri * 1.3), size = min(1.3, .6 + ri * .07);
    for (let i = 0; i < nShrub; i++)
      place(apron * .62, i * PI * 2 / nShrub + seed * 6, (x, z, y) =>
        shrub(x, y, z, size, .75 + .4 * hash(x, z), detail && i % 2 === 0));
    if (ri >= 5.5) {
      const nPalm = ri > 11 ? 5 : ri > 8 ? 3 : 1;
      for (let i = 0; i < nPalm; i++)
        place(nPalm === 1 ? 0 : ri * .32, i * PI * 2 / nPalm + seed * 5, (x, z) =>
          insideBuilding(x, z, elevation(x, z) + 1) || palm(x, z, 6.2 + 2.6 * hash(z, x)))
    } else {
      place(0, 0, (x, z, y) => shrub(x, y, z, 1.25, 1.6, detail))
    }
    // Chevron boards facing each entry (tall enough to be read from the car).
    if (ri >= 4) {
      const seen = [];
      for (const {route, end} of ring.ends) {
        const p = end ? route.parts.at(-1) : route.parts[0], ex = end ? p.X : p.x, ez = end ? p.Z : p.z;
        const d = hypot(ex - cx, ez - cz) || 1, ux = (ex - cx) / d, uz = (ez - cz) / d;
        if (seen.some(([a, b]) => a * ux + b * uz > .9)) continue;
        seen.push([ux, uz]);
        const bx = cx + ux * (apron - .55), bz = cz + uz * (apron - .55), a = atan2(ux, -uz), y = h(bx, bz, KERB);
        localFrame(bx, bz, a, () => {
          for (const s of [-.62, .62]) cylinder(s, 0, y, .045, 1.55, 0x757b7a, 6);
          box(0, y + .35, .02, 1.8, .76, .07, 0x165ca2);
          if (!detail) return;
          box(0, y + .38, .07, 1.74, .7, .02, 0x1d68b5);
          for (let k = -2; k <= 2; k++) {
            const x0 = k * .31, yy = y + .5;
            quad([x0 - .09, yy, .09], [x0 + .05, yy + .2, .09], [x0 - .05, yy + .2, .09], [x0 - .2, yy, .09], 0xf2f2ea);
            quad([x0 - .09, yy, .09], [x0 - .2, yy, .09], [x0 - .05, yy - .2, .09], [x0 + .06, yy - .2, .09], 0xf2f2ea)
          }
        })
      }
    }
  }

  // Pointed splitter island on two-way approaches, between the lanes.
  function splitter(sp) {
    const {x, z, dx, dz, len} = sp;
    const nx = -dz, nz = dx, L = elevation(x, z), N = 5;
    const pt = (t, side) => {
      const half = .85 * (1 - t) + .12 * t;
      const px = x + dx * (t - .5) * len + nx * half * side, pz = z + dz * (t - .5) * len + nz * half * side;
      return [px, elevation(px, pz) - L + KERB, pz]
    };
    const back = (t, side) => {
      const p = pt(t, side);
      return [p[0], p[1] - KERB - .4, p[2]]
    };
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      quad(pt(t0, 1), pt(t1, 1), pt(t1, -1), pt(t0, -1), 0x9a998f, 1.05);
      for (const side of [-1, 1]) quad(back(t0, side), back(t1, side), pt(t1, side), pt(t0, side), KERB_COLOR, .85)
    }
    quad(back(1, -1), back(1, 1), pt(1, 1), pt(1, -1), KERB_COLOR, .85);
    quad(back(0, 1), back(0, -1), pt(0, -1), pt(0, 1), KERB_COLOR, .85)
  }

  for (const ring of rings) {
    add(ring.cx, ring.cz, detail => island(ring, detail));
    // A kerbed island is solid, yet stays clear of the drivable ring.
    if (ring.ri >= 3) solidCircle(ring.cx, ring.cz, ring.ri - .15, 'kerb');
    for (const {route, end} of ring.ends) {
      const w = roadWidth(end ? route.parts.at(-1) : route.parts[0]);
      if (route.oneWay || w < 8.5) continue;
      const near = ring.w * .5 + .5, len = min(9, route.length - near - 6);
      if (len < 5) continue;
      const mid = near + len / 2;
      // Skip if another street joins within the island's length.
      let junction = false;
      for (const s of route.parts) {
        const t = end ? route.length - s.start : s.start;
        if (t > near && t < near + len) {
          const j = junctions.get(s.x + ',' + s.z);
          if (j && j.links.length > 2) junction = true
        }
      }
      if (junction) continue;
      const p = streetPoint(route, end ? route.length - mid : mid, 0), q = streetPoint(route, end ? route.length - mid + 1 : mid + 1, 0);
      const dist = hypot(q.x - p.x, q.z - p.z) || 1;
      const sp = {x: p.x, z: p.z, dx: end ? -(q.x - p.x) / dist : (q.x - p.x) / dist, dz: end ? -(q.z - p.z) / dist : (q.z - p.z) / dist, len};
      // t=0 is the ring end (wide), t=1 the tapered tail: direction runs away from the ring.
      add(sp.x, sp.z, () => splitter(sp));
      solidBox(sp.x, sp.z, len - 1.2, .8, atan2(sp.dz, sp.dx), 'kerb');
      (ring.splitters ||= []).push(sp)
    }
  }
  // Ramp walls from roadworks.js must not reach into the circulating lanes.
  for (const ring of rings) {
    const reach = ring.R + ring.w * .5 + 1;
    const inside = o => o.type === 'parapet' &&
      [0, 2].some(i => hypot(o.p[i] - ring.cx, o.p[i + 1] - ring.cz) < reach);
    for (let i = floor((ring.cx - reach - 3) / obstacleCell); i <= floor((ring.cx + reach + 3) / obstacleCell); i++)
      for (let j = floor((ring.cz - reach - 3) / obstacleCell); j <= floor((ring.cz + reach + 3) / obstacleCell); j++) {
        const list = solids.get(i * 10000 + j);
        if (list) solids.set(i * 10000 + j, list.filter(o => !inside(o)))
      }
  }
  globalThis.roundaboutRings = rings
})();
