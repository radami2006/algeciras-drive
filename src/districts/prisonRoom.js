// Fictional prison interior for the mission scene.
export function prisonRoom(T) {
  const scene = new T.Scene(), helpers = new T.Group(), blocks = [];
  scene.background = new T.Color(0x69767b);
  scene.add(helpers);
  const boxes = [], figures = [];
  const wall = 0x889498, metal = 0x46545b, steel = 0x77868c;
  const floor = 0x667277, dark = 0x374247, paint = 0xc3a369;
  const box = (x, y, z, w, h, d, color) => boxes.push({x, y, z, w, h, d, color});
  const block = (x, z, w, d) => blocks.push([x, z, w / 2 + .24, d / 2 + .24]);
  box(0, -.13, 0, 14.3, .26, 16.3, floor);
  box(-7.08, 2, 0, .2, 4, 16.3, wall);
  box(7.08, 2, 0, .2, 4, 16.3, wall);
  box(0, 2, -8.08, 14.3, 4, .2, wall);
  for (const x of [-4.3, 4.3]) box(x, 2, 8.08, 5.7, 4, .2, wall);
  box(0, 3.5, 8.08, 3, 1, .2, wall);
  box(0, 4.06, 0, 14.3, .14, 16.3, dark);
  // Floor joints and a painted route along the central aisle.
  for (let z = -7; z < 8; z++) box(0, .003, z, 13.9, .006, .018, 0x59666a);
  for (let x = -6; x <= 6; x += 2) box(x, .004, 0, .018, .008, 15.9, 0x59666a);
  for (const x of [-1.6, 1.6])
    for (let z = -6; z < 7; z += 1.4) box(x, .012, z, .055, .012, .7, paint);
  for (const side of [-1, 1]) {
    const x = side * 6.91;
    box(x, .38, 0, .1, .76, 15.8, metal);
    box(x, 3.57, 0, .13, .32, 15.8, steel);
    // Recessed barred windows and grilles.
    for (const z of [-5.7, -1.9, 1.9, 5.7]) {
      box(x, 2.64, z, .12, 1.36, 2.7, dark);
      box(x - side * .07, 2.64, z, .04, 1.12, 2.44, 0x667c85);
      for (let i = 0; i < 7; i++)
        box(x - side * .12, 2.64, z - 1.08 + i * .36, .07, 1.28, .055, metal);
      box(x - side * .13, 2.64, z, .07, .06, 2.55, metal);
    }
    // Peripheral benches leave the middle open.
    for (const z of [-1.6, 6.7]) {
      const bx = side * 5.9;
      box(bx, .48, z, .72, .12, 1.55, 0x8c694d);
      for (const dz of [-.57, .57]) box(bx, .24, z + dz, .48, .48, .11, metal);
      block(bx, z, .72, 1.55);
    }
  }
  // Barred cell fronts along the rear wall, with beds inside.
  for (const x of [-5.3, 5.3]) {
    box(x, 3.25, -6.6, 3, .18, .18, steel);
    for (let i = 0; i <= 10; i++)
      box(x - 1.45 + i * .29, 1.62, -6.6, .055, 3.24, .065, metal);
    box(x, 1.16, -6.6, 3, .07, .1, steel);
    box(x, .38, -7.3, 2.3, .16, 1.05, metal);
    box(x, .53, -7.3, 2.18, .19, .96, 0x758879);
    box(x - .78, .67, -7.3, .42, .16, .79, 0xb5b7a7);
    block(x, -6.95, 3, 2);
  }
  // Central secured door.
  box(0, 1.55, -7.93, 2.7, 3.1, .16, metal);
  box(0, 1.65, -7.82, 2.3, 2.7, .07, dark);
  for (let i = 0; i < 8; i++) box(-1 + i * .285, 2, -7.76, .055, 1.5, .08, steel);
  box(.92, 1.15, -7.72, .24, .11, .13, paint);
  function sign(label, x, y, z, color, angle = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#263239'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = color; ctx.font = 'bold 70px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 256, 65, 470);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(new T.PlaneGeometry(2.05, .51),
      new T.MeshBasicMaterial({map: tex, side: T.DoubleSide}));
    mesh.position.set(x, y, z); mesh.rotation.y = angle; scene.add(mesh);
  }
  const targets = [
    [-5, 4, 'EQUIPO', '#62d9e8', -6.91, 4, Math.PI / 2],
    [5, 3, 'PATIO', '#75df96', 6.91, 3, -Math.PI / 2],
    [-5, -4, 'TALLER', '#ffc66a', -6.91, -4, Math.PI / 2],
    [4, -5, 'CONTROL', '#a8a0ff', 4.7, -7.85, 0],
    [0, -7, 'SALIDA', '#70efad', 0, -7.72, 0]
  ];
  for (const [x, z, label, color, sx, sz, angle] of targets) {
    sign(label, sx, 3.24, sz, color, angle);
    const ring = new T.Mesh(new T.RingGeometry(.58, .69, 32),
      new T.MeshBasicMaterial({color, side: T.DoubleSide}));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, .026, z); scene.add(ring);
    const core = new T.Mesh(new T.CircleGeometry(.51, 24),
      new T.MeshBasicMaterial({color, transparent: true, opacity: .23, depthWrite: false}));
    core.rotation.x = -Math.PI / 2; core.position.set(x, .023, z); scene.add(core);
  }
  // Two prisoners, grouped so the caller can hide them together.
  for (const z of [2.4, 3.2]) {
    const x = -6.05, uniform = z < 3 ? 0xb5824d : 0xb46a42;
    const skin = z < 3 ? 0xbc8668 : 0xd4a180;
    const limb = (dx, y, dz, w, h, d, color) => figures.push({x: x + dx, y, z: z + dz, w, h, d, color});
    for (const dx of [-.13, .13]) {
      limb(dx, .45, 0, .19, .8, .21, uniform);
      limb(dx, .1, .06, .2, .16, .34, dark);
    }
    limb(0, 1.12, 0, .52, .6, .29, uniform);
    for (const dx of [-.34, .34]) {
      limb(dx, 1.06, 0, .16, .53, .2, uniform);
      limb(dx, .79, 0, .14, .16, .17, skin);
    }
    limb(0, 1.58, 0, .31, .37, .3, skin);
    limb(0, 1.77, -.02, .33, .12, .32, dark);
    for (const dx of [-.08, .08]) limb(dx, 1.61, .154, .045, .045, .022, dark);
  }
  function batch(items, parent) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1),
      new T.MeshStandardMaterial({roughness: .86}), items.length);
    const o = new T.Object3D();
    items.forEach((v, i) => {
      o.position.set(v.x, v.y, v.z); o.scale.set(v.w, v.h, v.d); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, new T.Color(v.color));
    });
    parent.add(mesh);
  }
  for (const z of [-5, 0, 5]) {
    box(0, 3.91, z, 2.2, .1, .47, steel);
    box(0, 3.84, z, 2, .06, .35, 0xdfe7cf);
    const light = new T.PointLight(0xe4eddb, 32, 12);
    light.position.set(0, 3.65, z); scene.add(light);
  }
  batch(boxes, scene); batch(figures, helpers);
  scene.add(new T.HemisphereLight(0xdce9ef, 0xa2a397, 1.65));
  return {scene, blocks, helpers};
}
