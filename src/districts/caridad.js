import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, segments, sin } from '../core/network.js';
import { floorObstacle, insideRing, localObstacle, rampObstacle, solidBox, solidCircle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, add, blob, box, cells, col, cover, cylinder, polygon, pos, quad, tri } from '../scene/world.js';
import { fanPalm, grove, palm } from '../scene/vegetation.js';
import { terrace } from '../scene/barrios.js';
import { frontTint } from '../scene/facades.js';
import { localFrame } from '../scene/landmarks.js';
import { parked, parkingColors } from '../scene/streets.js';
import { seat } from '../scene/waterfront.js';
import { urbanData } from '../data/urban.js';
import { roadWidth } from '../scene/markings.js';
import { foliageTint } from './paseo.js';
import { lightMaterial } from '../scene/daylight.js';
register({ get caridad() { return caridad } });

// Mercado Ingeniero Torroja, the Barrio de la Caridad and the two stations.
// Streets, footprints and points come from the cadastre extract and
// OpenStreetMap in the city grid (market way 126855342, Capilla de la Caridad
// way 307229767, Plaza Juan de Lima way 1080333349, Kursaal way 734618447,
// train station way 22732991, bus station way 809572177, Hotel Octavio way
// 22684640, Parking Hispano way 258870823). The market shell follows the 1935
// drawings as published by Mercasa and the IETcc: a 47.6 m spherical cap,
// R = 44.1 m, on eight pillars with cylindrical visors and an octagonal
// skylight. Colours and massing were checked against Wikimedia Commons
// photographs and PNOA, used only as references. Every texture is drawn here;
// no photograph, trace or third-party image is included.
const caridad = (() => {
  function generator(s) {
    return () => {
      s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296
    }
  }
  const hash = (a, b) => {
    const s = sin(a * 12.9898 + b * 78.233) * 43758.5453;
    return s - floor(s)
  };
  const G = (x, z) => elevation(x, z);

  // Geometry drawn in absolute world coordinates; add() would move it.
  function site(x, z, fn) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(fn)
  }

  // ------------------------------------------------------------- texture --
  // Cells 0-31 are 256 px tiles that repeat once per bay and storey. Cells
  // 32-95 are 512 x 64 signs in the lower half of the same sheet.
  const signNames = [], signStyles = [], GLASS = 64;

  function sign(text, bg = '#f4f1e8', fg = '#23272b') {
    let i = signNames.indexOf(text);
    if (i < 0) {
      // Slot 32 is plain glass. The shadow pass leaves out cell 64, so panes
      // drawn with it let the sun into the market.
      if (signNames.length === 32) {
        signNames.push('');
        signStyles.push(['#a9c9d2', '#a9c9d2'])
      }
      i = signNames.push(text) - 1;
      signStyles.push([bg, fg]);
      if (i > 63) throw Error('Caridad sign sheet is full')
    }
    return 32 + i
  }

  function paintSheet(c) {
    const paint = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h)
    };
    const rnd = generator(1935);
    const glass = (x, y, w, h, dark = '#1c262d', light = '#4b5f69') => {
      const g = c.createLinearGradient(x, y, x + w * .3, y + h);
      g.addColorStop(0, dark);
      g.addColorStop(.6, light);
      g.addColorStop(1, dark);
      paint(x, y, w, h, g);
      paint(x, y, w, h * .08, '#06080a80')
    };
    const stucco = (color, grain = 1) => {
      paint(0, 0, 256, 256, color);
      for (let i = 0; i < 700 * grain; i++)
        paint(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2, rnd() < .5 ? '#0000000a' : '#ffffff12');
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#2b241c22');
      g.addColorStop(.14, '#2b241c00');
      g.addColorStop(1, '#2b241c10');
      paint(0, 0, 256, 256, g)
    };
    // Window opening shared by cells 0-9: the shader lowers a shutter in it.
    const casement = (frame, x = 69, y = 44, w = 118, h = 136, sill = '#d9d2c4') => {
      paint(x - 7, y - 7, w + 14, h + 12, '#00000022');
      paint(x - 4, y - 4, w + 8, h + 8, frame);
      glass(x, y, w, h);
      paint(x + w / 2 - 3, y, 6, h, frame);
      if (sill) {
        paint(x - 14, y + h + 4, w + 28, 8, sill);
        paint(x - 14, y + h + 12, w + 28, 6, '#00000030')
      }
    };
    const brick = (color, mortar) => {
      paint(0, 0, 256, 256, mortar);
      for (let y = 0, r = 0; y < 256; y += 16, r++)
        for (let x = -32; x < 256; x += 64) {
          paint(x + (r % 2) * 32 + 2, y + 2, 60, 12, color);
          paint(x + (r % 2) * 32 + 2, y + 2, 60, 12, rnd() < .5 ? `rgba(0,0,0,${rnd() * .18})` : `rgba(255,240,220,${rnd() * .14})`)
        }
    };
    const slats = (x, y, w, h, base, line) => {
      paint(x, y, w, h, base);
      for (let t = y + 6; t < y + h; t += 12) {
        paint(x, t, w, 3, line);
        paint(x, t + 3, w, 2, '#ffffff30')
      }
    };
    const draw = [
      // 0 white render, aluminium window
      () => { stucco('#f3efe6'); casement('#cfd2cf') },
      // 1 ochre render, balcony door
      () => { stucco('#dfb873'); casement('#6b4a32', 72, 28, 112, 218, null) },
      // 2 cream render, window with iron grille
      () => {
        stucco('#eee3cb');
        casement('#4a3a2e');
        for (let x = 66; x < 192; x += 15) paint(x, 40, 4, 146, '#1f2224');
        for (const y of [54, 112, 168]) paint(62, y, 132, 4, '#1f2224')
      },
      // 3 exposed brick, bronze aluminium
      () => { brick('#a4563d', '#cdbfae'); casement('#5d5148', 54, 46, 148, 128, '#e5ded0'); paint(0, 0, 256, 10, '#e5ded0') },
      // 4 beige tower, wide window
      () => { stucco('#ddd0b8'); casement('#8a8d8c', 38, 46, 180, 134); paint(98, 46, 5, 134, '#8a8d8c'); paint(153, 46, 5, 134, '#8a8d8c') },
      // 5 old house, tall door-window with green louvres
      () => {
        stucco('#f7f3ea');
        casement('#2f5a45', 78, 30, 100, 214, null);
        for (const x of [42, 182]) {
          paint(x, 30, 32, 214, '#2f5a45');
          for (let t = 38; t < 240; t += 9) paint(x + 3, t, 26, 3, '#1d3b2d')
        }
      },
      // 6 historic window with moulded surround
      () => {
        stucco('#f0e2a9');
        paint(48, 14, 160, 190, '#fbf6e4');
        paint(38, 8, 180, 14, '#fffaf0');
        paint(38, 22, 180, 5, '#00000026');
        casement('#5b3a2a', 69, 44, 118, 136, '#fffaf0');
        paint(0, 244, 256, 12, '#fbf6e4')
      },
      // 7 salmon render
      () => { stucco('#e6a587'); casement('#efece4', 72, 38, 112, 156, '#e8e1d4') },
      // 8 ribbon window between concrete spandrels
      () => {
        stucco('#d4d3cd');
        glass(0, 40, 256, 138);
        for (let x = 0; x < 256; x += 64) paint(x, 40, 6, 138, '#9fa5a5');
        paint(0, 178, 256, 7, '#f0efe9')
      },
      // 9 glazed gallery (mirador)
      () => {
        stucco('#e9ddc4');
        paint(14, 22, 228, 210, '#f4f1e8');
        for (let k = 0; k < 3; k++) glass(24 + k * 72, 34, 64, 138, '#27343b', '#6b838b');
        paint(24, 184, 208, 38, '#ded6c4')
      },
      // 10 party wall, weathered grey render
      () => {
        stucco('#d6d0c4', 2);
        for (let i = 0; i < 5; i++) {
          const x = rnd() * 230, h = 60 + rnd() * 160;
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#4a403416');
          g.addColorStop(1, '#4a403400');
          paint(x, 0, 8 + rnd() * 20, h, g)
        }
      },
      // 11 plain light render
      () => { stucco('#f1ede2') },
      // 12 closed roller shutter
      () => {
        stucco('#d9d1c2');
        paint(12, 16, 232, 240, '#5f6464');
        slats(18, 46, 220, 210, '#aab0af', '#7d8383');
        paint(18, 22, 220, 24, '#8d9393');
        paint(122, 226, 12, 8, '#3f4444')
      },
      // 13 glazed shop front: reflections, a dim interior and a low display
      () => {
        stucco('#cfc6b6');
        paint(8, 14, 240, 242, '#30343a');
        paint(14, 20, 228, 34, '#3f454b');
        glass(16, 60, 224, 184, '#1b2226', '#52646b');
        paint(28, 196, 122, 36, '#d8cfbd66');
        paint(28, 228, 122, 6, '#00000055');
        for (const [x, w, h] of [[42, 26, 48], [82, 34, 32], [124, 20, 58]]) paint(x, 196 - h, w, h, '#c9bfae2e');
        for (let x = 30; x < 160; x += 52) paint(x, 66, 28, 6, '#fff2c255');
        c.save();
        c.translate(128, 150);
        c.rotate(-.5);
        paint(-20, -150, 34, 300, '#dfeaf017');
        paint(34, -150, 12, 300, '#dfeaf012');
        c.restore();
        for (const x of [164, 236]) paint(x, 60, 5, 184, '#c6c9c6');
        paint(176, 146, 5, 42, '#c6c9c6');
        paint(16, 244, 224, 12, '#6d6a64')
      },
      // 14 residential entrance with intercom
      () => {
        stucco('#e3d9c6');
        paint(0, 196, 256, 60, '#8f857a');
        paint(56, 24, 144, 232, '#c9c0ae');
        paint(68, 38, 120, 218, '#3a2e27');
        for (const x of [76, 132]) {
          glass(x, 50, 48, 148, '#1b2023', '#4a565a');
          for (let y = 58; y < 196; y += 28) paint(x, y, 48, 3, '#191614');
          paint(x + 22, 50, 3, 148, '#191614')
        }
        paint(116, 202, 6, 30, '#c9a45c');
        paint(207, 112, 22, 54, '#b9bdbc');
        for (let y = 122; y < 160; y += 9) paint(212, y, 12, 4, '#4a4f51')
      },
      // 15 garage door
      () => {
        stucco('#d8cfbe');
        paint(14, 36, 228, 220, '#4b4f4d');
        slats(22, 46, 212, 210, '#8c6f55', '#5d4735');
        paint(186, 4, 52, 28, '#f2efe6');
        c.strokeStyle = '#c02a22';
        c.lineWidth = 6;
        c.beginPath();
        c.arc(212, 18, 10, 0, 7);
        c.stroke()
      },
      // 16 ground floor window with reja over a tiled plinth
      () => {
        stucco('#f1ebdd');
        paint(0, 190, 256, 66, '#9a8a78');
        for (let x = 0; x < 256; x += 32) paint(x, 190, 2, 66, '#7c6e60');
        casement('#4b3c30', 66, 46, 124, 124);
        for (let x = 62; x < 196; x += 14) paint(x, 38, 4, 142, '#1c1f21');
        for (const y of [38, 106, 176]) paint(58, y, 140, 4, '#1c1f21')
      },
      // 17 bar or cafe front
      () => {
        stucco('#d8cbb4');
        paint(8, 14, 240, 242, '#4a3326');
        glass(18, 58, 220, 148, '#1b1512', '#53433a');
        for (const x of [50, 108, 166]) {
          paint(x, 58, 3, 42, '#111');
          paint(x - 10, 100, 23, 11, '#ffe9ad')
        }
        paint(18, 206, 220, 50, '#6d4a33');
        paint(18, 202, 220, 7, '#b58e65');
        for (const x of [88, 164]) paint(x, 58, 6, 148, '#4a3326')
      },
      // 18 iron railing, transparent between the bars
      () => {
        c.clearRect(0, 0, 256, 256);
        for (let x = 4; x < 256; x += 26) paint(x, 0, 8, 256, '#202426');
        paint(0, 0, 256, 18, '#202426');
        paint(0, 224, 256, 14, '#202426');
        paint(0, 48, 256, 7, '#202426')
      },
      // 19 green and white awning canvas
      () => {
        paint(0, 0, 256, 256, '#f0ede2');
        for (let x = 0; x < 256; x += 64) paint(x, 0, 32, 256, '#5a9f78')
      },
      // 20 plain canvas, tinted by the vertex colour
      () => {
        paint(0, 0, 256, 256, '#ffffff');
        for (let x = 0; x < 256; x += 85) paint(x, 0, 3, 256, '#00000018');
        paint(0, 232, 256, 24, '#00000016')
      },
      // 21 neutral render, tinted by the vertex colour
      () => { stucco('#ffffff', 1.4) },
      // 22 terracotta brick of the market
      () => { brick('#b05a3c', '#d8c5ae') },
      // 23 clerestory glazing with mullions
      () => {
        glass(0, 0, 256, 256, '#1b252b', '#3f535c');
        for (let x = 0; x < 256; x += 42) paint(x, 0, 7, 256, '#d9ddd8');
        paint(0, 0, 256, 9, '#d9ddd8');
        paint(0, 124, 256, 7, '#d9ddd8')
      },
      // 24 green stained glass of the Florida
      () => {
        paint(0, 0, 256, 256, '#18392e');
        for (let y = 0; y < 256; y += 32)
          for (let x = 0; x < 256; x += 42)
            paint(x + 3, y + 3, 36, 26, ['#2f7a58', '#3d9168', '#25604a', '#58a179', '#2b6e63'][floor(rnd() * 5)]);
        paint(124, 0, 9, 256, '#7b2b22')
      },
      // 25 blue mosaic
      () => {
        paint(0, 0, 256, 256, '#b9c9d4');
        for (let y = 0; y < 256; y += 16)
          for (let x = 0; x < 256; x += 16)
            paint(x + 1, y + 1, 14, 14, ['#2c5f91', '#3b77a8', '#24507e', '#5791b8', '#336b9c'][floor(rnd() * 5)])
      },
      // 26 clay roof tiles
      () => {
        paint(0, 0, 256, 256, '#8d4630');
        for (let x = 0; x < 256; x += 32)
          for (let y = 0; y < 256; y += 64) {
            paint(x + 4, y + 2, 24, 60, ['#bd6a48', '#c87955', '#aa5b3d', '#cd8a62'][floor(rnd() * 4)]);
            paint(x + 8, y + 2, 7, 60, '#ffffff1c')
          }
      },
      // 27 flat roof tiles
      () => {
        paint(0, 0, 256, 256, '#b8907a');
        for (let y = 0; y < 256; y += 32)
          for (let x = 0; x < 256; x += 32) paint(x + 2, y + 2, 28, 28, rnd() < .5 ? '#c99c82' : '#bd8c72')
      },
      // 28 blue-grey curtain glazing
      () => {
        glass(0, 0, 256, 256, '#2c4252', '#7798a8');
        for (let x = 0; x < 256; x += 64) paint(x, 0, 5, 256, '#c3cccd');
        for (const y of [0, 176]) paint(0, y, 256, 8, '#c3cccd')
      },
      // 29 dark granite
      () => {
        paint(0, 0, 256, 256, '#4d4f52');
        for (let i = 0; i < 1800; i++) paint(rnd() * 256, rnd() * 256, 2, 2, rnd() < .5 ? '#8a8d90' : '#242527');
        for (let x = 0; x < 256; x += 128) paint(x, 0, 2, 256, '#2a2b2c');
        paint(0, 127, 256, 2, '#2a2b2c')
      },
      // 30 weathering steel
      () => {
        paint(0, 0, 256, 256, '#7b4528');
        for (let i = 0; i < 900; i++) paint(rnd() * 256, rnd() * 256, 3 + rnd() * 8, 4 + rnd() * 22,
          ['#8d512d', '#643520', '#9c6238', '#5a3120'][floor(rnd() * 4)] + '66');
        paint(0, 0, 3, 256, '#3b2116')
      },
      // 31 azulejo retablo
      () => {
        paint(0, 0, 256, 256, '#e8b33e');
        paint(14, 14, 228, 228, '#2d548b');
        paint(28, 28, 200, 200, '#f4f0df');
        for (let t = 28; t < 228; t += 25) {
          paint(t, 28, 1, 200, '#c9c2a8');
          paint(28, t, 200, 1, '#c9c2a8')
        }
        c.fillStyle = '#3a5f98';
        c.beginPath();
        c.moveTo(128, 56);
        c.lineTo(194, 212);
        c.lineTo(62, 212);
        c.fill();
        c.beginPath();
        c.arc(128, 74, 28, 0, 7);
        c.fill();
        c.fillStyle = '#e2a93a';
        c.beginPath();
        c.arc(128, 78, 16, 0, 7);
        c.fill()
      }
    ];
    draw.forEach((fn, i) => {
      c.save();
      c.translate(i % 8 * 256, floor(i / 8) * 256);
      c.beginPath();
      c.rect(0, 0, 256, 256);
      c.clip();
      fn();
      c.restore()
    });
    signNames.forEach((text, i) => {
      const x = i % 4 * 512, y = 1024 + floor(i / 4) * 64, [bg, fg] = signStyles[i];
      paint(x, y, 512, 64, bg);
      paint(x, y + 59, 512, 5, '#00000022');
      c.fillStyle = fg;
      c.font = 'bold 40px Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x + 256, y + 32, 480)
    })
  }

  let P = [], U = [], C = [], RP = [], RU = [], RC = [];
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  const skin = new T.MeshBasicMaterial({ map: texture, vertexColors: true, side: T.DoubleSide });
  const msaa = new URLSearchParams(location.search).get('efectos') !== '0';
  const patch = cutout => shader => {
    if (cutout && msaa) shader.fragmentShader = 'float ironwork=1.;\n' + shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=ironwork;');
    shader.fragmentShader = '#define OWN_PANES\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      float ownPane=0.; // lit by daylight.js after dark
      float cell=floor(vMapUv.x/128.);
      vec2 raw=vec2(vMapUv.x-cell*128.,vMapUv.y);
      vec2 dx=dFdx(vMapUv), dy=dFdy(vMapUv);
      vec3 base;
      if(cell<31.5){
        vec2 p=fract(raw);
        vec2 slot=vec2(mod(cell,8.),floor((cell+.5)*.125));
        vec4 texel=textureGrad(map,(slot+.006+.988*p)*.125,dx*.123,dy*.123);
        ${cutout ? (msaa ? 'if(texel.a<.06) discard; ironwork=texel.a;' : 'if(texel.a<.3) discard;') : ''}
        base=texel.rgb;
        if(cell<7.5){
          vec4 r=cell<.5?vec4(.27,.172,.73,.703):cell<1.5?vec4(.281,.11,.719,.96):cell<2.5?vec4(.27,.172,.73,.703):
            cell<3.5?vec4(.211,.18,.789,.68):cell<4.5?vec4(.148,.18,.852,.703):cell<5.5?vec4(.305,.117,.695,.953):
            cell<6.5?vec4(.27,.172,.73,.703):vec4(.281,.148,.719,.758);
          vec3 h=fract(vec3(floor(raw.x),floor(raw.y),cell+1.)*vec3(.1031,.11369,.13787));
          h+=dot(h,h.yzx+19.19);
          float k=fract((h.x+h.y)*h.z);
          float drop=k<.3?0.:k>.86?1.:fract(k*7.31);
          if(p.x>r.x && p.x<r.z && p.y>r.y && p.y<r.w)ownPane=p.y<r.y+(r.w-r.y)*drop?.3:.6;
          if(p.x>r.x && p.x<r.z && p.y>r.y && p.y<r.y+(r.w-r.y)*drop){
            float slat=fract(p.y*26.);
            float far=smoothstep(.004,.02,max(length(dx),length(dy)));
            vec3 pvc=cell>4.5 && cell<5.5?vec3(.07,.17,.12):fract(k*3.7)<.72?vec3(.77,.76,.71):vec3(.42,.3,.21);
            base=pvc*mix(.66+.34*smoothstep(0.,.35,slat),.89,far);
          }
        }
      }else{
        float s=cell-32.;
        vec2 slot=vec2(mod(s,4.),floor((s+.5)*.25));
        vec2 p=clamp(raw,.004,.996);
        base=textureGrad(map,vec2((slot.x+p.x)*.25,.5+(slot.y+p.y)*.03125),
          dx*vec2(.25,.03125),dy*vec2(.25,.03125)).rgb;
      }
      diffuseColor.rgb*=base;
    `)
  };
  skin.onBeforeCompile = patch(false);
  skin.customProgramCacheKey = () => 'caridad-walls';
  lightMaterial(skin, 'architecture');
  // Railings get their own program: discard would cost the walls their early depth test.
  // With MSAA their coverage follows the texture, so far bars fade instead of thickening.
  const ironwork = new T.MeshBasicMaterial({ map: texture, vertexColors: true, side: T.DoubleSide, alphaToCoverage: msaa });
  ironwork.onBeforeCompile = patch(true);
  ironwork.customProgramCacheKey = () => 'caridad-rails';
  lightMaterial(ironwork, 'architecture');

  function flushSkin(parent) {
    for (const [p, u, c, mat] of [[P, U, C, skin], [RP, RU, RC, ironwork]]) {
      if (!p.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
      parent.add(new T.Mesh(g, mat))
    }
    P = [];
    U = [];
    C = [];
    RP = [];
    RU = [];
    RC = []
  }
  const baseFlush = hub.flushFronts;
  hub.flushFronts = parent => {
    baseFlush(parent);
    flushSkin(parent)
  };

  // A textured quad in world coordinates. a and b are the bottom corners,
  // left to right as seen from outside; c and d the top ones.
  function tx(a, b, c, d, cell, cols = 1, rows = 1, light = 1, tint = 0xffffff, off = 0) {
    const u0 = cell * 128 + off + .001, u1 = cell * 128 + off + cols - .001;
    const v0 = cell < 32 ? rows - .001 : .999, v1 = .001;
    const rail = cell === 18, p = rail ? RP : P, t = rail ? RC : C;
    p.push(...a, ...b, ...c, ...a, ...c, ...d);
    (rail ? RU : U).push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    const k = col(tint);
    for (const f of [.8, .8, 1, .8, 1, 1]) t.push(k.r * light * f, k.g * light * f, k.b * light * f)
  }

  // ----------------------------------------------------------- geometry --
  function area(r) {
    let s = 0;
    for (let i = 0; i < r.length; i++) {
      const [a, b] = r[i], [c, d] = r[(i + 1) % r.length];
      s += a * d - c * b
    }
    return s / 2
  }
  const ringOf = p => {
    const r = [];
    for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]);
    return r
  };

  // A wall frame from a to b, left to right as seen from outside. pt(s, y, t)
  // places a point s metres along the wall and t metres in front of it.
  function framer(a, b) {
    const d = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d;
    return {
      a, b, d, u, v, nx: -v, nz: u,
      light: .84 + .2 * (u * .55 + v * .65),
      pt: (s, y, t = 0) => [a[0] + u * s - v * t, y, a[1] + v * s + u * t]
    }
  }

  function edges(ring) {
    const r = area(ring) > 0 ? ring.slice().reverse() : ring, out = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length];
      if (hypot(b[0] - a[0], b[1] - a[1]) > .08) out.push(framer(a, b))
    }
    return out
  }

  function face(F, s0, s1, y0, y1, color, t = 0, f = F.light) {
    quad(F.pt(s0, y0, t), F.pt(s1, y0, t), F.pt(s1, y1, t), F.pt(s0, y1, t), color, f)
  }

  function skinFace(F, s0, s1, y0, y1, cell, cols, rows, t = 0, tint = 0xffffff, off = 0) {
    tx(F.pt(s0, y0, t), F.pt(s1, y0, t), F.pt(s1, y1, t), F.pt(s0, y1, t), cell, cols, rows, F.light, tint, off)
  }

  // A box in wall coordinates.
  function block(F, s0, s1, y0, y1, t0, t1, color) {
    const p = (s, y, t) => F.pt(s, y, t), l = F.light;
    quad(p(s0, y0, t1), p(s1, y0, t1), p(s1, y1, t1), p(s0, y1, t1), color, l);
    quad(p(s0, y0, t0), p(s0, y0, t1), p(s0, y1, t1), p(s0, y1, t0), color, l * .76);
    quad(p(s1, y0, t1), p(s1, y0, t0), p(s1, y1, t0), p(s1, y1, t1), color, l * .76);
    quad(p(s0, y1, t0), p(s0, y1, t1), p(s1, y1, t1), p(s1, y1, t0), color, 1.1);
    quad(p(s0, y0, t0), p(s1, y0, t0), p(s1, y0, t1), p(s0, y0, t1), color, .55)
  }

  // Round opening or medallion on a wall.
  function rondel(F, s, y, r, color, t, ratio = 1, from = 0, to = 2 * PI, n = 18) {
    const c = F.pt(s, y, t), at = a => F.pt(s + r * cos(a), y + r * ratio * sin(a), t);
    for (let i = 0; i < n; i++) tri(c, at(from + (to - from) * i / n), at(from + (to - from) * (i + 1) / n), color)
  }

  function arch(F, s, y0, spring, w, color, t) {
    face(F, s - w / 2, s + w / 2, y0, spring, color, t);
    rondel(F, s, spring, w / 2, color, t, 1, 0, PI, 12)
  }

  function signFace(F, s0, s1, y0, y1, id, t = .07) {
    skinFace(F, s0, s1, y0, y1, id, 1, 1, t)
  }

  function floorOf(ring) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length], n = max(1, Math.ceil(hypot(c - a, d - b) / 4));
      for (let k = 0; k < n; k++) {
        const g = G(a + (c - a) * k / n, b + (d - b) * k / n);
        lo = min(lo, g);
        hi = max(hi, g)
      }
    }
    return [lo, hi]
  }

  function cap(ring, y, color) {
    terrace(ring.flat(), y, color)
  }

  // Plinth that follows the pavement, so no wall floats on a slope.
  function plinth(F, y, cell = 29, tint = 0xffffff, t = .03) {
    const n = max(1, Math.ceil(F.d / 4));
    for (let k = 0; k < n; k++) {
      const s0 = F.d * k / n, s1 = F.d * (k + 1) / n;
      const p = F.pt(s0, 0, 0), q = F.pt(s1, 0, 0);
      const g0 = G(p[0], p[2]) - .55, g1 = G(q[0], q[2]) - .55;
      if (min(g0, g1) >= y) continue;
      tx(F.pt(s0, min(g0, y - .02), t), F.pt(s1, min(g1, y - .02), t), F.pt(s1, y, t), F.pt(s0, y, t),
        cell, max(1, (s1 - s0) / 2), 1, F.light, tint)
    }
  }

  // Push scenery off the carriageways and their kerbs.
  function clear(p, margin) {
    let [x, z] = p;
    for (let k = 0; k < 4; k++) {
      const n = nearest(x, z);
      if (!n) break;
      const need = roadWidth(n.s) / 2 + margin;
      if (n.dist >= need) break;
      const ux = n.dist > .01 ? (x - n.x) / n.dist : -(n.s.Z - n.s.z) / n.s.d,
        uz = n.dist > .01 ? (z - n.z) / n.dist : (n.s.X - n.s.x) / n.s.d;
      x = n.x + ux * (need + .02);
      z = n.z + uz * (need + .02)
    }
    return [x, z]
  }
  const roadGap = (x, z) => {
    const n = nearest(x, z);
    return n ? n.dist - roadWidth(n.s) / 2 : 99
  };

  // ------------------------------------------------- footprints of the zone --
  const inZone = (x, z) => x > -900 && x < -300 && z > 40 && z < 500 || x > -570 && x < -420 && z > -12 && z <= 40;
  const own = [], lookup = new Map();
  for (const b of buildings) {
    const ring = ringOf(b[1]);
    let x = 0, z = 0;
    for (const [a, c] of ring) {
      x += a / ring.length;
      z += c / ring.length
    }
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const [a, c] of ring) {
      left = min(left, a);
      right = max(right, a);
      top = min(top, c);
      bottom = max(bottom, c)
    }
    if (right < -940 || left > -270 || bottom < -40 || top > 530) continue;
    const item = { b, h: b[0], p: b[1], style: b[2], ring, x, z, left, right, top, bottom, zone: inZone(x, z), signs: [] };
    for (let i = floor(left / 40); i <= floor(right / 40); i++)
      for (let j = floor(top / 40); j <= floor(bottom / 40); j++) {
        const id = i * 10000 + j;
        if (!lookup.has(id)) lookup.set(id, []);
        lookup.get(id).push(item)
      }
    if (item.zone) own.push(item)
  }

  function occupant(x, z) {
    for (const o of lookup.get(floor(x / 40) * 10000 + floor(z / 40)) || [])
      if (x >= o.left && x <= o.right && z >= o.top && z <= o.bottom && insideRing(x, z, o.p)) return o;
    return null
  }

  const find = (x, z, test = () => true) => own.find(o => abs(o.p[0] - x) < .05 && abs(o.p[1] - z) < .05 && test(o));
  const SINGULAR = new Map();
  const claim = (item, draw) => {
    if (item) SINGULAR.set(item.p, draw)
  };

  // ------------------------------------------------------- urban fabric --
  // Which walls face a street, which face a neighbour and which face a yard.
  function facing(F) {
    let party = 0, open = 0;
    for (const k of [.22, .5, .78]) {
      const p = F.pt(F.d * k, 0, .9);
      if (occupant(p[0], p[2])) party++;
      else {
        const q = F.pt(F.d * k, 0, 4.5), n = nearest(q[0], q[2]);
        if (n && n.dist < 17) open++
      }
    }
    return party >= 2 ? 'party' : open ? 'street' : 'yard'
  }

  const tints = [0xffffff, 0xfff4e4, 0xf3ece0, 0xfffbf0, 0xf0e6d8, 0xe9e4da, 0xfdeee3, 0xf4f4f0];
  const awningColours = [0x8f2d24, 0x1f4f7a, 0xc77a22, 0x2f6a48, 0xb8b0a0, 0x6d2f43, 0xd9b23a];

  function styleOf(o, floors, r) {
    // The ochre houses with iron balconies that close the south side of the square.
    if ([[-483.7, 170.4], [-475.7, 155.8], [-535.3, 150.6]].some(([x, z]) => abs(o.p[0] - x) < .05 && abs(o.p[1] - z) < .05)) return 1;
    if (o.style === 1) return [5, 6, 2, 0, 1][floor(r * 5)];
    if (floors >= 10) return [4, 8, 4, 3][floor(r * 4)];
    if (floors >= 6) return [3, 4, 0, 9, 7, 8][floor(r * 6)];
    return [0, 1, 2, 7, 6, 0, 3, 9][floor(r * 8)]
  }

  const commercial = (x, z) => x > -600 && z < 330 || x > -720 && x <= -520 && z < 215 || x > -420 && z < 300;

  function airUnit(F, s, y) {
    block(F, s, s + .78, y, y + .56, 0, .31, 0xe6e5df);
    face(F, s + .08, s + .5, y + .09, y + .47, 0x6d7273, .318, 1);
    block(F, s + .08, s + .7, y - .06, y, 0, .28, 0x777b7b)
  }

  function railing(F, s0, s1, y, depth, sides = true) {
    const n = max(1, Math.round((s1 - s0) / 1.3));
    skinFace(F, s0, s1, y, y + .98, 18, n, 1, depth);
    if (!sides) return;
    for (const s of [s0, s1])
      tx(F.pt(s, y, 0), F.pt(s, y, depth), F.pt(s, y + .98, depth), F.pt(s, y + .98, 0), 18, max(1, Math.round(depth / 1.1)), 1, 1)
  }

  function roofThings(o, top, rnd) {
    const a = abs(area(o.ring));
    if (a < 55) return;
    let x = o.x, z = o.z;
    if (occupant(x, z) !== o) return;
    const e = edges(o.ring).sort((p, q) => q.d - p.d)[0], ang = atan2(e.v, e.u);
    box(x, top, z, 3.1, 2.55, 2.7, 0xe8e1d2, ang);
    box(x, top + 2.55, z, 3.35, .14, 2.95, 0xb79b86, ang);
    if (low) return;
    const h = 2.6 + 2.2 * rnd();
    box(x + .6, top + 2.6, z, .06, h, .06, 0x6f7678);
    for (let k = 0; k < 4; k++) box(x + .6, top + 2.6 + h - .25 - k * .28, z, .95 - k * .14, .035, .035, 0x8b9193, ang);
    for (let k = 0; k < 2; k++) {
      const px = x + (rnd() - .5) * 7, pz = z + (rnd() - .5) * 7;
      if (occupant(px, pz) !== o || hypot(px - x, pz - z) < 2.3) continue;
      if (rnd() < .5) cylinder(px, pz, top, .55, 1.25, 0xb9bec0, 9);
      else box(px, top, pz, 1.7, .82, .95, 0xd9dcdb, ang)
    }
  }

  // How high the neighbours reach against a party wall.
  function leanTo(o, F) {
    let y = -Infinity;
    for (const k of [.12, .35, .5, .65, .88]) {
      const p = F.pt(F.d * k, 0, .9), q = occupant(p[0], p[2]);
      y = max(y, q && q !== o ? G(q.p[0], q.p[1]) + q.h + .9 : G(p[0], p[2]))
    }
    return y
  }

  // The part of a party wall that rises clear of its neighbour: light-well
  // windows, a downpipe and bands at the floors. Approximate, by eye.
  function gableWall(o, F, top, floors, tint, detail) {
    const y0 = leanTo(o, F), st = top - .3 - y0;
    if (st < 2.4 || F.d < 3.4) return;
    if (o.mural === F) return mural(F, y0, top);
    const rows = floor(st / 3.05), cols = max(1, Math.round(F.d / 3.7)), w = F.d / cols, base = top - .35 - rows * 3.05;
    for (let k = 0; k < cols; k++) {
      const q = hash(o.p[0] + k * 4.3 + F.a[0], o.p[1] + F.a[1]);
      if (q > .62 && cols > 1) continue;
      const m = (k + .5) * w, half = min(w, 3) / 2;
      skinFace(F, m - half, m + half, base, base + rows * 3.05, q < .2 ? 7 : 0, 1, rows, .012, tint, floor(q * 60))
    }
    if (!detail) return;
    for (let j = 0; j <= rows; j += 2) block(F, 0, F.d, base + j * 3.05 - .07, base + j * 3.05 + .07, 0, .06, 0xcfc4b0);
    if (F.d > 6) block(F, w - .06, w + .06, y0, top, 0, .12, 0x8c8a82);
    if (!low) for (let j = 0; j < rows; j++) {
      const q = hash(o.p[0] + j * 3.7, F.b[1]);
      if (q < .35) airUnit(F, min(F.d - 1, (floor(q * 20) % cols + .84) * w), base + j * 3.05 + .4)
    }
  }

  // Wall painting of our own design: sun, bands of swell and a lateen sail.
  function mural(F, y0, top) {
    const d = F.d, H = top - .5 - y0, Y = t => y0 + .2 + H * t, bands = [0x17404c, 0x2c6470, 0x4b8c93, 0x8fbdb4];
    face(F, 0, d, Y(0), Y(1), 0xe9b86a, .02, 1);
    face(F, 0, d, Y(.62), Y(1), 0xf0d3a0, .025, 1);
    rondel(F, d * .66, Y(.6), min(d * .2, H * .2), 0xc9542f, .035, 1, 0, 2 * PI, 24);
    bands.slice().reverse().forEach((c, j) => {
      const n = 28, y = s => Y(.5 - j * .13) + H * .035 * sin(s / d * PI * (4 + j) + j * 1.7);
      for (let i = 0; i < n; i++) {
        const a = d * i / n, b = d * (i + 1) / n;
        quad(F.pt(a, Y(0), .04 + j * .008), F.pt(b, Y(0), .04 + j * .008), F.pt(b, y(b), .04 + j * .008), F.pt(a, y(a), .04 + j * .008), c, 1);
        quad(F.pt(a, y(a) - .22, .044 + j * .008), F.pt(b, y(b) - .22, .044 + j * .008), F.pt(b, y(b), .044 + j * .008), F.pt(a, y(a), .044 + j * .008), 0xf4efe2, 1)
      }
    });
    const x = d * .33, k = min(d * .16, H * .12), hull = Y(.4), T = .09;
    quad(F.pt(x - k * .8, hull, T), F.pt(x + k * .7, hull, T), F.pt(x + k * 1.15, hull + k * .5, T), F.pt(x - k * 1.2, hull + k * .5, T), 0x7b2f24, 1);
    tri(F.pt(x - k * .95, hull + k * .65, T), F.pt(x + k * .9, hull + k * .65, T), F.pt(x + k * .35, hull + k * 2.9, T), 0xf6f1e3, 1);
    tri(F.pt(x - k * .2, hull + k * .65, T + .005), F.pt(x + k * .15, hull + k * .65, T + .005), F.pt(x + k * .35, hull + k * 2.9, T + .005), 0xe0a52e, 1)
  }

  function fabric(o, detail) {
    const { h, p } = o;
    const level = G(p[0], p[1]), top = level + h;
    const r = hash(p[0], p[1]), rnd = generator(floor(r * 1e9));
    const floors = max(1, Math.round((h - .6) / 3.05));
    const ground = min(h - .15, 3.65);
    const cell = styleOf(o, floors, r);
    const tint = tints[floor(rnd() * tints.length)];
    const bay = cell === 4 || cell === 8 ? 3.9 : cell === 3 ? 3.45 : 3.05;
    const shopping = commercial(o.x, o.z) && o.style !== 3;
    const tiled = (o.style === 1 || floors <= 2) && rnd() < .72;
    if (!o.edges) o.edges = edges(o.ring).map(F => ({ F, kind: facing(F) }));
    const cover = [0xcba58e, 0xe0d4c6, 0xbd9883, 0xd6b89e][floor(rnd() * 4)];
    terrace(o.ring.flat(), top, tiled ? 0xc08a70 : cover);
    let index = 0;
    for (const { F, kind } of o.edges) {
      index++;
      const off = floor(rnd() * 90), cols = max(1, Math.round(F.d / bay));
      const upper = min(top, level + ground);
      if (kind === 'party' || F.d < 2) {
        const [lo] = floorOf([F.a, F.b]);
        skinFace(F, 0, F.d, lo - .55, top + (kind === 'party' ? 0 : .7), kind === 'party' ? 10 : 11, max(1, F.d / 4),
          max(1, h / 4), 0, tint);
        if (kind === 'party') gableWall(o, F, top, floors, tint, detail);
        continue
      }
      const street = kind === 'street';
      // Ground floor, bay by bay so the thresholds step with the pavement.
      const n = detail ? cols : 1;
      for (let k = 0; k < n; k++) {
        const s0 = F.d * k / n, s1 = F.d * (k + 1) / n, m = F.pt((s0 + s1) / 2, 0, 0);
        let sill = G(m[0], m[2]) + .06;
        const lintel = max(upper, sill + 2.55);
        if (sill > top - 2.2) sill = top - 2.2;
        const q = hash(p[0] + index * 7.1, p[1] + k * 3.3);
        let id;
        if (!street) id = q < .55 ? 16 : 11;
        else if (o.style === 3) id = q < .6 ? 15 : 12;
        else if (shopping) id = q < .3 ? 13 : q < .66 ? 12 : q < .8 ? 14 : q < .88 ? 17 : q < .95 ? 15 : 16;
        else id = q < .34 ? 16 : q < .6 ? 14 : q < .8 ? 15 : q < .91 ? 12 : 13;
        for (const g of o.signs)
          if (g.F === F && g.s > s0 - .2 && g.s < s1 + .2) id = g.front;
        skinFace(F, s0, s1, sill, min(lintel, top), id, detail ? 1 : cols, 1, .015, id === 11 || id === 14 || id === 16 ? tint : 0xffffff);
        plinth(framer([F.pt(s0, 0)[0], F.pt(s0, 0)[2]], [F.pt(s1, 0)[0], F.pt(s1, 0)[2]]), sill);
        if (lintel < upper - .05) skinFace(F, s0, s1, lintel, upper, 21, 1, 1, 0, tint);
        if (detail && street && !low && (id === 13 || id === 17) && q * 7 % 1 < .6 && !o.signs.some(g => g.F === F)) {
          const y = sill + 2.75, c = awningColours[floor(q * 97) % 7], stripe = floor(q * 53) % 3 === 0;
          const w0 = s0 + .12, w1 = s1 - .12;
          tx(F.pt(w0, y - .55, 1.05), F.pt(w1, y - .55, 1.05), F.pt(w1, y, .05), F.pt(w0, y, .05), stripe ? 19 : 20,
            2, 1, 1.05, stripe ? 0xffffff : c);
          tx(F.pt(w0, y - .77, 1.05), F.pt(w1, y - .77, 1.05), F.pt(w1, y - .55, 1.05), F.pt(w0, y - .55, 1.05),
            stripe ? 19 : 20, 2, 1, .92, stripe ? 0xffffff : c)
        }
      }
      for (const g of o.signs)
        if (g.F === F) {
          const m = F.pt(g.s, 0, 0), y = G(m[0], m[2]) + 2.72;
          const s0 = max(.1, g.s - g.w / 2), s1 = min(F.d - .1, g.s + g.w / 2), hh = min(.56, (s1 - s0) / 6.5);
          block(F, s0 - .04, s1 + .04, y - .04, y + hh + .04, 0, .09, 0x3b3e40);
          signFace(F, s0, s1, y, y + hh, g.id, .1)
        }
      // Upper storeys in one tiled quad.
      if (floors > 1 && top - .15 > upper + 1) {
        skinFace(F, 0, F.d, upper, top - .12, street ? cell : 0, cols, floors - 1, 0, tint, off);
        face(F, 0, F.d, top - .12, top, 0xe6dfd1)
      } else if (top > upper) face(F, 0, F.d, upper, top, 0xe6dfd1);
      // Parapet or eaves.
      if (tiled && street) {
        tx(F.pt(0, top - .12, .5), F.pt(F.d, top - .12, .5), F.pt(F.d, top + .55, -.9), F.pt(0, top + .55, -.9), 26,
          F.d / 1.6, 1, 1.02);
        face(F, 0, F.d, top - .2, top - .12, 0x8d5a43, .5)
      } else {
        skinFace(F, 0, F.d, top, top + .85, 21, max(1, F.d / 3), 1, 0, tint);
        if (detail && !low && street) block(F, 0, F.d, top + .85, top + .93, -.1, .12, 0xd9d0c0)
      }
      if (!detail || !street || floors < 2 || o.style === 3) continue;
      const step = (top - .12 - upper) / (floors - 1), w = F.d / cols;
      if (!low) block(F, 0, F.d, upper - .12, upper + .06, 0, .16, 0xe4dccb);
      // Balconies: continuous slabs on the towers, one per door elsewhere.
      const doors = cell === 1 || cell === 5;
      if ((cell === 4 || cell === 3 && r > .5) && F.d > 6) {
        for (let j = 0; j < floors - 1; j++) {
          if (low && j > 5) break;
          const y = upper + j * step;
          block(F, .25, F.d - .25, y - .02, y + .14, 0, .95, 0xe7e0d2);
          railing(F, .25, F.d - .25, y + .14, .95, !low)
        }
      } else if (doors) {
        for (let j = 0; j < floors - 1; j++) {
          if (low && j > 2) break;
          const y = upper + j * step;
          for (let k = 0; k < cols; k++) {
            const s = (k + .5) * w, half = min(.92, w * .4);
            block(F, s - half, s + half, y - .02, y + .12, 0, .62, 0xd9d1c2);
            railing(F, s - half, s + half, y + .12, .62, !low)
          }
        }
      }
      if (low) continue;
      for (let j = 0; j < floors - 1 && j < 7; j++)
        for (let k = 0; k < cols; k++) {
          const q = hash(p[0] + k * 5.7 + index, p[1] + j * 9.1);
          if (q > .14 || cell === 8 || cell === 9) continue;
          airUnit(F, k * w + (q < .07 ? .12 : w - .9), upper + j * step + (doors ? step - .72 : .2))
        }
    }
    if (detail && !tiled && o.style !== 3) roofThings(o, top, rnd)
  }

  // ------------------------------------------------- shops with invented names --
  // Positions of shops in OpenStreetMap, with invented names. A sign goes on
  // the nearest street wall of the block that holds the node.
  const shopList = [
    ['Patas y Pétalos', -567, 19, '#2f6b3b', '#fff'], ['Joyería Alborán', -589, 24, '#20242a', '#e4c98d'],
    ['Farmacia del Mercado', -528, 2, '#f7faf6', '#177a3f'], ['Pinturas Brocha Azul', -551, 73, '#e9f1ea', '#1e6b45'],
    ['Ferretería Tuerca y Cabo', -545, 101, '#c8332b', '#fff'], ['Droguería Espuma', -542, 107, '#f2e9d8', '#1f4f87'],
    ['Merienda Campana', -455, 12, '#e8b82e', '#512b12'], ['Cafetería Taza Honda', -463, 85, '#4b2e22', '#f3e5c8'],
    ['Ultramarinos Barlovento', -439, 58, '#1d4a86', '#fff'], ['Viajes Dos Orillas', -443, 44, '#f4f4f0', '#c04a1c'],
    ['Caja del Estrecho', -424, 123, '#f7f7f3', '#1d8a4a'], ['Banco Bahía Sur', -432, 90, '#e2231a', '#fff'],
    ['Farmacia Poniente', -472, 139, '#f7faf6', '#177a3f'], ['Billares La Carambola', -456, 158, '#b3161d', '#ffe27a'],
    ['Súper Rompeolas', -459, 207, '#ffffff', '#1b4e9b'], ['Autoservicio El Capazo', -476, 230, '#d8232a', '#fff'],
    ['Hostal Las Dos Velas', -503, 221, '#27476f', '#fff'], ['Hostal Medina', -505, 255, '#8b2e2a', '#f7ecd2'],
    ['Pensión Farola', -421, 194, '#f3efe4', '#2c3e58'], ['Hotel Bajamar', -407, 208, '#17395f', '#fff'],
    ['Hotel Vigía del Puerto', -392, 256, '#f5f2ea', '#1f4770'], ['Bar Noray', -394, 248, '#222', '#e8d9a8'],
    ['Billetes Estrecho Norte', -421, 169, '#f4f4f0', '#1a5aa0'], ['Mesón La Teja', -629, 203, '#6b3b24', '#f4e7cf'],
    ['Farmacia Cuesta', -589, 141, '#f7faf6', '#177a3f'], ['Óptica Horizonte', -668, 277, '#f7faf6', '#177a3f'],
    ['Bazar Mil Cosas', -677, 254, '#f1c531', '#9a1b14'], ['Bar Salitre', -737, 304, '#1f2430', '#7fd1d6'],
    ['Asador La Brasa', -725, 223, '#f2c12e', '#8a1f12'], ['Hospedaje Estribor', -746, 136, '#f0ece0', '#284b63'],
    ['Móviles Antena', -647, 15, '#1b1d22', '#ff8a2a'], ['Coches Siroco', -408, 379, '#d4002a', '#fff'],
    ['Café Babor', -397, 348, '#3c2a20', '#e9cf9b'], ['Mesón El Ancla', -578, 400, '#9d1f1a', '#fff6e6']
  ];
  for (const [name, x, z, bg, fg] of shopList) {
    let best = null, dist = 15;
    for (const o of own) {
      if (o.style === 3 || x < o.left - 15 || x > o.right + 15 || z < o.top - 15 || z > o.bottom + 15) continue;
      if (!o.edges) o.edges = edges(o.ring).map(F => ({ F, kind: facing(F) }));
      for (const { F, kind } of o.edges) {
        if (kind !== 'street' || F.d < 2.6) continue;
        const s = max(1.3, min(F.d - 1.3, (x - F.a[0]) * F.u + (z - F.a[1]) * F.v)), q = F.pt(s, 0, 0);
        const dd = hypot(q[0] - x, q[2] - z);
        if (dd < dist && !o.signs.some(g => g.F === F && abs(g.s - s) < 3)) {
          dist = dd;
          best = { o, F, s }
        }
      }
    }
    if (best) best.o.signs.push({
      name, F: best.F, s: best.s, w: min(4.4, best.F.d - .3), id: sign(name, bg, fg),
      front: /Cafetería|Café|Bar |Asador|Mesón|Merienda/.test(name) ? 17 :
        /Hostal|Pensión|Hospedaje|Hotel/.test(name) ? 14 : 13
    })
  }

  // --------------------------------------- Mercado Ingeniero Torroja (1935) --
  const MK = { x: -499.9, z: 112.3, R: 44.1, rp: 23.81, spring: 4.75, visor: 1.6, wall: 22 };
  MK.half = MK.rp * sin(PI / 8);
  const bearing = deg => [sin(deg * PI / 180), -cos(deg * PI / 180)];
  const pillars = Array.from({ length: 8 }, (_, k) => {
    const [dx, dz] = bearing(-4 + 45 * k);
    return [MK.x + dx * MK.rp, MK.z + dz * MK.rp]
  });
  const marketRing = Array.from({ length: 8 }, (_, k) => {
    const [dx, dz] = bearing(-4 + 45 * k);
    return [MK.x + dx * (MK.rp + .55), MK.z + dz * (MK.rp + .55)]
  });
  const marketSide = k => framer(...(() => {
    const [dx, dz] = bearing(18.5 + 45 * k), t = MK.wall, a = MK.half - .2;
    // Left to right seen from outside.
    return [[MK.x + dx * t - dz * a, MK.z + dz * t + dx * a], [MK.x + dx * t + dz * a, MK.z + dz * t - dx * a]]
  })());
  const marketSign = sign('MERCADO INGENIERO TORROJA', '#f3f1ea', '#7b2d1f');

  // 47.6 m span: Mercasa, https://www.mercasa.es/wp-content/uploads/2022/05/10_Mercado_Ingeniero_Torroja_de_Algeciras.pdf
  // Octagonal skylight about ten metres across: https://www.ietcc.csic.es/wp-content/uploads/2019/05/4-algeciras.pdf
  // Approximate: visor rise and projection, the stall plan and every colour.
  // Each stretch of shell is cut exactly where the cap meets a visor vault, so
  // the groin is a clean curve and the canopy a true cylinder.
  const [marketLo, marketHi] = floorOf(marketRing);
  MK.y = (() => {
    let hi = marketHi;
    for (let i = -20; i <= 20; i += 4) for (let j = -20; j <= 20; j += 4)
      if (hypot(i, j) < 22) hi = max(hi, G(MK.x + i, MK.z + j));
    return hi + .1
  })();
  const capY = r => MK.spring + Math.sqrt(MK.R * MK.R - r * r) - Math.sqrt(MK.R * MK.R - MK.rp * MK.rp);
  const visorY = s => MK.spring + MK.visor * max(0, 1 - (s / MK.half) ** 2);
  const lipOf = tan => {
    let t = MK.wall;
    for (let i = 0; i < 14; i++) t = .5 * t + .5 * (MK.wall + 2.6 * max(0, 1 - (t * tan / MK.half) ** 2));
    return t
  };
  const groinOf = phi => {
    const tan = Math.tan(phi), c = cos(phi);
    let a = 14, b = MK.wall;
    for (let i = 0; i < 24; i++) {
      const t = (a + b) / 2;
      if (capY(t / c) > visorY(t * tan)) a = t;
      else b = t
    }
    return a
  };
  const LIGHT_R = 5.2, DOOR_W = 2.55;
  // Signs for the stalls. All the names are invented.
  const STALLS = [
    ['Frutas La Marea', '#2f7a45', '#fff6d8', 'fruit'], ['Pescados Boquerón Azul', '#1b5f7c', '#ffffff', 'fish'],
    ['Especias Luna de Zoco', '#8a3f1c', '#ffe3a3', 'spice'], ['Aceitunas Tía Remedios', '#5b6b22', '#fff7d6', 'olive'],
    ['Panadería Miga y Sal', '#b5762b', '#fff7e6', 'bread'], ['Carnes Los Alcornoques', '#8f2730', '#fff0e4', 'meat'],
    ['Flores Levantera', '#b23e6c', '#fff3f7', 'flower'], ['Verduras Huerta del Palmones', '#3d6d2c', '#f7ffe4', 'fruit'],
    ['Mariscos Proa Norte', '#174a66', '#d9f4ff', 'fish'], ['Quesos Sierra Baja', '#c79a2a', '#3a2a12', 'cheese']
  ].map(([name, bg, fg, kind]) => ({ id: sign(name, bg, fg), kind }));
  const barSign = sign('BAR LA LINTERNA', '#143c47', '#ffd98a'), roofSign = sign('AZOTEA EL MIRADOR', '#c9542f', '#fff3dc');
  const GOODS = {
    fruit: [0xd8432f, 0xe99a22, 0x5f8f2f, 0xe9d24a, 0x8d3a5f, 0x3f6b2c], fish: [0xb7c4cc, 0x8ea2b0, 0xd98a74, 0xcfd6d8],
    spice: [0xd9921e, 0xa8331c, 0xe0b52c, 0x6f7a2a, 0x7a4524], olive: [0x5f6b25, 0x3b3a24, 0x8a8a35, 0xa44a2b],
    bread: [0xc98a45, 0xb87334, 0xe0b06c], meat: [0xa93a3a, 0xc25a50, 0x7c2a2c, 0xd9a59a],
    flower: [0xe04a7a, 0xf2c230, 0xffffff, 0x9a5fc0, 0xe8632f], cheese: [0xe8c65a, 0xf1e3b4, 0xc98a3a]
  };

  // A heap of goods: a truncated pyramid without its base.
  function heap(F, s0, s1, y, h, t0, t1, color) {
    const i = min(.07, (s1 - s0) * .22), P = (s, r, e) => F.pt(s, y + e, r), l = F.light;
    const A = P(s0, t1, 0), B = P(s1, t1, 0), C = P(s1, t0, 0), D = P(s0, t0, 0), a = P(s0 + i, t1 - i, h), b = P(s1 - i, t1 - i, h), c = P(s1 - i, t0 + i, h), d = P(s0 + i, t0 + i, h);
    quad(A, B, b, a, color, l);
    quad(B, C, c, b, color, l * .82);
    quad(D, A, a, d, color, l * .82);
    quad(a, b, c, d, color, 1.12)
  }

  // One stall. s runs along the counter, t is positive towards the customer.
  function marketStall(F, s0, s1, y, stall, seed, detail) {
    const rnd = generator(seed), goods = GOODS[stall.kind], fine = detail && !low;
    block(F, s0, s1, y, y + .84, -.95, 0, 0xf1eee4);
    face(F, s0, s1, y + .5, y + .62, goods[0], .012);
    face(F, s0, s1, y, y + .1, 0x4c5355, .012);
    // Sloping display.
    const P = (s, h, t) => F.pt(s, y + h, t);
    quad(P(s0, .86, 0), P(s1, .86, 0), P(s1, 1.1, -.9), P(s0, 1.1, -.9), stall.kind === 'fish' ? 0xe4f0f4 : 0x7a5836, 1.05);
    const cols = detail ? low ? 3 : 4 : 2, w = (s1 - s0 - .12) / cols;
    for (let c = 0; c < cols; c++) for (let r = 0; r < (detail ? 2 : 1); r++) {
      const a = s0 + .06 + c * w + .04, b = a + w - .08, t1 = -.05 - r * .44, t0 = t1 - .38, h = .9 + r * .12;
      const k = goods[floor(rnd() * goods.length)];
      if (stall.kind === 'spice' && detail) {
        const q = P((a + b) / 2, 0, (t0 + t1) / 2), R = min((b - a) / 2, .2), n = low ? 5 : 7;
        for (let i = 0; i < n; i++) {
          const u = i * 2 * PI / n, v = (i + 1) * 2 * PI / n;
          tri([q[0] + R * cos(u), y + h, q[2] + R * sin(u)], [q[0] + R * cos(v), y + h, q[2] + R * sin(v)], [q[0], y + h + .3, q[2]], k, .86 + .2 * cos(u))
        }
      } else {
        face(F, a, b, y + h - .04, y + h + .06, stall.kind === 'fish' ? 0xdfeaee : 0x9a7446, t1);
        heap(F, a, b, y + h + .05, (stall.kind === 'flower' ? .34 : .11) + .07 * rnd(), t0, t1, k)
      }
    }
    // Uprights, sign and a warm lamp tube under it.
    if (detail) for (const s of [s0 + .04, s1 - .04]) block(F, s - .03, s + .03, y + .84, y + 2.3, -.95, -.89, 0xb9bfbd);
    const q = [s0 + .02, s1 - .02, y + 2.3, y + 2.3 + min(.5, (s1 - s0) / 7)];
    block(F, q[0], q[1], q[2], q[3], -.98, -.9, 0xe9e6dc);
    signFace(F, ...q, stall.id, -.88);
    if (detail) face(F, s0 + .2, s1 - .2, y + 2.22, y + 2.27, 0xfff1c8, -.88, 1.7);
    if (stall.kind === 'meat' && detail) for (let s = s0 + .4; s < s1 - .2; s += .55) {
      heap(F, s - .09, s + .09, y + 1.7, .5, -.86, -.7, 0x9a4a35)
    }
    // The stallholder, in an apron.
    if (detail && rnd() < .72) {
      const s = s0 + (s1 - s0) * (.3 + .4 * rnd()), skinTone = [0xe0b08c, 0xb97f58, 0x8a5a3c][floor(rnd() * 3)];
      const shirt = [0xf2f2ee, 0x2f5d7a, 0x7a2f3a, 0xd9b23a][floor(rnd() * 4)], hair = [0x2a1d16, 0x5a4636, 0x8c8780][floor(rnd() * 3)];
      block(F, s - .2, s + .2, y, y + 1.42, -1.5, -1.27, shirt);
      face(F, s - .17, s + .17, y + .6, y + 1.3, 0xf6f4ec, -1.255);
      for (const e of [-.27, .27]) block(F, s + e - .06, s + e + .06, y + .85, y + 1.4, -1.46, -1.32, shirt);
      block(F, s - .1, s + .1, y + 1.45, y + 1.72, -1.5, -1.28, skinTone);
      block(F, s - .115, s + .115, y + 1.64, y + 1.76, -1.52, -1.3, hair)
    }
  }

  // Counter runs: on the four sides without a door, and four islands between
  // the radial aisles. [frame, first stall, number of stalls]
  const chord = (k, t, half, inward) => {
    const [dx, dz] = bearing(18.5 + 45 * k), h = inward ? -half : half;
    return framer([MK.x + dx * t - dz * h, MK.z + dz * t + dx * h], [MK.x + dx * t + dz * h, MK.z + dz * t - dx * h])
  };
  const RUNS = [];
  for (let i = 0; i < 4; i++) {
    const k = 2 * i + 1;
    RUNS.push([chord(k, 18.9, 7.2, true), i * 4, 4], [chord(k, 11.2, 3.75, true), i * 3 + 4, 2], [chord(k, 14.2, 5.1, false), i * 3 + 6, 3])
  }

  function market(detail) {
    const lo = marketLo, y0 = MK.y, fine = detail && !low;
    const nu = fine ? 12 : 8, n1 = fine ? 7 : 4, n2 = fine ? 2 : 1;
    const white = 0xf4f2ea;
    for (let k = 0; k < 8; k++) {
      const mid = (18.5 + 45 * k) * PI / 180, F = marketSide(k), door = k % 2 === 0, m = F.d / 2;
      const rows = [];
      for (let i = 0; i <= nu; i++) {
        const phi = (i / nu * 2 - 1) * PI / 8, tan = Math.tan(phi), b = mid + phi, c = cos(phi), row = [];
        const put = (t, y) => row.push([MK.x + t / c * sin(b), y0 + y, MK.z - t / c * cos(b)]);
        const groin = groinOf(phi), lip = max(groin, lipOf(tan)), r0 = LIGHT_R * cos(PI / 8);
        for (let j = 0; j <= n1; j++) {
          const t = r0 + (groin - r0) * j / n1;
          put(t, capY(t / c))
        }
        for (let j = 1; j <= n2; j++) {
          const t = groin + (lip - groin) * j / n2;
          put(t, visorY(t * tan))
        }
        rows.push(row)
      }
      for (let i = 0; i < nu; i++) {
        // Painted concrete: each panel takes the light of its own slope, with a
        // darker line of dirt along the groin and at the foot of the skylight.
        for (let j = 0; j < n1 + n2; j++) {
          const p = rows[i][j], q = rows[i + 1][j], o = rows[i][j + 1];
          const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = o[0] - p[0], vy = o[1] - p[1], vz = o[2] - p[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const l = (ny < 0 ? -1 : 1) / (hypot(nx, ny, nz) || 1);
          nx *= l; ny *= l; nz *= l;
          const lit = .5 + .24 * ny + .34 * nz - .2 * nx - (j === n1 - 1 ? .05 : j === n1 ? .03 : j === 0 ? .04 : 0);
          quad(p, q, rows[i + 1][j + 1], o, 0xf0ece1, lit)
        }
        const a = rows[i][n1 + n2], b = rows[i + 1][n1 + n2], down = (p, h) => [p[0], p[1] - h, p[2]];
        quad(a, b, down(b, .2), down(a, .2), 0xe2dfd6, .95)
      }
      // Painted soffit just under the shell, brighter towards the skylight.
      if (detail) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
        const P = (e, r) => {
          const phi = (e / 3 - 1) * PI / 8, c = cos(phi), b = mid + phi, t0 = LIGHT_R * cos(PI / 8), t = t0 + (min(groinOf(phi), MK.wall - .3) - t0) * r / 5;
          return [MK.x + t / c * sin(b), y0 + capY(t / c) - .12, MK.z - t / c * cos(b)]
        };
        quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), 0xf7f1e2, 1.75 - .13 * j)
      }
      // Glazed tympanum under the vault, clear from inside.
      const n = detail ? 10 : 4;
      for (let i = 0; i < n; i++) {
        const s0 = F.d * i / n, s1 = F.d * (i + 1) / n, t0 = y0 + visorY(s0 - m) - .02, t1 = y0 + visorY(s1 - m) - .02;
        tx(F.pt(s0, y0 + 4.2, 0), F.pt(s1, y0 + 4.2, 0), F.pt(s1, t1, 0), F.pt(s0, t0, 0), 23, (s1 - s0) / 1.5, 1, F.light * .95);
        tx(F.pt(s0, y0 + 4.2, -.1), F.pt(s1, y0 + 4.2, -.1), F.pt(s1, t1, -.1), F.pt(s0, t0, -.1), GLASS, 1, 1, 1.5);
        if (fine) face(F, s1 - .04, s1 + .04, y0 + 4.2, t1, 0xe9e6dc, -.13, .9)
      }
      block(F, 0, F.d, y0 + 3.55, y0 + 4.2, -.3, .06, 0xf0eee6);
      for (const [a, b] of door ? [[0, m - DOOR_W], [m + DOOR_W, F.d]] : [[0, F.d]]) {
        skinFace(F, a, b, y0, y0 + 3.55, 22, (b - a) / 1.7, 2.2);
        face(F, a, b, y0 + 1.5, y0 + 3.55, 0xf3f0e6, -.3, 1.25);
        face(F, a, b, y0, y0 + 1.5, 0x8fb7b2, -.3, 1.2);
        face(F, a, b, y0 + 1.46, y0 + 1.56, 0x2c6470, -.31, 1)
      }
      plinth(F, y0, 29);
      if (door) {
        // Open doorway: jambs, a glazed transom and the folded leaves.
        for (const s of [-1, 1]) {
          const e = m + s * DOOR_W;
          block(F, min(e, e + s * .22), max(e, e + s * .22), y0, y0 + 3.55, -.3, .1, 0xe9e6dc);
          block(F, min(e, e - s * .08), max(e, e - s * .08), y0, y0 + 2.7, .1, 1.25, 0x2c6470);
          if (detail) face(F, e - s * .5, e - s * .08, y0 + .1, y0 + 2.6, 0x8fb0b6, .14, .9)
        }
        block(F, m - DOOR_W, m + DOOR_W, y0 + 2.7, y0 + 2.82, -.2, .06, 0x2c6470);
        tx(F.pt(m - DOOR_W, y0 + 2.82, -.06), F.pt(m + DOOR_W, y0 + 2.82, -.06), F.pt(m + DOOR_W, y0 + 3.55, -.06), F.pt(m - DOOR_W, y0 + 3.55, -.06), GLASS, 1, 1, 1.1);
        signFace(F, m - 3.6, m + 3.6, y0 + 3.6, y0 + 4.16, marketSign, .1);
        const q = F.pt(m, 0, 1), rise = y0 - G(q[0], q[2]), steps = max(1, Math.ceil(rise / .17));
        for (let j = 0; j < steps; j++)
          block(F, m - 3.1, m + 3.1, lo - .5, y0 - .01 - (j + .5) * rise / steps, 0, .55 + j * .32, 0xbfb9ad)
      } else if (detail && k < 4) {
        for (let i = 1; i < 4; i++) {
          const s = F.d * i / 4;
          face(F, s - 1.1, s + 1.1, y0 + 1.3, y0 + 3.05, 0x253036, .03, 1);
          face(F, s - .05, s + .05, y0 + 1.3, y0 + 3.05, 0xd9ddd8, .06)
        }
      }
      const p = pillars[k], sides = fine ? 10 : 8;
      cylinder(p[0], p[1], lo - .5, .52, y0 + MK.spring - lo + .35, 0xf1efe8, sides);
      cylinder(p[0], p[1], lo - .5, .6, y0 - lo + .95, 0x9aa3a0, sides);
      // Outdoor stalls under striped awnings on the west and south sides.
      if (k >= 4) for (const [a, b] of outdoor(k, F)) {
        const count = max(1, Math.round((b - a) / 2.45)), w = (b - a) / count;
        for (let i = 0; i < count; i++) {
          const s0 = a + i * w + .08, s1 = s0 + w - .16, q = F.pt((s0 + s1) / 2, 0, 1.6), g = G(q[0], q[2]);
          const Y = g + 2.95, tint = [0xffffff, 0xffe2b8, 0xcfe6e2][(i + k) % 3], cell = (i + k) % 3 === 1 ? 20 : 19;
          tx(F.pt(s0, Y - .62, 2.45), F.pt(s1, Y - .62, 2.45), F.pt(s1, Y, .1), F.pt(s0, Y, .1), cell, 2, 1, 1.06, tint);
          tx(F.pt(s0, Y - .86, 2.45), F.pt(s1, Y - .86, 2.45), F.pt(s1, Y - .62, 2.45), F.pt(s0, Y - .62, 2.45), cell, 2, 1, .92, tint);
          if (!detail) continue;
          // Trestle with an oilcloth skirt, a wooden top and crates at its foot.
          const cloth = [0x2f6d5c, 0xb5432f, 0x2c5f86, 0xd9a02e][(i + k * 3) % 4];
          block(F, s0 + .14, s1 - .14, g - .3, g + .78, .8, 1.6, cloth);
          if (!low) for (let c = 0; c < 6; c++) {
            const w0 = (s1 - s0 - .28) / 6;
            face(F, s0 + .14 + c * w0, s0 + .14 + (c + .45) * w0, g - .1, g + .78, cloth, 1.61, .72)
          }
          block(F, s0 + .06, s1 - .06, g + .78, g + .86, .74, 1.68, 0x8a6238);
          if (!low) for (let c = 0; c < 2; c++) if (hash(k * 5 + i, c) < .7) {
            const a0 = s0 + .25 + c * 1.05;
            block(F, a0, a0 + .62, g - .1, g + .3, 1.72, 2.12, 0xa47a4a);
            heap(F, a0 + .04, a0 + .58, g + .28, .16, 1.76, 2.08, [0xe99a22, 0x5f8f2f, 0xd8432f][(i + c) % 3])
          }
          const goods = [0xd8432f, 0xe99a22, 0x5f8f2f, 0xe9d24a, 0x8d3a5f, 0x3f6b2c, 0xc9a06a], cols = low ? 2 : 3, cw = (s1 - s0 - .34) / cols;
          for (let c = 0; c < cols; c++) for (let d = 0; d < 2; d++)
            heap(F, s0 + .19 + c * cw, s0 + .15 + (c + 1) * cw, g + .86, .24 - d * .08, .78 + d * .42, 1.18 + d * .42, goods[floor(hash(k * 7 + i, c * 3 + d) * goods.length)]);
          if (!low) for (const s of [s0, s1]) block(F, s - .025, s + .025, g - .2, Y - .6, 2.36, 2.41, 0x8c9290)
        }
      }
    }
    // Floor: terrazzo rings in two tones that open out from the skylight.
    const seg = fine ? 24 : 16, rim = i => {
      const a = i * 2 * PI / seg, rel = ((a * 180 / PI - 18.5 + 22.5) % 45 + 45) % 45 - 22.5;
      return (MK.wall - .02) / cos(rel * PI / 180)
    };
    const radii = [0, 3.4, 5.2, 10, 15, 18.2, 99], tones = [0xc9b79a, 0x2f6d74, 0xd9cdb6, 0xc4a98a, 0xd9cdb6, 0xb99c7e];
    for (let i = 0; i < seg; i++) for (let j = 0; j < 6; j++) {
      const at = (e, r) => {
        const a = e * 2 * PI / seg, R = min(r, rim(e));
        return [MK.x + R * sin(a), y0, MK.z - R * cos(a)]
      };
      quad(at(i, radii[j]), at(i + 1, radii[j]), at(i + 1, radii[j + 1]), at(i, radii[j + 1]), tones[j], ((i + j) % 2 ? 1.3 : 1.2) - .03 * j)
    }
    for (const [F, first, count] of RUNS) for (let i = 0; i < count; i++) {
      const w = F.d / count;
      marketStall(F, i * w + .06, (i + 1) * w - .06, y0, STALLS[(first + i) % STALLS.length], first * 31 + i * 7 + 5, detail)
    }
    // The round bar under the skylight.
    const at = (r, h, i, n) => [MK.x + r * sin(i * 2 * PI / n), y0 + h, MK.z - r * cos(i * 2 * PI / n)], n = fine ? 12 : 8;
    for (let i = 0; i < n; i++) {
      quad(at(2.1, 0, i, n), at(2.1, 0, i + 1, n), at(2.1, 1.02, i + 1, n), at(2.1, 1.02, i, n), i % 2 ? 0x1f5a66 : 0xf1ead8, .95);
      quad(at(1.55, 1.05, i, n), at(1.55, 1.05, i + 1, n), at(2.28, 1.05, i + 1, n), at(2.28, 1.05, i, n), 0x7b4c2a, 1.1);
      quad(at(2.28, .97, i, n), at(2.28, .97, i + 1, n), at(2.28, 1.05, i + 1, n), at(2.28, 1.05, i, n), 0x5e3920, 1);
      quad(at(1.7, 2.55, i, n), at(1.7, 2.55, i + 1, n), at(1.7, 3.05, i + 1, n), at(1.7, 3.05, i, n), 0x143c47, 1)
    }
    for (let q = 0; q < 4; q++) {
      const a = (18.5 + 90 * q) * PI / 180, u = sin(a), v = -cos(a);
      const B = (e, h) => [MK.x + u * 1.72 + v * e, y0 + h, MK.z + v * 1.72 - u * e];
      tx(B(-1.35, 2.62), B(1.35, 2.62), B(1.35, 2.98), B(-1.35, 2.98), barSign, 1, 1, 1.05);
      cylinder(MK.x + 1.2 * sin(a + PI / 4), MK.z - 1.2 * cos(a + PI / 4), y0, .05, 2.6, 0xb8933c, 6)
    }
    if (detail) {
      cylinder(MK.x, MK.z, y0, .5, 1.9, 0x7b4c2a, 8);
      for (let i = 0; i < 12; i++) {
        const b = at(.62, 1.3 + (i % 3) * .22, i, 12);
        cylinder(b[0], b[2], b[1], .05, .2, [0x2f6b3b, 0xc98a2a, 0x8f2730][i % 3], 5);
        if (i % 3 === 1) continue;
        const s = at(2.75, 0, i, 12);
        cylinder(s[0], s[2], s[1], .04, .68, 0x6c7477, 5);
        cylinder(s[0], s[2], s[1] + .68, .18, .07, 0xa93a2f, 6)
      }
    }
    // Octagonal skylight: a concrete curb and a triangulated glass lattice.
    const top = y0 + capY(LIGHT_R), ring = (r, y) => Array.from({ length: 8 }, (_, i) => {
      const [dx, dz] = bearing(-4 + 45 * i);
      return [MK.x + dx * r, y, MK.z + dz * r]
    });
    const c0 = ring(LIGHT_R + .02, top - .32), c1 = ring(LIGHT_R + .02, top + .7), c2 = ring(2.6, top + 1.5), c3 = ring(.12, top + 1.95);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      quad(c0[i], c0[j], c1[j], c1[i], 0xebe9e1, 1);
      for (const [A, B] of [[c1, c2], [c2, c3]]) {
        tx(A[i], A[j], B[j], B[i], GLASS, 1, 1, 1);
        if (!detail) continue;
        for (const o of [.05, -.05]) for (const [p, q] of [[A[i], B[i]], [A[i], B[j]], [A[i], A[j]]]) {
          const l = hypot(q[0] - p[0], q[2] - p[2]) || 1, ox = -(q[2] - p[2]) / l * .05, oz = (q[0] - p[0]) / l * .05;
          quad([p[0] - ox, p[1] + o, p[2] - oz], [p[0] + ox, p[1] + o, p[2] + oz], [q[0] + ox, q[1] + o, q[2] + oz], [q[0] - ox, q[1] + o, q[2] - oz], 0xf4f4ef, 1.05)
        }
      }
    }
  }
  function outdoor(k, F) {
    return k % 2 === 0 ? [[.5, F.d / 2 - 3.2], [F.d / 2 + 3.2, F.d - .5]] : [[.9, F.d - .9]]
  }
  site(MK.x, MK.z, market);
  // The mural takes the largest clear party wall that looks over the market.
  {
    let best = null, size = 60;
    for (const o of own) {
      if (o.h < 12 || hypot(o.x - MK.x, o.z - MK.z) > 85) continue;
      if (!o.edges) o.edges = edges(o.ring).map(F => ({ F, kind: facing(F) }));
      for (const { F, kind } of o.edges) {
        if (kind !== 'party' || F.d < 7) continue;
        const m = F.pt(F.d / 2, 0, 0), view = (MK.x - m[0]) * F.nx + (MK.z - m[2]) * F.nz;
        const tall = G(o.p[0], o.p[1]) + o.h - leanTo(o, F), s = F.d * tall * max(0, view / hypot(MK.x - m[0], MK.z - m[2]));
        // Nothing else may rise in front of its middle.
        const mid = G(o.p[0], o.p[1]) + o.h - tall * .75;
        let clearView = true;
        for (let t = 1.5; t < 30 && clearView; t += 1.5) for (const k of [.2, .5, .8]) {
          const q = F.pt(F.d * k, 0, t), n = occupant(q[0], q[2]);
          if (n && G(n.p[0], n.p[1]) + n.h > mid) clearView = false
        }
        if (tall > 7 && clearView && s > size) {
          size = s;
          best = [o, F]
        }
      }
    }
    if (best) best[0].mural = best[1]
  }
  // Contact shadow at the foot of the walls, as under the cadastral blocks.
  cover(MK.x - 25, MK.z - 25, MK.x + 25, MK.z + 25, 'shadows', marketRing.flat());
  const slab = (F, s0, s1, t0, t1) => [[s0, t0], [s0, t1], [s1, t1], [s1, t0]].flatMap(([s, t]) => {
    const p = F.pt(s, 0, t);
    return [p[0], p[2]]
  });
  const solidTo = (p, y) => localObstacle(p, 'building', y - G(p[0], p[1]));
  floorObstacle(pillars.flat(), MK.y);
  for (let k = 0; k < 8; k++) {
    const F = marketSide(k), m = F.d / 2, door = k % 2 === 0;
    for (const [a, b] of door ? [[-.4, m - DOOR_W], [m + DOOR_W, F.d + .4]] : [[-.4, F.d + .4]]) solidTo(slab(F, a, b, -.3, .05), MK.y + 4.9);
    solidCircle(...pillars[k], .56);
    if (door) {
      const p = F.pt(m, 0, 1.6), q = F.pt(m, 0, .3), g = G(p[0], p[2]);
      rampObstacle(slab(F, m - 3.1, m + 3.1, -.1, 1.7), { x0: p[0], z0: p[2], x1: q[0], z1: q[2], y0: g, y1: MK.y })
    }
    if (k >= 4) for (const [a, b] of outdoor(k, F)) localObstacle(slab(F, a, b, .5, 1.68))
  }
  for (const [F] of RUNS) solidTo(slab(F, 0, F.d, -.95, 0), MK.y + 1.1);
  {
    const p = [];
    for (let i = 0; i < 12; i++) p.push(MK.x + 2.2 * cos(i * PI / 6), MK.z + 2.2 * sin(i * PI / 6));
    solidTo(p, MK.y + 1.05)
  }
  // The roof can be walked: ramps follow the cap in narrow sectors, and do not
  // get in the way of anyone inside, well below them.
  for (let i = 0; i < 24; i++) {
    const a = i * 15 - 4, b = a + 15, [mx, mz] = bearing(a + 7.5);
    const ys = r => MK.y + (r < LIGHT_R ? capY(LIGHT_R) + .7 + 1.25 * (1 - r / LIGHT_R) : capY(r));
    for (const [r0, r1] of [[0, LIGHT_R - .2], [LIGHT_R - .25, LIGHT_R + .75], [LIGHT_R + .7, 11.5], [11.45, 17.6], [17.55, MK.rp]]) {
      const P = [[a, r0], [a, r1], [b, r1], [b, r0]].flatMap(([d, r]) => { const [x, z] = bearing(d); return [MK.x + x * r, MK.z + z * r] });
      rampObstacle(P, { x0: MK.x + mx * r0, z0: MK.z + mz * r0, x1: MK.x + mx * r1, z1: MK.z + mz * r1, y0: ys(r0), y1: ys(r1) })
    }
  }

  // Rooftop bar beside the south-west pillar (invented). Its stair leads to a
  // terrace 1.3 m below the springing, and from there onto the dome.
  const ROOF = (() => {
    const [dx, dz] = bearing(-4 + 45 * 5), x = MK.x + dx * 26.75, z = MK.z + dz * 26.75, a = atan2(-dx, dz);
    const at = (u, w) => [x + u * cos(a) - w * sin(a), z + u * sin(a) + w * cos(a)];
    return { x, z, a, at, y: MK.y + 3.5 }
  })();
  function roofBar(detail) {
    const { a, at, y } = ROOF, g = min(...[[-2.6, -1.9], [2.6, -1.9], [2.6, 1.9], [-2.6, 1.9], [3.1, 4]].map(p => G(...at(...p)))) - .3;
    const put = (u, w, h, W, H, D, c) => { const [X, Z] = at(u, w); box(X, h, Z, W, H, D, c, a) };
    put(0, 0, g, 5, y - .16 - g, 3.6, 0xf0e8d6);
    put(0, 0, g, 5.06, .75, 3.66, 0x2c6470);
    put(0, 0, y - .16, 5.3, .16, 3.9, 0xd8d0be);
    const f = at(-2.5, 1.8), h = at(2.5, 1.8), F = framer([f[0], f[1]], [h[0], h[1]]), b = G(...at(0, 2.2));
    face(F, .5, 3.6, b + 1.05, b + 2.3, 0x18262b, .03, 1);
    face(F, 3.9, 4.75, b, b + 2.15, 0x2c6470, .03);
    block(F, .4, 3.7, b + .98, b + 1.06, 0, .42, 0x7b4c2a);
    signFace(F, .5, 4.5, b + 2.5, b + 3, roofSign, .06);
    tx(F.pt(.4, b + 2.05, 1.2), F.pt(3.7, b + 2.05, 1.2), F.pt(3.7, b + 2.45, .04), F.pt(.4, b + 2.45, .04), 20, 3, 1, 1.05);
    // Stair with closed risers on the east flank.
    const n = detail ? 18 : 6, s0 = G(...at(3.1, 3.7));
    for (let i = 0; i < n; i++) {
      const w = 3.7 - (i + .5) * 5.3 / n, H = s0 + (i + 1) * (y - s0) / n;
      put(3.1, w, g, 1.15, H - g, 5.3 / n + .01, i % 2 ? 0xd9d2c2 : 0xcfc7b5)
    }
    if (!detail) return;
    // Railings, open to the stair and to the market.
    const rail = 0x2c6470, run = (u0, w0, u1, w1) => {
      const l = hypot(u1 - u0, w1 - w0), c = Math.round(l / .8);
      for (let i = 0; i <= c; i++) put(u0 + (u1 - u0) * i / c, w0 + (w1 - w0) * i / c, y, .05, .95, .05, rail);
      const wide = abs(u1 - u0) > abs(w1 - w0);
      for (const e of [.5, .92]) put((u0 + u1) / 2, (w0 + w1) / 2, y + e, wide ? l : .05, .05, wide ? .05 : l, rail)
    };
    run(-2.55, 1.85, 2.55, 1.85);
    run(-2.55, -1.85, -2.55, 1.85);
    run(2.55, -.4, 2.55, 1.85);
    for (const [u, w, c] of [[-1.4, .5, 0xe2762a], [1, .6, 0xf2e6c8]]) {
      const [X, Z] = at(u, w);
      cylinder(X, Z, y, .04, 2.3, 0x4a4d4c, 5);
      cylinder(X, Z, y + .7, .42, .05, 0xf1ead8, 10);
      for (let q = 0; q < 8; q++) {
        const t = q * PI / 4, e = t + PI / 4;
        tri([X, y + 2.65, Z], [X + 1.25 * cos(t), y + 2.2, Z + 1.25 * sin(t)], [X + 1.25 * cos(e), y + 2.2, Z + 1.25 * sin(e)], c, q % 2 ? 1 : .88)
      }
      for (const s of [-.75, .75]) put(u + s, w, y, .36, .46, .36, 0x7b4c2a)
    }
  }
  site(ROOF.x, ROOF.z, roofBar);
  {
    const { at, y } = ROOF, box4 = (u0, u1, w0, w1) => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].flatMap(p => at(...p));
    solidTo(box4(-2.6, 2.6, -1.95, 1.95), y);
    const p = at(3.1, 3.7), q = at(3.1, -1.6);
    rampObstacle(box4(2.55, 3.7, -1.95, 3.8), { x0: p[0], z0: p[1], x1: q[0], z1: q[1], y0: G(...p), y1: y })
  }

  // ------------------------- Capilla de la Caridad (San Antón, 1754) --
  const chapelSign = sign('La caridad me hizo', '#e9dfc4', '#5a4630');

  function chapel(o, detail) {
    const [lo, hi] = floorOf(o.ring), y0 = hi + .08, H = 7.1;
    const F = framer([-707.7, 262.6], [-702.3, 254.7]), D = 19.2, w = F.d, m = w / 2;
    for (const e of edges(o.ring)) {
      skinFace(e, 0, e.d, y0, y0 + H, 11, e.d / 4, 2);
      plinth(e, y0, 21, 0xe9e3d5)
    }
    // Pitched roof along the nave, behind the bell gable.
    const R = (s, y, t) => F.pt(s, y0 + y, t);
    tx(R(-.3, H, 0), R(-.3, H, -D), R(m, H + 2.05, -D), R(m, H + 2.05, 0), 26, D / 1.6, 3, 1.04);
    tx(R(w + .3, H, -D), R(w + .3, H, 0), R(m, H + 2.05, 0), R(m, H + 2.05, -D), 26, D / 1.6, 3, .86);
    tri(R(0, H, -D + .02), R(w, H, -D + .02), R(m, H + 2, -D + .02), 0xf1ede2);
    const ochre = 0xd9a441, white = 0xfaf8f1;
    // Portal with Doric pilasters, entablature and broken pediment.
    face(F, m - 1.2, m + 1.2, y0, y0 + 3.45, 0x4a2d1f, .05, 1);
    if (detail) {
      face(F, m - .04, m + .04, y0, y0 + 3.45, 0x23150e, .08, 1);
      for (const s of [-.62, .62])
        for (const y of [.35, 1.4, 2.45]) face(F, m + s - .42, m + s + .42, y0 + y, y0 + y + .78, 0x60402b, .075, 1)
    }
    for (const s of [m - 1.72, m + 1.27]) {
      block(F, s, s + .45, y0, y0 + 3.75, 0, .22, ochre);
      block(F, s - .08, s + .53, y0 + 3.55, y0 + 3.75, 0, .28, ochre)
    }
    block(F, m - 1.9, m + 1.9, y0 + 3.75, y0 + 4.28, 0, .3, ochre);
    for (const d of [-1, 1]) {
      quad(F.pt(m + d * 1.95, y0 + 4.28, .28), F.pt(m + d * .55, y0 + 4.28, .28), F.pt(m + d * .55, y0 + 5.02, .28),
        F.pt(m + d * 1.95, y0 + 4.48, .28), ochre, F.light)
    }
    signFace(F, m - 1.3, m + 1.3, y0 + 3.87, y0 + 4.2, chapelSign, .32);
    rondel(F, m, y0 + 5.9, .86, white, .06);
    rondel(F, m, y0 + 5.9, .57, 0x27333a, .09);
    block(F, -.05, w + .05, y0 + H - .25, y0 + H, 0, .22, ochre);
    // Stepped bell gable.
    block(F, m - 2.75, m + 2.75, y0 + H, y0 + H + 2.45, -.55, .06, white);
    block(F, m - 2.9, m + 2.9, y0 + H + 2.45, y0 + H + 2.65, -.62, .16, ochre);
    block(F, m - 1.15, m + 1.15, y0 + H + 2.65, y0 + H + 4.25, -.5, .05, white);
    block(F, m - 1.3, m + 1.3, y0 + H + 4.25, y0 + H + 4.43, -.58, .14, ochre);
    rondel(F, m, y0 + H + 4.43, 1.02, white, .03, .72, 0, PI, 14);
    for (const [s, y] of [[m - 1.25, .35], [m + 1.25, .35], [m, 2.95]]) {
      arch(F, s, y0 + H + y, y0 + H + y + 1, .95, 0x2c2c2b, .09);
      if (!detail) continue;
      const q = F.pt(s, 0, .2);
      blob(q[0], y0 + H + y + .92, q[2], .34, .55, .34, 0x6d5a31, 7)
    }
    if (detail) {
      for (const [s, y] of [[m - 2.6, 2.65], [m + 2.6, 2.65], [m - 1.1, 4.43], [m + 1.1, 4.43]]) {
        const q = F.pt(s, 0, -.2);
        cylinder(q[0], q[2], y0 + H + y, .15, .5, ochre, 6);
        blob(q[0], y0 + H + y + .72, q[2], .22, .26, .22, ochre, 6)
      }
      // Ceramic retablo under a little tiled hood, right of the door.
      skinFace(F, m + 2.25, m + 3.55, y0 + 1.55, y0 + 3.0, 31, 1, 1, .06);
      tx(F.pt(m + 2.05, y0 + 3.12, .55), F.pt(m + 3.75, y0 + 3.12, .55), F.pt(m + 3.75, y0 + 3.5, .03),
        F.pt(m + 2.05, y0 + 3.5, .03), 26, 2, 1, 1.02);
      block(F, m - 1.5, m + 1.5, lo - .4, y0 - .03, .05, .7, 0xc9c2b4)
    }
    const q = F.pt(m, 0, -.25);
    box(q[0], y0 + H + 5.1, q[2], .09, 1.35, .09, 0x2f2c29);
    box(q[0], y0 + H + 5.95, q[2], .72, .09, .09, 0x2f2c29, atan2(F.v, F.u))
  }
  claim(find(-702.3, 254.7), chapel);

  // --------------- Hospital de la Caridad, today the Museo Municipal --
  const museumSign = sign('MUSEO MUNICIPAL', '#efe9da', '#4a3b2c');

  function hospital(o, detail) {
    const [lo, hi] = floorOf(o.ring), y0 = lo + .35, H = 7.6;
    cap(o.ring, y0 + H, 0xb96f4f);
    if (!o.edges) o.edges = edges(o.ring).map(F => ({ F, kind: facing(F) }));
    const main = o.edges.filter(e => e.kind === 'street').sort((a, b) => b.F.d - a.F.d)[0]?.F;
    for (const { F, kind } of o.edges) {
      if (kind === 'party' || F.d < 2.2) {
        const [l] = floorOf([F.a, F.b]);
        skinFace(F, 0, F.d, l - .55, y0 + H, 11, max(1, F.d / 4), 2);
        continue
      }
      const cols = max(1, Math.round(F.d / 3.6)), w = F.d / cols;
      for (let k = 0; k < cols; k++) {
        const m = F.pt((k + .5) * w, 0, 0), sill = G(m[0], m[2]) + .05, mid = max(y0 + 3.9, sill + 2.7);
        skinFace(F, k * w, (k + 1) * w, sill, mid, F === main && k === floor(cols / 2) ? 11 : 2, 1, 1, .01, 0xffffff);
        plinth(framer([F.pt(k * w, 0)[0], F.pt(k * w, 0)[2]], [F.pt((k + 1) * w, 0)[0], F.pt((k + 1) * w, 0)[2]]), sill, 21, 0xddd6c8);
        skinFace(F, k * w, (k + 1) * w, mid, y0 + H - .2, 2, 1, 1, 0)
      }
      block(F, 0, F.d, y0 + H - .25, y0 + H + .08, 0, .28, 0xd8cdb8);
      tx(F.pt(0, y0 + H, .55), F.pt(F.d, y0 + H, .55), F.pt(F.d, y0 + H + .8, -1.1), F.pt(0, y0 + H + .8, -1.1), 26,
        F.d / 1.6, 1, 1.02)
    }
    if (main) {
      const k = floor(max(1, Math.round(main.d / 3.6)) / 2), s = (k + .5) * main.d / max(1, Math.round(main.d / 3.6));
      const q = main.pt(s, 0, 0), g = G(q[0], q[2]);
      arch(main, s, g, g + 2.45, 2.9, 0xc7b08a, .06);
      arch(main, s, g, g + 2.4, 2.05, 0x3b2a20, .1);
      signFace(main, s - 1.55, s + 1.55, g + 4.15, g + 4.55, museumSign, .08);
      if (detail) for (const d of [-2.05, 2.05]) {
        block(main, s + d - .03, s + d + .03, g + 2.95, g + 3.02, 0, .55, 0x23302a);
        block(main, s + d - .16, s + d + .16, g + 2.5, g + 2.95, .38, .7, 0xe8d9a6)
      }
    }
    if (detail) {
      const x = o.x, z = o.z;
      box(x, y0 + H + .1, z, 6.4, 1.15, 4.6, 0x9fb6bb, -.62);
      box(x, y0 + H + 1.25, z, 6.6, .12, 4.8, 0xe4e7e3, -.62)
    }
  }
  claim(find(-749.5, 221.5), hospital);

  // ------------------------------------------ Teatro Florida (1944-45) --
  const teatroSign = sign('TEATRO', '#7e2e25', '#f2e8d0'), floridaSign = sign('FLORIDA', '#7e2e25', '#f2e8d0');

  function florida(o, detail) {
    const [lo, hi] = floorOf(o.ring), y0 = lo + .18, H = 13.2;
    const cream = 0xf0e4c8, red = 0x7e2e25;
    cap(o.ring, y0 + H, 0x8d8a82);
    const all = edges(o.ring);
    all.forEach(F => {
      const north = F.a[1] < 306 && F.b[1] < 306;
      skinFace(F, 0, F.d, lo - .55, y0 + H + .7, 21, max(1, F.d / 4), 4, 0, cream);
      plinth(F, y0 + .85, 29);
      block(F, 0, F.d, y0 + H + .7, y0 + H + .95, -.12, .22, red);
      if (north) {
        const L = F.d;
        face(F, 0, .55, y0, y0 + H + .7, red, .1);
        face(F, L - .55, L, y0, y0 + H + .7, red, .1);
        const m = L / 2;
        block(F, m - 2.05, m + 2.05, y0 + 4.3, y0 + 11.9, 0, .2, red);
        skinFace(F, m - 1.62, m + 1.62, y0 + 4.75, y0 + 11.45, 24, 2, 4, .26);
        skinFace(F, .65, L - .65, y0 + .1, y0 + 3.3, 13, max(1, Math.round(L / 3)), 1, .06);
        block(F, -.35, L + .35, y0 + 3.55, y0 + 4.0, 0, 1.75, red);
        face(F, -.35, L + .35, y0 + 3.53, y0 + 3.55, 0xe9dfc9, 1.7);
        const id = F.a[0] < -803 || F.b[0] < -803 ? floridaSign : teatroSign;
        signFace(F, m - 2.9, m + 2.9, y0 + 4.02, y0 + 4.74, id, 1.72);
        if (detail) block(F, m - 2.9, m + 2.9, y0 + 4.0, y0 + 4.76, 1.6, 1.7, 0x4e1c17)
      } else if (F.d > 12) {
        const n = max(2, Math.round(F.d / 5.2)), w = F.d / n;
        for (let k = 0; k <= n; k++) {
          const s = min(F.d - .35, max(.35, k * w));
          block(F, s - .35, s + .35, y0, y0 + H + .7, 0, .2, red)
        }
        for (let k = 0; k < n; k++) {
          face(F, k * w + .9, (k + 1) * w - .9, y0 + 4.6, y0 + 11.2, 0xe2d0a8, .05);
          if (detail && k % 2 === 0) {
            const q = F.pt((k + .5) * w, 0, 0), g = G(q[0], q[2]);
            face(F, (k + .5) * w - .85, (k + .5) * w + .85, g, g + 2.55, 0x4a2a22, .08)
          }
        }
        block(F, 0, F.d, y0 + 3.75, y0 + 4.05, 0, .14, red)
      }
    });
    // Fly tower clad in blue mosaic over the stage.
    const tower = [[-799.2, 331], [-814.4, 332.6], [-815.9, 345.9], [-797.9, 347.8]];
    for (const F of edges(tower)) skinFace(F, 0, F.d, y0 + H, y0 + H + 5.2, 25, F.d / 2.6, 2);
    cap(tower, y0 + H + 5.2, 0x8d8a82)
  }
  claim(find(-800.9, 298.9), florida);

  // ----------------------------------------------- Kursaal (2007) --
  const kursaalSign = sign('KURSAAL · centro de congresos', '#efe8d4', '#38424a');

  function drum(x, z, y0, y1, r, color, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
      quad([x + r * cos(a), y0, z + r * sin(a)], [x + r * cos(b), y0, z + r * sin(b)],
        [x + r * cos(b), y1, z + r * sin(b)], [x + r * cos(a), y1, z + r * sin(a)], color, .84 + .2 * sin(a + .7))
    }
  }

  function cone(x, z, y0, y1, r0, r1, colors, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n;
      quad([x + r0 * cos(a), y0, z + r0 * sin(a)], [x + r0 * cos(b), y0, z + r0 * sin(b)],
        [x + r1 * cos(b), y1, z + r1 * sin(b)], [x + r1 * cos(a), y1, z + r1 * sin(a)],
        colors[i % colors.length], .9 + .2 * sin(a + .7))
    }
  }

  function kursaal(o, detail) {
    const [lo, hi] = floorOf(o.ring), y0 = lo + .25, H = 9.4;
    const cream = 0xf3ecd6;
    cap(o.ring, y0 + H, 0xcfc8b6);
    let front = null;
    for (const F of edges(o.ring)) {
      skinFace(F, 0, F.d, lo - .55, y0 + H + .6, 21, max(1, F.d / 4), 3, 0, cream);
      plinth(F, y0 + .7, 29);
      block(F, 0, F.d, y0 + H + .6, y0 + H + .85, -.1, .25, 0xd9cda9);
      if (F.d < 3.4) continue;
      const n = max(1, Math.round(F.d / 3.3)), w = F.d / n;
      for (let k = 0; k < n; k++) {
        const s = (k + .5) * w;
        face(F, s - .72, s + .72, y0 + 6.1, y0 + 8.3, 0x2f414d, .05, 1);
        if (detail) block(F, s - .9, s + .9, y0 + 5.92, y0 + 6.08, 0, .3, 0xd0c5a5)
      }
      if (F.nz < -.55 && (!front || F.d > front.d)) front = F
    }
    if (front) {
      const F = front, s1 = min(F.d - .3, 9.5);
      signFace(F, .5, s1, y0 + 4.85, y0 + 5.8, kursaalSign, .1);
      skinFace(F, .5, s1, y0 + .35, y0 + 3.75, 28, 4, 1, .07);
      block(F, .2, s1 + .3, y0 + 3.78, y0 + 4.15, 0, 2.1, cream);
      for (const s of [.8, s1 - .3]) {
        const q = F.pt(s, 0, 1.7);
        cylinder(q[0], q[2], G(q[0], q[2]) - .3, .28, y0 + 3.8 - G(q[0], q[2]) + .3, 0xe7ddc0, 12)
      }
    }
    const tx0 = -396, tz0 = 382.6, g = G(tx0, tz0), sides = detail && !low ? 28 : 14;
    drum(tx0, tz0, g - .6, g + 28.6, 3.1, cream, sides);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6, c = cos(a), d = sin(a);
      for (let y = 4; y < 27.5; y += detail ? 2.55 : 7.6) {
        if ((i + floor(y)) % 3 === 0) continue;
        const r = 3.13, w = .3;
        quad([tx0 + r * c + w * d, g + y, tz0 + r * d - w * c], [tx0 + r * c - w * d, g + y, tz0 + r * d + w * c],
          [tx0 + r * c - w * d, g + y + .7, tz0 + r * d + w * c], [tx0 + r * c + w * d, g + y + .7, tz0 + r * d - w * c], 0x31434f, 1)
      }
    }
    drum(tx0, tz0, g + 28.6, g + 29.05, 3.45, 0xd9cda9, sides);
    drum(tx0, tz0, g + 29.05, g + 32.7, 2.95, 0x52707d, sides);
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      box(tx0 + 3 * cos(a), g + 29.05, tz0 + 3 * sin(a), .28, 3.65, .28, cream, a)
    }
    drum(tx0, tz0, g + 32.7, g + 33.1, 3.45, 0xd9cda9, sides);
    cone(tx0, tz0, g + 33.1, g + 35.3, 3.45, .2, [0xc9b98d, 0xbba877], sides);
    blob(tx0, g + 35.7, tz0, .46, .5, .46, 0x8b7a4e);
    box(tx0, g + 36, tz0, .07, 2.1, .07, 0x3f4749);
    box(tx0, g + 37.5, tz0, 1.15, .07, .05, 0x3f4749, .6);
    // Striped drum over the foyer and the auditorium rotunda to the south.
    for (const [x, z, r, top, peak] of [[-392.2, 388.6, 4.6, 11.6, 14.3], [-394.6, 421.6, 7.6, 14.4, 17.6]]) {
      drum(x, z, y0 + H - .2, y0 + top, r, cream, sides);
      cone(x, z, y0 + top, y0 + peak, r + .5, 1.15, [0xd8c99c, 0x9a7b55], sides);
      drum(x, z, y0 + peak, y0 + peak + 1.5, 1.15, 0x52707d, 12);
      cone(x, z, y0 + peak + 1.5, y0 + peak + 2.5, 1.45, .05, [0xc9b98d], 12)
    }
  }
  claim(find(-388.3, 382.9), kursaal);
  claim(find(-375.5, 400.5), (o, detail) => {
    const [lo] = floorOf(o.ring), y0 = lo + .2;
    cap(o.ring, y0 + 7.3, 0xcfc8b6);
    for (const F of edges(o.ring)) {
      skinFace(F, 0, F.d, lo - .55, y0 + 7.9, 21, max(1, F.d / 4), 3, 0, 0xf3ecd6);
      plinth(F, y0 + .7, 29);
      if (F.d < 4) continue;
      face(F, F.d * .2, F.d * .8, y0 + 4.5, y0 + 6.5, 0x2f414d, .05, 1);
      if (detail) {
        block(F, F.d * .15, F.d * .85, y0 + 4.25, y0 + 4.42, 0, .8, 0xe2d8ba);
        railing(F, F.d * .15, F.d * .85, y0 + 4.42, .8)
      }
    }
  });
  solidCircle(-396, 382.6, 3.15);

  // ------------------- Hotel Mir Octavio and Estación de San Bernardo --
  const octavioSign = sign('HOTEL LEVANTERA', '#f3efe2', '#0f7a3c');
  const busSign = sign('ESTACIÓN DE AUTOBUSES  SAN BERNARDO', '#efe7d3', '#3b3f42');

  function hotel(o, detail) {
    const [lo, hi] = floorOf(o.ring);
    const y0 = hi + .1, H = 22.4, ivoryTint = 0xfffbee;
    const east = [[-695.3, 419.8], [-662.9, 418.7], [-662.3, 436.2], [-695, 436.6]];
    cap(o.ring, y0 + H, 0xc9c2b4);
    cap(east, y0 + H, 0xc9c2b4);
    const walls = [...edges(o.ring).filter(F => !(F.a[0] > -696.2 && F.b[0] > -696.2)),
      ...edges(east).filter(F => !(F.a[0] < -694 && F.b[0] < -694))];
    for (const F of walls) {
      const cols = max(1, Math.round(F.d / 3.2));
      skinFace(F, 0, F.d, lo - .55, y0 + 3.9, F.d > 3 ? 13 : 11, cols, 1);
      plinth(F, y0 + .1, 29);
      if (F.d > 2.6) skinFace(F, 0, F.d, y0 + 3.9, y0 + H - .2, 4, cols, 6, 0, ivoryTint, 7);
      else skinFace(F, 0, F.d, y0 + 3.9, y0 + H - .2, 21, 1, 6, 0, ivoryTint);
      skinFace(F, 0, F.d, y0 + H - .2, y0 + H + 1.05, 21, max(1, F.d / 3), 1, 0, ivoryTint);
      if (F.d > 5.5 && detail) for (let j = 0; j < 6; j++) {
        const y = y0 + 3.9 + j * (H - 4.1) / 6;
        const spans = F.d > 20 ? [[.3, 3.4], [F.d - 3.4, F.d - .3]] : low ? [] : [[.3, 2.6]];
        for (const [a, b] of spans) {
          block(F, a, b, y - .02, y + .14, 0, .9, 0xece6d6);
          railing(F, a, b, y + .14, .9, !low)
        }
      }
    }
    // West end: the glazed stair strip between the corner balconies.
    const W = framer([-721.4, 422.4], [-721.4, 432]);
    skinFace(W, 3.3, 6.3, y0 + 4.2, y0 + H - .5, 28, 1, 6, .12);
    block(W, -.5, 10.2, y0 + 3.55, y0 + 3.95, 0, 2.3, 0xe4ddca);
    signFace(W, .3, 9.3, y0 + H + 1.2, y0 + H + 2.55, octavioSign, -.2);
    const N = framer([-662.9, 418.6], [-716.3, 420.3]);
    signFace(N, 18, 31, y0 + H + 1.2, y0 + H + 2.85, octavioSign, -.3);
    if (detail) {
      for (const [F, a, b, t] of [[W, .3, 9.3, -.3], [N, 18, 31, -.4]])
        for (let s = a + .4; s < b; s += 1.6) block(F, s, s + .08, y0 + H + .9, y0 + H + 2.4, t - .08, t, 0x4d5354);
      box(-688, y0 + H, 428, 7, 2.8, 5.4, 0xe8e1d2);
      box(-676, y0 + H, 427, 4.2, 1.3, 3.2, 0xb9bec0)
    }
  }
  claim(find(-695.5, 419.8, o => o.h > 12), hotel);

  function busStation(o, detail) {
    const [lo] = floorOf(o.ring), y0 = lo + .2, H = 6.4;
    const low2 = [[-662.3, 436.2], [-695, 436.6], [-695, 437], [-681.5, 436.6], [-681.1, 443], [-679.1, 443],
      [-678.7, 454.8], [-693.9, 464.7], [-725.9, 466], [-725.4, 478.9], [-707.1, 481.7], [-692, 481.5],
      [-675.6, 478.6], [-659.9, 474]];
    cap(low2, y0 + H, 0xb9b4a8);
    let best = null;
    for (const F of edges(o.ring)) {
      if (F.nz < -.7 && F.a[1] < 425 && F.b[1] < 425) continue;
      skinFace(F, 0, F.d, y0 + 1.25, y0 + H + .75, 21, max(1, F.d / 4), 2, 0, 0xf1e8d1);
      plinth(F, y0 + 1.25, 29);
      block(F, 0, F.d, y0 + H + .75, y0 + H + .95, -.1, .2, 0xcfc4a8);
      if (F.d > 5) {
        const n = max(1, Math.round(F.d / 4));
        skinFace(F, .6, F.d - .6, y0 + 3.5, y0 + 5.15, 28, n, 1, .05);
        if (F.nx > .6 && (!best || F.d > best.d)) best = F
      }
    }
    if (best) {
      const m = best.d / 2, w = min(best.d / 2 - .6, 10);
      signFace(best, m - w, m + w, y0 + 5.3, y0 + 5.3 + w / 4, busSign, .09);
      const q = best.pt(m, 0, 0), g = G(q[0], q[2]);
      face(best, m - 3, m + 3, g, g + 3.1, 0x1d262b, .07, 1);
      block(best, m - 4.2, m + 4.2, g + 3.15, g + 3.42, 0, 2, 0x8f9596)
    }
    if (detail) for (let k = 0; k < 4; k++) box(-700 + k * 8, y0 + H, 455 + k * 4, 3.2, 1.1, 2.2, 0xc5c9c8, .1)
  }
  claim(find(-695.5, 419.8, o => o.h < 12), busStation);

  // --------------------------------------------- Estación de ferrocarril --
  const trainSign = sign('ALGECIRAS', '#f2f1ec', '#2c3235'), adifSign = sign('vía 0', '#f2f1ec', '#0f7c5f');

  function railway(o, detail) {
    const [lo] = floorOf(o.ring.filter(p => p[0] > -833)), y0 = lo + .2;
    const H = 7.6, roof = 0xc9ccc9, white = 0xf3f2ed;
    const hall = [[-830.9, 375.2], [-795.6, 373.6], [-793.4, 415], [-828.8, 417]];
    cap(o.ring, y0 + 5.05, roof);
    cap(hall, y0 + H, 0xb9bcb8);
    for (const F of edges(o.ring)) {
      if (F.a[0] < -832 || F.b[0] < -832) {
        // Platform canopies: a fascia on slim steel columns.
        face(F, 0, F.d, y0 + 4.55, y0 + 5.2, 0x8d9698, 0);
        const n = max(1, Math.round(F.d / 8));
        for (let k = 0; k < n; k++) {
          const q = F.pt((k + .5) * F.d / n, 0, -.35), g = G(q[0], q[2]);
          box(q[0], g - .3, q[2], .26, y0 + 4.6 - g + .3, .26, 0x6e787b)
        }
      }
    }
    for (const F of edges(hall)) {
      skinFace(F, 0, F.d, lo - .55, y0 + H + .7, 21, max(1, F.d / 4), 2, 0, white);
      plinth(F, y0 + .75, 29);
      block(F, 0, F.d, y0 + H + .7, y0 + H + .9, -.1, .25, 0xcfd2cd);
      const east = F.nx > .7, n = max(1, Math.round(F.d / 4.6)), w = F.d / n;
      for (let k = 0; k < n; k++) {
        const s = (k + .5) * w;
        if (east) {
          arch(F, s, y0 + .2, y0 + 3.35, w - 1.15, 0x1f2a30, .06);
          if (detail) {
            face(F, s - .06, s + .06, y0 + .2, y0 + 3.35, 0xc9cecb, .09);
            face(F, s - (w - 1.15) / 2, s + (w - 1.15) / 2, y0 + 3.3, y0 + 3.42, 0xc9cecb, .09)
          }
        } else face(F, s - 1.15, s + 1.15, y0 + 3.6, y0 + 5.6, 0x2f414d, .05, 1)
      }
      if (east) {
        const m = F.d / 2;
        signFace(F, m - 4.6, m + 4.6, y0 + 6.1, y0 + 7.25, trainSign, .1);
        block(F, m - 6, m + 6, y0 + 5.55, y0 + 5.82, 0, 2.6, 0xdfe2de)
      }
    }
    const upper = [[-826.5, 381], [-801.5, 380], [-800, 407], [-825, 408.3]];
    cap(upper, y0 + 11.4, 0xb9bcb8);
    for (const F of edges(upper)) {
      skinFace(F, 0, F.d, y0 + H, y0 + 11.9, 21, max(1, F.d / 4), 1, 0, white);
      const n = max(1, Math.round(F.d / 4.2)), w = F.d / n;
      for (let k = 0; k < n; k++) arch(F, (k + .5) * w, y0 + 8.3, y0 + 9.7, w - 1.3, 0x31434f, .06)
    }
    // Clock tower at the south end of the front.
    const tower = [[-801.6, 407.6], [-794.1, 407.2], [-793.6, 415.2], [-801.1, 415.6]];
    cap(tower, y0 + 15.6, 0xb9bcb8);
    for (const F of edges(tower)) {
      skinFace(F, 0, F.d, y0 + H, y0 + 16.2, 21, 2, 2, 0, white);
      const m = F.d / 2;
      rondel(F, m, y0 + 13.6, 1.45, 0x2b3033, .08);
      rondel(F, m, y0 + 13.6, 1.3, 0xfbfaf4, .1);
      block(F, m - .06, m + .06, y0 + 13.55, y0 + 14.55, .11, .15, 0x1c1f21);
      block(F, m - .05, m + .75, y0 + 13.54, y0 + 13.66, .11, .15, 0x1c1f21);
      if (F.nx > .7) signFace(F, m - 2, m + 2, y0 + 10.1, y0 + 11.05, adifSign, .1)
    }
  }
  claim(find(-828.8, 391.5), railway);
  claim(find(-923.7, 395.5), (o, detail) => {
    const [lo] = floorOf(o.ring), y0 = lo + 5;
    cap(o.ring, y0, 0xc9ccc9);
    for (const F of edges(o.ring)) {
      face(F, 0, F.d, y0 - .6, y0 + .15, 0x8d9698, 0);
      const n = max(1, Math.round(F.d / 8));
      for (let k = 0; k < n; k++) {
        const q = F.pt((k + .5) * F.d / n, 0, -.35), g = G(q[0], q[2]);
        box(q[0], g - .3, q[2], .26, y0 - .55 - g + .3, .26, 0x6e787b)
      }
    }
  });

  // ------------------- Consulate of Morocco and the Cristo de la Alameda --
  const consulSign = sign('CONSULADO GENERAL DEL REINO DE MARRUECOS', '#efe8da', '#6e1c17');

  function consulate(o, detail) {
    const [lo, hi] = floorOf(o.ring), y0 = lo + .25, H = 11.2, salmon = 0xe99a78, grey = 0xb9b7b2;
    cap(o.ring, y0 + H, 0xc08f79);
    if (!o.edges) o.edges = edges(o.ring).map(F => ({ F, kind: facing(F) }));
    let main = null;
    for (const { F, kind } of o.edges) {
      skinFace(F, 0, F.d, lo - .55, y0 + H, 21, max(1, F.d / 4), 3, 0, kind === 'party' ? 0xe0d8ca : salmon);
      if (kind === 'party' || F.d < 4) continue;
      if (kind === 'street' && (!main || (F.nz < -.5) - (main.nz < -.5) || F.d - main.d) > 0) main = F;
      plinth(F, y0 + .8, 29);
      const n = max(2, Math.round(F.d / 3.8)), w = F.d / n;
      for (let k = 0; k <= n; k++) {
        const s = min(F.d - .3, max(.3, k * w));
        block(F, s - .28, s + .28, y0 + .8, y0 + H, 0, .14, grey)
      }
      for (let k = 0; k < n; k++) {
        const s = (k + .5) * w;
        arch(F, s, y0 + 1.1, y0 + 3.05, 1.6, 0xe9e5db, .05);
        arch(F, s, y0 + 1.25, y0 + 3.0, 1.3, 0x2b373d, .08);
        for (const y of [4.55, 7.85]) {
          face(F, s - .85, s + .85, y0 + y - .15, y0 + y + 2.45, 0xe9e5db, .05);
          face(F, s - .68, s + .68, y0 + y, y0 + y + 2.25, 0x2b373d, .08, 1);
          if (!detail) continue;
          block(F, s - 1.15, s + 1.15, y0 + y - .16, y0 + y, 0, .6, grey);
          railing(F, s - 1.15, s + 1.15, y0 + y, .6, !low)
        }
      }
      block(F, 0, F.d, y0 + H, y0 + H + .2, -.1, .3, grey);
      if (detail) {
        for (let s = .3; s < F.d - .2; s += low ? 1.2 : .5) block(F, s, s + .16, y0 + H + .2, y0 + H + .86, -.02, .14, grey);
        block(F, 0, F.d, y0 + H + .86, y0 + H + 1.02, -.08, .2, grey)
      }
    }
    main = o.edges.map(e => e.F).filter(F => F.nz < -.5).sort((p, q) => q.d - p.d)[0] || main;
    if (main) {
      const m = main.d / 2;
      signFace(main, m - 3.4, m + 3.4, y0 + 3.95, y0 + 4.38, consulSign, .16);
      const q = main.pt(m, 0, .35);
      box(q[0], y0 + H, q[2], .07, 4.6, .07, 0xd9dcdb);
      const G0 = framer([q[0], q[2]], [q[0] + main.u, q[2] + main.v]);
      quad(G0.pt(.04, y0 + H + 3.2), G0.pt(1.84, y0 + H + 3.2), G0.pt(1.84, y0 + H + 4.55), G0.pt(.04, y0 + H + 4.55), 0xc1272d, 1);
      for (const t of [-.015, .015]) {
        const c = G0.pt(.94, y0 + H + 3.87, t);
        const tip = i => G0.pt(.94 + .46 * cos(PI / 2 + i * 4 * PI / 5), y0 + H + 3.87 + .46 * sin(PI / 2 + i * 4 * PI / 5), t);
        for (let i = 0; i < 5; i++) tri(c, tip(i), tip(i + 1), 0x0b6b3a)
      }
    }
  }
  claim(find(-490.0, 368.9), consulate);

  claim(find(-569.2, 350.8), (o, detail) => {
    const [lo, hi] = floorOf(o.ring), y0 = hi + .08, H = 6.3;
    cap(o.ring, y0 + H, 0xb96f4f);
    let main = null;
    for (const F of edges(o.ring)) {
      skinFace(F, 0, F.d, lo - .55, y0 + H + .5, 11, max(1, F.d / 4), 2);
      plinth(F, y0 + .7, 21, 0xd9b45c);
      block(F, 0, F.d, y0 + H + .5, y0 + H + .68, -.1, .18, 0xd9a441);
      if (F.d > 4 && F.nz < -.3 && (!main || F.d > main.d)) main = F
    }
    if (!main) return;
    const m = main.d / 2;
    face(main, m - 1.35, m + 1.35, y0, y0 + 3.5, 0xd9a441, .05);
    arch(main, m, y0, y0 + 2.45, 1.85, 0x4a2d1f, .09);
    rondel(main, m, y0 + 4.9, .55, 0xd9a441, .06);
    rondel(main, m, y0 + 4.9, .38, 0x27333a, .09);
    block(main, m - 1.4, m + 1.4, y0 + H + .68, y0 + H + 2.6, -.45, .04, 0xfaf8f1);
    block(main, m - 1.55, m + 1.55, y0 + H + 2.6, y0 + H + 2.78, -.5, .12, 0xd9a441);
    arch(main, m, y0 + H + .95, y0 + H + 1.85, .85, 0x2c2c2b, .07);
    if (detail) {
      const q = main.pt(m, 0, .16);
      blob(q[0], y0 + H + 1.75, q[2], .3, .48, .3, 0x6d5a31, 7);
      const c = main.pt(m, 0, -.2);
      box(c[0], y0 + H + 2.78, c[2], .08, 1.15, .08, 0x2f2c29);
      box(c[0], y0 + H + 3.5, c[2], .6, .08, .08, 0x2f2c29, atan2(main.v, main.u))
    }
  });

  // ---------------------------------------------- take over the volumes --
  const fabricOf = new Map(own.map(o => [o.p, o]));
  const cadastral = hub.building;
  hub.building = (h, p, detail, style) => {
    const o = fabricOf.get(p);
    if (!o) return cadastral(h, p, detail, style);
    const start = pos.length, fronts = hub.fronts.length, level = G(p[0], p[1]);
    const singular = SINGULAR.get(p);
    if (singular) singular(o, detail);
    else fabric(o, detail);
    // add() lifts everything by the level of the first vertex; undo that here.
    for (let i = start + 1; i < pos.length; i += 3) pos[i] -= level;
    for (let i = fronts + 1; i < hub.fronts.length; i += 3) hub.fronts[i] -= level
  };

  // ----------------------------------------------- squares and paving --
  const PALMA = [[-546.9, 100.9], [-541.1, 98.1], [-538.3, 96.9], [-482.9, 70.1], [-480.5, 74.1], [-478, 78.5],
    [-482.6, 85.2], [-476.3, 97.5], [-470.8, 113], [-468.9, 120.1], [-465, 115.6], [-462.6, 124.3], [-460.9, 130.7],
    [-496.9, 144.7], [-520.2, 153.7], [-527.8, 137.3], [-528.3, 135.3], [-530.2, 131.7], [-539.5, 114.2],
    [-539.6, 112.2], [-546.9, 100.9]];
  const JUAN = [[-702.4, 254.9], [-696.8, 246.1], [-675.5, 261.8], [-687.2, 281], [-698.8, 273.2], [-707.6, 262.6]];
  const WEST_GARDEN = [[-780, 262], [-754, 251], [-733, 270], [-742, 288], [-776, 287]];
  const MORET = [[-480, 331], [-436, 321], [-378, 334], [-360, 350], [-366, 366], [-410, 370], [-452, 364], [-480, 360]];
  const HISPANO = [[-717.2, 319.7], [-719, 340.3], [-719.6, 348.3], [-641.6, 353.6], [-644.8, 360.1], [-635.9, 364.6],
    [-649.8, 389.1], [-643.2, 388.5], [-635, 387.9], [-622.6, 385.6], [-604.8, 382.4], [-580.2, 369.2], [-584.5, 358.4],
    [-594.9, 353.9], [-679.1, 296.6], [-693.3, 322.6]];
  const STATION_LOT = [[-944.1, 419], [-900.7, 418], [-857.6, 424], [-836, 424], [-836, 444], [-857.6, 441.7],
    [-879.3, 442.2], [-900.7, 434.5], [-944.1, 428.6]];
  const COACH_YARD = [[-832, 452], [-793, 444], [-772, 446], [-771, 468], [-792, 484], [-830, 488]];
  const lanes = [
    [6, [[-604.6, 104.6], [-626.9, 118.6], [-653.8, 130.4], [-676.9, 137.3], [-691.2, 142.7], [-705.2, 152.2], [-727.3, 166.7], [-733.6, 168.2]]],
    [5, [[-559, 74.5], [-561.4, 69.2], [-565.1, 62.2], [-569.5, 51.3], [-570.1, 45.2], [-569.6, 40.1], [-568.5, 28.6], [-566.8, 18.1], [-566.7, 14]]],
    [4.5, [[-566.8, 18.1], [-573.1, 23.2], [-583.5, 28.5], [-597.9, 33.6], [-614.3, 36.2], [-628.3, 39], [-644, 41.6]]],
    [5.5, [[-696.9, 326.6], [-692.5, 292.4], [-680.9, 276.2], [-635.1, 217.2], [-632.8, 214.2], [-619.2, 198.5], [-602.7, 182.6], [-583, 163.4], [-577.8, 159.1]]],
    [6, [[-558.3, 149.1], [-534.4, 133.9], [-530.2, 131.7]]],
    [4, [[-733.6, 168.2], [-730.2, 171.8], [-715.4, 196]]],
    [4, [[-635.1, 217.2], [-608.9, 237.9]]],
    [4, [[-602.7, 182.6], [-584.7, 212.2], [-582.5, 216.7]]],
    [5, [[-541.3, 472.3], [-537.7, 462.5], [-530.5, 442.7], [-514.2, 414], [-512.2, 411.1], [-503.4, 397.6], [-504, 394.3], [-507.4, 384.3], [-508.8, 380]]],
    [5, [[-523.5, 360.5], [-530.6, 356.9], [-534.1, 355.2], [-538.6, 352.9], [-548.5, 348.2], [-561, 359.6], [-571.1, 368.6], [-581.7, 375.3], [-584.4, 383.5], [-582, 392.5]]],
    [4, [[-381.2, 488.9], [-383.1, 484.5], [-387.4, 477.4], [-392, 472.8], [-397.1, 467.1], [-400.8, 462.6], [-403, 459.6]]]
  ];

  function fillRing(c, r, color) {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.fill()
  }

  function grid(c, r, angle, step, color, width = .06) {
    c.save();
    c.beginPath();
    for (const [x, z] of r) c.lineTo(x, z);
    c.closePath();
    c.clip();
    let x = 0, z = 0, span = 0;
    for (const [a, b] of r) {
      x += a / r.length;
      z += b / r.length
    }
    for (const [a, b] of r) span = max(span, hypot(a - x, b - z));
    c.translate(x, z);
    c.rotate(angle);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (let t = -span; t <= span; t += step) {
      c.moveTo(t, -span);
      c.lineTo(t, span);
      c.moveTo(-span, t);
      c.lineTo(span, t)
    }
    c.stroke();
    c.restore()
  }

  function paintZone(c, detail) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (const [w, p] of lanes) {
      c.beginPath();
      for (const [x, z] of p) c.lineTo(x, z);
      c.strokeStyle = '#8d8578';
      c.lineWidth = w + .35;
      c.stroke();
      c.strokeStyle = '#c3bbac';
      c.lineWidth = w;
      c.stroke();
      if (detail) {
        c.strokeStyle = '#9d9486';
        c.lineWidth = .28;
        c.stroke()
      }
    }
    fillRing(c, PALMA, '#c7bfb0');
    grid(c, PALMA, -.45, detail ? 1.2 : 6, '#a59c8e');
    c.strokeStyle = '#9a6b5a';
    c.lineWidth = .8;
    c.beginPath();
    for (const [x, z] of marketRing) c.lineTo(MK.x + (x - MK.x) * 1.19, MK.z + (z - MK.z) * 1.19);
    c.closePath();
    c.stroke();
    fillRing(c, JUAN, '#c9a99a');
    grid(c, JUAN, -.6, detail ? .9 : 5, '#a98879');
    fillRing(c, WEST_GARDEN, '#c49b92');
    grid(c, WEST_GARDEN, -.2, detail ? 1 : 5, '#a47d75');
    c.strokeStyle = '#55722f';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(-773, 270);
    c.bezierCurveTo(-762, 258, -754, 290, -741, 272);
    c.stroke();
    fillRing(c, MORET, '#b3b1ab');
    grid(c, MORET, .12, detail ? 1.5 : 7, '#8f8e89');
    fillRing(c, HISPANO, '#66676a');
    fillRing(c, STATION_LOT, '#6b6c6e');
    fillRing(c, COACH_YARD, '#77787a');
    if (detail) {
      c.lineCap = 'butt';
      c.fillStyle = '#e6e2d6';
      for (const [x, z, a, n] of bays) {
        c.save();
        c.translate(x, z);
        c.rotate(a);
        for (let i = 0; i <= n; i++) c.fillRect(i * 2.55 - .05, -2.45, .1, 4.9);
        c.restore()
      }
    }
    c.restore()
  }
  const baseGround = hub.groundDetails;
  hub.groundDetails = (c, x, z, detail) => {
    baseGround(c, x, z, detail);
    if (x > -340 || x + 120 < -960 || z > 500 || z + 120 < 0) return;
    paintZone(c, detail)
  };

  // -------------------------------------------------- parked vehicles --
  const bays = [];

  function lotRow(ring, x, z, a, n, seed) {
    bays.push([x, z, a, n]);
    const rnd = generator(seed), flat = ring.flat();
    for (let i = 0; i < n; i++) {
      const X = x + (i + .5) * 2.55 * cos(a), Z = z + (i + .5) * 2.55 * sin(a);
      const keep = rnd() > .22, turn = rnd() > .5 ? PI : 0, paint = parkingColors[floor(rnd() * parkingColors.length)];
      if (!keep || !insideRing(X, Z, flat) || roadGap(X, Z) < 2.4 || occupant(X, Z)) continue;
      parked(X, Z, a + turn, paint)
    }
  }
  [[-712, 326.5, -.07, 26], [-712, 342.5, -.07, 26], [-676, 309, -.6, 7], [-640, 372, -.2, 14], [-652, 333, -.07, 5]]
    .forEach((r, i) => lotRow(HISPANO, r[0], r[1], r[2], r[3], 700 + i));
  [[-938, 423.5, -.04, 17], [-890, 428, .1, 10], [-858, 434, -.05, 8]]
    .forEach((r, i) => lotRow(STATION_LOT, r[0], r[1], r[2], r[3], 800 + i));

  // Coaches waiting in the yard behind the station.
  function coach(F, livery, detail) {
    const q = F.pt(6, 0, 0), g = G(q[0], q[2]);
    block(F, 0, 12, g + .38, g + 1.55, -1.27, 1.27, livery);
    block(F, .06, 11.94, g + 1.55, g + 2.62, -1.25, 1.25, 0x1e2a31);
    block(F, 0, 12, g + 2.62, g + 3.3, -1.27, 1.27, 0xf2f2ee);
    block(F, 3.4, 7, g + 3.3, g + 3.55, -.8, .8, 0xd7dad8);
    for (const s of [2.2, 9.4])
      for (const t of [-1.18, 1.18]) block(F, s - .5, s + .5, g - .02, g + 1.0, t - .14, t + .14, 0x17191b);
    if (!detail) return;
    for (let s = 1.4; s < 11.5; s += 1.5)
      for (const t of [-1.265, 1.265]) block(F, s, s + .09, g + 1.55, g + 2.62, t - .012, t + .012, 0xc9cecc)
  }
  [[-825, 460, -.25, 0x2f8a4a], [-819, 465.5, -.25, 0xf0f0ec], [-813, 471, -.25, 0x2a5f9e], [-807, 476.5, -.25, 0x2f8a4a]]
    .forEach(([x, z, a, k]) => {
      const F = framer([x, z], [x + 12 * cos(a), z + 12 * sin(a)]), m = F.pt(6, 0, 0);
      if (roadGap(m[0], m[2]) < 2 || occupant(m[0], m[2])) return;
      site(m[0], m[2], detail => coach(F, k, detail));
      solidBox(m[0], m[2], 12, 2.56, a);
      const foot = [[0, -1.2], [12, -1.2], [12, 1.2], [0, 1.2]].map(([s, t]) => F.pt(s, 0, t)).flatMap(q => [q[0], q[2]]);
      cover(m[0] - 7, m[2] - 7, m[0] + 7, m[2] + 7, 'shadows', foot)
    });

  // ---------------------------------------------- trees and furniture --
  const taken = [];
  const free = (x, z, r, gap) => roadGap(x, z) > gap && !occupant(x, z) &&
    !taken.some(([a, b, q]) => hypot(a - x, b - z) < r + q) && !insideRing(x, z, marketRing.flat());
  const take = (x, z, r) => taken.push([x, z, r]);
  {
    const t = urbanData.points.tree || [], p = urbanData.points.palm || [];
    for (const list of [t, p])
      for (let i = 0; i < list.length; i += 2)
        if (inZone(list[i], list[i + 1])) take(list[i], list[i + 1], 1.2)
  }

  function tree(x, z, kind, seed) {
    take(x, z, kind === 'orange' ? 1.3 : 2);
    add(x, z, detail => {
      if (kind === 'fan') fanPalm(x, z, 11 + hash(x, z) * 4, hash(z, x) * 6.28, 1.02);
      else if (kind === 'date') palm(x, z, 8.5 + hash(x, z) * 3.5);
      else if (kind === 'orange') {
        const first = frontTint.length;
        grove(x, z, true, 0, detail);
        foliageTint(first, .82, .98, .72);
        if (detail && !low) for (let i = 0; i < 9; i++) {
          const a = i * 2.4, r = .7 + .5 * hash(i, x);
          blob(x + r * cos(a), 2.6 + 1.3 * hash(z, i), z + r * sin(a), .075, .075, .075, 0xf08a19, 5)
        }
      } else if (kind === 'ficus') {
        const first = frontTint.length;
        grove(x, z, false, 0, detail);
        grove(x + 1.6, z + .9, false, 1.4, detail);
        grove(x - 1.3, z - 1.2, false, 1.1, detail);
        foliageTint(first, .72, .88, .74)
      } else grove(x, z, false, 0, detail)
    });
    solidCircle(x, z, { fan: .3, date: .38, orange: .2, ficus: .75, shade: .3 }[kind])
  }

  function fernandino(x, z) {
    take(x, z, .5);
    add(x, z, detail => {
      if (!detail) return;
      cylinder(x, z, 0, .15, .55, 0x1f3b2c, 8);
      cylinder(x, z, .55, .065, 2.95, 0x1f3b2c, 6);
      box(x, 3.5, z, .42, .08, .42, 0x1f3b2c);
      box(x, 3.58, z, .34, .5, .34, 0xf3e6b8);
      cone(x, z, 4.08, 4.42, .36, .03, [0x1f3b2c], 4)
    });
    solidCircle(x, z, .16)
  }

  function mast(x, z, a) {
    take(x, z, .6);
    add(x, z, detail => {
      if (!detail) return;
      cylinder(x, z, 0, .11, 8.2, 0x8f979a, 7);
      localFrame(x, z, a, () => {
        box(0, 8.05, .75, .1, .1, 1.6, 0x8f979a);
        box(0, 7.92, 1.6, .34, .16, .72, 0x6c7477)
      })
    });
    solidCircle(x, z, .15)
  }

  function cortenLamp(x, z, a) {
    take(x, z, .6);
    add(x, z, detail => {
      if (!detail) return;
      localFrame(x, z, a, () => {
        box(0, 0, 0, .28, 5.4, .16, 0x7b4528);
        box(0, 5.24, .85, .28, .16, 1.85, 0x7b4528);
        box(0, 5.18, 1.45, .22, .06, .6, 0xefe6c8)
      })
    });
    solidCircle(x, z, .2)
  }

  function bench(x, z, a) {
    take(x, z, 1.2);
    add(x, z, detail => {
      if (detail) seat(x, z, a)
    });
    solidBox(x, z, 2.5, .62, a)
  }

  function litter(x, z) {
    add(x, z, detail => {
      if (!detail) return;
      cylinder(x, z, 0, .045, .75, 0x4a5052, 5);
      cylinder(x, z, .5, .23, .62, 0x5a6266, 9);
      cylinder(x, z, 1.12, .25, .07, 0x2f3538, 9)
    });
    solidCircle(x, z, .25)
  }

  // Containers at the recycling points mapped in OpenStreetMap.
  function containers(x0, z0) {
    const [x, z] = clear([x0, z0], 1.4), n = nearest(x, z);
    const a = n ? atan2(n.s.Z - n.s.z, n.s.X - n.s.x) : 0;
    if (occupant(x, z) || [-3, 3].some(k => roadGap(x + cos(a) * k, z + sin(a) * k) < .6)) return;
    add(x, z, detail => {
      if (!detail) return;
      localFrame(x, z, a, () => {
        [0x2f7d3b, 0xe9c11f, 0x2158a5, 0x6e7477].forEach((k, i) => {
          const u = (i - 1.5) * 1.55;
          box(u, .12, 0, 1.38, 1.25, 1.0, k);
          box(u, 1.37, 0, 1.44, .14, 1.06, 0x3b4043);
          for (const s of [-.5, .5]) box(u + s, 0, 0, .14, .14, .7, 0x17191b)
        })
      })
    });
    solidBox(x, z, 6.2, 1.06, a)
  }
  [[-425, 77], [-722, 366], [-871, 179], [-915, 130]].forEach(p => containers(...p));

  // Shelters beside the bus stops of OpenStreetMap, on the pavement side.
  function shelter(x0, z0) {
    const n = nearest(x0, z0);
    if (!n) return;
    const s = n.s, u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
    const side = (x0 - n.x) * -v + (z0 - n.z) * u >= 0 ? 1 : -1, off = roadWidth(s) / 2 + 1.75;
    let x = 0, z = 0, ok = false;
    for (const along of [3.6, -3.6, 6.5, -6.5]) {
      x = n.x + u * along - v * side * off;
      z = n.z + v * along + u * side * off;
      if ([-1.9, 0, 1.9].every(k => !occupant(x + u * k, z + v * k) && roadGap(x + u * k, z + v * k) > .9)) {
        ok = true;
        break
      }
    }
    if (!ok) return;
    const F = side > 0 ? framer([x + u * 1.9, z + v * 1.9], [x - u * 1.9, z - v * 1.9]) :
      framer([x - u * 1.9, z - v * 1.9], [x + u * 1.9, z + v * 1.9]);
    take(x, z, 2.2);
    site(x, z, detail => {
      if (!detail) return;
      const g = G(x, z);
      for (const k of [.06, 3.66]) block(F, k, k + .09, g - .3, g + 2.5, -.72, -.63, 0x3f4a50);
      block(F, -.1, 3.9, g + 2.5, g + 2.64, -.85, .75, 0x2e5d86);
      block(F, .15, 3.65, g + .35, g + 2.35, -.7, -.67, 0xa9c0c6);
      block(F, 3.68, 3.74, g + .35, g + 2.35, -.63, .45, 0xe4e1d4);
      block(F, .5, 2.9, g + .42, g + .5, -.6, -.2, 0x6a7378)
    });
    const q = F.pt(1.9, 0, -.67);
    solidBox(q[0], q[2], 3.8, .16, atan2(F.v, F.u))
  }
  [[-706, 398], [-644, 414], [-671, 458], [-389, 121], [-416, 134], [-384, 265], [-914, 132]]
    .forEach(p => shelter(...p));

  // Plaza Juan de Lima: orange trees in rows, benches and green lanterns.
  {
    const c = cos(-.6), s = sin(-.6);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = -697 + i * 5.6 * c - j * 7 * s, z = 259.5 + i * 5.6 * s + j * 7 * c;
        if (insideRing(x, z, JUAN.flat()) && free(x, z, 1, 1.1)) tree(x, z, 'orange', i * 3 + j)
      }
    for (const [x, z] of [[-690, 263], [-685, 272], [-696, 269]]) if (free(x, z, 1.1, 1.2)) bench(x, z, -.6);
    for (const [x, z] of [[-699, 251], [-679.5, 262.5], [-688.5, 278], [-703.5, 263]]) {
      const [X, Z] = clear([x, z], .9);
      if (free(X, Z, .3, .5)) fernandino(X, Z)
    }
    for (const [x, z] of [[-772, 281], [-761, 283], [-748, 282], [-768, 258], [-744, 262]])
      if (free(x, z, 1.5, 1.2)) tree(x, z, hash(x, z) < .5 ? 'orange' : 'shade', x);
    bench(-758, 278, -.2)
  }

  // Plaza de la Palma: benches, litter bins and lanterns around the market.
  for (let k = 0; k < 8; k++) {
    const [dx, dz] = bearing(-4 + 45 * k);
    const x = MK.x + dx * 29.5, z = MK.z + dz * 29.5;
    // The rooftop bar stands where the fifth lamp would be.
    if (k !== 5 && free(x, z, .4, .8) && insideRing(x, z, PALMA.flat())) fernandino(x, z);
    const [ex, ez] = bearing(12 + 45 * k), bx = MK.x + ex * 28.6, bz = MK.z + ez * 28.6;
    if (free(bx, bz, 1.2, 1) && insideRing(bx, bz, PALMA.flat())) {
      if (k % 2) bench(bx, bz, atan2(ez, ex) + PI / 2);
      else litter(bx, bz)
    }
  }

  // Plaza de Moret and Atarazanas: washingtonias, weathering-steel lamps, benches.
  for (let i = 0; i < 9; i++) {
    const x = -470 + i * 12.5, z = 331 + (i % 2) * 25 + i * .6;
    if (insideRing(x, z, MORET.flat()) && free(x, z, 1.2, 1.3)) tree(x, z, 'fan', i);
    const lx = x + 6, lz = 343 + i * .9;
    if (insideRing(lx, lz, MORET.flat()) && free(lx, lz, .5, 1)) {
      if (i % 2) cortenLamp(lx, lz, i);
      else bench(lx, lz, .12)
    }
  }
  {
    // Low stone screen walls with a weathering-steel fin by the Atarazanas.
    const a = [-470, 352], b = [-449, 355.5], F = framer(b, a);
    const ok = [0, .25, .5, .75, 1].every(t => {
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      return roadGap(x, z) > 1.2 && !occupant(x, z)
    });
    if (ok) {
      site(-460, 354, () => {
        const [lo, hi] = floorOf([a, b]);
        skinFace(F, 0, F.d, lo - .4, hi + 1.15, 29, F.d / 2, 1, .18);
        tx(F.pt(F.d, lo - .4, -.18), F.pt(0, lo - .4, -.18), F.pt(0, hi + 1.15, -.18), F.pt(F.d, hi + 1.15, -.18), 29, F.d / 2, 1, .8);
        quad(F.pt(0, hi + 1.15, -.18), F.pt(0, hi + 1.15, .18), F.pt(F.d, hi + 1.15, .18), F.pt(F.d, hi + 1.15, -.18), 0x8d8f91, 1.05);
        tri(F.pt(F.d * .2, hi + 1.15, 0), F.pt(F.d * .85, hi + 1.15, 0), F.pt(F.d * .8, hi + 3.6, 0), 0x7b4528, 1)
      });
      localObstacle([...a, ...b])
    }
  }

  // Remains of the medieval wall by Plaza del Coral (OSM ways 769150435, 769150445).
  for (const line of [[[-471.9, 397.2], [-468.9, 398.4], [-464.3, 399], [-458, 406.4]],
      [[-468.9, 398.4], [-468.5, 401.9], [-458.4, 411.3], [-453.2, 421.2], [-448.3, 425.4]]]) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], F = framer(a, b), m = F.pt(F.d / 2, 0, 0);
      if (roadGap(m[0], m[2]) < .9 || roadGap(...a) < .6 || roadGap(...b) < .6 || occupant(m[0], m[2])) continue;
      site(m[0], m[2], () => {
        const g0 = G(...a), g1 = G(...b), h0 = 1.3 + hash(...a) * .9, h1 = 1.3 + hash(...b) * .9;
        const q = (s, y, t) => F.pt(s, y, t);
        for (const t of [-.42, .42])
          quad(q(0, g0 - .4, t), q(F.d, g1 - .4, t), q(F.d, g1 + h1, t), q(0, g0 + h0, t), 0xa99a7c, t > 0 ? .95 : .76);
        quad(q(0, g0 + h0, -.42), q(F.d, g1 + h1, -.42), q(F.d, g1 + h1, .42), q(0, g0 + h0, .42), 0xbfb193, 1.1)
      });
      localObstacle([...a, ...b])
    }
  }

  // Paco de Lucía, bronze by Nacho Falgueras (OSM node 4586108199).
  {
    const [x, z] = clear([-358, 157], 1.5);
    take(x, z, 1.5);
    add(x, z, detail => localFrame(x, z, 1.4, () => {
      const bronze = 0x5d4a2e, dark = 0x453620;
      box(0, 0, 0, 1.7, 1.35, 1.7, 0x9b9a96);
      box(0, 1.35, 0, 1.45, .14, 1.45, 0x7f7e7a);
      for (const s of [-.14, .14]) box(s, 1.49, 0, .19, .95, .23, dark);
      box(0, 2.42, 0, .5, .78, .3, bronze);
      blob(0, 3.43, .02, .15, .21, .17, bronze, 8);
      for (const s of [-.34, .34]) box(s, 2.55, .06, .15, .62, .18, dark);
      if (!detail) return;
      blob(.05, 2.55, .3, .34, .42, .11, 0x6e5836, 9);
      box(-.52, 2.82, .3, .78, .1, .06, dark)
    }));
    solidBox(x, z, 1.7, 1.7, 1.4)
  }

  // Street lighting along the mapped streets, and orange trees where the
  // pavement is wide enough for them.
  for (const s of segments) {
    if (s.d < 9) continue;
    const mx = (s.x + s.X) / 2, mz = (s.z + s.Z) / 2;
    if (!inZone(mx, mz)) continue;
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, half = roadWidth(s) / 2;
    const historic = mx < -520 && mz < 335;
    const step = historic ? 24 : 31;
    for (let t = 6, k = 0; t < s.d - 3; t += step, k++) {
      const side = (k + floor(abs(s.x))) % 2 ? 1 : -1;
      for (const w of [side, -side]) {
        const x = s.x + u * t - v * w * (half + .62), z = s.z + v * t + u * w * (half + .62);
        if (!free(x, z, .7, .3)) continue;
        if (historic || s.w < 8) fernandino(x, z);
        else mast(x, z, atan2(v * w, -u * w) + PI / 2);
        break
      }
    }
    if (s.w < 8 || s.d < 24) continue;
    for (let t = 15; t < s.d - 8; t += 13) {
      const w = hash(s.x + t, s.z) < .5 ? 1 : -1;
      const x = s.x + u * t - v * w * (half + 1.25), z = s.z + v * t + u * w * (half + 1.25);
      if (!free(x, z, 1.6, 1.05)) continue;
      const out = [x - v * w * 1.7, z + u * w * 1.7];
      if (occupant(out[0], out[1])) continue;
      tree(x, z, mx > -430 ? 'date' : 'orange', floor(t))
    }
  }

  // The big figs on the Glorieta de Renfe.
  for (const [x, z] of [[-770, 395], [-771.5, 424]]) {
    const [X, Z] = clear([x, z], 2.2);
    if (!occupant(X, Z)) tree(X, Z, 'ficus', 1)
  }

  return { own, signs: signNames, market: MK, marketRing, fabric, bays, skin, sheet, paint: paintSheet, texture, SINGULAR }
})();
paintSheetOnce: {
  caridad.paint(caridad.sheet.getContext('2d'));
  caridad.texture.needsUpdate = true
}

export { caridad };
