import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { buildings, floor, hypot, key } from '../core/network.js';
import { insideRing, localObstacle, solids } from '../core/roam.js';
import { lite } from '../core/graphics.js';
import { T, add, cells, mesh, pavement, quad, scene, tri } from '../scene/world.js';
import { cityOutline } from '../scene/panorama.js';
import { atm, atmGLSL } from '../scene/skystate.js';
import { yardFinish } from './puertovivo.js';

// Tools shared by the modules of Tangier: walls found by a ray, objects in
// absolute heights that stream with their cell, and one sheet of painted
// panels for signs, rugs, tiles and posters.
const near = buildings.filter(([, p]) => p[1] > 10200);

// ---- walls ----
const edges = new Map(), SIDE = 12;
// The squares a side crosses.
function squares(p, i, visit) {
  const j = (i + 2) % p.length, u = p[j] - p[i], v = p[j + 1] - p[i + 1], d = hypot(u, v);
  if (d < .3) return;
  const n = Math.ceil(d / SIDE * 2);
  let last;
  for (let k = 0; k <= n; k++) {
    const id = key(p[i] + u * k / n, p[i + 1] + v * k / n, SIDE);
    if (id !== last) visit(last = id)
  }
}
const trace = ([h, p, style]) => { for (let i = 0; i < p.length; i += 2) {
  const j = (i + 2) % p.length, e = { x: p[i], z: p[i + 1], u: p[j] - p[i], v: p[j + 1] - p[i + 1], p, h, style };
  squares(p, i, id => { if (!edges.has(id)) edges.set(id, []); edges.get(id).push(e) })
} };
near.forEach(trace);
// Footprints that a landmark or a square takes the place of. The houses that
// fill the medina in the map data also stood on its squares.
const cleared = hub.cleared = new Set();
// The corners of the far volumes by square metre of their anchor.
const anchored = new Map(), metre = (x, z) => x * 100000 + z;
{
  const a = cityOutline.geometry.attributes.anchor.array;
  for (let i = 0; i < a.length; i += 4) if (a[i + 1] > 10000) { const k = metre(floor(a[i]), floor(a[i + 1])); if (!anchored.has(k)) anchored.set(k, []); anchored.get(k).push(i) }
}
function clear(test, keepSolid = false, sink = true) {
  const out = near.filter(([h, p, style]) => {
    let x = 0, z = 0;
    for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length }
    return Array.isArray(test) ? insideRing(x, z, test) : test(x, z, p, h, style)
  });
  const anchors = cityOutline.geometry.attributes.anchor.array, tops = cityOutline.geometry.attributes.position.array;
  for (const b of out) {
    const p = b[1];
    cleared.add(p);
    near.splice(near.indexOf(b), 1);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]) }
    if (!keepSolid) {
      for (let i = floor((x0 - 3) / 20); i <= floor((x1 + 3) / 20); i++) for (let j = floor((z0 - 3) / 20); j <= floor((z1 + 3) / 20); j++) {
        const k = i * 10000 + j, list = solids.get(k);
        if (list) solids.set(k, list.filter(o => o.p !== p))
      }
      for (let i = 0; i < p.length; i += 2) squares(p, i, id => { const list = edges.get(id); if (list?.some(e => e.p === p)) edges.set(id, list.filter(e => e.p !== p)) });
      for (let i = floor((x0 - 9) / 120); i <= floor((x1 + 9) / 120); i++) for (let j = floor((z0 - 9) / 120); j <= floor((z1 + 9) / 120); j++) {
        const tile = pavement.get(i * 10000 + j), k = tile ? tile.shadows.indexOf(p) : -1;
        if (k >= 0) tile.shadows.splice(k, 1)
      }
    }
    if (sink) for (let X = floor(p[0] - .06); X <= floor(p[0] + .06); X++) for (let Z = floor(p[1] - .06); Z <= floor(p[1] + .06); Z++) for (const i of anchored.get(metre(X, Z)) || []) if (Math.abs(anchors[i] - p[0]) < .06 && Math.abs(anchors[i + 1] - p[1]) < .06) tops[i / 4 * 3 + 1] = -60
  }
  cityOutline.geometry.attributes.position.needsUpdate = true;
  return out
}
const build = hub.building;
hub.building = (h, p, detail, style) => { if (!cleared.has(p)) build(h, p, detail, style) };
// Far volumes of the city are white here, not of Spanish brick.
for (let i = 0, a = cityOutline.geometry.attributes.anchor.array; i < a.length; i += 4) if (a[i + 1] > 10200) a[i + 2] *= .66;

// ---- ways cut through houses ----
// Part of a ring on one side of the line through (x, z) with normal (a, b).
function cut(ring, x, z, a, b) {
  const out = [];
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length, X = ring[i], Z = ring[i + 1], d = (X - x) * a + (Z - z) * b, e = (ring[j] - x) * a + (ring[j + 1] - z) * b;
    if (d >= 0) out.push(X, Z);
    if (d * e < 0) { const t = d / (d - e); out.push(X + (ring[j] - X) * t, Z + (ring[j + 1] - Z) * t) }
  }
  return out
}
const areaOf = p => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1] } return s / 2 };
// Each way: p its line, half its half width, cover whether the upper floors go
// on over it. The houses it crosses give place to what is left of them. Returns
// the mouths of the covered stretches: middle, direction and half width.
function carve(ways) {
  const hits = new Map(), mouths = [], CEIL = 3.5;
  let X0 = Infinity, Z0 = Infinity, X1 = -Infinity, Z1 = -Infinity;
  for (const { p } of ways) for (let i = 0; i < p.length; i += 2) { X0 = Math.min(X0, p[i]); X1 = Math.max(X1, p[i]); Z0 = Math.min(Z0, p[i + 1]); Z1 = Math.max(Z1, p[i + 1]) }
  const local = near.filter(([, p]) => p[0] > X0 - 90 && p[0] < X1 + 90 && p[1] > Z0 - 90 && p[1] < Z1 + 90);
  for (const { p, half, cover } of ways) for (let i = 2; i < p.length; i += 2) {
    const l = hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), u = (p[i] - p[i - 2]) / l, v = (p[i + 1] - p[i - 1]) / l, q = half * .5;
    const way = { x: p[i - 2] - u * q, z: p[i - 1] - v * q, l: l + 2 * q, u, v, half, cover }, x0 = Math.min(p[i], p[i - 2]) - 40, x1 = Math.max(p[i], p[i - 2]) + 40, z0 = Math.min(p[i + 1], p[i - 1]) - 40, z1 = Math.max(p[i + 1], p[i - 1]) + 40;
    for (const b of local) {
      const r = b[1];
      if (r[0] < x0 - 60 || r[0] > x1 + 60 || r[1] < z0 - 60 || r[1] > z1 + 60) continue;
      if (!hits.has(b)) hits.set(b, []);
      hits.get(b).push(way)
    }
  }
  const done = [];
  for (const [b, list] of hits) {
    const [, p] = b, h = b[0], tops = [];
    let left = [p], cutAny = false;
    // Open ways first: they leave nothing above.
    for (const w of list.sort((a, c) => a.cover - c.cover)) {
      const next = [], sides = [[w.x - w.v * w.half, w.z + w.u * w.half, -w.v, w.u], [w.x + w.v * w.half, w.z - w.u * w.half, w.v, -w.u], [w.x, w.z, -w.u, -w.v], [w.x + w.u * w.l, w.z + w.v * w.l, w.u, w.v]];
      for (const ring of left) {
        let rest = ring;
        const parts = [];
        for (const [x, z, a, c] of sides) {
          const o = cut(rest, x, z, a, c);
          rest = cut(rest, x, z, -a, -c);
          if (o.length > 5 && Math.abs(areaOf(o)) > .02) parts.push(o);
          if (rest.length < 6) break
        }
        if (rest.length < 6 || Math.abs(areaOf(rest)) < .25) { next.push(ring); continue }
        cutAny = true;
        next.push(...parts);
        if (w.cover && h > 5) tops.push([rest, w])
      }
      left = next
    }
    if (cutAny) done.push([b, left, tops])
  }
  const gone = new Set(done.map(d => d[0][1]));
  clear((x, z, q) => gone.has(q), false, false);
  for (const [[h, , style], left] of done) {
    for (const q of left) {
      // Slivers that no house would have are left out.
      let round = 0;
      for (let i = 0; i < q.length; i += 2) round += hypot(q[(i + 2) % q.length] - q[i], q[(i + 3) % q.length] - q[i + 1]);
      const area = Math.abs(areaOf(q));
      if (area < 5 || area / round < .45) continue;
      const item = [h, q, style];
      buildings.push(item); near.push(item); trace(item);
      localObstacle(q, 'building', h);
      add(q[0], q[1], detail => hub.building(h, q, detail, style))
    }
  }
  for (const [[h, p], , tops] of done) {
    const base = elevation(p[0], p[1]), sign = Math.sign(areaOf(p));
    for (const [q, w] of tops) {
      const y1 = base + h;
      let x = 0, z = 0;
      for (let i = 0; i < q.length; i += 2) { x += q[i] * 2 / q.length; z += q[i + 1] * 2 / q.length }
      const y0 = Math.min(y1 - .8, elevation(x, z) + CEIL), faces = [], s = sign || 1;
      for (let i = 0; i < q.length; i += 2) {
        const j = (i + 2) % q.length, U = q[j] - q[i], V = q[j + 1] - q[i + 1], l = hypot(U, V);
        if (l < .3 || Math.abs((U * w.u + V * w.v) / l) > .93) continue;
        const mx = (q[i] + q[j]) / 2, mz = (q[i + 1] + q[j + 1]) / 2, nx = V / l * s, nz = -U / l * s;
        faces.push([q[i], q[i + 1], q[j], q[j + 1], nx, nz]);
        if (l > w.half * 1.6 && !builtAt(mx + nx * .8, mz + nz * .8)) mouths.push({ x: mx, z: mz, u: w.u, v: w.v, half: w.half, h: y1 - elevation(mx, mz) })
      }
      const tone = [0xf4f3ec, 0xf3e6c8, 0xe9eef0, 0xf1dccb][Math.abs(Math.round(x * 3 + z)) % 4];
      site(x, z, detail => {
        for (const [a, b, A, B] of faces) quad([a, y0, b], [A, y0, B], [A, y1, B], [a, y1, b], tone, .95);
        for (let i = 2; i + 3 < q.length; i += 2) {
          tri([q[0], y1, q[1]], [q[i], y1, q[i + 1]], [q[i + 2], y1, q[i + 3]], 0xcfc7b8, 1.05);
          tri([q[0], y0, q[1]], [q[i], y0, q[i + 1]], [q[i + 2], y0, q[i + 3]], 0x8a6a4a, .6)
        }
        // Beams of the ceiling.
        if (detail) for (let t = -4; t <= 4; t += .9) {
          const X = x + w.u * t, Z = z + w.v * t;
          if (insideRing(X, Z, q)) quad([X - w.v * w.half, y0 - .1, Z + w.u * w.half], [X + w.v * w.half, y0 - .1, Z - w.u * w.half], [X + w.v * w.half + w.u * .16, y0 - .1, Z - w.u * w.half + w.v * .16], [X - w.v * w.half + w.u * .16, y0 - .1, Z + w.u * w.half + w.v * .16], 0x4d3625, .7)
        }
      })
    }
  }
  return mouths
}
const builtAt = (x, z) => near.some(([, p]) => Math.abs(p[0] - x) < 140 && Math.abs(p[1] - z) < 140 && insideRing(x, z, p));

// First wall on the way from (x, z) towards (dx, dz), with its normal turned
// to the starting point and the direction along it.
function wallAt(x, z, dx, dz, reach = 12) {
  const l = hypot(dx, dz), a = dx / l, b = dz / l, seen = new Set();
  let best = null;
  for (let s = 0; s <= reach + SIDE; s += SIDE / 3) for (const [i, j] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
    for (const e of edges.get(key(x + a * s + i, z + b * s + j, SIDE)) || []) {
      if (seen.has(e)) continue;
      seen.add(e);
      const det = a * e.v - b * e.u;
      if (Math.abs(det) < 1e-6) continue;
      const X = e.x - x, Z = e.z - z, t = (X * e.v - Z * e.u) / det, q = (X * b - Z * a) / det;
      if (t < 0 || t > reach || q < 0 || q > 1 || best && t > best.d) continue;
      const d = hypot(e.u, e.v), side = det > 0 ? 1 : -1;
      best = { d: t, x: x + a * t, z: z + b * t, nx: -e.v / d * side, nz: e.u / d * side, left: q * d, right: (1 - q) * d, h: e.h, top: 0, e }
    }
  }
  if (best) {
    if (best.nx * a + best.nz * b > 0) { best.nx = -best.nx; best.nz = -best.nz }
    // tx, tz runs to the right for somebody who looks at the wall.
    best.tx = best.nz; best.tz = -best.nx;
    if (best.tx * best.e.u + best.tz * best.e.v < 0) [best.left, best.right] = [best.right, best.left];
    best.top = elevation(best.e.p[0], best.e.p[1]) + best.h
  }
  return best
}

// ---- streamed objects ----
function site(x, z, fn) {
  const k = key(x, z);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(fn)
}
// Point of a frame on a wall: u to the right, h up, o out of it.
const frame = (w, y) => (u, h, o = 0) => [w.x + w.tx * u + w.nx * o, y + h, w.z + w.tz * u + w.nz * o];
// Box between two corners of a frame. No bottom.
function slab(P, u0, u1, h0, h1, o0, o1, k, light = 1) {
  quad(P(u0, h0, o1), P(u1, h0, o1), P(u1, h1, o1), P(u0, h1, o1), k, light);
  quad(P(u0, h0, o0), P(u0, h0, o1), P(u0, h1, o1), P(u0, h1, o0), k, light * .82);
  quad(P(u1, h0, o0), P(u1, h0, o1), P(u1, h1, o1), P(u1, h1, o0), k, light * .74);
  quad(P(u0, h1, o1), P(u1, h1, o1), P(u1, h1, o0), P(u0, h1, o0), k, light * 1.12)
}
// Standing object that is always drawn: one mesh for all that was built.
function publish() {
  const m = mesh(yardFinish);
  m.layers.enable(1);
  scene.add(m);
  return m
}

// ---- painted panels ----
const COLS = 8, ROWS = 16, CELL = lite ? 128 : 256;
const sheet = document.createElement('canvas');
sheet.width = COLS * CELL; sheet.height = ROWS * CELL;
const ink = sheet.getContext('2d');
let used = 0, spare = null;
const P = [], U = [], R = [], I = [];
// A drawing 256 wide and 256 high; half ones share a cell, for signs.
function painted(draw, half = false) {
  let k = used, y = 0;
  if (half && spare !== null) { k = spare; y = 128; spare = null }
  else { used++; if (half) spare = k }
  if (k >= COLS * ROWS) throw Error('Tangier: the sheet of panels is full');
  const X = k % COLS, Y = floor(k / COLS), H = half ? 128 : 256;
  ink.save();
  ink.scale(CELL / 256, CELL / 256);
  ink.translate(X * 256, Y * 256 + y);
  ink.beginPath(); ink.rect(0, 0, 256, H); ink.clip();
  draw(ink);
  ink.restore();
  return [(X + .008) / COLS, (Y + (y + 2) / 256) / ROWS, (X + .992) / COLS, (Y + (y + H - 2) / 256) / ROWS]
}
// Corners: lower left, lower right, upper right, upper left as seen. reach is
// the distance where it stops being drawn; glow lights it at night.
function panel(uv, a, b, c, d, reach = 260, glow = 0, times = 1) {
  const i = P.length / 3;
  for (const p of [a, b, c, d]) { P.push(...p); R.push(reach, glow) }
  U.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]);
  I.push(i, i + 1, i + 2, i, i + 2, i + 3)
}
// Lettering in two languages, French over Arabic, on a board.
function lettering(fr, ar, back = '#1f5f6a', front = '#f7f0dd', edge = front, font = '700', face = 'Georgia, "Times New Roman", serif') {
  return painted(c => {
    c.fillStyle = back; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(7, 7, 242, 114);
    c.fillStyle = front; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${font} 34px ${face}`;
    c.fillText(fr, 128, ar ? 38 : 66, 226);
    if (!ar) return;
    c.direction = 'rtl';
    c.font = `700 40px "Noto Naskh Arabic", "Geeza Pro", "Traditional Arabic", Arial, sans-serif`;
    c.fillText(ar, 128, 88, 226)
  }, true)
}
// A board on a wall, w metres wide, its middle u to the right and h up.
function board(uv, w, y, W, h, u = 0, o = .08, reach = 260, glow = 0, H = W / 2) {
  const f = frame(w, y);
  panel(uv, f(u - W / 2, h, o), f(u + W / 2, h, o), f(u + W / 2, h + H, o), f(u - W / 2, h + H, o), reach, glow)
}
function hang() {
  const t = new T.CanvasTexture(sheet), g = new T.BufferGeometry();
  t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = lite ? 1 : 8;
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setAttribute('far', new T.Float32BufferAttribute(R, 2));
  g.setIndex(I);
  const m = new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...atm, sheet: { value: t } },
    vertexShader: `
      attribute vec2 far;
      varying vec2 q;
      varying vec3 w,fine;
      varying float glow;
      void main(){
        q=uv; w=position; glow=far.y;
        vec3 rel=fine=w-cameraPosition;
        float d=length(rel);
        rel.y-=dot(rel.xz,rel.xz)/14300000.;
        gl_Position=d>far.x ? vec4(3.,3.,3.,1.) : projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      }`,
    fragmentShader: `
      uniform sampler2D sheet;
      varying vec2 q;
      varying vec3 w,fine;
      varying float glow;
      ${atmGLSL}
      void main(){
        vec4 c=texture2D(sheet,q);
        if(c.a<.4) discard;
        vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
        if(dot(N,fine)>0.) N=-N;
        vec3 light=skyLightRaw(max(0.,dot(N,sunVec)))*(.9+.1*N.y);
        vec3 rgb=sqrt(c.rgb*light+c.rgb*lampLight(w)*.8+c.rgb*glow*lampK);
        float d=length(fine);
        gl_FragColor=vec4(mix(rgb,hazeTint*vec3(1.01,1.02,1.03),1.-exp(-d*.000193)),1.);
      }`
  }));
  m.frustumCulled = false;
  m.layers.enable(1);
  scene.add(m)
}

// ---- halls ----
// A public building on its own footprint: solid base, glazed or latticed bays
// of one storey each, and a flat roof that sails past the walls.
function hall(p, y, h, { uv, alt = uv, bay = 7, storey = h, base = .5, crown = 1, wall = 0xf3f2ec, roof = 0xdcdedb, over = 1, glow = .5, reach = 7000, pier = .5, solid = true }) {
  const n = p.length / 2, cx = p.reduce((t, v, i) => i % 2 ? t : t + v / n, 0), cz = p.reduce((t, v, i) => i % 2 ? t + v / n : t, 0);
  let twice = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; twice += p[2 * i] * p[2 * j + 1] - p[2 * j] * p[2 * i + 1] }
  const side = Math.sign(twice), floors = Math.max(1, Math.round((h - base - crown) / storey)), H = (h - base - crown) / floors, out = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, x = p[2 * i], z = p[2 * i + 1], X = p[2 * j], Z = p[2 * j + 1], d = hypot(X - x, Z - z), nx = (Z - z) / d * side, nz = -(X - x) / d * side;
    // Seen from outside, u runs to the right from the left corner.
    const tx = nz, tz = -nx, w = (X - x) * tx + (Z - z) * tz > 0 ? { x, z, tx, tz, nx, nz } : { x: X, z: Z, tx, tz, nx, nz }, f = frame(w, y), light = .8 + .2 * Math.max(0, nx * .3 - nz * .2 + nz);
    out.push({ ...w, d, f });
    quad(f(0, -4), f(d, -4), f(d, base), f(0, base), wall, light);
    quad(f(0, h - crown), f(d, h - crown), f(d, h), f(0, h), wall, light);
    const m = Math.max(1, Math.round(d / bay));
    for (let k = 0; k < m; k++) {
      const a = d * k / m, b = d * (k + 1) / m;
      for (let q = 0; q < floors; q++) panel(d < bay * .6 ? alt : (k + q) % 4 === 3 ? alt : uv, f(a, base + q * H), f(b, base + q * H), f(b, base + (q + 1) * H), f(a, base + (q + 1) * H), reach, glow);
      if (pier && k) slab(f, a - pier / 2, a + pier / 2, base, h - crown, 0, .35, wall, light)
    }
    for (let q = 1; q < floors; q++) slab(f, 0, d, base + q * H - .2, base + q * H + .2, 0, .4, wall, light)
  }
  const grow = i => { const X = p[2 * i] - cx, Z = p[2 * i + 1] - cz, k = 1 + over / hypot(X, Z); return [cx + X * k, cz + Z * k] };
  const pts = Array.from({ length: n }, (_, i) => new T.Vector2(...grow(i)));
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; quad([a.x, y + h, a.y], [b.x, y + h, b.y], [b.x, y + h + .7, b.y], [a.x, y + h + .7, a.y], wall, .95) }
  for (const t of T.ShapeUtils.triangulateShape(pts, [])) for (const [e, k, l] of [[.7, roof, 1.1], [0, wall, .6]]) tri(...t.map(i => [pts[i].x, y + h + e, pts[i].y]), k, l);
  if (solid) localObstacle(p, 'building', h + .7);
  return out
}
// Two bays of a glass front: mullions, a pale sky above, a lit hall below.
const glazing = (sky = '#8fb1bf', deep = '#2d4653', bar = '#eef0ee') => painted(c => {
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, sky); g.addColorStop(.55, deep); g.addColorStop(1, '#1d2c34');
  c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#ffffff22'; c.beginPath(); c.moveTo(40, 0); c.lineTo(120, 0); c.lineTo(20, 256); c.lineTo(0, 256); c.lineTo(0, 110); c.fill();
  c.fillStyle = '#f3dfae55'; for (let i = 0; i < 6; i++) c.fillRect(18 + i * 40, 150, 22, 5);
  c.fillStyle = '#0f181d88'; for (let i = 0; i < 9; i++) c.fillRect(12 + (i * 53) % 230, 206 + i % 3 * 6, 9, 46);
  c.fillStyle = bar; for (let i = 0; i <= 4; i++) c.fillRect(i * 63, 0, 4, 256);
  for (const y of [0, 84, 168, 252]) c.fillRect(0, y, 256, 4)
});
// Lattice of eight-pointed stars, as on the new public buildings.
const lattice = (back = '#f1efe7', hole = '#2f4550') => painted(c => {
  c.fillStyle = hole; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = back; c.lineWidth = 7;
  for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) {
    for (const r of [0, Math.PI / 4]) { c.save(); c.translate(x * 64, y * 64); c.rotate(r); c.strokeRect(-19, -19, 38, 38); c.restore() }
    c.beginPath(); c.moveTo(x * 64 + 27, y * 64); c.lineTo(x * 64 + 37, y * 64); c.moveTo(x * 64, y * 64 + 27); c.lineTo(x * 64, y * 64 + 37); c.stroke()
  }
  c.strokeStyle = back; c.lineWidth = 10; c.strokeRect(0, 0, 256, 256)
});

// ---- small things ----
function cone(x, y, z, r, h, k, n = 7, light = 1) {
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n, b = a + 2 * Math.PI / n;
    tri([x + r * Math.cos(a), y, z + r * Math.sin(a)], [x + r * Math.cos(b), y, z + r * Math.sin(b)], [x, y + h, z], k, light * (.9 + .15 * Math.sin(a + .7)))
  }
}
// Rattan chair turned to (dx, dz), and a small round table.
function chair(x, y, z, dx, dz, k = 0xb98d52) {
  const p = (u, h, o) => [x - dz * u + dx * o, y + h, z + dx * u + dz * o];
  slab(p, -.22, .22, .38, .46, -.2, .24, k);
  slab(p, -.22, .22, .46, .94, -.24, -.19, k, .92);
  for (const u of [-.2, .16]) for (const o of [-.22, .18]) slab(p, u, u + .04, 0, .38, o, o + .04, 0x6b4a2c, .85)
}
function table(x, y, z, k = 0xd9d5c8) {
  for (let i = 0; i < 7; i++) { const a = i * 2 * Math.PI / 7, b = a + 2 * Math.PI / 7; tri([x, y + .73, z], [x + .33 * Math.cos(a), y + .73, z + .33 * Math.sin(a)], [x + .33 * Math.cos(b), y + .73, z + .33 * Math.sin(b)], k, 1.05) }
  for (const [u, v] of [[.03, 0], [0, .03]]) quad([x - u, y, z - v], [x + u, y, z + v], [x + u, y + .73, z + v], [x - u, y + .73, z - v], 0x2a2f31)
}

export { carve, near, clear, wallAt, site, frame, slab, publish, painted, panel, lettering, board, hang, hall, glazing, lattice, cone, chair, table };
