import { hub } from '../core/hub.js';
import { sfxContext } from '../vehicle/engine.js';

// Small synthesized effects. Nodes are created per sound and left to the
// garbage collector; everything is silent while the sound toggle is off.
let noiseBuf, level = 1, sink = null;
// Play `fn` as heard from far away: k from 0 to 1.
function faint(k, fn) { level = k; try { fn() } finally { level = 1 } }
function noise(ac) {
  if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const s = ac.createBufferSource(); s.buffer = noiseBuf; return s
}
function burst(ac, t, dur, type, freq, gain, delay = 0, q = 0.7) {
  const s = noise(ac), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q; gain *= level;
  g.gain.setValueAtTime(gain, t + delay); g.gain.exponentialRampToValueAtTime(.0001, t + delay + dur);
  s.connect(f); f.connect(g); g.connect(sink || hub.master || ac.destination);
  s.start(t + delay, Math.random() * .5); s.stop(t + delay + dur + .02)
}
function tone(ac, t, f0, f1, dur, gain, type = 'sine', delay = 0) {
  const o = ac.createOscillator(), g = ac.createGain();
  gain *= level;
  o.type = type; o.frequency.setValueAtTime(f0, t + delay); o.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
  g.gain.setValueAtTime(gain, t + delay); g.gain.exponentialRampToValueAtTime(.0001, t + delay + dur);
  o.connect(g); g.connect(sink || hub.master || ac.destination); o.start(t + delay); o.stop(t + delay + dur + .02)
}

function switchClick() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .02, 'bandpass', 1800, .15, 0, 3);
  burst(ac, t, .03, 'bandpass', 1200, .15, .06, 3);
  tone(ac, t, 300, 200, .04, .05, 'square', .06)
}
function aimClick() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .015, 'bandpass', 4200, .12, 0, 4);
  burst(ac, t, .02, 'bandpass', 2600, .08, .045, 4)
}
// "ay!": a falling vowel from two formant bandpass filters on a buzz.
function cry() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(260 + Math.random() * 80, t);
  o.frequency.exponentialRampToValueAtTime(170, t + .3);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .32);
  for (const [a, b, q] of [[800, 400, 6], [1300, 2200, 8]]) {
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + .3);
    o.connect(f); f.connect(g)
  }
  g.connect((hub.master || ac.destination)); o.start(t); o.stop(t + .35)
}
function thud() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  tone(ac, t, 110, 45, .14, .3);
  burst(ac, t, .08, 'lowpass', 500, .15)
}
// Car crash, k from 0 (a nudge) to 1 (a high-speed ram): a body thump,
// crumpling sheet metal, and at speed a scatter of glass and a rattle.
function crash(k = .5) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, g = .12 + .38 * k;
  tone(ac, t, 95 + 30 * Math.random(), 38, .22 + .2 * k, g);
  burst(ac, t, .18 + .25 * k, 'lowpass', 900, g * .9);
  burst(ac, t, .12 + .2 * k, 'bandpass', 1500 + 600 * Math.random(), g * .55, .01, 1.2);
  tone(ac, t, 340, 160, .16, g * .18, 'sawtooth', .02);
  if (k > .35) {
    for (let i = 0; i < 4; i++) burst(ac, t, .05 + .04 * Math.random(), 'highpass', 4500 + 2500 * Math.random(), g * .22, .04 + i * .045 + .03 * Math.random(), 2);
    burst(ac, t, .4 * k, 'bandpass', 700, g * .25, .12, .9)
  }
}
function dry() {
  const ac = sfxContext(); if (!ac) return;
  burst(ac, ac.currentTime, .02, 'bandpass', 2900, .13, 0, 4)
}
function shellIn() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .03, 'bandpass', 1900, .12, .16, 3); burst(ac, t, .035, 'bandpass', 1100, .14, .3, 3)
}
// ---- gunshots ----
// Every shot is built the same way: the crack of the round, the body of the
// blast, a drop in the bass and the clatter of the action, all through one
// compressor. A share goes to an echo made once, longer and louder the more
// walls there are around (room, from 0 to 1). Far away the crack is lost
// first and what is left comes late, mostly echo.
// crack, body and thump: [frequency, loudness, seconds]; tail: the echo.
const SHOTS = {
  pistol: {crack: [1700, .34, .045], body: [620, .62, .10], thump: [170, 46, .13, .46], tail: .30, clack: .06},
  smg: {crack: [2300, .24, .035], body: [850, .46, .065], thump: [230, 70, .07, .30], tail: .20, clack: .05},
  rifle: {crack: [1900, .36, .05], body: [560, .66, .10], thump: [185, 48, .12, .46], tail: .34, clack: .05},
  carbine: {crack: [2600, .36, .04], body: [760, .56, .075], thump: [215, 58, .09, .38], tail: .30, clack: .045},
  lmg: {crack: [1500, .30, .05], body: [430, .74, .11], thump: [140, 42, .13, .52], tail: .32, clack: .08},
  revolver: {crack: [1300, .40, .07], body: [420, .86, .17], thump: [130, 34, .24, .66], tail: .52, clack: 0},
  shotgun: {crack: [1000, .32, .08], body: [340, .95, .22], thump: [105, 29, .30, .70], tail: .55, clack: 0},
  sawnoff: {crack: [820, .42, .10], body: [280, 1.1, .28], thump: [92, 25, .36, .85], tail: .66, clack: 0},
  sniper: {crack: [1600, .50, .08], body: [380, .90, .20], thump: [150, 32, .32, .72], tail: .95, clack: 0},
  thump: {crack: [900, .08, .05], body: [230, .75, .13], thump: [120, 48, .18, .72], tail: .18, clack: .08}
};
let guns, echo, room = .4;
const setRoom = k => { room = k };
function bus(ac) {
  if (guns?.context === ac) return guns;
  guns = ac.createDynamicsCompressor(); guns.threshold.value = -15; guns.ratio.value = 5; guns.attack.value = .002; guns.release.value = .09; guns.connect(hub.master || ac.destination);
  // The echo: a few slaps off the fronts across the street, then a wash
  // that darkens as it dies.
  const len = ac.sampleRate * 1.5 | 0, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let low = 0;
    for (let i = 0; i < len; i++) { const t = i / ac.sampleRate, k = Math.min(1, .75 * Math.exp(-t * 2.2) + .02); low += ((Math.random() * 2 - 1) - low) * k; d[i] = low * Math.exp(-t * 4.6) * Math.min(1, t * 28) * .5 }
    for (const [t, g] of [[.043, .9], [.081, .6], [.127, .5], [.196, .3], [.31, .2]]) { const at = (t + c * .007) * ac.sampleRate | 0; for (let i = 0; i < 260; i++) d[at + i] += (Math.random() * 2 - 1) * g * (1 - i / 260) }
  }
  echo = ac.createConvolver(); echo.buffer = ir; const g = ac.createGain(); g.gain.value = .55; echo.connect(g); g.connect(guns);
  return guns
}
function shot(name) {
  const ac = sfxContext(); if (!ac) return;
  const S = SHOTS[name], out = bus(ac), k = level, far = 22 * (1 / k - 1), t = ac.currentTime + (k < 1 ? Math.min(.6, far / 340) : 0), j = .95 + Math.random() * .1;
  const mix = ac.createGain(), dry = ac.createGain(), wet = ac.createGain(), air = ac.createBiquadFilter();
  air.type = 'lowpass'; air.frequency.value = Math.min(19000, 700 + 19000 * k ** 1.5); mix.connect(air); air.connect(dry); air.connect(wet); dry.connect(out); wet.connect(echo);
  dry.gain.value = 1; wet.gain.value = S.tail * (.35 + .9 * room) * (1 + 1.6 * (1 - k)) * Math.sqrt(k) / Math.max(k, .15) * .6;
  sink = mix;
  try {
    burst(ac, t, S.crack[2], 'highpass', S.crack[0] * j, S.crack[1]);
    burst(ac, t, S.body[2], 'lowpass', S.body[0] * 3.2 * j, S.body[1]); burst(ac, t, S.body[2] * 1.7, 'bandpass', S.body[0] * j, S.body[1] * .7, .004, .9);
    const [a, b, d, g] = S.thump; tone(ac, t, a * j, b, d, g, 'triangle'); tone(ac, t, a * 2.1 * j, b, d * .4, g * .5, 'square');
    if (S.clack && k > .6) { burst(ac, t, .018, 'bandpass', 3100, S.clack, .035, 4); burst(ac, t, .02, 'bandpass', 2100, S.clack, .062, 4) }
  } finally { sink = null }
  setTimeout(() => { mix.disconnect(); air.disconnect(); dry.disconnect(); wet.disconnect() }, 2600)
}
const [pistol, smg, rifle, carbine, lmg, revolver, shotgun, sawnoff, sniper, thump] = ['pistol', 'smg', 'rifle', 'carbine', 'lmg', 'revolver', 'shotgun', 'sawnoff', 'sniper', 'thump'].map(n => () => shot(n));
// A suppressed shot: a cough of gas and the action, which is now what is heard.
function hush() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime; sink = bus(ac);
  try { burst(ac, t, .085, 'bandpass', 900, .34, 0, .7); burst(ac, t, .05, 'lowpass', 2600, .16); tone(ac, t, 150, 62, .07, .22, 'triangle'); burst(ac, t, .018, 'bandpass', 3000, .12, .028, 4); burst(ac, t, .02, 'bandpass', 2000, .11, .055, 4) } finally { sink = null }
}
function zap() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .05, 'bandpass', 1500, .3, 0, 1); for (let i = 0; i < 15; i++) { burst(ac, t, .018, 'highpass', 3600, .10 * (1 - i / 20), .04 + i * .043 + Math.random() * .01); tone(ac, t, 128, 96, .02, .07 * (1 - i / 20), 'sawtooth', .04 + i * .043) }
}
function boom(near = 1) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime + (1 - near) * .5, g = .85 * near, out = bus(ac), mix = ac.createGain(), wet = ac.createGain();
  wet.gain.value = .9; mix.connect(out); mix.connect(wet); wet.connect(echo); sink = mix;
  try { tone(ac, t, 105, 22, 1.1, g, 'triangle'); tone(ac, t, 62, 24, 1.5, g * .8); burst(ac, t, .5, 'lowpass', 2800, g * .8); burst(ac, t, 1.3, 'lowpass', 420, g * 1.1); burst(ac, t, .07, 'highpass', 1400, g * .5 * near); for (let i = 0; i < 6; i++) burst(ac, t, .05, 'bandpass', 1200 + Math.random() * 2400, g * .07, .35 + Math.random() * .9, 2) } finally { sink = null }
  setTimeout(() => { mix.disconnect(); wet.disconnect() }, 4000)
}
function launch() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime; sink = bus(ac);
  try { burst(ac, t, .12, 'lowpass', 1800, .7); tone(ac, t, 130, 38, .25, .6, 'triangle'); burst(ac, t, 1.1, 'bandpass', 900, .30, .03, .5); burst(ac, t, .8, 'highpass', 2500, .08, .05); tone(ac, t, 210, 70, .5, .12, 'sawtooth') } finally { sink = null }
}
// What the round hits: metal rings, glass falls, walls crumble.
function impact(what = 'wall') {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, j = .85 + Math.random() * .3;
  if (what === 'metal') { burst(ac, t, .03, 'bandpass', 3200 * j, .22, .01, 2); tone(ac, t, 1650 * j, 1500 * j, .14, .05, 'triangle', .01); tone(ac, t, 2730 * j, 2600 * j, .09, .03, 'sine', .01) }
  else if (what === 'glass') { burst(ac, t, .05, 'highpass', 4200, .20, .01); for (let i = 0; i < 5; i++) tone(ac, t, 2600 + Math.random() * 3200, 2500, .05, .022, 'triangle', .04 + Math.random() * .22) }
  else if (what === 'water') { burst(ac, t, .22, 'bandpass', 900 * j, .16, .02, .9); tone(ac, t, 300, 620, .08, .05, 'sine', .04) }
  else if (what === 'earth') { burst(ac, t, .10, 'lowpass', 700 * j, .26, .015); tone(ac, t, 130, 60, .06, .10, 'sine', .015) }
  else if (what === 'body') { burst(ac, t, .07, 'lowpass', 950 * j, .30, .005); tone(ac, t, 180 * j, 70, .07, .18, 'triangle', .005) }
  else { burst(ac, t, .05, 'bandpass', 2300 * j, .17, .015, 1.3); burst(ac, t, .14, 'highpass', 3000, .035, .04); if (Math.random() < .25) tone(ac, t, 2900 * j, 900, .28, .035, 'sine', .02) }
}
function slash(hit) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime; burst(ac, t, .11, 'bandpass', 3300, .10, 0, 1.4); if (hit) { burst(ac, t, .08, 'lowpass', 1200, .28, .03); burst(ac, t, .05, 'bandpass', 2400, .08, .04, 2) }
}
// The hands at work, by the way each weapon is loaded: `time` seconds long.
const WORK = {
  mag: [[.10, 1500, .15, .03], [.13, 700, .10, .05], [.55, 950, .20, .045], [.58, 2200, .10, .02]], rack: [[.82, 2300, .17, .03], [.90, 1500, .20, .035]],
  drum: [[.10, 2100, .15, .025], [.24, 3300, .07, .05], [.30, 2900, .06, .05], [.50, 1300, .10, .03], [.62, 1500, .12, .03], [.86, 1700, .22, .035]],
  break: [[.10, 1100, .20, .04], [.24, 2700, .07, .06], [.48, 900, .16, .04], [.60, 950, .16, .04], [.84, 1300, .28, .05]],
  belt: [[.08, 1700, .18, .035], [.13, 800, .14, .06], [.42, 600, .24, .07], [.58, 2700, .06, .08], [.66, 2500, .06, .08], [.80, 1200, .24, .05], [.92, 1900, .22, .04]]
};
function handle(kind, time, rack) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  for (const [at, f, g, d] of rack && kind === 'mag' ? [...WORK.mag, ...WORK.rack] : WORK[kind]) burst(ac, t, d, 'bandpass', f, g, at * time, 2.6)
}
const reloadSnd = (time = 1.2) => handle('mag', time, true);
// The pump of a shotgun and the bolt of a long rifle, after the shot.
function pump(at, gap = .13) { const ac = sfxContext(); if (!ac) return; const t = ac.currentTime; burst(ac, t, .04, 'bandpass', 1500, .20, at, 2.4); burst(ac, t, .045, 'bandpass', 1050, .24, at + gap, 2.4) }
// Confirmation of a hit, kept dry and close so it reads over the shot.
function tick(kill, head) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  if (head) { tone(ac, t, 2350, 2300, .20, .10); tone(ac, t, 3520, 3480, .13, .05); burst(ac, t, .02, 'highpass', 5000, .10) }
  if (kill) { tone(ac, t, 540, 190, .17, .20, 'triangle', .03); tone(ac, t, 820, 800, .07, .07, 'triangle', .03); burst(ac, t, .06, 'bandpass', 800, .15, .03, 1.5) }
  else if (!head) { tone(ac, t, 1500, 1250, .035, .12, 'triangle'); burst(ac, t, .012, 'bandpass', 4200, .08, 0, 3) }
}
// A round going past the ear, and the wheel moving one notch.
function crack() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .025, 'highpass', 5200, .16); burst(ac, t, .16, 'bandpass', 2600, .06, .01, 1.6)
}
function notch() {
  const ac = sfxContext(); if (!ac) return;
  burst(ac, ac.currentTime, .012, 'bandpass', 3400, .07, 0, 4)
}
function till() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .03, 'bandpass', 2400, .1, 0, 3); tone(ac, t, 1480, 1470, .3, .05, 'sine', .05); tone(ac, t, 1975, 1960, .35, .045, 'sine', .12)
}
function horn() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1900;
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.1, t + .02); g.gain.setValueAtTime(.1, t + .3); g.gain.linearRampToValueAtTime(.0001, t + .38);
  for (const hz of [415, 523]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + .4) }
  f.connect(g); g.connect((hub.master || ac.destination))
}
function step() {
  const ac = sfxContext(); if (!ac) return;
  burst(ac, ac.currentTime, .04, 'bandpass', 900 + Math.random() * 300, .035, 0, 1)
}
function punch() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .09, 'lowpass', 700, .25);
  tone(ac, t, 140, 55, .1, .22, 'triangle')
}
function beep() {
  const ac = sfxContext(); if (!ac) return;
  tone(ac, ac.currentTime, 1200, 1200, .08, .07, 'square')
}
function detClick() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .03, 'highpass', 2500, .2);
  tone(ac, t, 500, 200, .04, .1, 'square')
}
function whoosh() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .3, 'bandpass', 900, .12, 0, .6)
}
// A tin can on the pavement, and the ring of a phone.
function clink(k = .5) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, f = 1500 + Math.random() * 1900;
  tone(ac, t, f, f * .97, .05 + .05 * Math.random(), .035 * k, 'triangle');
  tone(ac, t, f * 2.7, f * 2.6, .03, .02 * k);
  burst(ac, t, .03, 'bandpass', 4200, .05 * k, 0, 2)
}
function ring() {
  const ac = sfxContext(); if (!ac) return;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) tone(ac, ac.currentTime, i % 2 ? 1175 : 988, i % 2 ? 1175 : 988, .07, .06, 'square', r * .95 + i * .075)
}
export { tone, faint, setRoom, handle, pump, slash, zap, carbine, lmg, revolver, sawnoff, thump, hush, shellIn, crack, notch, till, clink, ring, reloadSnd, dry, tick, horn, beep, detClick, rifle, launch, boom, switchClick, pistol, aimClick, impact, cry, thud, crash, step, punch, whoosh, smg, shotgun, sniper };
