import { hub } from '../core/hub.js';
import { getOption, setOption } from '../core/save.js';
import { layer, sample } from './layers.js';

const stations=['','Dársena Baja','Luz del Patio'];
let station=Number(getOption('radio') ?? 1), bus, next=0, step=0, announce=0, serial=0;
function seated() { return !hub.walker && !hub.craft && !hub.flight && !hub.vehicleType && !hub.action?.interior.position }
hub.tuneRadio=()=>{
  if (!seated() || hub.mode || hub.opening) return;
  station=(station+1)%stations.length;
  setOption('radio',station); announce=0;
  if (station) hub.teleportNotice(stations[station]);
  else hub.teleportNotice('Radio apagada');
  fade()
};
function fade() {
  bus?.gain.setTargetAtTime(0,bus.context.currentTime,.075); bus=null; serial++
}
function broadcast(ctx,out,i,t,warm) {
  const hz=n=>440*2**((n-69)/12);
  const bar=i>>4, tick=i%16;
  const root=(warm ? [41,45,43,38,41,40,38,36] : [35,35,38,33,40,38,35,30])[bar%8];
  const note=(n,d,g,type='triangle')=>layer(ctx,out,t,hz(n),hz(n)*.998,d,g,type,.009,20);
  if (tick===0 || tick===7 || tick===10) note(root+(tick===7 ? 7 : 0),.49,.15,'sine');
  if (tick%4===(warm ? 2 : 0)) {
    layer(ctx,out,t,warm ? 1480 : 139,warm ? 810 : 46,warm ? .11 : .28,.117,warm ? 'noise' : 'sine');
    if (tick%8===4 || tick===6) layer(ctx,out,t,2300,760,.17,.09,'noise')
  }
  if (warm ? [0,5,11].includes(tick) : tick%8===2) {
    for (const n of [12,19,26]) note(root+n,warm ? .44 : 1.24,.037)
  }
  if (bar%4!==3 && [3,6,9,13,15].includes(tick)) {
    const n=[24,27,31,34,26,36,29][(bar*3+tick)%7];
    note(root+n,warm ? .39 : .64,.066);
    note(root+n+12,.13,.017,'sine')
  }
}
export function radio(ctx) {
  const t=ctx.currentTime, volume=+document.getElementById('music').value;
  if (!station || !seated() || !volume || hub.mode || hub.scoring || hub.callActive || hub.story?.talking || hub.cinema?.on) {
    if (bus) fade();
    return
  }
  if (!bus) {
    bus=ctx.createGain(); bus.gain.value=0;
    const speaker=ctx.createBiquadFilter(); speaker.frequency.value=station===1 ? 3900 : 5400;
    bus.connect(speaker).connect(hub.master);
    next=t; step=0; announce=Math.max(announce,t+2)
  }
  bus.gain.setTargetAtTime(volume*(hub.view===2 ? 1.25 : .8),t,.24);
  // Each station has one greeting so far: once, on tuning in.
  if (t>=announce && hub.voiceVolume) {
    const token=serial;
    announce=Infinity;
    sample(ctx,station===1 ? 'calle-hombre-pass-2' : 'calle-maestro-buy-1').then(buffer=>{
      if (!buffer || token!==serial || !bus) return;
      const s=ctx.createBufferSource(), gain=ctx.createGain();
      s.buffer=buffer; gain.gain.value=.71*hub.voiceVolume; s.connect(gain).connect(bus); s.start()
    })
  }
  next=Math.max(next,t);
  while (next<t+.2) { broadcast(ctx,bus,step++,next,station===2); next+=15/(station===1 ? 103 : 91) }
}
