import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { floor, hypot, max, min, segments } from '../core/network.js';
import { insideRing, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { quad, tri } from '../scene/world.js';
import { ID, barrios, inCentre, planOf, sheet } from '../scene/barrios.js';
import { site } from './campo.js';
import { nearby } from './muestras.js';
import { inZone as onSlope, luck, pick } from './ladera.js';
register({ get colores() { return colores } });

// Colours and relief of the neighbourhoods of Algeciras, one palette for each.
// Consulted in December 2026, only by eye, in Google Street View
// (google.com/maps, images of 2014 to 2025): Sierra Morena, Barbate, Murcia,
// Hernando de Soto, Nazaret, Maestro Luis Cano Toba, Cabo Ventós, avenida de
// España, avenida del Hospital and the road to El Cobre. What was taken from
// them is general: which colours a quarter uses and how often, stone or tiled
// plinths, window grilles that stand out from the wall, tiled eaves between
// floors, bare cement at the sides. Which house gets what is drawn by lot, so
// no front here is the portrait of a real one.
const W = 0xffffff;
// [name, x0, z0, x1, z1, walls of the houses, walls of the blocks, plinths,
//  share with a tiled eave, share of bare cement, and only where it was counted
//  share of the brick fronts that stay, share of party walls in red lead].
// The first match wins.
const QUARTERS = [
  ['La Reconquista', -1140, -1015, -850, -640, [W, 0xe9d6bd, 0xe6c3a4], [0xf1e3cb, 0xeccbb0, 0xe5d8c2, 0xf3ead8], [0x7a5a46, 0x8a5a44], .1, 0],
  ['La Piñera', -1500, 850, -900, 2150, [W, 0xf1e6d0, W, 0xeec079, 0xce7565, 0xe9cfae, 0xe3a684, 0xdfe6cf], [W, 0xf6efe2, 0xf0d2a4, W, 0xe7b48c], [0x7a4a38, 0x8f8a80, 0x8a4a38], .22, .16, .12, .3],
  ['El Saladillo', -900, 900, -350, 2150, [W, W, W, W, 0xf0cd86, 0xeabf94, 0xf6ecd6, 0xcf7d66], [W, 0xf8f3e6, 0xf3dcb8, W], [0x8a5a44, 0xd8d4ca, 0x8f8a80, 0x7a4a38], .34, .12, .1, .16],
  ['San García', -350, 1450, 1400, 2700, [W, W, W, 0xf7efdc, 0xf3d9a4, 0xe8a487], [W, 0xf8f3e8, 0xf0dcb8], [0xb89a70, 0xcdbb98], .2, 0, .06, 0],
  ['La Juliana', -900, 2150, -350, 2700, [W, W, 0xeab0a4, 0xd98a78, 0xf1cf98, 0xf0c39c, 0xf7ecd4], [0xf0bf92, 0xd98873, W, 0xf3cfa4], [0xb89a70, 0x9a958b, 0x8a5a44], .24, .02, .06, .06],
  ['Getares', -1500, 2700, 700, 4400, [W, W, W, 0xf7efdc, 0xf0cb92, 0xe9a987], [W, 0xf8f3e8, 0xf2d3a8], [0xb89a70, 0x9a958b, 0xa87a5a], .26, .03, .08, 0],
  ['Costa norte', -1600, -4400, 700, -2650, [0xe8be78, W, 0xecc48a, 0xf4ead6, 0xdf9f58, W], [0xf8f3e8, 0xf0dcb8], [0xc2a57c, 0xb59468], .3, .03],
  ['Las Colinas', -3200, -2650, -1450, -1700, [W, W, W, 0xf0c677, 0xe8b58c, 0xc26a56, 0xf3e6cc, 0xc9c2b6], [W, 0xf6e6c4, 0xf0cdaa], [0xc9b48c, 0x8a5a44, 0x8f8a82, 0xa04c3c], .42, .1],
  ['Las Flores', -3200, -1700, -1450, -950, [W, W, 0xf3e6cc, 0xca7462, 0xe9c06c, 0xe6a880], [W, 0xf0c98a, 0xefc7a4], [0x9c968a, 0x8a5a44, 0xa89274], .34, .04],
  ['San José Artesano', -1450, -2650, -300, -1650, [W, W, W, 0xbf6654, 0xeeb98e, 0xe9bd74, 0xf0dfc0], [W, 0xf6e3ba, 0xf2cf9c], [0xa85a40, 0x4b4d50, 0x8f8a82, 0x8a5a44], .36, .08],
  ['La Granja', -1450, -2650, -300, -950, [W, W, W, 0xc9765e, 0xf0dfc0, 0xdcb482, 0xe8c9b0], [0xf6efe2, 0xefd2b2, 0xe8dcc8], [0x8f8a82, 0x8a5a44, 0xa04c3c, 0xa89274], .36, .08]
];
const within = (q, x, z) => x > q[1] && z > q[2] && x < q[3] && z < q[4];
// The old centre has its own fronts.
const quarterOf = (x, z) => inCentre(x, z) ? null : QUARTERS.find(q => within(q, x, z));
const town = (x, z) => x > -5000 && x < 1400 && z > -4400 && z < 4400;
const EAVES = [0xf4efe2, 0xb0563e, 0xe9dcc0, 0xd9d2c3];

const TERRACED = ['San García', 'La Juliana', 'Getares'];
const SCHOOLS = [[-138, 2243], [-890, 2640], [-957, 3137], [-472, 2494], [149, 2330], [-305, 1629], [-644, 2807], [-29, 2227]];
const seen = new WeakSet();
function colour(h, p, style) {
  if (seen.has(p)) return;
  seen.add(p);
  if (style === 3) return;
  const q = quarterOf(p[0], p[1]);
  if (!q || onSlope(p[0], p[1])) return;
  const plan = planOf(h, p, style), { family, floors } = plan;
  if (plan.look !== undefined || family === 'nave') return;
  if (family === 'civic') {
    // Long and shallow is a terrace of houses, not a public building.
    if (!TERRACED.includes(q[0]) || plan.box.dep > 17 || plan.box.len < 40 || SCHOOLS.some(([x, z]) => hypot(plan.box.cx - x, plan.box.cz - z) < 80)) return;
    plan.family = 'adosado'
  }
  const a = luck(p[1], p[0], 61), b = luck(p[0], p[1], 67);
  // Bare brick is the exception in the south: most fronts are rendered.
  if (q[10] !== undefined && family === 'ladrillo' && luck(p[0], p[1], 69) > q[10]) plan.family = floors > 2 ? 'bloque' : 'obra';
  // The blocks of Sierra Morena are of red brick with rendered gables.
  if (q[0] === 'La Reconquista' && floors > 3 && a < .6) plan.family = 'ladrillo';
  const look = plan.look = { trim: pick(b, q[0] === 'La Reconquista' && floors > 3 ? [0x587a62, 0x6b8a6e, 0xe6dcc8] : EAVES) };
  if (q[0] === 'La Reconquista') look.trade = .22;
  // Some houses were tiled all over, with whatever the shop had left.
  if ((q[0] === 'La Piñera' ? .13 : q[0] === 'El Saladillo' ? .06 : 0) > luck(p[0], p[1], 83) && floors < 4) {
    plan.family = 'adosado';
    look.win = look.alt = ID.azulejo; look.low = ID.azulejo + 1; look.plinth = 1;
    look.walls = [pick(luck(p[1], p[0], 87), [0xa9bfa0, 0xa9bfa0, 0xe6d3ae, 0xc9977c, 0xd9d8d0, 0x9fb4c4])];
    return
  }
  // The brick panel keeps its own colour; a second one over it turns it black.
  if (plan.family !== 'ladrillo') look.walls = [nearby(p, floors > 3)?.wall ?? pick(a * 7 % 1, floors > 3 ? q[6] : q[5])]
}

// The window of each ground floor panel, in 256ths of the drawing.
const WINDOW = { 4: [94, 62, 70, 82], 9: [82, 74, 92, 104], 13: [70, 56, 116, 130], 17: [56, 66, 144, 92], 21: [60, 66, 136, 90], 30: [72, 62, 112, 104], 34: [62, 64, 132, 96] };
const IRON = [0xf0efe9, 0xf0efe9, 0x2b2f31, 0x2b2f31, 0x5a3b28];
const counts = { fronts: 0, grilles: 0, eaves: 0, cables: 0 };

const before = hub.building;
hub.building = (h, p, detail, style) => {
  if (!town(p[0], p[1])) return before(h, p, detail, style);
  colour(h, p, style);
  const plan = barrios.plans.get(p);
  if (!detail || !plan) return before(h, p, detail, style);
  // house() sets this. If it stays empty, another module drew its own model.
  plan.tiled = null;
  before(h, p, detail, style);
  if (plan.tiled !== null) relief(h, p, plan)
};

function relief(h, p, plan) {
  const { family, floors, own, main, n, level, look } = plan, bay = barrios.STYLE[family]?.bay;
  if (!['pesca', 'chalet', 'bloque', 'ladrillo', 'adosado', 'obra'].includes(family)) return;
  const q = quarterOf(p[0], p[1]), ground = min(h - .18, 3.25), dice = k => luck(p[0], p[1], k);
  const plinth = floors < 4 && dice(71) < .5 ? pick(dice(73), q?.[7] || [0x8f8a80, 0x8a5a44, 0xb89a70]) : null, stony = dice(74) < .4;
  const iron = pick(dice(75), IRON), eave = floors === 2 && family !== 'chalet' && dice(76) < (q?.[8] ?? .22), hooded = dice(77) < .3, cement = dice(78) < (q?.[9] ?? .12), lead = !cement && dice(80) < (q?.[11] ?? .2);
  const lowPanel = look?.low ?? (family === 'obra' || family === 'adosado' ? ID[family] + 2 : ID[family] + 1), rect = WINDOW[lowPanel];
  for (const e of plan.edges) {
    if (e.kind === 'none' || e.kind === 'hidden' || e.d < 2.1) continue;
    const { x, z, d, u, v } = e, light = .8 + .24 * (v - u * .65) * n;
    const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
    if (e.kind !== 'front') {
      // Party walls that nobody has painted, or only with red waterproofing.
      if ((cement || lead) && floors < 4 && (e.kind === 'party' || e.kind === 'gable') && d < 16) {
        const from = max(e.from > -1e9 ? e.from : 0, 0) + .02;
        if (h - from > .5) sheet(pt(0, from, .025), pt(d, from, .025), pt(d, h - .16, .025), pt(0, h - .16, .025), ID.render, d / 3.4, max(1, (h - from) / 3.05), lead ? 0xa8483a : 0xb9b5ac, light, n > 0, own)
      }
      continue
    }
    counts.fronts++;
    const street = t => elevation(x + u * t, z + v * t) - level;
    const cols = max(1, Math.round(d / bay)), w = d / cols, doorBay = floor(cols * (cols > 3 ? .5 : own < .5 ? 0 : .99));
    const face = (a, b, y, Y, k, r, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), k, light * f);
    const trade = family !== 'chalet' && family !== 'adosado' && (own * 13 % 1 < (look?.trade ?? (floors > 2 ? .5 : .07)) || e.parade && own * 13 % 1 < .9);
    for (let k = 0; k < cols; k++) {
      const a = k * w, b = a + w, r = luck(p[0] + k, p[1] + e.i, 2), sill = min(ground - 1.6, .11 + (street(a) + street(b)) / 2), H = ground - sill;
      if (e === main && (floors > 2 ? k % 6 === min(cols - 1, 2) : k === doorBay)) continue;
      if (trade && r < (e.parade ? .86 : .6)) continue;
      if ((family === 'obra' || family === 'adosado') && e === main && cols > 1 && r < .6) continue;
      if (family === 'chalet' && cols > 3 && k === 0) continue;
      if (plinth && !look?.plinth) {
        const Y = sill + .55 + .35 * (own * 37 % 1);
        if (stony) sheet(pt(a, sill - .1, .045), pt(b, sill - .1, .045), pt(b, Y, .045), pt(a, Y, .045), ID.rubble, w / 1.6, .5, plinth, light * 1.15);
        else face(a, b, sill - .1, Y, plinth, .045);
        if (!low) quad(pt(a, Y), pt(b, Y), pt(b, Y, .05), pt(a, Y, .05), 0xd9d2c3, light * 1.1)
      }
      if (!rect || low) continue;
      // The grille stands a hand's breadth out, with its own sill and hood.
      const m = a + w * (rect[0] + rect[2] / 2) / 256, half = w * rect[2] / 512 + .07, Y = sill + H * (1 - rect[1] / 256) + .06, y = Y - H * rect[3] / 256 - .12, out = .2;
      counts.grilles++;
      const bars = max(4, Math.round(half * 2 / .15));
      for (let i = 0; i <= bars; i++) { const t = m - half + 2 * half * i / bars; face(t - .011, t + .011, y, Y, iron, out) }
      for (const Q of [y + .04, (y + Y) / 2, Y - .06]) {
        face(m - half, m + half, Q, Q + .03, iron, out + .004);
        for (const s of [-half, half]) quad(pt(m + s, Q), pt(m + s, Q, out), pt(m + s, Q + .03, out), pt(m + s, Q + .03), iron, light * .8)
      }
      quad(pt(m - half - .05, y), pt(m + half + .05, y), pt(m + half + .05, y, out + .04), pt(m - half - .05, y, out + .04), 0xe4ddce, light * 1.1);
      face(m - half - .05, m + half + .05, y - .07, y, 0xd9d2c3, out + .04);
      if (hooded) tiles(m - half - .12, m + half + .12, Y + .06, .24, .34, pt, light)
    }
    // A line of roof tiles over the ground floor, and a second under the roof.
    if (eave && d > 3 && !trade) { counts.eaves++; tiles(0, d, ground - .12, .3, .5, pt, light) }
    if (!plan.tiled && floors < 3 && family !== 'chalet' && dice(79) < (q?.[8] ?? .22)) tiles(0, d, h - .3, .3, .46, pt, light)
  }
}

// Clay tiles on a short slope: rise H, projection R, with a soffit and the
// rounded ends drawn as a broken line.
function tiles(a, b, y, H, R, pt, light) {
  sheet(pt(a, y, R), pt(b, y, R), pt(b, y + H, .02), pt(a, y + H, .02), ID.tile, max(1, (b - a) / 2.6), .25, 0xd99478, light * 1.12);
  quad(pt(a, y - .07, R), pt(b, y - .07, R), pt(b, y, R), pt(a, y, R), 0x93472f, light);
  quad(pt(a, y - .07), pt(b, y - .07), pt(b, y - .07, R), pt(a, y - .07, R), 0xa8553c, light * .62);
  for (const t of [a, b]) tri(pt(t, y - .07), pt(t, y - .07, R), pt(t, y + H), 0xa8553c, light * .8)
}

// ------------------------------------------- cables along and across
// The bundle that hangs from front to front, and the crossing to the houses
// opposite, in the streets of low houses. ladera.js has its own.
const roofNear = (x, z) => {
  for (const o of solids.get(floor(x / 20) * 10000 + floor(z / 20)) || []) if (o.type === 'building' && o.rise && insideRing(x, z, o.p)) return elevation(o.p[0], o.p[1]) + o.rise;
  return null
};
const WIRED = ['La Piñera', 'El Saladillo', 'La Granja', 'San José Artesano', 'Las Flores', 'Las Colinas', 'Getares'];
for (const s of segments) {
  if (s.d < 14 || s.w > 9.5 || s.route.structure || s.route.highwayRef || onSlope(s.x, s.z) || !WIRED.includes(quarterOf(s.x, s.z)?.[0])) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
  const hold = (t, side) => {
    for (let o = s.w / 2 + .4; o < s.w / 2 + 5; o += .5) {
      const x = s.x + u * t - v * side * o, z = s.z + v * t + u * side * o, top = roofNear(x, z);
      if (top !== null) { const g = elevation(s.x + u * t, s.z + v * t), y = min(top - .3, g + 6.6); return y - g < 4.5 ? null : [x + v * side * .3, y, z - u * side * .3] }
    }
    return null
  };
  const span = (a, b, sag, thick) => {
    if (!a || !b || hypot(a[0] - b[0], a[2] - b[2]) > 26) return;
    counts.cables++;
    site((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, detail => {
      if (!detail || low) return;
      const at = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
      for (let i = 0; i < 5; i++) { const p = at(i / 5), q = at((i + 1) / 5); quad(p, q, [q[0], q[1] + thick, q[2]], [p[0], p[1] + thick, p[2]], 0x2b2b2a) }
    })
  };
  const side = luck(s.x, s.z, 81) < .5 ? 1 : -1;
  for (let t = 6, last = null; t < s.d - 4; t += 13) {
    const here = hold(t, side);
    span(last, here, .35, .05);
    if (luck(t, s.x, 83) < .42) span(here, hold(min(s.d - 3, t + 5), -side), .45, .035);
    last = here
  }
}

const colores = { quarterOf, counts };
export { colores };
