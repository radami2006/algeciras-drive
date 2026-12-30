import { hub } from '../core/hub.js';
import { PI, abs, atan2, cos, floor, hypot, index, key, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideRing, localObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cylinder, quad } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { ID, sheet } from '../scene/barrios.js';
import { parked, parkingColors } from '../scene/streets.js';
import { blockedAt, palm, shrub } from '../scene/vegetation.js';
import { crown } from '../scene/shadetrees.js';
import { luck, paint, pathOf, roadGap, site } from './campo.js';

// Pieces shared by the districts of the south (saladillo, pescadores, conferencia,
// sangarcia...): fences that run as one line, floors, lamps, palms and car parks.
const flat = ring => typeof ring[0] === 'number' ? ring : ring.flat();
const pairs = ring => typeof ring[0] === 'number' ? Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2], ring[i * 2 + 1]]) : ring;
const bounds = p => { const b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { b[0] = min(b[0], p[i]); b[2] = max(b[2], p[i]); b[1] = min(b[1], p[i + 1]); b[3] = max(b[3], p[i + 1]) } return b };

// ---------------------------------------------------------------- open ground
// Nothing grows by itself inside these outlines.
const kept = [];
const keep = (ring, not) => { const p = flat(ring); kept.push([bounds(p), p, not]) };
{
  const before = hub.keepClear;
  hub.keepClear = (x, z) => kept.some(([b, p, not]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && insideRing(x, z, p) && !not?.(x, z)) || !!before?.(x, z)
}

// --------------------------------------------------------------------- fences
// The nodes of a line: about `step` metres apart, each with the level of the
// ground averaged along the line and one normal that both of its sides share.
function nodesOf(line, step, smooth) {
  const pts = pairs(line), out = [], closed = hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < .05;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], n = max(1, Math.round(hypot(X - x, Z - z) / step));
    for (let j = 0; j < n; j++) out.push({ x: x + (X - x) * j / n, z: z + (Z - z) * j / n, corner: !j })
  }
  out.push({ x: pts.at(-1)[0], z: pts.at(-1)[1], corner: true });
  const g = out.map(p => elevation(p.x, p.z)), N = out.length, wrap = i => closed ? (i + N - 1) % (N - 1) : max(0, min(N - 1, i));
  out.forEach((p, i) => {
    let t = 0, w = 0;
    for (let k = -smooth; k <= smooth; k++) { const q = smooth + 1 - abs(k); t += g[wrap(i + k)] * q; w += q }
    p.g = g[i]; p.h = max(t / w, g[i] - .12);
    const a = out[wrap(i - 1)], b = out[wrap(i + 1)], u = [p.x - a.x, p.z - a.z], v = [b.x - p.x, b.z - p.z], m = hypot(...u) || 1, n = hypot(...v) || 1;
    const s = (hypot(...u) ? [u[0] / m, u[1] / m] : [0, 0]), e = (hypot(...v) ? [v[0] / n, v[1] / n] : [0, 0]), d = hypot(s[0] + e[0], s[1] + e[1]) || 1;
    const c = max(.45, d / ((hypot(...s) ? 1 : 0) + (hypot(...e) ? 1 : 0)));
    p.nx = -(s[1] + e[1]) / d / c; p.nz = (s[0] + e[0]) / d / c
  });
  return out
}
// style: { h, t, k: solid wall | base: [h, colour] painted plinth | cap: [colour, overhang, thickness] |
//  tex: [sheet, metres] | bars: [height, colour, spacing] | mesh: height of wire | post: [colour, every n nodes] |
//  pier: [every n nodes, width, height over the wall, colour] | rails: [[height, thickness], ...], colour rail | hedge: [height, half width] }
function fence(line, style) {
  const { h = 0, t = .2, k = 0xe9e4d8, base, cap, tex, bars, mesh, post, pier, rails, rail = 0x8a9290, hedge, step = 3, smooth = 2, stop = true, gate = .25 } = style;
  const nodes = nodesOf(line, step, smooth), r = t / 2, skip = [];
  for (let i = 0; i + 1 < nodes.length; i++) skip.push([0, .33, .67, 1].some(q => roadGap(nodes[i].x + (nodes[i + 1].x - nodes[i].x) * q, nodes[i].z + (nodes[i + 1].z - nodes[i].z) * q) < gate));
  for (let i = 0; i + 1 < nodes.length; i++) {
    if (skip[i]) continue;
    const p = nodes[i], q = nodes[i + 1], L = hypot(q.x - p.x, q.z - p.z);
    if (L < .05) continue;
    if (stop) localObstacle([p.x, p.z, q.x, q.z], 'wall');
    const at = (n, o, y) => [n.x + n.nx * o, n.h + y, n.z + n.nz * o], foot = (n, o) => [n.x + n.nx * o, min(n.g, n.h) - .7, n.z + n.nz * o];
    const mix = (f, o, y) => [p.x + (q.x - p.x) * f + p.nx * o, p.h + (q.h - p.h) * f + y, p.z + (q.z - p.z) * f + p.nz * o];
    const lit = s => .86 + .14 * (s * (p.nx * .6 + p.nz * .8));
    const run = (o, y, Y, c) => { for (const s of [-1, 1]) quad(at(p, s * o, y), at(q, s * o, y), at(q, s * o, Y), at(p, s * o, Y), c, lit(s)); quad(at(p, -o, Y), at(q, -o, Y), at(q, o, Y), at(p, o, Y), c, 1.08) };
    const ends = [i === 0 || skip[i - 1] ? p : null, i + 2 === nodes.length || skip[i + 1] ? q : null];
    site((p.x + q.x) / 2, (p.z + q.z) / 2, detail => {
      if (h) {
        for (const s of [-1, 1]) {
          const b = base ? base[0] : 0;
          if (tex) sheet(foot(p, s * r), foot(q, s * r), at(q, s * r, h), at(p, s * r, h), tex[0], L / tex[1], (h + .7) / tex[1], k, lit(s));
          else quad(base ? at(p, s * r, b) : foot(p, s * r), base ? at(q, s * r, b) : foot(q, s * r), at(q, s * r, h), at(p, s * r, h), k, lit(s));
          if (base) quad(foot(p, s * (r + .02)), foot(q, s * (r + .02)), at(q, s * (r + .02), b), at(p, s * (r + .02), b), base[1], lit(s))
        }
        quad(at(p, -r, h), at(q, -r, h), at(q, r, h), at(p, r, h), k, 1.08);
        for (const e of ends) if (e) quad(foot(e, -r), foot(e, r), at(e, r, h), at(e, -r, h), k, .92);
        if (cap) run(r + cap[1], h - .02, h + cap[2], cap[0])
      }
      const top = h + (cap ? cap[2] : 0);
      if (pier) for (const [e, j] of [[p, i], [q, i + 1]]) if (e.corner || j % pier[0] === 0) { if (e === q && i + 2 < nodes.length && !skip[i + 1]) continue; const a = atan2(q.z - p.z, q.x - p.x); box(e.x, min(e.g, e.h) - .7, e.z, pier[1], .7 + e.h - min(e.g, e.h) + h + pier[2], pier[1], pier[3], a); if (detail) box(e.x, e.h + h + pier[2], e.z, pier[1] + .12, .09, pier[1] + .12, pier[3], a) }
      if (bars) {
        const [H, c, gap] = bars, n = detail && !low ? max(2, Math.round(L / gap)) : max(2, Math.round(L / .9)), w = detail && !low ? .012 : .02;
        for (let j = 0; j < n; j++) { const f = (j + .5) / n, e = w / L; quad(mix(f - e, 0, top + .04), mix(f + e, 0, top + .04), mix(f + e, 0, top + H), mix(f - e, 0, top + H), c, .95) }
        for (const y of [top + .12, top + H - .16]) quad(at(p, 0, y), at(q, 0, y), at(q, 0, y + .05), at(p, 0, y + .05), c)
      }
      if (mesh) {
        if (detail) hub.front(at(p, 0, top), at(q, 0, top), at(q, 0, top + mesh), at(p, 0, top + mesh), 64, L * 1.1, mesh, .7);
        quad(at(p, 0, top + mesh - .03), at(q, 0, top + mesh - .03), at(q, 0, top + mesh + .03), at(p, 0, top + mesh + .03), post?.[0] ?? 0x8b9290)
      }
      if (rails) for (const [y, w] of rails) run(w * .5, top + y - w, top + y, rail);
      if (post) for (const [e, j] of [[p, i], [q, i + 1]]) if ((e.corner || j % post[1] === 0) && !(e === q && i + 2 < nodes.length && !skip[i + 1])) { const H = max(mesh || 0, bars?.[0] || 0, rails ? rails[0][0] : 0); box(e.x, e.h + top - .3, e.z, post[2] || .07, H + .36, post[2] || .07, post[0], atan2(q.z - p.z, q.x - p.x)) }
      if (hedge) {
        const [H, w] = hedge, y = h ? top - .1 : -.1;
        for (const s of [-1, 1]) sheet(at(p, s * w, y), at(q, s * w, y), at(q, s * w * .9, H), at(p, s * w * .9, H), ID.seto, L / 1.3, H / 1.3, 0xffffff, lit(s));
        sheet(at(p, -w * .9, H), at(q, -w * .9, H), at(q, w * .9, H), at(p, w * .9, H), ID.seto, L / 1.3, w * 1.4, 0xffffff, 1.1);
        for (const e of ends) if (e) sheet(at(e, -w, y), at(e, w, y), at(e, w * .9, H), at(e, -w * .9, H), ID.seto, 1, H / 1.3, 0xffffff, .9)
      }
    })
  }
  return nodes
}

// --------------------------------------------------------------------- floors
// Colours stay warm: the ground shader takes neutral greys for asphalt.
const FLOORS = {
  earth: ['#a68d68', ['#8d765733', '#b89f7a3a', '#7d7a4e2c', '#c2aa8433']], dry: ['#a3935f', ['#8b7f4b3a', '#b6a5703a', '#7f7f4a33', '#c0ad7a30']],
  lawn: ['#7d9250', ['#6d84452e', '#8f9f5a33', '#94955a26']], turf: ['#4f8a45', []], sand: ['#cdb58a', ['#bda47733', '#d9c49b3a']],
  gravel: ['#b3a78f', ['#a2967e30', '#c1b69d30']], asphalt: ['#5c5a57', ['#504e4b2c', '#67656133']], concrete: ['#b4ac9d', ['#a69e8f2e', '#c0b8a92e']],
  red: ['#a8604c', [], 1.2, '#8f4f3e80'], slab: ['#c4b69d', [], 1.6, '#a3957d80'], grey: ['#aaa294', [], 1, '#8b847780'], cream: ['#d3c6ab', [], 2, '#b5a88d80'], rubber: ['#a4634a', []], court: ['#5f7fa0', []]
};
function floorOf(ring, kind, { order = 7, turn = 0, edge, wide = .3, hole } = {}) {
  const p = flat(ring), b = bounds(p), path = pathOf(p), [fill, spots, size, joint] = FLOORS[kind] || [kind, []];
  if (hole) for (const h of hole) path.addPath(pathOf(flat(h)));
  paint(b, order, c => {
    c.save(); c.fillStyle = fill; c.fill(path, 'evenodd'); c.clip(path, 'evenodd');
    const w = b[2] - b[0], d = b[3] - b[1], n = min(420, w * d / 28);
    if (spots.length) for (let i = 0; i < n; i++) { const r = 1.2 + 4 * luck(i, b[0]); c.fillStyle = spots[i % spots.length]; c.beginPath(); c.ellipse(b[0] + w * luck(i, 3.1), b[1] + d * luck(5.7, i), r, r * .55, luck(i, i) * 3, 0, 2 * PI); c.fill() }
    if (size) {
      c.translate((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); c.rotate(turn); c.strokeStyle = joint; c.lineWidth = .07; c.beginPath();
      const R = hypot(w, d) / 2; for (let s = -floor(R / size) * size; s < R; s += size) { c.moveTo(s, -R); c.lineTo(s, R); c.moveTo(-R, s); c.lineTo(R, s) } c.stroke()
    }
    c.restore();
    if (edge) { c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = wide; c.stroke(path) }
  })
}
function track(line, width, kind, { order = 7.2, edge, close = false } = {}) {
  const p = flat(line), b = bounds(p), path = pathOf(p, close), [fill] = FLOORS[kind] || [kind];
  paint([b[0] - width, b[1] - width, b[2] + width, b[3] + width], order, c => { c.lineCap = c.lineJoin = 'round'; if (edge) { c.strokeStyle = edge; c.lineWidth = width + .35; c.stroke(path) } c.strokeStyle = fill; c.lineWidth = width; c.stroke(path) })
}

// --------------------------------------------------------- lamps and planting
// Too near a lane: the drawn carriageway may be narrower than the one that is
// driven, so the wider of the two counts.
function onLane(x, z, r) {
  if (roadGap(x, z) < r) return true;
  const k = key(x, z, 48);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of index.get(k + i * 10000 + j) || []) {
    const u = s.X - s.x, v = s.Z - s.z, t = max(0, min(1, ((x - s.x) * u + (z - s.z) * v) / (u * u + v * v || 1)));
    if (hypot(x - s.x - u * t, z - s.z - v * t) < s.w / 2 + r) return true
  }
  return false
}
// kind: 'double' two arms over an avenue, 'arm' one curved arm, 'globe' of a park, 'tower' four floodlights.
function light(x, z, kind = 'arm', a = 0, H) {
  if (blockedAt(x, z, .15) || onLane(x, z, .3)) return;
  solidCircle(x, z, .12);
  add(x, z, detail => {
    const n = detail && !low ? 8 : 4, grey = 0xa9aeac;
    if (kind === 'globe') { cylinder(x, z, 0, .06, H ?? 3.9, 0x31413b, n); cylinder(x, z, (H ?? 3.9), .22, .34, 0xf1ead6, n); if (detail) cylinder(x, z, (H ?? 3.9) + .34, .16, .08, 0x31413b, n); return }
    if (kind === 'tower') { const h = H ?? 15; cylinder(x, z, 0, .17, h, grey, n); localFrame(x, z, a, () => { box(0, h - .2, 0, 2.6, .12, .16, 0x7c8281); for (const u of [-1, -.35, .35, 1]) box(u, h, .08, .5, .5, .24, 0xd9d8c8) }); return }
    const h = H ?? (kind === 'double' ? 10.4 : 8.2);
    cylinder(x, z, 0, .1, h * .55, grey, n); cylinder(x, z, h * .55, .07, h * .45, grey, n);
    localFrame(x, z, a, () => { for (const s of kind === 'double' ? [-1, 1] : [1]) { quad([0, h - .5, -.04], [0, h - .5, .04], [s * 1.5, h + .12, .04], [s * 1.5, h + .12, -.04], grey); quad([0, h - .5, 0], [0, h - .4, 0], [s * 1.5, h + .2, 0], [s * 1.5, h + .1, 0], grey, .9); box(s * 1.85, h + .06, 0, .8, .14, .28, 0x6f7674) } })
  })
}
function palmAt(x, z, h = 8) { if (blockedAt(x, z, .3) || onLane(x, z, .4)) return; solidCircle(x, z, .26); add(x, z, () => palm(x, z, h)) }
function treeAt(x, z, r, h, leaf = 0, tint = 1) { if (blockedAt(x, z, .25) || onLane(x, z, .4)) return; solidCircle(x, z, min(.34, .14 + .045 * r)); add(x, z, detail => crown(x, z, r, h, { leaf, tint, detail })) }
function bushAt(x, z, r, h) { if (roadGap(x, z) < r * .5) return; add(x, z, detail => shrub(x, 0, z, r, h, detail)) }
// Evenly spaced points of a line, with its bearing.
function along(line, step, from = 0, side = 0) {
  const pts = pairs(line), out = []; let rest = from;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x, z] = pts[i], [X, Z] = pts[i + 1], d = hypot(X - x, Z - z), u = (X - x) / d, v = (Z - z) / d;
    for (; rest < d; rest += step) out.push([x + u * rest - v * side, z + v * rest + u * side, atan2(v, u)]);
    rest -= d
  }
  return out
}
// A row of bays from (x, z) towards (X, Z); `turn` is the angle of the cars to
// the row, `full` the share of bays taken. The white lines are painted too.
function bays(x, z, X, Z, { full = .7, deep = 4.9, wide = 2.5, turn = PI / 2, side = 1, lines = true } = {}) {
  const d = hypot(X - x, Z - z), n = floor(d / wide), a = atan2(Z - z, X - x), u = cos(a), v = sin(a), b = a + turn * side, s = cos(b), t = sin(b);
  if (lines) paint([min(x, X) - deep, min(z, Z) - deep, max(x, X) + deep, max(z, Z) + deep], 7.6, c => { c.strokeStyle = '#d9d6cb'; c.lineWidth = .11; c.beginPath(); for (let i = 0; i <= n; i++) { const q = x + u * i * wide, w = z + v * i * wide; c.moveTo(q, w); c.lineTo(q + s * deep, w + t * deep) } c.stroke() });
  for (let i = 0; i < n; i++) {
    const q = x + u * (i + .5) * wide + s * deep / 2, w = z + v * (i + .5) * wide + t * deep / 2;
    if (luck(q, w) > full || blockedAt(q, w, 1.2)) continue;
    parked(q, w, b + PI / 2 + (luck(w, q) < .5 ? PI : 0), parkingColors[floor(luck(w, q + 3) * parkingColors.length)])
  }
}
// Kerb round a bed or a square, level with its own ground.
const kerb = (line, k = 0xd3ccba, h = .16, t = .22) => fence(line, { h, t, k, step: 2.5, smooth: 1, stop: false, gate: -1 });

// Roundabouts as they are: roundabouts.js asks here before it plants its own.
const islands = [];
hub.islandOf = (x, z) => islands.find(i => hypot(i.x - x, i.z - z) < (i.near || 12));
{ const before = hub.keepClear; hub.keepClear = (x, z) => islands.some(i => hypot(i.x - x, i.z - z) < (i.r || 9)) || !!before?.(x, z) }
const lawns = [];
// Medians that are lawn with palms and no hedge (medians.js).
hub.lawnMedian = (x, z) => lawns.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
// Streets whose cables run underground (tapias.js).
const buried = [];
hub.noPoles = (x, z) => buried.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);
// Open fronts, where tapias.js would put the garden wall of a house.
const openFronts = [];
hub.noPlots = (x, z) => openFronts.some(b => x > b[0] && x < b[2] && z > b[1] && z < b[3]);

export { along, bays, bounds, buried, bushAt, fence, flat, floorOf, islands, keep, kerb, lawns, light, openFronts, pairs, palmAt, solidBox, track, treeAt };
