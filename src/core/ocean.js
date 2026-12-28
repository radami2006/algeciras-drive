import { hub } from './hub.js';
import { elevation, elevations, gridDepth, gridWidth, south, southDepth, southZ } from './terrain.js';
import { areas, hypot, max, min } from './network.js';
import { insideRing } from './roam.js';

// The sea as numbers: how far the shore is, what kind of shore, how deep the
// water, how open to the swell, and how high it stands at a point right now.
// scene/sea.js draws the same waves from the same constants, so whatever
// floats agrees with what is seen. elevation() keeps its flat shelf at -1 m.

// ---- chart of the shore: one node every 24 m, made on first use ----
const STEP = 24, X0 = -10560, Z0 = -9240, W = 857, H = 1376, WET = 2;
let far = null, open = null, kind = null;      // signed metres to the shore, 0..1, 1 beach .5 rock 0 quay
const smooth = (a, b, v) => { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v) };
const SHELF = southZ / 6 + 1540;               // row of the first node of Tangier, from Z0
function node(i, j) {
  if (i < 0) i = 0; else if (i >= gridWidth) i = gridWidth - 1;
  if (j < 0) j = 0;
  if (j < gridDepth) return elevations[j * gridWidth + i];
  if (j < SHELF) return -20;
  return south[min(southDepth - 1, j - SHELF) * gridWidth + i]
}
// What the shore is made of at a land node beside the water.
function material(x, z, beach) {
  if (beach) return 1;
  let level = 0;
  for (let k = 0; k < 8; k++) level = max(level, min(9, elevation(x + 13 * Math.cos(k * .785), z + 13 * Math.sin(k * .785))));
  return level < 1.5 ? 1 : level < 3.4 ? 0 : .5
}
function survey() {
  const N = W * H, sand = new Uint8Array(N), nearLand = new Uint8Array(N), nearSea = new Uint8Array(N);
  far = new Float32Array(N).fill(1e5); open = new Float32Array(N); kind = new Float32Array(N);
  const wet = new Uint8Array(N);
  for (const [name, p] of areas) {
    if (name !== 'beach') continue;
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (let i = 0; i < p.length; i += 2) { a = min(a, p[i]); b = max(b, p[i]); c = min(c, p[i + 1]); d = max(d, p[i + 1]) }
    for (let j = max(1, Math.floor((c - Z0) / STEP) - 1); j <= min(H - 2, (d - Z0) / STEP + 2); j++) for (let i = max(1, Math.floor((a - X0) / STEP) - 1); i <= min(W - 2, (b - X0) / STEP + 2); i++) {
      const x = X0 + i * STEP, z = Z0 + j * STEP;
      if ([[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]].some(([u, v]) => insideRing(x + u, z + v, p))) sand[j * W + i] = 1
    }
  }
  // Blocks of four by four nodes that hold land, water or both.
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    let l = 0, s = 0;
    for (let v = 0; v < 4; v++) {
      const q = j * 4 + v, h = q < gridDepth ? elevations : q < SHELF ? null : south;
      if (!h) { s = 1; continue }
      const from = min(q < gridDepth ? q : q - SHELF, southDepth > q - SHELF ? 1e9 : southDepth - 1) * gridWidth + i * 4;
      for (let u = 0; u < 4; u++) if (h[from + u] >= WET) l = 1; else s = 1
    }
    const k = j * W + i;
    if (l) nearLand[k] = nearLand[k + 1] = nearLand[k + W] = nearLand[k + W + 1] = 1;
    if (s) nearSea[k] = nearSea[k + 1] = nearSea[k + W] = nearSea[k + W + 1] = 1
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, own = node(i * 4, j * 4) < WET;
    wet[k] = own ? 1 : 0;
    if (!(own ? nearLand[k] : nearSea[k])) continue;
    let best = 1e5, bu = 0, bv = 0;
    for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) {
      const h = node(i * 4 + u, j * 4 + v);
      if (h < WET === own) continue;
      // The line itself runs somewhere between this node and the one before it.
      const d = Math.sqrt(u * u + v * v) * 6 - (own ? min(5.5, 6 * (h - WET) / (h - WET + 22)) : 3);
      if (d < best) { best = d; bu = u; bv = v }
    }
    if (best > 40) continue;
    far[k] = max(0, best);
    kind[k] = own ? material(X0 + i * STEP + bu * 6, Z0 + j * STEP + bv * 6, sand[k]) : sand[k] ? 1 : .25
  }
  const DIAG = STEP * 1.4142; const pull = (k, q, c) => { if (wet[k] === wet[q] && far[q] + c < far[k]) { far[k] = far[q] + c; kind[k] = kind[q] } };
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; pull(k, k - 1, STEP); pull(k, k - W, STEP); pull(k, k - W - 1, DIAG); pull(k, k - W + 1, DIAG) }
  for (let j = H - 2; j > 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; pull(k, k + 1, STEP); pull(k, k + W, STEP); pull(k, k + W + 1, DIAG); pull(k, k + W - 1, DIAG) }
  // Shelter: how much further than a straight line the way from open water is.
  const OPEN = 560, REACH = 9000, way = new Float32Array(N).fill(1e5), queue = new Int32Array(N * 3);
  let end = 0;
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (wet[k] && far[k] >= OPEN) { way[k] = 0; if (far[k] < OPEN + 2 * STEP) queue[end++] = k } }
  const around = [[1, STEP], [-1, STEP], [W, STEP], [-W, STEP], [W + 1, DIAG], [W - 1, DIAG], [-W + 1, DIAG], [-W - 1, DIAG]];
  for (let n = 0; n < end; n++) {
    const k = queue[n], d = way[k], i = k % W;
    if (d > REACH || i < 1 || i > W - 2 || k < W || k >= N - W) continue;
    for (let q = 0; q < 8; q++) { const o = k + around[q][0], c = d + around[q][1]; if (wet[o] && c < way[o] - .01 && end < queue.length) { way[o] = c; queue[end++] = o } }
  }
  for (let k = 0; k < N; k++) {
    if (!wet[k]) far[k] = -min(far[k], 1e4);
    open[k] = !wet[k] ? 0 : far[k] >= OPEN ? 1 : way[k] > 9e4 ? 0 : .03 + .97 * (1 - smooth(90, 620, way[k] + far[k] - OPEN))
  }
  // Land takes the exposure and the shore of the water beside it, so that both
  // stay put across the line.
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const k = j * W + i;
    if (wet[k] || far[k] < -40) continue;
    let o = 0, m = 0, n = 0;
    for (const [q] of around) if (wet[k + q]) { o += open[k + q]; m += kind[k + q]; n++ }
    if (n) { open[k] = o / n; kind[k] = m / n }
  }
}
const at = { far: 1e4, open: 1, kind: 1 };
function look(x, z) {
  if (!far) {
    if (!elevations || !south) { at.far = elevation(x, z) < .1 ? 60 : -60; at.open = 0; at.kind = 1; return at }
    survey()
  }
  const u = max(0, min(W - 1.001, (x - X0) / STEP)), v = max(0, min(H - 1.001, (z - Z0) / STEP)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i;
  const p = (1 - a) * (1 - b), q = a * (1 - b), r = (1 - a) * b, s = a * b;
  at.far = far[k] * p + far[k + 1] * q + far[k + W] * r + far[k + W + 1] * s;
  at.open = open[k] * p + open[k + 1] * q + open[k + W] * r + open[k + W + 1] * s;
  at.kind = kind[k] * p + kind[k + 1] * q + kind[k + W] * r + kind[k + W + 1] * s;
  return at
}
// The swell grows from the bay to the Strait and on the side of Alborán.
const region = (x, z) => .52 + .48 * max(smooth(3900, 7600, z) * (1 - .5 * smooth(13200, 15400, z)), .9 * smooth(8650, 9500, x));

// ---- the bed ----
const wave1 = (x, z) => Math.sin(x * .021 + 1.3 * Math.sin(z * .013)) * Math.sin(z * .019 - x * .006);
const wave2 = (x, z) => Math.sin(x * .097 + z * .041) * Math.sin(z * .083 - x * .052);
// Approximate: a beach that falls away gently, sheer quays, armour and cliffs
// on a slope of rock; up to some 28 m in the bay and 90 in the Strait.
function profile(d, k, x, z, closed) {
  if (d <= 0) return 1;
  const strait = smooth(3900, 8200, z) * (1 - smooth(13400, 15600, z)), east = smooth(8700, 9600, x);
  const deep = 27 + 62 * strait + 14 * east, sand = d < 13 ? .077 * d : 1 + .062 * (d - 13);
  const wall = min(8.5, 1 + d * 1.3), rock = min(10, 1 + d * .52);
  const edge = k > .5 ? rock + (sand - rock) * (2 * k - 1) : wall + (rock - wall) * 2 * k;
  const slope = d * (.03 + .03 * strait);
  let depth = k > .75 ? min(sand, 6) + max(0, slope - 2) : edge + slope;
  // Rivers and small basins are shallow.
  depth = min(depth, closed ? 2.4 + d * .1 : 1e9);
  depth = deep * (1 - Math.exp(-depth / deep));
  return max(1, depth + min(1, depth / 9) * (1.5 * wave1(x, z) + .5 * wave2(x, z)))
}
function seaBed(x, z) {
  const h = elevation(x, z);
  if (h > -.93) return h;
  const q = look(x, z);
  return -profile(max(q.far, 0), q.kind, x, z, q.open < .012)
}

// ---- the surface ----
// Six trains of waves: length in metres, heading of travel (0 north, x east),
// and their share of the height in a calm, levante, poniente and rain.
const TRAINS = [
  [33, -1.75, [.34, .44, .05, .2]], [18.5, -1.3, [.12, .27, .03, .16]],
  [27, 1.45, [.28, .03, .44, .26]], [14.6, 1.95, [.14, .03, .27, .16]],
  [8.3, -2.2, [.07, .14, .07, .12]], [6.1, 1.1, [.05, .09, .14, .1]]
].map(([length, to, share]) => {
  const k = 2 * Math.PI / length;
  return { length, k, kx: k * Math.sin(to), kz: -k * Math.cos(to), w: Math.sqrt(9.81 * k), share }
});
const HEIGHT = [.27, 1.05, .66, .74], MOODS = ['despejado', 'levante', 'poniente', 'lluvia'];
// tall: metres of a crest in open water; eyeX, eyeZ: where the mesh is centred.
// phase holds each train's angle at that point, worked out here in doubles:
// sixteen kilometres from the origin the shader could not.
const swell = { t: 0, tall: HEIGHT[0], rough: 0, eyeX: 0, eyeZ: 0, amp: new Float32Array(6), phase: new Float32Array(6), mood: '', flat: true, plain: false };
const mix = [1, 0, 0, 0];
function moveSea(dt, x, z) {
  const kindOf = MOODS.indexOf(hub.weather?.kind ?? 'despejado'), first = !swell.mood || hub.weather?.k === 1 && swell.mood !== hub.weather.kind;
  if (first) for (let i = 0; i < 4; i++) mix[i] = +(i === kindOf);
  swell.mood = hub.weather?.kind || 'despejado';
  const ease = min(1, dt / 7);
  let tall = 0;
  for (let i = 0; i < 4; i++) { mix[i] += (+(i === kindOf) - mix[i]) * ease; tall += mix[i] * HEIGHT[i] }
  swell.t += dt;
  // hub.storm: how many times higher than a common levante, for the last night of the story.
  swell.tall = tall *= hub.storm || 1;
  swell.rough = max(0, min(1, (tall - .27) / .78));
  swell.eyeX = x; swell.eyeZ = z;
  TRAINS.forEach((w, n) => {
    let s = 0;
    for (let i = 0; i < 4; i++) s += mix[i] * w.share[i];
    swell.amp[n] = s;
    swell.phase[n] = (w.kx * x + w.kz * z - w.w * swell.t) % (2 * Math.PI)
  })
}
// Height of the sea over its mean level. Zero wherever the picture is flat.
function seaLift(x, z) {
  if (swell.flat || !far) return 0;
  const { far: d, open: o, kind: k } = look(x, z);
  if (d < -8) return 0;
  const tall = swell.tall * o * region(x, z), inside = max(0, min(1, 1 + d / 6)), t = swell.t;
  const u = x - swell.eyeX, v = z - swell.eyeZ, r = hypot(u, v);
  let h = 0;
  const a = tall * max(0, min(1, d / 34 + .3 * (1 - k))) * inside;
  // Waves come in sets, and no front is quite straight.
  const e1 = .7 + .3 * Math.sin(x * .043 + z * .021 + 1.3 * Math.sin(z * .017)), e2 = .7 + .3 * Math.sin(z * .038 - x * .027 + 1.3 * Math.sin(x * .019)), bend = 1.2 * Math.sin(x * .013 - z * .019);
  if (a > .001) for (let n = 0; n < 6; n++) {
    const w = TRAINS[n], fade = 1 - smooth(w.length * 4, w.length * 7.5, r);
    if (fade) h += a * swell.amp[n] * (n % 2 ? e2 : e1) * fade * (2 * Math.exp(Math.sin(w.kx * u + w.kz * v + swell.phase[n] + (n % 2 ? -bend : bend)) - 1) - .93)
  }
  const close = 1 - smooth(150, 260, r), beach = max(0, k * 2 - 1) * close;
  if (beach) {
    h += .42 * tall * beach * smooth(1, 11, d) * (1 - smooth(26, 52, d)) * (2 * Math.exp(Math.sin(d * .419 + t * 1.3) - 1) - .93);
    h += min(.085, tall * .3) * beach * Math.sin(t * .85 + x * .021 + z * .017) * (1 - smooth(4, 18, d)) * inside
  }
  return h
}
// Same thing for the shader, with p the point and q its offset from the mesh
// centre. chart: far, depth, exposure and shore, from the texture.
const swellGLSL = `
  uniform vec4 seaK;                      // tall, time, 1 where waves are drawn, roughness
  uniform vec2 trains[6];  // amplitude, phase
  float bay(vec2 p){return .52+.48*max(smoothstep(3900.,7600.,p.y)*(1.-.5*smoothstep(13200.,15400.,p.y)),.9*smoothstep(8650.,9500.,p.x));}
  void train(vec2 q,vec2 k,float len,vec2 s,float r,inout vec4 o){
    float a=dot(k,q)+s.y,e=2.*exp(sin(a)-1.)*s.x*(1.-smoothstep(len*4.,len*7.5,r));
    o.x+=e-.93*s.x*(1.-smoothstep(len*4.,len*7.5,r));
    o.yz+=e*cos(a)*k;
  }
  // Height, slope x and z, and how near to breaking.
  vec4 swellAt(vec2 p,vec2 q,vec4 chart){
    float d=chart.x,r=length(q),tall=seaK.x*chart.z*bay(p),inside=clamp(1.+d/6.,0.,1.);
    float a=tall*clamp(d/34.+.3*(1.-chart.w),0.,1.)*inside;
    vec4 o=vec4(0.);
    float e1=.7+.3*sin(p.x*.043+p.y*.021+1.3*sin(p.y*.017)),e2=.7+.3*sin(p.y*.038-p.x*.027+1.3*sin(p.x*.019)),bend=1.2*sin(p.x*.013-p.y*.019);
    ${TRAINS.map((w, n) => `train(q,vec2(${w.kx.toFixed(7)},${w.kz.toFixed(7)}),${w.length.toFixed(1)},vec2(trains[${n}].x*${n % 2 ? 'e2' : 'e1'},trains[${n}].y${n % 2 ? '-' : '+'}bend),r,o);`).join('\n    ')}
    o*=a;
    o.w=o.x/max(.02,seaK.x);
    float beach=max(0.,chart.w*2.-1.)*(1.-smoothstep(150.,260.,r));
    o.x+=.42*tall*beach*smoothstep(1.,11.,d)*(1.-smoothstep(26.,52.,d))*(2.*exp(sin(d*.419+seaK.y*1.3)-1.)-.93);
    o.x+=min(.085,tall*.3)*beach*sin(seaK.y*.85+p.x*.021+p.y*.017)*(1.-smoothstep(4.,18.,d))*inside;
    return o;
  }`;
// The chart as a texture: metres to the shore, depth, exposure, shore.
function chartBytes() {
  look(0, 0);
  if (!far) return null;
  const b = new Uint8Array(W * H * 4);
  for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
    const x = X0 + i * STEP, z = Z0 + j * STEP, d = far[k], o = k * 4;
    b[o] = Math.round(max(0, min(1, (d + 32) / 160)) * 255);
    b[o + 1] = Math.round(Math.sqrt(min(1, (d > 0 ? profile(d, kind[k], x, z, open[k] < .012) : 0) / 100)) * 255);
    b[o + 2] = Math.round(open[k] * 255);
    b[o + 3] = Math.round(kind[k] * 255)
  }
  return b
}
const chartGLSL = `
  uniform sampler2D seaChart;
  vec4 chartAt(vec2 p){
    vec4 c=texture2D(seaChart,((p-vec2(${X0}.,${Z0}.))/${STEP}.+.5)/vec2(${W}.,${H}.));
    return vec4(c.x*160.-32.,c.y*c.y*100.,c.zw);
  }`;
hub.tide = seaLift;
hub.seaBed = seaBed;
hub.sea3 = { swell, look, move: moveSea };
export { STEP, W, H, TRAINS, look, region, seaBed, seaLift, moveSea, swell, swellGLSL, chartBytes, chartGLSL, smooth };
