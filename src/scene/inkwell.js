// Notes down what is drawn on a canvas, to do it later a little at a time. A
// tile of the ground takes hundreds of strokes from thirty districts, and the
// browser does them all together when somebody first reads the canvas: up to a
// fifth of a second in a single frame. A canvas of one pixel keeps the state
// (colours, transforms) for whoever asks for it meanwhile.
const DRAWS = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage']);
const STATE = new Set(['save', 'restore', 'scale', 'rotate', 'translate', 'transform', 'setTransform', 'resetTransform', 'setLineDash']);
class Inkwell {
  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    this.state = canvas.getContext('2d', { willReadFrequently: true });
    this.notes = []
  }
}
for (const [name, { value, set }] of Object.entries(Object.getOwnPropertyDescriptors(CanvasRenderingContext2D.prototype))) {
  if (set) Object.defineProperty(Inkwell.prototype, name, {
    get() { return this.state[name] },
    set(v) { this.state[name] = v; this.notes.push(name, null, v) }
  });
  else if (typeof value !== 'function' || name === 'constructor') continue;
  // What gives something back does not touch the picture.
  else if (/^(create|get|is|measure)/.test(name)) Inkwell.prototype[name] = function (...a) { return this.state[name](...a) };
  else Inkwell.prototype[name] = function (...a) {
    if (STATE.has(name)) this.state[name](...a);
    // A pattern costs several times what a plain colour does.
    this.notes.push(name, a, DRAWS.has(name) ? typeof this.state[/^stroke/.test(name) ? 'strokeStyle' : 'fillStyle'] === 'string' ? 1 : 6 : 0)
  }
}
// Strokes per step, kept so that a step takes about a millisecond and a half.
let handful = 16;
// Draws what has been noted on the real canvas c, in steps.
function* pour(ink, c, step) {
  const { notes } = ink;
  let n = 0, t = performance.now();
  const settle = () => {
    // Drawing is only noted down by the browser too until somebody reads.
    c.getImageData(0, 0, 1, 1);
    const ms = performance.now() - t;
    if (ms > 2.2) handful = Math.max(1, handful * .5);
    else if (ms < 1 && n >= handful) handful = Math.min(30, handful * 1.2);
    n = 0
  };
  for (let i = 0; i < notes.length; i += 3) {
    const a = notes[i + 1];
    if (!a) { c[notes[i]] = notes[i + 2]; continue }
    c[notes[i]](...a);
    if ((n += notes[i + 2]) >= handful) { settle(); yield step; t = performance.now() }
  }
  notes.length = 0;
  if (n) { settle(); yield step }
}
export { Inkwell, pour };
