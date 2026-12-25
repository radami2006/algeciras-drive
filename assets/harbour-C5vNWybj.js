import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{A as t,C as n,O as r,T as i,_ as a,c as o,d as s,f as c,h as l,k as u,l as d,m as f,w as p}from"./algeciras-drive-WigP9QlM.js";import{C as m,T as h,d as g,f as _,g as v,h as y,i as b,n as x,r as S,u as C,v as w,x as ee,y as T}from"./network-Bz0WP2QI.js";import{a as te,s as ne}from"./roam-CQ4qSLdn.js";import{n as re,t as ie}from"./photography-CrEG1tF_.js";import{o as ae,r as oe,s as E}from"./graphics-CHMA7nBR.js";import{C as se,D as ce,E as le,I as ue,L as D,O as de,R as et,T as tt,_ as nt,a as O,b as rt,d as it,h as at,o as k,p as ot,t as A}from"./world-zSVUbB8Q.js";import{D as st,T as ct,w as lt}from"./vegetation-BMUVALeB.js";import{i as ut,r as dt}from"./landmarks-CVWDbjss.js";import{a as en,i as tn,s as nn}from"./streets-BT41f--Z.js";import{n as rn,r as an}from"./raildata-D5_ZuYFB.js";function on(e,t){return e<0?e=0:e>=3421&&(e=s-1),t<0&&(t=0),t<3121?d[t*s+e]:t<ar?-20:f[T(l-1,t-ar)*s+e]}function sn(e,t,n){if(n)return 1;let r=0;for(let n=0;n<8;n++)r=w(r,T(9,o(e+13*Math.cos(n*.785),t+13*Math.sin(n*.785))));return r<1.5?1:r<3.4?0:.5}function cn(){let e=857*rr,t=new Uint8Array(e),n=new Uint8Array(e),r=new Uint8Array(e);N=new Float32Array(e).fill(1e5),P=new Float32Array(e),F=new Float32Array(e);let i=new Uint8Array(e);for(let[e,n]of b){if(e!==`beach`)continue;let r=1e9,i=-1e9,a=1e9,o=-1e9;for(let e=0;e<n.length;e+=2)r=T(r,n[e]),i=w(i,n[e]),a=T(a,n[e+1]),o=w(o,n[e+1]);for(let e=w(1,Math.floor((a-nr)/24)-1);e<=T(1374,(o-nr)/24+2);e++)for(let a=w(1,Math.floor((r-tr)/24)-1);a<=T(855,(i-tr)/24+2);a++){let r=tr+a*24,i=nr+e*24;[[0,0],[20,0],[-20,0],[0,20],[0,-20]].some(([e,t])=>ne(r+e,i+t,n))&&(t[e*857+a]=1)}}for(let e=0;e<1375;e++)for(let t=0;t<856;t++){let i=0,a=0;for(let n=0;n<4;n++){let r=e*4+n,o=r<3121?d:r<ar?null:f;if(!o){a=1;continue}let c=T(r<3121?r:r-ar,2160>r-ar?1e9:l-1)*s+t*4;for(let e=0;e<4;e++)o[c+e]>=ir?i=1:a=1}let o=e*857+t;i&&(n[o]=n[o+1]=n[o+857]=n[o+857+1]=1),a&&(r[o]=r[o+1]=r[o+857]=r[o+857+1]=1)}for(let e=0;e<rr;e++)for(let a=0;a<857;a++){let o=e*857+a,s=on(a*4,e*4)<ir;if(i[o]=+!!s,!(s?n[o]:r[o]))continue;let c=1e5,l=0,u=0;for(let t=-5;t<=5;t++)for(let n=-5;n<=5;n++){let r=on(a*4+n,e*4+t);if(r<ir===s)continue;let i=Math.sqrt(n*n+t*t)*6-(s?T(5.5,6*(r-ir)/(r-ir+22)):3);i<c&&(c=i,l=n,u=t)}c>40||(N[o]=w(0,c),F[o]=s?sn(tr+a*24+l*6,nr+e*24+u*6,t[o]):t[o]?1:.25)}let a=24*1.4142,o=(e,t,n)=>{i[e]===i[t]&&N[t]+n<N[e]&&(N[e]=N[t]+n,F[e]=F[t])};for(let e=1;e<1375;e++)for(let t=1;t<856;t++){let n=e*857+t;o(n,n-1,24),o(n,n-857,24),o(n,n-857-1,a),o(n,n-857+1,a)}for(let e=1374;e>0;e--)for(let t=855;t>0;t--){let n=e*857+t;o(n,n+1,24),o(n,n+857,24),o(n,n+857+1,a),o(n,n+857-1,a)}let c=new Float32Array(e).fill(1e5),u=new Int32Array(e*3),p=0;for(let e=1;e<1375;e++)for(let t=1;t<856;t++){let n=e*857+t;i[n]&&N[n]>=560&&(c[n]=0,N[n]<608&&(u[p++]=n))}let m=[[1,24],[-1,24],[857,24],[-857,24],[858,a],[856,a],[-856,a],[-858,a]];for(let e=0;e<p;e++){let t=u[e],n=c[t],r=t%857;if(!(n>9e3||r<1||r>855||t<857||t>=1178375))for(let e=0;e<8;e++){let r=t+m[e][0],a=n+m[e][1];i[r]&&a<c[r]-.01&&p<u.length&&(c[r]=a,u[p++]=r)}}for(let t=0;t<e;t++)i[t]||(N[t]=-T(N[t],1e4)),P[t]=i[t]?N[t]>=560?1:c[t]>9e4?0:.03+.97*(1-I(90,620,c[t]+N[t]-560)):0;for(let e=1;e<1375;e++)for(let t=1;t<856;t++){let n=e*857+t;if(i[n]||N[n]<-40)continue;let r=0,a=0,o=0;for(let[e]of m)i[n+e]&&(r+=P[n+e],a+=F[n+e],o++);o&&(P[n]=r/o,F[n]=a/o)}}function j(e,t){if(!N){if(!d||!f)return L.far=o(e,t)<.1?60:-60,L.open=0,L.kind=1,L;cn()}let n=w(0,T(855.999,(e-tr)/24)),r=w(0,T(1374.999,(t-nr)/24)),i=n|0,a=r|0,s=n-i,c=r-a,l=a*857+i,u=(1-s)*(1-c),p=s*(1-c),m=(1-s)*c,h=s*c;return L.far=N[l]*u+N[l+1]*p+N[l+857]*m+N[l+857+1]*h,L.open=P[l]*u+P[l+1]*p+P[l+857]*m+P[l+857+1]*h,L.kind=F[l]*u+F[l+1]*p+F[l+857]*m+F[l+857+1]*h,L}function ln(e,t,n,r,i){if(e<=0)return 1;let a=I(3900,8200,r)*(1-I(13400,15600,r)),o=I(8700,9600,n),s=27+62*a+14*o,c=e<13?.077*e:1+.062*(e-13),l=T(8.5,1+e*1.3),u=T(10,1+e*.52),d=t>.5?u+(c-u)*(2*t-1):l+(u-l)*2*t,f=e*(.03+.03*a),p=t>.75?T(c,6)+w(0,f-2):d+f;return p=T(p,i?2.4+e*.1:1e9),p=s*(1-Math.exp(-p/s)),w(1,p+T(1,p/9)*(1.5*sr(n,r)+.5*cr(n,r)))}function M(e,t){let n=o(e,t);if(n>-.93)return n;let r=j(e,t);return-ln(w(r.far,0),r.kind,e,t,r.open<.012)}function un(e,t,n){let i=dr.indexOf(r.weather?.kind??`despejado`);if(!R.mood||r.weather?.k===1&&R.mood!==r.weather.kind)for(let e=0;e<4;e++)ei[e]=+(e===i);R.mood=r.weather?.kind||`despejado`;let a=T(1,e/7),o=0;for(let e=0;e<4;e++)ei[e]+=(+(e===i)-ei[e])*a,o+=ei[e]*ur[e];R.t+=e,R.tall=o,R.rough=w(0,T(1,(o-.27)/.78)),R.eyeX=t,R.eyeZ=n,lr.forEach((e,r)=>{let i=0;for(let t=0;t<4;t++)i+=ei[t]*e.share[t];R.amp[r]=i,R.phase[r]=(e.kx*t+e.kz*n-e.w*R.t)%(2*Math.PI)})}function dn(e,t){if(R.flat||!N)return 0;let{far:n,open:r,kind:i}=j(e,t);if(n<-8)return 0;let a=R.tall*r*or(e,t),o=w(0,T(1,1+n/6)),s=R.t,c=e-R.eyeX,l=t-R.eyeZ,u=_(c,l),d=0,f=a*w(0,T(1,n/34+.3*(1-i)))*o,p=.7+.3*Math.sin(e*.043+t*.021+1.3*Math.sin(t*.017)),m=.7+.3*Math.sin(t*.038-e*.027+1.3*Math.sin(e*.019)),h=1.2*Math.sin(e*.013-t*.019);if(f>.001)for(let e=0;e<6;e++){let t=lr[e],n=1-I(t.length*4,t.length*7.5,u);n&&(d+=f*R.amp[e]*(e%2?m:p)*n*(2*Math.exp(Math.sin(t.kx*c+t.kz*l+R.phase[e]+(e%2?-h:h))-1)-.93))}let g=1-I(150,260,u),v=w(0,i*2-1)*g;return v&&(d+=.42*a*v*I(1,11,n)*(1-I(26,52,n))*(2*Math.exp(Math.sin(n*.419+s*1.3)-1)-.93),d+=T(.085,a*.3)*v*Math.sin(s*.85+e*.021+t*.017)*(1-I(4,18,n))*o),d}function er(){if(j(0,0),!N)return null;let e=new Uint8Array(857*rr*4);for(let t=0,n=0;t<rr;t++)for(let r=0;r<857;r++,n++){let i=tr+r*24,a=nr+t*24,o=N[n],s=n*4;e[s]=Math.round(w(0,T(1,(o+32)/160))*255),e[s+1]=Math.round(Math.sqrt(T(1,(o>0?ln(o,F[n],i,a,P[n]<.012):0)/100))*255),e[s+2]=Math.round(P[n]*255),e[s+3]=Math.round(F[n]*255)}return e}var tr,nr,rr,ir,N,P,F,I,ar,L,or,sr,cr,lr,ur,dr,R,ei,ti,ni;function ri(){return(ri=e((()=>{u(),c(),y(),te(),tr=-10560,nr=-9240,rr=1376,ir=2,F=P=N=null,I=(e,t,n)=>(n=w(0,T(1,(n-e)/(t-e))))*n*(3-2*n),ar=a/6+1540,L={far:1e4,open:1,kind:1},or=(e,t)=>.52+.48*w(I(3900,7600,t)*(1-.5*I(13200,15400,t)),.9*I(8650,9500,e)),sr=(e,t)=>Math.sin(e*.021+1.3*Math.sin(t*.013))*Math.sin(t*.019-e*.006),cr=(e,t)=>Math.sin(e*.097+t*.041)*Math.sin(t*.083-e*.052),lr=[[33,-1.75,[.34,.44,.05,.2]],[18.5,-1.3,[.12,.27,.03,.16]],[27,1.45,[.28,.03,.44,.26]],[14.6,1.95,[.14,.03,.27,.16]],[8.3,-2.2,[.07,.14,.07,.12]],[6.1,1.1,[.05,.09,.14,.1]]].map(([e,t,n])=>{let r=2*Math.PI/e;return{length:e,k:r,kx:r*Math.sin(t),kz:-r*Math.cos(t),w:Math.sqrt(9.81*r),share:n}}),ur=[.27,1.05,.66,.74],dr=[`despejado`,`levante`,`poniente`,`lluvia`],R={t:0,tall:ur[0],rough:0,eyeX:0,eyeZ:0,amp:new Float32Array(6),phase:new Float32Array(6),mood:``,flat:!0,plain:!1},ei=[1,0,0,0],ti=`
  uniform vec4 seaK;                      // tall, time, 1 where waves are drawn, roughness
  uniform vec2 trains[6];  // amplitude, phase
  float bay(vec2 p){return .52+.48*max(smoothstep(3900.,7600.,p.y)*(1.-.5*smoothstep(13200.,15400.,p.y)),.9*smoothstep(8650.,9500.,p.x));}
  void train(vec2 q,vec2 k,float len,vec2 s,float r,inout vec4 o){
    float a=dot(k,q)+s.y,e=2.*exp(sin(a)-1.)*s.x*(1.-smoothstep(len*4.,len*7.5,r));
    o.x+=e-.93*s.x*(1.-smoothstep(len*4.,len*7.5,r));
    o.yz+=e*cos(a)*k;
  }
  // Height, slope x and z, and how near to breaking.
  vec4 swellAt(vec2 p,vec2 q,vec4 chart){
    float d=chart.x,r=length(q),tall=seaK.x*chart.z*bay(p),inside=clamp(1.+d/6.,0.,1.);
    float a=tall*clamp(d/34.+.3*(1.-chart.w),0.,1.)*inside;
    vec4 o=vec4(0.);
    float e1=.7+.3*sin(p.x*.043+p.y*.021+1.3*sin(p.y*.017)),e2=.7+.3*sin(p.y*.038-p.x*.027+1.3*sin(p.x*.019)),bend=1.2*sin(p.x*.013-p.y*.019);
    ${lr.map((e,t)=>`train(q,vec2(${e.kx.toFixed(7)},${e.kz.toFixed(7)}),${e.length.toFixed(1)},vec2(trains[${t}].x*${t%2?`e2`:`e1`},trains[${t}].y${t%2?`-`:`+`}bend),r,o);`).join(`
    `)}
    o*=a;
    o.w=o.x/max(.02,seaK.x);
    float beach=max(0.,chart.w*2.-1.)*(1.-smoothstep(150.,260.,r));
    o.x+=.42*tall*beach*smoothstep(1.,11.,d)*(1.-smoothstep(26.,52.,d))*(2.*exp(sin(d*.419+seaK.y*1.3)-1.)-.93);
    o.x+=min(.085,tall*.3)*beach*sin(seaK.y*.85+p.x*.021+p.y*.017)*(1.-smoothstep(4.,18.,d))*inside;
    return o;
  }`,ni=`
  uniform sampler2D seaChart;
  vec4 chartAt(vec2 p){
    vec4 c=texture2D(seaChart,((p-vec2(${tr}.,${nr}.))/24.+.5)/vec2(857.,${rr}.));
    return vec4(c.x*160.-32.,c.y*c.y*100.,c.zw);
  }`,r.tide=dn,r.seaBed=M,r.sea3={swell:R,look:j,move:un}})))()}function z(e,t,n,r,i,a){let o=[e-r/2,e+r/2],s=[t,t+i],c=[n-a/2,n+a/2],l=(e,t,n)=>[o[e],s[t],c[n]];U(l(0,0,0),l(1,0,0),l(1,1,0),l(0,1,0)),U(l(0,0,1),l(1,0,1),l(1,1,1),l(0,1,1)),U(l(0,0,0),l(0,0,1),l(0,1,1),l(0,1,0)),U(l(1,0,0),l(1,0,1),l(1,1,1),l(1,1,0)),U(l(0,1,0),l(1,1,0),l(1,1,1),l(0,1,1)),U(l(0,0,0),l(1,0,0),l(1,0,1),l(0,0,1))}function ii(e,t=7,n=0){let r=(r,i)=>{let[a,o]=e[r],s=i%t*2*x/t,c=1+n*h(i%t*5.3+r*2.9);return[a*c*C(s),o,a*c*h(s)]};for(let n=0;n+1<e.length;n++)for(let e=0;e<t;e++)U(r(n,e),r(n,e+1),r(n+1,e+1),r(n+1,e))}function B(e,t,n){let r=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],i=_(...r)||1,a=Math.abs(r[1])>i*.9?[1,0,0]:[0,1,0],o=[r[1]*a[2]-r[2]*a[1],r[2]*a[0]-r[0]*a[2],r[0]*a[1]-r[1]*a[0]],s=_(...o),c=o.map(e=>e/s*n),l=[r[1]*c[2]-r[2]*c[1],r[2]*c[0]-r[0]*c[2],r[0]*c[1]-r[1]*c[0]].map(e=>e/i),u=(e,t)=>{let[n,r]=[[1,1],[-1,1],[-1,-1],[1,-1]][t%4];return[0,1,2].map(t=>e[t]+c[t]*n+l[t]*r)};for(let n=0;n<4;n++)U(u(e,n),u(e,n+1),u(t,n+1),u(t,n))}function ai(){oi=[],si=[];let e=[];ra.forEach((t,n)=>{for(t();e.length<oi.length/3;)e.push(n)});let t=ia();return t.setAttribute(`part`,new A.Float32BufferAttribute(e,1)),t}var oi,si,ci,V,H,li,U,ui,di,ea,ta,na,ra,ia,aa,oa,sa;function ca(){return(ca=e((()=>{y(),at(),ci=[1,1,1],V=null,H=e=>{ci=[(e>>16)/255,(e>>8&255)/255,(e&255)/255]},li=(...e)=>{for(let t of e){let e=V?V(t):t;oi.push(...e),si.push(...ci)}},U=(e,t,n,r)=>{li(e,t,n),li(e,n,r)},ui=(e,t,n,r,i)=>{let a=V,o=C(r),s=h(r);V=r=>{let i=[e+r[0]*o-r[2]*s,t+r[1],n+r[0]*s+r[2]*o];return a?a(i):i},i(),V=a},di=()=>{H(0xb8734a),ii([[.02,0],[.1,.12],[.17,.38],[.16,.58],[.06,.72],[.055,.88],[.08,.92]],7);for(let e of[-1,1])B([e*.06,.86,0],[e*.17,.66,0],.018)},ea=()=>{H(5913892),z(0,0,0,.8,.4,.5),H(7031340),z(0,.4,.02,.82,.14,.5),H(0xc9a24a);for(let e of[-.3,.3])z(e,0,0,.07,.56,.53);z(0,.32,.26,.12,.14,.04)},ta=(e,t,n)=>ui(e,t,n,0,()=>{H(2435370),ii([[.2,.02],[.38,.02],[.38,.18],[.2,.18],[.2,.02]],8)}),na=()=>{H(7030322),B([0,.12,-.9],[0,.3,1],.07),B([-.65,.34,.8],[.65,.34,.8],.05);for(let e of[-1,1])B([0,.12,-.9],[e*.55,.3,-.62],.07),B([e*.55,.3,-.62],[e*.75,.5,-.25],.06);for(let e=0;e<6;e++)z(.1*h(e*2),.02,1.15+e*.24,.12,.09,.2)},ra=[()=>{H(6973274),ii([[.3,-.3],[.95,.05],[.8,.55],[.35,.85],[.01,.9]],7,.16)},()=>{H(2759212),ii([[.02,0],[.09,.05],[.08,.12],[.01,.15]],6);for(let e=0;e<22;e++){let t=e*2.4,n=.15+e/22*1.25,r=.26,i=[0,.07,0],a=[r*C(t)*C(n),.07+r*h(n),r*h(t)*C(n)],o=.012;li([i[0]-o*h(t),i[1],o*C(t)],[i[0]+o*h(t),i[1],-.012*C(t)],a)}},()=>{H(0xd2562e);for(let e=0;e<5;e++){let t=e*2*x/5,n=(e,n,r)=>[e*C(t+n),r,e*h(t+n)];li([0,.07,0],n(.07,-.63,.02),n(.26,0,.02)),li([0,.07,0],n(.26,0,.02),n(.07,.63,.02))}},na,()=>ta(0,0,0),()=>{H(9276544),z(0,-.2,0,1.7,1.15,1.2),H(7303257),z(0,.95,0,1.5,.03,1),H(5981746),B([-.25,.9,0],[-.25,1.15,0],.03),B([.25,.9,0],[.25,1.15,0],.03),B([-.25,1.15,0],[.25,1.15,0],.03)},()=>{H(4025178);let e=(e,t)=>.34*Math.max(0,1-_(e,t)/1.5)*(1.2+h(e*5+t*3)),t=(e,t)=>{let n=_(t[0]-e[0],t[2]-e[2]),r=(t[2]-e[2])/n*.016,i=(e[0]-t[0])/n*.016;U([e[0]-r,e[1],e[2]-i],[e[0]+r,e[1],e[2]+i],[t[0]+r,t[1],t[2]+i],[t[0]-r,t[1],t[2]-i])};for(let n=-3;n<3;n++)for(let r=-3;r<3;r++){let i=(t,i)=>{let a=(n+t)*.45,o=(r+i)*.45;return[a,.03+e(a,o),o]};t(i(0,0),i(1,0)),t(i(0,0),i(0,1))}H(0xd98a2e);for(let e=0;e<5;e++)ui(1.2*C(e),.1,1.2*h(e),0,()=>ii([[.01,0],[.09,.09],[.01,.18]],4))},()=>{H(0xa8583f),ii([[.12,.02],[.2,.2],[.17,.38],[.02,.46]],7);for(let e=0;e<8;e++){let t=e*x/4,n=(e,n,r)=>[e*C(t+n),r,e*h(t+n)];B(n(.1,0,.08),n(.36,.25,.05),.035),B(n(.36,.25,.05),n(.58,-.05,.03),.022)}},di,ea,()=>{H(0xe0b21a),ii([[.09,0],[.1,.05],[.1,.5],[.04,.6],[.03,.68]],8),H(3357244),z(0,.66,0,.14,.05,.05)}],ia=()=>{let e=new A.BufferGeometry;return e.setAttribute(`position`,new A.Float32BufferAttribute(oi,3)),e.setAttribute(`color`,new A.Float32BufferAttribute(si,3)),e},aa=[[-12.5,.1,3.9],[-11,1.3,3.5],[-8,2.6,3.1],[-3,3.2,2.7],[4,3.2,2.6],[9,2.9,2.8],[12,2.4,3.1]],oa={trawler(){let e=(e,t)=>{let[n,r,i]=aa[e];return[[t*r*.12,-.6,n+(e?0:1.8)],[t*r*.75,.3,n+(e?0:1.1)],[t*r,1.5,n],[t*r,i,n]]};for(let t of[-1,1])for(let n=0;n+1<aa.length;n++){let r=e(n,t),i=e(n+1,t);for(let e=0;e<3;e++)t===1&&n===3&&e>0||(H(e===2?3103342:8012848),U(r[e],i[e],i[e+1],r[e+1]));H(6109994),B(r[1],r[3],.06),B(i[0],i[1],.05)}H(8012848);let t=e(6,1),n=e(6,-1);for(let e=0;e<3;e++)U(t[e],n[e],n[e+1],t[e+1]);H(7166785),U([-1.3,3.1,-11],[1.3,3.1,-11],[3,2.6,-4],[-3,2.6,-4]),U([-3,2.45,3.4],[3,2.45,3.4],[2.3,2.7,11.8],[-2.3,2.7,11.8]);for(let e of[-1,1])U([e*1.7,2.5,-4],[e*3.1,2.5,-4],[e*3.1,2.45,3.4],[e*1.7,2.45,3.4]);H(0xb9b39c);for(let e of[-1,1]){z(e*1.6,2.5,6.4,.1,1.1,3.6),z(e*1.6,4.4,6.4,.1,.4,3.6);for(let t of[4.65,6.4,8.15])z(e*1.6,3.6,t,.12,.8,.2)}z(0,2.5,4.6,3.2,1.1,.1),z(0,4.8,6.4,3.7,.12,4.2),z(-1.1,2.5,8.2,1,2.3,.1),H(7030322),B([0,4.8,7.5],[.8,9.4,8.2],.09),B([0,2.8,-6],[-1.2,7.8,-6.6],.11),B([-1.2,7.6,-6.6],[.7,9.2,8.2],.025),B([0,3.4,-9],[3.6,.6,-4],.06);for(let e=0;e<5;e++)z(-1+e%3*.9,-.4,-2+e*.8,.7,.5,.6);ui(4.6,-.1,9,.7,na)},container(){H(0x9c4a2c);let e=2.44,t=2.6,n=12.2;for(let r of[-1,1])for(let i=0;i<24;i++){let a=-6.1+i*n/24,o=i%2?.07:0;U([r*(e/2-o),0,a],[r*(e/2-o),0,a+n/24],[r*(e/2-o),t,a+n/24],[r*(e/2-o),t,a])}U([-1.22,t,-6.1],[e/2,t,-6.1],[e/2,t,n/2],[-1.22,t,n/2]),U([-1.22,0,-6.1],[e/2,0,-6.1],[e/2,0,n/2],[-1.22,0,n/2]),U([-1.22,0,-6.1],[e/2,0,-6.1],[e/2,t,-6.1],[-1.22,t,-6.1]),H(8337954);for(let r of[-1,1])U([r*e/2,0,n/2],[r*2.12,0,6.8999999999999995],[r*2.12,t,6.8999999999999995],[r*e/2,t,n/2]);for(let e=0;e<9;e++)ui(-.7+e%3*.7+(e>5?h(e)*2:0),.05+(e<3?.85:0),e<6?2+e%2*2.4:7+e%3*1.5,e>5?e:0,()=>{H(0xd8dad4),z(0,0,0,.62,.84,.6),H(2831416),z(0,.28,.31,.34,.34,.02)});for(let e=0;e<4;e++)ta(2.6+h(e*2)*.8,.02+(e>2?.2:0),3+C(e*2)*.9)},plane(){H(0xe4e4da);let e=[[-3.2,.25,.5],[-2.4,.5,.6],[-.4,.62,.75],[1.6,.4,.75],[4.2,.13,.9]];for(let t=0;t+1<e.length;t++)for(let n=0;n<6;n++){let r=(t,n)=>{let[r,i,a]=e[t],o=n*x/3;return[i*C(o),a+i*h(o),r]};(t!==1||n!==1)&&U(r(t,n),r(t,n+1),r(t+1,n+1),r(t+1,n))}H(0xa8392c),z(-3,1.35,-.6,5.4,.1,1.4),ui(1.6,.9,-.5,.25,()=>z(1.4,0,0,3,.1,1.4)),z(0,.95,3.9,2.9,.06,.7),U([0,.9,3.3],[0,.9,4.4],[0,2.1,4.5],[0,2.1,4]),H(3356730),z(0,.45,-3.3,1.9,.12,.06),B([-.8,.5,-1],[-1.1,0,-1],.05),B([.8,.5,-1],[1,0,-1],.05)},narco(){H(3360591);let e=[[-6,.05,.8],[-5,.7,.75],[-2.5,1.15,.7],[3,1.15,.7],[5,.8,.75],[6.2,.1,.9]];for(let t=0;t+1<e.length;t++)for(let n=0;n<8;n++){let r=(t,n)=>{let[r,i,a]=e[t],o=n*x/4;return[i*C(o),a+i*.75*h(o),r]};(t!==2||n!==2)&&U(r(t,n),r(t,n+1),r(t+1,n+1),r(t+1,n))}H(4019550),z(0,1.5,1.4,.9,.55,1.2),H(1120282),z(0,1.75,.79,.7,.18,.03),H(2239278),B([.3,1.9,2],[.3,3,2],.04),H(9071939);for(let e=0;e<9;e++)ui(1.9+h(e*2.1)*.9,0,-1+e*.42,e,()=>z(0,0,0,.55,.3,.4))},car(){H(0x9fb8a8),z(0,.32,0,1.36,.42,3.2),H(9414808);for(let e of[-1,1])B([e*.6,.74,-.7],[e*.5,1.35,-.25],.04),B([e*.6,.74,1.3],[e*.5,1.35,.7],.04);z(0,1.33,.22,1.12,.06,1.1),H(2369834);for(let e of[-1,1])for(let t of[-1,1.05])ui(e*.62,.26,t,0,()=>{for(let t=0;t<8;t++){let n=(e,t,n)=>[n,t*C(e*x/4),t*h(e*x/4)];U(n(t,.27,-.08),n(t+1,.27,-.08),n(t+1,.27,.08),n(t,.27,.08)),li([e*.08,0,0],n(t,.27,e*.08),n(t+1,.27,e*.08))}});H(0xe9e4c8);for(let e of[-1,1])z(e*.48,.5,-1.62,.2,.18,.05)},amphorae(){for(let e=0;e<34;e++){let t=3.4*Math.sqrt((e+.5)/34),n=e*2.4,r=.9+.6*h(e*7),i=V,a=C(r),o=h(r),s=e*1.7;V=e=>{let r=e[1]*a-e[2]*o,i=e[1]*o+e[2]*a;return[t*C(n)+e[0]*C(s)-i*h(s),r+.1,t*h(n)*1.6+e[0]*h(s)+i*C(s)]},di(),V=i}H(5982772);for(let e=-4;e<5;e++)B([-1.8,.02,e*.9],[1.8,.1,e*.9+.2],.07)}},sa=[{kind:`trawler`,x:426,z:1840,a:.7,roll:.2,up:.3,loot:[[0,-2.5,.1,9,900,`La caja del patrón`],[.8,7,2.7,8,180,`Ánfora que recogió la red`],[5.5,-6,0,10,0,`Aire de una botella olvidada`]]},{kind:`container`,x:-262,z:-330,a:1.3,roll:.06,loot:[[0,-4.6,.1,9,450,`Maleta con billetes mojados`],[3.2,5,0,10,0,`Aire de una botella olvidada`]]},{kind:`amphorae`,x:-112,z:3560,a:.3,loot:[[1,0,.3,8,350,`Ánfora de salazón entera`],[-1.6,3,.2,8,260,`Ánfora de garum`]]},{kind:`narco`,x:2900,z:16398,a:2.1,roll:.15,loot:[[2,3.6,.1,9,800,`Un fardo que nadie va a reclamar`],[-3,0,0,10,0,`Aire de una botella olvidada`]]},{kind:`plane`,x:7545,z:-2415,a:-1.2,pitch:.12,loot:[[0,.3,.5,9,400,`Cartera del piloto`]]},{kind:`car`,x:-53,z:1299,a:.5,loot:[[0,.9,.6,9,250,`Guantera con duros de plata`]]},{kind:`plane`,x:-90,z:-3300,a:2.4,roll:.3,loot:[[1.4,1,.2,9,300,`Reloj de bolsillo`]]},{x:-176,z:3556,a:0,loot:[[0,0,0,8,90,`Cuello de ánfora`]]},{x:-200,z:3700,a:0,loot:[[0,0,0,9,120,`Monedas romanas de Traducta`]]},{x:-120,z:-3440,a:0,loot:[[0,0,0,8,90,`Botijo sin una grieta`]]},{x:2700,z:16560,a:0,loot:[[0,0,0,9,140,`Cofrecillo de latón`]]}]})))()}function la(e,t,n){let r=j(e,t),i=w(1-I(.15,.4,r.open),(1-I(.2,.45,r.kind))*(1-I(60,160,r.far))),a=(1-S(r.kind*2-1))*(1-I(50,130,r.far)),o=nc(e,t,.047),s=w(I(.42,.7,o+a*.9),0)*(1-i*.7);return[s,I(-.05,.25,nc(e+90,t-40,.031))*I(2.4,4,n)*(1-I(17,24,n))*(1-s)*(1-i),i]}function ua(e,t){let n=g(e/6)*6,r=g(t/6)*6;if(n===ac&&r===oc)return;ac=n,oc=r;let i=is.geometry,a=i.attributes.position.array,o=i.attributes.ground.array,s=i.attributes.up.array;for(let e=0,t=0;e<rc;e++)for(let i=0;i<rc;i++,t+=3){let s=n+(i-20)*ic,c=r+(e-20)*ic,l=M(s,c),u=la(s,c,-l);a[t]=s,a[t+1]=l,a[t+2]=c,o[t]=u[0],o[t+1]=u[1],o[t+2]=u[2]}let c=(e,t)=>a[(w(0,T(40,t))*rc+w(0,T(40,e)))*3+1];for(let e=0,t=0;e<rc;e++)for(let n=0;n<rc;n++,t+=3){let r=c(n-1,e)-c(n+1,e),i=c(n,e-1)-c(n,e+1),a=_(r,i,6);s[t]=r/a,s[t+1]=6/a,s[t+2]=i/a}for(let e of[`position`,`ground`,`up`])i.attributes[e].needsUpdate=!0}function da(){let e=[],t=[];for(let n=0;n<8;n++){let r=n*1.05+G(n),i=.06+.5*G(n,3),a=i*C(r*2.3),o=i*h(r*2.3),s=.035+.012*G(n,5),c=C(r)*s,l=h(r)*s,u=.75+.35*G(n,9),d=.22*G(n,7);for(let r=0;r<2;r++){let i=r/2,s=(r+1)/2,f=1-i*i*.5,p=r===1?.15:1-s*s*.5,m=d*i*i,h=d*s*s,g=[[a-c*f-l*6*m,i*u,o-l*f+c*6*m],[a+c*f-l*6*m,i*u,o+l*f+c*6*m],[a+c*p-l*6*h,s*u,o+l*p+c*6*h],[a-c*p-l*6*h,s*u,o-l*p+c*6*h]];for(let r of[0,1,2,0,2,3])e.push(...g[r]),t.push(G(n,1))}}let n=new A.BufferGeometry;return n.setAttribute(`position`,new A.Float32BufferAttribute(e,3)),n.setAttribute(`tone`,new A.Float32BufferAttribute(t,1)),n}function eo(){let e=[],t=[],n=[[.5,0,0],[.28,.13,.055],[0,.19,.08],[-.25,.1,.04],[-.38,.035,.012]],r=[.35,.42,.5],i=[1,1,1],a=(e,t)=>{let[r,i,a]=n[e],o=t*x/3;return[r,i*C(o),a*h(o)]},o=(...n)=>{for(let a of n)e.push(...a),t.push(...a[1]>.02?r:i)};for(let e=0;e<4;e++)for(let t=0;t<6;t++){let n=a(e,t),r=a(e,t+1),i=a(e+1,t),s=a(e+1,t+1);o(n,r,s),o(n,s,i)}o([-.36,0,0],[-.56,.15,0],[-.48,0,0]),o([-.36,0,0],[-.48,0,0],[-.56,-.13,0]),o([.1,.17,0],[-.12,.29,0],[-.2,.1,0]);let s=new A.BufferGeometry;return s.setAttribute(`position`,new A.Float32BufferAttribute(e,3)),s.setAttribute(`color`,new A.Float32BufferAttribute(t,3)),s}function to(e,t,n){let{plants:i,things:a,fish:o}=uc,s=t*K,c=n*K,l=as.geometry.attributes,u=os.geometry.attributes,d=ss.geometry.attributes,f=(e,t,...n)=>e.array.set(n,t*4);for(let a=0;a<i;a++){let o=e*i+a,u=s+K*G(t*7+a,n),d=c+K*G(n*5+a,t+3),p=G(a,t+n*3);if(r.elevation(u,d)>-.9){f(l.iP,o,u,0,d,0);continue}let m=M(u,d),[h,g,_]=la(u,d,-m);if(p<g)f(l.iP,o,u,m-.05,d,.7+.5*G(a,9)),f(l.iC,o,.42,.72+.14*p,.26,1);else if(p<h*.8&&m>-30){let e=G(a,n)<.25&&m<-5;f(l.iP,o,u,m-.04,d,.5+.6*G(a,5)),f(l.iC,o,...e?[.62,.2,.26]:[.68,.55,.24],.6)}else f(l.iP,o,u,m,d,_*G(a,2)>.7?.35:0),f(l.iC,o,.4,.45,.2,.5)}for(let i=0;i<a;i++){let o=e*a+i,l=s+K*G(t*3+i,n+11),d=c+K*G(n*9+i,t+17),p=G(i+t,n*3),m=G(i,t*5+n);if(r.elevation(l,d)>-.9){f(u.iP,o,l,0,d,0);continue}let h=M(l,d),[_,,v]=la(l,d,-h),y=-1,b=1,x=0,S=0;v>.55?p<.5&&(y=[4,4,5,5,6,3,0][g(m*7)],b=y===0?.5:1,x=y===4&&m*9%1<.3?.9:y===5?(m-.5)*.5:y===3?.3:0):_>.25?i<a*.55?(y=0,b=.4+1.5*p*p,S=b*.25):p<.7?(y=1,b=.8+.6*m):p<.78&&(y=7,b=.8+.5*m):p<.14&&h<-2?(y=2,b=.7+.7*m):p>.955&&(y=0,b=.4+m,S=b*.2),f(u.iP,o,l,h-S,d,y<0?0:b),f(u.iC,o,m*6.28,x,y,G(i,o))}let p=G(t*13,n*7),m=s+K/2,h=c+K/2,_=r.elevation(m,h)<-.9&&j(m,h).far>14,v=_?M(m,h):0,[y]=_?la(m,h,-v):[0];for(let r=0;r<o;r++){let i=e*o+r,a=G(r,t),s=G(r,n+5),c=G(r+3,t+n);if(!_||p>.62||v>-2.2){f(d.iC,i,0,0,0,0);continue}if(y>.3&&r<2){f(d.iP,i,m,v+.9+r*.5,h,3+r*2),f(d.iC,i,.5,.38,.26,.95+.3*a),f(d.iK,i,a*6.28,.1+.05*s,0,0);continue}let l=al[g(p*1.6*al.length)%al.length],u=T(-v-.9,1.2+5*G(t,n+1));f(d.iP,i,m,v+u,h,4.5),f(d.iC,i,l[0],l[1],l[2],l[3]*(1.15+.3*c)),f(d.iK,i,p*40+a*.9,l[4]*.5*(G(n,t)<.5?-1:1),(s-.5)*2.2,(c-.5)*T(1.5,u))}for(let e of[l.iP,l.iC,u.iP,u.iC,d.iP,d.iC,d.iK])e.needsUpdate=!0}function no(e,t,n){let r=g(e/K),i=g(t/K);do{let e=null;for(let t=i-sc;t<=i+sc;t++)for(let n=r-sc;n<=r+sc;n++){if(dc.some(e=>e&&e[0]===n&&e[1]===t))continue;let a=_(n-r,t-i);(!e||a<e.d)&&(e={i:n,j:t,d:a})}if(!e)return;let t=-1;for(let e=0;e<cc;e++)if(!dc[e]||S(dc[e][0]-r)>sc||S(dc[e][1]-i)>sc){t=e;break}if(t<0)return;dc[t]=[e.i,e.j],to(t,e.i,e.j)}while(n)}function ro(){let e=[],t=(...t)=>{for(let n of t)e.push(...n)},n=(e,t)=>{let n=t*x/5,r=[0,.3,.46,.5][e],i=[.34,.28,.1,-.02][e];return[r*C(n),i,r*h(n)]};for(let e=0;e<3;e++)for(let r=0;r<10;r++)t(n(e,r),n(e+1,r),n(e+1,r+1)),e&&t(n(e,r),n(e+1,r+1),n(e,r+1));for(let e=0;e<7;e++){let n=e*.9,r=e?.24:0,i=r*C(n),a=r*h(n),o=-1-.5*G(e);t([i-.03,0,a],[i+.03,0,a],[i,o,a])}return new A.BufferGeometry().setAttribute(`position`,new A.Float32BufferAttribute(e,3))}function io(e,t){let n=cs.geometry.attributes.iP,r=!1;for(let i=0;i<ol;i++){let a=i*4;if(n.array[a+3]>=0&&_(n.array[a]-e,n.array[a+2]-t)<42)continue;let o=16+22*Math.random(),s=Math.random()*6.28,c=e+o*C(s),l=t+o*h(s),u=j(c,l).far>25?M(c,l):0;n.array.set([c,u*(.25+.5*Math.random()),l,u<-5&&j(c,l).open>.3?.35+.5*Math.random():0],a),r=!0}r&&(n.needsUpdate=!0)}function ao(){let e=[];for(let t=0;t<sl;t++)t<26?e.push(-1,t/26,G(t)):e.push(G(t,1),G(t,2),G(t,3));return new A.BufferGeometry().setAttribute(`position`,new A.Float32BufferAttribute(e,3))}function oo(e,t){let n=nu.filter(n=>!tu.has(n.id)&&_(n.x-e,n.z-t)<60).slice(0,12),r=n.map(e=>e.id).join()+`|`+g(R.t/30);if(r===ru)return;ru=r;let i=uc.things*cc,a=os.geometry.attributes,o=us.geometry.attributes.position;for(let e=0;e<12;e++){let t=n[e],r=t?M(t.x,t.z)+t.up:0;a.iP.array.set(t?[t.x,r,t.z,1]:[0,0,0,0],(i+e)*4),a.iC.array.set(t?[t.id,t.part===8?1.35:0,t.part,.6]:[0,0,-1,0],(i+e)*4),o.setXYZ(e,t?t.x:0,t?r+.35:999,t?t.z:0)}a.iP.needsUpdate=a.iC.needsUpdate=o.needsUpdate=!0}function so(e){for(let t of nu)if(!(tu.has(t.id)||_(t.x-e.x,t.z-e.z)>1.7||S(M(t.x,t.z)+t.up-(e.y+1))>1.9)){if(t.part===10){if(R.t-au<25)continue;au=R.t,e.breath=1,r.teleportNotice?.(t.text)}else tu.add(t.id),i.fondo=[...tu].join(`.`),r.action&&(r.action.cash+=t.worth),r.teleportNotice?.(t.text+` · +`+t.worth+` €`),r.emit?.(`loot`,{x:t.x,z:t.z,worth:t.worth}),ru=``}}function co(e,t){sa.forEach((n,r)=>{if(!n.kind||iu.has(r)||_(n.x-e,n.z-t)>75)return;let i=ns(function(e){return oi=[],si=[],V=null,oa[e](),ia()}(n.kind),su||=ou());i.position.set(n.x,M(n.x,n.z)+(n.up||0),n.z),i.rotation.set(n.pitch||0,-n.a,n.roll||0,`YXZ`),i.updateMatrix(),i.updateMatrixWorld(!0),iu.set(r,i)})}function*lo(e,t){let n=ns(new A.IcosahedronGeometry(1,2),ul(),-20);n.matrixAutoUpdate=!1,yield;let r=new A.BufferGeometry,i=[];for(let e of[`position`,`ground`,`up`])r.setAttribute(e,new A.BufferAttribute(new Float32Array(5043),3).setUsage(A.DynamicDrawUsage));for(let e=0;e<40;e++)for(let t=0;t<40;t++){let n=e*rc+t,r=n+rc;i.push(n,r,n+1,n+1,r,r+1)}r.setIndex(i),is=ns(r,new A.ShaderMaterial({uniforms:W,vertexShader:`
    attribute vec3 ground,up;
    varying vec3 rel,nn,kinds;varying vec2 p;
    void main(){rel=position-cameraPosition;nn=up;kinds=ground;p=mod(position.xz,628.3185);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,fragmentShader:`
    varying vec3 rel,nn,kinds;varying vec2 p;
    ${D}${ts}
    float speck(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
    float blot(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.,1.)),f.x),f.y);}
    void main(){
      float a=blot(p*.9),b=blot(p*3.7),d=length(rel);
      // Sand lies in small ridges, bent by the swell that made them.
      float ridge=sin(p.x*5.2+p.y*2.1+3.*a+.8*sin(p.y*1.1)),fine=1.-smoothstep(5.,16.,d);
      vec3 sand=vec3(.86,.78,.58)*(.86+.1*b+.09*ridge*fine);
      vec3 stone=mix(vec3(.30,.31,.25),vec3(.52,.47,.38),b)*(.65+.6*a);
      vec3 mud=vec3(.44,.43,.34)*(.8+.3*a+.1*b);
      vec3 root=vec3(.33,.38,.2)*(.7+.5*b);
      vec3 c=mix(sand,mud,kinds.z);
      c=mix(c,root,kinds.y*(.55+.45*step(.4,a)));
      c=mix(c,stone,smoothstep(.3,.7,kinds.x+(a-.5)*.5));
      gl_FragColor=vec4(under(c,normalize(nn+vec3(ridge*.12*fine*(1.-kinds.x),0.,0.)),rel),1.);
    }`}),5),ac=1/0,ua(R.eyeX,R.eyeZ),yield;let a=new A.BufferGeometry;a.setAttribute(`position`,t.attributes.position),a.setIndex(t.index),a.setDrawRange(0,30816),ds=ns(a,dl(e),6),yield,uc=lc(),as=ns(el(da(),uc.plants*cc,[`iP`,`iC`]),tl(),3),yield,os=ns(el(ai(),uc.things*cc+12,[`iP`,`iC`]),rl(),2),yield,ss=ns(el(eo(),uc.fish*cc,[`iP`,`iC`,`iK`]),il(),1),yield,(cs=ns(el(ro(),ol,[`iP`]),cl(),8)).geometry.attributes.iP.array.fill(-1),ls=new A.Points(ao(),ll()),us=new A.Points(new A.BufferGeometry().setAttribute(`position`,new A.BufferAttribute(new Float32Array(36).fill(999),3)),new A.ShaderMaterial({uniforms:{...W,span:ls.material.uniforms.span},transparent:!0,depthWrite:!1,vertexShader:`uniform float seaT,span;varying float a;void main(){vec3 rel=position-cameraPosition;float d=length(rel);a=(.45+.55*sin(seaT*3.+position.x))*(1.-smoothstep(14.,24.,d));gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);gl_PointSize=max(2.,.55*span/gl_Position.w);}`,fragmentShader:`varying float a;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float s=max(0.,1.-length(p))*.5+max(0.,1.-p.x*8.-p.y)+max(0.,1.-p.y*8.-p.x);gl_FragColor=vec4(1.,.9,.55,min(1.,s)*a);}`}));for(let e of[ls,us])e.layers.set(11),e.frustumCulled=!1,e.renderOrder=9,ce.add(e),rs.push(e);ru=``,yield;for(let e=0;e<cc;e++)no(R.eyeX,R.eyeZ),yield;tc=!0}function uo(e,t,n){let i=r.flight?null:r.walker,a=!!i&&i.water!==null&&i.water!==void 0,o=a&&k.position.y<i.water-.08;if(!a)return q!==null&&(k.layers.mask=q,q=null),rs.length&&(cu+=e)>20&&function(){for(let e of rs)ce.remove(e),e.geometry.dispose(),e.material!==su&&e.material.dispose();su?.dispose(),su=null,rs=[],dc=[],iu=new Map,ec=null,tc=!1,is=as=os=ss=cs=ls=us=ds=null}(),!1;if(cu=0,ec||=lo(t,n),!tc&&(ec.next(),o))for(;!ds;)ec.next();if(!o)return q!==null&&(k.layers.mask=q,q=null),!1;q===null&&(q=k.layers.mask,k.layers.set(11)),r.driver&&lu!==r.driver&&(lu=r.driver).traverse(e=>e.layers.enable(11));for(let e of r.fleet||[])e.kind.boat&&e.model&&!e.sunkLayer&&_(e.x-i.x,e.z-i.z)<60&&(e.sunkLayer=!0,e.model.traverse(e=>e.layers.enable(11)));return W.seaT.value=R.t%2e3,W.diver.value.set(i.x,i.y+1,i.z),W.clear.value=es*(.55+.45*I(.05,.5,j(i.x,i.z).open)),ds.material.uniforms.centre.value.set(R.eyeX,R.eyeZ),ua(i.x,i.z),tc&&(ls.material.uniforms.span.value=r.renderer.domElement.height/1.2,no(i.x,i.z),io(i.x,i.z),oo(i.x,i.z),co(i.x,i.z),so(i)),!0}var es,W,ts,ns,rs,is,as,os,ss,cs,ls,us,ds,ec,tc,G,nc,rc,ic,ac,oc,K,sc,cc,lc,uc,dc,el,tl,nl,rl,il,al,ol,sl,cl,ll,ul,dl,eu,tu,nu,ru,iu,au,ou,su,q,cu,lu;function uu(){return(uu=e((()=>{u(),y(),oe(),n(),ri(),at(),et(),ca(),es=30,W={...ue,seaT:{value:0},clear:{value:es},diver:{value:new A.Vector3}},ts=`
  uniform float seaT,clear;
  uniform vec3 diver;
  // Colour of the water itself at a depth, by the way one looks.
  vec3 murk(float down,float up){
    vec3 c=vec3(.13,.47,.50)*exp(-max(0.,down)*vec3(.09,.036,.022));
    return c*(.72+.6*smoothstep(-.5,1.,up))*dayRel();
  }
  // What is left of the daylight: red goes first.
  vec3 lightAt(float down){return exp(-max(0.,down)*vec3(.08,.026,.02))*dayRel();}
  float caustic(vec2 p,float down){
    float a=sin(p.x*2.1+1.4*sin(p.y*1.5+seaT*.9))+sin(p.y*2.3+1.4*sin(p.x*1.4-seaT*1.1));
    float b=sin(p.x*3.4+p.y*2.1+seaT*1.2+sin(p.y*2.7))+sin(p.y*3.7-p.x*1.9-seaT);
    return (pow(1.-min(1.,abs(a)*.6),3.)+.6*pow(1.-min(1.,abs(b)*.6),3.))*exp(-down*.17)*(1.-nightK);
  }
  // Anything lit by the water: pigment, normal, place seen from the camera.
  vec3 under(vec3 c,vec3 n,vec3 rel){
    float d=length(rel),down=-(rel.y+cameraPosition.y);
    vec3 lit=c*lightAt(down)*(.5+.5*n.y*.8+.18*n.x);
    lit*=.92+.75*caustic(rel.xz+mod(cameraPosition.xz,251.327),down)*max(0.,n.y);
    // Close to the bottom at night a diver's lamp still shows something.
    lit+=c*vec3(.75,.8,.7)*nightK*exp(-d*.26)*.6;
    return mix(lit,murk(-cameraPosition.y,rel.y/max(d,.01)),1.-exp(-pow(d/clear,1.5)));
  }`,ns=(e,t,n=0)=>{let r=new A.Mesh(e,t);return r.layers.set(11),r.frustumCulled=!1,r.renderOrder=n,r.matrixAutoUpdate=!1,ce.add(r),rs.push(r),r},rs=[],ec=ds=us=ls=cs=ss=os=as=is=null,tc=!1,G=(e,t=0)=>{let n=h(e*12.9898+t*78.233)*43758.5453;return n-g(n)},nc=(e,t,n)=>h(e*n+2*h(t*n*.8))*h(t*n*1.1+1.3*h(e*n*.7)),rc=41,ic=3,oc=ac=1/0,K=20,sc=2,cc=25,lc=()=>E?{plants:70,things:6,fish:9}:{plants:140,things:10,fish:14},uc=null,dc=[],el=(e,t,n)=>{let r=new A.InstancedBufferGeometry;for(let t in e.attributes)r.setAttribute(t,e.attributes[t]);e.index&&r.setIndex(e.index);for(let e of n)r.setAttribute(e,new A.InstancedBufferAttribute(new Float32Array(t*4),4).setUsage(A.DynamicDrawUsage));return r.instanceCount=t,r},tl=()=>new A.ShaderMaterial({uniforms:W,side:A.DoubleSide,vertexShader:`
    attribute float tone;attribute vec4 iP,iC;
    uniform float seaT;uniform vec3 diver;
    varying vec3 rel,c;
    void main(){
      vec3 q=position*vec3(1.,iC.w,1.)*iP.w;
      float y=position.y,a=iP.x*2.1+iP.z*1.7;
      q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;
      float sway=sin(seaT*1.1+iP.x*.35+iP.z*.2)*.24+.08*sin(seaT*2.3+a);
      // Blades give way to whoever swims through.
      vec3 o=iP.xyz-diver;
      vec2 aside=normalize(o.xz+.001)*.5*(1.-smoothstep(.3,1.5,length(o)));
      q.xz+=(vec2(sway,sway*.5)+aside)*y*y*iC.w*iP.w;
      rel=iP.xyz-cameraPosition+q;
      c=iC.rgb*(.45+.65*y)*(.8+.4*tone);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`varying vec3 rel,c;${D}${ts} void main(){gl_FragColor=vec4(under(c,vec3(0.,.8,0.),rel),1.);}`}),nl=`varying vec3 rel,c;${D}${ts}
    void main(){vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));gl_FragColor=vec4(under(c,n,rel),1.);}`,rl=()=>new A.ShaderMaterial({uniforms:W,side:A.DoubleSide,vertexShader:`
    attribute vec3 color;attribute float part;attribute vec4 iP,iC;
    uniform float seaT;
    varying vec3 rel,c;
    void main(){
      // iC: turn, tilt, part, luck
      vec3 q=abs(part-iC.z)>.5 ? vec3(0.) : position*iP.w;
      if(iC.z==7.) q.xz*=1.+.08*sin(seaT*1.6+iC.w*9.)*(1.-smoothstep(.0,.3,position.y));
      if(iC.z==0.) q*=vec3(.8+.5*iC.w,.7+.5*fract(iC.w*7.),.9);
      q.yz=mat2(cos(iC.y),sin(iC.y),-sin(iC.y),cos(iC.y))*q.yz;
      q.xz=mat2(cos(iC.x),sin(iC.x),-sin(iC.x),cos(iC.x))*q.xz;
      rel=iP.xyz-cameraPosition+q;
      c=color*(1.15+.45*iC.w);
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:nl}),il=()=>new A.ShaderMaterial({uniforms:W,side:A.DoubleSide,vertexShader:`
    attribute vec3 color;attribute vec4 iP,iC,iK;
    uniform float seaT;uniform vec3 diver;
    varying vec3 rel,c;
    void main(){
      // iP: middle of the round and its radius. iC: tint and size. iK: angle, speed, side, rise.
      float a=iK.x+seaT*iK.y,R=iP.w+iK.z;
      vec3 o=vec3(R*cos(a),iK.w+.25*sin(seaT*.7+iK.x*5.),R*sin(a)*.7);
      vec3 way=normalize(vec3(-sin(a),0.,cos(a)*.7)*sign(iK.y));
      vec3 at0=iP.xyz+o,off=at0-diver;
      float near=1.-smoothstep(1.2,5.5,length(off)),fast=near*step(iC.w,.6);
      // A school opens round the diver and closes behind.
      at0+=normalize(off+vec3(.01))*near*(iC.w>.6 ? 1.2 : 3.4);
      way=normalize(mix(way,normalize(off+vec3(.01)),fast*.7));
      float beat=sin(seaT*(iC.w>.6 ? 3. : 11.)+iK.x*17.+position.x*4.);
      vec3 q=position*iC.w;
      q.z+=beat*(.5-position.x)*(.5-position.x)*.16*iC.w;
      vec3 side=normalize(cross(way,vec3(0.,1.,0.)));
      rel=at0-cameraPosition+way*q.x+vec3(0.,q.y,0.)+side*q.z;
      c=color*iC.rgb*1.35;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:nl}),al=[[.75,.8,.86,.16,.5],[.95,.82,.3,.2,.4],[.55,.62,.7,.24,.7],[1,.56,.3,.14,.35],[.42,.5,.62,.34,.6]],ol=9,sl=260,cl=()=>new A.ShaderMaterial({uniforms:W,transparent:!0,depthWrite:!1,side:A.DoubleSide,vertexShader:`
    attribute vec4 iP;uniform float seaT;varying vec3 rel;varying float rim;
    void main(){float f=seaT*1.5+iP.x;vec3 q=position;q.xz*=1.+.16*sin(f)*step(-.05,position.y);q.x+=.12*sin(seaT+position.y*4.+iP.z)*step(position.y,-.05);
      rel=iP.xyz-cameraPosition+q*iP.w+vec3(0.,.5*sin(f*.4),0.);rim=.35+.65*smoothstep(.1,.5,length(position.xz));gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,fragmentShader:`varying vec3 rel;varying float rim;${D}${ts} void main(){float d=length(rel);gl_FragColor=vec4(under(vec3(1.05,.85,1.),vec3(0.,1.,0.),rel)+vec3(.05,.03,.07),.42*rim*exp(-d*.06));}`}),ll=()=>new A.ShaderMaterial({uniforms:{...W,span:{value:600}},transparent:!0,depthWrite:!1,vertexShader:`
    uniform float seaT,span;uniform vec3 diver;varying float a;
    void main(){
      vec3 rel;float size;
      if(position.x<0.){
        // Bubbles from the diver's mouth.
        float t=fract(seaT*.33-position.y);
        rel=diver+vec3(.22*sin(t*19.+position.y*40.),.4+t*5.,.22*cos(t*16.+position.y*31.))*vec3(.5+t,1.,.5+t)-cameraPosition;
        size=.02+.03*position.z+.02*t;a=.75*(1.-t)*step(fract(seaT*.11+floor(position.y*3.)*.33),.6)*step(rel.y+cameraPosition.y,-.1);
      } else {
        vec3 drift=vec3(.12*sin(seaT*.4+position.z*9.),-.05*seaT,.1*cos(seaT*.3));
        rel=(fract(position+(drift-cameraPosition)/14.)-.5)*14.;
        size=.011;a=.5*(1.-smoothstep(3.,7.,length(rel)));
      }
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      gl_PointSize=max(1.,size*span/gl_Position.w);
    }`,fragmentShader:`varying float a;${D}${ts} void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vec3(.8,.95,.95)*lightAt(-cameraPosition.y),a*(1.-r));}`}),ul=()=>new A.ShaderMaterial({uniforms:W,side:A.BackSide,depthTest:!1,depthWrite:!1,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*30.,1.);}`,fragmentShader:`varying vec3 v;${D}${ts} void main(){
    vec3 r=normalize(v);float a=atan(r.z,r.x),down=-cameraPosition.y;
    // Shafts of light, fading as they go down.
    float ray=(.5+.5*sin(a*9.+seaT*.13))*(.5+.5*sin(a*23.-seaT*.21));
    gl_FragColor=vec4(murk(down,r.y)*(1.+.28*ray*smoothstep(-.15,.8,r.y)*exp(-down*.09)*(1.-nightK)),1.);}`}),dl=e=>new A.ShaderMaterial({uniforms:{...W,seaK:e.seaK,trains:e.trains,seaChart:e.seaChart,ripple:e.ripple,eyeAt:e.eyeAt,centre:{value:new A.Vector2}},side:A.DoubleSide,vertexShader:`
    varying vec3 rel;varying vec4 sw;varying vec2 p;uniform vec3 eyeAt;uniform vec2 centre;
    ${ni}${ti}
    void main(){p=centre+position.xz;sw=swellAt(p,position.xz,chartAt(p));rel=position+eyeAt;rel.y+=sw.x;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,fragmentShader:`varying vec3 rel;varying vec4 sw;varying vec2 p;uniform sampler2D ripple;${D}${ts}
    void main(){
      float d=length(rel);vec3 V=rel/d;
      vec4 r=texture2D(ripple,p*.11+seaT*vec2(.02,.013)),s=texture2D(ripple,p.yx*.031-seaT*vec2(.006,.009));
      vec2 slope=sw.yz+(r.xy-.5)*.5+(s.xy-.5)*.4;
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      float c=dot(V,n),open=smoothstep(.6,.76,c);
      vec3 up=normalize(vec3(V.x*1.33,max(.05,V.y*V.y),V.z*1.33)-vec3(slope.x,0.,slope.y));
      vec3 sky=skyEnv(up)*vec3(.85,1.,1.)+skyGlow*pow(max(0.,dot(up,sunTrue)),40.)*(1.-nightK)*.8;
      vec3 mirror=murk(1.,.2)*(1.05+.5*(r.b-.4));
      vec3 col=mix(mirror,sky,open*.92);
      gl_FragColor=vec4(mix(col,murk(-cameraPosition.y,V.y),1.-exp(-pow(d/(clear*1.25),1.5))),1.);
    }`}),eu=i.fondo||(i.fondo=``),tu=new Set(eu?eu.split(`.`).map(Number):[]),nu=[],p(()=>{tu.clear(),ru=``;for(let e of(i.fondo||=``).split(`.`))e&&tu.add(+e)}),sa.forEach((e,t)=>(e.loot||[]).forEach(n=>nu.push({id:nu.length,site:t,x:e.x+n[0]*C(e.a)-n[1]*h(e.a),z:e.z+n[0]*h(e.a)+n[1]*C(e.a),up:n[2],part:n[3],worth:n[4],text:n[5]}))),ru=``,iu=new Map,au=-99,ou=()=>new A.ShaderMaterial({uniforms:W,side:A.DoubleSide,vertexShader:`
    attribute vec3 color;varying vec3 rel,c;
    void main(){vec3 q=(modelMatrix*vec4(position,1.)).xyz;rel=mat3(modelMatrix)*position+(modelMatrix[3].xyz-cameraPosition);c=color*1.35;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,fragmentShader:nl}),q=su=null,cu=0,lu=null,r.sea3.loot=nu,r.underSea=()=>q!==null})))()}function du(){let e=[],t=[],n=[[1.25,.02,.02,-.03],[1.02,.06,.055,-.03],[.88,.15,.13,0],[.45,.24,.2,.02],[0,.25,.21,.02],[-.5,.16,.13,.02],[-.95,.06,.05,.02],[-1.08,.03,.03,.02]],r=(e,t)=>{let[r,i,a,o]=n[e],s=t*x/4;return[a*h(s),o+i*C(s),-r]},i=(...n)=>{for(let r of n)e.push(...r),t.push(...r[1]>.06?[.2,.25,.31]:r[1]>-.08?[.62,.6,.5]:[.92,.93,.92])};for(let e=0;e<7;e++)for(let t=0;t<8;t++){let n=r(e,t),a=r(e,t+1),o=r(e+1,t),s=r(e+1,t+1);i(n,a,s),i(n,s,o)}let a=(...n)=>{for(let r of n)e.push(...r),t.push(.17,.21,.27)};a([0,.22,-.12],[0,.52,.24],[0,.2,.26]);for(let e of[-1,1])a([0,.03,1],[e*.34,.02,1.3],[0,.02,1.16]),a([e*.16,-.08,-.55],[e*.42,-.24,-.2],[e*.16,-.1,-.3]);let o=new A.BufferGeometry;return o.setAttribute(`position`,new A.Float32BufferAttribute(e,3)),o.setAttribute(`color`,new A.Float32BufferAttribute(t,3)),o}function ed(e){J=new A.InstancedMesh(du(),new A.ShaderMaterial({uniforms:{...ue},side:A.DoubleSide,vertexShader:`attribute vec3 color;varying vec3 rel,c;void main(){vec4 q=instanceMatrix*vec4(position,1.);rel=q.xyz-cameraPosition;c=color;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);}`,fragmentShader:`varying vec3 rel,c;${D}void main(){vec3 n=normalize(cross(dFdx(rel),dFdy(rel)));vec3 R=reflect(normalize(rel),n);
      vec3 k=sqrt(c*c*(skyFill(n)*1.4+sunTint*max(0.,dot(n,sunVec))*.7))+skyEnv(R)*.1+sunTint*pow(max(0.,dot(R,sunVec)),40.)*.25;
      gl_FragColor=vec4(mix(k,hazeTint,1.-exp(-length(rel)*.0002)),1.);}`}),nd),J.frustumCulled=!1,J.visible=!1,J.layers.enable(e),ce.add(J)}function td(e,t){let n=r.flight?null:r.craft?.kind.boat||r.walker?.water!=null?r.walker||r:null;if(id<=0){if(J&&(J.visible=!1),!n||(ad-=e)>0)return;ad=8;let i=(r.walker?r.walker.yaw:r.angle)+(Math.random()-.5)*1.2,a=55+40*Math.random();od=n.x+h(i)*a,sd=n.z-C(i)*a;let o=j(od,sd);if(o.far<130||o.open<.8||ue.nightK.value>.3)return;Y=i+(Math.random()<.5?1:-1)*1.4,id=45+30*Math.random(),ad=70+80*Math.random(),J||ed(t),J.visible=!0}id-=e;let i=5.5;Y+=.05*e*h(R.t*.1),od+=h(Y)*i*e,sd-=C(Y)*i*e,(j(od,sd).far<70||n&&_(n.x-od,n.z-sd)>260||!n&&id>6)&&(id=Math.min(id,0));for(let e=0;e<nd;e++){let t=4.2+.5*e,n=(R.t+e*1.37)%t/t,i=n<.3?n/.3:0,a=(e-2)*1.9+.5*h(R.t*.4+e),o=S(e-2)*1.7,s=od+C(Y)*a-h(Y)*o,c=sd+h(Y)*a+C(Y)*o,l=e%2?.55:1.35;!e&&i>.81&&i<.94&&r.emit(`dolphin`,{x:s,z:c}),rd.position.set(s,dn(s,c)+(i?-.55+(l+.55)*4*i*(1-i):-.55-.5*h((n-.3)/.7*x)),c),rd.rotation.set(i?.85*(1-2*i)*l:-.3*C((n-.3)/.7*x),-Y,0,`YXZ`),rd.updateMatrix(),J.setMatrixAt(e,rd.matrix)}J.instanceMatrix.needsUpdate=!0}var nd,rd,J,id,ad,od,sd,Y;function cd(){return(cd=e((()=>{u(),y(),ri(),at(),et(),nd=5,rd=new A.Object3D,J=null,id=0,ad=25,Y=sd=od=0,r.callDolphins=()=>{id=ad=0}})))()}function ld(){let e=new Float32Array(262144),t=[],n=41,r=()=>(n=n*16807%0x7fffffff)/0x7fffffff,i=(e,n,i,a,o)=>{for(let s=0;s<n;s++){let n=i+(a-i)*r(),s=r()*x*2,c=Math.round(n*C(s)),l=Math.round(n*h(s)),u=r()*x*2,d=1/(_(c,l)+1)**o;t.push([e,c,l,u,d])}};i(0,34,3,21,.35),i(2,26,9,52,.25),i(3,9,1,4,0);for(let[n,r,i,a,o]of t){let t=new Float32Array(256),s=new Float32Array(256),c=new Float32Array(256),l=new Float32Array(256),u=_(r,i)||1;for(let e=0;e<256;e++)t[e]=C(2*x*r*e/256+a),s[e]=h(2*x*r*e/256+a),c[e]=C(2*x*i*e/256),l[e]=h(2*x*i*e/256);for(let a=0,d=0;a<256;a++)for(let f=0;f<256;f++,d+=4){let p=t[f]*c[a]-s[f]*l[a];n?e[d+n]+=o*p:(e[d]+=o*p*r/u,e[d+1]+=o*p*i/u)}}let a=new Uint8Array(262144),o=[0,1,2,3].map(t=>{let n=0;for(let r=t;r<e.length;r+=4)n=Math.max(n,S(e[r]));return n});o[0]=o[1]=Math.max(o[0],o[1]);for(let t=0;t<e.length;t++){let n=t&3,r=e[t]/o[n];a[t]=255*(n===2?1-Math.min(1,S(r)*3.2):.5+.5*r)}let s=new A.DataTexture(a,256,256);return s.wrapS=s.wrapT=A.RepeatWrapping,s.magFilter=A.LinearFilter,s.minFilter=A.LinearMipmapLinearFilter,s.generateMipmaps=!0,s.needsUpdate=!0,s}function ud(){let e=er();if(!e)return!1;let t=new A.DataTexture(e,857,rr);return t.magFilter=t.minFilter=A.LinearFilter,t.needsUpdate=!0,ep.seaChart.value=t,ep.ripple.value=ld(),!0}function dd(){let e=0;for(let t of r.wakes){let n=e<df&&t();n&&n[3]>.03&&(Z.wakeA.value[e].set(n[0],n[1],h(n[2]),C(n[2])),Z.wakeB.value[e++].set(n[3],Math.max(1,n[4]),n[5],n[6]))}Z.wakeN.value=e;let t=r.craft;t?.kind.boat?(Z.hullAt.value.set(t.x,t.z,h(t.a),C(t.a)),Z.hullSize.value.set(t.kind.wide*.36,t.kind.length*.4)):Z.hullSize.value.set(.001,.001)}function ef(e=r.x,t=r.z,n=r.camAngle){let i=performance.now(),a=Math.min(.1,(i-ap)/1e3);ap=i,function(){let e=ae||R.plain||!ep.seaChart.value&&!ud();R.flat=e,Q.material!==(e?uf:rp)&&(Q.material=e?uf:rp,Q.geometry=e?lf:tp,r.emit(`sea`,e))}(),un(a,e,t),ep.seaK.value.set(R.tall,R.t%4e3,1,R.rough);for(let e=0;e<6;e++)ep.trains.value[e].set(R.amp[e],R.phase[e]);if(Z.eyeAt.value.set(e-k.position.x,-k.position.y,t-k.position.z),dd(),td(a,11),uo(a,Z,tp))return;Q.position.set(e,0,t),Z.swell.value=performance.now()*.001;let o=!E&&e>-1950&&(h(n)>-.65||e>-450||t>4850);if(Z.useMirror.value=o,!o){E&&X&&(X.dispose(),X=null,Z.mirror.value=null,of=1/0);return}if(k.position.distanceToSquared(af)<1.17&&S(n-of)<.022&&S(k.rotation.x-ip)<.022&&k.aspect===sf&&k.fov===cf)return;X||(X=new A.WebGLRenderTarget(456,248,{depthBuffer:!0}),Z.mirror.value=X.texture),af.copy(k.position),of=n,ip=k.rotation.x,sf=k.aspect,cf=k.fov;let s=tf;s.fov=k.fov+8,s.aspect=k.aspect,s.near=.85,s.far=k.far,s.updateProjectionMatrix(),s.position.copy(k.position),s.position.y*=-1,k.getWorldDirection(rf),rf.y*=-1,s.lookAt(rf.add(s.position)),s.updateMatrixWorld(),nf.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse);let c=le.getRenderTarget();le.setRenderTarget(X),le.render(ce,s),le.setRenderTarget(c)}var tf,nf,rf,af,X,of,sf,cf,Z,lf,uf,df,ep,tp,np,rp,Q,ip,ap;function op(){return(op=e((()=>{u(),y(),oe(),ri(),ie(),at(),ct(),et(),uu(),cd(),t({get bayTarget(){return X},set bayTarget(e){X=e},get lastBayYaw(){return of},set lastBayYaw(e){of=e},get seaUniforms(){return Z},get ocean(){return Q},get updateBay(){return ef},set updateBay(e){ef=e}}),(tf=new A.PerspectiveCamera).layers.set(1),de.layers.enable(1),lt.layers.enable(1),nf=new A.Matrix4,rf=new A.Vector3,af=new A.Vector3(1/0,1/0,1/0),of=1/0,cf=sf=0,Z={clouds:{value:re.skyMap},grain:{value:ot},mirror:{value:null},mirrorVP:{value:nf},useMirror:{value:!1},swell:{value:0},...ue},lf=new A.PlaneGeometry(2,2,56,56);for(let e=0;e<lf.attributes.position.count;e++){let t=lf.attributes.position;t.setXY(e,8e4*t.getX(e)**3,8e4*t.getY(e)**3)}uf=new A.ShaderMaterial({uniforms:Z,vertexShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform mat4 mirrorVP;
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform sampler2D clouds,grain,mirror;
    uniform bool useMirror;
    uniform float swell;
    ${D}
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray);
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      float a=texture2D(grain,uv*vec2(.022,.003)+swell*vec2(.0003,.0012)).r-.5;
      float b=texture2D(grain,mat2(.041,.032,-.032,.041)*uv+vec2(.003,.002)*swell).r-.5;
      float c=texture2D(grain,uv*vec2(.0053,.0013)+vec2(.0001,.00052)*swell).r-.5;
      float wash=texture2D(grain,uv*.000139+vec2(.0001)*swell).r;
      vec2 wave=vec2(.62*a+.27*c+.18*b,.38*b+.17*a+.23*c);
      vec3 n=normalize(vec3(wave.x*.195,1.,wave.y*.25));
      vec3 R=reflect(V,n);
      float fresnel=pow(1.-clamp(-dot(V,n),0.,1.),4.);
      vec2 skyUV=vec2(atan(R.z,R.x)*.15915494+.5,acos(max(R.y,0.))*.63661977);
      vec3 env=skyEnv(R)*(1.-.12*wetK);
      vec3 rel=dayRel();
      vec3 blue=mix(vec3(.073,.283,.339),vec3(.195,.37,.474),smoothstep(.15,.83,wash))*rel;
      float offshore=smoothstep(200.,5900.,d);
      blue=mix(blue,vec3(.159,.321,.442)*rel,offshore);
      vec3 water=mix(blue,env*vec3(.88,.96,1.),.088+.395*fresnel);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec2 shift=vec2(wave.y*.034,wave.x*.065);
        vec3 port=texture2D(mirror,face+shift).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.36*fresnel)*(1.-.7*offshore);
        water=mix(water,port*vec3(.73,.82,.92)*rel,blend);
      }
      float glitter=pow(max(0.,dot(R,sunTrue)),310.)*step(0.,sunTrue.y);
      float moonGlint=pow(max(0.,dot(R,moonTrue)),140.)*step(0.,moonTrue.y);
      water+=skyGlow*glitter*(1.-nightK)+vec3(.55,.68,1.)*moonGlint*.7*nightK+(a*.11+b*.096+c*.072)*rel;
      vec3 haze=mix(hazeTint*vec3(.62,.74,.82),hazeTint*vec3(1.05,1.04,1.03),smoothstep(6000.,33000.,d));
      gl_FragColor=vec4(mix(water,haze,1.-exp(-d*.000112)),1.);
    }`}),lf.rotateX(-x/2),df=4,ep={seaK:{value:new A.Vector4(.27,0,1,0)},trains:{value:Array.from({length:6},()=>new A.Vector2)},seaChart:{value:null},ripple:{value:null}},Object.assign(Z,ep,{eyeAt:{value:new A.Vector3},hullAt:{value:new A.Vector4(0,0,0,1)},hullSize:{value:new A.Vector2(.001,.001)},wakeA:{value:Array.from({length:df},()=>new A.Vector4)},wakeB:{value:Array.from({length:df},()=>new A.Vector4)},wakeN:{value:0}}),tp=(()=>{let e=[0,0,0],t=[],n=.7,r=0,i=[];for(;n<118e3;){for(let t=0;t<96;t++){let i=(t+(r&1)*.5)*2*x/96;e.push(n*h(i),0,-n*C(i))}i.push(n<240?0:n<900?1:2),n*=n<240?1.088:1.33,r++}for(let e=0;e<96;e++)t.push(0,1+(e+1)%96,1+e);for(let e=0;e+1<r;e++)for(let n=0;n<96;n++){let r=1+e*96+n,i=1+e*96+(n+1)%96,a=r+96,o=i+96;e&1?t.push(r,i,o,r,o,a):t.push(r,i,a,i,o,a)}let a=new A.BufferGeometry;a.setAttribute(`position`,new A.Float32BufferAttribute(e,3)),a.setIndex(t);let o=[0,1,2].map(e=>(96+i.filter((t,n)=>n&&t<=e).length*96*2)*3);return o.forEach((e,t)=>a.addGroup(t&&o[t-1],e-(t&&o[t-1]),t)),a})(),np=`
    #define BENT(p,k) (11.*sin((p).yx*.0131+(k)*2.)+34.*sin((p).yx*vec2(.0039,.0031)+1.))`,rp=[0,1,2].map(e=>new A.ShaderMaterial({defines:{BAND:e},uniforms:Z,blending:e<2?A.CustomBlending:A.NoBlending,blendSrc:A.SrcAlphaFactor,blendDst:A.OneMinusSrcAlphaFactor,vertexShader:`
    varying vec3 w;
    varying vec4 reflected,sw,shore;
    varying vec3 day,wide,warp;
    uniform mat4 mirrorVP;
    uniform vec3 eyeAt;
    ${np}
    ${D}${ni}${ti}
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=position+eyeAt;
      sw=vec4(0.);
      shore=chartAt(w.xz);
      if(dot(position.xz,position.xz)<68000.) sw=swellAt(w.xz,position.xz,shore);
      // What changes slowly is worked out here, once a corner: light of the
      // day, exposure of the place and the broad patches of the open sea.
      day=dayRel();
      wide=vec3(bay(w.xz),sin(w.x*.0031+1.7*sin(w.z*.0023))*sin(w.z*.0041-w.x*.0012),.5+.5*smoothstep(-.02,.3,sunTrue.y));
      // How far the ripples are bent, and how thick the haze is and its tone.
      warp=vec3(BENT(w.xz,wide.y),smoothstep(6000.,33000.,length(rel)));
      reflected.z=1.-exp(-length(rel)*.000112);
      w.y+=sw.x;
      rel.y+=sw.x-dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec3 w;
    varying vec4 reflected,sw,shore;
    varying vec3 day,wide,warp;
    ${np}
    uniform sampler2D ripple,mirror;
    uniform bool useMirror;
    uniform vec4 seaK,hullAt,wakeA[${df}],wakeB[${df}];
    uniform vec2 hullSize;
    uniform int wakeN;
    ${ni}
    ${D}
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray),t=seaK.y,rough=seaK.w;
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      #if BAND==0
      // No water inside the player's boat.
      vec2 e=uv-hullAt.xy;
      e=vec2(e.x*hullAt.w+e.y*hullAt.z,e.y*hullAt.w-e.x*hullAt.z)/hullSize;
      if(dot(e,e)<1.) discard;
      // Here the corners of the mesh stand closer than the nodes of the chart,
      // so what they read will do and the pixel saves a reading.
      vec4 c=shore;
      vec2 bent=uv+warp.xy;
      #else
      vec4 c=chartAt(uv);
      vec2 bent=uv+BENT(uv,wide.y);
      #endif
      float open=c.z*wide.x,tall=seaK.x*open;
      // Close by, ripples two metres long; past them, the same sheet laid wide.
      // The middle sheet repeats every 58 m, so it hands over early.
      bool broad=d>130.;
      vec4 r1=texture2D(ripple,broad ? mat2(.8,.6,-.6,.8)*bent*.0019+t*vec2(.0006,.0004) : uv*.071+t*vec2(.021,.013));
      // By the far band it has faded out and is not read at all.
      #if BAND==2
      vec4 r2=vec4(.5,.5,r1.b,.5);
      #else
      vec4 r2=texture2D(ripple,mat2(.6,-.8,.8,.6)*bent*.0173+t*vec2(-.0052,.0061));
      #endif
      float fine=1.-smoothstep(50.,130.,d),k1=broad ? smoothstep(130.,420.,d)*.34 : fine*.42,k2=.44-.3*smoothstep(90.,480.,d)-.14*smoothstep(400.,700.,d);
      float chop=.25+.75*smoothstep(.02,.75,tall);
      vec2 slope=sw.yz+((r1.xy-.5)*k1+(r2.xy-.5)*k2)*chop;
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 R=reflect(V,n);
      R.y=abs(R.y);
      vec3 rel=day;
      float beach=clamp(c.w*2.-1.,0.,1.);
      float patches=wide.y+(r2.a-.5)*1.4*(1.-smoothstep(300.,700.,d));
      vec3 body=mix(vec3(.2,.5,.485),vec3(.07,.285,.345),smoothstep(1.,8.,c.y));
      body=mix(body,vec3(.052,.2,.305),smoothstep(8.,45.,c.y))*(1.+.13*patches);
      // Light comes through the thin top of a wave.
      float through=max(0.,sw.x)*(.35+.65*max(0.,dot(V,sunTrue)));
      body+=vec3(.05,.2,.17)*min(1.,through*1.7);
      // Over a hand of water the sand still shows its colour.
      float thin=sw.x+.077*c.x;
      body=mix(body,vec3(.47,.6,.47),beach*(1.-smoothstep(.1,.9,thin))*.8);
      body*=rel;
      float fresnel=1.-clamp(-dot(V,n),0.,1.);
      fresnel*=fresnel;fresnel*=fresnel;
      float shine=.05+(.62-.2*rough*smoothstep(60.,600.,d))*fresnel;
      vec3 water=mix(body,skyEnv(R)*(1.-.12*wetK)*vec3(.9,.97,1.),shine);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec3 port=texture2D(mirror,face+vec2(slope.x*.1,slope.y*.16)).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.42*fresnel)*(1.-.7*smoothstep(200.,5900.,d))*(1.-.55*smoothstep(.1,.7,tall));
        water=mix(water,port*vec3(.73,.82,.92)*rel,blend);
      }
      if(sunTrue.y>0.) water+=skyGlow*pow(max(0.,dot(R,sunTrue)),mix(300.,120.,rough))*(1.-nightK);
      if(nightK>0.&&moonTrue.y>0.) water+=vec3(.55,.68,1.)*pow(max(0.,dot(R,moonTrue)),140.)*.7*nightK;
      // ---- foam ----
      float lace=mix(r2.b,r1.b,.62*fine),foam=0.;
      #if BAND==0
        if(tall>.35){
        float cap=smoothstep(.42,.95,sw.w+(r2.a-.5)*.7)*smoothstep(.35,.8,tall);
        foam=cap*smoothstep(.72-.5*cap,1.05-.5*cap,lace+.25*cap);
        }
        if(c.x<60.){
          // Breakers roll in along the beach and leave their lace behind.
          float turn=fract((c.x*.419+t*1.3-1.57+(lace-.45)*1.3)/6.2832),run=smoothstep(0.,.05,turn)*(1.-smoothstep(.05,.5,turn));
          float roll=run*smoothstep(1.,8.,c.x)*(1.-smoothstep(20.,42.,c.x))*beach*smoothstep(.05,.42,tall)*smoothstep(.2,.55,r2.a+.12);
          foam=max(foam,smoothstep(1.12-roll,1.42-roll,lace+.42*run*run));
          // The very edge, wherever the water happens to end.
          foam=max(foam,beach*(1.-smoothstep(.01,.12,thin))*smoothstep(.36,.75,lace+.12));
          // Rocks and moles that face the swell.
          float wash=(1.-beach)*(1.-smoothstep(.5,3.5+2.*sin(t*1.1+uv.x*.2+uv.y*.13),c.x))*smoothstep(.12,.6,tall);
          foam=max(foam,wash*smoothstep(.35,.8,lace+.3*wash));
        }
        foam*=1.-smoothstep(160.,235.,d);
      #else
      foam=smoothstep(235.,330.,d)*smoothstep(.82,1.,r1.b*.45+r2.b*.62)*smoothstep(.45,.9,tall)*.55*(1.-smoothstep(900.,2600.,d));
      #endif
      #if BAND<2
      for(int i=0;i<${df};i++){
        if(i>=wakeN) break;
        vec4 A=wakeA[i],B=wakeB[i];
        vec2 o=uv-A.xy;
        float y=-(o.x*A.z-o.y*A.w)/B.y,x=abs(o.x*A.w+o.y*A.z)/(.5*mix(B.z,B.w,clamp(y,0.,1.)));
        if(y<0.||y>1.||x>1.) continue;
        float q=lace-.35;
        float crest=smoothstep(.6,.84,x+q*.16)*(1.-smoothstep(.88,1.,x+q*.1)),core=1.-smoothstep(.1,.5+.1*y,x+q*.25);
        float a=(crest*.75+core)*(1.-y)*(1.-y)*smoothstep(0.,.03,y)*B.x;
        foam=max(foam,min(.92,a*1.3*smoothstep(.55*y,.55*y+.4,lace+.2*B.x)));
      }
      #endif
      foam=clamp(foam,0.,1.);
      water=mix(water,vec3(.9,.945,.95)*(.84+.16*r1.b)*rel*wide.z,foam*.9);
      // A trough does not lay the bed bare.
      float alpha=1.;
      #if BAND<2
      if(c.x<55.) alpha=mix(1.,1.-exp(-max(.077*c.x,thin)*12.),smoothstep(.55,.9,c.w)*(1.-smoothstep(30.,55.,c.x)));
      alpha=max(alpha,max(foam,shine*step(0.,thin)));
      #endif
      vec3 haze=mix(hazeTint*vec3(.62,.74,.82),hazeTint*vec3(1.05,1.04,1.03),warp.z);
      gl_FragColor=vec4(mix(water,haze,reflected.z),alpha);
    }`})),Q=new A.Mesh(lf,uf),Q.frustumCulled=!1,Q.renderOrder=3,ce.add(Q),ip=1/0,ap=0,r.wakes=[],r.waveHeight=dn,r.seaAwake=()=>!ae&&!R.flat&&j(R.eyeX,R.eyeZ).far>-220})))()}function sp(){let e=nt(tm);st(e,e.geometry,310),e.layers.enable(1),nm.add(e)}function $(e,t,n,r,i,a,o,s){let c=_(r-e,a-n);if(c<.001){O(e,T(t,i),n,2*o,S(t-i),2*o,s);return}let l=(r-e)/c,u=(a-n)/c,d=_(c,i-t),f=o*(i-t)/d,p=o*c/d,m=[];for(let[s,c]of[[-1,-1],[1,-1],[1,1],[-1,1]]){let d=[s*u*o+c*f*l,-c*p,-s*l*o+c*f*u];m.push([[e+d[0],t+d[1],n+d[2]],[r+d[0],i+d[1],a+d[2]]])}for(let e=0;e<4;e++){let[t,n]=m[e],[r,i]=m[(e+1)%4];se(t,n,i,r,s,1-.075*e)}}function cp(e,t,n,r,i,a=30){om.push({x:e,z:t,a:n,raised:r,k:i,gauge:a}),ut(e,t,n,()=>{let e=[4161431,5082790,3108744][i%3],t=2377818,n=0xe6e5d9,o=a/2,s=rm,c=sm.deck,l=r?1.22:0,u=[o+62*C(l),c-1.6+62*h(l)];for(let n of[-1,1]){for(let r of[-1,1]){O(o*r,4.2,11*n,1.7,1.5,10.6,t);for(let e of[-3.4,3.4])if(O(o*r,3.0500000000000003,11*n+e,1.35,1.2,3.4,3752778),!E)for(let t of[-1.1,1.1])it(o*r,11*n+e+t,s,.42,.5,1909285,6);$(o*r,5.300000000000001,11*n,o*r,c-3,8.6*n,.95,e),$(o*r,14.7,11*n*.99,0,c-4,8.5*n,.36,e)}O(0,13.600000000000001,10.9*n,2*o,2,1.7,e),$(-o,15.7,10.6*n,o,c-6,8.7*n,.3,e);let r=sm.back(a);O((r+o)*.5,c-3,8*n,o-r,3,2.2,e),$(o,c-1.6,8*n,u[0],u[1],8*n,1.1,e),$(o,c-.35,8*n,u[0],u[1]+1.25,8*n,.1,0xd9a427),$(-3,c,9.1*n,o-4,c+33,4*n,.62,e),$(o,c,9.1*n,o-4,c+33,4*n,.62,e);for(let e of[.45,.92])$(o-4,c+33,4*n,o+(u[0]-o)*e,c-1.6+(u[1]-c+1.6)*e,8.6*n,.15,t);$(o-4,c+33,4*n,r+3,c,8.6*n,.15,t),O(u[0],u[1]-1,8*n,1.4,1.7,2.4,0xc05a35)}for(let t of[-1,1])O(o*t,13.600000000000001,0,1.7,2,20.5,e),O(o*t,c-3,0,1.6,2.4,15,e);for(let t=0;t<(E?3:6);t++){let n=(t+.7)/6.2*(E?2:1);n<1&&$(o+(u[0]-o)*n,c-2+(u[1]-c+1.6)*n,-7,o+(u[0]-o)*n,c-2+(u[1]-c+1.6)*n,7,.3,e)}O(o-4,c+32.4,0,2,1.3,9.6,e);let d=sm.back(a)+8.5;if(O(d,c+.2,0,15,5.6,13.4,n),O(d,c+5.8,0,15.6,.4,14,t),O(d,c+1,0,15.1,.7,13.5,0xb8562f),!E)for(let e of[-1,1])for(let t=-2;t<=2;t++)O(d+t*2.7,c+2.7,6.75*e,1.5,1.5,.1,5333868);O(o+1.2,c-7,-10.4,3,2.6,2.6,n),O(o+1.2,c-6.2,-10.4,3.06,1.2,2.66,2242112)})}function lp(e,t,n,r,i,a=3.1){ut(e,t,n,()=>{for(let e=0;e<r;e++){let t=12.36*e,n=1+g(tt()*i);for(let e=0;e<n;e++){let n=rt(cm);O(0,a+2.64*e,t,2.51,2.57,12.08,n),O(-1.28,a+2.64*e+.25,t-4.81,.06,1.92,.91,0xdee0d8)}}})}function up(){for(let[e,t]of[-1960,-1883,-1816,-1645,-1568,-1382,-1310,-1198,-1063,-962,-859,-744,-638].entries())cp(327.1-(t+556)*.0375,t,.0375,e%6==1,e);for(let e=0;e<3;e++)cp(100+75*e,-2028+e*3,-x*.5+.039,e===2,e);sp(),cp(201.5,-454.6,.932,!1,1,24),cp(273.9,-508.2,.932,!0,2,24);for(let e=0;e<7;e++)cp(1525.8+e*1.02*4.3,-172+82*e,-.0304,e===6,e);sp()}function dp(e,t,n,r,i,a=9191217){let o,s=E?[[-.5,.05,.02,1.12],[-.36,.86,.6,1.04],[-.24,1,.96,1],[.36,1,1,1],[.5,.86,.7,1]]:[[-.5,.05,.02,1.14],[-.46,.42,.16,1.11],[-.4,.72,.4,1.07],[-.32,.93,.72,1.03],[-.22,1,.96,1],[.34,1,1,1],[.45,.97,.92,1],[.5,.88,.72,1]];for(let[c,l,u,d]of s){let s=e*c,f=t*l*.5,p=t*u*.5,m=e*(c<-.3?c+.045*(-c-.3)*5:c),h=(f+p)*.5,g=[[-f,n+r*d,s],[-h,n+r*.5,(s+m)*.5],[-p,n+r*.13,m],[-p*.96,n-.6,m],[p*.96,n-.6,m],[p,n+r*.13,m],[h,n+r*.5,(s+m)*.5],[f,n+r*d,s]];if(o){for(let e=0;e<7;e++)e!==3&&se(o[e],g[e],g[e+1],o[e+1],e===2||e===4?a:i,e<3?.8+.06*e:.9);se(o[0],o[7],g[7],g[0],7174780)}else for(let e=0;e<3;e++)se(g[e],g[e+1],g[6-e],g[7-e],i);o=g}for(let e=0;e<3;e++)se(o[e],o[e+1],o[6-e],o[7-e],e===2?a:i,.9)}function em(e,t,n,r=2442334){lm.push({x:e,z:t,a:n}),ut(e,t,n,()=>{dp(324,43,0,14.4,r),O(0,14.4,-22,38,1.3,206,6122094);for(let e=0;e<16;e++)for(let t of E?[0]:[-1,0,1])O(t*14,14.4,-126+e*13.6,t?1:.8,9.5,.6,9390640);for(let e=0;e<16;e++)O(0,23.4,-126+e*13.6,41,.5,.7,9390640);for(let[e,t,n]of[[92,30,7]]){for(let r=0;r<n;r++)O(0,14.4+3.1*r,e,t,2.86,13,0xeaddc9),O(0,15.7+3.1*r,e,t+.2,1,13.15,2835278),O(0,17.2+3.1*r,e,t+1.6,.2,14.6,0xcfd2cc);O(0,36.2,e,44,3.4,8,0xe3e6e2),O(0,37.4,e,44.2,1.3,8.2,2111554),it(0,e,39.6,.4,9,0xe5e2ce,6),O(0,45,e,7,.4,.5,0xe5e2ce)}O(0,14.4,118,20,12,14,0xe3dccb),O(0,26.4,118,8,9,10,0xb8562f),O(0,35.4,118,8.2,1.8,10.2,2304301);for(let e of[-1,1])O(e*5,16,-147,3,1.6,3,3951182),O(e*16.5,20,103,3.4,2.6,8.5,0xd9772f);it(0,-153,16,.35,10,0xe5e2ce,6)})}var tm,nm,rm,im,am,om,sm,cm,lm,um,dm,eh,th,nh,rh,ih;function ah(){return(ah=e((()=>{u(),y(),c(),te(),oe(),at(),ct(),dt(),tn(),rn(),et(),op(),t({get portFinish(){return tm},get harbour(){return nm},get settleBerth(){return sp},set settleBerth(e){sp=e},get girder(){return $},set girder(e){$=e},get shipCrane(){return cp},set shipCrane(e){cp=e},get freightColours(){return cm},get cargoRow(){return lp},set cargoRow(e){lp=e},get freightTerminal(){return up},set freightTerminal(e){up=e},get hull(){return dp},set hull(e){dp=e},get containership(){return em},set containership(e){em=e},get oldSeed(){return ih}}),tm=new A.ShaderMaterial({vertexColors:!0,uniforms:{...ue},side:A.DoubleSide,vertexShader:`
    varying vec3 pigment,w;
    void main(){
      w=position;
      pigment=color;
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec3 pigment,w;
    ${D}
    void main(){
      vec3 n=normalize(cross(dFdx(w),dFdy(w)));
      float d=distance(w,cameraPosition);
      vec3 sky=hazeTint*vec3(1.01,1.02,1.03);
      float sun=max(0.,dot(n,sunVec));
      vec3 rgb=sqrt(pigment*(skyLightRaw(sun)+vec3(.5,.3,.12)*lampK*(1.-smoothstep(4.,46.,w.y))));
      float air=1.-exp(-d*.000193);
      gl_FragColor=vec4(mix(rgb,sky,air),1.);
    }`}),nm=new A.Group,rm=2.7,im=[[302,327,2.1],[327,336],[356,404],[422,478]],am=e=>e>=302&&e<317||e>=323&&e<327||e>=366&&e<368,(()=>{let e=r.elevations,t=[];if(!e)return;for(let t=g(1778);t<=1801;t++)for(let n=g(10604/6);n<=1786;n++){let r=t*6-10560,i=n*6-9240,a=t+n*s,o=([e,t,n,a])=>_(w(e-r,0,r-n),w(t-i,0,i-a)),c=T(o([127,1382,177,1458]),o([176,1433,229,1458]));c<13&&e[a]>20&&(e[a]=Math.round(42+(e[a]-42)*w(0,c-1)/12))}for(let[e,n,r=rm]of im)for(let i=e;i<n;i++)t.push([m[2*i],m[2*i+1],m[2*i+2],m[2*i+3],r,am(i)]);let n=new Map;for(let[e,r,i,a,o,c]of t){let t=i-e,l=a-r,u=t*t+l*l||1;for(let d=g((T(e,i)-24+10560)/6);d<=(w(e,i)+24+10560)/6;d++)for(let i=g((T(r,a)-24+9240)/6);i<=(w(r,a)+24+9240)/6;i++){let a=d*6-10560,f=i*6-9240,p=w(0,T(1,((a-e)*t+(f-r)*l)/u)),m=_(a-e-t*p,f-r-l*p),h=d+i*s;m<24&&m<(n.get(h)?.[2]??1/0)&&n.set(h,[a,f,m,o,c])}}for(let[t,[r,i,a,o,s]]of n){if(ne(r,i,m))a<16&&(e[t]=s?Math.round(w(-5,o-w(0,a-1.5)*.78)*20):-100);else{let n=w(0,T(1,(a-11)/12)),r=w(e[t]*.05,1.6);e[t]=Math.round((o*(1-n)+r*n)*20)}r>=210&&r<=234&&i>=1398&&i<=1416&&(e[t]=i>1412?34:-60)}for(let[t,n,r=rm]of im)for(let i=t+1;i<n;i++){if(am(i-1)===am(i))continue;let t=m[2*i],n=m[2*i+1],a=T(r,2.1);if(!(t>205&&t<240&&n>1392&&n<1422))for(let r=g((t-12+10560)/6);r<=(t+12+10560)/6;r++)for(let i=g((n-12+9240)/6);i<=(n+12+9240)/6;i++){let o=_(r*6-10560-t,i*6-9240-n),c=r+i*s;o<12&&(e[c]=w(e[c],Math.round((a-w(0,o-5)*.9)*20)))}}})(),om=[],sm={deck:47,portal:13,tip:e=>e/2+62,back:e=>-e/2-24,beam:8},cm=[9716272,3304323,5019017,0xc3b89f,7814971,0xbb7243,0xe1dfd3,8489363,4810624,5742510],lm=[],um=[],dm={length:131,beam:24,deck:9.7,aft:[50,63]},eh=(e,t,n,r)=>{(e||t)&&um.push({type:`ferry`,x:e,z:t,a:n,colour:r})},th=(e,t,n,r,i=0)=>{(e||t)&&um.push({type:[`trawler`,`tug`,`pilot`][r],x:e,z:t,a:n,shade:i})},nh=[];for(let[e,t]of[...v]){if(t.count!==1||t.a<-520||t.a>1700||t.b<-2e3||t.b>1200)continue;let n=t.links[0],r=n.x===t.a&&n.z===t.b,i=4.5;if(!(n.d<5.5))for(let[a,o]of im)for(let s=a;s<o;s++){if(am(s))continue;let a=m[2*s],o=m[2*s+1],c=m[2*s+2]-a,l=m[2*s+3]-o,u=_(c,l),d=((t.a-a)*c+(t.b-o)*l)/u;if(d<-1||d>u+1||S((t.b-o)*c-(t.a-a)*l)/u>1||!v.has(e))continue;nh.push([s,w(5.5,T(u-5.5,d))]);let f=t.a+(r?n.X-n.x:n.x-n.X)*i/n.d,p=t.b+(r?n.Z-n.z:n.z-n.Z)*i/n.d,h=ee[n.route.id][2],g=r?0:h.length-2;h[g]===t.a&&h[g+1]===t.b&&(h[g]=f,h[g+1]=p),r?(n.x=f,n.z=p,n.start+=i):(n.X=f,n.Z=p,n.route.length-=i),n.d-=i,t.a=f,t.b=p,v.delete(e),v.set(f+`,`+p,t)}}rh=[[-126,1294.6,.3917,45],[-13.6,1341.1,.4037,32]];for(let[e,t,n,r]of rh)for(let i=0;i<r;i++){let r=S(h(i*12.9898+e)*43758.5453)%1,a=(i+.5)*2.6;r<.36&&!an(e-h(n)*5.2,t+C(n)*5.2,3.5)&&en(e+C(n)*a-h(n)*5.2,t+h(n)*a+C(n)*5.2,n+(r<.1?x:0),nn[g(r*50)%nn.length])}ih=r.seed,r.seed=5719,up(),em(410.6,-1620,.0375),em(1588.2,60,-.0304,5975594),eh(218,-196.5,.935,2060154),eh(281,-104,.935,0xb8562f),th(300,262,-1.44,1),th(342,256.5,-1.44,1),th(384,252,-1.44,2);for(let e=0;e<(E?7:13);e++){let t=-640+e*(E?38:20.5);th(-166-(t+803)*.1312-5.6-(e%4==2?5.6:0),t,-3.01+(e%3-1)*.03+e%2*x,0,e)}sp(),r.seed=ih,ce.add(nm)})))()}export{M as C,ri as S,th as _,om as a,Q as b,nm as c,rh as d,nh as f,lm as g,sp as h,um as i,dp as l,am as m,dm as n,eh as o,im as p,rm as r,$ as s,sm as t,ah as u,op as v,Z as x,tf as y};