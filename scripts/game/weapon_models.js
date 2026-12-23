// 右手の装備。柄の中心を原点とし、1単位 = 0.01ブロックで造形する。
// ゲームの状態を参照せず、装備と属性が切り替わった時だけモデルを組み直す。
const WeaponArt=(()=>{
  const ink=0x19172d,steel=0x44536d,silver=0xacbfce,white=0xf0ffff;
  const gold=0xffbb43,pale=0xffe995,bronze=0xb06329,wood=0x844324,leather=0x422435;
  const navy=0x133161,blue=0x1463a7,cyan=0x32e2ff,mint=0xb5fffa,purple=0xa148dc;
  const fire=0xff5311,ice=0x51caff,sides=[-1,1];

  function jewel(b,l,x,y,z,r,color){
    for(const d of sides){
      b(ink,x,y,z*d,r*1.48,r*1.48,1.4,.785);
      b(gold,x,y,(z+.64)*d,r*1.23,r*1.23,1,.785);
      l(color,x,y,(z+1.2)*d,r*.87,r*.87,.9,.785);
      l(white,x-r*.14,y+r*.19,(z+1.7)*d,r*.23,r*.23,.3,.785);
    }
  }
  function grip(b,metal,length=20){
    b(leather,0,0,0,4.1,length,4.1);
    for(let i=-3;i<=3;i++)b(i%2?0xa55937:0x75402d,0,i*2.35,0,4.49,1.56,4.5,-.14);
    for(const d of sides)b(metal,0,d*length*.46,0,5.57,1.88,5.44);
    b(ink,0,-length*.5-1.1,0,5.37,2.48,5.35);
    b(metal,0,-length*.5-2.77,0,4.2,1.2,4.17);
  }
  function element(side,fireOn,iceOn,fallback){
    if(fireOn&&iceOn)return side<0?fire:ice;
    return fireOn?fire:iceOn?ice:fallback;
  }
  function sword(b,l,kind,flame,frost){
    const diamond=kind==='diamondSword',iron=kind==='ironSword';
    const band=diamond?gold:iron?silver:bronze;
    const edge=diamond?mint:iron?white:0xf3b55b;
    const base=diamond?blue:iron?0x8593a9:0xb5682f;
    const spine=diamond?navy:iron?steel:wood;
    const w=diamond?10:iron?8.4:7.4,h=diamond?44:iron?41:36;
    grip(b,band);
    // 片側に明るい刃、反対側に深い色を置き、切っ先まで段階的に絞る。
    b(spine,0,10+h/2,0,w,h,2.56);
    for(const s of sides){
      b(s<0?base:edge,s*w*.254,10+h/2,0,w*.496,h,2.91);
      b(s<0?edge:base,s*w*.487,10+h/2,0,w*.16,h,2.27);
      for(let i=0;i<4;i++){
        const width=w*(.49-i*.12);
        b(s<0?base:edge,s*width/2,11+h+i*2,0,width,2.03,2.53);
      }
      b(spine,0,9+h*.46,s*1.57,w*.233,h*.91,.49);
      if(iron||diamond){
        for(let i=0;i<3;i++)b(edge,0,25+i*4,s*1.94,1.25,1.26,.38,.785);
      }else{
        for(let i=0;i<4;i++)b(0x975327,-1.9,16+i*7,s*1.53,.53,3+i,.21);
      }
      const rune=element(s,flame,frost,cyan);
      if(diamond||flame||frost)l(rune,s*w*.317,15+h*.45,0,.86,h*.83,3.18);
      // 交差する鍔と、ダイヤ剣だけの翼状の突起
      b(ink,s*5,10.2,0,10,4,4.1,s*.19);
      b(band,s*6,11.3,0,11,1.95,4.7,s*.19);
      b(band,s*11,diamond?14:11.8,0,2.6,diamond?7:3.1,4.31,-s*.289);
      if(diamond){
        b(navy,s*6,15,0,3.3,11,3.4,-s*.43);
        b(cyan,s*6.93,16.4,0,1.82,10.3,3.77,-s*.43);
        l(mint,s*9,21.5,0,1.31,2.41,2.59,-s*.43);
      }
    }
    b(band,0,12,0,8.16,6,5.24);
    if(diamond||iron)jewel(b,l,0,12,3.11,3.92,diamond?cyan:0xff7626);
    else b(pale,0,12,0,3.2,3.2,6,.785);
  }

  function hammer(b,l,diamond,flame,frost){
    const band=diamond?gold:bronze,cap=diamond?cyan:silver;
    grip(b,band);
    b(diamond?navy:wood,0,23,0,4.74,32,4.75);
    for(let i=0;i<3;i++)b(band,0,14+i*7,0,5.4,1.49,5.4);
    b(ink,0,31,0,7.6,5.7,7.51);
    b(band,0,33,0,9.4,2,8.8);
    b(diamond?blue:steel,0,41,0,29,15.5,13);
    b(ink,0,41,0,12,17,14);
    for(const s of sides){
      const rune=element(s,flame,frost,cyan);
      b(band,s*6.37,41,0,2.44,17.5,14.67);
      b(ink,s*13.7,41,0,3,17,14.4);
      b(cap,s*16,41,0,3.7,14.5,13.2);
      b(diamond?mint:0x8794a6,s*18.1,41,0,1.49,11.84,11.1);
      for(const d of sides){
        b(cap,s*10,41+d*5.49,0,4.68,1.39,13.5);
        b(pale,s*6.35,41+d*6,0,1.28,1.24,15.12);
      }
      if(diamond||flame||frost){
        l(rune,s*9.82,41,0,4.4,1.65,13.63);
        l(rune,s*15,41,0,.84,15.21,14.49);
        b(cap,s*10,50,0,3,5.1,6.1,-s*.35);
      }else b(0x8192a0,s*10,41,0,2.31,2.35,13.5,.785);
    }
    b(band,0,50,0,6.27,2.47,6.25);
    jewel(b,l,0,41,7.55,5.83,diamond?cyan:0xff8e2b);
  }

  // 弓はローカル -X に射出。装填時と飛翔時に同じ矢を使う。
  function arrow(b,l,mode,diamond){
    const hue=mode==='fire'?fire:mode==='ice'?ice:diamond?cyan:gold;
    b(diamond?blue:wood,0,0,0,43,1.32,1.32);
    b(pale,-17.8,0,0,3.4,2.05,2.1);
    for(let i=0;i<3;i++){
      const size=5.4-i*1.54;
      (diamond||mode!=='normal'?l:b)(i===2?white:hue,-20.5-i*2,0,0,2.12,size,size,.0);
    }
    for(const s of sides){
      b(hue,17,s*1.4,0,7,1.69,1.13,s*.24);
      b(hue,17,0,s*1.4,7,1.13,1.69,0,0,-s*.24);
      b(white,19,s*2.15,0,2,1.52,1.24);
    }
  }
  function bow(b,l,diamond){
    const band=diamond?gold:bronze;
    grip(b,band);
    for(const s of sides){
      b(diamond?blue:wood,-1.5,s*15,0,4.3,12,4.49,s*.28);
      b(diamond?navy:wood,-1.2,s*25,0,3.63,10,4.01,-s*.37);
      b(diamond?blue:wood,3.5,s*33,0,3,11.28,3.46,-s*.74);
      b(band,8.15,s*37.5,0,5.5,2.99,3.57,-s*.35);
      b(band,-3,s*20,0,5.05,2.41,5);
      b(diamond?mint:0xf8ca78,-3.92,s*15,0,1.13,11.5,3.03,s*.27);
      if(diamond){
        l(cyan,-3.53,s*25,0,1.19,10.99,3.12,-s*.36);
        b(mint,-6,s*22,0,2.68,9,2.77,-s*.04);
        jewel(b,l,-3,s*19,2.66,2.84,cyan);
      }
    }
  }
  function staff(b,l,diamond,flame,frost){
    const tint=diamond?cyan:0xed58ff;
    grip(b,gold);
    b(diamond?navy:0x4f275f,0,22,0,4.02,30,4.02);
    for(const s of sides){
      l(element(s,flame,frost,tint),s*1.41,21,0,.55,20,4.19);
      b(gold,0,22+s*8,0,5.3,2.2,5.56);
    }
    b(gold,0,33,0,8.21,3.92,7.11);
    if(diamond){
      for(const s of sides){
        b(blue,s*5,37,0,4,13,4.1,-s*.78);
        b(gold,s*10,45,0,3.11,13,4.1,-s*.12);
        for(let i=0;i<3;i++){
          b(i===2?mint:cyan,s*(13+i*2.59),43+i*3,0,2.8,11-i*1.7,3.1,-s*.32);
        }
        l(white,s*10.9,53,0,2.22,3.1,2.29,.785);
      }
    }else{
      // 三日月と星。開いた側を右上へ向ける。
      for(let i=0;i<=10;i++){
        const a=1.52+i*.415;
        const size=1.47+4.53*Math.sin(i*.314);
        b(i%2?gold:0xffda69,Math.cos(a)*10.58,45+Math.sin(a)*10.58,0,4.66,size,4,a+1.57);
      }
      l(pale,9,54,0,1.61,7,1.87);
      l(pale,9,54,0,6.44,1.62,1.93);
      jewel(b,l,0,33,3.79,3.12,tint);
    }
  }
  function crystal(b,l,diamond){
    const color=diamond?cyan:0xe255ff;
    const shade=diamond?blue:purple;
    for(const d of sides){
      b(shade,0,0,0,6.43,6.43,6.43,.785,0,d*.785);
      l(color,0,0,d*3.11,5.9,5.9,2.31,.785);
      l(white,0,0,d*4.18,2.24,2.24,.66,.785);
      b(color,0,d*4.64,0,3.38,3.39,3.36,.785);
    }
  }
  function make(kind,flame=false,frost=false,mode='normal'){
    const root=new THREE.Group(),diamond=kind.startsWith('diamond');
    const bowKind=kind==='bow'||kind==='diamondBow';
    const parts=root.userData;
    parts.kind=kind;
    VoxelArt.paint(root,(b,l)=>{
      if(bowKind)bow(b,l,diamond);
      else if(kind==='magic'||kind==='diamondStaff')staff(b,l,diamond,flame,frost);
      else if(kind==='hammer'||kind==='diamondHammer')hammer(b,l,diamond,flame,frost);
      else if(kind==='fist'){
        // 指先は開けたまま、手袋に革の甲当てを重ねる。
        b(leather,0,0,0,13.8,2.4,9.1);
        for(let i=0;i<4;i++){
          b(i%2?bronze:gold,i*3.22-4.83,.87,-3.16,2.91,2.67,3.27);
        }
        for(const s of sides){
          b(bronze,s*5.95,.94,.62,1.15,1.08,7);
          if(flame||frost)l(element(s,flame,frost,gold),s*3.62,1.41,.76,.92,.67,4.24);
        }
        b(ink,0,1.44,.99,4.72,.82,4.72,0,0,.785);
        l(0x37ceaf,0,2,.99,3.25,.63,3.25,0,0,.785);
      }else sword(b,l,kind,flame,frost);
    },.01);
    if(bowKind){
      parts.strings=sides.map(()=>VoxelArt.paint(root,(b,l)=>l(diamond?mint:0xffdc99,0,0,0,.006,1,.006)));
      if(mode!=='empty')parts.arrow=VoxelArt.paint(root,(b,l)=>arrow(b,l,mode,diamond),.01);
    }
    if(kind==='magic'||kind==='diamondStaff'){
      parts.gem=VoxelArt.paint(root,(b,l)=>crystal(b,l,diamond),.01);
      parts.gem.position.y=.46;
    }
    animate(root,0,0);
    return root;
  }
  function animate(root,time,swing){
    const {strings,arrow,gem}=root.userData;
    if(strings){
      const pull=arrow ? .068 : 0;
      const x=.092+pull*(1-swing);
      for(let i=0;i<2;i++){
        const half=strings[i],sign=sides[i];
        const notch=arrow ? .072 : 0;
        const length=.376-sign*notch;
        half.position.set((x+.092)*.5,(.376*sign+notch)*.5,0);
        half.scale.y=Math.hypot(length,x-.092);
        half.rotation.z=sign*Math.atan2(x-.092,length);
      }
      if(arrow){
        arrow.visible=swing<.22;
        arrow.position.set(x-.216,.072,.023);
      }
    }
    if(gem){
      gem.position.y=.462+.01*Math.sin(time*2.7)+.019*swing;
      gem.rotation.y=time*1.42;
      gem.scale.setScalar(1+.046*Math.sin(time*3.1)+swing*.18);
    }
  }

  // 手前のごく狭い深度範囲に収めて、壁際でも武器自身の前後関係を維持。
  function firstPerson(root){
    if(root.userData.kind!=='fist'){
      // 包み込む指と親指も柄と一緒に回し、振り下ろし中も握りを保つ。
      VoxelArt.paint(root,b=>{
        b(leather,1,0,2.8,8.6,10,2.86);
        for(let i=0;i<4;i++){
          b(i===3?0xce7940:0xa25531,.83,i*2.42-3.63,3.52,8.04,2.18,2.33);
          b(0xe89a54,-2.55,i*2.42-3.63,3.23,1.59,2.19,2.91);
        }
        b(0xc37241,4.2,2.1,4.38,3.47,6.41,2.44,.47);
      },.01);
    }
    root.traverse(m=>{
      if(!m.isMesh)return;
      m.renderOrder=1001;
      m.frustumCulled=false;
      m.material.fog=false;
      const light=m.material.onBeforeCompile;
      m.material.onBeforeCompile=shader=>{
        light(shader);
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
          #include <project_vertex>
          gl_Position.z=-gl_Position.w+.02*(gl_Position.z+gl_Position.w);
        `);
      };
    });
  }

  // 飛翔中は種類ごとにジオメトリを共用。既存の消滅処理で個体のマテリアルだけを解放。
  const shots=new Map();
  function projectile(mode,diamond){
    const key=mode+(diamond?'D':'');
    if(!shots.has(key)){
      const mesh=VoxelArt.paint(new THREE.Group(),(b,l)=>{
        if(mode==='orb'){
          crystal(b,l,true);
          for(const s of sides){
            l(mint,s*6,0,0,2.8,2.8,2.8,.785);
            l(cyan,0,s*6,0,2.8,2.8,2.8,.785);
          }
        }else arrow(b,l,mode,diamond);
      },mode==='orb' ? .026 : .011);
      if(mode!=='orb')mesh.geometry.rotateY(Math.PI/2);
      shots.set(key,mesh);
    }
    const src=shots.get(key);
    const mat=src.material.clone();
    mat.onBeforeCompile=src.material.onBeforeCompile;
    return new THREE.Mesh(src.geometry,mat);
  }
  return {make,animate,firstPerson,projectile};
})();
