import { hub } from '../core/hub.js';
import { home, shops } from '../districts/nucleo.js';
import { interior, roomPrompt, tickRooms } from './rooms.js';
import * as police from './police.js';
import './admin.js';
import './story.js';
import { nearShop, openShop } from './gunshops.js';
import * as gunmen from './gunmen.js';

const prompt=document.createElement('button'), status=document.createElement('div');
for(const el of [prompt,status]) {
  el.className='notice';
  el.hidden=true;
  document.body.append(el);
}
prompt.id='prompt';
status.id='status';
let till=null, elapsed=0, cash=0, loot=0;
const patrols=police.units;
const player=()=>hub.walker||hub;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const text=(el,value)=>{
  el.hidden=!value;
  if(el.textContent!==value) el.textContent=value;
};

// The police chase lives in play/police.js. A robbery brings at least two
// stars; escaping keeps the loot, arrest or death loses it.
hub.police.onEnd=result=>{
  if(result==='escape' && loot) { cash+=loot; hub.teleportNotice('Has escapado · +'+loot+' €') }
  loot=0;
  hub.emit?.('chase',result);
};

function shopNear(p) {
  return shops.find(s=>p.x>s.x+1 && distance(p,s)<4.4);
}
function choice() {
  if(hub.story?.prompt) return hub.story.prompt;
  if(interior.room) return roomPrompt();
  if(interior.position) return interior.exit?['Salir de casa',interior.leave]:[];
  const p=player(),[a,b]=home.local(p);
  if(hub.walker && Math.abs(a)<2.6 && b>0 && b<2.8)
    return hub.police.stars?['Pierde a la policía para entrar']:['Entrar en casa',interior.enter];
  if(Math.abs(a)<5 && b>0 && b<13)
    return home.busy?['Verja en movimiento…']:[(home.open?'Cerrar':'Abrir')+' verja',home.toggle];
  const room=roomPrompt(p);
  if(room) return room;
  const stash=gunmen.prompt(p);
  if(stash) return stash;
  const arms=hub.walker && nearShop(p);
  if(arms) return police.units.length && hub.police.stars ? [arms.name+' · Cerrado mientras te busquen'] : ['Entrar en '+arms.name,()=>openShop(arms)];
  const s=shopNear(p);
  if(till) return ['Cancelar atraco',()=>{till=null}];
  if(s && hub.walker) {
    if(s.cooldown>0) return [s.name+' · Cerrado '+Math.ceil(s.cooldown)+' s'];
    return ['Atracar '+s.name,()=>{ till=s; elapsed=0 }];
  }
  const nearby=shops.find(s=>distance(p,s)<13);
  return nearby?[nearby.name+(hub.walker?' · Acércate al mostrador':' · Baja del coche')]:[];
}
function interact() {
  if(hub.mode || hub.wheel) return;
  choice()[1]?.();
  hub.invalidate();
}
prompt.onclick=interact;
function tick(dt) {
  home.update(dt);
  for(const s of shops) s.cooldown=Math.max(0,s.cooldown-dt);
  const p=player();
  if(till) {
    if(!hub.walker || shopNear(p)!==till) {
      till=null;
      hub.teleportNotice('Atraco cancelado');
    } else if((elapsed+=dt)>=3) {
      loot+=till.reward;
      till.cooldown=90;
      police.robbery();
      hub.teleportNotice(till.name+' · +'+till.reward+' € · ¡Huye!');
      till=null;
    }
  }
  const armed=gunmen.tick(dt), active=police.tick(dt) || armed, telling=hub.story.tick(dt);
  const wanted=police.status() && police.status()+(loot?' · Botín '+loot+' €':'');
  const inside=tickRooms(dt), floor=!interior.room && interior.position;
  text(status,till?'Atraco · '+Math.floor(elapsed/3*100)+' % · Quédate junto al mostrador':
    wanted || (floor?(floor.y>1.6?'Planta alta · Escalera al fondo':'Planta baja · Escalera a la derecha'):''));
  text(prompt,choice()[0]||'');
  return !!(till || active || telling || inside || home.busy);
}
hub.action={interact,tick,interior,home,shops,patrols,get cash(){return cash}, set cash(v){cash=v},
  get locked(){return !!(till || hub.police.stars || interior.position)}};
