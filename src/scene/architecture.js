import { hub, register } from '../core/hub.js';
import { PI, floor } from '../core/network.js';
import { surfaces } from './photography.js';
import { T } from './world.js';
register({ get districtProbe() { return districtProbe }, get districtReflect() { return districtReflect }, get districtMaterials() { return districtMaterials }, set districtMaterials(v) { districtMaterials = v } });

// A second atlas for the waterfront buildings. 8 × 4 bays. The glass finish
// and the position of individual roller blinds are evaluated in facades.js.
const districtProbe = {value: null}, districtReflect = {value: false};

function districtMaterials() {
  const tile = 256, atlas = document.createElement('canvas');
  atlas.width = tile * 8;
  atlas.height = tile * 4;
  const g = atlas.getContext('2d', { willReadFrequently: true });
  // Do not change the seed used by the rest of the town.
  let s = 1936;
  const random = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
  const fill = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h)
  };
  const fade = (x, y, w, h, first, last, side = false) => {
    const grad = g.createLinearGradient(x, y, x + (side ? w : 0), y + (side ? 0 : h));
    grad.addColorStop(0, first);
    grad.addColorStop(1, last);
    fill(x, y, w, h, grad)
  };
  const title = (str, x, y, width, size, color, face = 'bold') => {
    g.fillStyle = color;
    g.font = face + ' ' + size + 'px Arial';
    g.textAlign = 'center';
    g.fillText(str, x, y, width)
  };
  const wall = (base, brick = false) => {
    fill(0, 0, 256, 256, base);
    g.save();
    g.globalAlpha = brick ? .34 : .44;
    g.globalCompositeOperation = brick ? 'source-over' : 'multiply';
    g.drawImage(surfaces.masonry[brick ? 1 : 0], 0, 0, 256, 256);
    g.restore()
  };
  const windowFrame = (x, y, w, h, n, frame = '#e9e9df', cross = .64) => {
    fill(x - 5, y - 5, w + 10, h + 13, '#392d25a8');
    fill(x - 3, y - 3, w + 6, h + 6, '#383432');
    for (let i = 0; i < n; i++) {
      const u = x + w * i / n, d = w / n;
      fade(u, y, d, h, '#192127', '#698392');
      if (random() < .51) {
        const extent = random() * d;
        for (let j = 0; j < extent; j += 3)
          fill(u + j, y, 3, h, 'rgba(204,199,179,' + (.18 + .33 * random()) + ')')
      }
      fill(u + 1, y + 2, 4, h, '#1a1b1a');
      fill(u - 1, y, 4, h, frame);
      fill(u + d - 1, y, 3, h, frame)
    }
    if (cross) {
      fill(x, y + h * cross + 1, w, 5, '#354040');
      fill(x, y + h * cross, w, 3, frame)
    }
    fill(x, y, w, 4, frame);
    fill(x, y + h - 4, w, 4, frame);
    fill(x - 7, y + h + 1, w + 14, 4, '#e4dfd4');
    fade(x, y, w, 21, '#30261fc5', '#28232200')
  };
  for (let id = 80; id < 112; id++) {
    g.save();
    g.translate((id % 8) * tile, floor((id - 80) / 8) * tile);
    g.beginPath();
    g.rect(0, 0, tile, tile);
    g.clip();
    if (id === 80 || id === 81) {
      const dark = id === 81;
      wall(dark ? '#a7a49f' : '#e5e6e3');
      // Polished grey aggregate on the street and paler stone on the tower.
      for (let j = 0; j < (dark ? 12200 : 3100); j++)
        fill(256 * random(), 256 * random(), 2.8 * random(), 1 + 1.6 * random(),
          random() < .5 ? '#1b1c2221' : '#f5f4ed36');
      for (let y = 0; y < 256; y += dark ? 128 : 64) {
        for (let x = 0; x < 256; x += dark ? 128 : 64) {
          const d = dark ? 128 : 64;
          fill(x, y, d, d, 'rgba(73,68,61,' + random() * .08 + ')');
          fill(x, y, d, 1.2, '#4e4e504f');
          fill(x, y, 1.2, d, '#464a5043');
          fill(x, y + 1, d, 1, '#ffffff36');
          fade(x + 2, y + 1, 5, d * .48, '#433f3215', '#433f3200')
        }
      }
    } else if (id === 82 || id === 83) {
      fade(0, 0, 256, 256, id === 82 ? '#102f49' : '#172526', id === 82 ? '#1a5067' : '#2c4951');
      for (let x = 0; x < 256; x += 128) {
        fill(x, 0, 5, 256, '#15212a');
        fill(x + 4, 0, 1, 256, '#4a666b');
        fill(x + 5, 8, 120, 241, x ? '#40647215' : '#0000000f')
      }
      for (let y = 0; y < 256; y += 128) {
        fill(0, y, 256, 6, '#15262e');
        fill(0, y + 6, 256, 1, '#567078');
        fade(0, y + 7, 256, 11, '#0f0d115c', '#00000000')
      }
    } else if (id >= 84 && id <= 87) {
      const red = id === 84 || id === 86;
      fade(0, 0, 256, 256, '#151c1f', '#3e5a62');
      // A window display has an interior light strip, glass, rail and a low sill.
      fill(5, 11, 246, 224, red ? '#174a58' : '#8ca5a7');
      if (id === 84) {
        fade(0, 16, 256, 159, '#0c2f3a97', '#2f7f9218');
        title('ropa', 72, 112, 90, 40, '#f0c25a');
        title('de mar', 128, 160, 220, 56, '#f7eed8');
        title('ALMAZARÁN', 190, 220, 100, 13, '#f0c25a')
      } else if (id === 86) {
        fade(3, 10, 248, 219, '#0c2f3a80', '#e0a93a49', true);
        title('taller de', 82, 92, 90, 20, '#f7eed8');
        title('velas', 128, 160, 200, 70, '#f0c25a');
        title('telas y lonas a medida', 128, 184, 180, 12, '#f7eed8')
      } else {
        for (let k = 0; k < 10; k++) {
          const x = 20 + k * 23, y = 37 + random() * 40;
          fill(x, y, 14, 129 - y, k % 3 ? '#32474b55' : '#eee5ce39')
        }
        fade(6, 11, 244, 208, '#6899a947', '#ffffff35');
        if (id === 85) {
          fill(88, 98, 80, 57, '#e0a93a');
          title('novedad', 128, 132, 70, 17, '#174a58')
        } else {
          title('ALMAZARÁN', 126, 149, 194, 28, '#f0c25a')
        }
        fill(6, 185, 244, 35, '#3452582f')
      }
      for (const x of [19, 83, 171, 235]) {
        fill(x - 6, 12, 12, 2, '#ffebc5');
        fade(x - 8, 12, 16, 25, '#fff2ba6c', '#fff4b500')
      }
      fill(0, 0, 256, 7, '#121e22');
      fill(0, 235, 256, 5, '#101f25');
      fill(0, 240, 256, 16, '#837e73');
      fill(126, 0, 2, 236, '#212321a1');
      fill(128, 0, 1, 236, '#e4f3ef88');
      fill(0, 46, 256, 2, '#e2e8de45');
      fade(0, 8, 256, 49, '#090e13a4', '#04080b00')
    } else if (id === 88) {
      fill(0, 0, 256, 256, '#192525');
      for (let j = 0; j < 256; j += 8) fade(0, j, 256, 5, '#556261', '#27302d');
      for (let j = 0; j < 256; j += 64) fill(j, 0, 4, 256, '#161b19')
    } else if (id === 89 || id === 90) {
      wall('#aaa69d');
      fill(22, 17, 214, 224, '#423f38');
      fill(25, 20, 208, 218, '#d4d1c6');
      fade(30, 25, 198, 208, id === 89 ? '#8e6760' : '#8ab3b3', id === 89 ? '#382124' : '#1a444c');
      for (let t = 0; t < 5; t++) {
        g.beginPath();
        g.ellipse(70 + 32 * t, 207 - 16 * t, 28, 93, -1.03 + t * .6, 0, 2 * PI);
        g.fillStyle = t % 2 ? '#f0d9b866' : '#76806885';
        g.fill()
      }
      title(id === 89 ? 'MODA' : 'HOGAR', 127, 79, 163, 37, '#f4f0e5');
      title('ALMAZARÁN', 127, 216, 113, 15, '#f0c25a')
    } else if (id === 91) {
      fade(0, 0, 256, 256, '#849c9d', '#b6c3bd');
      for (let x = 0; x < 256; x += 128) {
        fill(x, 0, 4, 256, '#4a5354');
        fill(x + 4, 0, 2, 256, '#b4c6c6')
      }
      fill(0, 0, 256, 10, '#573f37');
      fill(0, 9, 256, 3, '#d4cbc5');
      fill(0, 248, 256, 8, '#5e5147')
    } else if (id <= 99) {
      const brick = [92, 95, 96].includes(id);
      wall(brick ? '#b9674a' : id === 94 ? '#d9dce0' : '#eee1cd', brick);
      if (id === 92) windowFrame(50, 50, 156, 137, 3);
      if (id === 93 || id === 94) windowFrame(18, 53, 220, 136, 4);
      if (id === 95) windowFrame(88, 62, 80, 113, 2);
      if (id === 97) windowFrame(25, 28, 206, 214, 3);
      if (id === 98) windowFrame(64, 59, 128, 123, 2);
      if (id === 97) {
        fade(0, 0, 256, 236, '#180e09c0', '#0f181842');
        fade(0, 0, 53, 256, '#1e18188c', '#1e181800', true)
      }
      fade(0, 0, 256, 20, '#30251c2a', '#27252500')
    } else if (id === 100 || id === 101 || id === 102 || id === 103) {
      const office = id < 102;
      wall('#bab8ae');
      windowFrame(7, 11, 242, 232, office ? 5 : 3, office ? '#d5d5cd' : '#354343', office ? .68 : 0);
      if (id === 101) fill(7, 11, 242, 232, '#6695697f');
      if (id === 102) fill(8, 11, 240, 231, '#a0d4dcbd');
      if (id === 103) {
        fill(7, 11, 242, 232, '#161515ab');
        for (let y = 45; y < 247; y += 72) fill(5, y, 247, 3, '#676468')
      }
    } else if (id === 104) {
      fill(0, 0, 256, 256, '#164275');
      for (let x = 0; x < 256; x += 16) {
        for (let y = 0; y < 256; y += 32) {
          const t = random();
          fill(x, y, 16, 32, t < .17 ? '#c1d5df' : t < .46 ? '#244985' : t < .64 ? '#1a3562' : '#4372aa')
        }
        fill(x + 1, 0, 1, 256, '#e3e3db80');
        fill(x + 15, 0, 1, 256, '#0f223b85')
      }
    } else if (id >= 105 && id <= 108) {
      const clinic = id < 107;
      fade(0, 0, 256, 256, clinic ? '#466065' : '#f9f9ef', clinic ? '#a9bdbe' : '#cdd2d0');
      if (clinic) {
        for (let i = 0; i < 3; i++) {
          const x = i * 84;
          fill(x, 0, 3, 256, '#122832');
          fill(x + 3, 162, 81, 93, '#9cc3c9');
          fill(x + 4, 49, 79, 110, i === 1 ? '#889ca5' : '#e8ede8');
          for (let j = 0; j < 6; j++)
            fill(x + 7 + 11 * j, 112 - 7 * j, 17, 44 + 7 * j, j % 3 === 1 ? '#175a5680' : '#102e5399')
        }
        title('TRESMAREAS', 128, 199, 100, 19, '#ecf1e7')
      } else {
        fill(0, 180, 256, 76, '#b93435');
        title('Servicios', 124, 80, 160, 29, '#a1333c');
        title('profesionales', 124, 113, 180, 19, '#54565d');
        title('ALGECIRAS', 128, 216, 180, 24, '#ede9da')
      }
      fade(0, 0, 256, 29, '#15161a77', '#271d1900')
    } else {
      wall(id === 109 ? '#e5e3d9' : '#d6c6b7');
      if (id === 110) {
        for (let x = 0; x < 256; x += 52)
          windowFrame(x + 3, 44, 44, 132, 1, '#a1a198', 0)
      }
      if (id === 111) windowFrame(28, 41, 200, 129, 3, '#aeb0ac')
    }
    g.restore()
  }
  const texture = new T.CanvasTexture(atlas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 4;
  return texture
}

export { districtProbe, districtReflect, districtMaterials };
