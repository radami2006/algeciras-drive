import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{A as t,O as n,c as r,f as i,k as a}from"./algeciras-drive-WigP9QlM.js";import{T as o,d as s,f as c,h as l,n as u,r as d,u as f,v as p,y as m}from"./network-Bz0WP2QI.js";import{n as h,t as g}from"./photography-CrEG1tF_.js";import{n as _,r as ee,s as v}from"./graphics-CHMA7nBR.js";import{C as y,T as b,b as x,h as S,k as te,t as C}from"./world-zSVUbB8Q.js";import{c as w,h as T,u as E}from"./vegetation-BMUVALeB.js";import{c as D,d as O,i as k,l as A,n as ne,o as j,p as M,r as N,s as P,u as F}from"./barrios-FSUKcj3J.js";function I(){let e=document.createElement(`canvas`);e.width=2048,e.height=1024;let t=e.getContext(`2d`),n=1936,r=()=>(n=Math.imul(n,1664525)+0x3c6ef35f>>>0)/4294967296,i=(e,n,r,i,a)=>{t.fillStyle=a,t.fillRect(e,n,r,i)},a=(e,n,r,a,o,s,c=!1)=>{let l=t.createLinearGradient(e,n,e+(c?r:0),n+(c?0:a));l.addColorStop(0,o),l.addColorStop(1,s),i(e,n,r,a,l)},o=(e,n,r,i,a,o,s=`bold`)=>{t.fillStyle=o,t.font=s+` `+a+`px Arial`,t.textAlign=`center`,t.fillText(e,n,r,i)},c=(e,n=!1)=>{i(0,0,256,256,e),t.save(),t.globalAlpha=n?.34:.44,t.globalCompositeOperation=n?`source-over`:`multiply`,t.drawImage(h.masonry[+!!n],0,0,256,256),t.restore()},l=(e,t,n,o,s,c=`#e9e9df`,l=.64)=>{i(e-5,t-5,n+10,o+13,`#392d25a8`),i(e-3,t-3,n+6,o+6,`#383432`);for(let l=0;l<s;l++){let u=e+n*l/s,d=n/s;if(a(u,t,d,o,`#192127`,`#698392`),r()<.51){let e=r()*d;for(let n=0;n<e;n+=3)i(u+n,t,3,o,`rgba(204,199,179,`+(.18+.33*r())+`)`)}i(u+1,t+2,4,o,`#1a1b1a`),i(u-1,t,4,o,c),i(u+d-1,t,3,o,c)}l&&(i(e,t+o*l+1,n,5,`#354040`),i(e,t+o*l,n,3,c)),i(e,t,n,4,c),i(e,t+o-4,n,4,c),i(e-7,t+o+1,n+14,4,`#e4dfd4`),a(e,t,n,21,`#30261fc5`,`#28232200`)};for(let e=80;e<112;e++){if(t.save(),t.translate(e%8*256,s((e-80)/8)*256),t.beginPath(),t.rect(0,0,256,256),t.clip(),e===80||e===81){let t=e===81;c(t?`#a7a49f`:`#e5e6e3`);for(let e=0;e<(t?12200:3100);e++)i(256*r(),256*r(),2.8*r(),1+1.6*r(),r()<.5?`#1b1c2221`:`#f5f4ed36`);for(let e=0;e<256;e+=t?128:64)for(let n=0;n<256;n+=t?128:64){let o=t?128:64;i(n,e,o,o,`rgba(73,68,61,`+r()*.08+`)`),i(n,e,o,1.2,`#4e4e504f`),i(n,e,1.2,o,`#464a5043`),i(n,e+1,o,1,`#ffffff36`),a(n+2,e+1,5,o*.48,`#433f3215`,`#433f3200`)}}else if(e===82||e===83){a(0,0,256,256,e===82?`#102f49`:`#172526`,e===82?`#1a5067`:`#2c4951`);for(let e=0;e<256;e+=128)i(e,0,5,256,`#15212a`),i(e+4,0,1,256,`#4a666b`),i(e+5,8,120,241,e?`#40647215`:`#0000000f`);for(let e=0;e<256;e+=128)i(0,e,256,6,`#15262e`),i(0,e+6,256,1,`#567078`),a(0,e+7,256,11,`#0f0d115c`,`#00000000`)}else if(e>=84&&e<=87){let t=e===84||e===86;if(a(0,0,256,256,`#151c1f`,`#3e5a62`),i(5,11,246,224,t?`#174a58`:`#8ca5a7`),e===84)a(0,16,256,159,`#0c2f3a97`,`#2f7f9218`),o(`ropa`,72,112,90,40,`#f0c25a`),o(`de mar`,128,160,220,56,`#f7eed8`),o(`ALMAZARÁN`,190,220,100,13,`#f0c25a`);else if(e===86)a(3,10,248,219,`#0c2f3a80`,`#e0a93a49`,!0),o(`taller de`,82,92,90,20,`#f7eed8`),o(`velas`,128,160,200,70,`#f0c25a`),o(`telas y lonas a medida`,128,184,180,12,`#f7eed8`);else{for(let e=0;e<10;e++){let t=20+e*23,n=37+r()*40;i(t,n,14,129-n,e%3?`#32474b55`:`#eee5ce39`)}a(6,11,244,208,`#6899a947`,`#ffffff35`),e===85?(i(88,98,80,57,`#e0a93a`),o(`novedad`,128,132,70,17,`#174a58`)):o(`ALMAZARÁN`,126,149,194,28,`#f0c25a`),i(6,185,244,35,`#3452582f`)}for(let e of[19,83,171,235])i(e-6,12,12,2,`#ffebc5`),a(e-8,12,16,25,`#fff2ba6c`,`#fff4b500`);i(0,0,256,7,`#121e22`),i(0,235,256,5,`#101f25`),i(0,240,256,16,`#837e73`),i(126,0,2,236,`#212321a1`),i(128,0,1,236,`#e4f3ef88`),i(0,46,256,2,`#e2e8de45`),a(0,8,256,49,`#090e13a4`,`#04080b00`)}else if(e===88){i(0,0,256,256,`#192525`);for(let e=0;e<256;e+=8)a(0,e,256,5,`#556261`,`#27302d`);for(let e=0;e<256;e+=64)i(e,0,4,256,`#161b19`)}else if(e===89||e===90){c(`#aaa69d`),i(22,17,214,224,`#423f38`),i(25,20,208,218,`#d4d1c6`),a(30,25,198,208,e===89?`#8e6760`:`#8ab3b3`,e===89?`#382124`:`#1a444c`);for(let e=0;e<5;e++)t.beginPath(),t.ellipse(70+32*e,207-16*e,28,93,-1.03+e*.6,0,2*u),t.fillStyle=e%2?`#f0d9b866`:`#76806885`,t.fill();o(e===89?`MODA`:`HOGAR`,127,79,163,37,`#f4f0e5`),o(`ALMAZARÁN`,127,216,113,15,`#f0c25a`)}else if(e===91){a(0,0,256,256,`#849c9d`,`#b6c3bd`);for(let e=0;e<256;e+=128)i(e,0,4,256,`#4a5354`),i(e+4,0,2,256,`#b4c6c6`);i(0,0,256,10,`#573f37`),i(0,9,256,3,`#d4cbc5`),i(0,248,256,8,`#5e5147`)}else if(e<=99){let t=[92,95,96].includes(e);c(t?`#b9674a`:e===94?`#d9dce0`:`#eee1cd`,t),e===92&&l(50,50,156,137,3),(e===93||e===94)&&l(18,53,220,136,4),e===95&&l(88,62,80,113,2),e===97&&l(25,28,206,214,3),e===98&&l(64,59,128,123,2),e===97&&(a(0,0,256,236,`#180e09c0`,`#0f181842`),a(0,0,53,256,`#1e18188c`,`#1e181800`,!0)),a(0,0,256,20,`#30251c2a`,`#27252500`)}else if(e===100||e===101||e===102||e===103){let t=e<102;if(c(`#bab8ae`),l(7,11,242,232,t?5:3,t?`#d5d5cd`:`#354343`,t?.68:0),e===101&&i(7,11,242,232,`#6695697f`),e===102&&i(8,11,240,231,`#a0d4dcbd`),e===103){i(7,11,242,232,`#161515ab`);for(let e=45;e<247;e+=72)i(5,e,247,3,`#676468`)}}else if(e===104){i(0,0,256,256,`#164275`);for(let e=0;e<256;e+=16){for(let t=0;t<256;t+=32){let n=r();i(e,t,16,32,n<.17?`#c1d5df`:n<.46?`#244985`:n<.64?`#1a3562`:`#4372aa`)}i(e+1,0,1,256,`#e3e3db80`),i(e+15,0,1,256,`#0f223b85`)}}else if(e>=105&&e<=108){let t=e<107;if(a(0,0,256,256,t?`#466065`:`#f9f9ef`,t?`#a9bdbe`:`#cdd2d0`),t){for(let e=0;e<3;e++){let t=e*84;i(t,0,3,256,`#122832`),i(t+3,162,81,93,`#9cc3c9`),i(t+4,49,79,110,e===1?`#889ca5`:`#e8ede8`);for(let e=0;e<6;e++)i(t+7+11*e,112-7*e,17,44+7*e,e%3==1?`#175a5680`:`#102e5399`)}o(`TRESMAREAS`,128,199,100,19,`#ecf1e7`)}else i(0,180,256,76,`#b93435`),o(`Servicios`,124,80,160,29,`#a1333c`),o(`profesionales`,124,113,180,19,`#54565d`),o(`ALGECIRAS`,128,216,180,24,`#ede9da`);a(0,0,256,29,`#15161a77`,`#271d1900`)}else{if(c(e===109?`#e5e3d9`:`#d6c6b7`),e===110)for(let e=0;e<256;e+=52)l(e+3,44,44,132,1,`#a1a198`,0);e===111&&l(28,41,200,129,3,`#aeb0ac`)}t.restore()}let d=new C.CanvasTexture(e);return d.colorSpace=C.SRGBColorSpace,d.flipY=!1,d.anisotropy=4,d}var L,R;function z(){return(z=e((()=>{a(),l(),g(),S(),t({get districtProbe(){return L},get districtReflect(){return R},get districtMaterials(){return I},set districtMaterials(e){I=e}}),L={value:null},R={value:!1}})))()}function B(){let e=document.createElement(`canvas`);e.width=e.height=2048;let t=e.getContext(`2d`),n=(e,n,r,i,a)=>{t.fillStyle=a,t.fillRect(e,n,r,i)},r=(e,n,r,i,a,o=1)=>{t.strokeStyle=a,t.lineWidth=o,t.beginPath(),t.moveTo(e,n),t.lineTo(r,i),t.stroke()},i=[`CAFETERÍA`,`PANADERÍA`,`FARMACIA`,`BAZAR`,`HELADERÍA`,`ULTRAMARINOS`,`TABERNA`,`LIBRERÍA`],a=[`#852f25`,`#b36928`,`#166b54`,`#35526f`,`#2c8989`,`#526636`,`#803726`,`#2f4565`],o=[`#f6efe0`,`#e2c482`,`#eee2cc`,`#dab197`,`#f4f0e9`,`#c69c80`,`#e7d2ac`,`#ddd8cf`];function c(e,r,i,a){let o=t.createLinearGradient(e,r,e+i*.12,r+a);o.addColorStop(0,`#101720`),o.addColorStop(.68,`#35434b`),o.addColorStop(1,`#1d262b`),n(e,r,i,a,o);for(let t=0;t<10;t++){let o=b()*.52;n(e+t*i/10,r+a*o,i*.1,a*(1-o),`#a3b2ac16`)}let s=t.createLinearGradient(e,r,e,r+24);s.addColorStop(0,`#06070aba`),s.addColorStop(1,`#06070a00`),n(e,r,i,24,s)}function l(e,r){let i=!r&&(e===3||e===5);t.save(),t.globalCompositeOperation=i?`source-over`:`multiply`,t.globalAlpha=i?.83:.66,t.drawImage(h.masonry[+!!i],0,0,256,256),t.restore();let a=t.createLinearGradient(0,0,0,256);a.addColorStop(0,`#3c30275c`),a.addColorStop(.15,`#483c310b`),a.addColorStop(.75,`#3b362800`),a.addColorStop(1,`#392e211c`),n(0,0,256,256,a),(i||e===1)&&(n(0,0,256,9,`#e8e1d3`),n(0,9,256,3,`#3624194d`))}for(let e=0;e<64;e++){let d=e%8,f=s(e/8),p=o[d];if(t.save(),t.translate(d*256,f*256),t.beginPath(),t.rect(0,0,256,256),t.clip(),n(0,0,256,256,p),f<3&&l(d,!1),f===4){n(0,0,256,256,`#deddd6`);for(let e=0;e<256;e+=16)n(e,0,3,256,`#bfc4c1`);if(n(0,0,256,15,`#556673`),n(0,205,256,51,`#84857e`),d%2){c(7,42,242,48);for(let e=6;e<256;e+=48)n(e,42,4,48,`#d5d9d4`)}else{n(20,54,216,202,`#586872`);for(let e=59;e<256;e+=10)n(22,e,212,3,`#79858b`)}}else if(f===3){if(n(0,0,256,256,`#c7bca9`),n(8,10,240,246,`#292d2a`),c(16,65,224,182),d===0||d===4||d===6){for(let e of[37,85,133]){r(e,65,e,109,`#16191b`,2);let i=t.createRadialGradient(e,112,1,e,112,25);i.addColorStop(0,`#fff6baa0`),i.addColorStop(1,`#ffb75400`),n(e-25,87,50,50,i),n(e-9,108,18,5,`#ffebae`)}n(21,167,136,65,`#5d4031`),n(20,163,138,6,`#a7815d`),n(40,129,42,44,`#212824`);for(let e=0;e<6;e++)n(45,134+e*6,15+b()*16,2,`#ced4b8`)}else for(let e=122;e<230;e+=24){for(let t=24;t<154;t+=8){let r=7+b()*14;n(t,e-r,6,r,x(d===2?[`#c8d8d0`,`#9cbeb1`,`#6da398`]:[`#d0a76e`,`#627b6b`,`#925745`,`#c4a99e`]))}n(20,e,141,3,`#222022`)}let e=t.createLinearGradient(0,81,37,223);e.addColorStop(0,`#a8c1d246`),e.addColorStop(.52,`#d7e3ea24`),e.addColorStop(.55,`#828f9210`),e.addColorStop(1,`#b1aa9924`),n(16,65,224,182,e);for(let e of[16,91,157,236])n(e,67,4,172,`#bcbdb4`);if(n(160,63,7,188,`#efdcca`),n(172,144,3,39,`#d6cbb2`),n(12,13,232,44,a[d]),t.font=`bold 23px Arial`,t.fillStyle=`#fff9df`,t.textAlign=`center`,t.fillText(i[d],128,43,212),n(10,55,236,36,`#10151d60`),d%2==0)for(let e=10;e<245;e+=15)n(e,58,15,16,e%30==10?a[d]:`#eee1ce`);n(12,231,148,25,`#494c4a`)}else if(f===2){n(0,191,256,65,`#ad9c84`),n(0,188,256,4,`#eee8df`);for(let e=197;e<256;e+=20)r(0,e,256,e,`#8e8477`);if(d%3==0){n(33,50,190,206,`#726659`),n(40,56,176,200,`#e3dbcb`);for(let e=60;e<256;e+=9)n(40,e,176,2,`#acaa9d`)}else{n(60,40,136,216,`#fef5df`),n(68,47,120,209,`#49362a`);for(let e of[76,132])for(let t of[59,147])n(e,t,48,80,`#76513a`),n(e+4,t+4,40,72,`#573b2b`);n(121,147,4,18,`#d9b469`),n(204,107,13,23,`#434744`),n(196,67,30,20,`#34548a`),t.font=`bold 16px Arial`,t.textAlign=`center`,t.fillStyle=`white`,t.fillText(3+d*2,211,83)}}else if(e===55){n(0,0,256,256,`#174a58`);for(let e=0;e<5;e++)n(18+e*46,34,34,7,`#f0c25a`);t.fillStyle=`#f7eed8`,t.font=`bold 60px Georgia`,t.fillText(`ropa`,18,120,220),t.fillStyle=`#f0c25a`,t.fillText(`de mar`,18,178,220),t.font=`bold 20px Georgia`,t.fillText(`ALMAZARÁN`,18,230,200)}else if(e===57)n(0,0,256,256,`#e4e3de`),t.scale(1,4.4),t.fillStyle=`#a94c36`,t.font=`bold 11px Verdana`,t.fillText(`GALERÍA COMERCIAL`,9,15),t.font=`bold 27px Verdana`,t.fillStyle=`#174a58`,t.fillText(`LAS SALINAS`,9,44,236);else if(f===6){n(0,0,256,256,`#e5e4dc`);for(let e=0;e<256;e+=42)r(0,e,256,e,`#aaa99f`,2);for(let e=0;e<256;e+=85)r(e,0,e,256,`#afafa9`,2);if(d<6){c(0,22,256,184);for(let e=0;e<256;e+=64)n(e,22,5,184,`#b7c1bd`);n(0,135,256,4,`#bcc6be`)}}else if(e===61){let e=t.createLinearGradient(0,0,0,256);e.addColorStop(0,`#83bdd2`),e.addColorStop(1,`#376781`),n(0,0,256,256,e);for(let e=0;e<256;e+=64)n(e,0,3,256,`#99aeb0`);for(let e=0;e<256;e+=128)n(0,e,256,3,`#91a7ab`)}else if(e>=57)n(0,0,256,256,`#e1e2dd`),t.scale(1,5),t.fillStyle=`#254b70`,t.font=`bold 31px Arial`,t.textAlign=`center`,t.fillText([`BAHÍA DE ALGECIRAS`,`Estación Marítima`,`Terminal de Pasajeros`,`KURSAAL`,``,`TEATRO`,`FLORIDA`][e-57],128,37,240);else if(f===7){n(0,0,256,256,`#d9d5bd`),n(0,10,256,6,`#a3987d`);for(let e=0;e<256;e+=64)for(let r=0;r<256;r+=64)t.save(),t.translate(e+32,r+32),t.rotate(u/4),n(-21,-21,42,42,`#294f81`),n(-15,-15,30,30,`#d29d40`),n(-9,-9,18,18,`#f2e9cc`),n(-4,-4,8,8,`#2e694d`),t.restore()}else{let e=f===1,t=f===5;t&&(n(0,0,256,256,`#fffaeb`),l(d,!0),n(0,0,256,12,`#ba9b69`),n(0,13,256,7,`#e2cb9e`)),e&&(n(0,0,256,256,`#3c322335`),n(0,0,256,26,`#34281f36`));let r=t?69:e?35:60,i=t?36:43,a=256-2*r,o=t||e?183:133;if(n(r-8,i-7,a+16,o+15,t?`#cdad75`:`#dbd6ca`),n(r-5,i-4,a+10,o+9,`#675e54`),n(r-2,i-2,a+6,o+5,`#d4d4c9`),c(r,i,a,o),n(r+a/2-3,i,7,o,`#252b2a`),n(r+a/2-2,i,4,o,`#d6d4cc`),n(r,i+o-4,a,4,`#a7a89d`),t)for(let e of[r-30,r+a+4]){n(e,i,26,o,`#386050`);for(let t=i+5;t<i+o;t+=6)n(e,t,26,2,`#22453e`)}if(n(r-15,i+o+10,a+30,7,`#83725f55`),n(r-15,i+o+4,a+30,6,`#fff7e2`),t){for(let e=44;e<212;e+=9)n(e,157,2,68,`#252625`);for(let e of[157,164,217])n(44,e,168,4,`#2d3636`)}}for(let e=0;e<900;e++)n(b()*256,b()*256,b()*3,1,`#4e473511`);n(0,0,256,5,`#231b1420`),t.restore()}let d=new C.CanvasTexture(e);d.colorSpace=C.SRGBColorSpace,d.flipY=!1,d.anisotropy=2;let f=new C.MeshBasicMaterial({map:d,side:C.DoubleSide,vertexColors:!0}),p=I(),m=N();return f.onBeforeCompile=e=>{e.uniforms.streetSky={value:h.skyMap},e.uniforms.districtAtlas={value:p},e.uniforms.barrioSheet={value:m},e.uniforms.panes={value:O},e.uniforms.districtView=L,e.uniforms.localGlass=R,e.fragmentShader=`
      uniform sampler2D streetSky,districtAtlas,barrioSheet;
      uniform vec4 panes[${O.length}];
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
    `+e.fragmentShader.replace(`#include <map_fragment>`,`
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
${k}if(cell>=80.){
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
    `).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
      gl_FragColor.rgb+=barrioGlow;`)},f}function V(e,t,n,r,i,a,o,s,c,l,u){let d=Z.length/3;i.push(d,d+1,d+2,d,d+2,d+3),Z.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2],r[0],r[1],r[2]),Q.push(a,s,o,s,o,c,a,c),$.push(l,l,l,l,l,l,u,u,u,u,u,u)}function H(e,t,n,r,i,a,o,c,l=!1){let u=i>=92&&i<=98?s(d(13*e[0]+23*e[1]+19*e[2]))%53:0,f=i*128+u,p=l?f+a:f,m=l?f:f+a;V(e,t,n,r,i===64?X:Y,p,m,o,0,c*.74,c)}function U(e){if(!Z.length)return;let t=new C.BufferGeometry;t.setAttribute(`position`,new C.Float32BufferAttribute(Z,3)),t.setAttribute(`color`,new C.Float32BufferAttribute($,3)),t.setAttribute(`uv`,new C.Float32BufferAttribute(Q,2));let n=new(Z.length/3>=65535?Uint32Array:Uint16Array)(Y.length+X.length+T.length),r=[],i=0;for(let[e,a]of[[Y,K],[X,J],[T,w]])e.length&&(n.set(e,i),t.addGroup(i,e.length,r.length),i+=e.length,r.push(a));t.setIndex(new C.BufferAttribute(n,1)),e.add(new C.Mesh(t,r.length===1?r[0]:r)),Y.length=X.length=T.length=0,Z=[],Q=[],$=[]}function W(e=[[],[],[]]){let t=[Z,Q,$];return[Z,Q,$]=e,t}function G(e,t,i,a){if(F(),t===n.truchaFootprint||t[0]===1247.8&&t[1]===5870.4||n.rinconcilloBuilding(t)||t[0]===-800.9&&t[1]===298.9||t[0]===-388.3&&t[1]===382.9||t[0]===-721&&t[1]===-1029.6||t[0]===-723.7&&t[1]===-965.4||t[0]===-690.2&&t[1]===-985.1||t[0]===-423.9&&t[1]===-781.6)return;let l=t[0]===2.8&&t[1]===-69.1;l&&(e=12.8);let u=a===3,h=a===2,g=a===1,_=p(1,Math.round((e-.6)/3.05)),ee=u?5:g?3.1:3.45;if(t[0]===-579.4&&t[1]===-664.6||t[0]===-568.2&&t[1]===-627||t[0]===-534&&t[1]===-498.4||t[0]===-530.1&&t[1]===-501.5||t[0]===-531.7&&t[1]===-487.8)return;let S=t[0]<-520&&t[0]>-557&&t[1]<-235&&t[1]>-465&&e>25;if(!l&&!S&&!D(t[0],t[1]))return P(e,t,i,a);let C=M(e,t,a),w=S?t[1]<-385?3:t[1]<-351?4:t[1]<-302?5:1:s(b()*8),T=x([0xd5c6b3,0xe7d8c3,0xe1cfb9,0xcdbca9]);C.tint=T;let E=u?0xb5b7b1:x([0xcba58e,0xbd9883,0xe0d4c6,0xd6b89e]),O=r(t[0],t[1]);j(t,e,C.box,E,u);let k=0;for(let e=0;e<t.length;e+=2){let n=(e+2)%t.length;k+=t[e]*t[n+1]-t[n]*t[e+1]}let A=Math.sign(k);for(let n=0;n<t.length;n+=2){let a=(n+2)%t.length,b=t[n],x=t[n+1],E=t[a],D=t[a+1],k=c(E-b,D-x);if(!k)continue;let j=(E-b)/k,M=(D-x)/k,N=.8+.24*(M-j*.65)*A,P=(e,t,n=0)=>[b+j*e+M*A*n,t,x+M*e-j*A*n],F=(e,t,n,r=0)=>y(P(0,e,r),P(k,e,r),P(k,e+t,r),P(0,e+t,r),n,N),I=C.edges[n/2];if(!l&&!S&&!u&&k>=2.1&&I.kind!==`front`){let t=m(r(b,x),r(E,D))-O-.6,n=I.kind===`hidden`?e-.15:I.from>-1e9?p(t,I.from-.4):t;n>t&&y(P(0,t),P(k,t),P(k,n),P(0,n),0xcfc6b4,N),ne(I,C,P,n,e,i,N),F(e-.18,.23,0xeee4d3,.02);continue}let L=p(1,Math.round(k/ee)),R=!u&&(!h||S)&&_>2&&(n%4==0||_>5),z=h||!u&&_>=4&&k>5&&d(b+700)<1050&&d(x)<1700;if(k<2.1){F(0,.27,7826270),F(.27,e-.27,T);continue}let B=u?e-.15:m(e-.18,3.55),V=l?48:(u?32:z?24:16)+(w+n)%8,U=i&&!l&&!u?L:1,W=r((b+E)*.5,(x+D)*.5)-O,G=!u&&B-W>4.65?W+3.32:B,K=p(1,Math.round((B-G)/3));for(let e=0;e<U;e++){let t=k*e/U,a=k*(e+1)/U,o=e=>r(b+j*e,x+M*e)-O,s=m(B-1.6,.11+(o(t)+o(a))*.5),c=m(B,p(s+2.35,G)),d=(w+n+3*e)%8,f=U>1&&z&&(e+w)%5!=1&&(e+w)%5!=3,h=U===1?V:f?24+d:16+d;if(y(P(t,m(o(t),s)-.6),P(a,m(o(a),s)-.6),P(a,s),P(t,s),8616816),H(P(t,s),P(a,s),P(a,c),P(t,c),h,L/U,1,N,A>0),c<B){let e=K;H(P(t,c),P(a,c),P(a,B),P(t,B),S?w:48,L/U,e,N,A>0)}if(i&&!v&&!u&&!l){let e=z?0xbfb8ab:0xe7dcca;y(P(t,s,.065),P(t+.09,s,.065),P(t+.09,c,.065),P(t,c,.065),e),y(P(t,c-.08,.09),P(a,c-.08,.09),P(a,c,.09),P(t,c,.09),e)}if(!i||h<24||h>=32||h%3==0)continue;let g=[8728357,0xaa6829,1469268,3494511,2914681,5400118,8402726,3097957][h-24],_=c-(c-s)*.22;y(P(t,_),P(a,_),P(a,_-.27,.82),P(t,_-.27,.82),g),y(P(t,_-.27,.82),P(a,_-.27,.82),P(a,_-.39,.82),P(t,_-.39,.82),g)}if(_>1&&!u){let t=l?49:h&&!S?48+w%6:g?40+w:(R?8:0)+w;H(P(0,B),P(k,B),P(k,e-.15),P(0,e-.15),t,L,_-1,N,A>0)}if(F(e-.18,.23,u?5727604:0xeee4d3,.02),i&&(v||l||u||(F(e-.24,.26,0xeee8da,.17),y(P(0,e-.24),P(k,e-.24),P(k,e-.24,.17),P(0,e-.24,.17),0xbdb2a0)),R&&!g&&k>3.2)){let t=(e-.15-B)/(_-1),n=k/L,r=[0xeee8dc,8414292,0xe4ddc9,0xf6f1e4,0xdedacc,0xdfd5c6,0xc0ad90,0xe5e4d9][w],i=m(1.07,n*.29);for(let e=1;e<_;e++){let a=B+(e-1)*t+t*.087,c=a+.17;F(a,.17,r,i);for(let e of[a,c])y(P(0,e),P(k,e),P(k,e,i),P(0,e,i),0xd8cebc);if(H(P(0,c,i),P(k,c,i),P(k,c+.93,i),P(0,c+.93,i),64,L,1,N),!v)for(let e of[0,k])y(P(e,a),P(e,a,i),P(e,c,i),P(e,c),r),H(P(e,c),P(e,c,i),P(e,c+.93,i),P(e,c+.93),64,1,1,N);if(!v)for(let r=0;r<L;r++){let l=s(d(o(b*9+x*5+r*31+e*71))*997),u=r*n+.13,p=(r+1)*n-.13;if(l%7==0){let e=a+t-.46,n=65+w%2;H(P(u,e-.52,i+.13),P(p,e-.52,i+.13),P(p,e),P(u,e),n,1,1,N),H(P(u,e-.69,i+.13),P(p,e-.69,i+.13),P(p,e-.52,i+.13),P(u,e-.52,i+.13),n,1,1,N)}else if(l%5==0){let e=u+n*.28,t=c+.68;y(P(e-.37,t,i+.05),P(e+.37,t,i+.05),P(e+.41,t+.22,i+.05),P(e-.41,t+.22,i+.05),0x9f4f32);for(let n=-3;n<=3;n++){let r=e+n*.112;te(P(r-.14,t+.21,i),P(r+.16,t+.21,i),P(r,t+.38+.09*f(n*5+l),i+.14),n%2?4216873:6979640)}}}}}}}var K,q,J,Y,X,Z,Q,$;function re(){return(re=e((()=>{a(),i(),l(),ee(),g(),S(),E(),A(),z(),t({get makeFronts(){return B},set makeFronts(e){B=e},get facadeMaterial(){return K},get rails(){return J},get solidFaces(){return Y},get railFaces(){return X},get fronts(){return Z},set fronts(e){Z=e},get frontUV(){return Q},set frontUV(e){Q=e},get frontTint(){return $},set frontTint(e){$=e},get frontQuad(){return V},set frontQuad(e){V=e},get front(){return H},set front(e){H=e},get swapFronts(){return W},get flushFronts(){return U},set flushFronts(e){U=e},get building(){return G},set building(e){G=e}}),K=B(),q=!!_&&new URLSearchParams(location.search).get(`efectos`)!==`0`,J=new C.MeshBasicMaterial({color:3291447,side:C.DoubleSide,alphaToCoverage:q}),J.onBeforeCompile=e=>{e.vertexShader=`varying vec2 railUV;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 railUV=uv;`),e.fragmentShader=`varying vec2 railUV;
    float bars(float x,float w,float a){
      vec2 e=vec2(x+.5*w,x-.5*w);
      e=floor(e)*a+min(fract(e),vec2(a));
      return (e.x-e.y)/w;
    }
    float strip(float y,float a,float b,float w){return clamp((min(y+.5*w,b)-max(y-.5*w,a))/w,0.,1.);}
  `+e.fragmentShader.replace(`#include <clipping_planes_fragment>`,`
      #include <clipping_planes_fragment>
      vec2 p=fract(railUV),fine=max(fwidth(railUV),vec2(1e-4));
      float open=1.-bars(railUV.x*17.+.073,fine.x*17.,.146);
      open*=1.-strip(p.y,.93,1.,fine.y);
      open*=1.-strip(p.y,0.,.05,fine.y);
      open*=1.-strip(p.y,.155,.185,fine.y);
      float veil=1.-open;
      ${q?`if(veil<.06)discard;`:`if(veil<min(.5,.34+.3*fine.x*17.))discard;`}
    `).replace(`#include <dithering_fragment>`,`#include <dithering_fragment>
      ${q?`gl_FragColor.a=veil;`:``}`)},Y=[],X=[],h.masonry.length=0,Z=[],Q=[],$=[]})))()}export{Z as a,L as c,$ as i,R as l,H as n,re as o,V as r,Y as s,K as t,z as u};