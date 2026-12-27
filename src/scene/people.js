import * as THREE from 'three';
import { lightGLSL, sunUniforms } from './daylight.js';

// Original low-poly people for Levante. Everything here is generated: the
// meshes are lofts built below and the textures are painted on canvases.
// Figures stand on y=0, face local -Z and have their right side on +X.
const PI = Math.PI, {sin, cos, abs, min, max, floor, sqrt, acos, atan2} = Math;

// Joint heights shared by the player's skeleton and the crowd's shader.
const HIP = .87, KNEE = .47, ANKLE = .09, WAIST = 1.0, NECK = 1.47, SHOULDER = 1.395, ELBOW = 1.13, HIPX = .085, SHX = .166;
const BONE = {root: 0, pelvis: 1, chest: 2, head: 3, thighL: 4, shinL: 5, footL: 6, thighR: 7, shinR: 8, footR: 9,
  upperL: 10, foreL: 11, upperR: 12, foreR: 13, braid1: 14, braid2: 15};
// What tints a vertex: its own colour, or one of the instance's colours.
const FIXED = 0, SKIN = 1, TOP = 2, BOTTOM = 3, HAIR = 4, PHONE = 5, FACE = 6;

// ---- mesh builder ----
// Collects lofts and boxes with uv, two-bone weights and a tint slot. uv
// rectangles are [x, y, w, h] in texels of a 256 px atlas.
class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.rig = []; this.c = []; this.i = [] }
  vert(p, u, v, rig, c, s) {
    this.p.push(...p); this.n.push(0, 0, 0); this.uv.push(u / 256, v / 256); this.rig.push(...rig, s); this.c.push(c.r, c.g, c.b);
    return this.p.length / 3 - 1
  }
  // Rows run along y: [y, half width, half depth, z offset, bones, x offset, tilt].
  // bones: one bone, [a, b, weight of b], or a function of the point.
  loft(rows, o = {}) {
    const n = o.n || 8, [ux, uy, uw, uh] = o.uv || WHITE, slot = o.slot || 0, col = new THREE.Color(o.color ?? 0xffffff);
    const X = o.x || 0, Z = o.z || 0, up = rows[rows.length - 1][0] > rows[0][0], first = this.p.length / 3, from = this.i.length;
    const hi = max(...rows.map(r => r[0])), lo = min(...rows.map(r => r[0])), turn = o.turn || 0;
    const merge = [];
    let last = o.bone || 0;
    rows.forEach(([y, w, d, dz = 0, b, dx = 0, tilt = 0], ri) => {
      if (b === undefined) b = last; else last = b;
      for (let j = 0; j <= n; j++) {
        const a = (j + turn) * 2 * PI / n, q = [X + dx + sin(a) * w, y + tilt * -cos(a), Z + dz + cos(a) * d];
        o.shape?.(q, ri, j, n);
        const k = typeof b === 'function' ? b(q) : b, r = Array.isArray(k) ? k : [k, k, 0];
        const f = (hi - y) / (hi - lo || 1);
        let u = ux + 1 + j / n * (uw - 2), v = uy + 1 + f * (uh - 2);
        if (o.planar) {
          // Project the face from the front; the sides and back keep the skin at its edge.
          const [cx, half, top, h] = o.planar, front = q[2] < Z + .012;
          u = ux + uw * (front ? min(.98, max(.02, .5 - (q[0] - cx) / (2 * half))) : q[0] > cx ? .02 : .98);
          v = uy + uh * min(.985, max(.015, (top - q[1]) / h))
        }
        const at = this.vert(q, u, v, r, col, slot);
        merge.push(j === n ? at - n : at)
      }
    });
    const m = n + 1;
    for (let r = 0; r < rows.length - 1; r++) for (let j = 0; j < n; j++) {
      const a = first + r * m + j, b = a + 1, c = b + m, d = a + m;
      const tri = (x, y, z) => up ? this.i.push(x, y, z) : this.i.push(x, z, y);
      const flat0 = rows[r][1] < .004, flat1 = rows[r + 1][1] < .004;
      if (!flat0) tri(a, b, c);
      if (!flat1) tri(a, c, d)
    }
    this.smooth(from, first, merge);
    return this
  }
  // Area-weighted normals inside one part, welded along the seam.
  smooth(from, first, merge) {
    const p = this.p, n = this.n, w = i => merge[i - first] ?? i;
    for (let t = from; t < this.i.length; t += 3) {
      const [a, b, c] = [this.i[t], this.i[t + 1], this.i[t + 2]];
      const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2];
      const vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
      const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const i of [a, b, c]) for (let k = 0; k < 3; k++) n[w(i) * 3 + k] += N[k]
    }
    for (let i = first; i < p.length / 3; i++) {
      const s = w(i), l = Math.hypot(n[s * 3], n[s * 3 + 1], n[s * 3 + 2]) || 1;
      if (s === i) for (let k = 0; k < 3; k++) n[i * 3 + k] /= l;
      else for (let k = 0; k < 3; k++) n[i * 3 + k] = n[s * 3 + k]
    }
  }
  // Flat-shaded box centred on (x, y, z), optionally rotated by rx then rz.
  box(x, y, z, w, h, d, o = {}) {
    const col = new THREE.Color(o.color ?? 0xffffff), b = o.bone || 0, rig = Array.isArray(b) ? b : [b, b, 0], [ux, uy, uw, uh] = o.uv || WHITE;
    const R = (v) => {
      const [a, q, e] = v, cx = cos(o.rx || 0), sx = sin(o.rx || 0), cz = cos(o.rz || 0), sz = sin(o.rz || 0);
      const Y = q * cx - e * sx, Zz = q * sx + e * cx;
      return [a * cz - Y * sz, a * sz + Y * cz, Zz]
    };
    for (const [N, U, V] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) {
      if (o.skip?.includes(N.join())) continue;
      const nn = R(N), base = this.p.length / 3;
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const q = R([(N[0] + U[0] * s + V[0] * t) * w / 2, (N[1] + U[1] * s + V[1] * t) * h / 2, (N[2] + U[2] * s + V[2] * t) * d / 2]);
        const at = this.vert([q[0] + x, q[1] + y, q[2] + z], ux + 1 + (s + 1) / 2 * (uw - 2), uy + 1 + (1 - t) / 2 * (uh - 2), rig, col, o.slot || 0);
        this.n.splice(at * 3, 3, ...nn)
      }
      this.i.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    return this
  }
  get triangles() { return this.i.length / 3 }
  geometry(skinned) {
    const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('color', F(this.c, 3));
    if (skinned) {
      const idx = [], wt = [];
      for (let i = 0; i < this.rig.length; i += 4) { idx.push(this.rig[i], this.rig[i + 1], 0, 0); wt.push(1 - this.rig[i + 2], this.rig[i + 2], 0, 0) }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', F(wt, 4))
    } else g.setAttribute('rig', F(this.rig, 4));
    g.setIndex(this.i);
    return g
  }
}
const WHITE = [240, 240, 12, 12];

// ---- painting ----
let seed = 7;
const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
function canvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c.getContext('2d', {willReadFrequently: true})
}
function speckle(g, [x, y, w, h], amount, count) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = rnd() < .5 ? `rgba(0,0,0,${amount * rnd()})` : `rgba(255,255,255,${amount * rnd()})`;
    g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2)
  }
}
// A crease: a soft dark line with a lit edge under it.
function fold(g, x0, y0, x1, y1, bend, w = 2, k = .28) {
  for (const [dy, style, width] of [[0, `rgba(10,14,26,${k * .3})`, w * 3], [0, `rgba(10,14,26,${k * .42})`, w * 1.3], [w * 1.2, `rgba(255,250,235,${k * .4})`, w]]) {
    g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0 + dy);
    g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + bend + dy, x1, y1 + dy); g.stroke()
  }
}
function shadeV(g, [x, y, w, h], stops) {
  const s = g.createLinearGradient(0, y, 0, y + h);
  for (const [t, c] of stops) s.addColorStop(t, c);
  g.fillStyle = s; g.fillRect(x, y, w, h)
}
function clip(g, r, fn) { g.save(); g.beginPath(); g.rect(...r); g.clip(); fn(); g.restore() }
// Face seen from the front, in a square tile: eyes at .42 of the height.
function paintFace(g, r, o) {
  const [x, y, w, h] = r, X = t => x + t * w, Y = t => y + t * h, S = w / 64;
  clip(g, r, () => {
    g.fillStyle = o.skin; g.fillRect(...r);
    const soft = (cx, cy, rx, ry, c) => {
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      s.addColorStop(0, c); s.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
      g.save(); g.translate(X(cx), Y(cy)); g.scale(rx * w, ry * h); g.fillStyle = s; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore()
    };
    // Side planes, jaw and sockets darker; brow, nose and cheeks lighter.
    const side = g.createLinearGradient(x, 0, x + w, 0);
    for (const [t, a] of [[0, .3], [.24, .06], [.5, 0], [.76, .06], [1, .3]]) side.addColorStop(t, `rgba(70,25,15,${a})`);
    g.fillStyle = side; g.fillRect(...r);
    shadeV(g, r, [[0, 'rgba(60,20,10,.14)'], [.25, 'rgba(60,20,10,0)'], [.8, 'rgba(60,20,10,0)'], [1, 'rgba(60,20,10,.42)']]);
    for (const s of [-1, 1]) {
      soft(.5 + s * .19, .41, .15, .1, 'rgba(80,30,20,.4)');
      soft(.5 + s * .24, .6, .13, .1, `rgba(190,70,50,${o.blush ?? .2})`)
    }
    soft(.5, .5, .05, .17, 'rgba(255,235,210,.34)');
    soft(.5, .64, .11, .035, 'rgba(80,28,18,.5)');
    soft(.5, .85, .16, .035, 'rgba(80,28,18,.3)');
    if (o.beard) {
      g.fillStyle = o.beard;
      g.beginPath(); g.moveTo(X(.06), Y(.5)); g.quadraticCurveTo(X(.2), Y(.72), X(.36), Y(.67)); g.lineTo(X(.64), Y(.67));
      g.quadraticCurveTo(X(.8), Y(.72), X(.94), Y(.5)); g.lineTo(X(1), Y(1)); g.lineTo(X(0), Y(1)); g.fill()
    }
    for (const s of [-1, 1]) {
      const ex = X(.5 + s * .19), ey = Y(.42), ew = 6.2 * S, eh = (o.eye || 2.6) * S;
      g.fillStyle = '#efe6da'; g.beginPath(); g.ellipse(ex, ey, ew, eh, 0, 0, 7); g.fill();
      g.fillStyle = o.iris || '#3c2415'; g.beginPath(); g.arc(ex, ey - .2 * S, 2.7 * S, 0, 7); g.fill();
      g.fillStyle = '#0c0808'; g.beginPath(); g.arc(ex, ey - .2 * S, 1.3 * S, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.fillRect(ex + .4 * S, ey - 1.7 * S, 1.2 * S, 1.2 * S);
      // Upper lid, lashes and a light lower lid.
      g.strokeStyle = o.lash || '#1d1210'; g.lineWidth = (o.lid || 1.5) * S; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - ew, ey + .5 * S); g.quadraticCurveTo(ex - s * S, ey - eh * 1.75, ex + ew, ey + .3 * S); g.stroke();
      g.strokeStyle = 'rgba(70,25,18,.45)'; g.lineWidth = .8 * S;
      g.beginPath(); g.moveTo(ex - ew * .8, ey + eh); g.quadraticCurveTo(ex, ey + eh * 1.7, ex + ew * .8, ey + eh); g.stroke();
      g.strokeStyle = o.brow || '#2a1b16'; g.lineWidth = (o.browW || 2.4) * S; g.lineCap = 'butt';
      g.beginPath(); g.moveTo(ex - s * 6 * S, ey - 6 * S); g.quadraticCurveTo(ex + s * 2 * S, ey - 9.6 * S, ex + s * 8 * S, ey - 5.6 * S); g.stroke();
      if (o.age) { fold(g, ex - s * 4 * S, ey + 5 * S, ex + s * 5 * S, ey + 4.4 * S, 2 * S, .8 * S, .22 * o.age); fold(g, X(.5 + s * .13), Y(.62), X(.5 + s * .22), Y(.78), 0, S, .3 * o.age) }
      if (o.glasses) { g.strokeStyle = '#20242a'; g.lineWidth = 1.5 * S; g.strokeRect(ex - 8 * S, ey - 5.5 * S, 16 * S, 11 * S) }
      g.fillStyle = 'rgba(60,18,12,.6)'; g.beginPath(); g.ellipse(X(.5 + s * .045), Y(.63), 1.5 * S, S, 0, 0, 7); g.fill()
    }
    if (o.glasses) { g.fillStyle = '#20242a'; g.fillRect(X(.44), Y(.4), w * .12, 1.5 * S) }
    if (o.age) for (const t of [.18, .24]) fold(g, X(.26), Y(t), X(.74), Y(t), -2 * S, .8 * S, .2 * o.age);
    // Lips: dark parting, coloured upper lip, lit lower lip.
    const mw = (o.mouth || .13) * w, my = Y(.755);
    g.fillStyle = o.lip || '#a4503f';
    g.beginPath(); g.moveTo(X(.5) - mw, my); g.quadraticCurveTo(X(.5) - mw * .4, my - 3.4 * S, X(.5), my - 2 * S); g.quadraticCurveTo(X(.5) + mw * .4, my - 3.4 * S, X(.5) + mw, my);
    g.quadraticCurveTo(X(.5), my + 5.6 * S, X(.5) - mw, my); g.fill();
    g.strokeStyle = 'rgba(60,14,12,.85)'; g.lineWidth = S; g.beginPath(); g.moveTo(X(.5) - mw, my - .4 * S); g.quadraticCurveTo(X(.5), my + 1.4 * S, X(.5) + mw, my - .4 * S); g.stroke();
    g.fillStyle = 'rgba(255,220,200,.3)'; g.fillRect(X(.5) - 2.5 * S, my + 1.6 * S, 5 * S, S);
    if (o.moustache) { g.fillStyle = o.moustache; g.beginPath(); g.moveTo(X(.32), Y(.74)); g.quadraticCurveTo(X(.5), Y(.64), X(.68), Y(.74)); g.quadraticCurveTo(X(.5), Y(.73), X(.32), Y(.74)); g.fill() }
    if (o.freckles) for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(120,60,35,.4)'; g.fillRect(X(.28 + rnd() * .44), Y(.5 + rnd() * .12), S, S) }
  })
}
function strands(g, r, base, dark, light, count = 60) {
  clip(g, r, () => {
    const [x, y, w, h] = r;
    g.fillStyle = base; g.fillRect(...r);
    for (let i = 0; i < count; i++) {
      const a = x + rnd() * w;
      g.strokeStyle = rnd() < .55 ? dark : light; g.lineWidth = .6 + rnd() * 1.4;
      g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(a + (rnd() - .5) * 8, y + h / 2, a + (rnd() - .5) * 5, y + h); g.stroke()
    }
  })
}

// ---- Nerea Luque ----
const NEREA = {teal: '#1d5968', mustard: '#dba32c', skin: '#cf9470', hair: '#2b1a15', boot: '#ddd0ae'};
const P_FACE = [0, 0, 96, 96], P_HAIR = [96, 0, 64, 96], P_BRAID = [160, 0, 32, 96], P_ARM = [192, 0, 64, 96], P_SHIRT = [0, 96, 160, 64],
  P_SLEEVE = [160, 96, 96, 32], P_HAND = [160, 128, 96, 32], P_WAIST = [0, 160, 160, 32], P_LEG = [0, 192, 160, 64], P_BOOT = [160, 160, 96, 60], P_SOLE = [160, 222, 60, 30];
function nereaTexture() {
  seed = 41;
  const g = canvas(), N = NEREA;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  paintFace(g, P_FACE, {skin: N.skin, iris: '#5a3a1c', lip: '#b0584a', browW: 2.3, eye: 2.9, lid: 1.7, blush: .26, freckles: true, mouth: .12});
  strands(g, P_HAIR, N.hair, 'rgba(8,4,4,.6)', 'rgba(125,82,58,.5)', 80);
  // Braid: crossing locks down its length.
  clip(g, P_BRAID, () => {
    g.fillStyle = N.hair; g.fillRect(...P_BRAID);
    for (let y = -8; y < 100; y += 10) for (const s of [-1, 1]) for (let x = 0; x < 2; x++) {
      const cx = 168 + x * 16;
      g.strokeStyle = 'rgba(140,94,66,.6)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx, y + 9); g.quadraticCurveTo(cx + s * 5, y + 7, cx + s * 8, y); g.stroke();
      g.strokeStyle = 'rgba(6,3,3,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, y + 12); g.quadraticCurveTo(cx + s * 5, y + 10, cx + s * 8, y + 3); g.stroke()
    }
  });
  for (const r of [P_ARM, P_HAND]) {
    g.fillStyle = N.skin; g.fillRect(...r);
    const s = g.createLinearGradient(r[0], 0, r[0] + r[2], 0);
    for (const [t, a] of [[0, .22], [.3, 0], [.6, .05], [1, .24]]) s.addColorStop(t, `rgba(90,35,20,${a})`);
    g.fillStyle = s; g.fillRect(...r)
  }
  shadeV(g, P_ARM, [[0, 'rgba(80,30,18,.35)'], [.12, 'rgba(80,30,18,0)'], [.45, 'rgba(80,30,18,.12)'], [.55, 'rgba(80,30,18,0)'], [1, 'rgba(80,30,18,.1)']]);
  // Workshop grease on the forearms, and knuckles.
  for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(40,34,30,.2)'; g.beginPath(); g.ellipse(196 + rnd() * 56, 60 + rnd() * 30, 2 + rnd() * 5, 1 + rnd() * 2, rnd() * 3, 0, 7); g.fill() }
  shadeV(g, P_HAND, [[0, 'rgba(80,30,18,0)'], [.5, 'rgba(80,30,18,.12)'], [1, 'rgba(80,30,18,.35)']]);
  for (let x = 162; x < 256; x += 5) { g.fillStyle = 'rgba(80,30,18,.3)'; g.fillRect(x, 144, 1, 16) }
  // T-shirt: u .5 is the front, 0 and 1 the back.
  clip(g, P_SHIRT, () => {
    g.fillStyle = N.mustard; g.fillRect(...P_SHIRT);
    shadeV(g, P_SHIRT, [[0, 'rgba(255,240,190,.2)'], [.4, 'rgba(255,240,190,0)'], [.62, 'rgba(90,40,0,.16)'], [1, 'rgba(70,30,0,.42)']]);
    for (const x of [40, 120]) { const s = g.createLinearGradient(x - 22, 0, x + 22, 0); s.addColorStop(0, 'rgba(90,40,0,0)'); s.addColorStop(.5, 'rgba(90,40,0,.34)'); s.addColorStop(1, 'rgba(90,40,0,0)'); g.fillStyle = s; g.fillRect(x - 22, 96, 44, 64) }
    fold(g, 58, 150, 82, 136, 3, 2, .3); fold(g, 100, 152, 78, 141, 3, 2, .3); fold(g, 50, 126, 66, 131, 3, 1.6, .24); fold(g, 110, 126, 94, 131, 3, 1.6, .24);
    fold(g, 6, 148, 26, 134, 3, 2, .3); fold(g, 154, 148, 134, 134, 3, 2, .3); fold(g, 0, 118, 14, 128, 2, 1.6, .22); fold(g, 160, 118, 146, 128, 2, 1.6, .22);
    // Collar, back seam, and a small three-wave boatyard mark on the chest.
    g.fillStyle = 'rgba(110,60,0,.45)'; g.fillRect(0, 96, 160, 3);
    g.strokeStyle = 'rgba(26,74,88,.9)'; g.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(87 + i, 116 + k * 3.4 + sin(i * .9) * 1.3); g.stroke() }
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(50,38,24,.2)'; g.beginPath(); g.ellipse(60 + rnd() * 36, 134 + rnd() * 18, 2 + rnd() * 5, 1 + rnd() * 3, rnd() * 3, 0, 7); g.fill() }
  });
  clip(g, P_SLEEVE, () => {
    g.fillStyle = N.mustard; g.fillRect(...P_SLEEVE);
    shadeV(g, P_SLEEVE, [[0, 'rgba(255,240,190,.22)'], [.5, 'rgba(90,40,0,.05)'], [1, 'rgba(70,30,0,.4)']]);
    g.fillStyle = 'rgba(90,45,0,.5)'; g.fillRect(160, 123, 96, 1.4);
    fold(g, 172, 118, 190, 106, 2, 1.6, .24); fold(g, 220, 118, 236, 104, 2, 1.6, .24)
  });
  // Rolled top of the overalls at the waist: bunched horizontal creases.
  clip(g, P_WAIST, () => {
    g.fillStyle = N.teal; g.fillRect(...P_WAIST);
    for (let i = 0; i < 22; i++) { const x = rnd() * 150, y = 162 + rnd() * 28; fold(g, x, y, x + 14 + rnd() * 18, y + (rnd() - .5) * 7, (rnd() - .5) * 5, 1.8, .34) }
    shadeV(g, P_WAIST, [[0, 'rgba(255,255,255,.12)'], [.4, 'rgba(0,0,0,0)'], [1, 'rgba(0,8,14,.14)']])
  });
  clip(g, P_LEG, () => {
    g.fillStyle = N.teal; g.fillRect(...P_LEG);
    shadeV(g, P_LEG, [[0, 'rgba(0,8,14,.12)'], [.2, 'rgba(0,8,14,0)'], [.45, 'rgba(190,220,215,.16)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,8,14,.34)']]);
    // Knee and cuff creases; seams and a tool pocket on the outside.
    for (const [y, k] of [[222, .34], [227, .3], [216, .24], [246, .34], [250, .3], [241, .24]]) for (let x = -6; x < 150; x += 30 + rnd() * 10) fold(g, x + rnd() * 8, y, x + 24, y + (rnd() - .5) * 5, 3, 1.8, k);
    g.fillStyle = 'rgba(5,24,32,.6)'; g.fillRect(39, 192, 1.4, 64); g.fillRect(120, 192, 1.4, 64);
    for (const x of [30, 110]) { g.fillStyle = 'rgba(5,24,32,.35)'; g.fillRect(x, 200, 21, 13); g.strokeStyle = 'rgba(170,205,200,.4)'; g.lineWidth = 1; g.strokeRect(x + .5, 200.5, 20, 12) }
    for (let i = 0; i < 18; i++) { g.fillStyle = rnd() < .5 ? 'rgba(205,190,150,.14)' : 'rgba(14,16,18,.22)'; g.beginPath(); g.ellipse(rnd() * 160, 206 + rnd() * 46, 2 + rnd() * 7, 1 + rnd() * 3, rnd() * 3, 0, 7); g.fill() }
    speckle(g, P_LEG, .08, 180)
  });
  clip(g, P_BOOT, () => {
    g.fillStyle = N.boot; g.fillRect(...P_BOOT);
    shadeV(g, P_BOOT, [[0, 'rgba(60,40,10,.38)'], [.2, 'rgba(60,40,10,.06)'], [.7, 'rgba(60,40,10,.12)'], [.84, 'rgba(60,40,10,.5)'], [1, 'rgba(60,40,10,.5)']]);
    // Laces up the front, a stitched toe cap, scuffs.
    for (let y = 164; y < 196; y += 6) { g.strokeStyle = '#6d4524'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(201, y); g.lineTo(215, y + 4); g.moveTo(215, y); g.lineTo(201, y + 4); g.stroke() }
    g.strokeStyle = 'rgba(95,65,30,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(184, 212); g.quadraticCurveTo(208, 194, 232, 212); g.stroke();
    speckle(g, P_BOOT, .16, 90);
    g.fillStyle = '#4d3b2a'; g.fillRect(160, 213, 96, 8)
  });
  g.fillStyle = '#4d3b2a'; g.fillRect(...P_SOLE);
  g.fillStyle = '#fff'; g.fillRect(238, 238, 18, 18);
  const t = new THREE.CanvasTexture(g.canvas);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t
}

// Skull: a ring profile shaped into brow, nose, cheeks and chin. n is even,
// so that one column of vertices runs down the middle of the face.
function skull(B, o) {
  const n = o.n, mid = n / 2, s = o.size || 1, rows = o.rows || [
    [NECK + .018, .036, .042, -.022], [NECK + .036, .052, .066, -.018], [NECK + .072, .067, .082, -.008], [NECK + .112, .074, .09, .002],
    [NECK + .148, .076, .094, .006], [NECK + .19, .073, .091, .008], [NECK + .225, .05, .066, .01], [NECK + .238, .001, .001, .01]];
  B.loft(rows.map(([y, w, d, z]) => [NECK + (y - NECK) * s, w * s, d * s, z * s]), {n, bone: BONE.head, uv: o.uv, slot: o.slot, color: o.color,
    planar: [0, .078 * s, NECK + .222 * s, .206 * s],
    shape(q, ri, j) {
      if (j === mid) q[2] += [-.006, -.01, -.007, -.026, -.008, .0, 0, 0][ri] * s;
      if ((j === mid - 1 || j === mid + 1) && ri === 4) q[2] += .008 * s;
      if ((j === mid - 1 || j === mid + 1) && ri < 2) q[2] -= .004 * s
    }})
}
const lerp = (a, b, t) => a + (b - a) * t;

function nereaGeometry() {
  const B = new Builder(), b = BONE, teal = '#ffffff';
  const hips = q => abs(q[0]) < .02 ? b.pelvis : [b.pelvis, q[0] > 0 ? b.thighR : b.thighL, .45];
  // Overalls below the waist, with the bunched roll where they are tied.
  B.loft([[.795, .125, .088, .008, hips], [.87, .163, .116, .014, b.pelvis], [.965, .148, .112, .010], [1.01, .152, .118, .004, [b.pelvis, b.chest, .3]], [1.05, .118, .092, .002, [b.pelvis, b.chest, .6]]],
    {n: 8, uv: P_WAIST, color: teal});
  B.loft([[1.035, .112, .086, .002, [b.pelvis, b.chest, .6]], [1.10, .115, .085, 0, b.chest], [1.20, .130, .098, -.004], [1.275, .146, .114, -.010], [1.375, .176, .092, .002],
    [1.430, .150, .066, .008], [1.468, .054, .052, .010]], {n: 8, uv: P_SHIRT, shape(q, ri, j) { if (ri === 3 && j === 4) q[2] += .012 }});
  B.loft([[1.45, .046, .047, .010, b.chest], [1.525, .042, .045, -.002, b.head]], {n: 6, uv: P_ARM});
  skull(B, {n: 10, uv: P_FACE});
  // Hair pulled back: a tilted shell from the hairline to the nape.
  B.loft([[1.594, .0785, .097, .010, b.head, 0, .080], [1.655, .081, .100, .012, b.head, 0, .030], [1.698, .064, .084, .015, b.head, 0, .008], [1.718, .001, .001, .014]],
    {n: 10, uv: P_HAIR});
  const br = [b.braid1, b.braid2, .5];
  B.loft([[1.60, .030, .028, .100, b.head], [1.545, .036, .032, .128, b.braid1], [1.475, .029, .026, .132], [1.40, .034, .030, .132, br], [1.32, .025, .022, .134, b.braid2], [1.25, .027, .024, .136]],
    {n: 5, uv: P_BRAID});
  B.loft([[1.252, .018, .017, .136, b.braid2], [1.232, .018, .017, .136]], {n: 4, color: 0x1d7a86});
  B.loft([[1.234, .024, .02, .137, b.braid2], [1.165, .003, .003, .142]], {n: 4, uv: P_HAIR});
  // The sleeves of the overalls, knotted in front and hanging.
  B.loft([[1.045, .001, .001, -.126, b.pelvis], [1.02, .040, .028, -.132], [.985, .034, .024, -.132], [.965, .001, .001, -.124]], {n: 4, uv: P_WAIST});
  for (const s of [-1, 1]) {
    const leg = s > 0 ? b.thighR : b.thighL;
    B.loft([[.995, .020, .014, -.128, b.pelvis, s * .018], [.90, .031, .015, -.134, [b.pelvis, leg, .3], s * .040], [.775 - s * .02, .036, .014, -.124, [b.pelvis, leg, .75], s * .066]],
      {n: 4, uv: P_WAIST, turn: .5});
  }
  for (const s of [-1, 1]) {
    const [up, fore] = s > 0 ? [b.upperR, b.foreR] : [b.upperL, b.foreL], x = s * SHX, el = w => [up, fore, w];
    B.loft([[1.428, .001, .001, .004, up, -s * .024], [1.402, .040, .043, .003, up, -s * .008], [1.275, .049, .052, 0]], {n: 6, x, uv: P_SLEEVE});
    B.loft([[1.285, .037, .040, 0, up], [1.165, .034, .036, 0, el(.15)], [ELBOW, .032, .036, .002, el(.5)], [1.09, .034, .036, 0, el(.9)], [.90, .021, .025, 0, fore]], {n: 6, x, uv: P_ARM});
    // Hand: flat mitten with a thumb pointing forward.
    B.loft([[.905, .021, .025, 0, fore], [.845, .020, .042, -.006], [.775, .017, .036, -.008], [.740, .010, .025, -.005]], {n: 5, x, uv: P_HAND});
    B.loft([[.868, .011, .013, -.036, fore], [.795, .008, .009, -.062]], {n: 3, x: x - s * .004, uv: P_HAND});
    const [th, sh, ft] = s > 0 ? [b.thighR, b.shinR, b.footR] : [b.thighL, b.shinL, b.footL], kn = w => [th, sh, w], lx = s * HIPX;
    B.loft([[.885, .066, .090, .012, [th, b.pelvis, .35]], [.70, .076, .090, .006, th], [.52, .064, .072, 0, kn(.12)], [KNEE, .061, .068, -.003, kn(.5)], [.42, .060, .068, .004, kn(.88)],
      [.29, .062, .073, .010, sh], [.185, .060, .066, .006]], {n: 6, x: lx, uv: P_LEG});
    B.loft([[.215, .046, .052, .006, sh], [.125, .046, .058, .002, [sh, ft, .5]], [.075, .052, .112, -.046, ft], [.0, .052, .130, -.056], [.0, .001, .001, -.05]], {n: 6, turn: .5, x: lx, uv: P_BOOT})
  }
  return B
}

// ---- Saúl Barea ----
// Worn bottle-green windbreaker, jeans and white trainers; short dark curls.
const SAUL = {green: '#2f6a48', dark: '#214c35', skin: '#d49a72', hair: '#1d1512', jean: '#3d5878', shoe: '#e8e6df'};
function saulTexture() {
  seed = 77;
  const g = canvas(), N = SAUL;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  paintFace(g, P_FACE, {skin: N.skin, iris: '#3d2a1a', lip: '#a8604e', browW: 3, eye: 2.6, lid: 1.3, blush: .1, mouth: .04});
  strands(g, P_HAIR, N.hair, 'rgba(6,3,3,.65)', 'rgba(96,66,50,.5)', 60);
  // Curls: short hooks all over.
  clip(g, P_HAIR, () => { for (let i = 0; i < 90; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(5,3,3,.7)' : 'rgba(120,84,62,.45)'; g.lineWidth = 1.6; g.beginPath(); g.arc(98 + rnd() * 60, rnd() * 96, 2 + rnd() * 2.5, rnd() * 6, rnd() * 6 + 3); g.stroke() } });
  for (const r of [P_ARM, P_HAND]) { g.fillStyle = N.skin; g.fillRect(...r) }
  shadeV(g, P_ARM, [[0, 'rgba(80,30,18,.3)'], [.3, 'rgba(80,30,18,0)'], [1, 'rgba(80,30,18,.12)']]);
  shadeV(g, P_HAND, [[0, 'rgba(80,30,18,0)'], [1, 'rgba(80,30,18,.35)']]);
  for (let x = 162; x < 256; x += 5) { g.fillStyle = 'rgba(80,30,18,.3)'; g.fillRect(x, 144, 1, 16) }
  clip(g, P_SHIRT, () => {
    g.fillStyle = N.green; g.fillRect(...P_SHIRT);
    // Darker yoke over the shoulders, a white piping under it and the zip.
    g.fillStyle = N.dark; g.fillRect(0, 96, 160, 17);
    g.fillStyle = 'rgba(236,238,228,.85)'; g.fillRect(0, 113, 160, 1.6);
    g.fillStyle = 'rgba(8,24,16,.8)'; g.fillRect(79, 100, 2.4, 60);
    g.fillStyle = '#c9ccc6'; g.fillRect(79.4, 106, 1.6, 4);
    for (const x of [52, 96]) { g.strokeStyle = 'rgba(8,24,16,.6)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, 146); g.lineTo(x + 12, 138); g.stroke() }
    for (let i = 0; i < 16; i++) { const x = rnd() * 150, y = 118 + rnd() * 34; fold(g, x, y, x + 10 + rnd() * 16, y + (rnd() - .5) * 12, (rnd() - .5) * 6, 1.8, .3) }
    shadeV(g, P_SHIRT, [[0, 'rgba(255,255,255,.12)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,14,8,.4)']]);
    speckle(g, P_SHIRT, .06, 120)
  });
  clip(g, P_SLEEVE, () => {
    g.fillStyle = N.green; g.fillRect(...P_SLEEVE);
    for (let i = 0; i < 14; i++) { const x = 160 + rnd() * 90, y = 98 + rnd() * 26; fold(g, x, y, x + 12 + rnd() * 10, y + (rnd() - .5) * 8, (rnd() - .5) * 5, 1.6, .32) }
    g.fillStyle = N.dark; g.fillRect(160, 123, 96, 5)
  });
  clip(g, P_WAIST, () => {
    g.fillStyle = N.dark; g.fillRect(...P_WAIST);
    for (let x = 0; x < 160; x += 4) { g.fillStyle = 'rgba(0,10,6,.35)'; g.fillRect(x, 160, 1.4, 32) }
  });
  clip(g, P_LEG, () => {
    g.fillStyle = N.jean; g.fillRect(...P_LEG);
    shadeV(g, P_LEG, [[0, 'rgba(0,6,20,.2)'], [.3, 'rgba(210,225,240,.22)'], [.5, 'rgba(210,225,240,.1)'], [1, 'rgba(0,6,20,.3)']]);
    for (const [y, k] of [[222, .3], [227, .26], [247, .34], [251, .3]]) for (let x = -6; x < 150; x += 30 + rnd() * 10) fold(g, x + rnd() * 8, y, x + 24, y + (rnd() - .5) * 5, 3, 1.8, k);
    g.fillStyle = 'rgba(205,150,80,.55)'; g.fillRect(39, 192, 1, 64); g.fillRect(120, 192, 1, 64);
    speckle(g, P_LEG, .1, 220)
  });
  clip(g, P_BOOT, () => {
    g.fillStyle = N.shoe; g.fillRect(...P_BOOT);
    shadeV(g, P_BOOT, [[0, 'rgba(40,45,55,.5)'], [.3, 'rgba(40,45,55,.05)'], [.8, 'rgba(40,45,55,.16)'], [1, 'rgba(40,45,55,.3)']]);
    for (let y = 176; y < 198; y += 5) { g.strokeStyle = '#8c9096'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(201, y); g.lineTo(215, y + 2); g.stroke() }
    g.fillStyle = N.green; g.fillRect(172, 196, 16, 3); g.fillRect(228, 196, 16, 3);
    g.fillStyle = '#c9c7bf'; g.fillRect(160, 213, 96, 8)
  });
  g.fillStyle = '#b9b7af'; g.fillRect(...P_SOLE);
  g.fillStyle = '#fff'; g.fillRect(238, 238, 18, 18);
  const t = new THREE.CanvasTexture(g.canvas);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t
}
function saulGeometry() {
  const B = new Builder(), b = BONE;
  const hips = q => abs(q[0]) < .02 ? b.pelvis : [b.pelvis, q[0] > 0 ? b.thighR : b.thighL, .45];
  B.loft([[.795, .122, .090, .006, hips], [.87, .142, .108, .008, b.pelvis], [.96, .138, .106, .004]], {n: 8, uv: P_LEG});
  // Windbreaker: elastic hem, loose body, stand-up collar.
  B.loft([[.915, .150, .118, .004, b.pelvis], [.965, .160, .126, .002, [b.pelvis, b.chest, .3]]], {n: 8, uv: P_WAIST});
  B.loft([[.955, .166, .130, .002, [b.pelvis, b.chest, .3]], [1.06, .162, .126, .002, [b.pelvis, b.chest, .7]], [1.20, .162, .118, .000, b.chest], [1.30, .176, .120, -.002], [1.385, .190, .100, .004],
    [1.437, .156, .074, .008], [1.472, .066, .064, .010]], {n: 8, uv: P_SHIRT});
  B.loft([[1.452, .062, .064, .010, b.chest], [1.508, .066, .068, .006], [1.512, .054, .056, .006]], {n: 8, uv: P_WAIST});
  B.loft([[1.45, .048, .050, .010, b.chest], [1.525, .046, .049, -.002, b.head]], {n: 6, uv: P_ARM});
  skull(B, {n: 10, uv: P_FACE, size: 1.02});
  B.loft([[1.592, .082, .098, .014, b.head, 0, .082], [1.632, .092, .108, .014, b.head, 0, .046], [1.690, .088, .102, .012, b.head, 0, .004], [1.735, .060, .070, .008], [1.752, .001, .001, .008]], {n: 9, uv: P_HAIR});
  // A fringe of curls over the forehead.
  for (const x of [-.045, 0, .045]) B.loft([[1.672, .001, .001, -.080, b.head], [1.690, .026, .024, -.082], [1.722, .026, .024, -.066], [1.740, .001, .001, -.050]], {n: 5, x, uv: P_HAIR});
  for (const s of [-1, 1]) {
    const [up, fore] = s > 0 ? [b.upperR, b.foreR] : [b.upperL, b.foreL], x = s * SHX, el = w => [up, fore, w];
    B.loft([[1.440, .001, .001, .004, up, -s * .028], [1.408, .050, .054, .003, up, -s * .010], [1.28, .054, .058, 0], [1.17, .050, .054, 0, el(.12)], [ELBOW, .047, .052, .002, el(.5)], [1.08, .048, .052, 0, el(.9)],
      [.93, .044, .048, 0, fore], [.905, .030, .034, 0]], {n: 6, x, uv: P_SLEEVE});
    B.loft([[.915, .023, .028, 0, fore], [.845, .022, .045, -.006], [.775, .019, .039, -.008], [.738, .011, .027, -.005]], {n: 5, x, uv: P_HAND});
    B.loft([[.868, .012, .014, -.038, fore], [.793, .009, .010, -.066]], {n: 3, x: x - s * .004, uv: P_HAND});
    const [th, sh, ft] = s > 0 ? [b.thighR, b.shinR, b.footR] : [b.thighL, b.shinL, b.footL], kn = w => [th, sh, w], lx = s * HIPX;
    B.loft([[.885, .068, .092, .010, [th, b.pelvis, .35]], [.70, .072, .086, .006, th], [.52, .060, .070, 0, kn(.12)], [KNEE, .057, .065, -.003, kn(.5)], [.42, .056, .065, .004, kn(.88)],
      [.26, .054, .064, .008, sh], [.085, .056, .064, .006]], {n: 6, x: lx, uv: P_LEG});
    B.loft([[.125, .044, .056, .004, [sh, ft, .5]], [.075, .050, .108, -.044, ft], [.0, .053, .132, -.054], [.0, .001, .001, -.05]], {n: 6, turn: .5, x: lx, uv: P_BOOT})
  }
  return B
}
const HEROES = {nerea: [nereaGeometry, nereaTexture], saul: [saulGeometry, saulTexture]};

// Inside a room (play/rooms.js) the sun of the city does not count: its own light does.
const roomLight = {folk: {value: new THREE.Color(1, 1, 1)}, side: {value: new THREE.Vector3(.3, .8, .5).normalize()}};
// Light shared by the player and the crowd.
const SHADE = `
  vec3 litPerson(vec3 t,vec3 N,vec3 world,float ao){
    float lit=1.-shelter(world,N);
    vec3 ambient=skyFill(N)*.88*ao;
    // Light bounced up from warm pavements.
    ambient+=sunTint*vec3(.11,.095,.07)*max(0.,.35-N.y)*ao;
    float d=dot(N,sunVector);
    vec3 sun=sunTint*.86*max(0.,d*.92+.08)*lit;
    vec3 V=normalize(cameraPosition-world);
    float rim=pow(1.-max(0.,dot(N,V)),3.);
    vec3 c=t*(ambient+sun+lampLight(world)*.8)+rim*.09*(skyAmbient+sunTint*max(0.,d)*lit);
    float away=length(cameraPosition-world);
    return mix(c,pow(hazeTint,vec3(2.2)),smoothstep(72.,eco?286.:514.,away));
  }`;

function heroMaterial(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {...sunUniforms, ...roomLight, map: {value: texture}, blink: {value: 0}, indoor: {value: 0}},
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 color;
      varying vec3 vN,vWorld,vCol;
      varying vec2 vUv;
      void main(){
        vUv=uv; vCol=color;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vN=mat3(modelMatrix)*objectNormal;
        vec4 world=modelMatrix*vec4(transformed,1.);
        vWorld=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: lightGLSL + SHADE + `
      uniform sampler2D map;
      uniform float blink,indoor;
      uniform vec3 folk,side;
      varying vec3 vN,vWorld,vCol;
      varying vec2 vUv;
      void main(){
        vec2 uv=vUv;
        // Closed eyelids: the eye band shows the forehead with a lash line.
        float line=1.;
        if(blink>.5 && uv.x<.36 && uv.y>.142 && uv.y<.175){ line=uv.y>.166 && abs(abs(uv.x-.1875)-.071)<.032 ? .35 : .93; uv.y-=.062; uv.x=.1875; }
        vec3 t=texture2D(map,uv).rgb*vCol*line;
        vec3 N=normalize(vN);
        gl_FragColor=vec4(indoor>.5 ? t*folk*(.62+.25*N.y+.38*max(0.,dot(N,side))) : litPerson(t,N,vWorld,1.),1.);
        #include <colorspace_fragment>
      }`
  })
}

// Skinned figure plus named bones; driver.js poses it and hangs the guns.
function createHero(who = 'nerea') {
  const bones = [], at = [[0, 0, 0], [0, HIP, 0], [0, WAIST, 0], [0, NECK, 0], [-HIPX, HIP, 0], [-HIPX, KNEE, 0], [-HIPX, ANKLE, 0], [HIPX, HIP, 0], [HIPX, KNEE, 0], [HIPX, ANKLE, 0],
    [-SHX, SHOULDER, 0], [-SHX, ELBOW, 0], [SHX, SHOULDER, 0], [SHX, ELBOW, 0], [0, 1.575, .11], [0, 1.40, .132]];
  const parent = [-1, 0, 1, 2, 1, 4, 5, 1, 7, 8, 2, 10, 2, 12, 3, 14];
  at.forEach((p, i) => {
    const bone = new THREE.Bone(), q = parent[i] < 0 ? [0, 0, 0] : at[parent[i]];
    bone.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    if (parent[i] >= 0) bones[parent[i]].add(bone);
    bones.push(bone)
  });
  const [shape, paint] = HEROES[who], B = shape(), mesh = new THREE.SkinnedMesh(B.geometry(true), heroMaterial(paint()));
  mesh.frustumCulled = false;
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.userData.triangles = B.triangles;
  return {mesh, bones, triangles: B.triangles}
}

// ---- gait shared with the crowd's shader ----
// Metres per full cycle and the share of it each foot spends on the ground.
const cycleLength = v => .72 + .4 * v;
const dutyOf = v => max(.27, min(.6, .64 - .055 * v));
// Two-bone leg: hip and knee angles that put the ankle at (forward, down)
// from the hip joint. Positive hip swings the thigh forward.
const THIGH = HIP - KNEE, SHIN = KNEE - ANKLE;
function legIK(forward, down, out) {
  const d = min(THIGH + SHIN - .0015, max(.16, sqrt(forward * forward + down * down)));
  out.knee = -(PI - acos(max(-1, min(1, (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN)))));
  out.hip = atan2(forward, down) + acos(max(-1, min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))));
  return out
}

// ---- crowd ----
// The crowd atlas: alpha says how much of a texel takes the instance tint.
const FT = 64, T_PLAIN = [0, 128, 64, 64], T_HOOD = [64, 128, 64, 64], T_VEST = [128, 128, 64, 64], T_STRIPE = [192, 128, 64, 64],
  T_LEGS = [0, 192, 64, 64], T_JEANS = [64, 192, 64, 64], T_HAIR = [128, 192, 32, 32], T_SHOE = [160, 192, 32, 32], T_KNIT = [192, 192, 64, 32],
  T_SCRUB = [128, 224, 64, 32], T_BAG = [192, 224, 46, 32], T_BALL = [238, 224, 18, 13];
function crowdTexture() {
  seed = 977;
  const g = canvas(), m = canvas();
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  m.fillStyle = '#fff'; m.fillRect(0, 0, 256, 256);
  // Faces are painted on near-white skin so that every skin tone can tint them.
  const base = {skin: '#fbf3ee', lip: '#c4776a', blush: .12};
  [{lash: '#1a1010', lid: 1.7, browW: 2}, {browW: 3, mouth: .12, beard: 'rgba(60,42,34,.16)'}, {age: 1, browW: 2.6, brow: '#8d8780', moustache: '#9a948c'}, {age: .55, browW: 2, glasses: true, lip: '#bb6a60'},
    {lash: '#120c0c', lid: 1.9, browW: 2.1, lip: '#b4584f', eye: 2.9}, {browW: 3.2, beard: 'rgba(38,26,22,.62)'}, {freckles: true, browW: 2, eye: 2.9, mouth: .11}, {age: .8, browW: 3, brow: '#5c5148', beard: 'rgba(120,112,104,.5)'}]
    .forEach((f, i) => {
      const r = [i % 4 * FT, floor(i / 4) * FT, FT, FT];
      paintFace(g, r, {...base, ...f});
      // Eyes keep their own colour whatever the skin.
      m.fillStyle = 'rgba(0,0,0,.85)';
      for (const s of [-1, 1]) { m.beginPath(); m.ellipse(r[0] + FT * (.5 + s * .19), r[1] + FT * .42, 5.6, 2.3, 0, 0, 7); m.fill() }
    });
  const cloth = (r, k = 1) => {
    clip(g, r, () => {
      const [x, y, w, h] = r;
      shadeV(g, r, [[0, 'rgba(0,0,0,.02)'], [.3, 'rgba(0,0,0,0)'], [1, `rgba(20,20,40,${.3 * k})`]]);
      for (const c of [.25, .75]) { const X = x + c * w, s = g.createLinearGradient(X - 10, 0, X + 10, 0); s.addColorStop(0, 'rgba(20,20,40,0)'); s.addColorStop(.5, 'rgba(20,20,40,.22)'); s.addColorStop(1, 'rgba(20,20,40,0)'); g.fillStyle = s; g.fillRect(X - 10, y, 20, h) }
      for (let i = 0; i < 8; i++) { const a = x + rnd() * w, b = y + h * (.3 + rnd() * .65); fold(g, a - 7, b, a + 7, b - 4 + rnd() * 8, 3, 1.5, .24 * k) }
    })
  };
  cloth(T_PLAIN);
  g.fillStyle = 'rgba(20,20,40,.35)'; g.fillRect(0, 128, 64, 2); g.fillRect(31.5, 130, 1, 56);
  for (let y = 136; y < 186; y += 9) g.fillRect(31, y, 2, 2);
  cloth(T_HOOD);
  g.strokeStyle = 'rgba(20,20,40,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(84, 184); g.lineTo(88, 170); g.lineTo(104, 170); g.lineTo(108, 184); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(92, 131, 1.5, 14); g.fillRect(99, 131, 1.5, 12);
  // High-visibility vest: its own colours, no tint.
  cloth(T_VEST, .8);
  m.fillStyle = '#000'; m.fillRect(...T_VEST);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#e8f03a'; g.fillRect(...T_VEST); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#dfe3e2'; g.fillRect(128, 163, 64, 6); g.fillRect(128, 176, 64, 6); g.fillRect(151, 128, 4, 36); g.fillRect(165, 128, 4, 36); g.fillRect(130, 128, 3, 36); g.fillRect(187, 128, 3, 36);
  g.fillStyle = '#e06a24'; for (const y of [161, 169, 174, 182]) g.fillRect(128, y, 64, 1.6);
  g.fillStyle = 'rgba(40,40,20,.6)'; g.fillRect(159.5, 128, 1.2, 64);
  // Vertical-striped jersey, half tinted.
  for (let x = 192; x < 256; x += 16) { g.fillStyle = '#f3f1ea'; g.fillRect(x, 128, 8, 64); m.fillStyle = '#000'; m.fillRect(x, 128, 8, 64) }
  cloth(T_STRIPE);
  cloth(T_LEGS); fold(g, 4, 224, 26, 226, 3, 1.8, .3); fold(g, 34, 226, 60, 222, 3, 1.8, .3); fold(g, 4, 249, 60, 250, 3, 1.8, .3);
  cloth(T_JEANS);
  shadeV(g, T_JEANS, [[0, 'rgba(255,255,255,0)'], [.4, 'rgba(255,255,255,.28)'], [.7, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,20,.1)']]);
  fold(g, 66, 222, 92, 224, 3, 1.8, .3); fold(g, 98, 224, 126, 221, 3, 1.8, .3); g.fillStyle = 'rgba(20,20,40,.35)'; g.fillRect(80, 192, 1, 64); g.fillRect(111, 192, 1, 64);
  strands(g, T_HAIR, '#e4e0dc', 'rgba(30,24,20,.42)', 'rgba(255,255,255,.7)', 34);
  g.fillStyle = '#f4f2ee'; g.fillRect(...T_SHOE); g.fillStyle = 'rgba(30,26,24,.75)'; g.fillRect(160, 217, 32, 7); g.fillStyle = 'rgba(30,26,24,.4)'; for (let y = 196; y < 208; y += 4) g.fillRect(172, y, 8, 1.6);
  clip(g, T_KNIT, () => { for (let y = 192; y < 224; y += 3) { g.fillStyle = 'rgba(20,20,40,.2)'; g.fillRect(192, y, 64, 1) } for (let x = 192; x < 256; x += 4) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, 192, 1.2, 32) } });
  cloth(T_SCRUB, .8);
  g.strokeStyle = 'rgba(10,40,50,.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(152, 224); g.lineTo(160, 235); g.lineTo(168, 224); g.stroke(); g.strokeRect(166, 238, 9, 8);
  cloth(T_BAG, .8);
  g.strokeStyle = 'rgba(20,20,30,.6)'; g.lineWidth = 1.2; g.strokeRect(196, 230, 38, 12); g.fillStyle = 'rgba(240,240,240,.8)'; g.fillRect(212, 229, 6, 2);
  g.fillStyle = '#f2f0ea'; g.fillRect(...T_BALL); g.fillStyle = '#26323f';
  for (const [x, y] of [[239, 228], [245, 226], [251, 228], [242, 233], [248, 233]]) g.fillRect(x, y, 3, 3);
  g.fillStyle = '#fff'; g.fillRect(238, 238, 18, 18);
  const a = g.getImageData(0, 0, 256, 256), b = m.getImageData(0, 0, 256, 256).data, d = new Uint8Array(a.data);
  for (let i = 0; i < d.length; i += 4) d[i + 3] = b[i];
  const t = new THREE.DataTexture(d, 256, 256, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t
}

// One person of the crowd. o: chest, belly, hips (width factors), top and
// legs textures, sleeve long|short|none, legs long|shorts|skirt, hair style.
function person(o = {}) {
  const B = new Builder(), b = BONE, C = o.chest || 1, G = o.belly || 0, H = o.hips || 1, bust = o.bust || 0;
  const topUV = o.top || T_PLAIN, topSlot = o.topSlot ?? TOP, legUV = o.legsUV || T_LEGS, long = (o.legs || 'long') === 'long', skirt = o.legs === 'skirt';
  const hem = o.hem || .92, side = q => abs(q[0]) < .02 ? b.pelvis : [b.pelvis, q[0] > 0 ? b.thighR : b.thighL, .5];
  if (skirt) {
    const swing = k => q => [b.pelvis, q[0] > 0 ? b.thighR : b.thighL, abs(q[0]) < .02 ? 0 : k];
    B.loft([[o.skirtTo || .46, .165 * H, .165, .01, swing(.72)], [.93, .145 * H, .115, .008, b.pelvis], [1.02, .125 * H + G * .3, .098 + G * .3, 0]], {n: 8, uv: o.skirtUV || T_LEGS, slot: BOTTOM})
  } else B.loft([[.795, .125 * H, .090, .006, side], [.935, .148 * H, .108, .010, b.pelvis]], {n: 6, uv: [legUV[0], legUV[1], 64, 20], slot: BOTTOM});
  B.loft([[hem, (hem < .8 ? .222 : .162) * max(H, C * .95) + G * .5, (hem < .8 ? .165 : .128) + G * .6, -G * .35 + .004, hem < .8 ? q => [b.pelvis, q[0] > 0 ? b.thighR : b.thighL, abs(q[0]) < .02 ? 0 : .5] : b.pelvis], [1.06, .130 * C + G, .098 + G, -G * .5, [b.pelvis, b.chest, .6]], [1.255, .152 * C, .106 + bust, -.006 - bust * .8, b.chest],
    [1.375, .176 * C, .094, .002], [1.432, .146 * C, .066, .008], [1.468, .056, .054, .010]], {n: 8, uv: topUV, slot: topSlot});
  B.loft([[1.44, .044, .046, .010, b.chest], [1.525, .044, .046, .002, b.head]], {n: 4, turn: .5, slot: SKIN, color: 0xe6dcd6});
  skull(B, {n: 8, uv: [0, 0, FT, FT], slot: FACE, size: o.head || 1.02, rows: [[NECK + .016, .036, .042, -.02], [NECK + .04, .058, .072, -.014], [NECK + .112, .076, .091, .002],
    [NECK + .15, .078, .095, .006], [NECK + .195, .074, .09, .008], [NECK + .236, .001, .001, .01]].map((r, i) => r)});
  const hair = o.hair || 'short', hs = {slot: HAIR, uv: T_HAIR, n: 8};
  if (hair === 'short') B.loft([[1.606, .083, .102, .012, b.head, 0, .080], [1.688, .078, .096, .011, b.head, 0, .014], [1.722, .001, .001, .012]], hs);
  if (hair === 'pony' || hair === 'bun') {
    B.loft([[1.600, .083, .102, .012, b.head, 0, .082], [1.688, .078, .096, .011, b.head, 0, .014], [1.722, .001, .001, .012]], hs);
    if (hair === 'bun') B.loft([[1.60, .014, .014, .115, b.head], [1.635, .046, .042, .128], [1.68, .012, .012, .116]], {...hs, n: 5});
    else B.loft([[1.655, .020, .020, .106, b.head], [1.60, .034, .032, .150], [1.42, .008, .010, .168]], {...hs, n: 5})
  }
  if (hair === 'long') B.loft([[1.40, .078, .040, .062, b.head], [1.50, .094, .070, .040], [1.604, .087, .104, .012, b.head, 0, .080], [1.690, .080, .097, .012, b.head, 0, .014], [1.725, .001, .001, .014]], hs);
  if (hair === 'curly') B.loft([[1.535, .080, .072, .044, b.head, 0, .03], [1.60, .108, .118, .022, b.head, 0, .07], [1.70, .096, .104, .014, b.head, 0, .02], [1.762, .001, .001, .014]], hs);
  if (hair === 'cap') {
    // Flat cap: grey sides, soft crown and a short peak.
    B.loft([[1.575, .080, .080, .026, b.head, 0, .050], [1.655, .080, .098, .012, b.head, 0, .02]], {...hs, n: 8});
    B.loft([[1.638, .088, .112, .004, b.head, 0, .012], [1.672, .100, .128, .000], [1.715, .060, .075, .010], [1.722, .001, .001, .01]], {n: 7, color: o.hatColor || 0x5a5348, uv: T_KNIT});
    B.box(0, 1.648, -.132, .115, .012, .07, {bone: b.head, color: 0x4a443b, rx: .12})
  }
  if (hair === 'beanie') B.loft([[1.596, .088, .108, .012, b.head, 0, .070], [1.690, .082, .100, .012, b.head, 0, .018], [1.738, .001, .001, .014]], {n: 8, color: o.hatColor || 0x9c3d2c, uv: T_KNIT});
  if (hair === 'helmet') {
    B.loft([[1.575, .080, .080, .026, b.head, 0, .050], [1.655, .080, .098, .012, b.head, 0, .02]], {...hs, n: 8});
    B.loft([[1.648, .112, .142, -.008, b.head], [1.654, .098, .118, .004], [1.715, .086, .102, .008], [1.765, .001, .001, .008]], {n: 8, color: o.hatColor || 0xf0ede2})
  }
  if (hair === 'scarf') {
    B.loft([[1.40, .110, .086, .010, b.chest], [1.475, .072, .078, .006, [b.head, b.chest, .5]], [1.545, .083, .078, .030, b.head, 0, -.03], [1.61, .092, .100, .022, b.head, 0, .078], [1.69, .088, .102, .014, b.head, 0, .018], [1.742, .001, .001, .014]],
      {n: 8, slot: HAIR, uv: T_KNIT})
  }
  if (!o.noEars && ['short', 'pony', 'bun', 'cap'].includes(hair)) for (const s of [-1, 1]) B.loft([[1.562, .001, .001, .010, b.head], [1.602, .014, .022, .014], [1.622, .001, .001, .014]], {n: 3, x: s * .080, slot: SKIN});
  const sl = o.sleeve || 'long';
  for (const s of [-1, 1]) {
    const [up, fore] = s > 0 ? [b.upperR, b.foreR] : [b.upperL, b.foreL], x = s * SHX, el = w => [up, fore, w], w = .9 + .1 * C;
    const bare = {n: 5, x, slot: SKIN, color: 0xf6efea}, sleeveUV = [topUV[0], topUV[1], 32, 40], sleeve = {n: 5, x, slot: o.sleeveSlot ?? topSlot, uv: o.sleeveUV || sleeveUV};
    if (sl === 'long') B.loft([[1.438, .001, .001, .006, up, -s * .030], [1.405, .046 * w, .052, .002, up, -s * .008], [1.18, .045 * w, .048, 0, el(.08)], [ELBOW - .01, .041, .045, 0, el(.55)], [.905, .034, .037, 0, fore]], sleeve);
    else {
      if (sl === 'short') { B.loft([[1.438, .001, .001, .006, up, -s * .030], [1.405, .046 * w, .052, .002, up, -s * .008], [1.255, .051 * w, .055, 0]], sleeve); B.loft([[1.27, .037, .041, 0, up], [ELBOW, .034, .038, 0, el(.5)], [.90, .023, .027, 0, fore]], bare) }
      else B.loft([[1.434, .001, .001, .006, up, -s * .030], [1.40, .042, .046, .002, up, -s * .008], [ELBOW, .034, .038, 0, el(.5)], [.90, .023, .027, 0, fore]], bare)
    }
    B.loft([[.91, .023, .027, 0, fore], [.835, .021, .044, -.008], [.745, .010, .026, -.006]], {n: 4, x, turn: .5, slot: o.gloves ? FIXED : SKIN, color: o.gloves || 0xf6efea});
    const [th, sh, ft] = s > 0 ? [b.thighR, b.shinR, b.footR] : [b.thighL, b.shinL, b.footL], kn = k => [th, sh, k], lx = s * HIPX, boot = o.boots;
    if (long) B.loft([[.885, .070 * H, .094, .010, [th, b.pelvis, .35]], [.52, .064, .074, 0, kn(.1)], [KNEE - .01, .061, .070, -.002, kn(.55)], [.29, .062, .070, .008, sh], [.075, .058, .066, .006]], {n: 5, x: lx, uv: legUV, slot: BOTTOM});
    else {
      if (!skirt) B.loft([[.885, .070 * H, .094, .010, [th, b.pelvis, .35]], [.54, .080, .090, 0, kn(.06)]], {n: 5, x: lx, uv: legUV, slot: BOTTOM});
      B.loft([[.58, .055, .060, 0, th], [KNEE, .048, .054, -.004, kn(.5)], [.32, .047, .056, .012, sh], [.08, .034, .040, .004]], {n: 5, x: lx, slot: SKIN, color: 0xf2eae4})
    }
    B.loft([[boot ? .30 : .115, boot ? .066 : .044, boot ? .074 : .056, .006, boot ? sh : [sh, ft, .6]], [.066, .050, .108, -.042, ft], [0, .050, .126, -.052]], {n: 5, x: lx, uv: T_SHOE, color: o.shoes || 0x3a3431})
  }
  // The phone, shown only while someone is using one.
  B.box(SHX, .775, -.018, .012, .13, .065, {bone: b.foreR, color: 0x15181c, slot: PHONE, skip: ['0,1,0', '0,-1,0']});
  o.props?.(B);
  return B
}

// Small wheel across x: the tread and its outer face.
function wheel(B, x, y, z, r, out) {
  const w = .013, q = i => [y + r * cos(i * PI / 3), z + r * sin(i * PI / 3)], c = new THREE.Color(0x1c1d20), hub = new THREE.Color(0x4a4d52), at = (X, i, n, k) => {
    const v = B.vert([X, ...q(i)], 246, 246, [0, 0, 0], k, 0); B.n.splice(v * 3, 3, ...n); return v
  };
  for (let i = 0; i < 6; i++) {
    const n = [0, cos((i + .5) * PI / 3), sin((i + .5) * PI / 3)], [a, b, d, e] = [at(x - w, i, n, c), at(x + w, i, n, c), at(x + w, i + 1, n, c), at(x - w, i + 1, n, c)];
    B.i.push(a, d, b, a, e, d)
  }
  const f = [0, 1, 2, 3, 4, 5].map(i => at(x + out * w, i, [out, 0, 0], hub));
  for (let i = 1; i < 5; i++) out > 0 ? B.i.push(f[0], f[i], f[i + 1]) : B.i.push(f[0], f[i + 1], f[i])
}
// arms: [forward, outward, elbow, swing] at rest and while walking.
const FREE = [.03, .10, .16, 1];
const DARK = [0x1d1512, 0x2b1c15, 0x3a251a, 0x15110f, 0x4a2f1f, 0x20160f], GREY = [0x8f8b86, 0xb8b4ad, 0x6e6964, 0xd2cec6];
const HAIRS = [...DARK, 0x6d4424, 0x8a5a2e, 0xa67c43, 0x7a3520];
const SKINS = [0xf0c9a8, 0xe3b18c, 0xd49a72, 0xbf8259, 0xa86c47, 0x8a5636, 0x6b4128, 0x4e2f1f];
// Pointed hood of a djellaba lying on the back, and the braid down the front.
function hoodDown(B) {
  B.loft([[1.12, .012, .012, .165, BONE.chest], [1.24, .070, .034, .140], [1.40, .118, .056, .092], [1.47, .076, .050, .052]], {n: 6, slot: TOP, uv: T_PLAIN});
  B.box(0, 1.20, -.128, .014, .44, .010, {bone: BONE.chest, color: 0xc9b27a, rx: -.02, skip: ['0,0,1', '0,1,0', '0,-1,0']})
}
const archetypes = [
  {name: 'dockworker', arms: [FREE, FREE], faces: [1, 5, 7], hair: DARK, tops: [0x3c5a78, 0xa8552f, 0x4b5a4a, 0x5a5e66], bottoms: [0x27384e, 0x3a3d42, 0x4a4436], tall: [.98, 1.06], wide: [1, 1.1], pace: 1.3,
    build: () => person({chest: 1.08, top: T_VEST, topSlot: FIXED, sleeveSlot: TOP, sleeveUV: [0, 128, 32, 40], hair: 'helmet', shoes: 0x5b4630, gloves: 0xc9b98c, boots: true})},
  {name: 'student', arms: [[.55, .02, 1.45, .12], FREE], faces: [0, 1, 6, 4], hair: HAIRS, tops: [0x2f7f86, 0xb8483c, 0x6a5a8c, 0xd1a23c, 0x3f6b4a], bottoms: [0x2f4a70, 0x4b6b92, 0x23262d], tall: [.92, 1.03], wide: [.93, 1], pace: 1.35,
    build: () => person({chest: .97, top: T_HOOD, legsUV: T_JEANS, hair: 'curly', shoes: 0xe9e6df, props(B) {
      B.loft([[1.04, .110, .050, .160, BONE.chest], [1.10, .134, .080, .172], [1.36, .110, .062, .160], [1.42, .001, .001, .130]], {n: 6, turn: .5, uv: T_BAG, color: 0xc96a2e});
      for (const s of [-1, 1]) B.box(s * .088, 1.30, -.098, .030, .25, .018, {bone: BONE.chest, color: 0x7c3f1c, skip: ['0,0,1', '0,-1,0']})
    }})},
  {name: 'flatcap', arms: [FREE, [.03, .1, .2, .6]], stoop: .12, faces: [2, 2, 7], hair: GREY, tops: [0x6d5640, 0x4a5b4c, 0x7a3f38, 0x54606e], bottoms: [0x4b4a48, 0x5d5140, 0x33363c], tall: [.92, .98], wide: [1, 1.1], pace: .85,
    build: () => person({belly: .024, hair: 'cap', top: T_PLAIN, shoes: 0x3b2a20})},
  {name: 'trolley', arms: [[-.42, .08, .03, .05], FREE], faces: [3, 3, 4], hair: [0x5b3522, 0x8a5a2e, 0x9b958d, 0x2b1c15, 0x7a3520], tops: [0xb4506a, 0x5f86a3, 0xc78a3a, 0x6d8a5c, 0xd8d2c4], bottoms: [0x39435a, 0x5c4038, 0x2f3b36, 0x7a6a5a], tall: [.90, .97], wide: [1, 1.12], pace: .95,
    build: () => person({belly: .016, hips: 1.08, bust: .016, sleeve: 'short', legs: 'skirt', hair: 'short', noEars: true, shoes: 0x4a3a3a, props(B) {
      // Shopping trolley pulled behind by its handle.
      B.box(SHX, .40, .52, .27, .50, .21, {color: 0x2f7d6b, uv: T_BAG, rx: -.45, skip: ['0,-1,0']});
      B.box(SHX, .735, .335, .10, .27, .012, {color: 0x9aa0a4, rx: -.62, skip: ['0,-1,0', '0,1,0']});
      B.box(SHX, .838, .262, .20, .022, .022, {color: 0x26292c});
      wheel(B, SHX - .148, .085, .565, .085, -1); wheel(B, SHX + .148, .085, .565, .085, 1)
    }})},
  {name: 'jogger', arms: [[.02, .10, 1.3, 1.1], [.02, .10, 1.3, 1.1]], run: true, faces: [6, 0, 4], hair: HAIRS, tops: [0xe2574c, 0x36a3b0, 0xe8c04a, 0x8f6cc0], bottoms: [0x23262d, 0x2c3e55, 0x5a2f3f], tall: [.94, 1.02], wide: [.93, 1], pace: 2.9,
    build: () => person({chest: .95, bust: .008, sleeve: 'none', legs: 'shorts', hair: 'pony', shoes: 0xf0683a, props(B) {
      B.loft([[1.626, .090, .110, .012, BONE.head, 0, .046], [1.650, .089, .109, .012, BONE.head, 0, .046]], {n: 8, color: 0xf4f1e8});
      B.loft([[1.31, .055, .058, 0, BONE.upperL], [1.21, .052, .055, 0]], {n: 4, x: -SHX, color: 0x22252a})
    }})},
  {name: 'fisher', arms: [[.10, .04, 2.1, .04], [.04, .16, .06, .15]], faces: [5, 7, 2], hair: [...DARK, ...GREY], tops: [0xcfc8b2, 0x6d7f8c, 0x93503a, 0x3e4f5c], bottoms: [0x3d5a3e, 0x4f5b34, 0x2d4a52], tall: [.95, 1.04], wide: [1.02, 1.12], pace: 1,
    build: () => person({belly: .014, chest: 1.05, hair: 'beanie', top: T_KNIT, legsUV: T_LEGS, boots: true, shoes: 0x2f4a3a, props(B) {
      // Bib of the waders, bucket in the left hand, rod on the right shoulder.
      B.loft([[.90, .180, .142, -.004, BONE.pelvis], [1.09, .160, .134, -.012, [BONE.pelvis, BONE.chest, .6]], [1.29, .170, .122, -.006, BONE.chest]], {n: 8, uv: T_LEGS, slot: BOTTOM});
      for (const s of [-1, 1]) B.box(s * .075, 1.36, -.103, .028, .16, .014, {bone: BONE.chest, slot: BOTTOM, rx: -.16, skip: ['0,0,1', '0,-1,0', '0,1,0', '1,0,0', '-1,0,0']});
      B.loft([[.38, .080, .080, 0, BONE.foreL], [.60, .105, .105, 0]], {n: 5, x: -SHX, color: 0xd9d4c4});
      B.box(-SHX, .675, 0, .01, .15, .19, {bone: BONE.foreL, color: 0x55585c, skip: ['0,1,0', '0,-1,0']});
      B.box(.165, 1.65, .40, .016, .016, 1.75, {bone: BONE.chest, color: 0x7a4a24, rx: -.42, skip: ['0,0,1', '0,0,-1']})
    }})},
  {name: 'nurse', arms: [FREE, [.35, .06, 1.25, .1]], faces: [0, 4, 3, 1], hair: HAIRS, tops: [0x3f9c94, 0x5b8ec4, 0xf1efe9, 0x7d6fb0], bottoms: [0x3f9c94, 0x5b8ec4, 0xf1efe9, 0x7d6fb0], match: true, tall: [.92, 1.02], wide: [.95, 1.06], pace: 1.4,
    build: () => person({bust: .010, sleeve: 'short', top: T_SCRUB, hem: .86, hair: 'bun', shoes: 0xf6f5f1, props(B) {
      for (const s of [-1, 1]) B.box(s * .035, 1.345, -.108, .010, .15, .008, {bone: BONE.chest, color: 0xc7413a, rz: -s * .32, rx: .05, skip: ['0,0,1', '0,1,0', '0,-1,0', '1,0,0', '-1,0,0']});
      B.box(0, 1.235, -.122, .055, .075, .008, {bone: BONE.chest, color: 0xffffff, skip: ['0,0,1', '0,1,0', '1,0,0', '-1,0,0']});
      // Folder held against the hip.
      B.box(-.215, 1.12, -.17, .020, .20, .26, {bone: BONE.chest, color: 0x2c4c6e})
    }})},
  {name: 'traveller', arms: [FREE, [-.40, .10, .03, .05]], faces: [1, 5, 0, 4], hair: HAIRS, tops: [0xc2b08a, 0x2f4858, 0x7b8b6f, 0x8a3b34], bottoms: [0x2f4a70, 0x3a3633, 0x6a5f4c], tall: [.96, 1.06], wide: [.98, 1.06], pace: 1.25,
    build: () => person({chest: 1.03, top: T_PLAIN, hem: .84, legsUV: T_JEANS, hair: 'short', shoes: 0x6a4a30, props(B) {
      // Wheeled suitcase, tilted towards the hand that pulls it.
      B.box(-SHX, .39, .49, .36, .52, .22, {color: 0xb23f35, uv: T_BAG, rx: -.42, skip: ['0,-1,0']});
            B.box(-SHX, .725, .315, .08, .24, .012, {color: 0xaab0b4, rx: -.70, skip: ['0,-1,0', '0,1,0']});
      B.box(-SHX, .820, .245, .17, .026, .026, {color: 0x26292c, skip: ['0,-1,0']});
      wheel(B, -SHX - .165, .055, .525, .055, -1); wheel(B, -SHX + .165, .055, .525, .055, 1)
    }})},
  {name: 'football', arms: [FREE, [.12, .34, 1.02, .05]], child: true, faces: [6, 1, 0], hair: HAIRS, tops: [0x2d6fb0, 0xb23a3a, 0x2f8a57, 0xd58a2a], bottoms: [0xf0eee6, 0x23262d, 0x274a7a], tall: [.84, .93], wide: [.88, .95], pace: 1.5,
    build: () => person({chest: .93, sleeve: 'short', legs: 'shorts', top: T_STRIPE, hair: 'short', head: 1.07, shoes: 0x2b2e33, props(B) {
      // Ball under the left arm: white with dark patches, no maker's design.
      const r = .108, X = -.265, Y = 1.075, Z = -.045;
      B.loft([[Y - r, .001, .001, 0, BONE.chest], [Y - r * .72, r * .7, r * .7], [Y, r, r], [Y + r * .72, r * .7, r * .7], [Y + r, .001, .001]], {n: 6, x: X, z: Z, uv: T_BALL});
      for (const s of [-1, 1]) B.loft([[.34, .054, .064, .012, s > 0 ? BONE.shinR : BONE.shinL], [.09, .044, .052, .005]], {n: 5, x: s * HIPX, slot: TOP})
    }})},
  {name: 'office', arms: [FREE, [.62, .14, 1.05, .08]], faces: [4, 0, 3], hair: [0x3d5f78, 0x8a4b5c, 0xd8cdb8, 0x5d6b4c, 0x2e3440, 0xb8864a], tops: [0xd9cbb2, 0x3a4658, 0x9c6f5a, 0x64776a], bottoms: [0x2b2f38, 0x4a4038, 0x384a5c], tall: [.93, 1.01], wide: [.96, 1.04], pace: 1.2,
    build: () => person({bust: .010, top: T_PLAIN, hem: .70, hips: 1.02, hair: 'scarf', shoes: 0x2a2523, props(B) {
      B.box(-.285, .98, -.02, .08, .25, .32, {bone: BONE.pelvis, color: 0x8a5a34, uv: T_BAG});
      B.loft([[1.10, .012, .010, -.10, BONE.pelvis, -.05], [1.40, .012, .010, -.07, BONE.chest, .06]], {n: 3, x: -.215, color: 0x6b4326})
    }})},
  {name: 'phone', arms: [[.62, -.02, 1.35, .05], FREE], phone: true, faces: [4, 0, 6], hair: HAIRS, tops: [0xd8563f, 0xf0e4cf, 0x2e8c8a, 0x46506a, 0xe0a83a], bottoms: [0x3f5f8a, 0x23262d, 0x8a7f6c], tall: [.92, 1.02], wide: [.94, 1.02], pace: 1.05,
    build: () => person({bust: .012, sleeve: 'short', top: T_HOOD, legsUV: T_JEANS, hair: 'long', shoes: 0xf2efe8})},
  // The people of Tangier (south: only spawned beyond the strait): djellabas
  // with their hood down the back, a knitted cap, headscarves with a tunic.
  {name: 'djellaba', south: true, arms: [FREE, FREE], faces: [5, 7, 2, 1], hair: [...DARK, ...GREY], tops: [0xd9d0ba, 0x7a6248, 0x8f9190, 0x4d5a4c, 0x5f4a3c, 0xefe9da], bottoms: [0xd9d0ba, 0x7a6248, 0x8f9190, 0x4d5a4c, 0x5f4a3c, 0xefe9da], match: true, tall: [.95, 1.04], wide: [1, 1.1], pace: 1.05,
    build: () => person({belly: .012, chest: 1.05, hips: 1.22, legs: 'skirt', skirtTo: .15, hair: 'short', shoes: 0xd8b04a, props: hoodDown})},
  {name: 'elder', south: true, arms: [FREE, [.03, .1, .2, .6]], stoop: .1, faces: [2, 7, 5], hair: GREY, tops: [0xe9e2cf, 0x6b5a48, 0x9a9c98, 0x54606a], bottoms: [0xe9e2cf, 0x6b5a48, 0x9a9c98, 0x54606a], match: true, tall: [.92, 1], wide: [1, 1.1], pace: .82,
    build: () => person({belly: .02, hips: 1.22, legs: 'skirt', skirtTo: .15, hair: 'beanie', hatColor: 0xf3efe4, shoes: 0xe6cf8a, props: hoodDown})},
  {name: 'lalla', south: true, arms: [FREE, [.03, .1, .2, .6]], faces: [3, 0, 4], hair: [0xe8dfcd, 0x3f6d7a, 0x8a4b5c, 0x5d6b4c, 0xd9b8a6, 0x4a4660], tops: [0x3f7f86, 0x8c4a5e, 0x6b7f4e, 0xb98a5a, 0x59618a, 0x9a6f7f], bottoms: [0x3f7f86, 0x8c4a5e, 0x6b7f4e, 0xb98a5a, 0x59618a, 0x9a6f7f], match: true, tall: [.88, .98], wide: [.96, 1.08], pace: 1.05,
    build: () => person({bust: .012, hips: 1.22, legs: 'skirt', skirtTo: .13, hair: 'scarf', noEars: true, shoes: 0x3a2f2c, props(B) {
      hoodDown(B);
      B.box(-.27, .98, -.02, .09, .22, .28, {bone: BONE.pelvis, color: 0x7c4a2c, uv: T_BAG})
    }})},
  {name: 'hijabjeans', south: true, arms: [[.62, -.02, 1.35, .05], FREE], phone: true, faces: [0, 4, 6], hair: [0xe9dccb, 0x2f3f55, 0x7a4b58, 0x9fb0a6, 0xc98f7a, 0x262a30], tops: [0xd9cdb8, 0x4a5a72, 0x7f8f78, 0xb87a66, 0x2f3338], bottoms: [0x3f5f8a, 0x2b2f38, 0x6b5f50], tall: [.90, 1], wide: [.93, 1.02], pace: 1.2,
    build: () => person({bust: .010, hem: .66, top: T_PLAIN, legsUV: T_JEANS, hair: 'scarf', noEars: true, shoes: 0xf2efe8})},
  {name: 'jacket', south: true, arms: [FREE, FREE], faces: [5, 1, 7, 6], hair: DARK, tops: [0x2b3036, 0x4a4238, 0x33475c, 0x6a2f2c, 0x54604a], bottoms: [0x2f4a70, 0x23262d, 0x4b4a48], tall: [.96, 1.05], wide: [.96, 1.05], pace: 1.3,
    build: () => person({chest: 1.02, top: T_HOOD, legsUV: T_JEANS, hair: 'short', shoes: 0xe9e6df})},
  // Characters of the story (cast: never in the crowd): Nerea seen by Saúl,
  // and a Guardia Civil officer in olive with the cap.
  {name: 'nerea', cast: true, arms: [FREE, FREE], faces: [0], hair: DARK, tops: [0xdba32c], bottoms: [0x1d5968], tall: [.97, .97], wide: [.95, .95],
    build: () => person({bust: .012, sleeve: 'short', top: T_PLAIN, hair: 'pony', shoes: 0xddd0ae, boots: true})},
  {name: 'agente', cast: true, arms: [FREE, FREE], faces: [1, 5], hair: DARK, tops: [0x55613f], bottoms: [0x3f4a30], tall: [1, 1.04], wide: [1, 1.04],
    build: () => person({chest: 1.05, sleeve: 'short', top: T_PLAIN, hair: 'cap', hatColor: 0x3f4a30, shoes: 0x1c1d1f, boots: true, props(B) {
      // Belt with holster, and the reflective vest.
      B.loft([[.95, .166, .134, .002, BONE.pelvis], [1.0, .164, .132, .002]], {n: 8, color: 0x1a1b1d});
      B.box(.185, .90, 0, .05, .17, .09, {bone: BONE.pelvis, color: 0x1a1b1d});
      B.loft([[1.10, .172, .134, .000, BONE.chest], [1.36, .186, .118, .000]], {n: 8, color: 0xc9d63a})
    }})},
  // Policía Nacional and Local: navy and blue, dark vest, cap.
  {name: 'policia', cast: true, arms: [FREE, FREE], faces: [1, 5, 0], hair: DARK, tops: [0x24314f], bottoms: [0x182036], tall: [.98, 1.04], wide: [1, 1.05],
    build: () => person({chest: 1.05, sleeve: 'short', top: T_PLAIN, hair: 'cap', hatColor: 0x18213a, shoes: 0x15161a, boots: true, props(B) {
      B.loft([[.95, .166, .134, .002, BONE.pelvis], [1.0, .164, .132, .002]], {n: 8, color: 0x141519});
      B.box(.185, .90, 0, .05, .17, .09, {bone: BONE.pelvis, color: 0x141519});
      B.loft([[1.06, .174, .137, .000, BONE.chest], [1.35, .187, .121, .000]], {n: 8, color: 0x12161f});
      B.box(0, 1.29, .124, .19, .045, .012, {bone: BONE.chest, color: 0xc9cfd6}); B.box(0, 1.29, -.124, .10, .03, .012, {bone: BONE.chest, color: 0xc9cfd6})
    }})}
];

// Distant figure: the silhouette alone, tinted like the full one.
function farPerson() {
  const B = new Builder(), b = BONE;
  B.loft([[.82, .11, .09, 0, b.pelvis], [.98, .145, .11, 0], [1.34, .165, .11, 0, b.chest], [1.45, .06, .055, 0]], {n: 5, slot: TOP, color: 0xdddddd});
  B.loft([[1.47, .05, .06, -.01, b.head], [1.58, .078, .095, 0], [1.66, .07, .085, 0]], {n: 5, slot: SKIN, color: 0xdddddd});
  B.loft([[1.60, .088, .102, .014, b.head, 0, .05], [1.69, .070, .080, .014], [1.725, .001, .001, .014]], {n: 5, slot: HAIR, color: 0xcccccc});
  for (const s of [-1, 1]) {
    const [up, fore] = s > 0 ? [b.upperR, b.foreR] : [b.upperL, b.foreL], [th, sh] = s > 0 ? [b.thighR, b.shinR] : [b.thighL, b.shinL];
    B.loft([[1.42, .045, .05, 0, up], [ELBOW, .042, .044, 0, [up, fore, .5]], [.92, .034, .036, 0, fore]], {n: 3, x: s * SHX, slot: TOP, color: 0xc8c8c8});
    B.loft([[.92, .024, .03, 0, fore], [.76, .012, .03, 0]], {n: 3, x: s * SHX, slot: SKIN});
    B.loft([[.87, .08, .10, 0, th], [KNEE, .06, .068, 0, [th, sh, .5]], [.08, .055, .062, 0, sh]], {n: 4, x: s * HIPX, turn: .5, slot: BOTTOM, color: 0xdddddd});
    B.loft([[.08, .05, .10, -.04, sh], [0, .05, .125, -.05]], {n: 3, x: s * HIPX, turn: .5, color: 0x3a3431})
  }
  return B
}

const VERTEX = `
  attribute vec3 color;
  attribute vec4 rig,iGait,iArmR,iArmL,iHead,iCol;
  varying vec3 vN,vWorld,vTint;
  varying vec2 vUv;
  vec3 rgb(float f){vec3 c=vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;return pow(c,vec3(2.2));}
  void rx(inout vec3 p,float a){float c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);}
  void ry(inout vec3 p,float a){float c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);}
  void rz(inout vec3 p,float a){float c=cos(a),s=sin(a);p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
  const float TAU=6.2831853;
  float go,duty,pace,drop;
  // Foot path of one leg at cycle position u: x forward, y up, z sole pitch.
  vec3 foot(float u){
    float span=pace*duty;
    if(u<duty){
      float s=u/duty, heel=smoothstep(.55,1.,s);
      return vec3(mix(span*.46,-span*.54,s)+heel*.03,heel*heel*.10,.22*(1.-smoothstep(0.,.14,s))-heel*.62);
    }
    float t=(u-duty)/(1.-duty), k=t*t*(3.-2.*t), run=smoothstep(2.,4.,iGait.y);
    return vec3(mix(-span*.54+.03,span*.46,k),mix(.1*(1.-t),0.,0.)+sin(3.14159*min(1.,t*mix(1.,1.15,run)))*mix(.07,.34,run),mix(-.62,.22,smoothstep(.1,.85,t)));
  }
  // Hip, knee and ankle angles from the foot path (two-bone solution).
  vec3 leg(float u){
    vec3 f=foot(u)*go;
    float dn=${(HIP - ANKLE).toFixed(3)}-drop-f.y, d=clamp(length(vec2(f.x,dn)),.16,${(THIGH + SHIN - .0015).toFixed(4)});
    float knee=-(3.14159-acos(clamp((${(THIGH * THIGH + SHIN * SHIN).toFixed(5)}-d*d)/${(2 * THIGH * SHIN).toFixed(5)},-1.,1.)));
    float hip=atan(f.x/dn)+acos(clamp((${(THIGH * THIGH - SHIN * SHIN).toFixed(5)}+d*d)/(${(2 * THIGH).toFixed(3)}*d),-1.,1.));
    return vec3(hip,knee,f.z-hip-knee);
  }
  vec3 legR,legL;
  void pose(float b,inout vec3 p,inout vec3 n){
    if(b<.5)return;
    float c=cos(TAU*iGait.x)*go, amp=smoothstep(0.,3.2,iGait.y);
    if(b>3.5 && b<9.5){
      float right=step(6.5,b), part=b-4.-3.*right;
      vec3 L=right>.5?legR:legL;
      if(part>1.5){p.y-=${ANKLE};rx(p,L.z);rx(n,L.z);p.y+=${ANKLE};}
      if(part>.5){p.y-=${KNEE};rx(p,L.y);rx(n,L.y);p.y+=${KNEE};}
      p.y-=${HIP};rx(p,L.x);rx(n,L.x);if(iGait.y<-2.5){rz(p,(right*2.-1.)*.3);rz(n,(right*2.-1.)*.3);}p.y+=${HIP};
      p.y-=drop;
      return;
    }
    if(b>9.5){
      float right=step(11.5,b), part=b-10.-2.*right, side=right*2.-1.;
      vec4 A=right>.5?iArmR:iArmL;
      float sw=-side*c*mix(.34,.72,amp)*A.w;
      vec3 at=vec3(side*${SHX},${SHOULDER},0.);
      if(part>.5){
        vec3 e=vec3(at.x,${ELBOW},0.);
        float k=A.z+max(0.,sw)*.35;
        p-=e;rx(p,k);rx(n,k);p+=e;
      }
      p-=at;
      rz(p,side*A.y);rz(n,side*A.y);
      rx(p,A.x+sw);rx(n,A.x+sw);
      p+=at;
    }else if(b>2.5){
      vec3 at=vec3(0.,${NECK},.01);
      p-=at;rx(p,iHead.y);rx(n,iHead.y);
      float y=iHead.x-iHead.w*.6+c*.10;
      ry(p,y);ry(n,y);p+=at;
    }
    if(b>1.5){
      vec3 at=vec3(0.,${WAIST.toFixed(1)},0.);
      float tw=iHead.w-c*mix(.13,.26,amp);
      p-=at;ry(p,tw);ry(n,tw);rx(p,iHead.z);rx(n,iHead.z);p+=at;
    }
    // Pelvis: turns with the leading leg, dips on the swinging side.
    float tilt=sin(TAU*iGait.x)*go*.045, yaw=c*.10;
    p.y-=${HIP};
    ry(p,yaw);ry(n,yaw);rz(p,tilt);rz(n,tilt);
    p.y+=${HIP}-drop;
    p.x+=sin(TAU*iGait.x)*go*.018;
  }
  void main(){
    float slot=rig.w, bald=step(32.,iGait.w), talk=step(16.,mod(iGait.w,32.)), face=mod(iGait.w,16.);
    vUv=uv;
    vTint=color;
    if(slot>5.5){vTint*=rgb(iCol.x);vUv+=vec2(mod(face,4.),floor(face/4.))*.25;}
    else if(slot>4.5){}
    else if(slot>3.5)vTint*=rgb(iCol.w);
    else if(slot>2.5)vTint*=rgb(iCol.z);
    else if(slot>1.5)vTint*=rgb(iCol.y);
    else if(slot>.5)vTint*=rgb(iCol.x);
    float v=iGait.y, run=smoothstep(2.,4.,v);
    go=smoothstep(.02,.6,v);
    pace=.72+.4*v;
    duty=clamp(.64-.055*v,.27,.6);
    drop=iGait.z+go*mix(.030+.014*cos(2.*TAU*iGait.x),.062+.034*cos(2.*TAU*(iGait.x-duty*.5)),run);
    legR=leg(fract(iGait.x));
    legL=leg(fract(iGait.x+.5));
    // A speed below zero is somebody seated: thighs level, shins upright.
    if(iGait.y<-.5)legR=legL=vec3(1.5,-1.5,0.);
    // In a vehicle: stretched out or upright by iGait.x (scene/crew.js), or astride.
    if(iGait.y<-1.5)legR=legL=mix(vec3(1.82,-.92,-.4),vec3(1.5,-1.4,0.),iGait.x);
    if(iGait.y<-2.5)legR=legL=vec3(1.12,-1.75,.45);
    vec3 p=position,n=normal,q=position,m=normal;
    pose(rig.x,p,n);
    if(rig.z>0.){pose(rig.y,q,m);p=mix(p,q,rig.z);n=mix(n,m,rig.z);}
    mat4 model=modelMatrix*instanceMatrix;
    vN=mat3(model)*n;
    vec4 world=model*vec4(p,1.);
    vWorld=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
    // Put the phone away.
    if(slot>4.5 && slot<5.5 && talk<.5 || bald>.5 && slot>3.5 && slot<4.5)gl_Position=vec4(2.,2.,2.,1.);
  }`;
const FRAGMENT = lightGLSL + SHADE + `
  uniform sampler2D map;
  varying vec3 vN,vWorld,vTint;
  varying vec2 vUv;
  void main(){
    vec4 t=texture2D(map,vUv);
    gl_FragColor=vec4(litPerson(t.rgb*mix(vec3(1.),vTint,t.a),normalize(vN),vWorld,1.),1.);
    #include <colorspace_fragment>
  }`;

// The crowd is drawn on its own layer, seen by the player's camera only: the
// cached sun depth and the reflection cameras never bake people in.
const LAYER = 3, MATS = ['iGait', 'iArmR', 'iArmL', 'iHead', 'iCol'];
// The figures and their colours, shared by every crowd.
let figures, sheet;
function helmetShape() {
  const B = new Builder(), b = BONE;
  B.loft([[1.545, .098, .118, .004, b.head], [1.60, .122, .142, .004], [1.68, .124, .146, .006], [1.745, .092, .108, .008], [1.782, .001, .001, .008]], {n: 9, slot: TOP});
  B.loft([[1.585, .112, .06, -.092, b.head], [1.655, .112, .06, -.094]], {n: 7, color: 0x0d1013});
  return B
}
class Crowd {
  constructor(scene, camera, capacity, shadows = true) {
    this.capacity = capacity;
    this.material = new THREE.ShaderMaterial({uniforms: {...sunUniforms, map: {value: sheet ??= crowdTexture()}}, vertexShader: VERTEX, fragmentShader: FRAGMENT});
    figures ??= [...archetypes.map(a => a.build()), farPerson(), helmetShape()].map(B => { const g = B.geometry(false); g.userData.triangles = B.triangles; return g });
    this.batches = figures.map((shape, i) => {
      const g = new THREE.BufferGeometry();
      g.setIndex(shape.index);
      for (const name in shape.attributes) g.setAttribute(name, shape.attributes[name]);
      for (const name of MATS) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage));
      const m = new THREE.InstancedMesh(g, this.material, capacity);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.name = 'crowd-' + (archetypes[i]?.name || 'far');
      m.userData.triangles = shape.userData.triangles;
      this.enrol(m, scene);
      return m
    });
    this.far = this.batches[archetypes.length];
    this.cap = this.batches[archetypes.length + 1];
    this.withShadows = shadows;
    // Cast shadows: a flat quad stretched away from the light at each figure.
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
    this.shadows = new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({
      uniforms: {...sunUniforms}, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `
        uniform vec3 sunVec;
        varying vec2 vAt;
        varying vec3 vWorld;
        varying float vLen;
        void main(){
          vec3 at=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          float tall=length(instanceMatrix[1].xyz);
          vec2 dir=-normalize(sunVec.xz+vec2(1e-5));
          vLen=min(1.9,1.65*length(sunVec.xz)/max(sunVec.y,.2))*tall;
          vAt=vec2(position.x*.8,position.y*(vLen+.7)-.35);
          vec2 q=at.xz+dir*vAt.y+vec2(-dir.y,dir.x)*vAt.x;
          vWorld=vec3(q.x,at.y+.035,q.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }`,
      fragmentShader: lightGLSL + `
        varying vec2 vAt;
        varying vec3 vWorld;
        varying float vLen;
        void main(){
          float t=clamp(vAt.y/vLen,0.,1.), w=mix(.10,.19,smoothstep(.35,.6,t))-.09*smoothstep(.8,.95,t);
          float d=length(vAt-vec2(0.,clamp(vAt.y,0.,vLen)));
          float thrown=(1.-smoothstep(w-.05,w+.10,d))*(1.-shelter(vWorld,vec3(0.,1.,0.)))*(1.-.35*t)*mix(1.,.45,nightK);
          float touch=1.-smoothstep(.06,.34,length(vAt));
          float away=1.-smoothstep(60.,110.,length(cameraPosition-vWorld));
          gl_FragColor=vec4(vec3(.02,.03,.06),max(thrown*.5,touch*.42)*away);
        }`
    }), capacity);
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadows.renderOrder = 3;
    this.enrol(this.shadows, scene);
    camera.layers.enable(LAYER)
  }
  enrol(m, scene) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; m.visible = false; m.layers.set(LAYER); scene.add(m) }
  begin() { for (const b of this.batches) b.count = 0; this.shadows.count = 0 }
  // n: kind, look (see dress), matrix; gait, armR, armL, head: 4 numbers each.
  put(n, matrix, far, shadow) { this.add(far ? this.far : this.batches[n.kind], n, matrix, n.look.top, shadow && this.withShadows) }
  helmet(n, matrix) { this.add(this.cap, n, matrix, n.helmet, false) }
  add(b, n, matrix, top, shadow) {
    const i = b.count;
    if (i >= this.capacity) return;
    b.count++;
    b.setMatrixAt(i, matrix);
    const A = b.geometry.attributes, o = i * 4, l = n.look;
    A.iGait.array.set(n.gait, o); A.iArmR.array.set(n.armR, o); A.iArmL.array.set(n.armL, o); A.iHead.array.set(n.head, o);
    const c = A.iCol.array; c[o] = l.skin; c[o + 1] = top; c[o + 2] = l.bottom; c[o + 3] = l.hair;
    if (shadow) this.shadows.setMatrixAt(this.shadows.count++, matrix)
  }
  end() {
    for (const b of [...this.batches, this.shadows]) {
      b.visible = b.count > 0;
      if (!b.visible) continue;
      const send = (a, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, b.count * k); a.needsUpdate = true };
      send(b.instanceMatrix, 16);
      if (b !== this.shadows) for (const name of MATS) send(b.geometry.attributes[name], 4)
    }
  }
}
const any = a => a[Math.random() * a.length | 0];
// Dress a person: archetype, colours, build and face.
function dress(n, kind) {
  const a = archetypes[kind], top = any(a.tops);
  n.kind = kind;
  n.look = {skin: any(SKINS), top, bottom: a.match ? top : any(a.bottoms), hair: any(a.hair), face: any(a.faces)};
  // Grey hair keeps older faces; a dark beard never goes with fair hair.
  if (n.look.face === 5 && !DARK.includes(n.look.hair)) n.look.face = 1;
  n.tall = lerp(...a.tall, Math.random()); n.wide = lerp(...a.wide, Math.random());
  n.gait = [0, 0, 0, n.look.face]; n.armR = [...a.arms[0]]; n.armL = [...a.arms[1]]; n.head = [0, 0, -(a.stoop || 0), 0]
}

// An arm that puts the hand of a side (-1 left, 1 right) at a point of the
// figure's own space, y from its feet: [forward, outward, elbow, 0], the angles
// that both the crowd and the player's skeleton use. lean: of the trunk.
const UPPER = SHOULDER - ELBOW, FORE = .3;
function reachArm(side, x, y, z, out, lean = 0) {
  let v = y - WAIST, w = z;
  if (lean) { const c = cos(-lean), s = sin(-lean); [v, w] = [v * c - w * s, v * s + w * c] }
  x = side * x - SHX; v += WAIST - SHOULDER;
  const d = min(UPPER + FORE - .004, max(.12, sqrt(x * x + v * v + w * w))), bend = PI - acos(max(-1, min(1, (UPPER * UPPER + FORE * FORE - d * d) / (2 * UPPER * FORE))));
  const a = UPPER + FORE * cos(bend), b = FORE * sin(bend), away = Math.asin(max(-.95, min(.95, x / a)));
  out[0] = atan2(-w, -v) - atan2(b, a * cos(away)); out[1] = away; out[2] = bend; out[3] = 0;
  if (out[0] > PI) out[0] -= 2 * PI; if (out[0] < -PI) out[0] += 2 * PI;
  return out
}

export { reachArm, SHADE, roomLight, BONE, HIP, KNEE, ANKLE, WAIST, NECK, SHOULDER, ELBOW, HIPX, SHX, createHero, cycleLength, dutyOf, legIK, archetypes, Crowd, dress };
