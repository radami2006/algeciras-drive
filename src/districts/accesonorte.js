import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, areas, atan2, cos, floor, hypot, index, key, max, min, sin } from '../core/network.js';
import { passages, roadMove } from '../core/roadworks.js';
import { add, box, cells, cylinder, pavement, quad } from '../scene/world.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { landBase } from '../scene/landcover.js';
import { blockedAt, grove, oleander, palm, shrub, stonePine } from '../scene/vegetation.js';
import { seat } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadWidth } from '../scene/markings.js';
register({ get accesoNorte() { return accesoNorte }, get northGreens() { return northGreens } });

// Acceso Norte al Puerto de Algeciras: the dual-carriageway viaduct that leaves
// the N-357 north of the Cámara de Comercio, runs east along the old breakwater
// causeway, curves south-east across the bay water and lands on the Isla Verde
// container quay.
//
// The OSM ways give the first 60 m (two one-way 'bridge' ways, 1620 and 203),
// the causeway (way 204) and the quay road (way 205); the 240 m crossing between
// them is unmapped. transport.js carries one span along the centreline of the
// whole viaduct (the gap closed with a smooth curve that follows the causeway
// heading and the quay heading), so driving, walking, the camera and the 2D map
// all follow the deck through the shared span mechanism. This file replaces the
// generic profile with a gentle crown over the water and draws the box girder,
// the slender piers with hammerhead caps, the median barrier and the lamps.
// The pier spacing, the girder depth and the profile are interpretations from
// the aerial view; nothing is bundled from a photograph.
const accesoNorte = (() => {
  const track = passages.get(1620);
  if (!track) return;
  const nodes = track.nodes, sS = track.start, sE = track.end, W = track.half;
  track.viaduct = true;
  track.depth = 2.75;

  // ---------------------------------------------------------- profile --
  const sAt = (x, z) => {
    let best = nodes[0], d = Infinity;
    for (const p of nodes) {
      const e = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (e < d) { d = e; best = p }
    }
    return best.s
  };
  const sGap0 = sAt(-330.9, -2112.3), sGap1 = sAt(-149.2, -1957);
  const sMid = (sGap0 + sGap1) / 2;
  const keys = [
    // The viaduct leaves the ground at its abutment, where the mapped bridge
    // begins past the N-357 junction, and climbs at about 4% over the
    // promenade by the beach, staying high over the water.
    [sS, nodes.find(p => p.s === sS).h + .3], [sS + 120, 12.5], [sGap0 - 60, 13.5],
    [sMid, 18], [sGap1 + 20, 15.5], [sE, 12]
  ];
  const target = s => {
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [s0, y0] = keys[i - 1], [s1, y1] = keys[i];
      return y0 + (y1 - y0) * (s - s0) / (s1 - s0)
    }
    return keys.at(-1)[1]
  };
  const first = nodes.findIndex(p => p.s === sS), last = nodes.findIndex(p => p.s === sE);
  let y = nodes.slice(first, last + 1).map(p => target(p.s));
  // Round the kinks of the piecewise grade with a moving average.
  for (let pass = 0; pass < 4; pass++) {
    const q = y.slice();
    for (let i = 1; i < y.length - 1; i++) {
      let t = 0, n = 0;
      for (let k = -6; k <= 6; k++) {
        const j = i + k;
        if (j < 0 || j >= y.length) continue;
        t += y[j]; n++
      }
      q[i] = t / n
    }
    y = q
  }
  for (let i = 0; i < y.length; i++) nodes[first + i].y = max(y[i], nodes[first + i].h + 1.2);
  // Ramps: the same easing roadworks.js uses, now towards the new deck level.
  for (const p of nodes) {
    if (p.s >= sS && p.s <= sE) continue;
    // From the N-357 to the abutment the road runs on the ground, as in the
    // aerial view: no ramp, no walls.
    if (p.s < sS) { p.y = p.h; p.mix = 0; p.grade = true; continue }
    const before = p.s < sS, outer = before ? nodes[0] : nodes.at(-1), inner = nodes[before ? first : last];
    const t = (p.s - outer.s) / (inner.s - outer.s), f = t * t * (3 - 2 * t);
    p.y = max(outer.h + (inner.y - outer.h) * (.56 * t + .44 * f), p.h);
    p.mix = min(1, t * 4)
  }

  // ------------------------------------------------------------ driving --
  // resolveMove() refuses every point on water or outside the town outline
  // before it looks at the decks, so a bridge over the bay could not be driven.
  // Let a deck that is a bridge carry traffic over such points.
  const groundMove = hub.resolveMove;
  hub.resolveMove = function (X, Z, a, placing = false, walking = false, current = null, lift = 0) {
    const hit = groundMove(X, Z, a, placing, walking, current, lift);
    if (hit) return hit;
    const deck = roadMove(X, Z, a, placing, walking, current);
    return deck && deck.track.bridge ? deck : hit
  };

  // The generic parapets followed the old ramp. Rebuild them along the
  // approaches where the deck now stands more than a metre off the ground.
  for (const wall of track.walls || []) wall.p.fill(1e7);
  for (const { a, b, span } of track.sections) {
    if (span || a.grade || Math.max(a.y - a.h, b.y - b.h) <= 1) continue;
    for (const r of [-W, W])
      localObstacle([a.x + a.u * r, a.z + a.v * r, b.x + b.u * r, b.z + b.v * r], 'parapet').top = Math.max(a.y, b.y) + 1.1
  }

  // ----------------------------------------------------------- stream --
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }
  const P = (p, r, dy) => [p.x + p.u * r, p.y + dy, p.z + p.v * r];
  const CONC = 0xbdb9b0, CONC_D = 0x9c9a94, EDGE = 0xd4d1c7;

  // Hexahedron between two cross sections of the same node (taper along r).
  function girder(a, b) {
    const hw = W - 2.4, bw = W - 5.4, top = -.72, bot = -2.75;
    for (const s of [-1, 1]) {
      quad(P(a, s * hw, top), P(b, s * hw, top), P(b, s * bw, bot), P(a, s * bw, bot), CONC_D, .9);
      // Wing soffit rising to the edge, and a pale fascia strip.
      quad(P(a, s * W, top), P(b, s * W, top), P(b, s * hw, top), P(a, s * hw, top), CONC, .8);
      quad(P(a, s * W, top), P(b, s * W, top), P(b, s * W, -.1), P(a, s * W, -.1), EDGE, 1)
    }
    quad(P(a, -bw, bot), P(b, -bw, bot), P(b, bw, bot), P(a, bw, bot), CONC, .72)
  }

  // Concrete median barrier, 0.85 m high with a sloped profile.
  function median(a, b) {
    quad(P(a, -.45, .04), P(b, -.45, .04), P(b, -.2, .85), P(a, -.2, .85), 0xcfccc2, .92);
    quad(P(a, .45, .04), P(b, .45, .04), P(b, .2, .85), P(a, .2, .85), 0xcfccc2, .76);
    quad(P(a, -.2, .85), P(b, -.2, .85), P(b, .2, .85), P(a, .2, .85), 0xe0ddd2, 1)
  }

  // Double-arm post at the median is not used: a single arm per edge lights
  // its own carriageway, as on the real viaduct.
  function lamp(p, side) {
    const r = side * (W - .55), [x, , z] = P(p, r, 0), y0 = p.y + .76;
    cylinder(x, z, y0, .24, .45, 0x7d8284, 8);
    cylinder(x, z, y0 + .45, .105, 9.2, 0x8d9396, 8);
    const hx = x - p.u * side * 2.5, hz = z - p.v * side * 2.5;
    quad([x, y0 + 9.5, z], [x, y0 + 9.68, z], [hx, y0 + 9.88, hz], [hx, y0 + 9.7, hz], 0x7d8284, 1);
    box(hx, y0 + 9.66, hz, .95, .14, .34, 0xe7e6d8, atan2(p.v, p.u));
    box(hx, y0 + 9.8, hz, 1.05, .1, .4, 0x5d6467, atan2(p.v, p.u))
  }

  // Hammerhead pier: round-edged column, flaring cap under the girder.
  function pier(p, along, detail) {
    const ground = elevation(p.x, p.z), water = ground < .1;
    const base = water ? -1.6 : ground - .5, capTop = p.y - 2.75, capBot = capTop - 1.25;
    if (capBot - base < .6) return;
    const u = [along[0], along[1]], v = [p.u, p.v];
    const C = (s, r, h) => [p.x + u[0] * s + v[0] * r, h, p.z + u[1] * s + v[1] * r];
    const ring = (sw, rw, h0, h1, shade) => {
      for (const [i, j, sa, ra] of [[0, 1, -1, -1], [1, 2, 1, -1], [2, 3, 1, 1], [3, 0, -1, 1]]) {
        const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        const [s0, r0] = A[i], [s1, r1] = A[j];
        quad(C(s0 * sw, r0 * rw, h0), C(s1 * sw, r1 * rw, h0), C(s1 * sw, r1 * rw, h1), C(s0 * sw, r0 * rw, h1),
          CONC, [.62, .8, .98, .52][i] * shade)
      }
    };
    const colTop = capBot;
    // Column: slightly tapering upward, wide across the bridge.
    const taper = (sw0, rw0, sw1, rw1, h0, h1) => {
      const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) {
        const [s0, r0] = A[i], [s1, r1] = A[(i + 1) % 4];
        quad(C(s0 * sw0, r0 * rw0, h0), C(s1 * sw0, r1 * rw0, h0), C(s1 * sw1, r1 * rw1, h1), C(s0 * sw1, r0 * rw1, h1),
          CONC, [.62, .8, .98, .52][i])
      }
    };
    taper(.95, 1.65, .8, 1.35, base, colTop);
    // Cap: flares to the underside of the girder width.
    taper(.8, 1.35, 1.35, 3.9, capBot, capTop);
    // Bearing plinth under the girder and, in the water, a pile cap at tide level.
    ring(1.45, 4.0, capTop, capTop + .01, .6);
    if (water) {
      taper(2.6, 3.6, 2.2, 3.1, -1.6, 1.1);
      quad(C(-2.2, -3.1, 1.1), C(2.2, -3.1, 1.1), C(2.2, 3.1, 1.1), C(-2.2, 3.1, 1.1), CONC, .85)
    }
    if (detail) {
      // Shadow lines on the column faces.
      for (const rs of [-1, 1])
        quad(C(0, rs * 1.67, base + .01), C(0, rs * 1.67, base + .01), C(0, rs * 1.39, colTop), C(0, rs * 1.39, colTop), CONC_D, 1)
    }
  }

  // Piers stand off the roads that pass underneath.
  function clear(p) {
    const list = pavement.get(key(p.x, p.z))?.streets || [];
    for (const s of list) {
      if (s.route.structure === track) continue;
      const t = max(0, min(s.d, (p.x - s.x) * s.dx + (p.z - s.z) * s.dz));
      if (hypot(p.x - s.x - t * s.dx, p.z - s.z - t * s.dz) < roadWidth(s) * .5 + 3.5) return false
    }
    return true
  }

  // Under the bridge, between the abutment and the beach, the ground is a
  // paved pedestrian promenade with benches, as on the real site.
  const PAVING = 0xcbc3b1, PAVING_D = 0xc3bba9;
  function promenade(a, b, j) {
    const span = W + 7, n = 6;
    for (let i = 0; i < n; i++) {
      const r0 = -span + 2 * span * i / n, r1 = -span + 2 * span * (i + 1) / n;
      const G = (p, r) => { const x = p.x + p.u * r, z = p.z + p.v * r; return [x, elevation(x, z) + .06, z] };
      quad(G(a, r0), G(b, r0), G(b, r1), G(a, r1), (i + j) % 2 ? PAVING : PAVING_D, .95)
    }
    if (j % 4 === 0) for (const side of [-1, 1]) {
      const r = side * (W + 4.2), x = a.x + a.u * r, z = a.z + a.v * r, y = elevation(x, z) + .06;
      box(x, y + .38, z, 1.8, .08, .5, 0x8a6a4a, atan2(a.v, a.u) + Math.PI / 2);
      box(x, y, z, .3, .38, .4, 0x6f7477, atan2(a.v, a.u) + Math.PI / 2)
    }
  }
  for (const sec of track.sections) {
    const { a, b, index: j } = sec;
    if (!sec.span || a.s > sGap0 + 20) continue;
    if (a.y - a.h < 5 || elevation(a.x, a.z) < .4) continue;
    site((a.x + b.x) / 2, (a.z + b.z) / 2, () => promenade(a, b, j))
  }

  const PIER_EVERY = 12;       // nodes, about 43 m
  const LAMP_EVERY = 10;       // nodes, about 36 m
  for (const sec of track.sections) {
    if (!sec.span) continue;
    const { a, b, index: j } = sec;
    site((a.x + b.x) / 2, (a.z + b.z) / 2, detail => {
      girder(a, b);
      median(a, b);
      if (detail) {
        if (j % LAMP_EVERY === 3) lamp(a, -1);
        if (j % LAMP_EVERY === 8) lamp(a, 1)
      }
    });
    if (j % PIER_EVERY === 6 && a.s - sS > 12 && sE - a.s > 12 && clear(a)) {
      (track.columns ||= []).push({ x: a.x, z: a.z, dx: sec.dx, dz: sec.dz, l: 1, w: 2, top: a.y - 2.75 });
      site(a.x, a.z, detail => pier(a, [sec.dx, sec.dz], detail))
    }
  }
  return { track }
})();

// Open spaces of the north side: the mapped sports pitches and parks between
// Los Pastores, the N-357 and El Rinconcillo. The map gives outlines only. The
// sport is read from the size of each pitch, so markings, goals, nets, fences
// and planting are an interpretation, as is the furniture along the paths.
const northGreens = (() => {
  const ZONE = [-4300, -5000, 300, -1000];
  const inside = (x, z) => x > ZONE[0] && x < ZONE[2] && z > ZONE[1] && z < ZONE[3];
  // Places drawn whole by italia.js, camara.js, mirador.js and principe.js.
  const taken = (x, z) => x > -770 && x < -435 && z > -2186 && z < -1330 || !!hub.principe?.inZone?.(x, z);
  const generator = s => () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  };
  const site = (x, z, fn) => {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  };
  function off(x, z, ax, az, bx, bz) {
    const u = bx - ax, v = bz - az, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
    return hypot(x - ax - u * t, z - az - v * t)
  }
  function roadGap(x, z) {
    let best = 60;
    const k = key(x, z, 48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const s of index.get(k + i * 10000 + j) || []) best = min(best, off(x, z, s.x, s.z, s.X, s.Z) - roadWidth(s) / 2);
    return best
  }
  const plans = [], ways = new Map();
  for (const [kind, p] of urbanData.paths) for (let i = 2; i < p.length; i += 2) {
    if (!inside(p[i], p[i + 1])) continue;
    const leg = [p[i - 2], p[i - 1], p[i], p[i + 1], kind];
    for (let a = floor((min(leg[0], leg[2]) - 4) / 40); a <= floor((max(leg[0], leg[2]) + 4) / 40); a++)
      for (let b = floor((min(leg[1], leg[3]) - 4) / 40); b <= floor((max(leg[1], leg[3]) + 4) / 40); b++) {
        const k = a * 10000 + b;
        if (!ways.has(k)) ways.set(k, []);
        ways.get(k).push(leg)
      }
  }
  function wayGap(x, z) {
    let best = 9;
    for (const l of ways.get(key(x, z, 40)) || []) best = min(best, off(x, z, l[0], l[1], l[2], l[3]));
    return best
  }

  // ------------------------------------------------------------- pitches --
  const paint = new Map();
  function groundPass(x, z, X, Z, draw) {
    for (let i = floor(x / 120); i <= floor(X / 120); i++) for (let j = floor(z / 120); j <= floor(Z / 120); j++) {
      const k = i * 10000 + j;
      if (!paint.has(k)) paint.set(k, []);
      paint.get(k).push(draw)
    }
  }
  const pitches = [];
  for (const [kind, q] of areas) {
    if (kind !== 'pitch' || q.length > 10) continue;
    let x = 0, z = 0;
    for (let i = 0; i < 8; i += 2) { x += q[i] / 4; z += q[i + 1] / 4 }
    if (!inside(x, z) || taken(x, z) || hypot(x + 2257, z + 3674) < 20) continue;
    const a0 = atan2(q[3] - q[1], q[2] - q[0]), d0 = hypot(q[2] - q[0], q[3] - q[1]), d1 = hypot(q[4] - q[2], q[5] - q[3]);
    const a = d0 >= d1 ? a0 : a0 + PI / 2, L = max(d0, d1), W = min(d0, d1);
    if (L > 125 || W < 8 || blockedAt(x, z, 2)) continue;
    const sport = L > 74 ? 'eleven' : L > 50 ? 'seven' : W < 12 ? 'padel' : L > 31 && L < 44 && W < 21 ? 'tennis' : 'court';
    pitches.push({ x, z, a, L, W, sport, n: pitches.length })
  }
  const at = (p, u, v) => [p.x + u * cos(p.a) - v * sin(p.a), p.z + u * sin(p.a) + v * cos(p.a)];
  const inPitch = (x, z, pad) => pitches.some(p => {
    const u = (x - p.x) * cos(p.a) + (z - p.z) * sin(p.a), v = -(x - p.x) * sin(p.a) + (z - p.z) * cos(p.a);
    return abs(u) < p.L / 2 + pad && abs(v) < p.W / 2 + pad
  });
  const HARD = [['#3f6f8f', '#5b8f6a'], ['#a4573c', '#a4573c'], ['#4a7f63', '#a1583f'], ['#4b7a58', '#4b7a58']];

  function paintPitch(c, p) {
    const { L, W, sport } = p, l = L / 2, w = W / 2;
    c.save();
    c.translate(p.x, p.z);
    c.rotate(p.a);
    const rect = (u, v, U, V) => c.strokeRect(u, v, U - u, V - v), ring = (u, v, r, a = 0, b = 2 * PI) => { c.beginPath(); c.arc(u, v, r, a, b); c.stroke() };
    const line = (u, v, U, V) => { c.beginPath(); c.moveTo(u, v); c.lineTo(U, V); c.stroke() };
    c.strokeStyle = '#f1f1e8';
    if (sport === 'eleven' || sport === 'seven') {
      const n = sport === 'eleven' ? 14 : 10;
      for (let i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? '#4f7f47' : '#5a8b4f';
        c.fillRect(-l + i * L / n, -w, L / n + .05, W)
      }
      const m = 2, h = l - m, k = w - m, f = L / 105;
      c.lineWidth = .17;
      rect(-h, -k, h, k);
      line(0, -k, 0, k);
      ring(0, 0, 9.15 * f);
      for (const s of [-1, 1]) {
        rect(s * h, -min(k - 2, 20.16 * f), s * (h - 16.5 * f), min(k - 2, 20.16 * f));
        rect(s * h, -9.16 * f, s * (h - 5.5 * f), 9.16 * f);
        const b = .93, m0 = s > 0 ? PI - b : -b;
        ring(s * (h - 11 * f), 0, 9.15 * f, m0, m0 + 2 * b)
      }
      // Bare ground in the goalmouths.
      c.fillStyle = '#a1946a66';
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * (h - 2.4), 0, 2.2, 4.2, 0, 0, 2 * PI); c.fill() }
      c.restore();
      return
    }
    const [play, out] = HARD[sport === 'padel' ? 0 : (p.n * 7 + floor(abs(p.x))) % 4];
    c.fillStyle = out;
    c.fillRect(-l, -w, L, W);
    c.fillStyle = play;
    c.lineWidth = .12;
    if (sport === 'tennis' || sport === 'padel') {
      const pad = sport === 'padel', h = pad ? l - .1 : 11.885, k = pad ? w - .1 : 5.485, q = pad ? k : 4.115, t = pad ? h - 3 : 6.4;
      c.fillRect(-h, -k, 2 * h, 2 * k);
      rect(-h, -k, h, k);
      if (!pad) { line(-h, -q, h, -q); line(-h, q, h, q) }
      line(-t, -q, -t, q); line(t, -q, t, q); line(-t, 0, t, 0)
    } else {
      const h = l - 1.4, k = w - 1.2;
      c.fillRect(-h, -k, 2 * h, 2 * k);
      rect(-h, -k, h, k);
      line(0, -k, 0, k);
      ring(0, 0, min(3, k * .4));
      for (const s of [-1, 1]) {
        rect(s * h, -min(2.45, k * .4), s * (h - min(5.8, h * .4)), min(2.45, k * .4));
        ring(s * h, 0, min(6, k * .85), s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2)
      }
    }
    c.restore()
  }
  function drawPitch(p, detail) {
    const { L, W, sport } = p, l = L / 2, w = W / 2, white = 0xf2f1ea;
    const G = (u, v) => { const [x, z] = at(p, u, v); return elevation(x, z) };
    const P = (u, v, h) => { const [x, z] = at(p, u, v); return [x, elevation(x, z) + h, z] };
    const post = (u, v, h, r, k) => { const [x, z] = at(p, u, v); cylinder(x, z, G(u, v) - .2, r, h + .2, k, 6) };
    const bar = (u, v, y, a, b, c, k) => { const [x, z] = at(p, u, v); box(x, G(u, v) + y, z, a, b, c, k, p.a) };
    const goal = (u, half, h) => {
      for (const s of [-half, half]) post(u, s, h, .06, white);
      bar(u, 0, h - .06, .12, .12, half * 2, white);
      if (detail) {
        // Net: a few cords, slack towards the ground.
        const s = Math.sign(u), cord = (A, B) => quad(A, B, [B[0], B[1] + .035, B[2]], [A[0], A[1] + .035, A[2]], 0xdfe2dc);
        const back = (v, t) => P(u + s * (1.6 - .9 * t), v, h * t);
        for (let i = 0; i <= 4; i++) cord(back(-half, i / 4), back(half, i / 4));
        for (let i = 0, n = Math.round(half * 3); i <= n; i++) {
          const v = -half + 2 * half * i / n, A = back(v, 0), B = back(v, 1);
          quad(A, [A[0] + .03, A[1], A[2] + .03], [B[0] + .03, B[1], B[2] + .03], B, 0xdfe2dc);
          if (i === 0 || i === n) cord(P(u, v, h - .05), back(v, 1))
        }
      }
    };
    if (sport === 'eleven' || sport === 'seven') {
      const m = l - 2, f = L / 105;
      for (const s of [-1, 1]) goal(s * m, sport === 'eleven' ? 3.66 : 3, sport === 'eleven' ? 2.44 : 2);
      for (const s of [-1, 1]) {
        bar(s * 9 * f, -w - 1.4, 0, 5, 2, .08, 0x9dbcbf);
        bar(s * 9 * f, -w - .9, 2, 5.2, .1, 1.4, 0x2f6a80);
        bar(s * 9 * f, -w - 1, .4, 4.6, .08, .4, 0xd8a53c)
      }
      if (detail) for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const [x, z] = at(p, s * m, t * (w - 2));
        cylinder(x, z, G(s * m, t * (w - 2)), .025, 1.5, 0xe0b23a, 5)
      }
    } else if (sport === 'tennis' || sport === 'padel') {
      const k = sport === 'padel' ? w : 6.4;
      for (const s of [-k, k]) post(0, s, 1.05, .05, 0x2f3c3a);
      const A = P(0, -k, .06), B = P(0, k, .06), C = P(0, k, .98), D = P(0, -k, .98);
      hub.front(A, B, C, D, 64, k * 3, 2, .6);
      quad([D[0], D[1] - .07, D[2]], [C[0], C[1] - .07, C[2]], C, D, white)
    } else for (const s of [-1, 1]) {
      goal(s * (l - 1.4), 1.5, 2);
      // A basketball board over each goal.
      post(s * (l - .5), 0, 3.4, .09, 0x2f6a80);
      bar(s * (l - 1.1), 0, 3.3, 1.3, .1, .1, 0x2f6a80);
      bar(s * (l - 1.7), 0, 2.9, .06, 1.05, 1.8, white);
      bar(s * (l - 2), 0, 3.05, .45, .04, .45, 0xc9542c)
    }
    const tall = sport === 'eleven' ? 15 : sport === 'seven' ? 11 : 7;
    for (const [u, v] of tall > 9 ? [[-l * .5, -w - 2.6], [l * .5, -w - 2.6], [-l * .5, w + 2.6], [l * .5, w + 2.6]] : [[-l * .55, -w - .7], [l * .55, w + .7]]) {
      const [x, z] = at(p, u, v);
      if (roadGap(x, z) < .6) continue;
      post(u, v, tall, tall > 9 ? .15 : .08, 0x9aa19f);
      bar(u, v, tall, tall > 9 ? 2.6 : 1.1, .5, .24, 0x59615f);
      bar(u, v - Math.sign(v) * .14, tall + .06, tall > 9 ? 2.4 : 1, .38, .04, 0xf0eedd)
    }
  }
  for (const p of pitches) {
    const { L, W, sport } = p, l = L / 2, w = W / 2, R = hypot(l, w) + 4;
    groundPass(p.x - R, p.z - R, p.x + R, p.z + R, c => paintPitch(c, p));
    site(p.x, p.z, detail => drawPitch(p, detail));
    // The fence stops at roads, footpaths, buildings and neighbouring courts.
    const o = sport === 'eleven' || sport === 'seven' ? 4.4 : sport === 'padel' ? 0 : 1, H = o > 2 ? 1.15 : sport === 'padel' ? 3 : 2.9;
    const ring = [[-l - o, -w - o], [l + o, -w - o], [l + o, w + o], [-l - o, w + o]];
    for (let k = 0; k < 4; k++) {
      const A = ring[k], B = ring[(k + 1) % 4], D = hypot(B[0] - A[0], B[1] - A[1]), n = max(2, Math.round(D / 5));
      for (let i = 0; i < n; i++) {
        if (i === floor(n / 2) && !(k % 2)) continue;
        const a = at(p, A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n), b = at(p, A[0] + (B[0] - A[0]) * (i + 1) / n, A[1] + (B[1] - A[1]) * (i + 1) / n);
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if ([a, b, m].some(q => roadGap(...q) < 1.7 || wayGap(...q) < 2.6 || blockedAt(...q, .3) || pitches.some(t => t !== p && t.n < p.n && (() => {
          const u = (q[0] - t.x) * cos(t.a) + (q[1] - t.z) * sin(t.a), v = -(q[0] - t.x) * sin(t.a) + (q[1] - t.z) * cos(t.a);
          return abs(u) < t.L / 2 + 1.6 && abs(v) < t.W / 2 + 1.6
        })()))) continue;
        plans.push([a, b]);
        site(...m, detail => {
          const y = elevation(...a), Y = elevation(...b), base = o > 2 ? 0 : .3;
          if (base) for (const s of [-.1, .1]) {
            const nx = -(b[1] - a[1]) / 5 * s, nz = (b[0] - a[0]) / 5 * s;
            quad([a[0] + nx, y - .4, a[1] + nz], [b[0] + nx, Y - .4, b[1] + nz], [b[0] + nx, Y + base, b[1] + nz], [a[0] + nx, y + base, a[1] + nz], 0xb9b4a6, s > 0 ? .95 : .8)
          }
          if (detail || o < 2) hub.front([a[0], y + base, a[1]], [b[0], Y + base, b[1]], [b[0], Y + H, b[1]], [a[0], y + H, a[1]], 64, o > 2 ? 2 : 5, o > 2 ? 1 : 2, .55);
          box(a[0], y - .2, a[1], .08, H + .28, .08, 0x5f6b68, p.a);
          quad([a[0], y + H, a[1]], [b[0], Y + H, b[1]], [b[0], Y + H + .07, b[1]], [a[0], y + H + .07, a[1]], 0xd6d8d2)
        })
      }
    }
  }
  // Registered together, so no fence hides the next one from its own test.
  for (const [a, b] of plans) localObstacle([...a, ...b], 'wall');

  // --------------------------------------------------------------- parks --
  const spots = new Map();
  const spaced = (x, z, r) => {
    const a = floor(x / 8), b = floor(z / 8);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const [X, Z] of spots.get((a + i) * 10000 + b + j) || []) if (hypot(X - x, Z - z) < r) return false;
    const k = a * 10000 + b;
    if (!spots.has(k)) spots.set(k, []);
    spots.get(k).push([x, z]);
    return true
  };
  const clear = (x, z, r) => roadGap(x, z) > r + 1.2 && wayGap(x, z) > r + 1.4 && !blockedAt(x, z, r) && !inPitch(x, z, r + 3) && !taken(x, z) && !hub.keepClear?.(x, z);
  for (const [kind, p] of areas) {
    if (!/^(park|scrub|grass)$/.test(kind)) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, area = 0;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      x0 = min(x0, p[i]); x1 = max(x1, p[i]); z0 = min(z0, p[i + 1]); z1 = max(z1, p[i + 1]);
      area += (p[i] * p[j + 1] - p[j] * p[i + 1]) / 2
    }
    area = abs(area);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (!inside(cx, cz) || taken(cx, cz) || area < 260) continue;
    // Scrub and the great natural plots grow wild, like the land around them.
    if (kind === 'scrub' || area > 20000) {
      groundPass(x0, z0, x1, z1, (c, tile) => {
        c.beginPath();
        for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
        c.closePath();
        c.fillStyle = c.strokeStyle = landBase;
        c.lineWidth = .7;
        c.fill();
        c.stroke();
        c.clip();
        if (tile) hub.paintPaths(c, tile)
      });
      continue
    }
    const r = generator(floor(p[0] * 7 + p[1] * 3)), sort = floor(r() * 3);
    const want = area / (kind === 'park' ? 190 : 330);
    for (let i = 0, n = 0; i < want * 4 && n < want; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), k = r(), size = r();
      if (!insideRing(x, z, p) || !clear(x, z, 1.1) || !spaced(x, z, 6.4)) continue;
      n++;
      if (k < .24) {
        add(x, z, detail => {
          if (k < .1) oleander(x, z, 1.2 + size * .6, 0, detail);
          else for (let q = 0; q < 3; q++) shrub(x + cos(q * 2.1 + size * 6) * 1.1, .02, z + sin(q * 2.1 + size * 6) * 1.1, .7 + size * .3, .7 + .25 * q, detail)
        });
        continue
      }
      solidCircle(x, z, .3);
      add(x, z, detail => {
        if (sort === 0 && k < .7) stonePine(x, z, 6 + size * 3.4, 0, detail);
        else if (sort === 1 && k < .56) palm(x, z, 5 + size * 3);
        else grove(x, z, size < .3, 0, detail)
      })
    }
    if (kind !== 'park') continue;
    // Benches and lamps beside the footpaths that cross the park.
    const legs = new Set();
    for (let a = floor(x0 / 40); a <= floor(x1 / 40); a++) for (let b = floor(z0 / 40); b <= floor(z1 / 40); b++)
      for (const l of ways.get(a * 10000 + b) || []) legs.add(l);
    let run = 6;
    for (const [ax, az, bx, bz, type] of legs) {
      const d = hypot(bx - ax, bz - az), u = (bx - ax) / d, v = (bz - az) / d, w = [.9, 2.65, 1.2, 1.4, 2.3, .8][type] + .75;
      for (; run < d; run += 13) {
        const n = floor(ax + run), side = n % 2 ? 1 : -1, lamp = floor((ax + az + run) / 13) % 2;
        const x = ax + u * run - v * w * side, z = az + v * run + u * w * side;
        if (!insideRing(x, z, p) || roadGap(x, z) < 1.5 || blockedAt(x, z, .9) || inPitch(x, z, 1.5) || wayGap(x, z) < w - .3 || !spaced(x, z, 5)) continue;
        if (lamp) {
          solidCircle(x, z, .1);
          add(x, z, () => {
            cylinder(x, z, 0, .055, 4.1, 0x36433f, 7);
            cylinder(x, z, 4.05, .2, .3, 0xf0e8c4, 8);
            cylinder(x, z, 4.35, .27, .08, 0x2b3633, 8)
          })
        } else {
          const a = atan2(v, u) + (side > 0 ? PI : 0);
          solidBox(x, z, 2.7, .8, a);
          add(x, z, detail => { if (detail) seat(x, z, a) })
        }
      }
      run -= d
    }
  }

  const under = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    for (const draw of paint.get(key(x, z)) || []) {
      c.save();
      draw(c, pavement.get(key(x, z)));
      c.restore()
    }
    under(c, x, z, detail)
  };
  return { pitches, inPitch }
})();

export { accesoNorte, northGreens };
