import { hub, register } from './hub.js';
import { load3D } from '../boot.js';
import { $, PI, floor, hypot, max, min } from './network.js';
import { getOption, setOption } from './save.js';
import { freeSpot } from './roam.js';
register({ get graphicsKey() { return graphicsKey }, get levels() { return levels }, get presets() { return presets }, get cores() { return cores }, get ram() { return ram }, get initialLevel() { return initialLevel }, set initialLevel(v) { initialLevel = v }, get quality() { return quality }, set quality(v) { quality = v }, get level() { return level }, set level(v) { level = v }, get low() { return low }, set low(v) { low = v }, get lite() { return lite }, set lite(v) { lite = v }, get flat() { return flat }, set flat(v) { flat = v }, get gl() { return gl }, set gl(v) { gl = v }, get ready3D() { return ready3D }, set ready3D(v) { ready3D = v }, get unavailable() { return unavailable }, set unavailable(v) { unavailable = v }, get loading3D() { return loading3D }, set loading3D(v) { loading3D = v }, get sampleTime() { return sampleTime }, set sampleTime(v) { sampleTime = v }, get sampleCount() { return sampleCount }, set sampleCount(v) { sampleCount = v }, get slowFrames() { return slowFrames }, set slowFrames(v) { slowFrames = v }, get headroom() { return headroom }, set headroom(v) { headroom = v }, get cooldown() { return cooldown }, set cooldown(v) { cooldown = v }, get openGraphics() { return openGraphics }, set openGraphics(v) { openGraphics = v }, get resetSamples() { return resetSamples }, set resetSamples(v) { resetSamples = v }, get sampleFrame() { return sampleFrame }, set sampleFrame(v) { sampleFrame = v }, get setLevel() { return setLevel }, set setLevel(v) { setLevel = v }, get resize() { return resize }, set resize(v) { resize = v }, get qualityButtons() { return qualityButtons }, get showQuality() { return showQuality }, set showQuality(v) { showQuality = v }, get graphics() { return graphics }, set graphics(v) { graphics = v }, get applyGraphics() { return applyGraphics }, set applyGraphics(v) { applyGraphics = v }, get releaseSceneCache() { return releaseSceneCache }, set releaseSceneCache(v) { releaseSceneCache = v } });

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
  if (Object.prototype.hasOwnProperty.call(presets,saved) || saved === '2d') quality = saved
} catch {} // Private or sandboxed file URLs can disable storage.

let level = presets[quality] ?? initialLevel;
let low = level <= presets.low, lite = level <= presets.lite;
let flat = quality === '2d', gl = null, ready3D = false;
let unavailable=false, loading3D=false;
const failed = {}; // level -> [how often, not before]
let leanTries = 0;
let sampleTime = 0, sampleCount = 0, slowFrames = 0, headroom = 0, cooldown = 0;

function openGraphics() {
  if (unavailable) return false;
  if (gl) return true;
  const canvas = $('game');
  try {
    gl = canvas.getContext('webgl2', {alpha:false, stencil:false, antialias:false, powerPreference:'high-performance'});
    if (!gl) gl = canvas.getContext('webgl2', {alpha:false, stencil:false});
  } catch {}
  unavailable=!gl;
  if (gl) {
    // Software rasterizers can report all of a desktop's CPU cores even
    // when no GPU is available. Start small and let measured frames decide.
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    const device=gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    if (/swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i.test(device))
      initialLevel=0
  }
  return !!gl
}

function resetSamples() {
  sampleTime = sampleCount = slowFrames = headroom = 0
}

function sampleFrame(ms) {
  if (quality !== 'auto' || flat || ms <= 0) return;
  if (cooldown > 0) {
    cooldown -= ms;
    return
  }
  // Count slow frames, so an isolated shader compile or tile change can't
  // turn the quality down. Require several good windows before going back up.
  sampleTime += min(100, ms);
  sampleCount++;
  if (ms > 22) slowFrames++;
  if (sampleTime < 1100 || sampleCount < 12) return;
  const avg = sampleTime / sampleCount;
  const overloaded = avg > 23 && slowFrames > sampleCount * .28;
  const fast = avg < 18.5 && slowFrames <= sampleCount * .06;
  headroom = fast ? headroom + 1 : 0;
  sampleTime = sampleCount = slowFrames = 0;
  const post = hub.post, now = performance.now();
  if (overloaded && post && !post.lean && !lite) {
    // The contact shadows go before any resolution does.
    post.lean = true;
    cooldown = 600
  } else if (overloaded && level > 0) {
    // A level that was too much is not tried again for a while, or the
    // picture would keep going back and forth.
    const times = (failed[level]?.[0] || 0) + 1;
    failed[level] = [times, now + 45000 * times * times];
    setLevel(max(0,level - (avg > 44 ? 2 : 1)));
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
  const cap = flat ? 1024 : levels[level].width;
  // Keep the entire rotated 2D viewport inside the cached neighbourhood,
  // including the margin in which the car can travel without repainting.
  const scale = min(devicePixelRatio || 1, 1.35, cap / max(w,h),flat ? 620/hypot(w*.5,h*.56) : Infinity);
  const width = max(1,floor(w*scale)), height = max(1,floor(h*scale));
  if (flat) {
    $('flat').width = width;
    $('flat').height = height
  } else {
    if ($('game').width !== width || $('game').height !== height)
      hub.renderer.setSize(width,height,false);
    hub.camera.aspect = w/h;
    hub.camera.fov=min(95,2*Math.atan(Math.tan(63*PI/360)/min(1,w/h))*180/PI);
    hub.camera.updateProjectionMatrix()
  }
  hub.invalidate()
}

const qualityButtons = document.querySelectorAll('[data-quality]');
const NAMES = {Lite: 'ligero', Low: 'medio', High: 'alto'};
function showQuality() {
  const active = flat ? '2d' : quality;
  for (const button of qualityButtons) {
    button.setAttribute('aria-pressed',String(button.dataset.quality===active));
    button.disabled = loading3D || unavailable && button.dataset.quality!=='2d'
  }
  $('qualityInfo').textContent = {
    auto: 'Se ajusta mientras juegas · ahora ' + NAMES[levels[level].name],
    lite: 'Menos distancia y sombras simples, para equipos lentos',
    low: 'Menos detalle, con luz de cine y sombras de contacto',
    high: 'Todo el detalle, relieve de cerca y reflejos en vivo',
    '2d': unavailable ? '3D no disponible · Vista desde arriba' : 'Vista desde arriba, sin 3D'
  }[active]
}

async function graphics(choice) {
  if (choice==='2d' && hub.action?.locked) return hub.teleportNotice('Termina la acción antes de cambiar a 2D');
  if (loading3D) return;
  if (choice!=='2d' && !ready3D) {
    if (!openGraphics()) {
      showQuality();
      return
    }
    loading3D=true;
    for (const button of qualityButtons) button.disabled=true;
    $('qualityInfo').textContent='Cargando la ciudad en 3D…';
    try { await load3D() }
    catch {
      unavailable=true
    } finally {
      loading3D=false
    }
    if (unavailable) return showQuality();
    // Loading the detailed city adds parked cars and other obstacles.
    const spot=freeSpot(hub.x,hub.z,hub.angle,false,hub.carPassage);
    if (spot) { hub.x=spot.x; hub.z=spot.z; hub.carPassage=spot.track || null }
    if (hub.walker) {
      const step=freeSpot(hub.walker.x,hub.walker.z,hub.walker.yaw,true,hub.walker.track);
      if (step) Object.assign(hub.walker,step,{track:step.track || null})
    }
    hub.near=hub.roadName(hub.walker?.x ?? hub.x,hub.walker?.z ?? hub.z,hub.walker ? hub.walker.track : hub.carPassage)
  }
  quality=choice;
  flat=choice==='2d';
  setOption('graphics',choice);
  applyGraphics()
}

function applyGraphics() {
  cooldown=0;
  leanTries=0;
  if (hub.post) hub.post.lean=false;
  $('flat').hidden=!flat;
  $('game').hidden=flat;
  document.body.classList.toggle('topDown',flat);
  if (flat) {
    if (ready3D) releaseSceneCache();
    resize()
  } else {
    hub.flatTile=null;
    $('flat').width=$('flat').height=1;
    setLevel(presets[quality] ?? initialLevel)
  }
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

export { graphicsKey, levels, presets, cores, ram, initialLevel, quality, level, low, lite, flat, gl, ready3D, unavailable, loading3D, sampleTime, sampleCount, slowFrames, headroom, cooldown, openGraphics, resetSamples, sampleFrame, setLevel, resize, qualityButtons, showQuality, graphics, applyGraphics, releaseSceneCache };
