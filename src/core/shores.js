import { STRAIT, elevation, elevations, gridDepth, gridWidth, south, southDepth, southZ } from './terrain.js';
import { areas, floor, max, min, nearest, routes, segments } from './network.js';

// The relief ends in a step where the map says sea, so a beach met the water
// in teeth of six metres. Here every beach becomes a gentle slope through the
// water line: the edge of the land is softened and the height near it follows
// the distance to that softer edge. Runs once, before anything is drawn.
const { ceil } = Math;
const FALL = .075, REACH = 5, UNIT = 20;
const weights = [];
for (let i = -REACH; i <= REACH; i++) weights.push(Math.exp(-i * i / 7));
const total = weights.reduce((a, b) => a + b, 0);

function shapeShores() {
  const tides = [];
  for (const [kind, p] of areas) {
    if (kind !== 'beach') continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = min(x0, p[i]); x1 = max(x1, p[i]); z0 = min(z0, p[i + 1]); z1 = max(z1, p[i + 1]) }
    // El Rinconcillo has its own fine beach.
    if (x0 > -1900 && x1 < 900 && z1 < -2500 && z0 > -4700) continue;
    const isSouth = z0 > southZ, h = isSouth ? south : elevations, top = isSouth ? southZ : -9240, rows = isSouth ? southDepth : gridDepth;
    const i0 = max(REACH, floor((x0 + 10560) / 6) - 5), i1 = min(gridWidth - 1 - REACH, ceil((x1 + 10560) / 6) + 5);
    const j0 = max(REACH, floor((z0 - top) / 6) - 5), j1 = min(rows - 1 - REACH, ceil((z1 - top) / 6) + 5);
    const w = i1 - i0 + 1, d = j1 - j0 + 1;
    if (w < 3 || d < 3) continue;
    // Share of land around each node, blurred along rows and then columns.
    const pass = new Float32Array(w * (d + 2 * REACH)), land = new Float32Array(w * d);
    for (let j = -REACH; j < d + REACH; j++) for (let i = 0; i < w; i++) {
      let t = 0;
      for (let k = -REACH; k <= REACH; k++) if (h[(j + j0) * gridWidth + i + i0 + k] >= 2) t += weights[k + REACH];
      pass[(j + REACH) * w + i] = t / total
    }
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      let t = 0;
      for (let k = 0; k <= 2 * REACH; k++) t += pass[(j + k) * w + i] * weights[k];
      land[j * w + i] = t / total
    }
    // Distance to the water in metres, for the sand further up.
    const far = new Float32Array(w * d).fill(999);
    const step = (i, j, I, J, c) => { if (I >= 0 && J >= 0 && I < w && J < d) far[j * w + i] = min(far[j * w + i], far[J * w + I] + c) };
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      if (h[(j + j0) * gridWidth + i + i0] < 2) far[j * w + i] = 0;
      step(i, j, i - 1, j, 6); step(i, j, i, j - 1, 6); step(i, j, i - 1, j - 1, 8.5); step(i, j, i + 1, j - 1, 8.5)
    }
    for (let j = d - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) {
      step(i, j, i + 1, j, 6); step(i, j, i, j + 1, 6); step(i, j, i + 1, j + 1, 8.5); step(i, j, i - 1, j + 1, 8.5)
    }
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const m = land[j * w + i];
      if (m < .06) continue;
      const x = (i + i0) * 6 - 10560, z = (j + j0) * 6 + top, at = (j + j0) * gridWidth + i + i0, now = h[at];
      if (!nearBeach(x, z, p) || now > 300 || m > .94 && far[j * w + i] > 120) continue;
      const road = nearest(x, z);
      if (road && road.dist < road.s.w / 2 + 9) continue;
      // The dry sand climbs slowly; beside a road it keeps the level of the road.
      if (m > .94) {
        const lift = road ? max(0, road.s.w / 2 + 34 - road.dist) * .35 : 0, cap = (1.2 + max(0, far[j * w + i] - 18) * .055 + lift) * UNIT;
        if (now > cap) tides.push(h, at, Math.round(cap));
        continue
      }
      // Metres from the softened edge: the inverse of the blur, nearly.
      const away = 1.87 * 6 * Math.log(m / (1 - m)) * .62, level = away * FALL * UNIT;
      tides.push(h, at, Math.round(now < 2 ? max(-20, min(level, 14)) : level > 0 ? min(now, level + 2 + (road ? max(0, road.s.w / 2 + 34 - road.dist) * 7 : 0)) : max(level, -20)))
    }
  }
  // Written at the end, so that neighbouring beaches read the original map.
  for (let i = 0; i < tides.length; i += 3) tides[i][tides[i + 1]] = tides[i + 2];
  return tides.length / 3
}
function nearBeach(x, z, p) {
  let odd = false, close = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
    if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) odd = !odd;
    const u = bx - ax, v = bz - az, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
    if ((ax + u * t - x) ** 2 + (az + v * t - z) ** 2 < 24 * 24) close = true
  }
  return odd || close
}

// A street on the edge of the water keeps its whole width: where the relief
// falls away under one side, the ground is brought up to the middle of the road.
// Bridges and tunnels have their own profile, and the docks of Algeciras their
// own quay walls.
function mendShoreRoads(spans) {
  const lift = new Map();
  for (const s of segments) {
    if (spans.has(routes.indexOf(s.route))) continue;
    if (s.x > -700 && s.x < 1700 && s.z > -2200 && s.z < 1300) continue;
    const n = max(1, ceil(s.d / 3)), u = (s.X - s.x) / (s.d || 1), v = (s.Z - s.z) / (s.d || 1), half = s.w / 2 + 1;
    for (let i = 0; i <= n; i++) {
      const x = s.x + u * s.d * i / n, z = s.z + v * s.d * i / n;
      let wet = false;
      for (const o of [-1, 1]) for (const t of [8, 15, 22]) if (elevation(x - v * o * t, z + u * o * t) < .1) wet = true;
      if (!wet) continue;
      // The level of the road: along the middle, dips left out.
      const along = [];
      for (let t = -18; t <= 18; t += 6) along.push(elevation(x + u * t, z + v * t));
      const level = max(1.2, along.sort((a, b) => a - b)[4]);
      for (let o = -half; o <= half + .01; o += half / 2) {
        const px = x - v * o, pz = z + u * o;
        if (elevation(px, pz) > level - .7) continue;
        raiseCell(lift, px, pz, level)
      }
    }
  }
  for (const [h, nodes] of lift) for (const [at, y] of nodes) h[at] = max(h[at], Math.round(y * UNIT));
  return [...lift.values()].reduce((n, m) => n + m.size, 0)
}
function raiseCell(lift, x, z, y) {
  const far = z > STRAIT, h = far ? south : elevations, top = far ? southZ : -9240, rows = far ? southDepth : gridDepth;
  if (!h || far && z < southZ) return;
  const i = floor((x + 10560) / 6), j = floor((z - top) / 6);
  if (i < 0 || j < 0 || i > gridWidth - 2 || j > rows - 2) return;
  if (!lift.has(h)) lift.set(h, new Map());
  const nodes = lift.get(h);
  for (const at of [j * gridWidth + i, j * gridWidth + i + 1, (j + 1) * gridWidth + i, (j + 1) * gridWidth + i + 1])
    if (h[at] < y * UNIT) nodes.set(at, max(nodes.get(at) ?? -9, y))
}
export { shapeShores, mendShoreRoads };
