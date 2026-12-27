import { hub } from '../core/hub.js';
import { PI, abs, atan2, bayRunway, cos, hypot, key, max, min, sin, tangerRunway } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { floorAt, freeSpot, solidBox, insideBuilding, insideRing, insideWorld, noObstacles, obstacleCell, overWater, resolveMove, solids } from '../core/roam.js';
import { deckHeight } from '../core/roadworks.js';
import { T, scene } from '../scene/world.js';
import { craftModel, prepare } from '../scene/craftmodels.js';
import { wake as shipWake } from '../districts/puertovivo.js';
import { lightGLSL } from '../scene/daylight.js';
import { hero, crewMesh, seatCrew, uploadCrew } from '../scene/crew.js';
import { thud } from '../scene/sfx.js';
import { berthOf, deckAt, heave, moor, updateShipping } from '../scene/shipping.js';
import { seaUniforms } from '../scene/sea.js';
import { drop, fields, liveries, lone, release, standing, updateAirfields } from '../scene/airfield.js';
import { bridgeAt, hitsBridge } from '../scene/overheads.js';
import { PLANES } from '../scene/airliners.js';
import { finish, look as lookOut, shades } from '../scene/fleetkit.js';

// Boats, aeroplanes and helicopters: everything that is not driven on a road.
// Each waits at its mooring or stand; the player takes it with the same key
// as a car and leaves it wherever they get out. While one is in use it is
// hub.craft and stands in for the car (hub.x, hub.z, hub.angle, hub.cy).
const toward = (v, to, step) => v < to ? min(to, v + step) : max(to, v - step);
const held = (...names) => names.some(k => hub.keys[k]) ? 1 : 0;
const notice = text => hub.teleportNotice?.(text);

// ---------------------------------------------------------------- models --
// Built in scene/craftbodies.js and scene/aircraft.js.
const PAINTS = { lancha: [0x24707a, 0x8f2f2a, 0x2b4a78, 0x3b3f42], avioneta: [0x1f5f86, 0xa8392c], motoagua: [0xd8392c, 0x1f6fb0, 0xe0a51e, 0x2f8f5a], velero: [0x27506e, 0x7a2430], patrullera: [0xffffff] };
hub.cutterModel = () => craftModel('patrullera', { crew: 0x24402f });
const KINDS = {
  semirrigida: { name: 'Semirrígida', boat: true, length: 9.4, wide: 2.9, top: 46, pull: 7.5, turn: .95, cam: [11.5, 4.3], seat: [0, 1.02, .98] },
  lancha: { name: 'Lancha', boat: true, length: 6.8, wide: 2.4, top: 32, pull: 5.2, turn: 1.15, cam: [9.5, 3.7], seat: [.45, .7, .14] },
  pesquero: { name: 'Remedios', boat: true, length: 10.6, wide: 3.5, top: 11, pull: 1.7, turn: .55, cam: [15, 6], seat: [0, 1.12, -1.3] },
  motoagua: { name: 'Moto de agua', boat: true, length: 3.4, wide: 1.2, closed: true, top: 29, pull: 8.5, turn: 1.75, lean: 1, cam: [6.8, 2.7], seat: [0, .88, .3] },
  velero: { name: 'Velero', boat: true, sail: true, length: 11.2, wide: 3.3, top: 9.5, pull: 1.6, turn: .62, cam: [19, 8], seat: [0, .88, 4.35] },
  patrullera: { name: 'Patrullera', boat: true, length: 14.4, wide: 4, top: 40, pull: 5.4, turn: .72, cam: [18, 7.5], seat: [.4, 3.37, .28], guard: 3 },
  // Aircraft. pull: thrust (m/s2), top and stall: m/s, bank: how far it rolls
  // and how fast, climb: how far the nose goes up, ceiling: metres, taxi: how
  // fast it turns on the ground, brake: m/s2. span also marks the big ones,
  // whose nose, tail and wing tips are watched.
  avioneta: { name: 'Avioneta', boat: false, length: 8, wide: 2.4, top: 98, stall: 27, cam: [13.5, 4.8], seat: [-.28, 1.12, -.35] },
  jet: { name: 'Avión de línea', boat: false, liner: true, length: PLANES.jet.length, wide: 4, span: PLANES.jet.span, high: 3.6, top: 145, stall: 60, pull: 3.3, bank: [.6, .75], climb: .24, ceiling: 900, taxi: .3, brake: 3.8, g: 19.6, cam: [46, 15], seat: [-.45, 3.2, -15.6], voice: 'jet', solid: true },
  prop: { name: 'Turbohélice de línea', boat: false, liner: true, length: PLANES.prop.length, wide: 3, span: PLANES.prop.span, high: 2.6, top: 112, stall: 45, pull: 3.6, bank: [.68, 1], climb: .26, ceiling: 800, taxi: .36, brake: 4.2, g: 19.6, cam: [35, 11.5], seat: [-.4, 2.1, -11], solid: true },
  caza: { name: 'Caza', boat: false, military: true, length: 16, wide: 2.4, span: 10.9, high: 2, top: 165, stall: 58, pull: 9, bank: [1.2, 2.4], climb: .8, ceiling: 1200, taxi: .55, brake: 5.6, g: 21, cam: [20, 6], seat: [0, 1.98, -3.62], voice: 'jet', guard: 4, nose: true, reheat: true, boost: 250, flaps: 30, bombs: { n: 14, every: .11, R: 11, side: 2.6 } },
  transporte: { name: 'Transporte militar', boat: false, military: true, length: 24.4, wide: 3, span: 25.9, high: 3, top: 116, stall: 41, pull: 3.7, bank: [.7, .95], climb: .27, ceiling: 800, taxi: .36, brake: 4.4, g: 19.6, cam: [33, 11.5], seat: [-.45, 2.0, -10.6], guard: 3, bombs: { n: 28, every: .13, R: 12, side: 4 }, solid: true },
  // Helicopters. top and rise in m/s.
  helicoptero: { name: 'Helicóptero de rescate', boat: false, heli: true, length: 10, wide: 2.4, top: 62, rise: 11, ceiling: 700, cam: [14, 6.2], seat: [-.36, .92, -1.06] },
  heli: { name: 'Helicóptero policial', boat: false, heli: true, length: 10, wide: 2.4, top: 66, rise: 12, ceiling: 700, cam: [14, 6.2], seat: [-.36, .92, -1.06], guard: 3 },
  gunship: { name: 'Helicóptero artillado', boat: false, heli: true, military: true, length: 10, wide: 2.8, top: 70, rise: 12, ceiling: 700, cam: [14, 6.2], seat: [-.36, .92, -1.06], guard: 4 }
};

// ---------------------------------------------------------------- places --
// Water with room for a hull, clear of quays, moles and ships.
function wet(X, Z) {
  if (!insideWorld(X, Z) || !overWater(X, Z)) return false;
  for (const o of solids.get(key(X, Z, obstacleCell)) || noObstacles)
    if (o.type !== 'water' && !(o.disabled && o.type !== 'ramp') && o.p.length && X >= o.left && X <= o.right && Z >= o.top && Z <= o.bottom && insideRing(X, Z, o.p)) return false;
  return true
}
const room = (X, Z, r) => wet(X, Z) && [0, 1, 2, 3, 4, 5, 6, 7].every(i => wet(X + r * cos(i * PI / 4), Z + r * sin(i * PI / 4)));
// Dry ground beside a point where a person can stand.
function ashore(X, Z, from, to) {
  for (let r = from; r <= to; r += .7) for (let i = 0; i < 20; i++) {
    const u = X + r * cos(i * PI / 10), v = Z + r * sin(i * PI / 10);
    if (overWater(u, v) || insideBuilding(u, v)) continue;
    const hit = resolveMove(u, v, 0, true, true);
    if (hit && hypot(hit.x - u, hit.z - v) < .6) return hit
  }
  return null
}
// The nearest berth to a wanted point: afloat, with land a step away.
function berth(X, Z, size = 3.6, taken = () => false) {
  for (let r = 0; r < 420; r += 5) for (let i = 0, n = max(1, Math.round(r * 1.1)); i < n; i++) {
    const u = X + r * cos(i * 2 * PI / n), v = Z + r * sin(i * 2 * PI / n);
    if (taken(u, v) || !room(u, v, size)) continue;
    const land = ashore(u, v, 4, 5 + size);
    if (!land) continue;
    // Lie along the shore, bow to the open side.
    const out = atan2(u - land.x, land.z - v);
    let best = null;
    for (const a of [out + PI / 2, out - PI / 2, out]) {
      let d = 0;
      while (d < 90 && wet(u + sin(a) * d, v - cos(a) * d)) d += 6;
      if (!best || d > best.d + 25) best = { a, d }
    }
    return { x: u, z: v, a: best.a, land }
  }
  return null
}
const onRunway = ([x, z, X, Z], along, side) => {
  const l = hypot(X - x, Z - z), u = (X - x) / l, v = (Z - z) / l;
  return { x: x + u * along - v * side, z: z + v * along + u * side, a: atan2(u, -v) }
};
const back = ([x, z, X, Z]) => [X, Z, x, z];
const STANDS = [
  ['semirrigida', 'Llano Amarillo', -330, -300], ['lancha', 'El Saladillo', -330, 1230], ['lancha', 'Getares', -330, 3560],
  ['lancha', 'El Rinconcillo', -120, -3500], ['semirrigida', 'La Atunara', 9330, -4650], ['lancha', 'Gibraltar', 7560, -1500],
  ['semirrigida', 'Tánger', 1850, 15850], ['lancha', 'Playa de Tánger', 2700, 16750], ['lancha', 'Malabata', 6050, 16100],
  ['pesquero', 'El Saladillo', -285, 1185, 6.5], ['motoagua', 'El Rinconcillo', -120, -3380], ['motoagua', 'Getares', -330, 3440], ['motoagua', 'Playa de Tánger', 2820, 16750],
  ['velero', 'El Saladillo', -300, 1330, 6], ['velero', 'Gibraltar', 7500, -1420, 6], ['patrullera', 'Puerto de Algeciras', -230, -420, 7],
  // The rescue helicopter at the hospital; the air force detachment at the
  // north-east corner of the apron of Gibraltar (invented). Taking anything
  // of theirs brings the army: see guard above.
  ['helicoptero', 'Hospital', { x: -372, z: 2011, a: .3 }], ['helicoptero', 'Aeropuerto de Tánger', { x: -7690, z: 22830, a: -1.6 }],
  ['caza', 'Destacamento aéreo', { x: 8680, z: -2515, a: PI }], ['transporte', 'Destacamento aéreo', { x: 8645, z: -2556, a: PI }], ['gunship', 'Destacamento aéreo', { x: 8614, z: -2496, a: PI }],
  ['avioneta', 'Aeropuerto de Gibraltar', onRunway(bayRunway, 45, -38)],
  ['avioneta', 'Aeropuerto de Tánger', onRunway(back(tangerRunway), 60, 38)]
];
const fleet = [];
const crowded = (length, but) => (x, z) => fleet.some(c => c !== but && c.kind.boat && hypot(c.x - x, c.z - z) < (c.kind.length + length) / 2 + 1.5);
let serial = 0;
const craftAt = (type, place, home) => ({ type, kind: KINDS[type], place, home, x: home.x, z: home.z, a: home.a, y: 0, v: 0, vy: 0, grounded: true, model: null, pitch: 0, roll: 0, rpm: 900, phase: serial * 1.7, paint: PAINTS[type]?.[serial++ % PAINTS[type].length] });
for (const [type, place, X, Z, size] of STANDS) {
  const kind = KINDS[type], home = kind.boat ? berth(X, Z, size, crowded(kind.length)) : { ...X };
  if (!home) { console.warn('no berth', place); continue }
  fleet.push(craftAt(type, place, home))
}

const riders = crewMesh(1);
riders.count = 1;
const wake = new T.Mesh(shipWake.geometry, shipWake.material.clone());
wake.material.vertexShader = shipWake.material.vertexShader.replace('mix(20.,58.,q.y)', 'mix(3.4,11.,q.y)').replace('250.*power', '44.*power');
Object.assign(wake.material.uniforms, { ...shipWake.material.uniforms, power: { value: 0 }, time: { value: 0 } });
// Foam: a churned streak behind the propellers and two crests that open out,
// broken up by smooth noise that stays put on the water as the boat goes on.
const foam = grain => `
  varying vec2 q;
  varying vec3 vStreetPos;
  uniform float power,time;
  ${lightGLSL.replace(/varying vec3 vStreetPos;/g, '')}
  float speck(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float foamy(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
    vec2 p=vStreetPos.xz*${grain.toFixed(2)};
    float n=foamy(p+time*.15)*.5+foamy(p*2.3-time*.1)*.3+foamy(p*5.1)*.2;
    float side=abs(q.x), fade=(1.-q.y)*(1.-q.y), start=smoothstep(0.,.03,q.y);
    float crest=smoothstep(.62,.86,side+(n-.5)*.14)*(1.-smoothstep(.88,1.,side+(n-.5)*.1));
    float core=1.-smoothstep(.1,.5+.1*q.y,side+(n-.5)*.22);
    float a=(crest*.75+core*.8)*fade*start*power;
    // Dense near the stern, thinning into lace.
    a*=smoothstep(.62*q.y+.08,.62*q.y+.42,n+.18*power);
    gl_FragColor=vec4(vec3(.88,.94,.95)*dayRel(),min(.9,a*1.25));
  }`;
wake.material.fragmentShader = foam(1.5);
shipWake.material.fragmentShader = foam(.42);
shipWake.material.needsUpdate = true;
wake.frustumCulled = wake.visible = false;
wake.renderOrder = 4;
scene.add(wake);

// Where the sea has waves these ribbons stay hidden: scene/sea.js draws the
// same foam on the water itself.
hub.cutterWake = () => {
  const m = new T.Mesh(wake.geometry, wake.material.clone());
  m.material.vertexShader = wake.material.vertexShader.replace('mix(3.4,11.,q.y)', 'mix(4.6,15.,q.y)');
  Object.assign(m.material.uniforms, { ...wake.material.uniforms, power: { value: 0 }, time: { value: 0 } });
  m.renderOrder = 4; m.frustumCulled = false;
  ribbons.push(m);
  hub.wakes?.push(() => {
    const g = m.parent;
    if (!m.visible || !g?.visible || !g.parent) return null;
    const p = m.material.uniforms.power.value, a = -g.rotation.y;
    return [g.position.x + sin(a) * m.position.z * -1, g.position.z + cos(a) * m.position.z, a, p, 44 * p, 4.6, 15]
  });
  return m
};
const ribbons = [wake, shipWake];
hub.wakes?.push(
  () => wake.visible ? [wake.position.x, wake.position.z, hub.angle, wake.material.uniforms.power.value, 44 * wake.material.uniforms.power.value, 3.4, 11] : null,
  () => { const p = shipWake.material.uniforms.power.value; return shipWake.visible ? [shipWake.position.x, shipWake.position.z, -shipWake.rotation.y, p, 250 * p, 20, 58] : null });
const showRibbons = () => { const on = !hub.waveHeight || hub.lite; for (const m of ribbons) m.material.visible = on };
function dress(c) {
  if (!c.model) {
    if (c.kind.liner) {
      // Drawn like the rest of the airport's, by its instanced model.
      c.model = new T.Group();
      c.model.add(c.skin = lone(c.type, c.coat ??= liveries[serial++ % liveries.length]));
      Object.assign(c.model.userData, { engines: [], parts: {}, lights: {}, wheels: [], paint: new T.Color() })
    } else c.model = craftModel(c.type, { paint: c.paint });
    c.model.rotation.order = 'YXZ';
    scene.add(c.model)
  }
  return c.model
}
// How the swell holds a hull: its height, and part of the slope from bow to
// stern and from side to side. Only part, so that nobody gets seasick.
const ride = { y: 0, pitch: 0, roll: 0 };
function float(x, z, a, k) {
  const u = sin(a), v = -cos(a), l = k.length * .36, w = k.wide * .45;
  const bow = heave(x + u * l, z + v * l), stern = heave(x - u * l, z - v * l), left = heave(x + v * w, z - u * w), right = heave(x - v * w, z + u * w);
  ride.y = (bow + stern + left + right) / 4;
  ride.pitch = max(-.12, min(.12, (bow - stern) / (2 * l) * .6));
  ride.roll = max(-.1, min(.1, (right - left) / (2 * w) * .45));
  return ride
}
function pose(c, t = 0) {
  if (!c.model) return;
  const bob = c.kind.boat ? sin(t * 1.4 + c.phase) : 0;
  const sea = c.kind.boat ? float(c.x, c.z, c.a, c.kind) : null;
  c.model.position.set(c.x, sea ? sea.y + .03 * bob : c.floor ?? elevation(c.x, c.z), c.z);
  c.model.rotation.set(.01 * bob + (sea ? sea.pitch : 0), -c.a, sea ? sea.roll + .02 * sin(t * 1.1 + c.phase) : 0)
}

// What an aircraft can rest on above the ground or the sea: a ship or a bridge.
const platform = (x, z, y) => {
  const ship = deckAt(x, z, y), bridge = bridgeAt(x, z, y);
  return ship && (!bridge || ship.top > bridge.top) ? ship : bridge
};

// ---------------------------------------------------------------- taking --
// The craft a person at (px, pz) can reach.
hub.nearCraft = (px, pz) => {
  let best = null;
  for (const c of [...fleet, ...liners()]) {
    if (c === hub.craft) continue;
    const dx = px - c.x, dz = pz - c.z, d = hypot(max(0, abs(dx * cos(c.a) + dz * sin(c.a)) - c.kind.wide / 2), max(0, abs(dz * cos(c.a) - dx * sin(c.a)) - c.kind.length / 2));
    if (d < (c.kind.boat ? 7 : 3) && (!best || d < best.d)) best = { car: c, d, src: 'craft' }
  }
  return best
};
// The airliners standing at both airports, as something that can be boarded.
const liners = () => standing().map(p => {
  const c = p.craft ??= { ...craftAt(p.type, p.x > 0 ? 'Aeropuerto de Gibraltar' : 'Aeropuerto de Tánger', p), coat: p.coat, plane: p, borrowed: true };
  c.x = p.x; c.z = p.z; c.a = p.a;
  return c
});
hub.boardCraft = c => {
  if (c.plane) { c.home = { x: c.x, z: c.z, a: c.a }; release(c.plane); c.plane = null; fleet.push(c) }
  if (c.body) { drop(c.body); c.body = null }
  const model = dress(c);
  hub.craft = c;
  hub.x = c.x; hub.z = c.z; hub.angle = c.a;
  hub.vehicleType = c.type;
  hub.hover = null;
  if (hub.carSkin) hub.car.remove(hub.carSkin);
  hub.carSkin = model;
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);
  hub.car.add(model);
  model.add(riders);
  seatCrew(riders, 0, null, c.kind.seat, hero());
  uploadCrew(riders);
  hub.car.scale.set(1, 1, 1);
  if (hub.view > 1) hub.view = 0;
  hub.carPassage = null;
  c.y = c.kind.boat ? 0 : c.floor ?? elevation(c.x, c.z);
  c.v = c.slide = c.spin = c.vy = c.power = c.pitch = c.roll = c.back = c.trim = 0;
  c.turnback = 0; c.lost = false; c.aboard = null;
  c.grounded = true;
  hub.cy = c.y;
  notice(c.kind.name + ' · ' + c.place);
  // Somebody else's, and watched over: the alarm goes at once.
  if (c.kind.guard && !c.taken) {
    c.taken = true;
    const P = hub.police;
    if (P && !P.off && !hub.story?.active && P.stars < c.kind.guard) { P.setStars(c.kind.guard); notice(c.kind.military ? 'Salta la alarma del destacamento' : 'La policía te ha visto llevártelo') }
  }
};
// A unit of the police or the army that flies or floats, taken by the player,
// is flown and sailed like the rest.
hub.adoptCraft = (type, x, z, a) => {
  const c = craftAt(type, '', { x, z, a });
  c.taken = c.loose = true;
  fleet.push(c);
  return c
};
function discard(c) {
  const i = fleet.indexOf(c);
  if (i >= 0) fleet.splice(i, 1);
  if (c.body) { drop(c.body); c.body = null }
  if (!c.model) return;
  c.model.removeFromParent();
  c.model.traverse(o => { if (o.material && !c.skin) for (const m of [o.material].flat()) if (!m.uniforms?.sheet) m.dispose() });
  if (c.skin) c.skin.dispose();
  c.model = null
}
hub.discardCraft = discard;
// Out of the craft for good: another vehicle takes over. It goes home, or
// stays where it was left (leaveCraft).
hub.dropCraft = (at = null) => {
  const c = hub.craft;
  if (!c) return;
  hub.craft = null;
  hub.cy = null;
  hub.airborne = false;
  wake.visible = false;
  c.model.remove(riders);
  hub.car.remove(c.model);
  if (hub.carSkin === c.model) hub.carSkin = null;
  scene.add(c.model);
  if (c.lost && (c.loose || c.borrowed)) return discard(c);
  moveTo(c, at)
};
// Leave it at a place where it can be used again, or send it home.
function moveTo(c, at) {
  // On the deck of a ship it stays, and goes where the ship goes.
  const deck = !c.kind.boat && (at && c.grounded && moor(c, at.x, at.z, at.a, c.y) || c.aboard);
  const bridge = !c.kind.boat && !deck && at && c.grounded && bridgeAt(at.x, at.z, c.y);
  const ok = deck || bridge || at && (c.kind.boat ? room(at.x, at.z, 2) : !overWater(at.x, at.z) && c.grounded);
  const p = deck ? berthOf(deck) : ok ? at : c.home;
  c.floor = deck ? p.y : bridge ? bridge.top : ok && c.kind.heli && c.y > elevation(at.x, at.z) + 1 ? c.y : null;
  c.x = p.x; c.z = p.z; c.a = p.a;
  c.pitch = c.roll = 0;
  pose(c);
  if (c.kind.boat) return;
  shut(c);
  if (c.kind.solid && !c.body && !deck && !bridge) c.body = solidBox(c.x, c.z, c.kind.wide, c.kind.length * .94, c.a, 'wall')
}
hub.leaveCraft = moveTo;
// Standing still: wheels down, no flame.
function shut(c) { const P = c.model?.userData.parts; if (!P) return; if (P.gear) P.gear.visible = true; if (P.flame) P.flame.visible = false; if (P.burn) P.burn.visible = false; c.burn = 0; c.skin?.userData.wheels(true) }
// R: back to the berth, with the player still on board.
hub.resetCraft = () => {
  const c = hub.craft;
  c.x = c.home.x; c.z = c.home.z; c.a = c.home.a; c.floor = c.aboard = null;
  hub.speed = hub.steer = hub.orbit = 0;
  hub.boardCraft(c);
  hub.camAngle = hub.angle;
  hub.lastChunk = null
};
// Where to step off: the shore if it is close, otherwise over the side.
hub.craftExit = () => {
  const c = hub.craft, side = c.kind.wide / 2 + .8;
  // On a roof or a deck there is only that to step on to.
  const deck = !c.kind.boat && platform(hub.x, hub.z, c.y);
  if (deck || c.kind.heli && c.y > elevation(hub.x, hub.z) + 1) {
    const at = (r, b) => ({ x: hub.x + r * cos(b), z: hub.z + r * sin(b), y: c.y, track: null });
    if (deck) for (const r of [side, side + 1.5, 1]) for (const b of [PI, 0, PI / 2, -PI / 2]) { const q = at(r, hub.angle + b), on = platform(q.x, q.z, c.y); if (on && on.top - c.y < .7 && c.y - on.top < 1.2 && !insideBuilding(q.x, q.z, c.y)) return { ...q, y: on.top, track: on.track || null } }
    return at(side, hub.angle + PI)
  }
  const spots = [ashore(hub.x, hub.z, side, c.kind.boat ? 6 + c.kind.wide : 5)];
  for (const s of [-1, 1]) spots.push({ x: hub.x + s * side * cos(hub.angle), z: hub.z + s * side * sin(hub.angle) });
  const p = c.kind.boat ? spots.find(q => q && (q === spots[0] || wet(q.x, q.z))) : spots[0];
  return p && { x: p.x, z: p.z, track: null }
};

// --------------------------------------------------------------- driving --
let clock = 0;
function look(dt) {
  if (hub.keys.w || hub.keys.a || hub.keys.d) hub.overview = null;
  const to = hub.overview ?? hub.angle + hub.orbit, d = atan2(sin(to - hub.camAngle), cos(to - hub.camAngle));
  hub.camAngle += d * min(1, dt * 5);
  hub.moved += abs(hub.speed) * dt
}
function sail(c, dt) {
  const k = c.kind, gas = held('w', 'arrowup') - held('s', 'arrowdown'), helm = held('d', 'arrowright') - held('a', 'arrowleft');
  hub.steer += (helm - hub.steer) * min(1, dt * 4);
  if (k.sail) breeze(c, dt, gas);
  // Drag grows with speed, so the pull fades out at the top.
  const drag = k.sail ? 0 : k.pull * c.v * abs(c.v) / (k.top * k.top) + c.v * .06;
  if (!k.sail) c.v += ((gas > 0 ? k.pull + k.top * .06 : gas * k.pull * (c.v > 0 ? .8 : .3)) - drag - (hub.keys[' '] ? c.v * .5 : 0)) * dt;
  if (!gas && !k.sail && abs(c.v) < .15) c.v = 0;
  // The stern swings out: the hull keeps part of its old course.
  const grip = min(1, abs(c.v) / 7), rate = hub.steer * k.turn * grip * (1 - .45 * min(1, abs(c.v) / k.top)) * (c.v < 0 ? -1 : 1);
  c.spin += (rate - c.spin) * min(1, dt * 3);
  hub.angle += c.spin * dt;
  c.slide += c.spin * c.v * dt * .8;
  c.slide *= Math.exp(-dt * 1.7);
  const a = hub.angle, X = hub.x + (sin(a) * c.v - cos(a) * c.slide) * dt, Z = hub.z - (cos(a) * c.v + sin(a) * c.slide) * dt;
  const l = k.length / 2 - .3, w = k.wide / 2 - (k.length > 10 ? .4 : 0);
  const fits = (x, z, a) => [[0, -l], [w, -l * .4], [-w, -l * .4], [w, l], [-w, l]].every(([u, v]) => wet(x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)));
  if (fits(X, Z, a)) { hub.x = X; hub.z = Z; c.stuck = 0 }
  else {
    if (abs(c.v) > 6) { thud(); hub.story?.hit?.(abs(c.v)); if (abs(c.v) > 16) hub.police?.hurt?.(Math.round(abs(c.v) - 12)) }
    // Bounce off and swing the bow towards open water.
    c.v *= -.25; c.slide = 0; hub.angle -= c.spin * dt; c.spin = 0;
    c.stuck = (c.stuck || 0) + 1;
    for (let r = .3; r < 7; r += .5) {
      const out = Array.from({ length: 16 }, (_, i) => [hub.x + r * cos(i * PI / 8), hub.z + r * sin(i * PI / 8)]).find(q => fits(q[0], q[1], hub.angle));
      if (out) { const s = min(1, (r > 1 ? 2 : 20) * dt / r); hub.x += (out[0] - hub.x) * s; hub.z += (out[1] - hub.z) * s; break }
    }
  }
  hub.speed = c.v;
  const plane = k.sail ? 0 : min(1, max(0, c.v / k.top)), chop = min(1, abs(c.v) / 14);
  const sea = float(hub.x, hub.z, hub.angle, k);
  c.y = sea.y + .16 * plane + sin(clock * 1.5) * .03 + chop * sin(clock * 7.3) * .05 + chop * sin(clock * 4.1 + 1) * .06;
  c.pitch += ((.13 * plane * (1.35 - plane) * (gas > 0 ? 1.6 : 1) + chop * .018 * sin(clock * 6.2)) + sea.pitch - c.pitch) * min(1, dt * 4);
  c.roll += (-c.spin * plane * .38 * (k.lean ? .85 : 1) + (c.heel || 0) + .02 * sin(clock * 1.2) + sea.roll - c.roll) * min(1, dt * 4);
  c.rpm = k.sail ? 1100 : (k.lean ? 1500 : 900) + 4700 * min(1, abs(c.v) / k.top * .75 + (gas ? .25 : 0));
  hub.near = null
}

// Under sail. W hoists and trims, S lets out and comes down; what the sails
// give depends on the angle to the wind, nothing at all close to it. With the
// sails down W runs the little engine, enough for a harbour.
const BLOWS = { levante: [PI * 1.5, 11.5], poniente: [PI * .5, 10.5], lluvia: [PI * .7, 9] };
function breeze(c, dt, gas) {
  const [to, force] = BLOWS[hub.weather?.kind] || [PI * .6, 7.5];
  c.trim = max(0, min(1, c.trim + gas * dt * .3));
  // off: angle between the bow and where the wind comes from; side: which tack.
  const rel = atan2(sin(to + PI - hub.angle), cos(to + PI - hub.angle)), off = abs(rel), side = rel > 0 ? 1 : -1;
  const q = max(0, min(1, (off - .55) / .75)), drive = q * q * (3 - 2 * q) * (off > 2.2 ? 1 - .32 * (off - 2.2) / .94 : 1);
  const want = c.kind.top * drive * force / 11.5 * c.trim, motor = gas > 0 ? 3.2 : gas < 0 && c.trim <= .01 ? -1.6 : 0;
  const goal = want > abs(motor) ? want : motor;
  c.motor = goal === motor && motor !== 0;
  c.v += (goal - c.v) * min(1, dt * (hub.keys[' '] ? .9 : abs(goal) > abs(c.v) ? .28 : .16));
  if (hub.keys[' ']) c.v *= Math.exp(-dt * .8);
  // Heeling away from the wind; the boom goes to the other side of it.
  c.heel = side * .26 * c.trim * force / 11.5 * max(.15, sin(min(off, PI))) ;
  c.boom = (c.boom ?? 0) + (-side * min(1.3, max(.12, (off - .5) * .55)) - (c.boom ?? 0)) * min(1, dt * 2)
}
const G = 9.8, CEILING = 620;
function crash(c, hard) {
  const X = hub.x, Z = hub.z, y = c.y;
  c.v = c.vy = hub.speed = 0;
  c.lost = true;
  if (hard) {
    hub.explode?.(X, y + 1, Z, 7, null, 90);
    hub.police?.hurt?.(100)
  }
  if (hard && (hub.police?.hp ?? 1) <= 0) return;
  // Afloat or thrown clear: the player goes on without the aircraft.
  hub.abandonCraft?.();
  notice(hard ? 'Has perdido la aeronave' : 'Has caído al agua')
}
function fly(c, dt) {
  const k = c.kind, ground = max(0, groundAt(hub.x, hub.z));
  const gas = held('w') - held('s'), nose = held('e', 'arrowdown') - held('q', 'arrowup');
  const pull = k.pull ?? 7.6, [bank, snap] = k.bank ?? [.85, 2], heavy = !!k.span;
  let turn = held('d', 'arrowright') - held('a', 'arrowleft');
  if (!c.grounded) turn = homeward(c, turn, dt);
  // Afterburner while shift is held; it cuts out at the edge of the map.
  const lit = k.boost && hub.keys.shift && !c.turnback && c.power > .3 && !hub.keys[' '];
  c.burn = toward(c.burn || 0, lit ? 1 : 0, dt * (lit ? 2.5 : 1.8));
  c.power = max(0, min(1, c.power + (lit ? 1 : gas) * dt * (k.flaps && gas < 0 && !lit ? 1.6 : .7)));
  hub.steer += (turn - hub.steer) * min(1, dt * 3);
  const lift = min(1, (c.v / k.stall) ** 2);
  // In the air the space bar is the air brake. The fighter's is strong, half
  // as much comes out with the throttle back, and it eases off near the stall.
  const flap = c.grounded ? 0 : k.flaps ? k.flaps * (hub.keys[' '] ? 1 : gas < 0 ? .5 : 0) * max(0, min(1, (c.v - k.stall * 1.1) / 18)) : heavy && hub.keys[' '] ? 5 : 0;
  const top = k.top + ((k.boost || k.top) - k.top) * c.burn, push = pull * (1 + 1.2 * c.burn);
  c.v += (push * c.power - push * (c.v / top) ** 2 - .15 - G * (k.reheat ? .3 : .55) * sin(c.pitch) * (c.grounded ? 0 : 1) - flap) * dt;
  if (c.grounded) c.v = toward(c.v, 0, dt * (hub.keys[' '] || gas < 0 && !c.power ? k.brake ?? 9 : heavy ? .2 : .5));
  c.v = max(0, c.v);
  // Pushed back off the stand, at a walk.
  c.back = toward(c.back, c.grounded && gas < 0 && !c.power && c.v < .05 ? -3.2 : 0, dt * 2);
  // The nose follows the stick and comes back level when let go. Below
  // flying speed it drops, whatever the pilot does.
  const want = c.grounded ? (nose > 0 && c.v > k.stall * .85 ? .16 : 0) : nose * (k.climb && nose > 0 ? k.climb : k.reheat ? .6 : heavy ? .26 : .42) - (1 - lift) * .55;
  c.pitch += (want - c.pitch) * min(1, dt * (nose || lift < 1 ? (heavy && !k.reheat ? .9 : 1.5) : .9));
  c.roll += ((c.grounded ? 0 : -hub.steer * bank) - c.roll) * min(1, dt * snap);
  const going = c.v + c.back;
  hub.angle += (c.grounded ? hub.steer * max(-1, min(1, going / 6)) * (k.taxi ?? .7) * (c.v > 30 ? .36 : c.v > 14 && heavy ? .6 : 1) : -Math.tan(c.roll) * (k.g ?? 19.5) / max(24, c.v)) * dt;
  const climb = c.v * sin(c.pitch) - (1 - lift) * 13;
  c.vy += (climb - c.vy) * min(1, dt * 2.2);
  // Air cushions the last metres, unless it is diving.
  if (!c.grounded && lift > .8 && c.pitch > -.32) c.vy = max(c.vy, -3 - (c.y - ground) * .7);
  const step = going * cos(c.pitch) * dt;
  let X = hub.x + sin(hub.angle) * step, Z = hub.z - cos(hub.angle) * step;
  if (!insideWorld(X, Z)) { X = hub.x; Z = hub.z }
  // Wing tips, nose and tail of the big ones against the buildings.
  if (heavy && touches(k, X, Z, c.y + k.high)) {
    if (c.v > 22 || !c.grounded) return crash(c, true);
    X = hub.x; Z = hub.z; c.v = 0; c.back = 0
  }
  // Bridges: into the deck, a pier or the parapet. Under them there is room.
  if (hitsBridge(hub.x, c.y, hub.z, X, c.y + (c.grounded ? 0 : c.vy * dt), Z, { a: hub.angle, l: k.length * .45, w: (k.span || 10) * .47, h: k.high || 2.2, pitch: c.pitch, roll: c.roll })) {
    if (c.v > 22 || !c.grounded) return crash(c, true);
    X = hub.x; Z = hub.z; c.v = 0; c.back = 0
  }
  const under = platform(X, Z, c.y);
  if (c.grounded && (under || platform(hub.x, hub.z, c.y))) {
    // Rolling on a deck, up to what stands on it or off its edge.
    const nose = k.length * .4 * (going < 0 ? -1 : 1);
    if (insideBuilding(X + sin(hub.angle) * nose, Z - cos(hub.angle) * nose, c.y)) { if (c.v > 22) return crash(c, true); c.v = 0; c.back = 0 }
    else { hub.x = X; hub.z = Z; if (under) c.y = under.top; else { c.grounded = false; c.vy = 0 } }
    if (c.grounded && (c.pitch > .05 && lift > .85 || c.v > k.stall * 1.5)) { c.grounded = false; c.vy = 1.5; c.y += .05 }
  } else if (c.grounded) {
    const hit = resolveMove(X, Z, hub.angle, false, false, null, 0);
    if (!hit) {
      if (overWater(X, Z)) { if (c.v > 6) { hub.x = X; hub.z = Z } return c.v > 6 ? crash(c, false) : void (c.v = hub.speed = 0) }
      c.v = 0
    } else {
      if (hit.contact && c.v > 22) return crash(c, true);
      if (hit.contact) c.v *= .4;
      hub.x = hit.x; hub.z = hit.z
    }
    const now = groundAt(hub.x, hub.z);
    if (c.v && dt) c.used = (c.used || 0) + c.v * dt; else c.used = 0;
    c.y = now;
    if (c.pitch > .05 && lift > .85 || c.v > k.stall * 1.5) { c.grounded = false; c.vy = 1.5; c.y += .05; c.run = c.used }
  } else {
    hub.x = X; hub.z = Z;
    c.y = min(k.ceiling ?? CEILING, c.y + c.vy * dt);
    const floor = under ? under.top : max(0, groundAt(X, Z));
    if (insideBuilding(X, Z, c.y) || insideBuilding(X, Z, c.y + 1.6)) return crash(c, true);
    if (c.y <= floor) {
      c.y = floor;
      if (!under && overWater(X, Z)) return crash(c, c.vy < -14);
      const rise = under ? 0 : (groundAt(X + sin(hub.angle) * 6, Z - cos(hub.angle) * 6) - floor) / 6 * c.v;
      if (c.vy - max(0, rise) < -9 || abs(c.roll) > .6) return crash(c, true);
      if (c.vy < -3.5) { thud(); hub.police?.hurt?.(Math.round(-c.vy * 2)) }
      c.grounded = true; c.vy = 0; c.used = 0
    }
  }
  hub.speed = going;
  c.rpm = k.voice === 'jet' ? 2600 + 4200 * c.power : (heavy ? 1700 : 1100) + 2300 * c.power;
  const P = c.model.userData.parts, high = c.y - ground;
  for (const name of ['prop', 'prop2']) if (P[name]) P[name].rotation.z += dt * (9 + 60 * c.power);
  if (P.gear && P.gear.visible !== (high<28)) { hub.emit('gearMove'); P.gear.visible = high<28 }
  c.skin?.userData.wheels(high < 45);
  if (P.burn) { P.burn.visible = c.burn > .02; P.burn.scale.set(1, 1, c.burn * (.93 + .07 * sin(clock * 83))) }
  if (P.flame) { P.flame.visible = c.power > .82 && !(c.burn > .5); P.flame.scale.set(1, 1, (c.power - .6) * 2.6 * (.86 + .14 * sin(clock * 70))) }
  hub.near = null
}
// The map ends in the open: an aircraft that is about to leave it is brought
// round, whatever the stick says, and handed back once it points inwards.
function homeward(c, turn, dt) {
  const a = hub.angle, reach = 160 + c.v * 3.2, out = (b, d) => !insideWorld(hub.x + sin(b) * d, hub.z - cos(b) * d);
  if (!c.turnback) {
    if (!out(a, reach)) return turn;
    const left = [.5, 1, 1.5].filter(q => out(a - q, reach * 1.4)).length, right = [.5, 1, 1.5].filter(q => out(a + q, reach * 1.4)).length;
    c.turnback = left < right ? -1 : 1;
    notice('Fin del mapa · Virando de vuelta')
  } else if (!out(a, reach * 1.8) && !out(a + c.turnback * .3, reach * 1.5)) { c.turnback = 0; return turn }
  // Tighter than it could by itself, so that it never reaches the line.
  hub.angle += c.turnback * .35 * dt;
  return c.turnback
}
function touches(k, X, Z, y) {
  const a = hub.angle, u = cos(a), v = sin(a), l = k.length * .45, w = k.span * .47;
  return [[0, -l], [0, l], [w, 0], [-w, 0]].some(([p, q]) => insideBuilding(X + p * u - q * v, Z + p * v + q * u, y))
}
// A helicopter: E and Q lift and lower it, W and S tip it forwards and back,
// A and D turn the tail. Left alone it levels out and comes to a hover.
function hover(c, dt) {
  const k = c.kind, fwd = held('w', 'arrowup') - held('s', 'arrowdown'), up = held('e') - held('q');
  let turn = held('d', 'arrowright') - held('a', 'arrowleft');
  c.power = min(1, c.power + dt * .45);
  if (!c.grounded && c.v > 12) turn = homeward(c, turn, dt);
  hub.steer += (turn - hub.steer) * min(1, dt * 4);
  const flying = !c.grounded, tip = flying ? fwd ? -fwd * .34 : max(-.2, min(.2, c.v * .022)) : 0;
  c.pitch += (tip - c.pitch) * min(1, dt * 2);
  c.spin += (hub.steer * 1.25 * (flying ? 1 : 0) - c.spin) * min(1, dt * 3);
  hub.angle += c.spin * dt;
  // The rotor pulls where it leans; the air holds it back.
  if (flying) {
    c.v += (-c.pitch * G * 1.75 - c.v * abs(c.v) * .34 * G * 1.75 / (k.top * k.top)) * dt;
    c.v = max(-14, c.v);
    c.slide += c.spin * c.v * dt * .75; c.slide *= Math.exp(-dt * 1.1)
  } else { c.v = toward(c.v, 0, dt * 8); c.slide = 0 }
  c.roll += (-hub.steer * min(1, abs(c.v) / 30) * .5 + c.slide * .006 - c.roll) * min(1, dt * 2.4);
  const lift = c.power > .75 ? up * k.rise * (up < 0 && c.y - (platform(hub.x, hub.z, c.y)?.top ?? max(0, groundAt(hub.x, hub.z))) < 9 ? .4 : 1) : min(0, up) * k.rise;
  c.vy += (lift - c.vy) * min(1, dt * 1.9);
  const a = hub.angle, X = hub.x + (sin(a) * c.v - cos(a) * c.slide) * dt, Z = hub.z - (cos(a) * c.v + sin(a) * c.slide) * dt;
  const blocked = (x, z, y) => !insideWorld(x, z) || [0, 1, 2, 3].some(i => insideBuilding(x + 2 * cos(a + i * PI / 2), z + 2 * sin(a + i * PI / 2), y));
  const at = { a, l: k.length * .4, w: 1.6, h: 2.9, rail: false };
  if (blocked(X, Z, c.y + .3) || hitsBridge(hub.x, c.y, hub.z, X, c.y, Z, at)) {
    if (hypot(c.v, c.slide) > 17) return crash(c, true);
    if (abs(c.v) > 4) thud();
    c.v *= -.3; c.slide *= -.3
  } else { hub.x = X; hub.z = Z }
  const deck = platform(hub.x, hub.z, c.y), sea = !deck && overWater(hub.x, hub.z), floor = deck ? deck.top : sea ? 1.6 : groundAt(hub.x, hub.z);
  let y = min(k.ceiling, c.y + c.vy * dt);
  // Up against the underside of a bridge.
  if (c.vy > 0 && hitsBridge(hub.x, c.y, hub.z, hub.x, y, hub.z, at)) { if (c.vy > 2) thud(); y = c.y; c.vy = 0 }
  // Down on a roof as on the ground.
  const roof = c.vy <= 0 && y > floor && blocked(hub.x, hub.z, y - .05);
  if (y <= floor || roof) {
    if (c.vy < -9 || hypot(c.v, c.slide) > 20) return crash(c, true);
    if (y <= floor) y = floor; else y = c.y;
    if (c.vy < 0) c.vy = 0;
    if (!sea && c.vy <= 0 && up <= 0) c.grounded = true
  }
  if (c.vy > .4) { c.grounded = false; c.floor = null }
  c.y = y;
  hub.speed = c.v;
  c.rpm = 1500 + 1250 * c.power + 260 * (up > 0 ? 1 : 0) + 3 * abs(c.v);
  const P = c.model.userData.parts;
  P.rotor.rotation.y += dt * 30 * c.power; P.fan.rotation.x += dt * 34 * c.power;
  hub.near = null
}
const groundAt = (X, Z) => overWater(X, Z) ? 0 : floorAt(X, Z, deckHeight(X, Z, null));
// Foam from amidships back, wider and longer with speed.
function trail(c) {
  wake.visible = c.v > 1.5;
  wake.material.uniforms.power.value = min(1, max(0, c.v / 22));
  wake.material.uniforms.time.value = clock % 100;
  const wide = min(1.6, max(.45, c.kind.wide / 2.6));
  wake.scale.set(wide, 1, max(.6, wide));
  wake.position.set(hub.x + sin(hub.angle) * .8, .2, hub.z - cos(hub.angle) * .8);
  wake.rotation.y = -hub.angle
}
hub.craftStep = dt => {
  const c = hub.craft;
  clock += dt;
  c.kind.boat ? sail(c, dt) : c.kind.heli ? hover(c, dt) : fly(c, dt);
  if (hub.craft !== c) return;
  hub.cy = c.y;
  hub.airborne = true;
  c.x = hub.x; c.z = hub.z; c.a = hub.angle;
  if (c.kind.boat) trail(c);
  look(dt)
};
const BANDS = [[6200, 'Bahía de Algeciras'], [13600, 'Estrecho de Gibraltar'], [99999, 'Bahía de Tánger']];
hub.seaName = (X, Z) => X > 8900 && Z < 5000 ? 'Mar de Alborán' : BANDS.find(b => Z < b[0])[1];

// ----------------------------------------------------------------- ferry --
// The regular line: walk or drive to the door of either terminal.
const PRICE = 40, ports = [
  { name: 'Algeciras', x: -94, z: 37, to: 1 }, { name: 'Tánger Ville', x: 1985, z: 15625, to: 0 }];
const curtain = document.createElement('div');
curtain.id = 'curtain';
curtain.innerHTML = '<h1></h1><p></p>';
document.body.append(curtain);
let inside = null, trip = false;
function crossing(from) {
  const to = ports[from.to];
  if (hub.action.cash < PRICE) return notice('El billete cuesta ' + PRICE + ' €');
  hub.action.cash -= PRICE;
  trip = true;
  hub.keys = {}; hub.speed = 0;
  curtain.children[0].textContent = from.name + ' – ' + to.name;
  curtain.children[1].textContent = 'Una hora de travesía';
  curtain.classList.add('on');
  hub.emit?.('ferry', { from: from.name, to: to.name });
  setTimeout(() => {
    if (hub.walker) {
      const p = freeSpot(to.x, to.z, 0, true);
      if (p) hub.teleport(p)
    } else hub.spawn(to.x, to.z, undefined, undefined, true);
    hub.setHour?.(hub.clock.hour + 1);
    inside = to;
    hub.lastChunk = null;
    hub.invalidate();
    setTimeout(() => { curtain.classList.remove('on'); trip = false; notice(to.name) }, 2600)
  }, 900)
}
function terminals() {
  if (trip || hub.flight || hub.mode || hub.craft || !hub.story?.ask || hub.action?.interior.position) return;
  const p = hub.walker || hub, near = ports.find(q => hypot(p.x - q.x, p.z - q.z) < (q === inside ? 26 : 13));
  if (!near) { inside = null; return }
  if (near === inside || hub.police?.stars || hub.story.active || abs(hub.speed) > 4) return;
  inside = near;
  const to = ports[near.to];
  hub.story.ask('Terminal de ferris', 'Ferri a ' + to.name, 'Sale en unos minutos. Puedes embarcar a pie o con el coche.', [
    ['Embarcar', () => crossing(near), PRICE + ' €'], ['Quedarse en ' + near.name, null]])
}

// ------------------------------------------------------------ each frame --
// The ships of the bay and the aircraft of both airports go first: they share
// lamps and wakes (scene/fleetkit.js), which are sent off together.
let since = 0;
function neighbours(dt) {
  since += dt;
  lookOut();
  const ships = updateShipping(dt), planes = updateAirfields(dt);
  finish(since);
  return ships || planes
}
prepare(new Set(Object.keys(KINDS).filter(t => !KINDS[t].liner)));
hub.updateCraft = dt => {
  const others = neighbours(dt);
  // What was left on a ship sails with it.
  if (hub.craft && hub.walker && !hub.craft.kind.boat && !hub.craft.aboard) moor(hub.craft, hub.x, hub.z, hub.angle, hub.craft.y);
  for (const c of fleet) if (c.aboard) {
    if (c === hub.craft && !hub.walker) { c.aboard = null; continue }
    // Gone down with the ship: the next one waits at home.
    if (c.aboard.s.wreck && c.aboard.s.roll && abs(c.aboard.s.roll) > .16) { c.aboard = null; if (c === hub.craft) hub.shedCraft(); hub.leaveCraft(c, null); continue }
    const p = berthOf(c.aboard);
    c.x = p.x; c.z = p.z; c.a = p.a; c.y = c.floor = p.y;
    if (c === hub.craft) { hub.x = p.x; hub.z = p.z; hub.angle = p.a; hub.cy = p.y }
  }
  showRibbons();
  terminals();
  const p = hub.flight ? hub.camera.position : hub.walker || hub;
  let near = false, fresh = true;
  if (!hub.craft || hub.walker) clock += dt;
  for (const c of [...fleet]) {
    const own = c === hub.craft, d = hypot(c.x - p.x, c.z - p.z), reach = c.kind.span ? 2600 : 900;
    // What was borrowed or handed over does not lie about for ever.
    if (!own && (c.borrowed || c.loose && !c.made) && d > 1800) { discard(c); continue }
    if (!own && d < reach * .8 && !c.model && fresh) { dress(c); fresh = false }
    if (c.model) c.model.visible = own ? c.model.visible : d < reach;
    if (c.model && !c.kind.boat && d < 700) { const y = own ? c.y : c.floor ?? elevation(c.x, c.z), g = max(0, elevation(c.x, c.z)), h = max(0, y - g); if (h < 60) shades.add(c.x + h * .5, g + .09, c.z - h * .4, c.a, c.kind.span ?? 9, c.kind.length, .4 / (1 + h * .06), 0) }
    if (!own && d < 300) { pose(c, clock); near = true }
  }
  for (const c of fleet) if (c.kind.sail && c.model) sails(c);
  const c = hub.craft;
  riders.visible = !!c && !hub.walker;
  if (c) {
    // The outboards turn with the helm; the lights come on at dusk.
    for (const e of c.model.userData.engines || []) e.rotation.y = hub.walker ? 0 : -hub.steer * .45;
    c.model.userData.lights.w = hub.walker ? 0 : hub.sunUniforms.lampK.value
  }
  if (c && c.kind.boat) {
    if (hub.walker) { c.v = 0; c.rpm = 900; const sea = float(c.x, c.z, c.a, c.kind); c.y = sea.y + .03 * sin(clock * 1.4); c.pitch = sea.pitch; c.roll = sea.roll + .02 * sin(clock * 1.1); hub.cy = c.y }
    trail(c)
  }
  return others || hub.seaAwake?.() || near && !!hub.walker || !!c && c.kind.boat || trip
};
// Hoisted as far as they are trimmed, and swung to the side of the wind.
function sails(c) {
  const P = c.model.userData.parts, up = c === hub.craft ? c.trim : 0, a = up ? c.boom || 0 : 0;
  for (const m of [P.mayor, P.foque]) { m.visible = up > .04; m.scale.set(a < 0 ? -1 : 1, max(.05, up), 1) }
  P.boom.rotation.y = P.mayor.rotation.y = a; P.foque.rotation.y = a * .55
}
// The sea is cut away inside the player's boat (sea.js). A jet ski has no
// inside, and riding high it would show the hole.
// (parking.js draws its cars from the same hook.)
const before = scene.onBeforeRender;
scene.onBeforeRender = (...a) => { before(...a); if (hub.craft?.kind.closed) seaUniforms.hullSize.value.set(1e-3, 1e-3) };
hub.fleet = fleet;
// ----------------------------------------------------------- on request --
// Puts a craft near the player, or at the nearest place where that kind can
// be used. Returns {c, beside, far}: beside is where to stand next to it and
// far whether that is somewhere else. Null if there is no room.
const PEN = 8;
function level(x, z, r) {
  const y = elevation(x, z);
  if (overWater(x, z) || insideBuilding(x, z)) return false;
  for (let i = 0; i < 8; i++) {
    const X = x + r * cos(i * PI / 4), Z = z + r * sin(i * PI / 4);
    if (!insideWorld(X, Z) || overWater(X, Z) || insideBuilding(X, Z) || abs(elevation(X, Z) - y) > .09 * r + .3) return false;
    const hit = resolveMove(X, Z, 0, false);
    if (!hit || hit.contact) return false
  }
  return true
}
const landed = (x, z, length) => fleet.some(c => !c.kind.boat && hypot(c.x - x, c.z - z) < (c.kind.length + length) / 2 + 3) || standing().some(p => hypot(p.x - x, p.z - z) < (PLANES[p.type].length + length) / 2 + 3);
// Open ground long enough to take off from, dead ahead of (x, z).
function strip(x, z, a, k) {
  const run = k.span ? k.stall ** 2 / (1.5 * k.pull) + 160 : 230, w = (k.span ?? 11) / 2 + 2;
  for (let d = -k.length / 2; d < run; d += 9) for (const s of [-w, 0, w]) {
    const X = x + sin(a) * d + cos(a) * s, Z = z - cos(a) * d + sin(a) * s;
    if (!insideWorld(X, Z) || overWater(X, Z) || insideBuilding(X, Z)) return false;
    const hit = resolveMove(X, Z, a, false);
    if (!hit || hit.contact || abs(elevation(X + sin(a) * 9, Z - cos(a) * 9) - elevation(X, Z)) > .5) return false
  }
  return true
}
hub.summonCraft = type => {
  const k = KINDS[type], w = hub.walker, p = w || hub, x = p.x, z = p.z;
  let at = null, beside = null;
  if (k.boat) {
    const size = max(3, k.length * .55), taken = crowded(k.length);
    if (w ? w.water != null : hub.craft?.kind.boat) for (let r = size + 4; r < 60 && !at; r += 4) for (let i = 0; i < 12 && !at; i++) { const X = x + r * cos(i * PI / 6), Z = z + r * sin(i * PI / 6); if (!taken(X, Z) && room(X, Z, size)) at = { x: X, z: Z, a: hub.camAngle } }
    if (!at) {
      at = berth(x, z, size, taken);
      // No water about: the closest of the usual moorings.
      if (!at) for (const c of fleet.filter(c => c.kind.boat && c.home.land).sort((a, b) => hypot(a.home.x - x, a.home.z - z) - hypot(b.home.x - x, b.home.z - z)).slice(0, 3)) if (at = berth(c.home.x, c.home.z, size, taken)) break;
      beside = at?.land
    }
  } else if (k.heli) {
    for (let r = 13; r < 150 && !at; r += 6) for (let i = 0, n = Math.ceil(r / 3); i < n && !at; i++) { const X = x + r * cos(i * 2 * PI / n), Z = z + r * sin(i * 2 * PI / n); if (level(X, Z, 6.5) && !landed(X, Z, k.length)) at = { x: X, z: Z, a: hub.camAngle } }
  } else for (const r of [k.length / 2 + 6, k.length / 2 + 30]) for (let i = 0; i < 8 && !at; i++) for (let j = 0; j < 12 && !at; j++) {
    const X = x + r * cos(i * PI / 4), Z = z + r * sin(i * PI / 4);
    if (!landed(X, Z, k.length) && strip(X, Z, j * PI / 6, k)) at = { x: X, z: Z, a: j * PI / 6 }
  }
  if (!at && !k.boat) {
    // The nearest runway, at the end where the airliners start.
    const f = [...fields].sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0];
    for (let s = 50; s < 420 && !at; s += 45) { const [X, Z] = f.on(s); if (!landed(X, Z, k.length)) at = { x: X, z: Z, a: f.a } }
  }
  if (!at) return null;
  beside ??= k.boat ? null : ashore(at.x, at.z, k.wide / 2 + 1.2, k.wide / 2 + 9);
  const old = fleet.filter(c => c.made && c !== hub.craft);
  while (old.length >= PEN) discard(old.shift());
  const c = craftAt(type, 'Admin', at);
  c.made = c.loose = c.taken = true;
  fleet.push(c);
  dress(c); pose(c); shut(c);
  return { c, beside, far: hypot(at.x - x, at.z - z) > 90 + k.length }
};
hub.clearSummoned = () => { const list = fleet.filter(c => c.made && c !== hub.craft); list.forEach(discard); return list.length };
hub.craftKinds = KINDS;
hub.ferryPorts = ports;
hub.afloat = room;
hub.wet = wet;
export { fleet, KINDS, berth };
