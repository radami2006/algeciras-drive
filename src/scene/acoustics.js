import { hub } from '../core/hub.js';
import { abs, cos, hypot, max, min, PI, sin } from '../core/network.js';
import { insideBuilding } from '../core/roam.js';
import { elevation } from '../core/terrain.js';

// How the place one is in answers a sound. Everything that goes through
// hub.master leaves a share here, and whoever speaks sends their own, larger
// the farther away they are. The echoes are made here, once each, the first
// time they are needed; no recording is used.
//   time: seconds it takes to die; bright: from 0, dull, to 1; slaps: [seconds,
//   loudness] of the first returns; wet: loudness; all: share of every sound.
const PLACES = {
  campo: {time: 1.1, bright: .16, slaps: [[.31, .5], [.47, .25]], wash: .12, wet: .28, all: .1},
  plaza: {time: 1.5, bright: .4, slaps: [[.105, .8], [.163, .6], [.238, .42], [.33, .24]], wash: .3, wet: .62, all: .2},
  calle: {time: 1.05, bright: .55, slaps: [[.034, .9], [.058, .75], [.091, .6], [.14, .42], [.205, .25]], wash: .5, wet: .85, all: .3},
  sala: {time: .42, bright: .6, slaps: [[.008, .8], [.014, .7], [.023, .5]], wash: 1, wet: .7, all: .4},
  pasillo: {time: .85, bright: .8, slaps: [[.012, .8], [.027, .7], [.043, .55], [.06, .4]], wash: 1, wet: .8, all: .45},
  nave: {time: 1.9, bright: .6, slaps: [[.03, .6], [.055, .5], [.09, .4]], wash: 1, wet: .9, all: .5},
  iglesia: {time: 3.6, bright: .34, slaps: [[.04, .5], [.075, .45], [.12, .35]], wash: 1, wet: 1.15, all: .6},
  tunel: {time: 2.6, bright: .5, slaps: [[.022, .9], [.044, .8], [.067, .7], [.09, .6], [.13, .5], [.18, .4]], wash: .9, wet: 1.15, all: .75}
};
const ROOMS = {lapalma: 'iglesia', maritima: 'nave', mercado: 'nave', galeria: 'nave', gibraltar: 'nave', hospital: 'pasillo', comisaria: 'pasillo', ayuntamiento: 'pasillo'};
const made = new Map();
let resting = 0, place = 'campo', heard = '', count = 0, ac = null, input = null, tap = null, slots = null, turn = 0;

function answer(name) {
  if (made.has(name)) return made.get(name);
  const {time, bright, slaps, wash} = PLACES[name], rate = ac.sampleRate, len = time * rate | 0, ir = ac.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c), from = slaps[0][0] * .8;
    let low = 0, colour = .04 + bright * .8, tail = wash * .5;
    const dull = Math.exp(-2.4 / len), decay = Math.exp(-6.2 / len);
    // The wash loses its highs as it dies.
    for (let i = 0; i < len; i++) {
      const t = i / rate, k = colour + .015;
      low += (Math.random() * 2 - 1 - low) * min(1, k);
      d[i] = low * tail * min(1, max(0, t - from) * 30); colour *= dull; tail *= decay
    }
    for (const [t, g] of slaps) {
      const at = (t * (1 + c * .06)) * rate | 0, n = rate * .004 | 0;
      let v = 0;
      for (let i = 0; i < n && at + i < len; i++) { v += (Math.random() * 2 - 1 - v) * (.15 + bright * .7); d[at + i] += v * g * (1 - i / n) }
    }
  }
  made.set(name, ir);
  return ir
}
// The node a sound is sent to, made with the first one that asks.
function send(context) {
  if (ac === context) return input;
  ac = context; made.clear(); heard = '';
  input = ac.createGain();
  slots = [0, 1].map(() => { const v = ac.createConvolver(), g = ac.createGain(); g.gain.value = 0; input.connect(v); v.connect(g); g.connect(hub.limiter || ac.destination); return {v, g: g.gain} });
  if (hub.master) { tap = ac.createGain(); tap.gain.value = 0; (hub.world || hub.master).connect(tap); hub.stage?.connect(tap); tap.connect(input) }
  tune();
  return input
}
// One echo fades out while the other comes in.
function tune() {
  if (!ac || heard === place) return;
  const t = ac.currentTime, P = PLACES[place], next = slots[turn ^= 1], old = slots[turn ^ 1], fast = heard === '' || !!ROOMS[place] || hub.action?.interior.position ? .05 : .35;
  heard = place;
  next.v.buffer = answer(place);
  // A convolver works all the time it is connected, heard or not: the one that
  // has faded out leaves until its next turn.
  clearTimeout(resting); input.connect(next.v);
  resting = setTimeout(() => { if (slots[turn] === next) input.disconnect(old.v) }, 4000);
  next.g.setTargetAtTime(P.wet, t, fast); old.g.setTargetAtTime(0, t, fast);
  tap?.gain.setTargetAtTime(P.all, t, fast)
}
let stood = [1e9, 0, 0], around = 'campo';
function look() {
  const pos = hub.action?.interior.position;
  if (pos) return ROOMS[hub.action.interior.room?.id] || 'sala';
  const p = hub.walker || hub, {x, z} = p, track = hub.walker ? p.track : hub.carPassage, ground = elevation(x, z);
  if (track && !hub.craft && ground - hub.deckHeight(x, z, track) > 3) return 'tunel';
  const y = hub.walker?.y ?? hub.craft?.y ?? ground;
  if (y - ground > 25) return 'campo';
  // Standing still, the houses are where they were.
  if (abs(x - stood[0]) + abs(z - stood[1]) + abs(y - stood[2]) < 1) return around;
  stood = [x, z, y];
  let hits = 0, far = 0;
  for (let i = 0; i < 12; i++) for (let r = 3, a = i * PI / 6; r < 48; r += 4)
    if (insideBuilding(x + r * cos(a), z + r * sin(a), y + 2)) { hits++; far += r; break }
  return around = hits < 4 ? 'campo' : hits > 6 && far / hits < 17 ? 'calle' : 'plaza'
}
setInterval(() => {
  if (!ac || ac.state !== 'running' || !Number.isFinite(hub.x + hub.z) || document.hidden || hub.mode) return;
  const now = look();
  // Outdoors it has to be so twice, for a gap between two houses is no square.
  if (now === place) count = 0;
  else if (hub.action?.interior.position || ++count > 1) { place = now; count = 0; tune() }
}, 400);

// Loudness of a voice d metres away: `near` is where it is at full level, then
// half each time the distance doubles, and nothing past `far`. The echo falls
// off more slowly, and the air takes the highs first.
function carry(d, near, far) {
  const end = max(0, min(1, (far - d) / (far * .3)));
  return {level: min(1, near / max(near, d)) * end, wet: near / (near + max(0, d - near) * .45) * end * .5, air: max(900, 15000 / (1 + (d / 13) ** 1.6))}
}

hub.acoustics = {send, carry, get place() { return place }};
export { carry, send };

// A stationary event uses one setting. Passing vehicles move the same four
// parameters without reconnecting nodes. Extra reflections follow dialogue ducking.
export function spatial(ctx, near, far) {
  const air = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(), direct = ctx.createGain(), wet = ctx.createGain();
  air.Q.value = -.5;
  air.connect(pan).connect(direct).connect(hub.master);
  pan.connect(wet).connect(hub.fxWet);
  let first = true;
  function move(d, pos) {
    const c = carry(d, near, far), p = hub.walker || hub;
    const a = hub.camera?.matrixWorld.elements;
    const side = pos && d > .1 ? ((pos.x - p.x) * (a?.[0] ?? 1) + (pos.z - p.z) * (a?.[2] ?? 0)) / d : 0;
    const set = (param, v) => first ? param.value = v : param.setTargetAtTime(v, ctx.currentTime, .065);
    set(pan.pan, max(-.94, min(.94, side)));
    set(air.frequency, min(ctx.sampleRate * .49, c.air));
    set(direct.gain, c.level);
    set(wet.gain, c.wet * min(1, d / near) * .68);
    first = false;
    return air
  }
  return move
}
