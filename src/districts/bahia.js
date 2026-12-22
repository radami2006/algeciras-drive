import { elevation } from '../core/terrain.js';
import { PI, bayRunway, bayTanks, buildings, cos, hypot, max, nearest, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { T, scene } from '../scene/world.js';
import { atm, atmGLSL } from '../scene/skystate.js';

// The landmarks of the bay outside Algeciras: the refinery and its tanks, the
// airfield and the border, the castle, the cable car, the mosque and the
// lighthouse of Gibraltar. Positions come from OpenStreetMap; heights are
// published figures (Rock towers) or estimates (chimneys and tanks). They are
// one mesh, drawn at any distance, because they are seen from across the bay.
const position = [], colour = [], rgb = new T.Color();

// glow: 0 lit by the sky, 1 a lamp at night, 2 always burning (the flare).
function face(points, c, glow = 0) {
  rgb.set(c);
  for (let i = 2; i < points.length; i++) for (const p of [points[0], points[i - 1], points[i]]) {
    position.push(...p);
    colour.push(rgb.r, rgb.g, rgb.b, glow)
  }
}
function block(x, y, z, w, h, d, c, a = 0, glow = 0) {
  const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const u = i * w / 2, v = j * d / 2;
    return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)]
  });
  p.forEach(([u, v], i) => {
    const [U, V] = p[(i + 1) % 4];
    face([[u, y, v], [U, y, V], [U, y + h, V], [u, y + h, v]], c, glow)
  });
  face(p.map(([u, v]) => [u, y + h, v]), c, glow)
}
function tube(x, y, z, r, R, h, c, n = 12, top = c, glow = 0) {
  const at = (i, q, v) => [x + q * cos(i * 2 * PI / n), v, z + q * sin(i * 2 * PI / n)];
  const lid = [];
  for (let i = 0; i < n; i++) {
    face([at(i, r, y), at(i + 1, r, y), at(i + 1, R, y + h), at(i, R, y + h)], c, glow);
    lid.push(at(i, R, y + h))
  }
  if (R > .01) face(lid, top, glow)
}
function beam(a, b, w, c) {
  const d = hypot(b[0] - a[0], b[2] - a[2]) || 1, u = (b[2] - a[2]) / d * w / 2, v = (a[0] - b[0]) / d * w / 2;
  face([[a[0] - u, a[1], a[2] - v], [a[0] + u, a[1], a[2] + v], [b[0] + u, b[1], b[2] + v], [b[0] - u, b[1], b[2] - v]], c);
  face([[a[0], a[1] - w / 2, a[2]], [a[0], a[1] + w / 2, a[2]], [b[0], b[1] + w / 2, b[2]], [b[0], b[1] - w / 2, b[2]]], c)
}
const free = (x, z, r) => (nearest(x, z)?.dist ?? 99) > r;
const clear = (x, z, r) => free(x, z, r + 5) && !buildings.some(([, p]) => Math.abs(p[0] - x) < 60 && Math.abs(p[1] - z) < 60 && hypot(p[0] - x, p[1] - z) < r + 8);

// ---- tank farms ----
for (const [x, z, r, h] of bayTanks) {
  const y = elevation(x, z) - .8, n = r > 14 ? 18 : 12;
  tube(x, y, z, r, r, h + .8, 0xf1efe6, n, 0xdfdfd8);
  tube(x, y + h * .93, z, r + .25, r + .25, .35, 0xa9aca9, n, 0xbfc0bb);
  block(x + r + .5, y, z, 1, h + 1.6, .9, 0x8f9493);
  solidCircle?.(x, z, r, h)
}

// ---- refinery ----
// Process units on the free ground in the middle of the tank farm.
const works = bayTanks.filter(([x, z, r]) => x > 2300 && x < 5200 && z < -5600 && r > 8);
if (works.length) {
  const cx = works.reduce((n, q) => n + q[0], 0) / works.length, cz = works.reduce((n, q) => n + q[1], 0) / works.length;
  const spots = [];
  for (let ring = 0; ring < 16 && spots.length < 18; ring++) for (let k = 0; k < max(1, ring * 6) && spots.length < 18; k++) {
    const x = cx + ring * 48 * cos(k * PI / 3 / max(1, ring)), z = cz + ring * 48 * sin(k * PI / 3 / max(1, ring));
    if (elevation(x, z) < 1 || bayTanks.some(t => hypot(t[0] - x, t[1] - z) < t[2] + 17) || !clear(x, z, 12)) continue;
    spots.push([x, z])
  }
  spots.forEach(([x, z], i) => {
    const y = elevation(x, z) - .5, stack = [70, 0, 95, 0, 0, 78, 0][i % 7];
    block(x, y, z, 15, .7, 15, 0x9d9a90);
    if (stack) {
      for (let k = 0; k < 6; k++) {
        const v = k * stack / 6, r = 3.1 - k * .28;
        tube(x, y + v, z, r, r - .28, stack / 6, k > 2 && k % 2 ? 0xb8402f : 0xdcd8cd, 12, 0x3a3835)
      }
      block(x, y + stack, z, .8, .8, .8, 0xff3a22, 0, 1)
    } else {
      // A frame of pipes and platforms round two columns.
      const h = 22 + i * 7 % 19;
      tube(x - 3, y, z, 1.8, 1.8, h, 0xb9bcba, 10);
      tube(x + 3.4, y, z + 2, 1.2, 1.2, h * .74, 0xa7aba9, 10);
      for (const [u, v] of [[-6, -5], [6, -5], [6, 5], [-6, 5]]) block(x + u, y, z + v, .4, h * .62, .4, 0x74797a);
      for (let k = 1; k < 5; k++) {
        block(x, y + k * h * .15, z, 12.4, .3, 10.4, 0x83888a);
        for (const u of [-6, 0, 6]) block(x + u, y + k * h * .15 + 1.6, z + (k % 2 ? 5 : -5), .5, .35, .5, 0xffd58a, 0, 1)
      }
      block(x - 3, y + h, z, .6, .6, .6, 0xff3a22, 0, 1)
    }
    solidBox(x, z, 14, 14, 0)
  });
  // The flare stack.
  const [x, z] = spots[spots.length - 1] || [cx, cz], y = elevation(x + 24, z);
  tube(x + 24, y, z, .8, .6, 62, 0x8a8d8c, 8);
  tube(x + 24, y + 62, z, .7, 1.5, 3, 0xffb040, 8, 0xffd070, 2);
  tube(x + 24, y + 65, z, 1.5, .01, 6, 0xff8a24, 8, 0xff8a24, 2)
}

// ---- the runway, level with the road that crosses it ----
const [rx, rz, RX, RZ] = bayRunway, length = hypot(RX - rx, RZ - rz), ux = (RX - rx) / length, uz = (RZ - rz) / length;
const paint = (s, t, w, d, c = 0xe9e7df) => {
  const at = (a, b) => { const x = rx + ux * a - uz * b, z = rz + uz * a + ux * b; return [x, elevation(x, z) + .035, z] };
  if (!free(at(s, t)[0], at(s, t)[2], 8)) return;
  for (let a = s - w / 2; a < s + w / 2 - .01; a += 6) {
    const b = Math.min(s + w / 2, a + 6);
    face([at(a, t - d / 2), at(b, t - d / 2), at(b, t + d / 2), at(a, t + d / 2)], c)
  }
};
for (let s = 90; s < length - 80; s += 50) paint(s, 0, 30, .9);
for (let s = 9; s < length; s += 18) for (const t of [-21, 21]) paint(s, t, 18, .9);
for (const s of [26, length - 26]) for (let t = -18; t <= 18; t += 3.6) if (t) paint(s, t, 28, 1.8);
for (const s of [190, length - 190]) for (const t of [-8, 8]) paint(s, t, 44, 5);
for (let s = 0; s <= length; s += 60) for (const t of [-28, 28]) {
  const x = rx + ux * s - uz * t, z = rz + uz * s + ux * t;
  if (free(x, z, 9) && elevation(x, z) > .3) block(x, elevation(x, z), z, .35, .35, .35, 0xffe9b0, 0, 1)
}

// ---- the border ----
// A canopy over the road, empty booths beside it and what is left of the fence.
{
  const gate = nearest(8252, -2782);
  if (gate) {
    const s = gate.s, a = Math.atan2(s.Z - s.z, s.X - s.x), x = gate.x, z = gate.z, y = elevation(x, z);
    const at = (u, v) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
    const span = [];
    for (const side of [-1, 1]) {
      // Stand clear of the parallel carriageway.
      let v = side * 8.2;
      while (Math.abs(v) < 26 && !free(...at(0, v), 8.6)) v += side;
      span.push(v);
      for (const u of [-6, 6]) {
        const [X, Z] = at(u, v);
        block(X, y - .3, Z, .45, 6, .45, 0xd6d6d0, a);
        solidBox(X, Z, .5, .5, 0)
      }
      const [X, Z] = at(0, v);
      block(X, y, Z, 3.6, 2.7, 1.9, 0xe7e5dc, a);
      block(X, y + 1.1, Z, 3.7, .9, 2, 0x31434b, a);
      solidBox(X, Z, 3.6, 1.9, 0)
    }
    const width = span[1] - span[0] + 4.6, [X, Z] = at(0, (span[0] + span[1]) / 2);
    block(X, y + 5.7, Z, 15, .9, width, 0xeeece4, a);
    block(X, y + 5.85, Z, 15.1, .5, width + .1, 0x1f3f6d, a);
    for (const v of [-4, 4]) { const [X, Z] = at(0, v); block(X, y + 5.6, Z, 2.4, .12, .4, 0xfff2cf, a, 1) }
  }
  // The fence came down in July 2026: its footing and a few cut posts remain.
  for (let x = 7660; x < 9060; x += 5) {
    const z = -2757 + 8 * sin((x - 7660) / 400), y = elevation(x, z);
    if (y < .3 || !free(x, z, 8) || !free(x + 5, z, 8)) continue;
    block(x + 2.5, y - .3, z, 5, .36, .5, 0xa8a79f);
    if (x % 3 === 0) block(x, y, z, .12, .5 + x % 7 * .09, .12, 0x7f8788)
  }
}

// ---- the Rock ----
{
  // Tower of Homage of the Moorish castle.
  let x = 8127, z = -1576, y = elevation(x, z) - 6;
  block(x, y, z, 21, 27, 19, 0xdcc6a0, .2);
  for (let i = -2; i <= 2; i++) for (const v of [-9, 9]) block(x + (i * 4.6) * cos(.2) - v * sin(.2), y + 27, z + (i * 4.6) * sin(.2) + v * cos(.2), 2.2, 1.7, 1, 0xd0b991, .2);
  solidBox(x, z, 21, 19, 0);
  // Europa Point lighthouse, 49 m above the sea.
  x = 8564; z = 2258; y = elevation(x, z) - .5;
  tube(x, y, z, 3.6, 3.2, 7, 0xefece2, 14);
  tube(x, y + 7, z, 3.2, 2.9, 5, 0xb23a2c, 14);
  tube(x, y + 12, z, 2.9, 2.6, 5, 0xefece2, 14);
  tube(x, y + 17, z, 3.5, 3.5, .5, 0xdedbd0, 14);
  tube(x, y + 17.5, z, 1.7, 1.7, 2.4, 0xfff0b8, 10, 0x39413f, 1);
  tube(x, y + 19.9, z, 2, .1, 1.5, 0x39413f, 10);
  // Minaret (71 m) and dome of the mosque.
  x = 8489; z = 2015; y = elevation(x, z) - .5;
  block(x, y, z, 6.4, 50, 6.4, 0xf0ede2);
  block(x, y + 50, z, 7.4, 1.2, 7.4, 0xc9b98f);
  block(x, y + 51.2, z, 4, 11, 4, 0xf0ede2);
  tube(x, y + 62.2, z, 2.3, .1, 6, 0x4b7c6c, 10);
  const dome = buildings.find(([, p]) => hypot(p[0] - 8495, p[1] - 1995) < 45);
  const roof = y + (dome ? dome[0] : 9);
  for (let k = 0; k < 4; k++) tube(8500, roof + 6 * sin(k * PI / 8), 1996, 7 * cos(k * PI / 8), 7 * cos((k + 1) * PI / 8), 6 * (sin((k + 1) * PI / 8) - sin(k * PI / 8)), 0xe8e3d4, 14);
  // Cable car: base by the Alameda gardens, one pylon and the top station.
  const low = [7982, -332], high = [8532, -468], stop = t => [low[0] + (high[0] - low[0]) * t, low[1] + (high[1] - low[1]) * t];
  const wire = [0, .56, 1].map(t => { const [u, v] = stop(t); return [u, elevation(u, v) + (t === .56 ? 32 : 9), v] });
  wire.forEach(([u, v, w], i) => {
    const b = elevation(u, w);
    if (i === 1) { block(u, b - 2, w, 2, v - b + 2, 2, 0x8d9492); block(u, v, w, 1.4, .8, 7, 0x8d9492) }
    else block(u, b - 5, w, 16, v - b + 7, 13, 0xd8d4c6)
  });
  for (let i = 0; i < 2; i++) for (const side of [-2.6, 2.6]) {
    const a = wire[i], b = wire[i + 1];
    for (let k = 0; k < 8; k++) {
      const p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 14 * t * (1 - t), a[2] + (b[2] - a[2]) * t + side];
      beam(p(k / 8), p((k + 1) / 8), .14, 0x3b4040)
    }
    const t = side > 0 ? .4 : .7;
    block(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 14 * t * (1 - t) - 3.4, a[2] + (b[2] - a[2]) * t + side, 3.6, 2.6, 2, 0xc33f2e)
  }
  // Aerials on the summits.
  for (const [u, v, h] of [[8736, -1536, 44], [8737, -1460, 36], [8724, 664, 40], [8618, 172, 30], [8484, -349, 26]]) {
    tube(u, elevation(u, v) - 1, v, .8, .25, h, 0xc9c9c4, 6);
    block(u, elevation(u, v) + h - 1, v, .7, .7, .7, 0xff3a22, 0, 1)
  }
}

const geometry = new T.BufferGeometry();
geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
geometry.setAttribute('tone', new T.Float32BufferAttribute(colour, 4));
geometry.computeBoundingSphere();
const bahia = new T.Mesh(geometry, new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { ...atm },
  vertexShader: `
    attribute vec4 tone;
    varying vec4 c;
    varying vec3 w;
    void main(){
      c=tone;
      w=position;
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec4 c;
    varying vec3 w;
    ${atmGLSL}
    void main(){
      vec3 N=normalize(cross(dFdx(w),dFdy(w)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view);
      vec3 lit=c.rgb*skyLightRaw(max(0.,dot(N,sunVec)))*1.1*(.9+.1*N.y);
      float mist=.78*(1.-exp(-d*.00016));
      vec3 rgb=mix(lit,hazeTint*vec3(.9,.93,.94),mist);
      float lamp=c.a>1.5 ? 1. : c.a*lampK;
      gl_FragColor=vec4(mix(rgb,c.rgb*1.25,lamp*(1.-mist*.5)),1.);
    }`
}));
bahia.layers.enable(1);
scene.add(bahia);

export { bahia };
