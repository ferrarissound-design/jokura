const {test,expect}=require('@playwright/test');

test('structure finishes survive world edits without changing shapes or ordinary placements',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.text().includes('THREE.WebGLProgram'))errors.push(msg.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof tick==='function');
  const result=await page.evaluate(()=>{
    initWorldNoise(1213);
    gameMode='creative';
    generateChunk(0,0);
    const themes=SPECIAL_STRUCTURES.filter(s=>s.key!=='walkingFortress');
    const read=()=>themes.map((_,i)=>voxels[vKey(i,35,1)].meta);
    themes.forEach((s,i)=>StructureArt.build(s.key,()=>{
      put(i,35,1,1);
      put(i,36,1,CRYSTAL_BLOCK);
    }));
    try{
      StructureArt.build('skyTemple',()=>{
        put(0,35,2,STAIR_BLOCK,3);
        put(1,35,2,SLAB_BLOCK,0);
        put(2,35,2,1,2);
        throw new Error('end phase');
      });
    }catch(e){if(e.message!=='end phase')throw e;}
    put(3,35,2,1);
    const before=read();
    const saved=JSON.parse(JSON.stringify(packWorldEdits(worldEdits)));
    for(const key of Object.keys(worldEdits.placed))removeBlock(...key.split('|').map(Number));
    resetWorldEdits();unpackWorldEditsInto(worldEdits,saved);
    weMarkChunkGenerated(0,0);applyWorldEdits();
    showChunk(0,0);
    camera.position.set(5,36,12);camera.lookAt(5,36,1);
    renderer.render(scene,camera);
    const chunk=chunks[cKey(0,0)].solidMesh;
    const atlasCount=chunk.material.filter(m=>m.emissiveMap?.image.width===128).length;
    const fort=_wfBuildMesh(),legs=fort.userData.detail.children.filter(c=>c.userData.wfLeg);
    disposeObject3D(fort);
    return {atlasCount,unique:new Set(before).size,restored:JSON.stringify(before)===JSON.stringify(read()),
      metadata:[0,1,2,3].map(x=>voxels[vKey(x,35,2)].meta),legs:legs.length};
  });
  expect(result).toEqual({atlasCount:11,unique:11,restored:true,metadata:[3,0,14,0],legs:6});
  expect(errors).toEqual([]);
});

test('the special structure picker previews all entries and ignores drags',async({page})=>{
  await page.setViewportSize({width:390,height:780});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof tick==='function');
  await page.evaluate(()=>{
    gs.running=true;gs.paused=true;gameMode='creative';
    overlay.classList.add('hide');
    window.picked=[];generateSpecialStructure=key=>window.picked.push(key);
    openStructPanel();
  });
  const buttons=page.locator('#structPanel .structBtn');
  await expect(buttons).toHaveCount(12);
  await page.locator('.structGrid img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
  const rect=await buttons.first().boundingBox();
  await page.mouse.move(rect.x+22,rect.y+70);
  await page.mouse.down();await page.mouse.move(rect.x+22,rect.y+20);await page.mouse.up();
  expect(await page.evaluate(()=>window.picked)).toEqual([]);
  await buttons.last().click();
  expect(await page.evaluate(()=>window.picked)).toEqual(['proceduralDungeon']);
});
