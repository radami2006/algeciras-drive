import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightGLSL, sunUniforms } from './daylight.js';
import { skinMaterials } from './streetcars.js';
import { TRIM, PAINT } from './carbodies.js';

// Boats, aircraft and the armoured vehicles, modelled like the street cars:
// lofted hulls and fuselages with smooth faces, see-through glass over a
// furnished inside, and the lacquer of streetcars.js. Everything faces local
// -z with y = 0 at the waterline or on the ground, in metres.
//
// Looked at for shapes and liveries, not included:
//   Guardia Civil patrol boat    autonocion.com (Rodman 55HJ "Rio Ladra")
//   Guardia Civil armoured 4x4   motor16.com (tactical vehicle of the UEI)
//   Smugglers' inflatables       elfarodeceuta.es (Algeciras depot, EFE)
// The aeroplane, the day boat and the helicopter are of no particular make;
// the livery of the helicopter is approximate.
const TAIL = 3, HEAD = 2, BLUE = 5, GREEN = 7;
const { min, max, abs, sin, cos, sqrt, PI, hypot } = Math;
const hex = c => new THREE.Color(c).toArray();
const lerp = (a, b, t) => a + (b - a) * t;
const WHITE = hex(0xf1f1ec), GEL = hex(0xe6e6df), GREY = hex(0x8d9392), DECK = hex(0xa9aca6), DARK = hex(0x17191b), BLACK = hex(0x0c0d0e), RUBBER = hex(0x33383b),
  TUBE = hex(0x4a5053), STEEL = hex(0xc6cbcd), TEAK = hex(0xa87a4b), CREAM = hex(0xd9cdb2), RED = hex(0xb3261d), ORANGE = hex(0xe0662a), SEAT = hex(0x2c3034),
  PANE = hex(0x182026), GLASS = hex(0x1d3038), SCREEN = hex(0x2c6d86), FOUL = hex(0x20343f), LAMP = hex(0xe8eef0), FULL = [1, 1, 1];

function workshop() {
  const solid = [], glass = [], marks = [];
  let axle = [0, 0, 0];
  const lists = { solid, glass };
  // out: a rough outward direction, or a point function; it sets the winding.
  function tri(a, b, c, col, what = TRIM, out = [0, 1, 0], list = 'solid') {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-13) return;
    if (typeof out === 'function') out = out([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]);
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) [b, c] = [c, b];
    lists[list].push({ p: [a, b, c], col, what, axle })
  }
  const quad = (a, b, c, d, col, what, out, list = col === GLASS ? 'glass' : 'solid') => { tri(a, b, c, col, what, out, list); tri(a, c, d, col, what, out, list) };
  const both = (a, b, c, d, col, what = TRIM, list) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    quad(a, b, c, d, col, what, n, list); quad(a, b, c, d, col, what, n.map(k => -k), list)
  };
  // A grid of points. col and what may be functions of the cell; a cell whose
  // colour is null is left open.
  function sheet(rows, col, what = TRIM, out, list) {
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
      const c = typeof col === 'function' ? col(i - 1, j - 1) : col, w = typeof what === 'function' ? what(i - 1, j - 1) : what;
      if (c) quad(rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1], c, w, out, c === GLASS ? 'glass' : list)
    }
  }
  const mid = ring => [0, 1, 2].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
  // A skin over closed rings, with optional end caps.
  function loft(rings, col, what = TRIM, caps = 3) {
    const n = rings[0].length, C = rings.map(mid);
    for (let i = 1; i < rings.length; i++) {
      const A = C[i - 1], B = C[i];
      const out = p => {
        const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
        const t = max(0, min(1, ((p[0] - A[0]) * d[0] + (p[1] - A[1]) * d[1] + (p[2] - A[2]) * d[2]) / q));
        return [p[0] - A[0] - d[0] * t, p[1] - A[1] - d[1] * t, p[2] - A[2] - d[2] * t]
      };
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n, c = typeof col === 'function' ? col(i - 1, j) : col, w = typeof what === 'function' ? what(i - 1, j) : what;
        if (c) quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j], c, w, out, c === GLASS ? 'glass' : 'solid')
      }
    }
    for (const [bit, e, o] of [[1, 0, 1], [2, rings.length - 1, rings.length - 2]]) if (caps & bit && rings.length > 1) {
      const out = [0, 1, 2].map(k => C[e][k] - C[o][k]), c = typeof col === 'function' ? col(max(0, e - 1), 0) : col, w = typeof what === 'function' ? what(max(0, e - 1), 0) : what;
      if (c) for (let j = 0; j < n; j++) tri(C[e], rings[e][j], rings[e][(j + 1) % n], c, w, out)
    }
  }
  // A round bar along a path of points; r is a number or one per point.
  function tube(path, r, col, what = TRIM, n = 6, caps = 3, closed = false) {
    const P = closed ? [...path, path[0], path[1]] : path;
    const rings = P.map((p, i) => {
      const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const s = new THREE.Vector3(0, 1, 0).cross(t);
      if (s.lengthSq() < .02) s.set(1, 0, 0).cross(t).cross(t).negate();
      s.normalize();
      const u = t.clone().cross(s), R = Array.isArray(r) ? r[i % r.length] : r;
      return Array.from({ length: n }, (_, k) => { const q = k * 2 * PI / n; return [p[0] + (s.x * cos(q) + u.x * sin(q)) * R, p[1] + (s.y * cos(q) + u.y * sin(q)) * R, p[2] + (s.z * cos(q) + u.z * sin(q)) * R] })
    });
    loft(closed ? rings.slice(0, -1) : rings, col, what, closed ? 0 : caps)
  }
  // Level rings with rounded corners, stacked: [y, width, depth, z, radius, x].
  const plan = ([y, w, d, z = 0, r = .3, x = 0], m = 2) => {
    const out = [], R = min(w, d) / 2 * r;
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= m; i++) {
      const a = (a0 + i / m) * PI / 2;
      out.push([x + sx * (w / 2 - R) + R * cos(a), y, z + sz * (d / 2 - R) + R * sin(a)])
    }
    return out
  };
  const stack = (levels, col, what = TRIM, caps = 3, m = 2) => loft(levels.map(l => plan(l, m)), col, what, caps);
  const block = (x0, x1, y0, y1, z0, z1, col, what = TRIM) => {
    const P = (x, y, z) => [x, y, z];
    quad(P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), col, what, [0, 1, 0]);
    quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), col, what, [0, -1, 0]);
    for (const [x, o] of [[x0, -1], [x1, 1]]) quad(P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1), col, what, [o, 0, 0]);
    for (const [z, o] of [[z0, -1], [z1, 1]]) quad(P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z), col, what, [0, 0, o])
  };
  // A pane set on a four-sided face, `inset` in from its edges.
  function pane(a, b, c, d, inset, col, out, lift = .012, what = TRIM) {
    const m = mid([a, b, c, d]), l = hypot(...out), o = out.map(k => k / l * lift);
    const at = p => { const e = [m[0] - p[0], m[1] - p[1], m[2] - p[2]], q = min(.9, inset * 1.4 / (hypot(...e) || 1)); return [0, 1, 2].map(k => p[k] + e[k] * q + o[k]) };
    quad(at(a), at(b), at(c), at(d), col, what, out)
  }
  // A wheel (torus) for steering, tilted by `tilt`.
  const helm = (x, y, z, r, tilt = .5) => {
    const p = a => [x + r * cos(a), y + r * sin(a) * cos(tilt), z - r * sin(a) * sin(tilt)];
    tube(Array.from({ length: 12 }, (_, i) => p(i * PI / 6)), .014, BLACK, 9, 5, 0, true);
    for (const a of [-.5, PI + .5, PI / 2]) tube([[x, y, z], p(a)], .011, STEEL, 9, 4, 0)
  };
  // Lettering: a grid of points carrying a rectangle (u0, v0, u1, v1) of the
  // sheet of marks. rows run upwards, points from left to right as read.
  const mark = (rows, uv, out) => marks.push({ rows, uv, out });
  const wheel = (x, y, z, r, w, steer, rim = GREY) => {
    axle = [y, z, steer];
    const N = 16, s = Math.sign(x), xo = x + s * w / 2, xi = x - s * w / 2, P = (X, R, i) => [X, y + R * sin(i * 2 * PI / N), z + R * cos(i * 2 * PI / N)];
    for (let i = 0; i < N; i++) {
      const o = [0, sin((i + .5) * 2 * PI / N), cos((i + .5) * 2 * PI / N)], lug = i % 2 ? .965 : 1;
      quad(P(xo - s * .04, r * lug, i), P(xo - s * .04, r * lug, i + 1), P(xi + s * .04, r * lug, i + 1), P(xi + s * .04, r * lug, i), DARK, TRIM, o);
      quad(P(xo - s * .04, r * lug, i), P(xo - s * .04, r * lug, i + 1), P(xo, r * .86, i + 1), P(xo, r * .86, i), DARK, TRIM, [s, o[1], o[2]]);
      quad(P(xo, r * .86, i), P(xo, r * .86, i + 1), P(xo - s * .02, r * .58, i + 1), P(xo - s * .02, r * .58, i), DARK, TRIM, [s, 0, 0]);
      quad(P(xo - s * .02, r * .58, i), P(xo - s * .02, r * .58, i + 1), P(xo - s * (i % 4 ? .07 : .04), r * .24, i + 1), P(xo - s * (i % 4 ? .07 : .04), r * .24, i), rim, TRIM, [s, 0, 0]);
      tri(P(xo - s * .03, r * .24, i), P(xo - s * .03, r * .24, i + 1), [xo - s * .01, y, z], rim, TRIM, [s, 0, 0]);
      tri(P(xi, r * .9, i), P(xi, r * .9, i + 1), [xi, y, z], BLACK, TRIM, [-s, 0, 0])
    }
    axle = [0, 0, 0]
  };
  const finish = (crease = .62) => {
    const all = [...solid, ...glass], n = all.length * 3, pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), paint = new Float32Array(n), ax = new Float32Array(n * 3);
    all.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = i * 3 + k; pos.set(t.p[k], v * 3); tint.set(t.col, v * 3); paint[v] = t.what; ax.set(t.axle, v * 3) } });
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
    g.setAttribute('paint', new THREE.BufferAttribute(paint, 1));
    g.setAttribute('axle', new THREE.BufferAttribute(ax, 3));
    g = mergeVertices(toCreasedNormals(g, crease), 1e-4);
    g.addGroup(0, solid.length * 3, 0); g.addGroup(solid.length * 3, glass.length * 3, 1);
    g.userData = { marks: marks.length ? markGeometry(marks) : null, triangles: all.length };
    return g
  };
  return { tri, quad, both, sheet, loft, tube, plan, stack, block, pane, helm, mark, wheel, finish, mid }
}
function markGeometry(marks) {
  const pos = [], uv = [], idx = [];
  for (const { rows, uv: [u0, v0, u1, v1], out } of marks) {
    const at = pos.length / 3, w = rows[0].length, l = hypot(...out);
    rows.forEach((row, i) => row.forEach((p, j) => {
      pos.push(...p.map((k, q) => k + out[q] / l * .018));
      uv.push(lerp(u0, u1, j / (w - 1)), lerp(v0, v1, i / (rows.length - 1)))
    }));
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < w; j++) {
      const a = at + (i - 1) * w + j - 1;
      idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w)
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g
}

// ------------------------------------------------------- sheets of marks --
function canvasOf(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  paint(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map
}
const type = (g, text, x, y, size, colour, wide = 1e4, weight = 700) => {
  g.font = weight + ' ' + size + 'px Texto, "Arial Narrow", Arial, sans-serif'; g.fillStyle = colour; g.fillText(text, x, y, wide)
};
const slant = (g, x, w, h, lean, colour, y = 0) => { g.fillStyle = colour; g.beginPath(); g.moveTo(x + lean, y); g.lineTo(x + w + lean, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill() };
// The sword over the fasces, simplified, in one colour.
function emblem(g, x, y, r, colour) {
  g.fillStyle = colour;
  for (const [a, w, l] of [[.62, .3, 1.5], [-.68, .1, 1.8]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r * w / 2, -r * l / 2, r * w, r * l); if (w < .2) g.fillRect(-r * .22, r * .42, r * .44, r * .09); g.restore() }
  g.beginPath(); g.arc(x, y - r * .98, r * .2, 0, 7); g.fill(); g.fillRect(x - r * .26, y - r * .86, r * .52, r * .14)
}
const GC = '#0f3a2b';
const SHEETS = {
  // Both sides of the hull of the patrol boat, bow at the right and at the left.
  patrullera: () => canvasOf(2048, 512, g => {
    for (const s of [0, 1]) {
      g.save(); g.translate(0, s * 256); if (s) { g.translate(2048, 0); g.scale(-1, 1) }
      g.fillStyle = '#f0f1ee'; g.fillRect(0, 0, 2048, 256);
      slant(g, 1660, 500, 256, 90, GC); slant(g, 1590, 30, 256, 90, '#b8201c'); slant(g, 1620, 40, 256, 90, '#f2b51d'); slant(g, 1660, 30, 256, 90, '#b8201c');
      slant(g, 250, 26, 256, 90, '#2d3b3a'); g.fillStyle = '#2d3b3a'; g.fillRect(0, 214, 2048, 14);
      g.fillStyle = '#e2e4e0'; g.fillRect(0, 0, 1600, 8);
      g.restore();
      const X = v => s ? 2048 - v : v;
      type(g, 'GUARDIA CIVIL', X(1010), s * 256 + 118, 128, '#16181a', 860);
      type(g, 'RÍO PALMONES', X(178), s * 256 + 80, 40, '#16181a', 250); type(g, 'M-47', X(170), s * 256 + 130, 40, '#16181a')
    }
  }),
  avioneta: () => canvasOf(512, 128, g => { g.clearRect(0, 0, 512, 128); type(g, 'EC-LVT', 256, 68, 118, '#1d2a35', 480) }),
  // Words on clear ground: Guardia Civil in white, its emblem, the flag.
  guardia: () => canvasOf(1024, 256, g => {
    g.clearRect(0, 0, 1024, 256);
    type(g, 'GUARDIA CIVIL', 380, 66, 100, '#f2f3ef', 740); type(g, 'GUARDIA CIVIL', 380, 194, 100, GC, 740);
    emblem(g, 860, 76, 58, '#e8b52b');
    g.fillStyle = '#b8201c'; g.fillRect(790, 160, 150, 80); g.fillStyle = '#f2b51d'; g.fillRect(790, 180, 150, 40)
  }),
  ejercito: () => canvasOf(1024, 256, g => {
    g.clearRect(0, 0, 1024, 256); type(g, 'EJÉRCITO DE TIERRA', 380, 66, 84, '#151812', 740); type(g, 'ET-114732', 380, 194, 96, '#151812', 640);
    g.fillStyle = '#b8201c'; g.fillRect(790, 160, 150, 80); g.fillStyle = '#f2b51d'; g.fillRect(790, 180, 150, 40)
  }),
  // Same layout as guardia: the words, twice, and the flag.
  rescate: () => canvasOf(1024, 256, g => {
    g.clearRect(0, 0, 1024, 256); type(g, 'RESCATE', 380, 66, 108, '#f4f4ef', 740); type(g, 'RESCATE', 380, 194, 108, '#20303a', 740);
    g.fillStyle = '#b8201c'; g.fillRect(790, 160, 150, 80); g.fillStyle = '#f2b51d'; g.fillRect(790, 180, 150, 40)
  }),
  // Air force: roundel, saltire of the fin, number of the aircraft, name.
  aire: () => canvasOf(1024, 256, g => {
    g.clearRect(0, 0, 1024, 256);
    for (const [r, c] of [[118, '#a8231c'], [78, '#e3aa1e'], [40, '#a8231c']]) { g.fillStyle = c; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill() }
    g.fillStyle = '#f0f0ea'; g.fillRect(262, 6, 244, 244); g.strokeStyle = '#141617'; g.lineWidth = 34; g.beginPath(); g.moveTo(262, 6); g.lineTo(506, 250); g.moveTo(506, 6); g.lineTo(262, 250); g.stroke();
    type(g, '47-12', 768, 70, 116, '#24292c', 480); type(g, 'EJÉRCITO DEL AIRE', 768, 196, 60, '#24292c', 500)
  }),
  velero: () => canvasOf(512, 128, g => { g.clearRect(0, 0, 512, 128); type(g, 'LUZ DE LEVANTE', 256, 66, 62, '#22384a', 496) }),
  remedios: () => canvasOf(512, 256, g => { g.clearRect(0, 0, 512, 256); type(g, 'REMEDIOS', 256, 66, 104, '#1f4f66', 496, 800); type(g, '3ª AL-2-1163', 256, 196, 84, '#1b3340', 470) }),
  matricula: () => canvasOf(512, 128, g => { g.clearRect(0, 0, 512, 128); type(g, '7ª AL 4-118-26', 256, 68, 84, '#1b3340', 490) })
};
const MARK_VERTEX = 'varying vec2 vuv; varying vec3 vN,vWorld; void main(){ vuv=uv; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const MARK_FRAGMENT = lightGLSL + `
  varying vec2 vuv; varying vec3 vN,vWorld; uniform sampler2D sheet;
  void main(){
    vec4 t=texture2D(sheet,vuv); if(t.a<.35) discard;
    vec3 V=normalize(cameraPosition-vWorld), N=normalize(vN); if(!gl_FrontFacing) N=-N;
    float lit=1.-shelter(vWorld,N);
    vec3 c=t.rgb*(skyFill(N)*.79+sunTint*.82*sunFacing(N)*lit+lampLight(vWorld)*1.5);
    c+=skyAmbient*(.05+.35*pow(1.-max(0.,dot(N,V)),4.));
    gl_FragColor=vec4(mix(c,pow(hazeTint,vec3(2.2)),smoothstep(72.,eco?286.:514.,length(cameraPosition-vWorld))),1.);
    #include <colorspace_fragment>
  }`;
const sheets = {};
const markMaterial = name => new THREE.ShaderMaterial({ uniforms: { ...sunUniforms, sheet: { value: sheets[name] ??= SHEETS[name]() } }, vertexShader: MARK_VERTEX, fragmentShader: MARK_FRAGMENT, side: THREE.DoubleSide });

// ------------------------------------------------------------ hulls ------
// Stations from bow to stern: [z at the gunwale, z at the keel, keel, chine x,
// chine y, gunwale x, gunwale y]. smooth() fills in between them.
function smooth(S, n) {
  const at = (i, k) => S[max(0, min(S.length - 1, i))][k], out = [];
  for (let i = 0; i < S.length - 1; i++) for (let q = 0; q < n; q++) {
    const t = q / n;
    out.push(S[i].map((_, k) => { const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)]; return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) }))
  }
  out.push(S.at(-1));
  return out
}
// Topsides at height fraction f, with some flare at the bow.
const topside = (s, f, side) => {
  const q = f ** 1.15;
  return [side * lerp(s[3] + .02, s[5], q), lerp(s[4] + .015, s[6], f), lerp(lerp(s[1], s[0], .45), s[0], f)]
};
function boatHull(W, S, { bottom = FOUL, side = WHITE, band = null, open = false, rub = RUBBER, rubR = .035 }) {
  const F = [0, .14, .5, .8, 1];
  for (const s of [-1, 1]) {
    W.sheet(S.map(p => [[0, p[2], p[1]], [s * p[3] * .5, lerp(p[2], p[4], .42), lerp(p[1], p[0], .1)], [s * p[3], p[4], lerp(p[1], p[0], .4)], [s * (p[3] + .035), p[4] + .012, lerp(p[1], p[0], .42)]]), (i, j) => j === 2 ? side : bottom, TRIM, [s * .7, -1, -.1]);
    if (!open) W.sheet(S.map(p => F.map(f => topside(p, f, s))), side, (i, j) => band && band(j) ? PAINT : TRIM, [s, .15, 0]);
    W.tube(S.map(p => [s * (p[5] + .005), p[6] - .03, p[0]]), rubR, rub, TRIM, 6)
  }
  // Transom.
  const e = S.at(-1), z = e[0], half = s => [[0, e[2], z], [s * e[3], e[4], z], [s * e[5], e[6], z], [0, e[6], z]];
  for (const s of [-1, 1]) { const q = half(s); W.quad(...q, side, TRIM, [0, 0, 1]) }
}
function cleat(W, x, y, z) { W.tube([[x, y + .05, z - .1], [x, y + .05, z + .1]], .014, STEEL, TRIM, 5); W.block(x - .015, x + .015, y, y + .05, z - .03, z + .03, STEEL) }
function flag(W, x, y, z, k = 1) {
  W.tube([[x, y, z], [x, y + 1 * k, z + .12 * k]], .012, STEEL, TRIM, 5);
  const P = (t, v) => [x + .05 * sin(t * 5) * k, y + (.98 - v * .32) * k - t * .04, z + .12 * k + t * .5 * k];
  for (const [a, b, c] of [[0, .25, RED], [.25, .75, hex(0xf0b41c)], [.75, 1, RED]]) for (let i = 0; i < 4; i++) W.both(P(i / 4, a), P((i + 1) / 4, a), P((i + 1) / 4, b), P(i / 4, b), c)
}

// An outboard: cowling, leg, plate, gearcase and skeg. Its own part, since it
// turns with the helm; the clamp is at the origin and the leg behind it.
function outboard(k = 1, cowl = DARK, band = STEEL) {
  const W = workshop(), z = .34 * k;
  const L = (y, w, d, o = 0, r = .75) => [y * k, w * k, d * k, z + o * k, r];
  W.stack([L(.3, .26, .36, .02), L(.36, .36, .56, .02), L(.5, .4, .64, .02), L(.56, .405, .65, .02), L(.62, .405, .65, .02), L(.8, .4, .62, .02), L(.95, .35, .54, .03), L(1.02, .22, .38, .04)], i => i === 3 ? band : cowl, i => i === 3 ? TRIM : PAINT, 3, 3);
  W.block(-.05 * k, .05 * k, .94 * k, .975 * k, z + .22 * k, z + .33 * k, BLACK);
  W.stack([L(.34, .24, .34), L(.1, .17, .3), L(-.3, .12, .28, .02), L(-.62, .08, .24, .04, .9)], cowl, PAINT, 0);
  for (const [y, w, d] of [[-.36, .3, .5], [-.3, .2, .4]]) W.stack([L(y, w, d, .1, .8), L(y - .02, w, d, .1, .8)], cowl, PAINT);
  W.tube([[0, -.64 * k, z - .2 * k], [0, -.64 * k, z - .1 * k], [0, -.64 * k, z + .14 * k], [0, -.64 * k, z + .24 * k]], [.02 * k, .07 * k, .075 * k, .05 * k], cowl, PAINT, 8);
  W.both([0, -.68 * k, z - .06 * k], [0, -.68 * k, z + .16 * k], [0, -.9 * k, z + .14 * k], [0, -.86 * k, z + .06 * k], cowl);
  // Clamp and tilt tube.
  for (const s of [-1, 1]) W.block(min(s * .1, s * .15) * k, max(s * .1, s * .15) * k, -.12 * k, .22 * k, -.04 * k, .18 * k, GREY);
  W.tube([[-.18 * k, .14 * k, .08 * k], [.18 * k, .14 * k, .08 * k]], .03 * k, STEEL, TRIM, 6);
  W.tube([[0, .4 * k, .06 * k], [.03, .3 * k, -.12 * k], [.02, .1 * k, -.3 * k]], .022, BLACK, TRIM, 5);
  for (let i = 0; i < 3; i++) {
    const a = i * 2 * PI / 3, c = cos(a), s = sin(a), y = -.64 * k, Z = z + .26 * k, r = .2 * k, w = .07 * k;
    W.both([0, y, Z - .02], [c * r * .5 - s * w, y + s * r * .5 + c * w, Z - .04 * k], [c * r, y + s * r, Z], [c * r * .5 + s * w, y + s * r * .5 - c * w, Z + .04 * k], STEEL)
  }
  return W.finish()
}
function cushion(W, x, y, z, w, d, h, col, lean = 0) { W.stack([[y, w * .96, d * .96, z, .35, x], [y + h * .35, w, d, z + lean * .35, .4, x], [y + h * .85, w * .98, d * .97, z + lean * .85, .4, x], [y + h, w * .86, d * .84, z + lean, .5, x]], col) }
function bucket(W, x, y, z, col, trim = WHITE) {
  W.stack([[y, .1, .1, z, 1, x], [y + .22, .1, .1, z, 1, x]], STEEL, TRIM, 0);
  W.stack([[y + .2, .4, .42, z, .4, x], [y + .27, .5, .5, z, .4, x]], trim);
  cushion(W, x, y + .26, z - .02, .46, .46, .12, col);
  // The back: a shell with a cushion, leaning.
  W.loft([[.0, .5], [.2, .54], [.4, .5], [.52, .34]].map(([h, w]) => W.plan([0, w, .13, 0, .7]).map(p => [p[0] + x, y + .32 + h, z + .2 + p[2] + h * .22])), (i, j) => col)
}

// ------------------------------------------------------------- the boats --
const BUILD = {
  // A day boat: raised foredeck with a sunpad, wrap-round windscreen, two
  // seats, a bench aft and one outboard.
  lancha() {
    const W = workshop();
    const S = smooth([[-3.55, -2.85, .3, .015, .52, .03, 1.14], [-3.25, -2.6, 0, .2, .42, .46, 1.11], [-2.5, -2.2, -.2, .56, .26, .87, 1.04], [-1.3, -1.25, -.31, .89, .12, 1.12, .95], [.5, .5, -.35, 1.02, .05, 1.2, .89], [2.95, 2.95, -.33, 1.0, .03, 1.16, .87]], 5);
    boatHull(W, S, { side: WHITE, bottom: FOUL, band: j => j === 2, rubR: .04 });
    const G = z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = (z - a[0]) / (b[0] - a[0]); return [lerp(a[5], b[5], t), lerp(a[6], b[6], t)] };
    const z0 = -.95, z1 = 2.35, floor = .26, side = z => G(z)[0] - .2;
    // Foredeck, cambered.
    const fore = S.filter(s => s[0] < z0 - .05).map(s => s[0]).concat(z0), X = [-1, -.82, -.5, 0, .5, .82, 1];
    const deck = (z, x) => { const [w, y] = G(z), rise = min(1, (z + 3.5) / 1.4) * .17; return [x * w, y + (abs(x) > .9 ? 0 : (1 - x * x * 1.1) * rise + .02), z] };
    W.sheet(fore.map(z => X.map(x => deck(z, x))), (i, j) => j === 0 || j === 5 ? GEL : WHITE, TRIM, [0, 1, 0]);
    // Side decks, inner liner, floor in teak planks, the two ends.
    const zs = [z0, -.4, .3, 1, 1.7, z1];
    for (const s of [-1, 1]) {
      W.sheet(zs.concat(2.95).map(z => { const [w, y] = G(z); return [[s * w, y, z], [s * (w - .1), y + .03, z], [s * (w - .2), y + .02, z]] }), GEL, TRIM, [0, 1, 0]);
      W.sheet(zs.map(z => [[s * side(z), G(z)[1] + .02, z], [s * (side(z) - .02), .62, z], [s * (side(z) - .06), floor, z]]), (i, j) => j ? GEL : CREAM, TRIM, [-s, 0, 0]);
      cleat(W, s * .98, .9, 2.6); cleat(W, s * .62, 1.12, -2.55);
      // Bow rail.
      const rail = [[-.98, 1.0], [-1.7, 1.4], [-2.5, 1.5], [-3.15, 1.52], [-3.52, 1.5]].map(([z, y], i) => [s * max(0, G(max(-3.5, z))[0] - .09), y, z]);
      rail[4][0] = s * .02;
      W.tube(rail, .016, STEEL, TRIM, 6);
      for (const z of [-1.7, -2.5, -3.15]) { const x = G(z)[0] - .09, y = z === -1.7 ? 1.4 : z === -2.5 ? 1.5 : 1.52; W.tube([[s * x, G(z)[1], z], [s * x, y, z]], .013, STEEL, TRIM, 5, 0) }
    }
    for (let i = 0; i < 10; i++) { const w = side(.5) - .06, a = -w + 2 * w * i / 10, b = a + 2 * w / 10; W.quad([a, floor, z0], [b - .012, floor, z0], [b - .012, floor, z1], [a, floor, z1], i % 2 ? TEAK : TEAK.map(v => v * .86), TRIM, [0, 1, 0]) }
    W.quad([-1, floor - .01, z0], [1, floor - .01, z0], [1, floor - .01, z1], [-1, floor - .01, z1], BLACK, TRIM, [0, 1, 0]);
    const w0 = side(z0), y0 = G(z0)[1];
    W.quad([-w0 + .1, floor + .1, z0], [w0 - .1, floor + .1, z0], [w0, y0 + .19, z0], [-w0, y0 + .19, z0], GEL, TRIM, [0, 0, 1]);
    // Cuddy door on the port side.
    W.pane([-.62, floor + .04, z0], [-.08, floor + .04, z0], [-.08, y0 + .1, z0], [-.62, y0 + .1, z0], .03, hex(0x4a3524), [0, 0, 1]);
    // Aft: bench, locker and the well of the engine.
    const w1 = side(z1);
    W.block(-w1, w1, floor, .72, 1.92, z1, GEL); W.block(-w1, w1, .7, .9, z1 - .02, z1 + .2, GEL);
    for (const x of [-.52, .52]) { cushion(W, x, .71, 2.1, .94, .46, .11, CREAM); W.stack([[.84, .92, .1, 2.36, .6, x], [1.02, .92, .12, 2.4, .6, x], [1.14, .86, .08, 2.43, .8, x]], CREAM) }
    for (const s of [-1, 1]) W.block(min(s * .42, s * 1.0), max(s * .42, s * 1.0), .5, .89, z1 + .18, 2.95, GEL);
    W.block(-.42, .42, .42, .46, z1 + .18, 2.95, GREY);
    // Swim steps and a ladder.
    for (const s of [-1, 1]) W.stack([[.2, .42, .4, 3.1, .5, s * .74], [.27, .44, .42, 3.1, .5, s * .74]], TEAK);
    for (const x of [.62, .86]) W.tube([[x, .28, 3.28], [x, .75, 3.0]], .013, STEEL, TRIM, 5);
    // Helm console to starboard with dials, wheel and throttle.
    W.loft([[floor, .62, .34, -.72], [.72, .66, .4, -.7], [1.0, .68, .42, -.7], [1.1, .6, .24, -.76]].map(([y, w, d, z]) => W.plan([y, w, d, z, .25, .45])), WHITE);
    W.quad([.17, .98, -.49], [.73, .98, -.49], [.7, 1.1, -.62], [.2, 1.1, -.62], DARK, TRIM, [0, .6, 1]);
    for (const x of [.3, .45, .6]) W.tube([[x, 1.045, -.545], [x, 1.05, -.535]], .045, LAMP, 9, 9);
    W.helm(.45, .97, -.42, .16, .5); W.tube([[.45, .97, -.42], [.45, .94, -.55]], .02, DARK, TRIM, 6);
    W.tube([[.84, .82, -.45], [.84, 1.0, -.5]], .016, BLACK, TRIM, 5); W.block(.8, .89, .7, .82, -.55, -.35, DARK);
    bucket(W, .45, floor, .04, CREAM); bucket(W, -.5, floor, .04, CREAM);
    // Windscreen: three curved panes in a steel frame.
    const base = [], head = [];
    for (let i = 0; i <= 10; i++) { const t = i / 5 - 1, q = abs(t) ** 3; base.push([t * .98, y0 + .2 - .16 * q, z0 - .34 + q * .72]); head.push([t * .84, y0 + .66 - .12 * q, z0 + .02 + q * .62]) }
    W.sheet([base, head], GLASS, TRIM, p => [p[0], .6, p[2] - .4]);
    W.sheet([base.map(p => [p[0] * .99, p[1], p[2] + .008]), head.map(p => [p[0] * .99, p[1], p[2] + .008])], GLASS, TRIM, p => [-p[0], -.6, .4 - p[2]]);
    W.tube(base, .018, DARK, TRIM, 5); W.tube(head, .016, STEEL, TRIM, 5);
    for (const i of [0, 3, 7, 10]) W.tube([base[i], head[i]], .014, STEEL, TRIM, 5, 0);
    // Sunpad, hatch, anchor and lights on the foredeck.
    for (const x of [-.33, .33]) W.loft([0, .05, .085].map((h, q) => W.plan([0, .6 - q * .03, .95 - q * .03, -1.72, .35, x]).map(p => [p[0], deck(p[2], p[0] / G(p[2])[0])[1] + h, p[2]])), CREAM, TRIM, 2);
    W.stack([[1.18, .42, .4, -2.62, .5], [1.225, .4, .38, -2.62, .5]], PANE);
    W.tube([[0, 1.18, -3.1], [0, 1.2, -3.66]], .03, STEEL, TRIM, 6); W.tube([[0, 1.14, -3.4], [0, 1.1, -3.7], [0, .98, -3.74]], .02, GREY, TRIM, 5);
    for (const [s, c, w] of [[-1, RED, TAIL], [1, hex(0x1fae5a), GREEN]]) W.block(min(s * .03, s * .1), max(s * .03, s * .1), 1.2, 1.26, -3.36, -3.26, c, w);
    // Arch with an all-round light, a whip aerial and the flag.
    W.tube([[-1.0, .9, 1.62], [-.98, 1.75, 1.86], [-.8, 2.02, 1.94], [0, 2.1, 1.96], [.8, 2.02, 1.94], [.98, 1.75, 1.86], [1.0, .9, 1.62]], .026, STEEL, TRIM, 7);
    W.tube([[0, 2.1, 1.96], [0, 2.32, 1.96]], .014, STEEL, TRIM, 5); W.tube([[0, 2.32, 1.96], [0, 2.4, 1.96]], .03, LAMP, HEAD, 7);
    W.tube([[.72, 2.04, 1.94], [.74, 3.3, 2.2]], .008, WHITE, TRIM, 4);
    flag(W, -.9, .9, 2.8, .8);
    // A coil of rope and two fenders on the side deck.
    W.tube(Array.from({ length: 14 }, (_, i) => [-.72 + .12 * cos(i * PI / 7), floor + .03, 1.55 + .12 * sin(i * PI / 7)]), .025, CREAM, TRIM, 5, 0, true);
    for (const z of [-.1, 1.25]) { const x = -G(z)[0] - .08; W.tube([[x, .28, z], [x, .36, z], [x, .72, z], [x, .8, z]], [.03, .085, .085, .03], hex(0x2f5f80), TRIM, 8); W.tube([[x, .8, z], [x + .1, .94, z]], .008, CREAM, TRIM, 4) }
    // Registration on the bow.
    for (const s of [-1, 1]) W.mark([.19, .47].map(f => [0, .12, .25, .37, .5, .62, .75, .87, 1].map(t => { const z = s < 0 ? lerp(-2.35, -1.25, t) : lerp(-1.25, -2.35, t); let i = 1; while (S[i][0] < z) i++; const a = S[i - 1], b = S[i], q = (z - a[0]) / (b[0] - a[0]); return topside(a.map((v, k) => lerp(v, b[k], q)), f, s) })), [0, 0, 1, 1], [s, .1, 0]);
    return { body: W.finish(), marks: 'matricula', engines: [{ at: [0, .62, 2.93], geometry: outboard(1.02, FULL, STEEL) }], paint: 0x24707a, cowl: 0x25292c }
  },

  // The Remedios: a wooden boat of ten metres and a half that fishes close to
  // the shore. Wheelhouse forward, open behind; the working deck is aft, clear
  // enough for the people of the story to stand on it (floor at .5).
  pesquero() {
    const W = workshop(), BLUE = hex(0x1f5f7a), DECK = hex(0x8d7350), HOUSE = hex(0xf0ede2), NET = hex(0x2f7d6b), RUST = hex(0x8a4a2f);
    const S = smooth([[-5.3, -4.5, .4, .02, .62, .03, 2.0], [-4.9, -4.1, -.3, .24, .46, .66, 1.88], [-3.8, -3.5, -.68, .78, .2, 1.24, 1.66], [-2, -2, -.84, 1.22, .05, 1.6, 1.42], [1, 1, -.88, 1.36, 0, 1.72, 1.28], [4.9, 4.9, -.7, 1.2, .1, 1.5, 1.36]], 3);
    boatHull(W, S, { side: WHITE, bottom: FOUL, rub: BLUE, rubR: .055 });
    const G = z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = (z - a[0]) / (b[0] - a[0]); return [lerp(a[5], b[5], t), lerp(a[6], b[6], t)] };
    const floor = .5, z0 = -2.75, z1 = 4.72, side = z => G(z)[0] - .13;
    // Foredeck, with its low toe rail.
    const fore = S.filter(s => s[0] < z0 - .05).map(s => s[0]).concat(z0), X = [-1, -.6, 0, .6, 1];
    W.sheet(fore.map(z => X.map(x => { const [w, y] = G(z); return [x * w * .97, y - .12 + (1 - x * x) * .05, z] })), DECK, TRIM, [0, 1, 0]);
    // Bulwarks: their cap, the inside and the deck in planks.
    const zs = [z0, -1.5, 0, 1.5, 3, z1];
    for (const s of [-1, 1]) {
      W.sheet(S.map(p => { const [w, y] = [p[5], p[6]]; return [[s * (w + .02), y + .015, p[0]], [s * max(0, w - .14), y + .015, p[0]]] }), BLUE, TRIM, [0, 1, 0]);
      W.sheet(zs.map(z => [[s * side(z), G(z)[1] + .01, z], [s * (side(z) - .05), floor, z]]), HOUSE, TRIM, [-s, 0, 0]);
      W.sheet(fore.map(z => { const [w, y] = G(z); return [[s * max(.01, w - .13), y + .01, z], [s * max(.01, w - .13), y - .13, z]] }), HOUSE, TRIM, [-s, 0, 0]);
      cleat(W, s * 1.4, 1.36, 3.9); cleat(W, s * 1.05, 1.58, -3.6);
      // Tyres over the side.
      for (const z of [-1.2, 1.4, 3.6]) W.tube(Array.from({ length: 10 }, (_, i) => [s * (G(z)[0] + .1), .78 + .27 * sin(i * PI / 5), z + .27 * cos(i * PI / 5)]), .075, BLACK, TRIM, 6, 0, true)
    }
    for (let i = 0; i < 12; i++) { const w = 1.27, a = -w + 2 * w * i / 12, b = a + 2 * w / 12; W.quad([a, floor, z0], [b - .012, floor, z0], [b - .012, floor, z1], [a, floor, z1], i % 2 ? DECK : DECK.map(v => v * .88), TRIM, [0, 1, 0]) }
    W.quad([-1.27, floor - .01, z0], [1.27, floor - .01, z0], [1.27, floor - .01, z1], [-1.27, floor - .01, z1], BLACK, TRIM, [0, 1, 0]);
    { const w = side(z0), y = G(z0)[1] - .1; W.quad([-w, floor, z0], [w, floor, z0], [w, y, z0], [-w, y, z0], HOUSE, TRIM, [0, 0, 1]) }
    { const w = side(z1), y = G(z1)[1]; W.quad([-w, floor, z1], [w, floor, z1], [w, y, z1], [-w, y, z1], HOUSE, TRIM, [0, 0, -1]); W.block(-w - .12, w + .12, y - .02, y + .02, z1, 4.93, BLUE) }
    // Wheelhouse: front, sides with a window each, open towards the deck.
    const a = -.92, b = .92, f = -2.7, r = -.95, sill = 1.72, top = 2.5, roof = 2.72;
    W.block(a, b, floor, sill, f, f + .07, HOUSE); W.block(a, b, top, roof, f, f + .07, HOUSE);
    for (const x of [a, -.32, .25, b - .07]) W.block(x, x + .07, sill, top, f, f + .07, HOUSE);
    for (const [p, q] of [[a + .07, -.32], [-.25, .25], [.32, b - .07]]) { W.quad([p, sill, f + .03], [q, sill, f + .03], [q, top, f + .03], [p, top, f + .03], GLASS, TRIM, [0, 0, -1], 'glass'); W.quad([p, sill, f + .04], [q, sill, f + .04], [q, top, f + .04], [p, top, f + .04], GLASS, TRIM, [0, 0, 1], 'glass') }
    for (const s of [-1, 1]) {
      const p = s < 0 ? a : b - .07, q = p + .07, o = s < 0 ? a : b, i = s < 0 ? q : p;
      W.block(p, q, floor, sill, f, r, HOUSE); W.block(p, q, top, roof, f, r, HOUSE);
      for (const z of [f, -1.75, r - .1]) W.block(p, q, sill, top, z, z + .1, HOUSE);
      for (const [u, v] of [[f + .1, -1.75], [-1.65, r - .1]]) { W.quad([o - s * .03, sill, u], [o - s * .03, sill, v], [o - s * .03, top, v], [o - s * .03, top, u], GLASS, TRIM, [s, 0, 0], 'glass'); W.quad([i + s * .02, sill, u], [i + s * .02, sill, v], [i + s * .02, top, v], [i + s * .02, top, u], GLASS, TRIM, [-s, 0, 0], 'glass') }
      W.block(min(o, o + s * .012), max(o, o + s * .012), 1.42, 1.54, f + .02, r, BLUE)
    }
    W.block(a - .1, b + .1, roof, roof + .07, f - .16, r + .22, BLUE); W.block(a, b, roof - .02, roof, f, r, HOUSE);
    // Helm: a shelf under the glass with wheel, throttle, compass, radio and dials.
    W.block(a + .07, b - .07, 1.38, 1.44, f + .07, f + .5, TEAK); W.block(-.3, .3, floor, 1.38, f + .07, f + .36, TEAK);
    W.helm(0, 1.42, f + .62, .25, .25); W.tube([[0, 1.42, f + .62], [0, 1.4, f + .4]], .025, STEEL, TRIM, 6);
    W.tube([[-.05, 1.46, f + .24], [-.05, 1.53, f + .24]], .08, DARK, TRIM, 10); W.tube([[-.05, 1.53, f + .24], [-.05, 1.535, f + .24]], .06, LAMP, TRIM, 10);
    W.block(.42, .74, 1.44, 1.6, f + .1, f + .34, DARK); W.block(.46, .62, 1.49, 1.56, f + .34, f + .345, LAMP); W.tube([[.38, 1.4, f + .5], [.38, 1.58, f + .44]], .018, STEEL, TRIM, 5); W.tube([[.38, 1.58, f + .44], [.38, 1.62, f + .43]], .035, RED, TRIM, 6);
    W.block(-.72, -.5, 1.44, 1.62, f + .14, f + .32, hex(0x31424c));
    // A stool, and the hatch of the engine, in the middle of the deck.
    W.tube([[0, floor, -1.32], [0, 1.02, -1.32]], .035, STEEL, TRIM, 6); W.stack([[1.02, .36, .32, -1.32, .8], [1.08, .38, .34, -1.32, .8]], hex(0x4a3524));
    W.block(-.55, .55, floor, .66, -.35, .75, HOUSE); W.block(-.58, .58, .66, .7, -.38, .78, DECK); W.tube([[-.1, .73, .2], [.1, .73, .2]], .014, STEEL, TRIM, 5);
    // Mast on the roof with a boom, stays, lights; a hauler to starboard.
    W.tube([[0, roof, -1.1], [0, 5.3, -1.1]], [.06, .035], hex(0xb98d56), TRIM, 7);
    W.tube([[0, 3.3, -1.05], [0, 4.4, 2.4]], [.045, .03], hex(0xb98d56), TRIM, 6);
    for (const q of [[[0, 5.2, -1.1], [0, 1.98, -5.2]], [[0, 5.2, -1.1], [0, 4.4, 2.4]], [[0, 5.0, -1.1], [-1.5, 1.38, 1]], [[0, 5.0, -1.1], [1.5, 1.38, 1]], [[0, 4.4, 2.4], [0, 1.2, 2.4]]]) W.tube(q, .009, DARK, TRIM, 4, 0);
    W.tube([[0, 5.3, -1.1], [0, 5.42, -1.1]], .045, LAMP, HEAD, 7); W.block(-.09, .09, roof + .07, roof + .2, r + .02, r + .16, LAMP, HEAD);
    for (const [s, c, w] of [[-1, RED, TAIL], [1, hex(0x1fae5a), GREEN]]) W.block(min(s * .94, s * 1.02), max(s * .94, s * 1.02), roof + .08, roof + .18, f + .1, f + .24, c, w);
    W.stack([[floor, .34, .34, 1.7, .4, 1.15], [1.25, .28, .28, 1.7, .4, 1.15]], BLUE); W.tube([[1.05, 1.42, 1.7], [1.42, 1.42, 1.7]], [.2, .14, .2], STEEL, TRIM, 12);
    // Nets in a heap to port, their floats, crates, a coil and two buoys.
    W.stack([[floor, 1.1, 1.5, 3.55, .8, -.72], [.78, 1.0, 1.35, 3.55, .8, -.72], [.98, .6, .8, 3.6, .9, -.7], [1.04, .2, .3, 3.6, 1, -.7]], (i, j) => (i + j) % 3 ? NET : NET.map(v => v * .8));
    for (let i = 0; i < 7; i++) { const q = i * .9, x = -.72 + .47 * cos(q), z = 3.55 + .62 * sin(q); W.tube([[x - .05, .82, z], [x + .05, .82, z]], [.05, .06], hex(0xd9702e), TRIM, 6) }
    for (const [x, y, c] of [[.85, floor, 0x2f7f8f], [.85, floor + .24, 0xd9b23a]]) { W.block(x - .3, x + .3, y, y + .03, 3.5, 3.95, hex(c)); for (const s of [0, 1]) { W.block(x - .3 + s * .57, x - .27 + s * .57, y, y + .22, 3.5, 3.95, hex(c)); W.block(x - .3, x + .3, y, y + .22, 3.5 + s * .42, 3.53 + s * .42, hex(c)) } }
    W.tube(Array.from({ length: 26 }, (_, i) => [.72 + (.2 - i * .002) * cos(i * .75), floor + .03 + i * .003, 2.75 + (.2 - i * .002) * sin(i * .75)]), .026, CREAM, TRIM, 5);
    for (const x of [-.4, .1]) W.tube([[x, 1.6, -4.1 + x * .2], [x, 1.7, -4.1 + x * .2], [x, 1.95, -4.1 + x * .2], [x, 2.02, -4.1 + x * .2]], [.05, .2, .2, .04], hex(0xe2602a), TRIM, 9);
    W.tube([[0, 1.9, -4.95], [0, 1.95, -5.45]], .04, STEEL, TRIM, 6); W.tube([[0, 1.85, -5.2], [0, 1.4, -5.3], [0, 1.2, -5.15]], .025, RUST, TRIM, 5);
    // The name on both bows, and the registration below it.
    for (const s of [-1, 1]) for (const [q, uv] of [[[.56, .84], [0, .5, 1, 1]], [[.36, .52], [0, 0, 1, .5]]]) W.mark(q.map(v => Array.from({ length: 10 }, (_, k) => { const t = k / 9, e = uv[1] ? [-4.3, -2.1] : [-3.9, -2.4], z = s < 0 ? lerp(e[1], e[0], 1 - t) : lerp(e[1], e[0], t); let i = 1; while (S[i][0] < z) i++; const A = S[i - 1], B = S[i], u = (z - A[0]) / (B[0] - A[0]); return topside(A.map((m, j) => lerp(m, B[j], u)), v, s) })), uv, [s, .15, 0]);
    flag(W, 0, 1.36, 4.75, .8);
    return { body: W.finish(), marks: 'remedios', paint: 0x1f5f7a }
  },

  // The long inflatable of the smugglers: dark collar, four big outboards,
  // rows of straddle seats and cans of petrol lashed to the deck.
  semirrigida() {
    const W = workshop();
    const S = smooth([[-4.75, -4.0, .5, .02, .68, .04, .86], [-4.2, -3.6, .1, .22, .5, .4, .8], [-3.0, -2.8, -.2, .62, .3, .82, .68], [-1, -1, -.34, .9, .14, 1.0, .56], [1.6, 1.6, -.38, .95, .08, 1.02, .5], [4.45, 4.45, -.36, .95, .06, 1.02, .5]], 4);
    boatHull(W, S, { side: hex(0x2b3134), bottom: hex(0x1d2326), rub: BLACK });
    // The collar: straight sides that close at a raised bow, cones aft.
    const half = [[1.2, .62, 5.2, .05], [1.22, .62, 4.95, .2], [1.24, .62, 4.55, .3], [1.27, .62, 2.6, .31], [1.28, .62, .6, .31], [1.26, .65, -1.2, .31], [1.18, .72, -2.5, .305], [.98, .82, -3.6, .3], [.64, .93, -4.45, .295], [.26, 1.0, -4.95, .29]];
    const path = [...half.map(p => p), [0, 1.02, -5.06, .29], ...half.slice().reverse().map(([x, y, z, r]) => [-x, y, z, r])];
    const fine = [];
    for (let i = 0; i < path.length - 1; i++) { fine.push(path[i]); if (i > 1 && i < path.length - 3) fine.push(path[i].map((v, k) => (v + path[i + 1][k]) / 2)) }
    fine.push(path.at(-1));
    W.tube(fine.map(p => p.slice(0, 3)), fine.map(p => p[3]), (i, j) => i % 6 === 3 ? hex(0x3d4346) : TUBE, TRIM, 14);
    for (const s of [-1, 1]) {
      const line = half.slice(2, 9);
      // Rubbing strake, grab rope in swags and lifting handles.
      W.tube(line.map(([x, y, z, r]) => [s * (x + r * .985), y - .02, z]), .035, BLACK, TRIM, 6);
      for (let k = 0; k < 7; k++) { const a = 3.7 - k * .95, rope = []; for (let i = 0; i <= 4; i++) { const z = a - .9 * i / 4; rope.push([s * (1.27 + .245 - max(0, -z - 1.6) * .1), .87 - .07 * sin(i * PI / 4) + max(0, -z - 1.2) * .06, z]) } W.tube(rope, .012, CREAM, TRIM, 4) }
      for (const z of [2.9, -.4]) W.block(min(s * 1.2, s * 1.34), max(s * 1.2, s * 1.34), .92, .955, z - .12, z + .12, BLACK)
    }
    // Deck with ribs, bow locker and samson post.
    W.quad([-1.02, .5, 4.4], [1.02, .5, 4.4], [1.0, .5, -2.6], [-1.0, .5, -2.6], hex(0x646b6a), TRIM, [0, 1, 0]);
    W.quad([-1.0, .5, -2.6], [1.0, .5, -2.6], [.42, .62, -4.3], [-.42, .62, -4.3], hex(0x646b6a), TRIM, [0, 1, 0]);
    for (let z = -2.4; z < 4.3; z += .42) W.block(-.94, .94, .5, .512, z, z + .05, hex(0x535a5a));
    W.stack([[.5, 1.2, .8, -3.0, .4], [.78, 1.15, .75, -3.0, .4], [.84, 1.0, .62, -3.0, .5]], RUBBER);
    W.tube([[0, .84, -3.45], [0, 1.12, -3.45]], .04, STEEL, TRIM, 7); W.tube([[-.13, 1.04, -3.45], [.13, 1.04, -3.45]], .025, STEEL, TRIM, 6);
    // Steering console: screens, wheel, throttles, windscreen and grab rail.
    W.loft([[.5, .86, .66, .02], [.95, .84, .62, 0], [1.24, .82, .56, -.02], [1.42, .74, .3, -.12]].map(([y, w, d, z]) => W.plan([y, w, d, z, .28])), DARK);
    W.quad([-.35, 1.26, .245], [.35, 1.26, .245], [.32, 1.41, .04], [-.32, 1.41, .04], BLACK, TRIM, [0, 1, 1]);
    for (const [a, b] of [[-.3, -.04], [.02, .28]]) W.quad([a, 1.29, .222], [b, 1.29, .222], [b, 1.39, .085], [a, 1.39, .085], SCREEN, TRIM, [0, 1, 1]);
    W.helm(0, 1.17, .4, .18, .35); W.tube([[0, 1.17, .4], [0, 1.15, .24]], .022, DARK, TRIM, 6);
    for (const x of [.27, .31, .35]) W.tube([[x, 1.2, .3], [x, 1.36, .36]], .012, STEEL, TRIM, 5);
    W.sheet([[-.4, -.2, 0, .2, .4].map(x => [x, 1.4, -.24 + x * x * .5]), [-.36, -.18, 0, .18, .36].map(x => [x, 1.78, -.06 + x * x * .5])], GLASS, TRIM, [0, .3, -1]);
    W.sheet([[-.4, -.2, 0, .2, .4].map(x => [x, 1.4, -.235 + x * x * .5]), [-.36, -.18, 0, .18, .36].map(x => [x, 1.78, -.055 + x * x * .5])], GLASS, TRIM, [0, -.3, 1]);
    W.tube([[-.5, .5, -.2], [-.5, 1.5, -.18], [-.42, 1.84, -.06], [.42, 1.84, -.06], [.5, 1.5, -.18], [.5, .5, -.2]], .02, STEEL, TRIM, 6);
    // Straddle seats: the pilot's, and two pairs behind.
    for (const [x, z] of [[0, .98], [-.48, 1.95], [.48, 1.95], [-.48, 2.75], [.48, 2.75]]) {
      W.stack([[.5, .34, .66, z, .3, x], [.86, .28, .6, z, .3, x]], RUBBER);
      cushion(W, x, .86, z, .32, .66, .12, BLACK);
      W.stack([[.98, .34, .1, z + .3, .5, x], [1.28, .32, .1, z + .36, .5, x], [1.34, .24, .06, z + .37, .8, x]], BLACK);
      W.tube([[x - .15, 1.0, z - .3], [x - .15, 1.24, z - .32], [x + .15, 1.24, z - .32], [x + .15, 1.0, z - .3]], .014, STEEL, TRIM, 5)
    }
    // Petrol cans, tied down.
    const cans = [[-.72, -1.1], [-.3, -1.1], [.3, -1.1], [.72, -1.1], [-.72, -1.55], [-.3, -1.5], [.3, -1.55], [.72, -1.5], [-.7, 3.5], [-.24, 3.5], [.24, 3.5], [.7, 3.5]];
    cans.forEach(([x, z], i) => {
      const c = [RED, hex(0x2c5f94), RED, hex(0xc9c7b8)][i % 4];
      W.stack([[.51, .3, .36, z, .3, x], [.56, .34, .4, z, .3, x], [.92, .34, .4, z, .3, x], [.98, .22, .3, z, .4, x]], c);
      W.tube([[x - .06, .98, z + .08], [x - .06, 1.03, z + .04], [x - .06, 1.03, z - .1], [x - .06, .98, z - .12]], .016, c, TRIM, 5); W.tube([[x + .07, .97, z - .06], [x + .07, 1.02, z - .06]], .035, BLACK, TRIM, 7)
    });
    for (const z of [-1.1, -1.52, 3.5]) W.tube([[-1, .56, z], [-.92, .97, z], [0, 1.0, z], [.92, .97, z], [1, .56, z]], .014, ORANGE, TRIM, 4);
    // Aft frame with lights and aerials.
    W.tube([[-.98, .5, 4.0], [-.98, 1.6, 3.9], [-.8, 1.86, 3.86], [.8, 1.86, 3.86], [.98, 1.6, 3.9], [.98, .5, 4.0]], .03, STEEL, TRIM, 7);
    W.stack([[1.88, .3, .3, 3.86, 1, .3], [1.98, .3, .3, 3.86, 1, .3], [2.03, .16, .16, 3.86, 1, .3]], WHITE);
    for (const x of [-.6, -.45]) W.tube([[x, 1.86, 3.86], [x, 3.1, 4.05]], .008, BLACK, TRIM, 4);
    for (const x of [-.2, .02]) W.block(x - .07, x + .07, 1.89, 1.97, 3.8, 3.9, LAMP, HEAD);
    W.block(-1.02, 1.02, .5, .82, 4.25, 4.45, RUBBER);
    return { body: W.finish(), engines: [-.84, -.28, .28, .84].map(x => ({ at: [x, .72, 4.44], geometry: outboard(1.16, FULL, hex(0x8f969a)) })), paint: 0x3a4043, cowl: 0x16181a }
  },

  // Fast patrol boat of the Guardia Civil: white, green bow behind the flag.
  patrullera() {
    const W = workshop();
    const S = smooth([[-7.3, -5.9, .75, .03, 1.0, .06, 2.02], [-6.6, -5.3, .1, .42, .8, .9, 1.94], [-5, -4.4, -.3, 1.05, .5, 1.62, 1.78], [-2.5, -2.4, -.5, 1.55, .24, 1.96, 1.6], [1, 1, -.55, 1.72, .12, 2.02, 1.42], [5.9, 5.9, -.5, 1.68, .08, 1.94, 1.32]], 5);
    boatHull(W, S, { open: true, bottom: hex(0x20272a), rubR: .06, rub: hex(0x2c3331) });
    const at = z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = (z - a[0]) / (b[0] - a[0]); return a.map((v, k) => lerp(v, b[k], t)) };
    // Topsides carry the livery, from the stern (left) to the bow on starboard.
    const span = S.map(s => s[0]), z0 = span[0], z1 = span.at(-1);
    for (const s of [-1, 1]) {
      const zs = s > 0 ? span.slice().reverse() : span;
      for (let i = 1; i < zs.length; i++) {
        const [a, b] = [zs[i - 1], zs[i]], u = z => s > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0), v = s > 0 ? .5 : 0;
        W.mark([0, .25, .5, .75, 1].map(f => [topside(at(a), f, s), topside(at(b), f, s)]), [u(a), v, u(b), v + .5], [s, .15, 0])
      }
      // Bulwark rail on stanchions, up to the pulpit.
      const rail = [[5.6, .66], [3, .68], [0, .7], [-2.5, .74], [-4.8, .8], [-6.4, .84], [-7.2, .86]].map(([z, h]) => { const q = at(z); return [s * max(.02, q[5] - .1), q[6] + h, z] });
      W.tube(rail, .022, STEEL, TRIM, 6); W.tube(rail.slice(2).map(p => [p[0], p[1] - .34, p[2]]), .012, STEEL, TRIM, 5);
      for (let z = 5.4; z > -7; z -= 1.15) { const q = at(z), h = lerp(.66, .85, (5.6 - z) / 12.8); W.tube([[s * (q[5] - .1), q[6], z], [s * (q[5] - .1), q[6] + h, z]], .016, STEEL, TRIM, 5, 0) }
      for (const z of [4.9, 0, -5.2]) cleat(W, s * (at(z)[5] - .22), at(z)[6], z);
      for (const z of [3.1]) { const x = s * (at(z)[5] + .16); W.tube([[x, .72, z], [x, .82, z], [x, 1.3, z], [x, 1.4, z]], [.04, .13, .13, .04], hex(0x24282a), TRIM, 9) }
    }
    // Deck in grey non-slip, cambered forward.
    W.sheet(S.map(s => [-1, -.6, 0, .6, 1].map(x => [x * s[5], s[6] + .06 * (1 - x * x), s[0]])), DECK, TRIM, [0, 1, 0]);
    const y = z => at(z)[6];
    // Wheelhouse: raked front, side windows, roof with an open upper helm.
    const Y = 1.45, R = (h, w, za, zb, r = .3) => W.plan([Y + h, w, zb - za, (za + zb) / 2, r], 3);
    const rings = [R(0, 3.0, -3.5, 2.6), R(.62, 2.96, -3.2, 2.6), R(1.38, 2.6, -1.9, 2.45), R(1.5, 2.5, -1.85, 2.42)];
    W.loft(rings, (i) => i === 1 ? hex(0xe9eae6) : WHITE);
    const n = rings[0].length;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = rings[1][j], b = rings[1][k], c = rings[2][k], d = rings[2][j], l = hypot(b[0] - a[0], b[2] - a[2]);
      const out = [(a[0] + b[0]) / 2, .3, (a[2] + b[2]) / 2 + .4];
      if (l > 4) { for (let q = 0; q < 4; q++) { const L = (p, r, t) => p.map((v, m) => lerp(v, r[m], t)); if (q === 0 && out[0] || true) W.pane(L(a, b, q / 4), L(a, b, (q + 1) / 4), L(d, c, (q + 1) / 4), L(d, c, q / 4), .09, PANE, [Math.sign(a[0]), .2, 0]) } }
      else if (a[2] < -2 && l > 1) for (let q = 0; q < 3; q++) { const L = (p, r, t) => p.map((v, m) => lerp(v, r[m], t)); W.pane(L(a, b, q / 3), L(a, b, (q + 1) / 3), L(d, c, (q + 1) / 3), L(d, c, q / 3), .07, PANE, [0, .6, -1]) }
    }
    for (const x of [-.45, .45]) W.tube([[x, Y + .7, -3.13], [x + .2, Y + 1.2, -2.27]], .012, BLACK, TRIM, 4);
    // Upper helm: coaming, screen, two seats, wheel.
    const T = Y + 1.5;
    W.loft([[T, 2.3, 2.6, .5], [T + .46, 2.34, 2.62, .5]].map(([h, w, d, z]) => W.plan([h, w, d, z, .35], 3)), WHITE, TRIM, 0);
    W.loft([[T, 2.2, 2.5, .5], [T + .46, 2.24, 2.52, .5]].map(([h, w, d, z]) => W.plan([h, w, d, z, .35], 3).reverse().map(p => p)), null);
    W.sheet([[-1.05, -.6, 0, .6, 1.05].map(x => [x, T + .46, -.8 + x * x * .24]), [-.98, -.56, 0, .56, .98].map(x => [x, T + .82, -.62 + x * x * .24])], PANE, TRIM, [0, .3, -1]);
    W.sheet([[-1.05, -.6, 0, .6, 1.05].map(x => [x, T + .46, -.79 + x * x * .24]), [-.98, -.56, 0, .56, .98].map(x => [x, T + .82, -.61 + x * x * .24])], PANE, TRIM, [0, -.3, 1]);
    W.block(-.95, .95, T, T + .5, -.7, -.42, GEL); W.helm(.4, T + .5, -.32, .17, .6);
    for (const x of [-.4, .4]) bucket(W, x, T - .06, .34, SEAT);
    // Mast: raked arch with radar, dome, aerials, horn and camera.
    for (const s of [-1, 1]) W.tube([[s * 1.12, T + .1, 1.75], [s * .95, T + 1.1, 1.95], [s * .55, T + 1.5, 2.02]], .055, WHITE, TRIM, 7);
    W.block(-1.0, 1.0, T + 1.08, T + 1.16, 1.75, 2.15, WHITE); W.block(-.62, .62, T + 1.47, T + 1.54, 1.82, 2.22, WHITE);
    W.stack([[T + 1.54, .34, .34, 2.02, 1, .38], [T + 1.7, .36, .36, 2.02, 1, .38], [T + 1.86, .2, .2, 2.02, 1, .38]], WHITE, TRIM, 3, 3);
    W.tube([[-.25, T + 1.54, 2.02], [-.25, T + 1.74, 2.02]], .08, GEL, TRIM, 8);
    W.tube([[0, T + 1.54, 2.1], [0, T + 2.5, 2.2]], .03, WHITE, TRIM, 6); W.tube([[-.3, T + 2.1, 2.15], [.3, T + 2.1, 2.15]], .018, WHITE, TRIM, 5);
    for (const [x, h] of [[-.95, 3.2], [.95, 3.4], [-.62, 2.6]]) W.tube([[x, T + 1.16, 1.95], [x * 1.04, T + h, 2.4]], .012, WHITE, TRIM, 4);
    W.tube([[0, T + 1.16, 1.7], [0, T + 1.36, 1.7]], .11, DARK, TRIM, 9); W.tube([[.8, T + 1.24, 1.72], [.8, T + 1.24, 1.5]], [.06, .1], LAMP, HEAD, 8);
    // Aft deck: engine casing, life raft, lifebelts, tow post, gate and flag.
    const A = y(4);
    W.stack([[A, 2.2, 1.7, 3.75, .15], [A + .42, 2.15, 1.65, 3.75, .15], [A + .5, 2.0, 1.5, 3.75, .2]], WHITE);
    for (const x of [-.55, .55]) W.stack([[A + .5, .8, 1.1, 3.75, .2, x], [A + .53, .78, 1.08, 3.75, .2, x]], GREY);
    W.tube([[-.5, A + .78, 3.1], [-.44, A + .78, 3.1], [.44, A + .78, 3.1], [.5, A + .78, 3.1]], [.2, .26, .26, .2], WHITE, TRIM, 12);
    for (const s of [-1, 1]) W.tube(Array.from({ length: 12 }, (_, i) => [s * 1.52, Y + .42 + .24 * sin(i * PI / 6), 2.0 + .24 * cos(i * PI / 6)]), .055, ORANGE, TRIM, 6, 0, true);
    W.tube([[0, A, 5.1], [0, A + .6, 5.1]], .06, DARK, TRIM, 8); W.tube([[-.25, A + .5, 5.1], [.25, A + .5, 5.1]], .04, DARK, TRIM, 7);
    W.stack([[.42, 3.3, .8, 6.25, .25], [.52, 3.4, .84, 6.25, .25]], GREY); flag(W, 1.4, 1.35, 5.8, 1.5);
    // Foredeck: hatches, windlass, anchor and a machine gun under a cover.
    for (const z of [-4.4]) W.stack([[y(z) + .05, .7, .7, z, .3], [y(z) + .13, .66, .66, z, .3]], WHITE);
    W.stack([[y(-6) + .04, .34, .4, -6.0, .5], [y(-6) + .24, .26, .3, -6.0, .6]], GREY); W.tube([[0, y(-6.8) + .06, -6.4], [0, y(-7) + .06, -7.5]], .05, STEEL, TRIM, 6);
    W.tube([[0, y(-5.2), -5.2], [0, y(-5.2) + .72, -5.2]], .07, GREY, TRIM, 8); W.block(-.08, .08, y(-5.2) + .72, y(-5.2) + .92, -5.45, -4.85, DARK); W.tube([[0, y(-5.2) + .84, -5.45], [0, y(-5.2) + .84, -6.35]], .03, DARK, TRIM, 6);
    for (const [s, c, w] of [[-1, RED, TAIL], [1, hex(0x1fae5a), GREEN]]) W.block(min(s * 1.28, s * 1.36), max(s * 1.28, s * 1.36), Y + 1.12, Y + 1.24, -1.0, -.8, c, w);
    return { body: W.finish(), marks: 'patrullera', paint: 0xffffff, seats: [[.4, T + .42, .28], [-.4, T + .42, .28]], lamps: [[-.32, T + 1.24, 1.95], [.32, T + 1.24, 1.95]],
      parts: { radar: { at: [-.25, T + 1.78, 2.02], geometry: (() => { const Q = workshop(); Q.stack([[0, 1.15, .1, 0, .6], [.1, 1.15, .1, 0, .6]], WHITE); return Q.finish() })() } } }
  }
};
export { boatHull, cleat, cushion, flag, topside, TEAK, DECK, FOUL, ORANGE, workshop, BUILD, SHEETS, markMaterial, smooth, bucket, WHITE, GEL, GREY, DARK, BLACK, STEEL, RED, SEAT, PANE, GLASS, LAMP, FULL, RUBBER, CREAM, canvasOf, type, hex, lerp };
