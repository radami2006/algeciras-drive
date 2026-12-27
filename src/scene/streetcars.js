import * as THREE from 'three';
import { lightGLSL, sunUniforms } from './daylight.js';
import { buildCar } from './carbodies.js';
import { board } from './crew.js';
import { hub } from '../core/hub.js';
import { paintLivery, liveryGLSL } from './liveries.js';
import { streetKinds, pickKind } from '../vehicle/kinds.js';
import './heavies.js';
import { INTERIORS } from '../vehicle/interiors.js';

// Street cars: one InstancedMesh per kind of vehicle/kinds.js, built by
// carbodies.js, for the parked and the moving ones. The player's own car is
// the same geometry on its own (its skin), with a body that leans.
//
// drive, per car: wheel angle, steering angle, brake (1) or reverse (-1),
// and packed in the last one: how strong its lights are (0-1), plus 2 for the
// left indicator, 4 for the right, 8 and 16 for each half of the blue lights,
// and 32 times a number of its own, for the plate.
const packed = (lamp, bits, id) => Math.min(1, lamp) + bits * 2 + id * 32;
const VERTEX = instanced => `
      attribute vec3 tint,axle;
      attribute float paint;
      ${instanced ? 'attribute vec4 drive;' : 'uniform vec4 drive; uniform vec3 paintColour,sway; uniform float plain;'}
      uniform float track;
      varying vec3 vN,vPaint,vWorld,vTint;
      varying float vFlag;
      varying vec4 vDrive;
      varying vec3 vBody,vFace;
      vec3 turnX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
      vec3 turnY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
      vec3 turnZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
      void main(){
        vTint=tint; vFlag=paint; vDrive=drive; vBody=position; vFace=normal;
        vec3 p=position, n=normal;
        if(axle.z>.5){
          vec3 hub=vec3(sign(p.x)*track,axle.x,axle.y);
          p=turnX(p-hub,drive.x); n=turnX(n,drive.x);
          if(axle.z<1.5){p=turnY(p,drive.y); n=turnY(n,drive.y);}
          p+=hub;
        }
        ${instanced ? '' : 'if(plain<.5&&paint>8.5) p=vec3(0.,.6,0.);'}
        ${instanced ? `
        vPaint=instanceColor;
        mat4 model=modelMatrix*instanceMatrix;` : `
        else {
          vec3 c=vec3(0.,.38,0.);
          p=turnX(turnZ(p-c,sway.x),sway.y)+c; p.y+=sway.z;
          n=turnX(turnZ(n,sway.x),sway.y);
        }
        vPaint=paintColour;
        mat4 model=modelMatrix;`}
        vN=mat3(model)*n;
        vec4 world=model*vec4(p,1.);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`;
const SKY = `
      varying vec3 vN,vPaint,vWorld,vTint;
      varying float vFlag;
      varying vec4 vDrive;
      varying vec3 vBody,vFace;
      uniform float flash;
      uniform vec3 lining;
      // Is one of the packed switches on? (1 2 indicators, 4 8 blue lights)
      float packedW(){return vDrive.w+flash+.03;}
      bool switched(float bit){return mod(floor(packedW()/(bit*2.)),2.)>.5;}
      float lampOn(){return max(0.,mod(packedW(),2.)-.03);}
      bool same(vec3 a,vec3 b){return dot(abs(a-b),vec3(1.))<.02;}
      bool is(float k){return abs(vFlag-k)<.3;}
      // The sky a polished surface shows, darkening towards the ground.
      vec3 mirrored(vec3 R){return mix(skyAmbient*.32,mix(skyAmbient*2.1,skyAmbient*1.25,smoothstep(.1,.8,R.y)),smoothstep(-.12,.1,R.y));}
      float haze(){return smoothstep(72.,eco?286.:514.,length(cameraPosition-vWorld));}`;
// Plates by where the car is: Spanish, Gibraltar's yellow rear one, and the
// Moroccan one without the blue strip. The number is only drawn up close.
const PLATES = `
      uniform sampler2D glyphs;
      float pick(float n){return fract(sin(n)*4375.85);}
      vec3 plate(vec3 t){
        bool strip=same(t,vec3(.011,.0497,.3278)), ink=same(t,vec3(.0908,.0976,.107));
        if(!strip&&!ink&&!same(t,vec3(.8148,.8148,.7605))) return t;
        bool south=vWorld.z>10200., rock=vWorld.x>6900.&&vWorld.z<-2760.;
        vec3 field=rock&&vFace.z>.5?vec3(.82,.6,.02):vec3(.8,.8,.76);
        if(!ink) return strip&&!south&&!rock?t:field;
        if(length(cameraPosition-vWorld)>26.) return mix(field,t,.55);
        float x=(sign(vFace.z)*vBody.x+.2)/.42*8., i=floor(x), id=floor(packedW()/32.)+plateSeed;
        if(i<0.||i>7.||i==4.) return field;
        float r=pick(id*3.17+i*7.31), g=south?(i<5.?floor(r*10.):i<6.?10.+floor(r*20.):floor(r*10.)):rock?(i<1.?29.:floor(r*10.)):(i<4.?floor(r*10.):10.+floor(r*20.));
        float y=fract(plateUp(vBody.y));
        vec4 q=texture2D(glyphs,vec2((g+clamp(fract(x),.04,.96))/30.,y));
        return mix(field,vec3(.02),q.r);
      }`;
const BODY = kind => lightGLSL + SKY + `
      uniform float plateSeed;
      uniform vec2 plateRow;
      // Height across the figures, on the front or the rear plate.
      float plateUp(float y){return clamp((y-(vFace.z<0.?plateRow.x:plateRow.y))/.04,.02,.98);}` + PLATES + (kind.band ? liveryGLSL(kind) : '') + `
      void main(){
        // The panels are seen from both sides: from within they show their lining.
        bool back=!gl_FrontFacing;
        vec3 V=normalize(cameraPosition-vWorld), N=normalize(vN)*(back?-1.:1.);
        float inside=back||vFlag>7.5?1.:0.;
        // A negative paint colour marks a burnt-out wreck (scene/wrecks.js).
        float burnt=step(vPaint.r,-.5), painted=is(1.)?1.:0.;
        vec3 t=mix(vTint,vPaint*vTint,painted*(1.-burnt));
        if(is(0.)) t=plate(t);
        bool amber=same(vTint,vec3(.6445,.1878,.006))${kind.shape?.modern ? `||(is(2.)||is(3.))&&abs(vBody.x)>${(kind.wide * .38).toFixed(3)}` : ''};
        ${kind.band ? 'if(is(6.)){t=livery(vBody,normalize(vFace));painted=1.;}' : ''}
        if(back&&painted>.5){t=lining;painted=0.;}
        t=mix(t,vec3(.05,.045,.04)+min(t,vec3(1.))*.05,burnt);
        float lit=1.-shelter(vWorld,N);
        // Within, light comes from every window and bounces about.
        vec3 ambient=skyFill(normalize(mix(N,vec3(0.,1.,0.),.55*inside)))*.79;
        vec3 sun=sunTint*.82*sunFacing(N)*lit;
        sun+=lampLight(vWorld)*1.5+headLight(vWorld)*(.25+.75*max(0.,dot(N,vec3(-carHeading.x,0.,carHeading.y))));
        // Under the roof there is little sun and part of the sky.
        ambient*=1.+.12*inside; sun*=1.-.75*inside;
        vec3 c=t*(ambient+sun);
        // Lacquer: the sky at grazing angles and a soft highlight of the sun.
        vec3 R=reflect(-V,N);
        float gloss=(1.-burnt)*(1.-.94*inside)*(painted>.5||t.r+t.g+t.b>1.8?1.:.25), f=pow(1.-max(0.,dot(N,V)),4.);
        c+=mirrored(R)*(.05+.42*f)*gloss+sunTint*pow(max(0.,dot(R,sunVector)),42.)*.55*lit*gloss;
        // Lamps.
        float up=back?0.:1.-burnt, on=lampOn()*up, brake=max(0.,vDrive.z)*up, astern=max(0.,-vDrive.z)*up;
        if(is(2.)) c+=vec3(1.,.92,.74)*on*1.15;
        if(is(3.)) c+=vec3(.55,.02,.012)*on*.8+vec3(1.,.05,.03)*brake*1.1;
        if(is(7.)) c+=vec3(.05,1.,.25)*on*.6;
        if(amber&&up>.5&&switched(vBody.x<0.?1.:2.)) c=vec3(1.5,.5,.03);
        if(is(5.)&&burnt<.5&&switched(vBody.x<0.?4.:8.)) c=vec3(.25,.6,3.2);
        if(is(4.)) c+=vec3(1.,.97,.9)*astern*.9;
        gl_FragColor=vec4(mix(c,pow(hazeTint,vec3(2.2)),haze()),1.);
        #include <colorspace_fragment>
      }`;
const GLASS = lightGLSL + SKY + `
      void main(){
        vec3 V=normalize(cameraPosition-vWorld), N=normalize(vN), R=reflect(-V,N);
        float f=pow(1.-abs(dot(N,V)),3.), burnt=step(vPaint.r,-.5);
        vec3 c=vTint*(skyAmbient+sunTint*.25)+mirrored(R)*(.1+.8*f)+sunTint*pow(max(0.,dot(R,sunVector)),90.)*1.4;
        c=mix(c,vec3(.01),burnt);
        gl_FragColor=vec4(mix(c,pow(hazeTint,vec3(2.2)),haze()),mix(.36+.5*f,.93,burnt));
        #include <colorspace_fragment>
      }`;
// Figures and consonants for the plates.
let glyphs;
function glyphSheet() {
  if (glyphs) return glyphs;
  const c = document.createElement('canvas'), list = '0123456789BCDFGHJKLMNPRSTVWXYZ';
  c.width = 30 * 16; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 30; i++) { g.save(); g.translate(i * 16 + 8, 17.5); g.scale(.62, 1); g.fillText(list[i], 0, 0); g.restore() }
  return glyphs = new THREE.CanvasTexture(c)
}
const uniforms = more => ({...sunUniforms, ...more});
// Where the figures of the front and rear plates start (carbodies.js).
const plateRow = S => { if (!S) return new THREE.Vector2(-9, -9); const at = (h, k) => S.y0 + (h - S.y0) * k + .03; return new THREE.Vector2(...S.plates || [at(S.nose, .36), at(S.tail, S.box || S.bed ? .24 : .58)]) };
function materials(kind, instanced) {
  if (kind.band) kind.liveryMap ??= paintLivery(kind);
  const u = uniforms({lining: {value: new THREE.Color(INTERIORS[kind.name]?.lining ?? 0x77787a)}, liveryMap: {value: kind.liveryMap || null}, track: {value: Math.abs(kind.body.wheels[0][0])},
    flash: {value: 0}, plateSeed: {value: instanced ? 0 : Math.floor(Math.random() * 250)}, glyphs: {value: glyphSheet()}, plateRow: {value: plateRow(kind.shape)}, ...(instanced ? {} : {
    paintColour: {value: new THREE.Color(1, 1, 1)}, plain: {value: 1}, drive: {value: new THREE.Vector4()}, sway: {value: new THREE.Vector3()}})});
  const make = (fragmentShader, more) => new THREE.ShaderMaterial({uniforms: u, vertexShader: VERTEX(instanced), fragmentShader, ...more});
  return [make(BODY(kind), {side: kind.shape && !kind.helmet ? THREE.DoubleSide : THREE.FrontSide}), make(GLASS, {transparent: true, depthWrite: false})]
}

// One car on its own: the player's, or a police unit. userData.drive and
// userData.sway feed the shader; crew is whoever sits inside.
function makeSkin(kind, crew) {
  const group = new THREE.Group(), mats = materials(kind, false), u = mats[0].uniforms;
  const mesh = new THREE.Mesh(kind.body.geometry, mats);
  group.add(mesh);
  group.userData.wheels = [];
  group.userData.paint = u.paintColour.value;
  group.userData.drive = u.drive.value;
  group.userData.sway = u.sway.value;
  group.userData.flash = u.flash;
  // 0 leaves out what vehicle/cabins.js draws in full for the player's own.
  group.userData.plain = u.plain;
  group.userData.body = mesh;
  if (crew) {
    const people = board(crew, kind.body.seats, kind.body.grip, !!kind.helmet);
    people.rotation.order = 'ZXY';
    group.add(people);
    group.userData.crew = people
  }
  return group
}

function batchOf(scene, kind, shape, mats, own) {
  const geometry = shape.clone();
  const drive = new THREE.InstancedBufferAttribute(new Float32Array(own * 4), 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('drive', drive);
  const batch = new THREE.InstancedMesh(geometry, mats, own);
  batch.setColorAt(0, kind.base);
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
  batch.frustumCulled = batch.matrixAutoUpdate = false;
  batch.userData.cars = [];
  batch.userData.drive = drive;
  batch.count = 0;
  batch.visible = false;
  scene.add(batch);
  return batch
}
// Each kind has two batches: the full car, and a plain one for further off.
function buildStreetCars(scene, capacity) {
  for (const kind of streetKinds) {
    const own = kind.build ? 90 : capacity;
    kind.body = kind.build ? kind.build(kind) : buildCar(kind);
    kind.base = kind.livery = new THREE.Color(kind.coat ?? 0xffffff);
    const mats = materials(kind, true);
    kind.batch = batchOf(scene, kind, kind.body.geometry, mats, own);
    // The scooter is light enough as it is.
    kind.far = kind.helmet ? kind.batch : batchOf(scene, kind, (kind.build || buildCar)(kind, true).geometry, mats, own)
  }
}

hub.streetKinds = streetKinds;
export { packed, streetKinds, pickKind, buildStreetCars, makeSkin, materials as skinMaterials };
