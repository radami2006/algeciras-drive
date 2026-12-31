// Everything the game remembers lives in cookies: one for the options and one
// for each of the three runs that can be kept. A cookie holds about 4 KB, so only short values go
// in. Browsers refuse cookies on file:// pages (the portable build), and there
// the same text falls back to localStorage.
const YEAR = 31536000;
const path = location.pathname.replace(/[^/]*$/, '') || '/';
const OLD = {graphics: 'algeciras-drive.graphics', sound: 'sound'};

function readRaw(name) {
  try {
    const hit = document.cookie.split('; ').find(c => c.startsWith(name + '='));
    if (hit) return decodeURIComponent(hit.slice(name.length + 1))
  } catch { /* cookies blocked */ }
  try { return localStorage.getItem(name) } catch { return null }
}
function writeRaw(name, value) {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${value ? YEAR : 0}; Path=${path}; SameSite=Lax${secure}`;
    if (!value || document.cookie.includes(name + '=')) {
      try { localStorage.removeItem(name) } catch { /* storage disabled */ }
      return
    }
  } catch { /* cookies blocked */ }
  try { localStorage.setItem(name, value) } catch { /* nothing can be stored */ }
}
function read(name) {
  try {
    const data = JSON.parse(readRaw(name) || '{}');
    return data && typeof data === 'object' ? data : {}
  } catch { return {} }
}

const options = read('levante_ajustes');
function getOption(key) {
  if (key in options) return options[key];
  // Choices made before the cookies existed.
  try { return localStorage.getItem(OLD[key] || key) } catch { return null }
}
let writing = 0;
function keep() {
  if (!writing) return;
  clearTimeout(writing);
  writing = 0;
  writeRaw('levante_ajustes', JSON.stringify(options))
}
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', keep);
function setOption(key, value) {
  options[key] = value;
  // A slider sends dozens of values: only the one it stays at is written.
  clearTimeout(writing);
  writing = setTimeout(keep, 250)
}
const SLOTS = [1, 2, 3];
const nameOf = n => 'levante_partida' + (n > 1 ? '_' + n : '');
let slot = SLOTS.includes(options.slot) ? options.slot : 1;
const readRun = (n = slot) => read(nameOf(n));
const writeRun = (run, n = slot) => writeRaw(nameOf(n), JSON.stringify(run));
const clearRun = (n = slot) => writeRaw(nameOf(n), '');

// The run in hand: everything that saves part of it writes to this object.
const run = readRun();
// The title screen may change it once modules have read it: they ask to be told.
const readers = [];
const onRun = f => { readers.push(f) };
function useRun(n, fresh) {
  if (n === slot && !fresh && Object.keys(run).length) return;
  slot = n;
  setOption('slot', n);
  if (fresh) clearRun();
  for (const k in run) delete run[k];
  Object.assign(run, readRun());
  for (const f of readers) f()
}
export { SLOTS, run, onRun, useRun, getOption, setOption, readRun, writeRun, clearRun };
