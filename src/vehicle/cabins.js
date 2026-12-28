import * as THREE from 'three';
import { hub } from '../core/hub.js';
import { districtProbe, districtReflect } from '../scene/architecture.js';
import { sunUniforms } from '../scene/daylight.js';
import { workshop } from '../scene/craftbodies.js';
import { skinMaterials } from '../scene/streetcars.js';
import { INTERIORS } from './interiors.js';
import { DIALS, text } from './dials.js';

// What the driver has around them, for every vehicle. The model itself gives
// the shell: roof, pillars, doors, dash and seats (scene/carbodies.js and the
// rest), always on view from within. What is made here goes in it: the wheel
// that turns, live instruments, the map, mirrors, levers, pedals and the
// things of each trade. The few models with nothing inside (airliners, the
// armoured ones) are hidden from the seat and get a whole cockpit instead.
//
// A place, by vehicle: seat [x, y, z, floor], grip (what the hands hold, see
// scene/crew.js), pose (sit, astride or stand), eye, look (how far down it
// looks), shell (the model is hidden from within) and unseen (nobody shows
// from outside, the panes are dark).
const { PI, cos, sin, max, min, abs, sign } = Math;
const IN = 8, hex = c => new THREE.Color(c).toArray(), lerp = (a, b, t) => a + (b - a) * t;
const BLACK = hex(0x101214), DARK = hex(0x1b1e21), STEEL = hex(0xb4babd), GREY = hex(0x70777c), RED = hex(0xb3261d), GREEN = hex(0x2f9a55), AMBER = hex(0xe39a2b), CREAM = hex(0xded5bd), WHITE = hex(0xe9eae6), WOOD = hex(0x7b5230), YELLOW = hex(0xe0b51f), BLUE = hex(0x2d62b0);
const PLACES = {
  semirrigida: { seat: [0, 1.02, .92, .5], grip: { x: 0, y: 1.17, z: .4, r: .18, tilt: .35 }, look: .12 },
  lancha: { seat: [.45, .72, .06, .26], grip: { x: .45, y: .97, z: -.42, r: .16, tilt: .5 }, look: .1 },
  pesquero: { seat: [0, 1.37, -1.6, .5], pose: 'stand', grip: { x: 0, y: 1.42, z: -2.08, r: .25, tilt: .25 }, look: .12 },
  motoagua: { seat: [0, .88, .06, .44], pose: 'astride', grip: { bars: true, x: 0, y: 1.12, z: -.44, r: .35 }, look: .2 },
  velero: { seat: [0, 1.29, 4.24, .42], pose: 'stand', grip: { x: 0, y: 1.24, z: 3.86, r: .42, tilt: .25 }, look: .24 },
  patrullera: { seat: [.4, 3.31, .2, 2.95], grip: { x: .4, y: 3.45, z: -.32, r: .17, tilt: .6 }, look: .12 },
  avioneta: { seat: [-.28, 1.12, -.35, .78], grip: { yoke: true, x: -.28, y: 1.45, z: -.84, r: .125, tilt: .1 }, look: .1 },
  helicoptero: { seat: [-.36, .92, -1.06, .72], grip: { stick: [-.36, 1.17, -1.45], lever: [-.62, .98, -1.12] }, look: .16 },
  caza: { seat: [0, 1.98, -3.62, 1.75], grip: { stick: [.27, 2.2, -4.02], lever: [-.29, 2.2, -4.05] }, look: .1 },
  jet: { seat: [-.45, 3.2, -15.6, 2.72], grip: { stick: [-.86, 3.42, -15.98], lever: [-.02, 3.46, -16.0] }, look: .1, shell: 'jet' },
  prop: { seat: [-.4, 2.1, -11, 1.62], grip: { yoke: true, x: -.4, y: 2.43, z: -11.48, r: .14, tilt: .15 }, look: .1, shell: 'prop' },
  transporte: { seat: [-.45, 2.0, -10.6, 1.52], grip: { yoke: true, x: -.45, y: 2.33, z: -11.08, r: .15, tilt: .15 }, look: .1, shell: 'transporte' },
  swat: { seat: [-.42, 1.1, .08, .64], grip: { x: -.42, y: 1.44, z: -.37, r: .205, tilt: .6 }, look: .1, shell: 'armoured' },
  tank: { seat: [.55, .78, -1.5, .5], grip: { bars: true, x: .55, y: 1.1, z: -1.98, r: .2 }, look: .02, shell: 'tank' }
};
PLACES.heli = PLACES.gunship = PLACES.helicoptero; PLACES.jeep = PLACES.swat;
for (const k of ['jet', 'prop', 'transporte', 'swat', 'jeep', 'tank']) PLACES[k].unseen = true;
const BIKES = { scooter: .27, moto: .29, quad: .27 };
const places = {};
// The place of the driver in whatever the player has now.
function placeOf() {
  const id = hub.craft?.type || hub.vehicleType || hub.streetKinds[hub.carKind ?? 0].name;
  if (places[id]) return places[id];
  const kind = hub.streetKinds.find(k => k.name === id), P = PLACES[id];
  if (!kind && !P) return null;
  const p = kind ? { seat: kind.body.seats[0], grip: kind.body.grip, pose: kind.helmet ? 'astride' : 'sit', cab: kind.body.cab, look: BIKES[id] || (id === 'bus' ? .27 : id === 'lorry' ? .22 : kind.body.cab.shut ? .17 : .125) } : { pose: 'sit', ...P }, [x, y, z] = p.seat;
  // The head rests against the seat; astride and standing it is further on.
  p.eye = [x, y + (p.pose === 'stand' ? .72 : .7), z + (p.pose === 'sit' ? .07 : -.05)];
  // Over the bonnet, for the view without a cabin.
  const c = p.cab;
  p.nose = c?.bus ? [0, 1.7, c.glass - .1] : c?.lorry ? [0, 2, c.glass - .2] : c ? [0, c.bonnet, c.gA - .3] : null;
  return places[id] = { id, kind, ...p }
}

// ------------------------------------------------------------- pieces --
const glow = map => new THREE.MeshBasicMaterial({ map });
const plane = (w, h, material, x, y, z, tilt = 0, turn = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material); m.position.set(x, y, z); m.rotation.set(-tilt, turn, 0, 'YXZ'); return m };
const canvasMap = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; return map };
function poster(w, h, paint) { const map = canvasMap(w, h); paint(map.image.getContext('2d'), w, h); return glow(map) }
// A mirror shows what the paint reflects: no second drawing of the city.
// wide: how much of it, in both directions; out: how far to one side it points.
const mirror = (wide, tall, out = 0) => new THREE.ShaderMaterial({
  uniforms: { rear: districtProbe, live: districtReflect, sky: sunUniforms.skyAmbient, haze: sunUniforms.hazeTint, yaw: sunUniforms.carHeading, span: { value: new THREE.Vector3(wide, tall, out) } },
  vertexShader: 'varying vec2 vUV; void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform samplerCube rear; uniform vec2 yaw; uniform vec3 span,sky,haze; uniform bool live; varying vec2 vUV;
    void main(){ vec2 p=(vUV-.5)*span.xy+vec2(span.z,-.03); vec3 R=normalize(vec3(p.x*yaw.y-yaw.x,p.y,p.x*yaw.x+yaw.y));
      vec2 e=abs(vUV-.5)*2.; float rim=smoothstep(1.,.93,max(e.x,e.y));
      // Until there is a picture of the surroundings, a horizon and the road.
      vec3 c=live?textureCube(rear,R).rgb:R.y>0.?mix(haze*haze,sky*.9,smoothstep(0.,.3,R.y)):sky*mix(.42,.2,smoothstep(0.,-.25,R.y));
      gl_FragColor=vec4(c*vec3(.72,.77,.79)*rim,1.);
      #include <colorspace_fragment>
    }` });

class Fit {
  constructor(place) {
    this.p = place; this.W = workshop(); this.group = new THREE.Group(); this.faces = []; this.tick = []
  }
  block(x0, x1, y0, y1, z0, z1, c) { this.W.block(min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1), min(z0, z1), max(z0, z1), c, IN) }
  tube(path, r, c, n = 7) { this.W.tube(path, r, c, IN, n) }
  quad(a, b, c, d, col, out = [0, 0, 1]) { this.W.quad(a, b, c, d, col, IN, out) }
  knob(x, y, z, r, c = BLACK, cap = STEEL) { this.tube([[x, y, z], [x, y, z + .018]], r, c, 12); this.tube([[x, y, z + .018], [x, y, z + .021]], r * .72, cap, 12) }
  // A row of buttons or switches facing the driver.
  row(x, y, z, n, gap, w, h, c = DARK, lit = -1, tone = AMBER) { for (let i = 0; i < n; i++) this.block(x + (i - (n - 1) / 2) * gap - w / 2, x + (i - (n - 1) / 2) * gap + w / 2, y - h / 2, y + h / 2, z, z + .008, i === lit ? tone : c) }
  vent(x, y, z, w = .11, h = .06, c = BLACK) {
    this.block(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + .008, GREY); this.block(x - w / 2 + .006, x + w / 2 - .006, y - h / 2 + .006, y + h / 2 - .006, z + .007, z + .0095, BLACK);
    for (let i = 1; i < 4; i++) this.block(x - w / 2 + .006, x + w / 2 - .006, y - h / 2 + h * i / 4 - .002, y - h / 2 + h * i / 4 + .002, z + .009, z + .015, DARK); this.block(x - .007, x + .007, y - .009, y + .009, z + .01, z + .02, c)
  }
  add(...list) { this.group.add(...list); return list[0] }
  // Live instruments.
  dials(style, { x, y, z, w, h, tilt = 0 }) {
    const W = style === 'compass' ? 200 : 720, map = canvasMap(W, max(64, Math.round(W * h / w)));
    this.faces.push({ style, map }); this.add(plane(w, h, glow(map), x, y, z, tilt))
  }
  // The map: set in the dash, a tablet over it, or the phone in a clamp.
  map(how, x, y, z, turn = 0) {
    const [w, h] = how === 'phone' ? [.15, .083] : how === 'tablet' ? [.235, .135] : [.205, .118], o = new THREE.Group(), back = new THREE.Mesh(new THREE.BoxGeometry(w + .016, h + .016, how === 'screen' ? .006 : .012), new THREE.MeshBasicMaterial({ color: 0x0a0c0e }));
    o.position.set(x, y, z); o.rotation.set(-.12, turn, 0, 'YXZ'); back.position.z = -.004; o.add(back);
    const s = plane(w, h, glow(cabinMap), 0, 0, how === 'screen' ? .002 : .004); o.add(s); this.add(o);
    if (how === 'phone') { this.tube([[x, y - .1, z - .05], [x, y - .05, z - .035], [x, y, z - .012]], .008, BLACK); this.block(x - .035, x + .035, y - .115, y - .1, z - .085, z - .02, BLACK) }
    if (how === 'tablet') this.block(x - .05, x + .05, y - .12, y, z - .03, z - .012, BLACK)
  }
  // The wheel: rim, spokes and boss, on a group of its own that turns.
  wheel(g, { spokes = 3, thick = .017, flat = false, tone = DARK, trim = GREY, badge = STEEL, paddles = false, stitch = null } = {}) {
    const W = workshop(), r = g.r, N = 40, y = a => flat ? max(-.8, sin(a)) * r : sin(a) * r, at = (a, k = 1, z = 0) => [cos(a) * r * k, y(a) * k, z], tube = (p, q, c, n = 7, closed = false) => W.tube(p, q, c, IN, n, closed ? 0 : 3, closed);
    tube(Array.from({ length: N }, (_, i) => at(i * 2 * PI / N)), Array.from({ length: N }, (_, i) => thick * (1 + .16 * Math.exp(-((sin(i * 2 * PI / N) - .3) ** 2) * 30))), tone, 9, true);
    if (stitch) tube(Array.from({ length: N }, (_, i) => at(i * 2 * PI / N, 1 - thick / r * .8, thick * .62)), .0016, stitch, 4, true);
    const arms = { 2: [[-.06, .05], [PI + .06, .05]], 3: [[.02, .07], [PI - .02, .07], [-PI / 2, .07]], 4: [[.12, .05], [PI - .12, .05], [-.75, .045], [PI + .75, .045]], 5: [0, 1, 2, 3, 4].map(i => [PI / 2 + i * .4 * PI, .02]) }[spokes];
    for (const [a, w] of arms) {
      const d = [cos(a), sin(a)], n = [-d[1], d[0]], P = (k, s, z) => [d[0] * k + n[0] * s, d[1] * k + n[1] * s, z], end = Math.hypot(...at(a).slice(0, 2)) - thick * .5;
      W.quad(P(.03, -w * .62, .02), P(end, -w * .36, .004), P(end, w * .36, .004), P(.03, w * .62, .02), tone, IN, [0, 0, 1]); W.quad(P(.03, -w * .62, .004), P(end, -w * .36, -.008), P(end, w * .36, -.008), P(.03, w * .62, .004), tone, IN, [0, 0, -1]);
      for (const s of [-1, 1]) W.quad(P(.03, s * w * .62, .004), P(end, s * w * .36, -.008), P(end, s * w * .36, .004), P(.03, s * w * .62, .02), trim, IN, [n[0] * s, n[1] * s, 0]);
      if (spokes > 2 && spokes < 5 && abs(d[1]) < .3) for (let i = 0; i < 3; i++) { const q = P(.085 + i * .022, 0, .02); W.block(q[0] - .008, q[0] + .008, q[1] - .008, q[1] + .008, .012, .022, trim, IN) }
    }
    const b = spokes === 5 ? .035 : spokes === 2 ? .045 : .062;
    W.tube([[0, 0, -.022], [0, 0, .02], [0, 0, .03]], [b, b, b * .72], tone, IN, 16);
    const wheel = new THREE.Group(), turn = new THREE.Group();
    turn.add(new THREE.Mesh(W.finish(), cloth)); wheel.add(turn); wheel.position.set(g.x, g.y, g.z); wheel.rotation.x = -g.tilt;
    if (paddles) for (const s of [-1, 1]) this.block(g.x + s * .1, g.x + s * .135, g.y - .05, g.y + .07, g.z - .035, g.z - .03, STEEL);
    const mark = plane(.034, .034, badgeOf(badge), 0, 0, .034); turn.add(mark);
    this.add(wheel); this.turn = turn; this.ratio = 1
  }
  // Column, with the stalks of the lamps and the wipers.
  column(g, z, stalks = true) {
    const b = [g.x, g.y - .05 * sin(g.tilt) * .4, g.z - .05]; this.tube([[g.x, g.y, g.z - .012], b, [g.x, g.y - (g.z - z) * .32, z]], [.026, .042, .05], DARK, 9);
    if (stalks) for (const s of [-1, 1]) this.tube([[b[0] + s * .03, b[1] + .01, b[2]], [b[0] + s * .15, b[1] + .035, b[2] + .012], [b[0] + s * .185, b[1] + .04, b[2] + .014]], [.007, .007, .011], BLACK, 6)
  }
  pedals(x, y, z, clutch = true) { for (const [dx, w, h] of [[.13, .025, .065], [.02, .04, .035], ...(clutch ? [[-.11, .035, .035]] : [])]) { this.quad([x + dx - w, y, z], [x + dx + w, y, z], [x + dx + w, y + h * 2, z - .05], [x + dx - w, y + h * 2, z - .05], BLACK, [0, .4, 1]); this.tube([[x + dx, y + h, z - .03], [x + dx, y + .22, z - .16]], .009, STEEL, 5) } }
  // A lever: long from the floor, a short one in its gaiter, a round knob.
  lever(kind, x, y, z, c = BLACK) {
    if (kind === 'knob') { this.tube([[x, y, z], [x, y + .03, z]], .032, STEEL, 14); this.tube([[x, y + .03, z], [x, y + .033, z]], .025, BLACK, 14); return }
    const h = kind === 'floor' ? .3 : .13; this.W.stack([[y, .1, .13, z, .5, x], [y + .045, .04, .05, z, .7, x]], DARK, IN); this.tube([[x, y + .03, z], [x - .01, y + h, z + .035]], .008, STEEL, 6); this.tube([[x - .01, y + h - .01, z + .034], [x - .01, y + h + .02, z + .038], [x - .01, y + h + .045, z + .038]], [.02, .026, .012], c, 9)
  }
  handbrake(x, y, z) { this.tube([[x, y + .02, z], [x, y + .055, z - .17]], .013, DARK, 7); this.tube([[x, y + .055, z - .17], [x, y + .058, z - .185]], .008, STEEL, 6) }
  // The mirrors on the doors: glass in the housing of the model.
  doors(list) { for (const m of list) this.add(plane(m.w, m.h, mirror(.62, .62 * m.h / m.w, sign(m.x) * .3), m.x, m.y, m.z + .002, 0, -sign(m.x) * .12)) }
  inside(x, y, z, w = .235, h = .062) { this.tube([[x, y + .07, z - .03], [x, y + .01, z - .015]], .009, BLACK, 6); const o = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(w + .016, h + .016, .02), new THREE.MeshBasicMaterial({ color: 0x121416 })); box.position.z = -.0115; o.add(box, plane(w, h, mirror(1.5, .4), 0, 0, 0)); o.position.set(x, y, z); o.rotation.y = -.2; this.add(o) }
  visor(x, y, z, w, c) { this.W.stack([[y, w, .15, z, .3, x], [y + .014, w, .15, z, .3, x]], c, IN); this.tube([[x - w / 2, y + .012, z - .07], [x + w / 2, y + .012, z - .07]], .006, STEEL, 5) }
  // A telephone handset on a curly lead.
  handset(x, y, z, c = BLACK) { this.block(x - .024, x + .024, y - .035, y + .035, z, z + .028, c); for (let i = 0; i < 4; i++) this.block(x - .015, x + .015, y - .004 + i * .008, y - .001 + i * .008, z + .028, z + .03, GREY); this.tube(Array.from({ length: 34 }, (_, i) => [x + .012 * cos(i * 1.3) + i * .0012, y - .035 - .1 * sin(i / 33 * PI), z + .012 + .012 * sin(i * 1.3)]), .0028, c, 4) }
  finish() {
    // Everything that stays still, in one mesh.
    const g = this.W.finish(); if (g.attributes.position.count) this.group.add(new THREE.Mesh(g, this.p.shell ? walls : cloth));
    this.group.traverse(o => { o.frustumCulled = false }); return this
  }
}
const badges = {}, badgeOf = c => { const k = c.join(); return badges[k] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color().fromArray(c).multiplyScalar(.55) }) };
const cabinMap = new THREE.CanvasTexture(document.getElementById('mini'));
cabinMap.colorSpace = THREE.SRGBColorSpace; cabinMap.generateMipmaps = false; cabinMap.minFilter = THREE.LinearFilter; cabinMap.repeat.set(.98, .582); cabinMap.offset.set(.01, .209);
let cloth, walls;

// ------------------------------------------------- what each trade carries --
// c: the measures of the cabin, by carbodies.js and heavies.js.
const KIT = {
  stitches(f, c) { for (const y of [-.02]) f.tube([[-c.wide * .9, c.cowl + y, c.dash - .004], [-c.sx - .16, c.cowl + y, c.dash + .002]], .002, RED, 4); f.tube([[.02, c.cowl - .025, c.dash + .003], [c.wide * .9, c.cowl - .025, c.dash - .03]], .002, RED, 4) },
  grip(f, c) { f.tube([[c.sx - .1, c.cowl - .1, c.dash], [c.sx - .1, c.cowl - .1, c.dash + .05], [c.sx + .1, c.cowl - .1, c.dash + .05], [c.sx + .1, c.cowl - .1, c.dash]], .011, BLACK) },
  winch(f, c) { f.row(.17, c.cowl - .3, c.dash - .06, 3, .034, .022, .03, DARK, 0, RED) },
  cassette(f, c) { f.add(plane(.055, .02, poster(110, 40, (g, w, h) => { g.fillStyle = '#131a12'; g.fillRect(0, 0, w, h); text(g, '97.4', w / 2, h / 2 + 2, 30, '#9be070') }), 0, c.cowl - .083, c.dash + .0125)); f.block(-.05, .05, c.cowl - .125, c.cowl - .1, c.dash + .008, c.dash + .013, BLACK) },
  // Taxi: the meter with its fare, the card reader, the licence, a rosary.
  meter(f, c) { const x = .16, y = c.cowl + .04, z = c.dash - .05; f.block(x - .075, x + .075, y - .05, y + .022, z - .05, z, BLACK); f.add(plane(.13, .044, poster(260, 88, (g, w, h) => { g.fillStyle = '#160404'; g.fillRect(0, 0, w, h); text(g, '4.75', w * .62, h * .5, 62, '#ff4030'); text(g, 'TARIFA 1', w * .2, h * .3, 18, '#ff8a70'); text(g, 'LIBRE', w * .2, h * .68, 20, '#59e07f') }), x, y - .012, z + .002)) },
  cards(f, c) { const x = .1, y = c.cowl - .24, z = c.dash - .015; f.W.stack([[y - .07, .07, .03, z, .3, x], [y + .06, .076, .035, z, .3, x]], DARK, IN); for (let i = 0; i < 12; i++) f.block(x - .024 + i % 3 * .018, x - .012 + i % 3 * .018, y - .055 + (i / 3 | 0) * .017, y - .044 + (i / 3 | 0) * .017, z + .016, z + .02, WHITE); f.add(plane(.05, .03, poster(100, 60, (g, w, h) => { g.fillStyle = '#bcd6c4'; g.fillRect(0, 0, w, h); text(g, 'TARJETA', w / 2, h / 2, 20, '#1a2a20') }), x, y + .035, z + .021)) },
  licence(f, c) { f.add(plane(.11, .075, poster(220, 150, (g, w, h) => { g.fillStyle = '#f1f0e6'; g.fillRect(0, 0, w, h); text(g, 'TAXI · ALGECIRAS', w / 2, 22, 20, '#1b3f9b'); text(g, 'LICENCIA 47', w / 2, 58, 27, '#16181a'); text(g, '5 PLAZAS', w / 2, 92, 22, '#16181a'); g.fillStyle = '#b8201c'; g.fillRect(0, 122, w, 10); g.fillStyle = '#f2b51d'; g.fillRect(0, 132, w, 10) }), c.sx, c.cowl - .1, c.dash - .004)) },
  beads(f, c) { const x = .02, y = c.header - .09, z = c.gB + .03; f.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * 2 * PI; return [x + .028 * sin(a), y - .06 + .06 * cos(a), z] }), .0042, WOOD, 5); f.block(x - .003, x + .003, y - .165, y - .12, z - .003, z + .003, WOOD); f.block(x - .014, x + .014, y - .142, y - .136, z - .003, z + .003, WOOD) },
  tassel(f, c) { const x = .02, y = c.header - .09, z = c.gB + .03; f.tube([[x, y, z], [x, y - .06, z]], .003, RED, 4); f.tube([[x, y - .06, z], [x, y - .078, z], [x, y - .085, z], [x, y - .15, z]], [.006, .014, .01, .017], RED, 8); f.tube([[x, y - .074, z], [x, y - .08, z]], .0155, YELLOW, 8) },
  rug(f, c) { const cols = [RED, YELLOW, RED, hex(0x24507a), RED, YELLOW, RED]; for (let i = 0; i < 7; i++) { const a = -c.wide * .35 + i * .13, b = a + .13; if (b > -c.sx + .22) f.quad([a, c.cowl - .018, c.dash - .2], [b, c.cowl - .018, c.dash - .2], [b, c.cowl - .006, c.dash - .03], [a, c.cowl - .006, c.dash - .03], cols[i], [0, 1, 0]) } },
  // Service vehicles: the siren pad, the radio with its handset, a laptop.
  siren(f, c) { const y = c.cowl - .36, z = c.dash - .02; f.block(-.09, .09, y - .035, y + .035, z - .03, z + .012, BLACK); f.row(-.02, y + .012, z + .012, 5, .024, .018, .016, GREY, 0, BLUE); f.row(-.02, y - .014, z + .012, 5, .024, .018, .016, GREY, 4, RED); f.knob(.066, y, z + .012, .013) },
  radio(f, c) { const y = c.cowl - .44, z = c.dash - .02; f.block(-.09, .09, y - .028, y + .028, z - .05, z + .01, DARK); f.add(plane(.07, .03, poster(140, 60, (g, w, h) => { g.fillStyle = '#e08a2a'; g.fillRect(0, 0, w, h); text(g, 'CANAL 3', w / 2, h / 2, 26, '#241203') }), -.03, y + .004, z + .012)); f.knob(.05, y, z + .01, .012); f.handset(.125, y + .05, z - .005) },
  laptop(f, c) { const x = .2, y = c.hip + .16, z = c.dash + .24, a = -.45, P = (u, v, w) => [x + u * cos(a) + w * sin(a), y + v, z - u * sin(a) + w * cos(a)]; f.tube([[.09, c.fl, c.dash + .2], [.12, y - .03, z]], .016, BLACK); f.quad(P(-.14, 0, .1), P(.14, 0, .1), P(.14, 0, -.1), P(-.14, 0, -.1), DARK, [0, 1, 0]); f.quad(P(-.14, -.02, .1), P(.14, -.02, .1), P(.14, 0, .1), P(-.14, 0, .1), GREY, [0, 0, 1]); for (let i = 0; i < 4; i++) f.quad(P(-.12, .002, .03 - i * .025), P(.12, .002, .03 - i * .025), P(.12, .002, .012 - i * .025), P(-.12, .002, .012 - i * .025), BLACK, [0, 1, 0]);
    f.add(plane(.27, .17, poster(360, 226, (g, w, h) => { g.fillStyle = '#0e2740'; g.fillRect(0, 0, w, h); g.fillStyle = '#184a77'; g.fillRect(0, 0, w, 30); text(g, 'CONSULTA DE MATRÍCULAS', w / 2, 16, 19); g.fillStyle = '#e9eef2'; g.fillRect(20, 48, 190, 40); text(g, '4172 KLM', 115, 69, 30, '#12283b'); ['SEGURO: EN VIGOR', 'ITV: CADUCADA', 'TITULAR: —'].forEach((t, i) => text(g, t, 22, 118 + i * 32, 20, i === 1 ? '#ffb13b' : '#cfe0ec', 600, 'left')) }), ...P(0, .09, -.115), .2, a)) },
  cap(f, c) { const x = c.sx + .06, y = c.cowl - .012, z = c.dash - .15; f.W.stack([[y, .2, .22, z, 1, x], [y + .035, .21, .23, z, 1, x], [y + .06, .27, .28, z, 1, x], [y + .075, .2, .2, z, 1, x]], hex(0x14203a), IN, 3, 4); f.quad([x - .08, y + .008, z + .1], [x + .08, y + .008, z + .1], [x + .06, y - .002, z + .16], [x - .06, y - .002, z + .16], BLACK, [0, 1, .3]) },
  binoculars(f, c) { const x = c.sx, y = c.cowl + .025, z = c.dash - .12; for (const s of [-1, 1]) f.tube([[x + s * .036, y, z - .07], [x + s * .036, y, z - .01], [x + s * .028, y, z + .05]], [.034, .032, .02], BLACK, 10); f.block(x - .03, x + .03, y - .01, y + .012, z - .03, z + .01, BLACK) },
  papers(f, c) { const x = .24, y = c.cowl - .008, z = c.dash - .15; f.W.stack([[y, .23, .17, z, .05, x], [y + .008, .23, .17, z, .05, x]], WOOD, IN); f.W.stack([[y + .008, .2, .145, z + .004, .05, x + .004], [y + .014, .2, .145, z + .004, .05, x + .004]], WHITE, IN); f.block(x - .03, x + .03, y + .012, y + .022, z - .085, z - .065, STEEL) },
  mug(f, c) { const x = c.shut ? .1 : .055, y = c.shut ? c.cowl - .2 : c.hip - .12, z = c.shut ? c.dash + .035 : c.dash + .12; if (c.shut) f.block(x - .05, x + .05, y - .008, y, z - .05, z + .045, BLACK); f.tube([[x, y, z], [x, y + .085, z], [x, y + .09, z]], [.03, .038, .038], WHITE, 12); f.tube([[x, y + .09, z], [x, y + .097, z]], .04, WOOD, 12) },
  parcels(f, c) { for (const [x, y, z, w, h] of [[.1, 0, .3, .13, .2], [.12, .2, .3, .1, .12]]) { f.block(x - w, x + w, c.fl + y, c.fl + y + h, c.dash + z - .12, c.dash + z + .12, hex(0xa9834f)); f.block(x - .02, x + .02, c.fl + y + h, c.fl + y + h + .002, c.dash + z - .12, c.dash + z + .12, CREAM) } },
  gloves(f, c) { const x = c.sx + .1, y = c.cowl + .02, z = c.dash - .14; f.block(x - .1, x + .1, y - .035, y + .035, z - .05, z + .05, hex(0x3d7fae)); f.block(x - .05, x + .05, y + .035, y + .037, z - .02, z + .02, WHITE); f.block(x - .02, x + .03, y + .037, y + .055, z - .01, z + .01, hex(0x7fb7dd)) },
  hatch(f, c) { const z = c.back - .02, y = c.cowl + .22; f.block(-.3, .3, y - .17, y + .17, z - .012, z, GREY); f.block(-.27, .27, y - .14, y + .14, z - .016, z - .01, hex(0x2c4350)) }
};

// ------------------------------------------------------------ road cabins --
function carCabin(p) {
  const f = new Fit(p), c = p.cab, I = INTERIORS[p.id], g = p.grip, [upper, lower, trim, lining] = [I.top, I.low, I.trim, I.lining].map(hex), [r, spokes, thick] = I.wheel, kit = I.kit || [], modern = I.hood !== 'box';
  f.wheel(g, { spokes, thick, flat: I.flat, tone: hex(spokes === 2 ? 0x201f1d : 0x17191b), trim: spokes === 2 ? DARK : trim, paddles: !!I.flat, stitch: p.id === 'sports' ? RED : null });
  f.column(g, c.dash - .03); f.dials(I.dial, c.dials);
  const face = x => c.dash - .05 * (x / c.wide) ** 2 - .012, rows = c.cowl;
  // Vents at both ends, the glove box, and what is by the driver's left knee.
  const vx = c.wide - .09; f.vent(-vx, rows - .11, face(vx), .1, .066, trim); f.vent(vx, rows - .11, face(vx), .1, .066, trim);
  f.vent(I.centre === 'bare' ? .18 : .235, rows - .11, face(.2), .1, .05, trim);
  { const a = I.centre === 'bare' ? .2 : .24, b = c.wide - .1, z = face(b) + .004, P = (x, y) => [x, y, z - (rows - .225 - y) * .69 + .005]; f.quad(P(a, rows - .385), P(b, rows - .385), P(b, rows - .25), P(a, rows - .25), upper); f.quad(P(a, rows - .254), P(b, rows - .254), P(b, rows - .25), P(a, rows - .25), BLACK); const q = P((a + b) / 2, rows - .275); f.block(q[0] - .03, q[0] + .03, q[1] - .008, q[1] + .008, q[2] - .004, q[2] + .008, STEEL) }
  f.row(-c.wide + .13, rows - .27, face(c.wide - .1) - .02, 3, .032, .024, .016, DARK, 1, GREEN);
  // The middle: screen or radio, heating, what goes in the console.
  const low = c.dash - .03, front = c.dash + .013;
  if (I.centre === 'bare') {
    if (!kit.includes('cassette')) f.add(plane(.07, .022, poster(140, 44, (g, w, h) => { g.fillStyle = '#0e1a14'; g.fillRect(0, 0, w, h); text(g, 'FM 97.4', w / 2, h / 2 + 2, 28, '#7fe0a0') }), 0, rows - .083, front - .0005));
    f.block(-.09, .09, rows - .135, rows - .062, face(0), front - .003, BLACK); for (const x of [-.074, .074]) f.knob(x, rows - .098, front - .003, .012); f.row(0, rows - .13, front - .003, 5, .02, .015, .008, GREY);
    f.block(-.09, .09, rows - .325, rows - .235, face(0) - .1, face(0) + .004, upper); for (const y of [.255, .28]) { f.block(-.07, .07, rows - y - .002, rows - y + .002, face(0) + .004, face(0) + .006, BLACK); f.block(-.03 + y * .2, -.018 + y * .2, rows - y - .008, rows - y + .008, face(0) + .004, face(0) + .018, WHITE) } f.knob(0, rows - .307, face(0) + .004, .013)
  } else {
    const y = rows - (I.centre === 'tall' ? .115 : .13);
    if (I.map === 'screen') f.map('screen', 0, y, front); else { f.block(-.12, .12, y - .045, y + .045, c.dash, front, BLACK); f.add(plane(.1, .045, poster(200, 90, (g, w, h) => { g.fillStyle = '#0b1a26'; g.fillRect(0, 0, w, h); text(g, 'FM 97.4', w / 2, 32, 34, '#8fd6f2'); text(g, 'RADIO BAHÍA', w / 2, 68, 19, '#5c8ea6') }), 0, y + .008, front + .002)); for (const x of [-.09, .09]) f.knob(x, y, front, .015) }
    f.row(0, rows - .222, low + .002, 7, .034, .026, .016, DARK, 3, RED); for (const x of [-.085, 0, .085]) f.knob(x, rows - .27, low + .002, .021, BLACK, trim); f.block(-.13, .13, rows - .42, rows - .31, low, low + .004, BLACK)
  }
  if (I.map === 'tablet') f.map('tablet', .02, rows + .055, c.dash - .012, -.12);
  if (I.map === 'phone') f.map('phone', kit.includes('meter') ? -.04 : .02, rows + .085, c.dash - .02, -.18);
  // Levers and pedals.
  if (c.shut) { const y = I.lever === 'floor' ? c.fl : rows - .33, z = I.lever === 'floor' ? c.dash + .2 : low + .01; if (I.lever === 'floor') { f.tube([[0, y, z], [-.02, c.hip + .1, z + .05]], .009, STEEL); f.tube([[-.02, c.hip + .09, z + .05], [-.02, c.hip + .15, z + .055]], [.024, .02], BLACK, 9) } else { f.block(-.06, .06, y - .05, y + .05, low - .06, z + .03, lower); f.tube([[0, y + .02, z + .02], [0, y + .05, z + .12]], .01, STEEL); f.tube([[0, y + .045, z + .1], [0, y + .07, z + .14]], [.022, .026], BLACK, 9) } }
  else { const y = c.hip - .12; if (I.lever === 'column') f.tube([[g.x + .04, g.y, g.z - .06], [g.x + .2, g.y + .07, g.z - .03], [g.x + .23, g.y + .08, g.z - .025]], [.008, .008, .014], BLACK, 7); else f.lever(I.lever, 0, y, c.row - .4, p.id === 'sports' ? STEEL : BLACK); if (I.lever !== 'knob') f.handbrake(.04, y, c.row - .22); for (const z of [.13]) f.tube([[-.045, y + .001, c.dash + z], [-.045, y + .004, c.dash + z]], .038, BLACK, 14) }
  f.pedals(c.x, c.fl + .06, c.dash - .14, I.lever !== 'knob' && !I.flat);
  // Doors: pull, switches or a crank, speaker.
  for (const s of [-1, 1]) {
    const x = s * (c.inner - .024), out = -s; f.tube([[x, c.hip + .24, c.row - .42], [x + out * .03, c.hip + .245, c.row - .38], [x + out * .03, c.hip + .245, c.row - .28], [x, c.hip + .24, c.row - .24]], .009, STEEL);
    if (modern) { if (s < 0) for (let i = 0; i < 4; i++) f.block(x + out * (.02 + i % 2 * .025), x + out * (.038 + i % 2 * .025), c.hip + .16, c.hip + .168, c.row - .3 + (i >> 1) * .035, c.row - .275 + (i >> 1) * .035, BLACK) }
    else { f.tube([[x, c.hip + .1, c.row - .5], [x + out * .03, c.hip + .1, c.row - .5]], .016, STEEL, 9); f.tube([[x + out * .03, c.hip + .1, c.row - .5], [x + out * .035, c.hip + .19, c.row - .47]], .008, STEEL); f.tube([[x + out * .03, c.hip + .19, c.row - .47], [x + out * .07, c.hip + .19, c.row - .47]], .012, BLACK, 8) }
    f.visor(s * c.sx, c.header - .035, c.gB + .11, .3, lining)
  }
  f.doors(c.mirrors); if (!c.shut) f.inside(.02, c.header - .05, c.gB + .03); else if (kit.includes('beads') || kit.includes('tassel')) f.inside(.02, c.header - .05, c.gB + .03);
  f.block(-.05, .05, c.header - .012, c.header + .01, c.gB + .12, c.gB + .2, WHITE);
  for (const k of kit) KIT[k](f, c);
  return f.finish()
}
function busCabin(p) {
  const f = new Fit(p), c = p.cab, I = INTERIORS.bus, g = p.grip, B = c.glass, z = c.dash;
  f.wheel(g, { spokes: 4, thick: .018, trim: hex(I.trim) }); f.column(g, B + .52); f.dials('lorry', c.dials);
  // Rockers on both wings of the dash, the buttons of the doors, the brake.
  for (const [x, t, n] of [[-1.05, .5, 4], [-.38, -.5, 4]]) for (const y of [1.16, 1.21]) for (let i = 0; i < n; i++) { const u = x + (i - 1.5) * .036 * cos(t), q = B + .53 + .02 + (1.12 - y) * .7 - (i - 1.5) * .036 * sin(t) * (x < -.7 ? 1.4 : 1.4); f.block(u - .013, u + .013, y - .018, y + .018, q, q + .014, i === 1 && y > 1.2 ? AMBER : DARK) }
  for (const [x, col] of [[-.3, GREEN], [-.26, RED]]) f.tube([[x, 1.12, B + .66], [x, 1.125, B + .69]], .017, col, 12);
  f.tube([[-1.12, .72, B + 1.0], [-1.12, .98, B + 1.0], [-1.12, 1.03, B + .98]], [.05, .045, .03], BLACK, 8); f.tube([[-1.12, 1.03, B + .98], [-1.12, 1.09, B + .97]], .012, RED, 8);
  f.map('tablet', -.4, 1.42, B + .42, -.25); f.pedals(-.72, .74, B + .42, false);
  // The rail of the half door with a tray for change, a fan, the microphone.
  for (let i = 0; i < 4; i++) { f.tube([[-.17 + i * .035, 1.12, B + .84], [-.17 + i * .035, 1.15, B + .84]], .015, [STEEL, YELLOW, STEEL, WOOD][i], 10) }
  f.tube([[-1.08, 1.3, B + .38], [-1.08, 1.42, B + .38]], .008, BLACK); f.tube([[-1.08, 1.47, B + .36], [-1.08, 1.47, B + .4]], .075, GREY, 14); f.tube([[-1.1, 2.3, B + 1.2], [-1.0, 2.1, B + .9], [-.93, 1.98, B + .82]], .006, BLACK, 5); f.tube([[-.93, 1.98, B + .82], [-.92, 1.96, B + .8]], .016, BLACK, 8);
  f.visor(-.68, 2.32, B + .2, .8, hex(0x3b4146)); f.doors(c.mirrors); f.inside(-.2, 2.3, B + .3, .34, .15);
  f.add(plane(.34, .06, poster(340, 60, (g, w, h) => { g.fillStyle = '#101214'; g.fillRect(0, 0, w, h); text(g, 'L-10  RINCONCILLO', w / 2, h / 2 + 2, 30, '#ffa62b') }), 0, 2.6, B + .165));
  return f.finish()
}
function lorryCabin(p) {
  const f = new Fit(p), c = p.cab, I = INTERIORS.lorry, g = p.grip, B = c.glass - .1, lining = hex(I.lining);
  f.wheel(g, { spokes: 4, thick: .018, trim: hex(I.trim), badge: YELLOW }); f.column(g, B + .52); f.dials('lorry', c.dials);
  for (const y of [1.5, 1.46]) f.row(-.96, y, B + .5, 4, .036, .026, .03, DARK, y > 1.48 ? 2 : -1, GREEN);
  // The bay beside the wheel: radio, heating, parking brake.
  for (const [y, k] of [[1.52, 0], [1.44, 1]]) { const q = B + .655 - (y - 1.39) * .6; f.block(-.09, .11, y - .032, y + .03, q - .02, q + .012, BLACK); if (k) for (const x of [-.055, .01, .075]) f.knob(x, y, q + .012, .017); else { f.add(plane(.1, .034, poster(200, 68, (g, w, h) => { g.fillStyle = '#201203'; g.fillRect(0, 0, w, h); text(g, 'RADIO BAHÍA', w / 2, h / 2 + 2, 27, '#ffab45') }), .01, y, q + .014)); f.knob(-.065, y, q + .012, .012) } }
  f.tube([[-.2, 1.28, B + .5], [-.2, 1.31, B + .56]], [.012, .02], RED, 9); f.lever('floor', -.17, 1.12, B + .82); f.pedals(-.62, .92, B + .42);
  f.map('phone', -.2, 1.72, B + .4, -.3);
  // Up in the lockers: tachograph and CB radio with its microphone.
  f.block(-.8, -.6, 2.42, 2.48, B + .5, B + .512, BLACK); f.add(plane(.12, .035, poster(240, 70, (g, w, h) => { g.fillStyle = '#b7cfae'; g.fillRect(0, 0, w, h); text(g, '00h12  90km/h', w / 2, h / 2, 30, '#16241a') }), -.7, 2.45, B + .515));
  f.block(-.45, -.25, 2.41, 2.47, B + .5, B + .54, DARK); f.knob(-.42, 2.44, B + .54, .012); f.handset(-.22, 2.4, B + .52);
  // Curtains tied back, a pennant, a fan, papers and a mug.
  for (const s of [-1, 1]) { f.W.sheet(Array.from({ length: 9 }, (_, i) => [[s * 1.13, 2.42, B + 1.24 + i * .035], [s * (1.12 - (i % 2) * .03), 1.95, B + 1.25 + i * .03], [s * (1.12 - (i % 2) * .02), 1.66, B + 1.32 + i * .018]]), hex(0x7a2f28), IN, [-s, 0, 0]); f.visor(s * .58, 2.36, B + .27, .8, lining) }
  f.W.tri([.12, 2.4, B + .27], [.32, 2.4, B + .27], [.22, 2.18, B + .27], hex(0x1d6b78), IN, [0, 0, 1]); f.W.tri([.15, 2.385, B + .272], [.29, 2.385, B + .272], [.22, 2.23, B + .272], WHITE, IN, [0, 0, 1]);
  KIT.papers(f, { cowl: 1.625, dash: B + .42 }); f.tube([[.55, 1.61, B + .3], [.55, 1.7, B + .3]], [.034, .04], WHITE, 12);
  f.doors(c.mirrors); return f.finish()
}
function bikeCabin(p) {
  const f = new Fit(p), id = p.id;
  if (id === 'moto') { f.block(-.1, .1, 1.05, 1.14, -.575, -.548, BLACK); f.dials('moto', { x: 0, y: 1.112, z: -.538, w: .19, h: .1, tilt: .55 }); for (const s of [-1, 1]) f.add(plane(.112, .072, mirror(.5, .3, s * .22), s * .35, 1.25, -.498)) }
  if (id === 'scooter') { f.dials('scooter', { x: 0, y: 1.035, z: -.55, w: .19, h: .1, tilt: .95 }); f.block(-.1, .1, 1.0, 1.02, -.6, -.5, BLACK); for (const s of [-1, 1]) f.add(plane(.13, .09, mirror(.55, .38, s * .22), s * .23, 1.23, -.479)) }
  if (id === 'quad') f.dials('scooter', { x: 0, y: 1.115, z: -.43, w: .13, h: .07, tilt: .8 });
  // Levers, grips and the cables that go down to the forks.
  const b = p.grip, clamp = id === 'quad' ? [0, 1.02, -.42] : id === 'moto' ? [0, 1.05, -.5] : [0, 1.0, -.48];
  for (const s of [-1, 1]) { const x = s * b.r; f.tube([[x - s * .1, b.y - .005, b.z - .05], [x - s * .06, b.y - .012, b.z - .085], [x + s * .06, b.y - .02, b.z - .06]], .006, STEEL, 6); f.block(x - s * .12, x - s * .085, b.y - .02, b.y + .018, b.z - .045, b.z + .005, BLACK); f.block(x - s * .108, x - s * .097, b.y + .018, b.y + .024, b.z - .03, b.z - .015, s > 0 ? RED : AMBER); f.tube([[x - s * .11, b.y, b.z - .05], [x * .5, b.y + .06, b.z - .12], [s * .05, clamp[1] - .1, clamp[2] - .1]], .005, BLACK, 5) }
  f.map('phone', id === 'moto' ? .0 : 0, (id === 'moto' ? 1.215 : id === 'quad' ? 1.2 : 1.13), id === 'moto' ? -.6 : id === 'quad' ? -.5 : -.62); return f.finish()
}

// ---------------------------------------------------------- open cockpits --
const throttle = (f, x, y, z, n = 2, c = STEEL) => { f.block(x - .02 * n - .02, x + .02 * n + .02, y - .03, y, z - .06, z + .06, DARK); for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * .04; f.tube([[X, y, z], [X, y + .1, z + .03]], .007, c); f.tube([[X, y + .09, z + .03], [X, y + .125, z + .035]], .014, i % 2 ? RED : BLACK, 8) } };
const CRAFT = {
  semirrigida(f, p) { f.wheel(p.grip, { spokes: 3, thick: .015, trim: STEEL }); f.column(p.grip, .24, false); f.dials('plotter', { x: -.17, y: 1.342, z: .156, w: .29, h: .165, tilt: .93 }); f.map('screen', .15, 1.342, .162); f.group.children.at(-1).rotation.x = -.93; f.row(0, 1.245, .27, 9, .06, .035, .02, DARK, 4, GREEN); f.dials('compass', { x: 0, y: 1.445, z: -.02, w: .1, h: .1, tilt: .5 }); throttle(f, .33, 1.24, .27, 4) },
  lancha(f, p) { f.wheel(p.grip, { spokes: 3, thick: .014, tone: hex(0x2a211a), trim: STEEL }); f.column(p.grip, -.55, false); f.dials('boat', { x: .45, y: 1.044, z: -.546, w: .47, h: .15, tilt: .82 }); f.map('phone', .2, 1.17, -.68, .1); f.row(.45, 1.0, -.478, 6, .05, .03, .016, WHITE, 2, RED); throttle(f, .845, .84, -.45, 1); f.dials('compass', { x: .62, y: 1.13, z: -.7, w: .075, h: .075, tilt: .7 }) },
  pesquero(f, p) { const F = -2.7; f.wheel(p.grip, { spokes: 5, thick: .017, tone: WOOD, trim: WOOD, badge: YELLOW }); for (let i = 0; i < 10; i++) { const a = i * PI / 5, q = new THREE.Mesh(new THREE.CylinderGeometry(.011, .008, .075, 7), new THREE.MeshBasicMaterial({ color: 0x4a3018 })); q.position.set(cos(a) * .29, sin(a) * .29, 0); q.rotation.z = a - PI / 2; f.turn.add(q) }
    f.dials('compass', { x: -.05, y: 1.541, z: F + .24, w: .12, h: .12, tilt: 1.45 }); f.block(-.4, .3, 1.45, 1.46, F + .36, F + .48, WOOD); f.dials('boat', { x: 0, y: 1.25, z: F + .371, w: .5, h: .16 });
    f.map('tablet', -.61, 1.7, F + .3, .25); f.dials('plotter', { x: -.61, y: 1.53, z: F + .322, w: .19, h: .12 }); f.handset(.68, 1.5, F + .35); f.add(plane(.1, .04, poster(200, 80, (g, w, h) => { g.fillStyle = '#e08a2a'; g.fillRect(0, 0, w, h); text(g, 'CH 16', w / 2, h / 2, 44, '#241203') }), .54, 1.525, F + .347));
    // The saint on the shelf, the tide table, a rag on a nail.
    f.add(plane(.09, .12, poster(180, 240, (g, w, h) => { g.fillStyle = '#d9b45c'; g.fillRect(0, 0, w, h); g.fillStyle = '#254a86'; g.fillRect(12, 12, w - 24, h - 24); g.fillStyle = '#f0e0c0'; g.beginPath(); g.arc(w / 2, 82, 24, 0, 7); g.fill(); g.fillStyle = '#e9e4da'; g.beginPath(); g.moveTo(w / 2, 60); g.lineTo(w - 40, 214); g.lineTo(40, 214); g.fill(); g.strokeStyle = '#ffe08a'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, 80, 36, 0, 7); g.stroke(); text(g, 'REMEDIOS', w / 2, 224, 18, '#d9b45c') }), -.36, 1.525, F + .2, .1));
    f.add(plane(.2, .26, poster(200, 260, (g, w, h) => { g.fillStyle = '#efeada'; g.fillRect(0, 0, w, h); text(g, 'TABLA DE MAREAS', w / 2, 20, 18, '#1f4f66'); for (let i = 0; i < 9; i++) text(g, `${i + 1}  0${i % 6}:${10 + i * 4}  1.${i}   1${i % 6}:${20 + i * 3}  0.${i}`, w / 2, 50 + i * 22, 14, '#26323a', 500) }), -.84, 2.0, F + 1.7, 0, PI / 2)) },
  motoagua(f) { f.dials('scooter', { x: 0, y: 1.185, z: -.6, w: .16, h: .084, tilt: .9 }); for (const s of [-1, 1]) f.add(plane(.13, .085, mirror(.6, .4, s * .25), s * .52, 1.085, -.798)); f.tube([[.3, 1.12, -.44], [.36, .95, -.2], [.25, .9, 0]], .006, RED, 5); f.row(.24, 1.16, -.49, 2, .03, .02, .02, BLACK, 0, RED) },
  velero(f, p) { f.wheel(p.grip, { spokes: 5, thick: .013, tone: hex(0x2b3033), trim: STEEL }); f.dials('compass', { x: 0, y: 1.335, z: 3.7, w: .15, h: .15, tilt: 1.2 }); f.dials('boat', { x: 0, y: 1.27, z: 3.806, w: .27, h: .09 }); f.map('tablet', -.35, 1.42, 3.62, .2); f.tube([[-.35, 1.3, 3.6], [-.05, 1.25, 3.66]], .01, STEEL) },
  patrullera(f, p) { const T = 2.95; f.wheel(p.grip, { spokes: 3, thick: .015, trim: STEEL }); f.column(p.grip, -.43, false); f.block(-.9, .9, T + .5, T + .53, -.7, -.4, DARK); f.quad([-.85, T + .53, -.44], [.85, T + .53, -.44], [.85, T + .69, -.58], [-.85, T + .69, -.58], BLACK, [0, .7, 1]); f.block(-.85, .85, T + .53, T + .69, -.62, -.585, BLACK);
    f.dials('plotter', { x: .4, y: T + .612, z: -.502, w: .34, h: .185, tilt: .72 }); f.map('tablet', 0, T + .625, -.5); f.dials('boat', { x: -.45, y: T + .612, z: -.502, w: .42, h: .14, tilt: .72 }); throttle(f, .72, T + .54, -.36, 2); f.handset(.13, T + .44, -.41); f.row(-.35, T + .515, -.4, 10, .05, .032, .018, GREY, 1, GREEN); f.dials('compass', { x: .4, y: T + .74, z: -.6, w: .09, h: .09, tilt: .4 }) },
  avioneta(f) { const z = -1.158; f.block(-.5, .5, 1.26, 1.75, -1.18, z, hex(0x24272a)); f.block(-.52, .52, 1.75, 1.77, -1.42, -1.1, BLACK); f.dials('six', { x: -.19, y: 1.555, z: z + .003, w: .56, h: .33 }); f.map('screen', .23, 1.63, z + .008); f.block(.13, .33, 1.44, 1.55, z, z + .008, BLACK); f.add(plane(.17, .035, poster(340, 70, (g, w, h) => { g.fillStyle = '#140600'; g.fillRect(0, 0, w, h); text(g, '118.350  121.500', w / 2, h / 2 + 2, 36, '#ff9a3c') }), .23, 1.52, z + .01)); f.row(.23, 1.47, z + .008, 6, .03, .02, .02, GREY, 0, GREEN);
    // Two yokes; the left one turns. Throttle, mixture, trim wheel, rudder bars.
    yoke(f, -.28, 1.45, -.84, .125, true); yoke(f, .28, 1.45, -.84, .125); for (const s of [-1, 1]) { f.tube([[s * .28, 1.45, -.85], [s * .28, 1.45, -1.16]], .014, STEEL); for (const e of [-1, 1]) f.block(s * .28 + e * .1 - .035, s * .28 + e * .1 + .035, .86, .98, -1.3, -1.28, BLACK) }
    for (const [x, c] of [[-.03, BLACK], [.03, RED], [.09, WHITE]]) { f.tube([[x, 1.33, z], [x, 1.33, z + .07]], .006, STEEL); f.tube([[x, 1.33, z + .065], [x, 1.33, z + .09]], .017, c, 10) } f.row(-.34, 1.31, z, 6, .035, .022, .03, WHITE, 0, RED); f.block(-.06, .06, .78, 1.02, -1.15, -.8, hex(0x3b3f43)); f.tube([[-.03, 1.02, -.95], [.03, 1.02, -.95]], .06, BLACK, 16); f.dials('compass', { x: 0, y: 1.84, z: -1.17, w: .07, h: .07 }); for (const s of [-1, 1]) f.visor(s * .25, 2.2, -.56, .36, hex(0x39424a)) },
  helicoptero(f, p) { const z = -2.0; f.block(-.62, .62, 1.0, 1.32, -2.12, z, BLACK); f.block(-.66, .66, 1.32, 1.345, -2.3, -1.94, BLACK); const mil = p.id === 'gunship'; if (mil) { f.dials('six', { x: -.33, y: 1.16, z: z + .004, w: .5, h: .29 }); f.dials('fighter', { x: .33, y: 1.16, z: z + .004, w: .5, h: .2 }) } else { f.dials('glass', { x: -.33, y: 1.16, z: z + .004, w: .5, h: .28 }); f.dials('glass', { x: .37, y: 1.16, z: z + .004, w: .42, h: .235 }) } f.map('tablet', 0, 1.235, z + .02);
    // Console between the seats, collective by each, the cyclic, pedals.
    f.block(-.11, .11, .72, 1.0, -2.0, -.9, DARK); for (let i = 0; i < 6; i++) f.block(-.085, .085, 1.0, 1.006, -1.9 + i * .16, -1.78 + i * .16, i % 2 ? GREY : BLACK); for (let i = 0; i < 14; i++) f.block(-.075 + i % 4 * .045, -.05 + i % 4 * .045, 1.006, 1.014, -1.88 + (i >> 2) * .16, -1.85 + (i >> 2) * .16, i === 5 ? AMBER : WHITE);
    for (const s of [-1, 1]) { f.tube([[s * .36, .73, -1.5], [s * .36, 1.0, -1.52], [s * .36, 1.16, -1.45]], .014, BLACK); f.tube([[s * .36, 1.12, -1.47], [s * .36, 1.23, -1.43]], [.02, .026], BLACK, 9); const X = s * .36 - .26; f.tube([[X, .8, -.8], [X, .97, -1.12], [X, 1.0, -1.18]], [.015, .018, .024], BLACK, 8); for (const e of [-1, 1]) f.block(s * .36 + e * .11 - .04, s * .36 + e * .11 + .04, .8, .93, -1.92, -1.9, STEEL) }
    // Overhead panel and the compass on the post.
    f.block(-.2, .2, 2.12, 2.16, -1.7, -1.15, BLACK); for (let i = 0; i < 18; i++) f.block(-.16 + i % 6 * .06, -.13 + i % 6 * .06, 2.1, 2.12, -1.6 + (i / 6 | 0) * .15, -1.57 + (i / 6 | 0) * .15, i % 7 ? WHITE : RED); f.dials('compass', { x: 0, y: 1.42, z: -2.02, w: .08, h: .08 });
    if (mil) { f.block(-.42, -.3, 1.5, 1.505, -1.72, -1.6, DARK); f.block(-.37, -.35, 1.345, 1.5, -1.66, -1.64, DARK); f.add(plane(.13, .13, sight, -.36, 1.6, -1.68, .35)) }
    if (p.id === 'helicoptero') { f.block(.14, .5, .76, .96, -.62, -.4, ORANGE); f.block(.28, .36, .83, .89, -.4, -.398, WHITE) } if (p.id === 'heli') { f.row(0, 1.07, z + .004, 4, .04, .03, .024, GREY, 0, BLUE); f.handset(.15, .98, -1.4) } },
  caza(f) { const z = -4.71; f.dials('fighter', { x: 0, y: 2.33, z: z + .002, w: .62, h: .28 }); f.block(-.34, .34, 2.48, 2.52, z - .1, z + .05, BLACK); f.map('tablet', 0, 2.1, z + .03); f.row(0, 2.21, z, 12, .05, .03, .014, GREY, 3, AMBER);
    // Head-up display: a sloping glass on its projector.
    f.block(-.09, .09, 2.5, 2.57, z - .12, z + .03, BLACK); for (const s of [-1, 1]) f.tube([[s * .1, 2.55, z], [s * .1, 2.74, z - .07]], .006, DARK); f.add(plane(.2, .19, sight, 0, 2.65, z - .035, .35));
    for (const s of [-1, 1]) { f.block(s * .24, s * .42, 1.75, 2.1, -4.7, -3.3, DARK); for (let i = 0; i < 12; i++) f.block(s * (.27 + i % 3 * .045), s * (.295 + i % 3 * .045), 2.1, 2.112, -4.5 + (i / 3 | 0) * .1, -4.46 + (i / 3 | 0) * .1, i % 5 ? GREY : AMBER) }
    f.tube([[.27, 2.1, -4.0], [.27, 2.16, -4.01], [.27, 2.25, -4.03]], [.012, .022, .028], BLACK, 9); f.block(-.33, -.25, 2.1, 2.2, -4.1, -4.0, BLACK); f.tube([[-.33, 2.2, -4.05], [-.25, 2.2, -4.05]], .032, GREY, 10); f.tube([[-.05, 1.99, -3.95], [-.05, 2.06, -3.98], [.05, 2.06, -3.98], [.05, 1.99, -3.95]], .012, YELLOW, 7); for (const s of [-1, 1]) f.add(plane(.09, .05, mirror(.7, .35, s * .3), s * .3, 2.98, -4.62, 0, -s * .3)) }
};
CRAFT.heli = CRAFT.gunship = CRAFT.helicoptero;
const ORANGE = hex(0xd8622c);
const sight = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: (() => { const m = canvasMap(256, 256), g = m.image.getContext('2d'); g.fillStyle = 'rgba(120,220,160,.1)'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(110,255,160,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 38, 0, 7); g.stroke(); for (const [x, y, X, Y] of [[128, 70, 128, 90], [128, 166, 128, 186], [70, 128, 90, 128], [166, 128, 186, 128], [40, 60, 90, 60], [166, 60, 216, 60], [40, 200, 90, 200], [166, 200, 216, 200]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() } return m })() });
// A control yoke; the pilot's own is on the group that turns.
function yoke(f, x, y, z, r, own = false) {
  const W = own ? workshop() : f.W, o = own ? [0, 0, 0] : [x, y, z], P = (u, v, w = 0) => [o[0] + u * r, o[1] + v * r, o[2] + w];
  W.tube([P(-1, .75), P(-1.02, .2), P(-.8, -.25), P(0, -.3), P(.8, -.25), P(1.02, .2), P(1, .75)], [.013, .016, .014, .016, .014, .016, .013], BLACK, IN, 8); W.block(o[0] - .035, o[0] + .035, o[1] - r * .3 - .03, o[1] - r * .3 + .03, o[2] - .02, o[2] + .015, DARK, IN); for (const s of [-1, 1]) W.block(o[0] + s * r - .008, o[0] + s * r + .008, o[1] + r * .72, o[1] + r * .86, o[2] - .008, o[2] + .008, RED, IN);
  if (own) { const t = f.turn = new THREE.Group(); t.position.set(x, y, z); t.add(new THREE.Mesh(W.finish(), cloth)); f.group.add(t); f.ratio = .8 }
}

// --------------------------------------------------------- whole cockpits --
// Panels round openings: a wall in the plane through a, b (bottom) and d, c
// (top), with panes cut out; panes are [u0, u1, v0, v1] in fractions of it.
function wall(f, a, b, c, d, panes, col, rim = BLACK, out = [0, 0, 1]) {
  const at = (u, v) => [0, 1, 2].map(k => lerp(lerp(a[k], b[k], u), lerp(d[k], c[k], u), v)), U = [...new Set([0, 1, ...panes.flatMap(p => [p[0], p[1]])])].sort((x, y) => x - y), V = [...new Set([0, 1, ...panes.flatMap(p => [p[2], p[3]])])].sort((x, y) => x - y);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < V.length; j++) { const u = (U[i] + U[i - 1]) / 2, v = (V[j] + V[j - 1]) / 2; if (!panes.some(p => u > p[0] && u < p[1] && v > p[2] && v < p[3])) f.quad(at(U[i - 1], V[j - 1]), at(U[i], V[j - 1]), at(U[i], V[j]), at(U[i - 1], V[j]), col, out) }
  for (const [p, q, r, s] of panes) f.W.tube([at(p, r), at(q, r), at(q, s), at(p, s)], .013, rim, IN, 5, 0, true)
}
// An airliner's or a transport's flight deck. T: colours and instruments.
function flightDeck(f, p, T) {
  const [ex, ey, ez] = p.eye, w = T.half, y0 = p.seat[3], dash = ez - .98, sill = ey - .16, top = ey + .3, roof = ey + .46, nz = ez - 1.35, back = ez + 1.1, side = hex(T.wall), low = hex(T.low), panel = hex(T.panel), seat = hex(T.seat);
  // Front: two panes each side of the post, then one that turns back, then the side window.
  for (const s of [-1, 1]) {
    wall(f, [0, y0, nz - .1], [s * w * .58, y0, nz], [s * w * .52, roof, nz + .42], [0, roof, nz + .34], [[.05, .95, (sill - y0) / (roof - y0), (top - y0) / (roof - y0)]], side);
    wall(f, [s * w * .58, y0, nz], [s * w, y0, nz + .52], [s * w * .86, roof, nz + .72], [s * w * .52, roof, nz + .42], [[.07, .93, (sill - y0) / (roof - y0), (top - y0) / (roof - y0)]], side);
    wall(f, [s * w, y0, nz + .52], [s * w, y0, back], [s * w * .86, roof, back], [s * w * .86, roof, nz + .72], [[.04, .44, (sill - y0 + .02) / (roof - y0), (top - y0 - .02) / (roof - y0)]], side, BLACK, [-s, 0, 0]);
    // Side console and seats.
    f.block(s * w, s * (w - .24), y0, y0 + .48, nz + .55, ez + .2, low); f.row(s * (w - .12), y0 + .4, ez + .2, 3, .05, .03, .03, GREY);
    const x = s * abs(ex); if (s > 0) seatAt(f, x, p.seat[1], p.seat[2], y0, seat)
  }
  f.quad([-w, y0, nz - .1], [w, y0, nz - .1], [w, y0, back], [-w, y0, back], hex(0x2b2f33), [0, 1, 0]); f.quad([-w * .86, roof, nz + .3], [w * .86, roof, nz + .3], [w * .86, roof, back], [-w * .86, roof, back], side, [0, -1, 0]);
  f.quad([-w, y0, back], [w, y0, back], [w * .86, roof, back], [-w * .86, roof, back], side, [0, 0, -1]); f.block(-.3, .3, y0, y0 + 1.75, back - .03, back - .01, low);
  // Glareshield, main panel, autopilot strip.
  const gy = sill - .015; f.W.loft([[nz - .02, gy - .05], [nz + .12, gy + .01], [dash + .06, gy], [dash + .08, gy - .07]].map(([z, y]) => [[-w * .92, y, z], [w * .92, y, z], [w * .92, y - .02, z], [-w * .92, y - .02, z]]), BLACK, IN);
  f.quad([-w * .92, y0 + .3, dash - .1], [w * .92, y0 + .3, dash - .1], [w * .92, gy - .07, dash], [-w * .92, gy - .07, dash], panel, [0, 0, 1]); const tilt = -Math.atan(.1 / (gy - .07 - y0 - .3));
  f.block(-.3, .3, gy - .065, gy - .005, dash, dash + .1, panel); f.add(plane(.44, .034, poster(880, 68, (g, W, h) => { g.fillStyle = '#0a0c0e'; g.fillRect(0, 0, W, h); text(g, 'SPD 250   HDG 184   ALT 6000   V/S 0', W / 2, h / 2 + 2, 40, '#ff9a3c') }), 0, gy - .035, dash + .102)); for (const s of [-1, 1]) f.knob(s * .26, gy - .035, dash + .1, .014);
  const zy = (y, d = .006) => dash - (gy - .07 - y) * .1 / (gy - .07 - y0 - .3) + d, dy = gy - .2;
  for (const s of [-1, 1]) f.dials(T.main, { x: s * abs(ex) + (s < 0 ? .02 : -.02), y: dy, z: zy(dy), w: T.main === 'six' ? .4 : .46, h: T.main === 'six' ? .235 : .22, tilt });
  f.dials(T.centre, { x: 0, y: dy + .02, z: zy(dy + .02, .008), w: .26, h: .17, tilt }); f.map('tablet', .0, dy - .15, zy(dy - .15, .02));
  for (const s of [-1, 1]) f.row(s * abs(ex), dy - .15, zy(dy - .15), 8, .045, .028, .02, GREY, s < 0 ? 2 : -1, GREEN);
  // Pedestal: thrust levers, flaps, trim wheels, radios.
  const c0 = y0 + .56; f.block(-.13, .13, y0, c0, dash - .08, ez + .05, low); for (let i = 0; i < 5; i++) f.block(-.11, .11, c0, c0 + .005, dash + .3 + i * .13, dash + .41 + i * .13, i % 2 ? GREY : BLACK); for (let i = 0; i < 16; i++) f.block(-.09 + i % 4 * .05, -.065 + i % 4 * .05, c0 + .005, c0 + .014, dash + .33 + (i >> 2) * .13, dash + .355 + (i >> 2) * .13, i % 6 ? WHITE : AMBER);
  for (let i = 0; i < T.levers; i++) { const x = (i - (T.levers - 1) / 2) * .055; f.tube([[x, c0, dash + .13], [x, c0 + .13, dash + .16]], .009, STEEL); f.block(x - .021, x + .021, c0 + .12, c0 + .155, dash + .14, dash + .185, i > 1 ? RED : WHITE) } for (const s of [-1, 1]) f.tube([[s * .135, c0 - .02, dash + .15], [s * .155, c0 - .02, dash + .15]], .09, BLACK, 18);
  // Overhead panel.
  f.block(-.32, .32, roof - .07, roof - .01, ez - .62, ez + .15, panel); for (let i = 0; i < 40; i++) { const x = -.27 + i % 8 * .077, z = ez - .55 + (i >> 3) * .14; f.block(x - .02, x + .02, roof - .078, roof - .07, z - .03, z + .03, BLACK); f.block(x - .006, x + .006, roof - .1, roof - .078, z - .006, z + .006, [WHITE, WHITE, AMBER, WHITE, GREEN][i * 7 % 5]) }
  f.dials('compass', { x: 0, y: top + .02, z: nz + .33, w: .07, h: .07 });
  if (T.yoke) { for (const s of [-1, 1]) f.tube([[s * abs(ex), y0, dash + .16], [s * abs(ex), p.grip.y - .05, dash + .2], [s * abs(ex), p.grip.y - .03, p.grip.z - .01]], [.03, .022, .02], DARK, 9); yoke(f, -abs(ex), p.grip.y, p.grip.z, p.grip.r, true); yoke(f, abs(ex), p.grip.y, p.grip.z, p.grip.r) }
  else for (const s of [-1, 1]) { const [x, y, z] = p.grip.stick, X = s < 0 ? x : -x; f.block(X - .06, X + .06, y - .12, y - .05, z - .1, z + .1, DARK); f.tube([[X, y - .05, z], [X, y + .06, z - .02]], [.02, .028], BLACK, 9) }
  if (T.hud) { f.block(ex - .09, ex + .09, gy, gy + .03, dash - .06, dash + .06, BLACK); f.add(plane(.24, .19, sight, ex, ey + .02, dash + .14, .15)); f.tube([[ex + .125, roof - .05, dash + .3], [ex + .125, ey + .1, dash + .15]], .008, DARK) }
  for (const s of [-1, 1]) for (const e of [-1, 1]) f.block(s * abs(ex) + e * .11 - .045, s * abs(ex) + e * .11 + .045, y0 + .08, y0 + .2, dash - .2, dash - .18, STEEL)
}
function seatAt(f, x, y, z, y0, c, back = .7) { f.block(x - .23, x + .23, y - .12, y - .02, z - .3, z + .2, c); f.block(x - .15, x + .15, y0, y - .12, z - .15, z + .15, DARK); f.block(x - .22, x + .22, y - .05, y + back - .1, z + .17, z + .28, c); f.block(x - .12, x + .12, y + back - .08, y + back + .1, z + .19, z + .27, c); for (const s of [-1, 1]) f.block(x + s * .25 - .025, x + s * .25 + .025, y + .14, y + .19, z - .25, z + .2, DARK) }
const SHELL = {
  jet: (f, p) => flightDeck(f, p, { half: 1.15, wall: 0xb9b6a8, low: 0x767a76, panel: 0x5b6b78, seat: 0x2f4562, main: 'glass', centre: 'digital', levers: 2 }),
  prop: (f, p) => flightDeck(f, p, { half: .98, wall: 0xc4bda9, low: 0x8a8371, panel: 0x3e4043, seat: 0x6b5236, main: 'glass', centre: 'boat', levers: 4, yoke: true }),
  transporte: (f, p) => flightDeck(f, p, { half: 1.15, wall: 0x6d7566, low: 0x4c5347, panel: 0x25282a, seat: 0x3d4633, main: 'six', centre: 'fighter', levers: 4, yoke: true, hud: true }),
  // Police and army 4x4: thick panes in deep frames, a flat steel dash.
  armoured(f, p) {
    const army = p.id === 'jeep', side = hex(army ? 0x6d7452 : 0xa6aba5), low = hex(army ? 0x4a5138 : 0x454b4d), dark = hex(army ? 0x2a2e20 : 0x23282a), y0 = .64, w = .96, sill = 1.5, top = 2.06, roof = 2.14, zb = 1.05;
    for (const s of [-1, 1]) {
      wall(f, [0, 1.3, -1.02], [s * w, 1.3, -1.02], [s * .8, roof, -.48], [0, roof, -.48], [[.05, .93, .22, .9]], side, BLACK); for (const k of [.035]) wall(f, [0, 1.34, -1.02 - k], [s * w, 1.34, -1.02 - k], [s * .8, roof, -.48 - k], [0, roof, -.48 - k], [[.045, .935, .2, .92]], dark, dark);
      wall(f, [s * w, y0, -1.02], [s * w, y0, zb], [s * w, 1.36, zb], [s * w, 1.36, -1.02], [], low, BLACK, [-s, 0, 0]); wall(f, [s * w, 1.36, -1.02], [s * w, 1.36, zb], [s * .8, roof, zb], [s * .8, roof, -.48], [[.34, .6, .14, .8], [.7, .95, .14, .8]], side, BLACK, [-s, 0, 0]);
      f.tube([[s * .93, 1.2, -.1], [s * .89, 1.22, -.08], [s * .89, 1.22, .06], [s * .93, 1.2, .08]], .012, STEEL); for (const y of [.8, 1.28]) for (let i = 0; i < 6; i++) f.tube([[s * .955, y, -.8 + i * .3], [s * .945, y, -.8 + i * .3]], .012, GREY, 7);
      f.block(s * 1.12, s * 1.32, 1.46, 1.78, -.96, -.885, BLACK); f.add(plane(.17, .28, mirror(.5, .8, s * .3), s * 1.22, 1.62, -.88))
    }
    f.quad([-w, y0, -1.02], [w, y0, -1.02], [w, y0, zb], [-w, y0, zb], hex(0x26292a), [0, 1, 0]); f.quad([-.8, roof, -.48], [.8, roof, -.48], [.8, roof, zb], [-.8, roof, zb], side, [0, -1, 0]); f.quad([-w, y0, zb], [w, y0, zb], [.8, roof, zb], [-.8, roof, zb], low, [0, 0, -1]); f.tube([[0, roof, .35], [0, roof - .03, .35]], .36, dark, 20); f.tube([[-.12, roof - .045, .35], [.12, roof - .045, .35]], .012, STEEL);
    // Bonnet, seen over the sill.
    f.quad([-.8, 1.28, -2.3], [.8, 1.28, -2.3], [.92, 1.45, -1.06], [-.92, 1.45, -1.06], hex(army ? 0x5a6338 : 0x17352b), [0, 1, 0]); for (const x of [-.36, .36]) f.block(x - .2, x + .2, 1.36, 1.385, -1.9, -1.5, BLACK);
    // Dash: a box with a shelf, dials before the wheel, switches with guards.
    f.block(-w + .02, w - .02, 1.1, 1.44, -1.0, -.66, dark); f.block(-w + .02, w - .02, 1.44, 1.46, -1.02, -.62, BLACK); f.block(-.22, .22, y0, 1.1, -.95, -.6, low); f.dials('amber', { x: -.42, y: 1.345, z: -.655, w: .38, h: .17 });
    f.row(.0, 1.36, -.66, 6, .045, .02, .034, STEEL, 0, RED); f.row(0, 1.29, -.66, 6, .045, .03, .02, GREY, 2, AMBER); f.map('tablet', .02, 1.53, -.66, -.15); f.tube([[.35, 1.32, -.66], [.35, 1.32, -.6], [.75, 1.32, -.6], [.75, 1.32, -.66]], .013, STEEL); f.block(.4, .7, 1.14, 1.27, -.66, -.652, low);
    const c = { cowl: 1.5, dash: -.58, fl: y0, sx: .42, hip: 1.1 }; KIT.radio(f, c); if (!army) KIT.siren(f, { ...c, cowl: 1.55 }); f.lever('floor', .02, y0 + .2, -.32); f.lever('short', .11, y0 + .2, -.22, YELLOW); f.block(-.16, .2, y0, y0 + .2, -.6, .2, low); f.pedals(-.42, y0 + .05, -.75); f.wheel(p.grip, { spokes: 3, thick: .017, trim: GREY }); f.column(p.grip, -.66); seatAt(f, .42, 1.1, .08, y0, hex(army ? 0x4c5338 : 0x2a2e30));
    if (army) { f.block(.12, .17, .9, 1.5, -.55, -.5, BLACK); f.block(.11, .18, .86, 1.0, -.56, -.48, WOOD); f.W.stack([[1.46, .24, .28, -.82, 1, .5], [1.54, .26, .3, -.82, 1, .5], [1.61, .16, .18, -.82, 1, .5]], hex(0x4a5132), IN, 3, 4) } else { f.block(.35, .6, 1.46, 1.5, -.9, -.72, WHITE); KIT.binoculars(f, { sx: -.05, cowl: 1.46, dash: -.7 }) }
  },
  // The driver of the tank lies low in the hull and sees through three blocks.
  tank(f, p) {
    const [ex, ey, ez] = p.eye, paint = hex(0xc9cbb8), low = hex(0x8f937f), z = ez - .42, L = ex - .56, R = ex + .56, y0 = .5, roof = ey + .24;
    const A = [[L, z + .3], [ex - .2, z], [ex + .2, z], [R, z + .3]]; for (let i = 0; i < 3; i++) { const [a, b] = [A[i], A[i + 1]], v = y => (y - y0) / (roof - y0); wall(f, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], roof, b[1]], [a[0], roof, a[1]], [[.06, .94, v(ey - .1), v(ey + .11)]], paint, BLACK); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; f.block(m[0] - .15, m[0] + .15, ey + .125, ey + .17, m[1], m[1] + .05, BLACK); f.block(m[0] - .13, m[0] + .13, ey + .135, ey + .16, m[1] + .05, m[1] + .055, hex(0x3b2a20)) }
    for (const [x, o] of [[L, 1], [R, -1]]) f.quad([x, y0, z + .3], [x, y0, ez + .7], [x, roof, ez + .7], [x, roof, z + .3], paint, [o, 0, 0]); f.quad([L, roof, z], [R, roof, z], [R, roof, ez + .7], [L, roof, ez + .7], paint, [0, -1, 0]); f.quad([L, y0, z], [R, y0, z], [R, y0, ez + .7], [L, y0, ez + .7], hex(0x30332a), [0, 1, 0]); f.quad([L, y0, ez + .7], [R, y0, ez + .7], [R, roof, ez + .7], [L, roof, ez + .7], low, [0, 0, -1]);
    // The hatch over the head, shells and boxes at the sides, pipes.
    f.tube([[ex, roof - .001, ez], [ex, roof - .03, ez]], .27, low, 18); f.tube([[ex - .1, roof - .05, ez + .1], [ex + .1, roof - .05, ez + .1]], .012, RED); f.dials('tank', { x: ex, y: ey - .235, z: z + .055, w: .4, h: .15, tilt: .25 }); f.block(ex - .22, ex + .22, ey - .33, ey - .15, z, z + .035, hex(0x3a3f30)); f.map('phone', ex + .34, ey - .2, z + .27, -.6); for (const [x, y, n] of [[L + .08, ey - .25, 4], [L + .08, ey - .32, 4]]) for (let i = 0; i < n; i++) f.block(L, L + .02, y - .015, y + .015, z + .4 + i * .06, z + .43 + i * .06, i === 1 ? AMBER : BLACK);
    for (let i = 0; i < 3; i++) f.tube([[L + .03, y0, z + .5 + i * .05], [L + .03, roof - .06, z + .5 + i * .05], [L + .2, roof - .03, z + .5 + i * .05]], .011, [GREY, YELLOW, RED][i]); for (let i = 0; i < 4; i++) f.tube([[R - .1, y0 + .06 + i * .13, ez - .1], [R - .1, y0 + .06 + i * .13, ez + .55]], .055, i % 2 ? hex(0x6d6a3c) : low, 10); f.block(R - .12, R, ey - .1, ey + .1, ez, ez + .3, hex(0x556042));
    // The handlebar with its twist grips.
    const g = p.grip; f.tube([[ex, y0, g.z - .05], [ex, g.y - .05, g.z - .03]], .03, DARK, 9); f.tube([[ex - g.r - .05, g.y, g.z + .03], [ex - g.r * .5, g.y, g.z], [ex, g.y - .04, g.z - .03], [ex + g.r * .5, g.y, g.z], [ex + g.r + .05, g.y, g.z + .03]], .013, STEEL); for (const s of [-1, 1]) f.tube([[ex + s * (g.r - .06), g.y, g.z + .012], [ex + s * (g.r + .06), g.y, g.z + .032]], .02, BLACK, 9); f.pedals(ex, y0 + .04, z + .12, false)
  }
};

const cabins = {};
function cabinOf(p) {
  if (cabins[p.id]) return cabins[p.id];
  cloth ??= skinMaterials({ body: { wheels: [[1]] } }, false); if (!walls) { walls = skinMaterials({ body: { wheels: [[1]] } }, false); walls[0].side = THREE.DoubleSide }
  if (p.kind) return cabins[p.id] = p.kind.helmet ? bikeCabin(p) : p.cab.bus ? busCabin(p) : p.cab.lorry ? lorryCabin(p) : carCabin(p);
  const f = new Fit(p); (p.shell ? SHELL[p.shell] : CRAFT[p.id])(f, p); return cabins[p.id] = f.finish()
}
function paintFaces(cabin, s) { for (const { style, map } of cabin.faces) { const c = map.image; DIALS[style](c.getContext('2d'), c.width, c.height, s); map.needsUpdate = true } }

export { placeOf, PLACES, cabinOf, paintFaces, cabinMap };
