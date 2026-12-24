import { hub } from '../core/hub.js';
import { sfxContext } from '../vehicle/engine.js';

// Small synthesized effects. Nodes are created per sound and left to the
// garbage collector; everything is silent while the sound toggle is off.
let noiseBuf, level = 1;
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
  s.connect(f); f.connect(g); g.connect((hub.master || ac.destination));
  s.start(t + delay, Math.random() * .5); s.stop(t + delay + dur + .02)
}
function tone(ac, t, f0, f1, dur, gain, type = 'sine', delay = 0) {
  const o = ac.createOscillator(), g = ac.createGain();
  gain *= level;
  o.type = type; o.frequency.setValueAtTime(f0, t + delay); o.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
  g.gain.setValueAtTime(gain, t + delay); g.gain.exponentialRampToValueAtTime(.0001, t + delay + dur);
  o.connect(g); g.connect((hub.master || ac.destination)); o.start(t + delay); o.stop(t + delay + dur + .02)
}

function pistol() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .12, 'highpass', 1200, .3);
  burst(ac, t, .05, 'bandpass', 3500, .18);
  tone(ac, t, 150, 40, .16, .35);
  // short tail and a quieter far echo
  burst(ac, t, .35, 'lowpass', 900, .07, .03);
  burst(ac, t, .22, 'lowpass', 700, .05, .28);
  tone(ac, t, 90, 35, .2, .06, 'sine', .28)
}
function rifle() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .07, 'highpass', 1800, .24);
  burst(ac, t, .03, 'bandpass', 4800, .16);
  tone(ac, t, 220, 70, .07, .22, 'square');
  burst(ac, t, .18, 'lowpass', 1100, .05, .02)
}
function launch() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .6, 'bandpass', 700, .22, 0, .5);
  tone(ac, t, 200, 60, .35, .2, 'sawtooth')
}
function boom(near = 1) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime, g = .5 * near;
  tone(ac, t, 90, 25, .9, g);
  burst(ac, t, .9, 'lowpass', 500, g * .9);
  burst(ac, t, .35, 'lowpass', 2500, g * .5);
  burst(ac, t, 1.2, 'lowpass', 300, g * .3, .15)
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
function impact() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .05, 'bandpass', 2400, .12, .02, 1.5);
  tone(ac, t, 420, 120, .05, .05, 'triangle', .02)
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
// Magazine out and in, a click on an empty chamber, and the tick of a hit.
function reloadSnd(time = 1.2) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .03, 'bandpass', 1500, .13, .08, 3);
  burst(ac, t, .04, 'bandpass', 950, .16, time * .55, 3);
  burst(ac, t, .03, 'bandpass', 2300, .15, time * .82, 3);
  burst(ac, t, .03, 'bandpass', 1600, .15, time * .9, 3)
}
function dry() {
  const ac = sfxContext(); if (!ac) return;
  burst(ac, ac.currentTime, .02, 'bandpass', 2900, .13, 0, 4)
}
function tick(kill, head) {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  if (head) { tone(ac, t, 2350, 2300, .16, .07); tone(ac, t, 3520, 3480, .1, .035) }
  if (kill) { tone(ac, t, 620, 300, .13, .11, 'triangle'); burst(ac, t, .05, 'bandpass', 900, .1, .02, 2) }
  else if (!head) tone(ac, t, 1250, 1100, .035, .09, 'triangle')
}
// A suppressed shot: the action and a cough of gas.
function hush() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .07, 'bandpass', 1100, .16, 0, .8); tone(ac, t, 170, 80, .05, .1); burst(ac, t, .02, 'bandpass', 3200, .07, .03, 3)
}
function shellIn() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .03, 'bandpass', 1900, .12, .16, 3); burst(ac, t, .035, 'bandpass', 1100, .14, .3, 3)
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
function smg() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .045, 'highpass', 2200, .2);
  tone(ac, t, 320, 110, .04, .16, 'square');
  burst(ac, t, .1, 'lowpass', 1300, .04, .01)
}
function shotgun() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .25, 'lowpass', 1600, .45);
  burst(ac, t, .08, 'highpass', 1000, .25);
  tone(ac, t, 110, 30, .3, .4);
  burst(ac, t, .5, 'lowpass', 500, .1, .05);
  // pump action
  burst(ac, t, .03, 'bandpass', 1500, .15, .45, 3);
  burst(ac, t, .03, 'bandpass', 1000, .15, .56, 3)
}
function sniper() {
  const ac = sfxContext(); if (!ac) return;
  const t = ac.currentTime;
  burst(ac, t, .14, 'highpass', 1500, .35);
  tone(ac, t, 260, 45, .3, .4);
  burst(ac, t, .9, 'lowpass', 700, .12, .04);
  burst(ac, t, .5, 'lowpass', 500, .06, .4);
  burst(ac, t, .03, 'bandpass', 1400, .12, .8, 3)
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
export { tone, faint, hush, shellIn, crack, notch, till, clink, ring, reloadSnd, dry, tick, horn, beep, detClick, rifle, launch, boom, switchClick, pistol, aimClick, impact, cry, thud, crash, step, punch, whoosh, smg, shotgun, sniper };
