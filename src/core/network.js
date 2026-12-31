import { hub, register } from './hub.js';
import { CITY } from '../data/city.js';
import { BAY } from '../data/bay.js';
import { TANGER } from '../data/tanger.js';
import { added, mended } from './tangerplots.js';
import { VIAS } from '../data/gibraltarvias.js';
import { GONE, MORE } from './buildingsmore.js';
import { HEIGHTS, VOID } from './alturas.js';
import { ADDED, EMPTY, TALL } from './alturasbarrios.js';
import { linea } from './lalinearows.js';
import { BUILT, NOTHING, ROOFTOPS } from './palmonesdatos.js';
import { BAY_HEIGHTS } from './alturasbahia.js';
import './roofs.js'; // reads the rows before any is dropped or added
register({ get $() { return $ }, get PI() { return PI }, get sin() { return sin }, get cos() { return cos }, get hypot() { return hypot }, get atan2() { return atan2 }, get abs() { return abs }, get min() { return min }, get max() { return max }, get floor() { return floor }, get roads() { return roads }, get buildings() { return buildings }, get areas() { return areas }, get sea() { return sea }, get junctions() { return junctions }, get segments() { return segments }, get index() { return index }, get cellSize() { return cellSize }, get key() { return key }, set key(v) { key = v }, get routes() { return routes }, get nearest() { return nearest }, set nearest(v) { nearest = v } });

const $ = id => document.getElementById(id),
  PI = Math.PI,
  {
    sin,
    cos,
    atan2,
    abs,
    min,
    max,
    floor
  } = Math;
// Math.hypot guards against overflow and takes ten times longer.
const hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const [roads, buildings, areas, sea] = CITY;
// The rest of the bay follows Algeciras, whose indices stay as they were.
linea(BAY[1], BAY[0]);
for (const [own, more] of [[roads, BAY[0]], [buildings, BAY[1]], [areas, BAY[2]], [roads, TANGER[0]], [buildings, mended(TANGER[1])], [areas, TANGER[2]], [buildings, MORE], [buildings, ADDED], [buildings, BUILT], [buildings, added(mended(TANGER[1]), TANGER[0])], [roads, VIAS]]) for (const item of more) own.push(item);
for (const [x, z] of GONE) { const i = buildings.findIndex(([, p]) => p[0] === x && p[1] === z); if (i >= 0) buildings.splice(i, 1) }
// Two tables by first corner: outlines with nothing on them, and true heights.
{
  const id = p => Math.round(p[0] * 10) + ' ' + Math.round(p[1] * 10), none = new Set([...VOID.split('\n'), ...EMPTY.split('\n')]), tall = new Map([...HEIGHTS.split('\n'), ...TALL.split('\n')].map(r => { const i = r.lastIndexOf(' '); return [r.slice(0, i), r.slice(i + 1) / 10] }));
  for (const k of NOTHING.split('\n')) none.add(k);
  for (const r of ROOFTOPS.split('\n')) { const [x, z, , h] = r.split(' '); if (h) tall.set(x + ' ' + z, h / 10) }
  let n = 0;
  for (const b of buildings) { const k = id(b[1]); if (none.has(k)) continue; const h = tall.get(k) ?? BAY_HEIGHTS.get(k); if (h) b[0] = h; buildings[n++] = b }
  buildings.length = n
}
// The port of Tangier is paved from the city to the ends of its moles.
for (const [x, z, X, Z] of [[1420, 15130, 2130, 15420], [1705, 15340, 3070, 15810], [1930, 15740, 2770, 16400]]) areas.push(['apron', [x, z, X, z, X, Z, x, Z]]);
const bayCoast = [...BAY[3], ...TANGER[3]], tangerRunway = TANGER[4], inTanger = z => z > 10200, bayTanks = BAY[4], bayRunway = BAY[5];
// The local street extract misspells the avenue name.
for (const road of roads)
  if (road[0] === 'Paseo Juan Pérez Arriate') road[0] = 'Avenida Juan Pérez Arriete';
// Two lanes of 3.3 m each way, as on the orthophoto: the planted median of the
// avenue takes the rest.
for (const road of roads) if (/^Avenida (de )?Carlos Cano$/.test(road[0])) { road[0] = 'Avenida Carlos Cano'; if (road[1] === 9) road[1] = 6.6 }
const junctions = new Map(),
  segments = [],
  index = new Map(),
  cellSize = 120;

function key(x, z, s = cellSize) {
  return floor(x / s) * 10000 + floor(z / s)
}

const routes = [];
for (const [id, [name, w, p]] of roads.entries()) {
  // All the streets have the same fields from the start, in the same order:
  // whoever reads them, millions of times, finds them at once.
  const route = { id, name, w, length: 0, parts: [], base: undefined, wide: undefined, ring: undefined, structure: undefined, highwayRef: undefined, kind: undefined, oneWay: undefined, link: undefined, open: undefined, country: undefined };
  routes.push(route);
  for (let i = 2; i < p.length; i += 2) {
    const x = p[i - 2], z = p[i - 1], X = p[i], Z = p[i + 1], d = hypot(X - x, Z - z);
    if (!d) continue;
    let s = {
      x,
      z,
      X,
      Z,
      w,
      d,
      name,
      route,
      start: route.length,
      dx: undefined, dz: undefined, left: undefined, right: undefined, before: undefined, after: undefined
    };
    route.length += d;
    route.parts.push(s);
    segments.push(s);
    for (let [a, b] of [
        [x, z],
        [X, Z]
      ]) {
      let k = a + ',' + b,
        entry = junctions.get(k) || {
          count: 0,
          a,
          b,
          width: 0,
          links: []
        };
      entry.links.push(s);
      entry.count++;
      entry.width = max(entry.width, w);
      junctions.set(k, entry)
    }
    let previous;
    for (let j = 0; j <= d; j += 40) {
      let k = key(x + (X - x) * j / d, z + (Z - z) * j / d, 48);
      if (k === previous) continue;
      previous = k;
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(s)
    }

  }
}

// Once the districts have finished editing the network, most exact
// searches (police and waypoints) can stop in one bucket. Unlike the
// sampled driving grid this covers every segment in the bucket, plus
// any outside it that could score below 24 m after the width bonus.
// Keep original order, including ties at junctions.
const exactRadius = 24;
let exactRoads;
function indexRoads() {
  const grid = new Map();
  for (const s of segments) {
    const pad = exactRadius + s.w * .42 + 1e-6;
    const left = floor((min(s.x, s.X) - pad) / 128), right = floor((max(s.x, s.X) + pad) / 128);
    const top = floor((min(s.z, s.Z) - pad) / 128), bottom = floor((max(s.z, s.Z) + pad) / 128);
    for (let i = left; i <= right; i++) for (let j = top; j <= bottom; j++) {
      const id = i * 10000 + j;
      let list = grid.get(id);
      if (!list) grid.set(id, list = []);
      list.push(s)
    }
  }
  exactRoads = grid;
  net = null
}

// ---- the way over the streets ----
// The junctions as numbers: `first` says where the neighbours of each one
// start in `to` and `cost`, and `part` which piece of the network it is in
// (an island or a cut-off yard has no way to the rest, and there is no use
// in searching for one). Built on the first search after the last change.
let net;
function mesh() {
  const ids = new Map(), X = [], Z = [], rows = [];
  const id = (x, z) => {
    const k = x + ',' + z;
    let i = ids.get(k);
    if (i === undefined) { ids.set(k, i = X.length); X.push(x); Z.push(z); rows.push(null) }
    return i
  };
  let edges = 0;
  for (const [k, j] of junctions) {
    const c = k.indexOf(','), x = +k.slice(0, c), z = +k.slice(c + 1);
    rows[id(x, z)] = j.links;
    edges += j.links.length
  }
  const n = rows.length;
  const first = new Int32Array(n + 1), to = new Int32Array(edges), cost = new Float64Array(edges);
  let e = 0;
  for (let i = 0; i < n; i++) {
    first[i] = e;
    for (const l of rows[i]) {
      to[e] = l.x === X[i] && l.z === Z[i] ? id(l.X, l.Z) : id(l.x, l.z);
      cost[e++] = l.d
    }
  }
  first[n] = e;
  // Ends with no junction of their own: reached, but nothing leaves them.
  const all = X.length, part = new Int32Array(all).map((_, i) => i);
  const root = i => { while (part[i] !== i) i = part[i] = part[part[i]]; return i };
  for (let i = 0; i < n; i++) for (let k = first[i]; k < first[i + 1]; k++) {
    const a = root(i), b = root(to[k]);
    if (a !== b) part[a] = b
  }
  for (let i = 0; i < all; i++) part[i] = root(i);
  return net = {
    ids, n, first, to, cost, part, x: Float64Array.from(X), z: Float64Array.from(Z),
    best: new Float64Array(all), prev: new Int32Array(all), seen: new Uint32Array(all), turn: 0,
    heapF: [], heapG: [], heapN: []
  }
}

// A* from one point to another: the junctions on the way and the end, or
// null. `far` is the limit of junctions looked at.
function route(from, to, far = 2500) {
  const a = nearest(from.x, from.z, true), b = nearest(to.x, to.z, true);
  if (!a || !b) return null;
  if (a.s === b.s) return [{x: b.x, z: b.z}];
  const m = net || mesh(), {ids, first, cost, part, x: X, z: Z, best, prev, seen, heapF: F, heapG: G, heapN: N} = m, next = m.to;
  const at = (x, z) => ids.get(x + ',' + z) ?? -1;
  const goal0 = at(b.s.x, b.s.z), goal1 = at(b.s.X, b.s.Z), s0 = at(a.s.x, a.s.z), s1 = at(a.s.X, a.s.Z);
  const joined = (i, j) => i >= 0 && j >= 0 && part[i] === part[j];
  if (!joined(s0, goal0) && !joined(s0, goal1) && !joined(s1, goal0) && !joined(s1, goal1)) return null;
  const turn = m.turn = m.turn + 1 >>> 0, bx = b.x, bz = b.z;
  let size = 0;
  const push = (i, g) => {
    if (seen[i] !== turn) { seen[i] = turn; prev[i] = -1 }
    else if (best[i] <= g) return false;
    best[i] = g;
    const dx = X[i] - bx, dz = Z[i] - bz, f = g + Math.sqrt(dx * dx + dz * dz);
    let k = size++;
    while (k > 0) {
      const p = k - 1 >> 1;
      if (F[p] <= f) break;
      F[k] = F[p]; G[k] = G[p]; N[k] = N[p];
      k = p
    }
    F[k] = f; G[k] = g; N[k] = i;
    return true
  };
  if (s0 >= 0) push(s0, hypot(a.s.x - a.x, a.s.z - a.z));
  if (s1 >= 0) push(s1, hypot(a.s.X - a.x, a.s.Z - a.z));
  for (let tries = 0; size && tries < far; tries++) {
    const cur = N[0], g = G[0];
    if (--size) {
      const f = F[size], lg = G[size], ln = N[size];
      let k = 0;
      for (; ;) {
        let c = k * 2 + 1;
        if (c >= size) break;
        if (c + 1 < size && F[c + 1] < F[c]) c++;
        if (F[c] >= f) break;
        F[k] = F[c]; G[k] = G[c]; N[k] = N[c];
        k = c
      }
      F[k] = f; G[k] = lg; N[k] = ln
    }
    if (g > best[cur]) continue;
    if (cur === goal0 || cur === goal1) {
      const path = [{x: bx, z: bz}];
      for (let i = cur; i >= 0; i = prev[i]) path.push({x: X[i], z: Z[i]});
      return path.reverse()
    }
    if (cur >= m.n) continue;
    for (let k = first[cur], end = first[cur + 1]; k < end; k++) if (push(next[k], g + cost[k])) prev[next[k]] = cur
  }
  return null
}

function nearest(x, z, all = false) {
  let best = Infinity, chosen, hitX, hitZ, distance;
  function scan(list) {
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i], dx = s.X - s.x, dz = s.Z - s.z;
      const t = max(0, min(1, ((x - s.x) * dx + (z - s.z) * dz) / (s.d * s.d)));
      const X = s.x + t * dx, Z = s.z + t * dz;
      const d2 = (x - X) ** 2 + (z - Z) ** 2, margin = s.w * .42;
      if (best + margin <= 0 || d2 >= (best + margin) ** 2) continue;
      const d = Math.sqrt(d2);
      if (d - margin < best) {
        best = d - margin;
        chosen = s;
        hitX = X;
        hitZ = Z;
        distance = d
      }
    }
  }
  if (all) {
    if (exactRoads) scan(exactRoads.get(key(x, z, 128)));
    if (best >= exactRadius) {
      best = Infinity;
      scan(segments)
    }
  }
  else {
    const k = key(x, z, 48);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) scan(index.get(k + i * 10000 + j))
  }
  if (chosen) return {s: chosen, x: hitX, z: hitZ, dist: distance}
}

export { $, PI, sin, cos, hypot, atan2, abs, min, max, floor, roads, buildings, areas, sea, bayCoast, bayTanks, bayRunway, tangerRunway, inTanger, junctions, segments, index, cellSize, key, routes, nearest, indexRoads, route };
