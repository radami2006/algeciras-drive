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
// Some outlines of the cadastre are the strip of balconies over a street: those
// that reach within a car's half width of the axis of a street would close it.
const CLEAR = 1.2;
// One that is thin all along is nothing but balconies: off the whole roadway.
const THIN = 2.6, ROADWAY = 2.6;
function clearOf(p) {
  let area = 0, long = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { area += p[j] * p[i + 1] - p[i] * p[j + 1]; long += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]) / 2 }
  return Math.abs(area) / 2 / long < THIN && long > 9 ? ROADWAY : CLEAR
}
function onStreet(p, streets) {
  const clear = clearOf(p);
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  for (let i = 0; i < p.length; i += 2) { l = Math.min(l, p[i]); r = Math.max(r, p[i]); t = Math.min(t, p[i + 1]); b = Math.max(b, p[i + 1]) }
  // Points of the axes by squares of sixteen metres.
  for (let i = Math.floor((l - clear) / 16); i <= (r + clear) / 16; i++) for (let j = Math.floor((t - clear) / 16); j <= (b + clear) / 16; j++) if (streets.get(i * 10000 + j)?.some(([x, z]) => {
    if (x < l - clear || x > r + clear || z < t - clear || z > b + clear) return false;
    let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) inside = !inside;
      const u = p[i] - p[j], v = p[i + 1] - p[j + 1], k = Math.max(0, Math.min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / (u * u + v * v || 1)));
      if (Math.hypot(x - p[j] - k * u, z - p[j + 1] - k * v) < clear) return true
    }
    return inside
  })) return true;
  return false
}
function axes(roads) {
  const out = new Map();
  for (const [, , p] of roads) for (let i = 2; i < p.length; i += 2) {
    const [x, z, X, Z] = p.slice(i - 2, i + 2);
    if (Math.max(x, X) < BOX[0] || Math.min(x, X) > BOX[2] || Math.max(z, Z) < BOX[1] || Math.min(z, Z) > BOX[3]) continue;
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 2);
    for (let k = 0; k <= n; k++) {
      const p = [x + (X - x) * k / n, z + (Z - z) * k / n], id = Math.floor(p[0] / 16) * 10000 + Math.floor(p[1] / 16);
      if (!out.has(id)) out.set(id, []);
      out.get(id).push(p)
    }
  }
  return out
}
function linea(rows, roads) {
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
  const streets = axes(roads);
  for (const line of ADDED.split('\n')) {
    const [X, Z, kind, ...steps] = line.split(' '), p = [X / 10, Z / 10];
    let x = +X, z = +Z;
    for (let i = 0; i < steps.length; i += 2) p.push((x += zigzag(steps[i])) / 10, (z += zigzag(steps[i + 1])) / 10);
    if (onStreet(p, streets)) continue;
    setTone(p, kind[2]);
    rows.push([height(kind[0]), p, +kind[1]])
  }
}

export { linea };
