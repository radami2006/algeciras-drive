import { hub } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { armoury } from './armoury.js';
import { addRoom } from './rooms.js';
import { euros, offer, openShop } from './gunshops.js';
import { Gun, gunModel } from '../scene/gunmodels.js';
import { clink, switchClick } from '../scene/sfx.js';
import { T } from '../scene/world.js';

// Inside the gun shops: three shops, each with its own plan, stock and keeper.
// Every weapon with a price hangs somewhere, read from WEAPONS: look at one and
// K takes it down, K again buys it; looking at its empty place puts it back.
// The counter opens the full shop. Walls, floor and ceiling carry their light
// baked in the vertices, so a room is some 35 draw calls and three lamps.
const { PI, sin, cos, abs, max, min, hypot, atan2, floor } = Math;
const H = 3, INK = 0x2b2622, STEEL = 0x70777d, BRASS = 0xb98a3c;
const KINDS = {
  // A bright modern shop: green and brass, a double-sided stand in the middle.
  armeria: {
    w: 8, d: 9, back: [2.05, 3.15, 2.2], store: [1.3, 3.9], wall: '#d9d2bd', dado: '#24453a', style: 'panel', floor: 'tiles', trim: 0x24453a, wood: 0x8b5a34, top: 0xc99a62, felt: 0x2e5a4c, warm: [1, .86, .66],
    lamps: [[-1.7, 1.9], [1.7, 1.9], [-1.9, -.5], [1.9, -.5], [0, -3.2]],
    long: [[-4, .55, PI / 2, 2, 4], [4, 1.75, -PI / 2, 2, 3]], short: [[-.13, .55, -PI / 2, 4, 2], [.13, .55, PI / 2, 4, 2]],
    counter: [-3.98, -2.05, 1.75, 'x', 6], keeper: { x: -.6, z: -2.95, yaw: PI, voice: 'Armera', shape: 'nerea', skin: 0xd49a72, top: 0x2d5a49, bottom: 0x2b2f38, hair: 0x7a3520, face: 0, tall: 1, wide: 1 },
    sign: 'EL LEVANTAZO', sub: 'ARMERÍA · DESDE 1974', ink: '#e6c27a', ground: '#1d2a22',
    posters: [['LEVANTE FUERTE', 'Hoy se tira|con el viento a favor', '#d8703c'], ['¿DESCARGADA?', 'Compruébalo tú.|Y luego otra vez.', '#24453a'], ['CHALECOS', 'Talla única:|la que te salve', '#2f5a86'], ['LUNES CERRADO', 'Los demás días|también cansa', '#8a2f28']]
  },
  // An old, narrow one: a long counter on the right and the workshop behind.
  armas: {
    w: 5.8, d: 11, back: [-2.35, -1.15, 3.1], store: [-2.8, 1.9], wall: '#cdb48a', dado: '#5a2f1c', style: 'plaster', floor: 'clay', trim: 0x4a2817, wood: 0x6b3d20, top: 0x8a5228, felt: 0x6e2a22, warm: [1, .78, .52],
    lamps: [[-.9, 4], [-.9, 1.6], [-.9, -.8], [2.1, 1.4], [0, -4]],
    long: [[-2.9, 2.35, PI / 2, 3, 4], [-2.9, -.55, PI / 2, 1, 3]], short: [[.55, -2.4, PI, 4, 3]],
    counter: [1.05, 3.4, -1.2, 'z', 6], keeper: { x: 2.05, z: 1.2, yaw: -PI / 2, voice: 'Maestro', shape: 'flatcap', skin: 0xbf8259, top: 0x7a3f38, bottom: 0x4b4a48, hair: 0xb8b4ad, face: 2, tall: .95, wide: 1.06 },
    sign: 'TÍO CURRO', sub: 'ARMERÍA Y TALLER', ink: '#f0d9a6', ground: '#3a2016',
    posters: [['HOY NO SE FÍA', 'Mañana sí.|Vuelva mañana.', '#7a2a1c'], ['SE ARREGLAN', 'Cerrojos, muelles|y malos humores', '#4a5a34'], ['SILENCIO', 'El maestro|está ajustando', '#33475c'], ['CARTUCHOS', 'Por cajas.|Sueltos, ni uno.', '#a8622c']]
  },
  // A hunting lodge: timber, stone, a hearth and trophies.
  tiro: {
    w: 11, d: 7.6, back: [-1.35, -.2, 2.3], store: [-2.7, 1], wall: '#9a6a3e', dado: '#7a4e2a', style: 'logs', floor: 'planks', trim: 0x3f2a18, wood: 0x7a4e2a, top: 0xa8743f, felt: 0x3f5a34, warm: [1, .82, .58],
    lamps: [[-3.4, 1.6], [0, 1.2], [3.2, 1.2], [-3.6, -2.2], [2.4, -2.1]],
    long: [[2.55, -3.8, PI, 4, 4]], short: [[-5.5, 1.75, PI / 2, 4, 3]],
    counter: [-5.48, -1.35, -1.75, 'x', 6], keeper: { x: -3.6, z: -2.35, yaw: PI, voice: 'Cazador', shape: 'jacket', skin: 0xe3b18c, top: 0x5b6340, bottom: 0x6a5f4c, hair: 0x5b3522, face: 5, tall: 1.03, wide: 1.05 },
    sign: 'LA PERDIZ', sub: 'CAZA Y TIRO', ink: '#efe6cf', ground: '#23351f',
    posters: [['XII TIRADA', 'Pago del Humo|Domingo a las nueve', '#23351f'], ['COTO DE ARRIBA', 'Al jabalí,|de usted', '#7a4e2a'], ['NO DISPARAR', 'dentro del local.|Va por ti, Paco.', '#8a2f28'], ['SE BUSCA PERRO', 'Atiende por Plomo.|Muerde a Paco.', '#c08a2e']]
  }
};

// ---- helpers ----
const sold = WEAPONS.map((w, i) => i).filter(i => WEAPONS[i].price);
const boxOf = i => { const g = gunModel(i, 0).geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox };
const lengthOf = i => { const b = boxOf(i); return b.max.z - b.min.z };
// Copies one Gun into another, turned and moved.
const m4 = new T.Matrix4(), e3 = new T.Euler(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
function put(G, A, x, y, z, yaw = 0, { rx = 0, rz = 0, s = 1 } = {}) {
  m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx, yaw, rz, 'YXZ')), s3.set(s, s, s));
  for (let i = 0; i < A.p.length; i += 3) {
    v3.set(A.p[i], A.p[i + 1], A.p[i + 2]).applyMatrix4(m4); G.p.push(v3.x, v3.y, v3.z);
    v3.set(A.n[i], A.n[i + 1], A.n[i + 2]).applyQuaternion(q4); G.n.push(v3.x, v3.y, v3.z)
  }
  for (const c of A.c) G.c.push(c);
  for (const g of A.g) G.g.push(g)
}
const made = f => { const G = new Gun(); f(G); return G };
// Flat pictures out of one canvas, all in one mesh.
class Quads {
  constructor(W, D) { this.p = []; this.u = []; this.i = []; this.W = W; this.D = D }
  // Centre, size, the way it faces (0 looks to -z), and pixels of the canvas.
  add(x, y, z, w, h, yaw, [a, b, c, d]) {
    const o = this.p.length / 3, X = cos(yaw) * -w / 2, Z = sin(yaw) * -w / 2, { W, D } = this;
    this.p.push(x - X, y - h / 2, z - Z, x + X, y - h / 2, z + Z, x + X, y + h / 2, z + Z, x - X, y + h / 2, z - Z);
    this.u.push(a / W, 1 - (b + d) / D, (a + c) / W, 1 - (b + d) / D, (a + c) / W, 1 - b / D, a / W, 1 - b / D); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  mesh(material) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeVertexNormals();
    return new T.Mesh(g, material)
  }
}
function canvas(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t
}
const cached = new Map(), once = (key, f) => { if (!cached.has(key)) cached.set(key, f()); return cached.get(key) };
const noise = n => { const s = sin(n * 127.1 + 3.7) * 43758.5453; return s - floor(s) };

// Two metres of wall, floor to ceiling, by style.
const wallMap = (k, K) => once('wall' + k, () => canvas(512, 768, c => {
  c.fillStyle = K.wall; c.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 5000; i++) { c.fillStyle = noise(i) > .5 ? '#ffffff0b' : '#0000000c'; c.fillRect(noise(i + .3) * 512, noise(i + .6) * 768, 2 + noise(i + .1) * 14, 2) }
  if (K.style === 'logs') {
    for (let j = 0; j < 12; j++) {
      const y = j * 64, g = c.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, '#2a180c'); g.addColorStop(.12, '#8f6238'); g.addColorStop(.45, ['#b98350', '#ad784a', '#a5703f'][j % 3]); g.addColorStop(.85, '#6d4524'); g.addColorStop(1, '#22130a');
      c.fillStyle = g; c.fillRect(0, y, 512, 64);
      for (let i = 0; i < 26; i++) { c.fillStyle = noise(j * 40 + i) > .5 ? '#3a1f0e30' : '#e0b07a22'; c.fillRect(noise(j * 31 + i) * 480, y + 8 + noise(j * 17 + i * 3) * 46, 40 + noise(i) * 160, 1.5) }
    }
    return
  }
  // Panelled dado with its rail.
  const y = 768 - 256; c.fillStyle = K.dado; c.fillRect(0, y, 512, 256); c.fillStyle = '#ffffff24'; c.fillRect(0, y, 512, 4); c.fillStyle = '#00000066'; c.fillRect(0, y + 12, 512, 4); c.fillRect(0, 738, 512, 3);
  for (let i = 0; i < 4; i++) { const x = i * 128 + 14; c.fillStyle = '#00000050'; c.fillRect(x, y + 32, 100, 186); c.fillStyle = '#ffffff16'; c.fillRect(x + 4, y + 36, 96, 182); c.fillStyle = K.dado; c.fillRect(x + 5, y + 37, 90, 176) }
  if (K.style === 'plaster') for (let i = 0; i < 40; i++) { const r = 20 + noise(i) * 70; const X = noise(i + 9) * 512, Y = noise(i + 5) * 480, g = c.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, i % 2 ? '#8a5a2a18' : '#fff0cc1c'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(X - r, Y - r, 2 * r, 2 * r) }
}));
const floorMap = (k, K) => once('floor' + k, () => canvas(512, 512, c => {
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const v = noise(i * 8.3 + j * 3.1);
    if (K.floor === 'tiles') { // Hydraulic tiles: a star over two tones.
      const x = i * 64, y = j * 64; c.fillStyle = '#b9b19a'; c.fillRect(x, y, 64, 64); c.fillStyle = '#d3ccb8'; c.fillRect(x + 1, y + 1, 62, 62);
      c.fillStyle = '#3d5a50'; for (const [a, b] of [[0, 0], [64, 0], [0, 64], [64, 64]]) { c.beginPath(); c.moveTo(x + a, y + b); c.arc(x + a, y + b, 21, 0, 7); c.fill() }
      c.save(); c.translate(x + 32, y + 32); c.rotate(PI / 4); c.fillStyle = '#a5573a'; c.fillRect(-9, -9, 18, 18); c.fillStyle = '#d3ccb8'; c.fillRect(-4, -4, 8, 8); c.restore(); c.fillStyle = `rgba(0,0,0,${v * .09})`; c.fillRect(x, y, 64, 64)
    } else if (K.floor === 'clay') { const x = i * 64, y = j * 64; c.fillStyle = '#5b3524'; c.fillRect(x, y, 64, 64); c.fillStyle = `hsl(${15 + v * 7},${42 + v * 8}%,${34 + v * 9}%)`; c.fillRect(x + 2, y + 2, 60, 60); c.fillStyle = '#ffffff0c'; c.fillRect(x + 4, y + 4, 56, 3) }
    else { const y = j * 64, x = ((i * 256 + j * 97) % 512); if (i > 1) continue; for (const o of [0, -512]) { c.fillStyle = `hsl(${26 + v * 5},${38 + v * 8}%,${27 + v * 8}%)`; c.fillRect(x + o, y, 256, 64); c.fillStyle = '#1c0f08'; c.fillRect(x + o, y, 256, 2); c.fillRect(x + o, y, 2, 64); for (let g = 0; g < 14; g++) { c.fillStyle = '#1c0f0838'; c.fillRect(x + o + noise(g + i + j * 5) * 180, y + 6 + noise(g * 3 + j) * 54, 70, 1.2) } } }
  }
}));

// Signs, posters and price tags of a shop on one canvas of 1024 by 1024.
const TAG = i => [(i % 4) * 256, 576 + floor(i / 4) * 64, 256, 64];
const signMap = (k, K) => once('signs' + k, () => canvas(1024, 1024, c => {
  const face = (px, w = 700) => c.font = `${w} ${px}px Texto, sans-serif`, fit = (t, x, y, px, room, w) => { face(px, w); if (c.measureText(t).width > room) face(px * room / c.measureText(t).width, w); c.fillText(t, x, y) };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = K.ground; c.fillRect(0, 0, 1024, 192); c.strokeStyle = K.ink; c.lineWidth = 6; c.strokeRect(14, 14, 996, 164);
  c.fillStyle = K.ink; fit(K.sign, 512, 82, 104, 900, 800); fit(K.sub, 512, 150, 34, 900);
  K.posters.forEach(([a, b, tone], i) => {
    const x = i * 256; c.fillStyle = '#efe4c8'; c.fillRect(x, 192, 256, 384); c.fillStyle = tone; c.fillRect(x + 12, 204, 232, 232);
    c.save(); c.translate(x + 128, 320); c.fillStyle = '#efe4c8'; c.strokeStyle = '#efe4c8';
    if (i % 4 === 0) { for (const r of [92, 74, 56, 38, 20]) { c.lineWidth = 7; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke() } c.fillRect(-2, -104, 4, 208); c.fillRect(-104, -2, 208, 4) }
    else if (i % 4 === 1) for (let j = 0; j < 5; j++) { c.beginPath(); c.moveTo(-84 + j * 38, 70); c.lineTo(-84 + j * 38, -26); c.quadraticCurveTo(-72 + j * 38, -78, -60 + j * 38, -26); c.lineTo(-60 + j * 38, 70); c.fill(); c.fillStyle = tone; c.fillRect(-84 + j * 38, 46, 24, 5); c.fillStyle = '#efe4c8' }
    else if (i % 4 === 2) { c.beginPath(); c.moveTo(-70, -80); c.quadraticCurveTo(0, -112, 70, -80); c.quadraticCurveTo(76, 46, 0, 96); c.quadraticCurveTo(-76, 46, -70, -80); c.fill(); c.fillStyle = tone; c.fillRect(-9, -54, 18, 92); c.beginPath(); c.arc(0, 62, 11, 0, 7); c.fill() }
    else { // A running dog, or a bird on a bad day.
      c.beginPath(); c.ellipse(-6, 6, 64, 27, 0, 0, 7); c.fill(); c.beginPath(); c.arc(62, -26, 24, 0, 7); c.fill(); c.fillRect(74, -32, 32, 15); c.lineWidth = 13; c.lineCap = 'round';
      for (const [a, b, d, e] of [[-52, 18, -88, 72], [-34, 22, -28, 78], [30, 22, 24, 76], [46, 14, 88, 66], [-62, -6, -98, -44]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }
    }
    c.restore(); c.fillStyle = '#2b2622'; fit(a, x + 128, 466, 38, 226, 800); b.split('|').forEach((t, j) => fit(t, x + 128, 506 + j * 32, 25, 226, 500))
  });
  for (const i of sold) {
    const [x, y] = TAG(sold.indexOf(i)); c.fillStyle = '#f4ead2'; c.fillRect(x, y, 256, 64); c.fillStyle = K.ground; c.fillRect(x, y, 256, 5);
    c.textAlign = 'left'; c.fillStyle = '#2b2622'; fit(WEAPONS[i].name, x + 10, y + 36, 27, 134); c.textAlign = 'right'; c.fillStyle = '#8a2f28'; fit(euros(WEAPONS[i].price), x + 248, y + 36, 29, 96, 800)
  }
}));
// The street through the glass; its colour follows the hour.
const streetMap = () => once('street', () => canvas(256, 256, c => {
  const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#a9cfe2'); g.addColorStop(.45, '#e9eee6'); g.addColorStop(1, '#d8cdb6'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { const x = i * 46 - 10, h = 90 + noise(i) * 70; c.fillStyle = ['#efe6d2', '#e2c79a', '#d9ddd6'][i % 3]; c.fillRect(x, 190 - h, 44, h); c.fillStyle = '#7d8f94'; for (let j = 0; j < 4; j++) for (const a of [8, 26]) c.fillRect(x + a, 200 - h + j * 26, 9, 14) }
  c.fillStyle = '#8c8a84'; c.fillRect(0, 190, 256, 66); c.fillStyle = '#bdb6a6'; c.fillRect(0, 226, 256, 30); c.filter = 'blur(3px)'; c.drawImage(c.canvas, 0, 0)
}));

// ---- materials ----
// Solid models by lamplight: gloss is read per vertex and dark steel lifted.
const lit = once('lit', () => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss=gloss;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=diffuseColor.rgb*1.6+.012*vGloss;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.95,.34,clamp(vGloss*1.4,0.,1.));')
  };
  return m
});
// The one in the hand, in front of any wall.
const handLit = once('hand', () => {
  const m = lit.clone(); m.customProgramCacheKey = () => 'gunroom-hand';
  m.onBeforeCompile = s => { lit.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z=gl_Position.z*.08-gl_Position.w*.92;') };
  return m
});
const glow = once('glow', () => new T.MeshBasicMaterial({ vertexColors: true }));
const glass = once('glass', () => new T.MeshStandardMaterial({ color: 0xbfdcd8, transparent: true, opacity: .16, roughness: .12, depthWrite: false, side: T.DoubleSide }));

// ---- people ----
// The keeper is one figure of the crowd with a light of its own.
function keeperMesh(K) {
  const from = hub.scene.getObjectByName('crowd-' + K.keeper.shape); if (!from) return null;
  const g = new T.BufferGeometry(), src = from.geometry, k = K.keeper; g.setIndex(src.index);
  for (const n in src.attributes) if (!src.attributes[n].isInstancedBufferAttribute) g.setAttribute(n, src.attributes[n]);
  const row = { iGait: [0, 0, 0, k.face], iArmR: [.05, .08, .25, 0], iArmL: [.05, .08, .25, 0], iHead: [0, 0, 0, 0], iCol: [k.skin, k.top, k.bottom, k.hair] };
  for (const n in row) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(row[n]), 4).setUsage(T.DynamicDrawUsage));
  const old = from.material, material = new T.ShaderMaterial({
    uniforms: { ...old.uniforms, warm: { value: new T.Color(...K.warm) } }, vertexShader: old.vertexShader,
    fragmentShader: old.fragmentShader.replace('litPerson(t.rgb', 'roomLit(t.rgb').replace('void main(){', `uniform vec3 warm;
      vec3 roomLit(vec3 c,vec3 N,vec3 w,float l){ vec3 V=normalize(cameraPosition-w); float up=N.y*.5+.5; return c*(vec3(.30,.31,.33)*mix(.55,1.,up)+warm*(.62*max(0.,dot(N,normalize(vec3(.25,.75,.6)*sign(V+1e-4)*vec3(1.,1.,1.))))+.2*max(0.,dot(N,V))))+warm*.05*pow(1.-max(0.,dot(N,V)),3.); }
      void main(){`)
  });
  const m = new T.InstancedMesh(g, material, 1); m.frustumCulled = false;
  // The figure looks to -z at rest.
  m.setMatrixAt(0, new T.Matrix4().compose(new T.Vector3(k.x, 0, k.z), new T.Quaternion().setFromEuler(new T.Euler(0, -k.yaw, 0)), new T.Vector3(k.wide, k.tall, k.wide)));
  return m
}

// ---- small goods ----
const vest = tone => made(G => {
  G.prof([[-.20, .02], [.20, .02], [.215, .30], [.17, .36], [.15, .54], [.07, .56], [.05, .46], [-.05, .46], [-.07, .56], [-.15, .54], [-.17, .36], [-.215, .30]], .09, tone, { b: .02, gloss: .05 });
  for (const y of [.10, .17, .24]) G.box(0, y, .36, .022, .10, 0x15181a, { gloss: .1 });
  for (const z of [-.12, 0, .12]) G.box(z, .14, .10, .16, .13, tone, { b: .012, gloss: .04 })
});
const stool = c => made(G => { G.lathe([[.66, .17], [.70, .18], [.72, .16]], 0, c, { axis: 'y', n: 14 }); G.lathe([[0, .19], [.03, .19], [.05, .03], [.66, .025]], 0, 0x3a3d40, { axis: 'y', n: 12 }) });
const till_ = made(G => { G.prof([[-.18, 0], [.18, 0], [.18, .13], [.03, .17], [-.06, .34], [-.18, .34]], .36, 0x33383a, { b: .012 }); G.box(-.015, .27, .02, .09, .26, 0x9fd8b4); G.box(.10, .16, .11, .012, .26, 0xd8d2c0) });
const mug = c => made(G => { G.lathe([[0, .036], [.09, .04], [.09, .033], [.02, .03]], 0, c, { axis: 'y', n: 12 }); G.box(.052, .045, .03, .05, .01, c) });
const antlers = made(G => {
  G.lathe([[-.02, .02], [-.02, .15], [.015, .16], [.02, .02]], 0, 0x4a2c18, { axis: 'x', n: 14 }); G.prof([[-.05, -.10], [.05, -.10], [.07, .08], [-.07, .08]], .08, 0xd9cdb0, { x: .05, b: .02 });
  for (const s of [-1, 1]) { G.bar([[s * .04, .07], [s * .16, .20], [s * .30, .26], [s * .36, .46]], .028, .03, 0xc7b48c, { x: .07 }); G.bar([[s * .16, .20], [s * .12, .38]], .022, .024, 0xc7b48c, { x: .07 }); G.bar([[s * .29, .26], [s * .24, .45]], .022, .024, 0xc7b48c, { x: .07 }) }
});
// The partridge of the house: red legs and beak, barred flank.
const partridge = made(G => {
  G.lathe([[-.17, .02], [-.12, .055], [-.02, .085], [.06, .075], [.11, .045], [.13, .02]], .17, 0x8f8272, { n: 14, gloss: .05 }); for (const z of [-.05, -.02, .01, .04]) G.lathe([[z, .086], [z + .012, .087]], .165, 0x5a2f20, { n: 14, gloss: .05 });
  G.lathe([[.06, .02], [.09, .042], [.13, .04], [.155, .018]], .285, 0xc9b9a0, { n: 12, gloss: .05 }); G.bar([[.07, .20], [.10, .28]], .06, .055, 0xd9cdb8); G.lathe([[.15, .012], [.185, .003]], .285, 0xb8321c, { n: 8 });
  for (const x of [-.03, .03]) { G.bar([[.0, .10], [.01, .02]], .010, .010, 0xb8321c, { x }); G.box(.02, .012, .06, .010, .035, 0xb8321c, { x }) } for (const x of [-.036, .036]) G.box(.115, .295, .010, .010, .008, 0x0c0c0c, { x });
  G.lathe([[-.04, .17], [0, .18]], 0, 0x5a3820, { axis: 'y', n: 16 })
});
const hook = made(G => { G.box(0, 0, .014, .014, .07, 0x9aa0a4); G.box(0, .012, .014, .03, .01, 0x9aa0a4, { x: .03 }) });

// ---- the shop ----
function furnish(kit, k, K, state) {
  const { w: W, d: D } = K, X = W / 2, Z = D / 2, { box, wall } = kit, soft = (...a) => box(...a, false);
  const G = new Gun(), L = new Gun(), signs = new Quads(1024, 1024), street = new Quads(256, 256), panes = new Quads(1, 1);
  const [b0, b1, deep] = K.back, [r0, r1] = K.store, slots = [];
  // Light at a point of a surface: lamps with their fall-off, darker towards
  // the corners and under what stands on the floor.
  const lamps = [...K.lamps.map(([x, z]) => [x, H - .35, z, k === 'tiro' ? 1.45 : 1.15]), [(r0 + r1) / 2, H - .4, -Z - deep / 2, 1]], feet = [];
  const light = (x, y, z, nx, ny, nz) => {
    let r = .13, g = .14, b = .16;
    for (const [a, h, c, power] of lamps) {
      if ((c < -Z) !== (z < -Z - .01) && !(x > b0 - .3 && x < b1 + .3)) continue;
      const dx = a - x, dy = h - y, dz = c - z, d = dx * dx + dy * dy + dz * dz, n = max(ny < 0 ? .25 : .06, (dx * nx + dy * ny + dz * nz) / Math.sqrt(d)), q = power * n / (.55 + d * .62);
      r += q * K.warm[0]; g += q * K.warm[1]; b += q * K.warm[2]
    }
    let o = ny ? 1 : .62 + .38 * min(1, y / .5); if (!ny) o *= .75 + .25 * min(1, (H - y) / .4);
    if (ny > 0) for (const [a, c, w, d] of feet) { const away = hypot(max(0, abs(x - a) - w / 2), max(0, abs(z - c) - d / 2)); o *= .38 + .62 * min(1, away / .55) }
    return [r * o, g * o, b * o]
  };
  // Surfaces as grids of a third of a metre; uv in metres over the picture.
  const sheet = () => ({ p: [], u: [], c: [], i: [] });
  const grid = (S, a, U, V, un, vn, n, uv) => {
    const nu = max(1, Math.round(hypot(...U) / .34)), nv = max(1, Math.round(hypot(...V) / .34)), o = S.p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv, q = [0, 1, 2].map(e => a[e] + U[e] * s + V[e] * t); S.p.push(...q); S.c.push(...light(...q, ...n)); S.u.push(...uv(s * un, t * vn));
      if (i < nu && j < nv) { const v = o + j * (nu + 1) + i; S.i.push(v, v + 1, v + nu + 2, v, v + nu + 2, v + nu + 1) }
    }
  };
  const raise = (S, map) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(S.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(S.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(S.c, 3)); g.setIndex(S.i); map.wrapS = map.wrapT = T.RepeatWrapping; kit.scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }))) };
  const walls = sheet();
  const side = (x0, z0, x1, z1, y0 = 0, y1 = H) => {
    const l = hypot(x1 - x0, z1 - z0), n = [(z0 - z1) / l, 0, (x1 - x0) / l], a = x0 + z0;
    // Facing whichever way the middle of its own room lies.
    const cz = (z0 + z1) / 2 < -Z - .02 ? -Z - deep / 2 : 0, cx = cz ? (r0 + r1) / 2 : 0, f = n[0] * (cx - (x0 + x1) / 2) + n[2] * (cz - (z0 + z1) / 2) < 0 ? -1 : 1;
    grid(walls, [x0, y0, z0], [x1 - x0, 0, z1 - z0], [0, y1 - y0, 0], l, y1 - y0, [n[0] * f, 0, n[2] * f], (s, t) => [(a + s) / 2, (y0 + t) / H])
  };

  // -- floor furniture first, so that its shade falls on the floor --
  const [ca, cb, cc, along, cells] = K.counter, long = along === 'x';
  // Counter: along x it runs from ca to cc at z = cb; along z from cb to cc at x = ca.
  const cx = long ? (ca + cc) / 2 : ca, cz = long ? cb : (cb + cc) / 2, cl = long ? cc - ca : cb - cc, cw = .62;
  const on = (a, b) => long ? [cx + a, cz - b] : [cx + b, cz + a], size = (a, b) => long ? [a, b] : [b, a], front = long ? PI : -PI / 2;
  {
    const slab = (a, b, y, l, h, d, c, solid = false) => { const [x, z] = on(a, b), [w, e] = size(l, d); box(x, y, z, w, h, e, c, solid) };
    slab(0, .04, 0, cl, .1, cw - .1, INK); slab(0, 0, .1, cl, .36, cw, K.wood); slab(0, .27, .46, cl, .46, .08, K.wood); for (const s of [-1, 1]) slab(s * (cl / 2 - .03), 0, .46, .06, .46, cw, K.trim);
    slab(0, .02, .46, cl - .1, .02, cw - .08, K.felt); slab(0, .17, .92, cl + .04, .045, .34, K.top); slab(0, -cw / 2 + .012, .92, cl, .03, .03, BRASS); for (let i = 1; i < 4; i++) slab(-cl / 2 + cl * i / 4, -cw / 2 + .012, .46, .02, .46, .02, BRASS);
    for (let i = 0, n = Math.round(cl / .62); i < n; i++) slab(-cl / 2 + cl * (i + .5) / n, -cw / 2 - .005, .16, cl / n - .09, .24, .02, K.trim);
    const [wx, wz] = on(0, 0), [ww, wd] = size(cl, cw); wall(wx, wz, ww, wd, 0, 1); feet.push([wx, wz, ww, wd]);
    let [x, z] = on(0, -cw / 2); panes.add(x, .69, z, cl, .46, front, [0, 0, 1, 1]);
    // Glass lid: a flat strip, turned by hand since panes stand upright.
    const o = panes.p.length / 3, c = [[-cl / 2, -cw / 2], [cl / 2, -cw / 2], [cl / 2, .02], [-cl / 2, .02]].map(q => on(...q)); for (const [a, b] of c) panes.p.push(a, .94, b); panes.u.push(0, 0, 1, 0, 1, 1, 0, 1); panes.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    for (let i = 0; i < cells; i++) { const [a, b] = on(-cl / 2 + cl * (i + .5) / cells, -.12); slots.push({ x: a, y: .49, z: b, yaw: front, room: min(.6, cl / cells - .1), kind: 'case' }) }
    const goods = (a, b, A, yaw = front) => { const [x, z] = on(a, b); put(G, A, x, .965, z, yaw) };
    // Till, mug, pad, cartridges in a tray, a bell.
    goods(cl * .30, .17, till_, front + PI / 2); goods(cl * .18, .2, mug(0xc0563a)); goods(-cl * .3, .17, made(B => { B.box(0, .006, .34, .012, .24, 0x3a4a44, { gloss: .02 }); B.box(.03, .016, .2, .008, .14, 0xf0ead8, { gloss: .02 }) }));
    goods(-cl * .12, .15, made(B => { B.box(0, .02, .22, .04, .15, 0x4a3018); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B.lathe([[.03, .010], [.062, .010], [.072, .004]], 0, i % 2 ? BRASS : 0xa8322a, { axis: 'y', n: 7, x: -.05 + j * .034, z: -.085 + i * .034 }) }));
    goods(cl * .02, .1, made(B => B.lathe([[0, .045], [.012, .045], [.016, .038], [.04, .026], [.048, .008], [.06, .006]], 0, BRASS, { axis: 'y', n: 14, gloss: .7 })))
  }
  // -- boards with weapons --
  const board = ([x, z, yaw, cols, rows], small) => {
    const cw = small ? .56 : 1.24, rh = small ? .34 : .40, w = cols * cw, stand = small && abs(x) < 1 && abs(yaw) === PI / 2, y0 = stand ? .55 : small ? .92 : .72, h = rows * rh + .12, nx = sin(yaw), nz = -cos(yaw), ux = cos(yaw), uz = sin(yaw);
    const at = (a, y, d, l, t, dep, c) => soft(x + ux * a + nx * d, y, z + uz * a + nz * d, abs(ux) * l + abs(nx) * dep, t, abs(uz) * l + abs(nz) * dep, c);
    const pale = new T.Color(K.felt).lerp(new T.Color(0xe8dcc0), k === 'armas' ? .42 : .55).getHex();
    at(0, y0 - .06, .015, w + .08, h, .03, pale); for (const y of [y0 - .1, y0 + h - .06]) at(0, y, .03, w + .14, .05, .07, K.trim); for (const s of [-1, 1]) at(s * (w / 2 + .05), y0 - .1, .03, .05, h + .08, .07, K.trim);
    if (!stand) { at(0, y0 + h + .12, .16, w, .04, .1, K.trim); put(L, made(B => B.box(0, 0, .02, .012, w - .1, 0xfff0cc)), x + nx * .17, y0 + h + .115, z + nz * .17, -yaw) }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push({ x: x + ux * (c - (cols - 1) / 2) * cw + nx * .03, y: y0 + .11 + rh * (rows - 1 - r) + (small ? .05 : .08), z: z + uz * (c - (cols - 1) / 2) * cw + nz * .03, yaw, room: cw - .12, kind: small ? 'short' : 'long' });
    if (!stand) wall(x + nx * .04, z + nz * .04, abs(ux) * w + abs(nx) * .08, abs(uz) * w + abs(nz) * .08);
    return stand && [x, z, w]
  };
  K.long.forEach(b => board(b)); const stand = K.short.map(b => board(b, true)).find(Boolean);
  if (stand) { const l = stand[2]; soft(0, 0, stand[1], .62, .12, l + .2, K.trim); soft(0, .12, stand[1], .5, .32, l + .1, K.wood); soft(0, .44, stand[1], .24, .82, l, K.wood); soft(0, 1.26, stand[1], .36, .05, l + .16, K.top); wall(0, stand[1], .62, l + .2, 0, 1.3); feet.push([0, stand[1], .62, l + .2]) }

  // -- shelves of ammunition: rows of boxes, colours by shelf --
  const ammo = (x, z, yaw, w, rows, y0 = .5) => {
    const ux = cos(yaw), uz = sin(yaw), nx = sin(yaw), nz = -cos(yaw), at = (a, y, d, l, t, dep, c) => soft(x + ux * a + nx * d, y, z + uz * a + nz * d, abs(ux) * l + abs(nx) * dep, t, abs(uz) * l + abs(nz) * dep, c);
    at(0, y0 - .5, .15, w, .5, .3, K.wood); at(0, y0, .02, w, rows * .34, .03, K.trim); for (const s of [-1, 0, 1]) at(s * (w / 2 - .015), y0, .14, .03, rows * .34, .26, K.trim);
    const tones = [0xb23a2c, 0xc9a24a, 0x3d6a58, 0x36567c, 0xd8cfb8, 0x7a5a34, 0xc06a2c];
    for (let r = 0; r <= rows; r++) at(0, y0 + r * .34 - .02, .14, w, .025, .28, K.top);
    for (let r = 0; r < rows; r++) for (let a = -w / 2 + .1, i = 0; a < w / 2 - .1; i++) {
      const v = noise(r * 13.7 + i * 2.3 + x + z), l = .1 + noise(i + r * 5.1) * .07, c = tones[floor(noise(r * 3.3 + floor(i / 3) + x) * 7)], n = 1 + floor(v * 3);
      if (v > .1) for (let j = 0; j < n; j++) { at(a, y0 + r * .34 + .006 + j * .085, .15, l, .08, .15, c); at(a, y0 + r * .34 + .03 + j * .085, .2265, l * .7, .03, .003, 0xf0e8d2) }
      a += l + .025
    }
    wall(x + nx * .15, z + nz * .15, abs(ux) * w + abs(nx) * .3, abs(uz) * w + abs(nz) * .3); feet.push([x + nx * .15, z + nz * .15, abs(ux) * w + abs(nx) * .3, abs(uz) * w + abs(nz) * .3])
  };
  const lockers = (x, z, yaw, n) => { // Steel lockers and what hangs from them.
    const ux = cos(yaw), uz = sin(yaw), nx = sin(yaw), nz = -cos(yaw), at = (a, y, d, l, t, dep, c) => soft(x + ux * a + nx * d, y, z + uz * a + nz * d, abs(ux) * l + abs(nx) * dep, t, abs(uz) * l + abs(nz) * dep, c);
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .42; at(a, .06, .22, .41, 1.84, .42, 0x5f7472); at(a, .1, .435, .37, 1.76, .02, 0x7a918e); for (const y of [1.55, 1.6, 1.65]) at(a, y, .447, .2, .012, .008, 0x33403f); at(a + .13, .95, .455, .025, .1, .03, 0xd0d4d2); at(a, 1.4, .447, .1, .05, .006, 0xe8e2d0) }
    wall(x + nx * .22, z + nz * .22, abs(ux) * n * .42 + abs(nx) * .44, abs(uz) * n * .42 + abs(nz) * .44); feet.push([x + nx * .22, z + nz * .22, abs(ux) * n * .42 + abs(nx) * .44, abs(uz) * n * .42 + abs(nz) * .44])
  };
  const crate = (x, z, w, h, d, c, y = 0) => { box(x, y, z, w, h, d, c); soft(x, y + h * .2, z, w + .02, .04, d + .02, INK); soft(x, y + h * .75, z, w + .02, .04, d + .02, INK); if (!y) feet.push([x, z, w, d]) };
  const poster = (i, x, y, z, yaw, h = .75) => { const w = h * 2 / 3, nx = sin(yaw), nz = -cos(yaw); signs.add(x + nx * .035, y, z + nz * .035, w, h, yaw, [i * 256, 192, 256, 384]); soft(x + nx * .012, y - h / 2 - .03, z + nz * .012, abs(nz) * (w + .06) + abs(nx) * .03, h + .06, abs(nx) * (w + .06) + abs(nz) * .03, K.trim) };
  const vests = (x, z, yaw, tones) => tones.forEach((c, i) => { const a = (i - (tones.length - 1) / 2) * .56, px = x + cos(yaw) * a + sin(yaw) * .07, pz = z + sin(yaw) * a - cos(yaw) * .07; put(G, vest(c), px, 1.28, pz, PI / 2 - yaw); put(G, hook, px, 1.84, pz, PI / 2 - yaw) });

  // -- each shop's own --
  const bz = -Z - deep; // back of the storeroom
  if (k === 'armeria') {
    ammo(-2.55, -Z, PI, 2.6, 5, .5); ammo(.55, -Z, PI, 2.3, 5, .5); vests(4, -.35, -PI / 2, [0x3d4a3a, 0x24282c, 0x5a5240]);
    poster(0, -4, 1.75, 3.35, PI / 2); poster(1, 4, 1.8, 3.6, -PI / 2, .7); poster(2, 4, 2.55, -.35, -PI / 2, .6); poster(3, -4, 1.8, -2.9, PI / 2);
    crate(3.55, -3.2, .6, .45, .5, 0x6a7a4a); crate(3.55, -3.2, .5, .3, .42, 0x7a6a44, .45); crate(-3.45, 3.95, .5, .42, .5, 0x5b6a3a); put(G, stool(0x8a2f28), -2.2, 0, -.95); wall(-2.2, -.95, .3, .3, 0, .8); feet.push([-2.2, -.95, .3, .3]);
    // Brass wind vane: the house's levante.
    put(G, made(B => { B.lathe([[0, .10], [.02, .10], [.03, .015], [.5, .012]], 0, BRASS, { axis: 'y', n: 14 }); B.bar([[-.26, .44], [.22, .44]], .02, .014, BRASS); B.prof([[-.34, .36], [-.18, .42], [-.18, .46], [-.34, .52]], .01, BRASS); B.prof([[.2, .39], [.32, .44], [.2, .49]], .01, BRASS) }), 0, 1.31, .55, .9);
    lockers(2.6, bz, PI, 3); ammo(1.3, bz + 1.1, PI / 2, 1.5, 4, .5); put(G, vest(0x3d4a3a), 3.83, 1.25, bz + 1.1, PI); crate(2.35, -Z - .75, .42, .5, .6, 0x7a6a44)
  } else if (k === 'armas') {
    ammo(2.9, 1.1, -PI / 2, 4.4, 5, .55); poster(0, -2.9, 1.75, 4.75, PI / 2, .7); poster(1, 2.9, 1.8, 4.6, -PI / 2, .75); poster(3, 2.9, 1.75, -1.75, -PI / 2, .75);
    // Bench by the door, rug, an old wall clock and the workshop behind.
    box(2.45, .42, 4.55, .5, .06, 1.3, K.top); for (const s of [-1, 1]) box(2.45, 0, 4.55 + s * .55, .42, .42, .08, K.wood); feet.push([2.45, 4.55, .5, 1.3]); soft(-.9, .004, 1.6, 1.3, .008, 4.6, 0x7a2c22); soft(-.9, .008, 1.6, 1.12, .008, 4.4, 0xb08a4e); soft(-.9, .012, 1.6, 1.02, .008, 4.3, 0x6b2720);
    put(G, made(B => { B.prof([[-.16, -.46], [.16, -.46], [.16, .12], [0, .3], [-.16, .12]], .11, 0x4a2412, { b: .012 }); B.lathe([[.055, .13], [.07, .13], [.072, .11]], 0, BRASS, { axis: 'x', n: 18 }); B.lathe([[.06, .115], [.073, .115], [.074, .002]], 0, 0xf2e8cc, { axis: 'x', n: 18, gloss: .1 }); B.bar([[0, 0], [.03, .07]], .008, .006, 0x1a1a1a, { x: .078 }); B.bar([[0, 0], [-.045, .02]], .010, .006, 0x1a1a1a, { x: .078 }); B.lathe([[.056, .045], [.066, .04]], -.30, BRASS, { axis: 'x', n: 14 }) }), -2.84, 1.95, -1.95, 0);
    vests(-1.75, bz, PI, [0x4a4436]); box(.35, .82, bz + .36, 2.3, .07, .7, K.top); box(-.65, 0, bz + .36, .12, .82, .6, K.wood); box(1.35, 0, bz + .36, .12, .82, .6, K.wood); soft(.35, .2, bz + .36, 2, .05, .55, K.wood); wall(.35, bz + .36, 2.3, .7, 0, .9); feet.push([.35, bz + .36, 2.3, .7]);
    soft(.35, 1.12, bz + .03, 2.3, .9, .04, 0x8a6a44);
    put(G, made(B => { // Vice, tools on the wall, a barrel being worked on.
      B.box(0, .06, .14, .12, .16, 0x3f5a66); B.box(.12, .09, .05, .12, .18, 0x3f5a66); B.bar([[.14, .07], [.30, .07]], .02, .02, STEEL); B.lathe([[-.38, .013], [.42, .013]], .16, 0x4a4f55, { x: 0 });
      for (let i = 0; i < 9; i++) { const x = .55 - i * .24; B.box(-.29, .30 + .06 * (i % 3), .02, .2 + .05 * (i % 2), .025, i % 2 ? 0x8a2f28 : 0xc08a2e, { x: -x }); B.box(-.29, .48 + .06 * (i % 3), .02, .16, i % 3 ? .02 : .07, STEEL, { x: -x }) }
    }), .1, .89, bz + .36);
    lockers(1.9, -Z - 1.2, -PI / 2, 2); crate(-2.0, bz + 1.1, .6, .5, .5, 0x6a5a34); crate(-2.0, bz + 1.1, .5, .32, .4, 0x5b6a3a, .5)
  } else {
    ammo(-3.45, -Z, PI, 3.7, 5, .5); vests(5.5, 2.4, -PI / 2, [0x55613f, 0x6a4a2c]); poster(0, -1.6 + .05, 1.85, Z, 0, .8); poster(1, 1.75, 1.85, Z, 0, .8); poster(2, -5.5, 1.85, -.35, PI / 2, .7); poster(3, 5.5, 1.8, 3.42, -PI / 2, .6);
    // The hearth: stone breast, mantel, logs and embers.
    const hz = -.45; for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) { const t = j * .335, a = hz - .9 + (i + .5) * .36 + (j % 2 ? .05 : -.05), mouth = j < 3 && i > 0 && i < 4; if (mouth) continue; const v = noise(i * 3 + j * 7); soft(5.5 - .2 - v * .03, t, a, .44 + v * .06, .33, .35, [0x8a8274, 0x9a8f7c, 0x746c60, 0xa3947a][floor(v * 4)]) }
    wall(5.25, hz, .5, 1.9); feet.push([5.2, hz, .9, 2]); soft(5.42, 0, hz, .12, 1, 1.1, 0x15100d); soft(5.12, 1.0, hz, .62, .1, 2.1, K.trim); box(4.85, 0, hz, .5, .06, 1.5, 0x6a6258, false);
    for (const [y, a, r] of [[.1, .15, 0], [.1, -.15, 0], [.2, 0, .3]]) put(G, made(B => B.lathe([[-.34, .05], [.34, .055]], 0, 0x4a2f1c, { n: 9, gloss: .02 })), 5.2, y, hz + a * .3, r);
    state.fire = made(B => { for (let i = 0; i < 7; i++) B.prof([[-.07, 0], [.07, 0], [.03, .16], [0, .3 + noise(i) * .16], [-.035, .15]], .012, i % 2 ? 0xffb84a : 0xff7a22, { x: (i % 3 - 1) * .07 }); });
    state.fireAt = [5.18, .16, hz]; put(G, partridge, 5.1, 1.1, hz - .45, PI * .5 + PI); put(G, antlers, 5.0, 2.15, hz, PI); put(G, antlers, 2.55, 2.68, -Z + .03, -PI / 2, { s: .6 }); put(G, antlers, -5.47, 2.55, 1.75, 0, { s: .9 });
    // Two leather chairs on a hide, before the fire.
    soft(3.55, .004, hz + .1, 1.9, .012, 2.0, 0x8a6a48); soft(3.55, .01, hz + .1, 1.6, .012, 1.7, 0xb89468);
    for (const [x, z] of [[3.1, .75], [3.1, -1.45]]) { const s = z > 0 ? 1 : -1; box(x, .1, z, .78, .32, .74, 0x5a2c1a); soft(x, .42, z, .6, .1, .62, 0x74402a); soft(x, .42, z + s * .33, .78, .55, .16, 0x5a2c1a); for (const e of [-1, 1]) soft(x + e * .34, .42, z, .13, .22, .74, 0x5a2c1a); feet.push([x, z, .78, .74]) }
    crate(5.05, 3.2, .55, .5, .5, 0x6a5a34); lockers(-1.9, bz, PI, 3); ammo(1, bz + 1.2, -PI / 2, 1.5, 4, .5); crate(-.45, bz + .3, .42, .5, .5, 0x5b6a3a); crate(-.45, bz + .3, .36, .3, .4, 0x7a6a44, .5);
    for (let i = 0; i < 6; i++) soft(-X + 1.1 + i * 1.76, H - .22, 0, .2, .22, D, 0x5a3a20) // beams
  }

  // -- shell --
  const gap = .95, door = 2.35;
  side(-X, Z, -X, -Z); side(X, -Z, X, Z); side(-X, -Z, b0, -Z); side(b1, -Z, X, -Z); side(b0, -Z, b1, -Z, 2.2, H);
  side(-X, Z, -2.9 < -X + .4 ? -X + .4 : -2.9, Z); side(-1.05, Z, -gap, Z); side(-gap, Z, gap, Z, door, H); side(gap, Z, 1.05, Z); side(X - .4 < 2.9 ? X - .4 : 2.9, Z, X, Z);
  const e = min(2.9, X - .4), span = e - 1.05; for (const s of [-1, 1]) { side(s * 1.05, Z, s * e, Z, 0, .85); side(s * 1.05, Z, s * e, Z, 2.35, H) }
  // The storeroom, wider than its doorway.
  const zz = -Z - .1; side(r0, zz, r0, bz); side(r1, bz, r1, zz); side(r0, bz, r1, bz); side(r0, zz, b0, zz); side(b1, zz, r1, zz); side(b0, zz, b1, zz, 2.2, H); for (const x of [b0, b1]) soft(x, 0, -Z - .05, .1, 2.2, .1, K.trim);
  raise(walls, wallMap(k, K));
  const flat = sheet(), roof = sheet();
  grid(flat, [-X, 0, Z], [W, 0, 0], [0, 0, -D], W, D, [0, 1, 0], (s, t) => [s / 2, t / 2]); grid(flat, [r0, 0, -Z], [r1 - r0, 0, 0], [0, 0, -deep], r1 - r0, deep, [0, 1, 0], (s, t) => [s / 2, t / 2]); raise(flat, floorMap(k, K));
  grid(roof, [-X, H, Z], [W, 0, 0], [0, 0, -D], W, D, [0, -1, 0], (s, t) => [s / 2, .5 + t / 40]); grid(roof, [r0, H, -Z], [r1 - r0, 0, 0], [0, 0, -deep], r1 - r0, deep, [0, -1, 0], (s, t) => [s / 2, .5 + t / 40]); raise(roof, wallMap(k, K));
  wall(-X - .1, 0, .2, D); wall(X + .1, 0, .2, D); wall(0, Z + .1, W, .2); wall((-X + b0) / 2, -Z - .06, b0 + X, .12); wall((X + b1) / 2, -Z - .06, X - b1, .12); wall(r0 - .1, bz / 2 - Z / 2, .2, deep); wall(r1 + .1, bz / 2 - Z / 2, .2, deep); wall(0, bz - .1, W, .2);
  // Skirting, cornice, the frames of the door and the windows, bars outside.
  for (const s of [-1, 1]) { soft(s * (X - .015), 0, 0, .03, .12, D, K.trim); soft(s * (X - .03), H - .1, 0, .06, .1, D, K.trim) } soft(0, H - .1, Z - .03, W, .1, .06, K.trim); soft(0, H - .1, -Z + .03, W, .1, .06, K.trim);
  for (const x of [b0, b1]) soft(x, 0, -Z + .01, .1, 2.2, .1, K.trim); soft((b0 + b1) / 2, 2.2, -Z + .01, b1 - b0 + .2, .1, .1, K.trim);
  for (const s of [-1, 1]) {
    const x = s * (1.05 + span / 2); street.add(x, 1.6, Z + .12, span, 1.5, 0, s < 0 ? [0, 60, 128, 190] : [128, 60, 128, 190]); soft(x, .82, Z - .06, span + .1, .05, .26, K.top); for (const a of [-span / 2, 0, span / 2]) soft(x + a, .85, Z, .06, 1.5, .08, K.trim); soft(x, 2.32, Z, span, .06, .08, K.trim);
    for (let i = 1; i < span / .16; i++) soft(x - span / 2 + i * .16, .85, Z + .07, .018, 1.5, .018, 0x23282a);
    soft(s * gap, 0, Z - .01, .1, door + .05, .14, K.trim); soft(s * (gap / 2 + .02), 0, Z, .06, .3, .05, K.trim); street.add(s * gap / 2, 1.18, Z + .1, gap, door, 0, s < 0 ? [40, 0, 88, 256] : [128, 0, 88, 256]);
    soft(s * .04, 0, Z, .06, door, .05, K.trim); soft(s * (gap - .07), 0, Z, .06, door, .05, K.trim); soft(s * gap / 2, 0, Z, gap, .32, .045, K.trim); soft(s * .12, .9, Z - .05, .03, .4, .03, BRASS)
  }
  soft(0, door, Z - .01, 2 * gap + .1, .1, .14, K.trim); soft(0, .002, Z - .55, 1.4, .014, .75, 0x4a3324);
  put(L, made(B => { B.box(0, 0, .02, .16, .42, 0x2f9a5c) }), 0, 2.68, Z - .02); // way out
  // The house sign: over the counter or, in the narrow shop, on the end wall.
  const [sx, sz, sy] = k === 'armeria' ? [-.85, -Z, 2.62] : k === 'armas' ? [.9, -Z, 2.62] : [-3.45, -Z, 2.6]; signs.add(sx, sy, sz + .075, 2.7, .5, PI, [0, 0, 1024, 192]); soft(sx, sy - .27, sz + .035, 2.76, .54, .06, K.trim);
  // Lamps: shades on a cord, or long tubes in the modern shop.
  [...K.lamps, [(r0 + r1) / 2, -Z - deep / 2]].forEach(([x, z]) => {
    if (k === 'armeria') { soft(x, H - .28, z, .14, .05, 1.3, 0x2a2f2c); for (const s of [-1, 1]) soft(x, H - .23, z + s * .5, .015, .23, .015, INK); put(L, made(B => B.box(0, 0, 1.24, .02, .09, 0xfff2d6)), x, H - .29, z) }
    else { soft(x, H - .42, z, .015, .42, .015, INK); put(G, made(B => B.lathe([[0, .2], [.1, .13], [.16, .04], [.2, .02]], 0, k === 'armas' ? 0x2f4a3a : 0x8a5a2a, { axis: 'y', n: 16, gloss: .4 })), x, H - .6, z); put(L, made(B => B.lathe([[-.03, .01], [0, .05], [.04, .055], [.08, .02]], 0, 0xffe2a8, { axis: 'y', n: 10 })), x, H - .6, z) }
  });
  // -- stock: each kind of place filled in turn until none is empty --
  const kindOf = i => WEAPONS[i].thrown ? 'case' : lengthOf(i) > .46 ? 'long' : 'short', by = { long: [], short: [], case: [] };
  for (const i of sold) by[kindOf(i)].push(i);
  // More models than places: the rest go wherever there is room.
  const places = { long: slots.filter(s => s.kind === 'long'), short: slots.filter(s => s.kind === 'short'), case: slots.filter(s => s.kind === 'case') };
  for (const [a, b] of [['case', 'short'], ['short', 'long'], ['long', 'short']]) by[b].push(...by[a].splice(places[a].length));
  // A board of one pistol repeated says little: what is thrown hangs there too.
  if (by.short.length < 4) by.short.push(...by.case);
  if (!by.case.length) by.case.push(...by.short);
  const stock = new Map();
  for (const n in places) if (by[n].length) places[n].forEach((s, j) => { s.i = by[n][j % by[n].length]; if (!stock.has(s.i)) stock.set(s.i, []); stock.get(s.i).push(s) });
  const turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
  for (const [i, list] of stock) {
    const b = boxOf(i), mesh = new T.InstancedMesh(gunModel(i, 0).geometry, lit, list.length), l = lengthOf(i);
    list.forEach((s, j) => {
      // Its right side to the shop, muzzle along the wall, all of it clear of the board.
      const nx = sin(s.yaw), nz = -cos(s.yaw), a = atan2(-nz, nx), g = min(1, s.room / l), off = s.kind === 'case' ? 0 : .025 - b.min.x * g, mid = (b.min.z + b.max.z) / 2 * g, y = s.kind === 'case' ? s.y - b.min.y * g : s.y - (b.min.y + b.max.y) / 2 * g;
      s.mesh = mesh; s.j = j; s.m = new T.Matrix4().compose(new T.Vector3(s.x + nx * off - sin(a) * mid, y, s.z + nz * off - cos(a) * mid), turn.setFromAxisAngle(up, a), one.setScalar(g)); mesh.setMatrixAt(j, s.m);
      s.at = [s.x + nx * .05, s.kind === 'case' ? s.y + .1 : s.y, s.z + nz * .05];
      const low = s.kind === 'case' ? [s.x + nx * .15, s.y + .03, s.z + nz * .15] : [s.x + nx * .012, s.y - (s.kind === 'long' ? .16 : .15), s.z + nz * .012]; signs.add(...low, .22, .055, s.yaw, TAG(sold.indexOf(i)));
      if (s.kind !== 'case') for (const e of [-.22, .22]) put(G, hook, s.x + cos(s.yaw) * l * g * e + nx * .03, y + b.min.y * g * (s.kind === 'long' ? .25 : .1) - .004, s.z + sin(s.yaw) * l * g * e + nz * .03, a)
    });
    mesh.frustumCulled = false; kit.scene.add(mesh)
  }
  state.slots = slots.filter(s => s.i !== undefined);

  kit.scene.add(new T.Mesh(G.geometry(), lit), new T.Mesh(L.geometry(), glow));
  kit.scene.add(signs.mesh(once('signsmat' + k, () => new T.MeshStandardMaterial({ map: signMap(k, K), roughness: .7, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))));
  state.street = new T.MeshBasicMaterial({ map: streetMap(), side: T.DoubleSide }); kit.scene.add(street.mesh(state.street));
  const pane = panes.mesh(glass); pane.renderOrder = 2; kit.scene.add(pane);
  // Two lamps and the sky of the ceiling light what moves and what is boxed.
  const warm = new T.Color(...K.warm); kit.scene.background = new T.Color(0x0c0d0c);
  kit.scene.add(new T.HemisphereLight(new T.Color(1, .95, .86), new T.Color(...K.warm).multiplyScalar(.45), 1.7));
  for (const [x, z] of long ? [[-X * .5, .8], [X * .5, .8]] : [[-.5, 2.8], [-.5, -.5]]) { const p = new T.PointLight(warm, 9, 0, 1.6); p.position.set(x, H - .5, z); kit.scene.add(p) }
  if (state.fire) { state.fire = kit.add(new T.Mesh(state.fire.geometry(), glow)); state.fire.position.set(...state.fireAt); state.fire.material.side = T.DoubleSide; state.ember = new T.PointLight(0xff7a30, 3, 5, 1.8); state.ember.position.set(4.7, .5, state.fireAt[2]); kit.scene.add(state.ember) }
  state.hand = new T.Mesh(gunModel(sold[0], 0).geometry, handLit); state.hand.visible = false; state.hand.frustumCulled = false; state.hand.renderOrder = 3; kit.scene.add(state.hand);
  if (state.keeper = keeperMesh(K)) kit.scene.add(state.keeper);
  wall(K.keeper.x, K.keeper.z, .5, .5, 0, 1.8);
  state.camera = kit.camera;
  // Served from anywhere along the counter.
  state.counter = p => { const a = long ? p.x - cx : p.z - cz, b = long ? p.z - cz : cx - p.x; return abs(a) < cl / 2 + .3 && b > 0 && b < 1.15 }
}

// ---- in use ----
const HIDE = new T.Matrix4().makeScale(0, 0, 0), ease = (a, b, k) => a + (b - a) * k;
export function addGunshop(shop) {
  (hub.gunshops ||= []).push(shop);
  const k = shop.kind, K = KINDS[k], S = { held: null, t: 0, hello: 0, stay: 0, wait: 0 };
  const clerk = { keeper: true, voice: K.keeper.voice, x: K.keeper.x, z: K.keeper.z };
  // Said aloud, and written too: there is one place for it.
  const says = (when, who = clerk) => { const t = hub.street.say(who, when, true); if (t) hub.teleportNotice('«' + t + '»') };
  const show = (s, on) => { s.mesh.setMatrixAt(s.j, on ? s.m : HIDE); s.mesh.instanceMatrix.needsUpdate = true };
  const back = () => { if (!S.held) return; show(S.held, true); S.held = null; S.hand.visible = false; switchClick() };
  const take = s => { back(); S.held = s; show(s, false); S.hand.geometry = s.mesh.geometry; S.hand.visible = true; S.t = 0; clink() };
  // What the eyes rest on: the place nearest to the line of sight.
  const seen = pos => {
    const { yaw, pitch } = hub.walker, dx = sin(yaw) * cos(pitch), dy = sin(pitch), dz = -cos(yaw) * cos(pitch); let best = null, least = .3;
    for (const s of S.slots) {
      const x = s.at[0] - pos.x, y = s.at[1] - pos.y - 1.62, z = s.at[2] - pos.z, d = hypot(x, y, z); if (d > 2.7 || (pos.x - s.x) * sin(s.yaw) - (pos.z - s.z) * cos(s.yaw) < 0) continue;
      const along = (x * dx + y * dy + z * dz) / d, a = Math.acos(min(1, along)) * min(1, .45 + d * .3); if (a < least) { least = a; best = s }
    }
    return best
  };
  return addRoom({
    id: 'gunshop' + hub.gunshops.length, name: shop.name, door: { x: shop.x, z: shop.z, yaw: shop.yaw, r: 3.2, walk: 1.3 },
    start: { x: 0, z: K.d / 2 - 1.15, yaw: 0 }, exit: { x: 0, z: K.d / 2 - .25, r: .85, walk: .75 },
    build(kit) { furnish(kit, k, K, S) },
    enter() {
      const h = hub.clock?.hour ?? 12, day = max(0, min(1, (6.8 - abs(h - 13.6)) / 1.6)); S.street.color.setRGB(.05 + day * 1.05, .06 + day * 1.02, .11 + day * .95);
      S.hello = 2.6; S.told = false; S.stay = S.wait = 0; S.cash = hub.action.cash; hub.street.keeper = clerk
    },
    leave() {
      back(); hub.street.keeper = null;
      if (S.stay > 5 && hub.walker && hypot(hub.walker.x - shop.x, hub.walker.z - shop.z) < 6) says('bye', { ...clerk, x: shop.x, z: shop.z })
    },
    prompt(pos) {
      const s = seen(pos);
      if (S.held) {
        if (s === S.held) return ['Dejar en su sitio', back];
        if (s && s.i !== S.held.i) return [WEAPONS[s.i].name + ' · ' + euros(WEAPONS[s.i].price) + ' · Coger', () => take(s)];
        const o = offer(S.held.i), name = WEAPONS[S.held.i].name; return [(o.fresh ? '' : name + ' · ') + o.text + ' · ' + (o.act ? euros(o.price) : 'Dejar'), o.act || back]
      }
      if (s) return [WEAPONS[s.i].name + ' · ' + (armoury.has(s.i) && !WEAPONS[s.i].thrown ? 'Ya es tuya' : euros(WEAPONS[s.i].price)) + ' · Coger', () => take(s)];
      return S.counter(pos) ? ['Mostrador · Munición, mejoras y chaleco', () => openShop(shop)] : null
    },
    tick(dt, pos) {
      const now = performance.now() / 1000, w = hub.walker;
      // A long look round and nothing bought: they notice.
      S.stay += dt; S.wait += dt; if (hub.action.cash !== S.cash) { S.cash = hub.action.cash; S.wait = 0 }
      if (S.wait > 40) { S.wait = -30; says('idle') }
      if (S.held) {
        S.t += dt;
        // Carried away from its place it goes back by itself.
        if (hypot(S.held.x - pos.x, S.held.z - pos.z) > 3.6) back();
        else {
          const g = min(1, S.t * 4), l = lengthOf(S.held.i), b = boxOf(S.held.i), c = cos(w.pitch), s = sin(w.pitch), r = .34 + l * .42, near = 1 - (1 - g) ** 3, drop = -.13 - (1 - near) * .3;
          const f = [sin(w.yaw), -cos(w.yaw)], y = pos.y + 1.62 + s * r + c * drop, out = c * r - s * drop, spin = -w.yaw + PI / 2 + sin(S.t * .8) * .75 + (1 - near) * 1.2;
          S.hand.rotation.set(0, spin, sin(S.t * .5) * .12, 'YXZ'); v3.set(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -(b.min.z + b.max.z) / 2).applyEuler(S.hand.rotation); S.hand.position.set(pos.x + f[0] * out + v3.x, y + v3.y, pos.z + f[1] * out + v3.z)
        }
      }
      if (S.keeper) {
        // Breathes, follows the customer with the head, waves on seeing them.
        const a = S.keeper.geometry.attributes, q = K.keeper, turn = ((atan2(pos.x - q.x, -(pos.z - q.z)) - q.yaw) % (2 * PI) + 3 * PI) % (2 * PI) - PI;
        S.hello = max(0, S.hello - dt); const up = min(1, S.hello * 3, (2.6 - S.hello) * 3), look = max(-1.1, min(1.1, -turn)), h = a.iHead.array, R = a.iArmR.array, breathe = sin(now * 1.6) * .012;
        h[0] = ease(h[0], look * .8, min(1, dt * 5)); h[3] = ease(h[3], look * .35, min(1, dt * 3)); h[1] = breathe; h[2] = breathe * .6;
        R[0] = .06 + up * 1.15 + breathe; R[1] = .08 + up * .35; R[2] = .28 + up * (1.55 + sin(now * 9) * .28); a.iArmL.array[0] = .32 - breathe; a.iArmL.array[2] = .75;
        a.iHead.needsUpdate = a.iArmR.needsUpdate = a.iArmL.needsUpdate = true;
        if (!S.told && S.hello < 2) { S.told = true; says('hello') }
      }
      if (S.ember) { const f = .8 + .2 * sin(now * 11) * sin(now * 7.3); S.ember.intensity = 3.2 * f; S.fire.scale.set(1, .8 + f * .35, 1 + .1 * sin(now * 5)) }
      return true
    }
  })
}
