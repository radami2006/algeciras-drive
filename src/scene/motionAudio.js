import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { cue } from './layers.js';

const splash=[[285,80,.54,.24,'noise'],[2100,450,.94,.17,'noise',.044],[230,720,.16,.054,'sine',.22]];
const bubbles=[[190,610,.16,.064],[315,850,.12,.038,'sine',.057],[287,680,.19,.042,'sine',.29]];
const cloth=[[1400,540,.35,.086,'noise'],[240,75,.16,.081,'triangle',.14]];
on('swim',e=>cue('water',e.state==='dive' ? bubbles : splash,{gain:e.state==='enter' ? .74+Math.min(1.3,(e.speed || 0)/9) : .65}));
on('sinkCar',()=>cue('sink',splash.concat([[135,36,1.3,.22],[465,130,2.4,.28,'noise',.32],...bubbles]),{priority:true}));
on('shipwreck',pos=>cue('hull',[[165,47,3,.18,'triangle',0,.42],[620,175,2,.26,'noise'],[1130,360,3,.18,'noise',.71],...bubbles],{pos,near:48,far:420,rest:2.9}));
on('ears',()=>cue('ears',[[3370,2950,2.4,.021,'sine',.09,.15]],{rest:4,priority:true}));
on('climb',()=>cue('climb',cloth));
on('exit',e=>{ if (e.speed>3) cue('bail',[[1240,185,.65,.16,'noise'],[102,35,.28,.18,'sine',.21]]) });
on('steal',e=>{
  cue('steal',e.occupied ? [...cloth,[520,260,.44,.18,'noise',.26]] : [[3400,2100,.32,.18,'noise'],[2810,2240,.24,.051],[4530,2750,.33,.041,'sine',.12]]);
  if (!e.occupied && Math.random()<.38) cue('alarmCar',Array.from({length:5},(_,i)=>[810,1440,.41,.054,'triangle',.4+i*.49]))
});
let under=false, roll, hang, wheel, room;
export function motion(ctx) {
  const p=hub.walker, deep=p?.water!=null && p.y<p.water-1.7;
  if (under && !deep) cue('surface',[[700,2900,.41,.13,'noise'],[360,590,.15,.058]]);
  if (deep) {
    cue('bubble',bubbles,{rest:1.55+Math.random()});
    if (p.breath<.24) cue('air',[[690,920,.22,.07]],{priority:true,rest:.85})
  }
  if (p?.roll && !roll) cue('roll',[[176,50,.34,.14],...cloth,[610,280,.43,.14,'noise',.24]]);
  if (p?.hang && !hang) cue('grip',[[870,390,.17,.19,'noise'],[230,143,.17,.061]]);
  if (!!hub.wheel!==wheel && wheel!==undefined) cue('wheel',[[470,hub.wheel ? 820 : 280,.086,.029]]);
  const id=hub.action?.interior.position ? hub.action.interior.room?.id || 'casa' : '';
  if (room!==undefined && room!==id) {
    const wood=['lapalma','ayuntamiento','casa'].includes(id || room), steel=(id || room).startsWith('gunshop');
    cue('roomDoor',[[wood ? 340 : steel ? 970 : 2350,wood ? 213 : steel ? 680 : 3130,.38,.034,'triangle'],[1700,420,.58,.083,'noise'],[155,57,.22,.09,'sine',.37]])
  }
  room=id; wheel=!!hub.wheel; roll=p?.roll; hang=p?.hang; under=deep;
  const hp=hub.police?.hp ?? 100;
  const cutoff=deep ? 570 : hp<24 ? 3400 : 21000;
  if (hub.muffle && hub.muffle.target!==cutoff) {
    hub.muffle.target=cutoff; hub.muffle.frequency.setTargetAtTime(cutoff,ctx.currentTime,.13)
  }
  if (hp>0 && hp<24) cue('pulse',[[89,40,.23,.124],[78,36,.26,.092,'sine',.16]],{rest:.66+hp*.014,priority:true});
  if (!deep && hp>0 && (hp<24 || p?.stamina<.23)) cue('gasp',[[460,1070,.6,.116,'noise',0,.14],[980,360,.74,.116,'noise',.42,.12]],{rest:1.23})
}
