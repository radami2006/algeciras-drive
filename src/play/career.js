import { hub } from '../core/hub.js';
import { T, scene } from '../scene/world.js';
import { elevation } from '../core/terrain.js';
import { showroomModel } from '../vehicle/showroom.js';
import { interior } from '../districts/interior.js';
import { police } from './police.js';
import { careerStyle } from './careerStyle.js';

const fleet=[
  ['moto','Moto deportiva',750,0xe04436,1.22],
  ['porsche','Porsche 911',2100,0xffb52c,1.35],
  ['bugatti','Bugatti Chiron',4800,0x267eee,1.58]
];
const outfits=[
  ['mar','Bahía · Verde mar',0,0x197e7b],
  ['rojo','Cazadora carmesí',85,0xb32e36],
  ['noche','Urbano negro',140,0x1f2435],
  ['oro','Edición dorada',280,0xe6a638]
];
// Routes use the existing map stops. Each stage requires a physical visit.
const jobs=[
  {name:'Taxi',pay:240,stops:[[9,'Recoge al pasajero'],[5,'Deja al pasajero']]},
  {name:'Reparto',pay:310,stops:[[8,'Recoge el pedido'],[4,'Entrega el pedido'],[11,'Devuelve la caja']]},
  {name:'Asistencia en carretera',pay:430,stops:[[22,'Recoge herramientas'],[17,'Asiste al conductor'],[22,'Devuelve el equipo']]},
  {name:'Carrera clandestina',illegal:true,pay:880,limit:210,stops:[[14,'Salida'],[3,'Punto de control'],[0,'Cruza la meta']]},
  {name:'Mensajero de la banda',illegal:true,pay:750,stops:[[7,'Recoge el maletín ficticio'],[6,'Entrega el maletín']]},
  {name:'Coches de fuga',illegal:true,pay:1150,stops:[[1,'Recoge al equipo'],[19,'Lleva al equipo al refugio'],[23,'Aparca el vehículo']]}
];
const key='algeciras.career.v1';
const state={seconds:0,job:0,vehicle:'',outfit:'mar',owned:['mar'],staff:0,level:0,
  earnings:0,arrests:0,severity:0,jail:0,team:false,stage:0,worked:false};
try {
  const saved=JSON.parse(localStorage.getItem(key));
  for(const k of Object.keys(state)) if(typeof saved?.[k]===typeof state[k] &&
    (k!=='owned'||Array.isArray(saved[k]))) state[k]=saved[k];
} catch {}
function persist() {
  try {localStorage.setItem(key,JSON.stringify(state))} catch {}
}
const mall={x:-2090.4,z:-467.3};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const atMall=()=>distance(hub.walker||hub,mall)<34;
const models=new Map();
let selected='',mission=null,tab='Trabajo',lastSaved=0,notice='',inmate=false;
const sheet=document.createElement('dialog'),style=document.createElement('style');
style.textContent=careerStyle;
document.head.append(style);
sheet.id='career';
document.body.append(sheet);
const clock=document.createElement('button');
clock.style.cssText='position:fixed;left:var(--pad);top:112px;z-index:3;height:auto;width:max-content;max-width:45vw;padding:9px 13px;background:#0b2433ed;color:#78f3d9;border:1px solid #ffffff30;border-radius:12px;font:700 14px Barlow,Arial;white-space:pre-line;text-align:left';
document.body.append(clock);
const beacon=new T.Mesh(new T.TorusGeometry(4,.16,6,40),new T.MeshBasicMaterial({color:0xffb832}));
beacon.rotation.x=Math.PI/2;
beacon.visible=false;
scene.add(beacon);
function vehicle() {return fleet.find(v=>v[0]===state.vehicle)}
function equip() {
  const v=vehicle();
  if(!v || !hub.car || selected===state.vehicle && hub.carSkin===models.get(selected)) return;
  if(!models.has(v[0])) models.set(v[0],showroomModel(T,v[0],v[3]));
  if(hub.carSkin) hub.car.remove(hub.carSkin);
  hub.carSkin=models.get(v[0]);
  hub.car.add(hub.carSkin);
  hub.car.scale.set(1,1,1);
  hub.vehicleType=hub.hover=null;
  hub.carKind=1;
  hub.carPaint.value.setHex(v[3]);
  selected=v[0];
}
function money(n) {
  const a=hub.action;
  if(a.cash+n<0) {notice='Te faltan '+(-n-a.cash)+' €';return false}
  a.wallet.cash+=n;
  a.save();persist();
  return true;
}
function item(title,description,label,run) {
  const row=document.createElement('article');
  for(const [tag,value] of [['strong',title],['small',description],['button',label]]) {
    const node=document.createElement(tag);node.textContent=value;
    if(tag==='button') node.onclick=()=>{notice='';run();persist();if(sheet.open)draw()};
    row.append(node);
  }
  sheet.querySelector('section').append(row);
}
function catalog(list) {
  for(const [id,name,price,color,boost] of list) {
    const owned=state.owned.includes(id),slot=boost?'vehicle':'outfit';
    item(name,boost?'Aceleración +'+Math.round((boost-1)*100)+' %':'Conjunto de calle',
      state[slot]===id?'En uso':owned?'Equipar':price+' €',()=>{
        if(!owned && !atMall()) {notice='Visita Puerta Europa para comprar';return}
        if(!owned && !money(-price)) return;
        if(!owned) state.owned.push(id);
        state[slot]=id;
        if(boost) equip();
        else hub.changeOutfit?.();
        notice=name+' · Equipado';
      });
    const row=sheet.querySelector('article:last-child');
    row.style.borderLeft='5px solid #'+color.toString(16).padStart(6,'0');
  }
}
function draw() {
  sheet.innerHTML='<header><h2></h2><button>Cerrar · I</button></header><nav></nav><p></p><section></section><footer>Las compras se hacen en Puerta Europa. Puedes equipar lo que ya tienes desde aquí.</footer>';
  sheet.querySelector('h2').textContent=(atMall()?'Puerta Europa':'Algeciras')+' · '+hub.action.cash+' €';
  sheet.querySelector('header button').onclick=close;
  for(const name of ['Trabajo','Encargos','Negocio','Vehículos','Ropa']) {
    const button=document.createElement('button');
    button.className=name===tab?'active':'';
    button.textContent=name;button.onclick=()=>{tab=name;notice='';draw()};
    sheet.querySelector('nav').append(button);
  }
  sheet.querySelector('p').textContent=notice || 'Contrato · '+jobs[state.job].name+'   /   Detenciones '+state.arrests+'/10';
  if(tab==='Vehículos' || tab==='Ropa') return catalog(tab==='Vehículos'?fleet:outfits);
  if(tab==='Negocio') {
    item('Club de carreras clandestinas',state.level?'Nivel '+state.level+' · '+state.staff+'/6 empleados · '+state.earnings+' € en caja':'Funda tu propia escudería clandestina',
      state.level?'Cobrar '+state.earnings+' €':'Fundar · 650 €',()=>{
        if(state.level){const n=state.earnings;state.earnings=0;money(n)}
        else if(money(-650)) state.level=1;
      });
    if(state.level) {
      item('Contratar piloto','Cada piloto genera '+state.level*110+' € al día',state.staff<6?'Contratar · 320 €':'Plantilla completa',()=>{
        if(state.staff<6 && money(-320)) state.staff++;
      });
      item('Reinvertir en el equipo','Mejora los ingresos de toda la plantilla',state.level<4?'Ampliar · '+state.level*500+' €':'Nivel máximo',()=>{
        if(state.level<4 && money(-500*state.level)) state.level++;
      });
    }
    return;
  }
  if(mission) item(mission.job.name,'En curso · '+mission.job.stops[mission.index][1],'Abandonar',()=>{mission=null;beacon.visible=false});
  jobs.forEach((job,i)=>{
    if(!!job.illegal!==(tab==='Encargos')) return;
    const change=!job.illegal && state.job!==i;
    item(job.name+' · '+job.pay+' €',job.stops.map(([id])=>hub.places[id][0]).join(' → ')+
      (job.limit?' · '+job.limit+' s':job.illegal?' · Con persecución':' · +120 € por día trabajado'),
      change?'Cambiar contrato':'Empezar',()=>{
        if(mission){notice='Termina o abandona la misión activa';return}
        if(change){state.job=i;notice='Nuevo contrato · '+job.name;return}
        mission={job,index:0,time:job.limit,settling:false};close();
      });
  });
}
function open(which='Trabajo') {
  if(sheet.open) return close();
  if(hub.mode || hub.flat || interior.position || police.stars || hub.wheel || !hub.walker && Math.abs(hub.speed)>1) {
    hub.teleportNotice('Detente en la calle y termina la persecución');return;
  }
  tab=which;notice='';
  hub.releaseMouse();hub.mode='career';hub.stopFrames();hub.keys={};
  draw();sheet.showModal();
}
function close() {sheet.close();hub.closeMenu()}
sheet.oncancel=e=>{e.preventDefault();close()};
clock.onclick=()=>open(atMall()?'Vehículos':'Trabajo');
function destination() {
  if(!mission || mission.settling) return;
  const [id,label]=mission.job.stops[mission.index], [name,x,z]=hub.places[id];
  return {x,z,name,label};
}
function complete() {
  const job=mission.job;
  if(!job.illegal) state.worked=true;
  money(job.pay);hub.teleportNotice(job.name+' · +'+job.pay+' €');
  mission=null;
}
function advance() {
  const m=mission;
  if(!m || m.settling || hub.walker || Math.abs(hub.speed)>2) return;
  if(m.index===0 && m.job.illegal) {
    state.severity+=2;
    police.alert(m.job.limit?2:1);
  }
  if(++m.index===m.job.stops.length) {
    if(police.stars) m.settling=true;
    else complete();
  }
}
const solo=[[-5,-4,'Taller'],[5,3,'Patio'],[4,-5,'Control'],[0,-7,'Salida']];
const team=[[-5,4,'Reúne al equipo'],[5,3,'Patio'],[0,-7,'Salida']];
function jailTarget(){const [x,z,name]=(state.team?team:solo)[state.stage];return {x,z,name}}
function prisonStart() {
  hub.speed=0;
  if(!hub.walker) {
    hub.walker={x:hub.x,z:hub.z,yaw:0,heading:0,pitch:0,jump:0,vj:0,stride:0,thirdPerson:true,track:hub.carPassage};
    hub.updateControls();
  }
  interior.imprison();
  inmate=true;
  state.stage=0;
}
function release(escaped) {
  interior.leave();
  state.jail=state.stage=state.arrests=state.severity=0;
  state.team=inmate=false;
  persist();
  hub.spawn(-738,-400,-.08,undefined,true);
  if(escaped) police.alert(2);
  hub.teleportNotice(escaped?'Fuga · Pierde a las patrullas':'Condena cumplida');
}
function arrest() {
  mission=null;
  state.arrests++;
  state.severity+=police.lastLevel;
  if(state.arrests>=10) {
    state.jail=Math.min(420,60+4*state.severity);
    prisonStart();
  }
  persist();
}
function choice() {
  if(inmate) {
    const t=jailTarget();
    return distance(interior.position,t)<1.9?['K · '+t.name,()=>{
      if(++state.stage===(state.team?team:solo).length) release(true);
      else if(state.team) interior.recruit();
    }]:['Fuga · '+t.name+' · '+Math.ceil(distance(interior.position,t))+' m'];
  }
  if(interior.position) return;
  const dest=destination();
  if(dest && distance(hub.walker||hub,dest)<16) return hub.walker || Math.abs(hub.speed)>2?
    ['Detén el vehículo en el destino']:['K · '+dest.label,advance];
  if(atMall() && !police.stars) return ['K · Puerta Europa · Comprar',()=>open('Vehículos')];
}
function tick(dt) {
  const day=Math.floor(state.seconds/900);
  state.seconds+=dt;
  if(Math.floor(state.seconds/900)>day) {
    if(state.worked) {state.worked=false;money(120);hub.teleportNotice('Plus de jornada · +120 €')}
    state.earnings+=110*state.level*state.staff;
    persist();
  }
  if(state.seconds-lastSaved>5) {lastSaved=state.seconds;persist()}
  if(state.jail>0 && !inmate) prisonStart();
  if(inmate) {
    state.jail=Math.max(0,state.jail-dt);
    if(!state.jail) release(false);
  }
  if(mission?.settling && !police.stars) complete();
  if(mission?.time && mission.index && !mission.settling && (mission.time-=dt)<=0){
    mission=null;hub.teleportNotice('Tiempo agotado');
  }
  const dest=destination(),p=hub.walker||hub;
  beacon.visible=!!dest;
  if(dest) beacon.position.set(dest.x,elevation(dest.x,dest.z)+.24,dest.z);
  const hour=(9+state.seconds%900/900*24)%24;
  const fmt=v=>String(Math.floor(v)).padStart(2,'0');
  const label='Día '+(1+Math.floor(state.seconds/900))+' · '+fmt(hour)+':'+fmt(hour%1*60)+' · '+hub.action.cash+' €';
  const night=Math.max(0,Math.min(1,(Math.abs(hour-12)-5)/2));
  if(!hub.flat) hub.renderer.domElement.style.filter=interior.position?'':night?'brightness('+(1-.52*night)+') saturate('+(1-.35*night)+') hue-rotate('+night*15+'deg)':'';
  let detail='I · Trabajo y garaje';
  if(dest) {
    const turn=Math.atan2(dest.x-p.x,p.z-dest.z)-(hub.walker?.yaw??hub.angle);
    const arrow='↑↗→↘↓↙←↖'[(Math.round(turn*4/Math.PI)%8+8)%8];
    detail=arrow+' '+dest.name+' · '+Math.round(distance(p,dest))+' m'+(mission.time?' · '+Math.ceil(mission.time)+' s':'');
  } else if(mission) detail='Pierde a las patrullas para cobrar';
  if(inmate) detail='Condena · '+Math.ceil(state.jail)+' s';
  clock.hidden=hub.flat || !!hub.mode || !!interior.position && !inmate;
  const value=label+'\n'+detail;
  if(clock.textContent!==value) clock.textContent=value;
  equip();
}
export const career={open,close,tick,choice,arrest,state,destination,
  cancelMission(){mission=null},
  get active(){return !!mission},get jailed(){return inmate},
  get power(){return vehicle()?.[4]||1},get color(){return outfits.find(o=>o[0]===state.outfit)?.[3]??0x197e7b},
  get ownedCar(){return !!vehicle()},
  useStreetCar(){state.vehicle=selected='';persist()},
  switchTeam(){if(!state.stage){state.team=!state.team;persist()}},
  crime(points){state.severity+=points;persist()}};
window.addEventListener('pagehide',persist);
