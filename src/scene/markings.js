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
import { wheelMarks } from '../roads/asphalt.js';
import { COBBLES } from '../roads/cobbles.js';
import { EARTH } from '../roads/unpaved.js';
import { layCarParks, paintLots } from '../roads/carpark.js';
import { roadGap } from '../roads/verge.js';
import { FITTED, laneBox, major, partnerOf, profileWays, seafront } from '../roads/profile.js';
import { paintCorners, paintLines, placeLines, solveJunctions } from '../roads/junctions.js';
register({ get laneInk() { return laneInk }, get roadWidth() { return roadWidth }, set roadWidth(v) { roadWidth = v }, get roadEnd() { return roadEnd }, set roadEnd(v) { roadEnd = v }, get nextPart() { return nextPart }, set nextPart(v) { nextPart = v }, get miter() { return miter }, set miter(v) { miter = v }, get prepareWays() { return prepareWays }, set prepareWays(v) { prepareWays = v }, get cutRoad() { return cutRoad }, set cutRoad(v) { cutRoad = v }, get nearbyStreets() { return nearbyStreets }, set nearbyStreets(v) { nearbyStreets = v }, get offsetLine() { return offsetLine }, set offsetLine(v) { offsetLine = v }, get visibleParts() { return visibleParts }, set visibleParts(v) { visibleParts = v }, get stripe() { return stripe }, set stripe(v) { stripe = v }, get parkingSide() { return parkingSide }, set parkingSide(v) { parkingSide = v }, get curb() { return curb }, set curb(v) { curb = v }, get placeMarkings() { return placeMarkings }, set placeMarkings(v) { placeMarkings = v }, get paintStreets() { return paintStreets }, set paintStreets(v) { paintStreets = v } });

layCarParks();

// A dash starts at a distance along a whole OSM way. The same geometry is
// clipped into ground tiles, so bends, cell boundaries and LODs agree.
const laneInk = '#e3e1d8';
function roadWidth(s) {
  const route=s.route || s;
  if (route.highwayRef && !route.ring && route.structure) return route.structure.half*2;
  // A district may have fitted its own width since (route.base is the first).
  if (route.wide !== undefined && s.w === route.base) return route.wide;
  return s.w === 10 ? 7.5 : s.w
}

function roadEnd(s, end) {
  return junctions.get(end ? s.X + ',' + s.Z : s.x + ',' + s.z)
}

function nextPart(s, end) {
  const junction = roadEnd(s, end);
  let best = .34, next;
  for (const n of junction.links) {
    if (n === s || s.route.ring !== n.route.ring || n.w !== s.w && !(major(n.route) && major(s.route))) continue;
    if (end ? n.x !== s.X || n.z !== s.Z : n.X !== s.x || n.Z !== s.z) continue;
    // The way itself goes on before any other that is as straight.
    const alignment = n.dx*s.dx + n.dz*s.dz + (n.route === s.route ? .3 : n.name === s.name && n.route.link === s.route.link ? .08 : 0);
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
    route.urban = !(flags & 32) || (route.name === 'N-350' && route.parts[0].x < -485);
    route.country = route.name === 'Avenida de Punta Carnero' ||
      route.parts[0].x < -4120 || route.parts[0].z > 4870 || lonely(route);
    route.setts = COBBLES.has(route.from ?? route.id);
    route.earth = EARTH.has(route.from ?? route.id);
    route.path = new Path2D();
    for (const s of route.parts) {
      s.dx = (s.X-s.x) / s.d;
      s.dz = (s.Z-s.z) / s.d;
      route.path.lineTo(s.x, s.z)
    }
    const last = route.parts.at(-1);
    if (last) route.path.lineTo(last.X, last.Z)
  }
  profileWays();
  // Chain split ways, including the multiple ways making up a roundabout.
  const phase = route => {
    if (!route || route.phase != null || !route.parts.length) return;
    route.phase = 0;
    const prev = nextPart(route.parts[0], false)?.route;
    if (prev && prev !== route && (route.ring || prev.name === route.name)) {
      phase(prev);
      route.phase = (prev.phase + prev.length) % (route.ring ? 4.8 : 1275)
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
        // What carries on is no obstacle; a branch that leaves on one side is.
        if (n === s || n === s.before && n.after === s || n === s.after && n.before === s || (n.route.ring && s.route.ring)) continue;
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

// A lane line of the main road runs on past an alley, and past a slip road that
// leaves or joins it at a narrow angle; everything else interrupts it.
function lesser(n, s) {
  if (n.route.lane || n.route.kind === 'v') return true;
  return n.route.oneWay && s.route.oneWay && !n.route.ring && n.dx*s.dx + n.dz*s.dz > .8 &&
    (n.route.link && !s.route.link || n.route.lanes < s.route.lanes || n.before === s && s.after !== n || n.after === s && s.before !== n)
}
// The other carriageway of a dual road, a step away, leaves both edge lines whole.
const opposite = (n, s) => n.route.oneWay && s.route.oneWay && !n.route.ring && !s.route.ring && n.dx*s.dx + n.dz*s.dz < -.93;
function cutAll(line, s, other, offset, padding) {
  const inner = abs(offset) < roadWidth(s)*.4;
  for (const n of other) if (!(inner ? lesser(n, s) : opposite(n, s))) cutRoad(line, n, padding);
  openGaps(line, s, offset)
}
// zones: stretches of the segment, as fractions, where the line is (keep) or
// is not drawn.
function stripe(s, other, offset, dash, width, zones, keep) {
  const line = offsetLine(s, offset);
  cutAll(line, s, other, offset, s.route.ring ? .33 : .54);
  if (zones && keep) {
    let at = 0;
    for (const [a,b] of zones.toSorted((p,q) => p[0]-q[0])) { if (a > at) line.cuts.push([at,a]); at = max(at,b) }
    if (at < 1) line.cuts.push([at,1])
  } else if (zones) for (const z of zones) line.cuts.push([...z]);
  visibleParts(line, (x,z,X,Z,t) => {
    if (hypot(X-x,Z-z) < .12) return;
    const phase = s.route.phase + s.start + s.d*t;
    cover(min(x,X),min(z,Z),max(x,X),max(z,Z),'markings',{x,z,X,Z,dash,width,phase})
  })
}
// Broken where overtaking is allowed, solid near junctions, crossings and bends.
function laneLine(s, other, offset, dash, width) {
  stripe(s, other, offset, dash, width, s.hard);
  if (s.hard) stripe(s, other, offset, null, width, s.hard, true)
}

function parkingSide(s, side) {
  return side < 0 && (s.name === 'Avenida Virgen del Carmen' && s.dz < 0 && s.z > -430 && s.z < -240 ||
    s.name === 'N-350' && s.x < -488 && s.x > -650 && s.z > -804 && s.z < -497)
}

function curb(s, other, side) {
  const line = offsetLine(s, side*(roadWidth(s)*.5+.11));
  // Skip pavement ramps at each access from the Llano.
  if (parkingSide(s, side)) return;
  // Between two carriageways a step apart there is asphalt or the island of
  // roads/medians.js, and no kerb of their own.
  const paired = side > 0 && s.route.oneWay && !s.route.ring && major(s.route) && s.w === s.route.base && !FITTED.test(s.name) && !seafront(s.route);
  const joined = (x, z) => { const p = paired && partnerOf(s, x, z, 14); return !!p && p.e - roadWidth(s)/2 - roadWidth(p.n)/2 < 1.7 };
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
          // No stone lies across another street or the curve of a corner.
          if ([t,(t+r)/2,r].some(q => roadGap(x+u*q,z+v*q) < -.05)) continue;
          const o = roadWidth(s)/2*side;
          if (joined(x+u*t-s.dz*o, z+v*t+s.dx*o)) continue;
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

// Lines of 8.2-IC: long dashes on the autovia, shorter ones on other roads and
// the shortest in town; both directions are never parted by less than a double
// solid line where there are more than two lanes.
const DASH = { fast: [5,12], open: [3.5,9], town: [2,5.5] };
// All of them fit into the phase kept above: 1275 m is a whole number of each.
const dashOf = route => route.kind === 'm' && !route.link || route.open && route.oneWay && route.lanes > 1 ? DASH.fast : route.open ? DASH.open : DASH.town;
function placeMarkings() {
  placeLines(roadWidth);
  for (const s of segments) {
    const {route} = s;
    if (route.structure || route.lane || route.setts || s.w !== route.base || !route.wide) continue;
    const w = roadWidth(s), main = major(route), n = route.lanes;
    const named = /^(Avenida|Carretera|Paseo|Ronda|Avenue|Boulevard)/.test(s.name);
    // Everyday streets have no paint along them, unless they are main ones in name.
    const centre = !route.ring && !route.plain && route.back && (main ? w >= 5.8 : named && w >= 6.4);
    if (!main && !route.ring && !centre) continue;
    const other = nearbyStreets(s);
    for (const side of [-1,1]) {
      if (route.ring) stripe(s, other, side*(w/2-.35), null, .135);
      else if (main && !route.plain) {
        const bays = parkingSide(s, side);
        if (bays) stripe(s, other, side*(w/2-.35), [1.45,1.35], .135);
        else if (route.open) stripe(s, other, side*(w/2-max(.3,route.inset)), null, .15);
        else if ('tps'.includes(route.kind) || route.oneWay && n > 1) stripe(s, other, side*(w/2-.32), null, .12)
      }
      if ((s.w >= 9 || route.ring || s.name === 'Avenida Carlos Cano') && route.urban && !route.country && !route.open) curb(s, other, side)
    }
    if (route.ring) {
      const waterfrontRing = s.name === 'Glorieta Ave María' || hypot(s.x+506.4,s.z+476.45) < 14;
      const lanes = waterfrontRing ? 1 : min(max(route.lanes, w >= 8.4 ? 2 : 1), 3);
      for (let lane=1; lane<lanes; lane++) stripe(s, other, (lane/lanes-.5)*w, [1.6,3.2], .155);
      continue
    }
    if (route.plain && !main) continue;
    const dash = dashOf(route);
    const [right, middle, left] = laneBox(s, w), wide = dash === DASH.fast ? .15 : .13;
    if (centre) {
      if (n > 2) for (const side of [-1,1]) stripe(s, other, middle+side*.13, null, .11);
      else laneLine(s, other, middle, dash, wide)
    }
    for (let i=1; i<route.fore; i++) laneLine(s, other, right+(middle-right)*i/route.fore, dash, wide);
    for (let i=1; i<route.back; i++) laneLine(s, other, left-(left-middle)*i/route.back, dash, wide)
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
// One asphalt for every road, from the motorway to the docks and the bridges.
// Only the setts of the old centres are stone, which the ground shader draws
// as pavers.
const surface = path => path.setts ? '#a79f91' : path.earth ? '#b59e7b' : '#696969';

// What traffic and road works leave on asphalt, in the axes of the segment:
// wheel tracks and joints of the paving machine.
function asphaltWear(c, s) {
  const { route, d } = s, w = roadWidth(s);
  if (route.setts || w < 4.4 || d < 3) return;
  const n = max(route.back ? 2 : 1, route.lanes), seed = abs(sin(s.x * 7.13 + s.z * 1.37));
  const others = s.others ||= nearbyStreets(s), strip = (offset, width, color) => {
    const q = offsetLine(s, offset);
    cutAll(q, s, others, offset, .1);
    c.beginPath();
    visibleParts(q, (x, z, X, Z) => { c.moveTo(x, z); c.lineTo(X, Z) });
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke()
  };
  for (const [offset, width, grey, alpha] of wheelMarks(w, n)) strip(offset, width, `rgba(${grey},${grey},${grey},${alpha})`);
  if (low) return;
  c.save();
  c.translate(s.x, s.z);
  c.rotate(Math.atan2(s.dz, s.dx));
  // Across the road: where one day's paving met the next.
  c.fillStyle = '#1b1b1b60';
  for (let t = 19 + seed * 40; t < d - 9; t += 61) c.fillRect(t, -w / 2 + .35, .06, w - .7);
  c.restore()
}
// A crossing is one band from kerb to kerb: over both carriageways of an avenue
// the bars keep one line and one step (joinCrossings in roads/junctions.js), and
// the first of the pair paints them. Ahead is -y, right +x.
const BAR = .94;
function paintCrossing(c, q) {
  const {x,z,angle,width,stop,gap} = q;
  c.save();
  c.translate(x,z);
  c.rotate(angle);
  if (!q.joined) {
    const lo = q.lo ?? -width*.5, hi = q.hi ?? width*.5, count = max(3,Math.round((hi-lo)/BAR)), step = (hi-lo-.28)/count;
    c.fillStyle = '#696969';
    c.fillRect(lo+.15,-2.16,hi-lo-.3,4.32);
    // The refuge on the median is level with the road.
    if (gap) { c.fillStyle = '#cfc7b4'; c.fillRect(gap[0],-2.16,gap[1]-gap[0],4.32) }
    for (let i=0; i<count; i++) {
      const at = lo+.14+(i+.24)*step;
      if (gap && at+step*.52 > gap[0]-.1 && at < gap[1]+.1) continue;
      c.fillStyle = i%3 ? '#e5e2d7' : '#dbd8cc';
      c.fillRect(at,-1.84,step*.52,3.68)
    }
  }
  // stop: 1 for a one-way street with lights, 2 where each half has its line.
  if (stop) {
    c.fillStyle = '#e5e3d8';
    const l = -width*.5+.22, r = width*.5-.22;
    if (stop === 2) { c.fillRect(.12,3.31,r-.12,.4); c.fillRect(l,-3.71,-.12-l,.4) }
    else c.fillRect(l,3.31*stop-(stop<0 ? .4 : 0),r-l,.4)
  }
  c.restore()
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
    // Asphalt lies over the end of an earth track.
    for (const path of extra ? roads : [...roads].sort((a,b) => !!b.earth-!!a.earth)) {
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
      const shoulder = (path.country || path.earth) && extra>.17;
      c.strokeStyle = shoulder ? (extra>1?'#9a8765':'#8b7a5b') : extra ? color : hub.pavedAs?.(c,path) || surface(path);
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
    // Streets with a pavement of their own: districts/callescentro.js.
    if (extra > 1) hub.paintPavements?.(c,x,z);
  }
  paintLots(c,x,z,1);
  hub.paintMedians?.(c,id,detail);
  markAvenueBays(c,x,z);
  c.lineCap = 'butt';
  // Gutters end with the kerb instead of running across the side street.
  function line(s, w, color, offset) {
    const q = offsetLine(s,offset);
    cutAll(q,s,s.others ||= nearbyStreets(s),offset,.1);
    c.beginPath();
    visibleParts(q,(x,z,X,Z) => {
      c.moveTo(x,z);
      c.lineTo(X,Z)
    });
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke()
  }
  if (detail) for (const s of tile.streets) if (!s.route.structure && !s.route.lane && !s.route.earth) roadWear(c,s,line);
  if (detail && !lite) for (const s of tile.streets) if (!s.route.structure && !s.route.lane && !s.route.earth) asphaltWear(c,s);
  if (hub.pavementInside) for (const s of tile.streets) hub.pavementInside(c,s,line);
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
  for (const q of tile.crossings) paintCrossing(c,q);
  paintLines(c,id,detail && !lite);
  shadeUnderDecks(c,tile);
  for (const entry of tile.yields) hub.paintYield(c,entry);
}

prepareWays();

export { DASH, cutAll, laneInk, roadWidth, roadEnd, nextPart, miter, prepareWays, cutRoad, nearbyStreets, offsetLine, visibleParts, stripe, parkingSide, curb, placeMarkings, paintStreets };
