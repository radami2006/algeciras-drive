import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, atan2, floor, hypot, index, junctions, key, max, min, routes, segments, sin } from '../core/network.js';
import { insideRing, insideTown, localObstacle, obstacleCell, solids } from '../core/roam.js';
import { lite } from '../core/graphics.js';
import { nearStructure } from '../core/roadworks.js';
import { add, box, quad } from '../scene/world.js';
import { roadWidth } from '../scene/markings.js';
import { roadGap } from './verge.js';

// Guardrails and concrete medians on conventional stretches of A-7, N-340,
// N-357 and the southern N-350 access. Load after parking.js.
//
// Inputs from other scripts:
//   s.route.highwayRef  'A-7' | 'N-340' | 'N-357' | 'N-350' | undefined
//   nearStructure(x,z,margin)  true inside tunnels, bridges and ramps
//   roadWidth(s)        carriageway including lanes and hard shoulders
// Nothing here runs per frame. The layout is solved once at load time and the
// geometry is emitted through add(), so it is rebuilt only with its 120 m cell.
(() => {
  if (typeof nearStructure !== 'function' || !routes.some(r => r.highwayRef)) {
    console.warn('guardrails.js: needs nearStructure() and route.highwayRef; nothing placed');
    return
  }
  const STEP = 4,            // sample spacing along the road, also the panel length
    EDGE = .5,               // rail back-line distance beyond the road edge
    MIN_RUN = 12,            // shortest barrier worth building
    PIECE = 8,               // spans per add() call (about 32 m)
    PARTNER_MAX = 30,        // search radius for the opposite carriageway
    NARROW_GAP = 3.5,        // edge-to-edge gap below which one concrete median is used
    WIDE_GAP = 14,           // above it the median is left open
    CLEAR_CROSS = 5,         // keep this far from the edge of a crossing road
    CLEAR_PARALLEL = 2;      // ...and this far from a parallel one

  const unnamed = /t[úu]nel|puente|viaducto|glorieta|rotonda/i;
  const refOf = s => {
    const r = s.route;
    return r.ring || unnamed.test(r.name) ? undefined : r.highwayRef
  };
  const sign = v => v < 0 ? -1 : 1;
  const frac = v => v - floor(v);

  // ---- layout -------------------------------------------------------------
  function sampleDistance(px, pz, n) {
    const a = max(0, min(n.d, (px - n.x) * n.dx + (pz - n.z) * n.dz));
    return hypot(px - n.x - n.dx * a, pz - n.z - n.dz * a)
  }

  // Opposite carriageway of the same road: antiparallel, alongside, one-way.
  function partner(s, ref, cx, cz) {
    let best = null;
    const k = key(cx, cz, 48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = index.get(k + i * 10000 + j);
      if (!list) continue;
      for (const n of list) {
        if (n.route === s.route || !n.route.oneWay || refOf(n) !== ref ||
            n.dx * s.dx + n.dz * s.dz > -.88) continue;
        const a = (cx - n.x) * n.dx + (cz - n.z) * n.dz;
        if (a < -3 || a > n.d + 3) continue;
        const c = max(0, min(n.d, a)), ex = n.x + n.dx * c - cx, ez = n.z + n.dz * c - cz;
        const dist = hypot(ex, ez);
        if (dist > PARTNER_MAX || best && dist >= best.dist) continue;
        best = { n, dist, e: ex * s.dz - ez * s.dx }
      }
    }
    return best
  }

  // Any other mapped road close enough that a barrier would close it off.
  function roadNear(s, ref, px, pz) {
    const k = key(px, pz, 48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = index.get(k + i * 10000 + j);
      if (!list) continue;
      for (const n of list) {
        if (n === s || n.route === s.route || n === s.before || n === s.after) continue;
        const along = n.dx * s.dx + n.dz * s.dz;
        if (along < -.88 && n.route.oneWay && refOf(n) === ref) continue; // the other carriageway
        const clear = abs(along) < .94 ? CLEAR_CROSS : CLEAR_PARALLEL;
        if (sampleDistance(px, pz, n) < roadWidth(n) / 2 + clear) return true
      }
    }
    return false
  }

  // Ramp mouths and side roads that join exactly at a node of this segment.
  function junctionOpen(s, ref, t) {
    for (const [at, x, z] of [[t * s.d, s.x, s.z], [(1 - t) * s.d, s.X, s.Z]]) {
      if (at > 16) continue;
      const entry = junctions.get(x + ',' + z);
      if (!entry) continue;
      for (const l of entry.links) {
        if (l.route === s.route || l === s.before || l === s.after) continue;
        const along = l.dx * s.dx + l.dz * s.dz;
        if (abs(along) > .88 && refOf(l) === ref) continue;
        return true
      }
    }
    return false
  }

  // Walls, buildings, water and parked vehicles already registered as solids.
  function blockedBySolid(x, z) {
    const list = solids.get(key(x, z, obstacleCell));
    if (!list) return false;
    for (const obj of list) {
      if (x < obj.left || x > obj.right || z < obj.top || z > obj.bottom) continue;
      const p = obj.p;
      if (obj.type === 'limit') continue;
      if (obj.type === 'water' || obj.type === 'building') {
        if (insideRing(x, z, p)) return true;
        if (obj.type === 'water') continue
      }
      const reach = obj.type === 'guardrail' ? 2.2 : 1.7;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const u = p[i] - p[j], v = p[i + 1] - p[j + 1], len = u * u + v * v;
        const t = len ? max(0, min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / len)) : 0;
        if (hypot(x - p[j] - u * t, z - p[j + 1] - v * t) < reach) return true
      }
    }
    return false
  }

  const turn = (a, b) => atan2(a.dx * b.dz - a.dz * b.dx, a.dx * b.dx + a.dz * b.dz);
  // Signed heading change over the 25 m either side of a point.
  function bend(s, t) {
    let angle = 0, d = t * s.d, p = s;
    while (d < 25 && p.before) { angle += turn(p.before, p); d += p.before.d; p = p.before }
    d = (1 - t) * s.d;
    p = s;
    while (d < 25 && p.after) { angle += turn(p, p.after); d += p.after.d; p = p.after }
    return angle
  }

  const NONE = { ok: false };

  function classify(s, ref, t, side) {
    const cx = s.x + (s.X - s.x) * t, cz = s.z + (s.Z - s.z) * t;
    const nx = s.left[0] * (1 - t) + s.right[0] * t, nz = s.left[1] * (1 - t) + s.right[1] * t;
    const m = hypot(nx, nz);
    if (m < .6 || m > 1.7) return NONE;      // hairpin in the mapped geometry
    const half = roadWidth(s) / 2;
    let off = half + EDGE, kind = 'rail', inner = false;
    const pr = s.route.oneWay ? partner(s, ref, cx, cz) : null;
    if (pr && sign(pr.e) === side) {
      const gap = abs(pr.e) - (roadWidth(s) + roadWidth(pr.n)) / 2;
      if (abs(pr.e) < 6.4 || gap >= WIDE_GAP) return NONE;
      inner = true;
      if (gap < NARROW_GAP) {
        // One shared concrete median on the centre line, built by the lower id.
        // Where the map draws both carriageways one over the other there is no
        // room for it: it would stand in the lanes.
        if (abs(pr.e) / 2 < max(3.1, half - .1, roadWidth(pr.n) / 2 - .1) || s.route.id > pr.n.route.id) return NONE;
        kind = 'median';
        off = abs(pr.e) / 2
      }
    }
    const px = cx + side * off * nx, pz = cz + side * off * nz;
    if (!insideTown(px, pz) || elevation(px, pz) < .4 || nearStructure(px, pz, 3.5) ||
        nearStructure(cx, cz, 1.5) || junctionOpen(s, ref, t) || roadNear(s, ref, px, pz) ||
        blockedBySolid(px, pz) || kind === 'rail' && roadGap(px, pz) < .2) return NONE;
    let need = kind === 'median' || inner || ref === 'A-7';
    if (!need) {
      // Conventional roads: protect embankments and the outside of bends only.
      const ox = side * nx / m, oz = side * nz / m;
      need = elevation(px, pz) - elevation(px + ox * 6, pz + oz * 6) > 1.1;
      if (!need) {
        const b = bend(s, t);
        need = abs(b) > .2 && sign(b) === side
      }
    }
    return { ok: true, need, kind, x: px, z: pz, amber: kind === 'median' || s.route.oneWay && side > 0 }
  }

  // Chains of connected parts, in travel order, regardless of the OSM way split.
  const visited = new Set(), chains = [];
  const follow = first => {
    const chain = [];
    for (let s = first; s && !visited.has(s); s = s.after) { visited.add(s); chain.push(s) }
    return chain
  };
  for (const s of segments) if (!visited.has(s) && !s.before) chains.push(follow(s));
  for (const s of segments) if (!visited.has(s)) chains.push(follow(s));

  // ---- collision ----------------------------------------------------------
  // Straight-ish groups of at most 24 m, each a single two-point obstacle.
  function collide(P) {
    let a = 0;
    while (a < P.length - 1) {
      let b = a + 1;
      const u = P[b].x - P[a].x, v = P[b].z - P[a].z, l = hypot(u, v) || 1;
      while (b < P.length - 1) {
        const x = P[b + 1].x - P[b].x, z = P[b + 1].z - P[b].z, d = hypot(x, z) || 1;
        if ((u * x + v * z) / (l * d) < .995 || hypot(P[b + 1].x - P[a].x, P[b + 1].z - P[a].z) > 24) break;
        b++
      }
      localObstacle([P[a].x, P[a].z, P[b].x, P[b].z], 'guardrail');
      a = b
    }
  }

  // ---- rendering ----------------------------------------------------------
  const RAIL = [[.77, .015], [.70, .075], [.575, .01], [.45, .075], [.375, .015]];
  const RAIL_LIGHT = [1.16, .92, .8, 1.02];
  const WALL = [[-.30, 0], [-.30, .10], [-.17, .34], [-.115, .80], [.115, .80], [.17, .34], [.30, .10], [.30, 0]];
  const WALL_LIGHT = [.7, .8, .96, 1.12, .96, .8, .7];

  function draw(P, detail) {
    const pts = P.pts, n = pts.length, level = elevation(P.ax, P.az);
    const gy = [], tx = [], tz = [], k = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)];
      const u = b.x - a.x, v = b.z - a.z, l = hypot(u, v) || 1;
      tx.push(u / l);
      tz.push(v / l);
      gy.push(elevation(pts[i].x, pts[i].z) - level)
    }
    // Barrier ends are bent away from traffic and sink into the ground.
    if (P.tStart) k[0] = 1;
    if (P.tEnd) k[n - 1] = 1;
    // Unit vector across the barrier, pointing towards the road it protects.
    const ax = i => -P.side * tz[i], az = i => P.side * tx[i];
    const wall = P.kind === 'median';
    const light = typeof lite !== 'undefined' && lite;

    if (!detail) {
      // Distant cells: one strip per 12 m, no posts or fittings.
      const keep = [];
      for (let i = 0; i < n; i += 3) keep.push(i);
      if (keep[keep.length - 1] !== n - 1) keep.push(n - 1);
      for (let q = 1; q < keep.length; q++) {
        const i = keep[q - 1], j = keep[q];
        if (wall) {
          const V = (h, o, c) => [pts[c].x + ax(c) * o, gy[c] + h * (1 - .7 * k[c]) + .001, pts[c].z + az(c) * o];
          quad(V(0, -.3, i), V(0, -.3, j), V(.8, -.115, j), V(.8, -.115, i), 0xbdbbb2, .86);
          quad(V(.8, -.115, i), V(.8, -.115, j), V(.8, .115, j), V(.8, .115, i), 0xbdbbb2, 1.12);
          quad(V(.8, .115, i), V(.8, .115, j), V(0, .3, j), V(0, .3, i), 0xbdbbb2, .86)
        } else {
          const V = (h, c) => [pts[c].x + ax(c) * (.05 - .6 * k[c]), gy[c] + h * (1 - .78 * k[c]) + .002, pts[c].z + az(c) * (.05 - .6 * k[c])];
          quad(V(.38, i), V(.38, j), V(.77, j), V(.77, i), 0xa7adaf, 1.02)
        }
      }
      return
    }

    for (let i = 0; i < n - 1; i++) {
      const j = i + 1;
      const tint = .93 + .12 * frac(sin(pts[i].x * 12.9898 + pts[i].z * 78.233) * 43758.5453);
      if (wall) {
        const V = (c, r) => [pts[c].x + ax(c) * WALL[r][0], gy[c] - .04 + WALL[r][1] * (1 - .7 * k[c]) , pts[c].z + az(c) * WALL[r][0]];
        for (let r = 0; r < WALL.length - 1; r++)
          quad(V(i, r), V(j, r), V(j, r + 1), V(i, r + 1), 0xc2c0b7, WALL_LIGHT[r] * tint);
      } else {
        const V = (c, r) => {
          const o = RAIL[r][1] - .6 * k[c];
          return [pts[c].x + ax(c) * o, gy[c] + .002 + RAIL[r][0] * (1 - .78 * k[c]), pts[c].z + az(c) * o]
        };
        for (let r = 0; r < RAIL.length - 1; r++)
          quad(V(i, r), V(j, r), V(j, r + 1), V(i, r + 1), 0xb8bfc1, RAIL_LIGHT[r] * tint)
      }
    }

    for (let i = 0; i < n; i++) {
      const s = 1 - .78 * k[i];
      if (!wall) {
        if (light && i % 2) continue;
        // Steel C-post behind the beam, driven into the verge.
        const o = -.085 - .6 * k[i];
        box(pts[i].x + ax(i) * o, gy[i] - .4, pts[i].z + az(i) * o, .09, .4 + .72 * s, .15, 0x80878a, atan2(tz[i], tx[i]))
      }
      // Reflectors: white on the right-hand side, amber against the median.
      if (light || k[i] || i % 3 !== 1) continue;
      const colour = P.amber ? 0xefae22 : 0xf2f2e8;
      const r = wall ? .16 : .088, h = wall ? .56 : .70;
      for (const sd of wall ? [-1, 1] : [1]) {
        const x = pts[i].x + ax(i) * r * sd, z = pts[i].z + az(i) * r * sd, u = tx[i] * .09, v = tz[i] * .09;
        quad([x - u, gy[i] + h + .07, z - v], [x + u, gy[i] + h + .07, z + v],
          [x + u, gy[i] + h - .02, z + v], [x - u, gy[i] + h - .02, z - v], colour, 1.3)
      }
    }
  }

  // ---- placement ----------------------------------------------------------
  let metres = 0, count = 0;
  function build(run) {
    const P = run.pts;
    collide(P);
    const spans = P.length - 1, pieces = Math.ceil(spans / PIECE), size = Math.ceil(spans / pieces);
    for (let a = 0; a < spans; a += size) {
      const b = min(spans, a + size), pts = P.slice(a, b + 1), mid = pts[pts.length >> 1];
      const piece = {
        pts, side: run.side, kind: run.kind, amber: run.amber,
        tStart: a === 0, tEnd: b === spans, ax: mid.x, az: mid.z
      };
      add(mid.x, mid.z, detail => draw(piece, detail));
      count++
    }
    for (let i = 1; i < P.length; i++) metres += hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)
  }

  let runs = 0;
  for (const chain of chains) {
    if (!chain.some(refOf)) continue;
    for (const side of [-1, 1]) {
      const S = [];
      chain.forEach((s, ci) => {
        const ref = refOf(s);
        if (!ref) { S.push(NONE); return }
        const n = max(1, Math.ceil(s.d / STEP));
        for (let k = ci && S.length ? 1 : 0; k <= n; k++) S.push(classify(s, ref, k / n, side))
      });
      // Bridge short unprotected gaps inside a protected stretch.
      let last = -1;
      for (let i = 0; i < S.length; i++) {
        if (!S[i].ok) { last = -1; continue }
        if (S[i].need) {
          if (last >= 0 && i - last - 1 <= 3 && S[last].kind === S[i].kind)
            for (let j = last + 1; j < i; j++) S[j].need = true;
          last = i
        }
      }
      let cur = null;
      const found = [];
      for (const q of S) {
        if (!q.ok || !q.need) { cur = null; continue }
        if (cur && cur.kind === q.kind) cur.pts.push(q);
        else found.push(cur = { kind: q.kind, side, amber: q.amber, pts: [q] })
      }
      // Build this chain's barriers now so later chains see them as solids
      // and do not stack a second rail beside the first.
      for (const run of found) {
        let length = 0;
        for (let i = 1; i < run.pts.length; i++)
          length += hypot(run.pts[i].x - run.pts[i - 1].x, run.pts[i].z - run.pts[i - 1].z);
        if (length >= MIN_RUN) { runs++; build(run) }
      }
    }
  }

  globalThis.guardrailStats = { runs, pieces: count, metres: Math.round(metres) }
})();
