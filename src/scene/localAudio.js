import { hub } from '../core/hub.js';
import { cue } from './layers.js';
import { on } from '../core/events.js';

const points = pairs => pairs.map(([x,z])=>({x,z}));
const gulls=points([[-205,-480],[-215,-380],[105,90],[300,230],[330,-900],[205,-440],[1550,100],[40,1150],[-222,-3525],[-440,3635]]);
const church={x:-682.3,z:-110.3};
const plants=points([[1240,-5480],[3300,-6250]]);
const parks=points([[-738,-400],[528,2398]]);
const fountains=hub.fountainSounds ||= [];
fountains.push({x:-649.2,z:-129.6},{x:1259,z:16166});
const jet=[[740,1950,1.9,.13,'noise',0,.44],[2400,570,1.6,.098,'noise',.41,.4]];
const gull=[[960,1530,.23,.04,'triangle',0,.12],[1510,660,1,.051,'triangle',.14,.11]];
const bell=[1,2.04,2.72,4.11].map(n=>[294*n,294*n,3/Math.sqrt(n),.071/n]);
const horn=[102,129].map(n=>[n,n*.97,2.7,.063,'triangle',0,.29]);
const metal=[[540,250,1.5,.04,'triangle',0,.26],[730,245,1,.18,'noise',.87]];
const radio=[[1790,420,.53,.097,'noise'],[780,810,.13,.024,'square',.44]];
const dog=[[353,138,.22,.031,'sawtooth'],[690,260,.26,.088,'noise'],[370,122,.24,.028,'sawtooth',.35]];
const birds=[[2300,3570,.21,.019],[2920,2400,.14,.015,'sine',.25]];
let hour, lastSite;
function nearest(list,p,range) {
  let best;
  for (const q of list || []) {
    const d=(q.x-p.x)**2+(q.z-p.z)**2;
    if (d<range*range) { best=q; range=Math.sqrt(d) }
  }
  return best
}
on('dolphin',pos=>cue('pod',[[1800,3900,.21,.04],[1750,460,.72,.24,'noise',.18]],{pos,near:36,far:170,rest:4}));
export function localSound(site,h,inside) {
  const p=hub.walker || hub, now=Math.floor(h), changed=hour!=null && hour!==now && (now-hour+24)%24===1;
  hour=now;
  const at=(key,notes,pos,near,far,rest)=>{ if (pos) cue(key,notes,{pos,near,far,rest}) };
  if (changed && (!inside || site==='lapalma')) at('bell',bell,church,46,440,20);
  if (inside) {
    if (site==='maritima' || site==='galeria') {
      cue('stairs',[[130,136,2,.016,'triangle',0,.51],[390,460,1.6,.061,'noise',.21,.42]],{rest:1.26});
      if (lastSite===site) cue('pa',[[735,735,.47,.013],[940,940,.54,.015,'sine',.22],[850,590,2,.051,'noise',.63,.19]],{rest:24})
    }
    lastSite=site; return
  }
  lastSite=site;
  const cop=nearest(hub.police?.units,p,42);
  if (cop && !cop.idle && !cop.dead && !hub.story?.talking && !hub.street?.heard.some(line=>line.on)) at('patrol',radio,cop,11,45,9);
  at('waterJet',jet,nearest(fountains,p,42),8,42,1.35);
  at('birds',gull,nearest(gulls,p,165),32,165,10+Math.random()*9);
  at('lift',metal,nearest(hub.craneSounds,p,220),42,220,11);
  const ship=nearest(hub.ships,p,410);
  if (ship && !ship.gone && ship.hull.length>55) at('ferry',horn,ship,64,410,31);
  if (site==='barrio' && Math.random()<.033) cue('dog',dog,{gain:.4,rest:25});
  if (site==='campo' && h>10 && h<19) cue('cicada',[[5900,5530,2.4,.016,'noise',0,.63]],{rest:3.2});
  if (h>6 && h<9 && Math.random()<.18) cue('dawn',birds,{rest:3});
  if (changed && [9,20].includes(now) && ['barrio','calle','tanger'].includes(site)) cue('blind',[[430,129,1.1,.115,'noise'],[156,60,.27,.11,'triangle',.51]]);
  const plant=nearest(plants,p,580);
  if (plant) {
    at('machinery',[[94,95,3,.046,'triangle',0,.86],[310,270,3,.12,'noise',0,.76]],plant,170,580,1.86);
    at('steam',[[2850,620,2,.15,'noise',0,.19],...metal],plant,160,580,14)
  }
  if (site==='puerto') {
    at('reverse',[[1150,1150,.38,.034],[1150,1150,.38,.034,'sine',.72]],nearest(hub.craneSounds,p,140),27,140,17);
    if (changed && [6,14,22].includes(now)) at('shift',horn,nearest(hub.craneSounds,p,630),145,630,35)
  }
  if (h>9 && h<20) at('swing',[[610,910,.72,.025,'triangle'],[880,490,.73,.021,'triangle',.87]],nearest(parks,p,75),19,75,14);
  at('tools',metal,{x:-137,z:1290},11,60,8);
  if (hub.weather?.kind==='lluvia') at('fog',horn,{x:1237,z:5868},94,560,26);
  if (site==='tanger') at('crafts',[[930,810,.25,.063,'triangle'],[1430,1220,.29,.034,'triangle',.31]],{x:1350,z:16020},32,195,9);
  if (h>8 && h<23) at('terrace',[[1950,1870,.26,.028],[2330,2260,.19,.021,'sine',.21]],nearest(hub.cafes,p,29),6,29,6);
  if (h>8 && h<15) at('court',[[138,72,.19,.088],[145,73,.16,.069,'sine',.33],[151,77,.14,.05,'sine',.57]],{x:-1496,z:-883},20,99,5);
  if (h<7 || h>21) {
    const lamp=nearest(hub.lampHeads,p,6);
    if (lamp?.y>0) at('hum',[[100,100,2,.009,'triangle',0,.49]],lamp,3,7,1.3);
    at('cat',[[530,920,.49,.032,'triangle',0,.23],[866,450,.71,.033,'triangle',.24]],{x:-88,z:-350},25,135,31)
  }
  if (hub.weather?.kind==='levante' && ship && !ship.gone && ship.still)
    at('rigging',[[1270,1240,.68,.038],[2210,2180,.61,.027,'sine',.24]],ship,21,145,5);
  if (hub.airGates) at('gate',[[840,830,.47,.079],[1670,1650,.36,.039]],nearest(hub.airGates,p,140),25,140,.68)
}
