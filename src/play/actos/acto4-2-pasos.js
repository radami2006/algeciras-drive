import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { localObstacle } from '../../core/roam.js';
import { T, scene } from '../../scene/world.js';
import { atm } from '../../scene/skystate.js';
import { clink, crash, thud } from '../../scene/sfx.js';
import { painted, person } from '../staging.js';
import { addStep } from '../pasos.js';
import { bare, gap, lend, object, some } from './acto1-pasos.js';
import { glow } from './acto1-rescate.js';

// Act 4, H23: changing hands half way, the hill in the dark, and the quay without lamps.
const { hypot, sin, cos, atan2, PI, min, max, abs, random } = Math;
const me = () => hub.walker || hub, ground = (x, z) => hub.standHeight(x, z, elevation(x, z));
const after = f => { const was = scene.onBeforeRender; scene.onBeforeRender = function (...a) { was?.apply(this, a); f() } };
const stepNo = (m, id) => m.steps.findIndex(s => s.id === id);

// ---- somebody else takes over ----
// {type: 'relevo', hero, x, z, y, a, title, below, clock, weather, guns, coche}: down to black and the player is `hero`, there.
// guns: [[number, rounds, spare], …] and nothing else; the player's own come back with the end of the mission. coche: {kind, paint}, at its wheel.
function arm(list) {
  const kept = hub.story.saved; kept.armas ??= hub.armoury.pack();
  // The pistol is in every new armoury: when it is not in the list it has to be taken away.
  const all = list.some(g => g[0] === 1) ? list : [[1, 0, 0, 1], ...list]; let which = 0; const out = [];
  for (const [i, r, s, no] of [...all].sort((a, b) => a[0] - b[0])) { which |= 1 << i; out.push(r, s, no ? 0 : 16) }
  hub.armoury.unpack([-which - 1, 0, ...out]); hub.selectWeapon?.(list.length ? list[0][0] : 0)
}
const custody = 'H23';
after(() => {
  const k = hub.story?.saved; if (!k?.armas || hub.story.mission || hub.story.active || k.k?.i === custody) return;
  hub.armoury.unpack(k.armas); delete k.armas; hub.saveRun?.()
});
addStep('relevo', {
  enter(s, S) { S.k = -1; hub.police.clear('') },
  play(s, S, dt, api) {
    const c = document.getElementById('curtain'); hub.keys = {}; hub.speed *= .95; if (hub.police.stars) hub.police.clear('');
    if (S.k < 0) { if (api.talking() && S.t < 14) return; S.k = 0; c.children[0].textContent = s.title || ''; c.children[1].textContent = s.below || ''; c.classList.add('on') }
    S.k += dt;
    if (S.k > .9 && !S.moved) {
      S.moved = true; hub.hero = s.hero || hub.hero; hub.rewear?.(); hub.police.hp = 100;
      if (s.clock !== undefined) hub.setHour(s.clock, true);
      if (s.weather) hub.setWeather(s.weather, true);
      if (s.guns) arm(s.guns);
      if (s.coche) { hub.spawn(s.x, s.z, s.a, undefined, true); const q = api.prop(s.coche.kind, s.x, s.z, s.a, s.coche.paint); hub.board({ src: 'traffic', car: q }); hub.walker = null; hub.angle = hub.camAngle = s.a; hub.speed = 0; hub.updateControls() }
      else {
        if (!hub.walker) hub.toggleVehicle();
        const w = hub.walker; w.task = null; w.air = false; hub.teleport({ x: s.x, z: s.z }); w.crouch = false;
        if (s.y !== undefined) { w.y = w.lastY = w.drawY = s.y; w.lastX = s.x; w.lastZ = s.z; w.vx = w.vz = 0; w.water = null; w.placed = true }
        w.yaw = w.heading = s.a || 0
      }
      hub.invalidate()
    }
    if (S.k > 3.1) { c.classList.remove('on'); api.next() }
  },
  aims: () => []
});

// ---- the hill of El Cobre ----
// `monte` in a mission: {from, to, arboles: [[x, z, size]], matas: [[x, z, size]], choza: [x, z, a], rio: [[x, z], …]}.
let hill = null;
const wood = {};
function grow() {
  if (wood.trunk) return wood;
  const blob = (k, r) => { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = r * (1 + .2 * sin(x * 6 + k) * cos(z * 5 + k * 2) + .14 * sin(y * 8 + k * 3)); p.setXYZ(i, x * q, y * q * .72, z * q) } g.computeVertexNormals(); return g };
  const join = list => { const out = new T.BufferGeometry(); for (const n of ['position', 'normal']) out.setAttribute(n, new T.Float32BufferAttribute(list.flatMap(g => [...(g.index ? g.toNonIndexed() : g).attributes[n].array]), 3)); return out };
  const limb = (a, b, r0, r1) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); return new T.CylinderGeometry(r1, r0, l, 8).translate(0, l / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())).translate(...a) };
  // Stripped of its cork up to the fork, and grey above.
  wood.trunk = join([limb([0, -.3, 0], [.12, 1.9, .05], .34, .27)]); wood.arms = join([limb([.1, 1.8, .05], [-1.1, 3.3, .4], .2, .11), limb([.1, 1.8, .05], [1.2, 3.5, -.3], .21, .1), limb([.12, 1.9, 0], [.2, 3.9, -1], .17, .09)]);
  wood.crown = join([blob(1, 1.55).translate(-1.2, 3.8, .5), blob(2, 1.7).translate(1.3, 4, -.3), blob(3, 1.5).translate(.1, 4.6, -1), blob(4, 1.3).translate(.2, 4.4, 1)]);
  wood.bush = join([blob(5, .85).translate(-.5, .5, .1), blob(6, .95).translate(.45, .55, -.2), blob(7, .7).translate(0, .85, .45)]);
  return wood
}
function plant(o) {
  const g = new T.Group(), w = grow(), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v = new T.Vector3(), s3 = new T.Vector3(), tint = new T.Color(), walls = [];
  const many = (geo, tone, list, vary) => { const m = new T.InstancedMesh(geo, painted(0xffffff), list.length); list.forEach(([x, z, k = 1], i) => { m.setMatrixAt(i, m4.compose(v.set(x, elevation(x, z), z), q.setFromAxisAngle(up, x * 1.7 + z), s3.setScalar(k))); m.setColorAt(i, tint.set(tone).multiplyScalar(1 + vary * sin(x * 3 + z))) }); m.frustumCulled = false; g.add(m) };
  many(w.trunk, 0x8a4a2e, o.arboles, .15); many(w.arms, 0x7a7266, o.arboles, .1); many(w.crown, 0x4d6240, o.arboles, .2); many(w.bush, 0x56683a, o.matas, .25);
  const block = (x, z, wide, l, h, a) => { const p = []; for (const [u, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + .5 * (u * wide * cos(a) - k * l * sin(a)), z + .5 * (u * wide * sin(a) + k * l * cos(a))); const b = localObstacle(p, 'wall'); b.height = h; walls.push(b) };
  for (const [x, z, k = 1] of o.arboles) block(x, z, .6 * k, .6 * k, 3, 0);
  // A hut without a roof, open downhill.
  if (o.choza) {
    const [x, z, a] = o.choza, hut = new T.Group(), y = elevation(x, z), put = (X, Y, Z, W, H, D, c) => { const m = new T.Mesh(new T.BoxGeometry(W, H, D), painted(c)); m.position.set(X, Y, Z); m.frustumCulled = false; hut.add(m) };
    for (const [X, Z, W, D, H] of [[0, 2.1, 4.6, .45, 1.15], [-2.1, 0, .45, 4.2, 1.35], [2.1, .5, .45, 3.2, .95]]) { put(X, H / 2 - .4, Z, W, H + .8, D, 0x9a9282); block(x + X * cos(a) - Z * sin(a), z + X * sin(a) + Z * cos(a), W, D, H, a) }
    for (let i = 0; i < 26; i++) { const s = i % 3, u = (i * .37) % 1 - .5; put(s ? (s === 1 ? -2.1 : 2.1) + .02 : u * 4.4, .2 + (i * .53) % 1 * .6, s ? u * 3 + .4 : 2.1, s ? .5 : .45, .26, s ? .5 : .5, i % 2 ? 0x8a8272 : 0xa8a090) }
    // An old plough: what there is in there.
    put(.6, .35, .9, .1, .1, 1.8, 0x5a3b28); put(.6, .2, .1, .5, .3, .08, 0x6d5a4c); put(.45, .5, 1.6, .5, .06, .06, 0x5a3b28); put(-1, .15, 1.3, .7, .3, .5, 0x7a705e);
    hut.position.set(x, y, z); hut.rotation.y = -a; g.add(hut)
  }
  if (o.rio) {
    const pos = [], pts = []; for (let i = 0; i < o.rio.length - 1; i++) for (let t = 0; t < 10; t++) { const [a, b] = [o.rio[i], o.rio[i + 1]], u = t / 10; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]) } pts.push(o.rio.at(-1));
    const rim = pts.map(([x, z], i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = hypot(dx, dz) || 1, W = 4 + .9 * sin(i * .7), n = [-dz / d, dx / d]; return [-1, -.5, 0, .5, 1].map(k => { const X = x + n[0] * W * k, Z = z + n[1] * W * k; return [X, elevation(X, Z) + .1, Z] }) });
    for (let i = 0; i < rim.length - 1; i++) for (let j = 0; j < 4; j++) { const [a, b, c, d] = [rim[i][j], rim[i][j + 1], rim[i + 1][j + 1], rim[i + 1][j]]; pos.push(...a, ...b, ...c, ...a, ...c, ...d) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const water = painted(0x3a5e66, .9); water.side = T.DoubleSide; const m = new T.Mesh(geo, water); m.frustumCulled = false; g.add(m);
    const rocks = pts.flatMap(([x, z], i) => i % 2 ? [] : [[x + 4.6 * sin(i * 2.1), z + 4.4 * cos(i * 1.3), .3 + .25 * abs(sin(i))]]); many(new T.IcosahedronGeometry(1, 1), 0x8d8a80, rocks, .2)
  }
  scene.add(g); return { g, walls, off() { g.removeFromParent(); for (const b of walls) { b.p.fill(1e7); b.disabled = true } } }
}
after(() => {
  const m = hub.story?.mission, o = m?.monte, i = hub.story?.step, on = o && i >= stepNo(m, o.from) && i <= stepNo(m, o.to) && hypot(me().x - o.arboles[0][0], me().z - o.arboles[0][1]) < 1300;
  if (!on) { hill?.off(); hill = null; return }
  hill ??= plant(o); hill.g.visible = !hub.cinema?.on
});
const span = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = max(0, min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * t - p.x, a[1] + dz * t - p.z) };
const wet = (p, line) => line.some((q, i) => i && span(p, line[i - 1], q) < 4.6);

// ---- men with torches behind ----
const beam = (() => { let g; return () => { g ??= new T.ConeGeometry(2.4, 16, 18, 1, true).translate(0, -8, 0).rotateX(-PI / 2 + .08); return new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .11, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })) } })();
const pack = { men: [], S: null };
const scatter = () => { for (const m of pack.men) { m.cone.removeFromParent(); m.lamp.removeFromParent(); m.cone.material.dispose() } pack.men = [] };
// {type: 'monte', x, z, r, men: [[who, x, z]], esposado, tarea: 'huir' | 'soltar' | 'rio', shout, lost, why, …}
//   huir    get to the place. Cuffed, whoever runs for long falls on his face. Behind a trunk or bent double in the scrub nobody sees him.
//   soltar  inside the hut, `times` tries with `verb`; every one makes a noise, and they come to noise.
//   rio     along the water, which keeps no tracks: out of it they find the way again.
addStep('monte', {
  enter(s, S) {
    bare(); scatter(); pack.S = S; S.free = 9; S.calls = 0; S.hot = false; S.fall = S.down = S.heat = S.n = S.trail = 0; const p = me();
    pack.men = s.men.map(([who, x, z], i) => { const n = person(who); Object.assign(n, { who, x, z, y: ground(x, z), h: atan2(p.x - x, p.z - z), eye: null, beside: false, acts: false, down: false, under: null, cue: null }); const cone = beam(), lamp = glow(); lamp.scale.setScalar(1.3); scene.add(cone, lamp); return { n, cone, lamp, goal: [p.x, p.z], think: .25 * i, sees: false, wait: (s.wait ?? 2) + i * .7 } });
    lend(S, () => { hub.toting = false; object('esposas').visible = false; if (pack.S === S) { scatter(); pack.S = null } })
  },
  play(s, S, dt, api) {
    const w = hub.walker, o = hub.story.mission.monte, p = me(); if (!w) { S.note = 'Sigue a pie'; return }
    if (hub.weapon) bare(); if (hub.police.stars) hub.police.clear('');
    const run = (w.speed || 0) > 3.4, cuffs = object('esposas');
    cuffs.visible = hub.toting = !!s.esposado && !w.air && !hub.cinema?.on;
    if (s.esposado) { const a = w.heading ?? w.yaw; cuffs.position.set(p.x + sin(a) * .4, (w.drawY ?? w.y) + (w.crouch ? .72 : 1.02), p.z - cos(a) * .4); cuffs.rotation.y = -a }
    // With the hands tied, a long run downhill ends on the ground.
    if (s.esposado) {
      if (S.down > 0) { S.down -= dt; hub.keys = {}; w.crouch = true; S.note = 'Te has caído. Arriba'; if (S.down <= 0) w.crouch = false }
      else { S.fall = max(0, S.fall + (run ? .24 : -.5) * dt); if (S.fall >= 1) { S.fall = 0; S.down = 1.5; thud(); crash(.15); S.noise = 1; if (!api.talking()) api.say([some(s.trip)]) } }
    }
    const inHut = o.choza && hypot(p.x - o.choza[0], p.z - o.choza[1]) < 2.6, stream = s.tarea === 'rio' && wet(p, o.rio), low = !!w.crouch && !(S.down > 0);
    const brush = low && o.matas.some(([x, z, k = 1]) => hypot(x - p.x, z - p.z) < 1.9 * k + .5);
    const behind = n => o.arboles.some(([x, z]) => hypot(x - p.x, z - p.z) < 3.4 && span({ x, z }, [n.x, n.z], [p.x, p.z]) < .55);
    if (S.heat > 0) S.heat = max(0, S.heat - .13 * dt);
    let seen = false, close = 99;
    for (const m of pack.men) {
      const n = m.n, d = hypot(p.x - n.x, p.z - n.z); if (!api.actors.includes(n)) api.actors.push(n); close = min(close, d);
      if ((m.wait -= dt) > 0) continue;
      if ((m.think -= dt) <= 0) {
        m.think = .35; const face = cos(atan2(p.x - n.x, p.z - n.z) - n.h) > .4;
        const reach = (inHut ? 3.2 : stream ? 8 : brush ? 3.6 : low ? 13 : run ? 46 : 30) * (face ? 1 : .3);
        m.sees = d < reach && !behind(n);
        if (m.sees) m.goal = [p.x, p.z];
        else if (S.noise > 0 && d < 70) m.goal = [p.x + (random() - .5) * 9, p.z + (random() - .5) * 9];
        else if (s.tarea === 'rio' && S.trail > .6) m.goal = [p.x, p.z];
        else if (hypot(m.goal[0] - n.x, m.goal[1] - n.z) < 2.5) { const a = random() * 2 * PI, r = 8 + random() * 15; m.goal = [n.x + sin(a) * r * .7 + (p.x - n.x) / (d || 1) * (d > 30 ? 9 : 2), n.z + cos(a) * r * .7 + (p.z - n.z) / (d || 1) * (d > 30 ? 9 : 2)] }
        // Round the hut they look, and pass by: only noise takes them inside.
        if (s.tarea === 'soltar' && inHut && !m.sees && !(S.noise > 0)) { const a = m.goal[0] - o.choza[0], b = m.goal[1] - o.choza[1], l = hypot(a, b); if (l < 7) { const u = l > .5 ? [a / l, b / l] : [n.x > o.choza[0] ? 1 : -1, .3]; m.goal = [o.choza[0] + u[0] * 9, o.choza[1] + u[1] * 9] } }
        n.trip = { pts: [m.goal], v: m.sees ? 4.5 : S.noise > 0 ? 3.6 : 2.4, i: 0, stop: 0, t: 0 }
      }
      seen ||= m.sees; if (d < 1.6 && m.sees) return api.fail(s.why)
    }
    S.noise = max(0, (S.noise || 0) - dt * .4); S.free = seen ? 0 : S.free + dt;
    if (seen !== S.hot && (seen || S.free > 2.5)) { S.hot = seen; if (!api.talking()) { const l = seen ? s.shout : s.lost; api.say([l[S.calls++ % l.length]]) } }
    if (S.down > 0) return;
    if (s.tarea === 'soltar') return loosen(s, S, dt, api, o, inHut, close);
    if (s.tarea === 'rio') {
      S.trail = max(0, S.trail + (stream || !S.dipped ? -.2 : .11) * dt); if (stream && !S.dipped) { S.dipped = true; api.say(s.dip) }
      S.note = seen ? '¡Te ven! Al agua, y sigue' : !S.dipped ? s.text : stream ? 'Sigue el río por dentro del agua: ahí no dejas rastro' : 'Vuelve al agua: fuera dejas rastro';
      if (stream && run && (S.splash = (S.splash || 0) - dt) <= 0) { S.splash = .45; thud() }
    } else S.note = seen ? close < 10 ? '¡Los tienes encima! Pon un árbol en medio' : 'Te ven: mete árboles por medio' : S.fall > .55 ? 'Con las manos atadas te vas a caer: afloja' : brush ? 'En las matas no te ven. Sigue cuando pasen' : low ? 'Te han perdido. Sigue agachado, de mata en mata' : s.text;
    if (api.there({ on: 'foot', x: s.x, z: s.z, r: s.r })) api.next()
  },
  aims: (s, S) => s.tarea === 'soltar' ? [{ x: s.x, z: s.z, r: 1.6 }] : [{ x: s.x, z: s.z, r: s.r }]
});
function loosen(s, S, dt, api, o, inHut, close) {
  if (!inHut) { S.note = 'Métete en la choza'; return }
  if (S.work > 0) { hub.keys = {}; if ((S.beat = (S.beat || 0) - dt) <= 0) { S.beat = .32; clink(.22) } if ((S.work -= dt) <= 0) { S.n++; S.heat += .36; api.say(s.done?.[S.n - 1]); if (S.n >= s.times) { thud(); return api.next() } } return }
  if (S.heat >= .95) { S.heat = .94; S.noise = 2.4; if (!api.talking()) api.say([some(s.heard)]) }
  if (S.noise > 1.2 && close < 7 && S.greedy) return api.fail(s.why);
  S.note = close < 9 ? 'Están ahí fuera: ni respires' : S.heat > .6 ? 'Has hecho mucho ruido: espera un poco' : s.text + ' (' + S.n + '/' + s.times + ')';
  S.prompt = [s.verb, () => { S.greedy = close < 7; S.work = 1.25; if (S.greedy) { S.heat += .5; S.noise = 2.4 } }]
}
after(() => {
  if (!pack.men.length) return; const t = performance.now() / 1000;
  pack.men.forEach((m, i) => { const n = m.n; m.cone.visible = m.lamp.visible = !hub.cinema?.on; m.cone.position.set(n.x + sin(n.h) * .4, n.y + 1.2, n.z + cos(n.h) * .4); m.lamp.position.copy(m.cone.position); m.cone.rotation.y = n.h + PI + sin(t * 1.6 + i * 2) * (m.sees ? .06 : .6) })
});

// ---- the lamps go off ----
// `oscuro: {from, to, x, z, r, casas}` in a mission: no street lamps within r of there; casas, what is left of the lit windows (0 to 1).
// `apagon: [k, casas]` in a step: the lamps of everywhere, little by little.
let dark = 1, homes = 1, then = 0;
after(() => {
  const m = hub.story?.mission, i = hub.story?.step, now = performance.now() / 1000, dt = min(.1, now - then); then = now;
  const q = m?.oscuro, p = me(), on = q && i >= stepNo(m, q.from) && i <= stepNo(m, q.to) && hypot(p.x - q.x, p.z - q.z) < q.r, all = m && m.steps.slice(0, i + 1).findLast(s => s.apagon)?.apagon;
  const L = on ? 0 : all ? all[0] : 1, H = on ? q.casas ?? 1 : all ? all[1] : 1;
  dark += max(-dt * 1.4, min(dt * 1.4, L - dark)); homes += max(-dt * .8, min(dt * .8, H - homes));
  if (hub.cinema?.on && !all) return;
  if (dark < .999) { atm.lampK.value = min(atm.lampK.value, dark); if (dark < .5) for (const v of atm.lamps.value) v.y = -1e5 } if (homes < .999) { atm.litK.value = min(atm.litK.value, homes); atm.shopK.value = min(atm.shopK.value, homes) }
});

// ---- down to the last round ----
// {type: 'ultimas', fight, seconds, dry, few}: the men do not stop coming; it ends when there is nothing left to shoot, or with the clock.
const left = () => { let n = 0; for (let i = 1; i < 14; i++) if (i !== 9) n += hub.armoury.total(i); return n };
addStep('ultimas', {
  enter(s, S) { S.all = max(1, left()) },
  play(s, S, dt, api) {
    const n = left(); S.note = n ? s.text + ' · Te quedan ' + n + (n === 1 ? ' bala' : ' balas') : 'No te queda ni una';
    if (n < S.all * .35 && !S.few) { S.few = true; api.say(s.few) }
    if ((!n || S.t > s.seconds || S.t > 20 && hub.story.battle?.over) && !S.end) { S.end = .1; hub.selectWeapon(0); for (let i = 1; i < 14; i++) if (hub.armoury.total(i) && i !== 9) hub.armoury.rounds[i] = hub.armoury.spare[i] = 0; api.say(s.dry) }
    if (S.end && (S.end += dt) > 2 && !api.talking()) api.next()
  },
  aims: () => []
});
