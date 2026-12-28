import { addSet } from '../rooms.js';
import { workshop } from '../../districts/interiores/piezas.js';
import { T } from '../../scene/world.js';
import { addThings, boxes } from '../platos/util.js';

// ---- the open deck of the ferry to Tangier ----
// The rail is the side z = 0 and the sea is beyond it, to -z; the bow is towards +x. The deck goes
// back to the wall of the saloon at z = 4.6. x -10..10, floor at 0, the water 9 below.
//   at the rail              {x: 0, z: .42, a: 0, pose: 'rail'} and {x: .85, z: .42, a: 0}
//   leaning back on it       {x: .85, z: .4, a: Math.PI}
//   on the seats             {x: -2.6, z: 3.9, a: 0, pose: 'sit'}
// Cameras that work: from outside cam [.4, 1.5, -2.4] look [.4, 1.3, .5]; along the rail
//   cam [-3.2, 1.6, .9] look [.6, 1.2, .4]; from behind cam [.4, 1.9, 3.6] look [.4, 1.1, -3].
// stage: {orilla: 'tanger'} the coast of Africa coming near; {orilla: 'dos'} both shores far off, with
//   their lights at night. {v} metres a second.
const { PI, sin, cos, min, max, abs } = Math;
const rnd = i => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) };

addThings({
  cuentas: () => [[0, 0, 0, .15, .004, .2, 0xe8e0cc], [-.02, .004, -.06, .09, .002, .008, 0x3a4a6a], [-.01, .004, -.03, .11, .002, .008, 0x3a4a6a], [-.03, .004, 0, .07, .002, .008, 0x3a4a6a], [0, .004, .03, .12, .002, .008, 0x3a4a6a], [.03, .004, .065, .06, .002, .012, 0xa03a2a]]
});

// Hills seen from the sea: a strip that follows heights, facing the ship.
function ridge(list, foot, colour, bright = 1) {
  const pos = [], nor = [], col = [], c = new T.Color();
  const put = (x, y, z, k) => { pos.push(x, y, z); nor.push(0, .8, .6); c.set(colour).multiplyScalar(k * bright); col.push(c.r, c.g, c.b) };
  for (let i = 1; i < list.length; i++) {
    const [x, h, z] = list[i - 1], [X, H, Z] = list[i], k = .82 + .3 * rnd(i);
    put(x, foot, z, .8); put(X, foot, Z, .8); put(X, H, Z, k); put(x, foot, z, .8); put(X, H, Z, k); put(x, h, z, k)
  }
  const g = new T.BufferGeometry();
  for (const [n, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new T.Float32BufferAttribute(v, 3));
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; return m
}
const hills = (x0, x1, n, z, h, s) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, x = x0 + (x1 - x0) * k; return [x, -9 + (h * (.35 + .65 * rnd(i + s)) + h * .5 * sin(k * PI)) * min(1, 6 * k) * min(1, 6 * (1 - k)), z(k) + 6 * rnd(i * 3 + s)] });

addSet({
  id: 'ferri',
  build(kit) {
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 2, night: .34, sky: 0xa9cfe8, ground: 0x7a8f96, warm: 0xffe6c4 });
    // The shores are hundreds of metres away: farther than what is seen from a room.
    kit.camera.near = .12; kit.camera.far = 3000; kit.camera.updateProjectionMatrix();
    const white = 0xf2f4f2, blue = 0x1f4f7a, green = 0x3f7a68, wood = 0x8a5a34;
    t.sunlit(-10, 10, 0, 4.6);
    t.slab('hormigon', -10, 10, -.12, 4.6, 0, green); for (let i = 0; i < 9; i++) t.box('liso', -8.8 + i * 2.2, .001, 2.3, .04, .006, 4.5, 0x35685a);
    t.box('liso', 0, -.5, -.1, 20, .52, .16, white); t.box('liso', 0, -2.4, -.06, 20, .35, .1, blue); t.box('liso', 0, -9, .05, 20, 8.6, .1, white);
    // The rail: posts, four wires and a wooden handrail.
    for (let i = 0; i < 15; i++) t.rod('metal', [-9.8 + i * 1.4, 0, 0], [-9.8 + i * 1.4, 1.02, 0], .024, white, 6);
    for (const y of [.25, .5, .76]) t.rod('metal', [-10, y, 0], [10, y, 0], .013, 0xdfe4e2, 5);
    t.box('madera', 0, 1.02, 0, 20, .055, .13, wood, { skip: '' });
    for (const x of [-4.4, 4.6]) t.at(x, .56, .06, 0, () => { for (let i = 0; i < 12; i++) { const a = i * PI / 6; t.box('liso', .27 * cos(a), .27 * sin(a) - .05, 0, .15, .12, .08, i % 3 ? 0xf0ede4 : 0xd8452a, { skip: '' }) } });
    // The saloon: windows, a door with a high sill, and the deck above, which shelters the seats.
    t.box('liso', 0, 0, 4.7, 20, 2.9, .2, white, { skip: '' }); t.box('liso', 0, .55, 4.585, 20, .08, .03, blue);
    for (const x of [-8.2, -5.9, -3.6, 3.1, 5.4, 7.7]) t.at(x, 0, 4.6, PI, () => { t.box('liso', 0, 1.05, .01, 1.8, 1.1, .03, 0xc9d0ce); t.box('fuera', 0, 1.12, .03, 1.65, .95, .01, 0x3f5660) });
    this.luces = boxes(kit.scene, [-8.2, -5.9, -3.6, 3.1, 5.4, 7.7].map(x => [x, 1.6, 4.55, 1.62, .92, .01, 0xf2cf8c]).concat([[-.3, 1.62, 4.55, .5, .5, .01, 0xf2cf8c], [-1.9, 2.62, 3.2, .5, .05, .16, 0xfff0c8], [4.2, 2.62, 3.2, .5, .05, .16, 0xfff0c8]]), { glow: true });
    t.at(-.3, 0, 4.6, PI, () => { t.box('liso', 0, .12, .03, 1.0, 2.1, .06, 0xdfe3e0); t.box('liso', 0, 1.35, .065, .56, .56, .01, 0x3f5660); t.rod('metal', [.36, .9, .1], [.36, 1.3, .1], .018, 0x8b9294, 5); t.sign(0, 2.36, .08, .9, .16, 'SALÓN · LOUNGE', { back: '#1f4f7a', ink: '#f4f6f2' }) });
    t.box('liso', 0, 2.74, 3.55, 20, .16, 2.3, white, { skip: '' }); t.box('liso', 0, 2.7, 2.42, 20, .24, .08, blue, { skip: '' }); for (const x of [-7, -1.2, 4.6, 9]) t.rod('metal', [x, 0, 2.6], [x, 2.75, 2.6], .05, white, 8);
    for (const x of [-7.6, -4.4, 2.6, 5.8]) t.seats(x, 4.05, 4, { col: 0x2f6fa0, yaw: PI });
    t.block('liso', 1.1, 0, 4.2, 1.1, .62, .5, 0xd8622a); t.sign(1.1, .34, 3.94, .8, .2, 'CHALECOS', { back: '#d8622a', ink: '#ffffff' });
    // A lifeboat hanging aft, over the deck.
    t.at(-7.2, 3.3, .6, 0, () => { t.lathe('liso', 0, 0, 0, [[0, -.5], [.55, -.35], [.8, .1], [.72, .55], [0, .75]], 0xe07a28, 12); t.box('liso', 0, -.3, 0, 3.4, .75, 1.3, 0xe07a28, { skip: '' }); t.box('liso', 0, .05, 0, 3.44, .08, 1.36, 0xf0ede4, { skip: '' }); for (const s of [-1.3, 1.3]) { t.rod('metal', [s, .4, 0], [s, 1.5, .4], .05, white, 6); t.rod('metal', [s, 1.5, .4], [s, 1.2, 3], .07, white, 6) } });
    t.person('jacket', -8.6, .5, 0, { top: 0x5a6a74 }); t.person('student', 8.3, .55, .2, { top: 0xb0483a }); t.person('office', 7.4, .6, -.3, { top: 0xd8d0b8 });
    t.lamp(-1.9, 2.3, 2.9, 0xffe2ae, 2.4, 7); t.lamp(4.2, 2.3, 2.9, 0xffe2ae, 1.8, 6);
    // The sea and the two shores roll together, so that it is the ship that rolls.
    const mar = this.mar = new T.Group(); kit.scene.add(mar);
    const add = m => { m.removeFromParent(); mar.add(m); return m };
    add(boxes(kit.scene, [[0, -9.05, 0, 2800, .1, 2800, 0x2c6580]]));
    const flecks = (n, far, k) => add(boxes(kit.scene, Array.from({ length: n }, (_, i) => { const z = -3 - far * rnd(i * 5 + k) ** 1.6, w = (1.2 + 3.4 * rnd(i + 40)) * (1 - z / 120); return [-130 + 260 * rnd(i * 3 + 7 + k), -8.96, z, w, .02, .1 + .22 * rnd(i + 90) - z / 260, rnd(i + 9) > .72 ? 0xb9d3d6 : 0x3f7d95] })));
    this.agua = [flecks(330, 150, 1), flecks(330, 150, 71)]; this.agua[1].position.x = 260;
    add(boxes(kit.scene, Array.from({ length: 60 }, (_, i) => [-11 - i * .5 * rnd(i), -8.93, -1.4 - 3.4 * rnd(i + 5), 2.2, .02, .35, 0xdfeceb])));
    const espuma = this.espuma = add(boxes(kit.scene, Array.from({ length: 90 }, (_, i) => [-14 + 28 * i / 90, -8.92, -.6 - 1.6 * rnd(i + 3), .9 + rnd(i), .03, .3, 0xe4efee])));
    // Africa ahead: hills, the white town climbing one of them, a tower and the lighthouse of the cape.
    const af = this.africa = new T.Group(); mar.add(af);
    af.add(ridge(hills(-420, 760, 46, k => -640 - 90 * sin(k * 3), 74, 3), -9, 0x6d8a7a), ridge(hills(-160, 700, 40, () => -520, 38, 17), -9, 0x7d8c62), ridge(hills(-60, 560, 34, () => -440, 13, 31), -9, 0xb9a77f));
    const town = []; for (let i = 0; i < 210; i++) { const x = 20 + 330 * rnd(i * 7 + 2), r = rnd(i * 3 + 1), h = 5 + 6 * rnd(i + 60), up = 26 * r * (.35 + .65 * sin(PI * min(1, max(0, (x - 10) / 350)))); town.push([x, -6 + up + h / 2, -430 - 62 * r, 7 + 8 * rnd(i + 12), h, 8, [0xf4f1e8, 0xe9e0cc, 0xd9e4ea, 0xf0dfc0][i % 4]]) }
    town.push([150, 26, -468, 5, 34, 5, 0xe6d6b0], [150, 45, -468, 3, 5, 3, 0x3f7a68], [520, 14, -450, 5, 26, 5, 0xf4f1e8], [250, -5, -400, 260, 5, 6, 0xb8b2a4]);
    const pueblo = boxes(kit.scene, town); pueblo.removeFromParent(); af.add(pueblo);
    // Spain behind, with the Rock.
    const es = this.europa = new T.Group(); mar.add(es);
    es.add(ridge(hills(-900, -140, 34, () => -760, 52, 51), -9, 0x6f8478), ridge([[-300, -9, -700], [-292, 30, -700], [-270, 66, -700], [-246, 74, -700], [-214, 62, -700], [-190, 40, -700], [-176, 12, -700], [-166, -9, -700]], -9, 0x8a9290));
    // Lights of both shores, each with its reflection.
    const night = (n, x0, x1, z, up, k, cols) => { const l = []; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * rnd(i * 3 + k), y = -7 + up * rnd(i * 5 + k) ** 2.4, s = .8 + 1.1 * rnd(i + k), c = cols[i % cols.length]; l.push([x, y, z, s, s, .4, c]); if (i % 3 === 0) l.push([x, -8.94, z + 40 + 60 * rnd(i + 8), .7, .02, 60, 0x5a4a2c]) } const m = boxes(kit.scene, l, { glow: true }); m.removeFromParent(); mar.add(m); return m };
    this.noches = [night(230, 0, 560, -424, 40, 5, [0xffd48a, 0xffe9c0, 0xf0b060, 0xd8f0e8]), night(190, -880, -170, -690, 24, 23, [0xffc670, 0xffe2ac, 0xfff4dc])];
    const faro = this.faro = boxes(kit.scene, [[520, 30, -448, 4, 4, 1, 0xfff6d8]], { glow: true }); faro.removeFromParent(); mar.add(faro);
    this.v = 9;
    t.animate.push((dt, time) => {
      const v = this.v; for (const a of this.agua) { a.position.x -= v * dt; if (a.position.x < -260) a.position.x += 520 }
      espuma.position.x = -((time * v) % 2); espuma.position.y = .05 * sin(time * 5);
      mar.rotation.z = .011 * sin(time * .62); mar.rotation.x = .02 * sin(time * .47 + 1); mar.position.y = .5 * sin(time * .55);
      faro.visible = this.noche && time % 5 < .5
    });
    t.done(); this.stage({})
  },
  stage({ orilla = 'tanger', noche = false, v = 9 }) {
    this.v = v; this.noche = noche; this.luces.visible = noche;
    // At night the hills are only a shape against the sky.
    this.mar.traverse(o => { if (o.material?.isMeshLambertMaterial) o.material.color.setScalar(noche ? .34 : 1) }); for (const m of this.noches) m.visible = noche;
    const far = orilla === 'dos'; this.africa.scale.setScalar(far ? .72 : 1); this.africa.position.set(far ? 150 : -120, far ? -2.5 : 0, far ? -180 : 60); this.europa.visible = far; this.noches[0].position.set(far ? 60 : -120, 0, far ? -120 : 60)
  }
});
