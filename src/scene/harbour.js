import { hub, register } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, junctions, max, min, roads, sea, sin } from '../core/network.js';
import { gridWidth } from '../core/terrain.js';
import { insideRing } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, blob, box, camera, cylinder, grain, mesh, pick, quad, rand, renderer, scene, sky } from './world.js';
import { horizon, partitionScenery } from './panorama.js';
import { localFrame } from './landmarks.js';
import { parked, parkingColors } from './streets.js';
import { atm, atmGLSL } from './skystate.js';
register({ get portFinish() { return portFinish }, get harbour() { return harbour }, get settleBerth() { return settleBerth }, set settleBerth(v) { settleBerth = v }, get girder() { return girder }, set girder(v) { girder = v }, get shipCrane() { return shipCrane }, set shipCrane(v) { shipCrane = v }, get freightColours() { return freightColours }, get cargoRow() { return cargoRow }, set cargoRow(v) { cargoRow = v }, get freightTerminal() { return freightTerminal }, set freightTerminal(v) { freightTerminal = v }, get hull() { return hull }, set hull(v) { hull = v }, get containership() { return containership }, set containership(v) { containership = v }, get oldSeed() { return oldSeed }, get mirrorCamera() { return mirrorCamera }, get reflectionVP() { return reflectionVP }, get reflectedDir() { return reflectedDir }, get lastBayEye() { return lastBayEye }, get bayTarget() { return bayTarget }, set bayTarget(v) { bayTarget = v }, get lastBayYaw() { return lastBayYaw }, set lastBayYaw(v) { lastBayYaw = v }, get lastBayAspect() { return lastBayAspect }, set lastBayAspect(v) { lastBayAspect = v }, get lastBayFov() { return lastBayFov }, set lastBayFov(v) { lastBayFov = v }, get seaUniforms() { return seaUniforms }, get waterGrid() { return waterGrid }, get ocean() { return ocean }, get lastBayPitch() { return lastBayPitch }, set lastBayPitch(v) { lastBayPitch = v }, get updateBay() { return updateBay }, set updateBay(v) { updateBay = v } });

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

// Passenger and vehicle ferry of an invented company. The after deck stays
// open: puertovivo.js lets the player stand there on the one that sails.
const FERRY = { length:131, beam:24, deck:9.7, aft:[50,63] };
function ferry(x,z,a,colour) {
  localFrame(x,z,a,()=>{
    hull(131,24,0,8.35,0xe7e5df,colour);
    box(0,8.3,12.5,23.4,1.36,101,colour);
    for (let i=0;i<4;i++) {
      const h=9.68+i*3.1, l=92-i*7, c=-1-i*1.6;
      box(0,h,c,22-i*.6,3.12,l,0xe7e6df);
      for (const s of [-1,1]) {
        const e=s*(11-i*.3);
        box(e,h+1.2,c,.12,1.2,l-5,0x1b3440);
        if (!low) for (let q=-14;q<=14;q++) box(e+s*.05,h+1.1,c+q*l/31,.12,1.4,i===1?1.5:.7,0xe7e6df);
        // Deck edge that throws a line of shade over the windows.
        box(e+s*.18,h+2.75,c,.5,.2,l-1,0xf4f2ec)
      }
      // Raked front of each deck.
      if (i) for (let q=-4;q<=4;q++) box(q*2.15,h+1.1,c-l*.5-.02,1.7,1.15,.14,0x1b3440);
      quad([-10.6+i*.3,h,c-l*.5],[10.6-i*.3,h,c-l*.5],[10-i*.3,h+3.1,c-l*.5+2.6],[-10+i*.3,h+3.1,c-l*.5+2.6],0xe7e6df)
    }
    // Company band along the sides, rising towards the bow, and portholes.
    for (const s of [-1,1]) {
      const X=s*12.06, wave=t=>4.3+1.1*sin(t*.055)+max(0,-t-20)*.045;
      if (!low) {
        for (let t=-24;t<42;t+=6) {
          const a=[X,wave(t),t], b=[X,wave(t+6),t+6];
          quad(a,b,[X,b[1]+1.1,t+6],[X,a[1]+1.1,t],0xe9c558);
          quad([X,a[1]+1.4,t],[X,b[1]+1.4,t+6],[X,b[1]+1.75,t+6],[X,a[1]+1.75,t],colour)
        }
        for (let t=-22;t<=40;t+=2.6) box(s*12.03,7.25,t,.1,.5,.5,0x22313a);
        // Fenders, pilot door and draught marks.
        box(s*12.05,2.1,8,.12,2,1.5,0x4d5a60);
        for (const t of [-20,44]) for (let q=0;q<5;q++) box(s*12.03,.9+q*.55,t,.1,.22,.45,0x3a4146)
      }
      // Rubbing strake.
      box(s*12.1,8.15,10,.3,.4,88,0x39464c)
    }
    for (const s of [-1,1]) {
      for (const t of [-14,-2,10,22]) {
        // Enclosed boats under their davits.
        box(s*12.1,16.1,t,1.9,1,7.4,0xd9772f);
        box(s*12.1,17.1,t,1.5,.75,6.2,0xe0853c);
        box(s*12.1,17.85,t-1.6,.9,.5,1.5,0xe0853c);
        box(s*12.1,16.35,t,2,.16,7.5,0xf0eee6);
        if (!low) for (const q of [-2.6,2.6]) {
          box(s*11.3,15.8,t+q,.28,3.4,.28,0xe9e7e0);
          box(s*11.9,19.1,t+q,1.6,.26,.28,0xe9e7e0)
        }
      }
      // Rails around the open after deck.
      for (const y of [10.2,10.8]) box(s*11.1,y,56.5,.08,.07,13,0xf0eee6);
      for (let q=0;q<6;q++) box(s*11.1,9.66,50.5+q*2.5,.09,1.2,.09,0xf0eee6)
    }
    for (const y of [10.2,10.8]) box(0,y,63,22.2,.07,.08,0xf0eee6);
    // Bridge with wings, twin funnels and masts.
    box(0,22,-32,25.5,3,9,0xf2eee6);
    box(0,23,-32,25.7,1.3,9.2,0x1b3440);
    for (const s of [-1,1]) {
      box(s*6,22,20,4.2,8,9,colour);
      box(s*6,30,20,4.4,1.3,9.2,0x293741);
      box(s*6,25.5,20,4.3,1.5,9.1,0xe9c558);
      if (low) continue;
      for (const q of [-2.6,0,2.6]) cylinder(s*6,20+q,31.2,.42,1.5,0x23292c,7);
      for (let q=0;q<4;q++) box(s*8.12,23+q*.5,20,.08,.22,6.4,0x20353f);
      // Bridge wings: glass and a light each side.
      box(s*13.1,22.9,-32,.12,1.3,3.4,0x1b3440);
      box(s*12.9,24.6,-36,.3,.35,.3,s>0?0x2f8f55:0xb03428);
      // Radomes and vents on the sun deck.
      blob(s*3.6,26.4,-29,1,1,1,0xf4f2ec);
      for (const t of [2,8,33]) { box(s*4.5,22.1,t,2.2,1.3,2.6,0xcfd2cd); box(s*4.5,23.4,t,1.4,.3,1.8,0x8d9698) }
    }
    if (!low) {
      box(0,25,-32,9,.5,7.4,0xdcdad2);
      for (let q=-5;q<=5;q++) box(q*2.3,23,-36.6,.14,1.3,.1,0xf2eee6);
      // Rails of the sun deck.
      for (const s of [-1,1]) for (const y of [22.6,23.1]) box(s*9.6,y,2,.07,.06,62,0xf0eee6);
      // Bulwark, windlasses and the outline of the bow door.
      for (const s of [-1,1]) { box(s*3.4,8.7,-53,1.6,1.3,2.2,0x3c4a4e); cylinder(s*3.4,-49.6,8.7,.3,.9,0x3c4a4e,6) }
      cylinder(0,-58,8.9,.16,6,0xe6e8df,5);
      for (const t of [-52,-47]) for (const s of [-1,1]) box(s*6.6,9.7,t,.5,.7,1.2,0x2b3235)
    }
    cylinder(0,-28,25,.3,8,0xe6e8df,6);
    box(0,30.5,-28,6.5,.35,.5,0xbec5bf);
    // Stern ramp and its frame.
    box(0,1.4,65.4,14,6.2,.5,0x7c868a);
    for (const s of [-1,1]) box(s*7.6,1.2,65.5,.7,7,.9,0xd9a427)
  })
}

// A small working boat: hull, wheelhouse, gallows. kind 0 fishing, 1 tug,
// 2 pilot. All colours are invented.
function workboat(x,z,a,kind,shade=0) {
  localFrame(x,z,a,()=>{
    if (kind===1) {
      hull(29,10.5,0,3.1,0x1f3d4a,0x7e2f26);
      box(0,3.1,-1,6.4,2.8,9,0xe8e0cc);
      box(0,5.9,-2.5,4.6,2.6,4.6,0xe8e0cc);
      box(0,6.7,-2.5,4.7,1.2,4.7,0x1c333d);
      for (const s of [-1,1]) box(s*1.7,5.9,2.2,1.1,3.4,1.4,0xb8562f);
      cylinder(0,-2.5,8.5,.13,4.6,0xdad7c8,5);
      box(0,3.1,6.5,2.2,1.4,2,0x3b464a);
      for (let i=-3;i<=3;i++) for (const s of [-1,1]) box(s*5.2,1.9,i*3.2,.5,.9,1.2,0x191c1e);
      for (const s of [-1,1]) box(s*1.6,2.2,-13.6,2.2,1.2,.9,0x191c1e)
    } else if (kind===2) {
      hull(15,4.4,0,1.7,0x20485a,0xc9602e);
      box(0,1.7,.4,3,1.9,5.4,0xe9b13a);
      box(0,2.5,.4,3.1,.8,5.5,0x1c333d);
      cylinder(0,1.4,3.6,.07,2.6,0xe6e5dc,5);
      box(0,4.6,1.4,1.5,.12,.3,0xe6e5dc)
    } else {
      const paint=[0x2d6f8f,0x3c7a5c,0xa5452f,0xe4dcc6,0x2b4862][shade%5];
      hull(16,5,0,1.9,paint,0x6d2b22);
      box(0,1.9,-1.8,2.9,2.4,3.4,0xece6d4);
      box(0,3,-1.8,3,.8,3.5,0x1f343d);
      box(0,4.3,-1.8,3.3,.15,3.9,paint);
      for (const s of [-1,1]) girder(s*1.9,1.9,5.6,s*1.3,5.4,6.2,.09,0xc9ccc4);
      box(0,5.3,6.2,2.8,.16,.18,0xc9ccc4);
      girder(0,4.4,-1,0,7.6,3.5,.07,0xc9ccc4);
      box(0,1.9,3.4,1.5,.9,1.3,0x4c8f86);
      if (!low) for (const s of [-1,1]) box(s*1.4,1.9,1.2,.8,.5,1.1,0xd9772f)
    }
  })
}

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
  if (r<.36) parked(x+cos(a)*t-sin(a)*5.2,z+sin(a)*t+cos(a)*5.2,a+(r<.1 ? PI : 0),parkingColors[floor(r*50)%parkingColors.length])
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

// Draw a small reflected view of just the skyline, watercraft and port.
// The low setting uses the sky map and never allocates a reflection target.
const mirrorCamera = new T.PerspectiveCamera();
mirrorCamera.layers.set(1);
sky.layers.enable(1);
horizon.layers.enable(1);
const reflectionVP = new T.Matrix4(), reflectedDir = new T.Vector3();
const lastBayEye = new T.Vector3(Infinity,Infinity,Infinity);
let bayTarget, lastBayYaw=Infinity, lastBayAspect=0, lastBayFov=0;
const seaUniforms = {
  clouds: {value:surfaces.skyMap},grain: {value:grain},
  mirror: {value:null},mirrorVP:{value:reflectionVP},
  useMirror:{value:false},swell:{value:0},...atm
};
// Concentrate geometry near the viewer. Distant sea level needs the same
// curvature as the terrain so the water does not cover the port from a hill.
const waterGrid = new T.PlaneGeometry(2,2,56,56);
for(let i=0;i<waterGrid.attributes.position.count;i++) {
  const p=waterGrid.attributes.position;
  p.setXY(i,80000*p.getX(i)**3,80000*p.getY(i)**3)
}
const ocean = new T.Mesh(waterGrid,new T.ShaderMaterial({
  uniforms:seaUniforms,
  vertexShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform mat4 mirrorVP;
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform sampler2D clouds,grain,mirror;
    uniform bool useMirror;
    uniform float swell;
    ${atmGLSL}
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray);
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      float a=texture2D(grain,uv*vec2(.022,.003)+swell*vec2(.0003,.0012)).r-.5;
      float b=texture2D(grain,mat2(.041,.032,-.032,.041)*uv+vec2(.003,.002)*swell).r-.5;
      float c=texture2D(grain,uv*vec2(.0053,.0013)+vec2(.0001,.00052)*swell).r-.5;
      float wash=texture2D(grain,uv*.000139+vec2(.0001)*swell).r;
      vec2 wave=vec2(.62*a+.27*c+.18*b,.38*b+.17*a+.23*c);
      vec3 n=normalize(vec3(wave.x*.195,1.,wave.y*.25));
      vec3 R=reflect(V,n);
      float fresnel=pow(1.-clamp(-dot(V,n),0.,1.),4.);
      vec2 skyUV=vec2(atan(R.z,R.x)*.15915494+.5,acos(max(R.y,0.))*.63661977);
      vec3 env=skyEnv(R)*(1.-.12*wetK);
      vec3 rel=dayRel();
      vec3 blue=mix(vec3(.073,.283,.339),vec3(.195,.37,.474),smoothstep(.15,.83,wash))*rel;
      float offshore=smoothstep(200.,5900.,d);
      blue=mix(blue,vec3(.159,.321,.442)*rel,offshore);
      vec3 water=mix(blue,env*vec3(.88,.96,1.),.088+.395*fresnel);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec2 shift=vec2(wave.y*.034,wave.x*.065);
        vec3 port=texture2D(mirror,face+shift).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.36*fresnel)*(1.-.7*offshore);
        water=mix(water,port*vec3(.73,.82,.92)*rel,blend);
      }
      float glitter=pow(max(0.,dot(R,sunTrue)),310.)*step(0.,sunTrue.y);
      float moonGlint=pow(max(0.,dot(R,moonTrue)),140.)*step(0.,moonTrue.y);
      water+=skyGlow*glitter*(1.-nightK)+vec3(.55,.68,1.)*moonGlint*.7*nightK+(a*.11+b*.096+c*.072)*rel;
      vec3 haze=mix(hazeTint*vec3(.62,.74,.82),hazeTint*vec3(1.05,1.04,1.03),smoothstep(6000.,33000.,d));
      gl_FragColor=vec4(mix(water,haze,1.-exp(-d*.000112)),1.);
    }`
}));
ocean.rotation.x=-PI/2;
ocean.renderOrder=3;
scene.add(ocean);

let lastBayPitch = Infinity;
function updateBay(eyeX=hub.x, eyeZ=hub.z, yaw=hub.camAngle) {
  ocean.position.set(eyeX,0,eyeZ);
  seaUniforms.swell.value=performance.now()*.001;
  const active=!low && eyeX>-1950 && (sin(yaw)>-.65 || eyeX>-450 || eyeZ>4850);
  seaUniforms.useMirror.value=active;
  if (!active) {
    if (low && bayTarget) {
      bayTarget.dispose();
      bayTarget=null;
      seaUniforms.mirror.value=null;
      lastBayYaw=Infinity
    }
    return
  }
  if (camera.position.distanceToSquared(lastBayEye)<1.17 && abs(yaw-lastBayYaw)<.022 &&
      abs(camera.rotation.x-lastBayPitch)<.022 &&
      camera.aspect===lastBayAspect && camera.fov===lastBayFov) return;
  if (!bayTarget) {
    bayTarget=new T.WebGLRenderTarget(456,248,{depthBuffer:true});
    seaUniforms.mirror.value=bayTarget.texture
  }
  lastBayEye.copy(camera.position);
  lastBayYaw=yaw;
  lastBayPitch=camera.rotation.x;
  lastBayAspect=camera.aspect;
  lastBayFov=camera.fov;
  const m=mirrorCamera;
  m.fov=camera.fov+8;
  m.aspect=camera.aspect;
  m.near=.85;
  m.far=camera.far;
  m.updateProjectionMatrix();
  m.position.copy(camera.position);
  m.position.y*=-1;
  camera.getWorldDirection(reflectedDir);
  reflectedDir.y*=-1;
  m.lookAt(reflectedDir.add(m.position));
  m.updateMatrixWorld();
  reflectionVP.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
  const target=renderer.getRenderTarget();
  renderer.setRenderTarget(bayTarget);
  renderer.render(scene,m);
  renderer.setRenderTarget(target)
}

export { QUAY, quayRuns, quayEnds, rocky, promenadeBays, CRANE, cranes, shipDecks, FERRY, workboat, portFinish, harbour, settleBerth, girder, shipCrane, freightColours, cargoRow, freightTerminal, hull, containership, ferry, oldSeed, mirrorCamera, reflectionVP, reflectedDir, lastBayEye, bayTarget, lastBayYaw, lastBayAspect, lastBayFov, seaUniforms, waterGrid, ocean, lastBayPitch, updateBay };
