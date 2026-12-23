const {test,expect}=require('@playwright/test');

test('water and meadow render, rebuild and release their geometry',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.text().includes('THREE.WebGLProgram'))errors.push(msg.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof updateSky==='function'&&typeof tick==='function');
  const result=await page.evaluate(()=>{
    initWorldNoise(43);
    const rec=makeChunkRec(false);
    function put(x,y,z,ti){
      const k=addBlock(x,y,z,ti,false);
      voxels[k].rec=rec;
      rec.keys.add(k);
    }
    for(let x=0;x<8;x++)for(let z=0;z<8;z++)put(x,0,z,0);
    put(2,1,2,WATER_BLOCK);
    put(3,1,2,WATER_BLOCK);
    _showRec(rec);
    const meadow=rec.solidMesh.material.includes(meadowMaterial);
    const count=()=>rec.waterMesh.geometry.index.count/6;
    const faces=[count()];
    camera.position.set(3,4,7);camera.lookAt(3,1,2);
    updateLandscape(250);
    renderer.render(scene,camera);
    let released=0;
    rec.waterMesh.geometry.addEventListener('dispose',()=>released++);
    removeBlock(3,1,2);
    faces.push(count());
    rec.waterMesh.geometry.addEventListener('dispose',()=>released++);
    removeBlock(2,1,2);
    const children=rec.solidMesh.children.length;
    _hideRec(rec);
    _disposeChunkRec(rec);
    return {faces,released,children,meadow};
  });
  expect(result).toEqual({faces:[8,5],released:2,children:0,meadow:true});
  expect(errors).toEqual([]);
});
