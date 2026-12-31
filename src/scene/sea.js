import { hub, register } from '../core/hub.js';
import { PI, abs, cos, hypot, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { H, W, chartBytes, chartGLSL, look, moveSea, seaLift, swell, swellGLSL } from '../core/ocean.js';
import { surfaces } from './photography.js';
import { T, camera, grain, renderer, scene, sky } from './world.js';
import { horizon } from './panorama.js';
import { atm, atmGLSL } from './skystate.js';
import { LAYER, sink } from './seafloor.js';
import { pod } from './dolphins.js';
register({ get bayTarget() { return bayTarget }, set bayTarget(v) { bayTarget = v }, get lastBayYaw() { return lastBayYaw }, set lastBayYaw(v) { lastBayYaw = v }, get seaUniforms() { return seaUniforms }, get ocean() { return ocean }, get updateBay() { return updateBay }, set updateBay(v) { updateBay = v } });

// Draw a small reflected view of just the skyline, watercraft and port.
// The low setting uses the sky map and never allocates a reflection target.
const mirrorCamera = new T.PerspectiveCamera();
mirrorCamera.layers.set(1);
sky.layers.enable(1);
horizon.layers.enable(1);
const reflectionVP = new T.Matrix4(), reflectedDir = new T.Vector3();
const lastBayEye = new T.Vector3(Infinity,Infinity,Infinity);
let bayTarget, lastBayYaw=Infinity, lastBayAspect=0, lastBayFov=0;
const seaUniforms = {
  clouds: {value:surfaces.skyMap},grain: {value:grain},
  mirror: {value:null},mirrorVP:{value:reflectionVP},
  useMirror:{value:false},swell:{value:0},...atm
};
// Concentrate geometry near the viewer. Distant sea level needs the same
// curvature as the terrain so the water does not cover the port from a hill.
const waterGrid = new T.PlaneGeometry(2,2,56,56);
for(let i=0;i<waterGrid.attributes.position.count;i++) {
  const p=waterGrid.attributes.position;
  p.setXY(i,80000*p.getX(i)**3,80000*p.getY(i)**3)
}
// The lite preset keeps this plain sheet: no waves, no chart.
const plainSea = new T.ShaderMaterial({
  uniforms:seaUniforms,
  vertexShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform mat4 mirrorVP;
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform sampler2D clouds,grain,mirror;
    uniform bool useMirror;
    uniform float swell;
    ${atmGLSL}
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray);
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      float a=texture2D(grain,uv*vec2(.022,.003)+swell*vec2(.0003,.0012)).r-.5;
      float b=texture2D(grain,mat2(.041,.032,-.032,.041)*uv+vec2(.003,.002)*swell).r-.5;
      float c=texture2D(grain,uv*vec2(.0053,.0013)+vec2(.0001,.00052)*swell).r-.5;
      float wash=texture2D(grain,uv*.000139+vec2(.0001)*swell).r;
      vec2 wave=vec2(.62*a+.27*c+.18*b,.38*b+.17*a+.23*c);
      vec3 n=normalize(vec3(wave.x*.195,1.,wave.y*.25));
      vec3 R=reflect(V,n);
      float fresnel=pow(1.-clamp(-dot(V,n),0.,1.),4.);
      vec2 skyUV=vec2(atan(R.z,R.x)*.15915494+.5,acos(max(R.y,0.))*.63661977);
      vec3 env=skyEnv(R)*(1.-.12*wetK);
      vec3 rel=dayRel();
      vec3 blue=mix(vec3(.073,.283,.339),vec3(.195,.37,.474),smoothstep(.15,.83,wash))*rel;
      float offshore=smoothstep(200.,5900.,d);
      blue=mix(blue,vec3(.159,.321,.442)*rel,offshore);
      vec3 water=mix(blue,env*vec3(.88,.96,1.),.088+.395*fresnel);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec2 shift=vec2(wave.y*.034,wave.x*.065);
        vec3 port=texture2D(mirror,face+shift).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.36*fresnel)*(1.-.7*offshore);
        water=mix(water,port*vec3(.73,.82,.92)*rel,blend);
      }
      float glitter=pow(max(0.,dot(R,sunTrue)),310.)*step(0.,sunTrue.y);
      float moonGlint=pow(max(0.,dot(R,moonTrue)),140.)*step(0.,moonTrue.y);
      water+=skyGlow*glitter*(1.-nightK)+vec3(.55,.68,1.)*moonGlint*.7*nightK+(a*.11+b*.096+c*.072)*rel;
      vec3 haze=mix(hazeTint*vec3(.62,.74,.82),hazeTint*vec3(1.05,1.04,1.03),smoothstep(6000.,33000.,d));
      gl_FragColor=vec4(mix(water,haze,1.-exp(-d*.000112)),1.);
    }`
});
waterGrid.rotateX(-PI/2);
// ---- the sea with waves ----
// Slopes (r, g), froth (b) and slow patches (a) in one small sheet, made of
// whole waves so that it repeats without a seam. Two readings of it and one
// of the chart are all the shader takes.
function rippleSheet() {
  const n = 256, sum = new Float32Array(n * n * 4), rows = [];
  let seed = 41;
  const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (slot, count, from, to, fall) => {
    for (let i = 0; i < count; i++) {
      const r = from + (to - from) * luck(), t = luck() * PI * 2, u = Math.round(r * cos(t)), v = Math.round(r * sin(t)), f = luck() * PI * 2, a = 1 / (hypot(u, v) + 1) ** fall;
      rows.push([slot, u, v, f, a])
    }
  };
  add(0, 34, 3, 21, .35); add(2, 26, 9, 52, .25); add(3, 9, 1, 4, 0);
  for (const [slot, u, v, f, a] of rows) {
    const cx = new Float32Array(n), sx = new Float32Array(n), cy = new Float32Array(n), sy = new Float32Array(n), l = hypot(u, v) || 1;
    for (let i = 0; i < n; i++) { cx[i] = cos(2 * PI * u * i / n + f); sx[i] = sin(2 * PI * u * i / n + f); cy[i] = cos(2 * PI * v * i / n); sy[i] = sin(2 * PI * v * i / n) }
    for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) {
      const c = cx[x] * cy[y] - sx[x] * sy[y];
      if (slot) sum[k + slot] += a * c; else { sum[k] += a * c * u / l; sum[k + 1] += a * c * v / l }
    }
  }
  const bytes = new Uint8Array(n * n * 4), top = [0, 1, 2, 3].map(s => { let m = 0; for (let k = s; k < sum.length; k += 4) m = Math.max(m, abs(sum[k])); return m });
  top[0] = top[1] = Math.max(top[0], top[1]);
  // Froth gathers along the lines where the sum is nought, like lace.
  for (let k = 0; k < sum.length; k++) { const s = k & 3, v = sum[k] / top[s]; bytes[k] = 255 * (s === 2 ? (1 - Math.min(1, abs(v) * 3.2)) : .5 + .5 * v) }
  const t = new T.DataTexture(bytes, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t
}
const WAKES = 4;
const swellUniforms = { seaK: { value: new T.Vector4(.27, 0, 1, 0) }, trains: { value: Array.from({ length: 6 }, () => new T.Vector2()) }, seaChart: { value: null }, ripple: { value: null } };
Object.assign(seaUniforms, swellUniforms, {
  eyeAt: { value: new T.Vector3() },
  hullAt: { value: new T.Vector4(0, 0, 0, 1) }, hullSize: { value: new T.Vector2(1e-3, 1e-3) },
  wakeA: { value: Array.from({ length: WAKES }, () => new T.Vector4()) }, wakeB: { value: Array.from({ length: WAKES }, () => new T.Vector4()) }, wakeN: { value: 0 }
});
// Rings that widen with distance: metres apart beside the player, where the
// waves are, and out to the horizon with few triangles.
const ringGrid = (() => {
  const p = [0, 0, 0], index = [], N = 96;
  let r = .7, rings = 0;
  const band = [];
  while (r < 118000) {
    for (let i = 0; i < N; i++) { const a = (i + (rings & 1) * .5) * 2 * PI / N; p.push(r * sin(a), 0, -r * cos(a)) }
    band.push(r < 240 ? 0 : r < 900 ? 1 : 2);
    r *= r < 240 ? 1.088 : 1.33; rings++
  }
  for (let i = 0; i < N; i++) index.push(0, 1 + (i + 1) % N, 1 + i);
  for (let k = 0; k + 1 < rings; k++) for (let i = 0; i < N; i++) {
    const a = 1 + k * N + i, b = 1 + k * N + (i + 1) % N, c = a + N, d = b + N;
    k & 1 ? index.push(a, b, d, a, d, c) : index.push(a, b, c, b, d, c)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  // Near, middle and far, each with a shader that holds only what it needs.
  const to = [0, 1, 2].map(n => (N + band.filter((b, k) => k && b <= n).length * N * 2) * 3);
  to.forEach((end, n) => g.addGroup(n && to[n - 1], end - (n && to[n - 1]), n));
  return g
})();
// Bends the ripples a little, so that the sheet does not show as tiles from a hill.
const bentGLSL = `
    #define BENT(p,k) (11.*sin((p).yx*.0131+(k)*2.)+34.*sin((p).yx*vec2(.0039,.0031)+1.))`;
const waveSea = [0, 1, 2].map(band => new T.ShaderMaterial({
  defines: {BAND: band},
  uniforms: seaUniforms,
  // Seen through at the edge of a beach, yet drawn with the solid things, so
  // that glass and smoke still come after it.
  blending: band < 2 ? T.CustomBlending : T.NoBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `
    varying vec3 w;
    varying vec4 reflected,sw,shore;
    varying vec3 day,wide,warp;
    uniform mat4 mirrorVP;
    uniform vec3 eyeAt;
    ${bentGLSL}
    ${atmGLSL}${chartGLSL}${swellGLSL}
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=position+eyeAt;
      sw=vec4(0.);
      shore=chartAt(w.xz);
      if(dot(position.xz,position.xz)<68000.) sw=swellAt(w.xz,position.xz,shore);
      // What changes slowly is worked out here, once a corner: light of the
      // day, exposure of the place and the broad patches of the open sea.
      day=dayRel();
      wide=vec3(bay(w.xz),sin(w.x*.0031+1.7*sin(w.z*.0023))*sin(w.z*.0041-w.x*.0012),.5+.5*smoothstep(-.02,.3,sunTrue.y));
      // How far the ripples are bent, and how thick the haze is and its tone.
      warp=vec3(BENT(w.xz,wide.y),smoothstep(6000.,33000.,length(rel)));
      reflected.z=1.-exp(-length(rel)*.000112);
      w.y+=sw.x;
      rel.y+=sw.x-dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec3 w;
    varying vec4 reflected,sw,shore;
    varying vec3 day,wide,warp;
    ${bentGLSL}
    uniform sampler2D ripple,mirror;
    uniform bool useMirror;
    uniform vec4 seaK,hullAt,wakeA[${WAKES}],wakeB[${WAKES}];
    uniform vec2 hullSize;
    uniform int wakeN;
    ${chartGLSL}
    ${atmGLSL}
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray),t=seaK.y,rough=seaK.w;
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      #if BAND==0
      // No water inside the player's boat.
      vec2 e=uv-hullAt.xy;
      e=vec2(e.x*hullAt.w+e.y*hullAt.z,e.y*hullAt.w-e.x*hullAt.z)/hullSize;
      if(dot(e,e)<1.) discard;
      // Here the corners of the mesh stand closer than the nodes of the chart,
      // so what they read will do and the pixel saves a reading.
      vec4 c=shore;
      vec2 bent=uv+warp.xy;
      #else
      vec4 c=chartAt(uv);
      vec2 bent=uv+BENT(uv,wide.y);
      #endif
      float open=c.z*wide.x,tall=seaK.x*open;
      // Close by, ripples two metres long; past them, the same sheet laid wide.
      // The middle sheet repeats every 58 m, so it hands over early.
      bool broad=d>130.;
      vec4 r1=texture2D(ripple,broad ? mat2(.8,.6,-.6,.8)*bent*.0019+t*vec2(.0006,.0004) : uv*.071+t*vec2(.021,.013));
      // By the far band it has faded out and is not read at all.
      #if BAND==2
      vec4 r2=vec4(.5,.5,r1.b,.5);
      #else
      vec4 r2=texture2D(ripple,mat2(.6,-.8,.8,.6)*bent*.0173+t*vec2(-.0052,.0061));
      #endif
      float fine=1.-smoothstep(50.,130.,d),k1=broad ? smoothstep(130.,420.,d)*.34 : fine*.42,k2=.44-.3*smoothstep(90.,480.,d)-.14*smoothstep(400.,700.,d);
      float chop=.25+.75*smoothstep(.02,.75,tall);
      vec2 slope=sw.yz+((r1.xy-.5)*k1+(r2.xy-.5)*k2)*chop;
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 R=reflect(V,n);
      R.y=abs(R.y);
      vec3 rel=day;
      float beach=clamp(c.w*2.-1.,0.,1.);
      float patches=wide.y+(r2.a-.5)*1.4*(1.-smoothstep(300.,700.,d));
      vec3 body=mix(vec3(.2,.5,.485),vec3(.07,.285,.345),smoothstep(1.,8.,c.y));
      body=mix(body,vec3(.052,.2,.305),smoothstep(8.,45.,c.y))*(1.+.13*patches);
      // Light comes through the thin top of a wave.
      float through=max(0.,sw.x)*(.35+.65*max(0.,dot(V,sunTrue)));
      body+=vec3(.05,.2,.17)*min(1.,through*1.7);
      // Over a hand of water the sand still shows its colour.
      float thin=sw.x+.077*c.x;
      body=mix(body,vec3(.47,.6,.47),beach*(1.-smoothstep(.1,.9,thin))*.8);
      body*=rel;
      float fresnel=1.-clamp(-dot(V,n),0.,1.);
      fresnel*=fresnel;fresnel*=fresnel;
      float shine=.05+(.62-.2*rough*smoothstep(60.,600.,d))*fresnel;
      vec3 water=mix(body,skyEnv(R)*(1.-.12*wetK)*vec3(.9,.97,1.),shine);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec3 port=texture2D(mirror,face+vec2(slope.x*.1,slope.y*.16)).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.42*fresnel)*(1.-.7*smoothstep(200.,5900.,d))*(1.-.55*smoothstep(.1,.7,tall));
        water=mix(water,port*vec3(.73,.82,.92)*rel,blend);
      }
      if(sunTrue.y>0.) water+=skyGlow*pow(max(0.,dot(R,sunTrue)),mix(300.,120.,rough))*(1.-nightK);
      if(nightK>0.&&moonTrue.y>0.) water+=vec3(.55,.68,1.)*pow(max(0.,dot(R,moonTrue)),140.)*.7*nightK;
      // ---- foam ----
      float lace=mix(r2.b,r1.b,.62*fine),foam=0.;
      #if BAND==0
        if(tall>.35){
        float cap=smoothstep(.42,.95,sw.w+(r2.a-.5)*.7)*smoothstep(.35,.8,tall);
        foam=cap*smoothstep(.72-.5*cap,1.05-.5*cap,lace+.25*cap);
        }
        if(c.x<60.){
          // Breakers roll in along the beach and leave their lace behind.
          float turn=fract((c.x*.419+t*1.3-1.57+(lace-.45)*1.3)/6.2832),run=smoothstep(0.,.05,turn)*(1.-smoothstep(.05,.5,turn));
          float roll=run*smoothstep(1.,8.,c.x)*(1.-smoothstep(20.,42.,c.x))*beach*smoothstep(.05,.42,tall)*smoothstep(.2,.55,r2.a+.12);
          foam=max(foam,smoothstep(1.12-roll,1.42-roll,lace+.42*run*run));
          // The very edge, wherever the water happens to end.
          foam=max(foam,beach*(1.-smoothstep(.01,.12,thin))*smoothstep(.36,.75,lace+.12));
          // Rocks and moles that face the swell.
          float wash=(1.-beach)*(1.-smoothstep(.5,3.5+2.*sin(t*1.1+uv.x*.2+uv.y*.13),c.x))*smoothstep(.12,.6,tall);
          foam=max(foam,wash*smoothstep(.35,.8,lace+.3*wash));
        }
        foam*=1.-smoothstep(160.,235.,d);
      #else
      foam=smoothstep(235.,330.,d)*smoothstep(.82,1.,r1.b*.45+r2.b*.62)*smoothstep(.45,.9,tall)*.55*(1.-smoothstep(900.,2600.,d));
      #endif
      #if BAND<2
      for(int i=0;i<${WAKES};i++){
        if(i>=wakeN) break;
        vec4 A=wakeA[i],B=wakeB[i];
        vec2 o=uv-A.xy;
        float y=-(o.x*A.z-o.y*A.w)/B.y,x=abs(o.x*A.w+o.y*A.z)/(.5*mix(B.z,B.w,clamp(y,0.,1.)));
        if(y<0.||y>1.||x>1.) continue;
        float q=lace-.35;
        float crest=smoothstep(.6,.84,x+q*.16)*(1.-smoothstep(.88,1.,x+q*.1)),core=1.-smoothstep(.1,.5+.1*y,x+q*.25);
        float a=(crest*.75+core)*(1.-y)*(1.-y)*smoothstep(0.,.03,y)*B.x;
        foam=max(foam,min(.92,a*1.3*smoothstep(.55*y,.55*y+.4,lace+.2*B.x)));
      }
      #endif
      foam=clamp(foam,0.,1.);
      water=mix(water,vec3(.9,.945,.95)*(.84+.16*r1.b)*rel*wide.z,foam*.9);
      // A trough does not lay the bed bare.
      float alpha=1.;
      #if BAND<2
      if(c.x<55.) alpha=mix(1.,1.-exp(-max(.077*c.x,thin)*12.),smoothstep(.55,.9,c.w)*(1.-smoothstep(30.,55.,c.x)));
      alpha=max(alpha,max(foam,shine*step(0.,thin)));
      #endif
      vec3 haze=mix(hazeTint*vec3(.62,.74,.82),hazeTint*vec3(1.05,1.04,1.03),warp.z);
      gl_FragColor=vec4(mix(water,haze,reflected.z),alpha);
    }`
}));
const ocean = new T.Mesh(waterGrid, plainSea);
ocean.frustumCulled = false;
ocean.renderOrder=3;
scene.add(ocean);

let lastBayPitch = Infinity, before = 0;
// Which sheet is out: the plain one in lite, the one with waves otherwise.
function dressSea() {
  const plain = lite || swell.plain || !swellUniforms.seaChart.value && !survey();
  swell.flat = plain;
  if (ocean.material === (plain ? plainSea : waveSea)) return;
  ocean.material = plain ? plainSea : waveSea;
  ocean.geometry = plain ? waterGrid : ringGrid;
  hub.emit('sea', plain)
}
function survey() {
  const bytes = chartBytes();
  if (!bytes) return false;
  const t = new T.DataTexture(bytes, W, H);
  t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  swellUniforms.seaChart.value = t;
  swellUniforms.ripple.value = rippleSheet();
  return true
}
// Wakes are foam of the water itself. hub.wakes holds functions that say
// [x, z, heading, power, length, width at the stern, width at the end], or null.
hub.wakes = [];
function layWakes() {
  let n = 0;
  for (const wake of hub.wakes) {
    const w = n < WAKES && wake();
    if (!w || !(w[3] > .03)) continue;
    seaUniforms.wakeA.value[n].set(w[0], w[1], sin(w[2]), cos(w[2]));
    seaUniforms.wakeB.value[n++].set(w[3], Math.max(1, w[4]), w[5], w[6])
  }
  seaUniforms.wakeN.value = n;
  const c = hub.craft;
  if (c?.kind.boat) { seaUniforms.hullAt.value.set(c.x, c.z, sin(c.a), cos(c.a)); seaUniforms.hullSize.value.set(c.kind.wide * .36, c.kind.length * .4) }
  else seaUniforms.hullSize.value.set(1e-3, 1e-3)
}
hub.waveHeight = seaLift;
// Whether the sea in view keeps the frame loop awake.
hub.seaAwake = () => !lite && !swell.flat && look(swell.eyeX, swell.eyeZ).far > -220;
// The card says whether any of the water was seen, a picture or two later. A
// single drop is enough, and with no answer it counts as seen. The sheet has
// three bands, each drawn on its own and with a question of its own.
const gl = renderer.getContext();
let questions = [], sent = 0, picture = -1, askedAt = 0, counting = false, sighted = true, turn = 0;
ocean.onBeforeRender = (r, s, eye) => {
  const now = r.info.render.frame;
  if (eye !== camera || low || sent && now !== picture) return;
  const query = questions[sent] ||= gl.createQuery();
  if (!query) return;
  if (!sent) { picture = now; askedAt = performance.now() }
  gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, query);
  sent++;
  counting = true
};
ocean.onAfterRender = () => {
  if (counting) gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
  counting = false
};
const forgetQuestions = () => { questions = []; sent = 0; counting = false; sighted = true };
function inSight() {
  if (!sent) return sighted;
  // The last one asked is the last one answered.
  if (gl.getQueryParameter(questions[sent - 1], gl.QUERY_RESULT_AVAILABLE)) {
    sighted = false;
    for (let i = 0; i < sent; i++) sighted ||= !!gl.getQueryParameter(questions[i], gl.QUERY_RESULT);
    sent = 0
  } else if (performance.now() - askedAt > 1000) forgetQuestions();
  return sighted
}
hub.renderer.domElement.addEventListener('webglcontextrestored', forgetQuestions);
function updateBay(eyeX=hub.x, eyeZ=hub.z, yaw=hub.camAngle) {
  const now = performance.now(), dt = Math.min(.1, (now - before) / 1000);
  before = now;
  dressSea();
  moveSea(dt, eyeX, eyeZ);
  swellUniforms.seaK.value.set(swell.tall, swell.t % 4000, 1, swell.rough);
  for (let i = 0; i < 6; i++) swellUniforms.trains.value[i].set(swell.amp[i], swell.phase[i]);
  seaUniforms.eyeAt.value.set(eyeX - camera.position.x, -camera.position.y, eyeZ - camera.position.z);
  layWakes();
  pod(dt, LAYER);
  // Below the surface: another scene, and no reflection to keep up.
  if (sink(dt, seaUniforms, ringGrid)) return;
  ocean.position.set(eyeX,0,eyeZ);
  seaUniforms.swell.value=performance.now()*.001;
  const active=!low && eyeX>-1950 && (sin(yaw)>-.65 || eyeX>-450 || eyeZ>4850);
  seaUniforms.useMirror.value=active;
  if (!active) {
    if (low && bayTarget) {
      bayTarget.dispose();
      bayTarget=null;
      seaUniforms.mirror.value=null;
      lastBayYaw=Infinity
    }
    return
  }
  // Behind the houses there is no sea to mirror anything.
  if (!inSight()) { lastBayYaw=Infinity; return }
  const still=lastBayYaw!==Infinity;
  // The one of the last picture will do while the shadows are drawn, or every
  // other time on a card that cannot keep up.
  if (still && (hub.asides || hub.post?.lean && (turn^=1))) return;
  if (camera.position.distanceToSquared(lastBayEye)<1.17 && abs(yaw-lastBayYaw)<.022 &&
      abs(camera.rotation.x-lastBayPitch)<.022 &&
      camera.aspect===lastBayAspect && camera.fov===lastBayFov) return;
  if (!bayTarget) {
    bayTarget=new T.WebGLRenderTarget(456,248,{depthBuffer:true});
    seaUniforms.mirror.value=bayTarget.texture
  }
  lastBayEye.copy(camera.position);
  lastBayYaw=yaw;
  lastBayPitch=camera.rotation.x;
  lastBayAspect=camera.aspect;
  lastBayFov=camera.fov;
  const m=mirrorCamera;
  m.fov=camera.fov+8;
  m.aspect=camera.aspect;
  m.near=.85;
  m.far=camera.far;
  m.updateProjectionMatrix();
  m.position.copy(camera.position);
  m.position.y*=-1;
  camera.getWorldDirection(reflectedDir);
  reflectedDir.y*=-1;
  m.lookAt(reflectedDir.add(m.position));
  m.updateMatrixWorld();
  reflectionVP.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
  const target=renderer.getRenderTarget();
  renderer.setRenderTarget(bayTarget);
  hub.drawAside(m);
  renderer.setRenderTarget(target)
}


export { mirrorCamera, ocean, seaUniforms, swellUniforms, updateBay };
