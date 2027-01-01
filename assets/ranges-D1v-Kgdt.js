import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{M as t,P as n,a as r,c as i,d as a,f as o,g as s,h as c,j as l,l as u,o as d,u as f,y as p}from"./algeciras-drive-BGXCH7xw.js";import{D as m,E as h,_ as g,b as _,d as v,f as ee,h as te,i as ne,l as y,n as re,r as b,t as ie,u as x,v as S,w as ae,y as C}from"./network-BqwmUgt4.js";import{a as oe,s as se}from"./roam-BqzgYfkb.js";import{a as ce,i as w,l as T,u as E}from"./graphics-BuRNY9TJ.js";import{A as le,G as ue,K as de,St as et,Tt as tt,_ as nt,et as rt,h as it,it as at,m as ot,n as st,q as ct,t as lt,wt as ut,xt as dt}from"./photography-DP4W2pVf.js";import{n as en,t as tn}from"./urban-DaZMRPax.js";var nn,rn;function an(){return(an=e((()=>{ut(),nn=new Map,rn=new WeakMap,ct.prototype.customProgramCacheKey=function(){let e=this.onBeforeCompile,t=rn.get(e);if(t===void 0){let n=e.toString();nn.has(n)||nn.set(n,`p`+nn.size),rn.set(e,t=nn.get(n))}return t}})))()}var on;function sn(){return(sn=e((()=>{ut(),on=rt.prototype.updateMatrix,rt.prototype.updateMatrix=function(){let e=this.position,t=this.quaternion,n=this.scale,r=this.parent,i=this.lastPlace;i&&this.matrixAutoUpdate&&this.lastParent===r&&(!r||r.isScene||r.matrixAutoUpdate&&r.matrixWorldAutoUpdate)&&i[0]===e.x&&i[1]===e.y&&i[2]===e.z&&i[3]===t._x&&i[4]===t._y&&i[5]===t._z&&i[6]===t._w&&i[7]===n.x&&i[8]===n.y&&i[9]===n.z||(on.call(this),i||=this.lastPlace=new Float64Array(10),this.lastParent=r,i[0]=e.x,i[1]=e.y,i[2]=e.z,i[3]=t._x,i[4]=t._y,i[5]=t._z,i[6]=t._w,i[7]=n.x,i[8]=n.y,i[9]=n.z)}})))()}var D,cn,ln,un,dn;function er(){return(er=e((()=>{ut(),D=(e,t,n)=>new dt(e,t,n),cn=D(.734,.884,.978).normalize(),ln={skyAmbient:{value:D(.325,.399,.51)},sunTint:{value:D(1.237,1.116,.904)},hazeTint:{value:D(.72,.8,.86)},nightK:{value:0},lampK:{value:0},wetK:{value:0},skyZenith:{value:D(.2,.45,.8)},skyGlow:{value:D(1,.85,.6)},sunTrue:{value:D(0,1,0)},moonTrue:{value:D(0,-1,0)},sunVec:{value:cn},litK:{value:0},shopK:{value:0},blaze:{value:new et(0,-1e5,0,0)},lampSpan:{value:D(0,0,0)},lamps:{value:Array.from({length:14},()=>new et(0,-1e5,0,1))}},un={cover:{value:.4},gloom:{value:0},capK:{value:0},time:{value:0},wind:{value:.004},rock:{value:D(1,0,.06)},flash:{value:0}},dn=`
  uniform vec3 skyAmbient,sunTint,hazeTint,skyZenith,skyGlow,sunTrue,moonTrue,sunVec;
  uniform float nightK,lampK,wetK,litK,shopK;
  uniform vec4 lamps[14],blaze;
  uniform vec3 lampSpan;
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
    if(lampK<.02||distance(p.xz,lampSpan.xy)>lampSpan.z)return shot;
    float s=0.;
    for(int i=0;i<14;i++){
      vec3 d=p-lamps[i].xyz;
      float k=max(0.,1.-length(d)/lamps[i].w);
      s+=k*k*(1.-.85*smoothstep(-.6,1.6,d.y));
    }
    return vec3(1.,.6,.25)*min(s,1.1)*lampK+shot;
  }
`})))()}function*tr(e,t,n){let{notes:r}=e,i=0,a=performance.now(),o=()=>{t.getImageData(0,0,1,1);let e=performance.now()-a;e>2.2?cr=Math.max(1,cr*.5):e<1&&i>=cr&&(cr=Math.min(30,cr*1.2)),i=0};for(let e=0;e<r.length;e+=3){let s=r[e+1];s?(t[r[e]](...s),(i+=r[e+2])>=cr&&(o(),yield n,a=performance.now())):t[r[e]]=r[e+2]}r.length=0,i&&(o(),yield n)}function nr(){if(lr||dr)return lr;try{lr=new Worker(new URL(new URL(`painter-BWTdDwHG.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),lr.onmessage=({data:e})=>{ei.get(e.id)?.(e.picture),ei.delete(e.id)},lr.onerror=()=>{dr=!0;for(let e of ei.values())e(null);ei.clear()}}catch{dr=!0}return lr}function rr(e,t,n){if(!nr())return;let{notes:r}=e;for(let e=0;e<r.length;e+=3)if(r[e]===`font`&&/Rotulo|Texto|Barlow|Display/.test(r[e+2]))return;let i=[],a=[],o=new Map,s=[],c=new Map,l=e=>{let t=o.get(e);return t===void 0&&(o.set(e,t=a.length),a.push(e)),t},u=e=>{if(typeof e!=`object`||!e)return e;if(c.has(e))return c.get(e);let t;if(e.log)e.id?t={kind:`path`,id:e.id}:e.seen?t={kind:`path`,id:e.id=++ni,log:e.log}:(e.seen=!0,t={kind:`path`,log:e.log});else if(e.recipe?.kind===`gradient`)t=e.recipe;else if(e.recipe){let{image:n,repeat:r,by:i}=e.recipe,a=ti.get(n),o;if(!a){let e=n.getContext?.(`2d`);if(!e)return;ti.set(n,a=++ri),o=e.getImageData(0,0,n.width,n.height)}t={kind:`pattern`,id:a,image:o,repeat:r,by:i}}else if(e.sheet||ti.has(e)){let n=ti.get(e),r;n||(ti.set(e,n=++ri),r=e.sheet,e.sheet=null),t={kind:`sheet`,id:n,image:r}}else if(Array.isArray(e)&&e.every(e=>typeof e==`number`))return e;else return;return s.push(t),c.set(e,-1e9-s.length),-1e9-s.length};for(let e=0;e<r.length;e+=3){let t=r[e+1];if(t){i.push(l(r[e]),t.length);for(let e of t){let t=u(e);if(t===void 0&&e!==void 0)return;i.push(t)}}else{let t=u(r[e+2]);if(t===void 0)return;i.push(l(r[e]),-1,t)}}let d={done:!1,picture:null},f=++ur;return ei.set(f,e=>{d.done=!0,d.picture=e}),lr.postMessage({id:f,size:t,alpha:n,names:a,notes:i,things:s}),r.length=0,d}var ir,ar,or,sr,cr,lr,ur,dr,ei,ti,ni,ri;function ii(){return(ii=e((()=>{ir=new Set([`fill`,`stroke`,`fillRect`,`strokeRect`,`clearRect`,`fillText`,`strokeText`,`drawImage`]),ar=new Set([`save`,`restore`,`scale`,`rotate`,`translate`,`transform`,`setTransform`,`resetTransform`,`setLineDash`]),or=new URLSearchParams(location.search).get(`pintor`)!==`0`,sr=class{get drawn(){for(let e=0;e<this.notes.length;e+=3)if(ir.has(this.notes[e]))return!0;return!1}constructor(){let e=document.createElement(`canvas`);e.width=e.height=1,this.state=e.getContext(`2d`,{willReadFrequently:!0}),this.notes=[]}};for(let[e,{value:t,set:n}]of Object.entries(Object.getOwnPropertyDescriptors(CanvasRenderingContext2D.prototype)))n?Object.defineProperty(sr.prototype,e,{get(){return this.state[e]},set(t){this.state[e]=t,this.notes.push(e,null,t)}}):typeof t!=`function`||e===`constructor`||(e===`createPattern`?sr.prototype[e]=function(e,t){let n=this.state.createPattern(e,t),r=n.setTransform;return n.recipe={kind:`pattern`,image:e,repeat:t,by:null},n.setTransform=function(e){r.call(n,e),n.recipe.by=e&&[e.a,e.b,e.c,e.d,e.e,e.f]},n}:/^create.*Gradient$/.test(e)?sr.prototype[e]=function(...t){let n=this.state[e](...t),r=n.addColorStop;return n.recipe={kind:`gradient`,name:e,at:t,stops:[]},n.addColorStop=function(e,t){r.call(n,e,t),n.recipe.stops.push([e,t])},n}:/^(create|get|is|measure)/.test(e)?sr.prototype[e]=function(...t){return this.state[e](...t)}:sr.prototype[e]=function(...t){ar.has(e)&&this.state[e](...t),this.notes.push(e,t,ir.has(e)?typeof this.state[/^stroke/.test(e)?`strokeStyle`:`fillStyle`]==`string`?1:6:0)});cr=16,lr=null,ur=0,dr=typeof Worker!=`function`||typeof OffscreenCanvas!=`function`||!or,ei=new Map,ti=new Map,ri=ni=0})))()}function ai(e,t,n,r,i,o){if(!w||!u||!s||!w.getExtension(`EXT_color_buffer_float`)||w.getParameter(w.MAX_TEXTURE_SIZE)<Math.max(n,r))return null;let c=[],l=[],d=(e,t,n,r)=>{let i=w.createTexture();l.push(i),w.activeTexture(w.TEXTURE0),w.bindTexture(w.TEXTURE_2D,i);for(let[e,t]of[[w.TEXTURE_MIN_FILTER,w.NEAREST],[w.TEXTURE_MAG_FILTER,w.NEAREST],[w.TEXTURE_WRAP_S,w.CLAMP_TO_EDGE],[w.TEXTURE_WRAP_T,w.CLAMP_TO_EDGE]])w.texParameteri(w.TEXTURE_2D,e,t);return r?r():w.texStorage2D(w.TEXTURE_2D,1,e,t,n),i},p=(e,t)=>d(0,0,0,()=>w.texImage2D(w.TEXTURE_2D,0,w.R16I,a,t,0,w.RED_INTEGER,w.SHORT,e)),m=e=>d(0,0,0,()=>w.texImage2D(w.TEXTURE_2D,0,w.RGBA,w.RGBA,w.UNSIGNED_BYTE,e)),h=(...e)=>{let t=w.createFramebuffer();return c.push(()=>w.deleteFramebuffer(t)),w.bindFramebuffer(w.FRAMEBUFFER,t),e.forEach((e,t)=>w.framebufferTexture2D(w.FRAMEBUFFER,w.COLOR_ATTACHMENT0+t,w.TEXTURE_2D,e,0)),w.drawBuffers(e.map((e,t)=>w.COLOR_ATTACHMENT0+t)),t},g=e=>{let t=w.createProgram();for(let[n,r]of[[w.VERTEX_SHADER,li],[w.FRAGMENT_SHADER,e]]){let e=w.createShader(n);w.shaderSource(e,r),w.compileShader(e),w.attachShader(t,e),w.deleteShader(e)}return w.linkProgram(t),c.push(()=>w.deleteProgram(t)),t},_=null,v=w.createVertexArray();w.bindVertexArray(v),w.pixelStorei(w.UNPACK_ALIGNMENT,2);try{let c=p(u,f),l=p(s,s.length/a),v=m(e),ee=m(t),te=d(w.RGBA16F,n,544),ne=d(w.RG16F,n,544),y=d(w.RGBA16F,n,544),re=d(w.RG16F,n,544),b=d(w.RGBA8,n,544),ie=[[g(ui(!0)),h(te,ne),{uses:v,photo:ee}],[g(ui(!1)),h(y,re),{sheets:te,tones:ne}],[g(di(!0)),h(te),{sheets:y}],[g(di(!1)),h(y),{sheets:te}],[g(ea),h(b),{sheets:y,tones:re,uses:v,north:c,south:l}]];for(let[e,t]of ie)if(w.bindFramebuffer(w.FRAMEBUFFER,t),!w.getProgramParameter(e,w.LINK_STATUS)||w.checkFramebufferStatus(w.FRAMEBUFFER)!==w.FRAMEBUFFER_COMPLETE)throw Error(`landcard: `+w.getProgramInfoLog(e));w.viewport(0,0,n,544);let x=new Uint8Array(n*r*4),S=f/i;for(let e=0;e<r;e+=oi){let t=e-si,a=Math.min(oi,r-e);for(let[e,a,s]of ie){w.useProgram(e),w.bindFramebuffer(w.FRAMEBUFFER,a);let c=t=>w.getUniformLocation(e,t);Object.entries(s).forEach(([e,t],n)=>{w.activeTexture(w.TEXTURE0+n),w.bindTexture(w.TEXTURE_2D,t),w.uniform1i(c(e),n)}),w.uniform2i(c(`size`),n,r),w.uniform1i(c(`top`),t),w.uniform4i(c(`r`),...o),w.uniform1i(c(`southRow`),Math.ceil(S)),w.uniform1i(c(`stride`),i),w.drawArrays(w.TRIANGLES,0,3)}w.readPixels(0,si,n,a,w.RGBA,w.UNSIGNED_BYTE,x,e*n*4)}w.getError()||(_=x)}catch(e){console.warn(e.message)}for(let e=0;e<5;e++)w.activeTexture(w.TEXTURE0+e),w.bindTexture(w.TEXTURE_2D,null);w.activeTexture(w.TEXTURE0),w.bindFramebuffer(w.FRAMEBUFFER,null),w.bindVertexArray(null),w.useProgram(null),w.pixelStorei(w.UNPACK_ALIGNMENT,4),w.viewport(0,0,w.drawingBufferWidth,w.drawingBufferHeight),w.deleteVertexArray(v);for(let e of l)w.deleteTexture(e);for(let e of c)e();return _}var oi,si,ci,li,ui,di,ea;function ta(){return(ta=e((()=>{o(),ce(),oi=512,si=16,ci=`#version 300 es
  precision highp float; precision highp int; precision highp isampler2D;
  uniform ivec2 size;   // of the whole mask
  uniform int top;      // its row at the first one of the strip
`,li=`#version 300 es
  void main(){ gl_Position=vec4(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.,0.,1.); }`,ui=e=>ci+`
  uniform sampler2D ${e?`uses,photo`:`sheets,tones`};
  uniform ivec4 r;      // near, town, streets, sheds
  layout(location=0) out vec4 a; layout(location=1) out vec2 b;
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(0,top);
    a=vec4(0.); b=vec2(0.);
    for(int i=-r.y;i<=r.y;i++){
      ${e?`ivec2 q=ivec2(clamp(p.x+i,0,size.x-1),p.y);
      vec3 u=texelFetch(uses,q,0).rgb;
      vec4 s=vec4(u.r,u.r,u.g,u.b);`:`ivec2 q=ivec2(p.x,clamp(p.y+i,0,size.y-1)-top);
      vec4 s=texelFetch(sheets,q,0);`}
      a+=s*vec4(lessThanEqual(ivec4(abs(i)),r));
      if(abs(i)<2) b+=${e?`vec2(dot(texelFetch(photo,q,0).rgb,vec3(.3,.59,.11)),dot(texelFetch(photo,q,0).rgb,vec3(1.,0.,-1.)))*255.`:`texelFetch(tones,q,0).rg`};
    }
    a/=vec4(2*r+1); b/=3.;
  }`,di=e=>ci+`
  uniform sampler2D sheets; uniform ivec4 r;
  out vec4 a;
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec2 sum=vec2(0.);
    for(int i=-r.w;i<=r.w;i++){
      ivec2 q=${e?`ivec2(clamp(p.x+i,0,size.x-1),p.y)`:`ivec2(p.x,clamp(p.y+i,max(0,-top),min(textureSize(sheets,0).y,size.y-top)-1))`};
      sum+=texelFetch(sheets,q,0).xw*vec2(abs(i)<=r.x,1.);
    }
    sum/=vec2(2*r.xw+1);
    a=vec4(sum.x,texelFetch(sheets,p,0).yz,sum.y);
  }`,ea=ci+`
  uniform sampler2D sheets,tones,uses; uniform isampler2D north,south;
  uniform int southRow,stride;
  out vec4 mask;
  float ramp(float a,float b,float v){ float t=clamp((v-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
  bool below;
  float node(ivec2 p){
    return .05*float(below ? texelFetch(south,clamp(p,ivec2(0),textureSize(south,0)-1),0).r : texelFetch(north,clamp(p,ivec2(0),textureSize(north,0)-1),0).r);
  }
  void main(){
    ivec2 here=ivec2(gl_FragCoord.xy), p=here+ivec2(0,top);
    below=p.y>=southRow;
    ivec2 at=below ? ivec2(p.x,p.y-southRow)*stride*2 : p*stride;
    float X=float(at.x)*6.-10560., Z=float(at.y)*6.+(below ? ${p}. : -9240.), h=node(at);
    mask=vec4(0.);
    if(h<0.) return;
    vec4 s=texelFetch(sheets,here,0); vec2 t=texelFetch(tones,here,0).rg;
    float near=s.x,town=s.y,streets=s.z,sheds=s.w,L=t.x,T=t.y;
    float fall=length(vec2(node(at+ivec2(1,0))-node(at-ivec2(1,0)),node(at+ivec2(0,1))-node(at-ivec2(0,1))))/12.;
    float port=max(ramp(.1,.26,sheds),X>-430. && Z>-1750. && Z<1050. && h<7. && L>74. ? ramp(.34,.1,near*.5) : 0.);
    float flatK=1.-ramp(.13,.24,fall);
    float dense=ramp(.5,.64,near+.22*streets)*(.35+.65*flatK);
    bool casco=X>-965. && X<-492. && Z>-290. && Z<325.;
    float hard=max(max(dense,port*flatK),casco ? .92 : 0.);
    float garden=ramp(.07,.2,near)*(1.-hard);
    float wood=1.-ramp(68.,112.,L);
    float earth=max(ramp(140.,178.,L)*ramp(21.,9.,T),ramp(.05,.16,town)*ramp(112.,150.,L)*.85)*(1.-ramp(.2,.34,fall));
    vec3 c=vec3(hard,max(max(garden,port>dense*.5 ? port : 0.),casco ? ramp(.6,.3,dense) : 0.),clamp(.5-.5*wood+.5*earth,0.,1.));
    mask=vec4(floor(c*255.+1e-3)/255.,texelFetch(uses,p,0).g);
  }`})))()}function na(e){let t=document.createElement(`canvas`);return t.width=k,t.height=A,e(t.getContext(`2d`,{willReadFrequently:!0})),t}function ra(e,t,n=1,r=e){let i=e,a=1/(2*t+1),o=to||=new Float32Array(k*A),s=new Float32Array(k);for(let e=0;e<n;e++){for(let e=0;e<A;e++){let n=e*k,r=n+k-1,s=i[n],c=i[r],l=s*(t+1);for(let e=0;e<t;e++)l+=i[n+e];for(let e=n;e<=r;e++)l+=(e+t<r?i[e+t]:c)-(e-n>t?i[e-t-1]:s),o[e]=l*a}s.fill(0);for(let e=-t-1;e<t;e++){let t=S(0,e)*k;for(let e=0;e<k;e++)s[e]+=o[t+e]}for(let e=0;e<A;e++){let n=C(A-1,e+t)*k,i=S(0,e-t-1)*k,c=e*k;for(let e=0;e<k;e++)s[e]+=o[n+e]-o[i+e],r[c+e]=s[e]*a}i=r}return i}function ia(){let e=na(e=>{e.fillStyle=`#000`,e.fillRect(0,0,k,A),e.globalCompositeOperation=`lighter`;let t=1/(6*O);e.setTransform(t,0,0,t,10563*t,9243*t);let n=e=>e.setTransform(t/2,0,0,t/2,10563*t/2,la-(p-3)*t/2),r=!1,i=i=>{i>10200!==r&&((r=!r)?n(e):e.setTransform(t,0,0,t,10563*t,9243*t))};for(let[,t,n]of y){i(t[1]),e.fillStyle=n===3?`#f0f`:`#f00`,e.beginPath(),e.moveTo(t[0],t[1]);for(let n=2;n<t.length;n+=2)e.lineTo(t[n],t[n+1]);e.fill()}e.strokeStyle=`#0f0`,e.lineJoin=e.lineCap=`round`;for(let t of ae)if(!t.structure&&t.parts.length){i(t.parts[0].z),e.lineWidth=t.w,e.beginPath(),e.moveTo(t.parts[0].x,t.parts[0].z);for(let n of t.parts)e.lineTo(n.X,n.Z);e.stroke()}}),t=[S(1,3/O|0),14/O|0,4/O,S(1,4/O|0)],n=c.image,r=ai(e,n.width===k&&n.height===A?n:na(e=>e.drawImage(n,0,0,k,A)),k,A,O,t);if(r)return r;let o=eo(e),l=eo(na(e=>e.drawImage(n,0,0,k,A))),d=k*A,f=new Uint8Array(d*4),m=new Float32Array(d),h=new Float32Array(d),g=new Float32Array(d),_=new Float32Array(d),v=new Float32Array(d);for(let e=0,t=0;e<d;e++,t+=4)m[e]=o[t]/255,h[e]=o[t+1]/255,g[e]=o[t+2]/255,_[e]=.3*l[t]+.59*l[t+1]+.11*l[t+2],v[e]=l[t]-l[t+2];let ee=ra(m,t[0],2,new Float32Array(d)),te=ra(m,t[1]),ne=ra(h,t[2]),re=ra(g,t[3],2),b=ra(_,1),ie=ra(v,1);to=null;for(let e=0,t=0;e<A;e++)for(let n=0;n<k;n++,t++){let r=e>=la,c=r?s:u,l=n*O*(r?2:1),d=r?(e-la)*O*2:e*O,p=c&&l>0&&d>0&&l<3419&&d<(r?2160:3121)-2,m=l+d*a,[h,g]=ua(n,e),_=p?c[m]*.05:i(h,g);if(_<0)continue;let v=Math.sqrt(p?(c[m+1]*.05-c[m-1]*.05)**2+(c[m+a]*.05-c[m-a]*.05)**2:(i(h+6,g)-i(h-6,g))**2+(i(h,g+6)-i(h,g-6))**2)/12,y=S(j(.1,.26,re[t]),h>-430&&g>-1750&&g<1050&&_<7&&b[t]>74?j(.34,.1,ee[t]*.5):0),x=1-j(.13,.24,v),ae=j(.5,.64,ee[t]+.22*ne[t])*(.35+.65*x),oe=h>-965&&h<-492&&g>-290&&g<325,se=S(ae,y*x,oe?.92:0),ce=j(.07,.2,ee[t])*(1-se),w=1-j(68,112,b[t]),T=S(j(140,178,b[t])*j(21,9,ie[t]),j(.05,.16,te[t])*j(112,150,b[t])*.85)*(1-j(.2,.34,v)),E=t*4;f[E]=255*se,f[E+1]=255*S(ce,y>ae*.5?y:0,oe?j(.6,.3,ae):0),f[E+2]=255*S(0,C(1,.5-.5*w+.5*T)),f[E+3]=o[E+1]}return f}function aa(e,t){let n=t>10200?12:6;return 4*(S(0,C(k-1,v((e+10563)/(n*O))))+S(0,C(A-1,v(t>10200?la+(t-p+3)/(12*O):(t+9243)/(6*O))))*k)}function oa(e,t){let n=aa(e,t);return{hard:no[n]/255,garden:no[n+1]/255*(1-no[n]/255),tone:no[n+2]/255}}function sa(e){let t=e.fragmentShader;if(!t.includes(`vec3 land=`)||!t.includes(`void main(){`))return console.warn(`landcover: unknown hill shader`);e.uniforms.landMask={value:M},e.fragmentShader=t.replace(`void main(){`,(t.includes(`vec2 atlasUV`)?ro.replace(r,``):ro)+`
void main(){`).replace(/vec3 land=[^;]*;/,e=>e+`
        {
          vec3 pigmentL=landCover(p.xz,photo,d,1.).rgb;
          float track=texture2D(landMask,atlasUV(p.xz)).a;
          pigmentL=mix(pigmentL,vec3(.118),smoothstep(.3,.75,track)*(1.-.6*smoothstep(400.,1500.,d)));
          vec3 lit=pigmentL*(skyFill(N)+sunTint*pow(sun,.74));
          lit=mix(lit,pow(hazeTint,vec3(2.2)),.3*smoothstep(38.,540.,d));
          land=mix(land,pow(max(lit,vec3(0.)),vec3(1./2.2)),coverage*(1.-.45*smoothstep(1500.,6000.,d)));
        }`).replace(`.09+.895*depth`,`.09*smoothstep(300.,1500.,d)+.895*depth`),e.needsUpdate=!0}function ca(e,t,n){let r=io.get(v(t/120)*1e4+v(n/120));if(r){e.save(),e.lineCap=e.lineJoin=`round`;for(let[t,n,i]of[[1.42,`#a58e67`],[1,`#b7a07a`],[.34,`#94875f`,[3.1,1.2]]])for(let{path:a,wide:o}of r)e.setLineDash(i||[]),e.lineWidth=t*(o?3.1:1.9),e.strokeStyle=n,e.stroke(a);e.restore()}}var O,k,A,la,ua,da,j,eo,to,no,M,ro,io,ao,oo;function so(){return(so=e((()=>{ut(),t(),o(),te(),oe(),ce(),tn(),ta(),n({get landAt(){return oa},get landMask(){return M},get landBase(){return da},get landGLSL(){return ro}}),O=T||w.getParameter(w.MAX_TEXTURE_SIZE)<4201?2:1,k=v(a/O),A=v(d/O),la=f/O,ua=(e,t)=>t<la?[e*O*6-10560,t*O*6-9240]:[e*O*12-10560,(t-la)*O*12+p],da=`#c9bba5`,j=(e,t,n)=>{let r=S(0,C(1,(n-e)/(t-e)));return r*r*(3-2*r)},eo=e=>e.getContext(`2d`).getImageData(0,0,k,A).data,no=ia(),M=new le(no,k,A,at),M.minFilter=de,M.magFilter=ue,M.generateMipmaps=!0,M.needsUpdate=!0,ro=r+`
  uniform sampler2D landMask;
  float landHash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*37.7);}
  float landNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(landHash(i),landHash(i+vec2(1.,0.)),f.x),mix(landHash(i+vec2(0.,1.)),landHash(i+vec2(1.)),f.x),f.y);
  }
  // Where it is not needed at all ('need' is 0) only the mask is read.
  vec4 landCover(vec2 p,vec3 aerial,float d,float need){
    vec4 m=texture2D(landMask,atlasUV(p));
    if(need<=0.)return vec4(0.,0.,0.,1.);
    float close=1.-smoothstep(120.,620.,d);
    float broad=landNoise(p*.021)*.6+landNoise(p*.057+7.3)*.4;
    float mid=close>0.?mix(.5,landNoise(p*.19+3.1)*.6+landNoise(p*.47)*.4,close):.5;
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
`,io=new Map,ao=ne.map(([,e])=>{let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a=0;a<e.length;a+=2)t=C(t,e[a]),r=S(r,e[a]),n=C(n,e[a+1]),i=S(i,e[a+1]);return{p:e,x:t,z:n,X:r,Z:i}}),oo=(e,t)=>ao.some(n=>e>n.x&&e<n.X&&t>n.z&&t<n.Z&&se(e,t,n.p));for(let[e,t]of en.paths){if(e!==0&&e!==5)continue;let n=0,r=0;for(let e=0;e<t.length;e+=2,r++){let r=oa(t[e],t[e+1]);r.hard<.3&&r.garden<.45&&!oo(t[e],t[e+1])&&n++}if(n<r*.7)continue;let i=new Path2D,a=new Set;for(let e=0;e<t.length;e+=2){if(i.lineTo(t[e],t[e+1]),!e)continue;let n=t[e-2],r=t[e-1],o=t[e],s=t[e+1];for(let e=v((C(n,o)-3)/120);e<=v((S(n,o)+3)/120);e++)for(let t=v((C(r,s)-3)/120);t<=v((S(r,s)+3)/120);t++)a.add(e*1e4+t)}for(let t of a)io.has(t)||io.set(t,[]),io.get(t).push({path:i,wide:e===0})}})))()}function co(e){return nd.has(e)||nd.set(e,new N.Color(e)),nd.get(e)}function lo(e,t,n,r,i=1){let a=L.length/3,o=co(r),s=o.r*i,c=o.g*i,l=o.b*i;L.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2]),R.push(s,c,l,s,c,l,s,c,l),z.push(a,a+1,a+2)}function uo(e,t,n,r,i,a=1){let o=L.length/3,s=co(i),c=s.r*a,l=s.g*a,u=s.b*a;L.push(e[0],e[1],e[2],t[0],t[1],t[2],n[0],n[1],n[2],r[0],r[1],r[2]),R.push(c,l,u,c,l,u,c,l,u,c,l,u),z.push(o,o+1,o+2,o,o+2,o+3)}function es(e=du){let t=new N.BufferGeometry;return t.setAttribute(`position`,new N.Float32BufferAttribute(L,3)),t.setAttribute(`color`,new N.Float32BufferAttribute(R,3)),t.setIndex(z),L=[],R=[],z=[],new N.Mesh(t,e)}function ts(e,t,n,r,i,a,o,s=0){let c=x(s)*r/2,l=m(s)*r/2,u=-m(s)*a/2,d=x(s)*a/2,f=[[e-c-u,t,n-l-d],[e+c-u,t,n+l-d],[e+c+u,t,n+l+d],[e-c+u,t,n-l+d]],p=f.map(([e,t,n])=>[e,t+i,n]);for(let e=0;e<4;e++){let t=(e+1)%4;uo(f[e],f[t],p[t],p[e],o,[.63,.8,1,.52][e])}uo(...p,o,1.12)}function ns(e,t,n,r,i,a,o){let s=ee(n-e,r-t)||1,c=(r-t)*i/s/2,l=(e-n)*i/s/2;uo([e-c,a,t-l],[e+c,a,t+l],[n+c,a,r+l],[n-c,a,r-l],o)}function rs(e,t,n,r,i,a,o=12){let s=[e+r,t,n];for(let c=1;c<=o;c++){let l=c*2*re/o,u=[e+r*x(l),t,n+i*m(l)];lo([e,t,n],s,u,a),s=u}}function is(e,t,n){let r=[];for(let t=0;t<e.length;t+=2)r.push(new N.Vector2(e[t],e[t+1]));for(let i of N.ShapeUtils.triangulateShape(r,[]))lo(...i.map(n=>[e[n*2],t,e[n*2+1]]),n)}function as(e,t,n,r,i,a,o,s=7){let c;for(let l=0;l<=4;l++){let u=l*re/4,d=[];for(let o=0;o<s;o++){let c=o*re*2/s;d.push([e+r*m(u)*x(c),t+i*x(u),n+a*m(u)*m(c)])}if(c)for(let e=0;e<s;e++){let t=(e+1)%s;uo(c[e],c[t],d[t],d[e],o,(1.27-l*.17)*(1+.12*m(e)))}c=d}}function os(e,t,n){let r=g(e,t);rd.has(r)||rd.set(r,[]),rd.get(r).push(r=>{let a=L.length,o=l.fronts.length;n(r);let s=i(e,t);for(let e=o+1;e<l.fronts.length;e+=3)l.fronts[e]+=s;for(let e=a;e<L.length;e+=3)L[e+1]===0?L[e+1]=C(s,i(L[e],L[e+2]))-.6:L[e+1]+=s})}function ss(e,t,n,r,i,a){for(let o=v((e-9)/120);o<=v((n+9)/120);o++)for(let e=v((t-9)/120);e<=v((r+9)/120);e++){let t=o*1e4+e;id.has(t)||id.set(t,{streets:[],zones:[],paths:[],walks:[],markings:[],crossings:[],yields:[],shadows:[],parking:[]}),id.get(t)[i].push(a)}}function cs(e,t,n){if(t?.shadows.length){e.save(),e.lineJoin=`round`,e.beginPath();for(let n of t.shadows){e.moveTo(n[0],n[1]);for(let t=2;t<n.length;t+=2)e.lineTo(n[t],n[t+1]);e.closePath()}for(let[t,r]of n?[n]:ad)e.lineWidth=t,e.strokeStyle=r,e.stroke();e.restore()}}function ls(e){e.uniforms.localAtlas={value:c},e.uniforms.grassPhoto={value:st.grass},e.uniforms.roadPhoto={value:st.asphalt},e.uniforms.stonePhoto={value:st.pavers},e.uniforms.landMask={value:M},e.fragmentShader=`uniform sampler2D roadPhoto,stonePhoto,grassPhoto,localAtlas;
`+ro+e.fragmentShader.replace(`#include <map_fragment>`,`
    #include <map_fragment>
    vec3 paint=diffuseColor.rgb;
    float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
    vec2 uv=vStreetPos.xz;
    vec3 aerial=texture2D(localAtlas,atlasUV(uv)).rgb;
    // Land without a mapped use takes its cover from landcover.js.
    float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
    vec4 land=landCover(uv,aerial,length(cameraPosition-vStreetPos),vacant);
    float soil=vacant*(1.-land.w);
    // Dirt tracks share the grain of the soil around them.
    vec2 hue=paint.gb/max(paint.r,.01);
    float dirt=smoothstep(.31,.35,hue.y)*(1.-smoothstep(.425,.45,hue.y))*smoothstep(.67,.7,hue.x)*step(hue.x,.9);
    soil=max(soil,dirt);
    float dry=smoothstep(.22,.62,aerial.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,land.rgb,vacant);
${ot}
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
${nt}
    diffuseColor.rgb*=1.-.4*wetK*(.6+.4*asphalt)-.25*puddle;
  `)}function us(e){e.uniforms.localAtlas={value:c},e.uniforms.landMask={value:M},e.fragmentShader=`uniform sampler2D localAtlas;
`+ro+e.fragmentShader.replace(`#include <map_fragment>`,`
      #include <map_fragment>
      vec3 paint=diffuseColor.rgb;
      vec3 aerial=texture2D(localAtlas,atlasUV(vStreetPos.xz)).rgb;
      float d=length(cameraPosition-vStreetPos);
      float vacant=1.-smoothstep(.006,.065,distance(paint,vec3(.5841,.4969,.3763)));
      vec4 land=landCover(vStreetPos.xz,aerial,d,vacant);
      // Mean values of the near shader's grain, so a tile keeps its colour
      // when the detailed version replaces it.
      float asphalt=1.-smoothstep(.005,.032,abs(paint.r-paint.b));
      float paved=smoothstep(.22,.37,paint.r)*(1.-smoothstep(.60,.78,paint.r));
      float lawn=step(paint.b+.075,paint.g)*step(paint.r,paint.g+.032);
      vec3 mean=vec3(mix(mix(.86,1.,paved),1.01,asphalt));
      mean=mix(mean,vec3(.8,.82,.7)*(.79+.41*smoothstep(.22,.62,aerial.g)),lawn);
      vec3 mapped=mix(paint*mean,aerial*aerial,(.3-.12*asphalt)*smoothstep(170.,420.,d));
      diffuseColor.rgb=mix(mapped,land.rgb,vacant);
    `)}function ds(e){let t;do t=e.next();while(!t.done);return t.value}function*ec(e,t,n,r=192,i=null){let a=id.get(g(e,t)),o=l.rampCuts.get(g(e,t)),s=e>=-600&&e<=-300&&t>=-840&&t<-120,c=a?.streets.length||s?T?320:n?E?512:960:r:a?.walks.length||a?.lanes?n?T?256:512:r:96,u=document.createElement(`canvas`);u.width=u.height=c+4;let d=u.getContext(`2d`,{alpha:!!o,willReadFrequently:!0}),f=i&&!i.now&&!o,p=new sr,m=f?function*(e){yield e}:e=>tr(p,d,e);p.fillStyle=da,p.fillRect(0,0,c+4,c+4);let h=c/120;if(p.setTransform(h,0,0,h,2-e*h,2-t*h),a){for(let{path:e,color:t,edge:n}of a.zones)p.fillStyle=t,p.fill(e),n&&(p.strokeStyle=t,p.lineWidth=n,p.lineJoin=`round`,p.stroke(e));yield*m(`zones`),l.paintPaths(p,a,t),ca(p,e,t),yield*m(`paths`),l.groundDetails(p,e,t,n),yield*m(`details`),l.paintRinconcillo(p,e,t,n),l.paintStreets(p,a,e,t,n),yield`streets`,yield*m(`asphalt`),typeof l.finishRinconcillo==`function`&&l.finishRinconcillo(p,e,t,n)}if(a||(l.paintWaterfront(p,e,t),l.paintRinconcillo(p,e,t,n)),n&&a?.shadows.length)for(let e of ad)cs(p,a,e),yield*m(`shade`);l.paintTreeWells(p,n),a?.parking.length&&l.paintParkedShadows(p,a.parking),o&&(p.globalCompositeOperation=`destination-out`,p.fillStyle=p.strokeStyle=`#000`,p.lineWidth=.14,p.fill(o),p.stroke(o));let _=u;if(f){let e=p.notes.slice(),t=rr(p,c+4,!1);if(t)for(;!t.done&&!i.now;)yield`wait`;t?.picture?_=t.picture:(p.notes=e,yield*tr(p,d,`last`))}else yield*m(`last`);let v=new N.CanvasTexture(_);return v.colorSpace=N.SRGBColorSpace,v.flipY=!1,v.repeat.setScalar(c/(c+4)),v.offset.setScalar(2/(c+4)),v.anisotropy=T?1:E?2:8,n&&(v.minFilter=N.LinearFilter,v.generateMipmaps=!1),v}function tc(e,t,n){return ds(ec(e,t,n))}function nc(e,t){let n=sd.clone(),r=n.attributes.position,a=new Float32Array(1323);for(let n=0;n<441;n++){let o=e+n%21*6,s=t+v(n/21)*6;r.setXYZ(n,o,i(o,s),s);let c=S(.65,C(1.13,.97+.024*(i(o+6,s+6)-i(o-6,s-6))));a[n*3]=a[n*3+1]=a[n*3+2]=c}return n.setAttribute(`color`,new N.BufferAttribute(a,3)),l.cutQuay(n,e,t)}function rc(e,t,n,r,i){let a=new N.MeshBasicMaterial({map:i||tc(e,t,n),alphaTest:l.rampCuts.has(g(e,t))?.5:0,fog:!1,vertexColors:!0});return a.onBeforeCompile=n&&!T?ls:us,l.lightMaterial(a,`ground`),new N.Mesh(r||nc(e,t),a)}function ic(e,t){let n=[],r=[],i=new Map;function a(e,r,a=0){let o=(e+t)*1e4+r+t+a*1e6,s=i.get(o);return s===void 0&&(s=n.length/3,n.push(e,a,r),i.set(o,s)),s}for(let i=-t;i<t;i+=24)for(let o=-t;o<t;o+=24){let t=S(b(i+12),b(o+12));if(t<e)continue;let s=a(i,o),c=a(i+24,o),l=a(i+24,o+24),u=a(i,o+24);if(t!==e+12){r.push(s,c,u,c,l,u);continue}let d=a(i+12,o+12),f=[s,c,l,u];for(let t=0;t<4;t++){let i=f[t],o=f[(t+1)%4],s=n[3*i],c=n[3*i+2],l=n[3*o]-s,u=n[3*o+2]-c,p=i;if(S(b(s+l/2),b(c+u/2))===e)for(let e=1;e<4;e++){let t=a(s+l*e/4,c+u*e/4);r.push(p,t,d),p=t}r.push(p,o,d)}}function o(e,t,n,i){let o=a(e,t),s=a(n,i),c=a(e,t,-125),l=a(n,i,-125);r.push(o,s,c,s,c,l)}for(let e of[-1,1])for(let n=-t;n<t;n+=24)o(n,t*e,n+24,t*e),o(t*e,n,t*e,n+24);let s=new N.BufferGeometry;return s.setIndex(r),s.setAttribute(`position`,new N.BufferAttribute(new Float32Array(n.length),3).setUsage(N.DynamicDrawUsage)),s.userData={offsets:new Int16Array(n),outer:t},s}function ac(e,t,n){let r=v(e/120)*120+60,i=v(t/120)*120+60,a=T?492:E?684:1020;l.setPanorama(r,i,a),V&&V.geometry.userData.outer===a||(V&&(V.geometry.dispose(),F.remove(V)),V=new N.Mesh(ic(120*n+60,a),l.hillMaterial),V.frustumCulled=!1,V.renderOrder=2,F.add(V));let o=V.geometry.attributes.position,s=oc(e,t);H.array=o.array,o.array=s,H.x=H.z=NaN,o.needsUpdate=!0}function oc(e,t){let{offsets:n}=V.geometry.userData,r=v(e/120)*120+60,a=v(t/120)*120+60;if(H.array?.length!==n.length)H.array=new Float32Array(n.length);else if(H.x===r&&H.z===a)return H.array;H.x=r,H.z=a;let o=H.array;for(let e=0;e<n.length;e+=3){let t=r+n[e],s=a+n[e+2];o[e]=t,o[e+1]=i(t,s)+n[e+1],o[e+2]=s}return o}function sc(e,t){return e*12+(T?8:E?4:0)+t}function cc(e){let t=e.geometry,n=t.index?.array,r=t.attributes.position?.array;if(!n||!r||e.isInstancedMesh)return!0;let i=(T?[0,120,120,240]:E?[0,120,240,360]:[0,120,240,420])[J]/(T?290:E?440:790),a=(2.5*i)**2,o=.7*i,s=Array.isArray(e.material)?e.material:null,c=s?t.groups:[{start:0,count:n.length,materialIndex:0}],u=new Int32Array(r.length/3).fill(-1),d=new Uint32Array(n.length),f=[],p=[],m=0,h=0;for(let{start:t,count:i,materialIndex:g}of c){let c=s?s[g]:e.material,_=m,v=c===l.foliage;if(J!==q||!v&&c!==l.rails){for(let e=t;e<t+i;e+=3){let t=n[e],i=n[e+1],s=n[e+2];if(!v){let e=r[3*i]-r[3*t],n=r[3*i+1]-r[3*t+1],c=r[3*i+2]-r[3*t+2],l=r[3*s]-r[3*t],u=r[3*s+1]-r[3*t+1],d=r[3*s+2]-r[3*t+2],f=l-e,p=u-n,m=d-c,h=S(e*e+n*n+c*c,l*l+u*u+d*d,f*f+p*p+m*m);if(h<a)continue;let g=n*d-c*u,_=c*l-e*d,v=e*u-n*l;if(g*g+_*_+v*v<o*o*h)continue}for(let e of[t,i,s])u[e]<0&&(u[e]=h++),d[m++]=u[e]}m>_&&(f.push([_,m-_]),p.push(c))}}if(!m)return!1;if(m<n.length||h<u.length){for(let[e,n]of Object.entries(t.attributes)){let r=n.itemSize,i=n.array,a=new i.constructor(h*r);for(let e=0;e<u.length;e++)if(u[e]>=0)for(let t=0;t<r;t++)a[u[e]*r+t]=i[e*r+t];t.setAttribute(e,new N.BufferAttribute(a,r,n.normalized))}t.setIndex(new N.BufferAttribute(h<65536?new Uint16Array(d.subarray(0,m)):d.slice(0,m),1))}return s&&(t.clearGroups(),p.length===1?e.material=p[0]:(e.material=p,f.forEach(([e,n],r)=>t.addGroup(e,n,r)))),!0}function lc(e){let t=Y.get(e),n=K.has(e);t&&(t.visible=!n),rf[sf(e)]=n||Y.has(e)?255:0,af.needsUpdate=!0}function uc(){for(let e of[...Y.values(),...nf])e&&ll(e);Y.clear(),nf.length=dd.length=ef=0,rf.fill(0),af.needsUpdate=!0}function dc(e,t,n){let r=ld(),i=ud(),a=new Set,o=sc(0,0);o!==tf&&(uc(),tf=o),dd=[],rf.fill(0);for(let t=-i;t<=i;t++)for(let n=-i;n<=i;n++){let i=e+t*1e4+n;a.add(i),Y.has(i)||K.has(i)?lc(i):S(b(t),b(n))<=r||X?.id===i&&X.tier===q||(rd.has(i)?dd.push({id:i,tier:q,cacheKey:sc(i,q),distance:ee(t,n)}):(Y.set(i,null),lc(i)))}dd.sort((e,t)=>e.distance-t.distance);for(let[e,t]of Y)a.has(e)||(Y.delete(e),t&&(t.visible=!1,nf.push(t)));af.needsUpdate=!0}function el(e){let t=e.geometry,n=t.attributes.position.array,r=1/0,i=1/0,a=1/0,o=-1/0,s=-1/0,c=-1/0;for(let e=0;e<n.length;e+=3)r=C(r,n[e]),i=C(i,n[e+1]),a=C(a,n[e+2]),o=S(o,n[e]),s=S(s,n[e+1]),c=S(c,n[e+2]);t.boundingBox=new N.Box3(new N.Vector3(r,i,a),new N.Vector3(o,s,c)),t.boundingSphere=t.boundingBox.getBoundingSphere(new N.Sphere),e.frustumCulled=e.matrixAutoUpdate=!1}function tl(){cf={pos:L,colors:R,meshIndices:z,seed:ed,fronts:l.swapFronts()},L=[],R=[],z=[]}function nl(e,t,n=E?[$]:[$,ap]){let r=P.getRenderTarget(),i=P.info.autoReset;rp.geometry=e.geometry,rp.material=e.material,P.info.autoReset=!1;for(let e of n)P.setRenderTarget(e),t();P.setRenderTarget(r),P.info.autoReset=i}function rl(e){let t=[e.material].flat().filter(e=>!op.has(e));if(!t.length)return t;nl(e,()=>P.compile(np,ip));for(let e of t)op.add(e);return t}function il(){if(!sp){for(let e of l.spares||[])e();l.spares=null;let e=new Set;sp=[],F.traverse(t=>{if(!t.material||!t.geometry)return;let n=[t.material].flat().map(e=>e.id).join()+(t.isInstancedMesh?t.instanceColor?`c`:`i`:``);e.has(n)||(e.add(n),sp.push(t))})}let e=sp.pop();if(!e)return;let t=P.getRenderTarget(),n=e.children;e.children=[];for(let t of E?[$]:[$,ap])P.setRenderTarget(t),P.compile(e,uu,F);e.children=n,P.setRenderTarget(t)}function al(){let e=P.getRenderTarget();for(let e of E?[$]:[$,ap])P.setRenderTarget(e),P.compile(F,uu);P.setRenderTarget(e)}function ol(e,t){let{start:n,count:r}=e.geometry.drawRange;e.geometry.setDrawRange(0,0),nl(e,()=>P.render(np,ip),[t]),e.geometry.setDrawRange(n,r)}function*sl(e){let{id:t,gx:n,gz:r}=e,i=e.tier===0,a=e.tier===q,o=rd.get(t);if(o)for(let e=0;e<o.length;e++){ed=t*179+e*2171;let n=o[e](!a);if(n?.next)for(let e of n)yield`piece`;yield`piece`}a&&(l.freshTrees.length=0);let s=e.cell=new N.Object3D;s.matrixAutoUpdate=s.matrixWorldAutoUpdate=!1;let c=null,u=0;if(!a){if(c=yield*ec(n,r,i,e.tier===1&&!E?384:192,e),yield`paint`,s.add(rc(n,r,i,e.patch?.geometry,c)),u=c.image.width*c.image.height*(c.image.close?4:8),yield`ground`,l.plantSteps){let e=c.image,t=e.getContext?void 0:new sr;if(yield*l.plantSteps(n,r,i,e,t),t?.drawn){let n=document.createElement(`canvas`),r=n.getContext(`2d`,{alpha:!1,willReadFrequently:!0});n.width=e.width,n.height=e.height,r.drawImage(e,0,0),e.close(),c.image=n,yield*tr(t,r,`plots`)}}yield`plants`}L.length&&s.add(es()),yield`mesh`,l.flushFronts(s),yield`fronts`,a||(l.readLamps?.(s),yield`lamps`);let d=[...s.children];if(e.tier)for(let e of s.children.slice(+!a))cc(e)||(s.remove(e),e.geometry.dispose()),yield`thin`;a||(l.buildStructures(s,t,i),yield`structures`);let f=[];for(let e of s.children){el(e);for(let t of Object.values(e.geometry.attributes))u+=t.array.byteLength;e.geometry.index&&(u+=e.geometry.index.array.byteLength),a||f.push(...rl(e)),yield`bounds`}if(a){let e=s.userData.pieces=[];for(let t of[...s.children]){let n=l.shelve(t);n?(e.push(n),s.remove(t)):f.push(...rl(t)),yield`shelve`}}if(s.userData.bytes=u,!a)for(let{geometry:e}of d)for(let t of[...Object.values(e.attributes),e.index])t?.onUpload(cl);for(;!e.now&&!f.every(cp);)yield`wait`;c&&(P.initTexture(c),c.image.close?.(),yield`texture`);for(let e of E?[$]:[$,ap])for(let t of s.children)ol(t,e),yield`upload`}function cl(){this.array=null}function ll(e){F.remove(e);for(let t of e.children)t.geometry.dispose();if(e.userData.pieces){e.userData.pieces.forEach(l.unshelve);return}let t=e.children[0].material;t.map.dispose(),t.dispose()}function ul(e){let t=X,n=l.streamLog;e===1/0&&(t.now=!0),cf&&=({pos:L,colors:R,meshIndices:z,seed:ed}=cf,l.swapFronts(cf.fronts),null),J=t.tier;let r,i=n&&performance.now();do{if(r=t.steps.next(),n){let e=performance.now();n(r.value||`end`,e-i,t),i=e}if(r.done)break;if(r.value===`wait`&&!t.now)return J=0,tl(),!1}while(performance.now()<e);return J=0,r.done?(cf=X=null,eu(t),!0):(tl(),!0)}function dl({id:e,cell:t,stale:n}){t.userData.shell=!0;let r=Math.round((e-W)/1e4),i=e-W-r*1e4;if(n||W===null||S(b(r),b(i))>ud())return ll(t);ef+=t.userData.bytes,Y.set(e,t),F.add(t),lc(e)}function eu(e){if(e.tier===q)return dl(e);let{id:t,cacheKey:n,cell:r,patch:i}=e,a=G.indexOf(e);if(a>=0&&G.splice(a,1),i&&(F.remove(i),i.geometry!==r.children[0].geometry&&i.geometry.dispose()),e.stale||n!==sc(t,e.tier))return ll(r);if(cd+=r.userData.bytes,U.set(n,r),a<0)r.visible=!1;else{let e=K.get(t);e&&(e.visible=!1),K.set(t,r),lc(t)}F.add(r),e.distance<=1e4&&(lp=!0),lp&&!G.some(e=>e.distance<=1e4)&&(lp=!1,l.lastSunX=1/0)}function tu(e){X&&X!==e&&ul(1/0),X!==e&&(X=e,e.steps=sl(e)),ul(1/0)}function nu(e=!1){e&&uc();let t=nf.pop();t&&(ef-=t.userData.bytes,ll(t));let n=e?0:T?18:E?44:80,r=(T?20:E?64:160)*1024*1024;if(!(U.size<=n&&cd<=r)){for(let[t,i]of U)if((!i.visible||e)&&(ll(i),U.delete(t),cd-=i.userData.bytes,!e||U.size<=n&&cd<=r))break}}function ru(){tp.length=dd.length=0,X&&(X.stale=!0,ul(1/0));for(let{patch:e}of G)e&&(F.remove(e),e.geometry.dispose());G=[]}function iu(e,t,n,r,i){var a;let o=e+t*1e4+n,s=(v(r/120)+t)*120,c=(v(i/120)+n)*120,l=(a=S(b(t),b(n)))<=+!T?0:a>ld()?q:T?2:a-1;return{id:o,gx:s,gz:c,tier:l,cacheKey:sc(o,l)}}function au(e){for(let t=0;t<q;t++){let n=U.get(sc(e,t));if(n)return n}}function ou(e,t,n,r){let i=new Map(K),a=G;G=[],tp.length=0,ep=``;for(let e of i.values())e.visible=!1;K.clear();let o=ld();ac(t,n,o);for(let r=-o;r<=o;r++)for(let s=-o;s<=o;s++){let o=iu(e,r,s,t,n),{id:c,gx:u,gz:d,cacheKey:f}=o,p=U.get(f),m=p||i.get(c)||au(c);if(m&&(m.visible=!0,K.set(c,m)),p){U.delete(f),U.set(f,p);continue}let h=S(0,b(u+60-t)-60),g=S(0,b(d+60-n)-60),_=h*h+g*g,v=(X?.cacheKey===f?X:a.find(e=>e.cacheKey===f))||o;!m&&!v.patch&&(v.patch=new N.Mesh(nc(u,d),l.hillMaterial),v.patch.matrixAutoUpdate=v.patch.matrixWorldAutoUpdate=!1),m||F.add(v.patch),G.push(Object.assign(v,{old:m,distance:_}))}for(let e of a)e.patch&&!G.includes(e)&&(F.remove(e.patch),e!==X&&e.patch.geometry.dispose());G.sort((e,t)=>up(e)-up(t)),dc(e,t,n);for(let{label:t,cell:n}of l.waterfrontSigns){let r=Math.round((n-e)/1e4);t.visible=b(r)<=o&&b(n-e-r*1e4)<=o}if(l.collectCars(e,o),l.opening&&!T)for(let e of l.sheets)P.initTexture(e);if(r)for(;G.length&&G[0].distance<=1225;)tu(G[0])}function su(e,t,n){if(ee(Z,Q)<5)return;let r=Z>0?(v(t/120)+1)*120-t:t-v(t/120)*120,i=Q>0?(v(n/120)+1)*120-n:n-v(n/120)*120;if(C(r/b(Z),i/b(Q))>3.2)return;let a=r/b(Z)<i/b(Q),o=a?Math.sign(Z):0,s=a?0:Math.sign(Q),c=e+o*1e4+s,l=c+`:`+sc(0,0);if(l===ep)return;ep=l,oc(t+o*120,n+s*120),tp.length=0;let u=ld();for(let e=-u;e<=u;e++)for(let r=-u;r<=u;r++){let i=iu(c,e,r,t+o*120,n+s*120),a=U.get(i.cacheKey);a?(U.delete(i.cacheKey),U.set(i.cacheKey,a)):X?.cacheKey!==i.cacheKey&&(i.tier&&au(i.id)||tp.push(Object.assign(i,{distance:1e9,order:i.tier*10-(e*Z+r*Q)*.01})))}tp.sort((e,t)=>e.order-t.order)}function cu(e,t){let n=g(e,t),r=performance.now(),a=C(100,S(1,r-lf)),o=W===null?0:Math.round((n-W)/1e4),s=W===null?0:n-W-o*1e4,c=ee(e-uf,t-df);c>60?Z=Q=0:(Z+=((e-uf)/a*1e3-Z)*.08,Q+=((t-df)/a*1e3-Q)*.08),uf=e,df=t,lf=r,W!==n&&(W=n,ou(n,e,t,c>60||b(o)>1||b(s)>1||!K.size));let u=!!l.craft&&!l.walker&&l.cy>i(e,t)+45;for(;!u&&G.length&&!G[0].old&&G[0].distance<=1225;)tu(G[0]);let d=G.length&&!G[0].old,f=l.busy<a*.6?C(2,S(.6,a/16.7)):1,p=(T?1.5:2.5)*f*(d?1.6:1),m=performance.now()+(G.length?p:p*.7);for(;performance.now()<m;){if(!X){if(G.length||su(n,e,t),!(X=G[0]||tp.shift()||dd.shift()))break;if(X.tier===q?Y.has(X.id):U.has(X.cacheKey)){X=null;continue}X.steps=sl(X)}if(!ul(m))break}!G.length&&!X&&l.ready3D&&!l.paintOutline(performance.now()+C(1.2,p))&&il(),nu()}function lu(e,t,n,r,i,a,o=24){rs(e,n+i,t,r,r,a,o);for(let s=0;s<o;s++){let c=s*re*2/o,l=(s+1)*re*2/o,u=e+r*x(c),d=t+r*m(c),f=e+r*x(l),p=t+r*m(l);uo([u,n,d],[f,n,p],[f,n+i,p],[u,n+i,d],a,.83+.23*m(c+.7))}}var N,P,F,uu,du,ed,I,td,nd,L,R,z,rd,id,ad,od,B,sd,V,H,U,W,G,cd,K,q,J,ld,ud,Y,dd,ef,tf,nf,rf,af,of,sf,X,cf,lf,uf,df,Z,Q,ep,tp,np,rp,ip,$,ap,op,sp,cp,lp,up,dp,em;function tm(){return(tm=e((()=>{an(),ut(),sn(),t(),o(),te(),ce(),lt(),it(),er(),ii(),so(),n({get T(){return N},get renderer(){return P},get scene(){return F},get camera(){return uu},get material(){return du},get seed(){return ed},set seed(e){ed=e},get rand(){return I},set rand(e){I=e},get pick(){return td},set pick(e){td=e},get rgb(){return nd},get col(){return co},set col(e){co=e},get pos(){return L},set pos(e){L=e},get colors(){return R},set colors(e){R=e},get meshIndices(){return z},set meshIndices(e){z=e},get tri(){return lo},set tri(e){lo=e},get quad(){return uo},set quad(e){uo=e},get mesh(){return es},set mesh(e){es=e},get box(){return ts},set box(e){ts=e},get strip(){return ns},set strip(e){ns=e},get disc(){return rs},set disc(e){rs=e},get polygon(){return is},set polygon(e){is=e},get blob(){return as},set blob(e){as=e},get cells(){return rd},get add(){return os},set add(e){os=e},get pavement(){return id},get cover(){return ss},set cover(e){ss=e},get shadeWalls(){return cs},set shadeWalls(e){cs=e},get grainBytes(){return od},get grain(){return B},get roadShader(){return ls},set roadShader(e){ls=e},get distantGround(){return us},set distantGround(e){us=e},get surfaceTexture(){return tc},set surfaceTexture(e){tc=e},get patchGrid(){return sd},get patchGeometry(){return nc},set patchGeometry(e){nc=e},get ground(){return rc},set ground(e){rc=e},get hills(){return V},set hills(e){V=e},get hillGrid(){return ic},set hillGrid(e){ic=e},get refreshHills(){return ac},set refreshHills(e){ac=e},get chunks(){return U},get lastChunk(){return W},set lastChunk(e){W=e},get queue(){return G},set queue(e){G=e},get chunkBytes(){return cd},set chunkBytes(e){cd=e},get activeCells(){return K},get shells(){return Y},get shellBytes(){return ef},get pendingShells(){return of},get nearMask(){return af},get tier(){return J},set tier(e){J=e},get chunkKey(){return sc},set chunkKey(e){sc=e},get staticBounds(){return el},set staticBounds(e){el=e},get buildCell(){return tu},set buildCell(e){tu=e},get evictCells(){return nu},set evictCells(e){nu=e},get clearQueue(){return ru},set clearQueue(e){ru=e},get refresh(){return cu},set refresh(e){cu=e},get sky(){return dp},get cylinder(){return lu},set cylinder(e){lu=e}}),N=tt,P=new N.WebGLRenderer({canvas:ie(`game`),context:w,stencil:!1}),P.debug.checkShaderErrors=!1,F=new N.Scene,uu=new N.PerspectiveCamera(63,1,.13,78500),F.background=new N.Color(0xc9ebf5),F.fog=new N.FogExp2(0xb8cdd8,.0016),F.matrixAutoUpdate=!1,du=new N.MeshBasicMaterial({vertexColors:!0,side:N.DoubleSide}),ed=211,I=()=>(ed=Math.imul(ed,1664525)+0x3c6ef35f>>>0)/4294967296,td=e=>e[v(I()*e.length)],nd=new Map,L=[],R=[],z=[],rd=new Map;for(let[e,t,n]of y)os(t[0],t[1],r=>l.building(e,t,r,n));for(let[e,t]of ne)if(!(t[0]===-878.7&&t[1]===-595.2||t[0]===-703.9&&t[1]===-609.3)&&[`park`,`forest`,`wood`,`garden`].includes(e))for(let e=0;e<t.length;e+=10){let n=t[e],r=t[e+1];(_(n,r)?.dist??30)>7&&os(n,r,e=>{l.keepClear?.(n,r)||l.grove(n,r,!1,0,e)})}id=new Map;for(let e of h)ss(C(e.x,e.X),C(e.z,e.Z),S(e.x,e.X),S(e.z,e.Z),`streets`,e);for(let[,e]of y){let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a=0;a<e.length;a+=2)t=C(t,e[a]),r=S(r,e[a]),n=C(n,e[a+1]),i=S(i,e[a+1]);ss(t,n,r,i,`shadows`,e)}ad=[[5.2,`#30343a0e`],[2.62,`#171c2012`],[1.13,`#16191c1e`],[.47,`#181a203a`]];for(let[e,t]of ne){let n=1/0,r=1/0,i=-1/0,a=-1/0,o=new Path2D;for(let e=0;e<t.length;e+=2)n=C(n,t[e]),i=S(i,t[e]),r=C(r,t[e+1]),a=S(a,t[e+1]),o.lineTo(t[e],t[e+1]);o.closePath(),ss(n,r,i,a,`zones`,{path:o,color:e===`beach`?`#dcc795`:e===`water`?`#528392`:e===`pitch`?`#779363`:e===`apron`?`#5b5b5b`:`#899968`,edge:e===`beach`?9:0})}od=new Uint8Array(65536);for(let e=0;e<od.length;e++)od[e]=v(I()*255);B=new N.DataTexture(od,256,256,N.RedFormat),B.wrapS=B.wrapT=N.RepeatWrapping,B.magFilter=N.LinearFilter,B.generateMipmaps=!0,B.minFilter=N.LinearMipmapLinearFilter,B.needsUpdate=!0,(sd=new N.PlaneGeometry(120,120,20,20)).deleteAttribute(`normal`);for(let e=0;e<441;e++)sd.attributes.uv.setY(e,v(e/21)/20);H={array:null,x:NaN,z:NaN},U=new Map,W=null,G=[],cd=0,K=new Map,q=3,J=0,ld=()=>T?1:E?2:3,ud=()=>T?3:E?5:7,Y=new Map,dd=[],ef=0,tf=``,nf=[],rf=new Uint8Array(1024),af=new N.DataTexture(rf,32,32,N.RedFormat),af.unpackAlignment=1,of=()=>dd.length>0||X?.tier===q,sf=e=>{let t=Math.round(e/1e4);return(e-t*1e4&31)*32+(t&31)},cf=X=null,Q=Z=df=uf=lf=0,ep=``,tp=[],np=new N.Scene,rp=new N.Mesh,ip=new N.PerspectiveCamera,$=new N.WebGLRenderTarget(4,4),ap=new N.WebGLRenderTarget(4,4),$.isXRRenderTarget=!0,$.texture.colorSpace=N.SRGBColorSpace,$.texture.internalFormat=`RGBA8`,np.fog=F.fog,np.matrixWorldAutoUpdate=!1,rp.frustumCulled=!1,np.add(rp),op=new WeakSet,sp=null,l.warmShaders=al,cp=e=>{for(let t of P.properties.get(e).programs?.values()||[])if(!t.isReady())return!1;return!0},lp=!1,up=e=>e.distance+(e.old?e.tier?1e6:1e5:0),dp=new N.Mesh(new N.SphereGeometry(2900,36,22),new N.ShaderMaterial({side:N.BackSide,depthWrite:!1,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,uniforms:{...ln,...un},fragmentShader:`
    varying vec3 v;
    uniform float cover,gloom,capK,time,wind,flash;
    uniform vec3 rock;
    ${dn}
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
      for(int i=0;i<${T?3:4};i++){s+=a*vn(p);p=mat2(1.62,1.21,-1.21,1.62)*p+vec2(17.1,9.2);a*=.5;}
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
    }`})),dp.renderOrder=6,F.add(dp),os(-2262,-3674,()=>{for(let e of[-1,1]){ts(-2262+e*58,0,-3674,15,14,144,0xd4dce1,.12),ts(-2262+e*58,13,-3674,19,2,146,0xc73939,.12),ts(-2262,0,-3674+e*72,110,9,10,0xededeb,.12);for(let t of[-1,1]){let n=-2262+e*58,r=-3674+t*68;ts(n,0,r,.9,32,.9,6582395),ts(n,29,r,9,4,1.5,0xfaf9e6)}}});for(let e=0;e<90;e++){let e=-862+I()*120,t=-595+I()*185;e<-867+(t+595)*.34||e>-766+(t+595)*.1||os(e,t,()=>l.grove(e,t))}em=(e,t)=>{let n=m(e*12.9898+t*78.233)*43758.5453;return n-v(n)};for(let e of h){if(e.name===`N-350`&&e.z>-890&&e.z<-475&&e.x<-450||e.name===`Avenida Virgen del Carmen`||e.d<34||e.w<9||e.name===`Avenida Juan Pérez Arriete`)continue;let t=(e.X-e.x)/e.d,n=(e.Z-e.z)/e.d,r=em(e.name?e.name.length*7.1+e.name.charCodeAt(e.name.length>>1):e.route.id,3.7);for(let i=16;i<e.d;i+=32){let a=I()>.5?1:-1,o=em(e.x+i,e.z),s=C(e.d-3,S(3,i+(o-.5)*25)),c=e.x+t*s+n*a*(e.w/2+1.35),u=e.z+n*s-t*a*(e.w/2+1.35);if(o<.22||_(c,u)?.dist<e.w/2+1)continue;let d=oa(c,u);d.hard+d.garden<.3||os(c,u,t=>{e.route.highwayRef&&!e.route.urban||l.principe!==void 0&&l.principe.inZone(c,u)||l.keepClear?.(c,u)||(r<.3?l.palm(c,u,5.6+2.6*o):r<.52?(l.oleander||l.grove)(c,u,1.1+o*.5,0,t):l.grove(c,u,r>.76,0,t))})}}for(let e=0;e<38;e++){let t=em(e*3.1,8.4),n=3190+e*22+(t-.5)*15,r=-370+b(n-3600)*.24+(em(e,2.2)-.5)*9;t<.16||_(r,n)?.dist<7||os(r,n,()=>{i(r,n)>1.6&&!l.keepClear?.(r,n)&&l.palm(r,n,6.4+2.6*t)})}})))()}function nm(e,t){e._matricesTexture=null,e._multiDrawStarts=new Int32Array(t),e._multiDrawCounts=new Int32Array(t),e._multiDrawCount=0,e.isBatchedMesh=!0,e.userData.step=e.geometry.index?.array.BYTES_PER_ELEMENT||1}function rm(e,t,n,r=!1){let i=e._multiDrawStarts,a=e._multiDrawCounts,o=e._multiDrawCount,s=e.geometry.index,c=s?s.array?.BYTES_PER_ELEMENT||e.userData.step:1,l=o?i[o-1]/c+a[o-1]:-1;o&&(l===t||r&&t>l&&t-l<=am())?a[o-1]=t+n-i[o-1]/c:(i[o]=t*c,a[o]=n,e._multiDrawCount++)}var im,am;function om(){return(om=e((()=>{t(),am=()=>im??=l.renderer.extensions.has(`WEBGL_multi_draw`)?0:900})))()}export{P as A,aa as B,id as C,uo as D,L as E,lo as F,ln as G,sr as H,so as I,un as J,dn as K,oa as L,Y as M,dp as N,G as O,J as P,da as R,af as S,is as T,ii as U,sa as V,rr as W,an as X,cn as Y,V as _,K as a,es as b,ts as c,co as d,R as f,B as g,rs as h,N as i,F as j,I as k,uu as l,lu as m,nm as n,os as o,ss as p,er as q,rm as r,as as s,om as t,rd as u,tm as v,td as w,z as x,du as y,M as z};