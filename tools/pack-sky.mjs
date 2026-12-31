import { deflateSync } from 'node:zlib';

// Radiance RGBE scanlines. The upper hemisphere is a CC0 photographic sky.
// Tone-map once at build time so even integrated GPUs can use a standard RGBA map.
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
  return { w, rows, data: deflateSync(rgba, { level: 9 }).toString('base64') }
}

// Keep the original CC0 sources in the generator. The player uses only
// the pavers and the upper sky, and generates its own asphalt.
export const packSky = {
  name: 'pack-sky',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/data/surfaces.js')) return;
    const match = code.match(/export const photoAssets\s*=\s*(\[[\s\S]*\]);/);
    if (!match) throw Error('Expected the photoAssets array from tools/textures.py');
    const [, pavers, sky] = JSON.parse(match[1]);
    return { code: 'export const photoAssets=' + JSON.stringify([pavers, decodeSky(sky)]) + ';', map: null }
  }
};
