import { oilStains } from './asphalt.js';
import { PI, abs, atan2, floor, hypot, index, junctions, key, max, min, nearest, routes, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { hub } from '../core/hub.js';
import { urbanData } from '../data/urban.js';
import { crossings } from '../scene/streets.js';
import { add, box, cover, cylinder, tri } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { kerbLine } from './carpark.js';
import { verge } from './verge.js';

// Junction geometry: rounded kerbs where two streets meet, how far each street
// keeps its own lines, and who gives way. Solved once at load time.
const corners = new Map(), marks = new Map(), tapers = new Map();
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
        file(tapers, j.a, j.b, { x: j.a, z: j.b, X: x, Z: z, dx: a.dx, dz: a.dz, h: b.h, H: a.h, country: a.s.route.country })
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
      const country = a.s.route.country && b.s.route.country, plain = a.s.route.lane && b.s.route.lane;
      const far = r / sin(theta / 2);
      file(corners, X, Z, { x: j.a, z: j.b, X, Z, A, B, r, ox: X + bx / bl * far, oz: Z + bz / bl * far, country, plain });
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
function settle(j, arms) {
  if (arms.some(a => a.s.route.ring)) return;
  let through, best = -.72;
  for (let i = 0; i < arms.length; i++) for (let k = i + 1; k < arms.length; k++) {
    const a = arms[i], b = arms[k], dot = a.dx * b.dx + a.dz * b.dz;
    if (dot > -.72) continue;
    const score = -dot + min(a.h, b.h) * .6 + (a.s.name && a.s.name === b.s.name ? .8 : 0);
    if (score > best) { best = score; through = [a, b] }
  }
  for (const a of arms) {
    const { s, end } = a, route = s.route;
    a.major = !through || through.includes(a);
    if (!a.major) trim(s, end, 0, a.reach + .4);
    if (route.lane || a.h < 2.4 || route.oneWay && !end || straight(s, end) < a.reach + 3) continue;
    const probe = along(s, end, a.reach + 4), px = probe.s.x + probe.s.dx * probe.t, pz = probe.s.z + probe.s.dz * probe.t;
    const mapped = signNear(px, pz, 11);
    const equal = through && arms.length > 3 && a.h > through[0].h - .3 && !(through[0].h > 4);
    if (a.major ? !mapped || arms.length < 3 : equal && !mapped) continue;
    if (!through) continue;
    a.stop = mapped === 'stop';
    a.gives = true
  }
}

// Move crossings that OSM puts inside the junction out to the end of the kerb
// radius, where the pavements face each other, and set the lines behind them.
function placeLines(roadWidth) {
  const list = new Map();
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
    if (shift && t + shift > 2.3 && t + shift < s.d - 2.3) {
      c.x += s.dx * shift;
      c.z += s.dz * shift
    }
    if (!list.has(s)) list.set(s, []);
    list.get(s).push(c)
  }
  for (const j of junctions.values()) for (const a of j.arms || []) {
    if (!a.gives) continue;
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
    file(marks, x, z, m);
    if (w < 6 && !a.stop) continue;
    const r = w / 2 + .62, post = verge(x - s.dz * dir * r, z + s.dx * dir * r, -s.dz * dir, s.dx * dir, .3, 3);
    if (!post) continue;
    const { x: X, z: Z } = post;
    if (a.stop) stopSign(X, Z, m.a);
    else hub.giveWaySign(X, Z, m.a)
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
    c.fillStyle = c.strokeStyle = q.country && extra > .17 ? shoulder : color;
    traceCorner(c, q);
    c.fill();
    if (extra) { c.lineWidth = q.country ? extra * .52 : extra; c.stroke() }
  }
  for (const q of tapers.get(id) || []) {
    if (extra && (q.yard ??= hub.inYard(q.x, q.z))) continue;
    c.fillStyle = q.country && extra > .17 ? shoulder : color;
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

// Turns allowed at the end of a one-way street: bit 1 left, 2 ahead, 4 right.
function exits(s) {
  let p = s, d = 0;
  while (p.after && d < 60) {
    const j = junctions.get(p.X + ',' + p.Z);
    if (j?.arms) break;
    d += p.d;
    p = p.after
  }
  const j = junctions.get(p.X + ',' + p.Z);
  if (!j?.arms) return 2;
  let bits = 0;
  for (const a of j.arms) {
    if (a.s === p || a.s.route.oneWay && a.end || a.s.route.lane || a.s.route.ring) continue;
    const turn = atan2(p.dx * a.dz - p.dz * a.dx, p.dx * a.dx + p.dz * a.dz);
    bits |= abs(turn) < .6 ? 2 : abs(turn) > 2.6 ? 0 : turn > 0 ? 4 : 1
  }
  return bits || 2
}

export { corners, marks, solveJunctions, placeLines, paintCorners, paintLines, exits };
