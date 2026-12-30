import { oilStains } from './asphalt.js';
import { PI, abs, atan2, floor, hypot, index, junctions, key, max, min, nearest, routes, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { urbanData } from '../data/urban.js';
import { crossings } from '../scene/streets.js';
import { add, box, cover, cylinder, pavement, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { verge } from './verge.js';
import { arrow, kerbLine } from './carpark.js';
import { laneBox, major, partnerOf } from './profile.js';

// Junction geometry: rounded kerbs where two streets meet, how far each street
// keeps its own lines, and who gives way. Solved once at load time.
const corners = new Map(), marks = new Map(), tapers = new Map(), arrows = new Map();
const file = (map, x, z, item) => {
  for (let i = floor((x - 14) / 120); i <= floor((x + 14) / 120); i++)
    for (let j = floor((z - 14) / 120); j <= floor((z + 14) / 120); j++) {
      const k = i * 10000 + j;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(item)
    }
};

// Follow a street away from a junction. Returns the part and the distance along
// it at t metres from the node, while the street stays nearly straight.
function along(s, end, t) {
  let d = t, p = s;
  for (let i = 0; i < 6 && d > p.d; i++) {
    const n = end ? p.before : p.after;
    if (!n || n.route.structure) return { s: p, t: end ? 0 : p.d, short: true };
    d -= p.d;
    p = n
  }
  return { s: p, t: end ? p.d - d : d, short: d > p.d }
}
// Straight length available from the node.
function straight(s, end) {
  let d = s.d, p = s;
  for (let i = 0; i < 6 && d < 20; i++) {
    const n = end ? p.before : p.after;
    if (!n || n.dx * s.dx + n.dz * s.dz < .97) break;
    d += n.d;
    p = n
  }
  return d
}
// Leave t metres of one side (or 0, the middle) of a street without lines.
function trim(s, end, side, t) {
  let p = s, d = t;
  for (let i = 0; i < 6 && p && d > 0; i++) {
    const list = (p.gaps ||= []);
    list.push(end ? [side, max(0, 1 - d / p.d), 1] : [side, 0, min(1, d / p.d)]);
    d -= p.d;
    p = end ? p.before : p.after
  }
}

// Metres from an end of a street where its lane lines are solid.
function harden(s, end, t) {
  let p = s, d = t;
  for (let i = 0; i < 9 && p && d > 0; i++) {
    (p.hard ||= []).push(end ? [max(0, 1 - d / p.d), 1] : [0, min(1, d / p.d)]);
    d -= p.d;
    p = end ? p.before : p.after
  }
}
// The same on both sides of a point of the street.
function hardenAt(s, t, r) {
  (s.hard ||= []).push([max(0, (t - r) / s.d), min(1, (t + r) / s.d)]);
  if (t < r && s.before) harden(s.before, true, r - t);
  if (s.d - t < r && s.after) harden(s.after, false, r - s.d + t)
}
// Nobody overtakes where the road ahead cannot be seen: bends of an open road
// that turn more than some 20 degrees in forty metres.
function hardenBends() {
  for (const r of routes) if (r.open && r.back) for (const s of r.parts) {
    let turn = 0, p = s;
    for (let d = 0; p.after && d < 40;) { turn += atan2(p.dx * p.after.dz - p.dz * p.after.dx, p.dx * p.after.dx + p.dz * p.after.dz); p = p.after; d += p.d }
    if (abs(turn) > .35) { harden(s, true, min(20, s.d)); if (s.after) harden(s.after, false, 60) }
  }
}

const points = new Map();
for (const kind of ['stop', 'give_way']) {
  const p = urbanData.points[kind] || [];
  for (let i = 0; i < p.length; i += 2) {
    const k = key(p[i], p[i + 1], 48);
    if (!points.has(k)) points.set(k, []);
    points.get(k).push([p[i], p[i + 1], kind])
  }
}
function signNear(x, z, r) {
  let best, d = r;
  const k = key(x, z, 48);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of points.get(k + i * 10000 + j) || []) {
    const e = hypot(p[0] - x, p[1] - z);
    if (e < d) { d = e; best = p[2] }
  }
  return best
}

function solveJunctions(roadWidth) {
  for (const j of junctions.values()) {
    const arms = [];
    let under = false;
    for (const s of j.links) {
      if (s.route.structure) { under = true; continue }
      const end = !(s.x === j.a && s.z === j.b);
      arms.push({ s, end, dx: end ? -s.dx : s.dx, dz: end ? -s.dz : s.dz, h: roadWidth(s) / 2, reach: 0 })
    }
    if (under || arms.length < 2) continue;
    if (arms.length === 2) {
      // Two widths of the same street: taper instead of a step.
      const [a, b] = arms[0].h < arms[1].h ? arms : [arms[1], arms[0]];
      if (b.h - a.h > .2 && a.dx * b.dx + a.dz * b.dz < -.7 && a.s.d > 3) {
        const t = min(9, a.s.d), x = j.a + a.dx * t, z = j.b + a.dz * t;
        file(tapers, j.a, j.b, { x: j.a, z: j.b, X: x, Z: z, dx: a.dx, dz: a.dz, h: b.h, H: a.h, country: a.s.route.country || a.s.route.earth, earth: a.s.route.earth })
      }
      continue
    }
    arms.sort((a, b) => atan2(a.dz, a.dx) - atan2(b.dz, b.dx));
    for (let i = 0; i < arms.length; i++) {
      const a = arms[i], b = arms[(i + 1) % arms.length];
      const cross = a.dx * b.dz - a.dz * b.dx, dot = a.dx * b.dx + a.dz * b.dz;
      // The wedge from a to b turns less than half a circle.
      if (cross < .26 || a.s.route.lane && b.s.route.lane) continue;
      const theta = atan2(cross, dot);
      if (theta > 2.8) continue;
      const cx = (a.dx * b.h + b.dx * a.h) / cross, cz = (a.dz * b.h + b.dz * a.h) / cross;
      const ca = (b.h + a.h * dot) / cross, cb = (a.h + b.h * dot) / cross;
      const ring = a.s.route.ring || b.s.route.ring, small = min(a.h, b.h);
      let r = a.s.route.lane || b.s.route.lane ? 2.5 : ring ? 8 : small > 4 ? 7 : small > 3 ? 5 : 3.5;
      const tan = Math.tan(theta / 2), room = min(straight(a.s, a.end) * .85 - ca, straight(b.s, b.end) * .85 - cb, 15);
      r = min(r, room * tan);
      const bx = a.dx + b.dx, bz = a.dz + b.dz, bl = hypot(bx, bz) || 1;
      let ok = false;
      for (let k = 0; k < 3 && r > .8; k++) {
        // The middle of the kerb, and the pavement behind it, clear of walls.
        const e = r / sin(theta / 2) - r, x = j.a + cx + bx / bl * (e + 1.1), z = j.b + cz + bz / bl * (e + 1.1);
        if (!insideBuilding(x, z, elevation(x, z) + .5)) { ok = true; break }
        r *= .5
      }
      const T = ok ? r / tan : 0;
      a.reach = max(a.reach, ca + T);
      b.reach = max(b.reach, cb + T);
      // Right of travel away from the node is (-dz, dx): the side facing b.
      const sideOf = (p, q) => (q.dx * p.s.dz - q.dz * p.s.dx) > 0 ? 1 : -1;
      trim(a.s, a.end, sideOf(a, b), ca + T);
      trim(b.s, b.end, sideOf(b, a), cb + T);
      if (!ok) continue;
      const X = j.a + cx, Z = j.b + cz, A = [X + a.dx * T, Z + a.dz * T], B = [X + b.dx * T, Z + b.dz * T];
      const rural = p => p.s.route.country || p.s.route.earth, country = rural(a) && rural(b), earth = a.s.route.earth && b.s.route.earth, plain = a.s.route.lane && b.s.route.lane;
      const far = r / sin(theta / 2);
      file(corners, X, Z, { x: j.a, z: j.b, X, Z, A, B, r, ox: X + bx / bl * far, oz: Z + bz / bl * far, country, earth, plain, a: a.s.route, b: b.s.route });
      const kerbed = p => (p.s.w >= 9 || p.s.route.ring) && p.s.route.urban && !p.s.route.country;
      if (kerbed(a) || kerbed(b)) {
        const o = r / sin(theta / 2), ox = X + bx / bl * o, oz = Z + bz / bl * o, pts = [], R = r - .11;
        let f = atan2(A[1] - oz, A[0] - ox), g = atan2(B[1] - oz, B[0] - ox) - f;
        g = atan2(sin(g), Math.cos(g));
        const n = max(2, Math.ceil(abs(g) * R / 1.1));
        for (let k = 0; k <= n; k++) pts.push([ox + R * Math.cos(f + g * k / n), oz + R * sin(f + g * k / n)]);
        kerbLine(pts, g < 0 ? 1 : -1)
      }
    }
    j.arms = arms;
    settle(j, arms)
  }
}

// Which arms give way. The street that carries on through the junction has
// priority over one that ends on it or is narrower. Streets of the same rank
// crossing without signs keep the priority of the right, and no line.
const RANK = a => (a.s.route.lane ? 0 : { m: 5, t: 4.2, p: 3.4, s: 2.8, e: 2.2, u: 1, r: .8, l: .5, v: 0 }[a.s.route.kind]) - (a.s.route.link ? .4 : 0);
function settle(j, arms) {
  if (arms.some(a => a.s.route.ring)) return;
  let through, best = -.72;
  for (let i = 0; i < arms.length; i++) for (let k = i + 1; k < arms.length; k++) {
    const a = arms[i], b = arms[k], dot = a.dx * b.dx + a.dz * b.dz;
    if (dot > -.72) continue;
    const score = -dot + min(a.h, b.h) * .3 + min(RANK(a), RANK(b)) + (a.s.name && a.s.name === b.s.name ? .8 : 0);
    if (score > best) { best = score; through = [a, b] }
  }
  for (const a of arms) {
    const { s, end } = a, route = s.route;
    a.major = !through || through.includes(a);
    if (!a.major) trim(s, end, 0, a.reach + .4);
    // The mapped give-way of a slip road is not for the motorway beside it.
    if (route.open && route.oneWay && !route.link && (route.kind === 'm' || route.kind === 't')) continue;
    if (route.lane || a.h < 2.15 || route.oneWay && !end || straight(s, end) < a.reach + 3) continue;
    const probe = along(s, end, a.reach + 4), px = probe.s.x + probe.s.dx * probe.t, pz = probe.s.z + probe.s.dz * probe.t;
    const mapped = signNear(px, pz, 11);
    const equal = through && arms.length > 3 && a.h > through[0].h - .3 && !major(through[0].s.route);
    if (a.major ? !mapped || arms.length < 3 : equal && !mapped) continue;
    if (!through) continue;
    a.stop = mapped === 'stop';
    a.gives = true
  }
}

// Move crossings that OSM puts inside the junction out to the end of the kerb
// radius, where the pavements face each other, and set the lines behind them.
function placeLines(roadWidth) {
  const list = new Map(), gone = new Set();
  for (const c of crossings) {
    const h = nearest(c.x, c.z);
    if (!h || h.dist > 2.5) continue;
    const { s } = h;
    let t = hypot(h.x - s.x, h.z - s.z), shift = 0;
    for (const end of [false, true]) {
      const j = junctions.get(end ? s.X + ',' + s.Z : s.x + ',' + s.z), a = j?.arms?.find(a => a.s === s && a.end === end);
      if (!a) continue;
      const d = end ? s.d - t : t, need = min(a.reach, 13) + 2.3;
      if (d < need && need - d < 7) shift = end ? d - need : need - d;
      (a.cross ||= []).push(c)
    }
    if (!(shift && t + shift > 2.3 && t + shift < s.d - 2.3)) shift = 0;
    t += shift;
    c.x = s.x + s.dx * t;
    c.z = s.z + s.dz * t;
    c.width = roadWidth(s) - .26;
    // At a bend the bars follow the middle of both directions.
    const n = t < 2.5 ? s.before : s.d - t < 2.5 ? s.after : null, u = s.dx + (n?.dx || 0), v = s.dz + (n?.dz || 0);
    c.angle = atan2(u, -v);
    c.s = s; c.t = t;
    if (!list.has(s)) list.set(s, []);
    // Two mapped a step apart are the same one.
    if (list.get(s).some(q => abs(q.t - t) < 5)) { gone.add(c); continue }
    list.get(s).push(c)
  }
  for (const c of gone) {
    crossings.splice(crossings.indexOf(c), 1);
    for (const cell of pavement.values()) { const i = cell.crossings.indexOf(c); if (i >= 0) cell.crossings.splice(i, 1) }
  }
  joinCrossings(roadWidth, list);
  levelCrossings();
  for (const c of crossings) if (c.s) hardenAt(c.s, c.t, c.s.route.open ? 30 : 12);
  hardenBends();
  aimAhead(roadWidth);
  for (const j of junctions.values()) for (const a of j.arms || []) {
    aim(j, a, roadWidth, list);
    if (!a.gives) continue;
    harden(a.s, a.end, a.reach + 14);
    let t = a.reach + .55;
    // Behind the crossing when there is one.
    const p0 = along(a.s, a.end, t);
    for (const c of [...list.get(a.s) || [], ...p0.s !== a.s && list.get(p0.s) || []]) {
      const d = hypot(c.x - j.a, c.z - j.b);
      if (d > t - 4 && d < t + 9) t = max(t, d + 3)
    }
    const q = along(a.s, a.end, t);
    if (q.short) continue;
    const { s } = q, two = !s.route.oneWay, w = roadWidth(s), dir = a.end ? 1 : -1;
    const x = s.x + s.dx * q.t, z = s.z + s.dz * q.t;
    if ((list.get(s) || []).some(c => c.stop && hypot(c.x - x, c.z - z) < 9)) continue;
    const m = { x, z, a: atan2(s.dx * dir, -s.dz * dir), from: two ? .1 : -w / 2 + .3, to: w / 2 - .3, stop: a.stop, word: a.stop && w > 6 };
    // A slip road that joins at a narrow angle has the sign and no line.
    const merges = (s.route.open || s.route.link) && s.route.oneWay && j.arms.some(b => b !== a && b.major && b.end !== a.end && a.dx * b.dx + a.dz * b.dz < -.8);
    if (!merges || a.stop) file(marks, x, z, m);
    if (w < 6 && !a.stop) continue;
    const r = w / 2 + .62, post = verge(x - s.dz * dir * r, z + s.dx * dir * r, -s.dz * dir, s.dx * dir, .3, 3);
    if (!post) continue;
    const { x: X, z: Z } = post;
    if (a.stop) stopSign(X, Z, m.a);
    else hub.giveWaySign(X, Z, m.a)
  }
}

// Both carriageways of an avenue are crossed at one go. Their halves come as
// two points of the map a few metres apart and each square to its own side:
// slide them onto one line and hand the painting to the first of the pair.
function joinCrossings(roadWidth, list) {
  for (const c of crossings) {
    if (!c.s || c.mate || !c.s.route.oneWay || c.s.route.ring) continue;
    const p = partnerOf(c.s, c.x, c.z, 21);
    if (!p) continue;
    const { n } = p, w = roadWidth(c.s), W = roadWidth(n), gap = p.e - w / 2 - W / 2;
    if (gap > 7) continue;
    const X = c.x + c.s.dz * p.e, Z = c.z - c.s.dx * p.e;
    let mate, best = 9;
    for (const q of [n, n.before, n.after]) for (const d of list.get(q) || []) {
      const e = hypot(d.x - X, d.z - Z);
      if (!d.mate && e < best) { best = e; mate = d }
    }
    if (!mate) continue;
    // One axis for the two, halfway between both roads.
    let u = c.s.dx - mate.s.dx, v = c.s.dz - mate.s.dz;
    const l = hypot(u, v);
    u /= l; v /= l;
    const ahead = ((mate.x - c.x) * u + (mate.z - c.z) * v) / 2;
    c.x += u * ahead; c.z += v * ahead;
    mate.x -= u * ahead; mate.z -= v * ahead;
    c.angle = atan2(u, -v);
    mate.angle = atan2(-u, v);
    // To the left of c, across the median, lies the other half.
    const far = (mate.x - c.x) * v - (mate.z - c.z) * u;
    if (far < w / 2 + W / 2 - 3) continue;
    c.mate = mate; mate.mate = c;
    mate.joined = true;
    c.lo = -far - W / 2 + .13;
    c.hi = w / 2 - .13;
    const g = [-far + W / 2, -w / 2];
    if (g[1] - g[0] > 1.1) c.gap = g;
    // The ground tiles it reaches now.
    const mx = (c.x + mate.x) / 2, mz = (c.z + mate.z) / 2, r = far / 2 + W / 2 + 3;
    for (let i = floor((mx - r) / 120); i <= floor((mx + r) / 120); i++) for (let j = floor((mz - r) / 120); j <= floor((mz + r) / 120); j++) {
      const cell = pavement.get(i * 10000 + j);
      if (cell && !cell.crossings.includes(c)) cell.crossings.push(c)
    }
  }
}

// Whatever is left side by side across neighbouring roads (two slip roads, a
// street and its side lane) gets one direction and one line; where the bars
// would lie on top of each other only the wider crossing is painted.
function levelCrossings() {
  const near = new Map(), middle = c => { const m = ((c.lo ?? -c.width / 2) + (c.hi ?? c.width / 2)) / 2; return [c.x + Math.cos(c.angle) * m, c.z + sin(c.angle) * m, ((c.hi ?? c.width / 2) - (c.lo ?? -c.width / 2)) / 2] };
  for (const c of crossings) {
    if (!c.s || c.joined) continue;
    const [x, z, h] = middle(c), k = key(x, z, 30);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const d of near.get(k + i * 10000 + j) || []) {
      if (d.joined || c.joined) continue;
      const [X, Z, H] = middle(d), u = Math.cos(c.angle), v = sin(c.angle), U = Math.cos(d.angle), V = sin(d.angle), turn = u * V - v * U;
      const dx = X - x, dz = Z - z, across = abs(dx * u + dz * v), ahead = dz * u - dx * v;
      const skew = abs(turn) > .25; // two that meet at an angle, one band in the street
      if (abs(turn) > .75 || skew && across > h + H - 1 || across > h + H + 2.6 || abs(ahead) > (skew ? 4.5 : 4)) continue;
      if (!skew && across < h + H - .5) { (h < H ? c : d).joined = true; continue }
      if (c.mate || d.mate) continue;
      const same = u * U + v * V > 0 ? 1 : -1, l = hypot(u + same * U, v + same * V), p = (u + same * U) / l, q = (v + same * V) / l, off = (dz * p - dx * q) / 2;
      c.x -= q * off; c.z += p * off;
      d.x += q * off; d.z -= p * off;
      c.angle = atan2(q, p);
      d.angle = atan2(q * same, p * same)
    }
    if (!near.has(k)) near.set(k, []);
    near.get(k).push(c)
  }
}

function stopSign(x, z, a) {
  add(x, z, detail => localFrame(x, z, a, () => {
    cylinder(0, 0, 0, .048, 2.99, 0x8e918c, 6);
    for (const [r, d, k] of [[.47, .055, 0xebebe3], [.435, .064, 0xac2b26]])
      for (let i = 0; i < 8; i++) {
        const p = i => [r * Math.cos((i + .5) * PI / 4), 2.62 + r * sin((i + .5) * PI / 4), d];
        tri(p(i), p(i + 1), [0, 2.62, d], k)
      }
    if (!detail) return;
    // The word, in strokes.
    const bar = (x, y, w, h) => box(x, 2.62 + y - h / 2, .068, w, h, .008, 0xf6f5eb);
    for (const y of [-.1, 0, .1]) bar(-.27, y, .13, .032);
    bar(-.32, .05, .032, .1); bar(-.22, -.05, .032, .1);
    bar(-.09, .1, .14, .032); bar(-.09, 0, .034, .22);
    for (const x of [.03, .13]) bar(x, 0, .032, .22);
    for (const y of [-.1, .1]) bar(.08, y, .1, .032);
    bar(.21, 0, .032, .22); bar(.265, .1, .11, .032); bar(.265, .01, .11, .032); bar(.31, .055, .032, .11)
  }))
}

function traceCorner(c, q) {
  c.beginPath();
  c.moveTo(q.A[0], q.A[1]);
  c.arcTo(q.X, q.Z, q.B[0], q.B[1], q.r);
  c.lineTo(q.B[0], q.B[1]);
  c.lineTo(q.x, q.z);
  c.closePath()
}
// Kerb radii and tapers, in the same layers as the streets.
function paintCorners(c, id, extra, color, shoulder) {
  for (const q of corners.get(id) || []) {
    if (extra && (q.plain || (q.yard ??= hub.inYard(q.x, q.z)))) continue;
    c.fillStyle = c.strokeStyle = q.country && extra > .17 ? shoulder : q.earth && !extra ? '#b59e7b' : !extra && (hub.cornerAs?.(c, q) || q.a.setts && q.b.setts && '#a79f91') || color;
    traceCorner(c, q);
    c.fill();
    if (extra) { c.lineWidth = q.country ? extra * .52 : extra; c.stroke() }
  }
  for (const q of tapers.get(id) || []) {
    if (extra && (q.yard ??= hub.inYard(q.x, q.z))) continue;
    c.fillStyle = q.country && extra > .17 ? shoulder : q.earth && !extra ? '#b59e7b' : color;
    const e = extra / 2 * (q.country ? .52 : 1), h = q.h + e, H = q.H + e;
    c.beginPath();
    c.moveTo(q.x - q.dz * h, q.z + q.dx * h);
    c.lineTo(q.X - q.dz * H, q.Z + q.dx * H);
    c.lineTo(q.X + q.dz * H, q.Z - q.dx * H);
    c.lineTo(q.x + q.dz * h, q.z - q.dx * h);
    c.fill()
  }
}
function paintLines(c, id, worn) {
  for (const q of arrows.get(id) || []) {
    c.save();
    c.translate(q.x, q.z);
    c.rotate(q.a);
    arrow(c, q.size, q.turn);
    c.restore()
  }
  for (const m of marks.get(id) || []) {
    c.save();
    c.translate(m.x, m.z);
    c.rotate(m.a);
    if (worn) oilStains(c, m.from, m.to, m.x * 3.1 + m.z);
    c.fillStyle = '#e4e2d9';
    // The frame looks towards the junction: -y ahead, +x to the right.
    if (m.stop) c.fillRect(m.from, -.2, m.to - m.from, .4);
    else {
      const n = max(2, Math.round((m.to - m.from) / .7)), step = (m.to - m.from) / n;
      for (let i = 0; i < n; i++) c.fillRect(m.from + (i + .2) * step, -.2, step * .6, .4)
    }
    const mid = (m.from + m.to) / 2, wide = m.to - m.from;
    if (m.word) {
      c.translate(mid, 3.1);
      c.scale(min(.62, wide / 4.6), 1.6);
      c.font = 'bold 1.75px Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('STOP', 0, 0)
    } else if (!m.stop && wide > 2.6) {
      c.strokeStyle = '#e4e2d9';
      c.lineWidth = .15;
      c.beginPath();
      c.moveTo(mid - .6, 1.5);
      c.lineTo(mid + .6, 1.5);
      c.lineTo(mid, 3.9);
      c.closePath();
      c.stroke()
    }
    c.restore()
  }
}

// Arrows of the lanes that arrive at a junction: where each one may go. A
// one-way street of one lane has one at its start instead.
function aim(j, a, roadWidth, list) {
  const { s, end } = a, r = s.route;
  if (r.lane || r.ring || r.plain && !major(r) || s.w !== r.base || s.round) return;
  const w = roadWidth(s), put = (d, lane, n, from, to, turn, size) => {
    const q = along(s, end, d);
    if (q.short || q.s.route.structure || q.s.route.ring) return;
    const x = q.s.x + q.s.dx * q.t, z = q.s.z + q.s.dz * q.t;
    if ((list.get(q.s) || []).some(c => hypot(c.x - x, c.z - z) < 6)) return;
    // Seen from its own direction: left of the points of the way is their right.
    const o = from + (to - from) * (lane + .5) / n, X = x + q.s.dz * o, Z = z - q.s.dx * o;
    file(arrows, X, Z, { x: X, z: Z, a: atan2(q.s.dz, q.s.dx) + (end || r.oneWay ? 0 : PI), turn, size })
  };
  const [right, middle, left] = laneBox(s, w);
  if (r.oneWay && !end) {
    if (!major(r) && w >= 4 && s.d > 24) put(a.reach + 6, 0, 1, right, left, 0, .85);
    return
  }
  const n = end ? r.fore : r.back, from = end ? right : left, to = end ? middle : middle;
  if (!n || !major(r) || n < 2 && !r.oneWay) return;
  let bits = 0;
  for (const b of j.arms) {
    if (b === a || b.s.route.oneWay && b.end || b.s.route.lane || b.s.route.kind === 'v') continue;
    const turn = atan2(-a.dx * b.dz + a.dz * b.dx, -a.dx * b.dx - a.dz * b.dz);
    bits |= abs(turn) < .6 ? 2 : abs(turn) > 2.6 ? 0 : turn > 0 ? 4 : 1
  }
  if (!bits || r.open && bits === 2 || n === 1 && bits === 2) return;
  for (const d of [a.reach + (a.gives ? 11 : 7), a.reach + (a.gives ? 38 : 34)]) for (let lane = 0; lane < n; lane++) {
    // Lanes count from the kerb; the outer ones carry the turn on their side.
    const turn = lane === n - 1 && bits & 1 ? -1 : lane === 0 && bits & 4 ? 1 : 0;
    put(d, lane, n, from, to, turn && !(bits & 2) ? turn * 2 : turn, 1.05)
  }
}
// Straight on, now and then along an avenue of several lanes.
function aimAhead(roadWidth) {
  for (const r of routes) {
    if (!r.oneWay || r.ring || r.structure || r.open || r.plain || !major(r) || r.fore < 2 || r.w !== r.base) continue;
    for (const s of r.parts) for (let t = 150 - (s.start % 150); t < s.d; t += 150) {
      if (s.start + t < 45 || r.length - s.start - t < 45 || (s.gaps || []).some(([, a, b]) => t > a * s.d - 6 && t < b * s.d + 6)) continue;
      const x = s.x + s.dx * t, z = s.z + s.dz * t, [right, , left] = laneBox(s, roadWidth(s));
      if (crossings.some(c => abs(c.x - x) < 8 && abs(c.z - z) < 8)) continue;
      for (let lane = 0; lane < r.fore; lane++) {
        const o = right + (left - right) * (lane + .5) / r.fore, X = x + s.dz * o, Z = z - s.dx * o;
        file(arrows, X, Z, { x: X, z: Z, a: atan2(s.dz, s.dx), turn: 0, size: 1.05 })
      }
    }
  }
}

export { corners, marks, solveJunctions, placeLines, paintCorners, paintLines, along, harden };
