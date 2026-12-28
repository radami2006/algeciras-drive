import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { layer } from './layers.js';

// One sixteenth-note clock. A short lookahead lets audio keep its own time
// through slow frames without queueing the next bar over a scene change.
let bus, pulse=0, next=0, last='', combat=0, cue, stage='', tense=0;
const frequency = n => 440 * 2 ** ((n-69)/12);
const cues = {finish:[57,64,71,76,81], fail:[55,54,46,38], check:[69,76]};
on('score', name => { if (hub.sound) cue=name });
on('gunfire', () => { if (hub.audio) combat=hub.audio.currentTime+5 });
function play(ctx,out,t,n,d,g,type='triangle') {
  layer(ctx,out,t,frequency(n),frequency(n),d,g,type,.014)
}
function beat(ctx,out,t,i,style,stars) {
  const bar=i>>4, j=i%16, root=[38,38,34,41,38,45,36,33][bar%8];
  const chase=style==='chase', fight=style==='fight', force=fight ? 3 : stars;
  if (!j || j===10 || force>=2 && j===6) play(ctx,out,t,root,.72,.125,'sine');
  if ([2,7,12].includes(j) || force>=4 && j%2===1)
    play(ctx,out,t,root+[12,19,15,26,22,19,15,24][(bar+j)%8],style==='sneak' ? .64 : .29,.045);
  if (!j && bar%2===0) for (const n of [12,19,26]) layer(ctx,out,t,frequency(root+n),frequency(root+n)*.994,3,.023,'triangle',.62);
  if (!chase && !fight) return;
  if (!j || j===9 || force>3 && j===5) layer(ctx,out,t,137,42,.33,.15);
  if (j===4 || j===12) layer(ctx,out,t,2060,580,.21,.115,'noise');
  if (force>1 && (force>=5 ? j%2===0 : j%4===2)) layer(ctx,out,t,8100,4650,.09,.045,'noise');
  if (force>2 && [1,6,11,14].includes(j)) play(ctx,out,t,root+[31,29,27,34][(bar+j)%4],.37,.029,'sawtooth')
}
export function score(ctx) {
  const t=ctx.currentTime, story=hub.story, stars=hub.police?.stars || 0;
  const here=story?.mission?.steps[story.step], kind=here?.type;
  // The music of a mission comes in with each new objective and then leaves
  // the street, or the radio, to be heard.
  const now=story?.mission ? story.mission.id+story.step : '';
  if (now!==stage) { stage=now; tense=t+44 }
  const style=hub.cinema?.on ? '' : stars ? 'chase' : t<combat ? 'fight' : here?.calm ? '' : hub.walker?.crouch || ['tail','sneak'].includes(kind) ? 'sneak' : story?.mission && t<tense ? 'tension' : '';
  const volume=+document.getElementById('music').value;
  hub.scoring=!!style;
  if (style!==last) {
    bus?.gain.setTargetAtTime(0,t,.22); bus=null; next=t+.02; pulse=0; last=style
  }
  if (cue) {
    const notes=cues[cue];
    notes.forEach((n,i)=>play(ctx,hub.master,t+i*.127,n,.83,volume*.14));
    cue=null
  }
  if (!style) return;
  if (!bus) { bus=ctx.createGain(); bus.gain.value=0; bus.connect(hub.master) }
  bus.gain.setTargetAtTime(volume*(story?.talking ? .22 : style==='sneak' ? .65 : 1.2),t,.18);
  if (!volume) return;
  next=Math.max(next,t);
  while (next<t+.21) {
    beat(ctx,bus,next,pulse++,style,stars);
    next+=15/(style==='chase' ? 107+stars*5 : style==='fight' ? 130 : style==='sneak' ? 75 : 89)
  }
}
