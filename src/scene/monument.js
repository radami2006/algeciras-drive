import { elevation } from '../core/terrain.js';
import { PI, cos, hypot, nearest, sin } from '../core/network.js';
import { T, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';
import { low } from '../core/graphics.js';
import { ranges, stretch } from './ranges.js';
import { light } from '../core/thrift.js';

// Simple solids for landmarks that are seen from far away. Each district
// adds its own and calls raise() once: one mesh, drawn at any distance.
let position = [], colour = [], sparks = [], hues = [];
// Lamps of the landmarks: [x, y, z]; those at street height also light the ground.
const beacons = [];
const rgb = new T.Color();

// glow: 0 lit by the sky, 1 a lamp at night, 2 always burning (the flare),
// -1 corrugated sheet with its joints and its dirt.
function face(points, c, glow = 0) {
  rgb.set(c);
  const { r, g, b } = rgb, p = points[0];
  for (let i = 2; i < points.length; i++) {
    const q = points[i - 1], s = points[i];
    position.push(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]);
    colour.push(r, g, b, glow, r, g, b, glow, r, g, b, glow)
  }
}
function spark(x, y, z, c) {
  rgb.set(c);
  sparks.push(x, y, z); hues.push(rgb.r, rgb.g, rgb.b);
  beacons.push([x, y, z])
}
function block(x, y, z, w, h, d, c, a = 0, glow = 0) {
  if (glow === 1 && h > .3) spark(x, y + h / 2, z, c);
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
  if (glow === 1 && h > .3) spark(x, y + h / 2, z, c);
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

// Threshold, centre line, touchdown marks and edge lamps of a runway.
function paintRunway(line) {
  const [rx, rz, RX, RZ] = line, length = hypot(RX - rx, RZ - rz), ux = (RX - rx) / length, uz = (RZ - rz) / length;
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
}

// A lamp keeps a couple of pixels however far it is: that is how a refinery,
// a quay or a runway shows at night across the bay.
const glare = new T.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending,
  uniforms: { lampK: atm.lampK, span: { value: 700 } },
  vertexShader: `
    attribute vec3 hue;
    uniform float span,lampK; varying vec3 tint;
    void main(){
      vec3 rel=position-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      vec3 v=mat3(viewMatrix)*rel;
      float d=length(v);
      v*=1.-min(.8,d*.2)/d;
      tint=hue*lampK*exp(-d*.00022);
      gl_PointSize=lampK<.02 ? 0. : clamp(span*2.4/d,span*.0055,span*.12);
      gl_Position=lampK<.02 ? vec4(2.,2.,2.,1.) : projectionMatrix*vec4(v,1.);
    }`,
  fragmentShader: `
    varying vec3 tint;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(tint*(1.-smoothstep(.1,.45,r)+pow(max(0.,1.-r),2.4)*.55),1.);
    }`
});

// One material for all the landmarks.
const stone = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { ...atm },
  vertexShader: `
    attribute vec4 tone;
    varying vec4 c;
    varying vec3 w,fine;
    void main(){
      c=vec4(tone.rgb*tone.rgb,tone.a*3.-1.);
      w=position;
      vec3 rel=fine=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec4 c;
    varying vec3 w,fine;
    ${atmGLSL}
    void main(){
      vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view);
      vec3 paint=c.rgb;
      if(c.a<-.5){
        // The angle is rounded: its last digits, times the size of the map, are noise.
        float turn=floor(atan(N.x+1e-5,-N.z)*150.+.5)/150.;
        vec2 across=vec2(cos(turn),sin(turn));
        float u=dot(w.xz,across), near1=1.-smoothstep(25.,95.,d), near2=1.-smoothstep(160.,700.,d);
        paint*=1.+.13*near1*sin(u*7.);
        float sheet=floor(u/5.5), stain=fract(sin(sheet*91.7+floor(w.y/9.)*17.3)*4375.5);
        paint*=1.-.1*near2*(stain-.4);
        paint*=1.-.2*near2*step(.985,fract(u/5.5));
        float run=fract(sin(floor(u*1.7)*12.98)*4375.5);
        paint=mix(paint,vec3(.42,.3,.22),near1*.2*step(.86,run)*(1.-abs(N.y)));
      }
      vec3 lit=paint*skyLightRaw(max(0.,dot(N,sunVec)))*1.1*(.9+.1*N.y);
      float mist=.78*(1.-exp(-d*.00016));
      vec3 rgb=mix(lit,hazeTint*vec3(.9,.93,.94),mist);
      float lamp=c.a>1.5 ? 1. : max(c.a,0.)*lampK;
      gl_FragColor=vec4(mix(rgb,c.rgb*1.25,lamp*(1.-mist*.5)),1.);
    }`
});

const stones = [stone];

// The lamps of what has been drawn, as points of light.
function kindle() {
  if (!sparks.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(sparks, 3));
  g.setAttribute('hue', new T.Float32BufferAttribute(hues, 3));
  g.computeBoundingSphere();
  const lights = new T.Points(g, glare);
  lights.renderOrder = 7;
  lights.layers.set(1);
  lights.onBeforeRender = r => { glare.uniforms.span.value = r.domElement.height };
  scene.add(lights);
  sparks = []; hues = []
}
// Triangles of three corners each go in; a face of several keeps one copy of
// every corner. The colours become bytes, by their square root so that the dark
// ones keep their steps.
function solid(points, tones) {
  const n = points.length / 3, corner = new Uint32Array(n), index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
  const same = (a, b) => {
    const p = a * 3, q = b * 3, s = a * 4, u = b * 4;
    return points[p] === points[q] && points[p + 1] === points[q + 1] && points[p + 2] === points[q + 2] &&
      tones[s] === tones[u] && tones[s + 1] === tones[u + 1] && tones[s + 2] === tones[u + 2] && tones[s + 3] === tones[u + 3]
  };
  let count = 0;
  for (let i = 0; i < n; i += 3) {
    // The next triangle of a fan shares its first corner and the last one.
    const fan = i && same(i, i - 3) && same(i + 1, i - 1);
    index[i] = fan ? index[i - 3] : count;
    if (!fan) corner[count++] = i;
    index[i + 1] = fan ? index[i - 1] : count;
    if (!fan) corner[count++] = i + 1;
    index[i + 2] = count;
    corner[count++] = i + 2
  }
  const place = new Float32Array(count * 3), paint = new Uint8Array(count * 4);
  for (let k = 0; k < count; k++) {
    const p = corner[k] * 3, q = corner[k] * 4;
    for (let i = 0; i < 3; i++) { place[k * 3 + i] = points[p + i]; paint[k * 4 + i] = Math.round(Math.sqrt(tones[q + i]) * 255) }
    paint[k * 4 + 3] = Math.round((tones[q + 3] + 1) * 85)
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(place, 3));
  geometry.setAttribute('tone', new T.BufferAttribute(paint, 4, true));
  geometry.setIndex(new T.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  light(geometry);
  const m = new T.Mesh(geometry, stone);
  m.layers.enable(1);
  return m
}
function raise() {
  const all = solid(position, colour);
  scene.add(all);
  kindle();
  position = []; colour = [];
  return all
}
// The same for a wide field of small parts, such as a refinery: what is less
// than a couple of pixels across from far away is only drawn near, by squares.
const fields = [], box = new T.Box3(), at = new T.Vector3();
function raiseField(tile = 420) {
  // First where each triangle goes, then one copy into buffers of the size.
  const n = position.length / 9, home = new Array(n), cells = new Map(), k = low ? .6 : 1, large = { count: 0 };
  for (let t = 0, i = 0; t < n; t++, i += 9) {
    const a = position[i], b = position[i + 1], c = position[i + 2];
    const u = position[i + 3] - a, v = position[i + 4] - b, w = position[i + 5] - c, p = position[i + 6] - a, q = position[i + 7] - b, r = position[i + 8] - c;
    const X = v * r - w * q, Y = w * p - u * r, Z = u * q - v * p, size = Math.sqrt(Math.sqrt(X * X + Y * Y + Z * Z) / 2);
    let out = large;
    if (size < 3.5) {
      const key = ((Math.floor(a / tile) + 500) * 1000 + Math.floor(c / tile) + 500) * 2 + (size < 1.2 ? 0 : 1);
      out = cells.get(key);
      if (!out) cells.set(key, out = { count: 0, fine: size < 1.2 })
    }
    out.count++;
    home[t] = out
  }
  const small = n - large.count, spots = new Float32Array(small * 9), paints = new Float32Array(small * 12), bulk = new Float32Array(large.count * 9), tones = new Float32Array(large.count * 12);
  let from = 0;
  for (const c of cells.values()) { c.start = c.next = from; from += c.count }
  large.next = 0;
  for (let t = 0; t < n; t++) {
    const out = home[t], big = out === large, P = big ? bulk : spots, C = big ? tones : paints, o = out.next++;
    for (let i = 0; i < 9; i++) P[o * 9 + i] = position[t * 9 + i];
    for (let i = 0; i < 12; i++) C[o * 12 + i] = colour[t * 12 + i]
  }
  const pieces = [];
  for (const c of cells.values()) {
    const points = spots.subarray(c.start * 9, (c.start + c.count) * 9);
    box.setFromArray(points).getCenter(at);
    let r = 0;
    for (let i = 0; i < points.length; i += 3) r = Math.max(r, (points[i] - at.x) ** 2 + (points[i + 1] - at.y) ** 2 + (points[i + 2] - at.z) ** 2);
    r = Math.sqrt(r);
    pieces.push({ start: c.start * 3, count: c.count * 3, ball: new T.Sphere(at.clone(), r), reach: (c.fine ? 460 : 1900) * k + r })
  }
  if (pieces.length) {
    const m = solid(spots, paints);
    m.frustumCulled = false;
    m.userData.pieces = pieces;
    ranges(m, pieces.length);
    fields.push(m);
    scene.add(m)
  }
  const all = solid(bulk, tones);
  scene.add(all);
  kindle();
  position = []; colour = [];
  return all
}

// The pieces within reach and in sight. The sun draws them with a material of
// its own, one call for each.
function selectFields(eye, frustum, sun) {
  at.setFromMatrixPosition(eye.matrixWorld);
  for (const m of fields) {
    const { groups } = m.geometry;
    m._multiDrawCount = groups.length = 0;
    m.isBatchedMesh = !sun;
    m.material = sun ? stones : stone;
    for (const p of m.userData.pieces) if (at.distanceTo(p.ball.center) < p.reach * eye.zoom && frustum.intersectsSphere(p.ball)) {
      if (sun) groups.push({ start: p.start, count: p.count, materialIndex: 0 });
      else stretch(m, p.start, p.count, true)
    }
    m.visible = sun ? groups.length > 0 : m._multiDrawCount > 0
  }
}

export { selectFields, beacons, face, block, tube, beam, free, paintRunway, raise, raiseField };
