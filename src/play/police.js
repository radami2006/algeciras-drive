import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { nearest, junctions, index } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { insideBuilding } from '../core/roam.js';
import { scene } from '../scene/world.js';
import { streetKinds, makeSkin } from '../scene/streetcars.js';
import { randomCrew } from '../scene/crew.js';
import { pistol, rifle, launch } from '../scene/sfx.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

// The search level: crimes raise the heat, the heat sets the
// stars (0-7) and the stars set who comes after the player. Crimes against
// civilians only go as far as three stars; past that the heat only rises by
// fighting the police, and seven stars take a lot of dead units.
//   1-2  patrol cars that try to arrest the player
//   3    more patrols, they shoot, a police helicopter
//   4    SWAT vans
//   5    army jeeps and a gunship firing rockets
//   6    tanks
//   7    flying saucers with a beam that blows up whatever it touches
// Ground units drive the street network (A* over the junctions) and go
// straight for the player once in sight. Out of sight of every unit for a
// while, the player escapes and the heat goes.
const NEED = [0, 1, 5, 12, 24, 40, 62, 90];
const CIVIL_CAP = NEED[4] - .01;
const HEAT = {jack: 1.5, shot: .5, hit: 1.5, kill: 3, car: 2, cop: 9, patrol: 7, swat: 10, jeep: 10, patrullera: 12, heli: 18, gunship: 22, tank: 25, ufo: 30};
const ROSTER = [{}, {patrol: 1}, {patrol: 2}, {patrol: 3, heli: 1}, {patrol: 2, swat: 2, heli: 1},
  {swat: 2, jeep: 2, heli: 1, gunship: 1}, {jeep: 2, tank: 2, gunship: 2}, {tank: 1, gunship: 1, ufo: 2}];
// What comes after somebody out on the water.
const FLEET = [{}, {patrullera: 1}, {patrullera: 2}, {patrullera: 2, heli: 1}, {patrullera: 3, heli: 1}, {patrullera: 3, heli: 1, gunship: 1}, {patrullera: 3, gunship: 2}, {patrullera: 2, gunship: 1, ufo: 2}];
const afloat = () => hub.craft?.kind.boat || hub.walker?.water != null;
// hw, hl, h: half width, half length and height of the hit box.
const TYPES = {
  patrol: {speed: 24, hp: 100, hw: .95, hl: 2.25, h: 1.5, gun: {range: 28, dmg: 3, every: 1.4, from: 3}, arrests: true},
  swat: {speed: 22, hp: 220, hw: 1.05, hl: 2.6, h: 2.2, gun: {range: 32, dmg: 4, every: .8}},
  jeep: {speed: 26, hp: 160, hw: 1, hl: 2.2, h: 1.9, gun: {range: 38, dmg: 5, every: .65}},
  tank: {speed: 12, hp: 900, hw: 1.7, hl: 3.3, h: 2.5, armour: true, shell: {range: 80, every: 4.5, R: 6}},
  heli: {air: 26, speed: 30, hp: 260, hw: 1.3, hl: 4, h: 2.4, armour: true, gun: {range: 50, dmg: 4, every: .9}},
  gunship: {air: 32, speed: 34, hp: 420, hw: 1.5, hl: 4.5, h: 2.6, armour: true, shell: {range: 90, every: 3.2, R: 5, rocket: true}},
  // At sea: the cutters of the coastguard, also only while afloat.
  patrullera: {sea: true, speed: 43, hp: 420, hw: 1.7, hl: 6.2, h: 3, armour: true, gun: {range: 75, dmg: 4, every: 1.1, from: 2}, arrests: true},
  ufo: {air: 30, speed: 40, hp: 1500, hw: 5, hl: 5, h: 2.2, armour: true, beam: {range: 70, every: 2.6, R: 6}}
};

let heat = 0, stars = 0, lost = 0, hp = 100, hurtT = 0, arrest = 0, spawnT = 0, clock = 0;
const units = [], effects = [];
const player = () => hub.walker ? {x: hub.walker.x, z: hub.walker.z, y: (hub.walker.y ?? elevation(hub.walker.x, hub.walker.z)) + 1.2}
  : {x: hub.x, z: hub.z, y: (hub.car?.position.y ?? elevation(hub.x, hub.z)) + 1};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const starsFor = h => { let s = 0; while (s < 7 && h >= NEED[s + 1]) s++; return s };

// ---- damage flash; play/hud.js draws the search level and the health ----
const flash = document.createElement('div');
flash.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(transparent 55%,#a8321880);opacity:0;transition:opacity .25s';
document.body.append(flash);
const compass = document.createElement('div');
compass.id = 'hitFrom';
document.body.append(compass);
let hitFrom = null, fromT = 0;
function drawHud() {
  compass.style.opacity = Math.min(1, Math.max(0, fromT) * 2);
  if (fromT > 0) {
    const p = player();
    compass.style.transform = 'rotate(' + (Math.atan2(hitFrom.x - p.x, p.z - hitFrom.z) - (hub.walker?.yaw ?? hub.camAngle)) + 'rad)'
  }
  flash.style.opacity = hurtT > 0 ? Math.min(1, hurtT * 3) : 0
}

// ---- low-poly models: boxes shaded by face (top bright, sides darker) ----
function shadedBox(w, h, d, color) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), n = g.attributes.normal, c = new THREE.Color(color), out = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const k = n.getY(i) > .5 ? 1 : n.getY(i) < -.5 ? .45 : Math.abs(n.getX(i)) > .5 ? .72 : .84;
    out[i * 3] = c.r * k; out[i * 3 + 1] = c.g * k; out[i * 3 + 2] = c.b * k
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g
}
const flat = new THREE.MeshBasicMaterial({vertexColors: true});
function part(group, w, h, d, x, y, z, color) {
  const m = new THREE.Mesh(shadedBox(w, h, d, color), flat);
  m.position.set(x, y, z); group.add(m); return m
}
function wheel(group, r, x, y, z, wide = .3) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wide, 10).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0x15171a}));
  m.position.set(x, y, z); group.add(m); return m
}
function lightBar(group, y, w = .62) {
  return [-1, 1].map(s => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .14, .26), new THREE.MeshBasicMaterial({color: s < 0 ? 0x1166ff : 0xff2542, fog: false}));
    m.position.set(.33 * s, y, 0); group.add(m); return m
  })
}
// Every model faces local -Z, like the street cars.
const BUILD = {
  patrol(g) {
    // Policía Local, Policía Nacional or Guardia Civil.
    const street = player().z > 10200 ? 14 : [7, 11, 12][Math.floor(Math.random() * 3)], kind = streetKinds[street];
    const skin = makeSkin(kind, randomCrew(kind));
    skin.userData.paint.set(0xffffff);
    g.add(skin);
    // The beacons sit over the unlit bar of the model.
    const lamps = lightBar(g, kind.high + .085, .46);
    for (const m of lamps) m.position.z = kind.shape.glass[1] + .42;
    return {lamps, skin, street}
  },
  patrullera(g) {
    g.add(hub.cutterModel());
    const lamps = [];
    for (const [x, c] of [[-.5, 0x2f6dff], [.5, 0x2f6dff]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(.4, .22, .3), new THREE.MeshBasicMaterial({color: c, fog: false}));
      m.position.set(x, 3.95, .7); g.add(m); lamps.push(m)
    }
    const foam = hub.cutterWake(); g.add(foam);
    return {lamps, foam}
  },
  swat(g) {
    if (fromFile('swat', g)) return {lamps: lightBar(g, 2.45, .5)};
    part(g, 2.1, 1.6, 5.2, 0, 1.25, 0, 0x1d2430);
    part(g, 2.12, .5, 1.6, 0, 1.1, -1.9, 0x2a3442);
    part(g, 1.9, .55, .1, 0, 1.6, -2.62, 0x0c1a26);
    part(g, 2.2, .3, .3, 0, .55, -2.7, 0x0a0a0a);
    part(g, 1.4, .06, 2.6, 0, 2.08, .6, 0xe8e8e8);
    for (const z of [-1.7, 1.6]) for (const x of [-1, 1]) wheel(g, .5, x, .5, z, .38);
    return {lamps: lightBar(g, 2.15, .5)}
  },
  jeep(g) {
    if (fromFile('jeep', g)) return {};
    part(g, 2, .9, 4.4, 0, .95, 0, 0x4b5a2e);
    part(g, 1.9, .5, 1.2, 0, 1.6, -.4, 0x3d4a25);
    part(g, 1.8, .06, .06, 0, 2.2, .8, 0x202020);
    for (const x of [-.9, .9]) part(g, .06, .7, .06, x, 1.85, .8, 0x202020);
    part(g, .12, .12, 1, 0, 2.3, .6, 0x1a1a1a);
    for (const z of [-1.4, 1.4]) for (const x of [-1, 1]) wheel(g, .48, x, .48, z, .4);
    return {}
  },
  tank(g) {
    if (fromFile('tank', g)) return {};
    part(g, 3.2, 1, 6.6, 0, .95, 0, 0x55603a);
    for (const x of [-1.5, 1.5]) part(g, .55, .9, 6.8, x, .5, 0, 0x26281f);
    const turret = new THREE.Group(); turret.position.y = 1.75; g.add(turret);
    part(turret, 2.2, .75, 2.8, 0, 0, .3, 0x4e5835);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, 3.8, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: 0x3a4128}));
    barrel.position.set(0, .05, -2.9); turret.add(barrel);
    return {turret}
  },
  heli(g, colors = [0xf2f4f7, 0x1b4f9c], type = 'heli') {
    if (fromFile(type, g)) return {};
    part(g, 1.9, 1.7, 3.6, 0, 1.55, 0, colors[0]);
    part(g, 1.92, .5, 3.62, 0, 1.0, 0, colors[1]);
    part(g, 1.6, .9, .8, 0, 1.8, -1.9, 0x1d3340);
    part(g, .4, .45, 4.2, 0, 1.9, 3.8, colors[0]);
    part(g, .1, 1.1, .6, 0, 2.4, 5.7, colors[1]);
    for (const x of [-.85, .85]) part(g, .1, .1, 3.4, x, .1, 0, 0x2a2a2a);
    const rotor = new THREE.Group(); rotor.position.y = 2.6; g.add(rotor);
    part(rotor, .3, .05, 10, 0, 0, 0, 0x222222); part(rotor, 10, .05, .3, 0, 0, 0, 0x222222);
    const tail = new THREE.Group(); tail.position.set(.16, 2.4, 5.7); g.add(tail);
    part(tail, .04, 1.6, .16, 0, 0, 0, 0x222222);
    return {rotor, tail}
  },
  gunship(g) {
    const parts = BUILD.heli(g, [0x56613c, 0x3b4429], 'gunship');
    if (templates.gunship) return parts;
    for (const x of [-1.25, 1.25]) {
      part(g, .9, .08, .3, x * .75, 1.3, -.2, 0x3b4429);
      part(g, .35, .35, 1.3, x, 1.2, -.2, 0x202020)
    }
    return parts
  },
  ufo(g) {
    if (fromFile('ufo', g)) return {spin: g};
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(5, 3.2, .9, 24), new THREE.MeshBasicMaterial({color: 0xb8c2cc}));
    disc.position.y = .9; g.add(disc);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.9, .5, 24), new THREE.MeshBasicMaterial({color: 0x6f7a86}));
    rim.position.y = .2; g.add(rim);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({color: 0x7dff6a, transparent: true, opacity: .55}));
    dome.position.y = 1.3; g.add(dome);
    const lamps = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.22, 6, 4), new THREE.MeshBasicMaterial({color: 0x9dff8a, fog: false}));
      const a = i / 10 * Math.PI * 2; m.position.set(Math.sin(a) * 4.3, .55, Math.cos(a) * 4.3); g.add(m); lamps.push(m)
    }
    return {lamps, spin: g}
  }
};
// Low-poly models from Poly Pizza (credits in the README), loaded once.
// Each is fitted to a length, stood on y=0 with its nose to -Z (yaw turns
// it a quarter or half turn where the file points elsewhere), and drawn
// unlit with its faces shaded by their normal, like the boxes above. Until
// a file has loaded, or if it fails, the box model stands in.
// The striped armoured pickup carries SWAT, the camouflaged truck the army.
// The files face +Z (the tank +X once laid along Z): half a turn makes them
// face -Z like everything else.
const FILES = {swat: ['jeep', 5.1, Math.PI], jeep: ['swat', 5.6, Math.PI], tank: ['tank', 6.8, Math.PI], heli: ['helicopter', 9, Math.PI, 0x2a4f8f],
  gunship: ['helicopter', 9, Math.PI, 0x5d6b3a], ufo: ['ufo', 10, 0]};
// Wheels and the rotor turn about their own centre: give each a pivot there.
function pivots(obj) {
  obj.updateMatrixWorld(true);
  const found = [];
  obj.traverse(o => { if (o.isMesh && /wheel|^Cube_4$/i.test(o.name)) found.push(o) });
  for (const m of found) {
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()), pivot = new THREE.Group();
    pivot.position.copy(c); obj.add(pivot); pivot.updateMatrixWorld(true);
    pivot.attach(m);
    pivot.userData[/wheel/i.test(m.name) ? 'wheel' : 'rotor'] = true
  }
}
const templates = {};
let loading = null;
function shade(mesh, tint) {
  const old = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const g = mesh.geometry, n = g.attributes.normal;
  if (n) {
    const c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      const k = .58 + .42 * Math.max(0, n.getX(i) * .35 + n.getY(i) * .85 + n.getZ(i) * .4);
      c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  }
  const made = old.map(m => {
    const b = new THREE.MeshBasicMaterial({map: m.map || null, color: m.color?.clone() || new THREE.Color(1, 1, 1), vertexColors: !!n, transparent: m.transparent, opacity: m.opacity});
    if (tint && !m.map) b.color.lerp(new THREE.Color(tint), .55);
    return b
  });
  mesh.material = Array.isArray(mesh.material) ? made : made[0]
}
function loadModels() {
  if (loading) return loading;
  const loader = new GLTFLoader(), root = import.meta.env.BASE_URL + 'models/police/';
  loading = Promise.all(Object.entries(FILES).map(([type, [file, length, yaw, tint]]) =>
    loader.loadAsync(root + file + '.glb').then(gltf => {
      const obj = gltf.scene;
      obj.traverse(o => { if (o.isMesh) { o.geometry = o.geometry.clone(); shade(o, tint) } });
      if (!gltf.animations.length) pivots(obj);
      const holder = new THREE.Group(), turn = new THREE.Group();
      turn.add(obj); holder.add(turn);
      turn.updateMatrixWorld(true);
      let box = new THREE.Box3().setFromObject(turn), size = box.getSize(new THREE.Vector3());
      // Longest horizontal side along Z, then the requested extra turn.
      turn.rotation.y = (size.x > size.z ? Math.PI / 2 : 0) + yaw;
      turn.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(turn); size = box.getSize(new THREE.Vector3());
      const k = length / Math.max(size.x, size.z), c = box.getCenter(new THREE.Vector3());
      turn.scale.setScalar(k);
      turn.position.set(-c.x * k, -box.min.y * k, -c.z * k);
      templates[type] = {holder, skinned: gltf.animations.length > 0, clips: gltf.animations, wheelR: .44 * k}
    }).catch(e => console.warn('police model', file, e))));
  return loading
}
// A copy of a file model in g, with what moves on it: wheels, rotor and,
// for the tank, its track animation (one per direction).
function fromFile(type, g) {
  const t = templates[type];
  if (!t) return false;
  const obj = t.skinned ? cloneSkinned(t.holder) : t.holder.clone(), moving = {wheels: [], rotor: null, mixer: null, wheelR: t.wheelR};
  g.add(obj);
  obj.traverse(o => { if (o.userData.wheel) moving.wheels.push(o); if (o.userData.rotor) moving.rotor = o });
  if (t.clips.length) {
    const mixer = new THREE.AnimationMixer(obj), clip = name => t.clips.find(c => c.name.endsWith(name));
    moving.mixer = mixer;
    moving.forward = mixer.clipAction(clip('Forward')); moving.back = mixer.clipAction(clip('Backwards'));
    for (const a of [moving.forward, moving.back]) { a.play(); a.weight = 0 }
  }
  g.userData.moving = moving;
  return obj
}
// Turn wheels and rotor, run the tracks, at speed v (m/s, negative reversing).
function animateModel(g, v, dt, flying) {
  const m = g?.userData.moving;
  if (!m) return;
  for (const w of m.wheels) w.rotation.x -= v * dt / m.wheelR;
  if (m.rotor) m.rotor.rotation.y += dt * (flying ? 28 : Math.min(28, 6 + Math.abs(v)));
  if (m.mixer) {
    const k = Math.min(1, Math.abs(v) / 2);
    m.forward.weight = v > .05 ? k : 0; m.back.weight = v < -.05 ? k : 0;
    m.mixer.update(dt * Math.min(2.5, .4 + Math.abs(v) / 6))
  }
}

const pool = {};
function model(type) {
  loadModels();
  const list = pool[type] ??= [];
  // Box models made before the file loaded are not reused once it has.
  let m = list.find(o => !o.used && (o.file || !templates[type]));
  if (!m) {
    const group = new THREE.Group();
    m = {group, file: !!templates[type], ...BUILD[type](group)};
    group.traverse(o => o.frustumCulled = false);
    scene.add(group); list.push(m)
  }
  m.used = true; m.group.visible = true;
  m.group.traverse(o => { if (o.material?.color && o.userData.burnt) { o.material = o.userData.burnt; delete o.userData.burnt } });
  return m
}

// ---- the road network: A* from a point to the player over the junctions ----
const jkey = (x, z) => x + ',' + z;
function ends(s) { return [[s.x, s.z], [s.X, s.Z]] }
// `far` raises the search limit; `any` also uses bridges and tunnels.
function route(from, to, far = 2500, any = false) {
  const a = nearest(from.x, from.z, true), b = nearest(to.x, to.z, true);
  if (!a || !b) return null;
  if (a.s === b.s) return [{x: b.x, z: b.z}];
  const goal = new Map(ends(b.s).map(([x, z]) => [jkey(x, z), Math.hypot(x - b.x, z - b.z)]));
  const open = [], best = new Map(), prev = new Map();
  const push = (k, x, z, g) => {
    if (best.has(k) && best.get(k) <= g) return false;
    best.set(k, g);
    const f = g + Math.hypot(x - b.x, z - b.z);
    let i = open.length; open.push({k, x, z, g, f});
    while (i > 0) { const p = (i - 1) >> 1; if (open[p].f <= open[i].f) break; [open[p], open[i]] = [open[i], open[p]]; i = p }
    return true
  };
  const pop = () => {
    const top = open[0], last = open.pop();
    if (open.length) {
      open[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < open.length && open[l].f < open[m].f) m = l;
        if (r < open.length && open[r].f < open[m].f) m = r;
        if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m
      }
    }
    return top
  };
  for (const [x, z] of ends(a.s)) push(jkey(x, z), x, z, Math.hypot(x - a.x, z - a.z));
  for (let n = 0; open.length && n < far; n++) {
    const cur = pop();
    if (cur.g > best.get(cur.k)) continue;
    if (goal.has(cur.k)) {
      const path = [{x: b.x, z: b.z}];
      for (let k = cur.k; k; k = prev.get(k)) { const [x, z] = k.split(',').map(Number); path.unshift({x, z}) }
      return path
    }
    const j = junctions.get(cur.k);
    if (!j) continue;
    for (const l of j.links) {
      if (l.route.structure && !any) continue;
      const [x, z] = l.x === cur.x && l.z === cur.z ? [l.X, l.Z] : [l.x, l.z], k = jkey(x, z);
      if (push(k, x, z, cur.g + l.d)) prev.set(k, cur.k)
    }
  }
  return null
}
// Nothing solid on the straight line between a and b (sampled every 2 m).
function clearLine(a, b, y) {
  const d = dist(a, b), n = Math.ceil(d / 2);
  for (let i = 1; i < n; i++) {
    const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    if (insideBuilding(x, z, (y ?? elevation(x, z)) + 1.2)) return false
  }
  return true
}
// A road point some distance from the player to send a unit from.
function roadSpot(p, rMin, rMax) {
  for (let tries = 0; tries < 16; tries++) {
    const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
    const list = index.get(Math.floor((p.x + Math.cos(a) * r) / 48) * 10000 + Math.floor((p.z + Math.sin(a) * r) / 48));
    const s = list?.[Math.floor(Math.random() * list.length)];
    if (!s || s.route.structure || s.d < 4) continue;
    const t = Math.random();
    return {x: s.x + (s.X - s.x) * t, z: s.z + (s.Z - s.z) * t}
  }
  return null
}

// Open water some way off, with a clear run towards the player.
function seaSpot(p, rMin, rMax, ahead) {
  for (let i = 0; i < 24; i++) {
    const a = ahead === undefined ? Math.random() * Math.PI * 2 : ahead - Math.PI / 2 + (Math.random() - .5) * 1.6, r = rMin + Math.random() * (rMax - rMin), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (hub.afloat(x, z, 6) && (i > 14 || seaLine({x, z}, p))) return {x, z}
  }
  return null
}
function seaLine(a, b) {
  const n = Math.ceil(dist(a, b) / 7);
  for (let i = 1; i < n; i++) if (!hub.wet(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
  return true
}

// ---- units ----
// idle: an empty vehicle parked at `at` (admin panel, or one the player
// left): no crew, no chase, it just stands there to be taken.
function dispatch(type, at = null, idle = false) {
  const p = player(), T = TYPES[type];
  if (!at && T.air) { const a = Math.random() * Math.PI * 2; at = {x: p.x + Math.cos(a) * 180, z: p.z + Math.sin(a) * 180} }
  else if (!at && T.sea) at = seaSpot(p, 150, 260);
  else if (!at) at = roadSpot(p, 90, 170);
  if (!at) return;
  const m = model(type);
  const u = {type, T, ...m, idle, x: at.x, z: at.z, y: T.sea ? 0 : T.air && !idle ? elevation(at.x, at.z) + T.air + 20 : elevation(at.x, at.z),
    a: at.a ?? Math.atan2(p.x - at.x, -(p.z - at.z)),
    v: 0, hp: T.hp, fuse: null, path: [], plan: Math.random(), cool: 1 + Math.random() * 2, orbit: Math.random() * 6, armour: !!T.armour,
    hw: T.hw, hl: T.hl, h: T.h, kind: m.street ?? -1, matrix: m.group.matrix, vx: 0, vz: 0, dying: 0};
  units.push(u);
  return u
}
const park = (type, x, z, a) => dispatch(type, {x, z, a}, true);
// The player takes a unit: it leaves the chase. With its crew still in it
// (not an empty one), that is a crime against the police.
function takeUnit(u) {
  if (!u.idle) crime('cop');
  remove(u)
}
// A fresh model of a unit type for the player's car to wear.
function vehicleModel(type) {
  loadModels();
  const group = new THREE.Group(), parts = BUILD[type](group);
  if (!group.userData.moving && parts.rotor) group.userData.moving = {wheels: [], rotor: parts.rotor, mixer: null, wheelR: 1};
  group.traverse(o => o.frustumCulled = false);
  group.userData.parts = parts;
  return group
}
function remove(u) {
  const i = units.indexOf(u);
  if (i >= 0) units.splice(i, 1);
  u.group.visible = false; u.used = false;
  const m = Object.values(pool).flat().find(o => o.group === u.group);
  if (m) m.used = false
}
// A unit destroyed by the player (scene/wrecks.js calls this).
const burntMat = new THREE.MeshBasicMaterial({color: 0x161412});
function destroyed(u) {
  if (u.dying) return;
  if (hub.police.blame) crime(u.idle ? 'car' : u.type);
  if (u.type === 'patrol') {
    // The patrol car becomes a loose burnt wreck like any street car.
    remove(u);
    return {wreck: true}
  }
  // Aircraft fall and burn out; ground vehicles stay as a burnt hulk.
  u.dying = 1e-3; u.hp = 0; u.dead = true;
  u.group.traverse(o => { if (o.isMesh && !o.userData.burnt) { o.userData.burnt = o.material; o.material = burntMat } });
  return {wreck: false}
}

// ---- weapons the units fire ----
const tracerMat = new THREE.LineBasicMaterial({color: 0xfff0a0, fog: false});
function tracer(a, b) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(b.x, b.y, b.z)]), tracerMat);
  line.frustumCulled = false; scene.add(line);
  effects.push({obj: line, t: .07})
}
function hurt(amount, from) {
  if (hp <= 0 || hub.police.god) return;
  if (from) { hitFrom = {x: from.x, z: from.z}; fromT = 1.1 }
  hp -= amount; hurtT = .5;
  if (hp <= 0) die()
}
function shellAt(u, target, R, rocket) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(rocket ? .2 : .3, 6, 4), new THREE.MeshBasicMaterial({color: rocket ? 0xffb040 : 0x333333, fog: false}));
  ball.frustumCulled = false; scene.add(ball);
  const from = {x: u.x, y: u.y + (u.T.air ? 0 : 2), z: u.z};
  ball.position.set(from.x, from.y, from.z);
  effects.push({obj: ball, t: rocket ? .9 : .6, total: rocket ? .9 : .6, from, to: target, R});
  rocket ? launch() : null
}
function beam(u, target, R = u.T.beam.R) {
  const top = new THREE.Vector3(u.x, u.y, u.z), bottom = new THREE.Vector3(target.x, target.y - 1, target.z), len = top.distanceTo(bottom);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.4, len, 10, 1, true), new THREE.MeshBasicMaterial({color: 0x7dff6a, transparent: true, opacity: .6, depthWrite: false, fog: false}));
  m.position.copy(top).add(bottom).multiplyScalar(.5);
  m.lookAt(bottom); m.rotateX(Math.PI / 2);
  m.frustumCulled = false; scene.add(m);
  effects.push({obj: m, t: .8, total: .8, beamAt: target, R, mine: !!u.mine})
}
// Explosions the police cause do not add to the player's crimes.
function policeBlast(x, y, z, R) {
  hub.police.blame = false;
  hub.explode?.(x, y, z, R, null, R * 25);
  hub.police.blame = true
}
function fire(u, p, d) {
  const T = u.T;
  if (T.gun && d < T.gun.range && stars >= (T.gun.from || 0)) {
    u.cool = T.gun.every * (.7 + Math.random() * .6);
    const from = {x: u.x, y: u.y + (T.air ? 0 : 1.4), z: u.z};
    // Poor shots: about one in four hits up close, fewer far away, half
    // that at a moving target, and helicopters shoot worse still.
    const moving = hub.walker ? (hub.walker.moving ? .6 : 1) : Math.abs(hub.speed) > 8 ? .45 : 1;
    const odds = (.12 + .16 * (1 - d / T.gun.range) + .01 * stars) * moving * (T.air ? .6 : 1);
    const miss = Math.random() > odds;
    const to = miss ? {x: p.x + (Math.random() - .5) * 6, y: p.y + (Math.random() - .5) * 3, z: p.z + (Math.random() - .5) * 6} : p;
    tracer(from, to);
    if (!miss) hurt(T.gun.dmg, u);
    if (d < 70) (T.gun.dmg > 5 ? rifle : pistol)();
  } else if (T.shell && d < T.shell.range) {
    u.cool = T.shell.every * (.8 + Math.random() * .4);
    shellAt(u, {x: p.x + (Math.random() - .5) * 13, y: elevation(p.x, p.z), z: p.z + (Math.random() - .5) * 13}, T.shell.R, T.shell.rocket)
  } else if (T.beam && d < T.beam.range) {
    u.cool = T.beam.every * (.8 + Math.random() * .4);
    beam(u, {x: p.x + (Math.random() - .5) * 11, y: elevation(p.x, p.z), z: p.z + (Math.random() - .5) * 11})
  }
}

// ---- movement ----
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function driveGround(u, dt, p, d) {
  const T = u.T;
  u.plan -= dt;
  const sight = d < 45 && clearLine(u, p);
  if (sight) u.path = [{x: p.x, z: p.z}];
  else if (u.plan <= 0 || !u.path.length) { u.plan = 1.2 + Math.random() * .4; u.path = route(u, p) || [{x: p.x, z: p.z}] }
  // Drop waypoints reached (or already passed on the way to the next).
  while (u.path.length > 1 && dist(u, u.path[0]) < 4) u.path.shift();
  const next = u.path[0];
  // Stop short of a player on foot (to arrest); ram a player in a car.
  const stop = hub.walker ? 6 : u.hl + 2.4;
  let target = Math.min(T.speed, hub.walker ? 11 : T.speed), want = Math.atan2(next.x - u.x, -(next.z - u.z));
  const turn = wrap(want - u.a);
  u.a += Math.max(-2.2 * dt, Math.min(2.2 * dt, turn));
  if (Math.abs(turn) > .6) target *= .45;
  if (d < stop + 4) target *= Math.max(0, (d - stop) / 4);
  u.v += Math.max(-14 * dt, Math.min(7 * dt, target - u.v));
  const nx = u.x + Math.sin(u.a) * u.v * dt, nz = u.z - Math.cos(u.a) * u.v * dt;
  // Slide along walls rather than through them.
  if (!insideBuilding(nx, nz, elevation(nx, nz) + 1)) { u.x = nx; u.z = nz }
  else if (!insideBuilding(nx, u.z, elevation(nx, u.z) + 1)) u.x = nx;
  else if (!insideBuilding(u.x, nz, elevation(u.x, nz) + 1)) u.z = nz;
  else u.v *= .3;
  // Never inside the player's car, nor inside another unit.
  const gap = u.hl + (hub.walker ? 1.5 : 2.3), dp = dist(u, p);
  if (dp < gap) {
    const k = (gap - dp) / (dp || 1);
    u.x += (u.x - p.x) * k; u.z += (u.z - p.z) * k;
    // Rammed into the player's car: both lose speed, a tank crushes.
    if (!hub.walker && u.v > 4) { hub.speed *= .9; if (u.type === 'tank') hurt(15) }
    u.v *= .5
  }
  for (const o of units) {
    if (o === u || o.T.air || o.dying) continue;
    const dd = dist(u, o), want = u.hl + o.hl;
    if (dd < want && dd > 0) { const k = (want - dd) / dd * .5; u.x += (u.x - o.x) * k; u.z += (u.z - o.z) * k }
  }
  u.y = elevation(u.x, u.z) + .05;
  if (u.turret) u.turret.rotation.y = wrap(-Math.atan2(p.x - u.x, -(p.z - u.z)) + u.a)
}
// A cutter steers for the player, keeps off the shore and comes alongside.
function sail(u, dt, p, d) {
  const T = u.T, swim = !!hub.walker;
  u.plan -= dt;
  if (u.plan <= 0 || u.want === undefined) {
    u.plan = .35;
    const want = Math.atan2(p.x - u.x, u.z - p.z);
    u.want = want;
    // Feel the way round moles and headlands.
    const look = Math.min(70, Math.max(18, d));
    for (const k of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3]) {
      const a = want + k * (u.side ?? 1);
      let free = true;
      for (let r = 9; r <= look; r += 7) if (!hub.wet(u.x + Math.sin(a) * r, u.z - Math.cos(a) * r)) { free = false; break }
      if (free) { u.want = a; if (Math.abs(k) > .5) u.side = (u.side ?? 1) * Math.sign(k); break }
    }
  }
  const turn = wrap(u.want - u.a), rate = .95;
  u.a += Math.max(-rate * dt, Math.min(rate * dt, turn * 2 * dt));
  const mine = swim ? 0 : Math.max(0, hub.speed), near = swim ? 9 : 13;
  let target = Math.min(T.speed, d < 45 ? mine + (d - near) * .8 : T.speed);
  if (u.guard) target = Math.min(target, 15);
  if (Math.abs(turn) > .8) target = Math.min(target, 14);
  u.v += Math.max(-9 * dt, Math.min(9 * dt, Math.max(0, target) - u.v));
  const nx = u.x + Math.sin(u.a) * u.v * dt, nz = u.z - Math.cos(u.a) * u.v * dt, bow = 5;
  if (hub.wet(nx + Math.sin(u.a) * bow, nz - Math.cos(u.a) * bow) && hub.wet(nx, nz)) { u.x = nx; u.z = nz }
  else { u.v *= Math.exp(-6 * dt); u.a += (u.side ?? 1) * dt * .9 }
  const gap = swim ? 4 : 5, dp = dist(u, p);
  if (dp < gap && dp > 0) {
    const k = (gap - dp) / dp;
    if (hub.wet(u.x + (u.x - p.x) * k, u.z + (u.z - p.z) * k)) { u.x += (u.x - p.x) * k; u.z += (u.z - p.z) * k }
    if (hub.craft && u.v > 8) hub.craft.v *= .96;
    u.v *= .7
  }
  for (const o of units) {
    if (o === u || !o.T.sea || o.dying) continue;
    const dd = dist(u, o), want = 14;
    if (dd < want && dd > 0) { const k = (want - dd) / dd * Math.min(1, dt * 2); u.x += (u.x - o.x) * k; u.z += (u.z - o.z) * k }
  }
  const plane = Math.min(1, u.v / T.speed);
  u.y = .1 * Math.sin(clock * 1.3 + u.orbit) + .12 * plane;
  u.group.rotation.order = 'YXZ';
  u.group.rotation.x = .055 * plane + .02 * Math.sin(clock * 2.1 + u.orbit);
  u.group.rotation.z = -Math.max(-.16, Math.min(.16, turn * plane * .2)) + .025 * Math.sin(clock * 1.1 + u.orbit);
  u.foam.visible = u.v > 1.5;
  u.foam.material.uniforms.power.value = Math.min(1, u.v / 24);
  u.foam.material.uniforms.time.value = clock % 100;
  u.foam.position.y = .22 - u.y
}
function fly(u, dt, p) {
  const T = u.T;
  u.orbit += dt * .35;
  const r = u.type === 'ufo' ? 14 : 24, tx = p.x + Math.cos(u.orbit) * r, tz = p.z + Math.sin(u.orbit) * r;
  const ty = Math.max(elevation(tx, tz), elevation(p.x, p.z)) + T.air;
  const dx = tx - u.x, dz = tz - u.z, l = Math.hypot(dx, dz) || 1, sp = Math.min(afloat() ? Math.max(T.speed, Math.abs(hub.speed) * 1.08) : T.speed, l * 1.5);
  u.x += dx / l * sp * dt; u.z += dz / l * sp * dt;
  u.y += (ty - u.y) * Math.min(1, dt * 1.2);
  u.a = Math.atan2(p.x - u.x, -(p.z - u.z));
  if (u.rotor) u.rotor.rotation.y += dt * 30;
  if (u.tail) u.tail.rotation.x += dt * 40
}

// ---- crimes, stars, arrest, escape, death ----
function crime(kind) {
  loadModels();
  const add = HEAT[kind] ?? 1, civil = !(kind in TYPES) && kind !== 'cop';
  if (civil) { if (heat < CIVIL_CAP) heat = Math.min(CIVIL_CAP, heat + add) }
  else heat += add;
  heat = Math.min(heat, NEED[7] + 40);
  const s = starsFor(heat);
  if (s > stars) { stars = s; hub.teleportNotice?.(s === 7 ? 'Búsqueda 7 · Algo baja del cielo' : 'Búsqueda ' + s) }
  lost = 0
}
// result: 'arrest', 'escape' or 'dead', passed on to play/action.js.
function clear(message, result) {
  heat = stars = lost = arrest = 0;
  for (const u of [...units]) if (!u.idle) remove(u);
  if (message) hub.teleportNotice?.(message);
  if (result) hub.police.onEnd?.(result)
}
function die() {
  hp = 0;
  clear('Has muerto', 'dead');
  setTimeout(() => { hp = 100; hub.spawn?.() }, 50)
}
// Admin panel: set the wanted level directly.
function setStars(n) {
  if (!n) return clear('');
  heat = NEED[n] + .01; stars = n;
  // Time for the first patrol to arrive before the search can go cold.
  lost = -12; loadModels()
}
// Called by play/action.js after a shop robbery: at least two stars.
function robbery() { heat = Math.max(heat, NEED[2]); crime('shot') }

function tick(dt) {
  if (hub.flat) return false;
  clock += dt;
  const p = player();
  hurtT = Math.max(0, hurtT - dt);
  fromT = Math.max(0, fromT - dt);
  // Health comes back slowly once out of trouble.
  if (hurtT <= 0 && hp < 100 && (!stars || lost > 2)) hp = Math.min(100, hp + dt * 3);
  // Units wanted for this level; extra ones leave once far away.
  const sea = afloat(), want = (sea ? FLEET : ROSTER)[stars], have = {};
  watch(dt, p, sea);
  for (const u of units) if (!u.dying && !u.idle) have[u.type] = (have[u.type] || 0) + 1;
  spawnT -= dt;
  if (spawnT <= 0) for (const type in want) if ((have[type] || 0) < want[type]) { dispatch(type); spawnT = 2.5; break }
  let seen = false, nearestCop = Infinity;
  for (const u of [...units]) {
    const d = dist(u, p);
    if (u.dying) {
      u.dying += dt;
      if (u.T.air && u.y > elevation(u.x, u.z) + .5) {
        u.y -= dt * (4 + u.dying * 9); u.a += dt * 4;
        if (u.y <= elevation(u.x, u.z) + .5) policeBlast(u.x, elevation(u.x, u.z) + 1, u.z, 7)
      }
      if (u.T.sea) { u.y -= dt * .35; u.foam.visible = false; u.group.rotation.z += dt * .06 }
      if (u.dying > (u.T.sea ? 12 : 20) || d > 300) remove(u)
    } else if (u.idle) {
      if (d > 400) { remove(u); continue }
      u.y = elevation(u.x, u.z) + .05
    } else {
      if (u.guard && stars) u.guard = false;
      const extra = !u.guard && (have[u.type] || 0) > (want[u.type] || 0);
      if (extra && d > 110) { remove(u); have[u.type]--; continue }
      if (d > (u.T.sea ? 480 : 320)) { remove(u); continue }
      u.T.air ? fly(u, dt, p) : u.T.sea ? sail(u, dt, p, d) : driveGround(u, dt, p, d);
      if (stars && !extra) {
        u.cool -= dt;
        if (u.cool <= 0 && (u.T.air || u.T.sea || clearLine(u, p))) fire(u, p, d)
      }
      if (d < (u.T.air ? 140 : u.T.sea ? 240 : 70) && (u.T.air || (u.T.sea ? sea && seaLine(u, p) : d < 25 || clearLine(u, p)))) seen = true;
      // Nobody is arrested on a roof or up a crane.
      if (u.T.arrests && Math.abs(p.y - u.y) < 5) nearestCop = Math.min(nearestCop, u.T.sea ? sea ? d - 11 : Infinity : d)
    }
    animateModel(u.group, u.idle || u.dying ? 0 : u.v, dt, u.T.air && !u.idle && !u.dying);
    if (u.skin) {
      const s = u.skin.userData, off = u.idle || u.dying;
      s.drive.x -= off ? 0 : u.v * dt / streetKinds[u.street].shape.r;
      s.drive.z = !off && u.v < (u.was ?? 0) - .02 ? 1 : 0;
      s.drive.w = off ? 0 : hub.sunUniforms.lampK.value;
      s.crew.visible = !off;
      u.was = u.v
    }
    u.group.position.set(u.x, u.y, u.z);
    u.group.rotation.y = -u.a;
    u.group.updateMatrix();
    if (u.lamps) u.lamps.forEach((lamp, j) => lamp.visible = (Math.floor(clock * 7) + j) % 2 === 0);
    if (u.spin) u.spin.rotation.y += dt * 1.5
  }
  // The vehicle the player took moves the same way.
  if (hub.vehicleType && hub.carSkin && !hub.walker) animateModel(hub.carSkin, hub.speed, dt, !!hub.flight?.on || hub.car.position.y > elevation(hub.x, hub.z) + 2);
  // Effects: tracers, shells and beams.
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.t -= dt;
    if (e.from) { const k = 1 - Math.max(0, e.t) / e.total; e.obj.position.set(e.from.x + (e.to.x - e.from.x) * k, e.from.y + (e.to.y - e.from.y) * k + Math.sin(k * Math.PI) * 6, e.from.z + (e.to.z - e.from.z) * k) }
    if (e.beamAt) e.obj.material.opacity = .6 * Math.max(0, e.t / e.total) + .2;
    if (e.t <= 0) {
      if (e.to) policeBlast(e.to.x, e.to.y + .3, e.to.z, e.R);
      if (e.beamAt) e.mine ? hub.explode?.(e.beamAt.x, e.beamAt.y + .3, e.beamAt.z, e.R) : policeBlast(e.beamAt.x, e.beamAt.y + .3, e.beamAt.z, e.R);
      scene.remove(e.obj); e.obj.geometry.dispose(); if (e.obj.material !== tracerMat) e.obj.material.dispose();
      effects.splice(i, 1)
    }
  }
  if (stars) {
    // Arrest: a patrol beside a player on foot or stopped, at 1-2 stars.
    arrest = stars <= 2 && nearestCop < 6 && (hub.walker || Math.abs(hub.speed) < 3) ? arrest + dt : 0;
    if (arrest >= 3) clear('Detenido', 'arrest')
    else {
      lost = seen ? 0 : lost + dt;
      if (lost >= escapeTime()) clear('Has escapado', 'escape')
    }
  }
  drawHud();
  return !!(stars || units.length || effects.length || hurtT > 0 || fromT > 0)
}
// Fast inflatables are banned in these waters. Now and then a cutter on
// patrol meets one, and gives chase if it does not get clear in time.
let round = 40, met = 0;
function watch(dt, p, sea) {
  if (!sea || stars || hub.story?.active || hub.craft?.type !== 'semirrigida') { met = 0; return }
  const cutter = units.find(u => u.T.sea && !u.dying);
  if (!cutter) {
    round -= dt * (hub.speed > 8 ? 1 : .2);
    if (round <= 0) { round = 70 + Math.random() * 80; const at = seaSpot(p, 260, 380, hub.angle); if (at) dispatch('patrullera', at).guard = true }
    return
  }
  const d = dist(cutter, p);
  if (d < 210 && seaLine(cutter, p)) {
    if (!met) hub.teleportNotice?.('Patrullera a la vista');
    met += dt;
    if (met > 5) { met = 0; crime('robo'); hub.teleportNotice?.('Alto, Guardia Civil') }
  } else met = Math.max(0, met - dt)
}
const escapeTime = () => 5 + stars * 3;
// The line action.js shows under the stars.
function status() {
  if (!stars) return '';
  if (arrest) return 'Detención en ' + Math.ceil(3 - arrest) + ' s';
  if (lost > 0) return 'Escapa en ' + Math.ceil(escapeTime() - lost) + ' s';
  const p = player();
  let d = Infinity;
  for (const u of units) if (!u.dying) d = Math.min(d, dist(u, p));
  return d < Infinity ? 'Policía a ' + Math.round(d) + ' m' : 'Te buscan';
}
// Hurt the player by an explosion at (x, y, z) of radius R.
function blastPlayer(x, y, z, R) {
  const p = player(), d = Math.hypot(p.x - x, p.y - y, p.z - z);
  if (d < R) hurt(Math.round((1 - d / R) * 70))
}

hub.police = {units, route, tick, crime, robbery, destroyed, blastPlayer, hurt, status, clear, dispatch, loadModels, park, takeUnit, vehicleModel, setStars, beam, TYPES, god: false, blame: true,
  get stars() { return stars }, get lost() { return lost }, get heat() { return heat }, get hp() { return hp }, set hp(v) { hp = v }, onEnd: null};
export { route, units, tick, crime, robbery, destroyed, blastPlayer, status };
