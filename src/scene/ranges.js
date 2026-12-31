import { hub } from '../core/hub.js';

// A mesh of which only some stretches are drawn, all in one call. three.js
// does this for its BatchedMesh; the same path serves a plain mesh whose
// vertices already lie in the world. The depth pass of the sun replaces the
// material and knows nothing of it: there `ranged(mesh, false)`.
function ranges(mesh, room) {
  mesh._matricesTexture = null;
  mesh._multiDrawStarts = new Int32Array(room);
  mesh._multiDrawCounts = new Int32Array(room);
  mesh._multiDrawCount = 0;
  mesh.isBatchedMesh = true;
  mesh.userData.step = mesh.geometry.index?.array.BYTES_PER_ELEMENT || 1
}
// Firefox has no call for several stretches: each is a call of its own there, and
// it costs less to draw the few triangles between two of them, which are out of
// the picture or too small to be seen in it.
let gap;
const near = () => gap ??= hub.renderer.extensions.has('WEBGL_multi_draw') ? 0 : 900;
// Starts are bytes into the index, or vertices where there is none. `whole` says
// that what lies between belongs to the mesh too, and may be drawn.
function stretch(mesh, start, count, whole = false) {
  const starts = mesh._multiDrawStarts, counts = mesh._multiDrawCounts, n = mesh._multiDrawCount, index = mesh.geometry.index;
  const size = index ? index.array?.BYTES_PER_ELEMENT || mesh.userData.step : 1;
  const last = n ? starts[n - 1] / size + counts[n - 1] : -1;
  if (n && (last === start || whole && start > last && start - last <= near())) counts[n - 1] = start + count - starts[n - 1] / size;
  else { starts[n] = start * size; counts[n] = count; mesh._multiDrawCount++ }
}
export { ranges, stretch };
