import { Euler, Quaternion, Vector3 } from 'three';
import { hub, register } from '../core/hub.js';
import { finishOpening, loadStage, opening } from '../loading.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { $, PI, abs, atan2, cos, hypot, max, min, nearest, routes, sin } from '../core/network.js';
import { freeSpot, insideBuilding, overWater, resolveMove, standHeight } from '../core/roam.js';
import { applyGraphics, loading3D, quality, ready3D, resetSamples, resize, sampleFrame, showQuality } from '../core/graphics.js';
import { deckHeight, projectRoad, roadName, roadSlope, trackClearance } from '../core/roadworks.js';
import { drawFlat, landPaths, localRoutes, outlinePath, routePath, seaPath } from './flat.js';
import { updatePeds, trigger, cycleWeapon, detonate, wheelKey, wheelMove, aimClick } from '../scene/pedestrians.js';
import { accessibleFromCar, boardingRange, toggleVehicle, walkCamera, walkStep } from './walking.js';
import { tyreEffects, effectsLive } from '../scene/tyres.js';
import { setTyres, boost, deceleration, downshift, flameStrength, flameTime, gearLabel, maxKmh, powertrain, resetEngine, updateSound } from '../vehicle/engine.js';
register({ get x() { return x }, set x(v) { x = v }, get z() { return z }, set z(v) { z = v }, get angle() { return angle }, set angle(v) { angle = v }, get camAngle() { return camAngle }, set camAngle(v) { camAngle = v }, get speed() { return speed }, set speed(v) { speed = v }, get steer() { return steer }, set steer(v) { steer = v }, get near() { return near }, set near(v) { near = v }, get mode() { return mode }, set mode(v) { mode = v }, get view() { return view }, set view(v) { view = v }, get keys() { return keys }, set keys(v) { keys = v }, get overview() { return overview }, set overview(v) { overview = v }, get spawn() { return spawn }, set spawn(v) { spawn = v }, get reset() { return reset }, set reset(v) { reset = v }, get moved() { return moved }, set moved(v) { moved = v }, get drag() { return drag }, set drag(v) { drag = v }, get orbit() { return orbit }, set orbit(v) { orbit = v }, get flight() { return flight }, set flight(v) { flight = v }, get playerPosition() { return playerPosition }, set playerPosition(v) { playerPosition = v }, get playerHeading() { return playerHeading }, set playerHeading(v) { playerHeading = v }, get playing() { return playing }, set playing(v) { playing = v }, get toggleFlight() { return toggleFlight }, set toggleFlight(v) { toggleFlight = v }, get fly() { return fly }, set fly(v) { fly = v }, get clickOrigin() { return clickOrigin }, set clickOrigin(v) { clickOrigin = v }, get lookAround() { return lookAround }, set lookAround(v) { lookAround = v }, get releaseMouse() { return releaseMouse }, set releaseMouse(v) { releaseMouse = v }, get braking() { return braking }, set braking(v) { braking = v }, get turningCamera() { return turningCamera }, set turningCamera(v) { turningCamera = v }, get setBrake() { return setBrake }, set setBrake(v) { setBrake = v }, get drive() { return drive }, set drive(v) { drive = v }, get render() { return render }, set render(v) { render = v }, get chaseCamera() { return chaseCamera }, set chaseCamera(v) { chaseCamera = v }, get mapCanvas() { return mapCanvas }, get mapX() { return mapX }, set mapX(v) { mapX = v }, get mapZ() { return mapZ }, set mapZ(v) { mapZ = v }, get contours() { return contours }, set contours(v) { contours = v }, get getContours() { return getContours }, set getContours(v) { getContours = v }, get drawMap() { return drawMap }, set drawMap(v) { drawMap = v }, get mapHome() { return mapHome }, get atlasView() { return atlasView }, set atlasView(v) { atlasView = v }, get pins() { return pins }, set pins(v) { pins = v }, get gps() { return gps }, set gps(v) { gps = v }, get gaugeSpeed() { return gaugeSpeed }, set gaugeSpeed(v) { gaugeSpeed = v }, get miniX() { return miniX }, set miniX(v) { miniX = v }, get miniZ() { return miniZ }, set miniZ(v) { miniZ = v }, get miniAngle() { return miniAngle }, set miniAngle(v) { miniAngle = v }, get setText() { return setText }, set setText(v) { setText = v }, get hud() { return hud }, set hud(v) { hud = v }, get updateMini() { return updateMini }, set updateMini(v) { updateMini = v }, get updateControls() { return updateControls }, set updateControls(v) { updateControls = v }, get closeMenu() { return closeMenu }, set closeMenu(v) { closeMenu = v }, get menu() { return menu }, set menu(v) { menu = v }, get changeCamera() { return changeCamera }, set changeCamera(v) { changeCamera = v }, get frameId() { return frameId }, set frameId(v) { frameId = v }, get last() { return last }, set last(v) { last = v }, get hudTime() { return hudTime }, set hudTime(v) { hudTime = v }, get dirty() { return dirty }, set dirty(v) { dirty = v }, get stopFrames() { return stopFrames }, set stopFrames(v) { stopFrames = v }, get wake() { return wake }, set wake(v) { wake = v }, get invalidate() { return invalidate }, set invalidate(v) { invalidate = v }, get frame() { return frame }, set frame(v) { frame = v }, get places() { return places }, get mapPosition() { return mapPosition }, set mapPosition(v) { mapPosition = v }, get chosen() { return chosen }, set chosen(v) { chosen = v }, get mapDrag() { return mapDrag }, set mapDrag(v) { mapDrag = v }, get mapHelp() { return mapHelp }, get zoomAtlas() { return zoomAtlas }, set zoomAtlas(v) { zoomAtlas = v }, get toastTimer() { return toastTimer }, set toastTimer(v) { toastTimer = v }, get teleportNotice() { return teleportNotice }, set teleportNotice(v) { teleportNotice = v }, get clearTarget() { return clearTarget }, set clearTarget(v) { clearTarget = v }, get targetAt() { return targetAt }, set targetAt(v) { targetAt = v }, get placeMarker() { return placeMarker }, set placeMarker(v) { placeMarker = v }, get chooseTarget() { return chooseTarget }, set chooseTarget(v) { chooseTarget = v }, get teleport() { return teleport }, set teleport(v) { teleport = v } });

// Vertical state: the car's height, its vertical speed and whether it is in
// the air. cy is null until the car is next placed on the ground.
// burnLevel eases the burnout in and out: it builds while W is held with S
// or Space at a standstill, and fades as the car pulls away on W.
let vAng = 0, burnT = 0, launch = 0, burning = false, burnLevel = 0, slipNow = 0, burnShake = 0;
// The rear grip and the handbrake's extra yaw ease in and out, so a drift
// starts and ends progressively instead of snapping.
let gripNow = 30, handK = 0;
let cy = null, vy = 0, airborne = false, jumpHeld = false, thrust = 0, airPitch = 0;
// Glider wings: P toggles wingsOn, wingOpen eases the unfolding from 0 to 1.
let wingsOn = false, wingOpen = 0;
// Boat mode: B fits the hull (boatOn, boatOpen eases it in); afloat is true
// while the hull sits on open water, sunk while the plain car is under it.
let boatOn = false, boatOpen = 0, afloat = false, sunk = false;
register({ get boatOn() { return boatOn } });
register({ get cy() { return cy }, set cy(v) { cy = v }, get vy() { return vy }, set vy(v) { vy = v }, get airborne() { return airborne }, set airborne(v) { airborne = v } });
// Winged flight: a full 3D attitude and velocity while the car flies with
// the wings out, so it can roll, loop and fly upside down. Null otherwise.
let aero = null;
const spin = new Quaternion(), axis = new Vector3(), nose = new Vector3(), lift3 = new Vector3(), side = new Vector3();
const IDENTITY = new Quaternion(), X_AXIS = new Vector3(1,0,0), Y_AXIS = new Vector3(0,1,0), Z_AXIS = new Vector3(0,0,1);
// What the screen shows, eased so a flight never jitters: the body's pitch,
// the camera's ground slope and the time of the last frame drawn.
let shownPitch = 0, shownBank = 0, shownGrade = 0, shownTime = 0, shownStep = 0, shoulderShift = 0;
// Air drag grows with the square of the speed, so the turbo jet tops out at
// about 350 km/h in level flight, above the 300 km/h it reaches on the road.
const GRAVITY = 14, JUMP = 6.4, THRUST = 12, TAKEOFF = 42, AIR_TOP = 101, DRAG = THRUST/AIR_TOP**2;
let x, z, angle, camAngle, speed, steer, near, mode = '',
  view = 0,
  keys = {};

let overview = null;

// Every fresh spawn puts the player in a random street model and paint;
// R (keep) only returns the same car to the road.
function spawn(X = -660, Z = -1050, a, look, keep = false) {
  if (!keep) hub.randomCar?.();
  near = nearest(X, Z, true);
  x = near.x;
  z = near.z;
  let s = near.s;
  angle = camAngle = a ?? atan2(s.X - s.x, s.z - s.Z);
  speed = steer = 0;
  cy = null;
  airborne = false;
  wingsOn = boatOn = false;
  aero = null;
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
  if (!hub.flat) hub.lastChunk = null;
  if (hub.walker) {
    hub.walker=null;
    updateControls()
  }
  overview = look ?? null;
  if (overview !== null) camAngle = overview;
  closeMenu()
}

function reset() {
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
  if (hub.action?.locked) return teleportNotice('Termina la acción antes de volar');
  if (hub.flat) return;
  if (flight) {
    const p=hub.camera.position, yaw=-flight.yaw;
    const spot=freeSpot(p.x,p.z,yaw,false,flight.track);
    if (!spot) {
      teleportNotice('No hay sitio para el coche · Vuela a tierra o pulsa M');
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
  hub.renderer.render(hub.scene,hub.camera);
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
function lookAround(dx,dy) {
  if (flight || hub.walker) {
    const p=flight || hub.walker, limit=flight ? 1.555 : 1.35;
    // Slow the look in proportion to the zoom (aiming, sniper scope).
    const zoom=flight ? 1 : min(1,Math.tan(hub.camera.fov*PI/360)/Math.tan(31.5*PI/180));
    p.yaw+=dx*(flight ? -.004 : .005*zoom);
    p.pitch=max(-limit,min(limit,p.pitch-dy*.004*zoom))
  } else if (aero && stickHeld) {
    // Flying with the wings, holding the left button makes the mouse the
    // control stick: sideways rolls, forward and back pitch. It springs back
    // to centre (see aerobatics). Without the button it looks around.
    overview=null;
    stick.x=max(-1,min(1,stick.x+dx*.006));
    stick.y=max(-1,min(1,stick.y+dy*.006))
  } else {
    overview=null;
    orbit+=dx*.008;
    carPitch=max(hub.hover ? -.95 : -.3,min(1.15,carPitch-dy*.004))
  }
  invalidate()
}
const stick={x:0,y:0};
let stickHeld=false;
// Mouse up in flight: nose down like a flight stick and GTA (the default),
// or nose up like aiming. Chosen in the pause menu and remembered.
let flyMouse='gta';
try { if (localStorage.getItem('flyMouse')==='normal') flyMouse='normal' } catch { /* private mode */ }
function showFlyMouse() {
  for (const b of document.querySelectorAll('#flyMouse button')) b.setAttribute('aria-pressed',String(b.dataset.fly===flyMouse))
}
for (const b of document.querySelectorAll('#flyMouse button')) b.onclick=()=>{
  flyMouse=b.dataset.fly;
  try { localStorage.setItem('flyMouse',flyMouse) } catch { /* private mode */ }
  showFlyMouse()
};
showFlyMouse();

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
    teleportNotice('Mouse captured · Esc to release')
  } else {
    orbit=carPitch=0;
    invalidate()
  }
});
document.addEventListener('pointerlockerror',()=>{
  if (autoTry) return autoTry=false;
  teleportNotice('Mouse capture unavailable · Drag to look')
});
// The mouse is captured by default. Browsers need a user gesture, so any
// key press asks again until the player releases it with Esc.
let wantLock=true, autoTry=false;
function autoLock() {
  if (!wantLock || !playing() || opening || document.hidden || document.pointerLockElement) return;
  const canvas=$(hub.flat ? 'flat' : 'game');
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
  if (on && !w.aiming) aimClick();
  w.aiming=on
};
document.addEventListener('mousedown',e=>{
  if (!playing() || hub.action?.interior.position) return;
  if (e.button===2) setAim(true);
  // Flying with the wings the left button holds the control stick and
  // does not shoot.
  else if (e.button===0 && aero) stickHeld=true;
  // Shoot on mousedown: while the right button aims, a left press is a
  // chorded button and fires no pointerdown.
  else if (e.button===0 && document.pointerLockElement && !flight && !hub.flat) trigger(true)
},true);
document.addEventListener('mouseup',e=>{ if (e.button===2) setAim(false); else if (e.button===0) { stickHeld=false; trigger(false) } },true);
window.addEventListener('blur',()=>{ setAim(false); stickHeld=false; trigger(false); wheelKey(false) });
let wheelAt=0;
document.addEventListener('wheel',e=>{
  if (!playing() || flight || hub.flat || hub.wheel) return;
  const now=performance.now();
  if (now-wheelAt<120 || !e.deltaY) return;
  wheelAt=now;
  cycleWeapon(e.deltaY>0 ? 1 : -1)
},{passive:true});
for (const canvas of [$('game'),$('flat')]) {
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
    if (clickOrigin?.pointerId!==e.pointerId || drag===null || !canvas.requestPointerLock) return;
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

let braking=false, turningCamera=false;
function setBrake(on) {
  braking=on;
  if (ready3D) hub.lampStrength.value=on ? 1 : 0
}

function groundHeight() {
  const base=deckHeight(x,z,hub.carPassage);
  if (hub.carPassage) return base;
  const h=standHeight(x,z,base,cy ?? base);
  // Open water: the hull floats on the surface, the plain car sinks into it.
  if (!overWater(x,z)) return h;
  return (elevation(x,z)<.1 ? 0 : h)+(boatOn ? .02 : -1.15)
}

function drive(dt, updateRoad=true) {
  // In the air S and Space are no brakes: S pulls the nose up and the jet keeps firing.
  const brake=!airborne && (keys.s || keys.arrowdown), hand=!airborne && keys[' '];
  // In the air W/S and the arrows tilt the nose instead, so Shift alone fires the jet.
  const turbo=keys.shift && (airborne || !brake && !hand && speed>=0);
  const gas=keys.w || keys.arrowup || turbo;
  let input = Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
  const response=input ? 16/(1+abs(speed)*.013) : 19;
  steer += (input-steer)*min(1,dt*response);
  if (abs(input-steer)<.001) steer=input;
  if (cy===null) {
    cy=groundHeight();
    vy=0;
    airborne=false
  }
  const grade=airborne || afloat || sunk ? 0 : roadSlope(x,z,angle,4,hub.carPassage);
  // The wheels only push, brake and steer on the ground; in the air the car
  // keeps its momentum and turns slowly.
  const flying=speed;
  const v0=abs(speed);
  const throttle=!!(keys.w || keys.arrowup);
  const burn=!airborne && throttle && !!(keys.s || keys.arrowdown || keys[' ']) && v0<2;
  if (burnT && !burn && throttle && !(keys.s || keys.arrowdown || keys[' ']) && burnT>=.4) launch=1;
  burnT=burn ? burnT+dt : 0;
  // Spin up over a third of a second; let go of the brake on W and the rear
  // keeps spinning for most of a second while the car pulls away.
  burnLevel=burn ? min(1,burnLevel+dt*3) : max(0,burnLevel-dt*(throttle && !airborne ? 1.1 : 4));
  burning=burnLevel>0;
  // The handbrake only brakes the wheels at low speed; above it the rear lets go.
  powertrain(dt,grade,gas,brake,hand && v0<=8,turbo);
  if (launch>0) {
    if (gas && !brake && speed>=0 && !airborne) speed+=launch*9*dt;
    launch=max(0,launch-dt)
  }
  // Afloat the propeller has less bite and the water holds the hull back.
  if (afloat && !airborne) speed=max(-7,min(speed*(1-.18*dt),30));
  if (burn) speed*=.8;
  burnShake=burnLevel ? Math.sin(performance.now()*.09)*.012*burnLevel*(burn ? 1 : .6) : 0;
  // In the air the turbo jet alone propels the car, along its nose.
  thrust=airborne && turbo ? boost : 0;
  // No top speed in the air: the jet keeps pushing, and the car only slows
  // a little once it is off. The engine's own braking must not reach the body.
  boatOpen=boatOn ? min(1,boatOpen+dt*2.5) : max(0,boatOpen-dt*3);
  wingOpen=wingsOn ? min(1,wingOpen+dt*2.2) : max(0,wingOpen-dt*3);
  if (!hub.flat && airborne && wingOpen>.5 && !aero) enterAero();
  else if (aero && (!airborne || wingOpen<=.5)) leaveAero();
  if (aero) {
    aerobatics(dt);
    hub.deceleration=0
  } else if (airborne) {
    // Like a flight stick: S pulls the nose up, W pushes it down.
    const tilt=Number(!!(keys.arrowdown || keys.s))-Number(!!(keys.arrowup || keys.w));
    airPitch=max(-1.1,min(1.1,airPitch+tilt*.8*dt));
    const glide=wingOpen*wingOpen;
    if (glide) {
      // With the wings out the nose settles into a shallow glide, and drops
      // when the car is too slow for the wings to carry it.
      const lift=liftFactor();
      if (!tilt) airPitch+=((lift>.3 ? -.03 : -.45)-airPitch)*min(1,dt*.9*glide);
    }
    // Diving trades height for speed, climbing the reverse.
    speed=flying*(1-(thrust ? 0 : .05*(1-glide*.6))*dt)+thrust*THRUST*cos(airPitch)*dt-GRAVITY*sin(airPitch)*glide*.85*dt-DRAG*flying*abs(flying)*dt;
    hub.deceleration=0
  }
  setBrake(!airborne && !!(hand || brake));
  // Fast turn-in for city corners. Taper the maximum steering angle gently
  // through the cruising gears, then limit lateral acceleration at top speed.
  const v=abs(speed);
  const yawRate=min(v*.28,2.45/(1+.032*v),45/max(1,v));
  // A/D and the arrows aim the car in the air, whatever its speed.
  const before=angle;
  if (burn) angle+=steer*1.1*dt;
  handK+=((hand ? 1 : 0)-handK)*min(1,dt*(hand ? 7 : 2.5));
  if (!burn && !aero) angle+=airborne ? steer*1.05*dt : steer*Math.sign(speed)*yawRate*(1+((v>8 ? 1.9 : 1.42)-1)*handK)*dt;
  // Slip angle: the velocity direction vAng lags the heading while the rear is loose.
  const wrap=a=>atan2(sin(a),cos(a));
  if (aero) vAng=aero.heading;
  else if (airborne || burn || v<2.5 && !hand || abs(wrap(angle-vAng))>2.2) { vAng=angle; gripNow=30 }
  else {
    let grip=30;
    if (hand && v>6) grip=1.3;
    else if (abs(steer)>.9 && v>15) grip=max(2,9-(v-15)*.25);
    const sl=wrap(angle-vAng);
    if (grip<30 && steer*sl<0 && abs(sl)>.08) grip*=2.4;
    // Losing grip takes a fraction of a second, finding it again about one.
    gripNow+=(grip-gripNow)*min(1,dt*(grip>gripNow ? 2.2 : 9));
    grip=gripNow;
    vAng+=wrap(angle-vAng)*min(1,dt*grip);
    const sl2=wrap(angle-vAng);
    if (abs(sl2)>1.45) vAng=angle-Math.sign(sl2)*1.45;
    if (abs(sl2)>.05) {
      speed*=1-min(.5,abs(sl2))*.7*dt;
      if (hand) speed-=Math.sign(speed)*min(abs(speed),4*dt)
    }
  }
  slipNow=airborne || burn ? 0 : abs(wrap(angle-vAng));
  if (speed !== 0) {
    const advance = speed * dt / Math.sqrt(1 + grade * grade);
    const X = x + sin(vAng) * advance,
      Z = z - cos(vAng) * advance;
    const lift = hub.carPassage ? 0 : cy-deckHeight(X,Z,null);
    let result = resolveMove(X,Z,angle,false,false,hub.carPassage,lift);
    if(result && !hub.flat) hub.action?.police.contact(result.x,result.z);
    // A car coming down beside a building hits its wall rather than passing in.
    if (result && airborne && !result.track && insideBuilding(result.x,result.z,cy)) result = {x, z, contact: true};
    if (!result) speed = 0;
    else {
      if (result.contact) {
        const progress = ((result.x - x) * sin(vAng) - (result.z - z) * cos(vAng)) / advance;
        speed *= max(0, min(.99, progress));
        if (abs(speed) < .1) speed = 0
      }
      x = result.x;
      z = result.z;
      hub.carPassage=result.track || null;
      if (updateRoad) near=roadName(x,z,hub.carPassage)
    }
  }
  // A wall the flying car runs into stops its velocity as well.
  if (aero) {
    const h=Math.hypot(aero.v.x,aero.v.z);
    if (h>.01 && speed<h) aero.v.x*=speed/h, aero.v.z*=speed/h
  }
  vertical(dt,grade);
  if (gas || brake || input || keys.q || keys.e || drag !== null) overview = null;
  let target = overview ?? (angle + orbit + ((keys.e ? 1 : 0) - (keys.q ? 1 : 0)) * 1.28);
  const diff=atan2(sin(target - camAngle),cos(target - camAngle));
  turningCamera=abs(diff)>.00008;
  camAngle=turningCamera ? camAngle+diff*min(1,dt*(slipNow>.15 ? 4.5 : input ? 12 : 9)) : target;
  if (!hub.flat) for(const wheel of hub.wheels){
    const rear=wheel.position.z>=0;
    wheel.userData.spin.rotation.x-=(rear && burnLevel ? speed+(max(speed,42)-speed)*burnLevel : speed)*dt/.36;
    if(wheel.position.z<0)wheel.rotation.y=-steer*min(.455,yawRate*2.7/max(1,v))
  }
  moved += abs(speed) * dt;
  {
    const amount=max(burnLevel,slipNow>.14 ? min(1,(slipNow-.1)*1.8) : 0);
    setTyres(burnLevel>.05,amount);
    if (!hub.flat) {
      const rear=[], ca=cos(angle), sa=sin(angle);
      if (amount>0) for(const w of hub.wheels) if (w.position.z>=0) rear.push([x+w.position.x*ca-w.position.z*sa, z+w.position.x*sa+w.position.z*ca]);
      tyreEffects(dt,rear,deckHeight(x,z,hub.carPassage)+.02,angle,amount,max(.5,abs(speed)*dt+.3),burnLevel>.05)
    }
  }

}

// Helicopters and the UFO (hub.hover, from the vehicle the player took):
// W/S fly forward and back, A/D turn, E climbs and Q goes down.
let strafe = 0;
function hoverDrive(dt, updateRoad) {
  // snap (the UFO): no inertia, like a free camera; it stops when let go.
  const {top, climb, snap} = hub.hover, k = snap ? 12 : 1;
  if (cy===null) { cy=groundHeight(); vy=0 }
  const ground=groundHeight();
  const fwd=Number(!!(keys.w || keys.arrowup))-Number(!!(keys.s || keys.arrowdown));
  let input=Number(!!(keys.d || keys.arrowright))-Number(!!(keys.a || keys.arrowleft));
  steer+=(input-steer)*min(1,dt*6);
  const up=Number(!!keys.e)-Number(!!keys.q);
  const flying=cy>ground+.3;
  speed+=((flying || snap ? fwd*top*(keys.shift ? 1.6 : 1) : 0)-speed)*min(1,dt*k*(fwd ? .9 : .6));
  vy+=(up*climb*(snap && keys.shift ? 2 : 1)-vy)*min(1,dt*(snap ? 14 : 2.5));
  if (!flying && vy<0) vy=0;
  // The UFO turns with the mouse (the camera) and A/D slide it sideways.
  if (snap) { angle+=orbit; orbit=0; strafe+=(input*top*.8-strafe)*min(1,dt*k*.9) }
  else { angle+=steer*1.4*dt; strafe=0 }
  vAng=angle;
  const X=x+(sin(angle)*speed+cos(angle)*strafe)*dt, Z=z+(-cos(angle)*speed+sin(angle)*strafe)*dt;
  if (!insideBuilding(X,Z,cy) && !insideBuilding(X,Z,cy+2)) { x=X; z=Z }
  else { speed*=-.3; strafe*=-.3 }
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
  moved+=(abs(speed)+abs(strafe))*dt
}

// Follow the ground, leave it over crests, kerbs and ramps, jump with J and
// land with a small bounce. Decks (bridges, tunnels, ramps) keep the car on.
function vertical(dt,grade) {
  const ground=groundHeight();
  const jump=keys.j && !jumpHeld;
  jumpHeld=!!keys.j;
  const water=!hub.carPassage && overWater(x,z);
  afloat=water && boatOn;
  if (sunk && !water) sunk=false;
  if (hub.carPassage) {
    cy=ground;
    vy=speed*grade;
    airborne=false;
    return
  }
  if (!airborne) {
    if (jump) {
      airborne=true;
      vy=max(vy,0)+JUMP
    } else if (wingOpen>.9 && speed>TAKEOFF) {
      // Fast enough with the wings out, the car lifts off the road by itself.
      airborne=true;
      vy=max(vy,0)+1.5+(speed-TAKEOFF)*.12;
      airPitch=.1;
      return
    } else if (ground < cy+vy*dt-.06) airborne=true;
    if (airborne) airPitch=Math.atan(grade)
    else {
      cy=ground;
      vy=speed*grade/Math.sqrt(1+grade*grade);
      return
    }
  }
  const lift=liftFactor();
  // Flying wings stop the fall, holding the car to its flight path while it
  // sinks gently; pulling up climbs, paid for in speed. Above the path (a jump
  // or a climb) gravity alone pulls the car back down onto it.
  const path=abs(speed)*sin(airPitch)-1.6*max(0,1-(abs(speed)-25)/20);
  const carried=lift && vy<=path;
  if (aero) vy=aero.v.y;
  else {
    vy+=(thrust*THRUST*sin(airPitch)-GRAVITY*(carried ? 1-lift : 1))*dt;
    if (carried) vy+=(path-vy)*min(1,dt*4*lift)
  }
  cy+=vy*dt;
  if (cy<=ground) {
    const impact=-vy;
    cy=ground;
    if (aero) leaveAero();
    // Down in the water without the hull: the car sinks and stays there
    // until B turns it into a boat or R takes it back to the road.
    if (water && !boatOn) {
      airborne=false;
      vy=0;
      speed=0;
      if (!sunk) teleportNotice('Al agua: pulsa B para navegar');
      sunk=true;
      return
    }
    if (water && impact>5) {
      vy=impact*.12;
      speed*=.85
    } else if (impact>5) {
      vy=impact*.22;
      speed*=.94
    } else {
      airborne=false;
      vy=speed*grade
    }
  }
}

// Take over from the simple air model: the attitude the body shows now and
// the velocity the car carries, along its heading plus its climb.
function enterAero() {
  const q=new Quaternion().setFromEuler(new Euler(airPitch,-angle,shownBank,'YXZ'));
  aero={q, v:new Vector3(sin(vAng)*speed,vy,-cos(vAng)*speed), heading:vAng, pitch:0, roll:0};
  stick.x=stick.y=0
}

// Back to the simple model: keep the heading and the climb, level the wings.
function leaveAero() {
  const v=aero.v, h=Math.hypot(v.x,v.z);
  nose.set(0,0,-1).applyQuaternion(aero.q);
  if (Math.hypot(nose.x,nose.z)>.05) angle=atan2(nose.x,-nose.z);
  speed=h*(cos(atan2(v.x,-v.z)-angle)<0 ? -1 : 1);
  vy=v.y;
  airPitch=max(-1.1,min(1.1,Math.asin(max(-1,min(1,nose.y)))));
  shownPitch=airPitch;
  shownBank=0;
  vAng=angle;
  aero=null
}

// S/W pitch up and down and A/D roll the car freely, all the way round. The wings lift
// along the car's own up, so a banked car turns and an inverted one falls;
// the airflow swings the velocity round to follow the nose.
function aerobatics(dt) {
  const q=aero.q, v=aero.v;
  // Keys and the mouse stick add up; mouse up pushes the nose down unless
  // the pause menu says otherwise.
  const pitchIn=max(-1,min(1,Number(!!(keys.arrowdown || keys.s))-Number(!!(keys.arrowup || keys.w))+(flyMouse==='gta' ? stick.y : -stick.y)));
  const rollIn=max(-1,min(1,Number(!!(keys.d || keys.arrowright))-Number(!!(keys.a || keys.arrowleft))+stick.x));
  const centre=Math.exp(-3.5*dt);
  stick.x*=centre; stick.y*=centre;
  if (abs(stick.x)<.002) stick.x=0;
  if (abs(stick.y)<.002) stick.y=0;
  const s=v.length();
  const authority=min(1,.35+s/30);
  // The pitch builds up gently rather than snapping to full rate.
  aero.pitch+=(pitchIn-aero.pitch)*min(1,dt*3);
  if (aero.pitch) q.multiply(spin.setFromAxisAngle(X_AXIS,aero.pitch*1.1*authority*dt));
  aero.roll+=(rollIn-aero.roll)*min(1,dt*2);
  if (aero.roll) q.multiply(spin.setFromAxisAngle(Z_AXIS,-aero.roll*1.2*authority*dt));
  nose.set(0,0,-1).applyQuaternion(q);
  lift3.set(0,1,0).applyQuaternion(q);
  side.set(1,0,0).applyQuaternion(q);
  const lc=wingOpen*wingOpen*min(1,(s/30)**2);
  // A bank swings the heading round, as a plane turns into its lower wing.
  if (abs(side.y)>.01) q.premultiply(spin.setFromAxisAngle(Y_AXIS,side.y*1.0*lc*dt));
  q.normalize();
  nose.set(0,0,-1).applyQuaternion(q);
  v.addScaledVector(lift3,GRAVITY*lc*dt);
  v.y-=GRAVITY*dt;
  if (thrust) v.addScaledVector(nose,thrust*THRUST*dt);
  v.multiplyScalar(1-(.01+DRAG*v.length())*dt);
  const n=v.length();
  if (n>.01) {
    axis.copy(v).divideScalar(n);
    // Too slow to fly, the nose weathercocks into the airflow: a stall.
    q.premultiply(spin.setFromUnitVectors(nose,axis).slerp(IDENTITY,1-min(1,(1-lc)*1.2*dt+.15*dt))).normalize();
    nose.set(0,0,-1).applyQuaternion(q);
    axis.lerp(nose,min(1,2.6*lc*dt)).normalize();
    v.copy(axis).multiplyScalar(n)
  }
  const h=Math.hypot(v.x,v.z);
  if (h>.01) aero.heading=atan2(v.x,-v.z);
  if (Math.hypot(nose.x,nose.z)>.2) angle=atan2(nose.x,-nose.z);
  speed=h;
  airPitch=Math.asin(max(-1,min(1,nose.y)))
}

// How much the wings carry the car: none at a crawl, all of it at speed.
function liftFactor() {
  return wingOpen*wingOpen*max(0,min(1,(abs(speed)-7)/14))
}

function render() {
  if (hub.flat) return drawFlat();
  if (hub.action?.interior.position) return hub.action.interior.render();
  const px=hub.walker?.x ?? x, pz=hub.walker?.z ?? z;
  hub.refresh(px,pz);
  const altitude=cy ?? deckHeight(x,z,hub.carPassage), groundHeight=hub.walker ? deckHeight(px,pz,hub.walker.track) : altitude;
  hub.scene.fog.color.setHex(groundHeight>95 ? 0x929f9d : 0xb8cdd8);
  const now=performance.now(), dt=shownStep=min(.1,(now-shownTime)/1000);
  shownTime=now;
  const pitchTarget = airborne ? airPitch : Math.atan(roadSlope(x,z,angle,2,hub.carPassage));
  shownPitch += (pitchTarget-shownPitch)*min(1,dt*(airborne ? 7 : 16));
  const pitch = shownPitch;
  const bankTarget = airborne ? -steer*.5*wingOpen : Math.atan(roadSlope(x,z,angle+PI/2,2.4,hub.carPassage))-min(1,abs(speed)/12)*steer*.015;
  shownBank += (bankTarget-shownBank)*min(1,dt*(airborne ? 5 : 16));
  const bank = shownBank;
  hub.reversing.value=speed<-.1 ? 1 : 0;
  // The hull rides the swell.
  const t=now/1000, sway=afloat && !airborne ? 1 : 0;
  hub.car.position.set(x, altitude + .04 + sway*sin(t*1.7)*.05, z);
  const lean=min(1,abs(speed)/12);
  if (aero) hub.car.quaternion.copy(aero.q);
  else hub.car.rotation.set(pitch-(airborne ? 0 : lean*deceleration*.00065)+sway*sin(t*1.3)*.022, -angle, bank+burnShake+sway*sin(t*1.1)*.03, 'YXZ');
  if (hub.driver) hub.driver.visible=false;
  if (hub.walker) {
    hub.driverCamera(true);
    walkCamera()
  } else if (!hub.driverCamera()) chaseCamera(altitude);
  if (hub.carSkin) {
    // Outside views show the street car's model, spinning and steering its
    // wheels with the detailed car's; the cockpit keeps the detailed cabin.
    const outside=!!hub.walker || view<2;
    hub.carSkin.visible=outside;
    for (const part of hub.carSkin.userData.rider || []) part.visible=!hub.walker;
    if (outside) for (const part of hub.coupeParts) part.visible=false;
    const front=hub.wheels.find(w=>w.position.z<0), rear=hub.wheels.find(w=>w.position.z>=0);
    for (const w of hub.carSkin.userData.wheels) {
      const ref=w.userData.front ? front : rear;
      w.rotation.x=ref.userData.spin.rotation.x;
      if (w.userData.front) w.rotation.y=ref.rotation.y
    }
  }
  hub.exhaustFlames.visible=!hub.walker && view<2 && flameTime>0;
  hub.exhaustFlames.material.uniforms.burst.value.set(flameTime,flameStrength);
  if (hub.boatHull) {
    hub.boatHull.visible=boatOpen>.01;
    hub.boatHull.scale.set(1,max(.01,boatOpen),1);
  }
  if (hub.wings) {
    hub.wings.visible=wingOpen>.01;
    for (const [i,pivot] of hub.wings.children.entries()) {
      pivot.scale.set(max(.01,wingOpen),1,1);
      pivot.rotation.z=(i ? -1 : 1)*(1-wingOpen)*1.2
    }
  }
  hub.turboJet.visible=!hub.walker && view<2 && boost>.01;
  hub.turboJet.material.uniforms.charge.value=boost;
  hub.turboJet.material.uniforms.clock.value=performance.now()/1000%600;
  hub.sky.position.copy(hub.camera.position);
  hub.updateLight(px,pz,groundHeight);
  hub.updateBay(px,pz,hub.walker?.yaw ?? camAngle);
  if (!hub.walker || (x-px)**2+(z-pz)**2<120**2) hub.reflectSurroundings();
  else hub.resetProbe();
  hub.renderer.render(hub.scene, hub.camera);
  hub.drawHands?.()
}

// Police and army vehicles are bigger: the camera sits further back and
// higher, centred on them (the UFO's well above it).
const VEHICLE_CAM = {ufo: [17, 9.5], tank: [12, 6], heli: [14, 6.5], gunship: [14, 6.5], swat: [10, 4.6], jeep: [10, 4.6]};
const shoulderTarget = () => hub.vehicleType ? 0 : (hub.driveBy || 0)*2.2;
function chaseCamera(altitude) {
  let dist = [7.25, 9.5][view], height = [3.15, 5.6][view];
  const big = VEHICLE_CAM[hub.vehicleType];
  if (big) { dist = big[0]*(view ? 1.25 : 1); height = big[1]*(view ? 1.25 : 1) }
  // Looking down from a helicopter or the UFO, the camera rises over it so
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
  // Never past straight down.
  if (hub.camera.rotation.x < -1.45) hub.camera.rotation.x = -1.45
}

// Keep a small, sharp local chart instead of a 3600 x 4000 backing
// canvas. The full map draws vector roads at the current zoom level.
const mapCanvas=document.createElement('canvas');
mapCanvas.width=mapCanvas.height=768;
let mapX=Infinity,mapZ=Infinity,contours;
function getContours() {
  if (contours) return contours;
  const relief = document.createElement('canvas');
  relief.width = 1090;
  relief.height = 1260;
  const ctx = relief.getContext('2d'),
    image = ctx.createImageData(1090, 1260);
  for (let j = 1; j < 1259; j++)
    for (let i = 1; i < 1089; i++) {
      const idx = 2 * (j * gridWidth + i),
        h = elevations[idx] * .05;
      if (h < 22) continue;
      const light = min(40, max(-22, (elevations[idx + 2] - elevations[idx - 2]) * .13));
      const k = 4 * (j * 1090 + i);
      image.data[k] = 45 + light;
      image.data[k + 1] = 85 + light;
      image.data[k + 2] = 72 + light;
      image.data[k + 3] = min(230, h * 1.35) + (h % 25 < 2 ? 32 : 0)
    }
  ctx.putImageData(image, 0, 0);
  contours=relief;
  return relief
}
function drawMap(c,X,Z,radius,big) {
  c.fillStyle='#203447';
  c.fillRect(X-radius,Z-radius,2*radius,2*radius);
  for (const [k,p] of landPaths) {
    c.fillStyle=k==='beach' ? '#9b916c' : '#2c5a51';
    c.fill(p)
  }
  if (elevations && (big || contours || elevation(X,Z)>10)) {
    c.save();
    c.clip(outlinePath);
    c.drawImage(getContours(),-10560,-5640,13080,15120);
    c.restore()
  }
  c.fillStyle='#126581';
  c.fill(seaPath);
  c.strokeStyle='#3890a6';
  c.lineWidth=4;
  c.stroke(seaPath);
  c.lineCap=c.lineJoin='round';
  if (big) {
    c.fillStyle='#38656275';
    c.fill(outlinePath);
    c.strokeStyle='#59edce';
    c.lineWidth=1.5/atlasView.scale;
    c.stroke(outlinePath)
  }
  const visible=radius<900 ? localRoutes(X,Z,radius) : routes;
  for (const major of [false,true]) {
    c.strokeStyle=major ? '#dce4e5' : '#8294a4';
    for (const route of visible) if ((route.w>=9)===major) {
      c.lineWidth=big ? max(route.w,(major ? 1.33 : .65)/atlasView.scale) : major ? 10 : 5;
      c.stroke(routePath(route))
    }
  }
}

const mapHome = {
  scale: .058,
  x: -3800,
  z: 1800
};
let atlasView = {
    ...mapHome
  },
  pins = [];

function gps(big = false) {
  let c = $(big ? 'big' : 'mini').getContext('2d'),
    size = big ? 900 : 420,
    scale = big ? atlasView.scale : 1.04;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#203447';
  c.fillRect(0, 0, size, size);
  c.translate(size / 2, size / 2);
  c.save();
  const {x:px,z:pz}=playerPosition(), yaw=playerHeading();
  if (!big) c.rotate(-yaw);
  c.scale(scale,scale);
  c.translate(big ? -atlasView.x : -px,big ? -atlasView.z : -pz);
  if (!big) {
    if (max(abs(px-mapX),abs(pz-mapZ))>208) {
      const ctx=mapCanvas.getContext('2d',{alpha:false});
      mapX=px; mapZ=pz;
      ctx.setTransform(.75,0,0,.75,384-mapX*.75,384-mapZ*.75);
      drawMap(ctx,mapX,mapZ,512,false)
    }
    c.drawImage(mapCanvas,mapX-512,mapZ-512,1024,1024)
  } else {
    drawMap(c,atlasView.x,atlasView.z,450/scale,true);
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
        c.strokeStyle = '#f9c14c';
        c.lineWidth = 16;
        c.beginPath();
        c.moveTo(X, Z);
        X += offsets[i][0] * ratio;
        Z += offsets[i][1] * ratio;
        c.lineTo(X, Z);
        c.stroke()
      }
      c.fillStyle = '#f9c14c';
      c.beginPath();
      pins.push([X, Z, i]);
      c.arc(X, Z, 240 * ratio, 0, 7);
      c.fill();
      c.fillStyle = '#142634';
      c.fillText(i + 1, X, Z + 100 * ratio)
    })
  }
  if (!big && !hub.flat && hub.action) {
    const goal=hub.action.career.destination();
    for (const marker of [...hub.action.shops,...hub.action.patrols,...(goal?[goal]:[])]) {
      const location=marker.officer?.hp?marker.officer:marker;
      c.beginPath();
      c.arc(location.x,location.z,10/scale,0,2*PI);
      c.fillStyle=marker===goal?'#22ffba':marker.name ? '#f3bb47' : marker.barricade.visible?'#ef3428':'#216aff';
      c.fill();
      c.lineWidth=3/scale;
      c.strokeStyle=marker.name ? '#42281b' : '#ff5269';
      c.stroke();
    }
  }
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
    c.strokeStyle='#f9c14c';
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
    c.fillStyle = '#102236';
    c.beginPath();
    c.arc(0, 0, 23, 0, 7);
    c.fill();
    c.fillStyle = 'white';
    c.font = 'bold 26px Arial';
    c.textAlign = 'center';
    c.fillText('N', 0, 9);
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
  c.fillStyle = '#08dcb6';
  c.fill()
}

let gaugeSpeed=-1, miniX, miniZ, miniAngle;
function setText(id,value) {
  const element=$(id);
  if (element.textContent!==String(value)) element.textContent=value
}

// A round F marker floats over the car the player can get into on foot.
let hintPoint=null;
function boardHint() {
  const el=$('boardHint'), w=hub.walker;
  let target=null;
  if (w && !hub.flat && !mode && !hub.action?.interior.position) {
    const street=hub.nearStreetCar?.(w.x,w.z,2.6);
    if (hypot(w.x-x,w.z-z)<=boardingRange && accessibleFromCar(w.x,w.z)) target=[x,z,w.track];
    else if (street) target=[street.car.x,street.car.z,w.track];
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

function hud() {
  const X=hub.walker?.x ?? x, Z=hub.walker?.z ?? z, a=hub.walker?.yaw ?? angle;
  const track=hub.walker ? hub.walker.track : hub.carPassage;
  const km = Math.round(abs(speed)*3.6), percent = Math.round(roadSlope(X,Z,a,7,track)*100);
  setText('grade',Math.round(deckHeight(X,Z,track))+' m  ·  '+(percent>0 ? '+' : '')+percent+'%');
  const roadName = near && near.dist < near.s.w / 2 + 1.5 ? near.s.name : '';
  const landmark = places.find(([,u,v]) => (u-X)**2+(v-Z)**2<90**2);
  const waterfront = X > -490 && X < -305 && Z < -110 && Z > -830;
  setText('street', roadName || (waterfront ? 'Llano Amarillo' : landmark?.[0]) ||
    (near && near.dist < 6 ? 'Algeciras' : 'Campo a través'));
  if (hub.walker) {
    const d=hypot(X-x,Z-z), close=d<=boardingRange && accessibleFromCar(X,Z);
    $('carDirection').style.transform='rotate('+(atan2(x-X,Z-z)-a)+'rad)';
    setText('carDistance',d<1000 ? Math.round(d)+' m' : (d/1000).toFixed(1)+' km');
    setText('carAction',close ? 'F · Get in' : 'R · Return')
  } else {
    $('turbo').hidden=boost<=0;
    if (boost>0) $('pressure').style.transform='scaleX('+boost+')';
    setText('speed',km);
    setText('gear',gearLabel());
    if (gaugeSpeed!==km) {
      gaugeSpeed=km;
      const g=$('gauge').getContext('2d');
      g.clearRect(0,0,400,400);
      for (let i=0; i<53; i++) {
        const a=PI*(.74+i*.0292);
        g.strokeStyle=i<=km*52/maxKmh ? '#57f2cc' : i>=47 ? '#ff7754' : '#71808c';
        g.lineWidth=6;
        g.beginPath();
        g.moveTo(200+158*cos(a),200+158*sin(a));
        g.lineTo(200+179*cos(a),200+179*sin(a));
        g.stroke()
      }
    }
  }
  updateMini(X,Z,a);
  if (!hub.walker && !hub.flat && view===2) hub.drawCluster(km,percent);
  if (moved>12 && $('keys').style.opacity!=='0') $('keys').style.opacity=0
}

function updateMini(X,Z,a) {
  if (miniX!==X || miniZ!==Z || miniAngle!==a || hub.action?.patrols.length) {
    miniX=hub.action?.patrols.length ? undefined : X; miniZ=Z; miniAngle=a;
    gps();
    if (!hub.flat && !flight) hub.cabinMap.needsUpdate=true
  }
}

function updateControls() {
  const action=hub.walker ? 'Get in' : 'Get out';
  document.body.classList.toggle('walking',!!hub.walker);
  document.body.classList.toggle('cockpit',!hub.flat && !hub.walker && view===2);
  $('vehicle').title=action+' (F)';
  $('vehicle').setAttribute('aria-label',hub.walker ? 'Get in the car' : 'Get out of the car');
  $('vehicle').setAttribute('aria-pressed',String(!!hub.walker));
  document.querySelector('#touch [data-key=shift]').textContent=hub.walker ? 'Run' : 'Turbo';
  $('resume').textContent=hub.walker ? 'Resume walk' : 'Resume drive';
  $('back').textContent=flight ? 'Volver al vuelo' : hub.walker ? 'Volver a caminar' : 'Volver a conducir';
  $('mapMe').title=flight || hub.walker ? 'Centrar en mi posición' : 'Centrar en el coche';
  const hints=hub.walker ? [['WASD','Walk'],['Shift','Run'],['Space','Jump'],['Click','Shoot'],['Right click','Aim'],['Tab','Weapon wheel'],['Wheel','Change weapon'],['X','Detonate'],['C',hub.flat ? 'Zoom' : 'View'],['F',action],['R','Return']] :
    [['W S','Drive'],['A D','Steer'],['Shift','Turbo'],['Space','Brake'],['J','Jump'],['P','Wings'],['B','Boat'],['Click','Shoot'],['Tab','Weapon'],['F',action],['M','Map']];
  $('keys').innerHTML=hints.map(([keys,label])=>'<span>'+keys.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+' '+label+'</span>').join('');
  const bindings=hub.walker ? [['WASD','Walk'],['Shift','Run'],['Space or J','Jump'],['Arrows / drag','Look around'],['Click','Shoot'],['Right click','Aim'],['Tab','Weapon wheel'],['Wheel','Change weapon'],['X','Detonate sticky bombs'],['R','Return to the car']] :
    [['W / S or ↑ ↓','Accelerate, brake &amp; reverse'],['A / D or ← →','Steer'],['Space','Handbrake'],['J','Jump'],['P','Open / fold the wings and glide'],['Left drag','Flying: roll and pitch (up/down set below)'],['B','Boat mode: sail on the water'],['Click','Shoot from the window'],['Tab','Weapon wheel (fists put the gun away)'],['R','Return to the nearest road'],['Q / E or drag','Look around']];
  if (!hub.walker) bindings.push(['Shift / X','Turbo / downshift']);
  bindings.push(['F or Enter',hub.walker ? 'Get back in near the car' : 'Get out when stopped'],['C',hub.flat ? 'Change zoom' : 'Change camera']);
  if ($('game').requestPointerLock) bindings.push(['Click / Esc','Capture / release mouse']);
  if (!hub.flat) bindings.push(['G','Free flight']);
  if (!hub.flat) bindings.push(['K','Interact / engine upgrade'],['L','Robbery / brake upgrade'],['H','Crouch behind cover']);
  if (!hub.flat) bindings.push(['F2','Admin panel: spawn vehicles, wanted level']);
  bindings.push(['M','Map &amp; fast travel'],['V','Toggle engine sound']);
  $('bindings').innerHTML=bindings.map(([hotkey,label])=>'<b>'+hotkey+'</b><span>'+label+'</span>').join('');
  miniX=undefined
}

function closeMenu() {
  if (loading3D) return;
  drag = null;
  orbit = carPitch = 0;
  mode = flight ? 'flight' : '';
  $('overlay').hidden = true;
  keys = {};
  invalidate()
}

function menu(m) {
  if (m==='map' && hub.action?.locked) return teleportNotice('Termina la misión o sal al exterior antes de viajar');
  if (opening || loading3D) return;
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
  $('atlas').hidden = m !== 'map';
  clearTarget();
  if (m === 'map') {
    atlasView = {
      ...mapHome
    };
    gps(true)
  }
}
$('map').onclick = $('radar').onclick = () => menu('map');
$('pause').onclick = () => menu('pause');
$('resume').onclick = $('back').onclick = closeMenu;
$('restart').onclick = () => hub.action?.locked ? closeMenu() : spawn();
$('vehicle').onclick = () => toggleVehicle();
$('returnCar').onclick = () => toggleVehicle(true);
function changeCamera() {
  if (mode) return;
  if (hub.flat) hub.flatZoom=(hub.flatZoom+1)%3;
  else if (hub.walker) hub.walker.thirdPerson=!hub.walker.thirdPerson;
  else {
    view=(view+1)%4;
    document.body.classList.toggle('cockpit',view===2);
    if (view===2) $('keys').style.opacity=0
  }
  invalidate()
}
$('cameraView').onclick=changeCamera;

window.onkeydown = e => {
  if (opening) return;
  const k=e.key.toLowerCase();
  if(mode==='career') {
    if(k==='i' || k==='escape') {e.preventDefault();if(!e.repeat) hub.action.career.close()}
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if(!mode && !e.repeat && k==='i') return hub.action?.career.open();
  if (!mode && !e.repeat && k==='k') return hub.action?.interact();
  if (!mode && !e.repeat && k==='l') return hub.action?.secondary();
  if (!mode && !e.repeat && k==='h' && hub.walker && !hub.flat && !hub.action?.interior.position) {
    hub.walker.crouched=!hub.walker.crouched;
    return invalidate();
  }
  if (!mode && hub.action?.interior.position && ['tab','j',' ','x','c','f','r','enter'].includes(k)) return;
  if (!mode && k==='r' && hub.action?.locked) return;
  if ((k===' ' || k.startsWith('arrow')) && mode!=='pause') e.preventDefault();
  if (k==='tab' && playing() && !flight && !hub.flat) { e.preventDefault(); if (!e.repeat) wheelKey(true); return }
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
  if (k==='b' && !mode && !hub.walker && !flight) {
    boatOn=!boatOn;
    // Coming up from under the water, the hull floats the car back up.
    if (boatOn && sunk) { sunk=false; airborne=true; vy=3 }
    invalidate();
    return
  }
  if (k==='p' && !mode && !hub.walker && !hub.hover) {
    wingsOn=!wingsOn;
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
    if ((k===' ' || k==='j') && hub.walker && !hub.walker.air) { hub.walker.vj=4.6; hub.walker.air=true; invalidate() }
    if (k==='f' || k==='enter') {
      e.preventDefault();
      return toggleVehicle()
    }
    if (k==='r') return hub.walker ? toggleVehicle(true) : reset();
    // X detonates placed sticky bombs; with none placed it shifts down.
    if (k==='x') { if (!detonate() && !hub.walker) downshift(); return }
    if (k==='c') return changeCamera();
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
    keys[b.dataset.key]=true;
    invalidate()
  };
  b.onlostpointercapture = () => {
    delete keys[b.dataset.key];
    invalidate()
  }
});

let pedsBusy=false, frameId=0, last=0, hudTime=-100, dirty=true;
let careerTime=0;
// Keep the clock running when a stationary scene has no frames to draw.
setInterval(()=>{
  if(!frameId && !mode && !opening && !document.hidden && !hub.flat) wake();
},500);
function stopFrames() {
  cancelAnimationFrame(frameId);
  frameId=last=careerTime=0;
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

function frame(now) {
  frameId=0;
  if (document.hidden || !playing()) return;
  const ms=last ? now-last : 1000/60;
  const activeSeconds=careerTime && !opening ? Math.max(0,(now-careerTime)/1000) : 0;
  careerTime=now;
  if (last) sampleFrame(ms);
  last=now;
  let dt=min(.1,ms/1000);
  const force=dirty;
  dirty=false;
  let moving=false;
  if (flight) {
    hub.action?.career.tick(activeSeconds);
    fly(dt,now,force);
    moving=!!(keys.w || keys.s || keys.a || keys.d || keys.e || keys.q || keys.arrowleft ||
      keys.arrowright || keys.arrowup || keys.arrowdown)
  } else {
    const oldX=hub.walker?.x ?? x, oldZ=hub.walker?.z ?? z;
    const oldAngle=camAngle, oldSteer=steer, oldBrake=braking, oldSpeed=speed;
    if (hub.wheel) dt*=.25;
    const flameActive=flameTime>0, frameDt=dt;
    while (dt>0) {
      const step=min(dt,1/90);
      if (hub.action?.interior.position) hub.action.interior.step(step);
      else if (hub.walker) walkStep(step);
      else if (hub.hover) hoverDrive(step,dt<=step);
      else drive(step,dt<=step);
      dt-=step
    }
    const active=hub.action?.tick(frameDt,activeSeconds);
    pedsBusy=(!hub.action?.interior.position && updatePeds(frameDt)) || !!active;
    const traffic=!!hub.updateTraffic?.(frameDt);
    if (hub.walker) near=roadName(hub.walker.x,hub.walker.z,hub.walker.track);
    const input=keys.w || keys.s || keys.arrowup || keys.arrowdown;
    moving=hub.walker ? !!(input || hub.walker.air || keys.a || keys.d || keys.q || keys.e || keys.arrowleft || keys.arrowright) :
      !!(traffic || speed || input || airborne || afloat || shoulderShift!==shoulderTarget() || wingOpen!==+wingsOn || boatOpen!==+boatOn || keys.shift || boost || burning || slipNow>.05 || effectsLive() || flameTime || turningCamera || steer!==oldSteer);
    if (force || !moving || now-hudTime>65) {
      hud();
      hudTime=now
    }
    if (force || active || traffic || hub.walker || airborne || afloat || shoulderShift!==shoulderTarget() || wingOpen!==+wingsOn || boatOpen!==+boatOn || burning || slipNow>.05 || effectsLive() || flameActive || flameTime || boost || oldX!==x || oldZ!==z || oldAngle!==camAngle ||
      oldSpeed!==speed || oldSteer!==steer || oldBrake!==braking || (!hub.flat && (hub.queue.length || hub.lastChunk==null || hub.face<6))) render();
    boardHint()
  }
  updateSound();
  if (opening) {
    // Start as soon as the foreground is built. Distant tiles and the
    // remaining reflection faces can stream while the player drives.
    if (hub.flat || !hub.queue.length || hub.queue[0].distance>120**2) finishOpening();
    else if ($('percent').textContent!=='96%') loadStage(96,'Drawing the waterfront…')
  }
  if (moving || dirty || pedsBusy || (!hub.flat && (hub.queue.length || (!flight && hub.face<6)))) wake();
  else last=0
}

const places = [
  ['El Rinconcillo', -222, -3525, 1.97],
  ['Nuevo Mirador', -2350, -3610, .11],
  ['Las Palomas', -1827, -940, -.12],
  ['Avenida Juan Pérez Arriete', -660, -1050],
  ['Parque María Cristina', -738, -400, -.08],
  ['Plaza Alta', -626, -151, 2.85, 4.2],
  ['Playa de Getares', -440, 3635, 1.33],
  ['Punta Carnero', 1170, 5710, 2.84],
  ['Mercado Torroja', -474, 80, 2.65, 3.82],
  ['Estación Marítima', -94, 37, 4.1, 1.08],
  ['Kursaal', -353, 377, -1.49, -1.71],
  ['El Corte Inglés', -661, -1026, .06, -1.94],
  ['Teatro Florida', -785, 287, 4.8, 3.98],
  ['Virgen del Carmen', -508, -258.7, .06],
  ['Llano Amarillo', -391, -397, .14],
  ['Túnel de Acceso Norte',-1090,-2888,-1.553],
  ['Avenida Agua Marina',-2252,-66,1.63],
  ['Puente de La Juliana',-705,1685,1.005],
  ['A-7 · Nudo Sur',-1714,2450,.5],
  ['Núcleo 4 · Trucha', -162, 2500.4, -1.502, -1.502],
  ['Estanco 17 · Cuatro Vientos', -706.5, 790.6, 1.14, 2.71],
  ['Don Caramelo · Capitán Ontañón', -738.5, -553.8, -.177, 1.394],
  ['Taller · Algerueda', -2728.6, 1778.65, 1.098, 1.098],
  ['Puerta Europa', -2090.4, -467.3, -.75, -.75]
];
places.forEach(([n, X, Z, a, look], i) => {
  let b = document.createElement('button');
  b.textContent = (i + 1) + ' · ' + n;
  b.onclick = () => {
    if (flight) {
      if (look!=null || a!=null) flight.yaw=-(look ?? a);
      teleport({x:X,z:Z})
    } else if (hub.walker) {
      const spot=freeSpot(X,Z,hub.walker.yaw,true);
      if (!spot) return;
      hub.walker.yaw=look ?? a ?? hub.walker.yaw;
      teleport(spot)
    } else {
      spawn(X,Z,a,look);
      // The central section of Capitán Ontañón is missing from the road graph.
      if (n.startsWith('Don Caramelo')) {
        const spot=freeSpot(X,Z,a);
        if(spot) { teleport(spot); camAngle=overview=look }
      }
    }
    teleportNotice(n)
  };
  $('places').append(b)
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
const mapHelp = 'Arrastra para moverte · Rueda o +/− para acercar · Haz clic para elegir destino';

function zoomAtlas(factor, dx = 0, dz = 0) {
  const X = atlasView.x + dx / atlasView.scale, Z = atlasView.z + dz / atlasView.scale;
  const scale = max(mapHome.scale, min(2, atlasView.scale * factor));
  atlasView = {scale, x: X - dx / scale, z: Z - dz / scale};
  gps(true);
  placeMarker()
}
$('big').onwheel = e => {
  e.preventDefault();
  const {dx, dz} = mapPosition(e);
  zoomAtlas(e.deltaY < 0 ? 1.45 : 1 / 1.45, dx, dz)
};
$('zoomIn').onclick = () => zoomAtlas(1.6);
$('zoomOut').onclick = () => zoomAtlas(1 / 1.6);
$('mapHome').onclick = () => {
  atlasView = {...mapHome};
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
  if (chosen.index !== undefined) return $('places').children[chosen.index].click();
  teleport(chosen)
};
let toastTimer;
function teleportNotice(message) {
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
  $('go').textContent = 'Elige un destino en el mapa';
  $('mapHint').textContent = mapHelp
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
    $('mapHint').textContent = 'Elige un punto en tierra dentro de Algeciras.';
    return
  }
  chosen = spot;
  placeMarker();
  const p=playerPosition(), d=hypot(spot.x-p.x,spot.z-p.z);
  const distance = d < 1000 ? Math.round(d)+' m' : (d/1000).toFixed(1)+' km';
  $('mapHint').textContent = (spot.name || 'Punto elegido')+' · '+distance+
    (elevations ? ' · Altitud '+Math.round(elevation(spot.x,spot.z))+' m' : '');
  $('go').disabled = false;
  $('go').textContent = 'Ir a ' + (spot.name || 'este punto')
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
  gps(true);
  placeMarker()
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
  if (!playing() || hub.action?.locked) return;
  const b = $('mini').getBoundingClientRect();
  const dx = ((e.clientX-b.left)/b.width-.5)*420/1.04;
  const dz = ((e.clientY-b.top)/b.height-.5)*420/1.04;
  const p=playerPosition(), a=playerHeading();
  const X=p.x+dx*cos(a)-dz*sin(a), Z=p.z+dx*sin(a)+dz*cos(a);
  const spot=flight ? {x:X,z:Z} : freeSpot(X,Z,a,!!hub.walker);
  if (spot) teleport(spot);
  else teleportNotice('Elige un punto en tierra dentro de Algeciras.')
};

function teleport(spot) {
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
    hub.walker.heading=hub.walker.yaw;
    hub.walker.pitch=-.12
  } else {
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
  if (!hub.flat) hub.lastChunk=null;
  closeMenu();
  teleportNotice(near && near.dist < 6 && near.s.name ? near.s.name : 'Teletransporte completado')
}
window.onresize=resize;
$('game').addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  hub.unavailable=true;
  if (hub.flat) return;
  releaseMouse();
  if (flight) {
    flight=null;
    document.body.classList.remove('flying','hideFlightHUD');
    $('flightHelp').hidden=true;
    hub.car.visible=true;
    if (mode==='flight') closeMenu()
  }
  hub.flat=true;
  applyGraphics();
  teleportNotice('3D unavailable · Switched to top-down view')
});
$('game').addEventListener('webglcontextrestored',()=>{
  hub.unavailable=false;
  if (quality!=='2d' && ready3D) {
    hub.flat=false;
    applyGraphics()
  } else showQuality()
});
applyGraphics();
spawn();

export { x, z, angle, camAngle, speed, steer, near, mode, view, keys, overview, spawn, reset, moved, drag, orbit, flight, playerPosition, playerHeading, playing, toggleFlight, fly, clickOrigin, lookAround, releaseMouse, braking, turningCamera, setBrake, drive, render, chaseCamera, mapCanvas, mapX, mapZ, contours, getContours, drawMap, mapHome, atlasView, pins, gps, gaugeSpeed, miniX, miniZ, miniAngle, setText, hud, updateMini, updateControls, closeMenu, menu, changeCamera, frameId, last, hudTime, dirty, stopFrames, wake, invalidate, frame, places, mapPosition, chosen, mapDrag, mapHelp, zoomAtlas, toastTimer, teleportNotice, clearTarget, targetAt, placeMarker, chooseTarget, teleport };
