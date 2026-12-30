import { hub, register } from '../core/hub.js';
import { buildings } from '../core/network.js';
import { solids } from '../core/roam.js';
import { ID, barrios, inCentre, planOf } from '../scene/barrios.js';
import { adjusted } from '../scene/precincts.js';
import { inZone as onSlope } from './ladera.js';
import { nearby, rowOf, rows } from './muestras.js';
import { colores } from './colores.js';
register({ get retratos() { return retratos } });

// Fronts of real houses, one by one: kind of building, colour of the wall and
// of the trims, height and whether there are balconies or shops below. Noted
// in December 2026, by eye, standing in the same spot in Google Street View
// (google.com/maps, images of 2014 to 2025) and in the game. The colours are
// those that look alike under the light of the game, not measured ones; doors
// and windows keep the drawing of their kind. Houses that are not in the table
// are still drawn by lot in colores.js and coloresnorte.js; in the centre and
// west of it, where those have no palette, and in La Línea they follow the portraits nearby.

const hex = s => parseInt(s, 16), counts = { rows: rows.size, found: 0, raised: 0, nearby: 0 };
const portraits = new Map();
for (const b of buildings) {
  const [h, p] = b, row = rowOf(p);
  if (!row) continue;
  counts.found++; portraits.set(p, row);
  const to = row.height;
  if (!to || Math.abs(to - h) < .6) continue;
  b[0] = to; adjusted.set(p, to); barrios.plans.delete(p); counts.raised++
}
for (const list of solids.values()) for (const o of list) if (o.type === 'building' && portraits.has(o.p) && adjusted.has(o.p) && o.rise !== adjusted.get(o.p)) { o.rise = adjusted.get(o.p); o.roof = undefined }

// The towns without a palette of their own: the centre, La Bajadilla, El Cobre,
// Los Barrios and La Línea.
// So do the towns of the arc of the bay that have no palette: Puente Mayorga,
// Campamento, Guadarranque, Taraguilla, the Station and western San Roque.
const bayTowns = (x, z) => z < -4700 && x < 6250 && (z < -7400 ? x > 500 && (x < 4240 || z > -8560) : x > 1700);
// And Palmones, Los Cortijillos and the estates of Guadacorte.
const palmones = (x, z) => x > -1000 && x < 1700 && z < -4760 && z > -7950;
const loose = (x, z) => bayTowns(x, z) || palmones(x, z) || x > -5480 && x < -3640 && z > -6720 && z < -4870 || x > 6000 && z > -9200 && z < -2760 || x > -3500 && x < -250 && z > -950 && z < 1000 && (inCentre(x, z) || !colores.quarterOf(x, z) && !onSlope(x, z));
function follow(h, p, style) {
  const plan = planOf(h, p, style);
  if (plan.look !== undefined || plan.followed || ['nave', 'civic', 'panel'].includes(plan.family)) return;
  plan.followed = true;
  const row = nearby(p, h > 10.4);
  if (!row) return;
  counts.nearby++;
  plan.family = row.kind === 'chalet' && !plan.detached ? 'adosado' : row.kind;
  plan.look = { trim: row.trim, walls: [row.kind === 'ladrillo' ? 0xffffff : row.wall] };
  if (row.more.includes('x')) plan.look.alt = ID[plan.family] + 2
}

const before = hub.building;
hub.building = (h, p, detail, style) => {
  if (!portraits.has(p) && style !== 3 && loose(p[0], p[1])) follow(h, p, style);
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
