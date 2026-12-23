const {test,expect}=require('@playwright/test');

test('enemy visuals keep combat targets and animated joints',async({page})=>{
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.text().includes('THREE.WebGLProgram'))errors.push(msg.text());});
  await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1')?r.continue():r.abort());
  await page.goto('/');
  await page.waitForFunction(()=>typeof tick==='function'&&typeof _cheatSpawnEnemy==='function');
  const result=await page.evaluate(()=>{
    ENEMY_TYPES.forEach((type,i)=>_cheatSpawnEnemy(i));
    const targets=getEnemyMeshes();
    const normal=enemies.map(e=>{
      const ok=[e.head,e.body].every(m=>targets.includes(m)&&m.geometry.isBufferGeometry&&m.material.emissive);
      const rig=e.type.bat?e.lWing&&e.rWing:!e.legL||e.legR;
      return !!(ok&&rig);
    });
    const foes=[...enemies,buildDiamondDragon(),...BOSS_DEFS.map(d=>buildBoss(d,d.scale)),buildBoss(PROCEDURAL_DUNGEON_BOSS,1)];
    const stage=new THREE.Scene();
    for(const [i,e] of foes.entries()){
      e.root.position.set(0,0,-6-i);
      stage.add(e.root);
    }
    stage.add(new THREE.HemisphereLight());
    const view=new THREE.PerspectiveCamera(65,1,.05,60);
    renderer.render(stage,view);
    const ray=new THREE.Raycaster();
    const hits=foes.every(e=>[e.body,e.head].every(target=>{
      const center=target.getWorldPosition(new THREE.Vector3());
      ray.set(center.clone().add(new THREE.Vector3(0,0,10)),new THREE.Vector3(0,0,-1));
      return ray.intersectObject(target,false).length>0;
    }));
    const king=foes.find(e=>e.wingL&&e.mat);
    _colossusBuild();
    const plates=_colossusChest.plates.every(p=>p.children.length>0);
    return {normal,hits,plates,walking:!!enemies[0].legL,dragon:!!(king?.wingR&&king?.core)};
  });
  expect(result).toEqual({normal:Array(12).fill(true),hits:true,plates:true,walking:true,dragon:true});
  expect(errors).toEqual([]);
});
