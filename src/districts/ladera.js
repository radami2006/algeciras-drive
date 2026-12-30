import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, buildings, floor, hypot, max, min, nearest, segments } from '../core/network.js';
import { insideRing, localObstacle, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { quad, tri } from '../scene/world.js';
import { ID, barrios, planOf, sheet } from '../scene/barrios.js';
import { agave, blockedAt, pricklyPear } from '../scene/vegetation.js';
import { placards } from '../scene/placards.js';
import { landAt } from '../scene/landcover.js';
import { urbanData } from '../data/urban.js';
import { roadGap, site, tree } from './campo.js';
import { vecindario } from './vecindario.js';
import { skin } from './muros.js';
register({ get ladera() { return ladera } });

// The western quarters, house by house: La Bajadilla, the slope over the Agua
// Marina, Los Arcos, La Cañada de los Tomates, El Cobre and Pastores. They grew
// by the hands of their owners, so no two neighbours share colour, windows,
// plinth or roof. Outlines and heights come from the map; colours, fronts, roof
// works, shops and their names are inventions, and no real house is copied.
const inZone = (x, z) => x > -2100 && x < -1200 && z > -950 && z < 850 || x > -4600 && x < -1500 && z > 0 && z < 2700;

// The same draw as scene/barrios.js, to find its doors and shops again.
const luck = (a, b = 0, c = 0) => {
  let h = Math.imul(floor(a * 10) ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(floor(b * 10) + 0x632be5ab, 0x85ebca77) ^ Math.imul(c + 11, 0xc2b2ae3d);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296
};
const pick = (r, list) => list[min(list.length - 1, floor(r * list.length))];

// ------------------------------------------------------------ the quarters
// Each has its walls, its plinths and its share of bare brick and shops.
const LIME = 0xffffff;
const QUARTERS = {
  bajadilla: { walls: [LIME, LIME, LIME, 0xf3ead6, 0xe9bf74, 0xce7565, 0xe6b592, 0xf0dcae, 0xd3b896], plinth: [0x9a958b, 0x8a5a44, 0x7f7a72, 0xb89a70, 0x8c4a3a], raw: .06, trade: .1 },
  perlita: { walls: [LIME, LIME, LIME, 0xfbf4e2, 0xecca8a, 0xd8d2c6, 0xe9c0a2], plinth: [0x9a958b, 0xa85a3c, 0xb89a70, 0x8f9793], raw: .08, trade: .06 },
  arcos: { walls: [LIME, LIME, 0xf2dfc4, 0xe9c98e, 0xd9b08c, 0xe3dccd, 0xcb7c66], plinth: [0x8a5a44, 0xb27a50, 0x8f8a82, 0xa04c3c], raw: .1, trade: .09 },
  canada: { walls: [LIME, LIME, 0xf7f0de, 0xe9c587, 0xd9a47c, 0xd6d1c6], plinth: [0xb5773f, 0x8f8a80, 0x8d9290, 0x7a5a46], raw: .16, trade: .05 },
  cobre: { walls: [0xecc9b6, LIME, 0xf4e2bd, 0xdfb566, 0xefd9c4, 0xc4705a, LIME, 0xf0cf98, 0xb9d3dc], plinth: [0x8c4a30, 0xa87a5a, 0x8f8a80, 0xc2a57c], raw: .12, trade: .1 },
  pastores: { walls: [LIME, LIME, LIME, 0xf3e6c6, 0xe6d5b8, 0xd08872], plinth: [0xb59468, 0xb98a48, 0x8f8a80, 0xa5583e], raw: .14, trade: .07 }
};
const quarterAt = (x, z) => QUARTERS[x > -2110 && z < 115 ? 'bajadilla' : x > -1640 && z < 1700 ? 'arcos' : x > -2110 && z < 900 ? 'perlita' : x > -2250 && z > 1450 ? 'pastores' : z < 1000 ? 'canada' : x < -2250 ? 'cobre' : 'arcos'];

// Windows of the upper floors and of the ground floor, by family. The drawn
// panels are shared with the rest of the city; here they are mixed by house.
const FRONTS = {
  obra: [[34, 34], [30, 30], [30, 4], [14, 30], [4, 4], [18, 17], [7, 4], [18, 4], [30, 17]],
  pesca: [[10, 9], [10, 4], [14, 9], [4, 9], [30, 4], [10, 9]],
  bloque: [[18, 17], [18, 17], [30, 17], [7, 17], [4, 17]]
};
function restyle(h, p, style) {
  const plan = planOf(h, p, style);
  if (plan.look !== undefined || style === 3) return plan;
  plan.look = null;
  const { own, floors } = plan;
  // Bare brick is the exception on these streets: most fronts are rendered.
  if (plan.family === 'ladrillo' && luck(p[0], p[1], 49) > .16) plan.family = floors > 2 ? 'bloque' : 'obra';
  const { family } = plan;
  if (family === 'nave' || family === 'civic' || family === 'panel') return plan;
  const q = quarterAt(p[0], p[1]), a = luck(p[1], p[0], 41), b = luck(p[0], p[1], 43), look = plan.look = { plinth: null };
  if (FRONTS[family]) {
    [look.win, look.low] = pick(a, FRONTS[family]);
    look.walls = q.walls;
    // Upper floors still in hollow brick, waiting for better times.
    if (floors === 2 && family === 'obra' && b < q.raw) look.win = 35;
    if (look.low === 4 || look.low === 30 || look.low === 34 && b > .5) look.plinth = pick(b * 7 % 1, q.plinth);
    look.trim = pick(b * 13 % 1, [0xf6f3ea, 0xd9d2c3, 0xe9ddc6, 0xc9a98c, 0xb9c4c2]);
    look.cornice = pick(b * 29 % 1, [.06, .12, .22, .3])
  }
  if (floors < 3) look.trade = q.trade * (nearest(p[0], p[1])?.s.name ? 1.5 : .5);
  return plan
}

// ------------------------------------------------------------------ shops
// Boards over the shops that scene/barrios.js draws, one trade for each panel.
const TRADES = [
  ['#174a58', '#f6e3b0', 'Bar Los Compadres', 'Bar La Cuesta', 'Mesón El Repecho', 'Bar Casa Loli', 'Cafetería Amanecer'],
  ['#4f7a3a', '#f7f2dc', 'Frutas Los Primos', 'Verdulería Mari Paz', 'Frutería La Huerta', 'Frutas El Canasto'],
  ['#f1dfe4', '#7a2f52', 'Peluquería Reme', 'Barbería El Tupé', 'Estética Azahar', 'Peluquería Mechas'],
  ['#e0a93a', '#23282a', 'Ferretería La Tuerca', 'Droguería Nieves', 'Pinturas Lucero', 'Ferretería Hnos. Vela'],
  ['#f0dcae', '#5b3418', 'Panadería La Espiga', 'Horno San Telmo', 'Churrería La Rueda', 'Panadería Migas'],
  ['#8c3b2b', '#f4ecd6', 'Alimentación Paqui', 'Autoservicio El Barrio', 'Carnicería Hnos. Rubio', 'Ultramarinos La Loma', 'Pescadería La Traíña'],
  ['#2f6f7a', '#fff4d8', 'Bazar Todo Hogar', 'Mercería El Dedal', 'Papelería Tiza', 'Zapatería Paso a Paso'],
  ['#a3432a', '#f7eed8', 'Pollos El Corral', 'Asador La Brasa', 'Freiduría El Cartucho', 'Pizzería Mamá Pepa'],
  ['#e9e2cf', '#5a2322', 'Kiosco Chuches', 'Prensa y Loterías Suerte', 'Copistería El Folio'],
  ['#245a86', '#ffffff', 'Arreglos de Móviles', 'Electrodomésticos Luz', 'Bicis Pedal', 'Autoescuela Cambio']
];
// Shops that another module builds in this area.
const KEPT = [[-1509, -714], [-1455, -331], [-2635, 1585], [-1995, 74]];
const names = placards(), rowOf = new Map(), closed = new Set();
const board = (n, r) => {
  const [back, ink, ...list] = TRADES[n], text = pick(r, list);
  if (!rowOf.has(text)) rowOf.set(text, names.board(text, { back, ink, face: `${n % 2 ? '800 38px Verdana' : '700 44px Georgia'}, "DejaVu Sans", serif` }));
  return rowOf.get(text)
};
for (const [h, p, style] of buildings) {
  if (style || h > 40 || !inZone(p[0], p[1])) continue;
  const own = luck(p[0], p[1]);
  if (own * 13 % 1 > .5 || KEPT.some(([x, z]) => hypot(p[0] - x, p[1] - z) < 32)) continue;
  const plan = restyle(h, p, style), { family, floors, edges, main, n, level } = plan;
  if (['nave', 'civic', 'panel', 'chalet', 'adosado'].includes(family) || own * 13 % 1 >= (plan.look?.trade ?? .5)) continue;
  const bay = barrios.STYLE[family].bay, ground = min(h - .18, family === 'reciente' ? 3.6 : 3.25);
  for (const e of edges) {
    if (e.kind !== 'front' || e.d < 2.1) continue;
    const cols = max(1, Math.round(e.d / bay)), w = e.d / cols, doorBay = floor(cols * (cols > 3 ? .5 : own < .5 ? 0 : .99));
    for (let k = 0; k < cols; k++) {
      if (e === main && (floors > 2 ? k % 6 === min(cols - 1, 2) : k === doorBay) || luck(p[0] + k, p[1] + e.i, 2) >= .6) continue;
      const t = (k + .5) * w, x = e.x + e.u * t, z = e.z + e.v * t;
      if (n > 0) names.hang(board((floor(own * 600) + e.i + k) % 10, luck(x, z, 5)), x, level + ground - .74, z, w - .24, .66, Math.atan2(-e.v, -e.u));
      else names.hang(board((floor(own * 600) + e.i + k) % 10, luck(x, z, 5)), x, level + ground - .74, z, w - .24, .66, Math.atan2(e.v, e.u));
      if (luck(z, x, 6) < .22) closed.add(p[0] + ',' + e.i + ',' + k)
    }
  }
}
names.finish();

// -------------------------------------------------------- what each house has
const base = hub.building;
hub.building = (h, p, detail, style) => {
  if (!inZone(p[0], p[1]) || style === 3) return base(h, p, detail, style);
  const plan = restyle(h, p, style);
  vecindario.tune(h, p, style);
  plan.tiled = null;
  base(h, p, detail, style);
  // Another district may have a model of its own on this plot.
  if (!detail || plan.tiled === null) return;
  vecindario.dress(h, p, plan);
  fronts(h, p, plan);
  if (!low && !plan.tiled && plan.floors < 4) rooftop(h, p, plan)
};
const TOLDOS = [0x1f6b5e, 0xa83a2a, 0xd8c79c, 0x2f6d8c, 0xc98b2f, 0x6d7f4a];

function fronts(h, p, plan) {
  const { family, floors, own, main, n, level, look } = plan;
  if (!look) return;
  const bay = barrios.STYLE[family].bay, ground = min(h - .18, family === 'reciente' ? 3.6 : 3.25);
  for (const e of plan.edges) {
    if (e.kind !== 'front' || e.d < 2.1) continue;
    const { x, z, d, u, v } = e, light = .8 + .24 * (v - u * .65) * n;
    const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
    const street = t => elevation(x + u * t, z + v * t) - level;
    const cols = max(1, Math.round(d / bay)), w = d / cols, doorBay = floor(cols * (cols > 3 ? .5 : own < .5 ? 0 : .99));
    const face = (a, b, y, Y, k, r, f = 1) => quad(pt(a, y, r), pt(b, y, r), pt(b, Y, r), pt(a, Y, r), k, light * f);
    const slab = (a, b, y, H, out, k) => {
      face(a, b, y, y + H, k, out);
      quad(pt(a, y + H), pt(b, y + H), pt(b, y + H, out), pt(a, y + H, out), k, light * 1.12);
      for (const t of [a, b]) quad(pt(t, y), pt(t, y, out), pt(t, y + H, out), pt(t, y + H), k, light * .75)
    };
    for (let k = 0; k < cols; k++) {
      const a = k * w, b = a + w, sill = min(ground - 1.6, .11 + (street(a) + street(b)) / 2);
      const door = e === main && (floors > 2 ? k % 6 === min(cols - 1, 2) : k === doorBay);
      const m = a + w / 2;
      if (door) {
        // Steps up to the threshold on a sloping street.
        const drop = sill - street(m);
        if (drop > .2) slab(m - .75, m + .75, street(m) - .3, drop * .5 + .3, .62, 0xb9b1a2);
        if (drop > .12) slab(m - .7, m + .7, street(m) - .3, drop + .3, .32, 0xc6beae)
      } else if (closed.has(p[0] + ',' + e.i + ',' + k)) {
        // Shut for the siesta: the shutter covers the window of the shop.
        sheet(pt(a + .1, sill, .05), pt(b - .1, sill, .05), pt(b - .1, ground - .78, .05), pt(a + .1, ground - .78, .05), 29, 1, 1, pick(own * 57 % 1, [0xffffff, 0xb9c8c4, 0xd8c39c]), light)
      } else if (look.plinth && floors < 3 && !(e === main && family === 'obra' && luck(p[0] + k, p[1] + e.i, 2) < .6)) face(a, b, sill - .3, sill + .35 + .5 * (own * 37 % 1), look.plinth, .02);
      if (low || floors < 2 || floors > 4) continue;
      // Some columns of the old houses have tiles and pots in place of a window.
      const rhythm = 2 + floor(own * 53 % 3);
      if (family === 'pesca' && cols > 1 && (k + floor(own * 11 % 2)) % rhythm === rhythm - 1) continue;
      // Awnings and washing at the upper windows.
      const rows = floors - 1, step = (h - .15 - ground) / rows;
      for (let j = 0; j < rows; j++) {
        const q = luck(e.mx + k * 3, e.mz + j * 5, 47), y = ground + j * step, half = min(1.05, w * .34);
        if (q < .11) {
          const tone = pick(own * 17 % 1, TOLDOS), Y = y + step * .84;
          quad(pt(m - half, Y, .04), pt(m + half, Y, .04), pt(m + half, Y - .75, .8), pt(m - half, Y - .75, .8), tone, light * 1.08);
          face(m - half, m + half, Y - .93, Y - .75, tone, .8, .88)
        } else if (q < .17) {
          const Y = y + step * .3;
          sheet(pt(m - half, Y - .8, .42), pt(m + half, Y - .8, .42), pt(m + half, Y, .42), pt(m - half, Y, .42), ID.cloth, 1, 1, 0xffffff, light);
          for (const s of [-half, half]) quad(pt(m + s, Y), pt(m + s, Y + .04), pt(m + s, Y + .04, .46), pt(m + s, Y, .46), 0x4a4d4c)
        }
      }
    }
  }
}

// Roof works: a floor begun and never closed, a lean-to of fibre cement, a
// pergola or simply the things that end up on a roof.
function rooftop(h, p, plan) {
  const { box, own, area } = plan, r = luck(p[1], p[0], 53);
  if (area < 34 || area > 420 || r > .62) return;
  const W = (u, v, y) => [box.cx + u * box.c - v * box.s, y, box.cz + u * box.s + v * box.c];
  const post = (u, v, y, w, H, d, k) => {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [u + i * w / 2, v + j * d / 2]);
    for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; quad(W(...a, y), W(...b, y), W(...b, y + H), W(...a, y + H), k, [.72, .88, 1, .66][i]) }
    quad(...c.map(a => W(...a, y + H)), k, 1.1)
  };
  // The corner of the plan opposite the stair head.
  const L = min(5.2, box.len / 2 - .5), D = min(3.8, box.dep - 1), s = own < .5 ? -1 : 1, u0 = s * (box.len / 2 - L / 2 - .35), v0 = 0;
  if (L < 2 || D < 2) return;
  const ends = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [u0 + i * L / 2, v0 + j * D / 2]);
  if (!ends.every(([u, v]) => { const q = W(u, v, 0); return insideRing(q[0], q[2], p) })) return;
  const wall = (a, b, H, id, tint) => { const A = ends[a], B = ends[b], n = hypot(B[0] - A[0], B[1] - A[1]); sheet(W(...A, h), W(...B, h), W(...B, h + H), W(...A, h + H), id, max(1, Math.round(n / 2.6)), max(1, Math.round(H / 2.6)), tint, .95) };
  if (r < .16) {
    // Pillars with their bars showing, and the first courses of brick.
    for (const [u, v] of ends) {
      post(u, v, h, .3, 2.5, .3, 0xb3ada0);
      for (const i of [-.08, .08]) post(u + i, v + i, h + 2.5, .025, .55, .025, 0x8a4f33)
    }
    const H = .9 + 1.4 * (own * 7 % 1);
    wall(0, 1, H, ID.citara, 0xffffff); wall(3, 0, H, ID.citara, 0xffffff);
    post(u0, v0 + .6, h, 1.1, .5, .8, 0xb8674a)
  } else if (r < .38) {
    // A laundry room or a pigeon loft under a sloping sheet.
    for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) wall(i, j, 2, i === 2 ? ID.kitchen : ID.render, plan.tint);
    const e = L / 2 + .25, f = D / 2 + .3;
    sheet(W(u0 - e, v0 + f, h + 2), W(u0 + e, v0 + f, h + 2), W(u0 + e, v0 - f, h + 2.55), W(u0 - e, v0 - f, h + 2.55), ID.deck, 2, 1, pick(own * 11 % 1, [0xc9c5ba, 0xb98a72, 0xaebdb8]), 1.05);
    for (const t of [-1, 1]) tri(W(u0 + t * L / 2, v0 + D / 2, h + 2), W(u0 + t * L / 2, v0 - D / 2, h + 2), W(u0 + t * L / 2, v0 - D / 2, h + 2.5), plan.tint, .85)
  } else if (r < .5) {
    // Cane shade over a table and two chairs.
    for (const [u, v] of ends) post(u, v, h, .08, 2.2, .08, 0x6f5a40);
    quad(...ends.map(([u, v]) => W(u * 1, v, h + 2.22)), 0xc2a468, 1.06);
    for (let i = 1; i < 5; i++) post(u0 - L / 2 + L * i / 5, v0, h + 2.24, .06, .06, D, 0x9a7d4c);
    post(u0, v0, h + .66, 1.1, .06, .8, 0xe9e4d6); post(u0, v0, h, .1, .66, .1, 0x7c7f7a);
    for (const t of [-1, 1]) { post(u0 + t * .95, v0, h + .4, .42, .06, .42, 0xf1f0ea); post(u0 + t * 1.15, v0, h + .44, .05, .45, .42, 0xf1f0ea) }
  } else {
    // Pots along the parapet and a rolled hose.
    for (let i = 0; i < 4; i++) {
      const u = u0 - L / 2 + L * (i + .5) / 4, v = v0 - D / 2 + .2, H = .4 + .5 * luck(u, own * 50 + i);
      post(u, v, h, .36, .34, .36, pick(luck(i, own * 90), [0xb3603f, 0x8d5a3c, 0xe4e0d2, 0x2f6d8c]));
      const c = W(u, v, h + .3);
      for (let k = 0; k < 4; k++) { const a = k * 1.57 + i; tri(c, [c[0] + .3 * Math.cos(a), c[1] + H, c[2] + .3 * Math.sin(a)], [c[0] + .3 * Math.cos(a + 1.2), c[1] + H * .8, c[2] + .3 * Math.sin(a + 1.2)], k === 1 ? 0xc5473f : 0x4c7a3b) }
    }
  }
}

// ---------------------------------------------------- walls of the slopes
// Where the ground climbs or falls behind the pavement, a low wall holds it.
// Footpaths keep their way through.
const ways = new Map();
for (const [, p] of urbanData.paths) for (let i = 2; i < p.length; i += 2) {
  const d = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  if (inZone(p[i], p[i + 1])) for (let t = 0; t <= d; t += 2) {
    const x = p[i - 2] + (p[i] - p[i - 2]) * t / (d || 1), z = p[i - 1] + (p[i + 1] - p[i - 1]) * t / (d || 1), k = floor(x / 16) * 10000 + floor(z / 16);
    if (!ways.has(k)) ways.set(k, []);
    ways.get(k).push([x, z])
  }
}
const wayNear = (x, z, r) => {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of ways.get((floor(x / 16) + i) * 10000 + floor(z / 16) + j) || []) if (hypot(q[0] - x, q[1] - z) < r) return true;
  return false
};
// Somebody lives within a street's width.
const homes = new Set();
for (const [, p, style] of buildings) if (style !== 3 && inZone(p[0], p[1])) homes.add(floor(p[0] / 30) * 10000 + floor(p[1] / 30));
const lived = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (homes.has((floor(x / 30) + i) * 10000 + floor(z / 30) + j)) return true; return false };
const FACES = [[0xf3efe4, 0xe3ddcf], [0xa89c86, 0x8f8470], [0xe9dcc2, 0xb5653f], [0xb9b3a6, 0xa39d90]];
const STUFF = [['plaster', 0xf3efe4], ['rubble', 0xffffff], ['plaster', 0xe9dcc2], ['concrete', 0xd6d0c4]];
const runs = [];
for (const s of segments) {
  if (s.d < 12 || s.w > 12 || s.route.structure || s.route.highwayRef || s.route.ring || !inZone((s.x + s.X) / 2, (s.z + s.Z) / 2) || !lived((s.x + s.X) / 2, (s.z + s.Z) / 2)) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, o = s.w / 2 + 3.4;
  for (const side of [-1, 1]) {
    let run = [];
    const close = () => { if (run.length > 4) runs.push({ run, side, seed: luck(run[0].x, run[0].z, 3) }); run = [] };
    for (let t = 3; t < s.d - 3; t += 2.5) {
      const nx = -v * side, nz = u * side, x = s.x + u * t + nx * o, z = s.z + v * t + nz * o, y = elevation(x, z), rise = elevation(x + nx * 3, z + nz * 3) - y;
      if (abs(rise) < .48 || run.length && rise > 0 !== run[0].up || roadGap(x, z) < 3 || wayNear(x, z, 3.2) || blockedAt(x, z, .9) || blockedAt(x + nx * 2, z + nz * 2, .5) || !inZone(x, z)) { close(); continue }
      run.push({ x, z, y, nx, nz, up: rise > 0, H: rise > 0 ? min(1.35, .4 + rise * .55) : .66 })
    }
    close()
  }
}
// Laid once every run is known, so that none stops the next.
for (const { run, seed } of runs) for (let i = 1; i < run.length; i++) {
  const a = run[i - 1], b = run[i], T = .16, [wall, cap] = FACES[floor(seed * 4)], H = run.reduce((m, q) => max(m, q.H), 0);
  localObstacle([a.x, a.z, b.x, b.z, b.x + b.nx * T * 2, b.z + b.nz * T * 2, a.x + a.nx * T * 2, a.z + a.nz * T * 2], 'wall');
  {
    const n = floor(seed * 4), at = (q, r, y) => [q.x + q.nx * r, q.y + y, q.z + q.nz * r], u = i * 2.5;
    skin(STUFF[n][0], at(a, -.006, -.4), at(b, -.006, -.4), at(b, -.006, H), at(a, -.006, H), u, u + 2.5, -.4, H, STUFF[n][1]);
    skin(STUFF[n][0], at(a, 2 * T + .006, -1.6), at(b, 2 * T + .006, -1.6), at(b, 2 * T + .006, H), at(a, 2 * T + .006, H), u, u + 2.5, -1.6, H, STUFF[n][1], .85);
    if (n === 2) for (const r of [-.1, 2 * T + .1]) skin('tile', at(a, r, H - .04), at(b, r, H - .04), at(b, T, H + .17), at(a, T, H + .17), u, u + 2.5, 0, .3, 0xffffff, r < 0 ? 1 : .92)
  }
  site((a.x + b.x) / 2, (a.z + b.z) / 2, detail => {
    const at = (q, r, y) => [q.x + q.nx * r, q.y + y, q.z + q.nz * r];
    quad(at(a, 0, -.4), at(b, 0, -.4), at(b, 0, H), at(a, 0, H), wall, 1);
    quad(at(a, 2 * T, -1.6), at(b, 2 * T, -1.6), at(b, 2 * T, H), at(a, 2 * T, H), wall, .8);
    quad(at(a, -.04, H), at(b, -.04, H), at(b, 2 * T + .04, H), at(a, 2 * T + .04, H), cap, 1.08);
    if (!detail || low) return;
    if (seed < .25) quad(at(a, -.02, -.4), at(b, -.02, -.4), at(b, -.02, .22), at(a, -.02, .22), 0x9c5b3d, .95);
    const q = luck(a.x, a.z, 9), X = a.x + a.nx * 1.5, Z = a.z + a.nz * 1.5;
    if (a.up && q < .2 && landAt(X, Z).hard < .5) (q < .13 ? agave : pricklyPear)(X, elevation(X, Z), Z, .55 + q * 2, detail)
  })
}

// ------------------------------------------------------ trees of the verges
// Open verges between the pavement and the plots, where the neighbours have
// planted whatever gives shade.
for (const s of segments) {
  if (s.d < 20 || !s.name || s.w > 12 || s.route.structure || s.route.highwayRef || s.route.ring || !inZone(s.x, s.z) || !inZone(s.X, s.Z)) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, side = luck(s.x, s.z, 12) < .5 ? 1 : -1;
  for (let t = 10; t < s.d - 8; t += 23 + 9 * luck(t, s.z, 13)) for (const k of [side, -side]) {
    const x = s.x + u * t - v * k * (s.w / 2 + 4.4), z = s.z + v * t + u * k * (s.w / 2 + 4.4);
    if (!lived(x, z) || roadGap(x, z) < 4 || wayNear(x, z, 2.6) || blockedAt(x, z, 2.2) || landAt(x, z).hard > .6) continue;
    const q = luck(x, z, 14);
    tree(x, z, q < .5 ? 'orange' : q < .72 ? 'shade' : q < .88 ? 'pine' : 'palm', q * 9 % 1);
    break
  }
}

// ------------------------------------------------------- flights of steps
for (const [kind, p] of urbanData.paths) if (kind === 2 && inZone(p[0], p[1])) for (let i = 2; i < p.length; i += 2) {
  const x = p[i - 2], z = p[i - 1], d = hypot(p[i] - x, p[i + 1] - z), u = (p[i] - x) / d, v = (p[i + 1] - z) / d, n = floor(d / .4);
  if (n > 3) site(x + u * d / 2, z + v * d / 2, detail => {
    if (!detail) return;
    const at = (t, s, y) => [x + u * t - v * s, y, z + v * t + u * s];
    for (let k = 0; k < n; k++) {
      const t = d * k / n, T = d * (k + 1) / n, y = max(...[t, T].flatMap(t => [-1.1, 1.1].map(s => { const q = at(t, s, 0); return elevation(q[0], q[2]) }))) + .04;
      quad(at(t, -1.15, y), at(T, -1.15, y), at(T, 1.15, y), at(t, 1.15, y), k % 2 ? 0xbdb4a4 : 0xaca393, 1.05);
      for (const e of [t, T]) quad(at(e, -1.15, y - .25), at(e, 1.15, y - .25), at(e, 1.15, y), at(e, -1.15, y), 0x8c8374, .9);
      for (const s of [-1.15, 1.15]) quad(at(t, s, y - .25), at(T, s, y - .25), at(T, s, y), at(t, s, y), 0x8c8374, .8)
    }
  })
}

// ------------------------------------------- cables from front to front
const roofNear = (x, z) => {
  for (const o of solids.get(floor(x / 20) * 10000 + floor(z / 20)) || []) if (o.type === 'building' && o.rise && insideRing(x, z, o.p)) return elevation(o.p[0], o.p[1]) + o.rise;
  return null
};
for (const s of segments) {
  if (s.d < 16 || s.w > 9 || s.route.structure || !inZone(s.x, s.z)) continue;
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
  for (let t = 8; t < s.d - 6; t += 24 + 20 * luck(t, s.x)) {
    const ends = [];
    for (const side of [-1, 1]) for (let o = s.w / 2 + .4; o < s.w / 2 + 5; o += .5) {
      const x = s.x + u * t - v * side * o, z = s.z + v * t + u * side * o, top = roofNear(x, z);
      if (top !== null) { ends.push([x, z, top]); break }
    }
    if (ends.length < 2) continue;
    const [a, b] = ends, y = elevation(s.x + u * t, s.z + v * t), A = min(a[2] - .3, y + 6.5), B = min(b[2] - .3, y + 6.5);
    if (min(A, B) - y < 4.4) continue;
    const party = luck(s.z, t) < .1;
    site(s.x + u * t, s.z + v * t, detail => {
      if (!detail || low) return;
      const at = k => [a[0] + (b[0] - a[0]) * k, A + (B - A) * k - .5 * 4 * k * (1 - k) * (party ? 1.3 : 1), a[1] + (b[1] - a[1]) * k];
      for (let i = 0; i < 4; i++) { const p = at(i / 4), q = at((i + 1) / 4); quad(p, q, [q[0], q[1] + .035, q[2]], [p[0], p[1] + .035, p[2]], 0x2b2b2a) }
      if (party) for (let i = 1; i < 16; i++) { const p = at(i / 16), q = at((i + .7) / 16); tri(p, q, [(p[0] + q[0]) / 2, p[1] - .34, (p[2] + q[2]) / 2], [0xc5473f, 0xf0c25a, 0x2f7f92, 0x4f8a5a, 0xf3efe4][i % 5], 1.05) }
    })
  }
}

const ladera = { inZone, wayNear, runs };
export { inZone, luck, pick, wayNear, ladera };
