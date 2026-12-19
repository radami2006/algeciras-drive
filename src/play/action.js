import './admin.js';
import { hub } from '../core/hub.js';
import { workshop } from '../districts/workshop.js';
import { career } from './career.js';
import { police } from './police.js';
import { home, shops } from '../districts/nucleo.js';
import { interior } from '../districts/interior.js';

const prompt=document.createElement('button'), status=document.createElement('div');
for(const el of [prompt,status]) {
  el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:5;background:#0b2433ed;color:white;border:1px solid #ffffff44;padding:9px 16px;border-radius:12px;font:700 15px Barlow,sans-serif;text-align:center;max-width:70vw';
  el.hidden=true;
  document.body.append(el);
}
prompt.style.bottom='17%';
prompt.style.width='max-content';
prompt.style.height='auto';
status.style.top='12%';
status.style.pointerEvents='none';
const wallet={cash:0,motor:0,brakes:0};
const storageKey='algeciras.wallet.v1';
try {
  const saved=JSON.parse(localStorage.getItem(storageKey));
  for(const key of Object.keys(wallet)) {
    const value=saved?.[key];
    if(Number.isSafeInteger(value) && value>=0 && (key==='cash' || value<=3)) wallet[key]=value;
  }
} catch {}
function save() {
  try {localStorage.setItem(storageKey,JSON.stringify(wallet))} catch {}
}
let till=null,elapsed=0,loot=0,conversation=0,clock=0;
const motor={perk:'motor',item:'Motor',price:220};
const brakes={perk:'brakes',item:'Frenos',price:180};
function serviceReady() {
  return !hub.walker && !hub.airborne && !police.stars && Math.abs(hub.speed)<.5 && workshop(hub)==='bay';
}
function serviceLabel(key,s) {
  const level=wallet[s.perk];
  return key+' · '+s.item+' '+level+'/3 · '+(level===3?'Máximo':s.price+' €');
}
const {patrols}=police;
const player=()=>hub.walker||hub;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const text=(el,value)=>{
  el.hidden=!value;
  if(el.textContent!==value) el.textContent=value;
};
const alternate=document.createElement('button');
alternate.style.cssText=prompt.style.cssText;
alternate.style.bottom='calc(17% + 50px)';
alternate.style.background='#842f39';
alternate.textContent='L · Atracar';
alternate.hidden=true;
document.body.append(alternate);
function buy(s) {
  if(wallet[s.perk]>=3) return;
  if(wallet.cash<s.price) return hub.teleportNotice('Faltan '+(s.price-wallet.cash)+' €');
  wallet.cash-=s.price;
  wallet[s.perk]++;
  save();
  hub.teleportNotice(s.item+' · Nivel '+wallet[s.perk]+' instalado');
}
function secondary() {
  if(hub.mode || hub.flat || hub.wheel) return;
  if(career.jailed) career.switchTeam();
  else if(serviceReady()) buy(brakes);
  else if(interior.counter) {
    till=till?null:interior.shop;
    elapsed=conversation=0;
  }
  hub.invalidate();
}
alternate.onclick=secondary;
function collect() {
  career.crime(2);
  loot=till.reward;
  till.cooldown=90;
  interior.leave();
  police.alert(1);
  hub.teleportNotice(till.name+' · +'+loot+' € · ¡Huye!');
  till=null;
}
function dialogue() {
  const candy=interior.shop.candy;
  if(!till) return conversation>0 ?
    (candy?'Hoy tenemos regaliz y nubes. ¿Qué te pongo?':'La prensa de hoy está junto a la entrada. ¿Algo más?'):
    (candy?'¡Buenas! ¿Te preparo una bolsa?':'Buenos días. ¿En qué te ayudo?');
  if(elapsed<1.6) return candy?'¡Espera! Por favor, tranquilo…':'¡Eh! No hagas nada. Tranquilo.';
  if(elapsed<4.2) return candy?'Ya abro la caja. Dame un segundo…':'Estoy sacando el dinero. Un momento…';
  return candy?'Toma la bolsa. Déjame en paz.':'Ahí lo tienes. Es todo lo que hay.';
}
function choice() {
  const task=career.choice();
  if(task) return task;
  if(till) return elapsed>=4.2?['K · Recoger '+till.reward+' €',collect]:[];
  if(interior.position) {
    const s=interior.shop;
    if(interior.exit) return ['K · Salir',interior.leave];
    if(interior.counter) return ['K · Hablar',()=>{conversation=3.5}];
    return s?['Acércate al mostrador']:[];
  }
  const garage=workshop(player());
  if(garage) {
    if(police.stars) return ['Pierde a la policía para usar el taller'];
    if(hub.walker) return ['Algerueda · Entra con tu coche'];
    if(garage!=='bay') return ['Algerueda · Aparca entre las columnas rojas'];
    if(!serviceReady()) return ['Detén el coche para instalar mejoras'];
    return [serviceLabel('K',motor),()=>buy(motor)];
  }
  const p=player(),[a,b]=home.local(p);
  if(hub.walker && Math.abs(a)<2.6 && b>0 && b<2.8)
    return police.stars?['Pierde a la policía para entrar']:['K · Entrar en casa',()=>interior.enter()];
  if(Math.abs(a)<5 && b>0 && b<13)
    return home.busy?['Verja en movimiento…']:['K · '+(home.open?'Cerrar':'Abrir')+' verja',home.toggle];
  const s=shops.find(s=>distance(p,s)<14);
  if(!s) return [];
  const front=(p.x-s.x)*Math.sin(s.yaw)-(p.z-s.z)*Math.cos(s.yaw);
  if(hub.walker && front>.45 && distance(p,s)<4.4) {
    if(police.stars) return ['Pierde a la policía para entrar'];
    if(s.cooldown>0) return [s.name+' · Cerrado '+Math.ceil(s.cooldown)+' s'];
    return ['K · Entrar en '+s.name,()=>{ conversation=0; hub.walker.crouched=false; interior.enter(s) }];
  }
  return [s.name+(hub.walker?' · Acércate a la puerta':' · F para bajar')];
}
function interact() {
  if(hub.mode || hub.flat || hub.wheel) return;
  choice()[1]?.();
  hub.invalidate();
}
prompt.onclick=interact;
function tick(dt,realDt=dt) {
  if(hub.flat) { prompt.hidden=status.hidden=alternate.hidden=true;return false }
  career.tick(realDt);
  home.update(dt);
  for(const s of shops) s.cooldown=Math.max(0,s.cooldown-dt);
  clock+=dt;
  conversation=Math.max(0,conversation-dt);
  if(till && !interior.counter) {
    till=null;
    hub.teleportNotice('Atraco cancelado');
  }
  if(till) elapsed+=dt;
  if(interior.shop) {
    const state=!till?'idle':elapsed<1.6?'startled':elapsed<4.2?'register':'handover';
    interior.shop.room.animate(state,clock,elapsed);
  }
  const active=hub.police.tick(dt);
  const result=police.update(dt,player());
  if(result==='arrest' || result==='escape') {
    if(result==='escape') { wallet.cash+=loot;save() }
    else career.arrest();
    hub.teleportNotice(result==='arrest'?'Detenido · Botín confiscado':'Has escapado · +'+loot+' €');
    loot=0;
  }
  const floor=interior.position;
  const balance='Saldo '+wallet.cash+' €';
  const wanted=result+(loot?' · Botín '+loot+' €':'');
  const stance=hub.walker?.crouched?'Agachado':'H · Agacharse';
  const combat=police.stars && hub.walker?' · Vida '+police.health+' · '+(police.covered?'A cubierto':stance):'';
  text(status,career.jailed?(career.state.team?'Fuga en equipo':'Fuga en solitario'):police.stars?wanted+combat:interior.counter?'«'+dialogue()+'»':
    interior.shop?interior.shop.name+' · '+balance:
    floor?(floor.y>1.6?'Planta alta · Escalera al fondo':'Planta baja · Escalera a la derecha'):
    hub.walker?.crouched?'Agachado · H para levantarte':'');
  text(prompt,choice()[0]||'');
  alternate.style.background=serviceReady()?'#135350':'#842f39';
  text(alternate,career.jailed && !career.state.stage?'L · Cambiar plan':serviceReady()?serviceLabel('L',brakes):interior.counter?(till?'L · Cancelar atraco':'L · Atracar'):'');
  return !!(active || career.jailed || interior.shop || police.stars || home.busy);
}
hub.police.onEnd=result=>{
  if(result==='dead') {loot=0;career.cancelMission()}
};
hub.action={reportShot:police.reportShot,interact,secondary,tick,interior,home,shops,patrols,police,wallet,career,save,get cash(){return wallet.cash},
  get locked(){return !!(career.active || till || police.stars || interior.position)}};
