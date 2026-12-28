import { hub } from '../../core/hub.js';
import { T } from '../../scene/world.js';
import { clink, thud } from '../../scene/sfx.js';
import { enterRoom, growSet, leaveRoom, openSet } from '../rooms.js';
import '../platos/comunes.js';
import { addStep } from '../pasos.js';

// H17: Dani's engine, taken to pieces by hand in Nerea's workshop. Every piece
// is a thing of its own that can be on the engine, in her hands or on the sheet.
//   stage: {motor: 'despiece', piezas: n}   the first n pieces lie on the sheet; {mano: true}, the last one is in somebody's hand
//   the sheet        x -4.0..-1.5, z -5.95..-4.55, on the floor
//   by the engine    {x: -2.9, z: -6.65, a: 0}
//   the switch       [-2.12, .78, -7.14], on its bracket; kneel at {x: -2.12, z: -6.55, a: 0}
//   the last piece   lies at [-1.8, .05, -4.83] once on the sheet
const { PI, sin, cos, min, max, hypot, abs } = Math;
const AT = [-2.9, 0, -7.6], RED = 0xa8332a, STEEL = 0x8d9392, DARK = 0x2b3036, BRASS = 0xb98a3e, IRON = 0x59646a;
const kinds = new Map(), paint = k => { if (!kinds.has(k)) kinds.set(k, new T.MeshLambertMaterial({ color: k })); return kinds.get(k) };
const put = (g, geo, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, paint(k)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m };
const box = (w, h, d) => new T.BoxGeometry(w, h, d), tube = (r, h, n = 18, r1 = r) => new T.CylinderGeometry(r1, r, h, n), ring = (r, t, n = 26) => new T.TorusGeometry(r, t, 7, n);

// name, turns of the spanner, place on the engine, turn when it lies on the sheet,
// place there, and what it looks like about its own middle.
const PIEZAS = [
  { name: 'la correa', turns: 2, at: [.6, .66, 0], lie: [0, 0, PI / 2], to: [-3.7, .03, -5.68], make(g) { const c = put(g, ring(.17, .014, 34), 0x1d2022, 0, 0, 0, 0, PI / 2); c.scale.y = 1.28 } },
  { name: 'el filtro', turns: 2, at: [-.3, 1.2, -.12], lie: [0, 0, 0], to: [-3.22, .06, -5.66], make(g) { put(g, tube(.1, .09, 22), DARK); put(g, tube(.105, .014, 22), STEEL, 0, .05); put(g, tube(.012, .05, 8), BRASS, 0, .07); for (let i = 0; i < 16; i++) put(g, box(.006, .07, .012), 0x9a8a62, .101 * cos(i * PI / 8), 0, .101 * sin(i * PI / 8)) } },
  { name: 'los cables', turns: 1, at: [.02, 1.17, .1], lie: [0, .2, 0], to: [-2.75, .02, -5.66], make(g) { for (let i = 0; i < 3; i++) { const c = new T.CatmullRomCurve3([[-.26 + i * .26, -.03, -.02], [-.2 + i * .22, .05, .05], [.05 + i * .1, .05 + i * .012, .1], [.3, -.01, .12]].map(p => new T.Vector3(...p))); put(g, new T.TubeGeometry(c, 14, .009, 6), 0x23262d); put(g, tube(.017, .05, 10), 0x15181b, -.26 + i * .26, -.045, -.02) } put(g, tube(.045, .07, 14), 0x6b3a24, .32, -.01, .12) } },
  { name: 'las bujías', turns: 3, at: [0, 1.09, .1], lie: [PI / 2, 0, 0], to: [-2.2, .03, -5.66], make(g) { for (let i = -1; i < 2; i++) { put(g, tube(.017, .05, 6), STEEL, i * .26); put(g, tube(.011, .06, 12), 0xf0ece0, i * .26, .05); put(g, tube(.005, .02, 8), BRASS, i * .26, .088); put(g, tube(.01, .035, 10), 0xb8bec4, i * .26, -.04); put(g, box(.004, .012, .016), STEEL, i * .26, -.062) } } },
  { name: 'la tapa de balancines', turns: 3, at: [0, 1.02, -.03], lie: [0, 0, 0], to: [-3.55, .07, -5.28], make(g) { put(g, box(.78, .07, .24), RED, 0, -.02); put(g, box(.7, .05, .19), RED, 0, .03); for (let i = 0; i < 6; i++) put(g, box(.012, .012, .15), 0x8a2a22, -.27 + i * .108, .06); for (const x of [-.34, 0, .34]) for (const z of [-.1, .1]) put(g, tube(.012, .018, 6), 0xc4cacb, x, .022, z) } },
  { name: 'la bomba de agua', turns: 3, at: [.36, .74, .32], lie: [-PI / 2, 0, .5], to: [-2.72, .07, -5.28], make(g) { put(g, tube(.1, .06, 24), IRON, 0, 0, 0, PI / 2); put(g, tube(.06, .1, 20), STEEL, 0, 0, .03, PI / 2); put(g, tube(.022, .13, 12), IRON, .1, .05, 0, 0, 0, -.9); put(g, tube(.018, .1, 12), IRON, -.09, -.06, 0, 0, 0, -.9); for (let i = 0; i < 5; i++) put(g, tube(.009, .02, 6), 0xc4cacb, .078 * cos(i * 1.257), .078 * sin(i * 1.257), .035, PI / 2) } },
  { name: 'el carburador', turns: 3, at: [-.3, 1.1, -.12], lie: [0, .6, 0], to: [-2.18, .08, -5.26], make(g) { put(g, box(.12, .1, .12), 0xa9a08a); put(g, tube(.05, .05, 18), 0x9aa0a4, 0, .07); put(g, tube(.045, .06, 16), BRASS, .07, -.02, 0, 0, 0, PI / 2); put(g, tube(.007, .09, 6), STEEL, -.07, .03, .03, PI / 2); put(g, box(.014, .05, .014), STEEL, -.075, .05, .07) } },
  { name: 'el colector', turns: 4, at: [0, .86, -.29], lie: [-PI / 2, 0, 0], to: [-3.5, .06, -4.86], make(g) { put(g, tube(.05, .66, 16), 0x6b4a3a, 0, 0, -.06, 0, 0, PI / 2); for (const x of [-.26, 0, .26]) { put(g, tube(.034, .08, 14), 0x7a5444, x, 0, 0, PI / 2); put(g, box(.1, .09, .014), 0x59463c, x, 0, .04) } put(g, tube(.042, .16, 14), 0x6b4a3a, .33, -.07, -.06) } },
  { name: 'la culata', turns: 4, at: [0, .92, 0], lie: [0, 0, 0], to: [-2.72, .09, -4.84], make(g) { put(g, box(.86, .13, .36), 0x9aa0a4); for (let i = 0; i < 9; i++) put(g, box(.06, .09, .38), 0x8a9094, -.38 + i * .095); for (const x of [-.26, 0, .26]) put(g, tube(.05, .012, 18), 0x6d7478, x, .068) } },
  { name: 'la junta', turns: 1, at: [0, .845, 0], lie: [0, 0, 0], to: [-2.72, .015, -4.4], make(g) {
    const s = new T.Shape(); s.moveTo(-.42, -.17); s.lineTo(.42, -.17); s.lineTo(.42, .17); s.lineTo(-.42, .17); s.lineTo(-.42, -.17);
    for (const x of [-.26, 0, .26]) { const h = new T.Path(); h.absarc(x, 0, .095, 0, 2 * PI, true); s.holes.push(h) }
    put(g, new T.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false, curveSegments: 18 }), 0x6f5a3c, 0, .003, 0, PI / 2); for (const x of [-.26, 0, .26]) put(g, ring(.1, .005), 0xb98a3e, x, .003, 0, PI / 2)
  } },
  { name: 'el racor del combustible', turns: 4, at: [-.56, .72, .22], lie: [0, 0, PI / 2], to: [-1.8, .035, -4.83], make(g) { put(g, tube(.03, .035, 6), BRASS); put(g, tube(.019, .1, 14), BRASS); put(g, tube(.024, .012, 14), 0x8a6428, 0, .03); for (let i = 0; i < 5; i++) put(g, ring(.0195, .0022, 16), 0xd9b064, 0, -.026 - i * .005, 0, PI / 2); put(g, tube(.011, .02, 12), DARK, 0, .046) } }
];
const label = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t }) };

growSet('taller', {
  build(kit) {
    const all = this.despiece = new T.Group(); kit.scene.add(all);
    // The block, that stays where it is.
    const b = new T.Group(); b.position.set(...AT); all.add(b);
    put(b, box(.92, .4, .42), RED, 0, .63); put(b, box(.8, .1, .34), 0x3b4146, 0, .39); put(b, box(.96, .03, .44), 0x8a2a22, 0, .5);
    for (const x of [-.26, 0, .26]) { put(b, tube(.088, .012, 24), 0x15181b, x, .832); put(b, tube(.08, .01, 24), 0xaab0b2, x, .836) }
    for (const [x, y] of [[-.3, .66], [-.05, .7], [.12, .58]]) put(b, tube(.035, .02, 14), 0x7a241d, x, y, .215, PI / 2);
    put(b, tube(.15, .05, 26), DARK, .52, .6, 0, 0, 0, PI / 2); put(b, tube(.06, .06, 20), DARK, .52, .82, 0, 0, 0, PI / 2); put(b, tube(.2, .06, 30), 0x3b4146, -.51, .62, 0, 0, 0, PI / 2);
    put(b, tube(.04, .24, 14), IRON, -.12, .56, .27, 0, 0, PI / 2);
    // The switch on its bracket: turned to off, and nothing in the slot.
    const s = new T.Group(); s.position.set(.78, .78, .44); b.add(s);
    put(s, box(.05, .5, .03), 0x6b4a2c, 0, -.3, -.02); put(s, box(.26, .19, .03), DARK);
    const face = new T.Mesh(new T.PlaneGeometry(.25, .18), label(320, 230, (g, w, h) => { g.fillStyle = '#23272b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#59646a'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#e4e0d2'; g.font = '700 25px Verdana'; g.textAlign = 'center'; g.fillText('APAGADO', w * .24, h * .2); g.fillText('MARCHA', w * .77, h * .2); g.font = '600 17px Verdana'; g.fillText('ARRANQUE', w * .8, h * .88); g.strokeStyle = '#c0392b'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * .34, h * .28); g.lineTo(w * .4, h * .36); g.stroke() })); face.position.z = .0155; s.add(face);
    put(s, tube(.034, .02, 26), 0xc4cacb, 0, -.008, .02, PI / 2); put(s, tube(.026, .024, 26), BRASS, 0, -.008, .021, PI / 2); put(s, box(.0065, .034, .004), 0x08090a, 0, -.008, .0335, 0, 0, .72);
    // The sheet, a little creased.
    const g = new T.PlaneGeometry(2.55, 1.9, 40, 30).rotateX(-PI / 2), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setXYZ(i, x + .02 * sin(z * 7), .008 + .006 * (sin(x * 9 + z * 4) * cos(z * 11 - x * 3)) ** 2, z + .025 * sin(x * 5)) }
    g.computeVertexNormals(); const sheet = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0xe6e0cf, side: T.DoubleSide })); sheet.position.set(-2.74, 0, -5.02); all.add(sheet);
    this.piezas32 = PIEZAS.map(p => { const o = new T.Group(); p.make(o); o.traverse(m => { m.frustumCulled = false }); all.add(o); return o })
  },
  stage({ motor, piezas = 0, mano = false }) {
    const on = this.despiece.visible = motor === 'despiece'; if (!on) return;
    this.motor.visible = this.panel.visible = false; this.piezas32.forEach((o, i) => { i < piezas ? laid(o, i) : fitted(o, i); o.visible = !(mano && i === PIEZAS.length - 1) })
  }
});
const fitted = (o, i, turn = 0, out = 0) => { const p = PIEZAS[i].at; o.position.set(AT[0] + p[0], AT[1] + p[1] + out * (p[2] > .2 || p[2] < -.2 ? .01 : .05), AT[2] + p[2] + (p[2] > .2 ? .04 : p[2] < -.2 ? -.02 : 0) * out); o.rotation.set(0, 0, turn); o.scale.setScalar(1) };
const laid = (o, i) => { const p = PIEZAS[i]; o.position.set(...p.to); o.rotation.set(...p.lie); o.scale.setScalar(1) };

// {type: 'desmontar', x, z, r, enter, lines: [[...], ...], tarp: [lines, lines], end}: into the workshop from
// that place, the tarp off, and the engine to pieces: loosen, take out, walk to the sheet, leave it there.
// lines[i] is said when the piece i comes out. Nothing hurries her and nothing can go wrong.
const lit = new T.Color(0xffb52e), V = new T.Vector3(), W = new T.Vector3();
addStep('desmontar', {
  enter(s, S) { S.i = -2; S.turn = 0; hub.selectWeapon?.(0) },
  play(s, S, dt, api) {
    const w = hub.walker;
    if (!S.room) {
      if (!w) { S.note = 'Para junto al taller'; if (hypot(hub.x - s.x, hub.z - s.z) < s.r && abs(hub.speed) < 2) S.prompt = [s.enter, () => hub.toggleVehicle()]; return }
      S.note = s.text0; if (hypot(w.x - s.x, w.z - s.z) < s.r && !w.task) S.prompt = [s.enter, () => {
        const r = openSet('taller'); Object.assign(r, { door: { x: w.x, z: w.z, yaw: w.yaw + PI }, exit: { x: 0, z: 0, r: 0 }, start: { x: -1.7, z: -3.9, yaw: -.35 }, prompt: () => S.act || [] });
        r.stage({ motor: 'lona', casco: true, puerta: 'cerrada' }); if (enterRoom(r)) { S.room = r; r.solids.push(S.mat = [-2.74, -5.02, 1.2, .9, 0, .5]) }
      }]; return
    }
    const r = S.room, p = r.scene && here(); S.act = null;
    if (!p) { S.room = null; return }
    // By the engine, and looking its way.
    const near = hypot(p.x - AT[0], p.z - AT[2]) < 1.75, mat = hypot(max(0, abs(p.x + 2.74) - 1.28), max(0, abs(p.z + 5.02) - .95)) < .75;
    // Coming to the engine, or to the sheet with something in her hands, she looks down at it.
    if ((near && !S.held) !== S.byEngine) { S.byEngine = near && !S.held; if (S.byEngine) S.look = 1.1 } if (mat !== S.byMat) { S.byMat = mat; if (mat && S.held) S.look = 1.1 }
    if (S.look > 0) { S.look -= dt; w.pitch += ((S.held ? -.62 : -.5) - w.pitch) * min(1, dt * 5) }
    if (S.i < 0) {
      S.note = s.text1; if (!near || api.talking() && S.i === -1) return;
      S.act = [S.i === -2 ? 'Quitar la lona' : 'Tirar de la lona', () => { hub.emit('chore', 'box'); if (S.i === -2) { r.stage({ motor: 'resbala', puerta: 'cerrada' }); api.say(s.tarp[0]) } else { r.stage({ motor: 'despiece', puerta: 'cerrada' }); api.say(s.tarp[1]) } S.i++ }]; return
    }
    const q = PIEZAS[S.i], o = r.piezas32[S.i];
    if (!q) { S.note = s.text2; if (!api.talking() && (S.end = (S.end || 0) + dt) > 1.6) { r.solids.splice(r.solids.indexOf(S.mat), 1); leaveRoom(); api.next() } return }
    const total = ' (' + S.i + ' de ' + PIEZAS.length + ')';
    if (S.fly) {
      // Down onto the sheet, without letting it drop.
      S.fly = min(1, S.fly + dt * 1.5); const k = S.fly * S.fly * (3 - 2 * S.fly); o.position.lerpVectors(S.from, V.set(...q.to), k); o.rotation.set(q.lie[0] * k, S.yaw * (1 - k) + q.lie[1] * k, q.lie[2] * k); o.scale.setScalar(1);
      if (S.fly >= 1) { S.fly = 0; S.held = false; S.turn = 0; laid(o, S.i); clink(.25); S.i++ } return
    }
    if (S.held) {
      // In her hands, in front of her.
      const c = r.camera; W.set(0, -.13, -.62).applyQuaternion(c.quaternion).add(c.position); o.position.lerp(W, min(1, dt * 9)); S.yaw = -hub.walker.yaw; o.rotation.set(-.15, S.yaw + .25 * sin(S.t * .6), .06 * sin(S.t * .9)); o.scale.setScalar(q.name === 'la culata' || q.name === 'el colector' || q.name === 'la tapa de balancines' ? .62 : .85);
      S.note = 'Déjala en la sábana, en su sitio' + total; if (mat) S.act = ['Dejar ' + q.name, () => { S.fly = .001; S.from = o.position.clone() }]; return
    }
    S.note = s.text + total;
    if (S.work > 0) { S.work -= dt; const k = S.turn - max(0, S.work) / .75; fitted(o, S.i, S.i === 0 || q.turns < 2 ? 0 : .16 * sin(k * PI) * (S.work > 0 ? 1 : 0), k / q.turns); if (S.work <= 0 && S.turn < q.turns) clink(.18); return }
    glow(o, near ? .28 + .2 * sin(S.t * 3) : .16);
    if (!near) { S.note = 'Acércate al motor' + total; return }
    if (S.turn < q.turns) S.act = ['Aflojar ' + q.name + (q.turns > 1 ? ' · ' + (S.turn + 1) + '/' + q.turns : ''), () => { S.turn++; S.work = .75; glow(o, 0); clink(.3) }];
    else if (!api.talking()) S.act = ['Sacar ' + q.name, () => { glow(o, 0); S.held = true; thud(); api.say(s.lines[S.i]) }]
  },
  aims: (s, S) => S.room ? [] : [{ x: s.x, z: s.z, r: 5 }]
});
const here = () => hub.action?.interior?.position;
// The one that comes next shows by itself. Its paint is its own from then on.
function glow(o, k) { o.traverse(m => { if (!m.isMesh) return; if (!m.userData.own) { m.material = m.material.clone(); m.userData.own = true } m.material.emissive.copy(lit); m.material.emissiveIntensity = k }) }
