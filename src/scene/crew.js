import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightGLSL, sunUniforms } from './daylight.js';
import { hub } from '../core/hub.js';

// The people inside cars: one seated low-poly figure, drawn once per person.
// The driver holds the wheel; passengers rest their hands on their lap.
const SKIN = 0, HAIR = 1, SHIRT = 2, LEGS = 3, LONG = 4, DARK = 5;
const {sin, cos, PI} = Math;
const SKINS = [0xe8b795, 0xd9a07c, 0xc98e68, 0xa9704c, 0x7c4e35, 0xefc4a6], HAIRS = [0x1b1512, 0x2c1d15, 0x4a2f1f, 0x7a5532, 0x9b9791, 0x14110f, 0xb98a4c],
  SHIRTS = [0xe9e6de, 0x2f4a6b, 0xb23a2c, 0x3f6b4c, 0x22252b, 0xd8a83a, 0x7a8fa3, 0x8a4a66, 0xcfd6da, 0xd2703a];

let figure;
function figureGeometry() {
  if (figure) return figure;
  const pos = [], zone = [], who = [];
  // Rings of an ellipse along a path: [x, y, z, radius x, radius z].
  function tube(rows, z, n = 8, only = 0, axisZ = false) {
    const ring = ([x, y, zz, a, b]) => Array.from({length: n}, (_, i) => { const t = i * 2 * PI / n; return axisZ ? [x + cos(t) * a, y + sin(t) * b, zz] : [x + cos(t) * a, y, zz + sin(t) * b] });
    const rings = rows.map(ring);
    for (let r = 1; r < rings.length; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [a, b, c, d] = [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]];
      const mid = rows[r - 1].map((v, k) => (v + rows[r][k]) / 2), m = [0, 1, 2].map(k => (a[k] + b[k] + c[k] + d[k]) / 4 - mid[k]);
      for (let t of [[a, b, c], [a, c, d]]) {
        const [p, q, s] = t, u = q.map((v, k) => v - p[k]), w = s.map((v, k) => v - p[k]);
        const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        if (Math.hypot(...nn) < 1e-8) continue;
        if (nn[0] * m[0] + nn[1] * m[1] + nn[2] * m[2] < 0) t = [p, s, q];
        for (const v of t) { pos.push(...v); zone.push(z); who.push(only) }
      }
    }
  }
  tube([[0, -.02, .02, .17, .12], [0, .12, .03, .165, .115], [0, .3, .02, .185, .12], [0, .42, .03, .2, .1], [0, .49, .03, .12, .075], [0, .52, .03, .05, .05]], SHIRT, 10);
  tube([[0, .48, .02, .052, .055], [0, .58, .01, .05, .054]], SKIN);
  tube([[0, .545, -.02, .03, .035], [0, .58, -.015, .062, .075], [0, .64, -.005, .076, .094], [0, .7, 0, .078, .098], [0, .75, .005, .066, .085], [0, .785, .01, .02, .03]], SKIN, 10);
  tube([[0, .635, -.105, .012, .012], [0, .67, -.1, .008, .01]], SKIN, 4);
  tube([[0, .69, .035, .083, .07], [0, .725, .012, .087, .1], [0, .77, .012, .074, .092], [0, .8, .015, .02, .03]], HAIR, 10);
  tube([[0, .63, .062, .07, .045], [0, .7, .045, .085, .066]], HAIR);
  tube([[0, .4, .1, .06, .02], [0, .52, .09, .1, .035], [0, .64, .055, .095, .06], [0, .71, .03, .09, .08]], LONG);
  for (const s of [-1, 1]) {
    tube([[s * .03, .665, -.094, .014, .006], [s * .03, .68, -.0935, .014, .006]], DARK, 4);
    // Upper arm, forearm and hand, on the wheel or on the lap.
    const seg = (a, b, r0, r1, z, only) => tube([[...a, r0, r0], [...b, r1, r1]], z, 6, only, Math.abs(b[2] - a[2]) > Math.abs(b[1] - a[1]));
    seg([s * .205, .44, .03], [s * .24, .24, -.1], .052, .044, SHIRT, 1); seg([s * .24, .24, -.09], [s * .17, .34, -.4], .04, .032, SHIRT, 1); seg([s * .17, .34, -.4], [s * .155, .36, -.47], .034, .03, SKIN, 1);
    seg([s * .205, .44, .03], [s * .235, .16, -.02], .052, .044, SHIRT, 2); seg([s * .235, .17, -.01], [s * .13, .11, -.22], .04, .032, SHIRT, 2); seg([s * .13, .11, -.22], [s * .11, .1, -.29], .034, .03, SKIN, 2);
    seg([s * .09, .06, .02], [s * .11, .1, -.4], .085, .062, LEGS, 0); tube([[s * .11, -.32, -.46, .05, .05], [s * .11, .1, -.41, .06, .06]], LEGS, 6)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('zone', new THREE.Float32BufferAttribute(zone, 1));
  g.setAttribute('who', new THREE.Float32BufferAttribute(who, 1));
  return figure = mergeVertices(toCreasedNormals(g, 1), 1e-4)
}
const material = new THREE.ShaderMaterial({
  uniforms: {...sunUniforms},
  vertexShader: `
    attribute float zone,who;
    attribute vec3 skinTone,hairTone,shirtTone;
    attribute vec3 mode;
    varying vec3 vN,vWorld,vTint;
    void main(){
      vec3 p=position;
      // Arms for the other seat, and long hair on short, fold away.
      if(who>.5 && abs(who-(mode.x>.5?1.:2.))>.5 || zone>3.5 && zone<4.5 && (mode.y<.5||mode.y>1.5)) p=vec3(0.,.2,0.);
      // A helmet: the hair swells into a shell.
      if(mode.y>1.5 && zone>.5 && zone<1.5) p=vec3(0.,.69,.0)+(p-vec3(0.,.69,.0))*vec3(1.42,1.3,1.32);
      // The head turns a little.
      if(p.y>.53){float a=mode.z,c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);}
      vTint=zone<.5?skinTone:zone<1.5?hairTone:zone<2.5?shirtTone:zone<3.5?vec3(.035,.045,.07):zone<4.5?hairTone:vec3(.012);
      mat4 model=modelMatrix*instanceMatrix;
      vN=mat3(model)*normal;
      vec4 world=model*vec4(p,1.);
      vWorld=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vWorld,vTint;
    void main(){
      vec3 N=normalize(vN);
      float lit=1.-shelter(vWorld+vec3(0.,.5,0.),vec3(0.,1.,0.));
      vec3 c=vTint*(skyFill(N)+sunTint*.55*sunFacing(N)*lit+lampLight(vWorld)*1.2);
      gl_FragColor=vec4(mix(c,pow(hazeTint,vec3(2.2)),smoothstep(72.,eco?286.:514.,length(cameraPosition-vWorld))),1.);
      #include <colorspace_fragment>
    }`
});

function crewMesh(capacity) {
  const g = figureGeometry().clone();
  for (const name of ['skinTone', 'hairTone', 'shirtTone', 'mode'])
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.InstancedMesh(g, material, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh
}
const seatM = new THREE.Matrix4();
// Put person i of the mesh in a seat [x, y, z] of a car at the matrix (or
// null: the mesh already hangs from the car).
function seatCrew(mesh, i, car, seat, who) {
  // Shot at the wheel: slumped over it.
  if (who.dead) seatM.makeRotationX(-.62).setPosition(seat[0], seat[1], seat[2] - .04);
  else seatM.makeScale(who.size, who.size, who.size).setPosition(seat[0], seat[1], seat[2]);
  if (car) seatM.premultiply(car);
  mesh.setMatrixAt(i, seatM);
  const a = mesh.geometry.attributes;
  a.skinTone.setXYZ(i, who.skin.r, who.skin.g, who.skin.b);
  a.hairTone.setXYZ(i, who.hair.r, who.hair.g, who.hair.b);
  a.shirtTone.setXYZ(i, who.shirt.r, who.shirt.g, who.shirt.b);
  a.mode.setXYZ(i, who.seat === 0 ? 1 : 0, who.helmet ? 2 : who.long ? 1 : 0, who.turn)
}
function uploadCrew(mesh) {
  const a = mesh.geometry.attributes;
  for (const attr of [mesh.instanceMatrix, a.skinTone, a.hairTone, a.shirtTone, a.mode]) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, mesh.count * attr.itemSize);
    attr.needsUpdate = true
  }
}
const HELMETS = [0x15171a, 0xe9e9e4, 0xb3191f, 0x2b4f8f, 0x8d939a, 0xd8a01c];
const pick = list => new THREE.Color(list[Math.floor(Math.random() * list.length)]);
const person = seat => ({seat, skin: pick(SKINS), hair: pick(HAIRS), shirt: pick(SHIRTS), long: Math.random() < .48, size: .95 + Math.random() * .08, turn: seat ? (Math.random() - .5) * .9 : (Math.random() - .5) * .16});
// Who rides in a car: always a driver, at times one or two more.
function randomCrew(kind) {
  const out = [person(0)], seats = kind.body.seats.length;
  if (kind.helmet) {
    if (Math.random() < .2) out.push(person(1));
    for (const p of out) { p.helmet = true; p.hair = pick(HELMETS); p.turn *= .3 }
    return out
  }
  // A bus fills up and empties; the driver sits alone in front.
  if (kind.name === 'bus') { for (let i = 1; i < seats; i++) if (Math.random() < .55) out.push(person(i)); return out }
  if (kind.uniform) { out.push(person(1)); for (const p of out) p.shirt.set(kind.uniform); return out }
  if (Math.random() < .42) out.push(person(1));
  if (kind.band === 'taxi' && seats > 3 && Math.random() < .6) out.push(person(3));
  else if (seats > 3 && Math.random() < .18) out.push(person(Math.random() < .5 ? 2 : 3));
  return out
}
// Nerea at the wheel: mustard jacket, dark hair tied back.
const NEREA = {seat: 0, skin: new THREE.Color(0xcf9470), hair: new THREE.Color(0x1d1411), shirt: new THREE.Color(0xdba32c), long: true, size: .97, turn: 0};

// Saúl: green windbreaker, short dark curls.
const SAUL = {seat: 0, skin: new THREE.Color(0xd49a72), hair: new THREE.Color(0x1d1512), shirt: new THREE.Color(0x2f6a48), long: false, size: 1, turn: 0};

const hero = () => hub.hero === 'saul' ? SAUL : NEREA;

export { crewMesh, seatCrew, uploadCrew, randomCrew, hero };
