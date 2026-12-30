import { elevations, gridDepth, gridWidth, south, southZ } from '../core/terrain.js';
import { gl } from '../core/graphics.js';

// The sums of landcover.js on the graphics card: some fourteen million nodes,
// each looking at up to thirty neighbours in every direction, take it a few
// milliseconds. It keeps the same radii and limits as classify(), which stays
// for the cards that cannot draw into decimals; change both together.
//
// The map goes in strips, so that it never asks for hundreds of megabytes.
const STRIP = 512, EDGE = 16; // rows of a strip, and what the blurs need around it

const head = `#version 300 es
  precision highp float; precision highp int; precision highp isampler2D;
  uniform ivec2 size;   // of the whole mask
  uniform int top;      // its row at the first one of the strip
`;
const screen = `#version 300 es
  void main(){ gl_Position=vec4(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.,0.,1.); }`;
// One direction of the first pass over all the sheets. The first time it reads
// the drawings themselves.
const firstPass = across => head + `
  uniform sampler2D ${across ? 'uses,photo' : 'sheets,tones'};
  uniform ivec4 r;      // near, town, streets, sheds
  layout(location=0) out vec4 a; layout(location=1) out vec2 b;
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(0,top);
    a=vec4(0.); b=vec2(0.);
    for(int i=-r.y;i<=r.y;i++){
      ${across ? `ivec2 q=ivec2(clamp(p.x+i,0,size.x-1),p.y);
      vec3 u=texelFetch(uses,q,0).rgb;
      vec4 s=vec4(u.r,u.r,u.g,u.b);` : `ivec2 q=ivec2(p.x,clamp(p.y+i,0,size.y-1)-top);
      vec4 s=texelFetch(sheets,q,0);`}
      a+=s*vec4(lessThanEqual(ivec4(abs(i)),r));
      if(abs(i)<2) b+=${across ? 'vec2(dot(texelFetch(photo,q,0).rgb,vec3(.3,.59,.11)),dot(texelFetch(photo,q,0).rgb,vec3(1.,0.,-1.)))*255.' : 'texelFetch(tones,q,0).rg'};
    }
    a/=vec4(2*r+1); b/=3.;
  }`;
// The second pass, of the houses close by and of the sheds alone.
const secondPass = across => head + `
  uniform sampler2D sheets; uniform ivec4 r;
  out vec4 a;
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec2 sum=vec2(0.);
    for(int i=-r.w;i<=r.w;i++){
      ivec2 q=${across ? 'ivec2(clamp(p.x+i,0,size.x-1),p.y)' : 'ivec2(p.x,clamp(p.y+i,max(0,-top),min(textureSize(sheets,0).y,size.y-top)-1))'};
      sum+=texelFetch(sheets,q,0).xw*vec2(abs(i)<=r.x,1.);
    }
    sum/=vec2(2*r.xw+1);
    a=vec4(sum.x,texelFetch(sheets,p,0).yz,sum.y);
  }`;
const verdict = head + `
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
    float X=float(at.x)*6.-10560., Z=float(at.y)*6.+(below ? ${southZ}. : -9240.), h=node(at);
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
  }`;

// uses, photo: canvases of W x H. Returns the bytes of the mask, or null.
function classifyOnCard(uses, photo, W, H, stride, radii) {
  if (!gl || !elevations || !south || !gl.getExtension('EXT_color_buffer_float') || gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(W, H)) return null;
  const made = [], textures = [];
  const texture = (format, w, h, fill) => {
    const t = gl.createTexture();
    textures.push(t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fill ? fill() : gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    return t
  };
  const heights = (data, rows) => texture(0, 0, 0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16I, gridWidth, rows, 0, gl.RED_INTEGER, gl.SHORT, data));
  const drawing = canvas => texture(0, 0, 0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas));
  const target = (...list) => {
    const f = gl.createFramebuffer();
    made.push(() => gl.deleteFramebuffer(f));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    list.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(list.map((t, i) => gl.COLOR_ATTACHMENT0 + i));
    return f
  };
  const program = source => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, screen], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s)
    }
    gl.linkProgram(p);
    made.push(() => gl.deleteProgram(p));
    return p
  };
  let mask = null;
  const vertices = gl.createVertexArray();
  gl.bindVertexArray(vertices);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 2);
  try {
    const north = heights(elevations, gridDepth), southern = heights(south, south.length / gridWidth);
    const drawn = drawing(uses), seen = drawing(photo), rows = STRIP + 2 * EDGE;
    const A = texture(gl.RGBA16F, W, rows), B = texture(gl.RG16F, W, rows), C = texture(gl.RGBA16F, W, rows), D = texture(gl.RG16F, W, rows), out = texture(gl.RGBA8, W, rows);
    const steps = [
      [program(firstPass(true)), target(A, B), { uses: drawn, photo: seen }],
      [program(firstPass(false)), target(C, D), { sheets: A, tones: B }],
      [program(secondPass(true)), target(A), { sheets: C }],
      [program(secondPass(false)), target(C), { sheets: A }],
      [program(verdict), target(out), { sheets: C, tones: D, uses: drawn, north, south: southern }]
    ];
    for (const [p, f] of steps) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) || gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('landcard: ' + gl.getProgramInfoLog(p))
    }
    gl.viewport(0, 0, W, rows);
    const bytes = new Uint8Array(W * H * 4), southRow = gridDepth / stride;
    for (let from = 0; from < H; from += STRIP) {
      const top = from - EDGE, count = Math.min(STRIP, H - from);
      for (const [p, f, inputs] of steps) {
        gl.useProgram(p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        const at = name => gl.getUniformLocation(p, name);
        Object.entries(inputs).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at(name), i) });
        gl.uniform2i(at('size'), W, H);
        gl.uniform1i(at('top'), top);
        gl.uniform4i(at('r'), ...radii);
        gl.uniform1i(at('southRow'), Math.ceil(southRow));
        gl.uniform1i(at('stride'), stride);
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.readPixels(0, EDGE, W, count, gl.RGBA, gl.UNSIGNED_BYTE, bytes, from * W * 4)
    }
    if (!gl.getError()) mask = bytes
  } catch (error) { console.warn(error.message) }
  // three.js expects the context as it was.
  for (let i = 0; i < 5; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null) }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindVertexArray(null);
  gl.useProgram(null);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.deleteVertexArray(vertices);
  for (const t of textures) gl.deleteTexture(t);
  for (const free of made) free();
  return mask
}
export { classifyOnCard };
