import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { elevation } from '../core/terrain.js';
import { cue } from './layers.js';

on('gearMove',()=>cue('landingGear',[[380,730,.75,.041,'triangle'],[170,80,.24,.14,'sine',.48],[730,270,.42,.12,'noise',.41]],{rest:3}));
on('dropBomb',()=>cue('payload',[[1800,410,.13,.14,'noise'],[810,1810,.73,.027,'sine',.06]],{rest:.24}));
on('readyBomb',()=>cue('ready',[[760,760,.17,.034],[980,980,.18,.033,'sine',.115]]));
on('lock',()=>cue('lock',[[1440,1440,.18,.061],[1440,1440,.17,.044,'sine',.13]],{priority:true}));
on('thunder',()=>{
  const wait=1.6+Math.random()*2.9;
  cue('thunder',[[175,49,3.8,.34,'noise',wait,.24],[65,29,2.4,.079,'triangle',wait+.26,.12],[240,60,2.9,.26,'noise',wait+.72,.5]],{rest:7})
});
let craft, grounded, scope, burn=false;
export function flightAndWeather(room) {
  const c=hub.craft, w=hub.walker, weather=hub.weather?.kind, v=Math.abs(hub.speed);
  const p=w || hub, above=(w?.y ?? c?.y ?? hub.cy ?? 0)-elevation(p.x,p.z);
  if (scope!==hub.scoped && hub.scoped) cue('scope',[[3700,1800,.13,.062,'noise'],[770,1150,.14,.026]]);
  scope=hub.scoped;
  if (weather==='lluvia') {
    const roof=room.position || hub.acoustics.place==='tunel', cabin=!w && !c;
    if (roof || cabin) cue('rain',Array.from({length:6},()=>[410+Math.random()*1500,270,.063,.052,'noise',Math.random()*.42]),{gain:roof ? .38 : hub.view===2 ? 1 : .55,rest:.46})
  }
  if (room.position) return;
  if (weather==='levante') {
    if (hub.acoustics.place==='calle') cue('whistle',[[580,820,2,.014,'sine',0,.49]],{rest:7});
    cue('leaves',[[3400,780,1.8,.056,'noise',0,.46],[670,450,.24,.047,'noise',.72]],{rest:4+Math.random()*6})
  }
  if (above>12 || w?.vj< -6) cue('gust',[[450,1240,1.4,.18,'noise',0,.26]],{rest:.76,gain:Math.min(1,above/130+Math.abs(w?.vj || 0)/21+v/125)});
  if (craft!==c && (craft || c)) cue('start',[[c ? 60 : 165,c ? 195 : 45,1.37,.091,'triangle',0,.24],[460,110,1.23,.11,'noise']]);
  if (c?.kind.boat) {
    if (v>1) cue('bow',[[570,190,.63,.24,'noise'],[2420,850,.96,.083,'noise',.04]],{gain:Math.min(1,v/12),rest:.41+Math.random()*.64});
    if (c.kind.sail) cue('canvas',[[570,240,.29,.12,'noise'],[1200,680,.38,.083,'noise',.22],[1770,1530,.53,.024,'triangle',.44]],{rest:3+Math.random()*5})
  } else if (c) {
    if (c===craft && c.grounded && !grounded) cue('touch',[[165,45,.28,.19],[2210,670,.51,.21,'noise']]);
    if (hub.keys[' '] && v>7) cue('aero',[[c.grounded ? 2100 : 680,480,.59,.19,'noise']],{rest:.4});
    if (c.burn>.15 && !burn) cue('reheat',[[136,51,.71,.12],[840,240,.84,.27,'noise']]);
    if (!c.grounded && (c.v<c.kind.stall*.85 && above>19 || c.vy< -6 && above<31)) cue('warning',[[628,628,.34,.044,'triangle'],[503,503,.26,.039,'triangle',.2]],{rest:1.55,priority:true})
  }
  craft=c; grounded=c?.grounded; burn=c?.burn>.15
}
