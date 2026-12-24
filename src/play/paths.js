import { hub, register } from '../core/hub.js';
import { $, PI, abs, areas, bayCoast, floor, index, max, min, nearest, roads, sea, sin } from '../core/network.js';
import { BAY } from '../data/bay.js';
import { perimeter } from '../data/boundary.js';
import { obstacleCell, solids } from '../core/roam.js';
import { carPassage, passages } from '../core/roadworks.js';
register({ get streetPath() { return streetPath }, set streetPath(v) { streetPath = v }, get seaPath() { return seaPath }, get outlinePath() { return outlinePath }, get landPaths() { return landPaths }, get localRoutes() { return localRoutes }, set localRoutes(v) { localRoutes = v }, get routePath() { return routePath }, set routePath(v) { routePath = v } });

// Paths shared by the atlas and the local radar.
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

export { coastPath, ownAreas, streetPath, seaPath, outlinePath, landPaths, localRoutes, routePath };
