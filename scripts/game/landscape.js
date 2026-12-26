// 地形描画専用。voxel / セーブデータは変更しない。
// 再コンパイル（影の切替・松明の追加）後も同じ uniform を参照する。
const landscapeTime={value:0};
const landscapeLight={value:new THREE.Vector3()};
const sunScatter={value:new THREE.Vector3()};
const waterSky={
  uClock:landscapeTime,
  uWaterHorizon:{value:new THREE.Color()},
  uWaterLight:landscapeLight,
  uWaterSun:{value:new THREE.Color()}
};
function updateLandscape(now){
  landscapeTime.value=now*.001;
  const outside=skyMesh.visible&&currentDimension!=='endZone';
  waterSky.uWaterHorizon.value.copy(scene.fog.color).convertSRGBToLinear().multiplyScalar(outside?.8:.095);
  waterSky.uWaterLight.value.subVectors(sun.position,sun.target.position).normalize();
  const light=outside?sun.intensity:0;
  waterSky.uWaterSun.value.copy(sun.color).multiplyScalar(light);
  const dusk=1-THREE.MathUtils.smoothstep(landscapeLight.value.y,.1,.64);
  sunScatter.value.set(.095+.86*dusk,.08+.24*dusk,.055+.09*dusk).multiplyScalar(light);
}

// 低い太陽を向いた時の光の散乱。頂点単位で距離と方向から近似する。
function compileLandscape(sh){
  sh.uniforms.uKeyDir=landscapeLight;
  sh.uniforms.uScatter=sunScatter;
  sh.vertexShader=`
    uniform vec3 uKeyDir,uScatter;
    varying vec3 vAir;
  `+sh.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec3 ray=(modelMatrix*vec4(transformed,1.)).xyz-cameraPosition;
    float range=max(length(ray),.001);
    float toward=max(dot(ray/range,uKeyDir),0.);
    float falloff=1.-exp(-range*.038);
    vAir=falloff*(uScatter*(.09+.54*pow(toward,7.)+.75*pow(toward,48.)));
  `);
  sh.fragmentShader='varying vec3 vAir;\n'+sh.fragmentShader.replace('#include <fog_fragment>',`
    gl_FragColor.rgb+=vAir*(1.-gl_FragColor.rgb);
    #include <fog_fragment>
  `);
}

// 水中の面を省き、最上段だけを 2/16 下げる。UV は波の重みと岸のマスク。
function emitWater(b,x,y,z){
  const surface=voxels[vKey(x,y+1,z)]?.ti!==WATER_BLOCK;
  for(let f=0;f<6;f++){
    const {n,c,shade}=FACE_DEF[f];
    const xx=x+n[0],yy=y+n[1],zz=z+n[2];
    if(voxels[vKey(xx,yy,zz)]?.ti===WATER_BLOCK||_aoOccluder(xx,yy,zz))continue;
    const vi=b.pos.length/3;
    for(const [dx,dy,dz] of c){
      const wave=surface&&dy;
      const shore=wave&&(_aoOccluder(x+dx*2-1,y,z)||_aoOccluder(x,y,z+dz*2-1));
      b.pos.push(x+dx,y+dy-(wave?.125:0),z+dz);
      b.nrm.push(...n);
      b.uv.push(+wave,+shore);
      b.col.push(shade,shade,shade);
    }
    b.idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3);
  }
}
function attachWater(rec,b){
  if(!b.idx.length)return;
  const geo=new THREE.BufferGeometry();
  for(const [key,data,size] of [['position',b.pos,3],['normal',b.nrm,3],['uv',b.uv,2],['color',b.col,3]]){
    geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size));
  }
  geo.setIndex(b.idx);
  const mesh=new THREE.Mesh(geo,blockMats[WATER_BLOCK]);
  mesh.receiveShadow=true;
  // 親の表示・非表示に追従。水は地面に影を落とさない。
  rec.solidMesh.add(mesh);
  rec.waterMesh=mesh;
}
function disposeChunkGeometry(rec){
  rec.solidMesh.geometry.dispose();
  if(rec.waterMesh){
    rec.solidMesh.remove(rec.waterMesh);
    rec.waterMesh.geometry.dispose();
    rec.waterMesh=null;
  }
}

function compileWater(sh){
  Object.assign(sh.uniforms,waterSky);
  sh.vertexShader=`
    uniform float uClock;
    varying vec3 vLake;
    varying vec2 vBank;
  `+sh.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vLake=position;
    vBank=vec2(normal.y,uv.y);
    transformed.y+=uv.x*(.042*sin(position.x*1.32+position.z*.51+uClock*1.5)
      +.027*cos(position.z*1.7-position.x*.6-uClock*1.15));
  `);
  // three r128 は出力代入の直後に tonemapping_fragment を挿入する。
  sh.fragmentShader=`
    uniform float uClock;
    uniform vec3 uWaterHorizon,uWaterLight,uWaterSun;
    varying vec3 vLake;
    varying vec2 vBank;
  `+sh.fragmentShader.replace('#include <tonemapping_fragment>',`
    if(vBank.x>.9){
      vec2 p=vLake.xz;
      float a=sin(dot(p,vec2(2.8,4.3))+uClock*1.72);
      float b=cos(dot(p,vec2(6.1,-3.4))-uClock*1.43+a);
      float c=sin(dot(p,vec2(1.7,-8.6))+uClock*2.1+b);
      vec3 N=normalize(vec3(.065*a+.045*b,1.,.06*c+.04*b));
      vec3 V=normalize(cameraPosition-vLake);
      float fresnel=pow(1.-clamp(dot(N,V),0.,1.),4.);
      float glitter=max(dot(reflect(-V,N),uWaterLight),0.);
      float foam=smoothstep(.77,.96,vBank.y+.055*(a+c));
      float detail=1.-smoothstep(12.,41.,length(cameraPosition-vLake));
      float stripe=smoothstep(1.72,1.99,b+c)*detail;
      vec3 lake=gl_FragColor.rgb*vec3(.18,.77,1.06);
      lake+=uWaterHorizon*vec3(.0,.076,.084)*(1.+vBank.y+.18*a*detail);
      lake=mix(lake,uWaterHorizon*vec3(.36,.77,1.),.025+.60*fresnel);
      lake+=uWaterSun*(pow(glitter,32.)*.24+pow(glitter,340.)*3.6*detail);
      lake+=uWaterHorizon*(.55*foam+.19*stripe);
      gl_FragColor=vec4(lake,clamp(.73+.23*fresnel+.14*foam+.2*stripe,.73,.98));
    }
    #include <tonemapping_fragment>
  `);
}

// 草花と枝葉はチャンクごとにまとめる。専用の乱数でゲーム内の抽選と分離。
function makeMeadowMaterial(){
  const c=document.createElement('canvas');
  c.width=128;c.height=16;
  const ctx=c.getContext('2d'),r=_rng(324);
  const rect=(color,x,y,w=1,h=1)=>{
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  for(let tile=0;tile<8;tile++){
    ctx.save();ctx.translate(tile*16,0);
    ctx.beginPath();ctx.rect(0,0,16,16);ctx.clip();
    if(tile===7){
      // 樹冠の縁。根元を濃色に、葉先に黄緑の光を置く。
      for(let j=0;j<22;j++){
        const u=r()*16|0,v=4+(r()*12|0);
        rect('#156b42',u,v,4,3);
        rect('#389132',u-1,v-1,4,2);
        rect('#7fc837',u,v-1,2,1);
      }
    }else{
      for(let j=0;j<11;j++){
        const u=2+(r()*12|0),h=3+Math.floor(r()*(tile<3?11:5)),d=u<8?-1:1;
        rect('#346923',u,16-h,1,h);
        rect(j%2?'#8dc832':'#64a826',u+d,15-h,1,Math.ceil(h*.57));
        rect(tile===2?'#ffdd73':'#bee857',u+2*d,14-h,1,2);
      }
      if(tile>=3){
        const petals=['#fffdeb','#ff543c','#ffbe12','#bc8bff'][tile-3];
        for(const [u,v] of [[5,7],[10,3],[12,9]]){
          rect('#39791e',u,v,1,16-v);
          rect('#73b92c',u-2,v+3,2,1);
          rect(petals,u-2,v-1,5,3);
          rect(petals,u-1,v-2,3,5);
          rect('#fffde5',u-1,v-2,2);
          rect(tile===4?'#852635':'#ff9312',u-1,v,2);
        }
      }
    }
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(c);
  map.magFilter=THREE.NearestFilter;map.encoding=THREE.sRGBEncoding;
  const mat=new THREE.MeshLambertMaterial({map,alphaTest:.5,side:THREE.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=sh=>{
    compileLandscape(sh);
    // 交差する板のどちらから見ても、上向き法線の採光を使う。
    sh.vertexShader=sh.vertexShader.replace('#include <lights_lambert_vertex>',`
      #include <lights_lambert_vertex>
      #ifdef DOUBLE_SIDED
        vLightBack=vLightFront;
        vIndirectBack=vIndirectFront;
      #endif
    `);
    sh.uniforms.uClock=landscapeTime;
    sh.vertexShader='uniform float uClock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float breeze=sin(position.x*.85+position.z*.46+uClock*1.8)
                   +.4*sin(position.z*1.37-uClock*2.8);
      transformed.xz+=uv.y*breeze*vec2(.045,.024);
    `);
  };
  return mat;
}
function emitMeadow(buckets,x,y,z,leaf){
  const seed=WORLD_SEED+124;
  const pick=rand2(x,z,seed);
  const patch=noise(x*.137,z*.137);
  if(pick>(leaf?.74:(isTouch?.26:.37)+patch*.6))return;
  const kind=rand2(x,z,seed+1);
  const flower=!leaf&&kind<.163;
  const tile=leaf?7:flower?3+Math.floor(rand2(x>>2,z>>2,seed+2)*4):Math.floor(kind*3);
  const cx=x+.24+.52*rand2(x,z,seed+3),cz=z+.24+.52*rand2(x,z,seed+4);
  const height=(leaf?.46:flower?.60:.39)*(.62+.65*rand2(x,z,seed+5));
  const half=leaf?.52:height*.55;
  let b=buckets.get(meadowMaterial);
  if(!b){
    b={pos:[],nrm:[],uv:[],col:[],idx:[]};
    buckets.set(meadowMaterial,b);
  }
  for(const dir of [-1,1]){
    const vi=b.pos.length/3;
    for(const [u,v] of _FACE_UV){
      const dx=(2*u-1)*half;
      b.pos.push(cx+dx,y+.985+height*v,cz+dx*dir);
      b.nrm.push(0,1,0);
      b.uv.push((tile+u)/8,v);
      const k=v?1.05:.55;
      b.col.push(k,k,k);
    }
    b.idx.push(vi,vi+1,vi+2,vi,vi+2,vi+3);
  }
}

// 16px のタイルを手続き的に描く。縁を跨いだ模様を反対側へ折り返す。
function canopyTex(){
  const [c,x]=_texCtx(),r=_rng(127);
  x.fillStyle='#125334';x.fillRect(0,0,16,16);
  for(let i=0;i<54;i++){
    const u=r()*16|0,v=r()*16|0,lit=r()>.54;
    for(const px of [u,u-16])for(const py of [v,v-16]){
      x.fillStyle='#134831';x.fillRect(px,py+1,3,2);
      x.fillStyle=lit?'#4f932d':'#247c40';x.fillRect(px,py,3,2);
      x.fillStyle=lit?'#69b537':'#409539';x.fillRect(px+1,py,2,1);
    }
  }
  return _mkTex(c);
}
function magmaTex(){
  const [c,x]=_texCtx(),r=_rng(785);
  const cells=Array.from({length:12},()=>[r()*16,r()*16]);
  for(let y=0;y<16;y++)for(let i=0;i<16;i++){
    let first=Infinity,second=Infinity;
    for(const [u,v] of cells){
      const dx=Math.abs(i-u),dy=Math.abs(y-v);
      const d=Math.min(dx,16-dx)**2+Math.min(dy,16-dy)**2;
      if(d<first){second=first;first=d;}else if(d<second)second=d;
    }
    const crack=Math.sqrt(second)-Math.sqrt(first);
    x.fillStyle=crack<.48?'#fff197':crack<1?'#ffab24':crack<1.7?'#ff590e':'#bf2b16';
    x.fillRect(i,y,1,1);
  }
  return _mkTex(c);
}
