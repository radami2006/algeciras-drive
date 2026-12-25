import { hub } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { onRun, run } from '../core/save.js';
import { chartGLSL, look, seaBed, smooth, swell, swellGLSL } from '../core/ocean.js';
import { T, camera, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';
import { SITES, partsGeometry, siteGeometry } from './seafinds.js';

// Under the water. Nothing here exists until somebody swims; it is built in
// small steps, one a frame, and thrown away some time after they leave.
// Below the surface the camera sees only this layer, so the town, its lamps
// and its traffic are not drawn at all: a dive is lighter than the beach.
const LAYER = 11, REACH = 60, VIEW = 30;
const U = { ...atm, seaT: { value: 0 }, clear: { value: VIEW }, diver: { value: new T.Vector3() } };
const murkGLSL = `
  uniform float seaT,clear;
  uniform vec3 diver;
  // Colour of the water itself at a depth, by the way one looks.
  vec3 murk(float down,float up){
    vec3 c=vec3(.13,.47,.50)*exp(-max(0.,down)*vec3(.09,.036,.022));
    return c*(.72+.6*smoothstep(-.5,1.,up))*dayRel();
  }
  // What is left of the daylight: red goes first.
  vec3 lightAt(float down){return exp(-max(0.,down)*vec3(.08,.026,.02))*dayRel();}
  float caustic(vec2 p,float down){
    float a=sin(p.x*2.1+1.4*sin(p.y*1.5+seaT*.9))+sin(p.y*2.3+1.4*sin(p.x*1.4-seaT*1.1));
    float b=sin(p.x*3.4+p.y*2.1+seaT*1.2+sin(p.y*2.7))+sin(p.y*3.7-p.x*1.9-seaT);
    return (pow(1.-min(1.,abs(a)*.6),3.)+.6*pow(1.-min(1.,abs(b)*.6),3.))*exp(-down*.17)*(1.-nightK);
  }
  // Anything lit by the water: pigment, normal, place seen from the camera.
  vec3 under(vec3 c,vec3 n,vec3 rel){
    float d=length(rel),down=-(rel.y+cameraPosition.y);
    vec3 lit=c*lightAt(down)*(.5+.5*n.y*.8+.18*n.x);
    lit*=.92+.75*caustic(rel.xz+mod(cameraPosition.xz,251.327),down)*max(0.,n.y);
    // Close to the bottom at night a diver's lamp still shows something.
    lit+=c*vec3(.75,.8,.7)*nightK*exp(-d*.26)*.6;
    return mix(lit,murk(-cameraPosition.y,rel.y/max(d,.01)),1.-exp(-pow(d/clear,1.5)));
  }`;
const show = (geometry, material, order = 0) => {
  const m = new T.Mesh(geometry, material);
  m.layers.set(LAYER); m.frustumCulled = false; m.renderOrder = order; m.matrixAutoUpdate = false;
  scene.add(m); made.push(m);
  return m
};
let made = [], floorMesh = null, plants = null, things = null, fish = null, jellies = null, bits = null, glints = null, lid = null, job = null, ready = false;

// ---- what grows and lies where ----
const luck = (a, b = 0) => { const s = sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - floor(s) };
const drift = (x, z, k) => sin(x * k + 2 * sin(z * k * .8)) * sin(z * k * 1.1 + 1.3 * sin(x * k * .7));
function ground(x, z, depth) {
  const q = look(x, z), port = max(1 - smooth(.15, .4, q.open), (1 - smooth(.2, .45, q.kind)) * (1 - smooth(60, 160, q.far)));
  const stony = (1 - abs(q.kind * 2 - 1)) * (1 - smooth(50, 130, q.far)), n = drift(x, z, .047);
  const rock = max(smooth(.42, .7, n + stony * .9), 0) * (1 - port * .7);
  const meadow = smooth(-.05, .25, drift(x + 90, z - 40, .031)) * smooth(2.4, 4, depth) * (1 - smooth(17, 24, depth)) * (1 - rock) * (1 - port);
  return [rock, meadow, port]
}

// ---- the bed: one sheet of three-metre squares that follows the diver ----
const SIDE = 41, CELL = 3;
let bedX = Infinity, bedZ = Infinity;
function bedMaterial() {
  return new T.ShaderMaterial({ uniforms: U, vertexShader: `
    attribute vec3 ground,up;
    varying vec3 rel,nn,kinds;varying vec2 p;
    void main(){rel=position-cameraPosition;nn=up;kinds=ground;p=mod(position.xz,628.3185);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,
  fragmentShader: `
    varying vec3 rel,nn,kinds;varying vec2 p;
    ${atmGLSL}${murkGLSL}
    float speck(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
    float blot(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.,1.)),f.x),f.y);}
    void main(){
      float a=blot(p*.9),b=blot(p*3.7),d=length(rel);
      // Sand lies in small ridges, bent by the swell that made them.
      float ridge=sin(p.x*5.2+p.y*2.1+3.*a+.8*sin(p.y*1.1)),fine=1.-smoothstep(5.,16.,d);
      vec3 sand=vec3(.86,.78,.58)*(.86+.1*b+.09*ridge*fine);
      vec3 stone=mix(vec3(.30,.31,.25),vec3(.52,.47,.38),b)*(.65+.6*a);
      vec3 mud=vec3(.44,.43,.34)*(.8+.3*a+.1*b);
      vec3 root=vec3(.33,.38,.2)*(.7+.5*b);
      vec3 c=mix(sand,mud,kinds.z);
      c=mix(c,root,kinds.y*(.55+.45*step(.4,a)));
      c=mix(c,stone,smoothstep(.3,.7,kinds.x+(a-.5)*.5));
      gl_FragColor=vec4(under(c,normalize(nn+vec3(ridge*.12*fine*(1.-kinds.x),0.,0.)),rel),1.);
    }` })
}
function layBed(x, z) {
  const X = floor(x / 6) * 6, Z = floor(z / 6) * 6;
  if (X === bedX && Z === bedZ) return;
  bedX = X; bedZ = Z;
  const g = floorMesh.geometry, p = g.attributes.position.array, k = g.attributes.ground.array, n = g.attributes.up.array, half = (SIDE - 1) / 2;
  for (let j = 0, o = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, o += 3) {
    const u = X + (i - half) * CELL, v = Z + (j - half) * CELL, y = seaBed(u, v), t = ground(u, v, -y);
    p[o] = u; p[o + 1] = y; p[o + 2] = v; k[o] = t[0]; k[o + 1] = t[1]; k[o + 2] = t[2]
  }
  const y = (i, j) => p[(max(0, min(SIDE - 1, j)) * SIDE + max(0, min(SIDE - 1, i))) * 3 + 1];
  for (let j = 0, o = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++, o += 3) {
    const a = y(i - 1, j) - y(i + 1, j), b = y(i, j - 1) - y(i, j + 1), l = hypot(a, b, 6);
    n[o] = a / l; n[o + 1] = 6 / l; n[o + 2] = b / l
  }
  for (const a of ['position', 'ground', 'up']) g.attributes[a].needsUpdate = true
}

// ---- life and litter, by plots around the diver ----
const PLOT = 20, RING = 2, PLOTS = (RING * 2 + 1) ** 2;
const quota = () => low ? { plants: 70, things: 6, fish: 9 } : { plants: 140, things: 10, fish: 14 };
let q0 = null, plots = [];
const instanced = (geometry, count, names) => {
  const g = new T.InstancedBufferGeometry();
  for (const n in geometry.attributes) g.setAttribute(n, geometry.attributes[n]);
  if (geometry.index) g.setIndex(geometry.index);
  for (const n of names) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage));
  g.instanceCount = count;
  return g
};
// Blades that bend with the swell: posidonia, and brown weed on the rocks.
function tuft() {
  const p = [], s = [];
  for (let b = 0; b < 8; b++) {
    const a = b * 1.05 + luck(b), r = .06 + .5 * luck(b, 3), X = r * cos(a * 2.3), Z = r * sin(a * 2.3), w = .035 + .012 * luck(b, 5), u = cos(a) * w, v = sin(a) * w, h = .75 + .35 * luck(b, 9), lean = .22 * luck(b, 7);
    for (let k = 0; k < 2; k++) {
      const y = k / 2, Y = (k + 1) / 2, t = 1 - y * y * .5, V = k === 1 ? .15 : 1 - Y * Y * .5, L = lean * y * y, M = lean * Y * Y;
      const c = [[X - u * t - v * 6 * L, y * h, Z - v * t + u * 6 * L], [X + u * t - v * 6 * L, y * h, Z + v * t + u * 6 * L], [X + u * V - v * 6 * M, Y * h, Z + v * V + u * 6 * M], [X - u * V - v * 6 * M, Y * h, Z - v * V + u * 6 * M]];
      for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...c[i]); s.push(luck(b, 1)) }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('tone', new T.Float32BufferAttribute(s, 1));
  return g
}
const plantMaterial = () => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `
    attribute float tone;attribute vec4 iP,iC;
    uniform float seaT;uniform vec3 diver;
    varying vec3 rel,c;
    void main(){
      vec3 q=position*vec3(1.,iC.w,1.)*iP.w;
      float y=position.y,a=iP.x*2.1+iP.z*1.7;
      q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
      float sway=sin(seaT*1.1+iP.x*.35+iP.z*.2)*.24+.08*sin(seaT*2.3+a);
      // Blades give way to whoever swims through.
      vec3 o=iP.xyz-diver;
      vec2 aside=normalize(o.xz+.001)*.5*(1.-smoothstep(.3,1.5,length(o)));
      q.xz+=(vec2(sway,sway*.5)+aside)*y*y*iC.w*iP.w;
      rel=iP.xyz-cameraPosition+q;
      c=iC.rgb*(.45+.65*y)*(.8+.4*tone);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`, fragmentShader: `varying vec3 rel,c;${atmGLSL}${murkGLSL} void main(){gl_FragColor=vec4(under(c,vec3(0.,.8,0.),rel),1.);}` });
const solidFragment = `varying vec3 rel,c;${atmGLSL}${murkGLSL}
    void main(){vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));gl_FragColor=vec4(under(c,n,rel),1.);}`;
const thingMaterial = () => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `
    attribute vec3 color;attribute float part;attribute vec4 iP,iC;
    uniform float seaT;
    varying vec3 rel,c;
    void main(){
      // iC: turn, tilt, part, luck
      vec3 q=abs(part-iC.z)>.5 ? vec3(0.) : position*iP.w;
      if(iC.z==7.) q.xz*=1.+.08*sin(seaT*1.6+iC.w*9.)*(1.-smoothstep(.0,.3,position.y));
      if(iC.z==0.) q*=vec3(.8+.5*iC.w,.7+.5*fract(iC.w*7.),.9);
      q.yz=mat2(cos(iC.y),sin(iC.y),-sin(iC.y),cos(iC.y))*q.yz;
      q.xz=mat2(cos(iC.x),sin(iC.x),-sin(iC.x),cos(iC.x))*q.xz;
      rel=iP.xyz-cameraPosition+q;
      c=color*(1.15+.45*iC.w);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`, fragmentShader: solidFragment });
// One fish, nose to +x, a metre long; the tail beats in the shader.
function fishBody() {
  const p = [], c = [], ring = [[.5, 0, 0], [.28, .13, .055], [0, .19, .08], [-.25, .1, .04], [-.38, .035, .012]], back = [.35, .42, .5], belly = [1, 1, 1];
  const at = (k, i) => { const [x, h, w] = ring[k], a = i * PI / 3; return [x, h * cos(a), w * sin(a)] }, put = (...v) => { for (const q of v) { p.push(...q); c.push(...(q[1] > .02 ? back : belly)) } };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) { const A = at(k, i), B = at(k, i + 1), D = at(k + 1, i), E = at(k + 1, i + 1); put(A, B, E); put(A, E, D) }
  put([-.36, 0, 0], [-.56, .15, 0], [-.48, 0, 0]); put([-.36, 0, 0], [-.48, 0, 0], [-.56, -.13, 0]); put([.1, .17, 0], [-.12, .29, 0], [-.2, .1, 0]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g
}
const fishMaterial = () => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `
    attribute vec3 color;attribute vec4 iP,iC,iK;
    uniform float seaT;uniform vec3 diver;
    varying vec3 rel,c;
    void main(){
      // iP: middle of the round and its radius. iC: tint and size. iK: angle, speed, side, rise.
      float a=iK.x+seaT*iK.y,R=iP.w+iK.z;
      vec3 o=vec3(R*cos(a),iK.w+.25*sin(seaT*.7+iK.x*5.),R*sin(a)*.7);
      vec3 way=normalize(vec3(-sin(a),0.,cos(a)*.7)*sign(iK.y));
      vec3 at0=iP.xyz+o,off=at0-diver;
      float near=1.-smoothstep(1.2,5.5,length(off)),fast=near*step(iC.w,.6);
      // A school opens round the diver and closes behind.
      at0+=normalize(off+vec3(.01))*near*(iC.w>.6 ? 1.2 : 3.4);
      way=normalize(mix(way,normalize(off+vec3(.01)),fast*.7));
      float beat=sin(seaT*(iC.w>.6 ? 3. : 11.)+iK.x*17.+position.x*4.);
      vec3 q=position*iC.w;
      q.z+=beat*(.5-position.x)*(.5-position.x)*.16*iC.w;
      vec3 side=normalize(cross(way,vec3(0.,1.,0.)));
      rel=at0-cameraPosition+way*q.x+vec3(0.,q.y,0.)+side*q.z;
      c=color*iC.rgb*1.35;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`, fragmentShader: solidFragment });
const SCHOOLS = [[.75, .8, .86, .16, .5], [.95, .82, .3, .2, .4], [.55, .62, .7, .24, .7], [1, .56, .3, .14, .35], [.42, .5, .62, .34, .6]];
function plant(slot, i, j) {
  const { plants: N, things: M, fish: F } = q0, x0 = i * PLOT, z0 = j * PLOT;
  const P = plants.geometry.attributes, Q = things.geometry.attributes, S = fish.geometry.attributes;
  const set = (a, k, ...v) => a.array.set(v, k * 4);
  for (let n = 0; n < N; n++) {
    const k = slot * N + n, x = x0 + PLOT * luck(i * 7 + n, j), z = z0 + PLOT * luck(j * 5 + n, i + 3), e = luck(n, i + j * 3);
    if (hub.elevation(x, z) > -.9) { set(P.iP, k, x, 0, z, 0); continue }
    const y = seaBed(x, z), [rock, meadow, port] = ground(x, z, -y);
    if (e < meadow) set(P.iP, k, x, y - .05, z, .7 + .5 * luck(n, 9)), set(P.iC, k, .42, .72 + .14 * e, .26, 1);
    else if (e < rock * .8 && y > -30) { const red = luck(n, j) < .25 && y < -5; set(P.iP, k, x, y - .04, z, .5 + .6 * luck(n, 5)); set(P.iC, k, ...(red ? [.62, .2, .26] : [.68, .55, .24]), .6) }
    else set(P.iP, k, x, y, z, port * luck(n, 2) > .7 ? .35 : 0), set(P.iC, k, .4, .45, .2, .5)
  }
  for (let n = 0; n < M; n++) {
    const k = slot * M + n, x = x0 + PLOT * luck(i * 3 + n, j + 11), z = z0 + PLOT * luck(j * 9 + n, i + 17), e = luck(n + i, j * 3), f = luck(n, i * 5 + j);
    if (hub.elevation(x, z) > -.9) { set(Q.iP, k, x, 0, z, 0); continue }
    const y = seaBed(x, z), [rock, , port] = ground(x, z, -y);
    let part = -1, size = 1, tilt = 0, sink = 0;
    if (port > .55) {
      if (e < .5) { part = [4, 4, 5, 5, 6, 3, 0][floor(f * 7)]; size = part === 0 ? .5 : 1; tilt = part === 4 && f * 9 % 1 < .3 ? .9 : part === 5 ? (f - .5) * .5 : part === 3 ? .3 : 0 }
    } else if (rock > .25) {
      if (n < M * .55) { part = 0; size = .4 + 1.5 * e * e; sink = size * .25 } else if (e < .7) { part = 1; size = .8 + .6 * f } else if (e < .78) { part = 7; size = .8 + .5 * f }
    } else if (e < .14 && y < -2) { part = 2; size = .7 + .7 * f } else if (e > .955) { part = 0; size = .4 + f; sink = size * .2 }
    set(Q.iP, k, x, y - sink, z, part < 0 ? 0 : size); set(Q.iC, k, f * 6.28, tilt, part, luck(n, k))
  }
  // A school to a plot, now and then; a grouper where there is rock.
  const e = luck(i * 13, j * 7), x = x0 + PLOT / 2, z = z0 + PLOT / 2, wet = hub.elevation(x, z) < -.9 && look(x, z).far > 14, y = wet ? seaBed(x, z) : 0, [rock] = wet ? ground(x, z, -y) : [0];
  for (let n = 0; n < F; n++) {
    const k = slot * F + n, a = luck(n, i), b = luck(n, j + 5), c = luck(n + 3, i + j);
    if (!wet || e > .62 || y > -2.2) { set(S.iC, k, 0, 0, 0, 0); continue }
    if (rock > .3 && n < 2) {
      set(S.iP, k, x, y + .9 + n * .5, z, 3 + n * 2); set(S.iC, k, .5, .38, .26, .95 + .3 * a); set(S.iK, k, a * 6.28, .1 + .05 * b, 0, 0);
      continue
    }
    const kind = SCHOOLS[floor(e * 1.6 * SCHOOLS.length) % SCHOOLS.length], high = min(-y - .9, 1.2 + 5 * luck(i, j + 1));
    set(S.iP, k, x, y + high, z, 4.5); set(S.iC, k, kind[0], kind[1], kind[2], kind[3] * (1.15 + .3 * c)); set(S.iK, k, e * 40 + a * .9, kind[4] * .5 * (luck(j, i) < .5 ? -1 : 1), (b - .5) * 2.2, (c - .5) * min(1.5, high))
  }
  for (const a of [P.iP, P.iC, Q.iP, Q.iC, S.iP, S.iC, S.iK]) a.needsUpdate = true
}
// Plots that have come within reach, one a frame, the nearest first.
function tend(x, z, all) {
  const I = floor(x / PLOT), J = floor(z / PLOT);
  do {
    let best = null;
    for (let j = J - RING; j <= J + RING; j++) for (let i = I - RING; i <= I + RING; i++) {
      if (plots.some(p => p && p[0] === i && p[1] === j)) continue;
      const d = hypot(i - I, j - J);
      if (!best || d < best.d) best = { i, j, d }
    }
    if (!best) return;
    let slot = -1;
    for (let k = 0; k < PLOTS; k++) if (!plots[k] || abs(plots[k][0] - I) > RING || abs(plots[k][1] - J) > RING) { slot = k; break }
    if (slot < 0) return;
    plots[slot] = [best.i, best.j];
    plant(slot, best.i, best.j)
  } while (all)
}

// ---- jellyfish, drifting specks and bubbles, the surface from below ----
function jelly() {
  const p = [], put = (...v) => { for (const q of v) p.push(...q) }, at = (k, i) => { const a = i * PI / 5, r = [0, .3, .46, .5][k], y = [.34, .28, .1, -.02][k]; return [r * cos(a), y, r * sin(a)] };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) { put(at(k, i), at(k + 1, i), at(k + 1, i + 1)); if (k) put(at(k, i), at(k + 1, i + 1), at(k, i + 1)) }
  for (let i = 0; i < 7; i++) { const a = i * .9, r = i ? .24 : 0, X = r * cos(a), Z = r * sin(a), l = -1 - .5 * luck(i); put([X - .03, 0, Z], [X + .03, 0, Z], [X, l, Z]) }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3))
}
const JELLIES = 9, SPECKS = 260;
function placeJellies(x, z) {
  const a = jellies.geometry.attributes.iP;
  let changed = false;
  for (let k = 0; k < JELLIES; k++) {
    const o = k * 4;
    if (a.array[o + 3] >= 0 && hypot(a.array[o] - x, a.array[o + 2] - z) < 42) continue;
    const r = 16 + 22 * Math.random(), t = Math.random() * 6.28, X = x + r * cos(t), Z = z + r * sin(t), y = look(X, Z).far > 25 ? seaBed(X, Z) : 0;
    a.array.set([X, y * (.25 + .5 * Math.random()), Z, y < -5 && look(X, Z).open > .3 ? .35 + .5 * Math.random() : 0], o); changed = true
  }
  if (changed) a.needsUpdate = true
}
const jellyMaterial = () => new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `
    attribute vec4 iP;uniform float seaT;varying vec3 rel;varying float rim;
    void main(){float f=seaT*1.5+iP.x;vec3 q=position;q.xz*=1.+.16*sin(f)*step(-.05,position.y);q.x+=.12*sin(seaT+position.y*4.+iP.z)*step(position.y,-.05);
      rel=iP.xyz-cameraPosition+q*iP.w+vec3(0.,.5*sin(f*.4),0.);rim=.35+.65*smoothstep(.1,.5,length(position.xz));gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,
  fragmentShader: `varying vec3 rel;varying float rim;${atmGLSL}${murkGLSL} void main(){float d=length(rel);gl_FragColor=vec4(under(vec3(1.05,.85,1.),vec3(0.,1.,0.),rel)+vec3(.05,.03,.07),.42*rim*exp(-d*.06));}` });
const speckMaterial = () => new T.ShaderMaterial({ uniforms: { ...U, span: { value: 600 } }, transparent: true, depthWrite: false, vertexShader: `
    uniform float seaT,span;uniform vec3 diver;varying float a;
    void main(){
      vec3 rel;float size;
      if(position.x<0.){
        // Bubbles from the diver's mouth.
        float t=fract(seaT*.33-position.y);
        rel=diver+vec3(.22*sin(t*19.+position.y*40.),.4+t*5.,.22*cos(t*16.+position.y*31.))*vec3(.5+t,1.,.5+t)-cameraPosition;
        size=.02+.03*position.z+.02*t;a=.75*(1.-t)*step(fract(seaT*.11+floor(position.y*3.)*.33),.6)*step(rel.y+cameraPosition.y,-.1);
      } else {
        vec3 drift=vec3(.12*sin(seaT*.4+position.z*9.),-.05*seaT,.1*cos(seaT*.3));
        rel=(fract(position+(drift-cameraPosition)/14.)-.5)*14.;
        size=.011;a=.5*(1.-smoothstep(3.,7.,length(rel)));
      }
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      gl_PointSize=max(1.,size*span/gl_Position.w);
    }`, fragmentShader: `varying float a;${atmGLSL}${murkGLSL} void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vec3(.8,.95,.95)*lightAt(-cameraPosition.y),a*(1.-r));}` });
function specks() {
  const p = [];
  for (let i = 0; i < SPECKS; i++) i < 26 ? p.push(-1, i / 26, luck(i)) : p.push(luck(i, 1), luck(i, 2), luck(i, 3));
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3))
}
const domeMaterial = () => new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*30.,1.);}',
  fragmentShader: `varying vec3 v;${atmGLSL}${murkGLSL} void main(){
    vec3 r=normalize(v);float a=atan(r.z,r.x),down=-cameraPosition.y;
    // Shafts of light, fading as they go down.
    float ray=(.5+.5*sin(a*9.+seaT*.13))*(.5+.5*sin(a*23.-seaT*.21));
    gl_FragColor=vec4(murk(down,r.y)*(1.+.28*ray*smoothstep(-.15,.8,r.y)*exp(-down*.09)*(1.-nightK)),1.);}` });
// The way up: a bright window overhead and, round it, the mirror that the
// surface is when seen from below.
const lidMaterial = seaUniforms => new T.ShaderMaterial({ uniforms: { ...U, seaK: seaUniforms.seaK, trains: seaUniforms.trains, seaChart: seaUniforms.seaChart, ripple: seaUniforms.ripple, eyeAt: seaUniforms.eyeAt, centre: { value: new T.Vector2() } }, side: T.DoubleSide, vertexShader: `
    varying vec3 rel;varying vec4 sw;varying vec2 p;uniform vec3 eyeAt;uniform vec2 centre;
    ${chartGLSL}${swellGLSL}
    void main(){p=centre+position.xz;sw=swellAt(p,position.xz,chartAt(p));rel=position+eyeAt;rel.y+=sw.x;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,
  fragmentShader: `varying vec3 rel;varying vec4 sw;varying vec2 p;uniform sampler2D ripple;${atmGLSL}${murkGLSL}
    void main(){
      float d=length(rel);vec3 V=rel/d;
      vec4 r=texture2D(ripple,p*.11+seaT*vec2(.02,.013)),s=texture2D(ripple,p.yx*.031-seaT*vec2(.006,.009));
      vec2 slope=sw.yz+(r.xy-.5)*.5+(s.xy-.5)*.4;
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      float c=dot(V,n),open=smoothstep(.6,.76,c);
      vec3 up=normalize(vec3(V.x*1.33,max(.05,V.y*V.y),V.z*1.33)-vec3(slope.x,0.,slope.y));
      vec3 sky=skyEnv(up)*vec3(.85,1.,1.)+skyGlow*pow(max(0.,dot(up,sunTrue)),40.)*(1.-nightK)*.8;
      vec3 mirror=murk(1.,.2)*(1.05+.5*(r.b-.4));
      vec3 col=mix(mirror,sky,open*.92);
      gl_FragColor=vec4(mix(col,murk(-cameraPosition.y,V.y),1.-exp(-pow(d/(clear*1.25),1.5))),1.);
    }` });

// ---- things worth going down for ----
const count = run.fondo || (run.fondo = '');
const got = new Set(count ? count.split('.').map(Number) : []);
const loot = [];
onRun(() => { got.clear(); shown = ''; for (const id of (run.fondo ||= '').split('.')) if (id) got.add(+id) });
SITES.forEach((s, i) => (s.loot || []).forEach(l => loot.push({ id: loot.length, site: i, x: s.x + l[0] * cos(s.a) - l[1] * sin(s.a), z: s.z + l[0] * sin(s.a) + l[1] * cos(s.a), up: l[2], part: l[3], worth: l[4], text: l[5] })));
let shown = '', wrecks = new Map(), airAt = -99;
function showLoot(x, z) {
  const near = loot.filter(l => !got.has(l.id) && hypot(l.x - x, l.z - z) < 60).slice(0, 12), name = near.map(l => l.id).join() + '|' + floor(swell.t / 30);
  if (name === shown) return;
  shown = name;
  const N = q0.things * PLOTS, Q = things.geometry.attributes, G = glints.geometry.attributes.position;
  for (let k = 0; k < 12; k++) {
    const l = near[k], y = l ? seaBed(l.x, l.z) + l.up : 0;
    Q.iP.array.set(l ? [l.x, y, l.z, 1] : [0, 0, 0, 0], (N + k) * 4); Q.iC.array.set(l ? [l.id, l.part === 8 ? 1.35 : 0, l.part, .6] : [0, 0, -1, 0], (N + k) * 4);
    G.setXYZ(k, l ? l.x : 0, l ? y + .35 : 999, l ? l.z : 0)
  }
  Q.iP.needsUpdate = Q.iC.needsUpdate = G.needsUpdate = true
}
function gather(p) {
  for (const l of loot) {
    if (got.has(l.id) || hypot(l.x - p.x, l.z - p.z) > 1.7 || abs(seaBed(l.x, l.z) + l.up - (p.y + 1)) > 1.9) continue;
    if (l.part === 10) {
      // Bottles of air fill up again.
      if (swell.t - airAt < 25) continue;
      airAt = swell.t; p.breath = 1; hub.teleportNotice?.(l.text);
      continue
    }
    got.add(l.id);
    run.fondo = [...got].join('.');
    if (hub.action) hub.action.cash += l.worth;
    hub.teleportNotice?.(l.text + ' · +' + l.worth + ' €');
    hub.emit?.('loot', { x: l.x, z: l.z, worth: l.worth });
    shown = ''
  }
}
const wreckMaterial = () => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, vertexShader: `
    attribute vec3 color;varying vec3 rel,c;
    void main(){vec3 q=(modelMatrix*vec4(position,1.)).xyz;rel=mat3(modelMatrix)*position+(modelMatrix[3].xyz-cameraPosition);c=color*1.35;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`, fragmentShader: solidFragment });
let wreckSkin = null;
function raise(x, z) {
  SITES.forEach((s, i) => {
    if (!s.kind || wrecks.has(i) || hypot(s.x - x, s.z - z) > 75) return;
    const m = show(siteGeometry(s.kind), wreckSkin ||= wreckMaterial());
    m.position.set(s.x, seaBed(s.x, s.z) + (s.up || 0), s.z);
    m.rotation.set(s.pitch || 0, -s.a, s.roll || 0, 'YXZ');
    m.updateMatrix(); m.updateMatrixWorld(true);
    wrecks.set(i, m)
  })
}

// ---- building it, a piece a frame ----
function* build(seaUniforms, ring) {
  const dome = show(new T.IcosahedronGeometry(1, 2), domeMaterial(), -20);
  dome.matrixAutoUpdate = false;
  yield;
  const g = new T.BufferGeometry(), index = [];
  for (const n of ['position', 'ground', 'up']) g.setAttribute(n, new T.BufferAttribute(new Float32Array(SIDE * SIDE * 3), 3).setUsage(T.DynamicDrawUsage));
  for (let j = 0; j < SIDE - 1; j++) for (let i = 0; i < SIDE - 1; i++) { const a = j * SIDE + i, b = a + SIDE; index.push(a, b, a + 1, a + 1, b, b + 1) }
  g.setIndex(index);
  floorMesh = show(g, bedMaterial(), 5);
  bedX = Infinity;
  layBed(swell.eyeX, swell.eyeZ);
  yield;
  // The rings of the sea near the diver are the lid.
  const l = new T.BufferGeometry(); l.setAttribute('position', ring.attributes.position); l.setIndex(ring.index); l.setDrawRange(0, 96 * 3 + 96 * 6 * 53);
  lid = show(l, lidMaterial(seaUniforms), 6);
  yield;
  q0 = quota();
  plants = show(instanced(tuft(), q0.plants * PLOTS, ['iP', 'iC']), plantMaterial(), 3);
  yield;
  things = show(instanced(partsGeometry(), q0.things * PLOTS + 12, ['iP', 'iC']), thingMaterial(), 2);
  yield;
  fish = show(instanced(fishBody(), q0.fish * PLOTS, ['iP', 'iC', 'iK']), fishMaterial(), 1);
  yield;
  jellies = show(instanced(jelly(), JELLIES, ['iP']), jellyMaterial(), 8);
  jellies.geometry.attributes.iP.array.fill(-1);
  bits = new T.Points(specks(), speckMaterial());
  glints = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(36).fill(999), 3)), new T.ShaderMaterial({ uniforms: { ...U, span: bits.material.uniforms.span }, transparent: true, depthWrite: false,
    vertexShader: 'uniform float seaT,span;varying float a;void main(){vec3 rel=position-cameraPosition;float d=length(rel);a=(.45+.55*sin(seaT*3.+position.x))*(1.-smoothstep(14.,24.,d));gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);gl_PointSize=max(2.,.55*span/gl_Position.w);}',
    fragmentShader: 'varying float a;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float s=max(0.,1.-length(p))*.5+max(0.,1.-p.x*8.-p.y)+max(0.,1.-p.y*8.-p.x);gl_FragColor=vec4(1.,.9,.55,min(1.,s)*a);}' }));
  for (const m of [bits, glints]) { m.layers.set(LAYER); m.frustumCulled = false; m.renderOrder = 9; scene.add(m); made.push(m) }
  shown = '';
  yield;
  for (let k = 0; k < PLOTS; k++) { tend(swell.eyeX, swell.eyeZ); yield }
  ready = true
}
function clear() {
  for (const m of made) { scene.remove(m); m.geometry.dispose(); if (m.material !== wreckSkin) m.material.dispose() }
  wreckSkin?.dispose(); wreckSkin = null;
  made = []; plots = []; wrecks = new Map(); job = null; ready = false; floorMesh = plants = things = fish = jellies = bits = glints = lid = null
}

// ---- each frame, from sea.js, after the camera is placed ----
let mask = null, dry = 0, dressed = null;
function sink(dt, seaUniforms, ring) {
  const p = hub.flight ? null : hub.walker, wet = !!p && p.water !== null && p.water !== undefined, under = wet && camera.position.y < p.water - .08;
  if (!wet) {
    if (mask !== null) { camera.layers.mask = mask; mask = null }
    if (made.length && (dry += dt) > 20) clear();
    return false
  }
  dry = 0;
  if (!job) job = build(seaUniforms, ring);
  // Swimming on the surface builds ahead; the first dive waits for the bed.
  if (!ready) { job.next(); if (under) while (!lid) job.next() }
  if (!under) { if (mask !== null) { camera.layers.mask = mask; mask = null } return false }
  if (mask === null) { mask = camera.layers.mask; camera.layers.set(LAYER) }
  if (hub.driver && dressed !== hub.driver) { dressed = hub.driver; dressed.traverse(o => o.layers.enable(LAYER)) }
  for (const c of hub.fleet || []) if (c.kind.boat && c.model && !c.sunkLayer && hypot(c.x - p.x, c.z - p.z) < 60) { c.sunkLayer = true; c.model.traverse(o => o.layers.enable(LAYER)) }
  U.seaT.value = swell.t % 2000;
  U.diver.value.set(p.x, p.y + 1, p.z);
  U.clear.value = VIEW * (.55 + .45 * smooth(.05, .5, look(p.x, p.z).open));
  lid.material.uniforms.centre.value.set(swell.eyeX, swell.eyeZ);
  layBed(p.x, p.z);
  if (ready) {
    bits.material.uniforms.span.value = hub.renderer.domElement.height / 1.2;
    tend(p.x, p.z);
    placeJellies(p.x, p.z);
    showLoot(p.x, p.z);
    raise(p.x, p.z);
    gather(p)
  }
  return true
}
hub.sea3.loot = loot;
hub.underSea = () => mask !== null;
export { LAYER, loot, sink };
