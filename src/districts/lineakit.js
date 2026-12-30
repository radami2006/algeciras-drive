import { group as plain } from '../scene/fixtures.js';

// The landmark shader shows its colours unconverted: lift a whole group of La
// Línea to match the streets, a little warmer because its shade is blue.
const group = (reach, draw) => {
  const lod = plain(reach, draw), tone = lod?.levels[0].object.geometry.attributes.tone;
  if (tone) for (let i = 0; i < tone.array.length; i++) if (i % 4 < 3) { const c = tone.array[i]; tone.array[i] = (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055) * [1.04, .98, .86][i % 4] }
  return lod
};
export { group };
