import * as THREE from 'three';

// Official liveries, painted on one canvas per vehicle and projected onto the
// body: the left side, the right side, the top, and the front beside the rear.
// Everything is drawn in metres. On a side z runs from the nose to the tail
// and y up; the right side is drawn from tail to nose, so texts read properly.
//
// Drawn from press photographs of the real cars, looked at and not included:
//   Policia Local de Algeciras   algecirasalminuto.com (KIA Niro, 2024)
//   Policia Nacional             images.coches.com, diariomotor.com (C5 Aircross)
//   Guardia Civil                elespanol.com, diariomotor.com (Enyaq, Scenic)
// The badges are simplified. Not seen in a photograph, so approximate: the tail
// of the Guardia Civil, the taxi (from a written description) and the ambulance.
const SIZE = 1536, ROW = SIZE / 4, HALF = SIZE / 2, HEAD = .3;
const NAVY = '#15244a', BLUE = '#1c56b4', GREEN = '#10362b', WHITE = '#f3f4f2', RED = '#c8171e', GOLD = '#f6b911', LIME = '#d3e021', BADGE = '#eda11d';

const PI = Math.PI;
function paintLivery(kind) {
  const S = kind.shape, L = S.L, H = S.H + HEAD, W = S.W + .1, hl = L / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = '#' + new THREE.Color(kind.coat).getHexString();
  g.fillRect(0, 0, SIZE, SIZE);
  const font = (size, weight = 700) => { g.font = weight + ' ' + size + 'px Texto, "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle' };
  // Text centred on (x, y), size metres tall and at most `wide` metres long.
  function text(str, x, y, size, color, wide = 9, flip = false, stretch = 1, slant = 0) {
    g.save(); g.translate(x, y); g.scale(flip ? -.01 : .01, -.01); g.transform(stretch, 0, -slant, 1, 0, 0);
    font(size * 130); g.fillStyle = color;
    const w = g.measureText(str).width * stretch;
    if (w > wide * 100) g.scale(wide * 100 / w, 1);
    g.fillText(str, 0, 0); g.restore()
  }
  const rect = (x0, x1, y0, y1, c) => { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0) };
  const shape = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill() };
    const crown = (x, y, r, c) => shape(c, [x - r * .75, y], [x - r, y + r * .75], [x - r * .5, y + r * .45], [x - r * .28, y + r * .95], [x, y + r * .55], [x + r * .28, y + r * .95], [x + r * .5, y + r * .45], [x + r, y + r * .75], [x + r * .75, y]);
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
  // A rayed badge with a shield inside: r is its radius.
  function badge(x, y, r, rays, field, inner) {
    g.fillStyle = rays; g.beginPath();
    for (let i = 0; i <= 32; i++) { const a = i * PI / 16, q = r * (i % 2 ? .82 : 1); g[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)) }
    g.fill(); disc(x, y, r * .7, field); disc(x, y, r * .54, inner);
    shape(field, [x - r * .28, y + r * .25], [x + r * .28, y + r * .25], [x + r * .28, y - r * .1], [x, y - r * .4], [x - r * .28, y - r * .1]);
    crown(x, y + r * .95, r * .34, rays)
  }
  // The sword crossed over the fasces, under the crown; h is the height.
  function fasces(x, y, h, lean = 1) {
    const r = h / 2;
    crown(x, y + r * .62, r * .34, BADGE);
    g.save(); g.translate(x, y - r * .2); g.scale(lean, 1);
    g.save(); g.rotate(.5); g.fillStyle = BADGE; g.fillRect(-r * .15, -r * .8, r * .3, r * 1.5); g.fillRect(-r * .46, r * .2, r * .4, r * .3);
    g.fillStyle = '#7d5208'; for (const k of [-.05, .05]) g.fillRect(r * k - r * .008, -r * .8, r * .016, r * 1.5); for (const k of [-.5, -.05, .45]) g.fillRect(-r * .15, r * k, r * .3, r * .03); g.restore();
    g.save(); g.rotate(-.68); g.fillStyle = BADGE; g.fillRect(-r * .045, -r * .95, r * .09, r * 1.7); g.fillRect(-r * .2, r * .48, r * .4, r * .08); disc(0, r * .8, r * .08, BADGE); g.restore();
    g.restore()
  }
  const [d0, d1, d2] = [S.doors[0], S.doors[1], S.doors[2] ?? S.doors[1] + .9];
  // side: s maps a z on the car to the canvas; it mirrors for the right side.
  const belt = y => S.cowl + y, box = (s, a, b, y0, y1, c) => rect(s(a), s(b), y0, y1, c);
  const SIDE = {
    // Policía Local: blue and lime blocks edged in white, blue letters below.
    local(s, m) {
      const y0 = .64, y1 = 1.03;
      box(s, d2 + .16, hl + .1, .5, 2, LIME); box(s, -hl, d0 - .5, .84, 1.0, LIME); box(s, -hl, -hl + .4, .4, .76, LIME);
      for (const [a, b, c] of [[d0 + .03, d0 + .14, BLUE], [d0 + .18, d0 + .7, LIME], [d0 + .74, d1 - .03, BLUE], [d1 + .03, d1 + .13, BLUE], [d1 + .17, d1 + .65, LIME], [d1 + .69, d2 - .03, BLUE], [d2 + .03, d2 + .12, BLUE]]) box(s, a, b, y0, y1, c);
      shape(BLUE, [s(d0 - .05), y0], [s(d0 - .05), y1], [s(d0 - .46), y1 - .03], [s(d0 - .4), .84], [s(d0 - .22), .7]);
      // The lime line along the roof and down the windscreen pillar.
      box(s, S.glass[1] - .1, hl, S.H - .19, 2, LIME);
      shape(LIME, [s(S.glass[0] - .1), belt(-.02)], [s(S.glass[0] + .16), belt(-.02)], [s(S.glass[1] + .12), S.H - .19], [s(S.glass[1] - .2), S.H]);
      badge(s(d0 + .44), .82, .15, WHITE, BLUE, '#a9c8ee');
      text('POLICIA LOCAL', s((d0 + d2) / 2 + .06), .54, .12, BLUE, 1.62, false, 1.25);
      text('112', s(hl - .33), .82, .09, '#14843f')
    },
    // Policía Nacional: dark blue, white roof, the flag sweeping down the door.
    nacional(s) {
      box(s, -hl, hl, S.H - .2, 2, WHITE);
      shape(WHITE, [s(S.glass[0] - .15), belt(.02)], [s(S.glass[0] + .2), belt(.02)], [s(S.glass[1] + .14), S.H - .2], [s(S.glass[1] - .2), S.H]);
      const band = (a, b, c) => {
        // Edges at the top and the bottom of the door, in fractions of its width.
        const T = k => s(d0 + .1 + .36 * k), B = k => s(d0 + .34 + .5 * k), M = k => s(d0 + .15 + .4 * k);
        g.fillStyle = c; g.beginPath(); g.moveTo(T(a), 1.12); g.quadraticCurveTo(M(a), .75, B(a), .3); g.lineTo(B(b), .3); g.quadraticCurveTo(M(b), .75, T(b), 1.12); g.fill()
      };
      band(0, 1, RED); band(.25, .75, GOLD);
      const x = (d0 + d2) / 2 + .3;
      text('POLICÍA', s(x) + (s(1) > s(0) ? -.13 : -.1), .85, .12, WHITE, .8, false, 1.5, .12);
      text('NACIONAL', s(x), .69, .12, WHITE, 1.02, false, 1.5, .12);
      text('@policia', s(d2 - .12), .56, .045, WHITE);
      text('091', s(d0 - .24), .93, .085, WHITE, 1, false, 1.4, .12);
      badge(s(hl - .3), .92, .13, '#c9a85a', NAVY, '#c9a85a')
    },
    // Guardia Civil: white, a dark green panel cut on the slant, a ribbon of
    // arrows under the windows, the flag and the emblem.
    guardia(s) {
      shape(GREEN, [s(d0 + .06), .97], [s(d0 + .5), .2], [s(hl - .5), .2], [s(hl - .34), .62], [s(hl - .12), .97]);
      shape(GREEN, [s(d0 - .1), 1.04], [s(hl + .1), 1.04], [s(hl + .1), 1.5], [s(S.glass[2]), S.H - .16], [s(S.glass[2] - .4), S.H - .16], [s(d2), 1.2], [s(d0), 1.2]);
      box(s, d0 - .12, hl - .1, .955, 1.045, WHITE);
      const fwd = s(0) > s(1) ? 1 : -1;
      for (let z = d0 + .1; z < hl - .4; z += .2) { const x = s(z), q = .075 * fwd; shape(GREEN, [x - q, 1.025], [x + q * .5, 1.025], [x + q, 1.0], [x + q * .5, .975], [x - q, .975], [x - q * .5, 1.0]) }
      for (const z of [hl - .34, hl - .25]) { box(s, z, z + .07, .975, 1.025, RED); box(s, z, z + .07, .988, 1.012, GOLD) }
      text('GUARDIA CIVIL', s((d0 + d2) / 2 + .2), .79, .135, WHITE, 1.3, false, 1.2);
      const a = d1 + .02, b = d2 - .16; box(s, a, b, .54, .67, RED); box(s, a, b, .572, .638, GOLD);
      fasces(s(d0 + .2), .68, .5, fwd);
      text('GUARDIA CIVIL', s(d0 - .42), .955, .042, '#1c6a4a', .5);
      text('062', s(hl - .36), .86, .085, WHITE, 1, false, 1.1)
    },
    // Taxi of Algeciras: white, a blue diagonal across the front doors.
    taxi(s) {
      shape(BLUE, [s(d0 + .1), .2], [s(d0 + .38), .2], [s(d1 - .06), 1.0], [s(d1 - .34), 1.0]);
      badge(s(d1 - .19), .6, .09, WHITE, '#2f7fbf', WHITE);
      text('TAXI', s((d1 + d2) / 2), .72, .15, BLUE);
      text('Nº 47', s((d1 + d2) / 2), .56, .09, BLUE)
    },
    // Petit taxi of Tangier: turquoise with a yellow band.
    petit(s) {
      box(s, -hl, hl, .62, .76, '#f4c61f');
      text('PETIT TAXI', s((d0 + d2) / 2), .88, .11, WHITE, 1.3);
      text('TANGER', s((d0 + d2) / 2), .69, .09, '#15171a', 1);
      text('Nº 318', s(hl - .42), .88, .09, WHITE, .6)
    },
    // Police of Tangier: white with a red and green line.
    surete(s) {
      box(s, -hl, hl, .7, .84, '#b81f2c'); box(s, -hl, hl, .64, .68, '#1d7a45');
      text('POLICE', s((d0 + d2) / 2), .98, .16, '#1b2f57', 1.2);
      text('SÛRETÉ', s((d0 + d2) / 2), .77, .1, WHITE, 1.1);
      text('19', s(hl - .36), .98, .12, '#1b2f57')
    },
    // Emergency ambulance: white with yellow and orange.
    ambulance(s) {
      rect(s(-hl), s(hl), .62, .8, '#e2571c'); rect(s(-hl), s(hl), .8, 1.0, '#f2d32b');
      text('AMBULANCIA', s(.9), 1.5, .3, '#e2571c', 2.2);
      text('061', s(1.95), .81, .3, '#123f8f');
      const x = s(-.55), y = 1.52;
      g.fillStyle = '#123f8f';
      for (let i = 0; i < 3; i++) { g.save(); g.translate(x, y); g.rotate(i * PI / 3); g.fillRect(-.055, -.2, .11, .4); g.restore() }
    }
  };
  // Left and right sides.
  for (const right of [false, true]) {
    g.save();
    g.beginPath(); g.rect(0, right ? ROW : 0, SIZE, ROW); g.clip();
    g.translate(0, (right ? 2 : 1) * ROW); g.scale(SIZE / L, -ROW / H);
    const s = z => right ? hl - z : z + hl, R = rect;
    SIDE[kind.band](s);
    g.restore()
  }
  // From above, nose at the left; x of the car runs down the canvas.
  g.save();
  g.beginPath(); g.rect(0, 2 * ROW, SIZE, ROW); g.clip();
  g.translate(0, 2.5 * ROW); g.scale(SIZE / L, ROW / W);
  g.translate(hl, 0);
  const gA = S.glass[0], gB = S.glass[1], gC = S.glass[2];
  // Read from in front of the car: turned a quarter.
  const bonnet = (str, z, size, color, wide, flip) => { g.save(); g.translate(z, 0); g.rotate(-PI / 2); g.scale(-1, 1); text(str, 0, 0, size, color, wide, !flip); g.restore() };
  const zN = -hl + .42;
  if (kind.band === 'local') {
    for (const e of [-1, 1]) { shape(BLUE, [-hl + .3, e * .62], [gA + .05, e * .78], [gA + .05, e * .62]); shape(LIME, [-hl, e * .95], [-hl, e * .66], [gA - .1, e * .8], [gA - .1, e * .95]) }
    g.save(); g.translate(zN + .34, 0); g.rotate(-PI / 2); g.scale(-1, 1); g.scale(-1, 1); badge(0, 0, .17, BLUE, BLUE, '#a9c8ee'); g.restore();
    bonnet('POLICIA LOCAL', zN, .11, BLUE, 1);
    rect(gC, hl + .1, -W, W, LIME)
  }
  if (kind.band === 'nacional') {
    rect(gB - .3, gC + .2, -.72, .72, WHITE); bonnet('POLICÍA', zN - .02, .14, WHITE, 1);
    g.save(); g.translate(zN + .32, 0); g.rotate(-PI / 2); badge(0, 0, .15, '#c9a85a', NAVY, '#c9a85a'); g.restore();
    text('5DR', gC - .25, 0, .2, '#8c9096')
  }
  if (kind.band === 'guardia') {
    rect(-hl + .16, gA + .2, -.68, .68, GREEN);
    g.save(); g.translate(zN + .24, 0); g.rotate(-PI / 2); g.scale(1, -1); g.scale(-1, 1); g.scale(-1, -1); g.scale(1, -1); g.scale(1, -1); fasces(0, 0, .42); g.restore();
    rect(gC + .1, hl, -W, W, GREEN)
  }
  // The mirror of the car in front turns it round.
  if (kind.band === 'ambulance') bonnet('AMBULANCIA', -hl + .42, .19, '#e2571c', 1.4, true);
  g.restore();
  // Front (left half) and rear (right half), each seen from outside.
  for (const rear of [false, true]) {
    g.save();
    g.beginPath(); g.rect(rear ? HALF : 0, 3 * ROW, HALF, ROW); g.clip();
    g.translate(rear ? HALF * 1.5 : HALF / 2, 4 * ROW); g.scale(HALF / W, -ROW / H);
    const t = S.tail;
    if (kind.band === 'surete') { rect(-W, W, .7, .8, '#b81f2c'); text('POLICE', 0, .9, .1, '#1b2f57', .9) }
    if (kind.band === 'petit') { rect(-W, W, .62, .76, '#f4c61f'); text('TAXI', 0, .69, .1, '#15171a', .5) }
    if (kind.band === 'taxi') { rect(-.3, .3, S.H - .02, H, '#f6f0d2'); text('TAXI', 0, S.H + .065, .12, '#111418', .4); }
    if (rear) {
      if (kind.band === 'local') {
        // Red and lime chevrons across the tailgate.
        rect(-W, W, .42, H, LIME); g.save(); g.beginPath(); g.rect(-.62, .5, 1.24, .36); g.clip();
        rect(-W, W, 0, 2, RED); g.restore();
        for (const e of [-1, 1]) { g.save(); g.beginPath(); g.rect(e < 0 ? -.62 : 0, .5, .62, .36); g.clip(); for (let i = 0; i < 5; i++) { const x = e * (.1 + i * .26); shape(LIME, [x, .5], [x + e * .13, .5], [x - e * .23, .86], [x - e * .36, .86]) } g.restore() }
        text('POLICIA LOCAL', 0, t - .09, .075, '#15171a', .9, false, 1.2)
      }
      if (kind.band === 'nacional') { text('POLICÍA', -.42, .6, .085, WHITE, .6, false, 1.4, .12); badge(-.52, .82, .09, '#c9a85a', NAVY, '#c9a85a') }
      if (kind.band === 'guardia') { rect(-W, W, .5, H, GREEN); text('GUARDIA CIVIL', 0, t - .2, .08, WHITE, .78, false, 1.2); rect(.42, .6, .6, .68, RED); rect(.42, .6, .62, .66, GOLD) }
      if (kind.band === 'taxi') text('TAXI', .34, t - .13, .08, BLUE)
    }
    if (!rear && kind.band === 'local') for (const e of [-1, 1]) shape(LIME, [e * .52, .3], [e * W, .3], [e * W, .86], [e * .8, .62], [e * .52, .6]);
    if (kind.band === 'ambulance') { rect(-W, W, .8, 1, '#f2d32b'); rect(-W, W, .62, .8, '#e2571c') }
    g.restore()
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map
}
// GLSL: the livery at a point of the body, by the way its surface faces.
const liveryGLSL = kind => { const S = kind.shape, H = S.H + HEAD, W = S.W + .1; return `
      uniform sampler2D liveryMap;
      vec3 livery(vec3 p,vec3 n){
        vec3 a=abs(n);
        float along=p.z/${S.L.toFixed(3)}+.5, up=clamp(p.y/${H.toFixed(3)},.01,.99);
        // Each projection is sampled on its own: choosing between their
        // coordinates would break the mipmaps along the edges.
        vec3 top=texture2D(liveryMap,vec2(along,.375-p.x/${W.toFixed(3)}*.25)).rgb;
        vec3 left=texture2D(liveryMap,vec2(along,.75+up*.25)).rgb, right=texture2D(liveryMap,vec2(1.-along,.5+up*.25)).rgb;
        vec3 nose=texture2D(liveryMap,vec2(.25-p.x/${W.toFixed(3)}*.5,up*.25)).rgb, tail=texture2D(liveryMap,vec2(.75+p.x/${W.toFixed(3)}*.5,up*.25)).rgb;
        return a.y>.72?top:a.x>a.z?(p.x<0.?left:right):n.z<0.?nose:tail;
      }` };

export { paintLivery, liveryGLSL };
