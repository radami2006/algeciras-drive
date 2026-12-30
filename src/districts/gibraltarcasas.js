import { hub, register } from '../core/hub.js';
import { buildings, floor, hypot } from '../core/network.js';
import { low } from '../core/graphics.js';
import { quad } from '../scene/world.js';
import { ID, barrios, planOf, sheet } from '../scene/barrios.js';
import { adjusted, inGibraltar } from '../scene/precincts.js';
import { CASAS } from './gibraltardatos.js';
register({ get gibraltarcasas() { return gibraltarcasas } });

// The houses, estates and towers of Gibraltar one by one: kind, colours and
// height of each front, noted in December 2026 by eye in Google Street View
// (google.com/maps, images of 2014 to 2026), measured against the outlines of
// OpenStreetMap. Number of windows, doors and the place of each bay window are
// approximate, and every shop carries an invented name.
//
// Kinds: g green shutters, r blue shutters, w pale louvres, p bare sashes,
// e estate, t tower, s dressed stone, n shed, v public building, l brick.
// Options: T tiled, F flat, S shops below, N none, m glazed bays, b balconies,
// q dark quoins, a arcade below, V projecting grey roof, P colour of the balconies.
const hex = s => parseInt(s, 16);
const FAMILY = { g: 'georgian', r: 'regency', w: 'georgian', p: 'georgian', e: 'estate', t: 'tower', s: 'garrison', n: 'nave', v: 'civic', l: 'ladrillo' };
const PANELS = { g: [ID.georgian + 2, ID.georgian + 3], r: [ID.regency + 2, ID.regency + 3], w: [ID.persiana, ID.persiana], p: [ID.guillotina, ID.guillotina] };
const rows = new Map(), counts = { rows: 0, followed: 0 };
const id = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
for (const line of CASAS.trim().split('\n')) {
  const [x, z, kind, walls, , more = ''] = line.split(' '), panel = more.match(/P([0-9a-f]{6})/), flags = more.replace(/P[0-9a-f]{6}/, '');
  rows.set(Math.round(x * 10) + ',' + Math.round(z * 10), { x: +x, z: +z, kind, walls: walls.split(',').map(hex), panel: panel && hex(panel[1]), flags });
  counts.rows++
}
function apply(plan, row) {
  const { kind, flags } = row, panels = PANELS[kind];
  plan.family = FAMILY[kind];
  const look = plan.look = { walls: kind === 'l' ? [0xffffff] : row.walls, trade: flags.includes('S') ? .99 : flags.includes('N') || kind === 'e' || kind === 't' ? 0 : .12 };
  if (panels) { look.win = panels[0]; look.alt = flags.includes('b') ? panels[1] : panels[0]; look.plain = !flags.includes('b'); if (kind === 'p' || kind === 'w') look.cornice = .22 }
  if (row.panel) look.panels = [row.panel];
  look.roof = flags.includes('T') ? 'tile' : 'flat';
  plan.gib = flags
}
// Houses that cannot be seen from a street take the look of one of the three
// nearest that can, of the same size.
const known = [];
for (const [h, p] of buildings) { const row = inGibraltar(p[0], p[1]) && rows.get(id(p)); if (row && 'grwpse'.includes(row.kind) && row.kind !== 's') known.push([p[0], p[1], h > 10.4, row]) }
function neighbour(p, tall) {
  const near = [];
  for (const [x, z, t, row] of known) { const d = hypot(x - p[0], z - p[1]); if (t === tall && d < 110) near.push([d, row]) }
  if (near.length < 2) return;
  near.sort((a, b) => a[0] - b[0]);
  const luck = Math.abs(Math.sin(p[0] * 12.9898 + p[1] * 78.233) * 43758.5453) % 1;
  return near[floor(luck * Math.min(3, near.length))][1]
}

// A window and its frame stand out from the wall: white joinery of the glazed
// bays that close the balconies of the old town, on iron brackets.
function bay(e, t, y, w, h, out) {
  const at = (s, r, q) => [e.x + e.u * s + e.nx * r, q, e.z + e.v * s + e.nz * r], a = t - w / 2, b = t + w / 2, light = .95;
  sheet(at(a, out, y + .75), at(b, out, y + .75), at(b, out, y + h - .25), at(a, out, y + h - .25), ID.hueco, Math.max(1, Math.round(w / .8)), 1, 0xffffff, light, false, .3);
  for (const s of [a, b]) sheet(at(s, 0, y + .75), at(s, out, y + .75), at(s, out, y + h - .25), at(s, 0, y + h - .25), ID.hueco, 1, 1, 0xffffff, .85, false, .3);
  quad(at(a, out, y), at(b, out, y), at(b, out, y + .75), at(a, out, y + .75), 0xf4f3ec, light);
  for (const s of [a, b]) { quad(at(s, 0, y), at(s, out, y), at(s, out, y + .75), at(s, 0, y + .75), 0xe6e4da, .85) }
  quad(at(a - .08, 0, y + h - .25), at(b + .08, 0, y + h - .25), at(b + .08, out + .1, y + h - .25), at(a - .08, out + .1, y + h - .25), 0x9aa39c, .7);
  quad(at(a - .08, out + .1, y + h - .25), at(b + .08, out + .1, y + h - .25), at(b + .08, 0, y + h - .02), at(a - .08, 0, y + h - .02), 0xb9bfb6, 1.05);
  quad(at(a, 0, y), at(b, 0, y), at(b, out, y), at(a, out, y), 0xd8d5c9, .55)
}
function extras(plan, h, detail) {
  if (!detail || low || !plan.gib) return;
  const { gib } = plan, storeys = plan.floors - 1, step = storeys > 0 && (h - .15 - 3.25) / storeys;
  for (const e of plan.edges) {
    if (e.kind !== 'front' && !gib.includes('V') || e.d < (gib.includes('V') ? 1 : 5)) continue;
    if (gib.includes('m')) {
      const n = Math.max(1, floor(e.d / 9)), bayW = e.d / Math.max(1, Math.round(e.d / 3.1));
      for (let i = 0; i < n; i++) for (let j = 0; j < storeys; j++) {
        if (j === storeys - 1 && storeys > 2 && i % 2) continue;
        const t = (floor((e.d * (i + .5) / n) / bayW) + .5) * bayW;
        bay(e, t, 3.25 + j * step + .12, bayW * .92, step - .1, .85)
      }
    }
    // The blocks of Laguna Estate carry a thin grey roof that sails past the walls.
    if (gib.includes('V')) {
      const at = (t, r, q) => [e.x + e.u * t + e.nx * r, q, e.z + e.v * t + e.nz * r], o = .95, k = 0x74787c;
      quad(at(-o, o, h + .5), at(e.d + o, o, h + .5), at(e.d + o, o, h + .72), at(-o, o, h + .72), k, .9);
      quad(at(-o, o, h + .72), at(e.d + o, o, h + .72), at(e.d, -1.2, h + 1.05), at(0, -1.2, h + 1.05), 0x8f9396, 1.05);
      quad(at(0, 0, h + .06), at(e.d, 0, h + .06), at(e.d + o, o, h + .5), at(-o, o, h + .5), 0xb9bab6, .62)
    }
    if (gib.includes('q')) for (const t of [.01, e.d - .71]) for (let y = 0; y < h - .6; y += 1) {
      const w = floor(y) % 2 ? .7 : .45, a = t < 1 ? t : e.d - w - .01, at = (s, q) => [e.x + e.u * s + e.nx * .04, q, e.z + e.v * s + e.nz * .04];
      quad(at(a, y), at(a + w, y), at(a + w, y + .82), at(a, y + .82), 0x6d7074, .95)
    }
  }
}

const before = hub.building;
hub.building = (h, p, detail, style) => {
  if (!inGibraltar(p[0], p[1])) return before(h, p, detail, style);
  const plan = planOf(h, p, style);
  if (!plan.seen) {
    plan.seen = true;
    const row = rows.get(id(p)) || style !== 3 && plan.family !== 'garrison' && plan.family !== 'tower' && p[1] > -1800 && neighbour(p, h > 10.4);
    if (row) { apply(plan, row); if (!rows.has(id(p))) counts.followed++ }
  }
  before(h, p, detail, style);
  extras(plan, adjusted.get(p) ?? h, detail)
};

const gibraltarcasas = { rows, counts };
export { gibraltarcasas };
