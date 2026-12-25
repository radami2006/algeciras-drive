import { hub } from '../core/hub.js';
import { spatial } from './acoustics.js';

// Short, shaped sounds. Reserve capacity for warning and impact cues.
let voices = 0;
const due = new Map(), files = new Map();
export function sample(ctx, id) {
  if (!files.has(id)) {
    const packed = document.getElementById('voces');
    const data = packed ? Promise.resolve().then(() => {
      const key='"'+id+'":"', text=packed.textContent, from=text.indexOf(key)+key.length;
      return Uint8Array.from(atob(text.slice(from,text.indexOf('"',from))), c=>c.charCodeAt(0)).buffer
    }) : fetch('./voces/' + id + '.mp3').then(r => r.arrayBuffer());
    files.set(id, data.then(bytes => ctx.decodeAudioData(bytes)).catch(() => null))
  }
  return files.get(id)
}
export function layer(ctx, out, t, hz, end, len, level, type='sine', attack=.005, limit=30) {
  if (voices>=limit || !(level>0)) return;
  const noise=type==='noise', src=noise ? ctx.createBufferSource() : ctx.createOscillator(), gain=ctx.createGain();
  let note=src;
  if (noise) {
    src.buffer=hub.motor.noiseBuffer; src.loop=true;
    note=ctx.createBiquadFilter(); note.type='bandpass'; note.Q.value=1.3; src.connect(note)
  } else src.type=type;
  note.frequency.setValueAtTime(hz,t); note.frequency.exponentialRampToValueAtTime(end,t+len);
  gain.gain.setValueAtTime(0,t); gain.gain.linearRampToValueAtTime(level,t+attack);
  gain.gain.exponentialRampToValueAtTime(.00001,t+len);
  note.connect(gain).connect(out);
  voices++; src.onended=()=>voices--;
  if (noise) src.start(t,Math.random()); else src.start(t);
  src.stop(t+len)
}
export function cue(key, notes, {pos, near=9, far=130, gain=1, rest=.16, priority=false}={}) {
  const ctx=hub.audio, p=hub.walker || hub;
  if (!hub.sound || ctx?.state!=='running' || document.hidden || (due.get(key)||0)>ctx.currentTime) return;
  const d=pos ? Math.hypot(pos.x-p.x,pos.z-p.z) : 0;
  if (!(d<far)) return;
  due.set(key,ctx.currentTime+rest);
  const out=pos ? spatial(ctx,near,far)(d,pos) : hub.master;
  for (const [hz,end,len,g,type,delay=0,attack] of notes)
    layer(ctx,out,ctx.currentTime+delay,hz,end,len,g*gain,type,attack,priority ? 40 : 24)
}
