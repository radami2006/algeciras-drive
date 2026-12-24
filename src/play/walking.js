import { hub, register } from '../core/hub.js';
import { $, PI, abs, atan2, cos, hypot, max, min, nearest, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { seaBed } from '../core/ocean.js';
import { floorAt, freeSpot, insideSolid, overWater, resolveMove, walkTop } from '../core/roam.js';
import { carPassage, deckHeight, roadName, trackClearance } from '../core/roadworks.js';
import { GRAVITY, HANG, JUMP, STEP, buried, climbAhead, deepSea, faceAhead, fits, groundTop, movingCars, standOn, stride, waterAt } from './movement.js';
register({ get walker() { return walker }, set walker(v) { walker = v }, get boardingRange() { return boardingRange }, get outsideCoupe() { return outsideCoupe }, set outsideCoupe(v) { outsideCoupe = v }, get accessibleFromCar() { return accessibleFromCar }, set accessibleFromCar(v) { accessibleFromCar = v }, get exitSpot() { return exitSpot }, set exitSpot(v) { exitSpot = v }, get toggleVehicle() { return toggleVehicle }, set toggleVehicle(v) { toggleVehicle = v }, get walkStep() { return walkStep }, set walkStep(v) { walkStep = v }, get walkCamera() { return walkCamera }, set walkCamera(v) { walkCamera = v } });

// x, z, angle and the driving camera belong to the coupe, even when its
// driver is on the other side of town.
//
// What other modules read from the walker: act, actT, speed and stamina (see
// docs/LEVANTE.md), x, z, y (feet), yaw (camera), heading (body), air, and in
// the water: water (surface height, otherwise null) and breath (0..1).
let walker = null;
const boardingRange = 4.6, streetRange = 3.4;
// Metres per second on foot and in the water.
const CROUCH=1.25, WALK=2.3, RUN=5, SPRINT=7.4, AIM=1.9;
const SWIM=1.6, CRAWL=2.9, FLOAT=1.35;
const COYOTE=.11, BUFFER=.16, DOUBLE_TAP=340;
const wrap=a=>atan2(sin(a),cos(a));
const ease=t=>t*t*(3-2*t);
const toward=(a,b,step)=>a+max(-step,min(step,b-a));
const axis=(...on)=>Number(on.some(k=>!!hub.keys[k]));

function outsideCoupe(X,Z) {
  const u = (X-hub.x)*cos(hub.angle)+(Z-hub.z)*sin(hub.angle);
  const v = (Z-hub.z)*cos(hub.angle)-(X-hub.x)*sin(hub.angle);
  return max(0,abs(u)-1)**2 + max(0,abs(v)-2.23)**2 > .32**2
}
const carInWater=()=>!carPassage && overWater(hub.x,hub.z);

function accessibleFromCar(X,Z) {
  const d = hypot(X-hub.x,Z-hub.z);
  if (d > boardingRange) return false;
  if (carInWater()) return waterAt(X,Z)!==null || !buried(X,Z,elevation(X,Z));
  // Don't step through a wall when parked next to one.
  for (let t=d; t>1; t-=.24)
    if (!resolveMove(hub.x+(X-hub.x)*t/d,hub.z+(Z-hub.z)*t/d,0,true,true,carPassage)) return false;
  if (walker && walker.track!==carPassage &&
      abs(deckHeight(X,Z,walker.track)-deckHeight(hub.x,hub.z,carPassage))>2) return false;
  return true
}

function exitSpot() {
  const u=cos(hub.angle), v=sin(hub.angle), here=deckHeight(hub.x,hub.z,carPassage);
  const ok=(X,Z)=>accessibleFromCar(X,Z) && abs(deckHeight(X,Z,carPassage)-here)<2.2 && outsideCoupe(X,Z);
  // Try the driver's side, then the passenger side and the ends of the car,
  // leaving enough distance to see the car on stepping out.
  for (const [side,back] of [[-2.85,2.4],[-2.45,.3],[-1.6,.1],[2.85,2.4],[2.45,.3],[1.6,.1],[0,3.8],[0,-3.8]]) {
    const X=hub.x+side*u-back*v, Z=hub.z+side*v+back*u;
    if (ok(X,Z)) return {x:X,z:Z,track:carPassage}
  }
  // Then any direction around the car, close in first.
  for (const r of [1.5,2,2.6,3.2,3.9,4.6]) for (let i=0; i<16; i++) {
    const b=i*PI/8, X=hub.x+r*cos(b), Z=hub.z+r*sin(b);
    if (ok(X,Z)) return {x:X,z:Z,track:carPassage}
  }
  // Last resort: the nearest free ground, as long as it is close.
  const spot=freeSpot(hub.x,hub.z,hub.angle,true,carPassage);
  if (spot && hypot(spot.x-hub.x,spot.z-hub.z)<10) return {x:spot.x,z:spot.z,track:spot.track ?? carPassage}
}

// ---- getting in and out ----
// The vehicle F would take from here: the closer of the player's own car and
// the nearest one in the street.
function vehicleNear(p) {
  const street=hub.nearStreetCar?.(p.x,p.z,streetRange);
  const own=hypot(p.x-hub.x,p.z-hub.z);
  const ownBox=hypot(max(0,abs((p.x-hub.x)*cos(hub.angle)+(p.z-hub.z)*sin(hub.angle))-1),max(0,abs((p.z-hub.z)*cos(hub.angle)-(p.x-hub.x)*sin(hub.angle))-2.23));
  const craft=!hub.flat && hub.nearCraft?.(p.x,p.z);
  if (hub.craft && ownBox<(hub.craft.kind.boat ? 7 : 3)) return {src:'own',car:hub,d:ownBox};
  if (craft && (!street || craft.d<street.d) && (hub.craft || own>boardingRange || craft.d<ownBox)) return craft;
  if (street && (own>boardingRange || street.d<ownBox)) return street;
  if (hub.craft) return null;
  return accessibleFromCar(p.x,p.z) ? {src:'own',car:hub,d:ownBox} : null
}
const pose=c=>({x:c.x,z:c.z,a:c===hub ? hub.angle : c.a});

function takeWheel(target) {
  const {src,car}=target;
  if (src!=='own') {
    const occupied=src==='traffic' && !car.loose || src==='unit' && !car.idle;
    hub.board(target);
    hub.emit?.('steal',{kind:src,occupied,x:hub.x,z:hub.z})
  }
  walker=null;
  hub.camera.zoom=1; hub.camera.updateProjectionMatrix();
  hub.camAngle=hub.angle;
  hub.near=roadName(hub.x,hub.z,carPassage);
  settleControls();
  hub.emit?.('enter',{kind:src,x:hub.x,z:hub.z})
}
function settleControls(speed=0) {
  hub.speed=speed;
  hub.steer=hub.orbit=0;
  hub.resetEngine();
  hub.setBrake(false);
  hub.drag=hub.overview=null;
  hub.keys={};
  hub.updateControls();
  hub.invalidate()
}

function toggleVehicle(recall=false) {
  if (hub.action?.interior.position || (recall && hub.action?.locked)) return;
  if (hub.mode) return;
  if (!walker) return leaveVehicle();
  const p=walker;
  if (recall) { cancelBoarding(p); return takeWheel({src:'own',car:hub}) }
  // F again: change your mind, on the way to a door or while stepping out.
  if (p.boarding) return cancelBoarding(p);
  if (p.task?.act==='exit') return takeWheel({src:'own',car:hub});
  if (p.task || p.hang) return;
  const target=vehicleNear(p);
  if (!target) return hub.teleportNotice('Tu coche está lejos');
  if (hub.flat) return takeWheel(target);
  // Straight over the gunwale or onto the wing strut: no doors to look for.
  if (target.src==='craft' || target.src==='own' && hub.craft) return enterAt(p,target,-1);
  if (target.src==='traffic' && !target.car.loose && target.car.v>6)
    return hub.teleportNotice('Va muy rápido · Ponte delante para pararlo');
  p.boarding={target,t:0,side:0,cruise:target.car.cruise};
  p.crouch=p.aiming=false;
  hub.invalidate()
}
function cancelBoarding(p) {
  const b=p.boarding;
  if (b && b.target.src==='traffic' && !b.target.car.loose) b.target.car.cruise=b.cruise;
  p.boarding=null
}

function newWalker(spot,yaw) {
  return {...spot,yaw,pitch:-.1,heading:yaw,thirdPerson:true,moving:false,jump:0,vj:0,air:false,
    vx:0,vz:0,act:'idle',actT:0,speed:0,stamina:1,breath:1,water:null}
}
function leaveVehicle() {
  if (hub.craft && !hub.flat) return leaveCraft();
  const v=hub.speed, ground=deckHeight(hub.x,hub.z,carPassage), height=(hub.cy ?? ground)-ground;
  if (height>6) return hub.teleportNotice('Demasiado alto para salir · Baja un poco más');
  if (abs(v)>3 || height>1.5) return bailOut(v,max(0,height));
  const spot=exitSpot();
  if (!spot) return hub.teleportNotice('No hay sitio para salir aquí');
  const yaw=atan2(hub.x-spot.x,spot.z-hub.z);
  const p=walker=newWalker(spot,yaw);
  p.pitch=atan2(ground-deckHeight(spot.x,spot.z,carPassage)-.92,hypot(hub.x-spot.x,hub.z-spot.z));
  if (hub.action?.home.inPorch(p)) {
    p.yaw=p.heading=-1.502;
    p.pitch=-.07
  }
  place(p);
  if (!hub.flat) {
    // Slide out of the seat, then step clear of the door.
    const seat={x:hub.x-.4*cos(hub.angle),z:hub.z-.4*sin(hub.angle),y:p.water===null ? ground : p.y};
    const end={x:p.x,z:p.z,y:p.y};
    begin(p,'exit',.7,t=>({x:seat.x+(end.x-seat.x)*ease(t),z:seat.z+(end.z-seat.z)*ease(t),y:seat.y+(end.y-seat.y)*t}))
  }
  arrive(p);
  settleControls()
}
// Off a boat onto the shore or into the water; out of an aircraft once it
// has stopped.
function leaveCraft() {
  const c=hub.craft;
  if (!c.kind.boat && (!c.grounded || c.v>4)) return hub.teleportNotice('Aterriza y para antes de bajar');
  if (abs(hub.speed)>14) return hub.teleportNotice('Vas muy rápido para saltar');
  const spot=hub.craftExit();
  if (!spot) return hub.teleportNotice('No hay sitio para salir aquí');
  const p=walker=newWalker(spot,hub.camAngle);
  place(p);
  c.v=c.power=0;
  arrive(p);
  settleControls()
}
// The aircraft is lost: the player is left where it fell.
hub.takeWheel=takeWheel;
// On foot, let go of the craft last used: a car waits on the nearest street.
hub.shedCraft=()=>{
  if (!walker || !hub.craft) return;
  const fresh=nearest(hub.x,hub.z,true);
  hub.randomCar();
  hub.x=fresh.x; hub.z=fresh.z; hub.speed=0
};
hub.abandonCraft=()=>{
  const p=walker=newWalker({x:hub.x,z:hub.z,track:null},hub.camAngle);
  place(p);
  const fresh=nearest(hub.x,hub.z,true);
  hub.randomCar();
  hub.x=fresh.x; hub.z=fresh.z;
  arrive(p);
  settleControls()
};
function arrive(p) {
  hub.near=roadName(p.x,p.z,p.track);
  hub.moved=0;
  hub.emit?.('exit',{x:p.x,z:p.z,speed:abs(hub.speed)})
}
// Out of a moving car: hit the road beside it with part of its speed and roll.
function bailOut(v,height) {
  const u=cos(hub.angle), w=sin(hub.angle), y=deckHeight(hub.x,hub.z,carPassage)+height;
  const cars=movingCars(hub.x,hub.z).filter(c=>c.car!==hub);
  let spot=null;
  for (const [side,back] of [[-1.55,.4],[1.55,.4],[-1.9,-1],[1.9,-1],[-1.4,2.6],[1.4,2.6],[0,3.1]]) {
    const hit=fits(hub.x+side*u-back*w,hub.z+side*w+back*u,y,carPassage,cars);
    if (hit) { spot={x:hit.x,z:hit.z,track:hit.track || null}; break }
  }
  if (!spot) return hub.teleportNotice('No hay sitio para saltar aquí');
  const keep=max(-15,min(15,v*.72));
  const p=walker=newWalker(spot,hub.camAngle);
  place(p);
  if (p.water===null) p.y=p.lastY=p.drawY=max(p.y,y);
  p.heading=hub.angle+(v<0 ? PI : 0);
  p.vx=w*keep; p.vz=-u*keep;
  p.air=p.water===null && height>.3;
  if (p.water===null && abs(v)>3) p.roll={t:0,dur:.6+abs(keep)*.05};
  arrive(p);
  settleControls(v);
  if (height<.3) hub.cy=null;
  if (p.roll) hurt(p,(abs(v)-8)*2.4)
}
// The car nobody is driving rolls on, slowing down, until it stops.
let sinking=0;
function coast(dt) {
  if (hub.hover || hub.craft) { hub.speed=0; return }
  const ground=deckHeight(hub.x,hub.z,carPassage);
  if (hub.airborne && hub.cy!==null && !carInWater()) {
    sinking+=GRAVITY*dt;
    hub.cy=max(ground,hub.cy-sinking*dt);
    hub.vy=0;
    if (hub.cy===ground) { hub.airborne=false; sinking=0 }
  }
  if (!hub.speed) return;
  const v=toward(hub.speed,0,dt*(3.5+abs(hub.speed)*.35));
  const lift=carPassage || hub.cy===null ? 0 : max(0,hub.cy-ground);
  const hit=resolveMove(hub.x+sin(hub.angle)*v*dt,hub.z-cos(hub.angle)*v*dt,hub.angle,false,false,carPassage,lift);
  hub.speed=!hit || hit.contact && hypot(hit.x-hub.x,hit.z-hub.z)<abs(v)*dt*.5 ? 0 : v;
  if (!hit) return;
  hub.x=hit.x; hub.z=hit.z;
  hub.carPassage=hit.track || null;
  if (!hub.airborne) hub.cy=null;
  hub.rollWheels?.(v*dt)
}

// Walk round the car to its nearest free door, then get in. Returns where to
// go next, or null once the player has given up.
function approach(p,dt) {
  const b=p.boarding, {car,src}=b.target, c=pose(car);
  const gone=src==='traffic' && !hub.trafficCars.includes(car) || src==='unit' && !hub.police?.units.includes(car);
  if (gone || b.t>.2 && (axis('w') || axis('s') || axis('a') || axis('d'))) { cancelBoarding(p); return null }
  b.t+=dt;
  // A driver who sees someone at the door brakes and waits.
  if (src==='traffic' && !car.loose) { car.cruise=0; car.v=max(0,car.v-dt*14) }
  const u=cos(c.a), v=sin(c.a), out=(src==='unit' ? car.hw : .95)+.42;
  const dx=p.x-c.x, dz=p.z-c.z, a=dx*u+dz*v, l=dz*u-dx*v;
  if (!b.side) {
    // Left is the driver's door; the right one only from that side.
    const order=a>out*.6 ? [1,-1] : [-1,1];
    b.side=order.find(s=>fits(c.x+s*out*u+.25*v,c.z+s*out*v-.25*u,p.y,p.track,[])) || order[0]
  }
  const tx=b.side*out, door=hypot(a-tx,l+.25);
  const waiting={x:0,z:0,speed:0};
  if (door<.3 || b.t>2.8 && door<3.6 || src==='own' && carInWater()) {
    if (src==='traffic' && car.v>.6) return waiting;
    enterAt(p,b.target,b.side);
    return waiting
  }
  if (b.t>4.5) { cancelBoarding(p); hub.teleportNotice('No llego a la puerta'); return null }
  // Seen from the car: out past its corner first when it is in the way.
  let ga=tx, gl=-.25;
  if (a*b.side<out-.25 && abs(l+.25)>.9) {
    const end=l<0 ? -2.85 : 2.85;
    if (a*b.side<out-.6 && abs(l)<2.6) { ga=a; gl=end }
    else gl=l
  }
  const ex=ga-a, el=gl-l, d=max(.001,hypot(ex,el));
  return {x:(ex*u-el*v)/d,z:(ex*v+el*u)/d,speed:min(door>2 ? RUN*.8 : WALK,max(1,d*5))}
}
function enterAt(p,target,side) {
  const from={x:p.x,z:p.z,y:p.y}, c=pose(target.car);
  p.boarding=null;
  p.vx=p.vz=0;
  p.water=null;
  p.turnTo=atan2(c.x-p.x,p.z-c.z);
  // Reach for the handle, then drop into the seat.
  begin(p,'enter',.75,t=>{
    const at=pose(target.car), k=ease(max(0,(t-.35)/.65));
    return {x:from.x+(at.x+side*.4*cos(at.a)-from.x)*k,z:from.z+(at.z+side*.4*sin(at.a)-from.z)*k,y:from.y}
  },()=>takeWheel(target))
}

// ---- helpers ----
// Damage goes through the health in police.js. It only exposes explosions
// there, so stand one at the distance that takes the wanted points.
function hurt(p,points) {
  const police=hub.police;
  if (!police || hub.flat || !(points>=1)) return;
  if (police.hurt) return police.hurt(Math.round(points));
  for (let left=min(points,140);left>=1;left-=70)
    police.blastPlayer(p.x,p.y+1.2+100*(1-min(70,left)/70),p.z,100)
}
// Start an action with a duration: at(t) gives the position for t in 0..1.
function begin(p,act,dur,at,done) {
  p.task={act,t:0,dur,at,done};
  p.air=false; p.vj=0; p.roll=null; p.landing=0;
  p.act=act; p.actT=0
}
const shallow=(X,Z)=>deepSea(X,Z) && elevation(X,Z)>-.7;
// Put the player on whatever is under them, for a new walker or one that
// something else has moved (fast travel, the graphics settings, a reset).
function place(p,keepY=false) {
  p.water=shallow(p.x,p.z) ? null : waterAt(p.x,p.z,p.track,keepY ? p.y : Infinity);
  if (keepY && p.water!==null && p.y>p.water) p.water=null;
  if (!keepY) p.y=p.water!==null ? p.water-FLOAT : floorAt(p.x,p.z,deckHeight(p.x,p.z,p.track));
  p.vx=p.vz=p.vj=0;
  p.stamina ??= 1; p.breath ??= 1;
  p.air=p.jumped=false;
  p.task=p.hang=p.roll=p.safe=p.cam=p.ride=null;
  cancelBoarding(p);
  p.landing=p.coyote=p.speed=p.buffer=0;
  p.drawY=p.lastY=p.y; p.lastX=p.x; p.lastZ=p.z;
  p.placed=true
}

// Key presses, from game.js. They are remembered for a moment, so a jump
// asked for just before landing still happens.
function walkKey(k) {
  const p=walker;
  if (!p || hub.action?.interior.position) return;
  if (k===' ' || k==='j') p.buffer=BUFFER;
  if (k==='shift') {
    const now=performance.now();
    // Two quick presses, or letting go and pressing again while running.
    p.sprint=now-max(p.shiftAt ?? -1e9,p.shiftUp ?? -1e9)<DOUBLE_TAP;
    p.shiftAt=now
  }
  if (k==='z' && p.water===null && !p.task && !p.hang && !p.air) p.crouch=!p.crouch;
  hub.invalidate()
}

// ---- one step on foot ----
let owed=0, walked=0;
function walkStep(dt) {
  const p=walker;
  // What is left of a frame after its whole steps can be next to nothing.
  // Moving by that much reads as being blocked, so it waits for the next one.
  owed+=dt;
  if (owed<.0001) return;
  dt=owed; owed=0; walked+=dt;
  if (!p.placed || p.y===undefined) place(p);
  else if (hypot(p.x-p.lastX,p.z-p.lastZ)>2.5) place(p,p.y!==p.lastY);
  coast(dt);
  if (p.aim>0) p.aim-=dt;
  if (p.aiming && (p.task || p.hang || p.water!==null)) p.aiming=false;
  p.aimK=(p.aimK||0)+((p.aiming ? 1 : 0)-(p.aimK||0))*min(1,dt*9);
  if (!p.aiming && p.aimK<.002) p.aimK=0;
  if (p.aiming) p.aim=max(p.aim||0,.3);
  p.yaw+=(axis('arrowright','e')-axis('arrowleft','q'))*dt*1.95;
  p.pitch=max(-1.42,min(1.42,p.pitch+(axis('arrowup')-axis('arrowdown'))*dt*1.4));
  if (!hub.keys.shift) {
    if (p.shifted) p.shiftUp=performance.now();
    p.sprint=false
  }
  p.shifted=!!hub.keys.shift;
  p.buffer=max(0,p.buffer-dt);
  const x0=p.x, z0=p.z;
  p.fast=false;
  if (p.task) runTask(p,dt);
  else if (p.hang) hangStep(p,dt);
  else if (p.water!==null) swimStep(p,dt);
  else footStep(p,dt);
  if (walker!==p) return;
  if (!p.task) guard(p);
  const d=hypot(p.x-x0,p.z-z0);
  p.speed=d<1e-5 ? 0 : d/dt;
  hub.moved+=d;
  p.moving=p.speed>.25 && !p.task && !p.hang;
  p.jump=p.y-deckHeight(p.x,p.z,p.track);
  // Sprinting runs out in about nine seconds and comes back in seven.
  p.stamina=max(0,min(1,p.stamina+(p.fast ? -dt/9 : dt/7)));
  if (!p.stamina) p.tired=true;
  else if (p.stamina>.25) p.tired=false;
  const under=submerged(p);
  p.breath=max(0,min(1,p.breath+(under ? -dt/25 : dt/3)));
  p.choke=p.breath ? 0 : (p.choke||0)+dt;
  if (p.choke>.5) { p.choke=0; hurt(p,6) }
  // Steps and kerbs are smoothed for the eye; falls are shown as they are.
  const gap=p.y-p.drawY;
  p.drawY=p.air || p.task || p.hang || abs(gap)>1 || abs(gap)<.002 ? p.y : p.drawY+gap*min(1,dt*16);
  p.lastX=p.x; p.lastZ=p.z; p.lastY=p.y;
  if (!p.task) describe(p,under)
}
const submerged=p=>p.water!==null && p.water!==undefined && p.y<p.water-FLOAT-.35;
function describe(p,under) {
  p.actT=0;
  if (p.roll) { p.act='roll'; p.actT=min(1,p.roll.t/p.roll.dur) }
  else if (p.hang) p.act='hang';
  else if (p.water!==null) p.act=under ? 'dive' : 'swim';
  else if (p.air) p.act=p.vj>0 ? 'jump' : 'fall';
  else if (p.landing>0) { p.act='land'; p.actT=1-p.landing/.24 }
  else if (p.crouch) p.act='crouch';
  else p.act=p.speed<.15 ? 'idle' : p.speed<3.4 ? 'walk' : p.speed<6 ? 'run' : 'sprint'
}
function runTask(p,dt) {
  const k=p.task;
  k.t=min(1,k.t+dt/k.dur);
  Object.assign(p,k.at(k.t));
  p.actT=k.t;
  if (p.turnTo!==undefined) {
    p.heading+=wrap(p.turnTo-p.heading)*min(1,dt*14);
    if (k.t===1) p.turnTo=undefined
  }
  if (k.t<1) return;
  p.task=null;
  k.done?.()
}
// Never inside a building or through a roof: go back to the last good place.
function guard(p) {
  if (!buried(p.x,p.z,p.y,p.track)) {
    if (!p.air) p.safe={x:p.x,z:p.z,y:p.y,track:p.track || null,water:p.water};
    return
  }
  if (!p.safe || buried(p.safe.x,p.safe.z,p.safe.y,p.safe.track)) return;
  Object.assign(p,p.safe,{vx:0,vz:0,vj:0,air:false,roll:null,hang:null})
}

function wishOf(p) {
  const forward=axis('w')-axis('s'), side=axis('d')-axis('a'), n=hypot(forward,side);
  return n ? {x:(side*cos(p.yaw)+forward*sin(p.yaw))/n,z:(side*sin(p.yaw)-forward*cos(p.yaw))/n} : null
}

function footStep(p,dt) {
  const cars=movingCars(p.x,p.z);
  // Standing on a car that moves carries the player along.
  if (p.ride && !p.air) {
    const {car,x,z,a}=p.ride, c=pose(car), turn=c.a-a, rx=p.x-x, rz=p.z-z;
    const X=c.x+rx*cos(turn)-rz*sin(turn), Z=c.z+rx*sin(turn)+rz*cos(turn);
    if (hypot(X-p.x,Z-p.z)<1.5 && !buried(X,Z,p.y,p.track)) { p.x=X; p.z=Z; p.yaw+=turn; p.heading+=turn }
  }
  p.ride=null;
  const wish=p.boarding && approach(p,dt) || wishOf(p);
  if (p.task) return;
  // Jump, or go over what is in front. A press lives for a few frames, and
  // running off an edge leaves a moment to jump.
  p.coyote=p.air ? p.coyote+dt : 0;
  if (p.buffer>0 && !p.roll && !p.boarding && (!p.air || p.coyote<COYOTE && !p.jumped)) {
    p.buffer=0;
    p.crouch=false;
    const dx=wish?.x ?? sin(p.heading), dz=wish?.z ?? -cos(p.heading);
    const found=climbAhead(p,dx,dz,{reach:.8+min(.55,hypot(p.vx,p.vz)*.09)});
    if (found) return climb(p,found);
    p.vj=JUMP; p.air=p.jumped=true; p.landing=0
  }
  // Height: rest on the ground, or fall.
  if (!p.air) {
    const ground=groundTop(p.x,p.z,p.track,p.y,STEP,cars);
    if (ground<p.y-STEP) { p.air=true; p.jumped=false; p.vj=0; p.coyote=0 }
    else p.y=ground
  }
  if (p.air) {
    const before=p.y;
    // Letting go of the key early makes a lower jump.
    p.vj-=GRAVITY*dt*(p.jumped && p.vj>0 && !axis(' ','j') ? 2.4 : 1);
    p.y+=p.vj*dt;
    const ground=groundTop(p.x,p.z,p.track,max(before,p.y),.05,cars);
    if (p.y<=ground && p.vj<=0) { p.y=ground; land(p); if (walker!==p) return }
  }
  steer(p,wish,dt);
  if (p.vx || p.vz) shift(p,dt,cars);
  if (walker!==p) return;
  if (!p.air) for (const box of cars) if (abs(p.y-box.crest)<.05) p.ride={car:box.car,x:box.x,z:box.z,a:box.a};
  // In the air, catch a ledge in front of the player.
  if (p.air && wish && p.vj<2.4 && p.vj>-9) {
    const found=climbAhead(p,wish.x,wish.z,{reach:.62,airborne:true});
    if (found && found.rise>STEP) return climb(p,found)
  }
  const water=shallow(p.x,p.z) ? null : waterAt(p.x,p.z,p.track,p.y);
  if (water!==null && (!p.air || p.y<water-.5)) enterWater(p,water)
}

// Speed and direction: pick up and lose speed over a few steps, and turn the
// body towards where it is going.
function steer(p,wish,dt) {
  if (p.roll) {
    p.roll.t+=dt;
    const k=Math.exp(-dt*(p.air ? .1 : 1.9));
    p.vx*=k; p.vz*=k;
    if (p.roll.t>=p.roll.dur && !p.air) p.roll=null;
    return
  }
  const fixed=wish?.speed, hurry=!!wish && fixed===undefined && !!hub.keys.shift && !p.aiming;
  if (hurry && !p.air) p.crouch=false;
  p.fast=hurry && !!p.sprint && !p.tired && !p.air;
  let top=fixed ?? (p.aiming ? p.crouch ? CROUCH : AIM : p.crouch ? CROUCH : hurry ? (p.sprint && !p.tired ? SPRINT : RUN) : WALK);
  if (p.landing>0) { p.landing-=dt; top*=.45 }
  // Wading slows the legs down.
  if (!p.air && !p.track && deepSea(p.x,p.z)) top*=1-.55*max(0,min(1,-p.y));
  const tx=wish ? wish.x*top : 0, tz=wish ? wish.z*top : 0;
  const gain=p.air ? (wish ? 5 : .6) : wish ? 16 : 20;
  const dx=tx-p.vx, dz=tz-p.vz, d=hypot(dx,dz), step=gain*dt;
  if (d<=step) { p.vx=tx; p.vz=tz } else { p.vx+=dx/d*step; p.vz+=dz/d*step }
  // With the gun up, after a shot too, the body faces where it points.
  if (p.aiming || p.aim>0 && !p.boarding) p.heading+=wrap(p.yaw-p.heading)*min(1,dt*18);
  else if (wish && fixed!==0) {
    const rate=(p.air ? 4 : hypot(p.vx,p.vz)>RUN ? 7 : 11)*dt;
    p.heading+=max(-rate,min(rate,wrap(atan2(wish.x,-wish.z)-p.heading)))
  }
}

// Move by the velocity, sliding along whatever is in the way.
function shift(p,dt,cars) {
  const inside=buried(p.x,p.z,p.y,p.track);
  const dx=p.vx*dt, dz=p.vz*dt;
  for (let i=0; i<3; i++) {
    const hit=stride(p.x+(i===2 ? 0 : dx),p.z+(i===1 ? 0 : dz),p.y,p.track,cars);
    if (!hit) continue;
    const distance=hypot(hit.x-p.x,hit.z-p.z), next=deckHeight(hit.x,hit.z,hit.track);
    const top=groundTop(hit.x,hit.z,hit.track,p.y,STEP,cars);
    // A raised floor too high to step onto is a wall, not a roof to walk under.
    if (distance<.00001 || top-p.y>STEP+.1 || floorAt(hit.x,hit.z,next)-p.y>STEP) continue;
    if (!inside && buried(hit.x,hit.z,p.y,hit.track)) continue;
    // Keep only the speed that was used, so walls stop the player.
    const vx=(hit.x-p.x)/dt, vz=(hit.z-p.z)/dt, was=hypot(p.vx,p.vz), now=hypot(vx,vz);
    if (abs(vx-p.vx)+abs(vz-p.vz)>.02) { const k=min(1,was/max(now,.001)); p.vx=vx*k; p.vz=vz*k }
    p.x=hit.x; p.z=hit.z; p.track=hit.track || null;
    if (top>p.y) { p.y=top; if (p.air && p.vj<=0) land(p) }
    else if (!p.air) {
      if (top<p.y-STEP) { p.air=true; p.jumped=false; p.vj=0; p.coyote=0 }
      else p.y=top
    }
    return
  }
  p.vx=p.vz=0
}

function land(p) {
  const v=-p.vj, moving=hypot(p.vx,p.vz)>1.8;
  p.air=p.jumped=false; p.vj=0;
  if (p.roll) return;
  // From about 3.4 m the player rolls, which takes some of the blow. It
  // hurts from about 5 m, and from some 14 m it kills.
  if (v>9.4 && v<17) {
    p.roll={t:0,dur:.75};
    const push=max(hypot(p.vx,p.vz),3.4);
    p.vx=sin(p.heading)*push; p.vz=-cos(p.heading)*push
  } else if (v>4.8) p.landing=.24;
  hurt(p,(v-11.4)*(moving && p.roll ? 9 : 13))
}

// ---- climbing ----
function climb(p,found) {
  const {act,to,rise,face}=found, from={x:p.x,z:p.z,y:p.y};
  const carry=max(1.5,min(RUN,hypot(p.vx,p.vz)));
  p.turnTo=atan2(-face.nx,face.nz);
  p.crouch=p.jumped=false;
  hub.emit?.('climb',{kind:act,height:rise,x:p.x,z:p.z});
  if (act==='hang') {
    p.air=false; p.vj=p.vx=p.vz=0;
    p.heading=p.turnTo; p.turnTo=undefined;
    p.hang={top:face.top,nx:face.nx,nz:face.nz,to,t:0};
    // Shoulders just clear of the wall.
    const off=.36-face.gap, hit=stride(p.x+face.nx*off,p.z+face.nz*off,p.y,null,[]);
    if (hit) { p.x=hit.x; p.z=hit.z }
    return
  }
  if (act==='vault') {
    const d=hypot(to.x-from.x,to.z-from.z), dur=max(.38,min(.7,d/max(3.2,carry)));
    const ux=(to.x-from.x)/d, uz=(to.z-from.z)/d;
    p.turnTo=atan2(ux,-uz);
    const bump=max(.1,face.top+.08-(from.y+to.y)/2);
    begin(p,'vault',dur,t=>({x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t,y:from.y+(to.y-from.y)*t+bump*4*t*(1-t)}),
      ()=>finishClimb(p,ux*carry,uz*carry));
    return
  }
  pullUp(p,to,.35+rise*.27,face.top)
}
// Up first, then in over the edge.
function pullUp(p,to,dur,top) {
  const from={x:p.x,z:p.z,y:p.y}, crest=max(top,to.y);
  begin(p,'climb',dur,t=>{
    const up=ease(min(1,t/.65)), over=ease(max(0,(t-.45)/.55)), down=ease(max(0,(t-.75)/.25));
    return {x:from.x+(to.x-from.x)*over,z:from.z+(to.z-from.z)*over,y:from.y+(crest-from.y)*up+(to.y-crest)*down}
  },()=>finishClimb(p,0,0))
}
function finishClimb(p,vx,vz) {
  p.vx=vx; p.vz=vz;
  p.track=null;
  const ground=groundTop(p.x,p.z,null,p.y,.05,movingCars(p.x,p.z));
  p.air=ground<p.y-STEP;
  if (!p.air) p.y=ground
}
function hangStep(p,dt) {
  const h=p.hang;
  h.t+=dt;
  p.y+=(h.top-HANG-p.y)*min(1,dt*12);
  if (abs(p.y-h.top+HANG)<.002) p.y=h.top-HANG;
  if (axis('s','z')) {
    p.hang=null; p.air=p.jumped=true; p.vj=0;
    p.vx=h.nx*1.2; p.vz=h.nz*1.2;
    return
  }
  // Space pulls up at once; W does when held a moment or pressed again.
  if (!hub.keys.w) h.fresh=true;
  if (p.buffer>0 && h.t>.12 || hub.keys.w && (h.fresh && h.t>.12 || h.t>.5)) {
    p.buffer=0;
    p.hang=null;
    hub.emit?.('climb',{kind:'climb',height:h.top-p.y,x:p.x,z:p.z});
    return pullUp(p,h.to,.85,h.top)
  }
  const side=axis('d')-axis('a');
  if (!side) return;
  // Hand over hand along the edge, to the right as the camera sees it.
  let tx=-h.nz, tz=h.nx;
  if (tx*cos(p.yaw)+tz*sin(p.yaw)<0) { tx=-tx; tz=-tz }
  const X=p.x+tx*side*dt*.9, Z=p.z+tz*side*dt*.9, at={x:X,z:Z,y:h.top-HANG,track:null};
  const face=faceAhead(at,-h.nx,-h.nz,.7,[]);
  if (!face || abs(face.top-h.top)>.05 || buried(X,Z,at.y)) return;
  face.gap=face.t;
  const to=standOn(at,face,[]);
  if (!to) return;
  p.x=X; p.z=Z; h.to=to
}

// ---- swimming ----
function enterWater(p,water) {
  p.water=water;
  p.vj=max(-4.5,p.vj*.35);
  p.air=p.crouch=p.jumped=false; p.roll=null; p.landing=0;
  p.y=min(p.y,water-.5);
  p.vx*=.4; p.vz*=.4;
  hub.emit?.('swim',{state:'enter',x:p.x,z:p.z})
}
function leaveWater(p) {
  p.water=null; p.vj=0;
  hub.emit?.('swim',{state:'exit',x:p.x,z:p.z})
}
// The swell lifts whoever swims in the sea; ponds and pools lie still.
const lift=(X,Z)=>deepSea(X,Z) ? hub.waveHeight?.(X,Z) || 0 : 0;
function swimStep(p,dt) {
  if (deepSea(p.x,p.z)) p.water=lift(p.x,p.z);
  const top=p.water-FLOAT, was=submerged(p);
  // The body floats about 1.3 m above the feet point: keep it over the bed.
  // Mapped ponds have no bed of their own, so theirs is about a metre down.
  const bed=min(top,(deepSea(p.x,p.z) ? seaBed(p.x,p.z) : p.water-1)-1.05);
  const cars=movingCars(p.x,p.z).filter(c=>c.crest>p.water+.3);
  const wish=p.boarding && approach(p,dt) || wishOf(p);
  if (p.task) return;
  p.fast=!!(wish && wish.speed===undefined && hub.keys.shift && !p.tired);
  const speed=min(wish?.speed ?? 9,p.fast ? CRAWL : SWIM), k=min(1,dt*3.2);
  p.vx+=((wish ? wish.x*speed : 0)-p.vx)*k;
  p.vz+=((wish ? wish.z*speed : 0)-p.vz)*k;
  if (!wish && hypot(p.vx,p.vz)<.03) p.vx=p.vz=0;
  // Z goes down and Space comes up. Under water W follows the camera's
  // pitch, and letting go drifts slowly back to the surface.
  const rise=axis('z') ? -2.6 : axis(' ','j') ? (was ? 3.2 : 2.3) : was ? wish && sin(p.pitch)*speed || .35 : 1.4;
  p.vj+=(rise-p.vj)*min(1,dt*4);
  p.y+=p.vj*dt;
  if (p.y>=top) { p.y=top; p.vj=min(0,p.vj) }
  if (p.y<bed) { p.y=bed; p.vj=max(0,p.vj) }
  if (!was && submerged(p)) hub.emit?.('swim',{state:'dive',x:p.x,z:p.z});
  if (wish) p.heading+=max(-dt*4,min(dt*4,wrap(atan2(wish.x,-wish.z)-p.heading)));
  // Space at a wall or a hull climbs out onto it.
  if (p.buffer>0 && !was) {
    const dx=wish?.x ?? sin(p.heading), dz=wish?.z ?? -cos(p.heading);
    const found=climbAhead({...p,y:p.water-.2},dx,dz,{reach:1});
    if (found) { p.buffer=0; leaveWater(p); return climb(p,found) }
  }
  if (!p.vx && !p.vz) return;
  for (let i=0; i<3; i++) {
    const hit=stride(p.x+(i===2 ? 0 : p.vx*dt),p.z+(i===1 ? 0 : p.vz*dt),p.water,null,cars);
    if (!hit || hypot(hit.x-p.x,hit.z-p.z)<1e-5 || buried(hit.x,hit.z,p.water)) continue;
    const water=waterAt(hit.x,hit.z,null,p.water);
    if (water!==null && !shallow(hit.x,hit.z)) {
      p.x=hit.x; p.z=hit.z; p.water=water+lift(hit.x,hit.z);
      return
    }
    // The shore: wade out of the shallows, or climb the edge of a quay.
    const ground=groundTop(hit.x,hit.z,null,p.water,3.3,cars), high=ground-p.water;
    if (high>3.3) continue;
    if (high<=STEP) {
      p.x=hit.x; p.z=hit.z; p.y=ground;
      return leaveWater(p)
    }
    if (was) continue;
    const n=hypot(p.vx,p.vz), X=hit.x+p.vx/n*.45, Z=hit.z+p.vz/n*.45;
    const level=groundTop(X,Z,null,p.water,3.4,cars), to=fits(X,Z,level,null,cars);
    if (!to || waterAt(to.x,to.z,null,level)!==null) continue;
    leaveWater(p);
    hub.emit?.('climb',{kind:'climb',height:high,x:p.x,z:p.z});
    p.turnTo=atan2(p.vx,-p.vz);
    return pullUp(p,{x:to.x,z:to.z,y:level},.6+high*.2,level)
  }
  p.vx=p.vz=0
}

// ---- camera ----
let tint=null;
function walkCamera() {
  // The time the walker has moved for, not the clock: a late frame would
  // otherwise shift the eye against the street.
  const p=walker, dt=min(.1,walked);
  walked=0;
  const h=p.drawY ?? p.y ?? deckHeight(p.x,p.z,p.track);
  const c=p.cam ??= {x:p.x,z:p.z,y:h,dist:4.2,fov:0,low:0,at:null};
  if (hypot(c.x-p.x,c.z-p.z)>6 || abs(c.y-h)>9) { c.x=p.x; c.z=p.z; c.y=h; c.at=null }
  let still=true;
  const follow=(name,goal,rate,near=.002)=>{
    const gap=goal-c[name];
    if (abs(gap)<near) c[name]=goal;
    else { c[name]+=gap*(1-Math.exp(-dt*rate)); still=false }
  };
  // Behind a goal that moved evenly since the last frame, so the distance
  // kept does not depend on how long the frame took.
  const from=c.at ??= {x:p.x,z:p.z,y:h};
  const pursue=(name,goal,rate)=>{
    const was=from[name];
    if (goal===was || !dt) return follow(name,goal,rate);
    const lag=(goal-was)/dt/rate;
    c[name]=goal-lag+(c[name]-was+lag)*Math.exp(-dt*rate);
    from[name]=goal; still=false
  };
  pursue('x',p.x,17); pursue('z',p.z,17);
  pursue('y',h,p.air ? 15 : 10);
  follow('fov',p.act==='sprint' ? 1 : p.act==='run' ? .3 : 0,4,.004);
  follow('low',p.crouch || p.act==='roll' ? 1 : 0,8,.004);
  const under=submerged(p);
  const pitch=p.pitch, armed=!!hub.weapon;
  // Aiming brings the camera to the right shoulder. Looking up it would go
  // into the ground behind her, so it closes in and looks past the shoulder.
  const k=p.aimK||0, pivot=1.42-.10*k-.45*c.low, low=pitch>0 ? (pivot-.42)/Math.tan(max(.02,pitch)) : 99;
  const dist=min(4.2-2.65*k,low/cos(pitch));
  let distance=p.thirdPerson ? trackClearance(c.x,c.z,p.yaw,dist*cos(pitch),p.track,h+1.3) : 0;
  if (distance && !p.task && h<deckHeight(hub.x,hub.z,carPassage)+1 && (p.x-hub.x)**2+(p.z-hub.z)**2<7**2) {
    // Keep the outside camera on the player's side when backing into
    // the parked car. Fall back to eye level if there is no space.
    for (let d=.15;d<=distance;d+=.15) {
      if (outsideCoupe(p.x-sin(p.yaw)*d,p.z+cos(p.yaw)*d)) continue;
      distance=d-.15;
      break
    }
  }
  const outside=distance>(pitch>.6 ? .1 : .8) && !hub.action?.home.inPorch(p);
  // In at once when something is behind the player, out again gently.
  if (!outside || distance<c.dist-.6 && !p.aiming) c.dist=outside ? distance : 1;
  else follow('dist',distance,distance<c.dist ? 16 : 7);
  let back=outside ? c.dist : 0;
  // Over-the-shoulder: shift the camera right so the character sits left.
  let lat=outside ? ((armed ? .62 : .5)+.03*k)*min(1,.35+c.dist/2.4) : 0;
  if (lat) { const room=trackClearance(c.x,c.z,p.yaw-PI/2,lat+.25,p.track,h+1.3); if (room<lat+.25) lat=max(0,room-.25) }
  const at=()=>[c.x-sin(p.yaw)*back+cos(p.yaw)*lat,c.z+cos(p.yaw)*back+sin(p.yaw)*lat];
  let [X,Z]=at();
  for (let i=0; i<8 && back && !p.track && insideSolid(X,Z,h+1.3); i++) { back*=.75; lat*=.6; [X,Z]=at() }
  const floor=walkTop(X,Z,deckHeight(X,Z,p.track),h,.05);
  let eye=outside ? max(under ? -Infinity : floor+.34,c.y+pivot+.14*k-back*Math.tan(pitch)) : c.y+1.64-.6*c.low;
  if (p.track && !p.track.bridge) eye=min(eye,floor+4.36);
  if (p.water!=null) eye=under ? max(min(eye,p.water-.25),deepSea(X,Z) ? seaBed(X,Z)+.3 : deckHeight(X,Z,null)+.3) : max(eye,p.water+.4);
  hub.camera.position.set(X,eye,Z);
  const sway=hub.aimSway;
  hub.camera.rotation.set(max(-1.5,min(1.5,pitch+(sway?.y||0))),-p.yaw-(sway?.x||0),0,'YXZ');
  p.inside=!outside;
  if (p.aiming || p.aim>0 && !p.moving && !p.task && !p.hang) p.heading=p.yaw;
  // Aiming moves in; a sprint opens the view a little.
  const zoom=(1+.3*k)*(1-.085*c.fov);
  if (hub.camera.zoom!==zoom) { hub.camera.zoom=zoom; hub.camera.updateProjectionMatrix() }
  p.camMoving=!still;
  underwater(under && eye<p.water);
  hub.poseDriver(p,h,outside);
  hub.holdView?.()
}
// Green-blue light while the camera is under the surface.
function underwater(on) {
  if (!tint) {
    if (!on) return;
    tint=document.createElement('div');
    tint.style.cssText='position:fixed;inset:0;z-index:3;pointer-events:none;background:linear-gradient(#1f8a930c,#0a3f5238)';
    document.body.append(tint)
  }
  if (tint.hidden===on) tint.hidden=!on
}

// Whether the player on foot still has something in motion, so that the
// frame loop must go on.
function walkerActive() {
  const p=walker;
  if (!p) { underwater(false); return false }
  return !!(p.task || p.boarding || p.air || p.roll || p.landing>0 || p.buffer || p.speed || p.vx || p.vz || p.aimK && !p.aiming ||
    !hub.flat && p.camMoving || p.stamina<1 || p.breath<1 || p.drawY!==p.y || hub.speed || hub.airborne && !hub.hover ||
    p.water!==null && p.y!==p.water-FLOAT || p.hang && p.y!==p.hang.top-HANG)
}

export { walker, boardingRange, streetRange, outsideCoupe, accessibleFromCar, exitSpot, vehicleNear, toggleVehicle, walkKey, walkStep, walkCamera, walkerActive };
