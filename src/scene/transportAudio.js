import { hub } from '../core/hub.js';
import { spatial } from './acoustics.js';
import { cue, sample } from './layers.js';

let crowd, loading=false;
export function murmur(ctx,site,night) {
  const scale={mercado:1,plaza:.58,maritima:.84,galeria:.8,gibraltar:.68,tanger:.8,playa:.56,calle:.22}[site] || 0;
  if (scale && !loading) {
    loading=true;
    sample(ctx,'ambiente-murmullo').then(buffer=>{
      if (!buffer) return;
      const src=ctx.createBufferSource(), gain=ctx.createGain();
      src.buffer=buffer; src.loop=true; gain.gain.value=0;
      src.connect(gain).connect(hub.master); src.start(0,Math.random()*15); crowd=gain.gain
    })
  }
  if (!crowd) return;
  const p=hub.walker || hub;
  let count=0;
  if (scale) for (const n of hub.people || []) if (n.live && (n.x-p.x)**2+(n.z-p.z)**2<32**2 && ++count>=9) break;
  crowd.setTargetAtTime(scale*(.076+.013*count)*(night ? .32 : 1),ctx.currentTime,.74)
}

// Engine fundamental, air/wake band and range. A separate slot for each
// transport family prevents a long ferry from displacing the nearest train.
const motors={
  jet:[155,1650,740], prop:[63,640,440], heli:[17,410,460], ship:[38,225,465],
  boat:[79,930,200], train:[47,530,330], tank:[36,1020,175]
};
function channel(ctx) {
  const move=spatial(ctx,25,500), input=move(500), osc=ctx.createOscillator(), gain=ctx.createGain();
  const noise=ctx.createBufferSource(), band=ctx.createBiquadFilter(), wash=ctx.createGain();
  noise.buffer=hub.motor.noiseBuffer; noise.loop=true; band.type='bandpass';
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(13),Float32Array.of(0,.35,1,.22,.46,.17,.51,.19,.16,.3,.05,.06,.2)));
  gain.gain.value=wash.gain.value=0; osc.connect(gain).connect(input); noise.connect(band).connect(wash).connect(input);
  osc.start(); noise.start(0,Math.random());
  let prev, range, last, speed=0;
  return (hit,t)=>{
    const set=(param,v)=>param.setTargetAtTime(v,t,.105);
    if (!hit) {
      if (prev) { set(gain.gain,0); set(wash.gain,0); prev=null }
      if (t-last>1.5) { osc.stop(); noise.stop(); return true }
      return false
    }
    const {id,pos,d,type,v}=hit, [base,hz,far]=motors[type];
    const same=prev===id, radial=same ? Math.max(-65,Math.min(65,(range-d)/Math.max(.06,t-last))) : 0;
    const power=Math.min(1,v/(type==='jet' ? 65 : 23)), doppler=340/(340-radial);
    move(d*500/far,pos);
    set(osc.frequency,base*(1+power*(type==='heli' ? .19 : .63))*doppler);
    set(gain.gain,type==='jet' ? .035 : .09+.06*power);
    set(band.frequency,hz*doppler); set(wash.gain,(type==='jet' ? .4 : .19)*(.4+power));
    if (type==='train' && v>1) {
      cue('joint',[[180,65,.14,.12],[750,420,.15,.13,'noise',.073]],{pos,near:18,far:220,rest:Math.min(1.2,9/v)});
      if (same && speed-v>.09) cue('railBrake',[[1470,870,1.3,.025,'triangle',0,.23],[2550,760,1,.13,'noise']],{pos,near:35,far:260,rest:1.6});
      if (same && speed<=1) cue('traction',[[130,570,2,.044,'triangle',0,.38]],{pos,near:30,far:210})
    }
    if (type==='tank') cue('tracks',[[920,380,.21,.17,'noise'],[480,210,.16,.061,'triangle',.086]],{pos,rest:.19});
    prev=id; range=d; last=t; speed=v
  }
}
const channels=[null,null,null];
export function transport(ctx,indoor) {
  const p=hub.walker || hub, hits=[];
  function add(slot,id,pos,type,v) {
    const d=Math.hypot(pos.x-p.x,pos.z-p.z,(pos.y || 0)-(p.y ?? hub.cy ?? 0));
    if (d<motors[type][2] && (!hits[slot] || hits[slot].d>d)) hits[slot]={id,pos,d,type,v:Math.abs(v || 0)}
  }
  if (!indoor) {
    for (const f of hub.airfields || []) if (f.plane && !f.plane.hidden && f.phase!=='stand') add(0,f,f.plane,f.plane.type==='jet' ? 'jet' : 'prop',f.v);
    for (const u of hub.police?.units || []) if (!u.dead && !u.idle) {
      if (u.type==='heli' || u.type==='gunship') add(0,u,u,'heli',u.v);
      if (u.type==='patrullera') add(1,u,u,'boat',u.v);
      if (u.type==='tank') add(2,u,u,'tank',u.v)
    }
    for (const c of hub.fleet || []) if (c!==hub.craft && Math.abs(c.v)>.4) add(c.kind.boat ? 1 : 0,c,c,c.kind.boat ? 'boat' : c.kind.heli ? 'heli' : c.kind.voice==='jet' ? 'jet' : 'prop',c.v);
    for (const s of hub.ships || []) if (!s.gone && (s.v || s.own)) add(1,s,s,s.hull.length>55 ? 'ship' : 'boat',s.v);
    for (const t of hub.trains || []) if (t.route && t.drawn) { const mid={}; t.route.pose(t.head-t.length/2,mid); add(2,t,mid,'train',t.pace) }
    for (const c of hub.levelCrossings || []) if (c.closed) cue('crossing',[[940,932,.66,.056],[1930,1910,.36,.025]],{pos:c,near:16,rest:.62})
  }
  for (let i=0;i<channels.length;i++) {
    if (hits[i]) channels[i] ??= channel(ctx);
    if (channels[i]?.(hits[i],ctx.currentTime)) channels[i]=null
  }
}
