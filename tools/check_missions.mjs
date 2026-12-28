// Looks over the missions without opening the game: names of steps that do not
// exist, characters with no look or voice, scenes that say lines there are not.
// With a number, only that act: node tools/check_missions.mjs 2
import { readFileSync, readdirSync } from 'node:fs';
import { missions, byId } from '../src/story/missions.js';
import { scenes } from '../src/story/scenes.js';
const text = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dir = f => readdirSync(new URL('../' + f, import.meta.url)).filter(n => n.endsWith('.js')).map(n => text(f + '/' + n)).join('\n');
const acts = dir('src/play/actos'), rooms = acts + dir('src/play/platos') + dir('src/districts/interiores');
const looks = text('src/play/staging.js') + acts, kinds = text('src/vehicle/kinds.js') + text('src/play/craft.js'), voices = text('tools/voices.py'), cinema = text('src/play/cinema.js');
const TYPES = [...(text('src/play/story.js') + cinema).matchAll(/case '(\w+)'/g), ...acts.matchAll(/addStep\('(\w+)'/g)].map(m => m[1]);
const POSES = [...cinema.slice(cinema.indexOf('POSES = {'), cinema.indexOf('const seated')).matchAll(/(\w+): \[(?:\[|REST)/g)].map(m => m[1]);
// And those an act adds for itself: Object.assign(POSES, {...}).
for (const own of acts.match(/Object\.assign\(POSES, \{[\s\S]*?\n\}\)/g) || []) POSES.push(...[...own.matchAll(/(\w+): \[\[/g)].map(m => m[1]));
const THINGS = (o => k => new RegExp(`\\b${k}: \\(\\) =>`).test(o))(cinema + acts), SETS = [...rooms.matchAll(/\bid: '(\w+)'/g)].map(m => m[1]);
let bad = 0; const say = (...a) => { bad++; console.log(...a) };
// Two acts with the same name for a person, a set or a step: the game would not start.
const twice = (what, names) => { for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i))) say(what, 'defined twice:', n) };
twice('look', [...looks.matchAll(/^ +['"]?(\p{Lu}[\p{L}\d ]*)['"]?: \{(?:colour: '#\w+', )?kind/gmu)].map(m => m[1]));
twice('thing', [...cinema.slice(cinema.indexOf('parts = {')).matchAll(/^ +['"]?(\w+)['"]?: \(\) => \[[^\]]/gmu), ...(acts.match(/addThings\(\{[\s\S]*?\n\}\)/g) || []).flatMap(own => [...own.matchAll(/^ +['"]?([\p{L}\d]+)['"]?: \(\) =>/gmu)])].map(m => m[1])); twice('step', [...acts.matchAll(/addStep\('(\w+)'/g)].map(m => m[1])); twice('set', [...rooms.matchAll(/addSet\(\{\s*id: '(\w+)'/g)].map(m => m[1]));
const only = +process.argv[2] || 0, list = missions.filter(m => !only || m.act === only);
const who = new Set(), isLine = o => Array.isArray(o) && o.length === 2 && o.every(x => typeof x === 'string') && /^\p{Lu}\p{Ll}/u.test(o[0]);
const seen = w => new RegExp(`(?:^|[\\s{,])['"]?${w}['"]?: \\{(?:colour: '#\\w+', )?kind`, 'm').test(looks);
for (const m of list) {
  const ids = m.steps.map(s => s.id).filter(Boolean), known = v => typeof v === 'number' ? v < m.steps.length : ids.includes(v);
  if (!/^H\d\d$/.test(m.id)) say(m.id, 'the id has to be H and two digits');
  if (new Set(ids).size !== ids.length) say(m.id, 'repeated id');
  if (!m.start?.place) say(m.id, 'start without place');
  for (const s of m.steps) { if (!TYPES.includes(s.type)) say(m.id, 'type', s.type); if (s.guard) for (const g of s.guard) if (!m.cast.some(c => c.who === g.who)) say(m.id, 'guard', g.who) }
  for (const a of [...m.cast || [], ...m.props || [], ...m.gear || [], m.cans, m.buoy].filter(Boolean)) for (const k of ['from', 'to']) if (a[k] !== undefined && !known(a[k])) say(m.id, k, a[k]);
  for (const a of m.cast || []) if (!seen(a.who)) say(m.id, 'no look', a.who);
  const walk = (o, k) => { if (isLine(o)) who.add(o[0]); else if (o && typeof o === 'object') { if (o.kind && typeof o.kind === 'string' && k !== 'gear' && !kinds.includes(`'${o.kind}'`) && !kinds.includes(`  ${o.kind}: {`)) say(m.id, 'kind', o.kind); for (const [q, v] of Object.entries(o)) if (!['path', 'requires', 'unlocks', 'sets', 'law', 'gear', 'who'].includes(q)) walk(v, q) } };
  walk(m);
  const sc = scenes[m.id] || {}, own = [...m.steps, ...m.steps.flatMap(s => s.options || [])];
  for (const part of ['at', 'live', 'option']) for (const [k, v] of Object.entries(sc[part] || {})) {
    const s = own.find(s => s.id === k); if (!s) { say(m.id, part, k); continue }
    if (part !== 'live') scene(m.id + ' ' + k, v, s.say || [])
  }
  scene(m.id + ' open', sc.open, m.intro);
  const ends = m.ends || [{outro: m.outro}];
  for (const e of [...ends, {outro: m.outro}]) if (e.outro?.length && sc.close) scene(m.id + ' close', typeof sc.close === 'function' ? sc.close(e.sets?.[0], {}) : sc.close, e.outro)
}
function scene(name, sc, list, before = []) {
  if (!sc) return;
  if (sc.set && !SETS.includes(sc.set)) say(name, 'set', sc.set);
  const people = Object.keys(sc.people || {}), things = Object.keys(sc.things || {}), boats = Object.keys(sc.boats || {});
  for (const p of people) if (!seen(p)) say(name, 'no look', p);
  for (const t of Object.values(sc.things || {})) if (!THINGS(t.kind)) say(name, 'thing', t.kind);
  const pose = o => { if (!o || typeof o !== 'object') return; if (typeof o.pose === 'string' && !POSES.includes(o.pose)) say(name, 'pose', o.pose); for (const v of Object.values(o)) pose(v) }; pose(sc);
  const orders = (o, at) => { for (const [k, have] of [['set', people], ['do', people], ['things', things], ['boats', boats], ['cars', Object.keys(sc.cars || {})]]) for (const w of Object.keys(o[k] || {})) if (!have.includes(w)) say(name, at, k, 'nobody called', w) };
  sc.shots.forEach((s, i) => {
    orders(s, 'shot ' + i);
    for (const q of s.each ? Object.values(s.each).flat() : [s]) { for (const k of ['on', 'over']) if (q[k] && !people.includes(q[k])) say(name, 'shot', i, k, q[k]); if (!q.on && !q.cam && !q.look) say(name, 'shot', i, 'without on or cam') }
  });
  for (const [k, o] of Object.entries(sc.acts || {})) { if (+k >= list.length) say(name, 'acts', k, 'of', list.length); orders(o, 'acts ' + k) }
  // Every line once, and in order.
  const said = before.concat(sc.shots.flatMap(s => s.each ? list.map((l, i) => i).slice(s.first || 0, s.last) : (s.say || []).filter(Number.isInteger)));
  if (sc.then) return scene(name + '.then', sc.then, list, said);
  said.forEach((i, n) => { if (i >= list.length) say(name, 'line', i, 'of', list.length); if (n && i <= said[n - 1]) say(name, 'line', i, 'after', said[n - 1]) });
  list.forEach((l, i) => { if (!said.includes(i)) say(name, 'silent', i, l[1]) })
}
for (const w of who) if (!voices.includes(`'${w}':`)) say('no voice', w);
for (const m of missions) for (const r of m.requires) if (!byId[r]) say(m.id, 'requires', r);
const words = l => l.reduce((n, [, t]) => n + t.split(' ').length, 0);
for (const m of list) { const sc = scenes[m.id] || {}, n = (sc.open ? 1 : 0) + (sc.close ? 1 : 0) + Object.keys(sc.at || {}).length + Object.keys(sc.option || {}).length; console.log(`${m.id} ${m.title}: ${m.steps.length} steps, ${n} scenes, ${words([...m.intro, ...m.steps.flatMap(s => s.say || []), ...m.outro])} words`) }
console.log(bad ? bad + ' to mend' : 'missions: all good');
process.exitCode = bad ? 1 : 0;
