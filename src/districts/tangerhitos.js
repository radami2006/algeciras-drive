import { elevation } from '../core/terrain.js';
import { PI, cos, floor, hypot, max, min, nearest, routes, sin } from '../core/network.js';
import { hub } from '../core/hub.js';
import { insideBuilding, solidBox, solidCircle } from '../core/roam.js';
import { crown } from '../scene/shadetrees.js';
import { palm } from '../scene/vegetation.js';
import { add, blob, cylinder, quad, tri } from '../scene/world.js';
import { pave, roadGap } from './tangersuelo.js';
import { board, clear, frame, glazing, hall, lattice, lettering, painted, panel, site, slab, wallAt } from './tangerkit.js';

// Single buildings of the new town of Tangier: the cathedral, the great
// mosques, Saint Andrew's, the main post office and the towers of the old
// station; and the red and white kerbs, chequered pavements and clipped laurels
// of the boulevard. Outlines: OpenStreetMap (© its contributors, ODbL). Fronts
// compared by eye with the spherical photographs of the regional tourist board
// and of visitors in Google Maps; heights and unseen sides are approximate.
const rnd = (a, b = 0) => { const s = sin(a * 17.731 + b * 43.117) * 43758.5453; return s - floor(s) };
const fill = (c, x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
const at = (x, z, r = 1) => clear((a, b, p) => hypot(p[0] - x, p[1] - z) < r)[0]?.[1];
const ground = p => max(...p.map((v, i) => i % 2 ? -99 : elevation(v, p[i + 1])));
const WHITE = 0xf4f3ee, TILE = 0x2c7a5a;

// ---- the cathedral ----
// Tall white nave with close ribs; a great pointed recess fills the front.
const RIBS = painted(c => { fill(c, 0, 0, 256, 256, '#f0eee7'); for (let x = 0; x < 256; x += 32) { fill(c, x, 0, 5, 256, '#ffffff'); fill(c, x + 5, 0, 4, 256, '#c9c6bc') } for (const x of [82, 210]) for (const y of [70, 128]) { fill(c, x, y, 9, 44, '#3f5a72'); fill(c, x + 3, y, 2, 44, '#c9b36a') } fill(c, 0, 240, 256, 16, '#cfcabd') });
{
  const p = at(821.9, 16427.7);
  if (p) {
    const y = ground(p) - .5, A = [799, 16438.1], B = [821.9, 16427.7], C = [841.9, 16466.6], H = 16, RIDGE = 24;
    // The nave from its three square corners; the porch and vestry stay low.
    const l = hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], v = [-u[1], u[0]], L = (C[0] - B[0]) * v[0] + (C[1] - B[1]) * v[1];
    const P = (a, o, h) => [A[0] + u[0] * a + v[0] * o, y + h, A[1] + u[1] * a + v[1] * o], from = 2.5, to = l - 2.5;
    hall(p, y, 6.2, { uv: RIBS, bay: 8, storey: 6, over: .2, crown: .5, pier: 0, wall: WHITE, roof: 0xd8d5ca, glow: .05, reach: 3000 });
    for (const a of [from, to]) for (let k = 0; k < 5; k++) panel(RIBS, P(a, L * k / 5, 5), P(a, L * (k + 1) / 5, 5), P(a, L * (k + 1) / 5, H), P(a, L * k / 5, H), 7000, .1);
    for (const [a, b, k] of [[from - .5, l / 2, .95], [l / 2, to + .5, 1.1]]) { const h0 = a < l / 2 - 1 ? H : RIDGE, h1 = a < l / 2 - 1 ? RIDGE : H; quad(P(a, -.3, h0), P(b, -.3, h1), P(b, L + .3, h1), P(a, L + .3, h0), 0xb9b4a8, k) }
    for (const o of [0, L]) {
      quad(P(from, o, 5), P(to, o, 5), P(to, o, H), P(from, o, H), WHITE); tri(P(from, o, H), P(to, o, H), P(l / 2, o, RIDGE), WHITE);
      const e = o ? .06 : -.06, W = 5.2, S = 12.5, pts = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([l / 2 - W * (1 - t ** 1.7), S + 8 * t ** .8]) }
      for (let k = 8; k--;) pts.push([l - pts[k][0], pts[k][1]]);
      // A pale blue glass behind white tracery.
      quad(P(l / 2 - W, o + e, 5), P(l / 2 + W, o + e, 5), P(l / 2 + W, o + e, S), P(l / 2 - W, o + e, S), 0x5d7f95);
      for (let k = 1; k < pts.length; k++) tri(P(l / 2, o + e, S), P(pts[k - 1][0], o + e, pts[k - 1][1]), P(pts[k][0], o + e, pts[k][1]), 0x5d7f95);
      for (const a of [-3.5, -1.2, 1.2, 3.5]) quad(P(l / 2 + a - .22, o + 2 * e, 5), P(l / 2 + a + .22, o + 2 * e, 5), P(l / 2 + a + .22, o + 2 * e, S + 7 - Math.abs(a) * 1.1), P(l / 2 + a - .22, o + 2 * e, S + 7 - Math.abs(a) * 1.1), WHITE)
    }
    // Slender bell tower: lattice of louvres under a brown spire.
    const tx = 832.3, tz = 16480, prism = (r, h0, h1, k, uv) => { const q = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([i, j]) => [tx + i * u[0] + j * v[0], tz + i * u[1] + j * v[1]]); for (let i = 0; i < 4; i++) { const E = q[i], F = q[(i + 1) % 4], G = [[E[0], y + h0, E[1]], [F[0], y + h0, F[1]], [F[0], y + h1, F[1]], [E[0], y + h1, E[1]]]; if (uv) panel(uv, ...G, 7000, .1); else quad(...G, k, [.9, 1, .95, .82][i]) } quad(...q.map(e => [e[0], y + h1, e[1]]), WHITE, 1.05); return q };
    const LOUVRE = painted(c => { fill(c, 0, 0, 256, 256, '#f0eee7'); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) fill(c, 22 + i * 37, 10 + j * 27, 25, 19, '#4d5a62') });
    prism(2.7, 0, 19, WHITE); prism(2.7, 19, 29, WHITE, LOUVRE); prism(2.95, 29, 29.6, WHITE);
    { const q = prism(2.5, 29.6, 29.8, WHITE); for (let i = 0; i < 4; i++) { const E = q[i], F = q[(i + 1) % 4]; tri([E[0], y + 29.8, E[1]], [F[0], y + 29.8, F[1]], [tx, y + 41, tz], 0x7a5a44, [.85, 1.05, 1, .8][i]) } }
    solidBox(tx, tz, 5.4, 5.4, Math.atan2(u[1], u[0]));
    const top = P(l / 2, .6, RIDGE); slab((a, h, o) => [top[0] + u[0] * a + v[0] * o, top[1] + h, top[2] + u[1] * a + v[1] * o], -.12, .12, 0, 3.4, -.12, .12, 0x8d8a80); slab((a, h, o) => [top[0] + u[0] * a + v[0] * o, top[1] + h, top[2] + u[1] * a + v[1] * o], -.9, .9, 2.1, 2.35, -.12, .12, 0x8d8a80)
  }
}

// ---- the great mosques ----
const BAYS = painted(c => {
  fill(c, 0, 0, 256, 256, '#efe4cb'); fill(c, 0, 0, 256, 26, '#d9c49a'); for (let x = 6; x < 256; x += 25) { c.fillStyle = '#3b8a68'; c.save(); c.translate(x + 8, 13); c.rotate(PI / 4); c.fillRect(-6, -6, 12, 12); c.restore() }
  c.beginPath(); c.moveTo(62, 256); c.lineTo(62, 128); c.arc(128, 116, 72, PI - .3, .3); c.lineTo(194, 256); c.closePath(); c.fillStyle = '#d3bb8d'; c.fill();
  c.beginPath(); c.moveTo(74, 256); c.lineTo(74, 128); c.arc(128, 118, 59, PI - .32, .32); c.lineTo(182, 256); c.closePath(); c.fillStyle = '#4a3a2b'; c.fill();
  for (let x = 80; x < 180; x += 13) fill(c, x, 66, 2, 190, '#7c6140'); fill(c, 74, 170, 108, 5, '#7c6140')
});
// Prayer hall under parallel roofs of green tile, as in the old mosques.
function naves(p, y, h, k = 8.5, inset = 1) {
  const n = p.length / 2; let u = [1, 0], best = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p[2 * j] - p[2 * i], b = p[2 * j + 1] - p[2 * i + 1], d = hypot(a, b); if (d > best) { best = d; u = [a / d, b / d] } }
  const v = [-u[1], u[0]]; let lo = 1e9, hi = -1e9;
  for (let i = 0; i < n; i++) { const o = p[2 * i] * v[0] + p[2 * i + 1] * v[1]; lo = min(lo, o); hi = max(hi, o) }
  const m = max(1, Math.round((hi - lo - 2 * inset) / k)), w = (hi - lo - 2 * inset) / m;
  // Stretch of the line at o along u that lies inside the outline.
  const run = o => { const t = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p[2 * i] * v[0] + p[2 * i + 1] * v[1] - o, b = p[2 * j] * v[0] + p[2 * j + 1] * v[1] - o; if (a * b < 0) { const f = a / (a - b); t.push((p[2 * i] + (p[2 * j] - p[2 * i]) * f) * u[0] + (p[2 * i + 1] + (p[2 * j + 1] - p[2 * i + 1]) * f) * u[1]) } } t.sort((a, b) => a - b); return t };
  for (let q = 0; q < m; q++) {
    const a = lo + inset + q * w, b = a + w, A = run(a + .1), B = run(b - .1), M = run((a + b) / 2);
    for (let s = 0; s + 1 < M.length; s += 2) {
      const s0 = max(M[s], A[s] ?? -1e9, B[s] ?? -1e9) + inset, s1 = min(M[s + 1], A[s + 1] ?? 1e9, B[s + 1] ?? 1e9) - inset, P = (t, o, H) => [u[0] * t + v[0] * o, y + H, u[1] * t + v[1] * o], g = h + .7, r = g + w * .3;
      if (s1 - s0 < 4) continue;
      quad(P(s0, a, g), P(s1, a, g), P(s1, (a + b) / 2, r), P(s0, (a + b) / 2, r), TILE, 1.05); quad(P(s0, b, g), P(s1, b, g), P(s1, (a + b) / 2, r), P(s0, (a + b) / 2, r), TILE, .85);
      for (const e of [s0, s1]) tri(P(e, a, g), P(e, b, g), P(e, (a + b) / 2, r), WHITE, .92)
    }
  }
}
for (const [x, z, h, bay, wall] of [[682.2, 16562.4, 11, 7, 0xefe4cb], [1796.3, 15622.7, 7.5, 5.5, WHITE], [1573.3, 16038.6, 7, 5.5, WHITE]]) {
  const p = at(x, z);
  if (!p) continue;
  const y = ground(p) - .3;
  hall(p, y, h, { uv: BAYS, bay, storey: h, over: .3, crown: 1, pier: 0, wall, roof: 0xcfc6b2, glow: .12, reach: 4000 });
  naves(p, y, h, h > 9 ? 11 : 7.5)
}

// ---- Saint Andrew's ----
// Low stone nave under a tiled roof, among the cypresses of its graveyard.
{
  const p = at(1116.6, 16255.3);
  if (p) {
    const y = ground(p) - .4, h = 6.2, [ax, az, bx, bz, cx, cz, dx, dz] = p, mid = (a, b, c, d, H) => [(a + c) / 2, y + H, (b + d) / 2];
    hall(p, y, h, { uv: painted(c => { fill(c, 0, 0, 256, 256, '#d9cdb2'); for (let i = 0; i < 60; i++) fill(c, 256 * rnd(i, 1), 256 * rnd(i, 2), 26, 9, i % 2 ? '#cabc9c' : '#e4dac3'); c.beginPath(); c.moveTo(98, 200); c.lineTo(98, 100); c.quadraticCurveTo(102, 66, 128, 48); c.quadraticCurveTo(154, 66, 158, 100); c.lineTo(158, 200); c.closePath(); c.fillStyle = '#f0e8d4'; c.fill(); c.beginPath(); c.moveTo(106, 194); c.lineTo(106, 102); c.quadraticCurveTo(110, 74, 128, 60); c.quadraticCurveTo(146, 74, 150, 102); c.lineTo(150, 194); c.closePath(); c.fillStyle = '#33424a'; c.fill(); fill(c, 126, 62, 4, 132, '#f0e8d4') }), bay: 4.4, over: .3, crown: .5, pier: .5, wall: 0xd9cdb2, roof: 0x9c8b70, glow: .1, reach: 1500 });
    const E = mid(ax, az, bx, bz, h + 5.6), W = mid(cx, cz, dx, dz, h + 5.6), c = (x, z) => [x, y + h + .7, z];
    if (hypot(ax - bx, az - bz) < hypot(bx - cx, bz - cz)) { quad(c(bx, bz), c(cx, cz), W, E, 0xa4583c, 1.05); quad(c(dx, dz), c(ax, az), E, W, 0xa4583c, .85); tri(c(ax, az), c(bx, bz), E, 0xd9cdb2); tri(c(cx, cz), c(dx, dz), W, 0xd9cdb2, .9) }
    else { const N = mid(bx, bz, cx, cz, h + 5.6), S = mid(dx, dz, ax, az, h + 5.6); quad(c(ax, az), c(bx, bz), N, S, 0xa4583c, 1.05); quad(c(cx, cz), c(dx, dz), S, N, 0xa4583c, .85); tri(c(bx, bz), c(cx, cz), N, 0xd9cdb2); tri(c(dx, dz), c(ax, az), S, 0xd9cdb2, .9) }
  }
}

// ---- the main post office ----
{
  const p = at(1801.9, 16816);
  if (p) hall(p, ground(p) - .6, 13.5, { uv: glazing('#6f8792', '#33454f', '#f3f1ea'), bay: 5.6, storey: 4.2, over: .4, crown: 1.8, pier: 1.3, base: 1, wall: 0xf3f1ea, roof: 0xd4d1c8, glow: .3, reach: 2500 })
}
{
  // The hotel on the bend of the boulevard, with a red band over its door.
  const w = wallAt(1655, 16692, -.25, -1, 30);
  if (w) board(lettering('HOTEL ALHAMBRA', '★ ★ ★', '#a8352f', '#fff6e6', '#fff6e6', '800', 'Verdana, sans-serif'), w, elevation(w.x + w.nx, w.z + w.nz), min(8, w.left + w.right), 3.6, 0, .25, 700, .5, 1.9)
}

// ---- the towers of the old station ----
// Two square white towers with a lattice belvedere under a wide flat hat.
{
  const LACE = lattice('#f6f3ea', '#54707c'), S = 4.6;
  for (const [x, z] of [[3664.5, 17570.5], [3690, 17567]]) {
    const y = elevation(x, z) - .5, a = -.53, u = cos(a), v = sin(a);
    const box4 = (s, h0, h1, k, uv) => { const q = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([i, j]) => [x + i * u - j * v, z + i * v + j * u]); for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4], l = [.9, 1, .95, .82][i]; quad([A[0], y + h0, A[1]], [B[0], y + h0, B[1]], [B[0], y + h1, B[1]], [A[0], y + h1, A[1]], k, l); if (uv) { const g = e => [x + (e[0] - x) * 1.02, z + (e[1] - z) * 1.02], C = g(A), D = g(B); panel(uv, [D[0], y + h0, D[1]], [C[0], y + h0, C[1]], [C[0], y + h1, C[1]], [D[0], y + h1, D[1]], 5000, .5) } } quad(...q.map(e => [e[0], y + h1, e[1]]), k, 1.1); quad(...q.map(e => [e[0], y + h0, e[1]]), k, .6) };
    box4(S / 2, -2, 17.5, 0xf6f3ea); box4(S / 2 + .3, 17.5, 18, 0xe6dfcd); box4(S / 2 - .25, 18, 21.6, 0xf6f3ea, LACE); box4(S / 2 + 1.5, 21.6, 22.2, 0xf6f3ea);
    solidBox(x, z, S, S, a)
  }
}

// ---- kerbs, pavements and laurels of the centre ----
// Every kerb of the town is painted red and white, a metre and a half each,
// but for those of the seafront.
{
  // Distance to the asphalt as painted, which is narrower than on the map.
  const edge = (x, z, list) => {
    const r = nearest(x, z);
    let best = r ? r.dist - hub.roadWidth(r.s) / 2 : 99;
    // Where streets meet, the nearest axis is not always the widest one.
    if (list) for (const s of list) { const t = max(0, min(1, ((x - s.x) * (s.X - s.x) + (z - s.z) * (s.Z - s.z)) / (s.d * s.d || 1))); best = min(best, hypot(x - s.x - (s.X - s.x) * t, z - s.z - (s.Z - s.z) * t) - hub.roadWidth(s) / 2) }
    return best
  };
  const inTown = (x, z) => x > 560 && x < 4200 && z > 16130 && z < 17760;
  const cells = new Map(), PAVED = /Pasteur|Mohamm?ed V$|Libert|Mexique|Belgique|Hollande|Fès/i, treeAt = [];
  for (const r of routes) {
    if (r.structure || r.w < 6 || !r.parts.length || !inTown(r.parts[0].x, r.parts[0].z)) continue;
    const paved = PAVED.test(r.parts[0].name || r.name || '');
    // Along the beach the kerbs are bare stone.
    const grey = /Mohamm?ed VI/i.test(r.parts[0].name || r.name || '');
    let tree = 9;
    for (const s of r.parts) {
      const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, half = hub.roadWidth(s) / 2, others = hub.nearbyStreets(s);
      for (const side of [-1, 1]) for (let t = 0; t < s.d; t += 9) {
        const e = min(s.d, t + 9), P = (l, o) => [s.x + u * l - v * side * (half + o), s.z + v * l + u * side * (half + o)], n = max(1, Math.round((e - t) / 1.5)), open = [];
        for (let k = 0; k < n; k++) { const m = P(t + (k + .5) * (e - t) / n, .2); open.push(edge(...m, others) > .08) }
        if (!open.some(Boolean)) continue;
        const m = P((t + e) / 2, .2);
        site(...m, detail => {
          if (!detail) return;
          for (let k = 0; k < n; k++) {
            if (!open[k]) continue;
            const a = t + k * (e - t) / n, b = t + (k + 1) * (e - t) / n, A = P(a, .02), B = P(b, .02), C = P(b, .27), D = P(a, .27), h = (q, o) => [q[0], elevation(...q) + o, q[1]], c = (floor((s.start + a) / 1.5) & 1) ? grey ? 0xb9b6ad : 0xb5382f : grey ? 0xc4c1b8 : 0xf0ede4;
            quad(h(A, 0), h(B, 0), h(B, .17), h(A, .17), c, .85); quad(h(A, .17), h(B, .17), h(C, .175), h(D, .175), c, 1.05)
          }
        });
        if (!paved) continue;
        // Dark squares with pale joints as wide as a hand.
        for (let l = t; l < e - .5; l += 1.1) for (let q = 0; q < 4; q++) {
          const a = P(l + .55, .9 + q * 1.1);
          if (edge(...a) < .4 || insideBuilding(a[0], a[1], elevation(...a) + 1)) break;
          const id = floor(a[0] / 120) + ',' + floor(a[1] / 120);
          if (!cells.has(id)) cells.set(id, [new Path2D(), new Path2D()]);
          const path = cells.get(id)[(floor((s.start + l) / 1.1) + q) % 2]; [P(l + .06, .4 + q * 1.1), P(l + 1.04, .4 + q * 1.1), P(l + 1.04, 1.38 + q * 1.1), P(l + .06, 1.38 + q * 1.1)].forEach((z, i) => i ? path.lineTo(...z) : path.moveTo(...z)); path.closePath()
        }
        if (/Mohamm?ed V$/i.test(s.name || r.name || '') && r.parts[0].z > 16700 && r.parts[0].z < 17200 && (tree -= e - t) < 0) { tree = 9; const q = P((t + e) / 2, 1.5); if (edge(...q) > 1.2 && !insideBuilding(q[0], q[1], elevation(...q) + 2) && !treeAt.some(o => hypot(o[0] - q[0], o[1] - q[1]) < 7)) treeAt.push(q) }
      }
    }
  }
  // The street lays its own pavement over the zones, so these come after it.
  const streets = hub.paintStreets;
  hub.paintStreets = (c, tile, x, z, detail) => {
    streets(c, tile, x, z, detail);
    const cell = cells.get(floor(x / 120 + .01) + ',' + floor(z / 120 + .01));
    if (cell) for (const [k, tone] of ['#d8d2c4', '#5b5852'].entries()) { c.fillStyle = tone; c.fill(cell[k]) }
  };
  // Indian laurels clipped flat over the pavement.
  for (const [x, z] of treeAt) { add(x, z, detail => crown(x, z, 2.5, 4.6, { leaf: 1, tint: .85, clear: .5, detail })); solidCircle(x, z, .25) }
}

// ---- place de France and place des Nations ----
{
  // Round fountain with a low bed of flowers and a painted kerb, inside the
  // roundabout of the map (OpenStreetMap, way 1465195535).
  const [x, z] = [1291.4, 16548.1], y = elevation(x, z), R = 5.75, N = 24;
  const ring = (r, h, r2, h2, k, light = 1) => { for (let i = 0; i < N; i++) { const a = i * 2 * PI / N, b = a + 2 * PI / N; quad([x + r * cos(a), y + h, z + r * sin(a)], [x + r * cos(b), y + h, z + r * sin(b)], [x + r2 * cos(b), y + h2, z + r2 * sin(b)], [x + r2 * cos(a), y + h2, z + r2 * sin(a)], typeof k === 'function' ? k(i) : k, light) } };
  site(x, z, detail => {
    const paint = i => i % 2 ? 0xb5382f : 0xf0ede4;
    ring(R, -.5, R, .22, paint, .88); ring(R, .22, R - .35, .22, paint); ring(R - .35, .22, 5.2, .34, 0x6d5a44);
    ring(5.2, .1, 5.2, .75, 0xd9d2c1, .9); ring(5.2, .75, 4.75, .75, 0xe9e3d4, 1.05); ring(4.75, .75, 4.75, .4, 0x8fb6bd, .8); ring(4.75, .5, 1.2, .5, 0x5fa3b4); ring(1.2, .5, 1.2, 1.5, 0xe9e3d4, .9); ring(1.2, 1.5, 0, 1.5, 0x7fb9c6);
    ring(.25, 1.5, .1, 2.9, 0xeaf3f5, 1.1);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; quad([x + 4.3 * cos(a), y + .5, z + 4.3 * sin(a)], [x + 4.4 * cos(a), y + .5, z + 4.4 * sin(a)], [x + 2.6 * cos(a), y + 1.7, z + 2.6 * sin(a)], [x + 2.5 * cos(a), y + 1.7, z + 2.5 * sin(a)], 0xeaf3f5, 1.1) }
    if (detail) for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = 5.25 + .15 * rnd(i, 2); blob(x + r * cos(a), y + .5, z + r * sin(a), .3, .25, .3, i % 4 ? 0x5c7a3c : 0xb0533f, 5) }
  });
  solidCircle(x, z, 5.7);

  // The square of pale slabs by the boulevard, with a dark line round it, its
  // lawns and the bowls of flowers of its edge.
  for (const p of [[2055, 17010.6, 2087.2, 17024.8, 2084.5, 17031.6, 2088, 17033.2, 2077.2, 17058.9, 2037.6, 17040.4, 2048.4, 17015.3], [2110.8, 16890.2, 2140, 16900, 2122.3, 16944.7, 2137.6, 16950.4, 2130.9, 16972.2, 2120.2, 16970.4, 2104.1, 17008.4, 2053.3, 16986.2, 2077.9, 16927.3, 2091.1, 16932.7, 2104.2, 16904.9]]) pave(p, '#e2dccd');
  pave([2190.2, 16979.6, 2130.9, 16972.2, 2137.6, 16950.4, 2122.3, 16944.7, 2140, 16900, 2169, 16906.7, 2185.1, 16921.9], '#6f9a52'); pave([2066, 16928.8, 2075.5, 16932.9, 2067.2, 16952, 2057.5, 16948.1], '#6f9a52');
  for (const p of [[2040.7, 17041.7, 2041.8, 17050, 2049, 17058.2, 2059.8, 17062.2, 2068.4, 17060.6, 2073.5, 17057.2], [2076.7, 17037, 2081, 17039, 2075, 17052.8, 2070.8, 17050.7], [2047.9, 17024.7, 2052.2, 17026.5, 2046.4, 17040.3, 2042.2, 17038.5], [2072.3, 16971.8, 2076.6, 16973.4, 2070.2, 16989.1, 2065.8, 16987.1], [2101.4, 16984.5, 2105.9, 16986.5, 2099.5, 17001.9, 2095.1, 16999.8]]) pave(p, '#6f9a52');
  for (const [X, Z] of [[2074, 17048], [2076, 17044], [2078, 17040], [2045, 17036], [2047, 17032], [2049, 17028], [2069, 16985], [2071, 16980], [2073, 16975], [2098, 16998], [2100, 16993], [2102, 16988]]) { add(X, Z, () => palm(X, Z, 6 + 2 * rnd(X, Z))); solidCircle(X, Z, .28) }
  const bowl = (X, Z) => { const g = elevation(X, Z); site(X, Z, () => { cylinder(X, Z, g, .45, .2, 0x8a5b42, 8); for (let i = 0; i < 9; i++) { const a = i * 2 * PI / 9, b = a + 2 * PI / 9; quad([X + .5 * cos(a), g + .2, Z + .5 * sin(a)], [X + .5 * cos(b), g + .2, Z + .5 * sin(b)], [X + .95 * cos(b), g + .75, Z + .95 * sin(b)], [X + .95 * cos(a), g + .75, Z + .95 * sin(a)], 0x9a6549, .9) } blob(X, g + .8, Z, .85, .3, .85, 0x6b7f3c, 7); for (let i = 0; i < 6; i++) blob(X + .5 * cos(i), g + 1, Z + .5 * sin(i), .16, .12, .16, 0xc0563f, 4) }); solidCircle(X, Z, .9) };
  for (const [X, Z] of [[2059, 17014], [2061.4, 17015.1], [2063.8, 17016.2], [2075, 17021.1], [2079, 17022.8], [2058, 16986.8], [2063, 16989], [2084, 16998], [2089, 17000.2]]) if (roadGap(X, Z) > 1.2) bowl(X, Z);
  for (const [X, Z, a] of [[2056, 17014.5, .4], [2084, 17026.5, .4], [2055.5, 16984.5, .4], [2102, 17005, .4], [2042, 17038, .4]]) if (roadGap(X, Z) > .8) hub.tangerLamp(X, Z, a, 0x23282b)
}
