import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, nearest, routes, segments, sin } from '../core/network.js';
import { solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { add, box, cover, cylinder, pavement, quad, tri } from './world.js';
import { bayTown, blockedAt, grove, palm, shrub } from './vegetation.js';
import { arcFace, localFrame } from './landmarks.js';
import { crossingNear, parked, parkedCars, parkingColors, zebra } from './streets.js';
import { seat } from './waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadGap, signalPost } from '../roads/verge.js';
import { major, partnerOf } from '../roads/profile.js';
import { placeMarkings, roadEnd, roadWidth } from './markings.js';
import { flow } from './oneways.js';
import { streetPoint } from '../districts/paseo.js';
import { cristina } from '../districts/cristina.js';
register({ get cityPoints() { return cityPoints }, set cityPoints(v) { cityPoints = v }, get paintPaths() { return paintPaths }, set paintPaths(v) { paintPaths = v }, get giveWaySign() { return giveWaySign }, set giveWaySign(v) { giveWaySign = v }, get roundaboutSign() { return roundaboutSign }, set roundaboutSign(v) { roundaboutSign = v }, get placeYield() { return placeYield }, set placeYield(v) { placeYield = v }, get paintYield() { return paintYield }, set paintYield(v) { paintYield = v }, get trafficSignal() { return trafficSignal }, set trafficSignal(v) { trafficSignal = v }, get markedCrossing() { return markedCrossing }, set markedCrossing(v) { markedCrossing = v }, get busPole() { return busPole }, set busPole(v) { busPole = v }, get mappedTree() { return mappedTree }, set mappedTree(v) { mappedTree = v } });

// Everything west of the N-357 is taken for open country (markings.js), dirt
// verges included; the streets of Los Barrios are not.
for (const r of routes) if (r.country && r.urban && r.parts.length && !r.structure) {
  const n = r.parts.filter(s => bayTown((s.x + s.X) / 2, (s.z + s.Z) / 2)).length;
  if (n > r.parts.length / 2) r.country = false
}

// Extra features use the same metre grid as the roads. Keep paths walkable
// and separate from the street index so R still returns to a full road.
function cityPoints(type, fn) {
  const values = urbanData.points[type] || [];
  for (let i=0; i<values.length; i+=2) fn(values[i],values[i+1],i/2)
}

for (const [kind,points] of urbanData.paths) {
  const path = new Path2D();
  let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
  for (let i=0; i<points.length; i+=2) {
    const a=points[i], b=points[i+1];
    path.lineTo(a,b);
    x=min(x,a);
    z=min(z,b);
    X=max(X,a);
    Z=max(Z,b)
  }
  cover(x,z,X,Z,'walks',{path,kind})
}

function paintPaths(c,tile,z=0) {
  // The cycle tracks of the south of Algeciras are green, not red.
  const surfaces = ['#b2aa94','#beb3a4','#b1a89b',z>239 && z<4000 ? '#71907a' : '#a76151','#707070','#baa683'];
  const widths = [1.73,5.25,2.4,2.72,4.52,1.58];
  c.save();
  c.lineCap=c.lineJoin='round';
  for (const {kind,path} of tile.walks) {
    const w=widths[kind];
    c.strokeStyle = kind===3 ? '#ddd4bd' : '#968a7773';
    c.lineWidth=w+.3;
    c.stroke(path);
    c.strokeStyle=surfaces[kind];
    c.lineWidth=w;
    c.stroke(path);
    if (kind===2 || kind===3) {
      c.lineCap='butt';
      c.setLineDash(kind===3 ? [1.3,1.7] : [.13,.38]);
      c.lineWidth=kind===3 ? .11 : 2.21;
      c.strokeStyle=kind===3 ? '#efefdc' : '#71675994';
      c.stroke(path);
      c.setLineDash([]);
      c.lineCap='round'
    }
  }
  c.restore()
}

function giveWaySign(x,z,a,ring) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.048,2.99,0x8e918c,6);
    for (const [r,d,k] of [[.59,.01,0x757b7a],[.575,.062,0xebebe3],[.552,.067,0xac2b26],[.394,.074,0xf6f5eb]]) {
      tri([-r,2.79+.576*r,d],[r,2.79+.576*r,d],[0,2.79-r*1.14,d],k)
    }
    // At a roundabout its sign hangs from the same post.
    if (ring) roundaboutFace(1.62,.37,detail);
    if (detail) box(0,.01,0,.14,.12,.14,0x636661)
  }))
}

function roundaboutSign(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,.11,.041,1.98,0x777e81,6);
    roundaboutFace(1.88,.49,detail)
  }))
}
function roundaboutFace(y,size,detail) {
  const f=size/.49;
  arcFace(0,y,0,.49*f,0x777e81);
  arcFace(0,y,.052,.478*f,0xe9e9da);
  arcFace(0,y,.063,.443*f,0x165ca2);
  if (!detail) return;
  const point = (angle,r) => [r*f*cos(angle),y+r*f*sin(angle),.074];
  for (let i=0; i<3; i++) {
    const t=i*PI*2/3-.91;
    for (let k=0; k<6; k++) {
      const a=t+k*.201, b=a+.202;
      quad(point(a,.25),point(b,.25),point(b,.32),point(a,.32),0xf7f6ed)
    }
    tri(point(t+1.12,.166),point(t+1.12,.39),point(t+1.78,.273),0xf7f6ed)
  }
}

function placeYield(route) {
  if (route.ring || route.length<12) return;
  const last = route.parts.at(-1);
  if (!last || !roadEnd(last,true).links.some(s=>s.route.ring)) return;
  const w = roadWidth(last), divided = !route.oneWay && w>5;
  const end = streetPoint(route,route.length-7.5,divided ? w*.25 : 0);
  const mark = {...end, width:divided ? w*.5 : w, count:min(3,divided ? route.fore : route.lanes)};
  const {x,z,a,u,v} = mark;
  cover(x-3,z-3,x+3,z+3,'yields',mark);
  // An oblique approach may already overlap the circulating lane on one
  // side. Walk that pole back to a real verge instead of planting it in asphalt.
  for (const side of !divided && w>=8 ? [1,-1] : [1]) {
    for (let d=7.5; d<min(18,route.length); d+=.9) {
      const p=streetPoint(route,route.length-d,side*(w*.5+.57));
      if (roadGap(p.x,p.z)<.24) continue;
      giveWaySign(p.x,p.z,p.a,true);
      break
    }
  }
  if (x > -750 && x < -460 && z > -940 && z < -442) {
    const [X,Z,r] = z < -666 ? [-683.1,-861.8,18.3] : [-506.4,-476.45,6.43];
    const d = hypot(x-X,z-Z);
    roundaboutSign(X+(x-X)*r/d,Z+(z-Z)*r/d,a)
  }
}

function paintYield(c,{x,z,a,width,count}) {
  c.save();
  c.translate(x,z);
  c.rotate(a);
  c.strokeStyle='#e7e4dc';
  c.lineJoin='miter';
  c.lineWidth=.165;
  const lane=width/count;
  for (let i=0; i<count; i++) {
    const center = lane*(i+.5)-width*.5;
    c.beginPath();
    c.moveTo(center-.75,.97);
    c.lineTo(center+.75,.97);
    c.lineTo(center,3.98);
    c.closePath();
    c.stroke()
  }
  c.lineWidth=.4;
  c.setLineDash([.89,.58]);
  c.beginPath();
  c.moveTo(-width*.5+.15,0);
  c.lineTo(width*.5-.15,0);
  c.stroke();
  c.restore()
}

function trafficSignal(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.076,3.58,0x415246,7);
    box(0,2.19,0,.4,1.17,.29,0x1d2723);
    if (!detail) return;
    for (let i=0; i<3; i++) {
      arcFace(0,2.42+i*.36,.16,.134,[0x21d579,0x5d4527,0x5b2725][i]);
      box(0,2.56+i*.36,.21,.33,.041,.15,0x242826)
    }
  }))
}

function markedCrossing(x,z,signal) {
  const h=nearest(x,z);
  if (!h || h.dist > 2.15 || h.s.route.ring || crossingNear(x,z,6)) return;
  const {s}=h;
  const a = atan2(s.dx,-s.dz), w=roadWidth(s);
  zebra(h.x,h.z,a,w-.26,signal ? s.route.oneWay ? 1 : 2 : 0);
  if (signal) {
    for (const e of s.route.oneWay ? [1] : [1,-1]) {
      const p=signalPost(h.x,h.z,s.dx,s.dz,w,e);
      if (p) trafficSignal(p.x,p.z,e>0 ? a : a+PI)
    }
  }
}
cityPoints('light',(x,z)=>markedCrossing(x,z,true));
cityPoints('crossing',(x,z)=>markedCrossing(x,z,false));
for (const route of routes) placeYield(route);
placeMarkings();

function busPole(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.059,3.16,0x545e5d,7);
    box(0,2.42,0,.63,.74,.082,0x245580);
    box(0,1.04,0,.42,.99,.1,0x959a98);
    if (!detail) return;
    box(0,1.1,.06,.369,.84,.025,0xe1dfd0);
    for (let k=0; k<10; k++) box(0,1.17+.067*k,.08,.28,.014,.013,0x536273);
    box(0,2.61,.046,.47,.42,.02,0xf0f0eb);
    box(0,2.73,.062,.395,.215,.012,0x233d51);
    for (const d of [-1,1]) {
      box(d*.153,2.55,.055,.086,.093,.02,0xf5f2e8);
      box(d*.155,2.49,.072,.054,.047,.017,0x275674)
    }
  }))
}
cityPoints('bus',(x,z) => {
  const h=nearest(x,z);
  if (!h || h.dist>16) return;
  const s=h.s;
  const side=(x-h.x)*(-s.dz)+(z-h.z)*s.dx > 0 ? 1 : -1;
  const w=roadWidth(s)*.5+.91;
  const a=atan2(s.dx,-s.dz)+(side>0?0:PI);
  busPole(h.x-side*s.dz*w,h.z+side*s.dx*w,a)
});
cityPoints('bench',(x,z)=>roadGap(x,z)>.6 && add(x,z,detail=>{if(detail)seat(x,z,x*.14)}));
cityPoints('waste_basket',(x,z)=>roadGap(x,z)>.4 && add(x,z,detail=>{
  if (!detail) return;
  cylinder(x,z,0,.27,.87,0x62685f,9);
  cylinder(x,z,.87,.29,.085,0x3e4543,10)
}));

function mappedTree(x,z,kind) {
  if ((nearest(x,z)?.dist??30)<5.52 || elevation(x,z)<.2) return;
  if (x<-625 && x>-704 && z<-905 && z>-1405) return;
  if (hypot(x+683,z+862)<22 || hypot(x+506,z+476)<9) return;
  if (cristina.planted(x,z)) return;
  // moret.js: the square has its own palms, set on the orthophoto.
  if (x>-514 && x<-357 && z>300 && z<372) return;
  // principe.js: the Millennium lawn, the bullring and its stairway.
  if (hypot(x+1459,z+1218.75)<19 || hypot(x+1749,z+1019.8)<52 || x>-1689 && x<-1649 && z>-1050 && z<-1019) return;
  if (x>-522 && x<-330 && z>-828 && z<-417) return;
  add(x,z,detail=>{
    if (kind==='palm') palm(x,z,7.36);
    else grove(x,z,kind==='row' || sin(x*1.32+z*.87)>.46,0,detail)
  })
}
for (const kind of ['tree','palm']) cityPoints(kind,(x,z)=>mappedTree(x,z,kind));
for (const [hedge,p] of urbanData.rows) {
  const spacing=hedge?1.52:7.7;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2], z=p[i-1], dx=p[i]-x, dz=p[i+1]-z;
    const d=hypot(dx,dz);
    for (let t=.3; t<d; t+=spacing) {
      const X=x+dx*t/d, Z=z+dz*t/d;
      if (hedge) add(X,Z,detail=>shrub(X,.04,Z,.96,1.17,detail));
      else mappedTree(X,Z,'row')
    }
  }
}

// Everyday kerbs of the western quarters, from La Piñera to the Saladillo, and
// of the towns round the bay:
// lamp posts, municipal containers and cars parked in bays cut into the
// pavement. Spacing and models are invented; nothing blocks a junction.
{
  const luck = (a, b) => { const v = sin(a * 91.7 + b * 47.3) * 43758.5453; return v - floor(v) };
  const west = (x, z) => x > -5000 && x < -1310 && z > -1000 && z < 3500 && (x < -1840 || z > -680) || x >= -1310 && x < 400 && z > 850 && z < 4400;
  // North of the centre, but for the places that rinconcillo.js, principe.js and italia.js furnish.
  const north = (x, z) => x > -3200 && x < -770 && z > -4100 && z < -950 && !(x > -935 && z < -2480) && !(x > -1840 && x < -1130 && z > -1310) && !(x > -2070 && x < -1700 && z > -1640 && z < -1330);
  const spots = new Map(), taken = { push(p) { const k = key(p[0], p[1], 8); if (!spots.has(k)) spots.set(k, []); spots.get(k).push(p) } };
  const clear = (x, z, r) => {
    const k = key(x, z, 8);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [X, Z, q] of spots.get(k + i * 10000 + j) || []) if (hypot(X - x, Z - z) <= r + q) return false;
    return true
  };
  const streets = segments.filter(s => s.name && s.d > 13 && s.w >= 4.5 && s.w <= 10 && !s.route.structure && !s.route.highwayRef &&
    !s.route.ring && !s.route.lane && !s.route.country && !s.route.earth && (north((s.x + s.X) / 2, (s.z + s.Z) / 2) || west((s.x + s.X) / 2, (s.z + s.Z) / 2) || bayTown((s.x + s.X) / 2, (s.z + s.Z) / 2)));
  // A place o metres out from the kerb, or nothing where it cannot stand.
  const kerb = (s, side, t, o, r) => {
    const nx = -s.dz * side, nz = s.dx * side, w = roadWidth(s) / 2 + o, x = s.x + s.dx * t + nx * w, z = s.z + s.dz * t + nz * w;
    const road = nearest(x, z);
    if (!road || road.s !== s || roadGap(x, z) < o - .12 || crossingNear(x, z, 7) || blockedAt(x, z, r) || !clear(x, z, r)) return null;
    return { x, z, nx, nz, home: [5, -9 - 2 * w].some(q => blockedAt(x + nx * q, z + nz * q, 5.5)) }
  };
  streets.forEach(s => {
    for (let t = 9, k = 0; t < s.d - 7; t += 27, k++) {
      const p = kerb(s, k % 2 ? 1 : -1, t, .42, .3);
      if (!p || !p.home) continue;
      const { x, z, nx, nz } = p, a = atan2(nz, nx);
      taken.push([x, z, .3]);
      solidCircle(x, z, .11);
      add(x, z, detail => {
        cylinder(x, z, 0, .1, .5, 0x4c5956, detail && !low ? 8 : 5);
        cylinder(x, z, .5, .055, 4.5, 0x5a6764, detail && !low ? 7 : 4);
        box(x - nx * .55, 4.95, z - nz * .55, 1.15, .07, .07, 0x5a6764, a);
        box(x - nx * 1.05, 4.84, z - nz * 1.05, .62, .1, .24, 0xd7d8cb, a)
      })
    }
  });
  streets.forEach(s => {
    if (s.d < 34 || luck(s.x, s.z) > .3) return;
    const t = s.d * .5, p = kerb(s, luck(s.z, s.x) < .5 ? 1 : -1, t, .75, .7);
    if (!p || !p.home) return;
    const { x, z } = p, a = atan2(s.dz, s.dx), n = luck(s.d, s.x) < .4 ? 4 : 2;
    if ([-1, 1].some(e => roadGap(x + s.dx * e * n * .66, z + s.dz * e * n * .66) < .3)) return;
    taken.push([x, z, n * .66 + .3]);
    solidBox(x, z, n * 1.32, .95, a);
    add(x, z, detail => {
      for (let i = 0; i < n; i++) {
        const q = (i - (n - 1) / 2) * 1.32, X = x + s.dx * q, Z = z + s.dz * q;
        box(X, -.05, Z, 1.18, 1.22, .88, i ? 0x7d8485 : 0x5f6769, a);
        box(X, 1.17, Z, 1.24, .17, .94, [0x5c6163, 0xe2b720, 0x2c5fae, 0x2f7d46][i], a);
        if (detail && !low) box(X, .02, Z, 1.2, .12, .9, 0x25282a, a)
      }
    })
  });
  const used = new Set();
  streets.forEach(s => {
    // One kerb of a street is for parking; the wide ones use both.
    const { route } = s, median = major(route) && route.oneWay && !!partnerOf(s, (s.x + s.X) / 2, (s.z + s.Z) / 2, 22);
    if (route.kind === 't' && route.limit > 50) return;
    const first = median || luck(s.name.length, s.name.charCodeAt(0)) < .5 ? 1 : -1;
    for (const side of s.w > 8 && !median ? [1, -1] : [first]) for (let t = s.d < 26 ? s.d / 2 : 9.5; t < s.d - 6.4; t += 5.5) {
      if (luck(s.x + t, s.z + side) > (s.z < -4600 ? .4 : s.x > -1310 && s.z > 850 ? .8 : .82)) continue;
      // Where the pavement is narrow the car stands a little further out.
      const p = kerb(s, side, t, .88, .86) || kerb(s, side, t, .6, .8);
      // North of the centre there are gaps along the kerb. There and in the south a person still has to pass behind the car.
      if (p && north(p.x, p.z) && luck(s.z + t, s.x - side) > .72) continue;
      if (p && (north(p.x, p.z) || p.x > -1310 && p.z > 850) && blockedAt(p.x + p.nx * 1.7, p.z + p.nz * 1.7, .5)) continue;
      if (!p || !p.home || abs(elevation(p.x + s.dx * 2, p.z + s.dz * 2) - elevation(p.x - s.dx * 2, p.z - s.dz * 2)) > .7) continue;
      if (blockedAt(p.x + s.dx * 1.9, p.z + s.dz * 1.9, .86) || blockedAt(p.x - s.dx * 1.9, p.z - s.dz * 1.9, .86) || !clear(p.x + s.dx * 2, p.z + s.dz * 2, 1) || !clear(p.x - s.dx * 2, p.z - s.dz * 2, 1)) continue;
      const count = parkedCars.length, shade = luck(p.x, p.z);
      parked(p.x, p.z, atan2(s.dx, -s.dz) + (side > 0 || s.route.oneWay ? 0 : PI), parkingColors[floor(shade * parkingColors.length)]);
      if (parkedCars.length > count) { parkedCars.at(-1).bay = true; used.add(route) }
    }
  });
  // One-way streets whose pavement has no room for a car: they stand on the
  // roadway along one kerb, and the traffic keeps to what is left of it
  // (lanes.js reads route.parkSide).
  const tight = new Map();
  streets.forEach(s => {
    const r = s.route, w = roadWidth(s);
    if (used.has(r) || !flow(s) || r.lanes > 1 || major(r) || r.link || r.open || w < 4.9 || w > 7.2) return;
    if (!tight.has(r)) tight.set(r, []);
    tight.get(r).push(s)
  });
  for (const [r, parts] of tight) {
    const spotsOf = side => parts.flatMap(s => {
      const list = [];
      for (let t = 9.5; t < s.d - 9; t += 5.6) {
        if (luck(s.x + t, s.z - side) > .74) continue;
        const p = kerb(s, side, t, -.75, .5);
        // Not across the mouth of another street.
        if (p && (pavement.get(key(p.x, p.z))?.streets || []).some(q => { const k = max(0, min(q.d, (p.x - q.x) * q.dx + (p.z - q.z) * q.dz)); return q.route !== r && !q.route.structure && hypot(p.x - q.x - q.dx * k, p.z - q.z - q.dz * k) < roadWidth(q) / 2 + 3 })) continue;
        // Nor inside a bend, where the next stretch passes closer.
        if (p && parts.some(q => { if (abs(p.x - q.x - q.X + p.x) > abs(q.X - q.x) + 40 || abs(p.z - q.z - q.Z + p.z) > abs(q.Z - q.z) + 40) return false; const k = max(0, min(q.d, (p.x - q.x) * q.dx + (p.z - q.z) * q.dz)); return q !== s && hypot(p.x - q.x - q.dx * k, p.z - q.z - q.dz * k) < roadWidth(q) / 2 - .5 })) continue;
        if (p?.home && abs(elevation(p.x + s.dx * 2, p.z + s.dz * 2) - elevation(p.x - s.dx * 2, p.z - s.dz * 2)) < .7 &&
          [-2.1, 2.1].every(e => !blockedAt(p.x + s.dx * e, p.z + s.dz * e, .75) && clear(p.x + s.dx * e, p.z + s.dz * e, .8))) list.push([p.x, p.z, atan2(s.dx, -s.dz)])
      }
      return list
    });
    const a = spotsOf(1), b = spotsOf(-1), list = a.length >= b.length ? a : b;
    if (list.length < 2) continue;
    r.parkSide = list === a ? 1 : -1;
    for (const [x, z, h] of list) parked(x, z, h, parkingColors[floor(luck(x, z) * parkingColors.length)], true)
  }
}

export { cityPoints, paintPaths, giveWaySign, roundaboutSign, placeYield, paintYield, trafficSignal, markedCrossing, busPole, mappedTree };
