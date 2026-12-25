import{t as e}from"./rolldown-runtime-CsN_8e7u.js";import{c as t,f as n}from"./algeciras-drive-WigP9QlM.js";import{T as r,b as i,f as a,h as o,n as s,u as c}from"./network-Bz0WP2QI.js";import{r as l,s as u}from"./graphics-CHMA7nBR.js";import{D as d,I as f,L as p,R as m,h,t as g}from"./world-zSVUbB8Q.js";function _(e,t,n=0){M.set(t);for(let t=2;t<e.length;t++)for(let r of[e[0],e[t-1],e[t]])D.push(...r),O.push(M.r,M.g,M.b,n)}function v(e,t,n,r){M.set(r),k.push(e,t,n),A.push(M.r,M.g,M.b),j.push([e,t,n])}function y(e,t,n,i,a,o,s,l=0,u=0){u===1&&a>.3&&v(e,t+a/2,n,s);let d=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([t,a])=>{let s=t*i/2,u=a*o/2;return[e+s*c(l)-u*r(l),n+s*r(l)+u*c(l)]});d.forEach(([e,n],r)=>{let[i,o]=d[(r+1)%4];_([[e,t,n],[i,t,o],[i,t+a,o],[e,t+a,n]],s,u)}),_(d.map(([e,n])=>[e,t+a,n]),s,u)}function b(e,t,n,i,a,o,l,u=12,d=l,f=0){f===1&&o>.3&&v(e,t+o/2,n,l);let p=(t,i,a)=>[e+i*c(t*2*s/u),a,n+i*r(t*2*s/u)],m=[];for(let e=0;e<u;e++)_([p(e,i,t),p(e+1,i,t),p(e+1,a,t+o),p(e,a,t+o)],l,f),m.push(p(e,a,t+o));a>.01&&_(m,d,f)}function x(e,t,n,r){let i=a(t[0]-e[0],t[2]-e[2])||1,o=(t[2]-e[2])/i*n/2,s=(e[0]-t[0])/i*n/2;_([[e[0]-o,e[1],e[2]-s],[e[0]+o,e[1],e[2]+s],[t[0]+o,t[1],t[2]+s],[t[0]-o,t[1],t[2]-s]],r),_([[e[0],e[1]-n/2,e[2]],[e[0],e[1]+n/2,e[2]],[t[0],t[1]+n/2,t[2]],[t[0],t[1]-n/2,t[2]]],r)}function S(e){let[n,r,i,o]=e,s=a(i-n,o-r),c=(i-n)/s,l=(o-r)/s,u=(e,i,a,o,s=0xe9e7df)=>{let u=(e,i)=>{let a=n+c*e-l*i,o=r+l*e+c*i;return[a,t(a,o)+.035,o]};if(N(u(e,i)[0],u(e,i)[2],8))for(let t=e-a/2;t<e+a/2-.01;t+=6){let n=Math.min(e+a/2,t+6);_([u(t,i-o/2),u(n,i-o/2),u(n,i+o/2),u(t,i+o/2)],s)}};for(let e=90;e<s-80;e+=50)u(e,0,30,.9);for(let e=9;e<s;e+=18)for(let t of[-21,21])u(e,t,18,.9);for(let e of[26,s-26])for(let t=-18;t<=18;t+=3.6)t&&u(e,t,28,1.8);for(let e of[190,s-190])for(let t of[-8,8])u(e,t,44,5);for(let e=0;e<=s;e+=60)for(let i of[-28,28]){let a=n+c*e-l*i,o=r+l*e+c*i;N(a,o,9)&&t(a,o)>.3&&y(a,t(a,o),o,.35,.35,.35,0xffe9b0,0,1)}}function C(){if(!k.length)return;let e=new g.BufferGeometry;e.setAttribute(`position`,new g.Float32BufferAttribute(k,3)),e.setAttribute(`hue`,new g.Float32BufferAttribute(A,3)),e.computeBoundingSphere();let t=new g.Points(e,P);t.renderOrder=7,t.layers.set(1),t.onBeforeRender=e=>{P.uniforms.span.value=e.domElement.height},d.add(t),k=[],A=[]}function w(e,t){let n=new g.BufferGeometry;n.setAttribute(`position`,new g.Float32BufferAttribute(e,3)),n.setAttribute(`tone`,new g.Float32BufferAttribute(t,4)),n.computeBoundingSphere();let r=new g.Mesh(n,F);return r.layers.enable(1),r}function T(){let e=w(D,O);return d.add(e),C(),D=[],O=[],e}function E(e=420){let t=[[],[]],n=new Map,r=u?.6:1;for(let r=0;r<D.length;r+=9){let i=D[r],a=D[r+1],o=D[r+2],s=r/9*12,c=D[r+3]-i,l=D[r+4]-a,u=D[r+5]-o,d=D[r+6]-i,f=D[r+7]-a,p=D[r+8]-o,m=l*p-u*f,h=u*d-c*p,g=c*f-l*d,_=Math.sqrt(Math.sqrt(m*m+h*h+g*g)/2),v=t;if(_<3.5){let t=(_<1.2?`a`:`b`)+Math.floor(i/e)+`_`+Math.floor(o/e);(v=n.get(t))||n.set(t,v=[[],[]])}for(let e=0;e<9;e++)v[0].push(D[r+e]);for(let e=0;e<12;e++)v[1].push(O[s+e])}for(let[e,[t,i]]of n){let n=w(t,i),{center:a,radius:o}=n.geometry.boundingSphere,s=new g.LOD;s.position.copy(a),n.position.copy(a).negate(),s.addLevel(n,0),s.addLevel(new g.Object3D,(e[0]===`a`?460:1900)*r+o),s.layers.enable(1),d.add(s)}let i=w(...t);return d.add(i),C(),D=[],O=[],i}var D,O,k,A,j,M,N,P,F;function I(){return(I=e((()=>{n(),o(),h(),m(),l(),D=[],O=[],k=[],A=[],j=[],M=new g.Color,N=(e,t,n)=>(i(e,t)?.dist??99)>n,P=new g.ShaderMaterial({transparent:!0,depthWrite:!1,fog:!1,blending:g.AdditiveBlending,uniforms:{lampK:f.lampK,span:{value:700}},vertexShader:`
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
    }`}),F=new g.ShaderMaterial({side:g.DoubleSide,uniforms:{...f},vertexShader:`
    attribute vec4 tone;
    varying vec4 c;
    varying vec3 w,fine;
    void main(){
      c=tone;
      w=position;
      vec3 rel=fine=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,fragmentShader:`
    varying vec4 c;
    varying vec3 w,fine;
    ${p}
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
    }`})})))()}export{N as a,T as c,_ as i,E as l,x as n,I as o,y as r,S as s,j as t,b as u};