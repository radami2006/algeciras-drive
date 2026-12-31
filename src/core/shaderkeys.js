import { Material } from 'three';

// three.js tells patched materials apart by the whole text of the patch, and
// joins it to the rest of the key again and again. A number per text will do.
const texts = new Map(), patches = new WeakMap();
Material.prototype.customProgramCacheKey = function () {
  const patch = this.onBeforeCompile;
  let id = patches.get(patch);
  if (id === undefined) {
    const text = patch.toString();
    if (!texts.has(text)) texts.set(text, 'p' + texts.size);
    patches.set(patch, id = texts.get(text))
  }
  return id
};
