import { ADDED, BOX, LEVELS, ROOFS } from './lalineadatos.js';
import { setTone } from './roofs.js';

// Reads the table of La Línea into the rows of bay.js: true storeys, roofs,
// outlines that are no building and the buildings that were missing.
const unroll = s => s.replace(/~(\d+)~/g, (_, n) => '.'.repeat(n));
const STOREY = [3.6, 6.7, 9.7, 12.8, 15.8, 18.9, 21.9, 25];
function height(c) {
  if (c >= 'a' && c <= 't') { const n = c.charCodeAt(0) - 96; return STOREY[n - 1] ?? Math.round((n * 3.05 + .6) * 10) / 10 }
  return 4 + (c <= '9' ? +c : c.charCodeAt(0) - 55) / 2
}
const zigzag = s => { const n = parseInt(s, 36); return n % 2 ? -(n + 1) / 2 : n / 2 };
function linea(rows) {
  const levels = unroll(LEVELS), roofs = unroll(ROOFS);
  let n = 0, k = 0;
  for (const row of rows) {
    const [x, z] = row[1];
    if (x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3]) {
      const c = levels[k], tone = roofs[k++];
      if (c === '-') continue;
      if (c && c !== '.') row[0] = height(c);
      if (tone) setTone(row[1], tone)
    }
    rows[n++] = row
  }
  rows.length = n;
  for (const line of ADDED.split('\n')) {
    const [X, Z, kind, ...steps] = line.split(' '), p = [X / 10, Z / 10];
    let x = +X, z = +Z;
    for (let i = 0; i < steps.length; i += 2) p.push((x += zigzag(steps[i])) / 10, (z += zigzag(steps[i + 1])) / 10);
    setTone(p, kind[2]);
    rows.push([height(kind[0]), p, +kind[1]])
  }
}

export { linea };
