import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{A as t,O as n,_ as r,a as i,c as a,d as o,f as s,k as c,o as l,p as u,u as d}from"./algeciras-drive-WigP9QlM.js";import{S as f,T as p,_ as m,b as h,d as g,f as _,h as ee,i as v,l as te,n as ne,r as y,t as re,u as b,v as x,w as ie,y as S}from"./network-Bz0WP2QI.js";import{a as ae,s as oe}from"./roam-CQ4qSLdn.js";import{n as se,t as ce}from"./urban-w-6CBT22.js";import{B as le,E as ue,X as de,f as et,ft as tt,gt as nt,ht as rt,n as it,p as at,pt as ot,t as st,z as ct}from"./photography-CrEG1tF_.js";import{n as lt,o as C,r as ut,s as w}from"./graphics-CHMA7nBR.js";var T,dt,en,tn,nn;function rn(){return(rn=e((()=>{rt(),T=(e,t,n)=>new tt(e,t,n),dt=T(.734,.884,.978).normalize(),en={skyAmbient:{value:T(.325,.399,.51)},sunTint:{value:T(1.237,1.116,.904)},hazeTint:{value:T(.72,.8,.86)},nightK:{value:0},lampK:{value:0},wetK:{value:0},skyZenith:{value:T(.2,.45,.8)},skyGlow:{value:T(1,.85,.6)},sunTrue:{value:T(0,1,0)},moonTrue:{value:T(0,-1,0)},sunVec:{value:dt},litK:{value:0},shopK:{value:0},blaze:{value:new ot(0,-1e5,0,0)},lamps:{value:Array.from({length:14},()=>new ot(0,-1e5,0,1))}},tn={cover:{value:.4},gloom:{value:0},capK:{value:0},time:{value:0},wind:{value:.004},rock:{value:T(1,0,.06)},flash:{value:0}},nn=`
  uniform vec3 skyAmbient,sunTint,hazeTint,skyZenith,skyGlow,sunTrue,moonTrue,sunVec;
  uniform float nightK,lampK,wetK,litK,shopK;
  uniform vec4 lamps[14],blaze;
  // Light for raw (display-space) shaders: dome ambient plus sun by s.
  vec3 skyLightRaw(float s){return skyAmbient*1.55+sunTint*s*.42;}
  // The light a face gets from all around: the dome above, brighter on the side
  // of the sun, and what the sunlit ground sends back from below.
  vec3 skyFill(vec3 n){
    vec3 ground=skyAmbient*.52+sunTint*vec3(.088,.078,.062);
    return mix(ground,skyAmbient*1.02,n.y*.5+.5)*(.93+.15*dot(n,sunVec));
  }
  // How bright the day looks relative to a clear noon (water, mountains).
  vec3 dayRel(){return clamp(skyLightRaw(.25)/vec3(.65,.76,.91),vec3(.07),vec3(1.15));}
  vec3 skyEnv(vec3 R){
    float y=clamp(R.y,0.,1.);
    vec3 c=mix(hazeTint,skyZenith,pow(y,.42));
    float sd=max(dot(R,sunTrue),0.);
    float s2=sd*sd,s6=s2*s2*s2,s24=s6*s6*s6*s6;      // to the 6th and the 48th
    c+=skyGlow*(s6*.26+s24*s24*.5)*(1.-nightK)*smoothstep(0.,.07,y+.02);
    // The town and the port light the haze from below after dark.
    if(nightK>0.) c+=vec3(.15,.085,.04)*nightK*pow(1.-y,7.);
    return c;
  }
  // Warm sodium pools under the street lamps near the player (night only).
  vec3 lampLight(vec3 p){
    vec3 shot=vec3(0.);
    if(blaze.w>0.){vec3 d=p-blaze.xyz;float r=dot(d,d);shot=vec3(1.,.66,.32)*blaze.w*max(0.,1.-r*.004)/(1.+r*.16);}
    if(lampK<.02)return shot;
    float s=0.;
    for(int i=0;i<14;i++){
      vec3 d=p-lamps[i].xyz;
      float k=max(0.,1.-length(d)/lamps[i].w);
      s+=k*k*(1.-.85*smoothstep(-.6,1.6,d.y));
    }
    return vec3(1.,.6,.25)*min(s,1.1)*lampK+shot;
  }
`})))()}function an(e){let t=document.createElement(`canvas`);t.width=D,t.height=O;let n=t.getContext(`2d`,{willReadFrequently:!0});return e(n),n.getImageData(0,0,D,O).data}function on(e,t,n=1){let r=e,i=1/(2*t+1),a=new Float32Array(D*O),o=new Float32Array(D);for(let e=0;e<n;e++){for(let e=0;e<O;e++){let n=e*D,o=n+D-1,s=r[n],c=r[o],l=s*(t+1);for(let e=0;e<t;e++)l+=r[n+e];for(let e=n;e<=o;e++)l+=(e+t<o?r[e+t]:c)-(e-n>t?r[e-t-1]:s),a[e]=l*i}let e=new Float32Array(D*O);o.fill(0);for(let e=-t-1;e<t;e++){let t=x(0,e)*D;for(let e=0;e<D;e++)o[e]+=a[t+e]}for(let n=0;n<O;n++){let r=S(O-1,n+t)*D,s=x(0,n-t-1)*D,c=n*D;for(let t=0;t<D;t++)o[t]+=a[r+t]-a[s+t],e[c+t]=o[t]*i}r=e}return r}function sn(){let e=an(e=>e.drawImage(u.image,0,0,D,O)),t=an(e=>{e.fillStyle=`#000`,e.fillRect(0,0,D,O),e.globalCompositeOperation=`lighter`;let t=1/(6*E);e.setTransform(t,0,0,t,10563*t,9243*t);let n=e=>e.setTransform(t/2,0,0,t/2,10563*t/2,er-(r-3)*t/2),i=!1,a=r=>{r>10200!==i&&((i=!i)?n(e):e.setTransform(t,0,0,t,10563*t,9243*t))};for(let[,t,n]of te){a(t[1]),e.fillStyle=n===3?`#f0f`:`#f00`,e.beginPath(),e.moveTo(t[0],t[1]);for(let n=2;n<t.length;n+=2)e.lineTo(t[n],t[n+1]);e.fill()}e.strokeStyle=`#0f0`,e.lineJoin=e.lineCap=`round`;for(let t of f)if(!t.structure&&t.parts.length){a(t.parts[0].z),e.lineWidth=t.w,e.beginPath(),e.moveTo(t.parts[0].x,t.parts[0].z);for(let n of t.parts)e.lineTo(n.X,n.Z);e.stroke()}}),n=D*O,i=new Uint8Array(n*4),o=new Float32Array(n),s=new Float32Array(n),c=new Float32Array(n),l=new Float32Array(n),d=new Float32Array(n);for(let r=0,i=0;r<n;r++,i+=4)o[r]=t[i]/255,s[r]=t[i+1]/255,c[r]=t[i+2]/255,l[r]=.3*e[i]+.59*e[i+1]+.11*e[i+2],d[r]=e[i]-e[i+2];let p=on(o,x(1,3/E|0),2),m=on(o,14/E|0),h=on(s,4/E),g=on(c,x(1,4/E|0),2),_=on(l,1),ee=on(d,1);for(let e=0,n=0;e<O;e++)for(let r=0;r<D;r++,n++){let[o,s]=tr(r,e),c=a(o,s);if(c<0){n=e*D+r;continue}let l=Math.sqrt((a(o+6,s)-a(o-6,s))**2+(a(o,s+6)-a(o,s-6))**2)/12,u=x(k(.1,.26,g[n]),o>-430&&s>-1750&&s<1050&&c<7&&_[n]>74?k(.34,.1,p[n]*.5):0),d=1-k(.13,.24,l),f=k(.5,.64,p[n]+.22*h[n])*(.35+.65*d),v=o>-965&&o<-492&&s>-290&&s<325,te=x(f,u*d,v?.92:0),ne=k(.07,.2,p[n])*(1-te),y=1-k(68,112,_[n]),re=x(k(140,178,_[n])*k(21,9,ee[n]),k(.05,.16,m[n])*k(112,150,_[n])*.85)*(1-k(.2,.34,l)),b=n*4;i[b]=255*te,i[b+1]=255*x(ne,u>f*.5?u:0,v?k(.6,.3,f):0),i[b+2]=255*x(0,S(1,.5-.5*y+.5*re)),i[b+3]=t[b+1]}return i}function cn(e,t){let n=t>10200?12:6;return 4*(x(0,S(D-1,g((e+10563)/(n*E))))+x(0,S(O-1,g(t>10200?er+(t-r+3)/(12*E):(t+9243)/(6*E))))*D)}function ln(e,t){let n=cn(e,t);return{hard:rr[n]/255,garden:rr[n+1]/255*(1-rr[n]/255),tone:rr[n+2]/255}}function un(e){let t=e.fragmentShader;if(!t.includes(`vec3 land=`)||!t.includes(`void main(){`))return console.warn(`landcover: unknown hill shader`);e.uniforms.landMask={value:A},e.fragmentShader=t.replace(`void main(){`,(t.includes(`vec2 atlasUV`)?ir.replace(i,``):ir)+`
void main(){`).replace(/vec3 land=[^;]*;/,e=>e+`
        {
          vec3 pigmentL=landCover(p.xz,photo,d).rgb;
          float track=texture2D(landMask,atlasUV(p.xz)).a;
          pigmentL=mix(pigmentL,vec3(.118),smoothstep(.3,.75,track)*(1.-.6*smoothstep(400.,1500.,d)));
          vec3 lit=pigmentL*(skyFill(N)+sunTint*pow(sun,.74));
          lit=mix(lit,pow(hazeTint,vec3(2.2)),.3*smoothstep(38.,540.,d));
          land=mix(land,pow(max(lit,vec3(0.)),vec3(1./2.2)),coverage*(1.-.45*smoothstep(1500.,6000.,d)));
        }`).replace(`.09+.895*depth`,`.09*smoothstep(300.,1500.,d)+.895*depth`),e.needsUpdate=!0}function dn(e,t,n){let r=ar.get(g(t/120)*1e4+g(n/120));if(r){e.save(),e.lineCap=e.lineJoin=`round`;for(let[t,n,i]of[[1.42,`#a58e67`],[1,`#b7a07a`],[.34,`#94875f`,[3.1,1.2]]])for(let{path:a,wide:o}of r)e.setLineDash(i||[]),e.lineWidth=t*(o?3.1:1.9),e.strokeStyle=n,e.stroke(a);e.restore()}}var E,D,O,er,tr,nr,k,rr,A,ir,ar,or,sr;function cr(){return(cr=e((()=>{rt(),c(),s(),ee(),ae(),ut(),ce(),t({get landAt(){return ln},get landMask(){return A},get landBase(){return nr},get landGLSL(){return ir}}),E=C?2:1,D=g(o/E),O=g(l/E),er=d/E,tr=(e,t)=>t<er?[e*E*6-10560,t*E*6-9240]:[e*E*12-10560,(t-er)*E*12+r],nr=`#c9bba5`,k=(e,t,n)=>{let r=x(0,S(1,(n-e)/(t-e)));return r*r*(3-2*r)},rr=sn(),A=new ue(rr,D,O,de),A.minFilter=le,A.magFilter=ct,A.generateMipmaps=!0,A.needsUpdate=!0,ir=i+`
  uniform sampler2D landMask;
  float landHash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*37.7);}
  float landNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(landHash(i),landHash(i+vec2(1.,0.)),f.x),mix(landHash(i+vec2(0.,1.)),landHash(i+vec2(1.)),f.x),f.y);
  }
  vec4 landCover(vec2 p,vec3 aerial,float d){
    vec4 m=texture2D(landMask,atlasUV(p));
    float close=1.-smoothstep(120.,620.,d);
    float broad=landNoise(p*.021)*.6+landNoise(p*.057+7.3)*.4;
    float mid=mix(.5,landNoise(p*.19+3.1)*.6+landNoise(p*.47)*.4,close);
    float torn=(broad-.5)*.42+(mid-.5)*.5;
    float hard=smoothstep(.4,.6,m.r+torn*.7);
    float concrete=hard*smoothstep(.4,.6,m.g);
    float yard=smoothstep(.3,.7,m.g+torn)*(1.-hard);
    float tone=clamp(m.b+torn*.85,0.,1.);
    vec3 straw=mix(vec3(.335,.262,.128),vec3(.47,.375,.2),mid);
    vec3 brush=mix(vec3(.072,.092,.04),vec3(.16,.168,.075),mid);
    vec3 earth=mix(vec3(.33,.238,.15),vec3(.475,.375,.262),mid);
    vec3 weeds=mix(vec3(.15,.178,.066),vec3(.3,.272,.125),broad);
    vec3 open=mix(brush,straw,smoothstep(.12,.42,tone));
    open=mix(open,earth,smoothstep(.62,.86,tone));
    // Weeds take the hollows of vacant plots.
    open=mix(open,weeds,smoothstep(.56,.7,broad+.35*(mid-.5))*smoothstep(.5,.75,tone)*.8);
    vec3 plot=mix(mix(vec3(.125,.172,.062),vec3(.215,.235,.095),mid),mix(earth,weeds,.35),smoothstep(.46,.62,broad*.7+mid*.3));
    vec3 lin=aerial*aerial;
    vec3 c=mix(open,plot,yard);
    c*=mix(1.,clamp(dot(lin,vec3(.3,.59,.11))/.26,.55,1.35),.42);
    c=mix(c,mix(vec3(.51,.452,.377),lin,.36),hard);
    c=mix(c,vec3(.37,.355,.325)*(.86+.28*mid),concrete);
    c=mix(c,lin*1.12,.1+.5*smoothstep(150.,900.,d));
    return vec4(c,hard*(1.-.999*concrete));
  }
`,ar=new Map,or=v.map(([,e])=>{let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a=0;a<e.length;a+=2)t=S(t,e[a]),r=x(r,e[a]),n=S(n,e[a+1]),i=x(i,e[a+1]);return{p:e,x:t,z:n,X:r,Z:i}}),sr=(e,t)=>or.some(n=>e>n.x&&e<n.X&&t>n.z&&t<n.Z&&oe(e,t,n.p));for(let[e,t]of se.paths){if(e!==0&&e!==5)continue;let n=0,r=0;for(let e=0;e<t.length;e+=2,r++){let r=ln(t[e],t[e+1]);r.hard<.3&&r.garden<.45&&!sr(t[e],t[e+1])&&n++}if(n<r*.7)continue;let i=new Path2D,a=new Set;for(let e=0;e<t.length;e+=2){if(i.lineTo(t[e],t[e+1]),!e)continue;let n=t[e-2],r=t[e-1],o=t[e],s=t[e+1];for(let e=g((S(n,o)-3)/120);e<=g((x(n,o)+3)/120);e++)for(let t=g((S(r,s)-3)/120);t<=g((x(r,s)+3)/120);t++)a.add(e*1e4+t)}for(let t of a)ar.has(t)||ar.set(t,[]),ar.get(t).push({path:i,wide:e===0})}})))()}function lr(e){return ts.has(e)||ts.set(e,new F.Color(e)),ts.get(e)}function ur(e,t,n,r,i=1){let a=B.length/3,o=lr(r),s=o.r*i,c=o.g*i,l=o.b*i;B.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2]),V.push(s,c,l,s,c,l,s,c,l),H.push(a,a+1,a+2)}function j(e,t,n,r,i,a=1){let o=B.length/3,s=lr(i),c=s.r*a,l=s.g*a,u=s.b*a;B.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2],r[0],r[1],r[2]),V.push(c,l,u,c,l,u,c,l,u,c,l,u),H.push(o,o+1,o+2,o,o+2,o+3)}function dr(e=uo){let t=new F.BufferGeometry;return t.setAttribute(`position`,new F.Float32BufferAttribute(B,3)),t.setAttribute(`color`,new F.Float32BufferAttribute(V,3)),t.setIndex(H),B=[],V=[],H=[],new F.Mesh(t,e)}function M(e,t,n,r,i,a,o,s=0){let c=b(s)*r/2,l=p(s)*r/2,u=-p(s)*a/2,d=b(s)*a/2,f=[[e-c-u,t,n-l-d],[e+c-u,t,n+l-d],[e+c+u,t,n+l+d],[e-c+u,t,n-l+d]],m=f.map(([e,t,n])=>[e,t+i,n]);for(let e=0;e<4;e++){let t=(e+1)%4;j(f[e],f[t],m[t],m[e],o,[.63,.8,1,.52][e])}j(...m,o,1.12)}function ei(e,t,n,r,i,a,o){let s=_(n-e,r-t)||1,c=(r-t)*i/s/2,l=(e-n)*i/s/2;j([e-c,a,t-l],[e+c,a,t+l],[n+c,a,r+l],[n-c,a,r-l],o)}function ti(e,t,n,r,i,a,o=12){let s=[e+r,t,n];for(let c=1;c<=o;c++){let l=c*2*ne/o,u=[e+r*b(l),t,n+i*p(l)];ur([e,t,n],s,u,a),s=u}}function ni(e,t,n){let r=[];for(let t=0;t<e.length;t+=2)r.push(new F.Vector2(e[t],e[t+1]));for(let i of F.ShapeUtils.triangulateShape(r,[]))ur(...i.map(n=>[e[n*2],t,e[n*2+1]]),n)}function ri(e,t,n,r,i,a,o,s=7){let c;for(let l=0;l<=4;l++){let u=l*ne/4,d=[];for(let o=0;o<s;o++){let c=o*ne*2/s;d.push([e+r*p(u)*b(c),t+i*b(u),n+a*p(u)*p(c)])}if(c)for(let e=0;e<s;e++){let t=(e+1)%s;j(c[e],c[t],d[t],d[e],o,(1.27-l*.17)*(1+.12*p(e)))}c=d}}function N(e,t,r){let i=m(e,t);U.has(i)||U.set(i,[]),U.get(i).push(i=>{let o=B.length,s=n.fronts.length;r(i);let c=a(e,t);for(let e=s+1;e<n.fronts.length;e+=3)n.fronts[e]+=c;for(let e=o;e<B.length;e+=3)B[e+1]===0?B[e+1]=S(c,a(B[e],B[e+2]))-.6:B[e+1]+=c})}function ii(e,t,n,r,i,a){for(let o=g((e-9)/120);o<=g((n+9)/120);o++)for(let e=g((t-9)/120);e<=g((r+9)/120);e++){let t=o*1e4+e;ns.has(t)||ns.set(t,{streets:[],zones:[],paths:[],walks:[],markings:[],crossings:[],yields:[],shadows:[],parking:[]}),ns.get(t)[i].push(a)}}function ai(e,t,n){if(t?.shadows.length){e.save(),e.lineJoin=`round`,e.beginPath();for(let n of t.shadows){e.moveTo(n[0],n[1]);for(let t=2;t<n.length;t+=2)e.lineTo(n[t],n[t+1]);e.closePath()}for(let[t,r]of n?[n]:rs)e.lineWidth=t,e.strokeStyle=r,e.stroke();e.restore()}}function oi(e){e.uniforms.localAtlas={value:u},e.uniforms.grassPhoto={value:it.grass},e.uniforms.roadPhoto={value:it.asphalt},e.uniforms.stonePhoto={value:it.pavers},e.uniforms.landMask={value:A},e.fragmentShader=`uniform sampler2D roadPhoto,stonePhoto,grassPhoto,localAtlas;
`+ir+e.fragmentShader.replace(`#include <map_fragment>`,`
    #include <map_fragment>
    vec3 paint=diffuseColor.rgb;
    float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
    vec2 uv=vStreetPos.xz;
    vec3 aerial=texture2D(localAtlas,atlasUV(uv)).rgb;
    // Land without a mapped use takes its cover from landcover.js.
    float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
    vec4 land=landCover(uv,aerial,length(cameraPosition-vStreetPos));
    float soil=vacant*(1.-land.w);
    // Dirt tracks share the grain of the soil around them.
    vec2 hue=paint.gb/max(paint.r,.01);
    float dirt=smoothstep(.31,.35,hue.y)*(1.-smoothstep(.425,.45,hue.y))*smoothstep(.67,.7,hue.x)*step(hue.x,.9);
    soil=max(soil,dirt);
    float dry=smoothstep(.22,.62,aerial.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,land.rgb,vacant);
${et}
    float tile=texture2D(stonePhoto,uv*.32).r;
    float pavement=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
    vec3 stone=vec3(1.)+(tile-.50)*4.7;
    vec3 grain=mix(mix(road*.85,stone,pavement),road,asphalt);
    // Traffic wears the paint off the high grains, more in some places.
    if(paint.r>.72){
      float bare=smoothstep(.5,.95,fine+macro*.9);
      diffuseColor.rgb*=1.-.62*bare;
      grain=vec3(.97+(grit.r-.5)*.3);
    }
    if(paint.g>paint.b+.075 && paint.r<paint.g+.032){
      float grass=texture2D(grassPhoto,uv*.27).g;
      float patches=texture2D(grassPhoto,uv*.032).r;
      grain=vec3(.91,.93,.8)*clamp(.85+(grass-.4)*2.3+(patches-.4)*1.5,.36,1.58);
      diffuseColor.rgb*=.79+.41*dry;
    }
    if(soil>.01){
      // Blades, clods and gravel around a mean of one, so the far tiles match.
      float blades=texture2D(grassPhoto,uv*.31).g-.378;
      float clods=texture2D(grassPhoto,mat2(.8,.6,-.6,.8)*uv*.083).r-.431;
      grain=mix(grain,vec3(clamp(1.+blades*3.6+clods*2.2,.45,1.7)),soil);
    }
    diffuseColor.rgb*=max(vec3(.24),grain);
    // Rain darkens asphalt and pools in the low spots.
    #define PUDDLES
    // Long, uneven pools: a few waves bent by one another.
    vec2 pool=vStreetPos.xz*.31;
    pool+=1.3*sin(pool.yx*.83+vec2(1.7,.4));
    float lie=sin(pool.x)*sin(pool.y*.77+1.)+.45*sin(pool.x*2.3+pool.y*1.1)*sin(pool.y*2.7-pool.x*.6);
    float puddle=smoothstep(.52,.86,lie+.5*(texture2D(grassPhoto,uv*.09).r-.43))*wetK*asphalt;
    diffuseColor.rgb*=1.-.4*wetK*(.6+.4*asphalt)-.25*puddle;
  `)}function si(e){e.uniforms.localAtlas={value:u},e.uniforms.landMask={value:A},e.fragmentShader=`uniform sampler2D localAtlas;
`+ir+e.fragmentShader.replace(`#include <map_fragment>`,`
      #include <map_fragment>
      vec3 paint=diffuseColor.rgb;
      vec3 aerial=texture2D(localAtlas,atlasUV(vStreetPos.xz)).rgb;
      float d=length(cameraPosition-vStreetPos);
      float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
      vec4 land=landCover(vStreetPos.xz,aerial,d);
      // Mean values of the near shader's grain, so a tile keeps its colour
      // when the detailed version replaces it.
      float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
      float paved=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
      float lawn=step(paint.b+.075,paint.g)*step(paint.r,paint.g+.032);
      vec3 mean=vec3(mix(mix(.86,1.,paved),1.01,asphalt));
      mean=mix(mean,vec3(.8,.82,.7)*(.79+.41*smoothstep(.22,.62,aerial.g)),lawn);
      vec3 mapped=mix(paint*mean,aerial*aerial,(.3-.12*asphalt)*smoothstep(170.,420.,d));
      diffuseColor.rgb=mix(mapped,land.rgb,vacant);
    `)}function ci(e){let t;do t=e.next();while(!t.done);return t.value}function*li(e,t,r){let i=ns.get(m(e,t)),a=n.rampCuts.get(m(e,t)),o=e>=-600&&e<=-300&&t>=-840&&t<-120,s=i?.streets.length||o?C?320:r?w?512:960:192:i?.walks.length?r?C?256:512:192:96,c=document.createElement(`canvas`);c.width=c.height=s+4;let l=c.getContext(`2d`,{alpha:!!a,willReadFrequently:!0}),u=()=>{s>200&&l.getImageData(0,0,1,1)};l.fillStyle=nr,l.fillRect(0,0,s+4,s+4);let d=s/120;if(l.setTransform(d,0,0,d,2-e*d,2-t*d),i){for(let{path:e,color:t,edge:n}of i.zones)l.fillStyle=t,l.fill(e),n&&(l.strokeStyle=t,l.lineWidth=n,l.lineJoin=`round`,l.stroke(e));u(),yield`zones`,n.paintPaths(l,i),dn(l,e,t),u(),yield`paths`,n.groundDetails(l,e,t,r),u(),yield`details`,n.paintRinconcillo(l,e,t,r),n.paintStreets(l,i,e,t,r),yield`streets`,u(),yield`asphalt`,typeof n.finishRinconcillo==`function`&&n.finishRinconcillo(l,e,t,r)}if(i||(n.paintWaterfront(l,e,t),n.paintRinconcillo(l,e,t,r)),r&&i?.shadows.length)for(let e of rs)ai(l,i,e),u(),yield`shade`;n.paintTreeWells(l,r),i?.parking.length&&n.paintParkedShadows(l,i.parking),a&&(l.globalCompositeOperation=`destination-out`,l.fillStyle=l.strokeStyle=`#000`,l.lineWidth=.14,l.fill(a),l.stroke(a)),u();let f=new F.CanvasTexture(c);return f.colorSpace=F.SRGBColorSpace,f.flipY=!1,f.repeat.setScalar(s/(s+4)),f.offset.setScalar(2/(s+4)),f.anisotropy=C?1:w?2:8,r&&(f.minFilter=F.LinearFilter,f.generateMipmaps=!1),f}function ui(e,t,n){return ci(li(e,t,n))}function di(e,t){let r=as.clone(),i=r.attributes.position,o=new Float32Array(1323);for(let n=0;n<441;n++){let r=e+n%21*6,s=t+g(n/21)*6;i.setXYZ(n,r,a(r,s),s);let c=x(.65,S(1.13,.97+.024*(a(r+6,s+6)-a(r-6,s-6))));o[n*3]=o[n*3+1]=o[n*3+2]=c}return r.setAttribute(`color`,new F.BufferAttribute(o,3)),n.cutQuay(r,e,t)}function ea(e,t,r,i,a){let o=new F.MeshBasicMaterial({map:a||ui(e,t,r),alphaTest:n.rampCuts.has(m(e,t))?.5:0,fog:!1,vertexColors:!0});return o.onBeforeCompile=r&&!C?oi:si,n.lightMaterial(o,`ground`),new F.Mesh(i||di(e,t),o)}function ta(e,t){let n=[],r=[],i=new Map;function a(e,r,a=0){let o=(e+t)*1e4+r+t+a*1e6,s=i.get(o);return s===void 0&&(s=n.length/3,n.push(e,a,r),i.set(o,s)),s}for(let i=-t;i<t;i+=24)for(let o=-t;o<t;o+=24){let t=x(y(i+12),y(o+12));if(t<e)continue;let s=a(i,o),c=a(i+24,o),l=a(i+24,o+24),u=a(i,o+24);if(t!==e+12){r.push(s,c,u,c,l,u);continue}let d=a(i+12,o+12),f=[s,c,l,u];for(let t=0;t<4;t++){let i=f[t],o=f[(t+1)%4],s=n[3*i],c=n[3*i+2],l=n[3*o]-s,u=n[3*o+2]-c,p=i;if(x(y(s+l/2),y(c+u/2))===e)for(let e=1;e<4;e++){let t=a(s+l*e/4,c+u*e/4);r.push(p,t,d),p=t}r.push(p,o,d)}}function o(e,t,n,i){let o=a(e,t),s=a(n,i),c=a(e,t,-125),l=a(n,i,-125);r.push(o,s,c,s,c,l)}for(let e of[-1,1])for(let n=-t;n<t;n+=24)o(n,t*e,n+24,t*e),o(t*e,n,t*e,n+24);let s=new F.BufferGeometry;return s.setIndex(r),s.setAttribute(`position`,new F.BufferAttribute(new Float32Array(n.length),3).setUsage(F.DynamicDrawUsage)),s.userData={offsets:new Int16Array(n),outer:t},s}function na(e,t,r){let i=g(e/120)*120+60,o=g(t/120)*120+60,s=C?492:w?684:1020;n.setPanorama(i,o,s),G&&G.geometry.userData.outer===s||(G&&(G.geometry.dispose(),L.remove(G)),G=new F.Mesh(ta(120*r+60,s),n.hillMaterial),G.frustumCulled=!1,G.renderOrder=2,L.add(G));let c=G.geometry,l=c.attributes.position,u=c.userData.offsets;for(let e=0;e<u.length;e+=3){let t=i+u[e],n=o+u[e+2];l.array[e]=t,l.array[e+1]=a(t,n)+u[e+1],l.array[e+2]=n}l.needsUpdate=!0}function P(e,t){return e*6+(C?4:w?2:0)+Number(t)}function ra(e){let t=e.geometry,n=t.attributes.position.array,r=1/0,i=1/0,a=1/0,o=-1/0,s=-1/0,c=-1/0;for(let e=0;e<n.length;e+=3)r=S(r,n[e]),i=S(i,n[e+1]),a=S(a,n[e+2]),o=x(o,n[e]),s=x(s,n[e+1]),c=x(c,n[e+2]);t.boundingBox=new F.Box3(new F.Vector3(r,i,a),new F.Vector3(o,s,c)),t.boundingSphere=t.boundingBox.getBoundingSphere(new F.Sphere),e.frustumCulled=e.matrixAutoUpdate=!1}function ia(){ss={pos:B,colors:V,meshIndices:H,seed:R,fronts:n.swapFronts()},B=[],V=[],H=[]}function aa(e,t,n=w?[$]:[$,ic]){let r=I.getRenderTarget(),i=I.info.autoReset;nc.geometry=e.geometry,nc.material=e.material,I.info.autoReset=!1;for(let e of n)I.setRenderTarget(e),t();I.setRenderTarget(r),I.info.autoReset=i}function oa(e){let t=[e.material].flat().filter(e=>!ac.has(e));if(!t.length)return t;aa(e,()=>I.compile(tc,rc));for(let e of t)ac.add(e);return t}function sa(){if(!oc){let e=new Set;oc=[],L.traverse(t=>{if(!t.material||!t.geometry)return;let n=[t.material].flat().map(e=>e.id).join()+(t.isInstancedMesh?t.instanceColor?`c`:`i`:``);e.has(n)||(e.add(n),oc.push(t))})}let e=oc.pop();if(!e)return;let t=I.getRenderTarget(),n=e.children;e.children=[];for(let t of w?[$]:[$,ic])I.setRenderTarget(t),I.compile(e,lo,L);e.children=n,I.setRenderTarget(t)}function ca(e,t){let{start:n,count:r}=e.geometry.drawRange;e.geometry.setDrawRange(0,0),aa(e,()=>I.render(tc,rc),[t]),e.geometry.setDrawRange(n,r)}function*la(e){let{id:t,gx:r,gz:i,detail:a}=e,o=U.get(t);if(o)for(let e=0;e<o.length;e++)R=t*179+e*2171,o[e](a),yield`piece`;let s=yield*li(r,i,a);yield`paint`;let c=e.cell=new F.Object3D;c.matrixAutoUpdate=c.matrixWorldAutoUpdate=!1,c.add(ea(r,i,a,e.patch?.geometry,s)),yield`ground`,n.plantSteps&&(yield*n.plantSteps(r,i,a,s.image)),yield`plants`,B.length&&c.add(dr()),yield`mesh`,n.flushFronts(c),yield`fronts`,n.buildStructures(c,t,a),yield`structures`;let l=s.image,u=[],d=l.width*l.height*8;for(let e of c.children){ra(e);for(let t of Object.values(e.geometry.attributes))d+=t.array.byteLength*2;e.geometry.index&&(d+=e.geometry.index.array.byteLength*2),u.push(...oa(e)),yield`bounds`}for(c.userData.bytes=d;!e.now&&!u.every(sc);)yield`wait`;I.initTexture(s),yield`texture`;for(let e of w?[$]:[$,ic])for(let t of c.children)ca(t,e),yield`upload`}function ua(e){L.remove(e);for(let t of e.children)t.geometry.dispose();let t=e.children[0].material;t.map.dispose(),t.dispose()}function da(e){let t=X,r=n.streamLog;e===1/0&&(t.now=!0),ss&&=({pos:B,colors:V,meshIndices:H,seed:R}=ss,n.swapFronts(ss.fronts),null);let i,a=r&&performance.now();do{if(i=t.steps.next(),r){let e=performance.now();r(i.value||`end`,e-a,t),a=e}if(i.done)break;if(i.value===`wait`&&!t.now)return ia(),!1}while(performance.now()<e);return i.done?(ss=X=null,eo(t),!0):(ia(),!0)}function eo(e){let{id:t,cacheKey:r,cell:i,patch:a}=e,o=J.indexOf(e);if(o>=0&&J.splice(o,1),a&&(L.remove(a),a.geometry!==i.children[0].geometry&&a.geometry.dispose()),e.stale||r!==P(t,e.detail))return ua(i);if(os+=i.userData.bytes,K.set(r,i),o<0)i.visible=!1;else{let e=Y.get(t);e&&(e.visible=!1),Y.set(t,i)}L.add(i),e.distance<=1e4&&(cc=!0),cc&&!J.some(e=>e.distance<=1e4)&&(cc=!1,n.lastSunX=1/0)}function to(e){X&&X!==e&&da(1/0),X!==e&&(X=e,e.steps=la(e)),da(1/0)}function no(e=!1){let t=e?0:C?16:w?40:72,n=(C?28:w?96:224)*1024*1024;if(!(K.size<=t&&os<=n)){for(let[r,i]of K)if((!i.visible||e)&&(ua(i),K.delete(r),os-=i.userData.bytes,!e||K.size<=t&&os<=n))break}}function ro(){ec.length=0,X&&(X.stale=!0,da(1/0));for(let{patch:e}of J)e&&(L.remove(e),e.geometry.dispose());J=[]}function io(e,t,n,r,i){let a=e+t*1e4+n,o=(g(r/120)+t)*120,s=(g(i/120)+n)*120,c=x(y(t),y(n))<=+!C;return{id:a,gx:o,gz:s,detail:c,cacheKey:P(a,c)}}function ao(e,t,r,i){let a=new Map(Y),o=J;J=[],ec.length=0,ds=``;for(let e of a.values())e.visible=!1;Y.clear();let s=C?1:w?2:3;na(t,r,s);for(let i=-s;i<=s;i++)for(let c=-s;c<=s;c++){let s=io(e,i,c,t,r),{id:l,gx:u,gz:d,detail:f,cacheKey:p}=s,m=K.get(p),h=m||a.get(l)||K.get(P(l,!f));if(h&&(h.visible=!0,Y.set(l,h)),m){K.delete(p),K.set(p,m);continue}let g=x(0,y(u+60-t)-60),_=x(0,y(d+60-r)-60),ee=g*g+_*_,v=(X?.cacheKey===p?X:o.find(e=>e.cacheKey===p))||s;!h&&!v.patch&&(v.patch=new F.Mesh(di(u,d),n.hillMaterial),v.patch.matrixAutoUpdate=v.patch.matrixWorldAutoUpdate=!1),h||L.add(v.patch),J.push(Object.assign(v,{old:h,distance:ee}))}for(let e of o)e.patch&&!J.includes(e)&&(L.remove(e.patch),e!==X&&e.patch.geometry.dispose());J.sort((e,t)=>lc(e)-lc(t));for(let{label:t,cell:r}of n.waterfrontSigns){let n=Math.round((r-e)/1e4);t.visible=y(n)<=s&&y(r-e-n*1e4)<=s}if(n.collectCars(e,s),n.opening&&!C)for(let e of n.sheets)I.initTexture(e);if(i)for(;J.length&&J[0].distance<=1225;)to(J[0])}function oo(e,t,n){if(_(Z,Q)<5)return;let r=Z>0?(g(t/120)+1)*120-t:t-g(t/120)*120,i=Q>0?(g(n/120)+1)*120-n:n-g(n/120)*120;if(S(r/y(Z),i/y(Q))>3.2)return;let a=r/y(Z)<i/y(Q),o=a?Math.sign(Z):0,s=a?0:Math.sign(Q),c=e+o*1e4+s,l=c+`:`+P(0,!0);if(l===ds)return;ds=l,ec.length=0;let u=C?1:w?2:3;for(let e=-u;e<=u;e++)for(let r=-u;r<=u;r++){let i=io(c,e,r,t+o*120,n+s*120),a=K.get(i.cacheKey);a?(K.delete(i.cacheKey),K.set(i.cacheKey,a)):X?.cacheKey!==i.cacheKey&&(i.detail||!K.has(P(i.id,!0)))&&ec.push(Object.assign(i,{distance:1e9,order:(i.detail?0:10)-(e*Z+r*Q)*.01}))}ec.sort((e,t)=>e.order-t.order)}function so(e,t){let r=m(e,t),i=performance.now(),o=S(100,x(1,i-cs)),s=q===null?0:Math.round((r-q)/1e4),c=q===null?0:r-q-s*1e4,l=_(e-ls,t-us);l>60?Z=Q=0:(Z+=((e-ls)/o*1e3-Z)*.08,Q+=((t-us)/o*1e3-Q)*.08),ls=e,us=t,cs=i,q!==r&&(q=r,ao(r,e,t,l>60||y(s)>1||y(c)>1||!Y.size));let u=!!n.craft&&!n.walker&&n.cy>a(e,t)+45;for(;!u&&J.length&&!J[0].old&&J[0].distance<=1225;)to(J[0]);let d=J.length&&!J[0].old,f=(C?1.5:2.5)*S(2,x(1,o/16.7))*(d?1.6:1),p=performance.now()+(J.length?f:f*.7);for(;performance.now()<p;){if(!X){if(J.length||oo(r,e,t),!(X=J[0]||ec.shift()))break;if(K.has(X.cacheKey)){X=null;continue}X.steps=la(X)}if(!da(p))break}!J.length&&!X&&n.ready3D&&sa(),no()}function co(e,t,n,r,i,a,o=24){ti(e,n+i,t,r,r,a,o);for(let s=0;s<o;s++){let c=s*ne*2/o,l=(s+1)*ne*2/o,u=e+r*b(c),d=t+r*p(c),f=e+r*b(l),m=t+r*p(l);j([u,n,d],[f,n,m],[f,n+i,m],[u,n+i,d],a,.83+.23*p(c+.7))}}var F,I,L,lo,uo,R,z,es,ts,B,V,H,U,ns,rs,is,W,as,G,K,q,J,os,Y,X,ss,cs,ls,us,Z,Q,ds,ec,tc,nc,rc,$,ic,ac,oc,sc,cc,lc,uc,dc;function el(){return(el=e((()=>{rt(),c(),s(),ee(),ut(),st(),at(),rn(),cr(),t({get T(){return F},get renderer(){return I},get scene(){return L},get camera(){return lo},get material(){return uo},get seed(){return R},set seed(e){R=e},get rand(){return z},set rand(e){z=e},get pick(){return es},set pick(e){es=e},get rgb(){return ts},get col(){return lr},set col(e){lr=e},get pos(){return B},set pos(e){B=e},get colors(){return V},set colors(e){V=e},get meshIndices(){return H},set meshIndices(e){H=e},get tri(){return ur},set tri(e){ur=e},get quad(){return j},set quad(e){j=e},get mesh(){return dr},set mesh(e){dr=e},get box(){return M},set box(e){M=e},get strip(){return ei},set strip(e){ei=e},get disc(){return ti},set disc(e){ti=e},get polygon(){return ni},set polygon(e){ni=e},get blob(){return ri},set blob(e){ri=e},get cells(){return U},get add(){return N},set add(e){N=e},get pavement(){return ns},get cover(){return ii},set cover(e){ii=e},get shadeWalls(){return ai},set shadeWalls(e){ai=e},get grainBytes(){return is},get grain(){return W},get roadShader(){return oi},set roadShader(e){oi=e},get distantGround(){return si},set distantGround(e){si=e},get surfaceTexture(){return ui},set surfaceTexture(e){ui=e},get patchGrid(){return as},get patchGeometry(){return di},set patchGeometry(e){di=e},get ground(){return ea},set ground(e){ea=e},get hills(){return G},set hills(e){G=e},get hillGrid(){return ta},set hillGrid(e){ta=e},get refreshHills(){return na},set refreshHills(e){na=e},get chunks(){return K},get lastChunk(){return q},set lastChunk(e){q=e},get queue(){return J},set queue(e){J=e},get chunkBytes(){return os},set chunkBytes(e){os=e},get activeCells(){return Y},get chunkKey(){return P},set chunkKey(e){P=e},get staticBounds(){return ra},set staticBounds(e){ra=e},get buildCell(){return to},set buildCell(e){to=e},get evictCells(){return no},set evictCells(e){no=e},get clearQueue(){return ro},set clearQueue(e){ro=e},get refresh(){return so},set refresh(e){so=e},get sky(){return uc},get cylinder(){return co},set cylinder(e){co=e}}),F=nt,I=new F.WebGLRenderer({canvas:re(`game`),context:lt,stencil:!1}),I.debug.checkShaderErrors=!1,L=new F.Scene,lo=new F.PerspectiveCamera(63,1,.13,78500),L.background=new F.Color(0xc9ebf5),L.fog=new F.FogExp2(0xb8cdd8,.0016),L.matrixAutoUpdate=!1,uo=new F.MeshBasicMaterial({vertexColors:!0,side:F.DoubleSide}),R=211,z=()=>(R=Math.imul(R,1664525)+0x3c6ef35f>>>0)/4294967296,es=e=>e[g(z()*e.length)],ts=new Map,B=[],V=[],H=[],U=new Map;for(let[e,t,r]of te)N(t[0],t[1],i=>n.building(e,t,i,r));for(let[e,t]of v)if(!(t[0]===-878.7&&t[1]===-595.2||t[0]===-703.9&&t[1]===-609.3)&&[`park`,`forest`,`wood`,`garden`].includes(e))for(let e=0;e<t.length;e+=10){let r=t[e],i=t[e+1];(h(r,i)?.dist??30)>7&&N(r,i,e=>{n.keepClear?.(r,i)||n.grove(r,i,!1,0,e)})}ns=new Map;for(let e of ie)ii(S(e.x,e.X),S(e.z,e.Z),x(e.x,e.X),x(e.z,e.Z),`streets`,e);for(let[,e]of te){let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a=0;a<e.length;a+=2)t=S(t,e[a]),r=x(r,e[a]),n=S(n,e[a+1]),i=x(i,e[a+1]);ii(t,n,r,i,`shadows`,e)}rs=[[5.2,`#30343a0e`],[2.62,`#171c2012`],[1.13,`#16191c1e`],[.47,`#181a203a`]];for(let[e,t]of v){let n=1/0,r=1/0,i=-1/0,a=-1/0,o=new Path2D;for(let e=0;e<t.length;e+=2)n=S(n,t[e]),i=x(i,t[e]),r=S(r,t[e+1]),a=x(a,t[e+1]),o.lineTo(t[e],t[e+1]);o.closePath(),ii(n,r,i,a,`zones`,{path:o,color:e===`beach`?`#dcc795`:e===`water`?`#528392`:e===`pitch`?`#779363`:e===`apron`?`#5b5b5b`:`#899968`,edge:e===`beach`?9:0})}is=new Uint8Array(65536);for(let e=0;e<is.length;e++)is[e]=g(z()*255);W=new F.DataTexture(is,256,256,F.RedFormat),W.wrapS=W.wrapT=F.RepeatWrapping,W.magFilter=F.LinearFilter,W.generateMipmaps=!0,W.minFilter=F.LinearMipmapLinearFilter,W.needsUpdate=!0,(as=new F.PlaneGeometry(120,120,20,20)).deleteAttribute(`normal`);for(let e=0;e<441;e++)as.attributes.uv.setY(e,g(e/21)/20);K=new Map,q=null,J=[],os=0,Y=new Map,ss=X=null,Q=Z=us=ls=cs=0,ds=``,ec=[],tc=new F.Scene,nc=new F.Mesh,rc=new F.PerspectiveCamera,$=new F.WebGLRenderTarget(4,4),ic=new F.WebGLRenderTarget(4,4),$.isXRRenderTarget=!0,$.texture.colorSpace=F.SRGBColorSpace,$.texture.internalFormat=`RGBA8`,tc.fog=L.fog,tc.matrixWorldAutoUpdate=!1,nc.frustumCulled=!1,tc.add(nc),ac=new WeakSet,oc=null,sc=e=>{for(let t of I.properties.get(e).programs?.values()||[])if(!t.isReady())return!1;return!0},cc=!1,lc=e=>e.distance+(e.old?e.detail?1e5:1e6:0),uc=new F.Mesh(new F.SphereGeometry(2900,36,22),new F.ShaderMaterial({side:F.BackSide,depthWrite:!1,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,uniforms:{...en,...tn},fragmentShader:`
    varying vec3 v;
    uniform float cover,gloom,capK,time,wind,flash;
    uniform vec3 rock;
    ${nn}
    // Integer hash: neighbouring cells must agree exactly on a shared corner.
    float h21(vec2 p){
      ivec2 q=ivec2(p);
      uint h=uint(q.x)*374761393u+uint(q.y)*668265263u;
      h=(h^(h>>13u))*1274126177u;
      return float((h^(h>>16u))&65535u)/65535.;
    }
    vec2 slope2(vec2 i){float a=6.2832*h21(i);return vec2(cos(a),sin(a));}
    // Gradient noise around .5: soft shapes, without the squares of value noise.
    float vn(vec2 p){
      vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
      return .5+.72*mix(mix(dot(slope2(i),f),dot(slope2(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),
        mix(dot(slope2(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(slope2(i+1.),f-1.),u.x),u.y);
    }
    float fbm(vec2 p){
      float a=.5,s=0.;
      for(int i=0;i<${C?3:4};i++){s+=a*vn(p);p=mat2(1.62,1.21,-1.21,1.62)*p+vec2(17.1,9.2);a*=.5;}
      return s;
    }
    void main(){
      vec3 r=normalize(v);
      float y=max(r.y,0.);
      vec3 col=skyEnv(r);
      // Sun disc, then the moon with a soft halo.
      float sd=dot(r,sunTrue);
      col+=skyGlow*smoothstep(.99955,.99985,sd)*2.2*(1.-nightK*.8)*step(0.,r.y+.03);
      float md=dot(r,moonTrue);
      float moonDisc=smoothstep(.99968,.99985,md);
      vec3 moonCol=vec3(.86,.9,1.)*(.86+.14*vn(r.xz*900.+r.y*400.));
      col=mix(col,moonCol,moonDisc*nightK);
      col+=vec3(.14,.2,.34)*(pow(max(md,0.),90.)*.5+pow(max(md,0.),9.)*.06)*nightK;
      // Stars: one hashed point per cell of a 3D grid.
      if(nightK>.03){
        vec3 sp=r*115.;
        vec3 id=floor(sp),f=fract(sp)-.5;
        float hh=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453);
        float st=step(.955,hh)*smoothstep(.22,.0,length(f));
        st*=.55+.45*sin(time*2.4+hh*80.);
        col+=vec3(.85,.9,1.)*st*(.5+hh)*pow(nightK,2.)*smoothstep(.0,.2,r.y)*(1.-gloom);
      }
      // Cloud deck projected on a plane; lit by looking towards the sun.
      if(r.y>-.02 && (cover>.02 || capK>.02)){
        vec2 cuv=r.xz/(y+.2)*1.25+vec2(time*wind,time*wind*.35);
        float n=fbm(cuv);
        float edge=.67-cover*.45;
        float c=smoothstep(edge,edge+.17,n);
        vec2 toward=normalize(sunTrue.xz+1e-4)*.14;
        float lit=clamp(.62+(n-fbm(cuv+toward))*5.,0.,1.);
        // Levante cap over the Rock, across the bay.
        vec2 hz=normalize(r.xz+1e-5);
        float dAz=atan(hz.x*rock.y-hz.y*rock.x,dot(hz,rock.xy));
        float ua=dAz/.2, ub=(r.y-rock.z)/.034;
        float shape=exp(-ua*ua-ub*ub);
        float nz=fbm(vec2(dAz*8.,r.y*55.)+time*.012);
        float cap=smoothstep(.2,.65,nz+shape*.62)*shape*capK;
        c=max(c,cap*.95);
        lit=mix(lit,.78,cap);
        vec3 bright=mix(vec3(1.),skyGlow*1.15+.1,.5*(1.-smoothstep(0.,.5,y)));
        bright=mix(bright,hazeTint*1.18,.2);
        vec3 dark=mix(hazeTint*.62,skyZenith*.7,.35)*(1.-.35*gloom);
        vec3 cc=mix(dark,bright,lit);
        cc=mix(cc,hazeTint*.7,gloom*.45);
        // After dark the clouds only catch a little moon and town glow.
        cc=mix(cc,mix(hazeTint*1.2+vec3(.02,.03,.05),vec3(.1,.13,.2),.5),nightK*.93)*mix(1.,.8,nightK);
        c*=smoothstep(-.02,.2,r.y);
        col=mix(col,cc,c*(.92-.08*gloom));
      }
      col+=vec3(.55,.62,.9)*flash*(.4+.6*smoothstep(0.,.5,y));
      gl_FragColor=vec4(col,1.);
    }`})),uc.renderOrder=6,L.add(uc),N(-2262,-3674,()=>{for(let e of[-1,1]){M(-2262+e*58,0,-3674,15,14,144,0xd4dce1,.12),M(-2262+e*58,13,-3674,19,2,146,0xc73939,.12),M(-2262,0,-3674+e*72,110,9,10,0xededeb,.12);for(let t of[-1,1]){let n=-2262+e*58,r=-3674+t*68;M(n,0,r,.9,32,.9,6582395),M(n,29,r,9,4,1.5,0xfaf9e6)}}});for(let e=0;e<90;e++){let e=-862+z()*120,t=-595+z()*185;e<-867+(t+595)*.34||e>-766+(t+595)*.1||N(e,t,()=>n.grove(e,t))}dc=(e,t)=>{let n=p(e*12.9898+t*78.233)*43758.5453;return n-g(n)};for(let e of ie){if(e.name===`N-350`&&e.z>-890&&e.z<-475&&e.x<-450||e.name===`Avenida Virgen del Carmen`||e.d<34||e.w<9||e.name===`Avenida Juan Pérez Arriete`)continue;let t=(e.X-e.x)/e.d,r=(e.Z-e.z)/e.d,i=dc(e.name?e.name.length*7.1+e.name.charCodeAt(e.name.length>>1):e.route.id,3.7);for(let a=16;a<e.d;a+=32){let o=z()>.5?1:-1,s=dc(e.x+a,e.z),c=S(e.d-3,x(3,a+(s-.5)*25)),l=e.x+t*c+r*o*(e.w/2+1.35),u=e.z+r*c-t*o*(e.w/2+1.35);if(s<.22||h(l,u)?.dist<e.w/2+1)continue;let d=ln(l,u);d.hard+d.garden<.3||N(l,u,t=>{e.route.highwayRef&&!e.route.urban||n.principe!==void 0&&n.principe.inZone(l,u)||n.keepClear?.(l,u)||(i<.3?n.palm(l,u,5.6+2.6*s):i<.52?(n.oleander||n.grove)(l,u,1.1+s*.5,0,t):n.grove(l,u,i>.76,0,t))})}}for(let e=0;e<38;e++){let t=dc(e*3.1,8.4),r=3190+e*22+(t-.5)*15,i=-370+y(r-3600)*.24+(dc(e,2.2)-.5)*9;t<.16||h(i,r)?.dist<7||N(i,r,()=>{a(i,r)>1.6&&!n.keepClear?.(i,r)&&n.palm(i,r,6.4+2.6*t)})}})))()}export{cr as A,dt as B,j as C,L as D,I as E,un as F,en as I,nn as L,nr as M,A as N,uc as O,cn as P,rn as R,B as S,z as T,dr as _,M as a,es as b,lr as c,co as d,ti as f,uo as g,el as h,ri as i,ln as j,ur as k,V as l,G as m,Y as n,lo as o,W as p,N as r,U as s,F as t,ii as u,H as v,J as w,ni as x,ns as y,tn as z};