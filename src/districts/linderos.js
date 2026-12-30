import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, cos, hypot, max, min, nearest, sin } from '../core/network.js';
import { localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { quad } from '../scene/world.js';
import { ID, sheet } from '../scene/barrios.js';
import { blockedAt } from '../scene/vegetation.js';
import { luck, roadGap, site, wayGap } from './campo.js';
import { BOUNDS, LINES } from './linderosdatos.js';
register({ get linderos() { return linderos } });

// The walls, fences and hedges that close plots, yards and works between the
// refinery and Campamento and in San Roque, and the power lines over them.
// Where they run comes from OpenStreetMap (ODbL). What each one is made of was
// looked at in Google Street View street by street and is shared out by lot:
// whitewash, bare block, ochre render, lattice of brick or concrete, iron over
// a low wall. No source gives heights; about two metres is what is seen there.
// Every line is one piece from end to end: neighbours share their corners.
const WHITE = 0xf6f3ea, IVORY = 0xefe4cb, OCHRE = 0xd9a94e, SALMON = 0xd99a78, BLOCK = 0xb3aa98, CAP = 0xe3dac6, BRICK = 0xb0634a, IRON = 0x25292b, POST = 0xb9b6ab;
const counts = { walls: 0, metres: 0, pylons: 0 };

// Some streets are driven wider than they are painted: both count.
const lane = (x, z) => { const r = nearest(x, z); return !!r && r.dist < r.s.w * .275 + 1 };
const free = (x, z) => elevation(x, z) > .6 && roadGap(x, z) > .45 && !lane(x, z) && wayGap(x, z) > -.7 && !blockedAt(x, z, 0);
// Stretches of a line that cross neither a carriageway, nor a path, nor a house.
function stretches(p) {
  const out = []; let run = [];
  const close = () => { if (run.length > 1 && hypot(run.at(-1)[0] - run[0][0], run.at(-1)[1] - run[0][1]) > 1.2) out.push(run); run = [] };
  for (let i = 2; i < p.length; i += 2) {
    const x = p[i - 2], z = p[i - 1], u = p[i] - x, v = p[i + 1] - z, d = hypot(u, v), n = max(1, Math.ceil(d / 1.5)); let last = null;
    for (let k = 0; k < n; k++) {
      const A = [x + u * k / n, z + v * k / n], B = [x + u * (k + 1) / n, z + v * (k + 1) / n];
      if (!free((A[0] + B[0]) / 2, (A[1] + B[1]) / 2) || roadGap(...A) < .4 || roadGap(...B) < .4 || lane(...A) || lane(...B)) { if (last) run.push(last); last = null; close(); continue }
      if (!run.length) run.push(A);
      last = B;
      // One piece for every five metres: enough to follow the ground.
      if (k % 4 === 3) { run.push(B); last = null }
    }
    if (last) run.push(last)
  }
  close();
  return out
}
const LOOKS = [[.34, 'plain', WHITE], [.46, 'tiled', WHITE], [.55, 'plain', IVORY], [.62, 'plain', OCHRE], [.68, 'plain', SALMON], [.8, 'block', BLOCK], [.88, 'lattice', WHITE], [.92, 'lattice', OCHRE], [1, 'iron', WHITE]];
let serial = 0;
for (const row of BOUNDS.split(',')) {
  const kind = row[0], n = row.slice(1).split(' ').map(q => q / 10), p = [n[0], n[1]];
  for (let i = 2; i < n.length; i += 2) p.push(p.at(-2) + n[i], p.at(-1) + n[i + 1]);
  let length = 0; for (let i = 2; i < p.length; i += 2) length += hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  const lot = luck(p[0], p[1], 3), far = length > 130, odds = far ? .3 + lot * .5 : lot;
  let [, look, tone] = LOOKS.find(q => odds <= q[0]);
  if (far && look !== 'plain') { look = 'block'; tone = BLOCK }
  const H = kind === 'h' ? 1.7 + .5 * lot : kind === 'f' ? 2 : 1.85 + .45 * luck(p[1], p[0], 5);
  for (const run of stretches(p)) {
    counts.walls++; serial++;
    // The top is an absolute height at each corner, smoothed along the line.
    const g = run.map(([x, z]) => elevation(x, z));
    const top = kind === 'r' ? run.map(([x, z], i) => { let m = g[i] + .7; for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) m = max(m, min(g[i] + 4, elevation(x + a, z + b) + .35)); return m }) : g.map((y, i) => max(y, ((g[i - 1] ?? y) + y + (g[i + 1] ?? y)) / 3) + H);
    // The colliders are longer than the pieces drawn: one for each straight.
    for (let i = 1; i < run.length; i++) {
      const [x, z] = run[i - 1], [X, Z] = run[i], d = hypot(X - x, Z - z) || 1, u = (X - x) / d * .1, v = (Z - z) / d * .1; counts.metres += d;
      localObstacle([x - v, z + u, X - v, Z + u, X + v, Z - u, x + v, z - u], 'wall')
    }
    for (let i = 1; i < run.length; i += 6) {
      const a = i, b = min(run.length, i + 6), m = run[Math.floor((a + b - 1) / 2)], tag = serial;
      site(m[0], m[1], detail => { for (let k = a; k < b; k++) panel(kind, look, tone, run[k - 1], run[k], g[k - 1], g[k], top[k - 1], top[k], detail, k, k === 1, k === run.length - 1, tag, far) })
    }
  }
}
function panel(kind, look, tone, A, B, g, G, t, T, detail, k, first, last, tag, far) {
  const d = hypot(B[0] - A[0], B[1] - A[1]) || 1, u = (B[0] - A[0]) / d, v = (B[1] - A[1]) / d;
  const P = (s, r, y) => [A[0] + u * s - v * r, y, A[1] + v * s + u * r], sun = s => s * (u - v) > 0 ? 1 : .8, f = .45;
  const skin = (w, y, Y, z, Z, c) => { for (const s of [-1, 1]) quad(P(0, s * w, y), P(d, s * w, Y), P(d, s * w, Z), P(0, s * w, z), c, sun(s)) };
  const lid = (w, y, Y, c) => quad(P(0, -w, y), P(d, -w, Y), P(d, w, Y), P(0, w, y), c, 1.12);
  const ends = (w, y, Y, c) => { if (first) quad(P(0, -w, g - f), P(0, w, g - f), P(0, w, y), P(0, -w, y), c, .9); if (last) quad(P(d, -w, G - f), P(d, w, G - f), P(d, w, Y), P(d, -w, Y), c, .9) };
  const rough = (w, id, y, Y, z, Z, c, size) => { for (const s of [-1, 1]) sheet(P(0, s * w, y), P(d, s * w, Y), P(d, s * w, Z), P(0, s * w, z), id, d / size, max(.4, (z - y) / size), c, sun(s), false, luck(k, tag)) };
  if (kind === 'h') {
    if (detail) { rough(.38, ID.hedge, g - .2, G - .2, t, T, 0xffffff, 1.6); sheet(P(0, -.38, t), P(d, -.38, T), P(d, .38, T), P(0, .38, t), ID.hedge, d / 1.6, .5, 0xffffff, 1.1) }
    else { skin(.38, g - .2, G - .2, t, T, 0x55703a); lid(.38, t, T, 0x64823f) }
    return ends(.38, t, T, 0x55703a)
  }
  if (kind === 'f') { // posts, chain link and a strand along the top
    const n = max(1, Math.round(d / 3));
    for (let i = 0; i < n + (last ? 1 : 0); i++) { const s = d * i / n, y = g + (G - g) * i / n, Y = t + (T - t) * i / n + (far ? .45 : .05); for (const [r, q] of [[-.05, 0], [.05, 0], [0, 1]]) q ? quad(P(s - .05, 0, y - .3), P(s + .05, 0, y - .3), P(s + .05, 0, Y), P(s - .05, 0, Y), POST, .9) : quad(P(s, -.05, y - .3), P(s, .05, y - .3), P(s, .05, Y), P(s, -.05, Y), POST, 1) }
    if (detail) hub.front(P(0, 0, g), P(d, 0, G), P(d, 0, T), P(0, 0, t), 64, max(1, Math.round(d)), 2, .55);
    for (const h of far ? [0, .2, .4] : [0]) quad(P(0, 0, t + h), P(d, 0, T + h), P(d, 0, T + h + .035), P(0, 0, t + h + .035), 0x7f8785);
    return
  }
  if (kind === 'r') {
    if (detail) rough(.2, ID.rubble, g - 1.2, G - 1.2, t, T, 0xcbb898, 1.7); else skin(.2, g - 1.2, G - 1.2, t, T, 0xb7a68a);
    lid(.24, t, T, CAP); return ends(.2, t, T, 0xb7a68a)
  }
  if (look === 'lattice' || look === 'iron') {
    const h = .95, y = t - h, Y = T - h, ink = look === 'iron' ? IRON : tone === WHITE ? BRICK : WHITE;
    skin(.1, g - f, G - f, y, Y, tone); lid(.14, y, Y, CAP); ends(.1, y, Y, tone);
    // A pillar where each piece begins, up to the full height.
    const q = .17; for (const s of [-1, 1]) quad(P(-q, s * q, g - f), P(q, s * q, g - f), P(q, s * q, t + .08), P(-q, s * q, t + .08), tone, sun(s));
    for (const s of [-q, q]) quad(P(s, -q, g - f), P(s, q, g - f), P(s, q, t + .08), P(s, -q, t + .08), tone, .9); quad(P(-q, -q, t + .08), P(q, -q, t + .08), P(q, q, t + .08), P(-q, q, t + .08), CAP, 1.1);
    if (look === 'iron') { if (detail) hub.front(P(0, 0, y), P(d, 0, Y), P(d, 0, T - .05), P(0, 0, t - .05), 64, max(1, Math.round(d / 1.2)), 1, .9); quad(P(0, 0, t - .1), P(d, 0, T - .1), P(d, 0, T - .04), P(0, 0, t - .04), IRON) }
    else {
      if (detail && !low) { const n = max(2, Math.round(d / .42)); for (let i = 0; i < n; i++) for (const [a, b] of [[i, i + 1], [i + 1, i]]) { const h0 = y + (Y - y) * i / n, S = d / n; quad(P(a * S, 0, h0), P(a * S + .07, 0, h0), P(b * S + .07, 0, h0 + h - .1), P(b * S, 0, h0 + h - .1), ink) } }
      else skin(.02, y, Y, t - .1, T - .1, ink);
      skin(.09, t - .12, T - .12, t, T, tone); lid(.12, t, T, CAP)
    }
    return
  }
  if (look === 'block' && detail) rough(.1, ID.concrete, g - f, G - f, t, T, tone, 2.4); else skin(.1, g - f, G - f, t, T, tone);
  ends(.1, t, T, tone);
  if (look === 'tiled' && detail) for (const s of [-1, 1]) sheet(P(0, s * .24, t - .03), P(d, s * .24, T - .03), P(d, 0, T + .15), P(0, 0, t + .15), ID.tile, d / 1.6, .16, 0xd99478, s < 0 ? 1.1 : .9);
  else if (look === 'block') lid(.1, t, T, 0xa59c8b); else lid(.14, t, T, look === 'tiled' ? 0xc27a58 : CAP)
}

// ------------------------------------------------------------------ power lines
// Lattice pylons with three pairs of arms, and the wires sagging between them.
const pylons = new Map(), spans = [];
for (const row of LINES.split(',')) {
  const [kv, wires, ...p] = row.split(' ').map(Number), H = kv >= 400 ? 44 : kv >= 220 ? 37 : kv >= 66 ? 29 : 23;
  let was = null;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], z = p[i + 1], tag = x + ' ' + z;
    let q = pylons.get(tag);
    if (!q) { q = { x, z, H, u: 0, v: 0, y: elevation(x, z), wires }; pylons.set(tag, q) }
    q.H = max(q.H, H); q.wires = max(q.wires, wires);
    if (was) { const d = hypot(x - was.x, z - was.z) || 1, u = (x - was.x) / d, v = (z - was.z) / d; for (const e of [was, q]) { const s = e.u * u + e.v * v < 0 ? -1 : 1; e.u += s * u; e.v += s * v } spans.push([was, q, wires]) }
    was = q
  }
}
const STEEL = 0x9aa09f, ARMS = [[.68, .13], [.8, .16], [.92, .12]];
const strut = (a, b, w, c = STEEL, f = 1) => { // two crossed blades
  const u = b[0] - a[0], v = b[2] - a[2], d = hypot(u, v), n = d > .01 ? [-v / d * w, u / d * w] : [w, 0];
  quad([a[0] - n[0], a[1], a[2] - n[1]], [a[0] + n[0], a[1], a[2] + n[1]], [b[0] + n[0], b[1], b[2] + n[1]], [b[0] - n[0], b[1], b[2] - n[1]], c, f);
  if (abs(b[1] - a[1]) > d) quad([a[0], a[1], a[2] - w], [a[0], a[1], a[2] + w], [b[0], b[1], b[2] + w], [b[0], b[1], b[2] - w], c, f * .85); else quad([a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]], c, f * .85)
};
for (const q of pylons.values()) {
  const d = hypot(q.u, q.v) || 1; q.u /= d; q.v /= d;
  // A leg on the carriageway would stop the traffic: the pylon steps aside.
  for (let r = 0; r < 14 && (roadGap(q.x, q.z) < 4.2 || blockedAt(q.x, q.z, 2.4)); r++) { const a = r * 2.4; q.x += 2.2 * cos(a) * (1 + r * .2); q.z += 2.2 * sin(a) * (1 + r * .2) }
  if (roadGap(q.x, q.z) < 3.4 || q.y < .3 && elevation(q.x, q.z) < .3) q.gone = true;
  q.y = elevation(q.x, q.z);
  if (q.gone) continue;
  counts.pylons++; solidBox(q.x, q.z, q.H * .13, q.H * .13, Math.atan2(q.v, q.u), 'wall');
  site(q.x, q.z, detail => {
    const { H } = q, P = (s, r, y) => [q.x + q.u * s - q.v * r, q.y + y, q.z + q.v * s + q.u * r], half = y => H * (y < H * .62 ? .062 - .047 * y / (H * .62) : .015), rungs = detail ? [0, .13, .25, .36, .46, .55, .62, .7, .78, .86, .94] : [0, .3, .62, .94];
    for (let i = 1; i < rungs.length; i++) {
      const y = H * rungs[i - 1], Y = H * rungs[i], a = half(y), b = half(Y);
      for (const [s, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        strut(P(s * a, r * a, i > 1 ? y : -1), P(s * b, r * b, Y), .09);
        const [S, R] = [-r, s]; // the next corner round
        strut(P(s * a, r * a, y), P(S * b, R * b, Y), .045, STEEL, .9); if (detail) strut(P(S * a, R * a, y), P(s * b, r * b, Y), .045, STEEL, .9)
      }
    }
    strut(P(0, 0, H * .94), P(0, 0, H), .1);
    for (const [h, w] of ARMS) for (const s of [-1, 1]) { const o = s * H * w; for (const e of [-1, 1]) strut(P(e * H * .015, s * H * .015, H * h), P(0, o, H * h), .06); strut(P(0, s * H * .015, H * (h + .045)), P(0, o, H * h), .06); if (detail) strut(P(0, o, H * h), P(0, o, H * h - 1.5), .09, 0x7d4a3a) }
    for (const s of [-1, 1]) for (const r of [-1, 1]) { const a = half(0), m = P(s * a, r * a, 0); quad([m[0] - .4, q.y + .25, m[2] - .4], [m[0] + .4, q.y + .25, m[2] - .4], [m[0] + .4, q.y + .25, m[2] + .4], [m[0] - .4, q.y + .25, m[2] + .4], 0xb7b3a8, 1.1) }
  })
}
for (const [a, b, wires] of spans) {
  if (a.gone && b.gone) continue;
  const d = hypot(b.x - a.x, b.z - a.z), way = a.u * b.u + a.v * b.v < 0 ? -1 : 1, parts = max(1, Math.ceil(d / 60)), sag = min(9, d * d * .00016 + .6);
  const lines = []; for (const [h, w] of ARMS) for (const s of wires > 3 ? [-1, 1] : [1]) lines.push([h, w * s, 1.5]); lines.push([1, 0, 0]);
  for (let k = 0; k < parts; k++) {
    const t0 = k / parts, t1 = (k + 1) / parts, m = (t0 + t1) / 2;
    site(a.x + (b.x - a.x) * m, a.z + (b.z - a.z) * m, () => {
      for (const [h, w, drop] of lines) {
        const A = [a.x - a.v * a.H * w, a.y + a.H * h - drop, a.z + a.u * a.H * w], B = [b.x - b.v * b.H * w * way, b.y + b.H * h - drop, b.z + b.u * b.H * w * way], n = low ? 2 : 5;
        const at = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - sag * (h === 1 ? .7 : 1) * 4 * t * (1 - t), A[2] + (B[2] - A[2]) * t];
        for (let j = 0; j < n; j++) { const p = at(t0 + (t1 - t0) * j / n), q = at(t0 + (t1 - t0) * (j + 1) / n); quad(p, q, [q[0], q[1] + .05, q[2]], [p[0], p[1] + .05, p[2]], 0x3a3d3e) }
      }
    })
  }
}

const linderos = { counts };
export { linderos };
