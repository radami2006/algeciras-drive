import { hub } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, key, max, min, sin } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { standHeight, insideRing, insideSolid, noObstacles, obstacleCell, overWater, resolveMove, roofOf, solids, walkTop } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';

// Geometry queries for moving on foot: what stands in front of the player,
// how high it is, and where they can stand, land or hold on. Heights are
// absolute metres. play/walking.js holds the player's state and rules.
const GRAVITY=13, JUMP=5.6, STEP=.46;
const VAULT=1.15, MANTLE=2.4, GRAB=2.5, HANG=2.02, BODY=.32;
const KERB=.17;

// ---- cars ----
// The player's car and the traffic are not in the obstacle grid: they move.
// Each is a box with its own top, the same shape as a grid obstacle.
const carBox=(car,x,z,a,w,l,y,height)=>{
  const u=cos(a), v=sin(a), p=[];
  for (const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]) p.push(x+i*w*u-j*l*v,z+i*w*v+j*l*u);
  return {type:'vehicle',car,p,x,z,a,w,l,crest:y+height}
};
function movingCars(X,Z,range=7) {
  const out=[];
  if (hypot(hub.x-X,hub.z-Z)<range+3) {
    const size=hub.police?.TYPES[hub.vehicleType];
    const y=hub.cy ?? deckHeight(hub.x,hub.z,hub.carPassage);
    out.push(carBox(hub,hub.x,hub.z,hub.angle,size?.hw ?? .95,size?.hl ?? 2.2,y,size?.h ?? 1.45))
  }
  if (!hub.flat) for (const c of hub.trafficCars || noObstacles)
    if (!c.dead && abs(c.x-X)<range && abs(c.z-Z)<range && !(c.y>.5))
      out.push(carBox(c,c.x,c.z,c.a,.95,2.2,standHeight(c.x,c.z,elevation(c.x,c.z))+(c.y||0),1.45));
  return out
}

// ---- heights ----
// Obstacles registered without a height count as 1.1 m walls. A broad one is
// a kiosk, a fountain or a whole building whose real height is unknown, so
// it cannot be climbed or stood on.
function isBlock(obj) {
  if (obj.block===undefined) {
    const p=obj.p;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,area=0,side=0;
    for (let i=0;i<p.length;i+=2) {
      const j=(i+2)%p.length;
      left=min(left,p[i]); right=max(right,p[i]);
      top=min(top,p[i+1]); bottom=max(bottom,p[i+1]);
      area+=p[i]*p[j+1]-p[j]*p[i+1];
      side=max(side,hypot(p[j]-p[i],p[j+1]-p[i+1]))
    }
    obj.block=obj.type==='wall' && obj.height===1.1 &&
      min(right-left,bottom-top,abs(area)/2/max(side,.01))>2.2
  }
  return obj.block
}
// Top of an obstacle at a point; Infinity when it cannot be climbed.
function topOf(obj,X,Z) {
  if (obj.type==='building') return roofOf(obj) ?? Infinity;
  if (obj.type==='parapet' || obj.type==='limit' || obj.type==='post' || isBlock(obj)) return Infinity;
  if (obj.crest!==undefined) return obj.crest;
  return elevation(X,Z)+obj.height
}
const inBounds=(obj,X,Z)=>X>=obj.left && X<=obj.right && Z>=obj.top && Z<=obj.bottom;
const near=(X,Z)=>solids.get(key(X,Z,obstacleCell)) || noObstacles;

// The highest surface at most reach above y, moving cars included.
function groundTop(X,Z,track,y,reach=STEP,cars=null) {
  let h=walkTop(X,Z,deckHeight(X,Z,track),y,reach);
  for (const box of cars || noObstacles)
    if (box.crest>h && box.crest<=y+reach && insideRing(X,Z,box.p)) h=box.crest;
  return h
}

// Inside a building, or inside a broad obstacle of unknown height.
function buried(X,Z,y,track=null) {
  if (track) return false;
  if (insideSolid(X,Z,y)) return true;
  for (const obj of near(X,Z)) {
    if (obj.disabled || !inBounds(obj,X,Z)) continue;
    if (obj.type==='building' ? !obj.floor && (roofOf(obj) ?? Infinity)>y+STEP && insideRing(X,Z,obj.p) :
      isBlock(obj) && y<elevation(X,Z)+7 && insideRing(X,Z,obj.p)) return true
  }
  return false
}

// ---- water ----
// Surface height where the player would swim, or null on dry ground. Mapped
// water that reaches the sea lies at sea level; ponds and rivers at theirs.
function waterAt(X,Z,track=null,y=Infinity) {
  if (track || !overWater(X,Z,true)) return null;
  let level=0;
  if (elevation(X,Z)>=.1) {
    level=elevation(X,Z);
    for (const obj of near(X,Z)) if (obj.type==='water' && inBounds(obj,X,Z) && insideRing(X,Z,obj.p)) {
      if (obj.tidal===undefined) {
        obj.tidal=false;
        for (let i=0;i<obj.p.length;i+=2) if (elevation(obj.p[i],obj.p[i+1])<.1) obj.tidal=true
      }
      if (obj.tidal) level=0
    }
  }
  // A deck, a hull or a car over the water keeps the player dry.
  return walkTop(X,Z,level,y,.05)>level+.05 ? null : level
}
const deepSea=(X,Z)=>elevation(X,Z)<.1;

// ---- moving ----
// One step of walking: slides along obstacles and cars lower than y+STEP
// are ignored. Returns where the player ends up, or null when blocked.
function stride(X,Z,y,track,cars) {
  const lift=max(STEP,y-deckHeight(X,Z,track)+STEP);
  let hit=resolveMove(X,Z,0,false,true,track,lift);
  if (!hit) return null;
  for (const box of cars) {
    if (hit.track || y>=box.crest-STEP) continue;
    const dx=hit.x-box.x, dz=hit.z-box.z, u=cos(box.a), v=sin(box.a);
    const a=dx*u+dz*v, b=dz*u-dx*v, w=box.w+BODY-abs(a), l=box.l+BODY-abs(b);
    if (w<=0 || l<=0) continue;
    const s=w<l ? (a<0 ? -w : w) : 0, t=w<l ? 0 : b<0 ? -l : l;
    const pushed=resolveMove(hit.x+s*u-t*v,hit.z+s*v+t*u,0,false,true,hit.track,lift);
    if (!pushed) return null;
    hit=pushed
  }
  return hit
}
// Whether the player fits at a point with their feet at y.
function fits(X,Z,y,track,cars) {
  if (buried(X,Z,y,track)) return null;
  const hit=stride(X,Z,y,track,cars);
  return hit && hypot(hit.x-X,hit.z-Z)<.4 && !buried(hit.x,hit.z,y,hit.track) ? hit : null
}

// The first obstacle face along (dx, dz) within reach, taller than a step.
function faceAhead(p,dx,dz,reach,cars) {
  if (p.track) return null;
  let best=null;
  const x0=p.x-dx*.1, z0=p.z-dz*.1;
  const test=(obj,ox,oz)=>{
    const q=obj.p;
    for (let i=0;i<q.length;i+=2) {
      const j=(i+2)%q.length, X=q[i]-x0-ox, Z=q[i+1]-z0-oz, u=q[j]-q[i], v=q[j+1]-q[i+1];
      const det=dx*v-dz*u;
      if (abs(det)<1e-9) continue;
      const t=(X*v-Z*u)/det-.1, s=(X*dz-Z*dx)/det;
      if (s<0 || s>1 || t< -.1 || t>reach || best && t>=best.t) continue;
      const hx=p.x+dx*max(t,0), hz=p.z+dz*max(t,0), top=topOf(obj,hx+dx*.05,hz+dz*.05);
      if (top<=p.y+STEP) continue;
      const len=hypot(u,v), sign=det>0 ? 1 : -1;
      // Unit normal of the face, pointing back at the player.
      best={t:max(t,0),obj,top,nx:-sign*v/len,nz:sign*u/len}
    }
  };
  // Three parallel rays, as wide as the shoulders.
  for (const side of [0,-.2,.2]) {
    const ox=-dz*side, oz=dx*side;
    for (const obj of near(p.x,p.z)) {
      if (obj.disabled || obj.type==='kerb' || obj.type==='water' || obj.type==='ramp' || !inBounds(obj,p.x,p.z)) continue;
      test(obj,ox,oz)
    }
    for (const box of cars) test(box,ox,oz)
  }
  return best
}

// A place to stand on top of a face, a little in from its edge.
function standOn(p,face,cars) {
  for (const depth of [.5,.35,.22]) {
    const X=p.x-face.nx*(face.gap+depth), Z=p.z-face.nz*(face.gap+depth);
    if (abs(groundTop(X,Z,null,face.top,.06,cars)-face.top)<.08 && fits(X,Z,face.top,null,cars)) return {x:X,z:Z,y:face.top}
  }
  return null
}
// The ground on the far side of something thin enough to go over.
function beyond(p,dx,dz,face,cars) {
  for (let d=face.t+.4;d<face.t+2.7;d+=.15) {
    const X=p.x+dx*d, Z=p.z+dz*d;
    const ground=groundTop(X,Z,null,face.top-.3,0,cars);
    if (insideRing(X,Z,face.obj.p) || ground>p.y+.7) continue;
    const y=max(ground,min(p.y,face.top-.4));
    const hit=fits(X,Z,y,null,cars);
    if (hit && !insideRing(hit.x,hit.z,face.obj.p)) return {x:hit.x,z:hit.z,y,ground}
  }
  return null
}

// What the player can do with the obstacle ahead: vault it, climb onto (or
// over) it, or hang from its edge. Null when there is nothing in reach.
function climbAhead(p,dx,dz,{reach=.95,airborne=false}={}) {
  const cars=movingCars(p.x,p.z), face=faceAhead(p,dx,dz,reach,cars);
  if (!face || face.top===Infinity || dx*-face.nx+dz*-face.nz<.35) return null;
  face.gap=face.t*(dx*-face.nx+dz*-face.nz);
  const rise=face.top-p.y;
  if (rise>(airborne ? GRAB : MANTLE)) return null;
  if (!airborne && rise<=VAULT) {
    const over=beyond(p,dx,dz,face,cars);
    if (over) return {act:'vault',to:over,rise,face}
  }
  const top=standOn(p,face,cars);
  if (top) return {act:airborne && rise>1.35 ? 'hang' : 'climb',to:top,rise,face};
  const over=beyond(p,-face.nx,-face.nz,{...face,t:face.gap},cars);
  return over ? {act:rise<=VAULT ? 'vault' : 'climb',to:over,rise,face,over:true} : null
}

export { GRAVITY, JUMP, STEP, VAULT, MANTLE, GRAB, HANG, BODY, KERB, PI, movingCars, topOf, groundTop, buried, waterAt, deepSea, stride, fits, faceAhead, standOn, climbAhead };
