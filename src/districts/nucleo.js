import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { solidBox } from '../core/roam.js';
import { T, scene, add, box, blob, cylinder } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { kiosk } from './kiosk.js';

// Positive local Z points downhill along the driveway towards the street.
const angle = -Math.PI/2 + .069, u = Math.cos(angle), v = Math.sin(angle);
const x = -171.55, z = 2500.4;
const point = (a,b) => [x+a*u-b*v, z+a*v+b*u];
function local(p) {
  return [(p.x-x)*u+(p.z-z)*v, (p.z-z)*u-(p.x-x)*v];
}
const white=0xfffcf1, blue=0x284552, tile=0xbb6543;
const wall=(a,b,w,d)=>solidBox(...point(a,b),w,d,angle,'post');
const barrier=wall(0,5.55,4.7,.15);
for(const s of [-1,1]) {
  wall(s*4.44,2.78,.16,5.56);
  wall(s*3.4,5.55,2.16,.22);
}
wall(-3.28,3.8,.48,.48);
add(x,z, detail => localFrame(x,z,angle,()=>{
  box(0,0,.12,9.12,7.23,.29,white);
  box(0,7.15,.22,9.3,.16,.55,tile);
  box(0,3.48,.29,9.18,.18,.55,white);
  box(0,0,.32,9.05,.64,.14,0xb7a58f);
  for(const a of [-3.1,0,3.1]) for(const y of [1.14,4.43]) {
    if(!a && y<2) continue;
    box(a,y,.32,1.88,1.65,.18,blue);
    box(a,y+.08,.43,1.7,1.45,.08,0x617986);
    box(a,y,.49,.075,1.6,.06,white);
    box(a,y-.09,.43,2.06,.1,.38,white);
    if(detail) for(let j=0;j<7;j++) box(a,y+1.55-j*.075,.53,1.75,.072,.07,0xe6e1d4);
  }
  box(0,0,.38,1.68,2.97,.2,blue);
  for(let i=0;i<8;i++) box(0,.32+i*.31,.5,1.42,.29,.08,0x925439);
  box(.51,1.17,.57,.055,.49,.06,0xe6b767);
  box(0,3.12,2.98,5.1,.14,5.32,white);
  for(let i=-12;i<=12;i++) box(i*.21,3.26,2.98,.16,.09,5.32,tile);
  for(const s of [-1,1]) {
    box(s*4.44,0,2.78,.16,1.68,5.56,white);
    box(s*3.4,0,5.55,2.16,1.86,.22,white);
    box(s*2.39,0,5.55,.26,3.16,.32,white);
    box(s*3.4,1.85,5.55,2.16,.09,.3,tile);
  }
  cylinder(-3.28,3.8,0,.21,3.6,0x71503b,9);
  for(let i=0;i<15;i++) {
    const t=i*2.4;
    blob(-3.28+Math.sin(t)*.98,3.7+.64*Math.cos(3*t),3.8+Math.cos(t)*.95,
      .93,1.04,.92,[0x3f653b,0x6d8a47,0x557638][i%3]);
  }
}));

const entry = new T.Group();
entry.position.set(x,elevation(x,z),z);
entry.rotation.y=-angle;
scene.add(entry);
const label = document.createElement('canvas');
label.width=512; label.height=160;
const ctx=label.getContext('2d');
ctx.fillStyle='#15394b'; ctx.fillRect(0,0,512,160);
ctx.strokeStyle='#e7c583'; ctx.lineWidth=7; ctx.strokeRect(10,10,492,140);
ctx.font='bold 76px Arial'; ctx.fillStyle='white'; ctx.textAlign='center';
ctx.fillText('NÚCLEO 4',256,108);
const texture=new T.CanvasTexture(label);
texture.colorSpace=T.SRGBColorSpace;
const sign=new T.Mesh(new T.PlaneGeometry(1.74,.54),new T.MeshBasicMaterial({map:texture}));
sign.position.set(3.42,1.18,5.68);
entry.add(sign);
const gate=new T.Group();
entry.add(gate);
const metal=new T.MeshBasicMaterial({color:blue});
function slat(a,y,w,h) {
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,.09),metal);
  mesh.position.set(a,y,5.55); gate.add(mesh);
}
for(let i=-12;i<=12;i++) slat(i*.182,1.02,.068,2.2);
for(const y of [.12,.92,1.97]) slat(0,y,4.54,.09);
slat(0,.44,4.53,.84);
let open=false, fraction=0;
function toggle() {
  for(const p of [hub,hub.walker]) {
    if(!p) continue;
    const [a,b]=local(p), margin=p===hub?2.45:.45;
    if(Math.abs(a)<2.35+margin && Math.abs(b-5.55)<margin && open)
      return hub.teleportNotice('Despeja el paso de la verja');
  }
  open=!open;
}
function update(dt) {
  fraction=Math.max(0,Math.min(1,fraction+(open?1:-1)*dt*.84));
  gate.scale.y=1-fraction;
  gate.position.y=fraction*3.13;
  gate.visible=fraction<1;
  barrier.disabled=fraction===1;
}
export const home={local,update,toggle,inPorch(p){
  const [a,b]=local(p);
  return Math.abs(a)<4.5 && b>=0 && b<6;
},get open(){return open},get busy(){return open?fraction<1:fraction>0}};

// Public business pins projected onto the nearest street-facing building edge.
export const shops=[
  {name:'Estanco 17',x:-704.1,z:794.45,yaw:-.43,reward:340},
  {name:'Don Caramelo',x:-731.6,z:-555,yaw:-1.748,reward:260,candy:true}
];
for(const s of shops) {
  const mesh=kiosk(T,s.candy);
  mesh.position.set(s.x,elevation(s.x,s.z),s.z);
  mesh.rotation.y=Math.PI-s.yaw;
  mesh.scale.z=.53;
  scene.add(mesh);
  solidBox(s.x,s.z,5,1.3,-mesh.rotation.y,'post');
  s.cooldown=0;
}
