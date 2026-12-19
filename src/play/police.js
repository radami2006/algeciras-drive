import './reinforcements.js';
import { hub } from '../core/hub.js';
import { nearest, junctions } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { T, scene } from '../scene/world.js';
import { streetKinds, makeSkin } from '../scene/streetcars.js';
import { coverBetween, freeSpot, resolveMove } from '../core/roam.js';
import { pistol } from '../scene/sfx.js';
import { officerModel } from '../scene/officer.js';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const player=()=>hub.walker||hub;
const pool=[], patrols=[];
let stars=0, clock=0, escalation=0, escape=0, arrest=0, gunfire=0;
let covered=false,nextDamage=0,hiddenFor=0;
let lastLevel=0;
function patrolModel() {
  const group=new T.Group();
  function part(x,y,z,w,h,d,color) {
    const mat=new T.MeshBasicMaterial({color});
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  if(streetKinds[7].skin) group.add(makeSkin(streetKinds[7]));
  else {
    part(0,.66,0,1.9,.78,4.4,0xf6f7fa);
    part(0,1.28,.16,1.73,.58,2.4,0x263e50);
    part(0,.65,0,1.94,.27,4.41,0x15438b);
    for(const a of [-.9,.9]) for(const b of [-1.4,1.4]) part(a,.34,b,.27,.68,.68,0x161b22);
  }
  const lamps=[-1,1].map(s=>part(.32*s,1.8,0,.57,.17,.28,s<0?0x1166ff:0xff2542));
  scene.add(group);
  return {group,lamps};
}


// Follow the continuation closest to the driver's heading, including turns
// through short segments. Stop at a dead end rather than wrapping around.
function ahead(p, offset) {
  const road=nearest(p.x,p.z) || nearest(p.x,p.z,true);
  let {s,x,z}=road;
  const yaw=hub.walker?.yaw ?? hub.angle;
  let ux=Math.sin(yaw)*Math.sign(offset), uz=-Math.cos(yaw)*Math.sign(offset);
  let left=Math.abs(offset);
  for(let i=0;i<32 && s;i++) {
    const forward=(s.X-s.x)*ux+(s.Z-s.z)*uz>=0;
    const X=forward?s.X:s.x, Z=forward?s.Z:s.z;
    ux=(s.X-s.x)/s.d*(forward?1:-1);
    uz=(s.Z-s.z)/s.d*(forward?1:-1);
    const length=Math.hypot(X-x,Z-z);
    if(length>=left) return {x:x+ux*left,z:z+uz*left,ux,uz,s};
    x=X; z=Z; left-=length;
    const node=junctions.get(x+','+z);
    let next=null,best=-2;
    for(const l of node?.links||[]) {
      if(l===s || l.route.structure) continue;
      const sign=l.x===x && l.z===z?1:-1;
      const score=sign*((l.X-l.x)*ux+(l.Z-l.z)*uz)/l.d;
      if(score>best) {best=score; next=l}
    }
    if(!next) break;
    s=next;
  }
  return {x,z,ux,uz,s};
}

// One local shortest-path tree shared by units with the same destination.
function routes(target) {
  const todo=[], known=new Map();
  function offer(x,z,next,cost) {
    const id=x+','+z;
    if(cost>480 || known.get(id)?.cost<=cost) return;
    const node={x,z,next,cost,id};
    known.set(id,node);todo.push(node);
  }
  const s=target.s;
  for(const [x,z] of [[s.x,s.z],[s.X,s.Z]]) offer(x,z,target,Math.hypot(x-target.x,z-target.z));
  for(let i=0;i<220 && todo.length;i++) {
    todo.sort((a,b)=>b.cost-a.cost);
    const n=todo.pop();
    if(known.get(n.id)!==n) continue;
    for(const l of junctions.get(n.id)?.links||[]) {
      if(l.route.structure) continue;
      if(l.x===n.x && l.z===n.z) offer(l.X,l.Z,n,n.cost+l.d);
      else offer(l.x,l.z,n,n.cost+l.d);
    }
  }
  return c=>{
    const road=nearest(c.x,c.z);
    if(!road || road.s===s) return target;
    const r=road.s,a=known.get(r.x+','+r.z),b=known.get(r.X+','+r.Z);
    if(!a && !b) return road;
    return !b || a && distance(c,a)+a.cost<distance(c,b)+b.cost ? a : b;
  };
}

function createUnit() {
  const model=patrolModel(), agent=officerModel(T);
  const barricade=new T.Group();
  for(let i=-5;i<=5;i++) {
    const plank=new T.Mesh(new T.BoxGeometry(.52,.38,.16),
      new T.MeshBasicMaterial({color:i%2?0xff492b:0xfff8dd}));
    plank.position.set(i*.52,.83,0);
    barricade.add(plank);
  }
  for(const side of [-1,1]) {
    const cone=new T.Mesh(new T.ConeGeometry(.3,.88,7),new T.MeshBasicMaterial({color:0xff7218}));
    cone.position.set(side*2.35,.44,0);
    barricade.add(cone);
  }
  scene.add(agent.group,barricade);
  return {...model,agent,barricade};
}

function deploy(i,p) {
  const model=pool[i]??=createUnit();
  const role=i===2 || i===5?'block':i%2?'intercept':'follow';
  const offset=[-57,76,108,-96,-125,165,137][i];
  let at=ahead(p,offset);
  if(distance(p,at)<27) at=ahead(p,-offset);
  const yaw=Math.atan2(at.ux,-at.uz);
  const c={...model,x:at.x,z:at.z,role,age:0,hit:0,officer:null,
    lane:i%2?1:-1,disabled:0,target:null};
  c.agent.group.visible=false;
  c.barricade.visible=role==='block';
  c.barricade.position.set(c.x,elevation(c.x,c.z),c.z);
  c.barricade.rotation.y=-yaw;
  c.group.visible=true;
  c.group.rotation.y=-yaw+(role==='block'?Math.PI/2:offset>0?Math.PI:0);
  if(role==='block') {c.x+=at.ux*2.3;c.z+=at.uz*2.3}
  patrols[i]=c;
}

// Use the same wanted level for admin, vehicle units and foot patrols.
hub.police.onLevel=level=>{
  stars=level;
  escape=escalation=0;
  const count=[0,1,2,3,5,7,7,7][stars];
  while(patrols.length>count) {
    const c=patrols.pop();
    c.group.visible=c.agent.group.visible=c.barricade.visible=false;
  }
  if(!stars) {
    arrest=gunfire=hiddenFor=nextDamage=0;
    covered=false;
  }
  for(let i=patrols.length;i<count;i++) deploy(i,player());
  refresh=0;
};
function alert(level=1) {
  if(level>stars) hub.police.setStars(Math.min(7,level));
}
function reportShot() {
  if(!stars) alert();
  else if(gunfire<=0 && stars<5) alert(stars+1);
  if(gunfire<=0) gunfire=2.5;
  escape=0;
}
function dismount(c) {
  const spot=freeSpot(c.x+1.65*Math.cos(c.group.rotation.y),c.z-1.65*Math.sin(c.group.rotation.y),0,true);
  if(!spot) return;
  c.officer={x:spot.x,z:spot.z,y:elevation(spot.x,spot.z),hp:2,armor:2,phase:0,down:0,unit:c,
    sight:0,shot:0,flash:0};
  c.agent.aim(false,false);
  c.agent.group.visible=true;
  c.agent.group.rotation.set(0,0,0);
}
function damage(n,amount) {
  if(!n?.hp) return;
  const absorbed=Math.min(n.armor,amount);
  n.armor-=absorbed;
  n.hp=Math.max(0,n.hp-amount+absorbed);
  if(!n.hp) {
    n.unit.disabled=8;
    hub.action?.career.crime(5);
    arrest=0;
    hub.police.crime('cop');
  }
}
// Cars that move are not in the static obstacle grid. Intersect the ray
// with their oriented horizontal bounds and check the height at entry.
function carCover(from,to,x,z,yaw) {
  const u=Math.cos(yaw),v=Math.sin(yaw);
  const a=from.x-x,b=from.z-z,dx=to.x-from.x,dz=to.z-from.z;
  let start=0,end=1;
  for(const [offset,delta,half] of [[a*u+b*v,dx*u+dz*v,1],[b*u-a*v,dz*u-dx*v,2.2]]) {
    if(Math.abs(delta)<1e-6) {
      if(Math.abs(offset)>half) return false;
      continue;
    }
    const near=(-half-offset)/delta,far=(half-offset)/delta;
    start=Math.max(start,Math.min(near,far));
    end=Math.min(end,Math.max(near,far));
    if(start>end) return false;
  }
  return Math.min(from.y+(to.y-from.y)*start,from.y+(to.y-from.y)*end)<elevation(x,z)+1.4;
}
function obscured(n,p) {
  const from={x:n.x,y:n.y+1.4,z:n.z};
  const to={x:p.x,y:(p.y??elevation(p.x,p.z))+(p.crouched ? .73 : 1.55),z:p.z};
  if(coverBetween(from,to) || carCover(from,to,hub.x,hub.z,hub.angle)) return true;
  for(const c of patrols) if(carCover(from,to,c.x,c.z,-c.group.rotation.y)) return true;
  for(const c of hub.trafficCars||[]) if(carCover(from,to,c.x,c.z,c.a)) return true;
  return false;
}
function targetAt(x,y,z) {
  for(const c of patrols) {
    const n=c.officer;
    if(n?.hp && y>=n.y && y<=n.y+1.84 && Math.hypot(n.x-x,n.z-z)<.48) return n;
  }
}
function walk(c,p,dt) {
  const n=c.officer, group=c.agent.group;
  if(!n.hp) {
    c.agent.aim(false,false);
    n.down=Math.min(1,n.down+dt*3);
    group.rotation.x=-n.down*Math.PI/2;
    group.position.y=n.y+.18*n.down;
    group.visible=c.disabled>3;
    return Infinity;
  }
  const d=distance(n,p);
  if(!hub.walker && d<2 && Math.abs(hub.speed)>7 && !hub.airborne) {
    damage(n,2); return Infinity;
  }
  const yaw=Math.atan2(p.x-n.x,n.z-p.z);
  n.blocked=!!hub.walker && d<40 && obscured(n,p);
  const aim=hub.walker && stars>=2 && d<27 && d>2 && !n.blocked;
  n.sight=aim?n.sight+dt:0;
  n.shot=Math.max(0,n.shot-dt);
  n.flash=Math.max(0,n.flash-dt);
  if(aim && n.sight>.95 && !n.shot) {
    n.shot=2.2-stars*.18;
    n.flash=.11;
    pistol();
    if(clock>=nextDamage) {
      if(!hub.police.god) hub.police.hp=Math.max(0,hub.police.hp-10-stars);
      nextDamage=clock+.65;
    }
  }
  const step=Math.min(Math.max(0,d-1.1),(aim?1.05:4.1+stars*.46)*dt);
  if(step>.001) {
    for(const turn of [0,.82*c.lane,-.82*c.lane,1.52*c.lane]) {
      const spot=resolveMove(n.x+step*Math.sin(yaw+turn),n.z-step*Math.cos(yaw+turn),0,false,true);
      if(!spot || distance(n,spot)<step*.45) continue;
      if(hub.walker && !hub.outsideCoupe(spot.x,spot.z)) continue;
      n.x=spot.x;n.z=spot.z;
      n.phase+=step*3.4;
      break;
    }
  }
  n.y=elevation(n.x,n.z);
  c.agent.stride(step>.001?n.phase:0);
  c.agent.aim(!!aim,n.flash>0);
  group.position.set(n.x,n.y,n.z);
  group.rotation.y=-yaw;
  return distance(n,p);
}

// Limit work even if a waypoint coincides with the player. A residual
// smaller than the coordinate precision used to stall the entire frame.
function steer(c,p,dt) {
  for(let k=0;k<4 && c.target?.next && distance(c,c.target)<1.5;k++) c.target=c.target.next;
  if(!c.target || c.disabled>0 || c.hit>0) return;
  const dx=c.target.x-c.x,dz=c.target.z-c.z, d=Math.hypot(dx,dz);
  if(d<.05) return;
  const stop=hub.walker?6:3.65;
  const move=Math.min(dt*(16+stars*2.8+(c.role==='intercept'?3:0)),d, distance(c,p)-stop);
  if(!(move>.001)) return;
  c.x+=dx*move/d; c.z+=dz*move/d;
  c.group.rotation.y=-Math.atan2(dx,-dz);
}

// Called from the fixed-rate driving substeps, before accepting a move.
// An impact slows the car once and knocks the unit out of pursuit briefly.
function contact(x,z) {
  if(!stars || hub.airborne || hub.carPassage) return;
  for(const c of patrols) {
    if(c.hit>0 || c.disabled>0) continue;
    const b=c.barricade;
    const dx=x-b.position.x,dz=z-b.position.z;
    const u=Math.cos(b.rotation.y),v=Math.sin(b.rotation.y);
    const blocked=b.visible && Math.abs(dx*u-dz*v)<3.65 && Math.abs(dx*v+dz*u)<1.6;
    if(!blocked && Math.hypot(x-c.x,z-c.z)>3.35) continue;
    hub.speed*=blocked ? .18 : .48;
    c.hit=1.4;
    if(blocked) {
      b.visible=false;
      c.role='follow';
      hub.teleportNotice('Control roto · Velocidad reducida');
    }
    break;
  }
}

let refresh=0;
function update(dt,p) {
  clock+=dt; gunfire=Math.max(0,gunfire-dt);
  if(!stars) return;
  escalation+=dt;
  if(escalation>27 && stars<5 && !escape) alert(stars+1);
  refresh-=dt;
  if(refresh<=0) {
    const route=routes(ahead(p,0));
    const intercept=stars>=2 && !hub.walker && Math.abs(hub.speed)>5 ?
      routes(ahead(p,Math.sign(hub.speed)*Math.min(65,Math.abs(hub.speed)*1.8))):route;
    for(const c of patrols)
      c.target=(c.role==='intercept' && distance(c,p)>18?intercept:route)(c);
    refresh=.65;
  }
  let nearest=Infinity, caught=false, blocked=0, exposed=0;
  for(let i=0;i<patrols.length;i++) {
    const c=patrols[i];
    c.age+=dt;
    c.hit=Math.max(0,c.hit-dt);
    c.disabled=Math.max(0,c.disabled-dt);
    if((c.officer && !c.officer.hp && !c.disabled) ||
       ((c.officer || c.role==='block') && distance(c,p)>145 && c.age>12 && !escape)) {
      deploy(i,p);refresh=0;continue;
    }
    if(!c.officer && c.role!=='block') steer(c,p,dt);
    const d=distance(c,p);
    const endOfRoad=c.target && !c.target.next && distance(c,c.target)<2;
    if(!c.officer && (hub.walker || Math.abs(hub.speed)<2) &&
       (d<18 || endOfRoad && d<85) && c.age>.8) dismount(c);
    if(c.officer) {
      const gap=walk(c,p,dt);
      nearest=Math.min(nearest,gap);
      if(gap<40) {
        if(c.officer.blocked) blocked++;
        else exposed++;
      }
      if(!c.officer.blocked && gap<(hub.walker?1.95:3.1) && (hub.walker || Math.abs(hub.speed)<2) && !hub.airborne) caught=true;
      if(!hub.walker && c.officer.hp && gap>30) {
        c.agent.group.visible=false;
        c.officer=null;
        refresh=0;
      }
    } else nearest=Math.min(nearest,d);
    c.group.position.set(c.x,elevation(c.x,c.z)+.05,c.z);
    c.lamps.forEach((lamp,j)=>lamp.visible=(Math.floor(clock*7)+j)%2===0);
  }
  covered=blocked>0 && !exposed;
  hiddenFor=covered && hub.walker?.crouched?hiddenFor+dt:0;
  arrest=hub.police.hp===0?3:caught?arrest+dt:0;
  escape=nearest>90 && !hub.police.seen?escape+dt:0;
  if(arrest>=3 || escape>=7+stars || hiddenFor>=9+stars) {
    const result=arrest>=3?'arrest':'escape';
    lastLevel=stars;
    hub.police.clear();
    hub.police.hp=100;
    return result;
  }
  return arrest?'Detención en '+Math.ceil(3-arrest)+' s':hiddenFor?'Oculto · '+Math.ceil(9+stars-hiddenFor)+' s':escape?'Escapa en '+Math.ceil(7+stars-escape)+' s':
    Math.round(nearest)+' m · '+patrols.length+' patrullas'+(patrols.some(c=>c.barricade.visible)?' · Control':'');
}
export const police={patrols,reportShot,alert,update,contact,targetAt,damage,obscured,
  get lastLevel(){return lastLevel},
  get health(){return hub.police.hp},get covered(){return covered},get stars(){return stars}};
