import { T,TAU,v,group,mat,mesh,ball,tube,bar,block,spin,oval,cyl,grid,painted,shade,batch,canvasTexture,clamp,smooth,mix,rng } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass,books,frame,pot } from './loft-finish.mjs'
import { pillow,mug } from './loft-lounge.mjs'
import { gallery,ship,trailing,whale,star,basket } from './loft-keepsakes.mjs'
import { H,bed,seatWindow,localXZ } from './loft-layout.mjs'
import { lamps } from './loft-terrace.mjs'
import { crosses } from './loft-sight.mjs'
import { makeReef } from './loft-reef.mjs'
const {PI,cos,sin}=Math

// 窗下坐榻。朝房间的一侧有矮抽屉和书格，背面靠墙。抱枕避开中间的阅读位置。
function bay(level,f,lights){
  const nook=group(level,'窗边阅读榻',seatWindow.x,0,seatWindow.z)
  nook.rotation.y=seatWindow.angle
  const {board}=f
  const w=seatWindow.w,d=seatWindow.d
  for(const x of [-w/2+.074,0,w/2-.074])for(const z of [-.311,.311])board(nook,oak,x,.064,z,.122,.123,.079)
  board(nook,darkWood,0,.218,-.308,w,.273,.068)
  for(const y of [.102,.347])board(nook,lightOak,0,y,0,w,.06,d,.024)
  for(const x of [-w/2+.031,-.536,.536,w/2-.031])board(nook,honey,x,.221,0,.067,.207,d)
  for(const s of [-1,1]){
    board(nook,honey,s*1.119,.227,.349,1.076,.187,.072,.014)
    block(nook,0x945334,s*1.119,.222,.392,.245,.071,.019,.008)
    block(nook,cream,s*1.119,.224,.407,.171,.045,.013,.006)
    ball(nook,brass,s*1.119,.218,.434,.029,.026,.034)
  }
  for(let i=0;i<9;i++){
    const b=group(nook,'读物',-.411+.097*i,.137,.106)
    b.scale.set(.914,.632,1)
    books(b,0,0,0,1,544+i)
  }
  board(nook,honey,0,.581,-.38,w-.023,.491,.067,.029)
  for(const s of [-1,1])board(nook,honey,s*(w*.5-.04),.449,0,.083,.348,d,.032)
  block(nook,f.fabric(0xb5cedd),0,.423,.003,w-.122,.148,d-.063,.066,3)
  block(nook,f.fabric(cream),0,.43,0,w-.118,.014,d-.043,.007)
  pillow(nook,f.plaid,-1.242,.745,-.119,.652,.571,.361,.26,-.312)
  pillow(nook,f.fabric(0xf0cab2),-1.464,.677,.115,.441,.45,.234,.024,-.319)
  pillow(nook,f.fabric(0xfdf0dc),1.106,.782,-.11,.694,.648,.314,-.164,-.246)
  const toy=whale(nook,f,1.221,.509,.168,.844,-.48)
  toy.rotation.z=.081
  f.shadow(nook,1.156,.503,.11,1.061,.56,.45)
  f.shadow(nook,0,.013,0,w+.815,1.506,.43)
  f.shadow(nook,0,.019,.13,w+.183,1.172,.398)
  const post=group(nook,'阅读灯',-2.192,0,.082)
  post.userData.moving=true
  cyl(post,indigo,0,.033,0,.185,.066,.226,28)
  cyl(post,brass,0,.077,0,.171,.023,.18)
  bar(post,darkWood,[0,.068,0],[0,1.677,0],.033,.019,12)
  tube(post,brass,[[0,1.574,0],[0,1.749,0],[.147,1.897,0],[.429,1.858,0],[.497,1.687,0]],.021,26,9)
  const cap=group(post,'灯罩',.505,1.691,0)
  cap.rotation.z=.19
  spin(cap,indigo,0,0,0,[[.029,0],[.029,-.067],[.136,-.137],[.211,-.251],[.207,-.267],[.194,-.257],[.127,-.147],[.025,-.073]],26)
  oval(cap,brass,0,-.256,0,.204,.011,1,24).rotation.x=PI*.5
  ball(cap,lights.lamp,0,-.226,0,.078,.096,.078)
  lights.glow(cap,0,-.282,.014,1.401)
  f.shadow(nook,-2.192,.015,.082,.768,.785,.524)
  batch(post)
  return {nook:batch(nook),post}
}

// 小夜灯内的星星和罩沿都有厚度，月牙内弧与外弧共用两个端点。
function moonLight(g,lights,x,y,z){
  const base=group(g,'月牙灯',x,y,z)
  cyl(base,lightOak,0,.024,0,.157,.045,.166,28)
  cyl(base,brass,0,.051,0,.143,.016,.156,28)
  const s=new T.Shape()
  s.moveTo(.085,.355)
  s.bezierCurveTo(-.217,.422,-.243,.043,-.009,.047)
  s.quadraticCurveTo(.122,.046,.142,.178)
  s.bezierCurveTo(.015,.066,-.128,.288,.085,.355)
  const geo=new T.ExtrudeGeometry(s,{depth:.036,bevelThickness:.013,bevelSize:.009,bevelSegments:3,curveSegments:18})
  mesh(base,geo,lights.lamp,0,0,-.018)
  star(base,brass,.059,.231,0,.047).rotation.z=.28
  bar(base,brass,[.068,.34,0],[.064,.252,0],.003)
  lights.glow(base,-.049,.207,.03,.949)
}

function wallArt(walls,f,art,lights){
  const [north,west,south,east]=walls
  const left=group(west,'楼梯画廊')
  for(const [x,y,w,h,version,a] of [[-2.411,1.666,1.033,1.175,0,-.014],[-1.364,1.951,.566,.683,2,.026],
    [-1.362,1.261,.482,.518,1,-.054],[1.789,1.834,.822,1.028,1,.018],[2.684,1.928,.601,.739,0,-.024]]){
    art(left,x,y,.055,w,h,version,a)
  }
  const sill=group(left,'窗台',.014,1.031,.149)
  pot(sill,f,-.418,0,.031,.48,28,true,mist)
  ship(sill,f,.321,0,.004,.467,-.129)
  batch(left)
  const hutch=group(south,'海边小书架',2.777,0,0)
  for(const s of [-1,1])f.board(hutch,oak,s*.739,.802,.17,.086,1.504,.349)
  for(let j=0;j<5;j++){
    const y=.141+j*.352
    f.board(hutch,j===4?lightOak:honey,0,y,.174,1.639,.054,.41,.013)
    if(j===0){
      for(const s of [-1,1])basket(hutch,s*.34,y+.031,.229,.573,.229,.238)
    }else if(j===1||j===3){
      for(const s of [-1,1])books(hutch,s<0?-.669:.069,y+.031,.206,j===1?7:6,19+j+s*6)
    }else if(j===2){
      pot(hutch,f,.459,y+.026,.21,.399,18,true,mist)
      books(hutch,-.637,y+.031,.196,6,52)
    }else{
      trailing(hutch,f,.473,y+.038,.242,.846,16)
      ship(hutch,f,-.275,y+.029,.184,.876,.215)
    }
  }
  f.shadow(hutch,0,.01,.222,2.143,1.323,.524)
  batch(hutch)
  const postcards=group(south,'海湾画组')
  art(postcards,-2.985,1.593,.05,1.084,1.172,1,-.032)
  art(postcards,-4.013,1.822,.052,.721,.858,2,.037)
  art(postcards,-4.595,1.298,.049,.431,.573,0,-.034)
  batch(postcards)
  const shelf=group(east,'镜旁的搁板',-1.619,1.85,.218)
  f.board(shelf,lightOak,0,0,0,1.243,.061,.297)
  trailing(shelf,f,.333,.032,.051,.775,187)
  art(shelf,-.196,.294,.013,.421,.522,2,.017).rotation.x=-.171
  for(const x of [-.411,.411])bar(shelf,brass,[x,-.229,-.212],[x,-.025,.089],.016)
  batch(shelf)
  const rack=group(east,'镜顶挂饰',.242,2.239,.084)
  f.board(rack,oak,0,0,0,1.239,.082,.091,.018)
  for(let j=0;j<5;j++){
    const y=-.119+.041*cos(j*1.57),x=(j-2)*.243
    tube(rack,brass,[[x,0,0],[x,y,.046]],.005,3,5)
    star(rack,j%2?brass:lights.lamp,x,y-.027,.056,.061,4)
  }
  batch(rack)
  const westLamp=group(north,'楼梯壁灯',-5.062,1.882,.094)
  f.board(westLamp,oak,0,.087,0,.181,.343,.066,.041)
  bar(westLamp,brass,[0,.205,0],[0,.231,.256],.028)
  lights.lantern(westLamp,0,-.011,.247,1.046)
  batch(westLamp)
}

// 窗边挂着木制鲸鱼和星星。悬点在梁上，整组有很小的偏航和摆角。
function mobile(wall,f,lamp){
  const hanger=group(wall,'鲸鱼风铃',-1.837,2.928,.724)
  const hook=group(wall,'风铃挂钩',-1.837,2.928,.143)
  bar(hook,brass,[0,0,0],[0,0,.589],.014)
  bar(hook,brass,[0,-.211,0],[0,0,.39],.009)
  ball(hook,brass,0,0,.586,.027)
  batch(hook)
  bar(hanger,brass,[0,0,0],[0,-.286,0],.007)
  oval(hanger,brass,0,-.274,0,.332,.012,1,30).rotation.x=PI*.5
  for(let i=0;i<6;i++){
    const a=TAU*i/6,px=.33*sin(a),pz=.33*cos(a),last=-.451-.281*(i%3)*.58
    if(i%2===0)bar(hanger,brass,[0,-.046,0],[px,-.274,pz],.006)
    bar(hanger,brass,[px,-.284,pz],[px,last,pz],.004)
    ball(hanger,cream,px,-.382,pz,.019,.024,.019,8)
    star(hanger,i%2?lamp:brass,px,last-.026,pz,.073,i%2?4:5).rotation.z=a*.316
  }
  bar(hanger,brass,[0,-.275,0],[0,-.664,0],.006)
  whale(hanger,f,0,-.909,0,.585,-.713)
  batch(hanger)
  return (t,cam,target)=>{
    hanger.visible=!target||!crosses(target,cam,wall.position,-1.837,H+2.473,.724,1.18,1.261,1.22)
    hanger.rotation.y=.28*sin(t*.648)
    hanger.rotation.x=.037*sin(t*.91+.16)
    hanger.rotation.z=.037*cos(t*.82)
  }
}

export function attic(level,f,walls){
  const lights=lamps(),art=gallery(f)
  const {nook,post}=bay(level,f,lights)
  const reef=makeReef(level,f)
  const eye=v()
  const props=group(level,'阁楼小物')
  wallArt(walls,f,art,lights)
  const drift=mobile(walls[0],f,lights.lamp)
  // 左床头柜的月牙灯、整理好的书和编织收纳篮。
  moonLight(props,lights,-1.656,.853,-2.834)
  lights.glow(props,bed.x+1.95,1.233,-2.969,1.367)
  const top=group(props,'衣柜顶',4.243,2.369,-2.992)
  basket(top,-.589,0,0,.713,.321,.493)
  trailing(top,f,.67,0,.327,.776,18)
  block(top,f.fabric(mist),.103,.103,.04,.522,.215,.477,.033)
  block(top,cream,.103,.222,.04,.548,.043,.503,.014)
  const vanity=group(props,'台面小物',-3.476,0,-3.246)
  whale(vanity,f,.432,1.312,-.038,.479,-.51)
  art(vanity,-.453,2.375,-.282,.397,.452,1,-.04)
  batch(props)
  const spill=new T.PointLight(0xffaf64,0,2.776,1.49)
  spill.position.set(-1.672,1.134,-2.582)
  level.add(spill)
  const reading=new T.PointLight(0xffc57c,0,3.151,1.66)
  reading.position.set(1.606,1.281,3.03)
  level.add(reading)
  let dusk=false
  return {nook,lights,art,reef:reef.root,
    light(night){
      dusk=night
      lights.lights(night)
      reef.light(night)
      spill.intensity=night?.879:0
    },
    frame(camera,life,t){
      drift(t,camera.position,life?eye.set(life.x,life.y+.787,life.z):null)
      reef.frame(camera,life,t)
      const using=life?.floor===2&&(life.z>1.067||life.key==='nook'||life.goal==='nook')
      nook.visible=walls[2].visible||using||camera.position.y>H+4.25
      if(life&&nook.visible){
        eye.set(life.x,life.y+.787,life.z)
        if(!using&&crosses(eye,camera.position,seatWindow,0,H+.526,0,3.92,1.465,1.316))nook.visible=false
        post.visible=!crosses(eye,camera.position,seatWindow,-1.857,H+1.619,.082,1.386,1.213,1.131)
          &&!crosses(eye,camera.position,seatWindow,-2.192,H+.88,.082,.644,1.922,.613)
      }
      reading.intensity=dusk&&nook.visible?1.592:0
    }
  }
}
