import { elevation } from '../core/terrain.js';
import { abs, hypot, max, min, nearest } from '../core/network.js';
import { face } from './monument.js';
import { low } from '../core/graphics.js';
import { box, tri } from './world.js';

// Rock armour along quays and moles. The relief has a step of six metres, so
// its edge at the water is a row of teeth; a slope of rough stone covers it.
const CELL = 6, LEVEL = .4, STEP = 6, STONE = [0x8d8a82, 0x7c7a74, 0x99958b, 0x868078, 0xa39e92];
const noise = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s) };

// region: [x, z, X, Z]. Beaches and low shores stay as they are. The line is
// the contour of the softened relief, walked cell by cell.
function armour([x0, z0, x1, z1]) {
  const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), raw = new Float32Array((nx + 1) * (nz + 1)), soft = raw.slice();
  const id = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) raw[id(i, j)] = max(-1, min(2, elevation(x0 + i * CELL, z0 + j * CELL)));
  for (let j = 1; j < nz; j++) for (let i = 1; i < nx; i++) {
    let t = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) t += raw[id(i + u, j + v)] * (2 - (u && 1)) * (2 - (v && 1));
    soft[id(i, j)] = t / 16
  }
  // Every crossed cell edge is a point; a cell joins two of them.
  const links = new Map(), points = new Map();
  const cross = (i, j, I, J) => {
    const a = soft[id(i, j)] - LEVEL, b = soft[id(I, J)] - LEVEL;
    if (a > 0 === b > 0) return null;
    const k = id(i, j) * 2 + (I > i ? 1 : 0), t = a / (a - b);
    points.set(k, [x0 + (i + (I - i) * t) * CELL, z0 + (j + (J - j) * t) * CELL]);
    return k
  };
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const hit = [cross(i, j, i + 1, j), cross(i + 1, j, i + 1, j + 1), cross(i, j + 1, i + 1, j + 1), cross(i, j, i, j + 1)].filter(k => k !== null);
    for (let k = 0; k + 1 < hit.length; k += 2) for (const [a, b] of [[hit[k], hit[k + 1]], [hit[k + 1], hit[k]]]) links.has(a) ? links.get(a).push(b) : links.set(a, [b])
  }
  const used = new Set();
  const walk = start => {
    const line = [];
    for (let k = start; k !== undefined && !used.has(k); k = links.get(k).find(q => !used.has(q))) { used.add(k); line.push(points.get(k)) }
    if (line.length < 8) return;
    const closed = hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < CELL * 2, n = line.length;
    const q = i => line[closed ? (i + n) % n : max(0, min(n - 1, i))];
    const even = line.map((_, i) => [0, 1].map(k => (q(i - 2)[k] + q(i - 1)[k] + q(i)[k] + q(i + 1)[k] + q(i + 2)[k]) / 5));
    let last = null;
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const [x, z] = even[i % n], A = even[closed ? (i + n - 1) % n : max(0, i - 1)], B = even[closed ? (i + 1) % n : min(n - 1, i + 1)], d = hypot(B[0] - A[0], B[1] - A[1]) || 1;
      last = row(x, z, -(B[1] - A[1]) / d, (B[0] - A[0]) / d, last)
    }
  };
  for (const [k, l] of links) if (l.length === 1 && !used.has(k)) walk(k);
  for (const k of links.keys()) if (!used.has(k)) walk(k)
}
function row(x, z, nx, nz, last) {
  const at = r => elevation(x + nx * r, z + nz * r);
  // n points to the water.
  if (at(7) > at(-7)) { nx = -nx; nz = -nz }
  const top = max(at(-5), at(-8)), X0 = x - nx * 4, Z0 = z - nz * 4, road = nearest(X0, Z0);
  if (at(8) > .1 || top < .9 || top > 12) return null;
  const inner = road ? min(4.5, max(.5, road.dist - road.s.w / 2 + 3.2)) : 4.5;
  const cells = [-inner, -.8, 2.6, 6.5].map((r, k) => {
    const rough = k ? .55 : 0, q = r + (noise(x + k, z) - .5) * rough * 2;
    const X = x + nx * q, Z = z + nz * q, slope = [top + .06, max(top * .72, 1), .35, -1.4][k];
    return [X, max(slope, elevation(X, Z) + .08) + (noise(z, x + k) - .4) * rough, Z]
  });
  if (last && hypot(last[1][0] - x, last[1][2] - z) < STEP * 3) for (let k = 0; k < 3; k++) {
    const c = STONE[Math.floor(noise(x * 3 + k, z) * STONE.length)], C = k ? STONE[Math.floor(noise(z, x * 3 + k) * STONE.length)] : c;
    face([last[k], cells[k], cells[k + 1]], c);
    face([last[k], cells[k + 1], last[k + 1]], C)
  }
  return cells
}
// Gangways of the pontoons of El Saladillo (nautico.js): the stone keeps low
// under them.
const GANGWAYS = [[-105, 1291], [-81, 1301.5], [-57, 1312], [-28, 1324], [8.3, 1339], [46, 1355]];

// Rock slope along one straight edge, with the water on the side of the coast ring
// (city.js): offset q along (-v, u). top: height of the ground behind; back:
// how far the stone reaches inland; crown: how much it rises above the ground.
// harbour.js gives the relief the same slope. Drawn into the current mesh.
function riprap(x, z, X, Z, top, back = 0, crown = .15) {
  const L = hypot(X - x, Z - z), u = (X - x) / L, v = (Z - z) / L, n = max(1, Math.round(L / 2.3));
  const rows = back ? [-back, -back * .45, .8, 3, 5.2, 8] : [.2, 1.9, 3.8, 5.6, 8];
  const slipway = (a, b) => a > 213 && a < 232 && b > 1400 && b < 1422 || hypot(a - 319.5, b - 1412.3) < 5;
  let last = null;
  for (let i = 0; i <= n; i++) {
    const cells = rows.map((r, k) => {
      const free = k && i && i < n, t = L * i / n + (free ? (noise(x + i, z + k) - .5) * 1.5 : 0), q = r + (free ? (noise(z + k, x + i) - .5) * 1.1 : 0);
      const a = x + u * t - v * q, b = z + v * t + u * q, water = top + .35 - max(0, r - 1.5) * .78;
      const under = GANGWAYS.some(g => abs(a - g[0]) < 2.6 && abs(b - g[1]) < 9);
      if (under) return [a, water - .75, b];
      const y = back && r < 1 ? top + (k ? crown : -.1) : k ? water : top + .04;
      return [a, y + (k ? (noise(x + i * 3, z + k * 5) - .4) * .75 : 0), b]
    });
    const centre = cells[1];
    if (last && !slipway(centre[0], centre[2])) for (let k = 0; k + 1 < rows.length; k++) {
      const pick = s => STONE[Math.floor(noise(x + i * 7 + k, z + s) * STONE.length)], light = .86 + .24 * noise(z + i, x + k);
      tri(last[k], cells[k], cells[k + 1], pick(1), light);
      tri(last[k], cells[k + 1], last[k + 1], pick(9), light * .93);
      // Loose blocks break the line of the slope.
      if (!low && k && noise(x + i * 11, z + k * 13) < .4) {
        const c = cells[k];
        if (GANGWAYS.some(g => abs(c[0] - g[0]) < 2.8 && abs(c[2] - g[1]) < 9)) continue;
        const w = .9 + noise(z + i, k) * .9;
        box(c[0], c[1] - .55, c[2], w, .95, w * .8, pick(4), noise(i, z + k) * 3)
      }
    }
    last = slipway(centre[0], centre[2]) ? null : cells
  }
}
export { armour, riprap };
