// ============================================================================
// jokura / crafting.js
// scripts/main.js を機能別に分割したファイルの一部。index.html から three.js の
// 読み込み完了後、下記の順序で <script> として読み込まれ、すべて同一のグローバル
// スコープを共有する（元は単一の boot() 関数だったため、この順序と共有スコープが前提）。
// 読み込み順: state → achievements → crafting → save → ui → audio → world →
//             combat → entities → hud → input → main
// ============================================================================

const $invWood=document.getElementById('invWood');
const $invStone=document.getElementById('invStone');
const $invSand=document.getElementById('invSand');
const $invGrass=document.getElementById('invGrass');
const $invBrick=document.getElementById('invBrick');
const $invArrow=document.getElementById('invArrow');
const $invFireArrow=document.getElementById('invFireArrow');
const $invIceArrow=document.getElementById('invIceArrow');
const $invIce=document.getElementById('invIce');
const $invObsidian=document.getElementById('invObsidian');
const $invCrystal=document.getElementById('invCrystal');
const $invCactus=document.getElementById('invCactus');
const $invMushroom=document.getElementById('invMushroom');
const $invClay=document.getElementById('invClay');
const $invIronOre=document.getElementById('invIronOre');
const $invIronIngot=document.getElementById('invIronIngot');
const $invDiamond=document.getElementById('invDiamond');
const $invDragonCore=document.getElementById('invDragonCore');
const $invSeed=document.getElementById('invSeed');
const $invWheat=document.getElementById('invWheat');
const $invWool=document.getElementById('invWool');
const $treasureInfo=document.getElementById('treasureInfo');
const $craftPanel=document.getElementById('craftPanel');

function updateInvHUD(){
  const q=v=>isCreative()?'∞':v; // creative: everything is infinite
  $invWood.textContent='🪵 WOOD: '+q(inv.wood);
  $invStone.textContent='🪨 STONE: '+q(inv.stone);
  $invSand.textContent='🏖 SAND: '+q(inv.sand);
  $invGrass.textContent='🌿 GRASS: '+q(inv.grass);
  $invBrick.textContent='🧱 BRICK: '+q(inv.brick);
  $invArrow.textContent=(arrowMode==='normal'?'▶':'')+'🏹 ARROW: '+q(inv.arrow);
  $invArrow.classList.toggle('sel',arrowMode==='normal');
  // 特殊矢と固有素材の行は手に入れるまで隠す（HUDを圧迫しないように）
  const optRow=(el,txt,v,sel)=>{if(!el)return;const show=isCreative()||v>0||sel;el.style.display=show?'':'none';el.textContent=(sel?'▶':'')+txt+': '+q(v);if(sel!=null)el.classList.toggle('sel',!!sel);};
  optRow($invFireArrow,'🔥 FIRE ARROW',inv.fireArrow,arrowMode==='fire');
  optRow($invIceArrow,'🧊 ICE ARROW',inv.iceArrow,arrowMode==='ice');
  optRow($invIce,'🧊 ICE',inv.ice,null);
  optRow($invObsidian,'⬛ OBSIDIAN',inv.obsidian,null);
  optRow($invCrystal,'🔮 CRYSTAL',inv.crystal,null);
  optRow($invCactus,'🌵 CACTUS',inv.cactus,null);
  optRow($invMushroom,'🍄 MUSHROOM',inv.mushroom,null);
  optRow($invClay,'🟤 CLAY',inv.clay,null);
  optRow($invIronOre,'🔶 IRON ORE',inv.ironOre,null);
  optRow($invIronIngot,'🔩 IRON INGOT',inv.ironIngot,null);
  $invDiamond.textContent='💎 DIAMOND: '+q(inv.diamond);
  $invDragonCore.textContent='💠 DRAGON CORE: '+q(inv.dragonCore);
  const dungeonKeyRow=document.getElementById('invDungeonKey');
  if(dungeonKeyRow)dungeonKeyRow.textContent='🗝 DUNGEON KEY: '+q(inv.dungeonKey||0);
  if($invSeed)$invSeed.textContent='🌱 SEED: '+q(inv.seed);
  if($invWheat)$invWheat.textContent='🌾 WHEAT: '+q(inv.wheat);
  if($invWool)$invWool.textContent='🧶 WOOL: '+q(inv.wool);
  // クリエイティブでは個数を表示しない（∞の羅列を避け、CREATIVEバッジに集約）
  const tc=document.getElementById('torchCount');if(tc)tc.textContent=isCreative()?'':(inv.torch>0?inv.torch:'');
  const slc=document.getElementById('slabCount');if(slc)slc.textContent=isCreative()?'':(inv.slab>0?inv.slab:'');
  const stc=document.getElementById('stairCount');if(stc)stc.textContent=isCreative()?'':(inv.stair>0?inv.stair:'');
  const glc=document.getElementById('glassCount');if(glc)glc.textContent=isCreative()?'':(inv.glass>0?inv.glass:'');
  const wbc=document.getElementById('woolBlockCount');if(wbc)wbc.textContent=isCreative()?'':(inv.woolBlock>0?inv.woolBlock:'');
  const tnc=document.getElementById('tntCount');if(tnc)tnc.textContent=isCreative()?'':(inv.tnt>0?inv.tnt:'');
  if(typeof updateCrustBombBtn==='function')updateCrustBombBtn();
  if(typeof updateTsarBombBtn==='function')updateTsarBombBtn();
  if(typeof updateLonginusBtn==='function')updateLonginusBtn();
  if(typeof updateRailgunBtn==='function')updateRailgunBtn();
  if(typeof updateDungeonKeyBtn==='function')updateDungeonKeyBtn();
  if(typeof renderBagIfOpen==='function')renderBagIfOpen();
}

// ─── 矢の切替（通常/火矢/氷矢）: 左のARROW行タップ or Rキー ───
function setArrowMode(m){
  if(m!=='normal'&&!isCreative()&&inv[m==='fire'?'fireArrow':'iceArrow']<=0){showBonus(m==='fire'?'🔥 火矢がない！🪵×2+⬛×1でクラフト':'🧊 氷矢がない！🪵×2+🧊×1でクラフト');return;}
  arrowMode=m;updateInvHUD();
  showBonus(m==='fire'?'🔥 火矢を装填（命中で炎上）':m==='ice'?'🧊 氷矢を装填（命中で鈍足）':'🏹 通常の矢を装填');
  playTone(700,.08,.08,'sine');
}
function cycleArrowMode(){
  if(!gs.running||gs.paused)return;
  const order=['normal','fire','ice'];
  let i=order.indexOf(arrowMode);
  for(let s=0;s<order.length;s++){
    i=(i+1)%order.length;const m=order[i];
    if(m==='normal'||isCreative()||inv[m==='fire'?'fireArrow':'iceArrow']>0){arrowMode=m;updateInvHUD();showBonus(m==='fire'?'🔥 火矢を装填':m==='ice'?'🧊 氷矢を装填':'🏹 通常の矢を装填');playTone(700,.08,.08,'sine');return;}
  }
}
const $armorLabel=document.getElementById('armorLabel');
function armorPct(){if(!armor)return 0;return Math.max(0,Math.ceil(armor.dur/ARMOR_DEFS[armor.tier].maxDur*100));}
function updateArmorHUD(){
  if(!$armorLabel)return;
  if(!armor){$armorLabel.style.display='none';return;}
  const def=ARMOR_DEFS[armor.tier];
  $armorLabel.style.display='block';
  $armorLabel.style.color=def.hudColor;
  $armorLabel.textContent=def.name+' '+(isCreative()?'∞':armorPct()+'%');
}
function equipArmor(tier){
  const def=ARMOR_DEFS[tier];if(!def)return;
  armor={tier,dur:def.maxDur};
  updateArmorHUD();
  showAlert(def.name+' 装備！ 被ダメージ-'+Math.round(def.cut*100)+'%');
  unlockAchievement('firstArmor');
  playTone(500,.12,.12,'square');setTimeout(()=>playTone(750,.1,.1,'square'),110);
}

const FIRST_FIND_ALERTS={
  ice:'🧊 氷を入手！氷矢の素材だ（上を歩くと滑る）',
  obsidian:'⬛ 黒曜石を入手！火矢の素材だ',
  crystal:'🔮 水晶を入手！強化台の射程強化に使える',
  cactus:'🌵 サボテンを入手！ジュースにできる',
  mushroom:'🍄 キノコを入手！シチューにできる',
  clay:'🟤 粘土を入手！レンガの素材だ',
  ironOre:'🔶 鉄鉱石を入手！🔥かまど(🪨×12)で精錬しよう',
  judgmentCore:'✨ 神罰核を入手！ LONGINUSが世界を貫いた最深部に眠るレア素材',
};
function addMaterial(ti){
  const mat=BLOCK_MAT_MAP[ti];if(!mat)return;
  if(mat==='diamond'&&inv.diamond===0)showAlert('💎 DIAMOND FOUND!');
  if(FIRST_FIND_ALERTS[mat]&&inv[mat]===0)showAlert(FIRST_FIND_ALERTS[mat]);
  inv[mat]++;updateInvHUD();
  if(mat==='diamond')unlockAchievement('firstDiamond');
  if(inv.ice>0&&inv.obsidian>0&&inv.crystal>0&&inv.cactus>0&&inv.mushroom>0&&inv.clay>0)unlockAchievement('biomeCollector');
}

function canCraft(recipe){
  if(isCreative())return true; // creative: no materials needed
  for(const[k,v] of Object.entries(recipe.needs)){if(inv[k]<v)return false;}
  return true;
}

const MATERIAL_LABELS={
  wood:'🪵 WOOD',
  stone:'🪨 STONE',
  sand:'🏖 SAND',
  grass:'🌿 GRASS',
  brick:'🧱 BRICK',
  arrow:'🏹 ARROW',
  diamond:'💎 DIAMOND',
  dragonCore:'💠 DRAGON CORE',
  dungeonKey:'🗝 DUNGEON KEY',
  slab:'⬜ SLAB',
  stair:'🪜 STAIRS',
  seed:'🌱 SEED',
  wheat:'🌾 WHEAT',
  wool:'🧶 WOOL',
  fireArrow:'🔥 FIRE ARROW',
  iceArrow:'🧊 ICE ARROW',
  ice:'🧊 ICE',
  obsidian:'⬛ OBSIDIAN',
  crystal:'🔮 CRYSTAL',
  cactus:'🌵 CACTUS',
  mushroom:'🍄 MUSHROOM',
  clay:'🟤 CLAY',
  ironOre:'🔶 IRON ORE',
  ironIngot:'🔩 IRON INGOT',
  glass:'🪟 GLASS',
  woolBlock:'🧶 WOOL BLOCK',
  tnt:'💣 TNT',
  steak:'🍖 STEAK',
  crustBomb:'🌋 地殻貫通爆弾',
  tsarBomba:'☢ ツァーリ・ボンバ',
  longinus:'🔱 LONGINUS',
  judgmentCore:'✨ JUDGMENT CORE',
  railgun:'🚀 RAILGUN',
  meat:'🥩 MEAT'
};

function getMissingMaterialsText(recipe){
  const lacks=[];
  for(const[k,v] of Object.entries(recipe.needs)){
    const cur=inv[k]||0;
    if(cur<v){const label=MATERIAL_LABELS[k]||k.toUpperCase();lacks.push(label+' '+cur+'/'+v);}
  }
  return lacks.join('  ');
}

function applyIronSword(){
  hasIronSword=true;
  unlockedWeapons[1]=true;
  if(hasDiamondSword)return; // ダイヤ剣が上位: 性能・表示は上書きしない
  WEAPONS[1].name='🔩 Iron Sword';WEAPONS[1].dmg=5;WEAPONS[1].cd=0.38;
  if(weaponIdx===1){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='🔩 Iron Sword';}
}
function resetSwordStats(){
  WEAPONS[1].name='⚔ Sword';WEAPONS[1].dmg=3;WEAPONS[1].cd=0.4;
  if(weaponIdx===1){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='⚔ Sword';}
}
function applyDiamondSword(){
  hasDiamondSword=true;
  WEAPONS[1].name='💎 Diamond Sword';WEAPONS[1].dmg=8;WEAPONS[1].cd=0.35;
  unlockedWeapons[1]=true;
  if(weaponIdx===1){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='💎 Diamond Sword';}
}
function applyDiamondBow(){
  hasDiamondBow=true;
  WEAPONS[3].name='💎 Diamond Bow';WEAPONS[3].dmg=9;WEAPONS[3].cd=0.5;
  unlockedWeapons[3]=true;
  if(weaponIdx===3){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='💎 Diamond Bow';}
}
function applyDiamondStaff(){
  hasDiamondStaff=true;
  unlockedWeapons[5]=true;
  if(weaponIdx===5){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='🔮 Diamond Staff';}
}
function applyDiamondHammer(){
  hasDiamondHammer=true;
  WEAPONS[2].name='💎 Diamond Hammer';WEAPONS[2].dmg=18;WEAPONS[2].cd=1.1;WEAPONS[2].range=4.5;WEAPONS[2].type='hammer';
  unlockedWeapons[2]=true;
  if(weaponIdx===2){const wl=document.getElementById('weaponLabel');if(wl)wl.textContent='💎 Diamond Hammer';}
}
function doCraft(idx){
  const r=CRAFT_RECIPES[idx];if(!r)return;
  if(r.wi>=0&&unlockedWeapons[r.wi])return;
  if(r.wi===-6&&hasDiamondSword)return;
  if(r.wi===-7&&hasDiamondBow)return;
  if(r.wi===-8&&hasDiamondStaff)return;
  if(r.wi===-10&&hasDiamondHammer)return;
  if(r.wi===-26&&(hasIronSword||hasDiamondSword))return; // ダイヤ剣所持なら鉄の剣は不要
  if(r.armorTier!=null&&armor&&armor.tier===r.armorTier&&armor.dur>=ARMOR_DEFS[r.armorTier].maxDur)return;
  if(!isCreative()&&r.req!=null&&!unlockedWeapons[r.req]){showBonus('先に'+WEAPONS[r.req].name+'を入手しよう');playTone(200,.1,.08,'sawtooth');closeCraftPanel();return;}
  if(!canCraft(r)){showBonus('素材が足りない…');playTone(200,.1,.08,'sawtooth');closeCraftPanel();return;}
  if(!isCreative())for(const[k,v] of Object.entries(r.needs))inv[k]-=v;
  if(r.wi===-1){chestCount++;updateChestHUD();showBonus('📦 チェスト×'+chestCount);}
  else if(r.wi===-2){bedCount++;updateBedHUD();showBonus('🛏 ベッド×'+bedCount);}
  else if(r.wi===-3){inv.brick+=3;showBonus('🧱 レンガ×3 CRAFTED!');}
  else if(r.wi===-4){P.hp=Math.min(P.maxHp,P.hp+30);showBonus('💊 HP+30 HEALED!');}
  else if(r.wi===-5){inv.arrow+=10;showBonus('🏹 矢×10 CRAFTED!');}
  else if(r.wi===-11){inv.torch+=4;showBonus('🔥 トーチ×4 CRAFTED!');}
  else if(r.wi===-12){inv.slab+=4;showBonus('⬜ ハーフブロック×4 CRAFTED!');}
  else if(r.wi===-13){inv.stair+=4;showBonus('🪜 階段×4 CRAFTED!');}
  else if(r.wi===-17){inv.seed+=4;showBonus('🌱 種×4 CRAFTED!');}
  else if(r.wi===-18){P.hp=Math.min(P.maxHp,P.hp+10);P.food=Math.min(100,P.food+50);showBonus('🍞 パン FOOD+50 HP+10!');}
  else if(r.wi===-20){inv.fireArrow+=10;showBonus('🔥 火矢×10 CRAFTED! ARROW表示タップ/Rで装填');}
  else if(r.wi===-21){inv.iceArrow+=10;showBonus('🧊 氷矢×10 CRAFTED! ARROW表示タップ/Rで装填');}
  else if(r.wi===-22){P.hp=Math.min(P.maxHp,P.hp+20);P.food=Math.min(100,P.food+35);showBonus('🍄 シチュー FOOD+35 HP+20!');}
  else if(r.wi===-23){P.food=Math.min(100,P.food+25);showBonus('🌵 ジュース FOOD+25!');}
  else if(r.wi===-24){inv.brick+=4;showBonus('🧱 レンガ×4 CRAFTED!');}
  else if(r.wi===-28){inv.woolBlock+=4;showBonus('🧶 ウールブロック×4 CRAFTED!');}
  else if(r.wi===-29){inv.tnt+=2;showBonus('💣 TNT ×2 CRAFTED!');}
  else if(r.wi===-30){inv.crustBomb+=1;showAlert('🌋 地殻貫通爆弾 CRAFTED! 飛行中に N / 投下ボタンで使用');playTone(70,.22,.2,'sawtooth');setTimeout(()=>playTone(52,.3,.22,'sawtooth'),160);}
  else if(r.wi===-31){inv.tsarBomba+=1;showAlert('☢ ツァーリ・ボンバ CRAFTED! M / ☢ボタンで設置 or 飛行中に投下');playTone(60,.3,.24,'sawtooth');setTimeout(()=>playTone(45,.4,.22,'sawtooth'),200);}
  else if(r.wi===-32){inv.longinus+=1;showAlert('🔱 LONGINUS CRAFTED! L / 🔱ボタンで狙いを定め、天より神罰を下す');playTone(1400,.28,.16,'sine');setTimeout(()=>playTone(220,.4,.22,'sawtooth'),240);setTimeout(()=>playTone(90,.5,.2,'sine'),420);}
  else if(r.wi===-33){inv.railgun+=1;showAlert('🚀 RAILGUN CRAFTED! K / 🚀ボタンでチャージ→自動発射、射線上を貫通する');playTone(1800,.1,.12,'sawtooth');setTimeout(()=>playTone(2600,.08,.1,'sawtooth'),90);setTimeout(()=>playTone(60,.32,.24,'square'),190);}
  else if(r.wi===-19){enchTableCount++;updateEnchTableHUD();showBonus('⚒ 強化台×'+enchTableCount+'  X/PLACE長押しで設置！');}
  else if(r.wi===-25){furnaceCount++;updateFurnaceHUD();showBonus('🔥 かまど×'+furnaceCount+'  X/PLACE長押しで設置！');}
  else if(r.wi===-26){applyIronSword();showAlert('🔩 IRON SWORD CRAFTED!');playTone(1000,.18,.18,'square');setTimeout(()=>playTone(1300,.14,.16,'square'),140);setTimeout(()=>playTone(1600,.1,.14,'square'),280);}
  else if(r.wi===-6){applyDiamondSword();showAlert('💎 DIAMOND SWORD CRAFTED!');playTone(1400,.2,.2,'sine');setTimeout(()=>playTone(1800,.15,.2,'sine'),150);setTimeout(()=>playTone(2200,.1,.2,'sine'),300);}
  else if(r.wi===-7){applyDiamondBow();showAlert('💎 DIAMOND BOW CRAFTED!');playTone(1600,.2,.2,'triangle');setTimeout(()=>playTone(2000,.15,.2,'triangle'),150);setTimeout(()=>playTone(2400,.1,.2,'triangle'),300);}
  else if(r.wi===-8){applyDiamondStaff();showAlert('🔮 DIAMOND STAFF CRAFTED!');playTone(2400,.2,.15,'sine');setTimeout(()=>playTone(3200,.15,.12,'sine'),120);setTimeout(()=>playTone(1800,.1,.1,'sine'),240);}
  else if(r.wi===-9){trophyCount++;updateTrophyHUD();showAlert('🏆 ダイヤドラゴン像 CRAFTED! 拠点に飾ろう！');playTone(2000,.2,.15,'sine');setTimeout(()=>playTone(2600,.15,.12,'sine'),130);setTimeout(()=>playTone(3200,.1,.1,'sine'),260);}
  else if(r.wi===-10){applyDiamondHammer();showAlert('💎 DIAMOND HAMMER CRAFTED!');playTone(900,.15,.2,'square');setTimeout(()=>playTone(700,.15,.18,'square'),120);setTimeout(()=>playTone(1100,.1,.15,'square'),240);}
  else if(r.armorTier!=null){equipArmor(r.armorTier);}
  else{unlockedWeapons[r.wi]=true;showBonus('🛠 '+r.name+' CRAFTED!');}
  if(r.wi===1)unlockAchievement('firstSword');
  else if(r.wi===2)unlockAchievement('firstHammer');
  else if(r.wi===3)unlockAchievement('firstBow');
  updateInvHUD();if(r.wi!==-6&&r.wi!==-7&&r.wi!==-8&&r.wi!==-9&&r.wi!==-26&&r.armorTier==null){playTone(800,.15,.12,'sine');setTimeout(()=>playTone(1000,.1,.1,'sine'),120);}
  closeCraftPanel();
}

// inventory.webp は 8×8 マスの図版。アイコンの表示に追加の WebGL は使わない。
const itemSprites=`
  grass stone sand wood brick torch slab stair
  glass woolBlock hp score egg diamond crystal ironOre
  ironIngot obsidian dragonCore judgmentCore ice cactus mushroom clay
  juice chest bed furnace altar trophy fist sword
  hammer bow magic ironSword diamondSword diamondBow diamondStaff diamondHammer
  arrow fireArrow iceArrow armor0 armor1 armor2 armor3 dungeonKey
  meat steak wheat seed wool bread stew map
  railgun longinus worldEater
`.trim().split(/\s+/);
const recipeArt=[
  null,'chest','bed','brick','hp','arrow','diamondSword','diamondBow','diamondStaff','trophy',
  'diamondHammer','torch','slab','stair','armor0','armor1','armor2','seed','bread','altar',
  'fireArrow','iceArrow','stew','juice','brick','furnace','ironSword','armor3','woolBlock',
  'tnt','crustBomb','tsarBomba','longinus','railgun'
];
function itemIcon(kind){
  const src={tnt:'assets/bombs/tnt.webp',prox:'assets/bombs/prox.webp',crustBomb:'assets/bombs/crust.webp',tsarBomba:'assets/bombs/tsar.webp'}[kind];
  if(src)return '<img class="itemArt" src="'+src+'" alt="">';
  const i=itemSprites.indexOf(kind);
  if(i<0)return '';
  return '<span aria-hidden="true" class="itemArt" style="background-position:'+(i%8*100/7)+'% '+(Math.floor(i/8)*100/7)+'%"></span>';
}
function addRecipeRow(r,action,done='',missing=''){
  const el=document.createElement('button');
  el.type='button';
  el.className='citem'+(done?' done':missing?' locked':'');
  el.disabled=!!(done||missing);
  const kind=r.give?Object.keys(r.give)[0]:r.wi<0?recipeArt[-r.wi]:['','sword','hammer','bow','magic'][r.wi];
  const label=document.createElement('span'),detail=document.createElement('small');
  label.textContent=r.name.replace(/^\S+\s+/,'');
  detail.textContent=done||r.desc+(missing?'　／　'+missing:'');
  label.appendChild(detail);
  el.innerHTML=itemIcon(kind);
  el.appendChild(label);
  if(!el.disabled)bindTapSafe(el,action);
  $craftPanel.appendChild(el);
}
function craftedStatus(r){
  if(r.wi>=0&&unlockedWeapons[r.wi])return '作成済み';
  if(r.wi===-6&&hasDiamondSword||r.wi===-7&&hasDiamondBow||r.wi===-8&&hasDiamondStaff||
    r.wi===-10&&hasDiamondHammer||r.wi===-26&&hasIronSword)return '作成済み';
  if(r.wi===-26&&hasDiamondSword)return 'ダイヤの剣を所持';
  if(r.wi===-9&&trophyCount>0)return '作成済み ×'+trophyCount;
  if(r.armorTier!=null&&armor&&armor.tier===r.armorTier&&armor.dur>=ARMOR_DEFS[r.armorTier].maxDur)return '装備中';
  return '';
}
function buildCraftPanel(){
  const scroll=$craftPanel.scrollTop;
  $craftPanel.innerHTML='<div class="craftHeading">クラフト<button type="button" aria-label="クラフトを閉じる">×</button></div>';
  bindTapSafe($craftPanel.querySelector('button'),closeCraftPanel);
  CRAFT_RECIPES.forEach((r,i)=>{
    const done=craftedStatus(r);
    let missing='';
    if(r.req!=null&&!unlockedWeapons[r.req])missing='必要 '+WEAPONS[r.req].name;
    else if(!done&&!canCraft(r))missing='不足 '+getMissingMaterialsText(r);
    addRecipeRow(r,()=>doCraft(i),done,missing);
  });
  if(_furnaceNearby()){
    const hd=document.createElement('div');hd.className='citem header';hd.textContent='精錬（かまど）';$craftPanel.appendChild(hd);
    SMELT_RECIPES.forEach((r,i)=>addRecipeRow(r,()=>doSmelt(i),'',canCraft(r)?'':'不足 '+getMissingMaterialsText(r)));
    const chd=document.createElement('div');chd.className='citem header';chd.textContent='調理（かまど）';$craftPanel.appendChild(chd);
    COOK_RECIPES.forEach((r,i)=>addRecipeRow(r,()=>doCook(i),'',canCook(r)?'':'不足 '+getMissingFoodText(r)));
  }
  // ⚒強化台の近くにいるときだけ武器強化メニューを追加
  if(_enchTableNearby()){
    const hd=document.createElement('div');hd.className='citem header';hd.textContent='⚒ 武器強化（強化台）';$craftPanel.appendChild(hd);
    ENCHANT_DEFS.forEach((d,i)=>{
      const el=document.createElement('div');el.className='citem';
      const lv=enchLevel(d);
      if(lv>=d.max){el.classList.add('done');el.textContent='✨ '+d.icon+' '+d.name+(d.max>1?' Lv'+lv:'')+' MAX';}
      else{
        const cost=d.cost(lv+1);
        const afford=isCreative()||Object.entries(cost).every(([k,v])=>(inv[k]||0)>=v);
        const label=d.icon+' '+d.name+(d.max>1?' Lv'+(lv+1):'')+' ('+enchCostText(cost)+')';
        if(afford){el.textContent='🔵 '+label;bindTapSafe(el,()=>doEnchant(i));}
        else{el.classList.add('locked');el.textContent='🔒 '+label;}
      }
      $craftPanel.appendChild(el);
    });
  }
  $craftPanel.scrollTop=scroll;
}
function doSmelt(i){
  const r=SMELT_RECIPES[i];if(!r)return;
  if(!_furnaceNearby()){showBonus('🔥 かまどの近くでのみ精錬できる');return;}
  if(!canCraft(r)){showBonus('素材が足りない…');playTone(200,.1,.08,'sawtooth');return;}
  if(!isCreative())for(const[k,v]of Object.entries(r.needs))inv[k]-=v;
  for(const[k,v]of Object.entries(r.give))inv[k]+=v;
  unlockAchievement('firstSmelt');
  updateInvHUD();
  showBonus(r.name+' 精錬完了！');
  playTone(600,.12,.12,'square');setTimeout(()=>playTone(900,.1,.1,'square'),110);
  buildCraftPanel(); // 連続精錬できるようパネルは開いたまま更新
}
// 調理: 'meat' はインベントリ外のカウンタなので専用アクセサ経由で扱う
function foodGet(k){return k==='meat'?meat:(inv[k]||0);}
function foodAdd(k,v){if(k==='meat'){meat=Math.max(0,meat+v);updateMeatHUD();}else{inv[k]=(inv[k]||0)+v;}}
function canCook(r){if(isCreative())return true;for(const[k,v]of Object.entries(r.needs)){if(foodGet(k)<v)return false;}return true;}
function getMissingFoodText(r){
  const lacks=[];
  for(const[k,v]of Object.entries(r.needs)){const cur=foodGet(k);if(cur<v){const label=MATERIAL_LABELS[k]||k.toUpperCase();lacks.push(label+' '+cur+'/'+v);}}
  return lacks.join('  ');
}
function doCook(i){
  const r=COOK_RECIPES[i];if(!r)return;
  if(!_furnaceNearby()){showBonus('🔥 かまどの近くでのみ調理できる');return;}
  if(!canCook(r)){showBonus('素材が足りない…');playTone(200,.1,.08,'sawtooth');return;}
  if(!isCreative())for(const[k,v]of Object.entries(r.needs))foodAdd(k,-v);
  for(const[k,v]of Object.entries(r.give))foodAdd(k,v);
  unlockAchievement('firstCook');
  updateInvHUD();updateMeatHUD();
  showBonus(r.name+' 調理完了！');
  playTone(700,.12,.1,'sine');setTimeout(()=>playTone(950,.1,.08,'sine'),100);
  buildCraftPanel(); // 連続調理できるようパネルは開いたまま更新
}
function doEnchant(i){
  const d=ENCHANT_DEFS[i];if(!d)return;
  const lv=enchLevel(d);if(lv>=d.max)return;
  if(!_enchTableNearby()){showBonus('⚒ 強化台の近くでのみ強化できる');return;}
  const cost=d.cost(lv+1);
  if(!isCreative()){
    for(const[k,v]of Object.entries(cost)){if((inv[k]||0)<v){showBonus('素材が足りない…');playTone(200,.1,.08,'sawtooth');return;}}
    for(const[k,v]of Object.entries(cost))inv[k]-=v;
  }
  if(d.key==='fire')enchants.fire=true;
  else if(d.key==='frost')enchants.frost=true;
  else enchants[d.key]=lv+1;
  unlockAchievement('firstEnchant');
  updateInvHUD();
  showAlert(d.icon+' '+d.name+(d.max>1?' Lv'+(lv+1):'')+'！ '+d.effect);
  playTone(1500,.15,.15,'sine');setTimeout(()=>playTone(2000,.12,.12,'sine'),120);setTimeout(()=>playTone(2600,.1,.1,'sine'),240);
  buildCraftPanel(); // 連続強化できるようパネルは開いたまま更新
}
function openCraftPanel(){if(!gs.running)return;buildCraftPanel();$craftPanel.classList.add('open');}
function closeCraftPanel(){$craftPanel.classList.remove('open');}
function toggleCraftPanel(){if($craftPanel.classList.contains('open'))closeCraftPanel();else openCraftPanel();}

function unlockWeaponByDrop(wi){
  if(wi>=0&&wi<unlockedWeapons.length&&!unlockedWeapons[wi])unlockedWeapons[wi]=true;
}

const $craftBtn=document.getElementById('craftBtn');
let _craftBtnLastT=0;
function _onCraftBtnTap(){const now=Date.now();if(now-_craftBtnLastT<100)return;_craftBtnLastT=now;toggleCraftPanel();}
const HAS_POINTER_EVENTS='PointerEvent' in window;
function bindTapSafe(el,fn){
  let lockUntil=0,pointerId=null,startX=0,startY=0,moved=false;
  const run=(e)=>{
    const now=performance.now();
    if(now<lockUntil)return;
    lockUntil=now+350;
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  };
  if(HAS_POINTER_EVENTS){
    el.addEventListener('pointerdown',(e)=>{
      if(pointerId!==null||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
      pointerId=e.pointerId;startX=e.clientX;startY=e.clientY;moved=false;
      try{el.setPointerCapture(e.pointerId);}catch(_){}
    });
    el.addEventListener('pointermove',(e)=>{
      if(e.pointerId===pointerId&&Math.hypot(e.clientX-startX,e.clientY-startY)>10)moved=true;
    });
    el.addEventListener('pointerup',(e)=>{
      if(e.pointerId!==pointerId)return;
      pointerId=null;if(!moved)run(e);
    });
    el.addEventListener('pointercancel',()=>{pointerId=null;moved=true;});
    // キーボードからの click は pointerup を伴わない。
    el.addEventListener('click',e=>{if(e.detail===0)run(e);});
  }else el.addEventListener('click',run);
}

bindTapSafe($craftBtn,_onCraftBtnTap);
// ARROW行タップで装填する矢を切替（PCはRキーでも可）
if($invArrow)bindTapSafe($invArrow,()=>setArrowMode('normal'));
if($invFireArrow)bindTapSafe($invFireArrow,()=>setArrowMode('fire'));
if($invIceArrow)bindTapSafe($invIceArrow,()=>setArrowMode('ice'));
document.addEventListener('pointerdown',(e)=>{if(!$craftPanel.classList.contains('open'))return;if(e.target.closest('#craftPanel')||e.target.closest('#craftBtn,#hmCraftBtn'))return;closeCraftPanel();},{passive:true});

function resetInv(){
  inv.wood=0;inv.stone=0;inv.sand=0;inv.grass=0;inv.brick=0;inv.arrow=0;inv.fireArrow=0;inv.iceArrow=0;inv.diamond=0;inv.dragonCore=0;inv.torch=0;inv.slab=0;inv.stair=0;inv.seed=0;inv.wheat=0;inv.wool=0;
  inv.ice=0;inv.obsidian=0;inv.crystal=0;inv.cactus=0;inv.mushroom=0;inv.clay=0;
  inv.ironOre=0;inv.ironIngot=0;inv.glass=0;inv.woolBlock=0;inv.tnt=0;inv.steak=0;inv.crustBomb=0;inv.tsarBomba=0;inv.longinus=0;inv.judgmentCore=0;inv.railgun=0;inv.dungeonKey=0;
  arrowMode='normal';resetEnchants();
  hasDiamondSword=false;hasIronSword=false;
  WEAPONS[1].name='⚔ Sword';WEAPONS[1].dmg=3;WEAPONS[1].cd=0.4;
  hasDiamondBow=false;
  WEAPONS[3].name='🏹 Bow';WEAPONS[3].dmg=4;WEAPONS[3].cd=0.7;
  hasDiamondStaff=false;
  hasDiamondHammer=false;
  WEAPONS[2].name='🔨 Hammer';WEAPONS[2].dmg=6;WEAPONS[2].cd=0.8;WEAPONS[2].range=3;WEAPONS[2].type='melee';
  for(let i=0;i<unlockedWeapons.length;i++)unlockedWeapons[i]=(i===0);
  armor=null;updateArmorHUD();
  updateInvHUD();
}
