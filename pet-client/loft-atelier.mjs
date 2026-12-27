// 柜里的针线活。三件洋装各有独立的衣架、内衬、袖笼、衣褶和腰带。
import { TAU,ball,bar,batch,group,grid,mesh,section,sweep,tube } from './loft-forms.mjs'
import { brass,cream,honey,lightOak,oak } from './loft-finish.mjs'
import { star } from './loft-keepsakes.mjs'
const {PI,sin,cos}=Math
const trail=(n,f)=>Array.from({length:n},(_,i)=>f(i/n))

// 沿水平方向围成一圈。外层褶皱、滚边和内衬都从同一条裁片曲线延伸。
function frock(w,f,x,y,z,size,angle,tint,trim,center){
  const g=group(w,'小礼裙',x,y,z)
  const cloth=f.fabric(tint),lace=f.fabric(0xfff4de),satin=f.fabric(trim)
  g.rotation.y=angle
  const hook=group(g,'铜钩',0,1.726-y,.064-z)
  tube(hook,brass,[[.042,-.029,0],[.041,.023,0],[.021,.047,0],[-.021,.046,0],[-.039,0,0],[0,-.052,0],[0,y-1.681,0]],.009,18,7)
  const dress=group(g,'洋装')
  dress.scale.setScalar(size)
  for(const s of [-1,1]){
    bar(dress,lightOak,[0,.077,0],[s*.236,-.035,0],.019,.017,9)
    ball(dress,honey,s*.233,-.035,0,.019)
  }
  const outline=[
    [-.99,.305,.126,.016],[-.889,.281,.119,.017],[-.751,.253,.111,.015],
    [-.585,.216,.103,.013],[-.429,.168,.088,.009],[-.393,.157,.08,.005],
    [-.34,.154,.083,.006],[-.255,.156,.09,.005],[-.167,.164,.086,.004],
    [-.08,.189,.076,.003],[-.033,.177,.061,.003],[.016,.083,.044,.001]
  ]
  function shell(a,q,margin=0){
    const [y,rx,rz,amp]=section(outline,q),wave=cos(a*12+.57*q)+.32*sin(a*7+.47)
    const body=amp*wave+margin
    return [(rx+body)*sin(a),y+cos(12*a)*amp*.35,(rz+body)*cos(a)]
  }
  mesh(dress,grid(72,28,(u,t)=>shell(TAU*u,t)),cloth)
  for(const [h,t] of [[.017,brass],[.063,trim],[.46,brass]])tube(dress,t,trail(90,i=>shell(TAU*i,h,.004)),.005,92,4,true)
  mesh(dress,grid(80,5,(u,t)=>{
    const a=TAU*u
    const [x,y,z]=shell(a,.052*t,.007+.011*(1-t)*cos(a*19))
    return [x,y-(1-t)*(.043+.011*sin(24*a)),z]
  }),lace)
  mesh(dress,grid(64,4,(u,t)=>shell(TAU*u,.414+t*.098,.013)),satin)
  for(const s of [-1,1]){
    const sleeve=group(dress,'泡泡袖',s*.169,-.075,0)
    sleeve.rotation.z=s*.485
    ball(sleeve,cloth,s*.026,-.049,0,.078,.117,.089,15)
    ball(sleeve,satin,s*.024,-.139,0,.077,.026,.087,12)
    ball(sleeve,lace,s*.024,-.16,0,.079,.021,.089,12)
    ball(dress,lace,s*.068,-.042,.068,.085,.043,.019,14).rotation.z=s*.52
    // 缎带胸花。
    ball(dress,satin,s*.039,-.074,.104,.042,.024,.017,12).rotation.z=s*.18
    sweep(dress,satin,[[s*.006,-.073,.106,.012,.009],[s*.024,-.114,.112,.014,.006],[s*.047,-.176,.108,.018,.005]],[0,0,1],10,7)
  }
  ball(dress,brass,0,-.077,.123,.014)
  for(let j=0;j<3;j++)ball(dress,brass,0,-.177-.075*j,.093,.012,.012,.007,8)
  if(center){
    // 白围裙与鲸鱼刺绣。边缘叠两层褶边，避免穿过主裙片。
    function apron(u,t,lift=0){
      const a=(u-.5)*(1.67+.174*t)
      const q=.151+t*.255+.089*(2*u-1)**4*(1-t)
      const [x,y,z]=shell(a,q,.016+.021*(1-t)+lift)
      return [x,y+.004*sin(18*u*PI),z+.028*sin((.94*t+.02)*PI)]
    }
    mesh(dress,grid(48,10,(u,t)=>apron(u,t),{wrap:false}),lace)
    for(let i=0;i<=18;i++)ball(dress,lace,...apron(i/18,0,.003),.022,.019,.011,7)
    for(const s of [-1,1]){
      tube(dress,lace,[[s*.132,.004,.058],[s*.124,-.132,.081],[s*.106,-.289,.09],[s*.099,-.356,.087]],.016,12,6)
    }
    const whale=group(dress,'小鲸刺绣',0,-.681,.195)
    ball(whale,0x447ac3,0,0,0,.071,.043,.012,16)
    ball(whale,0x467fc3,-.072,.018,0,.043,.02,.009,12).rotation.z=-.55
    ball(whale,0x679dd9,-.079,.046,0,.027,.012,.009,12).rotation.z=.55
    ball(whale,0xfff9dd,.034,.011,.013,.007)
    for(const dx of [-.012,.012])ball(whale,0x5b9dc2,dx,.063,.004,.007,.016,.006,8).rotation.z=-26*dx
  }else{
    for(let k=0;k<7;k++){
      const a=(k-3)*.311
      const [x,y,z]=shell(a,k%2?.24:.157,.006)
      star(dress,cream,x,y,z,.016,4).rotation.y=a
    }
  }
}

function slippers(w,f,x,color){
  const shelf=group(w,'搭扣皮鞋',x,.267,.133)
  for(const s of [-1,1]){
    const shoe=group(shelf,'皮鞋',.113*s,0,0)
    shoe.rotation.y=s*.132
    ball(shoe,0x4b3740,0,.035,0,.106,.032,.218,15)
    ball(shoe,color,0,.09,0,.102,.074,.211,17)
    ball(shoe,0x503337,0,.148,-.046,.076,.026,.125,12)
    ball(shoe,cream,0,.164,-.046,.06,.016,.086,12)
    tube(shoe,color,[[-.089,.091,.044],[-.065,.157,.044],[0,.174,.044],[.065,.157,.044],[.089,.091,.044]],.02,14,6)
    ball(shoe,brass,s*.073,.151,.065,.018,.021,.013,9)
    ball(shoe,0xfff9cf,.031,.139,.136,.033,.006,.013,8).rotation.x=-.318
  }
  f.shadow(shelf,0,.003,.01,.688,.458,.44)
}
export function outfits(w,f){
  bar(w,brass,[-1.048,1.726,.066],[1.048,1.726,.066],.019)
  frock(w,f,-.626,1.557,.072,.892,-.293,0x729ec2,0x345579,false)
  frock(w,f,.632,1.566,.057,.935,.27,0xda8b7a,0x954b4e,false)
  frock(w,f,-.003,1.571,.098,1.014,-.065,0x263966,0x4c6db1,true)
  slippers(w,f,-.632,0x7b4e40)
  slippers(w,f,0,0x2c3f6b)
  slippers(w,f,.632,0x964e4c)
}
export function louvers(w,f){
  const {board}=f
  for(const s of [-1,1]){
    const door=group(w,s===1?'右柜门':'左柜门',s*1.095,1.256,.446)
    door.userData.moving=true
    for(const k of [0,1])board(door,honey,-s*(.042+.629*k),0,0,.081,2.076,.093,.012)
    for(const k of [-1,0,1])board(door,oak,-s*.355,k*.993,0,.659,.093,.082)
    for(let i=0;i<24;i++)board(door,oak,-s*.352,(i-11.5)*.08,0,.586,.076,.032,.007).rotation.x=.51
    for(const a of [-1,1]){
      bar(door,brass,[0,a*.731-.079,.026],[0,a*.731+.079,.026],.021,.021)
      board(door,brass,-s*.038,a*.731,.047,.074,.124,.016)
    }
    const handle=-s*.662
    ball(door,brass,handle,0,.066,.041,.069,.013)
    bar(door,brass,[handle,0,.062],[handle,0,.122],.019)
    ball(door,brass,handle,0,.127,.043)
    star(door,cream,handle,0,.17,.023)
    door.rotation.y=s*(s>0?.349:.701)
    batch(door)
  }
}
