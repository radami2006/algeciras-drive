import { abs, floor, hypot, index, junctions, key, max, min, routes, segments } from '../core/network.js';
import { insideBuilding } from '../core/roam.js';
import { projectRoad } from '../core/roadworks.js';
import { elevation } from '../core/terrain.js';
import { urbanData } from '../data/urban.js';
import { transport } from '../data/transport.js';
import { POINTS, REFS, WAYS } from './lanedata.js';

// The cross section of every street: class, lanes each way, width between
// kerbs and speed limit. The extracts call every main road 9 m wide, a slip
// road and an avenue alike; lanedata.js has what the map and the orthophoto
// say of each one. Widths are those of the Spanish standards (3.1-IC and 8.2-IC)
// wherever there is no measure, and so approximate.
//
//   route.kind    m motorway, t trunk, p s e primary to tertiary, u r l v
//   route.link    a slip road
//   route.fore    lanes along the points of the way; route.back, against them
//   route.lanes   both together
//   route.wide    metres between kerbs; route.inset, from there to the lanes
//   route.limit   km/h
//   route.plain   without markings, as mapped
// Counted on the orthophoto where the map gives no lanes.
const COUNTED = { 248: 2 };
const num = s => parseInt(s, 36);
const table = new Map();
{
  let id = 0;
  for (const item of WAYS.split(' ')) {
    const [step, code] = item.split(':'), m = /^([a-zA-Z])(\d)(\d?)(?:w([0-9a-z]{2}))?(?:k([0-9a-z]))?(x?)$/.exec(code);
    id += num(step);
    if (!m) { console.warn('lanedata.js', item); continue }
    table.set(id, { kind: m[1].toLowerCase(), link: m[1] < 'a', fore: +m[2], back: +(m[3] || 0), wide: m[4] ? num(m[4]) / 10 : 0, limit: m[5] ? num(m[5]) * 10 : 0, plain: !!m[6] })
  }
}
// Read before anything asks for the numbered roads or the mapped points.
for (const [ref, ids] of Object.entries(REFS)) {
  let id = 0;
  const list = transport.refs[ref] ||= [];
  for (const step of ids.split(' ')) { id += num(step); if (!list.includes(id)) list.push(id) }
}
// The first extract marks its trunk roads (tools/urban.py); so do these.
for (const [id, d] of table) if (d.kind === 'm' || d.kind === 't' && d.limit >= 70) urbanData.ways[id] = (urbanData.ways[id] || 0) | 32;
for (const [kind, xs] of Object.entries(POINTS)) (urbanData.points[kind] ||= []).push(...xs.split(' ').map(Number));

// Streets whose own module lays kerbs, islands and gardens to a fixed width.
const FITTED = /^Avenida (Virgen del Carmen|Juan Pérez Arriete|Carlos Cano)$/;
const seafront = r => r.name === 'N-350' && r.length > 300 && r.parts.some(s => s.x < -480 && s.z > -780 && s.z < -490);
const major = r => 'mtpse'.includes(r.kind);

const known = r => table.get(r.id) ?? table.get(r.from) ?? table.get(r.like);
function sectionOf(route) {
  const flags = urbanData.ways[route.id] || 0, one = !!(flags & 24), d = known(route);
  const kind = d?.kind || (route.w >= 9 ? 'e' : route.w > 5 ? 'r' : 'v');
  let fore = d?.fore || flags & 7 || 1, back = one ? 0 : d?.back || 1;
  if (COUNTED[route.id]) fore = COUNTED[route.id];
  // One way by oneways.js, two lanes in the table: they run side by side.
  if (one && d?.back) fore = max(1, 'mtpse'.includes(kind) ? fore : 1);
  return { kind, link: !!d?.link, fore, back, limit: d?.limit || 0, plain: !!d?.plain, measured: d?.wide || 0 }
}
const LANE = { m: 3.5, t: 3.5, p: 3.3, s: 3.3, e: 3.25 };
// The avenues of Los Barrios: one lane each way between planted beds, measured
// on the PNOA orthophoto. [width between kerbs]
const SLIM = {};
for (const [w, ids] of [[4.1, [5262, 5263]], [3.5, [5348, 5370, 5379, 5380, 5427, 5433, 5435]], [4.3, [5317, 5318, 5406, 5407, 5447, 5448]]]) for (const id of ids) SLIM[id] = w;
function settleWidth(route) {
  if (SLIM[route.id]) { route.wide = SLIM[route.id]; route.inset = 0; route.fore = route.lanes = 1; route.back = 0; if (route.kind === 'r') route.kind = 'e'; return }
  const r = route, n = r.fore + r.back, lane = LANE[r.kind];
  r.inset = 0;
  // Slip roads come at the width of a street; on the open road that is redone too.
  if (r.ring || !lane || r.w < 9 && !r.open || FITTED.test(r.name) || seafront(r)) { r.wide = r.w === 10 ? 7.5 : r.w; return }
  if (r.open) {
    // Hard shoulders beyond the edge lines.
    r.inset = r.link ? .55 : r.kind === 'm' ? 1.1 : r.kind === 't' ? .9 : .55;
    r.wide = n * (n === 1 && !r.back ? 4 : lane) + 2 * r.inset;
    return
  }
  const usual = r.back ? [0, 6, 7.2, 10.2, 13.4][min(n, 4)] : [0, 4.8, 6.8, 10, 13.2][min(n, 4)];
  r.wide = max(r.measured || usual, n * 2.95 + (n > 4 ? .4 : 0))
}

// Width and lanes for a bridge (crossings.js), before the streets are laid out.
function deckSection(route) {
  const flags = urbanData.ways[route.id] || 0, d = known(route), one = !!(flags & 16) || !!d && !d.back;
  const fore = d?.fore || flags & 7 || (route.w >= 9 ? 2 : 1), n = one ? fore : max(2, fore + (d?.back || 1));
  const kind = d?.kind || 'e', open = route.highwayRef || flags & 32;
  if (route.w === 10) return { one, lanes: n, w: 7.5 };
  if (route.w < 9 || !LANE[kind]) return { one, lanes: one ? n : route.w > 5.2 ? 2 : 1, w: route.w };
  if (open) return { one, lanes: n, w: one ? n === 1 ? 5 : n * 3.5 + 1.8 : n * 3.5 + 1.3 };
  return { one, lanes: n, w: max(d?.wide || 0, (one ? [0, 4.8, 6.8, 10, 13.2] : [0, 6, 7.2, 10.2, 13.4])[min(n, 4)], n * 2.95) }
}

// Both carriageways of an avenue are mapped by their middle lines. Where the
// lines run closer than two full widths they share what there is, and half a
// metre stays for the double line between them.
function partnerOf(s, x, z, reach = 26) {
  let best = null;
  const k = key(x, z, 48);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of index.get(k + i * 10000 + j) || []) {
    if (n.route === s.route || !n.route.oneWay || n.route.ring || n.route.structure && !n.route.structure.level || (n.dx * s.dx + n.dz * s.dz) > -.86) continue;
    const a = (x - n.x) * n.dx + (z - n.z) * n.dz;
    if (a < -2 || a > n.d + 2) continue;
    const c = max(0, min(n.d, a)), e = (n.x + n.dx * c - x) * s.dz - (n.z + n.dz * c - z) * s.dx;
    // Traffic keeps right: the other carriageway is on the left.
    if (e > 1.5 && e < reach && (!best || e < best.e)) best = { n, e }
  }
  return best
}
function shareWidths() {
  const room = new Map();
  for (const s of segments) {
    const r = s.route;
    if (!r.oneWay || r.ring || r.structure || !LANE[r.kind] || r.w !== r.base) continue;
    for (let t = min(4, s.d / 2); t < s.d; t += 8) {
      const p = partnerOf(s, s.x + s.dx * t, s.z + s.dz * t, 14);
      if (p && LANE[p.n.route.kind]) { if (!room.has(r)) room.set(r, []); room.get(r).push([p.e, p.n.route]) }
    }
  }
  for (const [r, list] of room) {
    if (list.length * 8 < r.length * .3) continue;
    list.sort((a, b) => a[0] - b[0]);
    const [e, other] = list[floor(list.length * .3)], share = r.wide / (r.wide + other.wide), most = (e - .45) * 2 * share;
    if (r.wide <= most || FITTED.test(r.name) || seafront(r)) continue;
    // A lane that does not fit belongs to a stretch further on.
    while (r.fore > 2 && !r.back && most < r.fore * 2.95) r.fore = r.lanes = r.fore - 1;
    r.narrow = max(most, (r.fore + r.back) * 2.8 + .2)
  }
  for (const r of room.keys()) if (r.narrow) { r.inset = min(r.inset, max(0, (r.narrow - r.fore * 3) / 2)); r.wide = r.narrow }
}

// An avenue wider than its nine metres in the extract stays at those where a
// house or the trench of a tunnel would take its outer lane, with the lanes that fit.
function squeeze() {
  for (const r of routes) {
    if (r.structure || r.ring || r.w !== 9 || r.wide <= 9) continue;
    const hit = r.parts.some(s => {
      for (let t = 1; t < s.d; t += 5) for (const o of [-r.wide / 2, 1 - r.wide / 2, r.wide / 2 - 1, r.wide / 2]) {
        const x = s.x + s.dx * t + s.dz * o, z = s.z + s.dz * t - s.dx * o;
        if (insideBuilding(x, z, elevation(x, z) + .5) || projectRoad(x, z, null, .3)) return true
      }
      return false
    });
    if (!hit) continue;
    r.wide = 9; r.inset = 0;
    if (!r.back) r.fore = min(r.fore, 3);
    else if (r.lanes > 3) r.fore = r.back = 1;
    r.lanes = r.fore + r.back
  }
}

// The old lanes of La Línea run between house fronts closer than the width of
// their class: there the roadway keeps to the tightest pair of fronts.
// Four streets of the old Los Barrios and one of La Línea do the same.
const TIGHT = new Set([5054, 5055, 5139, 5695, 7424]);
function fitLanes() {
  for (const r of routes) {
    const p = r.parts[0];
    if (r.structure || r.ring || r.wide > 7.5 || !p || !TIGHT.has(r.id) && !(p.x > 6880 && p.z > -7000 && p.z < -2790 || p.x > 5960 && p.z > -9100 && p.z < -6000)) continue;
    let half = r.wide / 2;
    for (const s of r.parts) for (let t = min(1, s.d / 2); t < s.d; t += 1) for (const side of [-1, 1])
      while (half > 1.3) {
        const o = side * (half + .15), x = s.x + s.dx * t + s.dz * o, z = s.z + s.dz * t - s.dx * o;
        if (!insideBuilding(x, z, elevation(x, z) + .5)) break;
        half -= .1
      }
    r.wide = min(r.wide, 2 * half)
  }
}

// Called by markings.js once every way knows its direction and surroundings.
function profileWays() {
  for (const r of routes) {
    Object.assign(r, sectionOf(r));
    r.plain ||= r.earth;
    r.base = r.w;
    r.lanes = r.fore + r.back;
    // Open road: with shoulders and edge lines in place of kerbs.
    r.open = !r.ring && !r.structure && (r.kind === 'm' || r.highwayRef && !r.urban || r.kind === 't' && r.limit >= 70 || major(r) && r.w >= 9 && (r.country || r.limit >= 70));
    settleWidth(r)
  }
  shareWidths();
  squeeze();
  fitLanes()
}

// Where the lanes lie across a street, in metres to the left of its middle:
// [right edge, line between both directions, left edge].
function laneBox(s, W) {
  const r = s.route, half = W / 2 - (r.inset || 0), n = r.fore + r.back;
  return [-half, r.back ? -half + 2 * half * r.fore / n : half, half]
}

export { SLIM, deckSection, major, partnerOf, profileWays, laneBox, FITTED, seafront };
