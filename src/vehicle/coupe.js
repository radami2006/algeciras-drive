import { hub, register } from '../core/hub.js';
import { PI, abs, cos, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { surfaces } from '../scene/photography.js';
import { T, col, queue, renderer, scene } from '../scene/world.js';
import { districtProbe, districtReflect } from '../scene/architecture.js';
import { lightGLSL, sunUniforms } from '../scene/daylight.js';
register({ get car() { return car }, get reflectionTarget() { return reflectionTarget }, get probe() { return probe }, get carPaint() { return carPaint }, get lampStrength() { return lampStrength }, get reversing() { return reversing }, get finish() { return finish }, get probeX() { return probeX }, set probeX(v) { probeX = v }, get probeZ() { return probeZ }, set probeZ(v) { probeZ = v }, get face() { return face }, set face(v) { face = v }, get probeReady() { return probeReady }, set probeReady(v) { probeReady = v }, get resetProbe() { return resetProbe }, set resetProbe(v) { resetProbe = v }, get reflectSurroundings() { return reflectSurroundings }, set reflectSurroundings(v) { reflectSurroundings = v }, get gold() { return gold }, get carbon() { return carbon }, get glazing() { return glazing }, get bright() { return bright }, get alloy() { return alloy }, get ivoryLamp() { return ivoryLamp }, get ledRed() { return ledRed }, get slices() { return slices }, get tyre() { return tyre }, get rotor() { return rotor }, get grille() { return grille }, get mirror() { return mirror }, get reverseLens() { return reverseLens }, get kinds() { return kinds }, get shells() { return shells }, get panelGrid() { return panelGrid }, set panelGrid(v) { panelGrid = v }, get carPanels() { return carPanels }, set carPanels(v) { carPanels = v }, get section() { return section }, set section(v) { section = v }, get axle() { return axle }, get wheelY() { return wheelY }, get lipRadius() { return lipRadius }, get endStation() { return endStation }, get stations() { return stations }, get deck() { return deck }, get shoulderU() { return shoulderU }, get drop() { return drop }, get rise() { return rise }, get shoulder() { return shoulder }, set shoulder(v) { shoulder = v }, get crown() { return crown }, set crown(v) { crown = v }, get contour() { return contour }, get flank() { return flank }, set flank(v) { flank = v }, get archCuts() { return archCuts }, get body() { return body }, get bumperShapes() { return bumperShapes }, get endPoint() { return endPoint }, set endPoint(v) { endPoint = v }, get hood() { return hood }, set hood(v) { hood = v }, get exterior() { return exterior }, get bonnet() { return bonnet }, get roof() { return roof }, get canopy() { return canopy }, set canopy(v) { canopy = v }, get sideGlass() { return sideGlass }, set sideGlass(v) { sideGlass = v }, get greenhouse() { return greenhouse }, get alloyWheel() { return alloyWheel }, set alloyWheel(v) { alloyWheel = v }, get wheelDesign() { return wheelDesign }, get wheels() { return wheels }, get registration() { return registration }, set registration(v) { registration = v }, get tag() { return tag }, get turboJet() { return turboJet } });

// Local axes: +Z is the rear bumper, +Y is up. Body and glazing share
// longitudinal sections to keep the pillars flush with the glass.
const car = new T.Group();
scene.add(car);
const reflectionTarget = new T.WebGLCubeRenderTarget(128, {
  minFilter: T.LinearFilter
});
const probe = new T.CubeCamera(.35, 3500, reflectionTarget);
const carPaint = { value: new T.Color(0xf5a608) };
const lampStrength = {value:0}, reversing = {value:0};
const finish = new T.ShaderMaterial({
  uniforms: {
    ...sunUniforms,
    localView: {value:reflectionTarget.texture},
    clouds: {value:surfaces.skyMap},
    lacquer: carPaint,
    braking: lampStrength, reversing
  },
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
    attribute float part;
    varying float vPart;
    varying vec3 vStreetPos,vN,vPaint,vCar;
    void main(){
      vN=mat3(modelMatrix)*normal;
      vPaint=color;
      vPart=part;
      vCar=position;
      vStreetPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vStreetPos,1.);
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vPaint,vCar;
    uniform samplerCube localView;
    uniform sampler2D clouds;
    uniform vec3 lacquer;
    varying float vPart;
    uniform float braking,reversing;
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vStreetPos);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
      vec3 sky=texture2D(clouds,uv).rgb;
      vec3 env=eco?mix(vec3(.083,.093,.11),sky*sky,smoothstep(-.21,.34,R.y)):textureCube(localView,R).rgb;
      float sun=1.-shelter(vStreetPos,N);
      float facing=clamp(dot(N,V),0.,1.);
      float fresnel=pow(1.-facing,3.8);
      float glint=max(0.,dot(R,sunVector));
      float exposure=max(0.,dot(N,sunVector))*sun;
      float part=floor(vPart+.5);
      float level=smoothstep(.04,1.18,vCar.y);
      vec3 ambient=vec3(.31,.38,.48)*(.49+.43*level+.21*N.y);
      vec3 direct=vec3(1.11,1.01,.825)*exposure;
      vec3 result=vPaint*(ambient+direct);
      if(part==1.){
        // Tinted base coat and a separate, tighter clear-coat highlight.
        float edge=pow(1.-facing,2.);
        result=lacquer*(ambient+direct+vec3(.14,.125,.09));
        result+=lacquer*(.38*pow(glint,15.)+.23*edge)*sun;
        result*=.66+.34*smoothstep(.09,.86,level);
        result+=env*(.117+.54*fresnel)*(.41+.59*level);
        result+=vec3(1.,.94,.76)*(.55*pow(glint,58.)+1.6*pow(glint,314.))*sun;
      }else if(part==2.){
        float shade=smoothstep(.81,1.42,vCar.y);
        vec2 seats=vec2(abs(vCar.x)-.425,vCar.y-1.144);
        float headrest=1.-smoothstep(.0,.051,length(max(abs(seats)-vec2(.123,.097),vec2(0.))));
        float mirror=.085+.48*fresnel+.066*shade;
        result=vec3(.007,.017,.024)+env*vec3(.79,.94,1.)*mirror;
        result*=.75+.25*shade-.42*headrest;
        if(vCar.z>.72 && abs(vCar.x)<.61){
          float heater=abs(fract(vCar.z*19.)-.5);
          result+=vec3(.023,.016,.009)*(1.-smoothstep(.01,.085,heater));
        }
        result+=vec3(1.,.95,.79)*pow(glint,298.)*sun;
      }else if(part==3.){
        result=vec3(.93,.019,.006)*(.74+2.4*braking)+env*.041;
        result+=vec3(.28,.11,.041)*braking;
        if(vCar.y>.98)result*=.092+.908*braking;
      }else if(part==4.){
        result+=vec3(.86,.95,1.)*reversing*2.7+env*.18;
      }else if(part==5.){
        result=vec3(.82,.93,1.)*1.13+env*.26;
      }else if(part==6.){
        // Fine circumferential grooves, embossed sidewall and shoulder blocks.
        float r=length(vCar.yz), u=abs(vCar.x-.005);
        float tread=smoothstep(.33,.36,r)*(1.-smoothstep(.092,.119,u));
        float angle=atan(vCar.z,vCar.y)*12.73;
        float grooves=1.-smoothstep(.002,.006,abs(mod(u+.023,.046)-.023));
        float blocks=smoothstep(.4,.49,abs(fract(angle+u*5.)-.5));
        float wall=1.-smoothstep(.0,.004,abs(r-.303));
        result+=vec3(.013,.015,.017)+env*.016;
        result*=1.-.56*tread*max(grooves,blocks)+.33*wall;
      }else if(part==7.){
        // Cross-drilled rotor, with holes filtered out below pixel size.
        float r=length(vCar.yz);
        float a=atan(vCar.z,vCar.y)*3.8197;
        vec2 q=vec2(fract(a+r*4.)-.5,fract(r*43.)-.5);
        float holes=(1.-smoothstep(.078,.17,length(q)))*step(.108,r);
        result=(result+.043+env*.076)*(1.-.8*holes*(1.-smoothstep(.004,.012,fwidth(r))));
      }else if(part==8.){
        vec2 p=vCar.xy*vec2(33.,65.);
        p.x+=.5*mod(floor(p.y),2.);
        vec2 q=abs(fract(p)-.5);
        float edge=smoothstep(.32,.43,max(q.x,q.y*.77+q.x*.42));
        result=vec3(.003,.005,.006)+vec3(.044,.051,.056)*edge;
      }else if(part==9.){
        result=vec3(.014,.019,.026)+env*.87;
      }else if(part==12.){
        result=vec3(.005,.006,.008);
      }else{
        float spec=part==10. ? .54 : part==11. ? .055 : .149;
        result+=env*spec*(.52+.48*fresnel);
        result+=vec3(1.,.95,.8)*spec*pow(glint,94.)*sun;
      }
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }`
});
let probeX=Infinity, probeZ=Infinity, face=6, probeReady=false;
probe.coordinateSystem=renderer.coordinateSystem;
probe.updateCoordinateSystem();

function resetProbe() {
  face=6;
  probeReady=false;
  probeX=Infinity;
  districtProbe.value=null;
  districtReflect.value=false;
  sunUniforms.eco.value=true
}

function reflectSurroundings() {
  const {x,y,z}=car.position;
  const delta=(probeX-x)**2+(probeZ-z)**2;
  if (low || delta>35**2) {
    resetProbe();
    if (low || queue.length && queue[0].distance<120**2) return
  }
  if (face===6) {
    if (delta<4**2) {
      districtReflect.value=probeReady;
      return
    }
    face=0;
    probeX=x;
    probeZ=z;
    probe.position.set(x,y+1.12,z);
    probe.updateMatrixWorld(true)
  }
  // Even a teleport captures only one face per frame. Use the sky until
  // all six faces are ready, and never sample the attached render target.
  car.visible=false;
  districtProbe.value=null;
  districtReflect.value=false;
  renderer.setRenderTarget(reflectionTarget,face);
  renderer.render(scene,probe.children[face++]);
  renderer.setRenderTarget(null);
  if (face===6) probeReady=true;
  districtProbe.value=probeReady ? reflectionTarget.texture : null;
  districtReflect.value=probeReady;
  sunUniforms.eco.value=!probeReady;
  car.visible=true
}
// The coupe is built from curved panels in local metres. Group all the panels
// by visibility (exterior, cabin glass) and preserve the sharp seams between them.
const gold=0xffb707, carbon=0x141619, glazing=0x11283a;
const bright=0xd4d7d4, alloy=0x8c949d, ivoryLamp=0xeaf5fa, ledRed=0xf51a12;
const slices=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
const tyre=0x1d1e20, rotor=0x67696c, grille=0x080c10, mirror=0x92a6ab, reverseLens=0x997e75;
const kinds=new Map([[gold,1],[glazing,2],[ledRed,3],[reverseLens,4],[ivoryLamp,5],
  [tyre,6],[rotor,7],[grille,8],[mirror,9],[alloy,10],[carbon,11],[0x070b0e,12]]);
const shells={p:[],c:[],i:[],parts:[]};
function panelGrid(rows,pigment) {
  const count=rows[0].length, tint=col(pigment), part=kinds.get(pigment) || 0;
  for(let i=0;i<rows.length;i++)for(let j=0;j<count;j++){
    const v=shells.p.length/3;
    shells.p.push(...rows[i][j]);
    shells.c.push(tint.r,tint.g,tint.b);
    shells.parts.push(part);
    if(i && j)shells.i.push(v-count-1,v-count,v,v-count-1,v,v-1)
  }
}
function carPanels(parent) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(shells.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shells.c,3));
  g.setAttribute('part',new T.Uint8BufferAttribute(shells.parts,1));
  g.setIndex(shells.i);
  g.computeVertexNormals();
  const part=new T.Mesh(g,finish);
  parent.add(part);
  shells.p.length=shells.c.length=shells.i.length=shells.parts.length=0;
  return part
}
function section(points,z) {
  for(let i=1;i<points.length;i++){
    const [a,A]=points[i-1],[b,B]=points[i];
    if(z<=b)return A+(B-A)*(z-a)/(b-a)
  }
  return points.at(-1)[1]
}
// The last cross-section at either end is shared with the bumper. The
// lower edge of each fender follows the actual circular wheel opening.
const axle=1.355, wheelY=.324, lipRadius=.412, endStation=1.823;
const stations=[
  [-1.823,.946],[-1.668,.971],[-1.405,.994],[-1.23,.99],[-1.02,.961],
  [-.82,.946],[-.50,.939],[.16,.941],[.55,.958],[.92,.988],
  [1.18,1.005],[1.41,1.007],[1.64,.998],[1.823,.969]
];
const deck=[
  [-1.823,.777],[-1.56,.827],[-1.28,.864],[-.99,.896],[-.60,.915],
  [-.32,.921],[.12,.924],[.55,.946],[.82,.965],[1.10,.99],[1.36,1.003],
  [1.62,1.007],[1.823,.988]
];
const shoulderU=[0,.32,.49,.59,.63,.66,.72,.82,.89,.936,.965,.989,1];
const drop=[0,.006,.014,.017,.02,.016,.006,.001,.004,.014,.036,.067,.096];
const rise=[0,0,0,.03,.08,.23,.55,.95,1,.97,.88,.71,.52];
function shoulder(z,j,side) {
  const peak=Math.exp(-((abs(z)-1.35)**2)*6.7)*(z<0 ? .127 : .061);
  return [side*section(stations,z)*shoulderU[j],section(deck,z)-drop[j]+peak*rise[j],z]
}
function crown(z) {
  const right=shoulderU.map((_,j)=>shoulder(z,j,1));
  return [...right.slice(1).reverse().map(([x,y])=>[-x,y,z]),...right]
}
const contour=[[0,.038],[.055,.019],[.105,.011],[.24,.018],[.46,.025],
  [.72,.013],[.835,.003],[.89,.006],[.965,.002],[1,0]];
function flank(side,z,t,extra=0,bottom=.139) {
  const w=section(stations,z), top=shoulder(z,shoulderU.length-1,side)[1];
  const depth=section(contour,t)*min(1,(endStation-abs(z))*9)*min(1,(top-bottom)*2.1);
  return [side*(w-depth+extra),bottom+(top-bottom)*t,z]
}
const archCuts=[];
for (const end of [-1,1]) {
  archCuts.push([end*endStation,.139],[end*axle-lipRadius-.004,.139]);
  for (let i=0;i<=22;i++) {
    const t=i*PI/22;
    archCuts.push([end*axle-lipRadius*cos(t),wheelY+lipRadius*sin(t)])
  }
  archCuts.push([end*axle+lipRadius+.004,.139])
}
for (let i=-9;i<=9;i++) archCuts.push([i*.098,.139]);
archCuts.sort((a,b)=>a[0]-b[0]);
const body=archCuts.map(([z,bottom])=>{
  const side=s=>contour.slice(0,-1).map(([t])=>flank(s,z,t,0,bottom));
  return [...side(-1),...crown(z),...side(1).reverse()]
});
panelGrid(body,gold);
for (const s of [-1,1]) {
  // Deep, closed wells. The liner runs all the way to the lower sill.
  for (const end of [-1,1]) {
    const edge=archCuts.filter(([z])=>abs(z-end*axle)<.42);
    const lining=edge.map(([z,y])=>{
      const lip=flank(s,z,0,0,y);
      return [lip,[s*.616,y-.025,z],[s*.616,.115,z]]
    });
    panelGrid(lining,0x080a0c);
    const bead=slices(28,t=>{
      const a=PI*t, z=end*axle+lipRadius*cos(a), y=wheelY+lipRadius*sin(a);
      const p=flank(s,z,0,.005,y);
      const q=flank(s,z,.068,.006,y);
      return [p,q]
    });
    panelGrid(bead,gold);
    panelGrid(bead.map(([p])=>[p,[p[0]-.022*s,p[1]-.007,p[2]]]),carbon)
  }
  // Body crease, flush door shut lines, shaped handles and side blades.
  const skirt=(t,k,y)=>{
    const z=-.94+1.88*t;
    return [s*(section(stations,z)+k),y,z]
  };
  panelGrid(slices(18,t=>[skirt(t,-.072,.125),skirt(t,.009,.121),
    skirt(t,.016,.157),skirt(t,-.009,.187+.042*t*t),skirt(t,-.045,.176)]),carbon);
  panelGrid(slices(16,t=>[skirt(t,.014,.151),skirt(t,.013,.161)]),0x6a6e71);
  for (const end of [-1,1]) panelGrid(slices(20,t=>{
    const z=end>0 ? .583+.132*(1-(1-t)**5)-.026*t : -.861+.042*sin(PI*t);
    const y=.111+t*.887;
    return [flank(s,z,y,.003),flank(s,z+.006,y,.003)]
  }),0x452a17);
  panelGrid(slices(22,t=>{
    const z=-.858+t*1.448;
    return [flank(s,z,.112,.003),flank(s,z,.123,.003)]
  }),0x51341d);
  const handle=(a,r)=>flank(s,.465+.103*r*cos(a),.799+.042*r*sin(a),.007);
  panelGrid(slices(16,t=>[handle(t*PI*2,1),handle(t*PI*2,0)]),carbon);
  panelGrid(slices(10,t=>[flank(s,.381+.165*t,.789,.013),flank(s,.381+.165*t,.81,.013)]),alloy);
  // A black lower mirror housing, sculpted painted cap and recessed glass.
  const root=(t,v)=>[s*(.842+.169*t),.935+.046*t+v*(.055-.028*t),-.75-.043*t];
  panelGrid(slices(3,t=>[root(t,0),root(t,1)]),carbon);
  const shell=(a,b)=>[s*(1.021+.14*cos(a)*sin(b)+.026*cos(b)),
    1.014+.077*sin(a)*sin(b),-.742-.122*cos(b)];
  for (const half of [0,1]) panelGrid(slices(12,t=>slices(7,u=>shell((half+t)*PI,1.96*u))),half ? carbon : gold);
  const rim=(a,r)=>[s*(1.011+.13*r*cos(a)),1.014+.071*r*sin(a),-.691+.012*r-.018*r*cos(a)];
  panelGrid(slices(24,t=>[shell(t*2*PI,1.96),rim(t*2*PI,1.04),rim(t*2*PI,.881)]),carbon);
  panelGrid(slices(24,t=>[rim(t*2*PI,.89),rim(t*2*PI,0)]),mirror)
}
// The undertray narrows between the wheel wells.
panelGrid([[-1.823,.91],[-1.77,.616],[-.94,.616],[-.929,.914],
  [.929,.914],[.94,.616],[1.77,.616],[1.823,.922]].map(([z,w])=>[[-w,.136,z],[w,.136,z]]),carbon);

const bumperShapes = [
  [[.139,2.142],[.18,2.166],[.225,2.173],[.321,2.181],[.4,2.21],
    [.46,2.218],[.504,2.207],[.62,2.163],[.72,2.115]],
  [[.139,2.087],[.206,2.126],[.275,2.168],[.36,2.204],[.403,2.218],
    [.47,2.211],[.578,2.183],[.613,2.19],[.665,2.186],[.80,2.168],[.913,2.115]]
];
function endPoint(end,u,y,extra=0) {
  const edge=end>0 ? .969 : .946;
  const length=section(bumperShapes[end>0 ? 1 : 0],y);
  return [edge*u,y,end*(endStation+(length-endStation)*(1-abs(u)**4.3)+extra)]
}
let hood;
for (const end of [-1,1]) {
  const tail=end===1, Z=end*endStation, w=section(stations,Z);
  const lip=shoulder(Z,shoulderU.length-1,1)[1];
  const point=(u,y,r=0)=>endPoint(end,u,y,r);
  const profile=bumperShapes[tail ? 1 : 0].filter(([y])=>y<lip);
  profile.push([lip]);
  panelGrid(profile.map(([y])=>slices(36,t=>point(2*t-1,y))),gold);
  const ridge=crown(Z);
  const cowl=slices(5,t=>ridge.map(([x,y])=>{
    const u=x/w, p=point(u,lip);
    return [x,p[1]+(y-lip)*t**.63+.018*sin(PI*t)*(1-u*u),p[2]+(Z-p[2])*t]
  }));
  panelGrid(cowl,gold);
  if (!tail) hood=cowl;
  // Ribbons follow the bumper in both axes. Splitting at the profile
  // stations keeps the recessed panels from dipping into the paint.
  function band(left,right,bottom,top,color,r=.012,n=18) {
    const value=(f,t)=>typeof f==='function' ? f(t) : f;
    panelGrid(slices(n,t=>{
      const u=left+(right-left)*t, lo=value(bottom,t), hi=value(top,t);
      return [point(u,lo,r),point(u,hi,r)]
    }),color)
  }
  function lipStrip(lo,hi,color,depth) {
    panelGrid(slices(40,t=>{
      const u=1.986*t-.993;
      return [point(u,lo,-.032),point(u,lo,depth),point(u,hi,depth),point(u,hi,-.022)]
    }),color)
  }
  lipStrip(.112,.163,carbon,.041);
  if (tail) {
    // A slim raised ducktail, smoked light bar and two nested LED blades.
    panelGrid(slices(42,t=>{
      const u=2*t-1, width=1-u**6;
      const p=point(u,lip);
      return [[p[0],lip+.029*width,p[2]-.064*width],
        [p[0],lip+.079*width,p[2]+.026*width],
        [p[0],lip+.076*width,p[2]+.091*width],
        [p[0],lip+.044*width,p[2]+.099*width],
        [p[0],lip-.006,p[2]]]
    }),carbon);
    band(-.935,.935,.827,.836,0x71431e,.016,34);
    band(-.315,.315,.639,.773,0x230f18,.022,12);
    band(-.315,.315,.697,.737,0x691621,.026,12);
    band(-.315,.315,.716,.732,ledRed,.033,12);
    for (const s of [-1,1]) {
      const curve=t=>.645+.054*t*t-.015*sin(PI*t);
      band(s*.29,s*.995,t=>curve(t)-.051,t=>curve(t)+.146,carbon,.036,26);
      band(s*.306,s*.983,t=>curve(t)-.032,t=>curve(t)+.126,0x67131c,.041,26);
      band(s*.324,s*.97,t=>curve(t)+.074,t=>curve(t)+.104,ledRed,.051,26);
      band(s*.336,s*.97,t=>curve(t)-.009,t=>curve(t)+.01,ledRed,.051,26);
      band(s*.949,s*.975,.698,.791,ledRed,.053,3);
      band(s*.365,s*.547,.66,.688,reverseLens,.052,6);
      for (let j=0;j<4;j++) {
        const a=.627+.061*j;
        panelGrid([0,1].map(t=>[point(s*(a+.031*t),.662+.069*t,.053),
          point(s*(a+.031*t+.028),.662+.069*t,.053)]),ledRed)
      }
      band(s*.701,s*.963,t=>.373+.055*t,t=>.399+.056*t,0x98151c,.017);
    }
    band(-.352,.352,.399,.59,carbon,.018);
    band(-.31,.31,.781,.806,0x271619,.033);
    // Diffuser, strakes and rolled twin outlet rims.
    for (const [a,b] of [[.135,.207],[.207,.276],[.276,.327]]) band(-.965,.965,a,b,carbon,.021,42);
    for (let i=-3;i<=3;i++) {
      if (!i) continue;
      const u=i*.119, r=.061+.022*(1-abs(i)/3);
      panelGrid([-.011,.011].map(t=>[point(u+t,.128,-.06),point(u+t,.107,r),
        point(u+t,.221,r*.54),point(u+t,.277,.024)]),0x383c3d)
    }
    for (const s of [-1,1]) {
      const pipe=(a,r,d)=>{
        const u=.672+.128*r*cos(a);
        return [s*u,.227+.066*r*sin(a),d-.083*(u-.672)-.013*cos(2*a)]
      };
      panelGrid(slices(30,t=>[pipe(t*2*PI,1.08,2.063),pipe(t*2*PI,1,2.223),
        pipe(t*2*PI,.91,2.229),pipe(t*2*PI,.78,2.218)]),alloy);
      panelGrid(slices(30,t=>[pipe(t*2*PI,.79,2.22),pipe(t*2*PI,0,2.183)]),0x070b0e)
    }
  } else {
    const lower=t=>.176+.02*(2*t-1)**2, upper=t=>.415-.047*(2*t-1)**4;
    band(-.64,.64,lower,upper,carbon,.045,30);
    band(-.593,.593,t=>lower(t)+.019,t=>upper(t)-.021,grille,.052,30);
    band(-.478,.478,.472,.586,carbon,.023,24);
    band(-.46,.46,.484,.559,grille,.032,24);
    band(-.32,.32,.271,.431,carbon,.061,14);
    for (const s of [-1,1]) {
      const rise=t=>.466+.065*t+.026*t*t;
      band(s*.362,s*.99,t=>rise(t)-.024,t=>rise(t)+.122,carbon,.039,24);
      band(s*.389,s*.965,t=>rise(t)-.008,t=>rise(t)+.105,0x344656,.047,24);
      band(s*.401,s*.964,t=>rise(t)+.068,t=>rise(t)+.087,ivoryLamp,.054,24);
      band(s*.483,s*.905,t=>rise(t)+.002,t=>rise(t)+.012,ivoryLamp,.054,24);
      for (let j=0;j<2;j++) {
        const u=.54+.168*j, y=rise((u-.39)/.59)+.041;
        for (const [r,k,d] of [[.042,alloy,.059],[.032,carbon,.066],[.02,0xc0e2f6,.072]])
          panelGrid(slices(12,t=>[point(s*(u+r*cos(2*PI*t)),y+r*.78*sin(2*PI*t),d),
            point(s*u,y,d+.003)]),k)
      }
      band(s*.667,s*.971,t=>.186+.013*t,t=>.379+.052*t,carbon,.033);
      band(s*.69,s*.945,.223,t=>.346+.055*t,grille,.043);
      for (let j=0;j<3;j++)
        band(s*.675,s*.958,t=>.235+.036*j+.018*t,t=>.244+.036*j+.018*t,0x425258,.053)
    }
  }
  // An inset, unbranded chevron badge.
  const y=tail ? .723 : .606;
  for (const [r,k,d] of [[.059,alloy,.054],[.049,0x122632,.059]]) {
    panelGrid(slices(20,t=>[point(r*cos(t*PI*2),y+.72*r*sin(t*PI*2),d),
      point(0,y,d+.008)]),k)
  }
  for (const s of [-1,1]) panelGrid([0,1].map(t=>[
    point(.035*s*t,y+.014-.029*t,.071),point(.035*s*t,y+.024-.029*t,.071)
  ]),bright);
  const yPlate=tail ? .497 : .35, depth=tail ? 2.246 : 2.285;
  const rim=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];
  panelGrid(rim.map(([u,v])=>[[u*.301,yPlate+v*.08,end*(depth-.084)],
    [u*.301,yPlate+v*.08,end*(depth-.008)],[u*.289,yPlate+v*.072,end*depth],
    [0,yPlate,end*depth]]),carbon)
}
const exterior=carPanels(car);
panelGrid(hood,gold);
panelGrid(body.filter(row=>row[0][2]<-.72),gold);
const bonnet=carPanels(car);
bonnet.visible=false;
const roof=[
  [-1.297,.869],[-1.16,.957],[-.693,1.289],[-.489,1.391],[-.262,1.437],
  [.153,1.459],[.36,1.442],[.576,1.405],[.78,1.347],[1.39,1.094],[1.67,.994]
];
function canopy(z,t) {
  const h=section(roof,z), base=section(deck,z)-.051;
  const w=.858-.406*(h-base);
  return [t*w,h-.058*t*t-.041*t**8,z]
}
function sideGlass(z,t,s){
  const [x,y]=canopy(z,s), base=section(deck,z)-.064;
  return [x*(1-t)+s*(.865*t+.026*sin(t*PI)),y*(1-t)+base*t,z]
}
for(const [a,b,c] of [
  [-1.297,-1.16,carbon],[-1.16,-.537,glazing],[-.537,-.488,carbon],[-.488,.564,gold],
  [.564,.609,carbon],[.609,1.491,glazing],[1.491,1.566,carbon],[1.566,1.67,gold]
])panelGrid(slices(15,t=>slices(18,u=>canopy(a+(b-a)*t,u*2-1))),c);
for(const s of [-1,1]){
  for (const [a,b,tint] of [
    [-1.297,-1.112,gold],[-1.112,-1.071,carbon],[-1.071,.292,glazing],[.292,.368,carbon],
    [.368,1.058,glazing],[1.058,1.128,carbon],[1.128,1.67,gold]
  ])panelGrid(slices(16,t=>slices(6,k=>sideGlass(a+(b-a)*t,k,s))),tint);
  const lip=(p,d=.009)=>[p[0]+s*d,p[1]+.01,p[2]];
  panelGrid(slices(48,t=>{
    const z=-1.24+t*2.88;
    return [lip(canopy(z,.902*s)),lip(canopy(z,s)),lip(sideGlass(z,.056,s))]
  }),gold);
  panelGrid(slices(48,t=>{
    const z=-1.1+t*2.229;
    return [lip(sideGlass(z,.89,s)),lip(sideGlass(z,1,s))]
  }),carbon);
  panelGrid(slices(35,t=>{
    const z=-.973+t*2.083;
    return [lip(sideGlass(z,.89,s),.016),lip(sideGlass(z,.94,s),.016)]
  }),alloy)
}
// Border the glazing and place the high-mounted stop lamp at the base of
// the sloping rear screen.
for (const s of [-1,1]) {
  const edge=(z,t)=>{
    const p=sideGlass(z,t,s);
    return [p[0]+s*.008,p[1],z]
  };
  panelGrid(slices(32,t=>{
    const z=-1.071+2.53*t;
    return [edge(z,.04),edge(z,.088)]
  }),carbon)
}
panelGrid(slices(20,t=>{
  const u=(t-.5)*1.13;
  return [1.447,1.486].map(z=>{
    const p=canopy(z,u);
    return [p[0],p[1]+.006,p[2]+.006]
  })
}),ledRed);
const greenhouse=carPanels(car);
// All four wheels use one set of buffers. The calliper is bolted to the
// steering knuckle, so the discs and split spokes spin independently of it.
function alloyWheel() {
  const turn=(profile,color,steps=40)=>{
    panelGrid(slices(steps,t=>profile.map(([x,r])=>[x,r*cos(2*PI*t),r*sin(2*PI*t)])),color)
  };
  turn([[-.129,.237],[-.127,.312],[-.115,.343],[-.092,.361],[-.067,.364],
    [.074,.364],[.096,.358],[.118,.34],[.13,.307],[.128,.269],[.12,.245]],tyre);
  turn([[-.115,.245],[.118,.245],[.13,.259],[.136,.259],[.137,.246],[.12,.237],[.072,.232]],0x262b30);
  turn([[.132,.26],[.138,.256],[.138,.25]],alloy);
  turn([[.12,.238],[.111,.233],[.074,.227],[-.096,.225]],0x21242a);
  turn([[.03,.187],[.046,.195],[.05,.195],[.05,.075]],rotor,32);
  turn([[.049,.086],[.075,.079],[.102,.064]],0x414951,24);
  turn([[.082,.071],[.127,.073],[.141,.053],[.147,.033]],0x525a60,24);
  turn([[.143,.035],[.15,.033],[.15,0]],carbon,20);
  turn([[.15,.03],[.152,.027]],alloy,20);
  for (let i=0;i<5;i++) {
    const a=2*PI*i/5;
    const polar=(x,r,t)=>[x,r*cos(t),r*sin(t)];
    // Faceted, concave spokes with milled edges and a darker return.
    for (const s of [-1,1]) {
      const spoke=(r,x,t,W)=>[-1,1].map(side=>polar(x,r,a+s*t+side*W));
      const rows=[spoke(.049,.139,.154,.179),spoke(.107,.124,.119,.112),
        spoke(.178,.131,.174,.059),spoke(.249,.126,.234,.046)];
      panelGrid(rows,0x89949c);
      for (let side=0;side<=1;side++) {
        const inner=rows.map(row=>row[side]);
        panelGrid(inner.map(([x,y,z])=>[[x,y,z],[x-.027,y,z]]),carbon);
        const outer=rows.map(row=>{
          const p=row[side], q=row[1-side];
          return [p,[p[0]+.003,p[1]*.83+q[1]*.17,p[2]*.83+q[2]*.17]]
        });
        panelGrid(outer,alloy)
      }
    }
    const p=polar(.142,.046,a+PI/5);
    panelGrid(slices(6,t=>[[.142,p[1]+.008*cos(t*2*PI),p[2]+.008*sin(t*2*PI)],
      [.148,p[1],p[2]]]),bright)
  }
  return carPanels(car)
}
const wheelDesign=alloyWheel();
car.remove(wheelDesign);
const wheels=[];
for (const s of [-1,1]) for (const end of [-1,1]) {
  const wheel=new T.Group();
  wheel.position.set(s*.853,wheelY,end*axle);
  wheel.scale.x=s;
  const spin=new T.Mesh(wheelDesign.geometry,finish);
  wheel.userData.spin=spin;
  wheel.add(spin);
  const clamp=(a,x,r)=>[x,r*cos(a),r*sin(a)];
  panelGrid(slices(6,t=>{
    const a=PI*.5-end*(1.08+t*.95);
    return [clamp(a,.025,.201),clamp(a,.067,.202),clamp(a,.083,.177),
      clamp(a,.083,.144),clamp(a,.063,.133)]
  }),0xb83016);
  carPanels(wheel);
  wheels.push(wheel);
  car.add(wheel)
}

// Both registration plates use the same small texture and draw call.
function registration() {
  const plate=document.createElement('canvas');
  plate.width=512;
  plate.height=112;
  const ink=plate.getContext('2d');
  ink.fillStyle='#f6f7ee';
  ink.fillRect(0,0,512,112);
  ink.fillStyle='#12428b';
  ink.fillRect(0,0,52,112);
  ink.fillStyle='#ffdf68';
  for (let i=0;i<12;i++) {
    const a=i*PI/6;
    ink.fillRect(24+15*cos(a),24+15*sin(a),4,4)
  }
  ink.fillStyle='white';
  ink.font='bold 34px Arial';
  ink.fillText('E',14,94);
  ink.fillStyle='#0c1521';
  ink.font='bold 91px Arial';
  ink.fillText('1120 ALG',76,89,416);
  const map=new T.CanvasTexture(plate);
  map.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry();
  const p=[],uv=[];
  for (const end of [-1,1]) {
    // Clear of the plinth so the two never fight over the same depth.
    const y=end>0 ? .497 : .35, z=end>0 ? 2.256 : -2.295;
    for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      p.push(end*(u-.5)*.535,y+(v-.5)*.117,z);
      uv.push(u,v)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const tag=new T.Mesh(g,new T.MeshBasicMaterial({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
  car.add(tag);
  return tag
}
const tag=registration();

// The detailed car's own parts, hidden while the outside view shows the
// model of whatever the player drives.
const coupeParts=[...car.children];
register({ get coupeParts() { return coupeParts } });

export { car, reflectionTarget, probe, carPaint, lampStrength, reversing, finish, probeX, probeZ, face, probeReady, resetProbe, reflectSurroundings, gold, carbon, glazing, bright, alloy, ivoryLamp, ledRed, slices, tyre, rotor, grille, mirror, reverseLens, kinds, shells, panelGrid, carPanels, section, axle, wheelY, lipRadius, endStation, stations, deck, shoulderU, drop, rise, shoulder, crown, contour, flank, archCuts, body, bumperShapes, endPoint, hood, exterior, bonnet, roof, canopy, sideGlass, greenhouse, alloyWheel, wheelDesign, wheels, registration, tag };
