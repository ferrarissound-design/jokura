const {test,expect}=require('@playwright/test');

test('held weapons, enchantments and loaded arrows follow combat state',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.text().includes('THREE.WebGLProgram'))errors.push(msg.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof tick==='function');
  const result=await page.evaluate(()=>{
    gs.running=true;
    const kinds=[];
    for(const [slot,tier] of [[0,0],[1,0],[1,1],[1,2],[2,0],[2,2],[3,0],[3,2],[4,0],[5,2]]){
      weaponIdx=slot;
      hasIronSword=tier===1;
      hasDiamondSword=hasDiamondHammer=hasDiamondBow=tier===2;
      updateHand(.016,false,false);
      kinds.push(heldRoot.userData.kind);
      renderer.render(scene,camera);
    }
    weaponIdx=1;
    updateHand(.016,false,false);
    const original=heldRoot;
    enchants.fire=true;
    updateHand(.016,false,false);
    const enchanted=heldRoot!==original&&!original.parent;
    weaponIdx=3;
    unlockedWeapons[3]=true;
    gameMode='survival';
    arrowMode='fire';
    Object.assign(inv,{arrow:1,fireArrow:1,iceArrow:1});
    const loaded=[];
    for(let i=0;i<4;i++){
      attackCD=0;
      updateHand(.016,false,false);
      loaded.push(heldRoot.userData.arrow?loadedArrowMode():'empty');
      doAttack();
    }
    gameMode='creative';
    updateHand(.016,false,false);
    const bow=heldRoot;
    WeaponArt.animate(bow,0,1);
    const released=!bow.userData.arrow.visible;
    WeaponArt.animate(bow,0,0);
    fireStaff();
    for(const p of projectiles)p.mesh.position.set(0,0,-2);
    camera.position.set(0,0,0);
    camera.lookAt(0,0,-1);
    renderer.render(scene,camera);
    return {kinds,enchanted,loaded,released,reloaded:bow.userData.arrow.visible,
      shots:projectiles.map(p=>p.staff?'staff':p.fireA?'fire':p.iceA?'ice':'normal'),
      remaining:[inv.arrow,inv.fireArrow,inv.iceArrow]};
  });
  expect(result).toEqual({
    kinds:['fist','sword','ironSword','diamondSword','hammer','diamondHammer','bow','diamondBow','magic','diamondStaff'],
    enchanted:true,loaded:['fire','normal','ice','empty'],released:true,reloaded:true,
    shots:['fire','normal','ice','staff'],remaining:[0,0,0]
  });
  expect(errors).toEqual([]);
});
