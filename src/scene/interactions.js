import { hub } from '../core/hub.js';
import { on } from '../core/events.js';
import { cue } from './layers.js';

const paper=[[3700,1640,.21,.08,'noise'],[2100,3810,.25,.067,'noise',.11]];
const click=[[820,475,.082,.036,'triangle'],[1900,770,.07,.07,'noise']];
const coin=[[2300,2200,.31,.043],[3260,2430,.26,.034,'sine',.083]];
const zip=[[390,3400,.48,.13,'noise',0,.19],...click];
const sweep=[[2370,720,.6,.17,'noise',0,.17],[960,2310,.53,.105,'noise',.45,.19]];
const actions=[
  [/folleto|parabrisas/i,paper],
  [/barrer/i,sweep],
  [/fregar/i,[[640,1500,.5,.1,'noise',0,.15],[2260,2190,.24,.03,'sine',.4],[2710,2640,.22,.024,'sine',.72]]],
  [/guantera/i,zip],
  [/café/i,[[1870,1560,.35,.043],[1120,510,1.3,.118,'noise',.14,.28],[2410,2110,.2,.04,'sine',.87]]],
  [/moneda/i,[...coin,[370,890,.14,.044,'sine',.34],[2070,1130,.28,.114,'noise',.32]]],
  [/vela/i,[[3500,1800,.13,.093,'noise'],[480,210,.43,.105,'noise',.07]]],
  [/turno|taquilla/i,[[760,540,.28,.032,'triangle'],...paper]],
  [/teléfono/i,[...click,[425,425,.78,.027,'sine',.12]]],
  [/tumbar/i,[[209,122,.68,.039,'triangle'],[590,370,.66,.093,'noise']]],
  [/leer|mirar|preguntar/i,paper],
  [/verja/i,[[370,810,.89,.036,'triangle'],[1290,430,.96,.073,'noise']]],
  [/entrar en casa/i,[...click,[960,1330,.17,.027,'sine',.35]]]
];
on('interaction',label=>{
  const effect=actions.find(([pattern])=>pattern.test(label));
  if (effect) cue('use',effect[1])
});
let pending;
on('navigation',name=>{ if (!pending || name!=='menu') pending=name });
export function navigation() {
  if (!pending) return;
  const sounds={repair:[[720,450,.24,.062,'triangle'],[1250,970,.21,.055,'triangle',.17]],
    arrive:[[670,970,.34,.044]],route:[[1070,1390,.21,.029]],travel:[[430,1740,.44,.071,'noise']]};
  cue('nav',sounds[pending] || click); pending=null
}

// Standalone actions for the mission scripts. The caller supplies the source.
export const loadBox=pos=>cue('box',[[180,53,.28,.18],[720,290,.39,.18,'noise']],{pos});
export const handLeaflet=pos=>cue('leaflet',paper,{pos});
export const inflateBalloon=pos=>cue('balloon',[[450,1600,1.1,.12,'noise',0,.35],[360,720,.74,.032,'triangle',.24]],{pos});
export const tieKnot=pos=>cue('knot',[[770,1910,.23,.09,'noise'],[680,430,.18,.062,'noise',.12]],{pos});
export const sweepFloor=pos=>cue('sweep',sweep,{pos});
export const rollCan=pos=>cue('can',Array.from({length:6},(_,i)=>[980,660,.19,.054-i*.007,'triangle',i*.085+i*i*.016]),{pos});
export const openBackpack=pos=>cue('zip',zip,{pos});
on('chore',name=>({box:loadBox,balloon:inflateBalloon})[name]?.());
