import { hub, register } from './core/hub.js';
import { loadStage } from './loading.js';
import { atlasRows, atlasWidth, gridDepth, gridWidth, loadSouth, southDepth, unpack } from './core/terrain.js';
register({ get load3D() { return load3D }, set load3D(v) { load3D = v }, get boot() { return boot }, set boot(v) { boot = v } });
async function load3D() {
  loadStage(29,'Trazando la costa…');
  await import('./groups/assets3d.js');
  loadStage(40,'Pintando texturas…');
  const [horizonBytes, bay, tanger, materials] = await Promise.all([
    unpack(hub.bayData), hub.decodePhoto(hub.localPhoto), hub.decodePhoto(hub.southPhoto), hub.loadSurfaces()
  ]);
  // One sheet for both shores (atlasUV in core/terrain.js).
  const aerial = document.createElement('canvas');
  aerial.width = atlasWidth; aerial.height = atlasRows;
  const sheet = aerial.getContext('2d', {alpha: false});
  sheet.fillStyle = '#4a585c';
  sheet.fillRect(0, 0, atlasWidth, atlasRows);
  sheet.drawImage(bay, 0, 0, gridWidth, gridDepth);
  sheet.drawImage(tanger, 0, gridDepth, gridWidth >> 1, southDepth / 2);
  hub.skylineBytes = horizonBytes;
  hub.orthophoto = new hub.THREE.Texture(aerial);
  hub.orthophoto.flipY = false;
  hub.orthophoto.needsUpdate = true;
  hub.surfaces = materials;
  loadStage(52,'Levantando barrios…');
  await import('./groups/world3d.js');
  loadStage(68,'Colocando edificios…');
  await import('./groups/landmarks3d.js');
  hub.ready3D = true
}

async function boot() {
  // Let the first frame reach the compositor before parsing the road data.
  if (!document.hidden)
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
  await import('./groups/base.js');
  loadStage(17,'Midiendo el relieve…');
  if (typeof DecompressionStream==='undefined') {
    // Older browsers can still use the street network and footprint data.
    // Leave altitude readouts off rather than inventing a terrain profile.
    hub.unavailable=hub.flat=true;
    hub.$('grade').hidden=true
  } else {
    hub.flat = hub.flat || !hub.openGraphics();
    hub.elevations = new Int16Array(await unpack(hub.reliefData));
    if (hub.elevations.length !== gridWidth * gridDepth) throw Error('Incomplete elevation grid');
    // Rows are stored as differences.
    const restore = (h, width) => {
      for (let i = 0; i < h.length; i += width)
        for (let j = i + 1; j < i + width; j++) h[j] += h[j - 1];
      return h
    };
    restore(hub.elevations, gridWidth);
    const [near, far] = await Promise.all([unpack(hub.southRelief), unpack(hub.southHills)]);
    if (near.byteLength !== 2 * gridWidth * southDepth) throw Error('Incomplete southern grid');
    loadSouth(restore(new Int16Array(near), gridWidth), restore(new Int16Array(far), 326))
  }
  if (hub.elevations) {
    const shores = await import('./core/shores.js');
    shores.shapeShores();
    hub.shoreRoads = shores.mendShoreRoads(new Set(hub.transport.spans.flatMap(e => e[0])))
  }
  await import('./groups/roadworks.js');
  if (!hub.flat) {
      try { await load3D() }
      catch (error) {
        console.warn('Using the 2D city because 3D assets could not be loaded.',error);
        hub.unavailable=hub.flat=true
      }
  }
  loadStage(84,'Arrancando el coche…');
  await import('./groups/play.js')
}
boot().catch(error => {
  document.getElementById('stage').textContent =
    'No se ha podido cargar la ciudad. Usa un navegador actual y no separes los archivos del juego.';
  document.getElementById('percent').hidden=true;
  document.getElementById('tour').pause();
  console.error(error)
});

export { load3D, boot };
