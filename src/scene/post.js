import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { dress, level, levels, lite, low } from '../core/graphics.js';
import { getOption, setOption } from '../core/save.js';
import { atm, atmGLSL } from './skystate.js';

// What happens to the picture once the scene is drawn. Every material writes
// display-space colour, so one pass reaches all of them alike:
//   contact shadows from the depth buffer, at half resolution;
//   light scattered by the air towards the sun, and mist over low ground;
//   a little bloom, from a quarter of the resolution down;
//   a film-like curve, and dither against banding.
// The scene is drawn into a multisampled target of its own (the canvas has no
// samples), so smooth edges are paid for once. The lite preset only gets the curve.
const flags = new URLSearchParams(location.search);
const post = hub.post = {on: flags.get('efectos') !== '0', ao: true, air: true, bloom: true, tone: true, samples: 4, // of each level: core/graphics.js
  lean: false,                                 // Auto leaves the contact shadows out before it trims the resolution
  motion: getOption('motion') === 'on', meter: false};
dress();

const {renderer} = hub;
const triangle = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const screen = new THREE.Mesh(triangle), stage = new THREE.Scene(), eye = new THREE.Camera();
screen.frustumCulled = false;
stage.add(screen);
stage.matrixWorldAutoUpdate = false;

const pass = (uniforms, fragmentShader, defines = {}) => new THREE.ShaderMaterial({
  uniforms, defines, fragmentShader, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
});
const target = (w, h, filter) => new THREE.WebGLRenderTarget(w, h, {depthBuffer: false, minFilter: filter, magFilter: filter});
const U = {
  picture: {value: null}, depth: {value: null}, shade: {value: null}, glare: {value: null},
  lens: {value: new THREE.Vector4()},          // tan of the half angles, near, far
  size: {value: new THREE.Vector2()},          // of the shade target
  turn: {value: new THREE.Matrix3()}, eyeY: {value: 0}, airK: {value: 1}, glareK: {value: 0}, toneK: {value: 1},
  past: {value: new THREE.Matrix4()}, blurK: {value: 0}
};
const lensGLSL = `
  uniform sampler2D depth;
  uniform vec4 lens;
  float metres(float d){return lens.z*lens.w/(lens.w-d*(lens.w-lens.z));}
`;

// ---- contact shadows ----
const shadeMaterial = pass(U, `
  precision highp sampler2D;
  varying vec2 uv0;
  uniform vec2 size;
  ${lensGLSL}
  vec3 spot(vec2 p){float z=metres(texture2D(depth,p).x);return vec3((p*2.-1.)*lens.xy*z,z);}
  void main(){
    vec3 P=spot(uv0);
    // The depth goes along, packed, so that the last pass can tell edges apart.
    float far=clamp(P.z/120.,0.,1.);
    vec2 pack=fract(vec2(1.,255.)*far*.9999);
    pack.x-=pack.y/255.;
    if(P.z>85.){gl_FragColor=vec4(1.,pack,1.);return;}
    vec2 px=1./size;
    vec3 a=spot(uv0+vec2(px.x,0.))-P,b=P-spot(uv0-vec2(px.x,0.));
    vec3 c=spot(uv0+vec2(0.,px.y))-P,d=P-spot(uv0-vec2(0.,px.y));
    vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
    if(dot(n,P)>0.)n=-n;
    float reach=mix(.75,2.4,smoothstep(4.,60.,P.z));
    vec2 wide=min(vec2(reach/P.z)/(2.*lens.xy),vec2(.11,.16));
    // A noise whose every 3 x 3 patch holds all the rotations: the next pass
    // averages them.
    float spin=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),dark=0.;
    for(int i=0;i<TAPS;i++){
      float k=(float(i)+fract(spin*7.+.13))/float(TAPS)+.03,t=float(i)*2.39996+spin*6.2832;
      vec3 v=spot(uv0+vec2(cos(t),sin(t))*wide*k)-P;
      float q=dot(v,v);
      dark+=max(0.,dot(v,n)-.012-.0022*P.z)/(q+.035)*max(0.,1.-q/(reach*reach))*sqrt(k);
    }
    dark=min(1.,dark*reach*1.15/float(TAPS));
    gl_FragColor=vec4(1.-dark*(1.-smoothstep(45.,85.,P.z)),pack,1.);
  }`, {TAPS: 8});
const smooth = pass({raw: {value: null}, size: U.size}, `
  varying vec2 uv0;uniform sampler2D raw;uniform vec2 size;
  void main(){
    vec3 m=texture2D(raw,uv0).rgb;
    float z=(m.g+m.b/255.)*120.,sum=m.r,all=1.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
      if(x==0&&y==0)continue;
      vec3 s=texture2D(raw,uv0+vec2(float(x),float(y))*1.0/size).rgb;
      float w=max(0.,1.-abs((s.g+s.b/255.)*120.-z)/(.1+z*.035));
      sum+=s.r*w;all+=w;
    }
    gl_FragColor=vec4(sum/all,m.gb,1.);
  }`);

// ---- bloom ----
const step = {source: {value: null}, texel: {value: new THREE.Vector2()}, floorK: {value: .9}};
const sift = pass(step, `
  varying vec2 uv0;uniform sampler2D source;uniform vec2 texel;uniform float floorK;
  void main(){
    vec3 s=vec3(0.);
    for(int i=0;i<4;i++){
      vec3 c=texture2D(source,uv0+(vec2(float(i&1),float(i>>1))*2.-1.)*texel).rgb;
      s+=c*c*smoothstep(floorK,1.,max(c.r,max(c.g,c.b)));
    }
    gl_FragColor=vec4(sqrt(s*.25),1.);
  }`);
const shrink = pass(step, `
  varying vec2 uv0;uniform sampler2D source;uniform vec2 texel;
  vec3 at(vec2 o){vec3 c=texture2D(source,uv0+o*texel).rgb;return c*c;}
  void main(){gl_FragColor=vec4(sqrt((at(vec2(0.))*4.+at(vec2(1.))+at(vec2(-1.))+at(vec2(1.,-1.))+at(vec2(-1.,1.)))/8.),1.);}`);
const spread = pass({...step, under: {value: null}}, `
  varying vec2 uv0;uniform sampler2D source,under;uniform vec2 texel;
  vec3 at(vec2 o){vec3 c=texture2D(source,uv0+o*texel).rgb;return c*c;}
  void main(){
    vec3 s=(at(vec2(1.,0.))+at(vec2(-1.,0.))+at(vec2(0.,1.))+at(vec2(0.,-1.)))/12.+(at(vec2(.5))+at(vec2(-.5))+at(vec2(.5,-.5))+at(vec2(-.5,.5)))/6.;
    vec3 c=texture2D(under,uv0).rgb;
    gl_FragColor=vec4(sqrt(s*.6+c*c*.4),1.);
  }`);

// ---- the last pass ----
Object.assign(U, atm);
const finishGLSL = `
  precision highp sampler2D;
  varying vec2 uv0;
  uniform sampler2D picture,shade,glare;
  uniform vec2 size;
  uniform mat3 turn;
  uniform float eyeY,airK,glareK,toneK,blurK;
  uniform mat4 past;
  ${atmGLSL}${lensGLSL}
  void main(){
    vec3 c=texture2D(picture,uv0).rgb;
    #ifdef FULL
      float raw=texture2D(depth,uv0).x,z=metres(raw);
      vec3 look=vec3((uv0*2.-1.)*lens.xy,-1.);
      float d=z*length(look);
      // Blur by the way each point has moved across the picture since the last
      // frame. What is close goes along with the car and stays sharp.
      if(blurK>0.&&z>8.){
        vec4 old=past*vec4(look*z,1.);
        vec2 trail=(uv0-(old.xy/old.w*.5+.5))*blurK*smoothstep(8.,16.,z);
        trail*=min(1.,.035/(length(trail)+1e-6));
        vec3 sum=c;float all=1.;
        for(int i=0;i<5;i++){
          vec2 p=uv0+trail*((float(i)+fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25))))/5.-.5);
          float w=step(8.,metres(texture2D(depth,p).x));
          sum+=texture2D(picture,p).rgb*w;all+=w;
        }
        c=sum/all;
      }
      #ifdef SHADE
        if(z<85.){
          // The four around it, leaving out what lies at another depth.
          vec2 g=uv0*size-.5,f=fract(g),p=(floor(g)+.5)/size;
          float sum=0.,all=1e-4;
          for(int i=0;i<4;i++){
            vec2 o=vec2(float(i&1),float(i>>1));
            vec3 s=texture2D(shade,p+o/size).rgb;
            float w=(abs((s.g+s.b/255.)*120.-z)<.12+z*.03?1.:.02)*(.02+mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y));
            sum+=s.r*w;all+=w;
          }
          // Lamps and lit windows do not darken.
          float lamp=smoothstep(.55,.95,max(c.r,max(c.g,c.b)))*nightK;
          float ao=mix(sum/all,1.,lamp);
          c*=mix(vec3(ao),vec3(1.),vec3(.04,.02,0.)*(1.-ao));
        }
      #endif
      if(raw<1.&&airK>0.){
        vec3 ray=normalize(turn*look);
        float sun=max(dot(ray,sunTrue),0.),day=1.-nightK;
        float veil=1.-exp(-d*.0011);
        c=mix(c,mix(hazeTint,skyGlow,.55)*1.04,veil*(pow(sun,5.)*.34+pow(sun,32.)*.2)*day*airK);
        // Mist lies low: what the ray crosses below some forty metres.
        float fall=ray.y*d/38.,deep=exp(-max(eyeY,0.)/38.)*d*(abs(fall)>.001?(1.-exp(-fall))/fall:1.);
        c=mix(c,hazeTint*(1.-.25*nightK),(1.-exp(-max(deep,0.)*.00017))*.6*airK);
      }
      vec3 b=texture2D(glare,uv0).rgb;
      c=sqrt(c*c+b*b*glareK*(1.-.5*c));
    #endif
    if(toneK>0.){
      // A soft toe and shoulder, cool shade and warm light.
      vec3 s=c*c*(3.-2.*min(c,1.));
      vec3 t=mix(c,s,.3*(1.-.85*nightK));
      float l=dot(t,vec3(.3,.59,.11));
      t=l+(t-l)*(1.1-.22*smoothstep(.72,1.,l));
      t+=mix(vec3(-.008,.001,.012),vec3(.014,.004,-.014),smoothstep(.12,.72,l))*(1.-.5*nightK);
      vec2 q=uv0-.5;
      t*=1.03+.05*nightK-.24*dot(q,q);
      c=mix(c,t,toneK);
    }
    float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor=vec4(c+(grain-.5)/255.,1.);
  }`;
const finish = {
  plain: pass(U, finishGLSL), air: pass(U, finishGLSL, {FULL: 1}), full: pass(U, finishGLSL, {FULL: 1, SHADE: 1})
};
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
black.needsUpdate = true;

let main, half, half2, chain = [], key = '';
function dispose() {
  main?.depthTexture?.dispose();
  for (const t of [main, half, half2, ...chain]) t?.dispose();
  main = half = half2 = null; chain = []; key = ''
}
function fit(w, h, samples) {
  const now = [w, h, samples, lite].join();
  if (now === key) return;
  dispose();
  key = now;
  main = new THREE.WebGLRenderTarget(w, h, {
    samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthTexture: lite ? undefined : new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
  });
  // Marked this way three gives the materials the same colour space, and so
  // the same programs, as on the canvas; the bytes are kept as they are.
  main.isXRRenderTarget = true;
  main.texture.colorSpace = THREE.SRGBColorSpace;
  main.texture.internalFormat = 'RGBA8';
  if (lite) return;
  const n = v => Math.max(1, v | 0);
  half = target(n(w / 2), n(h / 2), THREE.NearestFilter);
  half2 = target(half.width, half.height, THREE.NearestFilter);
  chain = [4, 8, 16, 8, 4].map(k => target(n(w / k), n(h / k), THREE.LinearFilter))
}
function run(material, to) {
  screen.material = material;
  renderer.setRenderTarget(to);
  renderer.render(stage, eye)
}
const buffer = new THREE.Vector2();
// Once the samples are averaged into the picture nobody needs them. Telling the
// driver saves a phone or an Apple computer writing them all to memory.
function forget() {
  const samples = renderer.properties.get(main).__webglMultisampledFramebuffer;
  if (!samples) return;
  renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, samples);
  gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
}

// ---- GPU clock: one query for the scene and one for the effects ----
const gl = renderer.getContext(), timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
const waiting = [], cost = {scene: 0, effects: 0};
let running = null;
function clock(name) {
  if (running) { gl.endQuery(timer.TIME_ELAPSED_EXT); running = null }
  if (!name || !post.meter || !timer || waiting.length > 12) return;
  running = gl.createQuery();
  gl.beginQuery(timer.TIME_ELAPSED_EXT, running);
  waiting.push([name, running])
}
function readClock() {
  if (!timer) return;
  const torn = gl.getParameter(timer.GPU_DISJOINT_EXT);
  while (waiting.length && gl.getQueryParameter(waiting[0][1], gl.QUERY_RESULT_AVAILABLE)) {
    const [name, q] = waiting.shift(), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
    gl.deleteQuery(q);
    if (!torn) cost[name] += (ms - cost[name]) * (cost[name] ? .06 : 1)
  }
}
const label = document.getElementById('meter');
let frames = 0, since = 0;
function showMeter() {
  readClock();
  frames++;
  const now = performance.now();
  if (now - since < 500) return;
  const fps = frames * 1000 / (now - since), f = v => v.toFixed(1).replace('.', ',');
  frames = 0; since = now;
  label.textContent = `${Math.round(fps)} fps · ` + (timer ? `GPU ${f(cost.scene + cost.effects)} ms (ciudad ${f(cost.scene)}, efectos ${f(cost.effects)})` : 'este navegador no da el tiempo de la GPU') +
    ` · ${buffer.x} × ${buffer.y} · ${{Lite: 'ligero', Low: 'medio', High: 'alto'}[levels[level].name]}${post.lean ? ' sin sombras de contacto' : ''}`
}
const toggle = (id, get, set) => {
  const button = document.getElementById(id), show = () => button.setAttribute('aria-pressed', String(get()));
  button.onclick = () => { set(!get()); show(); hub.invalidate?.() };
  show()
};
toggle('motionBlur', () => post.motion, v => { post.motion = v; setOption('motion', v ? 'on' : 'off') });
toggle('meterOn', () => post.meter, v => { post.meter = v; label.hidden = !v; cost.scene = cost.effects = 0 });
const back = new THREE.Matrix4(), seen = new THREE.Vector3();
let lastDraw = 0;

// Draws the scene and finishes the picture. `inside` is for closed rooms.
function draw(scene, camera, inside = false) {
  if (!post.on) { renderer.setRenderTarget(null); renderer.render(scene, camera); return }
  renderer.getDrawingBufferSize(buffer);
  fit(buffer.x, buffer.y, post.samples);
  const auto = renderer.autoClear;
  if (post.meter) clock('scene');
  renderer.setRenderTarget(main);
  renderer.render(scene, camera);
  forget();
  if (post.meter) clock('effects');
  renderer.autoClear = false;
  U.picture.value = main.texture;
  U.toneK.value = post.tone ? inside ? .6 : 1 : 0;
  if (lite) run(finish.plain, null);
  else {
    const t = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
    U.depth.value = main.depthTexture;
    U.lens.value.set(t * camera.aspect, t, camera.near, camera.far);
    U.turn.value.setFromMatrix4(camera.matrixWorld);
    U.eyeY.value = camera.position.y;
    U.airK.value = post.air && !inside ? 1 : 0;
    U.glare.value = black;
    // The last camera, as seen from this one. A cut or a teleport does not blur.
    const now = performance.now(), dt = now - lastDraw;
    lastDraw = now;
    U.blurK.value = post.motion && !low && !inside && dt < 90 && seen.distanceToSquared(camera.position) < 36 ? Math.min(1, 14 / dt) : 0;
    U.past.value.multiplyMatrices(back, camera.matrixWorld);
    back.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    seen.copy(camera.position);
    const ao = post.ao && !post.lean;
    if (ao) {
      const taps = low ? 5 : 8;
      if (shadeMaterial.defines.TAPS !== taps) { shadeMaterial.defines.TAPS = taps; shadeMaterial.needsUpdate = true }
      U.size.value.set(half.width, half.height);
      run(shadeMaterial, half);
      smooth.uniforms.raw.value = half.texture;
      run(smooth, half2);
      U.shade.value = half2.texture
    }
    if (post.bloom) {
      const night = atm.nightK.value, go = (material, from, to, k) => { material.uniforms.source.value = from.texture; material.uniforms.texel.value.set(k / from.width, k / from.height); run(material, to) };
      step.floorK.value = .955 - .27 * Math.max(night, atm.lampK.value);
      U.glareK.value = .22 + .5 * Math.max(night, atm.lampK.value);
      go(sift, main, chain[0], 1);
      go(shrink, chain[0], chain[1], 1);
      go(shrink, chain[1], chain[2], 1);
      spread.uniforms.under.value = chain[1].texture; go(spread, chain[2], chain[3], 1);
      spread.uniforms.under.value = chain[0].texture; go(spread, chain[3], chain[4], 1);
      U.glare.value = chain[4].texture
    }
    run(ao ? finish.full : finish.air, null)
  }
  renderer.setRenderTarget(null);
  renderer.autoClear = auto;
  if (running) clock();
  if (post.meter) showMeter()
}
Object.assign(post, {draw, dispose});

export { draw, dispose };
