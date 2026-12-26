import { T, TAU, group, mat, mesh, ball, tube, bar, block, spin, oval, cyl, grid, painted, shade, batch, canvasTexture, clamp, smooth, mix, section } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass, books,frame,pot,olive } from './loft-finish.mjs'
import { pillow, roundRug, mug } from './loft-lounge.mjs'
import { bed } from './loft-layout.mjs'

// 被子由同一张连续曲面包住床垫。根据睡姿逐渐隆起，起床后重新放平。
function duvet(parent,f){
  const g=group(parent,'被子',0,0,0)
  const quilt=f.fabric(0x9cb5d3).clone()
  quilt.vertexColors=true;quilt.side=T.DoubleSide
  const top=-2.075, width=1.42
  function point(u,t,s) {
    const i=u*2-1,a=Math.abs(i), xx=i*1.652
    const over=Math.max(0,Math.abs(xx)-width+.061)
    const x=Math.sign(i)*(Math.min(Math.abs(xx),width-.061)+.134*Math.tanh(over*8.8))
    const z=top+2.762*t+.029*Math.cos(9*u)*(1-t)
    const fold=Math.sin(i*36+t*5)*.014+Math.sin(i*13+t*7)*.014
    const body=.335*s*Math.exp(-((x/.493)**2))*Math.exp(-(((z+1.96)/.716)**2))
    const y=.781+.022*Math.cos(i*5)*Math.cos(t*10)+.014*Math.sin(i*16+t*21)
      -over*1.064*clamp(over*7)-Math.max(0,z-.173)**1.228*.94 + body + fold*(.4+over*6)
    return [x,y,z>.172?.172+.263*Math.tanh((z-.172)*5.3)+fold:z]
  }
  function blanket(c,b,e,layer,pattern=false) {
    const geo=grid(86,52,(u,t)=>{
      const a=point(u,mix(b,e,1-t),0)
      a[1]+=layer
      if(pattern) a[1]+=.007*Math.sin((u*28+t*8)*TAU)
      return a
    },{wrap:false})
    painted(geo,(_x,_y,_z,u,t)=>new T.Color(0xffffff).multiplyScalar(.96+.039*Math.sin(u*53-t*5)))
    const attr=geo.attributes.position
    const raised=attr.clone(), folded=attr.clone()
    for(let i=0;i<attr.count;i++){
      const t=1-geo.attributes.uv.getY(i)
      const u=geo.attributes.uv.getX(i)
      const p=point(u,mix(b,e,t),1)
      raised.setXYZ(i,p[0],p[1]+layer,p[2])
      const q=attr.getZ(i),furl=smooth((-q-.749)/1.192)
      const roll=.184*Math.sin(Math.PI*clamp(furl))+.049*furl
      folded.setXYZ(i,p[0],attr.getY(i)+roll,q+.677*furl)
    }
    geo.morphAttributes.position=[raised,folded]
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*(e-b)*3)
    const m=mesh(g,geo,c)
    m.userData.moving=true
    return m
  }
  const foldM=f.fabric(0xfff5df).clone()
  foldM.side=T.DoubleSide;foldM.vertexColors=true
  const main=blanket(quilt,0,1,0),edge=blanket(foldM,-.007,.091,.013)
  // 绗缝：沿真实表面走线，针脚固定于床尾，下边缘自然下垂。
  const cover=group(parent,'毛毯')
  const creamMat=f.fabric(0xffe8cc).clone()
  creamMat.side=T.DoubleSide
  const cloth=grid(72,52,(u,t)=>{
    const a=point(.189+.425*u+.018*Math.sin(t*6),.434+(1-t)*.531,0)
    a[1]+=.042+.021*Math.sin(32*u+t*8)+.006*Math.sin(u*TAU*29)
    if(a[2]>.24)a[2]+=.033
    return a
  },{wrap:false})
  mesh(cover,cloth,creamMat)
  const pos=cloth.attributes.position
  for(let i=2;i<72;i+=3) {
    const path=[]
    for(let j=0;j<=52;j+=2){
      const id=i+j*73
      const a=[pos.getX(id),pos.getY(id)+.009,pos.getZ(id)]
      if(a[2]>.337)a[2]+=.015
      path.push(a)
    }
    tube(cover,i%2?0xf5d3ad:0xffe7c6,path,.011,36,6)
    const a=path[0]
    for(const s of [-1,1])bar(cover,cream,a,[a[0]+s*.015,a[1]-.089,a[2]+.018],.007,.003,5)
  }
  batch(cover)
  return (amount,unfold=0)=>{
    for(const m of [main,edge]){
      m.morphTargetInfluences[0]=amount
      m.morphTargetInfluences[1]=unfold
    }
  }
}
function bedFrame(level,f,lightMat){
  const {board}=f
  const g=group(level,'窗下的床',bed.x,0,0)
  const covers=group(level,'被褥',bed.x,0,0)
  const lift=duvet(covers,f)
  for(const x of [-1.266,1.266])for(const z of [-3.017,.118]) {
    board(g,oak,x,.154,z,.128,.294,.121,.02)
    f.shadow(g,x,.026,z,.456,.334,.49)
  }
  board(g,honey,0,.31,bed.z,bed.w+.076,.193,bed.d+.036,.021)
  block(g,f.fabric(0xffedda),0,.511,bed.z,bed.w,.308,bed.d,.121,3)
  board(g,honey,0,.693,-3.244,2.914,.787,.112,.036)
  for(const x of [-1.447,1.447])board(g,oak,x,.701,-3.233,.112,.981,.143,.031)
  board(g,lightOak,0,1.054,-3.244,2.97,.118,.159,.021)
  for(const s of [-1,1]) {
    pillow(g,f.fabric(cream),s*.649,1.025,-2.966,1.235,.784,.453,s*-.046,-.344)
    pillow(g,s===1?f.fabric(0xe6c4ab):f.fabric(enamel),s*.943,.951,-2.543,.778,.597,.492,-s*.205,-.353)
  }
  pillow(g,f.plaid,0,.727,-2.392,1.317,.803,.248,.035,-1.45)
  // 被子下方的床单，填满背光边缘
  block(g,f.fabric(0x779ac0),0,.672,-.917,2.816,.109,2.327,.05)
  f.shadow(g,0,.024,-1.36,4.5,5.234,.536)
  f.shadow(g,0,.025,-1.49,3.79,4.691,.58)
  const lights=[]
  for(const s of [-1,1]){
    const n=group(g,'床头柜',s*2.021,0,-2.944)
    board(n,oak,0,.345,0,.861,.589,.773)
    board(n,lightOak,0,.689,0,.949,.085,.833,.019)
    for(const k of [-1,1]){
      board(n,honey,0,.362+k*.131,.391,.813,.245,.037)
      ball(n,darkWood,0,.358+k*.131,.431,.034,.031,.034)
    }
    for(const k of [-1,1])board(n,oak,k*.363,.062,.289,.067,.127,.064)
    f.shadow(n,0,.008,0,1.469,1.253,.469)
    if(s===1){
      const lamp=group(n,'夜灯',-.071,.733,-.058)
      spin(lamp,lightOak,0,0,0,[[0,0],[.134,.013],[.138,.043],[.083,.062],[.038,.133],[.026,.349]],24)
      cyl(lamp,lightMat,0,.481,0,.138,.314,.271,42)
      for(let j=0;j<24;j++){
        const a=j*TAU/24
        bar(lamp,0xeec698,[Math.sin(a)*.27,.324,Math.cos(a)*.27],[Math.sin(a)*.141,.635,Math.cos(a)*.141],.0038,.0023,4)
      }
      lights.push([s*2.021-.071,1.101,-2.782])
      mug(n,.258,.735,.118,.069,mist)
    } else{
      pot(n,f,.16,.736,-.125,.828,75,true)
      for(let j=0;j<2;j++)block(n,j?mist:darkWood,-.193,.769+j*.06,.091,.293,.056,.227,.009).rotation.y=j*.27
    }
  }
  batch(g)
  return {g,covers,lights,lift}
}
function dresser(g,f){
  const {board}=f
  const vanity=group(g,'梳妆台',-3.476,0,-3.246)
  board(vanity,honey,0,.804,0,1.694,.088,.731)
  for(const s of [-1,1]){
    board(vanity,oak,s*.751,.397,0,.093,.79,.633)
    board(vanity,honey,s*.764,1.471,-.164,.074,1.373,.392)
  }
  for(let i=0;i<3;i++){
    board(vanity,lightOak,0,1.281+.408*i,-.142,1.636,.044,.429)
    if(i===0)books(vanity,-.666,1.311,-.141,10)
    if(i===1)books(vanity,-.068,1.72,-.11,8,41)
    if(i===2)block(vanity,f.fabric(0xe6d3c3),.299,2.252,-.144,.585,.258,.333,.034)
  }
  pot(vanity,f,-.467,2.122,-.158,.85,17)
  frame(vanity,f,-.353,1.887,-.229,.513,.314)
  cyl(vanity,oak,-.411,.871,.138,.118,.039)
  cyl(vanity,brass,-.411,1.019,.131,.018,.299)
  cyl(vanity,brass,-.411,1.199,.126,.213,.024,.213,32).rotation.x=1.38
  cyl(vanity,0xbed3dd,-.411,1.199,.143,.196,.012,.196,32).rotation.x=1.38
  for(let i=0;i<4;i++) {
    const x=.106*i+.164
    cyl(vanity,[0xe4bbac,0xb8d2de,cream,0xf1c8da][i],x,.923,.176,.042,.16+.026*i,.041)
    cyl(vanity,brass,x,1.013+.013*i,.176,.028,.024)
  }
  for(const s of [-1,1])for(const k of [-1,1]){
    bar(vanity,honey,[.22*s,0,1.014+.211*k],[.155*s,.457,1.014+.166*k],.028,.033,7)
  }
  block(vanity,f.fabric(0x7993af),0,.473,1.014,.558,.137,.558,.063,3)
  f.shadow(vanity,0,.003,.33,2.604,2.348,.39)
  return batch(vanity)
}
function wardrobe(level,f) {
  const g=group(level,'百叶衣柜')
  const {board}=f
  const w=group(g,'衣橱',4.249,0,-2.982)
  board(w,oak,0,1.166,-.442,2.189,2.318,.075)
  board(w,honey,0,2.307,0,2.311,.109,1.015)
  for(const s of [-1,1]){
    board(w,honey,1.074*s,1.175,0,.083,2.303,.958)
    board(w,honey,0,.153,0,2.149,.213,.914)
    board(w,honey,0,1.842,0,2.201,.054,.872)
    block(w,f.fabric(s<0?0xc2a48d:0xe2d3bb),s*.42,2.036,.025,.788,.298,.668,.031,2)
    block(w,cream,s*.42,2.067,.362,.187,.074,.014)
    const door=group(w,'',s*1.115,1.256,.427)
    door.rotation.y=s*(s>0?.293:1.079)
    for(const k of [0,1])board(door,honey,-s*(.027+.644*k),0,0,.066,2.066,.089)
    for(const k of [-1,0,1])board(door,oak,-s*.338,k*.993,0,.675,.092,.081)
    for(let i=0;i<24;i++)board(door,oak,-s*.344,(i-11.5)*.08,0,.589,.079,.026,.006).rotation.x=.508
    ball(door,brass,-s*.639,-.014,.075,.03)
  }
  bar(w,brass,[-1,1.726,.066],[1,1.726,.066],.019)
  for(let i=0;i<6;i++){
    const shirt=group(w,'',-.684+i*.238,1.522,.035)
    shirt.rotation.y=-.56+.035*i
    const c=f.fabric([0x728aad,0x6179a0,0xffe3ca,0xfff5e7,0xc68f83,0xa9c2d6][i])
    oval(shirt,brass,0,.177,0,.045,.008)
    for(const s of [-1,1]){
      bar(shirt,oak,[0,.162,0],[s*.24,.017,0],.014)
      block(shirt,c,s*.228,-.153,0,.15,.368,.151,.045,1).rotation.z=s*.326
    }
    block(shirt,c,0,-.456,0,.421,1.014,.118,.046,2)
    for(let j=0;j<6;j++)ball(shirt,cream,.01,-.073-j*.139,.066,.01,.011,.007,7)
  }
  f.shadow(w,0,.004,0,3.493,1.922,.61)
  const mirror=group(g,'穿衣镜',5.175,0,.222)
  mirror.rotation.y=-1.338
  const panel=group(mirror,'',0,1.052,0)
  panel.rotation.x=-.117
  board(panel,honey,0,0,0,1.194,2.04,.093,.043)
  const glass=canvasTexture(256,512,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h)
    ;['#f4cf9e','#e8d0af','#9cc3d3','#b3d2db','#d6dfd7','#edc19a','#e5b989'].forEach((c,i)=>grad.addColorStop(i/6,c))
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#fffcf146'
    for(const y of [32,79,314])ctx.fill(new Path2D('M0 '+y+' l224 143 v'+(y===32?29:9)+' l-224 -143 Z'))
  })
  const pane=mesh(panel,new T.PlaneGeometry(1.061,1.914),mat(0xffffff,{map:glass}),0,0,.053)
  pane.castShadow=false
  const silver=new T.Reflector(new T.PlaneGeometry(1.058,1.912),{
    color:0xbfbfc5,textureWidth:1104,textureHeight:688,clipBias:.0007,multisample:2
  })
  silver.position.z=.058
  silver.name='镜面'
  silver.visible=false
  silver.userData.separate=true
  panel.add(silver)
  bar(mirror,oak,[0,.056,-.542],[0,1.438,-.113],.031)
  for(const s of [-1,1])board(mirror,oak,s*.499,.058,0,.051,.101,.539)
  f.shadow(mirror,0,.012,0,2.98,.973,.44)
  return batch(g)
}

export function makeBedroom(level,f,wall){
  const lampMat=mat(0xffe6b0,{emissive:0xffcb77,emissiveIntensity:.245})
  lampMat.userData.unique=true
  const bulbMat=mat(0xffe2a3,{basic:true})
  bulbMat.userData.unique=true
  const {g,covers,lift,lights}=bedFrame(level,f,lampMat)
  const shelf=dresser(level,f),closet=wardrobe(level,f)
  const floor=group(level,'地毯和坐垫')
  roundRug(floor,f,.539,.107,5.285,3.336)
  const poof=group(floor,'蓝色坐垫',2.687,0,.618)
  const cushion=ball(poof,f.fabric(0x849fbe),0,.17,0,.503,.19,.51,26)
  for(let i=0;i<26;i++){
    const a=i*TAU/26
    tube(poof,0x94abc7,Array.from({length:11},(_,j)=>[.51*Math.sin(Math.PI*j/10)*Math.cos(a),.171+.19*Math.cos(Math.PI*j/10),.51*Math.sin(Math.PI*j/10)*Math.sin(a)]),.005,10,4)
  }
  f.shadow(poof,0,.023,0,1.439,1.393,.423)
  batch(floor)
  const strand=group(wall,'星灯')
  for(const s of [-1,1]){
    const pts=[]
    for(let i=0;i<=24;i++) {
      const k=i/24
      const pt=[s*(.184+k*4.979),3.41-.879*k-.58*Math.sin(k*Math.PI),.22+.078*Math.sin(k*9)]
      pts.push(pt)
      if(i%2===0){
        bar(strand,0x896143,pt,[pt[0],pt[1]-.049,pt[2]],.007,.007,5)
        ball(strand,bulbMat,pt[0],pt[1]-.074,pt[2],.034,.042,.035,10).castShadow=false
      }
    }
    tube(strand,darkWood,pts,.008,40,5)
  }
  batch(strand)
  const nightLamp=new T.PointLight(0xffad55,1,4.4,1.81)
  nightLamp.position.set(...lights[0]);level.add(nightLamp)
  return {bed:g,cover:covers,closet,shelf,lift,silver:closet.getObjectByName('镜面'),light(night) {
    nightLamp.intensity=night?2.13:.287
    lampMat.emissiveIntensity=night?1:.122
    bulbMat.color.set(night?0xffdf8f:0xfff3c4)
  }}
}
