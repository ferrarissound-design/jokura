// 爆弾の造形。点滅する部分以外は一体のメッシュにまとめる。
const BombArt=(()=>{
  const navy=0x191c34,iron=0x374465,edge=0x647295,gold=0xf6aa38,sun=0xffdf78;
  const sides=[-1,1],diagonal=Math.PI/4;
  // 同じ意匠を四面にもたせ、落下中に回転しても識別できるようにする。
  function faces(draw){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
      draw((box,color,x,y,z,w,h,d,rz=0)=>box(color,x*c+z*s,y,z*c-x*s,w,h,d,rz,0,a));
    }
  }
  // 設置ブロックの台座は共有。センサーと導火線は同じ場所で交替する。
  let sensor,wick;
  function cap(proximity){
    if(proximity&&sensor)return sensor.clone();
    if(!proximity&&wick)return wick.clone();
    const mesh=VoxelArt.paint(null,(b,l)=>{
      b(navy,0,1,0,33,4,33);b(gold,0,4,0,26,4,26);
      if(proximity){
        b(iron,0,8,0,32,6,32);b(navy,0,13,0,26,6,26);
        l(0x00ebff,0,13,0,27,3,27);b(edge,0,17,0,23,3,23);
        b(0x9c193e,0,21,0,16,6,16);
        faces(f=>{
          f(b,iron,0,2,30,13,5,27);f(b,navy,0,3,42,19,7,9);
          f(l,0x28edff,0,7,42,13,2,5);
        });
      }else{
        b(iron,0,8,0,16,6,16);
        b(0x462335,0,14,0,7,9,7);b(0xd08440,3,19,0,7,8,7,-.65);
        b(0x442132,9,22,0,9,7,7,-.22);b(sun,14,23,0,4,6,6,-.22);
      }
    },.01);
    mesh.position.y=.5;
    if(proximity){
      const lamp=VoxelArt.paint(mesh,(b,l)=>{
        l(0xff1735,0,21,0,17,6,17);l(0xff8871,0,25,0,11,2,11);
      },.01);
      lamp.name='tntLamp';sensor=mesh;
    }else wick=mesh;
    return mesh.clone();
  }
  function crust(){
    const root=new THREE.Group();
    VoxelArt.paint(root,(b,l)=>{
      // 黒曜石の外殻、溶岩色の継ぎ目、段付きの先端。
      b(0x2b1d37,0,0,0,75,82,75);
      for(const y of [-32,32]){
        b(0x593248,0,y,0,81,12,81);
        l(0xff4818,0,y,0,83,6,83);
      }
      b(iron,0,44,0,66,9,66);b(navy,0,52,0,53,10,53);
      l(0xff7116,0,58,0,38,4,38);b(0x722137,0,61,0,26,4,26);
      l(0xffce3d,0,64,0,17,4,17);
      for(let i=0;i<3;i++){
        const w=67-16*i,y=-45-11*i;
        b(i===1?iron:navy,0,y,0,w,10,w);
        l(i===2?0xffba26:0xff5017,0,y-6,0,w-7,3,w-7);
      }
      faces(f=>{
        for(const s of sides){
          f(b,navy,32*s,0,38,12,83,8);
          f(b,edge,32*s,0,42,6,72,2);
          for(const y of [-32,32])f(b,gold,32*s,y,44,7,7,3);
          f(b,0x964028,19*s,0,38,4,43,3);
        }
        // 下向きの紋と尾翼
        for(const y of [-9,11])for(const s of sides)
          f(l,y>0?0xff6820:0xffb523,7*s,y,39,21,7,5,s*.65);
        f(b,iron,0,48,43,10,31,26);f(b,navy,0,59,55,12,36,14);
        f(b,0xc54421,0,68,55,13,12,15);f(l,0xff9918,0,77,55,13,6,15);
      });
    },.01);
    const core=VoxelArt.paint(root,(b,l)=>{
      l(0xff8b16,0,-77,0,24,11,24);l(0xffeb82,0,-86,0,13,9,13);
    },.01);
    core.material.transparent=true;
    return {root,core};
  }
  function tsar(){
    const root=new THREE.Group();
    const ivory=0xfff4da,steel=0xb5c6d9,red=0xb22040;
    VoxelArt.paint(root,(b,l)=>{
      // 白磁の装甲と金の縁。角を落とした八角形の胴体。
      function band(color,y,w,h){
        b(color,0,y,0,w,h,w*.71);b(color,0,y,0,w*.71,h,w);
        for(const x of sides)for(const z of sides)b(color,x*w*.377,y,z*w*.377,w*.17,h,w*.17);
      }
      band(ivory,0,104,117);
      for(const s of sides){
        band(steel,s*52,107,9);band(navy,s*61,110,12);band(gold,s*69,106,5);
      }
      band(iron,-78,92,14);band(navy,-91,74,14);
      band(red,-101,57,7);band(navy,-111,41,14);
      band(iron,80,88,17);band(navy,96,72,16);band(gold,106,56,5);
      band(iron,114,41,11);band(red,121,25,6);
      faces(f=>{
        for(const s of sides){
          f(b,steel,s*32,0,52,4,96,2);
          for(const y of [-61,61])f(b,sun,s*30,y,56,5,5,3);
          f(b,red,0,36*s,53,23,5,3);
        }
        // 四面に北極星の徽章
        f(b,gold,0,0,53,35,35,4,diagonal);
        f(b,navy,0,0,56,29,29,3,diagonal);
        f(b,sun,0,0,58,6,32,3);f(b,sun,0,0,58,30,6,3);
        f(l,0xff452c,0,0,60,11,11,3,diagonal);
        f(b,iron,0,86,56,11,40,40);f(b,navy,0,106,76,14,62,21);
        f(b,red,0,124,76,15,14,22);f(b,gold,0,135,76,15,7,22);
        f(b,edge,0,87,87,6,16,3);
      });
    },.01);
    const warn=VoxelArt.paint(root,(b,l)=>{
      faces(f=>f(l,0xff1529,0,60,56,48,8,4));
      l(0xff3822,0,126,0,18,5,18);
    },.01);
    warn.visible=false;
    const nose=VoxelArt.paint(root,(b,l)=>{
      l(0xff1a25,0,-121,0,28,8,28);l(0xff9060,0,-128,0,16,6,16);
    },.01);
    nose.material.transparent=true;
    return {root,warn,nose};
  }
  return {cap,crust,tsar};
})();

// 球体の代わりに色の異なる塊を重ねる。形状は初回の一度だけ作り、
// 爆発ごとの拡大とフェードにはそれぞれのメッシュと材質を使う。
const BlastArt=(()=>{
  const cache=new Map();
  function circle(n,fn){
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      fn(Math.cos(a),Math.sin(a),i);
    }
  }
  const shapes={
    fire(b){
      b(0xffde69,0,0,0,1.25,1.32,1.25);
      circle(11,(x,z,i)=>{
        const h=.58+.14*(i%4);
        b(i%2?0xff6721:0xff9b23,x*.68,.04*(i%3),z*.68,.53,h,.54,0,0,i*.58);
        b(i%2?0xffc439:0xfff6a4,x*.63,h*.57,z*.63,.42,.31,.42);
        b(0xffe78b,x*1.12,h*.9,z*1.12,.12,.24,.12,-x*.6,z*.6);
      });
      b(0xfff8cb,0,.68,0,.83,.48,.83);
    },
    plume(b){
      circle(9,(x,z,i)=>{
        const h=.6+(i%4)*.31;
        b(i%2?0xff5219:0xffae24,x*.46,h*.46,z*.46,.27,h,.27,-x*.4,z*.4);
        b(0xffed95,x*.87,h*1.2,z*.87,.11,.23,.11,-x*.4,z*.4);
      });
      b(0xffdc4a,0,.44,0,.72,1.18,.72);b(0xffffca,0,1.11,0,.39,.38,.39);
    },
    smoke(b){
      for(let i=0;i<4;i++){
        const w=1.4-i*.21;
        b(i%2?0x534255:0x372e40,0,(i-1.5)*.25,0,w,.35,w,0,0,i*.48);
      }
      circle(8,(x,z,i)=>b(i%2?0x7a5b58:0x534255,x*.65,.34*(i%3-1),z*.65,.52,.54,.52));
    },
    cloud(b){
      b(0x594358,0,.08,0,1.33,1.32,1.33);
      circle(14,(x,z,i)=>{
        const h=(i%3)*.15;
        b(i%2?0xa14738:0xff6e21,x*.68,-.55+h,z*.68,.48,.63,.46);
        b(i%2?0x463645:0x635064,x*.74,h,z*.74,.53,.94,.53);
        b(i%2?0x997075:0x826775,x*.62,.48+h,z*.62,.49,.64,.49);
      });
      b(0xae8382,0,.89,0,.9,.47,.9);
    },
    column(b){
      for(let i=0;i<9;i++){
        const w=1.06+Math.abs(i-4)*.21;
        b(i%2?0x69424a:0x4a3542,0,(i-4)/9,0,w,.16,w,0,0,i*.47);
      }
      circle(9,(x,z,i)=>b(i%3?0xff712a:0xffb139,x*.73,(i-4)/12,z*.73,.37,.17,.39));
    }
  };
  function mesh(kind){
    if(!cache.has(kind))cache.set(kind,VoxelArt.geometry(shapes[kind]));
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
    return new THREE.Mesh(cache.get(kind),mat);
  }
  return {mesh};
})();
