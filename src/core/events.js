import { hub } from './hub.js';

// Small event bus shared by the gameplay systems. A listener that throws
// must not stop the frame loop or the remaining listeners.
const listeners = new Map();

function on(name, fn) {
  if (!listeners.has(name)) listeners.set(name, new Set());
  listeners.get(name).add(fn);
  return () => listeners.get(name).delete(fn)
}

function emit(name, data) {
  for (const fn of listeners.get(name) || []) {
    try { fn(data) } catch (error) { console.error('event ' + name, error) }
  }
}

hub.on = on;
hub.emit = emit;

export { on, emit };
