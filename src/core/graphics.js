import { hub, register } from './hub.js';
import { $, PI, floor, max, min } from './network.js';
import { getOption, setOption } from './save.js';
register({ get graphicsKey() { return graphicsKey }, get levels() { return levels }, get presets() { return presets }, get cores() { return cores }, get ram() { return ram }, get initialLevel() { return initialLevel }, set initialLevel(v) { initialLevel = v }, get quality() { return quality }, set quality(v) { quality = v }, get level() { return level }, set level(v) { level = v }, get low() { return low }, set low(v) { low = v }, get lite() { return lite }, set lite(v) { lite = v }, get gl() { return gl }, set gl(v) { gl = v }, get ready3D() { return ready3D }, set ready3D(v) { ready3D = v }, get sampleTime() { return sampleTime }, set sampleTime(v) { sampleTime = v }, get sampleCount() { return sampleCount }, set sampleCount(v) { sampleCount = v }, get slowFrames() { return slowFrames }, set slowFrames(v) { slowFrames = v }, get headroom() { return headroom }, set headroom(v) { headroom = v }, get cooldown() { return cooldown }, set cooldown(v) { cooldown = v }, get openGraphics() { return openGraphics }, set openGraphics(v) { openGraphics = v }, get resetSamples() { return resetSamples }, set resetSamples(v) { resetSamples = v }, get sampleFrame() { return sampleFrame }, set sampleFrame(v) { sampleFrame = v }, get setLevel() { return setLevel }, set setLevel(v) { setLevel = v }, get resize() { return resize }, set resize(v) { resize = v }, get qualityButtons() { return qualityButtons }, get showQuality() { return showQuality }, set showQuality(v) { showQuality = v }, get graphics() { return graphics }, set graphics(v) { graphics = v }, get applyGraphics() { return applyGraphics }, set applyGraphics(v) { applyGraphics = v }, get releaseSceneCache() { return releaseSceneCache }, set releaseSceneCache(v) { releaseSceneCache = v } });

// Auto can trim resolution before changing the cost of the scene. Named
// presets stay at their chosen setting, even after a slow load or a resize.
const graphicsKey = 'algeciras-drive.graphics';
const levels = [
  {name:'Lite', width:480}, {name:'Lite', width:640},
  {name:'Low', width:800}, {name:'Low', width:960},
  {name:'High', width:1120}, {name:'High', width:1366}, {name:'High', width:1720}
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
let leanTries = 0;
let sampleTime = 0, sampleCount = 0, slowFrames = 0, headroom = 0, cooldown = 0;
// Milliseconds between frames when all goes well. Phones saving battery and some
// browsers give only thirty a second, however little there is to draw.
const FULL = 1000 / 60;
const pixels = () => gl.drawingBufferWidth * gl.drawingBufferHeight;
let pace = FULL, fell = null, spread = 0, lastMs = 0;

function openGraphics() {
  if (gl) return true;
  const canvas = $('game');
  try {
    gl = canvas.getContext('webgl2', {alpha:false, stencil:false, antialias:false, powerPreference:'high-performance'});
    if (!gl) gl = canvas.getContext('webgl2', {alpha:false, stencil:false, antialias:false});
  } catch {}
  if (gl) {
    // Software rasterizers can report all of a desktop's CPU cores even
    // when no GPU is available. Start small and let measured frames decide.
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const device=gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    if (/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(device)) {
      initialLevel=0;
      // The land mask, atlases and static geometry read these flags during
      // module evaluation, before there is a renderer to resize.
      if (quality === 'auto') {
        level=initialLevel;
        low=lite=true
      }
    }
  }
  return !!gl
}

function resetSamples() {
  sampleTime = sampleCount = slowFrames = headroom = spread = 0
}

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
  if (pace > FULL && avg < pace * .8) pace = FULL; // the limit has gone
  const overloaded = avg > pace * 1.38 && slowFrames > sampleCount * .28;
  const fast = avg < pace * 1.11 && slowFrames <= sampleCount * .06;
  headroom = fast ? headroom + 1 : 0;
  sampleTime = sampleCount = slowFrames = spread = 0;
  const post = hub.post, now = performance.now();
  // Less than half of the pixels and not one frame more, all of them evenly
  // spaced: it is not the picture that sets the pace. Give it back.
  if (overloaded && even && fell && Math.abs(avg - fell.avg) < 1.5 &&
      pixels() < fell.pixels * .5) {
    pace = avg;
    const {level: was, lean} = fell;
    fell = null;
    delete failed[was];
    if (post) post.lean = lean;
    setLevel(was);
    cooldown = 600;
    return
  }
  if (overloaded && (!fell || Math.abs(avg - fell.avg) >= 1.5)) fell = even ? {avg, level, pixels: pixels(), lean: !!post?.lean} : null;
  if (fast) fell = null;
  if (overloaded && post && !post.lean && !lite) {
    // The contact shadows go before any resolution does.
    post.lean = true;
    cooldown = 600
  } else if (overloaded && level > 0) {
    // A level that was too much is not tried again for a while, or the
    // picture would keep going back and forth.
    // On a small display several caps can give the same picture. Treat
    // these as one failed choice, including the backoff for promotion.
    const edge = max(1, innerWidth, innerHeight) * min(devicePixelRatio || 1, 1.35);
    let first = level;
    while (first > 0 && levels[first - 1].name === levels[level].name &&
           levels[first - 1].width >= edge) first--;
    for (let i = first; i <= level; i++) {
      const times = (failed[i]?.[0] || 0) + 1;
      failed[i] = [times, now + 45000 * times * times]
    }
    setLevel(max(0,min(first - 1,level - (avg > 44 ? 2 : 1))));
    cooldown = 1200
  } else if (headroom >= 7 && post?.lean && leanTries < 2) {
    leanTries++;
    post.lean = false;
    cooldown = 1200
  } else if (headroom >= 7 && level < levels.length - 1 && !(failed[level + 1]?.[1] > now)) {
    setLevel(level + 1);
    cooldown = 1500
  }
}

function setLevel(next) {
  const changed = levels[level].name !== levels[next].name;
  level = next;
  low = level <= presets.low;
  lite = level <= presets.lite;
  resetSamples();
  if (changed) {
    hub.lastChunk = null;
    hub.lastSunX = hub.probeX = Infinity
  }
  hub.scene.fog.density = lite ? .004 : low ? .00248 : .0016;
  resize()
}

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
  leanTries=0;
  if (hub.post) hub.post.lean=false;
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

export { graphicsKey, levels, presets, cores, ram, initialLevel, quality, level, low, lite, gl, ready3D, sampleTime, sampleCount, slowFrames, headroom, cooldown, openGraphics, resetSamples, sampleFrame, setLevel, resize, qualityButtons, showQuality, graphics, applyGraphics, releaseSceneCache };
