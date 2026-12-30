import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, bayCoast, buildings, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { floorObstacle, insideBuilding, insideRing, localObstacle, solids, solidLists } from '../core/roam.js';
import { T, add, pavement, scene } from './world.js';
import { block, face, raise, tube } from './monument.js';
import { fix } from './faraway.js';
import { ID, sheet } from './barrios.js';

// Pieces shared by La Línea and Gibraltar: frames, groups that vanish in the
// distance, quays, old walls, flags, lanterns and painted ground.

// The landmark shader shows its colours unconverted: lift them to match the streets.
const lit = c => new T.Color(c).convertLinearToSRGB().getHex();
// Local axes at a point: u along a, v to the right of it, t above the ground.
function frame(x, z, a = 0, y = elevation(x, z)) {
  const c = cos(a), s = sin(a), at = (u, v, t = 0) => [x + u * c - v * s, y + t, z + u * s + v * c];
  return {
    x, y, z, a, at,
    box(u, v, t, w, h, d, k, glow = 0, turn = 0) { const [X, Y, Z] = at(u, v, t); block(X, Y, Z, w, h, d, k, a + turn, glow) },
    tube(u, v, t, r, R, h, k, n = 8, top = k, glow = 0) { const [X, Y, Z] = at(u, v, t); tube(X, Y, Z, r, R, h, k, n, top, glow) },
    face(points, k, glow = 0) { face(points.map(p => at(...p)), k, glow) }
  }
}
// Everything drawn since the last raise() becomes one mesh, shown up to reach metres.
function group(reach, draw) {
  draw();
  const m = raise(), centre = m.geometry.boundingSphere.center;
  if (!m.geometry.attributes.position.count) { scene.remove(m); return null }
  const lod = new T.LOD();
  scene.remove(m);
  lod.position.copy(centre);
  m.position.copy(centre).negate();
  lod.addLevel(m, 0);
  lod.addLevel(new T.Object3D(), reach + m.geometry.boundingSphere.radius);
  lod.layers.enable(1);
  scene.add(lod);
  fix(lod);
  return lod
}
const built = (x, z, r = 0) => insideBuilding(x, z, elevation(x, z) + .5) || r > 0 && [0, 1, 2, 3, 4, 5].some(i => insideBuilding(x + r * cos(i * PI / 3), z + r * sin(i * PI / 3), elevation(x, z) + .5));
const clearOf = (x, z, gap) => { const road = nearest(x, z); return !road || road.dist > max(road.s.w, hub.roadWidth?.(road.s) || 0) / 2 + gap };
// Closest place to a wanted one where something of radius r fits off the road.
function spot(x, z, r = .6, reach = 18, dry = true) {
  for (let q = 0; q <= reach; q += .8) for (let i = 0, n = max(1, floor(q * 3)); i < n; i++) {
    const X = x + q * cos(i * 2 * PI / n), Z = z + q * sin(i * 2 * PI / n);
    if (clearOf(X, Z, r + .35) && !built(X, Z, r + .3) && (!dry || elevation(X, Z) > .3)) return [X, Z]
  }
  return null
}

// ---- buildings drawn by a district ----
// Takes the generic drawing of a footprint away; its obstacle stays, with a
// new height if one is given. Returns the footprint.
const gone = new Set();
const others = hub.building;
hub.building = (h, p, detail, style) => gone.has(p) ? undefined : others(h, p, detail, style);
function replace(x, z, height) {
  const b = buildings.find(([, p]) => Math.abs(p[0] - x) < .8 && Math.abs(p[1] - z) < .8);
  if (!b) { console.warn('No building at', x, z); return null }
  gone.add(b[1]);
  // The far outline leaves it out: the district draws it at any distance.
  b[0] = 3;
  if (height !== undefined) for (const list of solidLists(b[1])) for (const o of list) if (o.p === b[1]) { o.rise = height; o.roof = undefined }
  return b[1]
}
const ringOf = p => { const q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); return q };
const windingOf = q => { let s = 0; for (let i = 0; i < q.length; i++) { const [x, z] = q[i], [X, Z] = q[(i + 1) % q.length]; s += x * Z - X * z } return s < 0 ? -1 : 1 };
// Walls and flat top of a ring between two heights; grow pushes it outwards.
function prism(q, y, Y, wall, top = wall, grow = 0) {
  const n = q.length, w = windingOf(q), out = q.map((p, i) => {
    if (!grow) return p;
    const A = q[(i + n - 1) % n], B = q[(i + 1) % n], a = hypot(p[0] - A[0], p[1] - A[1]) || 1, b = hypot(B[0] - p[0], B[1] - p[1]) || 1;
    const nx = ((p[1] - A[1]) / a + (B[1] - p[1]) / b) * w, nz = -((p[0] - A[0]) / a + (B[0] - p[0]) / b) * w, l = max(.5, (nx * nx + nz * nz) / 2);
    return [p[0] + nx * grow / l, p[1] + nz * grow / l]
  });
  for (let i = 0; i < n; i++) { const [x, z] = out[i], [X, Z] = out[(i + 1) % n]; face([[x, y, z], [X, y, Z], [X, Y, Z], [x, Y, z]], wall) }
  if (top !== null) for (const f of T.ShapeUtils.triangulateShape(out.map(p => new T.Vector2(...p)), [])) face(f.map(i => [out[i][0], Y, out[i][1]]), top);
  return out
}
// Edges of a ring as { x, z, u, v, nx, nz, d }, with the normal outwards.
const edgesOf = q => { const w = windingOf(q); return q.map(([x, z], i) => { const [X, Z] = q[(i + 1) % q.length], d = hypot(X - x, Z - z) || 1, u = (X - x) / d, v = (Z - z) / d; return { x, z, X, Z, u, v, nx: v * w, nz: -u * w, d } }) };
// Flat panel on an edge: from t to T along it, y to Y, standing out by r.
const pane = (e, t, T, y, Y, k, r = .05, glow = 0) => { const p = (s, h) => [e.x + e.u * s + e.nx * r, h, e.z + e.v * s + e.nz * r]; face([p(t, y), p(T, y), p(T, Y), p(t, Y)], k, glow) };
// The same with a round head.
function arch(e, t, w, y, Y, k, r = .05, glow = 0) {
  const p = (s, h) => [e.x + e.u * s + e.nx * r, h, e.z + e.v * s + e.nz * r], q = [p(t - w / 2, y), p(t + w / 2, y)];
  for (let i = 0; i <= 8; i++) q.push(p(t + cos(i * PI / 8) * w / 2, Y - w / 2 + sin(i * PI / 8) * w / 2));
  face(q, k, glow)
}

// Nearest wall to a point that is at least d long: where it is and the angle
// of a board that hangs on it.
function wall(x, z, d = 3, reach = 40) {
  let best = null;
  for (const [, p] of buildings) {
    if (Math.abs(p[0] - x) > 90 || Math.abs(p[1] - z) > 90 || gone.has(p)) continue;
    for (const e of edgesOf(ringOf(p))) {
      if (e.d < d) continue;
      const t = max(d / 2, min(e.d - d / 2, (x - e.x) * e.u + (z - e.z) * e.v)), X = e.x + e.u * t, Z = e.z + e.v * t, q = hypot(X - x, Z - z);
      if (q < (best?.q ?? reach) && !built(X + e.nx * .8, Z + e.nz * .8)) best = { x: X + e.nx * .1, z: Z + e.nz * .1, a: Math.atan2(-e.nx, e.nz), q, nx: e.nx, nz: e.nz }
    }
  }
  return best
}

// ---- quays ----
// The relief has six-metre teeth where the shore is a vertical wall. Along the
// mapped coastline of a harbour: a wall, a coping and a paved strip on top.
function quays(boxes, { reach = 9, out = 3.4, stone = 0xbfb5a2, paving = 0xdcd2c0 } = {}) {
  const inBox = (x, z) => boxes.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  let segments = 0;
  for (const flat of bayCoast) {
    const ring = [];
    for (let i = 0; i < flat.length; i += 2) if (!ring.length || hypot(flat[i] - ring.at(-1)[0], flat[i + 1] - ring.at(-1)[1]) > 2.5) ring.push([flat[i], flat[i + 1]]);
    const n = ring.length;
    let last = null;
    for (let i = 0; i < n; i++) {
      const p = ring[i], A = ring[(i + n - 1) % n], B = ring[(i + 1) % n];
      if (!inBox(p[0], p[1])) { last = null; continue }
      const steps = max(1, Math.round(hypot(B[0] - p[0], B[1] - p[1]) / 14));
      for (let k = 0; k < steps; k++) {
        const x = p[0] + (B[0] - p[0]) * k / steps, z = p[1] + (B[1] - p[1]) * k / steps;
        const from = k ? p : A, d = hypot(B[0] - from[0], B[1] - from[1]) || 1;
        let nx = (B[1] - from[1]) / d, nz = -(B[0] - from[0]) / d;
        const deep = r => elevation(x + nx * r, z + nz * r) + elevation(x + nx * r * 1.7, z + nz * r * 1.7);
        if (deep(8) > deep(-8)) { nx = -nx; nz = -nz }
        const X = x - nx * 7, Z = z - nz * 7, road = nearest(X, Z), top = max(1.25, min(3.4, max(elevation(X, Z), elevation(x - nx * 3, z - nz * 3)) + .07));
        const edgeRoad = nearest(x, z), room = edgeRoad ? edgeRoad.dist - edgeRoad.s.w / 2 - .4 : reach;
        // On a narrow mole the strips of both sides would overlap: stop at the middle.
        let wide = min(reach, max(.6, room));
        while (wide > 1.5 && elevation(x - nx * (wide + 1), z - nz * (wide + 1)) < .2) wide -= 1;
        const row = elevation(x - nx * 5, z - nz * 5) > .3 && deep(9) < .4 ? { x, z, nx, nz, top: road && road.dist < road.s.w / 2 + 2 ? max(1.2, elevation(x - nx * 2, z - nz * 2) + .05) : top, wide } : null;
        if (row && last) {
          const q = (o, r, y) => [o.x + o.nx * r, y, o.z + o.nz * r], P = last, Q = row;
          if (P.nx * Q.nx + P.nz * Q.nz > -.2) {
            face([q(P, out, -2.5), q(Q, out, -2.5), q(Q, out, Q.top), q(P, out, P.top)], stone);
            face([q(P, out, P.top), q(Q, out, Q.top), q(Q, out - .6, Q.top + .02), q(P, out - .6, P.top + .02)], 0xcfc7b6);
            face([q(P, out - .6, P.top), q(Q, out - .6, Q.top), q(Q, -Q.wide, Q.top), q(P, -P.wide, P.top)], paving);
            floorObstacle([q(P, out, 0), q(Q, out, 0), q(Q, -Q.wide, 0), q(P, -P.wide, 0)].flatMap(v => [v[0], v[2]]), (P.top + Q.top) / 2).fill = true;
            if (segments++ % 2 === 0) block(q(Q, out - 1, 0)[0], Q.top, q(Q, out - 1, 0)[2], .4, .5, .4, 0x2b3032)
          }
        }
        last = row
      }
    }
  }
  return segments
}

// ---- masonry of the old fortress ----
// Textured near by, from OpenStreetMap lines; never across a street.
function rampart(line, height, { thick = 1.4, merlons = true, id = ID.rubble, gap = 2.2 } = {}) {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [x, z, X, Z] = line.slice(i, i + 4), d = hypot(X - x, Z - z);
    if (d < 1.2) continue;
    const n = max(1, Math.round(d / 9)), u = (X - x) / d, v = (Z - z) / d;
    for (let k = 0; k < n; k++) {
      const a = d * k / n, b = d * (k + 1) / n, mx = x + u * (a + b) / 2, mz = z + v * (a + b) / 2;
      if ([a, (a + b) / 2, b].some(t => !clearOf(x + u * t, z + v * t, gap) || built(x + u * t, z + v * t) || elevation(x + u * t, z + v * t) < .4)) continue;
      const p = (t, s, h) => [x + u * t - v * s, h, z + v * t + u * s], w = thick / 2, l = b - a, ends = [a, b].map(t => elevation(...p(t, 0, 0).filter((_, q) => q !== 1)) - elevation(mx, mz));
      add(mx, mz, () => {
        const H = ends.map(e => max(e, -3) + height), light = .86 + .2 * (v - u * .6);
        for (const s of [1, -1]) sheet(p(s > 0 ? a : b, w * s, 0), p(s > 0 ? b : a, w * s, 0), p(s > 0 ? b : a, w * s, H[s > 0 ? 1 : 0]), p(s > 0 ? a : b, w * s, H[s > 0 ? 0 : 1]), id, l / 4.6, height / 4.2, 0xffffff, s > 0 ? light : 1.72 - light);
        hub.quad(p(a, w, H[0]), p(b, w, H[1]), p(b, -w, H[1]), p(a, -w, H[0]), 0xc9bb9c, 1.05);
        for (const t of [a, b]) hub.quad(p(t, w, -1), p(t, -w, -1), p(t, -w, H[t === a ? 0 : 1]), p(t, w, H[t === a ? 0 : 1]), 0xb5a585, .8);
        if (!merlons) return;
        const m = max(1, Math.round(l / 3));
        for (let j = 0; j < m; j++) {
          const f = a + l * (j + .12) / m, g = a + l * (j + .72) / m, y = t => H[0] + (H[1] - H[0]) * (t - a) / l;
          for (const s of [w, w - .5]) hub.quad(p(f, s, y(f)), p(g, s, y(g)), p(g, s, y(g) + .9), p(f, s, y(f) + .9), 0xcbbd9f, s === w ? light : .75);
          hub.quad(p(f, w, y(f) + .9), p(g, w, y(g) + .9), p(g, w - .5, y(g) + .9), p(f, w - .5, y(f) + .9), 0xd6c9ae, 1.08);
          for (const t of [f, g]) hub.quad(p(t, w, y(t)), p(t, w - .5, y(t)), p(t, w - .5, y(t) + .9), p(t, w, y(t) + .9), 0xb5a585, .85)
        }
      });
      const o = localObstacle([p(a, w, 0), p(b, w, 0), p(b, -w, 0), p(a, -w, 0)].flatMap(q => [q[0], q[2]]), 'wall', height);
      if (o) o.rise = height
    }
  }
}

// ---- flags, lanterns and the like ----
// kind: 'gibraltar', 'union', 'spain', 'andalucia', 'linea', 'eu'. y: foot of the pole.
function flag(x, z, y, h, kind, a = -.5) {
  tube(x, y, z, .07, .045, h, 0xe4e4de, 6);
  const w = h > 9 ? 3 : 2.1, H = w * .62, Y = y + h - H - .15;
  const p = (u, t, r = 0) => [x + .06 + cos(a) * u * w - sin(a) * (r + .1 * sin(u * 5)), Y + t * H - .1 * u, z + sin(a) * u * w + cos(a) * (r + .1 * sin(u * 5))];
  const bar = (u, U, t, T, k, r = 0) => { for (const s of r ? [r, -r] : [0]) for (let i = 0; i < 3; i++) { const A = u + (U - u) * i / 3, B = u + (U - u) * (i + 1) / 3; face([p(A, t, s), p(B, t, s), p(B, T, s), p(A, T, s)], k) } };
  if (kind === 'gibraltar') {
    bar(0, 1, .34, 1, 0xf4f3ee); bar(0, 1, 0, .34, 0xc8202c);
    for (const [u, T] of [[.27, .74], [.5, .88], [.73, .74]]) bar(u - .1, u + .1, .4, T, 0xc8202c, .02);
    bar(.22, .78, .38, .56, 0xc8202c, .02); bar(.47, .53, .06, .4, 0xe0b23a, .02); bar(.44, .56, .06, .14, 0xe0b23a, .02)
  } else if (kind === 'union') {
    bar(0, 1, 0, 1, 0x1f3a78);
    for (const s of [.015, -.015]) for (const [t, T] of [[0, 1], [1, 0]]) { face([p(0, t - .07, s), p(0, t + .07, s), p(1, T + .07, s), p(1, T - .07, s)], 0xf4f3ee); face([p(0, t - .025, s * 1.6), p(0, t + .025, s * 1.6), p(1, T + .025, s * 1.6), p(1, T - .025, s * 1.6)], 0xc8202c) }
    bar(.4, .6, 0, 1, 0xf4f3ee, .035); bar(0, 1, .34, .66, 0xf4f3ee, .035); bar(.44, .56, 0, 1, 0xc8202c, .05); bar(0, 1, .41, .59, 0xc8202c, .05)
  } else {
    const [A, B, C] = { spain: [0xb8202a, 0xf0b92a, 0xb8202a], andalucia: [0x1f7a45, 0xf4f3ee, 0x1f7a45], linea: [0xc8202c, 0xf4f3ee, 0xc8202c], eu: [0x24469c, 0x24469c, 0x24469c] }[kind];
    bar(0, 1, .74, 1, A); bar(0, 1, .26, .74, B); bar(0, 1, 0, .26, C);
    if (kind === 'eu') for (let i = 0; i < 8; i++) { const u = .5 + .2 * cos(i * PI / 4), t = .5 + .32 * sin(i * PI / 4); bar(u - .025, u + .025, t - .04, t + .04, 0xf0c93a, .02) }
  }
}
function lantern(x, z, h = 3.6, k = 0x1d2325, y = elevation(x, z)) {
  tube(x, y - .2, z, .17, .13, .9, k, 6); tube(x, y + .6, z, .07, .05, h - .6, k, 6);
  tube(x, y + h, z, .13, .22, .5, 0xfff0c4, 6, k, 1); tube(x, y + h + .5, z, .27, .03, .28, k, 6)
}
function bench(x, z, a, k = 0x6b4a2c) {
  const f = frame(x, z, a);
  for (const u of [-.75, .75]) f.box(u, 0, 0, .08, .45, .5, 0x23292b);
  f.box(0, 0, .43, 1.9, .07, .5, k); f.box(0, -.25, .58, 1.9, .4, .06, k)
}

// ---- painted ground ----
// layers: [colour, flat ring or { line, w }]. Mapped zones of the kinds that
// must stay (lawns, aprons, pools) are painted again on top.
function paint(box, layers, keep = true) {
  const shapes = layers.map(([colour, shape, over]) => {
    const line = shape.line || shape, path = new Path2D(), b = [1e9, 1e9, -1e9, -1e9], w = shape.w || 0;
    for (let i = 0; i < line.length; i += 2) { path.lineTo(line[i], line[i + 1]); b[0] = min(b[0], line[i] - w); b[1] = min(b[1], line[i + 1] - w); b[2] = max(b[2], line[i] + w); b[3] = max(b[3], line[i + 1] + w) }
    if (!w) path.closePath();
    return { colour, path, w, b, over, dash: shape.dash }
  });
  const base = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    if (x > box[0] - 120 && x < box[2] && z > box[1] - 120 && z < box[3]) {
      const draw = over => {
        let any = false;
        for (const s of shapes) if (!!s.over === over && s.b[2] > x && s.b[0] < x + 120 && s.b[3] > z && s.b[1] < z + 120) {
          any = true;
          if (s.w) { c.strokeStyle = s.colour; c.lineWidth = s.w; c.lineJoin = 'round'; c.lineCap = 'butt'; c.setLineDash(s.dash || []); c.stroke(s.path); c.setLineDash([]) }
          else { c.fillStyle = s.colour; c.fill(s.path) }
        }
        return any
      };
      if (draw(false) && keep) for (const { path, color } of pavement.get(key(x, z))?.zones || []) if (color !== '#899968') { c.fillStyle = color; c.fill(path) }
      draw(true)
    }
    base(c, x, z, detail)
  }
}

export { arch, bench, built, clearOf, edgesOf, flag, frame, group, insideRing, lantern, lit, paint, pane, prism, quays, rampart, replace, ringOf, spot, wall };
