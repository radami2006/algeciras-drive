import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{M as t,c as n,f as r,j as i}from"./algeciras-drive-BGXCH7xw.js";import{D as a,b as o,d as s,f as c,h as l,i as u,u as d,v as f,y as p}from"./network-BqwmUgt4.js";import{a as m,o as h,s as g}from"./roam-BqzgYfkb.js";import{a as _,l as v,u as y}from"./graphics-BuRNY9TJ.js";import{B as ee,G as b,I as te,K as x,i as S,j as C,o as ne,q as re,v as ie,z as w}from"./ranges-D1v-Kgdt.js";import{C as ae,d as oe,v as T}from"./vegetation-Dw9mnV0W.js";function E(e,t,n){let r=s(e),i=s(t),a=s(n),o=j(e-r),c=j(t-i),l=j(n-a),u=(e,t,n)=>e+(t-e)*n;return u(u(u(A(r,i,a),A(r+1,i,a),o),u(A(r,i+1,a),A(r+1,i+1,a),o),c),u(u(A(r,i,a+1),A(r+1,i,a+1),o),u(A(r,i+1,a+1),A(r+1,i+1,a+1),o),c),l)}var D,O,k,A,j,M,N,P,F,I,L,R,z,B,V,H,U,W,G,K,q,J,Y,X,Z,Q,$,se,ce;function le(){return(le=e((()=>{t(),r(),l(),m(),_(),te(),ie(),re(),oe(),D=[7900,-2e3,9060,2340],O=6,k=e=>e-s(e),A=(e,t,n=0)=>k(a(e*127.1+t*311.7+n*74.7)*43758.5453),j=e=>e*e*(3-2*e),M=(e,t,r=O)=>[(n(e+r,t)-n(e-r,t))/(2*r),(n(e,t+r)-n(e,t-r))/(2*r)],N=(e,t)=>e>D[0]&&e<D[2]&&t>D[1]&&t<D[3],P=(e,t)=>e>8560&&t>-1250&&t<330&&n(e,t)<230,F=u.filter(([e,t])=>(e===`wood`||e===`scrub`||e===`forest`)&&N(t[0],t[1])).map(([,e])=>{let t=1e9,n=1e9,r=-1e9,i=-1e9;for(let a=0;a<e.length;a+=2)t=p(t,e[a]),r=f(r,e[a]),n=p(n,e[a+1]),i=f(i,e[a+1]);return{p:e,x:t,z:n,X:r,Z:i}}),I=(e,t)=>F.some(n=>e>n.x&&e<n.X&&t>n.z&&t<n.Z&&g(e,t,n.p)),L=s((D[2]-D[0])/O)+1,R=s((D[3]-D[1])/O)+1,z=new Float32Array(L*R);for(let e=0;e<R;e++)for(let t=0;t<L;t++){let r=D[0]+t*O,i=D[1]+e*O,a=n(r,i);if(a<.5)continue;let[s,l]=M(r,i),u=c(s,l);if(u<.7)continue;let d=o(r,i);d&&d.dist<d.s.w/2+6||h(r,i,a+.5)||(z[e*L+t]=j(f(0,p(1,(u-.72)/.5))))}B=[],V=[],H=[],U=new Map,W=(e,t)=>{let r=t*L+e;if(U.has(r))return U.get(r);let i=D[0]+e*O,a=D[1]+t*O,o=n(i,a),[s,l]=M(i,a),u=c(s,1,l),d=z[r],m=E(i*.035,o*.012,a*.035),h=k(o/17+E(i*.02,3,a*.02)*2.4),g=A(e,t,5),_=d?-1+d*(2.4+9*f(0,m-.38)*p(1,c(s,l)/1.8)+2.6*(h<.3)+1.6*g):-1.6,v=[i+(A(t,e,2)-.5)*2.4*d,a+(A(e,t,3)-.5)*2.4*d];return B.push(v[0]-s/u*_,o+_/u+(n(...v)-o)*.5,v[1]-l/u*_),V.push(d,m,p(1,c(s,l)/3)),U.set(r,B.length/3-1),B.length/3-1};for(let e=0;e+1<R;e++)for(let t=0;t+1<L;t++){let n=[z[e*L+t],z[e*L+t+1],z[(e+1)*L+t+1],z[(e+1)*L+t]];if(f(...n)<.08)continue;let[r,i,a,o]=[W(t,e),W(t+1,e),W(t+1,e+1),W(t,e+1)];A(t,e,9)<.5?H.push(r,i,o,i,a,o):H.push(r,i,a,r,a,o)}G=12,K=new Map,q=(e,t)=>{let r=e+`,`+t;if(!K.has(r)){let[i,a]=M(e,t,G),o=1.2+2.4*A(e,t,8);K.set(r,B.length/3),B.push(e,n(e,t)+o,t),V.push(-1,E(e*.035,1,t*.035),p(1,c(i,a)/3))}return K.get(r)};for(let e=D[1];e<D[3];e+=G)for(let t=D[0];t<D[2];t+=G){let r=t+G/2,i=e+G/2,a=n(r,i);if(a<12||P(r,i)||!I(r,i))continue;let s=o(r,i);s&&s.dist<s.s.w/2+9||h(r,i,a+.5)||H.push(q(t,e),q(t+G,e),q(t,e+G),q(t+G,e),q(t+G,e+G),q(t,e+G))}(J=new S.BufferGeometry).setAttribute(`position`,new S.Float32BufferAttribute(B,3)),J.setAttribute(`tone`,new S.Float32BufferAttribute(V,3)),J.setIndex(H),J.computeBoundingSphere(),Y=`
  float mist=.78*(1.-exp(-d*.00016));
  gl_FragColor=vec4(mix(lit,hazeTint*vec3(.9,.93,.94),mist),1.);`,(X=new S.Mesh(J,new S.ShaderMaterial({side:S.DoubleSide,uniforms:{...b},vertexShader:`
    attribute vec3 tone;
    varying vec3 c,w,fine;
    void main(){
      c=tone; w=position;
      vec3 rel=fine=w-cameraPosition;
      float d=length(rel);
      if(tone.x<0.){ float sink=(1.-smoothstep(230.,420.,d))*9.; rel.y-=sink; }
      // The hills beyond the tiles have a coarser grid that would cut through:
      // draw the rock a little nearer along the line of sight.
      rel*=1.-24.*smoothstep(160.,620.,d)/max(d,1.);
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec3 c,w,fine;
    ${x}
    float h3(vec3 p){ p=fract(p*vec3(.1031,.1137,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){
      vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
        mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    void main(){
      vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view), near=1.-smoothstep(120.,700.,d);
      vec3 p=vec3(w.x-8500.,w.y,w.z);
      // Beds dip to the west; joints cross them.
      float bed=p.y+p.x*.32, big=n3(p*vec3(.035,.02,.035)), mid=n3(p*vec3(.16,.05,.16)), fineN=n3(p*vec3(.9,.7,.9));
      float strata=n3(vec3(p.x*.012,bed*.42,p.z*.012));
      vec3 stone=mix(vec3(.60,.565,.50),vec3(.83,.81,.75),mid*.55+big*.45);
      stone*=.80+.34*strata;
      stone=mix(stone,vec3(.66,.50,.35),smoothstep(.62,.86,big)*.45);
      stone*=1.-.34*smoothstep(.60,.84,n3(p*vec3(.22,.018,.22)+7.));
      // Bedding planes and upright joints, broken up by the noise.
      float warp=n3(p*vec3(.12,.12,.12)+3.)*2.6, close=1.-smoothstep(25.,170.,d);
      float seam=abs(fract(bed*.21+warp)-.5)*2., joint=abs(fract((p.x+p.z)*.085+warp*1.3+strata)-.5)*2.;
      stone*=mix(1.,.68+.32*smoothstep(.0,.16,seam),.75*smoothstep(.3,.6,n3(p*.11+31.)));
      stone*=mix(1.,.72+.28*smoothstep(.0,.12,joint),.7*smoothstep(.4,.65,n3(p*.09+57.)));
      float grit=n3(p*vec3(2.7,2.1,2.7))*.6+n3(p*vec3(7.1,5.3,7.1))*.4;
      stone*=1.+close*(grit-.5)*.75;
      stone*=1.+near*(fineN-.5)*.5;
      // Bushes hold on to the ledges and fill the gentler gullies.
      float grow=smoothstep(.36,.75,N.y)+smoothstep(.5,.72,n3(p*vec3(.07,.09,.07)+11.))*(1.-c.z)*.9;
      float leaf=smoothstep(.45,.62,grow*.7+.42*(n3(p*.45)-.5)+.16*(fineN-.5));
      if(c.x<0.) leaf=mix(.55,1.,smoothstep(.28,.5,n3(p*vec3(.06,.05,.06)+2.)));
      vec3 green=mix(vec3(.115,.152,.066),vec3(.235,.27,.12),n3(p*.7+5.))*(.75+.5*fineN);
      if(c.x<0.) green=mix(green*1.25,vec3(.30,.29,.17),.45*smoothstep(.42,.7,n3(p*vec3(.11,.05,.11)+21.)));
      vec3 base=mix(stone*stone*.98,green,leaf*.92);
      N=normalize(N+near*.5*(vec3(mid,fineN,n3(p*.5+9.))-.5+close*.9*(vec3(grit,n3(p*2.3+5.),n3(p*1.9+17.))-.5))*(1.-leaf*.5));
      vec3 lit=base*skyLightRaw(max(0.,dot(N,sunVec)))*1.16*(.86+.14*N.y);
      ${Y}
    }`}))).layers.enable(1),C.add(X),Z=[],Q=y||v?18:11;for(let e=D[1];e<D[3];e+=Q)for(let t=D[0];t<D[2];t+=Q){let r=t+(A(t,e)-.5)*Q*.9,i=e+(A(e,t)-.5)*Q*.9,a=n(r,i);if(a<9)continue;let[s,l]=M(r,i),u=c(s,l),d=E(r*.013,1,i*.013);if(u>1.15||A(r,i,4)>.5+d||!I(r,i))continue;let f=o(r,i);f&&f.dist<f.s.w/2+4.4||h(r,i,a+.5)||h(r+4,i,a+.5)||h(r-4,i,a+.5)||Z.push([r,a,i,1.5+2.6*A(i,r,6)*(.5+d)])}for(let[e,t,r,i]of Z)ne(e,r,a=>{a&&(i>3?ae(e,r,i*1.35,0,!y):T(e,-.15,r,i*1.05,i*.95,!y),!y&&i>2.6&&T(e+i*.9,n(e+i*.9,r+i*.5)-t-.15,r+i*.5,i*.7,i*.6,!1))});{let e=[],t=[];for(let t=0;t<6;t++)e.push([d(t*Math.PI/3),0,a(t*Math.PI/3)]);let n=[...e.map(([e,,t])=>[e,-.35,t]),...e.map(([e,,t],n)=>[e*.8+.1*(n&1),.42+.12*(n&1),t*.8]),[.05,.82,-.04]];for(let e=0;e<6;e++){let n=(e+1)%6;t.push(e,n,n+6,e,n+6,e+6,e+6,n+6,12)}let r=new S.InstancedBufferGeometry;r.setAttribute(`position`,new S.Float32BufferAttribute(n.flat(),3)),r.setIndex(t),r.setAttribute(`site`,new S.InstancedBufferAttribute(new Float32Array(Z.flat()),4)),r.instanceCount=Z.length;let i=new S.Mesh(r,new S.ShaderMaterial({side:S.DoubleSide,uniforms:{...b},vertexShader:`
      attribute vec4 site;
      varying vec3 w,fine; varying float t;
      void main(){
        t=fract(sin(dot(site.xz,vec2(12.9898,78.233)))*43758.5453);
        float d=distance(site.xyz,cameraPosition), a=t*6.28;
        vec3 p=position; p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
        w=site.xyz+p*site.w*vec3(1.5,1.25,1.5)*smoothstep(90.,175.,d);
        vec3 rel=fine=w-cameraPosition;
        rel*=1.-26.*smoothstep(160.,620.,d)/max(d,1.);
        rel.y-=dot(rel.xz,rel.xz)/14300000.;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
      }`,fragmentShader:`
      varying vec3 w,fine; varying float t;
      ${x}
      void main(){
        vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
        vec3 view=cameraPosition-w; if(dot(N,view)<0.) N=-N;
        float d=length(view);
        vec3 lit=mix(vec3(.115,.152,.066),vec3(.215,.25,.115),t)*(.75+.6*fract(t*7.))*skyLightRaw(max(0.,.45+.55*dot(N,sunVec)))*1.6;
        ${Y}
      }`}));i.frustumCulled=!1,C.add(i)}for(let e=D[1];e<D[3];e+=6)for(let t=D[0];t<D[2];t+=6){if(P(t,e)||!I(t,e))continue;let n=ee(t,e),r=w.image.data;r[n+2]=p(r[n+2],30+60*E(t*.03,4,e*.03))}w.needsUpdate=!0,$=F.map(e=>{let t=new Path2D;for(let n=0;n<e.p.length;n+=2)t.lineTo(e.p[n],e.p[n+1]);return t.closePath(),{...e,path:t}}),se=i.groundDetails,i.groundDetails=(e,t,n,r)=>{if(t>D[0]-130&&t<D[2]&&n>D[1]-130&&n<D[3]){e.fillStyle=i.landBase;for(let r of $)r.X>t&&r.x<t+120&&r.Z>n&&r.z<n+120&&e.fill(r.path)}se(e,t,n,r)},ce={cliffs:X,bushes:Z,triangles:H.length/3,inWild:I,steepAt:(e,t)=>z[Math.round((t-D[1])/O)*L+Math.round((e-D[0])/O)]||0}})))()}le();export{M as gradient,E as noise,ce as rock};