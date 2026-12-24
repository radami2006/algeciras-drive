import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { scene } from './world.js';
import { fistGeometry, forearm, gunMaterial, gunModel, handGeometry } from './gunmodels.js';

// The weapon as whoever carries it sees it: the model of gunmodels.js with
// two hands and forearms, hung from the camera. Its own fixed lens keeps the
// size the same however the camera zooms.
const {sin, cos, PI, min, max, tan} = Math, FOV = 52;
const LOOK = {nerea: [0xcf9470, 0xdba32c, 0xb9821c], saul: [0xd49a72, 0x2f6a48, 0x214c35]};
// Where the right hand sits, in metres from the eye: at the hip and aiming.
const HIP = {pistol: [.085, -.135, -.40], smg: [.10, -.155, -.34], long: [.105, -.150, -.31], rpg: [.15, -.075, -.24], throw: [.15, -.14, -.42]};
const AIM = {pistol: -.42, smg: -.35, long: -.33, rpg: -.22, throw: -.40};
let root, gun, handR, handL, armR, armL, fists, who = '', shown = false, material, info = null;
const S = {yaw: 0, pitch: 0, idle: 0, lens: 1, step: 0, thud: 0, fall: 0};
// What trails behind: the turn of the head, the pace of the legs, how far the
// gun is tucked in and how it floats in a jump. Each is a value and its speed.
const T = {x: [0, 0], y: [0, 0], pace: [0, 0], run: [0, 0], lift: [0, 0]};
// Ease t to its goal with no kink at either end. The step is exact, so the
// path is the same at any frame rate.
function trail(t, goal, w, dt) { const d = t[0] - goal, k = Math.exp(-w * dt), b = (t[1] + w * d) * dt; t[0] = goal + (d + b) * k; t[1] = (t[1] - w * b) * k; return t[0] }
const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);

function part(g) { const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = 5; root.add(m); return m }
function build() {
  if (!root) { material = gunMaterial(true); root = new THREE.Group(); root.visible = false; scene.add(root) }
  root.clear();
  const [skin, sleeve, trim] = LOOK[who = hub.hero || 'nerea'];
  gun = part(gunModel(1).geometry); handR = part(handGeometry(1, skin)); handL = part(handGeometry(-1, skin));
  armR = part(forearm(skin, sleeve, trim)); armL = part(armR.geometry);
  fists = [1, -1].map(() => part(fistGeometry(skin, sleeve)))
}
// A forearm from the wrist towards an elbow out of the picture.
function limb(arm, x, y, z, X, Y, W) { arm.position.set(x, y, z); arm.quaternion.setFromUnitVectors(Z, v.set(X - x, Y - y, W - z).normalize()) }
const ease = t => t * t * (3 - 2 * t), clamp = t => max(0, min(1, t)), within = (t, a) => max(-a, min(a, t)), hump = (t, a, b, c, d) => ease(clamp((t - a) / (b - a))) * (1 - ease(clamp((t - c) / (d - c))));

// Draw it for this frame; true while something still moves.
function setView(dt, p, weapon, mods, load, draw) {
  const w = WEAPONS[weapon];
  // walkCamera hides the player's figure when the eye is in her head.
  const on = !!p && !hub.flat && !hub.scoped && !hub.action?.interior.position && p.inside && !p.task && !p.hang && p.water === null && p.act !== 'roll' && !(hub.wheel && !weapon);
  if (!on) { if (root) root.visible = false; shown = false; return false }
  if (!root || who !== (hub.hero || 'nerea')) build();
  if (!shown) { S.yaw = p.yaw; S.pitch = p.pitch; S.thud = 0; for (const i in T) T[i].fill(0) }
  shown = root.visible = true;
  S.idle += dt;
  const k = p.aimK || 0, a = ease(clamp(k)), calm = 1 - .85 * a, kick = hub.gunKick || 0;
  if (dt > 0) {
    // The weapon trails a little behind the turn of the head.
    const turn = Math.atan2(sin(p.yaw - S.yaw), cos(p.yaw - S.yaw)) / dt, nod = (p.pitch - S.pitch) / dt; S.yaw = p.yaw; S.pitch = p.pitch;
    trail(T.x, within(-turn * .0117, .05), 11, dt); trail(T.y, within(-nod * .01, .04), 11, dt);
    // The gait follows the speed, not the name of the action, and stops in
    // the air. A landing gives a push that dies away.
    if (p.air) S.fall = p.vj; else if (S.fall) { S.thud = min(.05, max(0, -S.fall) * .007); S.fall = 0 }
    S.thud *= Math.exp(-dt * 8);
    trail(T.lift, p.air ? within(-p.vj * .005, .03) : -S.thud, 13, dt);
    const pace = trail(T.pace, p.moving && !p.air ? min(8, p.speed) : 0, 7, dt);
    S.step = (S.step + dt * (4 + .72 * pace)) % (2 * PI);
    // Tucked in for a sprint; a jump on the way keeps it so.
    const fast = p.aim > 0 || load ? 0 : p.air ? T.run[0] : .4 * ease(clamp((p.speed - 2.8) / 1.8)) + .6 * ease(clamp((p.speed - 5.4) / 1.6));
    trail(T.run, fast, 8, dt)
  }
  // One sway to each side and two dips for every two steps.
  const run = T.run[0], pace = T.pace[0], sideways = sin(S.step), beat = cos(2 * S.step), breath = sin(S.idle * 1.7) * .0018 * calm;
  const swing = .0034 * min(6, pace) * (.65 + .35 * clamp((pace - 2.3) / 2.7)) * calm, bobX = swing * sideways, bobY = .42 * swing * beat, lagX = T.x[0] * calm, lagY = (T.y[0] + T.lift[0]) * calm;
  const bare = !!w.melee, model = bare ? null : gunModel(weapon, mods);
  gun.visible = handR.visible = armR.visible = !bare; handL.visible = armL.visible = !bare;
  fists.forEach(f => f.visible = bare);
  if (bare) {
    const t = hub.punchT > 0 ? sin(PI * clamp(hub.punchT / .25)) : 0;
    fists.forEach((f, i) => { const s = i ? -1 : 1, on = (hub.punchHand || 0) === i ? t : 0; f.position.set(s * (.155 - .11 * on) + bobX + lagX, -.150 + .06 * on + bobY + swing * .8 * sideways * s + breath + lagY - .1 * draw - .08 * run, -.46 - .26 * on - swing * 1.2 * sideways * s); f.scale.x = s; e.set(.42 - .38 * on, s * (.30 - .12 * on), s * (-.35 - .9 * on)); f.quaternion.setFromEuler(e) });
    return true
  }
  info = model.info; gun.geometry = model.geometry;
  const pose = w.pose, H = HIP[pose], aimZ = AIM[pose] + (mods & 8 ? .02 : 0), throwing = hub.throwT > 0 ? 1 - hub.throwT / .3 : 0, empty = w.thrown && !hub.armoury.rounds[weapon];
  let x = H[0] * (1 - a) + (pose === 'rpg' ? .055 * a : 0), y = H[1] * (1 - a) - (w.thrown ? .10 : info.sight) * a, z = H[2] * (1 - a) + aimZ * a;
  // Out of the way while running, down while drawn or loaded.
  const dip = w.shells ? .35 * hump(load, 0, .35, .6, 1) + .5 * (load > 0) : hump(load, 0, .16, .80, 1), away = ease(clamp(draw));
  x += bobX + lagX - .05 * run + (w.shells ? 0 : .012 * dip); y += bobY + breath + lagY - .05 * run - .035 * dip - .30 * away; z += .055 * kick * (pose === 'pistol' ? .8 : 1) + .05 * run + .02 * dip;
  e.set(.02 * calm - .28 * run + 1.1 * swing * cos(2 * S.step - .7) + .16 * kick * (pose === 'pistol' ? .85 : .32) * (1 - .55 * a) + .30 * dip - .9 * away + (w.thrown ? -.35 - 1.1 * sin(PI * throwing) : 0), .06 * calm + .72 * run * (w.thrown ? 0 : 1) + .18 * dip - lagX * 1.2 + .9 * swing * sin(S.step - .5), (w.shells ? .35 : -.42) * dip - .10 * calm * (w.thrown ? 0 : 1) - .25 * run - 1.4 * swing * sin(S.step - .4) + sin(S.idle * 41) * .012 * kick);
  if (w.thrown) { y += .16 * sin(PI * throwing); z -= .22 * sin(PI * throwing); x -= .05 * throwing }
  gun.position.set(x, y, z); gun.quaternion.setFromEuler(e); gun.visible = !(empty || w.thrown && throwing > .45);
  handR.position.copy(gun.position); handR.quaternion.copy(gun.quaternion); handR.scale.setScalar(1);
  const at = (X, Y, W) => v.set(X, Y, W).applyQuaternion(gun.quaternion).add(gun.position), wrist = at(.024, -.034, .050).clone();
  limb(armR, wrist.x, wrist.y, wrist.z, .27 - .1 * a, -.42, .10);
  // The other hand: on the fore-end, or away to the belt for a magazine.
  const L = info.left; handL.visible = armL.visible = !!L;
  if (L) {
    const fetch = w.shells ? hump(load, 0, .4, .55, .95) * (load > 0) : hump(load, .06, .30, .40, .62), work = !w.shells && load > 0 ? hump(load, .02, .10, .64, .80) : +(load > 0 && !!w.shells);
    const m = info.mag, h = [L[0] + (m[2] !== undefined ? 0 : 0), L[1], L[2]]; h[0] += (-.004 - h[0]) * work; h[1] += (m[1] - h[1]) * work; h[2] += (m[0] - h[2]) * work;
    const g = at(...h).clone(); g.x += (-.16 - g.x) * fetch; g.y += (-.42 - g.y) * fetch; g.z += (-.30 - g.z) * fetch;
    const cup = pose === 'pistol' || mods & 4 && !w.shells;
    handL.position.copy(g); handL.quaternion.copy(gun.quaternion);
    if (pose === 'pistol') handL.quaternion.multiply(q.setFromEuler(e.set(.05, .35, -.12)));
    else if (!cup) { handL.quaternion.multiply(q.set(0, .7071, -.7071, 0)); handL.translateY(-.034) }
    const back = v.set(-.026, cup ? -.034 : -.035, .050).applyQuaternion(handL.quaternion).add(handL.position);
    limb(armL, back.x, back.y, back.z, -.30, -.46, -.02)
  }
  return true
}
const viewShown = () => shown;
// Hang it from the camera once walkCamera has moved it for this frame: placed
// any earlier, it would be a frame's run behind the eye.
function holdView() {
  if (!root?.visible) return;
  const cam = hub.camera;
  root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
  material.uniforms.lens.value = S.lens = tan(cam.fov * PI / 360) / cam.zoom / tan(FOV * PI / 360)
}
// The muzzle in the world, or with `port` where the brass comes out, moved
// to where this lens puts it on the screen.
function viewMuzzle(m, port = false) {
  if (!info) return m.copy(hub.camera.position);
  if (port && info.port) m.set(...info.port); else m.set(0, info.y, info.muzzle - .02);
  m.applyQuaternion(gun.quaternion).add(gun.position); if (port) m.multiplyScalar(1.7); m.x *= S.lens; m.y *= S.lens;
  return m.applyQuaternion(hub.camera.quaternion).add(hub.camera.position)
}
export { holdView, setView, viewMuzzle, viewShown };
