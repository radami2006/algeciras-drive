import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, cos, floor, hypot, max, min, sin } from '../core/network.js';
import { gl, low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, pick, polygon, quad, rand, tri } from './world.js';
import { foliage, plantFaces } from './vegetation.js';
import { centreRoof, backWall, barrioAtlas, barrioGLSL, house, inCentre, nameSigns, panes, planOf } from './barrios.js';
import { districtMaterials, districtProbe, districtReflect } from './architecture.js';
register({ get makeFronts() { return makeFronts }, set makeFronts(v) { makeFronts = v }, get facadeMaterial() { return facadeMaterial }, get rails() { return rails }, get solidFaces() { return solidFaces }, get railFaces() { return railFaces }, get fronts() { return fronts }, set fronts(v) { fronts = v }, get frontUV() { return frontUV }, set frontUV(v) { frontUV = v }, get frontTint() { return frontTint }, set frontTint(v) { frontTint = v }, get frontQuad() { return frontQuad }, set frontQuad(v) { frontQuad = v }, get front() { return front }, set front(v) { front = v }, get swapFronts() { return swapFronts }, get flushFronts() { return flushFronts }, set flushFronts(v) { flushFronts = v }, get building() { return building }, set building(v) { building = v } });
// One locally drawn texture sheet for the entire municipality. Each 256 px
// panel spans one storey and one bay. No per-window meshes or network requests.
function makeFronts() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const paint = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h)
  };
  const line = (x, y, X, Y, color, width = 1) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke()
  };
  const names = ['CAFETERÍA', 'PANADERÍA', 'FARMACIA', 'BAZAR', 'HELADERÍA', 'ULTRAMARINOS', 'TABERNA',
    'LIBRERÍA'
  ];
  const accents = ['#852f25', '#b36928', '#166b54', '#35526f', '#2c8989', '#526636', '#803726', '#2f4565'];
  const stucco = ['#f6efe0', '#e2c482', '#eee2cc', '#dab197', '#f4f0e9', '#c69c80', '#e7d2ac', '#ddd8cf'];

  function glass(x, y, w, h) {
    const grad = c.createLinearGradient(x, y, x + w * .12, y + h);
    grad.addColorStop(0, '#101720');
    grad.addColorStop(.68, '#35434b');
    grad.addColorStop(1, '#1d262b');
    paint(x, y, w, h, grad);
    // Faint silhouettes behind the glass and a reveal along the lintel.
    for (let i = 0; i < 10; i++) {
      const t = rand() * .52;
      paint(x + i * w / 10, y + h * t, w * .1, h * (1 - t), '#a3b2ac16')
    }
    const lintel = c.createLinearGradient(x, y, x, y + 24);
    lintel.addColorStop(0, '#06070aba');
    lintel.addColorStop(1, '#06070a00');
    paint(x, y, w, 24, lintel)
  }

  function renderWall(i, old) {
    const brick = !old && (i === 3 || i === 5);
    c.save();
    c.globalCompositeOperation = brick ? 'source-over' : 'multiply';
    c.globalAlpha = brick ? .83 : .66;
    c.drawImage(surfaces.masonry[brick ? 1 : 0], 0, 0, 256, 256);
    c.restore();
    const dirt = c.createLinearGradient(0, 0, 0, 256);
    dirt.addColorStop(0, '#3c30275c');
    dirt.addColorStop(.15, '#483c310b');
    dirt.addColorStop(.75, '#3b362800');
    dirt.addColorStop(1, '#392e211c');
    paint(0, 0, 256, 256, dirt);
    if (brick || i === 1) {
      paint(0, 0, 256, 9, '#e8e1d3');
      paint(0, 9, 256, 3, '#3624194d')
    }
  }
  for (let id = 0; id < 64; id++) {
    let i = id % 8,
      row = floor(id / 8),
      wall = stucco[i];
    c.save();
    c.translate(i * 256, row * 256);
    c.beginPath();
    c.rect(0, 0, 256, 256);
    c.clip();
    paint(0, 0, 256, 256, wall);
    if (row < 3) renderWall(i, false);
    if (row === 4) {
      paint(0, 0, 256, 256, '#deddd6');
      for (let x = 0; x < 256; x += 16) paint(x, 0, 3, 256, '#bfc4c1');
      paint(0, 0, 256, 15, '#556673');
      paint(0, 205, 256, 51, '#84857e');
      if (i % 2) {
        glass(7, 42, 242, 48);
        for (let x = 6; x < 256; x += 48) paint(x, 42, 4, 48, '#d5d9d4')
      } else {
        paint(20, 54, 216, 202, '#586872');
        for (let y = 59; y < 256; y += 10) paint(22, y, 212, 3, '#79858b')
      }
    } else if (row === 3) {
      // A recessed shop window with a sign, frame, shelves and a fabric awning.
      paint(0, 0, 256, 256, '#c7bca9');
      paint(8, 10, 240, 246, '#292d2a');
      glass(16, 65, 224, 182);
      if (i === 0 || i === 4 || i === 6) {
        // Warm pendants, a counter and a menu board.
        for (let x of [37, 85, 133]) {
          line(x, 65, x, 109, '#16191b', 2);
          const glow = c.createRadialGradient(x, 112, 1, x, 112, 25);
          glow.addColorStop(0, '#fff6baa0');
          glow.addColorStop(1, '#ffb75400');
          paint(x - 25, 87, 50, 50, glow);
          paint(x - 9, 108, 18, 5, '#ffebae')
        }
        paint(21, 167, 136, 65, '#5d4031');
        paint(20, 163, 138, 6, '#a7815d');
        paint(40, 129, 42, 44, '#212824');
        for (let t = 0; t < 6; t++) paint(45, 134 + t * 6, 15 + rand() * 16, 2, '#ced4b8')
      } else {
        for (let y = 122; y < 230; y += 24) {
          for (let x = 24; x < 154; x += 8) {
            const h = 7 + rand() * 14;
            paint(x, y - h, 6, h, i === 2 ? pick(['#c8d8d0', '#9cbeb1', '#6da398']) :
              pick(['#d0a76e', '#627b6b', '#925745', '#c4a99e']))
          }
          paint(20, y, 141, 3, '#222022')
        }
      }
      const glare = c.createLinearGradient(0, 81, 37, 223);
      glare.addColorStop(0, '#a8c1d246');
      glare.addColorStop(.52, '#d7e3ea24');
      glare.addColorStop(.55, '#828f9210');
      glare.addColorStop(1, '#b1aa9924');
      paint(16, 65, 224, 182, glare);
      for (let x of [16, 91, 157, 236]) paint(x, 67, 4, 172, '#bcbdb4');
      paint(160, 63, 7, 188, '#efdcca');
      paint(172, 144, 3, 39, '#d6cbb2');
      paint(12, 13, 232, 44, accents[i]);
      c.font = 'bold 23px Arial';
      c.fillStyle = '#fff9df';
      c.textAlign = 'center';
      c.fillText(names[i], 128, 43, 212);
      paint(10, 55, 236, 36, '#10151d60');
      if (i % 2 === 0)
        for (let x = 10; x < 245; x += 15) paint(x, 58, 15, 16, x % 30 === 10 ? accents[i] : '#eee1ce');
      paint(12, 231, 148, 25, '#494c4a')
    } else if (row === 2) {
      paint(0, 191, 256, 65, '#ad9c84');
      paint(0, 188, 256, 4, '#eee8df');
      for (let y = 197; y < 256; y += 20) line(0, y, 256, y, '#8e8477');
      if (i % 3 === 0) {
        paint(33, 50, 190, 206, '#726659');
        paint(40, 56, 176, 200, '#e3dbcb');
        for (let y = 60; y < 256; y += 9) paint(40, y, 176, 2, '#acaa9d')
      } else {
        paint(60, 40, 136, 216, '#fef5df');
        paint(68, 47, 120, 209, '#49362a');
        for (let x of [76, 132])
          for (let y of [59, 147]) {
            paint(x, y, 48, 80, '#76513a');
            paint(x + 4, y + 4, 40, 72, '#573b2b')
          }
        paint(121, 147, 4, 18, '#d9b469');
        paint(204, 107, 13, 23, '#434744');
        paint(196, 67, 30, 20, '#34548a');
        c.font = 'bold 16px Arial';
        c.textAlign = 'center';
        c.fillStyle = 'white';
        c.fillText(3 + i * 2, 211, 83)
      }
    } else if (id === 55) {
      // Season poster of the invented department store.
      paint(0, 0, 256, 256, '#174a58');
      for (let k = 0; k < 5; k++) paint(18 + k * 46, 34, 34, 7, '#f0c25a');
      c.fillStyle = '#f7eed8';
      c.font = 'bold 60px Georgia';
      c.fillText('ropa', 18, 120, 220);
      c.fillStyle = '#f0c25a';
      c.fillText('de mar', 18, 178, 220);
      c.font = 'bold 20px Georgia';
      c.fillText('ALMAZARÁN', 18, 230, 200)
    } else if (id === 57) {
      paint(0, 0, 256, 256, '#e4e3de');
      c.scale(1, 4.4);
      c.fillStyle = '#a94c36';
      c.font = 'bold 11px Verdana';
      c.fillText('GALERÍA COMERCIAL', 9, 15);
      c.font = 'bold 27px Verdana';
      c.fillStyle = '#174a58';
      c.fillText('LAS SALINAS', 9, 44, 236)
    } else if (row === 6) {
      paint(0, 0, 256, 256, '#e5e4dc');
      for (let y = 0; y < 256; y += 42) line(0, y, 256, y, '#aaa99f', 2);
      for (let x = 0; x < 256; x += 85) line(x, 0, x, 256, '#afafa9', 2);
      if (i < 6) {
        glass(0, 22, 256, 184);
        for (let x = 0; x < 256; x += 64) paint(x, 22, 5, 184, '#b7c1bd');
        paint(0, 135, 256, 4, '#bcc6be')
      }
    } else if (id === 61) {
      const pane = c.createLinearGradient(0, 0, 0, 256);
      pane.addColorStop(0, '#83bdd2');
      pane.addColorStop(1, '#376781');
      paint(0, 0, 256, 256, pane);
      for (let x = 0; x < 256; x += 64) paint(x, 0, 3, 256, '#99aeb0');
      for (let y = 0; y < 256; y += 128) paint(0, y, 256, 3, '#91a7ab')
    } else if (id >= 57) {
      paint(0, 0, 256, 256, '#e1e2dd');
      const names = ['BAHÍA DE ALGECIRAS', 'Estación Marítima', 'Terminal de Pasajeros', 'KURSAAL', '',
        'TEATRO', 'FLORIDA'
      ];
      c.scale(1, 5);
      c.fillStyle = '#254b70';
      c.font = 'bold 31px Arial';
      c.textAlign = 'center';
      c.fillText(names[id - 57], 128, 37, 240)
    } else if (row === 7) {
      paint(0, 0, 256, 256, '#d9d5bd');
      paint(0, 10, 256, 6, '#a3987d');
      for (let x = 0; x < 256; x += 64)
        for (let y = 0; y < 256; y += 64) {
          c.save();
          c.translate(x + 32, y + 32);
          c.rotate(PI / 4);
          paint(-21, -21, 42, 42, '#294f81');
          paint(-15, -15, 30, 30, '#d29d40');
          paint(-9, -9, 18, 18, '#f2e9cc');
          paint(-4, -4, 8, 8, '#2e694d');
          c.restore()
        }
    } else {
      const balcony = row === 1,
        old = row === 5;
      if (old) {
        paint(0, 0, 256, 256, '#fffaeb');
        renderWall(i, true);
        paint(0, 0, 256, 12, '#ba9b69');
        paint(0, 13, 256, 7, '#e2cb9e')
      }
      if (balcony) {
        paint(0, 0, 256, 256, '#3c322335');
        paint(0, 0, 256, 26, '#34281f36')
      }
      let x = old ? 69 : balcony ? 35 : 60,
        y = old ? 36 : 43,
        w = 256 - 2 * x,
        h = old || balcony ? 183 : 133;
      // Deep reveals, aluminium tracks and sill shadows.
      paint(x - 8, y - 7, w + 16, h + 15, old ? '#cdad75' : '#dbd6ca');
      paint(x - 5, y - 4, w + 10, h + 9, '#675e54');
      paint(x - 2, y - 2, w + 6, h + 5, '#d4d4c9');
      glass(x, y, w, h);
      paint(x + w / 2 - 3, y, 7, h, '#252b2a');
      paint(x + w / 2 - 2, y, 4, h, '#d6d4cc');
      paint(x, y + h - 4, w, 4, '#a7a89d');
      if (old)
        for (let j of [x - 30, x + w + 4]) {
          paint(j, y, 26, h, '#386050');
          for (let t = y + 5; t < y + h; t += 6) paint(j, t, 26, 2, '#22453e')
        }
      paint(x - 15, y + h + 10, w + 30, 7, '#83725f55');
      paint(x - 15, y + h + 4, w + 30, 6, '#fff7e2');
      if (old) {
        for (let j = 44; j < 212; j += 9) paint(j, 157, 2, 68, '#252625');
        for (let t of [157, 164, 217]) paint(44, t, 168, 4, '#2d3636')
      }
    }
    for (let j = 0; j < 900; j++) paint(rand() * 256, rand() * 256, rand() * 3, 1, '#4e473511');
    paint(0, 0, 256, 5, '#231b1420');
    c.restore()
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 2;
  const mat = new T.MeshBasicMaterial({
    map: tex,
    side: T.DoubleSide,
    vertexColors: true
  });
  const district = districtMaterials(), barrio = barrioAtlas();
  mat.onBeforeCompile = shader => {
    shader.uniforms.streetSky = {
      value: surfaces.skyMap
    };
    shader.uniforms.districtAtlas = {value: district};
    shader.uniforms.barrioSheet = {value: barrio};
    shader.uniforms.panes = {value: panes};
    shader.uniforms.districtView = districtProbe;
    shader.uniforms.localGlass = districtReflect;
    shader.fragmentShader = `
      uniform sampler2D streetSky,districtAtlas,barrioSheet;
      uniform vec4 panes[${panes.length}];
      uniform samplerCube districtView;
      uniform bool localGlass;
      vec3 reflectedStreet(vec3 dir) {
        vec3 env=vec3(.085,.116,.14);
        if(localGlass){
          env=textureCube(districtView,dir).rgb;
        }else{
          vec2 uv=vec2(atan(dir.z,dir.x)*.15915494+.5,acos(clamp(dir.y,0.,1.))*.63661977);
          vec3 sky=texture2D(streetSky,uv).rgb;
          env=mix(env,sky*sky,smoothstep(-.19,.25,dir.y));
        }
        return env;
      }
    ` + shader.fragmentShader.replace(
      '#include <map_fragment>', `
      vec3 barrioGlow=vec3(0.);
      float cell=floor(vMapUv.x/128.);
      float bay=floor(mod(vMapUv.x,128.));
      if(cell>=24. && cell<32.){
        if(mod(bay,3.)==1.)cell=16.+mod(cell+1.,8.);
        else cell=24.+mod(cell+bay*3.,8.);
      }else if(cell>=16. && cell<24.){
        cell=16.+mod(cell+bay,8.);
      }
      vec2 uv=vec2(mod(cell,8.),floor(cell/8.));
      vec2 p=fract(vMapUv);
      vec2 at=(uv+.008+.984*p)*.125;
      vec2 dx=dFdx(vMapUv), dy=dFdy(vMapUv);
      vec3 base=textureGrad(map,at,dx*.123,dy*.123).rgb;
      vec3 normal=normalize(cross(dFdx(vFine),dFdy(vFine)));
      vec3 viewDir=normalize(vStreetPos-cameraPosition);
      float blur=max(length(dx),length(dy));
${barrioGLSL}if(cell>=80.){
        vec2 scale=vec2(.125,.25);
        vec2 slot=vec2(mod(cell-80.,8.),floor((cell-80.)/8.));
        base=textureGrad(districtAtlas,(slot+.006+.988*p)*scale,dx*scale*.988,dy*scale*.988).rgb;
        vec3 R=reflect(viewDir,normal);
        float fresnel=pow(1.-clamp(abs(dot(viewDir,normal)),0.,1.),3.);
        if(cell==82. || cell==83.){
          vec2 pane=fract(p*2.);
          if(pane.x>.04 && pane.y>.04){
            float tint=fract(dot(floor(vMapUv*2.),vec2(.732,.219)));
            R.y+=(tint-.5)*.032;
            vec3 env=reflectedStreet(R);
            base=mix(base,env*vec3(.112,.341,.606),.21+.13*tint+.22*fresnel);
            base*=.77+.34*tint;
          }else{
            base=vec3(.012,.026,.043);
          }
        }else if((cell>=84. && cell<=87.) || cell==91. || (cell>=100. && cell<=103.) ||
                 (cell>=105. && cell<=108.)){
          float degree=cell==84. || cell==86. ? .11 : .24;
          base=mix(base,reflectedStreet(R)*vec3(.82,.94,1.),degree+.31*fresnel);
        }else if((cell>=92. && cell<=95.) || cell==98.){
          vec4 region=cell==92.?vec4(50.,50.,156.,137.):cell==95.?vec4(88.,62.,80.,113.):
                      cell==98.?vec4(64.,59.,128.,123.):vec4(18.,53.,220.,136.);
          vec2 q=(p*256.-region.xy)/region.zw;
          if(min(q.x,q.y)>0. && max(q.x,q.y)<1.){
            vec3 key=fract(vec3(bay,floor(vMapUv.y),cell)*vec3(.153,.111,.197));
            key+=dot(key,key.yxz+25.53);
            float val=fract((key.x+key.y)*key.z);
            float curtain=val<.33?-.1:val>.71?1.01:.06+.9*fract(val*17.);
            if(q.y<curtain){
              float slat=fract(q.y*region.w*.25);
              float shade=mix(smoothstep(0.,.34,slat),.82,smoothstep(.002,.014,blur));
              base=mix(vec3(.34,.32,.29),vec3(.89,.88,.84),shade)*(.82+.18*val);
              if(curtain-q.y<.021)base*=.49;
            }else if(max(base.r,base.g)<.35) base=mix(base,reflectedStreet(R),.13+.2*fresnel);
          }
        }
      }else if(cell>=65.){
        vec3 fabric=cell==65.?vec3(.127,.249,.179):vec3(.45,.24,.093);
        base=mix(fabric,vec3(.86,.8,.67),step(.5,fract(p.x*13.)));
      }else if(cell==61. && fract(p.x*4.)>.045 && fract(p.y*2.)>.025){
        vec3 R=reflect(viewDir,normal);
        vec2 uvSky=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
        vec3 sky=texture2D(streetSky,uvSky).rgb;
        base=mix(base,sky*sky*vec3(.59,.87,1.),.29+.14*sin(floor(vMapUv.x*4.)*31.));
      }else if(cell>=48. && cell<54. && p.y>.09 && p.y<.8 &&
               abs(p.y-.533)>.012 && fract(p.x*4.)>.08){
        float pane=fract(dot(floor(vMapUv*vec2(4.,1.)),vec2(.38197,.458)));
        vec3 R=reflect(viewDir,normal);
        vec2 uvSky=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
        vec3 sky=texture2D(streetSky,uvSky).rgb;
        base=mix(base,sky*sky,(.14+.15*pane)*smoothstep(-.2,.35,R.y));
        if(pane>.81 && p.y<.42)base=mix(base,vec3(.46,.45,.4),.55);
      }else if(cell<16. || (cell>=40. && cell<48.)){
        bool old=cell>=40.;
        bool balcony=!old && cell>=8.;
        vec2 size=vec2(old?118.:(balcony?186.:136.),old||balcony?183.:133.);
        vec2 q=(p*256.-vec2((256.-size.x)*.5,old?36.:43.))/size;
        // Address each flat independently while keeping its wall colour constant.
        vec3 hash=fract(vec3(bay,floor(vMapUv.y),cell)*vec3(.1031,.103,.0973));
        hash+=dot(hash,hash.yzx+33.33);
        vec3 unit=fract((hash.xxy+hash.yzz)*hash.zyx);
        if(min(q.x,q.y)>0. && max(q.x,q.y)<1.){
          float blind=old?0.:floor(unit.x*unit.x*35.)/34.;
          if(q.y<blind){
            float slat=fract(q.y*size.y/4.);
            float seams=mix(smoothstep(.03,.32,slat),.82,smoothstep(.003,.018,blur));
            base=mix(vec3(.33,.31,.28),vec3(.84,.84,.79),seams)*(.85+.15*unit.z);
            if(blind-q.y<.026)base*=.49;
          }else if(abs(q.x-.5)*size.x>3.5 && q.y*size.y<size.y-4.){
            vec3 R=reflect(viewDir,normal);
            vec2 uvSky=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
            vec3 sky=texture2D(streetSky,uvSky).rgb;
            float edge=min(q.x,1.-q.x);
            float folds=.65+.23*sin(q.x*98.)+.1*cos(q.x*52.);
            if(edge<unit.y*.41 && !eco)base=mix(base,vec3(.61,.55,.44)*folds,.68);
            float fresnel=pow(1.-abs(dot(normal,viewDir)),3.);
            base=mix(base,sky*sky,(.08+.31*unit.z+.38*fresnel)*smoothstep(-.16,.33,R.y));
            base*=.5+.5*smoothstep(0.,.09,min(edge,q.y-blind));
          }
        }
      }
      diffuseColor.rgb*=base;
    `).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n      gl_FragColor.rgb+=barrioGlow;')
  };
  return mat
}
const facadeMaterial = makeFronts();
// Railings. The share of each pixel that the bars cover is worked out exactly
// and turned into MSAA samples, so a distant balcony shows a light veil and
// not a thick black line. Without MSAA the bars are cut out with discard.
// The scene is drawn into the multisampled target of post.js.
const msaa = !!gl && new URLSearchParams(location.search).get('efectos') !== '0';
const rails = new T.MeshBasicMaterial({ color: 0x323937, side: T.DoubleSide, alphaToCoverage: msaa });
rails.onBeforeCompile = shader => {
  shader.vertexShader = 'varying vec2 railUV;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n railUV=uv;');
  shader.fragmentShader = `varying vec2 railUV;
    float bars(float x,float w,float a){
      vec2 e=vec2(x+.5*w,x-.5*w);
      e=floor(e)*a+min(fract(e),vec2(a));
      return (e.x-e.y)/w;
    }
    float strip(float y,float a,float b,float w){return clamp((min(y+.5*w,b)-max(y-.5*w,a))/w,0.,1.);}
  ` + shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      vec2 p=fract(railUV),fine=max(fwidth(railUV),vec2(1e-4));
      float open=1.-bars(railUV.x*17.+.073,fine.x*17.,.146);
      open*=1.-strip(p.y,.93,1.,fine.y);
      open*=1.-strip(p.y,0.,.05,fine.y);
      open*=1.-strip(p.y,.155,.185,fine.y);
      float veil=1.-open;
      ${msaa ? 'if(veil<.06)discard;' : 'if(veil<min(.5,.34+.3*fine.x*17.))discard;'}
    `).replace('#include <dithering_fragment>', `#include <dithering_fragment>
      ${msaa ? 'gl_FragColor.a=veil;' : ''}`)
};
const solidFaces = [], railFaces = [];
surfaces.masonry.length = 0;
let fronts = [],
  frontUV = [],
  frontTint = [];

function frontQuad(a, b, c, d, indices, l, r, bottom, top, shade, light) {
  const i = fronts.length / 3;
  indices.push(i,i+1,i+2, i,i+2,i+3);
  fronts.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2], d[0],d[1],d[2]);
  frontUV.push(l,bottom, r,bottom, r,top, l,top);
  frontTint.push(shade,shade,shade, shade,shade,shade, light,light,light, light,light,light)
}

function front(a, b, c, d, cell, cols, rows, light, reverse = false) {
  const variant = cell >= 92 && cell <= 98 ? floor(abs(13*a[0]+23*a[1]+19*a[2]))%53 : 0;
  const u = cell * 128 + variant,
    l = reverse ? u + cols : u,
    r = reverse ? u : u + cols;
  frontQuad(a,b,c,d,cell === 64 ? railFaces : solidFaces,l,r,rows,0,light*.74,light)
}

function flushFronts(parent) {
  if (!fronts.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(fronts, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(frontTint, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(frontUV, 2));
  const IndexArray = fronts.length / 3 >= 65535 ? Uint32Array : Uint16Array;
  const indices = new IndexArray(solidFaces.length + railFaces.length + plantFaces.length);
  const materials = [];
  let start = 0;
  for (const [list, mat] of [[solidFaces,facadeMaterial],[railFaces,rails],[plantFaces,foliage]]) {
    if (!list.length) continue;
    indices.set(list, start);
    g.addGroup(start, list.length, materials.length);
    start += list.length;
    materials.push(mat)
  }
  g.setIndex(new T.BufferAttribute(indices,1));
  parent.add(new T.Mesh(g, materials.length === 1 ? materials[0] : materials));
  solidFaces.length = railFaces.length = plantFaces.length = 0;
  fronts = [];
  frontUV = [];
  frontTint = []
}

// A cell under construction puts its half-made walls aside between frames.
function swapFronts(next = [[], [], []]) {
  const held = [fronts, frontUV, frontTint];
  [fronts, frontUV, frontTint] = next;
  return held
}

function building(h, p, detail, style) {
  nameSigns();
  if (p === hub.truchaFootprint) return;
  if (p[0] === 1247.8 && p[1] === 5870.4) return; // Punta Carnero
  if (hub.rinconcilloBuilding(p)) return;
  if (p[0] === -800.9 && p[1] === 298.9) return; // Teatro Florida
  if (p[0] === -388.3 && p[1] === 382.9) return;
  // The mall model includes the side galleries and the entrance pavilion.
  if ((p[0]===-721 && p[1]===-1029.6) || (p[0]===-723.7 && p[1]===-965.4) ||
      (p[0]===-690.2 && p[1]===-985.1)) return;
  if (p[0]===-423.9 && p[1]===-781.6) return;
  const terminal = p[0] === 2.8 && p[1] === -69.1;
  if (terminal) h = 12.8;
  const industrial = style === 3,
    retail = style === 2,
    old = style === 1;
  const floors = max(1, Math.round((h - .6) / 3.05));
  const bay = industrial ? 5 : old ? 3.1 : 3.45;
  // Detailed volumes for the towers and the blue corner share these footprints.
  if ((p[0] === -579.4 && p[1] === -664.6) || (p[0] === -568.2 && p[1] === -627) ||
      (p[0] === -534 && p[1] === -498.4) || (p[0] === -530.1 && p[1] === -501.5) ||
      (p[0] === -531.7 && p[1] === -487.8)) return;
  const avenueBlock = p[0]<-520 && p[0]>-557 && p[1]<-235 && p[1]>-465 && h>25;
  if (!terminal && !avenueBlock && (!inCentre(p[0], p[1]) || planOf(h, p, style).look)) return house(h, p, detail, style);
  const plan = planOf(h, p, style);
  const color = avenueBlock ? (p[1]<-385?3:p[1]<-351?4:p[1]<-302?5:1) : floor(rand()*8);
  const lightWall = pick([0xd5c6b3, 0xe7d8c3, 0xe1cfb9, 0xcdbca9]);
  plan.tint = lightWall;
  const roof = industrial ? 0xb5b7b1 : pick([0xcba58e, 0xbd9883, 0xe0d4c6, 0xd6b89e]);
  const level = elevation(p[0], p[1]);
  centreRoof(p, h, plan.box, roof, industrial);
  let sign = 0;
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length;
    sign += p[i] * p[j + 1] - p[j] * p[i + 1]
  }
  const n = Math.sign(sign);
  for (let i = 0; i < p.length; i += 2) {
    let j = (i + 2) % p.length,
      x = p[i],
      z = p[i + 1],
      X = p[j],
      Z = p[j + 1],
      d = hypot(X - x, Z - z);
    if (!d) continue;
    const u = (X - x) / d,
      v = (Z - z) / d,
      light = .8 + .24 * (v - u * .65) * n;
    const pt = (t, y, r = 0) => [x + u * t + v * n * r, y, z + v * t - u * n * r];
    const band = (y, H, k, r = 0) => quad(pt(0, y, r), pt(d, y, r), pt(d, y + H, r), pt(0, y + H, r), k,
      light);
    // Walls against a neighbour, or away from every street, have their own finish.
    const edge = plan.edges[i / 2];
    if (!terminal && !avenueBlock && !industrial && d >= 2.1 && edge.kind !== 'front') {
      const foot = min(elevation(x, z), elevation(X, Z)) - level - .6;
      const y0 = edge.kind === 'hidden' ? h - .15 : edge.from > -1e9 ? max(foot, edge.from - .4) : foot;
      if (y0 > foot) quad(pt(0, foot), pt(d, foot), pt(d, y0), pt(0, y0), 0xcfc6b4, light);
      backWall(edge, plan, pt, y0, h, detail, light);
      band(h - .18, .23, 0xeee4d3, .02);
      continue
    }
    const cols = max(1, Math.round(d / bay));
    const balcony = !industrial && (!retail || avenueBlock) && floors > 2 && (i % 4 === 0 || floors > 5);
    const commercial = retail || (!industrial && floors >= 4 && d > 5 && abs(x + 700) < 1050 && abs(z) <
      1700);
    if (d < 2.1) {
      band(0, .27, 0x776b5e);
      band(.27, h - .27, lightWall);
      continue
    }
    const bottom = industrial ? h - .15 : min(h - .18, 3.55);
    const groundID = terminal ? 48 : (industrial ? 32 : commercial ? 24 : 16) + (color + i) % 8;
    // Step storefronts along the pavement without bending the upper floors.
    const bays = detail && !terminal && !industrial ? cols : 1;
    const center = elevation((x + X) * .5, (z + Z) * .5) - level;
    const mezzanine = !industrial && bottom - center > 4.65;
    const ceiling = mezzanine ? center + 3.32 : bottom;
    const extraRows = max(1, Math.round((bottom - ceiling) / 3));
    for (let k = 0; k < bays; k++) {
      const a = d * k / bays,
        b = d * (k + 1) / bays;
      const street = t => elevation(x + u * t, z + v * t) - level;
      const sill = min(bottom - 1.6, .11 + (street(a) + street(b)) * .5);
      const lintel = min(bottom, max(sill + 2.35, ceiling));
      const variant = (color + i + 3 * k) % 8;
      const shop = bays > 1 && commercial && (k + color) % 5 !== 1 && (k + color) % 5 !== 3;
      const id = bays === 1 ? groundID : shop ? 24 + variant : 16 + variant;
      quad(pt(a, min(street(a), sill) - .6), pt(b, min(street(b), sill) - .6), pt(b, sill), pt(a, sill),
        0x837b70);
      front(pt(a, sill), pt(b, sill), pt(b, lintel), pt(a, lintel), id, cols / bays, 1, light, n > 0);
      if (lintel < bottom) {
        const rows = extraRows;
        front(pt(a, lintel), pt(b, lintel), pt(b, bottom), pt(a, bottom), avenueBlock ? color : 48, cols / bays, rows, light, n >
          0)
      }
      if (detail && !low && !industrial && !terminal) {
        const trim = commercial ? 0xbfb8ab : 0xe7dcca;
        quad(pt(a, sill, .065), pt(a + .09, sill, .065), pt(a + .09, lintel, .065), pt(a, lintel, .065),
          trim);
        quad(pt(a, lintel - .08, .09), pt(b, lintel - .08, .09), pt(b, lintel, .09), pt(a, lintel, .09),
          trim)
      }
      if (!detail || id < 24 || id >= 32 || id % 3 === 0) continue;
      const awning = [0x852f25, 0xaa6829, 0x166b54, 0x35526f, 0x2c7979, 0x526636, 0x803726, 0x2f4565][id -
        24
      ];
      const Y = lintel - (lintel - sill) * .22;
      quad(pt(a, Y), pt(b, Y), pt(b, Y - .27, .82), pt(a, Y - .27, .82), awning);
      quad(pt(a, Y - .27, .82), pt(b, Y - .27, .82), pt(b, Y - .39, .82), pt(a, Y - .39, .82), awning)
    }
    if (floors > 1 && !industrial) {
      const cell = terminal ? 49 : retail && !avenueBlock ? 48 + color % 6 : old ? 40 + color : (balcony ? 8 : 0) + color;
      front(pt(0, bottom), pt(d, bottom), pt(d, h - .15), pt(0, h - .15), cell, cols, floors - 1, light, n >
        0)
    }
    band(h - .18, .23, industrial ? 0x576574 : 0xeee4d3, .02);
    if (!detail) continue;
    if (!low && !terminal && !industrial) {
      // Projecting coping and shadow line beneath the roof.
      band(h - .24, .26, 0xeee8da, .17);
      quad(pt(0, h - .24), pt(d, h - .24), pt(d, h - .24, .17), pt(0, h - .24, .17), 0xbdb2a0)
    }
    if (balcony && !old && d > 3.2) {
      const step = (h - .15 - bottom) / (floors - 1);
      const width = d / cols;
      const trim = [0xeee8dc, 0x806454, 0xe4ddc9, 0xf6f1e4, 0xdedacc, 0xdfd5c6, 0xc0ad90, 0xe5e4d9][color];
      const depth = min(1.07, width * .29);
      for (let j = 1; j < floors; j++) {
        const y = bottom + (j - 1) * step + step * .087;
        const top = y + .17;
        band(y, .17, trim, depth);
        for (const Y of [y, top])
          quad(pt(0, Y), pt(d, Y), pt(d, Y, depth), pt(0, Y, depth), 0xd8cebc);
        front(pt(0, top, depth), pt(d, top, depth), pt(d, top + .93, depth), pt(0, top + .93, depth),
          64, cols, 1, light);
        if (!low)
          for (const t of [0, d]) {
            quad(pt(t, y), pt(t, y, depth), pt(t, top, depth), pt(t, top), trim);
            front(pt(t, top), pt(t, top, depth), pt(t, top + .93, depth), pt(t, top + .93), 64, 1, 1, light)
          }
        if (low) continue;
        for (let k = 0; k < cols; k++) {
          const id = floor(abs(sin(x * 9 + z * 5 + k * 31 + j * 71)) * 997);
          const a = k * width + .13,
            b = (k + 1) * width - .13;
          if (id % 7 === 0) {
            const Y = y + step - .46,
              cloth = 65 + color % 2;
            front(pt(a, Y - .52, depth + .13), pt(b, Y - .52, depth + .13), pt(b, Y), pt(a, Y), cloth, 1, 1,
              light);
            front(pt(a, Y - .69, depth + .13), pt(b, Y - .69, depth + .13), pt(b, Y - .52, depth + .13),
              pt(a, Y - .52, depth + .13), cloth, 1, 1, light)
          } else if (id % 5 === 0) {
            const mid = a + width * .28;
            const Y = top + .68;
            quad(pt(mid - .37, Y, depth + .05), pt(mid + .37, Y, depth + .05), pt(mid + .41, Y + .22,
                depth + .05),
              pt(mid - .41, Y + .22, depth + .05), 0x9f4f32);
            for (let t = -3; t <= 3; t++) {
              const X = mid + t * .112;
              tri(pt(X - .14, Y + .21, depth), pt(X + .16, Y + .21, depth), pt(X, Y + .38 + .09 * cos(t *
                  5 + id), depth + .14),
                t % 2 ? 0x405829 : 0x6a8038)
            }
          }
        }
      }
    }
  }
}

export { makeFronts, facadeMaterial, rails, solidFaces, railFaces, fronts, frontUV, frontTint, frontQuad, front, flushFronts, swapFronts, building };
