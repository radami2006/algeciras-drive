import { hub } from '../core/hub.js';
import { PI, abs, atan2, bayRunway, cos, hypot, key, max, min, sin, tangerRunway } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { floorAt, freeSpot, insideBuilding, insideRing, insideWorld, noObstacles, obstacleCell, overWater, resolveMove, solids } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { T, box, cylinder, mesh, quad, scene } from '../scene/world.js';
import { hull } from '../scene/harbour.js';
import { yardFinish, wake as shipWake } from '../districts/puertovivo.js';
import { NEREA, crewMesh, seatCrew, uploadCrew } from '../scene/crew.js';
import { thud } from '../scene/sfx.js';

// Boats and light aircraft, the ways across the Strait besides the ferry.
// Each waits at its mooring or stand; the player takes it with the same key
// as a car and leaves it wherever they get out. While one is in use it is
// hub.craft and stands in for the car (hub.x, hub.z, hub.angle, hub.cy).
const toward = (v, to, step) => v < to ? min(to, v + step) : max(to, v - step);
const held = (...names) => names.some(k => hub.keys[k]) ? 1 : 0;
const notice = text => hub.teleportNotice?.(text);

// ---------------------------------------------------------------- models --
// Everything faces local -z, with y = 0 at the waterline or on the ground.
function assemble(build, moving = {}) {
  const group = new T.Group();
  build();
  const body = mesh(yardFinish);
  body.frustumCulled = false;
  group.add(body);
  for (const [name, [at, draw]] of Object.entries(moving)) {
    draw();
    const part = mesh(yardFinish);
    part.frustumCulled = false;
    part.position.set(...at);
    group.add(part);
    group.userData[name] = part
  }
  Object.assign(group.userData, { wheels: [], paint: new T.Color(), parts: {} });
  return group
}
const engine = z => {
  for (const x of z.length ? z[1] : [0]) {
    box(x, .55, z[0], .42, .75, .55, 0x1d2326);
    box(x, 1.24, z[0] + .02, .46, .14, .62, 0xd8d5ca);
    box(x, -.5, z[0] + .08, .16, 1.1, .3, 0x2a3033)
  }
};
// A tube along a path of [x, y, z], for the collar of an inflatable.
function pipe(path, r, colour, n = 7) {
  let last = null;
  path.forEach((p, i) => {
    const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const sx = (b[2] - a[2]) / l, sz = -(b[0] - a[0]) / l;
    const ring = Array.from({ length: n }, (_, k) => {
      const t = k * 2 * PI / n;
      return [p[0] + sx * r * cos(t), p[1] + r * sin(t), p[2] + sz * r * cos(t)]
    });
    if (last) for (let k = 0; k < n; k++) quad(last[k], ring[k], ring[(k + 1) % n], last[(k + 1) % n], colour, .9 + .1 * sin(k * 2 * PI / n));
    last = ring
  })
}
const MODELS = {
  // A long inflatable with three outboards: the fastest thing on the Strait.
  semirrigida: () => assemble(() => {
    hull(8.6, 2.1, -.05, .5, 0x3a4246, 0x23292c);
    for (const s of [-1, 1]) pipe([[s * 1.22, .55, 4.4], [s * 1.25, .55, 0], [s * 1.2, .58, -2.4], [s * .82, .68, -3.8], [s * .3, .8, -4.75], [0, .84, -4.95]], .31, 0x3c4549);
    box(0, .42, .4, 1.9, .06, 7.6, 0x6f7674);
    box(0, .46, .1, .85, .85, .75, 0x23292c);
    quad([-.42, 1.3, -.3], [.42, 1.3, -.3], [.36, 1.72, -.02], [-.36, 1.72, -.02], 0x4b6a74);
    for (const z of [1.05, 2.05]) { box(0, .46, z, .72, .5, .62, 0x15191b); box(0, .9, z + .34, .7, .5, .12, 0x15191b) }
    for (const s of [-1, 1]) for (const z of [2.75, 3.3]) box(s * .55, .46, z, .5, .52, .42, 0xb3352c);
    engine([4.65, [-.62, 0, .62]])
  }),
  // A day boat with a white hull and a windscreen.
  lancha: () => assemble(() => {
    hull(6.4, 2.35, -.05, .72, 0xf3f1ea, 0x1d6f78);
    box(0, .5, .7, 1.95, .06, 4.4, 0xb98d5c);
    box(0, .72, -1.55, 1.9, .16, 1.9, 0xf3f1ea);
    for (const s of [-1, 1]) box(s * 1.02, .62, .9, .18, .32, 4.2, 0xf3f1ea);
    box(.42, .52, -.42, .75, .62, .5, 0xe4e0d4);
    quad([-.95, .86, -.72], [.95, .86, -.72], [.8, 1.36, -.36], [-.8, 1.36, -.36], 0x5e8791);
    for (const s of [-1, 1]) box(s * .45, .52, .62, .55, .42, .55, 0xe9e4d6);
    box(0, .52, 2.3, 1.7, .4, .55, 0x1d6f78);
    engine([3.3, [0]])
  }),
  // A high-wing four-seater.
  avioneta: () => assemble(() => {
    const W = 0xf3f1ea, B = 0xc4532f;
    // Fuselage in stations: z, half width, bottom, top.
    const S = [[-3.05, .3, .92, 1.42], [-2.6, .5, .72, 1.6], [-1.35, .58, .66, 1.72], [-.75, .6, .66, 2.32], [1.1, .58, .72, 2.32], [1.9, .44, .9, 1.92], [4.6, .13, 1.32, 1.68]];
    for (let i = 1; i < S.length; i++) {
      const [z, w, b, t] = S[i - 1], [Z, U, D, H] = S[i], m = b + (t - b) * .42, M = D + (H - D) * .42;
      const cabin = i === 3 || i === 4 || i === 5;
      for (const s of [-1, 1]) {
        quad([s * w * .8, b, z], [s * w, m, z], [s * U, M, Z], [s * U * .8, D, Z], B, .95);
        quad([s * w, m, z], [s * w * .86, t, z], [s * U * .86, H, Z], [s * U, M, Z], cabin ? 0x3b5560 : W, .97)
      }
      quad([-w * .86, t, z], [w * .86, t, z], [U * .86, H, Z], [-U * .86, H, Z], i === 3 ? 0x3b5560 : W);
      quad([-w * .8, b, z], [w * .8, b, z], [U * .8, D, Z], [-U * .8, D, Z], B, .7)
    }
    quad([-.25, .92, -3.05], [.25, .92, -3.05], [.25, 1.42, -3.05], [-.25, 1.42, -3.05], 0x2b3134);
    // Door posts, wing, struts and tail.
    for (const s of [-1, 1]) for (const z of [-.7, .15, 1.05]) box(s * .56, 1.4, z, .07, .9, .09, W);
    box(0, 2.32, -.02, 10.8, .15, 1.5, W);
    for (const s of [-1, 1]) {
      box(s * 5.1, 2.33, -.02, .75, .17, 1.52, B);
      quad([s * .56, .9, -.1], [s * .56, .9, .08], [s * 2.7, 2.34, .08], [s * 2.7, 2.34, -.1], W);
      quad([s * .5, .8, .2], [s * .5, .8, .42], [s * 1.12, .32, .42], [s * 1.12, .32, .2], W);
      box(s * 1.16, 0, .3, .16, .46, .46, 0x17191b)
    }
    box(0, 0, -2.3, .14, .42, .42, 0x17191b);
    box(0, .35, -2.3, .07, .5, .07, 0xb9bcba);
    box(0, 1.52, 4.35, 3.5, .09, .85, W);
    quad([0, 1.6, 3.5], [0, 1.6, 4.85], [0, 2.95, 4.95], [0, 2.95, 4.35], B);
    box(0, 1.05, -3.12, .22, .22, .2, B)
  }, { prop: [[0, 1.16, -3.26], () => { box(0, -.95, 0, .13, 1.9, .05, 0x24282a) }] })
};
// The coastguard cutter: white and green, a wheelhouse forward and a mast.
MODELS.patrullera = () => assemble(() => {
  const W = 0xf1f2ee, G = 0x1f6b46, D = 0x22282b;
  hull(12.5, 3.5, -.1, 1.15, W, G);
  box(0, 1.1, .3, 3.05, .06, 10.6, 0x8b918f);
  for (const s of [-1, 1]) {
    box(s * 1.62, .72, .8, .1, .34, 9.6, G);
    for (let z = -4.4; z < 5.6; z += 1.4) box(s * 1.5, 1.15, z, .04, .62, .04, 0xc9cecb);
    box(s * 1.5, 1.74, .6, .04, .04, 9.8, 0xc9cecb)
  }
  box(0, 1.15, -.2, 2.3, 1.05, 3.5, W);
  box(0, 2.2, -.1, 2.1, .72, 2.9, D);
  box(0, 2.92, 0, 2.35, .13, 3.4, W);
  box(0, 1.35, -.2, 2.33, .26, 3.52, G);
  box(0, 3.05, .7, .12, 1.7, .12, 0xc9cecb);
  box(0, 3.75, .7, 1.5, .1, .2, W);
  box(0, 1.16, -4.1, .5, .55, .5, D); box(0, 1.62, -4.7, .1, .1, 1.5, D);
  box(0, 1.16, 3.6, 1.5, .5, 1.3, 0xd9772b)
});
hub.cutterModel = () => MODELS.patrullera();
const KINDS = {
  semirrigida: { name: 'Semirrígida', boat: true, length: 9.4, wide: 2.9, top: 46, pull: 7.5, turn: .95, cam: [11.5, 4.3], seat: [0, 1.02, .98] },
  lancha: { name: 'Lancha', boat: true, length: 6.8, wide: 2.4, top: 32, pull: 5.2, turn: 1.15, cam: [9.5, 3.7], seat: [.45, .7, .62] },
  avioneta: { name: 'Avioneta', boat: false, length: 8, wide: 2.4, top: 98, stall: 27, cam: [13.5, 4.8], seat: [-.28, 1.12, -.35] }
};

// ---------------------------------------------------------------- places --
// Water with room for a hull, clear of quays, moles and ships.
function wet(X, Z) {
  if (!insideWorld(X, Z) || !overWater(X, Z)) return false;
  for (const o of solids.get(key(X, Z, obstacleCell)) || noObstacles)
    if (o.type !== 'water' && !(o.disabled && o.type !== 'ramp') && o.p.length && X >= o.left && X <= o.right && Z >= o.top && Z <= o.bottom && insideRing(X, Z, o.p)) return false;
  return true
}
const room = (X, Z, r) => wet(X, Z) && [0, 1, 2, 3, 4, 5, 6, 7].every(i => wet(X + r * cos(i * PI / 4), Z + r * sin(i * PI / 4)));
// Dry ground beside a point where a person can stand.
function ashore(X, Z, from, to) {
  for (let r = from; r <= to; r += .7) for (let i = 0; i < 20; i++) {
    const u = X + r * cos(i * PI / 10), v = Z + r * sin(i * PI / 10);
    if (overWater(u, v) || insideBuilding(u, v)) continue;
    const hit = resolveMove(u, v, 0, true, true);
    if (hit && hypot(hit.x - u, hit.z - v) < .6) return hit
  }
  return null
}
// The nearest berth to a wanted point: afloat, with land a step away.
function berth(X, Z) {
  for (let r = 0; r < 420; r += 5) for (let i = 0, n = max(1, Math.round(r * 1.1)); i < n; i++) {
    const u = X + r * cos(i * 2 * PI / n), v = Z + r * sin(i * 2 * PI / n);
    if (!room(u, v, 3.6)) continue;
    const land = ashore(u, v, 4, 8);
    if (!land) continue;
    // Lie along the shore, bow to the open side.
    const out = atan2(u - land.x, land.z - v);
    let best = null;
    for (const a of [out + PI / 2, out - PI / 2, out]) {
      let d = 0;
      while (d < 90 && wet(u + sin(a) * d, v - cos(a) * d)) d += 6;
      if (!best || d > best.d + 25) best = { a, d }
    }
    return { x: u, z: v, a: best.a, land }
  }
  return null
}
const onRunway = ([x, z, X, Z], along, side) => {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l;
  return { x: x + u * along - v * side, z: z + v * along + u * side, a: atan2(u, -v) }
};
const back = ([x, z, X, Z]) => [X, Z, x, z];
const STANDS = [
  ['semirrigida', 'Llano Amarillo', -330, -300], ['lancha', 'El Saladillo', -330, 1230], ['lancha', 'Getares', -330, 3560],
  ['lancha', 'El Rinconcillo', -120, -3500], ['semirrigida', 'La Atunara', 9330, -4650], ['lancha', 'Gibraltar', 7560, -1500],
  ['semirrigida', 'Tánger', 1850, 15850], ['lancha', 'Playa de Tánger', 2700, 16750], ['lancha', 'Malabata', 6050, 16100],
  ['avioneta', 'Aeropuerto de Gibraltar', onRunway(bayRunway, 45, 12)],
  ['avioneta', 'Aeropuerto de Tánger', onRunway(back(tangerRunway), 60, 12)]
];
const fleet = [];
for (const [type, place, X, Z] of STANDS) {
  const kind = KINDS[type], home = kind.boat ? berth(X, Z) : { ...X };
  if (!home) { console.warn('no berth', place); continue }
  fleet.push({ type, kind, place, home, x: home.x, z: home.z, a: home.a, y: 0, model: null, pitch: 0, roll: 0, rpm: 900, phase: fleet.length * 1.7 })
}

const riders = crewMesh(1);
riders.count = 1;
const wake = new T.Mesh(shipWake.geometry, shipWake.material.clone());
wake.material.vertexShader = shipWake.material.vertexShader.replace('mix(20.,58.,q.y)', 'mix(3.4,11.,q.y)').replace('250.*power', '44.*power');
Object.assign(wake.material.uniforms, { ...shipWake.material.uniforms, power: { value: 0 }, time: { value: 0 } });
wake.frustumCulled = wake.visible = false;
wake.renderOrder = 4;
scene.add(wake);

hub.cutterWake = () => {
  const m = new T.Mesh(wake.geometry, wake.material.clone());
  m.material.vertexShader = wake.material.vertexShader.replace('mix(3.4,11.,q.y)', 'mix(4.6,15.,q.y)');
  Object.assign(m.material.uniforms, { ...wake.material.uniforms, power: { value: 0 }, time: { value: 0 } });
  m.renderOrder = 4; m.frustumCulled = false;
  return m
};
function dress(c) {
  if (!c.model) {
    c.model = MODELS[c.type]();
    c.model.rotation.order = 'YXZ';
    scene.add(c.model)
  }
  return c.model
}
function pose(c, t = 0) {
  if (!c.model) return;
  const bob = c.kind.boat ? sin(t * 1.4 + c.phase) : 0;
  c.model.position.set(c.x, (c.kind.boat ? .04 * bob : elevation(c.x, c.z)), c.z);
  c.model.rotation.set(.012 * bob, -c.a, c.kind.boat ? .03 * sin(t * 1.1 + c.phase) : 0)
}

// ---------------------------------------------------------------- taking --
// The craft a person at (px, pz) can reach.
hub.nearCraft = (px, pz) => {
  let best = null;
  for (const c of fleet) {
    if (c === hub.craft) continue;
    const dx = px - c.x, dz = pz - c.z, d = hypot(max(0, abs(dx * cos(c.a) + dz * sin(c.a)) - c.kind.wide / 2), max(0, abs(dz * cos(c.a) - dx * sin(c.a)) - c.kind.length / 2));
    if (d < (c.kind.boat ? 7 : 3) && (!best || d < best.d)) best = { car: c, d, src: 'craft' }
  }
  return best
};
hub.boardCraft = c => {
  const model = dress(c);
  hub.craft = c;
  hub.x = c.x; hub.z = c.z; hub.angle = c.a;
  hub.vehicleType = c.type;
  hub.hover = null;
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.carSkin = model;
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);
  hub.car.add(model);
  model.add(riders);
  seatCrew(riders, 0, null, c.kind.seat, NEREA);
  uploadCrew(riders);
  hub.car.scale.set(1, 1, 1);
  if (hub.view > 1) hub.view = 0;
  hub.carPassage = null;
  c.y = c.kind.boat ? 0 : elevation(c.x, c.z);
  c.v = c.slide = c.spin = c.vy = c.power = c.pitch = c.roll = 0;
  c.grounded = true;
  hub.cy = c.y;
  notice(c.kind.name + ' · ' + c.place)
};
// Out of the craft for good: another vehicle takes over. It goes home, or
// stays where it was left (leaveCraft).
hub.dropCraft = (at = null) => {
  const c = hub.craft;
  if (!c) return;
  hub.craft = null;
  hub.cy = null;
  hub.airborne = false;
  wake.visible = false;
  c.model.remove(riders);
  hub.car.remove(c.model);
  if (hub.carSkin === c.model) hub.carSkin = null;
  scene.add(c.model);
  moveTo(c, at)
};
// Leave it at a place where it can be used again, or send it home.
function moveTo(c, at) {
  const ok = at && (c.kind.boat ? room(at.x, at.z, 2) : !overWater(at.x, at.z) && c.grounded);
  const p = ok ? at : c.home;
  c.x = p.x; c.z = p.z; c.a = p.a;
  pose(c)
}
hub.leaveCraft = moveTo;
// R: back to the berth, with the player still on board.
hub.resetCraft = () => {
  const c = hub.craft;
  c.x = c.home.x; c.z = c.home.z; c.a = c.home.a;
  hub.speed = hub.steer = hub.orbit = 0;
  hub.boardCraft(c);
  hub.camAngle = hub.angle;
  if (!hub.flat) hub.lastChunk = null
};
// Where to step off: the shore if it is close, otherwise over the side.
hub.craftExit = () => {
  const c = hub.craft, side = c.kind.wide / 2 + .8;
  const spots = [ashore(hub.x, hub.z, side, c.kind.boat ? 8.5 : 5)];
  for (const s of [-1, 1]) spots.push({ x: hub.x + s * side * cos(hub.angle), z: hub.z + s * side * sin(hub.angle) });
  const p = c.kind.boat ? spots.find(q => q && (q === spots[0] || wet(q.x, q.z))) : spots[0];
  return p && { x: p.x, z: p.z, track: null }
};

// --------------------------------------------------------------- driving --
let clock = 0;
function look(dt) {
  if (hub.keys.w || hub.keys.a || hub.keys.d) hub.overview = null;
  const to = hub.overview ?? hub.angle + hub.orbit, d = atan2(sin(to - hub.camAngle), cos(to - hub.camAngle));
  hub.camAngle += d * min(1, dt * 5);
  hub.moved += abs(hub.speed) * dt
}
function sail(c, dt) {
  const k = c.kind, gas = held('w', 'arrowup') - held('s', 'arrowdown'), helm = held('d', 'arrowright') - held('a', 'arrowleft');
  hub.steer += (helm - hub.steer) * min(1, dt * 4);
  // Drag grows with speed, so the pull fades out at the top.
  const drag = k.pull * c.v * abs(c.v) / (k.top * k.top) + c.v * .06;
  c.v += ((gas > 0 ? k.pull + k.top * .06 : gas * k.pull * (c.v > 0 ? .8 : .3)) - drag - (hub.keys[' '] ? c.v * .5 : 0)) * dt;
  if (!gas && abs(c.v) < .15) c.v = 0;
  // The stern swings out: the hull keeps part of its old course.
  const grip = min(1, abs(c.v) / 7), rate = hub.steer * k.turn * grip * (1 - .45 * min(1, abs(c.v) / k.top)) * (c.v < 0 ? -1 : 1);
  c.spin += (rate - c.spin) * min(1, dt * 3);
  hub.angle += c.spin * dt;
  c.slide += c.spin * c.v * dt * .8;
  c.slide *= Math.exp(-dt * 1.7);
  const a = hub.angle, X = hub.x + (sin(a) * c.v - cos(a) * c.slide) * dt, Z = hub.z - (cos(a) * c.v + sin(a) * c.slide) * dt;
  const l = k.length / 2 - .3, w = k.wide / 2;
  const fits = (x, z, a) => [[0, -l], [w, -l * .4], [-w, -l * .4], [w, l], [-w, l]].every(([u, v]) => wet(x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)));
  if (fits(X, Z, a)) { hub.x = X; hub.z = Z; c.stuck = 0 }
  else {
    if (abs(c.v) > 6) { thud(); hub.story?.hit?.(abs(c.v)); if (abs(c.v) > 16) hub.police?.hurt?.(Math.round(abs(c.v) - 12)) }
    // Bounce off and swing the bow towards open water.
    c.v *= -.25; c.slide = 0; hub.angle -= c.spin * dt; c.spin = 0;
    c.stuck = (c.stuck || 0) + 1;
    for (let r = .3; r < 7; r += .5) {
      const out = Array.from({ length: 16 }, (_, i) => [hub.x + r * cos(i * PI / 8), hub.z + r * sin(i * PI / 8)]).find(q => fits(q[0], q[1], hub.angle));
      if (out) { const s = min(1, (r > 1 ? 2 : 20) * dt / r); hub.x += (out[0] - hub.x) * s; hub.z += (out[1] - hub.z) * s; break }
    }
  }
  hub.speed = c.v;
  const plane = min(1, max(0, c.v / k.top)), chop = min(1, abs(c.v) / 14);
  c.y = .16 * plane + sin(clock * 1.5) * .05 + chop * sin(clock * 7.3) * .05 + chop * sin(clock * 4.1 + 1) * .06;
  c.pitch += ((.13 * plane * (1.35 - plane) * (gas > 0 ? 1.6 : 1) + chop * .018 * sin(clock * 6.2)) - c.pitch) * min(1, dt * 4);
  c.roll += (-c.spin * plane * .38 + .02 * sin(clock * 1.2) - c.roll) * min(1, dt * 4);
  c.rpm = 900 + 4700 * min(1, abs(c.v) / k.top * .75 + (gas ? .25 : 0));
  hub.near = null
}

const G = 9.8, CEILING = 620;
function crash(c, hard) {
  const X = hub.x, Z = hub.z, y = c.y;
  c.v = c.vy = hub.speed = 0;
  if (hard) {
    hub.explode?.(X, y + 1, Z, 7, null, 90);
    hub.police?.hurt?.(100)
  }
  if (hard && (hub.police?.hp ?? 1) <= 0) return;
  // Afloat or thrown clear: the player goes on without the aircraft.
  hub.abandonCraft?.();
  notice(hard ? 'Avioneta destrozada' : 'Has caído al agua')
}
function fly(c, dt) {
  const k = c.kind, ground = max(0, groundAt(hub.x, hub.z));
  const gas = held('w') - held('s'), nose = held('e', 'arrowdown') - held('q', 'arrowup'), turn = held('d', 'arrowright') - held('a', 'arrowleft');
  c.power = max(0, min(1, c.power + gas * dt * .7));
  hub.steer += (turn - hub.steer) * min(1, dt * 3);
  const lift = min(1, (c.v / k.stall) ** 2);
  c.v += (7.6 * c.power - 7.6 * (c.v / k.top) ** 2 - .15 - G * .55 * sin(c.pitch) * (c.grounded ? 0 : 1)) * dt;
  if (c.grounded) c.v = toward(c.v, 0, dt * (hub.keys[' '] || gas < 0 && !c.power ? 9 : .5));
  c.v = max(0, c.v);
  // The nose follows the stick and comes back level when let go. Below
  // flying speed it drops, whatever the pilot does.
  const want = c.grounded ? (nose > 0 && c.v > k.stall * .85 ? .16 : 0) : nose * .42 - (1 - lift) * .55;
  c.pitch += (want - c.pitch) * min(1, dt * (nose || lift < 1 ? 1.5 : .9));
  c.roll += ((c.grounded ? 0 : -hub.steer * .85) - c.roll) * min(1, dt * 2);
  hub.angle += (c.grounded ? hub.steer * min(1, c.v / 6) * (c.v > 30 ? .25 : .7) : -Math.tan(c.roll) * 13 / max(24, c.v) * 1.5) * dt;
  const climb = c.v * sin(c.pitch) - (1 - lift) * 13;
  c.vy += (climb - c.vy) * min(1, dt * 2.2);
  // Air cushions the last metres, unless it is diving.
  if (!c.grounded && lift > .8 && c.pitch > -.32) c.vy = max(c.vy, -3 - (c.y - ground) * .7);
  const step = c.v * cos(c.pitch) * dt;
  let X = hub.x + sin(hub.angle) * step, Z = hub.z - cos(hub.angle) * step;
  if (!insideWorld(X, Z)) {
    X = hub.x; Z = hub.z;
    if (!c.edge) notice('Fin del mapa · Da la vuelta');
    c.edge = true
  } else if (c.edge && insideWorld(X + sin(hub.angle) * 200, Z - cos(hub.angle) * 200)) c.edge = false;
  if (c.grounded) {
    const hit = resolveMove(X, Z, hub.angle, false, false, null, 0);
    if (!hit) {
      if (overWater(X, Z)) { if (c.v > 6) { hub.x = X; hub.z = Z } return c.v > 6 ? crash(c, false) : void (c.v = hub.speed = 0) }
      c.v = 0
    } else {
      if (hit.contact && c.v > 22) return crash(c, true);
      if (hit.contact) c.v *= .4;
      hub.x = hit.x; hub.z = hit.z
    }
    const now = groundAt(hub.x, hub.z);
    c.y = now;
    if (c.pitch > .05 && lift > .85 || c.v > k.stall * 1.5) { c.grounded = false; c.vy = 1.5; c.y += .05 }
  } else {
    hub.x = X; hub.z = Z;
    c.y = min(CEILING, c.y + c.vy * dt);
    const floor = max(0, groundAt(X, Z));
    if (insideBuilding(X, Z, c.y) || insideBuilding(X, Z, c.y + 1.6)) return crash(c, true);
    if (c.y <= floor) {
      c.y = floor;
      if (overWater(X, Z)) return crash(c, c.vy < -14);
      const rise = (groundAt(X + sin(hub.angle) * 6, Z - cos(hub.angle) * 6) - floor) / 6 * c.v;
      if (c.vy - max(0, rise) < -9 || abs(c.roll) > .6) return crash(c, true);
      if (c.vy < -3.5) { thud(); hub.police?.hurt?.(Math.round(-c.vy * 2)) }
      c.grounded = true; c.vy = 0
    }
  }
  hub.speed = c.v;
  c.rpm = 1100 + 2300 * c.power;
  if (c.model.userData.prop) c.model.userData.prop.rotation.z += dt * (9 + 60 * c.power);
  hub.near = null
}
const groundAt = (X, Z) => overWater(X, Z) ? 0 : floorAt(X, Z, deckHeight(X, Z, null));
// Foam from amidships back, wider and longer with speed.
function trail(c) {
  wake.visible = c.v > 1.5;
  wake.material.uniforms.power.value = min(1, max(0, c.v / 22));
  wake.material.uniforms.time.value = clock % 100;
  wake.position.set(hub.x + sin(hub.angle) * .8, .2, hub.z - cos(hub.angle) * .8);
  wake.rotation.y = -hub.angle
}
hub.craftStep = dt => {
  const c = hub.craft;
  clock += dt;
  c.kind.boat ? sail(c, dt) : fly(c, dt);
  if (hub.craft !== c) return;
  hub.cy = c.y;
  hub.airborne = true;
  c.x = hub.x; c.z = hub.z; c.a = hub.angle;
  if (c.kind.boat) trail(c);
  look(dt)
};
const BANDS = [[6200, 'Bahía de Algeciras'], [13600, 'Estrecho de Gibraltar'], [99999, 'Bahía de Tánger']];
hub.seaName = (X, Z) => X > 8900 && Z < 5000 ? 'Mar de Alborán' : BANDS.find(b => Z < b[0])[1];

// ----------------------------------------------------------------- ferry --
// The regular line: walk or drive to the door of either terminal.
const PRICE = 40, ports = [
  { name: 'Algeciras', x: -94, z: 37, to: 1 }, { name: 'Tánger Ville', x: 1985, z: 15625, to: 0 }];
const curtain = document.createElement('div');
curtain.id = 'curtain';
curtain.innerHTML = '<h1></h1><p></p>';
document.body.append(curtain);
let inside = null, trip = false;
function crossing(from) {
  const to = ports[from.to];
  if (hub.action.cash < PRICE) return notice('El billete cuesta ' + PRICE + ' €');
  hub.action.cash -= PRICE;
  trip = true;
  hub.keys = {}; hub.speed = 0;
  curtain.children[0].textContent = from.name + ' – ' + to.name;
  curtain.children[1].textContent = 'Una hora de travesía';
  curtain.classList.add('on');
  hub.emit?.('ferry', { from: from.name, to: to.name });
  setTimeout(() => {
    if (hub.walker) {
      const p = freeSpot(to.x, to.z, 0, true);
      if (p) hub.teleport(p)
    } else hub.spawn(to.x, to.z, undefined, undefined, true);
    hub.setHour?.(hub.clock.hour + 1);
    inside = to;
    if (!hub.flat) hub.lastChunk = null;
    hub.invalidate();
    setTimeout(() => { curtain.classList.remove('on'); trip = false; notice(to.name) }, 2600)
  }, 900)
}
function terminals() {
  if (trip || hub.flight || hub.mode || hub.craft || !hub.story?.ask || hub.action?.interior.position) return;
  const p = hub.walker || hub, near = ports.find(q => hypot(p.x - q.x, p.z - q.z) < (q === inside ? 26 : 13));
  if (!near) { inside = null; return }
  if (near === inside || hub.police?.stars || hub.story.active || abs(hub.speed) > 4) return;
  inside = near;
  const to = ports[near.to];
  hub.story.ask('Terminal de ferris', 'Ferri a ' + to.name, 'Sale en unos minutos. Puedes embarcar a pie o con el coche.', [
    ['Embarcar', () => crossing(near), PRICE + ' €'], ['Quedarse en ' + near.name, null]])
}

// ------------------------------------------------------------ each frame --
hub.updateCraft = dt => {
  terminals();
  const p = hub.flight ? hub.camera.position : hub.walker || hub;
  let near = false;
  if (!hub.craft || hub.walker) clock += dt;
  for (const c of fleet) {
    const own = c === hub.craft, d = hypot(c.x - p.x, c.z - p.z);
    if (!own && d < 700) dress(c);
    if (c.model) c.model.visible = own ? c.model.visible : d < 900;
    if (!own && d < 300) { pose(c, clock); near = true }
  }
  const c = hub.craft;
  riders.visible = !!c && !hub.walker;
  if (c && c.kind.boat) {
    if (hub.walker) { c.v = 0; c.rpm = 900; c.y = .04 * sin(clock * 1.4); c.pitch *= .95; c.roll = .03 * sin(clock * 1.1); hub.cy = c.y }
    trail(c)
  }
  return near && !!hub.walker || !!c && c.kind.boat || trip
};
hub.fleet = fleet;
hub.ferryPorts = ports;
hub.afloat = room;
hub.wet = wet;
export { fleet, KINDS, berth };
