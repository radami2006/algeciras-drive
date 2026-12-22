import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { cos, hypot, sin } from '../core/network.js';
import { scene } from './world.js';
import { streetKinds } from '../vehicle/kinds.js';
import { trafficCars, knock, loosen } from './traffic.js';

// Car damage. Every street car, parked or in traffic, has hit points. Shots
// wear them down; a badly hit car smokes from the bonnet, then catches fire
// and blows up a few seconds later. Explosions hurt every car around them,
// so one wreck can set off the next. A rocket or a sticky bomb on the car
// destroys it at once. The wreck is thrown up, lands burnt black and burns
// for a while; it can be pushed about but never driven again.
const SMOKE_AT = .45, FIRE_AT = .2, FUSE = 4.5, BURN = 22;
const damaged = new Set(), pending = [];

// Police units (play/police.js) carry their own box: hw, hl and h.
const half = c => c.hl ?? (streetKinds[c.kind]?.length ?? 4.4) / 2;
const tall = c => c.h ?? 1.5 * (streetKinds[c.kind]?.tall ?? 1);
const baseY = c => c.matrix.elements[13];
const fullHp = c => c.T?.hp ?? ((streetKinds[c.kind]?.tall ?? 1) > 1.2 ? 140 : 100);
// The police units chasing the player can be shot up too.
const patrols = () => hub.police?.units || [];
const isPatrol = c => patrols().includes(c);
// Crimes count only for what the player blows up, not the police's shells.
const blame = kind => { if (hub.police?.blame !== false) hub.police?.crime(kind) };

// Street cars within r of (x, z): the parked ones around the player that
// have a street model, and the moving or loose ones.
function carsNear(x, z, r) {
  const out = [];
  for (const c of hub.parkedNear?.() || []) if (Math.abs(c.x - x) < r && Math.abs(c.z - z) < r) out.push(c);
  for (const c of trafficCars) if (Math.abs(c.x - x) < r && Math.abs(c.z - z) < r) out.push(c);
  for (const c of patrols()) if (Math.abs(c.x - x) < r && Math.abs(c.z - z) < r) out.push(c);
  return out
}
// Is the point inside the car's box? pad widens it (a rocket's radius).
function inside(c, x, y, z, pad = 0) {
  const by = baseY(c);
  if (y < by - pad || y > by + tall(c) + pad) return false;
  const dx = x - c.x, dz = z - c.z;
  return Math.abs(dx * cos(c.a) + dz * sin(c.a)) < (c.hw ?? .95) + pad && Math.abs(dx * sin(c.a) - dz * cos(c.a)) < half(c) + pad
}
function carAt(list, x, y, z, pad) {
  for (const c of list) if (!c.dead && inside(c, x, y, z, pad)) return c;
  return null
}

// Take hp off a car; at zero it blows up (now, or a moment later when the
// blast of another car set it off).
function damageCar(c, amount, delay = 0) {
  if (c.dead) return;
  c.hp ??= fullHp(c);
  c.hp -= amount;
  damaged.add(c);
  if (c.hp <= 0) {
    c.hp = 0;
    if (delay) { if (!pending.some(p => p.c === c)) pending.push({c, t: delay}) }
    else destroyCar(c)
  } else if (c.hp < fullHp(c) * FIRE_AT && c.fuse == null) c.fuse = FUSE
}

function destroyCar(c) {
  if (c.dead || c.gone) return;
  // A parked car leaves its spot and becomes a loose body first.
  let o = c;
  if (isPatrol(c)) {
    damaged.delete(c);
    // A patrol car leaves a wreck; the rest burn where they are (police.js).
    if (!hub.police.destroyed(c)?.wreck) { hub.explode?.(c.x, baseY(c) + .8, c.z, 7, null, 90); return }
    o = loosen(c.kind, 0xffffff, c.x, c.z, c.a)
  } else {
    if (!trafficCars.includes(c)) o = hub.unpark(c);
    blame('car')
  }
  o.dead = true; o.crew = null; o.hp = 0; o.fuse = null; o.loose = true; o.knocked = 1e9;
  o.burn = BURN;
  // Negative paint marks the instance as burnt in the street car shader.
  o.color.setRGB(-1, -1, -1);
  damaged.add(o);
  const y = baseY(o) + .8;
  knock(o, o.vx * .5 + (Math.random() - .5) * 3, o.vz * .5 + (Math.random() - .5) * 3, (Math.random() - .5) * 3, 4.5 + Math.random() * 2, (Math.random() - .5) * 2);
  hub.explode?.(o.x, y, o.z, 7, null, 90)
}

// An explosion at (x, y, z) of radius R: cars nearby lose hp the nearer
// they are and are shoved away; direct (the car the rocket or bomb hit) is
// destroyed outright.
function blastCars(x, y, z, R, direct, power) {
  // Armoured units (tanks, helicopters) take a heavy hit instead.
  if (direct) direct.armour ? damageCar(direct, 350) : destroyCar(direct);
  const reach = R + 2.5;
  for (const c of carsNear(x, z, reach + 3)) {
    if (c === direct) continue;
    const dx = c.x - x, dz = c.z - z, d = Math.max(0, hypot(dx, dz) - 1);
    if (d >= reach) continue;
    const k = 1 - d / reach;
    if (!c.dead) damageCar(c, power * k, .15 + Math.random() * .3);
    // Thrown away from the blast; a parked car comes off its spot.
    if (k > .35 && !isPatrol(c)) {
      const body = trafficCars.includes(c) ? c : c.dead ? null : hub.unpark(c);
      if (!body) continue;
      const l = hypot(dx, dz) || 1, push = k * 9;
      knock(body, body.vx + dx / l * push, body.vz + dz / l * push, (Math.random() - .5) * 2 * k, k > .6 ? k * 4 : 0, (Math.random() - .5) * 2)
    }
  }
}
function swapPending(from, to) { for (const p of pending) if (p.c === from) p.c = to }
// A parked car shoved off its spot keeps its damage on the loose body.
hub.carMoved = (from, to) => {
  if (!damaged.has(from)) return;
  damaged.delete(from);
  if (to) { to.hp = from.hp; to.fuse = from.fuse; damaged.add(to); swapPending(from, to) }
};

// ---- smoke and flames: a small pool of puffs ----
const puffs = [];
let puffGeo;
function puff(x, y, z, fire, size) {
  puffGeo ??= new THREE.IcosahedronGeometry(1, 0);
  let p = puffs.find(o => !o.live);
  if (!p) {
    if (puffs.length >= 70) return;
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({transparent: true, depthWrite: false}));
    m.frustumCulled = false; scene.add(m);
    p = {m, live: false}; puffs.push(p)
  }
  p.fire = fire;
  p.m.material.color.setHex(fire ? (Math.random() < .5 ? 0xff7a1a : 0xffb83a) : (size > .5 ? 0x2b2926 : 0x5d5a55));
  p.m.material.fog = !fire;
  p.m.position.set(x + (Math.random() - .5) * .4, y, z + (Math.random() - .5) * .4);
  p.m.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  p.size = size; p.t = 0; p.max = fire ? .45 + Math.random() * .3 : 1.6 + Math.random();
  p.vy = fire ? 1.6 : 1.1; p.live = p.m.visible = true
}
hub.smoke = puff;
function stepPuffs(dt) {
  for (const p of puffs) {
    if (!p.live) continue;
    p.t += dt;
    const k = p.t / p.max;
    if (k >= 1) { p.live = p.m.visible = false; continue }
    p.m.position.y += p.vy * dt;
    p.m.position.x += .35 * dt;
    p.m.scale.setScalar(p.size * (p.fire ? 1 - k * .6 : .5 + k * 1.6));
    p.m.material.opacity = (p.fire ? .9 : .55) * (1 - k)
  }
}

// Bonnet point of a car (its nose is local -Z).
function bonnet(c, out) {
  const l = half(c) * .6;
  out.x = c.x + sin(c.a) * l; out.z = c.z - cos(c.a) * l; out.y = baseY(c) + tall(c) * .75
}
const spot = {x: 0, y: 0, z: 0};
let emit = 0;
// Returns true while anything is smoking or burning.
function updateWrecks(dt) {
  // Units that left the chase take their damage with them.
  for (const c of damaged) if (c.gone) damaged.delete(c);
  for (let i = pending.length - 1; i >= 0; i--) {
    const p = pending[i];
    p.t -= dt;
    if (p.t <= 0) { pending.splice(i, 1); destroyCar(p.c) }
  }
  emit += dt;
  const tick = emit > .06;
  if (tick) emit = 0;
  const P = hub.walker || {x: hub.x, z: hub.z}, parked = hub.parkedNear?.() || [];
  for (const c of damaged) {
    // Gone: driven away from, or taken over by the player.
    if (!trafficCars.includes(c) && !parked.includes(c) && !isPatrol(c)) { damaged.delete(c); continue }
    if (c.fuse != null && !c.dead) {
      c.fuse -= dt;
      if (c.fuse <= 0) { destroyCar(c); continue }
    }
    if (c.dead) {
      c.burn -= dt;
      if (c.burn <= -30) { damaged.delete(c); continue }
    }
    if (!tick || hypot(c.x - P.x, c.z - P.z) > 150) continue;
    if (c.dead) {
      const y = baseY(c) + .6;
      if (c.burn > 0) {
        for (let k = 0; k < 2; k++) puff(c.x + (Math.random() - .5) * 1.4, y, c.z + (Math.random() - .5) * 2.4, true, .55 + Math.random() * .4);
        puff(c.x, y + 1, c.z, false, .9)
      } else if (Math.random() < .3) puff(c.x, y, c.z, false, .7)
    } else {
      const f = c.hp / fullHp(c);
      bonnet(c, spot);
      if (f < SMOKE_AT && Math.random() < 1.3 - f * 2) puff(spot.x, spot.y, spot.z, false, f < FIRE_AT ? .6 : .35);
      if (c.fuse != null) puff(spot.x, spot.y - .1, spot.z, true, .35 + Math.random() * .25)
    }
  }
  stepPuffs(dt);
  return damaged.size > 0 || pending.length > 0 || puffs.some(p => p.live)
}

export { carsNear, carAt, damageCar, destroyCar, blastCars, updateWrecks };
