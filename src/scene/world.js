import * as THREE from 'three';
import { hub, register } from '../core/hub.js';
import { atlasGLSL, elevation, orthophoto } from '../core/terrain.js';
import { $, PI, abs, areas, buildings, cos, floor, hypot, key, max, min, nearest, segments, sin } from '../core/network.js';
import { gl, lite, low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { atm, atmGLSL, skyU } from './skystate.js';
import { landAt, landBase, landGLSL, landMask, paintTracks } from './landcover.js';
register({ get T() { return T }, get renderer() { return renderer }, get scene() { return scene }, get camera() { return camera }, get material() { return material }, get seed() { return seed }, set seed(v) { seed = v }, get rand() { return rand }, set rand(v) { rand = v }, get pick() { return pick }, set pick(v) { pick = v }, get rgb() { return rgb }, get col() { return col }, set col(v) { col = v }, get pos() { return pos }, set pos(v) { pos = v }, get colors() { return colors }, set colors(v) { colors = v }, get meshIndices() { return meshIndices }, set meshIndices(v) { meshIndices = v }, get tri() { return tri }, set tri(v) { tri = v }, get quad() { return quad }, set quad(v) { quad = v }, get mesh() { return mesh }, set mesh(v) { mesh = v }, get box() { return box }, set box(v) { box = v }, get strip() { return strip }, set strip(v) { strip = v }, get disc() { return disc }, set disc(v) { disc = v }, get polygon() { return polygon }, set polygon(v) { polygon = v }, get blob() { return blob }, set blob(v) { blob = v }, get cells() { return cells }, get add() { return add }, set add(v) { add = v }, get pavement() { return pavement }, get cover() { return cover }, set cover(v) { cover = v }, get shadeWalls() { return shadeWalls }, set shadeWalls(v) { shadeWalls = v }, get grainBytes() { return grainBytes }, get grain() { return grain }, get roadShader() { return roadShader }, set roadShader(v) { roadShader = v }, get distantGround() { return distantGround }, set distantGround(v) { distantGround = v }, get surfaceTexture() { return surfaceTexture }, set surfaceTexture(v) { surfaceTexture = v }, get patchGrid() { return patchGrid }, get patchGeometry() { return patchGeometry }, set patchGeometry(v) { patchGeometry = v }, get ground() { return ground }, set ground(v) { ground = v }, get hills() { return hills }, set hills(v) { hills = v }, get hillGrid() { return hillGrid }, set hillGrid(v) { hillGrid = v }, get refreshHills() { return refreshHills }, set refreshHills(v) { refreshHills = v }, get chunks() { return chunks }, get lastChunk() { return lastChunk }, set lastChunk(v) { lastChunk = v }, get queue() { return queue }, set queue(v) { queue = v }, get chunkBytes() { return chunkBytes }, set chunkBytes(v) { chunkBytes = v }, get activeCells() { return activeCells }, get chunkKey() { return chunkKey }, set chunkKey(v) { chunkKey = v }, get staticBounds() { return staticBounds }, set staticBounds(v) { staticBounds = v }, get buildCell() { return buildCell }, set buildCell(v) { buildCell = v }, get evictCells() { return evictCells }, set evictCells(v) { evictCells = v }, get clearQueue() { return clearQueue }, set clearQueue(v) { clearQueue = v }, get refresh() { return refresh }, set refresh(v) { refresh = v }, get sky() { return sky }, get cylinder() { return cylinder }, set cylinder(v) { cylinder = v } });

const T = THREE;
const renderer = new T.WebGLRenderer({
  canvas: $('game'),
  context: gl,
  stencil: false
});
// Asking for the logs of a shader waits until it is compiled.
renderer.debug.checkShaderErrors = import.meta.env.DEV;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, .13, 78500);
scene.background = new T.Color(0xc9ebf5);
scene.fog = new T.FogExp2(0xb8cdd8, .0016);
scene.matrixAutoUpdate = false;
const material = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide
});
let seed = 211,
  rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296),
  pick = a => a[floor(rand() * a.length)];
const rgb = new Map();

function col(c) {
  if (!rgb.has(c)) rgb.set(c, new T.Color(c));
  return rgb.get(c)
}
// Keep one copy of each corner. The two triangles of a panel share the
// diagonal, but neighbouring panels retain their own colours and creases.
let pos = [], colors = [], meshIndices = [];

function tri(a, b, c, k, f = 1) {
  const i = pos.length / 3, v = col(k), r = v.r*f, g = v.g*f, blue = v.b*f;
  pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
  colors.push(r,g,blue, r,g,blue, r,g,blue);
  meshIndices.push(i,i+1,i+2)
}

function quad(a, b, c, d, k, f = 1) {
  const i = pos.length / 3, v = col(k), r = v.r*f, g = v.g*f, blue = v.b*f;
  pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], d[0],d[1],d[2]);
  colors.push(r,g,blue, r,g,blue, r,g,blue, r,g,blue);
  meshIndices.push(i,i+1,i+2, i,i+2,i+3)
}

function mesh(mat = material) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(meshIndices);
  pos = [];
  colors = [];
  meshIndices = [];
  return new T.Mesh(g, mat)
}

function box(x, y, z, w, h, d, c, a = 0) {
  let u = cos(a) * w / 2,
    v = sin(a) * w / 2,
    r = -sin(a) * d / 2,
    s = cos(a) * d / 2;
  let b = [
      [x - u - r, y, z - v - s],
      [x + u - r, y, z + v - s],
      [x + u + r, y, z + v + s],
      [x - u + r, y, z - v + s]
    ],
    t = b.map(([x, y, z]) => [x, y + h, z]);
  for (let i = 0; i < 4; i++) {
    let j = (i + 1) % 4;
    quad(b[i], b[j], t[j], t[i], c, [.63, .8, 1, .52][i])
  }
  quad(...t, c, 1.12)
}

function strip(x, z, X, Z, w, y, k) {
  let d = hypot(X - x, Z - z) || 1,
    u = (Z - z) * w / d / 2,
    v = (x - X) * w / d / 2;
  quad([x - u, y, z - v], [x + u, y, z + v], [X + u, y, Z + v], [X - u, y, Z - v], k)
}

function disc(x, y, z, r, d, c, n = 12) {
  let prev = [x + r, y, z];
  for (let i = 1; i <= n; i++) {
    let a = i * 2 * PI / n,
      p = [x + r * cos(a), y, z + d * sin(a)];
    tri([x, y, z], prev, p, c);
    prev = p
  }
}

function polygon(p, y, c) {
  let pts = [];
  for (let i = 0; i < p.length; i += 2) pts.push(new T.Vector2(p[i], p[i + 1]));
  for (let face of T.ShapeUtils.triangulateShape(pts, [])) tri(...face.map(i => [p[i * 2], y, p[i * 2 +
    1]]), c)
}

function blob(x, y, z, w, h, d, c, n = 7) {
  let prev;
  for (let j = 0; j <= 4; j++) {
    let a = j * PI / 4,
      ring = [];
    for (let i = 0; i < n; i++) {
      let b = i * PI * 2 / n;
      ring.push([x + w * sin(a) * cos(b), y + h * cos(a), z + d * sin(a) * sin(b)])
    }
    if (prev)
      for (let i = 0; i < n; i++) {
        let k = (i + 1) % n;
        quad(prev[i], prev[k], ring[k], ring[i], c, (1.27 - j * .17) * (1 + .12 * sin(i)))
      }
    prev = ring
  }
}

const cells = new Map();

function add(x, z, fn) {
  let k = key(x, z);
  if (!cells.has(k)) cells.set(k, []);
  cells.get(k).push(detail => {
    const start = pos.length,
      facadeStart = hub.fronts.length;
    fn(detail);
    // Keep architecture upright, extend foundations to meet uneven ground.
    const level = elevation(x, z);
    for (let i = facadeStart + 1; i < hub.fronts.length; i += 3) hub.fronts[i] += level;
    for (let i = start; i < pos.length; i += 3) {
      const base = pos[i + 1];
      if (base === 0) pos[i + 1] = min(level, elevation(pos[i], pos[i + 2])) - .6;
      else pos[i + 1] += level
    }
  })
}

for (const [h, p, style] of buildings)
  add(p[0], p[1], detail => hub.building(h, p, detail, style));

for (let [k, p] of areas) {
  // cristina.js plants Parque María Cristina and the Plaza Mayor court itself.
  if (p[0] === -878.7 && p[1] === -595.2 || p[0] === -703.9 && p[1] === -609.3) continue;
  if (['park', 'forest', 'wood', 'garden'].includes(k))
    for (let i = 0; i < p.length; i += 10) {
      let x = p[i],
        z = p[i + 1];
      // A district can keep its paths clear (hub.keepClear, checked when the
      // cell streams in, after every district has loaded).
      if ((nearest(x, z)?.dist ?? 30) > 7) add(x, z, detail => { if (!hub.keepClear?.(x, z)) hub.grove(x,z,false,0,detail) })
    }
}
// Paint the street layers onto a shared surface. The markings follow precisely
// the same triangles as the wheels, even through intersections and sharp crests.
const pavement = new Map();

function cover(x, z, X, Z, type, item) {
  for (let i = floor((x - 9) / 120); i <= floor((X + 9) / 120); i++)
    for (let j = floor((z - 9) / 120); j <= floor((Z + 9) / 120); j++) {
      const id = i * 10000 + j;
      if (!pavement.has(id)) pavement.set(id, {
        streets: [], zones: [], paths: [], walks: [], markings: [], crossings: [], yields: [], shadows: [], parking: []
      });
      pavement.get(id)[type].push(item)
    }
}
for (const s of segments) cover(min(s.x, s.X), min(s.z, s.Z), max(s.x, s.X), max(s.z, s.Z), 'streets', s);
// Only retain references to the original footprints in the tile index.
// The small static gradients are baked once when a street tile loads.
for (const [, p] of buildings) {
  let x=Infinity, z=Infinity, X=-Infinity, Z=-Infinity;
  for(let i=0;i<p.length;i+=2){
    x=min(x,p[i]);X=max(X,p[i]);
    z=min(z,p[i+1]);Z=max(Z,p[i+1])
  }
  cover(x,z,X,Z,'shadows',p)
}
const WALL_SHADE=[[5.2,'#30343a0e'],[2.62,'#171c2012'],[1.13,'#16191c1e'],[.47,'#181a203a']];
function shadeWalls(c,tile,only) {
  if(!tile?.shadows.length) return;
  c.save();
  c.lineJoin='round';
  c.beginPath();
  for(const p of tile.shadows){
    c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath()
  }
  for(const [w,color] of only ? [only] : WALL_SHADE){
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke()
  }
  c.restore()
}
for (const [k, p] of areas) {
  let x = Infinity,
    z = Infinity,
    X = -Infinity,
    Z = -Infinity;
  const path = new Path2D();
  for (let i = 0; i < p.length; i += 2) {
    x = min(x, p[i]);
    X = max(X, p[i]);
    z = min(z, p[i + 1]);
    Z = max(Z, p[i + 1]);
    path.lineTo(p[i], p[i + 1])
  }
  path.closePath();
  const color = k === 'beach' ? '#dcc795' : k === 'water' ? '#528392' : k === 'pitch' ? '#779363' : k === 'apron' ? '#5b5b5b' :
    '#899968';
  cover(x, z, X, Z, 'zones', {
    path,
    color,
    edge: k === 'beach' ? 9 : 0
  })
}

// Single small repeating grain texture shared by all road surfaces.
const grainBytes = new Uint8Array(256 * 256);
for (let i = 0; i < grainBytes.length; i++) grainBytes[i] = floor(rand() * 255);
const grain = new T.DataTexture(grainBytes, 256, 256, T.RedFormat);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.magFilter = T.LinearFilter;
grain.generateMipmaps = true;
grain.minFilter = T.LinearMipmapLinearFilter;
grain.needsUpdate = true;

function roadShader(shader) {
  shader.uniforms.localAtlas={value:orthophoto};
  shader.uniforms.grassPhoto={value:surfaces.grass};
  shader.uniforms.roadPhoto={value:surfaces.asphalt};
  shader.uniforms.stonePhoto={value:surfaces.pavers};
  shader.uniforms.landMask={value:landMask};
  shader.fragmentShader='uniform sampler2D roadPhoto,stonePhoto,grassPhoto,localAtlas;\n'+landGLSL+shader.fragmentShader.replace(
    '#include <map_fragment>', `
    #include <map_fragment>
    vec3 paint=diffuseColor.rgb;
    float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
    vec2 uv=vStreetPos.xz;
    vec3 aerial=texture2D(localAtlas,atlasUV(uv)).rgb;
    // Land without a mapped use takes its cover from landcover.js.
    float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
    vec4 land=landCover(uv,aerial,length(cameraPosition-vStreetPos));
    float soil=vacant*(1.-land.w);
    // Dirt tracks share the grain of the soil around them.
    vec2 hue=paint.gb/max(paint.r,.01);
    float dirt=smoothstep(.31,.35,hue.y)*(1.-smoothstep(.425,.45,hue.y))*smoothstep(.67,.7,hue.x)*step(hue.x,.9);
    soil=max(soil,dirt);
    float dry=smoothstep(.22,.62,aerial.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,land.rgb,vacant);
    vec3 grit=texture2D(roadPhoto,uv*.14).rgb;
    float macro=texture2D(roadPhoto,uv*.047).r-.35;
    vec3 road=clamp(vec3(1.)+(grit-vec3(.355,.352,.332))*2.35+macro*.72,.38,1.96);
    float tile=texture2D(stonePhoto,uv*.32).r;
    float pavement=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
    vec3 stone=vec3(1.)+(tile-.50)*4.7;
    vec3 grain=mix(mix(road*.85,stone,pavement),road,asphalt);
    // Fine aggregate over a second, rotated layer of worn asphalt.
    if(asphalt>.55 || paint.r>.72){
      vec2 diagonal=mat2(.8,.6,-.6,.8)*uv;
      float fine=texture2D(roadPhoto,diagonal*.47).g;
      grain=grain*.9+vec3(.11+(fine-.36)*1.12);
      if(paint.r>.72) grain*=.92+.08*smoothstep(.18,.48,fine);
    }
    if(paint.g>paint.b+.075 && paint.r<paint.g+.032){
      float grass=texture2D(grassPhoto,uv*.27).g;
      float patches=texture2D(grassPhoto,uv*.032).r;
      grain=vec3(.91,.93,.8)*clamp(.85+(grass-.4)*2.3+(patches-.4)*1.5,.36,1.58);
      diffuseColor.rgb*=.79+.41*dry;
    }
    if(soil>.01){
      // Blades, clods and gravel around a mean of one, so the far tiles match.
      float blades=texture2D(grassPhoto,uv*.31).g-.378;
      float clods=texture2D(grassPhoto,mat2(.8,.6,-.6,.8)*uv*.083).r-.431;
      grain=mix(grain,vec3(clamp(1.+blades*3.6+clods*2.2,.45,1.7)),soil);
    }
    diffuseColor.rgb*=max(vec3(.24),grain);
    // Rain darkens asphalt and pools in the low spots.
    #define PUDDLES
    // Long, uneven pools: a few waves bent by one another.
    vec2 pool=vStreetPos.xz*.31;
    pool+=1.3*sin(pool.yx*.83+vec2(1.7,.4));
    float lie=sin(pool.x)*sin(pool.y*.77+1.)+.45*sin(pool.x*2.3+pool.y*1.1)*sin(pool.y*2.7-pool.x*.6);
    float puddle=smoothstep(.52,.86,lie+.5*(texture2D(grassPhoto,uv*.09).r-.43))*wetK*asphalt;
    diffuseColor.rgb*=1.-.4*wetK*(.6+.4*asphalt)-.25*puddle;
  `)
}
function distantGround(shader) {
  shader.uniforms.localAtlas={value:orthophoto};
  shader.uniforms.landMask={value:landMask};
  shader.fragmentShader='uniform sampler2D localAtlas;\n'+landGLSL+shader.fragmentShader.replace(
    '#include <map_fragment>', `
      #include <map_fragment>
      vec3 paint=diffuseColor.rgb;
      vec3 aerial=texture2D(localAtlas,atlasUV(vStreetPos.xz)).rgb;
      float d=length(cameraPosition-vStreetPos);
      float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
      vec4 land=landCover(vStreetPos.xz,aerial,d);
      // Mean values of the near shader's grain, so a tile keeps its colour
      // when the detailed version replaces it.
      float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
      float paved=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
      float lawn=step(paint.b+.075,paint.g)*step(paint.r,paint.g+.032);
      vec3 mean=vec3(mix(mix(.86,1.,paved),1.01,asphalt));
      mean=mix(mean,vec3(.8,.82,.7)*(.79+.41*smoothstep(.22,.62,aerial.g)),lawn);
      vec3 mapped=mix(paint*mean,aerial*aerial,(.3-.12*asphalt)*smoothstep(170.,420.,d));
      diffuseColor.rgb=mix(mapped,land.rgb,vacant);
    `)
}
// Runs a job written as a generator from start to end.
function finish(steps) {
  let step;
  do step = steps.next(); while (!step.done);
  return step.value
}
// Paints one tile, layer by layer, and hands the frame back between layers.
// The canvas stays in main memory: plantLand reads it back, and reading a
// canvas that lives on the graphics card waits for everything queued there.
function* paintSurface(x, z, detail) {
  let tile = pavement.get(key(x, z));
  const cuts=hub.rampCuts.get(key(x,z));
  const promenade = x >= -600 && x <= -300 && z >= -840 && z < -120;
  const size = tile?.streets.length || promenade ? (lite ? 320 : detail ? (low ? 512 : 960) : 192) :
    tile?.walks.length ? (detail ? (lite ? 256 : 512) : 192) : 96;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size + 4;
  const c = canvas.getContext('2d', {
    alpha: !!cuts, willReadFrequently: true
  });
  // Drawing is only noted down until somebody reads: do the work in its own step.
  const rasterize = () => { if (size > 200) c.getImageData(0, 0, 1, 1) };
  c.fillStyle = landBase;
  c.fillRect(0, 0, size + 4, size + 4);
  const scale = size / 120;
  c.setTransform(scale, 0, 0, scale, 2 - x * scale, 2 - z * scale);
  if (tile) {
    for (const { path, color, edge } of tile.zones) {
      c.fillStyle = color;
      c.fill(path);
      // Sand reaches a little past the mapped outline, down to the water.
      if (edge) { c.strokeStyle = color; c.lineWidth = edge; c.lineJoin = 'round'; c.stroke(path) }
    }
    rasterize(); yield 'zones';
    hub.paintPaths(c, tile);
    paintTracks(c, x, z);
    rasterize(); yield 'paths';
    hub.groundDetails(c, x, z, detail);
    rasterize(); yield 'details';
    hub.paintRinconcillo(c, x, z, detail);
    hub.paintStreets(c, tile, x, z, detail);
    yield 'streets';
    rasterize(); yield 'asphalt';
    if (typeof hub.finishRinconcillo === 'function') hub.finishRinconcillo(c,x,z,detail);
  }
  if (!tile) {
    hub.paintWaterfront(c,x,z);
    hub.paintRinconcillo(c,x,z,detail)
  }
  if (detail && tile?.shadows.length) for (const pass of WALL_SHADE) {
    shadeWalls(c,tile,pass);
    rasterize(); yield 'shade'
  }
  hub.paintTreeWells(c,detail);
  if (tile?.parking.length) hub.paintParkedShadows(c, tile.parking);
  if (cuts) {
    c.globalCompositeOperation='destination-out';
    c.fillStyle=c.strokeStyle='#000';
    c.lineWidth=.14;
    c.fill(cuts);
    c.stroke(cuts)
  }
  rasterize();
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.repeat.setScalar(size / (size + 4));
  tex.offset.setScalar(2 / (size + 4));
  tex.anisotropy = lite ? 1 : low ? 2 : 8;
  if (detail) {
    tex.minFilter = T.LinearFilter;
    tex.generateMipmaps = false
  }
  return tex
}
function surfaceTexture(x, z, detail) { return finish(paintSurface(x, z, detail)) }

// The grid, diagonals and texture coordinates are identical for every
// patch. Only height, absolute position and slope shading vary.
const patchGrid = new T.PlaneGeometry(120,120,20,20);
patchGrid.deleteAttribute('normal');
for (let i=0; i<441; i++) patchGrid.attributes.uv.setY(i,floor(i/21)/20);
function patchGeometry(x,z) {
  const g = patchGrid.clone();
  const attr = g.attributes.position, shades = new Float32Array(441*3);
  for (let i=0; i<441; i++) {
    const X = x + (i%21)*6, Z = z + floor(i/21)*6;
    attr.setXYZ(i, X, elevation(X,Z), Z);
    const shade = max(.65, min(1.13, .97 + .024 * (elevation(X + 6, Z + 6) - elevation(X - 6, Z - 6))));
    shades[i*3] = shades[i*3+1] = shades[i*3+2] = shade
  }
  g.setAttribute('color', new T.BufferAttribute(shades, 3));
  return hub.cutQuay(g,x,z)
}

function ground(x, z, detail, geometry, texture) {
  const m = new T.MeshBasicMaterial({
    map: texture || surfaceTexture(x, z, detail),
    alphaTest:hub.rampCuts.has(key(x,z)) ? .5 : 0,
    fog: false,
    vertexColors: true
  });
  m.onBeforeCompile = detail && !lite ? roadShader : distantGround;
  hub.lightMaterial(m,"ground");
  return new T.Mesh(geometry || patchGeometry(x,z), m)
}

// The topology of the outer ring changes only with drawing distance. Share
// vertices and move the samples when crossing a grid boundary. The inner
// seam has the same six metre spacing and diagonal as the driving surface.
let hills;
function hillGrid(inner,outer) {
  const offsets = [], indices = [], vertices = new Map();
  function point(x,z,drop=0) {
    const id = (x+outer)*10000 + z+outer + drop*1000000;
    let index = vertices.get(id);
    if (index === undefined) {
      index = offsets.length/3;
      offsets.push(x,drop,z);
      vertices.set(id,index)
    }
    return index
  }
  for (let x=-outer; x<outer; x+=24) for (let z=-outer; z<outer; z+=24) {
    const edge = max(abs(x+12),abs(z+12));
    if (edge < inner) continue;
    const a=point(x,z), b=point(x+24,z), c=point(x+24,z+24), d=point(x,z+24);
    if (edge !== inner+12) {
      indices.push(a,b,d,b,c,d);
      continue
    }
    const mid=point(x+12,z+12), corners=[a,b,c,d];
    for (let i=0; i<4; i++) {
      const u=corners[i], v=corners[(i+1)%4];
      const X=offsets[3*u], Z=offsets[3*u+2];
      const dx=offsets[3*v]-X, dz=offsets[3*v+2]-Z;
      let prev=u;
      if (max(abs(X+dx/2),abs(Z+dz/2)) === inner) {
        for (let n=1; n<4; n++) {
          const next=point(X+dx*n/4,Z+dz*n/4);
          indices.push(prev,next,mid);
          prev=next
        }
      }
      indices.push(prev,v,mid)
    }
  }
  function skirt(x,z,X,Z) {
    const a=point(x,z), b=point(X,Z), c=point(x,z,-125), d=point(X,Z,-125);
    indices.push(a,b,c,b,c,d)
  }
  for (const sign of [-1,1]) for (let i=-outer; i<outer; i+=24) {
    skirt(i,outer*sign,i+24,outer*sign);
    skirt(outer*sign,i,outer*sign,i+24)
  }
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(offsets.length),3).setUsage(T.DynamicDrawUsage));
  g.userData={offsets:new Int16Array(offsets), outer};
  return g
}

function refreshHills(x,z,r) {
  const cx=floor(x/120)*120+60, cz=floor(z/120)*120+60;
  const outer=lite ? 492 : low ? 684 : 1020;
  hub.setPanorama(cx,cz,outer);
  if (!hills || hills.geometry.userData.outer !== outer) {
    if (hills) {
      hills.geometry.dispose();
      scene.remove(hills)
    }
    hills=new T.Mesh(hillGrid(120*r+60,outer),hub.hillMaterial);
    hills.frustumCulled=false;
    hills.renderOrder=2;
    scene.add(hills)
  }
  const g=hills.geometry, p=g.attributes.position, offsets=g.userData.offsets;
  for (let i=0; i<offsets.length; i+=3) {
    const X=cx+offsets[i], Z=cz+offsets[i+2];
    p.array[i]=X;
    p.array[i+1]=elevation(X,Z)+offsets[i+1];
    p.array[i+2]=Z
  }
  p.needsUpdate=true
}

// A cell can survive a reversal or a graphics change. Include the quality
// of the distant meshes too, as vegetation and district models depend on it.
const chunks = new Map();
let lastChunk = null, queue = [], chunkBytes = 0;
const activeCells = new Map();
function chunkKey(id, detail) {
  return id * 6 + (lite ? 4 : low ? 2 : 0) + Number(detail)
}

function staticBounds(m) {
  // All cell vertices are already in world space. A box is much tighter
  // than the default sphere for flat streets and long rows of buildings.
  const g=m.geometry, p=g.attributes.position.array;
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for (let i=0; i<p.length; i+=3) {
    x=min(x,p[i]); y=min(y,p[i+1]); z=min(z,p[i+2]);
    X=max(X,p[i]); Y=max(Y,p[i+1]); Z=max(Z,p[i+2])
  }
  g.boundingBox=new T.Box3(new T.Vector3(x,y,z),new T.Vector3(X,Y,Z));
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
  m.frustumCulled=m.matrixAutoUpdate=false
}

// ------------------------------------------------------------ streaming
// A cell is built in many small steps, a few milliseconds per frame: the
// pieces, the ground paint, the plants, the buffers and their upload. It only
// shows once it is complete and its shaders are ready. Until then the player
// sees the version it replaces, or the bare ground.
let current = null;          // the cell under construction
let aside = null;            // its half-made geometry, between frames
let lastTime = 0, lastX = 0, lastZ = 0, goX = 0, goZ = 0, foreseen = '';
const spare = [];            // cells the player is heading for

// Other code uses the same buffers for its own meshes between two steps.
function setAside() {
  aside = {pos, colors, meshIndices, seed, fronts: hub.swapFronts()};
  pos = []; colors = []; meshIndices = []
}
function takeUp() {
  if (!aside) return;
  ({pos, colors, meshIndices, seed} = aside);
  hub.swapFronts(aside.fronts);
  aside = null
}

// Uploads a mesh, and compiles its material, by drawing nothing of it.
const porch = new T.Scene(), sample = new T.Mesh(), porchEye = new T.PerspectiveCamera();
const show = new T.WebGLRenderTarget(4, 4), plain = new T.WebGLRenderTarget(4, 4);
show.isXRRenderTarget = true; // the same programs as the picture; see post.js
show.texture.colorSpace = T.SRGBColorSpace;
show.texture.internalFormat = 'RGBA8';
porch.fog = scene.fog;
porch.matrixWorldAutoUpdate = false;
sample.frustumCulled = false;
porch.add(sample);
const known = new WeakSet();
function onPorch(m, work, targets=low ? [show] : [show, plain]) {
  const before = renderer.getRenderTarget(), auto = renderer.info.autoReset;
  sample.geometry = m.geometry; sample.material = m.material;
  renderer.info.autoReset = false;
  // The local reflections (High only) are drawn into a linear target.
  for (const target of targets) { renderer.setRenderTarget(target); work() }
  renderer.setRenderTarget(before);
  renderer.info.autoReset = auto
}
// Starts the shaders and says which materials to wait for.
function order(m) {
  const list = [m.material].flat().filter(k => !known.has(k));
  if (!list.length) return list;
  onPorch(m, () => renderer.compile(porch, porchEye));
  for (const k of list) known.add(k);
  return list
}
// Everything else in the scene: boats, trains, people, whatever is still out
// of sight. One material per frame, so that none is met for the first time on
// the road. The driver compiles them on its own threads.
let unseen=null;
function rehearse() {
  if (!unseen) {
    const met=new Set();
    unseen=[];
    scene.traverse(o=>{
      if (!o.material || !o.geometry) return;
      const list=[o.material].flat(), id=list.map(k=>k.id).join()+(o.isInstancedMesh ? o.instanceColor ? 'c' : 'i' : '');
      if (met.has(id)) return;
      met.add(id);
      unseen.push(o)
    })
  }
  const o=unseen.pop();
  if (!o) return;
  const before=renderer.getRenderTarget(), children=o.children;
  o.children=[]; // just this one
  for (const target of low ? [show] : [show,plain]) {
    renderer.setRenderTarget(target);
    renderer.compile(o,camera,scene)
  }
  o.children=children;
  renderer.setRenderTarget(before)
}
const ready = k => {
  for (const program of renderer.properties.get(k).programs?.values() || []) if (!program.isReady()) return false;
  return true
};
function upload(m, target) {
  const {start, count} = m.geometry.drawRange;
  m.geometry.setDrawRange(0, 0);
  onPorch(m, () => renderer.render(porch, porchEye), [target]);
  m.geometry.setDrawRange(start, count)
}

function* construct(job) {
  const {id,gx,gz,detail}=job;
  const work=cells.get(id);
  if (work) for (let i=0; i<work.length; i++) {
    seed=id*179+i*2171;
    work[i](detail);
    yield 'piece'
  }
  const texture=yield* paintSurface(gx,gz,detail);
  yield 'paint';
  const cell=job.cell=new T.Object3D();
  cell.matrixAutoUpdate=cell.matrixWorldAutoUpdate=false;
  cell.add(ground(gx,gz,detail,job.patch?.geometry,texture));
  yield 'ground';
  // Wild plants grow only where the finished tile shows unmapped land.
  if (hub.plantSteps) yield* hub.plantSteps(gx,gz,detail,texture.image);
  yield 'plants';
  if (pos.length) cell.add(mesh());
  yield 'mesh';
  hub.flushFronts(cell);
  yield 'fronts';
  hub.buildStructures(cell,id,detail);
  yield 'structures';
  const image=texture.image, waiting=[];
  let bytes=image.width*image.height*8; // canvas and GPU texture
  for (const m of cell.children) {
    staticBounds(m);
    for (const a of Object.values(m.geometry.attributes)) bytes+=a.array.byteLength*2;
    if (m.geometry.index) bytes+=m.geometry.index.array.byteLength*2;
    waiting.push(...order(m));
    yield 'bounds'
  }
  cell.userData.bytes=bytes;
  while (!job.now && !waiting.every(ready)) yield 'wait';
  renderer.initTexture(texture);
  yield 'texture';
  for (const target of low ? [show] : [show, plain]) for (const m of cell.children) {
    upload(m,target);
    yield 'upload'
  }
}

function dropCell(cell) {
  scene.remove(cell);
  for (const m of cell.children) m.geometry.dispose();
  const material=cell.children[0].material;
  material.map.dispose();
  material.dispose()
}

// Goes on with the cell under construction until it is done or time is up.
// Returns false when there is nothing to do but wait for the shaders.
function advance(until) {
  const job=current, log=hub.streamLog;
  if (until===Infinity) job.now=true;
  takeUp();
  let step, t=log && performance.now();
  do {
    step=job.steps.next();
    if (log) { const n=performance.now(); log(step.value || 'end', n-t, job); t=n }
    if (step.done) break;
    if (step.value==='wait' && !job.now) { setAside(); return false }
  } while (performance.now()<until);
  if (!step.done) { setAside(); return true }
  aside=current=null;
  place(job);
  return true
}

function place(job) {
  const {id,cacheKey,cell,patch}=job, at=queue.indexOf(job);
  if (at>=0) queue.splice(at,1);
  if (patch) {
    scene.remove(patch);
    if (patch.geometry!==cell.children[0].geometry) patch.geometry.dispose()
  }
  // The quality changed under way, or a 2D game wants nothing of this.
  if (job.stale || cacheKey!==chunkKey(id,job.detail)) return dropCell(cell);
  chunkBytes+=cell.userData.bytes;
  chunks.set(cacheKey,cell);
  if (at<0) cell.visible=false; // built ahead: it waits for the player
  else {
    const old=activeCells.get(id);
    if (old) old.visible=false;
    activeCells.set(id,cell)
  }
  scene.add(cell);
  // An initial shadow or reflection taken before the near ring finished
  // must not stay stale while the player stands still. The shadow map
  // reaches 84 metres.
  if (job.distance<=100*100) nearDone=true;
  if (nearDone && !queue.some(j=>j.distance<=100*100)) { nearDone=false; hub.lastSunX=Infinity }
}
let nearDone=false;

function buildCell(job) {
  if (current && current!==job) advance(Infinity);
  if (current!==job) { current=job; job.steps=construct(job) }
  advance(Infinity)
}

function evictCells(all=false) {
  const limit=all ? 0 : lite ? 16 : low ? 40 : 72;
  const budget=(lite ? 28 : low ? 96 : 224)*1024*1024;
  if (chunks.size<=limit && chunkBytes<=budget) return;
  for (const [k,cell] of chunks) {
    if (cell.visible && !all) continue;
    dropCell(cell);
    chunks.delete(k);
    chunkBytes-=cell.userData.bytes;
    // One per frame is enough, and freeing a dozen at once is felt.
    if (!all || chunks.size<=limit && chunkBytes<=budget) break
  }
}

function clearQueue() {
  spare.length=0;
  if (current) { current.stale=true; advance(Infinity) }
  for (const {patch} of queue) if (patch) {
    scene.remove(patch);
    patch.geometry.dispose()
  }
  queue=[]
}

function jobFor(k, i, j, x, z) {
  const id=k+i*10000+j, gx=(floor(x/120)+i)*120, gz=(floor(z/120)+j)*120;
  const detail=max(abs(i),abs(j))<=(lite ? 0 : 1);
  return {id,gx,gz,detail,cacheKey:chunkKey(id,detail)}
}

function enter(k,x,z,jumped) {
  const previous=new Map(activeCells), wanted=queue;
  queue=[];
  spare.length=0;
  foreseen='';
  for (const cell of previous.values()) cell.visible=false;
  activeCells.clear();
  const r=lite ? 1 : low ? 2 : 3;
  refreshHills(x,z,r);
  for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
    const job=jobFor(k,i,j,x,z), {id,gx,gz,detail,cacheKey}=job, exact=chunks.get(cacheKey);
    const old=exact || previous.get(id) || chunks.get(chunkKey(id,!detail));
    if (old) {
      old.visible=true;
      activeCells.set(id,old)
    }
    if (exact) {
      chunks.delete(cacheKey);
      chunks.set(cacheKey,exact);
      continue
    }
    const dx=max(0,abs(gx+60-x)-60), dz=max(0,abs(gz+60-z)-60), distance=dx*dx+dz*dz;
    // Keep what was already asked for, with the ground it shows meanwhile.
    const same=current?.cacheKey===cacheKey ? current : wanted.find(q=>q.cacheKey===cacheKey), item=same || job;
    // Preserve the driving surface during a long jump. The permanent
    // material takes ownership of this same geometry as each tile lands.
    if (!old && !item.patch) {
      item.patch=new T.Mesh(patchGeometry(gx,gz),hub.hillMaterial);
      item.patch.matrixAutoUpdate=item.patch.matrixWorldAutoUpdate=false
    }
    if (!old) scene.add(item.patch);
    queue.push(Object.assign(item,{old,distance}))
  }
  for (const job of wanted) if (job.patch && !queue.includes(job)) {
    scene.remove(job.patch);
    // The one under construction still needs its ground.
    if (job!==current) job.patch.geometry.dispose()
  }
  queue.sort((a,b)=>rank(a)-rank(b));
  // Signs are separate transparent decals. Never draw them farther
  // away than the neighbourhood containing their supporting building.
  for (const {label,cell} of hub.waterfrontSigns) {
    const di=Math.round((cell-k)/10000);
    label.visible=abs(di)<=r && abs(cell-k-di*10000)<=r
  }
  hub.collectCars(k,r);
  // The big painted sheets go up behind the loading screen, not the first
  // time a street of their district comes into sight.
  if (hub.opening && !lite) for (const sheet of hub.sheets) renderer.initTexture(sheet);
  // After a jump there is nothing around the player yet.
  if (jumped) while (queue.length && queue[0].distance<=35*35) buildCell(queue[0])
}
// Near first, and before that whatever has nothing in its place. Simpler
// versions of cells left behind can wait.
const rank=job=>job.distance+(job.old ? job.detail ? 1e5 : 1e6 : 0);

// The cells that will be wanted when the player crosses the next border.
function lookAhead(k,x,z) {
  if (hypot(goX,goZ)<5) return;
  const X=goX>0 ? (floor(x/120)+1)*120-x : x-floor(x/120)*120, Z=goZ>0 ? (floor(z/120)+1)*120-z : z-floor(z/120)*120;
  // Close to a border only: the player may still turn.
  if (min(X/abs(goX),Z/abs(goZ))>3.2) return;
  const east=X/abs(goX)<Z/abs(goZ), di=east ? Math.sign(goX) : 0, dj=east ? 0 : Math.sign(goZ);
  const next=k+di*10000+dj, tag=next+':'+chunkKey(0,true);
  if (tag===foreseen) return;
  foreseen=tag;
  spare.length=0;
  const r=lite ? 1 : low ? 2 : 3;
  for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
    const job=jobFor(next,i,j,x+di*120,z+dj*120), exact=chunks.get(job.cacheKey);
    if (exact) {
      // Do not throw away what is about to be used.
      chunks.delete(job.cacheKey);
      chunks.set(job.cacheKey,exact);
      continue
    }
    if (current?.cacheKey===job.cacheKey) continue;
    // What loses detail is behind, and has something to show already.
    if (!job.detail && chunks.has(chunkKey(job.id,true))) continue;
    spare.push(Object.assign(job,{distance:1e9,order:(job.detail ? 0 : 10)-(i*goX+j*goZ)*.01}))
  }
  spare.sort((a,b)=>a.order-b.order)
}

function refresh(x,z) {
  const k=key(x,z), now=performance.now(), dt=min(100,max(1,now-lastTime));
  const di=lastChunk===null ? 0 : Math.round((k-lastChunk)/10000), dj=lastChunk===null ? 0 : k-lastChunk-di*10000;
  const jump=hypot(x-lastX,z-lastZ);
  if (jump>60) goX=goZ=0;
  else {
    goX+=((x-lastX)/dt*1000-goX)*.08;
    goZ+=((z-lastZ)/dt*1000-goZ)*.08
  }
  lastX=x; lastZ=z; lastTime=now;
  if (lastChunk!==k) {
    lastChunk=k;
    enter(k,x,z,jump>60 || abs(di)>1 || abs(dj)>1 || !activeCells.size)
  }
  // Nobody should drive over a gap: that one cannot wait.
  while (queue.length && !queue[0].old && queue[0].distance<=35*35) buildCell(queue[0]);
  // A slow frame means a busy graphics card, not a busy processor.
  const gap=queue.length && !queue[0].old, budget=(lite ? 1.5 : 2.5)*min(2,max(1,dt/16.7))*(gap ? 1.6 : 1);
  // What is only foreseen has all the time in the world.
  const until=performance.now()+(queue.length ? budget : budget*.7);
  while (performance.now()<until) {
    if (!current) {
      if (!queue.length) lookAhead(k,x,z);
      current=queue[0] || spare.shift();
      if (!current) break;
      if (chunks.has(current.cacheKey)) { current=null; continue }
      current.steps=construct(current)
    }
    if (!advance(until)) break
  }
  if (!queue.length && !current && hub.ready3D) rehearse();
  evictCells()
}

// Distant scenery stays on the horizon as the player travels. The dome is
// fully procedural: gradient, sun, moon, stars and cheap value-noise clouds.
// atmosphere.js drives its uniforms; the Rock cap is a levante banner cloud.
const sky = new T.Mesh(new T.SphereGeometry(2900, 36, 22), new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}',
  uniforms:{...atm, ...skyU},
  fragmentShader:`
    varying vec3 v;
    uniform float cover,gloom,capK,time,wind,flash;
    uniform vec3 rock;
    ${atmGLSL}
    // Integer hash: neighbouring cells must agree exactly on a shared corner.
    float h21(vec2 p){
      ivec2 q=ivec2(p);
      uint h=uint(q.x)*374761393u+uint(q.y)*668265263u;
      h=(h^(h>>13u))*1274126177u;
      return float((h^(h>>16u))&65535u)/65535.;
    }
    vec2 slope2(vec2 i){float a=6.2832*h21(i);return vec2(cos(a),sin(a));}
    // Gradient noise around .5: soft shapes, without the squares of value noise.
    float vn(vec2 p){
      vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
      return .5+.72*mix(mix(dot(slope2(i),f),dot(slope2(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),
        mix(dot(slope2(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(slope2(i+1.),f-1.),u.x),u.y);
    }
    float fbm(vec2 p){
      float a=.5,s=0.;
      for(int i=0;i<${lite ? 3 : 4};i++){s+=a*vn(p);p=mat2(1.62,1.21,-1.21,1.62)*p+vec2(17.1,9.2);a*=.5;}
      return s;
    }
    void main(){
      vec3 r=normalize(v);
      float y=max(r.y,0.);
      vec3 col=skyEnv(r);
      // Sun disc, then the moon with a soft halo.
      float sd=dot(r,sunTrue);
      col+=skyGlow*smoothstep(.99955,.99985,sd)*2.2*(1.-nightK*.8)*step(0.,r.y+.03);
      float md=dot(r,moonTrue);
      float moonDisc=smoothstep(.99968,.99985,md);
      vec3 moonCol=vec3(.86,.9,1.)*(.86+.14*vn(r.xz*900.+r.y*400.));
      col=mix(col,moonCol,moonDisc*nightK);
      col+=vec3(.14,.2,.34)*(pow(max(md,0.),90.)*.5+pow(max(md,0.),9.)*.06)*nightK;
      // Stars: one hashed point per cell of a 3D grid.
      if(nightK>.03){
        vec3 sp=r*115.;
        vec3 id=floor(sp),f=fract(sp)-.5;
        float hh=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453);
        float st=step(.955,hh)*smoothstep(.22,.0,length(f));
        st*=.55+.45*sin(time*2.4+hh*80.);
        col+=vec3(.85,.9,1.)*st*(.5+hh)*pow(nightK,2.)*smoothstep(.0,.2,r.y)*(1.-gloom);
      }
      // Cloud deck projected on a plane; lit by looking towards the sun.
      if(r.y>-.02 && (cover>.02 || capK>.02)){
        vec2 cuv=r.xz/(y+.2)*1.25+vec2(time*wind,time*wind*.35);
        float n=fbm(cuv);
        float edge=.67-cover*.45;
        float c=smoothstep(edge,edge+.17,n);
        vec2 toward=normalize(sunTrue.xz+1e-4)*.14;
        float lit=clamp(.62+(n-fbm(cuv+toward))*5.,0.,1.);
        // Levante cap over the Rock, across the bay.
        vec2 hz=normalize(r.xz+1e-5);
        float dAz=atan(hz.x*rock.y-hz.y*rock.x,dot(hz,rock.xy));
        float ua=dAz/.2, ub=(r.y-rock.z)/.034;
        float shape=exp(-ua*ua-ub*ub);
        float nz=fbm(vec2(dAz*8.,r.y*55.)+time*.012);
        float cap=smoothstep(.2,.65,nz+shape*.62)*shape*capK;
        c=max(c,cap*.95);
        lit=mix(lit,.78,cap);
        vec3 bright=mix(vec3(1.),skyGlow*1.15+.1,.5*(1.-smoothstep(0.,.5,y)));
        bright=mix(bright,hazeTint*1.18,.2);
        vec3 dark=mix(hazeTint*.62,skyZenith*.7,.35)*(1.-.35*gloom);
        vec3 cc=mix(dark,bright,lit);
        cc=mix(cc,hazeTint*.7,gloom*.45);
        // After dark the clouds only catch a little moon and town glow.
        cc=mix(cc,mix(hazeTint*1.2+vec3(.02,.03,.05),vec3(.1,.13,.2),.5),nightK*.93)*mix(1.,.8,nightK);
        c*=smoothstep(-.02,.2,r.y);
        col=mix(col,cc,c*(.92-.08*gloom));
      }
      col+=vec3(.55,.62,.9)*flash*(.4+.6*smoothstep(0.,.5,y));
      gl_FragColor=vec4(col,1.);
    }`
}));
// Shade the sky only where no opaque surface has written depth.
sky.renderOrder = 6;
scene.add(sky);
// Local monuments. The footprints are in the same metre grid as the roads.
function cylinder(x, z, y, r, h, c, n = 24) {
  disc(x, y + h, z, r, r, c, n);
  for (let i = 0; i < n; i++) {
    let a = i * PI * 2 / n,
      b = (i + 1) * PI * 2 / n;
    let X = x + r * cos(a),
      Z = z + r * sin(a),
      U = x + r * cos(b),
      V = z + r * sin(b);
    quad([X, y, Z], [U, y, V], [U, y + h, V], [X, y + h, Z], c, .83 + .23 * sin(a + .7))
  }
}

add(-2262, -3674, () => {
  for (let s of [-1, 1]) {
    box(-2262 + s * 58, 0, -3674, 15, 14, 144, 0xd4dce1, .12);
    box(-2262 + s * 58, 13, -3674, 19, 2, 146, 0xc73939, .12);
    box(-2262, 0, -3674 + s * 72, 110, 9, 10, 0xededeb, .12);
    for (let t of [-1, 1]) {
      let X = -2262 + s * 58,
        Z = -3674 + t * 68;
      box(X, 0, Z, .9, 32, .9, 0x64707b);
      box(X, 29, Z, 9, 4, 1.5, 0xfaf9e6);
    }
  }
});
for (let i = 0; i < 90; i++) {
  let X = -862 + rand() * 120,
    Z = -595 + rand() * 185;
  if (X < -867 + (Z + 595) * .34 || X > -766 + (Z + 595) * .1) continue;
  add(X, Z, () => hub.grove(X, Z))
}
// Street trees stand in uneven groups and only along built-up streets. Open
// land beside highways is planted by plantLand from what grows there.
const scatter = (x, z) => { const v = sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - floor(v) };
for (let s of segments) {
  if (s.name === 'N-350' && s.z > -890 && s.z < -475 && s.x < -450) continue;
  if (s.name === 'Avenida Virgen del Carmen' || s.d < 34 || s.w < 9 || s.name === 'Avenida Juan Pérez Arriete') continue;
  let u = (s.X - s.x) / s.d,
    v = (s.Z - s.z) / s.d;
  // Each street keeps one species, as municipal planting does.
  const kind = scatter(s.name ? s.name.length * 7.1 + s.name.charCodeAt(s.name.length >> 1) : s.route.id, 3.7);
  for (let j = 16; j < s.d; j += 32) {
    let sign = rand() > .5 ? 1 : -1;
    const luck = scatter(s.x + j, s.z), t = min(s.d - 3, max(3, j + (luck - .5) * 25));
    const X = s.x + u * t + v * sign * (s.w / 2 + 1.35),
      Z = s.z + v * t - u * sign * (s.w / 2 + 1.35);
    if (luck < .22 || nearest(X, Z)?.dist < s.w / 2 + 1) continue;
    const land = landAt(X, Z);
    if (land.hard + land.garden < .3) continue;
    add(X, Z, detail => {
      if (s.route.highwayRef && !s.route.urban) return;
      if (typeof hub.principe !== 'undefined' && hub.principe.inZone(X, Z)) return; // principe.js plants its own streets.
      if (hub.keepClear?.(X, Z)) return;
      if (kind < .3) hub.palm(X, Z, 5.6 + 2.6 * luck);
      else if (kind < .52) (hub.oleander || hub.grove)(X, Z, 1.1 + luck * .5, 0, detail);
      else hub.grove(X, Z, kind > .76, 0, detail)
    })
  }
}
for (let i = 0; i < 38; i++) {
  const luck = scatter(i * 3.1, 8.4);
  let Z = 3190 + i * 22 + (luck - .5) * 15,
    X = -370 + abs(Z - 3600) * .24 + (scatter(i, 2.2) - .5) * 9;
  if (luck < .16 || nearest(X, Z)?.dist < 7) continue;
  add(X, Z, () => { if (elevation(X, Z) > 1.6 && !hub.keepClear?.(X, Z)) hub.palm(X, Z, 6.4 + 2.6 * luck) })
}

export { T, renderer, scene, camera, material, seed, rand, pick, rgb, col, pos, colors, meshIndices, tri, quad, mesh, box, strip, disc, polygon, blob, cells, add, pavement, cover, shadeWalls, grainBytes, grain, roadShader, distantGround, surfaceTexture, patchGrid, patchGeometry, ground, hills, hillGrid, refreshHills, chunks, lastChunk, queue, chunkBytes, activeCells, chunkKey, staticBounds, buildCell, evictCells, clearQueue, refresh, sky, cylinder };
