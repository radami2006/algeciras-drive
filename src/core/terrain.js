import { hub, register } from './hub.js';
register({ get gridWidth() { return gridWidth }, get gridDepth() { return gridDepth }, get elevations() { return elevations }, set elevations(v) { elevations = v }, get skylineBytes() { return skylineBytes }, set skylineBytes(v) { skylineBytes = v }, get orthophoto() { return orthophoto }, set orthophoto(v) { orthophoto = v }, get elevation() { return elevation }, set elevation(v) { elevation = v }, get slope() { return slope }, set slope(v) { slope = v }, get unpack() { return unpack }, set unpack(v) { unpack = v } });

// Six-metre nodes in the same east/south coordinate system as city.js.
const gridWidth = 3421,
  gridDepth = 3121;
let elevations, skylineBytes, orthophoto;
// Tangier has its own grid to the south (tools/tanger.py). Between the two
// there is only the open water of the Strait.
const southZ = 10800, southDepth = 2160, STRAIT = 10200;
let south = null, southHills = null;
const loadSouth = (near, far) => { south = near; southHills = far };
// The colour sheets hold both: the bay at six metres a pixel and, under it,
// Tangier at twelve.
const atlasWidth = gridWidth, atlasRows = gridDepth + southDepth / 2;
const atlasGLSL = `
  vec2 atlasUV(vec2 p){
    vec2 q=p.y>${STRAIT}. ? vec2((p.x+10563.)/12.,${gridDepth}.+clamp((p.y-${southZ - 3}.)/12.,.6,${southDepth / 2 - .6})) :
      vec2((p.x+10563.)/6.,min((p.y+9243.)/6.,${gridDepth - .6}));
    return q/vec2(${atlasWidth}.,${atlasRows}.);
  }`;

function elevation(x, z) {
  if (!elevations) return 1;
  let h = elevations, z0 = -9240, depth = gridDepth;
  if (z > STRAIT) {
    if (!south || z < southZ) return -1;
    h = south; z0 = southZ; depth = southDepth
  }
  const u = Math.max(0, Math.min(gridWidth - 1.001, (x + 10560) / 6));
  const v = Math.max(0, Math.min(depth - 1.001, (z - z0) / 6));
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = i + j * gridWidth;
  // Same diagonal as the indexed terrain mesh, including on cell boundaries.
  return (a + b <= 1 ? h[k] * (1 - a - b) + h[k + 1] * a + h[k + gridWidth] * b :
    h[k + 1] * (1 - b) + h[k + gridWidth] * (1 - a) + h[k + gridWidth + 1] * (a + b - 1)) * .05;
}

function slope(x, z, angle, r = 4) {
  const u = Math.sin(angle) * r,
    v = -Math.cos(angle) * r;
  return (elevation(x + u, z + v) - elevation(x - u, z - v)) / (2 * r)
}
// The nodes of a grid in metres. (Float64Array.from with a function takes a
// hundred times longer.)
function metres(grid) {
  const out = new Float64Array(grid.length);
  for (let i = 0; i < out.length; i++) out[i] = grid[i] * .05;
  return out
}
// A data file comes as its address on the site, and as base64 text in the
// portable page (tools/data-files.mjs).
const isFile = data => /^(https?|file|blob):/.test(data);
async function open(data) {
  if (isFile(data)) {
    const answer = await fetch(data);
    if (!answer.ok) throw Error('Missing ' + data);
    return answer.body
  }
  const raw = atob(data), bytes = new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  return new Blob([bytes]).stream()
}
async function unpack(data) {
  const stream = (await open(data)).pipeThrough(new DecompressionStream('deflate'));
  return new Response(stream).arrayBuffer()
}


export { STRAIT, south, southZ, southDepth, southHills, loadSouth, atlasWidth, atlasRows, atlasGLSL, gridWidth, gridDepth, elevations, skylineBytes, orthophoto, elevation, metres, slope, unpack, isFile };
