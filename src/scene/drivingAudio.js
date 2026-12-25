import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { streetKinds } from '../vehicle/kinds.js';
import { cue } from './layers.js';

const spring=[[104,39,.33,.16],[420,145,.26,.23,'noise',.025],[360,200,.2,.04,'triangle',.11]];
const scrape=[[1360,460,.58,.14,'noise'],[2100,1300,.3,.025,'triangle']];
on('scrape',speed=>cue('scrape',scrape,{gain:Math.min(1,speed/20),rest:.33}));
on('suspension',v=>cue('spring',spring,{gain:Math.min(1.2,v/7)}));
on('downshift',()=>cue('gear',[[720,200,.11,.14,'noise'],[77,215,.46,.075,'triangle',.03,.12]]));
let loose=0;
on('rattle',()=>{ loose=6 });
let road, lastV=0, brake=false;
export function driving() {
  const v=Math.abs(hub.speed);
  if (hub.walker || hub.craft) { road=null; lastV=0; return }
  if (road && road!==hub.groundSound && v>3) cue('curb',spring,{gain:.33,rest:.55});
  if (loose && v>6 && Math.random()<.19) {
    loose--; cue('trim',[[1250,920,.1,.036,'triangle'],[850,730,.12,.028,'triangle',.05]])
  }
  if (hub.wear<45) {
    cue('cough',[[78,29,.26,.16,'triangle'],[370,165,.35,.23,'noise',.06]],{rest:.44+Math.random()*1.5});
    if (hub.wear<20) cue('hot',[[3180,650,.73,.079,'noise'],[4800,2150,.067,.05,'noise',.26]],{rest:.51})
  }
  if (!brake && hub.keys[' ']) cue('handbrake',[[610,1300,.08,.13,'noise'],[1850,740,.08,.12,'noise',.04]]);
  if (lastV>1 && v<=1 && ['lorry','bus'].includes(streetKinds[hub.carKind]?.name)) cue('airbrake',[[2700,460,.91,.2,'noise',0,.08]],{rest:3});
  brake=!!hub.keys[' ']; road=hub.groundSound; lastV=v
}
