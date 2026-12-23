import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, areas, cos, floor, hypot, max, min, nearest, sin } from '../core/network.js';
import { insideBuilding, insideRing } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { cityOutline, makeOutline, partitionScenery } from '../scene/panorama.js';
import { landMask, landPixel } from '../scene/landcover.js';
import { T, add, scene } from '../scene/world.js';
import { atm, atmGLSL } from '../scene/skystate.js';
import { shrub, wildOlive } from '../scene/vegetation.js';

// The Rock of Gibraltar seen from close by. The relief has a step of six
// metres, so its cliffs were smooth sheets. A shell of broken limestone covers
// every slope too steep to walk on, and maquis of wild olive and lentisk the
// rest. Form after the descriptions of the Gibraltar Nature Reserve plan
// (gibraltar.gov.gi, 2016): cliffs to the north and east, scree and sand below
// them, dense scrub on the western slope. The ledges themselves are invented.
const REGION = [7900, -2000, 9060, 2340], CELL = 6;
const fract = v => v - floor(v);
const hash = (a, b, c = 0) => fract(sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453);
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w)
}
const gradient = (x, z, r = CELL) => [(elevation(x + r, z) - elevation(x - r, z)) / (2 * r), (elevation(x, z + r) - elevation(x, z - r)) / (2 * r)];
const inRegion = (x, z) => x > REGION[0] && x < REGION[2] && z > REGION[1] && z < REGION[3];
const sandy = (x, z) => x > 8560 && z > -1250 && z < 330 && elevation(x, z) < 230;
// Woods, scrub and the bare slopes above the houses.
const wild = areas.filter(([k, p]) => (k === 'wood' || k === 'scrub' || k === 'forest') && inRegion(p[0], p[1])).map(([, p]) => {
  let x = 1e9, z = 1e9, X = -1e9, Z = -1e9;
  for (let i = 0; i < p.length; i += 2) { x = min(x, p[i]); X = max(X, p[i]); z = min(z, p[i + 1]); Z = max(Z, p[i + 1]) }
  return { p, x, z, X, Z }
});
const inWild = (x, z) => wild.some(w => x > w.x && x < w.X && z > w.z && z < w.Z && insideRing(x, z, w.p));

// ---- limestone ----
const cols = floor((REGION[2] - REGION[0]) / CELL) + 1, rows = floor((REGION[3] - REGION[1]) / CELL) + 1;
const steep = new Float32Array(cols * rows);
for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
  const x = REGION[0] + i * CELL, z = REGION[1] + j * CELL, y = elevation(x, z);
  if (y < .5) continue;
  const [gx, gz] = gradient(x, z), g = hypot(gx, gz);
  if (g < .7) continue;
  const road = nearest(x, z);
  if (road && road.dist < road.s.w / 2 + 6 || insideBuilding(x, z, y + .5)) continue;
  steep[j * cols + i] = smooth(max(0, min(1, (g - .72) / .5)))
}
const position = [], tone = [], index = [], ids = new Map();
const vertex = (i, j) => {
  const key = j * cols + i;
  if (ids.has(key)) return ids.get(key);
  const x = REGION[0] + i * CELL, z = REGION[1] + j * CELL, y = elevation(x, z), [gx, gz] = gradient(x, z), l = hypot(gx, 1, gz), k = steep[key];
  // Gullies run down the slope and ledges cross it.
  const rib = noise(x * .035, y * .012, z * .035), ledge = fract(y / 17 + noise(x * .02, 3, z * .02) * 2.4), chip = hash(i, j, 5);
  const out = k ? -1 + k * (2.4 + 9 * max(0, rib - .38) * min(1, hypot(gx, gz) / 1.8) + 2.6 * (ledge < .3 ? 1 : 0) + 1.6 * chip) : -1.6;
  const q = [x + (hash(j, i, 2) - .5) * 2.4 * k, z + (hash(i, j, 3) - .5) * 2.4 * k];
  position.push(q[0] - gx / l * out, y + out / l + (elevation(...q) - y) * .5, q[1] - gz / l * out);
  tone.push(k, rib, min(1, hypot(gx, gz) / 3));
  ids.set(key, position.length / 3 - 1);
  return position.length / 3 - 1
};
for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
  const s = [steep[j * cols + i], steep[j * cols + i + 1], steep[(j + 1) * cols + i + 1], steep[(j + 1) * cols + i]];
  if (max(...s) < .08) continue;
  const [a, b, c, d] = [vertex(i, j), vertex(i + 1, j), vertex(i + 1, j + 1), vertex(i, j + 1)];
  if (hash(i, j, 9) < .5) index.push(a, b, d, b, c, d); else index.push(a, b, c, a, c, d)
}
// From afar the slopes need more than single bushes: a carpet of scrub in
// twelve-metre cells, sunk out of sight where the planted cells take over.
const WIDE = 12, sown = new Map();
const tuft = (x, z) => {
  const id = x + ',' + z;
  if (!sown.has(id)) {
    const [gx, gz] = gradient(x, z, WIDE), up = 1.2 + 2.4 * hash(x, z, 8);
    sown.set(id, position.length / 3);
    position.push(x, elevation(x, z) + up, z);
    tone.push(-1, noise(x * .035, 1, z * .035), min(1, hypot(gx, gz) / 3))
  }
  return sown.get(id)
};
for (let z = REGION[1]; z < REGION[3]; z += WIDE) for (let x = REGION[0]; x < REGION[2]; x += WIDE) {
  const X = x + WIDE / 2, Z = z + WIDE / 2, y = elevation(X, Z);
  // The great sand slopes above Sandy Bay stay bare.
  if (y < 12 || sandy(X, Z) || !inWild(X, Z)) continue;
  const road = nearest(X, Z);
  if (road && road.dist < road.s.w / 2 + 9 || insideBuilding(X, Z, y + .5)) continue;
  index.push(tuft(x, z), tuft(x + WIDE, z), tuft(x, z + WIDE), tuft(x + WIDE, z), tuft(x + WIDE, z + WIDE), tuft(x, z + WIDE))
}
const crag = new T.BufferGeometry();
crag.setAttribute('position', new T.Float32BufferAttribute(position, 3));
crag.setAttribute('tone', new T.Float32BufferAttribute(tone, 3));
crag.setIndex(index);
crag.computeBoundingSphere();
const mist = `
  float mist=.78*(1.-exp(-d*.00016));
  gl_FragColor=vec4(mix(lit,hazeTint*vec3(.9,.93,.94),mist),1.);`;
const cliffs = new T.Mesh(crag, new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { ...atm },
  vertexShader: `
    attribute vec3 tone;
    varying vec3 c,w,fine;
    void main(){
      c=tone; w=position;
      vec3 rel=fine=w-cameraPosition;
      float d=length(rel);
      if(tone.x<0.){ float sink=(1.-smoothstep(230.,420.,d))*9.; rel.y-=sink; }
      // The hills beyond the tiles have a coarser grid that would cut through:
      // draw the rock a little nearer along the line of sight.
      rel*=1.-24.*smoothstep(160.,620.,d)/max(d,1.);
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec3 c,w,fine;
    ${atmGLSL}
    float h3(vec3 p){ p=fract(p*vec3(.1031,.1137,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){
      vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
        mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    void main(){
      vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view), near=1.-smoothstep(120.,700.,d);
      vec3 p=vec3(w.x-8500.,w.y,w.z);
      // Beds dip to the west; joints cross them.
      float bed=p.y+p.x*.32, big=n3(p*vec3(.035,.02,.035)), mid=n3(p*vec3(.16,.05,.16)), fineN=n3(p*vec3(.9,.7,.9));
      float strata=n3(vec3(p.x*.012,bed*.42,p.z*.012));
      vec3 stone=mix(vec3(.60,.565,.50),vec3(.83,.81,.75),mid*.55+big*.45);
      stone*=.80+.34*strata;
      stone=mix(stone,vec3(.66,.50,.35),smoothstep(.62,.86,big)*.45);
      stone*=1.-.34*smoothstep(.60,.84,n3(p*vec3(.22,.018,.22)+7.));
      float crack=smoothstep(.0,.07,abs(n3(p*vec3(.42,.07,.42)+3.*strata)-.5));
      stone*=.8+.2*crack;
      stone*=1.+near*(fineN-.5)*.5;
      // Bushes hold on to the ledges and fill the gentler gullies.
      float grow=smoothstep(.36,.75,N.y)+smoothstep(.5,.72,n3(p*vec3(.07,.09,.07)+11.))*(1.-c.z)*.9;
      float leaf=smoothstep(.45,.62,grow*.7+.42*(n3(p*.45)-.5)+.16*(fineN-.5));
      if(c.x<0.) leaf=mix(.55,1.,smoothstep(.28,.5,n3(p*vec3(.06,.05,.06)+2.)));
      vec3 green=mix(vec3(.115,.152,.066),vec3(.235,.27,.12),n3(p*.7+5.))*(.75+.5*fineN);
      if(c.x<0.) green=mix(green*1.25,vec3(.30,.29,.17),.45*smoothstep(.42,.7,n3(p*vec3(.11,.05,.11)+21.)));
      vec3 base=mix(stone*stone*.98,green,leaf*.92);
      N=normalize(N+near*.5*(vec3(mid,fineN,n3(p*.5+9.))-.5)*(1.-leaf*.5));
      vec3 lit=base*skyLightRaw(max(0.,dot(N,sunVec)))*1.16*(.86+.14*N.y);
      ${mist}
    }`
}));
cliffs.layers.enable(1);
scene.add(cliffs);

// ---- maquis ----
// The same bushes twice: leaves in the cells round the player and, beyond
// them, one instanced mesh of low domes that fades in with distance.
const bushes = [], STEP = low || lite ? 18 : 11;
for (let z = REGION[1]; z < REGION[3]; z += STEP) for (let x = REGION[0]; x < REGION[2]; x += STEP) {
  const X = x + (hash(x, z) - .5) * STEP * .9, Z = z + (hash(z, x) - .5) * STEP * .9, y = elevation(X, Z);
  if (y < 9) continue;
  const [gx, gz] = gradient(X, Z), g = hypot(gx, gz), density = noise(X * .013, 1, Z * .013);
  if (g > 1.15 || hash(X, Z, 4) > .5 + density || !inWild(X, Z)) continue;
  const road = nearest(X, Z);
  if (road && road.dist < road.s.w / 2 + 4.4 || insideBuilding(X, Z, y + .5) || insideBuilding(X + 4, Z, y + .5) || insideBuilding(X - 4, Z, y + .5)) continue;
  bushes.push([X, y, Z, 1.5 + 2.6 * hash(Z, X, 6) * (.5 + density)])
}
for (const [x, y, z, r] of bushes) add(x, z, detail => {
  if (!detail) return;
  if (r > 3) wildOlive(x, z, r * 1.35, 0, !low);
  else shrub(x, -.15, z, r * 1.05, r * .95, !low);
  if (!low && r > 2.6) shrub(x + r * .9, elevation(x + r * .9, z + r * .5) - y - .15, z + r * .5, r * .7, r * .6, false)
});
{
  const ring = [], tris = [];
  for (let i = 0; i < 6; i++) ring.push([cos(i * Math.PI / 3), 0, sin(i * Math.PI / 3)]);
  const at = [...ring.map(([x, , z]) => [x, -.35, z]), ...ring.map(([x, , z], i) => [x * .8 + .1 * (i & 1), .42 + .12 * (i & 1), z * .8]), [.05, .82, -.04]];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tris.push(i, j, j + 6, i, j + 6, i + 6, i + 6, j + 6, 12) }
  const dome = new T.InstancedBufferGeometry();
  dome.setAttribute('position', new T.Float32BufferAttribute(at.flat(), 3));
  dome.setIndex(tris);
  dome.setAttribute('site', new T.InstancedBufferAttribute(new Float32Array(bushes.flat()), 4));
  dome.instanceCount = bushes.length;
  const canopy = new T.Mesh(dome, new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...atm },
    vertexShader: `
      attribute vec4 site;
      varying vec3 w,fine; varying float t;
      void main(){
        t=fract(sin(dot(site.xz,vec2(12.9898,78.233)))*43758.5453);
        float d=distance(site.xyz,cameraPosition), a=t*6.28;
        vec3 p=position; p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
        w=site.xyz+p*site.w*vec3(1.5,1.25,1.5)*smoothstep(90.,175.,d);
        vec3 rel=fine=w-cameraPosition;
        rel*=1.-26.*smoothstep(160.,620.,d)/max(d,1.);
        rel.y-=dot(rel.xz,rel.xz)/14300000.;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      }`,
    fragmentShader: `
      varying vec3 w,fine; varying float t;
      ${atmGLSL}
      void main(){
        vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
        vec3 view=cameraPosition-w; if(dot(N,view)<0.) N=-N;
        float d=length(view);
        vec3 lit=mix(vec3(.115,.152,.066),vec3(.215,.25,.115),t)*skyLightRaw(max(0.,.35+.65*dot(N,sunVec)))*1.1;
        ${mist}
      }`
  }));
  canopy.frustumCulled = false;
  scene.add(canopy)
}

// ---- ground ----
// Scrub and dark soil under the maquis, for the tiles, the hills and planting.
for (let z = REGION[1]; z < REGION[3]; z += 6) for (let x = REGION[0]; x < REGION[2]; x += 6) {
  if (sandy(x, z) || !inWild(x, z)) continue;
  const at = landPixel(x, z), data = landMask.image.data;
  data[at + 2] = min(data[at + 2], 30 + 60 * noise(x * .03, 4, z * .03))
}
landMask.needsUpdate = true;
// The woods were flat lawn. Unmapped colour lets landcover.js paint soil and
// scrub from the orthophoto, and vegetation.js plant them.
const outline = wild.map(w => {
  const path = new Path2D();
  for (let i = 0; i < w.p.length; i += 2) path.lineTo(w.p[i], w.p[i + 1]);
  path.closePath();
  return { ...w, path }
});
const base = hub.groundDetails;
hub.groundDetails = (c, x, z, detail) => {
  if (x > REGION[0] - 130 && x < REGION[2] && z > REGION[1] - 130 && z < REGION[3]) {
    c.fillStyle = hub.landBase;
    for (const w of outline) if (w.X > x && w.x < x + 120 && w.Z > z && w.z < z + 120) c.fill(w.path)
  }
  base(c, x, z, detail)
};

// ---- the city from afar ----
// Its outline was built before precincts.js corrected the storeys.
{
  const fresh = makeOutline();
  cityOutline.geometry.dispose();
  cityOutline.geometry = fresh.geometry;
  cityOutline.userData.reduced = fresh.userData.reduced;
  cityOutline.geometry.setDrawRange(0, low ? fresh.userData.reduced : Infinity);
  fresh.material.dispose();
  partitionScenery(cityOutline, cityOutline.geometry, 650, fresh.userData.reduced)
}

const rock = { cliffs, bushes, triangles: index.length / 3, inWild, steepAt: (x, z) => steep[Math.round((z - REGION[1]) / CELL) * cols + Math.round((x - REGION[0]) / CELL)] || 0 };
export { gradient, noise, rock };
