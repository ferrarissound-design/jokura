// 関節の位置は採掘・歩行・ダメージ表示で共用する。+Z が正面。
const VillageArt=(()=>{
  const ink=0x252339,wood=0x753c2c,leather=0x502c29,gold=0xf2af3c;
  const cream=0xffeac5,teal=0x239794,light=0x61ffed,iron=0x667891;
  const sides=[-1,1];
  function part(parent,x,y,z,draw){
    const m=VoxelArt.paint(parent,draw,.01);
    m.position.set(x*.01,y*.01,z*.01);
    return m;
  }

  function person(job){
    const root=new THREE.Group();
    const farmer=job==='farmer',miner=job==='miner',traveler=job==='wanderingMiner',merchant=job==='merchant';
    const coat=farmer?0x4e8448:miner?0x3b6178:merchant?0x703488:traveler?0x883c4f:teal;
    const lining=farmer?0x324d33:miner?0x273b50:merchant?0x351f56:traveler?0x562839:0x195567;
    const skin=merchant?0xac694c:traveler?0xb67752:farmer?0xf2b57e:0xdf9669;
    const hair=farmer?0x7d4127:traveler?0x51302b:merchant?0xf6d59f:miner?0x342635:0x4c2a27;
    const body=part(root,0,124,0,(b,l)=>{
      b(coat,0,0,0,72,93,43);
      b(lining,0,-42,0,73,25,45);
      b(merchant?gold:cream,0,-50,0,74,5,46);
      b(lining,0,26,22,28,42,3);
      b(farmer?cream:wood,0,1,23,farmer?54:14,64,4);
      for(const s of sides){
        b(farmer?cream:gold,s*22,28,23,7,38,5,-s*.08);
        b(lining,s*31,34,0,13,21,45);
      }
      b(leather,0,-18,0,76,13,49);
      b(gold,0,-18,26,19,15,4);b(wood,0,-18,29,10,7,3);
      b(0xaa5e33,24,-21,28,19,21,11);b(gold,24,-20,34,5,5,2);
      b(lining,0,44,0,70,13,53);
      b(merchant?gold:cream,0,40,28,16,16,5,.785);
      l(merchant?light:0xffb34e,0,40,31,8,8,3,.785);
      if(merchant||traveler){
        b(leather,0,6,-38,62,75,33);
        b(wood,0,24,-54,66,27,6);
        for(const s of sides)b(gold,s*20,6,-55,6,72,6);
        b(merchant?teal:0xc18a5c,0,51,-40,82,25,25);
        for(const s of sides)b(leather,s*24,51,-40,6,27,27);
      }
    });
    const head=part(root,0,208,0,(b,l)=>{
      b(skin,0,-1,0,67,68,60);
      b(hair,0,5,-25,71,68,19);
      b(hair,0,29,0,73,18,67);
      b(hair,-8,21,30,34,12,7);
      for(const s of sides){
        b(hair,s*31,11,12,9,32,41);
        b(skin,s*34,-6,2,9,15,13);
        b(cream,s*16,0,30,15,12,3);b(ink,s*15,0,32,9,13,3);
        b(0xffffff,s*15-2,3,34,4,4,1);
        b(hair,s*16,11,31,17,4,4,s*.09);
        b(0xc36e54,s*21,-11,30,11,5,2);
      }
      b(0xb26345,0,-7,34,11,11,10);
      b(0x64352d,0,-20,31,14,3,2);
      if(merchant||miner||traveler){
        b(hair,0,-29,30,43,17,9);
        for(const s of sides)b(hair,s*18,-19,33,16,25,7,-s*.12);
        b(hair,0,-15,36,32,7,6);
        if(merchant)b(hair,0,-41,28,24,13,12);
      }
      if(farmer){
        b(0xc37c2e,0,32,0,109,7,96);
        b(0xfaca64,0,36,0,103,5,92);
        b(0xeaac48,0,46,0,74,20,68);b(0xffd57b,0,56,0,61,6,57);
        b(0xb53b31,0,43,0,76,9,70);
        for(let i=0;i<3;i++)b(cream,30+i*4,49+i*5,36,6,8,4,-.35);
      }else if(miner||traveler){
        const cap=miner?0xe49527:0x405570;
        b(cap,0,34,0,77,23,72);b(cap,0,47,0,63,9,59);
        b(ink,0,29,0,79,9,73);b(cap,0,24,10,83,5,75);
        b(iron,0,36,39,25,23,9);b(ink,0,36,44,19,18,5);
        l(miner?0xffcc62:light,0,36,47,14,13,4);
        for(const s of sides)b(cap,s*36,15,0,8,23,22);
      }else if(merchant){
        b(lining,0,19,-13,87,69,66);
        for(const s of sides)b(coat,s*38,4,10,15,76,53);
        b(coat,0,35,0,89,23,77);b(coat,0,50,-6,65,14,62);
        b(gold,0,28,39,86,6,5);b(gold,0,30,43,19,19,4,.785);
        l(light,0,30,46,12,12,3,.785);
      }else{
        b(lining,0,23,0,77,10,70);
        b(teal,0,36,0,74,19,67);b(teal,-8,48,-8,52,12,55);
        b(gold,-24,24,36,11,11,4,.785);
      }
    });
    const [armL,armR]=sides.map(s=>part(root,s*49,164,0,b=>{
      b(coat,0,-28,0,24,64,31);b(lining,0,-54,0,26,18,33);
      b(merchant?gold:cream,0,-58,0,27,5,34);
      b(skin,0,-75,1,23,25,28);b(skin,-s*10,-71,11,8,12,12);
      if(miner||traveler)b(iron,0,-5,0,27,18,33);
    }));
    const [legL,legR]=sides.map(s=>part(root,s*18,85,0,b=>{
      b(ink,0,-33,0,29,68,34);b(leather,0,-68,3,31,28,41);
      b(wood,0,-55,0,32,8,39);b(ink,0,-81,5,32,8,46);
    }));
    let pickaxe=null;
    if(miner||traveler){
      pickaxe=part(armR,0,-74,12,b=>{
        b(wood,0,0,9,8,8,92,0,.14);
        b(gold,0,-6,47,13,12,16);
        b(iron,0,-7,51,63,13,12);
        for(const s of sides){
          b(0xc2d8da,s*23,-7,47,24,13,11,0,0,s*.5);
          b(0xe6faff,s*33,-7,39,10,9,13,0,0,s*.54);
        }
      });
    }
    if(merchant){
      root.scale.setScalar(.7);
      part(armR,0,-75,22,(b,l)=>{
        b(leather,0,-6,0,5,28,5);b(gold,0,-22,0,29,7,29);
        l(0xff9633,0,-37,0,21,26,21);
        for(const x of sides)for(const z of sides)b(wood,x*11,-37,z*11,4,26,4);
        b(gold,0,-52,0,28,6,28);
      });
    }
    return {root,body,head,armL,armR,legL,legR,pickaxe,flashMeshes:[body,head,armL,armR]};
  }

  // 収納箱と探索の宝箱。装飾の色は通常、古代、地下祭壇、地上の順。
  function chest(b,l,type){
    const metal=[iron,0xbd833f,0x76cbee,gold][type];
    const base=[wood,0x49233a,0x123657,0x69341c][type];
    const lid=[0xba6432,0x90452f,0x157ca9,0xe09529][type];
    const jewel=[cream,0xff8842,light,0xfff59a][type];
    b(base,0,31,0,86,56,66);
    for(let j=0;j<3;j++)b(lid,0,14+j*13,0,87,11,67);
    b(ink,0,5,0,91,10,71);b(metal,0,9,0,92,3,72);
    b(ink,0,52,0,92,8,72);
    b(lid,0,63,0,90,14,70);b(lid,0,72,0,89,7,55);
    for(const s of sides){
      b(metal,s*33,38,0,8,73,73);b(metal,s*33,74,0,8,6,56);
      for(const d of sides){
        for(const y of [16,44,61])b(cream,s*33,y,d*37,3,3,2);
        b(ink,d*45,34,s*10,4,8,7);
      }
      b(metal,s*46,32,0,3,5,22);
    }
    b(ink,0,51,38,20,20,7,.785);b(gold,0,51,42,16,16,5,.785);
    if(type){
      l(jewel,0,51,45,11,11,4,.785);
      for(const s of sides)b(metal,s*14,63,36,15,4,3,s*.4);
    }else{
      b(leather,0,53,45,7,7,2);b(leather,0,48,45,4,7,2);
    }
  }
  function bed(b){
    b(wood,0,17,0,97,13,175);b(cream,0,29,0,95,13,171);
    b(0xad3544,0,35,-22,97,12,126);
    b(0xfaf3dc,0,40,63,70,12,37);
    b(wood,0,44,86,98,37,8);
    for(const s of sides){
      for(const z of [-82,82]){
        const h=z<0?45:66;
        b(leather,s*43,h/2,z,12,h,12);b(gold,s*43,h,z,13,4,13);
      }
      b(0xdf5350,s*39,41,-22,6,2,124);
      b(0xfacb72,s*32,41,-22,3,2,123);
      b(0xe96051,0,41,s*48-22,95,3,6);
    }
    b(0xfacb72,0,42,-21,24,2,24,0,0,.785);
    b(0xad3544,0,43,-21,15,2,15,0,0,.785);
    b(cream,0,44,-21,7,2,7,0,0,.785);
    b(cream,0,42,34,98,6,13);
  }
  function furnace(b,l){
    b(ink,0,47,0,89,94,89);
    for(const s of sides){
      for(let i=0;i<4;i++){
        b(iron,45*s,18+i*20,0,5,18,86);
        b(0x4d536a,0,18+i*20,-45,86,18,5);
      }
      b(iron,36*s,45,45,19,74,8);
      b(0x9da4af,28*s,55,45,17,21,9);
      b(0x986043,45*s,47,0,7,6,91);
    }
    b(0x444357,0,5,0,98,10,98);b(iron,0,76,45,69,18,7);
    b(iron,0,14,45,78,10,8);b(0x965a36,0,60,46,18,21,8);
    b(ink,0,89,0,98,9,98);b(0x969498,0,96,0,95,8,95);
    b(ink,0,100,0,56,2,56);
    for(let i=-2;i<=2;i++){
      b(iron,i*10,101,0,4,2,54);
      const h=[14,23,32,16,20][i+2];
      l(0xff410f,i*9,19+h/2,45,9,h,3);
      l(0xffb42a,i*9,19+h*.27,47,8,h*.54,2);
    }
    b(leather,0,21,48,54,4,3);
  }
  function altar(b,l){
    b(ink,0,8,0,91,16,91);b(0x5e387c,0,34,0,75,46,75);
    b(gold,0,16,0,84,4,84);b(gold,0,54,0,87,4,87);
    b(ink,0,63,0,96,13,96);b(0x8a3e86,0,70,0,85,3,85);
    for(const s of sides){
      for(const d of sides)b(0x342946,s*37,35,d*37,11,35,11);
      b(gold,0,35,s*39,19,19,5,.785);l(0xda71ff,0,35,s*42,12,12,4,.785);
      b(0x733045,s*16,79,0,35,5,46,0,0,s*.06);
      b(cream,s*15,83,0,30,5,41,s*.17);
      for(let j=-1;j<=1;j++)b(wood,s*16,86,j*8,18,1,2,s*.17);
    }
    l(0xd450ff,0,110,0,17,17,16,.785,0,.45);
    for(const s of sides)l(0xffe195,s*18,110+s*4,0,4,4,4,.785);
  }
  function trophy(b,l){
    b(ink,0,7,0,74,14,71);b(gold,0,14,0,68,4,64);
    b(0x193b59,0,36,0,29,38,26);b(ink,0,60,5,35,25,32);
    b(0x205070,0,54,26,25,12,16);
    b(gold,0,37,14,16,16,4,.785);l(light,0,37,17,10,10,4,.785);
    for(const s of sides){
      b(gold,s*12,75,-2,6,17,7,-s*.26);l(light,s*10,62,22,7,4,3,s*.2);
      b(0x1465a2,s*23,43,0,8,37,9,-s*.72);
      for(let i=0;i<3;i++)b(i===2?light:0x42bcdf,s*(28+6*i),49+4*i,-5,6,32-4*i,9,-s*.26);
    }
  }
  function farm(b,l,stage){
    b(0x56332a,0,4,0,96,8,96);
    for(let i=-1;i<=1;i++){
      b(0x815032,i*30,9,0,23,5,93);
      for(let j=-1;j<=1;j++){
        const x=30*i,z=j*29+i*4,h=[12,30,46][stage]+((i+2*j+3)%3)*3;
        const stem=[0x70bc46,0x98b639,0xd89c32][stage];
        b(stem,x,10+h/2,z,4,h,4);
        for(const s of sides){
          b(stage===2?0xe1b345:0x4b962c,x+s*5,10+h*.45,z,4,h*.67,6,-s*.64);
          if(stage===2)b(s<0?0xffcf4e:0xf9ab20,x+s*3,10+h+s*3,z,6,17,8,-s*.25);
        }
        if(stage===2)b(0xffed88,x,22+h,z,4,11,4);
      }
    }
  }
  // 静止した設置物は同じ型の形状と材質を共用。探索用の宝箱は開封時に個別解放する。
  const designs={chest,bed,trophy,altar,furnace,farm};
  // 家具5種と畑3段階の最大8組。個々の撤去・収穫では解放せず、次の設置で再利用する。
  const cache=new Map();
  function prop(kind,variant=0){
    const key=kind+variant;
    const root=new THREE.Group();
    if(cache.has(key)){
      const src=cache.get(key);
      root.add(new THREE.Mesh(src.geometry,src.material));
    }else{
      const mesh=part(root,0,0,0,(b,l)=>designs[kind](b,l,variant));
      if(kind==='chest'&&variant)root.scale.setScalar(.84);
      else cache.set(key,{geometry:mesh.geometry,material:mesh.material});
    }
    return root;
  }
  return {person,prop};
})();
