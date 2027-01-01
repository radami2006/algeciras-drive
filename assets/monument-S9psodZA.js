import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{c as t,f as n}from"./algeciras-drive-BGXCH7xw.js";import{D as r,b as i,f as a,h as o,n as s,u as c}from"./network-BqwmUgt4.js";import{a as l,u}from"./graphics-BuRNY9TJ.js";import{G as d,K as f,i as p,j as m,n as h,q as g,r as _,t as v,v as y}from"./ranges-D1v-Kgdt.js";import{n as b,t as x}from"./thrift-DvlpRoo2.js";function S(e,t,n=0){R.set(t);let{r,g:i,b:a}=R,o=e[0];for(let t=2;t<e.length;t++){let s=e[t-1],c=e[t];N.push(o[0],o[1],o[2],s[0],s[1],s[2],c[0],c[1],c[2]),P.push(r,i,a,n,r,i,a,n,r,i,a,n)}}function C(e,t,n,r){R.set(r),F.push(e,t,n),I.push(R.r,R.g,R.b),L.push([e,t,n])}function w(e,t,n,i,a,o,s,l=0,u=0){u===1&&a>.3&&C(e,t+a/2,n,s);let d=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([t,a])=>{let s=t*i/2,u=a*o/2;return[e+s*c(l)-u*r(l),n+s*r(l)+u*c(l)]});d.forEach(([e,n],r)=>{let[i,o]=d[(r+1)%4];S([[e,t,n],[i,t,o],[i,t+a,o],[e,t+a,n]],s,u)}),S(d.map(([e,n])=>[e,t+a,n]),s,u)}function T(e,t,n,i,a,o,l,u=12,d=l,f=0){f===1&&o>.3&&C(e,t+o/2,n,l);let p=(t,i,a)=>[e+i*c(t*2*s/u),a,n+i*r(t*2*s/u)],m=[];for(let e=0;e<u;e++)S([p(e,i,t),p(e+1,i,t),p(e+1,a,t+o),p(e,a,t+o)],l,f),m.push(p(e,a,t+o));a>.01&&S(m,d,f)}function E(e,t,n,r){let i=a(t[0]-e[0],t[2]-e[2])||1,o=(t[2]-e[2])/i*n/2,s=(e[0]-t[0])/i*n/2;S([[e[0]-o,e[1],e[2]-s],[e[0]+o,e[1],e[2]+s],[t[0]+o,t[1],t[2]+s],[t[0]-o,t[1],t[2]-s]],r),S([[e[0],e[1]-n/2,e[2]],[e[0],e[1]+n/2,e[2]],[t[0],t[1]+n/2,t[2]],[t[0],t[1]-n/2,t[2]]],r)}function D(e){let[n,r,i,o]=e,s=a(i-n,o-r),c=(i-n)/s,l=(o-r)/s,u=(e,i,a,o,s=0xe9e7df)=>{let u=(e,i)=>{let a=n+c*e-l*i,o=r+l*e+c*i;return[a,t(a,o)+.035,o]};if(z(u(e,i)[0],u(e,i)[2],8))for(let t=e-a/2;t<e+a/2-.01;t+=6){let n=Math.min(e+a/2,t+6);S([u(t,i-o/2),u(n,i-o/2),u(n,i+o/2),u(t,i+o/2)],s)}};for(let e=90;e<s-80;e+=50)u(e,0,30,.9);for(let e=9;e<s;e+=18)for(let t of[-21,21])u(e,t,18,.9);for(let e of[26,s-26])for(let t=-18;t<=18;t+=3.6)t&&u(e,t,28,1.8);for(let e of[190,s-190])for(let t of[-8,8])u(e,t,44,5);for(let e=0;e<=s;e+=60)for(let i of[-28,28]){let a=n+c*e-l*i,o=r+l*e+c*i;z(a,o,9)&&t(a,o)>.3&&w(a,t(a,o),o,.35,.35,.35,0xffe9b0,0,1)}}function O(){if(!F.length)return;let e=new p.BufferGeometry;e.setAttribute(`position`,new p.Float32BufferAttribute(F,3)),e.setAttribute(`hue`,new p.Float32BufferAttribute(I,3)),e.computeBoundingSphere();let t=new p.Points(e,B);t.renderOrder=7,t.layers.set(1),t.onBeforeRender=e=>{B.uniforms.span.value=e.domElement.height},m.add(t),F=[],I=[]}function k(e,t){let n=e.length/3,r=new Uint32Array(n),i=n>65535?new Uint32Array(n):new Uint16Array(n),a=(n,r)=>{let i=n*3,a=r*3,o=n*4,s=r*4;return e[i]===e[a]&&e[i+1]===e[a+1]&&e[i+2]===e[a+2]&&t[o]===t[s]&&t[o+1]===t[s+1]&&t[o+2]===t[s+2]&&t[o+3]===t[s+3]},o=0;for(let e=0;e<n;e+=3){let t=e&&a(e,e-3)&&a(e+1,e-1);i[e]=t?i[e-3]:o,t||(r[o++]=e),i[e+1]=t?i[e-1]:o,t||(r[o++]=e+1),i[e+2]=o,r[o++]=e+2}let s=new Float32Array(o*3),c=new Uint8Array(o*4);for(let n=0;n<o;n++){let i=r[n]*3,a=r[n]*4;for(let r=0;r<3;r++)s[n*3+r]=e[i+r],c[n*4+r]=Math.round(Math.sqrt(t[a+r])*255);c[n*4+3]=Math.round((t[a+3]+1)*85)}let l=new p.BufferGeometry;l.setAttribute(`position`,new p.BufferAttribute(s,3)),l.setAttribute(`tone`,new p.BufferAttribute(c,4,!0)),l.setIndex(new p.BufferAttribute(i,1)),l.computeBoundingSphere(),b(l);let u=new p.Mesh(l,V);return u.layers.enable(1),u}function A(){let e=k(N,P);return m.add(e),O(),N=[],P=[],e}function j(e=420){let t=N.length/9,n=Array(t),r=new Map,i=u?.6:1,a={count:0};for(let i=0,o=0;i<t;i++,o+=9){let t=N[o],s=N[o+1],c=N[o+2],l=N[o+3]-t,u=N[o+4]-s,d=N[o+5]-c,f=N[o+6]-t,p=N[o+7]-s,m=N[o+8]-c,h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.sqrt(Math.sqrt(h*h+g*g+_*_)/2),y=a;if(v<3.5){let n=((Math.floor(t/e)+500)*1e3+Math.floor(c/e)+500)*2+(v<1.2?0:1);(y=r.get(n))||r.set(n,y={count:0,fine:v<1.2})}y.count++,n[i]=y}let o=t-a.count,s=new Float32Array(o*9),c=new Float32Array(o*12),l=new Float32Array(a.count*9),d=new Float32Array(a.count*12),f=0;for(let e of r.values())e.start=e.next=f,f+=e.count;a.next=0;for(let e=0;e<t;e++){let t=n[e],r=t===a,i=r?l:s,o=r?d:c,u=t.next++;for(let t=0;t<9;t++)i[u*9+t]=N[e*9+t];for(let t=0;t<12;t++)o[u*12+t]=P[e*12+t]}let g=[];for(let e of r.values()){let t=s.subarray(e.start*9,(e.start+e.count)*9);W.setFromArray(t).getCenter(G);let n=0;for(let e=0;e<t.length;e+=3)n=Math.max(n,(t[e]-G.x)**2+(t[e+1]-G.y)**2+(t[e+2]-G.z)**2);n=Math.sqrt(n),g.push({start:e.start*3,count:e.count*3,ball:new p.Sphere(G.clone(),n),reach:(e.fine?460:1900)*i+n})}if(g.length){let e=k(s,c);e.frustumCulled=!1,e.userData.pieces=g,h(e,g.length),U.push(e),m.add(e)}let _=k(l,d);return m.add(_),O(),N=[],P=[],_}function M(e,t,n){G.setFromMatrixPosition(e.matrixWorld);for(let r of U){let{groups:i}=r.geometry;r._multiDrawCount=i.length=0,r.isBatchedMesh=!n,r.material=n?H:V;for(let a of r.userData.pieces)G.distanceTo(a.ball.center)<a.reach*e.zoom&&t.intersectsSphere(a.ball)&&(n?i.push({start:a.start,count:a.count,materialIndex:0}):_(r,a.start,a.count,!0));r.visible=n?i.length>0:r._multiDrawCount>0}}var N,P,F,I,L,R,z,B,V,H,U,W,G;function K(){return(K=e((()=>{n(),o(),y(),g(),l(),v(),x(),N=[],P=[],F=[],I=[],L=[],R=new p.Color,z=(e,t,n)=>(i(e,t)?.dist??99)>n,B=new p.ShaderMaterial({transparent:!0,depthWrite:!1,fog:!1,blending:p.AdditiveBlending,uniforms:{lampK:d.lampK,span:{value:700}},vertexShader:`
    attribute vec3 hue;
    uniform float span,lampK; varying vec3 tint;
    void main(){
      vec3 rel=position-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      vec3 v=mat3(viewMatrix)*rel;
      float d=length(v);
      v*=1.-min(.8,d*.2)/d;
      tint=hue*lampK*exp(-d*.00022);
      gl_PointSize=lampK<.02 ? 0. : clamp(span*2.4/d,span*.0055,span*.12);
      gl_Position=lampK<.02 ? vec4(2.,2.,2.,1.) : projectionMatrix*vec4(v,1.);
    }`,fragmentShader:`
    varying vec3 tint;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(tint*(1.-smoothstep(.1,.45,r)+pow(max(0.,1.-r),2.4)*.55),1.);
    }`}),V=new p.ShaderMaterial({side:p.DoubleSide,uniforms:{...d},vertexShader:`
    attribute vec4 tone;
    varying vec4 c;
    varying vec3 w,fine;
    void main(){
      c=vec4(tone.rgb*tone.rgb,tone.a*3.-1.);
      w=position;
      vec3 rel=fine=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec4 c;
    varying vec3 w,fine;
    ${f}
    void main(){
      vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view);
      vec3 paint=c.rgb;
      if(c.a<-.5){
        // The angle is rounded: its last digits, times the size of the map, are noise.
        float turn=floor(atan(N.x+1e-5,-N.z)*150.+.5)/150.;
        vec2 across=vec2(cos(turn),sin(turn));
        float u=dot(w.xz,across), near1=1.-smoothstep(25.,95.,d), near2=1.-smoothstep(160.,700.,d);
        paint*=1.+.13*near1*sin(u*7.);
        float sheet=floor(u/5.5), stain=fract(sin(sheet*91.7+floor(w.y/9.)*17.3)*4375.5);
        paint*=1.-.1*near2*(stain-.4);
        paint*=1.-.2*near2*step(.985,fract(u/5.5));
        float run=fract(sin(floor(u*1.7)*12.98)*4375.5);
        paint=mix(paint,vec3(.42,.3,.22),near1*.2*step(.86,run)*(1.-abs(N.y)));
      }
      vec3 lit=paint*skyLightRaw(max(0.,dot(N,sunVec)))*1.1*(.9+.1*N.y);
      float mist=.78*(1.-exp(-d*.00016));
      vec3 rgb=mix(lit,hazeTint*vec3(.9,.93,.94),mist);
      float lamp=c.a>1.5 ? 1. : max(c.a,0.)*lampK;
      gl_FragColor=vec4(mix(rgb,c.rgb*1.25,lamp*(1.-mist*.5)),1.);
    }`}),H=[V],U=[],W=new p.Box3,G=new p.Vector3})))()}export{z as a,A as c,T as d,S as i,j as l,E as n,K as o,w as r,D as s,L as t,M as u};