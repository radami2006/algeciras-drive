import { hub } from '../../core/hub.js';
import { T, scene } from '../../scene/world.js';
import { WEAPONS } from '../../core/weapons.js';
import { thud } from '../../scene/sfx.js';
import { addStep } from '../pasos.js';
import { gap } from './acto1-pasos.js';
import { Nave, keep } from './acto1-mar.js';

// H21: the Strait crossed by reading it, and crossed back with two boats behind.
const { hypot, sin, cos, atan2, floor, min, max, random } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const afloat = () => !hub.walker && !!hub.craft?.kind.boat;

// The player at the helm of a launch, at that place. `from`: [x, z, heading].
function launch([x, z, a]) {
  const c = afloat() ? hub.craft : hub.fleet.filter(c => c.type === 'lancha').sort((p, q) => gap(p) - gap(q))[0];
  if (hub.craft === c) hub.shedCraft?.();
  hub.leaveCraft(c, { x, z, a }); hub.takeWheel({ src: 'craft', car: c }); hub.speed = 0
}
const start = (s, near = 60) => { if (s.from && (!afloat() || gap({ x: s.from[0], z: s.from[1] }) > near)) launch(s.from) };

// ---- broken water ----
// filas: [{z, d, pasos: [[x, width], ...]}]: across the way, a strip d metres deep where the sea
// breaks, all along, but for its gaps of smooth water.
const broken = (filas, x, z) => filas.find(f => Math.abs(z - f.z) < f.d / 2 && !f.pasos.some(([X, w]) => Math.abs(x - X) < w / 2));
const CELL = 19, FAR = 400, MANY = 620;
let foam = null;
function crests() {
  if (foam) return foam;
  const g = new T.BufferGeometry(), v = [], k = [];
  // A crest seen from anywhere: a low ridge, and the white it leaves lying behind.
  const quad = (a, b, c, d, p, q) => { for (const [i, s] of [[a, p], [b, p], [c, q], [a, p], [c, q], [d, q]]) { v.push(...i); k.push(s, s, s) } };
  quad([-5, 0, 0], [5, 0, 0], [3.4, 1.15, .5], [-3.4, 1.15, .5], .5, 1); quad([-3.4, 1.15, .5], [3.4, 1.15, .5], [5.6, .1, 3.6], [-5.6, .1, 3.6], 1, .32);
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T.Float32BufferAttribute(k, 3));
  foam = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xdcebea, vertexColors: true, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }), MANY);
  foam.frustumCulled = false; foam.renderOrder = 3; scene.add(foam); return foam
}
const dummy = new T.Object3D(), noise = (i, j) => { const s = sin(i * 127.1 + j * 311.7) * 43758.5453; return s - floor(s) };
function draw(filas, t) {
  const m = crests(); let n = 0; const day = clamp(((hub.clock?.hour ?? 12) - 5.6) / 2, 0, 1) * clamp((21 - (hub.clock?.hour ?? 12)) / 1.5, 0, 1);
  m.material.color.setHex(0xdcebea).multiplyScalar(.5 + .5 * day); m.visible = !hub.cinema?.on;
  for (const f of filas) {
    const j0 = floor(max(f.z - f.d / 2, hub.z - FAR) / CELL), j1 = floor(min(f.z + f.d / 2, hub.z + FAR) / CELL); if (j1 < j0) continue;
    for (let j = j0; j <= j1; j++) for (let i = floor((hub.x - FAR) / CELL); i <= floor((hub.x + FAR) / CELL) && n < MANY; i++) {
      const r = noise(i, j), x = (i + r) * CELL, z = (j + noise(j, i)) * CELL; if (!broken([f], x, z)) continue;
      const beat = max(0, sin(t * (.9 + r * .5) + r * 40)), k = .35 + .85 * beat;
      dummy.position.set(x, (hub.waveHeight?.(x, z) || 0) - .25 + .25 * beat, z); dummy.rotation.y = -.5 + r * .9; dummy.scale.set(.7 + r * .7, k, .8 + r * .5); dummy.updateMatrix(); m.setMatrixAt(n++, dummy.matrix)
    }
  }
  m.count = n; m.instanceMatrix.needsUpdate = true
}
// What broken water does to the player's boat; true while in it.
function pound(s, S, dt, api) {
  const f = afloat() && broken(s.filas, hub.x, hub.z), v = Math.abs(hub.speed); S.agua ??= 0;
  if (f) {
    S.agua += dt * .062 * clamp(v / 20, .25, 1.5); if (v > 15) hub.speed *= 1 - min(1, dt * .75);
    hub.angle += (random() - .5) * dt * .7;
    if ((S.knock = (S.knock || 0) - dt) <= 0 && v > 5) { S.knock = .5 + random() * .6; hub.jolt?.(4 + v * .12); thud() }
    if (!S.wet) { S.wet = true; api.say(s.rompe) }
  } else S.agua = max(0, S.agua - dt * .028);
  api.deed.seen = S.agua;
  if (S.agua >= 1) { api.fail('La lancha se ha llenado de agua'); return true }
  return !!f
}
const over = () => { if (foam) foam.count = 0 };

// {type: 'cruzar', from, x, z, r, filas: [{z, d, pasos, nota: [lines]}], rompe}: from strip to strip. The notebook
// says where the next one can be crossed, and marks it for a while.
addStep('cruzar', {
  enter(s, S) { start(s, 400); S.clock = 0; S.agua = 0; S.open = 0; S.read = new Set() },
  play(s, S, dt, api) {
    S.clock += dt; S.prompt = null; draw(s.filas, S.clock);
    if (!afloat()) { S.note = 'Vuelve a la lancha'; return }
    const south = s.z > s.from[1], next = s.filas.find(f => south ? f.z + f.d / 2 > hub.z : f.z - f.d / 2 < hub.z), wet = pound(s, S, dt, api);
    if (S.open > 0 && ((S.open -= dt) <= 0 || S.next !== next)) { S.open = 0; api.aim() }
    if (next && !S.open) S.prompt = ['Mirar la libreta', () => { S.open = 14; S.next = next; if (!S.read.has(next)) { S.read.add(next); api.say(next.nota) } api.aim() }];
    S.note = wet ? 'Aquí rompe: sal al agua lisa' : S.agua > .35 ? 'La lancha está achicando' : S.open ? 'Busca el paso de agua lisa' : s.text;
    if (gap(s) < s.r) { api.deed.seen = 0; over(); api.next() }
  },
  aims: (s, S) => S?.open && S.next ? S.next.pasos.map(([x, w]) => ({ x, z: S.next.z, r: min(30, w / 3) })) : [{ x: s.x, z: s.z, r: min(30, s.r) }]
});
// {type: 'atracar', from, x, z, r}: by boat to a place, and stopped there.
addStep('atracar', {
  enter(s) { start(s, s.near ?? 400) },
  play(s, S, dt, api) {
    if (!afloat()) { S.note = 'Vuelve a la lancha'; return }
    const d = gap(s); S.note = d < s.r ? 'Suelta gas y deja que se pare' : s.text;
    if (d < s.r && Math.abs(hub.speed) < 2.5) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: min(12, s.r) }]
});
// {type: 'zarpar', boat: [x, z, a]}: the launch where it was left this morning, and aboard.
addStep('zarpar', {
  enter(s, S) {
    const [x, z, a] = s.boat, c = hub.fleet.filter(c => c.type === 'lancha').sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0];
    if (hub.craft === c && hub.walker) hub.shedCraft?.(); if (hypot(c.x - x, c.z - z) > 6 && hub.craft !== c) hub.leaveCraft(c, { x, z, a }); S.boat = c
  },
  play(s, S, dt, api) {
    if (afloat()) return api.next();
    S.prompt = null; if (hub.walker && gap(S.boat) < 11) S.prompt = ['Subir a la lancha', () => hub.takeWheel(hub.craft === S.boat ? { src: 'own', car: hub } : { src: 'craft', car: S.boat })]
  },
  aims: (s, S) => [{ x: S.boat?.x ?? s.boat[0], z: S.boat?.z ?? s.boat[1], r: 4, over: 2.6 }]
});

// {type: 'acosado', from, x, z, r, filas, lanchas: [{from: [x, z], crew: 'one two', v}], mide, lost: [[lines], ...], cerca}: two
// boats behind. They go as fast as the player, and do not look at the water they get into.
addStep('acosado', {
  enter(s, S) {
    start(s, 260); S.clock = 0; S.agua = 0; S.gone = 0; S.shots = 0;
    S.naves = keep('acoso', s.id, s.id, () => {
      const l = s.lanchas.map(o => { const b = new Nave('semirrigida', { x: o.from[0], z: o.from[1], a: atan2(hub.x - o.from[0], o.from[1] - hub.z), paint: 0x23272b }, o.crew.split(' ')); return { b, o, wait: 2 + random() * 2, far: 0, by: 0, wake: 0 } });
      return { l, off: () => l.forEach(n => n.b.off()) }
    }).l
  },
  play(s, S, dt, api) {
    S.clock += dt; draw(s.filas, S.clock);
    if (!afloat()) { S.note = 'Vuelve a la lancha'; return }
    if (hub.cinema?.on) return;
    const wet = pound(s, S, dt, api); let left = 0, close = 1e9;
    for (const n of S.naves) {
      const b = n.b, d = gap(b); if (n.out) { if (d > 900) b.g.visible = false; continue }
      left++; close = min(close, d);
      const rough = broken(s.filas, b.x, b.z), lead = clamp(d / 40, 0, 3), side = n === S.naves[0] ? 5 : -5;
      n.wake = rough ? 2.2 : max(0, n.wake - dt);
      b.path = [[hub.x + sin(hub.angle) * hub.speed * lead + cos(hub.angle) * side, hub.z - cos(hub.angle) * hub.speed * lead + sin(hub.angle) * side]];
      b.top = n.wake ? 11 : d < 16 ? min(n.o.v, Math.abs(hub.speed)) : n.o.v; if (rough && b.v > 12) b.v *= 1 - min(1, dt * 1.3);
      n.far = d > s.lejos ? n.far + dt : 0;
      if (n.far > 1.6) { n.out = true; b.path = [[b.x + 900 * side, b.z + 300]]; b.top = 14; api.say(s.lost?.[S.gone++]); continue }
      n.by = d < 11 ? n.by + dt : max(0, n.by - dt * 2); if (n.by > 4.5) return api.fail('Te han abordado');
      if (d < 120 && !rough && (n.wait -= dt) <= 0) {
        const w = WEAPONS.find(w => w.id === 'pistol') || WEAPONS[1], y = hub.waveHeight?.(b.x, b.z) || 0; n.n = (n.n || 0) + 1; n.wait = n.n % 3 ? .5 : 2.6 + random() * 2;
        hub.gunmen.round({ x: b.x + sin(b.a) * 1.4, y: y + 1.7, z: b.z - cos(b.a) * 1.4 }, { x: hub.x, y: (hub.waveHeight?.(hub.x, hub.z) || 0) + 1.1, z: hub.z }, .06 * hub.gunmen.mercy, w, { side: 'narco', x: b.x, z: b.z }, { force: .7 });
        if (!S.fired) { S.fired = true; api.say(s.tiros) }
      }
    }
    if (close < 40 && !S.near) { S.near = true; api.say(s.cerca) }
    S.note = wet ? 'Aquí rompe: sal al agua lisa' : close < 11 ? '¡Sepárate, que te abordan!' : left ? s.text + ' · Quedan ' + left : 'Sigue hacia el norte';
    if (!left && gap(s) < s.r || !left && hub.z < s.z) { api.deed.seen = 0; over(); api.next() }
  },
  aims: s => [{ x: s.x, z: s.z, r: 30 }]
});
// Nothing white is left on the sea once the mission is somewhere else.
setInterval(() => { if (foam?.count && !['cruzar', 'acosado'].includes(hub.story?.cur?.type)) foam.count = 0 }, 500);
