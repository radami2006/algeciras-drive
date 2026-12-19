import { T, scene, add, box } from '../scene/world.js';
import { localFrame } from '../scene/landmarks.js';
import { elevation } from '../core/terrain.js';
import { solidBox } from '../core/roam.js';

// Fictional boutiques facing the access lane at Puerta Europa.
const x=-2098.2,z=-480.7,a=-.915;
add(x,z,()=>localFrame(x,z,a,()=>{
  box(0,0,.2,18.5,5.75,.65,0x1e3649);
  box(0,4.14,.86,18.9,.26,1.88,0xe8c272);
  for(let i=-4;i<=4;i++) {
    box(i*2,0,.61,1.89,4.1,.15,i===0?0x173948:0x416473);
    box(i*2,1.03,.72,1.9,.065,.09,0xb7d2ca);
    if(i===0) box(0,0,.75,.09,4,.09,0xf6e6c6);
  }
  for(const s of [-1,1]) {
    box(8.99*s,0,.75,.35,4.1,.63,0xe3c584);
    box(5*s,0,.83,7.65,.45,.43,0x32404a);
    box(s*4.85,3.8,.89,7.51,.1,.25,0xfff0cc);
  }
}));
solidBox(x+.44,z+.34,18.5,.9,a,'post');
const canvas=document.createElement('canvas');
canvas.width=1536;canvas.height=120;
const ctx=canvas.getContext('2d');
ctx.fillStyle='#122536';ctx.fillRect(0,0,1536,120);
ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillStyle='#77e0d1';ctx.font='bold 46px Arial';
ctx.fillText('MOTOR',191,63);ctx.fillText('MODA',1353,63);
ctx.fillStyle='#fff7e2';ctx.font='bold 83px Arial';ctx.fillText('PUERTA EUROPA',768,64);
const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
const sign=new T.Mesh(new T.PlaneGeometry(18.5,1.37),new T.MeshBasicMaterial({map:texture}));
sign.position.set(x+.51,elevation(x,z)+5.07,z+.395);
sign.rotation.y=-a;
scene.add(sign);
