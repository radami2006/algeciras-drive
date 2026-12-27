import { hub } from '../../core/hub.js';
import { T, scene } from '../../scene/world.js';
import { elevation } from '../../core/terrain.js';
import { parts } from '../cinema.js';
import { painted, person } from '../staging.js';
import { addStep } from '../pasos.js';
import { clink, crash, thud } from '../../scene/sfx.js';

// Kinds of step of act 1. What each one needs is written over it.
const { hypot, sin, cos, PI, min, max, abs, atan2 } = Math;
const wrap = a => atan2(sin(a), cos(a)), some = list => list[Math.random() * list.length | 0];
const at = () => hub.walker || hub, gap = o => hypot(at().x - o.x, at().z - o.z);

// What a step puts in the world goes away with it: nobody tells a step that it
// is over, so it is looked for in every frame.
const loans = [];
// Nobody has a gun in his hand while he works.
const bare = () => hub.selectWeapon?.(0);
const lend = (S, off) => loans.push({ S, off });
{
  const was = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    was?.apply(this, a);
    for (let i = loans.length - 1; i >= 0; i--) if (hub.story?.state !== loans[i].S) loans.splice(i, 1)[0].off()
  }
}
// One of the things of the scenes, out in the street.
const copy = kind => {
  const g = new T.Group();
  for (const [x, y, z, w, h, d, c] of parts[kind]()) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), painted(c)); m.position.set(x, y, z); m.frustumCulled = false; g.add(m) }
  scene.add(g); return g
};
const made = {}, object = kind => { if (!made[kind]) { made[kind] = copy(kind); made[kind].visible = false } return made[kind] };

// ---- the list ----
// {type: 'lista', x, z, r, crew, out: [x, z], calls: [{go, say}]}: a ring of `crew` people round x, z.
// Every call is read while the player listens within r; `go` of them leave for `out`.
addStep('lista', {
  enter(s, S) {
    bare();
    S.crew = Array.from({ length: s.crew }, (_, i) => {
      const n = person('Estibador' + (i % 12 + 1)), row = i % 3 === 2, a = .55 + i / s.crew * (2 * PI - 1.1), r = row ? 5.3 : 3.7 + .4 * sin(i * 5.1);
      n.x = s.x + sin(a) * r; n.z = s.z + cos(a) * r; n.h = atan2(s.x - n.x, s.z - n.z) + .3 * sin(i * 3.3); n.y = hub.standHeight(n.x, n.z, elevation(n.x, n.z)); n.acts = true; return n
    });
    S.call = -1
  },
  play(s, S, dt, api) {
    for (const n of S.crew) if (!api.actors.includes(n)) api.actors.push(n);
    const near = hub.walker && gap(s) < s.r;
    if (!near) S.note = hub.walker ? 'Acércate al corro, que no se oye' : 'Aparca y acércate a pie al corro';
    if (!near || api.talking()) return;
    if (++S.call >= s.calls.length) return api.next();
    const c = s.calls[S.call]; api.say(c.say);
    for (let i = 0; i < (c.go || 0); i++) { const n = S.crew.filter(n => !n.trip)[(i * 5 + 2) % 7]; if (n) { n.acts = false; n.trip = { pts: [[n.x + (s.out[0] - n.x) * .3 + 3, n.z + (s.out[1] - n.z) * .3], s.out], v: 1.5 + .2 * i, i: 0, stop: 0, t: 2.5 + i * 1.1 } } }
  },
  aims: (s, S) => S.call >= 0 ? [] : [{ x: s.x, z: s.z, r: s.r }]
});

// The van of the mission or, with `own`, whatever car the player came in.
const van = (s, api) => s.own ? { x: hub.x, z: hub.z } : s.car || s.type === 'fragil' ? api.car() : null, within = (s, api) => s.own ? !hub.walker && !hub.craft : api.aboard();
// ---- a load that stands up by itself ----
// {type: 'fragil', x, z, r, name, warn, fall, up, say}: drive there with something tall behind. Every
// fast bend or hard stop leans it; when it falls the van has to stop to put it up. The third time, fails with `lose`.
addStep('fragil', {
  play(s, S, dt, api) {
    if (!within(s, api)) { S.v = null; S.note = 'Vuelve al volante'; if (!S.down || !hub.walker) return }
    if (S.down) {
      S.note = s.name + ' se ha caído: para la furgoneta';
      if (hub.walker || abs(hub.speed) < .5) { S.note = 'Pon de pie ' + s.name.charAt(0).toLowerCase() + s.name.slice(1); S.prompt = ['Ponerlo de pie', () => { S.down = false; S.lean = 0; thud(); api.say(s.up) }] }
      return
    }
    const v = hub.speed, a = hub.angle, turn = S.v == null ? 0 : wrap(a - S.a) / dt, pull = S.v == null ? 0 : min(14, hypot((v - S.v) / dt * .8, turn * v));
    S.v = v; S.a = a; S.pull = (S.pull || 0) + (pull - (S.pull || 0)) * min(1, dt * 6);
    S.lean = max(0, (S.lean || 0) + (S.pull > 5 ? (S.pull - 5) * .2 : -.16) * dt);
    if (S.lean > .35) S.note = 'Se está moviendo: más despacio en las curvas';
    if (S.lean > .4 && !(S.quiet > S.t)) { S.quiet = S.t + 16; if (!api.talking()) api.say([some(s.warn)]) }
    if (S.lean >= 1) { S.down = true; S.falls = (S.falls || 0) + 1; crash(.8); if (S.falls >= 3) return api.fail(s.lose); return api.say([s.fall[S.falls - 1]]) }
    if (api.there({ ...s, on: 'car' })) api.next()
  },
  aims: (s, S, api) => !within(s, api) && van(s, api) ? [{ x: van(s, api).x, z: van(s, api).z, r: 3, over: 2.7 }] : [{ x: s.x, z: s.z, r: s.r }]
});
// {type: 'llevar', what, x, z, r | car: true, oops}: push something tall on foot to a place, or to the van.
addStep('llevar', {
  enter(s, S) { bare(); const g = object(s.what); g.visible = true; lend(S, () => { g.visible = false; hub.toting = false }) },
  play(s, S, dt, api) {
    const w = hub.walker, g = object(s.what); g.visible = hub.toting = !!w; if (!w) { S.note = 'Eso va a pie'; return }
    const v = w.speed || 0, a = w.heading ?? w.yaw, c = van(s, api), to = c || s; w.crouch = false;
    S.tip = max(0, (S.tip || 0) + (w.air ? 2 : v > 3 ? .6 : -.5) * dt);
    g.position.set(w.x + sin(a) * .62, (w.drawY ?? w.y) + .16, w.z - cos(a) * .62); g.rotation.set(-.1 - S.tip * .5, -a, sin(S.t * 8) * .05 * S.tip, 'YXZ');
    if (S.tip > .3) S.note = 'Más despacio, que se te va';
    if (S.tip >= 1) { S.tip = 0; crash(.4); api.say([some(s.oops)]) }
    if (gap(to) < (c ? 3.6 : s.r)) S.prompt = [s.verb, () => { thud(); api.next() }]
  },
  aims: (s, S, api) => { const c = van(s, api); return [c ? { x: c.x, z: c.z, r: 3, over: 2.7 } : { x: s.x, z: s.z, r: s.r }] }
});
// {type: 'escalera', x, z, floors, floor: [[lines], ...], slip}: up the stairs of a block, one flight at a time.
// Pushing again without getting one's breath back loses half a floor.
addStep('escalera', {
  enter(s, S) { bare(); S.up = 0; S.air = 1; const g = object(s.what); g.visible = true; lend(S, () => { g.visible = false; hub.toting = false }) },
  play(s, S, dt, api) {
    const w = hub.walker, g = object(s.what); S.air = min(1, S.air + dt * .24);
    if (!w || gap(s) > 6) { S.note = 'Vuelve al portal'; return }
    g.position.set(w.x + sin(w.heading ?? w.yaw) * .62, (w.drawY ?? w.y) + .16 + (S.push > 0 ? .1 * sin(S.push * 5) : 0), w.z - cos(w.heading ?? w.yaw) * .62); g.rotation.set(-.12, -(w.heading ?? w.yaw), 0, 'YXZ'); hub.toting = true;
    hub.keys = {};
    const n = min(s.floors, S.up | 0);
    S.note = (n ? 'Piso ' + n + ' de ' + s.floors : 'Sube ' + s.floors + ' pisos sin ascensor') + (S.air < .42 ? ' · Coge aire antes de seguir' : S.air < .7 ? ' · Despacio' : '');
    if (S.push > 0) { if ((S.push -= dt) <= 0) { const was = S.up | 0; if (S.bad) { S.up = max(0, S.up - .5); crash(.35); api.say([some(s.slip)]) } else { S.up += .5; clink(.3) } if ((S.up | 0) > was) api.say(s.floor[(S.up | 0) - 1]); S.bad = false; if (S.up >= s.floors) S.top = true } return }
    if (S.top) { if (!api.talking()) api.next(); return }
    S.prompt = ['Subir un tramo', () => { S.bad = S.air < .42; S.air = max(0, S.air - .34); S.push = .7; thud() }]
  }
});
export { lend, bare, object, copy, at, gap, wrap, some };
