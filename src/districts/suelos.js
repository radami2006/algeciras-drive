import { hub, register } from '../core/hub.js';
import { GROUND } from '../data/suelosur.js';
import { paint } from './campo.js';
register({ get suelos() { return suelos } });

// The ground between the houses of the south as the PNOA orthophoto shows it
// (IGN, CC BY 4.0): lawn, dry grass, earth, concrete, asphalt and red paving in
// two metre cells, joined into outlines. Shade and crowns take the nearest
// ground that can be seen, so what lies below them is a guess. Squares, parks
// and pavements drawn by hand go on top of it.
const INK = ['#809056', '#a3935f', '#a88f6b', '#b3aa9b', '#5d5b58', '#a4634f'];
const raw = atob(GROUND); let at = 0, px = 0, pz = 0;
const next = () => { let v = 0, s = 0, b; do { b = raw.charCodeAt(at++); v |= (b & 127) << s; s += 7 } while (b > 127); return v >>> 1 ^ -(v & 1) };
const cells = new Map();
for (let k = 0; k < INK.length; k++) for (let n = next(); n > 0; n--) {
  const p = []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let m = next(); m > 0; m--) { px += next(); pz += next(); p.push(px, pz); if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz }
  for (let i = Math.floor((x0 - 1) / 120); i <= Math.floor((x1 + 1) / 120); i++) for (let j = Math.floor((z0 - 1) / 120); j <= Math.floor((z1 + 1) / 120); j++) {
    const id = i * 10000 + j; if (!cells.has(id)) cells.set(id, { i, j, by: INK.map(() => []) }); cells.get(id).by[k].push(p)
  }
}
// One path per class and tile, built the first time that the tile is painted.
for (const { i, j, by } of cells.values()) {
  let ready;
  paint([i * 120 + 4, j * 120 + 4, i * 120 + 116, j * 120 + 116], 5, c => {
    ready ||= by.map((list, k) => { if (!list.length) return null; const q = new Path2D(); for (const p of list) { q.moveTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2); for (let n = 2; n <= p.length; n += 2) { const a = n % p.length, b = (n + 2) % p.length; q.quadraticCurveTo(p[a], p[a + 1], (p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2) } q.closePath() } return [k, q] }).filter(Boolean);
    c.lineJoin = 'round'; c.lineWidth = .7;
    for (const [k, q] of ready) { c.fillStyle = c.strokeStyle = INK[k]; c.stroke(q); c.fill(q, 'evenodd') }
  })
}
const suelos = { INK, tiles: cells.size };
export { suelos };
