import { cue } from './layers.js';
import { spatial } from './acoustics.js';
import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { sfxContext } from '../vehicle/engine.js';
import { scene } from './world.js';
import { lightAt, signals, zebrasAt } from './lanes.js';
import { signalPost } from '../roads/verge.js';

// What goes with the traffic: lit lamps on the traffic lights, people using
// the zebra crossings, and the horns and sirens of other cars.

// ---- traffic lights ----
// The posts are part of the streets (scene/streetlife.js) with their lamps
// painted; the one that is on is drawn over them, one draw call for all.
const COLOURS = {red: [1.6, .06, .03], amber: [1.7, .7, .03], green: [.05, 1.5, .45], off: [.012, .014, .016]};
let lamps = null, heads = [], shownAt = -1;
const M = new THREE.Matrix4(), C = new THREE.Color();
function buildLamps() {
  for (const g of signals) {
    const a = atan2(g.u, -g.v), one = g.s.flow ?? (g.s.route.oneWay ? 1 : 0);
    for (const e of one ? [1] : [1, -1]) {
      const post = signalPost(g.x, g.z, g.u, g.v, g.w, e);
      if (post) heads.push({g, e, x: post.x, z: post.z, a: e > 0 ? a : a + Math.PI})
    }
  }
  const disc = new THREE.CircleGeometry(.15, 10);
  lamps = new THREE.InstancedMesh(disc, new THREE.MeshBasicMaterial({fog: false, toneMapped: false}), max(1, heads.length * 3));
  lamps.frustumCulled = false;
  lamps.count = heads.length * 3;
  heads.forEach((h, i) => {
    const y = elevation(h.x, h.z);
    // Local z is the way the lamps face: back towards whoever arrives.
    for (let k = 0; k < 3; k++) {
      M.makeRotationY(-h.a).setPosition(h.x - sin(h.a) * .225, y + 2.42 + k * .36, h.z + cos(h.a) * .225);
      lamps.setMatrixAt(i * 3 + k, M); lamps.setColorAt(i * 3 + k, C.setRGB(...COLOURS.off))
    }
  });
  scene.add(lamps)
}
function showLights(clock, px, pz) {
  if (!lamps) buildLamps();
  // Four times a second is enough.
  if (clock - shownAt < .25) return;
  shownAt = clock;
  let near = false;
  heads.forEach((h, i) => {
    if (abs(h.x - px) > 320 || abs(h.z - pz) > 320) return;
    near = true;
    if (hub.walker && h.g.group.phases===1 && lightAt(h.g,clock)==='red' && hypot(h.g.x-hub.walker.x,h.g.z-hub.walker.z)<13)
      cue('pedestrian',[[1960,1630,.104,.019]],{pos:h.g,near:4,far:13,rest:.46});
    const now = lightAt(h.g, clock), on = {green: 0, amber: 1, red: 2}[now];
    for (let k = 0; k < 3; k++) lamps.setColorAt(i * 3 + k, C.setRGB(...COLOURS[k === on ? now : 'off']))
  });
  lamps.visible = near;
  if (near) lamps.instanceColor.needsUpdate = true
}

// ---- zebra crossings ----
// Now and then somebody on the pavement by a crossing uses it. They wait at
// the kerb until nothing is about to pass; the cars see them and stop.
const crossing = [];
let lookT = 0;
function crossStreets(dt, clock, cars, px, pz) {
  for (let i = crossing.length - 1; i >= 0; i--) {
    const w = crossing[i], {n, q} = w;
    if (!n.live || n.st !== 0 || n.mode !== 'cross') { if (n.mode === 'cross') n.mode = 'walk'; crossing.splice(i, 1); continue }
    q.busy = clock + .4; w.t += dt;
    n.mt = 9; n.th = w.th; n.y = elevation(n.x, n.z);
    if (w.wait) {
      n.v = 0;
      const coming = cars.some(c => c.v > 1.5 && abs(c.x - q.x) < 24 && abs(c.z - q.z) < 24 && (q.x - c.x) * sin(c.a) - (q.z - c.z) * cos(c.a) > -1 && hypot(c.x - q.x, c.z - q.z) < 3 + c.v * 1.5);
      const mine = !hub.walker && abs(hub.speed) > 2 && hypot(hub.x - q.x, hub.z - q.z) < 5 + abs(hub.speed) * 2;
      const light = q.light && lightAt(q.light, clock) !== 'red';
      if (!coming && !mine && !light && w.t > .8) w.wait = false; else if (w.t > 25) { n.mode = 'walk'; n.th += Math.PI; crossing.splice(i, 1) }
      continue
    }
    n.v = w.pace;
    if ((n.x - w.x) * sin(w.th) + (n.z - w.z) * cos(w.th) > 0) { n.mode = 'walk'; crossing.splice(i, 1) }
  }
  if ((lookT -= dt) > 0 || !hub.people) return;
  lookT = .6;
  if (crossing.length > 5) return;
  for (const list of zebrasAt.values()) for (const q of list) {
    if (abs(q.x - px) > 85 || abs(q.z - pz) > 85 || crossing.some(w => w.q === q) || Math.random() > .5) continue;
    const u = cos(q.a), v = sin(q.a), out = q.half + 1.1;
    for (const n of hub.people) {
      if (!n.live || n.st !== 0 || n.mode !== 'walk' || n.zone >= 0 || abs(n.x - q.x) > 14 || abs(n.z - q.z) > 14) continue;
      const side = (n.x - q.x) * u + (n.z - q.z) * v, e = side < 0 ? -1 : 1, x = q.x + e * u * out, z = q.z + e * v * out;
      if (hypot(n.x - x, n.z - z) > 3.2) continue;
      const X = q.x - e * u * (out + .8), Z = q.z - e * v * (out + .8);
      n.mode = 'cross';
      crossing.push({n, q, x: X, z: Z, th: atan2(X - n.x, Z - n.z), t: 0, wait: true, pace: 1.35 + Math.random() * .3});
      break
    }
  }
}

// ---- sound ----
let nextHorn = 0;
function toot(d, long = false, pos) {
  const ac = d < 75 && sfxContext();
  if (!ac || ac.currentTime < nextHorn) return;
  nextHorn = ac.currentTime + .14;
  const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter(), hz = 330 + Math.random() * 150, bursts = long ? [[0, .75]] : [[0, .13], [.21, .4]];
  f.type = 'lowpass'; f.frequency.value = 2100; g.gain.setValueAtTime(0, t);
  for (const [a, b] of bursts) { g.gain.linearRampToValueAtTime(.075, t + a + .015); g.gain.setValueAtTime(.075, t + b); g.gain.linearRampToValueAtTime(0, t + b + .05) }
  for (const m of [1, 1.26]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz * m; o.connect(f); o.start(t); o.stop(t + 1) }
  f.connect(g); g.connect(spatial(ac, 10, 75)(d, pos))
}
// One voice for the nearest siren: a continuous rising and falling sweep.
let siren = null;
function wail(d, pos) {
  const k = d === null ? 0 : +(d < 190);
  if (!siren) {
    if (k < .01) return;
    const ac = sfxContext();
    if (!ac) return;
    const o = ac.createOscillator(), sweep = ac.createOscillator(), depth = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 665; sweep.type = 'triangle'; sweep.frequency.value = .74; depth.gain.value = 216;
    f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0;
    sweep.connect(depth); depth.connect(o.frequency); o.connect(f); f.connect(g); const move = spatial(ac, 23, 190); g.connect(move(d, pos));
    o.start(); sweep.start();
    siren = {ac, o, sweep, g, move, idle: 0}
  }
  if (k) siren.move(d, pos);
  siren.g.gain.setTargetAtTime(.081 * k, siren.ac.currentTime, .12);
  siren.idle = k < .01 ? siren.idle + 1 : 0;
  if (siren.idle > 240) { siren.o.stop(); siren.sweep.stop(); siren.g.disconnect(); siren = null }
}

export { showLights, crossStreets, toot, wail };
