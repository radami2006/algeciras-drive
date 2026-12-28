import { hub } from '../../core/hub.js';
import { T } from '../../scene/world.js';
import { roomLight } from '../../scene/people.js';
import { makeSkin, streetKinds } from '../../scene/streetcars.js';
import { tone } from '../../scene/sfx.js';
import { sfxContext } from '../../vehicle/engine.js';
import { workshop, random } from '../../districts/interiores/piezas.js';
import { addSet } from '../rooms.js';
import { boxes } from '../platos/util.js';
import { glow } from './acto1-rescate.js';

// ---- the quay of El Saladillo, the night all of its windows light up ----
// Metres, floor at 0; yaw 0 looks to -z. The houses stand along z = -15, with the street that comes
// down between them (x -3.6..3.6, z -46..-15); the quay goes from there to the water, at z = 13.
//   the workshop door   in the wall x = -11, z -3.4...6: {x: -9.6, z: -1.4, a: Math.PI / 2}; indoors, {x: -12.6, z: -1}
//   the men             come along the quay from x = 26; five in a row at {x: 3..5, z: -.6..4}
//   Encarna             from {x: .4, z: -30} down to {x: .9, z: -2.4}
//   the neighbours      behind her, x -8..9, z -4..-13: they come by themselves
//   Saúl's car          stops at [11, 3.6]; the patrol car at [19, 1.4]; both come from the right
// stage: {luces: 0 | 1 | 2 | 'varias' | 'todas'} windows, one after another; {gente: 0 | 'baja' | 'cerca'};
//   {ollas: true} pots on the balconies; {coches: null | 'llegan' | 'quietos'}; {foco: true} the torch in a face.
const { PI, sin, cos, min, max, abs, floor } = Math;
const say = f => { const ac = sfxContext(); if (ac) f(ac, ac.currentTime) };
const pot = k => say((ac, t) => { const f = [640, 760, 905, 1080][k % 4]; tone(ac, t, f, f * .96, .16, .07, 'triangle'); tone(ac, t, f * 2.7, f * 2.6, .07, .03) });
// A roller shutter: slats, one after another.
const shutter = () => say((ac, t) => { for (let i = 0; i < 13; i++) tone(ac, t, 190 + (i * 37) % 60, 90, .035, .09, 'square', i * .055 + (i % 3) * .008); tone(ac, t, 120, 50, .12, .2, 'sine', .76) });

// Tyres on wet concrete.
const skid = () => say((ac, t) => { for (let i = 0; i < 9; i++) tone(ac, t, 900 - i * 45, 760 - i * 50, .16, .035, 'sawtooth', .9 + i * .11) });

addSet({
  id: 'ventanas',
  build(kit) {
    this.kit = kit; const room = this;
    const t = this.t = workshop(kit, { rumbo: 0, ambient: 1.5, night: .3, ground: 0x1c242c, warm: 0xaebfe0 }), rnd = random(19);
    t.slab('hormigon', -40, 60, -15, 13, 0, 0x8d8f8a); t.slab('hormigon', -3.6, 3.6, -46, -15, 0, 0x7a7c78); t.box('hormigon', 10, -.9, 13.2, 100, 1.02, .5, 0x9d9f98); t.quad('fuera', [-60, -.8, 13.4], [-60, -.8, 78], [80, -.8, 78], [80, -.8, 13.4], 0x1d3a48);
    for (const x of [-3.4, 3.4]) t.box('hormigon', x, 0, -30.5, .5, .14, 31, 0xa9a89e); t.box('hormigon', -20, 0, -14.2, 33, .14, 1.4, 0xa9a89e); t.box('hormigon', 28, 0, -14.2, 49, .14, 1.4, 0xa9a89e);
    // Boats asleep, bollards, nets; and the lamps of the quay, all of them out.
    for (let i = 0; i < 11; i++) { const x = -26 + i * 7.6 + rnd() * 2, z = 17 + (i % 3) * 5; t.box('madera', x, -.7, z, 1.9, 1, 5.2, [0x6d7a80, 0x2f5f7a, 0x7a3a30, 0x55666a][i % 4], { skip: '' }); t.box('liso', x, .3, z - .6, 1.2, 1, 1.5, 0x8a9290, { skip: '' }); t.rod('metal', [x, .3, z], [x, 5 + i % 3, z], .05, 0x9aa0a4, 5) }
    for (let i = 0; i < 9; i++) t.lathe('metal', -28 + i * 9, 0, 12.2, [[.2, 0], [.14, .1], [.14, .34], [.24, .4], [.2, .5], [0, .52]], 0x2b3036, 10);
    for (const x of [-20, -2, 16, 34]) { t.rod('metal', [x, 0, 10.6], [x, 6, 10.6], .07, 0x4a5358, 7); t.rod('metal', [x, 6, 10.6], [x, 6.2, 9], .05, 0x4a5358, 5); t.box('liso', x, 6.1, 8.8, .34, .1, .7, 0x2b3036, { skip: '' }) }
    for (const [x, z] of [[-6.4, 8.8], [-5.2, 9.4], [24, 7.5]]) { t.block('madera', x, 0, z, 1.1, .5, .9, 0x7a5c3a); t.lathe('tela', x, .5, z, [[.1, 0], [.42, .02], [.36, .2], [.1, .28]], 0x3f6a5a, 12) }
    // ---- the houses ----
    const panes = [], blinds = [], rails = []; this.casas = [];
    const facade = (x, z, yaw, w, floors, tone, shop) => t.at(x, 0, z, yaw, () => {
      const H = 3.3 + floors * 3.05; t.box('yeso', 0, 0, -4, w, H, 8, tone, { foot: .7 }); t.solid(0, -4, w, 8, 0, H); t.box('liso', 0, H, -.1, w + .1, .25, .5, 0xb9b2a2); t.box('liso', 0, 0, .03, w, .8, .06, 0x6d675c); t.box('liso', 0, 3.1, .06, w, .16, .14, 0xb9b2a2);
      // At street level, a door and a shop with its shutter; higher up, windows and balconies.
      t.box('madera', -w / 2 + 1.1, 0, .06, 1.05, 2.3, .08, 0x4a3324); if (shop) { t.box('chapa', w / 2 - 2, .05, .05, 2.6, 2.4, .06, 0x6d7678); t.sign(w / 2 - 2, 2.75, .1, 2.7, .42, shop, { back: '#23404a', ink: '#e9d6a0', px: 220, lit: false }) }
      const n = floor(w / 2.5), gap = w / n;
      for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
        const X = -w / 2 + gap * (i + .5), Y = 3.95 + f * 3.05, tall = (i + f) % 2 === 0, h = tall ? 2 : 1.35, y = tall ? Y - .35 : Y + .1;
        t.box('liso', X, y - .1, .05, 1.35, .1, .16, 0xc9c2b0); t.box('liso', X, y + h, .04, 1.35, .1, .1, 0xc9c2b0); for (const s of [-1, 1]) t.box('liso', X + s * .64, y, .04, .08, h, .1, 0xc9c2b0);
        panes.push({ p: t.point(X, y + h / 2, .02), yaw, w: 1.2, h }); blinds.push({ p: t.point(X, y + h, .05), yaw, w: 1.2, h });
        if (tall) { t.box('hormigon', X, y - .22, .5, 1.75, .12, 1, 0xa8a294, { skip: '' }); rails.push([t.point(X, y - .1, .5), yaw]); for (const s of [-1, 0, 1]) { t.box('metal', X + s * .84, y - .1, .97, .04, 1, .04, 0x3b4448, { skip: '' }) } t.box('metal', X, y + .88, .97, 1.75, .05, .05, 0x3b4448, { skip: '' }); for (let k = 0; k < 9; k++) t.box('metal', X - .7 + k * .175, y - .1, .97, .02, .98, .02, 0x3b4448, { skip: '' }) }
      }
    });
    facade(-9.4, -15, 0, 11.6, 3, 0xc7b48f, 'BAR EL VARADERO'); facade(-21.4, -15.4, 0, 12, 4, 0xb9a58a, 'ULTRAMARINOS'); facade(9.6, -15, 0, 12, 3, 0xbfae94, 'PELUQUERÍA CONCHI'); facade(22, -15.6, 0, 12.4, 4, 0xa9b0a4, 'REDES Y CABOS'); facade(34.6, -15, 0, 12.4, 3, 0xc9b796, '');
    facade(-3.7, -28.3, PI / 2, 10, 3, 0xb7a386, ''); facade(3.7, -28.6, -PI / 2, 10.6, 3, 0xc4b69a, ''); facade(-3.7, -40.4, PI / 2, 14, 2, 0xc9bb9c, ''); facade(3.7, -41, -PI / 2, 14, 3, 0xb0a088, ''); facade(0, -52, 0, 12, 4, 0xb9aa8c, '');
    // ---- the workshop, with its door half torn off ----
    t.box('ladrillo', -15.5, 0, -6.2, 9, 5, 5.4, 0xb8a58c); t.box('ladrillo', -15.5, 0, 3.8, 9, 5, 6.2, 0xb8a58c); t.box('ladrillo', -11.2, 3.5, -1.4, .4, 1.5, 4.2, 0xb8a58c, { skip: '' }); t.solid(-15.5, -6.2, 9, 5.4, 0, 5); t.solid(-15.5, 3.8, 9, 6.2, 0, 5); t.box('ladrillo', -19.8, 0, -1.4, .4, 5, 4.2, 0x8a7c68); t.box('chapa', -15.5, 5, -1, 9.4, .2, 17, 0x5a6468, { skip: '' });
    t.sign(-10.98, 4.2, -1.4, .1, .1, ' ', { lit: false }); t.at(-10.97, 0, -1.4, PI / 2, () => t.sign(0, 4.2, .02, 3.6, .7, 'TALLER NÁUTICO\nNEREA', { back: '#23404a', ink: '#f4ecdb', px: 240, lit: false }));
    boxes(kit.scene, [[0, 1.75, 0, 1.95, 3.4, .06, 0x4f6a72], [0, .5, .04, 1.85, .08, .03, 0x3d5259], [0, 3, .04, 1.85, .08, .03, 0x3d5259]], { x: -10.8, z: .75, a: PI / 2 });
    const leaf = boxes(kit.scene, [[0, 1.7, 0, 1.95, 3.4, .06, 0x4f6a72], [0, .5, .04, 1.85, .08, .03, 0x3d5259], [0, 3, .04, 1.85, .08, .03, 0x3d5259], [.3, 1.4, .035, .5, .7, .03, 0x23303a]], { x: -10.2, z: -3.4, a: PI / 2 }); leaf.rotation.set(-.12, PI / 2 - .6, -.34, 'YXZ'); leaf.position.y = .3;
    boxes(kit.scene, [[-15, .8, -2.4, 1, .6, .6, 0x8a2a22], [-15, .3, -2.4, 1.2, .5, .8, 0x4a3a2c], [-10, .12, 1.6, .5, .24, .4, 0x7a5c3a], [-9.4, .06, 2.2, .7, .12, .1, 0x59646a], [-9.9, .1, -4.4, .9, .06, .25, 0x4f6a72]]);
    // ---- what lights up ----
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), s3 = new T.Vector3(), v = new T.Vector3(), col = new T.Color();
    const glass = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial(), panes.length), roll = new T.InstancedMesh(new T.BoxGeometry(1, 1, .05).translate(0, -.5, 0), new T.MeshLambertMaterial(), panes.length);
    panes.forEach((p, i) => { glass.setMatrixAt(i, m4.compose(p.p, q.setFromAxisAngle(up, p.yaw), s3.set(p.w, p.h, 1))); glass.setColorAt(i, col.set(0x0a1016)); p.warm = [0xffd28a, 0xffe2b0, 0xf6c27a, 0xdfe6ff, 0xffd9a0][floor(rnd() * 5)]; p.k = 0; p.open = 0; roll.setColorAt(i, col.set([0x9aa39a, 0xb3aa94, 0x7f8f8a, 0xa89a80][floor(rnd() * 4)])) });
    for (const m of [glass, roll]) { m.frustumCulled = false; kit.scene.add(m) }
    // The first is a balcony that looks at the quay; then its neighbours, and then all of them.
    const first = panes.findIndex(p => abs(p.p.x - 6) < 3 && p.p.z > -15.2 && p.p.y > 6.5 && p.h > 1.5), second = panes.findIndex((p, i) => i !== first && p.p.x < -5 && p.p.z > -15.2 && p.p.y < 6), order = [first, second, ...panes.map((p, i) => i).filter(i => i !== first && i !== second).map(i => [i, abs(panes[i].p.x) * .5 + abs(panes[i].p.z + 15) * .35 + rnd() * 16]).sort((a, b) => a[1] - b[1]).map(a => a[0])];
    this.lit = 0; this.want = 0; this.rate = 1; let heard = 0;
    t.lamp(4, 7.5, -8.5, 0xffd09a, 1, 30); const warm = t.lights.at(-1); t.lamp(17, 2.4, 2, 0x3a6cff, 1, 18); const blue = t.lights.at(-1); t.lamp(2, 1.55, -1.3, 0xfff0c8, 1, 5); const torch = t.lights.at(-1); t.lamp(-8, 5, 6, 0x9fb8e8, 7, 26);
    // ---- the people ----
    const KINDS = ['nurse', 'flatcap', 'jogger', 'office', 'phone', 'nurse', 'jacket', 'office'], tufts = [0x2b1a15, 0x5b3522, 0x9b958d, 0x1d1512, 0x8a5a2e, 0xb8b4ad], cloth = { nurse: [0x8fa9c4, 0xc49aa4, 0xb9b48f, 0x9a8fb4, 0x7fa08c, 0xd0c8b8], jogger: [0x3f5a86, 0x8a2f3a, 0x2f6a5a, 0x4a4a52], flatcap: [0x8a7a66, 0x6d7a86, 0xa08a7a], jacket: [0x4b5a68, 0x7a4a42, 0x5c6a52], office: [0xa86a7a, 0x7a86a8, 0xc0a878, 0x6a8a7a], phone: [0x5a6a8c, 0x8a5a4a, 0x4a7a6a, 0xb08aa0] };
    this.vecinos = Array.from({ length: 47 }, (_, i) => {
      const row = floor(i / 10), u = (i % 10) - 4.5 + (row % 2) * .4, kind = KINDS[(i * 5 + row) % 8], T0 = cloth[kind], X = u * 1.55 + (rnd() - .5) * .5, Z = -5.6 - row * 1.3 - abs(u) * -.12 + (rnd() - .5) * .5;
      const n = t.person(kind, (rnd() - .5) * 5, -20 - rnd() * 24, PI, { walk: [], top: T0[floor(rnd() * T0.length)] }); n.hidden = true; if (kind === 'office') n.look.hair = tufts[floor(rnd() * 6)];
      n.walk = [[n.x, n.z, 1e9]]; n.near = [X, Z]; n.close = [X * 1.05 + 1.2, Z + 2.2 - (abs(u) > 3 ? 1.4 : 0)]; if (n.close[0] > 3.6 && n.close[1] > -5.2) n.close[1] -= 2.4; n.late = .3 + row * .9 + rnd() * 2.6; n.quick = 1.5 + rnd() * .9;
      if (i % 4 === 1 && kind !== 'phone') { n.armR = [1.55, .12, 1.0, 0]; n.gait[3] = n.look.face + 16 } else if (i % 7 === 2) { n.armR = [.5, .06, 1.55, 0]; n.armL = [.62, .06, 1.6, 0] }
      return n
    });
    // Those who beat pots from their balconies: the first one, where the first light was.
    const near = panes[first].p;
    this.ollas = rails.filter(([p, yaw]) => yaw === 0 && p.z > -16 || abs(p.z + 26) < 5).sort((a, b) => a[0].distanceTo(near) - b[0].distanceTo(near)).slice(0, 14).filter((r, i) => i % 5 !== 3).map(([p, yaw], i) => {
      const n = t.person(['nurse', 'office', 'flatcap'][i % 3], p.x, p.z + (yaw ? 0 : .12), PI - yaw, { y: p.y, walk: [], top: [0xb9b48f, 0xa86a7a, 0x8fa9c4, 0x7fa08c][i % 4] }); n.walk = [[n.x, n.z, 1e9]]; n.hidden = true; if (i % 3 === 1) n.look.hair = tufts[i % 6]; n.rail = p; n.beat = rnd() * 6; n.i = i;
      const g = new T.Group(), can = new T.Mesh(new T.CylinderGeometry(.13, .12, .16, 14), new T.MeshLambertMaterial({ color: [0xc4c8ca, 0xb8332a, 0x9aa0a4][i % 3] })), spoon = new T.Mesh(new T.BoxGeometry(.03, .34, .03), new T.MeshLambertMaterial({ color: 0xb98d56 })); g.add(can, spoon); g.position.set(p.x, p.y + 1.22, p.z); g.rotation.y = yaw; can.position.set(-.12, 0, .34); can.rotation.x = 1.1; g.visible = false; kit.scene.add(g); n.pot = g; return n
    });
    // ---- the cars ----
    const car = (name, paint, crew) => { const k = streetKinds.find(k => k.name === name), g = makeSkin(k); if (!k.fixed) g.userData.paint.set?.(paint); g.visible = false; kit.scene.add(g); const lamps = [-.6, .6].map(x => { const l = glow(); l.position.set(x, .72, -2.25); l.scale.setScalar(2.2); g.add(l); return l }); return { g, lamps, t: 0 } };
    this.suyo = car('hatchback', 0x7a8f6a); this.zeta = car('nacional'); const lamp = [-.42, .42].map(x => { const l = glow(); l.material.color.set(0x3a6cff); l.position.set(x, 1.95, -.1); this.zeta.g.add(l); return l });
    const drive = (c, from, to, turn, time, wait, dt) => { c.t += dt; const u = max(0, min(1, (c.t - wait) / time)), k = 1 - (1 - u) ** 2.2, skid = Math.max(0, (u - .55) / .45); c.g.position.set(from[0] + (to[0] - from[0]) * k, 0, from[1] + (to[1] - from[1]) * k); c.g.rotation.y = PI / 2 - turn * skid * skid * (3 - 2 * skid); c.g.userData.drive.x -= (1 - u) * 18 * dt; return u };
    // The torch in a face.
    const cone = this.cono = new T.Mesh(new T.ConeGeometry(.42, 2.6, 18, 1, true).translate(0, -1.3, 0), new T.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: .08, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); kit.scene.add(cone); cone.visible = false;
    { const a = new T.Vector3(1.25, 1.12, -2.15), b = new T.Vector3(3.1, 1.6, -.5); cone.position.copy(a); cone.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), b.sub(a).normalize()) }
    let hemi = null, k = 0; const night = new T.Color(0x8fa6cc), home = new T.Color(0xffdcae), tint = new T.Color();
    t.animate.push((dt, time) => {
      hemi ??= kit.scene.children.find(o => o.isHemisphereLight);
      // Windows, one after another.
      if (this.lit < this.want) { const was = floor(this.lit); this.lit = min(this.want, this.lit + dt * this.rate); for (let i = was; i < floor(this.lit); i++) { const p = panes[order[i]]; p.on = true; if (time - heard > .3) { heard = time; shutter() } } }
      let moved = false; panes.forEach((p, i) => { if (p.on && p.k < 1 || p.on && p.open < 1) { moved = true; p.open = min(1, p.open + dt * (1.1 + i % 3 * .3)); p.k = min(1, p.k + dt * 5); glass.setColorAt(i, col.set(0x0a1016).lerp(v2.set(p.warm), p.k)); } roll.setMatrixAt(i, m4.compose(blinds[i].p, q.setFromAxisAngle(up, blinds[i].yaw), s3.set(blinds[i].w, max(.04, blinds[i].h * (1 - p.open * (.86 + .1 * sin(i)))), 1))) });
      if (moved || !this.drawn) { this.drawn = true; glass.instanceColor.needsUpdate = roll.instanceMatrix.needsUpdate = true }
      const to = min(1, this.lit / panes.length * 1.25); k += (to - k) * min(1, dt * 1.6); this.k = k;
      hemi.color.copy(night).lerp(home, k * .8); hemi.intensity = .62 + .85 * k; roomLight.folk.value.copy(tint.copy(night).lerp(home, k * .75)).multiplyScalar(.46 + .5 * k); warm.intensity = 60 * k; torch.intensity = this.foco ? 9 : 0;
      // The street comes down.
      for (const n of this.vecinos) {
        if (!this.gente) continue; n.late -= dt; if (n.late > 0) continue; n.hidden = false; const p = this.gente === 'cerca' ? n.close : n.near;
        if (n.goal !== p) { n.goal = p; n.walk = [[p[0] * .28, min(n.z, -15.5)], [p[0] * .6, -13.6], [p[0], p[1], 1e9]].filter(w => w[1] > n.z + .3 || w[2]); n.leg = 0; n.wait = 0; n.speed = n.quick }
        if (n.wait > 1e6 || abs(p[0] - n.x) + abs(p[1] - n.z) < .2) { const e = Math.atan2(sin(PI - Math.atan2(5 - n.x, 1 - n.z) - n.yaw), cos(PI - Math.atan2(5 - n.x, 1 - n.z) - n.yaw)); n.yaw += e * min(1, dt * 4) }
      }
      for (const n of this.ollas) { const on = this.ruido && this.lit > 2.6 + n.i * 1.6; n.hidden = !on; n.pot.visible = on; if (!on) continue; const s = time * 9 + n.beat, hit = sin(s); n.armL = [.95, -.05, .75, 0]; n.armR = [1.15 + .42 * hit, -.05, .9, 0]; n.pot.children[1].position.set(.06, .1 + .1 * hit, .36); n.pot.children[1].rotation.z = .9 + .5 * hit; if (hit > .9 && !(n.was > .9)) pot(n.i); n.was = hit }
      // The cars.
      if (this.autos) { const now = this.autos === 'quietos' ? 99 : dt; for (const c of [this.suyo, this.zeta]) c.g.visible = true; drive(this.suyo, [52, 5.4], [11, 3.6], .75, 2.1, 0, now); drive(this.zeta, [60, 3.2], [19, 1.6], -.5, 2.2, .9, now) } else { for (const c of [this.suyo, this.zeta]) { c.g.visible = false; c.t = 0 } }
      const f = this.autos ? floor(time * 5) % 2 : -1; lamp.forEach((l, i) => { l.visible = f === i; l.scale.setScalar(3.4) }); blue.intensity = this.autos && this.zeta.t > 2 ? 30 * (.4 + .6 * abs(sin(time * 8))) : 0; blue.position.set(this.zeta.g.position.x, 2.4, this.zeta.g.position.z)
    });
    const v2 = new T.Color();
    this.vaciar = () => { for (const p of panes) { p.on = false; p.k = p.open = 0 } panes.forEach((p, i) => glass.setColorAt(i, col.set(0x0a1016))); this.lit = 0; k = 0; this.drawn = false; for (const n of this.vecinos) { n.hidden = true; n.goal = null; n.x = (rnd() - .5) * 5; n.z = -20 - rnd() * 24; n.late = .3 + rnd() * 5; n.walk = [[n.x, n.z, 1e9]]; n.leg = 0 } };
    t.done(); this.stage({})
  },
  stage({ luces = 0, gente = 0, ollas = false, coches = null, foco = false }) {
    // From the start again: a scene seen twice begins in the dark.
    if (!luces && this.lit) this.vaciar();
    this.want = luces === 'todas' ? 999 : luces === 'varias' ? 26 : luces; this.want = min(this.want, 128); this.rate = luces === 'todas' ? 13 : luces === 'varias' ? 4.5 : 3; this.gente = gente; this.ruido = ollas; if (coches === 'llegan' && !this.autos) skid(); this.autos = coches; this.cono.visible = foco === true; this.foco = foco
  }
});
