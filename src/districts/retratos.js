import { hub, register } from '../core/hub.js';
import { buildings } from '../core/network.js';
import { solids } from '../core/roam.js';
import { ID, barrios, planOf } from '../scene/barrios.js';
import { adjusted } from '../scene/precincts.js';
import { PORTRAITS } from './retratosdatos.js';
register({ get retratos() { return retratos } });

// Fronts of real houses, one by one: kind of building, colour of the wall and
// of the trims, height and whether there are balconies or shops below. Noted
// in December 2026, by eye, standing in the same spot in Google Street View
// (google.com/maps, images of 2014 to 2025) and in the game. The colours are
// those that look alike under the light of the game, not measured ones; doors
// and windows keep the drawing of their kind. Houses that are not in the table
// are still drawn by lot in colores.js and coloresnorte.js.

const STOREY = [3.6, 3.6, 6.7, 9.7, 12.8, 15.8, 18.9, 21.9, 25];
const KIND = { p: 'pesca', c: 'chalet', b: 'bloque', l: 'ladrillo', r: 'reciente', a: 'adosado', o: 'obra', n: 'nave', v: 'civic', k: 'panel' };
const hex = s => parseInt(s, 16), id = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
// Rows: x z kind wall trim [options]. Options: x without balconies, s with
// shops, f3 three floors, Rhhhhhh railings, t tiled roof, z tiled front.
const rows = new Map(), counts = { rows: 0, found: 0, raised: 0 };
for (const line of PORTRAITS.trim().split('\n')) {
  const [x, z, kind, wall, trim, ...more] = line.split(' ');
  rows.set(id(x, z), { kind: KIND[kind], wall: hex(wall), trim: hex(trim), more });
  counts.rows++
}
const portraits = new Map();
for (const b of buildings) {
  const [h, p] = b, row = rows.get(id(p[0], p[1]));
  if (!row) continue;
  counts.found++; portraits.set(p, row);
  const f = row.more.find(o => /^f\d+$/.test(o)), to = f && (STOREY[+f.slice(1)] ?? +f.slice(1) * 3.05 + .4);
  if (!f || Math.abs(to - h) < .6) continue;
  b[0] = to; adjusted.set(p, to); barrios.plans.delete(p); counts.raised++
}
for (const list of solids.values()) for (const o of list) if (o.type === 'building' && portraits.has(o.p) && adjusted.has(o.p) && o.rise !== adjusted.get(o.p)) { o.rise = adjusted.get(o.p); o.roof = undefined }

const before = hub.building;
hub.building = (h, p, detail, style) => {
  const row = portraits.get(p), plan = row && planOf(h, p, style);
  if (plan && !plan.portrait) {
    plan.portrait = true; plan.family = row.kind;
    const look = plan.look = { trim: row.trim, trade: row.more.includes('s') ? .99 : 0 };
    // The brick panel keeps its own colour.
    look.walls = [row.kind === 'ladrillo' ? 0xffffff : row.wall];
    if (row.more.includes('x')) look.alt = ID[row.kind] + 2;
    if (row.more.includes('t')) look.roof = 'tile';
    if (row.more.includes('z')) { look.win = look.alt = ID.azulejo; look.low = ID.azulejo + 1; look.plinth = 1 }
    const rail = row.more.find(o => o[0] === 'R'); if (rail) look.rail = hex(rail.slice(1))
  }
  before(h, p, detail, style)
};

const retratos = { counts, portraits };
export { retratos };
