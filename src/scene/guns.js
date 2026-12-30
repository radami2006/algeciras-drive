// Recorded gunshots. The files of public/armas are made by tools/gunshots.py
// from CC0 field recordings: two takes by the gun and one down the range for
// each weapon. Until they have arrived, and if they never do, sfx.js makes
// the shot itself.
const NAMES = ['pistol', 'smg', 'rifle', 'carbine', 'lmg', 'revolver', 'shotgun', 'sawnoff', 'sniper'];
const takes = new Map();   // file -> AudioBuffer
const inside = document.getElementById('armas');
const packed = inside && JSON.parse(inside.textContent);
let context = null, turn = 0;

const bytes = async file => packed ? Uint8Array.from(atob(packed[file]), c => c.charCodeAt(0)).buffer :
  fetch(`./armas/${file}.mp3`, {priority: 'low'}).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() });
// A decoder may leave silence in front: the shot has to go with the flash.
function onset(buffer) {
  const d = buffer.getChannelData(0), n = Math.min(d.length, buffer.sampleRate * .15);
  let i = 0; while (i < n && Math.abs(d[i]) < .04) i++;
  return i < n ? Math.max(0, i / buffer.sampleRate - .001) : 0
}
// Fetches them all, once for each AudioContext.
function arm(ac) {
  if (context === ac) return;
  context = ac; takes.clear();
  for (const n of NAMES) for (const k of ['a', 'b', 'lejos']) {
    const file = n + '-' + k;
    bytes(file).then(b => ac.decodeAudioData(b)).then(buffer => { if (context === ac) takes.set(file, {buffer, from: onset(buffer)}) }).catch(() => 0)
  }
}
// The takes of a weapon `d` metres away, as [take, loudness]: past some
// fifteen metres the crack by the gun gives way to the report down the range.
function mix(name, d) {
  const a = takes.get(name + '-' + 'ab'[turn ^= 1]), far = takes.get(name + '-lejos');
  if (!a || !far) return null;
  const k = Math.max(0, Math.min(1, (d - 15) / 65));
  return [[a, Math.cos(k * Math.PI / 2)], [far, 1.25 * Math.sin(k * Math.PI / 2)]].filter(v => v[1] > .03)
}
export { arm, mix };
