// Street-facing display and recessed glass entrance. Front faces +Z.
export function kiosk(T, candy) {
  const shop = new T.Group();
  const palette = candy
    ? {wall: 0xf0a6c5, trim: 0x85d8bc, dark: 0x315e57, sign: '#ef93b8', ink: '#244c43'}
    : {wall: 0x762939, trim: 0xe9b940, dark: 0x48212a, sign: '#762939', ink: '#ffdc63'};
  const boxes = [], sweets = [];
  function box(x, y, z, w, h, d, color) {
    boxes.push({x, y, z, w, h, d, color});
  }
  box(0, .08, 0, 5, .16, 2.4, palette.dark);
  box(0, 1.65, -1.12, 5, 3.15, .16, palette.wall);
  for (const x of [-2.42, 2.42]) {
    box(x, 1.65, 0, .16, 3.15, 2.4, palette.wall);
    box(x, 1.6, 1.13, .22, 3.1, .2, palette.trim);
  }
  box(0, 3.22, 0, 5.2, .22, 2.6, palette.trim);
  box(0, 2.88, 1.16, 4.9, .68, .2, palette.wall);
  // Display window on the left, entrance on the right.
  box(-.48, .64, .77, 3.65, .96, .65, palette.wall);
  box(-.48, 1.15, .77, 3.8, .13, .76, palette.trim);
  box(1.43, 1.37, 1.11, .13, 2.4, .18, palette.trim);
  box(1.88,1.31,1.04,.85,2.38,.09,0x263e48);
  box(1.88,1.53,1.11,.69,1.76,.05,0x577887);
  box(1.88,1.12,1.16,.71,.075,.05,palette.trim);
  box(1.61,1.09,1.22,.045,.47,.12,0xffedc4);
  box(1.88,.18,1.28,.94,.13,.43,0xe6d7bf);
  for (let row = 0; row < 3; row++) {
    const y = .69 + row * .68;
    box(-.25, y, -.77, 4.1, .09, .53, palette.trim);
    for (let i = 0; i < 13; i++) {
      const x = -2.13 + i * .31;
      const colors = candy
        ? [0xf04b82, 0xffc749, 0x5bcfb5, 0x9271db, 0xf4774d]
        : [0xe4c583, 0xad5639, 0x718a91, 0xeee1bb, 0x99595a];
      const color = colors[(i * 3 + row * 2) % colors.length];
      box(x, y + .21, -.76, .23, .33, .3, color);
      box(x, y + .2, -.598, .17, .075, .016, 0xf4dfb2);
    }
  }
  if (candy) {
    for (let i = 0; i < 7; i++) {
      const x = -2.02 + i * .48;
      box(x, 1.29, .75, .36, .12, .43, palette.dark);
      for (let j = 0; j < 3; j++) {
        sweets.push({x: x + (j - 1) * .095, y: 1.43 + (j % 2) * .045, z: .75,
          color: [0xf65389, 0xffca50, 0x68d8ac, 0xa57fea][(i + j) % 4]});
      }
    }
  } else {
    box(.73, 1.36, .73, .43, .28, .4, palette.dark);
    for (let i = 0; i < 7; i++) {
      box(-1.95 + i * .32, 1.29, .75, .25, .16, .37, [0xe6cc8b, 0xa95939, 0xeee1bb][i % 3]);
    }
  }
  function instances(geometry, items, transform) {
    if (!items.length) return;
    // The outdoor scene uses vertex colours instead of Three.js lights.
    const normals=geometry.attributes.normal, shades=[];
    for(let i=0;i<normals.count;i++){
      const shade=.83+.15*normals.getY(i)+.1*normals.getZ(i);
      shades.push(shade,shade,shade);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({vertexColors:true}), items.length);
    const obj = new T.Object3D();
    items.forEach((item, i) => {
      obj.position.set(item.x, item.y, item.z);
      transform(obj, item);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new T.Color(item.color));
    });
    shop.add(mesh);
  }
  instances(new T.BoxGeometry(1, 1, 1), boxes, (o, b) => o.scale.set(b.w, b.h, b.d));
  instances(new T.SphereGeometry(.075, 7, 5), sweets, o => o.scale.set(1, 1, 1));
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = palette.sign;
  ctx.fillRect(0, 0, 768, 128);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 9, 748, 110);
  ctx.fillStyle = palette.ink;
  ctx.font = 'bold 76px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(candy ? 'DON CARAMELO' : 'ESTANCO', 384, 66, 710);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(4.55, .63), new T.MeshBasicMaterial({map: texture}));
  sign.position.set(0, 2.88, 1.265);
  shop.add(sign);
  return shop;
}
