import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, areas, atan2, cos, floor, hypot, max, min, routes, sin, tangerRunway } from '../core/network.js';
import { insideBuilding, insideRing, solidBox, solidCircle } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { palm } from '../scene/vegetation.js';
import { T, add, blob, box, cover, cylinder, mesh, quad, scene, tri } from '../scene/world.js';
import { cityOutline } from '../scene/panorama.js';
import { yardFinish } from './puertovivo.js';
import { bare, pave, roadGap, town, wet } from './tangersuelo.js';
import { board, clear, cone, glazing, hall, lattice, lettering, near, publish, site, wallAt } from './tangerkit.js';

// The new town of Tangier and its edges: the Corniche and the beach, the
// Terrasse des Paresseux, the railway station and the airport. Footprints
// follow OpenStreetMap (© its contributors, ODbL); fronts are approximate.
//   https://www.onda.ma (Tanger Ibn Battouta)
//   https://www.oncf.ma (Tanger Ville, station of Al Boraq)
const rnd = (a, b = 0) => { const s = sin(a * 53.117 + b * 71.331) * 43758.5453; return s - floor(s) };
const pick = (r, list) => list[min(list.length - 1, floor(r * list.length))];
const squares = new Map(), square = (x, z) => floor(x / 130) * 8192 + floor(z / 130);
for (const [, p] of near) { const k = square(p[0], p[1]); squares.has(k) ? squares.get(k).push(p) : squares.set(k, [p]) }
const under = (x, z) => {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++)
    if (squares.get(square(x + i * 130, z + j * 130))?.some(p => Math.abs(p[0] - x) < 130 && Math.abs(p[1] - z) < 130 && insideRing(x, z, p))) return true;
  return false
};

// ---- the old city from afar ----
// The far volumes hold one house for every forty metres; here every house of
// the medina and the centre is needed, or its hill looks bare from the sea.
if (!lite) {
  const drawn = new Set(), A = cityOutline.geometry.attributes.anchor.array, id = p => Math.round(p[0] * 10) + '_' + Math.round(p[1] * 10);
  for (let i = 0; i < A.length; i += 32) drawn.add(id([A[i], A[i + 1]]));
  const points = [], anchors = [], index = [];
  for (const [h, p] of near) {
    if (p[0] < 560 || p[0] > (low ? 1760 : 3000) || p[1] < 15450 || p[1] > (low ? 16500 : 17800) || drawn.has(id(p))) continue;
    let dx = 0, dz = 1, longest = 0, l = Infinity, r = -Infinity, n = Infinity, f = -Infinity;
    for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length, a = p[j] - p[i], b = p[j + 1] - p[i + 1], d = hypot(a, b); if (d > longest) { dx = a / d; dz = b / d; longest = d } }
    for (let i = 0; i < p.length; i += 2) { const u = p[i] * dx + p[i + 1] * dz, v = p[i + 1] * dx - p[i] * dz; l = min(l, u); r = max(r, u); n = min(n, v); f = max(f, v) }
    if ((r - l) * (f - n) < 24) continue;
    const o = points.length / 3, base = elevation(p[0], p[1]), tint = .6 * rnd(p[0], p[1]);
    for (const y of [-6, h]) for (const [u, v] of [[l, n], [r, n], [r, f], [l, f]]) { points.push(u * dx - v * dz, base + y, u * dz + v * dx); anchors.push(p[0], p[1], tint, base) }
    for (let j = 0; j < 4; j++) { const a = o + j, b = o + (j + 1) % 4; index.push(a, b, b + 4, a, b + 4, a + 4) }
    index.push(o + 4, o + 5, o + 6, o + 4, o + 6, o + 7)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('anchor', new T.Float32BufferAttribute(anchors, 4));
  g.setIndex(index);
  g.computeBoundingSphere();
  const m = new T.Mesh(g, [].concat(cityOutline.material)[0]);
  m.layers.mask = cityOutline.layers.mask; m.renderOrder = cityOutline.renderOrder;
  scene.add(m)
}

// ---- the Corniche ----
// The promenade follows the inland edge of the sand.
const SHORE = [
  [2235, 16640, 2544, 16838, 2756, 16937, 2931, 17009, 3056, 17028],
  [3106, 17066, 3216, 17066, 3271, 17069, 3377, 17095, 3416, 17099, 3557, 17087],
  [3575, 17079, 3789, 17069, 3890, 17061, 3976, 17041, 4017, 17025, 4080, 17038, 4129, 17015, 4257, 16962, 4556, 16821, 4900, 16634]
];
const walk = new Path2D(), band = new Path2D(), lawn = new Path2D();
const strip = (path, p, a, b, l) => { const q = [p(0, a), p(l, a), p(l, b), p(0, b)]; q.forEach((e, i) => i ? path.lineTo(...e) : path.moveTo(...e)); path.closePath() };
for (const line of SHORE) {
  let lamp = 6, tree = 3, seat = 9;
  for (let i = 2; i < line.length; i += 2) {
    const [x, z, X, Z] = line.slice(i - 2, i + 2), L = hypot(X - x, Z - z), u = (X - x) / L, v = (Z - z) / L, n = Math.round(L / 5), l = L / n, a = atan2(v, u);
    for (let k = 0; k < n; k++) {
      const ox = x + u * k * l, oz = z + v * k * l, p = (t, o) => [ox + u * t - v * o, oz + v * t + u * o];
      let w = 0;
      while (w < 82) { const q = p(l / 2, w + 1); if (roadGap(...q) < 1.2 || under(...q)) break; w++ }
      if (w < 4) continue;
      const W = min(w, 11);
      strip(walk, p, 0, W, l + .3);
      for (const o of [.9, W - 1.2]) if (W > 6) strip(band, p, o, o + .6, l + .3);
      if (k % 2 && W > 8) { const c = p(l / 2, W / 2); band.moveTo(c[0] + 1.7, c[1]); band.arc(...c, 1.7, 0, 7); band.closePath() }
      if (w > 15) strip(lawn, p, 12.5, min(w - 1, 28), l + .3);
      // Where the ground is wide, a second walk runs between two lawns.
      if (w > 34) { strip(walk, p, 28, 36, l + .3); strip(band, p, 28.9, 29.5, l + .3) }
      if (w > 42) strip(lawn, p, 36, min(w - 1, 62), l + .3);
      if (w > 64) strip(walk, p, 62, w - .5, l + .3);
      // Low white wall over the sand, with a way down every sixty metres.
      const m = p(l / 2, .2), y = elevation(...m);
      if (k % 12 !== 5) {
        site(...m, () => { const [A, B] = [p(0, .2), p(l, .2)], g = elevation(...A), G = elevation(...B); for (const s of [-.2, .2]) quad([A[0] - v * s, g - .8, A[1] + u * s], [B[0] - v * s, G - .8, B[1] + u * s], [B[0] - v * s, G + .55, B[1] + u * s], [A[0] - v * s, g + .55, A[1] + u * s], 0xf4f1e8, s < 0 ? .95 : .82); quad([A[0] + v * .28, g + .55, A[1] - u * .28], [B[0] + v * .28, G + .55, B[1] - u * .28], [B[0] - v * .28, G + .6, B[1] + u * .28], [A[0] - v * .28, g + .6, A[1] + u * .28], 0xffffff, 1.08) });
        solidBox(...m, l, .45, a, 'guardrail')
      }
      lamp -= l; tree -= l; seat -= l;
      if (lamp <= 0) { lamp = 32; const q = p(l / 2, 2.6); hub.tangerLamp(...q, a + PI / 2) }
      if (tree <= 0 && w > 9) {
        tree = 13;
        for (const o of w > 18 ? [min(w - 3, 15), 25, 47, 58] : [W - 2.4]) { const q = p(l / 2, o), h = 9 + 3 * rnd(q[0], k); if (o > 20 && w < o + 3) continue; add(...q, () => palm(...q, h)); solidCircle(...q, .3) }
      }
      if (seat <= 0) {
        seat = 21;
        const q = p(l / 2, W - 3.4), g = elevation(...q);
        site(...q, detail => { box(q[0], g + .38, q[1], 2, .1, .55, 0x2f7f8f, a); if (detail) for (const s of [-.75, .75]) box(q[0] + s * u, g - .1, q[1] + s * v, .14, .5, .5, 0xf0eee6, a) });
        solidBox(...q, 2, .6, a, 'guardrail')
      }
    }
  }
}
const COAST = [2200, 16600, 4950, 17150];
for (const p of SHORE) for (let i = 2; i < p.length; i += 2) { const [x, z, X, Z] = p.slice(i - 2, i + 2), l = hypot(X - x, Z - z), u = -(Z - z) / l * 64, v = (X - x) / l * 64, r = [x, z, X, Z, X + u, Z + v, x + u, z + v], xs = [x, X, X + u, x + u], zs = [z, Z, Z + v, z + v]; bare.push([min(...xs), min(...zs), max(...xs), max(...zs), r]) }
cover(...COAST, 'zones', { path: lawn, color: '#7f9a5c', edge: 0 });
cover(...COAST, 'zones', { path: walk, color: '#d2c5ab', edge: 0 });
cover(...COAST, 'zones', { path: band, color: '#9c8f7a', edge: 0 });

// Parasols, towels and two football pitches marked in the sand.
for (let i = 0; i < (lite ? 30 : 90); i++) {
  const f = rnd(i, 1), line = SHORE[i % 3 ? 0 : 1], j = 2 * floor(rnd(i, 2) * (line.length / 2 - 1)), o = -(28 + 26 * rnd(i, 4));
  const u = line[j + 2] - line[j], v = line[j + 3] - line[j + 1], l = hypot(u, v), x = line[j] + u * f - v / l * o, z = line[j + 1] + v * f + u / l * o, y = elevation(x, z);
  if (y < .5 || y > 6 || hypot(x - 2700, z - 16750) < 26) continue;
  const c = pick(rnd(i, 5), [0xb3352c, 0x2f6d9a, 0xe2a83a, 0x2f8a68, 0xf1ece0, 0xd9772f]), a = rnd(i, 6) * 6;
  site(x, z, detail => {
    cylinder(x, z, y, .035, 2.15, 0xf0eee6, 5);
    for (let k = 0; k < 8; k++) { const p = a + k * PI / 4, q = p + PI / 4; tri([x, y + 2.3, z], [x + 1.25 * cos(p), y + 1.85, z + 1.25 * sin(p)], [x + 1.25 * cos(q), y + 1.85, z + 1.25 * sin(q)], k % 2 ? 0xf6f1e4 : c, 1.05) }
    if (!detail) return;
    for (const s of [-1, 1]) box(x + s * .75 * cos(a), y + .02, z + s * .75 * sin(a), .7, .04, 1.8, pick(rnd(i, 7 + s), [0x2f7f8f, 0xd98a34, 0xc9517a, 0xe9e0c9]), a);
    box(x + 1.5 * sin(a), y, z - 1.5 * cos(a), .45, .3, .3, 0x2f6d9a, a)
  });
  solidCircle(x, z, .08)
}
for (const [x, z, a] of [[2585, 16790, .47], [2850, 16935, .4], [3330, 17045, .15]]) for (const s of [-1, 1]) {
  const X = x + 20 * s * cos(a), Z = z + 20 * s * sin(a), y = elevation(X, Z);
  if (y < .5) continue;
  site(X, Z, () => { for (const q of [-2.4, 2.4]) cylinder(X - q * sin(a), Z + q * cos(a), y - .3, .06, 2.5, 0xf4f3ee, 5); box(X, y + 2.15, Z, .1, .1, 4.9, 0xf4f3ee, a) });
  for (const q of [-2.4, 2.4]) solidCircle(X - q * sin(a), Z + q * cos(a), .08)
}

// ---- street lamps ----
// One arm over the carriageway, turn about on each side, in the town streets.
for (const route of town) {
  if (route.structure || route.ring || route.length < 24) continue;
  const gap = route.w >= 9 ? 30 : 34;
  let k = route.parts[0].x > 0 ? 0 : 1;
  for (const s of route.parts) for (let t = (gap - s.start % gap) - gap / 2; t < s.d; t += gap) {
    if (t < 0) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, spot = q => { const o = q * (hub.roadWidth(s) / 2 + .75); return [s.x + u * t - v * o, s.z + v * t + u * o] };
    const q = [k++ % 2 ? 1 : -1, k % 2 ? 1 : -1].find(q => { const [x, z] = spot(q); return roadGap(x, z) > .5 && !insideBuilding(x, z, elevation(x, z) + 1) && !wet(x, z) });
    if (!q) continue;
    const [x, z] = spot(q), a = atan2(-u * q, v * q), big = route.w >= 9, H = big ? 8.2 : 6;
    add(x, z, detail => {
      cylinder(x, z, 0, .075, H, 0x5d6a6c, detail && !low ? 6 : 3);
      const e = big ? 1.5 : 1, c = Math.cos(a), i = Math.sin(a);
      box(x + c * e / 2, H - .08, z + i * e / 2, e, .07, .07, 0x5d6a6c, a);
      box(x + c * e, H - .14, z + i * e, .62, .12, .26, 0xf3e8bd, a)
    });
    solidCircle(x, z, .13)
  }
}

// ---- Place de France and the terrace over the strait ----
{
  // Sour al-Maagazine: old guns, benches and a low wall above the slope.
  pave([1340, 16512, 1410, 16538, 1402, 16570, 1330, 16546], '#cbbfa8');
  const A = [1344, 16512], B = [1411, 16537], L = hypot(B[0] - A[0], B[1] - A[1]), u = (B[0] - A[0]) / L, v = (B[1] - A[1]) / L, a = atan2(v, u);
  const P = (t, o) => [A[0] + u * t - v * o, A[1] + v * t + u * o];
  for (let t = 0; t < L - 3; t += 4) {
    const m = P(t + 2, 0), [x, z] = P(t, 0), [X, Z] = P(t + 4, 0), y = elevation(x, z), Y = elevation(X, Z);
    if (roadGap(...m) < .8) continue;
    site(...m, () => { for (const s of [-.25, .25]) quad([x - v * s, y - 2, z + u * s], [X - v * s, Y - 2, Z + u * s], [X - v * s, Y + .95, Z + u * s], [x - v * s, y + .95, z + u * s], 0xf4f1e8, s < 0 ? .84 : .98); quad([x + v * .32, y + .95, z - u * .32], [X + v * .32, Y + .95, Z - u * .32], [X - v * .32, Y + 1, Z + u * .32], [x - v * .32, y + 1, z + u * .32], 0xffffff, 1.08) });
    solidBox(...m, 4, .5, a)
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = P(12 + i * 14, 3.2), y = elevation(x, z), q = (t, o, h) => [x + v * t + u * o, y + h, z - u * t + v * o];
    if (roadGap(x, z) < 2) continue;
    site(x, z, () => {
      box(x, y, z, 1, .75, 2, 0x5f4630, a);
      for (let k = 0; k < 8; k++) { const p = k * PI / 4, r = p + PI / 4, e = (w, t, R) => q(t, R * cos(w), .98 + R * sin(w) + t * .05); quad(e(p, -1.2, .27), e(r, -1.2, .27), e(r, 1.9, .17), e(p, 1.9, .17), 0x2b3331, .85 + .2 * sin(p)) }
      for (const s of [-.62, .62]) for (const t of [-.5, .6]) { const c = q(t, s, 0); box(c[0], c[1], c[2], .16, .5, .5, 0x3a2f28, a) }
    });
    solidBox(x, z, 1.4, 3, a, 'guardrail');
    const s = P(19 + i * 14, 8), g = elevation(...s);
    if (i < 3) { site(...s, () => { box(s[0], g + .4, s[1], 2.2, .09, .55, 0x8a5f3a, a); for (const k of [-.8, .8]) box(s[0] + k * u, g - .1, s[1] + k * v, .12, .52, .5, 0x2f3a36, a) }); solidBox(...s, 2.2, .6, a, 'guardrail'); add(...P(12 + i * 14, 11), () => palm(...P(12 + i * 14, 11), 9)) }
  }
}
// Names of streets and squares on the corner houses.
for (const [x, z, dx, dz, fr, ar] of [
  [1291, 16548, .3, 1, 'Place de France', 'ساحة فرنسا'], [1380, 16570, .3, 1, 'Boulevard Pasteur', 'شارع باستور'], [1640, 16680, .3, 1, 'Bd Mohamed V', 'شارع محمد الخامس'],
  [1290, 16450, 1, 0, 'Rue de la Liberté', 'شارع الحرية'], [2300, 16795, -.5, .8, 'Av. Mohammed VI', 'شارع محمد السادس'], [2700, 17004, -.4, .9, 'Av. Mohammed VI', 'شارع محمد السادس'], [1150, 16585, 0, 1, 'Avenue Belgique', 'شارع بلجيكا']]) {
  const w = wallAt(x, z, dx, dz, 45);
  if (w) board(lettering(fr, ar, '#1f4f8a', '#ffffff'), w, elevation(w.x + w.nx, w.z + w.nz), 1.3, 2.75, 0, .06, 160)
}
{
  // Gran Teatro Cervantes (1913), its name in tiles over the door.
  const w = wallAt(1467, 16455, 0, -1, 30) || wallAt(1445, 16440, 1, -.4, 30);
  if (w) board(lettering('GRAN TEATRO CERVANTES', 'مسرح سيرفانتيس الكبير', '#e9dcbc', '#1f5f8a', '#c98b2f', '700'), w, elevation(w.x + w.nx, w.z + w.nz), 5.4, max(3.6, w.h - 4), 0, .1, 420)
}

// ---- the station ----
const GLASS = glazing('#9ab8c2', '#30505c'), LATTICE = lattice('#f3f0e6', '#27404a'), CORTEN = lattice('#d9b88c', '#3a3026');
{
  const p = clear((x, z) => hypot(x - 3676, z - 17591) < 12)[0]?.[1];
  if (p) {
    const y = max(...[0, 2, 4, 6].map(i => elevation(p[i], p[i + 1]))), H = 13;
    const sides = hall(p, y, H, { uv: LATTICE, alt: GLASS, bay: 10, over: 3, crown: 1.6, wall: 0xf6f4ec });
    // Entrance towards the square: glass under a deep canopy on slim columns.
    const e = sides.reduce((a, b) => b.nx * -.5 + b.nz * -.85 > .8 && b.d > (a?.d || 0) ? b : a, null);
    if (e) {
      const f = e.f, W = e.d;
      quad(f(-1, H - 2.4, 11), f(W + 1, H - 2.4, 11), f(W + 1, H - 2.4, 0), f(-1, H - 2.4, 0), 0xf6f4ec, .7);
      quad(f(-1, H - 1.6, 11), f(W + 1, H - 1.6, 11), f(W + 1, H - 1.6, 0), f(-1, H - 1.6, 0), 0xf6f4ec, 1.1);
      quad(f(-1, H - 2.4, 11), f(W + 1, H - 2.4, 11), f(W + 1, H - 1.6, 11), f(-1, H - 1.6, 11), 0xf6f4ec);
      for (const u of [-1, W + 1]) quad(f(u, H - 2.4, 11), f(u, H - 2.4, 0), f(u, H - 1.6, 0), f(u, H - 1.6, 11), 0xf6f4ec, .85);
      for (let k = 0; k <= 6; k++) { const c = f(k * W / 6, 0, 10), g = elevation(c[0], c[2]); cylinder(c[0], c[2], g - .5, .32, y + H - 2.4 - g + .5, 0xf6f4ec, 9); solidCircle(c[0], c[2], .36) }
      board(lettering('GARE TANGER VILLE', 'محطة طنجة المدينة', '#f6f4ec', '#7a2f2a', '#f6f4ec', '800', 'Verdana, sans-serif'), e, y, 13, H - 8, W / 2, .5, 1500, .8);
      board(lettering('AL BORAQ', 'البراق', '#7a2f2a', '#ffffff', '#ffffff', '800', 'Verdana, sans-serif'), e, y, 4, 4.6, W - 5, .5, 600, .8)
    }
  }
  // Square in front, with palms in two rows and lamps.
  pave([3538, 17478, 3560, 17490, 3600, 17497, 3650, 17490, 3690, 17500, 3706, 17556, 3660, 17570, 3604, 17608, 3590, 17600], '#cbbfa8');
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) { const x = 3598 + i * 14 + s * 6, z = 17566 - i * 8.2 - s * 22; if (roadGap(x, z) > 2 && !under(x, z)) { add(x, z, () => palm(x, z, 9)); solidCircle(x, z, .3) } }
  for (const [x, z] of [[3612, 17530], [3645, 17512], [3672, 17530], [3630, 17560]]) if (roadGap(x, z) > 1.5) hub.tangerLamp(x, z, -.5);

  // Three platforms with their canopies, tracks and a train.
  const o = [3718, 17714], d = [3922, 18068], L = hypot(d[0] - o[0], d[1] - o[1]), u = (d[0] - o[0]) / L, v = (d[1] - o[1]) / L;
  const P = (t, s) => [o[0] + u * t + v * s, o[1] + v * t - u * s];
  const line = (s, w, h, c, from, to, step = 24, k = 1) => {
    for (let t = from; t < to - .1; t += step) {
      const e = min(to, t + step), [a, b, A, B] = [P(t, s - w / 2), P(e, s - w / 2), P(e, s + w / 2), P(t, s + w / 2)], y = elevation(...P(t, 20)), Y = elevation(...P(e, 20));
      quad([a[0], y + h, a[1]], [b[0], Y + h, b[1]], [A[0], Y + h, A[1]], [B[0], y + h, B[1]], c, 1.05 * k);
      for (const [p, q, l] of [[a, b, .8], [B, A, .95]]) quad([p[0], y - .4, p[1]], [q[0], Y - .4, q[1]], [q[0], Y + h, q[1]], [p[0], y + h, p[1]], c, l * k)
    }
  };
  line(20, 58, .12, 0x9a948a, 0, 330);
  for (const s of [2.5, 18, 33.5]) {
    line(s, 6.6, .85, 0xd2cabb, 2, 300); line(s - 3, .4, .87, 0xd9a72f, 2, 300); line(s + 3, .4, .87, 0xd9a72f, 2, 300);
    for (let t = 8; t < 200; t += 24) {
      const y = elevation(...P(t, 20)), Y = elevation(...P(t + 24, 20)), q = (e, w, h) => { const c = P(t + e, s + w); return [c[0], (e ? Y : y) + h, c[1]] };
      for (const w of [-1, 1]) quad(q(0, 0, 5), q(24, 0, 5), q(24, w * 3.6, 5.7), q(0, w * 3.6, 5.7), 0xf4f2ea, w < 0 ? 1.05 : .95);
      const c = P(t + 12, s), g = (y + Y) / 2; cylinder(c[0], c[1], g, .22, 5.1, 0x8a9296, 7); solidCircle(...c, .25)
    }
  }
  for (const s of [7.6, 13, 23.2, 28.4, 38.8]) for (const r of [-.72, .72]) line(s + r, .09, .3, 0x6a5a4c, 0, 330, 24);
  // High-speed train at the second platform: power cars and eight coaches.
  for (let i = 0; i < 9; i++) {
    const t0 = 12 + i * 21, t1 = t0 + 20.6, s = 13, y = elevation(...P(t0, 20)), Y = elevation(...P(t1, 20));
    const S = [[-1.4, .5], [-1.45, 1.4], [-1.45, 2.3], [-1.4, 3.6], [-.9, 4.2], [.9, 4.2], [1.4, 3.6], [1.45, 2.3], [1.45, 1.4], [1.4, .5]], q = (e, [w, h], nose) => { const c = P(e ? t1 : t0, s + w * (nose ? .72 : 1)); return [c[0], (e ? Y : y) + (nose ? .5 + (h - .5) * .5 : h), c[1]] };
    for (let k = 1; k < S.length; k++) quad(q(0, S[k - 1], i === 0), q(1, S[k - 1], i === 8), q(1, S[k], i === 8), q(0, S[k], i === 0), k === 2 || k === 8 ? 0x9a2f2c : k === 3 || k === 7 ? 0x2b3a42 : k === 1 || k === 9 ? 0xb9bdbb : 0xf4f4f0, .9 + .02 * k);
    for (const e of [0, 1]) if (i === 0 && !e || i === 8 && e) for (let k = 1; k < S.length - 1; k++) tri(q(e, S[0], 1), q(e, S[k], 1), q(e, S[k + 1], 1), 0xf4f4f0, .85);
    const m = P((t0 + t1) / 2, s); solidBox(...m, 21, 3, atan2(v, u))
  }
}
// The shopping centre opposite.
{
  const p = clear((x, z, q) => Math.abs(q[0] - 3800.3) < 1 && Math.abs(q[1] - 17404.9) < 1)[0]?.[1];
  if (p) {
    const y = max(...p.map((v, i) => i % 2 ? 0 : elevation(v, p[i + 1])));
    const sides = hall(p, y, 19, { uv: GLASS, alt: CORTEN, bay: 9, storey: 5.8, over: 1.5, crown: 2.4, wall: 0xf1ece0 });
    for (const [dx, dz] of [[.1, 1], [-.8, .4]]) { const e = sides.reduce((a, b) => (b.nx * dx + b.nz * dz) * min(b.d, 40) > (a.nx * dx + a.nz * dz) * min(a.d, 40) ? b : a); board(lettering('CENTRE COMMERCIAL', 'المركز التجاري', '#7a2f2a', '#ffffff', '#ffffff', '800', 'Verdana, sans-serif'), e, y, 11, 11.5, e.d / 2, .5, 1200, .8) }
  }
}

// ---- the airport ----
{
  const from = (x, z) => clear((a, b, q) => hypot(q[0] - x, q[1] - z) < 2)[0]?.[1], D = from(-7507.1, 22664.6), A = from(-7814.4, 22629.9);
  for (const [p, H, name, ar] of [[D, 11, 'DÉPARTS', 'المغادرة'], [A, 9.5, 'ARRIVÉES', 'الوصول']]) {
    if (!p) continue;
    const y = p.reduce((m, v, i) => i % 2 ? m : max(m, elevation(v, p[i + 1])), 0), sides = hall(p, y, H, { uv: GLASS, alt: LATTICE, bay: 8, storey: 4.6, over: 2.4, crown: 1.5, wall: 0xf6f3ea });
    const land = sides.filter(e => e.nz < -.9).sort((a, b) => b.d - a.d)[0], air = sides.filter(e => e.nz > .9).sort((a, b) => b.d - a.d)[0];
    if (land) {
      board(lettering(name, ar, '#f6f3ea', '#1d4f6b', '#f6f3ea', '800', 'Verdana, sans-serif'), land, y, 8, H - 4.8, land.d * .7, .5, 900, .8);
      if (p === D) board(lettering('AÉROPORT IBN BATTOUTA', 'مطار ابن بطوطة', '#1d4f6b', '#ffffff', '#ffffff', '800', 'Verdana, sans-serif'), land, y, 15, H - 5.6, land.d * .32, .55, 2000, .8)
    }
    if (air) board(lettering('TANGER', 'طنجة', '#1d4f6b', '#ffffff', '#ffffff', '800', 'Verdana, sans-serif'), air, y, 14, H - 5, air.d / 2, .55, 2500, .8)
  }
  // Car park, and the forecourt with its palms.
  pave([-7752, 22462, -7446, 22434, -7440, 22470, -7500, 22518, -7672, 22512, -7745, 22516], '#6f6f6d');
  const bays = new Path2D();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 74; i++) { const x = -7664 + i * 2.7, z = 22468 + r * 15 - i * .24; if (roadGap(x, z) < 1 || roadGap(x, z + 5) < 1) continue; bays.rect(x, z, .16, 5) }
  cover(-7670, 22440, -7460, 22510, 'zones', { path: bays, color: '#e4e2d6', edge: 0 });
  pave([-7682, 22556, -7506, 22545, -7509, 22600, -7650, 22610, -7682, 22614], '#cbbfa8');
  pave([-7852, 22604, -7682, 22592, -7682, 22622, -7815, 22632, -7852, 22668], '#cbbfa8');
  for (let i = 0; i < 12; i++) for (const o of [0, 26]) { const x = -7520 - i * 26, z = 22571 + i * 2 + o; if (roadGap(x, z) > 2.5 && !under(x, z) && !insideBuilding(x, z, elevation(x, z) + 1)) { add(x, z, () => palm(x, z, 8.5)); solidCircle(x, z, .3) } }
  // Lead-in lines and stands on the apron.
  const path = new Path2D(), STANDS = [[-7581, 22784, -7590, 22682], [-7646, 22792, -7655, 22689], [-7711, 22797, -7721, 22694], [-7776, 22798, -7784, 22698], [-7868, 22803, -7876, 22701], [-7968, 22809, -7975, 22708]];
  const stroke = (x, z, X, Z, w) => { const l = hypot(X - x, Z - z), u = (X - x) / l * w / 2, v = (Z - z) / l * w / 2; path.moveTo(x - v, z + u); path.lineTo(X - v, Z + u); path.lineTo(X + v, Z - u); path.lineTo(x + v, z - u); path.closePath() };
  for (const s of STANDS) { stroke(...s, .5); stroke(s[2] - 6, s[3] + 8, s[2] + 6, s[3] + 8, .5) }
  stroke(-7560, 22797, -8060, 22816, .5); stroke(-8060, 22816, -8110, 22270, .5);
  cover(-8130, 22260, -7540, 22830, 'zones', { path, color: '#c9a83a', edge: 0 });

  publish();

  // Parked airliners, thirty-seven metres long, in invented colours.
  const R = lite ? 8 : 12, ring = (z, r, y, k = 1) => Array.from({ length: R }, (_, i) => { const a = i * 2 * PI / R; return [r * k * cos(a), y + r * sin(a), z] });
  const body = [[-18.6, .15, 3.1], [-17.6, 1, 3.2], [-15.6, 1.75, 3.45], [-13, 1.95, 3.6], [8, 1.95, 3.6], [13, 1.5, 3.95], [18.4, .35, 4.7]].map(q => ring(...q));
  for (let i = 1; i < body.length; i++) for (let k = 0; k < R; k++) {
    const j = (k + 1) % R, h = body[3][k][1] + body[3][j][1], c = i > 2 && i < 5 && h > 7.5 && h < 8.6 ? 0x3a4a54 : i === 2 && h > 8.2 && h < 10.6 ? 0x24313a : 0xf6f6f3;
    quad(body[i - 1][k], body[i - 1][j], body[i][j], body[i][k], c, .72 + .2 * (h - 3.4) / 7.8 + .12)
  }
  for (const s of [-1, 1]) {
    for (const [t, y] of [[1, 2.95], [.6, 2.65]]) quad([s * 1.7, y, -3.4], [s * 16.8, y + .95, 5.2], [s * 16.8, y + .95, 6.8], [s * 1.7, y, 3.4], 0xd9dcda, t);
    quad([s * 16.8, 3.9, 5.2], [s * 16.8, 3.9, 6.8], [s * 17.2, 6, 7.6], [s * 17.2, 6, 6.8], 0x2f7f8f);
    quad([s * .6, 4.6, 14.4], [s * 6.2, 5.1, 17.4], [s * 6.2, 5.1, 18.7], [s * .4, 4.6, 17.6], 0xd9dcda);
    const E = [[-5, 1], [-3.9, 1.12], [-1.4, .8]].map(([z, r]) => ring(z, r, 1.95).map(([a, b, c]) => [a + s * 5.6, b, c]));
    for (let i = 1; i < 3; i++) for (let k = 0; k < R; k++) quad(E[i - 1][k], E[i - 1][(k + 1) % R], E[i][(k + 1) % R], E[i][k], 0x2f7f8f, .8 + .02 * k);
    for (let k = 1; k < R - 1; k++) tri(E[0][0], E[0][k], E[0][k + 1], 0x20282c);
    box(s * 2.6, 0, 1.7, .45, 1.1, 1.1, 0x1f2325); box(s * 2.6, 1, 1.7, .18, 1.6, .18, 0x9aa0a2);
    quad([s * .12, 5.1, 12.4], [s * .12, 11.4, 17.2], [s * .12, 11.4, 19.4], [s * .12, 5, 18], 0x2f7f8f, s > 0 ? 1 : .85)
  }
  box(0, 0, -13.4, .3, .8, .8, 0x1f2325); box(0, .7, -13.4, .16, 1.4, .16, 0x9aa0a2);
  const planes = STANDS.filter((_, i) => i !== 2 && i !== 5), g = mesh(yardFinish).geometry, fleet = new T.InstancedMesh(g, yardFinish, planes.length), M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), ONE = new T.Vector3(1, 1, 1);
  planes.forEach(([x, z, X, Z], i) => {
    const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l, px = X - u * 27, pz = Z - v * 27, a = atan2(u, -v);
    fleet.setMatrixAt(i, M.compose(new T.Vector3(px, elevation(px, pz), pz), Q.setFromAxisAngle(UP, -a), ONE));
    fleet.setColorAt(i, new T.Color([0xffffff, 0xfff0e4, 0xffffff, 0xeef4ff][i % 4]));
    solidBox(px, pz, 4, 37, a); solidBox(px - u * -2, pz - v * -2, 34, 5, a, 'guardrail')
  });
  fleet.computeBoundingSphere(); fleet.layers.enable(1); scene.add(fleet)
}
publish();
