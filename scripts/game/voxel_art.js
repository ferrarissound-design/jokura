// 敵と装備で共用する、色と発光を頂点に持たせた箱のバッチ描画。
const VoxelArt=(()=>{
  const cube=new THREE.BoxGeometry(1,1,1);
  function lightShader(shader){
    shader.vertexShader='attribute float shine; varying float vShine;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vShine=shine;');
    shader.fragmentShader='varying float vShine;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance += vColor.rgb*vShine;`);
  }
  // box(色, 中心x,y,z, 幅,高さ,奥行き, Z回転, X回転, Y回転)
  // lit は眼・宝石・溶岩など、自発光させる部分。
  function geometry(draw,scale=1){
    const positions=[],normals=[],colors=[],shine=[],indices=[];
    const v=new THREE.Vector3(),q=new THREE.Quaternion(),rot=new THREE.Euler(),c=new THREE.Color();
    const src=cube.attributes;
    function box(color,x,y,z,w,h,d,rz=0,rx=0,ry=0,glow=0){
      const offset=positions.length/3;
      q.setFromEuler(rot.set(rx,ry,rz));
      c.setHex(color).convertSRGBToLinear();
      for(let i=0;i<src.position.count;i++){
        v.fromBufferAttribute(src.position,i);
        const light=.94+.18*v.y;
        v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(q);
        positions.push((x+v.x)*scale,(y+v.y)*scale,(z+v.z)*scale);
        v.fromBufferAttribute(src.normal,i).applyQuaternion(q);
        normals.push(v.x,v.y,v.z);
        colors.push(c.r*light,c.g*light,c.b*light);
        shine.push(glow||.055);
      }
      for(const i of cube.index.array)indices.push(i+offset);
    }
    function lit(color,x,y,z,w,h,d,rz=0,rx=0,ry=0){
      box(color,x,y,z,w,h,d,rz,rx,ry,1.65);
    }
    draw(box,lit);
    const geo=new THREE.BufferGeometry();
    for(const [name,data,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['shine',shine,1]]){
      geo.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
    }
    geo.setIndex(indices);
    return geo;
  }
  function paint(parent,draw,scale){
    const geo=geometry(draw,scale);
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.74});
    mat.onBeforeCompile=lightShader;
    const mesh=new THREE.Mesh(geo,mat);
    if(parent)parent.add(mesh);
    return mesh;
  }
  return {paint,geometry};
})();
