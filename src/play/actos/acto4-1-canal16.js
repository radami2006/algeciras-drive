import { hub } from '../../core/hub.js';
import { elevation } from '../../core/terrain.js';
import { T, scene } from '../../scene/world.js';
import { clink } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { addStep } from '../pasos.js';
import { bare, copy, gap, lend } from './acto1-pasos.js';

// H22: the sound of an old recording, and a runway crossed on foot at night.
const { hypot, sin, cos, PI, min, max } = Math;
const clamp = (v, a, b) => max(a, min(b, v));

// ---- channel 16 ----
// `cinta: [first, last]` in a scene: from one line to the other the little machine is on, and one hears what it
// heard: the hiss of the radio, wind, and the sea against a hull. `mar` in the `acts` of a line, or in a shot
// without lines, says how much sea (0 to 1). `agua` in a shot: only the water of the quay, outside.
let air = null;
function open(ac) {
  const long = ac.sampleRate * 4, buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0); let low = 0;
  for (let i = 0; i < long; i++) { const w = Math.random() * 2 - 1; low += (w - low) * .06; d[i] = w * .35 + low * 2.2 }
  const out = ac.createGain(), voice = (type, f, q, to) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(to); s.start(0, Math.random() * 3); return { s, b, g } };
  // Everything on the tape passes through the narrow ear of the radio.
  const ear = ac.createBiquadFilter(), roof = ac.createBiquadFilter(); ear.type = 'highpass'; ear.frequency.value = 320; roof.type = 'lowpass'; roof.frequency.value = 2900; ear.connect(roof); roof.connect(out);
  out.gain.value = 1; out.connect(hub.stage || hub.master || ac.destination);
  return { ac, out, hiss: voice('highpass', 1900, .4, ear), wind: voice('bandpass', 520, 1.1, ear), sea: voice('bandpass', 900, .5, ear), quay: voice('lowpass', 420, .6, out) }
}
function shut() { if (!air) return; for (const k of ['hiss', 'wind', 'sea', 'quay']) try { air[k].s.stop() } catch { /* already still */ } air.out.disconnect(); air = null }
let was = false, t = 0, at = 0;
setInterval(() => {
  const f = hub.cinema?.film, c = f?.sc?.cinta; if (!c || f.phase !== 'play' || hub.mode) { was = false; return shut() }
  const i = f.acted ? f.order.get(f.acted) : -1, shot = f.shot;
  const on = !shot.agua && (i >= c[0] || shot.mar !== undefined && i < c[1]) && i <= c[1];
  if (on !== was) { was = on; clink(.5) }
  const ac = sfxContext(); if (!ac) return shut(); air ??= open(ac);
  t += .1; at += ((on ? shot.mar ?? f.sc.acts?.[i]?.mar ?? .35 : 0) - at) * .12;
  const swell = max(0, sin(t * .92) + .5 * sin(t * .37 + 1)) / 1.5, set = (v, x) => v.g.gain.setTargetAtTime(x, ac.currentTime, .12);
  set(air.hiss, on ? .028 : 0); set(air.wind, on ? .05 + .16 * at * (.7 + .3 * sin(t * .61)) : 0); set(air.sea, on ? .2 * at * swell ** 2 : 0); air.wind.b.frequency.setTargetAtTime(430 + 240 * at + 130 * sin(t * .8), ac.currentTime, .2);
  set(air.quay, shot.agua || i > c[1] ? .045 + .05 * max(0, sin(t * 1.3)) ** 3 : 0)
}, 100);

// ---- the runway ----
// {type: 'pista', x, z, r, lights: [{from: [x, y, z], a: [x, z], b: [x, z], r, v, t}], half, shoe}: on foot to x, z.
// Every light goes from a to b and back; in the light one is seen, twice as slowly when crouched.
const glare = (k, o) => new T.MeshBasicMaterial({ color: k, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false });
addStep('pista', {
  enter(s, S) {
    bare(); S.seen = 0;
    S.lights = s.lights.map(l => {
      const spot = new T.Mesh(new T.CircleGeometry(1, 36).rotateX(-PI / 2), glare(0xfff0c0, .34)), ray = new T.Mesh(new T.CylinderGeometry(.02, 1, 1, 20, 1, true).translate(0, -.5, 0), glare(0xfff0c0, .045));
      for (const m of [spot, ray]) { m.renderOrder = 5; m.frustumCulled = false; scene.add(m) }
      return { ...l, spot, ray, k: l.t || 0 }
    });
    lend(S, () => { for (const l of S.lights) { l.spot.removeFromParent(); l.ray.removeFromParent() } S.shoe?.removeFromParent() })
  },
  play(s, S, dt, api) {
    const w = hub.walker, film = hub.cinema?.on; if (!w) { S.note = 'La pista se cruza a pie'; }
    let hit = 0;
    for (const l of S.lights) {
      l.k += dt * l.v; const e = .5 - .5 * cos(l.k), x = l.a[0] + (l.b[0] - l.a[0]) * e, z = l.a[1] + (l.b[1] - l.a[1]) * e, y = elevation(x, z) + .12;
      l.x = x; l.z = z; l.spot.visible = l.ray.visible = !film; l.spot.position.set(x, y, z); l.spot.scale.setScalar(l.r);
      const from = new T.Vector3(...l.from); from.y += elevation(l.from[0], l.from[2]); const to = new T.Vector3(x, y, z), d = from.distanceTo(to);
      l.ray.position.copy(from); l.ray.scale.set(l.r, d, l.r); l.ray.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), to.sub(from).normalize());
      const p = w || hub, q = hypot(p.x - x, p.z - z); if (q < l.r) hit = max(hit, (w?.crouch ? .5 : 1) * (.7 + .9 * (1 - q / l.r)))
    }
    S.seen = clamp(S.seen + (hit || -.3) * dt, 0, 1); api.deed.seen = S.seen;
    S.note = hit ? '¡Sal de la luz!' : S.seen > .5 ? 'Quieto hasta que pase el foco' : s.text;
    if (S.seen >= 1) return api.fail('Os han visto en la pista');
    if (hit && !S.warned) { S.warned = true; api.say(s.lit) }
    const p = w || hub, half = (s.z + s.from[1]) / 2;
    if (!S.half && p.z < half) { S.half = true; api.say(s.half); const g = S.shoe = copy('zapatoTessa'); g.position.set(p.x + 1.6, elevation(p.x, p.z), p.z + 2.4); g.rotation.y = 1 }
    if (w && gap(s) < s.r) { api.deed.seen = 0; api.next() }
  },
  aims: s => [{ x: s.x, z: s.z, r: s.r }]
});
