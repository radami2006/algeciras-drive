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
  const c = moor([x, z, a]);
  if (hub.walker || hub.craft !== c) hub.takeWheel(hub.craft === c ? { src: 'own', car: hub } : { src: 'craft', car: c });
  hub.speed = 0; hub.camAngle = hub.angle = a; hub.invalidate?.()
}
// The nearest launch, brought there; the player's own goes with whoever holds it.
function moor([x, z, a]) {
  const own = hub.craft?.kind.boat, c = own ? hub.craft : hub.fleet.filter(c => c.type === 'lancha').sort((p, q) => hypot(p.x - x, p.z - z) - hypot(q.x - x, q.z - z))[0];
  if (own) { hub.x = c.x = x; hub.z = c.z = z; hub.angle = c.a = a } else for (let i = 0; i < 40; i++) {
    // Beside whatever is moored there: the first place with room, from there outwards.
    const r = i ? 2 + i * .7 : 0, b = i * 2.4, at = { x: x + r * cos(b), z: z + r * sin(b), a }; hub.leaveCraft(c, at); if (hypot(c.x - at.x, c.z - at.z) < 1) break
  }
  return c
}
const start = (s, near = 60) => { if (s.from && (!afloat() || gap({ x: s.from[0], z: s.from[1] }) > near)) launch(s.from) };

// ---- broken water ----
// filas: [{z, d, pasos: [[x, width], ...]}]: across the way, a strip d metres deep where the sea
// breaks, all along, but for its gaps of smooth water.
const broken = (filas, x, z) => filas.find(f => Math.abs(z - f.z) < f.d / 2 && !f.pasos.some(([X, w]) => Math.abs(x - X) < w / 2));
const CELL = 15, FAR = 400, MANY = 950;
let foam = null;
// White water: a torn band, thick at its front edge and in threads behind it.
function froth() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); let k = 7; const r = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const v = r() ** 2.2, x = 128 + (r() - .5) * 236 * (1 - v * .25), end = 1 - Math.abs(x - 128) / 122, y = 10 + v * 106, s = (1.2 + r() * 7) * (1 - v * .7); if (end < r() * .6) continue;
    g.fillStyle = 'rgba(255,255,255,' + (.16 + .5 * (1 - v) * r()) + ')'; g.beginPath(); g.ellipse(x, y, s * (1.4 + r() * 2.4), s * .55, (r() - .5) * .5, 0, 7); g.fill()
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
}
function crests() {
  if (foam) return foam;
  // The front stands up a little, and the rest lies on the back of the wave.
  const g = new T.BufferGeometry(), P = [], U = [], rows = [[-.7, 0, 1], [0, .75, .9], [.9, .62, .72], [2.6, .28, .42], [5.2, .1, 0]], N = 6;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) { const u = a / N, [z, y, v] = rows[b], bow = 4 * u * (1 - u); P.push((u - .5) * 11, y * (.25 + .75 * bow), z + 1.6 * (1 - bow)); U.push(u, v) }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  foam = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: 0xdcebea, map: froth(), transparent: true, opacity: .95, depthWrite: false, side: T.DoubleSide }), MANY);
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
    S.agua += dt * .075 * clamp(v / 20, .25, 1.5); if (v > 13) hub.craft.v *= 1 - min(1, dt * .55);
    hub.angle += (random() - .5) * dt * .7;
    if ((S.knock = (S.knock || 0) - dt) <= 0 && v > 5) { S.knock = .5 + random() * .6; hub.jolt?.(4 + v * .12); thud() }
    if (!S.wet) { S.wet = true; api.say(s.rompe) }
  } else S.agua = max(0, S.agua - dt * .028);
  api.deed.seen = S.agua;
  if (S.agua >= 1) { api.fail('La lancha se ha llenado de agua'); return true }
  return !!f
}
const llena = S => ' · Agua ' + Math.round(S.agua * 100) + ' %';
const over = () => { if (foam) foam.count = 0 };

// {type: 'cruzar', from, x, z, r, filas: [{z, d, pasos, nota: [lines]}], rompe}: from strip to strip. The notebook
// says where the next one can be crossed, and marks it for a while.
addStep('cruzar', {
  enter(s, S) { start(s, 400); S.tide = 0; S.agua = 0; S.open = 0; S.read = new Set() },
  play(s, S, dt, api) {
    S.tide += dt; S.prompt = null; draw(s.filas, S.tide);
    if (!afloat()) { S.note = 'Vuelve a la lancha'; return }
    const south = s.z > s.from[1], next = s.filas.find(f => south ? f.z + f.d / 2 > hub.z : f.z - f.d / 2 < hub.z), wet = pound(s, S, dt, api);
    if (S.open > 0 && ((S.open -= dt) <= 0 || S.next !== next)) { S.open = 0; api.aim() }
    if (next && !S.open) S.prompt = ['Mirar la libreta', () => { S.open = 14; S.next = next; if (!S.read.has(next)) { S.read.add(next); api.say(next.nota) } api.aim() }];
    S.note = wet ? 'Aquí rompe: sal al agua lisa' + llena(S) : S.agua > .3 ? 'La lancha está achicando' + llena(S) : S.open ? 'Busca el paso de agua lisa' : s.text;
    if (gap(s) < s.r) { api.deed.seen = 0; over(); api.next() }
  },
  aims: (s, S) => S?.open && S.next ? S.next.pasos.map(([x, w]) => ({ x, z: S.next.z, r: min(30, w / 3) })) : [{ x: s.x, z: s.z, r: min(30, s.r) }]
});
// {type: 'atracar', from, x, z, r}: by boat to a place, and stopped there.
addStep('atracar', {
  enter(s) { start(s, s.near ?? 400) },
  play(s, S, dt, api) {
    const d = gap(s); if (!afloat()) { if (d < s.r * 1.5) return api.next(); S.note = 'Vuelve a la lancha'; return }
    S.note = d < s.r ? 'Suelta gas y deja que se pare' : s.text;
    if (d < s.r && Math.abs(hub.speed) < 2.5) api.next()
  },
  aims: s => [{ x: s.x, z: s.z, r: min(12, s.r) }]
});
// {type: 'zarpar', boat: [x, z, a]}: the launch where it was left this morning, and aboard.
addStep('zarpar', {
  enter(s, S) {
    const own = hub.craft?.kind.boat && hub.craft, c = own || hub.fleet.filter(c => c.type === 'lancha').sort((p, q) => hypot(p.x - s.boat[0], p.z - s.boat[1]) - hypot(q.x - s.boat[0], q.z - s.boat[1]))[0];
    S.boat = hypot(c.x - s.boat[0], c.z - s.boat[1]) > 6 ? moor(s.boat) : c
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
    start(s, 260); S.tide = 0; S.agua = 0; S.gone = 0; S.shots = 0;
    S.naves = keep('acoso', s.id, s.id, () => {
      const l = s.lanchas.map(o => { const b = new Nave('semirrigida', { x: o.from[0], z: o.from[1], a: atan2(hub.x - o.from[0], o.from[1] - hub.z), paint: 0x23272b }, o.crew.split(' ')); return { b, o, wait: 2 + random() * 2, far: 0, by: 0, wake: 0 } });
      return { l, off: () => l.forEach(n => n.b.off()) }
    }).l
  },
  play(s, S, dt, api) {
    S.tide += dt; draw(s.filas, S.tide);
    if (!afloat()) { S.note = 'Vuelve a la lancha'; return }
    if (hub.cinema?.on) return;
    const wet = pound(s, S, dt, api); let left = 0, close = 1e9;
    for (const n of S.naves) {
      const b = n.b, d = gap(b); if (n.out) { if (d > 900) b.g.visible = false; continue }
      left++; close = min(close, d);
      const rough = broken(s.filas, b.x, b.z), lead = clamp(d / 40, 0, 3), side = n === S.naves[0] ? 5 : -5;
      n.wake = rough ? 2.2 : max(0, n.wake - dt);
      b.path = [[hub.x + sin(hub.angle) * hub.speed * lead + cos(hub.angle) * side, hub.z - cos(hub.angle) * hub.speed * lead + sin(hub.angle) * side]];
      // They cut straight across instead of looking for the gap: the first at any row, the second from the third on.
      const f = s.filas.findIndex(f => hub.z < f.z + f.d / 2 + 330 && b.z > f.z - f.d / 2), i = S.naves.indexOf(n);
      if (f >= i * 2 && f >= 0) { const [X, W] = s.filas[f].pasos[0]; b.path = [[X + (i ? -1 : 1) * (W / 2 + 60), min(b.z - 60, s.filas[f].z + s.filas[f].d / 2 - 40)]] }
      b.top = n.wake ? 11 : d < 45 ? min(n.o.v, Math.abs(hub.speed) + max(0, d - 6) * .6) : n.o.v; if (rough && b.v > 12) b.v *= 1 - min(1, dt * 1.3);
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
    S.note = wet ? 'Aquí rompe: sal al agua lisa' + llena(S) : close < 11 ? '¡Sepárate, que te abordan!' : left ? s.text + ' · Quedan ' + left : 'Sigue hacia el norte';
    if (!left && gap(s) < s.r || !left && hub.z < s.z) { api.deed.seen = 0; over(); api.next() }
  },
  aims: s => [{ x: s.x, z: s.z, r: 30 }]
});
// Nothing white is left on the sea once the mission is somewhere else.
setInterval(() => { if (foam?.count && !['cruzar', 'acosado'].includes(hub.story?.cur?.type)) foam.count = 0 }, 500);
