import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hub } from '../core/hub.js';
import { PI, atan2, cos, hypot, nearest, sin } from '../core/network.js';
import { floorAt, insideBuilding, overWater, resolveMove } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { lite, low } from '../core/graphics.js';
import { scene } from './world.js';
import { pistol, rifle, launch, boom, switchClick, aimClick, impact, cry, thud, crash, step, punch, whoosh, beep, detClick, smg, shotgun, sniper } from './sfx.js';
import { WEAPONS } from '../core/weapons.js';
import { carsNear, carAt, damageCar, blastCars, updateWrecks } from './wrecks.js';
const SFX = {pistol, rifle, launch, punch, whoosh, smg, shotgun, sniper};
import { lightGLSL, sunUniforms } from './daylight.js';
import { transport } from '../data/transport.js';

// Motorways and national roads (A-7, N-340, N-350, N-357) have no pavement.
const highways = new Set(Object.values(transport.refs).flat());
const walkable = s => s && !highways.has(s.route.id) && s.w >= 3 && s.w <= 16;
// On a pavement: clear of every carriageway's edge, beside a street with a
// pavement, and not on a median strip between two carriageways.
// Inside a busy area and off the carriageway.
function freeGround(x, z, i) {
  const [cx, cz, R] = HOT[i], r = nearest(x, z);
  return hypot(x - cx, z - cz) < R + 10 && !(r && r.dist < r.s.w / 2 + .8)
}
function onPavement(x, z, margin = .8) {
  const r = nearest(x, z);
  if (!r) return false;
  if (r.dist < r.s.w / 2 + margin || !walkable(r.s)) return false;
  // Look across: another carriageway just beyond means a median.
  const ux = (x - r.x) / r.dist, uz = (z - r.z) / r.dist, far = nearest(x + ux * 4, z + uz * 4);
  return !(far && far.s.route !== r.s.route && far.dist < far.s.w / 2 + 1)
}

// Very low-poly pedestrians (~150 tris): one InstancedMesh for torso, head
// and arms and one per leg, so the whole crowd costs three draw calls.
const CAP = 130, BASE = 64, shirts = [0xc0392b,0x2e86c1,0xf1c40f,0x27ae60,0xecf0f1,0x8e44ad,0xe67e22,0x1abc9c,0x34495e,0xe84393],
  trousers = [0x273446,0x3b3b3b,0x5d4e37,0x1f2d5c,0x6b6b6b,0x2c2c2c,0x7a6a53];
const skins = [0xc88660,0xe0ac8a,0x8d5a3b,0xf0c8a0];

function part(w, h, d, x, y, z, rgb, tint) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  g.deleteAttribute('uv');
  const n = g.attributes.position.count, c = new THREE.Color(rgb), col = [], t = [];
  for (let i = 0; i < n; i++) { col.push(c.r, c.g, c.b); t.push(tint) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('tint', new THREE.Float32BufferAttribute(t, 1));
  return g
}
const bodyGeo = mergeGeometries([
  part(.42, .6, .22, 0, 1.02, 0, 0xffffff, 1),
  part(.2, .22, .2, 0, 1.46, 0, skins[0], 0),
  part(.1, .55, .12, -.27, 1.03, 0, 0xffffff, 1),
  part(.1, .55, .12, .27, 1.03, 0, 0xffffff, 1),
  part(.09, .09, .1, -.27, .7, 0, skins[0], 0),
  part(.09, .09, .1, .27, .7, 0, skins[0], 0)
]);
const legGeo = part(.17, .72, .17, 0, -.36, 0, 0xffffff, 1);

const material = () => new THREE.ShaderMaterial({
  uniforms: {...sunUniforms}, vertexColors: true,
  vertexShader: `
    attribute float tint;
    varying vec3 vN,vCol,vWorld;
    void main(){
      vCol=mix(color,color*instanceColor,tint);
      vN=mat3(modelMatrix*instanceMatrix)*normal;
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
      vWorld=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vCol,vWorld;
    void main(){
      vec3 N=normalize(vN);
      float lit=1.-shelter(vWorld,N);
      vec3 ambient=vec3(.34,.4,.47)*(.62+.17*N.y);
      vec3 sun=vec3(1.,.92,.76)*max(0.,dot(N,sunVector))*lit;
      float away=length(cameraPosition-vWorld);
      gl_FragColor=vec4(mix(vCol*(ambient+sun),vec3(.5,.635,.726),smoothstep(72.,eco?286.:514.,away)),1.);
      #include <colorspace_fragment>
    }`
});
function batch(geo) {
  const m = new THREE.InstancedMesh(geo, material(), CAP);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.setColorAt(0, new THREE.Color(1, 1, 1));
  m.frustumCulled = false;
  m.count = 0;
  scene.add(m);
  return m
}
let body, legL, legR;
const npcs = [];
let frame = 0, spawned = false;
const tmp = new THREE.Matrix4(), base = new THREE.Matrix4(), leg = new THREE.Matrix4(), q = new THREE.Quaternion(),
  e = new THREE.Euler(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();

function init() {
  body = batch(bodyGeo); legL = batch(legGeo); legR = batch(legGeo);
  for (let i = 0; i < CAP; i++) npcs.push({x: 0, z: 0, y: 0, h: 0, th: 0, sp: 1.3, st: 0, t: 0, fall: 0, phase: Math.random() * 6, live: false})
}

// Busy pedestrian areas: [x, z, radius, extra crowd 0..1]. Near one, more
// people spawn and some stroll freely inside it instead of along a street.
const HOT = [
  [-738, -400, 85, 1],    // Parque María Cristina
  [-670, -515, 45, .9],   // Plaza Marqués de Verboom
  [-626, -151, 38, 1],    // Plaza Alta
  [-474, 80, 40, .7],     // Mercado Torroja
  [-391, -397, 130, .8],  // Llano Amarillo and the seafront promenade
  [-440, 3635, 260, 1],   // Playa de Getares
  [-222, -3525, 220, .9], // Playa de El Rinconcillo
  [-353, 377, 50, .5]     // Kursaal
];
// How crowded the player's surroundings are (0..1) and the busiest area.
function crowd(P) {
  let best = 0, zone = -1;
  HOT.forEach(([x, z, r, k], i) => {
    const f = k * Math.max(0, Math.min(1, 1 - (hypot(P.x - x, P.z - z) - r) / 120));
    if (f > best) { best = f; zone = i }
  });
  return {best, zone}
}
// Free ground inside an area: off every carriageway, buildings and water.
function zoneSpot(i) {
  const [cx, cz, R] = HOT[i];
  for (let k = 0; k < 5; k++) {
    const a = Math.random() * PI * 2, r = R * Math.sqrt(Math.random()), x = cx + sin(a) * r, z = cz + cos(a) * r;
    const near = nearest(x, z);
    if (near && near.dist < near.s.w / 2 + .8 || overWater(x, z) || !resolveMove(x, z, 0, false, true, null)) continue;
    const y = floorAt(x, z, deckHeight(x, z, null));
    if (!insideBuilding(x, z, y + .5)) return {x, z, y}
  }
}
function spawn(n, P) {
  const c = crowd(P);
  if (c.zone >= 0 && Math.random() < .2 + .6 * c.best) {
    const p = zoneSpot(c.zone);
    if (p) {
      Object.assign(n, p, {h: 0, st: 0, t: 0, fall: 0, sp: .7 + Math.random() * .6, live: true, zone: c.zone, th: Math.random() * PI * 2});
      n.h = n.th;
      return true
    }
  }
  n.zone = -1;
  for (let k = 0; k < 6; k++) {
    const a = Math.random() * PI * 2, r = 25 + Math.random() * 115;
    const r0 = nearest(P.x + sin(a) * r, P.z + cos(a) * r);
    if (!r0 || !walkable(r0.s)) continue;
    const s = r0.s, side = Math.random() < .5 ? 1 : -1, off = s.w * .5 + 1.4 + Math.random() * 1.2;
    const x = r0.x - s.dz * side * off, z = r0.z + s.dx * side * off;
    if (!onPavement(x, z, 1) || !resolveMove(x, z, 0, false, true, null) || overWater(x, z)) continue;
    const y = floorAt(x, z, deckHeight(x, z, null));
    if (insideBuilding(x, z, y + .5)) continue;
    Object.assign(n, {x, z, y, h: 0, st: 0, t: 0, fall: 0, air: 0, vy: 0, flip: 0, vflip: 0, vx: 0, vz: 0, sp: .9 + Math.random() * .7, live: true,
      th: atan2(s.dx, s.dz) + (Math.random() < .5 ? 0 : PI)});
    n.h = n.th;
    return true
  }
  n.live = false;
  return false
}

// A driver dragged out of their car (scene/parking.js): a pedestrian at
// (x, z) who runs away from the player.
hub.ejectDriver = (x, z) => {
  if (!body) return;
  const P = hub.walker || {x: hub.x, z: hub.z};
  let i = npcs.findIndex((n, k) => k < body.count && !n.live);
  if (i < 0) i = npcs.slice(0, body.count).reduce((b, n, k) => hypot(n.x - P.x, n.z - P.z) > hypot(npcs[b].x - P.x, npcs[b].z - P.z) ? k : b, 0);
  const n = npcs[i];
  if (!n) return;
  Object.assign(n, {x, z, y: floorAt(x, z, deckHeight(x, z, null)), h: atan2(x - P.x, z - P.z), th: atan2(x - P.x, z - P.z), st: 2, t: 0, sp: 3.6,
    fall: 0, air: 0, vy: 0, flip: 0, vflip: 0, vx: 0, vz: 0, live: true, zone: -1});
  paint(i);
  cry()
};
function paint(i) {
  const sh = shirts[(Math.random() * shirts.length) | 0], tr = trousers[(Math.random() * trousers.length) | 0];
  body.setColorAt(i, col.set(sh)); legL.setColorAt(i, col.set(tr)); legR.setColorAt(i, col);
  body.instanceColor.needsUpdate = legL.instanceColor.needsUpdate = legR.instanceColor.needsUpdate = true
}

function topple(n, P) {
  n.st = 1; n.t = 0;
  for (const o of npcs) if (o.live && o.st === 0 && hypot(o.x - n.x, o.z - n.z) < 30) {
    o.st = 2; o.t = 0; o.sp = 3.6;
    o.th = atan2(o.x - P.x, o.z - P.z)
  }
}

// Knocked down: thrown up by vy (m/s) if given, tumbling head over heels,
// then slides with friction and lies until respawned.
function knock(n, vx, vz, vy = 0) {
  const first = n.st !== 1;
  n.st = 1; n.t = 0; n.vx = vx; n.vz = vz;
  if (vy > 0) { n.vy = Math.max(n.vy || 0, vy); n.vflip = (2 + vy * .9) * (Math.random() < .8 ? 1 : -1) }
  if (first) { if (!vy) thud(); cry(); if (hub.police?.blame !== false) hub.police?.crime('kill') }
}
const turn = (a, b, m) => a + Math.max(-m, Math.min(m, atan2(sin(b - a), cos(b - a))));

// Car footprint ~1.9 x 4.5 m: shove or knock down whoever it overlaps.
function carHit(n) {
  if (n.st === 1) return;
  const dx = n.x - hub.x, dz = n.z - hub.z, a = hub.angle;
  const lat = dx * cos(a) + dz * sin(a), lon = dx * sin(a) - dz * cos(a);
  if (Math.abs(lat) > .95 + .25 || Math.abs(lon) > 2.25 + .25) return;
  const sp = hub.speed, fx = sin(a), fz = -cos(a), sd = lat < 0 ? -1 : 1;
  if (Math.abs(sp) < 2) {
    // Gentle shove sideways out of the footprint.
    n.x += cos(a) * sd * .08; n.z += sin(a) * sd * .08;
    return
  }
  // The heavy car flings them ahead and up, harder the faster it goes, and
  // only loses a little speed.
  const v = Math.abs(sp), m = v * 1.05 + 1.5, dir = Math.sign(sp);
  knock(n, fx * dir * m + cos(a) * sd * m * .35, fz * dir * m + sin(a) * sd * m * .35, v > 4 ? Math.min(11, 1.2 + v * .3) : 0);
  crash(Math.min(1, v / 35) * .7);
  hub.speed *= v > 10 ? .98 : .99
}

// Returns true while pedestrians are animating (keeps the frame loop awake).
function updatePeds(dt) {
  const cross = document.getElementById('cross'), w = hub.walker;
  const P0 = w || {x: hub.x, z: hub.z}, busy = crowd(P0).best;
  const want = hub.flat || lite ? 0 : Math.round((low ? 28 : BASE) * (1 + busy * (low ? .6 : 1)));
  aimCross(cross, w);
  hudUpdate(dt, !hub.flat && (!!w || carArmed()));
  if (want && !body) init();
  if (!body) return false;
  const burning = fx(dt);
  if (!want) { body.count = legL.count = legR.count = 0; return false }
  const P = w || {x: hub.x, z: hub.z};
  frame++;
  let respawns = 3;
  const A = want;
  for (let i = 0; i < A; i++) {
    const n = npcs[i];
    const d = hypot(n.x - P.x, n.z - P.z);
    if (!n.live || d > 170 || (n.st === 1 && n.t > 5)) {
      if (respawns-- > 0 && spawn(n, P)) paint(i);
      else { n.live = false; continue }
    }
    if (n.st === 1) {
      n.t += dt; n.fall = Math.min(1, n.fall + dt * 3.2);
      // In the air: fly and tumble; landing bounces once, then they slide.
      if (n.air > 0 || n.vy > 0) {
        n.vy -= 14 * dt; n.air += n.vy * dt; n.flip += n.vflip * dt;
        n.t = Math.min(n.t, 1);
        if (n.air <= 0) {
          n.air = 0;
          if (n.vy < -4) { n.vy *= -.3; n.vflip *= .5; if (d < 60) thud() }
          else { n.vy = 0; n.vflip = 0; n.flip = Math.round(n.flip / (2 * PI)) * 2 * PI }
        }
      }
      if (n.vx || n.vz) {
        const nx = n.x + n.vx * dt, nz = n.z + n.vz * dt;
        if (!overWater(nx, nz) && !insideBuilding(nx, nz, n.y + n.air + .5)) { n.x = nx; n.z = nz; n.y = floorAt(n.x, n.z, deckHeight(n.x, n.z, null)) }
        else { n.vx *= -.2; n.vz *= -.2 }
        const k = n.air > 0 ? Math.max(0, 1 - .2 * dt) : Math.max(0, 1 - 3.2 * dt);
        n.vx *= k; n.vz *= k;
        if (!n.air && n.vx * n.vx + n.vz * n.vz < .04) n.vx = n.vz = 0
      }
    } else {
      if (!w && d < 60) carHit(n);
      if (n.st === 2) { n.t += dt; if (n.t > 5) { n.st = 0; n.sp = .9 + Math.random() * .7 } }
      if ((frame + i) % 4 === 0 && d < 150) {
        const ax = n.x + sin(n.h) * 1.3, az = n.z + cos(n.h) * 1.3;
        const hit = resolveMove(ax, az, 0, false, true, null);
        if (!hit || overWater(ax, az) || hypot(hit.x - ax, hit.z - az) > .15 || insideBuilding(ax, az, n.y + .5) || !(n.zone >= 0 ? freeGround(ax, az, n.zone) : onPavement(ax, az))) {
          // Never step onto the carriageway: turn back.
          n.th = n.h + PI * (.75 + Math.random() * .5);
          n.t = Math.min(n.t, 4.5)
        } else if (n.st === 0 && n.zone >= 0) {
          // Stroll about the square, park or beach.
          if (Math.random() < .05) n.th += (Math.random() - .5) * 1.8
        } else if (n.st === 0) {
          // Wander along the pavement, parallel to the street: veer away
          // from the kerb, drift back when too far, and only take a random
          // turn when the way ahead stays clear of any road.
          const r = nearest(n.x, n.z);
          if (r) {
            let along = atan2(r.s.dx, r.s.dz);
            if (cos(along - n.h) < 0) along += PI;
            const away = atan2(n.x - r.x, n.z - r.z), edge = r.dist - r.s.w / 2;
            if (edge < 1.6) n.th = turn(along, away, .6);
            else if (edge > 6) n.th = turn(along, away + PI, .35);
            else if (Math.random() < .04) {
              const th = n.h + (Math.random() - .5) * 1.4;
              if (onPavement(n.x + sin(th) * 3, n.z + cos(th) * 3, 1.5)) n.th = th
            } else if (!onPavement(n.x + sin(n.th) * 3, n.z + cos(n.th) * 3, 1.2)) n.th = turn(along, away, .3)
          }
        }
        n.y = floorAt(n.x, n.z, deckHeight(n.x, n.z, null))
      }
      n.h = turn(n.h, n.th, 3 * dt);
      n.x += sin(n.h) * n.sp * dt; n.z += cos(n.h) * n.sp * dt;
      n.phase += n.sp * dt * 3.2;
      if (n.st === 2 && d < 25 && Math.sin(n.phase) * Math.sin(n.phase - n.sp * dt * 3.2) < 0) step()
    }
    const f = n.fall, swing = n.st === 1 ? 0 : Math.sin(n.phase) * (n.st === 2 ? .9 : .6);
    e.set(-f * PI / 2 - (n.flip || 0), n.h, 0, 'YXZ');
    q.setFromEuler(e);
    base.compose(v3.set(n.x, n.y + .12 * f + (n.air || 0), n.z), q, one);
    body.setMatrixAt(i, base);
    for (const [m, s] of [[legL, 1], [legR, -1]]) {
      e.set(swing * s, 0, 0);
      q.setFromEuler(e);
      leg.compose(v3.set(s * .1, .72, 0), q, one);
      m.setMatrixAt(i, tmp.multiplyMatrices(base, leg))
    }
  }
  body.count = legL.count = legR.count = A;
  body.instanceMatrix.needsUpdate = legL.instanceMatrix.needsUpdate = legR.instanceMatrix.needsUpdate = true;
  return !!w || burning
}

// ---- weapons: hub.weapon indexes WEAPONS (core/weapons.js) ----
const N = WEAPONS.length;
// The game starts in the car with the gun put away (fists); getting out
// brings back the weapon last carried on foot.
let weapon = 0, footWeapon = 1, onFoot = false, held = false, hud, hudT = 0, shake = 0;
hub.weapon = weapon;
function hudUpdate(dt, on) {
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'weaponName';
    hud.style.cssText = 'position:fixed;left:50%;top:calc(50% + 30px);transform:translateX(-50%);padding:2px 10px;border-radius:4px;background:rgba(0,0,0,.45);color:#fff;font:600 13px system-ui,sans-serif;pointer-events:none;transition:transform .15s,color .15s;z-index:5';
    hud.textContent = WEAPONS[weapon].name;
    document.body.appendChild(hud)
  }
  hud.hidden = !on;
  const name = gun().name;
  if (hud.textContent !== name) hud.textContent = name;
  if (hudT > 0) {
    hudT -= dt;
    const hi = hudT > 0;
    hud.style.color = hi ? '#ffd36a' : '#fff';
    hud.style.transform = 'translateX(-50%) scale(' + (hi ? 1.25 : 1) + ')'
  }
}
// Who holds the gun: the walker, or the driver leaning out of the car
// (drive-by). In the car the fists mean the gun is put away, as in GTA.
const carGun = {x: 0, y: 0, z: 0, track: null, pitch: 0, aimK: 0, car: true};
const canArm = () => !hub.flat && !hub.flight && !!(hub.walker || hub.car);
// In a police or army vehicle the trigger fires the vehicle's own weapon,
// whatever is in the weapon wheel.
const VEHICLE_GUNS = {
  swat: {...WEAPONS[4], name: 'Ametralladora', cool: .09},
  jeep: {...WEAPONS[4], name: 'Ametralladora pesada', dmg: 20, cool: .12, push: 5},
  heli: {...WEAPONS[4], name: 'Ametralladora', dmg: 16, cool: .08, range: 150},
  gunship: {name: 'Cohetes', cool: .45, rocket: true, R: 8},
  tank: {name: 'Cañón', cool: 1.4, rocket: true, R: 11, power: 500},
  ufo: {name: 'Rayo alienígena', cool: 0, beam: true, R: 3.2}
};
const vehicleGun = () => !hub.walker && VEHICLE_GUNS[hub.vehicleType];
const gun = () => vehicleGun() || WEAPONS[weapon];
const carArmed = () => !hub.walker && canArm() && !gun().melee;
function shooter() {
  if (hub.walker) return hub.walker;
  if (!canArm()) return null;
  carGun.x = hub.x; carGun.z = hub.z; carGun.track = hub.carPassage || null;
  carGun.y = hub.car.position.y;
  return carGun
}
// From the car the shot goes where the camera looks (no aim assist): a ray
// from the camera, a little above its axis since the chase camera looks
// down at the car. Look up (mouse) to hit helicopters.
const aimFrom = new THREE.Vector3(), aimDir = new THREE.Vector3();
function carAim() {
  const cam = hub.camera;
  cam.getWorldDirection(aimDir);
  aimDir.y += .12; aimDir.normalize();
  aimFrom.copy(cam.position)
}
const crossAt = new THREE.Vector3();
let carMuzzle = null;
function aimCross(cross, w) {
  if (!!w !== onFoot) {
    onFoot = !!w;
    if (!onFoot) { footWeapon = weapon || footWeapon; weapon = 0 }
    else if (!weapon) weapon = footWeapon;
    hub.weapon = weapon; held = false;
    hud && (hud.textContent = WEAPONS[weapon].name)
  }
  hub.driveBy = 0;
  if (!cross) return;
  const armed = !w && carArmed() && !!hub.camera && !!hub.aimWindowArm;
  if (!armed) carMuzzle = hub.aimWindowArm?.(null);
  if (w && !hub.flat) { cross.hidden = false; cross.style.left = cross.style.top = ''; cross.classList.remove('locked'); return }
  if (!armed) { cross.hidden = true; return }
  carAim();
  carMuzzle = vehicleGun() ? hub.aimWindowArm(null) : hub.aimWindowArm(aimDir, weapon);
  // Which window the arm is out of: the camera moves over that shoulder.
  hub.driveBy = aimDir.x * cos(hub.angle) + aimDir.z * sin(hub.angle) > .2 ? 1 : -1;
  crossAt.copy(aimFrom).addScaledVector(aimDir, 30).project(hub.camera);
  cross.hidden = crossAt.z > 1;
  cross.style.left = ((crossAt.x + 1) / 2 * innerWidth) + 'px';
  cross.style.top = ((1 - crossAt.y) / 2 * innerHeight) + 'px';
  cross.classList.remove('locked')
}
function selectWeapon(i) {
  if (!canArm()) return;
  i = ((i % N) + N) % N;
  if (i === weapon) return;
  weapon = i; held = false;
  hub.weapon = weapon;
  hud && (hud.textContent = WEAPONS[weapon].name);
  hudT = .5;
  switchClick()
}
const cycleWeapon = (dir = 1) => selectWeapon(weapon + dir);

// ---- weapon wheel: hold Tab, move the mouse towards a segment, release ----
const ICONS = [
  '<rect x="-9" y="-6" width="14" height="12" rx="4"/><rect x="5" y="-4" width="5" height="8" rx="2"/>',
  '<rect x="-12" y="-6" width="20" height="6"/><rect x="-6" y="0" width="7" height="11"/>',
  '<rect x="-14" y="-5" width="24" height="7"/><rect x="-4" y="2" width="5" height="12"/><rect x="10" y="-3" width="6" height="3"/>',
  '<rect x="-16" y="-5" width="32" height="4"/><rect x="-6" y="-1" width="12" height="4"/><rect x="-16" y="-3" width="8" height="9"/>',
  '<rect x="-16" y="-5" width="32" height="5"/><rect x="-4" y="0" width="5" height="11"/><rect x="-16" y="-3" width="7" height="9"/>',
  '<rect x="-18" y="-3" width="36" height="3"/><rect x="-6" y="-8" width="14" height="4"/><rect x="-18" y="-3" width="9" height="8"/>',
  '<rect x="-16" y="-5" width="30" height="7" rx="3"/><polygon points="14,-6 20,-1.5 14,3"/><rect x="-4" y="2" width="4" height="9"/>',
  '<circle cx="0" cy="2" r="8"/><rect x="-3" y="-9" width="6" height="4"/>',
  '<rect x="-11" y="-4" width="22" height="13" rx="2"/><circle cx="0" cy="-8" r="3" fill="#f33"/>'
];
let wheel, wheelSeg, wheelLabel, wheelSel = 0, wheelX = 0, wheelY = 0, tabTimer = 0, tabDown = false;
function buildWheel() {
  wheel = document.createElement('div');
  wheel.style.cssText = 'position:fixed;inset:0;z-index:20;pointer-events:none;display:none;place-items:center;background:radial-gradient(circle,rgba(0,0,0,.15),rgba(0,0,0,.45))';
  const R = 180, r = 80, a = 2 * PI / N, f = (rad, ang) => (190 + rad * sin(ang)).toFixed(1) + ' ' + (190 - rad * cos(ang)).toFixed(1);
  let svg = '<svg viewBox="0 0 380 380" style="width:min(72vmin,720px);height:min(72vmin,720px);filter:drop-shadow(0 6px 24px rgba(0,0,0,.5))" font-family="system-ui,sans-serif" text-anchor="middle">';
  for (let i = 0; i < N; i++) {
    const a0 = (i - .5) * a + .02, a1 = (i + .5) * a - .02, mid = i * a, m = (R + r) / 2;
    svg += '<path d="M' + f(R, a0) + ' A' + R + ' ' + R + ' 0 0 1 ' + f(R, a1) + ' L' + f(r, a1) + ' A' + r + ' ' + r + ' 0 0 0 ' + f(r, a0) + 'Z" fill="rgba(10,14,20,.6)" stroke="rgba(255,255,255,.18)"/>' +
      '<g transform="translate(' + f(m, mid) + ')" fill="#e8e8e8"><g transform="scale(1.1)">' + ICONS[i] + '</g>' +
      '<text y="30" font-size="13" font-weight="700" fill="#fff">' + WEAPONS[i].name + '</text></g>'
  }
  wheel.innerHTML = svg + '</svg>';
  wheelSeg = [...wheel.querySelectorAll('path')];
  document.body.appendChild(wheel)
}
function wheelPaint() {
  wheelSeg.forEach((s, i) => s.setAttribute('fill', i === wheelSel ? 'rgba(255,200,80,.75)' : i === weapon ? 'rgba(80,120,160,.65)' : 'rgba(10,14,20,.6)'))
}
function openWheel() {
  if (!canArm() || hub.wheel) return;
  if (!wheel) buildWheel();
  wheelSel = weapon;
  wheelX = sin(weapon * 2 * PI / N) * 70; wheelY = -cos(weapon * 2 * PI / N) * 70;
  hub.wheel = true; held = false;
  wheel.style.display = 'grid';
  wheelPaint()
}
function closeWheel(apply) {
  if (!hub.wheel) return;
  hub.wheel = false;
  wheel.style.display = 'none';
  if (apply) selectWeapon(wheelSel)
}
function wheelMove(dx, dy) {
  wheelX += dx; wheelY += dy;
  const l = hypot(wheelX, wheelY);
  if (l > 130) { wheelX *= 130 / l; wheelY *= 130 / l }
  if (l < 25) return;
  const ang = (atan2(wheelX, -wheelY) + 2 * PI) % (2 * PI), i = Math.round(ang / (2 * PI / N)) % N;
  if (i !== wheelSel) { wheelSel = i; wheelPaint() }
}
// Tab down starts a timer; past 200 ms the wheel opens, otherwise a tap on
// release cycles to the next weapon.
function wheelKey(down) {
  if (down) {
    if (tabDown) return;
    tabDown = true;
    tabTimer = setTimeout(openWheel, 200)
  } else {
    if (!tabDown) return;
    tabDown = false; clearTimeout(tabTimer);
    if (hub.wheel) closeWheel(true); else cycleWeapon()
  }
}

// Scope overlay + zoom for weapons with a zoom FOV.
let scope, zFov, zBase = 63;
function zoomStep(dt, w) {
  const cam = hub.camera, wp = WEAPONS[weapon];
  if (!cam) return;
  if (zFov === undefined || Math.abs(cam.fov - zFov) > 1e-3) zBase = cam.fov;
  const on = !!(w && w.aiming && wp.zoom && !hub.flat);
  const want = on ? wp.zoom : zBase;
  if (Math.abs(cam.fov - want) > .02) { cam.fov += (want - cam.fov) * Math.min(1, dt * 10); cam.updateProjectionMatrix() }
  zFov = cam.fov;
  if (!scope && on) {
    scope = document.createElement('div');
    scope.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at center,transparent 0,transparent 27vmin,rgba(0,0,0,.92) 27.6vmin),linear-gradient(#000,#000) center/100% 1px no-repeat,linear-gradient(#000,#000) center/1px 100% no-repeat;display:none';
    document.body.appendChild(scope)
  }
  if (scope) scope.style.display = on && zBase - cam.fov > (zBase - wp.zoom) * .7 ? 'block' : 'none'
}

let flash, tracers, puff, shotT = 0, puffT = 0, cool = 0;
const rockets = [], blasts = [], nades = [];
let rocketGeo, rocketMats, blastGeo, nadeGeo, nadeMat;
function fx(dt) {
  cool -= dt;
  const p = hub.walker;
  if (hub.punchT > 0) hub.punchT -= dt;
  if (hub.throwT > 0) hub.throwT -= dt;
  if (hub.wheel && !canArm()) closeWheel(false);
  zoomStep(dt, p);
  if (held && gun().auto && cool <= 0 && canArm() && !hub.flat) fire();
  const beaming = ufoBeam(dt, held && !!gun().beam && canArm() && !hub.flat);
  if (shake > 0) {
    shake -= dt;
    if (p) p.pitch += (Math.random() - .5) * .05 * Math.min(1, shake * 3)
  }
  if (flash) {
    if (shotT > 0) { shotT -= dt; if (shotT <= 0) { flash.visible = false; for (const t of tracers) t.visible = false } }
    if (puffT > 0) {
      puffT -= dt;
      const k = 1 - Math.max(0, puffT) / .4;
      puff.scale.setScalar(.2 + k * .6);
      puff.material.opacity = .5 * (1 - k);
      if (puffT <= 0) puff.visible = false
    }
  }
  for (const r of rockets) if (r.live) stepRocket(r, dt);
  for (const g of nades) if (g.live) stepNade(g, dt);
  for (const b of blasts) if (b.live) stepBlast(b, dt);
  stepSticky(dt);
  return updateWrecks(dt) || beaming
}
function setupFx() {
  flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.09, 0), new THREE.MeshBasicMaterial({color: 0xffd36a, fog: false}));
  const tm = new THREE.LineBasicMaterial({color: 0xfff0b0, fog: false});
  tracers = [];
  for (let i = 0; i < 8; i++) {
    const t = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), tm);
    t.visible = false; t.frustumCulled = false; scene.add(t); tracers.push(t)
  }
  puff = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 1), new THREE.MeshBasicMaterial({color: 0xb9b2a4, transparent: true, opacity: .5, depthWrite: false}));
  for (const o of [flash, puff]) { o.visible = false; o.frustumCulled = false; scene.add(o) }
}

// March a ray from the camera; stops at ground, building, a street car
// (car) or a standing NPC.
// The player's UFO beam: a steady green column from the saucer to where the
// camera points, burning whatever it touches with small blasts.
let beamMesh = null, beamT = 0, beamOn = false;
const beamEnd = new THREE.Vector3(), beamStart = new THREE.Vector3();
function ufoBeam(dt, on) {
  if (!on) {
    if (beamMesh) beamMesh.visible = false;
    beamOn = false;
    return false
  }
  if (!beamMesh) {
    beamMesh = new THREE.Group();
    for (const [r0, r1, color, opacity] of [[.35, 1.1, 0x7dff6a, .45], [.12, .4, 0xe8ffe0, .9]])
      beamMesh.add(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 1, 12, 1, true).translate(0, -.5, 0).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({color, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending})));
    beamMesh.frustumCulled = false;
    beamMesh.traverse(o => o.frustumCulled = false);
    scene.add(beamMesh)
  }
  const p = shooter();
  if (!p) return false;
  if (!beamOn) { beamOn = true; beamT = 0; hub.action?.reportShot(); launch() }
  carAim();
  const {t, car} = march(p, aimFrom, aimDir, 160, false);
  beamEnd.copy(aimFrom).addScaledVector(aimDir, t);
  muzzlePos(beamStart, hub.camera);
  beamStart.y = hub.car.position.y + .4;
  const len = beamStart.distanceTo(beamEnd);
  beamMesh.position.copy(beamStart);
  beamMesh.lookAt(beamEnd);
  beamMesh.scale.set(1 + Math.random() * .15, 1 + Math.random() * .15, len);
  beamMesh.visible = true;
  if (car) damageCar(car, 320 * dt);
  beamT -= dt;
  if (beamT <= 0) { beamT = .12; explode(beamEnd.x, beamEnd.y + .3, beamEnd.z, VEHICLE_GUNS.ufo.R) }
  return true
}
function march(p, c, d, maxT, npcsToo) {
  let t = hypot(c.x - p.x, c.z - p.z) + .5, victim = null, car = null;
  const mx = c.x + d.x * maxT / 2, mz = c.z + d.z * maxT / 2, cars = carsNear(mx, mz, maxT / 2 + 4);
  for (; t < maxT; t += .6) {
    const x = c.x + d.x * t, y = c.y + d.y * t, z = c.z + d.z * t;
    if (y <= deckHeight(x, z, p.track) || insideBuilding(x, z, y)) break;
    if (cars.length && (car = carAt(cars, x, y, z))) break;
    if (npcsToo) {
      victim=hub.action?.police.targetAt(x,y,z);
      if(victim) break;
      for (const n of npcs) if (n.live && n.st !== 1 && Math.abs(n.x - x) < .45 && Math.abs(n.z - z) < .45 && y > n.y && y < n.y + 1.8) { victim = n; break }
      if (victim) break
    }
  }
  return {t, victim, car}
}
function muzzlePos(m, cam) {
  // A vehicle's gun: on its roof, towards the front.
  if (vehicleGun()) return m.set(hub.x + sin(hub.angle) * 1.5, hub.car.position.y + 2.3, hub.z - cos(hub.angle) * 1.5);
  if (!hub.walker) {
    if (carMuzzle) { hub.car.updateMatrixWorld(true); return carMuzzle.getWorldPosition(m) }
    return m.copy(aimFrom)
  }
  const muzzle = hub.driver?.visible && hub.driver.userData.muzzle;
  if (muzzle) { hub.driver.updateMatrixWorld(true); muzzle.getWorldPosition(m) }
  else m.copy(cam.localToWorld(new THREE.Vector3(.18, -.15, -.6)));
  return m
}

function fire() {
  const p = shooter();
  if (!p || hub.flat || hub.wheel || hub.action?.interior.position || cool > 0) return;
  const w = gun();
  // Fists in the car: the gun is away and the trigger does nothing.
  if (p.car && w.melee) return;
  cool = w.cool;
  if (!flash) setupFx();
  const cam = hub.camera;
  let d, c;
  if (p.car) { carAim(); d = aimDir.clone(); c = aimFrom.clone(); if (w.sticky || w.grenade) c.y += .5 }
  else { d = cam.getWorldDirection(new THREE.Vector3()); c = cam.position }
  if (w.melee) return punchNpc(p, d);
  hub.action?.police.reportShot();
  p.aim = 2.5;
  if (w.rocket) return rocket(p, c, d, cam, w);
  // The UFO's beam runs for as long as the trigger is held (ufoBeam).
  if (w.beam) return;
  if (w.grenade) return grenade(p, c, d, cam);
  if (w.sticky) return stickyThrow(d, cam);
  const spread = w.spread * (1 - .5 * (p.aimK || 0)), m = muzzlePos(new THREE.Vector3(), cam), dir = new THREE.Vector3();
  let hit, last, victims = new Set(), carHits = 0;
  for (let i = 0; i < w.pellets; i++) {
    dir.set(d.x + (Math.random() - .5) * spread, d.y + (Math.random() - .5) * spread, d.z + (Math.random() - .5) * spread).normalize();
    const {t, victim, car} = march(p, c, dir, w.range + 6, true);
    if (car) { damageCar(car, w.dmg); carHits++ }
    hit = last = new THREE.Vector3(c.x + dir.x * t, c.y + dir.y * t, c.z + dir.z * t);
    const tr = tracers[i], pos = tr.geometry.attributes.position;
    pos.setXYZ(0, m.x, m.y, m.z); pos.setXYZ(1, hit.x, hit.y, hit.z); pos.needsUpdate = true; tr.visible = true;
    if (victim) { victims.add(victim); if (!victim.pushed) victim.pushed = {x: dir.x, z: dir.z} }
  }
  flash.position.copy(m); flash.visible = true; shotT = .06;
  puff.position.copy(last); puff.visible = true; puffT = .4;
  p.pitch += w.kick; shake = Math.max(shake, w.kick * 4 + .02);
  for (const v of victims) {
    const {x, z} = v.pushed, l = hypot(x, z) || 1; v.pushed = null;
    if(v.unit) {
      hub.action.police.damage(v,w.pellets>1 || w.zoom ? 2 : 1);
      continue;
    }
    // closer hits push harder (shotgun at point blank)
    const k = w.push * (w.pellets > 1 ? Math.max(.3, 1 - hypot(v.x - p.x, v.z - p.z) / w.range) * 1.6 : 1);
    topple(v, p); knock(v, x / l * k, z / l * k)
  }
  victims.size ? cry() : impact();
  if (carHits) thud();
  SFX[w.snd]()
}
// Puños: hit whoever is within 1.5 m in front.
function punchNpc(p, d) {
  hub.punchT = .25;
  SFX.punch();
  const l = hypot(d.x, d.z) || 1, fx = d.x / l, fz = d.z / l;
  for(const c of hub.action?.patrols||[]) {
    const n=c.officer;
    if(!n?.hp) continue;
    const dx=n.x-p.x,dz=n.z-p.z;
    if(hypot(dx,dz)<1.65 && dx*fx+dz*fz>0) return hub.action.police.damage(n,1);
  }
  for (const n of npcs) {
    if (!n.live || n.st === 1) continue;
    const dx = n.x - p.x, dz = n.z - p.z, dd = hypot(dx, dz);
    if (dd < 1.5 && (dd < .5 || (dx * fx + dz * fz) / dd > .5)) { topple(n, p); knock(n, fx * 6, fz * 6); return }
  }
  // Or the car in front.
  const car = carAt(carsNear(p.x, p.z, 8), p.x + fx * 1.1, (p.y ?? 0) + 1, p.z + fz * 1.1, .25);
  if (car) { damageCar(car, WEAPONS[0].dmg); thud() }
}
// Left button: pull the trigger (automatic weapons keep firing while held).
function trigger(on) {
  held = on;
  if (on) fire()
}

// ---- grenades: thrown in an arc, bounce once, blow up after 2.5 s ----
function grenade(p, c, d, cam) {
  if (!nadeGeo) { nadeGeo = new THREE.IcosahedronGeometry(.09, 1); nadeMat = new THREE.MeshBasicMaterial({color: 0x4d5a3a}) }
  let g = nades.find(o => !o.live);
  if (!g) {
    if (nades.length >= 4) return;
    const mesh = new THREE.Mesh(nadeGeo, nadeMat); mesh.frustumCulled = false; scene.add(mesh);
    g = {mesh, live: false, v: new THREE.Vector3(), t: 0, bounced: false}; nades.push(g)
  }
  muzzlePos(g.mesh.position, cam);
  g.v.set(d.x * 13, d.y * 13 + 4.5, d.z * 13);
  g.t = 0; g.bounced = false; g.live = g.mesh.visible = true;
  hub.throwT = .3;
  SFX.whoosh()
}
function stepNade(g, dt) {
  const pos = g.mesh.position, v = g.v, tr = hub.walker?.track ?? null;
  g.t += dt;
  if (g.t >= 2.5) { g.live = g.mesh.visible = false; explode(pos.x, pos.y, pos.z, 5); return }
  v.y -= 20 * dt;
  const ox = pos.x, oz = pos.z;
  pos.addScaledVector(v, dt);
  if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; v.x *= -.4; v.z *= -.4 }
  const gy = deckHeight(pos.x, pos.z, tr) + .09;
  if (pos.y <= gy) {
    pos.y = gy;
    if (!g.bounced && v.y < -1) { g.bounced = true; v.y *= -.4; v.x *= .6; v.z *= .6; thud() }
    else { v.y = 0; v.x *= Math.max(0, 1 - 6 * dt); v.z *= Math.max(0, 1 - 6 * dt) }
  }
}

// ---- sticky bombs: thrown, stick on contact, X detonates all of them ----
const stickies = [];
let stkGeo, stkMat, ledGeo, ledMat, stkOrder = 0;
function stickyThrow(d, cam) {
  if (!stkGeo) {
    stkGeo = new THREE.BoxGeometry(.18, .07, .13); stkMat = new THREE.MeshBasicMaterial({color: 0x3a3d40});
    ledGeo = new THREE.SphereGeometry(.025, 6, 4); ledMat = new THREE.MeshBasicMaterial({color: 0xff2010, fog: false})
  }
  let b = stickies.find(o => o.st === 0);
  if (!b) {
    if (stickies.length < 5) {
      const g = new THREE.Group(), led = new THREE.Mesh(ledGeo, ledMat);
      led.position.y = .05; g.add(new THREE.Mesh(stkGeo, stkMat), led);
      g.frustumCulled = false; scene.add(g);
      b = {g, led, st: 0, v: new THREE.Vector3(), t: 0, att: null, lx: 0, ly: 0, lz: 0, ord: 0, fuse: 0}; stickies.push(b)
    } else b = stickies.reduce((a, o) => o.ord < a.ord ? o : a)
  }
  muzzlePos(b.g.position, cam);
  if (!hub.walker) b.g.position.y += .5;
  b.v.set(d.x * 12, d.y * 12 + 4, d.z * 12);
  b.st = 1; b.t = 0; b.att = null; b.fuse = 0; b.ord = ++stkOrder; b.g.visible = true; b.led.visible = true;
  hub.throwT = .3;
  SFX.whoosh()
}
function stickAt(b, att) {
  b.st = 2; b.att = att; b.t = 0; beep();
  const pos = b.g.position;
  if (att === 'car') {
    const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - deckHeight(hub.x, hub.z, null)
  } else if (att?.street) {
    const c = att.street, a = c.a, dx = pos.x - c.x, dz = pos.z - c.z;
    b.lx = dx * cos(a) + dz * sin(a); b.lz = dx * sin(a) - dz * cos(a); b.ly = pos.y - c.matrix.elements[13]
  } else if (att) { b.lx = pos.x - att.x; b.ly = pos.y - att.y; b.lz = pos.z - att.z }
}
function stepSticky(dt) {
  const tr = hub.walker?.track ?? null;
  for (const b of stickies) {
    if (!b.st) continue;
    const pos = b.g.position;
    b.t += dt;
    if (b.st === 1) {
      if (b.t > 6) { b.st = 0; b.g.visible = false; continue }
      const v = b.v; v.y -= 20 * dt;
      const ox = pos.x, oz = pos.z;
      pos.addScaledVector(v, dt);
      if (insideBuilding(pos.x, pos.z, pos.y)) { pos.x = ox; pos.z = oz; stickAt(b, null); continue }
      let hit = false;
      for (const n of npcs) if (n.live && n.st !== 1 && Math.abs(n.x - pos.x) < .5 && Math.abs(n.z - pos.z) < .5 && pos.y > n.y && pos.y < n.y + 1.8) { stickAt(b, n); hit = true; break }
      if (hit) continue;
      const sc = carAt(carsNear(pos.x, pos.z, 6), pos.x, pos.y, pos.z, .1);
      if (sc) { stickAt(b, {street: sc}); continue }
      if (!hub.walker) {
        const a = hub.angle, dx = pos.x - hub.x, dz = pos.z - hub.z;
        if (Math.abs(dx * cos(a) + dz * sin(a)) < 1 && Math.abs(dx * sin(a) - dz * cos(a)) < 2.3 && pos.y - deckHeight(hub.x, hub.z, null) < 1.6) { stickAt(b, 'car'); continue }
      }
      const gy = deckHeight(pos.x, pos.z, tr) + .04;
      if (pos.y <= gy) { pos.y = gy; stickAt(b, null) }
    } else {
      const att = b.att;
      if (att === 'car') {
        const a = hub.angle;
        pos.set(hub.x + b.lx * cos(a) + b.lz * sin(a), deckHeight(hub.x, hub.z, null) + b.ly, hub.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att?.street) {
        const c = att.street, a = c.a;
        pos.set(c.x + b.lx * cos(a) + b.lz * sin(a), c.matrix.elements[13] + b.ly, c.z + b.lx * sin(a) - b.lz * cos(a));
        b.g.rotation.y = -a
      } else if (att) pos.set(att.x + b.lx, att.y + b.ly, att.z + b.lz);
      if (b.fuse > 0) {
        b.fuse -= dt;
        b.led.visible = true;
        if (b.fuse <= 0) { b.st = 0; b.g.visible = false; explode(pos.x, pos.y, pos.z, 8, att?.street && !att.street.dead ? att.street : null); continue }
      } else b.led.visible = (b.t % 1) < .12
    }
  }
}
// X: detonate every placed bomb, 80 ms apart; the oldest goes first.
function detonate() {
  const live = stickies.filter(b => b.st === 2 && !b.fuse).sort((a, b) => a.ord - b.ord);
  if (!live.length) return false;
  detClick();
  live.forEach((b, i) => b.fuse = .08 * (i + 1) + .1);
  return true
}

// ---- RPG ----
function rocket(p, c, d, cam, w = WEAPONS[weapon]) {
  if (!rocketGeo) {
    rocketGeo = [new THREE.CylinderGeometry(.06, .06, .7, 6).rotateX(PI / 2), new THREE.ConeGeometry(.06, .2, 6).rotateX(PI / 2).translate(0, 0, .45),
      new THREE.IcosahedronGeometry(.13, 0).translate(0, 0, -.42)];
    rocketMats = [new THREE.MeshBasicMaterial({color: 0x555a50}), new THREE.MeshBasicMaterial({color: 0x8a2a1a}), new THREE.MeshBasicMaterial({color: 0xffb040, fog: false})]
  }
  let r = rockets.find(o => !o.live);
  if (!r) {
    if (rockets.length >= 4) return;
    const g = new THREE.Group();
    rocketGeo.forEach((geo, i) => g.add(new THREE.Mesh(geo, rocketMats[i])));
    g.frustumCulled = false; scene.add(g);
    r = {g, live: false, dist: 0, dir: new THREE.Vector3()};
    rockets.push(r)
  }
  const m = muzzlePos(r.g.position, cam);
  const {t} = march(p, c, d, 150, false);
  r.dir.set(c.x + d.x * t - m.x, c.y + d.y * t - m.y, c.z + d.z * t - m.z);
  if (r.dir.lengthSq() < 1) r.dir.copy(d);
  r.dir.normalize();
  r.g.lookAt(m.x + r.dir.x, m.y + r.dir.y, m.z + r.dir.z);
  r.g.visible = r.live = true; r.dist = 0; r.R = w.R || 8; r.power = w.power;
  p.pitch += .03; shake = Math.max(shake, .12);
  launch()
}
function stepRocket(r, dt) {
  const pos = r.g.position, p = hub.walker;
  let left = 60 * dt;
  const cars = carsNear(pos.x, pos.z, left + 8);
  while (left > 0) {
    const s = Math.min(1, left); left -= s;
    pos.addScaledVector(r.dir, s); r.dist += s;
    const {x, y, z} = pos;
    let bang = r.dist > 150 || y <= deckHeight(x, z, p?.track ?? null) || insideBuilding(x, z, y) || (y < 1.5 && overWater(x, z));
    if(hub.action?.police.targetAt(x,y,z)) bang=true;
    if (!bang) for (const n of npcs) if (n.live && n.st !== 1 && Math.abs(n.x - x) < .6 && Math.abs(n.z - z) < .6 && y > n.y - .2 && y < n.y + 1.9) { bang = true; break }
    // A rocket that hits a car blows it up outright.
    const car = !bang && cars.length ? carAt(cars, x, y, z, .15) : null;
    if (bang || car) { r.live = r.g.visible = false; explode(x, y, z, r.R, car, r.power); return }
  }
  r.g.children[2].scale.setScalar(.8 + Math.random() * .6)
}
// power: hp taken from a car at the centre (falls off to the edge); direct:
// the car hit, destroyed outright.
function explode(x, y, z, R = 8, direct = null, power = R * 30) {
  for(const c of hub.action?.patrols||[]) {
    const n=c.officer;
    if(n?.hp && hypot(x-n.x,y-n.y,z-n.z)<R) hub.action.police.damage(n,2);
  }
  if (!blastGeo) blastGeo = new THREE.IcosahedronGeometry(1, 1);
  let b = blasts.find(o => !o.live);
  if (!b) {
    if (blasts.length >= 3) b = blasts[0];
    else {
      const fl = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0xffa030, transparent: true, depthWrite: false, fog: false}));
      const smoke = new THREE.Mesh(blastGeo, new THREE.MeshBasicMaterial({color: 0x6e6a62, transparent: true, depthWrite: false}));
      for (const o of [fl, smoke]) { o.frustumCulled = false; scene.add(o) }
      b = {fl, smoke, live: false, t: 0, x: 0, y: 0, z: 0}; blasts.push(b)
    }
  }
  Object.assign(b, {live: true, t: 0, x, y, z, sc: R / 8});
  b.fl.visible = b.smoke.visible = true;
  const P = hub.walker || {x: hub.x, z: hub.z}, dist = hypot(x - P.x, z - P.z);
  boom(Math.max(.3, 1 - dist / 200));
  if (dist < 25 * R / 8) shake = Math.max(shake, .5 * (1 - dist / 25) + .1);
  for (const n of npcs) {
    if (!n.live) continue;
    const dx = n.x - x, dz = n.z - z, dd = hypot(dx, dz);
    if (dd < R) {
      const k = (1 - dd / R) * 12 + 5, ux = dd > .1 ? dx / dd : 1, uz = dd > .1 ? dz / dd : 0;
      knock(n, ux * k, uz * k)
    } else if (dd < R * 3.75 && n.st === 0) { n.st = 2; n.t = 0; n.sp = 3.6; n.th = atan2(dx, dz) }
  }
  blastCars(x, y, z, R, direct, power);
  hub.police?.blastPlayer(x, y, z, R * .9)
}
hub.explode = explode;
function stepBlast(b, dt) {
  b.t += dt;
  const f = b.t / .35, s = b.t / 1.3;
  b.fl.visible = f < 1;
  if (f < 1) {
    b.fl.position.set(b.x, b.y, b.z); b.fl.scale.setScalar((1 + f * 6) * b.sc);
    b.fl.material.opacity = .9 * (1 - f)
  }
  if (s >= 1) { b.live = false; b.smoke.visible = false; return }
  b.smoke.position.set(b.x, b.y + s * 3 * b.sc, b.z); b.smoke.scale.setScalar((2 + s * 7) * b.sc);
  b.smoke.material.opacity = .55 * (1 - s)
}

export { detonate, updatePeds, trigger, cycleWeapon, selectWeapon, wheelKey, wheelMove, aimClick };
