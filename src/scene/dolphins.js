import { hub } from '../core/hub.js';
import { PI, abs, cos, hypot, sin } from '../core/network.js';
import { look, seaLift, swell } from '../core/ocean.js';
import { T, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';

// A pod of common dolphins now and then, for whoever is out on the water of
// the bay or the Strait by day. One mesh of five; nothing is made before the
// first visit.
const N = 5, one = new T.Object3D();
let mesh = null, left = 0, wait = 25, x = 0, z = 0, a = 0;
function body() {
  const p = [], c = [], ring = [[1.25, .02, .02, -.03], [1.02, .06, .055, -.03], [.88, .15, .13, 0], [.45, .24, .2, .02], [0, .25, .21, .02], [-.5, .16, .13, .02], [-.95, .06, .05, .02], [-1.08, .03, .03, .02]];
  const at = (k, i) => { const [u, h, w, y] = ring[k], t = i * PI / 4; return [w * sin(t), y + h * cos(t), -u] }, put = (...v) => { for (const q of v) { p.push(...q); c.push(...(q[1] > .06 ? [.2, .25, .31] : q[1] > -.08 ? [.62, .6, .5] : [.92, .93, .92])) } };
  for (let k = 0; k < 7; k++) for (let i = 0; i < 8; i++) { const A = at(k, i), B = at(k, i + 1), D = at(k + 1, i), E = at(k + 1, i + 1); put(A, B, E); put(A, E, D) }
  const dark = (...v) => { for (const q of v) { p.push(...q); c.push(.17, .21, .27) } };
  dark([0, .22, -.12], [0, .52, .24], [0, .2, .26]);
  for (const s of [-1, 1]) { dark([0, .03, 1], [s * .34, .02, 1.3], [0, .02, 1.16]); dark([s * .16, -.08, -.55], [s * .42, -.24, -.2], [s * .16, -.1, -.3]) }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g
}
function make(layer) {
  mesh = new T.InstancedMesh(body(), new T.ShaderMaterial({ uniforms: { ...atm }, side: T.DoubleSide,
    vertexShader: `attribute vec3 color;varying vec3 rel,c;void main(){vec4 q=instanceMatrix*vec4(position,1.);rel=q.xyz-cameraPosition;c=color;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,
    fragmentShader: `varying vec3 rel,c;${atmGLSL}void main(){vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));vec3 R=reflect(normalize(rel),n);
      vec3 k=sqrt(c*c*(skyFill(n)*1.4+sunTint*max(0.,dot(n,sunVec))*.7))+skyEnv(R)*.1+sunTint*pow(max(0.,dot(R,sunVec)),40.)*.25;
      gl_FragColor=vec4(mix(k,hazeTint,1.-exp(-length(rel)*.0002)),1.);}` }), N);
  mesh.frustumCulled = false; mesh.visible = false;
  mesh.layers.enable(layer);
  scene.add(mesh)
}
function pod(dt, layer) {
  const out = hub.flight ? null : hub.craft?.kind.boat || hub.walker?.water != null ? hub.walker || hub : null;
  if (left <= 0) {
    if (mesh) mesh.visible = false;
    if (!out || (wait -= dt) > 0) return;
    wait = 8;
    const way = (hub.walker ? hub.walker.yaw : hub.angle) + (Math.random() - .5) * 1.2, d = 55 + 40 * Math.random();
    x = out.x + sin(way) * d; z = out.z - cos(way) * d;
    const q = look(x, z);
    if (q.far < 130 || q.open < .8 || atm.nightK.value > .3) return;
    a = way + (Math.random() < .5 ? 1 : -1) * 1.4;
    left = 45 + 30 * Math.random(); wait = 70 + 80 * Math.random();
    if (!mesh) make(layer);
    mesh.visible = true
  }
  left -= dt;
  const speed = 5.5;
  a += .05 * dt * sin(swell.t * .1);
  x += sin(a) * speed * dt; z -= cos(a) * speed * dt;
  const q = look(x, z);
  if (q.far < 70 || out && hypot(out.x - x, out.z - z) > 260 || !out && left > 6) left = Math.min(left, 0);
  for (let i = 0; i < N; i++) {
    // Up for a third of the round, in an arc; the rest just under the surface.
    const T0 = 4.2 + .5 * i, t = (swell.t + i * 1.37) % T0 / T0, up = t < .3 ? t / .3 : 0, side = (i - 2) * 1.9 + .5 * sin(swell.t * .4 + i), back = abs(i - 2) * 1.7;
    const px = x + cos(a) * side - sin(a) * back, pz = z + sin(a) * side + cos(a) * back, high = i % 2 ? .55 : 1.35;
    if (!i && up>.81 && up<.94) hub.emit('dolphin',{x:px,z:pz});
    one.position.set(px, seaLift(px, pz) + (up ? -.55 + (high + .55) * 4 * up * (1 - up) : -.55 - .5 * sin((t - .3) / .7 * PI)), pz);
    one.rotation.set(up ? .85 * (1 - 2 * up) * high : -.3 * cos((t - .3) / .7 * PI), -a, 0, 'YXZ');
    one.updateMatrix();
    mesh.setMatrixAt(i, one.matrix)
  }
  mesh.instanceMatrix.needsUpdate = true
}
hub.callDolphins = () => { wait = 0; left = 0 };
export { pod };
