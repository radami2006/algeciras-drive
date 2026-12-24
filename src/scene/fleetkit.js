import { hub } from '../core/hub.js';
import { low, lite } from '../core/graphics.js';
import { T, camera, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';

// Draws the ships and aircraft that come and go. Each model is one instanced
// mesh near and another far, and only what the camera can see is sent to it:
// a fleet out of sight costs a few comparisons a frame. Lamps are one cloud of
// points, wakes and shadows one instanced quad each.

// ------------------------------------------------------------------ names --
// Invented companies, one row of the sheet each.
const NAMES = ['LÍNEAS VELAMAR', 'TRASALBORÁN', 'NAVIERA PONIENTE', 'KORDEMAR', 'LUNAVANTE', 'BRUMASUR', 'OLEOTARAJE', 'REMOLQUES ORZA',
  'PRÁCTICOS', 'NUEVA CARMELA', 'MAR DE LEVA', 'Calima', 'aeroalba', 'VIENTO SUR', 'Rifair', 'Tres Mares'];
const rowOf = name => NAMES.indexOf(name);
const sheet = (() => {
  const c = document.createElement('canvas'), w = low ? 256 : 512, h = w / 8;
  c.width = w; c.height = h * NAMES.length;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  NAMES.forEach((n, i) => {
    g.font = `${i > 10 ? 'italic 700' : '800'} ${h * .78}px Verdana, "DejaVu Sans", sans-serif`;
    g.fillText(n, w / 2, h * (i + .53), w * .97)
  });
  const t = new T.CanvasTexture(c);
  t.flipY = false;
  t.anisotropy = low ? 1 : 4;
  return t
})();

// ------------------------------------------------------------------ paint --
const curve = 'rel.y-=dot(rel.xz,rel.xz)/14300000.;';
const paintwork = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { ...atm, names: { value: sheet } },
  vertexShader: `
    attribute vec4 tone,coatA,coatB;
    varying vec4 c;
    varying vec3 n,rel,loc;
    varying vec2 vuv;
    varying float row;
    void main(){
      c=tone; vuv=uv; loc=position; row=coatA.w;
      if(abs(tone.w-1.)<.1 || abs(tone.w-7.)<.1) c.rgb*=coatA.rgb;
      else if(abs(tone.w-2.)<.1) c.rgb*=coatB.rgb;
      vec4 p=vec4(position,1.);
      // Wheels up.
      if(abs(tone.w-10.)<.1 && coatB.w<.5) p.xyz=vec3(0.,3.,0.);
      rel=(instanceMatrix*p).xyz-cameraPosition;
      n=mat3(instanceMatrix)*normal;
      vec3 q=rel;
      q.y-=dot(q.xz,q.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);
    }`,
  fragmentShader: `
    varying vec4 c;
    varying vec3 n,rel,loc;
    varying vec2 vuv;
    varying float row;
    uniform sampler2D names;
    ${atmGLSL}
    float pick3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);}
    void main(){
      float m=floor(c.w+.5), d=length(rel), gloss=.1, glow=0.;
      vec3 V=rel/d, N=normalize(n), base=c.rgb;
      if(dot(N,V)>0.) N=-N;
      if(m==3.){
        // Panes of 1.7 m; far away they melt into one tone.
        float u=vuv.x/1.7, w=clamp(fwidth(u)*1.6,0.,1.), pane=mix(step(.16,fract(u)),.84,w);
        base=mix(base*.92,vec3(.016,.026,.034),pane);
        glow=pane*mix(step(.5,pick3(vec3(floor(u),floor(loc.y*.33),sign(loc.x)))),.5,w);
        gloss=pane*.55;
      }
      if(m==4.) gloss=.6;
      if(m==5.){
        float top=step(2.5,vuv.x), end=step(1.5,vuv.x)-top;
        vec3 cell=vec3(vuv.x<1.5 ? vuv.x*17.+50. : floor(loc.x/2.5+50.),top>.5 ? 40. : floor((loc.y-13.5)/2.6),vuv.y);
        float h=pick3(cell);
        base=h<.2 ? vec3(.3,.055,.03) : h<.38 ? vec3(.03,.11,.19) : h<.52 ? vec3(.05,.2,.16) : h<.66 ? vec3(.5,.47,.4) : h<.8 ? vec3(.42,.14,.03) : h<.9 ? vec3(.13,.15,.17) : vec3(.45,.28,.05);
        float near=1.-smoothstep(120.,420.,d), y=fract((loc.y-13.5)/2.6), x=fract(loc.x/2.5);
        float seam=max(step(y,.05)*(1.-top),(end+top)*step(x,.05));
        base*=1.-.6*seam*(1.-smoothstep(300.,900.,d));
        base*=1.+.2*near*(1.-end)*sin((top>.5 ? loc.x : loc.z)*(top>.5 ? 0. : 22.));
        base*=.8+.35*pick3(cell+3.);
        gloss=0.;
      }
      if(m==6. || m==7.){
        if(texture2D(names,vec2(vuv.x,(row+clamp(vuv.y,.02,.98))/${NAMES.length}.)).r<.45) discard;
      }
      if(m==8.){
        vec2 q=vec2(fract(vuv.x/2.4)-.5,(vuv.y-.4)/2.4);
        if(length(q)>.13 || d>500.) discard;
        base=vec3(.02,.03,.04); glow=step(.5,pick3(vec3(floor(vuv.x/2.4),2.,sign(loc.x))));
      }
      if(m==11.){
        float u=vuv.x/.53, w=clamp(fwidth(u)*1.5,0.,1.);
        if(w<.6 && fract(u)<.42) discard;
        base=mix(vec3(.02,.028,.036),vec3(.35),w*.6); glow=.8*(1.-w*.5); gloss=.4;
      }
      vec3 light=skyAmbient*1.55+sunTint*max(0.,dot(N,sunVec))*.42;
      light*=.86+.14*N.y;
      light+=vec3(.24,.18,.11)*lampK*(.55+.45*N.y);
      vec3 rgb=sqrt(base*light);
      vec3 R=reflect(V,N);
      R.y=abs(R.y);
      rgb=mix(rgb,skyEnv(R),gloss*pow(1.-max(0.,-dot(V,N)),3.)+gloss*.12);
      float lamp=m==9. ? lampK : glow*lampK*.9;
      rgb=mix(rgb,m==9. ? c.rgb : vec3(1.,.83,.52),lamp);
      gl_FragColor=vec4(mix(rgb,hazeTint*vec3(1.01,1.02,1.03),1.-exp(-d*.000193)),1.);
    }`
});

// ----------------------------------------------------------------- squads --
const frustum = new T.Frustum(), view = new T.Matrix4(), ball = new T.Sphere(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3();
const eye = new T.Vector3();
let reach = 1;
// Once a frame, before anything asks what is in sight.
function look() {
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  eye.copy(camera.position);
  reach = lite ? .45 : low ? .7 : 1
}
const away = (x, z) => Math.hypot(x - eye.x, z - eye.z);
// Within range and in front of the camera, with a margin for its next turn.
function seen(x, y, z, r, far) {
  if (away(x, z) > far * reach) return false;
  ball.center.set(x, y, z); ball.radius = r * 1.15 + 6;
  return frustum.intersectsSphere(ball)
}
const colours = new Map(), rgb = new T.Color();
const colour = hex => { if (!colours.has(hex)) { rgb.set(hex); colours.set(hex, [rgb.r, rgb.g, rgb.b]) } return colours.get(hex) };
// crafts: up to max of one model. Each has x, y, z, a (heading), pitch, roll,
// scale, coat [first colour, second colour, row of its name] and wheels.
class Squad {
  constructor(build, max, { near = 650, far = 9000, radius }) {
    this.build = build; this.max = max; this.near = lite ? 0 : low ? near * .5 : near; this.far = far; this.radius = radius; this.sets = [null, null]
  }
  // Models are drawn up the first time one comes into sight.
  set(fine) {
    if (this.sets[fine]) return this.sets[fine];
    const a = this.build(!!fine).arrays(), g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(a.position, 3));
    g.setAttribute('normal', new T.BufferAttribute(a.normal, 3));
    g.setAttribute('tone', new T.BufferAttribute(a.tone, 4));
    g.setAttribute('uv', new T.BufferAttribute(a.uv, 2));
    const A = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(this.max * 4), 4);
    g.setAttribute('coatA', A); g.setAttribute('coatB', B);
    const m = new T.InstancedMesh(g, paintwork, this.max);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.frustumCulled = false; m.count = 0; m.visible = false;
    m.layers.enable(1);
    scene.add(m);
    return this.sets[fine] = { m, A, B, who: '' }
  }
  draw(crafts) {
    const lists = [[], []];
    for (const c of crafts) {
      if (c.hidden || !seen(c.x, c.y + this.radius * .2, c.z, this.radius * (c.scale || 1), this.far)) continue;
      const fine = away(c.x, c.z) < this.near * (c.scale || 1) + this.radius ? 1 : 0;
      if (lists[fine].length < this.max) lists[fine].push(c)
    }
    for (const fine of [0, 1]) {
      const list = lists[fine], held = this.sets[fine];
      if (!list.length) { if (held) held.m.visible = false; continue }
      const s = this.set(fine);
      s.m.visible = true; s.m.count = list.length;
      list.forEach((c, i) => {
        const k = c.scale || 1;
        s.m.setMatrixAt(i, M.compose(at.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.pitch || 0, -c.a, c.roll || 0)), size.set(k, k, k)));
      });
      s.m.instanceMatrix.needsUpdate = true;
      const who = list.map(c => c.id + (c.wheels ? '+' : '-')).join();
      if (who === s.who) continue;
      s.who = who;
      list.forEach((c, i) => { s.A.setXYZW(i, ...colour(c.coat[0]), c.coat[2]); s.B.setXYZW(i, ...colour(c.coat[1]), c.wheels ? 1 : 0) });
      s.A.needsUpdate = s.B.needsUpdate = true
    }
    return lists[0].length + lists[1].length
  }
}

// One craft of a squad on its own, hung from whatever moves it: the one the
// player flies. It shares the geometry; its matrix follows the scene graph.
function single(squad, coat) {
  const from = squad.set(1).m.geometry, g = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'tone', 'uv']) g.setAttribute(k, from.attributes[k]);
  const A = new T.InstancedBufferAttribute(new Float32Array(4), 4), B = new T.InstancedBufferAttribute(new Float32Array(4), 4);
  A.setXYZW(0, ...colour(coat[0]), coat[2]); B.setXYZW(0, ...colour(coat[1]), 1);
  g.setAttribute('coatA', A); g.setAttribute('coatB', B);
  const m = new T.InstancedMesh(g, paintwork, 1);
  m.frustumCulled = false; m.layers.enable(1);
  m.updateMatrixWorld = function (force) {
    T.Object3D.prototype.updateMatrixWorld.call(this, force);
    this.instanceMatrix.array.set(this.matrixWorld.elements); this.instanceMatrix.needsUpdate = true
  };
  m.userData.wheels = down => { if (B.getW(0) !== +down) { B.setW(0, +down); B.needsUpdate = true } };
  return m
}

// ------------------------------------------------------------------ lamps --
// Every light of what is in sight, written anew each frame. size in metres of
// glow; day: it also shows in daylight (signals and landing lights).
const ROOM = 512, spots = new Float32Array(ROOM * 3), hues = new Float32Array(ROOM * 4);
const cloud = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  uniforms: { ...atm, span: { value: 700 } },
  vertexShader: `
    attribute vec4 hue;
    uniform float span;
    varying vec3 tint;
    void main(){
      vec3 rel=position-cameraPosition;
      ${curve}
      vec3 v=mat3(viewMatrix)*rel;
      float d=length(v);
      v*=1.-min(.8,d*.2)/d;
      tint=hue.rgb*exp(-d*.00016);
      gl_PointSize=clamp(span*hue.w/d,span*.0058,span*.13);
      gl_Position=projectionMatrix*vec4(v,1.);
    }`,
  fragmentShader: `
    varying vec3 tint;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(tint*(1.-smoothstep(.1,.45,r)+pow(max(0.,1.-r),2.4)*.5),1.);
    }`
}));
cloud.geometry.setAttribute('position', new T.BufferAttribute(spots, 3).setUsage(T.DynamicDrawUsage));
cloud.geometry.setAttribute('hue', new T.BufferAttribute(hues, 4).setUsage(T.DynamicDrawUsage));
cloud.frustumCulled = false; cloud.visible = false; cloud.renderOrder = 7;
scene.add(cloud);
let lit = 0;
function lamp(x, y, z, hex, glow = 2.4, power = 1, day = false) {
  const k = power * (day ? 1 : atm.lampK.value);
  if (k < .02 || lit >= ROOM) return;
  const c = colour(hex);
  spots[lit * 3] = x; spots[lit * 3 + 1] = y; spots[lit * 3 + 2] = z;
  hues[lit * 4] = c[0] * k; hues[lit * 4 + 1] = c[1] * k; hues[lit * 4 + 2] = c[2] * k; hues[lit * 4 + 3] = glow;
  lit++
}

// ------------------------------------------------------- wakes and shadows --
const noise = `
  float speck(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float foamy(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.,1.)),f.x),f.y);}`;
class Quads {
  constructor(max, vertex, fragment, order) {
    const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, .5);
    g.index = p.index; g.setAttribute('position', p.attributes.position);
    this.where = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    this.shape = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('where', this.where); g.setAttribute('shape', this.shape);
    this.mesh = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...atm, time: { value: 0 } },
      vertexShader: `
        attribute vec4 where,shape;
        varying vec2 q; varying vec3 w; varying vec4 s;
        void main(){
          s=shape;
          vec3 p=position; q=vec2(p.x*2.,p.z);
          ${vertex}
          float u=cos(where.w),v=sin(where.w);
          w=vec3(where.x+p.x*u-p.z*v,where.y,where.z+p.x*v+p.z*u);
          vec3 rel=w-cameraPosition;
          ${curve}
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
        }`,
      fragmentShader: `
        varying vec2 q; varying vec3 w; varying vec4 s;
        uniform float time;
        ${atmGLSL}${noise}
        void main(){${fragment}}`
    }));
    this.max = max; this.n = 0;
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = order;
    scene.add(this.mesh)
  }
  add(x, y, z, a, p, q, r, s) {
    if (this.n >= this.max) return;
    this.where.setXYZW(this.n, x, y, z, a); this.shape.setXYZW(this.n++, p, q, r, s)
  }
  flush(time) {
    this.mesh.visible = this.n > 0;
    if (this.n) { this.mesh.geometry.instanceCount = this.n; this.where.needsUpdate = this.shape.needsUpdate = true; this.mesh.material.uniforms.time.value = time % 100 }
    this.n = 0
  }
}
// shape: width at the stern, width at the end, length, strength.
const wakes = new Quads(24, 'p.x*=mix(shape.x,shape.y,q.y); p.z*=shape.z;', `
  float grain=mix(1.5,.4,smoothstep(3.,20.,s.x));
  vec2 p=w.xz*grain;
  float n=foamy(p+time*.15)*.5+foamy(p*2.3-time*.1)*.3+foamy(p*5.1)*.2;
  float side=abs(q.x), fade=(1.-q.y)*(1.-q.y), start=smoothstep(0.,.03,q.y);
  float crest=smoothstep(.62,.86,side+(n-.5)*.14)*(1.-smoothstep(.88,1.,side+(n-.5)*.1));
  float core=1.-smoothstep(.1,.5+.1*q.y,side+(n-.5)*.22);
  float a=(crest*.75+core*.8)*fade*start*s.w;
  a*=smoothstep(.62*q.y+.08,.62*q.y+.42,n+.18*s.w);
  gl_FragColor=vec4(vec3(.88,.94,.95)*dayRel(),min(.9,a*1.25));`, 4);
// Shade under an aircraft: fuselage and wings. shape: span, length, strength.
const shades = new Quads(24, 'p.x*=shape.x; p.z=(p.z-.5)*shape.y;', `
  float y=q.y*2.-1., x=abs(q.x);
  float hull=(1.-smoothstep(.05,.2,x))*(1.-smoothstep(.72,1.,abs(y)));
  float sweep=y-x*.42+.02;
  float wing=(1.-smoothstep(.75,1.,x))*(1.-smoothstep(.06,.26,abs(sweep)));
  float tail=(1.-smoothstep(.3,.42,x))*(1.-smoothstep(.03,.14,abs(y-.84)));
  gl_FragColor=vec4(0.,0.,0.,max(max(hull,wing*.8),tail*.6)*s.z*(1.-.5*nightK));`, 2);

// All of it on its way to the screen, after the last ship and aircraft.
function finish(time) {
  cloud.visible = lit > 0;
  if (lit) {
    cloud.geometry.setDrawRange(0, lit);
    cloud.geometry.attributes.position.needsUpdate = cloud.geometry.attributes.hue.needsUpdate = true;
    cloud.material.uniforms.span.value = hub.renderer.domElement.height
  }
  lit = 0;
  wakes.flush(time); shades.flush(time)
}

export { NAMES, Squad, away, eye, finish, lamp, look, rowOf, seen, shades, single, wakes };
