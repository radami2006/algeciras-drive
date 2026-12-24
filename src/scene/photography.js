import * as THREE from 'three';
import { hub, register } from '../core/hub.js';
import { asphaltTexture } from '../roads/asphalt.js';
import { photoAssets } from '../data/surfaces.js';
import { wallAssets } from '../data/masonry.js';
import { plantAssets } from '../data/flora.js';
import { leafAssets } from '../data/leaves.js';
register({ get decodeSky() { return decodeSky }, set decodeSky(v) { decodeSky = v }, get decodePhoto() { return decodePhoto }, set decodePhoto(v) { decodePhoto = v }, get loadSurfaces() { return loadSurfaces }, set loadSurfaces(v) { loadSurfaces = v }, get surfaces() { return surfaces }, set surfaces(v) { surfaces = v } });

// Radiance RGBE scanlines. The upper hemisphere is a CC0 photographic sky.
// Tone-map once on load so even integrated GPUs can use a standard RGBA map.
function decodeSky(encoded) {
  const data = atob(encoded),
    start = data.indexOf('-Y '),
    end = data.indexOf('\n', start);
  const [, H, , W] = data.slice(start, end).split(' '), w = +W, rows = +H / 2;
  const rgba = new Uint8Array(w * rows * 4);
  const line = new Uint8Array(w * 4);
  let p = end + 1,
    cursor = 0;
  const next = () => data.charCodeAt(p++);
  const lut = new Uint8Array(65536);
  for (let e = 0; e < 256; e++)
    for (let j = 0; j < 256; j++) {
      const v = j * 2 ** (e - 136) * 1.5;
      lut[e * 256 + j] = Math.round(255 * Math.pow(Math.min(1, v * (2.51 * v + .03) / (v * (2.43 * v +
        .59) + .14)), 1 / 2.2))
    }
  for (let y = 0; y < rows; y++) {
    if (next() !== 2 || next() !== 2 || next() * 256 + next() !== w) throw Error('Invalid sky scanline');
    for (let i = 0; i < 4 * w;) {
      const code = next();
      if (!code || p >= data.length) throw Error('Invalid sky data');
      if (code > 128) {
        line.fill(next(), i, i + code - 128);
        i += code - 128
      } else
        for (let j = 0; j < code; j++) line[i++] = next()
    }
    for (let i = 0; i < w; i++) {
      const e = line[3 * w + i] * 256;
      rgba[cursor++] = lut[e + line[i]];
      rgba[cursor++] = lut[e + line[w + i]];
      rgba[cursor++] = lut[e + line[2 * w + i]];
      rgba[cursor++] = 255
    }
  }
  const map = new THREE.DataTexture(rgba, w, rows);
  map.wrapS = THREE.RepeatWrapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map
}
async function decodePhoto(data) {
  const image = new Image();
  image.src = 'data:image/jpeg;base64,' + data;
  await image.decode();
  return image
}

async function loadSurfaces() {
  const skyMap = decodeSky(photoAssets[2]);
  const asphalt = asphaltTexture();
  const [pavers] = await Promise.all(photoAssets.slice(1, 2).map(async data => {
    const image = await decodePhoto(data);
    const tex = new THREE.Texture(image);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex
  }));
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
