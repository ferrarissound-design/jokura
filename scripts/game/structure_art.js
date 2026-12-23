// 特殊生成の意匠。IDは保存済みの建材にも使うので、メニューの並びに依存させない。
// 通常の立方体のみ meta の上位ビットに記録。階段、半ブロック、液体には触れない。
const StructureArt=(()=>{
  // ID, 石材、陰石、深層岩、屋根、金具、光源、葉、木
  const styles={
    sageGarden:             [1,0x999880,0x697875,0x525553,0xb9503f,0xf4bc69,0xffbd77,0x649349,0x683833],
    pleiadesWatchtower:     [2,0xc0cfde,0x6180ac,0x313769,0x294885,0xf4c461,0xa3edff,0x3c998e,0x46355b],
    skyTemple:              [3,0xffe5bc,0x918993,0x554861,0x16858a,0xffbb47,0x65fff4,0x4fb579,0x934832],
    worldTree:              [4,0x948b8f,0x50617d,0x352945,0xb26a3e,0xffc369,0xffeb82,0x18ac94,0x663650],
    sleepingStoneGod:       [5,0xb0a081,0x958777,0x473c46,0x7b5f4f,0xd6ab5c,0xff763e,0x7f8837,0x634338],
    invertedCastle:         [6,0x825e9e,0x493866,0x302445,0x8f2251,0xce7897,0xff42a4,0xa62c68,0x431a41],
    frozenTimeVillage:      [7,0xe7c89c,0x988790,0x47445b,0xab463b,0xf9c377,0x6cffff,0x81a64e,0x744036],
    sealedUndergroundCity:  [8,0x887878,0x5c555d,0x403448,0x8a3b3b,0xeea446,0xff9241,0x9a623f,0x613836],
    collapsingSkyCity:      [9,0xe7effa,0x9ca9c8,0x455790,0x277bc6,0xffbe51,0x50fbff,0x78c689,0x654456],
    sunkenRoyalCity:       [10,0x82bfbb,0x48878e,0x234668,0x23668a,0xf29a67,0x49ffdc,0xdb658c,0x75444c],
    homestead:              [12,0xf4dda8,0x93877d,0x574964,0xbd4828,0xf4b959,0xffcd6c,0x72b457,0x79402b],
    proceduralDungeon:     [11,0x797081,0x534b69,0x333047,0x814462,0xdcb277,0xca75ff,0x498874,0x5b3736],
  };
  const [garden]=styles.sageGarden,[tower]=styles.pleiadesWatchtower,[temple]=styles.skyTemple;
  const [tree]=styles.worldTree,[god]=styles.sleepingStoneGod,[castle]=styles.invertedCastle;
  const [village]=styles.frozenTimeVillage,[city]=styles.sealedUndergroundCity,[dungeon]=styles.proceduralDungeon;
  const palettes=new Map(Object.values(styles).map(row=>[row[0],row]));
  const masonry=new Set([1,3,4,6,DEEP_STONE,OBSIDIAN_BLOCK,CRYSTAL_BLOCK,DIAMOND_ORE,LEAF_BLOCK,WOOL_BLOCK,CLAY_BLOCK]);
  let current=0;
  function build(name,draw){
    // 各生成フェーズの同期処理中だけ有効。次フレームのプレイヤー建築に混ぜない。
    const old=current;
    try{current=styles[name][0];return draw();}finally{current=old;}
  }
  function tag(ti,meta){
    if(!current||!masonry.has(ti))return meta;
    return (current<<2)|(meta&3);
  }

  // 4×4 のアトラス。各16pxタイルの周囲を同色で8px延長してミップの色漏れを防ぐ。
  // 発光マスクも共用し、模様が増えてもチャンク内の同じ建物は一括描画する。
  const materials=new Map();
  const uv=Array.from({length:16},(_,i)=>_FACE_UV.map(([u,v])=>[
    ((i%4)*32+8+16*u)/128,1-((i>>2)*32+8+16*(1-v))/128
  ]));
  function atlas(p){
    const [id,stone,shade,deep,roof,gold,light,leaf,wood]=p;
    const rng=_rng(2849+id);
    const layers=[0,1].map(()=>{
      const c=document.createElement('canvas');c.width=c.height=128;
      return c.getContext('2d');
    });
    const [paint,glow]=layers;
    glow.fillStyle='#000';glow.fillRect(0,0,128,128);
    function rect(c,x,y,w,h,s=0,lit=false){
      paint.fillStyle=_shade(c,s);paint.fillRect(x,y,w,h);
      glow.fillStyle=lit?paint.fillStyle:'#000';glow.fillRect(x,y,w,h);
    }
    function start(i,c){
      for(const ctx of layers)ctx.setTransform(1,0,0,1,(i%4)*32+8,(i>>2)*32+8);
      rect(c,0,0,16,16);
      for(let n=0;n<60;n++)rect(c,rng()*15|0,rng()*16|0,1+(rng()*2|0),1,(rng()-.55)*.19);
    }
    function bevel(c,x,y,w,h){
      rect(c,x,y,w,1,.19);rect(c,x,y+1,1,h-1,.09);
      rect(c,x+w-1,y+1,1,h-1,-.22);rect(c,x,y+h-1,w,1,-.35);
    }
    function gem(c,r,lit){
      for(let y=-r;y<=r;y++){
        const w=r-Math.abs(y);
        rect(c,7-w,7+y,2*w+2,1,y<0 ? .18 : -.16,lit);
      }
    }
    // 切石、段積みの壁、深層岩と石畳
    for(const [i,c] of [stone,shade,deep,stone].entries()){
      start(i,c);
      if(i===3){
        for(const x of [0,8])for(const y of [0,8])bevel(c,x,y,8,8);
      }else if(i===1||i===2){
        bevel(c,0,0,16,8);bevel(c,0,8,8,8);bevel(c,8,8,8,8);
      }else bevel(c,0,0,16,16);
    }
    // 重ね瓦と軒先の金具
    start(4,roof);
    for(const y of [0,8])for(const x of [0,4,8,12])bevel(roof,x,y,4,8);
    rect(gold,0,14,16,1);rect(deep,0,15,16,1);
    start(5,deep);
    for(const y of [1,12]){rect(gold,0,y,16,3,-.2);rect(gold,0,y,16,1,.3);}
    gem(gold,5);gem(deep,3);gem(light,1,true);
    // 縦溝を彫った柱と、光を閉じ込めた菱形の封印
    start(6,stone);
    for(const x of [1,6,11]){rect(stone,x,0,3,16,-.26);rect(stone,x+3,0,1,16,.22);}
    start(7,deep);bevel(gold,0,0,16,16);gem(gold,6);gem(deep,5);gem(light,3,true);
    rect(0xffffff,7,4,1,6,0,true);
    // 繊維に沿って割れた樹皮、葉の房、小花
    start(8,wood);
    for(let n=0;n<31;n++){
      const y=rng()*16|0;
      rect(wood,rng()*15|0,y,2,Math.min(16-y,3+(rng()*8|0)),rng()*.41-.25);
    }
    for(const [i,c] of [[9,leaf],[10,id===garden?0xff99ad:id===tree?0x6de3aa:leaf]]){
      start(i,c);
      for(let n=0;n<38;n++){
        const x=rng()*14|0,y=rng()*14|0;
        rect(c,x,y,3,3,-.27);rect(c,x,y,3,2,rng()*.49-.18);
      }
      if(i===10)for(const [x,y] of [[4,3],[9,10],[13,5]]){
        rect(light,x-1,y,3,1,.25,true);rect(light,x,y-1,1,3,.25,true);
        rect(gold,x,y,1,1);
      }
    }
    // 地層、風化した骨、水晶の劈開、星の入った黒曜石、漆喰
    for(const [i,c] of [[11,shade],[12,id===god?0xe5d8b4:stone],[15,id===village?0xffebc6:stone]]){
      start(i,c);
      for(let j=0;j<5;j++)rect(c,rng()*9|0,rng()*16|0,3+(rng()*5|0),1,-.13);
      if(i===12)for(let j=0;j<8;j++)rect(c,3+(j>>1),j,1,1,-.29);
    }
    start(13,light);
    for(let j=0;j<16;j++){
      rect(light,j,0,1,16-j,-.34);rect(light,j,15-j,1,1,.5,true);
      if(j<10)rect(light,j,10-j,1,4,.04,true);
      rect(light,j,15,1,1,-.36);
    }
    start(14,deep);bevel(deep,0,0,16,16);
    for(const s of [2,12]){rect(gold,s,2,2,2);rect(gold,s,12,2,2);}
    rect(light,7,3,2,10,-.1,true);rect(light,4,7,8,2,0,true);
    const maps=layers.map(ctx=>{
      const raw=ctx.getImageData(0,0,128,128),d=raw.data;
      const edge=a=>a-(a%32)+Math.max(8,Math.min(23,a%32));
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const src=4*(128*edge(y)+edge(x));
        d.copyWithin(4*(128*y+x),src,src+4);
      }
      ctx.putImageData(raw,0,0);
      const t=new THREE.CanvasTexture(ctx.canvas);
      t.encoding=THREE.sRGBEncoding;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestMipmapLinearFilter;
      return t;
    });
    return smat(maps[0],{emissiveMap:maps[1],emissive:0xffffff,emissiveIntensity:1.3});
  }
  function material(id){
    if(!materials.has(id))materials.set(id,atlas(palettes.get(id)));
    return materials.get(id);
  }
  function face(id,ti,x,y,z,f,variant){
    const side=f!==2&&f!==3;
    if(ti===LEAF_BLOCK){
      const flowers=variant===1||rand3(x,y,z,810)<(id===tree ? .19 : .045);
      return uv[flowers?10:9];
    }
    if(id===styles.homestead[0]&&ti===3)return uv[[8,15,5,0][variant]];
    if(ti===3)return uv[variant===1?4:8];
    if(ti===CRYSTAL_BLOCK)return uv[7];
    if(ti===DIAMOND_ORE)return uv[13];
    if(ti===OBSIDIAN_BLOCK)return uv[id===castle&&(x+y+z)%4!==0?2:14];
    if(id===god&&ti===WOOL_BLOCK)return uv[variant===2?7:variant===1?11:12];
    if(ti===WOOL_BLOCK||ti===CLAY_BLOCK)return uv[15];
    if(ti===4)return uv[id===village?1:4];
    if(id===garden||id===tree||id===god)return uv[ti===1?12:11];
    if(id===temple&&variant===0)return uv[11];
    if(variant===2)return uv[5];
    if(variant===3)return uv[side?6:0];
    if(f===2&&ti===1)return uv[3];
    if(side&&(id===tower||id===castle||id===city||id===dungeon)){
      if(y%7===0)return uv[5];
      if(ti===DEEP_STONE&&(x+z)%6===0&&y%4===1)return uv[14];
    }
    return uv[ti===DEEP_STONE?2:ti===6?1:0];
  }
  function styleOf(ti,meta){
    const id=meta>>2;
    return palettes.has(id)&&masonry.has(ti)?id:0;
  }
  return {build,tag,styleOf,material,face};
})();
