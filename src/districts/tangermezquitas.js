import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideBuilding, insideRing, solidBox, solidCircle } from '../core/roam.js';
import { crown } from '../scene/shadetrees.js';
import { blockedAt, clearOfRoads, palm, stonePine } from '../scene/vegetation.js';
import { add, quad, tri } from '../scene/world.js';
import { MOSQUES, TREES } from '../data/tangergreen.js';
import { roadGap } from './tangersuelo.js';
import { clear, frame, hall, near, painted, panel, site, slab } from './tangerkit.js';

// The mosques of the quarters and the avenue trees of Tangier. Places and
// outlines: OpenStreetMap (© its contributors, ODbL). Which corner the minaret
// takes, its height, the colours and the kind of each tree are approximate.
const luckOf = (a, b = 0) => { const s = sin(a * 23.417 + b * 61.133) * 43758.5453; return s - floor(s) };
const fill = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
const arch = (c, x, base, w, spring, k) => { c.beginPath(); c.moveTo(x - w * .86, base); c.lineTo(x - w * .86, spring + w * .5); c.arc(x, spring, w, PI - .52, .52); c.lineTo(x + w * .86, base); c.closePath(); c.fillStyle = k; c.fill() };
const star = (c, x, y, r, k) => { c.fillStyle = k; for (const a of [0, PI / 4]) { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-r, -r, 2 * r, 2 * r); c.restore() } };

// One bay of the prayer hall, and the whole face of a shaft.
const BAY = painted(c => {
  fill(c, 0, 0, 256, 256, '#f3f0e6'); fill(c, 0, 214, 256, 42, '#dcd3bd'); fill(c, 0, 14, 256, 7, '#3b8a68');
  for (const x of [72, 184]) { arch(c, x, 178, 34, 92, '#ddd3ba'); arch(c, x, 174, 27, 94, '#2f4a56'); for (let y = 76; y < 172; y += 13) for (let u = -20; u < 22; u += 13) { c.strokeStyle = '#d9cfb6'; c.lineWidth = 2.2; c.strokeRect(x + u - 4, y, 9, 9) } fill(c, x - 36, 178, 72, 6, '#cfc4a8') }
});
const shaft = (wall, trim, tile) => painted(c => {
  fill(c, 0, 0, 256, 256, wall); for (const x of [0, 236]) fill(c, x, 0, 20, 256, trim);
  for (const y of [0, 48, 128, 206]) fill(c, 0, y, 256, 5, trim);
  // Lozenges under the parapet, blind arches in the middle, a slit below.
  for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) star(c, 34 + x * 23.5, 10 + y * 8.4, 2.6, (x + y) % 2 ? tile : trim);
  c.lineWidth = 6; c.strokeStyle = trim;
  for (let y = 0; y < 5; y++) for (let x = -1; x < 6; x++) { c.beginPath(); const X = 44 + x * 42 + y % 2 * 21, Y = 58 + y * 14; c.moveTo(max(24, X - 21), Y + 10); c.lineTo(min(232, max(24, X)), Y); c.lineTo(min(232, max(24, X + 21)), Y + 10); c.stroke() }
  for (const x of [88, 168]) { arch(c, x, 196, 30, 158, trim); arch(c, x, 194, 21, 160, '#39434a') }
  arch(c, 128, 246, 15, 224, '#39434a')
});
const TONES = [['#f4f1e7', '#d9ccad', '#2f8a68', 0xf4f1e7], ['#ead9b8', '#c9a878', '#2f7f8f', 0xead9b8], ['#e3c3a0', '#f3ead2', '#3b8a68', 0xe3c3a0]].map(([a, b, c, k]) => ({ uv: shaft(a, b, c), wall: k, trim: parseInt(b.slice(1), 16), tile: parseInt(c.slice(1), 16) }));

function minaret(x, z, y, w, h, t, a) {
  const u = cos(a), v = sin(a), P = (i, k, H) => [x + i * u - k * v, y + H, z + i * v + k * u];
  const prism = (s, h0, h1, k, light = 1) => {
    const q = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4]; quad(P(...A, h0), P(...B, h0), P(...B, h1), P(...A, h1), k, light * [.9, 1, .96, .82][i]) }
    quad(...q.map(e => P(...e, h1)), k, light * 1.08)
  };
  const s = w / 2, q = [[-s, -s], [s, -s], [s, s], [-s, s]];
  prism(s - .02, -4, h, t.wall);
  for (let i = 0; i < 4; i++) { const A = q[i].map(e => e * 1.012), B = q[(i + 1) % 4].map(e => e * 1.012); panel(t.uv, P(...B, .4), P(...A, .4), P(...A, h), P(...B, h), 4200, .05) }
  prism(s + .22, h, h + .4, t.trim);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
    const A = q[i], B = q[(i + 1) % 4], f = e => [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e], L = f(k / 5 + .03), R = f(k / 5 + .15);
    quad(P(...L, h + .4), P(...R, h + .4), P(...R, h + 1.15), P(...L, h + 1.15), t.wall)
  }
  const l = s * .46, top = h + h * .17;
  prism(l, h + .4, top, t.wall); prism(l + .08, top - .5, top, t.tile);
  for (let i = 0; i < 4; i++) { const A = q[i].map(e => e * .5), B = q[(i + 1) % 4].map(e => e * .5); tri(P(...A, top), P(...B, top), P(0, 0, top + l * 1.2), t.tile, [.85, 1.05, 1, .8][i]) }
  for (let k = 0; k < 3; k++) { const r = .3 - k * .07, H = top + l * 1.2 + .1 + k * .62; for (const [i, j] of [[r, 0], [0, r]]) quad(P(-i, -j, H), P(0, 0, H - r), P(i, j, H), P(0, 0, H + r), 0xd6a93a, 1.1) }
  solidBox(x, z, w, w, a)
}

// ---- the mosques ----
const list = [];
for (let i = 0; i < MOSQUES.length; i += 3) list.push({ x: MOSQUES[i], z: MOSQUES[i + 1], area: MOSQUES[i + 2] });
const grid = new Map();
for (const m of list) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = floor(m.x / 40) + i + (floor(m.z / 40) + j) * 4096; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(m) }
const areaOf = p => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1] } return s / 2 };
const mine = new Map();
for (const [, p] of near) {
  const c = grid.get(floor(p[0] / 40) + floor(p[1] / 40) * 4096);
  if (!c) continue;
  const n = p.length / 2, x = p.reduce((t, v, i) => i % 2 ? t : t + v / n, 0), z = p.reduce((t, v, i) => i % 2 ? t + v / n : t, 0), S = Math.abs(areaOf(p));
  for (const m of c) if (!m.p && (m.area ? hypot(x - m.x, z - m.z) < 9 && S > m.area * .55 && S < m.area * 1.7 : S > 90 && S < 1500 && insideRing(m.x, m.z, p))) { m.p = p; mine.set(p, m); break }
}
clear((x, z, p) => mine.has(p));
let mosques = 0;
for (const { p } of list) {
  if (!p) continue;
  const n = p.length / 2, S = Math.abs(areaOf(p)), luck = luckOf(p[0], p[1]), y = max(...p.map((v, i) => i % 2 ? -99 : elevation(v, p[i + 1])));
  const h = min(10.5, 5.2 + Math.sqrt(S) * .11 + luck), t = TONES[luck < .55 ? 0 : luck < .82 ? 1 : 2];
  let cx = 0, cz = 0, ways = [];
  for (let i = 0; i < n; i++) { cx += p[2 * i] / n; cz += p[2 * i + 1] / n }
  const sides = hall(p, y, h, { uv: BAY, bay: 5.4, storey: h > 8.6 ? 4.2 : h, over: .15, crown: .9, pier: 0, wall: t.wall, roof: 0xd6d0c0, glow: .2, reach: 2600 });
  // Stepped merlons on the longer sides, and the green roof over the nave.
  for (const s of sides) if (s.d > 6) site(s.x, s.z, detail => { if (detail) for (let k = 0, m = floor(s.d / 1.7); k < m; k++) { const u = (k + .5) * s.d / m; slab(s.f, u - .4, u + .4, h + .7, h + 1.25, -.35, 0, t.wall) } });
  if (S > 200) {
    const e = sides.reduce((a, b) => b.d > a.d ? b : a), I = min(9, Math.sqrt(S) * .27), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + I * (i * e.tx + j * e.nx), cz + I * (i * e.tz + j * e.nz)]);
    if (q.every(([x, z]) => insideRing(x, z, p))) for (let i = 0; i < 4; i++) {
      const A = q[i], B = q[(i + 1) % 4]; quad([A[0], y + h + .6, A[1]], [B[0], y + h + .6, B[1]], [B[0], y + h + 1.7, B[1]], [A[0], y + h + 1.7, A[1]], t.wall, .9);
      tri([A[0], y + h + 1.7, A[1]], [B[0], y + h + 1.7, B[1]], [cx, y + h + 1.7 + I * .55, cz], t.tile, [.8, 1, 1.05, .9][i])
    }
  }
  // The shaft rises inside the corner closest to a street.
  const w = min(5.2, 2.6 + Math.sqrt(S) * .062), H = min(36, h + 6 + Math.sqrt(S) * .42 + 3 * luck), corners = [];
  for (let i = 0; i < n; i++) {
    const a = sides[(i + n - 1) % n], b = sides[i], X = p[2 * i] - (a.nx + b.nx) * w * .5, Z = p[2 * i + 1] - (a.nz + b.nz) * w * .5;
    if (Math.abs(a.nx * b.nx + a.nz * b.nz) < .4 && a.d > w && b.d > w && insideRing(X, Z, p)) corners.push([roadGap(p[2 * i], p[2 * i + 1]), X, Z, Math.atan2(b.tz, b.tx)])
  }
  const c = corners.sort((a, b) => a[0] - b[0])[0] || [0, cx, cz, Math.atan2(sides[0].tz, sides[0].tx)];
  minaret(c[1], c[2], y, w, H, t, c[3]);
  mosques++
}

// ---- trees of the avenues ----
const code = new Uint8Array(128);
'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'.split('').forEach((c, i) => code[c.charCodeAt(0)] = i);
let trees = 0;
for (let at = 0; at < TREES.length; at += 5) {
  let v = 0;
  for (let k = 0; k < 5; k++) v = v * 64 + code[TREES.charCodeAt(at + k)];
  const x = floor(v / 32768) / 2 - 10560, z = v % 32768 / 2 + 15000, y = elevation(x, z);
  if (y < 1 || !clearOfRoads(x, z, .7) || blockedAt(x, z, 1) || hub.keepClear?.(x, z) || insideBuilding(x, z, y + 1)) continue;
  // One kind for each stretch of street.
  const kind = luckOf(floor(x / 170), floor(z / 170)), l = luckOf(x, z);
  if (kind < .4) add(x, z, () => palm(x, z, 7 + 3 * l));
  else if (kind < .55) site(x, z, d => stonePine(x, z, 7 + 3 * l, y, d));
  else { const r = 1.9 + 1.1 * l, h = 5 + 2 * l; add(x, z, detail => crown(x, z, r, h, { leaf: kind < .8 ? 1 : 7, tint: .95, detail })) }
  solidCircle(x, z, .28);
  trees++
}

export { minaret, mosques, TONES, trees };
