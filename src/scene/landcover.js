import * as THREE from 'three';
import { hub, register } from '../core/hub.js';
import { STRAIT, atlasGLSL, atlasRows, elevation, elevations, gridDepth, gridWidth, orthophoto, south, southDepth, southZ } from '../core/terrain.js';
import { areas, buildings, floor, max, min, routes } from '../core/network.js';
import { insideRing } from '../core/roam.js';
import { gl, lite } from '../core/graphics.js';
import { urbanData } from '../data/urban.js';
import { classifyOnCard } from './landcard.js';
register({ get landAt() { return landAt }, get landMask() { return landMask }, get landBase() { return landBase }, get landGLSL() { return landGLSL } });

// What covers the ground wherever the map assigns no use. Every six-metre
// node of the terrain is classified from the PNOA colour, the relief, the
// share of built surface around it and the nearest streets:
//   r  hard ground: pavement in dense blocks, concrete slabs in the port
//   g  gardens and yards between houses (with r: concrete instead of paving)
//   b  tone of open land: 0 woodland and scrub, .5 dry grass, 1 bare earth
//   a  carriageway, so the hills beyond the streamed tiles keep their roads
// The near tiles, the far tiles and the hills read the same mask through
// landCover(), and the planting reads it through landAt().
const step = lite || gl.getParameter(gl.MAX_TEXTURE_SIZE) < atlasRows ? 2 : 1;
const W = floor(gridWidth / step), H = floor(atlasRows / step), southRow = gridDepth / step;
// The world point at the middle of a pixel, and the pixel of a point.
const placeOf = (u, j) => j < southRow ? [u * step * 6 - 10560, j * step * 6 - 9240] : [u * step * 12 - 10560, (j - southRow) * step * 12 + southZ];
// Tiles paint unmapped land in this colour and the shaders replace it.
const landBase = '#c9bba5';
const ramp = (a, b, v) => {
  const t = max(0, min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t)
};

function sheet(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  draw(c);
  return canvas
}
const bytesOf = canvas => canvas.getContext('2d').getImageData(0, 0, W, H).data;

// Running means at a fixed cost per node; two passes round the kernel. The
// vertical pass keeps one sum per column and walks the rows in memory order.
// The result may take the place of the source: new sheets of this size cost
// more than the sums.
let between;
function blur(source, r, passes = 1, c = source) {
  let a = source;
  const k = 1 / (2 * r + 1), b = between ||= new Float32Array(W * H), sums = new Float32Array(W);
  for (let pass = 0; pass < passes; pass++) {
    for (let j = 0; j < H; j++) {
      const row = j * W, last = row + W - 1, first = a[row], final = a[last];
      let s = first * (r + 1);
      for (let i = 0; i < r; i++) s += a[row + i];
      for (let i = row; i <= last; i++) {
        s += (i + r < last ? a[i + r] : final) - (i - row > r ? a[i - r - 1] : first);
        b[i] = s * k
      }
    }
    sums.fill(0);
    for (let j = -r - 1; j < r; j++) {
      const row = max(0, j) * W;
      for (let i = 0; i < W; i++) sums[i] += b[row + i]
    }
    for (let j = 0; j < H; j++) {
      const add = min(H - 1, j + r) * W, drop = max(0, j - r - 1) * W, row = j * W;
      for (let i = 0; i < W; i++) {
        sums[i] += b[add + i] - b[drop + i];
        c[row + i] = sums[i] * k
      }
    }
    a = c
  }
  return a
}

function classify() {
  const drawn = sheet(c => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    const k = 1 / (6 * step);
    c.setTransform(k, 0, 0, k, 10563 * k, 9243 * k);
    const south = c => c.setTransform(k / 2, 0, 0, k / 2, 10563 * k / 2, southRow - (southZ - 3) * k / 2);
    let below = false;
    const place = z => { if (z > STRAIT !== below) { below = !below; if (below) south(c); else c.setTransform(k, 0, 0, k, 10563 * k, 9243 * k) } };
    // One path for the whole city would be sorted as a single huge shape.
    for (const [, p, style] of buildings) {
      place(p[1]);
      c.fillStyle = style === 3 ? '#f0f' : '#f00';
      c.beginPath();
      c.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.fill()
    }
    c.strokeStyle = '#0f0';
    c.lineJoin = c.lineCap = 'round';
    for (const r of routes) {
      if (r.structure || !r.parts.length) continue;
      place(r.parts[0].z);
      c.lineWidth = r.w;
      c.beginPath();
      c.moveTo(r.parts[0].x, r.parts[0].z);
      for (const s of r.parts) c.lineTo(s.X, s.Z);
      c.stroke()
    }
  });
  // Radii of the houses close by, of the town, the streets and the sheds.
  const radii = [max(1, 3 / step | 0), 14 / step | 0, 4 / step, max(1, 4 / step | 0)];
  const image = orthophoto.image, aerial = image.width === W && image.height === H ? image : sheet(c => c.drawImage(image, 0, 0, W, H));
  const quick = classifyOnCard(drawn, aerial, W, H, step, radii);
  if (quick) return quick;
  const uses = bytesOf(drawn), photo = bytesOf(sheet(c => c.drawImage(image, 0, 0, W, H)));
  const n = W * H, mask = new Uint8Array(n * 4);
  const houses = new Float32Array(n), roads = new Float32Array(n), works = new Float32Array(n), light = new Float32Array(n), warm = new Float32Array(n);
  for (let i = 0, k = 0; i < n; i++, k += 4) {
    houses[i] = uses[k] / 255;
    roads[i] = uses[k + 1] / 255;
    works[i] = uses[k + 2] / 255;
    light[i] = .3 * photo[k] + .59 * photo[k + 1] + .11 * photo[k + 2];
    warm[i] = photo[k] - photo[k + 2]
  }
  const near = blur(houses, radii[0], 2, new Float32Array(n)), town = blur(houses, radii[1]),
    streets = blur(roads, radii[2]), sheds = blur(works, radii[3], 2), L = blur(light, 1), T = blur(warm, 1);
  between = null;
  // Pixels fall on nodes of the terrain: read them without interpolating.
  for (let j = 0, i = 0; j < H; j++)
    for (let u = 0; u < W; u++, i++) {
      const below = j >= southRow, grid = below ? south : elevations, p = u * step * (below ? 2 : 1), q = below ? (j - southRow) * step * 2 : j * step;
      const inner = grid && p > 0 && q > 0 && p < gridWidth - 2 && q < (below ? southDepth : gridDepth) - 2, at = p + q * gridWidth;
      const [X, Z] = placeOf(u, j), h = inner ? grid[at] * .05 : elevation(X, Z);
      if (h < 0) continue;
      const fall = Math.sqrt(inner ? (grid[at + 1] * .05 - grid[at - 1] * .05) ** 2 + (grid[at + gridWidth] * .05 - grid[at - gridWidth] * .05) ** 2 :
        (elevation(X + 6, Z) - elevation(X - 6, Z)) ** 2 + (elevation(X, Z + 6) - elevation(X, Z - 6)) ** 2) / 12;
      // Quays and terminals stand on reclaimed ground below seven metres.
      // Yards between warehouses are concrete too.
      const port = max(ramp(.1, .26, sheds[i]), X > -430 && Z > -1750 && Z < 1050 && h < 7 && L[i] > 74 ? ramp(.34, .1, near[i] * .5) : 0);
      const flat = 1 - ramp(.13, .24, fall);
      const dense = ramp(.5, .64, near[i] + .22 * streets[i]) * (.35 + .65 * flat);
      // The courts and corners of the old town are paved or cemented, never lawn.
      const casco = X > -965 && X < -492 && Z > -290 && Z < 325;
      const hard = max(dense, port * flat, casco ? .92 : 0);
      const garden = ramp(.07, .2, near[i]) * (1 - hard);
      const wood = 1 - ramp(68, 112, L[i]);
      // Pale neutral ground and plots inside the town are earth and gravel.
      const earth = max(ramp(140, 178, L[i]) * ramp(21, 9, T[i]), ramp(.05, .16, town[i]) * ramp(112, 150, L[i]) * .85) * (1 - ramp(.2, .34, fall));
      const o = i * 4;
      mask[o] = 255 * hard;
      mask[o + 1] = 255 * max(garden, port > dense * .5 ? port : 0, casco ? ramp(.6, .3, dense) : 0);
      mask[o + 2] = 255 * max(0, min(1, .5 - .5 * wood + .5 * earth));
      mask[o + 3] = uses[o + 1]
    }
  return mask
}
const cover = classify();
const landMask = new THREE.DataTexture(cover, W, H, THREE.RGBAFormat);
landMask.minFilter = THREE.LinearMipmapLinearFilter;
landMask.magFilter = THREE.LinearFilter;
landMask.generateMipmaps = true;
landMask.needsUpdate = true;

// Offset of the pixel of a point in the mask.
function landPixel(x, z) {
  const s = z > STRAIT ? 12 : 6;
  const i = max(0, min(W - 1, floor((x + 10563) / (s * step)))), j = max(0, min(H - 1, floor(z > STRAIT ? southRow + (z - southZ + 3) / (12 * step) : (z + 9243) / (6 * step))));
  return 4 * (i + j * W)
}
function landAt(x, z) {
  const k = landPixel(x, z);
  return { hard: cover[k] / 255, garden: cover[k + 1] / 255 * (1 - cover[k] / 255), tone: cover[k + 2] / 255 }
}

// Linear pigment of open land in rgb, and the share of hard ground in w.
// d is the distance to the camera: fine patches fade before they can alias
// and the orthophoto takes over towards the horizon.
const landGLSL = atlasGLSL + `
  uniform sampler2D landMask;
  float landHash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*37.7);}
  float landNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(landHash(i),landHash(i+vec2(1.,0.)),f.x),mix(landHash(i+vec2(0.,1.)),landHash(i+vec2(1.)),f.x),f.y);
  }
  // Where it is not needed at all ('need' is 0) only the mask is read.
  vec4 landCover(vec2 p,vec3 aerial,float d,float need){
    vec4 m=texture2D(landMask,atlasUV(p));
    if(need<=0.)return vec4(0.,0.,0.,1.);
    float close=1.-smoothstep(120.,620.,d);
    float broad=landNoise(p*.021)*.6+landNoise(p*.057+7.3)*.4;
    float mid=close>0.?mix(.5,landNoise(p*.19+3.1)*.6+landNoise(p*.47)*.4,close):.5;
    float torn=(broad-.5)*.42+(mid-.5)*.5;
    float hard=smoothstep(.4,.6,m.r+torn*.7);
    float concrete=hard*smoothstep(.4,.6,m.g);
    float yard=smoothstep(.3,.7,m.g+torn)*(1.-hard);
    float tone=clamp(m.b+torn*.85,0.,1.);
    vec3 straw=mix(vec3(.335,.262,.128),vec3(.47,.375,.2),mid);
    vec3 brush=mix(vec3(.072,.092,.04),vec3(.16,.168,.075),mid);
    vec3 earth=mix(vec3(.33,.238,.15),vec3(.475,.375,.262),mid);
    vec3 weeds=mix(vec3(.15,.178,.066),vec3(.3,.272,.125),broad);
    vec3 open=mix(brush,straw,smoothstep(.12,.42,tone));
    open=mix(open,earth,smoothstep(.62,.86,tone));
    // Weeds take the hollows of vacant plots.
    open=mix(open,weeds,smoothstep(.56,.7,broad+.35*(mid-.5))*smoothstep(.5,.75,tone)*.8);
    vec3 plot=mix(mix(vec3(.125,.172,.062),vec3(.215,.235,.095),mid),mix(earth,weeds,.35),smoothstep(.46,.62,broad*.7+mid*.3));
    vec3 lin=aerial*aerial;
    vec3 c=mix(open,plot,yard);
    c*=mix(1.,clamp(dot(lin,vec3(.3,.59,.11))/.26,.55,1.35),.42);
    c=mix(c,mix(vec3(.51,.452,.377),lin,.36),hard);
    c=mix(c,vec3(.37,.355,.325)*(.86+.28*mid),concrete);
    c=mix(c,lin*1.12,.1+.5*smoothstep(150.,900.,d));
    return vec4(c,hard*(1.-.999*concrete));
  }
`;

// The hills carry no tiles. Give them the same pigment, the same roads and
// the same light as the ground shader, so tiles replace them unnoticed.
function matchHills(material) {
  const f = material.fragmentShader;
  if (!f.includes('vec3 land=') || !f.includes('void main(){')) return console.warn('landcover: unknown hill shader');
  material.uniforms.landMask = { value: landMask };
  material.fragmentShader = f.replace('void main(){', (f.includes('vec2 atlasUV') ? landGLSL.replace(atlasGLSL, '') : landGLSL) + '\nvoid main(){')
    .replace(/vec3 land=[^;]*;/, line => line + `
        {
          vec3 pigmentL=landCover(p.xz,photo,d,1.).rgb;
          float track=texture2D(landMask,atlasUV(p.xz)).a;
          pigmentL=mix(pigmentL,vec3(.118),smoothstep(.3,.75,track)*(1.-.6*smoothstep(400.,1500.,d)));
          vec3 lit=pigmentL*(skyFill(N)+sunTint*pow(sun,.74));
          lit=mix(lit,pow(hazeTint,vec3(2.2)),.3*smoothstep(38.,540.,d));
          land=mix(land,pow(max(lit,vec3(0.)),vec3(1./2.2)),coverage*(1.-.45*smoothstep(1500.,6000.,d)));
        }`)
    .replace('.09+.895*depth', '.09*smoothstep(300.,1500.,d)+.895*depth');
  material.needsUpdate = true
}

// Mapped rural paths read as dirt tracks: two worn ruts, a grassy crown and
// a frayed verge. In town the same ways keep their pavement.
const tracks = new Map();
const parks = areas.map(([, p]) => {
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    x = min(x, p[i]);
    X = max(X, p[i]);
    z = min(z, p[i + 1]);
    Z = max(Z, p[i + 1])
  }
  return { p, x, z, X, Z }
});
const inPark = (x, z) => parks.some(a => x > a.x && x < a.X && z > a.z && z < a.Z && insideRing(x, z, a.p));
for (const [kind, points] of urbanData.paths) {
  if (kind !== 0 && kind !== 5) continue;
  let open = 0, total = 0;
  for (let i = 0; i < points.length; i += 2, total++) {
    const m = landAt(points[i], points[i + 1]);
    if (m.hard < .3 && m.garden < .45 && !inPark(points[i], points[i + 1])) open++
  }
  if (open < total * .7) continue;
  const path = new Path2D(), seen = new Set();
  for (let i = 0; i < points.length; i += 2) {
    path.lineTo(points[i], points[i + 1]);
    if (!i) continue;
    const x = points[i - 2], z = points[i - 1], X = points[i], Z = points[i + 1];
    for (let a = floor((min(x, X) - 3) / 120); a <= floor((max(x, X) + 3) / 120); a++)
      for (let b = floor((min(z, Z) - 3) / 120); b <= floor((max(z, Z) + 3) / 120); b++) seen.add(a * 10000 + b)
  }
  for (const id of seen) {
    if (!tracks.has(id)) tracks.set(id, []);
    tracks.get(id).push({ path, wide: kind === 0 })
  }
}
function paintTracks(c, x, z) {
  const list = tracks.get(floor(x / 120) * 10000 + floor(z / 120));
  if (!list) return;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const [w, color, dash] of [[1.42, '#a58e67'], [1, '#b7a07a'], [.34, '#94875f', [3.1, 1.2]]])
    for (const { path, wide } of list) {
      c.setLineDash(dash || []);
      c.lineWidth = w * (wide ? 3.1 : 1.9);
      c.strokeStyle = color;
      c.stroke(path)
    }
  c.restore()
}

export { landAt, landBase, landGLSL, landMask, landPixel, matchHills, paintTracks };
