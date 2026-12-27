import { hub, register } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { PI, abs, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { T, scene } from '../scene/world.js';
import { gunMesh, setGun } from '../scene/gunmodels.js';
import { ANKLE, BONE, HIP, HIPX, SHOULDER, SHX, createHero, cycleLength, dutyOf, legIK, reachArm } from '../scene/people.js';
import { hold as onWheel } from '../scene/crew.js';
register({ get driver() { return driver }, set driver(v) { driver = v }, get makeDriver() { return makeDriver }, set makeDriver(v) { makeDriver = v }, get poseDriver() { return poseDriver }, set poseDriver(v) { poseDriver = v }, get aimFromSeat() { return aimFromSeat } });

// The player on foot: Nerea Luque or Saúl Barea (hub.hero). Local -Z is forward. The figure is one
// skinned mesh (scene/people.js) built when the outside walking camera is
// first used; what she carries hangs from the right forearm bone.
let driver;
function makeDriver() {
  const root=new T.Group(), {mesh:figure,bones,triangles}=createHero(hub.hero);
  // What she carries: one mesh in the figure's own space, placed by carry().
  const held=gunMesh(1), muzzle=new T.Object3D();
  held.add(muzzle);
  root.add(held);
  root.add(figure);
  root.userData={figure,held,muzzle,triangles,bones,torso:bones[BONE.chest],head:bones[BONE.head],up:0,
    // Animation state: gait phase (0..1), smoothed speed, the pose on screen
    // and the one being left behind.
    anim:{phase:0,speed:0,now:0,x:null,z:0,act:'',kind:'',from:null,shown:null,blend:1,span:.16,idle:0,braid:[0,0,0,0],spin:0,lastH:0,lastY:0,vy:0,stamp:0,side:0,along:1}};
  scene.add(root);
  return root
}

// ---- poses ----
// A pose is one array of angles and offsets. Positive x angles swing limbs
// forward, spine and head x lean back; side z angles lift outwards.
const PX=0,PY=1,PZ=2, RX=3,RY=4,RZ=5, SX=6,SY=7,SZ=8, NX=9,NY=10,NZ=11,
  // Per side (right first): thigh x, thigh z, knee, ankle, arm x, arm z, elbow, arm twist.
  LEG=[12,20], TX=0,TZ=1,KN=2,FT=3,AX=4,AZ=5,EL=6,AY=7, SIZE=28;
const target=new Float32Array(SIZE), ik={hip:0,knee:0};
const ease=t=>t*t*(3-2*t), clamp=(v,a=0,b=1)=>max(a,min(b,v)), mix=(a,b,t)=>a+(b-a)*t, step=(a,b,t)=>ease(clamp((t-a)/(b-a)));
const wrap=a=>atan2(sin(a),cos(a));
function arm(o,i,x,z,e,y=0) { const k=LEG[i]; o[k+AX]=x; o[k+AZ]=z; o[k+EL]=e; o[k+AY]=y }
function thigh(o,i,x,knee,foot=null,z=.04) { const k=LEG[i]; o[k+TX]=x; o[k+TZ]=z; o[k+KN]=knee; o[k+FT]=foot ?? -(x+knee) }
// Put a foot at (forward, up, out) metres from its place under the hip, its
// sole pitched by sole, allowing for the pelvis offset, roll and lean.
function plant(o,i,forward,up,sole,out=0) {
  const side=i ? -1 : 1, k=LEG[i];
  // Where turning and tilting the pelvis has carried this hip joint.
  const hy=HIP+o[PY]+side*HIPX*sin(o[RZ]), hz=o[PZ]-side*HIPX*sin(o[RY]);
  legIK(forward+hz,hy-ANKLE-up,ik);
  o[k+TX]=ik.hip-o[RX]; o[k+KN]=ik.knee; o[k+FT]=sole-ik.hip-ik.knee;
  o[k+TZ]=(out*side-o[PX])*side/.78-side*o[RZ]
}
// The path of one foot over a cycle. On the ground it travels back exactly
// as fast as the body goes forward, so it stays where it was put down.
const F={x:0,y:0,s:0};
function footPath(u,v,C,D) {
  const span=C*D, run=step(3,5,v);
  if (u<D) {
    const s=u/D, heel=step(.55,1,s);
    F.x=mix(span*.46,-span*.54,s)+heel*.045; F.y=heel*heel*mix(.10,.13,run); F.s=mix(.26,-.05,run)*(1-step(0,.16,s))-heel*mix(.62,.8,run)
  } else {
    const t=(u-D)/(1-D), k=ease(t), lift=min(1,t*mix(1,1.12,run));
    F.x=mix(-span*.54+.045,span*.46,k);
    F.y=mix(.10,.13,run)*(1-t)**2+sin(PI*lift**.8)*mix(.075,.30+.05*step(6,8,v),run);
    F.s=mix(mix(-.62,-.8,run),mix(.26,-.05,run),step(.12,.85,t))
  }
  return F
}

function gait(o,a,v,crouch) {
  const C=cycleLength(v)*(crouch ? .8 : 1), D=dutyOf(v), run=step(3,5,v), fast=step(6.4,8.2,v), w=2*PI;
  const c=cos(w*a.phase), stand=cos(w*(a.phase-D/2));
  // Weight goes over the standing foot: hips shift, tilt and turn.
  o[PX]=stand*mix(.026,.012,run);
  o[PY]=mix(-.034-.016*cos(2*w*a.phase),-.062-.036*cos(2*w*(a.phase-D/2)),run);
  o[RX]=mix(-.02,-.10-.05*fast,run); o[RY]=c*mix(.13,.20,run); o[RZ]=stand*mix(.055,.045,run);
  o[SX]=mix(-.025,-.12-.13*fast,run)-.02*cos(2*w*a.phase); o[SY]=-c*mix(.24,.44,run); o[SZ]=-stand*mix(.065,.04,run);
  o[NX]=-(o[RX]+o[SX])*.8; o[NY]=-(o[RY]+o[SY])*.9; o[NZ]=-(o[RZ]+o[SZ])*.6;
  if (crouch) { o[PY]=-.27+.012*cos(2*w*a.phase); o[SX]-=.42; o[NX]+=.38 }
  for (let i=0;i<2;i++) {
    const u=(a.phase+(i ? .5 : 0))%1, f=footPath(u,v,C,D), sw=-cos(w*(u+.02));
    plant(o,i,f.x*a.along,f.y,f.s*(a.along<0 ? -.4 : 1),(i ? -1 : 1)*mix(.012,-.03,run)+f.x*a.side);
    // Arms answer the opposite leg; the elbow closes on the way forward.
    arm(o,i,mix(.03+sw*.42,-.05+sw*(.82+.2*fast),run),mix(.10,.16,run),mix(.22+.16*max(0,sw),1.42+.22*sw+.1*fast,run),-run*.22*max(0,sw));
    if (crouch) arm(o,i,.42+sw*.25,.14,.85)
  }
}
function idle(o,a,t) {
  // Breathing, weight moving from one leg to the other, a look around.
  const b=sin(t*1.7), s=clamp(sin(t*.37)*2.2,-1,1);
  o[PX]=s*.026; o[PY]=-.005-.003*abs(s); o[RZ]=s*.045; o[RY]=s*.05; o[SX]=-.015+b*.010; o[SZ]=-s*.055; o[SY]=-s*.04;
  const look=sin(t*.23)*sin(t*.61);
  o[NX]=.01+b*.008; o[NY]=look*.42*step(3,6,a.idle); o[NZ]=s*.02;
  plant(o,0,.03+.02*s,0,0,.045); plant(o,1,-.03-.02*s,0,0,-.045);
  arm(o,0,.02+b*.012,.115-s*.02,.20); arm(o,1,.04+b*.012,.115+s*.02,.24)
}
const cycle=(a,b,t)=>mix(a,b,.5-.5*cos(t*2*PI));

// Fill o with the pose for an action. T is its progress, v the speed.
function poseFor(o,act,k,v,a,p,t) {
  o.fill(0);
  switch (act) {
  case 'walk': case 'run': case 'sprint': gait(o,a,max(v,.35),false); break;
  case 'crouch':
    if (v>.25) { gait(o,a,max(v,.5),true); break }
    o[PY]=-.38+.006*sin(t*1.9); o[SX]=-.46; o[NX]=.40; o[RY]=-.18; o[SY]=.12;
    plant(o,0,-.20,.085,-.55,.07); plant(o,1,.20,0,0,-.08);
    arm(o,0,.72,.10,.75); arm(o,1,.95,.05,.95); break;
  case 'jump': {
    // Drive off one leg, the other knee up, arms thrown up.
    const up=clamp((a.vy+1)/5);
    o[RX]=-.10; o[SX]=mix(-.16,.05,up); o[NX]=.12; o[SY]=.10;
    thigh(o,0,mix(.55,.95,up),mix(-.95,-1.35,up),-.25); thigh(o,1,mix(.25,-.22,up),mix(-.7,-.28,up),-.6);
    arm(o,0,mix(.6,-.5,up),.35,.7); arm(o,1,mix(1.1,2.1,up),.25,.55); break
  }
  case 'fall': {
    const w=sin(t*9), far=step(3,9,-a.vy);
    o[RX]=-.06; o[SX]=-.14-.12*far; o[NX]=-.10;
    thigh(o,0,.62+.12*w*far,-.85,-.15,.10); thigh(o,1,.12-.12*w*far,-.62,-.2,.12);
    arm(o,0,.35+.45*w*far,1.15+.35*far,.45); arm(o,1,.35-.45*w*far,1.10+.35*far,.50); break
  }
  case 'land': {
    const d=k<.3 ? step(0,.3,k) : 1-step(.3,1,k);
    o[PY]=-.02-.36*d; o[PZ]=.05*d; o[SX]=-.62*d; o[NX]=.34*d;
    plant(o,0,.06,0,0,.07); plant(o,1,-.12*d,.05*d,-.35*d,-.06);
    arm(o,0,.35+.35*d,.30*d+.1,.35); arm(o,1,.15+.75*d,.12,.30); break
  }
  case 'roll': {
    // Forward over one shoulder, tucked round the hips.
    const tuck=step(0,.18,k)*(1-step(.80,1,k));
    o[RX]=-2*PI*step(.04,.92,k); o[PY]=-.50*tuck-.10*sin(PI*k); o[RZ]=.22*sin(PI*k);
    o[SX]=-1.05*tuck-.1; o[NX]=-.65*tuck;
    thigh(o,0,.2+1.85*tuck,-.25-1.85*tuck,-.2); thigh(o,1,.1+1.70*tuck,-.2-1.65*tuck,-.2);
    arm(o,0,.5+.55*tuck,.15,.4+1.2*tuck); arm(o,1,.5+.75*tuck,.10,.4+1.0*tuck); break
  }
  case 'vault': {
    // One hand on the top, both legs swung past on the other side.
    const m=sin(PI*clamp(k));
    o[PY]=.02+.10*m; o[RZ]=-.72*m; o[RX]=-.22*m; o[SZ]=.50*m; o[SX]=-.30*m-.05; o[NZ]=.18*m; o[NX]=.15*m;
    thigh(o,0,.35+1.15*m,-.35-.75*m,-.3,.18*m); thigh(o,1,.15+1.25*m,-.35-1.0*m,-.3,-.05*m);
    arm(o,1,.55*m+.1,.42*m+.05,.10); arm(o,0,.5+.4*m,.75*m+.1,.7); break
  }
  case 'climb': {
    // Reach, pull, press down with the hands and bring a knee over.
    const pull=step(.05,.5,k), press=step(.4,.75,k), stand=step(.72,1,k), alt=sin(k*PI*3);
    o[RX]=-.10-.25*press*(1-stand); o[SX]=.10-.65*press*(1-stand); o[NX]=mix(.42,.30,press)*(1-stand);
    o[PY]=-.20*press*(1-stand);
    const kn=step(.3,.62,k)*(1-stand);
    thigh(o,0,.25+1.55*kn+.25*alt*(1-press),-.45-1.55*kn,-.3,.12*kn); thigh(o,1,.10-.25*alt*(1-press)+.35*press*(1-stand),-.35-.45*press*(1-stand),-.5);
    const hands=mix(mix(2.92,1.65,pull),.35,press), bend=mix(mix(.12,1.35,pull),.15,press);
    arm(o,0,mix(hands,.05,stand),.10,mix(bend,.2,stand)); arm(o,1,mix(hands+.12,.05,stand),.10,mix(bend,.2,stand)); break
  }
  case 'hang': {
    const s=sin(t*1.5)*.05, shuffle=v>.05 ? sin(a.phase*2*PI) : 0;
    o[RX]=.04+s*.4; o[SX]=.03; o[NX]=.36; o[PX]=shuffle*.05; o[RZ]=shuffle*.08+s*.4;
    thigh(o,0,.10+s,-.30-s,-.75); thigh(o,1,-.02-s,-.45,-.75);
    arm(o,0,3.06,.02+.12*max(0,shuffle),.08); arm(o,1,3.06,.02+.12*max(0,-shuffle),.08); break
  }
  case 'swim': {
    const on=step(.25,.9,v), w=a.phase*2*PI, b=t*2.4;
    // Upright and treading water at rest, a front crawl on the move.
    for (let i=0;i<2;i++) {
      const s=i ? PI : 0, tr=sin(b+s), sweep=(a.phase+(i ? .5 : 0))%1;
      // The arm enters ahead, pulls under the body, comes back over the water.
      const reach=sweep<.55 ? mix(3.0,.15,ease(sweep/.55)) : mix(.15,-3.28,ease((sweep-.55)/.45));
      const over=sweep>.55 ? sin(PI*(sweep-.55)/.45) : 0;
      thigh(o,i,mix(.55+.35*tr,.02+.24*sin(w*3+s),on),mix(-.85+.45*cos(b+s),-.16-.14*sin(w*3+s+.8),on),mix(-.5,-1.15,on),mix(.16,.05,on));
      arm(o,i,mix(.72+.18*cos(b*1.1+s),reach,on),mix(.85+.25*sin(b*1.1+s),.12+.35*over,on),mix(.45,.15+1.05*over+.35*sin(PI*min(1,sweep/.55)),on))
    }
    o[RX]=mix(-.12,-1.42,on); o[SX]=mix(-.08,.02,on); o[SY]=on*.34*cos(w); o[RY]=on*.10*cos(w);
    o[NX]=mix(.10,.62,on); o[NY]=on*.5*max(0,sin(w)); o[PY]=mix(.02*sin(b),.36,on); break
  }
  case 'dive': {
    // Under water: breaststroke, glide between strokes, nose along the path.
    const u=(t*.62*mix(.7,1.25,clamp(v/2.5)))%1, out=step(.0,.30,u)*(1-step(.55,.80,u)), kick=step(.45,.70,u)*(1-step(.72,.92,u));
    const steep=clamp(atan2(a.vy,max(v,.4))*.8,-1.1,1.1);
    o[RX]=-1.42+steep; o[SX]=.10*out; o[NX]=.42; o[PY]=.10;
    for (let i=0;i<2;i++) {
      thigh(o,i,.06+.95*kick,-.10-1.5*kick,-1.2+.6*kick,.05+.45*kick);
      arm(o,i,mix(3.02,1.75,out),.06+1.0*out,.10+.75*out)
    }
    break
  }
  case 'enter': case 'exit': {
    // Pull the door, fold at the hips and sit; getting out is the reverse.
    const q=act==='exit' ? 1-k : k, open=step(0,.3,q)*(1-step(.35,.55,q)), sit=step(.35,.95,q);
    o[PY]=-.02-.38*sit; o[PZ]=.16*sit; o[RX]=.10*sit; o[SX]=-.10*open-.42*sin(PI*sit)-.05; o[SY]=-.30*open; o[NX]=.18*sin(PI*sit);
    if (sit<.02) { plant(o,0,.10,0,0,.05); plant(o,1,-.10,0,0,-.05) }
    else { thigh(o,0,1.50*sit,-1.35*sit,-.12,.10); thigh(o,1,mix(.05,1.42,step(.25,1,sit)),mix(-.15,-1.30,step(.25,1,sit)),-.10,.06) }
    arm(o,0,mix(.1,1.15,open)+.75*sit,.10,mix(.2,.55,open)+.35*sit); arm(o,1,.1+.95*sit,.16+.3*sin(PI*sit),.25+.4*sit); break
  }
  default: idle(o,a,t)
  }
}
// Actions that need both hands: whatever she carries is out of sight.
const HANDS={climb:1,hang:1,swim:1,dive:1,vault:1,roll:1,enter:1,exit:1};
const GAITS={walk:1,run:1,sprint:1};

// Fists and things to throw move the arms of the pose; everything else is
// carried by carry() once the pose is on the skeleton.
function hold(o,p,kind) {
  const lean=o[RX]+o[SX], up=p.aim>0, pitch=p.pitch||0;
  if (kind==='fist' || kind==='knife') {
    if (hub.punchT>0) {
      // Left and right in turn, straight from behind the shoulder.
      const k=sin(PI*clamp(hub.punchT/.25)), i=hub.punchHand ? 1 : 0, s=i ? -1 : 1;
      o[SY]+=.45*k*s; o[NY]-=.40*k*s;
      arm(o,i,mix(1.0,1.5,k)+pitch*.3-lean,.05,mix(1.7,0,k)); arm(o,1-i,.8-lean,-.3,1.9)
    }
  } else if (kind==='throw') {
    // Hand raised beside the head; swings forward when thrown.
    if (up || hub.throwT>0 || p.aiming) { const k=hub.throwT>0 ? 1-hub.throwT/.3 : 0; arm(o,0,2.5-k*1.5+pitch*.2-lean,.2,1.5-k*1.3) }
  }
  if (up) { o[SY]*=.35; o[SZ]*=.4; o[NX]=pitch*.62-lean*.8 }
}

// ---- carrying a weapon ----
// The gun is placed first, where the eye and the shoulder want it, and both
// arms are then solved to reach it, so it points exactly where the camera
// does, straight up included.
const mA=new T.Matrix4(), mB=new T.Matrix4(), chestM=new T.Matrix4(), chestI=new T.Matrix4(), qA=new T.Quaternion(), qB=new T.Quaternion(), qC=new T.Quaternion(),
  v1=new T.Vector3(), v2=new T.Vector3(), v3=new T.Vector3(), v4=new T.Vector3(), ONE=new T.Vector3(1,1,1), eul=new T.Euler(0,0,0,'YXZ'), UPPER=.265, FORE=.275;
// From the shoulders to the grip when aiming, and from the hips at rest:
// [x, y, z] and the angles the barrel then has [down, across].
const CARRY={pistol:{aim:[.035,.055,-.47]}, smg:{aim:[.105,.045,-.33], rest:[.17,.02,-.21], tip:[-.55,.30]}, long:{aim:[.125,.045,-.245], rest:[.15,.05,-.19], tip:[-.50,.62]}, rpg:{aim:[.15,.075,-.13], rest:[.17,.42,-.12], tip:[.22,.06]}};
// Turn one arm so that its palm is at `to` (figure space), elbow towards `pole`.
function reach(B,i,to,pole,w) {
  if (w<=0) return;
  const u=B[i ? BONE.upperL : BONE.upperR], S=u.position, T1=v1.copy(to).applyMatrix4(chestI).sub(S);
  const d=clamp(T1.length(),.12,UPPER+FORE-.004), dir=T1.normalize(), k=clamp((UPPER*UPPER+d*d-FORE*FORE)/(2*UPPER*d),-1,1);
  const q=v2.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize(), U=v3.copy(dir).multiplyScalar(k).addScaledVector(q,Math.sqrt(1-k*k));
  // The forearm, and the frame whose -Y is the upper arm and whose X is the hinge.
  const F=v4.copy(dir).multiplyScalar(d).addScaledVector(U,-UPPER).normalize(), bend=Math.acos(clamp(F.dot(U),-1,1));
  F.addScaledVector(U,-F.dot(U)).normalize();
  const Y=U.negate(), Z=F.negate(), X=v2.crossVectors(Y,Z);
  mB.makeBasis(X,Y,Z); qC.setFromRotationMatrix(mB);
  u.quaternion.slerp(qC,w);
  B[i ? BONE.foreL : BONE.foreR].rotation.x+=(bend-B[i ? BONE.foreL : BONE.foreR].rotation.x)*w
}
const poleR=new T.Vector3(.75,-1,.25), poleL=new T.Vector3(-.55,-1,.15), handAt=new T.Vector3(), aimAt=new T.Vector3(), g=new T.Vector3();
function carry(ud,p,kind,act,dt) {
  const B=ud.bones, held=ud.held, st=hub.gunState?.() || {weapon:1,mods:0,reload:0,kick:0,draw:0}, w=WEAPONS[st.weapon], out=!HANDS[act];
  held.visible=out && kind!=='fist' && !!kind && !(w.thrown && (!hub.armoury.rounds[st.weapon] || hub.throwT>0 && hub.throwT<.15));
  const info=setGun(held,st.weapon,st.mods);
  ud.muzzle.position.set(0,info.y,info.muzzle-.02);
  if (!held.visible) { ud.up=0; return }
  for (const i of [BONE.pelvis,BONE.chest]) B[i].updateMatrix();
  chestM.multiplyMatrices(B[BONE.pelvis].matrix,B[BONE.chest].matrix); chestI.copy(chestM).invert();
  // Where the pose alone would leave the hand.
  B[BONE.upperR].updateMatrix(); B[BONE.foreR].updateMatrix();
  mA.multiplyMatrices(chestM,B[BONE.upperR].matrix).multiply(B[BONE.foreR].matrix); mA.decompose(v1,qA,v2);
  handAt.set(0,-FORE,0).applyMatrix4(mA);
  qB.copy(qA).multiply(qC.set(-.7071,0,0,.7071));
  const C=CARRY[kind];
  if (!C) { held.position.copy(handAt); held.quaternion.copy(kind==='throw' ? qA : qB); return }
  const aim=p.aim>0 || p.aiming;
  ud.up+=((aim ? 1 : 0)-ud.up)*min(1,dt*(aim ? 16 : 7)); if (abs(ud.up-(aim ? 1 : 0))<.004) ud.up=aim ? 1 : 0;
  const k=ease(ud.up), pitch=p.pitch||0, side=wrap(p.yaw-p.heading), kick=st.kick, load=st.reload>0 ? sin(PI*clamp(st.reload)) : 0;
  // At rest: a pistol hangs from the hand, a long gun crosses the body.
  if (C.rest) {
    const run=act==='run' || act==='sprint' ? 1 : 0, beat=sin(ud.anim.phase*2*PI);
    g.set(C.rest[0]+.03*run*beat,C.rest[1]+.10*run+.018*run*abs(beat),C.rest[2]-.03*run).applyMatrix4(B[BONE.chest].matrix).applyMatrix4(B[BONE.pelvis].matrix);
    qB.setFromEuler(eul.set(C.tip[0]+.5*run*(kind==='rpg' ? 0 : 1),C.tip[1]+.25*run,0))
  } else g.copy(handAt);
  // Aiming: about the middle of the shoulders, along the camera.
  aimAt.set(0,B[BONE.upperR].position.y,0).applyMatrix4(chestM);
  qA.setFromEuler(eul.set(pitch+.10*kick-.35*load,-side+.03*kick*sin(st.kick*9),.35*load));
  v1.set(C.aim[0],C.aim[1]-.10*load,C.aim[2]+.06*kick).applyQuaternion(qA);
  // Steeply up or down the grip comes in towards the body.
  aimAt.add(v1); aimAt.y-=.04*abs(sin(pitch));
  g.lerp(aimAt,k); qB.slerp(qA,k);
  // The chest takes the knock too, and the pump is worked by the left hand.
  B[BONE.chest].rotation.x+=.05*kick*k;
  if (st.draw>0) g.y-=.25*st.draw;
  held.position.copy(g); held.quaternion.copy(qB);
  reach(B,0,v1.set(.004,-.035,.028).applyQuaternion(qB).add(g),poleR,C.rest ? 1 : k);
  if (info.left) {
    v3.set(...info.left); if (info.act==='pump') v3.z+=info.slide*sin(PI*clamp((st.since-.2)/.28));
    v3.applyQuaternion(qB).add(g);
    // Down to the belt and back with a magazine.
    if (load) { const f=clamp(load*1.6); v4.set(-.16,1.0,-.12); v3.lerp(v4,f*.85) }
    aimAt.copy(v3);
    reach(B,1,aimAt,poleL,C.rest ? 1 : max(k,load))
  }
}

// Whoever the player is now.
function figureOf() {
  const who=hub.hero || 'nerea';
  if (driver && driver.userData.who!==who) { driver.removeFromParent(); driver=null }
  if (!driver) { driver=makeDriver(); driver.userData.who=who }
  return driver
}
function poseDriver(p,h,visible) {
  if (!visible) return;
  figureOf();
  if (driver.parent!==scene) { scene.add(driver); driver.userData.bones[BONE.head].scale.setScalar(1); eyesOnly(driver.userData,false); driver.userData.bones[BONE.pelvis].rotation.set(0,0,0) }
  driver.visible=true;
  const ud=driver.userData, a=ud.anim, now=performance.now()/1000, dt=clamp(now-a.now,0,.1);
  a.now=now;
  // Distance really covered since the last pose drives the feet, so they
  // match the ground at any speed. Teleports do not count.
  let moved=0;
  if (a.x!==null) { moved=hypot(p.x-a.x,p.z-a.z); if (moved>1.2) moved=0 }
  const dx=p.x-(a.x??p.x), dz=p.z-a.z;
  if (dt>0) {
    a.speed+=((p.speed ?? moved/dt)-a.speed)*min(1,dt*12);
    a.vy+=((h-a.lastY)/dt-a.vy)*min(1,dt*18);
    if (abs(h-a.lastY)>2.5) a.vy=0
  }
  if (moved>.0005) {
    // Which way she travels relative to the body: back or sideways when aiming.
    // Otherwise the body turns to face the way she goes.
    const aim=p.aiming || p.aim>0, k=min(1,dt*14);
    const f=aim ? (dx*sin(p.heading)-dz*cos(p.heading))/moved : 1, s=aim ? (dx*cos(p.heading)+dz*sin(p.heading))/moved : 0;
    const back=f<-.35 ? -1 : 1;
    a.along+=((abs(f)<.3 ? .3*back : f)-a.along)*k; a.side+=((abs(f)>.94 ? 0 : s)-a.side)*k
  }
  a.x=p.x; a.z=p.z; a.lastY=h;
  const v=a.speed;
  const act=p.act || (p.air ? (p.vj>0 ? 'jump' : 'fall') : p.moving ? (hub.keys.shift ? 'run' : 'walk') : 'idle');
  const crouch=act==='crouch';
  a.phase=(a.phase+moved/(cycleLength(max(v,.35))*(crouch ? .8 : 1))*(act==='swim' ? .8 : act==='hang' ? 1.6 : 1))%1;
  a.idle=act==='idle' ? a.idle+dt : 0;
  const wi=hub.weapon|0, kind=HANDS[act] || hub.toting ? '' : WEAPONS[wi]?.pose||'pistol';
  // Any change of action or grip starts a short blend from what is on screen.
  const grip=(hub.toting ? 'load' : kind)+(p.aim>0 ? '+' : '')+(hub.punchT>0 ? '!' : '');
  if (act!==a.act || grip!==a.kind) {
    if (a.shown) { a.from=Float32Array.from(a.shown); a.blend=0 }
    a.span=act==='land' || act==='roll' || act==='jump' || hub.punchT>0 ? .12 : GAITS[act] && GAITS[a.act] ? .2 : .16;
    a.act=act; a.kind=grip; a.since=now
  }
  const o=target, T01=clamp(p.actT ?? (now-a.since)/.5);
  poseFor(o,act,T01,v,a,p,now);
  if (kind) hold(o,p,kind);
  else if (hub.toting && !HANDS[act]) for (let i=0;i<2;i++) arm(o,i,.62,-.02,1.0); // both arms under a load
  a.blend=min(1,a.blend+dt/a.span);
  if (!a.shown) a.shown=Float32Array.from(o);
  else if (a.blend<1 && a.from) {
    const k=ease(a.blend);
    for (let i=0;i<SIZE;i++) a.shown[i]=a.from[i]+(o[i]-a.from[i])*k;
    // A finished roll is a full turn: do not unwind it.
    if (a.from[RX]<-4 && o[RX]>-2) a.shown[RX]=wrap(a.from[RX])+(o[RX]-wrap(a.from[RX]))*k
  } else a.shown.set(o);
  apply(ud,a.shown,p,act);
  carry(ud,p,kind,act,dt);
  driver.position.set(p.x,h,p.z);
  driver.rotation.y=-p.heading;
  // Hair: the braid lags behind turns, bounces with steps and lifts in a fall.
  const turn=dt>0 ? wrap(p.heading-a.lastH)/dt : 0, q=a.braid, S=a.shown;
  a.lastH=p.heading;
  if (dt>0) {
    const wantX=clamp(-.05*v+(act==='run'||act==='sprint' ? .10*sin(a.phase*4*PI) : .02*sin(a.phase*4*PI))+clamp(a.vy*.12,-1.1,.35),-1.4,.3)+(S[RX]<-1 && act==='swim' ? .3 : 0), wantZ=clamp(turn*.09,-.8,.8);
    for (let n=0;n<2;n++) {
      const want=n ? wantZ : -wantX;
      q[n*2+1]+=((want-q[n*2])*90-q[n*2+1]*9)*dt; q[n*2]+=q[n*2+1]*dt
    }
  }
  const B=ud.bones, lean=S[RX]+S[SX]+S[NX];
  B[BONE.braid1].rotation.set(clamp(-q[0]-lean*.6,-1.5,.12),0,q[2]*.6); B[BONE.braid2].rotation.set(clamp(-q[0]*.8,-1,.25),0,q[2]*.7);
  // Blink every few seconds.
  driver.userData.figure.material.uniforms.blink.value=(now*.31)%1<.035 || (now*.17+.4)%1<.02 ? 1 : 0;
}
// Write a pose to the skeleton.
function apply(ud,o,p,act) {
  const B=ud.bones, grounded=act==='idle' || act==='crouch' || act==='land' || GAITS[act];
  B[BONE.pelvis].position.set(o[PX],HIP+o[PY],o[PZ]);
  B[BONE.pelvis].rotation.set(o[RX],o[RY],o[RZ]);
  B[BONE.chest].rotation.set(o[SX],o[SY],o[SZ]);
  // The eyes follow the camera within what a neck can turn.
  const free=act==='idle' || GAITS[act] || act==='crouch' || act==='fall' || act==='jump';
  const look=free ? clamp(wrap(p.heading-p.yaw),-.85,.85)*(abs(wrap(p.heading-p.yaw))>2.4 ? .2 : 1) : 0;
  ud.look=(ud.look||0)+(look-(ud.look||0))*.18;
  B[BONE.head].rotation.set(o[NX],o[NY]+ud.look,o[NZ],'YXZ');
  for (let i=0;i<2;i++) {
    const k=LEG[i], side=i ? -1 : 1, t=i ? BONE.thighL : BONE.thighR, u=i ? BONE.upperL : BONE.upperR;
    // The legs are planned for a pelvis that faces forward: undo its turn.
    B[t].rotation.set(o[k+TX],-o[RY]*.7,side*o[k+TZ]);
    B[t+1].rotation.x=o[k+KN];
    // Soles stay level however far the legs are apart.
    B[t+2].rotation.set(o[k+FT],0,(-side*o[k+TZ]-o[RZ])*(grounded ? 1 : 0));
    B[u].rotation.set(o[k+AX],-side*o[k+AY],side*o[k+AZ]);
    B[u+1].rotation.x=o[k+EL]
  }
}

// ---- at the wheel ----
// The same figure, seated in whatever she drives. `place` comes from
// vehicle/cabins.js: the seat, what the hands hold and how she sits. frame is
// what moves with the body of the vehicle.
const spot=[0,0,0], armOut=[0,0,0,0];
// From her own eyes: the same figure without head, braid, neck or collar.
function eyesOnly(ud,on) {
  const f=ud.figure;
  if (!ud.whole) {
    const g=ud.whole=f.geometry, P=g.attributes.position, I=g.attributes.skinIndex, W=g.attributes.skinWeight, own=ud.headless=new T.BufferGeometry(), keep=[], n=g.index ? g.index.count : P.count;
    const gone=i=>{ for (let k=0;k<4;k++) { const b=I.getComponent(i,k); if (W.getComponent(i,k)>0 && (b===BONE.head || b===BONE.braid1 || b===BONE.braid2)) return true } return P.getY(i)>SHOULDER-.06 && abs(P.getX(i))<SHX-.02 };
    for (let i=0;i<n;i+=3) { const t=[0,1,2].map(k=>g.index ? g.index.getX(i+k) : i+k); if (!t.some(gone)) keep.push(...t) }
    for (const k in g.attributes) own.setAttribute(k,g.attributes[k]);
    own.setIndex(keep); own.boundingSphere=g.boundingSphere
  }
  f.geometry=on ? ud.headless : ud.whole
}
function seatDriver(place,frame,first) {
  if (place.unseen && !(first && place.grip)) { if (driver) driver.visible=false; return }
  const ud=figureOf().userData, B=ud.bones, [x,y,z,floor]=place.seat, astride=place.pose==='astride', stand=place.pose==='stand';
  if (driver.parent!==frame) frame.add(driver);
  ud.anim.x=null; ud.anim.shown=null; ud.up=0;
  driver.visible=true;
  driver.position.set(x,y-.02-HIP,z); driver.rotation.y=0;
  const turn=max(-1,min(1,hub.steer))*1.05, lean=astride ? -.2 : stand ? -.05 : 0, aim=shot && !hub.walker ? shot : null, side=aim ? aimSide : 0;
  B[BONE.pelvis].position.set(0,HIP,0); B[BONE.pelvis].rotation.set(0,0,0);
  B[BONE.chest].rotation.set(lean,aim ? clamp(-side*.3-aimYaw*.12,-.5,.5) : 0,0);
  B[BONE.head].rotation.set(-lean*.8,aim ? clamp(aimYaw,-1.1,1.1)*.8 : -turn*.12,0,'YXZ');
  // Seen from her own eyes there is no head in the way.
  B[BONE.head].scale.setScalar(first ? .001 : 1); eyesOnly(ud,first);
  B[BONE.braid1].rotation.set(-.1,0,0); B[BONE.braid2].rotation.set(-.05,0,0);
  const down=y-.02-(floor ?? y-.35)-ANKLE;
  for (let i=0;i<2;i++) {
    const s=i ? -1 : 1, t=i ? BONE.thighL : BONE.thighR, u=i ? BONE.upperL : BONE.upperR;
    // Feet on the pedals, the pegs or the deck.
    if (stand) legIK(s*.07,min(down,HIP-ANKLE-.004),ik);
    else if (astride) legIK(.1,down,ik);
    else legIK(Math.sqrt(max(.04,mix(.76,.62,clamp((down-.2)/.25))**2-down*down)),down,ik);
    B[t].rotation.set(ik.hip,0,s*(astride ? .3 : stand ? .06 : .05)); B[t+1].rotation.x=ik.knee; B[t+2].rotation.set(-ik.hip-ik.knee+(stand ? 0 : .12),0,0);
    const G=place.grip;
    if (G.stick) { const h=i ? G.lever : G.stick; spot[0]=h[0]; spot[1]=h[1]; spot[2]=h[2] } else onWheel(G,s,turn,spot);
    reachArm(s,spot[0]-x,spot[1]-y+.02+HIP,spot[2]-z,armOut,lean);
    B[u].rotation.set(armOut[0],0,s*armOut[1]); B[u+1].rotation.x=armOut[2]
  }
  ud.held.visible=!!aim;
  if (aim) takeAim(ud,place,side)
}
// The weapon in the hand on the side of the aim. To the left it goes out of
// the window beside her; to the right it is held across the cabin.
let shot=null, aimSide=1, aimYaw=0;
const shotDir=new T.Vector3(), turnBack=new T.Quaternion(), grasp=new T.Vector3(), poleOut=new T.Vector3();
function takeAim(ud,place,side) {
  const B=ud.bones, held=ud.held, [x,y,z]=place.seat, kick=hub.gunKick||0, info=setGun(held,shot.weapon,hub.armoury.mods[shot.weapon]), long=WEAPONS[shot.weapon].pose!=='pistol';
  ud.muzzle.position.set(0,info.y,info.muzzle-.02);
  for (const i of [BONE.pelvis,BONE.chest]) B[i].updateMatrix();
  chestM.multiplyMatrices(B[BONE.pelvis].matrix,B[BONE.chest].matrix); chestI.copy(chestM).invert();
  grasp.copy(B[side>0 ? BONE.upperR : BONE.upperL].position).applyMatrix4(chestM).addScaledVector(shotDir,.44-.07*kick);
  const kind=place.kind, open=place.pose==='astride' || !kind;
  if (!open) {
    // Clear of the door: over the sill of the window and past the glass.
    const sill=kind.body.belt+.13-(y-.02-HIP), out=kind.wide/2+.09;
    if (side<0) {
      // Between the two posts of the window.
      const c=place.cab;
      grasp.x=min(grasp.x,-out-x);
      if (c?.post) grasp.z=max(c.gA+.45-z,min(grasp.z,c.post-.2-z))
    }
    grasp.y=max(grasp.y,side<0 ? sill : HIP+.36);
    if (side>0) grasp.z=min(grasp.z,-.2)
  }
  held.position.copy(grasp);
  held.quaternion.setFromUnitVectors(v4.set(0,0,-1),shotDir);
  qB.setFromEuler(eul.set(Math.asin(clamp(shotDir.y,-1,1))+.1*kick,atan2(-shotDir.x,-shotDir.z),0)); held.quaternion.copy(qB);
  reach(B,side>0 ? 0 : 1,v1.set(side*.032,-.05,.055).applyQuaternion(qB).add(grasp),poleOut.set(side*.6,-1,.2),1);
  // Both hands on a long gun when it is held inside.
  if (long && info.left && (open || side>0)) { v3.set(...info.left).applyQuaternion(qB).add(grasp); aimAt.copy(v3); reach(B,side>0 ? 1 : 0,aimAt,poleL,1) }
}
// Aim along dir (world space) with a weapon from the seat; without dir it is
// put away. Returns the muzzle, which is where the shots leave from.
function aimFromSeat(dir,weapon) {
  if (!dir || !driver || driver.parent===scene) { shot=null; return null }
  shotDir.copy(dir).applyQuaternion(turnBack.copy(hub.car.quaternion).invert()).normalize();
  if (!shot) shot={};
  shot.weapon=weapon; aimSide=shotDir.x>.2 ? 1 : -1; aimYaw=atan2(-shotDir.x,-shotDir.z);
  return driver.visible ? driver.userData.muzzle : null
}

export { driver, makeDriver, poseDriver, seatDriver, aimFromSeat };
