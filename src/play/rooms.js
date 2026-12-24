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
//                         the prompt shows (3.4)
//   start: {x, z, yaw},   where one appears; yaw 0 looks to -z, PI/2 to +x
//   exit: {x, z, r},      inside; the way out (start, 1.3)
//   closed(),             a text when it cannot be entered now, or ''
//   build(kit),           fills the room, once
//   tick(dt, pos),        while inside; return true to keep drawing frames
//   floor(x, z, y),       height of the ground, for stairs and galleries (0)
//   enter(), leave()      optional
// })
// kit: scene, camera
//   box(x, y, z, w, h, d, colour, solid = true)   x, z centre; y underside.
//       All boxes of a room are one draw call.
//   add(object, solid)    any Object3D; solid: {x, z, w, d, y, h} blocks the way
//   wall(x, z, w, d, y = 0, h = 3)                blocks the way, draws nothing
//   spot(x, z, r, label, act)                     something to do; label may be
//       a function, and an empty text hides it
const RADIUS = .24, STEP = .4, HEAD = 1.7;
const rooms = [];
let here = null, pos = null, armed = true;

export function addRoom(def) {
  const room = { floor: () => 0, ...def, solids: [], spots: [], scene: null };
  room.exit ||= { x: def.start.x, z: def.start.z, r: 1.3 };
  rooms.push(room);
  return room
}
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
  here = room;
  const s = room.start;
  pos = { x: s.x, z: s.z, y: room.floor(s.x, s.z, 0) };
  room.back = hub.walker.yaw;
  hub.walker.yaw = s.yaw || 0; hub.walker.pitch = 0;
  hub.keys = {};
  document.body.classList.add('indoors');
  room.enter?.();
  return true
}
export function leaveRoom() {
  if (!pos) return;
  const room = here;
  here = pos = null; armed = false;
  document.body.classList.remove('indoors');
  hub.walker.yaw = room.back + Math.PI; hub.walker.pitch = -.05;
  hub.keys = {};
  room.leave?.()
}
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
  move(pos.x + v * (s * b + f * a), pos.z);
  move(pos.x, pos.z + v * (s * a - f * b))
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
  if (pos) return !!here.tick?.(dt, pos);
  const p = hub.walker;
  if (!p) return false;
  const r = rooms.find(r => Math.hypot(p.x - r.door.x, p.z - r.door.z) < 1.1);
  if (!r) armed = true;
  else if (armed && !hub.mode && !hub.wheel && !hub.story?.active && !hub.police.stars && p.speed > .5 && !r.closed?.()) enterRoom(r);
  return false
}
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
