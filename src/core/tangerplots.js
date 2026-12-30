import { HOUSES } from '../data/tangerhouses.js';

// The houses of Tangier, put right on their plan. The map data came with a mesh
// of small plots laid over the medina: part of it stood on the wooded slope
// under the kasbah, on its square, on the esplanade and in the gardens of the
// Mendoubia, while the east end of the old town had none. Limits drawn by eye
// over the lines of OpenStreetMap; the plots themselves are approximate.
const inside = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c
};
const middle = p => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length } return [x, z] };
const luckOf = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s) };

const MESH = 11264; // rows of the data from here on are that mesh
const OPEN = [
  // Slope under the kasbah, garden and palace of the sultan with the square.
  [1176, 15600, 1227, 15617, 1250, 15626, 1304, 15640, 1348, 15659, 1430, 15664, 1463, 15657, 1500, 15664, 1520, 15640, 1520, 15520, 1176, 15520],
  [1246, 15668, 1296, 15666, 1330, 15659, 1352, 15656, 1374, 15662, 1366, 15690, 1364, 15712, 1357, 15738, 1308, 15738, 1308, 15752, 1266, 15752, 1266, 15716, 1246, 15716],
  // Trees along the outside of the west wall, and by place du Tabor.
  [1118, 15772, 1146, 15776, 1176, 15812, 1192, 15850, 1206, 15874, 1194, 15876, 1160, 15850, 1138, 15812], [1098, 15655, 1124, 15655, 1124, 15694, 1104, 15694],
  // Esplanade by the harbour, terrace of Borj al-Hajoui, the Mendoubia.
  [1590, 15800, 1660, 15786, 1660, 15942, 1634, 15942, 1618, 15934, 1586, 15934, 1586, 15880, 1597, 15860], [1586, 15937, 1616, 15943, 1632, 15974, 1596, 15993, 1583, 15978],
  [1199, 16004, 1253, 16000, 1270, 16029, 1277, 16061, 1277, 16084, 1262, 16111, 1235, 16126, 1199, 16104]
];
// Where plots are missing: outline, its slope, plot, lane between pairs of
// rows, share left as yard, storeys and kind (1 is the old town).
const DENSE = [
  [[1478, 15668, 1515, 15673, 1544, 15677, 1570, 15690, 1622, 15712, 1652, 15728, 1650, 15744, 1628, 15782, 1604, 15800, 1560, 15796, 1500, 15760], .34, 9.4, 0, .05, 2, 1],
  [[1500, 16030, 1560, 15990, 1597, 15998, 1622, 15984, 1652, 16046, 1661, 16078, 1646, 16116, 1560, 16176, 1448, 16258, 1395, 16205, 1350, 16150, 1340, 16100, 1440, 16060], .34, 9.4, 0, .05, 2, 1],
  // Quarter south of the boulevard, round the rue de Fès.
  [[868, 16692, 1000, 16694, 1096, 16690, 1100, 16836, 1088, 16880, 1118, 16900, 1086, 16960, 1086, 17096, 1068, 17180, 960, 17246, 866, 17120, 800, 16990, 770, 16960, 768, 16900, 806, 16790, 838, 16790, 800, 16760], .12, 9, 2.4, .08, 2, 0]
];

function corners(x, z, w, d, a) {
  const u = Math.cos(a), v = Math.sin(a), out = [];
  for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.push(+(x + (p * w * u - q * d * v) / 2).toFixed(1), +(z + (p * w * v + q * d * u) / 2).toFixed(1));
  return out
}
// The mesh without the plots on open ground; the rest of the data as it is.
const kept = rows => rows.filter(([, p], i) => { if (i < MESH) return true; const [x, z] = middle(p); return !OPEN.some(o => inside(x, z, o)) });
// Hotels and flats of Malabata, given as two storeys: a point inside, metres.
// Read from the length of their shadows in an aerial view, so approximate.
const TALL = [[5505, 16258, 22], [5505, 16225, 22], [5660, 16147, 25], [5641, 16189, 13], [5696, 16102, 28], [5720, 16095, 13], [5426, 16300, 16], [5951, 15883, 25], [5959, 15810, 25], [5997, 15805, 22], [6036, 15834, 22], [5879, 15896, 19],
  [6193, 15534, 25], [6229, 15520, 25], [6252, 15494, 25], [6172, 15598, 22], [6122, 15651, 19], [6099, 15625, 19]];
const COAST = [5800, 15380, 6320, 15990];
const sized = p => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1] } return Math.abs(s / 2) };
export const mended = rows => kept(rows).map(row => {
  const [h, p, ...rest] = row;
  if (p[0] < 5350 || p[0] > 6340 || p[1] < 15360 || p[1] > 16340) return row;
  const [x, z] = middle(p), hit = TALL.find(([X, Z]) => inside(X, Z, p));
  if (hit) return [hit[2], p, ...rest];
  if (x > COAST[0] && x < COAST[2] && z > COAST[1] && z < COAST[3] && h < 9 && sized(p) > 420) return [+((4 + Math.floor(2 * luckOf(x, z))) * 3.05 + .6).toFixed(1), p, ...rest];
  return row
});

// Rows for the houses that the data does not have.
export function added(rows, roads) {
  const out = [];
  for (const [ring, a, size, lane, yard, least, kind] of DENSE) {
    const xs = ring.filter((_, i) => !(i % 2)), zs = ring.filter((_, i) => i % 2), x0 = Math.min(...xs), z0 = Math.min(...zs), x1 = Math.max(...xs), z1 = Math.max(...zs);
    // What is there already, on a grid of one metre.
    const W = Math.ceil(x1 - x0) + 1, H = Math.ceil(z1 - z0) + 1, full = new Uint8Array(W * H);
    for (const [, p] of rows) {
      const X0 = Math.max(0, Math.floor(Math.min(...p.filter((_, i) => !(i % 2))) - x0)), Z0 = Math.max(0, Math.floor(Math.min(...p.filter((_, i) => i % 2)) - z0));
      if (X0 >= W || Z0 >= H) continue;
      const X1 = Math.min(W - 1, Math.ceil(Math.max(...p.filter((_, i) => !(i % 2))) - x0)), Z1 = Math.min(H - 1, Math.ceil(Math.max(...p.filter((_, i) => i % 2)) - z0));
      for (let i = X0; i <= X1; i++) for (let j = Z0; j <= Z1; j++) if (inside(x0 + i, z0 + j, p)) full[i + W * j] = 1
    }
    for (const [, w, p] of roads) for (let i = 2; i < p.length; i += 2) {
      const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), r = w / 2 + 1.6;
      for (let t = 0; t <= l; t++) {
        const x = p[i - 2] + (p[i] - p[i - 2]) * t / l - x0, z = p[i - 1] + (p[i + 1] - p[i - 1]) * t / l - z0;
        if (x < -8 || z < -8 || x > W + 8 || z > H + 8) continue;
        for (let u = Math.max(0, Math.ceil(x - r)); u <= Math.min(W - 1, x + r); u++) for (let v = Math.max(0, Math.ceil(z - r)); v <= Math.min(H - 1, z + r); v++) full[u + W * v] = 1
      }
    }
    const u = Math.cos(a), v = Math.sin(a), free = (x, z, w, d) => {
      let hit = 0, n = 0;
      for (let i = -w / 2 + .5; i < w / 2; i++) for (let j = -d / 2 + .5; j < d / 2; j++) { const X = Math.round(x + i * u - j * v - x0), Z = Math.round(z + i * v + j * u - z0); n++; if (X < 0 || Z < 0 || X >= W || Z >= H || full[X + W * Z]) hit++ }
      return hit < n * .04
    };
    const R = Math.hypot(W, H) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (let j = 0, q = -R; q < R; j++, q += size + (j % 2 ? lane : 0)) for (let i = 0, p = -R; p < R; i++) {
      const luck = luckOf(i + j * 3, j - i), wide = size * (lane ? .75 + .6 * luckOf(j, i) : 1), t = p + wide / 2, x = cx + t * u - q * v, z = cz + t * v + q * u;
      p += wide;
      if (luck < yard || !inside(x, z, ring)) continue;
      // A whole plot, or the largest half of it that is free.
      const parts = [[0, 0, wide, size], [-wide / 4, 0, wide / 2, size], [wide / 4, 0, wide / 2, size], [0, -size / 4, wide, size / 2], [0, size / 4, wide, size / 2]];
      const fit = parts.find(([a, b, w, d]) => free(x + a * u - b * v, z + a * v + b * u, w, d));
      if (!fit) continue;
      const [A, B, w, d] = fit, X = x + A * u - B * v, Z = z + A * v + B * u;
      out.push([+((least + (luck > .35) + (luck > .82)) * 3.05 + .6).toFixed(1), corners(X, Z, w - .1, d - .1, a), kind])
    }
  }
  // Houses of the outer quarters: squares of 128 m, each with three signs for
  // its place, two for how many there are and five for each house: x and z in
  // metres, width and depth on a scale of 13 %, and the angle in 32 steps.
  const code = new Uint8Array(128);
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.split('').forEach((c, i) => code[c.charCodeAt(0)] = i);
  let at = 0;
  const read = n => { let v = 0; while (n--) v = v * 64 + code[HOUSES.charCodeAt(at++)]; return v };
  while (at < HOUSES.length) {
    const k = read(3);
    for (let n = read(2); n--;) {
      const c = read(5), x = (k % 256) * 128 - 10560 + (c >> 22), z = (k >> 8) * 128 + 15400 + (c >> 15 & 127), w = 5 * 1.13 ** (c >> 10 & 31), d = 5 * 1.13 ** (c >> 5 & 31);
      const luck = luckOf(x, z), area = w * d, works = area > 1100, floors = area > 330 ? 4 + Math.floor(luck * 3) : area > 85 ? 2 + Math.floor(luck * 2.8) : 1 + Math.floor(luck * 2.6);
      out.push([works ? 8 : +(floors * 3.05 + .6).toFixed(1), corners(x, z, w, d, (c & 31) * Math.PI / 64), works ? 3 : 0])
    }
  }
  return out
}
