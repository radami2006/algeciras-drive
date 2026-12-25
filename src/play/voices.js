import { hub } from '../core/hub.js';
import { sfxContext } from '../vehicle/engine.js';
import { getOption, setOption } from '../core/save.js';
import { lineKey } from '../story/key.js';
import { voices } from '../story/voices.js';
import { carry, send } from '../scene/acoustics.js';

// The spoken lines. Each has a file of its own in public/voces, made by
// tools/voices.py or recorded by someone, and is heard while its subtitle
// shows: over the telephone, from where the speaker stands, or up close.
const {hypot, sin, cos, max, min} = Math;
const ready = new Map();   // file -> promise of an AudioBuffer, or null
let bus, playing = null;

hub.voiceVolume = getOption('voices') === null || getOption('voices') === undefined ? 1 : Number(getOption('voices'));
const slider = document.getElementById('voices');
slider.value = hub.voiceVolume;
slider.oninput = e => { hub.voiceVolume = Number(e.target.value); setOption('voices', hub.voiceVolume) };

// The single-file version carries the voices inside the page.
const inside = document.getElementById('voces');
const packed = inside && JSON.parse(inside.textContent);
const bytes = async file => packed ? Uint8Array.from(atob(packed[file]), c => c.charCodeAt(0)).buffer :
  fetch(`./voces/${file}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() });
// `store` keeps the last `most` used.
function load(ac, [who, text], store = ready, most = 40) {
  const file = voices[lineKey(who, text)];
  if (!file) return null;
  if (!store.has(file)) {
    if (store.size > most) store.delete(store.keys().next().value);
    store.set(file, bytes(file).then(b => ac.decodeAudioData(b)).catch(() => null))
  }
  return store.get(file)
}
// Fetches what is about to be said.
function prepare(lines) { const ac = sfxContext(); if (ac && hub.voiceVolume) for (const l of lines.slice(0, 4)) load(ac, l) }

// Says a line; `from` is {phone}, {x, z} or nothing for someone at hand.
// `started` gets the length in seconds once it sounds.
function utter(line, from, started) {
  silence(); hub.street?.hush();
  const ac = sfxContext(), wait = ac && hub.voiceVolume && load(ac, line);
  if (!wait) return;
  const mine = playing = {from};
  wait.then(buffer => {
    if (!buffer || playing !== mine) return;
    if (!bus) { bus = ac.createGain(); bus.connect(ac.destination) }
    const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(), air = ac.createBiquadFilter(), wet = ac.createGain();
    air.type = 'lowpass'; air.Q.value = .5;
    s.buffer = buffer;
    let last = s;
    if (from?.phone) {
      const low = ac.createBiquadFilter(), high = ac.createBiquadFilter(), push = ac.createWaveShaper();
      low.type = 'highpass'; low.frequency.value = 420; low.Q.value = .9;
      high.type = 'lowpass'; high.frequency.value = 3100; high.Q.value = .9;
      push.curve = Float32Array.from({length: 257}, (_, i) => Math.tanh((i / 128 - 1) * 2.2) * .8);
      last = s.connect(low).connect(high).connect(push)
    }
    last.connect(air).connect(g).connect(pan).connect(bus);
    if (!from?.phone) air.connect(wet).connect(send(ac));
    Object.assign(mine, {s, g, pan, air, wet, ac});
    place(true);
    s.onended = () => { if (playing === mine) quiet() };
    s.start();
    started?.(buffer.duration)
  })
}
// Level and side, from where the player listens; everything else steps back.
function place(now) {
  const p = playing;
  if (!p?.g) return;
  const t = p.ac.currentTime, set = (param, v, k = .06) => now ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k);
  let level = 1, side = 0, echo = .3, air = 15000;
  if (p.from?.x !== undefined) {
    const me = hub.walker || hub, a = hub.walker ? me.yaw ?? 0 : hub.angle, dx = p.from.x - me.x, dz = p.from.z - me.z, d = hypot(dx, dz);
    // Never quite lost, for the story hangs on it.
    const c = carry(d, 2.8, 90);
    level = max(.07, c.level); echo = max(.08, c.wet); air = c.air;
    side = (dx * cos(a) + dz * sin(a)) / max(3, d) * .6
  }
  set(p.g.gain, level * (p.from?.phone ? .75 : 1.1));
  set(p.pan.pan, side); set(p.air.frequency, air); set(p.wet.gain, echo * hub.volume * hub.voiceVolume);
  bus.gain.setTargetAtTime(hub.volume * hub.voiceVolume, t, .03);
  hub.master?.gain.setTargetAtTime(hub.volume * .42, t, .08)
}
function quiet() {
  const p = playing;
  playing = null;
  if (p?.g) hub.master?.gain.setTargetAtTime(hub.volume, p.ac.currentTime, .25)
}
function silence() {
  const p = playing;
  if (p?.s) { p.s.onended = null; p.g.gain.setTargetAtTime(0, p.ac.currentTime, .02); p.wet.gain.setTargetAtTime(0, p.ac.currentTime, .02); p.s.stop(p.ac.currentTime + .1) }
  quiet()
}
// Holds the line while the game is paused, and drops it with the sound off.
setInterval(() => {
  const p = playing;
  if (!p?.s) return;
  if (hub.mode && hub.mode !== 'story' || document.hidden) { if (p.ac.state === 'running') p.ac.suspend(); return }
  if (!sfxContext()) return silence();
  place()
}, 90);

const speaking = () => !!playing;

export { load, utter, prepare, silence, speaking };
