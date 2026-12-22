import { elevations, gridDepth, gridWidth, south, southDepth, southZ } from './terrain.js';
import { areas, floor, max, min, nearest } from './network.js';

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
export { shapeShores };
