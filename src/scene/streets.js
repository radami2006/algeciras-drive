import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, key, max, min, nearest, sin } from '../core/network.js';
import { insideTown, solidBox } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, cover, pavement, pick, rand, scene } from './world.js';
import { grove, shrub, tuft } from './vegetation.js';
import { arrow } from '../roads/carpark.js';
import { exits } from '../roads/junctions.js';
import { streetKinds, pickKind } from '../vehicle/kinds.js';
register({ get parkedCars() { return parkedCars }, get parked() { return parked }, set parked(v) { parked = v }, get parkingColors() { return parkingColors }, get parkingLots() { return parkingLots }, get parkingRow() { return parkingRow }, set parkingRow(v) { parkingRow = v }, get roadWear() { return roadWear }, set roadWear(v) { roadWear = v }, get groundDetails() { return groundDetails }, set groundDetails(v) { groundDetails = v }, get paintParkedShadows() { return paintParkedShadows }, set paintParkedShadows(v) { paintParkedShadows = v }, get crossings() { return crossings }, get zebra() { return zebra }, set zebra(v) { zebra = v }, get crossingNear() { return crossingNear }, set crossingNear(v) { crossingNear = v }, get crossingSign() { return crossingSign }, set crossingSign(v) { crossingSign = v }, get countryside() { return countryside }, set countryside(v) { countryside = v } });
// Metres from a point to the nearest carriageway of the ground; negative on it.
function laneGap(x, z) {
  // The first rows of cars are laid out before markings.js has loaded.
  const width = hub.roadWidth || (s => s.w === 10 ? 7.5 : s.w);
  let gap = min(30, hub.lowDeck?.(x, z, 6) ?? 30);
  for (const s of pavement.get(key(x, z))?.streets || []) {
    if (s.route.structure && !s.route.structure.level) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, t = max(0, min(s.d, (x - s.x) * u + (z - s.z) * v));
    gap = min(gap, hypot(x - s.x - u * t, z - s.z - v * t) - width(s) / 2)
  }
  return gap
}
// Repeated quay furniture and parked vehicles, batched into nearby cells.
const parkedCars = [];

function parked(x, z, a, paint) {
  // Keep the driveway and both kiosk counters accessible.
  if ((Math.abs(x+166)<4 && Math.abs(z-2500.4)<6) ||
      (Math.abs(x+160)<4 && Math.abs(z-2350)<6) ||
      (Math.abs(x+175)<4 && Math.abs(z-2590)<6)) return;
  // Never across the middle of a street or an access lane.
  const lane = nearest(x, z);
  if (lane && lane.dist < (lane.s.w <= 5 ? 3.3 : 2)) return;
  const kind = pickKind(x, z), {length, wide} = streetKinds[kind];
  // Nor with a corner out in the traffic.
  for (const i of [-.5, .5]) for (const j of [-.5, 0, .5])
    if (laneGap(x + i * wide * cos(a) - j * length * sin(a), z + i * wide * sin(a) + j * length * cos(a)) < -.4) return;
  const solid = solidBox(x, z, wide, length, a, 'vehicle');
  const car = {
    solid,
    x,
    z,
    a,
    paint,
    kind,
    length
  };
  parkedCars.push(car);
  cover(x,z,x,z,'parking',car)
}
const parkingColors = [0xd7d9d4, 0x859195, 0x234467, 0xefece6, 0x8f1819, 0x2d323d, 0xb2b9bc, 0xd7d8d1,
  0x46494f, 0x5893a8, 0xe3e1dd, 0x293547, 0x9f9e96, 0x3e4b46, 0xbb3232, 0xe6e5e3, 0x202126, 0x7d868f, 0x1d407a];
const parkingLots = [];

function parkingRow(x, z, a, total) {
  const u = cos(a),
    v = sin(a);
  parkingLots.push([x, z, a, total]);
  for (let i = 0; i < total; i++) {
    const X = x + (i + .5) * u * 2.65,
      Z = z + (i + .5) * v * 2.65;
    let hit = nearest(X, Z);
    if (rand() < .24 || !hit || hit.dist < hit.s.w * .5 + 3) continue;

    parked(X, Z, a + (rand() > .5 ? PI : 0), pick(parkingColors))
  }
}
parkingRow(-478, -414, 1.64, 56);
parkingRow(-466, -414, 1.64, 56);
parkingRow(-460, -412, 1.64, 56);
parkingRow(-475, -238, 1.48, 30);
parkingRow(-463, -238, 1.48, 30);
parkingRow(-413, -390, 1.702, 43);
parkingRow(-407, -389, 1.702, 43);
parkingRow(-141, -63, -.63, 27);

// Draw wear in road coordinates. World-space segment origins keep patches
// and markings continuous when a street crosses a terrain tile boundary.
function roadWear(c, s, line) {
  if (s.w < 4 || s.d < 2) return;
  const w = hub.roadWidth(s),
    half = w * .5;
  for (const sign of [-1, 1]) {
    line(s, .33, '#16161755', sign * (half - .17));
    line(s, .07, '#bbb9ae80', sign * (half - .32));
    const lane = w >= 6.3 ? sign * half * .5 : 0;
    for (const offset of [-.79, .79]) {
      line(s, .68, '#1c1c1c13', lane + offset);
      line(s, .37, '#1d1d1d13', lane + offset)
    }
    if (!lane) break
  }
  if (s.d < 14) return;
  c.save();
  c.translate(s.x, s.z);
  c.rotate(atan2(s.Z - s.z, s.X - s.x));
  const phase = abs(sin(s.x * 13.4 + s.z * 3.1));
  c.fillStyle = '#41414161';
  for (let t = 7 + phase * 12; t < s.d - 4; t += 34.3) {
    const y = half - .45;
    c.fillStyle = '#393939';
    c.fillRect(t, y, .83, .4);
    c.fillStyle = '#898989';
    for (let i = 1; i < 6; i++) c.fillRect(t + i * .14, y, .054, .4)
  }
  for (let t = 9 + phase * 26; t < s.d - 7; t += 53.2) {
    const y = .42 * sin(t);
    c.fillStyle = '#333333';
    c.beginPath();
    c.arc(t, y, .37, 0, 2 * PI);
    c.fill();
    c.fillStyle = '#787878';
    c.beginPath();
    c.arc(t, y, .285, 0, 2 * PI);
    c.fill();
    c.fillStyle = '#454545';
    for (let j = -1; j < 2; j++) c.fillRect(t - .18, y + j * .135, .36, .069)
  }
  if (s.route.oneWay && !s.route.ring && s.w >= 9 && s.d > 32) {
    c.fillStyle = '#e7e5df';
    for (let t = s.d > 180 ? 42 : 23; t < s.d - 6; t += 57) {
      const Z = s.z + (s.Z - s.z) * t / s.d;
      const X = s.x + (s.X - s.x) * t / s.d;
      if (crossingNear(X, Z, 7)) continue;
      // Never inside a junction or across a street that joins at an angle.
      if ((s.gaps || []).some(([, a, b]) => t > a * s.d - 4 && t < b * s.d + 4)) continue;
      if ((s.others ||= hub.nearbyStreets(s)).size && inOther(s, X, Z)) continue;
      const n = min(4, s.route.lanes), last = t + 57 > s.d - 6 && s.d - t < 60, turns = last ? exits(s) : 2;
      for (let lane = 0; lane < n; lane++) {
        const y = ((lane + .5) / n - .5) * w;
        // Outer lanes also carry the turn on their side, where there is one.
        const turn = n > 1 && lane === 0 && turns & 1 ? -1 : lane === n - 1 && turns & 4 ? 1 : n === 1 && turns & 1 ? -1 : 0;
        c.save();
        c.translate(t, y);
        arrow(c, 1.05, turn && !(turns & 2) ? turn * 2 : turn);
        c.restore()
      }
    }
  }
  c.restore()
}

function inOther(s, X, Z) {
  for (const n of s.others) {
    const t = max(0, min(n.d, (X - n.x) * n.dx + (Z - n.z) * n.dz));
    if (hypot(X - n.x - n.dx * t, Z - n.z - n.dz * t) < hub.roadWidth(n) * .5 + 2) return true
  }
  return false
}

function groundDetails(c, x, z, detail) {
  hub.paintWaterfront(c, x, z);
  hub.paintArriete(c,x,z);

  for (const [X, Z, a, count] of parkingLots) {
    if (abs(X - x - 60) > 225 || abs(Z - z - 60) > 225) continue;
    c.save();
    c.translate(X, Z);
    c.rotate(a);
    c.fillStyle = '#606060';
    c.fillRect(0, -2.62, count * 2.65, 5.24);
    c.fillStyle = '#ece6d5';
    for (let i = 0; i <= count; i++) c.fillRect(i * 2.65, -2.6, .105, 5.2);
    c.restore()
  }
}

function paintParkedShadows(c, cars) {
  // Bays cut into the pavement, all of them before the first shadow.
  for (const car of cars) if (car.bay) {
    c.save();
    c.translate(car.x, car.z);
    c.rotate(car.a);
    c.fillStyle = '#626262';
    c.fillRect(-1.1, -2.76, 2.2, 5.52);
    c.fillStyle = '#d9d7ce';
    for (const z of [-2.76, 2.66]) c.fillRect(-1.05, z, 2.1, .1);
    c.restore()
  }
  for (const car of cars) {
    c.save();
    c.translate(car.x, car.z);
    c.rotate(car.a);
    for(const side of [-1,1]) for(const end of [-1,1]) {
      const X=side*.838, Z=end*car.length*.31;
      const foot=c.createRadialGradient(X,Z,.104,X,Z,.49);
      foot.addColorStop(0,'#0e1114d9');
      foot.addColorStop(.48,'#0e101454');
      foot.addColorStop(1,'#15151900');
      c.fillStyle=foot;
      c.fillRect(X-.5,Z-.5,1,1)
    }
    c.scale(1.37, car.length * .68);
    const shade = c.createRadialGradient(0, 0, .32, 0, 0, 1.12);
    shade.addColorStop(0, '#08090ae0');
    shade.addColorStop(.64, '#1114199c');
    shade.addColorStop(1, '#11141900');
    c.fillStyle = shade;
    c.fillRect(-1.15, -1.15, 2.3, 2.3);
    c.restore()
  }
}

const crossings = [];
function zebra(x, z, angle, width, stop = 0) {
  const crossing = { x, z, angle, width, stop };
  crossings.push(crossing);
  cover(x, z, x, z, 'crossings', crossing)
}

function crossingNear(x, z, d) {
  return pavement.get(key(x, z))?.crossings.some(p => hypot(x - p.x, z - p.z) < d)
}

zebra(-662.9, -1020, .07, 7.5);
zebra(-672.4, -1020.65, .07, 7.5);
zebra(-502, -380, .07, 8.5);
zebra(-512.7, -380.76, .07, 8.5);
zebra(-509, -274, .063, 8.66);
zebra(-520, -274.69, .063, 8.66);
zebra(-466, 102, -.28, 6.2);
function crossingSign(x, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  for (const [inset, color] of [
      [0, '#a32a25'],
      [22, '#f8f6ef']
    ]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(128, 4 + inset * 2);
    c.lineTo(3 + inset * 1.7, 231 - inset);
    c.lineTo(253 - inset * 1.7, 231 - inset);
    c.fill();
    c.beginPath();
    c.arc(128, 376, 121 - inset, 0, 2 * PI);
    c.fill()
  }
  c.fillStyle = '#1b1d1c';
  c.beginPath();
  c.moveTo(67, 182);
  c.quadraticCurveTo(128, 91, 189, 182);
  c.fill();
  c.font = 'bold 119px Arial';
  c.textAlign = 'center';
  c.fillText('20', 128, 416);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(.91, 1.82), new T.MeshBasicMaterial({
    map: texture,
    alphaTest: .5,
    side: T.DoubleSide
  }));
  sign.position.set(x, elevation(x, z) + 3.36, z + .13);
  scene.add(sign)
}

// Populate the open slopes as cells stream in. Avoid putting brush on streets.
function countryside(gx, gz, detail) {
  if (gx > -3850 && gz < 4800 && elevation(gx + 60, gz + 60) < 110) return;
  hub.seed = key(gx, gz) * 73 + 17;
  for (let i = 0; i < 42; i++) {
    const X = gx + 120 * rand(),
      Z = gz + 120 * rand(),
      h = elevation(X, Z);
    if (h < 6 || (nearest(X, Z)?.dist ?? 100) < 10 || !insideTown(X, Z)) continue;
    if (Z > 5820 && Z < 5920 && hub.puntaCarnero.compound(X,Z)) continue;
    const r = rand(),
      size = .6 + rand() * 1.25;
    if (r > .85 && h < 620) {
      grove(X, Z, false, h, detail)
    } else {
      shrub(X, h - .18, Z, size * 1.35, size, detail)
    }
    if (detail) {
      for (let j = 0; j < 7; j++) {
        const a = X + rand() * 8 - 4,
          b = Z + rand() * 8 - 4,
          y = elevation(a, b);
        tuft(a, y - .04, b, .26 + rand() * .36)
      }
    }
  }
}

export { laneGap, parkedCars, parked, parkingColors, parkingLots, parkingRow, roadWear, groundDetails, paintParkedShadows, crossings, zebra, crossingNear, crossingSign, countryside };
