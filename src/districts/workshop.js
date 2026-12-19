import { T, scene, add, box } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { solidBox } from '../core/roam.js';
import { elevation } from '../core/terrain.js';

// Align to the west wall of the existing industrial unit on La Unión.
const x=-2712.65,z=1770.5,a=Math.atan2(18.6,9.5),u=Math.cos(a),v=Math.sin(a);
const point=(i,j)=>[x+i*u-j*v,z+i*v+j*u];
const navy=0x172b42, red=0xd53832, steel=0x8e9ba2, yellow=0xfac246;
export function workshop(p) {
  const side=(p.x-x)*u+(p.z-z)*v, depth=(p.z-z)*u-(p.x-x)*v;
  if(Math.abs(side)>10 || depth<0 || depth>24) return;
  return Math.abs(side)<2.57 && depth>1.8 && depth<9.5?'bay':'near';
}

for(const s of [-1,1]) {
  solidBox(...point(s*3.35,4.8),.54,8.7,a,'post');
  solidBox(...point(s*6.45,.65),5.8,1.3,a,'post');
}
add(x,z,()=>localFrame(x,z,a,()=>{
  box(0,0,.26,18.9,5.74,.56,navy);
  box(0,4.32,.81,19,1.45,.62,red);
  box(0,4.09,4.92,7.36,.21,9.4,navy);
  box(0,4.29,9.54,7.36,.28,.16,red);
  box(0,0,.64,6,3.98,.16,0x263645);
  for(let i=0;i<20;i++) box(0,.1+i*.196,.75,5.88,.16,.09,0x5d6e7c);
  for(const s of [-1,1]) {
    const b=s*3.34;
    box(b,0,4.8,.26,.38,8.8,steel);
    box(b,1.08,4.8,.18,.12,8.8,yellow);
    for(const j of [1.2,5.1,9]) {
      box(b,0,j,.38,4.1,.38,red);
      for(let i=0;i<6;i++) box(b,.12+i*.22,j,.41,.22,.41,i%2?navy:yellow);
    }
    box(s*2.35,4.03,4.97,.2,.05,7.82,0xfffada);
    box(s*6.45,0,.81,5.8,4.1,.5,0xe2e3dd);
    for(let i=-1;i<=1;i++) {
      box(s*6.45+i*1.76,.8,1.12,1.67,2.52,.12,0x416279);
      box(s*6.45+i*1.76,1.45,1.21,1.68,.09,.08,red);
    }
    box(s*6.45,3.48,1.34,6,.24,.93,navy);
  }
}));
const building=new T.Group();
building.position.set(x,elevation(x,z),z);
building.rotation.y=-a;
scene.add(building);
const canvas=document.createElement('canvas');
canvas.width=1536;canvas.height=112;
const ctx=canvas.getContext('2d');
ctx.fillStyle='#be2927';ctx.fillRect(0,0,1536,112);
ctx.fillStyle='#fff';ctx.font='italic 900 88px Arial';ctx.fillText('ALGERUEDA',58,88);
ctx.font='bold 54px Arial';ctx.fillText('DRIVER CENTER',850,76);
const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
const sign=new T.Mesh(new T.PlaneGeometry(18.8,1.36),new T.MeshBasicMaterial({map}));
sign.position.set(0,6.12,1.14);
building.add(sign);
const tyre=new T.TorusGeometry(.36,.14,8,22);
const rubber=new T.MeshBasicMaterial({color:0x18212a});
for(const s of [-1,1]) for(let i=0;i<4;i++) {
  const wheel=new T.Mesh(tyre,rubber);
  wheel.rotation.x=Math.PI/2;
  wheel.position.set(s*4.25,.25+i*.28,1.81);
  building.add(wheel);
}
