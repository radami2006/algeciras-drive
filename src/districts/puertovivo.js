import { hub, register } from '../core/hub.js';
import { elevation, orthophoto } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, sea, sin } from '../core/network.js';
import { floorObstacle, insideBuilding, insideRing, localObstacle, obstacleCell, rampObstacle, solids } from '../core/roam.js';
import { inLot } from '../roads/carpark.js';
import { ROWS } from './camiones.js';
import { lite, low } from '../core/graphics.js';
import { T, box, camera, col, cover, cylinder, mesh, pavement, quad, scene, tri } from '../scene/world.js';
import { partitionScenery, skyRegion } from '../scene/panorama.js';
import { localFrame } from '../scene/landmarks.js';
import { urbanData } from '../data/urban.js';
import { riprap } from '../scene/seawall.js';
import { CRANE, FERRY, QUAY, cranes, ferry, girder, harbour, quayEnds, quayRuns, rocky, shipDecks, workboat } from '../scene/harbour.js';
import { sunUniforms, lightGLSL } from '../scene/daylight.js';

// The working port: quay walls, container yards, a climbing route up to a
// gantry, jump ramps, the ferry that sails, trolleys, carriers, gulls and
// beacons. Positions come from OpenStreetMap (coastline in city.js, crane
// rails, piers, tanks) and were compared with the PNOA orthophoto; heights,
// colours, stacks and traffic are approximate. All company names are invented.

// ------------------------------------------------------------- material --
// One finish for everything here. uv.x: 0 plain, 0..1 container sheet,
// negative distant ground (drawn only beyond the streamed terrain), above
// 8000 chain-link fence (that range also keeps it out of the shadow pass).
function sheet() {
  // Channels, not colours: red is relief, green rust, blue white paint.
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  let s = 91;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const rib = (x, y, w, h, step) => {
    for (let i = 0; i < w; i += step) {
      g.fillStyle = `rgb(${i % (2 * step) ? 150 : 205},0,0)`;
      g.fillRect(x + i, y, step, h)
    }
    g.fillStyle = '#6e0000'; g.fillRect(x, y, w, 3); g.fillRect(x, y + h - 4, w, 4);
    g.fillStyle = '#d20000'; g.fillRect(x, y + 3, w, 2);
    g.fillStyle = '#7c0000'; g.fillRect(x, y, 3, h); g.fillRect(x + w - 3, y, 3, h)
  };
  const rust = (x, y, w, h, n) => {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const X = x + r() * w, l = 4 + r() * h * .6, f = g.createLinearGradient(0, y, 0, y + l);
      f.addColorStop(0, `rgb(0,${floor(90 + r() * 150)},0)`);
      f.addColorStop(1, 'rgb(0,0,0)');
      g.fillStyle = f;
      g.fillRect(X, y, 1 + r() * 4, l)
    }
    g.globalCompositeOperation = 'source-over'
  };
  ['VELAMAR', 'ORZALÍN', 'BRUMASUR', 'TARAJE 9', 'KORDEMAR', 'LUNAVANTE', 'PONTOLÁN', 'GALIMAR'].forEach((name, i) => {
    const x = i % 2 * 256, y = floor(i / 2) * 64;
    rib(x, y, 256, 64, 4);
    rust(x, y, 256, 64, 26);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgb(0,0,235)';
    g.font = (i % 3 === 1 ? 'italic ' : '') + 'bold 34px Arial';
    g.textBaseline = 'middle';
    g.fillText(name, x + (i % 2 ? 50 : 14), y + 36, 180);
    g.font = '9px Arial';
    g.fillText('LV ' + (1040 + i * 377), x + 200, y + 12);
    g.globalCompositeOperation = 'source-over'
  });
  rib(0, 256, 256, 64, 4); rust(0, 256, 256, 64, 30);
  rib(256, 256, 256, 64, 4); rust(256, 256, 256, 64, 90);
  // Doors: two leaves with lock rods. Then the roof.
  for (let k = 0; k < 2; k++) {
    const x = k * 64, y = 320;
    g.fillStyle = '#b40000'; g.fillRect(x, y, 64, 64);
    g.fillStyle = '#600000';
    for (const u of [0, 31, 61]) g.fillRect(x + u, y, 3, 64);
    g.fillRect(x, y, 64, 3); g.fillRect(x, y + 60, 64, 4);
    g.fillStyle = '#e60000';
    for (const u of [10, 22, 42, 54]) g.fillRect(x + u, y + 3, 2, 57);
    g.fillStyle = '#780000';
    for (const u of [8, 40]) g.fillRect(x + u, y + 36, 16, 3);
    rust(x, y, 64, 64, k ? 40 : 10)
  }
  rib(128, 320, 128, 64, 4); rust(128, 320, 128, 64, 34);
  const t = new T.CanvasTexture(c);
  t.anisotropy = low ? 1 : 6;
  t.flipY = false;
  return t
}

const yardFinish = new T.ShaderMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  uniforms: { ...sunUniforms, atlas: { value: sheet() }, aerial: { value: orthophoto }, region: { value: skyRegion } },
  vertexShader: `
    varying vec3 pigment,vStreetPos,vFine;
    varying vec2 vuv;
    void main(){
      vec4 p=vec4(position,1.);
      pigment=color;
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      #ifdef USE_INSTANCING_COLOR
        pigment*=instanceColor;
      #endif
      vStreetPos=(modelMatrix*p).xyz;
      vuv=uv;
      vec3 rel=vFine=vStreetPos-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec3 pigment;
    varying vec2 vuv;
    uniform sampler2D atlas,aerial;
    uniform vec3 region;
    ${lightGLSL}
    void main(){
      float d=distance(vStreetPos,cameraPosition);
      vec3 base=pigment;
      if(vuv.x>8000.){
        vec2 q=vec2(vuv.x-8192.,vuv.y)*6.;
        vec2 g=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);
        if(min(g.x,g.y)>.07+d*.0016 || d>150.) discard;
      } else if(vuv.x<0.){
        vec2 s=abs(vStreetPos.xz-region.xy);
        if(max(s.x,s.y)<region.z-20.) discard;
        vec3 a=texture2D(aerial,(vStreetPos.xz+vec2(10563.,9243.))/vec2(20526.,24966.)).rgb;
        base=mix(base,a*a,.62);
      } else if(vuv.x>0.){
        vec3 t=texture2D(atlas,vuv).rgb;
        base=mix(base*t.r*1.45,vec3(.27,.09,.035)*(t.r+.3),t.g*.85);
        base=mix(base,vec3(.8,.78,.71)*(t.r*.7+.35),t.b);
      }
      vec3 n=normalize(cross(dFdx(vFine),dFdy(vFine)));
      if(dot(n,cameraPosition-vStreetPos)<0.) n=-n;
      float shade=d<140. ? shelter(vStreetPos,n) : 0.;
      vec3 light=skyAmbient*1.55+sunTint*max(0.,dot(n,sunVec))*.42*(1.-shade);
      light*=.86+.14*n.y;
      // Yard floodlights after dusk, stronger near the ground.
      light+=vec3(.24,.18,.11)*lampK*(1.-smoothstep(4.,46.,vStreetPos.y))*(.72+.28*n.y);
      vec3 rgb=sqrt(base*light+base*lampLight(vStreetPos)*.8);
      gl_FragColor=vec4(mix(rgb,hazeTint*vec3(1.01,1.02,1.03),1.-exp(-d*.000193)),1.);
    }`
});

// Textured faces are gathered here; plain ones use the shared builders.
let P = [], C = [], U = [], I = [];
const SIDE = [...Array(10).keys()].map(i => [i % 2 * .5 + .002, floor(i / 2) * .125 + .002, i % 2 * .5 + .498, floor(i / 2) * .125 + .123]);
const DOOR = [[.001, .626, .124, .749], [.126, .626, .249, .749]], ROOF = [.251, .626, .499, .749];
function face(a, b, c, d, k, f, uv) {
  const i = P.length / 3, v = col(k);
  for (const p of [a, b, c, d]) {
    P.push(p[0], p[1], p[2]);
    C.push(v.r * f, v.g * f, v.b * f)
  }
  U.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]);
  I.push(i, i + 1, i + 2, i, i + 2, i + 3)
}
function place(m, sector) {
  partitionScenery(m, m.geometry, sector);
  m.layers.enable(1);
  harbour.add(m);
  return m
}
function publish(sector = 420) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  P = []; C = []; U = []; I = [];
  return place(new T.Mesh(g, yardFinish), sector)
}
const plain = (sector = 420) => place(mesh(yardFinish), sector);

let seed = 4517;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const paints = [0x8f3f2c, 0x23586f, 0x2f7f74, 0xb7a988, 0x6b3331, 0xb5642f, 0xc9c5b5, 0x66717a, 0x2f4b68, 0xb98a2e, 0x4d6b43, 0x9a2f2a];
const paint = () => paints[floor(rnd() * paints.length)];
const world = (x, z, a, u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
const ring4 = (x, z, a, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].flatMap(([u, v]) => world(x, z, a, u, v));
// A solid with a flat top at absolute height y, which can be stood on.
const solidTo = (p, y) => localObstacle(p, 'building', y - elevation(p[0], p[1]));
// A level or sloping surface that can be passed under. disabled keeps cars
// from bumping into it; walkers only ask for its height.
function plank(p, x0, z0, y0, x1, z1, y1) {
  const o = rampObstacle(p, { x0, z0, x1, z1, y0, y1 });
  o.disabled = true;
  return o
}
const roadClear = (x, z, pad) => {
  const n = nearest(x, z);
  return !n || n.dist > n.s.w / 2 + pad
};
const free = pad => (x, z) => roadClear(x, z, pad) && !insideBuilding(x, z, 0) && elevation(x, z) > 1;

// ---------------------------------------------------------------- quays --
// Coping and wall follow the coastline ring, so edges are straight whatever
// the relief grid does. The coping is a floor for walkers and cars.
const OUT = 2, IN = 8;
for (const [from, to, top = QUAY] of quayRuns) for (let i = from; i < to; i++) {
  const x = sea[2 * i], z = sea[2 * i + 1], X = sea[2 * i + 2], Z = sea[2 * i + 3], L = hypot(X - x, Z - z);
  if (L < .5) continue;
  if (rocky(i)) {
    // The breakwaters carry more stone on their crown than the shore does.
    const [back, crown] = i >= 316 && i < 317 ? [7, 1.5] : i >= 366 ? [5, 1.6] : i < 311 ? [6, 1.1] : [0, .15];
    riprap(x, z, X, Z, top, back, crown);
    continue
  }
  const u = (X - x) / L, v = (Z - z) / L, turn = atan2(v, u);
  const p = (t, o, y) => [x + u * t - v * o, y, z + v * t + u * o];
  const flat = list => list.map(([t, o]) => p(t, o, 0)).flatMap(q => [q[0], q[2]]);
  // Vertices 471-478 are Llano Amarillo and its northern promenade.
  const promenade = i >= 471 && i < 478, y = top + .03, long = L > 4;
  const a = long ? -OUT : 0, b = L + (long ? OUT : 0);
  quad(p(a, OUT, -1.4), p(b, OUT, -1.4), p(b, OUT, y), p(a, OUT, y), promenade ? 0xb0a48f : 0x8d8b82, .85);
  // Weed at the waterline.
  quad(p(a, OUT + .02, -1.4), p(b, OUT + .02, -1.4), p(b, OUT + .02, .55), p(a, OUT + .02, .55), 0x394036);
  if (!long) continue;
  quad(p(a, OUT, y), p(b, OUT, y), p(b, -IN, y), p(a, -IN, y), promenade ? 0xc3a184 : 0xaaa79c);
  quad(p(a, OUT, y + .01), p(b, OUT, y + .01), p(b, OUT - .7, y + .01), p(a, OUT - .7, y + .01), 0xd0ccbd);
  if (!promenade) quad(p(a, .2, y + .012), p(b, .2, y + .012), p(b, 0, y + .012), p(a, 0, y + .012), 0xc99a24);
  for (let t = a; t < b; t += 60) floorObstacle(flat([[t, OUT], [min(b, t + 60), OUT], [min(b, t + 60), -IN], [t, -IN]]), y).fill = true;
  // Rubber fenders and mooring bollards.
  for (let t = 7; t < L - 4; t += lite ? 96 : low ? 48 : 24) {
    const f = p(t, OUT + .3, 0), k = p(t + 6 > L - 2 ? t : t + 6, OUT - .9, 0), s = .3;
    if (!promenade && (i < 318 || i >= 336)) box(f[0], .5, f[2], 1.7, 1.9, .6, 0x1b1d1f, turn);
    cylinder(k[0], k[2], y, .24, .5, 0x23282b, 6);
    box(k[0], y + .45, k[2], .95, .2, .5, 0x23282b, turn);
    localObstacle([k[0] - s, k[2] - s, k[0] + s, k[2] - s, k[0] + s, k[2] + s, k[0] - s, k[2] + s], 'guardrail').height = .65
  }
  // Steps down to the water, so a swimmer can get out.
  if (L > 90) for (let t = 40; t < L - 30; t += 170) {
    const s0 = p(t, OUT + 1, 0), s1 = p(t + 6.6, OUT + 1, 0);
    plank(flat([[t, OUT + .1], [t + 6.6, OUT + .1], [t + 6.6, OUT + 1.8], [t, OUT + 1.8]]), s0[0], s0[2], -.9, s1[0], s1[2], y);
    for (let j = 0; j < 12; j++) {
      const q = p(t + j * .55 + .28, OUT + .95, 0);
      box(q[0], -1.6, q[2], .56, .7 + (j + 1) * (y + .9) / 12, 1.7, 0x9b978b, turn)
    }
  }
}

// ------------------------------------------------------ distant ground ----
// Beyond the streamed terrain the port would dissolve into the sea.
const land = (a, b) => {
  const o = [];
  for (let i = a; i <= b; i++) o.push([sea[2 * i], sea[2 * i + 1]]);
  return o
};
const TERMINAL = land(444, 467);
const GALERA = [...land(422, 443), [33, -310], [-254, -132], [-382, -53], [-300, 120], [-230, 215]];
const ISLA = [...land(333, 404), [-130, 420], [-90, 620], [-130, 960]];
const LLANO = [...land(471, 478), [-520, -850], [-512, -400], [-480, -100]];
for (const ring of [TERMINAL, GALERA, ISLA, LLANO]) {
  const pts = ring.map(q => new T.Vector2(...q));
  for (const f of T.ShapeUtils.triangulateShape(pts, []))
    face(...[f[0], f[1], f[2], f[2]].map(k => [pts[k].x, QUAY - .1, pts[k].y]), 0x9d9b92, 1, [-1.5, 0, -1.5, 1])
}
// Concrete barriers where a road ends at the water, red and white in turn.
for (const [i, at] of quayEnds) {
  const [x, z, X, Z] = sea.slice(2 * i, 2 * i + 4), l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l;
  // o: distance from the edge towards the land.
  const p = (t, o, y) => [x + u * t + v * o, y, z + v * t - u * o], O = 1.15, y = QUAY + .02;
  for (let k = -3; k < 3; k++) {
    const t = max(0, at + k * 1.85) + .03, T = t + 1.79, c = k & 1 ? 0xb9382e : 0xe6e3d8;
    const ring = e => [[-.3, 0], [-.3, .14], [-.12, .36], [-.09, .85], [.09, .85], [.12, .36], [.3, .14], [.3, 0]].map(([o, h]) => p(e, O + o, y + h));
    const a = ring(t), b = ring(T);
    for (let j = 0; j < 7; j++) quad(a[j], b[j], b[j + 1], a[j + 1], c, [.7, .78, .84, 1.08, .98, .92, .84][j]);
    for (const e of [a, b]) { quad(e[0], e[1], e[6], e[7], c, .7); quad(e[1], e[2], e[5], e[6], c, .7); quad(e[2], e[3], e[4], e[5], c, .7) }
  }
  const s = max(0, at - 5.55), e = at + 5.55;
  const o = localObstacle([[s, O - .3], [e, O - .3], [e, O + .3], [s, O + .3]].flatMap(([t, q]) => { const w = p(t, q, 0); return [w[0], w[2]] }), 'wall');
  o.height = .87
}
publish(5000);

// --------------------------------------------------------- yard ground ----
// Grey concrete instead of paving, with stack slots and lane lines.
function zone(path, xs, zs, color) {
  cover(min(...xs), min(...zs), max(...xs), max(...zs), 'zones', { path, color })
}
function slab(points, color) {
  const path = new Path2D();
  for (const q of points) path.lineTo(...q);
  path.closePath();
  zone(path, points.map(q => q[0]), points.map(q => q[1]), color)
}
function lines(list, w, color) {
  const path = new Path2D(), xs = [], zs = [];
  for (const [a, b, c, d] of list) {
    const l = hypot(c - a, d - b) || 1, u = (d - b) / l * w / 2, v = -(c - a) / l * w / 2;
    path.moveTo(a + u, b + v);
    path.lineTo(c + u, d + v);
    path.lineTo(c - u, d - v);
    path.lineTo(a - u, b - v);
    path.closePath();
    xs.push(a, c);
    zs.push(b, d)
  }
  zone(path, xs, zs, color)
}
const APRON = '#8f8f8c', YARD = '#7b7b79', LINE = '#cfa93a';
for (const ring of [TERMINAL, GALERA, ISLA]) slab(ring, APRON);
(hub.yardGrounds ||= []).push(...[TERMINAL, GALERA, ISLA].map(r => r.flat()));
// Mapped footways cross the yards. There they are a strip of paler concrete,
// not a paved path. streetlife.js puts one entry per path in every tile it
// touches, in order, before any district adds its own.
{
  const yards = [TERMINAL, ISLA].map(r => r.flat()), galera = GALERA.flat(), seen = new Map(), strips = [];
  for (const [kind, p] of urbanData.paths) {
    const xs = p.filter((q, i) => !(i & 1)), zs = p.filter((q, i) => i & 1), n = xs.length;
    const all = yard => xs.every((x, i) => insideRing(x, zs[i], yard));
    // The first one starts at the kerb outside the yard and ends in its middle:
    // it is left out.
    const bare = kind < 3 && (p[0] === -155 && p[1] === -219.8 || yards.some(all) || all(galera) && (max(...xs) > 150 || max(...zs) < -150));
    for (let i = floor((min(...xs) - 9) / 120); i <= floor((max(...xs) + 9) / 120); i++)
      for (let j = floor((min(...zs) - 9) / 120); j <= floor((max(...zs) + 9) / 120); j++) {
        const id = i * 10000 + j, at = seen.get(id) || 0, tile = pavement.get(id);
        if (bare) tile.walks.splice(at, 1);
        else seen.set(id, at + 1)
      }
    if (bare && p[0] !== -155) for (let i = 1; i < n; i++) strips.push([xs[i - 1], zs[i - 1], xs[i], zs[i]])
  }
  lines(strips, 1.9, '#989894')
}

// ------------------------------------------------------ container stacks --
const TALL = 2.59, WIDE = 2.44, LONG = 12.19;
let stacked = 0;
function container(ox, oz, a, u, v, y, h, c, skip = {}, line = floor(rnd() * 10)) {
  const p = (i, j, k) => {
    const q = world(ox, oz, a, u + i * WIDE / 2, v + j * LONG / 2);
    return [q[0], y + k, q[1]]
  };
  const s = SIDE[line], shade = .88 + rnd() * .2;
  stacked++;
  if (!skip.left) face(p(-1, -1, 0), p(-1, 1, 0), p(-1, 1, h), p(-1, -1, h), c, shade, s);
  if (!skip.right) face(p(1, 1, 0), p(1, -1, 0), p(1, -1, h), p(1, 1, h), c, shade, s);
  if (!skip.back) face(p(1, -1, 0), p(-1, -1, 0), p(-1, -1, h), p(1, -1, h), c, shade, DOOR[line > 6 ? 1 : 0]);
  if (!skip.front) face(p(-1, 1, 0), p(1, 1, 0), p(1, 1, h), p(-1, 1, h), c, shade, DOOR[line % 2]);
  if (!skip.top) face(p(-1, -1, h), p(1, -1, h), p(1, 1, h), p(-1, 1, h), c, shade * 1.05, ROOF)
}
// Rows across (local x), slots along (local z). Hidden faces are left out and
// equal neighbours share one collision box.
function stackBlock(ox, oz, a, rows, slots, highest, busy, allowed) {
  const grid = [], du = 2.78, dv = 12.72, phase = rnd() * 9, base = elevation(ox, oz) - .04;
  for (let i = 0; i < rows; i++) {
    grid.push([]);
    for (let j = 0; j < slots; j++) {
      const wave = .5 + .5 * sin(j * .9 + phase + i * .35);
      const n = rnd() < busy * (lite ? .55 : 1) ? 1 + floor(min(.999, wave * .55 + rnd() * .6) * highest) : 0;
      // The whole footprint has to be free of buildings, not just its middle.
      const clear = n && allowed(...world(ox, oz, a, (i + .5) * du, (j + .5) * dv)) &&
        [[-1, -1], [1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0]].every(([u, v]) => !insideBuilding(...world(ox, oz, a, (i + .5) * du + u * 1.3, (j + .5) * dv + v * 6.2), 1));
      grid[i].push(clear ? n : 0)
    }
  }
  const at = (i, j) => grid[i]?.[j] ?? 0;
  for (let i = 0; i < rows; i++) {
    const u = (i + .5) * du;
    let run = 0, start = 0;
    for (let j = 0; j <= slots; j++) {
      const n = at(i, j);
      if (n !== run) {
        if (run) solidTo(ring4(ox, oz, a, u - WIDE / 2, u + WIDE / 2, start * dv + .26, j * dv - .26), base + run * TALL);
        run = n;
        start = j
      }
      const group = paint();
      for (let k = 0; k < n; k++)
        container(ox, oz, a, u, (j + .5) * dv, base + k * TALL, TALL, rnd() < .45 ? group : paint(),
          { left: at(i - 1, j) > k, right: at(i + 1, j) > k, back: at(i, j - 1) > k, front: at(i, j + 1) > k, top: k < n - 1 })
    }
  }
}

// Lanes between the yard gantry rails mapped in OpenStreetMap, at z = -587.
const laneX = [-48, -19.5, 9.5, 38, 66, 94, 123, 151, 179, 207, 236, 264];
const lane = (i, z) => laneX[i] - (z + 587) * .0376;
const bands = [[-1078, -604, 1], [-1386, -1104, 3], [-1684, -1414, 3], [-1970, -1712, 0]];
const gridLines = [];
for (const [z0, z1, first] of bands) for (let i = first; i < laneX.length; i++) {
  // One block per hundred metres or so, to follow the ground height.
  const count = Math.round((z1 - z0) / 102), len = (z1 - z0) / count, x0 = lane(i, z0), x1 = lane(i, z1);
  slab([[x0 - 11, z0], [x0 + 11, z0], [x1 + 11, z1], [x1 - 11, z1]], YARD);
  for (const s of [-10.6, 10.6]) gridLines.push([x0 + s, z0, x1 + s, z1]);
  for (let k = 0; k < count; k++) {
    const z = z0 + k * len;
    stackBlock(lane(i, z) - 10.2, z, .0376, 6, floor(len / 12.72), 5, .86, free(8))
  }
}
lines(gridLines, .35, LINE);
publish(520);

// Isla Verde: sixteen automated blocks 31 m apart, laid towards the ship.
const ivAngle = -(PI / 2 + .035), ivLines = [];
for (let i = 0; i < 16; i++) {
  const z = -160 + 30.9 * i, x = 1124 + (z + 160) * .035;
  slab([[x - 4, z + 1.5], [x + 312, z - 9.5], [x + 312, z - 35.5], [x - 4, z - 24.5]], YARD);
  ivLines.push([x - 4, z + 1.8, x + 312, z - 9.2], [x - 4, z - 25.2, x + 312, z - 36.2]);
  for (let k = 0; k < 3; k++) stackBlock(x + k * 102, z - k * 102 * .035, ivAngle, 9, 8, 5, .8, free(4))
}
lines(ivLines, .35, LINE);
publish(520);

// Containers on the ships, in tiers between the lashing bridges.
for (const { x, z, a } of shipDecks) for (let b = 0; b < 15; b++) {
  const taper = b < 1 ? 4 : b < 2 ? 5 : 7;
  for (let i = -taper; i <= taper; i++) {
    const n = max(2, floor((b < 3 ? 3 : 4.4) + rnd() * 2.4));
    for (let k = 0; k < n; k++) container(x, z, a, i * 2.72, -119.2 + 13.6 * b, 15.75 + k * TALL, TALL, paint(),
      { left: i > -taper && k < 3, right: i < taper && k < 3, top: k < n - 1 })
  }
}
publish(520);

// ---------------------------------------------------- gantries in yards ---
// Rubber-tyred gantries over the main yard, rail ones over Isla Verde.
function yardCrane(x, z, a, span, k) {
  const base = elevation(x, z), steel = k % 2 ? 0xc48a2c : 0x3f7f97, dark = 0x2b3338, h = span / 2, H = 19.5;
  localFrame(x, z, a, () => {
    for (const s of [-1, 1]) {
      box(s * h, base + 1, 0, 1.2, 1.1, 11, steel);
      for (const t of [-4.6, 4.6]) {
        box(s * h, base, t, .8, 1.3, 2.4, dark);
        girder(s * h, base + 2, t, s * h, base + H, t * .8, .42, steel)
      }
      if (!low) girder(s * h, base + 2.4, -4.6, s * h, base + H - 1, 3.6, .16, steel);
      box(0, base + H, s * 3.7, span + 2, 1.5, .9, steel)
    }
    const u = (k * 37 % 100 / 100 - .5) * (span - 7);
    box(u, base + H + 1.2, 0, 4, 1.8, 8.4, 0xe4dfcd);
    box(u + 1.6, base + H - 2.4, 2, 2, 2.3, 2, 0x203842);
    for (const q of [-1, 1]) girder(u, base + 14.4, q * 3, u, base + H, q * 3, .06, dark);
    box(u, base + 14, 0, 2.4, .5, 11.8, 0xd9a427)
  });
  for (const s of [-1, 1]) solidTo(ring4(x, z, a, s * h - .7, s * h + .7, -5.5, 5.5), base + 2.1)
}
let made = 0;
for (const [z0, z1, first] of bands) for (let i = first + 1; i < 12; i += low ? 3 : 1) {
  const z = z0 + 20 + (i * 97 % 100) / 100 * (z1 - z0 - 40), x = lane(i, z);
  if (roadClear(x - 11, z, 3) && roadClear(x + 11, z, 3)) yardCrane(x, z, .0376, 22.4, made++)
}
for (let i = 0; i < 16; i += low ? 3 : 1) {
  const z = -160 + 30.9 * i, q = 40 + i * 67 % 240;
  yardCrane(1124 + (z + 160) * .035 + q, z - 12.6 - q * .035, ivAngle, 26.6, 2 * i)
}
plain();

// ----------------------------------------------- masts, fences, tanks ----
const glows = []; // x, y, z, r, g, b, size, blink phase (-1 steady)
function mast(x, z) {
  if (!free(3)(x, z)) return;
  const y = elevation(x, z);
  cylinder(x, z, y, .38, 30, 0x7c878b, 6);
  cylinder(x, z, y + 29.5, 1.7, .5, 0x4a5458, 8);
  for (let i = 0; i < 6; i++) box(x + 1.7 * cos(i * PI / 3), y + 28.8, z + 1.7 * sin(i * PI / 3), .7, .8, .7, 0xe6e2cf, i * PI / 3);
  box(x, y, z, 1.6, .9, 1.6, 0xb9b6aa);
  localObstacle(ring4(x, z, 0, -.8, .8, -.8, .8), 'post').height = 25;
  glows.push([x, y + 30.8, z, 1, .78, .45, 16, -1])
}
for (const z of [-1995, -1698, -1400, -1092, -588]) for (const i of [2, 5, 8, 11]) mast(lane(i, z) + 14.2, z);
for (let i = 0; i < 5; i++) for (const x of [1106, 1446]) mast(x + i * 3.4, -178 + i * 122);
for (const q of [[230, 480], [430, 300], [620, 280], [860, 60], [1000, 500], [1300, 420], [1340, 760], [1500, 640], [60, 350]]) mast(...q);

// Chain-link fence on the landward side of the yards, interrupted wherever a
// road passes. Its line is approximate.
const fences = [];
function fence(x, z, X, Z) {
  fences.push([x, z, X, Z]);
  const n = Math.round(hypot(X - x, Z - z) / 12), at = t => [x + (X - x) * t / n, z + (Z - z) * t / n];
  for (let k = 0; k < n; k++) {
    const a = at(k), b = at(k + 1), m = at(k + .5);
    if (![a, b, m].every(q => roadClear(...q, 2.5) && !insideBuilding(...q, 0))) continue;
    const y = elevation(...a), Y = elevation(...b), w = hypot(b[0] - a[0], b[1] - a[1]);
    face([a[0], y, a[1]], [b[0], Y, b[1]], [b[0], Y + 2.3, b[1]], [a[0], y + 2.3, a[1]], 0x9aa3a5, 1, [8192, 2.3, 8192 + w, 0]);
    if (!low) {
      box(a[0], y, a[1], .09, 2.6, .09, 0x7e888b);
      box(m[0], (y + Y) / 2, m[1], .09, 2.4, .09, 0x7e888b)
    }
    localObstacle([...a, ...b, b[0] + .1, b[1] + .1, a[0] + .1, a[1] + .1], 'wall').height = 2.3
  }
}
fence(-66, -610, -24, -1700);
fence(1086, 330, 1070, -170);
fence(1110, 336, 1500, 326);
publish(1200);

// The outer half of Isla Verde has no roads on the map and is mostly clear
// ground in the orthophoto. Painted storage bays, project cargo and the blocks
// of the breakwater give it a use; their place and number are invented. The
// jump ramps below keep their run and their landing: x 1290-1310 and z 850-870.
{
  const bays = [], amber = [], rail = 0x2b3338;
  for (const [x, z, n, wide, deep] of [[1130, 600, 9, 9, 62], [1130, 690, 9, 9, 62], [1320, 600, 6, 20, 66], [1130, 800, 12, 9, 50], [1130, 868, 12, 9, 50], [1260, 800, 9, 16, 118]]) {
    for (let i = 0; i <= n; i++) bays.push([x + i * wide, z, x + i * wide, z + deep]);
    bays.push([x, z, x + n * wide, z]);
    amber.push([x - 3, z - 6, x + n * wide + 3, z - 6], [x - 3, z + deep + 6, x + n * wide + 3, z + deep + 6])
  }
  lines(bays, .2, '#d6d5d0');
  lines(amber, .3, '#d6d5d0');
  const at = (x, z) => free(3)(x, z) && elevation(x, z) > 1;
  // Wind turbine parts: blades on two trestles, tower sections, nacelles.
  const tube = (x, z, a, l, r, R, y, c, end) => {
    const N = low ? 8 : 14, p = (v, q, t) => { const w = world(x, z, a, q * cos(t), v); return [w[0], y + q * sin(t), w[1]] };
    for (let i = 0; i < N; i++) {
      const t = i * 2 * PI / N, T = (i + 1) * 2 * PI / N;
      quad(p(-l / 2, r, t), p(-l / 2, r, T), p(l / 2, R, T), p(l / 2, R, t), c, .84 + .22 * sin((t + T) / 2));
      tri(p(-l / 2, r, t), p(-l / 2, r, T), p(-l / 2, 0, 0), end, .9);
      tri(p(l / 2, R, T), p(l / 2, R, t), p(l / 2, 0, 0), end, .9)
    }
  };
  const trestle = (x, z, w, h) => {
    const y = elevation(x, z);
    box(x, y, z, w, .35, 1.2, rail);
    for (const s of [-1, 1]) box(x + s * w * .42, y, z, .3, h, .9, 0xd9a427)
  };
  for (let i = 0; i < 6; i++) {
    const x = 1330 + i * 20, z = 633;
    if (!at(x, z - 26) || !at(x, z + 26) || !at(x, z)) continue;
    const y = elevation(x, z) + 2.3, W = 0xeeefea, S = [[-29, 1.1, 1.1], [-25, 1.1, 1.15], [-19, 1.9, .7], [-6, 1.35, .45], [12, .8, .25], [28, .2, .08]];
    for (let k = 0; k < S.length - 1; k++) {
      const [v, w, h] = S[k], [V, q, H] = S[k + 1], ring = (v, w, h) => [[-w, 0], [-w * .3, h], [w * .8, h * .5], [w, 0], [w * .3, -h * .8], [-w * .6, -h * .7]].map(([a, b]) => [x + a, y + b, z + v]);
      const a = ring(v, w, h), b = ring(V, q, H);
      for (let j = 0; j < 6; j++) quad(a[j], a[(j + 1) % 6], b[(j + 1) % 6], b[j], W, [1.02, 1.08, .95, .7, .66, .8][j])
    }
    tube(x, z - 29.1, 0, .3, 1.12, 1.12, y, 0x9aa3a6, 0x59646a);
    for (const v of [-22, 9]) trestle(x, z + v, 3.4, 1.7);
    solidTo(ring4(x, z, 0, -1.8, 1.8, -29.3, 28), elevation(x, z) + 3.2)
  }
  for (let i = 0; i < 8; i++) {
    const x = 1268 + i * 16, z = 828, r = 2.1 - i % 4 * .12;
    if (!at(x, z - 12) || !at(x, z + 12)) continue;
    const y = elevation(x, z);
    tube(x, z, 0, 24, r, r - .12, y + r + .45, 0xeeefea, 0x7f898c);
    for (const v of [-8, 8]) { box(x, y, z + v, 4.4, .5, .8, rail); for (const s of [-1, 1]) box(x + s * 1.9, y, z + v, .4, 1.3, .8, rail) }
    solidTo(ring4(x, z, 0, -2.1, 2.1, -12, 12), y + 2 * r + .4)
  }
  for (let i = 0; i < 4; i++) {
    const x = 1269 + i * 16, z = 886, y = elevation(x, z);
    if (!at(x, z)) continue;
    box(x, y, z, 3.6, .5, 9, rail);
    box(x, y + .5, z, 4, 3.9, 11, 0xeeefea);
    box(x, y + .9, z, 4.06, .5, 11.06, 0x3a86a0);
    box(x, y + 4.4, z + 3.4, 2.2, .6, 2.4, 0xcfd2cc);
    tube(x, z - 6.4, 0, 2.2, 1.2, 1.7, y + 2.5, 0xeeefea, 0xb9bfbd);
    solidTo(ring4(x, z, 0, -2.05, 2.05, -7.5, 5.6), y + 4.4)
  }
  // Concrete cubes for the breakwater, in rows a crane can reach.
  for (let i = 0; i < 9; i++) for (let j = 0; j < (low ? 4 : 7); j++) {
    const x = 1134.5 + i * 9, z = 606 + j * 8.4, tall = i % 3 === 2 || j > 5 ? 1 : 2, y = elevation(x, z);
    if (!at(x, z)) continue;
    for (let k = 0; k < tall; k++) box(x + (k ? .15 : 0), y + k * 2.7, z + (k ? -.1 : 0), 3.1, 2.68, 3.1, [0xb4b1a6, 0xa9a79c, 0xbdbab0][(i * 3 + j + k) % 3], (i * 7 + j * 3) % 5 * .012);
    solidTo(ring4(x, z, 0, -1.55, 1.55, -1.55, 1.55), y + tall * 2.7)
  }
  // Steel plate and pipes on timber.
  for (let i = 0; i < 9; i++) {
    const x = 1134.5 + i * 9, z = 716, y = elevation(x, z);
    if (!at(x, z) || i % 4 === 3) continue;
    for (const v of [-7, 0, 7]) box(x, y, z + v, 5, .25, .3, 0x8c6f4b);
    if (i % 2) for (let k = 0; k < 9; k++) tube(x + [-1.8, -.6, .6, 1.8, -1.2, 0, 1.2, -.6, .6][k], z, 0, 18, .58, .58, y + .83 + [0, 0, 0, 0, 1, 1, 1, 2, 2][k] * 1.02, [0x4a4f50, 0x5a4a3c][i % 4 >> 1], 0x1d2224);
    else for (let k = 0; k < 5; k++) box(x + (k % 2) * .12, y + .25 + k * .3, z, 4.4, .24, 17.4 - k * .3, k % 2 ? 0x7a5140 : 0x6d4a3c);
    solidTo(ring4(x, z, 0, -2.5, 2.5, -9, 9), y + (i % 2 ? 3.4 : 1.8))
  }
}
for (const q of [[1118, 670], [1244, 780], [1440, 700], [1440, 950], [1244, 950]]) mast(...q);
fence(1108, 585, 1112, 985);
fence(1112, 985, 1470, 974);
publish(1200);

// Storage tanks: round OpenStreetMap footprints that the generic facade drew
// as blocks of flats. Heights follow the diameter and are approximate.
const tanks = new Set();
for (const [, p] of buildings) {
  const n = p.length / 2;
  if (n < 13 || p[0] < 180 || p[0] > 900 || p[1] < 300 || p[1] > 1070) continue;
  let x = 0, z = 0, lo = Infinity, r = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i] / n;
    z += p[i + 1] / n
  }
  for (let i = 0; i < p.length; i += 2) {
    const d = hypot(p[i] - x, p[i + 1] - z);
    lo = min(lo, d);
    r = max(r, d)
  }
  if (r > lo * 1.12 || r < 4) continue;
  tanks.add(p);
  const y = elevation(x, z) - .1, H = min(16, 7 + r * .5), N = low ? 12 : 22;
  cylinder(x, z, y, r, H, tanks.size % 4 ? 0xe3e0d4 : 0xc7cdc8, N);
  cylinder(x, z, y + H, r * .985, .35, 0xb7b9b1, N);
  if (!low) {
    // Spiral stair and wind girder.
    for (let i = 0; i < 24; i++) {
      const t = i / 10 + tanks.size;
      box(x + (r + .5) * cos(t), y + .3 + i * H / 24, z + (r + .5) * sin(t), 1, .1, 1.1, 0x86908f, t)
    }
    const w = r + .12, q = (i, h) => [x + w * cos(i * 2 * PI / N), y + H * h, z + w * sin(i * 2 * PI / N)];
    for (let i = 0; i < N; i++) quad(q(i, .72), q(i + 1, .72), q(i + 1, .76), q(i, .76), 0x9aa09b)
  }
  for (const o of solids.get(floor(p[0] / obstacleCell) * 10000 + floor(p[1] / obstacleCell)) || [])
    if (o.p === p) {
      o.rise = H;
      o.roof = undefined
    }
}
const generic = hub.building;
hub.building = (h, p, detail, style) => tanks.has(p) ? undefined : generic(h, p, detail, style);

// Pitched roofs, shutters and fish crates for the sheds of the fishing quay.
for (const [, p] of buildings) {
  if (p.length !== 8 || p[0] < -120 || p[0] > -45 || p[1] < -430 || p[1] > -270) continue;
  const w = hypot(p[2] - p[0], p[3] - p[1]), d = hypot(p[4] - p[2], p[5] - p[3]);
  if (w < 15 || d < 10) continue;
  const y = elevation(p[0], p[1]) + 3.6;
  localFrame((p[0] + p[4]) / 2, (p[1] + p[5]) / 2, atan2(p[3] - p[1], p[2] - p[0]), () => {
    for (const s of [-1, 1]) {
      const e = s * (d / 2 + .7), g = w / 2 + .6;
      quad([-g, y, e], [g, y, e], [g, y + 3.4, 0], [-g, y + 3.4, 0], 0xa0492f, s > 0 ? 1 : .86);
      tri([s * w / 2, y - .1, -d / 2], [s * w / 2, y - .1, d / 2], [s * w / 2, y + 3.3, 0], 0xd9ceb4);
      for (let i = -2; i <= 2; i++) box(i * w / 5.4, y - 3.6, s * (d / 2 + .06), 3.6, 3, .14, i % 2 ? 0x2f6f88 : 0x3b7f70)
    }
    for (let i = 0; i < (low ? 3 : 9); i++) for (let k = 0; k < 1 + i % 3; k++)
      box(-w / 2 + 2 + i * 1.5, y - 3.6 + k * .5, d / 2 + 2.4 + i % 2, 1.1, .45, .8, [0x2f6f88, 0xc9602e, 0xd8d2bd][(i + k) % 3], .1 * i)
  })
}

// ------------------------------------------- outer breakwater and jetty ---
{
  // Detached breakwater: OpenStreetMap outline from (1956,-532) to
  // (2039,1488). The crown height is approximate.
  const x = 1972, z = -532, L = hypot(56, 2021), a = atan2(-56, 2021);
  localFrame(x, z, a, () => {
    for (let i = 0; i < 34; i++) {
      const v = (i + .5) * L / 34;
      box(0, -1.5, v, 24, 5.7, L / 34 - .35, i % 2 ? 0xb1aea2 : 0xa5a298);
      box(10.4, 4.2, v, 3, 3.1, L / 34 - .2, 0xbcb8aa)
    }
    for (const v of [6, L - 6]) {
      cylinder(0, v, 4.2, 2.1, 9.5, v < 9 ? 0x9e2f2a : 0x2e7a54, 10);
      cylinder(0, v, 13.7, 2.6, .4, 0xe7e3d5, 10);
      cylinder(0, v, 14.1, 1.2, 1.9, 0x24343b, 8)
    }
  });
  for (let v = 0; v < L; v += 80) floorObstacle(ring4(x, z, a, -12, 12, v, min(L, v + 80)), 4.2);
  for (const [v, tint] of [[6, [1, .12, .08]], [L - 6, [.1, 1, .35]]]) {
    const q = world(x, z, a, 0, v);
    glows.push([q[0], 15, q[1], ...tint, 26, v / L])
  }
}
// Fuel jetty off the main breakwater: trestle, platform and dolphins.
function deck(x, z, w, d, r = 0) {
  box(x, 2.2, z, w, 1.1, d, 0x9f9c91, r);
  for (const s of [-1, 1]) for (const t of [-1, 1]) if (w > 8) cylinder(x + s * w * .4, z + t * d * .36, -1.5, .55, 3.8, 0x6d6c65, 6);
  floorObstacle(ring4(x, z, r, -w / 2, w / 2, -d / 2, d / 2), 3.3)
}
for (let i = 0; i < 7; i++) deck(931 + i * 27, -936.4 + i * 2.3, 27.4, 5, .06);
deck(1125, -925, 62, 48);
deck(1191, -920, 74, 2.4);
deck(1228, -919.5, 16, 20);
deck(1253, -919, 36, 2.4);
deck(1278, -918.5, 16, 20);
for (let i = 0; i < 4; i++) {
  const x = 1108 + i * 11;
  cylinder(x, -906, 3.3, .35, 9, 0xc9602e, 6);
  girder(x, 12, -906, x, 16, -899, .22, 0xc9602e);
  girder(x, 16, -899, x, 7, -893, .18, 0xd8d2bd)
}
box(1112, 3.3, -936, 14, 4, 8, 0xd9d5c6);
glows.push([1125, 9, -925, 1, .78, .45, 11, -1], [1285, 7, -919, 1, .7, .1, 12, .4]);
// Lights on the other breakwater heads (approximate).
for (const [x, z, y, tint] of [[1070, -1935, 11, [.1, 1, .35]], [430, 1262, 9, [.1, 1, .35]], [280, 1232, 9, [1, .12, .08]]]) {
  const g = elevation(x, z);
  cylinder(x, z, g - .5, .8, y - g, tint[0] > .5 ? 0x9e2f2a : 0x2e7a54, 8);
  glows.push([x, y + .4, z, ...tint, 22, x % 1000 / 1000])
}
plain(900);

// ------------------------------------------- crane and ship collision ----
for (const c of cranes) {
  const g = c.gauge / 2;
  for (const s of [-1, 1]) for (const t of [-1, 1])
    solidTo(ring4(c.x, c.z, c.a, s * g - .9, s * g + .9, 11 * t - 5.3, 11 * t + 5.3), QUAY + 3);
  const top = world(c.x, c.z, c.a, g - 4, 0), tip = world(c.x, c.z, c.a, CRANE.tip(c.gauge), 0), phase = abs(c.x + c.z) % 1;
  glows.push([top[0], CRANE.deck + 35, top[1], 1, .1, .06, 16, phase]);
  if (!c.raised) glows.push([tip[0], CRANE.deck + 1.4, tip[1], 1, .1, .06, 11, phase])
}
for (const { x, z, a } of shipDecks) {
  solidTo(ring4(x, z, a, -21.5, 21.5, -120, 162), 14.4);
  solidTo(ring4(x, z, a, -15, 15, 85.5, 98.5), 36)
}

// ------------------------------------------------------ climbing route ----
// Half-height yellow boxes and full containers rise 1.3 m at a time beside
// the diagonal quay, a gangway crosses the apron road, and the gantry's own
// platform and stairs lead to the boom, 47 m over the bay.
const climb = (() => {
  const c = cranes.find(q => q.gauge === 24 && !q.raised), { x, z, a } = c, B = QUAY, D = CRANE.deck, RISE = TALL / 2;
  const W = (u, v) => world(x, z, a, u, v), stops = [], yellow = 0xd9a427, grey = 0x6d777a;
  const stop = (u, v, y, stair) => stops.push({ at: W(u, v), y, stair });
  function pile(u, v, steps) {
    const full = floor(steps / 2), half = steps % 2, h = steps * RISE;
    for (let k = 0; k < full; k++) container(x, z, a, u, v, B + k * TALL, TALL, paints[(full * 3 + k * 5) % paints.length], { top: half || k < full - 1 });
    if (half) container(x, z, a, u, v, B + full * TALL, RISE, 0xc98f1e, {}, 8);
    // Painted ends, so the route reads from the ground.
    localFrame(x, z, a, () => { for (const s of [-1, 1]) box(u, B + h, v + s * 5.9, 2.3, .03, .28, 0xf0d25a) });
    solidTo(ring4(x, z, a, u - WIDE / 2, u + WIDE / 2, v - LONG / 2, v + LONG / 2), B + h);
    stop(u, v, B + h)
  }
  const near = -41, far = -45.1, v0 = 61, pitch = 13.3;
  localFrame(x, z, a, () => { for (let k = 0; k < 4; k++) box(near, B + k * .16, v0 + 7.6, 1.9, .13, 1.6, 0x9a7a4c) });
  solidTo(ring4(x, z, a, near - .95, near + .95, v0 + 6.8, v0 + 8.4), B + .64);
  [[near, 0], [far, 0], [far, 1], [near, 1], [near, 2], [far, 2], [far, 3], [near, 3]].forEach(([u, k], i) => pile(u, v0 - k * pitch, i + 1));
  // Gangway over the road, then the last two stacks inside the apron.
  const last = v0 - 3 * pitch, high = B + 8 * RISE, G0 = near + 1.1, G1 = -22.3, w = 1.1;
  plank(ring4(x, z, a, G0, G1, last - w, last + w), ...W(G0, last), high, ...W(G1, last), high);
  stop(-31, last, high);
  pile(-21, last, 8);
  pile(-21, last - pitch, 9);
  publish(420);

  const P0 = B + 10 * RISE, top = D + .02, rise = (top - P0) / 8, tip = CRANE.tip(24), flights = [];
  for (let f = 0; f < 8; f++) flights.push([f % 2 ? -16.75 : -15.45, f % 2 ? -1 : 1, P0 + f * rise]);
  localFrame(x, z, a, () => {
    const mid = (G0 + G1) / 2, span = G1 - G0;
    box(mid, high - .22, last, span, .2, 2 * w, grey);
    for (const s of [-1, 1]) {
      for (const h of [.55, 1.1]) box(mid, high + h, last + s * w, span, .07, .07, yellow);
      for (let i = 0; i <= 8; i++) box(G0 + span * i / 8, high, last + s * w, .07, 1.1, .07, yellow);
      box(mid, high - .9, last + s * w, span, .12, .12, grey)
    }
    for (const s of [-.8, .8]) girder(-21.6, B + 9 * RISE - .05, last - pitch + s, -18, P0 - .05, last - pitch + s, .1, 0x3f7f97);
    for (let j = 0; j < 12; j++) box(-21.45 + j * .3, B + 9 * RISE + (j + .5) * RISE / 12 - .06, last - pitch, .28, .06, 1.7, 0x9a7a4c);
    // Platform along the landside legs.
    box(-15.5, P0 - .2, 0, 5.4, .2, 27, grey);
    for (let i = -6; i <= 6; i++) {
      box(-15.5, P0 - .6, i * 2.2, 5.4, .4, .16, 0x3f4a4e);
      if (i < 2) box(-18.1, P0, i * 2.2, .07, 1.1, .07, yellow)
    }
    for (const h of [.55, 1.1]) box(-18.1, P0 + h, -5.5, .07, .07, 15.4, yellow);
    // Eight flights in a zigzag up to the boom deck.
    const n = lite ? 6 : 15;
    for (const [u, dir, y] of flights) {
      for (let j = 0; j < n; j++) box(u, y + (j + 1) * rise / n - .07, dir * (-4 + (j + .5) * 8 / n), 1.15, .07, 8 / n + .02, 0x8a9598);
      for (const s of [-.6, .6]) {
        girder(u + s, y + 1, dir * -4, u + s, y + rise + 1, dir * 4, .045, yellow);
        girder(u + s, y - .1, dir * -4, u + s, y + rise - .1, dir * 4, .09, 0x3f7f97)
      }
      box(-16.1, y + rise - .12, dir * 4.8, 2.8, .12, 1.7, grey);
      for (const h of [.55, 1.1]) box(-16.1, y + rise + h, dir * 5.65, 2.8, .06, .06, yellow)
    }
    for (const s of [-5.6, 5.6]) for (const e of [-14.7, -17.5]) box(e, P0, s, .16, D - P0, .16, 0x3f7f97);
    // Deck across the girders, rails along the boom and a look-out at its tip.
    box(-16.1, D - .14, 2, 2.9, .16, 15, grey);
    for (const s of [7, 9]) {
      for (const h of [.55, 1.1]) box((tip - 14.6) / 2, D + h, s, tip + 14.6, .05, .05, yellow);
      for (let i = 0; i < 24; i++) box(-14 + i * (tip + 14) / 23, D, s, .05, 1.1, .05, yellow)
    }
    box(tip + 1.4, D - .16, 8, 4.4, .18, 4.4, grey);
    for (const s of [-1, 1]) box(tip + 1.4, D + 1.05, 8 + s * 2.2, 4.4, .07, .07, yellow);
    // A telescope pointed across the bay, and a plank bench.
    cylinder(tip + 2.4, 9, D, .08, 1.2, 0x2b3338, 6);
    box(tip + 2.6, D + 1.2, 9, .9, .24, .24, 0x1f6f7a, -.2);
    box(tip + .6, D, 9.6, 1.8, .45, .5, 0x9a7a4c)
  });
  const level = (u0, u1, n0, n1, y) => plank(ring4(x, z, a, u0, u1, n0, n1), ...W(u0, n0), y, ...W(u1, n0), y);
  level(-18.2, -12.8, -13.5, 13.5, P0);
  // Gangplank from the last stack: a thin edge cannot be grabbed.
  const e = last - pitch, low9 = B + 9 * RISE;
  plank(ring4(x, z, a, -21.6, -18, e - .9, e + .9), ...W(-21.6, e), low9, ...W(-18.1, e), P0);
  stop(-17.3, e, P0);
  stop(-17.6, -5, P0);
  for (const [u, dir, y] of flights) {
    plank(ring4(x, z, a, u - .62, u + .62, -4, 4), ...W(u, -4 * dir), y, ...W(u, 4 * dir), y + rise);
    level(-17.5, -14.7, min(dir * 3.95, dir * 5.65), max(dir * 3.95, dir * 5.65), y + rise);
    stop(u, -4.6 * dir, y, true);
    stop(u, 4.7 * dir, y + rise, true)
  }
  level(-17.6, -14.6, -5.65, 9.3, top);
  level(-15, tip + .2, 6.9, 9.1, top);
  level(tip - .8, tip + 3.6, 5.8, 10.2, top);
  stop(-16, 8, top);
  stop(30, 8, top);
  stop(tip + 1.6, 8, top);
  return { stops, crane: c, top, tip: W(tip + 1.6, 8) }
})();

// --------------------------------------------------------- jump ramps -----
// Cars climb thin slabs (standHeight only knows level roofs); updateHarbour
// then adds the upward speed a real slope would give at the lip.
const jumps = [];
function jumpRamp(x, z, heading, len = 15, h = 2.6, w = 5.4) {
  // Heading as for cars: 0 is north, forward is (sin, -cos).
  const a = heading + PI, base = elevation(x, z), n = Math.ceil(h / .1), half = w / 2;
  if (!roadClear(x, z, 0)) return;
  for (let i = 0; i < n; i++) floorObstacle(ring4(x, z, a, -half, half, i * len / n, (i + 1) * len / n), base + (i + 1) * h / n);
  localFrame(x, z, a, () => {
    const on = (u, t) => [u, base + h * t + .02, len * t];
    quad([-half, base, 0], [half, base, 0], [half, base + h, len], [-half, base + h, len], 0x5d6568);
    for (let i = 0; i < 5; i++) for (const s of [-half, half])
      quad(on(0, .08 + i / 5), on(s, .03 + i / 5), on(s, .1 + i / 5), on(0, .15 + i / 5), 0xd9a427);
    for (const s of [-1, 1]) {
      tri([s * half, base, 0], [s * half, base, len], [s * half, base + h, len], 0x8f3f2c);
      for (let i = 1; i < 5; i++) box(s * (half + .06), base, i * len / 5, .16, h * i / 5, .2, 0x3c4a4e)
    }
    quad([-half, base, len], [half, base, len], [half, base + h, len], [-half, base + h, len], 0x6b3331)
  });
  jumps.push({ x, z, a, len, h, w, base, slope: h / len, heading })
}
// Isla Verde esplanade: over a row of boxes, with a ramp on each side.
jumpRamp(1300, 690, 0);
jumpRamp(1300, 628, PI);
for (const u of [-1, 0, 1]) container(1300, 660, 0, u * 2.9, 0, elevation(1300, 660), TALL, paints[4 + u]);
solidTo(ring4(1300, 660, 0, -4.2, 4.2, -6.2, 6.2), elevation(1300, 660) + TALL);
jumpRamp(1180, 860, PI / 2, 17, 3.4);
jumpRamp(1250, -311, 0, 14, 2.4);         // out over the bay, north quay
jumpRamp(-371.5, -482, 1.703, 14, 2.4);   // Llano Amarillo, into the dock
publish(5000);

// ------------------------------------------------- lorries that wait ------
// Semitrailers in rows on the empty concrete, square to the nearest road, in
// painted bays. Every bay is tried against roads, buildings and what is
// already standing there, so gaps stay where a row does not fit.
function trailer(x, z, a) {
  const y = elevation(x, z), p = (u, v) => world(x, z, a, u, v), turn = a, kind = rnd();
  const part = (u, v, h, w, tall, d, k) => {
    const c = p(u, v), i = w / 2, j = d / 2, q = [[-i, -j], [i, -j], [i, j], [-i, j]].map(([m, n]) => world(c[0], c[1], turn, m, n));
    const low = q.map(([X, Z]) => [X, y + h, Z]), high = q.map(([X, Z]) => [X, y + h + tall, Z]);
    for (let e = 0; e < 4; e++) face(low[(e + 1) % 4], low[e], high[e], high[(e + 1) % 4], k, [1, .82, .9, .78][e], [0, 0, 0, 0]);
    face(high[3], high[2], high[1], high[0], k, 1.05, [0, 0, 0, 0])
  };
  part(0, 0, .95, 1, .28, 12.6, 0x3a4043);
  for (const v of [3.1, 4.4, 5.7]) for (const u of [-.95, .95]) part(u, v, 0, .42, 1, 1, 0x1b1d1f);
  for (const u of [-.8, .8]) part(u, -3.6, 0, .16, 1, .16, 0x74797a);
  if (kind < .5) container(x, z, a, 0, 0, y + 1.23, TALL, paint());
  else if (kind < .85) { part(0, 0, 1.23, 2.5, 2.75, 13.2, paint()); part(0, 6.62, 1.4, 2.2, 2.4, .05, 0xc4c6c1) }
  solidTo(ring4(x, z, a, -1.25, 1.25, -6.6, 6.6), y + (kind < .5 ? 1.23 + TALL : kind < .85 ? 3.98 : 1.23))
}
// The rows of the lorry parks, bay by bay: a plain box on wheels, most of them
// white, and a tractor in front of some.
const VANS = [0xe9e7df, 0xdcdad2, 0xf0eee8, 0xd3d5d3, 0xe9e7df, 0xc9b98f, 0x2f5f8f, 0x23586f, 0x9a2f2a, 0xe4dfcd];
function parkLorries() {
  const bays = [];
  for (const [line, lean, share, bend] of ROWS) for (let i = 2; i < line.length; i += 2) {
    const [x, z, X, Z] = line.slice(i - 2, i + 2), L = hypot(X - x, Z - z), way = atan2(Z - z, X - x), a = bend ? way + lean : lean;
    const pitch = 3.4 / max(.5, abs(cos(way - a)));
    for (let t = pitch / 2; t < L; t += pitch) {
      const qx = x + (X - x) * t / L, qz = z + (Z - z) * t / L;
      if (![-6.8, -2, 2, 6.8].every(v => { const q = world(qx, qz, a, 0, v), road = nearest(...q); return elevation(...q) > 1 && !insideBuilding(...q, 1) && openAt(...q) && (!road || road.dist > road.s.w / 2 + .6) })) continue;
      for (const u of [-1.65, 1.65]) bays.push([...world(qx, qz, a, u, -6.8), ...world(qx, qz, a, u, 6.8)]);
      if (rnd() < (lite ? share * .55 : share)) lorry(qx, qz, a)
    }
  }
  lines(bays, .14, '#cfcec8')
}
const openAt = (x, z) => !solids.get(key(x, z, obstacleCell))?.some(o => o.type !== 'kerb' && insideRing(x, z, o.p));
function lorry(x, z, a) {
  const y = elevation(x, z), k = VANS[floor(rnd() * VANS.length)], none = [0, 0, 0, 0], cab = rnd() < .22;
  const part = (v, w, d, h, tall, c, under) => {
    const q = [[-w, v - d], [w, v - d], [w, v + d], [-w, v + d]].map(([m, n]) => world(x, z, a, m, n));
    const lo = q.map(([X, Z]) => [X, y + h, Z]), hi = q.map(([X, Z]) => [X, y + h + tall, Z]);
    for (let e = 0; e < 4; e++) face(lo[(e + 1) % 4], lo[e], hi[e], hi[(e + 1) % 4], c, [1, .82, .9, .78][e], none);
    if (!under) face(hi[3], hi[2], hi[1], hi[0], c, 1.05, none)
  };
  part(0, 1.25, 6.6, 1.15, 2.75, k);
  part(4.4, 1.15, 1.9, 0, 1.15, 0x24282a, true);
  if (cab) { part(-7.1, 1.2, 1.1, .5, 2.9, k === 0xe9e7df ? 0x2f5f8f : 0xe9e7df); part(-6, 1.1, 2.1, 0, 1, 0x24282a) }
  else part(-3.6, .9, .12, 0, 1.15, 0x74797a, true);
  solidTo(ring4(x, z, a, -1.25, 1.25, cab ? -8.2 : -6.6, 6.6), y + 3.9)
}
function waiting(ring, step) {
  const bays = [], xs = ring.map(q => q[0]), zs = ring.map(q => q[1]), flat = ring.flat();
  const byFence = (x, z) => fences.some(([a, b, A, B]) => {
    const u = A - a, v = B - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
    return hypot(a + u * t - x, b + v * t - z) < 9
  });
  const fits = (x, z, a) => !byFence(x, z) && [-7.6, -3.8, 0, 3.8, 7.6].every(v => [-1.9, 1.9].every(u => {
    const [X, Z] = world(x, z, a, u, v), road = nearest(X, Z);
    return insideRing(X, Z, flat) && elevation(X, Z) > 1 && !insideBuilding(X, Z, 1) && !inLot(X, Z) && (!road || road.dist > road.s.w / 2 + 1.6) &&
      openGround(X, Z) && abs(elevation(X, Z) - elevation(x, z)) < .5
  }));
  for (let gx = min(...xs) + step / 2; gx < max(...xs); gx += step) for (let gz = min(...zs) + step / 2; gz < max(...zs); gz += step) {
    if (rnd() < .2) continue;
    const road = nearest(gx, gz);
    if (!road || road.dist > 60) continue;
    // Whichever way takes the longer row.
    const along = atan2(road.s.X - road.s.x, -(road.s.Z - road.s.z)), n = 6 + floor(rnd() * 6);
    let row = [];
    for (const a of [along, along + PI / 2, along + .6]) {
      const list = [];
      for (let i = 0; i < n; i++) {
        const [x, z] = world(gx, gz, a, (i - (n - 1) / 2) * 3.7, 0);
        if (fits(x, z, a)) list.push([x, z, a])
      }
      if (list.length > row.length) row = list
    }
    if (row.length < 3) continue;
    for (const [x, z, a] of row) for (const u of [-1.85, 1.85]) bays.push([...world(x, z, a, u, -7), ...world(x, z, a, u, 7)]);
    for (const [x, z, a] of row) if (rnd() < (lite ? .5 : .68)) trailer(x, z, a)
  }
  if (bays.length) lines(bays, .16, '#d6d5d0')
}
// Nothing solid within reach, and not on the edge of the dock.
function openGround(x, z) {
  for (const [u, v] of [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) if (solids.get(key(x + u, z + v, obstacleCell))?.some(o => insideRing(x + u, z + v, o.p))) return false;
  return [[14, 0], [-14, 0], [0, 14], [0, -14]].every(([u, v]) => elevation(x + u, z + v) > 1)
}
// The same, at spots given by another harbour: [x, z, angle], a bay each.
function lorries(spots, share = .62) {
  const bays = spots.flatMap(([x, z, a]) => [-1.85, 1.85].map(u => [...world(x, z, a, u, -7), ...world(x, z, a, u, 7)]));
  lines(bays, .16, '#d6d5d0');
  for (const [x, z, a] of spots) if (rnd() < (lite ? share * .7 : share)) trailer(x, z, a);
  publish(420)
}
parkLorries();
waiting(GALERA, 46);
waiting(ISLA, 58);
publish(420);
plain(900);

// -------------------------------------------------------- moving things ---
const dynamic = new T.Group();
scene.add(dynamic);
const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
function batch(count, build) {
  build();
  const m = new T.InstancedMesh(mesh(yardFinish).geometry, yardFinish, count);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled = false;
  m.layers.enable(1);
  dynamic.add(m);
  return m
}
const pose = (m, i, x, y, z, a, tall = 1) => m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, -a), S.set(1, tall, 1)));
const working = cranes.filter(c => !c.raised);
const trolleys = batch(working.length, () => {
  box(0, -.9, 0, 5.2, 1.4, 13.6, 0xe4dfcd);
  box(0, .5, 0, 3.4, 1.1, 5, 0x3c4a4e);
  box(3.4, -4.3, 3, 2.3, 2.7, 2.3, 0xe4dfcd);
  box(3.5, -4, 3, 2.36, 1.5, 2.36, 0x203842)
});
const ropes = batch(working.length, () => {
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(s * .9, -1, t * 3, .07, 1, .07, 0x24292c)
});
const loads = batch(working.length, () => {
  box(0, 0, 0, 2.5, .5, 12.3, 0xd9a427);
  box(0, .5, 0, 1.6, .8, 3, 0x3c4a4e);
  box(0, -2.6, 0, 2.44, 2.59, 12.19, 0xffffff)
});
for (let i = 0; i < working.length; i++) loads.setColorAt(i, new T.Color(paints[(i * 5 + 1) % paints.length]));

// Straddle carriers run under the portals along Muelle Juan Carlos I.
const fleet = Array.from({ length: lite ? 3 : 8 }, (_, i) => ({ v: i / (lite ? 3 : 8) * 2, side: i % 2 ? 1 : -1 }));
const carriers = batch(fleet.length, () => {
  for (const s of [-2.1, 2.1]) {
    box(s, .5, 0, .8, 1, 9.6, 0xb8562f);
    for (const t of [-3.6, -1.2, 1.2, 3.6]) box(s, 0, t, .5, 1.1, 1.1, 0x1b1d1f);
    for (const t of [-3.8, 3.8]) box(s, 1.5, t, .5, 7.3, .6, 0xb8562f);
    box(s, 8.6, 0, .7, .8, 9.4, 0xb8562f)
  }
  for (const t of [-3.8, 0, 3.8]) box(0, 8.8, t, 4.6, .6, .7, 0xb8562f);
  box(1.5, 6.6, -4.9, 1.7, 2, 1.6, 0xe4dfcd);
  box(1.5, 7.3, -4.95, 1.76, 1, 1.66, 0x203842);
  box(0, 2.8, 0, 2.44, 2.59, 12.19, 0x2f7f74);
  box(0, 5.4, 0, 2.3, .35, 11.8, 0xd9a427)
});

function vessel(build) {
  build();
  const m = mesh(yardFinish);
  m.frustumCulled = false;
  m.layers.enable(1);
  dynamic.add(m);
  return m
}
const ship = vessel(() => {
  ferry(0, 0, 0, 0x1f6f7a);
  box(0, 9.62, 57, 21.8, .08, 12.6, 0x54716a)
});
const pilot = vessel(() => workboat(0, 0, 0, 2));
const wake = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 12).rotateX(-PI / 2).translate(0, 0, .5), new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { ...sunUniforms, power: { value: 0 }, time: { value: 0 } },
  vertexShader: `
    varying vec2 q;
    varying vec3 vStreetPos;
    uniform float power;
    void main(){
      q=vec2(position.x*2.,position.z);
      vec3 p=position;
      p.x*=mix(20.,58.,q.y);
      p.z*=250.*power+.01;
      vStreetPos=(modelMatrix*vec4(p,1.)).xyz;
      vec3 rel=vStreetPos-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec2 q;
    uniform float power,time;
    ${lightGLSL}
    void main(){
      float n=fract(sin(dot(floor(vStreetPos.xz*1.2),vec2(12.98,78.23)))*43758.5+time*.4);
      float side=abs(q.x);
      float edge=smoothstep(.55,.95,side)*(1.-smoothstep(.95,1.,side));
      float core=(1.-smoothstep(.1,.5,side))*(1.-q.y);
      gl_FragColor=vec4(vec3(.86,.93,.94)*dayRel(),(edge*.5+core*.65)*(1.-q.y)*power*(.45+.55*n));
    }`
}));
wake.frustumCulled = false;
wake.renderOrder = 4;
dynamic.add(wake);

// Course of the ferry: along the basin, up the channel between the terminal
// and the main breakwater, a turn in the bay and home. A round trip takes
// twelve game hours (720 s), so hub.clock always says where it is.
const HEAD = .935, OFF = [sin(HEAD), -cos(HEAD)], OUTWARD = [.594, .804];
const HOME = [99.7, 73], APART = [HOME[0] + OUTWARD[0] * 46, HOME[1] + OUTWARD[1] * 46];
// Clear of both quays by more than half a hull while it turns.
const SWING = [APART[0] + OFF[0] * 150 + OUTWARD[0] * 36, APART[1] + OFF[1] * 150 + OUTWARD[1] * 36];
const course = new T.CatmullRomCurve3([APART, [APART[0] + OFF[0] * 110, APART[1] + OFF[1] * 110], [440, -95], [575, -330],
  [622, -700], [628, -1300], [690, -1900], [940, -2400], [1330, -2600], [1720, -2420], [1800, -2050], [1540, -1880],
  [1230, -2160], [860, -2330], [640, -2040], [560, -1500], [548, -900], [520, -480], [430, -190], [345, -20], SWING]
  .map(q => new T.Vector3(q[0], 0, q[1])), false, 'centripetal');
course.arcLengthDivisions = 600;
const LEG = 540, turnBy = v => atan2(sin(v), cos(v));
const ease = t => {
  t = max(0, min(1, t));
  return t * t * (3 - 2 * t)
};
const between = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
// Position and heading s seconds into the timetable.
function sail(s) {
  s = (s % 720 + 720) % 720;
  if (s < 80) return [...HOME, HEAD];
  if (s < 105) return [...between(HOME, APART, ease((s - 80) / 25)), HEAD];
  s -= 105;
  if (s < LEG) {
    // Forty seconds to gather way and forty to lose it.
    const r = 40, v = 1 / (LEG - r);
    const d = s < r ? v * s * s / (2 * r) : s < LEG - r ? v * (s - r / 2) : 1 - v * (LEG - s) ** 2 / (2 * r);
    const p = course.getPointAt(max(0, min(1, d))), q = course.getTangentAt(max(0, min(1, d)));
    return [p.x, p.z, HEAD + turnBy(atan2(q.x, -q.z) - HEAD) * ease(s / 25)]
  }
  s -= LEG;
  // Swing round off the berth, go astern to it and slide in.
  const end = course.getTangentAt(1), inbound = atan2(end.x, -end.z);
  if (s < 30) return [...SWING, inbound + (turnBy(HEAD - inbound) + 2 * PI) % (2 * PI) * ease(s / 30)];
  if (s < 60) return [...between(SWING, APART, ease((s - 30) / 30)), HEAD];
  return [...between(APART, HOME, ease((s - 60) / 15)), HEAD]
}

// hub.ferry: centre of the hull, heading (car convention, bow first),
// velocity in m/s and the open after deck, where a walker can ride. The
// deck's height is y. carries: updateHarbour already moves the passenger.
const voyage = {
  x: HOME[0], y: FERRY.deck, z: HOME[1], heading: HEAD, vx: 0, vz: 0, speed: 0, turn: 0,
  length: FERRY.length, beam: FERRY.beam, docked: true, carries: true, mesh: ship,
  deck: { u: [-10.6, 10.6], v: [FERRY.aft[0] - .5, 62.6] },
  local(X, Z) {
    const x = X - this.x, z = Z - this.z, c = cos(this.heading), s = sin(this.heading);
    return [x * c + z * s, z * c - x * s]
  },
  at(u, v) { return world(this.x, this.z, this.heading, u, v) },
  contains(X, Z) {
    const [u, v] = this.local(X, Z), d = this.deck;
    return u > d.u[0] && u < d.u[1] && v > d.v[0] && v < d.v[1]
  }
};
register({ get ferry() { return voyage } });

// The after deck travels: one obstacle, moved between grid cells.
const deckFloor = { p: [], type: 'ramp', height: 0, disabled: true, left: 0, right: 0, top: 0, bottom: 0,
  slope: { x0: 0, z0: 0, x1: 1, z1: 0, y0: FERRY.deck, y1: FERRY.deck } };
let deckCells = [];
function moveDeck() {
  const p = deckFloor.p = ring4(voyage.x, voyage.z, voyage.heading, ...voyage.deck.u, ...voyage.deck.v);
  deckFloor.left = min(p[0], p[2], p[4], p[6]);
  deckFloor.right = max(p[0], p[2], p[4], p[6]);
  deckFloor.top = min(p[1], p[3], p[5], p[7]);
  deckFloor.bottom = max(p[1], p[3], p[5], p[7]);
  const next = [];
  for (let i = floor(deckFloor.left / obstacleCell); i <= floor(deckFloor.right / obstacleCell); i++)
    for (let j = floor(deckFloor.top / obstacleCell); j <= floor(deckFloor.bottom / obstacleCell); j++) next.push(i * 10000 + j);
  if (next.join() === deckCells.join()) return;
  for (const id of deckCells) {
    const list = solids.get(id), k = list.indexOf(deckFloor);
    if (k >= 0) list.splice(k, 1)
  }
  for (const id of next) {
    if (!solids.has(id)) solids.set(id, []);
    solids.get(id).push(deckFloor)
  }
  deckCells = next
}

// Boarding stairs on the quay (local -x), beside the after deck.
{
  const W = (u, v) => world(...HOME, HEAD, u, v), y = FERRY.deck, L = 12, u = -15.6, v = 57, foot = v + 1.2 + L, mid = (u - 11.4) / 2;
  localFrame(...HOME, HEAD, () => {
    for (let j = 0; j < 24; j++) box(u, QUAY + (j + 1) * (y - QUAY) / 24 - .1, foot - (j + .5) * L / 24, 1.8, .1, L / 24 + .03, 0x9aa5a6);
    for (const s of [-.95, .95]) {
      girder(u + s, QUAY + 1, foot, u + s, y + 1, v + 1.2, .05, 0xd9a427);
      girder(u + s, QUAY, foot, u + s, y - .1, v + 1.2, .12, 0x2f6f88);
      for (const t of [-1, 1]) box(u + s, QUAY, v + t, .2, y - QUAY - .2, .2, 0x2f6f88)
    }
    box(mid, y - .16, v, 6.4, .16, 2.4, 0x6d777a);
    box(mid, y + 1, v - 1.2, 6.4, .07, .07, 0xd9a427)
  });
  plank(ring4(...HOME, HEAD, u - .95, u + .95, v + 1.2, foot), ...W(u, foot), QUAY, ...W(u, v + 1.2), y);
  plank(ring4(...HOME, HEAD, u - 1, -10.2, v - 1.2, v + 1.25), ...W(u, v), y, ...W(-10.2, v), y);
  plain(900);
  voyage.stairs = { foot: W(u, foot + 1), head: W(u, v), aboard: W(-6, v), y }
}

// Gulls: flight and wing beat live in the vertex shader. They keep to the
// fishing quay, the yards and the ferry berth. One draw call.
const gulls = (() => {
  const g = new T.InstancedBufferGeometry(), birds = lite ? 14 : low ? 26 : 70, orbit = [], beat = [];
  g.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, -.42, .09, .04, .1, -.09, .04, .1, 0, .02, .46, .09, .04, .1, -.09, .04, .1,
    .05, .05, -.16, .62, .05, -.1, .05, .05, .16, .62, .05, -.1, 1.15, .05, .16, .05, .05, .16,
    -.05, .05, -.16, -.62, .05, -.1, -.05, .05, .16, -.62, .05, -.1, -1.15, .05, .16, -.05, .05, .16], 3));
  const homes = [[-205, -480], [-215, -380], [105, 90], [300, 230], [330, -900], [205, -440], [1550, 100], [40, 1150]];
  for (let i = 0; i < birds; i++) {
    const h = homes[i % homes.length];
    orbit.push(h[0] + (rnd() - .5) * 60, 9 + rnd() * 22, h[1] + (rnd() - .5) * 60, 9 + rnd() * 30);
    beat.push(rnd() * 6.28, (rnd() < .5 ? -1 : 1) * (.22 + rnd() * .22), 5 + rnd() * 3, 0)
  }
  g.setAttribute('orbit', new T.InstancedBufferAttribute(new Float32Array(orbit), 4));
  g.setAttribute('beat', new T.InstancedBufferAttribute(new Float32Array(beat), 4));
  g.instanceCount = birds;
  const m = new T.Mesh(g, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...sunUniforms, time: { value: 0 }, eye: { value: new T.Vector3() } },
    vertexShader: `
      attribute vec4 orbit,beat;
      uniform float time;
      uniform vec3 eye;
      varying float tip;
      varying vec3 vStreetPos;
      void main(){
        float t=beat.x+time*beat.y;
        float scare=1.-smoothstep(4.,16.,distance(orbit.xz,eye.xz));
        vec3 c=orbit.xyz+vec3(cos(t),0.,sin(t))*orbit.w*(1.+.8*scare);
        c.y+=sin(time*.4+beat.x)*2.5+scare*9.;
        vec2 f=vec2(-sin(t),cos(t))*sign(beat.y);
        float glide=smoothstep(-.2,.4,sin(time*.33+beat.x*3.))*(1.-scare);
        vec3 p=position*1.15;
        tip=abs(p.x);
        p.y+=tip*(sin(time*beat.z+beat.x)*.55*(1.-glide)+.16);
        vStreetPos=c+vec3(-p.x*f.y-p.z*f.x,p.y,p.x*f.x-p.z*f.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(vStreetPos,1.);
      }`,
    fragmentShader: `
      varying float tip;
      ${lightGLSL}
      void main(){
        vec3 c=mix(vec3(.93,.93,.9),vec3(.5,.54,.57),smoothstep(.15,.6,tip));
        c=mix(c,vec3(.07),step(1.02,tip))*sqrt(dayRel());
        gl_FragColor=vec4(mix(c,hazeTint,1.-exp(-distance(vStreetPos,cameraPosition)*.0008)),1.);
      }`
  }));
  m.frustumCulled = false;
  dynamic.add(m);
  return m
})();

// Floodlights, aviation lights and harbour lights: one additive batch.
const beacons = (() => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(glows.flatMap(q => q.slice(0, 3)), 3));
  g.setAttribute('tint', new T.Float32BufferAttribute(glows.flatMap(q => q.slice(3, 6)), 3));
  g.setAttribute('kind', new T.Float32BufferAttribute(glows.flatMap(q => q.slice(6, 8)), 2));
  const m = new T.Points(g, new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { ...sunUniforms, time: { value: 0 }, scale: { value: 500 } },
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 kind;
      uniform float time,scale,lampK;
      varying vec3 c;
      void main(){
        vec3 rel=position-cameraPosition;
        float d=length(rel), f=fract(time*.42+kind.y);
        rel.y-=dot(rel.xz,rel.xz)/14300000.;
        float on=kind.y<0. ? lampK : (.18+.82*lampK)*smoothstep(.62,.72,f)*(1.-smoothstep(.93,1.,f));
        c=tint*on;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
        gl_PointSize=on>.01 ? clamp(kind.x*scale*.5/max(d,1.),3.,70.) : 0.;
      }`,
    fragmentShader: `
      varying vec3 c;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        if(r>1.) discard;
        gl_FragColor=vec4(c*(pow(1.-r,2.4)*.7+smoothstep(.28,.05,r)),1.);
      }`
  }));
  m.frustumCulled = false;
  m.renderOrder = 7;
  dynamic.add(m);
  return m
})();

// ---------------------------------------------------------------- update --
let elapsed = 0, lip = null, seen = false;
function moveFerry() {
  // One game hour is sixty seconds of the timetable.
  const clock = hub.clock, now = clock ? clock.hour * 60 : elapsed, pace = clock ? (clock.rate || 0) * 60 : 1;
  const [x, z, h] = sail(now), [x1, z1, h1] = sail(now + .5), w = hub.walker;
  if (w && abs((w.y ?? 0) - FERRY.deck) < 2.6 && voyage.contains(w.x, w.z) && hypot(x - voyage.x, z - voyage.z) < 40) {
    // Carry the passenger, turning with the ship. A jump in the clock does not.
    const [u, v] = voyage.local(w.x, w.z), dh = turnBy(h - voyage.heading);
    [w.x, w.z] = world(x, z, h, u, v);
    w.yaw += dh;
    w.heading += dh
  }
  voyage.x = x;
  voyage.z = z;
  voyage.heading = h;
  voyage.vx = (x1 - x) * 2 * pace;
  voyage.vz = (z1 - z) * 2 * pace;
  voyage.turn = turnBy(h1 - h) * 2 * pace;
  voyage.speed = hypot(voyage.vx, voyage.vz);
  voyage.docked = hypot(x - HOME[0], z - HOME[1]) < .5;
  ship.position.set(x, sin(elapsed * .5) * .05, z);
  ship.rotation.set(0, -h, voyage.docked ? 0 : sin(elapsed * .37) * .004);
  moveDeck();
  const way = (voyage.vx * sin(h) - voyage.vz * cos(h)) / 16;
  wake.visible = way > .05;
  wake.material.uniforms.power.value = min(1, max(0, way));
  wake.material.uniforms.time.value = elapsed % 100;
  wake.position.set(x - sin(h) * 60, .12, z + cos(h) * 60);
  wake.rotation.y = -h
}
function moveCranes(t) {
  // Hoist, travel out to the ship, lower, and back. The one that can be
  // climbed stays put.
  working.forEach((c, i) => {
    const s = (t * .9 + i * 23.7) % 100 / 100, still = c === climb.crane, D = CRANE.deck;
    const run = s < .14 ? 0 : s < .44 ? ease((s - .14) / .3) : s < .62 ? 1 : 1 - ease((s - .62) / .3);
    const down = s < .14 ? 1 - ease(s / .14) : s < .44 ? 0 : s < .53 ? ease((s - .44) / .09) : s < .62 ? 1 - ease((s - .53) / .09) : ease((s - .92) / .08);
    const u = still ? 26 : -6 + run * (c.gauge / 2 + 41), y = 39.5 + ((run > .5 ? 33 : QUAY + 4.5) - 39.5) * (still ? .2 : down);
    const [x, z] = world(c.x, c.z, c.a, u, 0);
    pose(trolleys, i, x, D - 1.6, z, c.a);
    pose(ropes, i, x, D - 1.6, z, c.a, max(.1, D - 2.4 - y));
    pose(loads, i, x, y, z, c.a)
  });
  for (const m of [trolleys, ropes, loads]) m.instanceMatrix.needsUpdate = true
}
function launchCar(dt) {
  if (hub.walker || !(hub.speed > 5) || hub.cy == null) return void (lip = null);
  const on = jumps.find(r => {
    const X = hub.x - r.x, Z = hub.z - r.z, v = Z * cos(r.a) - X * sin(r.a), u = X * cos(r.a) + Z * sin(r.a);
    return abs(u) < r.w / 2 + .3 && v > r.len * .5 && v < r.len + .4 && hub.cy > r.base + r.h * .4 && cos(hub.angle - r.heading) > .8
  });
  if (on && !hub.airborne) lip = { ramp: on, left: .35 };
  else if (lip) {
    lip.left -= dt;
    if (hub.airborne) {
      hub.vy = max(hub.vy, hub.speed * lip.ramp.slope * 1.15 + 1);
      lip = null
    } else if (lip.left < 0) lip = null
  }
}
function updateHarbour(dt = 0) {
  elapsed += dt;
  const t = elapsed, eye = camera.position, w = hub.walker, px = w?.x ?? hub.x ?? eye.x, pz = w?.z ?? hub.z ?? eye.z;
  moveFerry();
  moveCranes(t);
  launchCar(dt);
  // The pilot boat rounds between the channel and Isla Verde.
  const b = t * .045;
  pilot.position.set(610 + 95 * cos(b), sin(t * 1.3) * .12, -560 + 380 * sin(b));
  pilot.rotation.set(sin(t * 1.1) * .03, -atan2(-95 * sin(b), -380 * cos(b)), sin(t * .9) * .05);
  // Straddle carriers shuttle, and stop for whoever is near.
  fleet.forEach((c, i) => {
    const L = 1290, along = c.v % 2, z = -640 - (along < 1 ? along : 2 - along) * L, x = 327.1 - (z + 556) * .0375 + c.side * 9.2;
    if (hypot(x - px, z - pz) > 15) c.v += dt * 6.5 / L;
    pose(carriers, i, x, QUAY - .05, z, .0375 + (along < 1 ? 0 : PI))
  });
  carriers.instanceMatrix.needsUpdate = true;
  gulls.material.uniforms.time.value = beacons.material.uniforms.time.value = t % 3000;
  gulls.material.uniforms.eye.value.set(px, 0, pz);
  beacons.material.uniforms.scale.value = hub.renderer.domElement.height;
  if (!seen && w && (w.y ?? 0) > climb.top - .5 && hypot(w.x - climb.tip[0], w.z - climb.tip[1]) < 6) {
    seen = true;
    hub.teleportNotice?.('Mirador de la grúa · 47 m sobre la bahía');
    hub.emit?.('zone', { name: 'Mirador de la grúa', x: w.x, z: w.z })
  }
  // Something visible moves while the port is within sight.
  const reach = lite ? 500 : low ? 900 : 1600;
  return !hub.flat && (hypot(voyage.x - eye.x, voyage.z - eye.z) < reach ||
    eye.x > -420 - reach * .3 && eye.x < 1650 + reach && eye.z > -2100 - reach && eye.z < 1150 + reach)
}
register({ get updateHarbour() { return updateHarbour } });
updateHarbour(0);

const port = { stacked, tanks: tanks.size, climb, jumps, sail, course };
register({ get port() { return port } });

export { lorries, updateHarbour, climb, jumps, voyage, wake, yardFinish };
