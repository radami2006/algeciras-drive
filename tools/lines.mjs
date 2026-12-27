// Prints every spoken line of the game as JSON: {id, who, text, key}.
// The street's are named calle-<who>-<situation>-<n>.
//   --write      writes src/story/voices.js from the recordings there are, so that
//                the game knows which lines have one. Quick: nothing is synthesised.
//   --missing    counts the lines without a recording, by mission.
import { existsSync, writeFileSync } from 'node:fs';
import { missions } from '../src/story/missions.js';
import { scenes } from '../src/story/scenes.js';
import { lineKey } from '../src/story/key.js';
import { street } from '../src/story/street.js';
import { radio } from '../src/story/radio.js';
import { voices } from '../src/story/voices.js';

// A line keeps the file it already has; a new one takes the next free number of
// its mission, so that writing one in between never moves the recordings.
const last = {};
for (const id of Object.values(voices)) { const [, part, n] = id.match(/^(H\d+)-(\d+)-/) || []; if (part) last[part] = Math.max(last[part] || 0, +n) }
const seen = new Map(), slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const add = (part, [who, text]) => {
  const key = lineKey(who, text);
  if (!seen.has(key)) seen.set(key, {id: voices[key] || `${part}-${String(last[part] = (last[part] || 0) + 1).padStart(2, '0')}-${slug(who)}`, part, who, text, key})
};
const isLine = o => Array.isArray(o) && o.length === 2 && o.every(x => typeof x === 'string') && /^\p{Lu}\p{Ll}/u.test(o[0]);
for (const m of missions) {
  const walk = o => {
    if (isLine(o)) add(m.id, o);
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!['path', 'requires', 'unlocks', 'sets', 'cars', 'law', 'who'].includes(k)) walk(v)
  };
  walk([m.hail, m.intro, m.steps, m.outro, m.ends, scenes[m.id]])
}
for (const [who, book] of Object.entries(street)) for (const [when, list] of Object.entries(book)) Object.values(list).forEach((text, i) => {
  const key = lineKey(who, text);
  seen.set(key, {id: `calle-${slug(who)}-${when}-${i + 1}`, part: 'calle', who, text, key})
});
for (const [who, list] of Object.entries(radio)) list.forEach((text, i) => {
  const key = lineKey(who, text);
  seen.set(key, {id: `radio-${slug(who)}-${i + 1}`, part: 'radio', who, text, key})
});
const all = [...seen.values()], there = l => existsSync(new URL(`../public/voces/${l.id}.mp3`, import.meta.url));
if (process.argv.includes('--write')) {
  const own = all.filter(there);
  writeFileSync(new URL('../src/story/voices.js', import.meta.url), '// Written by tools/voices.py: line key -> file in public/voces.\nexport const voices = {\n' + own.map(l => `  '${l.key}': '${l.id}'`).join(',\n') + '\n};\n');
  console.log(own.length + ' of ' + all.length + ' lines have a recording')
} else if (process.argv.includes('--missing')) {
  const n = {}; for (const l of all) if (!there(l)) n[l.part] = (n[l.part] || 0) + 1;
  console.log(n)
} else console.log(JSON.stringify(all));
