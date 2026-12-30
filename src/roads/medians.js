import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, atan2, floor, hypot, index, junctions, key, max, min, routes, sin } from '../core/network.js';
import { insideBuilding, localObstacle, solids, obstacleCell } from '../core/roam.js';
import { add, quad } from '../scene/world.js';
import { shrub } from '../scene/vegetation.js';
import { roadWidth } from '../scene/markings.js';
import { crossings } from '../scene/streets.js';
import { projectRoad } from '../core/roadworks.js';
import { along } from './junctions.js';
import { FITTED, SLIM, major, partnerOf, seafront } from './profile.js';

// What lies between the two carriageways of an avenue, from the room there is:
// under a metre, asphalt and a double line; up to 1.7 m, a raised kerb of
// concrete; beyond, a kerbed bed with a hedge. On the open road it stays as it
// is (guardrails.js puts the barriers) or is paved where it is narrow. And the
// hatched wedge where two carriageways part or meet (M-7.2 of 8.2-IC). Widths
// follow from the lines of the map; which plants grow where is approximate.
const STEP = 3, tiles = new Map();
const file = (x, z, r, item) => {
  for (let i = floor((x - r) / 120); i <= floor((x + r) / 120); i++) for (let j = floor((z - r) / 120); j <= floor((z + r) / 120); j++) {
    const k = i * 10000 + j;
    if (!tiles.has(k)) tiles.set(k, []);
    tiles.get(k).push(item)
  }
};
// Avenues with a median of their own (paseo, carloscano, arriete, fuerzasarmadas).
const own = r => !SLIM[r.id] && FITTED.test(r.name) || seafront(r) || r.w !== r.base;
const furnished = (x, z) => {
  for (const o of solids.get(key(x, z, obstacleCell)) || []) if (!o.disabled && o.type !== 'limit' && o.type !== 'kerb' && x > o.left + 2.6 && x < o.right - 2.6 && z > o.top + 2.6 && z < o.bottom - 2.6) return true;
  return false
};

// Crossings by squares of 40 m, for the points within 14 m of one.
const crosswalks = new Map();
for (const c of crossings) for (let i = floor((c.x - 14) / 40); i <= floor((c.x + 14) / 40); i++) for (let j = floor((c.z - 14) / 40); j <= floor((c.z + 14) / 40); j++) {
  const k = i * 10000 + j;
  if (!crosswalks.has(k)) crosswalks.set(k, []);
  crosswalks.get(k).push(c)
}
const zebras = (x, z) => crosswalks.get(key(x, z, 40)) || [];

// The strip at one point of a street: both edges of the median and its middle.
function strip(s, t) {
  const f = t / s.d, l = [s.left[0] * (1 - f) + s.right[0] * f, s.left[1] * (1 - f) + s.right[1] * f], x = s.x + s.dx * t, z = s.z + s.dz * t;
  const p = partnerOf(s, x, z, 26);
  if (!p || own(p.n.route) || p.n.route.link !== s.route.link && !major(p.n.route)) return null;
  const a = roadWidth(s) / 2, b = p.e - roadWidth(p.n) / 2, gap = b - a;
  if (gap < .02 || gap > 12) return null;
  const at = o => [x + l[0] * o, z + l[1] * o], mid = at((a + b) / 2);
  if (projectRoad(...mid, null, 2)) return null;
  const mine = new Set([s.route, s.before?.route, s.after?.route, p.n.route, p.n.before?.route, p.n.after?.route]);
  // Any other street through it, or a crossing, opens the median.
  const k = key(...mid, 48);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of index.get(k + i * 10000 + j) || []) {
    if (mine.has(n.route)) continue;
    const q = max(0, min(n.d, (mid[0] - n.x) * n.dx + (mid[1] - n.z) * n.dz)), d = hypot(mid[0] - n.x - n.dx * q, mid[1] - n.z - n.dz * q);
    if (d < roadWidth(n) / 2 + (n.route.ring ? 2 : 1.6)) return null;
    // A slip road that shares the asphalt of the avenue: its edge is no kerb.
    if (abs(n.dx * s.dx + n.dz * s.dz) > .97) for (const o of [a, b]) {
      const [X, Z] = at(o), c = (X - n.x) * n.dx + (Z - n.z) * n.dz;
      if (c > 0 && c < n.d && abs((X - n.x) * n.dz - (Z - n.z) * n.dx) < roadWidth(n) / 2 - 1.2) return null
    }
  }
  const zebra = gap >= .95 && zebras(...mid).some(c => abs(c.x - mid[0]) < 14 && abs(c.z - mid[1]) < 14 && abs((c.x - mid[0]) * s.dx + (c.z - mid[1]) * s.dz) < 3.6);
  const fast = (s.route.open || p.n.route.open) && (s.route.kind === 'm' || s.route.kind === 't' || !!s.route.highwayRef);
  const kind = fast || s.route.open ? gap < 3.5 ? 'paved' : null : gap < .95 ? 'paved' : zebra ? null : gap < 1.7 ? 'kerb' : 'bed';
  return kind && { x: mid[0], z: mid[1], a: at(a - .02), b: at(b + .02), gap, kind }
}

// Kerbstones painted by turns blue and white, as La Línea has them; all blue by the hospital.
const STRIPED = /^(Calle Pedreras|Calle Cartagena|Calle Virgen de Loreto|Paseo del Mediterráneo|Avenida de España|Ronda del Norte)$/, STONES = [0x2f62a8, 0xf0efea], BLUE = [0x35529c, 0x3a58a4];
const runs = [];
for (const r of routes) {
  if (!r.oneWay || r.ring || r.structure || !major(r) || own(r)) continue;
  let run = null, prior = null;
  for (const s of r.parts) {
    const n = max(1, Math.round(s.d / STEP));
    // The carriageway that heads east (or due south) builds for both.
    const mine = s.dx > 1e-3 || abs(s.dx) <= 1e-3 && s.dz > 0;
    for (let k = s === r.parts[0] ? 0 : 1; k <= n; k++) {
      const q = mine ? strip(s, s.d * k / n) : null;
      // A kerb that widens into a bed is one island; asphalt runs up to its nose.
      if (!q || run && (run.kind === 'paved') !== (q.kind === 'paved')) run = null;
      if (q && !run) runs.push(run = { kind: q.kind, pts: prior ? [prior] : [], striped: STRIPED.test(s.name) && s.x > 7000 && (s.name === 'Ronda del Norte' ? BLUE : STONES) });
      if (q) run.pts.push(q);
      prior = q
    }
  }
}
const KERB = .15, count = { paved: 0, kerb: 0, bed: 0, gore: 0 };
const luck = (x, z) => { const v = sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - floor(v) };
for (const run of runs) {
  const { pts } = run;
  let { kind } = run, long = 0;
  for (let i = 1; i < pts.length; i++) long += hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  if (pts.length < 2) continue;
  // Too short for an island: asphalt.
  if (kind !== 'paved') kind = long < 7 ? 'paved' : pts.some(p => p.gap > 1.7) ? 'bed' : 'kerb';
  const raised = kind !== 'paved' && !pts.some(p => insideBuilding(p.x, p.z, elevation(p.x, p.z) + .5));
  count[kind] += long;
  for (let i = 0; i < pts.length - 1; i += 8) {
    const part = pts.slice(i, i + 9), first = !i, last = i + 9 >= pts.length, m = part[part.length >> 1];
    file(m.x, m.z, 26, { kind, part });
    if (!raised) continue;
    // Tapered noses at both ends.
    const line = part.map((p, k) => { const t = first && k === 0 || last && k === part.length - 1 ? .3 : 0, w = q => [p[q][0] + (p.x - p[q][0]) * t, p[q][1] + (p.z - p[q][1]) * t]; return { a: w('a'), b: w('b'), x: p.x, z: p.z, gap: p.gap } });
    localObstacle([...line.flatMap(p => p.a), ...line.toReversed().flatMap(p => p.b)], 'kerb');
    const planted = line.map(p => p.gap > 1.7 && !furnished(p.x, p.z) && !hub.lawnMedian?.(p.x, p.z));
    add(m.x, m.z, detail => {
      const base = elevation(m.x, m.z), at = ([x, z], y) => [x, elevation(x, z) - base + y, z], lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (let k = 1; k < line.length; k++) {
        const p = line[k - 1], q = line[k], e = .24 / p.gap, f = .24 / q.gap;
        for (const [A, B, C, D] of [[p.a, q.a, lerp(p.a, p.b, e), lerp(q.a, q.b, f)], [q.b, p.b, lerp(q.b, q.a, f), lerp(p.b, p.a, e)]]) {
          if (run.striped) {
            // Taller stones, a metre and a half each.
            for (let i = 0; i < 2; i++) {
              const a = lerp(A, B, i / 2), b = lerp(A, B, i / 2 + .5), c = lerp(C, D, i / 2), d = lerp(C, D, i / 2 + .5), h = KERB + .2;
              quad(at(a, -.3), at(b, -.3), at(b, h), at(a, h), run.striped[i], .92); quad(at(a, h), at(b, h), at(d, h), at(c, h), run.striped[i]); quad(at(d, 0), at(c, 0), at(c, h), at(d, h), run.striped[i], .85)
            }
            continue
          }
          quad(at(A, -.3), at(B, -.3), at(B, KERB), at(A, KERB), 0x9b958a, .9);
          quad(at(A, KERB), at(B, KERB), at(D, KERB), at(C, KERB), 0xd3ccba)
        }
        quad(at(lerp(p.a, p.b, e), KERB - .01), at(lerp(q.a, q.b, f), KERB - .01), at(lerp(q.b, q.a, f), KERB - .01), at(lerp(p.b, p.a, e), KERB - .01), kind === 'bed' ? 0x6f7a50 : 0xb9b2a2)
      }
      for (const [p, s] of [[line[0], first], [line.at(-1), last]]) if (s) quad(at(p.b, -.3), at(p.a, -.3), at(p.a, KERB), at(p.b, KERB), 0x9b958a, .8);
      if (kind !== 'bed') return;
      for (let k = first ? 1 : 0; k < line.length - (last ? 1 : 0); k++) {
        const p = line[k];
        if (!planted[k] || !detail && k % 2) continue;
        // A clipped hedge along the middle; wide beds are lawn with a bush here and there.
        const v = luck(p.x, p.z);
        if (p.gap > 5.5 && v > .4) continue;
        shrub(p.x, elevation(p.x, p.z) - base + KERB - .05, p.z, min(1.25, p.gap * .3 + .12), .62 + .3 * v, detail)
      }
    })
  }
}

// ---- hatched wedges ----
// From the point where the edges of two one-way arms separate to where the
// ground between them is wide enough to be an island.
const gores = [];
for (const j of junctions.values()) {
  const arms = j.links.filter(s => s.route.oneWay && !s.route.structure && !s.route.ring && !s.route.lane && s.dx !== undefined && (major(s.route) || s.route.link) && !own(s.route))
    .map(s => ({ s, end: !(s.x === j.a && s.z === j.b) }));
  if (arms.length < 2 || arms.length > 4) continue;
  for (let i = 0; i < arms.length; i++) for (let k = i + 1; k < arms.length; k++) {
    let [a, b] = [arms[i], arms[k]];
    const dir = q => q.end ? [-q.s.dx, -q.s.dz] : [q.s.dx, q.s.dz], [u, v] = dir(a), [m, n] = dir(b);
    if (u * m + v * n < .55) continue;
    // a is the arm on the left, seen from the junction.
    if (u * n - v * m < 0) [a, b] = [b, a];
    const pts = [], open = a.s.route.open || b.s.route.open, wide = open ? 4.6 : 1.9;
    for (let t = 1.5; t < (open ? 260 : 90); t += 1.5) {
      const p = along(a.s, a.end, t), q = along(b.s, b.end, t);
      if (p.short || q.short || p.s === q.s || p.s.route.structure || q.s.route.structure || p.s.route.ring || q.s.route.ring) break;
      const P = [p.s.x + p.s.dx * p.t, p.s.z + p.s.dz * p.t], Q = [q.s.x + q.s.dx * q.t, q.s.z + q.s.dz * q.t], d = hypot(Q[0] - P[0], Q[1] - P[1]);
      const e = roadWidth(p.s) / 2, f = roadWidth(q.s) / 2, room = d - e - f;
      if (room <= .1) { if (pts.length) break; continue }
      const x = (Q[0] - P[0]) / d, z = (Q[1] - P[1]) / d;
      pts.push({ a: [P[0] + x * (e - .3), P[1] + z * (e - .3)], b: [Q[0] - x * (f - .3), Q[1] - z * (f - .3)], room });
      if (room > wide) break
    }
    if (pts.length < 4) continue;
    const flat = pts.flatMap(p => [p.a, p.b]);
    if (flat.some(([x, z]) => furnished(x, z))) continue;
    // Bars point at the traffic: along the arms where they part, and the
    // other way round where they meet.
    const item = { kind: 'gore', pts, meet: a.end && b.end, open }, c = pts[pts.length >> 1].a;
    gores.push(item);
    count.gore++;
    file(c[0], c[1], 50, item)
  }
}

const INK = '#e3e1d8', GREY = '#696969';
hub.paintMedians = (c, id) => {
  const list = tiles.get(id);
  if (!list) return;
  const ring = (p, q) => { c.beginPath(); for (const [x, z] of p) c.lineTo(x, z); for (const [x, z] of q.toReversed()) c.lineTo(x, z); c.closePath() };
  for (const { kind, part, pts, meet, open } of list) {
    const items = part || pts, A = items.map(p => p.a), B = items.map(p => p.b);
    ring(A, B);
    c.fillStyle = kind === 'bed' ? '#7c8a55' : kind === 'kerb' ? '#b9b2a2' : GREY;
    c.fill();
    if (kind === 'paved') { c.strokeStyle = GREY; c.lineWidth = .3; c.stroke() }
    if (kind !== 'gore') continue;
    // Bars every two metres (every metre and a half in town), as a V.
    c.save();
    ring(A, B);
    c.clip();
    c.beginPath();
    const every = open ? 2.6 : 1.7, thick = open ? 1 : .55;
    for (let k = 0, next = .8, run = 0; k < items.length - 1; k++) {
      const p = items[k], q = items[k + 1], l = hypot((q.a[0] + q.b[0] - p.a[0] - p.b[0]) / 2, (q.a[1] + q.b[1] - p.a[1] - p.b[1]) / 2);
      const ux = (q.a[0] + q.b[0] - p.a[0] - p.b[0]) / 2 / l, uz = (q.a[1] + q.b[1] - p.a[1] - p.b[1]) / 2 / l;
      for (; next < run + l; next += every) {
        const f = (next - run) / l, mix = (m, n) => [m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f], L = mix(p.a, q.a), R = mix(p.b, q.b);
        const w = hypot(R[0] - L[0], R[1] - L[1]) / 2, x = (L[0] + R[0]) / 2, z = (L[1] + R[1]) / 2, back = w * (meet ? -1 : 1);
        const pt = (e, o) => [e[0] + ux * o, e[1] + uz * o];
        const poly = [pt([x, z], 0), pt(L, back), pt(L, back + thick), pt([x, z], thick), pt(R, back + thick), pt(R, back)];
        poly.forEach((e, i) => i ? c.lineTo(...e) : c.moveTo(...e));
        c.closePath()
      }
      run += l
    }
    c.fillStyle = INK;
    c.fill();
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = .15;
    c.lineJoin = 'round';
    c.beginPath();
    A.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    B.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    c.stroke()
  }
};
hub.medianStats = Object.fromEntries(Object.entries(count).map(([k, v]) => [k, Math.round(v)]));

export { runs, gores };
