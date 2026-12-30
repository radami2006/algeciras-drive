import { hub, register } from '../core/hub.js';
import { PI, atan2, hypot, routes } from '../core/network.js';
import { groundOf } from '../roads/unpaved.js';
import { roadWidth } from '../scene/markings.js';
register({ get acerasnorte() { return acerasnorte } });

// Pavements of the north of Algeciras by quarter, noted by eye in Google Street
// View (images of 2014 to 2025) and drawn here from scratch: ochre paving
// blocks in San Bernabé, El Anteojo and Las Flores; square tiles in La Granja,
// San José Artesano, El Príncipe and by the bay; worn concrete in the old lanes
// of Las Colinas, La Juliana, Los Pinos and El Rinconcillo. One kind for each
// quarter: single streets may differ.
const QUARTERS = [
  // x0, z0, x1, z1, kind; the first that holds the middle of the street wins.
  [-2620, -1790, -1950, -1050, 'block'],
  [-2460, -1040, -1960, -640, 'block'],
  [-1960, -1060, -1250, -320, 'tile'],
  [-1420, -1900, -480, -1100, 'tile'],
  [-1700, -1500, -1420, -1230, 'tile'],
  [-1120, -2900, -400, -1900, 'tile'],
  [-2620, -2200, -1420, -1790, 'concrete'],
  [-3300, -1040, -2460, -480, 'concrete'],
  [-2900, -3420, -2150, -2200, 'concrete'],
  [-2150, -3420, -1290, -2200, 'concrete'],
  [-1700, -3950, 100, -2900, 'concrete']
];
// Colours stay warm: the ground shader takes neutral greys for asphalt.
const DRAW = {
  // Blocks laid in running bond, a little uneven in tone.
  block: [2.4, (g, n) => { for (let j = 0; j < 12; j++) for (let i = -1; i < 6; i++) { const q = (i * 7 + 12 * 7 + j * 5) % 11; g.fillStyle = q < 3 ? '#b7a382' : q < 7 ? '#ad9877' : '#a38e6e'; g.fillRect((i + j % 2 / 2) * n / 6, j * n / 12, n / 6 - 1.5, n / 12 - 1.5) } }, '#81705a'],
  // Tiles of forty centimetres with a dark joint and a groove across.
  tile: [1.6, (g, n) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i * 3 + j) % 4 ? '#b5a894' : '#ab9e8a'; g.fillRect(i * n / 4, j * n / 4, n / 4 - 2, n / 4 - 2); g.fillStyle = '#9c8f7b'; g.fillRect((i + .5) * n / 4 - 1, j * n / 4, 1.5, n / 4 - 2) } }, '#7d7262'],
  // Slabs cast in place, two and a half metres apart, with stains.
  concrete: [5, (g, n) => { g.fillStyle = '#b9ac96'; g.fillRect(0, 0, n - 2, n - 2); for (let i = 0; i < 26; i++) { const x = i * 73 % n, y = i * 131 % n; g.fillStyle = i % 2 ? '#a99c8640' : '#c5b9a450'; g.beginPath(); g.ellipse(x, y, 6 + i * 5 % 22, 4 + i * 3 % 12, i, 0, 7); g.fill() } g.fillStyle = '#968a76'; g.fillRect(n / 2, 0, 2, n) }, '#8a7e6b']
};
const tiles = {};
function pattern(c, kind, a, b) {
  const px = 192, [size, draw, joint] = DRAW[kind];
  if (!tiles[kind]) {
    const t = tiles[kind] = document.createElement('canvas'); t.width = t.height = px;
    const g = t.getContext('2d'); g.fillStyle = joint; g.fillRect(0, 0, px, px); draw(g, px)
  }
  const p = c.createPattern(tiles[kind], 'repeat');
  p.setTransform(new DOMMatrix().translate(...a).rotate(atan2(b[1] - a[1], b[0] - a[0]) * 180 / PI).scale(size / px));
  return p
}
// Streets with pavements, by the quarter of their middle; no motorways, slip
// roads, bridges or dirt tracks.
const mine = [];
for (const route of routes) {
  if (route.structure || route.highwayRef || route.lane || !route.parts?.length || groundOf(route.parts[route.parts.length >> 1])) continue;
  const m = route.parts[route.parts.length >> 1], q = QUARTERS.find(q => m.x > q[0] && m.z > q[1] && m.x < q[2] && m.z < q[3]);
  if (!q) continue;
  const s = route.parts[0], e = route.parts.at(-1), box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of route.parts) for (const [x, z] of [[p.x, p.z], [p.X, p.Z]]) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z) }
  mine.push({ route, kind: q[4], box, a: [s.x, s.z], b: [e.X, e.Z], ends: [] })
}
// Where two of these streets meet, the paving also turns the corner.
const corner = new Map(), at = p => Math.round(p[0]) + ',' + Math.round(p[1]);
for (const s of mine) for (const p of [s.a, s.b]) corner.set(at(p), (corner.get(at(p)) || 0) + 1);
for (const s of mine) for (const p of [s.a, s.b]) if (corner.get(at(p)) > 1) s.ends.push(p);
const before = hub.paintPavements;
hub.paintPavements = (c, x, z) => {
  before?.(c, x, z);
  c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
  for (const { route, kind, box, a, b, ends } of mine) {
    if (box[2] < x - 12 || box[0] > x + 132 || box[3] < z - 12 || box[1] > z + 132) continue;
    const w = roadWidth(route) + 3.8;
    c.strokeStyle = c.fillStyle = pattern(c, kind, a, hypot(b[0] - a[0], b[1] - a[1]) > 1 ? b : [a[0] + 1, a[1]]);
    c.lineWidth = w; c.stroke(route.path);
    for (const e of ends) { c.beginPath(); c.arc(...e, w / 2, 0, 7); c.fill() }
  }
  c.restore()
};
const acerasnorte = { streets: mine.length, QUARTERS };
export { acerasnorte };
