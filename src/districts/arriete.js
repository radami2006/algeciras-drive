import { hub, register } from '../core/hub.js';
import { elevation, elevations, gridWidth } from '../core/terrain.js';
import { PI, abs, atan2, cos, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { localObstacle, solidCircle } from '../core/roam.js';
import { T, add, box, cells, cylinder, quad, rand } from '../scene/world.js';
import { boulder, grove, palm, shrub } from '../scene/vegetation.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { crossingNear, crossingSign } from '../scene/streets.js';
import { waterfrontLabel } from '../scene/waterfront.js';
import { avenueLamp, foliageTint, opposing, pavementFence, streetPoint } from './paseo.js';
register({ get arriete() { return arriete }, get arrieteWest() { return arrieteWest }, get quayside() { return quayside }, get cycleway() { return cycleway }, get paverJoints() { return paverJoints }, get promenadeAxis() { return promenadeAxis }, set promenadeAxis(v) { promenadeAxis = v }, get wallLine() { return wallLine }, set wallLine(v) { wallLine = v }, get fitQuay() { return fitQuay }, set fitQuay(v) { fitQuay = v }, get cutQuay() { return cutQuay }, set cutQuay(v) { cutQuay = v }, get paintArriete() { return paintArriete }, set paintArriete(v) { paintArriete = v }, get railing() { return railing }, set railing(v) { railing = v }, get promenade() { return promenade }, set promenade(v) { promenade = v }, get westPavement() { return westPavement }, set westPavement(v) { westPavement = v } });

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

// White concrete balustrade of the promenade: plinth, fins and coping run as
// one line. Neighbouring lengths share their end section, and the height is
// that of the pavement averaged over some metres, so that the top is straight.
const RAIL=5.82;
function railing(way,start,end,right) {
  const level=t=>{
    let sum=0;
    for (let k=-6;k<=6;k++) { const p=streetPoint(way,t+k*3,right); sum+=elevation(p.x,p.z) }
    return sum/13
  };
  const nodes=[], white=0xeee9da, stone=0xbfb8ab;
  for (let t=start;t<end;t+=RAIL) {
    const p=streetPoint(way,t,right);
    nodes.push({...p,h:level(t)})
  }
  // One normal for each joint, half way between those of its two lengths.
  nodes.forEach((n,i)=>{
    const a=nodes[max(0,i-1)], b=nodes[min(nodes.length-1,i+1)], d=hypot(b.x-a.x,b.z-a.z);
    n.nx=-(b.z-a.z)/d; n.nz=(b.x-a.x)/d
  });
  for (let i=0;i<nodes.length-1;i++) {
    const p=nodes[i], q=nodes[i+1], length=hypot(q.x-p.x,q.z-p.z), turn=atan2(p.x-q.x,q.z-p.z);
    const at=(n,r,h)=>[n.x+n.nx*r,n.h+h,n.z+n.nz*r];
    const beam=(r,low,high,color,caps)=>{
      for (const s of [-1,1]) quad(at(p,s*r,low),at(q,s*r,low),at(q,s*r,high),at(p,s*r,high),color,s*p.nx>0?1:.8);
      quad(at(p,-r,high),at(q,-r,high),at(q,r,high),at(p,r,high),color,1.08);
      if (caps) quad(at(p,-r,low),at(q,-r,low),at(q,r,low),at(p,r,low),color,.6);
      if (!i) quad(at(p,-r,low),at(p,r,low),at(p,r,high),at(p,-r,high),color,.85);
      if (i===nodes.length-2) quad(at(q,-r,low),at(q,r,low),at(q,r,high),at(q,-r,high),color,.85)
    };
    site((p.x+q.x)/2,(p.z+q.z)/2,detail=>{
      beam(.185,-.45,.24,stone);
      beam(.15,.95,1.1,white,true);
      if (!detail) { beam(.055,.24,.95,0xb5b7b2); return }
      // A broader pillar at each joint, thin fins between them.
      const count=12;
      for (let k=0;k<count+(i===nodes.length-2);k++) {
        const f=k/count, r=k%count?.05:.15;
        localFrame(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f,turn,()=>box(0,p.h+(q.h-p.h)*f+.2,0,k%count?.17:.25,.78,2*r,white))
      }
    })
  }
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
        const kerb=0xd9b64a; // yellow paint, as along the whole avenue
        for (const s of [-1,1]) {
          quad(at(a,s,-.12),at(b,s,-.12),at(b,s,.17),at(a,s,.17),kerb,s<0?.7:.86);
          quad(at(a,s,.17),at(b,s,.17),at(b,s*.74,.17),at(a,s*.74,.17),kerb)
        }
        quad(at(a,-.74,.15),at(b,-.74,.15),at(b,.74,.15),at(a,.74,.15),0xc9c4b6);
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
    // White planter boxes, two by two, on the painted kerb.
    if (i%25===7 || i%25===9 || i%5>1) continue;
    add(a.x,a.z,detail=>{
      box(a.x,.1,a.z,.74,.55,1.12,0xeceae3,a.a);
      if (!detail && i%2) return;
      const drift=Math.floor(i/11)%4, start=frontTint.length;
      shrub(a.x,.5,a.z,.5,(drift===1?.62:.47)+.1*rand(),detail);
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
  // It ends at the steps of the Torre del Almirante square.
  let last=21;
  while (last<length && streetPoint(way,last,12.81).z>=-1311) last+=1;
  railing(way,21,last,12.81);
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

// One length of the long ochre wall of the plot (Street View, 2026).
function boundary(p,q) {
  const d=hypot(q.x-p.x,q.z-p.z), u=(q.x-p.x)/d, v=(q.z-p.z)/d, ochre=0xd9a03c;
  localObstacle([p.x,p.z,q.x,q.z],'wall');
  site((p.x+q.x)/2,(p.z+q.z)/2,()=>{
    const P=(k,h,s)=>{const x=p.x+u*k,z=p.z+v*k;return [x-v*.13*s,elevation(x,z)+h,z+u*.13*s]};
    for (const s of [-1,1]) quad(P(0,-.4,s),P(d,-.4,s),P(d,2.3,s),P(0,2.3,s),ochre,s<0?1:.74);
    quad(P(0,2.3,-1),P(d,2.3,-1),P(d,2.3,1),P(0,2.3,1),0xe0b25c,1.1)
  })
}
function westPavement() {
  if (!arrieteWest) return;
  // A long wall behind a strip of lawn with old trees.
  for (let t=15;t<arrieteWest.length-6;t+=5.15) {
    const p=streetPoint(arrieteWest,t,9.88), q=streetPoint(arrieteWest,t+5.15,9.88);
    if (p.z > -1056 || p.z < -1189) continue;
    // The side lanes leave through the boundary.
    if ([p,q,{x:(p.x+q.x)/2,z:(p.z+q.z)/2}].some(({x,z})=>{
      const h=nearest(x,z);
      return h && h.s.route!==arrieteWest && h.dist<h.s.w/2+1.4
    })) continue;
    boundary(p,q)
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
// Loose armour stones where the quay wall runs into the natural bank.
// They lean on the wall, so they follow its line and thin out with distance.
if (arriete) for (const [z0,z1] of [[-953,-913],[-1289,-1250]]) for (let i=0;i<58;i++) {
  const n=k=>{const s=sin(i*k+z0)*43758.5453;return s-Math.floor(s)};
  const z=z0+(z1-z0)*n(12.99), out=n(78.23)**1.6*4.6, x=wallLine(z)+.5+out;
  site(x,z,detail=>boulder(x,max(-.55,min(elevation(x,z),1)+.5-out*.3),z,.7+n(3.7)*.75,detail))
}

export { arriete, arrieteWest, quayside, cycleway, paverJoints, promenadeAxis, wallLine, fitQuay, cutQuay, paintArriete, railing, promenade, westPavement };
