import { hub, register } from './hub.js';
import { elevation, slope } from './terrain.js';
import { abs, cos, floor, hypot, key, max, min, nearest, routes, sin } from './network.js';
import { cameraClearance, localObstacle } from './roam.js';
import { transport } from '../data/transport.js';
import { SAME_RAMP, centredViaduct, clearWalls, sideStreets, spanInfo } from '../roads/repairs.js';
register({ get passages() { return passages }, get passageIndex() { return passageIndex }, get carPassage() { return carPassage }, set carPassage(v) { carPassage = v }, get makePassage() { return makePassage }, set makePassage(v) { makePassage = v }, get portBranch() { return portBranch }, get southDeck() { return southDeck }, get forkNode() { return forkNode }, get projectRoad() { return projectRoad }, set projectRoad(v) { projectRoad = v }, get lowDeck() { return lowDeck }, get nearStructure() { return nearStructure }, set nearStructure(v) { nearStructure = v }, get deckHeight() { return deckHeight }, set deckHeight(v) { deckHeight = v }, get roadSlope() { return roadSlope }, set roadSlope(v) { roadSlope = v }, get roadMove() { return roadMove }, set roadMove(v) { roadMove = v }, get roadName() { return roadName }, set roadName(v) { roadName = v }, get roadFloor() { return roadFloor }, get trackClearance() { return trackClearance }, set trackClearance(v) { trackClearance = v } });

// A road deck has its own metre profile. The IGN surface continues above
// a tunnel and below a viaduct. All modes share these alignments.
const passages=new Map(), passageIndex=new Map();
let carPassage=null;
for (const [ref,ids] of Object.entries(transport.refs))
  for (const id of ids) routes[id].highwayRef=ref;

// The La Menacha lane also passes under the A-7 slip road (OSM way 252, a
// bridge), 26 m beyond the mapped tunnel: carry the cover on past it.
// Calle Sagrado Corazón meets the next street five metres from the mapped
// portal, so its cover ends at the edges of the motorway above.
const COVER={1757:[0,28],2517:[-3,-4]};

// Under the bridge of repairs.js the street stays level with the lane at the
// portal; the depth taken from the slope beside it would be a metre more.
const FLOOR={2517:14.85};

function makePassage(entry) {
  const [ids,name,bridge,half,lanes,start,end,xy,level]=entry;
  const id=ids[0], nodes=[];
  const track={id,name,bridge,half,lanes,nodes,sections:[]};
  for (const k of ids) if (routes[k]) routes[k].structure=track;
  for (let i=0;i<xy.length;i+=2) {
    const x=xy[i],z=xy[i+1];
    if (!i) nodes.push({x,z,s:0});
    else {
      const prev=nodes.at(-1),d=hypot(x-prev.x,z-prev.z),n=Math.ceil(d/(name==='Puente Romano' ? 1.4 : 3.6));
      for (let j=1;j<=n;j++) {
        const t=j/n;
        nodes.push({x:prev.x+(x-prev.x)*t,z:prev.z+(z-prev.z)*t,s:prev.s+d*t})
      }
    }
    if (i===2*start) track.start=nodes.at(-1).s;
    if (i===2*end) track.end=nodes.at(-1).s
  }
  track.length=nodes.at(-1).s;
  if (COVER[id]) {
    const [before,after]=COVER[id];
    track.start=nodes.find(p=>p.s>=track.start-before).s;
    track.end=nodes.find(p=>p.s>=track.end+after).s
  }
  for (let i=0;i<nodes.length-1;i++) {
    const a=nodes[i],b=nodes[i+1],d=b.s-a.s;
    const section={track,a,b,d,index:i,dx:(b.x-a.x)/d,dz:(b.z-a.z)/d,
      span:a.s>=track.start && b.s<=track.end};
    track.sections.push(section);
    const pad=half+12;
    for (let u=floor((a.x-pad)/24);u<=floor((a.x+pad)/24);u++)
      for (let v=floor((a.z-pad)/24);v<=floor((a.z+pad)/24);v++) {
        const k=u*10000+v;
        if (!passageIndex.has(k)) passageIndex.set(k,[]);
        passageIndex.get(k).push(section)
      }
  }
  // Use the most restrictive terrain height across each full cross-section.
  // The envelope passes below smooth out the six-metre grid between portals.
  const sign=bridge ? 1 : -1;
  for (let i=0;i<nodes.length;i++) {
    const p=nodes[i],a=track.sections[max(0,i-1)],b=track.sections[min(i,nodes.length-2)];
    const divisor=1+a.dx*b.dx+a.dz*b.dz;
    p.u=(a.dz+b.dz)/divisor;
    p.v=-(a.dx+b.dx)/divisor;
    p.h=elevation(p.x,p.z);
    const ground=r=>elevation(p.x+r*p.u,p.z+r*p.v);
    p.left=ground(-half);
    p.right=ground(half);
    p.y=max(sign*p.h,sign*p.left,sign*p.right,sign*ground(half*.5),sign*ground(-half*.5))+
      (bridge ? 6.05 : 6.1);
    p.mix=1
  }
  const first=nodes.findIndex(p=>p.s===track.start),last=nodes.findIndex(p=>p.s===track.end);
  for (let i=first+1;i<=last;i++)
    nodes[i].y=max(nodes[i].y,nodes[i-1].y-(nodes[i].s-nodes[i-1].s)*.066);
  for (let i=last-1;i>=first;i--)
    nodes[i].y=max(nodes[i].y,nodes[i+1].y-(nodes[i+1].s-nodes[i].s)*.066);
  for (const p of nodes) p.y=max(p.y*sign,FLOOR[id] ?? -Infinity);
  // A bridge between two embankments, level with the road at both ends and
  // half a metre higher in between.
  track.level=level==='level';
  if (track.bore=!!level?.bore) boreThrough(nodes,first,last,track,level.floor);
  else if (level?.lift) {
    // A deck settled by crossings.js, together with the ground at both ends.
    track.under=level.under;
    track.open=level.open;
    track.inner=level.inner;
    track.foot=level.foot;
    for (const p of nodes) {
      const edge=min(p.s,track.length-p.s);
      p.y=p.s>=track.start && p.s<=track.end ? level.lift(p.s) : max(p.h,level.lift(p.s));
      p.mix=min(1,edge/3)
    }
  }
  else if (level) for (const p of nodes) {
    const edge=min(p.s,track.length-p.s),t=min(1,edge/16);
    p.y=max(p.h,nodes[0].h+(nodes.at(-1).h-nodes[0].h)*p.s/track.length+.5*t*t*(3-2*t));
    p.mix=min(1,edge/3)
  }
  else if (bridge) for (const p of nodes) {
    if (p.s>=track.start && p.s<=track.end) continue;
    const before=p.s<track.start,outer=before ? nodes[0] : nodes.at(-1);
    const inner=nodes[before ? first : last];
    const t=(p.s-outer.s)/(inner.s-outer.s);
    // Ease the grade at the point where wheels leave the terrain.
    const f=t*t*(3-2*t);
    p.y=max(outer.h+(inner.y-outer.h)*(.56*t+.44*f),p.h);
    p.mix=min(1,t*4)
  }
  else for (const side of [-1,1]) cutRamp(entry,nodes,side<0 ? first : last,side);
  // The cuttings and embankments also bound surface traffic in 2D. Where the
  // ramp is still within a metre of the street it stays open, so junctions
  // and roundabouts at the foot of a ramp keep all their lanes.
  for (const {a,b,span} of track.sections)
    if (!span && (bridge ? max(a.y-a.h,b.y-b.h)>1 : min(a.h-a.y,b.h-b.y)>.8))
    for (const r of [-half,half]) {
      if (track.open && track.open*r>0) continue;
      // Calle Cádiz turns off right at the foot of the old bridge.
      if (name==='Puente Romano' && max(a.x,b.x)>4709 && a.z+a.v*r>-5730.5) continue;
      // The parapet stands 1.1 m above the raised ramp (a cutting's is 1.1 m
      // above the street), so a car in the air flies over it.
      const wall=localObstacle([a.x+a.u*r,a.z+a.v*r,b.x+b.u*r,b.z+b.v*r],'parapet');
      (track.walls ||= []).push(wall);
      if (bridge) wall.top=max(a.y,b.y)+1.1;
      else wall.height=1.1
    }
  passages.set(id,track)
}
for (const entry of transport.spans) makePassage(entry[0][0]===1620 ? centredViaduct(entry) : entry);
for (const [id,track] of Object.entries(SAME_RAMP)) routes[id].structure=passages.get(track);
// The second pass settles streets that turn along with the wall.
globalThis.roadRepairs.moved=[...clearWalls(passages),...clearWalls(passages)];

// A tunnel driven straight through a hill, from the street at one end to the
// street at the other, or level at a given depth with a ramp at both ends.
function boreThrough(nodes,first,last,track,floor) {
  const h0=nodes[0].h,h1=nodes.at(-1).h,s0=track.start,s1=track.end,L=track.length,ease=t=>t*t*(3-2*t);
  nodes.forEach((p,i)=>{
    p.mix=1;
    const out=max(s0-p.s,p.s-s1,0),reach=p.s<s0 ? s0 : L-s1;
    p.y=floor===undefined ? h0+(h1-h0)*p.s/L : floor+((p.s<s0 ? h0 : h1)-floor)*ease(min(1,out/(reach*.94)));
    if (i<first || i>last) p.y=min(p.y,p.h)
  });
  // Up to where the cutting begins the road is an ordinary street.
  for (const [from,to,step] of [[0,first,1],[nodes.length-1,last,-1]])
    for (let i=from;i!==to && nodes[i].h-nodes[i].y<.3;i+=step) { nodes[i].y=nodes[i].h; nodes[i].mix=0; nodes[i].grade=true }
}

// An open cutting climbs from the portal at one gradient and ends where it
// meets the street. Beyond that the road runs on the ground, with no walls,
// so streets that join it there stay open. Choose the gentlest gradient that
// comes out before the first of those streets.
function cutRamp(entry,nodes,from,side) {
  const portal=nodes[from],out=[];
  for (let i=from+side;i>=0 && i<nodes.length;i+=side) out.push(nodes[i]);
  if (!out.length) return;
  const info=spanInfo(entry),edge=nodes[side<0 ? 0 : nodes.length-1].s;
  let reach=abs(out.at(-1).s-portal.s);
  for (const q of sideStreets(info,min(portal.s,edge),max(portal.s,edge))) {
    const d=(q.s-portal.s)*side;
    if (d>8) reach=min(reach,d-4.5)
  }
  const meet=g=>out.findIndex(p=>portal.y+g*abs(p.s-portal.s)>=p.h-.3 && abs(p.s-portal.s)<=reach+.1);
  let g=.05,end=meet(g);
  while (end<0 && g<.26) end=meet(g+=.01);
  if (end<0) end=out.length-1;
  out.forEach((p,i)=>{
    if (i>=end) { p.y=p.h; p.mix=0; p.grade=true; return }
    p.y=min(p.h,portal.y+g*abs(p.s-portal.s));
    p.mix=1
  });
  // Round both ends of the gradient over three nodes.
  const y=out.slice(0,end+1).map(p=>p.y);
  for (let i=0;i<end;i++) out[i].y=min(out[i].h,(y[i-1] ?? portal.y)*.25+y[i]*.5+y[i+1]*.25)
}

// The Puerto Sur off-ramp and the northbound A-7 share the fork elevation.
const portBranch=passages.get(4281),southDeck=passages.get(4760);
const forkNode=southDeck.nodes.find(n=>n.x===portBranch.nodes[0].x && n.z===portBranch.nodes[0].z);
if (forkNode) {
  // Continue the main grade through the shared pavement, then ease down
  // onto the independent port ramp once the two carriageways separate.
  const grade=southDeck.sections.find(q=>q.a===forkNode);
  for (const p of portBranch.nodes) {
    if (p.s>120) break;
    const along=(p.x-forkNode.x)*grade.dx+(p.z-forkNode.z)*grade.dz;
    const h=forkNode.y+along*(grade.b.y-forkNode.y)/grade.d;
    p.y=max(p.y,p.y+(h-p.y)*min(1,(120-p.s)/91))
  }
  portBranch.fork=0;
  southDeck.fork=forkNode.s
}

function projectRoad(X,Z,track=null,margin=0) {
  const nearby=passageIndex.get(key(X,Z,24));
  if (!nearby) return;
  let best,dist2=Infinity,t;
  for (const part of nearby) {
    if (track && part.track!==track) continue;
    const dx=X-part.a.x,dz=Z-part.a.z;
    const along=max(0,min(part.d,dx*part.dx+dz*part.dz));
    const d2=(dx-along*part.dx)**2+(dz-along*part.dz)**2;
    if (d2>=dist2 || d2>(part.track.half+margin)**2) continue;
    t=along; best=part; dist2=d2
  }
  if (!best) return;
  const {a,b,d,dx,dz}=best,blend=t/d;
  return {part:best,track:best.track,dist2,s:a.s+t,offset:(X-a.x)*dz-(Z-a.z)*dx,
    y:a.y+(b.y-a.y)*blend,mix:a.mix+(b.mix-a.mix)*blend}
}
function nearStructure(X,Z,margin=0) {
  return !!projectRoad(X,Z,null,margin)
}

// Metres to the side of a carriageway of a bridge or tunnel that runs close to
// the terrain here, where plants and posts of the ground would come through it.
function lowDeck(X,Z,margin=0) {
  const hit=projectRoad(X,Z,null,margin);
  if (!hit || hit.track.foot || !hit.track.bridge && hit.part.span) return Infinity;
  if (hit.track.bridge && hit.y*hit.mix+elevation(X,Z)*(1-hit.mix)-elevation(X,Z)>4) return Infinity;
  return Math.sqrt(hit.dist2)-hit.track.half+.6
}

// The terrain, or a quay apron laid over it.
const ground=(X,Z)=>max(elevation(X,Z),hub.fillTop?.(X,Z) ?? -Infinity);
function deckHeight(X,Z,track) {
  if (!track) return ground(X,Z);
  const hit=projectRoad(X,Z,track,7);
  if (!hit) return elevation(X,Z);
  if ((hit.s===0 && track.fork!==0) || hit.s===track.length) return elevation(X,Z);
  // The bank rises steeply where a cutting begins: do not climb it.
  let base=hit.mix<1 ? elevation(X,Z) : 0;
  if (hit.mix<1 && !track.bridge) base=min(base,hit.y+.3);
  return hit.y*hit.mix+base*(1-hit.mix)+.05
}

function roadSlope(X,Z,yaw,r,track) {
  const u=sin(yaw)*r,v=-cos(yaw)*r;
  if (!track) return (ground(X+u,Z+v)-ground(X-u,Z-v))/(2*r);
  return (deckHeight(X+u,Z+v,track)-deckHeight(X-u,Z-v,track))/(2*r)
}

// Choose a level at open ramp ends, then stay on it through crossings.
// In particular, crossing the tunnel on the surface must never switch decks.
function roadMove(X,Z,a,placing,walking,current) {
  let q=projectRoad(X,Z,current,current ? 3 : 0);
  if (!q) return;
  if (current?.fork!=null && abs(q.s-current.fork)<36) {
    const other=current===southDeck ? portBranch : southDeck;
    const branch=projectRoad(X,Z,other,1);
    if (branch && (branch.dist2+1e-6<q.dist2 || current===portBranch && q.s===0)
        && abs(branch.y-q.y)<1.6) q=branch
  }
  const {track,s,part}=q;
  // Cars pass by the stairs of a footbridge.
  if (track.foot && !walking) return;
  if (s<=0 || s>=track.length) return;
  // Where an approach runs at street level it is an ordinary street.
  const level=part.a.grade || part.b.grade;
  if (part.a.grade && part.b.grade) return;
  if (!current && part.span && (!placing || !track.bridge)) return;
  if (!current && !placing && !level && min(s,track.length-s)>2.2) return;
  // Crossing a ramp mouth sideways (e.g. circling a roundabout) stays on the
  // street; only a car heading within 60° of the ramp drives onto it.
  if (!current && !placing && !walking && abs(part.dx*sin(a)-part.dz*cos(a))<.5) return;
  const reach=walking ? .32 : 1.02+1.14*abs(part.dz*sin(a)+part.dx*cos(a));
  const room=track.half-reach-.22;
  let contact=false;
  // From the street, only a car already inside the ramp's lanes joins it.
  if (!current && !placing && !walking && abs(q.offset)>room) return;
  if (abs(q.offset)>room) {
    if (placing) {
      // Beside the lanes of a deck there is still the street underneath it.
      const ground=elevation(X,Z);
      return (track.bridge ? q.y-ground>4.4 || q.y-ground<.7 : ground-q.y<.7) ? undefined : null
    }
    const correction=q.offset-max(-room,min(room,q.offset));
    X-=part.dz*correction;
    Z+=part.dx*correction;
    contact=true
  }
  return {x:X,z:Z,track,contact}
}

// Height of the road under something that drives by itself (o: x, z). It takes
// a bridge or a tunnel by its ends and keeps to that level until it leaves.
function roadFloor(o) {
  let q=o.deck && projectRoad(o.x,o.z,o.deck,1);
  if (!q) {
    q=projectRoad(o.x,o.z);
    if (q && (min(q.s,q.track.length-q.s)>7 || q.part.span)) q=null;
    o.deck=q ? q.track : null
  }
  return o.deck ? deckHeight(o.x,o.z,o.deck) : ground(o.x,o.z)
}

function roadName(X,Z,track) {
  if (!track) return nearest(X,Z);
  return {x:X,z:Z,dist:0,s:{w:track.half*2,name:track.name}}
}
function trackClearance(X,Z,yaw,distance,track,y) {
  if (!track || track.bridge) return cameraClearance(X,Z,yaw,distance,y);
  const u=-sin(yaw),v=cos(yaw);
  for (let d=.4;d<=distance;d+=.3) {
    const hit=projectRoad(X+d*u,Z+d*v,track,1);
    if (!hit || abs(hit.offset)>track.half-.54) return max(.55,d-.38)
  }
  return distance
}

export { passages, passageIndex, carPassage, makePassage, portBranch, southDeck, forkNode, projectRoad, nearStructure, deckHeight, roadSlope, roadMove, roadFloor, roadName, trackClearance };
