import { hub } from '../../core/hub.js';
import { T } from '../../scene/world.js';
import { Crowd, archetypes, cycleLength, dress, roomLight } from '../../scene/people.js';

// Common pieces of the walk-in interiors (play/rooms.js). A workshop gathers
// everything drawn with the same material into one mesh, so that a room costs
// one draw call per material however much furniture it holds.
//
//   const t = workshop(kit, {rumbo});   rumbo: city yaw one enters with
//   t.at(x, y, z, yaw, () => {...});    local frame; yaw 0 faces +z
//   t.box('madera', x, y, z, w, h, d, colour)   y: underside
//   t.done(); then t.tick(dt, pos) from the room
const { PI, sin, cos, min, max, abs, hypot, floor, sqrt } = Math;
const mix = (a, b, k) => a + (b - a) * k, clamp = x => max(0, min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
export const random = seed => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 };
let again;
// The notice of the game fades in under two seconds: a longer text is shown twice as long.
export const notice = text => { clearTimeout(again); hub.teleportNotice?.(text); if (text.length > 34) again = setTimeout(() => hub.teleportNotice?.(text), 1750) };

// ---- textures: drawn once, near white, tinted by the vertex colours ----
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t
}
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
function speckle(g, w, h, n, lo, hi, size = 2, a = .5) {
  const r = random(w * n + lo);
  for (let i = 0; i < n; i++) { g.fillStyle = grey(floor(mix(lo, hi, r())), a); g.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size) }
}
const plain = (g, v = 246) => { g.fillStyle = grey(v); g.fillRect(0, 0, 256, 256) };
function joints(g, nx, ny, colour, w = 1, S = 128) {
  g.fillStyle = colour;
  for (let i = 0; i < nx; i++) g.fillRect(i * S / nx, 0, w, S);
  for (let i = 0; i < ny; i++) g.fillRect(0, i * S / ny, S, w)
}
// name: [metres per repeat, painter, pixels]
const PAINT = {
  yeso: [3, g => { plain(g, 248); speckle(g, 128, 128, 200, 236, 255, 9, .18) }],
  hormigon: [3.2, g => { plain(g, 236); speckle(g, 128, 128, 700, 190, 255, 4, .28); for (let i = 0; i < 8; i++) { g.fillStyle = grey(i % 2 ? 206 : 250, .35); g.fillRect(0, i * 16, 128, 1.5) } }],
  marmol: [2.4, g => {
    plain(g, 246);
    const r = random(9);
    for (let i = 0; i < 16; i++) { g.strokeStyle = grey(170, .12 + .2 * r()); g.lineWidth = .6 + 2 * r(); g.beginPath(); let x = r() * 128, y = r() * 128; g.moveTo(x, y); for (let k = 0; k < 5; k++) g.lineTo(x += 12 + r() * 14, y += r() * 24 - 6); g.stroke() }
    joints(g, 2, 2, grey(150, .8))
  }],
  damero: [1.6, g => { plain(g, 250); g.fillStyle = '#8f857a'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); speckle(g, 128, 128, 160, 120, 255, 8, .1); joints(g, 2, 2, grey(120, .6)) }],
  terrazo: [1.6, g => { plain(g, 238); speckle(g, 128, 128, 900, 130, 255, 2, .5); joints(g, 2, 2, grey(130, .5)) }],
  barro: [1.2, g => { const r = random(5); for (let i = 0; i < 16; i++) { g.fillStyle = grey(212 + r() * 43 | 0); g.fillRect(i % 4 * 32, (i >> 2) * 32, 32, 32) } joints(g, 4, 4, grey(120, .8), 1.5) }],
  madera: [1.6, g => {
    const r = random(3);
    for (let i = 0; i < 8; i++) { g.fillStyle = grey(214 + r() * 40 | 0); g.fillRect(0, i * 16, 128, 16); for (let k = 0; k < 7; k++) { g.fillStyle = grey(150, .22); g.fillRect(0, i * 16 + r() * 16, 128, .8) } g.fillStyle = grey(90, .5); g.fillRect(0, i * 16, 128, 1) }
  }],
  ladrillo: [1, g => { plain(g, 176); const r = random(7); for (let y = 0; y < 12; y++) for (let x = -1; x < 4; x++) { g.fillStyle = grey(200 + r() * 55 | 0); g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 128 / 12 + 1, 30, 9) } }],
  piedra: [2.4, g => { plain(g, 176); const r = random(21); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { g.fillStyle = grey(222 + r() * 32 | 0); g.fillRect(x * 64 + (y % 2) * 32, y * 32, 63, 31) } speckle(g, 128, 128, 420, 170, 255, 4, .2);  }],
  azulejo: [1.2, g => { plain(g, 252); g.fillStyle = grey(225, .5); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i * 7 + j * 3) % 5 === 0) g.fillRect(i * 16, j * 16, 16, 16); joints(g, 8, 8, grey(178)) }],
  // Glazed tile of the south, in colour: star and lozenge.
  sevilla: [.8, g => {
    for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64]]) {
      g.save(); g.translate(x + 32, y + 32);
      g.fillStyle = '#f3efe2'; g.fillRect(-32, -32, 64, 64);
      g.fillStyle = '#1f4f8c'; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -30); g.lineTo(9, -9); g.lineTo(-9, -9); g.fill() }
      g.fillStyle = '#d99a2b'; g.rotate(PI / 4); g.fillRect(-9, -9, 18, 18);
      g.fillStyle = '#2f7d5b'; for (let k = 0; k < 4; k++) { g.rotate(PI / 2); g.beginPath(); g.arc(0, -34, 9, 0, 7); g.fill() }
      g.restore(); g.strokeStyle = '#8f8a7c'; g.strokeRect(x, y, 64, 64)
    }
  }],
  techo: [2.4, g => { plain(g, 246); speckle(g, 128, 128, 700, 200, 235, 1, .8); joints(g, 4, 4, grey(176), 1.6) }],
  tela: [1, g => { plain(g, 232); speckle(g, 128, 128, 2600, 175, 255, 1, .5) }],
  chapa: [1, g => { for (let i = 0; i < 128; i += 16) { const k = g.createLinearGradient(i, 0, i + 16, 0); k.addColorStop(0, grey(200)); k.addColorStop(.5, grey(255)); k.addColorStop(1, grey(170)); g.fillStyle = k; g.fillRect(i, 0, 16, 128) } }],
  // Leaded coloured glass; lit from behind.
  vidriera: [1, g => { const r = random(31), C = ['#d8412f', '#f0b52e', '#2f6fb8', '#3a9a63', '#f3ead0', '#8b4fa0']; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = C[r() * 6 | 0]; g.fillRect(i * 16, j * 16, 16, 16) } joints(g, 8, 8, '#22242a', 2) }]
};
const textures = {};
export function texture(name) {
  if (textures[name]) return textures[name];
  const t = textures[name] = canvas(128, 128, PAINT[name][1]);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t
}
const blob = () => textures.blob ||= canvas(64, 64, g => {
  const d = g.createImageData(64, 64);
  for (let i = 0; i < 4096; i++) { const f = v => smooth(0, .34, .5 - abs((v + .5) / 64 - .5)); d.data[i * 4 + 3] = 255 * f(i % 64) * f(i >> 6) }
  g.putImageData(d, 0, 0)
});

// ---- people: one small crowd for every room, lit by the room and not by the sun of the city ----
let crowd = null;
const { folk, side } = roomLight;
function people() {
  if (crowd) return crowd;
  crowd = new Crowd(new T.Scene(), new T.PerspectiveCamera(), 24);
  const m = crowd.material;
  Object.assign(m.uniforms, { folk, side });
  // Sitting: thighs level, shins upright.
  m.vertexShader = m.vertexShader.replace('legL=leg(fract(iGait.x+.5));', 'legL=leg(fract(iGait.x+.5));if(iGait.z>.3){legR=legL=vec3(1.5,-1.5,0.);}');
  m.fragmentShader = `uniform sampler2D map;uniform vec3 folk,side;varying vec3 vN,vWorld,vTint;varying vec2 vUv;
    void main(){vec4 t=texture2D(map,vUv);vec3 n=normalize(vN);
      gl_FragColor=vec4(t.rgb*mix(vec3(1.),vTint,t.a)*folk*(.62+.25*n.y+.38*max(0.,dot(n,side))),1.);
      #include <colorspace_fragment>
    }`;
  m.needsUpdate = true;
  return crowd
}
const KIND = Object.fromEntries(archetypes.map((a, i) => [a.name, i]));

// ---- the workshop ----
export function workshop(kit, { rumbo = 0, night = .55, sky = 0xbfdcf2, warm = 0xfff0d8, ambient = 2, ground = 0x9a8f80 } = {}) {
  const parts = {}, stack = [], colour = new T.Color(), v = new T.Vector3();
  let M = new T.Matrix4(), turn = 0;
  const part = m => parts[m] ||= { p: [], n: [], u: [], c: [] };
  const scaleOf = m => PAINT[m] ? PAINT[m][0] : 1;
  function vert(P, p, n, u, k) {
    v.set(p[0], p[1], p[2]).applyMatrix4(M); P.p.push(v.x, v.y, v.z);
    v.set(n[0], n[1], n[2]).transformDirection(M); P.n.push(v.x, v.y, v.z);
    P.u.push(u[0], u[1]); P.c.push(colour.r * k, colour.g * k, colour.b * k)
  }
  const t = { mix, smooth, spots: [], lights: [], folk: [], windows: [], animate: [], day: 1 };
  t.at = (x, y, z, yaw, draw) => {
    stack.push([M, turn]);
    M = M.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); turn += yaw;
    draw(); [M, turn] = stack.pop()
  };
  t.point = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(M);
  // Four corners, counterclockwise from the front. k: shade of each corner.
  t.quad = (m, a, b, c, d, col, uv, k = [1, 1, 1, 1]) => {
    const P = part(m); colour.set(col);
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], s = scaleOf(m);
    if (!uv) { const w = hypot(...e) / s, h = hypot(...f) / s; uv = [[0, 0], [w, 0], [w, h], [0, h]] }
    const q = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) vert(P, q[i], n, uv[i], k[i])
  };
  const FACES = [['z', 1], ['z', -1], ['x', 1], ['x', -1], ['y', 1], ['y', -1]];
  // foot: shade at the underside; skip: faces left out, such as '-y'.
  t.box = (m, x, y, z, w, h, d, col, { foot = .8, skip = y <= .001 ? '-y' : '' } = {}) => {
    const P = part(m), s = scaleOf(m), a = w / 2, c = d / 2; colour.set(col);
    for (const [ax, sg] of FACES) {
      if (skip.includes((sg > 0 ? '+' : '-') + ax)) continue;
      const q = ax === 'z' ? [[-a * sg, 0, c * sg], [a * sg, 0, c * sg], [a * sg, h, c * sg], [-a * sg, h, c * sg]]
        : ax === 'x' ? [[a * sg, 0, c * sg], [a * sg, 0, -c * sg], [a * sg, h, -c * sg], [a * sg, h, c * sg]]
        : sg > 0 ? [[-a, h, c], [a, h, c], [a, h, -c], [-a, h, -c]] : [[-a, 0, -c], [a, 0, -c], [a, 0, c], [-a, 0, c]];
      const n = [ax === 'x' ? sg : 0, ax === 'y' ? sg : 0, ax === 'z' ? sg : 0];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const p = [q[i][0] + x, q[i][1] + y, q[i][2] + z];
        const uv = ax === 'z' ? [p[0] / s, p[1] / s] : ax === 'x' ? [p[2] / s, p[1] / s] : [p[0] / s, p[2] / s];
        vert(P, p, n, uv, ax === 'y' ? sg > 0 ? 1 : .7 : q[i][1] ? 1 : foot)
      }
    }
  };
  // Blocks the way; the box around the turned rectangle.
  t.solid = (x, z, w, d, y = 0, h = 3) => { const p = t.point(x, y, z), c = abs(cos(turn)), s = abs(sin(turn)); kit.wall(p.x, p.z, c * w + s * d, s * w + c * d, p.y, h) };
  t.block = (m, x, y, z, w, h, d, col, o) => { t.box(m, x, y, z, w, h, d, col, o); t.solid(x, z, w, d, y, h) };
  // Smooth surface: f(u, v) gives a point; seen from the side where u x v points.
  t.sheet = (m, f, nu, nv, col, { flip = false, uv = null, shade = null } = {}) => {
    const P = part(m), s = scaleOf(m), g = [], N = []; colour.set(col);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, p = f(a, b), e = 1e-3;
      const a1 = f(min(1, a + e), b), a0 = f(max(0, a - e), b), b1 = f(a, min(1, b + e)), b0 = f(a, max(0, b - e));
      const x = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], y = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]];
      let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      if (hypot(...n) < 1e-12) n = N.at(-1) || [0, 1, 0]; else if (flip) n = n.map(q => -q);
      g.push(p); N.push(n)
    }
    const S = (i, j) => { const o = j * (nu + 1) + i, a = i / nu, b = j / nv, p = g[o]; vert(P, p, N[o], uv ? uv(a, b, p) : [p[0] / s, p[2] / s], shade ? shade(a, b) : 1) };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++)
      for (const [x, y] of flip ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) S(i + x, j + y)
  };
  // Turned shape: profile of [radius, height] from the bottom up.
  t.lathe = (m, x, y, z, profile, col, n = 12, k = null) => {
    const P = part(m), s = scaleOf(m); colour.set(col);
    for (let r = 0; r < profile.length - 1; r++) {
      const [r0, y0] = profile[r], [r1, y1] = profile[r + 1], l = hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l;
      for (let i = 0; i < n; i++) {
        const c = [i, i + 1].map(q => [cos(q * 2 * PI / n), sin(q * 2 * PI / n)]);
        const at = (q, R, Y, e) => vert(P, [x + c[q][0] * R, y + Y, z + c[q][1] * R], [c[q][0] * nr, ny, c[q][1] * nr], [(i + q) / n * 2 * PI * max(r0, r1) / s, Y / s], k ? k(e) : 1);
        const f0 = r / (profile.length - 1), f1 = (r + 1) / (profile.length - 1);
        if (r0 > 1e-4) { at(0, r0, y0, f0); at(1, r1, y1, f1); at(1, r0, y0, f0) }
        if (r1 > 1e-4) { at(0, r0, y0, f0); at(0, r1, y1, f1); at(1, r1, y1, f1) }
      }
    }
  };
  t.cyl = (m, x, y, z, r, h, col, n = 10, r1 = r) => t.lathe(m, x, y, z, [[r, 0], [r1, h], [0, h]], col, n);
  // Rod between two points.
  t.rod = (m, a, b, r, col, n = 5) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    const keep = M; M = M.clone().multiply(new T.Matrix4().compose(new T.Vector3(...a), q, new T.Vector3(1, 1, 1)));
    t.lathe(m, 0, 0, 0, [[r, 0], [r, l]], col, n); M = keep
  };
  // Upright panel facing +z, darker towards the floor and the ceiling.
  t.panel = (m, x0, x1, y0, y1, z, col, { low = .74, top = .86, edge = .6 } = {}) => {
    const s = scaleOf(m), h = y1 - y0, e = min(edge, h / 3), Y = [[y0, low], [y0 + e, 1], [y1 - e, 1], [y1, top]];
    for (let i = 0; i < 3; i++) { const [a, p] = Y[i], [b, q] = Y[i + 1]; t.quad(m, [x0, a, z], [x1, a, z], [x1, b, z], [x0, b, z], col, [[x0 / s, a / s], [x1 / s, a / s], [x1 / s, b / s], [x0 / s, b / s]], [p, p, q, q]) }
  };
  // Floor (up) or ceiling (down) over a rectangle.
  t.slab = (m, x0, x1, z0, z1, y, col, down = false) => {
    const s = scaleOf(m), q = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]; if (down) q.reverse();
    t.quad(m, ...q, col, q.map(p => [p[0] / s, p[2] / s]))
  };
  // Four walls round a rectangle, blocking the way; doors: gaps [side, from, to, height]
  // with side n (z0), s (z1), w (x0), e (x1).
  t.walls = (m, x0, x1, z0, z1, h, col, { y = 0, gaps = [], sides = 'nswe', plinth = 0 } = {}) => {
    const run = (side, ox, oz, yaw, l) => {
      if (!sides.includes(side)) return;
      const cuts = gaps.filter(g => g[0] === side).sort((a, b) => a[1] - b[1]);
      t.at(ox, y, oz, yaw, () => {
        let s = 0;
        const piece = (a, b, lo) => {
          if (b - a < .02) return;
          t.panel(m, a, b, lo, h, 0, col, lo ? { low: 1 } : {});
          if (!lo) { t.solid((a + b) / 2, -.15, b - a, .3, 0, h); if (plinth) t.box('liso', (a + b) / 2, 0, .02, b - a, .14, .04, plinth) }
        };
        for (const [, a, b, H] of cuts) { piece(s, a, 0); if (H < h) piece(a, b, H); s = b }
        piece(s, l, 0)
      })
    };
    run('n', x0, z0, 0, x1 - x0); run('s', x1, z1, PI, x1 - x0); run('w', x0, z1, PI / 2, z1 - z0); run('e', x1, z0, -PI / 2, z1 - z0)
  };
  // Wall in the plane z = 0 with one round arch, thickness d, both faces and soffit.
  t.arch = (m, x0, x1, spring, top, d, col, { base = 0, r = (x1 - x0) / 2, trim = 0, n = 12, wall = [x0, x1], ry = r } = {}) => {
    const cx = (x0 + x1) / 2, s = scaleOf(m), A = i => [cx - r * cos(i * PI / n), spring + ry * sin(i * PI / n)];
    const uv = q => q.map(p => [p[0] / s, p[1] / s]);
    for (const f of [1, -1]) {
      const z = f * d / 2, put = (...q) => { if (f < 0) q.reverse(); q = q.map(p => [p[0], p[1], z]); t.quad(m, ...q, col, uv(q)) };
      for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1); put(a, b, [b[0], top], [a[0], top]) }
      if (wall[0] < cx - r) put([wall[0], base], [cx - r, base], [cx - r, top], [wall[0], top]);
      if (wall[1] > cx + r) put([cx + r, base], [wall[1], base], [wall[1], top], [cx + r, top]);
      if (trim) for (let i = 0; i < n; i++) { const o = q => [cx - (r + .22) * cos(q * PI / n), spring + (ry + .22) * sin(q * PI / n)], e = z + f * .035, q = [A(i), A(i + 1), o(i + 1), o(i)].map(p => [p[0], p[1], e]); if (f < 0) q.reverse(); t.quad('liso', ...q, trim) }
    }
    t.sheet(m, (a, b) => [cx - r * cos(a * PI), spring + ry * sin(a * PI), (b - .5) * d], n, 1, trim || col, { uv: (a, b) => [a * PI * r / s, b * d / s], shade: () => .86 })
  };
  // Barrel vault along z between x0 and x1.
  t.barrel = (m, x0, x1, z0, z1, spring, rise, col, n = 14) => t.sheet(m, (a, b) => [mix(x0, x1, .5 - .5 * cos(a * PI)), spring + rise * sin(a * PI), mix(z0, z1, b)], n, max(1, (z1 - z0) / 4 | 0), col,
    { uv: (a, b) => [a * PI * (x1 - x0) / 2 / scaleOf(m), b * (z1 - z0) / scaleOf(m)], shade: a => mix(.78, 1, sin(a * PI)) });
  // Soft contact shadow on a floor.
  t.shade = (x, z, w, d, y = 0, k = .5) => { colour.set(0); const P = part('sombra'); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { vert(P, [x + (a - .5) * w, y + .012, z - (b - .5) * d], [0, 1, 0], [a, b], 1) } };

  // ---- signs ----
  const boards = []; let penX = 0, penY = 0, rowH = 0; const SHEET = 1024;
  // paint(g, w, h) or a text; px: size of the cell.
  t.sign = (x, y, z, w, h, what, { back = '#f4f1e8', ink = '#22313a', font = '700', px = 256, lit = true, lines } = {}) => {
    const W = min(px, SHEET - 4) | 0, H = max(12, W * h / w | 0);
    let cell = boards.find(b => b.key && typeof what === 'string' && b.key === what + back + ink + W + H);
    if (!cell) {
      if (penX + W + 2 > SHEET) { penX = 0; penY += rowH + 2; rowH = 0 }
      cell = { x: penX, y: penY, W, H, key: typeof what === 'string' ? what + back + ink + W + H : null, paint: typeof what === 'function' ? what : (g, W, H) => {
        g.fillStyle = back; g.fillRect(0, 0, W, H);
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
        const L = what.split('\n'), s = H / L.length;
        L.forEach((l, i) => { let k = s * (L.length > 1 ? .74 : .62); g.font = `${font} ${k}px Verdana, sans-serif`; const m = g.measureText(l).width; if (m > W * .92) g.font = `${font} ${k *= W * .92 / m}px Verdana, sans-serif`; g.fillText(l, W / 2, (i + .52) * s) })
      } };
      boards.push(cell); penX += W + 2; rowH = max(rowH, H)
    }
    const P = part(lit ? 'rotulo' : 'cartel'); colour.set(0xffffff);
    const u0 = (cell.x + .5) / SHEET, u1 = (cell.x + cell.W - .5) / SHEET, b1 = cell.y + .5, b0 = cell.y + cell.H - .5;
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) vert(P, [x + (a - .5) * w, y + (b - .5) * h, z], [0, 0, 1], [a ? u1 : u0, b ? b1 : b0], 1)
  };

  // ---- light by the hour ----
  // Window in the plane z = 0 facing +z: a bright pane, and the patch of sun it throws on the floor.
  t.window = (x, y, w, h, { frame = 0xe8e2d4, bars = [1, 1], pane = 'cielo', z = 0, tint = 0xffffff, deep = .12, sun = true } = {}) => {
    t.quad(pane, [x - w / 2, y, z + .01], [x + w / 2, y, z + .01], [x + w / 2, y + h, z + .01], [x - w / 2, y + h, z + .01], tint, [[0, 0], [w, 0], [w, h], [0, h]]);
    if (frame !== null) {
      for (const s of [-1, 1]) t.box('liso', x + s * (w / 2 + .03), y - .06, z + deep / 2, .08, h + .12, deep, frame);
      t.box('liso', x, y - .08, z + deep / 2 + .02, w + .16, .08, deep + .06, frame); t.box('liso', x, y + h, z + deep / 2, w + .14, .08, deep, frame);
      for (let i = 1; i <= bars[0]; i++) t.box('liso', x - w / 2 + w * i / (bars[0] + 1), y, z + .04, .045, h, .04, frame);
      for (let i = 1; i <= bars[1]; i++) t.box('liso', x, y + h * i / (bars[1] + 1) - .02, z + .04, w, .045, .04, frame)
    }
    if (sun) t.windows.push([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]].map(([a, b]) => t.point(a, b, z)).concat(t.point(x, y, z + 1).sub(t.point(x, y, z))))
  };
  // A point light, on more at night; at most three a room.
  t.lamp = (x, y, z, col, power, reach) => { const l = new T.PointLight(col, power, reach, 1.6); l.position.copy(t.point(x, y, z)); l.userData.power = power; kit.scene.add(l); t.lights.push(l) };
  // Someone: yaw as in the rooms (0 looks to -z). walk: points to stroll along.
  t.person = (kind, x, z, yaw, { y = 0, sit = 0, walk = null, speed = 1.05, top, bottom, armR, armL } = {}) => {
    const n = {}, p = t.point(x, y, z);
    dress(n, KIND[kind]);
    if (top !== undefined) n.look.top = top; if (bottom !== undefined) n.look.bottom = bottom;
    if (sit) { n.gait[2] = .87 - sit; n.armR = [.55, .05, .75, 0]; n.armL = [.55, .05, .75, 0] }
    if (armR) n.armR = armR; if (armL) n.armL = armL;
    Object.assign(n, { x: p.x, y: p.y, z: p.z, yaw: yaw - turn, phase: Math.random() * 9, walk, speed, leg: 0, wait: 0 });
    t.folk.push(n); if (!walk && !sit) { const c = turn; kit.wall(p.x, p.z, .3, .3, p.y, 1.7) }
    return n
  };
  let hemi, key, patches, limits = null, last = -1;
  const skyTint = { value: 1 }, painted = {};
  // The rectangle the patches of sun must stay in.
  t.sunlit = (x0, x1, z0, z1, y = 0) => { limits = [x0, x1, z0, z1, y] };

  const basic = o => new T.MeshBasicMaterial({ vertexColors: true, ...o });
  t.done = () => {
    kit.camera.layers.enable(3); kit.scene.background = new T.Color();
    hemi = new T.HemisphereLight(0xffffff, ground, ambient); key = new T.DirectionalLight(0xffffff, .9);
    key.position.set(.45, 1, .7); kit.scene.add(hemi, key);
    let sheet = null;
    if (boards.length) {
      const H = penY + rowH > 512 ? 1024 : penY + rowH > 256 ? 512 : 256;
      sheet = canvas(SHEET, H, g => { for (const b of boards) { g.save(); g.translate(b.x, b.y); g.beginPath(); g.rect(0, 0, b.W, b.H); g.clip(); b.paint(g, b.W, b.H); g.restore() } });
      for (const k of ['rotulo', 'cartel']) if (parts[k]) parts[k].u = parts[k].u.map((q, i) => i % 2 ? 1 - q / H : q);
    }
    for (const [name, P] of Object.entries(parts)) {
      if (!P.p.length) continue;
      const g = new T.BufferGeometry();
      for (const [k, a, s] of [['position', P.p, 3], ['normal', P.n, 3], ['uv', P.u, 2], ['color', P.c, 3]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), s));
      let m;
      if (name === 'luz') m = basic({});
      else if (name === 'fuera' || name === 'cielo') m = basic({});
      else if (name === 'vidriera') m = basic({ map: texture('vidriera') });
      else if (name === 'cristal') m = new T.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .2, shininess: 90, specular: 0x99aabb, depthWrite: false, side: T.DoubleSide });
      else if (name === 'sombra') m = new T.MeshBasicMaterial({ map: blob(), color: 0, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      else if (name === 'rotulo') m = basic({ map: sheet });
      else if (name === 'cartel') m = new T.MeshLambertMaterial({ map: sheet });
      else if (name === 'metal') m = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x8a8a84 });
      else m = new T.MeshLambertMaterial({ vertexColors: true, map: PAINT[name] ? texture(name) : null });
      if (name === 'fondo') m = basic({ map: canvas(512, 128, t.backdrop) });
      painted[name] = m;
      const mesh = new T.Mesh(g, m);
      mesh.name = 'interior-' + name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
      if (name === 'sombra') mesh.renderOrder = 1; if (name === 'cristal') mesh.renderOrder = 3;
      kit.scene.add(mesh); parts[name] = null
    }
    if (t.windows.length) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(t.windows.length * 18), 3).setUsage(T.DynamicDrawUsage));
      patches = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }));
      patches.frustumCulled = false; patches.renderOrder = 2; kit.scene.add(patches)
    }
    t.light(true)
  };
  const DAY = new T.Color(sky), DUSK = new T.Color(0xf0a878), NIGHT = new T.Color(0x0d1830), WARM = new T.Color(warm), c1 = new T.Color(), c2 = new T.Color();
  t.light = force => {
    const h = hub.clock?.hour ?? 12;
    if (!force && abs(h - last) < .03) return;
    last = h;
    const d = t.day = smooth(6.4, 8.6, h) * (1 - smooth(19.2, 21.4, h)), low = 1 - clamp(abs(d - .5) * 2);
    const grim = 1 - .35 * (hub.weather?.kind === 'lluvia' ? 1 : 0);
    c1.copy(NIGHT).lerp(DAY, d).lerp(DUSK, low * .5).multiplyScalar(grim);
    painted.cielo?.color.copy(c1).multiplyScalar(1.15);
    kit.scene.background.copy(c1);
    c2.copy(NIGHT).lerp(c2.clone().set(0xffffff), d).lerp(DUSK, low * .4).multiplyScalar(grim);
    for (const k of ['fuera', 'fondo']) painted[k]?.color.copy(c2);
    painted.vidriera?.color.copy(c1).multiplyScalar(1.2);
    hemi.color.copy(WARM).lerp(c2.set(0xffffff), d); hemi.intensity = ambient * mix(night, 1, d * grim);
    key.intensity = mix(.35, .95, d * grim); key.color.copy(WARM).lerp(c2.set(0xfff7ea), d);
    for (const l of t.lights) l.intensity = l.userData.power * mix(1, .4, d);
    folk.value.copy(hemi.color).multiplyScalar(mix(night + .1, 1, d) * .92);
    if (!patches) return;
    // The sun, turned into the frame of the room.
    const a = (h - 7) / 13 * PI, alt = max(.05, sin(a)) * 1.05, az = PI / 2 + a, east = sin(az) * cos(alt), south = -cos(az) * cos(alt), up = sin(alt);
    const x = east * cos(rumbo) + south * sin(rumbo), z = -east * sin(rumbo) + south * cos(rumbo);
    const A = patches.geometry.attributes.position, [x0, x1, z0, z1, fl] = limits || [-50, 50, -50, 50, 0]; let o = 0, shown = 0;
    for (const w of t.windows) {
      const n = w[4], on = d > .3 && h > 7 && h < 20 && n.x * x + n.z * z < -.08, q = w.slice(0, 4).map(p => { const l = (p.y - fl) / up; return [max(x0, min(x1, p.x - x * l)), fl + .02, max(z0, min(z1, p.z - z * l))] });
      const flat = on && abs((q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[2][0] - q[0][0]) * (q[1][2] - q[0][2])) > .02;
      const wind = flat && (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[2][0] - q[0][0]) * (q[1][2] - q[0][2]) > 0;
      for (const i of wind ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const p = flat ? q[i] : [0, -9, 0]; A.array[o++] = p[0]; A.array[o++] = p[1]; A.array[o++] = p[2] }
      if (flat) shown++
    }
    A.needsUpdate = true; patches.visible = shown > 0;
    patches.material.opacity = .34 * d * (hub.weather?.kind === 'lluvia' ? 0 : 1)
  };
  // A board painted again every few minutes of the game: paint(g, w, h, hour).
  t.board = (x, y, z, w, h, paint, px = 256, every = .25) => {
    const c = document.createElement('canvas'); c.width = px; c.height = px * h / w | 0;
    const g = c.getContext('2d'), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })); o.position.copy(t.point(x, y, z)); o.rotation.y = turn; kit.scene.add(o);
    let was = -9; const draw = () => { const q = hub.clock?.hour ?? 12; if (abs(q - was) < every) return; was = q; paint(g, c.width, c.height, q); map.needsUpdate = true };
    draw(); t.animate.push(draw)
  };
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), s3 = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  let time = 0;
  // Actors of a scene shown in here (play/cinema.js), drawn with the others.
  t.cast = null;
  t.enter = () => {
    if (!t.folk.length && !t.cast) return;
    const c = people();
    for (const b of c.batches) kit.scene.add(b);
    t.light(true)
  };
  t.tick = (dt, pos) => {
    time += dt; t.light(false);
    for (const f of t.animate) f(dt, time, pos);
    if (!t.folk.length && !t.cast) return false;
    const c = people(); c.begin();
    for (const n of t.cast?.() || []) c.put(n, m4.compose(v3.set(n.x, n.y, n.z), q4.setFromAxisAngle(up, n.h + PI), s3.set(n.tall * n.wide, n.tall, n.tall * n.wide)), false, false);
    for (const n of t.folk) {
      if (n.hidden) continue;
      let v = 0;
      if (n.walk) {
        if (n.wait > 0) n.wait -= dt;
        else {
          const g = n.walk[n.leg], dx = g[0] - n.x, dz = g[1] - n.z, l = hypot(dx, dz);
          // Give way to the player.
          if (hypot(pos.x - n.x - dx / (l || 1) * .5, pos.z - n.z - dz / (l || 1) * .5) < .7) v = 0;
          else if (l < .08) { n.leg = (n.leg + 1) % n.walk.length; n.wait = g[2] || 0 }
          else { v = n.speed; const k = min(1, v * dt / l); n.x += dx * k; n.z += dz * k; let e = Math.atan2(dx, -dz) - n.yaw; e = Math.atan2(sin(e), cos(e)); n.yaw += e * min(1, dt * 7) }
        }
        n.gait[0] = (n.gait[0] + v * dt / cycleLength(max(v, .5))) % 1; n.gait[1] = v
      }
      n.head[0] = .35 * sin(time * .33 + n.phase) * sin(time * .11 + n.phase * 2);
      m4.compose(v3.set(n.x, n.y, n.z), q4.setFromAxisAngle(up, -n.yaw), s3.set(n.tall * n.wide, n.tall, n.tall * n.wide));
      c.put(n, m4, false, false)
    }
    c.end();
    return true
  };
  const v3 = new T.Vector3();

  // ---- furniture ----
  // Everything stands with its front towards +z.
  t.bench = (x, z, l, { wood = 0x7a4a2a, pew = false, y = 0 } = {}) => t.at(x, y, z, 0, () => {
    t.shade(0, 0, l + .3, pew ? 1.1 : .8, 0);
    t.box('madera', 0, .42, 0, l, .05, .42, wood);
    if (pew) {
      t.box('madera', 0, .3, -.24, l, .62, .045, wood); t.box('madera', 0, .92, -.25, l, .05, .1, wood); t.box('madera', 0, .14, -.52, l, .05, .16, wood);
      for (const s of [-1, 1]) { t.box('madera', s * l / 2, 0, -.05, .06, .66, .52, wood); t.box('madera', s * l / 2, .6, -.18, .08, .36, .16, wood) }
    } else for (const s of [-1, 1]) t.box('madera', s * (l / 2 - .2), 0, 0, .08, .42, .36, wood);
    t.solid(0, -.04, l, .5, 0, .9)
  });
  // Row of waiting seats on a beam.
  t.seats = (x, z, n, { col = 0x2f5f7a, y = 0, yaw = 0, pitch = .58, back = true } = {}) => t.at(x, y, z, yaw, () => {
    const l = n * pitch; t.shade(0, 0, l + .3, .9);
    t.box('metal', 0, .3, -.02, l, .06, .06, 0x6d7478);
    for (const s of l > 3 ? [-1, 0, 1] : [-1, 1]) { t.box('metal', s * (l / 2 - .25), .03, 0, .05, .3, .05, 0x6d7478); t.box('metal', s * (l / 2 - .25), 0, 0, .06, .04, .5, 0x6d7478) }
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * pitch;
      t.box('liso', a, .4, .02, pitch - .07, .05, .44, col);
      if (back) t.quad('liso', [a - pitch / 2 + .035, .45, -.2], [a + pitch / 2 - .035, .45, -.2], [a + pitch / 2 - .035, .86, -.29], [a - pitch / 2 + .035, .86, -.29], col), t.quad('liso', [a + pitch / 2 - .035, .43, -.22], [a - pitch / 2 + .035, .43, -.22], [a - pitch / 2 + .035, .86, -.31], [a + pitch / 2 - .035, .86, -.31], col, null, [.7, .7, .8, .8])
    }
    t.solid(0, -.05, l, .5, 0, .9)
  });
  t.chair = (x, z, yaw, { col = 0x3a3f46, y = 0, wood = 0 } = {}) => t.at(x, y, z, yaw, () => {
    const m = wood ? 'madera' : 'liso', k = wood || 0x33383c;
    t.shade(0, 0, .7, .7); t.box('liso', 0, .42, 0, .46, .07, .44, col); t.box('liso', 0, .52, -.22, .44, .44, .06, col);
    for (const a of [-.19, .19]) for (const b of [-.18, .18]) t.box(m, a, 0, b, .04, .42 + (b < 0 ? .5 : 0), .04, k)
  });
  t.table = (x, z, w, d, { y = 0, h = .75, col = 0xa9794c, leg = 0x4a4f52, m = 'madera' } = {}) => {
    t.shade(x, z, w + .4, d + .4, y); t.box(m, x, y + h - .05, z, w, .05, d, col);
    for (const a of [-1, 1]) for (const b of [-1, 1]) t.box('liso', x + a * (w / 2 - .06), y, z + b * (d / 2 - .06), .05, h - .05, .05, leg);
    t.solid(x, z, w, d, y, h)
  };
  t.counter = (x, z, l, { y = 0, h = 1.05, d = .65, front = 0xb98a5a, top = 0xe9e5dc, m = 'madera', kick = 0x3c4144, band = 0 } = {}) => {
    t.shade(x, z, l + .4, d + .5, y);
    t.box('liso', x, y, z - .04, l, .1, d - .08, kick); t.box(m, x, y + .1, z, l, h - .14, d, front); t.box('liso', x, y + h - .04, z + .02, l + .08, .05, d + .12, top);
    if (band) t.box('liso', x, y + h * .62, z + d / 2 + .005, l, .08, .02, band);
    t.solid(x, z, l, d, y, h)
  };
  t.screen = (x, y, z, yaw = 0, on = 0x7fb7d6) => t.at(x, y, z, yaw, () => { t.box('liso', 0, .1, 0, .5, .32, .04, 0x23272a); t.box('luz', 0, .125, .021, .45, .27, .004, on); t.box('liso', 0, 0, -.02, .06, .12, .05, 0x23272a); t.box('liso', 0, 0, 0, .24, .015, .16, 0x23272a) });
  t.column = (x, z, r, h, col, { y = 0, base = col, n = 16, m = 'yeso' } = {}) => {
    t.shade(x, z, r * 4.2, r * 4.2, y);
    t.box('liso', x, y, z, r * 2.7, .16, r * 2.7, base);
    t.lathe('liso', x, y + .16, z, [[r * 1.28, 0], [r * 1.3, .1], [r * 1.12, .16], [r * 1.12, .22], [r, .28]], base, n);
    t.lathe(m, x, y + .4, z, [[r, 0], [r, h * .3], [r * .86, h - .86]], col, n);
    t.lathe('liso', x, y + h - .5, z, [[r * .86, 0], [r * .98, .03], [r * .98, .07], [r * .88, .1], [r * .88, .2], [r * 1.25, .32]], base, n);
    t.box('liso', x, y + h - .18, z, r * 2.7, .18, r * 2.7, base);
    t.solid(x, z, r * 2, r * 2, y, h)
  };
  t.plant = (x, z, { y = 0, h = 1.5, pot = 0xb5653f, leaf = 0x3f7a45 } = {}) => {
    const r = random(floor(x * 71 + z * 37 + 900)); t.shade(x, z, .9, .9, y);
    t.lathe('liso', x, y, z, [[.17, 0], [.25, .4], [.27, .4], [.27, .46], [.2, .44], [0, .42]], pot, 10);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, l = h * (.45 + .55 * r()), o = .16 + .36 * r(), w = .075, c = cos(a), s = sin(a), y0 = y + .42;
      const p = [[x, y0, z], [x + c * o * .45, y0 + l * .62, z + s * o * .45], [x + c * o, y0 + l * .8, z + s * o]];
      for (const f of [1, -1]) {
        const e = q => [-s * w * q * f, 0, c * w * q * f], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
        t.quad('liso', add(p[0], e(-.3)), add(p[0], e(.3)), add(p[1], e(1)), add(p[1], e(-1)), leaf, null, [.5, .5, 1, 1]);
        t.quad('liso', add(p[1], e(-1)), add(p[1], e(1)), add(p[2], e(.1)), add(p[2], e(-.1)), leaf, null, [1, 1, 1.25, 1.25])
      }
    }
    t.solid(x, z, .45, .45, y, 1)
  };
  t.bin = (x, z, col = 0x5c666a, y = 0) => { t.shade(x, z, .6, .6, y); t.lathe('liso', x, y, z, [[.17, 0], [.2, .62], [.16, .64], [.13, .5]], col, 10); t.solid(x, z, .34, .34, y, .6) };
  // Fire extinguisher with its plate, on a wall at z.
  t.extinguisher = (x, z) => { t.lathe('liso', x, .75, z + .12, [[.075, 0], [.08, .05], [.08, .38], [.03, .46], [.03, .52], [0, .53]], 0xc0281f, 8); t.sign(x, 1.65, z + .02, .24, .24, (g, w, h) => { g.fillStyle = '#c4231c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(w * .3, h * .3, w * .2, h * .5); g.fillRect(w * .26, h * .18, w * .4, h * .08) }, { px: 32, lit: false }) };
  // Flat luminaire under a ceiling, or a hanging globe.
  t.light4 = (x, y, z, w, d, col = 0xfff6e2) => { t.box('liso', x, y - .06, z, w + .08, .06, d + .08, 0xe2e2dd); t.box('luz', x, y - .075, z, w, .02, d, col) };
  t.globe = (x, y, z, top, r = .17, col = 0xffe9bd) => { t.rod('metal', [x, y + r, z], [x, top, z], .012, 0x6b5a3a, 4); t.lathe('luz', x, y, z, [[0, -r], [r * .7, -r * .7], [r, 0], [r * .7, r * .7], [.02, r]], col, 10); t.lathe('metal', x, y + r * .8, z, [[r * .5, 0], [r * .3, .06], [0, .07]], 0x8d7443, 8) };
  t.chandelier = (x, y, z, top, r = .8, arms = 8, gold = 0xb48a3c) => {
    t.rod('metal', [x, y, z], [x, top, z], .015, 0x5e4a26, 4);
    t.lathe('metal', x, y - .35, z, [[0, 0], [.1, .08], [.05, .2], [.13, .36], [.06, .5], [.04, .8]], gold, 10);
    for (let i = 0; i < arms; i++) {
      const a = i * 2 * PI / arms, p = q => [x + cos(a) * r * q, 0, z + sin(a) * r * q], A = p(.08), B = p(.55), C = p(1);
      A[1] = y; B[1] = y - .2; C[1] = y + .04;
      t.rod('metal', A, B, .014, gold, 4); t.rod('metal', B, C, .014, gold, 4);
      t.lathe('metal', C[0], C[1], C[2], [[0, -.02], [.055, .02], [.02, .03]], gold, 6); t.lathe('liso', C[0], C[1] + .02, C[2], [[.016, 0], [.016, .13]], 0xf4ecd6, 5);
      t.lathe('luz', C[0], C[1] + .15, C[2], [[0, 0], [.026, .035], [0, .1]], 0xffe2a0, 5)
    }
  };
  // Rail along a line of points [x, y, z], solid up to its hand rail.
  t.rail = (pts, { h = 1, col = 0x3b3f42, hand = 0x7a4a2a, glass = false, gap = .16, block = true } = {}) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), up = (p, e) => [p[0], p[1] + e, p[2]], at = k => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
      t.rod('madera', up(a, h), up(b, h), .035, hand, 6);
      if (glass) { t.quad('cristal', up(a, .08), up(b, .08), up(b, h - .05), up(a, h - .05), 0xa9d0d8); for (let k = 0; k <= Math.round(l / 1.5); k++) t.rod('metal', at(min(1, k * 1.5 / l)), up(at(min(1, k * 1.5 / l)), h), .02, col, 5) }
      else for (let k = 0, n = Math.round(l / gap); k <= n; k++) t.rod('metal', at(k / n), up(at(k / n), h), k % 8 ? .009 : .02, col, 4);
      if (block) { const w = abs(b[0] - a[0]), d = abs(b[2] - a[2]), n = max(1, Math.ceil(abs(b[1] - a[1]) / .3)); for (let k = 0; k < n; k++) { const p = at((k + .5) / n); t.solid(p[0], p[2], w / n + .06, d / n + .06, p[1], h) } }
    }
  };
  // Double door seen from inside, in the plane z = 0 facing +z.
  t.door = (w, h, { col = 0x5a3820, glass = false, frame = 0x4a2e1a, open = 0 } = {}) => {
    for (const s of [-1, 1]) t.at(s * w / 2, 0, .05, -s * open, () => {
      const x = -s * w / 4;
      if (glass) { t.quad(open ? 'cristal' : 'cielo', [x - w / 4 + .05, .1, 0], [x + w / 4 - .05, .1, 0], [x + w / 4 - .05, h - .08, 0], [x - w / 4 + .05, h - .08, 0], 0xdfeef5); for (const [a, b, c, d] of [[x - w / 4 + .03, 0, .06, h], [x + w / 4 - .03, 0, .06, h], [x, 0, w / 2, .12], [x, h - .1, w / 2, .1]]) t.box('metal', a, b, 0, c, d, .05, frame); t.box('metal', -s * (w / 2 - .12), .85, .06, .03, .5, .03, 0xd5d8d8) }
      else {
        t.box('madera', x, 0, 0, w / 2 - .01, h, .07, col);
        for (const [y, k] of [[.18, h * .3], [h * .3 + .32, h * .3], [h * .6 + .46, h * .4 - .62]]) t.box('madera', x, y, .035, w / 2 - .26, k, .05, col, { foot: .6 });
        t.lathe('metal', -s * (w / 2 - .14), 1.05, .09, [[0, -.05], [.045, 0], [0, .05]], 0xc49b48, 8)
      }
    });
    for (const s of [-1, 1]) t.box('madera', s * (w / 2 + .08), 0, .05, .16, h + .16, .16, frame);
    t.box('madera', 0, h, .05, w, .16, .16, frame)
  };
  // A clock that keeps the hour of the game; z faces out.
  t.clock = (x, y, z, r, { face = 0xf6f2e6, rim = 0x33383a } = {}) => {
    const N = 24;
    t.quad('liso', [x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z], rim);
    t.quad('liso', [x - r * .92, y - r * .92, z + .01], [x + r * .92, y - r * .92, z + .01], [x + r * .92, y + r * .92, z + .01], [x - r * .92, y + r * .92, z + .01], face);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, l = i % 3 ? .06 : .12; t.rod('liso', [x + sin(a) * r * .82, y + cos(a) * r * .82, z + .015], [x + sin(a) * r * (.82 - l), y + cos(a) * r * (.82 - l), z + .015], r * .02, rim, 4) }
    const hands = [[.45, .05], [.7, .032]].map(([l, w]) => { const g = new T.PlaneGeometry(r * w * 2, r * l); g.translate(0, r * l / 2 - r * .06, 0); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x1c1f21 })); const p = t.point(x, y, z + .03); m.position.copy(p); m.rotation.order = 'YXZ'; m.rotation.y = turn; kit.scene.add(m); return m });
    let was = -1; t.animate.push(() => { const h = hub.clock?.hour ?? 12; if (abs(h - was) < .008) return; was = h; hands[0].rotation.z = -(h % 12) / 12 * 2 * PI; hands[1].rotation.z = -(h % 1) * 2 * PI })
  };
  // Flight of steps rising towards -z, with solid sides; floors are the room's business.
  t.steps = (x, z, w, n, rise, run, { m = 'marmol', col = 0xe6ded0, y = 0, solid = false } = {}) => {
    for (let i = 0; i < n; i++) t.box(m, x, solid ? y : y + i * rise, z - (i + .5) * run, w, solid ? (i + 1) * rise : rise, run, col, { foot: .72, skip: '-z-y' })
  };
  return t
}
// Height on a straight ramp or flight along z, from z0 (y0) to z1 (y1).
export const ramp = (z, z0, z1, y0, y1) => mix(y0, y1, clamp((z - z0) / (z1 - z0)));
