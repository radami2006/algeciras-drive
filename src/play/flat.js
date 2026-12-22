import { hub, register } from '../core/hub.js';
import { $, PI, abs, areas, bayCoast, floor, index, max, min, nearest, roads, sea, sin } from '../core/network.js';
import { BAY } from '../data/bay.js';
import { perimeter } from '../data/boundary.js';
import { obstacleCell, solids } from '../core/roam.js';
import { carPassage, passages } from '../core/roadworks.js';
register({ get streetPath() { return streetPath }, set streetPath(v) { streetPath = v }, get seaPath() { return seaPath }, get outlinePath() { return outlinePath }, get landPaths() { return landPaths }, get localRoutes() { return localRoutes }, set localRoutes(v) { localRoutes = v }, get routePath() { return routePath }, set routePath(v) { routePath = v }, get flatZoom() { return flatZoom }, set flatZoom(v) { flatZoom = v }, get flatTile() { return flatTile }, set flatTile(v) { flatTile = v }, get drawDistrict() { return drawDistrict }, set drawDistrict(v) { drawDistrict = v }, get drawFlat() { return drawFlat }, set drawFlat(v) { drawFlat = v } });

// Paths shared by the atlas, the local radar and the Canvas 2D renderer.
// The latter needs neither Three.js nor any of the photographic assets.
function streetPath(p) {
  const path=new Path2D();
  for (let i=0; i<p.length; i+=2) path.lineTo(p[i],p[i+1]);
  return path
}
const seaPath=streetPath(sea), outlinePath=streetPath(perimeter);
// The land beyond Algeciras, drawn over the sea of the old outline.
const coastPath=new Path2D();
for (const ring of bayCoast) { const p=streetPath(ring); p.closePath(); coastPath.addPath(p) }
const landPaths=areas.map(([kind,p])=>[kind,streetPath(p)]);
const ownAreas=areas.length-BAY[2].length;

function localRoutes(x,z,radius) {
  const near=new Set();
  for (let i=floor((x-radius)/48)-1; i<=floor((x+radius)/48)+1; i++)
    for (let j=floor((z-radius)/48)-1; j<=floor((z+radius)/48)+1; j++) {
      const list=index.get(i*10000+j);
      if (list) for (const s of list) near.add(s.route)
    }
  return near
}
function routePath(route) {
  return route.path || (route.path=streetPath(roads[route.id][2]))
}

let flatZoom=0, flatTile=null;
function drawDistrict(X,Z,scale) {
  // Rasterize the static neighbourhood once. Scrolling and turning only
  // require one blit plus the player sprites until we leave its inner area.
  const tile=flatTile?.canvas || document.createElement('canvas');
  const size=tile.width=tile.height=1536, r=size/(2*scale);
  const c=tile.getContext('2d',{alpha:false});
  c.fillStyle='#b9b69a';
  c.fillRect(0,0,size,size);
  c.setTransform(scale,0,0,scale,size/2-X*scale,size/2-Z*scale);
  for (const [kind,path] of landPaths) {
    c.fillStyle=kind==='beach' ? '#ebd6a5' : kind==='water' ? '#388ba0' :
      kind==='garden' || kind==='park' ? '#7ea473' : '#93aa76';
    c.fill(path)
  }
  c.fillStyle='#388ba0';
  c.fill(seaPath);
  c.save();
  c.clip(seaPath);
  for (const [width,color] of [[11,'#459ba9'],[4,'#67b7b7'],[.7,'#cae5d7']]) {
    c.strokeStyle=color;
    c.lineWidth=width;
    c.stroke(seaPath)
  }
  // Short, world-aligned highlights stay fixed as the tile scrolls.
  c.fillStyle='#b8e3d555';
  for (let i=floor((X-r)/8);i<=(X+r)/8;i++) for (let j=floor((Z-r)/5);j<=(Z+r)/5;j++) {
    const wave=sin(i*711+j*197);
    c.fillRect(i*8+wave*3,j*5+wave,.9+.6*wave,.09)
  }
  c.restore();
  c.fillStyle='#b9b69a';
  c.fill(coastPath);
  for (const [kind,path] of landPaths.slice(ownAreas)) {
    c.fillStyle=kind==='beach' ? '#ebd6a5' : kind==='water' ? '#388ba0' : kind==='apron' ? '#6b7276' : '#93aa76';
    c.fill(path)
  }
  const ways=localRoutes(X,Z,r);
  c.lineCap=c.lineJoin='round';
  for (const [pad,color] of [[3.5,'#ded0ae'],[.56,'#ede3ce'],[0,'#556169']]) {
    c.strokeStyle=color;
    for (const road of ways) {
      c.lineWidth=(road.w===10 ? 7.5 : road.w)+pad;
      c.stroke(routePath(road))
    }
  }
  c.strokeStyle='#f6e8bd';
  c.lineWidth=.16;
  c.setLineDash([2.6,3]);
  for (const road of ways) if (road.w>=6.5) c.stroke(routePath(road));
  c.setLineDash([]);
  // Sparse street trees are painted only when a new district is cached.
  for (const road of ways) if (road.w>=8) for (const s of road.parts) {
    if (min(s.x,s.X)>X+r+10 || max(s.x,s.X)<X-r-10 ||
        min(s.z,s.Z)>Z+r+10 || max(s.z,s.Z)<Z-r-10) continue;
    const dx=(s.X-s.x)/s.d,dz=(s.Z-s.z)/s.d;
    for (let d=7;d<s.d-3;d+=13) for (const side of [-1,1]) {
      const verge=side*(road.w*.5+1.4);
      const u=s.x+dx*d-dz*verge,v=s.z+dz*d+dx*verge;
      const nearby=nearest(u,v);
      if (!nearby || nearby.dist<nearby.s.w*.5+.8) continue;
      const radius=1.12+.32*sin(u+v);
      for (const [offset,factor,color] of [[.64,1.12,'#29352760'],[0,1,'#426749'],[-.16,.83,'#638744'],[-.34,.46,'#91ab58']]) {
        c.fillStyle=color;
        c.beginPath();
        c.arc(u+offset,v+offset,radius*factor,0,2*PI);
        c.fill()
      }
    }
  }
  const blocks=new Set();
  for (let i=floor((X-r)/obstacleCell); i<=floor((X+r)/obstacleCell); i++)
    for (let j=floor((Z-r)/obstacleCell); j<=floor((Z+r)/obstacleCell); j++) {
      const bucket=solids.get(i*10000+j);
      if (bucket) for (const obj of bucket)
        if (obj.type!=='water' && obj.type!=='limit') blocks.add(obj)
    }
  const roofs=['#e5c4a4','#d99778','#e6dbc4','#c88467','#f3e8cf'];
  for (const block of blocks) {
    const obj=streetPath(block.p);
    if (block.p.length===4) {
      c.lineWidth=.42;
      c.strokeStyle='#c2cacc';
      c.stroke(obj);
      continue
    }
    obj.closePath();
    c.save();
    c.translate(.68,1.05);
    c.fillStyle='#18252a55';
    c.fill(obj);
    c.restore();
    c.lineWidth=.26;
    c.strokeStyle='#78685c';
    c.fillStyle=block.type==='vehicle' ? '#7394a1' : roofs[floor(abs(block.left*13))%roofs.length];
    c.fill(obj);
    if (block.type==='building') {
      c.save();
      c.clip(obj);
      c.lineWidth=.98;
      c.strokeStyle='#fff4d78c';
      c.stroke(obj);
      c.fillStyle='#4a383350';
      c.fillRect(block.left+5,block.top+5,2.4,1.7);
      c.fillStyle='#faedd2';
      c.fillRect(block.left+4.8,block.top+4.7,2.3,1.6);
      c.restore()
    }
    c.stroke(obj)
  }
  // Show the current level over any intersecting streets or buildings.
  const active=hub.walker ? hub.walker.track : carPassage;
  for (const track of passages.values()) {
    if (track!==active && (!track.bridge || active)) continue;
    if (!track.nodes.some(p=>abs(p.x-X)<r+10 && abs(p.z-Z)<r+10)) continue;
    c.lineCap='butt';
    const path=track.path ||= streetPath(track.nodes.flatMap(p=>[p.x,p.z]));
    for (const [w,color] of [[.5,'#18252a99'],[0,'#e1dccc'],[-.78,track.bridge ? '#53636c' : '#303e4b']]) {
      c.lineWidth=track.half*2+w;
      c.strokeStyle=color;
      c.stroke(path)
    }
    if (track.lanes>1) {
      c.lineWidth=.16;
      c.strokeStyle='#f6e8bd';
      if (track.bridge) c.setLineDash([3,3]);
      c.stroke(path);
      c.setLineDash([])
    }
  }
  flatTile={canvas:tile,X,Z,scale,r,active}
}

function drawFlat() {
  const canvas=$('flat'), w=canvas.width, h=canvas.height;
  const c=canvas.getContext('2d',{alpha:false});
  const X=hub.walker?.x ?? hub.x, Z=hub.walker?.z ?? hub.z, yaw=hub.walker?.yaw ?? hub.camAngle;
  const scale=max(w,h)/(hub.walker ? [52,94,160] : [105,170,65])[flatZoom];
  if (!flatTile || flatTile.scale!==scale || flatTile.active!==(hub.walker ? hub.walker.track : carPassage) ||
    max(abs(X-flatTile.X),abs(Z-flatTile.Z))>flatTile.r*.19) drawDistrict(X,Z,scale);
  c.setTransform(1,0,0,1,0,0);
  c.translate(w*.5,h*.56);
  c.rotate(-yaw);
  c.scale(scale,scale);
  c.translate(-X,-Z);
  const {canvas:tile,r}=flatTile;
  c.drawImage(tile,flatTile.X-r,flatTile.Z-r,r*2,r*2);
  c.save();
  c.translate(hub.x,hub.z);
  c.rotate(hub.angle);
  function panel(x,z,w,h,color,r=0) {
    c.fillStyle=color;
    c.beginPath();
    if (r && c.roundRect) c.roundRect(x,z,w,h,r);
    else c.rect(x,z,w,h);
    c.fill()
  }
  panel(-.94,-2.16,2.2,4.7,'#16242e80',.56);
  panel(-1.04,-2.26,2.08,4.52,'#172a32',.49);
  panel(-.94,-2.18,1.88,4.36,'#ffb71c',.41);
  panel(-.85,-1.23,1.7,2.87,'#173342',.36);
  panel(-.72,-1.15,1.44,.55,'#497584',.16);
  panel(-.69,-.47,1.38,1.25,'#ffc442',.18);
  for (const s of [-1,1]) {
    panel(.61*s-.21,-2.08,.42,.19,'#fffbdf',.08);
    panel(.6*s-.28,1.9,.56,.18,hub.braking ? '#ff272b' : '#a93231',.06);
    panel(1.05*s-.12,-.88,.24,.18,'#ffba26',.08)
  }
  panel(-.78,1.65,1.56,.105,'#40352d');
  c.restore();
  if (hub.walker) {
    c.translate(X,Z);
    c.rotate(yaw);
    c.fillStyle='#142d39';
    c.beginPath();
    c.ellipse(0,0,.39,.27,0,0,2*PI);
    c.fill();
    c.fillStyle='#f6c093';
    c.beginPath();
    c.arc(0,-.05,.17,0,2*PI);
    c.fill();
    c.fillStyle='#5cfed4';
    c.beginPath();
    c.moveTo(0,-.88); c.lineTo(.22,-.48); c.lineTo(-.22,-.48);
    c.fill()
  }
}

export { coastPath, ownAreas, streetPath, seaPath, outlinePath, landPaths, localRoutes, routePath, flatZoom, flatTile, drawDistrict, drawFlat };
