import * as THREE from 'three';
import { hub } from '../../core/hub.js';
import { WEAPONS } from '../../core/weapons.js';
import { elevation } from '../../core/terrain.js';
import { nearest } from '../../core/network.js';
import { localObstacle } from '../../core/roam.js';
import { scene } from '../../scene/world.js';
import { trafficCars } from '../../scene/traffic.js';
import { clink, crash, tone } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { addStep } from '../pasos.js';
import { painted } from '../staging.js';
import { scenes } from '../../story/acto2.js';

// The steps only act 2 plays. The common fields (say, chat, fight, chase, save…)
// work in them as in any other.
const { hypot, sin, cos, atan2, PI, min, max, abs, random } = Math;
const me = () => hub.walker || hub, far = (a, b) => hypot(a.x - b.x, a.z - b.z);
const some = l => l[random() * l.length | 0];
const bits = n => { let k = 0; for (; n; n >>= 1) k += n & 1; return k };

// ---- a load to be driven to {x, z, r}, with a checkpoint on the way ----
// control: {x, z, seconds, off: [x, z], say, clear, nerves, caught, round}. Three
// ways through: wait with the engine off until they leave, go another way, or
// drive by slowly without a jerk, while the nerves fill the bar.
addStep('carga', {
  play(s, S, dt, api) {
    const p = me(), b = s.control, d = b ? hypot(p.x - b.x, p.z - b.z) : 1e9, v = abs(hub.speed);
    if (!api.aboard()) S.note = 'Vuelve a la furgoneta';
    else if (b && !S.over) post(b, S, d, v, dt, api);
    if (api.aboard() && api.there(s)) api.next()
  },
  aims(s, S, api) { const c = api.car(); return c && !api.aboard() ? [{ x: c.x, z: c.z, r: 3, over: 2.7 }] : [s] }
});
function post(b, S, d, v, dt, api) {
  if (!S.cars) {
    if (d > 260) return;
    const n = nearest(b.x, b.z, true), dx = (n.s.X - n.s.x) / n.s.d, dz = (n.s.Z - n.s.z) / n.s.d, a = atan2(dx, -dz), off = n.s.w / 2 + 1.6;
    // At both verges, with the way between them open.
    S.cars = [api.prop('guardia', n.x - dz * off, n.z + dx * off, a + .5), api.prop('guardia', n.x + dz * off + dx * 9, n.z - dx * off + dz * 9, a + PI - .5)];
    S.clock = b.seconds; S.nerves = 0; S.near = d; api.say(b.say)
  }
  S.near = min(S.near, d);
  const leave = lines => { S.over = true; S.clock = S.note = null; api.say(lines); for (const c of S.cars) if (trafficCars.includes(c)) api.sendOff(c, [{ x: c.x, z: c.z }, ...api.route(c, { x: b.off[0], z: b.off[1] })], 14) };
  if (d < 48) {
    // Past them: they look at whoever hurries and at whoever brakes hard.
    const jerk = abs(v - (S.was ?? v)) / max(dt, .001); S.was = v; S.close = true;
    S.nerves = max(0, S.nerves + (v > 8.5 ? .55 : v < 1.2 ? .22 : jerk > 4.5 ? .5 : -.05) * dt);
    S.clock = null;
    S.note = S.nerves > .45 ? 'Te están mirando: ' + (v > 8.5 ? 'más despacio' : v < 1.2 ? 'no te pares' : 'suave, sin tirones') : 'Pasa despacio, a menos de 30, sin tirones';
    if (S.nerves >= 1) return api.fail('Te han dado el alto en el control');
    if (S.cars.some(c => c.v !== undefined && far(c, me()) < 2.4)) return api.fail('Has embestido a la Guardia Civil');
    return
  }
  S.was = v;
  if (S.close) { api.deed.tags.nervios = 1; S.over = true; S.clock = S.note = null; return api.say(b.nerves) }
  if (S.near < 230 && d > 300) { api.deed.tags.rodeo = 1; S.over = true; S.clock = S.note = null; return api.say(b.round) }
  const waits = d < 262 && v < 1;
  if (waits && (S.clock -= dt) <= 0) { api.deed.tags.espera = 1; return leave(b.clear) }
  S.note = waits ? 'Motor parado y luces apagadas: espera a que se vayan' : 'Hay un control: espera parado, da un rodeo o pasa despacio'
}

// ---- the gun in the glove box ----
// Beside the mission's van: s.verb. It hands over a pistol.
addStep('guantera', {
  play(s, S, dt, api) {
    const c = api.car(), w = hub.walker; if (!c) return;
    if (!w) { S.note = 'Baja de la furgoneta'; return }
    if (hypot(w.x - c.x, w.z - c.z) < 4.8) S.prompt = [s.verb, () => { hub.armoury.give(1, 45); hub.selectWeapon(1); clink(.3); api.next() }]
  },
  aims(s, S, api) { const c = api.car(); return c ? [{ x: c.x, z: c.z, r: 3, over: 2.7 }] : [] }
});

// ---- the first shoot-out: nobody dies in it ----
// They go away once two of them are hurt, or once they are frightened enough:
// tyres, lamps and rounds at their feet all count. s.scare: how much it takes.
const holed = new Map();
hub.on('holed', e => { if (e.car && holed.size) for (const l of holed.values()) l(e.car) });
addStep('susto', {
  enter(s, S) { S.fear = 0; S.hurt = 0; S.told = new Set(); holed.clear(); holed.set('susto', c => { const b = hub.story.battle; if (b?.cars.includes(c)) { const f = bits(c.flat || 0); S.fear += f > (S.flat?.get(c) || 0) ? 2.5 : .7; (S.flat ??= new Map()).set(c, f) } }) },
  play(s, S, dt, api) {
    const b = hub.story.battle; if (!b) return api.next();
    for (const n of b.squads.flatMap(q => q.men)) {
      // Whoever is hit limps off by himself.
      if (n.hp < 900 && !S.told.has(n)) {
        S.told.add(n); S.hurt++; S.fear += 1; n.lame = true; n.hp = 1e4; n.state = 'flee'; n.post = n.route = null;
        api.say(s.hurt?.[S.hurt - 1])
      }
      if (n.shy > .85 && !(n.scared > S.t)) { n.scared = S.t + .8; S.fear += .55 }
    }
    if (!S.warned && S.fear > s.scare * .5) { S.warned = true; api.say(s.half) }
    S.note = s.text;
    if (!b.over && (S.hurt >= 2 || S.fear >= s.scare)) { holed.clear(); S.talks = null; api.say(s.rout); b.end() }
    // The last of them out of sight before anybody speaks.
    if (b.over) { S.end = (S.end || 0) + dt; S.note = s.after || s.text; if (S.end > 5 && !api.talking()) api.next({ tag: S.hurt ? 'heridos' : 'sin_heridos' }) }
  },
  aims: () => []
});

// ---- cars that run away ----
// cars: [{kind, paint, x, z, path: [[x, z], …], v, arm}]. They ease off when the
// player falls behind. s.catch: how many have to be stopped (two burst tyres, the
// driver hit, the engine smoking or three good knocks); without it, the step ends
// when the first gets where it was going. lose: metres at which it is lost; soft:
// losing it is no failure, only the tag 'perdido'. hurt: lines as it takes damage.
const colour = h => new THREE.Color(h);
const rider = seat => ({ seat, skin: colour(some([0xd9a07c, 0xc98e68, 0xa9704c])), hair: colour(some([0x1b1512, 0x2c1d15])), shirt: colour(some([0x22252b, 0x3a3d42, 0x2b3036])), long: false, size: 1, turn: 0 });
addStep('persigue', {
  play(s, S, dt, api) {
    const p = me(), mine = api.car();
    // Ramming them is the point: it wears the car half as much. After a retry the car comes a moment later.
    if (mine) { S.hp ??= max(mine.hp ?? 100, 70); S.hp = mine.hp = S.hp - max(0, S.hp - (mine.hp ?? 100)) / 2 }
    if (!S.cars) {
      const v = s.cars[0]; if (hypot(p.x - v.x, p.z - v.z) > (s.spawnAt ?? 200)) return;
      S.cars = s.cars.map(v => {
        const road = [{ x: v.x, z: v.z }]; for (const [x, z] of v.path) road.push(...(v.straight ? [{ x, z }] : api.route(road.at(-1), { x, z })));
        for (const [x, z] of v.tail || []) road.push({ x, z });
        // One that was already there, parked, or a new one.
        const old = trafficCars.find(c => c.loose && !c.foe && hypot(c.x - v.x, c.z - v.z) < 3), a = atan2(road[1].x - v.x, -(road[1].z - v.z)), c = old || api.prop(v.kind, v.x, v.z, a, v.paint);
        Object.assign(c, { foe: true, crew: v.arm === null ? [rider(0)] : [rider(0), rider(1)], hp: v.hp ?? 100, arm: v.arm, aimT: 3 + random() * 2, cap: 0, wait: v.wait ?? 0, knocks: 0, road, top: v.v });
        return c
      });
      api.aim()
    }
    const go = !s.trigger || S.gone || S.cars.some(c => far(c, p) < s.trigger); if (go && !S.gone) { S.gone = true; api.say(s.go) }
    let nearest_ = 1e9, stopped = 0;
    for (const c of S.cars) {
      if (c.stopped) { stopped++; continue }
      if (!trafficCars.includes(c) || c.dead) { c.stopped = true; stopped++; continue }
      const d = far(c, p); nearest_ = min(nearest_, d);
      if (go && !c.off && (c.wait -= dt) <= 0) {
        c.off = true; api.sendOff(c, c.road, c.top, () => { c.home = true });
        // The guide of the car, with a ceiling of its own.
        const drive = c.guide; c.guide = (o, t) => { o.v = min(o.v, o.cap); drive(o, t) }
      }
      const slow = bits(c.flat || 0) ? .62 : 1;
      c.cap = c.top * slow * (d < 45 ? 1 : d < 90 ? .86 : d < 150 ? .68 : .5);
      if (c.knocked > 0 && c.off && !c.hitNow) { c.hitNow = true; c.knocks++; if (c.knocks < 3) api.say(s.hurt?.[S.said = (S.said ?? -1) + 1]) } else if (!(c.knocked > 0)) c.hitNow = false;
      if (s.catch && (bits(c.flat || 0) > 1 || c.hp < 34 || c.knocks > 2 || c.crew?.find(w => !w.seat)?.dead)) { halt(c, s, S, api); stopped++; continue }
      if (c.arm && c.off && d < 42 && (c.aimT -= dt) <= 0) shoot(c, p)
    }
    S.note = s.catch && s.cars.length > 1 ? s.text + ' (' + stopped + '/' + s.catch + ')' : null;
    if (s.catch && stopped >= s.catch) { S.end = (S.end || 0) + dt; if (S.end > 1.6) return api.next({ tag: 'alcanzado' }); return }
    // Whoever was only to be followed has to get there.
    if (!s.catch && stopped) return api.fail(s.wrecked || 'lost');
    if (S.cars.some(c => c.home)) return api.next({ tag: s.catch ? 'perdido' : 'llegado' });
    if (go && S.t > 6) {
      if (nearest_ > (s.lose ?? 260)) { S.note = 'Se te escapa'; S.lost = (S.lost || 0) + dt } else S.lost = 0;
      if (S.lost > 7) { if (s.soft) { for (const c of S.cars) { const i = trafficCars.indexOf(c); if (i >= 0) trafficCars.splice(i, 1) } api.next({ tag: 'perdido' }) } else api.fail('lost') }
    }
  },
  aims(s, S) { const c = S.cars?.filter(c => !c.stopped) || []; return c.length ? c.map(c => ({ x: c.x, z: c.z, r: 3, over: 2.9 })) : [{ x: s.cars[0].x, z: s.cars[0].z, r: 6 }] }
});
function halt(c, s, S, api) {
  c.stopped = true; c.guide = null; c.loose = true; c.knocked = 1e9; c.crew = null;
  const a = c.a; c.vx = sin(a) * c.v * .8; c.vz = -cos(a) * c.v * .8; c.v = 0; crash(.6);
  api.say(s.stopped?.[S.halts = (S.halts ?? -1) + 1])
}
// ---- on foot to {x, z, r}, and nobody comes ----
// As goto, but whoever saw the driving before it does not bring the police here.
addStep('a_solas', {
  play(s, S, dt, api) {
    if (hub.police.stars || hub.police.call) hub.police.clear('');
    if (!hub.walker) S.note = 'Baja del coche'; else if (api.there(s)) api.next()
  },
  aims: s => [s]
});
// The one beside the driver, leaning out.
function shoot(c, p) {
  const w = WEAPONS.find(w => w.id === c.arm) || WEAPONS[1], n = c.shots = (c.shots || 0) + 1;
  const from = { x: c.x + cos(c.a) * .95, y: elevation(c.x, c.z) + 1.15, z: c.z + sin(c.a) * .95 };
  hub.gunmen.round(from, { x: p.x, y: (p.y ?? hub.car.position.y) + .85, z: p.z }, .045 * hub.gunmen.mercy, w, { side: 'narco', x: c.x, z: c.z }, { skip: c, force: .7 });
  c.aimT = n % 3 ? .4 : 1.9 + random() * 1.4
}

// ---- a cut to black that keeps the car ----
// {x, z, a, title, below, clock}: some minutes of road nobody needs to drive.
addStep('salto', {
  play(s, S, dt, api) {
    const c = document.getElementById('curtain'); hub.keys = {}; hub.speed *= .96;
    if (!S.on) { if (api.talking() && S.t < 9) return; S.on = true; S.k = 0; c.children[0].textContent = s.title || ''; c.children[1].textContent = s.below || ''; c.classList.add('on') }
    S.k += dt;
    if (S.k > .9 && !S.moved) { S.moved = true; if (s.clock !== undefined) hub.setHour(s.clock, true); hub.spawn(s.x, s.z, s.a, undefined, true); hub.invalidate() }
    if (S.k > 2.9) { c.classList.remove('on'); api.next() }
  },
  aims: () => []
});

// ---- the cans, through the middle of town ----
// spots: [{x, z, r, say}] in order. The noise keeps up only at a walk: `noise`
// fills with it, and Grillo's drum beats the time. Running, the cans catch.
const drum = k => { const ac = sfxContext(); if (ac) { tone(ac, ac.currentTime, 105, 46, .26, .34 * k, 'triangle'); tone(ac, ac.currentTime, 210, 120, .05, .08 * k) } };
// The strings of cans themselves, dragged behind whoever pulls them. They are put
// away by themselves when nobody moves them: at the end of the step, or in a scene.
const TINS = [0xb8bec4, 0xc0392b, 0xd8a62a, 0xb8bec4, 0x2f7d6b, 0xc9ced2, 0xc0392b, 0xb8bec4];
const strings = new Map(), tin = new THREE.CylinderGeometry(.045, .045, .12, 10).rotateX(PI / 2).translate(0, .05, 0);
function drag(who, p, back, dt) {
  let c = strings.get(who);
  if (!c) {
    const cans = TINS.map(k => { const m = new THREE.Mesh(tin, painted(k, .5)); m.frustumCulled = false; scene.add(m); return m });
    const cord = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((TINS.length + 1) * 3), 3)), new THREE.LineBasicMaterial({ color: 0xd9cfb8 }));
    cord.frustumCulled = false; scene.add(cord);
    c = { cans, cord, at: null, t: 0 }; strings.set(who, c);
    cans.forEach(m => m.onBeforeRender = () => { if (performance.now() - c.beat > 500) { m.visible = cord.visible = false; c.at = null } })
  }
  const hand = { x: p.x + cos(p.h) * .3 - sin(p.h) * back, z: p.z + sin(p.h) * .3 + cos(p.h) * back, y: p.y + .72 };
  if (!c.at || far(c.at[0], hand) > 4) c.at = TINS.map((_, i) => ({ x: hand.x - sin(p.h) * .17 * (i + 3), z: hand.z + cos(p.h) * .17 * (i + 3), hop: 0 }));
  c.beat = performance.now(); c.cord.visible = true; c.t += dt;
  const line = c.cord.geometry.attributes.position; line.setXYZ(0, hand.x, hand.y, hand.z);
  let from = hand, gap = .62;
  c.at.forEach((q, i) => {
    const d = far(from, q) || 1; let moved = 0;
    if (d > gap) { moved = d - gap; q.x += (from.x - q.x) / d * moved; q.z += (from.z - q.z) / d * moved }
    q.hop = moved > .004 ? abs(sin(c.t * 17 + i * 2.3)) * .035 : max(0, q.hop - dt * .3);
    const y = hub.standHeight(q.x, q.z, elevation(q.x, q.z)), m = c.cans[i];
    m.visible = true; m.position.set(q.x, y + q.hop, q.z); m.rotation.set(0, -atan2(from.x - q.x, -(from.z - q.z)), moved > .004 ? sin(c.t * 13 + i) * .7 : m.rotation.z);
    line.setXYZ(i + 1, q.x, y + .05 + q.hop, q.z); from = q; gap = .17
  });
  line.needsUpdate = true
}
addStep('latas', {
  enter(s, S) { S.i = 0; S.din = .3; S.beat = 0 },
  play(s, S, dt, api) {
    const w = hub.walker; if (!w) { if (!S.out) { hub.keys = {}; hub.speed *= .9; if (abs(hub.speed) < .5) { S.out = true; hub.toggleVehicle() } } S.note = 'Las latas se arrastran a pie'; return }
    drag('yo', { x: w.x, z: w.z, y: w.drawY ?? w.y, h: w.heading ?? w.yaw }, .1, dt);
    for (const n of api.actors) if (s.also?.includes(n.who)) drag(n.who, { x: n.x, z: n.z, y: n.y ?? elevation(n.x, n.z), h: n.h }, .1, dt);
    const v = w.speed || 0, q = s.spots[S.i];
    if (S.snag > 0) { S.note = 'Se han enganchado: párate a soltarlas'; if (v < .3) S.snag -= dt; return }
    S.rush = max(0, (S.rush || 0) + (v > 3.2 ? .55 : -.8) * dt);
    if (S.rush > 1) { S.rush = 0; S.snag = .9; S.din *= .6; crash(.3); api.say([some(s.snag)]) }
    S.din = max(0, min(1, S.din + (v > .8 && v <= 3.2 ? .09 : v < .5 ? -.05 : -.02) * dt));
    if ((S.beat -= dt) <= 0 && v > .5) { S.beat = v > 3.2 ? .42 : .66; if (s.drum) drum(.5 + .5 * S.din) }
    if (S.din > .97 && !S.loud) { S.loud = true; api.deed.tags.ruido = 1; api.say(s.loud) }
    S.note = S.rush > .4 ? 'Más despacio, que se enganchan' : s.text + ' · Ruido ' + '●'.repeat(Math.round(S.din * 6)) + '○'.repeat(6 - Math.round(S.din * 6));
    if (hypot(w.x - q.x, w.z - q.z) < (q.r || 7)) { api.say(q.say); if (++S.i >= s.spots.length) api.next(); else api.aim() }
  },
  aims: (s, S) => [{ r: 7, ...s.spots[min(S.i, s.spots.length - 1)] }]
});

// ---- the shoot-out between the cars for sale ----
// Chano's men stand behind something and keep the others' heads down (`allies`:
// [[who, x, z], …]); the player does the rest. Ends with the fight.
const ALLY = [[1.45, -.05, .08, 0], [1.4, -.2, .3, 0]];
addStep('asalto', {
  // s.ammo: rounds for the pistol, handed out before it starts.
  enter(s) { if (s.ammo) { hub.armoury.give(1, s.ammo); hub.selectWeapon(1) } },
  play(s, S, dt, api) {
    const b = hub.story.battle; if (!b) return api.next();
    S.t2 ??= s.allies.map(() => 1.5 + random() * 2);
    s.allies.forEach(([who, x, z], i) => {
      const n = api.actors.find(n => n.who === who); if (!n) return;
      if (hypot(x - n.x, z - n.z) > .5) { n.trip ??= { pts: [[x, z]], v: 3.6, i: 0, stop: 0, t: 0 }; return }
      n.trip = null; const foe = b.men.filter(m => m.state !== 'idle').sort((a, c) => far(a, n) - far(c, n))[0];
      if (!foe) return;
      n.h = atan2(foe.x - n.x, foe.z - n.z); n.armR = [...ALLY[0]]; n.armL = [...ALLY[1]]; n.gait[1] = 0;
      if ((S.t2[i] -= dt) > 0) return;
      S.t2[i] = random() < .5 ? .5 : 4 + random() * 4;
      const near = far(foe, me()) < 7 ? 2.5 : .8, to = { x: foe.x + (random() - .5) * near, y: foe.y + .5 + random(), z: foe.z + (random() - .5) * near };
      hub.shotFx({ x: n.x + sin(n.h) * .7, y: n.y + 1.4, z: n.z + cos(n.h) * .7 }, to, 'pistol', .4); if (random() < .35) foe.shy = max(foe.shy || 0, .4)
    });
    if (b.over) api.next()
  },
  aims: s => s.goal ? [s.goal] : []
});

// ---- things a mission leaves in the street ----
// Built from boxes the first time, shown while the mission `when` is played.
const extras = [];
export function leave(when, x, z, a, list, solid) { extras.push({ when, x, z, a, list, y: 0, solid }) }
export function board(when, x, z, a, w, h, y, paint, tilt = 0) { extras.push({ when, x, z, a, w, h, y, paint, tilt }) }
function make(o) {
  const g = new THREE.Group();
  if (o.list) for (const [x, y, z, w, h, d, c] of o.list) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), painted(c)); m.position.set(x, y, z); g.add(m) }
  else {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256 * o.h / o.w | 0; o.paint(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.MeshBasicMaterial({ map: t })); m.rotation.x = o.tilt; g.add(m);
    // The back of the card, plain.
    const b = new THREE.Mesh(m.geometry, painted(0xd8d2c0)); b.rotation.set(-o.tilt, PI, 0); g.add(b)
  }
  if (o.solid) {
    // [width, length, height] of what stops whoever walks into it.
    const [w, l, h] = o.solid; o.wall = localObstacle([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([u, v]) => [o.x + .5 * (u * w * cos(o.a) - v * l * sin(o.a)), o.z + .5 * (u * w * sin(o.a) + v * l * cos(o.a))]), 'wall'); o.wall.height = h
  }
  g.position.set(o.x, hub.standHeight(o.x, o.z, elevation(o.x, o.z)) + o.y, o.z); g.rotation.y = PI - o.a; return g
}
// A scene looked at by itself (tools/film.py) counts as its mission.
const owner = sc => Object.keys(scenes).find(id => { const o = scenes[id]; return o.open === sc || o.close === sc || Object.values(o.at || {}).includes(sc) });
setInterval(() => {
  const on = hub.story?.mission?.id || hub.cinema?.film && owner(hub.cinema.film.sc);
  for (const o of extras) { if (o.wall) o.wall.disabled = !o.g.visible; const yes = !!on && o.when === on && hypot(me().x - o.x, me().z - o.z) < 420; if (yes && !o.g) scene.add(o.g = make(o)); if (o.g) o.g.visible = yes }
}, 300);
