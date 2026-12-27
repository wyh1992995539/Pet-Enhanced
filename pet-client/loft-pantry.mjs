// 厨房的台下盆、餐具和真正凹入橱柜的烤箱。摆设只使用本地几何与绘制的材质。
import { T,TAU,group,mesh,mat,block,bar,ball,cyl,tube,oval,spin,grid,painted,shade,canvasTexture,clamp } from './loft-forms.mjs'
import { oak,lightOak,honey,edge,cream,ink,brass,pot } from './loft-finish.mjs'
import { basket,seascape,trailing } from './loft-keepsakes.mjs'
import { loaf,sunnyEgg } from './loft-pastry.mjs'
import { steam } from './loft-coffee.mjs'
import { whaleMark } from './loft-textiles.mjs'

const {sin,cos,PI,abs,pow}=Math
const blue=0x557796,ceramic=0xfff4da,iron=0x313644,steel=0xc6c9c7,wood=0xaf633e
const metal=0x9ea5ae,dark=0x212939,nightBlue=0x214565

function enamelTin(g,x,y,z,scale,tint,label){
  const p=group(g,'珐琅罐',x,y,z)
  p.scale.setScalar(scale)
  spin(p,tint,0,0,0,[[0,0],[.066,0],[.073,.01],[.073,.181],[.068,.194],[.051,.196],[.05,.209]],25)
  cyl(p,oak,0,.208,0,.077,.025,.076,24)
  oval(p,brass,0,.192,0,.063,.0034,1).rotation.x=PI/2
  ball(p,honey,0,.225,0,.02,.014,.02,11)
  block(p,ceramic,0,.102,.071,.082,.072,.012,.005)
  for(let j=0;j<3;j++)block(p,label,0,.113-.013*j,.078,.057-.01*j,.005,.001)
  return p
}
function chopping(g,f,x,y,z,w,h,d,tilt,tint){
  const a=group(g,'砧板',x,y,z)
  a.rotation.set(-.195,0,tilt)
  f.board(a,tint,0,0,0,w,h,d,.022)
  f.board(a,tint,.021,h*.532,0,.076,.123,d,.018)
  cyl(a,edge,.021,h*.562,0,.014,d+.011,.014,14).rotation.x=PI/2
  for(const s of [-1,1])block(a,edge,(w/2-.021)*s,0,d/2+.001,.006,h-.037,.003)
}
function soap(g,x,y,z){
  const p=group(g,'洗手液',x,y,z)
  spin(p,0x7eaeaa,0,0,0,[[.046,0],[.052,.008],[.052,.123],[.028,.139],[.016,.159]],24)
  cyl(p,brass,0,.163,0,.017,.031)
  cyl(p,dark,0,.185,0,.008,.022)
  block(p,iron,-.019,.199,0,.074,.014,.018,.006)
  oval(p,cream,0,.074,.049,.026,.004).rotation.y=.081
}

export function sink(p,f){
  // 四块台面围出真实开孔，水龙头和排水孔之间能看见釉面内壁。
  const top=(a,b,near,far)=>f.board(p,lightOak,(a+b)/2,.878,(near+far)/2,b-a,.082,far-near,.009)
  const x=-2.476,z=-3.414
  top(-5.6,x-.382,-3.857,-3.039)
  top(x+.382,-1.529,-3.857,-3.039)
  top(x-.382,x+.382,-3.857,z-.217)
  top(x-.382,x+.382,z+.217,-3.039)
  const sink=group(p,'搪瓷水池',x,.919,z)
  const ring=(a,w,d)=>{
    const x=cos(a),z=sin(a)
    return [Math.sign(x)*pow(abs(x),.263)*w,Math.sign(z)*pow(abs(z),.263)*d]
  }
  const levels=[[.398,.246,.001],[.4,.246,.011],[.397,.24,.016],[.362,.206,.016],[.35,.194,0],[.329,.177,-.138],[.304,.159,-.151],[0,0,-.151]]
  const geo=grid(80,levels.length-1,(u,t,i,k)=>{
    const [w,d,y]=levels[k],[x,z]=ring(u*TAU,w,d)
    return [x,y,z]
  },{flip:true})
  painted(geo,(x,y,z,a,t)=>shade(0x6f898f,0xe2eeec,clamp(1+y*4.1-(t>.43&&t<.827 ? .24 : 0))))
  mesh(sink,geo,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  for(const [y,r,c] of [[-.15,.034,steel],[-.148,.026,dark],[-.146,.019,metal]])cyl(sink,c,.07,y,.021,r,.003)
  for(let j=0;j<7;j++)cyl(sink,dark,.07+.013*sin(j*TAU/7),-.144,.021+.013*cos(j*TAU/7),.0031,.002,.0031,7)
  const tap=group(sink,'窗台龙头',0,.2245,0)
  tube(tap,steel,[[0,.006,-.288],[0,.177,-.288],[0,.262,-.239],[0,.274,-.152],[0,.213,-.074],[0,.107,-.064]],.019,31,12)
  cyl(tap,metal,0,.111,-.064,.024,.044,.026)
  cyl(tap,steel,0,.031,-.289,.034,.063,.037)
  oval(tap,brass,0,.051,-.289,.034,.0038).rotation.x=PI/2
  for(const side of [-1,1]){
    const u=.104*side
    cyl(tap,brass,u,.037,-.279,.024,.075)
    bar(tap,metal,[u-.045,.074,-.28],[u+.045,.074,-.28],.008)
    cyl(tap,side>0?0xb36049:blue,u,.081,-.279,.013,.013)
  }
  pot(p,f,-2.945,1.148,-3.668,.619,2)
  soap(p,-2.935,.92,-3.463)
  const rack=group(p,'沥水架',-1.822,.919,-3.331)
  for(const x of [-.159,.159])bar(rack,honey,[x,.033,-.173],[x,.033,.173],.013)
  for(let j=0;j<6;j++){
    const z=-.142+j*.056
    bar(rack,edge,[-.191,.034,z],[.191,.034,z],.008)
    for(const side of [-1,1])bar(rack,oak,[.114*side,.03,z],[.114*side,.134,z-.021],.009)
    if(j===5)continue
    const plate=group(rack,'',0,.166,z+.043)
    plate.rotation.set(PI/2-.206,0,0)
    spin(plate,j%2?0xa6bdc5:ceramic,0,0,0,[[0,0],[.088,.003],[.126,.025],[.134,.032],[.127,.037],[.096,.026],[0,.016]],29)
    oval(plate,j%2?cream:blue,0,.031,0,.116,.0029).rotation.x=PI/2
  }
  f.shadow(p,-1.835,.921,-3.357,.639,.501,.331)
  const cabinet=group(p,'调味架',-1.816,1.201,-3.674)
  f.board(cabinet,honey,0,0,0,.441,.035,.221,.011)
  for(const i of [-1,0,1])enamelTin(cabinet,i*.136,.019,0,.832+.091*i,i?ceramic:blue,edge)
  for(const i of [-1,1])bar(cabinet,brass,[.186*i,-.152,-.093],[.186*i,0,.094],.009)
  chopping(p,f,-3.813,1.113,-3.634,.247,.368,.052,.157,oak)
  chopping(p,f,-3.681,1.084,-3.568,.185,.294,.035,-.158,lightOak)
}

function oven(g){
  // 柜体在这里留空，面框后方有独立的腔体、两层烤架和一扇烟色玻璃。
  const body=group(g,'珐琅烤箱')
  const band=mat(0x5d4439,{emissive:0xff5925,emissiveIntensity:.01})
  const crust=mat(0xffffff,{vertexColors:true,emissive:0xf97e34,emissiveIntensity:.01})
  const heat=mat(0xb3763e,{emissive:0xff8037,emissiveIntensity:.05})
  for(const m of [band,crust,heat])m.userData.unique=true
  block(body,nightBlue,0,.079,.145,1.107,.139,.443,.015)
  block(body,iron,0,.748,.138,1.117,.255,.451,.023)
  block(body,dark,0,.175,.115,1.091,.108,.486,.012)
  for(const s of [-1,1]){
    block(body,ink,.486*s,.396,.121,.143,.507,.501,.012)
    block(body,dark,.427*s,.429,.137,.021,.388,.455)
    block(body,iron,0,.441+s*.184,.137,.867,.031,.491)
  }
  block(body,band,0,.441,-.113,.846,.384,.019)
  for(const h of [.298,.446]){
    for(let k=0;k<6;k++)bar(body,metal,[-.407,h,k*.062-.035],[.407,h,k*.062-.035],.0052,undefined,6)
    for(let k=0;k<5;k++)bar(body,steel,[-.386+k*.193,h-.008,-.061],[-.386+k*.193,h-.008,.32],.0049,undefined,6)
  }
  const tray=group(body,'烤架',0,.314,.121)
  block(tray,0x684232,0,0,0,.727,.022,.362,.01)
  block(tray,0xddb683,0,.012,.003,.716,.003,.339)
  for(const i of [-2,-1,0,1,2])loaf(tray,.135*i,.014,.014,.868,-.14,11+i,crust)
  block(body,heat,0,.599,.264,.73,.022,.026,.009)
  const cover=group(body,'烤箱门',0,.419,.377)
  for(const s of [-1,1]){
    block(cover,iron,s*.466,0,0,.119,.517,.061,.011)
    block(cover,iron,0,s*.202,0,.837,.111,.062,.007)
    block(cover,steel,s*.394,0,.029,.014,.312,.01)
    block(cover,steel,0,s*.146,.028,.811,.016,.01)
    cyl(cover,edge,s*.369,.204,.047,.025,.081,.027,12).rotation.x=PI/2
  }
  block(cover,mat(0x403c40,{transparent:true,opacity:.37,depthWrite:false,side:T.FrontSide}),0,0,.013,.793,.278,.016)
  bar(cover,brass,[-.416,.204,.091],[.416,.204,.091],.023)
  bar(cover,edge,[-.282,.204,.091],[.282,.204,.091],.026)
  // 温控刻度、定时器和指示灯。
  for(const i of [-2,-1,1,2]){
    const hub=group(body,'温控旋钮',.202*i,.769,.389)
    cyl(hub,steel,0,0,.009,.054,.046,.057,27).rotation.x=PI/2
    cyl(hub,cream,0,0,.037,.045,.017,.049,24).rotation.x=PI/2
    for(let j=-4;j<=4;j++){
      const q=j*.518
      block(hub,brass,sin(q)*.073,cos(q)*.073,.001,.005,.011,.008).rotation.z=-q
    }
    const d=-.657+i*.593
    block(hub,ink,.021*sin(d),.021*cos(d),.048,.006,.032,.004).rotation.z=-d
  }
  block(body,dark,0,.765,.384,.226,.086,.024,.011)
  for(const [i,bits] of [[-1,0x06],[0,0x7f],[1,0x3f]]){
    const dx=.043*i
    let j=0
    for(const [x,y,w,h] of [[0,.026,.024,.003],[.014,.013,.003,.023],[.014,-.013,.003,.023],[0,-.026,.024,.003],[-.014,-.013,.003,.023],[-.014,.013,.003,.023],[0,0,.024,.003]]){
      if(bits&(1<<j))block(body,heat,dx+x-.012,.766+y,.398,w,h,.003)
      j++
    }
  }
  oval(body,brass,.062,.781,.399,.006,.002,1,10)
  const light=ball(body,heat,.091,.766,.399,.006,.006,.006)
  light.castShadow=false
  const rack=group(body,'热气',0,0,0)
  const vapor=steam(rack,-.129,1.228,-.017,.256,.483,.366)
  const preheat=(time,strength)=>{
    const intensity=strength*(.973+.027*sin(time*6.276))
    heat.emissiveIntensity=.073+intensity*2.217
    band.emissiveIntensity=.011+intensity*.497
    crust.emissiveIntensity=.048+intensity*.41
    vapor(time,strength)
  }
  return preheat
}
function instruments(g){
  const pole=-.226
  bar(g,brass,[-.507,1.786,pole],[.556,1.786,pole],.012,.012,11)
  for(const x of [-.514,.566])sphereStop(g,x,1.786,pole)
  const slots=[[-.416,.336],[-.234,.37],[-.062,.313],[.104,.419],[.277,.306],[.461,.414]]
  for(let i=0;i<slots.length;i++){
    const [x,len]=slots[i],u=i%2?oak:steel
    const hang=group(g,'挂件',x,1.786,pole)
    hang.rotation.z=.074*sin(i*1.76)
    oval(hang,brass,0,-.007,0,.029,.0057).rotation.y=PI/2
    bar(hang,u,[0,-.031,0],[0,-len,0],.0115,.011,9)
    bar(hang,wood,[0,-.051,0],[0,-.154,0],.019,.016)
    for(const h of [-.056,-.159])bar(hang,brass,[0,h-.017,0],[0,h,0],.017,.018,9)
    if(i===0){
      for(const yaw of [0,.84,1.651,2.41]){
        const wire=group(hang,'打蛋器')
        wire.rotation.y=yaw
        tube(wire,steel,[[0,-len+.046,0],[.042,-len-.055,0],[.041,-len-.109,0],[0,-len-.132,0],[-.041,-len-.109,0],[-.042,-len-.055,0],[0,-len+.046,0]],.003,19,5)
      }
    }else if(i===1||i===5){
      ball(hang,wood,0,-len-.046,0,.057,.084,.016,19)
      ball(hang,oak,0,-len-.043,.008,.048,.072,.01,17)
    }else if(i===2){
      spin(hang,steel,0,-len-.074,.025,[[0,0],[.046,.018],[.069,.044],[.073,.074],[.068,.072],[.059,.035],[0,.009]],23).rotation.x=.937
    }else if(i===3){
      block(hang,honey,0,-len-.028,0,.079,.116,.021,.009,2)
      for(let j=-1;j<=1;j++)block(hang,edge,j*.021,-len-.033,.011,.007,.06,.003,.001)
    }else{
      block(hang,steel,0,-len-.012,0,.093,.032,.011,.005)
      block(hang,steel,0,-len-.132,0,.106,.026,.011,.005)
      for(let j=-2;j<=2;j++)block(hang,steel,.023*j,-len-.074,0,.012,.105,.011,.005)
    }
  }
}
function sphereStop(p,x,y,z){
  bar(p,edge,[x,y,z],[x,y,z-.154],.011,.011)
  ball(p,brass,x,y,z,.024)
}
export function cooktop(g,motion,x){
  const p=group(g,'炉灶',x,0,-3.433)
  motion.preheat=oven(p)
  block(p,iron,0,.921,.043,1.123,.041,.574,.019)
  for(const s of [-1,1]){
    const x=s*.267
    cyl(p,steel,x,.946,.054,.166,.015)
    cyl(p,dark,x,.957,.054,.121,.008)
    for(let i=0;i<4;i++)block(p,iron,x,.97,.054,.432,.019,.015).rotation.y=i*TAU/8
    oval(p,metal,x,.962,.054,.163,.0048).rotation.x=PI/2
  }
  const soup=group(p,'铸铁小汤锅',-.22,.979,.021)
  spin(soup,0xa5503a,0,0,0,[[0,0],[.151,0],[.186,.024],[.194,.066],[.194,.169],[.201,.192],[.195,.204],[0,.204]],36)
  for(const y of [.039,.047,.059,.186])oval(soup,0xcd6b47,0,y,0,.192,.0032,1,43).rotation.x=PI/2
  oval(soup,ink,0,.204,0,.196,.0084,1,38).rotation.x=PI/2
  spin(soup,0xc16044,0,.209,0,[[.206,0],[.198,.018],[.172,.023],[.16,.03],[.109,.049],[0,.059]],32)
  for(const s of [-1,1]){
    const grip=oval(soup,iron,s*.214,.158,0,.047,.014,1.47)
    grip.rotation.x=PI/2
  }
  cyl(soup,ink,0,.278,0,.024,.023)
  cyl(soup,brass,0,.295,0,.047,.019,.039,21)
  const pan=group(p,'平底锅',.276,.979,.053)
  spin(pan,iron,0,0,0,[[0,0],[.138,0],[.168,.029],[.191,.071],[.183,.074],[.136,.015],[0,.015]],32)
  oval(pan,metal,0,.074,0,.188,.0041).rotation.x=PI/2
  bar(pan,metal,[.161,.046,.053],[.414,.121,.161],.018,.024)
  bar(pan,edge,[.234,.069,.081],[.449,.138,.179],.026,.033)
  sunnyEgg(pan,0,.017,0,1.143)
  block(p,ceramic,0,2.391,-.176,.634,.668,.379,.023)
  const hood=block(p,ceramic,0,2.086,-.153,1.188,.196,.485,.039)
  hood.rotation.x=-.17
  block(p,steel,0,1.994,-.111,1.203,.113,.549,.016)
  for(let j=0;j<7;j++)block(p,ink,.387,1.994+(j-3)*.007,.168,.164,.003,.002)
  for(let j=0;j<4;j++)ball(p,j===0?0xc15c3b:nightBlue,.01-.061*j,1.995,.169,.011,.011,.008,9)
  instruments(p)
}

function card(root,x,y,z,w,h,yaw,paint){
  const paper=group(root,'冰箱贴',x,y,z)
  paper.rotation.z=yaw
  const map=canvasTexture(320,384,paint)
  const geo=grid(12,8,(u,t)=>[(u-.5)*w,(t-.5)*h,.009*(1-t)**5*(.621+.346*sin(u*5.3))],{wrap:false})
  mesh(paper,geo,mat(0xffffff,{map,side:T.DoubleSide}))
  return paper
}
export function notices(g,f){
  const box=group(g,'面包篮',.062,2.152,-.015)
  basket(box,0,.001,0,.639,.197,.481)
  for(let j=0;j<3;j++){
    const p=loaf(box,(j-1)*.161,.153,-.047,1.16,.115+.211*j,6+j)
    p.rotation.x=1.073
  }
  const magnet=(x,y,z,c)=>{
    const tag=group(g,'磁石',x,y,z)
    cyl(tag,ink,0,0,0,.031,.011,.031,18).rotation.x=PI/2
    ball(tag,c,0,0,.012,.034,.033,.019,15)
    ball(tag,0xffecd0,-.014,.011,.028,.008,.006,.003,8)
  }
  card(g,.128,1.531,.46,.221,.294,.152,(c,w,h)=>{
    c.fillStyle='#fff1b3';c.fillRect(0,0,w,h)
    c.fillStyle='#ae6a42';c.font='bold 46px "Microsoft YaHei UI",sans-serif'
    c.fillText('小鱼曲奇',67,89)
    for(let j=0;j<3;j++){
      c.fillStyle='#34567f';c.font='32px "Microsoft YaHei UI",sans-serif'
      c.fillText(['面粉','鸡蛋','黄油'][j],81,165+62*j)
      c.strokeStyle='#ad865e';c.lineWidth=2.8;c.strokeRect(34,139+62*j,26,26)
      c.strokeStyle='#49836f';c.lineWidth=5.3;c.beginPath();c.moveTo(35,147+62*j);c.lineTo(48,161+62*j);c.lineTo(71,131+62*j);c.stroke()
      c.fillStyle='#dcab64';c.fillRect(35,181+62*j,239,2)
    }
    whaleMark(c,227,272,133,'#5376a2','#bed5e5','#243547')
  })
  magnet(.033,1.658,.47,0xca694c)
  card(g,-.139,1.808,.459,.203,.239,-.19,(c,w,h)=>{
    c.fillStyle='#fcf2d9';c.fillRect(0,0,w,h)
    c.save();c.translate(12,12)
    seascape(c,w-24,h-58,0)
    c.restore()
    c.fillStyle='#36567a';c.font='bold 24px "Microsoft YaHei UI",sans-serif'
    c.fillText('白帆湾',111,369)
  })
  magnet(-.157,1.898,.466,0x80a4c8)
  const fish=group(g,'鲸鱼磁贴',.218,1.889,.471)
  fish.rotation.z=.173
  ball(fish,blue,-.015,0,0,.074,.051,.027,21)
  ball(fish,cream,-.021,-.022,.003,.064,.032,.027,19)
  for(const i of [-1,1])ball(fish,blue,.081,i*.018,0,.045,.021,.022).rotation.z=i*.538
  ball(fish,ink,-.046,.015,.025,.0077)
  ball(fish,0xee9884,-.031,-.004,.027,.014,.007,.004,9)
  for(let j=0;j<2;j++)magnet(-.137+.176*j,1.244-.086*j,.466,[0xe7ab42,0x569588][j])
}

export function shelfSpace(g,f){
  const shelf=group(g,'窗边小搁板',-2.487,2.573,-3.697)
  f.board(shelf,oak,0,0,0,1.455,.04,.254,.012)
  for(const a of [-1,1]){
    bar(shelf,brass,[a*.56,.188,-.098],[a*.56,.188,.064],.008)
    bar(shelf,brass,[a*.56,.191,.067],[a*.56,.02,.067],.008)
    bar(shelf,brass,[a*.56,.188,-.112],[a*.56,.02,-.112],.008)
  }
  for(const j of [-1,0,1]){
    const col=[blue,0x9fae8b,0xd7875c][j+1]
    const jar=group(shelf,'',-.06+j*.19,.021,0)
    spin(jar,col,0,0,0,[[0,0],[.061,0],[.074,.016],[.074,.114],[.059,.155],[.061,.173],[0,.177]],22)
    cyl(jar,honey,0,.186,0,.072,.024)
    oval(jar,cream,0,.044,0,.074,.004).rotation.x=PI/2
    oval(jar,cream,0,.061,0,.074,.002).rotation.x=PI/2
  }
  pot(shelf,f,.481,.021,.011,.649,33)
  trailing(shelf,f,-.558,.019,.003,.428,12)
}
