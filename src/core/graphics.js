import { hub, register } from './hub.js';
import { $, PI, floor, max, min } from './network.js';
import { getOption, setOption } from './save.js';
register({ get graphicsKey() { return graphicsKey }, get levels() { return levels }, get presets() { return presets }, get cores() { return cores }, get ram() { return ram }, get initialLevel() { return initialLevel }, set initialLevel(v) { initialLevel = v }, get quality() { return quality }, set quality(v) { quality = v }, get level() { return level }, set level(v) { level = v }, get low() { return low }, set low(v) { low = v }, get lite() { return lite }, set lite(v) { lite = v }, get gl() { return gl }, set gl(v) { gl = v }, get ready3D() { return ready3D }, set ready3D(v) { ready3D = v }, get sampleTime() { return sampleTime }, set sampleTime(v) { sampleTime = v }, get sampleCount() { return sampleCount }, set sampleCount(v) { sampleCount = v }, get slowFrames() { return slowFrames }, set slowFrames(v) { slowFrames = v }, get headroom() { return headroom }, set headroom(v) { headroom = v }, get cooldown() { return cooldown }, set cooldown(v) { cooldown = v }, get openGraphics() { return openGraphics }, set openGraphics(v) { openGraphics = v }, get resetSamples() { return resetSamples }, set resetSamples(v) { resetSamples = v }, get sampleFrame() { return sampleFrame }, set sampleFrame(v) { sampleFrame = v }, get setLevel() { return setLevel }, set setLevel(v) { setLevel = v }, get resize() { return resize }, set resize(v) { resize = v }, get qualityButtons() { return qualityButtons }, get showQuality() { return showQuality }, set showQuality(v) { showQuality = v }, get graphics() { return graphics }, set graphics(v) { graphics = v }, get applyGraphics() { return applyGraphics }, set applyGraphics(v) { applyGraphics = v }, get releaseSceneCache() { return releaseSceneCache }, set releaseSceneCache(v) { releaseSceneCache = v } });

// Auto can trim resolution before changing the cost of the scene. Named
// presets stay at their chosen setting, even after a slow load or a resize.
// `samples` smooths the edges: it weighs a quarter of the picture where memory
// is shared, so only High pays for four (scene/post.js).
const graphicsKey = 'algeciras-drive.graphics';
const levels = [
  {name:'Lite', width:480, samples:0}, {name:'Lite', width:640, samples:2},
  {name:'Low', width:800, samples:2}, {name:'Low', width:960, samples:2},
  {name:'High', width:1120, samples:4}, {name:'High', width:1366, samples:4}, {name:'High', width:1720, samples:4}
];
const presets = {lite:1, low:3, high:6};
const cores = navigator.hardwareConcurrency || 4, ram = navigator.deviceMemory || 8;
let initialLevel = cores <= 2 || ram <= 2 ? presets.lite :
  cores <= 4 || ram <= 4 || matchMedia('(pointer:coarse)').matches ? presets.low : presets.high;
let quality = 'auto';
try {
  const saved = getOption('graphics');
  if (Object.prototype.hasOwnProperty.call(presets,saved)) quality = saved
} catch {} // Private or sandboxed file URLs can disable storage.

let level = presets[quality] ?? initialLevel;
let low = level <= presets.low, lite = level <= presets.lite;
let gl = null, ready3D = false;
const failed = {}; // level -> [how often, not before]
let sampleTime = 0, sampleCount = 0, slowFrames = 0, headroom = 0, cooldown = 0;
// What Auto takes off the picture before any resolution: 1, half of the
// samples of High; 2, the contact shadows too.
let trim = 0, trimTries = 0;
// Cutout shaders turn coverage into samples. With none they cut instead.
const cutout = {value: 1};
// Milliseconds between frames when all goes well. Phones saving battery and some
// browsers give only thirty a second, however little there is to draw.
const FULL = 1000 / 60;
const pixels = () => gl.drawingBufferWidth * gl.drawingBufferHeight;
// Pictures a second at most, chosen in the menu; 0 is as many as the screen shows.
let limit = [30, 60].includes(+getOption('limit')) ? +getOption('limit') : 0;
const rate = () => limit ? max(FULL, 1000 / limit) : FULL;
let pace = rate(), fell = null, spread = 0, lastMs = 0;

// Where Auto starts with each graphics card. Only a first guess: measured
// frames move it from there. Browsers that hide the card keep the other one.
const CARDS = [
  [/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i, 0],
  [/mali-(4\d\d|t\d|g3\d|g5[0-2])|adreno[^\d]*[2-5]\d\d|powervr|videocore|tegra/i, 2],
  [/mali|immortalis|adreno|xclipse/i, 3],
  [/arc[^\d]*[ab]\d{3}/i, 6],
  [/intel.*\b(xe|arc)\b|intel\(r\) graphics/i, 4],
  [/intel/i, 3],
  [/radeon.*(rx|pro|vii)\b/i, 6],
  [/radeon.*\b(6[6-9]0m|7[4-9]0m|8[4-9]0m)/i, 5],
  [/radeon(\(tm\))? (graphics|vega|r[2-7]\b|hd)|\bapu\b/i, 4],
  [/geforce (mx|gt )|geforce (gtx )?[2-9]\d\dm?\b/i, 4]
];
// Auto remembers where it settled, for this card, instead of falling again.
let card = '', noted = '', steady = 0;
function remember() {
  const now = `${card}:${level}:${trim}`;
  if (now !== noted) setOption('auto', noted = now)
}
function startLevel(device) {
  let h = 5381;
  for (const c of device) h = Math.imul(h, 33) ^ c.charCodeAt(0);
  card = (h >>> 0).toString(36);
  const guess = CARDS.find(([name]) => name.test(device))?.[1] ?? initialLevel;
  initialLevel = min(initialLevel, guess);
  const [who, was, less] = String(getOption('auto') || '').split(':');
  if (who === card && levels[was]) {
    noted = `${who}:${was}:${less}`;
    initialLevel = +was;
    trim = min(2, +less || 0)
  }
}

function openGraphics() {
  if (gl) return true;
  const canvas = $('game');
  // The scene is drawn into a target of its own (scene/post.js): a depth
  // buffer on the canvas would be memory that nothing uses.
  const depth = new URLSearchParams(location.search).get('efectos') === '0';
  const wish = {alpha:false, depth, stencil:false, antialias:false};
  for (const more of [{powerPreference:'high-performance'}, {}]) {
    try { gl = canvas.getContext('webgl2', {...wish, ...more}) } catch {}
    if (gl) break
  }
  if (gl) {
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    startLevel(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
    // The land mask, atlases and static geometry read these flags during
    // module evaluation, before there is a renderer to resize.
    if (quality === 'auto') setFlags(initialLevel);
    else trim=0
  }
  return !!gl
}
function setFlags(next) {
  level = next;
  low = level <= presets.low;
  lite = level <= presets.lite
}

function resetSamples() {
  sampleTime = sampleCount = slowFrames = headroom = spread = 0
}

// The samples and effects of the picture for the level and trim of now.
function dress() {
  const post = hub.post;
  if (!post) return;
  post.samples = trim ? min(2,levels[level].samples) : levels[level].samples;
  post.lean = trim > 1;
  cutout.value = post.on && post.samples ? 1 : 0
}
// The size the picture gets at a level: on a small window several give the same.
function edgeAt(i) {
  const edge = max(1,innerWidth,innerHeight);
  return Math.round(edge * min(devicePixelRatio || 1, 1.35, levels[i].width / edge))
}
const same = (i, j) => levels[i].name === levels[j].name && edgeAt(i) === edgeAt(j) && levels[i].samples === levels[j].samples;

function sampleFrame(ms) {
  if (quality !== 'auto' || ms <= 0) return;
  if (cooldown > 0) {
    cooldown -= ms;
    return
  }
  // Count slow frames, so an isolated shader compile or tile change can't
  // turn the quality down. Require several good windows before going back up.
  sampleTime += min(100, ms);
  sampleCount++;
  if (ms > pace * 1.32) slowFrames++;
  spread += Math.abs(ms - lastMs);
  lastMs = ms;
  if (sampleTime < 1100 || sampleCount < 12) return;
  const avg = sampleTime / sampleCount, even = spread / sampleCount < 3;
  if (pace > rate() && avg < pace * .8) pace = rate(); // the limit has gone
  const overloaded = avg > pace * 1.38 && slowFrames > sampleCount * .28;
  const fast = avg < pace * 1.11 && slowFrames <= sampleCount * .06;
  headroom = fast ? headroom + 1 : 0;
  steady = overloaded ? 0 : steady + 1;
  sampleTime = sampleCount = slowFrames = spread = 0;
  if (steady === 18) remember();
  const now = performance.now();
  // Less than half of the pixels and not one frame more, all of them evenly
  // spaced: it is not the picture that sets the pace. Give it back.
  if (overloaded && even && fell && Math.abs(avg - fell.avg) < 1.5 &&
      pixels() < fell.pixels * .5) {
    pace = avg;
    const {level: was, trim: less} = fell;
    fell = null;
    delete failed[was];
    trim = less;
    setLevel(was);
    cooldown = 600;
    return
  }
  if (overloaded && (!fell || Math.abs(avg - fell.avg) >= 1.5)) fell = even ? {avg, level, pixels: pixels(), trim} : null;
  if (fast) fell = null;
  if (overloaded && !lite && trim < 2) {
    // The edges and the contact shadows go before any resolution does.
    trim = levels[level].samples > 2 ? trim + 1 : 2;
    dress();
    steady = 0;
    cooldown = 600
  } else if (overloaded && level > 0) {
    // A level that was too much is not tried again for a while, or the
    // picture would keep going back and forth. Those that would give this
    // same picture failed with it.
    let first = level, last = level;
    while (first > 0 && same(first - 1,level)) first--;
    while (last < levels.length - 1 && same(last + 1,level)) last++;
    for (let i = first; i <= last; i++) {
      const times = (failed[i]?.[0] || 0) + 1;
      failed[i] = [times, now + 45000 * times * times]
    }
    setLevel(max(0,min(first - 1,level - (avg > 44 ? 2 : 1))));
    cooldown = 1200
  } else if (headroom >= 7) {
    let next = level + 1;
    while (next < levels.length && same(next,level)) next++;
    if (trim && trimTries < 3) {
      trimTries++;
      trim = levels[level].samples > 2 ? trim - 1 : 0;
      dress();
      headroom = steady = 0;
      cooldown = 1200
    } else if (next < levels.length && !(failed[next]?.[1] > now)) {
      setLevel(next);
      cooldown = 1500
    }
  }
}

function setLevel(next) {
  const changed = levels[level].name !== levels[next].name;
  setFlags(next);
  steady = 0;
  resetSamples();
  dress();
  if (changed) {
    hub.lastChunk = null;
    hub.lastSunX = hub.probeX = Infinity
  }
  hub.scene.fog.density = lite ? .004 : low ? .00248 : .0016;
  resize()
}

const LIMITS = {0: 'sin límite', 60: '60 por segundo', 30: '30 por segundo'};
function showLimit() { $('limit').textContent = 'Imágenes: ' + LIMITS[limit] }
$('limit').onclick = () => {
  setOption('limit', limit = {0: 60, 60: 30, 30: 0}[limit]);
  pace = rate(); fell = null;
  resetSamples();
  showLimit()
};
showLimit();

function resize() {
  const w = max(1, innerWidth), h = max(1, innerHeight);
  // Limit the long edge in portrait as well as landscape. The HUD stays at
  // CSS resolution, independently of the size of the 3D drawing buffer.
  const cap = levels[level].width;
  const scale = min(devicePixelRatio || 1, 1.35, cap / max(w,h));
  const width = max(1,floor(w*scale)), height = max(1,floor(h*scale));
  if ($('game').width !== width || $('game').height !== height)
    hub.renderer.setSize(width,height,false);
  hub.camera.aspect = w/h;
  hub.camera.fov=min(95,2*Math.atan(Math.tan(63*PI/360)/min(1,w/h))*180/PI);
  hub.camera.updateProjectionMatrix();
  hub.invalidate()
}

const qualityButtons = document.querySelectorAll('[data-quality]');
const NAMES = {Lite: 'ligero', Low: 'medio', High: 'alto'};
function showQuality() {
  for (const button of qualityButtons) button.setAttribute('aria-pressed',String(button.dataset.quality===quality));
  $('qualityInfo').textContent = {
    auto: 'Se ajusta mientras juegas · ahora ' + NAMES[levels[level].name],
    lite: 'Menos distancia y sombras simples, para equipos lentos',
    low: 'Menos detalle, con luz de cine y sombras de contacto',
    high: 'Todo el detalle, relieve de cerca y reflejos en vivo'
  }[quality]
}

function graphics(choice) {
  quality=choice;
  setOption('graphics',choice);
  applyGraphics()
}

function applyGraphics() {
  cooldown=0;
  trimTries=0;
  if (quality!=='auto') trim=0;
  setLevel(presets[quality] ?? initialLevel);
  hub.updateControls();
  showQuality()
}
function releaseSceneCache() {
  hub.clearQueue();
  hub.activeCells.clear();
  hub.evictCells(true);
  hub.lastChunk=null;
  hub.lastSunX=hub.lastBayYaw=Infinity;
  hub.shadowTarget?.dispose();
  hub.bayTarget?.dispose();
  hub.shadowTarget=hub.bayTarget=null;
  hub.sunUniforms.sunDepth.value=hub.seaUniforms.mirror.value=null;
  hub.resetProbe();
  hub.reflectionTarget.dispose();
  hub.post?.dispose();
  hub.renderer.renderLists.dispose()
}
for (const button of qualityButtons) button.onclick=()=>graphics(button.dataset.quality);

export { limit, graphicsKey, levels, presets, cores, ram, initialLevel, quality, level, low, lite, gl, ready3D, sampleTime, sampleCount, slowFrames, headroom, cooldown, openGraphics, resetSamples, sampleFrame, setLevel, resize, qualityButtons, showQuality, graphics, applyGraphics, releaseSceneCache, cutout, dress };
