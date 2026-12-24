import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { abs, floor, hypot, index, junctions, key, max, min, routes, segments, sin } from '../core/network.js';
import { insideRing } from '../core/roam.js';
import { add, cover, pavement, quad } from './world.js';
import { crossingNear, roadWear } from './streets.js';
import { landAt } from './landcover.js';
import { markAvenueBays } from './waterfront.js';
import { urbanData } from '../data/urban.js';
import { low, lite } from '../core/graphics.js';
import { COBBLES } from '../roads/cobbles.js';
import { layCarParks, paintLots } from '../roads/carpark.js';
import { paintCorners, paintLines, placeLines, solveJunctions } from '../roads/junctions.js';
register({ get laneInk() { return laneInk }, get roadWidth() { return roadWidth }, set roadWidth(v) { roadWidth = v }, get roadEnd() { return roadEnd }, set roadEnd(v) { roadEnd = v }, get nextPart() { return nextPart }, set nextPart(v) { nextPart = v }, get miter() { return miter }, set miter(v) { miter = v }, get prepareWays() { return prepareWays }, set prepareWays(v) { prepareWays = v }, get cutRoad() { return cutRoad }, set cutRoad(v) { cutRoad = v }, get nearbyStreets() { return nearbyStreets }, set nearbyStreets(v) { nearbyStreets = v }, get offsetLine() { return offsetLine }, set offsetLine(v) { offsetLine = v }, get visibleParts() { return visibleParts }, set visibleParts(v) { visibleParts = v }, get stripe() { return stripe }, set stripe(v) { stripe = v }, get parkingSide() { return parkingSide }, set parkingSide(v) { parkingSide = v }, get curb() { return curb }, set curb(v) { curb = v }, get placeMarkings() { return placeMarkings }, set placeMarkings(v) { placeMarkings = v }, get paintStreets() { return paintStreets }, set paintStreets(v) { paintStreets = v } });

layCarParks();

// A dash starts at a distance along a whole OSM way. The same geometry is
// clipped into ground tiles, so bends, cell boundaries and LODs agree.
const laneInk = '#e3e1d8';
function roadWidth(s) {
  const route=s.route || s;
  if (route.highwayRef && !route.ring) {
    if (route.structure) return route.structure.half*2;
    if (route.oneWay) return route.lanes===1 ? 4.85 : route.lanes*3.47+1.36;
    return max(7.5,route.lanes*3.45+1)
  }
  return s.w === 10 ? 7.5 : s.w
}

function roadEnd(s, end) {
  return junctions.get(end ? s.X + ',' + s.Z : s.x + ',' + s.z)
}

function nextPart(s, end) {
  const junction = roadEnd(s, end);
  let best = .34, next;
  for (const n of junction.links) {
    if (n === s || s.route.ring !== n.route.ring || n.w !== s.w) continue;
    if (end ? n.x !== s.X || n.z !== s.Z : n.X !== s.x || n.Z !== s.z) continue;
    const alignment = n.dx*s.dx + n.dz*s.dz;
    if (alignment > best) {
      next = n;
      best = alignment
    }
  }
  return next
}

function miter(s, n) {
  if (!n) return [s.dz, -s.dx];
  const d = 1 + n.dx*s.dx + n.dz*s.dz;
  return [(n.dz + s.dz) / d, -(n.dx + s.dx) / d]
}

// Roads of the hills behind the town, without a house in sight, have a dirt
// verge in place of a pavement.
function lonely(route) {
  if (route.length < 90 || route.w > 12) return false;
  let built = 0, n = 0;
  for (const s of route.parts) for (let t = 5; t < s.d; t += 18) {
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, x = s.x + u * t, z = s.z + v * t;
    if (x > -1300 || z < -3000) return false;
    n++;
    if ([-20, -11, 11, 20].some(q => { const m = landAt(x - v * q, z + u * q); return m.hard + m.garden > .3 })) built++
  }
  return n > 0 && built / n < .22
}

function prepareWays() {
  for (const route of routes) {
    const flags = urbanData.ways[route.id] || 0;
    route.ring = !!(flags & 8);
    route.oneWay = !!(flags & 16) || route.ring;
    route.lanes = (flags & 7) || (route.w >= 9 || route.oneWay && route.name === 'Avenida Carlos Cano' ? 2 : 1);
    route.urban = !(flags & 32) || (route.name === 'N-350' && route.parts[0].x < -485);
    route.country = route.name === 'Avenida de Punta Carnero' ||
      route.parts[0].x < -4120 || route.parts[0].z > 4870 || lonely(route);
    route.setts = COBBLES.has(route.from ?? route.id);
    route.path = new Path2D();
    for (const s of route.parts) {
      s.dx = (s.X-s.x) / s.d;
      s.dz = (s.Z-s.z) / s.d;
      route.path.lineTo(s.x, s.z)
    }
    const last = route.parts.at(-1);
    if (last) route.path.lineTo(last.X, last.Z)
  }
  // Chain split ways, including the multiple ways making up a roundabout.
  const phase = route => {
    if (!route || route.phase != null || !route.parts.length) return;
    route.phase = 0;
    const prev = nextPart(route.parts[0], false)?.route;
    if (prev && prev !== route && (route.ring || prev.name === route.name)) {
      phase(prev);
      route.phase = (prev.phase + prev.length) % (route.ring ? 4.8 : 7.25)
    }
  };
  for (const route of routes) phase(route);
  for (const s of segments) {
    s.before = nextPart(s, false);
    s.after = nextPart(s, true);
    s.left = miter(s, s.before);
    s.right = miter(s, s.after)
  }
  // How each end of a way closes: a disc fills the bend onto the next way, a
  // dead end is cut square, and a way that enters a tunnel stops at its mouth.
  for (const route of routes) {
    route.ends = [];
    if (route.structure || !route.parts.length) continue;
    for (const end of [false, true]) {
      const s = end ? route.parts.at(-1) : route.parts[0], links = roadEnd(s, end)?.links || [];
      const x = end ? s.X : s.x, z = end ? s.Z : s.z, u = end ? s.dx : -s.dx, v = end ? s.dz : -s.dz;
      if (links.some(n => n.route.structure)) continue;
      if (links.length < 2) route.ends.push({x,z,u,v});
      else route.ends.push({x,z,w:min(roadWidth(s),max(...links.map(n => n === s ? 0 : roadWidth(n))))})
    }
  }
  solveJunctions(roadWidth);
  for (const cell of pavement.values())
    cell.paths = Array.from(new Set(cell.streets.map(s => s.route)))
}

// Compute the intervals on an offset line which are inside another street.
// Clipping in metres keeps the edge lines out of junctions at oblique angles.
function cutRoad(line, other, padding) {
  let lo = 0, hi = 1;
  const x = line.x - other.x, z = line.z - other.z;
  const u = other.dx, v = other.dz;
  const w = roadWidth(other)*.5 + padding;
  function trim(a, b, low, high) {
    if (abs(b) < 1e-6) return a > low && a < high;
    let x = (low-a)/b, y = (high-a)/b;
    lo = max(lo, min(x,y));
    hi = min(hi, max(x,y));
    return hi > lo
  }
  if (trim(x*u+z*v, line.u*u+line.v*v, -.29, other.d+.29) &&
      trim(x*v-z*u, line.u*v-line.v*u, -w, w)) {
    line.cuts.push([lo,hi])
  }
}

function nearbyStreets(s) {
  const set = new Set();
  for (let t = 0; t < s.d + 38; t += 38) {
    const d = min(t, s.d);
    const id = key(s.x+s.dx*d, s.z+s.dz*d, 48);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const bucket = index.get(id + i*10000 + j);
      if (!bucket) continue;
      for (const n of bucket) {
        if (n.route.structure) continue;
        if (n === s || n === s.before || n === s.after || (n.route.ring && s.route.ring)) continue;
        if (n.route === s.route && abs(s.start - n.start) < 17) continue;
        if (max(n.x,n.X)+10 < min(s.x,s.X) || min(n.x,n.X)-10 > max(s.x,s.X) ||
            max(n.z,n.Z)+10 < min(s.z,s.Z) || min(n.z,n.Z)-10 > max(s.z,s.Z)) continue;
        set.add(n)
      }
    }
  }
  return set
}

function offsetLine(s, r) {
  const x = s.x + r*s.left[0], z = s.z + r*s.left[1];
  return {x, z, u: s.X + r*s.right[0] - x, v: s.Z + r*s.right[1] - z, cuts: []}
}

function visibleParts(line, emit) {
  const {x,z,u,v,cuts} = line;
  let start = 0;
  cuts.sort((a,b) => a[0]-b[0]);
  const show = end => {
    if (end > start) emit(x+u*start, z+v*start, x+u*end, z+v*end, start)
  };
  for (const [a,b] of cuts) {
    show(a);
    start = max(start, b)
  }
  show(1)
}

// Edge lines and kerbs stop where the kerb radius begins; lane lines of a
// street that gives way stop at its line.
function openGaps(line, s, offset) {
  const side = abs(offset) > roadWidth(s)*.4 ? (offset > 0 ? 1 : -1) : 0;
  for (const [k,a,b] of s.gaps || []) if (k === side) line.cuts.push([a,b])
}

function stripe(s, other, offset, dash, width) {
  const line = offsetLine(s, offset);
  for (const n of other) cutRoad(line, n, s.route.ring ? .33 : .54);
  openGaps(line, s, offset);
  visibleParts(line, (x,z,X,Z,t) => {
    if (hypot(X-x,Z-z) < .12) return;
    const phase = s.route.phase + s.start + s.d*t;
    cover(min(x,X),min(z,Z),max(x,X),max(z,Z),'markings',{x,z,X,Z,dash,width,phase})
  })
}

function parkingSide(s, side) {
  return side < 0 && (s.name === 'Avenida Virgen del Carmen' && s.dz < 0 && s.z > -430 && s.z < -240 ||
    s.name === 'N-350' && s.x < -488 && s.x > -650 && s.z > -804 && s.z < -497)
}

function curb(s, other, side) {
  const line = offsetLine(s, side*(roadWidth(s)*.5+.11));
  // Skip pavement ramps at each access from the Llano.
  if (parkingSide(s, side)) return;
  for (const n of other) cutRoad(line, n, .24);
  openGaps(line, s, side*roadWidth(s)*.5);
  visibleParts(line, (x,z,X,Z) => {
    const length = hypot(X-x,Z-z);
    if (length < .6) return;
    const u = (X-x)/length, v = (Z-z)/length;
    const steps = Math.ceil(length/12);
    for (let k = 0; k < steps; k++) {
      const t0 = k*length/steps, t1 = (k+1)*length/steps;
      const a = x+u*t0, b = z+v*t0;
      add(a,b,detail => {
        if (!detail) return;
        const base = elevation(a,b);
        const point = (t,w,y) => {
          const A = x+u*t+v*side*w, B = z+v*t-u*side*w;
          return [A, elevation(A,B)-base+y, B]
        };
        // Bevelled kerbstones with a shadow band against the gutter.
        const n = Math.ceil((t1-t0)/2.3);
        for (let j=0; j<n; j++) {
          const t = t0+j*(t1-t0)/n, r = t+(t1-t0)/n;
          const h = crossingNear(x+u*t,z+v*t,5.75) ? .036 : .132;
          const tint = .91+.08*sin(t*7.25+x);
          quad(point(t,-.12,-.061), point(r,-.12,-.061), point(r,-.12,h-.02), point(t,-.12,h-.02), 0x90867b,tint);
          quad(point(t,-.12,h-.02), point(r,-.12,h-.02), point(r,.11,h), point(t,.11,h), 0xd7d0bc,tint);
          quad(point(t,.11,h), point(r,.11,h), point(r,.14,-.07), point(t,.14,-.07), 0xb7af9d,tint);
        }
      })
    }
  })
}

function placeMarkings() {
  placeLines(roadWidth);
  for (const s of segments) {
    if (s.route.structure || s.route.lane) continue;
    if (s.w < 9 && !s.route.ring && s.name !== 'Avenida Carlos Cano') continue;
    const other = nearbyStreets(s);
    const w = roadWidth(s);
    for (const side of [-1,1]) {
      const bays = parkingSide(s, side);
      stripe(s, other, side*(w/2-.35), bays ? [1.45,1.35] : null, .135);
      if (s.route.urban && !s.route.country) curb(s, other, side)
    }
    const waterfrontRing = s.route.ring && (s.name === 'Glorieta Ave María' ||
      hypot(s.x+506.4,s.z+476.45) < 14);
    const n = waterfrontRing ? 1 : min(s.route.lanes,s.route.highwayRef ? 4 : 3);
    for (let lane=1; lane<n; lane++) {
      stripe(s,other,(lane/n-.5)*w,s.route.ring ? [1.6,3.2] : [3.25,4],.155)
    }
  }
}

// Whether a road runs over the open concrete of a port.
hub.inYard = (x, z) => !!hub.yardGrounds?.some(p => insideRing(x, z, p));
function yard(route) {
  if (route.yard === undefined) {
    const s = route.parts[floor(route.parts.length / 2)], x = s ? (s.x + s.X) / 2 : 0, z = s ? (s.z + s.Z) / 2 : 0;
    route.yard = !!s && hub.inYard(x, z)
  }
  return route.yard
}
// Daylight hardly reaches the ground below a bridge.
function shadeUnderDecks(c, tile) {
  for (const path of tile.paths) {
    const track = path.structure;
    if (!track?.bridge || track.shaded === c) continue;
    track.shaded = c;
    const span = track.nodes.filter(p => p.s >= track.start && p.s <= track.end && p.y - p.h > 1.5);
    if (span.length < 2) continue;
    c.beginPath();
    for (const p of span) c.lineTo(p.x, p.z);
    for (const [w, color] of [[track.half * 2 + 1.6, '#14171d18'], [track.half * 2 - .6, '#14171d24']]) {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke()
    }
  }
}
// Motorways carry a darker, newer surface; dock roads a bleached one, and the
// setts of the old centres are stone, which the ground shader draws as pavers.
const surface = path => path.setts ? '#a79f91' : path.highwayRef && !path.urban ? '#636363' : yard(path) ? '#747474' : '#696969';

// What traffic and road works leave on asphalt, in the axes of the segment:
// wheel tracks, joints of the paving machine, trench patches and tar.
function asphaltWear(c, s) {
  const { route, d } = s, w = roadWidth(s);
  if (route.setts || w < 4.4 || d < 3) return;
  const n = route.oneWay ? route.lanes : max(2, route.lanes), lane = w / n, seed = abs(sin(s.x * 7.13 + s.z * 1.37));
  const others = s.others ||= nearbyStreets(s), strip = (offset, width, color) => {
    const q = offsetLine(s, offset);
    for (const o of others) cutRoad(q, o, .1);
    c.beginPath();
    visibleParts(q, (x, z, X, Z) => { c.moveTo(x, z); c.lineTo(X, Z) });
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke()
  };
  if (w > 5.2) for (let i = 0; i < n; i++) {
    const mid = (i + .5) * lane - w / 2;
    for (const r of [-.82, .82]) strip(mid + r, .5, '#0c0c0c24');
    strip(mid, .55, '#0a0a0a14');
    if (i) strip(i * lane - w / 2 + .13, .05, '#1b1b1b58')
  }
  if (low) return;
  c.save();
  c.translate(s.x, s.z);
  c.rotate(Math.atan2(s.dz, s.dx));
  // Across the road: where one day's paving met the next.
  c.fillStyle = '#1b1b1b60';
  for (let t = 19 + seed * 40; t < d - 9; t += 61) c.fillRect(t, -w / 2 + .35, .06, w - .7);
  // A trench filled in, with a tar seam round it.
  for (let t = 31 + seed * 47; t < d - 14; t += 83 + seed * 30) {
    const long = 2.4 + (t * 7 % 5), wide = min(lane - .5, 1.1 + t % 1.3), y = (floor(t) % n + .5) * lane - w / 2 - wide / 2;
    c.fillStyle = t % 2 < 1 ? '#4c4c4c96' : '#7d7d7d66';
    c.fillRect(t, y, long, wide);
    c.strokeStyle = '#1919197a';
    c.lineWidth = .07;
    c.strokeRect(t, y, long, wide)
  }
  c.restore()
}
// Oil and rubber where cars wait behind a stop line.
function oilStains(c, { width, stop, x, z }) {
  if (!stop) return;
  const n = max(1, Math.round(width / 3.4));
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const t = abs(sin(x * 3.7 + z * 1.9 + i * 5.3 + k * 2.1)), X = ((i + .5) / n - .5) * (width - .6) + (t - .5) * .7, Y = stop * (5.4 + k * 5.1 + t * 1.6), r = .35 + t * .55;
    const g = c.createRadialGradient(X, Y, 0, X, Y, r * 1.7);
    g.addColorStop(0, '#0d0d0d78');
    g.addColorStop(.45, '#0f0f0f3c');
    g.addColorStop(1, '#10101000');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(X, Y, r, r * 1.7, 0, 0, 7);
    c.fill()
  }
}
function paintStreets(c, tile, x, z, detail) {
  const id = key(x,z), roads = tile.paths.filter(p => !p.structure || p.structure.level);
  c.lineJoin = 'round';
  c.lineCap = 'butt';
  for (const [extra, color] of [
    [3.8, '#c2b198'], [.67, '#aba79c'], [.48, '#d3cbbb'], [.16, '#414141'], [0, '#696969']
  ]) {
    // Car parks lie over the pavements and under the carriageways.
    if (!extra) paintLots(c,x,z,0);
    for (const path of roads) {
      // The lanes of a car park are part of its surface.
      if (path.lane && extra) continue;
      // On the concrete of the docks a road is asphalt with a painted edge.
      if (extra && yard(path)) {
        if (extra !== .48) continue;
        c.strokeStyle = '#d8d2bd';
        c.lineWidth = roadWidth(path) + .36;
        c.stroke(path.path);
        c.strokeStyle = '#767674';
        c.lineWidth = roadWidth(path) + .04;
        c.stroke(path.path);
        continue
      }
      const shoulder = path.country && extra>.17;
      c.strokeStyle = shoulder ? (extra>1?'#9a8765':'#8b7a5b') : extra ? color : surface(path);
      const wide = shoulder ? extra*.52 : extra;
      c.lineWidth = roadWidth(path)+wide;
      c.stroke(path.path);
      c.fillStyle = c.strokeStyle;
      c.beginPath();
      for (const e of path.ends) {
        if (e.w) {
          c.moveTo(e.x,e.z);
          c.arc(e.x,e.z,(e.w+wide)/2,0,7)
        } else if (extra) {
          const h = (roadWidth(path)+wide)/2, t = wide/2;
          c.moveTo(e.x-e.v*h,e.z+e.u*h);
          c.lineTo(e.x+e.u*t-e.v*h,e.z+e.v*t+e.u*h);
          c.lineTo(e.x+e.u*t+e.v*h,e.z+e.v*t-e.u*h);
          c.lineTo(e.x+e.v*h,e.z-e.u*h)
        }
      }
      c.fill()
    }
    paintCorners(c,id,extra,color,extra>1?'#9a8765':'#8b7a5b');
  }
  paintLots(c,x,z,1);
  markAvenueBays(c,x,z);
  c.lineCap = 'butt';
  // Gutters end with the kerb instead of running across the side street.
  function line(s, w, color, offset) {
    const edge = abs(offset) > roadWidth(s)*.4, q = offsetLine(s,offset);
    if (edge) {
      for (const n of (s.others ||= nearbyStreets(s))) cutRoad(q,n,.1);
      openGaps(q,s,offset)
    }
    c.beginPath();
    visibleParts(q,(x,z,X,Z) => {
      c.moveTo(x,z);
      c.lineTo(X,Z)
    });
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke()
  }
  if (detail) for (const s of tile.streets) if (!s.route.structure && !s.route.lane) roadWear(c,s,line);
  if (detail && !lite) for (const s of tile.streets) if (!s.route.structure && !s.route.lane) asphaltWear(c,s);
  c.strokeStyle = laneInk;
  for (const m of tile.markings) {
    if (m.dash) {
      c.setLineDash(m.dash);
      c.lineDashOffset = m.phase
    }
    c.lineWidth = m.width;
    c.beginPath();
    c.moveTo(m.x,m.z);
    c.lineTo(m.X,m.Z);
    c.stroke();
    if (m.dash) {
      c.setLineDash([]);
      c.lineDashOffset = 0
    }
  }
  // Crossings are paint on the exact driving surface, including on slopes.
  for (const {x,z,angle,width,stop} of tile.crossings) {
    c.save();
    c.translate(x,z);
    c.rotate(angle);
    const count = Math.max(3,Math.round(width/.94)), step = (width-.28)/count;
    c.fillStyle = '#696969';
    c.fillRect(-width*.5+.15,-2.16,width-.3,4.32);
    if (detail && !lite) oilStains(c,{x,z,width,stop});
    if (stop) {
      c.fillStyle = '#e5e3d8';
      c.fillRect(-width*.5+.22,3.46*stop-.15,width-.44,.3)
    }
    for (let i=0; i<count; i++) {
      c.fillStyle = i%3 ? '#e5e2d7' : '#dbd8cc';
      c.fillRect(-width*.5+.14+(i+.24)*step,-1.84,step*.52,3.68)
    }
    c.restore()
  }
  paintLines(c,id);
  shadeUnderDecks(c,tile);
  for (const entry of tile.yields) hub.paintYield(c,entry);
}

prepareWays();

export { laneInk, roadWidth, roadEnd, nextPart, miter, prepareWays, cutRoad, nearbyStreets, offsetLine, visibleParts, stripe, parkingSide, curb, placeMarkings, paintStreets };
