import { hub, register } from '../core/hub.js';
import { PI, abs, atan2, floor, hypot, max, min, sin } from '../core/network.js';
import { cutout, lite } from '../core/graphics.js';
import { T, scene } from '../scene/world.js';
import { lightMaterial } from '../scene/daylight.js';
import { light } from '../core/thrift.js';
register({ get muros() { return muros } });

// Materials of the garden and plot walls of the south: weathered plaster,
// rubble, limed rubble, concrete block, brick, shuttered concrete, split stone,
// pierced blocks, curved tiles, wire and metal gates. All of them are drawn
// here by code, looking at the walls in Google Street View; no photograph is
// used. They lie as a thin skin over the plain walls, which keep the shadows
// and stand in for them from afar.
const N = lite ? 256 : 512, K = N / 512;
// name: [index, metres across, metres high]
const SKIN = {
  plaster: [0, 3.2, 3.2], rubble: [1, 2, 2], limed: [2, 1.8, 1.8], block: [3, 2, 2], brick: [4, 2, 2], concrete: [5, 3.6, 3.6], split: [6, 1.6, 1.6],
  lattice: [7, 1.6, 1.6], tile: [8, 1.76, .3], wire: [9, 1, 1], chain: [10, 1, 1], ribs: [11, 1.2, 2], bars: [12, 1.2, 2], slats: [13, 2, 1.1], cloth: [14, 2, 2], honeycomb: [15, 1.2, 1.2]
};
const COUNT = 16, data = new Uint8Array(N * N * 4 * COUNT);
let seed = 91; const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
const canvas = document.createElement('canvas'); canvas.width = canvas.height = N;
const ink = canvas.getContext('2d', { willReadFrequently: true });
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
// Draws in a square of 512 that repeats both ways.
function layer(name, back, draw, after) {
  const k = SKIN[name][0];
  ink.globalCompositeOperation = 'source-over'; ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, N, N); ink.setTransform(K, 0, 0, K, 0, 0);
  if (back) { ink.fillStyle = back; ink.fillRect(0, 0, 512, 512) }
  draw?.(ink);
  const d = ink.getImageData(0, 0, N, N).data;
  after?.(d);
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++ }
  // Holes keep the mean colour, or the edges darken from afar.
  if (n) for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 200) { d[i] = r / n; d[i + 1] = g / n; d[i + 2] = b / n }
  // Rows go up in the texture.
  for (let y = 0; y < N; y++) data.set(d.subarray(y * N * 4, (y + 1) * N * 4), (k * N + N - 1 - y) * N * 4)
}
const wrap = (x, y, r, f) => { for (const u of [-512, 0, 512]) for (const v of [-512, 0, 512]) if (x + u > -r && x + u < 512 + r && y + v > -r && y + v < 512 + r) f(x + u, y + v) };
function blotches(c, n, r0, r1, tones) { for (let i = 0; i < n; i++) { const r = r0 + (r1 - r0) * rnd(), t = tones[i % tones.length], f = .4 + .6 * rnd(), a = rnd() * 3; wrap(512 * rnd(), 512 * rnd(), r, (x, y) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, t); g.addColorStop(1, t.replace(/[\d.]+\)$/, '0)')); c.save(); c.translate(x, y); c.rotate(a); c.scale(1, f); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore() }) } }
function specks(d, amount) { for (let i = 0; i < d.length; i += 4) { const v = (rnd() - .5) * amount; d[i] += v; d[i + 1] += v; d[i + 2] += v } }
// Stones of a rubble wall: the nearest of a jittered set, mortar where two meet.
function stones(cols, rows, tones, mortar, joint, bulge) {
  const pts = [], cw = N / cols, ch = N / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pts.push([(i + .5 * (j % 2) + .15 + .7 * rnd()) * cw, (j + .15 + .7 * rnd()) * ch, tones[floor(rnd() * tones.length)], .85 + .3 * rnd()]);
  return d => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let a = 1e9, b = 1e9, best = null, bx = 0, by = 0;
      const J = floor(y / ch), I = floor(x / cw);
      for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) {
        const p = pts[(J + v + rows) % rows * cols + (I + u + cols) % cols];
        let dx = p[0] - x, dy = p[1] - y; if (dx > N / 2) dx -= N; if (dx < -N / 2) dx += N; if (dy > N / 2) dy -= N; if (dy < -N / 2) dy += N;
        const q = hypot(dx, dy * cw / ch); if (q < a) { b = a; a = q; best = p; bx = dx; by = dy } else if (q < b) b = q
      }
      const e = (b - a) / K, o = (y * N + x) * 4, n = (rnd() - .5) * 16;
      if (e < joint) { const s = 1 - .25 * e / joint; for (let k = 0; k < 3; k++) d[o + k] = mortar[k] * s + n * .6; continue }
      // Light falls from above left: the lower edge of a stone is darker.
      const lit = best[3] * (1 + bulge * ((by / ch) * .9 + (bx / cw) * .35)) * (e < joint + 5 ? .84 : 1);
      for (let k = 0; k < 3; k++) d[o + k] = best[2][k] * lit + n
    }
  }
}
layer('plaster', '#f0f0ee', c => {
  blotches(c, 34, 40, 150, ['rgba(120,112,98,.07)', 'rgba(255,255,255,.2)', 'rgba(150,140,120,.06)']);
  // Rain runs down from the top of the wall.
  for (let i = 0; i < 46; i++) { const x = 512 * rnd(), w = 1 + 5 * rnd(), y = 512 * rnd(), h = 60 + 210 * rnd(), a = .03 + .07 * rnd(); for (const v of [0, -512]) { const g = c.createLinearGradient(0, y + v, 0, y + v + h); g.addColorStop(0, `rgba(84,78,66,${a})`); g.addColorStop(1, 'rgba(84,78,66,0)'); c.fillStyle = g; c.fillRect(x, y + v, w, h) } }
  c.lineWidth = 1; for (let i = 0; i < 7; i++) { let x = 60 + 390 * rnd(), y = 40 + 300 * rnd(); c.strokeStyle = 'rgba(80,76,68,.3)'; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += 22 * (rnd() - .5); y += 6 + 14 * rnd(); c.lineTo(x, y) } c.stroke() }
  for (let i = 0; i < 4; i++) { const x = 512 * rnd(), y = 512 * rnd(), r = 4 + 9 * rnd(); wrap(x, y, 20, (X, Y) => { c.fillStyle = 'rgba(150,142,126,.16)'; c.beginPath(); for (let k = 0; k < 9; k++) c.lineTo(X + r * (.6 + .5 * abs(sin(k * 7 + i))) * Math.cos(k * .7), Y + r * (.5 + .5 * abs(sin(k * 3 + i))) * sin(k * .7)); c.fill() }) }
}, d => specks(d, 9));
layer('rubble', '#999', null, stones(7, 9, [[184, 170, 144], [163, 148, 122], [146, 134, 116], [172, 154, 126], [132, 124, 111], [190, 178, 155]], [196, 188, 172], 5, .34));
layer('limed', '#eee', null, stones(9, 12, [[244, 243, 238], [240, 238, 232], [248, 247, 243], [236, 233, 225]], [222, 218, 208], 3, .1));
layer('split', '#ddd', null, stones(6, 14, [[232, 222, 200], [221, 208, 182], [240, 232, 213], [210, 196, 168]], [186, 174, 150], 3, .26));
const courses = (c, w, h, joint, tone, dark) => {
  for (let j = 0; j * h < 512; j++) for (let i = -1; i * w < 512; i++) {
    const x = i * w + (j % 2) * w / 2, v = tone(i < 0 ? 512 / w - 1 : i + (x + w > 512 && j % 2 ? 0 : 0), j); c.fillStyle = v; c.fillRect(x + joint / 2, j * h + joint / 2, w - joint, h - joint);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + joint / 2, j * h + joint / 2, w - joint, 1.6); c.fillStyle = dark; c.fillRect(x + joint / 2, (j + 1) * h - joint / 2 - 1.8, w - joint, 1.8)
  }
};
{ const t = new Map(), tone = (i, j) => { const k = (i + 40) % (512 / 102.4) + ',' + j; if (!t.has(k)) t.set(k, grey(floor(206 + 34 * rnd()))); return t.get(k) }; layer('block', '#bdbbb5', c => { courses(c, 102.4, 51.2, 3, tone, 'rgba(60,58,52,.2)'); blotches(c, 14, 40, 120, ['rgba(70,66,56,.08)', 'rgba(255,255,255,.1)']) }, d => specks(d, 20)) }
{ const t = new Map(), P = ['#b56a4c', '#a85f44', '#c0775a', '#9b553d', '#b87255', '#8f5140'], tone = (i, j) => { const k = (i + 80) % 8 + ',' + j; if (!t.has(k)) t.set(k, P[floor(rnd() * 6)]); return t.get(k) }; layer('brick', '#c9bfae', c => { courses(c, 64, 17.0667, 3, tone, 'rgba(50,20,10,.25)'); blotches(c, 12, 40, 110, ['rgba(60,40,30,.1)', 'rgba(255,240,220,.08)']) }, d => specks(d, 18)) }
layer('concrete', '#dcdad3', c => {
  blotches(c, 30, 40, 160, ['rgba(80,76,66,.09)', 'rgba(255,255,255,.1)', 'rgba(110,100,80,.07)']);
  for (let x = 0; x < 512; x += 256) { c.fillStyle = 'rgba(70,68,60,.35)'; c.fillRect(x, 0, 2.4, 512); for (const y of [80, 230, 380]) for (const u of [50, 206]) { c.fillStyle = 'rgba(60,58,50,.5)'; c.beginPath(); c.arc(x + u, y, 3.2, 0, 7); c.fill() } }
  for (let y = 0; y < 512; y += 128) { c.fillStyle = 'rgba(70,68,60,.18)'; c.fillRect(0, y, 512, 1.6) }
  for (let i = 0; i < 60; i++) { const x = 512 * rnd(), a = .05 + .12 * rnd(), h = 120 + 300 * rnd(), g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(46,44,38,${a})`); g.addColorStop(1, 'rgba(46,44,38,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + 9 * rnd(), h) }
}, d => specks(d, 14));
// Pierced block: a rosette in every 20 cm.
layer('lattice', '#f4f3ef', c => {
  c.globalCompositeOperation = 'destination-out';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.save(); c.translate(i * 64 + 32, j * 64 + 32); for (let k = 0; k < 4; k++) { c.rotate(PI / 2); c.beginPath(); c.moveTo(5, 5); c.quadraticCurveTo(8, 22, 26, 26); c.quadraticCurveTo(22, 8, 5, 5); c.fill(); c.beginPath(); c.moveTo(-16, 28); c.lineTo(16, 28); c.quadraticCurveTo(3, 22, 0, 8); c.quadraticCurveTo(-3, 22, -16, 28); c.fill() } c.restore() }
  c.globalCompositeOperation = 'source-atop'; for (let i = 0; i <= 8; i++) { c.fillStyle = 'rgba(90,86,76,.35)'; c.fillRect(i * 64 - 1, 0, 2, 512); c.fillRect(0, i * 64 - 1, 512, 2) }
});
layer('honeycomb', '#e9e6e0', c => {
  c.globalCompositeOperation = 'destination-out';
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 64 + 32, j * 64 + 5); c.lineTo(i * 64 + 59, j * 64 + 32); c.lineTo(i * 64 + 32, j * 64 + 59); c.lineTo(i * 64 + 5, j * 64 + 32); c.fill() }
  c.globalCompositeOperation = 'source-atop'; for (let i = 0; i <= 8; i++) { c.fillStyle = 'rgba(30,24,20,.35)'; c.fillRect(i * 64 - 1, 0, 2, 512); c.fillRect(0, i * 64 - 1, 512, 2) }
});
// A row of curved tiles seen on their slope: rolls, channels and round lips.
layer('tile', '#8c4a33', c => {
  const P = ['#cd7c58', '#c4704e', '#d68a66', '#b96546', '#cf8462'];
  for (let i = 0; i < 8; i++) { const g = c.createLinearGradient(i * 64, 0, i * 64 + 64, 0); g.addColorStop(0, '#5f2f20'); g.addColorStop(.2, P[i % 5]); g.addColorStop(.45, '#e6a583'); g.addColorStop(.72, P[(i + 2) % 5]); g.addColorStop(1, '#5a2c1e'); c.fillStyle = g; c.fillRect(i * 64 + 6, 0, 52, 512) }
  blotches(c, 24, 20, 70, ['rgba(60,60,40,.2)', 'rgba(240,220,190,.16)']);
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 64 - 8, 512); c.lineTo(i * 64 - 8, 440); c.quadraticCurveTo(i * 64, 400, i * 64 + 8, 440); c.lineTo(i * 64 + 8, 512); c.fill() } c.beginPath(); c.moveTo(504, 512); c.lineTo(504, 440); c.lineTo(512, 420); c.lineTo(512, 512); c.fill()
}, d => specks(d, 16));
// Welded mesh, 5 by 10 cm, stiffened by folds; and the old twisted one.
layer('wire', null, c => { c.fillStyle = '#fff'; for (let i = 0; i < 20; i++) c.fillRect(i * 25.6 + 10, 0, 3.4, 512); for (let j = 0; j < 10; j++) c.fillRect(0, j * 51.2 + 20, 512, j % 5 ? 3 : 7) });
layer('chain', null, c => { c.strokeStyle = '#fff'; c.lineWidth = 2.8; for (let i = -10; i < 20; i++) { c.beginPath(); c.moveTo(i * 51.2, 0); c.lineTo(i * 51.2 + 512, 512); c.moveTo(i * 51.2 + 512, 0); c.lineTo(i * 51.2, 512); c.stroke() } });
layer('ribs', '#e4e4e2', c => { for (let i = 0; i < 12; i++) { const x = i * 42.6667, g = c.createLinearGradient(x, 0, x + 42.7, 0); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.12, 'rgba(255,255,255,.3)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(x, 0, 42.7, 512) } blotches(c, 10, 30, 90, ['rgba(90,60,30,.1)', 'rgba(255,255,255,.1)']) });
layer('bars', null, c => { for (let i = 0; i < 10; i++) { c.fillStyle = '#fff'; c.fillRect(i * 51.2 + 20, 0, 8, 512); c.fillStyle = '#9a9a9a'; c.fillRect(i * 51.2 + 26, 0, 3, 512) } });
layer('slats', '#e8e8e6', c => { for (let j = 0; j < 10; j++) { const y = j * 51.2, g = c.createLinearGradient(0, y, 0, y + 51.2); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(.75, 'rgba(0,0,0,.08)'); g.addColorStop(.92, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = g; c.fillRect(0, y, 512, 51.2) } });
layer('cloth', '#e2e2e2', c => { for (let i = 0; i < 128; i++) { c.fillStyle = `rgba(0,0,0,${.06 + .14 * rnd()})`; c.fillRect(i * 4, 0, 2, 512); c.fillRect(0, i * 4, 512, 1.4) } blotches(c, 14, 40, 130, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.14)']) });

const sheets = new T.DataArrayTexture(data, N, N, COUNT);
sheets.wrapS = sheets.wrapT = T.RepeatWrapping; sheets.magFilter = T.LinearFilter; sheets.minFilter = T.LinearMipmapLinearFilter;
sheets.generateMipmaps = true; sheets.anisotropy = lite ? 1 : 8; sheets.needsUpdate = true;

const cloth = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, alphaToCoverage: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 });
cloth.onBeforeCompile = shader => {
  shader.uniforms.wallSheets = { value: sheets };
  shader.uniforms.samplesK = cutout;
  shader.vertexShader = 'attribute vec3 face;varying vec3 vFace;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFace=face;');
  shader.fragmentShader = 'precision highp sampler2DArray;uniform sampler2DArray wallSheets;uniform float samplesK;varying vec3 vFace;\n' + shader.fragmentShader
    .replace('#include <map_fragment>', `vec4 wall=texture(wallSheets,vec3(vFace.xy,floor(vFace.z+.5)));
      if(wall.a<(samplesK>.5?.06:.3))discard;
      diffuseColor.rgb*=pow(wall.rgb,vec3(2.2));`)
    .replace('#include <dithering_fragment>', `#include <dithering_fragment>\ngl_FragColor.a=samplesK>.5?wall.a:1.;`)
};
lightMaterial(cloth, 'objects');

// ------------------------------------------------------------------- pieces
const SIDE = 160, chunks = new Map(), tint = new T.Color();
// a, b along the foot, c, d along the top; u in metres along, v in metres up.
function skin(name, a, b, c, d, u, U, v, V, color = 0xffffff, light = 1) {
  const [k, w, h] = SKIN[name], id = floor(a[0] / SIDE) * 10000 + floor(a[2] / SIDE);
  let q = chunks.get(id); if (!q) chunks.set(id, q = { P: [], C: [], F: [], I: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
  const i = q.P.length / 3; tint.set(color);
  for (const p of [a, b, c, d]) { q.P.push(p[0], p[1], p[2]); q.C.push(tint.r * light, tint.g * light, tint.b * light) }
  q.F.push(u / w, v / h, k, U / w, v / h, k, U / w, V / h, k, u / w, V / h, k); q.I.push(i, i + 1, i + 2, i, i + 2, i + 3)
}
// A gate between two points of a line, closed. kind: 'sheet' ribbed metal,
// 'bars', 'slats' of a garage, 'wire', or 'half': metal below and bars above.
function leaf(p, q, H, kind, color, { frame = true, arch = 0 } = {}) {
  const L = hypot(q[0] - p[0], q[2] - p[2]); if (L < .3) return;
  const u = (q[0] - p[0]) / L, w = (q[2] - p[2]) / L, at = (s, y, o = 0) => [p[0] + u * s - w * o, p[1] + (q[1] - p[1]) * s / L + y, p[2] + w * s + u * o];
  const put = (name, s, S, y, Y, k = color, f = 1, o = 0) => skin(name, at(s, y, o), at(S, y, o), at(S, Y, o), at(s, Y, o), s, S, y, Y, k, f);
  const n = L > 2.4 && kind !== 'slats' ? 2 : 1;
  if (kind === 'half') { put('ribs', 0, L, .06, H * .7); put('bars', 0, L, H * .7, H) } else put({ sheet: 'ribs', bars: 'bars', slats: 'slats', wire: 'wire' }[kind], 0, L, .06, H);
  if (!frame) return;
  for (let i = 0; i < n; i++) {
    const s = L * i / n + .02, S = L * (i + 1) / n - .02;
    for (const o of [-.03, .03]) { for (const x of [s, S - .06]) put('plaster', x, x + .06, .04, H, color, .82, o); for (const y of kind === 'bars' ? [.06, H * .5, H - .1] : [.06, H - .08]) put('plaster', s, S, y, y + .06, color, .82, o) }
  }
  if (n === 2) put('ribs', L / 2 - .09, L / 2 - .05, H * .42, H * .5, 0x222222, 1, -.05);
  if (arch) for (const o of [-.16, .16]) put('plaster', 0, L, H + .05, H + arch, 0xffffff, 1, o)
}
let raised = 0;
// Called once every district has placed its walls. One mesh holds them all and
// draws the squares that are near and in sight, neighbours in one call.
const REACH = 330, pieces = [], from = new T.Vector3();
let all = null;
function raise() {
  const squares = [...chunks].sort((a, b) => a[0] - b[0]).map(([, q]) => q), g = new T.BufferGeometry();
  let corners = 0, count = 0;
  for (const q of squares) { corners += q.P.length / 3; count += q.I.length }
  const P = new Float32Array(corners * 3), C = new Float32Array(corners * 3), F = new Float32Array(corners * 3), I = new Uint32Array(count), box = new T.Box3();
  corners = count = 0;
  for (const q of squares) {
    P.set(q.P, corners * 3); C.set(q.C, corners * 3); F.set(q.F, corners * 3);
    for (let i = 0; i < q.I.length; i++) I[count + i] = q.I[i] + corners;
    const points = P.subarray(corners * 3, corners * 3 + q.P.length), ball = new T.Sphere(box.setFromArray(points).getCenter(new T.Vector3()));
    for (let i = 0; i < points.length; i += 3) ball.radius = max(ball.radius, hypot(points[i] - ball.center.x, points[i + 1] - ball.center.y, points[i + 2] - ball.center.z));
    pieces.push({ start: count, count: q.I.length, ball });
    corners += q.P.length / 3; count += q.I.length
  }
  for (const [name, array] of [['position', P], ['color', C], ['face', F]]) g.setAttribute(name, new T.BufferAttribute(array, 3));
  g.setIndex(new T.BufferAttribute(I, 1));
  light(g);
  all = new T.Mesh(g, [cloth]);
  all.frustumCulled = false;
  all.matrixAutoUpdate = all.matrixWorldAutoUpdate = false;
  scene.add(all);
  raised = count / 3;
  chunks.clear()
}
// Near the player, whoever looks: the sun and the mirrors draw the same ones.
hub.selectWalls = (eye, frustum) => {
  if (!all) return;
  const { groups } = all.geometry;
  let last = null;
  groups.length = 0;
  from.setFromMatrixPosition(eye.matrixWorld);
  for (const p of pieces) if (from.distanceTo(p.ball.center) / eye.zoom < REACH && frustum.intersectsSphere(p.ball)) {
    if (last && last.start + last.count === p.start) last.count += p.count;
    else groups.push(last = { start: p.start, count: p.count, materialIndex: 0 })
  }
  all.visible = groups.length > 0
};
hub.raiseWalls = raise;
const muros = { get triangles() { return raised } };
export { leaf, muros, raise, skin };
