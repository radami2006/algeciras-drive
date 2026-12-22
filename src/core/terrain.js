import { hub, register } from './hub.js';
register({ get gridWidth() { return gridWidth }, get gridDepth() { return gridDepth }, get elevations() { return elevations }, set elevations(v) { elevations = v }, get skylineBytes() { return skylineBytes }, set skylineBytes(v) { skylineBytes = v }, get orthophoto() { return orthophoto }, set orthophoto(v) { orthophoto = v }, get elevation() { return elevation }, set elevation(v) { elevation = v }, get slope() { return slope }, set slope(v) { slope = v }, get unpack() { return unpack }, set unpack(v) { unpack = v } });

// Six-metre nodes in the same east/south coordinate system as city.js.
const gridWidth = 3421,
  gridDepth = 3121;
let elevations, skylineBytes, orthophoto;

function elevation(x, z) {
  if (!elevations) return 1;
  const u = Math.max(0, Math.min(gridWidth - 1.001, (x + 10560) / 6));
  const v = Math.max(0, Math.min(gridDepth - 1.001, (z + 9240) / 6));
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = i + j * gridWidth;
  const h = elevations;
  // Same diagonal as the indexed terrain mesh, including on cell boundaries.
  return (a + b <= 1 ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + gridWidth] * b :
    h[k + 1] * (1 - b) + h[k + gridWidth] * (1 - a) + h[k + gridWidth + 1] * (a + b - 1)) * .05;
}

function slope(x, z, angle, r = 4) {
  const u = Math.sin(angle) * r,
    v = -Math.cos(angle) * r;
  return (elevation(x + u, z + v) - elevation(x - u, z - v)) / (2 * r)
}
async function unpack(encoded) {
  const raw = atob(encoded), bytes = new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer()
}


export { gridWidth, gridDepth, elevations, skylineBytes, orthophoto, elevation, slope, unpack };
