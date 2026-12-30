import { hub, register } from '../core/hub.js';
import { roofTone } from '../core/roofs.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, blob, box, cylinder, disc, polygon, quad, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { planOf, roofOnly } from '../scene/barrios.js';
import { crown } from '../scene/shadetrees.js';
import { palm } from '../scene/vegetation.js';
import { centro } from './centrohistorico.js';
import { rowOf } from './muestras.js';
import { bench, luck, open, paint, pathOf, roadGap, site, tables } from './campo.js';
import { arch, coats, find, finial, models } from './campohitos.js';
register({ get sanroque() { return sanroque } });

// The town of San Roque: whitewashed houses under tile, the church of Santa
// Maria la Coronada on its chequered square, plaza de Armas, the bullring of
// 1853, the barracks that are now the town hall and the Alameda. Noted in
// December 2026 in Google Street View (images of 2014 to 2025, only by eye);
// plans from the cadastre and OpenStreetMap (ODbL), the place of trees, stalls
// and paving from the PNOA orthophoto and heights from the PNOA-LiDAR surface
// model (Instituto Geografico Nacional, CC BY 4.0). Doors and windows of each
// house, the carving of the portal and the number of tables are approximate.
const LIME = 0xf6f3ea, WHITE = 0xf8f6f0, STONE = 0xc8b48e, OCHRE = 0xdcb566, TILE = 0xa3735a, IRON = 0x25282a, MARBLE = 0xd8d2c6, GARNET = 0x8c2a2c, DARK = 0x23262a;

// ------------------------------------------------------------------ the houses
// Limits of the town: north of the A-7. Walls are white almost everywhere; what
// changes from door to door is the painted band round the openings.
const inTown = (x, z) => x > 4735 && x < 5345 && z < -8560 && !(x < 4900 && z > -8600);
const inWest = (x, z) => x > 4240 && x <= 4735 && z < -8960;
const TRADE = /General Lacy|San Felipe|Plaza de Armas|Plaza de la Iglesia|Plaza de Andaluc|Coronel Moscoso/;
const BANDS = [OCHRE, OCHRE, OCHRE, WHITE, WHITE, WHITE, 0xb9ad98, 0xa65a38, 0xc98a45, 0x6f8f78];
const PLINTHS = [OCHRE, WHITE, 0xb0a48e, 0xa89c86, 0x9a5a3e, 0xc7b48e, 0x8f8a80, 0xb9a27a];
function whitewash(rec, row) {
  const { cx, cz } = rec, r = k => centro.hash(cx, cz, k);
  rec.old = rec.floors < 4; rec.modern = !rec.old; rec.roofed = true; rec.tiled = true; rec.terraces = rec.modern && r(9) < .5;
  rec.cierres = rec.old && rec.floors > 1 && r(10) < .3;
  if (!row) {
    rec.wall = [LIME, WHITE, 0xf3f1ec, 0xf7f3e6][floor(r(3) * 4)];
    if (r(13) < .07) rec.wall = [0xf1dfae, 0xe9d2b0, 0xdfe6e8][floor(r(14) * 3)];
    rec.trim = BANDS[floor(r(6) * BANDS.length)];
    rec.plinth = r(5) < .55 && rec.trim !== WHITE ? rec.trim : PLINTHS[floor(r(5) * PLINTHS.length)]
  }
  const known = KNOWN.find(([x, z]) => insideRing(x, z, rec.p));
  if (known) rec.known = true;
  if (known) [, , rec.wall, rec.trim, rec.plinth] = known;
  const tone = roofTone(rec.p); rec.clay = tone === undefined || (tone >> 16) - (tone & 255) > 21 && rec.floors < 4 || !!known;
  rec.frames = rec.trim !== WHITE;
  rec.trade = (x, z) => { const n = nearest(x, z); return n && n.dist < 9 && TRADE.test(n.s.route.name) && centro.hash(cx, cz, 15) < .45 }
}
// Houses whose colours are known: wall, band, plinth.
const KNOWN = [[4991, -8882, WHITE, OCHRE, WHITE], [4836, -8853, WHITE, WHITE, 0xb0a48e], [5053, -8831, WHITE, 0xb9ad98, WHITE], [5002, -8842, WHITE, OCHRE, WHITE], [5006, -8820, 0xf5efdc, 0xcdb27c, 0xc9a86c]];
const CHURCH = find(5030, -8860)?.[1];
const houses = new Map();
for (const b of buildings) {
  const [h, p, style] = b;
  if (p[0] < 4240 || p[0] > 5345 || p[1] > -8560 || p === CHURCH) continue;
  const [cx, cz] = centro.centreOf(p);
  if (!inTown(cx, cz) && !inWest(cx, cz) || style === 3 || h > 13.5) continue;
  // Museum, palace of the governors and arts centre are houses like the rest.
  if (models.has(p) && !([[4836, -8853], [4991, -8882], [5053, -8831]].some(([x, z]) => insideRing(x, z, p)))) continue;
  if (planOf(h, p, style).area > 900) continue;
  models.delete(p);
  const rec = centro.enrol(b, whitewash);
  houses.set(p, rec);
  site(cx, cz, detail => hub.ownFronts?.has(p) || centro.house(rec, detail))
}
const before = hub.building;
hub.building = (h, p, detail, style) => {
  const rec = houses.get(p);
  if (!rec) return before(h, p, detail, style);
  // Tiled where the orthophoto is warm, otherwise a flat terrace.
  centro.prepare(rec);
  roofOnly(h, p, detail, style, rec.wall ?? LIME, { roof: rec.clay ? 'tile' : 'flat', cornice: .1, trim: WHITE })
};

// Blocks of flats: white too, or cream, with bands of ochre or stone.
for (const [h, p, style] of buildings) {
  if (p[0] < 4240 || p[0] > 5345 || p[1] > -8560 || style === 3 || houses.has(p) || models.has(p) || rowOf(p)) continue;
  const plan = planOf(h, p, style), q = centro.hash(p[0], p[1], 6);
  if (plan.look || plan.family === 'nave' || plan.family === 'civic') continue;
  if (plan.family === 'ladrillo' || plan.family === 'obra' || plan.family === 'panel') plan.family = 'bloque';
  plan.look = { trim: [0xe3c98f, 0xf4efe2, 0xcdbfa6, 0xd9b984][floor(q * 4)], walls: [[WHITE], [WHITE], [0xf6eedb], [0xf0dcae]][floor(q * 16 % 4)] }
}

// ------------------------------------------------------------------ vocabulary
// Hipped roof over a rectangle: the ridge runs along x.
function hip(x0, z0, x1, z1, y, rise, over = .35, west = 1, east = 1, color = TILE) {
  const a = x0 - over, b = x1 + over, c = z0 - over, d = z1 + over, m = (c + d) / 2, w = (d - c) / 2, l = a + w * west, r = b - w * east, Y = y + rise;
  quad([a, y, d], [b, y, d], [r, Y, m], [l, Y, m], color, 1.02); quad([b, y, c], [a, y, c], [l, Y, m], [r, Y, m], color, .82);
  tri([a, y, c], [a, y, d], [l, Y, m], west ? color : LIME, .74); tri([b, y, d], [b, y, c], [r, Y, m], east ? color : LIME, .95)
}
// Lean-to between two heights across z.
const lean = (x0, x1, z0, y0, z1, y1, f = 1) => { quad([x0 - .2, y0, z0], [x1 + .2, y0, z0], [x1 + .2, y1, z1], [x0 - .2, y1, z1], TILE, f) };
// White walls take less shade than box() gives them.
const block = (x0, z0, x1, z1, y, h, k = LIME) => {
  const Y = y + h, side = (a, b, c, d, f) => quad([a, y, b], [c, y, d], [c, Y, d], [a, Y, b], k, f);
  side(x0, z1, x1, z1, 1); side(x1, z0, x0, z0, .8); side(x0, z0, x0, z1, .97); side(x1, z1, x1, z0, .88);
  quad([x0, Y, z1], [x1, Y, z1], [x1, Y, z0], [x0, Y, z0], k, 1.1)
};
function oculus(x, y, z, r, a = -PI / 2) { localFrame(x, z, a, () => { const ring = (R, d, k) => { for (let i = 0; i < 12; i++) { const b = i * PI / 6, c = b + PI / 6; tri([0, y, d], [R * cos(b), y + R * sin(b), d], [R * cos(c), y + R * sin(c), d], k) } }; ring(r * 1.3, .02, 0xe6e0d2); ring(r, .05, DARK) }) }

// ------------------------------------------------------- Santa Maria la Coronada
// A high nave with a hipped roof, a lantern over the crossing, lower aisles, a
// square tower with a clock to the north of the front, and a terrace of stone.
{
  const hit = find(5030, -8860), W = 5015.4;
  if (hit) models.set(hit[1], (h, p, detail) => {
    const base = elevation(p[0], p[1]);
    // Aisles, chapels and sacristy: the mapped outline.
    const n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x = p[2 * i], z = p[2 * i + 1], X = p[2 * j], Z = p[2 * j + 1], d = hypot(X - x, Z - z);
      if (d < .05) continue;
      const foot = min(elevation(x, z), elevation(X, Z)) - base - 1, f = .84 + .16 * (Z > -8855 && abs(X - x) > abs(Z - z) ? 1 : -.4);
      quad([x, foot, z], [X, foot, Z], [X, 7.2, Z], [x, 7.2, z], LIME, f);
      if (detail) box((x + X) / 2, 6.95, (z + Z) / 2, d + .3, .3, .36, OCHRE, atan2(Z - z, X - x))
    }
    polygon(p, 7.2, TILE);
    lean(5021, 5036, -8846.7, 7.2, -8852.8, 9.2); lean(5021, 5047, -8872, 7.2, -8866.2, 9, .85);
    // Nave, crossing and sanctuary.
    block(W, -8866, 5047, -8853, 5, 8.7); hip(W, -8866, 5036, -8853, 13.7, 3.8, .4, 1, 0);
    block(5034.4, -8868.6, 5046.5, -8847.6, 5, 8.8); hip(5034.4, -8868.6, 5046.5, -8847.6, 13.8, 2.2, .4, .4, .4);
    const c = [5039.8, -8860.2], ring = r => Array.from({ length: 8 }, (_, i) => [c[0] + r * cos((i + .5) * PI / 4), c[1] + r * sin((i + .5) * PI / 4)]);
    const a = ring(4.9), b = ring(5.3);
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; quad([a[i][0], 13, a[i][1]], [a[j][0], 13, a[j][1]], [a[j][0], 17.4, a[j][1]], [a[i][0], 17.4, a[i][1]], LIME, .8 + .2 * sin((i + 1) * PI / 4)); tri([b[i][0], 17.3, b[i][1]], [b[j][0], 17.3, b[j][1]], [c[0], 20.2, c[1]], TILE, .85 + .2 * sin((i + 1) * PI / 4)) }
    cylinder(c[0], c[1], 20, .12, .9, STONE, 5);
    if (!detail) return;
    // Windows along the nave and the crossing.
    for (let x = 5019; x < 5034; x += 4.6) for (const [z, s] of [[-8852.95, 1], [-8866.05, -1]]) { box(x, 11, z, 1, 1.5, .1, 0xe6dfcf); box(x, 11.15, z + s * .04, .7, 1.2, .08, DARK) }
    for (const x of [5038, 5043]) { box(x, 9.6, -8847.55, 1.1, 1.6, .1, DARK) }
    box((W + 5036) / 2, 13.4, -8852.9, 21, .3, .4, OCHRE); box((W + 5036) / 2, 13.4, -8866.1, 21, .3, .4, OCHRE); box(W - .05, 13.4, -8859.5, .4, .3, 13.4, OCHRE);
    // The front looks west: round window, marble portal, broken pediment, niche.
    oculus(W - .02, 11.6, -8859.5, .62, PI / 2);
    localFrame(W, -8859.5, PI / 2, () => {
      const q = elevation(W, -8859.5) - base;
      box(0, q, .1, 5, 5.7, .3, MARBLE); box(0, q, .3, 2.7, 4.3, .12, 0x4a2f24); for (const s of [-.68, 0, .68]) box(s, q, .37, .05, 4.2, .04, 0x2c1c16);
      for (const s of [-1, 1]) {
        box(s * 1.95, q, .3, .75, 5, .35, 0xe4dfd4); box(s * 1.95, q, .34, .95, .7, .45, MARBLE);
        quad([s * 2.8, q + 6.05, .5], [s * .75, q + 7.1, .5], [s * .75, q + 7.35, .5], [s * 2.8, q + 6.35, .5], MARBLE, 1.05); quad([s * 2.8, q + 6.35, .5], [s * .75, q + 7.35, .5], [s * .75, q + 7.35, .05], [s * 2.8, q + 6.35, .05], MARBLE, 1.15);
        cylinder(s * 2.45, .28, q + 6.3, .2, .9, MARBLE, 7); blob(s * 2.45, q + 7.35, .28, .22, .3, .22, MARBLE, 6);
        box(s * .82, q + 7, .2, .3, 2.3, .3, STONE); cylinder(s * .7, .2, q + 9.8, .11, .8, STONE, 6); blob(s * .7, q + 10.7, .2, .16, .2, .16, STONE, 6)
      }
      box(0, q + 5.6, .25, 5.6, .45, .7, MARBLE); box(0, q + 7, .12, 1.4, 2.4, .2, 0xb8965e); box(0, q + 7.3, .25, .55, 1.4, .25, 0xd9c49a); box(0, q + 9.4, .2, 2.1, .35, .5, STONE); box(0, q + 9.75, .15, 1.3, .3, .35, STONE);
      // Stone pinnacles where the aisles meet the nave, and the lamps of the door.
      for (const s of [-1, 1]) { box(s * 7.3, 6.8, -.6, 1.5, 1.9, 1.5, WHITE); box(s * 7.3, 8.7, -.6, 1.9, .3, 1.9, STONE); box(s * 7.3, 9, -.6, 1.2, .8, 1.2, STONE); cylinder(s * 7.3, -.6, 9.8, .3, .9, STONE, 7); blob(s * 7.3, 10.9, -.6, .28, .34, .28, STONE, 6); box(s * 3.4, q + 2.9, .4, .3, .55, .3, IRON) }
    });
    oculus(W - .02, 5.4, -8850.6, .55, PI / 2);
    // Glazed tile picture on the southern chapel.
    const g = elevation(5017, -8849) - base; box(5015.3, g + 2, -8850.4, .12, 1.9, 1.2, 0x7d5a2c); box(5015.2, g + 2.15, -8850.4, .12, 1.6, .95, 0xd9b45a)
  });
  // The tower, in four stages with ochre corners, clock and bells.
  const X = 5023.6, Z = -8870.6;
  add(X, Z, detail => {
    const w = 4.8;
    const stages = [[-1, 10.4], [9.7, 4], [14.1, 4.6]];
    for (const [y, H] of stages) {
      block(X - w / 2, Z - w / 2, X + w / 2, Z + w / 2, y, H, WHITE); box(X, y + H, Z, w + .7, .35, w + .7, OCHRE);
      if (detail) for (const s of [-1, 1]) for (const e of [-1, 1]) box(X + s * (w / 2 - .22), max(0, y), Z + e * (w / 2 - .22), .52, H + min(0, y), .52, STONE)
    }
    for (const [u, v, a] of [[0, 1, 0], [-1, 0, PI / 2], [0, -1, PI], [1, 0, -PI / 2]]) localFrame(X + u * w / 2, Z + v * w / 2, a, () => {
      arch(0, 14.7, .04, 1.6, 3.3, DARK); if (detail) { cylinder(0, .1, 16.2, .5, .7, 0x7a5a2e, 8); for (const s of [-1, 1]) box(s * 1.05, 14.6, .05, .3, 3.4, .16, STONE) }
      if (u === -1 || v === 1) { for (const [r, d, k] of [[.95, .08, IRON], [.8, .12, 0xf4f1e6]]) for (let i = 0; i < 14; i++) { const b = i * PI / 7, c = b + PI / 7; tri([0, 14.2, d + .1], [r * cos(b), 14.2 + r * sin(b), d + .1], [r * cos(c), 14.2 + r * sin(c), d + .1], k) } box(0, 14.2, .25, .07, .6, .04, IRON); box(.22, 14.17, .25, .45, .07, .04, IRON) }
    });
    for (const s of [-1, 1]) for (const e of [-1, 1]) { box(X + s * 2.3, 19, Z + e * 2.3, .6, 1.4, .6, WHITE); box(X + s * 2.3, 20.4, Z + e * 2.3, .75, .15, .75, STONE) }
    if (detail) for (const y of [19.5, 20.1]) for (const s of [-1, 1]) { box(X, y, Z + s * 2.3, 4.2, .06, .06, IRON); box(X + s * 2.3, y, Z, .06, .06, 4.2, IRON) }
    cylinder(X, Z, 19, .05, 3.4, IRON, 4)
  });
}

// ------------------------------------------------------------------- the squares
// A clipped orange or laurel: straight trunk and a round head.
function topiary(x, z, r = 1.15, trunk = 2.1, pot) {
  solidCircle(x, z, .18);
  add(x, z, detail => {
    if (pot) { box(x, 0, z, .8, .7, .8, 0xc9bca2) } else disc(x, .03, z, .55, .55, 0x7a6246, 8);
    cylinder(x, z, pot ? .6 : 0, .09, trunk + .4, 0x6d5a45, detail ? 6 : 4); crown(x, z, r, trunk + r * 1.9, { leaf: 0, tint: .8 + .15 * luck(x, z), clear: .56, detail })
  })
}
const lantern = (x, y, z) => { box(x, y, z, .3, .42, .3, 0xefe4bd); box(x, y - .08, z, .22, .1, .22, IRON); cylinder(x, z, y + .42, .26, .1, IRON, 6); cylinder(x, z, y + .52, .1, .2, IRON, 5) };
function streetLamp(x, z) { solidCircle(x, z, .13); add(x, z, detail => { cylinder(x, z, 0, .16, .7, IRON, detail ? 8 : 5); cylinder(x, z, .7, .06, 2.7, IRON, detail ? 6 : 4); lantern(x, 3.45, z) }) }
// A wall on a line of points at one height, with its railing: the pieces share
// their ends.
function parapet(line, top, { thick = .35, color = STONE, cap = 0xd9c08c, rail = 0 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], [X, Z] = line[i], d = hypot(X - x, Z - z) || 1, u = (X - x) / d * thick / 2, v = (Z - z) / d * thick / 2, A = i > 1 ? 0 : 0;
    localObstacle([x - v, z + u, X - v, Z + u, X + v, Z - u, x + v, z - u], 'wall');
    site((x + X) / 2, (z + Z) / 2, detail => {
      const Y = typeof top === 'function' ? [top(x, z), top(X, Z)] : [top, top], f = [elevation(x, z) - .4, elevation(X, Z) - .4];
      for (const s of [-1, 1]) quad([x - s * v, f[0], z + s * u], [X - s * v, f[1], Z + s * u], [X - s * v, Y[1], Z + s * u], [x - s * v, Y[0], z + s * u], color, s * (u - v) > 0 ? 1 : .8);
      quad([x - v * 1.4, Y[0] + .01, z + u * 1.4], [X - v * 1.4, Y[1] + .01, Z + u * 1.4], [X + v * 1.4, Y[1] + .01, Z - u * 1.4], [x + v * 1.4, Y[0] + .01, z - u * 1.4], cap, 1.1);
      if (!rail) return;
      if (detail) hub.front([x, Y[0], z], [X, Y[1], Z], [X, Y[1] + rail, Z], [x, Y[0] + rail, z], 64, max(1, Math.round(d / 1.1)), 1, 1);
      quad([x, Y[0] + rail, z], [X, Y[1] + rail, Z], [X, Y[1] + rail + .06, Z], [x, Y[0] + rail + .06, z], IRON)
    })
  }
}

const SQUARE = [4978, -8866.5, 5000.8, -8871.2, 5008.4, -8872.4, 5015.2, -8873, 5015.4, -8849.4, 5019, -8848.8, 5018, -8845.6, 4990.4, -8844.8, 4984.5, -8846.6, 4981.4, -8852.6];
paint([4976, -8875, 5020, -8843], 7, c => {
  c.save(); c.clip(pathOf(SQUARE)); c.translate(4990, -8860); c.rotate(.07);
  for (let i = -14; i < 28; i++) for (let j = -14; j < 16; j++) { c.fillStyle = i + j & 1 ? '#cfc5b2' : '#7f6f5c'; c.fillRect(i * 1.15, j * 1.15, 1.17, 1.17) }
  c.restore()
});
// The raised terrace before the door, with its two trees.
{
  const arc = [[5015.2, -8870.6], [5012, -8870.6], [5010, -8869.4], [5008.5, -8867.2], [5007.4, -8864.4], [5007, -8861.4], [5007.3, -8858.4], [5008.2, -8856]], top = max(...arc.map(([x, z]) => elevation(x, z))) + 1.05, floorY = top - .25;
  parapet(arc, top, { rail: 1.15 });
  site(5011, -8861, detail => {
    polygon([...arc.flat(), 5011, -8855.4, 5015.4, -8855.4], floorY, 0xb9ac98);
    // Steps down to the south.
    for (let i = 0; i < 6; i++) { const y = floorY - (i + 1) * .17, g = elevation(5012, -8854.6 + i * .34) - .3; box(5011.8, g, -8855.2 + i * .34, 6.6, max(.02, y - g), .36, 0xc2b08a) }
    for (const [x, z] of [[5008.4, -8855.6], [5015, -8855.4], [5010.5, -8864.8], [5010.5, -8856.8]]) { cylinder(x, z, floorY - .2, .06, 2.6, IRON, 6); lantern(x, floorY + 2.45, z) }
    for (const z of [-8864.2, -8857.9]) { const x = 5010.3; crown(x, z, 1.5, 4.9, { leaf: 0, tint: .85, clear: .52, y: floorY, detail }) }
    for (const z of [-8867.6, -8860.9]) blob(5009.5, floorY + .5, z, .8, .7, .8, 0x6f8c4a, 7)
  });
  localObstacle([...arc.flat(), 5015.4, -8855.4], 'wall')
}
for (const [x, z] of [[4987, -8869.2], [4991, -8869.9], [4994.4, -8870.4], [4997.6, -8871], [4990, -8848.4], [4993.5, -8848.3], [4996.6, -8848.2], [4999.7, -8848.4], [5003.2, -8848.1]]) if (roadGap(x, z) > .25) topiary(x, z);
tables(5000, -8851.2 + 1.6, 0, 0xf1ede2); tables(5007.6, -8850.4, .5, 0xf1ede2);
// Five lanterns on one standard, inside a round kerb with posts and chains.
{
  const x = 4991.3, z = -8859.6;
  if (roadGap(x, z) > 1.1) {
    solidCircle(x, z, 1.1);
    add(x, z, detail => {
      cylinder(x, z, -.1, 1.25, .28, 0x9c958a, 16); cylinder(x, z, .1, .24, .9, IRON, 8); cylinder(x, z, 1, .08, 3.2, IRON, 6); lantern(x, 4.5, z);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4, X = x + .85 * cos(a), Z = z + .85 * sin(a); lantern(X, 3.75, Z); if (detail) { box((x + X) / 2, 3.6, (z + Z) / 2, .85, .06, .06, IRON, a); const u = x + 1.05 * cos(a), v = z + 1.05 * sin(a); cylinder(u, v, .1, .09, .85, IRON, 6); blob(u, 1.02, v, .12, .12, .12, IRON, 5) } }
    })
  }
}

// Plaza de Armas: two rows of clipped trees between benches, awnings of the
// terraces, and steps with four stone piers at the lower end.
{
  const ground = [5020.4, -8847, 5037, -8845.4, 5033.6, -8792, 5020.4, -8792];
  paint([5018, -8850, 5040, -8788], 7, c => { c.fillStyle = '#b9afa0'; c.fill(pathOf(ground)); c.save(); c.clip(pathOf(ground)); c.strokeStyle = '#9d9282'; c.lineWidth = .1; c.beginPath(); for (let x = 5020; x < 5038; x += .8) { c.moveTo(x, -8848); c.lineTo(x, -8788) } for (let z = -8848; z < -8788; z += .8) { c.moveTo(5018, z); c.lineTo(5040, z) } c.stroke(); c.restore() });
  const put = (x, z, fn, r = .5) => { if (roadGap(x, z) > .3 && open(x, z, r, -r + .3)) fn(x, z) };
  for (const z of [-8841.5, -8837.6, -8832.8, -8828, -8822, -8814, -8808, -8804.2, -8797.8]) put(5022.6, z, topiary);
  for (const z of [-8841.7, -8838, -8832.4, -8827, -8821.6, -8813.6, -8808, -8803.6, -8797.4]) { const x = 5032.6 + (z + 8797) * -.03; put(x, z, topiary) }
  for (const z of [-8834.8, -8817.4, -8800.6]) { put(5022.8, z, () => bench(5022.8, z, -PI / 2)); put(5032.4, z, () => bench(5032.4, z, PI / 2)) }
  for (const z of [-8825, -8811, -8795.5]) { put(5022.4, z, () => streetLamp(5022.4, z), .2); put(5032.4, z, () => streetLamp(5032.4, z), .2) }
  // Awnings on posts: cream canvas in folds.
  for (const [x, z, w, l] of [[5026.4, -8828, 4.6, 10.4], [5028.6, -8811, 5, 12.2]]) {
    for (const s of [-1, 1]) for (const e of [-1, 0, 1]) solidCircle(x + s * w / 2, z + e * l / 2, .08);
    add(x, z, detail => {
      for (const s of [-1, 1]) for (const e of [-1, 0, 1]) cylinder(x + s * w / 2, z + e * l / 2, 0, .05, 2.7, 0xe9e4d6, 5);
      const n = detail ? 20 : 4;
      for (let i = 0; i < n; i++) { const a = z - l / 2 + l * i / n, b = a + l / n, m = (a + b) / 2; quad([x - w / 2, 2.72, a], [x + w / 2, 2.72, a], [x + w / 2, 2.62, m], [x - w / 2, 2.62, m], 0xefe6d2, 1.05); quad([x - w / 2, 2.62, m], [x + w / 2, 2.62, m], [x + w / 2, 2.72, b], [x - w / 2, 2.72, b], 0xefe6d2, .92) }
      if (detail) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const X = x + s * w * .24, Z = z - l * .36 + i * l * .24; cylinder(X, Z, 0, .05, .7, 0x6d6f6c, 5); cylinder(X, Z, .7, .42, .04, 0xe7e2d6, 10); if (!low) for (const [u, v] of [[.7, 0], [-.7, 0], [0, .7]]) { box(X + u, .42, Z + v, .4, .05, .4, 0xb9ae9a); box(X + u * 1.25, .42, Z + v * 1.25, u ? .05 : .4, .45, u ? .4 : .05, 0xb9ae9a) } }
    });
    solidBox(x, z, w * .7, l * .8, 0, 'post')
  }
  for (const [x, z] of [[5021.8, -8793.2], [5025.2, -8792.4], [5029, -8792.4], [5032.2, -8793.2]]) { if (roadGap(x, z) < .5) continue; solidBox(x, z, .7, .7); add(x, z, () => { box(x, -.2, z, .75, 2, .75, STONE); box(x, 1.8, z, .95, .18, .95, 0xb59457); box(x, 1.98, z, .5, .2, .5, STONE); lantern(x, 2.3, z) }) }
  tables(5028.5, -8799.6, 0, 0xf1ede2)
}

// ------------------------------------------------------------------ the bullring
// Eighteen plain white sides with garnet shutters, one above another, under a
// ring of tile; stands in five steps and the red barrier within.
{
  const hit = buildings.find(([, p]) => p.length > 32 && hypot(p[0] - 4486.5, p[1] + 8820.7) < 1);
  if (hit) {
    const X = 4509.3, Z = -8796.9;
    models.set(hit[1], (h, p, detail) => {
      const base = elevation(p[0], p[1]), y0 = elevation(X, Z) - base, n = 18, R = 32.6, H = 6.9;
      const at = (i, q, y) => { const a = i * 2 * PI / n + .15; return [X + q * cos(a), y, Z + q * sin(a)] };
      for (let i = 0; i < n; i++) {
        const a = (i + .5) * 2 * PI / n + .15, f = .84 + .2 * sin(a + .8), g = 1.6 - f * .75, m = [-sin(a), cos(a)], c = [cos(a), sin(a)], q = R * cos(PI / n) + .05, foot = elevation(X + (R + 1) * cos(a), Z + (R + 1) * sin(a)) - base;
        const P = (s, v, o = 0) => [X + c[0] * (q + o) + m[0] * s, v, Z + c[1] * (q + o) + m[1] * s];
        const face = (s, y, w, t, k, o = 0) => quad(P(s - w / 2, y, o), P(s + w / 2, y, o), P(s + w / 2, y + t, o), P(s - w / 2, y + t, o), k, f);
        quad(at(i, R, foot - 1.4), at(i + 1, R, foot - 1.4), at(i + 1, R, y0 + H), at(i, R, y0 + H), WHITE, f);
        // Tiled roof of the gallery, then down to the stands.
        quad(at(i, R + .5, y0 + H - .1), at(i + 1, R + .5, y0 + H - .1), at(i + 1, R - 4.4, y0 + H + 1.9), at(i, R - 4.4, y0 + H + 1.9), TILE, f * 1.05);
        quad(at(i, R - 4.4, y0 + H + 1.9), at(i + 1, R - 4.4, y0 + H + 1.9), at(i + 1, R - 4.4, y0 + H - .2), at(i, R - 4.4, y0 + H - .2), WHITE, g);
        const gate = i === 4 || i === 13;
        for (const s of [-3, 3]) { face(s, y0 + H - 2.1, 1.15, 1.45, GARNET); if (detail) face(s, y0 + H - 2.35, 1.4, .2, WHITE, .08) }
        if (gate) { const g0 = max(foot, y0 - 1); face(0, g0, 3.4, 2.4, GARNET, .03); for (let j = 0; j < 8; j++) { const b = j * PI / 8, e = b + PI / 8; tri(P(0, g0 + 2.4, .03), P(1.7 * cos(b), g0 + 2.4 + 1.5 * sin(b), .03), P(1.7 * cos(e), g0 + 2.4 + 1.5 * sin(e), .03), GARNET, f) } }
        else if (i % 2) face(0, max(foot, y0 - 1), 1.5, 2.3, GARNET);
        else for (const s of [-3, 3]) face(s, max(foot, y0 - 1) + 1.1, 1.05, 1.35, GARNET);
        if (detail) { quad(P(-6, foot - 1, .04), P(6, foot - 1, .04), P(6, foot + .55, .04), P(-6, foot + .55, .04), 0xe3ddd0, f); quad(at(i, R + .5, y0 + H - .28), at(i + 1, R + .5, y0 + H - .28), at(i + 1, R + .5, y0 + H - .08), at(i, R + .5, y0 + H - .08), 0xcf9a70, f) }
        for (let j = 0; j < 6; j++) {
          const o = R - 4.4 - 8 * j / 6, t = o - 8 / 6, y = y0 + 1.2 + 4.6 * (1 - (j + 1) / 6);
          quad(at(i, o, y), at(i + 1, o, y), at(i + 1, t, y), at(i, t, y), j % 2 ? 0xc9c0ae : 0xd8d0be, 1.05); quad(at(i, t, y), at(i + 1, t, y), at(i + 1, t, y - .77), at(i, t, y - .77), 0xb7ad9a, g)
        }
        quad(at(i, 18.7, y0), at(i + 1, 18.7, y0), at(i + 1, 18.7, y0 + 1.35), at(i, 18.7, y0 + 1.35), GARNET, g); quad(at(i, 18.7, y0 + 1.35), at(i + 1, 18.7, y0 + 1.35), at(i + 1, 20.2, y0 + 1.35), at(i, 20.2, y0 + 1.35), 0xb7ad9a)
      }
      const s = detail ? 36 : 18; let top = -99; for (let i = -18; i < 19; i += 3) for (let j = -18; j < 19; j += 3) if (hypot(i, j) < 19) top = max(top, elevation(X + i, Z + j)); disc(X, top - base + .06, Z, 18.7, 18.7, 0xdcc594, s)
    });
    for (const [, p] of buildings) if (p !== hit[1] && hypot(p[0] - X, p[1] - Z) < 27) models.set(p, () => {});
    // Pinkish paving round it, and the square of the car park in large diamonds.
    paint([4395, -8840, 4560, -8745], 7, c => {
      c.fillStyle = '#b09a8a'; c.beginPath(); c.arc(X, Z, 43, 0, 7); c.fill();
      c.strokeStyle = '#c9b8a4'; c.lineWidth = .5; for (let i = 0; i < 18; i++) { const a = i * 2 * PI / 18 + .15; c.beginPath(); c.moveTo(X + 33 * cos(a), Z + 33 * sin(a)); c.lineTo(X + 43 * cos(a), Z + 43 * sin(a)); c.stroke() }
      const lot = pathOf([4412, -8814, 4470, -8836, 4474, -8822, 4462, -8800, 4458, -8784, 4464, -8758, 4428, -8752, 4414, -8762]);
      c.fillStyle = '#c4b89f'; c.fill(lot); c.save(); c.clip(lot); c.strokeStyle = '#a49a88'; c.lineWidth = .7; c.translate(4440, -8790); c.rotate(.72); c.beginPath(); for (let i = -9; i < 10; i++) { c.moveTo(i * 9, -90); c.lineTo(i * 9, 90); c.moveTo(-90, i * 9); c.lineTo(90, i * 9) } c.stroke(); c.restore()
    })
  }
}

// ------------------------------------------------------- barracks and town hall
// White walls, grey stone round the windows, long roofs of tile.
for (const [x, z, trim, flat, wall = WHITE] of [[4347, -8907, 0xcfcabd], [4418, -8933, 0xcfcabd], [4418, -8890, 0xcfcabd], [4672, -8950, 0xe3cf9c], [4646, -8840, 0xe9e5db, 1], [4581, -8833, 0xf1e6cd, 1, 0xe7c680]]) { const hit = find(x, z); if (hit) coats.set(hit[1], [wall, trim, !flat]) }

// ------------------------------------------------------ the Alameda (Alfonso XI)
// Two rows of palms along the middle walk, a round fountain, the gate piers of
// the eastern end and the low wall with its railing.
{
  const F = [4652.6, -8886.5];
  if (roadGap(...F) > 7) {
    solidCircle(...F, 5.6);
    paint([F[0] - 9, F[1] - 9, F[0] + 9, F[1] + 9], 7, c => { c.fillStyle = '#a9826a'; c.beginPath(); c.arc(...F, 7.4, 0, 7); c.fill() });
    add(...F, detail => {
      const [x, z] = F, n = detail ? 28 : 14;
      for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = a + 2 * PI / n, P = (r, y, t) => [x + r * cos(t), y, z + r * sin(t)]; quad(P(5.6, -.2, a), P(5.6, -.2, b), P(5.6, .7, b), P(5.6, .7, a), 0xc9a27a, .85 + .15 * sin(a)); quad(P(5.6, .7, a), P(5.6, .7, b), P(5.1, .7, b), P(5.1, .7, a), 0xe0cdb0, 1.1) }
      disc(x, .5, z, 5.1, 5.1, 0x5f98a5, n); cylinder(x, z, .2, .6, 1.3, 0xd8c9a8, 10); cylinder(x, z, 1.4, 1.5, .2, 0xe0cdb0, 14); cylinder(x, z, 1.6, .25, 1, 0xd8c9a8, 8); cylinder(x, z, 2.5, .7, .14, 0xe0cdb0, 12);
      if (detail) for (let i = 0; i < 12; i++) { const a = i * PI / 6; for (let k = 0; k < 4; k++) { const r = 4.6 - k * .95, R = r - .95, y = q => .55 + 1.5 * (1 - ((q - 2.7) / 1.95) ** 2); quad([x + r * cos(a), y(r), z + r * sin(a)], [x + r * cos(a) + .05, y(r), z + r * sin(a) + .05], [x + R * cos(a) + .05, y(R), z + R * sin(a) + .05], [x + R * cos(a), y(R), z + R * sin(a)], 0xe6f1f2, 1.1) } }
    })
  }
  for (const z of [-8892.6, -8880.6]) for (let x = 4598; x < 4712; x += 8.6) if (hypot(x - F[0], z - F[1]) > 9 && open(x, z, .5, .8)) { solidCircle(x, z, .3); add(x, z, () => palm(x, z, 7.5 + 2.6 * luck(x, z))) }
  for (const z of [-8890.2, -8883]) for (let x = 4602; x < 4712; x += 17.2) if (hypot(x - F[0], z - F[1]) > 9 && open(x, z, .5, .8)) bench(x, z, z < -8886 ? 0 : PI);
  for (const z of [-8893.8, -8879.4]) for (let x = 4594; x < 4712; x += 17.2) if (hypot(x - F[0], z - F[1]) > 9 && open(x, z, .4, .8)) streetLamp(x, z);
  // Piers with a glazed panel and an urn.
  for (const [x, z] of [[4716.4, -8892.5], [4716.4, -8880.5], [4716.6, -8897.5], [4716.6, -8875.5]]) if (open(x, z, .7, .4)) { solidBox(x, z, 1.2, 1.2); add(x, z, () => { const H = abs(z + 8886.5) < 7 ? 3.9 : 2.3; box(x, -.2, z, 1.1, H, 1.1, 0xe6dcc4); box(x, H - .2, z, 1.4, .25, 1.4, 0xd2c19c); box(x + .57, 1, z, .04, H - 1.7, .7, 0xbcd0d6); box(x + .6, H * .5, z, .04, .7, .45, 0xb0523c); blob(x, H + .5, z, .34, .42, .34, 0x9a9384, 7) }) }
  paint([4586, -8928, 4722, -8858], 6, c => { const all = pathOf([4588, -8926, 4717, -8925, 4717, -8864, 4588, -8862]); c.fillStyle = '#b8ab99'; c.fill(all); c.save(); c.clip(all); c.strokeStyle = '#a3968566'; c.lineWidth = .12; c.beginPath(); for (let x = 4588; x < 4718; x += 1.6) { c.moveTo(x, -8926); c.lineTo(x, -8862) } for (let z = -8926; z < -8862; z += 1.6) { c.moveTo(4588, z); c.lineTo(4718, z) } c.stroke(); c.fillStyle = '#7f915c'; for (const [x, z, w, d] of [[4598, -8876, 38, 9], [4664, -8876, 44, 9], [4600, -8904, 34, 7], [4664, -8904, 20, 7]]) c.fillRect(x, z, w, d); c.restore() });
  paint([4588, -8898, 4722, -8874], 6.5, c => { c.fillStyle = '#b5a694'; c.fill(pathOf([4590, -8890.6, 4717, -8890.6, 4717, -8882.6, 4590, -8882.6])); c.strokeStyle = '#98897a'; c.lineWidth = .45; for (let x = 4592; x < 4717; x += 5) { c.beginPath(); c.moveTo(x, -8890.6); c.lineTo(x, -8882.6); c.stroke() } });
  // Wall and railing towards avenida del Ejército and the park gate.
  for (const [a, b] of [[[4716.6, -8896.8], [4716.2, -8925]], [[4716.6, -8876.2], [4716.2, -8866]]]) if (roadGap(...a) > .4 && roadGap(...b) > .4) { const n = 6, line = Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); parapet(line, (x, z) => elevation(x, z) + .75, { color: 0xe6dcc4, cap: 0xd2c19c, rail: 1.05 }) }
}

// Trees found on the orthophoto that this module already plants.
const others = hub.keepClear;
hub.keepClear = (x, z) => insideRing(x, z, SQUARE) || x > 5016 && x < 5040 && z > -8849 && z < -8788 || hypot(x - 4509.3, z + 8796.9) < 35 || x > 4590 && x < 4717 && z > -8895 && z < -8878 || !!others?.(x, z);

const sanroque = { houses: houses.size };
export { parapet, sanroque, streetLamp };
