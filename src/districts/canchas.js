import { hub } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { blockedAt } from '../scene/vegetation.js';
import { luck, paint, pathOf, roadGap, site, wayGap } from './campo.js';
import { COURTS } from './canchasdatos.js';
import { COURTS as LINEA } from './lineaosm.js';

// Sports pitches, school courts, pools and playgrounds of Algeciras, each on its
// real outline. Place, size, sport and colours come from the map and from the
// orthophoto (see canchasdatos.js); the level, from the terrain model of the
// IGN, because the relief of the game rounds off the terraces they stand on.
// Goals, hoops, nets, slides, umbrellas and fences are of the usual kind and do
// not copy the ones of each place.
const SIZE = { eleven: 4.4, seven: 3, tennis: .6, padel: 0, court: 1, basket: 1 };
const TURF = ['#3b6540', '#447049'], SAND = ['#c9b893', '#c3b18a'], BLUE = ['#2f5fb0', '#3a69b8'];
const items = [...COURTS, ...LINEA].map(([x, z, a, L, W, level, kind, play, edge, ring], n) => ({ x, z, a, L, W, level, kind, play, edge, ring, n, u: [cos(a), sin(a)], R: hypot(L, W) / 2 }));
const at = (p, u, v) => [p.x + u * p.u[0] - v * p.u[1], p.z + u * p.u[1] + v * p.u[0]];
const into = (p, x, z) => [(x - p.x) * p.u[0] + (z - p.z) * p.u[1], (z - p.z) * p.u[0] - (x - p.x) * p.u[1]];
const within = (p, x, z, pad) => { const [u, v] = into(p, x, z); return abs(u) < p.L / 2 + pad && abs(v) < p.W / 2 + pad };
const grid = new Map();
for (const p of items) for (let i = floor((p.x - p.R - 6) / 60); i <= (p.x + p.R + 6) / 60; i++) for (let j = floor((p.z - p.R - 6) / 60); j <= (p.z + p.R + 6) / 60; j++) { const k = i * 10000 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p) }
const courtAt = (x, z, pad = 0) => (grid.get(floor(x / 60) * 10000 + floor(z / 60)) || []).find(p => within(p, x, z, min(pad, 6)));

// A level terrace under each: the nodes inside, and those that touch its edge.
if (elevations) for (const p of items) {
  if (p.level === null) continue;
  const r = p.R + 6, nodes = [];
  for (let j = floor((p.z - r + 9240) / 6); j <= (p.z + r + 9240) / 6; j++) for (let i = floor((p.x - r + 10560) / 6); i <= (p.x + r + 10560) / 6; i++) {
    const x = i * 6 - 10560, z = j * 6 - 9240;
    if (within(p, x, z, 3) && roadGap(x, z) > 3.4) nodes.push(j * gridWidth + i)
  }
  const old = nodes.map(k => elevations[k] / 20).sort((a, b) => a - b), mid = old[old.length >> 1];
  if (mid === undefined) continue;
  const y = max(mid - 2.6, min(mid + 2.6, p.level));
  for (const k of nodes) elevations[k] = Math.round(y * 20)
}

// --------------------------------------------------------------- painted ground
const lively = c => { const n = parseInt(c, 16), q = [n >> 16, n >> 8 & 255, n & 255]; return max(...q) - min(...q) > 26 };
function markings(c, p) {
  const { L, W, kind, play, edge } = p, l = L / 2, w = W / 2;
  const fill = (k, a = l, b = w) => { c.fillStyle = k; c.fillRect(-a, -b, 2 * a, 2 * b) };
  const rect = (u, v, U, V) => c.strokeRect(u, v, U - u, V - v), ring = (u, v, r, a = 0, b = 2 * PI) => { c.beginPath(); c.arc(u, v, r, a, b); c.stroke() };
  const line = (u, v, U, V) => { c.beginPath(); c.moveTo(u, v); c.lineTo(U, V); c.stroke() };
  c.strokeStyle = '#eeeee4';
  if (kind === 'eleven' || kind === 'seven') {
    const sand = play === 'sand', n = L > 74 ? 14 : 8, m = 2.4, h = l - m, k = w - m, f = min(1, L / 100);
    fill(sand ? '#b9aa88' : '#a8a498', l + 2.6, w + 2.6);
    for (let i = 0; i < n; i++) { c.fillStyle = (sand ? SAND : play === 'blue' ? BLUE : TURF)[i % 2]; c.fillRect(-l + i * L / n, -w, L / n + .05, W) }
    c.lineWidth = .15; if (sand) c.globalAlpha = .55;
    rect(-h, -k, h, k); line(0, -k, 0, k); ring(0, 0, 9.15 * f);
    for (const s of [-1, 1]) {
      rect(s * h, -min(k - 2, 20.16 * f), s * (h - 16.5 * f), min(k - 2, 20.16 * f)); rect(s * h, -9.16 * f, s * (h - 5.5 * f), 9.16 * f);
      const b = .93, q = s > 0 ? PI - b : -b; ring(s * (h - 11 * f), 0, 9.15 * f, q, q + 2 * b)
    }
    c.globalAlpha = 1; return
  }
  // The concrete of a school yard runs on round its courts.
  if ((kind === 'court' || kind === 'basket') && !lively(play) && !lively(edge)) fill('#' + edge, l + 2.6, w + 2.6);
  fill('#' + edge); c.lineWidth = .08;
  if (kind === 'tennis' || kind === 'padel') {
    const pad = kind === 'padel', h = pad ? l - .1 : min(11.885, l - 1), k = pad ? w - .1 : min(5.485, w - 1), q = pad ? k : k * .75, t = pad ? h - 3 : 6.4;
    fill('#' + play, h, k); rect(-h, -k, h, k); if (!pad) { line(-h, -q, h, -q); line(-h, q, h, q) }
    line(-t, -q, -t, q); line(t, -q, t, q); line(-t, 0, t, 0); return
  }
  if (kind === 'tennis2') {
    // Two courts and a small one, side by side, on red ground.
    for (const [u, k, h] of [[-10, 5.4, 9.2], [3.6, 5.4, 9.2], [13.6, 3, 6]]) { c.fillStyle = '#6d8f76'; c.fillRect(u - k, -h, 2 * k, 2 * h); rect(u - k, -h, u + k, h); line(u - k, 0, u + k, 0); line(u, -h * .54, u, h * .54); for (const s of [-1, 1]) line(u - k, s * h * .54, u + k, s * h * .54) }
    return
  }
  const h = l - 1, k = w - .8; fill('#' + play, h, k); c.lineWidth = .1; rect(-h, -k, h, k); line(0, -k, 0, k); ring(0, 0, min(3, k * .35));
  const tint = lively(edge) && edge !== play;
  for (const s of [-1, 1]) {
    // Handball area in the colour of the edge, basketball key and arc over it.
    c.beginPath(); c.arc(s * h, 0, min(6, k * .85), s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2);
    if (tint) { c.fillStyle = '#' + edge; c.fill() } c.stroke();
    rect(s * h, -2.45, s * (h - 5.8), 2.45); ring(s * (h - 5.8), 0, 1.8)
  }
}
const outline = p => p.ring || [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => at(p, i * p.L / 2, j * p.W / 2));
for (const p of items) {
  const { x, z, kind } = p, r = p.R + 5, b = [x - r, z - r, x + r, z + r];
  if (kind === 'pool') {
    const path = pathOf(outline(p)), big = p.L > 9;
    paint(b, 6, c => {
      c.lineJoin = 'round'; c.strokeStyle = '#b9ad9b'; c.lineWidth = big ? 6 : 3; c.stroke(path); c.strokeStyle = '#e4e0d6'; c.lineWidth = big ? 1.6 : 1; c.stroke(path);
      c.fillStyle = '#4aa6bf'; c.fill(path); c.save(); c.clip(path);
      c.strokeStyle = '#2f86a5'; c.lineWidth = .9; c.stroke(path); c.translate(x, z); c.rotate(p.a);
      c.strokeStyle = '#a9dbe388'; c.lineWidth = .12; for (let i = 0; i < p.L * p.W / 5; i++) { const u = (luck(i, x) - .5) * p.L, v = (luck(z, i) - .5) * p.W; c.beginPath(); c.arc(u, v, .35 + luck(i, 3) * .5, i, i + 1.9); c.stroke() }
      if (p.L > 22 && !p.ring) { c.strokeStyle = '#1f5f86'; c.lineWidth = .25; const n = floor(p.W / 2.4); for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(2 - p.L / 2, (i / n - .5) * p.W); c.lineTo(p.L / 2 - 2, (i / n - .5) * p.W); c.stroke() } }
      c.restore()
    })
  } else if (['play', 'plaza', 'bed', 'skate'].includes(kind)) {
    const path = pathOf(outline(p));
    paint(b, 6, c => {
      c.lineJoin = 'round'; c.strokeStyle = '#a9a498'; c.lineWidth = .5; c.stroke(path); c.fillStyle = '#' + (kind === 'bed' ? '75683f' : p.play); c.fill(path);
      if (kind === 'skate') { c.save(); c.clip(path); c.translate(x, z); c.rotate(p.a); c.fillStyle = '#7f98b4'; c.beginPath(); c.ellipse(-12, -8, 7, 4, .2, 0, 7); c.fill(); c.strokeStyle = '#cfd3d2'; c.lineWidth = .4; c.stroke(); c.restore() }
    })
  } else paint(b, 6, c => {
    c.save(); c.translate(x, z); c.rotate(p.a);
    if (kind === 'boules') { c.fillStyle = '#8b6f4c'; c.fillRect(-p.L / 2 - .2, -p.W / 2 - .2, p.L + .4, p.W + .4); c.fillStyle = '#d3c19a'; c.fillRect(-p.L / 2, -p.W / 2, p.L, p.W) }
    else markings(c, p);
    c.restore()
  })
}

// ------------------------------------------------------------------- equipment
const WHITE = 0xf2f1ea, STEEL = 0x5f6b68;
// Goal at the origin with its mouth along v; s is the side of the net.
function goal(s, half, h, y, detail) {
  for (const v of [-half, half]) cylinder(0, v, y - .2, .06, h + .2, WHITE, 6);
  box(0, y + h - .06, 0, .12, .12, half * 2, WHITE); if (!detail) return;
  const back = (v, t) => [s * (1.5 - .8 * t), y + h * t, v], cord = (A, B) => quad(A, B, [B[0], B[1] + .035, B[2]], [A[0], A[1] + .035, A[2]], 0xdfe2dc);
  for (let i = 0; i <= 4; i++) cord(back(-half, i / 4), back(half, i / 4));
  for (let i = 0, n = Math.round(half * 3); i <= n; i++) { const v = -half + 2 * half * i / n, A = back(v, 0), B = back(v, 1); quad(A, [A[0], A[1], A[2] + .035], [B[0], B[1], B[2] + .035], B, 0xdfe2dc); if (!i || i === n) cord([0, y + h - .05, v], back(v, 1)) }
}
function hoop(s, y, detail) {
  cylinder(s * 1.1, 0, y - .2, .09, 3.6, 0x4a6372, 6); box(s * .55, y + 3.3, 0, 1.2, .1, .1, 0x4a6372); box(0, y + 2.9, 0, .06, 1.05, 1.8, WHITE);
  if (detail) { box(-s * .04, y + 3, 0, .02, .5, .62, 0xc8452f); for (let i = 0; i < 8; i++) { const q = i * PI / 4; box(-s * .32 + cos(q) * .23, y + 3.03, sin(q) * .23, .1, .03, .1, 0xc9542c) } }
}
function mast(x, z, h, a) {
  if (roadGap(x, z) < .5 || wayGap(x, z) < .4 || blockedAt(x, z, .3)) return;
  solidCircle(x, z, .2, 'post');
  site(x, z, detail => { const y = elevation(x, z), w = h > 9 ? 2.4 : 1; cylinder(x, z, y - .3, h > 9 ? .14 : .08, h + .3, 0x9aa19f, detail ? 7 : 4); box(x, y + h, z, w, .45, .24, 0x59615f, a); if (detail) box(x, y + h + .04, z, w * .92, .34, .3, 0xf0eedd, a) })
}
// Mesh between posts, on a low kerb. It stops at streets, paths and walls.
function fence(p, out, H, kerb, ink) {
  const l = p.L / 2 + out, w = p.W / 2 + out, ring = [[-l, -w], [l, -w], [l, w], [-l, w]], plan = [];
  for (let k = 0; k < 4; k++) {
    const A = ring[k], B = ring[(k + 1) % 4], n = max(2, Math.round(hypot(B[0] - A[0], B[1] - A[1]) / 5));
    for (let i = 0; i < n; i++) {
      if (i === n >> 1 && k === 1) continue;
      const a = at(p, A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n), b = at(p, A[0] + (B[0] - A[0]) * (i + 1) / n, A[1] + (B[1] - A[1]) * (i + 1) / n), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if ([0, .25, .5, .75, 1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]).some(q => roadGap(...q) < 1.5 || wayGap(...q) < 1.6 || blockedAt(...q, .3) || (grid.get(floor(q[0] / 60) * 10000 + floor(q[1] / 60)) || []).some(t => t !== p && within(t, ...q, t.n < p.n ? 1.4 : -.2)))) continue;
      plan.push([...a, ...b]);
      site(...m, detail => {
        const y = elevation(...a), Y = elevation(...b), d = hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (kerb) quad([a[0], y - .4, a[1]], [b[0], Y - .4, b[1]], [b[0], Y + kerb, b[1]], [a[0], y + kerb, a[1]], 0xb9b4a6, .9);
        if (detail || H > 1.6) hub.front([a[0], y + kerb, a[1]], [b[0], Y + kerb, b[1]], [b[0], Y + H, b[1]], [a[0], y + H, a[1]], 64, H < 1.6 ? 2 : d, H < 1.6 ? 1 : 2, .55);
        box(a[0], y - .2, a[1], .08, H + .28, .08, ink, r); quad([a[0], y + H, a[1]], [b[0], Y + H, b[1]], [b[0], Y + H + .06, b[1]], [a[0], y + H + .06, a[1]], ink)
      })
    }
  }
  return plan
}
const fences = [], later = [];
const put = (p, u, v, fn, solid) => { const [x, z] = at(p, u, v); if (solid) later.push(() => solidBox(x, z, ...solid, p.a, 'wall')); site(x, z, detail => localFrame(x, z, p.a, () => fn(detail, elevation(x, z)))) };

const BRIGHT = [0xc8452f, 0x2f7f9c, 0x5a9a4e, 0xe0a93a, 0x7a5aa0];
function toys(p) {
  const inside = (u, v, r) => { const [x, z] = at(p, u, v); return p.ring ? insideRing(x, z, p.ring) && !blockedAt(x, z, r) && roadGap(x, z) > r + 1 : abs(u) < p.L / 2 - r * .6 && abs(v) < p.W / 2 - r * .6 && !blockedAt(x, z, r) };
  // The widest corner of the plot takes the tower; the rest stand round it.
  let best = null; const own = luck(p.x, p.z), A = BRIGHT[floor(own * 5)], B = BRIGHT[floor(own * 5 + 2) % 5];
  for (let u = -p.L / 2; u <= p.L / 2; u += 1.5) for (let v = -p.W / 2; v <= p.W / 2; v += 1.5) if (inside(u, v, 1.8)) { const q = abs(u) + abs(v); if (!best || q < best[0]) best = [q, u, v] }
  if (!best) return; const [, U, V] = best;
  put(p, U, V, (detail, y) => {
    // Tower with a pointed roof, its slide and a climbing net.
    for (const s of [-.6, .6]) for (const t of [-.6, .6]) box(s, y - .1, t, .1, 2.6, .1, B);
    box(0, y + 1.25, 0, 1.3, .1, 1.3, 0xb98d58); for (const t of [-.62, .62]) box(0, y + 1.4, t, 1.2, .6, .05, A);
    const e = .85, c = [0, y + 3.2, 0], q = [[-e, y + 2.45, -e], [e, y + 2.45, -e], [e, y + 2.45, e], [-e, y + 2.45, e]]; for (let i = 0; i < 4; i++) tri(q[i], q[(i + 1) % 4], c, A, .8 + .08 * i);
    quad([.65, y + 1.35, -.32], [.65, y + 1.35, .32], [3, y + .2, .32], [3, y + .2, -.32], 0xe7e3d6); for (const t of [-.34, .34]) quad([.65, y + 1.35, t], [3, y + .2, t], [3, y + .4, t], [.65, y + 1.6, t], A);
    if (detail) for (let i = 0; i < 5; i++) box(-.7 - .13 * (4 - i), y + .25 * i + .15, 0, .06, .06, 1, 0x8a5b36)
  }, [2.2, 1.4]);
  for (const [du, dv, kind] of [[-4.6, 0, 0], [1.2, 3.4, 1], [2.6, -3.2, 1], [6, .6, 2], [-1.6, -3.4, 2], [-9.5, 0, 0], [9.5, -1, 1]]) {
    if (!inside(U + du, V + dv, kind ? .8 : 1.8)) continue;
    if (kind === 0) put(p, U + du, V + dv, (detail, y) => {
      for (const v of [-1.7, 1.7]) for (const s of [-1, 1]) quad([s * .9, y, v - .05], [s * .9, y, v + .05], [0, y + 2.3, v + .05], [0, y + 2.3, v - .05], B); box(0, y + 2.25, 0, .1, .1, 3.5, A);
      if (detail) for (const v of [-.8, .8]) { for (const t of [-.2, .2]) box(0, y + .5, v + t, .025, 1.76, .025, 0x6b6f70); box(0, y + .46, v, .2, .05, .5, 0x2f3336) }
    }, [.5, 3.6]);
    else if (kind === 1) put(p, U + du, V + dv, (detail, y) => { cylinder(0, 0, y, .13, .42, 0x4a4f50, 6); box(0, y + .42, 0, .9, .36, .22, A); box(.38, y + .72, 0, .22, .4, .2, B); if (detail) box(.3, y + .85, 0, .05, .05, .5, 0x33383a) }, [.9, .4]);
    else put(p, U + du, V + dv, (detail, y) => { box(0, y, 0, .1, .5, .3, STEEL); quad([-1.3, y + .72, -.13], [-1.3, y + .72, .13], [1.3, y + .36, .13], [1.3, y + .36, -.13], B); if (detail) for (const s of [-1.1, 1.1]) box(s, y + .5 - s * .14, 0, .05, .3, .4, A) }, [2.4, .3])
  }
}
function low(p) {
  // Painted palings round a small playground, open at one corner.
  const q = outline(p), plan = [];
  for (let i = 0; i < q.length; i += 2) {
    const a = [q[i], q[i + 1]], b = [q[(i + 2) % q.length], q[(i + 3) % q.length]], L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(L / 2.4)); if (L < 1) continue;
    for (let k = i ? 0 : 1; k < n; k++) {
      const s = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], e = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], m = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2];
      if ([s, e, m].some(t => roadGap(...t) < .8 || wayGap(...t) < .8 || blockedAt(...t, .2))) continue;
      plan.push([...s, ...e]);
      site(...m, detail => { const y = elevation(...m), r = Math.atan2(e[1] - s[1], e[0] - s[0]), d = L / n; for (const h of [.22, .78]) box(m[0], y + h, m[1], d, .07, .05, 0xa9743f, r); if (detail) for (let j = 0; j < 9; j++) { const t = (j + .5) / 9; box(s[0] + (e[0] - s[0]) * t, y + .04, s[1] + (e[1] - s[1]) * t, .11, .9, .03, BRIGHT[(j + k + i) % 4], r) } })
    }
  }
  return plan
}
for (const p of items) {
  const { L, W, kind, play, edge } = p, l = L / 2, w = W / 2;
  if (kind === 'eleven' || kind === 'seven') {
    const f = kind === 'eleven' ? [3.66, 2.44] : [3, 2];
    for (const s of [-1, 1]) if (roadGap(...at(p, s * (l - 2.4), 0)) > .5) put(p, s * (l - 2.4), 0, (d, y) => goal(s, ...f, y, d), [.3, 2 * f[0]]);
    // Dugouts by the halfway line.
    if (L > 74) for (const s of [-1, 1]) if (!blockedAt(...at(p, s * 9, -w - 1.6), 2)) put(p, s * 9, -w - 1.6, (d, y) => { box(0, y, -.7, 5, 2, .08, 0x9dbcbf); box(0, y + 2, -.1, 5.2, .1, 1.4, 0x2f6a80); if (d) box(0, y + .4, -.3, 4.6, .08, .4, 0xd8a53c); for (const e of [-2.5, 2.5]) box(e, y, -.1, .08, 2, 1.3, 0x9dbcbf) }, [5, 1.4]);
    for (const u of [-.52, .52]) for (const v of [-1, 1]) mast(...at(p, u * l, v * (w + SIZE[kind] - .9)), kind === 'eleven' ? 15 : 10, p.a);
    fences.push(...fence(p, SIZE[kind], play === 'sand' ? 1.3 : kind === 'eleven' ? 1.15 : 3, kind === 'eleven' ? 0 : .3, 0xd6d8d2))
  } else if (kind === 'tennis' || kind === 'padel') {
    const k = kind === 'padel' ? w : 6.2;
    put(p, 0, 0, (d, y) => { for (const v of [-k, k]) cylinder(0, v, y - .1, .05, 1.15, 0x2f3c3a, 5); hub.front([0, y + .06, -k], [0, y + .06, k], [0, y + .95, k], [0, y + .95, -k], 64, k * 3, 2, .6); quad([0, y + .9, -k], [0, y + .9, k], [0, y + .97, k], [0, y + .97, -k], WHITE) });
    later.push(() => solidBox(p.x, p.z, .2, 2 * k, p.a, 'wall'));
    fences.push(...fence(p, SIZE[kind], 3, .15, kind === 'padel' ? 0x33506e : 0x4d6a5a));
    // Glass at the ends of a padel court.
    if (kind === 'padel') for (const s of [-1, 1]) put(p, s * (l - .12), 0, (d, y) => { for (let i = 0; i < 5; i++) { const v = -w + W * (i + .5) / 5; box(0, y + .05, v, .03, .06, W / 5, 0xdfe8e6); box(0, y + 2.9, v, .05, .08, W / 5, 0x33506e); box(0, y, v - W / 10, .05, 3, .05, 0x33506e) } });
    for (const s of [-1, 1]) mast(...at(p, s * l * .5, s * (w + .8)), 6.5, p.a)
  } else if (kind === 'tennis2') {
    for (const [u, k] of [[-10, 5.9], [3.6, 5.9], [13.6, 3.2]]) put(p, u, 0, (d, y) => { hub.front([-k, y + .06, 0], [k, y + .06, 0], [k, y + .95, 0], [-k, y + .95, 0], 64, k * 3, 2, .6); quad([-k, y + .9, 0], [k, y + .9, 0], [k, y + .97, 0], [-k, y + .97, 0], WHITE); for (const e of [-k, k]) cylinder(e, 0, y - .1, .05, 1.15, 0x2f3c3a, 5) }, [2 * k, .2]);
    fences.push(...fence(p, .6, 3, .15, 0x4d6a5a))
  } else if (kind === 'court' || kind === 'basket') {
    for (const s of [-1, 1]) {
      if (kind === 'court') put(p, s * (l - 1), 0, (d, y) => goal(s, 1.5, 2, y, d), [.3, 3.1]);
      if (kind === 'basket' || W < 24) put(p, s * (l - .7), 0, (d, y) => hoop(s, y, d), kind === 'basket' ? [.4, .4] : null)
    }
    // Painted public courts are fenced; bare school yards are not.
    if (lively(play) || lively(edge)) { fences.push(...fence(p, 1, 2.9, .3, STEEL)); for (const s of [-1, 1]) mast(...at(p, s * l * .55, s * (w + 1.9)), 7.5, p.a) }
  } else if (kind === 'play') { toys(p); fences.push(...low(p)) }
  else if (kind === 'pool') {
    // Umbrellas of straw and loungers on the lawn, clear of the water.
    const n = L > 9 ? 9 : 0, ring = outline(p);
    for (let i = 0; i < n; i++) {
      const t = (i + luck(i, p.x) * .5) / n * 2 * PI, u = cos(t) * (l + 5.2), v = sin(t) * (w + 5.2), [x, z] = at(p, u, v);
      if (insideRing(x, z, ring) || roadGap(x, z) < 2.5 || wayGap(x, z) < 1.5 || blockedAt(x, z, 1.4) || abs(elevation(x, z) - elevation(p.x, p.z)) > 1.6 || courtAt(x, z, 2)) continue;
      later.push(() => solidCircle(x, z, .15, 'post'));
      site(x, z, d => { const y = elevation(x, z), m = d ? 9 : 5; cylinder(x, z, y, .05, 2.3, 0x7a5c3c, 5); for (let k = 0; k < m; k++) { const e = k * 2 * PI / m, g = (k + 1) * 2 * PI / m; tri([x + cos(e) * 1.4, y + 2, z + sin(e) * 1.4], [x + cos(g) * 1.4, y + 2, z + sin(g) * 1.4], [x, y + 2.75, z], 0x9c8460, .8 + .2 * sin(e)) } if (d) for (const s of [-.9, .9]) { box(x + s, y + .3, z + .3, .62, .08, 1.9, 0xe8e6de); box(x + s, y, z + .3, .5, .3, 1.5, 0xb9bdbb) } })
    }
    if (L > 9) for (const s of [-1, 1]) put(p, s * l * .7, p.ring ? 0 : w, (d, y) => { if (d && !p.ring) for (const e of [-.25, .25]) { box(e, y, .1, .05, .9, .05, 0xc9ced0); box(e, y + .86, -.15, .05, .05, .5, 0xc9ced0) } })
  } else if (kind === 'skate') {
    const ramp = (u, v, L2, W2, h) => put(p, u, v, (d, y) => { const a = L2 / 2, b = W2 / 2, k = 0x9fb3c4; quad([-a, y, -b], [-a, y, b], [0, y + h, b], [0, y + h, -b], k, 1.05); quad([a, y, b], [a, y, -b], [0, y + h, -b], [0, y + h, b], k, .9); for (const t of [-b, b]) tri([-a, y, t], [a, y, t], [0, y + h, t], 0xa9a69b, .8); box(0, y + h - .02, 0, .08, .06, W2, 0x6f7678) }, [L2 * .7, W2]);
    for (const [u, v, a, b, h] of [[8, -9, 5, 6, 1.1], [9, 1, 4, 7, .8], [8, 11, 5, 5, 1.2], [-3, 6, 6, 2, .5]]) if (insideRing(...at(p, u, v), outline(p))) ramp(u, v, a, b, h);
    if (insideRing(...at(p, -6, 1), outline(p))) put(p, -6, 1, (d, y) => { box(0, y + .45, 0, 6, .07, .07, 0x6f7678); for (const s of [-2.8, 0, 2.8]) box(s, y, 0, .06, .46, .06, 0x6f7678) }, [6, .2])
  } else if (kind === 'boules') for (const v of [-w - .1, w + .1]) put(p, 0, v, (d, y) => box(0, y - .05, 0, L, .2, .14, 0x7d5f3e))
}
for (const q of fences) localObstacle(q, 'wall');
for (const f of later) f();

// Nothing else is set down on them.
const others = hub.keepClear;
hub.keepClear = (x, z) => !!courtAt(x, z, .8) || !!others?.(x, z);
hub.courtAt = courtAt;

export { courtAt, items };
