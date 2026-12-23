import { T, scene } from './world.js';
import { lightMaterial } from './daylight.js';

// Lettered boards of one district on a single sheet and in a single mesh:
// street names, shop banners, public buildings. Rows are 512 x 64 px.
function placards() {
  const rows = [], position = [], uv = [], index = [];
  // Returns the row; the same board can hang in several places.
  const board = (text, { back = '#f4f2ea', ink = '#1b2126', edge = ink, face = '700 40px Verdana, "DejaVu Sans", sans-serif', sub } = {}) => rows.push({ text, back, ink, edge, face, sub }) - 1;
  // a: angle of the board along the wall; it reads from the side of (-sin a, cos a).
  const hang = (row, x, y, z, w, h, a, both = false) => {
    for (const s of both ? [1, -1] : [1]) {
      const c = Math.cos(a) * w / 2 * s, d = Math.sin(a) * w / 2 * s, n = position.length / 3, X = x - Math.sin(a) * .07 * s, Z = z + Math.cos(a) * .07 * s;
      position.push(X - c, y, Z - d, X + c, y, Z + d, X + c, y + h, Z + d, X - c, y + h, Z - d);
      for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 0]]) uv.push(u, v, row);
      index.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
  };
  const finish = () => {
    if (!rows.length || !position.length) return null;
    const n = 2 ** Math.ceil(Math.log2(rows.length)), canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 64 * n;
    const c = canvas.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    rows.forEach(({ text, back, ink, edge, face, sub }, i) => {
      const y = i * 64;
      c.fillStyle = back; c.fillRect(0, y, 512, 64);
      if (edge) { c.strokeStyle = edge; c.lineWidth = 3; c.strokeRect(5, y + 5, 502, 54) }
      c.fillStyle = ink; c.font = face; c.fillText(text, 256, y + (sub ? 24 : 34), 480);
      if (sub) { c.font = '700 18px Verdana, sans-serif'; c.fillText(sub, 256, y + 49, 470) }
    });
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
    const at = [];
    for (let k = 0; k < uv.length; k += 3) at.push(uv[k], (uv[k + 2] + .03 + uv[k + 1] * .94) / n);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(at, 2));
    g.setIndex(index);
    const m = new T.Mesh(g, lightMaterial(new T.MeshBasicMaterial({ map, side: T.DoubleSide }), 'objects'));
    scene.add(m);
    return m
  };
  return { board, hang, finish }
}

export { placards };
