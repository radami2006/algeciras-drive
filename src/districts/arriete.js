import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, cos, max, min, nearest, routes, sin } from '../core/network.js';
import { localObstacle } from '../core/roam.js';
import { T, add, box, cylinder, quad, rand } from '../scene/world.js';
import { grove, palm, shrub, spray, stem } from '../scene/vegetation.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { crossingNear, crossingSign } from '../scene/streets.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { avenueLamp, foliageTint, opposing, pavementFence, streetPoint } from './paseo.js';
register({ get arriete() { return arriete }, get arrieteWest() { return arrieteWest }, get quayside() { return quayside }, get cycleway() { return cycleway }, get paverJoints() { return paverJoints }, get promenadeAxis() { return promenadeAxis }, set promenadeAxis(v) { promenadeAxis = v }, get wallLine() { return wallLine }, set wallLine(v) { wallLine = v }, get fitQuay() { return fitQuay }, set fitQuay(v) { fitQuay = v }, get cutQuay() { return cutQuay }, set cutQuay(v) { cutQuay = v }, get paintArriete() { return paintArriete }, set paintArriete(v) { paintArriete = v }, get railSection() { return railSection }, set railSection(v) { railSection = v }, get whitePlanter() { return whitePlanter }, set whitePlanter(v) { whitePlanter = v }, get promenade() { return promenade }, set promenade(v) { promenade = v }, get westPavement() { return westPavement }, set westPavement(v) { westPavement = v } });

// A separate walk and cycle track run between the low hedge and the white
// seafront balustrade. Offsets are measured from the northbound carriageway.
const arriete = routes.find(r=>r.w===10 && r.length>430 && r.parts[0].z>-950);
const arrieteWest = routes.find(r=>r.w===10 && r.length>430 && r.parts[0].z<-1300);
const quayside = new Path2D(), cycleway = new Path2D(), paverJoints = new Path2D();

// The original raster rounds the coastline down to the next six-metre grid
// node. Reconstruct the flat deck from its own carriageway profile, then cut
// the triangles at the actual wall. Never change the grade of the street.
function promenadeAxis(z) {
  const s=arriete.parts.find(s=>s.z>=z && s.Z<=z);
  return s.x+(s.X-s.x)*(z-s.z)/(s.Z-s.z)
}

function wallLine(z) {
  if (!arriete || z < -1290 || z > -912) return -592;
  return promenadeAxis(z)+12.95+max(0,z+948)*.74+max(0,-1248-z)*.54
}

function fitQuay() {
  if (!arriete) return;
  const edge=[];
  for (let z=-1290; z<=-912; z+=6) {
    const x=promenadeAxis(z), shore=wallLine(z);
    const h=elevation(x,z);
    edge.push(shore,z);
    if (z<-1266 || z>-930) continue;
    for (let X=Math.ceil((x+3)/6)*6;X<=min(x+26,shore+6.5);X+=6) {
      const k=(z+9240)/6*gridWidth+(X+10560)/6;
      elevations[k]=Math.round(20*(h+.018*(X-x)/13))
    }
  }
  localObstacle([...edge,-599,-912,-599,-1290],'water');
  for (let i=0; i<edge.length-2; i+=2) {
    const [x,z,X,Z]=edge.slice(i,i+4);
    const h=elevation(x,z), H=elevation(X,Z);
    if (max(h,H)<0) continue;
    add(x,z,()=>{
      const wall=(low,hi,c,r=0)=>quad([x+r,low-h,z],[X+r,low-h,Z],
        [X+r,H-h+hi,Z],[x+r,hi,z],c);
      wall(-1.6,.02,0xaaa799);
      wall(-.37,-1.62,0x736e5c,.024)
    })
  }
}

function cutQuay(g,x,z) {
  if (x!==-720 || z < -1320 || z > -960) return g;
  const points=[],texcoords=[],light=[];
  const {position,uv,color}=g.attributes;
  const vertices=[];
  for (let i=0;i<position.count;i++) {
    const X=position.getX(i), Z=position.getZ(i);
    vertices.push([X,position.getY(i),Z,uv.getX(i),uv.getY(i),color.getX(i),X-wallLine(Z)])
  }
  for (let i=0;i<g.index.count;i+=3) {
    const poly=[];
    for(let j=0;j<3;j++) {
      const a=vertices[g.index.getX(i+j)], b=vertices[g.index.getX(i+(j+1)%3)];
      if (a[6]<=0) poly.push(a);
      if ((a[6]<0)!==(b[6]<0)) {
        const t=a[6]/(a[6]-b[6]);
        poly.push(a.map((value,k)=>value+(b[k]-value)*t))
      }
    }
    for(let j=1;j<poly.length-1;j++) for(const p of [poly[0],poly[j],poly[j+1]]) {
      points.push(p[0],p[1],p[2]);
      texcoords.push(p[3],p[4]);
      light.push(p[5],p[5],p[5])
    }
  }
  const patch=new T.BufferGeometry();
  patch.setAttribute('position',new T.Float32BufferAttribute(points,3));
  patch.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));
  patch.setAttribute('color',new T.Float32BufferAttribute(light,3));
  g.dispose();
  return patch
}
function paintArriete(c,x,z) {
  if (x < -840 || x > -600 || z < -1560 || z > -960) return;
  c.save();
  c.lineJoin = 'round';
  for (const [path,w,color] of [
    [quayside,5.25,'#b58674'],[quayside,4.59,'#c7beb0'],
    [paverJoints,.27,'#ad8171'],[cycleway,3.04,'#b69d86'],
    [cycleway,2.77,'#ede7d7'],[cycleway,2.58,'#9b948b']
  ]) {
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke(path)
  }
  c.restore()
}

function railSection(p,length) {
  add(p.x,p.z,detail=>localFrame(p.x,p.z,p.a,()=>{
    const white=0xeee9da;
    box(0,0,0,.37,.24,length+.075,0xbfb8ab);
    box(0,.96,0,.27,.15,length+.072,white);
    for (const side of [-1,1]) box(0,.1,side*(length-.3)*.5,.28,.96,.35,white);
    if (!detail) {
      box(0,.12,0,.11,.86,length,0xb5b7b2);
      return
    }
    const count=Math.floor(length/.48);
    for (let i=1;i<count;i++) {
      const t=length*(i/count-.5);
      box(0,.21,t,.138,.8,.104,white)
    }
  }))
}

function whitePlanter(p,i) {
  add(p.x,p.z,detail=>localFrame(p.x,p.z,p.a,()=>{
    box(0,.205,0,.615,.54,1.66,0xeae8db);
    box(0,.748,0,.57,.047,1.57,0x68583b);
    if (i%2===0) {
      for (let k=0;k<3;k++) shrub(0,.74+k*.29,.05,.44-.081*k,.66,detail)
    } else {
      stem(0,.75,0,0,1.26,0,.086,.093,4,6);
      for (let j=0;j<12;j++) {
        const a=j*2.39;
        spray(0,1.18,0,.19,.54+sin(j)*.25,a,3,.83,.44)
      }
    }
  }))
}

function promenade() {
  const way=arriete;
  if (!way || !arrieteWest) return;
  const length=way.length-48;
  for (let t=17;t<length;t+=2) {
    const p=streetPoint(way,t,10.45), cycle=streetPoint(way,t,6.51);
    quayside.lineTo(p.x,p.z);
    cycleway.lineTo(cycle.x,cycle.z);
    if ((t-17)%6===0) {
      const A=streetPoint(way,t,8.06), B=streetPoint(way,t,12.77);
      paverJoints.moveTo(A.x,A.z);
      paverJoints.lineTo(B.x,B.z)
    }
  }
  for (let t=21;t<length;t+=5.82) {
    const p=streetPoint(way,t,12.81);
    railSection(p,5.87)
  }
  for (let t=20;t<length;t+=1.07) {
    const p=streetPoint(way,t,4.51);
    if (crossingNear(p.x,p.z,6.5)) continue;
    add(p.x,p.z,detail=>{
      const first=frontTint.length;
      shrub(p.x,.06,p.z,.758,.675+.095*rand(),detail);
      foliageTint(first,.87,.79,.64)
    })
  }
  for (let t=28;t<length;t+=34.4) {
    const p=streetPoint(way,t,12.04);
    add(p.x,p.z,()=>localFrame(p.x,p.z,p.a,()=>{
      cylinder(0,0,0,.073,6.02,0xd4d7d1,8);
      box(-.27,5.95,0,.71,.105,.264,0x686f72);
      box(-.47,5.913,0,.45,.046,.2,0xdfded6)
    }))
  }
  for (let i=0; i*3.5<way.length-42; i++) {
    const t=24+i*3.5;
    const p=streetPoint(way,t);
    const q=opposing(p.x,p.z,arrieteWest);
    if (q.dist<7.7 || q.dist>11.89) continue;
    const mid={x:(p.x+q.x)/2,z:(p.z+q.z)/2,a:p.a};
    if (abs(mid.z+1020)<3.6 || abs(mid.z+1186)<4 || abs(mid.z+935)<4) continue;
    const w=min(1.46,max(.85,q.dist-7.45));
    add(mid.x,mid.z,()=>{
      box(mid.x,0,mid.z,w,.172,3.62,0xd0a949,p.a);
      box(mid.x,.17,mid.z,w-.24,.038,3.59,0x899e9f,p.a)
    });
    if (i%9===2) add(mid.x,mid.z,()=>avenueLamp(mid.x,mid.z,p.a,10.51));
    if (i%9===6) whitePlanter(mid,i)
  }
  for (const z of [-970,-1108]) {
    const x=nearest(-645,z).x;
    for (const signX of [x-4.45,x+4.41]) {
      add(signX,z,()=>cylinder(signX,z,0,.047,3.72,0x7d847b,7));
      crossingSign(signX,z)
    }
  }
  // Passenger exits open directly onto the broad, clear shop pavement.
  for (const z of [-979,-995,-1011,-1038]) {
    const x=-684.61-(z+996)*.09;
    add(x,z,()=>palm(x,z,5.69+rand()*.84))
  }
  for (const z of [-959,-981,-1026,-1041]) {
    const x=nearest(-692,z).x-5.77;
    add(x,z,detail=>{
      cylinder(x,z,0,.079,10.33,0x737774,8);
      if (detail) for (let k=0;k<4;k++) {
        const a=PI*.5*k+.6;
        box(x+.51*cos(a),10.02,z+.51*sin(a),1.25,.079,.084,0x7e8181,a);
        box(x+1.01*cos(a),9.98,z+1.01*sin(a),.59,.131,.248,0xaab0ad,a)
      }
    })
  }
}

function westPavement() {
  if (!arrieteWest) return;
  for (let t=15;t<arrieteWest.length;t+=5.15) {
    const p=streetPoint(arrieteWest,t,9.88);
    if (p.z > -1056 || p.z < -1189) continue;
    if (p.z > -1110 && p.z < -1100) continue;
    add(p.x,p.z,()=>localFrame(p.x,p.z,p.a,()=>{
      const gate=abs(p.z+1153)<4;
      box(0,0,0,.26,2.6,5.22,gate?0x46443d:0xc07d3b);
      box(0,2.59,0,.36,.15,5.23,0xcb9b6b);
      box(0,0,2.54,.48,2.73,.32,0xad6e37);
      if(gate)for(let k=-8;k<=8;k++)box(-.15,.06,k*.28,.05,2.51,.052,0x303435)
    }))
  }
  for (const z of [-1057,-1075,-1117,-1135,-1157,-1175,-1207,-1235,-1257]) {
    const x=nearest(-686,z).x-6.64;
    add(x,z,detail=>grove(x,z,false,0,detail))
  }
  pavementFence(arrieteWest,252,282,1);
  // Overhead wayfinding for the southbound lanes. The northbound view sees
  // the braces and back of the sign, as on the approach towards the ramp.
  add(-657,-1236,()=>localFrame(-657,-1236,.063,()=>{
    for (let d of [-1,1]) cylinder(0,d*.29,0,.11,6.56,0x959b99,8);
    for (let h of [5.06,6.45]) box(-4.18,h,0,8.57,.108,.13,0x7d8480);
    box(-4.38,5.23,0,7.88,1.14,.17,0xb0b3ac);
    for (let j=0;j<10;j++) box(-.52-j*.83,5.08,.12,.065,1.44,.079,0x727978)
  }));
  waterfrontLabel(-657,-1236,PI+.063,4.38,5.83,.112,7.71,1.09,'↑  Centro    ·    Puerto','#f5f4ec','bold','#225377')
}
fitQuay();
promenade();
westPavement();

export { arriete, arrieteWest, quayside, cycleway, paverJoints, promenadeAxis, wallLine, fitQuay, cutQuay, paintArriete, railSection, whitePlanter, promenade, westPavement };
