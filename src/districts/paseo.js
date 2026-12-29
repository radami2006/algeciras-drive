import { hub, register } from '../core/hub.js';
import { PI, abs, atan2, cos, hypot, key, max, min, nearest, routes, sin } from '../core/network.js';
import { insideRing, obstacleCell, solids } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cylinder, disc, pick, rand } from '../scene/world.js';
import { grove, palm, shrub, spray, stem, tuft } from '../scene/vegetation.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { parked, parkingColors } from '../scene/streets.js';
import { roadGap } from '../roads/verge.js';
import { avenueBays, tube } from '../scene/waterfront.js';
register({ get seafrontWays() { return seafrontWays }, get seafrontNorth() { return seafrontNorth }, get seafrontSouth() { return seafrontSouth }, get streetPoint() { return streetPoint }, set streetPoint(v) { streetPoint = v }, get opposing() { return opposing }, set opposing(v) { opposing = v }, get northWalk() { return northWalk }, get southWalk() { return southWalk }, get cycleTrack() { return cycleTrack }, get paintPaseo() { return paintPaseo }, set paintPaseo(v) { paintPaseo = v }, get foliageTint() { return foliageTint }, set foliageTint(v) { foliageTint = v }, get cypress() { return cypress }, set cypress(v) { cypress = v }, get avenueLamp() { return avenueLamp }, set avenueLamp(v) { avenueLamp = v }, get medianGarden() { return medianGarden }, set medianGarden(v) { medianGarden = v }, get pavementFence() { return pavementFence }, set pavementFence(v) { pavementFence = v }, get populatePaseo() { return populatePaseo }, set populatePaseo(v) { populatePaseo = v }, get solidAtBay() { return solidAtBay }, set solidAtBay(v) { solidAtBay = v } });

// On the dual carriageway north of the flag the road database uses its
// national reference. Follow both alignments when fitting the planted median.
const seafrontWays = routes.filter(r => r.name === 'N-350' && r.length > 300 &&
  r.parts.some(s => s.x < -480 && s.z > -780 && s.z < -490));
const seafrontNorth = seafrontWays.find(r => r.parts[0].z > r.parts.at(-1).Z);
const seafrontSouth = seafrontWays.find(r => r.parts[0].z < r.parts.at(-1).Z);

function streetPoint(route, t, right=0) {
  t = min(route.length, max(0,t));
  const s = route.parts.find(s => s.start+s.d >= t) || route.parts.at(-1);
  const a = (t-s.start)/s.d;
  const u = -s.left[0]*(1-a)-s.right[0]*a, v = -s.left[1]*(1-a)-s.right[1]*a;
  return {x:s.x+s.dx*(t-s.start)+u*right, z:s.z+s.dz*(t-s.start)+v*right,
    a:atan2(v,u), u, v, s}
}

function opposing(x,z,route) {
  let nearest, best = Infinity;
  for (const s of route.parts) {
    const t = max(0,min(s.d,(x-s.x)*s.dx+(z-s.z)*s.dz));
    const X = s.x+s.dx*t, Z = s.z+s.dz*t;
    const dist = hypot(X-x,Z-z);
    if (dist < best) {
      nearest = {x:X, z:Z, dist};
      best = dist
    }
  }
  return nearest
}

const northWalk = new Path2D(), southWalk = new Path2D(), cycleTrack = new Path2D();
function paintPaseo(c) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  for (const [path,w,color] of [
    [southWalk, 8.6, '#c7bca9'],
    [northWalk, 20, '#c99f84'],
    [cycleTrack, 3.48, '#ebe7db'],
    [cycleTrack, 3.16, '#b8b2a1'],
    [cycleTrack, .125, '#f4f3e7']
  ]) {
    c.strokeStyle = color;
    c.lineWidth = w;
    if (w < 1) c.setLineDash([1.54, 2.45]);
    c.stroke(path)
  }
  c.restore()
}

function foliageTint(from, r, g, b) {
  for (let j=from; j<frontTint.length; j+=3) {
    frontTint[j]*=r;
    frontTint[j+1]*=g;
    frontTint[j+2]*=b
  }
}

function cypress(x, z, y, h, detail) {
  const size = .106*h;
  const first = frontTint.length;
  stem(x,y-.05,z,x,y+h*.76,z,.102,.049,5,5);
  const n = detail && !low ? 8 : 4;
  for (let i=0; i<n; i++) {
    const a = i*2.39+.65;
    const w = size*(.84+.24*sin(i*3.48));
    const height = h*(.63+.08*sin(i*2.55));
    spray(x+w*.16*cos(a),y+.24,z+w*.16*sin(a),w,height,a,2,.63,.11);
    spray(x,y+h*.33,z,.77*w,h*.5,a,2,.73,.02);
    spray(x,y+h*.55,z,w*.45,h*.45,a,2,.84,.025)
  }
  foliageTint(first,.58,.64,.92)
}

function avenueLamp(x,z,a,h) {
  localFrame(x,z,a,() => {
    cylinder(0,0,.03,.096,h,0x93968f,8);
    cylinder(0,0,0,.138,1.08,0x787e77,8);
    for (const side of [-1,1]) {
      tube([[0,h-.19,0],[.65*side,h-.065,0],[1.55*side,h+.15,0],[2.25*side,h+.23,0]],.055,0x848682);
      box(2.42*side,h+.18,0,.87,.13,.31,0x6d7375);
      box(2.42*side,h+.15,0,.74,.043,.245,0xd7d8cb)
    }
  })
}

function medianGarden(p, width, length, i, detail) {
  localFrame(p.x,p.z,p.a,() => {
    box(0,0,0,width,.325,length+.04,0xb6b0a1);
    box(0,.325,0,width-.22,.028,length,0xeae7da);
    if (!detail) {
      shrub(0,.31,0,min(width*.51,1.4),.96,false);
      if (i%6===2) cypress(0,0,.34,5.9,false);
      return
    }
    const half = width*.5-.25;
    if (i%7===1) avenueLamp(0,0,0,10.43);
    else if (i%6===2) cypress(0,0,.34,5.52+1.2*rand(),true);
    else if (i%12===7) palm(0,0,4.27);
    else if (i%9===3) {
      box(0,.35,0,min(1.37,width-.34),.6,1.62,0x75463b);
      grove(0,0,true,.56,true)
    }
    for (let k=0; k<5; k++) {
      const t = (k-2)*.75;
      const X = min(.67,half*.61)*sin(2.68*k+i);
      const first = frontTint.length;
      shrub(X,.32,t,min(half,.62+.42*rand()),.49+.44*rand(),true);
      if (i%7===4) foliageTint(first,1.34,.33,.52);
      else if (i%9===6) foliageTint(first,1.68,1.23,.9);
      else foliageTint(first,.59,.78,.62);
      if (!low && k%2===0) tuft(-X,.33,t,.66+rand()*.41)
    }
    if (!low) for (let j=0; j<15; j++) {
      const x = (rand()*2-1)*half, z = (rand()-.5)*length;
      disc(x,.361,z,.09+rand()*.08,.096,pick([0xb4b3ad,0xd4cbbc,0xfffcf4]),5)
    }
  })
}

// Light pedestrian railings with arched ends. Leave gaps at the crossings.
function pavementFence(route, start, end, side) {
  for (let t=start; t<end; t+=2.56) {
    const p = streetPoint(route,t,side*4.97);
    // Open at the mouth of every side street.
    if ([-1.14,0,1.14].some(k=>roadGap(p.x-sin(p.a)*k,p.z+cos(p.a)*k)<.3)) continue;
    add(p.x,p.z,detail => localFrame(p.x,p.z,p.a,() => {
      const iron = 0x344446;
      for (const k of [-1,1]) box(0,0,1.14*k,.046,.99,.046,iron);
      for (const h of [.21,.92]) box(0,h,0,.047,.044,2.29,iron);
      if (detail) {
        for (let i=-6; i<=6; i++) box(0,.2,i*.16,.024,.72,.027,iron);
        for (const k of [-1,1]) {
          const A = k*1.14;
          tube([[0,.18,A],[0,.91,A],[0,1.12,A-k*.118],[0,.91,A-k*.237],[0,.17,A-k*.237]],.023,iron)
        }
      }
    }))
  }
}

function populatePaseo() {
  if (!seafrontSouth || !seafrontNorth) return;
  const n = seafrontNorth, s = seafrontSouth;
  for (let t=10; t<n.length-10; t+=2.5) {
    const p = streetPoint(n,t,13.2), q = streetPoint(s,t,8.35);
    northWalk.lineTo(p.x,p.z);
    southWalk.lineTo(q.x,q.z);
    // Slip behind the angled bays, then turn back towards the kerb.
    const delta = max(0,min(1,(p.z+715)/25,(-p.z-481)/24));
    const bike = streetPoint(n,t,7.65+delta*5.45);
    cycleTrack.lineTo(bike.x,bike.z)
  }
  for (let i=0; i*3.85<n.length-22; i++) {
    const p = streetPoint(n,11+i*3.85), q = opposing(p.x,p.z,s);
    const width = min(5.83,q.dist-9.97);
    if (width < .85 || q.dist>16 || abs(p.z+615)<4.4 || abs(p.z+818)<5) continue;
    const mid = {x:(p.x+q.x)/2,z:(p.z+q.z)/2,a:p.a};
    add(mid.x,mid.z,detail => medianGarden(mid,width,3.98,i,detail))
  }
  for (const r of [n,s]) {
    const east = r===n;
    for (let i=0; i*3.13<r.length-20; i++) {
      const p = streetPoint(r,12+i*3.13,7.34);
      const {x,z,a} = p;
      if (east ? z < -686 || z > -511 : z < -771 || z > -546) continue;
      if (abs(z+615)<7 || abs(z+683)<3 || nearest(x,z).dist<6.87) continue;
      const yaw = a+1.088;
      // The parking stripes follow each kerb independently of the car LOD.
      if (solidAtBay(x,z,yaw)) continue;
      avenueBays.push([x,z,yaw,a]);
      if ((i*3+(east?1:0))%11>1) {
        const color = parkingColors[(i*3+Math.floor(i/7))%parkingColors.length];
        parked(x,z,yaw+(i%7===4?PI:0),i===18 && east ? 0xb98a3b : color)
      }
    }
  }
  for (let i=0; i*16<n.length-18; i++) {
    const t = 14+i*16, p = streetPoint(n,t);
    const behindParking = p.z < -505 && p.z > -700;
    const L = streetPoint(n,t,behindParking ? 10.74 : 5.56);
    const tree = streetPoint(n,t+4,behindParking ? 16.65 : 11.6);
    if (hypot(tree.x+573,tree.z+824) > 17) {
      add(tree.x,tree.z,detail => {
        if (p.z < -692 || i%4===0) palm(tree.x,tree.z,5.51+rand()*2.68);
        else grove(tree.x,tree.z,true,0,detail)
      })
    }
    if (abs(L.z+615)<6 || abs(L.z+818)<7) continue;
    add(L.x,L.z,() => localFrame(L.x,L.z,L.a,() => {
      cylinder(0,0,0,.062,5.45,0x343b3c,7);
      box(.33,5.46,0,.85,.115,.23,0x303738);
      box(.56,5.42,0,.46,.042,.19,0xe9ebde);
      if (i%4===0) {
        cylinder(.41,0,0,.25,.96,0x777976,10);
        cylinder(.41,0,.96,.26,.07,0x272b2c,10)
      }
    }))
  }
  pavementFence(s,10,47,1);
  pavementFence(n,10,16,1);
  const approach = routes.find(r=>r.name==='Avenida Virgen del Carmen' &&
    r.parts.at(-1)?.X===-496.8 && r.parts.at(-1)?.Z===-468.3);
  if (approach) pavementFence(approach,approach.length-32,approach.length-11,1)
}

function solidAtBay(x,z,yaw) {
  for (const t of [-1.96,0,1.96]) {
    const X = x+sin(yaw)*t, Z = z-cos(yaw)*t;
    if ((solids.get(key(X,Z,obstacleCell)) || []).some(o => insideRing(X,Z,o.p))) return true
  }
  return false
}

populatePaseo();

export { seafrontWays, seafrontNorth, seafrontSouth, streetPoint, opposing, northWalk, southWalk, cycleTrack, paintPaseo, foliageTint, cypress, avenueLamp, medianGarden, pavementFence, populatePaseo, solidAtBay };
