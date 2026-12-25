import { hub, register } from '../core/hub.js';
import { atlasGLSL, elevation, orthophoto, southHills } from '../core/terrain.js';
import { buildings, hypot, key, max, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { T, camera, grain, renderer, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';
register({ get skyRegion() { return skyRegion }, get panoramaLevels() { return panoramaLevels }, get unpackSkyline() { return unpackSkyline }, set unpackSkyline(v) { unpackSkyline = v }, get landscape() { return landscape }, set landscape(v) { landscape = v }, get hillMaterial() { return hillMaterial }, get horizon() { return horizon }, get setPanorama() { return setPanorama }, set setPanorama(v) { setPanorama = v }, get makeOutline() { return makeOutline }, set makeOutline(v) { makeOutline = v }, get cityOutline() { return cityOutline }, get partitionScenery() { return partitionScenery }, set partitionScenery(v) { partitionScenery = v }, get selectScenery() { return selectScenery }, set selectScenery(v) { selectScenery = v } });

// A single georeferenced triangular surface covers the visible horizon.
// It has no roads or collision surface. Only the local IGN grid is drivable.
const skyRegion = new T.Vector3();
const panoramaLevels = [];
const inRock = (x,z) => x>7560 && x<9300 && z>-2050 && z<2500;
function unpackSkyline() {
  const [count, coarse, fine] = new Uint32Array(hub.skylineBytes,0,3);
  const knots = new Uint16Array(hub.skylineBytes,12,3*count);
  const position = new Float32Array(count*3);
  for (let k=0;k<count*3;k+=3) {
    const x = (knots[k]-2016)*25;
    const z = (knots[k+1]-3132)*111000/3600;
    // The Rock has its own mesh below: this grid would turn it into a pyramid.
    const h = inRock(x,z) ? -9 : knots[k+2]*.2-5;
    position[k]=x;
    position[k+1]=h;
    position[k+2]=z
  }
  let offset=12+count*6;
  for (const n of [coarse,fine]) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(position,3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(hub.skylineBytes,offset,n*3),1));
    offset+=n*6;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    panoramaLevels.push(g)
  }
  if (offset!==hub.skylineBytes.byteLength) throw Error('Invalid scenery grid');
  hub.skylineBytes=null
}
unpackSkyline();

function landscape(far) {
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{region:{value:skyRegion}, localAtlas:{value:orthophoto},grain:{value:grain},...atm},
    vertexShader:`
      varying vec3 p, slope;
      uniform vec3 region;
      void main(){
        p=position;
        slope=normal * (normal.y<0.?-1.:1.);
        vec3 delta = position-cameraPosition;
        ${far?`vec2 sector=abs(position.xz-region.xy);
        delta.y-=64.*(1.-smoothstep(region.z-270.,region.z+75.,max(sector.x,sector.y)));`:''}
        // Apparent curvature matters for the African ranges across the Strait.
        delta.y -= dot(delta.xz,delta.xz) / 14300000.;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*delta,1.);
      }`,
    fragmentShader:`
      varying vec3 p, slope;
      uniform sampler2D localAtlas,grain;
      uniform vec3 region;
      ${atlasGLSL}
      ${atmGLSL}
      void main(){
        vec2 cell = abs(p.xz-region.xy);
        float span = max(cell.x,cell.y);
        ${far?'if(span<region.z-155.) discard;':''}
        float d=distance(cameraPosition,p);
        vec3 N=${far?'normalize(slope)':'normalize(cross(dFdx(p),dFdy(p)))'};
        if(N.y<0.) N=-N;
        vec2 uv = p.z>10200. ? (p.xz+vec2(10563.,-10797.))/vec2(20526.,12960.) : (p.xz+vec2(10563.,9243.))/vec2(20526.,18726.);
        vec3 photo=texture2D(localAtlas,atlasUV(p.xz)).rgb;
        float coverage=smoothstep(.0,.034,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
        float detail=texture2D(grain,p.xz*.00021).r;
        float grainy=texture2D(grain,p.xz*.0014).r;
        float rock=smoothstep(.2,.48,1.-N.y);
        float cliff=smoothstep(130.,280.,p.y)*(1.-smoothstep(750.,1900.,abs(p.x-8800.)))*
          (1.-smoothstep(1800.,2600.,abs(p.z)));
        float sun=max(0.,dot(N,sunVec));
        vec3 scrub=mix(vec3(.26,.32,.20),vec3(.49,.43,.32),.58*detail+.24*grainy);
        vec3 stone=vec3(.55,.53,.49)*(.86+.24*grainy);
        vec3 pigment=mix(scrub,stone,max(rock,cliff*(.4+.3*detail)));
        pigment=mix(pigment,vec3(.53,.52,.45),.45*(1.-smoothstep(0.,66.,p.y)));
        pigment=mix(pigment,photo*.83+vec3(.084,.092,.073),coverage);
        vec3 land=pigment*(skyLightRaw(sun)*1.02+.13*grainy*dayRel());
        // Haze is weaker above the bay, denser near the sea-level horizon.
        float depth = 1.-exp(-d*(.000085-.000024*smoothstep(70.,940.,p.y)));
        vec3 distant=mix(hazeTint*vec3(.66,.78,.82),hazeTint*vec3(1.16,1.09,1.06),smoothstep(.15,.99,depth));
        vec3 rgb=mix(land,distant,.09+.895*depth);
        rgb=mix(rgb,hazeTint*vec3(.87,.89,.88),.14*smoothstep(400.,1120.,d)*(1.-depth));
        rgb=mix(rgb,hazeTint*vec3(1.05,1.01,.99),smoothstep(33500.,49000.,d)*.65);
        gl_FragColor=vec4(rgb,1.);
      }`
  })
}
const hillMaterial=landscape(false);
const horizon=new T.Mesh(panoramaLevels[1],landscape(true));
horizon.frustumCulled=false;
horizon.renderOrder=4;
scene.add(horizon);

// Gibraltar from afar, sampled from the driving relief every thirty metres.
function makeRock() {
  const W=56, H=152, step=30, position=[], indices=[];
  for (let j=0;j<=H;j++) for (let i=0;i<=W;i++) {
    const x=7590+i*step, z=-2070+j*step, h=elevation(x,z);
    position.push(x,h<.3 ? -9 : h,z)
  }
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
    const k=i+j*(W+1);
    if (position[3*k+1]<0 && position[3*k+4]<0 && position[3*(k+W+1)+1]<0 && position[3*(k+W+2)+1]<0) continue;
    indices.push(k,k+W+1,k+1,k+1,k+W+1,k+W+2)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const rock=new T.Mesh(g,horizon.material);
  rock.renderOrder=4;
  scene.add(rock)
}
makeRock();

// Tangier and the hills behind it, from the same grid as its streets (a
// coarse copy) and a wider one beyond. The real Africa of the skyline stays
// behind: in the game the Strait is narrower than it should be.
function makeSouth() {
  const step=120, W=325, H=289, x0=-21000, z0=10800, position=[], indices=[];
  for (let j=0;j<=H;j++) for (let i=0;i<=W;i++) {
    const x=x0+i*step, z=z0+j*step;
    const own=x>-10500 && x<9840 && z<23640;
    const h=own ? elevation(x,z) : southHills[i+j*(W+1)]*.05;
    position.push(x,h<.3 ? -9 : h,z)
  }
  for (let j=0;j<H;j++) for (let i=0;i<W;i++) {
    const k=i+j*(W+1);
    if (position[3*k+1]<0 && position[3*k+4]<0 && position[3*(k+W+1)+1]<0 && position[3*(k+W+2)+1]<0) continue;
    indices.push(k,k+W+1,k+1,k+1,k+W+1,k+W+2)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  // From the bay, every other sample: the coast is nine kilometres away. The
  // normals of the full grid still shade it.
  const far=new T.BufferGeometry(), wide=[];
  far.setAttribute('position',g.attributes.position);
  far.setAttribute('normal',g.attributes.normal);
  for (let j=0;j<H;j+=2) for (let i=0;i<W;i+=2) {
    const right=min(2,W-i), down=min(2,H-j)*(W+1), k=i+j*(W+1);
    let dry=false;
    for (let v=0;v<=down;v+=W+1) for (let u=0;u<=right;u++) dry||=position[3*(k+u+v)+1]>=0;
    if (dry) wide.push(k,k+down,k+right,k+right,k+down,k+down+right)
  }
  far.setIndex(wide);
  southRange=new T.Mesh(g,horizon.material);
  southRange.userData={near:g,far};
  southRange.renderOrder=4;
  southRange.layers.enable(1);
  scene.add(southRange)
}
let southRange=null;
if (southHills) makeSouth();

function setPanorama(x,z,outer) {
  skyRegion.set(x,z,outer);
  horizon.geometry = panoramaLevels[low ? 0 : 1];
  cityOutline.geometry.setDrawRange(0,low ? cityOutline.userData.reduced : Infinity);
  if (southRange) southRange.geometry=southRange.userData[z<2000 ? 'far' : 'near'];
  thinMaquis(x,z)
}

// The bushes of the Rock (districts/rock.js) are one mesh of eleven thousand
// domes. Leave it out behind the camera, and from afar draw the big ones
// only: past four kilometres the scrub under them does the work.
let maquis;
function thinMaquis(x,z) {
  if (maquis===undefined) {
    if (!hub.ready3D) return;
    maquis=scene.children.find(m=>m.geometry?.isInstancedBufferGeometry && m.geometry.attributes.site?.itemSize===4) || null;
    if (!maquis) return;
    const g=maquis.geometry, a=g.attributes.site.array, n=a.length/4, box=new T.Box3(), v=new T.Vector3();
    const order=[...Array(n).keys()].sort((i,j)=>a[4*j+3]-a[4*i+3]), sorted=new Float32Array(a.length);
    order.forEach((i,k)=>{ sorted.set(a.subarray(4*i,4*i+4),4*k); box.expandByPoint(v.fromArray(a,4*i)) });
    a.set(sorted);
    g.attributes.site.needsUpdate=true;
    // As much as the shader moves them, and the curvature of the bay.
    g.boundingSphere=box.expandByScalar(60).getBoundingSphere(new T.Sphere());
    maquis.frustumCulled=true;
    maquis.userData={box,count:n}
  }
  if (!maquis) return;
  const {box,count}=maquis.userData, dx=max(0,box.min.x-x,x-box.max.x), dz=max(0,box.min.z-z,z-box.max.z), d=hypot(dx,dz);
  maquis.visible=d<4200;
  maquis.geometry.instanceCount=Math.round(count*(d<1500 ? 1 : d<2800 ? .6 : .35))
}

// Keep the taller cadastral volumes visible as the detailed city streams.
// Each block uses eight vertices. A single shader drops the volumes whose
// source cells are already being drawn at street level.
function makeOutline() {
  const points=[],anchors=[],indices=[];
  const clusters=new Map();
  for (const [h,p,k] of buildings) {
    if (h<6.4) continue;
    let cx=0,cz=0,dx=0,dz=1,longest=0;
    for (let i=0;i<p.length;i+=2) {
      const j=(i+2)%p.length, a=p[j]-p[i], b=p[j+1]-p[i+1];
      const d=hypot(a,b);
      if (d>longest) { dx=a/d; dz=b/d; longest=d }
      cx+=p[i];
      cz+=p[i+1]
    }
    cx*=2/p.length; cz*=2/p.length;
    let left=Infinity,right=-Infinity,north=Infinity,south=-Infinity;
    for (let i=0;i<p.length;i+=2) {
      const a=p[i]-cx,b=p[i+1]-cz;
      const u=a*dx+b*dz,v=b*dx-a*dz;
      left=min(left,u);right=max(right,u);
      north=min(north,v);south=max(south,v)
    }
    const area=(right-left)*(south-north);
    if (area<36) continue;
    const score=(h-5)*Math.sqrt(area);
    const id=key(cx,cz,38);
    if ((clusters.get(id)?.score??0)>score) continue;
    clusters.set(id,{cx,cz,dx,dz,left,right,north,south,h,p,k,score})
  }
  const ordered=[...clusters.values()].sort((a,b)=>b.score-a.score);
  let reduced=0;
  for (const {cx,cz,dx,dz,left,right,north,south,h,p,k,score} of ordered) {
    const off=points.length/3, base=elevation(p[0],p[1]);
    const tint=.5+.5*sin(p[0]*2.41+p[1]*9.7)+(k===3 ? 2 : 0); // two more for a works shed
    for (const y of [-6,h]) for (const [u,v] of [[left,north],[right,north],[right,south],[left,south]]) {
      points.push(cx+u*dx-v*dz,base+y,cz+u*dz+v*dx);
      anchors.push(p[0],p[1],tint,base)
    }
    for (let j=0;j<4;j++) {
      const a=off+j,b=off+(j+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4)
    }
    indices.push(off+4,off+5,off+6,off+4,off+6,off+7);
    if (score>58) reduced=indices.length
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('anchor',new T.Float32BufferAttribute(anchors,4));
  g.setIndex(indices);
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{region:{value:skyRegion},...atm},
    vertexShader:`
      attribute vec4 anchor;
      uniform vec3 region;
      varying vec3 w;
      varying vec2 info,foot;
      varying vec3 seen;
      void main(){
        vec2 d=abs(anchor.xy-region.xy);
        float side=region.z<600.?180.:region.z<750.?300.:420.;
        if(max(d.x,d.y)<side){
          gl_Position=vec4(3.,3.,3.,1.);
          return;
        }
        w=position;
        info=anchor.zw;
        foot=position.xz-anchor.xy;
        vec3 rel=w-cameraPosition;
        seen=rel;
        rel.y-=dot(rel.xz,rel.xz)/14300000.;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      }`,
    fragmentShader:`
      varying vec3 w;
      varying vec2 info,foot;
      varying vec3 seen;
      ${atmGLSL}
      void main(){
        // The streets nearby are lit by the same sums (daylight.js, facades.js):
        // a block must not change colour, nor its lights, as its detail loads.
        vec3 N=normalize(cross(dFdx(seen),dFdy(seen)));
        if(dot(N,seen)>0.)N=-N;
        float d=distance(w,cameraPosition);
        float t=info.x;
        vec3 wall=mix(vec3(.86,.814,.74),vec3(.71,.481,.357),smoothstep(.65,.97,t));
        float shed=step(1.2,t);
        wall=mix(wall,mix(vec3(.77,.76,.72),vec3(.6,.64,.65),fract(t*3.7))*(1.-.3*step(6.,w.y-info.y)*step(w.y-info.y,6.5)),shed);
        float along=dot(foot,vec2(-N.z,N.x))*.29;
        float window=(1.-shed)*step(.49,fract((w.y-info.y)/3.08))*step(abs(fract(along)-.5),.29)*step(abs(N.y),.5);
        wall*=1.-.5*window*(1.-smoothstep(425.,1190.,d));
        wall=mix(wall,mix(vec3(.605,.523,.462),vec3(.66,.65,.62),shed),abs(N.y));
        wall*=.8+.2*fract(t*7.3);
        vec3 linear=pow(wall,vec3(2.2))*(skyFill(N)+sunTint*pow(max(0.,dot(N,sunVec)),.74));
        vec3 air=hazeTint*vec3(.9,.93,.94);
        float mist=.03+.185*smoothstep(250.,1400.,d)+.71*(1.-exp(-d*.00021));
        // Lit windows across the bay after dusk.
        vec2 cellId=floor(vec2(along,(w.y-info.y)/3.08))+floor(N.xz*7.+.5)*3.;
        float hh=fract(sin(dot(cellId,vec2(12.9898,78.233))+info.x*40.)*43758.5453);
        float kind=fract(hh*91.7);
        vec3 bulb=kind<.66?vec3(1.,.62,.27):kind<.92?vec3(1.,.83,.58):vec3(.42,.62,1.);
        float lit=window*step(hh,litK*.7)*lampK*(1.-.6*smoothstep(1500.,9000.,d));
        // Far away the lamps outshine the haze that covers the walls.
        vec3 glow=bulb*lit*(.4+.4*fract(hh*37.1));
        vec3 near=pow(linear+glow,vec3(1./2.2));
        vec3 bare=pow(linear,vec3(1./2.2));
        gl_FragColor=vec4(mix(bare,air,mist)+(near-bare)*(1.-mist*.6),1.);
      }`
  });
  const result=new T.Mesh(g,m);
  result.layers.enable(1);
  result.userData.reduced=reduced;
  return result
}
const cityOutline=makeOutline();
scene.add(cityOutline);

// The skyline wraps around the whole city. Sort its indices just once,
// keeping the reduced-detail prefix intact. A view can then skip invisible
// sectors without copying or uploading any vertex/index data each frame.
// Inside a sector the largest triangles come first, so that from far away the
// rails, ribs and rungs too thin to be seen can be left out (`fine`).
function partitionScenery(mesh,geometry,size,split=0) {
  const points=geometry.attributes.position.array, indices=geometry.index.array;
  const ground=mesh===horizon || mesh===southRange, fine=!ground && mesh!==cityOutline;
  const sectors=new Map(), vertex=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3();
  const worth=i=>{
    a.fromArray(points,3*indices[i]); b.fromArray(points,3*indices[i+1]); c.fromArray(points,3*indices[i+2]);
    const long=Math.sqrt(max(a.distanceToSquared(b),b.distanceToSquared(c),c.distanceToSquared(a)));
    const area=b.sub(a).cross(c.sub(a)).length();
    // Pixels per metre at which it stops counting: 1.2 long or .12 wide.
    return min(long/1.2,area/(long || 1)/.12)
  };
  for (let i=0;i<indices.length;i+=3) {
    const first=3*indices[i];
    const id=key(points[first],points[first+2],size)+(i<split ? -10000000 : 0);
    let sector=sectors.get(id);
    if (!sector) {
      sector={id,box:new T.Box3(),order:[]};
      sectors.set(id,sector)
    }
    sector.order.push([fine ? worth(i) : 0,indices[i],indices[i+1],indices[i+2]]);
    for (let j=i;j<i+3;j++) sector.box.expandByPoint(vertex.fromArray(points,3*indices[j]))
  }
  let start=0;
  const sorted=[...sectors.values()].sort((a,b)=>a.id-b.id);
  for (const sector of sorted) {
    const {box,order}=sector;
    if (fine) {
      order.sort((a,b)=>b[0]-a[0]);
      sector.worth=Float32Array.from(order,t=>t[0])
    }
    sector.start=start;
    sector.count=order.length*3;
    for (const [,i,j,k] of order) { indices[start++]=i; indices[start++]=j; indices[start++]=k }
    sector.order=null;
    // Include both the near terrain skirt and the shader's apparent
    // curvature displacement out to the 78.5 km far plane.
    box.min.y-=ground ? 940 : 50;
    sector.range={start:sector.start,count:sector.count,materialIndex:0}
  }
  geometry.userData.sectors=sorted;
  mesh.frustumCulled=false;
  if (!Array.isArray(mesh.material)) mesh.material=[mesh.material]
}
function selectScenery(geometry,frustum) {
  const groups=geometry.groups;
  // What is seen of a metre at one metre, in pixels.
  const lens=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
  let last=null;
  groups.length=0;
  for (const sector of geometry.userData.sectors) {
    if (sector.start>=geometry.drawRange.count) break;
    if (!frustum.intersectsBox(sector.box)) continue;
    let count=sector.count;
    if (sector.worth) {
      const least=sector.box.distanceToPoint(camera.position)/lens;
      let from=0,to=sector.worth.length;
      while (from<to) { const mid=from+to>>1; if (sector.worth[mid]>=least) from=mid+1; else to=mid }
      count=from*3;
      if (!count) continue
    }
    // Six hundred triangles more cost less than another draw call.
    if (last && sector.start-last.start-last.count<1800) last.count=sector.start+count-last.start;
    else {
      last=sector.range;
      last.count=count;
      groups.push(last)
    }
  }
  // The hills of Africa go with the horizon.
  if (geometry===horizon.geometry && southRange) selectScenery(southRange.geometry,frustum)
}
for (const geometry of panoramaLevels) partitionScenery(horizon,geometry,4200);
partitionScenery(cityOutline,cityOutline.geometry,650,cityOutline.userData.reduced);
if (southRange) for (const geometry of [southRange.userData.near,southRange.userData.far]) partitionScenery(southRange,geometry,4200);
if (southRange) southRange.frustumCulled=true; // for the shadow map, which selects nothing

export { skyRegion, panoramaLevels, unpackSkyline, landscape, hillMaterial, horizon, setPanorama, makeOutline, cityOutline, partitionScenery, selectScenery };
