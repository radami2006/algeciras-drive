import { hub, register } from '../core/hub.js';
import { WEAPONS } from '../core/weapons.js';
import { PI, abs, atan2, cos, max, min, sin } from '../core/network.js';
import { T, blob, box, mesh, quad, scene } from '../scene/world.js';
register({ get driver() { return driver }, set driver(v) { driver = v }, get makeDriver() { return makeDriver }, set makeDriver(v) { makeDriver = v }, get poseDriver() { return poseDriver }, set poseDriver(v) { poseDriver = v }, get aimWindowArm() { return aimWindowArm } });

// Local -Z is forward. Build the jointed figure only when the outside
// walking camera is used. Each rigid part is a single indexed mesh.
let driver;
function makeDriver() {
  const root=new T.Group();
  const jacket=hub.action?.career.color??0x197e7b, trim=0xf2bc59, denim=0x273446, skin=0xc88660;
  const sole=0xf2ebd8, hair=0x281e1a;
  function loft(rows,color,n=10) {
    let prev;
    for (const [y,w,d,z=0] of rows) {
      const row=[];
      for (let j=0; j<n; j++) {
        const a=j*2*PI/n;
        row.push([cos(a)*w,y,z+sin(a)*d])
      }
      if (prev) for (let j=0; j<n; j++) {
        const k=(j+1)%n;
        quad(prev[j],prev[k],row[k],row[j],color,.88+.1*cos(j*2*PI/n))
      }
      prev=row
    }
  }
  function joint(parent,x,y,z) {
    const part=mesh();
    part.position.set(x,y,z);
    parent.add(part);
    return part
  }
  loft([[-.10,.12,.083],[.02,.16,.118],[.16,.154,.103]],denim);
  loft([[.02,.17,.126],[.14,.167,.118],[.40,.204,.137,-.009],[.50,.205,.117],
    [.545,.108,.096],[.55,.02,.02]],jacket);
  loft([[.02,.172,.127],[.056,.171,.128]],0x185858);
  loft([[.51,.116,.107],[.568,.092,.093]],0x135459);
  loft([[.557,.067,.066],[.65,.063,.071]],skin);
  box(0,.085,-.141,.012,.39,.01,0x144546);
  box(-.085,.392,-.145,.052,.016,.009,trim);
  blob(0,.44,.111,.149,.106,.057,0x166968,10);
  const torso=joint(root,0,.91,0);
  loft([[-.123,.042,.063,-.042],[-.086,.081,.099,-.026],[.026,.098,.105,-.015],
    [.107,.089,.092],[.133,.033,.044]],skin,12);
  loft([[-.011,.101,.099,.009],[.089,.106,.125,-.012],[.139,.086,.093,-.012],
    [.151,.002,.003]],hair,12);
  blob(0,-.013,-.118,.018,.022,.021,skin,6);
  for (const s of [-1,1]) {
    blob(s*.094,-.01,0,.018,.03,.021,skin,6);
    box(s*.037,-.004,-.114,.012,.01,.007,hair)
  }
  const head=joint(torso,0,.724,-.017);
  const limbs=[];
  for (const side of [-1,1]) {
    loft([[.038,.077,.089],[-.15,.079,.086],[-.394,.06,.062]],denim,8);
    const hip=joint(root,side*.091,.886,0);
    loft([[.024,.062,.063],[-.119,.061,.069,.009],[-.37,.043,.051]],0x202c40,8);
    loft([[-.325,.056,.06],[-.365,.068,.102,-.019],[-.41,.072,.149,-.068]],0xe3d6b7,8);
    loft([[-.409,.074,.15,-.068],[-.451,.074,.15,-.068],[-.452,.001,.001,-.05]],sole,8);
    const knee=joint(hip,0,-.404,0);
    loft([[.027,.007,.013],[-.011,.075,.084],[-.17,.071,.072],[-.303,.055,.061]],jacket,8);
    loft([[-.13,.074,.078],[-.155,.074,.078]],trim,8);
    const shoulder=joint(torso,side*.208,.477,0);
    loft([[.028,.057,.063],[-.057,.061,.062],[-.243,.042,.043]],jacket,8);
    loft([[-.222,.048,.048],[-.264,.043,.042]],0x174f50,8);
    blob(0,-.321,0,.042,.084,.055,skin,8);
    const elbow=joint(shoulder,0,-.285,0);
    if (side===1) {
      // Pistol in the hand: barrel along the forearm, grip hanging below.
      box(0,-.2,0,.04,.24,.05,0x222428);
      box(0,-.06,.03,.034,.1,.04,0x3a2a1c);
      const gun=joint(elbow,0,-.3,0);
      const mk=(parent,y)=>{ const o=new T.Object3D(); o.position.set(0,y,0); parent.add(o); return o };
      const muzzle=mk(gun,-.2);
      // Submachine gun: short body, stubby barrel, long magazine below.
      box(0,-.26,0,.045,.4,.06,0x2b2d31);
      box(0,-.52,0,.022,.14,.022,0x222428);
      box(0,-.3,.1,.03,.06,.15,0x222428);
      box(0,.02,0,.03,.18,.045,0x3a2a1c);
      const smg=joint(elbow,0,-.3,0);
      const sm=mk(smg,-.6);
      // Shotgun: long barrel, wooden pump under it, wooden stock.
      box(0,-.6,0,.04,.75,.04,0x222428);
      box(0,-.48,.035,.06,.22,.045,0x3a2a1c);
      box(0,-.1,0,.05,.3,.075,0x3a2a1c);
      box(0,-.3,0,.055,.14,.06,0x2b2d31);
      const shotgun=joint(elbow,0,-.3,0);
      const gm=mk(shotgun,-.98);
      // Rifle: long barrel along the forearm, stock back, magazine below.
      box(0,-.62,0,.034,.7,.034,0x222428);
      box(0,-.05,0,.05,.32,.07,0x3a2a1c);
      box(0,-.3,.035,.04,.1,.06,0x2b2d31);
      box(0,-.6,-.03,.014,.12,.014,0x111214);
      const rifle=joint(elbow,0,-.3,0);
      const rm=mk(rifle,-.97);
      // Sniper: very long barrel, big scope on top, thick stock.
      box(0,-.8,0,.03,.95,.03,0x222428);
      box(0,-.4,-.065,.045,.3,.045,0x111214);
      box(0,-.4,-.04,.015,.05,.03,0x2b2d31);
      box(0,-.04,0,.055,.4,.08,0x2f3a26);
      box(0,-.3,.03,.035,.08,.05,0x2b2d31);
      const sniper=joint(elbow,0,-.3,0);
      const sn=mk(sniper,-1.28);
      // Grenade held in the hand.
      blob(0,-.03,0,.055,.07,.055,0x4d5a3a,8);
      box(0,-.1,0,.02,.03,.02,0x222428);
      box(.05,-.03,0,.01,.07,.02,0x9a9a9a);
      const nade=joint(elbow,0,-.3,0);
      const nm=mk(nade,-.03);
      // RPG: round tube resting on the right shoulder, aimed with the
      // body; rear venturi behind, conical warhead in front, two grips below.
      loft([[.5,.085,.085],[.42,.06,.06],[-.55,.06,.06]],0x4d5a3a,10);
      loft([[-.55,.045,.045],[-.62,.075,.075],[-.78,.07,.07],[-.92,.012,.012]],0x6b3a2a,10);
      box(0,-.2,.1,.03,.07,.1,0x222428);
      box(0,-.42,.09,.03,.06,.08,0x222428);
      box(-.07,-.1,-.04,.02,.12,.05,0x2b2d31);
      const rpg=joint(torso,.17,.56,0);
      const pm=mk(rpg,-.92);
      const fist=mk(elbow,-.3);
      const guns=[fist,gun,smg,shotgun,rifle,sniper,rpg,nade];
      guns.forEach((g,i)=>g.visible=i===1);
      root.userData.guns=guns;
      root.userData.rpg=rpg;
      root.userData.muzzles=[fist,muzzle,sm,gm,rm,sn,pm,nm];
      root.userData.muzzle=muzzle
    }
    limbs.push({side,hip,knee,shoulder,elbow})
  }
  root.userData={...root.userData,torso,head,limbs};
  scene.add(root);
  return root
}

function poseDriver(p,h,visible) {
  if (!visible) return;
  if (!driver) driver=makeDriver();
  driver.visible=true;
  const {torso,head,limbs}=driver.userData;
  const running=p.moving && hub.keys.shift;
  const swing=p.moving ? sin(p.stride) : 0;
  // Lower the hips as the legs spread to keep the planted foot on the road.
  const drop=p.crouched ? .46 : swing*swing*(running ? .147 : .057);
  driver.position.set(p.x,h-.023-drop,p.z);
  driver.rotation.y=-p.heading;
  torso.rotation.set(p.crouched ? -.47 : running ? -.19 : -.035,swing*.12,0);
  head.rotation.y=max(-.68,min(.68,atan2(sin(p.heading-p.yaw),cos(p.heading-p.yaw))));
  const wi=hub.weapon|0, ud=driver.userData, kind=WEAPONS[wi]?.pose||'pistol';
  ud.guns.forEach((g,i)=>g.visible=i===wi);
  ud.muzzle=ud.muzzles[wi];
  for (const {side,hip,knee,shoulder,elbow} of limbs) {
    const cycle=side*swing, bend=p.moving ? max(0,side*cos(p.stride)) : 0;
    hip.rotation.x=(running ? .81 : .52)*cycle+.12;
    knee.rotation.x=-.14-bend*(running ? 1.14 : .51);
    if(p.crouched) {
      hip.rotation.x=1.28+cycle*.25;
      knee.rotation.x=-2.05-bend*.15;
    }
    shoulder.rotation.set(-cycle*(running ? .73 : .43)-.18,0,side*.095);
    elbow.rotation.x=running ? 1.09 : .32+.16*abs(swing);
    if (kind==='rpg') {
      // RPG always on the shoulder, hands on the grips under the tube.
      ud.rpg.rotation.x=1.5+p.pitch*.3;
      if (side===1) { shoulder.rotation.set(.25+p.pitch*.2,0,.12); elbow.rotation.x=2.3 }
      else { shoulder.rotation.set(1.15+p.pitch*.3,0,.42); elbow.rotation.x=.7 }
      continue
    }
    if (kind==='fist') {
      if (hub.punchT>0) {
        // Straight punch with the right arm, guard up with the left.
        if (side===1) { shoulder.rotation.set(1.5+p.pitch*.3,0,.05); elbow.rotation.x=0 }
        else { shoulder.rotation.set(.8,0,-.3); elbow.rotation.x=1.9 }
      }
      continue
    }
    if (kind==='throw') {
      // Hand raised beside the head; swings forward when thrown.
      if (side===1) {
        const k=hub.throwT>0 ? 1-hub.throwT/.3 : 0;
        shoulder.rotation.set(2.5-k*1.5+p.pitch*.2,0,.2); elbow.rotation.x=1.5-k*1.3
      }
      continue
    }
    const up=p.aim>0, long=kind==='long', ready=long && !up;
    if (side===1 && (up || ready)) {
      shoulder.rotation.set((ready ? 1.05 : 1.5)+p.pitch*.3,0,.04);
      elbow.rotation.x=0
    }
    if (side===-1 && kind!=='pistol') {
      if (ready) { shoulder.rotation.set(.95+p.pitch*.3,0,-.28); elbow.rotation.x=.55; continue }
      // Support hand forward along the weapon.
      shoulder.rotation.set(1.45+p.pitch*.3,0,long ? -.2 : -.12);
      elbow.rotation.x=long ? .15 : .5
    }
  }
}

// Drive-by: the driver's forearm out of the window with the chosen weapon.
// Its origin sits on the window sill and local -Z points along the aim.
// Each gun is a few boxes (box spans y..y+h, centred on x and z).
let windowArm;
function makeWindowArm(firstPerson=false) {
  const root=new T.Group(), jacket=hub.action?.career.color??0x197e7b, skin=0xc88660, metal=0x222428, wood=0x3a2a1c;
  box(0,-.05,-.12,.09,.1,.34,jacket);
  box(0,-.045,-.3,.08,.09,.03,0x174f50);
  blob(0,-.01,-.34,.045,.05,.055,skin,8);
  root.add(mesh());
  const gun=(parts,tip)=>{
    for (const [x,y,z,w,h,d,c] of parts) box(x,y,z,w,h,d,c);
    const g=mesh();
    const muzzle=new T.Object3D();
    muzzle.position.set(0,.02,tip);
    g.add(muzzle);
    g.userData.muzzle=muzzle;
    root.add(g);
    return g
  };
  const guns=[
    null,
    gun([[0,0,-.44,.035,.045,.2,metal],[0,-.08,-.37,.03,.09,.04,wood]],-.55),
    gun([[0,-.01,-.48,.045,.06,.32,metal],[0,-.13,-.44,.025,.12,.03,metal],[0,0,-.68,.02,.02,.1,metal]],-.74),
    gun([[0,0,-.6,.035,.035,.6,metal],[0,-.05,-.55,.05,.045,.2,wood],[0,-.03,-.3,.05,.06,.2,wood]],-.92),
    gun([[0,0,-.6,.03,.03,.55,metal],[0,-.03,-.42,.05,.07,.25,metal],[0,-.13,-.45,.03,.1,.05,metal],[0,-.03,-.22,.05,.07,.18,wood]],-.9),
    gun([[0,0,-.75,.028,.028,.8,metal],[0,.04,-.45,.04,.04,.25,0x111214],[0,-.04,-.25,.05,.08,.3,0x2f3a26]],-1.16),
    gun([[0,-.03,-.45,.11,.11,1.05,0x4d5a3a],[0,-.03,-1.02,.13,.13,.18,0x6b3a2a]],-1.1),
    gun([[0,-.03,-.4,.1,.1,.1,0x4d5a3a]],-.42),
    gun([[0,-.03,-.4,.14,.06,.1,0x3a3d40]],-.42)
  ];
  root.userData.guns=guns;
  root.rotation.order='YXZ';
  if(firstPerson) return root;
  root.visible=false;
  hub.car.add(root);
  // The upper arm, fixed across the window sill on each side: from the
  // driver's shoulder out to the elbow, where the forearm turns to aim.
  root.userData.sleeves=[-1,1].map(side=>{
    box(0,-.05,0,.1,.11,.5,jacket,PI/2);
    const sleeve=mesh();
    sleeve.position.set(side*.97,1.03,.05);
    sleeve.visible=false;
    hub.car.add(sleeve);
    return sleeve
  });
  return root
}
// Show the arm at the window on the side of the aim, pointing along dir
// (world space). With the fists, or no aim, it is put away.
const armQ=new T.Quaternion(), armDir=new T.Vector3();
function aimWindowArm(dir,weapon) {
  if (!dir) {
    if (windowArm) windowArm.visible=windowArm.userData.sleeves[0].visible=windowArm.userData.sleeves[1].visible=false;
    return null
  }
  if (!windowArm) windowArm=makeWindowArm();
  armDir.copy(dir).applyQuaternion(armQ.copy(hub.car.quaternion).invert());
  const right=armDir.x>.2;
  windowArm.position.set(right ? 1.2 : -1.2,1.03,.05);
  windowArm.userData.sleeves.forEach((s,i)=>s.visible=(i===1)===right);
  windowArm.rotation.set(Math.asin(max(-1,min(1,armDir.y))),atan2(-armDir.x,-armDir.z),0);
  windowArm.userData.guns.forEach((g,i)=>g && (g.visible=i===weapon));
  windowArm.visible=true;
  return windowArm.userData.guns[weapon]?.userData.muzzle || null
}

// A close camera keeps the hands visible without clipping into the scenery.
let hands;
hub.changeOutfit=()=>{
  for(const node of [driver,windowArm,...(windowArm?.userData.sleeves||[]),hands?.scene]) {
    node?.removeFromParent();
    node?.traverse(m=>m.geometry?.dispose());
  }
  driver=windowArm=hands=null;
};
hub.drawHands=()=>{
  const p=hub.walker;
  if(!p || p.thirdPerson || hub.flat || hub.weapon===5 && p.aiming) return;
  if(!hands) {
    const layer=new T.Scene(),eye=new T.PerspectiveCamera(62,1,.01,4);
    const right=makeWindowArm(true),left=new T.Group();
    left.add(new T.Mesh(right.children[0].geometry,right.children[0].material));
    layer.add(left,right);
    hands={scene:layer,eye,right,left};
  }
  const {scene:layer,eye,right,left}=hands;
  const wi=hub.weapon|0,k=p.aimK||0,sway=p.moving?Math.sin(p.stride)*.014:0;
  const recoil=Math.max(0,(p.aim||0)-2.36)*.38;
  const long=wi>=2 && wi<=6;
  right.userData.guns.forEach((g,i)=>{if(g) g.visible=wi===i});
  right.position.set(.245-.16*k+sway,-.293+.061*k+recoil,-.135);
  right.rotation.set(.4+recoil,.25-.035*k,0);
  const gun=right.userData.guns[wi];
  if(gun) {
    gun.rotation.x=long?-.28:-.2;
    gun.position.set(0,.34*Math.sin(-gun.rotation.x),.34*(Math.cos(gun.rotation.x)-1));
  }
  left.position.set(long?-.14:-.22,-.29+.046*k-sway,-(long ? .27 : .13)-(hub.punchT||0)*.62);
  left.rotation.set(.35,long?-.52:-.24,-.12);
  eye.aspect=hub.camera.aspect;eye.updateProjectionMatrix();
  const auto=hub.renderer.autoClear;
  hub.renderer.autoClear=false;
  hub.renderer.clearDepth();
  hub.renderer.render(layer,eye);
  hub.renderer.autoClear=auto;
};
export { driver, makeDriver, poseDriver, windowArm, makeWindowArm, aimWindowArm };
