import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { T, scene } from '../../scene/world.js';
import { person } from '../staging.js';
import { addStep } from '../pasos.js';
import { addThings } from '../platos/util.js';
import { bare } from './acto1-pasos.js';
import { glow } from './acto1-rescate.js';

// Act 1, the marsh of Palmones by night: reeds, a heron, and men with torches.
const { hypot, sin, cos, PI, min, atan2, random } = Math;

// A word in small squares, for the screen of a telephone: rows of three bits.
const LETTERS = { C: [7, 4, 4, 4, 7], H: [5, 5, 7, 5, 5], A: [7, 5, 7, 5, 5], N: [7, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], S: [7, 4, 7, 1, 7], B: [6, 5, 6, 5, 6], L: [4, 4, 4, 4, 7], R: [6, 5, 6, 5, 5], D: [6, 5, 5, 5, 6], E: [7, 4, 7, 4, 7], U: [5, 5, 5, 5, 7], '.': [0, 0, 0, 0, 2], ' ': [0, 0, 0, 0, 0] };
// y: how high they lie.
const word = (w, x, z, k, tone, y = .0125) => [...w].flatMap((c, i) => LETTERS[c].flatMap((row, j) => [4, 2, 1].flatMap((bit, n) => row & bit ? [[x + (i * 4 + n) * k, y, z + j * k, k, .001, k, tone]] : [])));
addThings({
  // A clump of reeds as tall as a man bent double.
  junco: () => Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = .12 + .04 * i, h = 1.15 + .75 * ((i * 7) % 5) / 5, x = r * cos(a), z = r * sin(a); return [[x, h / 2, z, .03, h, .03, [0x6f7a3c, 0x8a8a4a, 0x5d6a34, 0x9a9458][i % 4]], ...i % 4 ? [] : [[x, h + .09, z, .05, .2, .05, 0x5a3f28]]] }).flat(),
  naranja: () => [[0, .025, 0, .05, .05, .05, 0xe8862a], [0, .025, 0, .056, .036, .036, 0xe8862a], [.014, .048, .008, .036, .01, .036, 0xf3d9a0], [-.022, -.02, .02, .012, .06, .02, 0xe8862a]],
  // The lamp inside a car.
  farol: () => [[0, 0, 0, .13, .025, .08, 0xfff2cf]],
  // A heron: legs, body, neck, and the wings open.
  garza: () => [[0, .55, 0, .2, .2, .5, 0xa9b2b8], [0, .78, -.3, .07, .34, .07, 0xc6ccd0], [0, .97, -.4, .08, .08, .2, 0xd8dcde], [0, .97, -.56, .03, .03, .2, 0xd9a13a], [-.5, .64, .03, .85, .03, .36, 0x7f8a94], [.5, .64, .03, .85, .03, .36, 0x7f8a94], [-1.05, .7, .08, .4, .02, .26, 0x3a4148], [1.05, .7, .08, .4, .02, .26, 0x3a4148], [0, .5, .5, .03, .03, .55, 0x5a5648]],
  pipas: () => [[0, .06, 0, .1, .12, .06, 0xd9b45a], [0, .125, 0, .11, .02, .065, 0x8a2f2a], [0, .06, -.031, .07, .05, .004, 0xf0e6c8]],
  panuelo: () => [[0, .01, 0, .2, .02, .16, 0xf0ede4], [.03, .02, .03, .12, .03, .1, 0xdcd8cc]],
  // Saúl's telephone, lit, with a name on it.
  movil: () => [[0, .005, 0, .08, .01, .16, 0x15181b], [0, .0108, 0, .072, .001, .146, 0x1f5a41], ...word('CHANO', -.0285, -.045, .003, 0xf4f1e8), [-.018, .0125, .045, .02, .001, .02, 0xc8402f], [.018, .0125, .045, .02, .001, .02, 0x4faa5a]],
  // Goes with the black car of a scene: its headlamps on, and its red lights behind.
  faros: () => [[0, .3, 0, .02, .02, .02, 0x15181c]],
  // Both hands in bandages, one box for each hand.
  vendas: () => [[0, 0, 0, .105, .095, .15, 0xf2efe8], [0, .02, -.045, .11, .018, .025, 0xdedad0], [0, -.02, .03, .11, .018, .025, 0xdedad0]]
});

// ---- the lamps of the black car, and the other hand ----
const lamps = [];
function carLamps() {
  const f = hub.cinema?.on && hub.cinema.film, c = f?.things?.get('faros') && f.cars?.get('negro');
  if (!c) { for (const l of lamps) l.visible = false; return }
  if (!lamps.length) for (let i = 0; i < 4; i++) { const l = glow(); if (i > 1) l.material.color.set(0xff2a18); scene.add(l); lamps.push(l) }
  const y = hub.standHeight(c.x, c.z, elevation(c.x, c.z)), s = sin(c.a), k = cos(c.a);
  lamps.forEach((l, i) => { const u = i % 2 ? .68 : -.68, v = i > 1 ? -2.35 : 2.35; l.visible = true; l.position.set(c.x + k * u + s * v, y + .72, c.z + s * u - k * v); l.scale.setScalar(i > 1 ? 1.1 : 2.6) })
}
function otherHand() {
  const f = hub.cinema?.on && hub.cinema.film, L = f?.things?.get('vendaI'), R = f?.things?.get('vendaD'), n = f?.cast?.get('Quini')?.n; if (!L || !R || !n) return;
  const fx = sin(n.h), fz = cos(n.h), dx = R.g.position.x - n.x, dz = R.g.position.z - n.z, a = dx * fx + dz * fz;
  L.g.position.set(n.x + 2 * a * fx - dx, R.g.position.y, n.z + 2 * a * fz - dz); L.g.rotation.copy(R.g.rotation); L.g.updateMatrixWorld(true)
}
{ const was = scene.onBeforeRender; scene.onBeforeRender = function (...a) { was?.apply(this, a); carLamps(); otherHand() } }

// ---- the heron ----
// It leaves in the scene as birds do: up and away, beating its wings.
{
  const was = scene.onBeforeRender; let last = 0;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); const now = performance.now() / 1000, dt = min(.1, now - last); last = now;
    const q = hub.cinema?.on && hub.cinema.film?.things?.get('garza'); if (!q || q.o.hide || !q.g.visible) return;
    q.t = (q.t || 0) + dt; q.o.x += dt * 2.6; q.o.y = (q.o.y || 0) + dt * 1.9; q.o.z -= dt * 1.4; const f = sin(q.t * 13) * .5;
    for (const [i, s, x] of [[4, -1, .5], [5, 1, .5], [6, -1, 1.05], [7, 1, 1.05]]) { const w = q.g.children[i]; w.rotation.z = s * f; w.position.y = .64 + sin(f) * x }
  }
}

// ---- men with torches ----
const cone = (() => { let g; return () => { g ??= new T.ConeGeometry(2.6, 15, 18, 1, true).translate(0, -7.5, 0).rotateX(-PI / 2 + .07); return new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .12, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })) } })();
const band = { men: [], id: null };
function dismiss() { for (const m of band.men) { m.beam.removeFromParent(); m.lamp.removeFromParent(); m.beam.material.dispose() } band.men = []; band.id = null }
const reeds = p => (hub.story.mission?.atrezo || []).some(o => o.que === 'junco' && hypot(o.x - p.x, o.z - p.z) < 3.4);
// {type: 'huida', x, z, r, men: [[x, z]], shout, lost, why}: they come after the player with torches. Bent double they lose
// sight of one sooner, and among the reeds sooner still. They go to where they last saw something, and look about.
addStep('huida', {
  enter(s, S) {
    bare(); dismiss(); band.id = hub.story.mission.id; S.free = 0; S.calls = 0; S.hot = false; const p = hub.walker || hub;
    // After a retry the player is far ahead or right among them: they always start behind.
    band.men = s.men.map(([x, z], i) => { const n = person(['Matón', 'Peón6', 'Peón5'][i]); n.x = x; n.z = z; n.y = hub.standHeight(x, z, elevation(x, z)); n.h = atan2(p.x - x, p.z - z); n.eye = null; n.beside = n.acts = n.down = false; n.under = null; n.cue = null; const beam = cone(), lamp = glow(); lamp.scale.setScalar(1.3); scene.add(beam, lamp); return { n, beam, lamp, goal: [p.x, p.z], think: .3 * i, sees: true, wait: 2 + i * .8 } })
  },
  play(s, S, dt, api) {
    const p = hub.walker || hub, low = !!p.crouch, hid = low && reeds(p), v = p.speed ?? 9; let seen = false, close = 99;
    for (const m of band.men) {
      const n = m.n, d = hypot(p.x - n.x, p.z - n.z); if (!api.actors.includes(n)) api.actors.push(n); close = min(close, d);
      if ((m.wait -= dt) > 0) continue;
      if ((m.think -= dt) <= 0) {
        m.think = .35; const face = cos(atan2(p.x - n.x, p.z - n.z) - n.h) > .45, reach = (hid ? 4 : low ? 11 : v > 3 ? 44 : 27) * (face ? 1 : .35);
        m.sees = d < reach; if (m.sees) m.goal = [p.x, p.z];
        else if (hypot(m.goal[0] - n.x, m.goal[1] - n.z) < 2.5) { const a = random() * 2 * PI, r = 9 + random() * 14; m.goal = [n.x + sin(a) * r * .6 + (p.x - n.x) / (d || 1) * 7, n.z + cos(a) * r * .6 + (p.z - n.z) / (d || 1) * 7] }
        n.trip = { pts: [m.goal], v: m.sees ? 4.55 : 2.5, i: 0, stop: 0, t: 0 }
      }
      seen ||= m.sees;
      if (d < 1.5 && m.sees) return api.fail(s.why)
    }
    S.free = seen ? 0 : S.free + dt;
    if (seen !== S.hot && (seen || S.free > 2.5)) { S.hot = seen; if (!api.talking()) { const l = (seen ? s.shout : s.lost); api.say([l[S.calls++ % l.length]]) } }
    S.note = seen ? close < 9 ? '¡Los tienes encima! Corre' : 'Te ven. Corre, y agáchate detrás de unos juncos' : hid ? 'Entre los juncos no te ven. Sigue cuando pasen' : low ? 'Te han perdido. Sigue agachado' : 'Agáchate con Z para que no te vean';
    if (api.there({ on: 'foot', ...s })) { dismiss(); api.next() }
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a); if (!band.id) return;
    const s = hub.story.mission?.steps[hub.story.step]; if (s?.type !== 'huida') return dismiss();
    const t = performance.now() / 1000;
    band.men.forEach((m, i) => { const n = m.n; m.beam.visible = !hub.cinema?.on; m.beam.position.set(n.x + sin(n.h) * .4, n.y + 1.2, n.z + cos(n.h) * .4); m.lamp.visible = m.beam.visible; m.lamp.position.copy(m.beam.position); m.beam.rotation.y = n.h + PI + sin(t * 1.7 + i * 2) * (m.sees ? .06 : .55) })
  }
}
export { word };
