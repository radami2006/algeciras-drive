import { hub } from '../core/hub.js';
import { abs, atan2, cos, hypot, index, junctions, max, min, nearest, segments, sin } from '../core/network.js';
import { urbanData } from '../data/urban.js';
import { crossings } from './streets.js';
import { roadWidth } from './markings.js';
import { flow } from './oneways.js';

// The road network as a driver sees it: which way each street runs, its
// lanes, which turns lead somewhere, who goes first at a junction, and the
// smooth line a car follows through all that. scene/traffic.js drives on it.
//
// An arc is a segment driven one way. A path is the line of one car: raw
// corners where its lanes meet, rounded by averaging over a few metres.
const wrap = a => atan2(sin(a), cos(a));
const LANE = 2.7;                       // narrowest lane there is room for
const dead = new Set();                 // arcs that end in a cul-de-sac
const clusters = new Map();             // node key -> junction or null
const signals = [], signalsAt = new Map(), zebrasAt = new Map(), stopsAt = new Map();

const allowed = (s, dir) => { const f = flow(s); return !f || f === dir };
const nodeOf = (s, end) => end > 0 ? s.X + ',' + s.Z : s.x + ',' + s.z;
// Leaving a node along link l: 1 if it starts there, -1 if it ends there.
const leaving = (l, key) => nodeOf(l, -1) === key ? 1 : -1;
const MOTORWAY = /^(A-?\d|AP-|N-3|Autov|Autop|Rocade)/;

function arc(s, dir) {
  const k = dir > 0 ? 'ahead' : 'back';
  if (s[k]) return s[k];
  const u = (s.X - s.x) / s.d * dir, v = (s.Z - s.z) / s.d * dir, W = roadWidth(s), one = flow(s) !== 0, ring = s.route.ring || !!s.round;
  // The lanes each way, as metres right of the middle line, from left to right.
  const own = one ? s.route.lanes : dir > 0 ? s.route.fore : s.route.back || 1, all = one ? own : s.route.lanes, half = W / 2 - (ring ? 0 : s.route.inset || 0), share = 2 * half / max(1, all);
  const n = max(1, min(own, Math.floor(own * share / LANE + .15))), off = [];
  for (let i = 0; i < n; i++) off.push(half - own * share + (i + .5) * own * share / n);
  // Past the cars that stand along one kerb of a narrow street.
  if (one && n === 1 && s.route.parkSide) off[0] -= s.route.parkSide * dir * .82;
  // Everybody keeps to the outer lane of a roundabout.
  if (ring && n > 1) off.splice(0, n - 1);
  const {kind, limit, open, link, highwayRef: ref} = s.route, main = 'mtpse'.includes(kind);
  const fast = one && !ring && (ref ? !s.route.urban : MOTORWAY.test(s.name) || open && (kind === 'm' || kind === 't'));
  const speed = ring ? 7.5 : s.route.lane ? 6 : fast ? (n > 1 ? (ref === 'A-7' || !ref ? 27 : 22) : 15.5) : open ? min(20, (limit || 60) / 3.6) : main ? min(14, max(8, (limit || 50) / 3.6)) : W < 5.6 ? 8 : 11.5;
  const rank = ring ? 6 : fast && n > 1 ? 5 : fast ? 2.6 : s.route.lane ? 0 : main ? {e: 3, s: 3.2}[kind] ?? 3.4 - (link ? .5 : 0) : W < 5.6 ? 1 : 2;
  return s[k] = {s, dir, u, v, W, off, one, ring, fast, speed, rank, len: s.d, deck: s.route.structure || null,
    x: dir > 0 ? s.x : s.X, z: dir > 0 ? s.z : s.Z, from: nodeOf(s, -dir), to: nodeOf(s, dir), live: !dead.has(dir > 0 ? s : s.route.id + '/' + s.start)}
}

let ready = false;
function prepare() {
  if (ready) return;
  ready = true;
  // Arcs with no way out, found by peeling them off from their ends.
  const mark = (s, dir) => dir > 0 ? s : s.route.id + '/' + s.start, list = [];
  const exits = (s, dir) => { const key = nodeOf(s, dir); return junctions.get(key)?.links.some(l => l !== s && allowed(l, leaving(l, key)) && !dead.has(mark(l, leaving(l, key)))) };
  for (const s of segments) for (const dir of [1, -1]) if (allowed(s, dir)) { const j = junctions.get(nodeOf(s, dir)); if (!j || j.links.length < 2 || !exits(s, dir)) list.push([s, dir]) }
  while (list.length) {
    const [s, dir] = list.pop();
    if (dead.has(mark(s, dir)) || exits(s, dir)) continue;
    dead.add(mark(s, dir));
    const key = nodeOf(s, -dir);
    for (const l of junctions.get(key)?.links || []) { const d = -leaving(l, key); if (l !== s && allowed(l, d) && !dead.has(mark(l, d))) list.push([l, d]) }
  }
  const file = (map, s, item) => { if (!map.has(s)) map.set(s, []); map.get(s).push(item) };
  for (const c of crossings) {
    const h = nearest(c.x, c.z);
    if (h && h.dist < h.s.w / 2) file(zebrasAt, h.s, {x: c.x, z: c.z, t: hypot(h.x - h.s.x, h.z - h.s.z), half: c.width / 2, a: c.angle, busy: 0})
  }
  const P = urbanData.points.light || [], drawn = (x, z) => crossings.some(c => abs(c.x - x) < .05 && abs(c.z - z) < .05);
  for (let i = 0; i < P.length; i += 2) {
    const h = nearest(P[i], P[i + 1]);
    if (!h || h.dist > 2.15 || h.s.route.ring || !drawn(h.x, h.z)) continue;
    const s = h.s, t = hypot(h.x - s.x, h.z - s.z);
    signals.push({s, x: h.x, z: h.z, t, u: (s.X - s.x) / s.d, v: (s.Z - s.z) / s.d, w: roadWidth(s), group: null, phase: 0})
  }
  // Lights close together work as one junction: those along one axis have
  // green while the others wait. One on its own is a pedestrian crossing.
  for (const a of signals) {
    if (a.group) continue;
    const g = a.group = {all: [a], shift: abs(sin(a.x * .37 + a.z * .11)) * 40, phases: 1};
    for (let i = 0; i < g.all.length; i++) for (const b of signals) if (!b.group && hypot(b.x - g.all[i].x, b.z - g.all[i].z) < 42) { b.group = g; g.all.push(b) }
    for (const b of g.all) if (abs(b.u * a.u + b.v * a.v) < .7) { b.phase = 1; g.phases = 2 }
  }
  for (const g of signals) {
    file(signalsAt, g.s, g);
    for (const q of zebrasAt.get(g.s) || []) if (abs(q.t - g.t) < 1) q.light = g
  }
  const B = urbanData.points.bus || [];
  for (let i = 0; i < B.length; i += 2) {
    const h = nearest(B[i], B[i + 1]);
    if (!h || h.dist > 16) continue;
    const s = h.s, side = (B[i] - h.x) * -(s.Z - s.z) + (B[i + 1] - h.z) * (s.X - s.x) > 0 ? 1 : -1;
    file(stopsAt, s, {t: hypot(h.x - s.x, h.z - s.z), dir: flow(s) || side})
  }
}

// 'green', 'amber' or 'red' at a moment of the traffic clock.
function lightAt(g, clock) {
  if (g.group.phases === 1) { const t = (clock + g.group.shift) % 40; return t < 27 ? 'green' : t < 30 ? 'amber' : 'red' }
  const t = (clock + g.group.shift + g.phase * 21) % 42;
  return t < 16 ? 'green' : t < 19 ? 'amber' : 'red'
}

// The junction a node belongs to: nodes a few metres apart, as where two dual
// carriageways cross, count as one. Null where nobody has to give way.
function cluster(key) {
  if (clusters.has(key)) return clusters.get(key);
  const busy = k => { const j = junctions.get(k); return j && j.links.length > 2 && j.links.filter(l => allowed(l, -leaving(l, k))).length > 1 };
  if (!busy(key)) {
    // Where a lane ends, two streams share what is left.
    const j = junctions.get(key), ins = j ? j.links.filter(l => allowed(l, -leaving(l, key))) : [];
    const drop = j?.links.length === 2 && ins.some(l => { const o = j.links.find(q => q !== l), d = leaving(o, key); return allowed(o, d) && arc(l, -leaving(l, key)).off.length > arc(o, d).off.length });
    clusters.set(key, drop ? {gates: []} : null);
    return clusters.get(key)
  }
  const C = {gates: []}, open = [key], seen = new Set(open);
  while (open.length && seen.size < 9) {
    const k = open.pop();
    for (const l of junctions.get(k).links) {
      if (l.d > (l.route.ring || l.round ? 7 : 13)) continue;
      const o = leaving(l, k) > 0 ? nodeOf(l, 1) : nodeOf(l, -1);
      if (!seen.has(o) && !clusters.has(o) && busy(o)) { seen.add(o); open.push(o) }
    }
  }
  for (const k of seen) clusters.set(k, C);
  return C
}

// How far before (or after) a node the way of a car starts to touch the others.
function inset(key, a, dir) {
  // (eu, ev) points from the node back along the car's own street.
  const eu = a.u * dir, ev = a.v * dir;
  let out = 1;
  for (const l of junctions.get(key).links) {
    if (l === a.s) continue;
    const q = leaving(l, key), lu = (l.X - l.x) / l.d * q, lv = (l.Z - l.z) / l.d * q, c = lu * eu + lv * ev, side = abs(lu * ev - lv * eu), W = roadWidth(l) / 2;
    if (c < -.9) continue;
    out = max(out, c > .3 ? min(26, (W + a.W * .3) / max(.13, side)) : W / max(.6, side) + .4)
  }
  return out
}

// ---- where to next ----
function choose(c, a) {
  const j = junctions.get(a.to), opts = [];
  let total = 0;
  for (const pass of [0, 1, 2]) {
    if (!j) break;
    for (const l of j.links) {
      if (l === a.s) continue;
      const d = leaving(l, a.to);
      if (!allowed(l, d)) continue;
      const n = arc(l, d), turn = wrap(atan2(n.u, -n.v) - atan2(a.u, -a.v)), bend = abs(turn);
      if (pass < 2 && !n.live && !(a.fast && n.fast) || pass < 1 && c.heavy && (n.W < 6.4 || bend > 1.95)) continue;
      let w = (n.W / 6) ** 1.4 * (n.s.route.lane ? .15 : 1) * (bend > 2.5 ? .02 : bend > 1.9 ? .3 : 1);
      if (bend < .5) w *= a.fast ? 6 : 2.2;
      if (a.fast && !n.fast) w *= .5;
      // Round and round only for so long.
      if (a.ring) w *= n.ring ? (c.rounds > 70 ? .05 : 1.3) : 1;
      if (a.off.length > 1 && (turn > .5 && a.off[c.lane] !== a.off.at(-1) || turn < -.5 && c.lane)) w *= .03;
      if (l === c.avoid) w *= .02;
      opts.push([n, turn, w]); total += w
    }
    if (opts.length) break
  }
  let r = Math.random() * total;
  for (const o of opts) if ((r -= o[2]) <= 0) return o;
  return opts[0] || null
}
function pickLane(n, turn, off) {
  if (n.off.length < 2) return 0;
  if (turn > .5) return n.off.length - 1;
  if (turn < -.5) return 0;
  let best = 0;
  n.off.forEach((o, i) => { if (abs(o - off) < abs(n.off[best] - off)) best = i });
  return best
}

// ---- paths ----
// RX RZ RR: raw corners and the distance to each. X Z R: the rounded line;
// U V: its direction after each point; S: speed allowed there.
// back: the car is off its line (a knock, a new start): it drives from where it
// stands, front axle at (back.x, back.z), and turns round first if need be.
function path(c, a, t, lane, back) {
  prepare();
  drop(c);
  const P = c.path = {legs: [], RX: [], RZ: [], RR: [], X: [], Z: [], R: [], U: [], V: [], S: [], i: 0, last: 0, gates: [], stops: [], h: c.heavy ? 6.4 : 4.2, end: false};
  c.lane = min(lane, a.off.length - 1); c.r = 12; c.rounds = 0;
  const off = a.off[c.lane], at = q => [a.x + a.u * q - a.v * off, a.z + a.v * q + a.u * off];
  let from = 12 - t;
  if (!back) { const [x, z] = at(t); corner(P, x - a.u * 12, z - a.v * 12); if (a.len - t < .3) corner(P, x, z) }
  else {
    const {x, z} = back, f = sin(c.a), g = -cos(c.a), [lx, lz] = at(t), k = (lx - x) * -g + (lz - z) * f < 0 ? -1 : 1;
    corner(P, x - f * 12, z - g * 12); corner(P, x, z);
    let on = t + 7;
    if (f * a.u + g * a.v < 0) { corner(P, x + f * 3.2 - g * k * 1.2, z + g * 3.2 + f * k * 1.2); corner(P, x + f * 2.6 - g * k * 5, z + g * 2.6 + f * k * 5); on = t + 4 }
    on = min(on, a.len * .97); from = corner(P, ...at(on)) - on
  }
  P.legs.push({a, off, from, r0: 0, r1: Infinity, turn: 0});
  marks(c, P.legs[0]);
  extend(c, 40);
  return P
}
function corner(P, x, z) {
  const n = P.RX.length;
  if (n) {
    const d = hypot(x - P.RX[n - 1], z - P.RZ[n - 1]);
    if (d < .2) return P.RR[n - 1];
    P.RR.push(P.RR[n - 1] + d)
  } else P.RR.push(0);
  P.RX.push(x); P.RZ.push(z);
  return P.RR.at(-1)
}
// Lights, crossings and bus stops along a leg (from: where its street begins).
function marks(c, leg) {
  const {a, from} = leg, {s} = a, at = t => from + (a.dir > 0 ? t : s.d - t), after = c.path.gates.at(-1);
  for (const g of signalsAt.get(s) || []) {
    const r = at(g.t);
    // Coming out of a junction the light behind it is for the other way.
    if (r > c.r && !(after && r - after.out < 17 && r > after.in)) c.path.stops.push({r: r - 3.3, light: g})
  }
  for (const q of zebrasAt.get(s) || []) if (at(q.t) > c.r) c.path.stops.push({r: at(q.t) - 3.2, zebra: q});
  if (c.bus) for (const b of stopsAt.get(s) || []) if (b.dir === a.dir && at(b.t) > c.r + 20) c.path.stops.push({r: at(b.t) + 4, bus: true});
  c.path.stops.sort((p, q) => p.r - q.r)
}
function addLeg(c) {
  const P = c.path, L = P.legs.at(-1), a = L.a, rn = P.RX.length - 1, x0 = P.RX[rn], z0 = P.RZ[rn];
  const Nx = a.x + a.u * a.len, Nz = a.z + a.v * a.len, ex = Nx - a.v * L.off, ez = Nz + a.u * L.off;
  const pick = choose(c, a);
  let n, turn, r;
  if (!pick) {
    // Nothing but the way back, and only where it runs both ways.
    if (a.one) { L.r1 = corner(P, ex - a.u * 2, ez - a.v * 2); P.end = true; round(c, P.RR.at(-1)); return }
    n = arc(a.s, -a.dir); turn = -Math.PI;
    const w = min(a.W / 2 + .4, 4.6), q = min(a.len * .8, 9), put = (b, o) => corner(P, Nx - a.u * b - a.v * o, Nz - a.v * b + a.u * o);
    if ((Nx - a.u * q - a.v * L.off - x0) * a.u + (Nz - a.v * q + a.u * L.off - z0) * a.v > .5) put(q, L.off);
    put(q * .55, w); r = put(q * .15, w * .6); put(q * .15, -w * .6); put(q * .55, -w);
    c.lane = 0;
    const back = put(q, -n.off[0]);
    P.legs.push({a: n, off: n.off[0], from: back - q, r0: r, r1: Infinity, turn});
    L.r1 = r;
    return
  }
  [n, turn] = pick;
  c.lane = pickLane(n, turn, L.off);
  c.rounds = n.ring ? c.rounds + n.len : 0;
  const off = n.off[c.lane], qx = Nx - n.v * off, qz = Nz + n.u * off, cross = a.u * n.v - a.v * n.u;
  const left = (ex - x0) * a.u + (ez - z0) * a.v;
  let t = 0, u = 0;
  if (abs(cross) > .12 && abs(turn) < 2.7) {
    // Where the two lanes meet, unless that is beyond either street.
    const dx = qx - ex, dz = qz - ez;
    t = (dx * n.v - dz * n.u) / cross; u = (dx * a.v - dz * a.u) / cross;
    t = max(-max(0, left) * .85, min(9, t)); u = max(-9, min(n.len * .85, u));
    const ax = ex + a.u * t, az = ez + a.v * t, bx = qx + n.u * u, bz = qz + n.v * u;
    if (hypot(ax - bx, az - bz) < .6) r = corner(P, (ax + bx) / 2, (az + bz) / 2);
    else { r = corner(P, ax, az); if ((bx - ax) * (a.u + n.u) + (bz - az) * (a.v + n.v) > 0) corner(P, bx, bz) }
  } else {
    const shift = hypot(qx - ex, qz - ez), k = shift < .35 ? 0 : min(shift * 2.6, 14);
    if (!k) r = corner(P, (ex + qx) / 2, (ez + qz) / 2);
    else {
      t = -max(0, min(left * .8, k)); u = min(n.len * .8, k);
      r = corner(P, ex + a.u * t, ez + a.v * t); corner(P, qx + n.u * u, qz + n.v * u)
    }
  }
  const rb = P.RR.at(-1), enter = r - t, leave = rb - u;
  const C = cluster(a.to);
  if (C) {
    const G = P.gates.at(-1), i = enter - inset(a.to, a, -1), o = leave + inset(a.to, n, 1);
    if (G && G.C === C && i < G.out + 6 && !G.granted) { G.out = max(G.out, o); G.b = n; G.pts = null; G.turn += turn }
    else {
      const g = {C, c, a, b: n, in: max(i, G ? G.out + .1 : 0), out: 0, lane: L.off, turn, granted: false, asked: 0, pts: null, met: new Map()};
      g.out = max(o, g.in + 1);
      P.gates.push(g); C.gates.push(g)
    }
  }
  L.r1 = r;
  const leg = {a: n, off, from: leave, r0: rb, r1: Infinity, turn};
  P.legs.push(leg);
  marks(c, leg)
}

// Position on the raw line, looking from corner i on.
let ri = 0;
function rawAt(P, r, out) {
  const {RX, RZ, RR} = P, n = RR.length;
  if (ri > n - 2) ri = max(0, n - 2);
  while (ri > 0 && RR[ri] > r) ri--;
  while (ri < n - 2 && RR[ri + 1] < r) ri++;
  const k = (r - RR[ri]) / (RR[ri + 1] - RR[ri]);
  out[0] += RX[ri] + (RX[ri + 1] - RX[ri]) * k; out[1] += RZ[ri] + (RZ[ri + 1] - RZ[ri]) * k
}
const sum = [0, 0];
function point(c, r) {
  const P = c.path, h = P.h;
  sum[0] = sum[1] = 0;
  for (let k = -2; k <= 2; k++) rawAt(P, r + h * .4 * k, sum);
  const x = sum[0] / 5, z = sum[1] / 5, n = P.X.length;
  if (n) {
    const dx = x - P.X[n - 1], dz = z - P.Z[n - 1], d = hypot(dx, dz);
    if (d < .12) return;
    P.U[n - 1] = dx / d; P.V[n - 1] = dz / d
  }
  let leg = P.legs[0];
  for (const l of P.legs) if (l.r0 <= r) leg = l;
  P.X.push(x); P.Z.push(z); P.R.push(r); P.U.push(P.U[n - 1] ?? leg.a.u); P.V.push(P.V[n - 1] ?? leg.a.v);
  let v = leg.a.speed * c.pace;
  if (n > 1) {
    // Comfortable in the bend just passed.
    const cross = abs(P.U[n - 2] * P.V[n - 1] - P.V[n - 2] * P.U[n - 1]), back = P.U[n - 2] * P.U[n - 1] + P.V[n - 2] * P.V[n - 1];
    const bend = atan2(cross, back), l = (P.R[n] - P.R[n - 2]) / 2;
    const top = Math.sqrt((c.heavy ? 1.5 : 2.5) * max(1.5, l) / max(bend, .0008));
    P.S[n - 1] = min(P.S[n - 1], max(c.heavy ? 1.8 : 2.4, top))
  }
  P.S.push(v)
}
// Round off everything up to distance r.
function round(c, r) {
  const P = c.path, {RR, RX, RZ} = P, h = P.h, want = [], start = P.last;
  if (r <= start) return;
  for (let i = 1; i < RR.length - 1; i++) {
    if (RR[i] < start - h || RR[i] > r + h) continue;
    const ax = RX[i] - RX[i - 1], az = RZ[i] - RZ[i - 1], bx = RX[i + 1] - RX[i], bz = RZ[i + 1] - RZ[i];
    if (abs(ax * bz - az * bx) < .025 * abs(ax * bx + az * bz) && ax * bx + az * bz > 0) continue;
    for (let k = -4; k <= 4; k++) { const q = RR[i] + h * k / 4; if (q > start && q < r) want.push(q) }
  }
  want.push(r);
  want.sort((a, b) => a - b);
  if (!P.X.length) want.unshift(start);
  let last = -9;
  for (const q of want) if (q - last > .45 || q === r) { point(c, q); last = q }
  P.last = r;
  // Brake in time for whatever comes.
  const b = c.heavy ? 1.3 : 1.9;
  for (let i = P.S.length - 2; i >= P.i; i--) {
    const v = Math.sqrt(P.S[i + 1] ** 2 + 2 * b * (P.R[i + 1] - P.R[i]));
    if (v < P.S[i]) P.S[i] = v
  }
}
// Have at least `far` metres of road ahead.
function extend(c, far) {
  const P = c.path;
  for (let n = 0; n < 60 && !P.end && P.last - c.r < far; n++) {
    addLeg(c);
    if (P.end) break;
    const r = P.RR.at(-1) - P.h;
    if (r > P.last) round(c, r)
  }
  if (P.i > 50) {
    const k = P.i - 12;
    for (const l of [P.X, P.Z, P.R, P.U, P.V, P.S]) l.splice(0, k);
    P.i -= k;
    let q = 0; while (P.RR[q + 1] < P.R[0] - P.h * 2) q++;
    if (q) for (const l of [P.RX, P.RZ, P.RR]) l.splice(0, q)
  }
  while (P.legs.length > 1 && P.legs[1].r0 < c.r - 26) P.legs.shift()
}
function drop(c) {
  if (!c.path) return;
  for (const g of c.path.gates) remove(g);
  c.path = null
}
function remove(g) { const i = g.C.gates.indexOf(g); if (i >= 0) g.C.gates.splice(i, 1) }
const legAt = (P, r) => { let leg = P.legs[0]; for (const l of P.legs) if (l.r0 <= r) leg = l; return leg };

// ---- who goes first ----
function line(g) {
  if (g.pts) return g.pts;
  const P = g.c.path, out = [];
  if (P.last < g.out + 1 && !P.end) return null;
  for (let i = 0; i < P.R.length - 1; i++) {
    if (P.R[i + 1] < g.in || P.R[i] > g.out) continue;
    const d = P.R[i + 1] - P.R[i], a = max(P.R[i], g.in), b = min(P.R[i + 1], g.out), n = max(1, Math.ceil((b - a) / 1.6));
    for (let k = 0; k < n; k++) { const r = a + (b - a) * k / n, q = (r - P.R[i]) / d; out.push(P.X[i] + (P.X[i + 1] - P.X[i]) * q, P.Z[i] + (P.Z[i + 1] - P.Z[i]) * q, r) }
  }
  return g.pts = out
}
// The last distance along each way at which the two touch, or null.
function meeting(g, o) {
  const known = g.met.get(o);
  if (known !== undefined) return known;
  if (g.a === o.a && g.lane === o.lane) return null;
  const A = line(g), B = line(o);
  if (!A || !B) return null;
  const reach = (g.c.half + o.c.half + .4) ** 2;
  let mine = 0, his = 0, first = 0;
  for (let i = 0; i < A.length; i += 3) for (let k = 0; k < B.length; k += 3)
    if ((A[i] - B[k]) ** 2 + (A[i + 1] - B[k + 1]) ** 2 < reach) { first ||= A[i + 2]; mine = max(mine, A[i + 2]); his = max(his, B[k + 2]) }
  const m = mine ? {mine, his, first} : null;
  g.met.set(o, m); o.met.set(g, m && {mine: his, his: mine, first: 0});
  return m
}

export { arc, allowed, path, extend, drop, remove, legAt, line, meeting, flow, lightAt, signals, prepare, wrap, dead, zebrasAt, roadWidth };
