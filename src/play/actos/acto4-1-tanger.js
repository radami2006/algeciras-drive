import { T } from '../../scene/world.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { addSet } from '../rooms.js';
import { addThings, boxes } from '../platos/util.js';
import { board, leave } from './acto2-pasos.js';

// ---- a graveyard on a hill over the sea, in Tangier, at first light (H21) ----
// x -14..14, z -13..4, grass at 0; the hill falls away to the north (-z), with the sea and Spain
// behind. Dani's grave runs from [0, 0, -4.1] to its stone at [0, 0, -6], whose face looks south.
//   Samira before it      {x: -1.05, z: -3.5, a: .25}
//   Saúl beside her       {x: .35, z: -3.35, a: 0}
//   Saúl on his knees     {x: .78, z: -4.7, a: -Math.PI / 2, pose: 'arrodillado'}
//   the way in            {x: 3, z: 3.4, a: 0}
// Cameras that work: from the gate cam [3.4, 2, 3.6] look [-.4, 1.1, -5]; from the slope, looking up at
//   them, cam [1.4, .7, -7.4] look [-.2, 1.2, -3.6]; from the side with the sea cam [4.6, 1.3, -3.4] look [-2, 1.2, -5].
// stage: {reverso: true} the back of the watch in a hand, at [0, 1, -2.2] facing south: cam [0, 1, -2.02].
//   {hoja: true} the folded page under its pebble, on the earth of the grave.
const { PI, sin, cos, min, max, abs } = Math;
const noise = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) };
const plate = (w, h, px, paint, basic) => {
  const c = document.createElement('canvas'); c.width = px; c.height = px * h / w | 0; paint(c.getContext('2d'), c.width, c.height);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w, h), new (basic ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ map: t }))
};
const shape = (g, k) => { const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: k })); m.frustumCulled = false; return m };
const mesh = (pos, col, basic) => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new (basic ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ vertexColors: true, side: T.DoubleSide, fog: false })); m.frustumCulled = false; return m
};
// How high the ground is: flat where people walk, and then down to the sea.
const lie = (x, z) => { const k = max(0, -z - 11.5); return -k * k * .035 - k * .12 + (abs(x) > 12 ? (abs(x) - 12) * .1 : 0) };

addSet({
  id: 'cementerio',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.5, night: .7, ground: 0x6f6a4c, warm: 0xffd2b0, sky: 0xe7b9a0 });
    const put = m => { kit.scene.add(m); return m }, c = new T.Color(), d = new T.Color();
    // The sky: rose over the east, still blue overhead and to the west.
    {
      const g = new T.SphereGeometry(74, 40, 24), p = g.attributes.position, k = [];
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 74, e = p.getX(i) / 74, up = min(1, max(0, y) * 1.7);
        c.setHex(0xf0b48c).lerp(d.setHex(0xcfa9a8), min(1, max(0, .55 - e * .9))).lerp(d.setHex(0x5f7fa6), up ** .62); if (y < 0) c.setHex(0xb99a94); k.push(c.r, c.g, c.b)
      }
      g.setAttribute('color', new T.Float32BufferAttribute(k, 3)); const m = put(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }))); m.position.z = -9; m.scale.setScalar(.84); m.frustumCulled = false; m.renderOrder = -3
    }
    const sun = new T.DirectionalLight(0xffb98a, 1.25); sun.position.set(20, 6, -6); put(sun);
    // The sea, up to a horizon at the height of the eyes, and the hills of Spain on it.
    {
      const P = [], K = [], z0 = -22, z1 = -70, y0 = -7, y1 = .75, n = 14, lane = (x, k) => max(0, 1 - abs(x - 34 - k * 8) / (5 + 14 * k));
      const at = (x, k) => [x * (.55 + k * .75), y0 + (y1 - y0) * k ** .8, z0 + (z1 - z0) * k], tone = (x, k) => { c.setHex(0x3c5a70).lerp(d.setHex(0xa79aa2), k * .8).lerp(d.setHex(0xffc79a), lane(x * (.55 + k * .75), k) * .7); return [c.r, c.g, c.b] };
      for (let i = 0; i < n; i++) for (let j = -18; j < 18; j++) for (const [a, b] of [[j, i], [j + 1, i], [j + 1, i + 1], [j, i], [j + 1, i + 1], [j, i + 1]]) { P.push(...at(a * 4, b / n)); K.push(...tone(a * 4, b / n)) }
      put(mesh(P, K, true));
      const hills = (z, base, tall, seed, tint, x0, x1) => {
        const P = [], K = []; c.setHex(tint); const h = x => base + tall * (.35 + .4 * abs(sin(x * .11 + seed)) + .25 * abs(sin(x * .31 + seed * 2))) * min(1, (x - x0) / 9) * min(1, (x1 - x) / 9);
        for (let x = x0; x < x1; x += 1.5) { for (const q of [[x, base - .4, z], [x + 1.5, base - .4, z], [x + 1.5, h(x + 1.5), z], [x, base - .4, z], [x + 1.5, h(x + 1.5), z], [x, h(x), z]]) { P.push(...q); K.push(c.r, c.g, c.b) } } put(mesh(P, K, true))
      };
      hills(-69.2, .75, 3.1, 1.2, 0xb59aa4, -26, 24); hills(-68.4, .75, 1.7, 4.1, 0x8d8697, -20, 13);
      // The first lights of a town over there.
      put(boxes(kit.scene, Array.from({ length: 26 }, (_, i) => [-13 + i * .62 + noise(i) * .5, .98 + noise(i + 40) * .32, -68, .07, .05, .02, 0xffe2b0]), { glow: true }))
    }
    // The hill: dry grass, bare earth on the path, and below it, falling to the water.
    {
      const P = [], K = [], s = 1; const v = (x, z) => { const y = lie(x, z); P.push(x, y, z); const way = max(0, 1 - abs(x - 3 + (z < 0 ? (3 - .6) * min(1, -z / 3.2) : 0)) / 1.1) * (z > -3.6 ? 1 : 0), n = noise(x * 3.1 + z * 7.7); c.setHex(0x7f7c50).lerp(d.setHex(0xa39a68), n * .7).lerp(d.setHex(0xa8906c), way * .85).lerp(d.setHex(0x55603f), min(.7, max(0, -z - 11) / 14)); K.push(c.r, c.g, c.b) };
      for (let x = -26; x < 26; x += s) for (let z = -26; z < 9; z += s) { v(x, z); v(x, z + s); v(x + s, z + s); v(x, z); v(x + s, z + s); v(x + s, z) } put(mesh(P, K))
    }
    // Simple graves: a low white kerb round the earth, and a stone at the head. Some, with blue; most, worn.
    const lime = 0xe9e4d6, list = [], earth = 0x8f7a58;
    const grave = (x, z, l, k, old, tint = lime) => {
      const y = lie(x, z), w = .74, e = old ? .1 : .16; c.setHex(tint).lerp(d.setHex(0x9b937f), old * .75); const h = c.getHex();
      list.push([x, y + .05, z, w - .08, .13, l - .1, earth], [x - w / 2, y + e / 2, z, .1, e, l, h], [x + w / 2, y + e / 2, z, .1, e, l, h], [x, y + e / 2, z + l / 2, w + .1, e, .1, h], [x, y + e / 2, z - l / 2, w + .1, e, .1, h]);
      list.push([x, y + k / 2, z - l / 2 - .02, .46, k, .09, h], [x, y + k + .03, z - l / 2 - .02, .3, .07, .09, h]); if (old < .8) list.push([x, y + .17, z + l / 2, .2, .34, .07, h])
    };
    for (let i = -6; i <= 6; i++) for (let j = 0; j < 7; j++) {
      const n = noise(i * 13 + j * 7.3), x = i * 1.95 + (n - .5) * .5 + (j % 2) * .5, z = 1.1 - j * 2.75 + (noise(n * 90) - .5) * .5;
      if (abs(x) < 1.75 && z > -7.6 || abs(x - 3) < 1.5 && z > -1.8 || x > 0 && x < 4 && z > -2.4 || n < .13) continue;
      grave(x, z, 1.75 + n * .25, .42 + n * .34, noise(n * 31), n > .82 ? 0x8fb4c4 : lime)
    }
    put(boxes(kit.scene, list));
    // His: a number and a month. Whitewashed this week, swept, and a jar with flowers.
    put(boxes(kit.scene, [[0, .05, -5.05, .68, .14, 1.82, 0x9b8360], [-.38, .09, -5.05, .1, .18, 1.94, 0xf6f3ea], [.38, .09, -5.05, .1, .18, 1.94, 0xf6f3ea], [0, .09, -4.08, .86, .18, .1, 0xf6f3ea], [0, .33, -6.02, .52, .66, .1, 0xf6f3ea], [0, .69, -6.02, .36, .08, .1, 0xf6f3ea], [.24, .2, -5.8, .075, .13, .075, 0xb8cfd0]]));
    const name = put(plate(.46, .5, 256, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#26384a'; g.textAlign = 'center'; g.font = '700 104px Georgia, serif'; g.fillText('114', w / 2, 122); g.font = '600 30px Georgia, serif'; g.fillText('DICIEMBRE', w / 2, 184); g.fillText('DE 2015', w / 2, 222) })); name.position.set(0, .36, -5.965);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .012 + .03 * noise(i); put(shape(new T.CylinderGeometry(.004, .004, .2, 4), 0x5a7a44)).position.set(.24 + r * cos(a), .34, -5.8 + r * sin(a)); const f = put(shape(new T.IcosahedronGeometry(.024, 0), [0xf2efe6, 0xe9c24a, 0xf2efe6][i % 3])); f.position.set(.24 + r * 1.7 * cos(a), .43 + .03 * noise(i + 9), -5.8 + r * 1.7 * sin(a)) }
    // The page, folded, under a pebble.
    this.hoja = boxes(kit.scene, [[0, .008, 0, .12, .012, .085, 0xf2ecda], [0, .017, .004, .118, .006, .08, 0xe4dcc4]], { x: .06, y: .12, z: -4.72, a: .35 });
    const stone = shape(new T.IcosahedronGeometry(.045, 1), 0x8a8478); stone.scale.set(1.25, .62, 1); stone.position.set(.01, .045, -.005); this.hoja.add(stone);
    // The wall by the way in, a gate without a door, two cypresses and a bent fig tree.
    put(boxes(kit.scene, [[-6.4, .55, 4.5, 16.6, 1.1, .35, 0xe6dfcd], [9.9, .55, 4.5, 11.6, 1.1, .35, 0xe6dfcd], [1.95, 1, 4.5, .42, 2, .46, 0xf0ebdc], [4.05, 1, 4.5, .42, 2, .46, 0xf0ebdc], [1.95, 2.05, 4.5, .54, .12, .58, 0xb98062], [4.05, 2.05, 4.5, .54, .12, .58, 0xb98062]]));
    const cone = (x, z, h, r) => { const y = lie(x, z); const a = put(shape(new T.ConeGeometry(r, h, 9), 0x2f4a38)); a.position.set(x, y + h / 2 + .35, z); const b = put(shape(new T.CylinderGeometry(.09, .12, .7, 6), 0x5a4a38)); b.position.set(x, y + .3, z); return a };
    const trees = [cone(-7.6, -9.6, 5.6, .75), cone(-9.4, -8.2, 4.7, .66), cone(8.8, 2.6, 5.2, .72)];
    const fig = put(new T.Group()); fig.position.set(6.1, 0, -7.8);
    for (const [x, y, z, r] of [[-.2, 2.2, 0, .8], [-1, 2.05, .3, .66], [-.7, 2.7, -.2, .62], [.3, 1.8, .4, .55]]) { const m = shape(new T.IcosahedronGeometry(r, 1), 0x4d6a42); m.scale.y = .62; m.position.set(x, y, z); fig.add(m) }
    for (const [x, tilt, l] of [[0, .22, 1.9], [-.35, .62, 1.2]]) { const m = shape(new T.CylinderGeometry(.07, .13, l, 7), 0x6b5a48); m.position.set(x - sin(tilt) * l / 2, l / 2 * cos(tilt) + (x ? .75 : 0), 0); m.rotation.z = tilt; fig.add(m) }
    // Grass that the wind lays over.
    const blade = new T.BufferGeometry(); blade.setAttribute('position', new T.Float32BufferAttribute([-.03, 0, 0, .03, 0, 0, .07, .3, 0, -.08, 0, .02, -.02, 0, .02, -.03, .22, .03], 3)); blade.computeVertexNormals();
    const grass = put(new T.InstancedMesh(blade, new T.MeshBasicMaterial({ color: 0xa49b66, side: T.DoubleSide }), 900)), o = new T.Object3D(), spots = []; grass.frustumCulled = false;
    for (let i = 0; spots.length < 900; i++) { const x = (noise(i) - .5) * 27, z = 3.6 - noise(i + .5) * 19; if (abs(x) < .5 && z < -3.9 && z > -6.2 || abs(x - 1.6) < 1.5 && z > -3.6) continue; spots.push([x, lie(x, z), z, noise(i * 3) * PI, .6 + noise(i * 5) * .7]) }
    const sway = time => { spots.forEach(([x, y, z, a, s], i) => { o.position.set(x, y, z); o.rotation.set(0, a, -.14 - .13 * sin(time * 2.1 + x * .5 + z * .3)); o.scale.set(1, s, 1); o.updateMatrix(); grass.setMatrixAt(i, o.matrix) }); grass.instanceMatrix.needsUpdate = true };
    // The back of the watch in the palm of a hand, and a finger that goes along the letters.
    const R = this.reverso = put(new T.Group()); R.position.set(0, 1, -2.2);
    const skin = 0xc48a64, back = shape(new T.CylinderGeometry(.021, .0205, .006, 40).rotateX(PI / 2), 0xc3c9cd), rim = shape(new T.TorusGeometry(.0207, .0014, 8, 40), 0xe6eaec); rim.position.z = .003; back.position.z = 0; R.add(back, rim);
    const words = plate(.034, .034, 512, (g, w, h) => { g.fillStyle = '#bcc3c8'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); g.strokeStyle = '#98a0a6'; g.lineWidth = 3; for (const r of [.47, .43]) { g.beginPath(); g.arc(w / 2, h / 2, w * r, 0, 7); g.stroke() } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(70,78,84,.16)'; g.lineWidth = 1; g.beginPath(); const x = noise(i) * w, y = noise(i + 60) * h; g.moveTo(x, y); g.lineTo(x + 40 * noise(i + 9), y - 26 * noise(i + 4)); g.stroke() } g.fillStyle = '#2c3338'; g.textAlign = 'center'; g.font = 'italic 700 104px Georgia, serif'; g.fillText('D. B.', w / 2, h * .46); g.font = 'italic 600 66px Georgia, serif'; g.fillText('A la hora', w / 2, h * .68) }); words.material.transparent = true; words.position.z = .0034; R.add(words);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const m = shape(new T.BoxGeometry(.018 - i * .0006, .0072, .003), i % 2 ? 0xaeb4b8 : 0xc7ccd0); m.position.set(0, s * (.0235 + i * .0078), -.001 - i * i * .0008); m.rotation.x = s * i * .1; R.add(m) }
    const palm = shape(new T.SphereGeometry(.05, 24, 16), skin); palm.scale.set(1.05, 1.15, .32); palm.position.set(.004, -.012, -.0205); R.add(palm);
    for (let i = 0; i < 4; i++) { const f = shape(new T.CapsuleGeometry(.0088, .046, 4, 10), skin); f.position.set(-.03 + i * .0195, .06 + .006 * sin(i * 1.2), -.012); f.rotation.x = .34; R.add(f) }
    const finger = this.dedo = shape(new T.CapsuleGeometry(.0082, .06, 4, 12), 0xcf9570); finger.rotation.set(.5, 0, -.62); R.add(finger);
    t.animate.push((dt, time) => { sway(time); trees.forEach((m, i) => { m.rotation.z = -.035 - .02 * sin(time * 1.3 + i) }); if (R.visible) { const k = .5 - .5 * cos(min(1, (this.pass = (this.pass || 0) + dt * .3)) * PI); finger.position.set(.012 + .03 * k, -.036 + .003 * sin(k * 7), .021) } else this.pass = 0 });
    t.box('hormigon', 0, -9, -20, .1, .1, .1, 0x555555); t.lamp(9, 4.5, -7, 0xffb890, .5, 22);
    t.done(); this.stage({})
  },
  stage({ reverso = false, hoja = false }) { this.reverso.visible = reverso; this.hoja.visible = hoja }
});

// Hands of a watch at ten past five, as small squares along each one.
const hand = (a, l, w) => Array.from({ length: 5 }, (_, i) => [sin(a) * l * (i + .6) / 5, .0165, -cos(a) * l * (i + .6) / 5, w, .0014, w, 0xf4f1e6]);
const parado = (y = 0) => [[0, .006, 0, .046, .012, .046, 0xc7ccd0], [0, .006, 0, .052, .009, .034, 0xc7ccd0], [0, .006, 0, .034, .009, .052, 0xc7ccd0], [0, .013, 0, .037, .003, .037, 0x1f5a41], ...Array.from({ length: 12 }, (_, i) => [sin(i * PI / 6) * .0165, .0152, -cos(i * PI / 6) * .0165, .0022, .001, .0022, 0xe8e4d4]),
  ...hand(PI / 3, .0145, .0019), ...hand(5 * PI / 6 + .09, .0098, .0026), [.024, .007, 0, .006, .005, .006, 0xdfe3e6]].map(([x, Y, z, w, h, d, k]) => [x, Y + y, z, w, h, d, k]);
addThings({
  // The small box, shut and open, with the watch inside; and the watch by itself, on an open hand.
  cajaCerrada: () => [[0, .02, 0, .11, .04, .085, 0x7a5232], [0, .044, 0, .114, .01, .089, 0x8a6038], [0, .034, .044, .016, .012, .004, 0xc49b48]],
  cajaReloj: () => [[0, .004, 0, .11, .008, .085, 0x7a5232], [-.053, .02, 0, .005, .034, .085, 0x7a5232], [.053, .02, 0, .005, .034, .085, 0x7a5232], [0, .02, -.041, .11, .034, .005, 0x7a5232], [0, .02, .041, .11, .034, .005, 0x7a5232], [0, .013, 0, .1, .014, .077, 0xe6dcc4], [0, .05, -.054, .114, .075, .008, 0x8a6038], [0, .023, .03, .018, .004, .018, 0xb4babf], [0, .023, -.03, .018, .004, .018, 0xb4babf], ...parado(.019)],
  relojDani: () => [...parado(), [0, .004, .034, .02, .005, .026, 0xaeb4b8], [0, .004, -.034, .02, .005, .026, 0xaeb4b8]],
  hojaSuelta: () => [[0, .003, 0, .1, .003, .146, 0xefe8d4], ...Array.from({ length: 7 }, (_, i) => [0, .0052, -.055 + i * .018, .088, .0006, .0008, 0xa9b4bc])]
});

// ---- what H21 leaves in the street ----
// The tool box on the quay, where a phone and a watch stay behind.
leave('H21', -131.6, 1251.4, .4, [[0, .11, 0, .46, .2, .24, 0x9c2f26], [0, .22, 0, .47, .03, .25, 0x7d241d], [0, .26, 0, .2, .03, .03, 0x3a3d42]]);
// Boats on their cradles, timber and drums in the yard of the Lahrech: what one can hide behind.
const oak = 0x9a7448, plank = 0xb98d5a;
const hull = paint => [[0, 1.5, 0, 2.6, 1.3, 6.2, paint], [0, .85, 0, 1.7, .5, 5.4, 0x7d3a2c], [0, 1.6, -3.5, 1.7, 1.1, 1.2, paint], [0, 1.75, -4.3, .8, .9, .7, paint], [0, 2.2, 0, 2.75, .14, 6.4, 0xf0ebdc], [0, 2.7, 1.4, 1.5, .95, 1.7, 0xf0ebdc], [-1.1, .5, -1.8, .22, 1, .22, oak], [1.1, .5, -1.8, .22, 1, .22, oak], [-1.1, .5, 1.8, .22, 1, .22, oak], [1.1, .5, 1.8, .22, 1, .22, oak]];
const wood = n => Array.from({ length: n }, (_, i) => [(i % 2 ? .1 : -.08), .13 + i * .2, 0, 1.2, .17, 3.6, i % 2 ? plank : oak]);
export const PATIO = { barcos: [[1782, 16026, .5, 0x2f6b8a], [1800, 15998, -.35, 0x3f7a5c], [1816, 16030, .2, 0xd8d2c0], [1776, 15984, 1.1, 0xb5653f]], pilas: [[1768, 16014, 1.3, 5], [1790, 16012, .2, 6], [1806, 16014, 1.5, 5], [1822, 15998, .1, 6], [1833, 15978, 1.4, 5], [1772, 16040, .1, 5], [1758.5, 16024, 1.4, 6], [1763, 16034, .3, 5], [1774, 16004, .9, 5], [1797, 15978, .4, 6]] };
for (const [x, z, a, k] of PATIO.barcos) leave('H21', x, z, a, hull(k), [2.7, 7.4, 2.6]);
for (const [x, z, a, n] of PATIO.pilas) leave('H21', x, z, a, wood(n), [1.35, 3.7, n * .2]);
leave('H21', 1752.5, 16040.5, .72, [[-3.4, 1.9, 0, .22, 3.8, .22, oak], [3.4, 1.9, 0, .22, 3.8, .22, oak], [0, 3.7, 0, 7.4, .24, .3, 0x2f5f4a]]);
board('H21', 1752.3, 16040.3, .72 - PI, 5.6, .95, 3.1, (g, w, h) => { g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f5f4a'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#23486a'; g.textAlign = 'center'; g.font = '700 20px Georgia, serif'; g.fillText('CHANTIER NAVAL LAHRECH', w / 2, h * .62, w * .9) });
// On the fishing quay: boxes of ice and nets, to come up behind.
for (const [x, z, a] of [[1829, 15939, .2], [1806, 15951, 1.2], [1779, 15966, .1], [1752, 15975, 1.4], [1728, 15985, .3]]) leave('H21', x, z, a, [[0, .3, 0, 1.5, .6, 1, 0x3f7a9a], [.1, .85, 0, 1.4, .5, .95, 0xd8d2c0], [-.1, 1.3, .05, 1.2, .4, .9, 0x3f7a9a], [1.2, .25, .2, .9, .5, 1.3, 0x2f5f4a]], [2.4, 1.3, 1.5]);
