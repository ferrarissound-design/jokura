// 動物の前方は +Z。位置は当たり判定の中心で、足裏は原点から 0.5 下。
// 関節ごとに色をまとめたメッシュを作り、鞍、首輪、羊毛は個別に表示を切り替える。
const AnimalArt=(()=>{
  const dark=0x292135,cream=0xfff2d9,white=0xfffdfa,brass=0xffbd48;
  const sides=[-1,1];
  function part(root,x,y,z,draw){
    const mesh=VoxelArt.paint(root,draw,.01);
    mesh.position.set(x*.01,y*.01,z*.01);
    return mesh;
  }
  function eyes(b,x,y,z,w,h){
    for(const s of sides){
      b(dark,s*x,y,z,w,h,2);
      b(white,s*x-w*.18,y+h*.22,z+1,w*.39,h*.31,.6);
    }
  }
  function feet(root,x,y,z,w,coat,sock,hoof){
    // 右前脚と左後脚が同相になるよう、後ろだけ左右を逆に並べる。
    const count=z===0?2:4;
    const h=y+50;
    return Array.from({length:count},(_,i)=>part(root,[x,-x,-x,x][i],y,i<2?z:-z,b=>{
      b(coat,0,-h*.29,0,w,h*.76,w);
      b(sock,0,-h*.72,0,w*.83,h*.36,w*.85);
      b(hoof,0,-h*.91,w*.075,w*.96,h*.18,w*1.13);
    }));
  }
  function pig(){
    const root=new THREE.Group(),pink=0xf69291,light=0xffb4a5,rose=0xc85668;
    const body=part(root,0,12,-5,b=>{
      b(pink,0,0,0,75,59,84);b(light,0,-23,1,64,18,68);
      b(light,0,29,0,62,6,67);
      for(const s of sides){
        b(0xd97174,s*37,9,-23,3,18,16);b(0xe57880,s*37,17,-11,3,12,10);
      }
      b(rose,0,12,-47,5,5,13);b(pink,4,16,-52,12,4,5);
      b(light,9,21,-52,4,8,5);b(pink,5,25,-52,11,4,5);
    });
    const head=part(root,0,32,39,b=>{
      b(light,0,0,0,56,48,44);b(pink,0,20,0,55,9,45);
      b(rose,0,-8,25,28,16,10);b(pink,0,-6,29,26,14,5);
      for(const s of sides){
        b(0x81364c,s*6,-6,32,5,7,2);
        b(rose,s*21,25,-4,14,16,9,-s*.26);
        b(pink,s*22,28,-1,15,11,6,-s*.26);
        b(0xf0757b,s*21,-6,22,10,5,2);
      }
      eyes(b,16,4,22,6,8);
    });
    return {root,body,head,legs:feet(root,24,0,26,19,pink,light,0x8e4555)};
  }
  function sheep(){
    const root=new THREE.Group(),skin=0xbd855f,face=0x69505a;
    const body=part(root,0,14,-4,b=>{
      b(skin,0,0,0,70,53,83);
      for(const s of sides)b(0xeab889,35*s,8,0,2,16,51);
      b(cream,0,6,-45,15,19,13);
    });
    const wool=part(root,0,17,-4,b=>{
      b(cream,0,0,0,85,60,92);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const rise=(i*i+j*j)%2;
        b(rise?white:0xf7e9d0,i*26,28+rise*4,j*29,28,18,31);
        if(i)b(rise?0xfff7e9:0xeedec3,i*39,rise*6,j*29,16,46,29.6);
      }
      b(white,0,8,-46,24,24,14);
    });
    const head=part(root,0,31,54,b=>{
      b(face,0,0,0,40,38,34);b(0xa07a6a,0,-10,19,22,13,8);
      for(const s of sides){
        b(0x513f50,s*23,4,2,15,9,10,-s*.41);
        b(0xf4ae9a,s*24,4,7,10,4,2,-s*.41);
        b(cream,s*13,17,0,20,14,39);b(dark,s*5,-9,23,3,3,2);
      }
      b(white,0,20,0,17,16,41);eyes(b,11,2,17,6,8);
    });
    return {root,body,head,wool,legs:feet(root,23,2,27,16,skin,face,dark)};
  }
  function chicken(){
    const root=new THREE.Group(),red=0xcc3035;
    const body=part(root,0,-8,-3,b=>{
      b(cream,0,0,0,38,35,45);b(white,0,9,2,35,21,42);
      for(const s of sides){
        b(0xf5ddb1,s*20,0,-4,9,24,30,0,.16);
        b(white,s*22,3,-1,8,20,26,0,.16);
        b(0x296063,s*6,17,-25,11,23,11,0,-.6);
      }
      b(0x1b3644,0,20,-24,8,27,12,0,-.4);
    });
    const head=part(root,0,17,16,b=>{
      b(white,0,0,0,26,27,25);
      b(0xe35335,0,14,0,8,8,20);b(red,0,19,-4,7,8,8);b(red,0,17,7,7,9,7);
      b(red,0,-12,13,8,13,8);
      b(0xe78223,0,-5,17,12,6,10);b(brass,0,-2,18,14,5,13);
      eyes(b,8,4,13,4,6);
    });
    const legs=sides.map(s=>part(root,s*8,-21,0,b=>{
      b(0xe58a25,0,-13,0,5,26,5);b(brass,0,-27,3,10,4,14);
    }));
    return {root,body,head,legs};
  }
  function wolf(){
    const root=new THREE.Group(),fur=0x8394ad,slate=0x434b68;
    const body=part(root,0,12,-4,b=>{
      b(fur,0,0,0,59,48,91);b(cream,0,-16,5,53,20,81);
      b(slate,0,21,-5,45,11,79);
      b(cream,0,4,38,58,54,22);b(white,0,-7,47,31,42,12);
      for(const s of sides)b(0xbac4cd,s*28,12,27,11,27,28,-s*.3);
    });
    const head=part(root,0,40,46,b=>{
      b(fur,0,0,0,47,42,39);b(slate,0,18,-3,41,9,37);
      for(const s of sides){
        b(slate,s*16,26,-6,13,22,12,-s*.12);
        b(0xe7a8a2,s*16,26,0,7,14,2,-s*.12);
        b(cream,s*18,-9,13,16,19,18,-s*.18);
        b(white,s*13,10,20,11,3,2,s*.18);
      }
      b(cream,0,-10,25,24,17,22);b(dark,0,-5,36,15,9,6);
      b(0x6f6471,0,-2,39,8,2,1);eyes(b,12,3,20,7,9);
    });
    const collar=part(root,0,20,42,(b,l)=>{
      b(0xbb1d3f,0,0,0,60,10,41);b(0xf33c40,0,3,0,61,3,42);
      b(brass,0,-6,22,12,12,4,.785);l(0x44ece1,0,-6,24,6,6,2,.785);
    });
    collar.visible=false;
    const tail=part(root,0,24,-45,b=>{
      b(slate,0,6,-12,15,16,31,0,.48);
      b(fur,0,19,-29,17,19,25,0,.89);b(cream,0,31,-36,14,20,14,0,.21);
    });
    return {root,body,head,tail,collar,legs:feet(root,19,4,31,16,fur,cream,slate)};
  }
  function horse(){
    const root=new THREE.Group(),coat=0xa65132,bay=0x763627,mane=0x372032;
    const body=part(root,0,54,0,b=>{
      b(coat,0,0,0,66,63,134);b(bay,0,-25,0,58,22,115);
      b(0xc27043,0,27,-8,58,14,110);
      b(coat,0,41,55,36,80,41,0,.32);
      b(mane,0,47,35,17,74,16,0,.32);
      for(let i=0;i<4;i++)b(i%2?bay:mane,0,25+i*14,25+i*4,20,15,18,0,.31);
      for(const s of sides)b(cream,s*33,13,-46,2,19,25);
    });
    const head=part(root,0,128,74,b=>{
      b(coat,0,0,0,37,45,49);b(cream,0,-3,25,8,37,4);
      b(0xe3a678,0,-14,32,32,23,23);b(bay,0,-22,34,31,9,21);
      b(mane,0,21,-10,22,12,37);
      b(mane,-4,17,14,16,12,26,.29);
      for(const s of sides){
        b(bay,s*12,27,-11,8,21,10,-s*.19);
        b(0xe9a485,s*12,28,-6,4,12,2,-s*.19);
        b(dark,s*9,-12,44,5,5,2);
        b(dark,s*18,5,13,4,9,9);b(white,s*20,7,15,2,4,4);
      }
      eyes(b,13,5,25,6,9);
    });
    const tail=part(root,0,77,-65,b=>{
      b(mane,0,-14,-7,19,34,20,0,.46);b(mane,0,-47,-15,16,46,18);
      b(0x593345,0,-54,-23,9,41,5);
    });
    const saddle=part(root,0,88,-6,b=>{
      b(0x136374,0,-3,0,74,8,74);b(bay,0,4,0,56,13,53);
      for(const s of sides){
        b(0x1a8290,s*35,-15,0,6,32,74);
        b(brass,s*35,-29,0,7,4,75);
        b(mane,s*38,-14,0,4,46,11);b(brass,s*39,-34,0,5,12,18);
        b(bay,0,11,s*24,57,11,10);
      }
    });
    saddle.visible=false;
    return {root,body,head,tail,saddle,legs:feet(root,22,37,49,19,coat,cream,mane)};
  }
  return {pig,sheep,chicken,wolf,horse};
})();
