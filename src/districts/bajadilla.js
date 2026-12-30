import { register } from '../core/hub.js';
import { PI, cos, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { box, cylinder, quad, tri } from '../scene/world.js';
import { palm } from '../scene/vegetation.js';
import { along, bushAt, fence, floorOf, islands, kerb, light, palmAt, treeAt } from './surkit.js';
import { bench, luck, site } from './campo.js';
register({ get bajadilla() { return bajadilla } });

// La Bajadilla: its squares, the walls round its yards and its two roundabouts.
// Outlines: OpenStreetMap (ODbL) and the PNOA orthophoto (IGN, CC BY 4.0).
// Colours, walls and furniture: by eye from Google Street View (2024 to 2026).
// Heights and the drawing of the sculpture are approximate.
const IRON = 0x3a3f40, ZINC = 0xb4bbbe;
const ring = (x, z, r, n = 14, k = 1) => Array.from({ length: n }, (_, i) => [x + r * cos(i * 2 * PI / n), z + r * k * sin(i * 2 * PI / n)]).flat();

// ------------------------------------------------------------ roundabouts
// Plaza de España: white fins that rise from a white drum and bend to a point.
const fins = (cx, cz) => (detail, level) => {
  const y = level(cx, cz), n = detail ? 9 : 4, WHITE = 0xf3f3f0;
  cylinder(cx, cz, y, 3.6, .55, 0xe4e4e0, detail ? 24 : 10); cylinder(cx, cz, y + .55, 3, .35, WHITE, detail ? 24 : 10);
  for (let k = 0; k < 6; k++) {
    const a = k * PI / 3 + .3, H = k % 2 ? 4 : 5.8, c = cos(a), s = sin(a);
    const at = (t, w, o) => { const r = 2.7 * (1 - t) ** 1.7 + .35 + (t > .82 ? (t - .82) * 3.2 : 0) + o; return [cx + c * r - s * w, y + .9 + H * t, cz + s * r + c * w] };
    for (let i = 0; i < n; i++) {
      const t = i / n, T = (i + 1) / n, w = .3 * (1 - t) + .07, W = .3 * (1 - T) + .07;
      for (const o of [0, .22]) quad(at(t, -w, o), at(t, w, o), at(T, W, o), at(T, -W, o), WHITE, o ? 1.05 : .86);
      for (const e of [-1, 1]) quad(at(t, w * e, 0), at(t, w * e, .22), at(T, W * e, .22), at(T, W * e, 0), WHITE, .94)
    }
  }
};
// The one of avenida Agua Marina: a worn blue apron, stones and one tall palm.
const oasis = (cx, cz) => (detail, level, R) => {
  const y = level(cx, cz), n = detail ? 28 : 12, r = R * .62;
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n, p = (q, t) => { const x = cx + q * cos(t), z = cz + q * sin(t); return [x, level(x, z) + .05, z] };
    quad(p(R, a), p(R, b), p(r, b), p(r, a), i % 7 ? 0x6fa3bd : 0xc9d2d2);
    tri(p(r, a), p(r, b), [cx, y + .5, cz], 0x6f7f48)
  }
  palm(cx, cz, 7.5);
  if (detail) for (let i = 0; i < 12; i++) { const a = i * PI / 6, q = r * .97, x = cx + q * cos(a), z = cz + q * sin(a); box(x, level(x, z), z, .8, .45, .6, 0xb3aa98, a) }
};
islands.push({ x: -1556.3, z: -135, color: 0xd9d8d2, dome: .02, draw: fins(-1556.3, -135) }, { x: -1662, z: 145.5, r: 11, near: 14, color: 0x7f8a58, dome: .03, draw: oasis(-1662, 145.5) });

// ------------------------------------------------------------ calle San José
// The white square over the car park: a bed of shrubs along the west, a blind
// wall and its rail over the lower street.
const SQUARE = [-1398.9, -178.2, -1379.3, -183.6, -1369.4, -144.7, -1396.6, -136.6];
floorOf(SQUARE, '#d9d6cc', { order: 7.1, edge: '#b9b4a6', wide: .3 });
const BED = [-1397.4, -176.4, -1391.6, -178, -1388.4, -160, -1387.6, -140.8, -1396, -138.6];
floorOf(BED, 'earth', { order: 7.15 }); kerb([...BED, BED[0], BED[1]], 0xd6d1c4, .22, .25);
for (const [x, z, r] of [[-1395, -173.6, 3.2], [-1393.6, -163, 3.4], [-1392.6, -156.4, 3], [-1392.4, -148.6, 3.8], [-1391, -143, 3]]) treeAt(x, z, r, 6.4, r > 3.1 ? 1 : 0, 1);
palmAt(-1392.2, -174.6, 2.6); for (const [x, z] of along([-1391.6, -171, -1389, -142], 2.6, 1)) bushAt(x, z, .7 + .5 * luck(x, z), .9);
for (const [x, z] of [[-1383, -172], [-1380.4, -160], [-1377.6, -150]]) { bench(x, z, 1.3); light(x + 3, z + 4, 'arm', 1.3, 5) }
fence([-1396.6, -136.4, -1382.6, -140.4, -1369.6, -144.4], { h: 1.25, t: .3, k: 0xdcc3ad, base: [.35, 0xb9a18d], rails: [[.5, .05], [.26, .04]], rail: 0x8f9796, post: [0x8f9796, 1, .05], step: 2.4 });
// Playground under the tall trees of the block next door.
floorOf([-1328, -120, -1314, -123.6, -1308.6, -113, -1319, -107], '#b4705c', { order: 7.2, edge: '#d3ccba' });
for (const [x, z, r] of [[-1340, -110.4, 5.4], [-1334.5, -98, 5], [-1345, -104, 4], [-1321, -104, 3.2], [-1294, -122, 3.8]]) treeAt(x, z, r, 9, 0, .95);
fence([-1352, -103, -1334, -92, -1322, -101, -1305, -112], { h: .5, t: .22, k: 0xb9b2a2, mesh: 1.5, post: [0x2c6a4b, 1, .06], step: 2.6 });

// -------------------------------------------------------- the health centre
// Red walls of pierced brick with a hedge on top, stepping down to the door.
const RED = { h: .95, t: .24, k: 0xb8463e, cap: [0xc75a4e, .03, .07], step: 2 };
fence([-1497.6, -236.4, -1495.9, -231.4], RED); fence([-1495.4, -228.4, -1494.4, -221.6], RED);
for (const [x, z] of along([-1496.6, -236, -1493.4, -221.6], 1.5, .5)) bushAt(x + 1, z, .75, 1.2);
fence([-1499, -243.6, -1484.6, -243.2], { h: .4, k: 0xc99a52, mesh: 1.4, post: [0x2c6a4b, 1, .06] });

// ------------------------------------------------------ calle Cid Campeador
// The cash and carry: green above, white below, a red and a green band between.
{
  const A = [-1624.4, -43.5], B = [-1592.6, -94.3], n = 10, d = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / d * .07, nz = (B[0] - A[0]) / d * .07;
  const g = [A, B].map(p => elevation(p[0] + nx * 20, p[1] + nz * 20)), at = (t, y) => [A[0] + (B[0] - A[0]) * t + nx, g[0] + (g[1] - g[0]) * t + y, A[1] + (B[1] - A[1]) * t + nz];
  site(-1608.5, -69, () => {
    for (let i = 0; i < n; i++) {
      const t = i / n, T = (i + 1) / n, band = (y, Y, c) => quad(at(t, y), at(T, y), at(T, Y), at(t, Y), c, 1);
      band(-.6, .8, 0xb09a8c); band(.8, 2.9, 0xf0efec); band(2.9, 3.3, 0x3d7a66); band(3.3, 3.7, 0xc0483e); band(3.7, 3.95, 0xf0efec); band(3.95, 4.15, 0x9a4a36); band(4.15, 6.9, 0x2f7763)
    }
    const door = (t, w, h, c) => { const e = w / d / 2, p = (u, y) => { const q = at(u, y); return [q[0] + nx, q[1], q[2] + nz] }; quad(p(t - e, -.3), p(t + e, -.3), p(t + e, h), p(t - e, h), c, .95) };
    door(.3, 4.4, 3.2, 0x2f7a4c); door(.46, 3.2, 2.8, 0x2c6b62); door(.72, 4, 3, 0x2c6b62)
  })
}
// The brick wall of the old school, painted over many times.
fence([-1604, -123.6, -1622, -129.4, -1637, -141.4, -1634, -147], { h: 2.3, t: .24, k: 0xcfc3b8, base: [.5, 0xa99a8e], step: 2.4 });

// The triangle inside the long blocks: worn lawns and a few trees.
for (const [x, z, r] of [[-1625.4, 28, 2.6], [-1631, 43, 2.4], [-1636.8, 55.6, 3], [-1618.6, 47, 3.2], [-1603.6, 54.4, 3.4], [-1615, 59, 2.2], [-1596, 48, 2.4], [-1610, 22, 2.2], [-1600, 30, 2.6]]) treeAt(x, z, r, 3 + 1.5 * r, 1, .95);
for (const [x, z, a] of [[-1620, 14, 1.3], [-1613, 38, -.5], [-1592, 60, .4]]) bench(x, z, a);
for (const [x, z] of [[-1617, 24], [-1604, 40.6], [-1590, 58], [-1629, 52]]) light(x, z, 'arm', .6, 5.6);

// ------------------------------------------------- calle Miguel Ángel Blanco
// The empty lot behind its zinc hoarding, the court under its ring of trees.
fence([-1803, -20.5, -1816, 41.5, -1795, 47, -1768, 52.6, -1760, 31, -1752.6, -20.5], { h: 2.05, t: .06, k: ZINC, rails: [[-.5, .05]], rail: 0x8f979a, post: [0x868e90, 1, .07], step: 2.6, smooth: 3 });
fence([-1803, -20.5, -1778, -22.6, -1752.6, -20.5], { h: 2.2, t: .24, k: 0xe9e6dc, base: [.4, 0xa9a294] });
for (const [x, z, r] of [[-1738.4, -4, 4.4], [-1728, -2.6, 4.4], [-1748.6, -2.6, 4], [-1749.8, 8.6, 4.4], [-1752, 16, 3.4], [-1754.3, 24.6, 4.6], [-1745.2, 31.4, 4.6], [-1737.2, 34.6, 3.8], [-1723.5, 36, 4.4], [-1713.2, 36, 4.6], [-1706, 3, 2.6], [-1722, -18, 4]]) treeAt(x, z, r, 6.6, r > 4 ? 0 : 1, .92);
for (const [x, z] of along([-1812, 47.6, -1772.6, 55.4, -1716, 70], 7.6, 3)) treeAt(x, z, 1.7 + .7 * luck(x, z), 4.4, 1, .92);
// Median of avenida Agua Marina: grass, old pepper trees, tipus and palms.
{
  const MID = [[-1906, 77], [-1868, 84], [-1826, 94.6], [-1796, 104], [-1762, 121], [-1735, 138], [-1712, 151], [-1698, 157]];
  for (const [x, z] of along(MID, 9.4, 4)) { const q = luck(x, z); if (q < .22) palmAt(x, z, 6.5 + 4 * q); else treeAt(x, z, 2.4 + 1.6 * q, 5 + 2.6 * q, q < .6 ? 0 : 1, .95) }
}
// Whitewashed blocks, once covered with painted advertisements.
fence([-1692, 167.4, -1668, 164.6, -1645, 158.4, -1636, 156.4], { h: 2.3, t: .22, k: 0xd8dad6, base: [.6, 0xa5a294] });
// The lawns at the foot of the aqueduct: washingtonias and one huge yucca.
for (const [x, z] of [[-1527, 121], [-1536, 113], [-1512, 123], [-1540, 104], [-1500, 122], [-1545, 95]]) palmAt(x, z, 8 + 3 * luck(x, z));
bushAt(-1520.4, 116.5, 2.6, 5.4); bushAt(-1518, 115, 2.2, 4.6); bushAt(-1522.6, 115.2, 2, 4.2);
floorOf(ring(-1717, 164, 8, 12, .5), 'lawn', { order: 6.9 });

const bajadilla = { SQUARE };
export { bajadilla };
