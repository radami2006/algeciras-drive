// Prints every spoken line of the game as JSON: {id, who, text, key}.
// The street's are named calle-<who>-<situation>-<n>.
import { missions } from '../src/story/missions.js';
import { lineKey } from '../src/story/key.js';
import { hint } from '../src/story/missions.js';
import { street } from '../src/story/street.js';

const seen = new Map(), slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const add = (part, n, [who, text]) => {
  const key = lineKey(who, text);
  if (seen.has(key)) return n;
  seen.set(key, {id: `${part}-${String(n + 1).padStart(2, '0')}-${slug(who)}`, part, who, text, key});
  return n + 1
};
const isLine = o => Array.isArray(o) && o.length === 2 && o.every(x => typeof x === 'string') && /^\p{Lu}\p{Ll}/u.test(o[0]);
add('P00', 0, hint);
for (const m of missions) {
  let n = 0;
  const walk = o => {
    if (isLine(o)) n = add(m.id, n, o);
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!['path', 'requires', 'unlocks', 'sets', 'cars', 'law'].includes(k)) walk(v)
  };
  walk([m.hail, m.intro, m.steps, m.outro, m.ends])
}
for (const [who, book] of Object.entries(street)) for (const [when, list] of Object.entries(book)) Object.values(list).forEach((text, i) => {
  const key = lineKey(who, text);
  seen.set(key, {id: `calle-${slug(who)}-${when}-${i + 1}`, part: 'calle', who, text, key})
});
console.log(JSON.stringify([...seen.values()]));
