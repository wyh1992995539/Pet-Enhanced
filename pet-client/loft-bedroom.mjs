import { T, TAU, v, group, mat, mesh, ball, tube, bar, block, spin, oval, cyl, grid, painted, shade, batch, canvasTexture, clamp, smooth, mix, section, rng } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass, books,frame,pot,olive } from './loft-finish.mjs'
import { pillow, roundRug, mug } from './loft-lounge.mjs'
import { H,bed,bedStep,known } from './loft-layout.mjs'
import { outfits,louvers } from './loft-atelier.mjs'
import { star } from './loft-keepsakes.mjs'
import { quiltPoint as point } from './loft-bedtime.mjs'
import { cradle } from './loft-phone.mjs'
import { silverGlass, vanityDetails } from './loft-vanity.mjs'

// 绗缝、针脚和星纹画在同一张局部织物贴图上。被面曲率跟着每种姿态变。
function quilting(ctx,w,h){
  const seed=rng(27113)
  ctx.fillStyle='#9bb7d2';ctx.fillRect(0,0,w,h)
  ctx.save();ctx.translate(w*.5,h*.5);ctx.rotate(Math.PI*.25)
  for(let j=-8;j<=8;j++){
    ctx.strokeStyle='#799abc';ctx.lineWidth=2.65
    ctx.beginPath();ctx.moveTo(-986,j*97);ctx.lineTo(986,j*97)
    ctx.moveTo(j*97,-986);ctx.lineTo(j*97,986);ctx.stroke()
    ctx.setLineDash([4.5,3.6]);ctx.strokeStyle='#cfdfeb';ctx.lineWidth=1.85
    ctx.beginPath();ctx.moveTo(-986,j*97-3);ctx.lineTo(986,j*97-3)
    ctx.moveTo(j*97-3,-986);ctx.lineTo(j*97-3,986);ctx.stroke()
    ctx.setLineDash([])
    for(let i=-8;i<=8;i++){
      const x=(i+.5)*97,y=(j+.5)*97
      if((j+i)%2)continue
      ctx.fillStyle='rgba(236,247,255,.63)'
      ctx.beginPath()
      for(let k=0;k<8;k++){
        const t=(k-1)*TAU/8,r=k%2?4:11
        ctx.lineTo(x+r*Math.cos(t),y+r*Math.sin(t))
      }
      ctx.closePath();ctx.fill()
    }
  }
  ctx.restore()
  const image=ctx.getImageData(0,0,w,h)
  for(let i=0;i<w*h;i++){
    const delta=18*seed()-9+(i%2===0?2:-2)
    for(let j=0;j<3;j++)image.data[4*i+j]+=delta
  }
  ctx.putImageData(image,0,0)
}
function duvet(parent,f){
  const g=group(parent,'被子')
  const quilt=mat(0xffffff,{map:canvasTexture(1024,1024,quilting),side:T.DoubleSide,vertexColors:true})
  const planes=[]
  // 四层共用曲面及关键姿态。折起时同时修正切线法线，让光沿着卷边移动。
  function blanket(c,b,e,layer,rise=0,res=13,rolled=false) {
    const surface=(u,t,mode)=>{
      if(rolled){
        const p=point(u,-.006,mode),a=t*Math.PI
        p[1]+=.011-.028*(1-Math.cos(a))
        p[2]-=.03*Math.sin(a)
        return p
      }
      const p=point(u,mix(b,e,1-t),mode)
      p[1]+=layer+rise*Math.sin(Math.PI*t)**.64
      return p
    }
    const geo=grid(96,res,(u,t)=>surface(u,t,'flat'),{wrap:false})
    painted(geo,(_x,_y,_z,u,t)=>new T.Color(0xffffff).multiplyScalar(.95+.047*Math.sin(u*53-t*5)))
    geo.morphAttributes={position:[],normal:[]}
    geo.morphTargetsRelative=true
    for(const mode of ['open','lap','cover','tug','breath']){
      const pose=grid(96,res,(u,t)=>surface(u,t,mode),{wrap:false})
      for(const k of ['position','normal']){
        const attr=pose.attributes[k],origin=geo.attributes[k]
        for(let i=0;i<attr.array.length;i++)attr.array[i]-=origin.array[i]
        geo.morphAttributes[k].push(attr)
      }
      pose.dispose()
    }
    const uv=geo.attributes.uv
    if(c!==quilt)for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*(e-b)*3)
    const m=mesh(g,geo,c)
    m.userData.moving=true
    planes.push(m)
  }
  const cuff=color=>mat(color,{map:f.fabric(cream).map,side:T.DoubleSide,vertexColors:true})
  blanket(quilt,0,1,0,0,72)
  blanket(cuff(0xfff5e3),-.006,.074,.011,.021)
  blanket(cuff(0x587ea3),.055,.062,.034,.002,2)
  blanket(cuff(0xe9b675),.064,.067,.03,.002,2)
  blanket(cuff(0xffeed1),0,.028,0,0,10,true)
  // 绗缝：沿真实表面走线，针脚固定于床尾，下边缘自然下垂。
  const cover=group(parent,'毛毯')
  const creamMat=f.fabric(0xffe8cc).clone()
  creamMat.side=T.DoubleSide
  const cloth=grid(72,52,(u,t)=>{
    const a=point(.189+.425*u+.018*Math.sin(t*6),.434+(1-t)*.531)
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
  return (s,time)=>{
    for(const m of planes){
      const a=m.morphTargetInfluences
      a[0]=s?.open||0
      a[1]=s?.lap||0
      a[2]=s?.cover||0
      a[3]=s?.tug||0
      a[4]=a[2]*Math.sin(time*TAU/4.25)
    }
  }
}
// 床单会在掌心、膝盖和臀部下轻轻压低。织物和接触阴影一起变化，起身时恢复原状。
function beddingPressure(parent,f,pillow){
  const pad=grid(84,54,(u,t)=>{
    const x=(u-.5)*2.808,z=.233-t*3.147
    const edge=Math.max(0,(Math.abs(x)-1.354)*20,(z-.183)*20,(-z-2.864)*20)
    return [x,.729-.039*edge**2+.003*Math.cos(z*17+x*4)*Math.sin(x*8),z]
  },{wrap:false})
  painted(pad,()=>0xffffff)
  const surface=f.fabric(0xe4e9ed).clone()
  surface.vertexColors=true
  const sheet=mesh(parent,pad,surface)
  sheet.userData.moving=true
  const {position,color,uv}=pad.attributes
  const p=position.array.slice(),q=color.array
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4.127,uv.getY(i)*4.731)
  const marks=[]
  for(const x of [-.971,.949])marks.push([x,-2.557,.476,.219,.285,.004])
  const fixed=marks.length,pt=v()
  const foot=f.shadow(parent,bedStep.x-bed.x,bedStep.h+.002,bedStep.z,.336,.381,.54,0x331e32)
  foot.userData.separate=true;foot.visible=false
  const mattress=parent.position.x
  let previous=''
  function draw(){
    for(let i=0;i<p.length;i+=3){
      const x=p[i],z=p[i+2]
      let weight=0,sink=0
      for(let j=0;j<marks.length;j++){
        const m=marks[j]
        const a=(x-m[0])/m[2],b=(z-m[1])/m[3]
        const r=a*a+b*b
        if(r>1.9)continue
        const ratio=Math.exp(-r*2.446)
        weight+=ratio*m[4]
        sink+=ratio*m[5]
      }
      position.array[i+1]=p[i+1]-Math.min(.051,sink)
      const amount=Math.min(.709,weight)
      q[i]=1-amount*.973;q[i+1]=1-amount;q[i+2]=1-amount*.864
    }
    position.needsUpdate=true;color.needsUpdate=true
    pad.computeVertexNormals()
  }
  let hands
  return (s,pet)=>{
    const key=s?(s.dir?'move':s.nap?'sleep':'phone'):'empty'
    if(key===previous&&key!=='move')return
    previous=key
    marks.length=fixed
    foot.visible=false
    if(s){
      const x=(s.x??known.sleep.spot[0])-mattress,z=s.z??known.sleep.spot[1]
      const sit=s.perch||0,k=s.knee||0,nap=s.nap||0
      const step=smooth((x+mattress-bedStep.x+.356)/.193)*smooth((bedStep.x+.388-x-mattress)/.205)
      if(step){
        foot.visible=true
        foot.position.x=clamp(x,bedStep.x-mattress-.11,bedStep.x-mattress+.11)
        foot.material.opacity=step*mix(.523,.071,smooth(((s.y||0)-bedStep.h)/.196))
      }
      const close=smooth((x+1.514)/.203)
      if(close){
        marks.push([x,z,.39,.271,.498*close,.029*(sit+k)])
        if(nap)marks.push([x,z-.32,.493,.437,.62*nap,.043*nap])
        if(s.dir){
          hands??=['Hand','Hand_1'].map(key=>pet.root.getObjectByName(key))
          for(const hand of hands){
            if(!hand)continue
            hand.getWorldPosition(pt)
            const touch=1-smooth((pt.y-H-.762)/.082)
            if(touch>0)marks.push([pt.x-mattress,pt.z,.111,.102,.547*touch,.015*touch])
          }
          if(k)for(const {shin} of pet.legs){
            shin.getWorldPosition(pt)
            marks.push([pt.x-mattress,pt.z,.131,.114,.422*k,.012*k])
          }
        }
      }
    }
    const weight=s?.nap||0
    pillow.scale.z=1-.164*weight
    pillow.position.y=.807-.021*weight
    draw()
  }
}
function bedFrame(level,f,lightMat){
  const {board}=f
  const g=group(level,'窗下的床',bed.x,0,0)
  const covers=group(level,'被褥',bed.x,0,0)
  const raise=duvet(covers,f)
  const stool=group(g,'床边脚凳',bedStep.x-bed.x,0,bedStep.z)
  for(const s of [-1,1])for(const b of [-1,1]){
    spin(stool,oak,.209*s,.004,.334*b,[[.034,0],[.028,.061],[.029,.138],[.049,.171],[.044,.217]],12)
    cyl(stool,brass,.209*s,.066,.334*b,.034,.022,.034,10)
  }
  board(stool,honey,0,.199,0,.545,.076,.842,.023)
  block(stool,f.plaid,0,bedStep.h-.048,0,bedStep.w,.096,bedStep.d,.045,3)
  block(stool,f.fabric(enamel),0,bedStep.h-.055,0,bedStep.w+.004,.014,bedStep.d+.004,.007)
  f.shadow(stool,0,.012,0,.942,1.102,.55)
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
  const cushion=pillow(g,f.plaid,-.203,.807,-2.399,1.189,.813,.292,.035,-1.472)
  cushion.userData.moving=true;batch(cushion)
  const settle=beddingPressure(g,f,cushion)
  const stored=cradle(g,f)
  const lift=(s,time,pet)=>{
    raise(s,time);settle(s,pet)
    stored.visible=!pet?.props?.phone?.visible
  }
  // 被子下方的床单，填满背光边缘
  block(g,f.fabric(0xe4e9ed),0,.651,-1.316,2.816,.071,3.126,.031)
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
  vanityDetails(vanity,f)
  for(const s of [-1,1])for(const k of [-1,1]){
    bar(vanity,honey,[.22*s,0,1.014+.211*k],[.155*s,.457,1.014+.166*k],.028,.033,7)
  }
  f.shadow(vanity,0,.003,.33,2.604,2.348,.39)
  return batch(vanity)
}
function wardrobe(level,f) {
  const g=group(level,'百叶衣柜')
  const {board}=f
  const w=group(g,'衣橱',4.249,0,-2.982)
  board(w,oak,0,1.166,-.442,2.189,2.318,.075)
  board(w,honey,0,2.307,0,2.311,.109,1.015)
  board(w,honey,0,.153,0,2.149,.213,.914)
  board(w,honey,0,1.842,0,2.201,.054,.872)
  board(w,lightOak,0,2.235,.404,2.223,.056,.121,.023)
  board(w,lightOak,0,.277,.433,2.162,.043,.077,.013)
  board(w,lightOak,0,.066,.024,2.235,.099,.933,.019)
  board(w,brass,0,1.854,.44,2.154,.013,.011,.004)
  for(const s of [-1,1]){
    board(w,honey,1.074*s,1.175,0,.083,2.303,.958)
    block(w,f.fabric(s<0?0xc2a48d:0xe2d3bb),s*.42,2.036,.025,.788,.298,.668,.031,2)
    block(w,cream,s*.42,2.067,.362,.187,.074,.014)
    block(w,brass,s*.42,2.067,.375,.139,.033,.014,.006)
    block(w,darkWood,s*.42,2.067,.384,.099,.014,.005)
  }
  outfits(w,f)
  louvers(w,f)
  f.shadow(w,0,.004,0,3.493,1.922,.61)
  const mirror=group(g,'穿衣镜',5.175,0,.222)
  mirror.rotation.y=-1.338
  const panel=group(mirror,'',0,1.052,0)
  panel.rotation.x=-.052
  board(panel,honey,0,0,0,1.194,2.04,.093,.043)
  for(const s of [-1,1]){
    board(panel,brass,s*.546,0,.059,.021,1.945,.019,.007)
    board(panel,lightOak,s*.581,0,.034,.042,2.011,.046,.014)
    board(panel,brass,0,s*.966,.059,1.102,.022,.019,.007)
    star(panel,brass,s*.486,.894,.091,.047,4)
    ball(panel,cream,s*.486,.895,.106,.012)
    for(const y of [-.915,.915])ball(panel,brass,s*.553,y,.075,.017)
  }
  const glass=canvasTexture(256,512,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h)
    ;['#f4cf9e','#e8d0af','#9cc3d3','#b3d2db','#d6dfd7','#edc19a','#e5b989'].forEach((c,i)=>grad.addColorStop(i/6,c))
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#fffcf146'
    for(const y of [32,79,314])ctx.fill(new Path2D('M0 '+y+' l224 143 v'+(y===32?29:9)+' l-224 -143 Z'))
  })
  const pane=mesh(panel,new T.PlaneGeometry(1.061,1.914),mat(0xffffff,{map:glass}),0,0,.053)
  pane.castShadow=false
  const silver=silverGlass(new T.PlaneGeometry(1.058,1.912),1.058,1.912,680,1192,.0007)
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

export function makeBedroom(level,f,wall,fairy){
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
      const pt=[s*(.515+k*4.648),3.187-.705*k-.496*Math.sin(k*Math.PI),.347+.052*Math.sin(k*9)]
      pts.push(pt)
      if(i%2===0){
        bar(strand,0x896143,pt,[pt[0],pt[1]-.049,pt[2]],.007,.007,5)
        if(i%6===2)star(strand,bulbMat,pt[0],pt[1]-.095,pt[2],.065).castShadow=false
        else ball(strand,bulbMat,pt[0],pt[1]-.074,pt[2],.034,.042,.035,10).castShadow=false
        fairy?.glow(strand,pt[0],pt[1]-.077,pt[2]+.028,i%6===2?.582:.413)
      }
    }
    tube(strand,darkWood,pts,.008,40,5)
  }
  batch(strand)
  const nightLamp=new T.PointLight(0xffad55,1,4.4,1.81)
  nightLamp.position.set(...lights[0]);level.add(nightLamp)
  const doors=['左柜门','右柜门'].map(k=>closet.getObjectByName(k))
  let open=0
  function fitting(life,dt){
    if(!life)return
    const byMirror=life.floor===2&&(life.key==='wardrobe'||life.goal==='wardrobe')?
      smooth((2.472-Math.hypot(life.x-4.093,life.z-.37))/1.776):0
    open=mix(open,byMirror,dt>0?1-Math.exp(-dt*3.1):1)
    doors[0].rotation.y=-mix(.701,1.396,smooth(open))
    doors[1].rotation.y=mix(.349,1.373,smooth(open))
  }
  const glass=shelf.getObjectByName('梳妆小镜')
  return {bed:g,cover:covers,closet,shelf,lift,fitting,glass,silver:closet.getObjectByName('镜面'),light(night) {
    nightLamp.intensity=night?2.13:.287
    lampMat.emissiveIntensity=night?1:.122
    bulbMat.color.set(night?0xffde9a:0xfff3c4)
    if(night)bulbMat.color.multiplyScalar(1.825)
  }}
}
