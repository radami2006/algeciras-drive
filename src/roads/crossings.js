import { abs, floor, hypot, index, junctions, key, max, min, routes, sin } from '../core/network.js';
import { STRAIT, elevation, gridWidth, south, southZ } from '../core/terrain.js';
import { transport } from '../data/transport.js';
import { urbanData } from '../data/urban.js';
import { BRIDGES, FOOTBRIDGES, UNDERPASSES } from './bridgelist.js';
import { deckSection } from './profile.js';

// Bridges the six-metre ground cannot hold: a road that passes over another
// road or a river lay on the same ground as whatever it crosses. Each one of
// bridgelist.js becomes a span of roadworks.js with a profile of its own.
//
// layCrossings() cuts the deck out of its street as a way of its own.
// gradeCrossings() then settles the levels. Where the relief leaves too little
// height, half of what is missing comes from a dip in the road below and half
// from a rise of the deck, both with gentle grades, and the ground is modelled
// to match: an embankment up to each abutment, a flat bed for the road below.
const CLEAR = 5.55;       // metres from the road below to the road above
const REACH = 130;        // how far along each road the ground may change
const APRON = 11;         // deck between the abutment and the open road
const ceil = Math.ceil;

// ---- lines -------------------------------------------------------------
function line(pts) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, s, length: s.at(-1) }
}
function at(L, t) {
  let i = 1;
  while (i < L.s.length - 1 && L.s[i] < t) i++;
  const [a, b] = L.pts[i - 1], [c, d] = L.pts[i], l = L.s[i] - L.s[i - 1] || 1, f = (t - L.s[i - 1]) / l;
  return [a + (c - a) * f, b + (d - b) * f, (c - a) / l, (d - b) / l]
}
function near(L, x, z) {
  let best = { d: Infinity };
  for (let i = 1; i < L.pts.length; i++) {
    const [a, b] = L.pts[i - 1], u = L.pts[i][0] - a, v = L.pts[i][1] - b, q = u * u + v * v;
    if (!q) continue;
    const t = max(0, min(1, ((x - a) * u + (z - b) * v) / q)), dx = x - a - u * t, dz = z - b - v * t, d = hypot(dx, dz);
    if (d < best.d) best = { d, s: L.s[i - 1] + t * (L.s[i] - L.s[i - 1]), side: (dx * v - dz * u) / Math.sqrt(q) }
  }
  return best
}
const id = (x, z) => x + ',' + z;

// The street and what carries on from it at both ends, for `reach` metres.
// owners: which way each stretch belongs to. joints: where others join.
function follow(route, reach) {
  const pts = [[route.parts[0].x, route.parts[0].z], ...route.parts.map(s => [s.X, s.Z])];
  const chain = [{ route, pts, back: false }], used = new Set([route]);
  for (const end of [true, false]) {
    let go = reach;
    while (go > 0) {
      const last = end ? chain.at(-1) : chain[0], p = end ? last.pts.at(-1) : last.pts[0], q = end ? last.pts.at(-2) : last.pts[1];
      const l = hypot(p[0] - q[0], p[1] - q[1]) || 1, u = (p[0] - q[0]) / l, v = (p[1] - q[1]) / l;
      let best = .4, next;
      const links = junctions.get(id(...p))?.links || [];
      for (const s of links) {
        if (used.has(s.route) || s.route.structure || s.route.span) continue;
        const from = s.x === p[0] && s.z === p[1], k = ((s.X - s.x) * u + (s.Z - s.z) * v) / s.d * (from ? 1 : -1);
        const fit = k + (s.route.name === route.name ? .1 : 0) + (s.route.w === route.w ? .05 : 0);
        if (k > (links.length === 2 ? .4 : .8) && fit > best) { best = fit; next = { s, from } }
      }
      if (!next) break;
      const r = next.s.route, list = [[r.parts[0].x, r.parts[0].z], ...r.parts.map(s => [s.X, s.Z])];
      // A loop, or a way entered part-way along.
      const head = next.from ? list[0] : list.at(-1);
      if (head[0] !== p[0] || head[1] !== p[1]) break;
      if (!next.from === end) list.reverse();
      used.add(r);
      if (end) chain.push({ route: r, pts: list, back: !next.from }); else chain.unshift({ route: r, pts: list, back: next.from });
      go -= r.length
    }
  }
  const all = [], owners = [];
  let s = 0;
  for (const c of chain) {
    const from = s;
    c.pts.forEach((p, i) => {
      if (!i) { if (!all.length) all.push(p); return }
      s += hypot(p[0] - all.at(-1)[0], p[1] - all.at(-1)[1]);
      all.push(p)
    });
    owners.push({ route: c.route, from, to: s, back: c.back })
  }
  const L = line(all), joints = [];
  all.forEach((p, i) => { if (junctions.get(id(...p))?.links.some(l => !used.has(l.route))) joints.push(L.s[i]) });
  return Object.assign(L, { owners, joints, used })
}

function halfWidth(route) {
  const size = deckSection(route);
  return { half: size.w / 2 + .62, ...size }
}

// ---- cutting the deck out ------------------------------------------------
const decks = [], origin = r => r.from ?? r.id;
const refs = new Map();
for (const [ref, ids] of Object.entries(transport.refs)) for (const k of ids) refs.set(k, ref);

function layCrossings(reroute, addWay) {
  layUnderpasses(addWay);
  layFootbridges();
  for (const row of BRIDGES) {
    const [hint, a, b, c, d] = row, base = routes[hint];
    if (!base?.parts.length || base.span || transport.spans.some(e => e[0].includes(hint))) { row.why = 'way'; continue }
    // A way already cut by an earlier bridge: take the piece this one is on.
    let route = base, best = Infinity;
    for (const s of index.get(key((a + c) / 2, (b + d) / 2, 48)) || []) {
      if (s.route.span || origin(s.route) !== hint) continue;
      const q = near(line([[s.x, s.z], [s.X, s.Z]]), (a + c) / 2, (b + d) / 2).d;
      if (q < best) { best = q; route = s.route }
    }
    route.highwayRef ??= refs.get(hint);
    const L = follow(route, REACH), p = near(L, a, b), q = near(L, c, d);
    let s0 = min(p.s, q.s), s1 = max(p.s, q.s);
    if (max(p.d, q.d) > 9 || s1 - s0 < 6) { row.why = 'line ' + p.d.toFixed(1) + ' ' + q.d.toFixed(1); continue }
    const size = halfWidth(route), under = [];
    // Every other road below: enough room for its whole width and a verge.
    const seen = new Set();
    for (let t = s0; t <= s1; t += 12) {
      const [x, z] = at(L, t);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of index.get(key(x, z, 48) + i * 10000 + j) || []) seen.add(s)
    }
    const own = new Set(L.pts.map(p => id(...p)));
    for (const s of seen) {
      // Not the ways it runs along, nor a street that joins it.
      if (L.used.has(s.route) || own.has(id(s.x, s.z)) || own.has(id(s.X, s.Z))) continue;
      for (let i = 1; i < L.pts.length; i++) {
        if (L.s[i] < s0 - 6 || L.s[i - 1] > s1 + 6) continue;
        const [x, z] = L.pts[i - 1], u = L.pts[i][0] - x, v = L.pts[i][1] - z, m = s.X - s.x, n = s.Z - s.z, D = u * n - v * m;
        if (!D) continue;
        const t = ((s.x - x) * n - (s.z - z) * m) / D, k = ((s.x - x) * v - (s.z - z) * u) / D;
        if (t < 0 || t > 1 || k < 0 || k > 1) continue;
        const l = hypot(u, v), sine = max(.35, abs(D) / l / s.d), room = (halfWidth(s.route).w / 2 + 5.5 + size.half * Math.sqrt(1 - sine * sine)) / sine;
        under.push({ s: L.s[i - 1] + t * l, x: x + u * t, z: z + v * t, room })
      }
    }
    // The opening widens where the mapped bridge is shorter than that, as far
    // as the next street that joins.
    const lo = max(0, ...L.joints.filter(j => j < (s0 + s1) / 2)), hi = min(L.length, ...L.joints.filter(j => j > (s0 + s1) / 2));
    for (const q of under) { s0 = min(s0, q.s - q.room); s1 = max(s1, q.s + q.room) }
    s0 = max(s0, lo + 5); s1 = min(s1, hi - 5);
    if (s1 - s0 < 9) { row.why = 'joints ' + lo.toFixed() + ' ' + hi.toFixed() + ' ' + p.s.toFixed() + ' ' + q.s.toFixed(); continue }
    const e0 = max(lo + .5, s0 - APRON), e1 = min(hi - .5, s1 + APRON);
    const round = ([x, z]) => [+x.toFixed(1), +z.toFixed(1)];
    const cut = (from, to) => {
      const out = [round(at(L, from))];
      L.pts.forEach((p, i) => { if (L.s[i] > from + .6 && L.s[i] < to - .6) out.push(p) });
      out.push(round(at(L, to)));
      return out
    };
    // An end within a step of a mapped vertex uses that vertex.
    const snap = t => { const k = L.s.findIndex(v => abs(v - t) < .9); return k < 0 ? t : L.s[k] };
    const E0 = snap(e0), E1 = snap(e1), keep = cut(E0, E1);
    L.pts.forEach((p, i) => { if (abs(L.s[i] - E0) < .01) keep[0] = p; if (abs(L.s[i] - E1) < .01) keep[keep.length - 1] = p });
    const mids = [at(L, s0), at(L, s1)].map(round);
    // Every way it runs along keeps what lies outside; the deck gets the rest.
    const ids = [], vertex = v => L.pts[L.s.findIndex(q => abs(q - v) < .01)];
    for (const o of L.owners) {
      if (o.to <= E0 + .01 || o.from >= E1 - .01) continue;
      const before = o.from < E0 - .5 ? cut(o.from, E0) : null, after = o.to > E1 + .5 ? cut(E1, o.to) : null;
      const mid = cut(max(o.from, E0), min(o.to, E1));
      if (before) { before[0] = vertex(o.from); before[before.length - 1] = keep[0]; mid[0] = keep[0] } else mid[0] = o.from <= E0 ? keep[0] : vertex(o.from);
      if (after) { after[0] = keep.at(-1); after[after.length - 1] = vertex(o.to); mid[mid.length - 1] = keep.at(-1) } else mid[mid.length - 1] = o.to >= E1 ? keep.at(-1) : vertex(o.to);
      const flip = l => o.back ? l.slice().reverse() : l;
      const own = (l, first) => {
        if (first) { reroute(o.route, flip(l)); return o.route }
        const r = addWay(o.route, flip(l));
        r.from = origin(o.route);
        r.highwayRef = o.route.highwayRef;
        return r
      };
      if (before) own(before, true);
      if (after) own(after, !before);
      const r = own(mid, !before && !after);
      r.span = true;
      ids.push(r.id)
    }
    const D = line(keep), m0 = near(D, ...mids[0]).s, m1 = near(D, ...mids[1]).s;
    decks.push({ row, ids, route: routes[ids[0]], ...size, line: D, R: L, from: E0, s0: m0, s1: m1, under, name: route.name || route.highwayRef || 'Puente' })
  }
}

// Each underpass is a tunnel of roadworks.js on a new way between the two
// junctions where the map left its ramps.
function layUnderpasses(addWay) {
  const lines = UNDERPASSES.map(([, , , , xy]) => {
    const pts = [];
    for (let i = 0; i < xy.length; i += 2) pts.push([xy[i], xy[i + 1]]);
    return line(pts)
  });
  UNDERPASSES.forEach((row, k) => {
    const [name, oneWay, start, end, xy] = row, L = lines[k], pts = L.pts;
    // Side by side with the other carriageway, a wall between the two.
    let half = oneWay ? 4.45 : 4.1;
    lines.forEach((o, i) => { if (i !== k) for (let t = L.s[start] - 40; t < L.s[end] + 40; t += 6) half = min(half, near(o, ...at(L, t)).d / 2 - .06) });
    if (half < 2.4) { row.why = 'narrow ' + half.toFixed(2); return }
    const u = pts[1][0] - pts[0][0], v = pts[1][1] - pts[0][1];
    const turn = l => { const f = (l.X - l.x) * u + (l.Z - l.z) * v; return abs(f) / l.d };
    const from = junctions.get(id(...pts[0]))?.links, to = junctions.get(id(...pts.at(-1)))?.links;
    if (!from?.length || !to?.length) { row.why = 'ends'; return }
    const like = from.toSorted((a, b) => turn(b) - turn(a))[0].route, r = addWay(like, pts);
    r.name = name;
    r.w = oneWay ? 9 : 7;
    for (const s of r.parts) { s.w = r.w; s.name = name }
    urbanData.ways[r.id] = (like.id in urbanData.ways ? urbanData.ways[like.id] & 32 : 0) | (oneWay ? 18 : 2);
    transport.spans.push([[r.id], name, 0, half, 2, start, end, xy])
  })
}

// Stairs, a level walkway and stairs: a track that belongs to no street.
function layFootbridges() {
  FOOTBRIDGES.forEach(([name, top, ...rest], k) => {
    const xy = rest[0], n = xy.length / 2, L = line(Array.from({ length: n }, (_, i) => [xy[i * 2], xy[i * 2 + 1]]));
    const s0 = L.s[1], s1 = L.s[n - 2], lift = s => {
      const end = s < s0 ? 0 : s > s1 ? n - 1 : -1;
      if (end < 0) return top;
      const y = elevation(...L.pts[end]), t = end ? (L.length - s) / (L.length - s1) : s / s0;
      return y + (top - y) * t
    };
    transport.spans.push([['pie' + k], name, 1, 1.25, 1, 1, n - 2, xy, { lift, foot: true }])
  })
}

// ---- levels ---------------------------------------------------------------
// Heights wanted at some points of a row (-99 elsewhere) become ramps that
// climb g more than what is there already, rounded where they meet it.
function climb(row, g) {
  for (let i = 1; i < row.length; i++) row[i].y = max(row[i].y, row[i - 1].y - g * (row[i].s - row[i - 1].s));
  for (let i = row.length - 2; i >= 0; i--) row[i].y = max(row[i].y, row[i + 1].y - g * (row[i + 1].s - row[i].s))
}
const ends = (row, i) => min(1, row.open0 ? 1 : i / 3, row.open1 ? 1 : (row.length - 1 - i) / 3);
function ease(row, g, base) {
  for (const p of row) p.y = max(0, p.y - base(p));
  climb(row, g);
  const lift = row.map(p => p.y), r = 5;
  row.forEach((p, i) => {
    let t = 0, n = 0;
    for (let k = -r; k <= r; k++) if (i + k >= 0 && i + k < row.length) { const w = r + 1 - abs(k); t += lift[i + k] * w; n += w }
    // The road stays where it was at the ends, unless it ends at a junction,
    // which then moves with it.
    p.y = base(p) + t / n * ends(row, i)
  })
}
const level = (row, s) => {
  if (s <= row[0].s) return row[0].y;
  let i = min(row.length - 1, max(1, ceil((s - row[0].s) / (row[1].s - row[0].s))));
  const a = row[i - 1], b = row[i];
  return a.y + (b.y - a.y) * max(0, min(1, (s - a.s) / (b.s - a.s)))
};
// Ground along a line, every 3 m, with its bumps ironed out.
function profile(L, from, to, ground) {
  const n = max(2, ceil((to - from) / 3)), row = [];
  for (let i = 0; i <= n; i++) {
    const s = from + (to - from) * i / n, [x, z, u, v] = at(L, s);
    row.push({ s, x, z, u, v, y: (ground(x, z) * 2 + ground(x - v * 2.5, z + u * 2.5) + ground(x + v * 2.5, z - u * 2.5)) / 4 })
  }
  for (const p of row) p.h = p.y;
  row.open0 = from < 1; row.open1 = to > L.length - 1;
  return row
}

// H: heights in metres of the northern grid, ground(x, z) read from them, and
// put(x, z, y) to settle one node.
function gradeCrossings(ground, put, hot) {
  const beds = new Map(), done = [];
  for (const deck of decks) {
    if (deck.line.pts[0][1] > STRAIT !== !!hot.south) continue;
    const { R, from } = deck, S = t => from + t, o0 = S(deck.s0), o1 = S(deck.s1), last = from + deck.line.length;
    const own = new Set([...R.used].map(origin));
    const row = profile(R, max(0, from - REACH), min(R.length, last + REACH), ground);
    // From one abutment to the other there is no ground to follow.
    const g0 = level(row, o0 - 4), g1 = level(row, o1 + 4);
    for (const p of row) if (p.s > o0 - 4 && p.s < o1 + 4) p.y = g0 + (g1 - g0) * (p.s - o0 + 4) / (o1 - o0 + 8);
    Object.assign(deck, { S, o0, o1, row, lows: [], ends: [from, last] });
    for (const q of deck.under) {
      const { s } = q;
      let low;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const l of index.get(key(q.x, q.z, 48) + i * 10000 + j) || []) {
        const e = near(line([[l.x, l.z], [l.X, l.Z]]), q.x, q.z);
        if (e.d < .6 && !own.has(origin(l.route)) && (!low || l.route.span && !low.span)) low = l.route
      }
      if (!low || low.structure) continue;
      if (transport.spans.some(e => e[0].includes(low.id)) && !low.span) continue;
      deck.lows.push({ ...q, s, route: low })
    }
    done.push(deck)
  }
  const bed = route => {
    let b = [...beds.values()].find(b => b.L.used.has(route));
    if (b) return b;
    const L = follow(route, REACH);
    b = { L, half: halfWidth(route).w / 2, marks: [] };
    beds.set(route, b);
    return b
  };
  // How much is missing at each crossing, and where it comes from.
  const minor = d => d.route.w < 7 && !d.route.highwayRef;
  for (const deck of done) for (const q of deck.lows) {
    if (q.route.span) continue;
    const y = level(deck.row, q.s), g = ground(q.x, q.z);
    const b = bed(q.route), t = near(b.L, q.x, q.z).s;
    // The dip never goes below the reach of the sea, nor deeper than it needs.
    const lack = max(0, g + CLEAR - y), cut = max(0, min(lack * .5, 2.8, g - 1.5));
    b.marks.push({ s: t, y: min(g, y - CLEAR + (lack - cut)), g, lack, room: deck.half + 3 })
  }
  for (const b of beds.values()) {
    if (!b.marks.length) continue;
    const s = b.marks.map(m => m.s), row = profile(b.L, max(0, min(...s) - REACH), min(b.L.length, max(...s) + REACH), ground);
    for (const p of row) p.y = -99;
    for (const m of b.marks) for (const p of row) if (abs(p.s - m.s) <= m.room + 2) p.y = max(p.y, -m.y);
    ease(row, .045, p => -p.h);
    for (const p of row) p.y = min(p.h, -p.y);
    b.row = row
  }
  for (let pass = 0; pass < 2; pass++) for (const deck of done) {
    const { row } = deck;
    if (!pass) {
      // Within reach of the bridge the road loses its steps and its bumps.
      const h = row.map(p => p.y), near = p => max(0, min(1, (95 - max(0, deck.o0 - p.s, p.s - deck.o1)) / 50));
      climb(row, minor(deck) ? .1 : .055);
      const lift = row.map((p, i) => min(3.2, p.y - h[i]) * near(p));
      const y = h.map((v, i) => v + lift[i]);
      row.forEach((p, i) => {
        let t = 0, n = 0;
        for (let k = -5; k <= 5; k++) if (y[i + k] !== undefined) { const w = 6 - abs(k); t += y[i + k] * w; n += w }
        p.base = h[i] + (t / n - h[i]) * near(p) * ends(row, i)
      })
    }
    for (const p of row) p.y = -99;
    for (const q of deck.lows) {
      const other = q.route.span && done.find(d => d.ids.includes(q.route.id));
      if (other && (pass === 0 || done.indexOf(other) > done.indexOf(deck))) continue;
      const below = other ? level(other.row, other.S(near(other.line, q.x, q.z).s)) : level(beds.get(q.route)?.row || bed(q.route).row, near(bed(q.route).L, q.x, q.z).s);
      for (const p of row) if (abs(p.s - q.s) < q.room - 4) p.y = max(p.y, below + CLEAR)
    }
    const want = row.map(p => p.y);
    ease(row, minor(deck) ? .07 : .045, p => p.base);
    // Smoothing shaves the crest: lift the span back, easing out along the ramps.
    let short = 0;
    row.forEach((p, i) => { if (p.s > deck.o0 && p.s < deck.o1) short = max(short, want[i] - p.y) });
    if (short > .02) for (const p of row) { const d = max(0, deck.o0 - p.s, p.s - deck.o1); p.y += short * max(0, 1 - d / 60) }
  }
  // ---- the ground -----------------------------------------------------------
  const nodes = new Map();
  const visit = (row, reach, fn) => {
    const seen = new Set();
    for (const p of row) for (let i = ceil((p.x - reach) / 6); i <= (p.x + reach) / 6; i++) for (let j = ceil((p.z - reach) / 6); j <= (p.z + reach) / 6; j++) {
      const k = i * 100000 + j;
      if (seen.has(k)) continue;
      seen.add(k);
      fn(i * 6, j * 6, k)
    }
  };
  // rank: 3 bed of a road below, 2 road above, 1 slopes, which only fill in.
  const claim = (k, x, z, y, rank, d, soft = rank === 1) => {
    const o = nodes.get(k);
    if (o && (o.rank > rank || o.rank === rank && o.d <= d)) return;
    nodes.set(k, { x, z, y, rank, d, soft })
  };
  for (const b of beds.values()) if (b.row) {
    visit(b.row, b.half + 16, (x, z, k) => {
      const e = near(b.L, x, z);
      if (e.s <= b.row[0].s && !b.row.open0 || e.s >= b.row.at(-1).s && !b.row.open1) return;
      const y = level(b.row, e.s), h = level(b.row.map(p => ({ s: p.s, y: p.h })), e.s), under = b.marks.some(m => abs(m.s - e.s) < m.room + 12);
      if (h - y < .06 && !under) return;
      if (e.d <= b.half + 5) claim(k, x, z, y, 3, e.d, !under);
      else if (e.d < b.half + 16) { const g = ground(x, z), top = y + (e.d - b.half - 5) * .55 + .3; if (g > top) claim(k, x, z, top, 1, e.d) }
    })
  }
  for (const deck of done) {
    const { R, row, o0, o1, half, ends } = deck, h0 = row.map(p => ({ s: p.s, y: p.h }));
    visit(row, half + 22, (x, z, k) => {
      const e = near(R, x, z);
      if (e.s <= row[0].s && !row.open0 || e.s >= row.at(-1).s && !row.open1) return;
      const y = level(row, e.s), h = level(h0, e.s), g = ground(x, z), inside = e.s > o0 - 1 && e.s < o1 + 1;
      if (inside) {
        // Under the span nothing may come near the deck, and a river runs through.
        if (e.d > half + 7) return;
        const wet = [18, 26, 36].some(r => { const [a, b, u, v] = at(R, e.s); return [r, -r].some(o => ground(a - v * o, b + u * o) < .1) });
        const slope = min(e.s - o0, o1 - e.s) * .75 + 1.2;
        const top = wet && slope > 3 ? -1 : y - max(1.5, min(slope, 2.6));
        if (g > top || nodes.get(k)?.rank === 1) claim(k, x, z, min(g, top), 2, e.d);
        return
      }
      const apron = e.s > ends[0] - 9 && e.s < ends[1] + 9;
      if (abs(y - h) < .06 && !apron) return;
      if (e.d <= half + 2.5) claim(k, x, z, y, 2, e.d, !apron);
      else if (y > h + .06) {
        const side = y - (e.d - half - 2.5) * .62;
        if (side > g) claim(k, x, z, side, 1, e.d)
      }
    })
  }
  for (const [, n] of nodes) put(n.x, n.z, n.y, n.soft);
  for (const deck of done) for (const s of [deck.o0 - 25, deck.o1 + 25]) { const [x, z] = at(deck.R, max(0, min(deck.R.length, s))); hot(x, z) }
  // Two carriageways that touch share their deck: no parapet between them.
  for (const deck of done) for (const o of done) {
    if (o === deck) continue;
    const mid = (deck.s0 + deck.s1) / 2, [x, z] = at(deck.line, mid), e = near(o.line, x, z);
    if (e.d > deck.half + o.half + .4 || e.s < 1 || e.s > o.line.length - 1) continue;
    const [X, Z] = at(o.line, e.s), [, , u, v] = at(deck.line, mid), [, , m, n] = at(o.line, e.s);
    if (abs(u * m + v * n) > .9) { deck.open = (X - x) * v - (Z - z) * u > 0 ? 1 : -1; deck.inner = min(deck.half, e.d / 2) }
  }
  for (const deck of done) {
    const { S, row, line: D, half, lanes, name, s0, s1 } = deck, xy = [];
    // The abutments become vertices of the span.
    const cuts = [...D.s.map((s, i) => [s, ...D.pts[i]])];
    for (const s of [s0, s1]) if (!cuts.some(c => abs(c[0] - s) < .3)) { const [x, z] = at(D, s); cuts.push([s, x, z]) }
    cuts.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of cuts) xy.push(x, z);
    const find = s => cuts.findIndex(c => abs(c[0] - s) < .31);
    // The old bridge of Puente Mayorga climbs to the crown of its arch.
    const crown = name === 'Puente Romano' ? 2.3 : 0;
    deck.lift = crown ? s => level(row, S(s)) + crown * sin(Math.PI * max(0, min(1, (s - s0) / (s1 - s0)))) ** 2 : s => level(row, S(s));
    transport.spans.push([deck.ids, name, 1, half, lanes, find(s0), find(s1), xy, { lift: deck.lift, open: deck.open, inner: deck.inner, under: deck.lows.map(q => [q.x, q.z]) }])
  }
}

// Tangier's grid is separate. Nothing else has settled it at this point.
function gradeSouth() {
  if (!south) return;
  const H = Float64Array.from(south, y => y * .05), node = (i, j) => i + j * gridWidth;
  const ground = (x, z) => {
    const u = (x + 10560) / 6, v = (z - southZ) / 6, i = floor(u), j = floor(v), a = u - i, b = v - j, k = node(i, j);
    return a + b <= 1 ? H[k] * (1 - a - b) + H[k + 1] * a + H[k + gridWidth] * b :
      H[k + 1] * (1 - b) + H[k + gridWidth] * (1 - a) + H[k + gridWidth + 1] * (a + b - 1)
  };
  const hot = () => {};
  hot.south = true;
  gradeCrossings(ground, (x, z, y) => {
    const k = node((x + 10560) / 6, (z - southZ) / 6);
    H[k] = y;
    south[k] = Math.round(y * 20)
  }, hot)
}

export { decks, gradeSouth, layCrossings, gradeCrossings, line, at, near, follow }
