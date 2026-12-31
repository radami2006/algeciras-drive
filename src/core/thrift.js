import { hub } from './hub.js';
import { ram } from './graphics.js';

// Phones and computers with little memory. Everything painted or modelled is
// kept twice, once by the page and once by the graphics card, and there it is
// what decides whether the browser closes the game. Once the card has its
// copy the other goes, and the largest sheets are used at half the size. If the
// card then loses its own, the page is loaded again from the saved game.
const frugal = ram <= 4 || matchMedia('(pointer:coarse)').matches;
const drop = function () { this.array = null };

// Static geometry that nobody reads once it is drawn.
function light(geometry) {
  if (!frugal) return;
  for (const a of [...Object.values(geometry.attributes), geometry.index]) a?.onUpload(drop)
}

const LARGE = 1024 * 1024, met = new WeakSet();
// Whoever paints on it later would send an empty sheet: the old one stays.
const freeze = texture => {
  texture.image.width = texture.image.height = 0;
  Object.defineProperty(texture, 'needsUpdate', { set() {} });
  hub.spent = true
};
function halve(texture) {
  const from = texture.image, to = document.createElement('canvas');
  to.width = from.width >> 1; to.height = from.height >> 1;
  const c = to.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(from, 0, 0, to.width, to.height);
  texture.dispose();
  texture.image = to;
  texture.anisotropy = Math.min(2, texture.anisotropy);
  texture.needsUpdate = true;
  from.width = from.height = 0
}
// One sheet at a time, in the gaps between frames.
function* economy() {
  const { scene, renderer } = hub, sheets = [];
  const note = t => {
    if (!t?.isTexture || met.has(t)) return;
    met.add(t);
    const i = t.image;
    if (i?.getContext && i.width * i.height >= LARGE && t !== hub.orthophoto && t !== hub.cabinMap) sheets.push(t)
  };
  scene.traverse(o => {
    for (const m of [o.material].flat()) if (m) {
      note(m.map);
      for (const k in m.uniforms) note(m.uniforms[k].value)
    }
  });
  yield;
  for (const t of sheets) {
    // One painted more than once will be painted again.
    if (t.version > 1) continue;
    if (t.image.width >= 1536 && t.image.height >= 1024) { halve(t); yield }
    renderer.initTexture(t);
    freeze(t);
    yield
  }
}
let begun = false;
function save() {
  if (begun || !frugal) return;
  begun = true;
  const steps = economy(), idle = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 120);
  const step = () => { if (!steps.next().done) idle(step) };
  setTimeout(step, 3000)
}
// Nothing left here to draw it from.
const reload = () => {
  if (!hub.spent) return false;
  hub.saveRun?.();
  location.reload();
  return true
};

export { frugal, light, reload, save };
