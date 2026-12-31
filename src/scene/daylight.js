import '../core/shaderkeys.js';
import { hub, register } from '../core/hub.js';
import { cos, hypot, min, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { T, hills, material, renderer, scene, sky } from './world.js';
import { cityOutline, hazeGLSL, horizon, southRange } from './panorama.js';
import { foliage } from './vegetation.js';
import { facadeMaterial } from './facades.js';
import { ocean } from './harbour.js';
import { atm, atmGLSL, sunDir } from './skystate.js';
register({ get sunDir() { return sunDir }, get sunlight() { return sunlight }, get depthOnly() { return depthOnly }, get lightMatrix() { return lightMatrix }, get sunUniforms() { return sunUniforms }, get shadowTarget() { return shadowTarget }, set shadowTarget(v) { shadowTarget = v }, get lastSunX() { return lastSunX }, set lastSunX(v) { lastSunX = v }, get lastSunZ() { return lastSunZ }, set lastSunZ(v) { lastSunZ = v }, get updateLight() { return updateLight }, set updateLight(v) { updateLight = v }, get sheets() { return sheets }, get lightGLSL() { return lightGLSL }, get lightMaterial() { return lightMaterial }, set lightMaterial(v) { lightMaterial = v } });

// An orthographic depth cache follows the car in steps. Only static scenery
// contributes to the map. Movement within a block reuses the same shadows.
const sunlight = new T.OrthographicCamera(-84, 84, 84, -84, 1, 390);
const depthOnly = new T.MeshDepthMaterial({
  side: T.DoubleSide
});
depthOnly.colorWrite = false;
// Skip the thin railing cutouts in the cached depth pass. Their spacing is
// close to the texel size, which would otherwise cause flickering stripes.
depthOnly.onBeforeCompile = shader => {
  shader.uniforms.leafMask = { value: foliage.map };
  shader.fragmentShader = 'uniform sampler2D leafMask; varying vec2 maskUV;\n' + shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>', `
    #include <clipping_planes_fragment>
    if(maskUV.x<0. && texture2D(leafMask,vec2(-maskUV.x,maskUV.y)).a<.34) discard;
  `);
  shader.vertexShader = 'varying vec2 maskUV;\n' + shader.vertexShader.replace('#include <project_vertex>', `
    maskUV=uv;
    #include <project_vertex>
    if (floor(uv.x/128.)==64.) gl_Position=vec4(2.,2.,2.,1.);
  `)
};
depthOnly.defaultAttributeValues = { uv: [0,0] };
const lightMatrix = new T.Matrix4();
const sunUniforms = {
  sunDepth: {
    value: null
  },
  sunMatrix: {
    value: lightMatrix
  },
  shadowStep: {
    value: 1 / 1536
  },
  sunVector: {
    value: sunDir
  },
  ...atm,
  // Width and length of the player's vehicle against a saloon's.
  carBulk: { value: new T.Vector2(1, 1) },
  carOrigin: {
    value: new T.Vector3()
  },
  pedestrian: {value:new T.Vector3()},
  tailGlow: {value:0},
  headK: {value:0},
  carHeading: {
    value: new T.Vector2()
  },
  eco: {
    value: false
  }
};
let shadowTarget, lastSunX = Infinity,
  lastSunZ = Infinity;

function updateLight(x, z, h) {
  hub.asides = 0; // the first of the extra views of a frame
  // Tail and brake lamps on the asphalt behind the car after dark.
  sunUniforms.tailGlow.value=hub.walker ? 0 : atm.lampK.value*(hub.braking ? 1 : .3);
  sunUniforms.pedestrian.value.set(x,z,hub.walker && hub.driver?.visible ? 1 : 0);
  sunUniforms.carOrigin.value.copy(hub.car.position);
  // Aircraft have a shadow of their own (play/craft.js).
  if (hub.craft && !hub.craft.kind.boat) sunUniforms.carOrigin.value.x += 50000;
  const slim = !hub.vehicleType && hub.car.userData.slim;
  slim ? sunUniforms.carBulk.value.set(slim.wide / 1.86, slim.length / 4) : sunUniforms.carBulk.value.set(1, 1);
  sunUniforms.carHeading.value.set(sin(hub.angle), cos(hub.angle));
  sunUniforms.eco.value = low;
  // The player's own headlights come on with the street lamps.
  sunUniforms.headK.value = hub.walker ? 0 : atm.lampK.value;
  if (lite) {
    if (shadowTarget) shadowTarget.dispose();
    shadowTarget = null;
    sunUniforms.sunDepth.value = null;
    sunUniforms.shadowStep.value = 0;
    return
  }
  const res = low ? 768 : 2048;
  if (!shadowTarget || shadowTarget.width !== res) {
    if (shadowTarget) shadowTarget.dispose();
    shadowTarget = new T.WebGLRenderTarget(res, res, {
      format: T.RedFormat, // nothing reads the colour: the smallest the card can draw to
      depthTexture: new T.DepthTexture(res, res, T.UnsignedIntType),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter
    });
    sunUniforms.sunDepth.value = shadowTarget.depthTexture;
    sunUniforms.shadowStep.value = 1 / res;
    lastSunX = Infinity
  }
  if (hypot(x - lastSunX, z - lastSunZ) < 26) return;
  lastSunX = x;
  lastSunZ = z;
  sunlight.position.set(x, h, z).addScaledVector(sunDir, 184);
  sunlight.lookAt(x, h, z);
  sunlight.updateMatrixWorld();
  lightMatrix.multiplyMatrices(sunlight.projectionMatrix, sunlight.matrixWorldInverse);
  const omit = [hub.car, hub.driver, sky, horizon, southRange, ocean, cityOutline, hills].filter(item=>item?.visible);
  for (const item of omit) item.visible = false;
  scene.overrideMaterial = depthOnly;
  renderer.setRenderTarget(shadowTarget);
  hub.drawAside(sunlight);
  renderer.setRenderTarget(null);
  scene.overrideMaterial = null;
  for (const item of omit) item.visible = true
}
const lightGLSL = atmGLSL + `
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
`;

// Lit windows of the shared facade sheet. The rectangles are the panes that
// facades.js paints on each 256 px panel; cell, bay, p and base are its own
// variables, so blinds and curtains dim the light they cover.
const facadeLights = `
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
      }`;
// Atlases drawn by the districts share one habit: window glass is a dark,
// slightly blue gradient. Rooms are told apart by their place on the wall.
const sheetLights = `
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
      }`;

// Everything painted on a sheet of its own, for the uploads in world.js.
const sheets = new Set();
function lightMaterial(mat, kind, as = mat) {
  if (mat.map && kind !== 'ground') sheets.add(mat.map);
  const modify = mat.onBeforeCompile;
  const id = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => id + '-sun-' + kind + (as === mat ? '' : '-shell');
  mat.onBeforeCompile = function(shader, renderer) {
    modify.call(this, shader, renderer);
    Object.assign(shader.uniforms, sunUniforms);
    // Shells are drawn by stretches, but have no matrices of their own.
    shader.vertexShader = (as === mat ? '' : '#undef USE_BATCHING\n') + 'varying vec3 vStreetPos,vFine;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vStreetPos=(modelMatrix*vec4(position,1.)).xyz;\n vFine=vStreetPos-cameraPosition;');
    shader.fragmentShader = lightGLSL + hazeGLSL + shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        vec3 bare=gl_FragColor.rgb;
      #endif
      #include <fog_fragment>
      #ifdef USE_FOG
        // Past the streets, the haze of the panorama (panorama.js).
        if(vFogDepth>240.)gl_FragColor.rgb=mix(bare,mix(fogColor,hazeTint*vec3(.9,.93,.94),
          smoothstep(240.,420.,vFogDepth)),farHaze(length(vFine),fogDensity));
      #endif
    `).replace('#include <opaque_fragment>', `
      vec3 normalW=normalize(cross(dFdx(vFine),dFdy(vFine)));
      float shade=shelter(vStreetPos,normalW);
      vec3 fineN=${kind==='ground'?'relief(normalW,vFine,diffuseColor.rgb,.028)':kind==='architecture'?'relief(normalW,vFine,diffuseColor.rgb,.05)':'normalW'};
      float sunlight=sunFacing(fineN);
      vec3 ambient=skyFill(fineN);
      vec3 direct=sunTint*sunlight;
      ${kind==='foliage'?`
        // Leaves transmit some light from behind and scatter it through the crown.
        float backlit=max(0.,dot(-normalW,sunVector));
        direct+=sunTint*vec3(.33,.39,.23)*backlit;
        ambient+=skyAmbient*vec3(.19,.19,.07);
      `:''}
      outgoingLight*=ambient+direct*(1.-shade);
      outgoingLight+=diffuseColor.rgb*(lampLight(vStreetPos)*3.+headLight(vStreetPos)*1.5);
      ${kind==='architecture' && as!==facadeMaterial?`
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
      `:''}
      ${kind==='architecture'?(as===facadeMaterial?facadeLights:sheetLights):''}
      ${kind==='ground'?`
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
        // Out of reach of the car, its shadow and its lamps, nothing changes.
        float nearCar=(4.5+1.3*length(castDir))*max(carBulk.x,carBulk.y);
        if(dot(delta.xz,delta.xz)<nearCar*nearCar){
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
      `:''}
      #include <opaque_fragment>
    `)
  };
  return mat
}
// The shells take copies, or three.js would look for the program again each
// time that it goes from one way of drawing to the other.
hub.shellMaterials = new Map([[material, 'objects'], [facadeMaterial, 'architecture']].map(([m, kind]) => {
  const copy = m.clone();
  copy.onBeforeCompile = m.onBeforeCompile;
  copy.customProgramCacheKey = m.customProgramCacheKey;
  return [m, lightMaterial(copy, kind, m)]
}));
lightMaterial(material, 'objects');
lightMaterial(facadeMaterial, 'architecture');
lightMaterial(foliage, 'foliage');

export { sunDir, sunlight, depthOnly, lightMatrix, sunUniforms, shadowTarget, lastSunX, lastSunZ, updateLight, lightGLSL, lightMaterial, sheets };
