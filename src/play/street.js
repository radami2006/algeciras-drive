import { hub } from '../core/hub.js';
import { sfxContext } from '../vehicle/engine.js';
import { streetKinds } from '../vehicle/kinds.js';
import { archetypes } from '../scene/people.js';
import { street } from '../story/street.js';
import { load, speaking } from './voices.js';
import { carry, send } from '../scene/acoustics.js';

// What passers-by, police and shopkeepers say (story/street.js), heard from
// where they stand. The game says what has happened, hub.street.say(who, when),
// and this file decides whether anything is heard: two voices at most, a rest
// for each person and each situation, and never over the story, whose lines cut
// these short. The rest of the sound is not turned down for them.
const {hypot, sin, cos, max, min, random} = Math;
const VOICES = 2, KEPT = 24, TANGIER = 10200;
// far: metres at which it is still said; near: up to which it is at full level,
// and from there half each time the distance doubles (scene/acoustics.js);
// rest: seconds before anybody says something of the kind again; rank: who gives way.
const RULES = {
  pass: {far: 6, near: 1.6, rest: 30, own: 120, rank: 0},
  shove: {far: 4, near: 1.6, rest: 5, own: 12, rank: 2},
  horn: {far: 26, near: 3.5, rest: 8, own: 15, rank: 1, odds: .8},
  dodge: {far: 30, near: 3.5, rest: 6, own: 12, rank: 2},
  gun: {far: 15, near: 2.2, rest: 7, own: 14, rank: 3},
  shots: {far: 32, near: 4, rest: 5, own: 12, rank: 2, wait: .3},
  stolen: {far: 15, near: 4, rest: 3, own: 5, rank: 3, wait: .35},
  halt: {far: 45, near: 5, rest: 9, rank: 5},
  drop: {far: 60, near: 5, rest: 4, rank: 5},
  aim: {far: 18, near: 4, rest: 10, rank: 4},
  foot: {far: 38, near: 4.5, rest: 10, rank: 4},
  drive: {far: 48, near: 7, rest: 13, rank: 4},
  sea: {far: 140, near: 14, rest: 15, rank: 4},
  backup: {far: 50, near: 3.5, rest: 25, rank: 3},
  lost: {far: 80, near: 5, rest: 15, rank: 3},
  arrest: {far: 16, near: 3, rest: 15, rank: 6},
  spot: {far: 60, near: 5, rest: 8, rank: 4},
  flank: {far: 45, near: 5, rest: 9, rank: 3},
  reload: {far: 40, near: 4, rest: 8, rank: 3},
  hit: {far: 40, near: 4, rest: 7, rank: 4},
  rout: {far: 70, near: 6, rest: 6, rank: 5},
  yield: {far: 40, near: 4, rest: 4, rank: 5},
  seek: {far: 45, near: 4, rest: 10, rank: 3},
  hello: {far: 30, near: 2.2, rest: 0, own: 0, rank: 5},
  buy: {far: 30, near: 2.2, rest: 9, own: 2, rank: 5},
  poor: {far: 30, near: 2.2, rest: 7, own: 2, rank: 5},
  idle: {far: 30, near: 2.2, rest: 20, rank: 5},
  bye: {far: 8, near: 2.2, rest: 0, own: 0, rank: 5}
};
const heard = new Set(), rest = {}, own = new WeakMap(), before = {}, traits = new WeakMap(), kept = new Map();
let bus, lastText = '', lastT = -99;
const time = () => performance.now() / 1000;
const inside = () => !!hub.action?.interior.position;
function ears() {
  const w = hub.walker, p = hub.action?.interior.position || w || hub;
  return {x: p.x, z: p.z, a: w ? w.yaw ?? 0 : hub.angle}
}

// ---- whose voice ----
// By their figure and their face, so it stays with them.
function passer(n) {
  const a = archetypes[n.kind], face = n.look?.face;
  if (!a || a.child || a.cast || n.z > TANGIER) return null;
  if (face === 3) return 'Señora';
  if (face === 2 || a.name === 'flatcap') return 'Abuelo';
  if (face === 0 || face === 4 || ['nurse', 'phone', 'jogger', 'office', 'trolley'].includes(a.name)) return 'Mujer';
  return a.name === 'student' ? 'Chaval' : 'Hombre'
}
// The force somebody belongs to; the army and Tangier's police say nothing.
function force(o) {
  if (o.unit) return force(o.unit);
  if (o.type === 'swat' || o.type === 'patrullera') return 'guardia';
  return {local: 'policia', nacional: 'policia', guardia: 'guardia'}[streetKinds[o.kind]?.band] || null
}
function voiceOf(o) {
  if (o.voice) return o.voice;
  if (o.armed) return o.side === 'cop' && force(o) ? o.look.face === 0 ? 'Policía' : 'Guardia' : null;
  if (o.look) return passer(o);
  if (!force(o)) return null;
  if (o.type === 'patrullera') return 'Guardia';
  if (!traits.has(o)) traits.set(o, random() < .5 ? 'Policía' : 'Guardia');
  return traits.get(o)
}
// Any line but the last one said of its kind.
function pick(voice, when, o) {
  const lines = street[voice]?.[when];
  if (!lines) return null;
  if (!Array.isArray(lines)) return lines[force(o)] || null;
  const key = voice + when, free = lines.length > 1 ? lines.filter(l => l !== before[key]) : lines;
  return before[key] = free[Math.floor(random() * free.length)]
}

// ---- heard or not ----
// Nothing over the story nor in a pause, but the counter of a shop is a menu.
const barred = keeper => !hub.voiceVolume || document.hidden || hub.mode && !(keeper && hub.mode === 'shop') || speaking() || hub.story?.talking || hub.cinema?.on;
const gone = ({o, look, indoors}) => indoors !== inside() || o.live === false || o.st === 1 || o.look !== look || o.gone || o.dying || o.dead || o.armed && !hub.gunmen.men.includes(o);
// Whoever has just spoken does so again only for something more serious.
const tired = (o, R, now) => { const l = own.get(o); return !!l && now < l.until && R.rank <= l.rank };
// Says something of a kind if this is the moment. Gives back the words, or null
// if they are not heard; `always` gives them back anyway, for a caption.
function say(o, when, always) {
  const R = RULES[when], now = time();
  if (!always && (now < (rest[when] || 0) || tired(o, R, now))) return null;
  const voice = voiceOf(o), text = voice && allowed(o, R, voice, now, when) ? pick(voice, when, o) : null;
  if (!text || text === lastText && now - lastT < 40) return always && voice ? text || pick(voice, when, o) : null;
  if (heard.size >= VOICES) cut([...heard].reduce((a, b) => b.rank < a.rank ? b : a));
  rest[when] = now + R.rest * (.8 + random() * .5); own.set(o, {until: now + (R.own ?? 5), rank: R.rank});
  lastText = text; lastT = now;
  sound(o, R, voice, text, now, when);
  return text
}
function allowed(o, R, voice, now, when) {
  if (barred(o.keeper) || hub.cinema?.on || !sfxContext() || now < (rest[when] || 0)) return false;
  const p = ears();
  if (hypot(o.x - p.x, o.z - p.z) > R.far || R.odds && random() > R.odds) return false;
  // Small talk waits for silence.
  if (!R.rank && (heard.size || now - lastT < 12)) return false;
  let low = 9;
  for (const h of heard) { if (h.voice === voice || h.o === o) return false; low = min(low, h.rank) }
  return heard.size < VOICES || low < R.rank
}
function sound(o, R, voice, text, asked, when) {
  const ac = sfxContext(), mine = {o, R, voice, text, when, rank: R.rank, look: o.look, indoors: inside()}, wait = load(ac, [voice, text], kept, KEPT);
  if (!wait) return;
  heard.add(mine);
  wait.then(buffer => {
    if (!heard.has(mine)) return;
    // Too late to be an answer to anything.
    if (!buffer || time() - asked > 1.5 || barred(o.keeper) || gone(mine)) return heard.delete(mine);
    if (!bus) { bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination) }
    const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(), air = ac.createBiquadFilter(), wet = ac.createGain();
    air.type = 'lowpass'; air.Q.value = .5;
    s.buffer = buffer;
    let last = s;
    // From a vehicle it comes over the loudhailer.
    if (o.T || !o.look && !o.keeper) {
      const low = ac.createBiquadFilter(), high = ac.createBiquadFilter();
      low.type = 'highpass'; low.frequency.value = 480; high.type = 'lowpass'; high.frequency.value = 2900; high.Q.value = 2;
      last = s.connect(low).connect(high)
    }
    last.connect(air).connect(g).connect(pan).connect(bus);
    air.connect(wet).connect(send(ac));
    Object.assign(mine, {s, g, pan, air, wet, ac});
    place(mine, true);
    s.onended = () => { heard.delete(mine); g.disconnect(); pan.disconnect(); wet.disconnect() };
    s.start(ac.currentTime + (R.wait || 0))
  })
}
function place(h, now) {
  const t = h.ac.currentTime, p = ears(), dx = h.o.x - p.x, dz = h.o.z - p.z, d = hypot(dx, dz), {near, far} = h.R;
  const c = carry(d, near, far * 1.6), side = (dx * cos(p.a) + dz * sin(p.a)) / max(3, d) * .7;
  const set = (param, v) => now ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, .06);
  const volume = hub.volume * hub.voiceVolume;
  set(h.g.gain, c.level); set(h.wet.gain, c.wet * volume); set(h.air.frequency, c.air); set(h.pan.pan, side); set(bus.gain, volume)
}
function cut(h) {
  heard.delete(h);
  if (!h.s) return;
  const t = h.ac.currentTime;
  h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .015); h.wet.gain.cancelScheduledValues(t); h.wet.gain.setTargetAtTime(0, t, .015); h.s.stop(t + .08)
}
function hush() { for (const h of [...heard]) cut(h) }

// ---- the police, by how the chase goes ----
let stars = 0, lost = 0, call = 0;
function chase() {
  const P = hub.police, was = stars, away = lost;
  if (!P) return;
  stars = P.stars; lost = P.lost;
  if (!stars || inside()) { call = 0; return }
  if (stars > was && stars > 1) call = time() + 15;
  const p = hub.walker || hub, off = o => hypot(o.x - p.x, o.z - p.z), first = list => list.reduce((a, b) => !a || off(b) < off(a) ? b : a, null);
  const cop = first(hub.gunmen.cops.filter(n => n.st !== 1 && n.live && n.state !== 'leave'));
  const unit = first(P.units.filter(u => !u.idle && !u.dying && (u.crew > 0 || u.T.sea) && force(u))), any = cop || unit;
  if (!any) return;
  if (P.arrest > .7) return say(any, 'arrest');
  if (lost > 1.5 && away <= 1.5) return say(any, 'lost');
  if (lost > 1) return;
  if (time() < call && say(any, 'backup')) { call = 0; return }
  if (hub.walker) {
    if (!cop) return;
    if ((p.speed || 0) > 2.6 && off(cop) > 5) say(cop, 'foot');
    else if (cop.up > .8) say(cop, 'aim')
  } else if (unit && Math.abs(hub.speed) > 4) say(unit, hub.craft?.kind.boat ? 'sea' : unit.T.sea ? 'lost' : 'drive')
}

let beat = 0;
setInterval(() => {
  if (heard.size) {
    const mute = !sfxContext() || hub.cinema?.on;
    for (const h of [...heard]) if (mute || barred(h.o.keeper) || gone(h)) cut(h); else if (h.g) place(h)
  }
  if (++beat % 3 === 0 && !hub.mode && !hub.cinema?.on) chase()
}, 100);

// `keeper` is whoever attends the shop one is in (gunrooms.js).
hub.street = {say, hush, keeper: null, serve(when) { return hub.street.keeper && say(hub.street.keeper, when) },
  get heard() { return [...heard].map(({voice, when, text, s}) => ({voice, when, text, on: !!s})) }};
