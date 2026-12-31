// The music of the title screen: an original piece made here, note by note,
// with no recordings. An Andalusian cadence on a plucked guitar, a low string
// under it, a box drum and the levante blowing. It is mixed down once, away
// from the main thread, and then loops while the city loads.
const RATE = 32000, BEAT = 60 / 78, BARS = 16, LENGTH = BARS * 4 * BEAT, TAIL = 4;
const hz = n => 440 * 2 ** ((n - 69) / 12);
// Bass and the notes of each chord, two bars each: Am, G, F, E, and again
// by way of Dm before it comes to rest on E.
const CHORDS = [[45, [57, 60, 64, 69, 72]], [43, [55, 59, 62, 67, 71]], [41, [53, 57, 60, 65, 69]], [40, [52, 56, 59, 64, 68]],
  [45, [57, 60, 64, 69, 72]], [38, [57, 62, 65, 69, 74]], [41, [53, 57, 60, 65, 69]], [40, [52, 56, 59, 64, 68]]];
const PICK = [0, 2, 3, 4, 3, 2, 1, 3];
// Bar, beat, note, length in beats.
const TUNE = [[8, 0, 76, 1.5], [8, 1.5, 77, .5], [8, 2, 76, 1], [8, 3, 72, 1], [9, 0, 74, .5], [9, .5, 72, .5], [9, 1, 71, 2.5],
  [10, 0, 74, 1.5], [10, 1.5, 77, .5], [10, 2, 81, 1], [10, 3, 79, 1], [11, 0, 77, .5], [11, .5, 76, .5], [11, 1, 74, 2.5],
  [12, 0, 72, 1], [12, 1, 74, .5], [12, 1.5, 76, .5], [12, 2, 77, 1.5], [12, 3.5, 76, .5], [13, 0, 74, 1], [13, 1, 72, 2.5],
  [14, 0, 71, 1], [14, 1, 72, .5], [14, 1.5, 71, .5], [14, 2, 68, 1], [14, 3, 71, 1], [15, 0, 64, 3.5]];

let seed = 7;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// A plucked string: a burst of noise going round a delay that dulls it.
function pluck(ac, f, seconds, bright) {
  const n = Math.floor(seconds * RATE), out = ac.createBuffer(1, n, RATE), d = out.getChannelData(0);
  const size = RATE / f - .5, m = Math.floor(size), part = size - m, ring = new Float32Array(m + 1);
  let low = 0;
  for (let i = 0; i <= m; i++) { low += (rand() * 2 - 1 - low) * bright; ring[i] = low }
  // Plucked at a fifth of its length: that comb gives the body of the sound.
  const at = Math.floor(m / 5), start = ring.slice();
  for (let i = 0; i <= m; i++) ring[i] = start[i] - start[(i + at) % (m + 1)];
  const keep = Math.exp(-3.2 / (f * Math.min(3.4, seconds * .9)));
  for (let i = 0, k = 0, last = 0; i < n; i++) {
    const a = ring[k], b = ring[(k + 1) % (m + 1)], now = a + (b - a) * (1 - part);
    ring[k] = (now * .5 + last * .5) * keep; last = now;
    k = (k + 1) % (m + 1);
    d[i] = now * Math.min(1, (n - i) / 900)
  }
  return out
}

async function mixdown() {
  const ac = new OfflineAudioContext(2, Math.ceil((LENGTH + TAIL) * RATE), RATE);
  const out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 3; out.connect(ac.destination);
  // A small hall, from noise that dies away.
  const hall = ac.createConvolver(), wet = ac.createGain(), room = ac.createBuffer(2, RATE * 2.4, RATE);
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (rand() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / RATE * 2.6) } }
  hall.buffer = room; wet.gain.value = .32; hall.connect(wet).connect(out);
  const bus = (gain, pan, send) => {
    const g = ac.createGain(), p = ac.createStereoPanner(), s = ac.createGain();
    g.gain.value = gain; p.pan.value = pan; s.gain.value = send; g.connect(p).connect(out); p.connect(s).connect(hall); return g
  };
  const guitar = bus(.62, -.22, .5), lead = bus(.8, .2, .8), low = bus(.5, 0, .15), strings = bus(.1, .05, .9), box = bus(.5, .08, .3), wind = bus(.1, 0, .2);
  const strung = new Map();
  const play = (to, note, t, seconds, v, bright = .5) => {
    const id = note + '|' + seconds + '|' + bright, s = ac.createBufferSource(), g = ac.createGain();
    if (!strung.has(id)) strung.set(id, pluck(ac, hz(note), seconds, bright));
    s.buffer = strung.get(id); g.gain.value = v; s.connect(g).connect(to); s.start(t)
  };
  const drum = (t, deep, v) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(deep ? 120 : 260, t); o.frequency.exponentialRampToValueAtTime(deep ? 52 : 170, t + .09);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + (deep ? .24 : .09));
    o.connect(g).connect(box); o.start(t); o.stop(t + .3)
  };
  CHORDS.forEach(([root, notes], i) => {
    const t0 = i * 8 * BEAT;
    for (let bar = 0; bar < 2; bar++) for (let k = 0; k < 8; k++) {
      const t = t0 + (bar * 4 + k / 2) * BEAT + rand() * .012;
      play(guitar, notes[PICK[bar ? 7 - k : k]], t, 2.2, .3 + .12 * (k % 4 === 0) + rand() * .06)
    }
    for (const b of [0, 3, 4, 7]) play(low, root - (root > 43 ? 12 : 0), t0 + b * BEAT, 2.6, b % 4 ? .45 : .8, .16);
    // Held strings under the second half and, very softly, the first.
    for (const n of notes.slice(0, 3)) for (const cents of [-6, 5]) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), v = i < 2 ? .12 : i < 4 ? .3 : .5;
      o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = cents; f.frequency.value = 900;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + 1.6); g.gain.setValueAtTime(v, t0 + 7 * BEAT); g.gain.linearRampToValueAtTime(0, t0 + 9 * BEAT);
      o.connect(f).connect(g).connect(strings); o.start(t0); o.stop(t0 + 9.2 * BEAT)
    }
    if (i > 1) for (let b = 0; b < 8; b++) {
      if (b % 4 === 0 || b % 4 === 2 && i > 3) drum(t0 + b * BEAT, true, .55);
      if (b % 2) drum(t0 + b * BEAT, false, .22);
      if (i > 3) drum(t0 + (b + .5) * BEAT, false, .07 + rand() * .05)
    }
  });
  for (const [bar, beat, note, long] of TUNE) {
    const t = (bar * 4 + beat) * BEAT;
    play(lead, note, t, 2.4, .62, .7);
    if (long >= 2) for (let k = 1; k < 5; k++) play(lead, note, t + k * BEAT / 3, 1.2, .3 - k * .04, .7) // tremolo
  }
  const air = ac.createBufferSource(), breath = ac.createBuffer(1, RATE * 5, RATE), a = breath.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1;
  const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 1.3;
  air.buffer = breath; air.loop = true; air.connect(band).connect(wind); air.start();
  for (let i = 0; i <= 8; i++) band.frequency[i ? 'linearRampToValueAtTime' : 'setValueAtTime'](i % 8 ? 330 + 420 * rand() : 420, LENGTH * i / 8);
  const long = await ac.startRendering(), loop = new AudioBuffer({numberOfChannels: 2, length: Math.floor(LENGTH * RATE), sampleRate: RATE});
  // What still rings at the end is laid over the start, so the loop has no seam.
  for (let c = 0; c < 2; c++) {
    const from = long.getChannelData(c), to = loop.getChannelData(c);
    to.set(from.subarray(0, to.length));
    for (let i = to.length; i < from.length; i++) to[i - to.length] += from[i] * (1 - (i - to.length) / (from.length - to.length))
  }
  return loop
}

let ac = null, level = null, ended = false;
const curve = v => 1.1 * v ** 1.3;
// Browsers keep quiet until the first click or key: call it from there.
async function playTheme(v) {
  if (ac || ended || !window.AudioContext) return;
  ac = new AudioContext();
  level = ac.createGain(); level.gain.value = 0; level.connect(ac.destination);
  try {
    const loop = await mixdown();
    if (ended) return;
    const s = ac.createBufferSource(); s.buffer = loop; s.loop = true; s.connect(level); s.start();
    theme(v.now)
  } catch { /* a silent title is no reason to stop */ }
}
function theme(v) { if (level && !ended) level.gain.setTargetAtTime(curve(v), ac.currentTime, .25) }
function endTheme() {
  ended = true;
  if (!ac) return;
  level.gain.cancelScheduledValues(0); level.gain.setTargetAtTime(0, ac.currentTime, .5);
  setTimeout(() => ac.close(), 3000)
}
// In a hidden tab the title is silent and still.
document.addEventListener('visibilitychange', () => {
  if (ac && !ended) document.hidden ? ac.suspend() : ac.resume()
});
export { mixdown, playTheme, theme, endTheme };
