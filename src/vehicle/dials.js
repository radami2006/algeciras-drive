// The faces of the instruments, painted on a canvas: one style for each sort
// of vehicle (`dial` in vehicle/interiors.js, and the crafts of cabins.js).
// Each is a function (g, w, h, s): s is what the vehicle is doing now, made by
// vehicle/dashboard.js.
const { PI, cos, sin, max, min, abs, round } = Math;
const text = (g, t, x, y, size, colour = '#eef2f2', weight = 700, align = 'center') => { g.font = weight + ' ' + size + 'px Arial'; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = colour; g.fillText(t, x, y) };
const disc = (g, x, y, r, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill() };
const arc = (g, x, y, r, a, b, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.arc(x, y, r, a, b); g.stroke() };
const ray = (g, x, y, a, r0, r1, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.moveTo(x + cos(a) * r0, y + sin(a) * r0); g.lineTo(x + cos(a) * r1, y + sin(a) * r1); g.stroke() };
const back = (g, w, h, colour) => { g.fillStyle = colour; g.fillRect(0, 0, w, h) };
// A round gauge from 0 to top, with a number every `step`.
function gauge(g, x, y, r, value, top, step, o = {}) {
  const { from = .78 * PI, to = 2.22 * PI, ink = '#eef2f2', face = '#0c0e10', needle = '#f04a2c', rim = null, unit = '', fine = 5, red = 2, scale = 1, size = .19, hub = '#1b1e21' } = o;
  if (rim) disc(g, x, y, r * 1.08, rim);
  disc(g, x, y, r, face);
  const at = v => from + (to - from) * max(0, min(1, v / top)), n = round(top / step);
  for (let i = 0; i <= n * fine; i++) { const v = i * step / fine, main = i % fine === 0; ray(g, x, y, at(v), r * (main ? .8 : .88), r * .96, r * (main ? .035 : .016), v / top >= red ? '#e2412a' : ink) }
  if (size) for (let i = 0; i <= n; i++) { const a = at(i * step); text(g, round(i * step * scale), x + cos(a) * r * .63, y + sin(a) * r * .63, r * size, ink) }
  if (unit) text(g, unit, x, y + r * .42, r * .15, ink, 400);
  ray(g, x, y, at(value), -r * .16, r * .84, r * .05, needle); disc(g, x, y, r * .12, hub)
}
// A small quarter gauge: fuel, temperature, pressure.
function quarter(g, x, y, r, value, mark, o = {}) { gauge(g, x, y, r, value, 1, .5, { from: 1.12 * PI, to: 1.88 * PI, fine: 2, size: 0, ...o }); text(g, mark, x, y + r * .45, r * .32, o.ink || '#eef2f2') }
// Warning lamps: indicators, main beam, brake.
function lamps(g, x, y, s, size, gap) {
  const on = [[s.left, '#35d96b', '◀'], [s.lights, '#4aa3ff', '●'], [s.brake, '#ff4030', '!'], [s.right, '#35d96b', '▶']];
  on.forEach(([lit, c, t], i) => text(g, t, x + (i - 1.5) * gap, y, size, lit ? c : '#24292d'))
}
const fuel = s => s.fuel, clock = s => String(s.hour).padStart(2, '0') + ':' + String(s.minute).padStart(2, '0');

const DIALS = {
  // Two chromed dials and a small screen of amber letters.
  classic(g, w, h, s) {
    back(g, w, h, '#0b0c0d'); const r = h * .44;
    gauge(g, w * .27, h * .53, r, s.km, 220, 20, { rim: '#8f959a', fine: 2, unit: 'km/h', size: .145 }); gauge(g, w * .73, h * .53, r, s.rpm, 7, 1, { rim: '#8f959a', unit: 'x1000', red: .86 });
    text(g, s.gear, w / 2, h * .42, h * .2, '#ffab45'); text(g, clock(s), w / 2, h * .62, h * .09, '#ffab45', 400); quarter(g, w * .455, h * .86, h * .11, fuel(s), 'F'); quarter(g, w * .545, h * .86, h * .11, .5, 'C'); lamps(g, w / 2, h * .12, s, h * .1, h * .15)
  },
  // Deep tubes and a colour display between them.
  twin(g, w, h, s) {
    back(g, w, h, '#08090a'); const r = h * .42;
    gauge(g, w * .23, h * .52, r, s.rpm, 7, 1, { rim: '#3c4247', needle: '#ff6a2c', red: .86, unit: 'rpm' }); gauge(g, w * .77, h * .52, r, s.km, 240, 40, { rim: '#3c4247', needle: '#ff6a2c', unit: 'km/h', fine: 4 });
    g.fillStyle = '#16242c'; g.fillRect(w * .415, h * .2, w * .17, h * .62); text(g, s.km, w / 2, h * .38, h * .2); text(g, s.gear, w / 2, h * .6, h * .15, '#7fd4ef'); text(g, clock(s), w / 2, h * .75, h * .08, '#9fb1ba', 400); lamps(g, w / 2, h * .1, s, h * .1, h * .16)
  },
  // A big rev counter in the middle; the speed in figures.
  race(g, w, h, s) {
    back(g, w, h, '#070708'); gauge(g, w / 2, h * .53, h * .46, s.rpm, 9, 1, { face: '#101113', needle: '#ff2d1f', red: .83, rim: '#2b2d30' });
    disc(g, w / 2, h * .53, h * .2, '#101113'); text(g, s.km, w / 2, h * .51, h * .17); text(g, s.gear, w / 2, h * .8, h * .15, '#ff5a3c');
    for (const [x, v, m] of [[.13, fuel(s), 'F'], [.87, .55, 'OIL']]) quarter(g, w * x, h * .56, h * .22, v, m, { needle: '#ff2d1f' });
    for (let i = 0; i < 10; i++) disc(g, w * (.32 + i * .04), h * .035, h * .022, s.rpm / 9 > .35 + i * .05 ? i > 6 ? '#ff2d1f' : i > 3 ? '#ffb52b' : '#3ddc6a' : '#1c1e20')
  },
  // One screen from side to side.
  digital(g, w, h, s) {
    back(g, w, h, '#060b11'); const c = '#37b6e8';
    arc(g, w * .2, h * .56, h * .36, .75 * PI, 2.25 * PI, h * .05, '#13222d'); arc(g, w * .2, h * .56, h * .36, .75 * PI, (.75 + 1.5 * min(1, s.km / 220)) * PI, h * .05, c); text(g, s.km, w * .2, h * .53, h * .27); text(g, 'km/h', w * .2, h * .75, h * .09, '#8fa6b3', 400);
    arc(g, w * .8, h * .56, h * .36, .75 * PI, 2.25 * PI, h * .05, '#13222d'); arc(g, w * .8, h * .56, h * .36, .75 * PI, (.75 + 1.5 * min(1, s.rpm / 7)) * PI, h * .05, s.rpm > 5.8 ? '#ff5236' : '#52d6a4'); text(g, s.gear, w * .8, h * .53, h * .27); text(g, s.rpm.toFixed(1), w * .8, h * .75, h * .09, '#8fa6b3', 400);
    // The road ahead, turning with the wheel.
    g.strokeStyle = '#3f5666'; g.lineWidth = h * .012; for (const x of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + x * w * .11, h * .82); g.quadraticCurveTo(w / 2 + x * w * .05, h * .5, w / 2 + x * w * .018 + s.steer * w * .06, h * .3); g.stroke() }
    g.fillStyle = '#dfe7ea'; g.fillRect(w * .48, h * .66, w * .04, h * .1); text(g, clock(s), w * .5, h * .12, h * .1, '#cbd7dd', 400); lamps(g, w * .5, h * .92, s, h * .1, h * .17)
  },
  // Amber figures on black, with a row of small gauges.
  amber(g, w, h, s) {
    back(g, w, h, '#0a0a09'); const o = { ink: '#f2a53a', needle: '#f6efe0', rim: '#3a3833' };
    gauge(g, w * .25, h * .5, h * .42, s.km, 180, 20, { ...o, fine: 2, size: .15, unit: 'km/h' }); gauge(g, w * .75, h * .5, h * .42, s.rpm, 5, 1, { ...o, red: .84, unit: 'x1000' });
    [['F', fuel(s)], ['C', .52], ['V', .6], ['P', .3 + s.rpm * .08]].forEach(([m, v], i) => quarter(g, w * (i % 2 ? .545 : .455), h * (i > 1 ? .68 : .34), h * .14, v, m, o)); text(g, s.gear, w / 2, h * .9, h * .13, '#f2a53a'); lamps(g, w / 2, h * .09, s, h * .09, h * .13)
  },
  // An old small car: a single dial, fuel and temperature at its sides.
  single(g, w, h, s) {
    back(g, w, h, '#141312'); gauge(g, w / 2, h * .53, h * .45, s.km, 180, 20, { ink: '#f0e9d6', needle: '#ff7d2a', fine: 2, size: .15, rim: '#5f5b54', unit: 'km/h' });
    g.fillStyle = '#d9d2be'; g.fillRect(w / 2 - h * .15, h * .7, h * .3, h * .08); text(g, String(184213 + round(s.trip / 1000)), w / 2, h * .745, h * .07, '#1a1917');
    for (const [x, v, m] of [[.15, fuel(s), 'F'], [.85, .48, 'C']]) quarter(g, w * x, h * .42, h * .24, v, m, { ink: '#f0e9d6', needle: '#ff7d2a' }); lamps(g, w * .15, h * .85, s, h * .1, h * .15); text(g, s.gear, w * .85, h * .85, h * .15, '#f0e9d6')
  },
  // Bus and lorry: two large dials, air pressure, oil, and a green display.
  lorry(g, w, h, s) {
    back(g, w, h, '#0d0f10'); gauge(g, w * .2, h * .52, h * .4, s.km, 125, 25, { rim: '#4a4f54', unit: 'km/h' }); gauge(g, w * .8, h * .52, h * .4, s.rpm * .45, 3, .5, { rim: '#4a4f54', red: .8, unit: 'x1000', size: 0 });
    g.fillStyle = '#a9c9a0'; g.fillRect(w * .4, h * .5, w * .2, h * .36); text(g, s.gear, w * .45, h * .62, h * .17, '#16241a'); text(g, clock(s), w * .54, h * .6, h * .09, '#16241a'); text(g, round(184213 + s.trip / 1000) + ' km', w / 2, h * .77, h * .08, '#16241a', 400);
    [['AIR 1', .74], ['AIR 2', .7], ['OIL', .5], ['DSL', fuel(s)]].forEach(([m, v], i) => quarter(g, w * (.413 + i * .058), h * .26, h * .1, v, m)); lamps(g, w / 2, h * .07, s, h * .09, h * .15)
  },
  // Motorcycle: a dial and a liquid crystal beside it.
  moto(g, w, h, s) {
    back(g, w, h, '#101214'); gauge(g, w * .36, h * .52, h * .42, s.rpm * 1.4, 12, 2, { red: .84, rim: '#53595e', fine: 4, needle: '#ff3f26' });
    g.fillStyle = '#b9c6b4'; g.fillRect(w * .66, h * .2, w * .3, h * .52); text(g, s.km, w * .81, h * .38, h * .22, '#15201a'); text(g, 'km/h', w * .81, h * .53, h * .08, '#15201a', 400); text(g, s.gear, w * .81, h * .64, h * .12, '#15201a'); lamps(g, w * .81, h * .85, s, h * .1, h * .13)
  },
  scooter(g, w, h, s) {
    back(g, w, h, '#17191b'); gauge(g, w / 2, h * .62, h * .54, s.km, 120, 20, { from: PI * 1.02, to: PI * 1.98, rim: '#7c8186', unit: '', fine: 4 }); text(g, 'km/h', w / 2, h * .8, h * .09, '#cfd4d6', 400); quarter(g, w * .13, h * .6, h * .22, fuel(s), 'F'); lamps(g, w * .86, h * .5, s, h * .1, h * .1)
  },
  // Boats: white faces, revolutions, knots, fuel and trim.
  boat(g, w, h, s) {
    back(g, w, h, '#1a2226'); const o = { ink: '#15191b', face: '#eef0ec', needle: '#d8321f', rim: '#a4abae', hub: '#15191b' };
    gauge(g, w * .19, h * .5, h * .4, s.rpm, 6, 1, { ...o, red: .9, unit: 'rpm' }); gauge(g, w * .5, h * .5, h * .4, s.kn, 60, 10, { ...o, unit: 'nudos' }); quarter(g, w * .74, h * .52, h * .28, fuel(s), 'F', o); quarter(g, w * .91, h * .52, h * .28, .5 + s.pitch, 'TRIM', o)
  },
  // Chart plotters and engine pages on two screens.
  plotter(g, w, h, s) {
    back(g, w, h, '#04121b'); g.strokeStyle = '#0f3a52'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(w * .25, h * .55, h * .13 * i, 0, 2 * PI); g.stroke() } ray(g, w * .25, h * .55, s.time * 1.6 % (2 * PI), 0, h * .4, 4, '#58e08c'); text(g, round(s.head) + '°', w * .25, h * .08, h * .1, '#8fd6f2');
    text(g, s.kn.toFixed(0), w * .66, h * .32, h * .34); text(g, 'nudos', w * .66, h * .56, h * .09, '#8fb3c2', 400); for (let i = 0; i < 4; i++) { g.fillStyle = '#0f3a52'; g.fillRect(w * (.8 + i * .045), h * .15, w * .028, h * .6); g.fillStyle = s.rpm > 5 ? '#ff7a3c' : '#4fd19a'; const k = h * .6 * min(1, s.rpm / 6); g.fillRect(w * (.8 + i * .045), h * .75 - k, w * .028, k) } text(g, clock(s), w * .66, h * .8, h * .12, '#8fd6f2')
  },
  compass(g, w, h, s) { back(g, w, h, '#101416'); disc(g, w / 2, h / 2, h * .46, '#e9ebe6'); for (let i = 0; i < 24; i++) { const a = i * PI / 12 - s.head * PI / 180 - PI / 2; ray(g, w / 2, h / 2, a, h * (i % 6 ? .4 : .36), h * .44, 3, '#1a1d1f'); if (i % 6 === 0) text(g, 'NESO'[i / 6], w / 2 + cos(a) * h * .28, h / 2 + sin(a) * h * .28, h * .13, i ? '#1a1d1f' : '#c22a1c') } ray(g, w / 2, h / 2, -PI / 2, h * .05, h * .4, 4, '#c22a1c') },
  // The classic six of a light aircraft, and the engine beside them.
  six(g, w, h, s) {
    back(g, w, h, '#16181a'); const r = h * .215, X = [.13, .36, .59].map(v => v * w), Y = [.26, .74].map(v => v * h), o = { rim: '#3a3e42' };
    gauge(g, X[0], Y[0], r, s.kn, 200, 40, { ...o, unit: 'KT', from: -PI / 2, to: 1.3 * PI }); horizon(g, X[1], Y[0], r, s); disc(g, X[2], Y[0], r * 1.08, '#3a3e42');
    gauge(g, X[2], Y[0], r, s.ft % 1000 / 100, 10, 1, { unit: 'ALT', from: -PI / 2, to: 1.5 * PI, needle: '#fff' }); ray(g, X[2], Y[0], -PI / 2 + s.ft / 10000 * 2 * PI, 0, r * .5, r * .07, '#fff');
    disc(g, X[0], Y[1], r * 1.08, '#3a3e42'); disc(g, X[0], Y[1], r, '#0c0e10'); for (const k of [-1, 1]) ray(g, X[0], Y[1], k * .3 + (k < 0 ? PI : 0), r * .75, r * .95, 5, '#fff'); ray(g, X[0], Y[1], -s.roll * 1.2, -r * .7, r * .7, 7, '#fff'); text(g, 'GIRO', X[0], Y[1] + r * .5, r * .17, '#cfd4d6', 400);
    disc(g, X[1], Y[1], r * 1.08, '#3a3e42'); disc(g, X[1], Y[1], r, '#0c0e10'); for (let i = 0; i < 12; i++) { const a = i * PI / 6 - s.head * PI / 180 - PI / 2; ray(g, X[1], Y[1], a, r * .84, r * .96, 3, '#fff'); text(g, i % 3 ? i * 3 : 'NESO'[i / 3], X[1] + cos(a) * r * .66, Y[1] + sin(a) * r * .66, r * .2) } text(g, '▲', X[1], Y[1], r * .5, '#f2a53a');
    gauge(g, X[2], Y[1], r, 10 + max(-10, min(10, s.vs)), 20, 5, { ...o, unit: 'V/S', from: 0, to: 2 * PI, size: 0, needle: '#fff' });
    gauge(g, w * .86, Y[0], r, s.rpm * .45, 3, .5, { ...o, unit: 'RPM', size: 0, red: .9 }); quarter(g, w * .8, Y[1], r * .62, fuel(s), 'F', o); quarter(g, w * .93, Y[1], r * .62, .55, 'OIL', o)
  },
  // Glass cockpit: horizon with tapes of speed and height, compass, engines.
  glass(g, w, h, s) {
    back(g, w, h, '#05070a'); g.save(); g.beginPath(); g.rect(w * .03, h * .06, w * .42, h * .88); g.clip(); horizon(g, w * .24, h * .5, h * .7, s, true); g.restore();
    for (const [x, v, step] of [[.03, s.kn, 10], [.375, s.ft, 100]]) { g.fillStyle = '#10151bdd'; g.fillRect(w * x, h * .06, w * .075, h * .88); for (let i = -4; i <= 4; i++) { const q = (round(v / step) + i) * step, y = h * .5 - (q - v) / step * h * .11; if (q >= 0) text(g, q, w * (x + .0375), y, h * .055, '#c9d2d6', 400) } g.fillStyle = '#000'; g.fillRect(w * x, h * .44, w * .075, h * .12); text(g, round(v), w * (x + .0375), h * .5, h * .075, '#6bf08a') }
    const X = w * .64, Y = h * .5, r = h * .38; arc(g, X, Y, r, 0, 2 * PI, 3, '#d7dde0'); for (let i = 0; i < 12; i++) { const a = i * PI / 6 - s.head * PI / 180 - PI / 2; ray(g, X, Y, a, r * .9, r, 3, '#d7dde0'); text(g, i % 3 ? i * 3 : 'NESO'[i / 3], X + cos(a) * r * .76, Y + sin(a) * r * .76, h * .07) } text(g, '▲', X, Y, h * .1, '#f1e04a'); text(g, round(s.head) + '°', X, h * .07, h * .07, '#6bf08a');
    for (const x of [.86, .95]) { arc(g, w * x, h * .3, h * .11, .8 * PI, 2 * PI, 6, '#37424a'); arc(g, w * x, h * .3, h * .11, .8 * PI, (.8 + 1.2 * s.power) * PI, 6, '#6bf08a'); text(g, round(20 + 78 * s.power), w * x, h * .33, h * .075) } text(g, 'N1 %', w * .905, h * .13, h * .055, '#8fd6f2', 400); text(g, s.gearDown ? 'TREN ABAJO' : 'TREN ARRIBA', w * .905, h * .6, h * .055, s.gearDown ? '#6bf08a' : '#8d989e'); text(g, clock(s), w * .905, h * .8, h * .07, '#c9d2d6')
  },
  // Green phosphor.
  fighter(g, w, h, s) {
    const c = '#5dff9a'; back(g, w, h, '#03110a'); g.strokeStyle = '#1b5c38'; g.lineWidth = 4; for (const x of [.01, .35, .69]) g.strokeRect(w * x, h * .03, w * .3, h * .94);
    ray(g, w * .16, h * .5, -s.roll, -h * .32, h * .32, 5, c); ray(g, w * .16, h * .5 + s.pitch * h * .5, 0, -h * .08, h * .08, 5, c); text(g, round(s.head) + '°', w * .16, h * .13, h * .1, c); text(g, round(s.kn), w * .5, h * .25, h * .2, c); text(g, 'KT', w * .5, h * .4, h * .08, c, 400); text(g, round(s.ft), w * .5, h * .65, h * .18, c); text(g, 'FT', w * .5, h * .8, h * .08, c, 400);
    for (const k of [0, 1]) { g.fillStyle = '#0c3a22'; g.fillRect(w * (.75 + k * .11), h * .2, w * .06, h * .6); g.fillStyle = s.burn > .1 ? '#ffb13b' : c; const q = h * .6 * s.power; g.fillRect(w * (.75 + k * .11), h * .8 - q, w * .06, q) } text(g, s.burn > .1 ? 'POSTC.' : 'RPM', w * .835, h * .1, h * .08, c); text(g, s.gearDown ? '▼ ▼ ▼' : '— — —', w * .835, h * .9, h * .08, c)
  },
  tank(g, w, h, s) {
    back(g, w, h, '#1b1e17'); const o = { ink: '#e8e6d2', rim: '#50553f', face: '#0b0d09' }; gauge(g, w * .2, h * .5, h * .4, s.km, 80, 10, { ...o, unit: 'km/h', fine: 2 }); gauge(g, w * .5, h * .5, h * .4, s.rpm * .45, 3, .5, { ...o, size: 0, unit: 'x1000' });
    [['TEMP', .5], ['OIL', .6], ['DSL', fuel(s)], ['V', .66]].forEach(([m, v], i) => quarter(g, w * (i % 2 ? .92 : .76), h * (i > 1 ? .74 : .3), h * .19, v, m, o))
  }
};
function horizon(g, x, y, r, s, square = false) {
  g.save(); g.beginPath(); if (square) g.rect(x - r, y - r, 2 * r, 2 * r); else g.arc(x, y, r, 0, 2 * PI); g.clip();
  g.translate(x, y); g.rotate(s.roll); g.translate(0, s.pitch * r * 1.3); g.fillStyle = '#2f7fc4'; g.fillRect(-3 * r, -4 * r, 6 * r, 4 * r); g.fillStyle = '#8a5a2c'; g.fillRect(-3 * r, 0, 6 * r, 4 * r); g.fillStyle = '#fff'; g.fillRect(-3 * r, -2, 6 * r, 4);
  for (let i = -3; i <= 3; i++) if (i) g.fillRect(-r * (i % 2 ? .12 : .22), -i * r * .2 - 1, r * (i % 2 ? .24 : .44), 3);
  g.restore(); ray(g, x, y, 0, r * .16, r * .42, r * .05, '#ffcf3d'); ray(g, x, y, PI, r * .16, r * .42, r * .05, '#ffcf3d'); disc(g, x, y, r * .04, '#ffcf3d')
}
export { DIALS, text };
