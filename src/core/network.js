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
  const route = { id, name, w, length: 0, parts: [] };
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
      start: route.length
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
  exactRoads = grid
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

export { $, PI, sin, cos, hypot, atan2, abs, min, max, floor, roads, buildings, areas, sea, bayCoast, bayTanks, bayRunway, tangerRunway, inTanger, junctions, segments, index, cellSize, key, routes, nearest, indexRoads };
