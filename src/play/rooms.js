import { hub } from '../core/hub.js';
import { interior as house } from '../districts/interior.js';
import { T } from '../scene/world.js';

// Interiors of the city: each is a small scene of its own, in metres, built the
// first time somebody walks in. While inside, only the room is drawn and the
// player's position in the city stays at the door. The house of the player
// (districts/interior.js) came first and keeps its own code behind the same API.
//
// addRoom({
//   id, name,             name: what the prompt says, "Entrar en <name>"
//   door: {x, z, r},      in the city, just outside the front; r: metres at which
//                         the prompt shows (3.4). Optional: yaw, where one looks
//                         on coming out (then only walking towards the front goes
//                         in, not passing by), and walk, metres at which it does (1.5)
//   start: {x, z, yaw},   where one appears; yaw 0 looks to -z, PI/2 to +x
//   exit: {x, z, r},      inside; the way out (start, 1.3). Optional walk:
//                         metres at which walking into it leaves without K
//   closed(),             a text when it cannot be entered now, or ''
//   build(kit),           fills the room, once
//   tick(dt, pos),        while inside; return true to keep drawing frames
//   floor(x, z, y),       height of the ground, for stairs and galleries (0)
//   enter(), leave()      optional
//   prompt(pos)           optional: [text, act] ahead of the spots, or null
//   key(k)                optional: a key pressed inside; true keeps it from the game
// })
// kit: scene, camera
//   box(x, y, z, w, h, d, colour, solid = true)   x, z centre; y underside.
//       All boxes of a room are one draw call.
//   add(object, solid)    any Object3D; solid: {x, z, w, d, y, h} blocks the way
//   wall(x, z, w, d, y = 0, h = 3)                blocks the way, draws nothing
//   spot(x, z, r, label, act)                     something to do; label may be
//       a function, and an empty text hides it
//
// addSet(def) is the same without a door: a place only seen in the scenes of the
// story (play/cinema.js), whose build leaves its workshop in this.t. Optional
// stage(options): dresses it for a scene, from the `stage` of the scene.
const RADIUS = .24, STEP = .4, HEAD = 1.7;
const rooms = [];
let here = null, pos = null, armed = true, last = null, going = null;
const veil = document.createElement('div');
veil.style.cssText = 'position:fixed;inset:0;z-index:4;background:#0a1416;opacity:0;pointer-events:none';
document.body.append(veil);
// Street names belong outside.
document.head.append(Object.assign(document.createElement('style'), { textContent: 'body.indoors #location{visibility:hidden}' }));
// The change of place happens behind a short black that clears by itself.
function blink() {
  veil.getAnimations().forEach(a => a.cancel());
  veil.animate([{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' })
}

export function addRoom(def) {
  const room = { floor: () => 0, ...def, solids: [], spots: [], scene: null };
  room.exit ||= { x: def.start.x, z: def.start.z, r: 1.3 };
  rooms.push(room);
  return room
}
const sets = [];
export function addSet(def) {
  const room = { floor: () => 0, name: def.id, start: { x: 0, z: 0 }, tick(dt, pos) { return this.t.tick(dt, pos) }, ...def, solids: [], spots: [], scene: null };
  sets.push(room);
  return room
}
// Something more in a set that other acts share: build(kit) runs after its own, and
// stage(options) too, with `this` the set. Nothing of the set itself is touched.
export function growSet(id, { build, stage }) {
  const room = sets.find(r => r.id === id), first = room.build, dress = room.stage; let grown = false;
  room.stage = function (o) { dress?.call(this, o); if (grown) stage.call(this, o) };
  room.build = function (kit) { first.call(this, kit); build.call(this, kit); grown = true; this.stage({}) }
}
// A room or a set by its name, built and ready to be filmed.
export function openSet(id) {
  const room = sets.find(r => r.id === id) || rooms.find(r => r.id === id);
  if (!room) throw Error('no set ' + id);
  if (!room.scene) build(room);
  if (!room.t) throw Error('set without workshop ' + id);
  return room
}
// Whether a point is inside something solid of a room: they are kept wider, for
// whoever walks; a camera only has to stay out of the thing itself.
export const inSolid = (room, x, y, z) => room.solids.some(([a, b, w, d, lo, hi]) => y > lo && y < hi && Math.abs(x - a) < w - RADIUS + .04 && Math.abs(z - b) < d - RADIUS + .04);
function build(room) {
  const scene = room.scene = new T.Scene(), items = [];
  room.camera = new T.PerspectiveCamera(70, 1, .035, 80);
  const kit = {
    scene, camera: room.camera,
    wall(x, z, w, d, y = 0, h = 3) { room.solids.push([x, z, w / 2 + RADIUS, d / 2 + RADIUS, y, y + h]) },
    box(x, y, z, w, h, d, colour, solid = true) { items.push([x, y + h / 2, z, w, h, d, colour]); if (solid) kit.wall(x, z, w, d, y, h) },
    add(object, solid) { scene.add(object); if (solid) kit.wall(solid.x, solid.z, solid.w, solid.d, solid.y, solid.h); return object },
    spot(x, z, r, label, act) { room.spots.push({ x, z, r, label, act }) }
  };
  room.build(kit);
  if (!items.length) return;
  const batch = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .85 }), items.length), m = new T.Matrix4(), c = new T.Color();
  items.forEach(([x, y, z, w, h, d, colour], i) => { batch.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z)); batch.setColorAt(i, c.set(colour)) });
  batch.frustumCulled = false;
  scene.add(batch)
}
export function enterRoom(room) {
  if (typeof room === 'string') room = rooms.find(r => r.id === room);
  if (!room || pos || !hub.walker) return false;
  if (!room.scene) build(room);
  // The save keeps the place in the city, so it is taken before going in.
  hub.saveRun?.();
  hub.trigger?.(false); hub.walker.aiming = false;
  blink();
  here = room; going = null;
  const s = room.start;
  pos = { x: s.x, z: s.z, y: room.floor(s.x, s.z, 0) };
  room.back = room.door.yaw ?? hub.walker.yaw + Math.PI;
  room.at = { who: hub.walker, x: hub.walker.x, z: hub.walker.z };
  hub.walker.yaw = s.yaw || 0; hub.walker.pitch = 0;
  document.body.classList.add('indoors');
  room.enter?.();
  return true
}
export function leaveRoom() {
  if (!pos) return;
  const room = here;
  here = pos = last = null; armed = false;
  document.body.classList.remove('indoors');
  // Taken elsewhere by a mission or a teleport: nothing to turn around.
  if (hub.walker && !moved(room)) { hub.walker.yaw = room.back; hub.walker.pitch = -.05 }
  blink();
  hub.keys = {};
  room.leave?.()
}
const moved = ({ at }) => hub.walker !== at.who || Math.hypot(at.who.x - at.x, at.who.z - at.z) > 1;
function move(x, z) {
  const y = here.floor(x, z, pos.y);
  if (Math.abs(y - pos.y) > STEP) return;
  if (here.solids.some(([a, b, w, d, lo, hi]) => Math.abs(x - a) < w && Math.abs(z - b) < d && hi > y + STEP && lo < y + HEAD && !(Math.abs(pos.x - a) < w && Math.abs(pos.z - b) < d))) return;
  pos.x = x; pos.z = z; pos.y = y
}
function step(dt) {
  if (!pos) return house.step(dt);
  const p = hub.walker, k = hub.keys;
  p.yaw += dt * 1.95 * (!!(k.arrowright || k.e) - !!(k.arrowleft || k.q));
  p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch + dt * 1.4 * (!!k.arrowup - !!k.arrowdown)));
  const f = !!k.w - !!k.s, s = !!k.d - !!k.a, v = dt * (k.shift ? 4.4 : 2.5) / Math.max(1, Math.hypot(f, s)), a = Math.sin(p.yaw), b = Math.cos(p.yaw);
  const X = pos.x, Z = pos.z;
  move(X + v * (s * b + f * a), pos.z);
  move(pos.x, Z + v * (s * a - f * b));
  // Straight on into the way out, not merely standing by it.
  const e = here.exit, o = e.walk && Math.hypot(e.x - pos.x, e.z - pos.z);
  if (e.walk && (f || s) && o < e.walk && Math.hypot(e.x - X, e.z - Z) > o - 1e-6 && ((e.x - X) * (s * b + f * a) + (e.z - Z) * (s * a - f * b)) > .6 * o) going = here
}
function render() {
  if (!pos) return house.render();
  const c = here.camera;
  c.aspect = hub.camera.aspect; c.updateProjectionMatrix();
  c.position.set(pos.x, pos.y + 1.62, pos.z);
  c.rotation.set(hub.walker.pitch, -hub.walker.yaw, 0, 'YXZ');
  hub.post.draw(here.scene, c, true)
}
const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < q.r;
// What K does: [text, act], or null when no room has anything to say.
export function roomPrompt(p) {
  if (pos) {
    const first = here.prompt?.(pos);
    if (first) return first;
    for (const s of here.spots) if (near(pos, s)) { const t = typeof s.label === 'function' ? s.label() : s.label; if (t) return [t, s.act] }
    return near(pos, here.exit) ? ['Salir', leaveRoom] : []
  }
  if (!hub.walker) return null;
  for (const r of rooms) {
    if (Math.hypot(p.x - r.door.x, p.z - r.door.z) > (r.door.r || 3.4)) continue;
    const no = hub.police.stars ? 'Cerrado mientras te busquen' : r.closed?.();
    return no ? [r.name + ' · ' + no] : ['Entrar en ' + r.name, () => enterRoom(r)]
  }
  return null
}
// Walking up to a door is enough to go in; after coming out one has to step
// away first. During a mission doors only open with K.
export function tickRooms(dt) {
  if (pos && (going || moved(here))) { leaveRoom(); return true }
  if (pos) return !!here.tick?.(dt, pos);
  const p = hub.walker;
  if (!p) { last = null; return false }
  const dx = last ? p.x - last.x : 0, dz = last ? p.z - last.z : 0, d = Math.hypot(dx, dz);
  last = { x: p.x, z: p.z };
  const r = rooms.find(r => Math.hypot(p.x - r.door.x, p.z - r.door.z) < (r.door.walk || 1.5));
  if (!r) armed = true;
  else if (armed && !hub.mode && !hub.wheel && !hub.story?.active && !hub.police.stars && p.speed > .5 && inward(r.door.yaw, dx, dz, d) && !r.closed?.()) enterRoom(r);
  return false
}
const inward = (yaw, dx, dz, d) => yaw === undefined || d > 1e-4 && (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d < -.5;
// Weapons stay put away indoors: neither the number keys nor the wheel change
// them, so nothing clicks out of sight.
addEventListener('keydown', e => {
  if (!pos || hub.mode || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (here.key?.(k) || /^[1-9]$/.test(k)) e.stopImmediatePropagation()
}, true);
document.addEventListener('wheel', e => { if (pos && !hub.mode) e.stopImmediatePropagation() }, { capture: true, passive: true });
// The same face as the house, so the rest of the game asks only one thing.
export const interior = {
  step, render, rooms,
  enter: house.enter,
  leave() { pos ? leaveRoom() : house.leave() },
  get room() { return here },
  get position() { return pos || house.position },
  get exit() { return pos ? near(pos, here.exit) : house.exit }
};
hub.enterRoom = enterRoom;
