import { hub } from '../core/hub.js';
import { T } from '../scene/world.js';
import { furnish } from './furniture.js';
import { shopRoom } from './shopRoom.js';
import { prisonRoom } from './prisonRoom.js';

// An original interior in its own coordinate system. The outside position
// stays at the threshold so the parked vehicle and city streaming stay put.
const height=3.25, blocks=[[],[]];
let room, camera, pos, shop;
let jail,confined=false,recruited=false;
function imprison() {
  jail??=prisonRoom(T);
  camera??=new T.PerspectiveCamera(73,1,.035,32);
  document.body.classList.add('indoors');
  confined=true;recruited=false;shop=null;
  jail.helpers.position.set(0,0,0);
  pos={x:0,z:6,y:0};
  hub.walker.yaw=0;hub.walker.pitch=-.12;hub.keys={};
}
function build() {
  room=new T.Scene();
  camera=new T.PerspectiveCamera(73,1,.035,32);
  room.add(new T.HemisphereLight(0xfffaf2,0xd1ae91,1.75));
  const sun=new T.DirectionalLight(0xffebce,1.25);
  sun.position.set(3,6,2); room.add(sun);
  const items=[];
  for(const floor of [0,1]) {
    const base=height*floor;
    function box(x,y,z,w,h,d,c,solid=true) {
      items.push([x,base+y+h/2,z,w,h,d,c]);
      if(solid) blocks[floor].push([x,z,w/2+.24,d/2+.24]);
    }
    const decor=(...args)=>box(...args,false);
    const ivory=0xefe6d5, oak=0xaa7147, dark=0x3c6563;
    // Leave the stairwell open in the upper slab.
    for(let i=0;i<30;i++) {
      const z=-5.8+i*.4, full=!floor || z< -4.4 || z>.4;
      decor(full?0:-.9,-.15,z,full?10:8.2,.15,.396,[0xd3a575,0xd7ac7d,0xcfa072][i%3]);
    }
    for(const s of [-1,1]) {
      decor(s*5,0,0,.2,height,12,ivory);
      decor(0,0,s*6,10,height,.2,s===1?ivory:0x89aea3);
      decor(s*4.86,0,0,.1,.15,12,oak);
      for(const a of [-3,3]) {
        decor(a,.94,s*5.87,2,1.53,.1,0x538998);
        decor(a,1.03,s*5.78,1.82,1.36,.1,0xbbe1ef);
        decor(a,1,s*5.7,.07,1.42,.09,ivory);
        decor(a,.88,s*5.72,2.18,.1,.35,ivory);
        for(const k of [-1,1]) decor(a+k, .61,s*5.6,.32,2.03,.15,dark);
      }
      decor(s*2.35,2.78,2.9,.05,.31,.05,oak);
      decor(s*2.35,2.61,2.9,.68,.2,.68,0xffcf78);
    }
    // Short dividing walls with open doorways.
    box(-3.31,0,0,3.18,3.1,.14,ivory);
    if(floor) {
      box(3.27,0,1.12,3.4,3.1,.14,dark);
      box(1.37,0,3.98,.14,3.1,3.8,ivory);
      box(-1.22,0,-3.93,.14,3.1,3.96,ivory);
      decor(0,3.08,0,10,.17,12,ivory);
      for(let j=0;j<=11;j++) decor(3.12,0,.38-j*.43,.065,1,.065,oak);
      decor(3.12,.99,-2,.1,.1,4.87,dark);
      decor(4.05,.99,.42,1.9,.1,.1,dark);
    } else {
      decor(0,0,5.84,1.6,2.52,.13,dark);
      for(let i=0;i<7;i++) decor(0,.1+i*.33,5.75,1.42,.31,.08,oak);
      decor(-.53,1.12,5.67,.2,.06,.12,0xf6cb80);
      for(let i=0;i<16;i++) {
        const h=height*(i+1)/16;
        decor(4.02,0,.25-i*.3,1.82,h,.3,oak);
        decor(4.02,h-.04,.25-i*.3,1.88,.04,.32,0xecc28f);
      }
      // A low console and framed print on the landing wall.
      box(1.89,0,-5.34,1.68,.78,.62,dark);
      decor(1.89,1.22,-5.79,1.56,1.23,.08,oak);
      decor(1.89,1.3,-5.72,1.4,1.06,.08,0xeab269);
      decor(1.89,1.3,-5.66,1.4,.42,.04,0x337486);
    }
    furnish(box,floor);
  }
  const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),items.length);
  items.forEach(([x,y,z,w,h,d,color],i)=>{
    batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
    batch.setColorAt(i,new T.Color(color));
  });
  room.add(batch);
}
function enter(store=null) {
  shop=store;
  if(shop) shop.room??=shopRoom(T,shop.candy);
  else if(!room) build();
  camera??=new T.PerspectiveCamera(73,1,.035,32);
  document.body.classList.add('indoors');
  pos={x:0,z:shop?4.1:4.96,y:0};
  hub.walker.yaw=0; hub.walker.pitch=-.12;
  hub.keys={};
}
function leave() {
  confined=false;
  document.body.classList.remove('indoors');
  pos=null;
  hub.walker.yaw=shop?shop.yaw:1.64; hub.walker.pitch=-.12;
  shop=null;
  hub.keys={};
}
function move(x,z) {
  if(confined) {
    if(Math.abs(x)>6.65 || Math.abs(z)>7.55 ||
      jail.blocks.some(([a,b,w,d])=>Math.abs(x-a)<w && Math.abs(z-b)<d)) return;
    pos.x=x;pos.z=z;
    return;
  }
  if(shop) {
    if(Math.abs(x)>3.7 || Math.abs(z)>4.65 || z< -2.22) return;
    if(shop.room.blocks.some(([a,b,w,d])=>Math.abs(x-a)<w && Math.abs(z-b)<d)) return;
    pos.x=x;pos.z=z;
    return;
  }
  if(Math.abs(x)>4.63 || Math.abs(z)>5.39) return;
  const onStairs=x>3.1 && z<.4 && z> -4.4;
  const y=onStairs ? height*(.4-z)/4.8 : pos.y>height/2 ? height : 0;
  if(Math.abs(y-pos.y)>.15) return;
  if((x>3.1)!==(pos.x>3.1) && z> -4.4 && z<.4) return;
  if(blocks[y>height/2?1:0].some(([a,b,w,d])=>Math.abs(x-a)<w && Math.abs(z-b)<d)) return;
  Object.assign(pos,{x,y,z});
}
function step(dt) {
  const p=hub.walker,k=hub.keys;
  p.yaw+=dt*1.95*(!!(k.arrowright||k.e)-!!(k.arrowleft||k.q));
  p.pitch=Math.max(-1.35,Math.min(1.35,p.pitch+dt*1.4*(!!k.arrowup-!!k.arrowdown)));
  const f=!!k.w-!!k.s,s=!!k.d-!!k.a;
  const speed=dt*(k.shift?4:2.4)/Math.max(1,Math.hypot(f,s));
  const a=Math.sin(p.yaw),b=Math.cos(p.yaw);
  move(pos.x+speed*(s*b+f*a),pos.z);
  move(pos.x,pos.z+speed*(s*a-f*b));
  if(confined && recruited) {
    const h=jail.helpers.position;
    h.x+=(pos.x+5-h.x)*dt*2;
    h.z+=(pos.z-1.6-h.z)*dt*2;
  }
}
function render() {
  camera.aspect=hub.camera.aspect;
  camera.updateProjectionMatrix();
  camera.position.set(pos.x,pos.y+1.62,pos.z);
  camera.rotation.set(hub.walker.pitch,-hub.walker.yaw,0,'YXZ');
  hub.renderer.render(confined?jail.scene:shop?shop.room.scene:room,camera);
}
export const interior={enter,leave,step,render,get position(){return pos},
  imprison,recruit(){recruited=true},
  get shop(){return shop},
  get counter(){return shop && Math.abs(pos.x)<2.3 && pos.z< -1},
  get exit(){return pos && pos.y===0 && Math.abs(pos.x)<1.3 && pos.z>(shop?3.5:4.3)}};
