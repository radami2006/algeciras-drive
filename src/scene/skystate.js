import * as THREE from 'three';

// Shared light state for the day/night cycle. It depends on nothing but three,
// so raw shaders (sea, horizon, quays, sky) can import it without cycles.
// Every `value` object is mutated in place by atmosphere.js, never replaced.
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Direction towards the light that shades and shadows the street (sun by day,
// moon by night, its elevation never below ~11 degrees so shadows stay sane).
export const sunDir = V(.734, .884, .978).normalize();

export const LAMPS = 14;
export const atm = {
  skyAmbient: { value: V(.325, .399, .51) },   // linear light from the dome
  sunTint: { value: V(1.237, 1.116, .904) },   // linear direct light (sun or moon)
  hazeTint: { value: V(.72, .8, .86) },        // display-space horizon colour
  nightK: { value: 0 },                        // 0 day .. 1 night
  lampK: { value: 0 },                         // street lamps: on at dusk, before full night
  wetK: { value: 0 },                          // 0 dry .. 1 soaked streets
  skyZenith: { value: V(.2, .45, .8) },        // display-space zenith colour
  skyGlow: { value: V(1, .85, .6) },           // display-space sun glow colour
  sunTrue: { value: V(0, 1, 0) },              // real sun direction (may be below the horizon)
  moonTrue: { value: V(0, -1, 0) },
  sunVec: { value: sunDir },                   // shared with sunUniforms.sunVector
  litK: { value: 0 },                          // share of homes with the light on
  shopK: { value: 0 },                         // share of lit shop windows
  // The flash of a shot or a fire near the camera: where, and how strong.
  blaze: { value: new THREE.Vector4(0, -1e5, 0, 0) },
  // Street lamps near the player: lamp head x, y, z and reach in metres.
  // A circle that holds all their light: middle x, z and radius.
  lampSpan: { value: V(0, 0, 0) },
  lamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -1e5, 0, 1)) }
};

// Extra uniforms used by the sky dome only.
export const skyU = {
  cover: { value: .4 }, gloom: { value: 0 }, capK: { value: 0 }, time: { value: 0 },
  wind: { value: .004 }, rock: { value: V(1, 0, .06) }, flash: { value: 0 }
};

// Declarations plus helpers every light-aware shader can use.
export const atmGLSL = `
  uniform vec3 skyAmbient,sunTint,hazeTint,skyZenith,skyGlow,sunTrue,moonTrue,sunVec;
  uniform float nightK,lampK,wetK,litK,shopK;
  uniform vec4 lamps[${LAMPS}],blaze;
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
    for(int i=0;i<${LAMPS};i++){
      vec3 d=p-lamps[i].xyz;
      float k=max(0.,1.-length(d)/lamps[i].w);
      s+=k*k*(1.-.85*smoothstep(-.6,1.6,d.y));
    }
    return vec3(1.,.6,.25)*min(s,1.1)*lampK+shot;
  }
`;
