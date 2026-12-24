import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, index, junctions, key, max, min, nearest, sin } from '../core/network.js';
import { insideBuilding, insideWorld, overWater } from '../core/roam.js';
import { transport } from '../data/transport.js';
import { roadWidth } from './markings.js';
import { blockedAt } from './vegetation.js';

// Streets that end. An end that touches another carriageway, or that has one
// just ahead with nothing in between, is a join to make on the map and is left
// alone; the rest are real ends, and each gets a finish that explains it.
// The same test runs for every town, on the network as it stands after all the
// repairs, so an end that somebody joins loses its finish by itself.
const highways = new Set(Object.values(transport.refs).flat());
const noise = (a, b, c = 0) => { const v = sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - floor(v) };
// Left to others: the medina, and a private corner of the north.
const reserved = (x, z) => x > 940 && x < 1720 && z > 15540 && z < 16260 || x > -470 && x < -80 && z > 830 && z < 1070;

function onRoad(x, z, gap, but) {
  const k = key(x, z, 48);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const n of index.get(k + i * 10000 + j) || []) {
    if (n.route === but) continue;
    const t = max(0, min(1, ((x - n.x) * (n.X - n.x) + (z - n.z) * (n.Z - n.z)) / (n.d * n.d)));
    if (hypot(n.x + t * (n.X - n.x) - x, n.z + t * (n.Z - n.z) - z) < n.w / 2 + gap) return true
  }
  return false
}
const walled = (x, z) => insideBuilding(x, z, elevation(x, z) + .5);

function finish(j, s) {
  const route = s.route, w = roadWidth(s) / 2;
  if (w < 1.4 || w > 6 || route.highwayRef || highways.has(route.id) || route.ring || route.lane || route.structure || reserved(j.a, j.b)) return null;
  const sign = s.X === j.a && s.Z === j.b ? 1 : -1, u = s.dx * sign, v = s.dz * sign;
  if (onRoad(j.a, j.b, 1.2, route) || !insideWorld(j.a + u * 40, j.b + v * 40)) return null;
  const y = elevation(j.a, j.b);
  if (abs((hub.deckHeight?.(j.a, j.b) ?? y) - y) > .6) return null;
  // How far the open ground goes on, and whether a street follows.
  let clear = 0, stop = '';
  for (let t = 1; t <= 26; t++) {
    const x = j.a + u * t, z = j.b + v * t;
    if (overWater(x, z)) { stop = 'water'; break }
    if (walled(x, z) || walled(x - v * w * .7, z + u * w * .7) || walled(x + v * w * .7, z - u * w * .7)) { stop = 'wall'; break }
    if (onRoad(x, z, .4, route)) { stop = 'road'; break }
    clear = t
  }
  const ahead = elevation(j.a + u * min(12, clear + 1), j.b + v * min(12, clear + 1)) - y, r = noise(j.a, j.b);
  // A street within reach: the join belongs to the road map.
  if (stop === 'road' && clear < 22 && abs(ahead) < 3.2) { cuts.push({ x: j.a, z: j.b, u, v, gap: clear, w: s.w, name: route.name, length: route.length }); return null }
  // Room for the turning head: as wide as the ground allows, up to 7 m.
  let R = w;
  if (route.length > 24 && s.d > 6) while (R < min(7, w + 3.4)) {
    const q = R + .5, X = j.a + u * (q - w) * .5, Z = j.b + v * (q - w) * .5;
    let ok = q - w < clear - 2;
    for (let i = 0; ok && i < 12; i++) { const a = i * PI / 6, x = X + (q + 1.1) * cos(a), z = Z + (q + 1.1) * sin(a); if (walled(x, z) || overWater(x, z) || abs(elevation(x, z) - y) > 1.1 || onRoad(x, z, .2, route)) ok = false }
    if (!ok) break;
    R = q
  }
  if (R < w + 1.4) R = 0;
  const reach = R ? (R - w) * .5 + R + .9 : .9;
  const kind = stop === 'water' && clear < 24 || ahead < -2.6 ? 'mirador' : clear < reach + .6 ? (stop === 'wall' ? 'muro' : 'corto') : abs(ahead) > 1.3 && clear > 9 ? 'escalera' : r < .4 ? 'tapia' : r < .72 ? 'cancela' : 'solar';
  return { x: j.a, z: j.b, u, v, w, R, clear, stop, kind, reach, r, ahead, route, y }
}

// All the real ends of a 120 m cell, and the joins still missing on the map.
const found = new Map(), cuts = [];
function deadEnds(gx, gz) {
  const id = key(gx + 60, gz + 60);
  let list = found.get(id);
  if (list) return list;
  const seen = new Set();
  list = [];
  for (let i = floor(gx / 48) - 1; i <= floor((gx + 120) / 48) + 1; i++) for (let k = floor(gz / 48) - 1; k <= floor((gz + 120) / 48) + 1; k++)
    for (const s of index.get(i * 10000 + k) || []) {
      if (seen.has(s)) continue;
      seen.add(s);
      for (const [x, z] of [[s.x, s.z], [s.X, s.Z]]) {
        if (x < gx || x >= gx + 120 || z < gz || z >= gz + 120) continue;
        const j = junctions.get(x + ',' + z);
        if (j?.links.length !== 1) continue;
        const e = finish(j, s);
        if (e) list.push(e)
      }
    }
  found.set(id, list);
  return list
}

// The turning head on the ground: the pavement goes under the streets, the
// asphalt over their ends.
function heads(gx, gz, fn) {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of deadEnds(gx + i * 120, gz + j * 120)) {
    if (!e.R || e.x < gx - 12 || e.x > gx + 132 || e.z < gz - 12 || e.z > gz + 132) continue;
    fn(e, e.x + e.u * (e.R - e.w) * .5, e.z + e.v * (e.R - e.w) * .5)
  }
}
const disc = (c, x, z, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, z, r, 0, 2 * PI); c.fill() };
const ground = hub.groundDetails, streets = hub.paintStreets;
hub.groundDetails = (c, x, z, detail) => { heads(x, z, (e, X, Z) => disc(c, X, Z, e.R + 1.3, '#c3bbab')); ground(c, x, z, detail) };
hub.paintStreets = (c, tile, x, z, detail) => {
  streets(c, tile, x, z, detail);
  heads(x, z, (e, X, Z) => {
    const a = atan2(e.v, e.u), open = Math.asin(min(1, e.w / e.R)) + .06;
    disc(c, X, Z, e.R, '#646464');
    c.save();
    c.lineCap = 'butt'; c.strokeStyle = '#d6d0c2'; c.lineWidth = .24;
    c.beginPath(); c.arc(X, Z, e.R, a + PI + open, a + 3 * PI - open); c.stroke();
    if (detail) { c.strokeStyle = '#ddd9cc80'; c.lineWidth = .12; c.setLineDash([1.6, 1.2]); c.beginPath(); c.arc(X, Z, e.R - 1.9, a + PI + open + .3, a + 3 * PI - open - .3); c.stroke() }
    c.restore()
  })
};

// What closes each end, as a list of { kind, x, y, z, nx, nz, ... } for
// ambient.js. put(kind, x, z, options) places one model; solid(...) stops cars.
const WALLS = { es: [0xf2eadb, 0xffffff, 0xe9d3a8], gi: [0xe6dcc4, 0xd9cbb0, 0xf1e8d8], ma: [0xffffff, 0xdcebf5, 0xf4dcc8] };
const GATES = { es: [0x2f4a3a, 0x24282a, 0x6b4426], gi: [0x1f3a78, 0x24282a, 0x17382c], ma: [0x2a6f9c, 0x2f7f86, 0x6b4426] };
function dress(e, town, put, card, solid) {
  const { u, v, w, r } = e, side = [-v, u], D = e.reach, at = (t, o) => [e.x + u * t + side[0] * o, e.z + v * t + side[1] * o];
  const look = { nx: -u, nz: -v }, wall = WALLS[town][floor(r * 97) % 3], gate = GATES[town][floor(r * 53) % 3];
  const across = (kind, from, to, t, o = {}) => { for (let k = from + .5; k < to; k++) { const [x, z] = at(t, k); if (!walled(x, z) && !onRoad(x, z, .1, e.route)) put(kind, x, z, { ...look, ...o }) } };
  const bar = (from, to, t) => { const [x, z] = at(t, (from + to) / 2); if (to - from > .4) solid(x, z, to - from, .3, atan2(side[1], side[0])) };
  const H = Math.ceil(e.R ? e.R * .8 : w + .6);
  if (e.kind === 'muro' || e.kind === 'corto') {
    // Hard against a building: a row of bollards keeps cars off its wall.
    if (e.clear < 1.2) return;
    for (let o = -w + .5; o <= w - .4; o += 1.5) { const [x, z] = at(.55, o); if (!blockedAt(x, z, .1)) put('bolardo', x, z, { ...look, color: 0x3a4246, post: .1 }) }
    if (e.clear > 2.6) for (const s of [-1, 1]) { const [x, z] = at(1.7, s * (w - .5)); if (!blockedAt(x, z, .3)) put('maceta', x, z, { ...look, color: [0xc8384a, 0xe58aa8, 0xe0b04a][floor(r * 31) % 3] }) }
  } else if (e.kind === 'mirador') {
    across('baranda', -H, H, D, { color: town === 'gi' ? 0x1f3a78 : 0xe9e6dc });
    bar(-H, H, D);
    if (H > 2) { const [x, z] = at(D - .7, H - 1.6); put('mirilla', x, z, { nx: u, nz: v, post: .2 }) }
    if (e.R) for (const s of [-1, 1]) { const [x, z] = at(D - .9, s * (H * .3)); if (s < 0) put('banco', x, z, { nx: u, nz: v, color: 0x7d5a38, box: [1.8, .5] }) }
    if (town === 'es') { const [x, z] = at(D - .05, -H + .7); card('badge', 10, x, 1.2, z, -u, -v, .6, .6) }
  } else if (e.kind === 'escalera') {
    // A flight follows the slope to whatever lies beyond: a way on foot.
    const n = min(12, floor(e.clear - D)), up = e.ahead > 0;
    for (let i = 0; i < n; i++) { const [x, z] = at(D + .4 + i * .62, 0); put('peldano', x, z, { nx: up ? -u : u, nz: up ? -v : v, y: elevation(x, z) + .03 }) }
    for (const s of [-1.45, 1.45]) for (let i = 0; i < n * .62; i++) { const [x, z] = at(D + .6 + i, s); put('baranda', x, z, { nx: side[0], nz: side[1], color: 0x3a4246 }) }
    for (const o of [-.9, .9]) { const [x, z] = at(D - .2, o); put('bolardo', x, z, { ...look, color: 0x3a4246, post: .1 }) }
    for (const s of [-1, 1]) if (H - 1.6 > .8) { across('tapia', s < 0 ? -H : 1.6, s < 0 ? -1.6 : H, D, { color: wall }); bar(s < 0 ? -H : 1.6, s < 0 ? -1.6 : H, D) }
  } else {
    // A wall with a gate, a gate between two pillars, or a fenced plot. The
    // open ones leave a gap beside the pillar for whoever goes on foot.
    const plot = e.kind === 'solar', g = e.kind === 'tapia' ? 1 : min(2, w - .6);
    if (!plot) {
      across('cancela', -g, g, D, { color: gate });
      for (const s of [-1, 1]) { const [x, z] = at(D, s * (g + .22)); put('machon', x, z, { ...look, color: wall }) }
      const gap = e.kind === 'cancela' && e.clear > 14 ? 1.3 : 0;
      across('tapia', -H, -g - .4, D, { color: wall }); bar(-H, -g - .2, D);
      if (g + .4 + gap < H) { across('tapia', g + .4 + gap, H, D, { color: wall }); bar(g + .4 + gap, H, D) }
      bar(-g, g + .4, D);
      const [x, z] = at(D - .14, -g - .75);
      if (H > g + 1) card('badge', town === 'gi' ? 8 : town === 'ma' ? 9 : 7, x, 1.1, z, -u, -v, .55, .55);
      if (r * 7 % 1 < .5) { const [x, z] = at(D - .7, H - .6); put('maceta', x, z, { ...look, color: 0xc8384a }) }
    } else {
      across('malla', -H, H, D);
      bar(-H, H, D);
      const [x, z] = at(D - .06, H * .4);
      if (town === 'es') card('badge', 6, x, .9, z, -u, -v, 1, 1);
      if (e.clear > D + 4) { const [x, z] = at(D + 3, -1); put('acopio', x, z, { ...look }) }
    }
  }
}

export { cuts, deadEnds, dress, noise, onRoad, reserved };
