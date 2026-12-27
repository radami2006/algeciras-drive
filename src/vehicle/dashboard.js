import { hub, register } from '../core/hub.js';
import { PI, atan2, cos, max, min, sin } from '../core/network.js';
import { T, camera } from '../scene/world.js';
import { bonnet, car, exterior, greenhouse, tag, wheels } from './coupe.js';
import { cabinMap, cabinOf, paintFaces, placeOf } from './cabins.js';
import { seatDriver } from './driver.js';
register({ get cabin() { return cabin }, get cabinMap() { return cabinMap }, get drawCluster() { return drawCluster }, get driverCamera() { return driverCamera } });

// The view from the seat. `frame` moves with the body on its springs, and
// holds the cabin (vehicle/cabins.js) and the player's figure, so that both
// sit in the model wherever it leans.
const frame=new T.Group(), cabin=new T.Group(), pivot=new T.Vector3(0,.38,0), at=new T.Vector3();
car.add(frame); frame.add(cabin);
cabin.visible=false;
let fitted=null, painted='', travelled=0, last=0;
// Out of the way in every vehicle but the one it belongs to.
function fit(place) {
  if (fitted===place) return;
  fitted=place; painted='';
  cabin.clear();
  if (place) cabin.add(cabinOf(place).group)
}
function drawCluster(km,percent) {
  if (!fitted) return;
  const c=hub.craft, now=performance.now()/1000, dt=min(1,now-last), h=hub.clock?.hour ?? 12; last=now;
  travelled+=Math.abs(hub.speed)*dt;
  const s={km, kn:Math.abs(hub.speed)*1.944, rpm:(c?.rpm ?? hub.rpm)/1000, gear:c ? '' : hub.gearLabel(), fuel:.62, trip:travelled, hour:Math.floor(h)%24, minute:Math.floor(h%1*60), steer:hub.steer, time:now,
    pitch:c ? c.pitch : 0, roll:c ? c.roll : 0, head:(hub.angle*180/PI%360+360)%360, ft:max(0,(hub.cy ?? 0)*3.281), vs:c?.vy || 0, power:c?.power ?? min(1,(hub.rpm || 0)/6500), burn:c?.burn || 0, gearDown:c?.model?.userData.parts?.gear?.visible ?? true,
    lights:hub.sunUniforms.lampK.value>.3, brake:!!hub.keys[' '], left:false, right:false};
  const key=[km,s.gear,(s.rpm*12|0),s.minute,(s.steer*8|0),(s.head|0),(s.ft/5|0),(s.pitch*60|0),(s.roll*60|0),(s.power*30|0),s.brake,s.lights,s.gearDown].join();
  if (key===painted) return;
  painted=key;
  paintFaces(cabinOf(fitted),s)
}
// Puts the figure in its seat, and in the views from within the camera at its
// eyes (or over the bonnet). False if the view is from outside.
function driverCamera(onFoot=false,up=0) {
  const skin=hub.carSkin, place=skin && !hub.walker ? placeOf() : null, inside=!onFoot && hub.view>1 && !!place, first=inside && (hub.view===2 || !place.nose);
  // The coupe of the first days: only until there is another model.
  greenhouse.visible=exterior.visible=bonnet.visible=tag.visible=!skin;
  for (const wheel of wheels) wheel.visible=!skin;
  const sway=skin?.userData.sway;
  if (sway) {
    frame.rotation.set(sway.y,0,sway.x);
    at.copy(pivot).applyEuler(frame.rotation);
    frame.position.copy(pivot).sub(at); frame.position.y+=sway.z
  } else { frame.position.set(0,0,0); frame.rotation.set(0,0,0) }
  cabin.visible=first;
  if (skin) dressModel(skin,place,first);
  if (place) seatDriver(place,frame,first);
  if (first) {
    fit(place);
    const c=cabinOf(place);
    if (c.turn) c.turn.rotation.z=-turnOf()*c.ratio;
    c.group.position.set(0,0,0)
  }
  if (!inside) return false;
  frame.updateMatrix();
  at.set(...(first ? place.eye : place.nose)).applyMatrix4(frame.matrix);
  camera.position.copy(at).applyQuaternion(car.quaternion).add(car.position);
  camera.quaternion.copy(car.quaternion).multiply(frame.quaternion);
  const swing=atan2(sin(hub.camAngle-hub.angle),cos(hub.camAngle-hub.angle));
  camera.rotateY(-max(-2.2,min(2.2,swing)));
  camera.rotateX((first ? -(place.look ?? .12) : -.06)+up);
  return true
}
// How far the wheel is turned, to the right; the hands go with it.
const turnOf=()=>max(-1,min(1,hub.steer))*1.05;
// The model as seen from its own seat: a shell with nothing inside is hidden,
// the others show the inner side of their skin and leave out the plain wheel.
let dressed=null, how='';
function dressModel(skin,place,first) {
  const key=place ? place.id+first : '';
  skin.visible=!(first && place.shell);
  if (dressed===skin && how===key) return;
  dressed=skin; how=key;
  const u=skin.userData, body=u.body, own=first && !place.kind;
  if (u.plain) u.plain.value=first ? 0 : 1;
  if (body && !u.plain && body.material[0]) { body.material[0].side=own ? T.DoubleSide : T.FrontSide; body.material[0].needsUpdate=true; if (body.material[0].uniforms.plain) body.material[0].uniforms.plain.value=first ? 0 : 1 }
}

export { cabin, cabinMap, drawCluster, driverCamera, turnOf };
