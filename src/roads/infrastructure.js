import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { atan2, floor, hypot, key, max, min, routes } from '../core/network.js';
import { passages, portBranch } from '../core/roadworks.js';
import { surfaces } from '../scene/photography.js';
import { lite } from '../core/graphics.js';
import { FLAT, INK, ROAD, deckAsphalt, wheelMarks } from './asphalt.js';
import { T, box, mesh, pavement, pos, quad } from '../scene/world.js';
import { solidBox } from '../core/roam.js';
import { deck } from './accesosur.js';
import { DASH, roadWidth } from '../scene/markings.js';
import { lightMaterial } from '../scene/daylight.js';
register({ get roadCells() { return roadCells }, get rampCuts() { return rampCuts }, get structureMaterial() { return structureMaterial }, get roadPoint() { return roadPoint }, set roadPoint(v) { roadPoint = v }, get roadBand() { return roadBand }, set roadBand(v) { roadBand = v }, get wallTop() { return wallTop }, set wallTop(v) { wallTop = v }, get tunnelPortals() { return tunnelPortals }, set tunnelPortals(v) { tunnelPortals = v }, get roadPortal() { return roadPortal }, set roadPortal(v) { roadPortal = v }, get tunnelWalls() { return tunnelWalls }, set tunnelWalls(v) { tunnelWalls = v }, get bridgeDeck() { return bridgeDeck }, set bridgeDeck(v) { bridgeDeck = v }, get buildStructures() { return buildStructures }, set buildStructures(v) { buildStructures = v } });

// Stream the road hardware with the same cells as the surrounding buildings.
// The cut on each approach is confined to that tile's existing ground map.
const roadCells=new Map(), rampCuts=new Map();
const structureMaterial=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
// The far and the light versions keep the flat colour, the mean of the grain.
if (!lite) structureMaterial.onBeforeCompile=shader=>{
  shader.uniforms.roadPhoto={value:surfaces.asphalt};
  shader.uniforms.grassPhoto={value:surfaces.grass};
  shader.fragmentShader='uniform sampler2D roadPhoto,grassPhoto;\n'+shader.fragmentShader.replace(
    '#include <color_fragment>',`
    #include <color_fragment>
    ${deckAsphalt}
    `);
};
lightMaterial(structureMaterial,'ground');

// The carriageway from side to side as strips [left, right, colour]: asphalt
// of the ground's grey, its wheel marks and, on the roads that have them, its
// edge lines. It is as wide as the road before and after, inside the shoulders.
const GREY=ROAD*0x10101;
// The old bridge of Puente Mayorga: setts between rubble parapets, over one
// arch ringed with brick, on a hump. Looked at in Google Street View and on the
// PNOA orthophoto; heights are approximate.
const old=track=>track.stone??=routes[track.id]?.name==='Puente Romano';
function stoneBridge({a,b,track,span},detail,j) {
  const w=track.half,mid=track.start+(track.end-track.start)*.43,soffit=p=>-.7-4.4*(1-Math.sqrt(max(0,1-((p.s-mid)/6.6)**2)));
  const joint=(k,l,r)=>{ const p={}; for (const n of ['x','z','u','v','y','mix']) p[n]=a[n]+(b[n]-a[n])*k; const q={...p,x:p.x+(b.x-a.x)*.05/(b.s-a.s),z:p.z+(b.z-a.z)*.05/(b.s-a.s)}; roadBand(p,q,l,.012,r,.012,0x6b6254,FLAT) };
  for (const side of [-1,1]) {
    const r=w*side;
    if (max(a.x,b.x)>4709 && a.z+a.v*r>-5730.5) continue; // where calle Cádiz turns off
    const i=r-side*.45,foot=p=>{ const q=roadPoint(p,r); q[1]=Math.abs(p.s-mid)<6.6 && span ? q[1]+soffit(p) : min(q[1]-.4,elevation(q[0],q[2])-.6); return q };
    quad(foot(a),foot(b),roadPoint(b,r,.92),roadPoint(a,r,.92),j%2 ? 0xa8977c : 0xb0a086);
    roadBand(a,b,r,.92,i,.92,0xcabc9f,1.1);
    roadBand(a,b,i,.92,i,0,j%2 ? 0xb5a589 : 0xad9d82);
    // The ring of the arch.
    if (span && Math.abs((a.s+b.s)/2-mid)<6.6) { const q=[roadPoint(a,r+side*.03),roadPoint(b,r+side*.03),roadPoint(b,r+side*.03),roadPoint(a,r+side*.03)]; q[0][1]+=soffit(a); q[1][1]+=soffit(b); q[2][1]+=soffit(b)+.62; q[3][1]+=soffit(a)+.62; quad(...q,j%2 ? 0xa56a4c : 0x9a6046) }
    // Courses of the masonry and its upright joints.
    if (detail) for (const h of [.24,.47,.7]) for (const o of [r+side*.012,i-side*.012]) roadBand(a,b,o,h,o,h+.025,0x857760)
  }
  if (span && Math.abs(a.s-mid)<6.6) quad(roadPoint(a,-w,soffit(a)),roadPoint(b,-w,soffit(b)),roadPoint(b,w,soffit(b)),roadPoint(a,w,soffit(a)),0x82755f);
  if (detail) for (let n=Math.ceil((b.s-a.s)/.42),k=0;k<n;k++) joint(k/n,-w+.45,w-.45)
}
function carriageway(track,detail) {
  const key=detail ? 'worn' : 'plain';
  if (track[key]) return track[key];
  const w=track.half,shared=track===passages.get(deck.id);
  if (old(track)) {
    track.run=w*2-1.2; track.mid=0; track.lined=false;
    const n=Math.round(w*2/.45);
    return track[key]=Array.from({length:n},(_,i)=>[-w+2*w*i/n,-w+2*w*(i+1)/n,[0x9a8f7c,0x8d8371,0x94897a][i*7%3]])
  }
  // The N-350 has both directions on one deck, beside a cycle track.
  const run=track.run=shared ? w*2-5.45 : w*2-1.2, mid=track.mid=shared ? -1.515*(track.nodes[0].u>0 ? 1 : -1) : 0;
  track.lined=shared || routes[track.id].w>=7;
  const marks=[];
  if (detail) {
    const n=shared ? 2 : routes[track.id].oneWay ? track.lanes : max(2,track.lanes);
    for (const side of [-1,1]) marks.push([side*(w-.5),.33,0x16,.333]);
    const lane=run>=6.3 ? run*.25 : 0;
    for (const c of lane ? [-lane,lane] : [0]) for (const o of [-.79,.79]) marks.push([mid+c+o,.68,0x1c,.075],[mid+c+o,.37,0x1d,.075]);
    for (const [o,...m] of wheelMarks(run,n)) marks.push([mid+o,...m])
  }
  if (track.lined) for (const side of [-1,1]) marks.push([mid+side*(run/2-.35),.135,INK,1]);
  // More than two lanes: a double line between both directions.
  const middle=divide(track);
  if (track.lined && middle!==null) for (const side of [-1,1]) marks.push([mid+(middle/track.lanes-.5)*run+side*.14,.11,INK,1]);
  const l=track.open===-1 ? -track.inner : -w, r=track.open===1 ? track.inner : w;
  const cuts=[l,r,0];
  for (const [o,width] of marks) cuts.push(o-width/2,o+width/2);
  const edges=[...new Set(cuts.filter(v=>v>=l && v<=r))].sort((a,b)=>a-b), out=[];
  for (let i=1;i<edges.length;i++) {
    const c=(edges[i-1]+edges[i])/2;
    let grey=ROAD,color;
    for (const [o,width,k,alpha] of marks) if (Math.abs(c-o)<width/2) {
      if (alpha===1) color=k;
      else grey+=(k-grey)*alpha
    }
    color??=Math.round(grey)*0x10101;
    const last=out.at(-1);
    if (last && last[2]===color && last[1]!==0) last[1]=edges[i];
    else out.push([edges[i-1],edges[i],color])
  }
  return track[key]=out
}
// The lane line of a deck, counted along its normal, that parts both
// directions; null on one-way decks and where a broken line is enough.
function divide(track) {
  const r=routes[track.id], n=track.lanes;
  if (r.oneWay || n<3) return null;
  const fore=min(n-1,max(1,r.fore || n/2)), p=track.nodes[0], q=track.nodes.at(-1);
  // Traffic keeps right, and the lanes along the way are on its right side.
  const left=p.u*(q.z-p.z)-p.v*(q.x-p.x)>0;
  return left ? fore : n-fore
}
// Broken lines between lanes, with the ground's rhythm and phase.
function laneLines(track,a,b) {
  if (!track.lined || track===passages.get(deck.id)) return;
  const from=(routes[track.id].phase || 0)+a.s, to=from+b.s-a.s;
  const at=s=>{
    const t=(s-from)/(to-from),o={};
    for (const k of ['x','z','u','v','y','mix']) o[k]=a[k]+(b[k]-a[k])*t;
    return o
  };
  const route=routes[track.id], middle=divide(track);
  const [on,off]=route.kind==='m' && !route.link || route.highwayRef && route.oneWay && track.lanes>1 ? DASH.fast : route.highwayRef ? DASH.open : DASH.town, every=on+off;
  for (let d=floor(from/every)*every;d<to;d+=every) {
    const s=max(from,d),e=min(to,d+on);
    if (e-s<.02) continue;
    const p=at(s),q=at(e);
    for (let i=1;i<track.lanes;i++) {
      if (i===middle) continue;
      const o=track.mid+(i/track.lanes-.5)*track.run;
      roadBand(p,q,o-.078,.015,o+.078,.015,INK,FLAT)
    }
  }
}

function roadPoint(p,offset,y=0) {
  const X=p.x+p.u*offset,Z=p.z+p.v*offset;
  const h=p.mix===1 ? p.y : p.y*p.mix+elevation(X,Z)*(1-p.mix);
  return [X,h+.05+y,Z]
}
function roadBand(a,b,l,h,r,H,color,shade=1) {
  quad(roadPoint(a,l,h),roadPoint(b,l,h),roadPoint(b,r,H),roadPoint(a,r,H),color,shade)
}
function wallTop(p,r,extra=0) {
  const q=roadPoint(p,r);
  q[1]=max(q[1],elevation(q[0],q[2]))+extra;
  return q
}

for (const track of passages.values()) {
  const {half,bridge}=track;
  for (const section of track.sections) {
    const {a,b,span}=section;
    const k=key((a.x+b.x)/2,(a.z+b.z)/2);
    if (!roadCells.has(k)) roadCells.set(k,[]);
    roadCells.get(k).push(section);
    if (span) continue;
    if (bridge || a.grade && b.grade) continue;
    const path=new Path2D();
    for (const [p,r] of [[a,-half],[b,-half],[b,half],[a,half]]) {
      const [x,,z]=roadPoint(p,r);
      path.lineTo(x,z)
    }
    path.closePath();
    const pad=half+1;
    for (let i=floor((min(a.x,b.x)-pad)/120);i<=floor((max(a.x,b.x)+pad)/120);i++)
      for (let j=floor((min(a.z,b.z)-pad)/120);j<=floor((max(a.z,b.z)+pad)/120);j++) {
        const k=i*10000+j;
        if (!rampCuts.has(k)) rampCuts.set(k,new Path2D());
        rampCuts.get(k).addPath(path)
      }
  }
}

function tunnelPortals(track) {
  return [track.sections.find(s=>s.span),track.sections.findLast(s=>s.span)].map((s,i)=>{
    const p=i ? s.b : s.a;
    // Orient the plate to the actual portal plane. Place the other signs
    // along the curved approach rather than extrapolating the bore axis.
    const dir=i ? -1 : 1;
    function approach(distance,right) {
      const m=p.s-dir*distance;
      const {a,b,d,dx,dz}=track.sections.find(q=>q.a.s<=m && q.b.s>=m);
      return {x:a.x+dx*(m-a.s)-dir*dz*right,z:a.z+dz*(m-a.s)+dir*dx*right,
        y:a.y+(b.y-a.y)*(m-a.s)/d+.05,dx:dx*dir,dz:dz*dir}
    }
    return {x:p.x,z:p.z,y:p.y+.05,dx:-dir*p.v,dz:dir*p.u,half:track.half,approach}
  })
}

drawTunnelSigns(tunnelPortals(passages.get(1)));

function roadPortal(p,half,detail,sideOfMouth,bore) {
  const point=(r,y,depth=0)=>{
    const q=roadPoint(p,r,y);
    q[0]-=sideOfMouth*p.v*depth;
    q[2]+=sideOfMouth*p.u*depth;
    return q
  };
  const panel=(l,b,r,t,color)=>quad(point(l,b),point(r,b),point(r,t),point(l,t),color);
  const crown=max(6.6,max(p.h,p.left,p.right)-p.y+.42);
  if (bore) {
    // In the rock the face ends where the hillside does, not on a level line,
    // with a concrete lintel over the road.
    const w=half+.6,top=[p.left,p.h,p.right].map(h=>max(6.6,h-p.y+.42)),slope=(l,r,b,B,t,Tr,color)=>quad(point(l,b),point(r,B),point(r,Tr),point(l,t),color);
    for (const [l,r,h,H] of [[-w,0,top[0],top[1]],[0,w,top[1],top[2]]]) { slope(l,r,5.38,5.38,h-.18,H-.18,0x8f8879); slope(l,r,h-.18,H-.18,h+.04,H+.04,0xa39c8c) }
    panel(-w-.03,5.38,w+.03,6.1,0xc9c3b4)
  } else {
    panel(-half-.6,5.38,half+.6,crown-.18,0xbcb9ae);
    panel(-half-.63,crown-.18,half+.63,crown+.04,0xe3dece)
  }
  panel(-half-.6,5.2,half+.6,5.38,0x3c4748);
  for (const side of [-1,1]) {
    panel(side*half,0,side*(half+.6),5.2,0xa7a59e);
    if (!detail) continue;
    for (let j=0;j<12;j++) {
      const r=side*(half-.015), o=r+side*.31,y=j*.38+.29;
      quad(point(r,y,.04),point(o,y+.16,.04),point(o,y+.54,.04),point(r,y+.38,.04),j%2 ? 0xf6ce4b : 0x232b30)
    }
  }
}
function tunnelWalls(section,detail,j) {
  const {a,b,track,span}=section,w=track.half;
  if (a.grade && b.grade) return;
  if (span) {
    roadBand(a,b,-w,5.2,w,5.2,0x555f63);
    if (a.s===track.start) roadPortal(a,w,detail,-1,track.bore);
    if (b.s===track.end) roadPortal(b,w,detail,1,track.bore)
  }
  for (const side of [-1,1]) {
    const r=w*side;
    if (span) {
      roadBand(a,b,r,0,r,4.62,j%2 ? 0xb5b8b2 : 0xbec1bc);
      roadBand(a,b,r,4.62,r-side*.69,5.2,0x969e9d);
      if (detail) {
        roadBand(a,b,r-side*.04,1.12,r-side*.04,1.32,0x138c91);
        roadBand(a,b,r-side*.04,1.34,r-side*.04,1.397,0xf3cb59);
        roadBand(a,b,r*.64,5.14,r*.64-side*.34,5.14,0x252b30);
        if (!(j%3)) roadBand(a,b,r*.64-side*.045,5.08,r*.64-side*.286,5.08,0xfff1bc,5.4)
      }
    } else {
      // The parapet rises out of the ground where the cutting starts, and
      // both of its faces close there instead of ending as an open shell.
      const top=(p,h)=>wallTop(p,r,p.grade ? min(h,.02)-.12 : h);
      quad(roadPoint(a,r),roadPoint(b,r),top(b,.25),top(a,.25),j%2 ? 0xa2a39b : 0x989d99);
      quad(top(a,.25),top(b,.25),top(b,.82),top(a,.82),0xc4c3b9);
      // One crest height across the wall: two heights sampled .3 m apart on
      // a slope crossed each other and left the edge looking sawn.
      const back=(p,h)=>{
        const q=roadPoint(p,r+side*.32);
        q[1]=h<0 ? min(top(p,0)[1],elevation(q[0],q[2]))+h : top(p,h)[1];
        return q
      };
      quad(top(a,.82),top(b,.82),back(b,.82),back(a,.82),0xdcd9cc);
      quad(back(a,.82),back(b,.82),back(b,-.4),back(a,-.4),0x959c99)
    }
    roadBand(a,b,r,0,r-side*.36,.16,0x777e81);
    roadBand(a,b,r-side*.36,.16,r-side*.36,0,0xeee7d2);
    if (detail && j%2===0 && !a.grade && !b.grade) roadBand(a,b,r-side*.09,.5,r-side*.09,.57,0xffb538,1.35)
  }
}
// Where a cutting comes out, the slab ends in a straight edge over ground that
// folds every six metres. Sew that edge to the ground just past the cut.
function rampJoint({a,b,dx,dz,track}) {
  const p=a.grade ? a : b,out=a.grade ? -.5 : .5,w=track.half,steps=8;
  const edge=[-w,0,w].map(r=>roadPoint(p,r)[1]);
  const at=i=>{
    const r=w*(i/steps*2-1),t=i/steps*2,k=min(1,floor(t));
    const x=p.x+p.u*r,z=p.z+p.v*r,X=x+dx*out,Z=z+dz*out;
    return [[x,edge[k]+(edge[k+1]-edge[k])*(t-k),z],[X,elevation(X,Z)+.02,Z]]
  };
  for (let i=0;i<steps;i++) {
    const [q,Q]=at(i),[r,R]=at(i+1);
    quad(q,r,R,Q,GREY,FLAT)
  }
}
// Where the piers of a span stand: evenly spaced, each one moved along the deck
// until it is clear of every road that runs underneath.
function piersOf(track) {
  if (track.piers) return track.piers;
  const out=track.piers=new Set(), long=track.end-track.start, n=Math.round(long/25)-1;
  // The bridge of the southern access brings its own (puentesur.js).
  if (track.viaduct || old(track) || track===passages.get(deck.id) || n<1) return out;
  const clear=section=>{
    const {a,dx,dz}=section;
    for (const s of pavement.get(key(a.x,a.z))?.streets || []) {
      if (s.route.structure===track) continue;
      // The whole pier, from one side of the deck to the other.
      for (const r of [-track.half*.62,0,track.half*.62]) {
        const x=a.x+r*dz,z=a.z-r*dx,t=max(0,min(s.d,(x-s.x)*s.dx+(z-s.z)*s.dz));
        if (s.route.structure ? hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<s.route.structure.half+1.2 :
            hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<roadWidth(s)*.5+1.6) return false
      }
    }
    return true
  };
  for (let i=1;i<=n;i++) {
    const want=track.start+long*i/(n+1);
    let best,d=min(11,long/(n+1)*.45);
    for (const s of track.sections) {
      const e=Math.abs(s.a.s-want);
      if (s.span && e<d && s.a.s-track.start>6 && track.end-s.a.s>6 && s.a.y-s.a.h>2.4 && clear(s)) { best=s; d=e }
    }
    if (best) out.add(best.index)
  }
  return out
}
for (const track of passages.values()) if (track.bridge) for (const i of piersOf(track)) {
  const {a,dx,dz}=track.sections[i];
  solidBox(a.x,a.z,1.1,track.half*1.3,atan2(dz,dx),'wall').height=9;
  (track.columns ||= []).push({x:a.x,z:a.z,dx,dz,l:.65,w:track.half*.65,top:a.y-.7})
}

function bridgeDeck(section,detail,j) {
  const {a,b,track,span}=section,w=track.half;
  // An approach marked at grade is an ordinary road on the ground: no deck
  // edge, no embankment wall and no parapets.
  if (!span && a.grade && b.grade) return;
  if (old(track)) return stoneBridge(section,detail,j);
  roadBand(a,b,-w,-.72,w,-.72,0x5d666a);
  for (const side of [-1,1]) {
    // Two carriageways on one deck meet without an edge.
    if (track.open===side) continue;
    const r=w*side;
    roadBand(a,b,r,-.72,r,0,0xaaa79f);
    if (!span) {
      const edge=p=>wallTop(p,r,-.36);
      const base=p=>{
        const q=edge(p);
        q[1]=elevation(q[0],q[2])-.45;
        return q
      };
      quad(base(a),base(b),edge(b),edge(a),0x8c9393)
    }
    if (track.fork!=null && a.s>=track.fork-5 && a.s<track.fork+19 &&
        side===(track===portBranch ? 1 : -1)) continue;
    roadBand(a,b,r,0,r,.76,0xb3b4af);
    roadBand(a,b,r,.76,r-side*.21,.76,0xe5e4d8);
    roadBand(a,b,r-side*.21,.76,r-side*.21,.26,0xb5b5af);
    roadBand(a,b,r-side*.21,.26,r-side*.38,0,0x8f9697);
    if (detail) {
      roadBand(a,b,r-side*.07,.96,r-side*.07,1.08,0x647780);
      box(a.x+r*a.u,a.y+.79,a.z+r*a.v,.12,.34,.12,0x848f92);
      if (j%3===0) box(a.x+(r-side*.23)*a.u,a.y+.61,a.z+(r-side*.23)*a.v,.115,.14,.115,0xfeb230);
      // Edge beams under the slab.
      if (span) roadBand(a,b,r*.72,-.72,r*.72,-1.12,0x868a86)
    }
  }
  if (!span) return;
  // The abutment closes the embankment under each end of the span.
  if (track!==passages.get(deck.id)) for (const [p,ends] of [[a,a.s===track.start],[b,b.s===track.end]]) if (ends) {
    const foot=r=>{ const q=roadPoint(p,r); q[1]=min(elevation(q[0],q[2]),q[1]-1)-.8; return q };
    quad(roadPoint(p,-w-.25,-.3),roadPoint(p,w+.25,-.3),foot(w+.25),foot(-w-.25),0x9b978d)
  }
  if (piersOf(track).has(j)) {
    const yaw=atan2(section.dz,section.dx), base=min(a.h,a.left,a.right)-.8;
    for (const r of w>3.4 ? [-w*.5,w*.5] : [0]) box(a.x+r*section.dz,base,a.z-r*section.dx,1.05,a.y-base-1.4,1.15,0x918e87,yaw);
    box(a.x,a.y-1.42,a.z,1.35,.72,w*1.7,0xbcb8b0,yaw)
  }
}

// A footbridge: a thin slab between steel railings, and stairs at both ends.
function footDeck({a,b,track,span},detail,j) {
  const w=track.half,n=span || !detail ? 1 : Math.max(1,Math.round(Math.abs(b.y-a.y)/.17));
  const mix=(p,q,t)=>({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,u:p.u+(q.u-p.u)*t,v:p.v+(q.v-p.v)*t,y:p.y+(q.y-p.y)*t,mix:1});
  for (let i=0;i<n;i++) {
    const p=mix(a,b,i/n),q=mix(a,b,(i+1)/n),y=n>1 ? max(p.y,q.y) : 0;
    if (n>1) { p.y=q.y=y }
    roadBand(p,q,-w,0,w,0,span ? 0x8c6e63 : 0xb7b2a6);
    if (n>1) for (const e of [p,q]) quad(roadPoint(e,-w),roadPoint(e,w),roadPoint(e,w,-.2),roadPoint(e,-w,-.2),0x98948a)
  }
  const A=mix(a,b,0),B=mix(a,b,1);
  roadBand(A,B,-w,-.38,w,-.38,0x6e7072);
  for (const r of [-w,w]) {
    roadBand(A,B,r,-.38,r,.06,0x8d9296);
    roadBand(A,B,r,1.02,r,1.12,0x3f6f9d);
    if (detail) { roadBand(A,B,r,.55,r,.6,0x3f6f9d); box(a.x+r*a.u,a.y,a.z+r*a.v,.06,1.1,.06,0x3f6f9d) }
  }
  if (piersOf(track).has(j) || a.s===track.start || b.s===track.end) {
    const p=b.s===track.end ? b : a,base=p.h-.5;
    box(p.x,base,p.z,.5,p.y-base-.36,.5,0x8b8d8c)
  }
}

function buildStructures(cell,id,detail) {
  const parts=roadCells.get(id);
  if (!parts) return;
  for (const section of parts) {
    const {track,a,b}=section, {bridge}=track;
    const j=section.index;
    if (track.foot) { footDeck(section,detail,j); continue }
    if (!bridge && a.grade && b.grade) continue;
    // The bevelled shoulders and the driving surface share cross sections.
    for (const [l,r,color] of carriageway(track,detail && !lite)) roadBand(a,b,l,0,r,0,color,FLAT);
    laneLines(track,a,b);
    if (!bridge && a.grade!==b.grade) rampJoint(section);
    if (bridge) bridgeDeck(section,detail,j);
    else tunnelWalls(section,detail,j);
  }
  if (pos.length) cell.add(mesh(structureMaterial))
}

export { roadCells, rampCuts, structureMaterial, roadPoint, roadBand, wallTop, tunnelPortals, roadPortal, tunnelWalls, bridgeDeck, buildStructures };
