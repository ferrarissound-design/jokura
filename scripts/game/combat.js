// ============================================================================
// jokura / combat.js
// scripts/main.js を機能別に分割したファイルの一部。index.html から three.js の
// 読み込み完了後、下記の順序で <script> として読み込まれ、すべて同一のグローバル
// スコープを共有する（元は単一の boot() 関数だったため、この順序と共有スコープが前提）。
// 読み込み順: state → achievements → crafting → save → ui → audio → world →
//             combat → entities → hud → input → main
// ============================================================================

// ═══ PHYSICS ═══
function overlaps(px,py,pz,hw,hh){
  hw=hw||.35;hh=hh||1.75;
  const mnX=Math.floor(px-hw),mxX=Math.floor(px+hw),mnY=Math.floor(py),mxY=Math.floor(py+hh),mnZ=Math.floor(pz-hw),mxZ=Math.floor(pz+hw);
  for(let bx=mnX;bx<=mxX;bx++)for(let by=mnY;by<=mxY;by++)for(let bz=mnZ;bz<=mxZ;bz++){
    const v=voxels[vKey(bx,by,bz)];if(!v||!v.active||v.ti===WATER_BLOCK||v.ti===TORCH_BLOCK)continue;
    if(isPartial(v.ti)){
      for(const e of shapeBoxes(v.ti,v.meta||0)){
        if(px-hw<bx+e[3]&&px+hw>bx+e[0]&&py<by+e[4]&&py+hh>by+e[1]&&pz-hw<bz+e[5]&&pz+hw>bz+e[2])return true;
      }
      continue;
    }
    if(px-hw<bx+1&&px+hw>bx&&py<by+1&&py+hh>by&&pz-hw<bz+1&&pz+hw>bz)return true;
  }
  const CHW=0.45,CHH=0.7;
  for(const c of chests){const cx=c.x+.5,cy=c.y,cz=c.z+.5;if(px-hw<cx+CHW&&px+hw>cx-CHW&&py<cy+CHH&&py+hh>cy&&pz-hw<cz+CHW&&pz+hw>cz-CHW)return true;}
  for(const b of beds){const bx=b.x+.5,by=b.y,bz=b.z+.9;if(px-hw<bx+.5&&px+hw>bx-.5&&py<by+.35&&py+hh>by&&pz-hw<bz+.9&&pz+hw>bz-.9)return true;}
  for(const t of trophies){const tx=t.x+.5,ty=t.y,tz=t.z+.5;if(px-hw<tx+.38&&px+hw>tx-.38&&py<ty+.75&&py+hh>ty&&pz-hw<tz+.38&&pz+hw>tz-.38)return true;}
  if(typeof wfOverlaps==='function'&&wfOverlaps(px,py,pz,hw,hh))return true;
  return false;
}
let lavaDmgTimer=0,snowDmgTimer=0,starveT=0;
const $lavaFlash=document.getElementById('lavaFlash'),$snowFlash=document.getElementById('snowFlash');
function checkLava(){const px=Math.floor(P.x),py=Math.floor(P.y),pz=Math.floor(P.z);for(let by=py-1;by<=py+1;by++){if(lavaBlocks.has(vKey(px,by,pz)))return true;for(const[dx,dz]of[[-1,0],[1,0],[0,-1],[0,1]]){if(lavaBlocks.has(vKey(px+dx,by,pz+dz)))return true;}}return false;}

// ═══ PARTICLES ═══
let particles=[];const particleGeo=new THREE.BoxGeometry(.1,.1,.1);
function spawnParticles(x,y,z,color,count){count=isTouch?Math.min(count,2):Math.min(count,5);if(isTouch&&particles.length>=12)return;for(let i=0;i<count;i++){const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:1});const m=new THREE.Mesh(particleGeo,mat);m.position.set(x,y,z);scene.add(m);particles.push({mesh:m,mat,vx:(Math.random()-.5)*5,vy:Math.random()*4+2,vz:(Math.random()-.5)*5,life:.4+Math.random()*.3});}}
// block-break debris: more pieces than a hit spark, with per-piece shade and
// size variation so the burst reads as chunks of the broken block
function spawnBlockDebris(x,y,z,ti){
  const base=BLOCK_COLORS[ti]!==undefined?BLOCK_COLORS[ti]:0x888888;
  const n=isTouch?4:9;
  if(isTouch&&particles.length>=12)return;
  for(let i=0;i<n;i++){
    const f=(Math.random()-.5)*.5;
    let r=(base>>16&255)/255,g=(base>>8&255)/255,b=(base&255)/255;
    if(f>=0){r+=(1-r)*f;g+=(1-g)*f;b+=(1-b)*f;}else{r*=1+f;g*=1+f;b*=1+f;}
    const mat=new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b),transparent:true,opacity:1});
    const m=new THREE.Mesh(particleGeo,mat);
    const sc=.6+Math.random()*1.2;m.scale.set(sc,sc,sc);
    m.position.set(x+(Math.random()-.5)*.6,y+(Math.random()-.5)*.6,z+(Math.random()-.5)*.6);
    scene.add(m);
    particles.push({mesh:m,mat,vx:(Math.random()-.5)*6,vy:Math.random()*4.5+2,vz:(Math.random()-.5)*6,life:.5+Math.random()*.35});
  }
}
function spawnLavaParticles(x,y,z){for(let i=0;i<3;i++){const mat=new THREE.MeshBasicMaterial({color:Math.random()<.5?0xff4400:0xff8800,transparent:true,opacity:1});const m=new THREE.Mesh(particleGeo,mat);m.position.set(x,y,z);scene.add(m);particles.push({mesh:m,mat,vx:(Math.random()-.5)*2,vy:Math.random()*3+2,vz:(Math.random()-.5)*2,life:.6+Math.random()*.4});}}
function spawnSnowParticles(x,y,z){for(let i=0;i<2;i++){const mat=new THREE.MeshBasicMaterial({color:0xddeeff,transparent:true,opacity:.8});const m=new THREE.Mesh(particleGeo,mat);m.position.set(x+Math.random()-.5,y+Math.random()*2+1,z+Math.random()-.5);scene.add(m);particles.push({mesh:m,mat,vx:(Math.random()-.5)*.5,vy:-Math.random()*1.5-.5,vz:(Math.random()-.5)*.5,life:1.5+Math.random()});}}
function updateParticles(dt){for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;if(p.life<=0){scene.remove(p.mesh);p.mat.dispose();particles.splice(i,1);continue;}p.vy-=12*dt;p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;p.mesh.rotation.x+=dt*4;p.mat.opacity=Math.max(0,p.life/.4);}}

// ═══ WEAPONS ═══
const WEAPONS=[
  {name:'👊 Fist', dmg:1,range:3,  cd:.3, type:'melee',  sfx:sfxHit},
  {name:'⚔ Sword', dmg:3,range:3.5,cd:.4, type:'melee',  sfx:sfxSword},
  {name:'🔨 Hammer',dmg:6,range:3,  cd:.8, type:'melee',  sfx:sfxHammer},
  {name:'🏹 Bow',   dmg:4,range:25, cd:.7, type:'ranged', sfx:sfxBow},
  {name:'🪄 Magic', dmg:5,range:8,  cd:1.4,type:'aoe',    sfx:sfxMagic},
  {name:'🔮 Diamond Staff',dmg:15,range:35,cd:1.5,type:'staff',sfx:sfxDiamondStaff},
];
// 🌕 満月の夜: 通常の雑魚キルスコアを2倍にする（ボス/ドラゴンのスコアには適用しない）
function fullMoonScoreMult(){return fullMoonNight?2:1;}
let weaponIdx=0,attackCD=0;
const $wl=document.getElementById('weaponLabel');
const $cdFill=document.getElementById('cdFill');
const $meatLabel=document.getElementById('meatLabel');
const $eatBtn=document.getElementById('eatBtn');
const MEAT_SCORE=25;
const MOB_RESPAWN_INTERVAL=60;
let mobRespawnT=MOB_RESPAWN_INTERVAL;
let projectiles=[];
const arrowGeo=new THREE.BoxGeometry(.12,.12,.5);const arrowMat=new THREE.MeshBasicMaterial({color:0xddaa44});const diamondArrowMat=new THREE.MeshBasicMaterial({color:0x00e5ff});
const fireArrowMat=new THREE.MeshBasicMaterial({color:0xff7722});const iceArrowMat=new THREE.MeshBasicMaterial({color:0xaaeeff});
const staffOrbGeo=new THREE.OctahedronGeometry(.22,0);const staffOrbMat=new THREE.MeshBasicMaterial({color:0x88ffff});
// エンチャント込みの実効ダメージ / 射程
function wDmg(w){return w.dmg+enchants.atk;}
function wRange(w){return w.range*(1+enchants.rng*.15);}
function ensureUnlockedWeaponSelected(){
  if(unlockedWeapons[weaponIdx])return;
  const fallback=unlockedWeapons.findIndex(Boolean);
  if(fallback>=0)weaponIdx=fallback;
  else{unlockedWeapons[0]=true;weaponIdx=0;}
  attackCD=0;
}
// ─── 状態異常（炎上=DoT / 氷結=鈍足）: 火矢・氷矢と属性エンチャントが付与 ───
function igniteEnemy(en){if(!en||en.dead)return;en.burnT=3;}
function chillEnemy(en){if(!en||en.dead)return;en.slowT=3;}
function igniteBoss(){if(boss)boss.burnT=Math.max(boss.burnT||0,2.5);}
function chillBoss(){if(boss)boss.slowT=Math.max(boss.slowT||0,1.6);}
// 近接ヒット時の属性エンチャント適用
function applyMeleeEnchants(target,isBoss){
  if(enchants.fire){if(isBoss)igniteBoss();else igniteEnemy(target);}
  if(enchants.frost){if(isBoss)chillBoss();else chillEnemy(target);}
}
function fireStaff(){const dir=new THREE.Vector3();camera.getWorldDirection(dir);const m=new THREE.Mesh(staffOrbGeo,staffOrbMat.clone());const sx=P.x,sy=P.y+1.5,sz=P.z;m.position.set(sx,sy,sz);scene.add(m);projectiles.push({mesh:m,x:sx,y:sy,z:sz,dx:dir.x*70,dy:dir.y*70,dz:dir.z*70,life:2.5,dmg:wDmg(WEAPONS[5]),staff:true});}
function fireArrow(mode){const dir=new THREE.Vector3();camera.getWorldDirection(dir);const isDiamond=hasDiamondBow;const am=mode==='fire'?fireArrowMat:mode==='ice'?iceArrowMat:isDiamond?diamondArrowMat:arrowMat;const m=new THREE.Mesh(arrowGeo,am.clone());const sx=P.x,sy=P.y+1.5,sz=P.z;m.position.set(sx,sy,sz);m.lookAt(sx+dir.x,sy+dir.y,sz+dir.z);scene.add(m);const spd=isDiamond?55:35;const life=isDiamond?2.4:1.8;projectiles.push({mesh:m,x:sx,y:sy,z:sz,dx:dir.x*spd,dy:dir.y*spd,dz:dir.z*spd,life,dmg:wDmg(WEAPONS[3])+(mode==='fire'?1:0),diamond:isDiamond,fireA:mode==='fire',iceA:mode==='ice'});}
const bossArrowGeo=new THREE.BoxGeometry(.2,.2,.7);
function fireBossArrow(bx,by,bz,tx,ty,tz,dmgVal){const dx=tx-bx,dy=ty-by,dz=tz-bz,l=Math.hypot(dx,dy,dz)||1;const m=new THREE.Mesh(bossArrowGeo,new THREE.MeshBasicMaterial({color:0xff3300}));m.position.set(bx,by,bz);scene.add(m);projectiles.push({mesh:m,x:bx,y:by,z:bz,dx:(dx/l)*22,dy:(dy/l)*22,dz:(dz/l)*22,life:2.5,dmg:dmgVal,isBossArrow:true});}

// ═══ PLAYER ═══
const P={x:0,y:20,z:0,velY:0,onGround:false,hp:100,maxHp:100,invT:0,food:100,flying:false};
let yaw=0,pitch=0;
const SPEED=6,SPRINT_SPEED=10,GRAV=18,JV=7.5,EYE=1.55;
// 騎乗中はジャンプ力アップ（約2ブロック超え）。mounted/MOUNT_JVは騎乗セクションで定義
function jumpV(){return mounted?MOUNT_JV:JV;}
const FLY_SPEED=12,FLY_VSPEED=8; // creative flight: fast horizontal + vertical
let coyoteTime=0,jumpBuffer=0;
const COYOTE=0.15,JBUF=0.12;
let jumpBtnHeld=false,flyDownHeld=false; // touch hold state for creative flight
function flyMove(vx,vz,dt){
  // creative flight: no gravity; ascend/descend by held input, collide with blocks
  const up=(isDesktop&&keys['Space'])||jumpBtnHeld;
  const down=(isDesktop&&(keys['ShiftLeft']||keys['ShiftRight']))||flyDownHeld;
  const vy=((up?1:0)-(down?1:0))*FLY_VSPEED;
  const steps=3,sdt=dt/steps;
  for(let s=0;s<steps;s++){
    const nx=P.x+vx*sdt;if(!overlaps(nx,P.y,P.z))P.x=nx;
    const nz=P.z+vz*sdt;if(!overlaps(P.x,P.y,nz))P.z=nz;
    const ny=P.y+vy*sdt;
    if(!overlaps(P.x,ny,P.z))P.y=ny;
    else if(vy<0){setFlying(false);break;} // touched down: land like Minecraft
  }
  P.velY=0;P.onGround=false;coyoteTime=0;jumpBuffer=0;
  // 🌀 終端界: 奈落へ落ちても死なせず開始地点へ戻す（通常世界は従来どおり y=20 へ）
  if(currentDimension==='endZone'){if(P.y<EZ_VOID_Y)ezVoidRespawn();}
  else if(P.y<-40){P.y=20;P.velY=0;}
}
// 氷の上は滑る: 入力速度へ即座に切り替わらず、前フレームの速度から
// ゆっくり補間する（氷から降りると即座に通常操作へ戻る）
let _slideVX=0,_slideVZ=0;
function _onIce(){
  if(!P.onGround)return false;
  const v=voxels[vKey(Math.floor(P.x),Math.floor(P.y-.1),Math.floor(P.z))];
  return !!v&&v.ti===ICE_BLOCK;
}
function movePlayer(vx,vz,dt){if(P.flying){flyMove(vx,vz,dt);return;}
  if(_onIce()){const k=Math.min(1,dt*2.2);_slideVX+=(vx-_slideVX)*k;_slideVZ+=(vz-_slideVZ)*k;vx=_slideVX;vz=_slideVZ;}
  else{_slideVX=vx;_slideVZ=vz;}
  P.velY-=GRAV*dt;const steps=3,sdt=dt/steps;let grounded=false;for(let s=0;s<steps;s++){const canStep=grounded||P.onGround;let nx=P.x+vx*sdt;if(!overlaps(nx,P.y,P.z))P.x=nx;else if(canStep&&!overlaps(nx,P.y+.55,P.z)){P.x=nx;P.y+=.55;}let nz=P.z+vz*sdt;if(!overlaps(P.x,P.y,nz))P.z=nz;else if(canStep&&!overlaps(P.x,P.y+.55,nz)){P.z=nz;P.y+=.55;}const ny=P.y+P.velY*sdt;if(!overlaps(P.x,ny,P.z)){P.y=ny;}else{if(P.velY<0)grounded=true;P.velY=0;}}P.onGround=grounded;if(P.onGround){coyoteTime=COYOTE;}else{coyoteTime=Math.max(0,coyoteTime-dt);}if(jumpBuffer>0){jumpBuffer-=dt;if(P.onGround||coyoteTime>0){P.velY=jumpV();P.onGround=false;coyoteTime=0;jumpBuffer=0;sfxJump();}}
  // 🌀 終端界: 奈落へ落ちても死なせず開始地点へ戻す（通常世界は従来どおり y=20+ダメージ）
  if(currentDimension==='endZone'){if(P.y<EZ_VOID_Y)ezVoidRespawn();}
  else if(P.y<-40){P.y=20;P.velY=0;dmgPlayer(15);}
}
let _flyTapT=0;
function setFlying(on){
  if(!isCreative()&&on)return;
  if(P.flying===!!on)return;
  if(on&&mounted)dismountHorse(); // 飛行と騎乗は併用しない
  P.flying=!!on;
  if(P.flying){P.velY=0;P.onGround=false;showBonus('🕊 飛行ON');playTone(900,.08,.08,'sine');setTimeout(()=>playTone(1200,.06,.06,'sine'),80);}
  else{showBonus('🛬 飛行OFF');playTone(500,.08,.06,'sine');}
  updateFlyBtns();
}
function toggleFly(){if(!gs.running||gs.paused||!isCreative())return;initAudio();setFlying(!P.flying);}
function doJump(){
  if(!gs.running||gs.paused)return;initAudio();
  if(isCreative()){
    const now=performance.now();
    if(now-_flyTapT<350){_flyTapT=0;toggleFly();return;} // double-tap: toggle flight
    _flyTapT=now;
    if(P.flying)return; // while flying, holding jump ascends (see flyMove)
  }
  if(P.onGround||coyoteTime>0){P.velY=jumpV();P.onGround=false;coyoteTime=0;jumpBuffer=0;if(!isCreative())P.food=Math.max(0,P.food-.3);sfxJump();}else{jumpBuffer=JBUF;}
}

// ═══ ENEMY BUILDERS ═══
function makeMat(color,emissive,emissiveIntensity,roughness){return new THREE.MeshStandardMaterial({color,emissive:emissive||0,emissiveIntensity:emissiveIntensity||0,roughness:roughness||.7});}
// mark an entity's body parts as shadow casters (skips HP bars / labels, which use basic materials)
function markShadowCaster(root){root.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&!o.material.isMeshBasicMaterial){o.castShadow=true;o.receiveShadow=true;}});}
function makeBox(w,h,d,mat){return new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);}
function makeLabelSprite(name,color){const lc=document.createElement('canvas');lc.width=128;lc.height=32;const lx=lc.getContext('2d');lx.fillStyle='rgba(0,0,0,0.5)';lx.fillRect(0,0,128,32);lx.fillStyle=color||'#fff';lx.font='bold 15px sans-serif';lx.textAlign='center';lx.fillText(name,64,22);const tex=new THREE.CanvasTexture(lc);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true}));sp.scale.set(1.4,.35,1);return sp;}
function makeHpBar(width){const bg=makeBox(width,.08,.05,new THREE.MeshBasicMaterial({color:0x333333}));const fg=makeBox(width,.08,.06,new THREE.MeshBasicMaterial({color:0x44ff44}));fg.position.z=.01;return{bg,fg};}
function buildDiamondDragon(){return EnemyArt.dragon(false);}
const ENEMY_TYPES=[
  {name:'Zombie',  color:0x447733,emissive:0x112200,hp:3,dmg:10,score:50, builder:mat=>EnemyArt.walker(mat,false),              breakPow:1,  breakSoft:true, breakChance:.3, breakCd0:6},
  {name:'Skeleton',color:0xddddcc,emissive:0x888877,hp:2,dmg:8, score:40, builder:mat=>EnemyArt.walker(mat,true),emissiveIntensity:.25, breakPow:0},
  {name:'Golem',   color:0x556677,emissive:0x111822,hp:8,dmg:20,score:100,builder:mat=>EnemyArt.guardian(mat,'stone'),               breakPow:3,  breakCd0:3},
  {name:'FireDemon',color:0xcc3300,emissive:0x661100,hp:5,dmg:15,score:80,builder:EnemyArt.demon,lava:true,  breakPow:2.5,firePow:true,  breakCd0:3.5},
  {name:'IceGolem',color:0x88bbdd,emissive:0x224466,hp:6,dmg:12,score:70,builder:mat=>EnemyArt.guardian(mat,'ice'),ice:true,    breakPow:2,  breakCd0:4},
  {name:'Bat',        color:0x2a1a3a,emissive:0x220033,emissiveIntensity:.2, hp:2,dmg:5, score:30, builder:mat=>EnemyArt.flier(mat,'bat'),        bat:true,   breakPow:0},
  {name:'CaveSlime',  color:0x331155,emissive:0x660099,emissiveIntensity:.3, hp:2,dmg:5, score:35, builder:EnemyArt.slime,              breakPow:0},
  {name:'AbyssBat',   color:0x050010,emissive:0x440088,emissiveIntensity:.25,hp:3,dmg:9, score:55, builder:mat=>EnemyArt.flier(mat,'abyss'),  bat:true,   breakPow:0},
  {name:'CrystalGolem',color:0x1e3040,emissive:0x00aacc,emissiveIntensity:.3,hp:10,dmg:22,score:120,builder:mat=>EnemyArt.guardian(mat,'crystal'),crystal:true,breakPow:3,breakCd0:3.5},
  // ─── 地上の新敵バリエーション ───
  // Creeper: 近づくと点火→膨張→爆発(ブロック破壊)。点火中は動かない=走れば逃げられる
  // Spider: 高速で壁をよじ登る。高い壁だけでは防げない
  // Phantom: 夜だけ出現する飛行敵(bat AI)。朝日を浴びると燃えて消滅
  {name:'Creeper', color:0x4fae3d,emissive:0x123b0a,hp:4,dmg:6, score:90,builder:EnemyArt.fuse,creeper:true,spdMul:.9, breakPow:0},
  {name:'Spider',  color:0x3a2b28,emissive:0x1a0d0d,hp:3,dmg:9, score:60,builder:EnemyArt.spider, spider:true, spdMul:1.3,breakPow:0},
  {name:'Phantom', color:0x46608c,emissive:0x2244aa,emissiveIntensity:.3,hp:3,dmg:12,score:75,builder:mat=>EnemyArt.flier(mat,'ray'),bat:true,phantom:true,breakPow:0},
];
const ET_CREEPER=9,ET_SPIDER=10,ET_PHANTOM=11;
let enemies=[];
// 💣 クリーパーの爆発: プレイヤー・相棒・他の敵にダメージを与え、周囲のブロックを
// 吹き飛ばす（⬛黒曜石・水・溶岩は壊れない）。爆発による自滅にはスコアが入らない。
function creeperExplode(e){
  const ep=e.root.position;
  spawnParticles(ep.x,ep.y+.3,ep.z,0xffaa33,8);
  spawnParticles(ep.x,ep.y+.6,ep.z,0x88ff66,6);
  sfxThunder();playTone(120,.25,.3,'square');
  const R=3.2;
  const pd=Math.hypot(ep.x-P.x,ep.z-P.z);
  if(pd<R&&Math.abs(P.y+1-ep.y)<3.2)dmgPlayer(Math.min(24+gs.wave*1.2,endlessMode?60:40)*(1-(pd/R)*.55));
  for(const en of[...enemies]){if(en===e)continue;const p2=en.root.position;if(Math.hypot(p2.x-ep.x,p2.z-ep.z)<R)hitEnemy(en,12);}
  if(pet&&pet.downT<=0){const pp=pet.root.position;if(Math.hypot(pp.x-ep.x,pp.z-ep.z)<R)hitPet(10);}
  const bx=Math.floor(ep.x),by=Math.floor(ep.y-.4),bz=Math.floor(ep.z);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    if(dx*dx+dy*dy+dz*dz>2)continue;
    const x=bx+dx,y=by+dy,z=bz+dz,k=vKey(x,y,z);const v=voxels[k];
    if(!v||!v.active||v.ti===WATER_BLOCK||v.ti===LAVA_BLOCK||v.ti===OBSIDIAN_BLOCK)continue;
    ftvOnBlockBroken(k); // ⏳ 爆発で時間結晶が砕けた場合も解除が進む（詰み防止）
    sucOnBlockBroken(k); // 🏛 爆発で封印装置が砕けた場合も解除が進む（詰み防止）
    sccOnBlockBroken(k); // ☁ 爆発で動力炉の結晶が砕けた場合も再起動する
    spawnBlockDebris(x+.5,y+.5,z+.5,v.ti);
    if(v.playerPlaced)delete worldEdits.placed[k];else worldEdits.removed[k]=true;
    removeBlock(x,y,z);
  }
}
function spawnEnemy(){
  let sx,sz,h,protectedSpawn=false;
  for(let attempt=0;attempt<12;attempt++){
    const angle=Math.random()*Math.PI*2,dist=20+Math.random()*10;
    sx=P.x+Math.cos(angle)*dist;sz=P.z+Math.sin(angle)*dist;
    h=getHeight(Math.floor(sx),Math.floor(sz));
    protectedSpawn=isTorchSpawnProtected(sx,h+1,sz);
    if(!protectedSpawn)break;
  }
  if(protectedSpawn)return;
  const biome=getBiome(Math.floor(sx),Math.floor(sz));
  let et;
  if(biome===BIOMES.VOLCANO&&Math.random()<.55)et=ENEMY_TYPES[3];
  else if(biome===BIOMES.SNOW&&Math.random()<.55)et=ENEMY_TYPES[4];
  else{
    // WAVEが進むほど新顔が混ざる。ファントムは夜（または満月の夜）限定
    const r=Math.random(),isNightNow=gs.time>=.4&&gs.time<=.9;
    if(gs.wave>=4&&r<.16)et=ENEMY_TYPES[ET_CREEPER];
    else if(gs.wave>=3&&r<.32)et=ENEMY_TYPES[ET_SPIDER];
    else if((gs.wave>=6||fullMoonNight)&&isNightNow&&r<.52)et=ENEMY_TYPES[ET_PHANTOM];
    else et=ENEMY_TYPES[Math.floor(Math.random()*3)];
  }
  const mat=makeMat(et.color,et.emissive,et.emissiveIntensity||.15,.6);
  const built=et.builder(mat);
  built.root.position.set(sx,h+(et.bat?4.5:1.85),sz);markShadowCaster(built.root);scene.add(built.root);
  const mhp=et.hp+Math.floor(gs.wave*.7);
  enemies.push({...built,hp:mhp,maxHp:mhp,type:et,velY:0,onGround:false,atkCd:0,stuckT:0,lastX:sx,lastZ:sz,flashMeshes:[built.body,built.head],dead:false,breakCd:0});
}
const UNDER_SPAWN_CD=isTouch?10:8,UNDER_MAX=5;
let dragon=null,dragonSpawnT=90,dragonWarnPending=false;
let finalBossPending=false;
let underSpawnT=0;
function spawnUnderEnemy(){
  for(let attempt=0;attempt<15;attempt++){
    const angle=Math.random()*Math.PI*2,dist=8+Math.random()*10;
    const sx=Math.round(P.x+Math.cos(angle)*dist),sz=Math.round(P.z+Math.sin(angle)*dist);
    for(let dy=-3;dy<=3;dy++){
      const sy=Math.floor(P.y)+dy;
      if(sy>=0)continue;
      if(voxels[vKey(sx,sy,sz)])continue;
      if(isTorchSpawnProtected(sx+.5,sy+.85,sz+.5))continue;
      const vf=voxels[vKey(sx,sy-1,sz)];
      if(!vf||!vf.active||vf.ti===WATER_BLOCK||vf.ti===LAVA_BLOCK)continue;
      const depth=-sy;
      let et,r=Math.random();
      // Underground enemy tiers: bats/slimes in shallow caves, abyss bats in
      // mid/deep caves, and crystal golems only in the deepest layer.
      if(depth>=22){et=r<.65?ENEMY_TYPES[7]:ENEMY_TYPES[8];}
      else if(depth>=12){et=r<.45?ENEMY_TYPES[7]:r<.75?ENEMY_TYPES[6]:ENEMY_TYPES[5];}
      else et=r<.55?ENEMY_TYPES[5]:ENEMY_TYPES[6];
      const mat=makeMat(et.color,et.emissive,et.emissiveIntensity||.15,.6);
      const built=et.builder(mat);
      built.root.position.set(sx+.5,sy+.85,sz+.5);markShadowCaster(built.root);scene.add(built.root);
      const mhp=et.hp+Math.floor(depth*0.08)+Math.floor(gs.wave*.3);
      enemies.push({...built,hp:mhp,maxHp:mhp,type:et,velY:0,onGround:false,atkCd:0,stuckT:0,lastX:sx+.5,lastZ:sz+.5,flashMeshes:[built.body,built.head],dead:false,breakCd:0});
      return;
    }
  }
}
function spawnDiamondDragon(){
  dragonWarnPending=false;
  if(dragon||P.y>=-1)return;
  const angle=Math.random()*Math.PI*2,dist=12+Math.random()*6;
  const sx=P.x+Math.cos(angle)*dist,sz=P.z+Math.sin(angle)*dist;
  const built=buildDiamondDragon();
  built.root.position.set(sx,P.y+1.0,sz);
  markShadowCaster(built.root);
  scene.add(built.root);
  const mhp=80+gs.wave*3;
  dragon={root:built.root,body:built.body,head:built.head,hpBar:built.hpBar,core:built.core,wingL:built.wingL,wingR:built.wingR,hp:mhp,maxHp:mhp,state:'prowl',stateT:3,coreT:0,atkCd:0,chargeDir:{x:1,z:0},flashT:0};
  dragonSpawnT=180;
  showAlert('💎 ダイヤモンドドラゴン現る！💎装備が必要！');
  sfxBossAppear();
}
function hitDragon(dmg,isDiamond){
  if(!dragon)return;
  if(!isDiamond){
    showBonus('NO EFFECT! 💎装備が必要');
    playTone(80,.15,.12,'square');
    dragon.body.material.emissive.setHex(0x441100);dragon.body.material.emissiveIntensity=1.5;
    setTimeout(()=>{if(dragon){dragon.body.material.emissive.setHex(0x001020);dragon.body.material.emissiveIntensity=.3;}},120);
    return;
  }
  dragon.hp-=dmg;dragon.flashT=.15;
  dragon.body.material.emissive.setHex(0xffffff);dragon.body.material.emissiveIntensity=2;
  dragon.head.material.emissive.setHex(0xffffff);dragon.head.material.emissiveIntensity=2;
  dragon.hpBar.scale.x=Math.max(.01,dragon.hp/dragon.maxHp);
  sfxBossDmg();
  if(dragon.hp<=0)killDragon();
}
function killDragon(){
  if(!dragon)return;
  const dp=dragon.root.position;
  for(let i=0;i<8;i++)setTimeout(()=>spawnParticles(dp.x+(Math.random()-.5)*3,dp.y+(Math.random()-.5)*1.5,dp.z+(Math.random()-.5)*3,0x00e5ff,5),i*80);
  const hadDiamond=inv.diamond>0;inv.diamond+=4;inv.dragonCore+=1;updateInvHUD();if(!hadDiamond)unlockAchievement('firstDiamond');
  gs.score+=2000;gs.kills++;
  scene.remove(dragon.root);disposeObject3D(dragon.root);dragon=null;
  dragonSpawnT=180;
  showAlert('💠 DIAMOND DRAGON DEFEATED!');
  playTone(1800,.3,.4,'sine');setTimeout(()=>playTone(2200,.2,.3,'sine'),180);setTimeout(()=>playTone(2600,.15,.4,'sine'),360);
  setTimeout(()=>showBonus('💠 ドラゴンコア×1 獲得！ 像をクラフトしよう'),1200);
}
function moveEnemy(e,vx,vz,dt){const p=e.root.position,fy=p.y-.85;e.velY-=GRAV*dt;const nx=p.x+vx*dt;if(!overlaps(nx,fy,p.z,.5,1.7))p.x=nx;const nz=p.z+vz*dt;if(!overlaps(p.x,fy,nz,.5,1.7))p.z=nz;const ny=fy+e.velY*dt;if(!overlaps(p.x,ny,p.z,.5,1.7)){p.y=ny+.85;e.onGround=false;}else{if(e.velY<0)e.onGround=true;e.velY=0;}if(p.y<-38)e.hp=0;}

// ═══ BOSS ═══
const BOSS_DEFS=[
  {wave:5, name:'💀 スケルトンキング',color:0xaaaaee,emissive:0x3333aa,baseHp:60, dmg:18,score:800, scale:2.2,patterns:['multishot','charge','stomp'],   deathColor:0x8888ff},
  {wave:10,name:'🔥 炎のゴーレム',  color:0x3a2415,emissive:0xbb2200,baseHp:110,dmg:28,score:1500,scale:2.8,patterns:['charge','aoeBlast','multishot'], deathColor:0xff6600},
  {wave:13,name:'🦴 スケルトンウォーロード',color:0xbbccee,emissive:0x2244aa,baseHp:95,dmg:22,score:1200,scale:1.8,patterns:['multishot','charge','stomp'],deathColor:0x8899ff,miniBoss:true,diamondDrop:2},
  {wave:15,name:'👁 ダークアイ',    color:0x220044,emissive:0x550088,baseHp:175,dmg:35,score:2500,scale:3.2,patterns:['omnishot','charge','aoeBlast'],  deathColor:0xaa00ff},
  {wave:17,name:'🔮 ダークウィザード',color:0x1a0030,emissive:0x7700bb,baseHp:145,dmg:30,score:1800,scale:2.0,patterns:['omnishot','aoeBlast','charge'],deathColor:0xbb44ff,miniBoss:true,diamondDrop:3},
  {wave:20,name:'💎 キングダイヤモンドドラゴン',color:0x0a1520,emissive:0x00aaff,baseHp:260,dmg:45,score:8000,scale:2.0,patterns:['multishot','omnishot','charge','stomp','aoeBlast'],deathColor:0x00e5ff,finalBoss:true},
];
let boss=null;
const $bossWrap=document.getElementById('bossHpWrap'),$bossName=document.getElementById('bossName'),$bossHpFill=document.getElementById('bossHpFill'),$bossPhase=document.getElementById('bossPhase');
function buildBoss(def,sc){
  const built=EnemyArt.bossModel(def,sc);
  const {root}=built;
  const width=(def.finalBoss?2.8:1.8)*sc;
  const hp=makeHpBar(width);
  const height=(def.finalBoss?1.9:2.48)*sc;
  hp.bg.position.y=hp.fg.position.y=height;
  hp.fg.material.color.setHex(def.finalBoss?0x00e5ff:0xff1744);
  hp.bg.scale.y=hp.fg.scale.y=1.5;
  const lc=document.createElement('canvas');lc.width=384;lc.height=56;
  const ctx=lc.getContext('2d');
  ctx.fillStyle='rgba(10,6,20,.72)';ctx.fillRect(0,0,384,56);
  ctx.fillStyle=def.finalBoss?'#8afaff':'#ff9494';
  ctx.font='bold 24px sans-serif';ctx.textAlign='center';ctx.fillText(def.name,192,37,366);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(lc),transparent:true}));
  sprite.scale.set(3.8*sc,.55*sc,1);sprite.position.y=height+.37*sc;
  root.add(hp.bg,hp.fg,sprite);
  built.hpBar=hp.fg;
  return built;
}
function spawnBoss(def,spawnAt){if(boss)return null;const angle=Math.random()*Math.PI*2,dist=18;let sx=spawnAt?spawnAt.x:P.x+Math.cos(angle)*dist,sz=spawnAt?spawnAt.z:P.z+Math.sin(angle)*dist;const h=spawnAt&&typeof spawnAt.y==='number'?spawnAt.y:getHeight(Math.floor(sx),Math.floor(sz));const sc=def.scale;const built=buildBoss(def,sc);built.root.position.set(sx,h+1.85*sc,sz);markShadowCaster(built.root);scene.add(built.root);const mhp=def.baseHp+gs.wave*4;boss={...built,hp:mhp,maxHp:mhp,def,velY:0,onGround:false,atkCd:0,atkPhase:0,chargeDir:null,chargeT:0,charging:false,phase:1,stuckT:0,lastX:sx,lastZ:sz,flashT:0,breakCd:0,sc};$bossName.textContent=def.name;$bossHpFill.style.width='100%';$bossPhase.textContent='PHASE 1';$bossWrap.classList.add('show');sfxBossAppear();showAlert('👑 BOSS: '+def.name);return boss;}
function updateBossHUD(){if(!boss)return;const r=Math.max(0,boss.hp/boss.maxHp);$bossHpFill.style.width=(r*100)+'%';$bossHpFill.style.background=r>.5?'linear-gradient(90deg,#ff1744,#ff6d00)':r>.25?'linear-gradient(90deg,#ff6d00,#ffab00)':'linear-gradient(90deg,#aa0000,#ff1744)';const ph=boss.hp<boss.maxHp*.33?3:boss.hp<boss.maxHp*.66?2:1;if(ph!==boss.phase){boss.phase=ph;$bossPhase.textContent='PHASE '+ph;showBonus('⚡ PHASE '+ph+'!');sfxWave();if(ph===2)boss.body.material.emissiveIntensity=.6;if(ph===3){boss.body.material.emissiveIntensity=1.2;boss.head.material.emissiveIntensity=1.2;}}}
function hitBoss(dmgVal){if(!boss)return;boss.hp-=dmgVal;boss.flashT=.15;boss.body.material.emissive.setHex(0xffffff);boss.body.material.emissiveIntensity=2;boss.head.material.emissive.setHex(0xffffff);boss.head.material.emissiveIntensity=2;const r=Math.max(0,boss.hp/boss.maxHp);boss.hpBar.scale.x=Math.max(.01,r);sfxBossDmg();if(boss.hp<=0)killBoss();}
function killBoss(){
  if(!boss)return;
  const bp=boss.root.position.clone();
  const deathColor=boss.def.deathColor;
  const bossScore=boss.def.score;
  const bossRoot=boss.root;
  for(let i=0;i<12;i++)setTimeout(()=>spawnParticles(bp.x+(Math.random()-.5)*4,bp.y+(Math.random()-.5)*3,bp.z+(Math.random()-.5)*4,deathColor,5),i*80);
  const wDrop=[1,2,3,4][Math.floor(Math.random()*4)];
  const it=ITEM_DEFS[wDrop];
  const mat=new THREE.MeshBasicMaterial({color:it.color,transparent:true,opacity:.9});
  const m=new THREE.Mesh(itemGeo,mat);m.position.set(bp.x,bp.y+1,bp.z);scene.add(m);
  items.push({mesh:m,mat,info:it,x:bp.x,y:bp.y+1,z:bp.z,time:0});
  const hp=ITEM_DEFS[0];
  const mat2=new THREE.MeshBasicMaterial({color:hp.color,transparent:true,opacity:.9});
  const m2=new THREE.Mesh(itemGeo,mat2);m2.position.set(bp.x+1,bp.y+1,bp.z);scene.add(m2);
  items.push({mesh:m2,mat:mat2,info:hp,x:bp.x+1,y:bp.y+1,z:bp.z,time:0});
  gs.score+=bossScore;gs.kills++;
  const wasMiniBoss=boss.def.miniBoss||false;const dDrop=boss.def.diamondDrop||0;
  sfxBossDie();showBonus((wasMiniBoss?'⚡ MINI BOSS DEAD! ':'💀 BOSS DEAD! ')+'+'+bossScore);
  scene.remove(bossRoot);disposeObject3D(bossRoot);const wasFinal=boss.def.finalBoss||false,wasDungeonBoss=!!boss.def.dungeonBoss;boss=null;$bossWrap.classList.remove('show');
  if(dDrop>0){const hadDiamond=inv.diamond>0;inv.diamond+=dDrop;updateInvHUD();if(!hadDiamond)unlockAchievement('firstDiamond');setTimeout(()=>showBonus('💎×'+dDrop+' ゲット！'),1000);}
  const wasWaveBoss=!wasMiniBoss&&!wasFinal&&!wasDungeonBoss;
  const dungeonActive=typeof proceduralDungeon!=='undefined'&&proceduralDungeon&&!proceduralDungeon.bossDefeated;
  let dungeonKeyDropped=false;
  if(wasWaveBoss&&!isCreative()&&!dungeonActive&&(inv.dungeonKey||0)<1){
    inv.dungeonKey=1;dungeonKeyDropped=true;updateInvHUD();
    setTimeout(()=>showAlert('🗝 迷宮の鍵を手に入れた！ 左上の「迷宮を開く」から挑戦できる'),1250);
  }
  if(!wasMiniBoss&&!wasFinal)unlockAchievement('bossSlayer');
  if(wasDungeonBoss&&typeof pdOnBossDefeated==='function')pdOnBossDefeated();
  if(dungeonKeyDropped)saveGame();
  if(wasFinal)setTimeout(()=>gameComplete(),2000);
}
function updateBoss(dt){if(!boss)return;const bp=boss.root.position,sc=boss.sc;const dx=P.x-bp.x,dz=P.z-bp.z,dist=Math.hypot(dx,dz);
  // 状態異常（火矢/炎上エンチャント=DoT、氷矢/氷結エンチャント=鈍足）
  if(boss.slowT>0)boss.slowT-=dt;
  if(boss.burnT>0){
    boss.burnT-=dt*(weatherWet?2.2:1); // 雨天は消火が早い
    boss.burnAcc=(boss.burnAcc||0)+dt;
    if(boss.burnAcc>=.7){boss.burnAcc=0;boss.hp-=3;spawnParticles(bp.x,bp.y+sc*.5,bp.z,0xff6622,3);
      boss.hpBar.scale.x=Math.max(.01,boss.hp/boss.maxHp);
      if(boss.hp<=0){killBoss();return;}}
  }
  if(boss.wingL){
    boss.wingTime=(boss.wingTime||0)+dt*(boss.charging?8:3);
    boss.wingL.rotation.z=Math.sin(boss.wingTime)*.22;
    boss.wingR.rotation.z=-boss.wingL.rotation.z;
    boss.core.material.emissiveIntensity=boss.charging?3.5:1.6+.6*Math.sin(boss.wingTime);
  }
  if(boss.flashT>0){boss.flashT-=dt;if(boss.flashT<=0){boss.body.material.emissive.setHex(boss.def.emissive);boss.body.material.emissiveIntensity=.35+boss.phase*.2;boss.head.material.emissive.setHex(boss.def.emissive);boss.head.material.emissiveIntensity=.35+boss.phase*.2;}}const fy=bp.y-(.85*sc);boss.velY-=GRAV*dt;const spd=(2+boss.phase*.8+(gs.wave*.15))*(boss.slowT>0?.5:1);if(boss.charging){const cd=boss.chargeDir;const nx=bp.x+cd.x*12*dt;const nz=bp.z+cd.z*12*dt;if(!overlaps(nx,fy,bp.z,sc*.4,1.7*sc))bp.x=nx;else if(boss.breakCd<=0){tryBossBreakBlock();boss.breakCd=Math.max(.5,1.2-boss.phase*.15);}if(!overlaps(bp.x,fy,nz,sc*.4,1.7*sc))bp.z=nz;else if(boss.breakCd<=0){tryBossBreakBlock();boss.breakCd=Math.max(.5,1.2-boss.phase*.15);}boss.chargeT-=dt;if(boss.chargeT<=0)boss.charging=false;}else if(dist>2){const nx=bp.x+(dx/dist)*spd*dt;const nz=bp.z+(dz/dist)*spd*dt;if(!overlaps(nx,fy,bp.z,sc*.4,1.7*sc))bp.x=nx;if(!overlaps(bp.x,fy,nz,sc*.4,1.7*sc))bp.z=nz;}const ny=fy+boss.velY*dt;if(!overlaps(bp.x,ny,bp.z,sc*.4,1.7*sc)){bp.y=ny+.85*sc;boss.onGround=false;}else{if(boss.velY<0)boss.onGround=true;boss.velY=0;}if(bp.y<-1){const rh=getHeight(Math.floor(bp.x),Math.floor(bp.z));bp.y=rh+1.85*sc;boss.velY=0;boss.onGround=true;}boss.root.rotation.y=Math.atan2(dx,dz);boss.stuckT+=dt;if(boss.stuckT>1.5){const mv=Math.abs(bp.x-boss.lastX)+Math.abs(bp.z-boss.lastZ);if(mv<.3&&boss.onGround){boss.velY=7;if(boss.breakCd<=0){tryBossBreakBlock();boss.breakCd=Math.max(1,2.5-boss.phase*.3);}}boss.lastX=bp.x;boss.lastZ=bp.z;boss.stuckT=0;}boss.atkCd=Math.max(0,boss.atkCd-dt);boss.breakCd=Math.max(0,boss.breakCd-dt);if(dist<2.5*sc&&boss.atkCd<=0&&hasLOS(bp.x,bp.y,bp.z,P.x,P.y+1,P.z)){dmgPlayer(boss.def.dmg+boss.phase*5);boss.atkCd=1.5-boss.phase*.2;}if(!boss.charging){boss.atkPhase=(boss.atkPhase||0)-dt;if(boss.atkPhase<=0){const pats=boss.def.patterns,pat=pats[Math.floor(Math.random()*pats.length)];boss.atkPhase=Math.max(1.2,3-boss.phase*.5);if(pat==='multishot'){[-0.4,0,0.4].forEach(a=>{const ca=Math.atan2(dx,dz)+a;fireBossArrow(bp.x,bp.y+sc,bp.z,bp.x+Math.sin(ca)*20,bp.y+sc,bp.z+Math.cos(ca)*20,boss.def.dmg*.6);});sfxBow();}else if(pat==='omnishot'){for(let a=0;a<8;a++){const ang=(a/8)*Math.PI*2;fireBossArrow(bp.x,bp.y+sc,bp.z,bp.x+Math.sin(ang)*20,bp.y+sc,bp.z+Math.cos(ang)*20,boss.def.dmg*.5);}sfxBow();sfxMagic();}else if(pat==='charge'){if(dist>4){sfxCharge();boss.charging=true;boss.chargeDir={x:dx/dist,z:dz/dist};boss.chargeT=0.6;boss.velY=4;}}else if(pat==='stomp'){if(boss.onGround){boss.velY=8;sfxHammer();}if(dist<6&&hasLOS(bp.x,bp.y,bp.z,P.x,P.y+1,P.z)){dmgPlayer(boss.def.dmg*.8);spawnParticles(bp.x,bp.y,bp.z,boss.def.deathColor,5);}}else if(pat==='aoeBlast'){spawnParticles(bp.x,bp.y+.5,bp.z,boss.def.deathColor,8);if(dist<7&&hasLOS(bp.x,bp.y+sc,bp.z,P.x,P.y+1,P.z)){dmgPlayer(boss.def.dmg*1.2);sfxMagic();}for(const e of enemies){const ed=Math.hypot(e.root.position.x-bp.x,e.root.position.z-bp.z);if(ed<8){e.hp=Math.min(e.hp+2,e.maxHp);const ratio=Math.max(0,e.hp/e.maxHp);e.hpBar.scale.x=Math.max(.01,ratio);e.hpBar.material.color.setHex(ratio>.5?0x44ff44:ratio>.25?0xffaa00:0xff2222);}}}}}boss.hpBar.lookAt(camera.position);updateBossHUD();}
function updateDragon(dt){
  if(!dragon)return;
  const dp=dragon.root.position;
  const px=P.x,py=P.y+1.5,pz=P.z;
  const dx=px-dp.x,dz=pz-dp.z,dist=Math.hypot(dx,dz);
  // Flash recovery
  if(dragon.flashT>0){dragon.flashT-=dt;if(dragon.flashT<=0){dragon.body.material.emissive.setHex(0x001020);dragon.body.material.emissiveIntensity=.3;dragon.head.material.emissive.setHex(0x001020);dragon.head.material.emissiveIntensity=.3;}}
  // Core pulse + wing flap
  dragon.coreT+=dt;
  dragon.core.material.emissiveIntensity=dragon.state==='telegraph'?5.0:(1.8+Math.sin(dragon.coreT*4)*.6);
  dragon.wingL.rotation.z=Math.sin(dragon.coreT*5)*.28;
  dragon.wingR.rotation.z=-Math.sin(dragon.coreT*5)*.28;
  // Face player
  if(dist>0.5)dragon.root.rotation.y=Math.atan2(dx,dz);
  // Contact damage
  dragon.atkCd=Math.max(0,dragon.atkCd-dt);
  if(dragon.atkCd<=0&&Math.hypot(dx,py-dp.y,dz)<2.3){dmgPlayer(25);dragon.atkCd=1.4;}
  // Hover toward player Y (always), clamp underground
  const targetY=Math.min(py,-0.6);
  dp.y+=(targetY-dp.y)*2.5*dt;
  if(dp.y>-0.4)dp.y=-0.4;
  // State machine
  dragon.stateT-=dt;
  if(dragon.state==='prowl'){
    if(dist>2.5){
      const nx=dp.x+(dx/dist)*4*dt;if(!overlaps(nx,dp.y-.3,dp.z,.4,.7))dp.x=nx;
      const nz=dp.z+(dz/dist)*4*dt;if(!overlaps(dp.x,dp.y-.3,nz,.4,.7))dp.z=nz;
    }
    if(dragon.stateT<=0){
      dragon.stateT=2.5+Math.random()*2;
      if(dist<14){dragon.state='telegraph';dragon.stateT=0.75;dragon.chargeDir={x:dx/(dist||1),z:dz/(dist||1)};playTone(120,.2,.15,'sawtooth');}
    }
  }else if(dragon.state==='telegraph'){
    if(dragon.stateT<=0){dragon.state='charge';dragon.stateT=0.45;sfxCharge();}
  }else if(dragon.state==='charge'){
    let wallHit=false;
    const nx=dp.x+dragon.chargeDir.x*18*dt;if(!overlaps(nx,dp.y-.3,dp.z,.4,.7))dp.x=nx;else wallHit=true;
    const nz=dp.z+dragon.chargeDir.z*18*dt;if(!overlaps(dp.x,dp.y-.3,nz,.4,.7))dp.z=nz;else wallHit=true;
    if(dragon.stateT<=0||wallHit){dragon.state='recoil';dragon.stateT=1.8;}
  }else if(dragon.state==='recoil'){
    const nx=dp.x-dragon.chargeDir.x*2*dt;if(!overlaps(nx,dp.y-.3,dp.z,.4,.7))dp.x=nx;
    const nz=dp.z-dragon.chargeDir.z*2*dt;if(!overlaps(dp.x,dp.y-.3,nz,.4,.7))dp.z=nz;
    if(dragon.stateT<=0){dragon.state='prowl';dragon.stateT=2.5+Math.random()*2;}
  }
}

