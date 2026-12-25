import { hub } from '../core/hub.js';
import { spatial } from './acoustics.js';

// Locations of the shafts in medina.js and tanger.js. The late-August
// solar arc follows atmosphere.js. These are game cues, not a calendar.
const towers=[[1214,16207.5],[1286,15745],[690,16520],[1548,15984],[1801,15598],[-1927,18356]].map(([x,z])=>({x,z}));
const rad=Math.PI/180, half=Math.acos(-Math.tan(36.13*rad)*Math.tan(12*rad))/(15*rad);
const times=[13.7-half-.8,13.7,17.26,13.7+half,13.7+half+1.32];
const contours=[
  [0,6.9,[0,.9,1,3.94,5,4,1,0]],
  [8.6,7.6,[1,4,5,5.08,7,5,4,1]],
  [18.1,6.4,[4,5,7,8,7,5,4]],
  [26.3,7.9,[5,4,1,4,1,0,-.12,0]]
];

// A soft glottal source with three moving vowel resonances. No syllables,
// samples or backing. Drift and breathing space are different in each line.
export function callVoice(ctx,tower,d,delay=0,base=149) {
  const start=ctx.currentTime+delay, move=spatial(ctx,65,880), level=ctx.createGain();
  level.connect(move(d,tower)); level.gain.value=1;
  const source=ctx.createOscillator(), amp=ctx.createGain(), vibrato=ctx.createOscillator(), depth=ctx.createGain();
  source.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(32),Float32Array.from({length:32},(_,i)=>i ? 1/i**1.24 : 0)));
  vibrato.frequency.value=4.64+Math.random()*.38; depth.gain.value=8;
  vibrato.connect(depth).connect(source.detune);
  amp.gain.value=0; amp.connect(level);
  for (const [low,high,q,g] of [[455,744,4.2,1.52],[889,1240,6,1.04],[2460,2660,9,.43]]) {
    const f=ctx.createBiquadFilter(), mix=ctx.createGain();
    f.type='bandpass'; f.Q.value=q; mix.gain.value=g;
    source.connect(f).connect(mix).connect(amp);
    for (const [offset,dur] of contours) {
      const t=start+offset;
      f.frequency.setValueAtTime(low,t); f.frequency.linearRampToValueAtTime(high,t+dur*.34);
      f.frequency.linearRampToValueAtTime(low*1.12,t+dur*.97)
    }
  }
  for (const [offset,dur,pitches] of contours) {
    const t=start+offset, hz=n=>base*2**(n/12);
    source.frequency.setValueAtTime(hz(pitches[0]-.7),t);
    pitches.forEach((n,i)=>{
      const at=t+.21+(dur-.6)*(i/(pitches.length-1))**1.19;
      source.frequency.exponentialRampToValueAtTime(hz(n),at);
      source.frequency.exponentialRampToValueAtTime(hz(n+.047),at+.24)
    });
    amp.gain.setValueAtTime(0,t);
    amp.gain.linearRampToValueAtTime(.195,t+.33);
    amp.gain.linearRampToValueAtTime(.13,t+dur*.4);
    amp.gain.linearRampToValueAtTime(.19,t+dur*.68);
    amp.gain.linearRampToValueAtTime(0,t+dur)
  }
  for (const o of [source,vibrato]) { o.start(start); o.stop(start+34.4) }
  return {tower,move,level,until:start+34.4}
}
let previous, voices=[];
export function minarets(ctx) {
  const p=hub.walker || hub, h=hub.clock?.hour, t=ctx.currentTime;
  const distance=q=>Math.hypot(p.x-q.x,p.z-q.z);
  const allow=p.z>10200 && !hub.cinema?.on && !hub.scoring && !hub.action?.interior.position;
  // Only trigger on a natural crossing. Loading and jumping time are silent.
  if (allow && !voices.length && h>previous && h-previous<.07 && times.some(time=>previous<time && h>=time)) {
    const near=towers.filter(q=>distance(q)<820).sort((a,b)=>distance(a)-distance(b));
    voices=near.slice(0,2).map((q,i)=>callVoice(ctx,q,distance(q),i*3.9,i ? 137 : 149))
  }
  previous=h;
  voices=voices.filter(v=>v.until>t);
  for (const v of voices) {
    v.move(distance(v.tower),v.tower);
    v.level.gain.setTargetAtTime(!allow ? 0 : hub.story?.talking ? .23 : 1,t,.08)
  }
  hub.callActive=allow && voices.length>0
}
