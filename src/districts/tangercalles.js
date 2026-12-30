import { hub } from '../core/hub.js';
import { atlasWidth, gridDepth, orthophoto, southZ } from '../core/terrain.js';
import { floor, hypot, key, max, min } from '../core/network.js';
import { lite } from '../core/graphics.js';
import { landMask } from '../scene/landcover.js';
import { cover, pavement } from '../scene/world.js';
import { STREETS } from '../data/tangerstreets.js';

// The small streets of the outer quarters of Tangier. The road network only
// has the avenues, so their houses stood on open grass. These are painted on
// the ground, without traffic: lines from OpenStreetMap (© its contributors,
// ODbL); the width goes by the kind of way and is approximate.
const WIDE = [4, 5.6, 7], SIGNS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const code = new Uint8Array(128), lines = [], tiles = new Map();
[...SIGNS].forEach((c, i) => code[c.charCodeAt(0)] = i);
// Five signs with the kind and the first point, one with the number of points
// and two for the step to each of the others; the unit is two metres.
for (let at = 0; at < STREETS.length;) {
  let v = 0;
  for (let i = 0; i < 5; i++) v = v * 64 + code[STREETS.charCodeAt(at++)];
  let x = (v >> 14 & 16383) - 5280, z = (v & 16383) + 7650;
  const p = [x * 2, z * 2];
  for (let n = code[STREETS.charCodeAt(at++)]; --n > 0;) {
    x += code[STREETS.charCodeAt(at++)] - 32; z += code[STREETS.charCodeAt(at++)] - 32;
    p.push(x * 2, z * 2)
  }
  lines.push([WIDE[v >> 28], p])
}

// Nothing grows on them: one bit for each square of four metres.
const X0 = -10560, COLS = 5000, taken = new Uint8Array(COLS * 2500 >> 3), before = hub.keepClear;
const bit = (x, z) => floor((x - X0) / 4) + COLS * floor((z - southZ) / 4);
hub.keepClear = (x, z) => { if (z > southZ) { const k = bit(x, z); if (taken[k >> 3] >> (k & 7) & 1) return true } return !!before?.(x, z) };

for (const line of lines) {
  const p = line[1];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 2; i < p.length; i += 2) {
    const x = p[i - 2], z = p[i - 1], u = p[i] - x, v = p[i + 1] - z, l = hypot(u, v);
    for (let t = 0; t <= l; t += 2) for (const o of [-2, 0, 2]) { const k = bit(x + (u * t - v * o) / l, z + (v * t + u * o) / l); taken[k >> 3] |= 1 << (k & 7) }
    x0 = min(x0, x, p[i]); x1 = max(x1, x, p[i]); z0 = min(z0, z, p[i + 1]); z1 = max(z1, z, p[i + 1])
  }
  for (let i = floor((x0 - 5) / 120); i <= floor((x1 + 5) / 120); i++) for (let j = floor((z0 - 5) / 120); j <= floor((z1 + 5) / 120); j++) {
    const id = key(i * 120, j * 120);
    if (!tiles.has(id)) tiles.set(id, []);
    tiles.get(id).push(line)
  }
}
for (const id of tiles.keys()) {
  const i = Math.round(id / 10000), j = id - i * 10000;
  if (!pavement.has(id)) cover(i * 120 + 20, j * 120 + 20, i * 120 + 100, j * 120 + 100, 'shadows', []);
  pavement.get(id).lanes = true
}
const under = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => {
  const list = z > southZ && tiles.get(key(x, z));
  if (list) {
    c.save(); c.lineJoin = c.lineCap = 'round';
    for (const [extra, color] of [[2.4, '#b3aa9a'], [.3, '#8d877c'], [0, '#6f6d69']]) for (const [w, p] of list) {
      c.strokeStyle = color; c.lineWidth = w + extra;
      c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke()
    }
    c.restore()
  }
  under(c, x, z, detail)
};

// Bare cement between the houses along them, and the lines seen from afar.
export function quarters() {
  const step = lite ? 2 : 1, W = floor(atlasWidth / step), cells = landMask.image.data, c = orthophoto.image.getContext('2d');
  const at = (x, z) => 4 * (floor((x + 10563) / (12 * step)) + W * floor((gridDepth + (z - southZ + 3) / 12) / step));
  c.save(); c.setTransform(1 / 12, 0, 0, 1 / 12, 10563 / 12, gridDepth - (southZ - 3) / 12); c.lineCap = c.lineJoin = 'round';
  for (const [w, p] of lines) {
    c.strokeStyle = 'rgba(158,150,138,.5)'; c.lineWidth = 26;
    c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
    for (let i = 2; i < p.length; i += 2) {
      const x = p[i - 2], z = p[i - 1], u = p[i] - x, v = p[i + 1] - z, l = hypot(u, v);
      for (let t = 0; t <= l; t += 6) {
        for (const o of [-12, 0, 12]) { const k = at(x + (u * t - v * o) / l, z + (v * t + u * o) / l); cells[k] = max(cells[k], 225); cells[k + 1] = max(cells[k + 1], 205) }
        const k = at(x + u * t / l, z + v * t / l); cells[k + 3] = max(cells[k + 3], w * 22)
      }
    }
  }
  c.restore()
}
