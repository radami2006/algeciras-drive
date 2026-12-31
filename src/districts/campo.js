import { COURTS } from './canchasdatos.js';
import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, areas, atan2, buildings, cos, floor, hypot, index, key, max, min, segments, sin } from '../core/network.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, box, cells, cover, cylinder, disc, pavement, quad, scene, tri } from '../scene/world.js';
import { landBase } from '../scene/landcover.js';
import { atm, atmGLSL } from '../scene/skystate.js';
import { localFrame } from '../scene/landmarks.js';
import { roadWidth } from '../scene/markings.js';
import { parked, parkingColors } from '../scene/streets.js';
import { barrios } from '../scene/barrios.js';
import { bayTown, blockedAt, grove, oleander, palm, shrub, stonePine } from '../scene/vegetation.js';
import { seat } from '../scene/waterfront.js';
import { PLACES, RIVER, WAYS } from './campovias.js';

// The towns between Algeciras and La Linea: Los Barrios, Palmones, Guadarranque,
// Taraguilla, San Roque, Puente Mayorga and Campamento. Outlines follow
// OpenStreetMap and were checked against the PNOA orthophoto. The church of San
// Isidro (tower-front of four bodies, 1766-69, bare ashlar, side fronts with a
// lean-to roof and an oculus) follows the description at
// https://es.hispanopedia.com/wiki/Iglesia_de_San_Isidro_Labrador_(Los_Barrios)
// Every other front, height and piece of furniture is approximate.
const inBay = (x, z) => x > -10500 && x < 6900 && z > -9240 && z < -4600 || x > 8600 && x < 10500 && z > -8000 && z < -6500;
const luck = (a, b = 0) => {
  let h = Math.imul(floor(a * 97) ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(floor(b * 89) + 0x2f6e2b1, 0x85ebca77);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296
};
// Work in world heights; add() measures from the ground instead.
const site = (x, z, fn) => { const k = key(x, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(fn) };
const off = (x, z, ax, az, bx, bz) => {
  const u = bx - ax, v = bz - az, t = max(0, min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v || 1)));
  return hypot(x - ax - u * t, z - az - v * t)
};
// The streets of a square of 48 m and its eight neighbours, each once, as
// plain numbers: the districts ask for this distance hundreds of thousands of
// times while they load.
const around = new Map();
function streetsBy(k) {
  const list = new Set();
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of index.get(k + i * 10000 + j) || []) list.add(s);
  const all = [...list], line = new Float64Array(all.length * 5);
  all.forEach((s, i) => line.set([s.x, s.z, s.X - s.x, s.Z - s.z, (s.X - s.x) ** 2 + (s.Z - s.z) ** 2 || 1], i * 5));
  const found = { all, line };
  around.set(k, found);
  return found
}
function roadGap(x, z) {
  let best = 60;
  const k = key(x, z, 48), { all, line } = around.get(k) || streetsBy(k);
  for (let i = 0, o = 0; i < all.length; i++, o += 5) {
    const u = line[o + 2], v = line[o + 3], a = x - line[o], b = z - line[o + 1];
    let t = (a * u + b * v) / line[o + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d2 = (a - u * t) ** 2 + (b - v * t) ** 2;
    if (d2 >= (best + 40) ** 2) continue; // no street is 80 m wide
    const w = roadWidth(all[i]) / 2;
    if (d2 < (best + w) ** 2) best = min(best, Math.sqrt(d2) - w)
  }
  return best
}
// Once everything is in its place hardly anybody asks.
register({ forgetStreets: () => around.clear() });
const boundsOf = p => {
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  return [x, z, X, Z]
};
const rim = (x, z, p) => {
  let best = Infinity;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) best = min(best, off(x, z, p[j], p[j + 1], p[i], p[i + 1]));
  return best
};
const areaOf = p => { let t = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) t += p[j] * p[i + 1] - p[i] * p[j + 1]; return abs(t) / 2 };

// ------------------------------------------------------------------ the river
// The relief of the municipality of Algeciras ends in a flat plain where the
// Palmones divides round its marsh. The mapped channels are dug to a gentle
// bank, so the water line follows the outline and not the six-metre nodes.
if (elevations) {
  const [outer, isle] = RIVER, [x0, z0, x1, z1] = boundsOf(outer);
  for (let j = floor((z0 - 24 + 9240) / 6); j <= (z1 + 9240) / 6; j++) for (let i = floor((x0 - 24 + 10560) / 6); i <= (x1 + 24 + 10560) / 6; i++) {
    const x = i * 6 - 10560, z = j * 6 - 9240;
    if (z > -4112 || z > -4744 && x > 736 - (z + 4740) * 1.3) continue;
    const wet = insideRing(x, z, outer) && !insideRing(x, z, isle), d = min(rim(x, z, outer), rim(x, z, isle));
    if (!wet && d > 16) continue;
    const at = j * gridWidth + i, gap = roadGap(x, z), h = elevations[at];
    if (gap < 6 || h > 90) continue;
    // One even fall through the waterline: steeper steps show the grid. On the
    // town side it also fills the older, wider channel.
    const town = !wet && x > 40 && x < 735 && z < -4985 + (x - 62) * .27;
    elevations[at] = Math.round(20 * (wet ? min(h / 20, -min(2.6, d * .15)) : town ? d < 12 ? d * .15 : max(1.8, h / 20) : max(.05, min(h / 20, d * .08))))
  }
}

// Beaches keep their line but lose the six-metre steps of the relief.
if (elevations) for (const [kind, p] of areas) {
  if (kind !== 'beach' || !inBay(p[0], p[1])) continue;
  const [x0, z0, x1, z1] = boundsOf(p), nodes = [];
  for (let j = floor((z0 - 20 + 9240) / 6); j <= (z1 + 20 + 9240) / 6; j++) for (let i = floor((x0 - 20 + 10560) / 6); i <= (x1 + 20 + 10560) / 6; i++) {
    const x = i * 6 - 10560, z = j * 6 - 9240;
    if (z > -4760 && x > 650 && x < 900 || !insideRing(x, z, p) && rim(x, z, p) > 16 || roadGap(x, z) < 9 || abs(elevations[j * gridWidth + i]) > 70) continue;
    nodes.push(j * gridWidth + i)
  }
  for (let pass = 0; pass < 4; pass++) {
    const next = nodes.map(k => { let t = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) t += max(-50, min(80, elevations[k + v * gridWidth + u])) * (2 - abs(u)) * (2 - abs(v)); return Math.round(t / 16) });
    nodes.forEach((k, i) => { elevations[k] = next[i] })
  }
}

// --------------------------------------------------------------- ground paint
const layers = new Map(); // tile -> [order, draw]
function paint([x, z, X, Z], order, draw) {
  for (let i = floor((x - 3) / 120); i <= floor((X + 3) / 120); i++) for (let j = floor((z - 3) / 120); j <= floor((Z + 3) / 120); j++) {
    const k = i * 10000 + j;
    if (!layers.has(k)) {
      layers.set(k, []);
      // Tiles without a street are drawn small, or not at all: an empty walk
      // gives them a canvas of their own.
      if (!pavement.get(k)?.walks.length) cover(i * 120 + 60, j * 120 + 60, i * 120 + 60, j * 120 + 60, 'walks', { path: new Path2D(), kind: 0 })
    }
    layers.get(k).push([order, draw])
  }
}
const pathOf = (p, close = true) => { const q = new Path2D(); for (let i = 0; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); if (close) q.closePath(); return q };
const PAVE = '#b8ae9d', JOINT = '#94897a';

// Meadow, scrub and woodland carry the cover and the plants of open land; the
// map colour alone reads as a lawn.
const WILD = { meadow: 1, scrub: 1, wood: 1, forest: 1 };
const parks = [], pitches = [];
for (const [kind, p] of areas) {
  const b = boundsOf(p), cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
  if (!inBay(cx, cz)) continue;
  const path = pathOf(p);
  if (WILD[kind]) paint(b, 0, c => { c.fillStyle = c.strokeStyle = landBase; c.lineWidth = .6; c.fill(path); c.stroke(path) });
  // Sand down to the water, which the smoothed relief moves a few metres.
  else if (kind === 'beach') paint([b[0] - 13, b[1] - 13, b[2] + 13, b[3] + 13], .5, c => { c.strokeStyle = '#dcc795'; c.lineJoin = 'round'; c.lineWidth = 24; c.stroke(path) });
  else if (kind === 'park' || kind === 'garden' || kind === 'grass') {
    paint(b, 2, c => { c.fillStyle = '#899968'; c.fill(path) });
    parks.push([kind, p, b, areaOf(p)])
  } else if (kind === 'pitch') pitch(p)
}
// Gaps between the houses of a town are alleys and yards, not open country.
{
  const grid = new Map(), items = [];
  for (const [, p, style] of buildings) {
    if (style === 3 || !inBay(p[0], p[1])) continue;
    const b = boundsOf(p), k = key(b[0], b[1], 40), item = [p, b, k];
    grid.set(k, (grid.get(k) || 0) + 1);
    items.push(item)
  }
  for (const [p, b, k] of items) {
    let n = 0;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += grid.get(k + i * 10000 + j) || 0;
    if (n < 15) continue;
    const path = pathOf(p);
    paint([b[0] - 5, b[1] - 5, b[2] + 5, b[3] + 5], 1, c => { c.strokeStyle = PAVE; c.lineJoin = 'round'; c.lineWidth = 9; c.stroke(path) })
  }
}
// The plots by the Guadarranque, in Huerta Benaraz and along the drove roads:
// lanes with a dirt verge instead of a pavement.
const farmland = (x, z) => x < -3640 && x > -6400 && (x < -4880 && z > -5650 && z < -4600 || z < -6735 && z > -7600 || x < -5560 && z < -4600 && z > -7600);
// In the middle of a town the pavement runs from the kerb to the front doors.
for (const s of segments) if (!s.route.structure && !(s.route.highwayRef && !s.route.urban) && s.w < 17 && bayTown((s.x + s.X) / 2, (s.z + s.Z) / 2) && !farmland((s.x + s.X) / 2, (s.z + s.Z) / 2)) {
  const w = roadWidth(s) + 9;
  paint([min(s.x, s.X) - 9, min(s.z, s.Z) - 9, max(s.x, s.X) + 9, max(s.z, s.Z) + 9], 1, c => { c.strokeStyle = PAVE; c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); c.moveTo(s.x, s.z); c.lineTo(s.X, s.Z); c.stroke() })
}
// Footways, pedestrian streets, flights of steps and tracks.
const legs = new Map();
for (const row of WAYS.split(',')) {
  const n = row.split(' ').map(Number), kind = n[0], p = [n[1], n[2]];
  for (let i = 3; i < n.length; i += 2) p.push(p.at(-2) + n[i], p.at(-1) + n[i + 1]);
  const path = pathOf(p, false), w = [2.1, 4.6, 2.4, 0, 0, 2.7][kind];
  for (let i = 2; i < p.length; i += 2) for (let t = 0, d = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); t <= d; t += 12) {
    const k = key(p[i - 2] + (p[i] - p[i - 2]) * t / (d || 1), p[i - 1] + (p[i + 1] - p[i - 1]) * t / (d || 1), 24), leg = [p[i - 2], p[i - 1], p[i], p[i + 1], w];
    if (!legs.has(k)) legs.set(k, []);
    legs.get(k).push(leg)
  }
  paint(boundsOf(p), kind === 5 ? 3 : 5, c => {
    c.lineCap = kind === 2 ? 'butt' : 'round'; c.lineJoin = 'round';
    const line = (width, color, dash = []) => { c.setLineDash(dash); c.lineWidth = width; c.strokeStyle = color; c.stroke(path) };
    if (kind === 5) { line(3.9, '#a58e67'); line(2.7, '#b7a07a'); line(.8, '#94875f', [3.1, 1.2]) }
    else {
      line(w + .4, JOINT); line(w, kind === 1 ? '#bab0a1' : PAVE);
      if (kind === 1) line(.5, '#a19685');
      if (kind === 2) line(w - .2, '#7f766a', [.13, .3]);
    }
    c.setLineDash([])
  })
}
function wayGap(x, z) {
  let best = 9;
  const k = key(x, z, 24);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const l of legs.get(k + i * 10000 + j) || []) best = min(best, off(x, z, l[0], l[1], l[2], l[3]) - l[4] / 2);
  return best
}

// losbarrios.js plants and furnishes its own squares and parks.
const townOfBarrios = (x, z) => x > -5480 && x < -3640 && z > -6720 && z < -4870;
// ------------------------------------------------------------------ furniture
const spots = new Map();
const spaced = (x, z, r) => {
  const a = floor(x / 8), b = floor(z / 8);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [X, Z] of spots.get((a + i) * 10000 + b + j) || []) if (hypot(X - x, Z - z) < r) return false;
  const k = a * 10000 + b;
  if (!spots.has(k)) spots.set(k, []);
  spots.get(k).push([x, z]);
  return true
};
const open = (x, z, r, gap = 1.5) => elevation(x, z) > .6 && !blockedAt(x, z, r) && roadGap(x, z) > gap + r;
function lamp(x, z) {
  solidCircle(x, z, .1);
  add(x, z, detail => {
    cylinder(x, z, 0, .055, 4.1, 0x36433f, detail ? 7 : 4);
    cylinder(x, z, 4.05, .2, .3, 0xf3e8bd, detail ? 8 : 5);
    if (detail) cylinder(x, z, 4.35, .27, .08, 0x2b3633, 8)
  })
}
function bench(x, z, a) { solidBox(x, z, 2.6, .7, a); add(x, z, detail => { if (detail) seat(x, z, a) }) }
function tree(x, z, kind, q) {
  solidCircle(x, z, .3);
  add(x, z, detail => {
    if (kind === 'palm') palm(x, z, 5.6 + q * 3);
    else if (kind === 'pine') stonePine(x, z, 6 + q * 3.4, 0, detail);
    else grove(x, z, kind === 'orange', 0, detail)
  })
}
function fountain(x, z, r = 3) {
  (hub.fountainSounds ||= []).push({x,z});
  solidCircle(x, z, r);
  add(x, z, detail => {
    const n = detail ? 14 : 8;
    cylinder(x, z, 0, r, .55, 0xcfc5b0, n); disc(x, .57, z, r - .3, r - .3, 0x5f9aa6, n);
    cylinder(x, z, .3, .32, 1.3, 0xd8cfbb, 8); cylinder(x, z, 1.55, r * .36, .18, 0xcfc5b0, n);
    cylinder(x, z, 1.7, .16, .7, 0xd8cfbb, 6)
  })
}
// Tables of a bar under two parasols.
function tables(x, z, a, tone) {
  solidBox(x, z, 5.4, 2.6, a, 'post');
  add(x, z, detail => localFrame(x, z, a, () => {
    for (const s of [-1.5, 1.5]) {
      cylinder(s, 0, 0, .05, 2.3, 0x7c7f7a, 5);
      const n = detail ? 8 : 4;
      for (let i = 0; i < n; i++) {
        const b = (i + .5) * 2 * PI / n, c = b + 2 * PI / n;
        tri([s, 2.75, 0], [s + 1.7 * cos(b), 2.2, 1.7 * sin(b)], [s + 1.7 * cos(c), 2.2, 1.7 * sin(c)], tone, .95 + .1 * sin(b))
      }
      cylinder(s, 0, .68, .42, .05, 0xe7e2d6, 8);
      if (detail && !low) for (const [u, v] of [[.8, 0], [-.8, 0], [0, .8]]) { box(s + u, .42, v, .4, .05, .4, 0x9a6b42); box(s + u * 1.24, .42, v * 1.24, u ? .05 : .4, .45, u ? .4 : .05, 0x9a6b42) }
    }
  }))
}

// ---------------------------------------------------------------- sports ground
const at = (p, u, v) => [p.x + u * cos(p.a) - v * sin(p.a), p.z + u * sin(p.a) + v * cos(p.a)];
function pitch(q) {
  const b = boundsOf(q);
  let best = 0, a = 0;
  for (let i = 0; i < q.length; i += 2) {
    const j = (i + 2) % q.length, d = hypot(q[j] - q[i], q[j + 1] - q[i + 1]);
    if (d > best) { best = d; a = atan2(q[j + 1] - q[i + 1], q[j] - q[i]) }
  }
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < q.length; i += 2) {
    const u = q[i] * cos(a) + q[i + 1] * sin(a), v = q[i + 1] * cos(a) - q[i] * sin(a);
    u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v)
  }
  const u = (u0 + u1) / 2, v = (v0 + v1) / 2, x = u * cos(a) - v * sin(a), z = u * sin(a) + v * cos(a);
  // northGreens (accesonorte.js) has the fields up to the Palmones.
  if (x > -4300 && x < 300 && z > -5000) return;
  // canchas.js has those of Guadacorte and Palmones.
  if (x > -1000 && x < 1500 && z > -7900 && z < -4700 && COURTS.some(c => hypot(c[0] - x, c[1] - z) < 14)) return;
  const L = u1 - u0, W = v1 - v0;
  if (W < 8 || L > 135 || areaOf(q) < L * W * .8) return;
  const p = { x, z, a, L, W, sport: L > 74 ? 11 : L > 48 ? 7 : W < 12 ? 1 : L > 31 && L < 44 && W < 21 ? 2 : 5 };
  pitches.push(p);
  paint(b, 6, c => paintPitch(c, p));
}
const HARD = [['#3f6f8f', '#5b8f6a'], ['#a4573c', '#a4573c'], ['#4a7f63', '#a1583f'], ['#4b7a58', '#4b7a58']];
function paintPitch(c, { x, z, a, L, W, sport }) {
  const l = L / 2, w = W / 2;
  c.save(); c.translate(x, z); c.rotate(a);
  const rect = (u, v, U, V) => c.strokeRect(u, v, U - u, V - v), ring = (u, v, r, s = 0, e = 2 * PI) => { c.beginPath(); c.arc(u, v, r, s, e); c.stroke() };
  const line = (u, v, U, V) => { c.beginPath(); c.moveTo(u, v); c.lineTo(U, V); c.stroke() };
  c.strokeStyle = '#f1f1e8';
  if (sport > 5) {
    const n = sport + 3, h = l - 2, k = w - 2, f = L / 105;
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#4f7f47' : '#5a8b4f'; c.fillRect(-l + i * L / n, -w, L / n + .05, W) }
    c.lineWidth = .17;
    rect(-h, -k, h, k); line(0, -k, 0, k); ring(0, 0, 9.15 * f);
    for (const s of [-1, 1]) {
      rect(s * h, -min(k - 2, 20.16 * f), s * (h - 16.5 * f), min(k - 2, 20.16 * f));
      rect(s * h, -9.16 * f, s * (h - 5.5 * f), 9.16 * f);
      ring(s * (h - 11 * f), 0, 9.15 * f, s > 0 ? PI - .93 : -.93, s > 0 ? PI + .93 : .93)
    }
  } else {
    const [play, out] = HARD[floor(luck(x, z) * 4)];
    c.fillStyle = out; c.fillRect(-l, -w, L, W);
    c.fillStyle = play; c.lineWidth = .12;
    const h = sport === 2 ? 11.9 : l - 1, k = sport === 2 ? 5.5 : w - .9;
    c.fillRect(-h, -k, 2 * h, 2 * k); rect(-h, -k, h, k); line(0, -k, 0, k);
    if (sport === 2) { line(-h, -4.1, h, -4.1); line(-h, 4.1, h, 4.1); for (const s of [-6.4, 6.4]) line(s, -4.1, s, 4.1); line(-6.4, 0, 6.4, 0) }
    else if (sport === 5) { ring(0, 0, min(3, k * .4)); for (const s of [-1, 1]) ring(s * h, 0, min(6, k * .8), s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2) }
  }
  c.restore()
}
function pitchKit(p) {
  const { x, z, a, L, W, sport } = p, l = L / 2, w = W / 2, white = 0xf2f1ea;
  const half = sport === 11 ? 3.66 : sport === 7 ? 3 : 1.5, H = sport === 11 ? 2.44 : 2, end = l - (sport > 5 ? 2 : 1);
  const G = (u, v) => elevation(...at(p, u, v)), post = (u, v, h, r, k, n = 6) => { const q = at(p, u, v); cylinder(q[0], q[1], G(u, v) - .2, r, h + .2, k, n) };
  site(x, z, detail => {
    if (sport < 3) {
      const k = sport === 2 ? 6.2 : w - .6;
      for (const s of [-k, k]) post(0, s, 1.05, .05, 0x2f3c3a);
      const A = at(p, 0, -k), B = at(p, 0, k), y = G(0, -k), Y = G(0, k);
      hub.front([A[0], y + .06, A[1]], [B[0], Y + .06, B[1]], [B[0], Y + .98, B[1]], [A[0], y + .98, A[1]], 64, k * 3, 2, .6)
    } else for (const s of [-1, 1]) {
      for (const v of [-half, half]) post(s * end, v, H, .06, white);
      const q = at(p, s * end, 0); box(q[0], G(s * end, 0) + H - .06, q[1], .12, .12, half * 2, white, a);
      if (detail) for (let i = 0; i <= 6; i++) {
        const v = -half + half * i / 3, A = at(p, s * end, v), B = at(p, s * (end + 1.5), v);
        quad([A[0], G(s * end, v) + H, A[1]], [A[0] + .03, G(s * end, v) + H, A[1] + .03], [B[0] + .03, G(s * end, v), B[1] + .03], [B[0], G(s * end, v), B[1]], 0xdfe2dc)
      }
    }
  });
  const tall = sport === 11 ? 15 : sport === 7 ? 11 : 7;
  for (const s of [-1, 1]) for (const t of tall > 9 ? [-1, 1] : [s]) {
    const u = s * l * .52, v = t * (w + (tall > 9 ? 2.4 : .7)), q = at(p, u, v);
    if (!open(...q, .3, .4)) continue;
    solidCircle(...q, .2);
    site(...q, detail => { post(u, v, tall, tall > 9 ? .15 : .08, 0x9aa19f, detail ? 7 : 4); box(q[0], elevation(...q) + tall, q[1], tall > 9 ? 2.6 : 1.1, .5, .24, 0xd9d8c8, a) })
  }
  // Wire all round, with a way in on the long sides.
  const o = sport > 5 ? 4 : .6, h = sport > 5 ? 1.15 : 2.9, ring = [[-l - o, -w - o], [l + o, -w - o], [l + o, w + o], [-l - o, w + o]], panels = [];
  for (let k = 0; k < 4; k++) {
    const A = ring[k], B = ring[(k + 1) % 4], n = max(2, Math.round(hypot(B[0] - A[0], B[1] - A[1]) / 5));
    for (let i = 0; i < n; i++) {
      if (i === n >> 1 && !(k % 2)) continue;
      const f = t => at(p, A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t), c = f(i / n), d = f((i + 1) / n), m = f((i + .5) / n);
      if ([c, d, m].some(q => roadGap(...q) < 1.2 || wayGap(...q) < .6 || blockedAt(...q, .3)) || pitches.some(t => t !== p && [c, d].some(q => {
        const u = (q[0] - t.x) * cos(t.a) + (q[1] - t.z) * sin(t.a), v = (q[1] - t.z) * cos(t.a) - (q[0] - t.x) * sin(t.a);
        return abs(u) < t.L / 2 + .3 && abs(v) < t.W / 2 + .3
      }))) continue;
      panels.push([...c, ...d]);
      site(...m, detail => {
        const y = elevation(...c), Y = elevation(...d);
        if (detail || o < 2) hub.front([c[0], y, c[1]], [d[0], Y, d[1]], [d[0], Y + h, d[1]], [c[0], y + h, c[1]], 64, o > 2 ? 2 : 5, o > 2 ? 1 : 2, .55);
        box(c[0], y - .2, c[1], .08, h + .28, .08, 0x5f6b68, a);
        quad([c[0], y + h, c[1]], [d[0], Y + h, d[1]], [d[0], Y + h + .07, d[1]], [c[0], y + h + .07, c[1]], 0xd6d8d2)
      })
    }
  }
  return panels
}
for (const wire of pitches.map(pitchKit)) for (const q of wire) localObstacle(q, 'wall');

// ---------------------------------------------- squares, car parks, yards, graves
const plazas = [], OWN_LOTS = [[178, -5060], [-5, -5156], [797, -4835]];
for (const row of PLACES.split(',')) {
  const n = row.split(' ').map(Number), kind = n.shift(), b = boundsOf(n), path = pathOf(n), size = areaOf(n);
  // Longest side: the direction of the paving and of the bays.
  let d = 0, a = 0, mx = 0, mz = 0;
  for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2) {
    const l = hypot(n[i] - n[j], n[i + 1] - n[j + 1]);
    if (l > d) { d = l; a = atan2(n[i + 1] - n[j + 1], n[i] - n[j]) }
    mx += n[i] * 2 / n.length; mz += n[i + 1] * 2 / n.length
  }
  const u = cos(a), v = sin(a), R = hypot(b[2] - b[0], b[3] - b[1]) / 2 + 1, cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2;
  const P = (s, t) => [cx + s * u - t * v, cz + s * v + t * u], inside = (x, z, r = 0) => insideRing(x, z, n) && rim(x, z, n) > r;
  const ruled = (c, step, both) => { c.beginPath(); for (let s = -R; s < R; s += step) { c.moveTo(s, -R); c.lineTo(s, R); if (both) { c.moveTo(-R, s); c.lineTo(R, s) } } c.stroke() };
  const clipped = (c, fill, more) => { c.save(); c.fillStyle = fill; c.fill(path); c.clip(path); c.translate(cx, cz); c.rotate(a); more(c); c.restore() };
  if (kind === 0) {
    plazas.push({ n, b, size, mx, mz, a });
    paint(b, 6, c => { clipped(c, '#beb3a4', c => { c.lineWidth = .16; c.strokeStyle = '#a4988666'; ruled(c, 1.5, true); c.lineWidth = .45; c.strokeStyle = '#a08a76'; ruled(c, 6, true) }); c.strokeStyle = '#a08a76'; c.lineWidth = .8; c.stroke(path) });
    if (size < 180 || townOfBarrios(mx, mz)) continue;
    const sort = ['orange', 'palm', 'orange', 'plane'][floor(luck(mx, mz) * 4)];
    let k = 0;
    for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2) {
      const l = hypot(n[i] - n[j], n[i + 1] - n[j + 1]), e = (n[i] - n[j]) / l, f = (n[i + 1] - n[j + 1]) / l;
      for (let t = 4; t < l - 2; t += 5.2, k++) for (const s of [-1, 1]) {
        const x = n[j] + e * t - f * s * 2.6, z = n[j + 1] + f * t + e * s * 2.6;
        if (!inside(x, z, 2) || !open(x, z, .9, .9) || !spaced(x, z, 4.6)) continue;
        if (k % 4 === 0 || k % 4 === 2) tree(x, z, sort, luck(x, z)); else if (k % 4 === 1) bench(x, z, atan2(f, e) + (s > 0 ? 0 : PI)); else lamp(x, z)
      }
    }
    if (size > 800 && inside(mx, mz, 6) && open(mx, mz, 4)) { spaced(mx, mz, 1); fountain(mx, mz, size > 1800 ? 3.6 : 2.6) }
    // Rows of trees with benches break up the larger ones.
    if (size > 1300) for (let t = -R; t < R; t += 13) for (let q = -R; q < R; q += 11) {
      const [x, z] = P(q, t);
      if (!inside(x, z, 9) || !open(x, z, 1.6, 2) || !spaced(x, z, 5)) continue;
      tree(x, z, sort, luck(x, z));
      const [X, Z] = P(q + 3.2, t);
      if (inside(X, Z, 6) && open(X, Z, 1.2, 2)) luck(z, x) < .75 ? bench(X, Z, a + PI / 2) : lamp(X, Z)
    }
  } else if (kind === 1) {
    // orillapalmones.js draws these bay by bay.
    if (OWN_LOTS.some(q => hypot(mx - q[0], mz - q[1]) < 12)) continue;
    // Rows of bays either side of lanes, along the longest side.
    paint(b, 6, c => clipped(c, '#5d5d5d', c => {
      c.lineWidth = .11; c.strokeStyle = '#d5d2c7';
      for (let t = -R + 1; t < R; t += 16) { c.beginPath(); for (let s = -R; s < R; s += 2.6) { c.moveTo(s, t); c.lineTo(s, t + 10) } c.moveTo(-R, t + 5); c.lineTo(R, t + 5); c.stroke() }
    }));
    // From the refinery to Campamento the pictures show them well used.
    let cars = 0; const own = cx > 1500 && cx < 6250, most = own ? 64 : 26;
    for (let t = -R + 1; t < R && cars < most; t += 16) for (const q of [2.5, 7.5]) for (let s = -R + 1.3; s < R && cars < most; s += 2.6) {
      const [x, z] = P(s, t + q);
      if (luck(x, z) > (own ? .6 : .36) || !inside(x, z, 2.6) || !open(x, z, 1.6, 1)) continue;
      cars++;
      parked(x, z, a + (q > 5 ? 0 : PI), parkingColors[floor(luck(z, x) * parkingColors.length)])
    }
  } else if (kind === 2) {
    paint(b, 6, c => clipped(c, '#a86a4c', c => { c.fillStyle = '#4d7f8c'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc((luck(k, mx) - .5) * R * 1.4, (luck(mx, k) - .5) * R * 1.4, 1.6 + 1.5 * luck(k, k), 0, 2 * PI); c.fill() } }));
    playground(mx, mz, a, inside)
  } else if (kind === 3) paint(b, 2, c => clipped(c, '#a9a397', c => { c.lineWidth = .1; c.strokeStyle = '#8d877b'; ruled(c, 4, true) }));
  else cemetery(n, b, path, a, P, R, inside)
}
function playground(x, z, a, inside) {
  if (!inside(x, z, 2.5) || !open(x, z, 2.5, 1)) return;
  solidBox(x, z, 3.4, 2, a, 'wall');
  add(x, z, detail => localFrame(x, z, a, () => {
    // A tower with a slide, and a frame with two swings.
    for (const u of [-1, .3]) for (const v of [-.65, .65]) box(u, 0, v, .12, 2.7, .12, 0x2f7f8c);
    box(-.35, 1.3, 0, 1.5, .1, 1.5, 0xd9a23a);
    for (const s of [-1, 1]) tri([-1.2, 2.7, s * .8], [.5, 2.7, s * .8], [-.35, 3.5, 0], 0xc8452f, s > 0 ? 1.05 : .85);
    quad([-1.2, 2.7, -.8], [-1.2, 2.7, .8], [-.35, 3.5, 0], [-.35, 3.5, 0], 0xc8452f, .9); quad([.5, 2.7, -.8], [.5, 2.7, .8], [-.35, 3.5, 0], [-.35, 3.5, 0], 0xc8452f, 1);
    quad([.35, 1.36, -.32], [.35, 1.36, .32], [2.6, .2, .32], [2.6, .2, -.32], 0xe8c33c, 1.1);
    if (!detail) return;
    for (const v of [-.36, .36]) quad([.35, 1.36, v], [2.6, .2, v], [2.6, .45, v], [.35, 1.6, v], 0xc8452f)
  }))
}
function cemetery(n, b, path, a, P, R, inside) {
  paint(b, 6, c => { c.fillStyle = '#b1a89b'; c.fill(path) });
  for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2) {
    const l = hypot(n[i] - n[j], n[i + 1] - n[j + 1]), k = Math.ceil(l / 8);
    for (let q = 0; q < k; q++) {
      const x = n[j] + (n[i] - n[j]) * (q + .5) / k, z = n[j + 1] + (n[i + 1] - n[j + 1]) * (q + .5) / k, w = atan2(n[i + 1] - n[j + 1], n[i] - n[j]);
      if (roadGap(x, z) < .6 || blockedAt(x, z, .3) || l > 24 && q === k >> 1 && i === 0) continue;
      site(x, z, () => { const y = elevation(x, z); box(x, y - 1.2, z, l / k + .05, 3.5, .3, 0xf3f0e6, w); box(x, y + 2.3, z, l / k + .05, .14, .46, 0xb5653f, w) });
      localObstacle([n[j] + (n[i] - n[j]) * q / k, n[j + 1] + (n[i + 1] - n[j + 1]) * q / k, n[j] + (n[i] - n[j]) * (q + 1) / k, n[j + 1] + (n[i + 1] - n[j + 1]) * (q + 1) / k], 'wall')
    }
  }
  // Blocks of niches with their slabs, cypresses between them.
  for (let t = -R; t < R; t += 7.5) for (let s = -R; s < R; s += 9) {
    const [x, z] = P(s, t);
    if (!inside(x, z, 5) || !open(x, z, 3, 2)) continue;
    if (luck(x, z) < .24) { solidCircle(x, z, .5); add(x, z, () => { cylinder(x, z, 0, .16, 1, 0x6b563c, 5); for (const [r, y, h] of [[.8, .7, 3.4], [.62, 3, 2.6], [.34, 5, 2]]) for (let k = 0; k < 6; k++) { const g = k * PI / 3, e = g + PI / 3; tri([x + r * cos(g), y, z + r * sin(g)], [x + r * cos(e), y, z + r * sin(e)], [x, y + h, z], 0x2f4a2d, .85 + .2 * sin(g)) } }); continue }
    solidBox(x, z, 7, 2.4, a);
    add(x, z, detail => localFrame(x, z, a, () => {
      box(0, 0, 0, 7, 2.9, 2.4, 0xf4f1e8); box(0, 2.9, 0, 7.3, .14, 2.8, 0xb5653f);
      if (detail) for (const f of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
        const X = -3 + i, y = .22 + j * .66, tone = [0xdcd8cd, 0x8d8a86, 0xc9c0ae, 0x55585a][floor(luck(i + s, j + t) * 4)];
        quad([X - .4, y, f * 1.22], [X + .4, y, f * 1.22], [X + .4, y + .55, f * 1.22], [X - .4, y + .55, f * 1.22], tone);
        if (luck(j + s, i + t) > .6) box(X + .2, y + .06, f * 1.3, .16, .2, .12, [0xc5473f, 0xe3b23d, 0xd98aa6][i % 3])
      }
    }))
  }
}

// ---------------------------------------------------------------------- parks
for (const [kind, p, [x0, z0, x1, z1], size] of parks) {
  if (size < 260 || townOfBarrios((x0 + x1) / 2, (z0 + z1) / 2) || x0 > -4300 && x1 < 300 && z0 > -5000) continue;
  const sort = floor(luck(p[0], p[1]) * 3), want = min(70, size / (kind === 'park' ? 170 : kind === 'garden' ? 260 : 420));
  for (let i = 0, n = 0; i < want * 4 && n < want; i++) {
    const x = x0 + (x1 - x0) * luck(i, p[0]), z = z0 + (z1 - z0) * luck(p[1], i), k = luck(x, z), q = luck(z, x);
    if (!insideRing(x, z, p) || !open(x, z, 1.1) || wayGap(x, z) < 1 || !spaced(x, z, 6.2)) continue;
    // plaza de Armas and the Alameda of San Roque: see sanroque.js.
    if (x > 5000 && x < 5045 && z < -8785 || x > 4588 && x < 4718 && z < -8862 && z > -8927) continue;
    n++;
    // East of the Palmones the trees stand where the orthophoto has them.
    const surveyed = x > 600 && !(x < 1500 && z > -7200);
    if (kind === 'park' && k < .1) lamp(x, z);
    else if (kind === 'park' && k < .2) bench(x, z, luck(i, i) * 6.28);
    else if (k < .34) add(x, z, detail => { if (k < .27) oleander(x, z, 1.2 + q * .6, 0, detail); else for (let e = 0; e < 3; e++) shrub(x + cos(e * 2.1 + q * 6) * 1.1, .02, z + sin(e * 2.1 + q * 6) * 1.1, .7 + q * .3, .7 + .25 * e, detail) });
    else if (!surveyed) tree(x, z, sort === 0 && k < .8 ? 'pine' : sort === 1 && k < .7 ? 'palm' : q < .3 ? 'orange' : 'plane', q)
  }
}

// Drawn below what other districts paint; the marsh (order 8 and more) goes on
// top of the northern access, so campohitos.js calls paintLayers again.
function paintLayers(c, x, z, detail, top) {
  const list = layers.get(key(x, z));
  if (!list) return;
  if (!list.sorted) { list.sort((a, b) => a[0] - b[0]); list.sorted = true }
  for (const [order, draw] of list) if (order >= 8 === top) { c.save(); draw(c, detail); c.restore() }
}
const under = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => { paintLayers(c, x, z, detail, false); under(c, x, z, detail) };

export { paintLayers, inBay, luck, site, roadGap, wayGap, open, paint, pathOf, lamp, bench, tree, fountain, tables, spaced, plazas, parks, farmland, townOfBarrios };
