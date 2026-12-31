import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, buildings, cos, floor, hypot, key, max, min, nearest, segments, sin } from '../core/network.js';
import { insideRing, insideTown, localObstacle, obstacleCell, solidBox, solidCircle, solids } from '../core/roam.js';
import { lite, low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, box, cylinder, pavement, quad, rand, scene, tri, tier } from './world.js';
import { hillMaterial, horizon } from './panorama.js';
import { landAt, matchHills } from './landcover.js';
register({ get scannedLeaves() { return scannedLeaves }, set scannedLeaves(v) { scannedLeaves = v }, get branchTile() { return branchTile }, set branchTile(v) { branchTile = v }, get fanLeaf() { return fanLeaf }, set fanLeaf(v) { fanLeaf = v }, get plantAtlas() { return plantAtlas }, set plantAtlas(v) { plantAtlas = v }, get plantFaces() { return plantFaces }, get foliage() { return foliage }, get leafQuad() { return leafQuad }, set leafQuad(v) { leafQuad = v }, get freshTrees() { return freshTrees }, get paintTreeWells() { return paintTreeWells }, set paintTreeWells(v) { paintTreeWells = v }, get stem() { return stem }, set stem(v) { stem = v }, get spray() { return spray }, set spray(v) { spray = v }, get tuft() { return tuft }, set tuft(v) { tuft = v }, get shrub() { return shrub }, set shrub(v) { shrub = v }, get grove() { return grove }, set grove(v) { grove = v }, get fanPalm() { return fanPalm }, set fanPalm(v) { fanPalm = v }, get palm() { return palm }, set palm(v) { palm = v }, get oleander() { return oleander }, set oleander(v) { oleander = v }, get plantSteps() { return plantSteps }, get plantLand() { return plantLand }, set plantLand(v) { plantLand = v } });

// Derive small branch clusters from CC0 leaf colour and opacity sheets.
// Keeping the cutouts in the common atlas avoids separate meshes per leaf.
function scannedLeaves() {
  const sources=[];
  for(let i=0;i<4;i+=2) {
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=1024;
    const c=sheet.getContext('2d',{willReadFrequently:true});
    c.drawImage(surfaces.leaves[i],0,0,1024,1024);
    const photo=c.getImageData(0,0,1024,1024);
    c.drawImage(surfaces.leaves[i+1],0,0,1024,1024);
    const mask=c.getImageData(0,0,1024,1024).data;
    const p=photo.data;
    for(let k=0;k<p.length;k+=4){
      const alpha=mask[k];
      p[k+3]=alpha<35?0:alpha;
      if(alpha<35)continue;
      p[k]=p[k]*(i?1.13:.94)+4;
      p[k+1]=p[k+1]*(i?1.26:1.24)+10;
      p[k+2]=p[k+2]*(i?1.23:1.34)+11
    }
    c.putImageData(photo,0,0);
    sources.push(sheet)
  }
  surfaces.leaves.length=0;
  return sources
}

function branchTile(c,random,id,leaves) {
  const feathery=id===9, silver=id===1, narrow=id===2, citrus=id===7;
  const leafRects=[[7,12,143,401],[146,16,198,397],[358,25,129,395],
    [525,26,145,386],[694,29,157,389],[16,622,166,400],[216,603,150,416]];
  const length=feathery?39:narrow?51:citrus?64:57;
  // Irregular spaces between groups allow sky to show through the crown.
  const groups=[];
  for(let i=0;i<10;i++){
    const a=2*PI*i/10, r=76+random()*76;
    groups.push([258+cos(a)*r,227+sin(a)*r*(narrow?1.03:.78)])
  }
  for(let i=0;i<length;i++){
    const [X,Y]=groups[i%groups.length];
    const x=X+random()*94-47,y=Y+random()*105-53;
    const bx=262+random()*48-24, by=397+random()*59;
    const bend=(x-256)*.32+(random()-.5)*68;
    const point=t=>[bx+(x-bx)*t-4*t*(1-t)*bend,by+(y-by)*t];
    c.strokeStyle=i%2?'#5c4c35':'#43392b';
    c.lineWidth=.85+random()*1.8;
    c.beginPath();
    // Few twigs reach the fork: together they would hang like a black brush.
    for(let j=i%8?4:0;j<=8;j++) c[j===(i%8?4:0)?'moveTo':'lineTo'](...point(j/8));
    c.stroke();
    if(feathery){
      for(let j=0;j<6;j++){
        const [u,v]=point(.53+j*.087);
        const dir=atan2(y-by,x-bx)+(j%2?1:-1)*(.46+random()*.83);
        c.save();
        c.translate(u,v);
        c.rotate(dir);
        const size=69+83*random();
        c.drawImage(leaves[1],159,12,859,456,0,-.254*size,size,.51*size);
        c.restore()
      }
    }else{
      for(let j=0;j<11;j++) {
        const [u,v]=point(.39+j*.062);
        for(let side of [-1,1]){
          c.save();
          const rect=leafRects[floor(random()*leafRects.length)];
          const a=atan2(y-by,x-bx)+side*(.35+random()*1.24);
          const h=(citrus?32:25)+random()*28;
          const w=h*(narrow?.24:.41)*(.55+.84*random());
          c.translate(u+random()*18-9,v+random()*19-9);
          c.rotate(a+PI/2);
          c.drawImage(leaves[0],...rect,-w*.5,-h,w,h);
          c.restore()
        }
      }
      if(citrus && i%5===1) {
        const orange=c.createRadialGradient(x-2,y-2,1,x,y,8);
        orange.addColorStop(0,'#fec64f');
        orange.addColorStop(1,'#a13e11');
        c.fillStyle=orange;
        c.beginPath();
        c.arc(x,y,7,0,PI*2);
        c.fill()
      }
    }
  }
  c.save();
  c.globalCompositeOperation='source-atop';
  const shadow=c.createLinearGradient(0,36,0,487);
  shadow.addColorStop(0,silver?'#eedba25c':'#d0be602b');
  shadow.addColorStop(.4,silver?'#b8c2b21b':'#3642220b');
  shadow.addColorStop(.82,'#11211640');
  shadow.addColorStop(1,'#16222078');
  c.fillStyle=shadow;
  c.fillRect(0,0,512,512);
  c.restore()
}

function fanLeaf(c,random,dry) {
  c.beginPath();
  c.moveTo(251,512);
  c.lineTo(247,237);
  c.lineTo(267,235);
  c.lineTo(261,512);
  c.fillStyle=dry?'#7d613d':'#ac963d';
  c.fill();
  for(let j=0;j<=75;j++){
    const angle=(j/75-.5)*3.49;
    const dist=(208+random()*33)*(.89+.11*cos(angle));
    const u=sin(angle),v=-cos(angle), t=sin(angle+.044),s=-cos(angle+.044);
    const x=256+u*dist, y=250+v*dist;
    const light=33+cos(angle)*5+random()*10+(j%2===0?-10:6);
    c.fillStyle='hsl('+(dry?32+random()*7:78+random()*28)+', '+(dry?31:35)+'%, '+light+'%)';
    c.beginPath();
    c.moveTo(256,268);
    c.lineTo(x,y);
    c.lineTo(256+(u+t)*.5*dist*.82,250+(v+s)*.5*dist*.82);
    c.lineTo(256+t*dist,250+s*dist);
    c.lineTo(256+t*dist*.54,250+s*dist*.54);
    c.lineTo(256,268);
    c.fill()
  }
}

function plantAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const leaves = scannedLeaves();
  const c = canvas.getContext('2d', { willReadFrequently: true });
  let state = 89213;
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);

  function blade(x, y, X, Y, bend, w, color) {
    const dx = X - x,
      dy = Y - y,
      d = hypot(dx, dy) || 1;
    const nx = -dy / d,
      ny = dx / d;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    for (const s of [1, -1]) {
      const r = bend + s * w;
      c.quadraticCurveTo(x + dx * .53 + nx * r, y + dy * .53 + ny * r, s === 1 ? X : x, s === 1 ? Y : y)
    }
    c.fill()
  }
  for (let id = 0; id < 12; id++) {
    c.save();
    c.translate(id % 4 * 512, floor(id / 4) * 512);
    c.beginPath();
    c.rect(1, 1, 510, 510);
    c.clip();
    if (id === 4 || id === 5) {
      c.drawImage(surfaces.plants[id - 4], 0, 0, 512, 512);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = id === 4 ? '#d9b992' : '#f9e5cd';
      c.fillRect(0, 0, 512, 512)
    } else if (id === 6 || id === 10) {
      // A single pinnate frond, mapped along a bent spine in 3D.
      blade(256, 519, 256, 2, 0, 13, '#978241');
      for (let j = 0; j < 61; j++)
        for (const s of [-1, 1]) {
          const t = j / 61,
            y = 496 - t * 478;
          const length = (.18 + .79 * Math.pow(sin(PI * t), .68)) * (177 + random() * 71);
          blade(256, y, 256 + s * length, y - 24 - random() * 65, s * (10 + 27 * random()), 3 + random() * 5.4,
            'hsl(' + ((id === 10 ? 29 : 68) + random() * 24) + ',40%,' + (28 + random() * 22 + t * 7) + '%)')
        }
    } else if (id === 3) {
      for (let i = 0; i < 380; i++) {
        const x = 120 + random() * 272;
        blade(x, 520, x + random() * 250 - 125, 40 + random() * 378, random() * 100 - 50, 3 + random() * 10,
          'hsl(' + (43 + random() * 31) + ',40%,' + (29 + random() * 33) + '%)')
      }
    } else if (id === 8 || id === 11) fanLeaf(c,random,id===11);
    else branchTile(c,random,id,leaves);
    c.restore()
  }
  // Fourth row: pine needles, giant cane, flowering oleander and tall weeds.
  for (let id = 12; id < 16; id++) {
    c.save();
    c.translate(id % 4 * 512, 1536);
    c.beginPath();
    c.rect(1, 1, 510, 510);
    c.clip();
    if (id === 12) {
      for (let i = 0; i < 46; i++) {
        const a = random() * 2 * PI, q = Math.sqrt(random());
        c.strokeStyle = '#54432f';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(256 + cos(a) * q * 41, 420);
        c.lineTo(256 + cos(a) * q * 205, 262 + sin(a) * q * 178);
        c.stroke()
      }
      for (let i = 0; i < 190; i++) {
        const a = random() * 2 * PI, q = Math.sqrt(random());
        const x = 256 + cos(a) * q * 212, y = 250 + sin(a) * q * 186, lit = 1 - y / 512;
        for (let j = 0; j < 17; j++) {
          const b = random() * 2 * PI, l = 21 + random() * 23;
          blade(x, y, x + cos(b) * l, y + sin(b) * l * .8 - 7, 2, 1.7,
            'hsl(' + (82 + random() * 26) + ',' + (30 + random() * 14) + '%,' + (15 + 17 * lit + random() * 12) + '%)')
        }
      }
    } else if (id === 13) {
      for (let i = 0; i < 30; i++) {
        const x = 40 + random() * 432, top = 20 + random() * 170, lean = random() * 60 - 30;
        blade(x, 520, x + lean, top, 0, 4.2, random() < .3 ? '#a99a5b' : '#7e8c44');
        for (let j = 0; j < 9; j++) {
          const t = .16 + j * .09, X = x + lean * t, Y = 520 + (top - 520) * t, side = j % 2 ? 1 : -1;
          blade(X, Y, X + side * (52 + random() * 48), Y - 14 + random() * 46, side * -13, 5.5,
            'hsl(' + (66 + random() * 24) + ',37%,' + (27 + random() * 19) + '%)')
        }
        if (random() < .55) blade(x + lean, top + 46, x + lean * 1.3 + 8, top - 18, 4, 11, '#c4b388')
      }
    } else if (id === 14) {
      branchTile(c, random, 2, leaves);
      for (let i = 0; i < 74; i++) {
        const a = random() * 2 * PI, q = Math.sqrt(random()), x = 256 + cos(a) * q * 178, y = 212 + sin(a) * q * 150;
        const tone = random();
        c.fillStyle = tone < .5 ? '#d4668a' : tone < .8 ? '#e39ab0' : '#c44a70';
        for (let j = 0; j < 5; j++) {
          c.beginPath();
          c.ellipse(x + 7 * cos(j * 1.257), y + 7 * sin(j * 1.257), 6.6, 4.4, j * 1.257, 0, 2 * PI);
          c.fill()
        }
        c.fillStyle = '#f3dcae';
        c.fillRect(x - 1.5, y - 1.5, 3, 3)
      }
    } else {
      for (let i = 0; i < 170; i++) {
        const x = 70 + random() * 372, X = x + random() * 170 - 85, Y = 70 + random() * 330, tone = random();
        blade(x, 520, X, Y, random() * 60 - 30, 2.4 + random() * 4,
          tone < .55 ? 'hsl(' + (64 + random() * 26) + ',34%,' + (24 + random() * 20) + '%)' :
            'hsl(' + (40 + random() * 12) + ',36%,' + (40 + random() * 22) + '%)');
        if (tone > .82) {
          c.fillStyle = tone > .93 ? '#d9b53c' : '#b7a274';
          c.beginPath();
          c.arc(X, Y, 5 + random() * 4, 0, 2 * PI);
          c.fill()
        }
      }
    }
    c.restore()
  }
  surfaces.plants.length = 0;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  return tex
}

const plantFaces = [];
const foliage = new T.MeshBasicMaterial({
  map: plantAtlas(),
  side: T.DoubleSide,
  vertexColors: true,
  alphaTest: .34,
  alphaToCoverage: true
});
foliage.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
    '#include <uv_vertex>\n vMapUv.x=-vMapUv.x;')
};

// Negative U marks the alpha-tested geometry in the shared shadow pass.
function leafQuad(a, b, c, d, id, tint = 1, lo = 0, hi = 1, left = 0, right = 1) {
  if (tier === 3) return; // shells have no plants
  const u = id % 4 + .007, v = floor(id / 4) + .007;
  hub.frontQuad(a,b,c,d,plantFaces,-(u+.986*left)/4,-(u+.986*right)/4,
    (v+.986*(1-lo))/4,(v+.986*(1-hi))/4,tint*.74,tint*1.04)
}

// Store trunk vertices until localFrame and add have placed them in the city.
// The mark then follows the actual foot of the tree, even on a sloping street.
const freshTrees=[];
function paintTreeWells(c,detail) {
  if(detail)for(const [start,n,r] of freshTrees){
    let x=0,z=0;
    for(let k=0;k<n;k++){
      x+=hub.fronts[start+k*12]/n;
      z+=hub.fronts[start+k*12+2]/n
    }
    if(abs(elevation(x,z)-hub.fronts[start+1])>1.08) continue;
    const soil=r*2.67;
    c.save();
    c.translate(x,z);
    c.rotate(.05+.22*sin(x*.28));
    const shade=c.createRadialGradient(0,0,r,0,0,soil*2.8);
    shade.addColorStop(0,'#1d211ba6');
    shade.addColorStop(.33,'#1f251f4b');
    shade.addColorStop(1,'#29271f00');
    c.fillStyle=shade;
    c.fillRect(-3*soil,-3*soil,6*soil,6*soil);
    c.fillStyle='#504638';
    c.fillRect(-soil,-soil,2*soil,2*soil);
    c.fillStyle='#6b6046';
    c.fillRect(-soil+.07,-soil+.07,2*soil-.14,2*soil-.14);
    c.fillStyle=shade;
    c.fillRect(-soil,-soil,2*soil,2*soil);
    c.restore()
  }
  freshTrees.length=0
}

function stem(x, y, z, X, Y, Z, r, R, id, n = 7) {
  if(y<.03 && Y>1.35 && r>.101)freshTrees.push([hub.fronts.length,n,r]);
  const count = id === 4 ? max(1, Math.round((Y - y) / 2.1)) : 1;

  function point(i, t) {
    const a = 2 * PI * i / n,
      w = r + (R - r) * t;
    return [x + (X - x) * t + w * cos(a), y + (Y - y) * t, z + (Z - z) * t + w * sin(a)]
  }
  for (let j = 0; j < count; j++)
    for (let i = 0; i < n; i++) {
      const t = j / count,
        T = (j + 1) / count;
      leafQuad(point(i, t), point(i + 1, t), point(i + 1, T), point(i, T), id, 1.15, 0, 1, i / n, (i + 1) /
        n)
    }
}

function spray(x, y, z, w, h, angle, id, tint, lean = 0) {
  const u = cos(angle) * w,
    v = sin(angle) * w;
  const dx = -sin(angle) * lean,
    dz = cos(angle) * lean;
  leafQuad([x - u, y, z - v], [x + u, y, z + v], [x + u + dx, y + h, z + v + dz], [x - u + dx, y + h, z -
    v + dz
  ], id, tint)
}

function tuft(x, y, z, h) {
  for (let j = 0; j < 2; j++) spray(x, y, z, h * .67, h, j * PI * .5 + x, 3, 1.03)
}

function shrub(x, y, z, r, h, detail = true) {
  const phase = x * 3 + z;
  for (let j = 0; j < (detail && !low && !tier ? 5 : 3); j++) {
    const a = j * 2.4 + phase;
    spray(x + r * .26 * cos(a), y - h * .12, z + r * .26 * sin(a), r, h * 1.28, a, j % 2, .83 + .17 * cos(
      a), h * .24)
  }
}

function grove(x, z, small = false, y = 0, detail = true) {
  const phase = rand() * 6.28,
    scale = small ? .705 + .096*sin(phase*4.31) : .859 + rand() * .41;
  const height = scale * (small ? 3.9 : 4.1 + rand() * .74);
  const dense = detail && !low && !tier;
  const selector = small ? 7 : floor(rand()*4);
  const type = selector === 3 ? 9 : selector;
  const airy = type === 9;
  const bx = x + .21 * cos(phase), bz = z + .21 * sin(phase);
  const hStem = y+height*(airy?.47:small?.54:.49);
  const base = (small?.174:.23)*scale;
  stem(x, y-.34, z, bx, hStem+.016, bz, base, base*.64, 5, dense?8:5);
  // A forked scaffold supports off-centre, overlapping sprays. Preserve its
  // silhouette at distance even when the small twigs are omitted.
  const count = dense ? 8 : 5;
  for (let i=0;i<count;i++){
    const a=phase+i*2.3999, ca=cos(a), sa=sin(a);
    const size = scale*(1+.19*sin(i*7.7+phase));
    const r = i===0 ? .27 : (airy?1.98:small?1.07:1.55)*size;
    const X = x+ca*r, Z=z+sa*r;
    const H = y+height+scale*(i===0?1.15:(airy?.31:0)+.46*sin(a*3.13));
    const midX=bx+(X-bx)*.41-.19*sa*scale,midZ=bz+(Z-bz)*.41+.19*ca*scale;
    const midY=hStem+(H-hStem)*.61;
    if (i<5) {
      if(dense){
        stem(bx,hStem-.14,bz,midX,midY,midZ,.089*scale,.064*scale,5,4);
        stem(midX,midY,midZ,X,H,Z,.065*scale,.022*scale,5,4);
        stem(midX,midY-.025,midZ,X-.73*sa*scale,H-.19*scale,Z+.73*ca*scale,.046*scale,.014*scale,5,3)
      }else stem(bx,hStem-.1,bz,X,H,Z,.089*scale,.019*scale,5,3)
    }
    const w = size*(airy?2.22:small?1.93:2.24);
    const h = size*(airy?2.69:small?3.07:3.32);
    const light=(i===0?1.25:.92+.23*cos(a-.57));
    spray(X,H-.51*h,Z,w,h,a+PI*.5,type,light,.57*size);
    spray(X,H-.52*h,Z,w*.9,h*.91,a+.21,type,light*.81,-.79*size);
    if (dense) {
      spray(X+ca*.72*size,H-.32*h,Z+sa*.72*size,w*.75,h*.8,a+.96,type,light*1.12,-.66*size);
      if (i%2===0) spray(X+.57*size*ca,H+.135*h,Z+.57*size*sa,w*.67,-h*.64,a-.68,type,light*.74,.72*size)
    }
  }
  if(detail && !tier) for(let k=0;k<3;k++){
    const a=k*2.09+phase;
    tuft(x+cos(a)*.23,y-.04,z+sin(a)*.23,.161+.052*sin(a))
  }
}

function fanPalm(x,z,h,phase,q) {
  const X=x+.24*cos(phase),Z=z+.24*sin(phase);
  stem(x,-.2,z,X,h,Z,.238*q,.126*q,4,low?6:8);
  stem(X,h-.83*q,Z,X,h+.193*q,Z,.141*q,.376*q,4,8);
  const n=low?20:34;
  for(let i=0;i<n;i++) {
    const t=i/n, a=phase+i*2.39996,u=cos(a),v=sin(a);
    const pitch=(t-.45)*2.87;
    const r=q*(1.85+.22*cos(a*7));
    const p=(s,w)=>[X+s*u*r*cos(pitch)-v*w*q*.79,
      h+r*(s*sin(pitch)+.55*s*(1-s))-.18*abs(w)*q,
      Z+s*v*r*cos(pitch)+u*w*q*.79];
    for(let k=0;k<2;k++){
      const l=k*.5,r=l+.5;
      leafQuad(p(l,-1),p(l,1),p(r,1),p(r,-1),i<n*.13?11:8,.76+t*.62,l,r)
    }
  }
}

function palm(x, z, h = 8) {
  const a = rand() * 6.28,
    q = Math.sqrt(h / 8);
  if (h>7.23 && sin(x*1.3+z*.698)>.17) {
    fanPalm(x,z,h,a,q);
    return
  }
  const X = x + .33 * cos(a),
    Z = z + .33 * sin(a);
  stem(x, -.3, z, X, h, Z, .238 * q, .172 * q, 4, low ? 7 : 10);
  stem(X, h - .79, Z, X, h + .11, Z, .2 * q, .39 * q, 4, 8);
  const count = low ? 19 : 32,
    steps = low ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + a,
      tier = i / count,
      u = cos(angle),
      v = sin(angle);
    const r = (1.51 + 2.24 * sin(tier * PI) + .46 * cos(i * 13.4)) * q;
    const rise = (tier * 5.45 - 2.65 + .37 * sin(angle * 8.)) * q;
    const point = (t, s) => {
      const w = s * (.496 + .25 * sin(t * PI)) * q;
      const d = r * t * (1 + .38 * (1 - t));
      const twist = .39 * sin(i * 3.73 + 2 * t);
      return [X + d * u - w * v, h + rise * t + 5.36 * q * t * (1 - t) + w * twist, Z + d * v + w * u]
    };
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        T = (j + 1) / steps;
      leafQuad(point(t, -1), point(t, 1), point(T, 1), point(T, -1), i < 2 ? 10 : 6, .62 + tier * .73, t, T)
    }
  }
}

// ---------------------------------------------------------------- wild land
// A generator per cell, so planting never disturbs the shared sequence that
// places the rest of the city.
function seeded(s) {
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
function hash2(a, b) {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v)
}
// Smooth noise in 0..1: plants gather in thickets and leave clearings.
function drift(x, z) {
  const i = floor(x), j = floor(z), u = x - i, v = z - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (hash2(i, j) * (1 - s) + hash2(i + 1, j) * s) * (1 - t) + (hash2(i, j + 1) * (1 - s) + hash2(i + 1, j + 1) * s) * t
}

// Umbrella crown on a long bare trunk, flat below.
function stonePine(x, z, h, y, detail) {
  const p = hash2(x, z) * 6.28, lean = .05 * h, X = x + lean * cos(p), Z = z + lean * sin(p);
  const dense = detail && !low && !tier, r = h * .4, fork = y + h * .66, n = dense ? 11 : 6;
  stem(x, y - .4, z, X, fork, Z, .034 * h, .022 * h, 5, dense ? 7 : 4);
  for (let i = 0; i < n; i++) {
    const a = p + i * 2.39996, q = i ? r * (.42 + .5 * ((i * .618) % 1)) : 0;
    const cx = X + cos(a) * q, cz = Z + sin(a) * q, top = y + h * (.97 - .13 * (q / r) * (q / r));
    if (i && i < 7 && detail) stem(X, fork - .2, Z, cx, top - h * .13, cz, .013 * h, .005 * h, 5, 3);
    const w = r * (i ? .62 : .8), t = .84 + .2 * cos(a - .6);
    spray(cx, top - h * .2, cz, w, h * .23, a + PI / 2, 12, t, w * .5);
    spray(cx, top - h * .19, cz, w, h * .22, a + .35, 12, t * .86, -w * .55);
    // A tilted sheet closes the crown when it is seen from above.
    const u = cos(a) * w, v = sin(a) * w;
    leafQuad([cx - u - v, top - .1, cz - v + u], [cx + u - v, top - .22 * w, cz + v + u],
      [cx + u + v, top - .1, cz + v - u], [cx - u + v, top + .12 * w, cz - v - u], 12, t * 1.12)
  }
}

// Low, many-stemmed olive with a grey crown.
function wildOlive(x, z, h, y, detail) {
  const p = hash2(x, z) * 6.28, n = detail && !low && !tier ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const a = p + i * 2.39996, q = i ? h * .3 : 0, X = x + cos(a) * q, Z = z + sin(a) * q;
    const top = y + h * (i ? .72 + .16 * sin(i * 5 + p) : 1), w = h * .36;
    if (i < 4) stem(x + .1 * cos(a), y - .3, z + .1 * sin(a), X, top - h * .3, Z, .032 * h, .012 * h, 5, detail ? 4 : 3);
    spray(X, top - h * .56, Z, w, h * .62, a + PI / 2, 1, .86 + .16 * cos(a - .5), w * .3);
    spray(X, top - h * .54, Z, w * .9, h * .57, a + .3, 1, .74, -w * .4)
  }
}

// Thick trunk, stripped to red below the first fork, and a broad dome.
function corkOak(x, z, h, y, detail) {
  const p = hash2(x, z) * 6.28, dense = detail && !low && !tier, n = dense ? 9 : 5;
  const X = x + .3 * cos(p), Z = z + .3 * sin(p), fork = y + h * .36, first = hub.frontTint.length;
  stem(x, y - .4, z, X, fork, Z, .062 * h, .05 * h, 5, dense ? 8 : 5);
  for (let j = first; j < hub.frontTint.length; j += 3) {
    hub.frontTint[j] *= 1.12;
    hub.frontTint[j + 1] *= .66;
    hub.frontTint[j + 2] *= .5
  }
  for (let i = 0; i < n; i++) {
    const a = p + i * 2.39996, q = i ? h * (.26 + .13 * ((i * .618) % 1)) : 0;
    const cx = X + cos(a) * q, cz = Z + sin(a) * q, top = y + h * (i ? .82 + .1 * sin(i * 3.7 + p) : 1), w = h * .33;
    if (i && i < 6) stem(X, fork - .15, Z, cx, top - h * .24, cz, .026 * h, .009 * h, 5, detail ? 4 : 3);
    spray(cx, top - h * .45, cz, w, h * .5, a + PI / 2, 0, .74 + .14 * cos(a - .6), w * .34);
    spray(cx, top - h * .44, cz, w * .92, h * .47, a + .3, 0, .64, -w * .44)
  }
}

function oleander(x, z, h, y = 0, detail = true) {
  const p = hash2(x, z) * 6.28, n = detail && !low && !tier ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = p + i * 2.4, X = x + .3 * h * cos(a), Z = z + .3 * h * sin(a);
    spray(X, y - .1, Z, h * .72, h * (1.5 + .25 * sin(i * 3 + p)), a, 14, 1 + .12 * cos(a), h * .3)
  }
}

function cane(x, z, h, y, detail) {
  const p = hash2(x, z) * 6.28;
  for (let i = 0; i < (detail && !low && !tier ? 4 : 2); i++) {
    const a = p + i * 2.2;
    spray(x + .7 * cos(a), y - .15, z + .7 * sin(a), h * .5, h * (.86 + .14 * cos(i * 4 + p)), a, 13, .94 + .1 * cos(a), h * .12)
  }
}

function palmetto(x, y, z, s, detail = true) {
  const p = hash2(x, z) * 6.28;
  for (let i = 0; i < (detail && !low && !tier ? 8 : 4); i++) {
    const a = p + i * 2.4, r = s * (.5 + .4 * hash2(i, x));
    spray(x + cos(a) * r * .4, y - .4 * s, z + sin(a) * r * .4, s * .62, s * (1.15 + .35 * hash2(z, i)), a, 8, .8, s * .5)
  }
}

function weeds(x, y, z, h) {
  const p = x * 3 + z;
  spray(x, y - .06, z, h * .8, h, p, 15, 1);
  spray(x, y - .06, z, h * .75, h * .9, p + 1.57, 15, .88)
}

function agave(x, y, z, s, detail = true) {
  const n = detail ? 13 : 7, p = hash2(x, z) * 6;
  for (let i = 0; i < n; i++) {
    const a = p + i * 2.39996, tilt = .35 + .55 * (i % 4) / 3, l = s * (1.15 - .13 * (i % 3));
    const c = cos(a), d = sin(a), w = .1 * s, m = .48 * l * cos(tilt);
    const tip = [x + c * l * cos(tilt), y + l * sin(tilt), z + d * l * cos(tilt)];
    const mid = [x + c * m, y + .5 * l * sin(tilt) - .05 * s, z + d * m];
    const L = [mid[0] - d * w, mid[1] + .07 * s, mid[2] + c * w], R = [mid[0] + d * w, mid[1] + .07 * s, mid[2] - c * w];
    const shade = .84 + .22 * cos(a - .6);
    tri([x, y - .05, z], L, mid, 0x7c9689, shade);
    tri([x, y - .05, z], mid, R, 0x6b877a, shade);
    tri(L, tip, mid, 0x86a194, shade);
    tri(mid, tip, R, 0x73907f, shade)
  }
  // Now and then a dead flower mast, taller than anything around it.
  if (hash2(z, x) < .2) {
    const h = s * 4.4;
    box(x, y, z, .09, h, .09, 0x8a7048, p);
    if (detail) for (let k = 0; k < 6; k++)
      box(x + .3 * s * cos(k * 2.4), y + h * (.6 + k * .065), z + .3 * s * sin(k * 2.4), .55 * s, .1, .22, 0x7a6741, k * 2.4)
  }
}

function pricklyPear(x, y, z, s, detail = true) {
  const p = hash2(x, z) * 6.28, ring = [];
  for (let i = 0; i < 6; i++) ring.push([.8 * cos(i * PI / 3 + .52), 1 + sin(i * PI / 3 + .52)]);
  // Flat pads as thin hexagons, stacked from one another's rim.
  const pad = (X, Y, Z, r, a, tone) => {
    const c = cos(a) * r, d = sin(a) * r, t = .05 * s;
    for (const side of [-1, 1]) {
      const at = ([u, v]) => [X + u * c - side * t * sin(a), Y + v * r * 1.15, Z + u * d + side * t * cos(a)];
      for (let i = 1; i < 5; i++) tri(at(ring[0]), at(ring[i]), at(ring[i + 1]), tone, side > 0 ? 1.06 : .8)
    }
  };
  for (let i = 0; i < (detail ? 5 : 3); i++) {
    const a = p + i * 2.1, q = i ? .45 * s : 0, X = x + q * cos(a), Z = z + q * sin(a), r = .3 * s;
    pad(X, y - .08, Z, r, a, 0x6c8146);
    pad(X + .14 * s * cos(a), y + .56 * s, Z + .14 * s * sin(a), r * .92, a + .8, 0x788f4d);
    if (detail) pad(X - .1 * s * sin(a), y + 1.1 * s, Z + .1 * s * cos(a), r * .74, a - .5, 0x849a56)
  }
}

// Sandstone block: a leaning prism with a broken top.
function boulder(x, y, z, r, detail = true) {
  const p = hash2(x, z) * 6.28, n = detail ? 6 : 4, foot = [], mid = [], top = [];
  const tone = hash2(z, x) < .5 ? 0x9b9079 : 0x8a806c;
  for (let i = 0; i < n; i++) {
    const a = p + i * 2 * PI / n, q = r * (.78 + .4 * hash2(i, x + z));
    const c = cos(a) * q, d = sin(a) * q * .72;
    foot.push([x + c * 1.08, y - .5 * r, z + d * 1.08]);
    mid.push([x + c, y + r * (.22 + .12 * hash2(x, i)), z + d]);
    top.push([x + c * .58 + .1 * r, y + r * (.5 + .2 * hash2(z, i)), z + d * .58])
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, light = .82 + .24 * cos(p + i * 2 * PI / n - .7);
    quad(foot[i], foot[j], mid[j], mid[i], tone, light * .86);
    quad(mid[i], mid[j], top[j], top[i], tone, light);
    if (i > 1) tri(top[0], top[i - 1], top[i], tone, 1.14)
  }
}

// Whether a trunk, wall or post at x, z would stand inside something solid.
function blockedAt(x, z, r) {
  if (hub.courtAt?.(x, z, r)) return true;
  for (const o of solids.get(key(x, z, obstacleCell)) || []) {
    if (o.type === 'limit' || x < o.left + 3 - r || x > o.right - 3 + r || z < o.top + 3 - r || z > o.bottom - 3 + r) continue;
    const p = o.p;
    if (p.length > 5 && insideRing(x, z, p)) return true;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const u = p[i] - p[j], v = p[i + 1] - p[j + 1], d = u * u + v * v || 1;
      const t = max(0, min(1, ((x - p[j]) * u + (z - p[j + 1]) * v) / d));
      if (hypot(x - p[j] - t * u, z - p[j + 1] - t * v) < r) return true
    }
  }
  return false
}
function clearOfRoads(x, z, gap) {
  const road = nearest(x, z);
  // The avenues of Tangier are drawn wider than the map gives them.
  return !road || road.dist > max(road.s.w, hub.roadWidth?.(road.s) || 0) / 2 + gap
}

// Read the finished tile back at one pixel per metre. Wherever a street, a
// path, a park or a district has painted something, nothing wild grows.
const probe = document.createElement('canvas');
probe.width = probe.height = 120;
const probing = probe.getContext('2d', { willReadFrequently: true });
function openGround(image) {
  probing.clearRect(0, 0, 120, 120);
  probing.drawImage(image, 2, 2, image.width - 4, image.height - 4, 0, 0, 120, 120);
  const p = probing.getImageData(0, 0, 120, 120).data, open = new Uint8Array(14400);
  for (let i = 0, k = 0; i < 14400; i++, k += 4)
    open[i] = p[k + 3] > 250 && abs(p[k] - 201) < 9 && abs(p[k + 1] - 187) < 9 && abs(p[k + 2] - 165) < 9 ? 1 : 0;
  return open
}

const planted = new Set();
const FIELD = 126; // spacing of the irregular lattice of field boundaries
const corner = (i, j) => [(i + .5 + .62 * (hash2(i, j) - .5)) * FIELD, (j + .5 + .62 * (hash2(j + 40, i) - .5)) * FIELD];

// Called for each cell once its ground is painted. Candidates are drawn in
// the same order for every level of detail, so the far version of a cell
// shows a subset of the plants of the near one, in the same places.
function plantLand(gx, gz, detail, image) {
  for (const step of plantSteps(gx, gz, detail, image)) void step
}
// ink: where to paint when the tile is a finished picture and not a canvas.
function* plantSteps(gx, gz, detail, image, ink = image.getContext('2d')) {
  buildBillboards();
  const open = openGround(image);
  // The start of a bridge and the end of a tunnel ramp lie on unpainted ground.
  if (pavement.get(key(gx, gz))?.streets.some(s => s.route.structure)) for (let i = 0; i < 14400; i++)
    if (open[i] && hub.lowDeck(gx + i % 120 + .5, gz + floor(i / 120) + .5, 1.5) < 1.5) open[i] = 0;
  const free = (x, z, r = 0) => {
    for (const [u, v] of r ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) {
      const a = floor(x - gx + u), b = floor(z - gz + v);
      if (a < 0 || b < 0 || a > 119 || b > 119) {
        if (!u && !v) return false;
        continue
      }
      if (!open[a + b * 120]) return false
    }
    return !hub.keepClear?.(x, z) && !(z > 5800 && hub.puntaCarnero?.compound(x, z))
  };
  const id = key(gx, gz), r = seeded(id * 73 + 17), fresh = detail && !planted.has(id);
  if (fresh) planted.add(id);
  yield 'open';
  yield* vacantPlots(gx, gz, detail, image, ink, open, free, fresh);
  yield 'plots';
  const total = lite ? 80 : low ? 170 : 270;
  for (let i = 0; i < total; i++) {
    if (i % 10 === 9) yield 'plants';
    const x = gx + r() * 120, z = gz + r() * 120, luck = r(), size = r(), kind = r();
    if (!detail && luck > .3 && kind > .22) continue;
    if (!free(x, z)) continue;
    const land = landAt(x, z);
    if (land.hard > .45) continue;
    const y = elevation(x, z);
    if (y < 1.1) continue;
    const thick = drift(x * .021, z * .021) * .65 + drift(x * .07 + 9, z * .07) * .35;
    const wood = max(0, 1 - land.tone * 2), bare = max(0, land.tone * 2 - 1);
    const steep = hypot(elevation(x + 5, z) - elevation(x - 5, z), elevation(x, z + 5) - elevation(x, z - 5)) / 10;
    const inland = x < -3300 || y > 95, coast = z > 4300 || y < 40 && x > 300;
    if (kind < .22) {
      const want = land.garden > .5 ? .34 : .06 + .8 * wood * thick + .12 * thick * (1 - bare);
      if (luck > want || steep > .62 || !free(x, z, 2.2) || !clearOfRoads(x, z, 3.4) || blockedAt(x, z, 1.7)) continue;
      if (land.garden > .5) {
        if (size < .3) grove(x, z, true, y, detail);
        else if (size < .55) oleander(x, z, 1.1 + kind * 3, y, detail);
        else if (size < .68) stonePine(x, z, 6 + kind * 12, y, detail);
        else if (size < .9) wildOlive(x, z, 3 + kind * 6, y, detail);
        else palmAt(x, z, 4.6 + kind * 12, y)
      } else {
        const grown = .72 + .5 * hash2(x, z);
        if (coast ? size < .3 : size < (inland ? .22 : .38) * (.5 + thick)) stonePine(x, z, 9.5 * grown, y, detail);
        else if (inland && size < .72) corkOak(x, z, 7.4 * grown, y, detail);
        else wildOlive(x, z, 4.7 * grown, y, detail)
      }
      if (fresh) solidCircle(x, z, .3);
      continue
    }
    if (!clearOfRoads(x, z, 1.7)) continue;
    // Water gathers in low, green hollows: cane brakes line the streams.
    if (wood > .1 && y < 85 && steep < .3) {
      const hollow = (elevation(x + 24, z) + elevation(x - 24, z) + elevation(x, z + 24) + elevation(x, z - 24)) / 4 - y;
      if (hollow > 1.15) {
        cane(x, z, 2.8 + size * 1.7, y, detail);
        if (detail) for (let k = 0; k < 2; k++) {
          const X = x + (hash2(k, x) - .5) * 5, Z = z + (hash2(z, k) - .5) * 5;
          if (free(X, Z)) cane(X, Z, 2.4 + size * 1.6, elevation(X, Z), detail)
        }
        continue
      }
    }
    if (land.garden > .5) {
      if (blockedAt(x, z, .9)) continue;
      if (kind < .34) shrub(x, y - .1, z, .6 + size * .5, .7 + size * .6, detail);
      else if (kind < .4) oleander(x, z, .9 + size * .5, y, detail);
      else if (detail && kind < .7) weeds(x, y, z, .4 + size * .5);
      continue
    }
    if (kind < .27 && (steep > .1 || coast) && size > .35) {
      if (blockedAt(x, z, 1)) continue;
      if (luck < .16) agave(x, y, z, .8 + size * .7, detail);
      else if (luck < .3) pricklyPear(x, y, z, .8 + size * .8, detail);
      else weeds(x, y, z, .4 + size * .5)
    } else if (kind < .33) {
      if (size * (steep > .2 ? 1.5 : 1) > .62) boulder(x, y, z, .3 + size * size * (steep > .2 ? 1.5 : .8), detail)
    } else if (kind < .62) {
      // Lentisk, palmetto and rockrose, thick in the woods and thin on grass.
      if (size > .22 + 1.05 * wood * thick + .3 * thick * (1 - bare)) {
        if (detail) weeds(x, y, z, .35 + size * .4);
        continue
      }
      const s = .6 + hash2(z, x) * 1.15;
      if (coast && luck < .35 || luck < .12) palmetto(x, y, z, s * .85, detail);
      else shrub(x, y - .2, z, s * 1.25, s * (.75 + .4 * luck), detail)
    } else if (detail) {
      // Clumps of dry grass, taller weeds on bare plots.
      for (let k = 0; k < (low ? 2 : 4); k++) {
        const X = x + (hash2(k + 3, x) - .5) * 5.5, Z = z + (hash2(z, k + 5) - .5) * 5.5;
        if (!free(X, Z) || !clearOfRoads(X, Z, .8)) continue;
        if (bare * .8 + .15 > hash2(X, Z)) weeds(X, elevation(X, Z), Z, .4 + size * .55);
        else tuft(X, elevation(X, Z) - .05, Z, .3 + size * .38)
      }
    }
  }
  if (!lite) {
    yield 'plants';
    yield* streetFences(gx, gz, detail, free, fresh);
    yield 'fences';
    yield* boundaries(gx, gz, detail, free, fresh)
  }
  freshTrees.length = 0
}

// Algeciras has a mapped outline; the towns round the bay are wherever houses
// stand close together.
let houses;
function bayTown(x, z) {
  if (x < -10500 || x > 6900 || z < -9240 || z > -4600) return false;
  if (!houses) {
    houses = new Map();
    for (const [, p, style] of buildings) if (style !== 3) { const k = key(p[0], p[1], 60); houses.set(k, (houses.get(k) || 0) + 1) }
  }
  let n = 0;
  const k = key(x, z, 60);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += houses.get(k + i * 10000 + j) || 0;
  return n > 9
}
const inTown = (x, z) => insideTown(x, z) || bayTown(x, z);

// ------------------------------------------------------------ vacant plots
// What people do with the ground nobody built on: allotments, rubble, a
// half-finished house, a paddock, a dirt pitch, worn short cuts and the
// fences along the pavement. All of it is invented; the places come from the
// free ground of each cell, so every level of detail finds the same ones.
const PLOTS = [ // kind, half width, half depth, tallest step of the ground
  ['garden', 8, 6, 1.9], ['rubble', 7, 5, 2.2], ['shell', 6, 4.6, 1.9], ['paddock', 9, 7, 2.6], ['pitch', 13, 7.5, 1.3]
];
const plotTowns = (x, z) => x < 7000 && z < 6300;

function* vacantPlots(gx, gz, detail, image, c, open, free, fresh) {
  if (!plotTowns(gx, gz)) return;
  const r = seeded(key(gx, gz) * 131 + 5), scale = (image.width - 4) / 120;
  c.save();
  // Ramp cuttings are holes in the tile: never paint them shut.
  c.globalCompositeOperation = 'source-atop';
  c.setTransform(scale, 0, 0, scale, 2 - gx * scale, 2 - gz * scale);
  yield* shortCuts(c, gx, gz, free);
  yield 'cuts';
  const most = r() < .45 ? 2 : 1;
  let made = 0, last = -1;
  for (let i = 0; i < 26 && made < most; i++) {
    yield 'plots';
    const x = gx + 8 + r() * 104, z = gz + 8 + r() * 104, pick = r(), own = r();
    const road = nearest(x, z);
    if (!road || road.dist > 46 || !inTown(x, z) || !free(x, z)) continue;
    const land = landAt(x, z), y = elevation(x, z);
    if (land.hard > .35 || y < 2.5) continue;
    const kind = land.garden > .5 ? pick < .7 ? 0 : 4 : pick < .36 ? 0 : pick < .48 ? 1 : pick < .7 ? 2 : pick < .87 ? 3 : 4;
    if (kind === last) continue;
    const [name, W, D, step] = PLOTS[kind], a = atan2(road.s.Z - road.s.z, road.s.X - road.s.x), u = cos(a), v = sin(a);
    const P = (s, t) => [x + s * u - t * v, z + s * v + t * u];
    // The paint belongs to this tile alone.
    const reach = hypot(W, D) + 1;
    if (min(x - gx, z - gz, gx + 120 - x, gz + 120 - z) < reach) continue;
    let top = -1e9, foot = 1e9, clear = true;
    for (let s = -W; s <= W && clear; s += W / 4) for (let t = -D; t <= D; t += D / 3) {
      const q = P(s, t), h = elevation(...q);
      top = max(top, h); foot = min(foot, h);
      if (!free(...q) || !clearOfRoads(...q, 2.6) || blockedAt(...q, 1.3)) { clear = false; break }
    }
    if (!clear || top - foot > step) continue;
    made++; last = kind;
    // Nothing wild grows inside.
    for (let s = -W; s <= W; s += .7) for (let t = -D; t <= D; t += .7) {
      const q = P(s, t), k = floor(q[0] - gx) + floor(q[1] - gz) * 120;
      if (q[0] >= gx && q[0] < gx + 120 && k >= 0 && k < 14400) open[k] = 0
    }
    ({ garden: allotment, rubble, shell, paddock, pitch })[name]({ c, x, z, a, W, D, P, own, y, foot, top, detail, fresh, g: (s, t) => elevation(...P(s, t)) })
  }
  c.restore()
}

// Paint in the plot's own axes. The ground shader takes these browns for soil;
// paler or thinner coats would come out as paving.
function onPlot({ c, x, z, a }, draw) { c.save(); c.translate(x, z); c.rotate(a); draw(c); c.restore() }
function smear(c, color, rx, ry, n, seed) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const q = hash2(i, seed), a = i * 2.4;
    c.beginPath();
    c.ellipse(cos(a) * rx * q * .5, sin(a) * ry * q * .5, rx * (.35 + .22 * q), ry * (.35 + .2 * hash2(seed, i)), 0, 0, 2 * PI);
    c.fill()
  }
  for (let i = 0; i < n * 7; i++) { // a frayed edge
    const a = i * 2.4 + seed, q = .47 + .1 * hash2(seed, i);
    c.beginPath(); c.arc(cos(a) * rx * q, sin(a) * ry * q, .25 + .8 * hash2(i, seed), 0, 2 * PI); c.fill()
  }
}

// Posts and wire, old doors or canes from corner to corner, with one way in.
function enclosure(o, kind, gate = 0) {
  const { W, D, P, detail, fresh, own } = o, ring = [[-W, -D], [W, -D], [W, D], [-W, D], [-W, -D]];
  for (let e = 0; e < 4; e++) {
    const [s, t] = ring[e], [S, T] = ring[e + 1], n = Math.round(hypot(S - s, T - t) / 2.2);
    for (let k = 0; k < n; k++) {
      if (e === gate && k === n >> 1) continue;
      const a = P(s + (S - s) * k / n, t + (T - t) * k / n), b = P(s + (S - s) * (k + 1) / n, t + (T - t) * (k + 1) / n);
      fencePanel(a, b, kind, k + e * 13 + own * 90, detail);
      if (fresh) laid.push([...a, ...b])
    }
  }
}

// One panel. 0 wire, 1 canes, 2 odd doors and bed bases, 3 rendered wall,
// 4 ribbed hoarding, 5 prickly pears.
function fencePanel(a, b, kind, n, detail) {
  const g = elevation(...a), G = elevation(...b), luck = hash2(n, kind + 3), fine = detail && !low && !tier;
  const at = (t, h) => [a[0] + (b[0] - a[0]) * t, g + (G - g) * t + h, a[1] + (b[1] - a[1]) * t];
  const board = (t, T, h, H, tone, light = 1) => quad(at(t, h), at(T, h), at(T, H), at(t, H), tone, light);
  if (kind === 0) {
    box(a[0], g - .3, a[1], .07, 1.9, .07, 0x8f928c);
    if (detail) for (const h of low ? [1.5] : [.35, .75, 1.15, 1.55]) board(0, 1, h - .011, h + .011, 0x84877f);
    if (fine) for (let k = 0; k < 7; k++) for (const [t, T] of [[k / 7, (k + 1) / 7], [(k + 1) / 7, k / 7]])
      quad(at(t, .1), at(t + .006, .1), at(T + .006, 1.52), at(T, 1.52), 0x9a9d95)
  } else if (kind === 1) {
    const h = 1.35 + .3 * luck;
    board(0, 1, -.2, h, luck < .5 ? 0xa8935c : 0x968250, .92);
    if (fine) for (let k = 0; k < 9; k++) { const t = (k + .5) / 9; quad(at(t - .012, -.1), at(t + .012, -.1), at(t + .02, h + .22 * hash2(n, k)), at(t, h + .22 * hash2(n, k)), k % 2 ? 0xc4ae74 : 0x7d6a3e) }
    if (detail) board(0, 1, h * .6, h * .6 + .06, 0x6f5f3c)
  } else if (kind === 2) {
    box(a[0], g - .3, a[1], .1, 1.75, .1, 0x7a654a);
    const tone = [0x6f8c86, 0xa8a08c, 0x8a5b3e, 0x4f6d7a, 0xb0aa98, 0x75603f][floor(luck * 6)], h = 1.1 + .45 * hash2(n, 8);
    board(.03, .97, -.15, h, tone, .95);
    if (fine) { board(.12, .88, .2, .25, 0x4a4438); board(.12, .88, h - .25, h - .2, 0x4a4438) }
  } else if (kind === 3) {
    const h = 1.15 + (luck < .2 ? -.5 : 0), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .11, nz = (b[0] - a[0]) / l * .11;
    const p = (t, y, s) => { const q = at(t, y); return [q[0] + nx * s, q[1], q[2] + nz * s] };
    for (const s of [-1, 1]) {
      quad(p(0, -.4, s), p(1, -.4, s), p(1, .28, s), p(0, .28, s), 0xa7977d, s > 0 ? .95 : .8);
      quad(p(0, .28, s), p(1, .28, s), p(1, h, s), p(0, h, s), luck < .35 ? 0xb0714f : 0xe2dbcb, s > 0 ? 1 : .84)
    }
    quad(p(0, h, -1.3), p(1, h, -1.3), p(1, h, 1.3), p(0, h, 1.3), luck < .35 ? 0xa06247 : 0xcfc6b3, 1.08)
  } else if (kind === 4) {
    const tone = [0x7d9296, 0x8f9a8c, 0xa9aba4][floor(hash2(floor(n / 9), 4) * 3)], ribs = fine ? 7 : 1;
    for (let k = 0; k < ribs; k++) { board(k / ribs, (k + .55) / ribs, -.1, 1.95, tone, 1); if (ribs > 1) board((k + .55) / ribs, (k + 1) / ribs, -.1, 1.95, tone, .8) }
    if (ribs === 1) board(.55, 1, -.1, 1.95, tone, .8);
    if (detail) board(0, 1, 1.9, 1.98, 0x5f6763)
  } else {
    const m = at(.5, 0);
    if (luck < .72) pricklyPear(m[0], m[1], m[2], .95 + .7 * luck, detail); else agave(m[0], m[1], m[2], .9, detail)
  }
}

function hut(o, s, t, w, d, h, tone) {
  const [x, z] = o.P(s, t), y = o.g(s, t);
  box(x, y - .5, z, w, h + .5, d, tone, o.a);
  box(x, y + h, z, w + .4, .09, d + .4, 0x9a8f80, o.a);
  const q = o.P(s, t + d / 2 + .03);
  if (o.detail) box(q[0], y - .1, q[1], .85, 1.8, .06, 0x5d6f68, o.a)
}
function drum(o, s, t, tone) {
  const [x, z] = o.P(s, t);
  cylinder(x, z, o.g(s, t) - .1, .31, 1, tone, o.detail && !low && !tier ? 10 : 6)
}

function allotment(o) {
  const { P, W, D, own, detail, g } = o, seed = floor(own * 999), beds = 5;
  onPlot(o, c => {
    c.fillStyle = '#7a6044'; c.fillRect(-W + .6, -D + .6, 2 * W - 1.2, 2 * D - 1.2);
    for (let k = 0; k < beds; k++) {
      const t = -D + 1.7 + k * (2 * D - 3) / beds;
      c.fillStyle = '#5b4631'; c.fillRect(-W + 1, t, 2 * W - 5.4, .95);
      c.fillStyle = '#96795560'; c.fillRect(-W + 1, t + 1.05, 2 * W - 5.4, .5)
    }
  });
  for (let k = 0; k < beds; k++) {
    const crop = floor(hash2(seed, k) * 5), t = -D + 2.15 + k * (2 * D - 3) / beds;
    if (crop === 4) continue; // fallow
    for (let s = -W + 1.4; s < W - 4.6; s += detail ? crop === 1 ? 1.15 : .8 : 1.8) {
      const [x, z] = P(s, t), y = g(s, t);
      if (crop === 1) { // beans on crossed canes
        spray(x, y, z, .55, 1.55, o.a, 13, .9);
        if (detail && !low && !tier) for (const q of [-.3, .3]) quad([x + q * cos(o.a) - .02, y, z + q * sin(o.a)], [x + q * cos(o.a) + .02, y, z + q * sin(o.a)], [x + .02, y + 1.8, z], [x - .02, y + 1.8, z], 0xb39c62)
      } else shrub(x, y - .05, z, crop === 0 ? .32 : .42, crop === 2 ? .6 : .36, false)
    }
  }
  hut(o, W - 2, -D + 2, 2.4, 2.1, 2, [0x8c9a90, 0xa88a62, 0x94785c, 0xb6b3a6][seed % 4]);
  drum(o, W - 2.4, .6, 0x2f6b94);
  if (detail) { drum(o, W - 1.6, .9, 0x2f6b94); const [x, z] = P(W - 1.8, D - 2); wildOlive(x, z, 3.2, elevation(x, z), detail) }
  enclosure(o, seed % 3, 2)
}

function rubble(o) {
  const { P, W, D, own, detail, g } = o, seed = floor(own * 999);
  onPlot(o, c => { smear(c, '#a6916b', W * 1.7, D * 1.7, 9, seed); smear(c, '#97825f', W, D, 6, seed + 3) });
  const heaps = [[-3.4, -1, 2.1, 1.15], [-.6, 1.4, 1.7, .85], [-5, 2.2, 1.3, .6]];
  heaps.forEach(([s, t, r, h], i) => {
    const y = g(s, t) - .1, n = detail ? 9 : 6, tone = [0xa99b86, 0xb08a70, 0x9d9788][(seed + i) % 3], ring = [];
    for (let k = 0; k < n; k++) { const b = k * 2 * PI / n, q = r * (.8 + .4 * hash2(seed + i, k)); ring.push([q * cos(b), q * sin(b), b]) }
    const top = P(s + .2, t - .1);
    for (let k = 0; k < n; k++) {
      const [e, f, b] = ring[k], [E, F] = ring[(k + 1) % n], light = .84 + .22 * cos(b + o.a - .7), G = [P(s + e, t + f), P(s + E, t + F), P(s + e * .5, t + f * .5), P(s + E * .5, t + F * .5)];
      const lo = (q, d) => [q[0], y + d, q[1]];
      quad(lo(G[0], -.3), lo(G[1], -.3), lo(G[3], h * .66), lo(G[2], h * .66), tone, light);
      tri(lo(G[2], h * .66), lo(G[3], h * .66), lo(top, h), tone, light * 1.1)
    }
    if (detail) for (let k = 0; k < (low ? 5 : 13); k++) {
      const b = hash2(k, seed + i) * 6.28, q = r * (.35 + .95 * hash2(seed + i, k + 9)), [x, z] = P(s + q * cos(b), t + q * sin(b));
      const up = max(0, h * (1 - q / r)) * .9, size = .16 + .34 * hash2(k, i);
      box(x, y + up, z, size * 1.5, size * .8, size, [0xb5613f, 0xc3bcae, 0x8d8a83, 0xdcd3c0, 0x7a4a36][k % 5], b)
    }
  });
  // A yellow or green skip half full, waiting for its lorry.
  const [x, z] = P(3.4, -1.4), y = g(3.4, -1.4), tone = [0xc79a2e, 0x55725a, 0x9a4a35][seed % 3];
  const p = (s, t, h) => { const q = P(3.4 + s, -1.4 + t); return [q[0], y + h, q[1]] };
  for (const [e, f, E, F, light] of [[-1.6, .85, 1.6, .85, 1], [1.6, -.85, -1.6, -.85, .78], [1.6, .85, 1.6, -.85, .9], [-1.6, -.85, -1.6, .85, .84]])
    quad(p(e * .72, f, .1), p(E * .72, F, .1), p(E, F * 1.06, 1.25), p(e, f * 1.06, 1.25), tone, light);
  quad(p(-1.5, .85, 1), p(1.5, .85, 1), p(1.5, -.85, 1.12), p(-1.5, -.85, 1.12), 0x9b8d78);
  if (o.fresh) solidBox(x, z, 3.1, 1.8, o.a, 'wall');
  if (!detail) return;
  for (let k = 0; k < 4; k++) { const [X, Z] = P(3.8, 2.6); box(X, g(3.8, 2.6) + k * .15, Z, 1.2, .11, .95, 0xa4814f, o.a + .06 * k) }
  for (let k = 0; k < 9; k++) { const q = P(-W + hash2(k, seed) * 2 * W, -D + hash2(seed, k) * 2 * D); weeds(q[0], elevation(...q), q[1], .5 + .4 * hash2(k, 2)) }
}

// A house stopped at its first storey: slab, pillars, starter bars.
function shell(o) {
  const { P, W, D, own, detail, foot, top, fresh } = o, seed = floor(own * 999), w = W - 1.6, d = D - 1.4, y = top + .15, h = 2.9;
  onPlot(o, c => smear(c, '#ab9670', W * 1.8, D * 1.8, 8, seed));
  box(o.x, foot - .4, o.z, 2 * w, y - foot + .4, 2 * d, 0xaaa69b, o.a);
  box(o.x, y + h, o.z, 2 * w + .5, .28, 2 * d + .5, 0xb6b2a7, o.a);
  for (const s of [-1, 0, 1]) for (const t of [-1, 1]) {
    const [x, z] = P(s * (w - .25), t * (d - .25));
    box(x, y, z, .32, h, .32, 0xa29e93, o.a);
    box(x, y + h + .28, z, .3, .35, .3, 0xa29e93, o.a);
    if (detail && !low && !tier) for (const [e, f] of [[-.1, -.1], [.1, -.1], [.1, .1], [-.1, .1]]) box(x + e, y + h + .6, z + f, .02, .75, .02, 0x7d4a30)
  }
  // Two walls were begun in hollow brick.
  const wall = (s, t, S, T, H) => { const a = P(s, t), b = P(S, T); for (const q of [0, .12]) quad([a[0] + q, y, a[1] + q], [b[0] + q, y, b[1] + q], [b[0] + q, y + H * .8, b[1] + q], [a[0] + q, y + H, a[1] + q], 0xb8704c, q ? .8 : 1) };
  wall(-w + .4, -d + .2, -.2, -d + .2, h); wall(w - .2, -d + .4, w - .2, d - .5, 1.5);
  if (detail) {
    for (let k = 0; k < 3; k++) { const [x, z] = P(1.2 + k * .5, d + .9); box(x, elevation(x, z), z, .42, .5 + .2 * (k % 2), .42, 0xb8704c, o.a) }
    const [x, z] = P(-w - .5, d + .6); boulder(x, elevation(x, z), z, .8, detail)
  }
  if (fresh) solidBox(o.x, o.z, 2 * w, 2 * d, o.a, 'wall')
}

// Wire, a lean-to and a bathtub as a trough.
function paddock(o) {
  const { P, W, D, own, detail, g } = o, seed = floor(own * 999);
  onPlot(o, c => { smear(c, '#a58e67', W * 1.6, D * 1.6, 9, seed); c.translate(W * .45, -D * .4); smear(c, '#8f7a58', 6, 5, 5, seed) });
  const y = g(W - 2.6, -D + 2), post = (s, t, h) => { const [x, z] = P(s, t); box(x, g(s, t) - .3, z, .12, h + .3 + y - g(s, t), .12, 0x7a654a) };
  for (const s of [W - 4.6, W - .7]) { post(s, -D + .8, 2.3); post(s, -D + 3.4, 1.9) }
  const A = P(W - 4.9, -D + .5), B = P(W - .4, -D + .5), E = P(W - .4, -D + 3.8), F = P(W - 4.9, -D + 3.8);
  quad([A[0], y + 2.36, A[1]], [B[0], y + 2.36, B[1]], [E[0], y + 1.9, E[1]], [F[0], y + 1.9, F[1]], 0x8d938c);
  quad([A[0], y - .3, A[1]], [B[0], y - .3, B[1]], [B[0], y + 2.3, B[1]], [A[0], y + 2.3, A[1]], 0x8a7452, .85);
  const [x, z] = P(1.5, -D + 1.6);
  box(x, elevation(x, z), z, 1.6, .55, .72, 0xe6e2d6, o.a);
  box(x, elevation(x, z) + .55, z, 1.36, .02, .5, 0x4d6f78, o.a);
  if (detail) for (let k = 0; k < 3; k++) { const q = P(W - 3.8 + k * 1.1, -D + 1.5); box(q[0], elevation(...q), q[1], 1, .48, .55, 0xc2a35c, o.a) }
  enclosure(o, 0, 2)
}

function pitch(o) {
  const { P, W, D, own, detail, g } = o, seed = floor(own * 999);
  onPlot(o, c => {
    smear(c, '#b79f75', W * 2, D * 2, 12, seed);
    for (const s of [-1, 1]) { c.save(); c.translate(s * (W - 2), 0); smear(c, '#c1a87c', 6, 6, 5, seed + s); c.restore() }
    c.strokeStyle = '#e4dcc870'; c.lineWidth = .1; c.setLineDash([2.2, .7]);
    c.beginPath(); c.moveTo(0, -D + 1.6); c.lineTo(0, D - 1.6); c.moveTo(2, 0); c.arc(0, 0, 2, 0, 2 * PI); c.stroke()
  });
  for (const s of [-1, 1]) {
    const tone = 0xdedcd2, S = s * (W - .9), a = P(S, -1.5), b = P(S, 1.5), y = max(elevation(...a), elevation(...b));
    for (const q of [a, b]) { box(q[0], elevation(...q) - .2, q[1], .09, y - elevation(...q) + 2.2, .09, tone, o.a); if (o.fresh) solidCircle(q[0], q[1], .1) }
    const m = P(S, 0); box(m[0], y + 1.95, m[1], .09, .09, 3.09, tone, o.a)
  }
  // Half-buried tyres for a stand.
  if (detail) for (let k = 0; k < 6; k++) { const [x, z] = P(-4 + k * 1.5, D - .3); cylinder(x, z, elevation(x, z) - .06, .34, .3, k % 3 ? 0x33363a : 0xc9c2b0, low ? 6 : 10) }
}

// Feet wear a line across open ground wherever no wall follows the lattice.
function* shortCuts(c, gx, gz, free) {
  const i0 = floor(gx / FIELD) - 2, j0 = floor(gz / FIELD) - 2;
  for (let i = i0; i < i0 + 5; i++) for (let j = j0; j < j0 + 5; j++) for (const [u, v] of [[1, 0], [0, 1]]) {
    const luck = hash2(i * 2 + u, j * 2 + v + 11);
    if (luck < .42 || luck > .74) continue;
    yield 'cuts';
    const [x, z] = corner(i, j), [X, Z] = corner(i + u, j + v), n = Math.round(hypot(X - x, Z - z) / .8), bend = (hash2(i, j + 7) - .5) * 40;
    const l = hypot(X - x, Z - z), nx = -(Z - z) / l, nz = (X - x) / l;
    for (let k = 0; k <= n; k++) {
      const t = k / n, w = bend * sin(t * PI) + 1.7 * sin(t * 23 + i) * sin(t * PI), px = x + (X - x) * t + nx * w, pz = z + (Z - z) * t + nz * w;
      if (px < gx || pz < gz || px >= gx + 120 || pz >= gz + 120 || !free(px, pz)) continue;
      c.fillStyle = '#b39b7238'; c.beginPath(); c.arc(px, pz, 1.15 + .3 * hash2(k, i), 0, 2 * PI); c.fill();
      c.fillStyle = '#b59e76'; c.beginPath(); c.arc(px, pz, .5 + .18 * hash2(i, k), 0, 2 * PI); c.fill()
    }
  }
}

// Fences between the pavement of a street and the empty ground behind it.
let frontage = null;
function* streetFences(gx, gz, detail, free, fresh) {
  if (!plotTowns(gx, gz)) return;
  if (!frontage) {
    frontage = new Map();
    for (const s of segments) {
      if (s.route.structure || s.route.highwayRef && !s.route.urban || s.d < 9 || !inTown(s.x, s.z)) continue;
      const seen = new Set();
      for (let t = 0; t <= s.d; t += 20) seen.add(key(s.x + (s.X - s.x) * t / s.d, s.z + (s.Z - s.z) * t / s.d));
      seen.add(key(s.X, s.Z));
      for (const id of seen) { if (!frontage.has(id)) frontage.set(id, []); frontage.get(id).push(s) }
    }
  }
  const near = new Set();
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of frontage.get(key(gx + 60 + i * 120, gz + 60 + j * 120)) || []) near.add(s);
  const spans = [];
  let count = 0;
  for (const s of near) for (const side of [-1, 1]) {
    if (++count % 4 === 0) yield 'fences';
    const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d, n = floor((s.d - 1) / 2.4), rows = [];
    for (let k = 0; k < n; k++) {
      // One owner and one kind of fence for every thirty metres or so.
      const plot = floor(k / 12), luck = hash2(s.x * .13 + plot * 7.7 + side, s.z * .17);
      if (luck > .58 || hash2(k + s.x, s.z + side) < .07) continue;
      const gap = s.w / 2 + 3.5, t = .5 + k * 2.4;
      const a = [s.x + u * t - v * side * gap, s.z + v * t + u * side * gap], b = [a[0] + u * 2.4, a[1] + v * 2.4];
      if (a[0] < gx || a[0] >= gx + 120 || a[1] < gz || a[1] >= gz + 120) continue;
      const land = landAt(a[0] - v * side * 5, a[1] + u * side * 5);
      if (hub.noPlots?.(...a) || land.hard > .3 || elevation(...a) < 2 || abs(elevation(...a) - elevation(...b)) > 1.1) continue;
      if (![0, 3, 6].every(d => free(a[0] - v * side * d, a[1] + u * side * d) && free(b[0] - v * side * d, b[1] + u * side * d))) continue;
      if (!clearOfRoads(...a, 2.4) || !clearOfRoads(...b, 2.4) || blockedAt(...a, .8) || blockedAt(...b, .8)) continue;
      const kind = luck < .2 ? 0 : luck < .33 ? 3 : luck < .4 ? 4 : luck < .5 ? 5 : 1;
      if (kind === 5 && k % 2) continue;
      rows.push([k, a, b, kind, plot])
    }
    // A lone panel explains nothing.
    for (const row of rows) if (rows.filter(q => q[4] === row[4]).length > 3) spans.push(row)
  }
  for (const [k, a, b, kind] of spans) {
    fencePanel(a, b, kind, k, detail);
    if (++count % 16 === 0) yield 'panels';
    if (fresh && kind !== 5) laid.push([...a, ...b])
  }
}

function palmAt(x, z, h, y) {
  const first = hub.fronts.length;
  palm(x, z, h);
  for (let i = first + 1; i < hub.fronts.length; i += 3) hub.fronts[i] += y
}

// Field boundaries follow a warped lattice: dry-stone walls on the slopes,
// post-and-wire fences around the plots near town. Many have fallen gaps.
function* boundaries(gx, gz, detail, free, fresh) {
  const i0 = floor(gx / FIELD) - 2, j0 = floor(gz / FIELD) - 2;
  for (let i = i0; i < i0 + 5; i++) for (let j = j0; j < j0 + 5; j++) for (const [u, v] of [[1, 0], [0, 1]]) {
    if (hash2(i * 2 + u, j * 2 + v + 11) > .4) continue;
    const [x, z] = corner(i, j), [X, Z] = corner(i + u, j + v), d = hypot(X - x, Z - z), mid = landAt((x + X) / 2, (z + Z) / 2);
    if (mid.hard > .3) continue;
    yield 'walls';
    const stone = mid.tone < .72 && mid.garden < .3 && hash2(i, j + 3) < .72;
    const steps = Math.round(d / 3), du = (X - x) / steps, dv = (Z - z) / steps, l = hypot(du, dv), nx = dv / l, nz = -du / l;
    const bend = (hash2(i + 9, j) - .5) * 14, at = k => {
      const t = k / steps, w = bend * sin(t * PI) + 1.4 * sin(t * 19 + i) * sin(t * PI);
      return [x + du * k + nx * w, z + dv * k + nz * w]
    };
    for (let k = 0; k < steps; k++) {
      const a = at(k), b = at(k + 1), ruin = hash2(k + i * 31, j * 17 + u);
      if (a[0] < gx || a[0] >= gx + 120 || a[1] < gz || a[1] >= gz + 120) continue;
      if (ruin < .13 || !free(a[0], a[1], 1.4) || !clearOfRoads(a[0], a[1], 3.2) || !clearOfRoads(b[0], b[1], 3.2) ||
        blockedAt(a[0], a[1], .4) || blockedAt(b[0], b[1], .4)) continue;
      const g = elevation(...a), G = elevation(...b);
      if (g < 1.5 || abs(G - g) > 2.2) continue;
      if (stone) {
        stoneWall(a, b, g, G, nx, nz, k + i * 50 + j * 7, detail, ruin);
        if (fresh) laid.push([...a, ...b])
      } else {
        box(a[0], g - .3, a[1], .1, 1.55, .1, 0x9c9686, k);
        if (detail && !low && !tier) for (const h of [.4, .78, 1.14])
          quad([a[0], g + h - .012, a[1]], [b[0], G + h - .012, b[1]], [b[0], G + h + .012, b[1]], [a[0], g + h + .012, a[1]], 0x77756c)
      }
    }
  }
  // Solid only once the whole cell is laid: neighbours would block each other.
  for (const p of laid) localObstacle(p);
  laid.length = 0
}
const laid = [];

function stoneWall(a, b, g, G, nx, nz, n, detail, ruin) {
  const fine = detail && !low && !tier, cols = fine ? 4 : 1, rows = fine ? 2 : 1;
  const crest = t => .74 + .2 * hash2(n * 4 + t * 4, 5) - (ruin < .24 ? .34 : 0), tones = [0x9d947f, 0x8c8471, 0xa89f8a, 0x7e7767];
  const p = (t, y, s, w) => [a[0] + (b[0] - a[0]) * t + nx * s * w, g + (G - g) * t + y, a[1] + (b[1] - a[1]) * t + nz * s * w];
  for (let k = 0; k < cols; k++) {
    const t = k / cols, q = (k + 1) / cols, h = crest(t), H = crest(q);
    for (const s of [-1, 1]) for (let m = 0; m < rows; m++) {
      const lo = m / rows, hi = (m + 1) / rows, shift = m && fine ? .09 : 0, tone = tones[floor(hash2(n * 9 + k, m * 3 + s) * 4)];
      const f = k ? t + shift : 0, e = k < cols - 1 ? q + shift : 1, base = m ? 0 : -.35;
      quad(p(f, h * lo + base, s, .3 - .08 * lo), p(e, H * lo + base, s, .3 - .08 * lo), p(e, H * hi, s, .3 - .08 * hi), p(f, h * hi, s, .3 - .08 * hi),
        tone, (s > 0 ? 1 : .82) * (m ? 1.04 : .86))
    }
    quad(p(t, h, -1, .22), p(t, h, 1, .22), p(q, H, 1, .22), p(q, H, -1, .22), tones[abs(n + k) & 3], 1.14)
  }
}

// ------------------------------------------------------------- billboards
// Every brand is invented. All the boards share one sheet and one mesh.
let billboards = null;
function boardSheet() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const text = (s, x, y, font, color, align = 'left') => {
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, y, 490)
  };
  const fill = (color, ...r) => { c.fillStyle = color; c.fillRect(...r) };
  const round = (color, x, y, r, from = 0, to = 2 * PI) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, from, to); c.fill() };
  const ads = [
    () => { // fizzy drink
      fill('#e8b23a', 0, 0, 512, 170);
      c.fillStyle = '#c9502f';
      for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(420, 200); c.arc(420, 200, 420, 3.1 + i * .18, 3.19 + i * .18); c.fill() }
      fill('#f4ead2', 398, 34, 44, 128);
      fill('#f4ead2', 409, 8, 22, 30);
      fill('#1f5f63', 398, 78, 44, 44);
      text('Tarambana', 22, 84, 'italic bold 66px Georgia', '#173f45');
      text('La gaseosa que despeina', 26, 132, '27px Arial', '#173f45')
    },
    () => { // mattresses
      fill('#1d4d5c', 0, 0, 512, 170);
      round('#f1e7cf', 436, 58, 38);
      round('#1d4d5c', 420, 48, 34);
      fill('#d98a4b', 330, 118, 160, 26);
      text('SIESTÓN', 24, 86, 'bold 70px Arial', '#f1e7cf');
      text('Colchones para quien no madruga', 26, 134, '19px Arial', '#e6b98c')
    },
    () => { // tinned fish
      fill('#efe6d2', 0, 0, 512, 170);
      fill('#b8432f', 0, 0, 512, 16);
      fill('#b8432f', 0, 154, 512, 16);
      for (let i = 0; i < 4; i++) {
        const y = 48 + i * 26;
        c.fillStyle = i % 2 ? '#5c7f8a' : '#31596a';
        c.beginPath(); c.ellipse(408, y, 66, 10, 0, 0, 2 * PI); c.fill();
        c.beginPath(); c.moveTo(466, y); c.lineTo(492, y - 11); c.lineTo(492, y + 11); c.fill()
      }
      text('Doña Escama', 22, 84, 'bold 43px Georgia', '#b8432f');
      text('Conservas de barrio', 24, 126, '28px Georgia', '#31596a')
    },
    () => { // garage
      fill('#2b2b2a', 0, 0, 512, 170);
      c.fillStyle = '#e8b23a';
      for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 64, 170); c.lineTo(i * 64 + 32, 170); c.lineTo(i * 64 + 52, 146); c.lineTo(i * 64 + 20, 146); c.fill() }
      text('TALLERES SALMUERA', 256, 74, 'bold 43px Arial', '#f4ead2', 'center');
      text('Si anda, lo paramos', 256, 120, 'italic 30px Arial', '#e8b23a', 'center')
    },
    () => { // sun cream
      fill('#e9d3b0', 0, 0, 512, 170);
      round('#d9683a', 424, 118, 62);
      fill('#3f8f8b', 0, 118, 512, 52);
      text('Lagarta', 22, 82, 'italic bold 72px Georgia', '#a8412a');
      text('Crema solar · Vuelta y vuelta', 24, 154, '26px Arial', '#f6efe0')
    },
    () => { // removals
      fill('#a63d2f', 0, 0, 512, 170);
      fill('#f1e7cf', 346, 52, 104, 66);
      fill('#f1e7cf', 454, 76, 38, 42);
      for (const X of [374, 424, 472]) round('#26221f', X, 122, 13);
      text('El Bártulo', 22, 82, 'bold 60px Arial', '#f1e7cf');
      text('Mudanzas a lo grande', 24, 128, '28px Arial', '#efc48e')
    }
  ];
  ads.forEach((draw, i) => {
    c.save();
    c.translate(i % 2 * 512, floor(i / 2) * 170);
    c.beginPath();
    c.rect(0, 0, 512, 170);
    c.clip();
    draw();
    // Rain streaks, faded paper and the seams between the pasted sheets.
    for (let k = 0; k < 70; k++) fill(k % 3 ? '#3a302010' : '#ffffff12', hash2(k, i) * 512, 0, 1 + hash2(i, k) * 5, 60 + 110 * hash2(k, k));
    for (let k = 1; k < 4; k++) fill('#00000026', k * 128, 0, 1.5, 170);
    c.restore()
  });
  fill('#59605f', 0, 512, 1024, 512);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex
}

// Sites are fixed when the city loads, so their legs can be solid.
const boardSites = [];
for (const s of segments) {
  if (s.z > 10200 || s.w < 9 || s.d < 46 || s.route.structure || !inTown(s.x, s.z)) continue; // the adverts are Spanish
  const u = (s.X - s.x) / s.d, v = (s.Z - s.z) / s.d;
  for (const side of hash2(s.x, s.z) < .5 ? [-1, 1] : [1, -1]) {
    const t = s.d * (.3 + .4 * hash2(s.z, s.x)), gap = s.w / 2 + 8.5;
    const x = s.x + u * t - v * side * gap, z = s.z + v * t + u * side * gap, land = landAt(x, z);
    if (land.hard > .25 || land.garden > .3 || elevation(x, z) < 2 || !clearOfRoads(x, z, 5.5) || blockedAt(x, z, 6)) continue;
    if (abs(elevation(x, z) - elevation(s.x + u * t, s.z + v * t)) > 2.6) continue;
    if (boardSites.some(b => hypot(b.x - x, b.z - z) < 430)) continue;
    // Across the road, turned a little so that it faces the carriageway.
    boardSites.push({ x, z, a: atan2(v, u) + PI / 2 + side * .5, ad: floor(hash2(x, z + 5) * 6) });
    break
  }
}
for (const { x, z, a } of boardSites)
  for (const k of [-2.7, 2.7]) solidBox(x + cos(a) * k, z + sin(a) * k, .3, .3, a, 'post');

function buildBillboards() {
  if (billboards) return;
  const p = [], uv = [], shade = [], index = [];
  const face = (a, b, c, d, u0, v0, u1, v1, f) => {
    const i = p.length / 3;
    p.push(...a, ...b, ...c, ...d);
    uv.push(u0, v1, u1, v1, u1, v0, u0, v0);
    for (let k = 0; k < 12; k++) shade.push(f);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  };
  for (const { x, z, a, ad } of boardSites) {
    if (hub.keepClear?.(x, z) || hub.principe?.inZone?.(x, z)) continue;
    const g = elevation(x, z), c = cos(a), s = sin(a);
    const at = (u, y, w) => [x + u * c - w * s, g + y, z + u * s + w * c];
    const slab = (u0, u1, y0, y1, w0, w1) => {
      for (const [q, r, f] of [[[u0, w1], [u1, w1], 1], [[u1, w1], [u1, w0], .8], [[u1, w0], [u0, w0], .66], [[u0, w0], [u0, w1], .74]])
        face(at(q[0], y0, q[1]), at(r[0], y0, r[1]), at(r[0], y1, r[1]), at(q[0], y1, q[1]), .2, .7, .3, .8, f);
      face(at(u0, y1, w1), at(u1, y1, w1), at(u1, y1, w0), at(u0, y1, w0), .2, .7, .3, .8, 1.1)
    };
    for (const u of [-2.7, 2.7]) slab(u - .12, u + .12, -1.2, 5.9, -.3, -.2);
    slab(-4.62, 4.62, 2.9, 6.05, -.2, -.02);
    // Printed on both faces, for either direction of traffic.
    const U = ad % 2 / 2, V = floor(ad / 2) * 170 / 1024;
    face(at(-4.5, 3, 0), at(4.5, 3, 0), at(4.5, 5.98, 0), at(-4.5, 5.98, 0), U + .002, V + .002, U + .498, V + .164, 1.05);
    face(at(4.5, 3, -.32), at(-4.5, 3, -.32), at(-4.5, 5.98, -.32), at(4.5, 5.98, -.32), U + .002, V + .002, U + .498, V + .164, 1.05)
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
  g.setIndex(index);
  billboards = new T.Mesh(g, hub.lightMaterial(new T.MeshBasicMaterial({ map: boardSheet(), vertexColors: true, side: T.DoubleSide }), 'objects'));
  billboards.frustumCulled = false;
  billboards.matrixAutoUpdate = false;
  billboards.userData.sites = boardSites;
  scene.add(billboards)
}

matchHills(hillMaterial);
matchHills([].concat(horizon.material)[0]);

export { bayTown, scannedLeaves, branchTile, fanLeaf, plantAtlas, plantFaces, foliage, leafQuad, freshTrees, paintTreeWells, stem, spray, tuft, shrub, grove, fanPalm, palm, stonePine, wildOlive, corkOak, oleander, cane, palmetto, agave, pricklyPear, boulder, blockedAt, clearOfRoads, plantLand, plantSteps };
