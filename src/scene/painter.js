// Worker: paints the tiles of the ground from the notes of inkwell.js and
// gives them back as pictures ready for the graphics card.
const CODES = ['moveTo', 'lineTo', 'closePath', 'rect', 'arc', 'arcTo', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'roundRect'];
const paths = new Map(), patterns = new Map();
function trace(log) {
  const p = new Path2D();
  for (let i = 0; i < log.length;) {
    const code = log[i], n = log[i + 1];
    if (code < 0) p.addPath(new Path2D(log[i + 2])); else p[CODES[code]](...log.slice(i + 2, i + 2 + n));
    i += 2 + n
  }
  return p
}
const make = {
  path: (o) => {
    if (o.id && paths.has(o.id)) return paths.get(o.id);
    const p = trace(o.log);
    if (o.id) paths.set(o.id, p);
    return p
  },
  sheet: o => {
    if (o.image) {
      const tile = new OffscreenCanvas(o.image.width, o.image.height);
      tile.getContext('2d').putImageData(o.image, 0, 0);
      patterns.set(o.id, tile)
    }
    return patterns.get(o.id)
  },
  pattern: (o, c) => {
    const p = c.createPattern(make.sheet(o), o.repeat);
    if (o.by) p.setTransform(new DOMMatrix(o.by));
    return p
  },
  gradient: (o, c) => {
    const g = c[o.name](...o.at);
    for (const [k, colour] of o.stops) g.addColorStop(k, colour);
    return g
  }
};
self.onmessage = ({ data: { id, size, alpha, names, notes, things } }) => {
  const canvas = new OffscreenCanvas(size, size), c = canvas.getContext('2d', { alpha, willReadFrequently: true });
  const made = things.map(o => make[o.kind](o, c));
  // [name, how many arguments or -1 for a property, arguments…]
  for (let i = 0; i < notes.length;) {
    const name = names[notes[i]], n = notes[i + 1];
    if (n < 0) { const v = notes[i + 2]; c[name] = typeof v === 'number' && v < -1e9 ? made[-1e9 - v - 1] : v; i += 3; continue }
    const a = notes.slice(i + 2, i + 2 + n);
    for (let k = 0; k < n; k++) if (typeof a[k] === 'number' && a[k] < -1e9) a[k] = made[-1e9 - a[k] - 1];
    c[name](...a);
    i += 2 + n
  }
  const picture = canvas.transferToImageBitmap();
  self.postMessage({ id, picture }, [picture])
};
