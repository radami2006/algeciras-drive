import * as THREE from 'three';

// Asphalt made in code: one tile of 256 px whose channels hold the aggregate,
// a fine grit, broad stains and sealed cracks. The ground and the decks
// read it at three scales; the first three average one half, so the
// mipmaps fade into the flat colour that the far tiles paint.
const SIZE = 256;
function asphaltTexture() {
  let seed = 90210;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { floor, max, min, sin, cos, hypot, PI } = Math, N = SIZE * SIZE;
  const wrap = v => (v % SIZE + SIZE) % SIZE, plane = v => new Float32Array(N).fill(v);
  const stone = plane(.3), grit = plane(0), stain = plane(0), crack = plane(0);
  // Aggregate: round grains, some pale, a few almost black.
  for (let n = 0; n < 5200; n++) {
    const x = rand() * SIZE, y = rand() * SIZE, r = .8 + rand() ** 2 * 2.1, tone = rand() < .12 ? .06 : .32 + rand() * .55;
    for (let j = floor(y - r); j <= y + r; j++) for (let i = floor(x - r); i <= x + r; i++) {
      const d = hypot(i - x, j - y) / r;
      if (d < 1) stone[wrap(i) + wrap(j) * SIZE] = tone * (1 - .3 * d * d)
    }
  }
  for (let i = 0; i < N; i++) grit[i] = rand();
  // Stains: smooth noise at four sizes.
  for (const [cells, k] of [[3, .4], [6, .3], [13, .2], [29, .1]]) {
    const g = Array.from({ length: cells * cells }, rand), s = t => t * t * (3 - 2 * t);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * cells, v = y / SIZE * cells, i = floor(u), j = floor(v), a = s(u - i), b = s(v - j), I = (i + 1) % cells, J = (j + 1) % cells;
      stain[x + y * SIZE] += k * ((g[i + j * cells] * (1 - a) + g[I + j * cells] * a) * (1 - b) + (g[i + J * cells] * (1 - a) + g[I + J * cells] * a) * b)
    }
  }
  // Cracks wander; the sealed ones are wider.
  for (let n = 0; n < 9; n++) {
    let x = rand() * SIZE, y = rand() * SIZE, a = rand() * 2 * PI;
    const r = n < 3 ? 1 : .55;
    for (let t = 0, long = 60 + rand() * 170; t < long; t++) {
      a += (rand() - .5) * .34;
      x += cos(a) * .7; y += sin(a) * .7;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const k = wrap(floor(x) + i) + wrap(floor(y) + j) * SIZE;
        crack[k] = max(crack[k], min(1, max(0, r + .5 - hypot(floor(x) + i - x, floor(y) + j - y))))
      }
    }
  }
  const data = new Uint8Array(N * 4);
  [[stone, .17], [grit, .2], [stain, .15]].forEach(([p, wide], c) => {
    let m = 0, v = 0;
    for (const q of p) m += q;
    m /= N;
    for (const q of p) v += (q - m) ** 2;
    const k = wide / Math.sqrt(v / N);
    for (let i = 0; i < N; i++) data[i * 4 + c] = max(0, min(255, 127.5 + (p[i] - m) * k * 255))
  });
  for (let i = 0; i < N; i++) data[i * 4 + 3] = crack[i] * 255;
  const tex = new THREE.DataTexture(data, SIZE, SIZE);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex
}

// Three reads: aggregate at two metres a tile, stains and cracks at sixteen
// and at seventy, each turned so that no two repeat together.
const groundAsphalt = `
    vec4 grit=texture2D(roadPhoto,uv*.6);
    vec4 worn=texture2D(roadPhoto,mat2(.8,.6,-.6,.8)*uv*.061);
    float broad=texture2D(roadPhoto,mat2(.28,.96,-.96,.28)*uv*.0137).b-.5;
    float macro=(worn.b-.5)*.62+broad*.7;
    float fine=grit.g+(worn.r-.5)*.5;
    float sealed=worn.a*smoothstep(.0,.13,broad);
    vec3 road=vec3(1.01+(grit.r-.5)*.85+(grit.g-.5)*.4+macro)*(1.-.36*sealed*asphalt);`;
// The colour of every carriageway, on the ground and on a deck, and of the
// paint on it. The ground mesh darkens its flat parts a little: decks as well.
const ROAD = 0x69, INK = 0xe3e1d8, FLAT = .97;
// Rain on asphalt: puddle is read again by the light of the ground.
const puddles = `
    // Long, uneven pools: a few waves bent by one another.
    vec2 pool=vStreetPos.xz*.31;
    pool+=1.3*sin(pool.yx*.83+vec2(1.7,.4));
    float lie=sin(pool.x)*sin(pool.y*.77+1.)+.45*sin(pool.x*2.3+pool.y*1.1)*sin(pool.y*2.7-pool.x*.6);
    float puddle=smoothstep(.52,.86,lie+.5*(texture2D(grassPhoto,uv*.09).r-.43))*wetK*asphalt;`;
// Bridges and tunnels: the same surface as the ground, on the parts of the
// structure that have the grey of the road or the white of its lines.
const deckAsphalt = `
    #define PUDDLES
    vec3 paint=diffuseColor.rgb;
    float asphalt=step(abs(paint.r-paint.b),.002)*step(paint.r,.4);
    float inked=1.-step(.012,distance(paint,vec3(.7682,.7529,.6867)*${FLAT}));
    vec2 uv=vStreetPos.xz;
    ${groundAsphalt}
    if(asphalt>.5) diffuseColor.rgb*=max(vec3(.24),road);
    if(inked>.5){
      float bare=smoothstep(.5,.95,fine+macro*.9);
      diffuseColor.rgb*=(1.-.62*bare)*(.97+(grit.r-.5)*.3);
    }
    ${puddles}
    diffuseColor.rgb*=1.-.4*wetK*max(asphalt,inked*.6)-.25*puddle;`;

// Marks of the traffic across a road w wide with n lanes, as [offset, width,
// grey, opacity]. The ground paints them on its canvas, decks as strips.
function wheelMarks(w, n) {
  const out = [], lane = w / n;
  if (w > 5.2) for (let i = 0; i < n; i++) {
    const mid = (i + .5) * lane - w / 2;
    for (const r of [-.82, .82]) out.push([mid + r, .5, 0x0c, .102]);
    out.push([mid, .55, 0x0a, .078]);
    if (i) out.push([i * lane - w / 2 + .13, .05, 0x1b, .345])
  }
  return out
}

// Oil and rubber where cars wait, on a canvas whose +y runs back from the
// stop line; from and to are the edges of the lanes.
function oilStains(c, from, to, seed) {
  const n = Math.max(1, Math.round((to - from) / 3.3)), hash = k => { const v = Math.sin(seed + k * 12.9898) * 43758.5453; return v - Math.floor(v) };
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const t = hash(i * 4 + k), x = from + (i + .5) / n * (to - from) + (hash(k + i * 9 + 40) - .5) * .8, y = 1.5 + k * 1.6 + t, r = .22 + t * .42;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.6);
    g.addColorStop(0, '#0d0d0d70');
    g.addColorStop(.45, '#0f0f0f34');
    g.addColorStop(1, '#10101000');
    c.fillStyle = g;
    c.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2)
  }
}

export { ROAD, INK, FLAT, wheelMarks, oilStains, asphaltTexture, groundAsphalt, puddles, deckAsphalt };
