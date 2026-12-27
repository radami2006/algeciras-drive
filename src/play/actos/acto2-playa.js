import * as THREE from 'three';
import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { scene } from '../../scene/world.js';
import { sunUniforms } from '../../scene/daylight.js';
import { npcs } from '../../scene/pedestrians.js';

// ---- the black car in the sand of Getares, its headlights on the sea --------
// The light of the beams is that of the player's car, lent to it while the scene
// lasts; the lamps and the haze ahead of them are drawn here. The shot of the scene
// is fired from here too, when its mark `tiro` appears.
const { sin, cos, PI } = Math;
const film = () => { const f = hub.cinema?.film; return f?.sc.things?.tiro ? f : null };
const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: 0xfff2cc, fog: false });
const haze = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying float k; void main(){ k = clamp(-position.z / 13., 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying float k; void main(){ gl_FragColor = vec4(vec3(1., .92, .74) * .085 * pow(1. - k, 1.8), 1.); }'
});
for (const s of [-1, 1]) {
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.3, .12, .03), glow); lamp.position.set(s * .62, .66, -2.12); g.add(lamp);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.7, .1, 13, 20, 8, true).rotateX(-PI / 2).translate(0, 0, -6.5), haze); cone.position.set(s * .62, .66, -2.1); cone.renderOrder = 5; g.add(cone)
}
g.visible = false; scene.add(g);
const before = scene.onBeforeRender;
scene.onBeforeRender = (...a) => {
  before(...a);
  const c = film()?.cars.get('negro'); if (!c) return;
  sunUniforms.headK.value = Math.max(.7, sunUniforms.lampK.value); sunUniforms.carOrigin.value.set(c.x, elevation(c.x, c.z), c.z); sunUniforms.carHeading.value.set(sin(c.a), cos(c.a))
};
let fired = null;
(function look() {
  requestAnimationFrame(look);
  const f = film(), c = f?.cars.get('negro'); g.visible = !!c; if (!c) { fired = null; return }
  // Nobody else is on the beach that night.
  for (const n of npcs) if (Math.hypot(n.x - c.x, n.z - c.z) < 170) n.live = false;
  g.position.set(c.x, elevation(c.x, c.z), c.z); g.rotation.y = -c.a;
  const m = f.things.get('tiro'), h = f.cast.get('Chano')?.n;
  if (m && h && !m.o.hide && fired !== f) {
    fired = f; const y = elevation(h.x, h.z) + 1.4, q = f.cast.get('Cotán').n, d = Math.hypot(q.x - h.x, q.z - h.z);
    const at = k => ({ x: h.x + (q.x - h.x) / d * k, y: y - k * .02, z: h.z + (q.z - h.z) / d * k }); hub.shotFx(at(.7), at(1.4), 'pistol', 1)
  }
})();
