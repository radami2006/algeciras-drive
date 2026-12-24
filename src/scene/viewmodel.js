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
const HIP = {pistol: [.085, -.135, -.40], smg: [.10, -.155, -.34], long: [.105, -.150, -.31], rpg: [.15, -.075, -.24], throw: [.15, -.14, -.42], knife: [.17, -.155, -.40]};
const AIM = {pistol: -.42, smg: -.35, long: -.33, rpg: -.22, throw: -.40, knife: -.40};
let root, gun, handR, handL, armR, armL, fists, who = '', shown = false, material, info = null;
const S = {yaw: 0, pitch: 0, idle: 0, lens: 1, step: 0, thud: 0, fall: 0};
// What trails behind: the turn of the head, the pace of the legs, how far the
// gun is tucked in and how it floats in a jump. Each is a value and its speed.
const T = {x: [0, 0], y: [0, 0], pace: [0, 0], run: [0, 0], lift: [0, 0]};
// The knock of a shot: back, up, across and over, each a value and its speed.
const K = {z: [0, 0], x: [0, 0], y: [0, 0], r: [0, 0]}, side = [0, 0], turned = [0, 0]; let last = 9, count = 0;
function spring(q, k, c, dt) { for (let left = dt; left > 0; left -= .008) { const h = min(.008, left); q[1] += (-k * q[0] - c * q[1]) * h; q[0] += q[1] * h } return q[0] }
const parts = [0, 1, 2, 3].map(() => new THREE.Matrix4()), about = new THREE.Matrix4(), shift = new THREE.Matrix4();
// Ease t to its goal with no kink at either end. The step is exact, so the
// path is the same at any frame rate.
function trail(t, goal, w, dt) { const d = t[0] - goal, k = Math.exp(-w * dt), b = (t[1] + w * d) * dt; t[0] = goal + (d + b) * k; t[1] = (t[1] - w * b) * k; return t[0] }
const e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), v = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);

function part(g) { const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.renderOrder = 5; root.add(m); return m }
function build() {
  if (!root) { material = gunMaterial(true); material.uniforms.parts.value = parts; root = new THREE.Group(); root.visible = false; scene.add(root) }
  root.clear();
  const [skin, sleeve, trim] = LOOK[who = hub.hero || 'nerea'];
  gun = part(gunModel(1).geometry); handR = part(handGeometry(1, skin)); handL = part(handGeometry(-1, skin));
  armR = part(forearm(skin, sleeve, trim)); armL = part(armR.geometry);
  fists = [1, -1].map(() => part(fistGeometry(skin, sleeve)))
}
// A forearm from the wrist towards an elbow out of the picture.
function limb(arm, x, y, z, X, Y, W) { arm.position.set(x, y, z); arm.quaternion.setFromUnitVectors(Z, v.set(X - x, Y - y, W - z).normalize()) }
const viewInfo = (i, mods) => gunModel(i, mods).info;
// Slide, bolt, magazine, drum and lid: where each is now. since: seconds from
// the last shot, load: how far the reload has got. Returns how far back the
// slide or the pump is, from 0 to 1.
function work(info, w, load, st, fetch) {
  const {since, empty, racked} = st, act = info.act; let back = 0;
  if (act === 'slide' || act === 'bolt' || act === 'charge') { back = since < .025 ? 1 : max(0, 1 - (since - .025) / .055); if (load > 0) back = racked ? load < .84 ? act === 'charge' ? 0 : 1 : hump(load, .84, .90, .91, .96) : 0; else if (empty && act !== 'charge') back = 1; if (load > 0 && racked && act === 'charge') back = hump(load, .82, .88, .90, .95) }
  else if (act === 'pump') back = hump(since, .20, .31, .35, .48); else if (act === 'turn') back = load > 0 ? hump(load, .0, .1, .84, .95) : hump(since, .46, .60, .72, .92);
  parts[1].makeTranslation(0, act === 'turn' ? .012 * min(1, back * 4) : 0, (info.slide || 0) * back);
  if (w.id === 'revolver') { const c = hump(since, .02, .05, .12, .3); parts[1].makeTranslation(0, 0, .004 * c) }
  parts[2].makeTranslation(-.05 * fetch, -.42 * fetch, .10 * fetch);
  if (w.rocket && empty && load < .3) parts[2].makeScale(0, 0, 0);
  parts[3].identity();
  if (act === 'drum') {
    // Turned one place by every shot, or swung out to be filled.
    const n = w.id === 'revolver' ? 6 : 4, k = ease(clamp(since / .12)), a = (count - 1 + k) * 2 * PI / n + (load > 0 && n === 4 ? ease(load) * PI / 2 : 0), y = info.axis, out = n === 6 ? hump(load, .06, .18, .76, .88) : 0;
    parts[3].makeTranslation(-.036 * out, y - .012 * out, 0).multiply(about.makeRotationZ(a)).multiply(shift.makeTranslation(0, -y, 0))
  } else if (act === 'break') { const [y, z] = info.hinge; parts[3].makeTranslation(0, y, z).multiply(about.makeRotationX(-.62 * hump(load, .06, .20, .80, .90))).multiply(shift.makeTranslation(0, -y, -z)) }
  else if (info.lid) { const [y, z] = info.lid; parts[3].makeTranslation(0, y, z).multiply(about.makeRotationX(1.25 * hump(load, .06, .16, .78, .86))).multiply(shift.makeTranslation(0, -y, -z)) }
  return back
}
const ease = t => t * t * (3 - 2 * t), clamp = t => max(0, min(1, t)), within = (t, a) => max(-a, min(a, t)), hump = (t, a, b, c, d) => ease(clamp((t - a) / (b - a))) * (1 - ease(clamp((t - c) / (d - c))));

const pose1 = w => w.pose === 'pistol' || w.id === 'sawnoff';
// Draw it for this frame; true while something still moves.
function setView(dt, p, weapon, mods, load, draw) {
  const w = WEAPONS[weapon];
  // walkCamera hides the player's figure when the eye is in her head.
  const on = !!p && !hub.scoped && !hub.action?.interior.position && p.inside && !p.task && !p.hang && p.water === null && p.act !== 'roll' && !(hub.wheel && !weapon);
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
    trail(T.run, fast, 8, dt);
    // Each shot knocks it back and up, and it comes to rest past the middle.
    const st = hub.gunState(), J = w.jolt || 0;
    if (st.since < last && J) { count++; K.z[1] += 1.15 * J * (w.auto ? .8 : 1); K.x[1] += (pose1(w) ? 3.9 : 1.7) * J; K.y[1] += (sin(count * 2.4) * .8 + .2) * J; K.r[1] += -sin(count * 1.7) * 1.5 * J }
    last = st.since; spring(K.z, 400, 27, dt); spring(K.x, pose1(w) ? 260 : 330, 22, dt); spring(K.y, 300, 20, dt); spring(K.r, 280, 18, dt);
    // Stepping to the side leans it, and a quick turn rolls it over.
    const over = p.moving ? within((p.x - (S.px ?? p.x)) / dt * cos(p.yaw) + (p.z - (S.pz ?? p.z)) / dt * sin(p.yaw), 4) : 0; S.px = p.x; S.pz = p.z; trail(side, -over * .014, 8, dt); trail(turned, within(-turn * .03, .11), 10, dt)
  }
  // One sway to each side and two dips for every two steps.
  const run = T.run[0], pace = T.pace[0], sideways = sin(S.step), beat = cos(2 * S.step), breath = sin(S.idle * 1.7) * .0018 * calm;
  const swing = .0034 * min(6, pace) * (.65 + .35 * clamp((pace - 2.3) / 2.7)) * calm, bobX = swing * sideways, bobY = .42 * swing * beat, lagX = T.x[0] * calm, lagY = (T.y[0] + T.lift[0]) * calm;
  const bare = w.pose === 'fist', model = bare ? null : gunModel(weapon, mods);
  gun.visible = handR.visible = armR.visible = !bare; handL.visible = armL.visible = !bare;
  fists.forEach(f => f.visible = bare);
  if (bare) {
    const t = hub.punchT > 0 ? sin(PI * clamp(hub.punchT / .25)) : 0;
    fists.forEach((f, i) => { const s = i ? -1 : 1, on = (hub.punchHand || 0) === i ? t : 0; f.position.set(s * (.155 - .11 * on) + bobX + lagX, -.150 + .06 * on + bobY + swing * .8 * sideways * s + breath + lagY - .1 * draw - .08 * run, -.46 - .26 * on - swing * 1.2 * sideways * s); f.scale.x = s; e.set(.42 - .38 * on, s * (.30 - .12 * on), s * (-.35 - .9 * on)); f.quaternion.setFromEuler(e) });
    return true
  }
  info = model.info; gun.geometry = model.geometry; const st = hub.gunState();
  const pose = w.pose, H = HIP[pose], aimZ = AIM[pose] + (mods & 8 ? .02 : 0), throwing = hub.throwT > 0 ? 1 - hub.throwT / .3 : 0, empty = w.thrown && !hub.armoury.rounds[weapon];
  let x = H[0] * (1 - a) + (pose === 'rpg' ? .055 * a : 0), y = H[1] * (1 - a) - (w.thrown || w.melee ? .10 : info.sight) * a, z = H[2] * (1 - a) + aimZ * a;
  // Out of the way while running, down while drawn or loaded.
  const breaks = info.act === 'break' || info.act === 'drum' && !w.shells, dip = w.shells ? .35 * hump(load, 0, .35, .6, 1) + .5 * (load > 0) : hump(load, 0, .16, .80, 1), away = ease(clamp(draw));
  x += bobX + lagX - .05 * run + (w.shells ? 0 : .012 * dip); y += bobY + breath + lagY - .05 * run - .035 * dip - .30 * away; z += K.z[0] * (1 - .35 * a) + .05 * run + .02 * dip;
  e.set(.02 * calm - .28 * run + 1.1 * swing * cos(2 * S.step - .7) + K.x[0] * (1 - .68 * a) + (breaks ? -.18 : .30) * dip - .9 * away + (w.thrown ? -.35 - 1.1 * sin(PI * throwing) : 0), .06 * calm + .72 * run * (w.thrown ? 0 : 1) + .18 * dip + K.y[0] * (1 - .7 * a) - lagX * 1.2 + .9 * swing * sin(S.step - .5), (w.shells ? .35 : -.42) * dip - .10 * calm * (w.thrown ? 0 : 1) - .25 * run - 1.4 * swing * sin(S.step - .4) + K.r[0] * (1 - .6 * a) + (side[0] + turned[0]) * (1 - .75 * a));
  if (w.melee) {
    // A slash from the right shoulder across, or a lunge every third time.
    const t = hub.punchT > 0 ? 1 - hub.punchT / .25 : 0, s = sin(PI * clamp(t)), wave = hub.punchT > 0 ? cos(PI * clamp(t)) : 0;
    x += .10 * wave - .10 * s; y += .06 * wave + .05 * s; z -= .20 * s; e.x += .25 + .35 * wave; e.y += .30 + 1.0 * s; e.z += .5 - .9 * s
  }
  if (w.thrown) { y += .16 * sin(PI * throwing); z -= .22 * sin(PI * throwing); x -= .05 * throwing }
  gun.position.set(x, y, z); gun.quaternion.setFromEuler(e); gun.visible = !(empty || w.thrown && throwing > .45);
  handR.position.copy(gun.position); handR.quaternion.copy(gun.quaternion); handR.scale.setScalar(1);
  const at = (X, Y, W) => v.set(X, Y, W).applyQuaternion(gun.quaternion).add(gun.position), wrist = at(.024, -.034, .050).clone();
  limb(armR, wrist.x, wrist.y, wrist.z, .27 - .1 * a, -.42, .10);
  // The other hand: on the fore-end, or away to the belt for a magazine.
  const L = info.left; handL.visible = armL.visible = !!L; let grab = 0;
  if (L) {
    const fetch = w.shells ? hump(load, 0, .4, .55, .95) * (load > 0) : hump(load, .06, .30, .40, .62), work = !w.shells && load > 0 ? hump(load, .02, .10, .64, .80) : +(load > 0 && !!w.shells);
    grab = fetch; if (info.act === 'pump') S.back = hump(st.since, .20, .31, .35, .48) * info.slide; else S.back = 0;
    const m = info.mag, h = [L[0] + (m[2] !== undefined ? 0 : 0), L[1], L[2]]; h[0] += (-.004 - h[0]) * work; h[1] += (m[1] - h[1]) * work; h[2] += (m[0] - h[2]) * work + S.back;
    // After an empty magazine the same hand works the bolt.
    if (info.rack && load > 0 && st.racked) { const k = hump(load, .74, .83, .93, .99), pull = hump(load, .84, .90, .91, .96) * info.slide; h[0] += (info.rack[0] - h[0]) * k; h[1] += (info.rack[1] + .012 - h[1]) * k; h[2] += (info.rack[2] + pull - h[2]) * k }
    const g = at(...h).clone(); g.x += (-.16 - g.x) * fetch; g.y += (-.42 - g.y) * fetch; g.z += (-.30 - g.z) * fetch;
    const cup = pose === 'pistol' || mods & 4 && !w.shells;
    handL.position.copy(g); handL.quaternion.copy(gun.quaternion);
    if (pose === 'pistol') handL.quaternion.multiply(q.setFromEuler(e.set(.05, .35, -.12)));
    else if (!cup) { handL.quaternion.multiply(q.set(0, .7071, -.7071, 0)); handL.translateY(-.034) }
    const back = v.set(-.026, cup ? -.034 : -.035, .050).applyQuaternion(handL.quaternion).add(handL.position);
    limb(armL, back.x, back.y, back.z, -.30, -.46, -.02)
  }
  work(info, w, load, st, w.shells || breaks ? 0 : grab);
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
export { holdView, setView, viewInfo, viewMuzzle, viewShown };
