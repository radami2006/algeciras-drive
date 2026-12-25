import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { cos, nearest, sin } from '../core/network.js';
import { insideBuilding, overWater } from '../core/roam.js';
import { bridgeAt, inBridge } from './overheads.js';
import { elevation } from '../core/terrain.js';
import { deckHeight } from '../core/roadworks.js';
import { scene } from './world.js';
import { whoosh } from './sfx.js';

// Sticks of bombs from the military aeroplanes (craft.kind.bombs: how many,
// seconds between two, blast radius, half the distance between the racks).
// They leave one after another while B is held and keep the speed of the
// aeroplane, so they land in a line under its path. A ring on the ground marks
// where the next one would fall. The racks fill up again by themselves.
const FALL = 14, REFILL = 7, LOW = 25, MOST = 48;
const live = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), D = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), AXIS = new THREE.Vector3(0, 0, 1);
let mesh, ring, wait = 0, side = 1, told = false, watch = 0, refused = false;
const FLYING = ['a', 'd', 'e', 'q', ' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'];
function setup() {
  // Nose to +z: ogive, body, boat tail and a drum of fins.
  const shape = [[0, 1.3], [.13, 1.1], [.22, .75], [.24, .2], [.22, -.4], [.1, -.95], [.1, -1.0], [.27, -1.02], [.27, -1.35], [0, -1.35]].reverse().map(([r, y]) => new THREE.Vector2(r, y));
  mesh = new THREE.InstancedMesh(new THREE.LatheGeometry(shape, 9).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3f463c }), MOST);
  ring = new THREE.Mesh(new THREE.RingGeometry(.62, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: .8, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  // Shaded by facet, as the light does not reach these.
  const ball = new THREE.IcosahedronGeometry(1, 1), at = ball.attributes.position, tint = [];
  for (let i = 0; i < at.count; i += 3) { const up = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3, side = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, k = .78 + .26 * up + .12 * side; for (let j = 0; j < 9; j++) tint.push(k) }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  cloud = new THREE.InstancedMesh(ball, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), PUFFS);
  cloud.setColorAt(0, C.setRGB(1, 1, 1)); cloud.count = 0;
  for (const o of [mesh, ring, cloud]) { o.frustumCulled = false; scene.add(o) }
  mesh.count = 0; ring.visible = false; ring.renderOrder = 9
}
const floorAt = (x, z, y) => Math.max(0, elevation(x, z), y === undefined ? -Infinity : bridgeAt(x, z, y)?.top ?? -Infinity);
// Where a bomb let go now comes down, on open ground.
function aim(c, vx, vz) {
  let y = floorAt(hub.x, hub.z), t = 0;
  for (let i = 0; i < 4; i++) {
    t = (c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 2 * FALL * (c.y - y)))) / FALL;
    y = floorAt(hub.x + vx * t, hub.z + vz * t, c.y)
  }
  return [hub.x + vx * t, y, hub.z + vz * t]
}
function drop(c, k, vx, vz, late) {
  side = -side;
  const u = cos(hub.angle), v = sin(hub.angle), o = side * k.side;
  live.push({ x: hub.x + u * o - vx * late, y: c.y + .6, z: hub.z + v * o - vz * late, vx: vx + u * side * 1.5, vy: Math.min(0, c.vy) - 2, vz: vz + v * side * 1.5, R: k.R });
  hub.emit('dropBomb'); whoosh()
}
// Bombing the town brings the army at once; the open sea and the hills do not.
function outrage(x, z) {
  const police = hub.police;
  if (told || !police || police.off || hub.story?.active || police.stars >= 5) return;
  if (!insideBuilding(x, z, elevation(x, z) + 1) && !(nearest(x, z)?.dist < 30)) return;
  told = true;
  police.setStars(5);
  hub.teleportNotice?.('Bombardeo sobre la población · Sale el Ejército')
}
function land(b) {
  const wet = overWater(b.x, b.z) && !hub.shipHit?.(b.x, b.y, b.z);
  hub.explode(b.x, Math.max(b.y, wet ? 0 : elevation(b.x, b.z)) + .5, b.z, b.R, null, b.R * 40);
  burst(b.x, Math.max(b.y, wet ? 0 : elevation(b.x, b.z)), b.z, b.R, wet);
  if (!wet) outrage(b.x, b.z)
}
// Fire that turns to a column of dark smoke, or a spout at sea: solid low-poly
// puffs, all in one draw call.
const PUFFS = 420, puffs = [], C = new THREE.Color(), E = new THREE.Vector3();
let cloud, nextPuff = 0;
function burst(x, y, z, R, wet, n = 9) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, core = i < 4, d = (core ? .25 : .75) * R * Math.random();
    puffs[nextPuff] = { x: x + cos(a) * d, y: y + (core ? 2 + i * R * .28 : 1.5), z: z + sin(a) * d, vx: cos(a) * (core ? 1 : 5), vz: sin(a) * (core ? 1 : 5), up: core ? 5 + i * 2.6 : 2,
      r: R * (core ? .62 : .42) * (.8 + Math.random() * .5), t: -i * .02, life: (wet ? 1.6 : core ? 5 : 3.2) * (.8 + Math.random() * .4), spin: a, dark: .09 + Math.random() * .09, wet };
    nextPuff = (nextPuff + 1) % PUFFS
  }
}
// Fire and smoke for others (shipwreck.js).
function puff(x, y, z, R) { if (!mesh) { setup(); mesh.visible = true } burst(x, y, z, R, false, 2) }
function smoulder(dt) {
  let n = 0;
  for (const p of puffs) {
    if (!p || p.t >= p.life) continue;
    p.t += dt;
    if (p.t < 0 || p.t >= p.life) continue;
    const slow = Math.exp(-p.t * 1.1), u = p.t / p.life;
    p.x += p.vx * slow * dt; p.z += p.vz * slow * dt; p.y += p.up * (p.wet ? 1.6 - 3 * u : .35 + slow) * dt;
    // Swells at once, then hangs, and is eaten away at the end.
    const size = p.r * (1 - Math.exp(-p.t * 14)) * (1 + u * .9) * (u > .6 ? Math.sqrt((1 - u) / .4) : 1), hot = p.wet ? 0 : Math.exp(-p.t * 3.2);
    cloud.setMatrixAt(n, M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(E.set(.4, .8, .45), p.spin + p.t * .3), D.set(size, size, size)));
    const g = p.wet ? .82 : p.dark + u * .16;
    cloud.setColorAt(n++, C.setRGB(g + hot * 3.4, g + hot * hot * 1.7, g + hot * hot * hot * .7 + (p.wet ? .06 : 0)))
  }
  cloud.count = n; cloud.visible = n > 0;
  if (n) { cloud.instanceMatrix.needsUpdate = true; cloud.instanceColor.needsUpdate = true }
  return n > 0
}
function updateBombs(dt) {
  const c = !hub.walker && hub.craft, k = c && c.kind.bombs;
  const smoke = !!cloud && smoulder(dt);
  if (!k && !live.length) { if (mesh) mesh.count = 0; if (ring) ring.visible = false; hub.strikeView = false; return smoke }
  if (!mesh) setup();
  if (k) {
    const vx = sin(hub.angle) * c.v * cos(c.pitch), vz = -cos(hub.angle) * c.v * cos(c.pitch), high = !c.grounded && c.y - floorAt(hub.x, hub.z) > LOW;
    c.bombs ??= k.n;
    if (!c.bombs) { c.refill = (c.refill ?? REFILL) - dt; if (c.refill <= 0) { c.bombs = k.n; hub.emit('readyBomb'); c.refill = REFILL; if (!c.grounded) hub.teleportNotice?.('Bombas listas') } }
    else if (!hub.keys.b && c.bombs < k.n) { c.refill = (c.refill ?? REFILL) - dt; if (c.refill <= 0) { c.bombs = k.n; hub.emit('readyBomb'); c.refill = REFILL } }
    wait = Math.max(hub.keys.b ? -dt : 0, wait - dt);
    if (hub.keys.b && high) {
      while (wait <= 0 && c.bombs > 0 && live.length < MOST) {
        drop(c, k, vx, vz, -wait);
        c.bombs--; c.refill = REFILL; wait += k.every;
        if (!c.bombs) hub.teleportNotice?.('Sin bombas · Recargando')
      }
    }
    ring.visible = high && c.bombs > 0 && !hub.strikeView;
    if (ring.visible) {
      const [x, y, z] = aim(c, vx, vz), far = hub.camera.position.distanceTo(P.set(x, y, z));
      ring.position.set(x, y + 1.5, z);
      ring.scale.setScalar(Math.max(k.R, far * .05))
    }
  } else ring.visible = false;
  // Short steps, so that none passes through a roof.
  for (let i = live.length - 1; i >= 0; i--) {
    const b = live[i];
    for (let left = dt; left > 0; left -= .02) {
      const s = Math.min(.02, left);
      b.vy -= FALL * s; b.x += b.vx * s; b.y += b.vy * s; b.z += b.vz * s;
      if (b.y <= (overWater(b.x, b.z) ? 0 : deckHeight(b.x, b.z, null)) || insideBuilding(b.x, b.z, b.y) || inBridge(b.x, b.z, b.y - .6, .6) || hub.shipHit?.(b.x, b.y, b.z)) { live.splice(i, 1); land(b); break }
    }
  }
  // The blasts are under the belly, out of the pilot's sight: while a stick
  // lands the camera looks back at it from ahead. Any flight key gives the
  // ordinary view back until the next stick.
  if (watch > 0) watch -= dt;
  if (live.some(b => b.y - floorAt(b.x, b.z) < -b.vy * .7)) watch = 2.6;
  if (FLYING.some(q => hub.keys[q])) refused = watch > 0 || live.length > 0;
  if (!live.length && watch <= 0) refused = false;
  hub.strikeView = !!k && !c.grounded && watch > 0 && !refused;
  if (!live.length) told = false;
  mesh.count = live.length;
  live.forEach((b, i) => mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromUnitVectors(AXIS, D.set(b.vx, b.vy, b.vz).normalize()), ONE)));
  mesh.instanceMatrix.needsUpdate = true;
  return live.length > 0 || watch > 0 || smoke
}
hub.bombs = live;
export { puff, updateBombs };
