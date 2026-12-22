import * as THREE from 'three';

// Official liveries, painted on one canvas per vehicle and projected onto the
// body: the left side, the right side, the top, and the front beside the rear.
// Everything is drawn in metres. On a side z runs from the nose to the tail
// and y up; the right side is drawn from tail to nose, so texts read properly.
const SIZE = 1024, ROW = 256, HEAD = .3;
const NAVY = '#14264d', BLUE = '#1b4fa3', GREEN = '#0d4f33', WHITE = '#f3f4f2', RED = '#c3201f', GOLD = '#f0b51c';

function paintLivery(kind) {
  const S = kind.shape, L = S.L, H = S.H + HEAD, W = S.W + .1, hl = L / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext('2d');
  g.fillStyle = '#' + new THREE.Color(kind.coat).getHexString();
  g.fillRect(0, 0, SIZE, SIZE);
  const font = (size, weight = 700) => { g.font = weight + ' ' + size + 'px Texto, "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle' };
  // Text centred on (x, y), size metres tall and at most `wide` metres long.
  function text(str, x, y, size, color, wide = 9, flip = false) {
    g.save(); g.translate(x, y); g.scale(flip ? -.01 : .01, -.01);
    font(size * 100); g.fillStyle = color;
    const w = g.measureText(str).width;
    if (w > wide * 100) g.scale(wide * 100 / w, 1);
    g.fillText(str, 0, 0); g.restore()
  }
  const rect = (x0, x1, y0, y1, c) => { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0) };
  const shape = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill() };
  const flag = (x0, x1, y, t) => { rect(x0, x1, y, y + t, RED); rect(x0, x1, y + t, y + 2.6 * t, GOLD); rect(x0, x1, y + 2.6 * t, y + 3.6 * t, RED) };
  // A plain shield: field, border and a crown, a few centimetres across.
  function crest(x, y, r, field, edge) {
    g.fillStyle = edge; g.beginPath(); g.moveTo(x - r, y + r); g.lineTo(x + r, y + r); g.lineTo(x + r, y - r * .2); g.quadraticCurveTo(x + r, y - r, x, y - r * 1.35); g.quadraticCurveTo(x - r, y - r, x - r, y - r * .2); g.fill();
    g.save(); g.translate(x, y); g.scale(.76, .76); g.translate(-x, -y);
    g.fillStyle = field; g.beginPath(); g.moveTo(x - r, y + r); g.lineTo(x + r, y + r); g.lineTo(x + r, y - r * .2); g.quadraticCurveTo(x + r, y - r, x, y - r * 1.35); g.quadraticCurveTo(x - r, y - r, x - r, y - r * .2); g.fill(); g.restore();
    shape(GOLD, [x - r * .8, y + r * 1.1], [x - r, y + r * 1.75], [x - r * .4, y + r * 1.4], [x, y + r * 1.9], [x + r * .4, y + r * 1.4], [x + r, y + r * 1.75], [x + r * .8, y + r * 1.1])
  }
  const [d0, d1, d2] = [S.doors[0], S.doors[1], S.doors[2] ?? S.doors[1] + .9];
  // side: s maps a z on the car to the canvas; it mirrors for the right side.
  const SIDE = {
    // Policía Local: white with the blue band and the Andalusian chequers.
    local(s, m) {
      const a = -hl + .1, b = hl - .1;
      rect(s(a), s(b), .56, .76, BLUE);
      const c = .1, n = Math.floor((b - a) / c);
      for (let i = 0; i < n; i++) for (const r of [0, 1]) if ((i + r) % 2) rect(s(a + i * c), s(a + i * c + c), .76 + r * .055, .815 + r * .055, BLUE);
      text('POLICÍA LOCAL', s((d0 + d2) / 2), .66, .17, WHITE, 1.7);
      text('ALGECIRAS', s((d0 + d2) / 2), .46, .09, BLUE, 1);
      text('092', s(hl - .36), .66, .14, WHITE);
      crest(s(d0 - .2), .92, .055, BLUE, GOLD)
    },
    // Policía Nacional: navy with white doors and the flag along the side.
    nacional(s) {
      rect(s(d0), s(d2), 0, H, WHITE);
      text('POLICÍA', s((d0 + d2) / 2), .67, .24, NAVY, 1.5);
      flag(s(d0), s(d2), .47, .022);
      text('091', s(hl - .38), .78, .15, WHITE);
      crest(s(d0 - .2), .8, .055, NAVY, GOLD)
    },
    // Guardia Civil: white with green doors.
    guardia(s) {
      rect(s(d0), s(d2), 0, H, GREEN);
      rect(s(-hl), s(hl), .52, .56, '#c9d63a');
      text('GUARDIA CIVIL', s((d0 + d2) / 2), .8, .22, WHITE, 1.75);
      text('062', s(hl - .36), .8, .14, GREEN);
      crest(s(d0 - .2), .92, .055, GREEN, GOLD)
    },
    // Taxi of Algeciras: white, a blue diagonal across the front doors.
    taxi(s) {
      shape(BLUE, [s(d0 + .1), .2], [s(d0 + .38), .2], [s(d1 - .06), 1.0], [s(d1 - .34), 1.0]);
      crest(s(d1 - .19), .6, .07, '#2f7fbf', GOLD);
      text('TAXI', s((d1 + d2) / 2), .72, .15, BLUE);
      text('Nº 47', s((d1 + d2) / 2), .56, .09, BLUE)
    },
    // Emergency ambulance: white with yellow and orange.
    ambulance(s) {
      rect(s(-hl), s(hl), .62, .8, '#e2571c'); rect(s(-hl), s(hl), .8, 1.0, '#f2d32b');
      text('AMBULANCIA', s(.9), 1.5, .3, '#e2571c', 2.2);
      text('061', s(1.95), .81, .3, '#123f8f');
      const x = s(-.55), y = 1.52;
      g.fillStyle = '#123f8f';
      for (let i = 0; i < 3; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 3); g.fillRect(-.055, -.2, .11, .4); g.restore() }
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
  const bonnet = (str, z, size, color, wide, flip) => { g.save(); g.translate(z, 0); g.rotate(-Math.PI / 2); g.scale(-1, 1); text(str, 0, 0, size, color, wide, !flip); g.restore() };
  if (kind.band === 'local') bonnet('POLICÍA LOCAL', -hl + .5, .2, BLUE, 1.3);
  if (kind.band === 'nacional') { rect(gB - .3, gC + .2, -W, W, WHITE); bonnet('POLICÍA', -hl + .55, .24, WHITE, 1.2); text('Z-91', (gB + gC) / 2, 0, .3, NAVY) }
  if (kind.band === 'guardia') bonnet('GUARDIA CIVIL', -hl + .5, .2, GREEN, 1.3);
  // The mirror of the car in front turns it round.
  if (kind.band === 'ambulance') bonnet('AMBULANCIA', -hl + .42, .19, '#e2571c', 1.4, true);
  g.restore();
  // Front (left half) and rear (right half), each seen from outside.
  for (const rear of [false, true]) {
    g.save();
    g.beginPath(); g.rect(rear ? 512 : 0, 3 * ROW, 512, ROW); g.clip();
    g.translate(rear ? 768 : 256, 4 * ROW); g.scale(512 / W, -ROW / H);
    const t = S.tail;
    if (kind.band === 'taxi') { rect(-.3, .3, S.H - .02, H, '#f6f0d2'); text('TAXI', 0, S.H + .065, .12, '#111418', .4); }
    if (rear) {
      if (kind.band === 'local') text('POLICÍA LOCAL', 0, t - .12, .09, BLUE, .9);
      if (kind.band === 'nacional') text('POLICÍA', 0, t - .12, .1, WHITE, .9);
      if (kind.band === 'guardia') text('GUARDIA CIVIL', 0, t - .13, .1, GREEN, .9);
      if (kind.band === 'taxi') text('TAXI', .34, t - .13, .08, BLUE)
    }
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
        vec2 uv;
        if(a.y>.72) uv=vec2(along,.375-p.x/${W.toFixed(3)}*.25);
        else if(a.x>a.z) uv=p.x<0.?vec2(along,.75+up*.25):vec2(1.-along,.5+up*.25);
        else uv=n.z<0.?vec2(.25-p.x/${W.toFixed(3)}*.5,up*.25):vec2(.75+p.x/${W.toFixed(3)}*.5,up*.25);
        return texture2D(liveryMap,uv).rgb;
      }` };

export { paintLivery, liveryGLSL };
