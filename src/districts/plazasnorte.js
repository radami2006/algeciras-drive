import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { insideRing } from '../core/roam.js';
import { box, cylinder } from '../scene/world.js';
import { shrub } from '../scene/vegetation.js';
import { ID, sheet } from '../scene/barrios.js';
import { bench, lamp, luck, paint, pathOf, roadGap, site, tree } from './campo.js';
import { fence, trace, wall } from './trazos.js';
register({ get plazasnorte() { return plazasnorte } });

// The squares of San Bernabé, El Anteojo and Las Flores as they are: Picasso
// and Pangea, two ovals of yellow earth inside rings of pale slabs; Agua
// Clara, a garden behind brick piers in the middle of a car park; El Querer, a
// small roundabout with three hedges. Outlines: OpenStreetMap (ODbL); rings,
// beds, hedges and trees: PNOA orthophoto (IGN, CC BY 4.0); fronts and plants
// by eye from Google Street View (images up to 2025), none of them included.
// Benches and lamps are where the orthophoto lets one guess them.
const EARTH = '#d3b98b', SLAB = '#c3bdb0', JOINT = '#8f8a7e', SOIL = '#a9906d', DRY = '#b7a27a';
const ellipse = (x, z, a, b, turn, n = 40) => Array.from({ length: n }, (_, i) => { const t = i * 2 * PI / n, u = a * cos(t), v = b * sin(t); return [x + u * cos(turn) - v * sin(turn), z + u * sin(turn) + v * cos(turn)] }).flat();
const areas = [];
const boundsOf = p => { let b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) b = [min(b[0], p[i]), min(b[1], p[i + 1]), max(b[2], p[i]), max(b[3], p[i + 1])]; return b };
const grow = (b, r) => [b[0] - r, b[1] - r, b[2] + r, b[3] + r];
// A clipped hedge along a line, one piece, its top level over each stretch.
function hedge(points, w = .9, h = 1) {
  const T = trace(points), L = T.L;
  T.solid(0, L, -w / 2, w / 2);
  T.run(0, L, 6, (a, b) => {
    const i = T.seg((a + b) / 2), y = t => elevation(...T.at(t, 0)), n = max(1, (b - a) / 1.7);
    for (const r of [-w / 2, w / 2]) sheet(T.point(a, y(a) - .3, r, i), T.point(b, y(b) - .3, r, i), T.point(b, y(b) + h, r, i), T.point(a, y(a) + h, r, i), ID.hedge, n, 1, 0xffffff, r > 0 ? 1 : .82);
    sheet(T.point(a, y(a) + h, -w / 2, i), T.point(b, y(b) + h, -w / 2, i), T.point(b, y(b) + h, w / 2, i), T.point(a, y(a) + h, w / 2, i), ID.hedge, n, .6, 0xffffff, 1.12);
    for (const [t, on] of [[a, a < .1], [b, b > L - .1]]) if (on) sheet(T.point(t, y(t) - .3, -w / 2, i), T.point(t, y(t) - .3, w / 2, i), T.point(t, y(t) + h, w / 2, i), T.point(t, y(t) + h, -w / 2, i), ID.hedge, .6, 1, 0xffffff, .9)
  })
}
// An oval square: outer ring of slabs, earth cut by radial bands, a second
// ring round the beds in the middle.
function oval({ outline, x, z, a, b, turn, core, beds, spokes, palms = [], shade = [], hedges = [], benches = 10, lamps = 8 }) {
  areas.push(outline);
  const E = k => pathOf(ellipse(x, z, a + k, b + k, turn)), C = k => pathOf(ellipse(x, z, core[0] + k, core[1] + k, turn));
  paint(grow(boundsOf(outline), 1), 4, c => {
    c.fillStyle = DRY; c.fill(pathOf(outline));
    c.fillStyle = SLAB; c.fill(E(0)); c.fillStyle = EARTH; c.fill(E(-2.3));
    c.save(); c.clip(E(0)); c.lineCap = 'butt';
    for (let i = 0; i < spokes; i++) { const t = (i + .4) * 2 * PI / spokes, u = [cos(t) * a, sin(t) * b], p = [x + u[0] * cos(turn) - u[1] * sin(turn), z + u[0] * sin(turn) + u[1] * cos(turn)]; for (const [w, k] of [[1.5, JOINT], [1.3, SLAB]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x + (p[0] - x) * .3, z + (p[1] - z) * .3); c.lineTo(...p); c.stroke() } }
    c.restore();
    c.fillStyle = SLAB; c.fill(C(2.1)); c.fillStyle = EARTH; c.fill(C(0));
    c.strokeStyle = JOINT; c.lineWidth = .12;
    for (const p of [E(-.06), E(-2.3), C(2.1), C(0)]) c.stroke(p);
    c.lineWidth = .05; c.stroke(E(-1.15)); c.stroke(C(1));
    c.setLineDash([.05, 1.15]); c.lineWidth = 2.2; c.stroke(E(-1.15)); c.lineWidth = 2; c.stroke(C(1.05)); c.setLineDash([]);
    for (const r of beds) { const q = pathOf(ellipse(...r)); c.fillStyle = SOIL; c.fill(q); c.strokeStyle = '#d8d0bf'; c.lineWidth = .3; c.stroke(q) }
  });
  hedges.forEach(h => hedge(h));
  for (const [X, Z] of palms) tree(X, Z, 'palm', luck(X, Z)); for (const [X, Z] of shade) if (roadGap(X, Z) > .8) tree(X, Z, 'shade', luck(X, Z));
  for (const [X, Z, A, B, t] of beds) for (let i = 0; i < 9; i++) { const q = i * 2.4, r = Math.sqrt(luck(i, X)) * .8, u = A * r * cos(q), v = B * r * sin(q), p = [X + u * cos(t) - v * sin(t), Z + u * sin(t) + v * cos(t)]; site(...p, detail => { if (detail) shrub(p[0], elevation(...p), p[1], .7 + .5 * luck(p[0]), .6 + .5 * luck(p[1]), detail) }) }
  const on = (t, k) => { const u = (a + k) * cos(t), v = (b + k) * sin(t); return [x + u * cos(turn) - v * sin(turn), z + u * sin(turn) + v * cos(turn)] };
  for (let i = 0; i < benches; i++) { const t = (i + .5) * 2 * PI / benches, p = on(t, -3), q = on(t + .05, -3); if (roadGap(...p) > 1.5) bench(p[0], p[1], atan2(q[1] - p[1], q[0] - p[0])) }
  for (let i = 0; i < lamps; i++) { const p = on((i + .15) * 2 * PI / lamps, -.6); if (roadGap(...p) > 1) lamp(...p) }
}

oval({
  outline: [-2228.2, -1595.4, -2214.4, -1599.5, -2198.3, -1599.6, -2190.4, -1596.8, -2185.5, -1590, -2184.8, -1583.7, -2176.7, -1576.4, -2180.4, -1566.5, -2173.2, -1556.5, -2186.8, -1547.8, -2199.9, -1553.8, -2212.8, -1551.6, -2227.6, -1545.5, -2244.4, -1554.8, -2232.9, -1562.6, -2241.1, -1571.6, -2242.7, -1578.7, -2239.4, -1587.2],
  x: -2213.7, z: -1580.7, a: 30.5, b: 19, turn: -.09, core: [14, 7.4], spokes: 18,
  beds: [[-2212.7, -1583.2, 10.5, 4.6, -.08], [-2231.2, -1579.7, 5.2, 7.2, .1], [-2196.2, -1585.7, 4.4, 6.8, -.2]],
  palms: [[-2233.2, -1581.7], [-2230.7, -1576.7], [-2232.7, -1574.1], [-2221.2, -1583.2], [-2209.7, -1586.7], [-2196.2, -1589.7], [-2195.2, -1584.7]],
  shade: [[-2202.2, -1578.2], [-2225.2, -1574.7], [-2214.2, -1563.7], [-2207.2, -1560.7], [-2203.2, -1557.7], [-2232.2, -1557.7], [-2223.7, -1557.7], [-2185.2, -1580.7], [-2233.2, -1564.7]],
  hedges: [[[-2225.2, -1560.3], [-2210.2, -1560.3], [-2205.7, -1561.5]], [[-2205.2, -1562.3], [-2198.7, -1565.9]], [[-2195.7, -1567.7], [-2190.2, -1572.1]], [[-2185.7, -1575.3], [-2184.2, -1580.1]]]
});
oval({
  outline: [-2464, -1285.6, -2470.6, -1296.3, -2472, -1311.2, -2467.7, -1326.8, -2461.5, -1336.8, -2454.3, -1340.4, -2440.7, -1339.2, -2432.3, -1342.6, -2427.1, -1328.8, -2419.3, -1323.8, -2425.8, -1298.5, -2431.2, -1272.3, -2443.2, -1273.8, -2455.6, -1265.5, -2453.6, -1277],
  x: -2455, z: -1309.6, a: 30.5, b: 16.5, turn: PI / 2 + .04, core: [15.5, 7.6], spokes: 16,
  beds: [[-2455.6, -1312.6, 11, 5.6, PI / 2], [-2452.9, -1331.6, 7, 5, 0], [-2456.9, -1293.6, 6, 4.4, .1]],
  palms: [[-2455.4, -1333.6], [-2451.9, -1332.1], [-2448.9, -1332.6], [-2455.9, -1319.6], [-2456.2, -1313.1], [-2457.9, -1294], [-2454.4, -1293.2]],
  shade: [[-2434.4, -1314.6], [-2430.4, -1318.1], [-2432.4, -1303.6], [-2434.9, -1283.6], [-2463.9, -1309.1], [-2464.4, -1318.6], [-2460.9, -1330.1]],
  hedges: [[[-2439, -1328.6], [-2432.9, -1338.6]], [[-2437.2, -1320.6], [-2436.8, -1312.6]], [[-2437.4, -1301.6], [-2440.9, -1290.6], [-2444.9, -1286.2]]]
});

// ---- plaza Agua Clara: a planted square with clipped corners behind a low
// brick wall with piers and three black rails.
{
  const G = [[-1590.6, -1267.4], [-1593.6, -1267], [-1601.6, -1274.4], [-1601.8, -1276.4], [-1600.7, -1278], [-1595.1, -1283.6], [-1593.4, -1284.5], [-1591.2, -1284.7], [-1584.6, -1278.6], [-1583.8, -1276.2], [-1584.8, -1273.6]], flat = G.flat(), BRICK = 0xa24f38;
  areas.push(flat);
  paint(grow(boundsOf(flat), 3), 4, c => { c.strokeStyle = '#b3aea3'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke(pathOf(flat)); c.fillStyle = '#7d6b4c'; c.fill(pathOf(flat)) });
  wall([...G, G[0]], { h: .42, color: BRICK, cap: 0xb5614a, w: .26, reach: 15 });
  const T = fence([...G, G[0]], { h: .62, plinth: .42, plinthColor: BRICK, color: 0x1f2426, kind: 'rails', rows: 2, every: 2.8, reach: 15 });
  for (let s = 0; s < T.L; s += 2.8) { const [x, z] = T.at(s), i = T.seg(s), pot = floor(s / 2.8) % 3 === 0; site(x, z, detail => { const y = elevation(x, z); box(x, y - .4, z, .36, 1.62, .36, BRICK, T.angle(i)); box(x, y + 1.22, z, .44, .07, .44, 0xc07a60, T.angle(i)); if (pot) { cylinder(x, z, y + 1.29, .17, .22, 0xa8553c, 8); if (detail) shrub(x, y + 1.5, z, .34, .3, detail) } }) }
  for (const [x, z] of [[-1594.6, -1282.2], [-1586.4, -1275.4]]) tree(x, z, 'palm', .95);
  for (const [x, z] of [[-1592.5, -1269.4], [-1588.6, -1272.6], [-1596, -1273.4], [-1599.4, -1276.6], [-1595.4, -1280.2], [-1589.6, -1280], [-1594, -1276.4]]) tree(x, z, 'orange', luck(x, z));
  for (let i = 0; i < 34; i++) { const x = -1604 + 26 * luck(i, 3), z = -1288 + 30 * luck(i, 7); if (insideRing(x, z, flat) && G.every(q => hypot(q[0] - x, q[1] - z) > 1.4)) site(x, z, detail => { if (detail) shrub(x, elevation(x, z), z, .8 + .4 * luck(i, 9), .85, detail) }) }
}
// ---- plaza del Querer: three curved hedges round a patch of brick.
{
  const X = -1626.7, Z = -1318.6;
  areas.push(ellipse(X, Z, 5, 5, 0, 16));
  paint([X - 6, Z - 6, X + 6, Z + 6], 6, c => { for (const [r, k] of [[4.9, '#d8d3c7'], [4.5, '#8f7f5c'], [2.1, '#b78f79']]) { c.fillStyle = k; c.beginPath(); c.arc(X, Z, r, 0, 7); c.fill() } });
  for (let k = 0; k < 3; k++) hedge(Array.from({ length: 7 }, (_, i) => { const t = k * 2.094 + .25 + i * .26; return [X + 3.3 * cos(t), Z + 3.3 * sin(t)] }), .9, .75)
}

const boxes = areas.map(p => [boundsOf(p), p]);
const free = hub.keepClear;
hub.keepClear = (x, z) => boxes.some(([b, p]) => x > b[0] && z > b[1] && x < b[2] && z < b[3] && insideRing(x, z, p)) || !!free?.(x, z);
const plazasnorte = { areas };
export { plazasnorte, hedge, ellipse };
