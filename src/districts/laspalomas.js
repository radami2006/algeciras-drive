import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, buildings, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing, solidBox, solidCircle } from '../core/roam.js';
import { T, box, cylinder, quad, tri } from '../scene/world.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { luck, open, paint, pathOf, roadGap, site, tree } from './campo.js';
import { claim } from './naves.js';
import { fence, trace } from './trazos.js';
register({ get laspalomas() { return laspalomas } });

// The shopping centre of Las Palomas, on its shelf over the A-7: a white
// hypermarket with an orange band round its western corner, a glass pyramid
// over the doors and, along the south, an arcade of white piers that stand
// above the roof with steel pergolas behind. Outline: OpenStreetMap (ODbL);
// roof, pergolas, panels and car park: PNOA orthophoto (IGN, CC BY 4.0);
// fronts by eye from Google Street View (images of 2022 to 2026), none of
// them included. The names are of this game. Heights are approximate.
const WHITE = 0xebe9e2, ORANGE = 0xb9582c, STEEL = 0xaab0b2;
const RING = [[-1905.8, -1545.2], [-1718.3, -1620.2], [-1695.7, -1564.1], [-1714.1, -1556.7], [-1704.8, -1533.6], [-1724.4, -1531], [-1768.3, -1513], [-1842.5, -1482.5], [-1873.8, -1466]];
for (const [x, z] of [[-1801.8, -1550.7], [-1861.8, -1475.7], [-1761.7, -1530.7], [-1716.7, -1545.7]]) { const b = buildings.find(([, p]) => insideRing(x, z, p)); if (b) claim(b[1], 9) }
const LEVEL = max(...[[-1873.8, -1462.7], [-1891.9, -1510.7], [-1801.8, -1490.7]].map(q => elevation(...q))), TOP = LEVEL + 8.4;
const W = trace([RING[8], RING[0]], -1), S = trace(RING.slice(4).reverse(), 1), N = trace(RING.slice(0, 5), -1);
const wallOf = (P, from, to, side) => P.run(from, to, 9, (a, b, detail) => {
  P.wall(a, b, t => min(LEVEL, elevation(...P.at(t, 1))) - 1.5, TOP, WHITE); P.wall(a, b, TOP - .16, TOP + .12, 0xc9c9c3, .05); P.flat(a, b, TOP + .12, .05, -.5, 0xd8d8d2);
  if (detail) { P.wall(a, a + .05, LEVEL, TOP, 0xd1d0c9, .012); for (let y = LEVEL + 1.4; y < TOP; y += 1.4) P.wall(a, b, y, y + .035, 0xd6d5ce, .012) }
});
wallOf(W, 26, W.L); wallOf(N, 0, N.L);
// ---- the doors: a glazed corner under the orange band
const CORNER = 26, BACK = 5;
for (const [P, L] of [[W, CORNER], [S, 31.1]]) P.run(0, L, 6.5, (a, b, detail) => {
  P.wall(a, b, LEVEL + 4.2, TOP + 1.3, ORANGE, .35); P.flat(a, b, TOP + 1.3, .35, -.4, 0xcf6d3c); P.wall(a, b, TOP, TOP + 1.3, 0x9b4a26, -.4, .8);
  P.flat(a, b, LEVEL + 4.2, .35, -BACK, 0xd9d6cc, .8);
  if (detail) { P.wall(a, a + .05, LEVEL + 4.2, TOP + 1.3, 0x99461f, .36); P.wall(a, b, LEVEL + 6.6, LEVEL + 6.65, 0x99461f, .36) }
  P.pane(max(a, BACK), max(b, BACK), LEVEL - .1, LEVEL + 3.2, 27, 1, 1, 0xffffff, -BACK, luck(a, 3)); P.wall(max(a, BACK), max(b, BACK), LEVEL + 3.2, LEVEL + 4.2, 0x3a4042, -BACK);
});
for (const [P, t] of [[W, 25.6], [S, 30.7]]) { const q = P.at(t, -2.4); site(...q, () => P.cheek(t, LEVEL - 1, LEVEL + 4.2, .3, -BACK, WHITE)) }
for (const [P, t] of [[W, .6], [W, 13], [S, 10], [S, 20]]) { const q = P.at(t, -.4); site(...q, detail => cylinder(q[0], q[1], LEVEL - 1, .28, 5.2, 0xd8d5cb, detail ? 12 : 6)) }
const P0 = [-1866.8, -1481.2]; site(...P0, detail => { // pyramid of glass on its white kerb
  const a = -.38, u = cos(a), v = sin(a), R = 6, q = [[-R, -R], [R, -R], [R, R], [-R, R]].map(([i, j]) => [P0[0] + u * i - v * j, P0[1] + v * i + u * j]), Y = TOP + .5, H = TOP + 6.4;
  box(P0[0], TOP, P0[1], 12.6, .5, 12.6, 0xe5e4de, a);
  q.forEach((e, i) => { const f = q[(i + 1) % 4]; tri([e[0], Y, e[1]], [f[0], Y, f[1]], [P0[0], H, P0[1]], [0x9dbac4, 0xbcd3da, 0xcfe1e6, 0x88a5b0][i]); if (detail) for (let k = 0; k <= 5; k++) { const m = [e[0] + (f[0] - e[0]) * k / 5, e[1] + (f[1] - e[1]) * k / 5]; quad([m[0], Y + .02, m[1]], [m[0] + .1, Y + .02, m[1] + .04], [P0[0] + .05, H + .02, P0[1]], [P0[0], H + .02, P0[1]], 0xf0f1ee) } })
});
// ---- the arcade: piers of white block, taller towards the east end
S.run(31.1, S.L, 8.4, (a, b, detail, k) => {
  S.wall(a, b, LEVEL - 1.5, TOP - 1.2, WHITE, -7); S.pane(a + .6, b - .5, LEVEL - .05, LEVEL + 3, 27, 1, 1, 0xffffff, -6.95, luck(k, 8));
  S.wall(a, b, LEVEL + 3.3, LEVEL + 4.1, [0x2c4d86, 0xb7432f, 0x2f7a57, 0xe0a13a, 0x3b3f42][k % 5], -6.9);
  S.slope(a, b, TOP - 1.2, -7, TOP - 1.5, -.4, 0xc9c7bd); S.wall(a, b, TOP - 2.6, TOP - 1.3, WHITE, -.4);
  const h = TOP + (k > 11 ? 5.4 : k % 4 === 1 ? 2.6 : 1.7), w = k > 11 ? 3.2 : 1.7;
  S.bar(a, a + w, LEVEL - 1.2, h, -1.5, .5, 0xf2f1ec, true);
  if (detail) for (let y = LEVEL + .6; y < h; y += .6) S.wall(a, a + w, y, y + .03, 0xd2d1ca, .52);
  // Steel trusses over the passage.
  S.bar(a + w + .3, a + w + .48, TOP - .7, TOP - .5, -7, .3, 0x8d5a40); S.bar(a + w + .3, a + w + .48, TOP - 1.2, TOP - 1.05, -7, .3, 0x8d5a40);
  S.solid(a, a + w, -1.5, .5)
});
// ---- roof
{
  const v = RING.map(([x, z]) => new T.Vector2(x, z));
  for (const t of T.ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => RING[i]); site((q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3, () => tri(...q.map(e => [e[0], TOP, e[1]]), 0xc0bfb9)) }
  const a = atan2(-75, 187.3), u = cos(a), w = sin(a), at = (s, t) => [-1905.8 + u * s - w * t, -1545.2 + w * s + u * t];
  for (let j = 0; j < 13; j++) for (let i = 0; i < 31; i++) {
    const s = 9 + i * 6.1, t = 7 + j * 5.7, q = at(s, t);
    if (!insideRing(q[0], q[1], RING.flat()) || s < 27 && t < 42 || luck(i, j * 3) < .34 || t > 71 && s > 48) continue;
    site(...q, detail => { for (let k = 0; k < (detail ? 3 : 1); k++) { const e = at(s, t - 1.5 + k * 1.6), d = detail ? .7 : 2.2, p = (m, n, y) => [e[0] + u * m - w * n, TOP + y, e[1] + w * m + u * n]; quad(p(-2.3, -d, .55), p(2.3, -d, .55), p(2.3, d, .2), p(-2.3, d, .2), 0x2a3450) } })
  }
  for (const [s, t, W0, D, h, c] of [[14, 22, 24, 30, .5, 0xeeeeea], [48, 13, 14, 9, 2.4, 0x9fa5a4], [191, 14, 20, 22, .6, 0xf1f1ed], [80, 34, 5, 4, 1.8, 0xe6e6e0], [110, 40, 5, 4, 1.8, 0xe6e6e0], [140, 22, 5, 4, 1.8, 0xe6e6e0], [168, 34, 5, 4, 1.8, 0xe6e6e0]]) { const q = at(s, t); if (insideRing(...q, RING.flat())) site(...q, () => box(q[0], TOP, q[1], W0, h, D, c, a)) }
}
const label = (P, t, y, r, w, h, text, color, style, back) => { const q = P.at(t, r), i = P.seg(t); waterfrontLabel(q[0], q[1], P.angle(i) + (P.side < 0 ? PI : 0), 0, y - elevation(...q), 0, w, h, text, color, style, back) };
label(S, 9, LEVEL + 7, .4, 9, 2, 'HIPER ROMPEOLAS', '#ffffff', '900', '#1b4e9b'); label(W, 17, LEVEL + 7, .4, 8, 1.8, 'LAS PALOMAS', '#fff4e6', '700');
label(S, 62, TOP + 2.6, -.5, 17, 3, 'Hiper Rompeolas', '#1b4e9b', '900'); label(W, 36, LEVEL + 5.9, .06, 5, 2.2, 'OUTLET', '#f1d24a', '900', '#24355c');
label(S, 118, TOP + 2.2, -.5, 14, 2.2, 'Las Palomas', '#b9582c', '700');

// ------------------------------------------------------------- the car park
// The avenue through the middle: trees in raised kerbs between two lanes, a
// zebra path on either side, and lamps with four arms.
const AVE = trace([[-2005, -1410.6], [-1961.9, -1427.1], [-1887.9, -1454.2]]);
const kerbs = [];
for (let t = 6; t < AVE.L - 4; t += 7.6) for (const r of [-2.6, 2.6]) { const [x, z] = AVE.at(t, r); if (open(x, z, .6, .4)) kerbs.push([x, z, AVE.angle(AVE.seg(t)), t]) }
for (const [x, z, a, t] of kerbs) { site(x, z, detail => { const y = elevation(x, z); box(x, y - .3, z, 2.2, .72, 1.1, 0xcfcabc, a); if (detail) box(x, y + .42, z, 1.9, .03, .8, 0x6b573d, a) }); if (t % 2 < 1.3) tree(x, z, 'orange', luck(x, z)) }
paint([-2012, -1470.7, -1881.9, -1395.6], 7, c => { c.lineCap = 'butt'; for (const r of [-9.6, 9.6]) { const p = [0, .5, 1].flatMap(k => AVE.at(AVE.L * k, r)); c.strokeStyle = '#e2dfd5'; c.lineWidth = 2.2; c.setLineDash([.5, .5]); c.stroke(pathOf(p, false)); c.setLineDash([]) } const q = [0, .5, 1].flatMap(k => AVE.at(AVE.L * k, 0)); c.strokeStyle = '#b9b2a4'; c.lineWidth = 6.4; c.stroke(pathOf(q, false)) });
const tall = (x, z) => { if (!open(x, z, .5, .6)) return; solidCircle(x, z, .16); site(x, z, detail => { const y = elevation(x, z); cylinder(x, z, y, .13, 11, 0xc9cdca, detail ? 8 : 4); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4; box(x + cos(a) * .8, y + 10.9, z + sin(a) * .8, 1.6, .07, .07, 0xc9cdca, a); box(x + cos(a) * 1.7, y + 10.8, z + sin(a) * 1.7, .8, .18, .36, 0xe5e5dd, a) } }) };
for (const q of [[-1992, -1392.6], [-1951.9, -1375.6], [-1906.9, -1385.6], [-1977, -1432.6], [-1936.9, -1462.7], [-1966.9, -1470.7], [-1926.9, -1415.6], [-1863.8, -1412.6], [-1946.9, -1505.7], [-1906.9, -1490.7], [-1829.8, -1455.7], [-1787.8, -1475.7], [-1746.7, -1495.7], [-1961.9, -1400.6], [-1926.9, -1352.6]]) tall(...q);
// Stone blocks before the doors, and trolleys in their glass shed.
for (let i = 0; i < 8; i++) { const x = -1880 + i * 1.1, z = -1470 + i * 2.6; if (open(x, z, .5, .3)) { solidBox(x, z, .8, .8, .3); site(x, z, () => box(x, elevation(x, z) - .3, z, .8, 1.05, .8, 0xd6d1c4, .3)) } }
{ const [x, z] = W.at(14, 4.5); if (open(x, z, 2, .6)) { solidBox(x, z, 9, 2.6, W.angle(0)); site(x, z, detail => { const y = elevation(x, z), a = W.angle(0), P = (i, j) => [x + cos(a) * i - sin(a) * j, z + sin(a) * i + cos(a) * j]; for (const i of [-4.4, -1.5, 1.5, 4.4]) for (const j of [-1.3, 1.3]) { const q = P(i, j); box(q[0], y - .2, q[1], .08, 2.5, .08, 0x24292c) } box(x, y + 2.3, z, 9.2, .1, 2.9, 0x3a4246, a); if (detail) for (let i = -4; i < 4.2; i += .5) for (const j of [-.7, .7]) { const q = P(i, j); box(q[0], y + .35, q[1], .09, .6, 1, 0x8fa0b5, a) } }) } }
// The mesh fence and the palms of the bank over the motorway.
fence([[-1703.2, -1523.4], [-1737, -1502.4], [-1771, -1479.4], [-1807, -1451.7], [-1830.8, -1432.6], [-1844.8, -1413.6], [-1863.8, -1386.6]], { h: 2, kind: 'mesh', color: 0xa7aca9, reach: 15 });
for (let i = 0; i < 40; i++) { const t = luck(i, 5), x = -1845 + 130 * t + 10 * luck(i, 8), z = -1385 - 100 * t + 24 * (luck(i, 2) - .2); if (roadGap(x, z) > 5 && open(x, z, .6, 5)) tree(x, z, 'palm', .3 + .6 * luck(i, 4)) }

const laspalomas = { LEVEL, TOP };
export { laspalomas };
