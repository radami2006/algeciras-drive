import { hub, register } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, junctions, max, min, roads, sea, sin } from '../core/network.js';
import { gridWidth } from '../core/terrain.js';
import { insideRing } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, box, cylinder, mesh, pick, quad, rand, scene } from './world.js';
import { partitionScenery } from './panorama.js';
import { localFrame } from './landmarks.js';
import { parked, parkingColors } from './streets.js';
import { onYard } from '../roads/raildata.js';
import { atm, atmGLSL } from './skystate.js';
register({ get portFinish() { return portFinish }, get harbour() { return harbour }, get settleBerth() { return settleBerth }, set settleBerth(v) { settleBerth = v }, get girder() { return girder }, set girder(v) { girder = v }, get shipCrane() { return shipCrane }, set shipCrane(v) { shipCrane = v }, get freightColours() { return freightColours }, get cargoRow() { return cargoRow }, set cargoRow(v) { cargoRow = v }, get freightTerminal() { return freightTerminal }, set freightTerminal(v) { freightTerminal = v }, get hull() { return hull }, set hull(v) { hull = v }, get containership() { return containership }, set containership(v) { containership = v }, get oldSeed() { return oldSeed } });

// Quays are visible from most of the waterfront, well beyond the building
// streaming radius. Batch whole berths into a small number of static meshes.
const portFinish = new T.ShaderMaterial({
  vertexColors:true,
  uniforms:{...atm},
  side:T.DoubleSide,
  vertexShader:`
    varying vec3 pigment,w;
    void main(){
      w=position;
      pigment=color;
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader:`
    varying vec3 pigment,w;
    ${atmGLSL}
    void main(){
      vec3 n=normalize(cross(dFdx(w),dFdy(w)));
      float d=distance(w,cameraPosition);
      vec3 sky=hazeTint*vec3(1.01,1.02,1.03);
      float sun=max(0.,dot(n,sunVec));
      vec3 rgb=sqrt(pigment*(skyLightRaw(sun)+vec3(.5,.3,.12)*lampK*(1.-smoothstep(4.,46.,w.y))));
      float air=1.-exp(-d*.000193);
      gl_FragColor=vec4(mix(rgb,sky,air),1.);
    }`
});
const harbour = new T.Group();

// The six-metre relief grid steps along every quay. Square its nodes to the
// surveyed coastline (OpenStreetMap ring in city.js): level ground up to the
// edge, deep water outside. puertovivo.js covers the last metres with the
// coping. Vertices 330-404 are Isla Verde and El Saladillo, 422-478 the
// terminals, the fingers and Llano Amarillo. Edge height is approximate.
const QUAY = 2.7;
// 302-327 are the outer breakwater, the slipway, the mole and the southern
// shore of El Saladillo, on lower ground: their height is the third value.
const quayRuns = [[302,327,2.1],[327,336],[356,404],[422,478]];
// Edges that end in a slope of rock, not in a wall (PNOA orthophoto).
const rocky = i => i>=302 && i<317 || i>=323 && i<327 || i>=366 && i<368;
(() => {
  const h = hub.elevations, edges = [];
  if (!h) return;
  // Level ground for the Real Club Náutico (districts/nautico.js).
  for (let i=floor((108+10560)/6); i<=(246+10560)/6; i++) for (let j=floor((1364+9240)/6); j<=(1476+9240)/6; j++) {
    const x=i*6-10560, z=j*6-9240, k=i+j*gridWidth;
    const far=([a,b,A,B]) => hypot(max(a-x,0,x-A),max(b-z,0,z-B));
    const d=min(far([127,1382,177,1458]),far([176,1433,229,1458]));
    if (d<13 && h[k]>20) h[k]=Math.round(42+(h[k]-42)*max(0,d-1)/12)
  }
  for (const [a,b,top=QUAY] of quayRuns) for (let i=a;i<b;i++) edges.push([sea[2*i],sea[2*i+1],sea[2*i+2],sea[2*i+3],top,rocky(i)]);
  const nodes = new Map();
  for (const [x,z,X,Z,top,rock] of edges) {
    const u=X-x, v=Z-z, l=u*u+v*v || 1;
    for (let i=floor((min(x,X)-24+10560)/6); i<=(max(x,X)+24+10560)/6; i++)
      for (let j=floor((min(z,Z)-24+9240)/6); j<=(max(z,Z)+24+9240)/6; j++) {
        const a=i*6-10560, b=j*6-9240, t=max(0,min(1,((a-x)*u+(b-z)*v)/l));
        const d=hypot(a-x-u*t,b-z-v*t), k=i+j*gridWidth;
        if (d<24 && d<(nodes.get(k)?.[2] ?? Infinity)) nodes.set(k,[a,b,d,top,rock])
      }
  }
  for (const [k,[a,b,d,top,rock]] of nodes) {
    if (insideRing(a,b,sea)) { if (d<16) h[k]=rock ? Math.round(max(-5,top-max(0,d-1.5)*.78)*20) : -100 }
    else {
      const t=max(0,min(1,(d-11)/12)), land=max(h[k]*.05,1.6);
      h[k]=Math.round((top*(1-t)+land*t)*20)
    }
    // Room for the slipway of the sailing school (nautico.js).
    if (a>=210 && a<=234 && b>=1398 && b<=1416) h[k]=b>1412 ? 34 : -60
  }
  // Where a wall meets a slope of rock the ground closes the corner:
  // otherwise the deep node beside it opens a hole under the end of the quay.
  for (const [a,b,top=QUAY] of quayRuns) for (let i=a+1;i<b;i++) {
    if (rocky(i-1)===rocky(i)) continue;
    const x=sea[2*i], z=sea[2*i+1], y=min(top,2.1);
    if (x>205 && x<240 && z>1392 && z<1422) continue;
    for (let n=floor((x-12+10560)/6); n<=(x+12+10560)/6; n++) for (let m=floor((z-12+9240)/6); m<=(z+12+9240)/6; m++) {
      const d=hypot(n*6-10560-x,m*6-9240-z), k=n+m*gridWidth;
      if (d<12) h[k]=max(h[k],Math.round((y-max(0,d-5)*.9)*20))
    }
  }
})();
function settleBerth() {
  const part=mesh(portFinish);
  partitionScenery(part,part.geometry,310);
  part.layers.enable(1);
  harbour.add(part)
}

// A rectangular steel member between any two points in a vertical plane.
function girder(x,y,z,X,Y,Z,r,c) {
  const h=hypot(X-x,Z-z);
  if (h<.001) {
    box(x,min(y,Y),z,2*r,abs(y-Y),2*r,c);
    return
  }
  const u=(X-x)/h,v=(Z-z)/h;
  const L=hypot(h,Y-y);
  const c1=r*(Y-y)/L, c2=r*h/L;
  const vertices=[];
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const p=[a*v*r+b*c1*u,-b*c2,-a*u*r+b*c1*v];
    vertices.push([[x+p[0],y+p[1],z+p[2]],[X+p[0],Y+p[1],Z+p[2]]])
  }
  for (let i=0;i<4;i++) {
    const [a,b]=vertices[i], [d,e]=vertices[(i+1)%4];
    quad(a,b,e,d,c,1-.075*i)
  }
}

// Ship-to-shore gantry, local +x over the water. Proportions follow the class
// of crane that serves 24-row ships: 30 m rail gauge (24 m on the short
// diagonal quay, both from OpenStreetMap rails), boom deck at 47 m, outreach
// about 62 m, backreach about 20 m. Heights and outreach are approximate.
// puertovivo.js moves the trolleys, so none is drawn here.
const cranes = [];
const CRANE = { deck:47, portal:13, tip:g => g/2+62, back:g => -g/2-24, beam:8 };
function shipCrane(x,z,a,raised,k,gauge=30) {
  cranes.push({x,z,a,raised,k,gauge});
  localFrame(x,z,a,()=>{
    const steel=[0x3f7f97,0x4d8ea6,0x2f6f88][k%3], dark=0x24485a, frost=0xe6e5d9, rail=0xd9a427;
    const g=gauge/2, b=QUAY, D=CRANE.deck, lift=raised ? 1.22 : 0;
    const tip=[g+62*cos(lift),D-1.6+62*sin(lift)];
    for (const t of [-1,1]) {
      for (const s of [-1,1]) {
        // Bogies: a balance beam over two trucks of wheels.
        box(g*s,b+1.5,11*t,1.7,1.5,10.6,dark);
        for (const q of [-3.4,3.4]) {
          box(g*s,b+.35,11*t+q,1.35,1.2,3.4,0x39434a);
          if (!low) for (const w of [-1.1,1.1]) cylinder(g*s,11*t+q+w,b,.42,.5,0x1d2225,6)
        }
        girder(g*s,b+2.6,11*t,g*s,D-3,8.6*t,.95,steel);
        girder(g*s,b+12,11*t*.99,0,D-4,8.5*t,.36,steel)
      }
      box(0,b+10.9,10.9*t,2*g,2,1.7,steel);
      girder(-g,b+13,10.6*t,g,D-6,8.7*t,.3,steel);
      // Main girder and hinged boom.
      const from=CRANE.back(gauge);
      box((from+g)*.5,D-3,8*t,g-from,3,2.2,steel);
      girder(g,D-1.6,8*t,tip[0],tip[1],8*t,1.1,steel);
      girder(g,D-.35,8*t,tip[0],tip[1]+1.25,8*t,.1,rail);
      // A-frame, forestays and backstays.
      girder(-3,D,9.1*t,g-4,D+33,4*t,.62,steel);
      girder(g,D,9.1*t,g-4,D+33,4*t,.62,steel);
      for (const f of [.45,.92]) girder(g-4,D+33,4*t,g+(tip[0]-g)*f,D-1.6+(tip[1]-D+1.6)*f,8.6*t,.15,dark);
      girder(g-4,D+33,4*t,from+3,D,8.6*t,.15,dark);
      box(tip[0],tip[1]-1,8*t,1.4,1.7,2.4,0xc05a35)
    }
    for (const s of [-1,1]) {
      box(g*s,b+10.9,0,1.7,2,20.5,steel);
      box(g*s,D-3,0,1.6,2.4,15,steel)
    }
    for (let i=0;i<(low ? 3 : 6);i++) {
      const f=(i+.7)/6.2*(low ? 2 : 1);
      if (f<1) girder(g+(tip[0]-g)*f,D-2+(tip[1]-D+1.6)*f,-7,g+(tip[0]-g)*f,D-2+(tip[1]-D+1.6)*f,7,.3,steel)
    }
    box(g-4,D+32.4,0,2,1.3,9.6,steel);
    // Machinery house over the backreach, with doors, vents and a red band.
    const m=CRANE.back(gauge)+8.5;
    box(m,D+.2,0,15,5.6,13.4,frost);
    box(m,D+5.8,0,15.6,.4,14,dark);
    box(m,D+1,0,15.1,.7,13.5,0xb8562f);
    if (!low) for (const t of [-1,1]) for (let i=-2;i<=2;i++) box(m+i*2.7,D+2.7,6.75*t,1.5,1.5,.1,0x51636c);
    box(g+1.2,D-7,-10.4,3,2.6,2.6,frost);
    box(g+1.2,D-6.2,-10.4,3.06,1.2,2.66,0x223640)
  })
}

const freightColours=[0x944230,0x326b83,0x4c9589,0xc3b89f,0x773f3b,0xbb7243,0xe1dfd3,0x818993,0x496780,0x579fae];
function cargoRow(x,z,a,n,levels,base=3.1) {
  // Corrugated sides, corner castings and deep gaps read as horizontal
  // stripes at street distance. Use a single block for a stack of one colour.
  localFrame(x,z,a,()=>{
    for (let j=0;j<n;j++) {
      const t=12.36*j;
      const count=1+floor(rand()*levels);
      for (let k=0;k<count;k++) {
        const c=pick(freightColours);
        box(0,base+2.64*k,t,2.51,2.57,12.08,c);
        box(-1.28,base+2.64*k+.25,t-4.81,.06,1.92,.91,0xdee0d8)
      }
    }
  })
}

function freightTerminal() {
  // Muelle Juan Carlos I: crane axis from the rails mapped in OpenStreetMap,
  // (312,-558)-(367,-2018) and (342,-556)-(397,-2018). How the cranes are
  // spread along it was compared with the PNOA orthophoto, not surveyed.
  for (const [i,z] of [-1960,-1883,-1816,-1645,-1568,-1382,-1310,-1198,-1063,-962,-859,-744,-638].entries())
    shipCrane(327.1-(z+556)*.0375,z,.0375,i%6===1,i);
  for (let j=0; j<3; j++) shipCrane(100+75*j,-2028+j*3,-PI*.5+.039,j===2,j);
  settleBerth();
  // Diagonal quay: rails (152,-432)-(310,-549) and (167,-414)-(324,-530).
  shipCrane(201.5,-454.6,.932,false,1,24);
  shipCrane(273.9,-508.2,.932,true,2,24);
  // Isla Verde, east quay. The orthophoto shows no gantries on the north one.
  for (let j=0; j<7; j++) shipCrane(1525.8+4.3*(j*1.02),-172+82*j,-.0304,j===6,j);
  settleBerth()
}

// Ships are static scenery in the water. Their hulls taper towards the bows
// and have a dark boot stripe, cabin windows, deck equipment and a funnel.
function hull(L,beam,base,height,color,boot=0x8c3f31) {
  let prev;
  // Stations from the raked bow (-) to the transom (+): length, breadth at
  // the deck, breadth at the waterline and sheer.
  const stations=low ? [[-.5,.05,.02,1.12],[-.36,.86,.6,1.04],[-.24,1,.96,1],[.36,1,1,1],[.5,.86,.7,1]] :
    [[-.5,.05,.02,1.14],[-.46,.42,.16,1.11],[-.4,.72,.4,1.07],[-.32,.93,.72,1.03],[-.22,1,.96,1],[.34,1,1,1],[.45,.97,.92,1],[.5,.88,.72,1]];
  for (const [v,r,q,h] of stations) {
    // The bow rakes: the waterline starts a little behind the deck.
    const z=L*v, w=beam*r*.5, f=beam*q*.5, y=L*(v<-.3 ? v+.045*(-v-.3)*5 : v), m=(w+f)*.5;
    const row=[[-w,base+height*h,z],[-m,base+height*.5,(z+y)*.5],[-f,base+height*.13,y],[-f*.96,base-.6,y],
      [f*.96,base-.6,y],[f,base+height*.13,y],[m,base+height*.5,(z+y)*.5],[w,base+height*h,z]];
    if(prev) {
      for(let j=0;j<7;j++) if (j!==3) quad(prev[j],row[j],row[j+1],prev[j+1],j===2||j===4?boot:color,j<3?.8+.06*j:.9);
      quad(prev[0],prev[7],row[7],row[0],0x6d7a7c)
    } else for (let j=0;j<3;j++) quad(row[j],row[j+1],row[6-j],row[7-j],color);
    prev=row
  }
  for (let j=0;j<3;j++) quad(prev[j],prev[j+1],prev[6-j],prev[7-j],j===2?boot:color,.9)
}

// Where puertovivo.js stacks containers on board: bay rows per ship.
const shipDecks = [];
function containership(x,z,a,colour=0x25445e) {
  shipDecks.push({x,z,a});
  localFrame(x,z,a,()=>{
    hull(324,43,0,14.4,colour);
    // Hatch coamings and lashing bridges between the bays.
    box(0,14.4,-22,38,1.3,206,0x5d6a6e);
    for (let j=0;j<16;j++) for (const s of low ? [0] : [-1,0,1])
      box(s*14,14.4,-126+j*13.6,s ? 1 : .8,9.5,.6,0x8f4a30);
    for (let j=0;j<16;j++) box(0,23.4,-126+j*13.6,41,.5,.7,0x8f4a30);
    for (const [q,w,n] of [[92,30,7]]) {
      for (let j=0;j<n;j++) {
        box(0,14.4+3.1*j,q,w,2.86,13,0xeaddc9);
        box(0,15.7+3.1*j,q,w+.2,1,13.15,0x2b434e);
        box(0,17.2+3.1*j,q,w+1.6,.2,14.6,0xcfd2cc)
      }
      box(0,36.2,q,44,3.4,8,0xe3e6e2);
      box(0,37.4,q,44.2,1.3,8.2,0x203842);
      cylinder(0,q,39.6,.4,9,0xe5e2ce,6);
      box(0,45,q,7,.4,.5,0xe5e2ce)
    }
    // Engine casing and funnel aft, mooring deck with windlasses at the bow.
    box(0,14.4,118,20,12,14,0xe3dccb);
    box(0,26.4,118,8,9,10,0xb8562f);
    box(0,35.4,118,8.2,1.8,10.2,0x23292d);
    for (const s of [-1,1]) {
      box(s*5,16,-147,3,1.6,3,0x3c4a4e);
      box(s*16.5,20,103,3.4,2.6,8.5,0xd9772f)
    }
    cylinder(0,-153,16,.35,10,0xe5e2ce,6)
  })
}

// Ships lying alongside. shipping.js draws them with the models of shipyard.js,
// in the same few draw calls as those that sail. One drawn at the origin is a
// vessel that its own module moves: the ferry of puertovivo.js.
const berthed = [];
const FERRY = { length:131, beam:24, deck:9.7, aft:[50,63] };
// kind 0 fishing, 1 tug, 2 pilot.
const ferry = (x,z,a,colour) => { if (x || z) berthed.push({type:'ferry',x,z,a,colour}) };
const workboat = (x,z,a,kind,shade=0) => { if (x || z) berthed.push({type:['trawler','tug','pilot'][kind],x,z,a,shade}) };

// Some mapped roads run to the very edge of a quay. They stop a car's length
// short of it, at a row of concrete barriers (quayEnds, drawn in puertovivo.js).
const quayEnds=[];
for (const [k,j] of [...junctions]) {
  if (j.count!==1 || j.a<-520 || j.a>1700 || j.b<-2000 || j.b>1200) continue;
  const s=j.links[0], start=s.x===j.a && s.z===j.b, cut=4.5;
  if (s.d<cut+1) continue;
  for (const [a,b] of quayRuns) for (let i=a;i<b;i++) {
    if (rocky(i)) continue;
    const x=sea[2*i], z=sea[2*i+1], u=sea[2*i+2]-x, v=sea[2*i+3]-z, l=hypot(u,v), t=((j.a-x)*u+(j.b-z)*v)/l;
    if (t<-1 || t>l+1 || abs((j.b-z)*u-(j.a-x)*v)/l>1 || !junctions.has(k)) continue;
    quayEnds.push([i,max(5.5,min(l-5.5,t))]);
    const X=j.a+(start ? s.X-s.x : s.x-s.X)*cut/s.d, Z=j.b+(start ? s.Z-s.z : s.z-s.Z)*cut/s.d;
    const p=roads[s.route.id][2], n=start ? 0 : p.length-2;
    if (p[n]===j.a && p[n+1]===j.b) { p[n]=X; p[n+1]=Z }
    if (start) { s.x=X; s.z=Z; s.start+=cut } else { s.X=X; s.Z=Z; s.route.length-=cut }
    s.d-=cut;
    j.a=X; j.b=Z;
    junctions.delete(k);
    junctions.set(X+','+Z,j)
  }
}

// Cars along the promenade of El Saladillo: bays on the landward side of the
// road, as in the orthophoto. The boats and pontoons are in nautico.js.
const promenadeBays=[[-126,1294.6,.3917,45],[-13.6,1341.1,.4037,32]];
for (const [x,z,a,n] of promenadeBays) for (let k=0;k<n;k++) {
  const r=abs(sin(k*12.9898+x)*43758.5453)%1, t=(k+.5)*2.6;
  if (r<.36 && !onYard(x-sin(a)*5.2,z+cos(a)*5.2,3.5)) parked(x+cos(a)*t-sin(a)*5.2,z+sin(a)*t+cos(a)*5.2,a+(r<.1 ? PI : 0),parkingColors[floor(r*50)%parkingColors.length])
}

const oldSeed=hub.seed;
hub.seed=5719;
freightTerminal();
// Berths: hulls lie clear of the coping, two metres outside the surveyed edge.
containership(410.6,-1620,.0375);
containership(1588.2,60,-.0304,0x5b2e2a);
// Ferries on the north side of the second and third fingers.
ferry(218,-196.5,.935,0x1f6f7a);
ferry(281,-104,.935,0xb8562f);
// Working boats: tugs and the pilot at the north quay of Isla Verde, the
// fishing fleet opposite Llano Amarillo (positions are approximate).
workboat(300,262,-1.44,1);
workboat(342,256.5,-1.44,1);
workboat(384,252,-1.44,2);
for (let i=0;i<(low ? 7 : 13);i++) {
  const z=-640+i*(low ? 38 : 20.5), x=-166-(z+803)*.1312;
  workboat(x-5.6-(i%4===2 ? 5.6 : 0),z,-3.01+(i%3-1)*.03+(i%2)*PI,0,i)
}
settleBerth();
hub.seed=oldSeed;
scene.add(harbour);

export { QUAY, quayRuns, quayEnds, rocky, promenadeBays, CRANE, cranes, shipDecks, FERRY, berthed, workboat, portFinish, harbour, settleBerth, girder, shipCrane, freightColours, cargoRow, freightTerminal, hull, containership, ferry, oldSeed };
export { mirrorCamera, ocean, seaUniforms, updateBay } from './sea.js';
