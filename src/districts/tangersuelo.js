import { hub } from '../core/hub.js';
import { atlasRows, atlasWidth, elevation, gridDepth, gridWidth, orthophoto, south, southZ } from '../core/terrain.js';
import { abs, areas, bayCoast, floor, hypot, max, min, nearest, routes, tangerRunway } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle } from '../core/roam.js';
import { cover } from '../scene/world.js';
import { landAt, landMask } from '../scene/landcover.js';
import { lite } from '../core/graphics.js';
import { riprap } from '../scene/seawall.js';
import { block, face, raiseField, tube } from '../scene/monument.js';
import { T, mesh, scene } from '../scene/world.js';
import { yardFinish } from './puertovivo.js';
import { watch } from '../roads/repairs.js';
import { quarters } from './tangercalles.js';

// The ground of Tangier, put right before anything is drawn on it: the quays
// of the port at one level, streets without the short steps of the relief
// model, and paving where the map only says "port" or "square".
const UNIT = 20, node = (x, z) => Math.round((x + 10560) / 6) + gridWidth * Math.round((z - southZ) / 6);
const QUAY = 2.6;

const bare = [], clearBefore = hub.keepClear;
hub.keepClear = (x, z) => z > southZ && bare.some(([x0, z0, x1, z1, p]) => x > x0 && x < x1 && z > z0 && z < z1 && (!p || insideRing(x, z, p))) || !!clearBefore?.(x, z);
function pave(ring, color) {
  const path = new Path2D(), xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2);
  for (let i = 0; i < ring.length; i += 2) path.lineTo(ring[i], ring[i + 1]);
  path.closePath();
  const span = [min(...xs), min(...zs), max(...xs), max(...zs)];
  bare.push([...span, ring]);
  cover(...span, 'zones', { path, color, edge: 0 })
}

// ---- the harbour ----
// The coast of the map from the beach to the west mole (vertices 178 to 312),
// closed through the open sea.
const coast = bayCoast.at(-1), shore = coast.slice(178 * 2, 313 * 2);
const water = [...shore, 1000, 15000, 3200, 15000, 3200, 16687];
const wet = (x, z) => insideRing(x, z, water);
const PORT = [1250, 15440, 1330, 15470, 1440, 15480, 1500, 15530, 1600, 15600, 1700, 15640, 1750, 15690, 1725, 15760, 1715, 15830, 1728, 15900, 1745, 16100, 1760, 16300, 1800, 16390,
  1860, 16480, 1880, 16510, 2130, 16640, 2180, 16610, 2520, 16445, 2790, 16260, 2920, 16280, 2920, 16060, 2740, 15700, 3070, 15440, 3070, 15380, 2140, 15130, 1400, 15120, 1250, 15250];
const edgeGap = (x, z) => {
  let best = 1e9;
  for (let i = 2; i < shore.length; i += 2) {
    const a = shore[i - 2], b = shore[i - 1], u = shore[i] - a, v = shore[i + 1] - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    best = min(best, (x - a - u * t) ** 2 + (z - b - v * t) ** 2)
  }
  return Math.sqrt(best)
};
const roadGap = (x, z) => { const r = nearest(x, z); return r ? r.dist - r.s.w / 2 : 99 };
const sandy = (x, z) => x > 2200 && z > 16655 - (x - 2230) * .72;
function harbour() {
  for (let x = 1230; x <= 3072; x += 6) for (let z = 15126; z <= 16650; z += 6) {
    if (x < 1560 && z > 15470) continue;
    const k = node(x, z), h = south[k] / UNIT, d = edgeGap(x, z), sand = sandy(x, z), yard = !sand && insideRing(x, z, PORT);
    if (sand && (wet(x, z) || d < 14)) continue;
    if (wet(x, z)) {
      if (h > -1.9 && (d > 30 || roadGap(x, z) > 5)) south[k] = -2 * UNIT;
      continue
    }
    if (d < 6 && roadGap(x, z) > 5) { south[k] = -2 * UNIT; continue }
    // Reclaimed ground climbs gently from the quay; the town behind it more.
    const cap = yard ? QUAY + .045 * max(0, d - 12) : QUAY + .07 * max(0, min(d, 60) - 12) + .4 * max(0, d - 60);
    if (yard || x > 1560) south[k] = Math.round(max(yard ? QUAY : h, min(h, cap)) * UNIT)
  }
  // The slope up to the avenue came in facets of six metres.
  for (let pass = 0; pass < 3; pass++) {
    const soft = [];
    for (let x = 1590; x <= 2300; x += 6) for (let z = 15640; z <= 16720; z += 6) {
      const k = node(x, z), d = edgeGap(x, z);
      if (wet(x, z) || d < 18 || d > 190) continue;
      let t = 0;
      for (const [q, w] of [[0, 4], [1, 2], [-1, 2], [gridWidth, 2], [-gridWidth, 2], [gridWidth + 1, 1], [gridWidth - 1, 1], [-gridWidth + 1, 1], [-gridWidth - 1, 1]]) t += max(QUAY * UNIT, south[k + q]) * w;
      soft.push([k, Math.round(t / 16)])
    }
    for (const [k, y] of soft) south[k] = y
  }
}

// ---- streets ----
// The same correction repairs.js makes in Algeciras: steps shorter than fifty
// metres are spread along the street, longer slopes are the real relief.
const LIMIT = .175, MOST = .2, BASE = 7;
function weights(x, z) {
  const u = (x + 10560) / 6, v = (z - southZ) / 6, i = floor(u), j = floor(v), a = u - i, b = v - j, k = i + j * gridWidth;
  return a + b <= 1 ? [k, 1 - a - b, k + 1, a, k + gridWidth, b] : [k + 1, 1 - b, k + gridWidth, 1 - a, k + gridWidth + 1, a + b - 1]
}
function streets() {
  const moved = new Set(), pairs = [];
  for (const route of routes) {
    if (route.structure || !route.parts.length || route.length < 5 || route.parts[0].z < southZ + 40) continue;
    const n = max(1, floor(route.length / 3)), row = [], step = route.length / n;
    let k = 0;
    for (let i = 0; i <= n; i++) {
      const t = i * step, p = route.parts;
      while (k < p.length - 1 && p[k].start + p[k].d < t) k++;
      const s = p[k], f = (t - s.start) / s.d, x = s.x + (s.X - s.x) * f, z = s.z + (s.Z - s.z) * f;
      row.push({ x, z, u: (s.X - s.x) / s.d, v: (s.Z - s.z) / s.d, y: elevation(x, z) })
    }
    const gap = max(1, Math.round(BASE / step)), far = Math.round(25 / step), half = min(3, route.w * .36);
    const steep = row.some((a, i) => i < n && abs(row[min(n, i + gap)].y - a.y) > LIMIT * step * (min(n, i + gap) - i));
    if (!steep) continue;
    for (let i = 0; i < n; i++) {
      const j = min(n, i + gap), a = row[i], b = row[j], lo = max(0, i - far), hi = min(n, j + far);
      const mean = abs(row[hi].y - row[lo].y) / ((hi - lo) * step), limit = max(LIMIT, min(MOST, mean * 1.03));
      for (const r of [-half, 0, half]) pairs.push([weights(a.x - a.v * r, a.z + a.u * r), weights(b.x - b.v * r, b.z + b.u * r), limit * (j - i) * step])
    }
  }
  // Node and weight of both ends of every pair, side by side.
  const N = pairs.length, K = new Int32Array(N * 6), W = new Float64Array(N * 6), S = new Float64Array(N), M = new Float64Array(N);
  pairs.forEach(([A, B, most], n) => {
    for (let i = 0; i < 3; i++) { K[n * 6 + i] = A[i * 2]; W[n * 6 + i] = A[i * 2 + 1]; K[n * 6 + 3 + i] = B[i * 2]; W[n * 6 + 3 + i] = B[i * 2 + 1] }
    let sum = 0;
    for (let i = 0; i < 6; i++) sum += W[n * 6 + i] ** 2;
    S[n] = max(sum, .35); M[n] = most
  });
  // Only the nodes under the streets count: number those and leave the rest.
  const seat = new Int32Array(south.length), nodes = [];
  for (let i = 0; i < K.length; i++) { const k = K[i]; if (!seat[k]) seat[k] = nodes.push(k); K[i] = seat[k] - 1 }
  const H = Float64Array.from(nodes, k => south[k] / UNIT), hit = new Uint8Array(nodes.length), again = watch(K, nodes.length);
  for (let pass = 0; pass < 500; pass++) {
    let worst = 0;
    for (let n = 0, o = 0; n < N; n++, o += 6) {
      if (!again.due[n]) continue;
      again.due[n] = 0;
      const d = H[K[o]] * W[o] + H[K[o + 1]] * W[o + 1] + H[K[o + 2]] * W[o + 2] - (H[K[o + 3]] * W[o + 3] + H[K[o + 4]] * W[o + 4] + H[K[o + 5]] * W[o + 5]), over = (d < 0 ? -d : d) - M[n];
      if (over < .01) continue;
      if (over > worst) worst = over;
      const f = (d > 0 ? over : -over) * .9 / S[n];
      for (let i = 0; i < 6; i++) { H[K[o + i]] += (i < 3 ? -f : f) * W[o + i]; hit[K[o + i]] = 1; again.mark(K[o + i]) }
    }
    if (worst < .06) break // a hand's breadth is enough: the last centimetres take ten times longer
  }
  for (let n = 0; n < K.length; n++) if (hit[K[n]]) moved.add(nodes[K[n]]);
  // Two rings of verge follow, so that no street runs in a trench.
  let edge = new Map([...moved].map(k => [k, H[seat[k] - 1] - south[k] / UNIT]));
  const all = new Map(edge);
  for (let ring = 0; ring < 2; ring++) {
    const next = new Map();
    for (const k of edge.keys()) for (const d of [1, -1, gridWidth, -gridWidth]) {
      const q = k + d;
      if (all.has(q) || next.has(q) || south[q] < 10) continue;
      let t = 0, n = 0;
      for (const e of [1, -1, gridWidth, -gridWidth]) if (all.has(q + e)) { t += all.get(q + e); n++ }
      next.set(q, t / n * .55)
    }
    for (const [k, v] of next) all.set(k, v);
    edge = next
  }
  for (const [k, v] of all) if (south[k] > 0) south[k] = max(6, Math.round(south[k] + v * UNIT));
  return pairs.length
}

// ---- how it looks from far away ----
// Beyond the painted tiles the ground takes its colour from the aerial sheet
// and the land mask. Both hold sand where the port and the airport are.
// The blocks of the centre are paved from wall to wall. North, west, south
// and east limits of the dense town: medina, new town, beach and Malabata.
const DENSE = [[700, 15440, 1760, 16500], [500, 16400, 5050, 17760], [2000, 17700, 3900, 18500], [5500, 15400, 6700, 16700]];
function paved() {
  const step = lite ? 2 : 1, W = floor(atlasWidth / step), cells = landMask.image.data, c = orthophoto.image.getContext('2d');
  for (const [x0, z0, x1, z1] of DENSE) for (let x = x0; x < x1; x += 12 * step) for (let z = z0; z < z1; z += 12 * step) {
    const k = 4 * (floor((x + 10563) / (12 * step)) + W * floor((gridDepth + (z - southZ + 3) / 12) / step));
    if (cells[k] + cells[k + 1] < 46 || elevation(x, z) < 1.2) continue;
    cells[k] = max(cells[k], 235); cells[k + 1] = 0;
    c.fillStyle = 'rgba(158,155,148,.7)';
    c.fillRect(floor((x + 10563) / 12), gridDepth + floor((z - southZ + 3) / 12), step, step)
  }
}
// The aerial photograph is from the end of summer. Around Tangier, one of the
// wettest corners of the country, the open ground is green from autumn to
// spring: pasture and small fields, with scrub in the hollows. Approximate.
function winter() {
  const step = lite ? 2 : 1, W = floor(atlasWidth / step), cells = landMask.image.data, c = orthophoto.image.getContext('2d');
  const n = gridWidth >> 1, rows = atlasRows - gridDepth, photo = c.getImageData(0, gridDepth, n, rows), d = photo.data;
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = i * 12 - 10560, z = j * 12 + southZ;
    const k = 4 * (floor(i / step) + W * floor((gridDepth + j) / step)), at = 4 * (i + n * j);
    if (cells[k] + cells[k + 1] >= 170 || elevation(x, z) < 3.5) continue;
    // Fields of about ninety metres by sixty, turned a little to the north-east.
    const field = hash(floor((x * .94 + z * .34) / 92), floor((z * .94 - x * .34) / 61)), open = 1 - min(1, (cells[k] + cells[k + 1]) / 170);
    if (open <= 0) continue;
    // Pasture takes the green of the gardens, the rest scrub; some lie fallow.
    if (field > .42) { if (cells[k] < 60) cells[k + 1] = max(cells[k + 1], 128 + 60 * hash(i, j)) }
    else if (field > .1) cells[k + 2] = min(cells[k + 2], 40 + 40 * hash(i, j));
    const q = open * (field > .42 ? .5 : field > .1 ? .3 : .06);
    d[at] += (92 - d[at]) * q; d[at + 1] += (112 - d[at + 1]) * q; d[at + 2] += (58 - d[at + 2]) * q
  }
  c.putImageData(photo, 0, gridDepth)
}
function distant() {
  const c = orthophoto.image.getContext('2d'), step = lite ? 2 : 1, W = floor(atlasWidth / step), cells = landMask.image.data;
  const [x0, z0, x1, z1] = tangerRunway, l = hypot(x1 - x0, z1 - z0), u = (x1 - x0) / l * 24, v = (z1 - z0) / l * 24;
  const fields = [[PORT, [118, 117, 112]], [[x0 - v, z0 + u, x1 - v, z1 + u, x1 + v, z1 - u, x0 + v, z0 - u], [96, 98, 97]],
    ...areas.filter(([kind, p]) => kind === 'apron' && p[1] > 20000).map(([, p]) => [p, [112, 112, 108]])];
  for (const [ring, tone] of fields) {
    const xs = ring.filter((_, i) => i % 2 === 0), zs = ring.filter((_, i) => i % 2);
    for (let x = min(...xs); x < max(...xs); x += 12) for (let z = min(...zs); z < max(...zs); z += 12) {
      if (!insideRing(x, z, ring) || elevation(x, z) < .3) continue;
      const i = floor((x + 10563) / 12), j = floor((z - southZ + 3) / 12), g = Math.sin(x * .9 + z * 2.3) * 7;
      c.fillStyle = `rgb(${tone.map(v => floor(v + g)).join()})`;
      c.fillRect(i, gridDepth + j, 1, 1);
      const k = 4 * (floor(i / step) + W * floor((gridDepth + j) / step));
      cells[k] = cells[k + 1] = 255
    }
  }
  orthophoto.needsUpdate = landMask.needsUpdate = true
}

// Streets between houses get a pavement and a kerb; the map groups took every
// road of the south for a country one (scene/markings.js).
const town = new Set();
function townStreets() {
  for (const route of routes) {
    if (!route.country || !route.parts.length || route.parts[0].z < southZ) continue;
    let built = 0, n = 0;
    for (const s of route.parts) for (let t = min(5, s.d / 2); t < s.d; t += 14) {
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
      n++;
      if ([-19, -11, 11, 19].filter(q => { const m = landAt(s.x + u * t - v * q, s.z + v * t + u * q); return m.hard + m.garden > .32 }).length > 1) built++
    }
    if (!n || built / n < .5 && !(route.ring && built)) continue;
    route.country = false;
    town.add(route)
  }
  for (const route of town) {
    if (route.structure || route.lane || route.w < 9 && !route.ring || !route.urban) continue;
    for (const s of route.parts) { const other = hub.nearbyStreets(s); for (const side of [-1, 1]) hub.curb(s, other, side) }
  }
  // Corners were filed as country ones too: only their colours can change.
  const DUST = { '#9a8765': '#c2b198', '#8b7a5b': '#cfc6b4' }, paint = hub.paintStreets;
  hub.paintStreets = (c, tile, x, z, detail) => {
    if (z < southZ || !tile.streets.some(s => town.has(s.route))) return paint(c, tile, x, z, detail);
    // The canvas itself, or the notes that inkwell.js takes for it.
    const P = Object.getPrototypeOf(c);
    for (const name of ['strokeStyle', 'fillStyle']) {
      const d = Object.getOwnPropertyDescriptor(P, name);
      Object.defineProperty(c, name, { configurable: true, get: () => d.get.call(c), set: v => d.set.call(c, DUST[v] || v) })
    }
    paint(c, tile, x, z, detail);
    delete c.strokeStyle; delete c.fillStyle
  }
}

if (south) { harbour(); for (let k = 0; k < 4 && streets(); k++); paved(); townStreets(); quarters(); winter(); distant() }

// ---- quays ----
// Vertices of the coast whose edge is a slope of rock, not a wall.
const rocky = i => i === 178 || i === 179 || i === 180 || i === 181 || i >= 196 && i < 200 || i >= 256 && i < 270 || i >= 298 && i < 312;
const CONCRETE = 0xd2cec1, WALL = 0xb9b4a6, PROMENADE = 0xe9dcc4;
function quays() {
  const top = QUAY + .14;
  let rocks = false;
  for (let i = 181; i < 312; i++) {
    const [x, z, X, Z] = coast.slice(2 * i, 2 * i + 4), L = hypot(X - x, Z - z);
    if (L < .5) continue;
    const u = (X - x) / L, v = (Z - z) / L, p = (t, o, y) => [x + u * t - v * o, y, z + v * t + u * o], dry = (t, o) => { const [a, , b] = p(t, o); return !wet(a, b) };
    if (rocky(i)) { riprap(x, z, X, Z, QUAY, 5, 1); rocks = true }
    else {
      face([p(0, 0, -2.4), p(L, 0, -2.4), p(L, 0, top), p(0, 0, top)], WALL);
      face([p(0, .03, -1), p(L, .03, -1), p(L, .03, .5), p(0, .03, .5)], 0x3a4037)
    }
    // Basins of the marinas have a promenade, the rest is a working quay.
    const marina = i >= 180 && i < 192 || i >= 203 && i < 226, tone = marina ? PROMENADE : CONCRETE;
    const from = [12, 6, 3, 0].find(e => !e || dry(-e, -.3) && dry(-e, -6)), to = [12, 6, 3, 0].find(e => !e || dry(L + e, -.3) && dry(L + e, -6));
    const n = max(1, Math.round((L + from + to) / 8)), d = (L + from + to) / n;
    for (let k = 0; k < n; k++) {
      const a = k * d - from, b = a + d, m = (a + b) / 2;
      let w = 14;
      for (let s = 1; s <= 28; s++) if (!dry(m, -s)) { w = min(w, s / 2 + .1); break }
      for (const t of [a, m, b]) { const q = p(t, -7), r = nearest(q[0], q[2]); if (r) for (let s = 1; s < w; s++) { const e = p(t, -s); if (roadGap(e[0], e[2]) < .6) { w = s - .5; break } } }
      if (w < 1) continue;
      face([p(a, 0, top), p(b, 0, top), p(b, -w, top), p(a, -w, top)], tone);
      floorObstacle([p(a, 0), p(b, 0), p(b, -w), p(a, -w)].flatMap(q => [q[0], q[2]]), top).fill = true
    }
    if (rocky(i) || L < 6) continue;
    face([p(0, 0, top + .012), p(L, 0, top + .012), p(L, -.6, top + .012), p(0, -.6, top + .012)], marina ? 0xe6dfcf : 0xcdc8b8);
    if (!marina) face([p(0, -.9, top + .014), p(L, -.9, top + .014), p(L, -1.1, top + .014), p(0, -1.1, top + .014)], 0xc99a24);
    for (let t = 6; t < L - 4; t += marina ? 30 : 22) {
      const q = p(t, -.9);
      if (roadGap(q[0], q[2]) < .4) continue;
      tube(q[0], top, q[2], .24, .2, .48, 0x23282b, 6);
      localObstacle([-.3, -.3, .3, -.3, .3, .3, -.3, .3].map((e, k) => q[k % 2 * 2] + e), 'guardrail').height = .6;
      if (marina) continue;
      const f = p(t + 3, .22), a = Math.atan2(v, u);
      block(f[0], .35, f[2], 1.5, 1.8, .45, 0x1b1d1f, a)
    }
  }
  raiseField();
  if (!rocks) return;
  const stone = mesh(yardFinish);
  stone.layers.enable(1);
  scene.add(stone)
}
// The yards, over the plain asphalt the map lays there.
pave(PORT, '#85847e');
if (south) quays();

export { QUAY, bare, pave, roadGap, town, wet };
