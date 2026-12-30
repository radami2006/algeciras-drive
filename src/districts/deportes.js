import { hub } from '../core/hub.js';
import { PI, buildings, cos, hypot, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { add, box, cylinder, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { fanPalm } from '../scene/vegetation.js';
import { low } from '../core/graphics.js';
import { open, paint, pathOf, roadGap, site, tree } from './campo.js';
import { claim, letters, settle } from './naves.js';
import { terraces } from './terraces.js';

// The municipal sports halls and grounds besides the one of Hermanos Portilla
// (polideportivo.js): Andrés Mateo, in calle Federico García Lorca; Manuel Marín
// Grandy «Periquito», in calle Guadalquivir; El Loren, between Pez Espada and
// the CA-223; what stands round the fields of La Bombonera, San García and
// calle Séneca; the covered court of the Caetaria school; and the courts on the
// roof of the supermarket of Fernando de Herrera. Plans from the cadastre, OSM
// and the PNOA orthophoto; fronts by eye from Google Street View (December
// 2026). The sides that no street shows and every height are approximate.
const mapped = (x, z) => buildings.find(b => hypot(b[1][0] - x, b[1][1] - z) < 1.3)?.[1];
const take = (x, z, h) => { const p = mapped(x, z); if (p) claim(p, h); return p };
const ground = (pts, f = max) => f(...pts.map(p => elevation(...p)));
// Local axes: u along the hall, v to its right.
const axes = (x, z, a) => (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];

// A gabled hall. Bands: [from, to, colour] of the long walls from the floor up;
// the gable ends carry the same ones and end in the sheet of the roof.
function hall({ x, z, a, L, W, eave, rise, bands, roof, floor, fascia = 1.4, sheet = 0xb9bec0, lights = 0, back = bands, over = .7, ribs = .45 }) {
  const P = axes(x, z, a), l = L / 2, w = W / 2, foot = ground([P(-l, -w), P(l, -w), P(l, w), P(-l, w)], min) - 1, y0 = floor ?? ground([P(-l, -w), P(l, -w), P(l, w), P(-l, w)]) + .1, top = y0 + eave;
  site(x, z, detail => localFrame(x, z, a, () => {
    const face = (A, B, y, Y, k, f, o = 0) => { const d = hypot(B[0] - A[0], B[1] - A[1]), nx = (B[1] - A[1]) / d * o, nz = -(B[0] - A[0]) / d * o; quad([A[0] + nx, y, A[1] + nz], [B[0] + nx, y, B[1] + nz], [B[0] + nx, Y, B[1] + nz], [A[0] + nx, Y, A[1] + nz], k, f) };
    const sides = [[[-l, -w], [l, -w], .82], [[l, -w], [l, w], .96], [[l, w], [-l, w], 1], [[-l, w], [-l, -w], .88]];
    for (const [A, B, f] of sides) { for (const [y, Y, k, o = 0] of f === .82 ? back : bands) face(A, B, y ? y0 + y : foot, y0 + Y, k, f, o); if (detail) for (const [y, Y] of bands.slice(1)) if (Y - y > 1.5) for (let h = y + .6; h < Y; h += .6) face(A, B, y0 + h, y0 + h + .035, 0x9f9c94, f * .95, .012) }
    // Roof, its eaves and the closed gables.
    for (const s of [-1, 1]) {
      const e = [-l - over, l + over], R = (u, t, d = 0) => [u, top + rise * (1 - t) - (t > 1 ? 0 : 0) + d, s * t * (w + over)];
      quad(R(e[0], 1), R(e[1], 1), R(e[1], 0), R(e[0], 0), roof, s > 0 ? 1.05 : .9);
      quad(R(e[0], 1, -fascia), R(e[1], 1, -fascia), R(e[1], 1), R(e[0], 1), sheet, s > 0 ? 1 : .84);
      quad([e[0], top - fascia, s * (w + over)], [e[1], top - fascia, s * (w + over)], [e[1], top - fascia, s * w], [e[0], top - fascia, s * w], 0x7f8486, .7);
      if (detail && !low) for (let u = e[0]; u < e[1]; u += ribs) { quad(R(u, 1, .03), R(u + .09, 1, .03), R(u + .09, 0, .03), R(u, 0, .03), roof, s > 0 ? .86 : .74); quad([u, top - fascia, s * (w + over + .02)], [u + .1, top - fascia, s * (w + over + .02)], [u + .1, top, s * (w + over + .02)], [u, top, s * (w + over + .02)], sheet, .74) }
      for (let i = 0; i < lights; i++) { const u = -l + L * (i + .5) / lights; quad(R(u, .72, .06), R(u + .8, .72, .06), R(u + .8, .3, .06), R(u, .3, .06), 0x97a09f, s > 0 ? 1 : .9) }
      const u = s * (l + .02); tri([u, top - .02, -w], [u, top - .02, w], [u, top + rise, 0], bands.at(-1)[2], .94);
      for (const t of [-1, 1]) quad([s * (l + over), top - .3, t * (w + over)], [s * (l + over), top + rise - .3, 0], [s * (l + over), top + rise, 0], [s * (l + over), top, t * (w + over)], sheet, .95)
    }
  }));
  return { P, y0, top, l, w }
}
// Wall along a line of points that steps with the ground every few metres.
function wall(pts, h, k, { thick = .22, mesh = 0, ink = 0xdfe2dd, cap = 0, posts = 0x8b8f8c, step = 4 } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], d = hypot(X - x, Z - z), n = max(1, Math.round(d / step)), a = Math.atan2(Z - z, X - x);
    localObstacle([x, z, X, Z], 'wall');
    for (let j = 0; j < n; j++) {
      const p = [x + (X - x) * j / n, z + (Z - z) * j / n], q = [x + (X - x) * (j + 1) / n, z + (Z - z) * (j + 1) / n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      site(...m, detail => {
        const y = elevation(...p), Y = elevation(...q), t = max(y, Y) + h, b = min(y, Y) - .6; box(m[0], b, m[1], d / n + .02, t - b, thick, k, a); if (cap) box(m[0], t, m[1], d / n + .04, .1, thick + .1, cap, a);
        if (!mesh) return; box(p[0], t, p[1], .07, mesh + .1, .07, posts, a); const bar = (r, R, h0, h1) => quad([p[0] + (q[0] - p[0]) * r, t + h0, p[1] + (q[1] - p[1]) * r], [p[0] + (q[0] - p[0]) * R, t + h0, p[1] + (q[1] - p[1]) * R], [p[0] + (q[0] - p[0]) * R, t + h1, p[1] + (q[1] - p[1]) * R], [p[0] + (q[0] - p[0]) * r, t + h1, p[1] + (q[1] - p[1]) * r], ink, 1);
        for (let v = .1; v <= mesh; v += detail ? .5 : mesh - .15) bar(0, 1, v, v + .03); const s = detail ? 22 : 4; for (let e = 1; e < s; e++) bar(e / s - .002, e / s + .002, .1, mesh)
      })
    }
  }
}
const slab = (ring, ink, order = 6.1) => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < ring.length; i += 2) { b[0] = min(b[0], ring[i]); b[2] = max(b[2], ring[i]); b[1] = min(b[1], ring[i + 1]); b[3] = max(b[3], ring[i + 1]) } const path = pathOf(ring); paint(b, order, c => { c.fillStyle = ink; c.fill(path) }) };
// Small house of a transformer: block, louvred door, tiled or flat top.
function transformer(x, z, a, w, d, h, tiled) {
  solidBox(x, z, w, d, a, 'building').rise = h;
  site(x, z, detail => localFrame(x, z, a, () => {
    const g = elevation(x, z); box(0, g - 1, 0, w, h + 1, d, 0xe7e4dc);
    if (tiled) { box(0, g + h, 0, w + .7, .16, d + .7, 0xb9b2a4); const e = [w / 2 + .35, d / 2 + .35]; for (const s of [-1, 1]) { quad([-e[0], g + h + .16, s * e[1]], [e[0], g + h + .16, s * e[1]], [e[0] - .9, g + h + .75, 0], [-e[0] + .9, g + h + .75, 0], 0xa9603f, s > 0 ? 1 : .85); tri([s * e[0], g + h + .16, -e[1]], [s * e[0], g + h + .16, e[1]], [s * (e[0] - .9), g + h + .75, 0], 0xa9603f, .92) } } else box(0, g + h, 0, w + .1, .14, d + .1, 0xc9c5bb);
    for (const s of [-1, 1]) { box(0, g, s * (d / 2 + .02), 1.5, 2.3, .05, 0x8199ab); if (detail) for (let y = .3; y < 2.2; y += .16) box(0, g + y, s * (d / 2 + .05), 1.36, .05, .03, 0x5f7686); box(0, g + 1.5, s * (d / 2 + .07), .26, .26, .02, 0xe3b52e) }
  }))
}

// ------------------------------------------------------------- Andrés Mateo
{
  const p = take(-1014.2, 1601.4, 8.4), a = Math.atan2(1651 - 1607, -1029 + 1037.5), B = 0xe3dfd5;
  const H = hall({ x: -1019, z: 1626, a, L: 45.4, W: 28.4, eave: 6.2, rise: 2.3, bands: [[0, 3.9, B], [3.9, 4.15, 0xb3afa5, .05], [4.15, 6.2, B]], roof: 0xc7cbca, lights: 13, fascia: .5, sheet: 0x8f9694 });
  // Lower annexe on the east side, under sheets of several ages.
  const X = -1000.6, Z = 1623.8, A = axes(X, Z, a); site(X, Z, () => localFrame(X, Z, a, () => { const g = ground([A(-21, 0), A(21, 0)]), y = g + 3.5; box(0, g - 2, 0, 43, 5.4, 5.6, B); for (const [u, w, k] of [[-15.5, 12.4, 0xb9b3a4], [-1.6, 15.4, 0xf0f0ec], [13.8, 15.4, 0xb0806a]]) quad([u - w / 2, y + .5, 3], [u + w / 2, y + .5, 3], [u + w / 2, y - .02, -3], [u - w / 2, y - .02, -3], k, 1) }));
  if (!p) localObstacle([...H.P(-H.l, -H.w), ...H.P(H.l, -H.w), ...H.P(H.l, H.w), ...H.P(-H.l, H.w)], 'building');
  // North gable: a dark door, high louvres under the roof.
  { const [x, z] = H.P(-H.l - .06, 0); site(x, z, detail => localFrame(x, z, a, () => { box(0, H.y0, 4, .08, 2.7, 3, 0x3c5a7a); for (const v of [-9, -5, -1, 3, 7]) { box(0, H.y0 + 4.5, v, .06, 1.1, 2.6, 0x59646a); if (detail) for (let y = .15; y < 1.1; y += .2) box(-.04, H.y0 + 4.5 + y, v, .05, .06, 2.6, 0xb4b9b8) } })) }
  letters('PABELLÓN ANDRÉS MATEO', ...(([x, z]) => [x, H.y0 + 3, z])(H.P(-H.l - .12, -3)), -cos(a), -sin(a), 9, .8, '#2f5f9a');
  slab([-1046, 1595, -1040, 1599, -1026, 1600, -1009, 1598, -1009, 1601, -1037, 1606, -1036, 1613, -1043, 1613, -1047, 1600], '#b5afa3');
  // Ochre wall of the plot, with the barred blue gate.
  const OCHRE = 0xb67f2c; wall([[-1053.5, 1593.5], [-1048.6, 1597], [-1045.4, 1607], [-1037.5, 1656], [-1034, 1671]], 2.1, OCHRE); wall([[-1053.5, 1593.5], [-1060, 1596.6], [-1069, 1601]], 2.1, OCHRE);
  { const own = mapped(-1051.6, 1586.7); if (own) claim(own, 3.6) } transformer(-1047.4, 1588, .86, 6.4, 4.6, 3.2, true);
  { const s = [-1045, 1590.6], e = [-1041.2, 1597.2], q = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], d = hypot(e[0] - s[0], e[1] - s[1]), t = Math.atan2(e[1] - s[1], e[0] - s[0]); localObstacle([...s, ...e], 'wall'); site(...q, detail => { const y = elevation(...q); for (const h of [.15, 1.1, 1.95]) box(q[0], y + h, q[1], d, .07, .06, 0x3a5f92, t); for (let u = 0; u <= d; u += detail ? .16 : .8) box(s[0] + (e[0] - s[0]) * u / d, y + .1, s[1] + (e[1] - s[1]) * u / d, .035, 1.95, .035, 0x3a5f92, t) }) }
}

// ---------------------------------------------------- Manuel Marín Grandy
{
  const p = take(-1309.5, 668, 11), a = Math.atan2(717 - 668, 22), W = 0xeae8e1, YOLK = 0xbb852f;
  const H = hall({ x: -1289.4, z: 682, a, L: 47.6, W: 27.6, eave: 8.6, rise: 2.4, bands: [[0, 2.9, YOLK], [2.9, 5.2, W], [5.2, 5.4, 0xb4b1a8, .04], [5.4, 7, W], [7, 7.15, 0xb4b1a8, .04], [7.15, 8.6, W]], back: [[0, 5.2, W], [5.2, 5.4, 0xb4b1a8, .04], [5.4, 8.6, W]], roof: 0xd6dad8, fascia: 1.5, sheet: 0xb5babb });
  if (!p) localObstacle([...H.P(-H.l, -H.w), ...H.P(H.l, -H.w), ...H.P(H.l, H.w), ...H.P(-H.l, H.w)], 'building');
  // Blue lettering high on the side of calle Guadalquivir, near the north end.
  const n = [-sin(a), cos(a)], k = '#5f83b5'; { const [x, z] = H.P(-H.l + 10.5, H.w + .1); letters('PABELLÓN MUNICIPAL DE DEPORTES', x, H.y0 + 6, z, ...n, 17, .82, k); letters('MANUEL MARÍN GRANDY - «PERIQUITO»', x, H.y0 + 4.3, z, ...n, 17, .82, k) }
  // The way in, from calle Llobregat, under a low porch; slits by the eaves.
  { const [x, z] = H.P(H.l * .5, -H.w - .06); site(x, z, detail => localFrame(x, z, a, () => { const g = elevation(x, z - 1); box(0, H.y0 - .1, 0, 2.6, 2.5, .1, 0x263238); box(0, H.y0 + 2.75, 0, 1.2, .3, .06, 0x3f78b4); if (detail) box(0, H.y0, -.04, .06, 2.4, .06, 0xb4b9b8); for (let u = -34; u < 11; u += 3.4) box(u, H.y0 + 6.3, 0, 2.6, .55, .06, 0x6d7474) })) }
  // A lower open court with block walls at the south end.
  wall([H.P(H.l + .2, H.w), H.P(H.l + 11, H.w - 1), H.P(H.l + 12, -H.w + 9), H.P(H.l + .2, -H.w + 6)], 2.6, W, { mesh: 2.2, ink: 0xb7bbb6 });
  for (const [u, v, h] of [[-20, 4.6, 5], [-7, 3.4, 3.6], [-3.6, 3.6, 4.2], [15, 4, 6.4], [21, 3, 5.6]]) { const [x, z] = H.P(u, H.w + v); if (open(x, z, .5, .6)) { solidCircle(x, z, .3); add(x, z, detail => fanPalm(x, z, h, u, detail)) } }
}

// ------------------------------------------------------------------ El Loren
{
  // Three yards in steps down to the north and the court, a step above them.
  const land = terraces([-38, 2397.5], [.991, .135], [
    { s: [-27.5, -2], w: [11.5, 57.5], h: 27.2, hidden: true, sink: 0 },
    { s: [.2, 39.2], w: [0, 19.4], h: 25, color: 0xa99a80 }, { s: [.2, 38.8], w: [19.4, 38.9], h: 26.5, color: 0xa39577 }, { s: [.2, 38.6], w: [38.9, 57], h: 27.75, color: 0xb9b3a6 },
    { s: [-2, .2], w: [11.5, 57.5], h: 27.2, color: 0xaea799 }
  ]);
  land.place(detail => {
    land.draw(detail); const K = 0xa79f8c;
    land.wall(.2, 19.4, 39, 19.4, 24, 26.6, K, .84, .2); land.wall(.2, 38.9, 38.8, 38.9, 25, 27.85, K, .84, .2); land.wall(.2, 0, .2, 57, 24, (s, w) => w < 11 ? 25.6 : 27.4, K, .95, .2)
  });
  slab([-62, 2392, -53, 2393.6, -54.5, 2405.6, -62.6, 2404.6], '#c7b38f');
  const GREEN = 0x648c69, OLIVE = 0xa7a258, RUST = 0x9a6a4a;
  wall([[1.7, 2401], [-8.7, 2460.4]], 2.3, GREEN, { mesh: 3.6, ink: 0xa9a59b, posts: RUST, step: 5 }); wall([[-8.7, 2460.4], [-47, 2453.8], [-70, 2450]], 1.5, OLIVE, { mesh: 2, ink: 0xc9ccc6 });
  wall([[1.7, 2401], [-37.8, 2397.4], [-37.8, 2391.5], [-75, 2388]], 1.6, OLIVE, { mesh: 1.8, ink: 0xc9ccc6 });
  wall([[-75, 2388], [-79, 2415], [-82.6, 2453]], .8, OLIVE, { mesh: 2, ink: 0xe4e6e2, posts: 0xe4e6e2, step: 3 });
  for (const [a, b] of [[[-39, 2416.4], [-2.4, 2421.4]], [[-43, 2436.3], [-6, 2442]]]) wall([a, b], .35, 0xb7ab95, { mesh: 2.6, ink: 0x9a958a, posts: RUST, step: 6 });
  transformer(-79, 2457.4, .1, 6.4, 3.6, 5.2, false);
  for (const [x, z] of [[-76, 2392], [-66, 2396], [-46, 2399], [-74, 2429], [-75, 2437]]) if (open(x, z, .8, .8)) tree(x, z, 'wood', .4);
  for (const [x, z] of [[-29, 2415], [-14, 2417], [-33, 2436], [-17, 2438.6], [-36, 2454], [-47.6, 2442], [-43, 2417]]) { solidCircle(x, z, .25, 'post'); site(x, z, detail => { const y = elevation(x, z); for (const [i, j] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) box(x + i, y - .2, z + j, .05, 9, .05, 0x8d9190); if (detail) for (let h = .5; h < 8.6; h += .7) { box(x, y + h, z - .2, .4, .04, .04, 0x8d9190); box(x, y + h, z + .2, .4, .04, .04, 0x8d9190) } box(x, y + 8.8, z, 1.5, .35, .3, 0x4f5554) }) }
}

// ------------------------------------------------- stands and walls of fields
// Roof on posts over a few steps. a: direction of the stand; it looks to +v.
function stand(x, z, a, L, D, roof = 0xeeeeea, rows = 3) {
  solidBox(x, z, L, D, a, 'wall');
  site(x, z, detail => localFrame(x, z, a, () => {
    const g = ground([axes(x, z, a)(-L / 2, 0), axes(x, z, a)(L / 2, 0), axes(x, z, a)(0, D / 2)]); for (let i = 0; i < rows; i++) box(0, g - .6, -D / 2 + D * (i + .5) / rows, L, .6 + .42 * (rows - i), D / rows, i % 2 ? 0xc3beb3 : 0xb7b2a7);
    if (!roof) return; const n = max(2, Math.round(L / 5)); for (let i = 0; i <= n; i++) { const u = -L / 2 + L * i / n; box(u, g, -D / 2 + .15, .14, 3.9, .14, 0x7d8482); box(u, g, D / 2 - .1, .1, 3.3, .1, 0x7d8482) }
    quad([-L / 2 - .4, g + 3.9, -D / 2 - .4], [L / 2 + .4, g + 3.9, -D / 2 - .4], [L / 2 + .4, g + 3.3, D / 2 + .6], [-L / 2 - .4, g + 3.3, D / 2 + .6], roof, 1.04); quad([-L / 2 - .4, g + 3.8, -D / 2 - .4], [L / 2 + .4, g + 3.8, -D / 2 - .4], [L / 2 + .4, g + 3.2, D / 2 + .6], [-L / 2 - .4, g + 3.2, D / 2 + .6], 0x9a9d9a, .7)
  }))
}
stand(-318, 2226.4, -.29, 20, 3.6); // San García
stand(-418.2, 1223, -.44, 17, 2.6); // Calle Séneca
wall([[-466, 1244.6], [-386, 1205.6]], 1.4, 0xe9e6dd, { mesh: 2.4, ink: 0xb9bdb8 }); wall([[-386, 1205.6], [-355.6, 1262.6]], 1.9, 0xe9e6dd, { mesh: 2.6, ink: 0xb9bdb8 });
// La Bombonera: block wall to Benito Daza, bare steps, changing rooms, a tank.
{
  const S = [[-1980.6, -1965.4], [-1949, -1955.6], [-1927, -1950.4], [-1897.6, -1942.8]];
  wall(S, 2.5, 0xe9e8e3); wall([[-1897.6, -1942.8], [-1894.4, -1949.4]], 1.1, 0xe9e8e3, { mesh: 1.8, ink: 0x3f5a4b, posts: 0x2f463b });
  stand(-1937, -1956.6, .25, 19, 4, 0, 4);
  for (const [x, z, L, k] of [[-1962.4, -1963.2, 11, 0xe4e2db], [-1950, -1960, 10, 0x8fb0c4]]) { solidBox(x, z, L, 4, .25, 'building').rise = 3; site(x, z, () => localFrame(x, z, .25, () => { const g = elevation(x, z); box(0, g - 1, 0, L, 3.9, 4, 0xe9e8e3); box(0, g + 2.9, 0, L + .3, .14, 4.3, k); for (const u of [-3, 0, 3]) box(u, g, -2.03, 1, 2.1, .06, 0x3f6f9c) })) }
  const [x, z] = [-1919.4, -1951.4]; solidCircle(x, z, 2.2, 'wall'); site(x, z, detail => { const g = elevation(x, z), n = detail ? 20 : 10; cylinder(x, z, g - .3, 2.2, 3.3, 0xa7adb0, n); for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n; tri([x + cos(a) * 2.2, g + 3, z + sin(a) * 2.2], [x + cos(b) * 2.2, g + 3, z + sin(b) * 2.2], [x, g + 3.8, z], 0xb7bcbe, .85 + .2 * sin(a + 1)) } cylinder(x, z, g + 3.65, .35, .3, 0x9a9fa2, 8) })
}
// La Yesera stands on a bank over calle Agustín Moriche, held by a green wall.
wall([[-1569, 1287], [-1561, 1277], [-1541, 1271.6], [-1519, 1270]].filter(q => roadGap(...q) > .3), 1.5, 0x648c69);

// ---------------------------------------------- covered court of the Caetaria
{
  const a = Math.atan2(2237 - 2251, 45), x = -92.2, z = 2254.4, P = axes(x, z, a), L = 47, W = 21, y = ground([P(-23, -10), P(23, -10), P(23, 10), P(-23, 10)]), top = y + 8.4;
  localObstacle([...P(-L / 2, -W / 2), ...P(L / 2, -W / 2), ...P(L / 2, W / 2), ...P(-L / 2, W / 2)], 'wall');
  slab([P(-L / 2, -W / 2), P(L / 2, -W / 2), P(L / 2, W / 2), P(-L / 2, W / 2)].flat(), '#9a9c93');
  site(x, z, detail => localFrame(x, z, a, () => {
    const l = L / 2, w = W / 2, S = 0xc3c9ca, side = (A, B, f) => { quad([A[0], y + 3.9, A[1]], [B[0], y + 3.9, B[1]], [B[0], top, B[1]], [A[0], top, A[1]], S, f); if (detail) { const n = Math.round(hypot(B[0] - A[0], B[1] - A[1]) / .5); for (let i = 0; i < n; i++) { const t = i / n, r = t + .12 / n * 2, q = 1.002; quad([(A[0] + (B[0] - A[0]) * t) * q, y + 3.9, (A[1] + (B[1] - A[1]) * t) * q], [(A[0] + (B[0] - A[0]) * r) * q, y + 3.9, (A[1] + (B[1] - A[1]) * r) * q], [(A[0] + (B[0] - A[0]) * r) * q, top, (A[1] + (B[1] - A[1]) * r) * q], [(A[0] + (B[0] - A[0]) * t) * q, top, (A[1] + (B[1] - A[1]) * t) * q], 0x9ca4a6, f) } } };
    side([-l, w], [l, w], 1); side([l, w], [l, -w], .94); side([l, -w], [-l, -w], .82); side([-l, -w], [-l, w], .88);
    for (const s of [-1, 1]) { quad([-l - .3, top, s * (w + .3)], [l + .3, top, s * (w + .3)], [l + .3, top + 1.5, 0], [-l - .3, top + 1.5, 0], 0xd9d0bf, s > 0 ? 1.04 : .92); tri([s * l, top, -w], [s * l, top, w], [s * l, top + 1.5, 0], S, .95); for (let i = 0; i < 7; i++) { const u = -l + L * (i + .5) / 7, h = t => top + .05 + 1.5 * (1 - t); quad([u, h(.75), s * w * .75], [u + 1, h(.75), s * w * .75], [u + 1, h(.3), s * w * .3], [u, h(.3), s * w * .3], 0x9d9482, 1) } }
    // Open below: posts, struts and white mesh.
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) { const u = -l + L * i / 8; box(u, y - 1, s * w, .18, 5, .18, 0xb9beb9); if (i < 8 && i % 2 === 0) quad([u, y, s * w], [u + .12, y, s * w], [u + 2.4, y + 3.9, s * w], [u + 2.28, y + 3.9, s * w], 0xb9beb9, .9) }
    if (detail) for (let v = .4; v < 3.9; v += .5) for (const s of [-1, 1]) { box(0, y + v, s * w, L, .025, .025, 0xe6e8e4); box(s * l, y + v, 0, .025, .025, W, 0xe6e8e4) }
  }));
  // Ochre wall of the school along Donantes de Sangre and 28 de Febrero.
  wall([[-65.6, 2238], [-62.6, 2262], [-68, 2268], [-108, 2281], [-124, 2286]].filter(q => roadGap(...q) > .4), 2.1, 0xb67f2c)
}

// White railings between ochre pillars along calle Batel, San García school.
wall([[-873, 2757], [-846, 2737], [-820, 2717]], .7, 0xe4dccb, { mesh: 1.9, ink: 0xe6e8e4, posts: 0xb67f2c, step: 3.4 });

// ------------------------------------- courts on the roof of the supermarket
{
  const C = [[-1034, 1116], [-949, 1144], [-961, 1171], [-1043, 1139]], y = C.map(q => elevation(...q)).sort((a, b) => a - b)[2] + 4.7 + .16, x = -996.8, z = 1142.6, a = Math.atan2(28, 85), L = 86, W = 22.6;
  site(x, z, detail => localFrame(x, z, a, () => {
    const l = L / 2, w = W / 2, line = (u, v, U, V) => { const d = hypot(U - u, V - v), nx = -(V - v) / d * .05, nz = (U - u) / d * .05; quad([u + nx, y + .05, v + nz], [U + nx, y + .05, V + nz], [U - nx, y + .05, V - nz], [u - nx, y + .05, v - nz], 0xf1efe6, 1) };
    for (let i = 0; i < 4; i++) { const u = -l + L * (i + .5) / 4, h = L / 8 - .5, k = w - 1; quad([u - h, y + .02, -k], [u + h, y + .02, -k], [u + h, y + .02, k], [u - h, y + .02, k], i % 2 ? 0xcfc4b3 : 0xc9bfae, 1);
      const e = h - .8, f = k - .6; for (const q of [[-e, -f, e, -f], [e, -f, e, f], [e, f, -e, f], [-e, f, -e, -f], [-e, 0, e, 0]]) line(u + q[0], q[1], u + q[2], q[3]); for (const s of [-1, 1]) { line(u - 2.4, s * f, u - 2.4, s * (f - 5)); line(u + 2.4, s * f, u + 2.4, s * (f - 5)); line(u - 2.4, s * (f - 5), u + 2.4, s * (f - 5)); box(u, y, s * (w - .7), .1, 3.5, .1, 0x4a6372); box(u, y + 2.9, s * (w - 1.2), 1.8, 1.05, .06, 0xf2f1ea); for (const g of [-1.5, 1.5]) box(u + g, y, s * (w - 1.3), .09, 2, .09, 0xf2f1ea); box(u, y + 1.95, s * (w - 1.3), 3.1, .09, .09, 0xf2f1ea) } }
    // Green posts and mesh all round, and lights above them.
    for (const [A, B] of [[[-l, -w], [l, -w]], [[l, -w], [l, w]], [[l, w], [-l, w]], [[-l, w], [-l, -w]]]) { const d = hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(d / 3.1); for (let i = 0; i < n; i++) box(A[0] + (B[0] - A[0]) * i / n, y, A[1] + (B[1] - A[1]) * i / n, .08, 3.1, .08, 0x2f6b52); for (let v = .1; v < 3.2; v += detail ? .6 : 1.45) box((A[0] + B[0]) / 2, y + v, (A[1] + B[1]) / 2, A[1] === B[1] ? d : .04, .035, A[1] === B[1] ? .04 : d, 0x7c9a8b); hub.front([A[0], y, A[1]], [B[0], y, B[1]], [B[0], y + 3, B[1]], [A[0], y + 3, A[1]], 64, d, 2, .55) }
    for (const u of [-32, -11, 11, 32]) for (const s of [-1, 1]) { cylinder(u, s * (w - .2), y, .07, 7, 0x9aa19f, 6); box(u, y + 7, s * (w - .2), 1.5, .4, .25, 0x4f5554) }
  }))
}
settle();

const others = hub.keepClear, KEEP = [[-1050, 1593, -1008, 1597, -996, 1650, -1031, 1655, -1042, 1610], [-44, 2396, 2, 2400, -9, 2461, -47, 2455], [-120, 2250, -73, 2234, -66, 2258, -110, 2275]];
hub.keepClear = (x, z) => KEEP.some(r => insideRing(x, z, r)) || !!others?.(x, z);
export { wall };
