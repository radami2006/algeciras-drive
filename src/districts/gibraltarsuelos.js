import { hub } from '../core/hub.js';
import { hypot, max, min } from '../core/network.js';
import { insideRing } from '../scene/fixtures.js';
import { SUELOS } from '../data/gibraltarsuelos.js';

// Ground of the open car parks, squares, decks and playgrounds of Gibraltar on
// their OpenStreetMap outlines ((c) OpenStreetMap contributors, ODbL 1.0). The
// bays are laid along the long sides, not counted one by one.
const COLOURS = { a: '#73726f', e: '#b5a995', m: '#a88f70', j: '#b0826a', f: '#7b7a76' }, tiles = new Map();
const num = (s, i, n) => parseInt(s.slice(i, i + n), 36);
for (const row of SUELOS.trim().split('\n')) {
  const p = [6800 + num(row, 1, 3) / 4, -2900 + num(row, 4, 3) / 4];
  for (let i = 7; i < row.length; i += 4) p.push(p.at(-2) + (num(row, i, 2) - 648) / 4, p.at(-1) + (num(row, i + 2, 2) - 648) / 4);
  const path = new Path2D(), lines = new Path2D(), b = [1e9, 1e9, -1e9, -1e9], kind = row[0];
  for (let i = 0; i < p.length; i += 2) {
    path.lineTo(p[i], p[i + 1]);
    b[0] = min(b[0], p[i]); b[1] = min(b[1], p[i + 1]); b[2] = max(b[2], p[i]); b[3] = max(b[3], p[i + 1])
  }
  path.closePath();
  if (kind === 'a') for (let i = 0; i < p.length; i += 2) {
    const x = p[i], z = p[i + 1], X = p[(i + 2) % p.length], Z = p[(i + 3) % p.length], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    if (d < 10) continue;
    for (const s of [-1, 1]) if (insideRing(x + u * d / 2 - v * s, z + v * d / 2 + u * s, p)) for (let t = (d % 2.5) / 2; t <= d; t += 2.5) {
      const q = x + u * t, r = z + v * t;
      if (insideRing(q - v * s * 5, r + u * s * 5, p)) { lines.moveTo(q - v * s * .3, r + u * s * .3); lines.lineTo(q - v * s * 4.7, r + u * s * 4.7) }
    }
  }
  if (kind === 'm') for (let z = b[1]; z < b[3]; z += .6) { lines.moveTo(b[0], z); lines.lineTo(b[2], z) }
  for (let i = Math.floor(b[0] / 120); i <= Math.floor(b[2] / 120); i++) for (let j = Math.floor(b[1] / 120); j <= Math.floor(b[3] / 120); j++) {
    const k = i * 10000 + j;
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k).push({ kind, path, lines })
  }
}
// Forecourts of the petrol stations: the roof and the lanes round it.
for (const p of [
  [8539, -2681, 8537, -2674, 8596, -2655, 8612, -2666, 8613, -2673, 8552, -2689],
  [8172, -2186, 8157, -2181, 8131, -2176, 8141, -2146, 8162, -2129, 8168, -2128, 8175, -2155],
  [7302, -1595, 7326, -1595, 7325, -1619, 7321, -1626, 7308, -1626, 7301, -1617]
]) {
  const path = new Path2D(), i = Math.floor(p[0] / 120), j = Math.floor(p[1] / 120);
  for (let n = 0; n < p.length; n += 2) path.lineTo(p[n], p[n + 1]);
  path.closePath();
  for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const k = (i + u) * 10000 + j + v; if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).unshift({ kind: 'f', path }) }
}
// Paved terrace before the lighthouse, between Levanter Way and the sea wall.
{
  const path = new Path2D(), p = [8498, 2240, 8506, 2210, 8522, 2199, 8538, 2197, 8562, 2197, 8576, 2206, 8570, 2225, 8560, 2228, 8546, 2221, 8546, 2212, 8540, 2207, 8534, 2212, 8539, 2220, 8523, 2230];
  for (let n = 0; n < p.length; n += 2) path.lineTo(p[n], p[n + 1]);
  path.closePath();
  for (const k of [70 * 10000 + 18, 71 * 10000 + 18]) { if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push({ kind: 'e', path }) }
}
const base = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => {
  for (const { kind, path, lines } of tiles.get(Math.round(x / 120) * 10000 + Math.round(z / 120)) || []) {
    c.fillStyle = COLOURS[kind]; c.fill(path);
    if (kind === 'f') { c.strokeStyle = COLOURS.f; c.lineJoin = 'round'; c.lineWidth = 14; c.stroke(path) }
    if (kind === 'a') { c.strokeStyle = '#d9d7cf'; c.lineWidth = .12; c.stroke(lines) }
    if (kind === 'm') { c.save(); c.clip(path); c.strokeStyle = '#7f6a50'; c.lineWidth = .06; c.stroke(lines); c.restore() }
  }
  base(c, x, z, detail)
};
