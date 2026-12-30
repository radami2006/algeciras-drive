import { elevation } from '../core/terrain.js';
import { atan2, floor, max, routes, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cover } from '../scene/world.js';
import { blockedAt, clearOfRoads, grove, oleander, palm, stonePine, wildOlive } from '../scene/vegetation.js';
import { SQUARES, WALKS } from '../data/tangergreen.js';
import { bare, pave } from './tangersuelo.js';
import { cone, lettering, panel, site, slab } from './tangerkit.js';

// The outskirts of Tangier: trees along the streets away from the centre, a
// few boards at the main roads and stalls of fruit and pottery at the verge.
// Streets are those of the map (OpenStreetMap); what stands beside them is
// approximate, and the names on the boards are invented.
const rnd = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
// The centre and the seafront have their own planting.
const CENTRE = [[700, 15300, 1800, 16700], [1200, 16400, 4300, 17800]];
const outside = (x, z) => z > 15000 && !CENTRE.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
let trees = 0, boards = 0, stalls = 0;

const BOARDS = [
  ['Huile d’olive du Rif', 'زيت زيتون الريف', '#4f6b2f', '#fff8e0'], ['Carrelages Al Amal', 'زليج الأمل', '#1f5f86', '#ffffff'],
  ['Pépinière Les Oliviers', 'مشتل الزيتون', '#2c7a55', '#ffffff'], ['Meubles Sahara', 'أثاث الصحراء', '#a4472c', '#fff2d8']
].map(b => lettering(...b));

function billboard(x, z, a, uv) {
  // Towards the traffic: a runs along the street.
  const y = elevation(x, z), nx = -sin(a), nz = Math.cos(a), tx = nz, tz = -nx;
  const f = (u, h, o) => [x + tx * u + nx * o, y + h, z + tz * u + nz * o];
  site(x, z, () => {
    for (const u of [-1.6, 1.6]) slab(f, u - .1, u + .1, -.4, 3, -.12, .02, 0x6d7478);
    slab(f, -3, 3, 2.8, 5.9, -.12, .02, 0xd8d6cc);
    slab((u, h, o) => f(-u, h, -o), -3, 3, 2.8, 5.9, .12, .13, 0xb9b8b0, .8)
  });
  panel(uv, f(-2.9, 2.9, .05), f(2.9, 2.9, .05), f(2.9, 5.8, .05), f(-2.9, 5.8, .05), 420);
  for (const u of [-1.6, 1.6]) { const p = f(u, 0, 0); solidCircle(p[0], p[2], .15) }
  boards++
}
function stall(x, z, a, luck) {
  const y = elevation(x, z), nx = -sin(a), nz = Math.cos(a), tx = nz, tz = -nx, f = (u, h, o) => [x + tx * u + nx * o, y + h, z + tz * u + nz * o];
  site(x, z, detail => {
    // Cane roof on four poles, crates and pots under it.
    slab(f, -2, 2, 2.15, 2.25, -1.3, 1.5, 0xb89a62);
    for (const u of [-1.85, 1.85]) for (const o of [-1.1, 1.3]) slab(f, u - .05, u + .05, -.3, 2.15, o - .05, o + .05, 0x6b4f34);
    slab(f, -1.7, 1.7, .55, .65, .2, 1.1, 0x8a6a45); slab(f, -1.7, 1.7, -.2, .55, .25, 1.05, 0x9a7b52, .85);
    if (!detail) return;
    for (let i = 0; i < 6; i++) {
      const u = -1.4 + i * .56, k = luck < .5 ? [0xe08a2c, 0x5f8f3a, 0xe2c23a, 0xb3352c][i % 4] : [0xb9673f, 0xc98a55, 0x1f6f8a][i % 3], p = f(u, .65, .65);
      if (luck < .5) box(p[0], p[1], p[2], .46, .18, .5, k, a); else cone(p[0], p[1], p[2], .2, .4, k, low ? 5 : 8)
    }
  });
  solidBox(x, z, 4, 2.8, a, 'guardrail');
  stalls++
}

for (const r of routes) {
  if (r.structure || r.ring || r.w < 5 || !r.parts.length || r.length < 40 || !outside(r.parts[0].x, r.parts[0].z)) continue;
  const taste = rnd(r.id, 3), kind = taste < .3 ? 0 : taste < .5 ? 1 : taste < .72 ? 2 : 3, every = kind === 0 ? 14 : 17;
  if (rnd(r.id, 9) > .72) continue;
  let left = 8 + 6 * rnd(r.id, 5), stand = 60 + 260 * rnd(r.id, 6);
  for (const s of r.parts) for (let t = 0; t < s.d; t++) {
    left--; stand--;
    if (left > 0 && stand > 0) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, side = rnd(s.x + t, s.z) < .5 ? 1 : -1, x0 = s.x + u * t, z0 = s.z + v * t;
    if (!outside(x0, z0)) { left = 20; continue }
    if (stand <= 0) {
      stand = 420 + 500 * rnd(x0, z0);
      const o = r.w / 2 + 6, x = x0 - v * o * side, z = z0 + u * o * side;
      if (r.w >= 7 && clearOfRoads(x, z, 4.5) && !blockedAt(x, z, 3.5) && Math.abs(elevation(x, z) - elevation(x0, z0)) < 1) {
        // Boards look at whoever comes, stalls at the street.
        if (rnd(z0, x0) < .5) billboard(x, z, atan2(u, -v), BOARDS[floor(rnd(x0, 7) * BOARDS.length)]);
        else stall(x, z, atan2(-v * side, -u * side), rnd(x0, 2));
        left = max(left, 8);
        continue
      }
    }
    if (left > 0) continue;
    left = every * (.8 + .5 * rnd(x0, z0));
    const o = r.w / 2 + 3.4, x = x0 - v * o * side, z = z0 + u * o * side, h = rnd(x, z);
    if (!clearOfRoads(x, z, 2.6) || blockedAt(x, z, 1.6) || elevation(x, z) < 2) continue;
    trees++;
    if (kind === 0) site(x, z, d => wildOlive(x, z, 4.4 + 1.6 * h, elevation(x, z), d));
    else if (kind === 1) site(x, z, d => stonePine(x, z, 7 + 3 * h, elevation(x, z), d));
    else if (kind === 2) add(x, z, () => palm(x, z, 6.6 + 3 * h));
    else if (h < .3) add(x, z, d => oleander(x, z, 1.7, 0, d));
    else add(x, z, d => grove(x, z, false, 0, d));
    if (kind < 3 || h >= .3) solidCircle(x, z, .28)
  }
}

// ---- walks of the parks, and small squares ----
const lines = t => t.split(';').map(r => { const p = r.split(',').map(Number); for (let i = 2; i < p.length; i++) p[i] += p[i - 2]; return p });
for (const p of lines(WALKS)) {
  const path = new Path2D(), wide = 1.3;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], z = p[i + 1];
    x0 = Math.min(x0, x); x1 = max(x1, x); z0 = Math.min(z0, z); z1 = max(z1, z);
    path.moveTo(x + wide, z); path.arc(x, z, wide, 0, 7); path.closePath();
    if (i + 2 >= p.length) continue;
    const u = p[i + 2] - x, v = p[i + 3] - z, l = Math.hypot(u, v) / wide;
    path.moveTo(x - v / l, z + u / l); path.lineTo(x + v / l, z - u / l); path.lineTo(x + u + v / l, z + v - u / l); path.lineTo(x + u - v / l, z + v + u / l); path.closePath()
  }
  cover(x0 - 2, z0 - 2, x1 + 2, z1 + 2, 'zones', { path, color: '#cdbfa2', edge: 0 })
}
{
  // Squares that a module has already laid keep their own paving.
  const laid = bare.filter(b => b[4]).map(b => b[4]);
  for (const p of lines(SQUARES)) {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) { x += 2 * p[i] / p.length; z += 2 * p[i + 1] / p.length }
    if (!laid.some(r => insideRing(x, z, r))) pave(p, '#cbbfa8')
  }
}

export { boards, stalls, trees };
