// Prints every spoken line of the game as JSON: {id, who, text, key}.
// The street's are named calle-<who>-<situation>-<n>.
//   --write      writes src/story/voices.js from the recordings there are, so that
//                the game knows which lines have one. Quick: nothing is synthesised.
//   --missing    counts the lines without a recording, by mission.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  if (!/\p{L}/u.test(text)) return; // a silence has nothing to record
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
// Missions still to be made are taken from the script, so that they can be recorded before.
for (const n of [1, 2, 3, 4]) {
  let part = null;
  for (const row of readFileSync(new URL(`../docs/historia/acto${n}.md`, import.meta.url), 'utf8').split(/\r?\n/)) {
    const head = row.match(/^## (\d+)\./), line = row.match(/^\*\*(\p{Lu}[^*:]+):\*\*\s*(.+?)\s*$/u);
    if (head) part = 'H' + head[1].padStart(2, '0');
    if (!line || !part || missions.some(m => m.id === part) || line[1].startsWith('Por qué')) continue;
    // A pause in the middle may cut the line in two in the game: that one waits.
    if (/\S\s*\*\([^)]*\)\*\s*\S/.test(line[2])) continue;
    const text = line[2].replace(/\s*\*\([^)]*\)\*\s*/g, ' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
    if (/\p{L}/u.test(text)) add(part, [line[1], text])
  }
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
  // The recorder keeps the numbers it started with: pinning some now would give the rest others.
  const lock = join(tmpdir(), 'levante-voices.pid');
  let busy = false;
  if (existsSync(lock)) try { process.kill(+readFileSync(lock, 'utf8'), 0); busy = true } catch {}
  if (busy) { console.error('tools/voices.py is recording: stop it first, or the numbers of the lines get crossed'); process.exit(1) }
  const own = all.filter(there);
  writeFileSync(new URL('../src/story/voices.js', import.meta.url), '// Written by tools/voices.py: line key -> file in public/voces.\nexport const voices = {\n' + own.map(l => `  '${l.key}': '${l.id}'`).join(',\n') + '\n};\n');
  console.log(own.length + ' of ' + all.length + ' lines have a recording')
} else if (process.argv.includes('--missing')) {
  const n = {}; for (const l of all) if (!there(l)) n[l.part] = (n[l.part] || 0) + 1;
  console.log(n)
} else console.log(JSON.stringify(all));
