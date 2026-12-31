import { lookAway, lookFar } from './faraway.js';
import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, cos, key, max, nearest, sin } from '../core/network.js';
import { T, activeCells, camera, col, renderer, scene, shells } from './world.js';
import { low } from '../core/graphics.js';
import { cityOutline, farUniforms, horizon, selectScenery } from './panorama.js';
import { selectFields } from './monument.js';
import { openShelves, selectShells, shelve, unshelve } from './shellpool.js';
Object.assign(hub,{shelve,unshelve});
openShelves();
import { parked, parkedCars } from './streets.js';
import { harbour, mirrorCamera } from './harbour.js';
import { rinconcillo } from '../districts/rinconcillo.js';
import { sunlight } from './daylight.js';
import { streetKinds, buildStreetCars, makeSkin } from './streetcars.js';
import { ridersOf } from './crew.js';
import { trafficCars, loosen } from './traffic.js';
import { solidBox, solidLists } from '../core/roam.js';
import { drop, flow, roadWidth } from './lanes.js';
register({ get nearStreetCar() { return nearStreetCar }, get boardStreetCar() { return boardStreetCar }, get board() { return board } });
register({ get fleetGroups() { return fleetGroups }, get localCars() { return localCars }, get collectCars() { return collectCars }, set collectCars(v) { collectCars = v }, get nearbyCars() { return nearbyCars }, set nearbyCars(v) { nearbyCars = v }, get viewFrustum() { return viewFrustum }, get viewProjection() { return viewProjection } });

// Cars in the car parks of El Rinconcillo and La Concha.
rinconcillo.parking(parked);

// Store each transform once, independently of streamed meshes. Each view
// picks its own visible instances, including the sun and the six cube faces.
const fleetGroups = new Map(), localCars = [];
function placeCar(c) {
  const {x,z,a}=c, id=key(x,z);
  if (!fleetGroups.has(id)) fleetGroups.set(id,[]);
  fleetGroups.get(id).push(c);
  const m=new T.Matrix4().makeRotationY(-a);
  const grade=(u,v)=>(elevation(x+u,z+v)-elevation(x-u,z-v))/2;
  m.elements[1]=grade(cos(a),sin(a));
  m.elements[9]=grade(-sin(a),cos(a));
  const y=elevation(x,z)+.002;
  m.setPosition(x,y,z);
  c.matrix=m;
  c.color=col(c.paint);
  c.bounds=new T.Sphere(new T.Vector3(x,y+.84,z),2.85)
}
// Along the kerb they point the way the traffic goes on that side.
function faceTraffic(c) {
  const h=nearest(c.x,c.z), s=h?.s;
  if (!s || h.dist>roadWidth(s)/2+3.2) return;
  const u=(s.X-s.x)/s.d, v=(s.Z-s.z)/s.d, along=sin(c.a)*u-cos(c.a)*v;
  if (abs(along)<.94) return;
  const way=flow(s) || ((c.z-s.z)*u-(c.x-s.x)*v>0 ? 1 : -1);
  if (along*way<0) c.a+=PI
}
for (const c of parkedCars) {
  faceTraffic(c);
  const k=streetKinds[c.kind];
  if (k.fixed) c.paint=k.coat;
  placeCar(c)
}
// For the districts that load after this one.
hub.standCar=c=>{ const k=streetKinds[c.kind]; if (k.fixed) c.paint=k.coat; placeCar(c) };
buildStreetCars(scene,256);
const streetDraws=[...new Set(streetKinds.flatMap(k=>[k.batch,k.far]))];

// The player's own car: one of the everyday models in a common paint, new
// on every spawn.
const EVERYDAY=[0,1,2,3,4,5];
const PAINTS=[0xf2f2ef,0xf2f2ef,0xb9bec4,0x8d939a,0x1c1f24,0x1c1f24,0xb3191f,0x1f4e9a,0x2d6e9e,0x2f5d3a,0xe0b21a,0xd46a1c,0x6d2433];
function randomCar() {
  const i=EVERYDAY[Math.floor(Math.random()*EVERYDAY.length)], kind=streetKinds[i];
  const paint=kind.fixed ? kind.livery.getHex() : PAINTS[Math.floor(Math.random()*PAINTS.length)];
  hub.carKind=i;
  hub.carPaint.value.set(paint);
  wearSkin(kind,paint)
}
hub.randomCar=randomCar;

// The space a car took is free again. Out of the lists too, a little later: they
// may be being read right now.
function clearSolid(c) {
  const o=c.solid;
  if (!o) return;
  const lists=solidLists(o.p);
  o.p.fill(1e7);
  c.solid=null;
  setTimeout(()=>{ for (const l of lists) { const i=l.indexOf(o); if (i>=0) l.splice(i,1) } })
}

// A parked car the player, or a car flung at it, runs into comes off its
// spot: it leaves the parked fleet and slides on as a loose traffic body.
// Returns that body so the caller can knock it.
function unpark(c) {
  const group=fleetGroups.get(key(c.x,c.z));
  group?.splice(group.indexOf(c),1);
  const i=localCars.indexOf(c);
  if (i>=0) localCars.splice(i,1);
  clearSolid(c);
  const kind=streetKinds[c.kind], paint=kind.fixed && kind.livery ? kind.livery.getHex() : c.paint;
  for (const b of streetDraws) b.userData.cars.length=0;
  const body=loosen(c.kind,paint,c.x,c.z,c.a);
  hub.carMoved?.(c,body);
  return body
}
hub.parkedNear=()=>localCars.slice();
hub.unpark=unpark;

// Nearest vehicle to a walking player, by distance to its footprint: a
// parked street car, a car in traffic (its driver is thrown out) or a
// police or army unit on the ground (src says which).
function nearStreetCar(px,pz,range) {
  let best=null;
  const consider=(c,src,hw,hl)=>{
    const dx=px-c.x, dz=pz-c.z, u=dx*cos(c.a)+dz*sin(c.a), v=dz*cos(c.a)-dx*sin(c.a);
    const d=Math.hypot(max(0,abs(u)-hw),max(0,abs(v)-hl));
    if (d<range && (!best || d<best.d)) best={car:c,d,src}
  };
  for (const c of localCars) consider(c,'parked',.95,streetKinds[c.kind].length/2);
  const level=hub.walker?.y;
  for (const c of trafficCars) if (!c.dead && (level==null || c.level==null || abs(level-c.level)<2.2) && abs(c.roll||0)<.3 && c.y<.3) consider(c,'traffic',.95,streetKinds[c.kind].length/2);
  for (const u of hub.police?.units || []) if (!u.dying && u.y-elevation(u.x,u.z)<3) consider(u,'unit',u.hw,u.hl);
  return best
}

// What the player was driving, left where it stands when they take another
// vehicle: a police or army type as an empty unit, a street car as a body.
function leaveBehind(prev) {
  if (prev.craft) hub.leaveCraft(prev.craft,prev);
  else if (prev.type) hub.police?.park(prev.type,prev.x,prev.z,prev.a);
  else loosen(prev.kind,prev.paint,prev.x,prev.z,prev.a,prev.deck)
}
const current=()=>({x:hub.x,z:hub.z,a:hub.angle,paint:hub.carPaint.value.getHex(),kind:hub.carKind ?? 1,type:hub.vehicleType || null,craft:hub.craft || null,deck:hub.carPassage || null});
// Wear a police or army model (no wheels to spin).
function wearModel(type) {
  hub.dropCraft?.();
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.hover=null;
  const obj=hub.police.vehicleModel(type);
  obj.userData.wheels=[]; obj.userData.paint=new T.Color();
  hub.carSkin=obj; hub.car.add(obj); hub.car.scale.set(1,1,1);
}
function board(found) {
  const c=found.car;
  if (found.src==='craft') {
    const prev=current();
    hub.dropCraft();
    hub.boardCraft(c);
    leaveBehind(prev);
    return
  }
  if (found.src==='parked') return boardStreetCar(c);
  // What flies or floats is handled by play/craft.js, whoever it was.
  const T=found.src==='unit' && hub.police.TYPES[c.type];
  if (T && (T.air || T.sea)) {
    const prev=current();
    hub.police.takeUnit(c);
    hub.dropCraft();
    hub.boardCraft(hub.adoptCraft(c.type,c.x,c.z,c.a));
    leaveBehind(prev);
    return
  }
  const prev=current();
  hub.x=c.x; hub.z=c.z; hub.angle=c.a;
  if (found.src==='traffic') {
    const i=trafficCars.indexOf(c);
    if (i>=0) trafficCars.splice(i,1);
    drop(c);
    hub.carPassage=c.deck || null;
    const kind=streetKinds[c.kind], paint=c.color.getHex();
    hub.vehicleType=null; hub.carKind=c.kind;
    hub.carPaint.value.set(paint);
    wearSkin(kind,paint);
    // Someone at the wheel gets dragged out and runs off.
    if (!c.loose) {
      // Everybody inside gets out, each by their own side.
      (c.crew || []).filter(who=>!who.dead).slice(0,6).forEach((who,i)=>{
        const s=(who.seat%2 ? 1 : -1)*(kind.wide/2+.85), l=(i>>1)*1.1, npc=hub.ejectDriver?.(c.x+cos(c.a)*s-sin(c.a)*l,c.z+sin(c.a)*s+cos(c.a)*l,who);
        if (npc && !who.seat && !kind.fixed) hub.street?.say(npc,'stolen')
      });
      c.crew=null;
      hub.police?.crime('jack')
    }
  } else {
    hub.police.takeUnit(c);
    if (c.type==='patrol') {
      const kind=streetKinds[c.kind];
      hub.vehicleType=null; hub.carKind=c.kind;
      hub.carPaint.value.set(kind.coat);
      wearSkin(kind,kind.coat)
    } else {
      hub.vehicleType=c.type; hub.carKind=8;
      wearModel(c.type);
      if (hub.police.TYPES[c.type].air) {
        hub.hover={top:45,climb:10};
      }
    }
  }
  leaveBehind(prev);
  for (const b of streetDraws) b.userData.cars.length=0
}

// Swap places: the player's detailed car takes the street car's spot and
// paint, and the street car becomes the previous car, left where it was.
function boardStreetCar(c) {
  const kind=streetKinds[c.kind];
  const prev=current();
  // The car left behind is the player's previous one, undamaged.
  hub.carMoved?.(c,null);
  c.hp=c.fuse=undefined;
  const group=fleetGroups.get(key(c.x,c.z));
  group?.splice(group.indexOf(c),1);
  clearSolid(c);
  hub.x=c.x; hub.z=c.z; hub.angle=c.a;
  // Keep the colour the street car showed: its paint, or its fixed livery.
  hub.carPaint.value.set(kind.fixed && kind.livery ? kind.livery : c.paint);
  hub.carKind=c.kind;
  wearSkin(kind,kind.fixed && kind.livery ? kind.livery : c.paint);
  hub.vehicleType=null;
  // Out of a police or army vehicle the parked spot is not refilled.
  if (prev.type) {
    const i=localCars.indexOf(c);
    if (i>=0) localCars.splice(i,1);
    leaveBehind(prev);
    for (const b of streetDraws) b.userData.cars.length=0;
    return
  }
  c.x=prev.x; c.z=prev.z; c.a=prev.a; c.paint=prev.paint; c.kind=prev.kind;
  const left=streetKinds[c.kind];
  if (left.fixed) c.paint=left.coat;
  c.solid=solidBox(c.x,c.z,left.wide,left.length,c.a,'vehicle');
  placeCar(c);
  for (const b of streetDraws) b.userData.cars.length=0
}

// Drive the model you got into, with the player at the wheel
// (vehicle/driver.js) and whoever goes with them in the other seats.
function wearSkin(kind,paint) {
  hub.dropCraft?.();
  hub.vehicleType=null; hub.hover=null;
  hub.car.userData.slim=kind.helmet ? kind : null;
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.carSkin=makeSkin(kind,[].concat(hub.passenger || []).filter(who=>who.seat<kind.body.seats.length));
  // Only these player skins are made for one use. Police models are
  // pooled, and their geometry and livery textures are shared.
  hub.carSkin.addEventListener('removed',retireSkin);
  hub.car.add(hub.carSkin);
  hub.carSkin.userData.paint.set(paint)
}

function retireSkin() {
  this.removeEventListener('removed',retireSkin);
  riders.crews.delete(this.userData.crew);
  for (const material of this.userData.body.material) material.dispose()
}

// Someone gets in or out: the same car again with the new crew.
hub.rewear=()=>{ if (!hub.vehicleType && streetKinds[hub.carKind]?.body) wearSkin(streetKinds[hub.carKind],hub.carPaint.value.clone()) };

function collectCars(k,r) {
  localCars.length=0;
  for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
    const group=fleetGroups.get(k+i*10000+j);
    if (group) localCars.push(...group)
  }
}

// Everyone riding in the traffic (scene/crew.js).
const riders=ridersOf(scene,camera);
// Both views of each model own their geometry (batchOf clones it). Grow
// only when a view actually needs more slots. Three cannot resize an
// uploaded attribute in place, so release the old buffers and VAOs first.
function growBatch(batch) {
  function bigger(attribute) {
    const data=new Float32Array(attribute.array.length*2);
    data.set(attribute.array);
    return new T.InstancedBufferAttribute(data,attribute.itemSize).setUsage(T.DynamicDrawUsage)
  }
  batch.dispose();
  batch.geometry.dispose();
  batch.instanceMatrix=bigger(batch.instanceMatrix);
  batch.instanceColor=bigger(batch.instanceColor);
  batch.userData.drive=bigger(batch.userData.drive);
  batch.geometry.setAttribute('drive',batch.userData.drive)
}
function draw(batch,c,drive) {
  if (batch.count===batch.instanceMatrix.count) growBatch(batch);
  const i=batch.count++;
  batch.userData.cars[i]=c;
  batch.setMatrixAt(i,c.matrix);
  batch.setColorAt(i,c.color);
  drive ? batch.userData.drive.setXYZW(i,drive.x,drive.y,drive.z,drive.w) : batch.userData.drive.setXYZW(i,0,0,0,0);
  const u=batch.userData;
  u.changed=true;
  if (i<u.from) u.from=i;
  u.to=i
}
// Which of a kind's two batches a car goes in. Always measured from the player's
// view, so that shadow and reflection match; a zoomed view reaches further, and
// a band of a few metres keeps a car on the limit from flickering.
let plainFrom=45;
function batchFor(c) {
  const kind=streetKinds[c.kind], d=c.bounds.center.distanceTo(camera.position);
  c.plain=d>(c.plain ? plainFrom-4 : plainFrom);
  return c.plain ? kind.far : kind.batch
}
function nearbyCars(eye,frustum) {
  plainFrom=(low ? 32 : 45)*max(1,.613/Math.tan(camera.fov*PI/360));
  for (const batch of streetDraws) {
    batch.count=0;
    batch.userData.changed=false;
    batch.userData.from=Infinity
  }
  for (const c of localCars) {
    if (!frustum.intersectsSphere(c.bounds)) continue;
    const batch=batchFor(c);
    if (batch.userData.cars[batch.count]===c) batch.count++;
    else draw(batch,c)
  }
  // Moving traffic shares the parked cars' batches and changes every frame.
  const main=eye===camera;
  if (main) riders.begin();
  for (const c of trafficCars) {
    if (!frustum.intersectsSphere(c.bounds)) continue;
    const kind=streetKinds[c.kind];
    draw(batchFor(c),c,c.drive);
    if (!main || !c.crew || c.dead || c.bounds.center.distanceToSquared(camera.position)>95**2) continue;
    for (const who of c.crew) riders.seat(who,kind.body.seats[who.seat],c.matrix,who.seat ? null : kind.body.grip,-c.drive.y*2.2,!!kind.helmet)
  }
  if (main) riders.end();
  for (const batch of streetDraws) {
    batch.visible=batch.count>0;
    if (!batch.userData.changed) continue;
    for (const attr of [batch.instanceMatrix,batch.instanceColor,batch.userData.drive]) {
      const {from,to}=batch.userData;
      attr.addUpdateRange(from*attr.itemSize,(to-from+1)*attr.itemSize);
      attr.needsUpdate=true
    }
  }
}

const viewFrustum = new T.Frustum(), viewProjection = new T.Matrix4();
const prepare = scene.onBeforeRender = (renderer,scene,eye) => {
  lookFar(camera,renderer.domElement.height);
  viewProjection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  viewFrustum.setFromProjectionMatrix(viewProjection);
  for (const part of harbour.children) selectScenery(part.geometry,viewFrustum);
  selectFields(eye,viewFrustum,eye===sunlight);
  hub.selectWalls?.(camera,viewFrustum);
  // Only the picture itself shows the shells; the bay and the paint of the
  // car reflect the plain volumes in their place.
  const own=eye===camera;
  farUniforms.own.value=own;
  farUniforms.fogDensity.value=scene.fog.density;
  selectShells(shells,viewFrustum,own);
  for (const shell of shells.values()) if (shell?.visible)
    for (const m of shell.children) m.visible=own && viewFrustum.intersectsBox(m.geometry.boundingBox);
  if (eye!==sunlight) {
    selectScenery(horizon.geometry,viewFrustum,horizon);
    selectScenery(cityOutline.geometry,viewFrustum,cityOutline)
  }
  if (eye===mirrorCamera) return;
  for (const cell of activeCells.values())
    for (const m of cell.children) m.visible=viewFrustum.intersectsBox(m.geometry.boundingBox);
  nearbyCars(eye,viewFrustum)
};

// The passes behind the picture (shadows, reflections) choose what to draw in
// the same way, but do not wake what the story hangs from the main one.
scene.onAfterRender=lookAway;
hub.asides=0; // extra views drawn since the last picture
hub.drawAside=eye=>{
  hub.asides++;
  const all=scene.onBeforeRender;
  scene.onBeforeRender=prepare;
  renderer.render(scene,eye);
  scene.onBeforeRender=all
};

export { fleetGroups, localCars, collectCars, nearbyCars, viewFrustum, viewProjection };
