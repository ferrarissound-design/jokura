const {test,expect}=require('@playwright/test');

test('animal equipment, villager jobs and farm growth use the correct models',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().includes('THREE.WebGLProgram'))errors.push(m.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof tick==='function');
  const result=await page.evaluate(()=>{
    gs.running=true;gs.paused=true;gameMode='creative';
    initWorldNoise(1213);
    P.x=0;P.z=0;P.y=getHeight(0,0)+1;
    for(const kind of Object.keys(ANIMAL_KINDS))createAnimal(.5,.5,kind);
    const feet=mobs.map(m=>{
      const box=new THREE.Box3().setFromObject(m.root);
      return Math.abs(box.min.y-P.y)<.001;
    });
    const sheep=mobs.find(m=>m.kind==='sheep');
    shearNearestSheep();
    const sheared=!sheep.wool.visible;
    sheep.regrowT=.01;updateMobs(.02);
    const regrown=sheep.wool.visible;
    tameNearestWolf();tameNearestHorse();
    const gear=pet.collar.visible&&horse.saddle.visible;
    removePet();removeHorse();
    spawnPetAtPlayer(20,0);spawnHorseAtPlayer(false);
    const restored=pet.collar.visible&&horse.saddle.visible;
    const jobs=['farmer','miner','unemployed'];
    jobs.forEach((job,i)=>_createVillager({name:'アオ'+i,job,position:{x:i-1,y:1,z:-2}}));
    villagesLoadState(villagesSaveState());
    const outfits=villagers.map(v=>[v.name,v.job,!!v.pickaxe,v.body.isMesh,v.head.isMesh]);
    hitHumanoid(villagers[0],1);
    _updateHumanoidFlash(villagers[0],.2);
    const clear=vil=>vil.flashMeshes.every(m=>m.material.emissive.getHex()===0);
    const farm={x:1,y:1,z:1,stage:0,growT:0,mesh:makeFarmMesh(0)};
    farmPlots.push(farm);scene.add(farm.mesh);
    const crops=[farm.mesh];updateFarmPlots(21);crops.push(farm.mesh);updateFarmPlots(25);crops.push(farm.mesh);
    const heights=crops.map(m=>new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).y);
    const props=[makeBedMesh(),makeEnchTableMesh(),makeChestMesh(),makeTrophyMesh(),makeFurnaceMesh(),
      _makeTreasureMesh(1),_makeTreasureMesh(2),_makeTreasureMesh(3),makeMerchantMesh().root];
    props.forEach((m,i)=>{m.position.set(i-4,1,0);scene.add(m);});
    camera.position.set(0,4,9);camera.lookAt(0,2,0);
    renderer.render(scene,camera);
    return {feet,sheared,regrown,gear,restored,outfits,flashEnded:clear(villagers[0]),
      grew:heights[0]<heights[1]&&heights[1]<heights[2]&&farm.stage===2};
  });
  expect(result).toEqual({feet:[true,true,true,true,true],sheared:true,regrown:true,gear:true,restored:true,
    outfits:[['アオ0','farmer',false,true,true],['アオ1','miner',true,true,true],['アオ2','unemployed',false,true,true]],
    flashEnded:true,grew:true});
  expect(errors).toEqual([]);
});
