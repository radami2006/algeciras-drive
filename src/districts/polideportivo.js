import { PI, buildings, cos, hypot, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { localObstacle, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { hub } from '../core/hub.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { lamp, paint, pathOf, site } from './campo.js';
import { claim, letters, nave, settle } from './naves.js';

// The Doctor Juan Carlos Mateo sports centre, between Parque Hermanos Portilla
// and the streets of El Rinconcillo road: a low base with the great hall under a
// blue four-sided roof, the pool hall beside it under a blue gable, a small oval
// pool to the east and a row of courts to the north. Outline: OpenStreetMap; the
// two halls, the courts and the colours were drawn over the PNOA orthophoto.
// Heights, fronts and lettering are approximate.
const BASE = buildings.find(b => b[1].some((v, i) => !(i % 2) && Math.abs(v + 1041.4) < .06 && Math.abs(b[1][i + 1] + 1400.2) < .06))[1];
const HALL = [-1040.4, -1401, -999.3, -1416.4, -981.4, -1369, -1023.6, -1352.9], POOL = [-1018.9, -1345.7, -971.4, -1360, -961.8, -1336.8, -1010, -1319.6];
const BLUE = 0x8fa9c4, WALL = 0xd9d3c6, BAND = 0x3f6390;

claim(BASE, 4.2);
const { level } = nave(BASE, 4, { wall: 0xfff0d2, roof: 0xd8c6ac, trim: 0xc2ae90, plinth: 0xd8bf9a, skin: 0, bay: 0, panes: false, doors: false, windows: 3.4 });
const across = (P, f) => { for (let i = 0; i < 8; i += 2) f(P[i], P[i + 1], P[(i + 2) % 8], P[(i + 3) % 8]) };
const centre = P => [(P[0] + P[2] + P[4] + P[6]) / 4, (P[1] + P[3] + P[5] + P[7]) / 4];
function hall(P, H, rise, gable) {
  localObstacle(P, 'building', H);
  const [cx, cz] = centre(P);
  site(cx, cz, detail => {
    const y = level + 3.9, t = level + H;
    across(P, (x, z, X, Z) => {
      const d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d, s = Math.sign((x - cx) * -v + (z - cz) * u) || 1, nx = -v * s, nz = u * s;
      const at = (k, h, r = 0) => [x + u * k + nx * r, h, z + v * k + nz * r], light = .84 + .2 * (nz - nx * .4);
      const strip = (a, A, b, B, r, c) => quad(at(a, b, r), at(A, b, r), at(A, B, r), at(a, B, r), c, light);
      strip(0, d, y, t, 0, WALL); strip(0, d, t - .9, t + .1, .08, BAND);
      // A ribbon of glass under the eaves between concrete ribs.
      strip(1.5, d - 1.5, t - 3.1, t - 1.3, .06, 0x54707f);
      if (detail) for (let k = 1.5; k <= d - 1.4; k += (d - 3) / Math.round(d / 4.6)) strip(k - .16, k + .16, y, t - .9, .16, 0xc2bbac)
    });
    // The roof, with an overhang and its lighter ribs.
    const o = .9, E = []; for (let i = 0; i < 8; i += 2) { const d = hypot(P[i] - cx, P[i + 1] - cz); E.push([P[i] + (P[i] - cx) / d * o, t + .1, P[i + 1] + (P[i + 1] - cz) / d * o]) }
    const mid = (a, b, h) => [(a[0] + b[0]) / 2, h, (a[2] + b[2]) / 2], top = t + rise, F = [1, .9, .82, .94];
    if (gable) {
      const long = hypot(E[1][0] - E[0][0], E[1][2] - E[0][2]) > hypot(E[2][0] - E[1][0], E[2][2] - E[1][2]) ? E : [E[1], E[2], E[3], E[0]];
      const A = mid(long[0], long[3], top), B = mid(long[1], long[2], top);
      quad(long[0], long[1], B, A, BLUE, .92); quad(long[2], long[3], A, B, BLUE, 1.04); tri(long[3], long[0], A, WALL, .9); tri(long[1], long[2], B, WALL, .95);
      if (detail) for (let k = 1; k < 9; k++) for (const [p, q] of [[long[0], long[1]], [long[3], long[2]]]) {
        const f = k / 9, a = p.map((e, i) => e + (q[i] - e) * f), b = A.map((e, i) => e + (B[i] - e) * f), w = [(q[0] - p[0]) * .004, 0, (q[2] - p[2]) * .004];
        quad([a[0] - w[0], a[1] + .1, a[2] - w[2]], [a[0] + w[0], a[1] + .1, a[2] + w[2]], [b[0] + w[0], b[1] + .1, b[2] + w[2]], [b[0] - w[0], b[1] + .1, b[2] - w[2]], 0xb4c6d8)
      }
    } else {
      // Four slopes that stop at a small flat lantern.
      const L = E.map(e => [cx + (e[0] - cx) * .1, top, cz + (e[2] - cz) * .1]);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(E[i], E[j], L[j], L[i], BLUE, F[i]) }
      quad(...L, 0xc9d4de);
      if (detail) for (let i = 0; i < 4; i++) { const w = .35, a = E[i], b = L[i], p = -(b[2] - a[2]), q = b[0] - a[0], d = hypot(p, q); quad([a[0] - p / d * w, a[1] + .12, a[2] - q / d * w], [a[0] + p / d * w, a[1] + .12, a[2] + q / d * w], [b[0] + p / d * w, b[1] + .12, b[2] + q / d * w], [b[0] - p / d * w, b[1] + .12, b[2] - q / d * w], 0xb9c9d9) }
    }
  })
}
hall(HALL, 11.5, 4.2, false);
hall(POOL, 8.2, 2.4, true);
// The oval lantern over the small pool.
site(-962, -1367, detail => {
  const n = detail && !low ? 20 : 10, y = level + 4, P = (i, r, h) => { const a = i / n * 2 * PI, u = cos(a) * r * 9.5, v = sin(a) * r * 6.4; return [-962 + u * .5 - v * .86, h, -1367 + u * .86 + v * .5] };
  for (let i = 0; i < n; i++) { quad(P(i, 1, y), P(i + 1, 1, y), P(i + 1, 1, y + 1.7), P(i, 1, y + 1.7), 0xe3e6e6, .9 + .1 * sin(i)); quad(P(i, 1.05, y + 1.7), P(i + 1, 1.05, y + 1.7), P(i + 1, .5, y + 2.8), P(i, .5, y + 2.8), 0xb9cbdc); tri(P(i, .5, y + 2.8), P(i + 1, .5, y + 2.8), [-962, y + 3, -1367], 0x7fa0b8) }
});
// Its name on the front to the street.
letters('POLIDEPORTIVO JUAN CARLOS MATEO', -979.8, level + 2.95, -1329.5, .337, .942, 15, .95, '#2f5f9a');

// Three tennis courts and one for ball games, in a row along the north.
const TURN = -.35, COURTS = [[-1039, -1428.6, 15.4, 33, '#5d8a72', 2], [-1021.4, -1435, 15.4, 33, '#5d8a72', 2], [-1003.8, -1441.4, 15.4, 33, '#5d8a72', 2], [-984.5, -1447.8, 17, 31, '#9d5b4d', 1]];
const others = hub.keepClear;
hub.keepClear = (x, z) => x > -1062 && x < -960 && z > -1478 && z < -1400 && COURTS.some(([X, Z, w, d]) => {
  const u = (x - X) * cos(TURN) + (z - Z) * sin(TURN), v = (z - Z) * cos(TURN) - (x - X) * sin(TURN);
  return Math.abs(u) < w / 2 + 1.6 && Math.abs(v) < d / 2 + 1.6
}) || !!others?.(x, z);
paint([-1060, -1475, -950, -1300], 7, c => {
  c.fillStyle = '#b9ab95'; c.strokeStyle = '#b9ab95'; c.lineJoin = 'round'; c.lineWidth = 9; const q = pathOf(BASE); c.stroke(q);
  for (const [x, z, w, d, ink, kind] of COURTS) {
    c.save(); c.translate(x, z); c.rotate(TURN);
    c.fillStyle = '#8b8f86'; c.fillRect(-w / 2 - 1, -d / 2 - 1, w + 2, d + 2); c.fillStyle = ink; c.fillRect(-w / 2, -d / 2, w, d);
    c.strokeStyle = '#eeeee4'; c.lineWidth = .12;
    if (kind === 2) { c.strokeRect(-5.48, -11.9, 10.96, 23.8); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 4.1, -11.9); c.lineTo(s * 4.1, 11.9); c.moveTo(-4.1, s * 6.4); c.lineTo(4.1, s * 6.4); c.stroke() } c.beginPath(); c.moveTo(0, -6.4); c.lineTo(0, 6.4); c.stroke() }
    else { c.strokeRect(-7, -14, 14, 28); c.beginPath(); c.moveTo(-7, 0); c.lineTo(7, 0); c.stroke(); c.beginPath(); c.arc(0, 0, 1.8, 0, 7); c.stroke(); for (const s of [-1, 1]) c.strokeRect(-2.4, s > 0 ? 8.2 : -14, 4.8, 5.8) }
    c.restore()
  }
});
for (const [x, z, w, d, , kind] of COURTS) {
  const at = (u, v) => [x + u * cos(TURN) - v * sin(TURN), z + u * sin(TURN) + v * cos(TURN)];
  for (const s of [-1, 1]) { const [X, Z] = at(0, s * (d / 2 + .6)); solidBox(X, Z, w + 1.6, .2, TURN, 'wall') }
  site(x, z, detail => {
    const G = (u, v) => elevation(...at(u, v)), net = (u, v, U, V, y0, y1, c, step) => {
      const n = Math.max(1, Math.round(hypot(U - u, V - v) / step));
      for (let i = 0; i <= n; i++) { const p = at(u + (U - u) * i / n, v + (V - v) * i / n); cylinder(p[0], p[1], elevation(...p) - .2, .045, y1 + .2, 0x5f6d66, 5) }
      if (detail) for (let y = y0; y <= y1 + .01; y += (y1 - y0) / 5) { const a = at(u, v), b = at(U, V), A = elevation(...a) + y, B = elevation(...b) + y; quad([a[0], A, a[1]], [b[0], B, b[1]], [b[0], B + .035, b[1]], [a[0], A + .035, a[1]], c) }
    };
    for (const s of [-1, 1]) net(-w / 2 - .7, s * (d / 2 + .6), w / 2 + .7, s * (d / 2 + .6), .1, 3.2, 0x6f7d76, 4);
    if (kind === 2) net(-6.2, 0, 6.2, 0, .1, .95, 0xe6e6de, 12.4);
    else for (const s of [-1, 1]) { const [X, Z] = at(0, s * 14.8), y = G(0, s * 14.8); cylinder(X, Z, y - .2, .09, 3.3, 0x4d5a63, 6); const [U, V] = at(0, s * 14); box(U, y + 2.9, V, 1.8, 1.05, .06, 0xeceae2, TURN) }
  })
}
for (const [x, z] of [[-1049, -1452], [-1012, -1460], [-972, -1466], [-1044, -1340], [-990, -1306], [-948, -1330], [-949, -1385]]) lamp(x, z);
settle();
