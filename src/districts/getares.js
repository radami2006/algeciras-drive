import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PASEO } from '../core/shores.js';
import { PI, areas, atan2, cos, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { add, blob, box, cells, cylinder, quad, tri } from '../scene/world.js';
import { palm } from '../scene/vegetation.js';
register({ get getares() { return getares } });

// Getares: the Paseo Marítimo along the inland edge of Playa de Getares, the
// two roundabouts of the Getares approach and the ruined Torre de San García.
// The promenade follows OpenStreetMap footway 7 of urban.js (the 5 m wide path
// beside the sand), extended north along the inland edge of the beach polygon
// in city.js; the line and its levels are in core/shores.js. Beach, roads and roundabout rings also come from that extract
// (OSM contributors, ODbL). The tower position is OSM node 4922544460.
// Tower: circular plan, 13 m at the base, truncated cone, blown up in 1898 and
// consolidated in 2006 (es.wikipedia "Torre de San García" / "Fuerte de San
// García"); only the footing ring survives, so it is modelled as a low ruin.
// Railings, lamps, chiringuitos, lifeguard towers and boardwalks are generic
// Spanish beach-front furniture placed along the line; nothing reproduces a
// specific business. No photograph or texture is included.
const getares = (() => {
  const BEACHES = areas.filter(a => a[0] === 'beach').map(a => a[1]);
  const inBeach = (x, z) => BEACHES.some(r => insideRing(x, z, r));
  const hash = (a, b = 0) => {
    let h = Math.imul((a * 7919 | 0) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul((b * 104729 | 0) + 0x632be5ab, 0x85ebca77);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
    return (h >>> 0) / 4294967296
  };
  const mix = (a, b, t) => a + (b - a) * t;

  // Geometry drawn in world coordinates; no vertex is moved afterwards.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // ------------------------------------------------------------ line --
  function chaikin(a) {
    const out = [a[0], a[1]];
    for (let i = 2; i < a.length; i += 2) {
      const x = a[i - 2], z = a[i - 1], X = a[i], Z = a[i + 1];
      out.push(.75 * x + .25 * X, .75 * z + .25 * Z, .25 * x + .75 * X, .25 * z + .75 * Z)
    }
    out.push(a[a.length - 2], a[a.length - 1]);
    return out
  }
  const STEP = 2.5, HALF = 3.2, EDGE = 3.55;
  const line = chaikin(chaikin(PASEO));
  const P = [];
  let L = 0;
  {
    const cum = [0];
    for (let i = 2; i < line.length; i += 2) cum.push(cum.at(-1) + hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]));
    L = cum.at(-1);
    const n = Math.round(L / STEP);
    let k = 0;
    for (let i = 0; i <= n; i++) {
      const s = L * i / n;
      while (k < cum.length - 2 && cum[k + 1] < s) k++;
      const t = (s - cum[k]) / (cum[k + 1] - cum[k] || 1);
      P.push({ s, x: mix(line[k * 2], line[k * 2 + 2], t), z: mix(line[k * 2 + 1], line[k * 2 + 3], t) })
    }
    let sign = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], d = hypot(b.x - a.x, b.z - a.z) || 1;
      const p = P[i];
      p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d;
      const nx = -p.tz, nz = p.tx;
      const f = inBeach(p.x + nx * 9, p.z + nz * 9), g = inBeach(p.x - nx * 9, p.z - nz * 9);
      if (f && !g) sign = 1; else if (g && !f) sign = -1;
      p.sign = sign
    }
    const first = P.find(p => p.sign) || { sign: 1 };
    for (const p of P) {
      if (!p.sign) p.sign = first.sign;
      p.nx = -p.tz * p.sign; p.nz = p.tx * p.sign
    }
  }
  const at = (s, off = 0) => {
    const p = P[max(0, min(P.length - 1, Math.round(s / STEP)))];
    return { x: p.x + p.nx * off, z: p.z + p.nz * off, p }
  };
  // Is the spot clear of roads and cadastral buildings?
  function clear(x, z, r = 1.4) {
    if (nearest(x, z).dist < r + 1.4) return false;
    for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const list = solids.get(key(x + dx, z + dz, obstacleCell));
      if (list) for (const o of list) if (o.type === 'building' && insideRing(x + dx, z + dz, o.p)) return false
    }
    return true
  }

  // Gaps in the seaward railing: boardwalks and chiringuito frontages.
  const WALK = [60, 150, 240, 330, 420, 515].filter(s => s < L - 20);
  const SHOPS = [105, 195, 285, 375, 470].filter(s => s < L - 20);
  const gaps = [...WALK.map(s => [s - 2.7, s + 2.7]), ...SHOPS.map(s => [s - 5.5, s + 5.5])];
  // No railing across a street that comes down to the sand.
  const onRoad = p => { const r = nearest(p.x + p.nx * EDGE, p.z + p.nz * EDGE); return !!r && r.dist < r.s.w / 2 + .8 };
  const inGap = s => gaps.some(([a, b]) => s > a && s < b);

  // ------------------------------------------------------ ground paint --
  const bb = { x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity };
  for (const p of P) { bb.x0 = min(bb.x0, p.x - 8); bb.x1 = max(bb.x1, p.x + 8); bb.z0 = min(bb.z0, p.z - 8); bb.z1 = max(bb.z1, p.z + 8) }
  const trace = (c, off) => { c.beginPath(); P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x + p.nx * off, p.z + p.nz * off)) };
  // A hue that the ground shader draws with the grain of loose soil, not with
  // paving slabs, and a darker band where the waves reach.
  const SAND = '#dcc795', WET = '#c9b083';
  const SHORE = [];
  for (let z = 2976; z < 4604; z += 6) {
    let x = 90;
    while (x > -480 && elevation(x, z) < .25) x -= 1.5;
    if (inBeach(x - 5, z)) SHORE.push([x, z])
  }
  const sands = BEACHES.filter(r => r[1] > 2600 && r[1] < 4700 && r[0] > -700 && r[0] < 900).map(r => {
    const path = new Path2D();
    for (let i = 0; i < r.length; i += 2) path.lineTo(r[i], r[i + 1]);
    path.closePath();
    return path
  });
  function paintSand(c, x, z, detail) {
    if (x > 900 || x + 120 < -700 || z > 4700 || z + 120 < 2600) return;
    c.save();
    c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = SAND; c.lineWidth = 9;
    for (const p of sands) { c.fill(p); c.stroke(p) }
    c.strokeStyle = WET; c.lineWidth = 5.5;
    c.beginPath(); SHORE.forEach(([X, Z], i) => c[i ? 'lineTo' : 'moveTo'](X - .4, Z)); c.stroke();
    if (detail) {
      // The line of the last high tide.
      c.strokeStyle = '#8c7a5470'; c.lineWidth = .35;
      c.beginPath(); SHORE.forEach(([X, Z], i) => c[i ? 'lineTo' : 'moveTo'](X - 7 - 1.6 * hash(i, 4), Z)); c.stroke()
    }
    c.restore()
  }
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    paintSand(c, x, z, detail);
    if (x > bb.x1 || x + 120 < bb.x0 || z > bb.z1 || z + 120 < bb.z0) return;
    c.save();
    c.lineCap = 'butt'; c.lineJoin = 'round';
    // The sand reaches the foot of the wall.
    c.lineWidth = 9; c.strokeStyle = SAND; trace(c, EDGE + 4); c.stroke();
    // Paved strip and small square where the street turns at the sand.
    c.lineWidth = 7.5; c.strokeStyle = c.fillStyle = '#c9bca6';
    c.beginPath(); P.forEach(p => { if (p.s > 470 && p.s < 585) c.lineTo(p.x - p.nx * 6.4, p.z - p.nz * 6.4) }); c.stroke();
    c.beginPath(); c.moveTo(-136, 3187); c.lineTo(-124, 3187); c.lineTo(-115, 3173); c.lineTo(-114, 3149); c.lineTo(-122, 3149); c.fill();
    c.lineCap = 'round';
    for (const [w, color] of [[HALF * 2 + .7, '#8d887c'], [HALF * 2 + .1, '#cbc3b1']]) {
      c.lineWidth = w; c.strokeStyle = color; trace(c, 0); c.stroke()
    }
    // Terracotta band on the landward half, light flags on the seaward half.
    c.lineCap = 'butt';
    c.lineWidth = 1.5; c.strokeStyle = '#b8806c'; trace(c, -1.65); c.stroke();
    c.lineWidth = .16; c.strokeStyle = '#ece6d6';
    trace(c, -.62); c.stroke(); trace(c, 1.7); c.stroke();
    if (detail) {
      c.lineWidth = .05; c.strokeStyle = '#9e978a';
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (p.x < x - 4 || p.x > x + 124 || p.z < z - 4 || p.z > z + 124) continue;
        c.beginPath();
        c.moveTo(p.x - p.nx * HALF, p.z - p.nz * HALF);
        c.lineTo(p.x + p.nx * HALF, p.z + p.nz * HALF);
        c.stroke()
      }
    }
    c.restore()
  };

  // -------------------------------------------------------- railing --
  const RAIL = 0x5b6a6c, CURB = 0xb9b2a2, steel = 0x3f4b4d;
  function railChunk(i0, i1) {
    for (let i = i0; i < i1 && i < P.length - 1; i++) {
      const p = P[i], q = P[i + 1];
      if (inGap(p.s) || inGap(q.s) || onRoad(p) || onRoad(q)) continue;
      const E0 = EDGE, E1 = EDGE + .3;
      const a = [p.x + p.nx * E0, p.z + p.nz * E0], b = [q.x + q.nx * E0, q.z + q.nz * E0];
      const A = [p.x + p.nx * E1, p.z + p.nz * E1], B = [q.x + q.nx * E1, q.z + q.nz * E1];
      const ya = elevation(...a) + .02, yb = elevation(...b) + .02;
      const yA = elevation(...A) - .35, yB = elevation(...B) - .35;
      // Kerb: top, landward face and seaward drop.
      quad([a[0], ya + .2, a[1]], [b[0], yb + .2, b[1]], [B[0], yb + .2, B[1]], [A[0], ya + .2, A[1]], CURB, 1.1);
      quad([a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], yb + .2, b[1]], [a[0], ya + .2, a[1]], CURB, .92);
      quad([A[0], yA, A[1]], [B[0], yB, B[1]], [B[0], yb + .2, B[1]], [A[0], ya + .2, A[1]], CURB, .8);
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const pa = m(a, A), pb = m(b, B);
      const y0 = ya + .2, y1 = yb + .2;
      for (const h of [.5, 1.0]) {
        quad([pa[0], y0 + h, pa[1]], [pb[0], y1 + h, pb[1]], [pb[0], y1 + h + .07, pb[1]], [pa[0], y0 + h + .07, pa[1]], RAIL, 1);
        const w = .045;
        quad([pa[0] - p.tz * w, y0 + h + .07, pa[1] + p.tx * w], [pb[0] - q.tz * w, y1 + h + .07, pb[1] + q.tx * w],
          [pb[0] + q.tz * w, y1 + h + .07, pb[1] - q.tx * w], [pa[0] + p.tz * w, y0 + h + .07, pa[1] - p.tx * w], steel, 1.15)
      }
      box(pa[0], y0, pa[1], .07, 1.08, .07, steel, atan2(p.tz, p.tx))
    }
  }
  const CHUNK = 6;
  for (let i = 0; i < P.length - 1; i += CHUNK) {
    const p = P[min(P.length - 1, i + CHUNK / 2)];
    site(p.x + p.nx * EDGE, p.z + p.nz * EDGE, () => railChunk(i, i + CHUNK))
  }
  // Collision for the railed runs.
  for (let i = 0; i < P.length - 1; i += 3) {
    const p = P[i], q = P[min(P.length - 1, i + 3)];
    if ([p.s, (p.s + q.s) / 2, q.s].some(inGap) || P.slice(i, i + 4).some(onRoad)) continue;
    const w = .3, o = EDGE + .15;
    localObstacle([p.x + p.nx * (o - w), p.z + p.nz * (o - w), q.x + q.nx * (o - w), q.z + q.nz * (o - w),
      q.x + q.nx * (o + w), q.z + q.nz * (o + w), p.x + p.nx * (o + w), p.z + p.nz * (o + w)], 'wall')
  }

  // ------------------------------------------- lamps, palms, benches --
  const LAMP = 0x434f4a;
  function lamp(x, z, a) {
    add(x, z, () => {
      cylinder(x, z, 0, .1, .35, LAMP, 8);
      cylinder(x, z, .35, .06, 4.9, LAMP, 6);
      const ux = cos(a), uz = sin(a);
      box(x + ux * .55, 4.85, z + uz * .55, 1.2, .07, .07, LAMP, a);
      box(x + ux * 1.15, 4.7, z + uz * 1.15, .55, .13, .24, 0xe8e6da, a)
    })
  }
  function bench(x, z, a) {
    add(x, z, () => {
      const ux = cos(a), uz = sin(a), vx = -uz, vz = ux;
      box(x, .45, z, 1.7, .07, .5, 0x8a6a43, a);
      box(x - vx * .22, .75, z - vz * .22, 1.7, .4, .06, 0x8a6a43, a);
      for (const s of [-.75, .75]) box(x + ux * s, 0, z + uz * s, .08, .45, .45, steel, a)
    })
  }
  function bin(x, z) { add(x, z, () => cylinder(x, z, 0, .26, .85, 0x4d6a58, 8)) }
  function shower(x, z, a) {
    add(x, z, () => {
      box(x, .01, z, 1.9, .12, 1.9, 0xc9c4b6, a);
      cylinder(x, z, .1, .09, 2.35, 0x3f7f9a, 8);
      for (const s of [-1, 1]) {
        box(x + cos(a) * .24 * s, 2.3, z + sin(a) * .24 * s, .5, .06, .06, 0xc8cdcb, a);
        box(x + cos(a) * .46 * s, 2.2, z + sin(a) * .46 * s, .16, .1, .16, 0xc8cdcb, a)
      }
      box(x, .75, z, .3, .05, .3, 0xc8cdcb, a)
    })
  }
  const trunk = [];
  for (let s = 8; s < L - 6; s += 14) {
    const o = at(s, -5.9), h = 6.3 + hash(s) * 2.6;
    if (clear(o.x, o.z, 1.2)) { const x = o.x, z = o.z; add(x, z, () => palm(x, z, h)); trunk.push([x, z]) }
  }
  for (let s = 20; s < L - 6; s += 28) {
    const o = at(s, -3.45), a = atan2(o.p.nz, o.p.nx) + PI;
    if (!inGap(s) && clear(o.x, o.z, .5)) lamp(o.x, o.z, a)
  }
  for (let s = 34; s < L - 8; s += 42) {
    const o = at(s, -2.6);
    if (inGap(s) || !clear(o.x, o.z, .8)) continue;
    // Benches face the sea.
    bench(o.x, o.z, atan2(o.p.tz, o.p.tx));
    const r = at(s + 5, -3);
    if (clear(r.x, r.z, .5)) bin(r.x, r.z)
  }

  // --------------------------------------------------------- boardwalks --
  const WOOD = 0x9b7a50, WOODD = 0x7f6140;
  function boardwalk(c) {
    const p = c.p, wd = 1.15;
    const nodes = [];
    let y = elevation(c.x + p.nx * (EDGE - 1), c.z + p.nz * (EDGE - 1)) + .06;
    for (let d = EDGE - .5; d < 30; d += .9) {
      const x = c.x + p.nx * d, z = c.z + p.nz * d, g = elevation(x, z);
      if (g < .75) break;
      y = max(g + .1, y - .17);
      nodes.push([x, y, z, g])
    }
    if (nodes.length < 3) return;
    site(c.x + p.nx * 8, c.z + p.nz * 8, detail => {
      for (let i = 0; i < nodes.length - 1; i++) {
        const [x, y, z, g] = nodes[i], [X, Y, Z, G] = nodes[i + 1];
        const f = detail ? (i & 1 ? .93 : 1.05) : 1;
        const lx = p.tx * wd, lz = p.tz * wd;
        quad([x - lx, y, z - lz], [x + lx, y, z + lz], [X + lx, Y, Z + lz], [X - lx, Y, Z - lz], i & 1 ? WOOD : 0xa5835a, f);
        if (detail) for (const sd of [-1, 1]) {
          quad([x + lx * sd, y, z + lz * sd], [X + lx * sd, Y, Z + lz * sd], [X + lx * sd, Y - .28, Z + lz * sd], [x + lx * sd, y - .28, z + lz * sd], WOODD, .85)
        }
        if (i % 3 === 0) for (const sd of [-1, 1]) {
          const X1 = x + lx * sd * 1.02, Z1 = z + lz * sd * 1.02;
          box(X1, min(g, y) - .15, Z1, .1, y - min(g, y) + .15, .1, WOODD, atan2(p.tz, p.tx))
        }
      }
    });
    // Shower on its slab, on the sand beside the boards.
    const q = nodes[min(nodes.length - 1, 11)], X = q[0] + p.tx * 2.7, Z = q[2] + p.tz * 2.7;
    shower(X, Z, atan2(-p.tz, -p.tx))
  }
  for (const s of WALK) boardwalk(at(s));

  // ------------------------------------------------------ chiringuitos --
  // Wooden beach bars on the sand: deck on posts, thatched pitched roof, bar
  // counter, striped awning and parasols. Facing the sea (+v), width u.
  const AWN = [0x2f6f8f, 0xf2efe6];
  function chiringuito(c, k) {
    const p = c.p, s = c.x + c.z;
    // Seaward offset: where the sand is about 1.3 m below the promenade.
    const top = elevation(c.x, c.z);
    let d = 12;
    for (let o = 9; o < 24; o += .5) { d = o; if (elevation(c.x + p.nx * o, c.z + p.nz * o) < top - 1.3) break }
    if (elevation(c.x + p.nx * (d + 3.4), c.z + p.nz * (d + 3.4)) < 1.2) d -= 2.6;
    const ox = c.x + p.nx * d, oz = c.z + p.nz * d;
    const Wd = 8.6, D = 5.6;
    const Wl = (u, v) => [ox + p.tx * u + p.nx * v, oz + p.tz * u + p.nz * v];
    const ang = atan2(p.tz, p.tx);
    let hi = -Infinity, lo = Infinity;
    for (const u of [-Wd / 2, Wd / 2]) for (const v of [-D / 2, D / 2]) {
      const e = elevation(...Wl(u, v)); hi = max(hi, e); lo = min(lo, e)
    }
    const F = hi + .3, ceiling = F + 2.55;
    const theme = [[0xc9a46a, 0x2f6f8f], [0xe8e0cc, 0xb4533c], [0xd7b98a, 0x3f7f5a], [0xefe6d2, 0xc1892f], [0xb99a66, 0x6b5a8f]][k % 5];
    const wall = theme[0], trim = theme[1];
    const x = ox, z = oz;
    // Footprint blocks the car; the thin deck edge stays clear.
    solidBox(x, z, Wd - .4, D - .4, ang, 'wall');
    site(x, z, detail => {
      const V = (u, v, y) => { const [X, Z] = Wl(u, v); return [X, y, Z] };
      const B = (u, v, y, w, h, d2, col) => { const [X, Z] = Wl(u, v); box(X, y, Z, w, h, d2, col, ang) };
      // Deck and posts.
      B(0, 0, F - .14, Wd + .8, .14, D + .8, 0x8d6e47);
      for (const u of [-Wd / 2, 0, Wd / 2]) for (const v of [-D / 2, D / 2]) {
        const g = elevation(...Wl(u, v));
        B(u, v, g - .3, .22, F - .14 - g + .3, .22, 0x6d5338)
      }
      // Steps to the sand.
      B(0, D / 2 + .85, F - .38, 2.4, .12, .6, 0x8d6e47);
      B(0, D / 2 + 1.35, max(F - .72, hi - .8), 2.4, .12, .6, 0x8d6e47);
      // Back wall and two half side walls with a service door.
      B(0, -D / 2, F, Wd, 2.55, .16, wall);
      B(-Wd / 2, -D / 4, F, .16, 2.55, D / 2, wall);
      B(Wd / 2, -D / 4, F, .16, 2.55, D / 2, wall);
      B(-Wd / 2, D / 4 + .2, F, .12, 1.0, D / 2 - .4, wall);
      B(Wd / 2, D / 4 + .2, F, .12, 1.0, D / 2 - .4, wall);
      B(-1.8, -D / 2 + .1, F + .1, 1.0, 2.0, .06, 0x4a3a2c);
      for (const u of [-3.1, 0, 3.1]) B(u, -D / 2 + .11, F + 1.15, 1.2, .9, .05, 0x23333b);
      // Bar counter along the front.
      B(0, D / 2 - .9, F, Wd - 1.8, 1.08, .6, trim);
      B(0, D / 2 - .9, F + 1.08, Wd - 1.7, .08, .72, 0xe4d9c2);
      // Shelves with bottles, a menu board and a parrilla chimney.
      B(2.2, -D / 2 + .3, F + 1.0, 2.4, .05, .3, 0x5a4330);
      B(-2.7, -D / 2 + .09, F + 1.1, 1.3, .9, .04, 0x1f2f2a);
      B(Wd / 2 - 1.2, -D / 2 + .5, F + 2.55, .5, 1.0, .5, 0x6b6a64);
      // Roof: two thatch slopes along u with a ridge board and overhang.
      const rv = D / 2 + .9, rh = F + 2.55, ridge = rh + 1.2;
      const e = [-Wd / 2 - .8, Wd / 2 + .8];
      const slope = (v0, y0, v1, y1, col, f) => {
        quad(V(e[0], v0, y0), V(e[1], v0, y0),
          V(e[1], v1, y1), V(e[0], v1, y1), col, f)
      };
      slope(-rv, rh - .1, 0, ridge, 0xb89a55, .92);
      slope(0, ridge, rv, rh - .1, 0xcdae63, 1.08);
      if (detail) for (let j = 0; j < 5; j++) {
        const t = (j + 1) / 6;
        slope(-rv * (1 - t) - 0.02, mix(rh - .1, ridge, t) + .02, -rv * (1 - t) + .24, mix(rh - .1, ridge, t + .05) + .02, 0x8f7640, .9)
      }
      for (const u of e) {
        const a1 = Wl(u, -rv), a2 = Wl(u, rv), a3 = Wl(u, 0);
        tri([a1[0], rh - .1, a1[1]], [a2[0], rh - .1, a2[1]], [a3[0], ridge, a3[1]], 0xa68a4b, .85)
      }
      // Sea-facing awning: alternating bands.
      for (let j = 0; j < 8; j++) {
        const u0 = -Wd / 2 - .5 + j * (Wd + 1) / 8, u1 = u0 + (Wd + 1) / 8, col = AWN[j & 1];
        quad(V(u0, rv - .1, rh - .2), V(u1, rv - .1, rh - .2),
          V(u1, rv + 1.3, rh - 1.0), V(u0, rv + 1.3, rh - 1.0), col, j & 1 ? 1.12 : .95)
      }
      // Parasols and small tables on the sand.
      if (detail) for (let j = 0; j < 5; j++) {
        const u = -3.6 + j * 1.9 + (hash(s, j) - .5) * .7, v = D / 2 + 2.6 + (j % 2) * 1.8 + hash(j, s);
        const [X, Z] = Wl(u, v), g = elevation(X, Z);
        if (g < .9) continue;
        cylinder(X, Z, g, .03, 2.4, 0xd8d4c8, 5);
        const cols = [0xe4e0d2, 0x2f6f8f, 0xc1553b, 0xe8c25a, 0x3f7f5a];
        const col = cols[(k + j) % 5];
        for (let n = 0; n < 8; n++) {
          const a1 = n * PI / 4, a2 = (n + 1) * PI / 4;
          tri([X, g + 2.65, Z], [X + 1.15 * cos(a1), g + 2.25, Z + 1.15 * sin(a1)], [X + 1.15 * cos(a2), g + 2.25, Z + 1.15 * sin(a2)], n & 1 ? col : 0xf3f0e6, .95 + .12 * sin(a1))
        }
        box(X + .9, g, Z + .3, .6, .35, .6, 0xe6e3d9);
        box(X - .1, g, Z + 1.0, .5, .4, .5, 0xe6e3d9)
      }
    })
  }
  SHOPS.forEach((s, k) => chiringuito(at(s), k));

  // --------------------------------------------------- lifeguard towers --
  function lifeguard(c) {
    const p = c.p;
    let d = 14;
    for (let o = 12; o < 40; o += .5) { d = o; if (elevation(c.x + p.nx * o, c.z + p.nz * o) < 1.7) break }
    d -= 1;
    const x = c.x + p.nx * d, z = c.z + p.nz * d, g = elevation(x, z);
    if (g < 1.1) return;
    solidBox(x, z, 1.8, 1.8, atan2(p.tz, p.tx), 'wall');
    const ang = atan2(p.tz, p.tx);
    site(x, z, () => {
      const Wl = (u, v) => [x + p.tx * u + p.nx * v, z + p.tz * u + p.nz * v];
      const B = (u, v, y, w, h, dd, col) => { const [X, Z] = Wl(u, v); box(X, y, Z, w, h, dd, col, ang) };
      const V = (u, v, y) => { const [X, Z] = Wl(u, v); return [X, y, Z] };
      for (const u of [-.8, .8]) for (const v of [-.8, .8]) B(u, v, g - .2, .12, 1.95, .12, 0xf1efe8);
      B(0, 0, g + 1.7, 2.2, .1, 2.2, 0xf1efe8);
      B(0, -.1, g + 1.8, 1.6, 1.45, 1.5, 0xf1efe8);
      B(0, -.1, g + 2.45, 1.64, .22, 1.54, 0xc8402f);
      B(0, .66, g + 2.15, 1.25, .75, .05, 0x23333b);
      const e = [-1.3, 1.3];
      const ys = g + 3.25, yl = g + 3.1, yr = g + 3.45;
      quad(V(e[0], -1.1, yl), V(e[1], -1.1, yl), V(e[1], 0, yr), V(e[0], 0, yr), 0xc8402f, .95);
      quad(V(e[0], 0, yr), V(e[1], 0, yr), V(e[1], 1.3, yl - .05), V(e[0], 1.3, yl - .05), 0xdc5a45, 1.1);
      // Ladder on the landward side, flagpole with a red flag.
      for (const u of [-.3, .3]) B(u, -1.05, g - .1, .06, 1.9, .06, 0x6d5338);
      for (let r = 0; r < 4; r++) B(0, -1.05, g + .3 + r * .45, .6, .05, .06, 0x6d5338);
      const [fx, fz] = Wl(1.0, -.9);
      cylinder(fx, fz, g + 3.2, .025, 1.9, 0xdddddd, 5);
      quad([fx, g + 5.0, fz], [fx + p.tx * .8 + p.nx * .1, g + 4.95, fz + p.tz * .8 + p.nz * .1], [fx + p.tx * .8 + p.nx * .1, g + 4.5, fz + p.tz * .8 + p.nz * .1], [fx, g + 4.55, fz], 0xcf2e22, 1)
    })
  }
  [75, 160, 255, 345, 440].filter(s => s < L - 15).forEach(s => lifeguard(at(s)));

  // ---------------------------------------------------- roundabouts --
  // Raised kerb ring and planted island on the mapped Avenida Algetares one (roundabouts.js leaves it to this module).
  function island(cx, cz, r, k) {
    const n = 28;
    let yc = -Infinity;
    for (let i = 0; i < n; i++) yc = max(yc, elevation(cx + r * cos(i * 2 * PI / n), cz + r * sin(i * 2 * PI / n)));
    yc += .12;
    const ring = [];
    for (let i = 0; i < n; i++) ring.push(cx + (r + .25) * cos(i * 2 * PI / n), cz + (r + .25) * sin(i * 2 * PI / n));
    localObstacle(ring, 'wall');
    site(cx, cz, detail => {
      for (let i = 0; i < n; i++) {
        const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
        const pt = (rr, t, y) => [cx + rr * cos(t), y, cz + rr * sin(t)];
        const g0 = elevation(cx + (r + .3) * cos(a), cz + (r + .3) * sin(a)) - .3, g1 = elevation(cx + (r + .3) * cos(b), cz + (r + .3) * sin(b)) - .3;
        quad(pt(r + .3, a, g0), pt(r + .3, b, g1), pt(r + .3, b, yc + .15), pt(r + .3, a, yc + .15), 0xcfc8b6, .88);
        quad(pt(r + .3, a, yc + .15), pt(r + .3, b, yc + .15), pt(r - .05, b, yc + .15), pt(r - .05, a, yc + .15), 0xe0dacb, 1.1);
        tri([cx, yc + .08, cz], pt(r - .05, a, yc + .1), pt(r - .05, b, yc + .1), (i & 1) ? 0x7f8b52 : 0x75824b, 1)
      }
      if (detail) {
        for (let i = 0; i < 9; i++) {
          const a = i * 2 * PI / 9 + k, rr = r * (.45 + .32 * hash(i, k));
          blob(cx + rr * cos(a), yc + .15, cz + rr * sin(a), .9 + hash(k, i) * .5, .55, .9 + hash(i, k + 3) * .5, [0x5d7a3a, 0x6c8a43, 0x7a8f46][i % 3], 6)
        }
        // A pale stone drum in the middle.
        cylinder(cx, cz, yc + .1, 1.25, .35, 0xd7cfbd, 12);
        cylinder(cx, cz, yc + .45, .8, .25, 0x9b937f, 10)
      }
    });
    for (let i = 0; i < 3; i++) {
      const a = k + i * 2.1 + .5, x = cx + r * .5 * cos(a), z = cz + r * .5 * sin(a), h = 6.4 + 1.8 * hash(i, k);
      add(x, z, () => palm(x, z, h))
    }
  }
  island(-474.5, 3234, 6.7, 1);

  // ------------------------------------------------- Torre de San García --
  const TX = 577, TZ = 2553;
  function ruinTower() {
    const n = 28, R0 = 6.5, R1 = 5.5, wall = 2.35;
    let g0 = Infinity;
    for (let i = 0; i < n; i++) g0 = min(g0, elevation(TX + R0 * cos(i * 2 * PI / n), TZ + R0 * sin(i * 2 * PI / n)));
    // Heights of the surviving courses: highest on the seaward (south-east) arc.
    const hh = i => {
      const a = i * 2 * PI / n;
      // A breach on the north-west side where the footing is almost gone.
      return .45 + 1.0 * max(0, cos(a - .9)) + .4 * hash(i, 7) - (cos(a - 3.9) > .8 ? .5 : 0)
    };
    solidCircle(TX, TZ, R0 + .4);
    site(TX, TZ, detail => {
      const stone = [0xb69e78, 0xa89068, 0xc0a984, 0x9d8761];
      const yBase = i => elevation(TX + R0 * cos(i * 2 * PI / n), TZ + R0 * sin(i * 2 * PI / n)) - .5;
      const top = i => {
        // Quantise to whole courses of 0.4 m so the ruin reads as coursed masonry.
        const y = max(yBase(i) + .9, g0 + hh(i) + .5);
        return yBase(i) + Math.round((y - yBase(i)) / .4) * .4
      };
      const o = (r, t, y) => [TX + r * cos(t), y, TZ + r * sin(t)];
      const ri = R0 - wall;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = i * 2 * PI / n, b = j * 2 * PI / n;
        const ya = top(i), yb = top(j), y0a = yBase(i), y0b = yBase(j);
        const rows = max(1, Math.round(max(ya - y0a, yb - y0b) / .4));
        for (let r = 0; r < rows; r++) {
          const t0 = r / rows, t1 = (r + 1) / rows;
          const c = stone[(i * 3 + r * 5) % 4], f = r & 1 ? .93 : 1.04;
          const inset = r > 1 ? .12 : 0;
          const ra = R0 - inset * (r > 0), rb = R0 - inset * (r + 1 > 1 && r + 1 < rows ? 1 : 0);
          quad(o(R0 + .25 * (1 - t0), a, mix(y0a, ya, t0)), o(R0 + .25 * (1 - t0), b, mix(y0b, yb, t0)),
            o(R0 + .25 * (1 - t1), b, mix(y0b, yb, t1)), o(R0 + .25 * (1 - t1), a, mix(y0a, ya, t1)), c, f * (.78 + .1 * cos(a - .6)))
        }
        quad(o(R0, a, ya), o(R0, b, yb), o(ri, b, yb), o(ri, a, ya), 0xd3be98, 1.08);
        quad(o(ri, a, ya), o(ri, b, yb), o(ri, b, g0 + .35), o(ri, a, g0 + .35), 0x8b7753, .78);
        tri([TX, g0 + .3, TZ], o(ri, a, g0 + .35), o(ri, b, g0 + .35), (i & 1) ? 0x8a7e5c : 0x7d7352, 1)
      }
      // Fallen blocks around the footing.
      if (detail) for (let i = 0; i < 16; i++) {
        const a = hash(i, 3) * 2 * PI, r = R0 + .6 + hash(i, 5) * 3.6, X = TX + r * cos(a), Z = TZ + r * sin(a);
        const w = .5 + hash(i, 9) * .8;
        box(X, elevation(X, Z) - .12, Z, w, .32 + hash(i, 11) * .3, w * .8, stone[i % 4], a)
      }
      // Information board on two posts, at the foot of the tower.
      const bx = TX - 4.2, bz = TZ + 7.8;
      for (const s of [-.7, .7]) box(bx + s, elevation(bx, bz) - .1, bz, .08, 1.5, .08, 0x5d4a35, 0);
      box(bx, elevation(bx, bz) + 1.0, bz, 1.8, .8, .06, 0x2f5d50, 0)
    })
  }
  ruinTower();

  return { P, L, WALK, SHOPS, SHORE, at, inBeach, clear, boardwalk, chiringuito, lifeguard, shower, bin, bench, TOWER: { x: TX, z: TZ } }
})();

export { getares };
