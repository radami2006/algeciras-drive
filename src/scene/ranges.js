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
// Starts are bytes into the index, or vertices where there is none.
function stretch(mesh, start, count) {
  const starts = mesh._multiDrawStarts, counts = mesh._multiDrawCounts, n = mesh._multiDrawCount, index = mesh.geometry.index;
  const size = index ? index.array?.BYTES_PER_ELEMENT || mesh.userData.step : 1;
  if (n && starts[n - 1] + counts[n - 1] * size === start * size) counts[n - 1] += count;
  else { starts[n] = start * size; counts[n] = count; mesh._multiDrawCount++ }
}
export { ranges, stretch };
