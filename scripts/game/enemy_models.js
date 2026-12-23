// 敵の造形。攻撃判定に使う頭と胴は従来の BoxGeometry のまま。
// 装飾は可動部ごとに一つのジオメトリにまとめ、判定対象から外す。
const EnemyArt=(()=>{
  const cube=new THREE.BoxGeometry(1,1,1);
  const ink=0x181629,bone=0xffeed1,gold=0xffbc42,brass=0xa65023,steel=0x48516b;
  const sides=[-1,1];
  // 全個体で共有する小さい濃淡マップ。乱数はゲーム本体から分離。
  const pixels=new Uint8Array(16*16*4);
  for(let i=0;i<256;i++){
    const n=hash2i(i%16,i>>4,7921)>>>24;
    const v=n<34?163:n<104?211:255;
    pixels.set([v,v,v,255],4*i);
  }
  const grain=new THREE.DataTexture(pixels,16,16,THREE.RGBAFormat);
  grain.magFilter=THREE.NearestFilter;
  grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;

  function skin(mesh,color){
    mesh.material.color.setHex(color).convertSRGBToLinear();
    mesh.material.map=grain;
    mesh.material.emissive.multiplyScalar(.32);
  }
  function lightShader(shader){
    shader.vertexShader='attribute float shine; varying float vShine;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vShine=shine;');
    shader.fragmentShader='varying float vShine;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance += vColor.rgb*vShine;`);
  }
  // box(色, 中心x,y,z, 幅,高さ,奥行き, Z回転, X回転, Y回転)
  // lit は眼・宝石・溶岩など、自発光させる部分。
  function paint(parent,draw,scale=1){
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
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.74});
    mat.onBeforeCompile=lightShader;
    const mesh=new THREE.Mesh(geo,mat);
    parent.add(mesh);
    return mesh;
  }
  function group(parent,x,y,z){
    const node=new THREE.Group();node.position.set(x,y,z);parent.add(node);return node;
  }
  function gem(b,l,x,y,z,r,color){
    b(ink,x,y,z,r*1.4,r*1.4,r*.5,.785);
    b(gold,x,y,z+.19*r,r*1.19,r*1.19,r*.38,.785);
    l(color,x,y,z+.34*r,r*.86,r*.86,r*.4,.785);
    l(0xffffff,x-.12*r,y+.14*r,z+.54*r,.24*r,.24*r,.05*r,.785);
  }
  function eyes(b,l,x,y,z,w,color){
    for(const s of sides){
      b(ink,x*s,y,z,w,w*.79,.048,s*.14);
      l(color,x*s,y,z+.027,w*.59,w*.32,.025,s*.14);
      l(0xfff5ca,x*s-w*.1,y+w*.04,z+.043,w*.13,w*.18,.01);
    }
  }
  function actor(mat,bodySpec,headSpec){
    const root=new THREE.Group();
    const part=([w,h,d,x,y,z,color])=>{
      const m=makeBox(w,h,d,mat.clone());
      m.position.set(x,y,z);skin(m,color);root.add(m);return m;
    };
    const body=part(bodySpec),head=headSpec?part(headSpec):body;
    return {root,body,head};
  }
  function finish(model,label,tint,width,height,hpColor=0x44ff44){
    const hp=makeHpBar(width),lb=makeLabelSprite(label,tint);
    hp.bg.position.y=hp.fg.position.y=height;
    hp.fg.material.color.setHex(hpColor);
    lb.position.y=height+.22;
    model.root.add(hp.bg,hp.fg,lb);
    model.hpBar=hp.fg;
    return model;
  }
  function walker(mat,skeleton){
    const m=skeleton?actor(mat,[.38,.62,.2,0,.32,0,0x363049],[.5,.5,.5,0,.9,0,0xe8dabb]):
      actor(mat,[.5,.72,.27,0,.3,0,0x35716e],[.55,.55,.55,0,.92,0,0x77ab58]);
    const {root,head,body}=m;
    const scarf=skeleton?0x65276f:0xb12c29;
    paint(head,(b,l)=>{
      if(skeleton){
        // 夜の狩人。欠けた頭巾と骨の下顎。
        b(0x44395d,0,.218,-.025,.59,.17,.57);
        b(0x30283f,0,.18,.253,.58,.075,.11);
        b(ink,0,-.09,.255,.065,.075,.04);
        b(ink,0,-.18,.26,.36,.083,.032);
        for(let i=-2;i<=2;i++)b(bone,i*.069,-.163,.28,.051,i===1?.042:.09,.04);
        for(const s of sides){
          b(0x403255,s*.257,.015,-.07,.066,.42,.46);
          b(0x967998,s*.18,.109,.26,.19,.036,.044,s*.21);
        }
        eyes(b,l,.127,.032,.26,.184,0x56eaff);
        b(gold,0,.18,.32,.084,.084,.018,.785);
      }else{
        // 沼地の漂流者。裂けた髪、片目の傷、飛び出た牙。
        b(0x203f39,0,.25,-.018,.59,.132,.59);
        for(let i=-2;i<=2;i++)b(0x294a38,i*.111,.21,.265,.12,i===1?.255:.11,.078);
        b(0x3c6542,-.17,.331,-.04,.153,.055,.22);
        b(0xbc4b36,.127,.013,.282,.044,.29,.025,-.25);
        eyes(b,l,.132,.018,.289,.175,0xffba33);
        b(0x253229,0,-.158,.289,.307,.083,.041,-.06);
        for(const s of sides){
          b(0x6f994e,s*.30,-.045,-.02,.078,.136,.144);
          b(bone,s*.098,-.128,.321,.056,s>0?.074:.111,.025);
        }
      }
    });
    const z=skeleton?.126:.156;
    paint(body,(b,l)=>{
      b(scarf,0,.30,0,.61,.135,.45);
      b(skeleton?0xc463bb:0xf08939,0,.269,.224,.52,.035,.021,-.06);
      b(scarf,-.15,.143,-.22,.172,.50,.06,-.29);
      if(skeleton){
        b(0xb6a58e,0,.02,z,.075,.47,.06);
        for(const s of sides)for(let i=0;i<3;i++)b(bone,s*.11,.16-i*.117,z,.224-i*.02,.06,.063,s*.19);
        b(0x754325,-.22,.1,-.15,.17,.63,.16,.32);
        for(let j=0;j<3;j++)b(bone,-.37+j*.05,.47+j*.041,-.15,.033,.24,.035,.32);
      }else{
        b(0x653c2b,.014,.02,z,.095,.67,.046,-.62);
        b(0xd6aa68,.05,.077,z+.034,.092,.135,.04,-.62);
        for(let i=0;i<4;i++)b(0x244853,.21-i*.13,-.32,0,.103,i%2?.24:.14,.32);
      }
      b(0x492b27,0,-.21,0,.54,.106,.35);
      b(gold,0,-.21,.189,.14,.099,.035);
      b(ink,0,-.21,.21,.073,.046,.02);
      l(0xffc65b,.21,-.14,.21,.068,.121,.079);
    });
    for(const s of sides){
      const leg=group(root,s*(skeleton?.11:.13),skeleton?-.12:-.1,0);
      const arm=group(root,s*(skeleton?.28:.36),.55,0);
      m[s<0?'legL':'legR']=leg;m[s<0?'armL':'armR']=arm;
      paint(leg,b=>{
        const w=skeleton?.132:.227;
        b(skeleton?bone:0x35375a,0,-.35,0,w,.68,w);
        b(skeleton?0xab937c:0x675371,0,-.37,.035,w+.013,.115,w);
        b(0x3c2b31,0,-.635,.029,w+.02,.196,w+.09);
        b(0x875838,0,-.555,.015,w+.028,.053,w+.064);
      });
      arm.rotation.x=skeleton?(s>0?-1.36:-.23):(s>0?-1.35:-1.52);
      paint(arm,(b,l)=>{
        const w=skeleton?.125:.216;
        b(skeleton?bone:0x72a95e,0,-.35,0,w,.7,w);
        b(skeleton?steel:0x30716a,0,-.105,0,w+.054,.265,w+.054);
        b(0x55322e,0,-.51,0,w+.017,.125,w+.028);
        b(gold,0,-.47,0,w+.026,.033,w+.035);
        if(skeleton&&s>0){
          // 弓の握りから上下へ反る弓幹
          for(const d of sides){
            b(0x82412b,0,-.783,d*.17,.069,.07,.372,0,d*-.32);
            b(gold,0,-.687,d*.373,.062,.066,.155,0,d*-.85);
          }
          l(0x79dfff,0,-.627,0,.011,.012,.84);
        }
      });
    }
    m.armSwing=false;
    return skeleton?finish(m,'Skeleton','#eeeeff',.7,1.5):finish(m,'Zombie','#88ff44',.9,1.55);
  }

  function guardian(mat,kind){
    const ice=kind==='ice',crystal=kind==='crystal',king=kind==='king';
    const stone=ice?0x75bcdb:crystal?0x273356:king?0x543463:0x647572;
    const trim=ice?0xe0ffff:crystal?0x5586cf:king?gold:0x96a496;
    const glint=ice?0x48efff:crystal?0x1ef9e1:king?0xc346ff:0xff8b21;
    const m=ice?actor(mat,[1.1,1.5,.9,0,0,0,stone],[.7,.6,.7,0,1.1,0,trim]):
      crystal?actor(mat,[1.3,1.2,.95,0,-.1,0,stone],[.6,.52,.6,0,.9,0,stone]):
      actor(mat,[1.1,1.15,.7,0,.28,0,stone],[.5,.58,.5,0,1.05,0,stone]);
    const z=ice?.35:crystal?.30:.25;
    paint(m.head,(b,l)=>{
      b(ink,0,.04,z,.52,.195,.066);
      for(const s of sides){
        l(glint,s*.115,.035,z+.04,.152,.057,.041,s*.18);
        b(trim,s*.144,.162,z+.012,.32,.09,.15,.15*s);
        b(trim,s*.226,-.144,z,.096,.205,.114);
      }
      b(steel,0,-.102,z+.04,.237,.22,.081);
      for(let i=-1;i<=1;i++)b(ink,.068*i,-.125,z+.09,.035,.129,.034);
      if(king||ice){
        for(let i=-2;i<=2;i++)b(king?gold:0xa8efff,i*.135,.32,0,.10,.48-.108*Math.abs(i),.135,-i*.23);
        b(king?gold:0x448bbf,0,.253,0,.739,.115,.74);
        gem(b,l,0,.27,.385,.087,glint);
      }else if(!crystal){
        b(0x4c8032,-.082,.295,.045,.43,.081,.452);
        for(const s of sides)b(0x96c74c,-.09+s*.056,.39,.1,.076,.19,.082,-s*.64);
      }
    });
    const front=ice?.46:crystal?.49:.36;
    paint(m.body,(b,l)=>{
      b(ink,0,-.312,0,1.135,.158,front*2+.05);
      for(const s of sides){
        for(let i=0;i<3;i++)b(i===0?trim:steel,s*.346,.387-i*.157,front,.486-i*.081,.124,.092,s*.275);
        b(trim,s*.41,-.431,front,.213,.207,.114);
        b(brass,s*.355,-.31,front+.05,.09,.10,.069);
        if(crystal||ice){
          for(let j=0;j<3;j++){
            b(0x239ad2,s*(.43+j*.14),.62-j*.06,.09,.20,.88-j*.16,.25,-s*(.23+j*.27));
            b(trim,s*(.49+j*.17),.957-j*.137,.096,.117,.27,.14,-s*(.23+j*.27));
          }
        }else if(!king){
          for(let i=0;i<4;i++)b(i%2?0x5e932c:0x335c2c,s*(.48-i*.024),.523-i*.112,.435,.127,.138,.065);
        }
      }
      gem(b,l,0,.133,front+.074,.245,glint);
    });
    for(const s of sides){
      const arm=group(m.root,s*(crystal?.88:.775),.58,0);
      const leg=group(m.root,s*.27,-.30,0);
      m[s<0?'armL':'armR']=arm;m[s<0?'legL':'legR']=leg;
      paint(arm,(b,l)=>{
        b(stone,0,-.61,0,.34,1.167,.38);
        b(trim,0,-.014,0,.48,.33,.51);
        b(ink,0,-.867,0,.418,.145,.46);
        b(trim,0,-1.115,.028,.43,.339,.498);
        l(glint,0,-.84,.236,.291,.05,.032);
        for(let i=-1;i<=1;i++)b(stone,i*.126,-1.193,.28,.103,.21,.089);
      });
      paint(leg,b=>{
        b(stone,0,-.26,0,.411,.53,.48);
        b(steel,0,-.45,.041,.462,.2,.542);
      });
    }
    if(ice)return finish(m,'IceGolem','#aaddff',1.1,1.88,0x44ddff);
    if(crystal)return finish(m,'クリスタルゴーレム','#00ddff',1.3,1.55,0x00ccff);
    return finish(m,king?'地底王':'Golem',king?'#cb92ff':'#bbbbaa',1.4,king?1.86:1.65);
  }

  function demon(mat){
    const m=actor(mat,[.8,1.5,.65,0,0,0,0x6a1d2d],[.65,.65,.65,0,1.1,0,0xa62925]);
    paint(m.head,(b,l)=>{
      eyes(b,l,.159,.035,.33,.24,0xffdf31);
      b(ink,0,-.182,.346,.408,.10,.05);
      for(const s of sides){
        b(bone,.13*s,-.179,.38,.063,.141,.043);
        b(ink,s*.347,.317,0,.186,.445,.19,-s*.77);
        b(0xf1692a,s*.48,.525,0,.112,.234,.128,s*.12);
        l(0xff9e1d,s*.47,.657,0,.056,.098,.079);
        b(ink,s*.169,.176,.35,.379,.093,.098,s*.287);
      }
      gem(b,l,0,.249,.32,.091,0xff6221);
    });
    paint(m.body,(b,l)=>{
      b(ink,0,-.437,0,.86,.195,.687);
      for(const s of sides){
        for(let i=0;i<3;i++)b(ink,.221*s,.477-i*.2,.344,.44,.145,.09,s*.32);
        b(0x8f2229,.557*s,.008,0,.25,.953,.25);
        b(ink,.579*s,.378,0,.331,.328,.408);
        b(ink,.56*s,-.308,0,.318,.334,.318);
        for(let i=-1;i<=1;i++)b(gold,s*.56+i*.091,-.535,.055,.057,.21,.083);
        b(ink,s*.472,.379,-.31,.28,.249,.21);
        // 折れた翼の骨と段状の被膜
        for(let i=0;i<5;i++){
          b(0x962039,s*(.55+i*.166),.214+i*.111,-.395,.18,.96-i*.10,.118);
          b(ink,s*(.55+i*.166),.69+i*.061,-.39,.21,.134,.166,-s*.32);
          l(0xf74016,s*(.55+i*.166),.497+i*.064,-.316,.154,.043,.033);
        }
      }
      gem(b,l,0,.254,.428,.196,0xff7110);
      for(let i=-1;i<=1;i++)l(0xff4b10,i*.178,-.42,.359,.1,.1,.042,.785);
    });
    return finish(m,'FireDemon','#ff8800',.9,1.98,0xff6600);
  }

  function flier(mat,kind){
    const abyss=kind==='abyss',ray=kind==='ray';
    const m=ray?actor(mat,[.5,.2,1,0,0,0,0x294672]):abyss?
      actor(mat,[.55,.45,.4,0,0,0,0x251642]):actor(mat,[.35,.2,.3,0,0,0,0x593057]);
    const light=ray?0x63ffba:abyss?0x17ede4:0xff5041;
    const scale=ray?1.14:abyss?1.38:1;
    paint(m.body,(b,l)=>{
      if(ray){
        b(ink,0,.018,.469,.345,.22,.35);
        b(0x998abf,0,.083,.54,.109,.152,.231);
        b(0x34477e,0,0,-.597,.142,.074,.509);
        l(light,0,0,-.91,.095,.058,.215);
      }
      const z=ray?.63:.158;
      eyes(b,l,.093,.019,z,.129,light);
      for(const s of sides){
        if(!ray){
          b(ink,s*.125,.118,0,.092,.21,.089,-s*.25);
          b(abyss?0x8350ea:0xf17b83,s*.127,.148,.05,.044,.108,.029,-s*.25);
        }
        b(bone,s*.045,-.091,z,.036,.079,.049);
      }
      if(abyss)gem(b,l,0,.122,z,.049,light);
    },scale);
    for(const s of sides){
      const pivot=group(m.root,s*(ray?.23:abyss?.24:.164),.031,0);
      m[s<0?'lWing':'rWing']=pivot;
      paint(pivot,(b,l)=>{
        const count=ray?8:5;
        for(let i=0;i<count;i++){
          const x=s*(.05+i*.093),y=.068*Math.sin(i*.85),depth=ray?.66-.055*i:.352-.042*i;
          b(abyss?0x713bb0:ray?0x4861ae:0xac4972,x,y,-.035*i,.105,.052,depth);
          b(ink,x,y+.01,depth*.5-.035*i,.11,.07,.054);
          if(i%2===0)l(light,x,y+.006,-depth*.5-.035*i,.075,.049,.077);
        }
      },scale);
    }
    return ray?finish(m,'Phantom','#88aaff',.6,.5,0x88aaff):abyss?
      finish(m,'深淵コウモリ','#9966ff',.55,.55,0xaa44ff):finish(m,'Bat','#cc88ff',.45,.42,0xff4444);
  }

  function slime(mat){
    const m=actor(mat,[1,.55,1,0,.27,0,0x6625b7],[.75,.35,.75,0,.66,0,0xa85deb]);
    paint(m.root,(b,l)=>{
      // 発光胞子を抱えたゲル。下へ向かって細くなる。
      for(let i=0;i<4;i++){
        const w=.91-.145*i;
        b([0x6426a3,0x57208a,0x421871,0x341556][i],0,-.122-i*.20,0,w,.221,w);
      }
      for(const s of sides){
        b(ink,s*.18,.686,.387,.143,.197,.05);
        l(0xffb724,s*.18,.686,.425,.064,.095,.039);
        l(0xff95ff,s*.31,.34,.519,.127,.053,.032);
        for(let i=0;i<3;i++){
          b(0x9c56d9,s*(.451-i*.106),.063-i*.08,.11*i,.133,.27+i*.142,.159);
          l(0xe866ff,s*(.53-i*.083),-.31-i*.167,.125*i,.074,.08,.074);
        }
      }
      b(ink,0,.393,.512,.168,.057,.035);
      b(0xe7aeff,.164,.852,.11,.245,.04,.17);
      b(0xf9daff,.339,.785,.223,.11,.073,.117);
      for(let i=0;i<7;i++)l(0xd468ff,.16*Math.sin(4*i),-.047-i*.099,.453-i*.036,.056,.054,.04);
    });
    return finish(m,'スライム','#cc44ff',.8,1.1);
  }

  function fuse(mat){
    const m=actor(mat,[.5,.85,.32,0,.42,0,0x477d39],[.55,.55,.55,0,1.12,0,0x9cc041]);
    paint(m.head,(b,l)=>{
      // ひとつ目の火薬の実。茎の先端が導火線。
      b(0x295631,0,.244,0,.635,.092,.597);
      b(0x68442c,.028,.358,0,.067,.214,.07,-.4);
      l(0xff780b,.074,.468,0,.113,.115,.114,.785);
      b(0x77b933,-.126,.366,0,.251,.075,.129,-.43);
      b(ink,0,.014,.288,.42,.223,.061);
      l(0xffc422,0,.011,.336,.252,.142,.05);
      b(ink,0,.009,.371,.074,.155,.036);
      for(const s of sides)b(0x3b6332,s*.116,.16,.295,.28,.087,.065,s*.251);
    });
    paint(m.body,(b,l)=>{
      b(0x2d4e26,0,-.49,0,.52,.255,.368);
      for(const y of [-.291,.29])b(0x372831,0,y,0,.59,.124,.417);
      for(const s of sides){
        b(0x892919,.247*s,0,0,.124,.473,.39);
        l(0xff6911,.238*s,0,.19,.041,.33,.042);
      }
      gem(b,l,0,0,.20,.164,0xff5121);
    });
    for(const s of sides)for(const d of sides){
      const leg=group(m.root,s*.14,.02,d*.14);
      m[(d>0?'leg':'arm')+(s*d<0?'L':'R')]=leg;
      paint(leg,b=>{
        b(0x436338,0,-.374,0,.206,.764,.212);
        b(ink,0,-.692,0,.234,.232,.28);
        b(0xc48936,0,-.6,0,.245,.06,.288);
      });
    }
    return finish(m,'Creeper','#99ff66',.8,1.81);
  }

  function spider(mat){
    const m=actor(mat,[.8,.42,.95,0,.42,-.2,0x36203b],[.5,.42,.45,0,.44,.45,0x281a34]);
    paint(m.head,(b,l)=>{
      eyes(b,l,.116,.003,.24,.18,0xff2821);
      for(const s of sides){
        for(let i=0;i<2;i++)l(0xff4324,s*(.064+.116*i),.142-.039*i,.236,.061,.054,.038);
        b(bone,s*.134,-.214,.236,.075,.21,.084,-s*.248);
      }
    });
    paint(m.body,(b,l)=>{
      for(const s of sides)for(let i=0;i<3;i++)b(i===1?0xed522d:0x8f2856,s*.15,.213,.16-.221*i,.384,.052,.106,0,0,s*.424);
      l(0xff4311,0,.259,-.058,.168,.053,.168,0,0,.785);
    });
    for(const s of sides){
      const leg=group(m.root,s*.4,.42,-.1);m[s<0?'legL':'legR']=leg;
      paint(leg,(b,l)=>{
        for(let i=0;i<4;i++){
          const z=(i-1.5)*.265;
          b(0x582443,s*.18,.067,z,.469,.106,.11,s*.43,0,-s*z);
          b(0x21162f,s*.483,-.188,z*1.33,.092,.848,.093,s*.36,0,-s*z*.37);
          b(0x48203c,s*.761,-.897,z*1.62,.073,.758,.076,s*.38,0,-s*z*.37);
          l(0xf43724,s*.355,.169,z*1.26,.109,.106,.114);
        }
      });
    }
    m.armSwing=false;
    return finish(m,'Spider','#ff8866',.85,1,0xff6644);
  }

  function dragon(royal,sc=1){
    const mat=makeMat(0xffffff,0x001020,.3,.31);
    const m=royal?actor(mat,[sc,.88*sc,1.8*sc,0,0,0,0x20446e],[.75*sc,.6*sc,.9*sc,0,1.1*sc,1.42*sc,0x367baf]):
      actor(mat,[.9,1,.7,0,0,0,0x2b5b8a],[.55,.5,.58,0,.88,.32,0x69c9df]);
    const {root,head,body}=m;
    const g=group(root,0,royal?-.5*sc:0,0);
    g.add(head,body);
    const inlay=royal?gold:0xc9faff,blue=0x2577a7,cyan=0x3ddafa,deep=0x162a55;
    const z=royal?.9:.35;
    paint(head,(b,l)=>{
      const nose=royal?.465:.302;
      b(deep,0,-.18,nose+.145,.46,.139,.467);
      b(blue,0,-.072,nose+.151,.47,.141,.48);
      eyes(b,l,royal?.244:.167,.076,nose,royal?.222:.176,0x14ffff);
      for(const s of sides){
        b(ink,s*.143,-.045,nose+.397,.075,.048,.03);
        b(bone,s*.177,-.171,nose+.362,.053,.106,.067);
        b(deep,s*.215,.211,nose,.351,.08,.136,s*.25);
        b(inlay,s*.279,.316,-.046,.12,.369,.12,-s*.42,-.42);
        b(cyan,s*.383,.546,-.149,.077,.244,.09,-s*.4,-.42);
        for(let i=0;i<3;i++)b(i===1?cyan:blue,s*(royal?.39:.314),.07-i*.11,.014,.184,.094,.498,-s*.314,-.438);
      }
      if(royal){
        b(gold,0,.277,.01,.797,.094,.893);
        for(let i=-2;i<=2;i++)b(gold,i*.136,.387,.33,.091,i===0?.402:.224,.088,-i*.17);
      }
      gem(b,l,0,.269,nose+.032,.126,0x27dcff);
    },sc);
    paint(body,(b,l)=>{
      b(blue,0,.503,z,.414,.961,.424,0,royal?.645:.073);
      for(const s of sides){
        for(let i=0;i<3;i++){
          b(i===0?inlay:blue,s*.304,.332-i*.189,z,.419,.126,.097,s*.336);
          b(cyan,s*.48,.285,z*.65-i*z*.52,.085,.327,.17,-s*.54);
        }
        for(const d of sides){
          const x=s*.411,y=royal?-.489:-.39,foot=d*z*.602;
          b(blue,x,y,foot,.258,.444,.265);
          b(deep,x,y-.22,foot+.031,.304,.172,.335);
          for(let j=-1;j<=1;j++)b(inlay,x+.093*j,y-.248,foot+.212,.064,.087,.137);
        }
      }
      for(let i=0;i<5;i++){
        const r=.286-i*.041;
        b(i===4?cyan:blue,0,-.073+i*.062,-z-.175-i*.302,r,r,.409,0,.22);
        b(inlay,0,.085+i*.05,-z-.16-i*.302,r*.45,r,r*.41,0,-.19);
      }
      b(deep,0,.11,z+.054,.414,.414,.101,.785);
      b(inlay,0,.11,z+.107,.346,.346,.072,.785);
    },sc);
    const core=makeBox(.239*sc,.239*sc,.118*sc,makeMat(0x54f3ff,0x05cfff,1.7,.08));
    core.rotation.z=.785;core.position.set(0,.11*sc,(z+.162)*sc);body.add(core);
    for(const s of sides){
      const wing=group(g,s*.437*sc,.239*sc,0);
      m[s<0?'wingL':'wingR']=wing;
      paint(wing,(b,l)=>{
        // 分節した結晶翼。肩から外へ反り上がる骨と、長さの違う風切羽。
        for(let i=0;i<10;i++){
          const x=s*(.092+i*.167),y=.18+.107*i-.026*Math.max(0,i-6)**2;
          const h=.38+Math.sin(i*.342)*.57-(i%3===0?.095:0);
          b(i%2?0x2874bf:0x329dd7,x,y-h*.41,-h*.36,.182,h,.644,0,.65);
          b(deep,x,y,.011,.235,.164,.214,s*(i>7?.05:.5));
          b(inlay,x,y+.072,.079,.195,.059,.144,s*(i>7?.05:.5));
          b(0x8efbff,x,y-h*.76,-h*.36-.217,.157,.164,.266,0,.65);
          if(i%3===0)l(0x2bddff,x,y+.024,.129,.098,.086,.037,.785);
        }
      },sc*(royal?1:.62));
    }
    m.core=core;m.mat=mat;
    return royal?m:finish(m,'💎Dragon','#00e5ff',1.3,1.75,0x00e5ff);
  }

  function sovereign(m,wave,sc){
    const king=wave===5,cloth=king?0xa62039:0x214f85,metal=king?gold:0x84c9df;
    const glow=king?0xff2745:0x12dfff;
    skin(m.head,0xf6e2bf);skin(m.body,0x302538);
    paint(m.head,(b,l)=>{
      eyes(b,l,.174,.057,.363,.264,glow);
      b(ink,0,-.075,.362,.086,.101,.04);
      b(ink,0,-.234,.355,.52,.139,.044);
      for(let i=-2;i<=2;i++)b(bone,.097*i,-.224,.386,.066,.104,.037);
      b(metal,0,.314,0,.812,.119,.803);
      if(king){
        for(let i=-2;i<=2;i++){
          b(gold,.159*i,.462,.299,.109,.356-.081*(Math.abs(i)%2),.129,-i*.101);
          l(0xff7123,.159*i,.63-.04*(Math.abs(i)%2),.299,.079,.081,.087,.785);
        }
        gem(b,l,0,.339,.412,.128,glow);
      }else{
        b(steel,0,.39,0,.774,.243,.808);
        b(metal,0,.345,.413,.128,.359,.07);
        for(const s of sides){
          b(steel,s*.366,.032,0,.103,.462,.739);
          b(bone,s*.48,.383,0,.149,.382,.158,-s*.77);
          b(bone,s*.602,.586,0,.109,.274,.126,s*.122);
        }
      }
    },sc);
    paint(m.body,(b,l)=>{
      b(cloth,0,0,-.512,1.35,1.66,.138);
      b(cloth,0,.743,0,1.463,.194,.929);
      b(metal,0,-.356,0,.942,.131,.932);
      b(cloth,0,-.594,0,.352,.483,.944);
      gem(b,l,0,-.36,.496,.157,glow);
      for(const s of sides){
        b(metal,s*.62,0,-.45,.067,1.643,.041);
        b(bone,s*.621,.051,0,.174,1.132,.212);
        b(steel,s*.621,-.334,0,.269,.371,.271);
        b(metal,s*.621,-.231,0,.279,.089,.284);
        b(metal,s*.607,.639,0,.463,.364,.826,s*.163);
        b(steel,s*.657,.511,0,.419,.228,.774,s*.163);
        b(cloth,s*.391,.204,.449,.123,.828,.086,-s*.115);
        for(let i=0;i<4;i++)b(bone,s*.161,.502-i*.18,.457,.323-.027*i,.079,.073,s*.214);
        if(!king)b(0xafecff,s*.689,.907,0,.127,.51,.157,-s*.446);
      }
      gem(b,l,0,.692,.509,.158,glow);
      const x=king?-.785:.841;
      b(brass,x,.029,.376,.089,1.589,.103);
      if(king){
        b(gold,x,.756,.421,.227,.225,.217,.785);
        gem(b,l,x,.86,.495,.211,glow);
      }else{
        for(const s of sides){
          b(steel,x+s*.178,.566,.405,.294,.395,.176);
          b(metal,x+s*.32,.566,.405,.121,.667,.169);
          l(glow,x+s*.377,.566,.405,.055,.459,.159);
        }
      }
    },sc);
  }

  function furnace(m,dungeon,sc){
    const coal=dungeon?0x302641:0x302333,plate=dungeon?0x7552ab:0x864338;
    const hot=dungeon?0xb345ff:0xff5215,light=dungeon?0x51ffda:0xffcd19;
    m.body.scale.set(1.3,1,1.2);m.head.scale.set(.85,.8,.85);m.head.position.y=1.08*sc;
    skin(m.body,coal);skin(m.head,plate);
    paint(m.head,(b,l)=>{
      eyes(b,l,.169,.017,.358,.251,light);
      b(coal,0,.18,0,.854,.138,.896);
      for(let i=-2;i<=2;i++)b(coal,.083*i,-.194,.362,.053,.157,.078);
      if(dungeon)gem(b,l,0,.26,.437,.176,hot);
    },sc);
    paint(m.root,(b,l)=>{
      gem(b,l,0,.198,.564,.321,light);
      for(const s of sides){
        for(let i=0;i<4;i++){
          const x=s*(.354-.02*i),y=.526-i*.322;
          b(plate,x,y,.522,.404,.247,.088,.166*s);
          l(hot,x,y-.127,.531,.341,.045,.043,.166*s);
        }
        b(coal,s*.862,.07,0,.49,1.229,.618);
        b(plate,s*.853,.718,0,.613,.456,.856);
        b(coal,s*.866,.879,0,.664,.211,.913);
        b(plate,s*.92,-.478,.031,.624,.584,.763);
        for(let j=-1;j<=1;j++){
          b(coal,s*.92+j*.177,-.56,.418,.145,.364,.127);
          l(hot,s*.92+j*.177,-.37,.415,.116,.069,.137);
        }
        for(let j=0;j<3;j++){
          l(j===1?light:hot,s*(.704+j*.144),1.08,-.021,.12,j===1?.609:.362,.116,-s*.178);
          l(hot,s*.872,.33-.189*j,0,.523,.061,.653);
        }
        if(dungeon){
          b(gold,s*.508,1.042,.04,.137,.906,.144,-s*.36);
          gem(b,l,s*.836,.708,.448,.18,light);
        }
      }
      if(!dungeon)for(let j=-2;j<=2;j++)l(j%2?hot:light,j*.088,1.401,0,.087,.623-.164*Math.abs(j),.103,-j*.085);
    },sc);
  }

  function oracle(m,sc){
    m.body.scale.set(.7,1,.7);m.head.scale.setScalar(1.7);m.head.position.y=1.35*sc;
    skin(m.body,0x29133d);skin(m.head,0x49305f);
    paint(m.head,(b,l)=>{
      // 魔眼の多重虹彩と、放射状に広がる金の飾り。
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
        b(gold,.431*x,.431*y,.035,i%3===0?.282:.167,.057,.086,a);
        b(ink,.338*x,.338*y,.37,.189,.104,.098,a);
        l(0xd73aff,.344*x,.344*y,.43,.064,.037,.029,a);
      }
      b(bone,0,0,.392,.538,.538,.085,.785);
      for(const [w,color,z] of [[.45,0xa91885,.438],[.321,0xff2699,.466],[.21,0xff8731,.492]]){
        l(color,0,0,z,w,w,.053,.785);
      }
      b(ink,0,0,.533,.131,.394,.039);
      l(0xfff6eb,.072,.089,.561,.098,.106,.019);
    },sc);
    paint(m.body,(b,l)=>{
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=Math.cos(a),z=Math.sin(a);
        for(let j=0;j<7;j++){
          const r=.54+.37*Math.sin(j*.61+i%2),w=.281-.026*j;
          b(j%2?0x563174:0x351745,x*r,.41-.226*j,z*r,w,.28,w);
          if(j===6||j===2)l(0xe536c8,x*r,.321-.226*j,z*r,w+.037,.046,w+.037);
        }
      }
      gem(b,l,0,.288,.549,.28,0xff319f);
    },sc);
  }

  function wizard(m,sc){
    const violet=0x682498,robe=0x291b50;
    skin(m.head,0x140e29);skin(m.body,robe);
    paint(m.head,(b,l)=>{
      eyes(b,l,.171,.056,.359,.194,0xe755ff);
      for(let i=-2;i<=2;i++)b(i%2?0xc3bada:bone,i*.097,-.308,.444,.109,.651-Math.abs(i)*.176,.124,i*.119);
      b(robe,0,.366,0,1.319,.124,1.136);
      b(gold,0,.315,0,1.329,.039,1.15);
      for(let i=0;i<5;i++)b(i===1?violet:robe,-i*i*.015,.494+i*.135,0,.815-i*.144,.157,.814-i*.137,i*.104);
      gem(b,l,0,.479,.423,.153,0xd755ff);
      l(0xfaba3a,-.389,.964,.036,.101,.101,.101,.785);
    },sc);
    paint(m.body,(b,l)=>{
      b(violet,0,-.606,0,1.141,.496,1.03);
      b(gold,0,-.763,0,1.163,.081,1.055);
      for(const s of sides){
        b(violet,s*.533,.504,0,.437,.498,.99,s*.49);
        b(gold,s*.513,.299,0,.461,.065,1.02,s*.49);
        b(robe,s*.622,.043,.083,.342,.736,.545,s*.21);
        b(gold,s*.683,-.242,.099,.356,.078,.58,s*.21);
        b(gold,s*.254,-.003,.488,.056,1.613,.075,s*.056);
        for(let i=0;i<3;i++)l(0xc275ff,s*.426,-.41-i*.116,.528,.045,.045,.031,.785);
      }
      b(ink,0,-.131,0,.95,.171,1.071);
      gem(b,l,0,-.116,.547,.128,0xc43bff);
      b(brass,.851,.182,.434,.079,1.843,.094);
      gem(b,l,.851,1.192,.437,.241,0xfd32ff);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3;
        b(gold,.851+.303*Math.cos(a),1.192+.303*Math.sin(a),.433,.096,.323,.095,a);
      }
    },sc);
  }

  function bossModel(def,sc){
    if(def.finalBoss)return dragon(true,sc);
    const mat=makeMat(def.color,def.emissive,.35,.5);
    const m=actor(mat,[.85*sc,1.7*sc,.85*sc,0,0,0,def.color],[.7*sc,.7*sc,.7*sc,0,1.15*sc,0,def.color]);
    m.mat=mat;
    const wave=def.baseWave||def.wave;
    if(wave===5||wave===13)sovereign(m,wave,sc);
    if(wave===10)furnace(m,def.dungeonBoss,sc);
    if(wave===15)oracle(m,sc);
    if(wave===17)wizard(m,sc);
    return m;
  }

  return {walker,guardian,demon,flier,slime,fuse,spider,dragon,bossModel,paint};
})();
