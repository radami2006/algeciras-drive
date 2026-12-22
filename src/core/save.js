// Everything the game remembers lives in two cookies, one for the options and
// one for the current run. A cookie holds about 4 KB, so only short values go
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
function setOption(key, value) {
  options[key] = value;
  writeRaw('levante_ajustes', JSON.stringify(options))
}
const readRun = () => read('levante_partida');
const writeRun = run => writeRaw('levante_partida', JSON.stringify(run));
const clearRun = () => writeRaw('levante_partida', '');

// The run in hand: everything that saves part of it writes to this object.
const run = readRun();
export { run, getOption, setOption, readRun, writeRun, clearRun };
