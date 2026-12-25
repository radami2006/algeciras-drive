import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { cue } from './layers.js';

const priority={priority:true};
const cash=[[1860,1640,.33,.041],[2720,2340,.25,.037,'sine',.083],[1240,1210,.42,.043,'triangle',.14]];
on('loot',()=>cue('coins',cash));
on('chase',result=>{
  if (result==='arrest') cue('cuffs',[[3700,1800,.13,.14,'noise'],[1800,950,.2,.08,'triangle',.21],[130,42,.49,.21,'sine',.64]],priority);
  if (result==='escape') cue('escape',[[370,660,.38,.052],[880,880,.55,.033,'triangle',.14]],priority);
  if (result==='dead') cue('death',[[113,27,2,.19],[890,100,1.9,.13,'noise']],priority)
});
on('hitSound',vest=>{
  if (!hub.walker) cue('chassis',[[610,140,.18,.12,'triangle'],[3100,870,.18,.22,'noise']],priority);
  else if (vest) cue('vest',[[610,410,.13,.083,'triangle'],[1600,450,.21,.23,'noise']],priority);
  else cue('flesh',[[175,53,.28,.16],[890,270,.18,.29,'noise']],priority)
});
on('cannon',pos=>cue('cannon',[[174,33,.82,.39],[1850,210,.67,.55,'noise']],{pos,near:31,far:340,priority:true}));
let stars=0, angle=0;
export function danger() {
  const police=hub.police;
  if (!police) return;
  if (police.stars>stars) cue('wanted',[[485,830,.24,.046,'triangle'],[690,1040,.22,.036,'triangle',.12]],priority);
  stars=police.stars;
  if (police.call?.t>2.6) cue('witness',[[770,770,.27,.046],[910,910,.27,.039,'sine',.12]],{pos:police.call.n,rest:1.75});
  if (hub.action?.robbing) {
    cue('alarm',[[1150,660,.45,.043,'triangle'],[850,1290,.34,.033,'triangle',.34]],{rest:.72});
    cue('drawer',cash,{rest:1.36,gain:.62})
  }
  for (const u of police.units) if (!u.dead && u.turret) {
    const yaw=u.turret.rotation.y;
    if (Math.abs(yaw-angle)>.04) cue('servo',[[230,410,.41,.035,'sawtooth'],[920,510,.42,.079,'noise']],{pos:u,rest:.39});
    angle=yaw; break
  }
}
