import { hub } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { hypot, max, min, nearest } from '../core/network.js';
import { insideBuilding, localObstacle } from '../core/roam.js';
import { low } from '../core/graphics.js';
import { T, scene } from './world.js';
import { atm, atmGLSL } from './skystate.js';

// Railway track over long distances: a ribbon of ballast whose sleepers and
// stones are drawn by its shader, two rails, the banks down to the ground and
// the decks of the bridges. A few triangles every eight metres, in pieces that
// are culled on their own and left out when they are far.
const BALLAST = 0, RAIL = 1, EARTH = 2, WALL = 3, PAVE = 4, TILE = 320, GAUGE = .834;
const material = new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...atm },
  vertexShader: `
    attribute vec3 way; varying vec3 q,w,fine;
    void main(){
      q=way; w=position;
      vec3 rel=fine=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader: `
    varying vec3 q,w,fine;
    ${atmGLSL}
    float hash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.3);return fract((p.x+p.y)*p.x*41.3);}
    float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){
      vec3 N=normalize(cross(dFdx(fine),dFdy(fine)));
      vec3 view=cameraPosition-w;
      if(dot(N,view)<0.) N=-N;
      float d=length(view),near1=1.-smoothstep(20.,70.,d),near2=1.-smoothstep(60.,260.,d);
      vec3 c;
      if(q.z<.5){
        c=vec3(.5,.465,.41)*(.92+.16*cloud(w.xz*.35));
        c*=1.+near1*.5*(hash(floor(w.xz*13.))-.5);
        c=mix(c,vec3(.4,.32,.25),.5*smoothstep(.55,.1,abs(abs(q.x)-.834))); // rust beside the rails
        float s=abs(fract(q.y/.6)-.5)*.6, aa=max(fwidth(q.y),.004);
        float sleeper=smoothstep(.13+aa,.13-aa,s)*step(abs(q.x),1.3);
        c=mix(c,vec3(.66,.645,.6)*(.9+.2*hash(vec2(floor(q.y/.6),3.))),mix(.38,sleeper,near2)*step(abs(q.x),1.3));
        if(d>150.) c=mix(c,vec3(.55,.55,.54),smoothstep(150.,400.,d)*.4*smoothstep(.3,.1,abs(abs(q.x)-.834)));
      } else if(q.z<1.5) c=abs(q.x)<.5 ? vec3(.4,.27,.2) : vec3(.68,.7,.7);
      else if(q.z<2.5){
        float g=cloud(w.xz*.09)*.6+cloud(w.xz*.7)*.4;
        c=mix(vec3(.52,.47,.34),vec3(.42,.46,.27),smoothstep(.35,.7,g))*(.9+.2*near1*hash(floor(w.xz*6.)));
      } else if(q.z<3.5){
        c=vec3(.66,.65,.61)*(.93+.12*cloud(vec2(q.y*.3,w.y*.4)));
        c*=1.-.22*near2*step(.97,fract(q.y/4.));
        c*=.8+.2*smoothstep(0.,1.4,w.y-q.x);
      } else {
        // Platform: slabs, a tactile band and a white edge.
        vec2 t=fract(vec2(q.x,q.y)/.6);
        c=vec3(.68,.665,.63)*(.96+.08*hash(floor(vec2(q.x,q.y)/.6)))*(1.-.2*near1*step(.95,max(t.x,t.y)));
        c=q.x<.16 ? vec3(.88) : q.x>.55&&q.x<.95 ? vec3(.8,.62,.17) : c;
      }
      vec3 lit=c*skyLightRaw(max(0.,dot(N,sunVec)))*1.1*(.9+.1*N.y);
      vec3 lampLight=vec3(1.,.72,.42)*lampK*.1;
      gl_FragColor=vec4(mix(lit+c*lampLight,hazeTint*vec3(.9,.93,.94),.78*(1.-exp(-d*.00016))),1.);
    }`
});

let pos = [], way = [];
function face(a, b, c, d, kind, u = [0, 0, 0, 0], s = [0, 0, 0, 0]) {
  for (const i of [0, 1, 2, 0, 2, 3]) { const p = [a, b, c, d][i]; pos.push(p[0], p[1], p[2]); way.push(u[i], s[i], kind) }
}
const parts = [];
function piece(far) {
  if (!pos.length) return;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('way', new T.Float32BufferAttribute(way, 3));
  g.computeBoundingSphere();
  const m = new T.Mesh(g, material), { center, radius } = g.boundingSphere;
  m.visible = false; scene.add(m);
  parts.push({ m, x: center.x, z: center.z, r: radius + far });
  pos = []; way = []
}
// Shows what is near enough; called a few times a second.
function reveal(eye) { for (const p of parts) p.m.visible = hypot(eye.x - p.x, eye.z - p.z) < p.r }

function pave(line) {
  const { pts, flush, still } = line, n = pts.length, at = (p, r, y) => [p.x - p.dz * r, y, p.z + p.dx * r], ground = (p, r) => elevation(p.x - p.dz * r, p.z + p.dx * r);
  // Foot of the bank on each side: [reach, height, wall]
  const foot = (p, k) => {
    const h = max(0, p.y - .62 - ground(p, k * 2.9));
    if (h < .05) return [2.76, p.y - .7, false];
    const r = 2.75 + 1.45 * h, x = p.x - p.dz * r * k, z = p.z + p.dx * r * k, n1 = nearest(x, z);
    if (h > .8 && (n1 && n1.dist < n1.s.w / 2 + 1 || insideBuilding(x, z, ground(p, k * r) + 1))) return [2.8, ground(p, k * 2.9) - .4, true];
    return [r, min(p.y - .62, ground(p, k * r)) - .25, false]
  };
  const rails = [], plain = s => s === 'flush' || s === 'crossing';
  for (let i = 0; i + 1 < n; i += 2) {
    const a = pts[i], b = pts[min(n - 1, i + 2)], mid = pts[min(n - 1, i + 1)], S = [a.s, b.s, b.s, a.s];
    const kinds = [a.kind, mid.kind, b.kind], sunk = kinds.includes('tunnel'), deck = kinds.includes('bridge'), bare = kinds.some(plain);
    if (!kinds.every(k => k === 'tunnel')) rails.push([a, b, flush || bare]);
    if (!sunk && !kinds.every(plain) && !flush) {
      const top = p => p.kind === 'crossing' ? p.y - .1 : p.y - .16, side = p => p.kind === 'crossing' ? p.y - .2 : p.y - .62;
      face(at(a, -1.7, top(a)), at(b, -1.7, top(b)), at(b, 1.7, top(b)), at(a, 1.7, top(a)), BALLAST, [-1.7, -1.7, 1.7, 1.7], S);
      for (const k of [-1, 1]) {
        if (deck) {
          // Concrete deck with a parapet and a girder below.
          face(at(a, k * 1.7, a.y - .16), at(b, k * 1.7, b.y - .16), at(b, k * 2.7, b.y - .2), at(a, k * 2.7, a.y - .2), WALL, [0, 0, 0, 0], S);
          const strip = (r, y, R, Y) => face(at(a, k * r, a.y + y), at(b, k * r, b.y + y), at(b, k * R, b.y + Y), at(a, k * R, a.y + Y), WALL, [-9, -9, -9, -9], S);
          strip(2.7, -.2, 2.7, .75); strip(2.7, .75, 2.95, .75); strip(2.95, .75, 2.95, -.6); strip(2.95, -.6, 2.1, -.7); strip(2.1, -.7, 1.8, -1.5); strip(1.8, -1.5, 0, -1.5);
          continue
        }
        face(at(a, k * 1.7, top(a)), at(b, k * 1.7, top(b)), at(b, k * 2.75, side(b)), at(a, k * 2.75, side(a)), BALLAST, [2, 2, 2.8, 2.8], S);
        const [r, y, wall] = foot(a, k), [R, Y, wall2] = foot(b, k);
        if (r > 2.77 || R > 2.77) face(at(a, k * 2.75, side(a)), at(b, k * 2.75, side(b)), at(b, k * R, Y), at(a, k * r, y), wall || wall2 ? WALL : EARTH, wall || wall2 ? [y, Y, Y, y] : [0, 0, 0, 0], S)
      }
      // The bank ends at the bridge in a wall.
      for (const [p, q] of [[a, pts[i - 2]], [b, pts[i + 4]]]) if (!deck && q) {
        const j = pts.indexOf(p), beyond = j === i ? pts.slice(max(0, i - 2), i + 1) : pts.slice(i + 2, i + 5);
        if (!beyond.some(e => e.kind === 'bridge')) continue;
        const [l, yl] = foot(p, -1), [r, yr] = foot(p, 1), base = min(yl, yr) - .3;
        face(at(p, -2.75, p.y - .3), at(p, 2.75, p.y - .3), at(p, r, base), at(p, -l, base), WALL, [base, base, base, base], [0, 5.5, 5.5 + r, -l])
      }
    }
    // Nothing grows on the track: this stops no one, but plants look at it.
    if (i % 4 === 0 && !sunk && !flush && !bare) {
      const e = pts[min(n - 1, i + 4)];
      localObstacle([...at(a, -3.4, 0), ...at(e, -3.4, 0), ...at(e, 3.4, 0), ...at(a, 3.4, 0)].filter((v, j) => j % 3 !== 1), 'wall').disabled = true
    }
    // Nobody walks or drives through a high bank.
    if (i % 4 === 0 && !still && !sunk && !deck && !flush) {
      const e = pts[min(n - 1, i + 4)], h = min(a.y - a.g, e.y - e.g);
      if (h > 1.1 && ![mid, e].some(p => p.kind !== 'loose')) { const w = 2.6 + .5 * h; localObstacle([...at(a, -w, 0), ...at(e, -w, 0), ...at(e, w, 0), ...at(a, w, 0)].filter((v, j) => j % 3 !== 1), 'building', h - .2) }
    }
    if (b.s % TILE < 8 || i + 3 >= n) {
      piece(low ? 1300 : 2600);
      // The rails themselves only near.
      for (const [p, q, set] of rails) for (const g of [-GAUGE, GAUGE]) {
        const s = [p.s, q.s, q.s, p.s], bar = (r, y, R, Y, c) => face(at(p, r, p.y + y), at(q, r, q.y + y), at(q, R, q.y + Y), at(p, R, p.y + Y), RAIL, [c, c, c, c], s);
        bar(g - .036, .006, g + .036, .006, 1);
        if (!set) for (const o of [-.036, .036]) bar(g + o, .006, g + o, -.17, 0);
        else if (!low) bar(g + (g < 0 ? .04 : -.1), .002, g + (g < 0 ? .1 : -.04), .002, 0)
      }
      rails.length = 0;
      piece(low ? 160 : 300)
    }
  }
}
// Platform beside a track between two distances, on the side k, w metres wide.
function platform(line, from, to, k, w, h = .55) {
  const { pts } = line, at = (p, r, y) => [p.x - p.dz * r * k, y, p.z + p.dx * r * k], e = 1.72;
  for (let i = Math.ceil(from / 4); i < Math.floor(to / 4); i += 2) {
    const a = pts[i], b = pts[i + 2], S = [a.s, b.s, b.s, a.s], Y = [a.y + h, b.y + h];
    face(at(a, e, Y[0]), at(b, e, Y[1]), at(b, e + w, Y[1]), at(a, e + w, Y[0]), PAVE, [0, 0, w, w], S);
    for (const r of [e, e + w]) face(at(a, r, Y[0]), at(b, r, Y[1]), at(b, r, b.g - .4), at(a, r, a.g - .4), WALL, [-9, -9, -9, -9], S);
    const o = localObstacle([at(a, e, 0), at(b, e, 0), at(b, e + w, 0), at(a, e + w, 0)].flatMap(p => [p[0], p[2]]), 'building', (Y[0] + Y[1]) / 2 - elevation(at(a, e, 0)[0], at(a, e, 0)[2]));
    o.floor = true
  }
  piece(low ? 500 : 900)
}
hub.trackParts = parts;

export { pave, platform, reveal };
