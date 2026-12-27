import { hub } from '../../core/hub.js';
import { clink, crash, thud } from '../../scene/sfx.js';
import { T, scene } from '../../scene/world.js';
import { addStep } from '../pasos.js';
import { bare, gap, some, wrap } from './acto1-pasos.js';
import { Nave, keep } from './acto1-mar.js';

// Act 1: talking a stubborn man round, and the nights when a boat has to be found and brought home.
const { hypot, sin, cos, PI, min, max, abs, atan2 } = Math;

// ---- a stubborn man ----
// {type: 'convencer', x, z, r, verb, rounds: [{title, about, options: [[label, lines, points]]}], need, end}: rounds of what to
// say. With `need` points he comes; whoever runs out of rounds hears `end`, and he comes anyway.
addStep('convencer', {
  enter(s, S) { bare(); S.round = 0; S.points = 0 },
  play(s, S, dt, api) {
    if (!api.there({ on: 'foot', ...s })) { S.note = s.text; return }
    if (api.talking() || hub.story.panel) return;
    if (S.points >= s.need || S.over) return api.next();
    const q = s.rounds[S.round]; if (!q) { S.over = true; return api.say(s.end) }
    const open = () => { S.round++; hub.story.ask('Curro Barea', q.title, q.about || '', q.options.map(([t, lines, n]) => [t, () => { S.points += n; api.say(lines) }])) };
    if (S.round) open(); else S.prompt = [s.verb, open]
  },
  aims: s => [{ x: s.x, z: s.z, r: 2.4 }]
});

// ---- the Remedios, adrift ----
// While the mission needs it out there, the boat at the quay is not at the quay.
const glow = (() => { let map; return () => { if (!map) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.18, '#ffe9b0'); q.addColorStop(.5, '#ffb84a50'); q.addColorStop(1, '#ffb84a00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); map = new T.CanvasTexture(c) } return new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })) } })();
const adrift = s => keep('remedios', 'buscar', 'remolcar', () => {
  const [x, z] = some(s.spots || [[s.x, s.z]]), b = new Nave('pesquero', { x, z, a: 1.2, adrift: true }, ['Curro']), lamp = glow(); scene.add(lamp);
  const own = hub.fleet.find(c => c.type === 'pesquero'), i = hub.fleet.indexOf(own); if (own) { hub.fleet.splice(i, 1); if (own.model) own.model.visible = false }
  return { b, lamp, off() { b.off(); lamp.removeFromParent(); if (own && !hub.fleet.includes(own)) { hub.fleet.push(own); if (own.model) own.model.visible = true } } }
});
// The lamp of the mast: three short ones and a rest. It is seen over the crests and lost behind them.
function shine(k, t) {
  const b = k.b, d = gap(b), on = t % 2.6 < 1.5 && t % .5 < .3, sees = hub.waveHeight ? hub.waveHeight(b.x, b.z) : 0;
  k.lamp.position.set(b.x, b.y + 4.6, b.z); k.lamp.visible = b.g.visible && !hub.cinema?.on;
  k.lamp.material.opacity = (on ? 1 : .16) * min(1, max(.25, .8 + sees * .5)); k.lamp.scale.setScalar(min(26, 2.2 + d * .02))
}
const where = b => { const p = hub.walker || hub, a = wrap(atan2(b.x - p.x, p.z - b.z)); return ['al norte', 'al nordeste', 'al este', 'al sudeste', 'al sur', 'al sudoeste', 'al oeste', 'al noroeste'][(Math.round(a / (PI / 4)) + 8) % 8] };
// {type: 'buscar', spots, x, z, r, who, hints, call}: a boat adrift, somewhere in that circle. Now and then somebody says by
// radio on what side of the player it is.
addStep('buscar', {
  enter(s, S) { bare(); const k = adrift(s); if (S.k !== k) S.k = k; S.hint = 26 },
  play(s, S, dt, api) {
    const k = adrift(s), b = k.b, d = gap(b); shine(k, S.t); b.x -= .5 * dt; b.z += .12 * dt;
    if (hub.walker) { S.note = 'Vuelve a la lancha'; return }
    if ((S.hint -= dt) <= 0 && d > 120 && !api.talking()) { S.hint = 34; api.say([[s.who, some(s.hints).replace('{lado}', where(b))]]) }
    if (d < 130 && !S.seen) { S.seen = true; api.say(s.call) }
    S.note = d > 130 ? s.text : d > 17 ? 'Ahí está. Acércate despacio, que no te eche encima la ola' : abs(hub.speed) > 3 ? 'Suelta gas' : 'Ponte a su lado y échale el cabo';
    if (d < 17 && abs(hub.speed) < 4) S.prompt = ['Echarle el cabo', () => { thud(); api.next() }]
  },
  aims: (s, S) => gap(s) > s.r ? [{ x: s.x, z: s.z, r: 30, y: 0 }] : S.seen ? [{ x: S.k.b.x, z: S.k.b.z, r: 8, y: 0, over: 6 }] : []
});
// {type: 'remolcar', x, z, r, max, strain, snap, lose}: tow it there. Faster than `max` metres a second the rope suffers; it
// breaks three times at most.
let rope = null;
function line(a, b, sag) {
  rope ??= (() => { const m = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(39), 3)), new T.LineBasicMaterial({ color: 0xe9dfc4 })); m.frustumCulled = false; scene.add(m); return m })();
  const p = rope.geometry.attributes.position; for (let i = 0; i < 13; i++) { const t = i / 12; p.setXYZ(i, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t) }
  p.needsUpdate = true; rope.visible = true
}
addStep('remolcar', {
  enter(s, S) { bare(); adrift(s); S.on = true; S.worn = 0; S.cuts = 0 },
  play(s, S, dt, api) {
    const k = adrift(s), b = k.b; shine(k, S.t); if (rope) rope.visible = false;
    if (hub.walker) { S.note = 'Vuelve a la lancha'; return }
    const L = 15, v = abs(hub.speed), sx = hub.x - sin(hub.angle) * 3.2, sz = hub.z + cos(hub.angle) * 3.2;
    if (!S.on) {
      S.note = 'Se ha partido el cabo: acércate y échale otro'; b.x -= .5 * dt;
      if (gap(b) < 17 && v < 4) S.prompt = ['Echarle otro cabo', () => { S.on = true; S.worn = 0; thud(); api.say(s.again) }]; return
    }
    const bow = [b.x + sin(b.a) * 4.6, b.z - cos(b.a) * 4.6], dx = sx - bow[0], dz = sz - bow[1], d = hypot(dx, dz) || 1, tight = d > L - 1.5;
    if (d > L) { b.x += dx / d * (d - L); b.z += dz / d * (d - L); b.v = v * .8 } else b.v *= 1 - min(1, dt);
    if (tight && v > .8) b.a += wrap(atan2(dx, -dz) - b.a) * min(1, dt * .8);
    if (tight) hub.speed -= hub.speed * .22 * dt;
    line([sx, (hub.waveHeight?.(sx, sz) || 0) + .75, sz], [bow[0], b.y + 1.5, bow[1]], max(.15, (L - d) * .25));
    S.worn = max(0, S.worn + (tight && v > s.max ? .18 + (v - s.max) * .06 : -.22) * dt);
    const q = Math.round(v * 3.6); S.note = S.worn > .5 ? '¡El cabo está a punto de partirse! Suelta gas' : v > s.max ? 'Demasiado deprisa (' + q + ' km/h): el cabo sufre' : s.text + ' (' + q + ' de ' + Math.round(s.max * 3.6) + ' km/h)';
    if (S.worn > .5 && !(S.told > S.t)) { S.told = S.t + 14; clink(.3); if (!api.talking()) api.say([some(s.strain)]) }
    if (S.worn >= 1) { S.on = false; crash(.6); if (++S.cuts > 2) return api.fail(s.lose); return api.say(s.snap[S.cuts - 1]) }
    if (gap(s) < s.r) { rope.visible = false; api.next() }
  },
  aims: (s, S) => S.on ? [{ x: s.x, z: s.z, r: 12, y: 0 }] : S.on === false ? [] : [{ x: s.x, z: s.z, r: 12, y: 0 }]
});
{ // The rope goes with the step.
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) { was?.apply(this, a); if (rope?.visible && (hub.story.cur?.type !== 'remolcar' || hub.cinema?.on)) rope.visible = false }
}
export { glow, line };
