import { buildings, floor, hypot } from '../core/network.js';
import { PORTRAITS } from './retratosdatos.js';

// The table of real fronts of retratosdatos.js, read once for everybody, and
// the colours that a street without its own row takes from those round it.
const STOREY = [3.6, 3.6, 6.7, 9.7, 12.8, 15.8, 18.9, 21.9, 25];
const KIND = { p: 'pesca', c: 'chalet', b: 'bloque', l: 'ladrillo', r: 'reciente', a: 'adosado', o: 'obra', n: 'nave', v: 'civic', k: 'panel' };
const hex = s => parseInt(s, 16), id = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
// Rows: x z kind wall trim [options]. Options: x without balconies, s with
// shops, f3 three floors, Rhhhhhh railings, t tiled roof, z tiled front, c glazed
// bays (only in the old town).
const rows = new Map();
for (const line of PORTRAITS.trim().split('\n')) {
  const [x, z, kind, wall, trim, ...more] = line.split(' '), f = more.find(o => /^f\d+$/.test(o)), n = f && +f.slice(1);
  rows.set(id(x, z), { kind: KIND[kind], wall: hex(wall), trim: hex(trim), more, height: f && (STOREY[n] ?? n * 3.05 + .4) })
}
const rowOf = p => rows.get(id(p[0], p[1]));

// Portraits by squares of 100 m, houses apart from blocks.
const squares = new Map(), squareOf = (x, z) => floor(x / 100) * 10000 + floor(z / 100);
for (const [h, p] of buildings) {
  const row = rowOf(p);
  if (!row || row.kind === 'nave' || row.kind === 'civic' || row.more.includes('z')) continue;
  const k = squareOf(p[0], p[1]);
  if (!squares.has(k)) squares.set(k, []);
  squares.get(k).push({ x: p[0], z: p[1], tall: (row.height ?? h) > 10.4, row })
}
const chance = (x, z) => {
  let h = Math.imul(floor(x * 10) ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(floor(z * 10) + 0x2f1b3c6d, 0x85ebca77);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13;
  return (h >>> 0) / 4294967296
};
// One of the nearest portraits of the same size, or nothing if fewer than
// four stand within 200 m. It says how a street looks, not how that house is.
function nearby(p, tall) {
  const i = floor(p[0] / 100), j = floor(p[1] / 100), near = [];
  for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) for (const e of squares.get(a * 10000 + b) || []) {
    const d = e.tall === tall ? hypot(e.x - p[0], e.z - p[1]) : 999;
    if (d < 200) near.push([d, e.row])
  }
  if (near.length < 4) return;
  near.sort((a, b) => a[0] - b[0]);
  return near[floor(chance(p[0], p[1]) * Math.min(7, near.length))][1]
}

export { rows, rowOf, nearby };
