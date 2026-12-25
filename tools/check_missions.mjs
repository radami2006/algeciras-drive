// Looks over the missions without opening the game: names of steps that do not
// exist, characters with no look or voice, scenes that say lines there are not.
import { readFileSync } from 'node:fs';
import { missions, byId } from '../src/story/missions.js';
import { scenes } from '../src/story/scenes.js';
const text = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const looks = text('src/play/staging.js'), kinds = text('src/vehicle/kinds.js'), voices = text('tools/voices.py'), staged = text('src/play/story.js') + text('src/play/cinema.js');
const TYPES = [...staged.matchAll(/case '(\w+)'/g)].map(m => m[1]);
let bad = 0; const say = (...a) => { bad++; console.log(...a) };
const who = new Set(), isLine = o => Array.isArray(o) && o.length === 2 && o.every(x => typeof x === 'string') && /^\p{Lu}\p{Ll}/u.test(o[0]);
for (const m of missions) {
  const ids = m.steps.map(s => s.id).filter(Boolean), known = v => typeof v === 'number' ? v < m.steps.length : ids.includes(v);
  if (new Set(ids).size !== ids.length) say(m.id, 'repeated id');
  for (const s of m.steps) { if (!TYPES.includes(s.type)) say(m.id, 'type', s.type); if (s.guard) for (const g of s.guard) if (!m.cast.some(c => c.who === g.who)) say(m.id, 'guard', g.who) }
  for (const a of [...m.cast || [], ...m.props || [], ...m.gear || [], m.cans, m.buoy].filter(Boolean)) for (const k of ['from', 'to']) if (a[k] !== undefined && !known(a[k])) say(m.id, k, a[k]);
  for (const a of m.cast || []) if (!new RegExp(`['\\s]${a.who}'?: \\{kind`).test(looks)) say(m.id, 'no look', a.who);
  const walk = (o, k) => { if (isLine(o)) who.add(o[0]); else if (o && typeof o === 'object') { if (o.kind && typeof o.kind === 'string' && k !== 'gear' && !kinds.includes(`'${o.kind}'`)) say(m.id, 'kind', o.kind); for (const [q, v] of Object.entries(o)) if (!['path', 'requires', 'unlocks', 'sets', 'law', 'gear', 'who'].includes(q)) walk(v, q) } };
  walk(m);
  const sc = scenes[m.id] || {}, own = [...m.steps, ...m.steps.flatMap(s => s.options || [])];
  for (const part of ['at', 'live', 'option']) for (const [k, v] of Object.entries(sc[part] || {})) {
    const s = own.find(s => s.id === k); if (!s) { say(m.id, part, k); continue }
    if (part !== 'live') lines(m.id + ' ' + k, v, s.say || [])
  }
  lines(m.id + ' open', sc.open, m.intro);
  const ends = m.ends || [{outro: m.outro}];
  for (const e of [...ends, {outro: m.outro}]) if (e.outro?.length && sc.close) lines(m.id + ' close', typeof sc.close === 'function' ? sc.close(e.sets?.[0], e.if ? {agujero: 1} : {}) : sc.close, e.outro)
}
function lines(name, sc, list) {
  if (!sc) return; const said = sc.shots.flatMap(s => s.say || []).filter(Number.isInteger), each = sc.shots.some(s => s.each);
  for (const i of said) if (i >= list.length) say(name, 'line', i, 'of', list.length);
  if (!each) list.forEach((l, i) => { if (!said.includes(i)) say(name, 'silent', i, l[1]) })
}
for (const w of who) if (!voices.includes(`'${w}':`)) say('no voice', w);
for (const m of missions) for (const r of m.requires) if (!byId[r]) say(m.id, 'requires', r);
console.log(bad ? bad + ' to mend' : 'missions: all good');
process.exitCode = bad ? 1 : 0;
