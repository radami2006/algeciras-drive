import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, cos, key, max, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, activeCells, camera, col, scene } from './world.js';
import { cityOutline, horizon, selectScenery } from './panorama.js';
import { districtProbe, districtReflect } from './architecture.js';
import { parked, parkedCars, parkedLengths } from './streets.js';
import { harbour, mirrorCamera } from './harbour.js';
import { rinconcillo } from '../districts/rinconcillo.js';
import { lightGLSL, sunUniforms, sunlight } from './daylight.js';
import { motorSheet } from './motorworks.js';
import { streetKinds, pickKind, loadStreetCars, makeSkin, exhaustOffset } from './streetcars.js';
import { trafficCars, loosen } from './traffic.js';
import { solidBox } from '../core/roam.js';
register({ get nearStreetCar() { return nearStreetCar }, get boardStreetCar() { return boardStreetCar }, get board() { return board } });
register({ get parkedFinish() { return parkedFinish }, get parkedModel() { return parkedModel }, set parkedModel(v) { parkedModel = v }, get fleetModels() { return fleetModels }, get fleetGroups() { return fleetGroups }, get localCars() { return localCars }, get fleetBatches() { return fleetBatches }, get fleetDraws() { return fleetDraws }, get collectCars() { return collectCars }, set collectCars(v) { collectCars = v }, get nearbyCars() { return nearbyCars }, set nearbyCars(v) { nearbyCars = v }, get viewFrustum() { return viewFrustum }, get viewProjection() { return viewProjection } });

// A single material renders every parked car. Positive part numbers select
// atlas cells. Negative values denote glass, chrome and unpainted trim.
const parkedFinish = new T.ShaderMaterial({
  uniforms: {
    ...sunUniforms,
    clouds: {value: surfaces.skyMap},
    details: {value: motorSheet},
    street: districtProbe,
    useStreet: districtReflect
  },
  side: T.DoubleSide,
  vertexShader: `
    attribute float part;
    varying vec3 vStreetPos,vN,vBody,vLocal;
    varying vec2 vUV;
    varying float vPart,vId;
    void main(){
      vLocal=position;
      vBody=instanceColor;
      vUV=uv;
      vPart=part;
      vN=mat3(modelMatrix*instanceMatrix)*normal;
      vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
      vStreetPos=world.xyz;
      vId=floor(fract(dot(instanceMatrix[3].xz,vec2(.1918,.719)))*4.);
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vBody,vLocal;
    varying vec2 vUV;
    varying float vPart,vId;
    uniform sampler2D clouds, details;
    uniform samplerCube street;
    uniform bool useStreet;
    void main(){
      vec3 V=normalize(cameraPosition-vStreetPos);
      vec3 N=normalize(vN);
      if(dot(N,V)<0.) N=-N;
      float away=length(cameraPosition-vStreetPos);
      float lit=1.-shelter(vStreetPos,N);
      float level=clamp(vLocal.y*.84,0.,1.);
      float part=floor(vPart+.5);
      vec3 pigment=vBody;
      if(part>0.){
        float stamp=part-1.;
        if(stamp>=12.)stamp=12.+vId;
        if(stamp<4.)stamp=mod(stamp+vId,4.);
        vec2 cell=vec2(mod(stamp,4.),floor(stamp*.25));
        pigment=texture2D(details,(cell+.01+.98*clamp(vUV,0.,1.))*.25).rgb;
      }else if(part<-.5){
        pigment=part==-2.?vec3(.016,.019,.022):part==-3.?vec3(.31,.345,.35):vec3(.006,.014,.021);
      }
      vec3 ambient=vec3(.34,.4,.47)*(.51+.49*level+.17*N.y);
      vec3 sun=vec3(1.,.92,.76)*max(0.,dot(N,sunVector))*lit;
      vec3 result=pigment*(ambient+sun);
      if(part==0. || part==-1. || part==-3. || (part>4. && part<12.)){
        vec3 R=reflect(-V,N);
        vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
        vec3 sky=texture2D(clouds,uv).rgb;
        vec3 env=mix(vec3(.048,.053,.064),sky*sky,smoothstep(-.16,.33,R.y));
        if(useStreet && away<113.)env=mix(env,textureCube(street,R).rgb,.88*(1.-smoothstep(52.,113.,away)));
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
        if(part==-1.){
          // Tint, rubber seals and the soft silhouettes of the two headrests.
          float edge=min(min(vUV.x,1.-vUV.x),min(vUV.y,1.-vUV.y));
          float trim=smoothstep(.018,.049,edge);
          float seats=length(max(abs(vec2(abs(vLocal.x)-.372,vLocal.y-1.11))-vec2(.114,.064),vec2(0.)));
          float shade=1.-smoothstep(0.,.079,seats);
          float headrest=length(max(abs(vec2(fract(vLocal.z*.91+.53)-.5,vLocal.y-1.11))-vec2(.115,.087),vec2(0.)));
          shade=max(shade,(1.-smoothstep(.0,.053,headrest))*step(.6,abs(vLocal.x)));
          vec3 inside=vec3(.018,.029,.035)*(1.-.87*shade)*(.56+.44*vUV.y);
          result=mix(vec3(.008,.01,.014),inside+env*(.097+.425*fresnel+.062*vUV.y)*(.74+.26*vUV.y)*(1.-.295*shade),trim);
        }else{
          float metal=part==-3.?.33:part==0.?.073:.11;
          result+=env*(metal+.38*fresnel)*(.53+.47*level);
          if(part==0.) result*=.92+.08*smoothstep(.34,.65,vLocal.y);
        }
        result+=vec3(1.,.95,.84)*pow(max(dot(R,sunVector),0.),187.)*lit*1.52;
      }
      result*=.59+.41*smoothstep(.04,.44,vLocal.y);
      gl_FragColor=vec4(mix(result,vec3(.5,.635,.726),smoothstep(72.,eco?286.:514.,away)),1.);
      #include <colorspace_fragment>
    }`
});

// Hatchback, saloon, crossover, small MPV and a short three-door city car.
// A single indexed loft per model, with shared normals across each curve.
// Front is -Z. UV coordinates run downwards from the top of a lens or tyre.
function parkedModel(type, lod) {
  const close = lod === 2, near = lod > 0;
  const length = parkedLengths[type] * .5;
  const [axle, w, belt, roof, first, last, rear, rim, slope] = [
    [1.223,.876,.921,1.457,-.415,1.08,1.81,.312,.27],
    [1.389,.909,.922,1.425,-.403,.659,1.657,.332,.35],
    [1.325,.932,1.031,1.681,-.532,1.21,1.987,.363,.246],
    [1.328,.915,1.012,1.755,-.639,1.389,2.067,.345,.19],
    [1.171,.847,.89,1.436,-.291,.786,1.562,.303,.31]
  ][type];
  const front = [-1.14,-1.206,-1.289,-1.33,-1.074][type];
  const paint = 0, glass = -1, trim = -2, steel = -3;
  const vertices = [], uv = [], parts = [], indices = [];
  function grid(rows, part, coords) {
    const n = rows[0].length;
    for (let i=0; i<rows.length; i++) for (let j=0; j<n; j++) {
      const k = vertices.length / 3;
      vertices.push(...rows[i][j]);
      parts.push(part);
      const u = j/(n-1), v = i/(rows.length-1);
      uv.push(...(coords ? coords(u,v,i,j) : [u,1-v]));
      if (i && j) indices.push(k-n-1,k-n,k,k-n-1,k,k-1)
    }
  }
  const rectangle = (a,b,c,d,part) => grid([[a,b],[d,c]],part);
  const across = (width, fn) => Array.from({length:width+1},(_,i)=>fn(i/width));
  const cap = (x,y,z,dx,dy,dz,part) => {
    const p=(u,v,t)=>[x+dx*u*.5,y+dy*v*.5,z+dz*t*.5];
    grid([-1,1].map(v=>[p(-1,v,-1),p(1,v,-1),p(1,v,1),p(-1,v,1),p(-1,v,-1)]),part);
    rectangle(p(-1,1,-1),p(1,1,-1),p(1,1,1),p(-1,1,1),part)
  };
  const raised = type===2 || type===3;
  const shoulder = z => belt + .046*z/length - (raised?.194:.18)*Math.pow(max(0,-z/length),4) -
    .044*Math.pow(max(0,z/length),5);
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('part',new T.Float32BufferAttribute(parts,1));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g
  }
  // About 14 pixels wide at 85 m. Keep glass, tyres and contrasting lights.
  if (lod < 0) {
    const cuts=[-length,-length+.297,0,length-.297,length];
    grid(cuts.map(z=>{
      const W=abs(z)===length?w*.83:w, h=shoulder(z);
      return [[-W,.19,z],[-W,h-.091,z],[-W*.81,h,z],[W*.81,h,z],[W,h-.091,z],[W,.19,z]]
    }),paint);
    const top=w*.744;
    rectangle([-top,roof,first],[top,roof,first],[top,roof,last],[-top,roof,last],paint);
    for (const s of [-1,1]) {
      rectangle([s*w*.892,shoulder(front)-.055,front],[s*w*.892,shoulder(rear)-.055,rear],
        [s*top,roof,last],[s*top,roof,first],glass);
      const z=s*length,h=shoulder(z);
      rectangle([-w*.83,.19,z],[w*.83,.19,z],[w*.83,h,z],[-w*.83,h,z],paint);
      const a=s>0?rear:front,b=s>0?last:first;
      rectangle([-w*.892,shoulder(a)-.055,a],[w*.892,shoulder(a)-.055,a],[top,roof,b],[-top,roof,b],glass);
      for (const u of [-1,1]){
        const face=(x,y)=>[x*u*w,y,z+s*.012];
        rectangle(face(.42,h-.21),face(.857,h-.21),face(.857,h-.059),face(.42,h-.059),s===1?6:9);
        const wheel=(r,t)=>[s*w*1.008,rim+r*sin(t*2*PI),u*axle+r*cos(t*2*PI)];
        grid(across(6,t=>[wheel(rim,t),wheel(0,t)]),1,(u,v)=>u?[.5,.5]:[.5+.5*cos(v*PI*2),.5-.5*sin(v*PI*2)])
      }
    }
    return finish()
  }
  const arch = rim+.053;
  const width = z => w-.028 + .028*Math.exp(-((abs(z)-axle)**2)*6) -
    .162*Math.pow(abs(z)/length,12);
  const join = length-.217;
  const cuts = [-join,0,join];
  for (const end of [-1,1]) {
    const steps = close?10:near?6:2;
    for(let i=0;i<=steps;i++) cuts.push(end*axle+arch*cos(i*PI/steps));
    cuts.push(end*axle-arch-.018,end*axle+arch+.018)
  }
  cuts.sort((a,b)=>a-b);
  const swept = [], wells = [[],[]];
  for (const z of cuts) {
    if (abs(z) > join) continue;
    const x = width(z), h=shoulder(z), gap=abs(abs(z)-axle);
    const y = gap<=arch+.0001 ? rim+Math.sqrt(max(0,arch*arch-gap*gap)) : raised?.20:.155;
    const flare=.024*Math.exp(-gap*gap*4);
    const row = [[0,h+.016,z],[x*.69,h,z],[x*.914,h-.033+flare,z],
      [x,h-.117+flare,z],[x*.985,y,z]];
    if (near) {
      row.splice(3,0,[x*.977,h-.073+flare,z]);
      row.splice(row.length-1,0,[x*.998,y+(h-.118+flare-y)*.77,z],[x*.972,y+.038,z])
    }
    swept.push([...row.slice(1).reverse().map(([x,y,z])=>[-x,y,z]),...row]);
    for (let j=0;j<2;j++) {
      const s=j?1:-1;
      wells[j].push([[s*x*.985,y,z],[s*x*.751,y-.008,z]])
    }
  }
  grid(swept, paint);
  for (const s of [0,1]) grid(wells[s],trim);
  // Individual cabin segments keep the glass tangent to the roll of the roof.
  const bodyX = w*.938, topX = bodyX-(roof-belt)*slope;
  const window = (z,t,s) => [s*(bodyX+(topX-bodyX)*t+.024*sin(PI*t) -
    .049*((z-.22)/length)**2),
    (shoulder(z)-.052+.034*max(0,z-.74))*(1-t)+(roof-.067)*t,z];
  const roofPanel = (t,u) => {
    const z=first+(last-first)*t;
    return [window(z,1,u)[0],roof-.067*u*u+.027*sin(PI*t)*(1-u*u),z]
  };
  const acrossRoof = close?8:near?4:2;
  grid(across(close?5:near?3:1,t=>across(acrossRoof,u=>roofPanel(t,2*u-1))),paint);
  for (const end of [-1,1]) {
    const z0=end<0?front:rear, z1=end<0?first:last;
    const screen=(t,u)=>{
      const z=z0*(1-t)+z1*t, P=window(z,t,u);
      P[1]+=(1-u*u)*(.073-.006*t);
      P[2]+=end*(1-u*u)*(.105*(1-t)+.032*sin(t*PI));
      return P
    };
    const screenW=near?.92:1;
    grid(across(near?3:1,t=>across(acrossRoof,i=>screen(t,(i*2-1)*screenW))),glass);
    if (near) {
      for (const s of [-1,1]) grid(across(3,t=>[screen(t,s*.92),screen(t,s)]),paint);
      const rimLine=across(acrossRoof,i=>[screen(0,2*i-1),[...screen(0,2*i-1)]]);
      for(const row of rimLine) row[1][1]-=.081;
      grid(rimLine,paint)
    }
  }
  for(const s of [-1,1]) {
    const btop=type===4?.49:.32, base=btop+.029;
    const sideRows = near ? [
      [front,first,front+.088,first+.118,paint],
      [front+.088,first+.118,base-.077,btop-.065,glass],
      [base-.077,btop-.065,base+.058,btop+.052,trim],
      [base+.058,btop+.052,rear-(type===3?.24:.375),last-.179,glass],
      [rear-(type===3?.24:.375),last-.179,rear,last,paint]
    ] : [[front,first,rear-.16,last-.08,glass],[rear-.16,last-.08,rear,last,paint]];
    for (const [a,b,c,d,material] of sideRows) {
      grid(across(near?2:1,t=>across(near?2:1,u=>window(
        ((1-u)*a+u*c)*(1-t)+((1-u)*b+u*d)*t,t,s))),material)
    }
    if (near) {
      const width = type===2?.094:.061;
      cap(s*(w-.036),raised?.226:.165,0,.048,width,2*(axle-arch),trim);
      const u=s*(bodyX+.055);
      cap(u,belt-.018,front+.309,.166,.043,.09,trim);
      const mirrorX=s*(w+.052), mirrorY=belt+.041, mirrorZ=front+.305;
      grid(across(close?5:3,i=>across(close?8:5,j=>{
        const a=PI*i,b=2*PI*j;
        return [mirrorX+.114*sin(a)*cos(b),mirrorY+.061*cos(a),mirrorZ+.089*sin(a)*sin(b)]
      })),paint);
      if (close) {
        const point = (t,v) => [mirrorX+s*(t-.5)*.181,mirrorY+(v-.5)*.075,mirrorZ+.077-.026*(t-.5)**2];
        rectangle(point(0,0),point(1,0),point(1,1),point(0,1),glass);
        const edge = (t,y) => {
          const v=window(front+.08+(rear-front-.275)*t,0,s);
          return [v[0]+s*.02,v[1]+y,v[2]]
        };
        grid(across(10,t=>[edge(t,.024),edge(t,.042)]),type===1||type===2?steel:trim)
      }
      if (close) {
        for(const z of [base-.182,axle-.24]){
          const x=s*(w-.012);
          cap(x,shoulder(z)-.143,z,.032,.031,.17,steel)
        }
        for (const z of [base,rear-.63,front+.27]) {
          const y=abs(z)>axle-arch?rim+.327:.22;
          const line=(t,off)=>[s*(w-.021+.011*t),y+t*(shoulder(z)-y-.089),z+off+.04*(1-t)];
          grid(across(4,t=>[line(t,0),line(t,.009)]),trim)
        }
        if (raised) cap(s*topX*.79,roof+.023,(first+last)/2,.048,.045,(last-first)*.92,steel)
      }
    }
    for (const end of [-1,1]) {
      const z=end*axle, n=close?20:near?12:7;
      const wheel = (a,r,t) => [s*(w+t),rim+r*sin(a),z+r*cos(a)];
      const coords = u=>[.5+.5*cos(u*PI*2),.5-.5*sin(u*PI*2)];
      const plane = (u,r) => wheel(u*2*PI,r,-.023);
      grid(across(n,t=>[wheel(t*2*PI,rim,-.201),plane(t,rim)]),trim);
      grid(across(n,t=>[plane(t,rim),plane(t,0)]),1+type%4,
        (u,v)=>u?[.5,.5]:coords(v));
      if (close) grid(across(10,t=>[wheel(t*PI,arch,-.005),wheel(t*PI,arch+.031,-.018)]),
        raised ? trim : paint)
    }
  }
  // Rounded nose and boot. Each piece follows the same section at the joint.
  for (const end of [-1,1]) {
    const tail=end===1, h=shoulder(end*length), W=width(join);
    const bumper = (u,y,depth=0) => {
      const curve=Math.pow(abs(u),4.3);
      return [u*W,y,end*(join+(.217+depth)*(1-curve))]
    };
    const n=close?12:near?8:4;
    const panel=(a,b,y,Y,part,d=.03,angle=0,steps=near?3:1)=>{
      grid([0,1].map(v=>across(steps,t=>bumper(a+(b-a)*t,y+(Y-y)*v+t*angle,d))),part,
        (u,v)=>[!tail && part===13?1-u:u,1-v])
    };
    const fascia = [[.135,-.065],[.229,.007],[.318,.025],[.415,.022],
      [.465,-.006],[h-.092,.008],[h+.017,-.024]];
    const hood = u=>bumper(u,h+.017-.058*u*u-.028*u**8,-.024);
    grid((near?fascia:[fascia[0],fascia[2],fascia[6]]).map(([y,d])=>
      across(n,t=>y>h?hood(2*t-1):bumper(2*t-1,y,d))),paint);
    grid([0,1].map(v=>across(n,t=>{
      const u=t*2-1;
      const seam=[u*W,shoulder(end*join)+.018-.041*u*u-.07*u**12,end*(join-.015)];
      return v?hood(u):seam
    })),paint);
    panel(-.992,.992,.123,.219,trim,.014,0,n);
    if (!tail) {
      panel(-.681,.681,.216,.329,12,.046,0,n);
      panel(-.492,.492,h-.212,h-.052,12,.031,0,n)
    } else {
      panel(-.884,.884,.192,.264,trim,.045,0,n);
      if (type !== 1 && near) {
        cap(0,roof-.025,last+.042,topX*1.96,.053,.166,paint);
        cap(0,roof-.051,last+.13,.45,.022,.017,6)
      }
    }
    const yPlate=tail ? (type===3?.512:.396) : .322;
    panel(-.324,.324,yPlate-.013,yPlate+.145,trim,.042,0,1);
    panel(-.311,.311,yPlate,yPlate+.131,13,.05,0,1);
    for(const s of [-1,1]){
      const bottom=h-(tail?.213:.197);
      const H=type===3&&tail?.216:.142;
      const lens=(t,v,offset)=>{
        const u=.427+.567*t;
        const line=bottom+.024*sin(PI*t)+.073*t;
        return bumper(s*u,line+(.74+.269*sin(PI*t))*H*v-.08*t*v,offset)
      };
      grid([0,1].map(v=>across(near?5:2,t=>lens(t,v,.039))),tail?5+type%4:9+type%3);
      if (near) {
        panel(s*.617,s*.825,.252,.293,tail?6:10,.061,0,3);
        if(tail && type!==3) panel(s*.24,s*.362,h-.164,h-.139,steel,.037);
        const point = (t,u) => {
          const z=end*(join-.199*t);
          return [s*(width(z)+.005),bottom+.075+u*(.059-.036*t)+.026*t,z]
        };
        rectangle(point(0,0),point(1,0),point(1,1),point(0,1),tail?5+type%4:10)
      }
      if (close && tail) {
        const door=(u,t)=>bumper(s*(.55+.24*t+u*.012),.461+t*(h-.496),.029);
        grid(across(6,t=>[door(0,t),door(1,t)]),trim);
        panel(0,s*.556,.45,.463,trim,.032,0,4)
      }
    }
    if(near) {
      panel(-.044,.044,h-.147,h-.082,steel,.061);
      if(tail) panel(-.12,.12,h-.212,h-.192,steel,.047)
    }
  }
  return finish()
}

// Cars in the car parks of El Rinconcillo and La Concha.
rinconcillo.parking(parked);

const fleetModels = parkedLengths.map((_, type) => [-1,0,1,2].map(lod=>parkedModel(type,lod)));
// Store each transform once, independently of streamed meshes. Each view
// picks its own visible instances, including the sun and the six cube faces.
const fleetGroups = new Map(), localCars = [];
const fleetBatches = fleetModels.map((models,type) => {
  const capacity = parkedCars.filter(c=>c.model===type).length;
  return models.map(g => {
    const batch = new T.InstancedMesh(g,parkedFinish,capacity);
    batch.setColorAt(0,col(0xffffff));
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.instanceColor.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=batch.matrixAutoUpdate=false;
    batch.userData.cars=[];
    batch.count=0;
    scene.add(batch);
    return batch
  })
});
const fleetDraws=fleetBatches.flat();
function placeCar(c) {
  const {x,z,a}=c, id=key(x,z);
  if (!fleetGroups.has(id)) fleetGroups.set(id,[]);
  fleetGroups.get(id).push(c);
  const m=new T.Matrix4().makeRotationY(-a);
  const grade=(u,v)=>(elevation(x+u,z+v)-elevation(x-u,z-v))/2;
  m.elements[1]=grade(cos(a),sin(a));
  m.elements[9]=grade(-sin(a),cos(a));
  const y=elevation(x,z)+.002;
  m.setPosition(x,y,z);
  c.matrix=m;
  c.color=col(c.paint);
  c.bounds=new T.Sphere(new T.Vector3(x,y+.84,z),2.85)
}
for (const c of parkedCars) {
  c.kind=pickKind(c.x,c.z);
  placeCar(c)
}
// Low-poly street cars load in the background. Until a type arrives, the
// original models are drawn.
const streetDraws=[];
loadStreetCars(scene,parkedCars.length,i=>{
  const k=streetKinds[i];
  streetDraws.push(k.batch);
  for (const c of parkedCars) if (c.kind===i && k.fixed) { c.paint=k.base.getHex(); c.color=col(c.paint) }
  k.batch.userData.cars.length=0;
  if (wantCar) randomCar()
});
const hasStreetCar=c=>streetKinds[c.kind].batch;

// The player's own car: one of the everyday models in a common paint, new
// on every spawn. Until those models have loaded the detailed car stands in.
const EVERYDAY=[0,1,2,3,4,5];
const PAINTS=[0xf2f2ef,0xf2f2ef,0xb9bec4,0x8d939a,0x1c1f24,0x1c1f24,0xb3191f,0x1f4e9a,0x2d6e9e,0x2f5d3a,0xe0b21a,0xd46a1c,0x6d2433];
let wantCar=true;
function randomCar() {
  if(hub.action?.career.ownedCar) return;
  wantCar=true;
  if (!EVERYDAY.every(i=>streetKinds[i].batch)) return;
  const pool=EVERYDAY.filter(i=>streetKinds[i].skin), i=pool[Math.floor(Math.random()*pool.length)], kind=streetKinds[i];
  const paint=kind.fixed ? kind.livery.getHex() : PAINTS[Math.floor(Math.random()*PAINTS.length)];
  hub.carKind=i;
  hub.carPaint.value.set(paint);
  wearSkin(kind,paint);
  wantCar=false
}
hub.randomCar=randomCar;

// A parked car the player, or a car flung at it, runs into comes off its
// spot: it leaves the parked fleet and slides on as a loose traffic body.
// Returns that body so the caller can knock it.
function unpark(c) {
  const group=fleetGroups.get(key(c.x,c.z));
  group?.splice(group.indexOf(c),1);
  const i=localCars.indexOf(c);
  if (i>=0) localCars.splice(i,1);
  c.solid?.p.fill(1e7);
  const kind=streetKinds[c.kind], paint=kind.fixed && kind.livery ? kind.livery.getHex() : c.paint;
  for (const b of fleetDraws.concat(streetDraws)) b.userData.cars.length=0;
  const body=loosen(c.kind,paint,c.x,c.z,c.a);
  hub.carMoved?.(c,body);
  return body
}
hub.parkedNear=()=>localCars.filter(hasStreetCar);
hub.unpark=unpark;

// Nearest vehicle to a walking player, by distance to its footprint: a
// parked street car, a car in traffic (its driver is thrown out) or a
// police or army unit on the ground (src says which).
function nearStreetCar(px,pz,range) {
  let best=null;
  const consider=(c,src,hw,hl)=>{
    const dx=px-c.x, dz=pz-c.z, u=dx*cos(c.a)+dz*sin(c.a), v=dz*cos(c.a)-dx*sin(c.a);
    const d=Math.hypot(max(0,abs(u)-hw),max(0,abs(v)-hl));
    if (d<range && (!best || d<best.d)) best={car:c,d,src}
  };
  for (const c of localCars) if (hasStreetCar(c)) consider(c,'parked',.95,streetKinds[c.kind].length/2);
  for (const c of trafficCars) if (!c.dead && streetKinds[c.kind]?.skin && abs(c.roll||0)<.3 && c.y<.3) consider(c,'traffic',.95,streetKinds[c.kind].length/2);
  for (const u of hub.police?.units || []) if (!u.dying && u.y-elevation(u.x,u.z)<3) consider(u,'unit',u.hw,u.hl);
  return best
}

// What the player was driving, left where it stands when they take another
// vehicle: a police or army type as an empty unit, a street car as a body.
function leaveBehind(prev) {
  if (prev.type) hub.police?.park(prev.type,prev.x,prev.z,prev.a);
  else loosen(prev.kind,prev.paint,prev.x,prev.z,prev.a)
}
const current=()=>({x:hub.x,z:hub.z,a:hub.angle,paint:hub.carPaint.value.getHex(),kind:hub.carKind ?? 1,type:hub.vehicleType || null});
// Wear a police or army model (no wheels to spin).
function wearModel(type) {
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.hover=null;
  const obj=hub.police.vehicleModel(type);
  obj.userData.wheels=[]; obj.userData.paint=new T.Color();
  hub.carSkin=obj; hub.car.add(obj); hub.car.scale.set(1,1,1);
  for (const jet of [hub.exhaustFlames,hub.turboJet]) jet.position.set(0,0,0);
  hub.exhaustFlames.scale.x=1
}
function board(found) {
  hub.action?.career.useStreetCar();
  const c=found.car;
  if (found.src==='parked') return boardStreetCar(c);
  const prev=current();
  hub.x=c.x; hub.z=c.z; hub.angle=c.a;
  if (found.src==='traffic') {
    const i=trafficCars.indexOf(c);
    if (i>=0) trafficCars.splice(i,1);
    const kind=streetKinds[c.kind], paint=c.color.getHex();
    hub.vehicleType=null; hub.carKind=c.kind;
    hub.carPaint.value.set(paint);
    wearSkin(kind,paint);
    // Someone at the wheel gets dragged out and runs off.
    if (!c.loose) {
      hub.ejectDriver?.(c.x+cos(c.a)*1.8,c.z+sin(c.a)*1.8);
      hub.police?.crime('jack')
    }
  } else {
    hub.police.takeUnit(c);
    if (c.type==='patrol') {
      const kind=streetKinds[7];
      hub.vehicleType=null; hub.carKind=7;
      hub.carPaint.value.set(kind.livery || 0xffffff);
      wearSkin(kind,kind.livery || 0xffffff)
    } else {
      hub.vehicleType=c.type; hub.carKind=8;
      wearModel(c.type);
      if (hub.police.TYPES[c.type].air) {
        hub.hover=c.type==='ufo' ? {top:70,climb:35,snap:true} : {top:45,climb:10};
        hub.teleportNotice('E sube · Q baja · W avanza')
      }
    }
  }
  leaveBehind(prev);
  for (const b of streetDraws) b.userData.cars.length=0
}

// Swap places: the player's detailed car takes the street car's spot and
// paint, and the street car becomes the previous car, left where it was.
function boardStreetCar(c) {
  const kind=streetKinds[c.kind];
  const prev=current();
  // The car left behind is the player's previous one, undamaged.
  hub.carMoved?.(c,null);
  c.hp=c.fuse=undefined;
  const group=fleetGroups.get(key(c.x,c.z));
  group?.splice(group.indexOf(c),1);
  c.solid?.p.fill(1e7);
  hub.x=c.x; hub.z=c.z; hub.angle=c.a;
  // Keep the colour the street car showed: its paint, or its fixed livery.
  hub.carPaint.value.set(kind.fixed && kind.livery ? kind.livery : c.paint);
  hub.carKind=c.kind;
  wearSkin(kind,kind.fixed && kind.livery ? kind.livery : c.paint);
  hub.vehicleType=null;
  // Out of a police or army vehicle the parked spot is not refilled.
  if (prev.type) {
    const i=localCars.indexOf(c);
    if (i>=0) localCars.splice(i,1);
    leaveBehind(prev);
    for (const b of fleetDraws.concat(streetDraws)) b.userData.cars.length=0;
    return
  }
  c.x=prev.x; c.z=prev.z; c.a=prev.a; c.paint=prev.paint; c.kind=prev.kind;
  const left=streetKinds[c.kind];
  if (left?.fixed && left.base) c.paint=left.base.getHex();
  c.solid=solidBox(c.x,c.z,1.82,streetKinds[c.kind].length,c.a,'vehicle');
  placeCar(c);
  for (const b of streetDraws) b.userData.cars.length=0
}

// Drive the model you got into: its skin replaces the detailed car's body,
// which only stays for a type without one (scaled to roughly its size).
function wearSkin(kind,paint) {
  hub.vehicleType=null; hub.hover=null;
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.carSkin=kind.skin ? makeSkin(kind) : null;
  if (hub.carSkin) {
    hub.car.add(hub.carSkin);
    hub.carSkin.userData.paint.set(paint);
    hub.car.scale.set(1,1,1)
  } else hub.car.scale.set(1,kind.tall,kind.length/4.46);
  // Fire the backfire flames and the turbo jet from this model's exhausts.
  const offset=hub.carSkin ? exhaustOffset(kind) : null;
  for (const jet of [hub.exhaustFlames,hub.turboJet]) offset ? jet.position.copy(offset.at) : jet.position.set(0,0,0);
  hub.exhaustFlames.scale.x=offset ? offset.spread : 1
}

function collectCars(k,r) {
  localCars.length=0;
  for (let i=-r; i<=r; i++) for (let j=-r; j<=r; j++) {
    const group=fleetGroups.get(k+i*10000+j);
    if (group) localCars.push(...group)
  }
}

function nearbyCars(eye,frustum) {
  for (const batch of fleetDraws.concat(streetDraws)) {
    batch.count=0;
    batch.userData.changed=false
  }
  const main=eye===camera;
  for (const c of localCars) {
    if (!frustum.intersectsSphere(c.bounds)) continue;
    const d=c.bounds.center.distanceToSquared(main ? camera.position : hub.car.position);
    // A car covering a handful of pixels of a 128px reflection face does
    // not need mirrors, individual door handles and fully modelled rims.
    const lod=eye===sunlight ? (d<45**2 ? 1 : 0) :
      !main ? (d<12**2 ? 2 : d<36**2 ? 1 : 0) :
      lite ? (d<23**2 ? 1 : 0) :
      low ? (d<19**2 ? 2 : d<61**2 ? 1 : 0) :
      d<27**2 ? 3 : d<49**2 ? 2 : d<105**2 ? 1 : 0;
    const street=hasStreetCar(c);
    const batch=street ? streetKinds[c.kind].batch : fleetBatches[c.model][lod], i=batch.count++;
    if (batch.userData.cars[i]===c) continue;
    batch.userData.cars[i]=c;
    batch.setMatrixAt(i,c.matrix);
    batch.setColorAt(i,c.color);
    batch.userData.changed=true
  }
  // Moving traffic shares the street cars' batches and changes every frame.
  for (const c of trafficCars) {
    const batch=streetKinds[c.kind].batch;
    if (!batch || !frustum.intersectsSphere(c.bounds)) continue;
    const i=batch.count++;
    batch.userData.cars[i]=c;
    batch.setMatrixAt(i,c.matrix);
    batch.setColorAt(i,c.color);
    batch.userData.changed=true
  }
  for (const batch of fleetDraws.concat(streetDraws)) {
    batch.visible=batch.count>0;
    if (!batch.userData.changed) continue;
    for (const attr of [batch.instanceMatrix,batch.instanceColor]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,batch.count*attr.itemSize);
      attr.needsUpdate=true
    }
  }
}

const viewFrustum = new T.Frustum(), viewProjection = new T.Matrix4();
scene.onBeforeRender = (renderer,scene,eye) => {
  viewProjection.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  viewFrustum.setFromProjectionMatrix(viewProjection);
  for (const part of harbour.children) selectScenery(part.geometry,viewFrustum);
  if (eye!==sunlight) {
    selectScenery(horizon.geometry,viewFrustum);
    selectScenery(cityOutline.geometry,viewFrustum)
  }
  if (eye===mirrorCamera) return;
  for (const cell of activeCells.values())
    for (const m of cell.children) m.visible=viewFrustum.intersectsBox(m.geometry.boundingBox);
  nearbyCars(eye,viewFrustum)
};

export { parkedFinish, parkedModel, fleetModels, fleetGroups, localCars, fleetBatches, fleetDraws, collectCars, nearbyCars, viewFrustum, viewProjection };
