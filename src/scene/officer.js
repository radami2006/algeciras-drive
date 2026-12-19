// Low-poly uniformed officer. The model faces -Z and stands on Y=0.
export function officerModel(T) {
  const group = new T.Group();
  const navy = 0x18283c, blue = 0x263e58, vest = 0x304759;
  const dark = 0x151d27, silver = 0xbfc6c3, gold = 0xc3a462, skin = 0xb78060;
  const materials = new Map();
  function mesh(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new T.MeshBasicMaterial({color}));
    const m = new T.Mesh(geometry, materials.get(color));
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const box = (p,c,x,y,z,w,h,d) => mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const round = (p,c,x,y,z,a,b,h,n=8) => mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
  function joint(x,y,z) {
    const g = new T.Group();
    group.add(g);
    g.position.set(x,y,z);
    return g;
  }
  box(group,navy,0,.98,0,.42,.23,.25);
  box(group,blue,0,1.27,0,.48,.48,.27);
  box(group,vest,0,1.27,-.015,.45,.43,.3);
  box(group,dark,0,1.055,0,.46,.075,.29);
  box(group,silver,0,1.055,-.155,.09,.06,.025);
  for (const x of [-.145,.145]) {
    box(group,blue,x,1.47,0,.095,.075,.27);
    box(group,navy,x,1.19,-.178,.12,.17,.07);
  }
  // Chest badge and identification patch.
  box(group,gold,-.125,1.39,-.176,.075,.085,.025);
  box(group,silver,.12,1.39,-.176,.12,.045,.025);
  box(group,gold,-.12,1.39,-.193,.035,.035,.012);
  // Reflective vest panels and rear shoulder straps.
  box(group,navy,0,1.27,.145,.42,.38,.045);
  for (const x of [-.16,.16]) {
    box(group,blue,x,1.38,.165,.075,.22,.035);
    box(group,gold,x,1.45,.186,.048,.045,.012);
  }
  // Pixel lettering remains readable without a texture or external font.
  const glyphs = {
    P:['111','101','111','100','100'],
    O:['111','101','101','101','111'],
    L:['100','100','100','100','111'],
    I:['111','010','010','010','111'],
    C:['111','100','100','100','111'],
    A:['010','101','111','101','101']
  };
  function lettering(z, rear) {
    const word='POLICÍA', s=.009, pixels=[];
    for (let i=0;i<word.length;i++) {
      const rows=glyphs[word[i]==='Í' ? 'I' : word[i]];
      for (let row=0;row<5;row++) for (let col=0;col<3;col++) {
        if (rows[row][col]!=='1') continue;
        const u=(i*4+col-13.5)*s;
        pixels.push([rear ? u : -u,1.32-row*s,z]);
      }
    }
    const accent=(5*4+1-13.5)*s;
    pixels.push([rear ? accent : -accent,1.337,z]);
    const letters = new T.InstancedMesh(new T.BoxGeometry(s*.88,s*.88,.008),materials.get(silver),pixels.length);
    const matrix = new T.Matrix4();
    pixels.forEach(([x,y,z],i) => letters.setMatrixAt(i,matrix.makeTranslation(x,y,z)));
    group.add(letters);
  }
  box(group,dark,0,1.30,-.174,.275,.093,.025);
  box(group,dark,0,1.30,.174,.275,.093,.025);
  lettering(-.192,false);
  lettering(.192,true);
  round(group,skin,0,1.52,0,.075,.075,.13);
  round(group,skin,0,1.635,-.012,.133,.115,.22);
  box(group,skin,0,1.63,-.135,.045,.055,.045);
  round(group,navy,0,1.75,0,.15,.14,.10);
  box(group,navy,0,1.717,-.14,.24,.028,.17);
  box(group,gold,0,1.757,-.144,.055,.055,.018);
  const arms = [], legs = [];
  for (const side of [-1,1]) {
    const arm = joint(side*.29,1.46,0);
    arms.push(arm);
    round(arm,blue,0,-.17,0,.10,.079,.34);
    round(arm,blue,0,-.40,0,.078,.064,.23);
    round(arm,skin,0,-.55,0,.065,.055,.13);
    box(arm,silver,side*.084,-.12,0,.018,.075,.082);
    const leg = joint(side*.12,.97,0);
    legs.push(leg);
    round(leg,navy,0,-.245,0,.112,.085,.49);
    round(leg,navy,0,-.65,0,.086,.068,.36);
    box(leg,dark,0,-.90,-.053,.17,.14,.32);
  }
  function stride(t) {
    const swing = Math.sin(t)*.77;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing*.82;
    arms[1].rotation.x = swing*.82;
  }
  const pistol=joint(0,1.36,-.57);
  box(pistol,dark,0,.045,-.065,.066,.085,.245);
  box(pistol,navy,0,-.045,.012,.06,.12,.08);
  const flash=box(pistol,0xffcb58,0,.05,-.235,.095,.095,.12);
  pistol.visible=flash.visible=false;
  function aim(active,firing) {
    pistol.visible=active;
    flash.visible=firing;
    arms.forEach((arm,i)=>{
      arm.rotation.y=active?(i?1:-1)*.49:0;
      if(active) arm.rotation.x=1.41;
    });
  }
  return {group, stride, aim};
}
