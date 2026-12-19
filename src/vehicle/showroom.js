// Standalone showroom models, facing -Z. Wheel pivots are at their centres.
export function showroomModel(T, id, color) {
  const group = new T.Group(), wheels = [], mats = new Map();
  const rubber=0x202126, alloy=0x9ca5ab, glass=0x263946, trim=0x252a30;
  const lamp=0xe6e1bf, red=0xa51d28;
  function add(parent,geo,c,x,y,z) {
    if (!mats.has(c)) mats.set(c,new T.MeshBasicMaterial({color:c,vertexColors:true,side:T.DoubleSide}));
    const normals=geo.attributes.normal,shades=[];
    for(let i=0;i<normals.count;i++){
      const shade=.75+.2*normals.getY(i)+.12*normals.getX(i);
      shades.push(shade,shade,shade);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    const m=new T.Mesh(geo,mats.get(c));
    m.position.set(x,y,z); parent.add(m); return m;
  }
  const box=(p,c,x,y,z,w,h,d)=>add(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const cyl=(p,c,x,y,z,r,h,n=12)=>add(p,new T.CylinderGeometry(r,r,h,n),c,x,y,z);
  function wheel(x,y,z,r,width,front) {
    const g=new T.Group(); g.position.set(x,y,z); group.add(g);
    g.userData.front=front; wheels.push(g);
    const tire=cyl(g,rubber,0,0,0,r,width,16); tire.rotation.z=Math.PI/2;
    for (const s of [-1,1]) {
      const rim=cyl(g,alloy,s*(width/2+.006),0,0,r*.61,.025,12);
      rim.rotation.z=Math.PI/2;
      const hub=cyl(g,trim,s*(width/2+.023),0,0,r*.18,.03,8);
      hub.rotation.z=Math.PI/2;
    }
    return g;
  }
  // Cross-sections [z, half-width, lower edge, upper edge] form a tapered shell.
  function shell(c,sections) {
    const vertices=[], indices=[];
    for (const [z,w,lo,hi] of sections)
      vertices.push(-w,lo,z, w,lo,z, w,hi,z, -w,hi,z);
    for (let i=0;i<sections.length-1;i++) for (let j=0;j<4;j++) {
      const a=i*4+j,b=i*4+(j+1)%4,d=(i+1)*4+j,e=(i+1)*4+(j+1)%4;
      indices.push(a,b,d,b,e,d);
    }
    const n=(sections.length-1)*4;
    indices.push(0,2,1,0,3,2,n,n+1,n+2,n,n+2,n+3);
    const geo=new T.BufferGeometry();
    geo.setIndex(indices); geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.computeVertexNormals(); return add(group,geo,c,0,0,0);
  }
  if (id==='moto') {
    wheel(0,.35,-.78,.35,.15,true);
    wheel(0,.37,.77,.37,.21,false);
    box(group,trim,0,.49,.06,.22,.21,1.22);
    box(group,alloy,0,.48,.12,.32,.29,.45);
    box(group,color,0,.79,-.23,.43,.32,.6);
    box(group,color,0,.88,.61,.32,.19,.56);
    box(group,trim,0,.94,.33,.32,.1,.52);
    const fair=box(group,color,0,.76,-.62,.39,.39,.28); fair.rotation.x=-.24;
    box(group,lamp,0,.82,-.79,.25,.11,.045);
    for (const x of [-.11,.11]) {
      const fork=box(group,alloy,x,.55,-.7,.045,.58,.045); fork.rotation.x=.24;
    }
    box(group,trim,0,1.0,-.48,.65,.045,.045);
    const start=group.children.length;
    const body=box(group,0x29323e,0,1.21,.04,.39,.5,.25); body.rotation.x=-.48;
    const helmet=add(group,new T.SphereGeometry(.19,10,7),0x242b34,0,1.52,-.19);
    helmet.scale.y=1.1;
    box(group,glass,0,1.54,-.342,.26,.12,.055);
    for (const s of [-1,1]) {
      const arm=box(group,0x29323e,s*.21,1.15,-.29,.115,.12,.47); arm.rotation.x=.23;
      const leg=box(group,0x343a43,s*.17,.83,.21,.14,.42,.18); leg.rotation.x=-.55;
      box(group,trim,s*.19,.61,.33,.13,.16,.28);
    }
    group.userData.rider=group.children.slice(start);
  } else {
    const hyper=id==='bugatti', roof=hyper?.98:1.16;
    shell(color,[[-2.25,.72,.32,.53],[-1.85,.94,.28,.7],[-.8,.97,.27,.76],
      [.9,.97,.27,.76],[1.84,.93,.3,.69],[2.25,.78,.34,.57]]);
    shell(glass,[[-.91,.73,.75,.78],[-.4,.65,.76,roof],
      [.53,.64,.76,roof],[1.13,.77,.75,.78]]);
    box(group,color,0,roof+.017,.07,1.28,.045,.91);
    for (const x of [-.94,.94]) {
      wheel(x*.91,.34,-1.43,.34,.23,true);
      wheel(x*.91,.36,1.39,.36,.25,false);
    }
    for (const s of [-1,1]) {
      box(group,lamp,s*.57,.61,-2.14,.36,.09,.13);
      box(group,red,s*.57,.59,2.18,.38,.09,.08);
      box(group,trim,s*.88,.39,.06,.08,.08,1.7);
      box(group,color,s*.91,.84,-.63,.19,.1,.19);
      box(group,alloy,s*.97,.7,.25,.025,.045,.2);
    }
    box(group,trim,0,.4,-2.22,1.22,.13,.08);
    box(group,trim,0,.38,2.19,1.28,.12,.09);
    if (hyper) {
      for (const x of [-.52,.52]) box(group,trim,x,.76,1.84,.06,.23,.09);
      box(group,color,0,.89,1.84,1.78,.065,.27);
    }
  }
  group.userData.wheels=wheels;
  return group;
}
