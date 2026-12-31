import { hub, looks, register } from '../core/hub.js';
import { cityReady, loadStage, opening } from '../loading.js';
import { elevation, elevations, gridWidth, south as southElevations, southDepth, southZ } from '../core/terrain.js';
import { $, PI, abs, atan2, cos, hypot, max, min, nearest, routes, sin } from '../core/network.js';
import { freeSpot, insideBuilding, overWater, resolveMove, standHeight } from '../core/roam.js';
import { getOption, setOption } from '../core/save.js';
import { reload, save as spareMemory } from '../core/thrift.js';
import { applyGraphics, limit, releaseSceneCache, resetSamples, resize, sampleFrame, showQuality } from '../core/graphics.js';
import { deckHeight, projectRoad, roadName, roadSlope, trackClearance } from '../core/roadworks.js';
import { coastPath, landPaths, localRoutes, outlinePath, ownAreas, routePath, seaPath } from './paths.js';
import { updatePeds } from '../scene/pedestrians.js';
import { Inkwell, send } from '../scene/inkwell.js';
import { trigger, cycleWeapon, selectGroup, detonate, wheelKey, wheelMove, wheelStep, aimClick } from '../scene/gunplay.js';
import { accessibleFromCar, boardingRange, toggleVehicle, vehicleNear, walkCamera, walkerActive, walkKey, walkStep } from './walking.js';
import { tyreEffects, effectsLive } from '../scene/tyres.js';
import { setTyres, deceleration, downshift, gearLabel, maxKmh, powertrain, resetEngine, updateSound } from '../vehicle/engine.js';
import { streetKinds } from '../vehicle/kinds.js';
import { groundOf } from '../roads/unpaved.js';
register({ get x() { return x }, set x(v) { x = v }, get z() { return z }, set z(v) { z = v }, get angle() { return angle }, set angle(v) { angle = v }, get camAngle() { return camAngle }, set camAngle(v) { camAngle = v }, get speed() { return speed }, set speed(v) { speed = v }, get steer() { return steer }, set steer(v) { steer = v }, get near() { return near }, set near(v) { near = v }, get mode() { return mode }, set mode(v) { mode = v }, get view() { return view }, set view(v) { view = v }, get keys() { return keys }, set keys(v) { keys = v }, get overview() { return overview }, set overview(v) { overview = v }, get spawn() { return spawn }, set spawn(v) { spawn = v }, get reset() { return reset }, set reset(v) { reset = v }, get moved() { return moved }, set moved(v) { moved = v }, get drag() { return drag }, set drag(v) { drag = v }, get orbit() { return orbit }, set orbit(v) { orbit = v }, get flight() { return flight }, set flight(v) { flight = v }, get playerPosition() { return playerPosition }, set playerPosition(v) { playerPosition = v }, get playerHeading() { return playerHeading }, set playerHeading(v) { playerHeading = v }, get playing() { return playing }, set playing(v) { playing = v }, get toggleFlight() { return toggleFlight }, set toggleFlight(v) { toggleFlight = v }, get fly() { return fly }, set fly(v) { fly = v }, get clickOrigin() { return clickOrigin }, set clickOrigin(v) { clickOrigin = v }, get lookAround() { return lookAround }, set lookAround(v) { lookAround = v }, get releaseMouse() { return releaseMouse }, set releaseMouse(v) { releaseMouse = v }, get braking() { return braking }, set braking(v) { braking = v }, get turningCamera() { return turningCamera }, set turningCamera(v) { turningCamera = v }, get setBrake() { return setBrake }, set setBrake(v) { setBrake = v }, get drive() { return drive }, set drive(v) { drive = v }, get render() { return render }, set render(v) { render = v }, get chaseCamera() { return chaseCamera }, set chaseCamera(v) { chaseCamera = v }, get mapCanvas() { return mapCanvas }, get mapX() { return mapX }, set mapX(v) { mapX = v }, get mapZ() { return mapZ }, set mapZ(v) { mapZ = v }, get contours() { return contours }, set contours(v) { contours = v }, get getContours() { return getContours }, set getContours(v) { getContours = v }, get drawMap() { return drawMap }, set drawMap(v) { drawMap = v }, get mapHome() { return mapHome }, get atlasView() { return atlasView }, set atlasView(v) { atlasView = v }, get pins() { return pins }, set pins(v) { pins = v }, get gps() { return gps }, set gps(v) { gps = v }, get miniX() { return miniX }, set miniX(v) { miniX = v }, get miniZ() { return miniZ }, set miniZ(v) { miniZ = v }, get miniAngle() { return miniAngle }, set miniAngle(v) { miniAngle = v }, get setText() { return setText }, set setText(v) { setText = v }, get hud() { return hud }, set hud(v) { hud = v }, get updateMini() { return updateMini }, set updateMini(v) { updateMini = v }, get updateControls() { return updateControls }, set updateControls(v) { updateControls = v }, get closeMenu() { return closeMenu }, set closeMenu(v) { closeMenu = v }, get menu() { return menu }, set menu(v) { menu = v }, get changeCamera() { return changeCamera }, set changeCamera(v) { changeCamera = v }, get frameId() { return frameId }, set frameId(v) { frameId = v }, get last() { return last }, set last(v) { last = v }, get hudTime() { return hudTime }, set hudTime(v) { hudTime = v }, get dirty() { return dirty }, set dirty(v) { dirty = v }, get stopFrames() { return stopFrames }, set stopFrames(v) { stopFrames = v }, get wake() { return wake }, set wake(v) { wake = v }, get invalidate() { return invalidate }, set invalidate(v) { invalidate = v }, get frame() { return frame }, set frame(v) { frame = v }, get places() { return places }, get mapPosition() { return mapPosition }, set mapPosition(v) { mapPosition = v }, get chosen() { return chosen }, set chosen(v) { chosen = v }, get mapDrag() { return mapDrag }, set mapDrag(v) { mapDrag = v }, get mapHelp() { return mapHelp }, get zoomAtlas() { return zoomAtlas }, set zoomAtlas(v) { zoomAtlas = v }, get toastTimer() { return toastTimer }, set toastTimer(v) { toastTimer = v }, get teleportNotice() { return teleportNotice }, set teleportNotice(v) { teleportNotice = v }, get clearTarget() { return clearTarget }, set clearTarget(v) { clearTarget = v }, get targetAt() { return targetAt }, set targetAt(v) { targetAt = v }, get placeMarker() { return placeMarker }, set placeMarker(v) { placeMarker = v }, get chooseTarget() { return chooseTarget }, set chooseTarget(v) { chooseTarget = v }, get teleport() { return teleport }, set teleport(v) { teleport = v } });

// Vertical state: the car's height, its vertical speed and whether it is in
// the air. cy is null until the car is next placed on the ground.
// burnLevel eases the burnout in and out: it builds while W is held with S
// or Space at a standstill, and fades as the car pulls away on W.
let vAng = 0, burnT = 0, launch = 0, burning = false, burnLevel = 0, slipNow = 0, burnShake = 0;
// The rear grip and the handbrake's extra yaw ease in and out, so a drift
// starts and ends progressively instead of snapping.
let gripNow = 30, handK = 0;
let dirt = 1, underT = 1;
let cy = null, vy = 0, airborne = false, airPitch = 0, sunk = false;
register({ get cy() { return cy }, set cy(v) { cy = v }, get vy() { return vy }, set vy(v) { vy = v }, get airborne() { return airborne }, set airborne(v) { airborne = v } });
// The body on its springs: roll, pitch and heave, each with its speed. The
// wheels stay on the road while the body leans, dips and settles.
const body = {roll: 0, pitch: 0, heave: 0, vr: 0, vp: 0, vh: 0};
let sideways = 0, wheelTurn = 0, spinRear = 0, spinFront = 0;
// What the player drives now (vehicle/kinds.js).
const car = () => streetKinds[hub.carKind ?? 0];
// What the screen shows, eased: the slope under the car and the camera's.
let shownPitch = 0, shownBank = 0, shownGrade = 0, shownTime = 0, shownStep = 0, shoulderShift = 0, shownRush = 0;
const GRAVITY = 14;
let jammed = 0;
const roomFor = (X, Z, a) => {
  const m=resolveMove(X,Z,a,false,false,hub.carPassage,0);
  return m && !m.track && hypot(m.x-X,m.z-Z)<.02 && !insideBuilding(X,Z,elevation(X,Z)+.5)
};
function unwedge(way) {
  if (hub.carPassage) return;
  // Free the way the driver is asking for: a step in that direction is enough.
  for (const d of [.3,.5]) if (roomFor(x+sin(angle)*d*way,z-cos(angle)*d*way,angle)) { x+=sin(angle)*d*way; z-=cos(angle)*d*way; speed=way; return }
  for (const r of [0,.3,.6,1,1.5,2.2]) for (const turn of [0,.15,-.15,.35,-.35,.6,-.6]) for (let k=0;k<(r ? 12 : 1);k++) {
    const X=x+r*sin(k*PI/6), Z=z-r*cos(k*PI/6), a=angle+turn;
    if (!roomFor(X,Z,a) || ![1,-1].some(w => [.4,.9].every(d => roomFor(X+sin(a)*d*w,Z-cos(a)*d*w,a)))) continue;
    x=X; z=Z; angle=vAng=a; speed=0;
    return
  }
}
// Hits wear the engine down: a tired one smokes and pulls less until the car
// is mended at the workshop or changed for another.
let wear = 100, wornKind = -1, smokeT = 0;
// How hard the camera is still shaking from a hit.
let kick = 0;
hub.jolt = v => {
  if (v>14) hub.emit('rattle');
  kick = min(1, max(kick, (v-3)/18));
  if (v > 5 && !hub.police?.god) wear = max(0, wear-(v-5)*1.9)
};
register({ get wear() { return wear }, set wear(v) { wear = v }, get course() { return speed ? vAng : angle }, set course(v) { vAng = v } });
// Shoved by another car (scene/traffic.js): moved and turned as far as the
// walls allow. False when something solid stopped it.
hub.shiftCar = (dx, dz, turn) => {
  const a=angle+turn, lift=hub.carPassage || cy===null ? 0 : max(0,cy-deckHeight(x+dx,z+dz,null));
  const to=resolveMove(x+dx,z+dz,a,false,false,hub.carPassage,lift);
  if (!to || hypot(to.x-x-dx,to.z-z-dz)>.5) return false;
  x=to.x; z=to.z; angle=a; vAng+=turn;
  if (hub.walker) cy=null;
  invalidate();
  return !to.contact
};
let x, z, angle, camAngle, speed, steer, near, mode = '',
  view = 0,
  keys = {};

let overview = null;

// Every fresh spawn puts the player in a random street model and paint;
// R (keep) only returns the same car to the road.
function spawn(X = -660, Z = -1050, a, look, keep = false) {
  if (!keep || hub.craft) hub.randomCar?.();
  near = nearest(X, Z, true);
  x = near.x;
  z = near.z;
  let s = near.s;
  angle = camAngle = a ?? atan2(s.X - s.x, s.z - s.Z);
  speed = steer = 0;
  cy = null;
  airborne = false;
  sunk = false;
  for (const k in body) body[k] = 0;
  if (!keep) wear = 100;
  hub.carPassage=null;
  resetEngine();
  if (X === -660) x += 1.95;
  if (X === -660 && cos(angle) < 0) angle = camAngle = angle + PI;
  let clear = freeSpot(x, z, angle);
  if (!clear) {
    clear = freeSpot(near.x, near.z, angle)
  }
  if (clear) {
    x = clear.x;
    z = clear.z;
    hub.carPassage=clear.track || null;
    near = roadName(x,z,hub.carPassage)
  }
  hub.lastChunk = null;
  if (hub.walker) {
    hub.walker=null;
    updateControls()
  }
  overview = look ?? null;
  if (overview !== null) camAngle = overview;
  closeMenu()
}

function reset() {
  if (hub.craft) return hub.resetCraft();
  if (hub.carPassage) {
    const hit=projectRoad(x,z,hub.carPassage,3);
    if (hit) {
      const {dx,dz}=hit.part, yaw=atan2(dx,-dz);
      angle=yaw+(cos(angle-yaw)<0 ? PI : 0);
      return teleport({x:x-dz*hit.offset,z:z+dx*hit.offset,track:hub.carPassage})
    }
  }
  near = nearest(x, z, true);
  let s = near.s,
    a = atan2(s.X - s.x, s.z - s.Z);
  spawn(near.x, near.z, a + (cos(angle - a) < 0 ? PI : 0), undefined, true)
}
let moved = 0;
let drag = null,
  orbit = 0;
// Looking up and down from the car (mouse), for drive-by aiming.
let carPitch = 0, dragY = 0;
// The atlas and minimap follow whichever mode is active, including when
// the flight controls are suspended behind the atlas.
let flight = null;
function playerPosition() { return flight ? hub.camera.position : hub.walker || {x,z} }
function playerHeading() { return flight ? -flight.yaw : hub.walker?.yaw ?? angle }
function playing() { return !mode || mode==='flight' }

function toggleFlight() {
  if (hub.action?.locked || hub.story?.active) return teleportNotice('Termina la acción antes de volar');
  if (flight) {
    const p=hub.camera.position, yaw=-flight.yaw;
    const spot=freeSpot(p.x,p.z,yaw,false,flight.track);
    if (!spot) {
      teleportNotice('No hay sitio para el coche · Vuela a tierra');
      return
    }
    const adjusted=hypot(spot.x-p.x,spot.z-p.z);
    flight = null;
    hub.walker = null;
    document.body.classList.remove('flying','hideFlightHUD');
    $('flightHelp').hidden=true;
    hub.car.visible=true;
    angle=yaw;
    updateControls();
    teleport(spot);
    if (adjusted>1) teleportNotice('Coche en zona libre a '+Math.round(adjusted)+' m');
    return
  }
  closeMenu();
  document.body.classList.add('flying');
  $('flightHelp').hidden=false;
  hub.car.visible=false;
  speed = steer = 0;
  resetEngine();
  setBrake(false);
  if (hub.driver) hub.driver.visible=false;
  const rotation = new hub.T.Euler().setFromQuaternion(hub.camera.quaternion, 'YXZ');
  flight = {yaw: rotation.y, pitch: rotation.x, pointerY: 0, track:hub.walker ? hub.walker.track : hub.carPassage};
  mode = 'flight';
  updateControls()
}

function fly(dt,now,force) {
  const p = hub.camera.position, f = flight;
  const axis = (plus, minus) => Number(!!keys[plus]) - Number(!!keys[minus]);
  f.yaw += axis('arrowleft','arrowright') * dt * 1.6;
  f.pitch = max(-1.555, min(1.555, f.pitch + axis('arrowup','arrowdown') * dt * 1.3));
  const side = axis('d','a'), forward = axis('w','s'), up = axis('e','q');
  const step = dt * (keys.shift ? 55 : 11) / max(1, hypot(side,forward,up));
  p.x += step * (side*cos(f.yaw) - forward*sin(f.yaw));
  p.z -= step * (side*sin(f.yaw) + forward*cos(f.yaw));
  const q=projectRoad(p.x,p.z,f.track);
  if (!q || q.s===0 || q.s===q.track.length) f.track=null;
  else if (q.track.bridge ? p.y>=q.y-.2 : !q.part.span && p.y<q.y+5.2) f.track=q.track;
  const groundHeight = deckHeight(p.x,p.z,f.track);
  p.y = max(groundHeight + .4, p.y + step*up);
  if (f.track && !f.track.bridge && q.part.span) p.y=min(p.y,groundHeight+4.96);
  if (!f.track) p.y=max(.4,p.y);
  hub.camera.rotation.set(f.pitch,f.yaw,0,'YXZ');
  hub.refresh(p.x,p.z);
  hub.sky.position.copy(p);
  hub.updateLight(p.x,p.z,groundHeight);
  hub.districtReflect.value = false;
  // The driving shader normally paints a contact shadow beneath the car.
  hub.sunUniforms.carOrigin.value.set(50000,0,50000);
  hub.car.visible = false;
  hub.updateBay(p.x,p.z,-f.yaw);
  hub.post.draw(hub.scene,hub.camera);
  if (!$('flightHelp').hidden && (force || now-hudTime>65 || !Object.keys(keys).length)) {
    setText('flightPosition','X ' + p.x.toFixed(1) + ' · Z ' + p.z.toFixed(1) +
      ' · Altura ' + (p.y-groundHeight).toFixed(1) + ' m');
    updateMini(p.x,p.z,-f.yaw);
    hudTime=now
  }
}

// A click opts into continuous mouse look. Keep ordinary dragging for
// touchscreens, embedded pages and browsers which decline pointer lock.
let clickOrigin=null;
// Mouse and sound settings, from the pause menu.
const mouse={k:Number(getOption('mouse')) || 1, flip:getOption('flip')==='on'};
hub.volume=getOption('volume')===null || getOption('volume')===undefined ? 1 : Number(getOption('volume'));
$('mouseK').value=mouse.k; $('volume').value=hub.volume; $('flip').setAttribute('aria-pressed',String(mouse.flip));
$('mouseK').oninput=e=>{ mouse.k=Number(e.target.value); setOption('mouse',mouse.k) };
$('volume').oninput=e=>{ hub.volume=Number(e.target.value); if (hub.master) hub.master.gain.value=hub.volume; setOption('volume',hub.volume) };
$('flip').onclick=()=>{ mouse.flip=!mouse.flip; $('flip').setAttribute('aria-pressed',String(mouse.flip)); setOption('flip',mouse.flip ? 'on' : 'off') };
function lookAround(dx,dy) {
  dx*=mouse.k; dy*=mouse.k*(mouse.flip ? -1 : 1);
  if (flight || hub.walker) {
    const p=flight || hub.walker, limit=flight ? 1.555 : 1.42;
    // Slow the look in proportion to the zoom (aiming, sniper scope).
    const zoom=flight ? 1 : min(1,Math.tan(hub.camera.fov*PI/360)/hub.camera.zoom/Math.tan(31.5*PI/180));
    p.yaw+=dx*(flight ? -.004 : .005*zoom);
    p.pitch=max(-limit,min(limit,p.pitch-dy*.004*zoom))
  } else {
    overview=null;
    lookIdle=0;
    orbit+=dx*.008;
    carPitch=max(hub.hover ? -.95 : -.3,min(1.15,carPitch-dy*.004))
  }
  invalidate()
}
function releaseMouse() {
  clickOrigin=drag=null;
  orbit=carPitch=0;
  if (document.pointerLockElement) document.exitPointerLock()
}

document.addEventListener('mousemove',e=>{
  if (hub.wheel) wheelMove(e.movementX,e.movementY);
  else if (document.pointerLockElement && playing()) lookAround(e.movementX,e.movementY)
});
document.addEventListener('pointerlockchange',()=>{
  clickOrigin=drag=null;
  if (document.pointerLockElement) {
    autoTry=false;
    if (!playing() || document.hidden) return releaseMouse();
    invalidate()
  } else {
    orbit=carPitch=0;
    invalidate()
  }
});
document.addEventListener('pointerlockerror',()=>{
  if (autoTry) return autoTry=false;
  teleportNotice('No se puede capturar el ratón · Arrastra para mirar')
});
// The mouse is captured by default. Browsers need a user gesture, so any
// key press asks again until the player releases it with Esc.
// Not in a browser driven by a script: it would take the pointer away from
// whoever is using the computer.
const mayLock=!navigator.webdriver;
let wantLock=true, autoTry=false;
function autoLock() {
  if (!mayLock || !wantLock || hub.admin?.open || !playing() || opening || document.hidden || document.pointerLockElement) return;
  const canvas=$('game');
  if (!canvas.requestPointerLock) return;
  autoTry=true;
  try { canvas.requestPointerLock()?.catch?.(()=>{}) } catch { /* needs a gesture */ }
}
document.addEventListener('keydown',autoLock,true);
document.addEventListener('pointerdown',()=>{ wantLock=true },true);
document.addEventListener('click',()=>setTimeout(autoLock),true);
const setAim = on => {
  const w=hub.walker;
  if (!w) return;
  if (on && !w.aiming && hub.weapon) aimClick();
  w.aiming=on
};
document.addEventListener('mousedown',e=>{
  if (!playing() || hub.action?.interior.position) return;
  if (e.button===2) { setAim(true); if (!hub.walker && document.pointerLockElement && !flight) hub.altFire?.() }
  // Shoot on mousedown: while the right button aims, a left press is a
  // chorded button and fires no pointerdown.
  else if (e.button===0 && document.pointerLockElement && !flight) trigger(true)
},true);
document.addEventListener('mouseup',e=>{ if (e.button===2) setAim(false); else if (e.button===0) trigger(false) },true);
window.addEventListener('blur',()=>{ setAim(false); trigger(false); wheelKey(false) });
let wheelAt=0;
document.addEventListener('wheel',e=>{
  if (!playing() || flight) return;
  const now=performance.now();
  if (now-wheelAt<120 || !e.deltaY) return;
  wheelAt=now;
  (hub.wheel ? wheelStep : cycleWeapon)(e.deltaY>0 ? 1 : -1)
},{passive:true});
{
  const canvas=$('game');
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.onpointerdown = e => {
    if (!playing() || e.button!==0) return;
    // With the mouse captured a click shoots; the view stays where it is.
    if (document.pointerLockElement) return;
    clickOrigin=e.pointerType==='mouse' ? e : null;
    drag = e.clientX;
    dragY = e.clientY;
    canvas.setPointerCapture(e.pointerId)
  };
  canvas.onpointermove = e => {
    if (drag===null || document.pointerLockElement) return;
    if (clickOrigin && hypot(e.clientX-clickOrigin.clientX,e.clientY-clickOrigin.clientY)>4) clickOrigin=null;
    lookAround(e.clientX-drag,e.clientY-dragY);
    drag=e.clientX;
    dragY=e.clientY
  };
  canvas.onpointerup = async e => {
    if (clickOrigin?.pointerId!==e.pointerId || drag===null || !mayLock || !canvas.requestPointerLock) return;
    clickOrigin=null;
    try { await canvas.requestPointerLock() }
    catch { /* pointerlockerror provides the fallback hint */ }
  };
  canvas.onlostpointercapture = () => {
    clickOrigin=drag=null;
    if (document.pointerLockElement) return;
    orbit = carPitch = 0;
    invalidate()
  }
}

let braking=false, turningCamera=false, lookBack=false, lookIdle=0;
function setBrake(on) {
  braking=on;
  hub.lampStrength.value=on ? 1 : 0
}

function groundHeight() {
  const base=deckHeight(x,z,hub.carPassage);
  if (hub.carPassage) return base;
  const h=standHeight(x,z,base,cy ?? base);
  // A car that ends up in open water sinks to its roof.
  if (!overWater(x,z)) return h;
  return (elevation(x,z)<.1 ? 0 : h)-1.15
}

function drive(dt, updateRoad=true) {
  let D=car().drive;
  if (wear<45) D={...D,power:D.power*.6,pull:D.pull*.75,top:D.top*.8};
  const back=!!(keys.s || keys.arrowdown), gas=!!(keys.w || keys.arrowup), hand=!airborne && !!keys[' '], brake=!airborne && back;
  let input = Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
  // The wheel turns over a fraction of a second, slower at speed.
  const response=(input ? 9 : 11)/(1+abs(speed)*.02);
  steer += (input-steer)*min(1,dt*response);
  if (abs(input-steer)<.001) steer=input;
  if (cy===null) {
    cy=groundHeight();
    vy=0;
    airborne=false
  }
  const grade=airborne || sunk ? 0 : roadSlope(x,z,angle,4,hub.carPassage);
  // The wheels only push, brake and steer on the ground; in the air the car
  // keeps its momentum.
  const flying=speed, v0=abs(speed);
  const burn=!airborne && !sunk && gas && (back || hand) && v0<2;
  if (burnT && !burn && gas && !back && !hand && burnT>=.4) launch=1;
  burnT=burn ? burnT+dt : 0;
  // Spin up over a third of a second; let go of the brake on W and the rear
  // keeps spinning for a moment while the car pulls away.
  burnLevel=burn ? min(1,burnLevel+dt*3) : max(0,burnLevel-dt*(gas && !airborne ? 1.6 : 4));
  burning=burnLevel>0;
  // The handbrake only locks the rear wheels: above walking pace the car
  // slides on them rather than stopping short.
  powertrain(dt,grade,gas && !sunk,brake,hand && v0<=6,D);
  if (hand && v0>6) speed-=Math.sign(speed)*min(abs(speed),D.brake*.34*dt);
  if (launch>0) {
    if (gas && !brake && speed>=0 && !airborne) speed+=launch*2.2*dt;
    launch=max(0,launch-dt)
  }
  if (burn) speed*=.8;
  burnShake=burnLevel ? Math.sin(performance.now()*.09)*.01*burnLevel*(burn ? 1 : .6) : 0;
  if (airborne) {
    // Over a crest the nose follows the way the car falls.
    speed=flying*(1-.03*dt);
    airPitch+=(max(-.6,min(.45,Math.atan(vy/max(8,abs(speed)))*Math.sign(speed || 1)))-airPitch)*min(1,dt*1.5);
    hub.deceleration=0
  }
  setBrake(!airborne && !!(hand || brake && speed>.2 || gas && speed<-.2));
  // Steering: a turning circle at a crawl, then whatever the tyres hold.
  // Beyond that the front washes wide.
  // Beaten earth holds less than asphalt, and a loose rear takes longer to catch.
  if (!(underT-=1)) { underT=8; const n=hub.carPassage ? null : nearest(x,z); dirt=n && n.dist<n.s.w*.5+.6 && groundOf(n.s)==='earth' ? .8 : 1 }
  const v=abs(speed), hold=D.grip*1.42*dirt;
  const yawRate=min(v*D.turn,hold/max(1,v)*(brake && v>12 ? .86 : 1));
  const before=angle;
  if (burn) angle+=steer*.8*dt;
  handK+=((hand ? 1 : 0)-handK)*min(1,dt*(hand ? 6 : 2.5));
  if (!burn && !airborne) angle+=steer*Math.sign(speed)*yawRate*(1+(v>5 ? 1.25 : .3)*handK)*dt;
  // Slip angle: the velocity direction vAng lags the heading while the rear is loose.
  const wrap=a=>atan2(sin(a),cos(a));
  if (airborne || burn || v<2.5 && !hand || abs(wrap(angle-vAng))>2.2) { if (!airborne) vAng=angle; gripNow=26 }
  else {
    // Tyres line the car up with its nose; locked or overloaded ones let the
    // rear step out. Better tyres let go later and catch sooner.
    const loose=D.grip/9.2*dirt;
    let grip=26;
    if (hand && v>6) grip=1.5*loose;
    else if (abs(steer)>.9 && v>19*loose) grip=max(3.2,11-(v-19*loose)*.3)*(gas ? .85 : 1);
    const sl=wrap(angle-vAng);
    if (grip<26 && steer*sl<0 && abs(sl)>.08) grip*=2.4;
    // Losing grip takes a fraction of a second, finding it again about one.
    gripNow+=(grip-gripNow)*min(1,dt*(grip>gripNow ? 2.2 : 9));
    grip=gripNow;
    vAng+=wrap(angle-vAng)*min(1,dt*grip);
    const sl2=wrap(angle-vAng);
    if (abs(sl2)>1.45) vAng=angle-Math.sign(sl2)*1.45;
    if (abs(sl2)>.05) {
      speed*=1-min(.7,abs(sl2))*.95*dt
    }
  }
  slipNow=airborne || burn ? 0 : abs(wrap(angle-vAng));
  // Sideways pull on the body, for its lean.
  sideways=airborne ? 0 : max(-D.grip*1.2,min(D.grip*1.2,wrap(angle-before)/dt*speed));
  // Pushed into a corner so that neither gear moves it: ease it out.
  jammed=(gas || brake) && !airborne && !burn && abs(speed)<.6 ? jammed+dt : 0;
  if (jammed>.5) { jammed=0; unwedge(gas ? 1 : -1) }
  if (speed !== 0) {
    const advance = speed * dt / Math.sqrt(1 + grade * grade);
    const X = x + sin(vAng) * advance,
      Z = z - cos(vAng) * advance;
    const lift = hub.carPassage ? 0 : cy-deckHeight(X,Z,null);
    let result = resolveMove(X,Z,angle,false,false,hub.carPassage,lift);
    // A car coming down beside a building hits its wall rather than passing in.
    if (result && airborne && !result.track && insideBuilding(result.x,result.z,cy)) result = {x, z, contact: true};
    // At a kerb of water or the end of a deck, slip along it if there is room.
    if (!result && !airborne) for (const side of [.5,-.5,1,-1]) {
      const slip=resolveMove(x+sin(vAng+side)*advance*.8,z-cos(vAng+side)*advance*.8,angle,false,false,hub.carPassage,lift);
      if (slip) { result={...slip,contact:true}; break }
    }
    if (!result) { if (v>2.5) hub.bang?.(v,x,z); speed = 0 }
    else {
      if (result.contact) {
        // Keep the part of the speed that runs along the wall and bring the
        // nose round to follow it. Only a square hit stops the car.
        const mx=result.x-x, mz=result.z-z, went=hypot(mx,mz);
        const progress = (mx * sin(vAng) - mz * cos(vAng)) / advance;
        if (progress>.35 && v>3) hub.emit('scrape',v);
        if (progress>.1 && went>1e-5) {
          speed *= min(.997, went/abs(advance));
          const along=atan2(mx,-mz)+(speed<0 ? PI : 0);
          vAng=along;
          // Never into a second wall: that would wedge the car.
          const nose=angle+max(-2.6*dt,min(2.6*dt,wrap(along-angle))), fit=resolveMove(result.x,result.z,nose,false,false,hub.carPassage,lift);
          if (fit && hypot(fit.x-result.x,fit.z-result.z)<.06) angle=nose
        } else if (v>5) speed*=-.14;
        else {
          // At a crawl the push off the wall is longer than the step itself:
          // look a little further to see whether the way is open.
          const way=Math.sign(speed)*.35, far=resolveMove(x+sin(vAng)*way,z-cos(vAng)*way,angle,false,false,hub.carPassage,lift);
          if (!far || ((far.x-x)*sin(vAng)-(far.z-z)*cos(vAng))/way<.4) speed=0
        }
        const lost=v-(speed*flying>0 ? abs(speed) : 0);
        if (lost>2.5) hub.bang?.(lost,x,z);
        if (abs(speed) < .1 && !(gas || back)) speed = 0
      }
      x = result.x;
      z = result.z;
      hub.carPassage=result.track || null;
      if (updateRoad) near=roadName(x,z,hub.carPassage)
    }
  }
  vertical(dt,grade);
  suspend(dt,D);
  if (gas || brake || input || keys.q || keys.e || drag !== null) overview = null;
  // The view swings back behind the car a moment after the mouse rests,
  // unless the driver is aiming out of the window.
  lookIdle+=dt;
  if (lookIdle>1.4 && abs(speed)>4 && !hub.weapon && (orbit || carPitch)) {
    orbit=wrap(orbit)*Math.exp(-dt*2.6);
    carPitch*=Math.exp(-dt*2.6);
    if (abs(orbit)<.002 && abs(carPitch)<.002) orbit=carPitch=0
  }
  if (!!keys.b!==lookBack) { lookBack=!lookBack; camAngle+=PI }
  if (wornKind!==hub.carKind) { wornKind=hub.carKind; wear=100 }
  if (wear<45 && (smokeT-=dt)<0) {
    smokeT=wear<20 ? .06 : .14;
    const nose=car().length*.36;
    hub.smoke?.(x+sin(angle)*nose,(cy ?? 0)+car().high*.62,z-cos(angle)*nose,false,wear<20 ? .55 : .32)
  }
  let target = overview ?? (angle + (lookBack ? PI : 0) + orbit + ((keys.e ? 1 : 0) - (keys.q ? 1 : 0)) * 1.28);
  const diff=atan2(sin(target - camAngle),cos(target - camAngle));
  turningCamera=abs(diff)>.00008;
  camAngle=turningCamera ? camAngle+diff*min(1,dt*(slipNow>.15 ? 4.5 : input ? 12 : 9)) : target;
  wheelTurn=-steer*min(.56,D.turn*2.6*max(.32,min(1,yawRate/max(.05,v*D.turn))));
  spinFront-=speed*dt/car().shape.r;
  spinRear-=(hand && v>6 && !airborne ? 0 : burnLevel ? speed+(max(speed,30)-speed)*burnLevel : speed)*dt/car().shape.r;
  moved += abs(speed) * dt;
  {
    const amount=max(burnLevel,slipNow>.14 ? min(1,(slipNow-.1)*1.8) : 0);
    setTyres(burnLevel>.05,amount);
    {
      const rear=[], ca=cos(angle), sa=sin(angle);
      if (amount>0) for(const [wx,,wz] of car().body.wheels) if (wz>=0) rear.push([x+wx*ca-wz*sa, z+wx*sa+wz*ca]);
      tyreEffects(dt,rear,deckHeight(x,z,hub.carPassage)+.02,angle,amount,max(.5,abs(speed)*dt+.3),burnLevel>.05)
    }
  }

}

// Helicopters (hub.hover, from the vehicle the player took):
// W/S fly forward and back, A/D turn, E climbs and Q goes down.
function hoverDrive(dt, updateRoad) {
  const {top, climb} = hub.hover;
  if (cy===null) { cy=groundHeight(); vy=0 }
  const ground=groundHeight();
  const fwd=Number(!!(keys.w || keys.arrowup))-Number(!!(keys.s || keys.arrowdown));
  let input=Number(!!(keys.d || keys.arrowright))-Number(!!(keys.a || keys.arrowleft));
  steer+=(input-steer)*min(1,dt*6);
  const up=Number(!!keys.e)-Number(!!keys.q);
  const flying=cy>ground+.3;
  speed+=((flying ? fwd*top*(keys.shift ? 1.6 : 1) : 0)-speed)*min(1,dt*(fwd ? .9 : .6));
  vy+=(up*climb-vy)*min(1,dt*2.5);
  if (!flying && vy<0) vy=0;
  angle+=steer*1.4*dt;
  vAng=angle;
  const X=x+sin(angle)*speed*dt, Z=z-cos(angle)*speed*dt;
  if (!insideBuilding(X,Z,cy) && !insideBuilding(X,Z,cy+2)) { x=X; z=Z }
  else speed*=-.3;
  cy=max(ground,cy+vy*dt);
  if (cy<=ground+.02 && vy<=0) { cy=ground; vy=0 }
  airborne=cy>ground+.3;
  // Lean into the flight a little, like the real thing.
  airPitch+=((-speed/top)*.25-airPitch)*min(1,dt*3);
  hub.carPassage=null;
  if (updateRoad) near=roadName(x,z,null);
  slipNow=0; burning=false; burnLevel=0;
  let target=overview ?? (angle+orbit);
  if (fwd || input || up) overview=null;
  const diff=atan2(sin(target-camAngle),cos(target-camAngle));
  turningCamera=abs(diff)>.00008;
  camAngle=turningCamera ? camAngle+diff*min(1,dt*6) : target;
  moved+=abs(speed)*dt
}

// A car rolling with nobody in it still turns its wheels.
hub.rollWheels = d => { spinFront-=d/car().shape.r; spinRear-=d/car().shape.r };

// The body's springs: it rolls out of a bend, dips under braking, squats when
// pulling away and settles after a bump or a landing.
function suspend(dt,D) {
  const spring=(p,v,to,k,d)=>{ body[v]+=((to-body[p])*k-body[v]*d)*dt; body[p]+=body[v]*dt };
  const slow=max(-D.brake,min(D.brake,airborne ? 0 : deceleration));
  spring('roll','vr',sideways/D.grip*.044*D.soft,95/D.soft,9.5);
  spring('pitch','vp',-slow*.0036*D.soft,95/D.soft,9);
  spring('heave','vh',airborne ? .05*D.soft : 0,150/D.soft,11);
  body.heave=max(-.11,min(.09,body.heave))
}

// Follow the ground, leave it over crests, kerbs and ramps and land on the
// springs. Decks (bridges, tunnels, ramps) keep the car on.
function vertical(dt,grade) {
  const ground=groundHeight();
  const water=!hub.carPassage && overWater(x,z);
  if (sunk && !water) sunk=false;
  if (hub.carPassage) {
    cy=ground;
    vy=speed*grade;
    airborne=false;
    return
  }
  if (!airborne) {
    if (ground < cy+vy*dt-.06) {
      airborne=true;
      airPitch=Math.atan(grade)
    } else {
      // Kerbs and bumps reach the body through the springs.
      if (ground-cy>.04 && abs(speed)>3) body.vh-=min(.5,(ground-cy)*3.5);
      cy=ground;
      vy=speed*grade/Math.sqrt(1+grade*grade);
      return
    }
  }
  vy-=GRAVITY*dt;
  cy+=vy*dt;
  if (cy>ground) return;
  const impact=-vy;
  cy=ground;
  airborne=false;
  if (water) {
    // Into the sea: the car goes down and stays there until R recovers it.
    vy=speed=0;
    if (!sunk) { hub.emit('sinkCar'); teleportNotice('El coche se ha hundido') }
    sunk=true;
    return
  }
  vy=speed*grade;
  if (impact>2) hub.emit('suspension',impact);
  if (impact>2) body.vh-=min(1.6,impact*.17);
  if (impact>7) {
    // A hard landing costs speed, and is heard.
    speed*=max(.6,1-(impact-7)*.035);
    hub.bang?.(impact*1.3,x,z)
  }
}

let shownLean=0;
// Still rocking on its springs?
const settling = () => abs(body.vr)+abs(body.vp)+abs(body.vh)>.004 || kick>0;

function render() {
  if (hub.lost) return;
  if (hub.cinema?.set) return hub.cinema.render();
  if (hub.action?.interior.position && !hub.cinema?.covers) return hub.action.interior.render();
  const px=hub.walker?.x ?? x, pz=hub.walker?.z ?? z;
  hub.refresh(px,pz);
  const altitude=cy ?? deckHeight(x,z,hub.carPassage), groundHeight=hub.walker ? deckHeight(px,pz,hub.walker.track) : altitude;
  hub.scene.fog.color.setHex(groundHeight>95 ? 0x929f9d : 0xb8cdd8);
  const now=performance.now(), dt=shownStep=min(.1,(now-shownTime)/1000);
  shownTime=now;
  const pitchTarget = airborne ? airPitch : Math.atan(roadSlope(x,z,angle,2,hub.carPassage));
  shownPitch += (pitchTarget-shownPitch)*min(1,dt*(airborne ? 7 : 16));
  const craft=hub.craft, pitch = craft ? craft.pitch : shownPitch;
  const bankTarget = airborne ? shownBank : Math.atan(roadSlope(x,z,angle+PI/2,1.6,hub.carPassage));
  shownBank += (bankTarget-shownBank)*min(1,dt*(airborne ? 5 : 16));
  // Two wheels lean into the bend.
  const lean = !craft && !hub.vehicleType && car().lean && !airborne ? Math.atan(sideways/9.8)*.85 : 0;
  shownLean += (lean-shownLean)*min(1,dt*7);
  const bank = craft ? craft.roll : shownBank-shownLean;
  hub.reversing.value=speed<-.1 ? 1 : 0;
  hub.car.position.set(x, altitude + .01, z);
  hub.car.rotation.set(pitch, -angle, bank, 'YXZ');
  if (hub.driver) hub.driver.visible=false;
  if (hub.carSkin) {
    const skin=hub.carSkin.userData, empty=!!hub.walker;
    for (const part of hub.coupeParts) part.visible=false;
    if (skin.drive) {
      skin.drive.set(spinFront,wheelTurn,empty ? 0 : braking ? 1 : speed<-.1 ? -1 : 0,empty ? 0 : hub.sunUniforms.lampK.value);
      skin.sway.set(body.roll+burnShake,body.pitch,body.heave);
      // Whoever goes with her; she is seated by vehicle/dashboard.js.
      skin.crew.visible=!empty;
      skin.crew.rotation.set(body.pitch,0,body.roll);
      skin.crew.position.set(body.roll*.38,body.heave,-body.pitch*.38)
    }
  }
  if (hub.cinema?.on) {
    hub.driverCamera(true);
    hub.cinema.view()
  } else if (hub.walker) {
    hub.driverCamera(true);
    walkCamera()
  } else if (!hub.driverCamera(false,carPitch)) chaseCamera(altitude);
  else if (hub.camera.zoom!==1) { hub.camera.zoom=1; hub.camera.updateProjectionMatrix() }
  hub.sky.position.copy(hub.camera.position);
  // Shadows, mirrors and picture are drawn from the same moment: place
  // everything once and not again for each of them.
  hub.scene.updateMatrixWorld();
  hub.scene.matrixWorldAutoUpdate=false;
  hub.drawCrowd?.();
  try {
    hub.updateLight(px,pz,groundHeight);
    hub.updateBay(px,pz,hub.walker?.yaw ?? camAngle);
    if (hub.walker && (x-px)**2+(z-pz)**2>=120**2) hub.resetProbe();
    // From inside the car the reflections are close by and follow each frame.
    // From outside only shop windows show them, and a face now and then does.
    // It waits while the shadows or the mirror of the sea are being drawn, but
    // not for ever.
    else {
      probeTurn++;
      const inside=view>1 && !hub.walker, turn=inside ? 1 : hub.post.lean ? 8 : 4;
      if (!hub.probeReady || probeTurn>=turn && (!hub.asides || probeTurn>=turn*2)) { probeTurn=0; hub.reflectSurroundings() }
    }
    hub.post.draw(hub.scene,hub.camera)
  } finally { hub.scene.matrixWorldAutoUpdate=true }
}
let probeTurn=0;

// Police and army vehicles are bigger: the camera sits further back and
// higher, centred on them.
const VEHICLE_CAM = {tank: [12, 6], heli: [14, 6.5], gunship: [14, 6.5], swat: [10, 4.6], jeep: [10, 4.6]};
const shoulderTarget = () => hub.vehicleType ? 0 : (hub.driveBy || 0)*2.2;
function chaseCamera(altitude) {
  let dist = [7.25, 9.5][view], height = [3.15, 5.6][view];
  const big = hub.craft?.kind.cam || VEHICLE_CAM[hub.vehicleType];
  if (big) { dist = big[0]*(view ? 1.25 : 1); height = big[1]*(view ? 1.25 : 1) }
  // Speed opens the lens and lets the car run a little ahead.
  const rush=min(1,max(0,abs(speed)-8)/48)*(hub.hover ? 0 : 1);
  shownRush+=(rush-shownRush)*min(1,shownStep*2.2);
  if (shownRush>.001 || hub.camera.zoom!==1) {
    const zoom=1-.17*shownRush-.13*(hub.craft?.burn || 0);
    if (abs(hub.camera.zoom-zoom)>.0005) { hub.camera.zoom=zoom; hub.camera.updateProjectionMatrix() }
  }
  dist*=1+.05*shownRush;
  // Looking down from a helicopter, the camera rises over it so
  // the ground below shows.
  const down = hub.hover ? max(0,-carPitch)/.95 : 0;
  if (down) { dist *= 1-.3*down; height *= 1+2.2*down }
  if (hub.carPassage && !hub.carPassage.bridge) {
    dist=min(dist,6.6);
    height=min(height,view ? 3.65 : 2.84)
  }
  let clearance=trackClearance(x,z,camAngle,dist,hub.carPassage,altitude+height-1);
  // The garden across the street projects beyond the building footprint.
  if (x < -158 && x > -173 && abs(z-2500.4)<5 && sin(camAngle)<-.5)
    clearance=min(clearance,max(1,(-158-x)/-sin(camAngle)));
  let tilt = Math.atan2(height - 1.6, clearance) - Math.atan2(height - 1.6, dist);
  dist = clearance;
  // Drive-by: over the shoulder of the arm out of the window, so it shows.
  const shoulder=shoulderTarget();
  shoulderShift = abs(shoulder-shoulderShift)<.005 ? shoulder : shoulderShift+(shoulder-shoulderShift)*min(1,shownStep*5);
  const cx = x - sin(camAngle) * dist + cos(camAngle) * shoulderShift,
    cz = z + cos(camAngle) * dist + sin(camAngle) * shoulderShift;
  // The camera ignores the ground under a car in the air, and eases back to it.
  shownGrade += ((airborne ? 0 : roadSlope(x,z,camAngle,8,hub.carPassage))-shownGrade)*min(1,shownStep*(airborne ? 3 : 20));
  const grade = shownGrade;
  const floor=deckHeight(cx,cz,hub.carPassage);
  const eye = hub.carPassage ? floor+height : max(altitude + height - grade * dist, floor + 1.15);
  hub.camera.position.set(cx, eye, cz);
  hub.camera.rotation.order = 'YXZ';
  const look = big ? Math.atan((height-1.6)/dist)*.78 : hub.carPassage && !hub.carPassage.bridge ? [.164,.234][view] : [.164,.3][view];
  hub.camera.rotation.set(-look - tilt + Math.atan((altitude + height - eye) / dist) + carPitch, -
    camAngle, 0);
  // Back over the nose at a stick of bombs going off (scene/bombs.js).
  if (hub.strikeView) {
    hub.camera.position.set(x+sin(angle)*36+cos(angle)*11, altitude+15, z-cos(angle)*36+sin(angle)*11);
    hub.camera.rotation.set(-.86,-angle-PI-.16,0)
  }
  if (kick>.01) {
    const now=performance.now();
    hub.camera.rotation.x+=Math.sin(now*.071)*.022*kick;
    hub.camera.rotation.z+=Math.sin(now*.053+1)*.026*kick;
    kick*=Math.exp(-shownStep*6)
  } else kick=0;
  // Never past straight down.
  if (hub.camera.rotation.x < -1.45) hub.camera.rotation.x = -1.45
}

// Keep a small, sharp local chart instead of a 3600 x 4000 backing
// canvas. The full map draws vector roads at the current zoom level.
const mapCanvas=document.createElement('canvas');
mapCanvas.width=mapCanvas.height=1024;
// The chart shows more of the road ahead the faster the player goes.
let miniScale=1.04;
let mapX=Infinity,mapZ=Infinity,contours,southContours;
let hills=false; // the relief shows from the first climb on
// Row by row, so that it can be made in the gaps between frames.
const reliefs={};
function shadeRelief(south,upTo=Infinity) {
  const heights=south ? southElevations : elevations, rows=south ? southDepth/2 : 1560;
  const work=reliefs[south] ||= {image:new ImageData(1710,rows),row:1}, data=work.image.data, end=min(rows-1,work.row+upTo);
  for (let j=work.row; j<end; j++)
    for (let i=1; i<1709; i++) {
      const idx=2*(j*gridWidth+i), h=heights[idx]*.05;
      if (h<22) continue;
      const light=min(40,max(-22,(heights[idx+2]-heights[idx-2])*.13)), k=4*(j*1710+i);
      data[k]=196+light;
      data[k+1]=176+light;
      data[k+2]=124+light;
      data[k+3]=min(230,h*1.35)+(h%25<2 ? 32 : 0)
    }
  work.row=end;
  return end===rows-1 ? work.image : null
}
function getContours(south=false) {
  if (south ? southContours : contours) return south ? southContours : contours;
  const image=shadeRelief(south), relief=document.createElement('canvas');
  relief.width=image.width;
  relief.height=image.height;
  relief.getContext('2d').putImageData(image,0,0);
  relief.sheet=image; // for the painter, which keeps a copy of its own
  delete reliefs[south];
  if (south) southContours=relief; else contours=relief;
  return relief
}
// Both reliefs are made ahead, while there is nothing else to do.
let shading=false;
function shadeAhead() {
  if (shading || !elevations) return;
  shading=true;
  spareMemory();
  const idle=globalThis.requestIdleCallback ? fn=>requestIdleCallback(fn) : fn=>setTimeout(fn,60);
  const step=()=>{
    if (!contours) { if (shadeRelief(false,24)) getContours() }
    else if (southZ && !southContours) { if (shadeRelief(true,24)) getContours(true) }
    else return hub.gunsAhead?.();
    idle(step)
  };
  idle(step)
}
function drawMap(c,X,Z,radius,big) {
  c.fillStyle='#ead9ae';
  c.fillRect(X-radius,Z-radius,2*radius,2*radius);
  const cover=list=>{
    for (const [k,p] of list) {
      c.fillStyle=k==='beach' ? '#f6ebc6' : k==='water' ? '#8fc1c4' : k==='apron' ? '#a39f92' : '#b9c592';
      c.fill(p)
    }
  };
  cover(landPaths.slice(0,ownAreas));
  c.fillStyle='#8fc1c4';
  c.fill(seaPath);
  // The old outline of the sea ends east of Gibraltar.
  c.fillRect(8990,-9150,9000,19400);
  c.fillRect(-4800,8950,14000,1300);
  c.fillRect(-40000,10200,80000,13550);
  c.strokeStyle='#1d6f78';
  c.lineWidth=4;
  c.stroke(seaPath);
  c.fillStyle='#ead9ae';
  c.fill(coastPath);
  if (big) c.stroke(coastPath);
  cover(landPaths.slice(ownAreas));
  if (elevations && (hills||=big || elevation(X,Z)>10)) {
    if (Z-radius<10200) c.drawImage(getContours(),-10560,-9240,20520,18720);
    if (Z+radius>10800 && southZ) c.drawImage(getContours(true),-10560,southZ,20520,southDepth*6)
  }
  c.lineCap=c.lineJoin='round';
  if (big) {
    c.fillStyle='#ead9ae30';
    c.fill(outlinePath);
    c.strokeStyle='#a8428a';
    c.lineWidth=1.5/atlasView.scale;
    c.stroke(outlinePath)
  }
  const visible=radius<900 ? localRoutes(X,Z,radius) : routes;
  for (const major of [false,true]) {
    c.strokeStyle=major ? '#b3472a' : '#5d5a4c';
    for (const route of visible) if ((route.w>=9)===major) {
      c.lineWidth=big ? max(route.w,(major ? 1.33 : .65)/atlasView.scale) : major ? 9 : 4.5;
      c.stroke(routePath(route))
    }
  }
}

const mapHome = {
  scale: .0455,
  x: -300,
  z: 120
};
let atlasView = {
    ...mapHome
  },
  pins = [];

// Setting a font costs more than the rest of the small chart: keep the letter.
const north=document.createElement('canvas');
north.width=north.height=32;
{
  const c=north.getContext('2d');
  c.fillStyle='white';
  c.font='bold 26px Arial';
  c.textAlign='center';
  c.fillText('N',16,25)
}
// The next sheet of the small map, painted aside (scene/painter.js).
let sheet=null, alone=false; // no painter: it is drawn here when it is due
function askSheet(X,Z) {
  const ink=new Inkwell();
  ink.setTransform(.75,0,0,.75,512-X*.75,512-Z*.75);
  drawMap(ink,X,Z,683,false);
  const job=send(ink,1024,false);
  alone=!job;
  return job ? {job,x:X,z:Z} : null
}
// The big map moves under the finger: it is painted with a margin all around,
// and drawn again only for another scale or when the margin runs out.
const ATLAS=1300;
let atlas=null;
function atlasSheet(c,scale) {
  const edge=(ATLAS-900)/2;
  if (!atlas || atlas.scale!==scale || max(abs(atlasView.x-atlas.x),abs(atlasView.z-atlas.z))*scale>edge) {
    const canvas=atlas?.canvas || document.createElement('canvas');
    if (!atlas) canvas.width=canvas.height=ATLAS;
    atlas={canvas,scale,x:atlasView.x,z:atlasView.z};
    const g=canvas.getContext('2d',{alpha:false});
    g.setTransform(scale,0,0,scale,ATLAS/2-atlas.x*scale,ATLAS/2-atlas.z*scale);
    drawMap(g,atlas.x,atlas.z,ATLAS/2/scale,true)
  }
  c.save();
  c.setTransform(1,0,0,1,0,0);
  c.drawImage(atlas.canvas,Math.round((atlas.x-atlasView.x)*scale)-edge,Math.round((atlas.z-atlasView.z)*scale)-edge);
  c.restore()
}
let turningPage=0;
function moveAtlas() {
  turningPage||=requestAnimationFrame(()=>{ turningPage=0; gps(true); placeMarker() })
}
function gps(big = false) {
  let c = $(big ? 'big' : 'mini').getContext('2d'),
    size = big ? 900 : 420,
    scale = big ? atlasView.scale : (miniScale+=((hub.walker || flight ? 1.04 : max(.62,1.04-abs(speed)*.0105))-miniScale)*.09);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#ead9ae';
  c.fillRect(0, 0, size, size);
  c.translate(size / 2, size / 2);
  c.save();
  const {x:px,z:pz}=playerPosition(), yaw=playerHeading();
  if (!big) c.rotate(-yaw);
  c.scale(scale,scale);
  c.translate(big ? -atlasView.x : -px,big ? -atlasView.z : -pz);
  if (!big) {
    const drift=max(abs(px-mapX),abs(pz-mapZ));
    if (sheet?.job.done) {
      if (sheet.job.picture) {
        mapCanvas.getContext('2d',{alpha:false}).drawImage(sheet.job.picture,0,0);
        sheet.job.picture.close();
        mapX=sheet.x; mapZ=sheet.z
      }
      sheet=null
    }
    // The painter has the next one ready before this one runs out.
    if (drift>120 && drift<=195 && !sheet && !alone) sheet=askSheet(px,pz);
    if (drift>195 && !(sheet && drift<340)) {
      const ctx=mapCanvas.getContext('2d',{alpha:false});
      mapX=px; mapZ=pz; sheet=null;
      ctx.setTransform(.75,0,0,.75,512-mapX*.75,512-mapZ*.75);
      drawMap(ctx,mapX,mapZ,683,false);
      ctx.setTransform(1,0,0,1,0,0)
    }
    c.drawImage(mapCanvas,mapX-1024/1.5,mapZ-1024/1.5,4096/3,4096/3)
  } else {
    atlasSheet(c,scale);
    pins = [];
    const ratio = .058 / scale;
    c.font = 'bold ' + 310 * ratio + 'px Arial';
    c.textAlign = 'center';
    places.forEach(([n, X, Z], i) => {
      // Spread the labels at the tightly clustered city-centre stops.
      const offsets = {
        3: [450, -400],
        4: [-260, -140],
        5: [-680, 140],
        8: [-460, 490],
        9: [410, 120],
        10: [-70, 680],
        11: [-800, -400],
        12: [-870, 420],
        13: [0,-540],
        14: [880,-530],
        16: [-340,210],
        19: [650,0],
        20: [-550,-370],
        21: [-550,380]
      };
      if (offsets[i] && ratio > .44) {
        c.strokeStyle = '#a8428a';
        c.lineWidth = 16;
        c.beginPath();
        c.moveTo(X, Z);
        X += offsets[i][0] * ratio;
        Z += offsets[i][1] * ratio;
        c.lineTo(X, Z);
        c.stroke()
      }
      c.fillStyle = '#a8428a';
      c.beginPath();
      pins.push([X, Z, i]);
      c.arc(X, Z, 240 * ratio, 0, 7);
      c.fill();
      c.fillStyle = '#fff8e6';
      c.fillText(i + 1, X, Z + 100 * ratio)
    })
  }
  if (!big && hub.action) {
    for (const marker of [...hub.action.shops,...hub.action.patrols]) {
      c.beginPath();
      c.arc(marker.x,marker.z,10/scale,0,2*PI);
      c.fillStyle=marker.name ? '#f3bb47' : '#216aff';
      c.fill();
      c.lineWidth=3/scale;
      c.strokeStyle=marker.name ? '#42281b' : '#ff5269';
      c.stroke();
    }
  }
  hub.radarYaw = -yaw;
  hub.shopMarks?.(c,scale,big,px,pz); hub.story?.chart(c,scale,big,px,pz)
  if (hub.walker && !flight && hypot(px-x,pz-z)*scale>36) {
    c.save();
    c.translate(x,z);
    if (!big) c.rotate(yaw);
    c.scale(1/scale,1/scale);
    c.fillStyle='#0c3455';
    c.beginPath();
    c.arc(0,0,17,0,2*PI);
    c.fill();
    c.lineWidth=2;
    c.strokeStyle='#a8428a';
    c.stroke();
    c.fillStyle='#fff';
    c.textAlign='center';
    c.font='bold 21px Arial';
    c.fillText('P',0,8);
    c.restore()
  }
  c.restore();
  if (!big) {
    c.save();
    c.translate(-sin(yaw)*166,-cos(yaw)*166);
    c.fillStyle = '#0c2a31';
    c.beginPath();
    c.arc(0, 0, 23, 0, 7);
    c.fill();
    c.drawImage(north, -16, -16);
    c.restore()
  } else {
    c.translate((px - atlasView.x) * scale, (pz - atlasView.z) * scale);
    c.rotate(yaw);
    c.scale(.7, .7)
  }
  c.beginPath();
  c.moveTo(0, -29);
  c.lineTo(21, 22);
  c.lineTo(0, 13);
  c.lineTo(-21, 22);
  c.closePath();
  c.lineWidth = 6;
  c.lineJoin = 'round';
  c.strokeStyle = 'white';
  c.stroke();
  c.fillStyle = '#cf5a33';
  c.fill()
}

let miniX, miniZ, miniAngle;
function setText(id,value) {
  const element=$(id);
  if (element.textContent!==String(value)) element.textContent=value
}

// A small marker floats over the car the player can get into on foot.
let hintPoint=null;
function boardHint() {
  const el=$('boardHint'), w=hub.walker;
  let target=null;
  if (w && !mode && !hub.action?.interior.position) {
    const found=!w.task && !w.hang && !w.boarding && vehicleNear(w);
    if (found) target=[found.car.x,found.car.z,w.track];
  }
  if (target) {
    hintPoint??=new hub.T.Vector3();
    hintPoint.set(target[0],deckHeight(target[0],target[1],target[2])+2.1,target[1]).project(hub.camera);
    if (hintPoint.z<1) {
      el.style.transform='translate('+((hintPoint.x+1)/2*innerWidth)+'px,'+((1-hintPoint.y)/2*innerHeight)+'px) translate(-50%,-50%)';
      return el.hidden=false
    }
  }
  el.hidden=true
}

// The nearest town outside the municipality of Algeciras.
const towns = [['Los Barrios',-4680,-6100],['Palmones',360,-5220],['Guadarranque',2790,-5770],['Puente Mayorga',4680,-5600],
  ['Campamento',5800,-5200],['San Roque',5040,-8930],['La Línea',8190,-4000],['Santa Margarita',9450,-7200]];
function townAt(X,Z) {
  if (hub.insideTown(X,Z)) return 'Algeciras';
  if (Z>10200) return X<-5500 ? 'Aeropuerto de Tánger' : X>4600 ? 'Malabata' : hypot(X-1420,Z-15900)<430 ? 'Medina de Tánger' : 'Tánger';
  if (X>6900 && Z>-2760) return 'Gibraltar';
  let best=Infinity, name='';
  for (const [n,u,v] of towns) { const d=hypot(u-X,v-Z); if (d<best) { best=d; name=n } }
  return name
}

function hud() {
  const X=hub.walker?.x ?? x, Z=hub.walker?.z ?? z, a=hub.walker?.yaw ?? angle;
  const track=hub.walker ? hub.walker.track : hub.carPassage;
  const km = Math.round(abs(speed)*3.6), percent = Math.round(roadSlope(X,Z,a,7,track)*100);
  setText('grade',hub.craft && !hub.walker ? hub.craft.kind.name : Math.round(deckHeight(X,Z,track))+' m  ·  '+(percent>0 ? '+' : '')+percent+'%');
  const roadName = near && near.dist < near.s.w / 2 + 1.5 ? near.s.name : '';
  const landmark = places.find(([,u,v]) => (u-X)**2+(v-Z)**2<90**2);
  const waterfront = X > -490 && X < -305 && Z < -110 && Z > -830;
  const sea = !roadName && hub.seaName && elevation(X,Z)<.1 && (hub.craft || hub.walker?.water!=null) && hub.seaName(X,Z);
  setText('street', roadName || sea || (waterfront ? 'Llano Amarillo' : landmark?.[0]) ||
    (near && near.dist < 6 ? townAt(X,Z) : 'Campo a través'));
  if (hub.walker) {
    const d=hypot(X-x,Z-z);
    $('carDirection').style.transform='rotate('+(atan2(x-X,Z-z)-a)+'rad)';
    setText('carDistance',d<1000 ? Math.round(d)+' m' : (d/1000).toFixed(1)+' km');
  } else {
    setText('speed',km);
    setText('gear',!hub.craft ? gearLabel() : hub.craft.kind.boat ? '' : Math.round(cy)+' m');
  }
  updateMini(X,Z,a);
  if (!hub.walker && view===2) hub.drawCluster(km,percent);
}

function updateMini(X,Z,a) {
  shadeAhead();
  if (miniX!==X || miniZ!==Z || miniAngle!==a || hub.action?.patrols.length) {
    miniX=hub.action?.patrols.length ? undefined : X; miniZ=Z; miniAngle=a;
    gps();
    if (!flight) hub.cabinMap.needsUpdate=true
  }
}

function updateControls() {
  const walking=!!hub.walker, action=walking ? 'Subir' : 'Bajar';
  document.body.classList.toggle('walking',walking);
  document.body.classList.toggle('cockpit',!walking && view===2);
  $('vehicle').title=action+' (F)';
  $('vehicle').setAttribute('aria-label',walking ? 'Subir al coche' : 'Bajar del coche');
  $('vehicle').setAttribute('aria-pressed',String(walking));
  document.querySelector('#touch [data-key=shift]').textContent='Correr';
  document.querySelector('#touch [data-key=j]').textContent='Saltar';
  document.querySelector('#boardHint span').textContent='Subir';
  $('resume').textContent=walking ? 'Seguir a pie' : 'Seguir conduciendo';
  $('mapMe').title=flight || walking ? 'Centrar en mi posición' : 'Centrar en el coche';
  miniX=undefined
}

function closeMenu() {
  if (mode) hub.emit('navigation','menu');
  drag = null;
  orbit = carPitch = 0;
  mode = flight ? 'flight' : '';
  $('overlay').hidden = true;
  keys = {};
  invalidate()
}

function menu(m) {
  if (m==='map' && hub.action?.locked) return teleportNotice('Sal de casa o termina la acción antes de viajar');
  if (opening) return;
  if (mode === m) {
    closeMenu();
    return
  }
  releaseMouse();
  mode = m;
  stopFrames();
  keys = {};
  showQuality();
  $('overlay').hidden = false;
  $('menu').hidden = m !== 'pause';
  $('help').hidden = m !== 'controls';
  $('atlas').hidden = m !== 'map';
  $('shop').hidden = m !== 'shop';
  clearTarget();
  if (m === 'map') {
    atlasView = homeView();
    gps(true)
  }
}
$('map').onclick = $('radar').onclick = () => menu('map');
$('pause').onclick = () => menu('pause');
$('resume').onclick = $('back').onclick = $('shopLeave').onclick = closeMenu;
hub.openMenu = menu;
$('restart').onclick = () => hub.action?.locked || hub.story?.active ? closeMenu() : spawn();
$('vehicle').onclick = () => toggleVehicle();
$('returnCar').onclick = () => toggleVehicle(true);
function changeCamera() {
  if (mode) return;
  hub.emit('navigation','camera');
  if (hub.walker) hub.walker.thirdPerson=!hub.walker.thirdPerson;
  else {
    view=(view+1)%(hub.craft || hub.vehicleType || car().helmet ? 3 : 4);
    document.body.classList.toggle('cockpit',view===2);
  }
  invalidate()
}
$('cameraView').onclick=changeCamera;

window.onkeydown = e => {
  if (opening) return;
  const k=e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!mode && !e.repeat && k==='k') return hub.action?.interact();
  if (!mode && hub.action?.interior.position && ['tab','j',' ','x','c','f','r','enter'].includes(k)) return;
  if (!mode && k==='r' && hub.action?.locked) return;
  if ((k===' ' || k.startsWith('arrow')) && mode!=='pause') e.preventDefault();
  if (k==='tab' && playing() && !flight) { e.preventDefault(); if (!e.repeat) wheelKey(true); return }
  if (e.repeat) return;
  if (k==='escape' && document.pointerLockElement) { wantLock=false; return releaseMouse() }
  if (k==='m') return menu('map');
  if ((k==='g' && playing()) || (mode==='flight' && k==='escape')) return toggleFlight();
  if (mode==='flight') {
    keys[k]=true;
    if (k==='h') $('flightHelp').hidden=document.body.classList.toggle('hideFlightHUD');
    const jump={'1':[-1008,-832,.35],'2':[-633,-151,2.4],'3':[-469,80,2.4]}[k];
    if (jump) {
      const [X,Z,yaw]=jump;
      hub.camera.position.set(X,elevation(X,Z)+13,Z);
      flight.track=null;
      flight.yaw=yaw;
      flight.pitch=-.32
    }
    invalidate();
    return
  }
  if (k === 'escape' || k === 'p') {
    if (mode) closeMenu();
    else menu('pause')
  }
  else if (mode === 'map' && (k === '+' || k === '=')) zoomAtlas(1.6);
  else if (mode === 'map' && k === '-') zoomAtlas(1 / 1.6);
  else if (mode === 'map' && k === 'enter') $('go').click();
  else if (mode === 'map' && ['arrowleft','arrowright','arrowup','arrowdown','a','d','w','s'].includes(k)) {
    const step = 150 / atlasView.scale, h = 'arrowleft a arrowright d'.split(' ').indexOf(k), v = 'arrowup w arrowdown s'.split(' ').indexOf(k);
    atlasView = {...atlasView, x: atlasView.x + (h < 0 ? 0 : h < 2 ? -step : step), z: atlasView.z + (v < 0 ? 0 : v < 2 ? -step : step)};
    gps(true);
    placeMarker()
  }
  else if (k === 'v') $('sound').click();
  else if (!mode) {
    if (hub.walker) walkKey(k);
    if (k==='f' || k==='enter') {
      e.preventDefault();
      return toggleVehicle()
    }
    if (k==='r') return hub.walker ? hub.reload?.() : reset();
    if (k==='b' && hub.walker) return toggleVehicle(true);
    if (k>='1' && k<='9') return selectGroup(k-1);
    // X detonates placed sticky bombs; with none placed it shifts down.
    if (k==='x') { if (!detonate() && !hub.walker) downshift(); return }
    if (k==='c') return changeCamera();
    if (k==='h' && !hub.walker && !hub.craft) return hub.honk?.();
    keys[k]=true;
    invalidate()
  }
};
window.onkeyup = e => {
  const k=e.key.toLowerCase();
  if (k==='tab') wheelKey(false);
  if (keys[k]) {
    delete keys[k];
    invalidate()
  }
};
window.onblur = () => {
  keys={};
  releaseMouse();
  if (!mode) menu('pause')
};
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {
    releaseMouse();
    keys={};
    stopFrames()
  } else invalidate()
});
document.querySelectorAll('[data-key]').forEach(b => {
  b.onpointerdown = e => {
    b.setPointerCapture(e.pointerId);
    if (hub.walker) walkKey(b.dataset.key);
    keys[b.dataset.key]=true;
    invalidate()
  };
  b.onlostpointercapture = () => {
    delete keys[b.dataset.key];
    invalidate()
  }
});

let pedsBusy=false, frameId=0, last=0, hudTime=-100, dirty=true;
function stopFrames() {
  cancelAnimationFrame(frameId);
  frameId=last=0;
  resetSamples();
  updateSound()
}
function wake() {
  if (!frameId && !document.hidden && playing()) frameId=requestAnimationFrame(frame)
}
function invalidate() {
  dirty=true;
  wake()
}

// Nobody at the controls for a minute, and nothing at stake: half the pictures
// are enough, and the machine cools down. The first key brings them all back.
let touched=0, dueAt=0;
for (const kind of ['keydown','keyup','pointerdown','pointermove','wheel','touchstart'])
  addEventListener(kind,()=>{ touched=performance.now() },{passive:true,capture:true});
const resting=now=>now-touched>60000 && !speed && !airborne && !hub.cinema?.on && !hub.story?.active && !hub.police?.stars;

let busy=0; // milliseconds of processor a frame takes, on average
function frame(now) {
  frameId=0;
  if (document.hidden || hub.lost || !playing()) return;
  const rest=resting(now), cap=rest ? min(limit || 30,30) : limit;
  if (cap) {
    if (last && now<dueAt-3) { frameId=requestAnimationFrame(frame); return }
    dueAt=max(dueAt,now-500/cap)+1000/cap
  }
  const ms=last ? now-last : 1000/60;
  if (last && !rest) sampleFrame(ms);
  last=now;
  let dt=min(.1,ms/1000);
  const force=dirty;
  dirty=false;
  const began=performance.now();
  for (const look of looks) look();
  let moving=false, ambient=false;
  {
    // Sky, weather and harbour: each says whether it is still changing.
    const sky=hub.updateAtmosphere?.(dt), port=hub.updateHarbour?.(dt), craft=hub.updateCraft?.(dt), train=hub.updateTrain?.(dt);
    ambient=!!(sky || port || craft || train)
  }
  if (flight) {
    fly(dt,now,force);
    moving=ambient || !!(keys.w || keys.s || keys.a || keys.d || keys.e || keys.q || keys.arrowleft ||
      keys.arrowright || keys.arrowup || keys.arrowdown)
  } else {
    const oldX=hub.walker?.x ?? x, oldZ=hub.walker?.z ?? z;
    const oldAngle=camAngle, oldSteer=steer, oldBrake=braking, oldSpeed=speed;
    // A scene of the story holds the game still (play/cinema.js).
    const film=!!hub.cinema?.on;
    if (hub.wheel && !film) dt*=.25;
    const frameDt=dt;
    while (dt>0 && !film) {
      const step=min(dt,1/90);
      if (hub.action?.interior.position) hub.action.interior.step(step);
      else if (hub.walker) walkStep(step);
      else if (hub.craft) hub.craftStep(step);
      else if (hub.hover) hoverDrive(step,dt<=step);
      else drive(step,dt<=step);
      dt-=step
    }
    const active=film ? hub.cinema.step(frameDt) : hub.action?.tick(frameDt);
    pedsBusy=(!hub.action?.interior.position && updatePeds(frameDt)) || !!active;
    const traffic=!!hub.updateTraffic?.(frameDt);
    if (hub.walker) near=roadName(hub.walker.x,hub.walker.z,hub.walker.track);
    const input=keys.w || keys.s || keys.arrowup || keys.arrowdown;
    moving=hub.walker ? !!(input || walkerActive() || keys.a || keys.d || keys.q || keys.e || keys.arrowleft || keys.arrowright) :
      !!(traffic || speed || input || airborne || shoulderShift!==shoulderTarget() || settling() || burning || slipNow>.05 || effectsLive() || turningCamera || steer!==oldSteer);
    if (force || !moving || now-hudTime>65) {
      hud();
      hudTime=now
    }
    if (force || ambient || active || traffic || hub.walker || airborne || shoulderShift!==shoulderTarget() || settling() || burning || slipNow>.05 || effectsLive() || oldX!==x || oldZ!==z || oldAngle!==camAngle ||
      oldSpeed!==speed || oldSteer!==steer || oldBrake!==braking || ((hub.queue.length || hub.pendingShells() || hub.lastChunk==null || hub.face<6))) render();
    boardHint()
  }
  busy+=(min(60,performance.now()-began)-busy)*.08;
  hub.busy=busy;
  enterZone(now);
  if (wear<100 && !hub.walker && !hub.craft && !flight && abs(speed)<1.5 && hypot(x+137,z-1290)<15) { wear=100; teleportNotice('Coche arreglado en el taller') }
  updateSound();
  if (opening) {
    // Start as soon as the foreground is built. Distant tiles and the
    // remaining reflection faces can stream while the player drives.
    if (!hub.queue.length || hub.queue[0].distance>120**2) {
      // Nothing moves until the player leaves the title screen.
      if (!cityReady()) { mode='title'; stopFrames(); return }
    }
    else if ($('percent').textContent!=='96%') loadStage(96,'Dibujando el frente marítimo…')
  }
  if (moving || ambient || dirty || pedsBusy || ((hub.queue.length || hub.pendingShells() || (!flight && hub.face<6)))) wake();
  else last=0
}

// Tells the other systems when the player arrives at a named place.
let zone=null, zoneAt=0;
function enterZone(now) {
  if (now-zoneAt<500) return;
  zoneAt=now;
  const p=playerPosition();
  let best=null, distance=180;
  for (const [name,X,Z] of places) {
    const d=hypot(X-p.x,Z-p.z)-(name===zone ? 40 : 0);
    if (d<distance) { distance=d; best=name }
  }
  if (best===zone) return;
  const from=zone;
  zone=best;
  hub.emit?.('zone',{name:zone,from})
}

const places = [
  ['El Rinconcillo', -222, -3525, 1.97],
  ['Nuevo Mirador', -2350, -3610, .11],
  ['Las Palomas', -1827, -940, -.12],
  ['Avenida Juan Pérez Arriete', -660, -1050],
  ['Parque María Cristina', -738, -400, -.08],
  ['Plaza Alta', -634, -153, 2.85, 4.2],
  ['Playa de Getares', -440, 3635, 1.33],
  ['Punta Carnero', 1170, 5710, 2.84],
  ['Mercado Torroja', -474, 80, 2.65, 3.82],
  ['Estación Marítima', -94, 37, 4.1, 1.08],
  ['Kursaal', -353, 377, -1.49, -1.71],
  ['Galerías Almazarán', -661, -1026, .06, -1.94],
  ['Teatro Florida', -785, 287, 4.8, 4.3],
  ['Virgen del Carmen', -508, -258.7, .06],
  ['Llano Amarillo', -391, -397, .14],
  ['Túnel de Acceso Norte',-1090,-2888,-1.553],
  ['Avenida Agua Marina',-2252,-66,1.63],
  ['Puente de La Juliana',-705,1685,1.005],
  ['A-7 · Nudo Sur',-1714,2450,.5],
  ['Núcleo 4 · Trucha', -162, 2500.4, -1.502, -1.502],
  ['Estanco', -152.2, 2350, .064, -1.502],
  ['Don Caramelo', -168.3, 2590, .064, -1.502],
  ['Taller de El Saladillo', -137, 1290],
  ['Palmones', 560, -5180],
  ['Los Barrios', -4680, -6100],
  ['Refinería de la bahía', 3300, -6250],
  ['Cárcel de Botafuegos', -3850, -1560],
  ['Comisaría de Policía', -1312, -3030],
  ['Palacio de Justicia', -1105, -834],
  ['Parque de Bomberos', -1915, 420],
  ['Acerinox', 1240, -5480],
  ['Térmica de Los Barrios', 1905, -5900],
  ['Astillero de Campamento', 5680, -4840],
  ['San Roque', 5040, -8900],
  ['La Línea', 8190, -4000],
  ['La Atunara', 9190, -4700],
  ['Frontera de Gibraltar', 8270, -2830, 2.75],
  ['Gibraltar', 7860, -1610, 3.1],
  ['Punta Europa', 8480, 2090, 3.1],
  ['Puerto de Tánger', 1985, 15640],
  ['Zoco Grande', 1235, 16190],
  ['Medina de Tánger', 1130, 15660],
  ['Bulevar de Tánger', 900, 16700],
  ['Playa de Tánger', 2700, 17000],
  ['Estación de Tánger', 3640, 17600],
  ['Malabata', 6250, 15900],
  ['Aeropuerto de Tánger', -7500, 22600]
];
const SHORES = {'El Rinconcillo': 'Algeciras', 'Palmones': 'La bahía', 'Frontera de Gibraltar': 'Gibraltar', 'Puerto de Tánger': 'Tánger'};
const goPlace = i => {
  const [n, X, Z, a, look] = places[i];
  if (hub.story?.active) { closeMenu(); return teleportNotice('Termina la misión antes de viajar') }
  if (flight) {
    if (look!=null || a!=null) flight.yaw=-(look ?? a);
    teleport({x:X,z:Z})
  } else if (hub.walker) {
    const spot=freeSpot(X,Z,hub.walker.yaw,true);
    if (!spot) return;
    hub.walker.yaw=look ?? a ?? hub.walker.yaw;
    teleport(spot)
  } else spawn(X,Z,a,look);
  teleportNotice(n)
};
// The list picks a place on the chart; the buttons below act on it.
hub.goPlace = goPlace;
const placeButtons = places.map(([n, X, Z], i) => {
  if (SHORES[n]) {
    const head = document.createElement('h2');
    head.textContent = SHORES[n];
    $('places').append(head)
  }
  const b = document.createElement('button');
  b.innerHTML = '<i>' + (i + 1) + '</i>';
  b.append(n);
  b.onclick = () => {
    atlasView = {scale: max(atlasView.scale, .16), x: X, z: Z};
    gps(true);
    pick({x: X, z: Z, name: n, index: i})
  };
  b.ondblclick = () => goPlace(i);
  $('places').append(b);
  return b
});

function mapPosition(e) {
  const b = $('big').getBoundingClientRect();
  const dx = ((e.clientX - b.left) / b.width - .5) * 900;
  const dz = ((e.clientY - b.top) / b.height - .5) * 900;
  return {
    X: atlasView.x + dx / atlasView.scale,
    Z: atlasView.z + dz / atlasView.scale,
    dx,
    dz
  }
}
// Atlas: drag to pan, wheel or buttons to zoom, click to choose a
// destination and the "Ir aquí" button to teleport there.
let chosen = null, mapDrag = null;
const mapHelp = 'Haz clic en el mapa o elige un sitio de la lista.';
hub.setRoute = spot => setRoute(spot);
function setRoute(spot) {
  if (hub.story?.active) return teleportNotice('La misión ya marca la ruta');
  hub.emit('navigation','route');
  hub.waypoint = spot && {x: spot.x, z: spot.z, name: spot.name};
  hub.story?.reroute?.();
  if (spot) teleportNotice(spot.name ? 'Ruta a ' + spot.name : 'Ruta al punto marcado');
  gps(true);
  showRoute()
}
const showRoute = () => { $('route').textContent = hub.waypoint && !chosen ? 'Quitar la ruta' : 'Marcar ruta'; $('route').disabled = !chosen && !hub.waypoint };
$('route').onclick = () => {
  if (!chosen) return setRoute(null);
  setRoute(chosen);
  if (hub.waypoint) closeMenu()
};
$('big').oncontextmenu = e => {
  e.preventDefault();
  const spot = targetAt(e);
  if (spot) { clearTarget(); setRoute(spot) }
};

function zoomAtlas(factor, dx = 0, dz = 0) {
  const X = atlasView.x + dx / atlasView.scale, Z = atlasView.z + dz / atlasView.scale;
  const scale = max(.0265, min(2, atlasView.scale * factor));
  atlasView = {scale, x: X - dx / scale, z: Z - dz / scale};
  moveAtlas()
}
$('big').onwheel = e => {
  e.preventDefault();
  const {dx, dz} = mapPosition(e);
  zoomAtlas(e.deltaY < 0 ? 1.45 : 1 / 1.45, dx, dz)
};
$('zoomIn').onclick = () => zoomAtlas(1.6);
$('zoomOut').onclick = () => zoomAtlas(1 / 1.6);
// The whole of whichever shore the player is on.
const homeView = () => playerPosition().z>10200 ? {scale: .06, x: 700, z: 17300} : {...mapHome};
$('mapHome').onclick = () => {
  atlasView = homeView();
  gps(true);
  placeMarker()
};
$('mapMe').onclick = () => {
  const p=playerPosition();
  atlasView = {scale: max(atlasView.scale, .5), x:p.x, z:p.z};
  gps(true);
  placeMarker()
};
$('go').onclick = () => {
  if (!chosen) return;
  if (hub.story?.active) { closeMenu(); return teleportNotice('Termina la misión antes de viajar') }
  if (chosen.index !== undefined) return goPlace(chosen.index);
  teleport(chosen)
};
let toastTimer;
function teleportNotice(message) {
  if (message==='Has llegado') hub.emit('navigation','arrive');
  if (message==='Coche arreglado en el taller') hub.emit('navigation','repair');
  const toast = $('toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.hidden = true, 1800)
}

function clearTarget() {
  chosen = null;
  $('target').hidden = true;
  $('go').disabled = true;
  $('go').textContent = 'Viajar aquí';
  $('mapHint').textContent = mapHelp;
  placeButtons.forEach(b => b.classList.remove('on'));
  showRoute()
}

function targetAt(e) {
  const {X, Z} = mapPosition(e);
  const pin = pins.find(([u, v]) => hypot(u-X, v-Z)*atlasView.scale < 14);
  if (pin) {
    const [name, x, z] = places[pin[2]];
    return {x, z, name, index:pin[2]}
  }
  return flight ? {x:X,z:Z} : freeSpot(X, Z, angle, !!hub.walker)
}

function placeMarker() {
  const marker = $('target');
  if (!chosen) return marker.hidden = true;
  marker.hidden = false;
  marker.classList.remove('invalid');
  marker.style.left = (50 + (chosen.x-atlasView.x)*atlasView.scale/9) + '%';
  marker.style.top = (50 + (chosen.z-atlasView.z)*atlasView.scale/9) + '%'
}

function chooseTarget(e) {
  const spot = targetAt(e);
  if (!spot) {
    const {dx, dz} = mapPosition(e), marker = $('target');
    clearTarget();
    marker.hidden = false;
    marker.classList.add('invalid');
    marker.style.left = (50 + dx/9) + '%';
    marker.style.top = (50 + dz/9) + '%';
    $('mapHint').textContent = 'Elige un punto en tierra dentro del mapa.';
    return
  }
  pick(spot)
}
function pick(spot) {
  chosen = spot;
  $('target').classList.remove('invalid');
  placeMarker();
  placeButtons.forEach((b, i) => b.classList.toggle('on', i === spot.index));
  showRoute();
  const p=playerPosition(), d=hypot(spot.x-p.x,spot.z-p.z);
  const distance = d < 1000 ? Math.round(d)+' m' : (d/1000).toFixed(1)+' km';
  $('mapHint').textContent = (spot.name || 'Punto elegido')+' · '+distance+
    (elevations ? ' · Altitud '+Math.round(elevation(spot.x,spot.z))+' m' : '');
  $('go').disabled = false
}

$('big').onpointerdown = e => {
  mapDrag = {id: e.pointerId, sx: e.clientX, sy: e.clientY, x: atlasView.x, z: atlasView.z, moved: false};
  $('big').setPointerCapture(e.pointerId)
};
$('big').onpointermove = e => {
  if (!mapDrag || mapDrag.id !== e.pointerId) return;
  const b = $('big').getBoundingClientRect();
  const mx = (e.clientX - mapDrag.sx) / b.width * 900, mz = (e.clientY - mapDrag.sy) / b.height * 900;
  if (!mapDrag.moved && hypot(mx, mz) < 8) return;
  mapDrag.moved = true;
  $('big').style.cursor = 'grabbing';
  atlasView = {...atlasView, x: mapDrag.x - mx / atlasView.scale, z: mapDrag.z - mz / atlasView.scale};
  moveAtlas()
};
$('big').onpointerup = $('big').onpointercancel = e => {
  if (!mapDrag || mapDrag.id !== e.pointerId) return;
  const moved = mapDrag.moved;
  mapDrag = null;
  $('big').style.cursor = 'grab';
  if (!moved && e.type === 'pointerup') chooseTarget(e)
};
$('big').ondblclick = e => {
  const {dx, dz} = mapPosition(e);
  zoomAtlas(1.8, dx, dz)
};

// Invert the heading-up minimap transform for short-range jumps.
$('radar').oncontextmenu = e => {
  e.preventDefault();
  if (!playing() || hub.action?.locked || hub.story?.active) return;
  const b = $('mini').getBoundingClientRect();
  const dx = ((e.clientX-b.left)/b.width-.5)*420/miniScale;
  const dz = ((e.clientY-b.top)/b.height-.5)*420/miniScale;
  const p=playerPosition(), a=playerHeading();
  const X=p.x+dx*cos(a)-dz*sin(a), Z=p.z+dx*sin(a)+dz*cos(a);
  const spot=flight ? {x:X,z:Z} : freeSpot(X,Z,a,!!hub.walker);
  if (spot) teleport(spot);
  else teleportNotice('Elige un punto en tierra dentro del mapa.')
};

function teleport(spot) {
  hub.emit('navigation','travel');
  if (flight) {
    const p=hub.camera.position;
    const height=max(13,p.y-elevation(p.x,p.z));
    flight.track=null;
    p.set(spot.x,elevation(spot.x,spot.z)+height,spot.z);
    closeMenu();
    teleportNotice('Teletransporte completado');
    return
  }
  if (hub.walker) {
    hub.walker.x=spot.x;
    hub.walker.z=spot.z;
    hub.walker.track=spot.track || null;
    hub.walker.y=undefined;
    hub.walker.heading=hub.walker.yaw;
    hub.walker.pitch=-.12
  } else {
    if (hub.craft) hub.randomCar();
    x=spot.x;
    z=spot.z;
    hub.carPassage=spot.track || null;
    camAngle=angle;
    overview=null
  }
  near=roadName(spot.x,spot.z,spot.track);
  speed=steer=0;
  cy=null;
  airborne=false;
  resetEngine();
  hub.lastChunk=null;
  closeMenu();
  teleportNotice(near && near.dist < 6 && near.s.name ? near.s.name : 'Teletransporte completado')
}
// Turning a phone or dragging a window sends several sizes per frame.
let sizing=0;
window.onresize=()=>{ sizing||=requestAnimationFrame(()=>{ sizing=0; resize() }) };
// The graphics card can drop the page (a driver reset, too little memory). The
// game holds still until the browser gives the canvas back.
$('game').addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  hub.lost=true;
  releaseMouse();
  teleportNotice('La tarjeta gráfica se ha reiniciado · Recuperando… Si no vuelve, recarga la página')
});
$('game').addEventListener('webglcontextrestored',()=>{
  if (reload()) return;
  hub.lost=false;
  releaseSceneCache();
  applyGraphics();
  invalidate()
});
applyGraphics();
spawn();

export { x, z, angle, camAngle, speed, steer, near, mode, view, keys, overview, spawn, reset, moved, drag, orbit, flight, playerPosition, playerHeading, playing, toggleFlight, fly, clickOrigin, lookAround, releaseMouse, braking, turningCamera, setBrake, drive, render, chaseCamera, mapCanvas, mapX, mapZ, contours, getContours, drawMap, mapHome, atlasView, pins, gps, miniX, miniZ, miniAngle, setText, hud, updateMini, updateControls, closeMenu, menu, changeCamera, frameId, last, hudTime, dirty, stopFrames, wake, invalidate, frame, places, mapPosition, chosen, mapDrag, mapHelp, zoomAtlas, toastTimer, teleportNotice, clearTarget, targetAt, placeMarker, chooseTarget, teleport };
