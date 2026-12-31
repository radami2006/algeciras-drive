import { isFile, unpack } from '../core/terrain.js';
import * as THREE from 'three';
import { hub, register } from '../core/hub.js';
import { asphaltTexture } from '../roads/asphalt.js';
import { photoAssets } from '../data/surfaces.js';
import { wallAssets } from '../data/masonry.js';
import { plantAssets } from '../data/flora.js';
import { leafAssets } from '../data/leaves.js';
register({ get decodeSky() { return decodeSky }, set decodeSky(v) { decodeSky = v }, get decodePhoto() { return decodePhoto }, set decodePhoto(v) { decodePhoto = v }, get loadSurfaces() { return loadSurfaces }, set loadSurfaces(v) { loadSurfaces = v }, get surfaces() { return surfaces }, set surfaces(v) { surfaces = v } });

async function decodeSky({ data, w, rows }) {
  const rgba = new Uint8Array(await unpack(data));
  if (rgba.length !== w * rows * 4) throw Error('Incomplete sky');
  const map = new THREE.DataTexture(rgba, w, rows);
  map.wrapS = THREE.RepeatWrapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map
}
async function decodePhoto(data) {
  const image = new Image();
  if (isFile(data)) image.crossOrigin = 'anonymous'; // as its preload link asks
  image.src = isFile(data) ? data : 'data:image/' + (data.startsWith('UklG') ? 'webp' : 'jpeg') + ';base64,' + data;
  await image.decode();
  return image
}

async function loadSurfaces() {
  const sky = decodeSky(photoAssets[1]);
  const asphalt = asphaltTexture();
  const [skyMap, pavers] = await Promise.all([sky, decodePhoto(photoAssets[0]).then(image => {
    const tex = new THREE.Texture(image);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex
  })]);
  const [masonry, plants, leaves] = await Promise.all([wallAssets,plantAssets,leafAssets].map(
    list => Promise.all(list.map(decodePhoto))));
  const grass = new THREE.Texture(plants.pop());
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
  grass.needsUpdate = true;
  plantAssets.length = leafAssets.length = 0;
  wallAssets.length = photoAssets.length = 0;
  return {
    plants, grass, masonry, leaves,
    skyMap,
    asphalt,
    pavers
  }
}
let surfaces;

export { decodeSky, decodePhoto, loadSurfaces, surfaces };
