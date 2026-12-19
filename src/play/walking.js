import { hub, register } from '../core/hub.js';
import { $, PI, abs, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { floorAt, freeSpot, resolveMove, walkTop } from '../core/roam.js';
import { carPassage, deckHeight, roadName, trackClearance } from '../core/roadworks.js';
register({ get walker() { return walker }, set walker(v) { walker = v }, get boardingRange() { return boardingRange }, get outsideCoupe() { return outsideCoupe }, set outsideCoupe(v) { outsideCoupe = v }, get accessibleFromCar() { return accessibleFromCar }, set accessibleFromCar(v) { accessibleFromCar = v }, get exitSpot() { return exitSpot }, set exitSpot(v) { exitSpot = v }, get toggleVehicle() { return toggleVehicle }, set toggleVehicle(v) { toggleVehicle = v }, get walkStep() { return walkStep }, set walkStep(v) { walkStep = v }, get walkCamera() { return walkCamera }, set walkCamera(v) { walkCamera = v } });

// x, z, angle and the driving camera belong to the coupe, even when its
// driver is on the other side of town.
let walker = null;
const boardingRange = 4.6;

function outsideCoupe(X,Z) {
  const u = (X-hub.x)*cos(hub.angle)+(Z-hub.z)*sin(hub.angle);
  const v = (Z-hub.z)*cos(hub.angle)-(X-hub.x)*sin(hub.angle);
  return max(0,abs(u)-1)**2 + max(0,abs(v)-2.23)**2 > .32**2
}

function accessibleFromCar(X,Z) {
  const d = hypot(X-hub.x,Z-hub.z);
  if (d > boardingRange) return false;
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

function toggleVehicle(recall=false) {
  if (hub.action?.interior.position || (recall && hub.action?.locked)) return;
  if (hub.mode) return;
  if (walker) {
    const street=recall ? null : hub.nearStreetCar?.(walker.x,walker.z,2.6);
    const own=hypot(walker.x-hub.x,walker.z-hub.z);
    const ownBox=hypot(max(0,abs((walker.x-hub.x)*cos(hub.angle)+(walker.z-hub.z)*sin(hub.angle))-1),max(0,abs((walker.z-hub.z)*cos(hub.angle)-(walker.x-hub.x)*sin(hub.angle))-2.23));
    if (street && (own>boardingRange || street.d<ownBox)) hub.board(street);
    else if (!recall && !accessibleFromCar(walker.x,walker.z)) {
      hub.teleportNotice('Walk up to the car or press R to return');
      return
    }
    walker=null;
    hub.camera.zoom=1; hub.camera.updateProjectionMatrix();
    hub.camAngle=hub.angle;
    hub.near=roadName(hub.x,hub.z,carPassage)
  } else {
    if (abs(hub.speed)>3) {
      hub.teleportNotice('Stop the car to get out');
      return
    }
    const spot=exitSpot();
    if (!spot) {
      hub.teleportNotice('No room to get out here');
      return
    }
    const yaw=atan2(hub.x-spot.x,spot.z-hub.z);
    const pitch=atan2(deckHeight(hub.x,hub.z,carPassage)-deckHeight(spot.x,spot.z,carPassage)-.92,hypot(hub.x-spot.x,hub.z-spot.z));
    walker={...spot,yaw,pitch,heading:yaw,thirdPerson:true,stride:0,moving:false,jump:0,vj:0,air:false};
    if (hub.action?.home.inPorch(walker)) {
      walker.yaw=walker.heading=-1.502;
      walker.pitch=-.07;
    }
    hub.near=roadName(spot.x,spot.z,spot.track);
    $('keys').style.opacity=1;
    hub.moved=0
  }
  hub.speed=hub.steer=hub.orbit=0;
  hub.resetEngine();
  hub.setBrake(false);
  hub.drag=hub.overview=null;
  hub.keys={};
  hub.updateControls();
  hub.invalidate()
}

function walkStep(dt) {
  const p=walker;
  if(p.air || hub.keys.shift || hub.keys.j || hub.keys[' ']) p.crouched=false;
  if (p.aim>0) p.aim-=dt;
  p.aimK=(p.aimK||0)+((p.aiming ? 1 : 0)-(p.aimK||0))*min(1,dt*9);
  if (p.aiming) p.aim=max(p.aim||0,.3);
  const forward=Number(!!hub.keys.w)-Number(!!hub.keys.s), side=Number(!!hub.keys.d)-Number(!!hub.keys.a);
  const turn=Number(!!(hub.keys.arrowright || hub.keys.e))-Number(!!(hub.keys.arrowleft || hub.keys.q));
  const tilt=Number(!!hub.keys.arrowup)-Number(!!hub.keys.arrowdown);
  p.yaw+=turn*dt*1.95;
  p.pitch=max(-1.35,min(1.35,p.pitch+tilt*dt*1.4));
  p.moving=false;
  // Feet height: p.y. Space or J jumps; in the air the player can land on
  // cars, walls, kerbs and roof edges up to a mantle above the feet.
  const deck=deckHeight(p.x,p.z,p.track);
  if (p.y===undefined) p.y=floorAt(p.x,p.z,deck);
  if ((hub.keys[' '] || hub.keys.j) && !p.air) { p.vj=4.6; p.air=true }
  const reach=p.air ? 1.25 : .45;
  let ground=walkTop(p.x,p.z,deck,p.y,.05);
  if (p.air || p.y>ground+.02) {
    p.air=true;
    p.vj-=13*dt;
    p.y+=p.vj*dt;
    ground=walkTop(p.x,p.z,deck,p.y,p.vj<0 ? reach : .05);
    if (p.y<=ground && p.vj<=0) { p.y=ground; p.vj=0; p.air=false }
  } else p.y=ground;
  p.jump=p.y-deck;
  if (!forward && !side) return;
  const step=dt*(p.crouched ? 1.32 : hub.keys.shift && !p.aiming ? 6.2 : 2.45)*(1-.5*p.aimK)/hypot(side,forward);
  const dx=step*(side*cos(p.yaw)+forward*sin(p.yaw));
  const dz=step*(side*sin(p.yaw)-forward*cos(p.yaw));
  // Slide along the parked car when approaching its side at an angle.
  for (let i=0; i<3; i++) {
    const lift=max(0,p.y-deck+(p.air ? reach-.45 : 0));
    const hit=resolveMove(p.x+(i===2 ? 0 : dx),p.z+(i===1 ? 0 : dz),0,false,true,p.track,lift);
    if (!hit || p.y-deck<1.2 && !outsideCoupe(hit.x,hit.z) && abs(deckHeight(hit.x,hit.z,hit.track)-deckHeight(hub.x,hub.z,carPassage))<2) continue;
    const distance=hypot(hit.x-p.x,hit.z-p.z), next=deckHeight(hit.x,hit.z,hit.track);
    const top=walkTop(hit.x,hit.z,next,p.y,reach);
    // A raised floor too high to step onto is a wall, not a roof to walk under.
    if (distance<.00001 || top-p.y>reach || floorAt(hit.x,hit.z,next)-p.y>reach) continue;
    p.heading=atan2(hit.x-p.x,p.z-hit.z);
    p.x=hit.x; p.z=hit.z;
    p.track=hit.track || null;
    // Step up onto what is within reach; walk off edges and fall.
    if (top>p.y) { p.y=top; if (p.vj<0) { p.vj=0; p.air=false } }
    else if (top<p.y-.45) p.air=true;
    else if (!p.air) p.y=top;
    p.jump=p.y-next;
    p.moving=true;
    p.stride+=distance*3.4;
    hub.moved+=distance;
    break
  }
}

function walkCamera() {
  const p=walker, h=p.y ?? deckHeight(p.x,p.z,p.track);
  const pitch=p.thirdPerson ? min(.42,max(-1.15,p.pitch)) : p.pitch;
  const k=p.aimK||0, dist=4.2-2.4*k;
  let distance=p.thirdPerson ? trackClearance(p.x,p.z,p.yaw,dist*cos(pitch),p.track) : 0;
  if (distance && (p.x-hub.x)**2+(p.z-hub.z)**2<7**2) {
    // Keep the outside camera on the player's side when backing into
    // the parked car. Fall back to eye level if there is no space.
    for (let d=.15;d<=distance;d+=.15) {
      if (outsideCoupe(p.x-sin(p.yaw)*d,p.z+cos(p.yaw)*d)) continue;
      distance=d-.15;
      break
    }
  }
  const outside=distance>1 && !hub.action?.home.inPorch(p);
  const back=outside ? distance : 0;
  // Over-the-shoulder: shift the camera right so the character sits left.
  let lat=outside ? .7 : 0;
  if (lat) { const c=trackClearance(p.x,p.z,p.yaw-PI/2,lat+.25,p.track); if (c<lat+.25) lat=max(0,c-.25) }
  const X=p.x-sin(p.yaw)*back+cos(p.yaw)*lat, Z=p.z+cos(p.yaw)*back+sin(p.yaw)*lat;
  const floor=walkTop(X,Z,deckHeight(X,Z,p.track),h,.05);
  let eye=outside ? max(floor+.55,h+1.34-.14*k-back*Math.tan(pitch)) : h+1.66;
  if(p.crouched) eye=max(floor+.48,eye-.59);
  if (p.track && !p.track.bridge) eye=min(eye,floor+4.36);
  hub.camera.position.set(X,eye,Z);
  hub.camera.rotation.set(pitch,-p.yaw,0,'YXZ');
  if (p.aiming || p.aim>0 && !p.moving) p.heading=p.yaw;
  const zoom=1+.3*k;
  if (hub.camera.zoom!==zoom) { hub.camera.zoom=zoom; hub.camera.updateProjectionMatrix() }
  hub.poseDriver(p,h,outside)
}

export { walker, boardingRange, outsideCoupe, accessibleFromCar, exitSpot, toggleVehicle, walkStep, walkCamera };
