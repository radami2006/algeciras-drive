import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightGLSL, sunUniforms } from './daylight.js';

// Street cars: CC0 low-poly models from Quaternius and Kay Lousberg (the
// everyday cars) and the Kenney Car Kit (taxi, police and service vans).
// Each type is merged into one geometry with its colours baked into the
// vertices and drawn as one InstancedMesh. Boarding one puts the player at
// the wheel of that same model (its skin), with spinning, steering wheels.
const streetKinds = [
  ['saloon', 4.5, 1, false],
  ['compact', 4.1, .98, false],
  ['sports', 4.4, .95, false],
  ['crossover', 4.6, 1.15, false],
  ['pickup', 5.3, 1.2, true],
  ['hatchback', 3.9, 1.02, false],
  ['taxi', 4.4, 1, true],
  ['police', 4.5, 1, true],
  ['delivery', 5.2, 1.32, true],
  ['van', 4.9, 1.28, true],
  ['ambulance', 5.3, 1.38, true]
].map(([name, length, tall, fixed]) => ({name, length, tall, fixed, batch: null, base: null, skin: null}));
const weights = [0,0,0,1,1,1,2,2,3,3,3,4,4,5,5,6,6,7,8,9,10,0,1,3];
const pickKind = (x, z) => weights[Math.floor(Math.abs(Math.sin(x * 7.31 + z * 3.17)) * 1000) % weights.length];

// Read a texture once into a canvas so vertex colours can be sampled from it.
const pixels = new Map();
function texels(img) {
  if (!pixels.has(img)) {
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d', {willReadFrequently: true});
    g.drawImage(img, 0, 0);
    pixels.set(img, {w: img.width, h: img.height, d: g.getImageData(0, 0, img.width, img.height).data})
  }
  return pixels.get(img)
}
// Trim parts never take the body paint.
const TRIM = /window|glass|black|grey|gray|light|tail|head|brake|chrome|tire|tyre|rim|wheel|plate|interior/i;

// One mesh as plain attributes: world position and normal, its colour per
// vertex (from the material colour, or sampled from its texture) and the
// material name, so the body can be picked out for painting.
function bake(m) {
  const src = m.geometry, n = src.attributes.position.count, g = new THREE.BufferGeometry();
  g.setAttribute('position', src.attributes.position.clone());
  if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone());
  else g.computeVertexNormals();
  if (src.index) g.setIndex(src.index.clone());
  g.applyMatrix4(m.matrixWorld);
  const tint = new Float32Array(n * 3), mat = m.material, map = mat.map?.image, uv = src.attributes.uv;
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    if (map && uv) {
      const t = texels(map), px = Math.min(t.w - 1, Math.max(0, Math.floor((uv.getX(i) % 1 + 1) % 1 * t.w))),
        py = Math.min(t.h - 1, Math.max(0, Math.floor((uv.getY(i) % 1 + 1) % 1 * t.h))), o = (py * t.w + px) * 4;
      c.setRGB(t.d[o] / 255, t.d[o + 1] / 255, t.d[o + 2] / 255, THREE.SRGBColorSpace);
      if (mat.color) c.multiply(mat.color)
    } else c.copy(mat.color || c.setRGB(.5, .5, .5));
    tint[i * 3] = c.r; tint[i * 3 + 1] = c.g; tint[i * 3 + 2] = c.b
  }
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  g.setAttribute('paint', new THREE.BufferAttribute(new Float32Array(n), 1));
  const wheel = /wheel/i.test(m.name) || /wheel/i.test(m.parent?.name || '');
  return {g, name: mat.name || '', textured: !!map, wheel}
}

// The body colour: the largest untrimmed material, or for a textured model
// the most common bright colour of its body. Its vertices get the paint flag.
function markBody(parts, fixed) {
  const bins = new Map();
  for (const p of parts) {
    if (p.wheel || (!p.textured && TRIM.test(p.name))) continue;
    const t = p.g.attributes.tint;
    for (let i = 0; i < t.count; i++) {
      const r = t.getX(i), g = t.getY(i), b = t.getZ(i);
      if (r * .3 + g * .59 + b * .11 < .02) continue;
      const k = p.textured ? (Math.round(r * 24) << 10 | Math.round(g * 24) << 5 | Math.round(b * 24)) : p.name;
      const e = bins.get(k) || {n: 0, r: 0, g: 0, b: 0};
      e.n++; e.r += r; e.g += g; e.b += b;
      bins.set(k, e)
    }
  }
  let best = null;
  for (const e of bins.values()) if (!best || e.n > best.n) best = e;
  const base = best ? new THREE.Color(best.r / best.n, best.g / best.n, best.b / best.n) : new THREE.Color(.5, .5, .5);
  if (!fixed) for (const p of parts) {
    if (p.wheel || (!p.textured && TRIM.test(p.name))) continue;
    const t = p.g.attributes.tint, flag = p.g.attributes.paint;
    for (let i = 0; i < t.count; i++) {
      const d = Math.abs(t.getX(i) - base.r) + Math.abs(t.getY(i) - base.g) + Math.abs(t.getZ(i) - base.b);
      // Textures shade the body a little across it; flat colours match exactly.
      flag.setX(i, d < (p.textured ? .22 : .09) ? 1 : 0)
    }
  }
  return base
}

const SHADE = lightGLSL + `
      uniform vec3 base;
      varying vec3 vN,vPaint,vWorld,vTint;
      varying float vFlag;
      void main(){
        vec3 V=normalize(cameraPosition-vWorld);
        vec3 N=normalize(vN);
        if(dot(N,V)<0.) N=-N;
        vec3 painted=vPaint*(dot(vTint,vec3(.3,.59,.11))/max(dot(base,vec3(.3,.59,.11)),.02));
        // A negative paint colour marks a burnt-out wreck (scene/wrecks.js).
        float burnt=step(vPaint.r,-.5);
        vec3 t=mix(vTint,min(painted,vec3(1.)),vFlag*(1.-burnt));
        t=mix(t,vec3(.05,.045,.04)+t*.08,burnt);
        float lit=1.-shelter(vWorld,N);
        vec3 ambient=skyAmbient*1.04*(.62+.17*N.y);
        vec3 sun=sunTint*.82*sunFacing(N)*lit;
        sun+=lampLight(vWorld)*1.5+headLight(vWorld)*(.25+.75*max(0.,dot(N,vec3(-carHeading.x,0.,carHeading.y))));
        float away=length(cameraPosition-vWorld);
        gl_FragColor=vec4(mix(t*(ambient+sun),pow(hazeTint,vec3(2.2)),smoothstep(72.,eco?286.:514.,away)),1.);
        // Red lenses are never body paint: they glow once the lamps are on.
        float lens=(1.-vFlag)*(1.-burnt)*smoothstep(.12,.3,vTint.r-2.2*max(vTint.g,vTint.b));
        gl_FragColor.rgb+=vec3(.75,.03,.015)*lens*lampK;
        #include <colorspace_fragment>
      }`;
// instanced: street batches take each car's paint from instanceColor;
// otherwise (the player's skin) from the paint uniform.
function material(base, instanced) {
  return new THREE.ShaderMaterial({
    // The player's skin includes open exhaust pipes, seen from both sides.
    side: instanced ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: {...sunUniforms, base: {value: base}, paintColour: {value: base.clone()}},
    vertexShader: `
      attribute vec3 tint;
      attribute float paint;
      uniform vec3 paintColour;
      varying vec3 vN,vPaint,vWorld,vTint;
      varying float vFlag;
      void main(){
        vTint=tint; vFlag=paint;
        ${instanced ? `
        vPaint=instanceColor;
        mat4 model=modelMatrix*instanceMatrix;` : `
        vPaint=paintColour;
        mat4 model=modelMatrix;`}
        vN=mat3(model)*normal;
        vec4 world=model*vec4(position,1.);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: SHADE
  })
}

const strip = g => {
  const out = new THREE.BufferGeometry();
  for (const a of ['position', 'normal', 'tint', 'paint']) out.setAttribute(a, g.attributes[a]);
  out.setIndex(g.index || [...Array(g.attributes.position.count).keys()]);
  return out
};

// The player's version of a street car: the body, plus each wheel (or
// wheel pair) as its own mesh pivoting on its axle centre. front marks the
// steering wheels; local -Z is forward, as for the detailed car.
function makeSkin(kind) {
  const group = new THREE.Group(), mat = material(kind.base, false);
  group.add(new THREE.Mesh(kind.skin.body, mat));
  group.userData.wheels = kind.skin.wheels.map(({g, pivot}) => {
    const w = new THREE.Mesh(g, mat);
    w.position.copy(pivot);
    w.rotation.order = 'YXZ';
    w.userData.front = pivot.z < 0;
    group.add(w);
    return w
  });
  // Twin exhausts at the bumper, where the backfire flames come out, and the
  // turbo nozzle between them; the rear is at +length/2.
  const {x: side, y: high, z: tail} = kind.exhaust, pipe = (r, len, x, rgb) => {
    const g = new THREE.CylinderGeometry(r, r * .92, len, 14, 1, true).rotateX(Math.PI / 2);
    const n = g.attributes.position.count, tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) tint.set(rgb, i * 3);
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
    g.setAttribute('paint', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.deleteAttribute('uv');
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, high, tail - len / 2 + .06);
    group.add(m)
  };
  for (const x of [-side, side]) { pipe(.055, .2, x, [.62, .64, .66]); pipe(.04, .21, x, [.03, .03, .035]) }
  pipe(.075, .18, 0, [.18, .19, .21]);
  pipe(.055, .19, 0, [.02, .02, .03]);
  group.userData.paint = mat.uniforms.paintColour.value;
  return group
}
// Where the exhausts go on a model: just above the bottom of its rear
// bumper, at the bumper's rear face, inside its width.
function findExhaust(body, length) {
  const p = body.attributes.position, rear = length / 2;
  let bottom = Infinity;
  for (let i = 0; i < p.count; i++)
    if (p.getZ(i) > rear - .45 && Math.abs(p.getX(i)) < .85) bottom = Math.min(bottom, p.getY(i));
  const y = Math.max(.2, bottom + .1);
  let face = -Infinity, half = 0;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)), py = p.getY(i), z = p.getZ(i);
    if (z < rear - .8 || Math.abs(py - y) > .12) continue;
    half = Math.max(half, x);
    // Any vertex counts: a boxy bumper only has them at its corners.
    face = Math.max(face, z)
  }
  if (face === -Infinity) face = rear;
  return {x: Math.min(.672, Math.max(.35, half - .2)), y, z: face}
}
// Move the detailed car's flames and turbo jet, drawn from y .227, z 2.214
// and x +-.672, onto this model's exhausts.
function exhaustOffset(kind) {
  const e = kind.exhaust;
  return {at: new THREE.Vector3(0, e.y - .227, e.z + .06 - 2.214), spread: e.x / .672}
}

// Loads every model once and builds an instanced batch per type. Calls
// ready(kindIndex) after each finishes. Failures leave the legacy cars.
function loadStreetCars(scene, capacity, ready) {
  const loader = new GLTFLoader(), root = import.meta.env.BASE_URL + 'models/cars/';
  streetKinds.forEach((kind, index) => {
    loader.loadAsync(root + kind.name + '.glb').then(gltf => {
      gltf.scene.updateMatrixWorld(true);
      const parts = [];
      gltf.scene.traverse(m => { if (m.isMesh) parts.push(bake(m)) });
      const base = markBody(parts, kind.fixed);
      // Size to the type's length, stand it on y=0 and turn the nose, which
      // these models point along +Z, to -Z.
      const all = mergeGeometries(parts.map(p => strip(p.g)));
      all.computeBoundingBox();
      const size = all.boundingBox.getSize(new THREE.Vector3()), c = all.boundingBox.getCenter(new THREE.Vector3());
      const along = size.x > size.z, s = kind.length / Math.max(size.z, size.x);
      const fit = new THREE.Matrix4().makeRotationY(along ? -Math.PI / 2 : Math.PI)
        .multiply(new THREE.Matrix4().makeScale(s, s, s))
        .multiply(new THREE.Matrix4().makeTranslation(-c.x, -all.boundingBox.min.y, -c.z));
      all.applyMatrix4(fit);
      const body = mergeGeometries(parts.filter(p => !p.wheel).map(p => strip(p.g)));
      body.applyMatrix4(fit);
      const wheels = parts.filter(p => p.wheel).map(p => {
        const g = strip(p.g).applyMatrix4(fit);
        g.computeBoundingBox();
        const pivot = g.boundingBox.getCenter(new THREE.Vector3());
        g.translate(-pivot.x, -pivot.y, -pivot.z);
        return {g, pivot}
      });
      const batch = new THREE.InstancedMesh(all, material(base, true), capacity);
      batch.setColorAt(0, base);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.instanceColor.setUsage(THREE.DynamicDrawUsage);
      batch.frustumCulled = batch.matrixAutoUpdate = false;
      batch.userData.cars = [];
      batch.count = 0;
      batch.visible = false;
      scene.add(batch);
      kind.base = base;
      kind.livery = base;
      kind.skin = wheels.length ? {body, wheels} : null;
      kind.exhaust = findExhaust(body, kind.length);
      kind.batch = batch;
      ready(index)
    }).catch(e => { console.warn('street car', kind.name, e) })
  })
}

export { streetKinds, pickKind, loadStreetCars, makeSkin, exhaustOffset };
