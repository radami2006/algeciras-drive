import * as THREE from 'three';
import { lightGLSL, sunUniforms } from './daylight.js';
import { buildCar } from './carbodies.js';
import { crewMesh, seatCrew } from './crew.js';
import { paintLivery, liveryGLSL } from './liveries.js';
import { streetKinds, pickKind } from '../vehicle/kinds.js';

// Street cars: one InstancedMesh per kind of vehicle/kinds.js, built by
// carbodies.js, for the parked and the moving ones. The player's own car is
// the same geometry on its own (its skin), with a body that leans.
//
// drive, per car: wheel angle, steering angle, brake (1) or reverse (-1),
// and whether the lights are on. A parked car has all four at zero.
const VERTEX = instanced => `
      attribute vec3 tint,axle;
      attribute float paint;
      ${instanced ? 'attribute vec4 drive;' : 'uniform vec4 drive; uniform vec3 paintColour,sway;'}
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
      bool is(float k){return abs(vFlag-k)<.3;}
      // The sky a polished surface shows, darkening towards the ground.
      vec3 mirrored(vec3 R){return mix(skyAmbient*.32,mix(skyAmbient*2.1,skyAmbient*1.25,smoothstep(.1,.8,R.y)),smoothstep(-.12,.1,R.y));}
      float haze(){return smoothstep(72.,eco?286.:514.,length(cameraPosition-vWorld));}`;
const BODY = kind => lightGLSL + SKY + (kind.band ? liveryGLSL(kind) : '') + `
      void main(){
        vec3 V=normalize(cameraPosition-vWorld), N=normalize(vN);
        // A negative paint colour marks a burnt-out wreck (scene/wrecks.js).
        float burnt=step(vPaint.r,-.5), painted=is(1.)?1.:0.;
        vec3 t=mix(vTint,vPaint*vTint,painted*(1.-burnt));
        ${kind.band ? 'if(is(6.)){t=livery(vBody,normalize(vFace));painted=1.;}' : ''}
        t=mix(t,vec3(.05,.045,.04)+min(t,vec3(1.))*.05,burnt);
        float lit=1.-shelter(vWorld,N);
        vec3 ambient=skyAmbient*1.04*(.62+.17*N.y);
        vec3 sun=sunTint*.82*sunFacing(N)*lit;
        sun+=lampLight(vWorld)*1.5+headLight(vWorld)*(.25+.75*max(0.,dot(N,vec3(-carHeading.x,0.,carHeading.y))));
        vec3 c=t*(ambient+sun);
        // Lacquer: the sky at grazing angles and a soft highlight of the sun.
        vec3 R=reflect(-V,N);
        float gloss=(1.-burnt)*(painted>.5||t.r+t.g+t.b>1.8?1.:.25), f=pow(1.-max(0.,dot(N,V)),4.);
        c+=mirrored(R)*(.05+.42*f)*gloss+sunTint*pow(max(0.,dot(R,sunVector)),42.)*.55*lit*gloss;
        // Lamps.
        float on=vDrive.w*(1.-burnt), brake=max(0.,vDrive.z)*(1.-burnt), back=max(0.,-vDrive.z)*(1.-burnt);
        if(is(2.)) c+=vec3(1.,.92,.74)*on*1.15;
        if(is(3.)) c+=vec3(.55,.02,.012)*on*.8+vec3(1.,.05,.03)*brake*1.1;
        if(is(7.)) c+=vec3(.05,1.,.25)*on*.6;
        if(is(4.)) c+=vec3(1.,.97,.9)*back*.9;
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
const uniforms = more => ({...sunUniforms, ...more});
function materials(kind, instanced) {
  if (kind.band) kind.liveryMap ??= paintLivery(kind);
  const u = uniforms({liveryMap: {value: kind.liveryMap || null}, track: {value: Math.abs(kind.body.wheels[0][0])}, ...(instanced ? {} : {
    paintColour: {value: new THREE.Color(1, 1, 1)}, drive: {value: new THREE.Vector4()}, sway: {value: new THREE.Vector3()}})});
  const make = (fragmentShader, more) => new THREE.ShaderMaterial({uniforms: u, vertexShader: VERTEX(instanced), fragmentShader, ...more});
  return [make(BODY(kind)), make(GLASS, {transparent: true, depthWrite: false})]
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
  if (crew) {
    const people = crewMesh(crew.length);
    crew.forEach((who, i) => seatCrew(people, i, null, kind.body.seats[who.seat], who));
    people.count = crew.length;
    people.rotation.order = 'ZXY';
    group.add(people);
    group.userData.crew = people
  }
  return group
}

function buildStreetCars(scene, capacity) {
  for (const kind of streetKinds) {
    kind.body = buildCar(kind);
    const geometry = kind.body.geometry.clone();
    const drive = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('drive', drive);
    const batch = new THREE.InstancedMesh(geometry, materials(kind, true), capacity);
    kind.base = kind.livery = new THREE.Color(kind.coat ?? 0xffffff);
    batch.setColorAt(0, kind.base);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
    batch.frustumCulled = batch.matrixAutoUpdate = false;
    batch.userData.cars = [];
    batch.userData.drive = drive;
    batch.count = 0;
    batch.visible = false;
    scene.add(batch);
    kind.batch = batch
  }
}

export { streetKinds, pickKind, buildStreetCars, makeSkin, materials as skinMaterials };
