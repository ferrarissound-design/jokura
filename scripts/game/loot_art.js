// 戦利品は同種で形状と材質を共有。各個体で持つのは位置・回転と拾得情報だけ。
const LootArt=(()=>{
  const cache=new Map(),gold=0xffb738,sun=0xffeb8b,ink=0x25233c,steel=0x59627a,white=0xfff9e8;
  const blocks={grass:0,stone:1,sand:2,wood:3,brick:4,ice:19,obsidian:20,clay:24,glass:25,woolBlock:26};
  function block(kind){
    const ti=blocks[kind],src=blockMats[ti];
    function surface(m,i){
      const map=ti===0&&i===2?_T.grassTop:m.map;
      return new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.85,transparent:ti===25,opacity:ti===25?.8:1});
    }
    const mat=Array.isArray(src)?src.map(surface):surface(src);
    const mesh=new THREE.Mesh(boxGeo,mat);
    mesh.scale.setScalar(.34);
    return mesh;
  }
  function draw(kind,b,l){
    const red=0xe9334d,mint=0x48edff;
    if(kind==='hp'||kind==='juice'){
      b(0xcdefff,0,-2,0,12,12,9);b(0x90b9d3,0,-8,0,9,2,7);
      b(0xc2ecff,0,5,0,6,4,6);b(gold,0,7,0,9,2,8);b(0x994730,0,9,0,5,3,5);
      l(kind==='hp'?red:0x54cf56,0,-3,0,13,8,10);
      for(const s of [-1,1]){
        b(white,0,-3,s*5,7,2,1);b(white,0,-3,s*5,2,6,1);
      }
      b(white,-4,2,0,2,3,10);
    }else if(kind==='score'){
      b(0xbb5f29,0,0,0,13,13,6,Math.PI/4);
      b(gold,0,0,0,11,11,7,Math.PI/4);
      l(sun,0,0,0,4,18,8);l(sun,0,0,0,18,4,8);l(white,0,0,0,5,5,9,Math.PI/4);
    }else if(kind==='egg'){
      b(0xebbd80,0,-6,0,9,3,9);b(0xffe3b4,0,-1,0,13,9,13);
      b(white,0,5,0,10,4,10);b(white,0,8,0,6,2,6);b(0xdf9d6b,2,-2,6.5,3,3,1);
    }else if(kind==='diamond'||kind==='crystal'){
      const purple=kind==='crystal';
      for(let i=0;i<5;i++){
        const w=[4,9,13,16,11][i];
        b((purple?[0x6137c4,0x8548dd,0xac58ff,0xe097ff,0xf3d1ff]:[0x1165ad,0x0087c2,0x08c9e1,0x48f3ff,0xc6ffff])[i],0,i*3-6,0,w,3,w,0,0,i*.09);
      }
      l(white,-4,4,8,2,3,1);
    }else if(kind==='dragonCore'||kind==='judgmentCore'){
      const dragon=kind==='dragonCore';
      b(ink,0,0,0,14,14,9,Math.PI/4);b(dragon?0x2964c1:gold,0,0,0,11,11,10,Math.PI/4);
      l(dragon?mint:0xff8742,0,0,0,8,8,11,Math.PI/4);l(white,0,0,0,3,5,12);
      for(const s of [-1,1])b(gold,9*s,3,0,3,10,4,-s*.47);
    }else if(kind==='ironOre'||kind==='ironIngot'){
      const ore=kind==='ironOre';
      b(ore?steel:0xa7b1ce,0,-2,0,16,ore?11:7,11);
      b(ore?ink:0xe3f1ff,0,3,0,13,4,9);
      if(ore)for(const [x,y,z,w] of [[-4,1,5,5],[3,-3,5,4],[3,5,0,7],[-5,5,-2,4]]){
        b(0xcf6837,x,y,z,w,w,w);b(0xffbe72,x,y+w*.4,z,w+.3,2,w+.3);
      }
    }else if(kind==='mushroom'){
      b(white,0,-4,0,6,10,6);b(red,0,2,0,17,5,17);b(0xff6251,0,6,0,11,4,11);
      for(const s of [-1,1])b(white,s*4,3,8,3,3,2);
    }else if(kind==='cactus'){
      b(0x18935c,0,0,0,7,18,7);b(0x8dd34b,-1,0,3.5,2,17,1);
      for(const s of [-1,1]){b(0x1b995b,s*6,s*2-3,0,6,4,5);b(0x51bb4c,s*8,s*2,0,4,6,5);}
      b(0xff4772,0,10,0,5,3,5);
    }else if(kind==='slab'||kind==='stair'){
      b(steel,0,-4,0,16,8,16);b(0x9ca7b8,0,-1,0,16.2,2,16.2);
      if(kind==='stair'){b(steel,0,4,-4,16,8,8);b(0xb5c5cd,0,7,-4,16.2,2,8.2);}
    }else{
      b(0x966344,0,-3,0,5,15,5);b(ink,0,2,0,7,3,7);
      l(0xff791e,0,6,0,7,6,7);l(sun,0,10,0,4,5,4);
    }
  }
  function build(kind){
    if(Object.hasOwn(blocks,kind))return block(kind);
    if(['sword','hammer','bow','magic'].includes(kind)){
      const source=WeaponArt.make(kind);
      // 静止展示用のため関節の参照は複製しない。
      source.userData={};
      const box=new THREE.Box3().setFromObject(source);
      source.position.sub(box.getCenter(new THREE.Vector3()));
      const root=new THREE.Group();root.add(source);
      root.scale.setScalar(.64/box.getSize(new THREE.Vector3()).length());
      source.rotation.z=-.35;
      return root;
    }
    return VoxelArt.paint(null,(b,l)=>draw(kind,b,l),.023);
  }
  function make(kind){
    if(!cache.has(kind))cache.set(kind,build(kind));
    return cache.get(kind).clone();
  }
  return {make};
})();
