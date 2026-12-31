// Notes down what is drawn on a canvas, to do it later a little at a time. A
// tile of the ground takes hundreds of strokes from thirty districts, and the
// browser does them all together when somebody first reads the canvas: up to a
// fifth of a second in a single frame. A canvas of one pixel keeps the state
// (colours, transforms) for whoever asks for it meanwhile.
const DRAWS = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'drawImage']);
const STATE = new Set(['save', 'restore', 'scale', 'rotate', 'translate', 'transform', 'setTransform', 'resetTransform', 'setLineDash']);
const PAINTER = new URLSearchParams(location.search).get('pintor') !== '0';
class Inkwell {
  get drawn() { for (let i = 0; i < this.notes.length; i += 3) if (DRAWS.has(this.notes[i])) return true; return false }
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
  // Patterns and gradients keep note of how they were made, for the painter.
  else if (name === 'createPattern') Inkwell.prototype[name] = function (image, repeat) {
    const p = this.state.createPattern(image, repeat), own = p.setTransform;
    p.recipe = { kind: 'pattern', image, repeat, by: null };
    p.setTransform = function (m) { own.call(p, m); p.recipe.by = m && [m.a, m.b, m.c, m.d, m.e, m.f] };
    return p
  };
  else if (/^create.*Gradient$/.test(name)) Inkwell.prototype[name] = function (...at) {
    const g = this.state[name](...at), own = g.addColorStop;
    g.recipe = { kind: 'gradient', name, at, stops: [] };
    g.addColorStop = function (k, colour) { own.call(g, k, colour); g.recipe.stops.push([k, colour]) };
    return g
  };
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

// ---- the painter: a worker that draws the notes on a canvas of its own ----
let painter = null, asked = 0, broken = typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || !PAINTER;
const waiting = new Map(), images = new Map();
let pathIds = 0, imageIds = 0;
function hire() {
  if (painter || broken) return painter;
  try {
    painter = new Worker(new URL('./painter.js', import.meta.url), { type: 'module' });
    painter.onmessage = ({ data }) => { waiting.get(data.id)?.(data.picture); waiting.delete(data.id) };
    painter.onerror = () => { broken = true; for (const done of waiting.values()) done(null); waiting.clear() }
  } catch { broken = true }
  return painter
}
// Sends the notes to the painter. Returns a job whose `picture` arrives later
// (null if it could not be painted), or nothing when it has to be done here.
function send(ink, size, alpha) {
  if (!hire()) return;
  const { notes } = ink;
  // Only the page has the lettering of the game: the painter knows the system's.
  for (let i = 0; i < notes.length; i += 3) if (notes[i] === 'font' && /Rotulo|Texto|Barlow|Display/.test(notes[i + 2])) return;
  const out = [], names = [], codes = new Map(), things = [], put = new Map();
  const code = name => { let k = codes.get(name); if (k === undefined) { codes.set(name, k = names.length); names.push(name) } return k };
  const thing = v => {
    if (typeof v !== 'object' || v === null) return v;
    if (put.has(v)) return put.get(v);
    let o;
    if (v.log) {
      // One used before will be used again: the painter keeps it.
      if (v.id) o = { kind: 'path', id: v.id }; else if (v.seen) o = { kind: 'path', id: v.id = ++pathIds, log: v.log }; else { v.seen = true; o = { kind: 'path', log: v.log } }
    } else if (v.recipe?.kind === 'gradient') o = v.recipe;
    else if (v.recipe) {
      const { image, repeat, by } = v.recipe;
      let id = images.get(image), sheet;
      if (!id) {
        const g = image.getContext?.('2d');
        if (!g) return undefined;
        images.set(image, id = ++imageIds); sheet = g.getImageData(0, 0, image.width, image.height)
      }
      o = { kind: 'pattern', id, image: sheet, repeat, by }
    } else if (v.sheet || images.has(v)) {
      let id = images.get(v), image;
      if (!id) { images.set(v, id = ++imageIds); image = v.sheet; v.sheet = null }
      o = { kind: 'sheet', id, image }
    } else if (Array.isArray(v) && v.every(k => typeof k === 'number')) return v;
    else return undefined;
    things.push(o);
    put.set(v, -1e9 - things.length);
    return -1e9 - things.length
  };
  for (let i = 0; i < notes.length; i += 3) {
    const a = notes[i + 1];
    if (!a) { const v = thing(notes[i + 2]); if (v === undefined) return; out.push(code(notes[i]), -1, v); continue }
    out.push(code(notes[i]), a.length);
    for (const w of a) { const v = thing(w); if (v === undefined && w !== undefined) return; out.push(v) }
  }
  const job = { done: false, picture: null }, id = ++asked;
  waiting.set(id, picture => { job.done = true; job.picture = picture });
  painter.postMessage({ id, size, alpha, names, notes: out, things });
  notes.length = 0;
  return job
}
export { Inkwell, pour, send };
