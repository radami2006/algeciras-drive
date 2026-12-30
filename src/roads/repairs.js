import { abs, floor, hypot, index, junctions, key, max, min, roads, routes, segments } from '../core/network.js';
import { STRAIT, elevation, elevations, gridDepth, gridWidth, metres } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { transport } from '../data/transport.js';
import { urbanData } from '../data/urban.js';
import './viasgibraltar.js';
import { gradeCrossings, gradeSouth, layCrossings } from './crossings.js';
import { addDeck, shapeGround } from './accesosur.js';
import { shapeDeck, shapePlot } from './plataforma.js';

// Corrections applied to the loaded map before any road is built. src/data
// stays as extracted: everything here is worked out from it at load time, so
// the ground mesh, the wheels and the pedestrians all read the same surface.
//
// The IGN grid has six-metre nodes. Next to underpasses and where streets of
// different level cross it leaves short steps that no street has: Calle de
// Gerona climbs 19 % on average, but in steps of 0 % and 30 %. Those are
// spread along the street. A gradient that holds for fifty metres is the real
// relief (Calle Erizos, Sendero de Los Prisioneros...) and is left alone.
const LIMIT = .195,       // steepest short step left where the mean gradient is lower
  BASE = 8;               // metres between the two points of each constraint

// Bridges the terrain model removed. OSM way 252 is the A-7 slip road, a
// bridge (layer 1) over the La Menacha lane: at the level of the motorway
// beside it. Points are [x, z, height, radius].
const FIXED = [[-1735.5, -3460, 6.3, 9], [-1726, -3466, 5.3, 6], [-1717, -3464, 4.3, 5], [-1731, -3474, 5.1, 5], [-1722, -3478, 4.4, 5], [-1745, -3451, 6.4, 8],
  // The foot of the A-7 embankment, where the Agua Marina underpass comes out.
  [-2225.5, -68, 12.2, 5], [-2220, -69, 12.7, 4], [-2130, -261, 16.5, 4],
  // A street under the A-7 viaduct south of Los Pastores, over a 5 m hump
  // left where the embankment was filtered (raster: 22-26 m, falling evenly).
  [-1859, 1030, 26.2, 9]];

// Ways that OSM draws twice where the model has a single carriageway: 2415 is
// the other lane of the garage ramp at Paso de José Román (ways 2412-2414).
const SAME_RAMP = { 2415: 2413 };

const node = (i, j) => i + j * gridWidth;
// The three grid nodes and weights elevation() uses at a point.
function weights(x, z) {
  const u = (x + 10560) / 6, v = (z + 9240) / 6, i = floor(u), j = floor(v), a = u - i, b = v - j, k = node(i, j);
  return a + b <= 1 ? [k, 1 - a - b, k + 1, a, k + gridWidth, b] :
    [k + 1, 1 - b, k + gridWidth, 1 - a, k + gridWidth + 1, a + b - 1]
}
const inGrid = (x, z) => x > -10500 && z > -9180 && x < -10560 + (gridWidth - 10) * 6 && z < -9240 + (gridDepth - 10) * 6;

// Position at distance t along a route.
function pointAt(route, t) {
  const p = route.parts;
  let i = 0;
  while (i < p.length - 1 && p[i].start + p[i].d < t) i++;
  const s = p[i], a = (t - s.start) / s.d;
  return [s.x + (s.X - s.x) * a, s.z + (s.Z - s.z) * a, (s.X - s.x) / s.d, (s.Z - s.z) / s.d]
}

function spanInfo([ids, , bridge, half, , start, end, xy]) {
  const s = [0], pts = [];
  for (let i = 0; i < xy.length; i += 2) {
    pts.push([xy[i], xy[i + 1]]);
    if (i) s.push(s.at(-1) + hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]))
  }
  return { ids, bridge, half, start, end, pts, s }
}

// Streets that meet a ramp part-way, from distance `from` to `to` along the
// track, leaving out the approach itself. A few join between two vertices of
// the simplified track, so look at every junction near its axis.
function sideStreets(track, from, to) {
  const { pts, s, ids } = track, out = [];
  const project = (x, z) => {
    let best = { d: Infinity };
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1], [c, d] = pts[i], u = c - a, v = d - b, l = u * u + v * v;
      if (!l) continue;
      const t = max(0, min(1, ((x - a) * u + (z - b) * v) / l)), e = hypot(x - a - u * t, z - b - v * t);
      if (e < best.d) best = { d: e, s: s[i - 1] + t * Math.sqrt(l) }
    }
    return best
  };
  const seen = new Set();
  for (const [x, z] of pts) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
    for (const l of index.get(key(x, z, 48) + i * 10000 + j) || []) seen.add(l);
  for (const l of seen) {
    if (ids.includes(l.route.id) || SAME_RAMP[l.route.id]) continue;
    for (const [x, z, X, Z] of [[l.x, l.z, l.X, l.Z], [l.X, l.Z, l.x, l.z]]) {
      const p = project(x, z), t = min(1, 4 / l.d);
      if (p.d > .8 || p.s < from || p.s > to) continue;
      // The approach leaves the junction along the ramp.
      if (project(x + (X - x) * t, z + (Z - z) * t).d > .9) out.push({ s: p.s, x, z })
    }
  }
  return out
}

// Pairs whose nodes have not moved since they were last looked at need no other
// look. K holds the six nodes of each pair; mark(k) makes those of a node due.
function watch(K, nodes) {
  const first = new Int32Array(nodes + 1), pair = new Int32Array(K.length), due = new Uint8Array(K.length / 6).fill(1);
  for (let i = 0; i < K.length; i++) first[K[i]]++;
  for (let k = 0, sum = 0; k <= nodes; k++) first[k] = sum += first[k];
  for (let i = K.length - 1; i >= 0; i--) pair[--first[K[i]]] = i / 6 | 0;
  return { due, mark(k) { for (let i = first[k], e = first[k + 1]; i < e; i++) due[pair[i]] = 1 } }
}

function repairGround() {
  if (!elevations) return { moved: 0 };
  const H = metres(elevations), pinned = new Set(), anchors = [];
  const h = k => H[k];
  const at = w => H[w[0]] * w[1] + H[w[2]] * w[3] + H[w[4]] * w[5];
  // Nodes roofing a tunnel keep the mapped height: the bore hangs from them.
  for (const entry of transport.spans) {
    const T = spanInfo(entry);
    if (T.bridge || T.pts[0][1] > STRAIT) continue;
    for (let i = T.start + 1; i <= T.end; i++) {
      const [a, b] = T.pts[i - 1], [c, d] = T.pts[i], n = Math.ceil((T.s[i] - T.s[i - 1]) / 3);
      for (let k = 0; k <= n; k++) for (const r of [-T.half, 0, T.half]) {
        const u = (c - a) / (T.s[i] - T.s[i - 1]), v = (d - b) / (T.s[i] - T.s[i - 1]);
        const w = weights(a + (c - a) * k / n - v * r, b + (d - b) * k / n + u * r);
        pinned.add(w[0]).add(w[2]).add(w[4])
      }
    }
  }
  const fixed = new Set(), touched0 = [];
  const set = (x, z, y, r, strong) => {
    for (let i = floor((x - r + 10560) / 6); i <= (x + r + 10560) / 6; i++)
      for (let j = floor((z - r + 9240) / 6); j <= (z + r + 9240) / 6; j++) {
        const k = node(i, j), d = hypot(i * 6 - 10560 - x, j * 6 - 9240 - z);
        if (d > r || fixed.has(k) || !strong && pinned.has(k)) continue;
        H[k] = y;
        fixed.add(k)
      }
    anchors.push([x, z, y, r])
  };
  const ground = (x, z) => at(weights(x, z));
  for (const a of FIXED) set(...a, true);
  sagradoCorazon(set);
  shapeGround(set, ground);
  const settled = (x, z, y, soft) => { const k = node((x + 10560) / 6, (z + 9240) / 6); if (!fixed.has(k) && !pinned.has(k)) { H[k] = y; if (soft) touched0.push(k); else fixed.add(k) } };
  gradeCrossings(ground, settled, (x, z) => anchors.push([x, z]));
  // A ramp too short for its drop, or a street that joins it below ground:
  // the terrain model filled the cutting in. Lower the street to the ramp.
  for (const entry of transport.spans) {
    const T = spanInfo(entry);
    if (T.bridge || T.pts[0][1] > STRAIT) continue;
    // The N-357 may drop faster than a street before it is lowered.
    const most = T.ids[0] === 1 ? .21 : .17;
    for (const [inner, outer] of [[T.start, 0], [T.end, T.pts.length - 1]]) {
      const [px, pz] = T.pts[inner], y = ground(px, pz) - 6.1, L = abs(T.s[outer] - T.s[inner]);
      const [ox, oz] = T.pts[outer];
      if (ground(ox, oz) > y + .19 * L) set(ox, oz, y + .17 * L, T.half + 3);
      for (const q of sideStreets(T, min(T.s[inner], T.s[outer]), max(T.s[inner], T.s[outer]))) {
        // Let the ramp come out some five metres before the junction, and
        // clear a hump of ground between the two.
        const d = abs(q.s - T.s[inner]), y1 = min(ground(q.x, q.z), y + most * max(1, d - 5) + .2);
        if (d < 3) continue;
        if (y1 < ground(q.x, q.z) - .05) set(q.x, q.z, y1, 5, true);
        const f = 5 / d, hx = q.x + (px - q.x) * f, hz = q.z + (pz - q.z) * f;
        if (d > 12 && ground(hx, hz) > y1 + .3) set(hx, hz, y1, 4.5)
      }
    }
  }
  // ---- short steps along every street ----
  const ramps = transport.spans.filter(e => !e[2] && e[7][1] < STRAIT).map(spanInfo);
  // Their pieces, by squares of 50 m.
  const inclines = new Map();
  for (const T of ramps) for (let i = 1; i < T.pts.length; i++) {
    if (i > T.start && i <= T.end) continue;
    const [a, b] = T.pts[i - 1], [c, d] = T.pts[i], u = c - a, v = d - b, piece = { a, b, u, v, l: u * u + v * v };
    if (piece.l) for (let p = floor((min(a, c) - 2) / 50); p <= (max(a, c) + 2) / 50; p++) for (let q = floor((min(b, d) - 2) / 50); q <= (max(b, d) + 2) / 50; q++) {
      const k = p * 10000 + q;
      if (!inclines.has(k)) inclines.set(k, []);
      inclines.get(k).push(piece)
    }
  }
  const onRamp = (x, z) => !!inclines.get(key(x, z, 50))?.some(({ a, b, u, v, l }) => {
    if (abs(x - a) > 100 || abs(z - b) > 100) return false;
    const t = max(0, min(1, ((x - a) * u + (z - b) * v) / l));
    return hypot(x - a - u * t, z - b - v * t) < 1.5
  });
  const pairs = [], around = new Map();
  for (const a of anchors) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const k = key(a[0], a[1], 75) + i * 10000 + j;
    if (!around.has(k)) around.set(k, []);
    around.get(k).push(a)
  }
  const nearAnchor = (x, z) => !!around.get(key(x, z, 75))?.some(a => (x - a[0]) ** 2 + (z - a[1]) ** 2 < 5625);
  const spanned = new Set(transport.spans.flatMap(e => e[0]));
  for (const route of routes) {
    if (route.structure || !route.parts.length || route.length < 5) continue;
    if (spanned.has(route.id)) continue;
    const n = floor(route.length / 3), row = [];
    let used = false;
    for (let i = 0; i <= n; i++) {
      const t = i * route.length / n, [x, z, u, v] = pointAt(route, t);
      row.push({ t, x, z, u, v, y: inGrid(x, z) ? ground(x, z) : 0 })
    }
    if (!row.every(p => inGrid(p.x, p.z))) continue;
    const step = route.length / n, gap = max(1, Math.round(BASE / step)), far = Math.round(25 / step);
    for (let i = 0; i + 1 <= n; i++) {
      const j = min(n, i + gap), a = row[i], b = row[j];
      if (j - i < 1) continue;
      const g = abs(b.y - a.y) / (b.t - a.t), hot = nearAnchor(a.x, a.z);
      if (g > LIMIT || hot) used = true;
      const lo = max(0, i - far), hi = min(n, j + far);
      const mean = abs(row[hi].y - row[lo].y) / (row[hi].t - row[lo].t);
      // On the ramp of an underpass the wheels are on the ramp, not the ground.
      a.pair = { a, b, skip: onRamp(a.x, a.z) && onRamp(b.x, b.z), limit: hot ? max(.15, min(LIMIT, mean)) : max(LIMIT, mean * 1.03) }
    }
    if (!used) continue;
    const half = min(3, route.w * .36);
    for (const p of row) if (p.pair && !p.pair.skip) for (const r of [-half, 0, half]) {
      const { a, b, limit } = p.pair;
      pairs.push([weights(a.x - a.v * r, a.z + a.u * r), weights(b.x - b.v * r, b.z + b.u * r), limit * (b.t - a.t)])
    }
  }
  const touched = new Set([...fixed, ...touched0]);
  // Three nodes and weights for each end of a pair, side by side: this loop
  // is most of the cost of the whole repair.
  const N = pairs.length, K = new Int32Array(N * 6), W = new Float64Array(N * 6), free = new Float64Array(N), most = new Float64Array(N);
  pairs.forEach(([A, B, limit], n) => {
    let sum = 0;
    for (let i = 0; i < 6; i++) {
      const w = i < 3 ? A : B, k = w[i % 3 * 2], f = w[i % 3 * 2 + 1];
      K[n * 6 + i] = k;
      W[n * 6 + i] = f;
      if (!pinned.has(k) && !fixed.has(k)) sum += f * f
    }
    free[n] = sum;
    most[n] = limit
  });
  const still = new Uint8Array(H.length), again = watch(K, H.length);
  for (const k of pinned) still[k] = 1;
  for (const k of fixed) still[k] = 1;
  for (let pass = 0; pass < 220; pass++) {
    let worst = 0;
    for (let n = 0, o = 0; n < N; n++, o += 6) {
      if (!again.due[n]) continue;
      again.due[n] = 0;
      const d = H[K[o]] * W[o] + H[K[o + 1]] * W[o + 1] + H[K[o + 2]] * W[o + 2] - H[K[o + 3]] * W[o + 3] - H[K[o + 4]] * W[o + 4] - H[K[o + 5]] * W[o + 5];
      const over = (d < 0 ? -d : d) - most[n];
      if (over < .01 || free[n] < .02) continue;
      if (over > worst) worst = over;
      const f = (d > 0 ? over : -over) * .9 / max(free[n], .35);
      for (let i = 0; i < 6; i++) {
        const k = K[o + i];
        if (still[k]) continue;
        H[k] += (i < 3 ? -f : f) * W[o + i];
        again.mark(k);
        touched.add(k)
      }
    }
    if (worst < .02) break
  }
  // Ease the correction into the verge, so that no street sits in a trench.
  const edge = new Map();
  for (let ring = 0; ring < 2; ring++) {
    const next = new Map();
    for (const k of ring ? edge.keys() : touched) for (const d of [1, -1, gridWidth, -gridWidth]) {
      const q = k + d;
      if (touched.has(q) || edge.has(q) || pinned.has(q) || next.has(q)) continue;
      let t = 0, n = 0;
      for (const e of [1, -1, gridWidth, -gridWidth]) {
        const o = q + e, v = touched.has(o) ? h(o) - elevations[o] * .05 : edge.get(o) ?? null;
        if (v !== null) { t += v; n++ }
      }
      next.set(q, t / n * .55)
    }
    for (const [k, v] of next) edge.set(k, v)
  }
  let moved = 0, peak = 0, where;
  const write = (k, y) => {
    const v = Math.round((elevations[k] < 6 ? min(y, elevations[k] * .05 + 3) : max(.3, y)) * 20);
    if (v === elevations[k]) return;
    moved++;
    if (abs(v - elevations[k]) * .05 > peak) {
      peak = abs(v - elevations[k]) * .05;
      where = [k % gridWidth * 6 - 10560, floor(k / gridWidth) * 6 - 9240]
    }
    elevations[k] = v
  };
  for (const [k, v] of edge) if (elevations[k] > 6) write(k, elevations[k] * .05 + v);
  for (const k of touched) write(k, h(k));
  for (const shape of [shapeDeck, shapePlot]) shape((x, z, y) => { elevations[node((x + 10560) / 6, (z + 9240) / 6)] = Math.round(y * 20) }, (x, z) => elevations[node((x + 10560) / 6, (z + 9240) / 6)] * .05);
  return { moved, most: peak, where, anchors, pairs: pairs.length }
}

// ---- alignments --------------------------------------------------------
// Replace the geometry of one street, keeping both ends, in every index.
function reroute(route, pts) {
  for (const s of route.parts) {
    segments.splice(segments.indexOf(s), 1);
    for (const [a, b] of [[s.x, s.z], [s.X, s.Z]]) {
      const k = a + ',' + b, j = junctions.get(k);
      if (!j) continue;
      j.links = j.links.filter(l => l !== s);
      j.count = j.links.length;
      if (!j.count) junctions.delete(k)
    }
  }
  // The same cells that lay() files each part under.
  const cells = new Set();
  for (const s of route.parts) for (let t = 0; t <= s.d; t += 40) cells.add(key(s.x + (s.X - s.x) * t / s.d, s.z + (s.Z - s.z) * t / s.d, 48));
  for (const k of cells) if (index.has(k)) index.set(k, index.get(k).filter(s => s.route !== route));
  lay(route, pts)
}
function lay(route, pts) {
  const { name, w } = route;
  route.parts = [];
  route.length = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x, z] = pts[i - 1], [X, Z] = pts[i], d = hypot(X - x, Z - z);
    if (!d) continue;
    const s = { x, z, X, Z, w, d, name, route, start: route.length };
    route.length += d;
    route.parts.push(s);
    segments.push(s);
    for (const [a, b] of [[x, z], [X, Z]]) {
      const k = a + ',' + b, j = junctions.get(k) || { count: 0, a, b, width: 0, links: [] };
      j.links.push(s);
      j.count++;
      j.width = max(j.width, w);
      junctions.set(k, j)
    }
    let previous;
    for (let t = 0; t <= d; t += 40) {
      const k = key(x + (X - x) * t / d, z + (Z - z) * t / d, 48);
      if (k === previous) continue;
      previous = k;
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(s)
    }
  }
}

// A new way at the end of the list, with the lanes and the road number of `like`.
function addWay(like, pts) {
  const route = { id: routes.length, like: like.from ?? like.like ?? like.id, name: like.name, w: like.w, length: 0, parts: [] };
  roads.push([route.name, route.w, pts.flat()]);
  routes.push(route);
  urbanData.ways[route.id] = urbanData.ways[like.id];
  for (const ids of Object.values(transport.refs)) if (ids.includes(like.id)) ids.push(route.id);
  lay(route, pts);
  return route
}

// ---- A-7 over Calle Sagrado Corazón --------------------------------------
// The southbound carriageway passes over the street eleven metres from the
// lane that joins it, seven metres lower (raster: 21.7 and 14-17 m). One grid
// of six metres cannot hold both, and the road came out folded. This stretch
// of way 69 becomes a bridge with its own profile, on walled embankments, and
// the ground follows the streets below. The model of the bridge is approximate.
const DECK = [[-2133, -302.9], [-2140, -293.2], [-2152.1, -274.2], [-2156.7, -267], [-2157.9, -264.6], [-2167, -246.8]];
function bridgeSagradoCorazon() {
  const route = routes[69], at = route.parts.findIndex(s => s.x === DECK[0][0] && s.z === DECK[0][1]);
  if (at < 1) return;
  const pts = [[route.parts[0].x, route.parts[0].z], ...route.parts.map(s => [s.X, s.Z])];
  reroute(route, pts.slice(0, at + 1));
  const deck = addWay(route, DECK);
  addWay(route, [DECK.at(-1), pts.at(-1)]);
  transport.spans.push([[deck.id], 'Autovía del Mediterráneo', 1, 4.8, 2, 2, 4, DECK.flat(), 'level'])
}
const nearLine = (pts, x, z) => {
  let best = { d: Infinity }, run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], u = pts[i][0] - a, v = pts[i][1] - b, l = hypot(u, v);
    const t = max(0, min(1, ((x - a) * u + (z - b) * v) / (l * l))), d = hypot(x - a - u * t, z - b - v * t);
    if (d < best.d) best = { d, s: run + t * l };
    run += l
  }
  return best
};
function sagradoCorazon(set) {
  const north = [[-2148, -259.3], [-2139.6, -273.3], [-2130.1, -287.4], [-2120, -300.4]];
  const street = [[-2160.8, -273.2], [-2182.1, -292.5], [-2204, -305.6]], lane = [[-2187, -258.2], [-2182.7, -260.1], [-2172.5, -266.4], [-2164, -275.9], [-2152, -293.2]];
  const south = [[-2108.3, -332.7], ...DECK, [-2173.1, -234.9]], tunnel = [[-2136, -261], [-2158.4, -271.8]];
  const climb = s => s < 28.7 ? 14.9 + s * .13 : 18.6 + (s - 28.7) * .16;
  for (let x = -2214; x <= -2106; x += 6) for (let z = -330; z <= -234; z += 6) {
    const a = nearLine(north, x, z), b = nearLine(south, x, z), c = nearLine(street, x, z), e = nearLine(lane, x, z), t = nearLine(tunnel, x, z);
    // The deck is 38.7 to 104.4 m along the southbound line.
    const under = b.s > 47 && b.s < 95, top = 21.2 + max(0, min(.6, (b.s - 38) * .01));
    let y;
    if (a.d < 8.5 && x > -2154) y = a.s < 36 ? 21.8 : 21.8 - (a.s - 36) * .035;
    else if (t.d < 6.2 && (t.s < 24.8 || t.d < 3.2)) y = 20.9;
    else if (!under && b.d < 8.5) y = top;
    else if (min(c.d, e.d) < 6 && min(c.d, e.d) < b.d) {
      const u = 1 / (c.d * c.d + .1), v = 1 / (e.d * e.d + .1);
      y = (climb(c.s) * u + (e.s < 6 ? 15.4 : 14.9) * v) / (u + v)
    } else if (under && b.d < 6.5) y = e.d < 9 ? 16 : 20.6;
    if (y !== undefined) set(x, z, y, .1, true)
  }
}

// Streets are drawn at a nominal width, so one that runs beside a ramp can
// have its centre against the retaining wall. Move it over, tapering back to
// the mapped line, as far as a car and a walking strip need.
const ROOM = 1.45;
function clearWalls(passages) {
  const near = new Map(), done = [];
  for (const track of passages.values()) for (const wall of track.walls || []) {
    const { p } = wall, q = { p, track };
    for (let i = floor((min(p[0], p[2]) - 4) / 12); i <= (max(p[0], p[2]) + 4) / 12; i++)
      for (let j = floor((min(p[1], p[3]) - 4) / 12); j <= (max(p[1], p[3]) + 4) / 12; j++) {
        const k = i * 10000 + j;
        if (!near.has(k)) near.set(k, []);
        near.get(k).push(q)
      }
  }
  // Signed distance out of the ramp from its wall, and the way out.
  function clearance(x, z) {
    let best;
    for (const { p, track } of near.get(key(x, z, 12)) || []) {
      const u = p[2] - p[0], v = p[3] - p[1], l = u * u + v * v;
      if (!l) continue;
      const t = ((x - p[0]) * u + (z - p[1]) * v) / l;
      if (t < -.15 || t > 1.15) continue;
      const len = Math.sqrt(l), mx = (p[0] + p[2]) / 2, mz = (p[1] + p[3]) / 2;
      let nx = -v / len, nz = u / len, axis, d2 = Infinity;
      for (const s of track.sections) {
        const d = (s.a.x + s.b.x - 2 * mx) ** 2 + (s.a.z + s.b.z - 2 * mz) ** 2;
        if (d < d2) { d2 = d; axis = s }
      }
      if ((mx - axis.a.x) * nx + (mz - axis.a.z) * nz < 0) { nx = -nx; nz = -nz }
      const d = (x - p[0]) * nx + (z - p[1]) * nz;
      // The approach of the ramp itself runs down its middle.
      if (d > ROOM || d < .6 - track.half) continue;
      if (!best || d < best.d) best = { d, nx, nz }
    }
    return best
  }
  for (const route of routes) {
    if (route.structure || !route.parts.length) continue;
    if (!route.parts.some(s => near.has(key((s.x + s.X) / 2, (s.z + s.Z) / 2, 12)) || near.has(key(s.x, s.z, 12)) ||
      near.has(key(s.X, s.Z, 12)) || s.d > 20)) continue;
    const n = max(1, Math.ceil(route.length / 4)), push = [];
    let any = false;
    for (let i = 0; i <= n; i++) {
      const [x, z] = pointAt(route, i * route.length / n), c = clearance(x, z);
      push.push(c ? { x, z, k: ROOM - c.d, nx: c.nx, nz: c.nz } : { x, z, k: 0 });
      any ||= !!c
    }
    if (!any) continue;
    // Spread each displacement at one metre in 2.5 along the street. The
    // ends stay on their junctions, which other streets share.
    const step = route.length / n, out = push.map(() => ({ k: 0 }));
    push.forEach((p, i) => {
      if (p.k) for (let j = 1; j < n; j++) {
        const k = p.k - max(0, abs(j - i) * step - 3) / 2.5;
        if (k > out[j].k) out[j] = { k, nx: p.nx, nz: p.nz }
      }
    });
    const pts = push.map((p, i) => {
      const o = out[i];
      const x = o.k ? +(p.x + o.nx * o.k).toFixed(2) : p.x, z = o.k ? +(p.z + o.nz * o.k).toFixed(2) : p.z;
      return o.k && !insideBuilding(x, z, elevation(x, z) + .5) ? [x, z] : i === 0 || i === n ? null : [p.x, p.z]
    });
    const first = route.parts[0], last = route.parts.at(-1), keep = [[first.x, first.z]];
    // Keep mapped vertices outside the corrected stretch: side streets join there.
    const moved = t => { const i = Math.round(t / step); return out[i]?.k || out[i - 1]?.k || out[i + 1]?.k };
    const stations = [];
    for (let i = 1; i < n; i++) if (out[i].k) stations.push([i * step, pts[i]]);
    for (const s of route.parts.slice(1)) {
      const shared = junctions.get(s.x + ',' + s.z)?.links.some(l => l.route !== route);
      if (shared) {
        for (let i = stations.length - 1; i >= 0; i--) if (abs(stations[i][0] - s.start) < 3) stations.splice(i, 1);
        stations.push([s.start, [s.x, s.z]])
      } else if (!moved(s.start)) stations.push([s.start, [s.x, s.z]])
    }
    stations.sort((a, b) => a[0] - b[0]);
    for (const [, p] of stations) keep.push(p);
    keep.push([last.X, last.Z]);
    reroute(route, keep);
    done.push([route.id, max(...out.map(o => o.k)).toFixed(2)])
  }
  return done
}

// The Acceso Norte deck lands between the port streets. OSM maps its two
// carriageways (ways 22690114 and 22690115); transport.js follows only the
// western one down the ramp. Centre the deck between both, back to the quay
// road where it lands.
const EAST = [-165.8, -2000.1, -150.1, -1979.5, -135.7, -1958.5, -118.8, -1927.6, -110.8, -1912.4, -100.5, -1888.6,
  -92.6, -1864.5, -85.8, -1840.7, -80.7, -1816.3, -76.8, -1791.1, -74.6, -1766.6, -73.7, -1741.5];
function centredViaduct(entry) {
  const xy = entry[7], out = xy.slice(), total = xy.length;
  for (let i = 0; i < total; i += 2) {
    const x = xy[i], z = xy[i + 1];
    if (z < -1990 || x < -170) continue;
    let best = Infinity, X, Z;
    for (let k = 2; k < EAST.length; k += 2) {
      const a = EAST[k - 2], b = EAST[k - 1], u = EAST[k] - a, v = EAST[k + 1] - b;
      const t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), d = hypot(x - a - u * t, z - b - v * t);
      if (d < best) { best = d; X = a + u * t; Z = b + v * t }
    }
    const f = .5 * max(0, min(1, (z + 1990) / 60)) * max(0, min(1, (-1757 - z) / 32));
    out[i] = +(x + (X - x) * f).toFixed(2);
    out[i + 1] = +(z + (Z - z) * f).toFixed(2)
  }
  return Object.assign(entry.slice(), { 7: out })
}

// Way 205 begins with the same western carriageway, on the ground under the
// deck: it is the quay road only from the landing on.
function trimQuayRoad() {
  const route = routes[205], i = route.parts.findIndex(s => s.x === -85.8 && s.z === -1757);
  if (i > 0) reroute(route, [[-85.8, -1757], ...route.parts.slice(i).map(s => [s.X, s.Z])])
}
// The lane into the lower car park of Puerta Europa goes under the deck: it
// stops at the door instead of climbing through the parapet.
for (const route of routes) {
  const p = route.parts[0];
  if (p?.x === -1962.5 && p.X === -1969.9) reroute(route, [[-1962.5, -527.9], [-1969.9, -525.3], [-1989.4, -502]]);
  else if (p?.x === -2003.7 && p.X === -2011.3) reroute(route, [[-1989.4, -502], [-1992, -500.2]])
}

// Some 1,400 streets of the extract end on the side of another without a
// shared vertex: to look at they meet, but no route, no give-way line and no
// car could turn there. Split the other street at that point.
function joinTees() {
  const spans = new Set(transport.spans.flatMap(e => e[0]));
  let joined = 0;
  for (const j of [...junctions.values()]) {
    if (j.count !== 1 || spans.has(j.links[0].route.id)) continue;
    const own = j.links[0], { a: x, b: z } = j;
    let best = .75, s, t;
    for (const q of index.get(key(x, z, 48)) || []) {
      if (q.route === own.route || spans.has(q.route.id)) continue;
      const k = ((x - q.x) * (q.X - q.x) + (z - q.z) * (q.Z - q.z)) / q.d;
      if (k < 1 || k > q.d - 1) continue;
      const e = hypot(x - q.x - (q.X - q.x) * k / q.d, z - q.z - (q.Z - q.z) * k / q.d);
      if (e < best) { best = e; s = q; t = k }
    }
    if (!s || abs((s.X - s.x) * (own.X - own.x) + (s.Z - s.z) * (own.Z - own.z)) > .97 * s.d * own.d) continue;
    const { route } = s, end = junctions.get(s.X + ',' + s.Z);
    const rest = { ...s, x, z, d: hypot(s.X - x, s.Z - z) };
    s.X = x; s.Z = z; s.d = hypot(x - s.x, z - s.z);
    rest.start = s.start + s.d;
    end.links[end.links.indexOf(s)] = rest;
    j.links.push(s, rest);
    j.count += 2;
    j.width = max(j.width, s.w);
    route.parts.splice(route.parts.indexOf(s) + 1, 0, rest);
    segments.push(rest);
    // The first half stays filed under the cells of the whole.
    let last;
    for (let q = 0; q <= rest.d; q += 40) {
      const k = key(x + (rest.X - x) * q / rest.d, z + (rest.Z - z) * q / rest.d, 48);
      if (k === last) continue;
      last = k;
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(rest)
    }
    joined++
  }
  return joined
}
const tees = joinTees();

// The northbound A-7 over the Palmones: the two extracts of the map stop on
// either bank.
addWay(routes[4612], [[-1737, -3594.5], [-1729.5, -3621], [-1717.9, -3655.4]]);
// The carriageway of the port that climbs to the bridge of the northern access
// stopped 140 m short of it. Drawn on the PNOA orthophoto.
addWay(routes[923], [[-76.6, -1620.5], [-76.3, -1660], [-76.6, -1700], [-77.8, -1730], [-81, -1748], [-85.8, -1757]]);
bridgeSagradoCorazon();
addDeck(routes, transport.spans);
layCrossings(reroute, addWay);
const groundRepairs = repairGround();
gradeSouth();
trimQuayRoad();
globalThis.roadRepairs = { ground: groundRepairs, tees };

export { watch, clearWalls, centredViaduct, sideStreets, spanInfo, SAME_RAMP, groundRepairs };
