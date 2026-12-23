import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, cos, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { localObstacle, solidCircle } from '../core/roam.js';
import { T, add, box, cells, cylinder, quad, rand } from '../scene/world.js';
import { boulder, grove, palm, shrub } from '../scene/vegetation.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { crossingNear, crossingSign } from '../scene/streets.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { avenueLamp, foliageTint, opposing, pavementFence, streetPoint } from './paseo.js';
register({ get arriete() { return arriete }, get arrieteWest() { return arrieteWest }, get quayside() { return quayside }, get cycleway() { return cycleway }, get paverJoints() { return paverJoints }, get promenadeAxis() { return promenadeAxis }, set promenadeAxis(v) { promenadeAxis = v }, get wallLine() { return wallLine }, set wallLine(v) { wallLine = v }, get fitQuay() { return fitQuay }, set fitQuay(v) { fitQuay = v }, get cutQuay() { return cutQuay }, set cutQuay(v) { cutQuay = v }, get paintArriete() { return paintArriete }, set paintArriete(v) { paintArriete = v }, get railSection() { return railSection }, set railSection(v) { railSection = v }, get promenade() { return promenade }, set promenade(v) { promenade = v }, get westPavement() { return westPavement }, set westPavement(v) { westPavement = v } });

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
  paintYard(c);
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

// Drawn in world coordinates: add() lifts a whole piece by one height, which
// turned the median and the fence into steps wherever the avenue climbs.
function site(x,z,fn) {
  const k=key(x,z);
  if (!cells.has(k)) cells.set(k,[]);
  cells.get(k).push(fn)
}

// Kerbed bed between the carriageways, laid on the slope as one strip.
function median() {
  const nodes=[];
  for (let t=20;t<arriete.length-18;t+=1.25) {
    const p=streetPoint(arriete,t), q=opposing(p.x,p.z,arrieteWest);
    const x=(p.x+q.x)/2, z=(p.z+q.z)/2;
    const open=q.dist<7.7 || q.dist>11.89 || abs(z+1020)<3.6 || abs(z+1186)<4 || abs(z+935)<4 || crossingNear(x,z,3);
    nodes.push(open ? null : {x,z,u:p.u,v:p.v,a:p.a,w:min(1.46,max(.85,q.dist-7.45))/2})
  }
  const at=(p,r,h)=>{
    const x=p.x+p.u*r*p.w, z=p.z+p.v*r*p.w;
    return [x,elevation(x,z)+h,z]
  };
  for (let i=0;i<nodes.length;i++) {
    const a=nodes[i], b=nodes[i+1];
    if (!a) continue;
    const first=!nodes[i-1], last=!b;
    if (b) {
      localObstacle([...at(a,-1,0).filter((_,j)=>j!==1),...at(b,-1,0).filter((_,j)=>j!==1),
        ...at(b,1,0).filter((_,j)=>j!==1),...at(a,1,0).filter((_,j)=>j!==1)],'kerb');
      site((a.x+b.x)/2,(a.z+b.z)/2,()=>{
        const kerb=i%4 ? 0xcdc8bb : 0xc2bdb0;
        for (const s of [-1,1]) {
          quad(at(a,s,-.12),at(b,s,-.12),at(b,s,.17),at(a,s,.17),kerb,s<0?.7:.86);
          quad(at(a,s,.17),at(b,s,.17),at(b,s*.74,.17),at(a,s*.74,.17),kerb)
        }
        quad(at(a,-.74,.15),at(b,-.74,.15),at(b,.74,.15),at(a,.74,.15),i%3?0x73603f:0x7d6a47);
        for (const p of [first&&a,nodes[i+2]===null&&b]) if (p)
          quad(at(p,-1,-.12),at(p,1,-.12),at(p,1,.17),at(p,-1,.17),0xcdc8bb,.92)
      })
    }
    if (first || last) continue;
    if (i%25===8) {
      solidCircle(a.x,a.z,.11);
      add(a.x,a.z,()=>avenueLamp(a.x,a.z,a.a,10.51));
      continue
    }
    if (i%25===20) {
      solidCircle(a.x,a.z,.2);
      add(a.x,a.z,()=>palm(a.x,a.z,4.4+.7*sin(i)));
      continue
    }
    if (i%25===7 || i%25===9 || i%25===19 || i%25===21) continue;
    // Lantana, rosemary and grey santolina in long drifts.
    add(a.x,a.z,detail=>{
      if (!detail && i%2) return;
      const drift=Math.floor(i/11)%4, start=frontTint.length;
      shrub(a.x,.12,a.z,detail?.6:.95,(drift===1?.62:.47)+.1*rand(),detail);
      if (drift===2) foliageTint(start,1.25,.82,.42);
      else if (drift===3) foliageTint(start,1.02,1.12,1.25);
      else foliageTint(start,.76,.9,.62)
    })
  }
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
  median();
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

// One bay of the school boundary, from pillar to pillar.
function boundary(p,q,n,gate) {
  const d=hypot(q.x-p.x,q.z-p.z), u=(q.x-p.x)/d, v=(q.z-p.z)/d;
  const G=k=>elevation(p.x+u*k,p.z+v*k);
  localObstacle([p.x,p.z,q.x,q.z],'wall');
  site((p.x+q.x)/2,(p.z+q.z)/2,detail=>{
    const face=(k,K,low,hi,out,c,cap)=>{
      const P=(k,h,s)=>[p.x+u*k-v*out*s,G(k)+h,p.z+v*k+u*out*s];
      for (const s of [-1,1]) quad(P(k,low,s),P(K,low,s),P(K,hi,s),P(k,hi,s),c,s<0?1:.72);
      if (cap) quad(P(k,hi,-1),P(K,hi,-1),P(K,hi,1),P(k,hi,1),c,1.1)
    };
    box(p.x,G(0)-.4,p.z,.42,2.86,.42,0xc58a52,p.a);
    box(p.x,G(0)+2.46,p.z,.54,.11,.54,0xe2d2b4,p.a);
    if (gate) {
      face(.25,d-.25,.08,2.2,.03,0x3c4a48);
      for (let k=.3;k<d-.2;k+=.34) face(k,k+.05,.06,2.3,.06,0x2b3634);
      return
    }
    face(.2,d-.2,-.4,.92,.12,n%5===2?0xd09a62:0xc98d55);
    face(.2,d-.2,.92,1.01,.18,0xe2d2b4,true);
    for (const h of [1.12,2.14]) face(.2,d-.2,h,h+.06,.025,0x3b4644,true);
    if (detail) for (let k=.34;k<d-.2;k+=.19) face(k,k+.028,1.05,2.3,.014,0x3b4644)
  });
}

// School yard towards the avenue, between the two wings of the building. The
// plot is on the map; its concrete, court and trees are an interpretation.
const YARD=[-721,-1152.8,-715.9,-1139.6,-689,-1150,-685.7,-1141.7,-677.2,-1144.9,-675.6,-1158,-676.6,-1175.6,-681,-1177.4,-697.3,-1171.6,-694.1,-1163.4];
const COURT={x:-705.6,z:-1151.2,a:-.371,l:11.2,w:4.9};
function paintYard(c) {
  c.save();
  c.lineJoin='round';
  c.beginPath();
  for (let i=0;i<YARD.length;i+=2) c.lineTo(YARD[i],YARD[i+1]);
  c.closePath();
  c.fillStyle='#a9a498';
  c.fill();
  c.clip();
  c.strokeStyle='#8f8a7f';
  c.lineWidth=.06;
  for (let k=-60;k<60;k+=4) for (const t of [0,PI/2]) {
    const a=COURT.a+t, x=COURT.x-k*sin(a), z=COURT.z+k*cos(a);
    c.beginPath(); c.moveTo(x-60*cos(a),z-60*sin(a)); c.lineTo(x+60*cos(a),z+60*sin(a)); c.stroke()
  }
  c.translate(COURT.x,COURT.z);
  c.rotate(COURT.a);
  const {l,w}=COURT;
  c.fillStyle='#4a7a63';
  c.fillRect(-l,-w,2*l,2*w);
  c.strokeStyle='#ece9dc';
  c.lineWidth=.1;
  c.strokeRect(.3-l,.3-w,2*l-.6,2*w-.6);
  c.beginPath(); c.moveTo(0,.3-w); c.lineTo(0,w-.3); c.stroke();
  c.beginPath(); c.arc(0,0,1.8,0,2*PI); c.stroke();
  for (const s of [-1,1]) { c.beginPath(); c.arc(s*(l-.3),0,3.4,s>0?PI/2:-PI/2,s>0?PI*1.5:PI/2); c.stroke() }
  c.restore()
}
function schoolYard() {
  const line=[];
  for (let i=0;i<=6;i++) {
    const z=-1145.2-i*4.95, x=nearest(-668,z).x-7.4;
    line.push({x,z})
  }
  for (let i=0;i<6;i++) {
    const p={...line[i],a:0}, q=line[i+1];
    boundary(p,q,i,i===2);
    if (i===2) continue;
    // Bougainvillea and hedge behind the railing.
    for (const k of [.18,.5,.82]) {
      const x=p.x+(q.x-p.x)*k-1.1, z=p.z+(q.z-p.z)*k;
      add(x,z,detail=>{
        const start=frontTint.length;
        shrub(x,.05,z,.85,1.2,detail);
        if (i===4) foliageTint(start,1.5,.5,.85);
        else foliageTint(start,.72,.86,.66)
      })
    }
  }
  const last=line[6];
  site(last.x,last.z,()=>{
    box(last.x,elevation(last.x,last.z)-.4,last.z,.42,2.86,.42,0xc58a52);
    box(last.x,elevation(last.x,last.z)+2.46,last.z,.54,.11,.54,0xe2d2b4)
  });
  for (const [x,z] of [[-683,-1149.5],[-683.5,-1166.5],[-690.5,-1168.6]]) {
    solidCircle(x,z,.3);
    add(x,z,detail=>grove(x,z,true,0,detail))
  }
  for (const s of [-1,1]) {
    const x=COURT.x+s*(COURT.l-.5)*cos(COURT.a), z=COURT.z+s*(COURT.l-.5)*sin(COURT.a), a=COURT.a;
    solidCircle(x,z,.12);
    site(x,z,()=>{
      const y=elevation(x,z), X=x-s*.7*cos(a), Z=z-s*.7*sin(a);
      cylinder(x,z,y-.2,.08,3.6,0x2f6a80,7);
      box((x+X)/2,y+3.2,(z+Z)/2,.75,.09,.09,0x2f6a80,a);
      box(X,y+2.75,Z,.06,1.05,1.8,0xf2f1ea,a);
      box(X-s*.25*cos(a),y+2.95,Z-s*.25*sin(a),.45,.04,.45,0xc9542c,a)
    })
  }
}
function westPavement() {
  if (!arrieteWest) return;
  // Boundary of the school grounds: ochre plinth and pillars with a railing,
  // and a clipped hedge and cypresses showing behind it.
  for (let t=15;t<arrieteWest.length-6;t+=5.15) {
    const p=streetPoint(arrieteWest,t,9.88), q=streetPoint(arrieteWest,t+5.15,9.88);
    if (p.z > -1056 || p.z < -1189 || p.z > -1110 && p.z < -1100) continue;
    // The side lanes leave through the boundary.
    if ([p,q,{x:(p.x+q.x)/2,z:(p.z+q.z)/2}].some(({x,z})=>{
      const h=nearest(x,z);
      return h && h.s.route!==arrieteWest && h.dist<h.s.w/2+2.4
    })) continue;
    const gate=abs(p.z+1153)<4, d=hypot(q.x-p.x,q.z-p.z), u=(q.x-p.x)/d, v=(q.z-p.z)/d, n=Math.round(t/5.15);
    boundary(p,q,n,gate);
    if (gate) continue;
    for (const k of [.8,2.1,3.4,4.6]) {
      const x=p.x+u*k+p.u*1.05, z=p.z+v*k+p.v*1.05;
      add(x,z,detail=>{
        if (!detail && k!==2.1) return;
        const start=frontTint.length;
        shrub(x,.05,z,detail?.85:2.1,1.25+.2*sin(k*9+n),detail);
        if (n%6===3) foliageTint(start,1.5,.5,.85);
        else foliageTint(start,.72,.86,.66)
      })
    }
  }
  for (const z of [-1057,-1075,-1117,-1135,-1147,-1175,-1207,-1235,-1257]) {
    const x=nearest(-686,z).x-6.64;
    add(x,z,detail=>grove(x,z,false,0,detail))
  }
  // The railing stands on its own kerb between the avenue and the side lane.
  for (let t=250.4;t<284;t+=2.4) {
    const p=streetPoint(arrieteWest,t,4.97), q=streetPoint(arrieteWest,min(284,t+2.4),4.97);
    const C=(p,r,h)=>{ const x=p.x+p.u*r, z=p.z+p.v*r; return [x,elevation(x,z)+h,z] };
    site((p.x+q.x)/2,(p.z+q.z)/2,()=>{
      for (const s of [-.24,.24]) quad(C(p,s,-.12),C(q,s,-.12),C(q,s,.14),C(p,s,.14),0xcdc8bb,s<0?.7:.86);
      quad(C(p,-.24,.14),C(q,-.24,.14),C(q,.24,.14),C(p,.24,.14),0xcdc8bb)
    })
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
// The regraded nodes behind the wall stand above the tide: nothing grows there,
// nor on the promenade itself.
if (arriete) {
  const others=hub.keepClear;
  hub.keepClear=(x,z)=>z>-1296 && z<-906 && x>promenadeAxis(max(-1290,min(-912,z)))-1 && x<-560 || !!others?.(x,z)
}
promenade();
westPavement();
schoolYard();
// Loose armour stones where the quay wall runs into the natural bank.
// They lean on the wall, so they follow its line and thin out with distance.
if (arriete) for (const [z0,z1] of [[-953,-913],[-1289,-1250]]) for (let i=0;i<58;i++) {
  const n=k=>{const s=sin(i*k+z0)*43758.5453;return s-Math.floor(s)};
  const z=z0+(z1-z0)*n(12.99), out=n(78.23)**1.6*4.6, x=wallLine(z)+.5+out;
  site(x,z,detail=>boulder(x,max(-.55,min(elevation(x,z),1)+.5-out*.3),z,.7+n(3.7)*.75,detail))
}

export { arriete, arrieteWest, quayside, cycleway, paverJoints, promenadeAxis, wallLine, fitQuay, cutQuay, paintArriete, railSection, promenade, westPavement };
