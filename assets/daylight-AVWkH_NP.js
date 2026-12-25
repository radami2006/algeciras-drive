import{n as e,t}from"./rolldown-runtime-CsN_8e7u.js";import{A as n,O as r,k as i}from"./algeciras-drive-WigP9QlM.js";import{T as a,f as o,h as s,u as c}from"./network-Bz0WP2QI.js";import{o as l,r as u,s as d}from"./graphics-CHMA7nBR.js";import{B as f,D as p,E as m,I as h,L as g,O as _,R as v,g as y,h as b,m as x,t as S}from"./world-zSVUbB8Q.js";import{C,T as w,c as T,u as E,w as D}from"./vegetation-BMUVALeB.js";import{o as O,t as k}from"./facades-BRcN8rgj.js";import{b as A,u as j}from"./harbour-C5vNWybj.js";var M=e({depthOnly:()=>I,lastSunX:()=>B,lastSunZ:()=>V,lightGLSL:()=>H,lightMaterial:()=>P,lightMatrix:()=>L,shadowTarget:()=>z,sheets:()=>G,sunDir:()=>f,sunUniforms:()=>R,sunlight:()=>F,updateLight:()=>N});function N(e,t,n){R.tailGlow.value=r.walker?0:h.lampK.value*(r.braking?1:.3),R.pedestrian.value.set(e,t,+!!r.driver?.visible),R.carOrigin.value.copy(r.car.position),r.craft&&!r.craft.kind.boat&&(R.carOrigin.value.x+=5e4);let i=!r.vehicleType&&r.car.userData.slim;if(i?R.carBulk.value.set(i.wide/1.86,i.length/4):R.carBulk.value.set(1,1),R.carHeading.value.set(a(r.angle),c(r.angle)),R.eco.value=d,R.headK.value=r.walker?0:h.lampK.value,l){z&&z.dispose(),z=null,R.sunDepth.value=null,R.shadowStep.value=0;return}let s=d?768:2048;if(z&&z.width===s||(z&&z.dispose(),z=new S.WebGLRenderTarget(s,s,{depthTexture:new S.DepthTexture(s,s,S.UnsignedIntType),minFilter:S.NearestFilter,magFilter:S.NearestFilter}),R.sunDepth.value=z.depthTexture,R.shadowStep.value=1/s,B=1/0),o(e-B,t-V)<26)return;B=e,V=t,F.position.set(e,n,t).addScaledVector(f,184),F.lookAt(e,n,t),F.updateMatrixWorld(),L.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse);let u=[r.car,r.driver,_,D,A,C,x].filter(e=>e?.visible);for(let e of u)e.visible=!1;p.overrideMaterial=I,m.setRenderTarget(z),m.render(p,F),m.setRenderTarget(null),p.overrideMaterial=null;for(let e of u)e.visible=!0}function P(e,t){e.map&&t!==`ground`&&G.add(e.map);let n=e.onBeforeCompile,r=e.customProgramCacheKey();return e.customProgramCacheKey=()=>r+`-sun-`+t,e.onBeforeCompile=function(r,i){n.call(this,r,i),Object.assign(r.uniforms,R),r.vertexShader=`varying vec3 vStreetPos,vFine;
`+r.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
 vStreetPos=(modelMatrix*vec4(position,1.)).xyz;
 vFine=vStreetPos-cameraPosition;`),r.fragmentShader=H+r.fragmentShader.replace(`#include <opaque_fragment>`,`
      vec3 normalW=normalize(cross(dFdx(vFine),dFdy(vFine)));
      float shade=shelter(vStreetPos,normalW);
      vec3 fineN=${t===`ground`?`relief(normalW,vFine,diffuseColor.rgb,.028)`:t===`architecture`?`relief(normalW,vFine,diffuseColor.rgb,.05)`:`normalW`};
      float sunlight=sunFacing(fineN);
      vec3 ambient=skyFill(fineN);
      vec3 direct=sunTint*sunlight;
      ${t===`foliage`?`
        // Leaves transmit some light from behind and scatter it through the crown.
        float backlit=max(0.,dot(-normalW,sunVector));
        direct+=sunTint*vec3(.33,.39,.23)*backlit;
        ambient+=skyAmbient*vec3(.19,.19,.07);
      `:``}
      outgoingLight*=ambient+direct*(1.-shade);
      outgoingLight+=diffuseColor.rgb*(lampLight(vStreetPos)*3.+headLight(vStreetPos)*1.5);
      ${t===`architecture`&&e!==k?`
        // Panes on the painted sheets are dark and slightly blue: they mirror
        // the sky, more so at a grazing angle, and flash back the sun.
        vec3 tint0=diffuseColor.rgb;
        float bluish=(tint0.b-tint0.r)/(tint0.b+.004);
        float pane0=smoothstep(.24,.4,bluish)*(1.-smoothstep(.8,.9,bluish))*(1.-smoothstep(.12,.22,tint0.g))*(1.-abs(normalW.y));
        if(pane0>.02){
          vec3 look0=normalize(vFine),R0=reflect(look0,normalW);
          float skim=pow(1.-clamp(dot(-look0,normalW),0.,1.),4.);
          vec3 seen=mix(skyAmbient*.3,pow(skyEnv(R0),vec3(2.2)),smoothstep(-.12,.2,R0.y));
          outgoingLight=mix(outgoingLight,seen,pane0*(.14+.6*skim)*(1.-.5*nightK));
          outgoingLight+=sunTint*pow(max(0.,dot(R0,sunVector)),260.)*pane0*1.6*(1.-shade)*(1.-nightK);
        }
      `:``}
      ${t===`architecture`?e===k?U:W:``}
      ${t===`ground`?`
        vec3 delta=vStreetPos-carOrigin;
        vec2 local=vec2(dot(delta.xz,carHeading.yx),dot(delta.xz,vec2(-carHeading.x,carHeading.y)))/carBulk;
        float ao=length(max(abs(local)-vec2(.73,1.56),vec2(0.)));
        vec2 castDir=sunVector.xz/sunVector.y;
        if(pedestrian.z>0.){
          vec2 offset=vStreetPos.xz-pedestrian.xy;
          float t=clamp(-dot(offset,castDir)/dot(castDir,castDir),0.,1.61);
          float width=.133+.118*smoothstep(.55,1.04,t)-.1*smoothstep(1.37,1.6,t);
          float shadow=1.-smoothstep(width-.055,width+.082,length(offset+castDir*t));
          outgoingLight*=1.-.56*(1.-.85*lampK)*shadow*(1.-shade);
          outgoingLight*=.45+.55*smoothstep(.06,.43,length(offset));
        }
        vec2 shift=vec2(dot(castDir,carHeading.yx),dot(castDir,vec2(-carHeading.x,carHeading.y)));
        shift/=carBulk;
        float shell=length(max(abs(local+shift*.65)-vec2(.93,1.962),vec2(0.)));
        float top=length(max(abs(local+shift*1.22)-vec2(.72,1.12),vec2(0.)));
        float projected=min(shell,top);
        float wheel=length(max(abs(abs(local)-vec2(.89,1.355))-vec2(.105,.146),vec2(0.)));
        // By lamplight the moon's shadow of the car hardly shows.
        outgoingLight*=1.-.65*(1.-.9*lampK)*(1.-smoothstep(.04,.221,projected))*(1.-shade);
        outgoingLight*=(.19+.81*smoothstep(.05,.69,ao))*(.23+.77*smoothstep(0.,.26,wheel));
        if(tailGlow>0.){
          vec2 offset=(vec2(abs(local.x)*.8,local.y)-vec2(.42,2.35))*vec2(.95,.62);
          outgoingLight+=vec3(.2,.008,.005)*tailGlow*pow(max(0.,1.-length(offset)),2.);
        }
        vec3 viewRay=normalize(vStreetPos-cameraPosition);
        float sparkle=max(0.,dot(reflect(viewRay,fineN),sunVector));
        float glint=clamp(diffuseColor.r*6.,.24,1.);
        outgoingLight+=sunTint*.085*pow(sparkle,13.)*glint*(1.-shade);
        // Wet asphalt mirrors the sky at grazing angles.
        float low0=1.-clamp(dot(-viewRay,normalW),0.,1.);
        float wetSheen=wetK*(.1+.5*pow(low0,3.));
        #ifdef PUDDLES
          // Standing water is flat and clear: a sharper mirror than wet tar.
          wetSheen=mix(wetSheen,.16+.76*pow(low0,2.6),min(1.,puddle));
        #endif
        vec3 wetN=normalize(mix(normalW,fineN,.5));
        outgoingLight=mix(outgoingLight,pow(skyEnv(reflect(viewRay,wetN)),vec3(2.2))*.78,wetSheen);
        // Lamps drawn out over the wet street towards the eye.
        if(wetSheen>.02&&lampK>.02)outgoingLight+=lampLight(vStreetPos+reflect(viewRay,normalW)*3.)*(wetSheen*.45+wetK*.1);
        float horizonFade=smoothstep(38.,540.,length(cameraPosition-vStreetPos));
        outgoingLight=mix(outgoingLight,pow(hazeTint,vec3(2.2)),.3*horizonFade);
      `:``}
      #include <opaque_fragment>
    `)},e}var F,I,L,R,z,B,V,H,U,W,G;function K(){return(K=t((()=>{i(),s(),u(),b(),w(),E(),O(),j(),v(),n({get sunDir(){return f},get sunlight(){return F},get depthOnly(){return I},get lightMatrix(){return L},get sunUniforms(){return R},get shadowTarget(){return z},set shadowTarget(e){z=e},get lastSunX(){return B},set lastSunX(e){B=e},get lastSunZ(){return V},set lastSunZ(e){V=e},get updateLight(){return N},set updateLight(e){N=e},get sheets(){return G},get lightGLSL(){return H},get lightMaterial(){return P},set lightMaterial(e){P=e}}),F=new S.OrthographicCamera(-84,84,84,-84,1,390),I=new S.MeshDepthMaterial({side:S.DoubleSide}),I.colorWrite=!1,I.onBeforeCompile=e=>{e.uniforms.leafMask={value:T.map},e.fragmentShader=`uniform sampler2D leafMask; varying vec2 maskUV;
`+e.fragmentShader.replace(`#include <clipping_planes_fragment>`,`
    #include <clipping_planes_fragment>
    if(maskUV.x<0. && texture2D(leafMask,vec2(-maskUV.x,maskUV.y)).a<.34) discard;
  `),e.vertexShader=`varying vec2 maskUV;
`+e.vertexShader.replace(`#include <project_vertex>`,`
    maskUV=uv;
    #include <project_vertex>
    if (floor(uv.x/128.)==64.) gl_Position=vec4(2.,2.,2.,1.);
  `)},I.defaultAttributeValues={uv:[0,0]},L=new S.Matrix4,R={sunDepth:{value:null},sunMatrix:{value:L},shadowStep:{value:1/1536},sunVector:{value:f},...h,carBulk:{value:new S.Vector2(1,1)},carOrigin:{value:new S.Vector3},pedestrian:{value:new S.Vector3},tailGlow:{value:0},headK:{value:0},carHeading:{value:new S.Vector2},eco:{value:!1}},V=B=1/0,H=g+`
  uniform sampler2D sunDepth;
  uniform mat4 sunMatrix;
  uniform float shadowStep;
  uniform float tailGlow,headK;
  uniform vec3 sunVector,carOrigin,pedestrian; uniform vec2 carBulk;
  uniform vec2 carHeading;
  uniform bool eco;
  varying vec3 vStreetPos;
  // The same point seen from the camera. Facets are measured on it: twenty
  // kilometres from the origin, world metres are too coarse for that.
  varying vec3 vFine;
  // Low sun still has to read on the road, so grazing light falls off slowly.
  float sunFacing(vec3 n){return pow(max(0.,dot(n,sunVector)),.74);}
  // Two dipped beams ahead of the player's car.
  vec3 headLight(vec3 p){
    if(headK<.02)return vec3(0.);
    vec3 d=p-carOrigin-vec3(0.,.62,0.);
    float along=dot(d.xz,vec2(carHeading.x,-carHeading.y));
    if(along<1.6||along>62.)return vec3(0.);
    float side=abs(dot(d.xz,carHeading.yx))-.6;
    float spread=1.+along*.17;
    vec2 q=vec2(side,d.y*1.5+along*.012)/spread;
    float beam=exp(-dot(q,q)*1.9)*smoothstep(1.6,6.,along)*(1.-smoothstep(26.,62.,along));
    return vec3(1.,.93,.76)*beam*headK*1.15/(1.+along*.022);
  }
  // Fine relief up close: the paint itself says where the grain, the joints
  // and the window recesses are, so no second texture has to be read.
  vec3 relief(vec3 n,vec3 p,vec3 paint,float depth){
    float k=depth*(1.-smoothstep(9.,34.,length(p)));
    if(eco||k<=0.)return n;
    float h=dot(sqrt(max(paint,vec3(0.))),vec3(.3,.59,.11));
    vec3 a=dFdx(p),b=dFdy(p),r=cross(b,n),s=cross(n,a);
    float det=dot(a,r);
    vec3 g=sign(det)*(dFdx(h)*r+dFdy(h)*s)*k;
    g*=min(1.,.7*abs(det)/(length(g)+1e-9));
    return normalize(abs(det)*n-g);
  }
  float shelter(vec3 pos,vec3 n){
    if(shadowStep==0.)return 0.;
    vec3 uvw=(sunMatrix*vec4(pos+n*(shadowStep*142.),1.)).xyz*.5+.5;
    float edge=max(abs(uvw.x-.5),abs(uvw.y-.5));
    if(edge>.497)return 0.;
    float depth=uvw.z-shadowStep*.43;
    vec2 g=uvw.xy/shadowStep-.5;
    vec2 f=fract(g);
    vec2 p=(floor(g)+.5)*shadowStep;
    vec2 offset=vec2(shadowStep,0.);
    float a=step(texture2D(sunDepth,p).x,depth);
    float b=step(texture2D(sunDepth,p+offset.xy).x,depth);
    float c=step(texture2D(sunDepth,p+offset.yx).x,depth);
    float d=step(texture2D(sunDepth,p+offset.xx).x,depth);
    float visibility=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
    return visibility*(1.-smoothstep(.38,.495,edge));
  }
`,U=`
      if(lampK>.02){
        vec4 pane=vec4(0.);
        float shop=0.;
        vec2 split=vec2(1.);
        if(cell<8.)pane=vec4(60.,43.,136.,133.);
        else if(cell<16.)pane=vec4(35.,43.,186.,183.);
        else if(cell>=24. && cell<32.){pane=vec4(16.,84.,224.,146.);shop=1.;}
        else if(cell>=40. && cell<48.)pane=vec4(69.,36.,118.,183.);
        else if(cell>=48. && cell<54.){pane=vec4(4.,24.,250.,180.);split=vec2(4.,1.);}
        else if(cell==82. || cell==83.){pane=vec4(0.,0.,256.,256.);split=vec2(2.);}
        else if(cell==92.)pane=vec4(50.,50.,156.,137.);
        else if(cell==95.)pane=vec4(88.,62.,80.,113.);
        else if(cell==98.)pane=vec4(64.,59.,128.,123.);
        else if(cell>92. && cell<95.)pane=vec4(18.,53.,220.,136.);
        if(pane.z>0.){
          vec2 q=(p*256.-pane.xy)/pane.zw;
          vec2 soft=fwidth(vMapUv)*256./pane.zw*.5+.004;
          vec2 inside=smoothstep(vec2(0.),soft,q)*smoothstep(vec2(0.),soft,1.-q);
          vec3 room=fract(vec3(bay+floor(q.x*split.x)*.37+cell*.13,floor(vMapUv.y)+cell*.71,bay*.31+cell)*vec3(.1031,.1137,.0973));
          room+=dot(room,room.yzx+33.33);
          room=fract((room.xxy+room.yzz)*room.zyx);
          float on=step(room.x,mix(litK*(split.x>1.?.7:1.),shopK,shop));
          // Most rooms are warm, some kitchens white, the odd television blue.
          vec3 bulb=room.y<.66?vec3(1.,.62,.27):room.y<.92?vec3(1.,.83,.58):vec3(.42,.62,1.);
          if(shop>0.)bulb=room.y<.6?vec3(1.,.78,.46):vec3(.88,.95,.9);
          float cloth=smoothstep(.16,.42,dot(base,vec3(.3,.59,.11)));
          float depth=.62+.38*smoothstep(1.,.1,q.y);
          float glow=mix(1.,.42,cloth*(1.-shop))*(.55+.45*room.z)*depth;
          outgoingLight+=bulb*glow*on*inside.x*inside.y*lampK*(.72+.5*base*(shop+.6));
        }
      }`,W=`
      vec2 grid=vec2(8.,14.), wide=fwidth(vMapUv*8.);
      vec2 tile=floor(vMapUv*grid);
      // From afar the panes blend with their frames: look for them less strictly.
      float afar=smoothstep(.01,.06,max(wide.x,wide.y));
      bool glazed=true;
      float drawn=0.; // a window behind a blind or shutters still glows a little
      ivec2 sheetSize=textureSize(map,0);
      if(sheetSize.y*4==sheetSize.x*7){
        // Old town sheet: only its window, shop and gallery tiles can light up.
        float id=tile.y<6.?tile.x+8.*tile.y:tile.y<10.||tile.y>11.?-1.:tile.x+8.*(tile.y-4.);
        glazed=id>-.5 && (id<5. || id==8. || id==11. || id==12. || id==14. || id==15. || id==16. ||
          id==5. || id==6. || id==7. || id==31. || id==34. || id==39. || (id>49. && id<53.) || id==57. || id==61.);
        vec4 pane=id<3.?vec4(40.,34.,176.,188.):id<5.?vec4(70.,30.,116.,196.):
          id==6.?vec4(70.,18.,116.,238.):id<8.?vec4(48.,22.,160.,234.):vec4(0.);
        if(id>-.5 && pane.z>0.){
          vec2 q=(fract(vMapUv*grid)*256.-pane.xy)/pane.zw;
          drawn=mix(.45,.8,afar)*step(0.,min(q.x,q.y))*step(max(q.x,q.y),1.);
        }
      }
      #ifdef OWN_PANES
        drawn=max(drawn,ownPane);
      #endif
      if(lampK>.02 && glazed){
        vec3 g=diffuseColor.rgb;
        float tone=(g.b-g.r)/(g.b+.004);
        float glass=smoothstep(.24-.08*afar,.4-.14*afar,tone)*(1.-smoothstep(.8,.9,tone))*(1.-smoothstep(.12+.06*afar,.22+.08*afar,g.g))*
          smoothstep(-.02,.02,g.g*1.12-g.r)*(1.-abs(normalW.y));
        vec2 slot=floor(vec2(dot(vStreetPos.xz,vec2(-normalW.z,normalW.x))/3.4,vStreetPos.y/3.1));
        vec3 room=fract(vec3(slot.xyx)*vec3(.1031,.1137,.0973));
        room+=dot(room,room.yzx+33.33);
        room=fract((room.xxy+room.yzz)*room.zyx);
        vec3 bulb=room.y<.7?vec3(1.,.62,.27):vec3(1.,.83,.58);
        outgoingLight+=bulb*max(glass,drawn)*step(room.x,litK)*(.5+.4*room.z)*lampK;
      }`,G=new Set,P(y,`objects`),P(k,`architecture`),P(T,`foliage`)})))()}export{R as a,P as i,K as n,F as o,H as r,M as t};