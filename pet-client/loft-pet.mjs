import { T, TAU, v, group, joint, clamp, smooth, mix, batch, block, ball, bar, mesh, grid, painted, mat, tube } from './loft-forms.mjs'
import { makeFace,eyelids } from './loft-face.mjs'
import { makeHair } from './loft-hair.mjs'
import { outfit } from './loft-outfit.mjs'
import { puzzle } from './loft-lounge.mjs'
import { tableware,mouthful } from './loft-tableware.mjs'
import { woodenSpoon,holdLadle } from './loft-baking.mjs'
import { quiltGrip } from './loft-bedtime.mjs'
import { handset,handsetPose } from './loft-phone.mjs'
import { dangle,mime } from './loft-manners.mjs'

import { desk,known,keyboard,keystroke } from './loft-layout.mjs'
import { PET_SCALE,balance,foot,turnFeet } from './loft-stride.mjs'
export { PET_SCALE } from './loft-stride.mjs'
export const seatOffset=.578
export const seated=new Set(['sofa','drink','dine','desk','cube','bedphone','sofaDrink','sofaCube','swing','album','nook'])

// 书脊固定于双手之间，翻页时纸张先弯起再落回左页。封面的船对应屋外的帆船。
function pictureBook(chest){
  const book=group(chest,'海边绘本')
  const edge=0xc18235, gold=0xffdc87, page=0xffebbe, ink=0x26456f, mint=0x689eb5
  const halves=[]
  for(const s of [-1,1]){
    const cover=group(book,'精装封面')
    halves.push(cover)
    const x=s*.126
    block(cover,ink,x,0,0,.253,.316,.023,.011,2)
    block(cover,page,x,0,-.022,.238,.289,.032,.009)
    for(const side of [-1,1]){
      block(cover,gold,x,side*.131,.012,.209,.005,.002)
      block(cover,gold,x+.103*side,0,.012,.004,.265,.002)
      ball(cover,gold,x+.079*side,.101,.013,.008,.008,.003,8)
    }
    if(s>0){
      ball(cover,0xefa95a,x+.039,.04,.012,.042,.042,.004,22)
      const sail=(p,c)=>mesh(cover,new T.ShapeGeometry(new T.Shape(p.map(([a,b])=>new T.Vector2(x+a,b)))),c,0,0,.018)
      sail([[-.06,-.019],[.006,.076],[.006,-.019]],page)
      sail([[.014,-.019],[.014,.055],[.053,-.019]],mint)
      sail([[-.066,-.029],[.072,-.029],[.047,-.051],[-.046,-.051]],gold)
      for(let j=0;j<3;j++){
        const cx=x+.043*(j-1)
        tube(cover,mint,[[cx-.023,-.064,.016],[cx,-.071,.016],[cx+.023,-.064,.016]],.003,6,5)
      }
    }else{
      ball(cover,mint,x,.014,.012,.061,.036,.006)
      for(const q of [-1,1])ball(cover,gold,x+.019*q,.071,.013,.021,.005,.002).rotation.z=.64*q
      ball(cover,gold,x+.03,.018,.018,.006,.006,.002)
      ball(cover,mint,x-.063,.031,.014,.033,.012,.003).rotation.z=-.577
      for(let j=0;j<2;j++)block(cover,gold,x,-.059-j*.023,.013,.107-j*.033,.008,.002)
    }
    block(cover,s<0?0x97c4d1:0xffc88f,x,.036,-.039,.189,.143,.002)
    ball(cover,s>0?0xfebb65:page,x-.031,.062,-.041,.026,.026,.001,12)
    for(let j=0;j<4;j++)block(cover,0xa88261,x,-.059-.019*j,-.039,j===3?.115:.17,.005,.002)
    batch(cover)
  }
  const spine=group(book,'书脊')
  block(spine,ink,0,0,-.006,.039,.319,.046,.017,2)
  for(const h of [-.117,-.102,.108,.123])block(spine,edge,0,h,.006,.041,.007,.033,.003)
  block(spine,0xd65f45,.047,-.14,-.031,.019,.097,.004).rotation.z=.207
  batch(spine)
  const leaf=grid(12,4,(u,w)=>[u*.232,(w-.5)*.286,0],{wrap:false})
  painted(leaf,(x,y)=>new T.Color(page).multiplyScalar(.863+.177*x/.232))
  const sheet=mesh(book,leaf,mat(0xffffff,{side:T.DoubleSide,vertexColors:true}))
  function turn(t,breath,wave,hold){
    const time=t%6.8
    const phase=smooth((time-4.693)/1.156)
    const lift=Math.sin(phase*Math.PI)
    const angle=.281+.04*breath+.064*lift+.443*(1-hold)
    book.position.set(.014*wave,.343+.016*breath-.131*(1-hold),.568+.016*wave)
    book.rotation.set(-.419-.024*breath-.067*lift,.085*wave+.089*lift,.025*breath)
    for(let j=0;j<2;j++)halves[j].rotation.y=(j?1:-1)*angle
    sheet.visible=phase>0&&phase<1
    if(sheet.visible){
      const pos=leaf.attributes.position,uv=leaf.attributes.uv
      for(let i=0;i<pos.count;i++){
        const u=uv.getX(i),w=uv.getY(i)
        const theta=mix(Math.PI-angle,angle,phase)+lift*(.441*(1-u)-.286*w)
        pos.setXYZ(i,.235*u*Math.cos(theta),.283*(w-.5)+.025*u*lift,-.041-.235*u*Math.sin(theta))
      }
      pos.needsUpdate=true;leaf.computeVertexNormals()
    }
    const release=smooth((time-4.082)/.611)*(1-smooth((time-5.287)/.722))
    return s=>{
      const grip=v(s*.243,-.047,.015).applyAxisAngle(v(0,1,0),angle*s)
      if(s<0&&release>0)grip.lerp(v(-.218+.172*phase,.043+.025*lift,-.069-.114*lift),release)
      return grip.applyQuaternion(book.quaternion).add(book.position)
    }
  }
  return {album:book,turn}
}

function dishes(g) {
  const {dinner,bowl,sticks,rice,cup,brew}=tableware(g)
  const cube=puzzle(g,.336),layer=cube.getObjectByName('魔方顶层')
  const spoon=woodenSpoon(g)
  for(const b of [cube,spoon])batch(b)
  return {dinner,bowl,sticks,rice,cup,brew,cube,layer,spoon,...handset(g),...pictureBook(g)}
}

// 双段逆运动学在上身局部空间求解。腕、碗、杯、筷子共享同一接触点。
const down=v(0,-1,0)
function reach({arm,fore,s},goal,amount,elbowUp=0,flex=false) {
  const shoulder=arm.position
  const forward=smooth((goal.z-.6)/.247)
  shoulder.z=mix(shoulder.z,.125+.047*forward,amount)
  shoulder.y=mix(shoulder.y,.409+.057*forward*smooth((goal.y-.412)/.276),amount)
  const d=goal.clone().sub(shoulder)
  const dist=Math.max(d.length(),.001)
  d.multiplyScalar(1/dist)
  const extension=clamp(dist/.493,1,1.461)
  const a=.238*extension,b=.264*extension
  const u=clamp((dist*dist+a*a-b*b)/(2*dist),0,a)
  const w=Math.sqrt(Math.max(0,a*a-u*u))
  const pole=v(s*(.95+.553*elbowUp),-1+1.15*elbowUp,-.24+.61*elbowUp)
  pole.addScaledVector(d,-pole.dot(d)).normalize()
  const elbow=shoulder.clone().addScaledVector(d,u).addScaledVector(pole,w)
  const upper=new T.Quaternion().setFromUnitVectors(down,elbow.clone().sub(shoulder).normalize())
  const lower=goal.clone().sub(elbow).normalize()
  // 空手托腮时，肘部接近完全弯曲。只在上臂局部空间求屈伸，避免
  // 从肩部和前臂各自的世界朝向插值时，手腕突然绕前臂反向翻转。
  const relative=upper.clone().invert()
  if(flex)relative.setFromUnitVectors(down,lower.applyQuaternion(relative))
  else relative.multiply(new T.Quaternion().setFromUnitVectors(down,lower))
  arm.quaternion.slerp(upper,amount)
  fore.quaternion.slerp(relative,amount)
  arm.scale.setScalar(mix(arm.scale.x,extension,amount))
}

// 把桌面上的静止物品换算到胸骨空间。身体在呼吸、前倾或起跳时，物品在松手后仍留在桌面上。
function onTable(item,at,rotation,pelvis,chest,carry,tilt,lift){
  const hip=pelvis.quaternion.clone().invert(),upper=chest.quaternion.clone().invert()
  const local=at.sub(pelvis.position).applyQuaternion(hip).sub(chest.position).applyQuaternion(upper)
  const q=upper.clone().multiply(hip)
  item.position.lerp(local,1-carry).add(v(0,lift,0).applyQuaternion(q))
  item.quaternion.slerp(q.multiply(rotation),1-tilt)
}

// 固定底层的手一直托着棱边。另一只手先往外收，再顺着顶层的转向推过角点。
// 45 度处方块比正放时多伸出四成，掌心也要跟着改变半径。
function puzzleGrip(s,move,phase,amount,rotation){
  const yaw=rotation.y,roll=rotation.z
  if(s<0)return v(-.245-.026*roll+.019*yaw,-.065*amount,.013*amount)
  const reset=smooth(phase/.314),progress=1-reset+move
  const edge=.179,angle=move*Math.PI/2
  const a=Math.cos(angle),b=Math.sin(angle),z=.071*(1-2*progress)
  const support=Math.min((edge+b*z)/Math.max(.001,a),(edge-a*z)/Math.max(.001,b))
  const free=Math.sin(Math.PI*reset)**2
  const x=support+.054+.033*free-.022*roll-.009*progress+.007*Math.sin(Math.PI*move)
    +.009*smooth((-yaw-.314)/.083)*progress
  return v(mix(.236,x,amount),(.094+.018*free)*amount,z*amount)
}

// 从键帽反推手腕在胸前的目标点。把每次呼吸、侧摆造成的偏移一并扣除。
function atKeyboard(t,side,cycle,state,pelvis,chest){
  const k=state.typing?.[side<0?0:1]??keystroke(t,side,cycle)
  const {spot,base}=known.desk
  // 手臂伸长时手套也随骨架放大，两排键对应的掌心半径不同。
  const pad=.03298+.00021*side-.00381*((k.z-keyboard.z)/keyboard.dz-2)
  const hit=v(spot[1]-desk.z-k.x,keyboard.top-base+pad+k.lift-k.depth,desk.x-spot[0]-k.z)
  return hit.multiplyScalar(1/PET_SCALE).sub(pelvis.position).applyQuaternion(pelvis.quaternion.clone().invert())
    .sub(chest.position).applyQuaternion(chest.quaternion.clone().invert())
}

// 床沿支撑和抓被角都按世界位置锁定掌心，呼吸、蹲起和倾身后重新解算。
function sleepReach(limb,body,pelvis,chest,breath){
  const {s}=limb,k=body
  const {x,y,z,yaw,grip,hand,openArm,rocks,sweep}=k
  const c=Math.cos(yaw),d=Math.sin(yaw)
  const local=(xx,yy,zz)=>v((xx-x)*c-(zz-z)*d,yy-y,(xx-x)*d+(zz-z)*c)
    .multiplyScalar(1/PET_SCALE).sub(pelvis.position).applyQuaternion(pelvis.quaternion.clone().invert())
    .sub(chest.position).applyQuaternion(chest.quaternion.clone().invert())
  if(hand){
    const first=smooth((-x-.909)/.136),arc=first*Math.sin(Math.PI*hand)
    reach(limb,local(-.77-.104*arc,.782+.225*arc,-1.637-.171*s),hand)
  }
  if(openArm){
    const lift=Math.max(0,-s*Math.sin(k.beat))
    const forward=.136+.106*s*Math.cos(k.beat),side=.144*s-.022*rocks
    reach(limb,local(x+c*side+d*forward,.775+.045*lift,z+c*forward-d*side),openArm)
  }
  if(sweep){
    const dx=.182*s
    reach(limb,local(x+dx,.752,z+.045),sweep*.937)
  }
  if(k.edge)reach(limb,local(-.713,.791+.013*smooth((x+.646)/.108),z+.193*s),k.edge)
  if(grip){
    const [px,py,pz]=quiltGrip(k,known.sleep.spot[0]+.127*s,breath)
    const arc=Math.sin(Math.PI*grip)*(1-k.nap)
    const thick=.0334-.0084*smooth((k.lap+k.cover-.36)/.428)+.006*k.nap
    reach(limb,local(px,py+thick+.171*arc,pz-.016-.092*arc),grip,smooth((k.nap-.175)/.673))
  }
}

// 收膝时小腿叠在身后。转身由两侧收腿，鞋尖跟着膝盖绕开床面再向前伸。
function foldLeg(thigh,shin,shoe,s,k,breath){
  const crawl=k.knee||0,seat=k.seat??1,sleep=k.nap||0
  if(!seat&&!crawl)return
  const step=s*Math.sin(k.beat||0),swing=clamp((seat-.077*s*Math.sin(seat*Math.PI)))
  const fan=Math.sin(Math.PI*swing)
  const weight=Math.min(1,crawl+seat)
  const dangling=k.sideSeat?(1-k.feet):0
  const angle=mix(-.157-.438*step,-1.492+1.539*sleep,swing)-.233*fan
  const tuck=mix(1.799-.042*step,-1.522+1.561*sleep+1.483*dangling,swing)+.225*Math.sin(TAU*swing)
  const a=new T.Quaternion().setFromEuler(new T.Euler(angle+.022*breath,0,s*(.089+.438*fan),'ZXY'))
  const b=new T.Quaternion().setFromEuler(new T.Euler(tuck,0,s*(.057+1.432*fan),'ZXY'))
  const q=new T.Quaternion().setFromEuler(new T.Euler(mix(2.482,TAU-1.246+1.55*sleep+1.343*dangling,swing),s*.081,s*fan*.487,'ZXY'))
  thigh.quaternion.slerp(a,weight)
  shin.quaternion.slerp(a.invert().multiply(b),weight)
  shoe.quaternion.slerp(b.invert().multiply(q),weight)
}

// 模型本地单位以脚底为零。根负责场景位置与朝向，骨骼在本地负责姿态。
// 外部模型仅需控制骨架。保留桌面坐标系、足底约束和道具，不分配旧模型的网格、发束与脸部画布。
function controls(root) {
  const pelvis=joint(root,'腰',0,.578,0),chest=joint(pelvis,'上身',0,.104,0)
  const arms=[-1,1].map(s=>{
    const arm=joint(chest,'肩'),fore=joint(arm,'肘',0,-.238,0)
    const hand=joint(fore,'腕',0,-.211,0)
    return {s,arm,fore,hand,palm:joint(hand,'掌'),hold:[]}
  })
  const legs=[-1,1].map(s=>{
    const thigh=joint(pelvis,'髋',s*.124,.004,0),shin=joint(thigh,'膝',0,-.257,0)
    return {s,thigh,shin,shoe:joint(shin,'踝',0,-.22,0)}
  })
  return {pelvis,chest,arms,legs}
}
export function createPet(rigOnly=false) {
  const root=group(null,'大肥鱼')
  const {pelvis,chest,skirt,tail,arms,legs}=rigOnly?controls(root):outfit(root)
  const neck=joint(chest,'颈',0,.543,.023)
  const head=joint(neck,'头',0,.568,.012)
  const expression=rigOnly?((lid,mouth,smile,_,extras)=>{expression.state={lid,mouth,smile,...extras}}):makeFace(head)
  const hair=rigOnly?null:makeHair(head)
  const props=dishes(chest)
  if(!rigOnly)batch(head)
  let last='stand'
  function pose(action='stand',seconds=0,state={},personal=false) {
    // 离线循环的首尾同相、同速。离散动作贴着节拍，头发、呼吸和尾巴保留各自的摆速。
    // 小屋内沿用连续的全局时间，坐下、起身或换手不会让呼吸重新开始。
    const duration=state.cycle>0?state.cycle:0
    const t=duration?seconds%duration:seconds, clock=state.time??t
    const u=duration?t/duration*TAU:0
    const beat=(w,at=clock)=>{
      if(!duration)return w*at
      const exact=w*duration/TAU, n=Math.max(1,Math.round(exact))
      return n*u+clamp(exact-n,-.428,.428)*Math.sin(u)
    }
    const sway=w=>Math.sin(beat(w))
    const breath=sway(TAU/4.25),wave=sway(2.1)
    const sit=state.sit??(seated.has(action)?1:0)
    const nap=state.nap??(action==='sleep'?1:0)
    const step=state.step??t*12.56, walk=state.walk??(action==='walk'?1:0)
    const eat=action==='dine', drink=action==='drink'||action==='sofaDrink'
    const greeting=action==='wave'?1:(state.greeting??+!!state.greet)
    const park=eat?smooth(greeting/.444):0
    const {tea,meal}=state
    const lunch=eat?mouthful(t,(meal?.taste??1)*(1-park)):null
    const bite=lunch?.bite??0
    const sip=drink?smooth((.5-.5*Math.cos(t*TAU/5.1)-.13)/.64)*(tea?.taste??1)*(1-smooth(greeting*2)):0
    const read=action==='album'||action==='nook',cube=action==='cube',phone=action==='bedphone'||read,type=action==='desk'
    const mirror=action==='wardrobe',view=action==='balcony'?1-(state.returnLook||0):0,kitchen=action==='kitchen'
    const transfer=state.puzzle,grasp=transfer?.grasp??1,carry=transfer?.carry??1
    const drag=action==='drag'?1:0
    const hold=state.hold??1,air=state.air||0,brace=state.brace||0
    const crouch=state.crouch||0,rock=state.rock||0,push=state.push||0
    const hello=greeting>.32
    const climb=state.climb||0
    const phase=climb?Math.sin((state.ascending?step:-step)+.27):Math.cos(step)
    const body=balance(step,climb,state.ascending,state.footing?.z)
    const speaking=state.talk&&nap<.2&&sip<.32&&bite<.32
    const word=duration?(t/duration*13)%1:(t*4.5)%1
    const syllable=duration?Math.floor(t/duration*13):Math.floor(t*4.5)
    const voice=state.speech?.mouth??(word<.12||word>.86||syllable%6===5?0:
      word<.28||word>.69?1:syllable%4===2?3:2)
    const nod=speaking?.008*(state.speech?.nod??Math.sin(Math.PI*word)**2)+.024*sway(5.748):0
    const turnLift=climb?.04*walk*(1-walk)/PET_SCALE:0
    pelvis.position.set(body.x*walk,mix(.578,body.y,walk)-.038*drag-.094*crouch-turnLift,.033*sit+body.z*walk)
    pelvis.rotation.set(-nap*1.565,body.turn*walk,.02*wave*drag+.036*rock)
    const side=state.side
    const pace=state.pace,pivot=pace?.turn,hop=state.hop
    const pivotPose=pivot?turnFeet(pivot):null
    if(pivotPose)pelvis.position.set(pivot.shift,pivotPose.y,0)
    // 两双鞋底到踝关节的实测距离不同。重心和逆向求解共用同一高度。
    const sideHeel=(personal||!rigOnly) ? .102 : .0987
    if(side){
      // 狭窄处侧移时依两脚间距降低重心，支撑脚留在地板上。
      const h=Math.sqrt(Math.max(.01,.476**2-side.x**2-side.z**2))
      pelvis.position.set(0,h+sideHeel-.094*crouch,0)
      pelvis.rotation.y=0
    }
    chest.rotation.set(.05*walk+.024*breath+.038*sit+.712*nap+.016*type*hold+.083*phone*hold+.226*crouch-.082*air+.109*push-.143*brace,.028*wave+.154*mirror*wave*hold+.136*walk*phase,.015*breath+.032*walk*phase)
    chest.position.y=.104+.009*breath+(rigOnly?.074*(1-sit)*(1-nap):0)
    const lean=hold*(.105*eat*(meal?.grasp??1)-.061*sip+.175*phone+.128*cube*grasp*(.498+.502*(transfer?.clear??1))-.009*type-.147*view+.065*kitchen+.079*mirror*breath)
    const tasting=(sip+bite)*hold
    const interest=(.294*view*breath+.126*kitchen*wave+.088*read*Math.sin(t*1.852))*hold
    const attention=1-.86*tasting
    neck.rotation.set((rigOnly?-.058:-.048)+.018*breath+.04*walk-.245*nap+lean+nod+.092*cube*Math.sin(hold*Math.PI)+(state.pitch||0)*attention,
      (.049*sway(1.23)+(state.look||0))*attention+interest,.025*sway(1.81)+.064*greeting-.083*rock)
    const feeling=state.feeling
    if(lunch&&!speaking){
      neck.rotation.x+=hold*(.03*lunch.chew-.041*lunch.full)
      neck.rotation.z+=hold*.044*lunch.full
    }
    if(hop){
      const {look,trail,land,sweep}=hop
      chest.rotation.y+=.217*look
      chest.rotation.z+=.047*look-.097*sweep*trail
      neck.rotation.y+=.358*look
      neck.rotation.x+=.094*Math.abs(look)-.129*trail+.083*land
      neck.rotation.z-=.104*look-.103*sweep*trail
      chest.rotation.x+=.086*land*(1-crouch)-.041*trail
    }
    if(pace){
      // 肩和脖子吸收快走时的起伏，视线先落到下一段路，头顶不跟着每步来回晃动。
      chest.position.y+=.0096*walk*Math.cos(step*2)
      chest.rotation.y+=.251*pace.lead-.039*walk*phase
      chest.rotation.z-=.061*pace.lean
      neck.rotation.x+=.018*walk*Math.sin(2*step-.479)
      neck.rotation.y+=.576*pace.lead-.052*walk*phase
      neck.rotation.z+=.039*pace.lean-.024*pace.lead
    }
    const bed=state.sheets
    const mobile=phone&&!read,device=mobile?(bed?.device??1):0
    if(mobile){
      const turn=smooth(device/.166)*smooth((.91-device)/.514)
      chest.rotation.y+=.337*turn
      chest.rotation.z-=.257*turn
      neck.rotation.x+=.127*turn
      neck.rotation.y+=.371*turn
      neck.rotation.z+=.116*turn
    }
    if(bed){
      const lean=bed.lean||0,knee=bed.knee||0
      chest.rotation.x+=lean*.452+.083*(bed.mount||0)+.134*(bed.tug||0)-.208*nap
      chest.rotation.z-=.074*rock
      chest.rotation.y+=.053*rock
      neck.rotation.x-=.263*lean-.114*(bed.hand||0)
      neck.rotation.y+=.142*(bed.sweep||0)*(bed.dir||1)
      pelvis.position.y+=.051*knee*(bed.sweep||0)
      pelvis.rotation.z+=.031*rock
      neck.rotation.x+=.081*nap
      neck.rotation.y-=nap*(.138+.055*sway(.579))
      neck.rotation.z+=.066*nap-.046*rock
    }
    if(climb){
      const goingUp=state.ascending
      // 先看下一块踏面。胸口略前倾，头部抵消一部分肩线摆动。
      chest.rotation.x+=walk*((goingUp?.035:-.017)+.014*Math.sin(step*2-.342))
      chest.rotation.y-=.079*walk*phase
      neck.rotation.x+=walk*((goingUp?.018:.125)-.022*Math.sin(step*2-.443))
      neck.rotation.y-=.018*walk*phase
      // 楼梯中段短暂朝开阔的一侧瞥一眼，落脚前重新看向踏面。
      const f=state.flight||0
      const peek=smooth((f-.346)/.123)*smooth((.667-f)/.15)
      const side=goingUp?1:-1
      neck.rotation.x-=.066*peek
      neck.rotation.y+=side*(.068*climb+.213*peek)
      neck.rotation.z+=side*.057*peek
    }
    const pump=state.pump||0,pendulum=t*2.246+.248
    if(pump){
      // 脚先伸，身体略微后仰。回摆时收腿，头部较晚回正。
      chest.rotation.x-=pump*.139*Math.sin(pendulum+.379)
      neck.rotation.x+=pump*(.059*Math.sin(pendulum-.572)-.064)
      neck.rotation.z+=pump*.043*Math.cos(pendulum*.5)
    }
    const rest=1-smooth(nap/.38)
    if(personal&&state.hands&&!bed&&!kitchen&&!climb&&!drag){
      const c=state.hands
      const free=(1-greeting)*(1-air)*(1-crouch)*(1-walk)*(1-brace)*rest
      const chuckle=Math.sin(clock*12.632)*c.giggle
      chest.rotation.x+=free*(.047*c.shy-.074*c.proud+.019*chuckle-.044*c.bright)
      chest.rotation.z+=free*(.042*c.heart-.034*c.ponder+.061*c.cheek-.039*c.puff)
      chest.position.y+=free*(.013*chuckle+.027*c.proud+.021*c.bright*Math.sin(clock*7.19))
      neck.rotation.x-=free*.011*chuckle
    }
    // 先转头再求双手。杯子、筷子靠近嘴时收住头部附加动作，侧移和楼梯上也不改变落脚。
    if(feeling){
      const free=rest*(1-smooth(tasting/.54))*(1-.81*walk)*(1-.82*crouch)*(1-.58*air)
      neck.rotation.x+=(feeling.pitch||0)*free
      neck.rotation.y+=(feeling.yaw||0)*free
      neck.rotation.z+=(feeling.roll||0)*free
    }
    if(state.returnLook){
      // 回头时肩膀稍晚跟上，手肘随胸口一起转，托腮的手不用横穿下巴。
      const shoulders=clamp(neck.rotation.y,-.619,.619)*.712*state.returnLook
      chest.rotation.y+=shoulders
      neck.rotation.y-=shoulders
    }
    // 唇中心取自实际口型曲面。先换算到手臂和道具使用的胸骨空间。
    const lips=(personal?v(-.0005,-.4302,.3072):rigOnly?v(0,-.4492,.258):v(0,-.414,.664)).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(neck.quaternion).add(neck.position)
    if(!rigOnly){
      const backswing=.035*sway(1.75)+.054*walk*Math.sin(step-.53)
      hair.ahoge.rotation.z=backswing*1.46
      hair.back.rotation.x=backswing+.094*walk-.072*sit+.068*air-.037*crouch
      hair.back.scale.set(1,1-.102*nap,1-.112*sit-.321*nap)
      hair.back.rotation.z=.04*wave
      hair.sides.forEach((b,i)=>{
        b.rotation.x=-.029*breath+.089*walk*Math.cos(step+i*Math.PI)-.294*sit-.473*nap-.086*air+.086*crouch
        b.rotation.z=(i?1:-1)*(.016*wave+.062*sit+.067*drag+.052*nap)
      })
    }
    const closed=nap>.47||crouch>.862||(eat&&bite*hold>.83)||(drink&&sip*hold>.86)||action==='happy'
    const lid=closed?0:eyelids(duration?t:clock,duration)
    const mouth=nap>.42?0:speaking?voice:hello||action==='happy'?2:eat&&bite>.8?1:0
    if(feeling&&rigOnly){
      const taste=smooth((tasting-.64)/.23)
      const shield=Math.max(taste,smooth((crouch-.68)/.21),+(action==='happy'),hop?.89*smooth((hop.land-.45)/.49):0)
      const f=rest&&{...feeling}
      if(f){
        // 没有指定情绪时，嘴角有轻微弧度。讲话、吃东西或不高兴时交回口型。
        if(personal&&!speaking){
          const idle=1-clamp(Math.abs(f.grin||0)*3+(f.cat||0)+(f.round||0)+(f.smirk||0)+(f.puff||0))
          f.grin=(f.grin||0)+idle*(.177+.041*sway(1.41))
          f.width=(f.width||0)+idle*.093
        }
        if(personal)f.warm=mix(.087,1,f.warm||0)
        if(hop&&!speaking){
          f.look=mix(f.look||0,Math.sign(hop.look),Math.abs(hop.look)*.84)
          f.open=mix(f.open||0,.47,air)
          f.lift=mix(f.lift||0,.63,air)
          f.grin=mix(f.grin||0,.77,.68*air+.19*hop.land)
          f.warm=Math.max(f.warm||0,.32*air+.29*hop.land)
        }
        if(rest<1)for(const k in f)f[k]*=rest
        if(shield){
          for(const k of ['wink','open','round','small','slant','lift','look','arch','wet','heart','star','cat','puff','smirk','quiver'])f[k]=(f[k]||0)*(1-shield)
          f.joy=mix(f.joy||0,1,shield)
          f.grin=mix(f.grin||0,.48,shield)
          f.warm=Math.max(f.warm||0,taste*.35)
        }
        if(lunch&&!speaking){
          f.puff=Math.max(f.puff||0,(.32*lunch.full+.465*lunch.chew)*hold)
          f.warm=Math.max(f.warm||0,lunch.full*.369)
          f.width=(f.width||0)-.207*lunch.chew
        }
      }
      const blink=eyelids(duration?t:clock,duration,true)
      const sleepLid=bed?.sleeping?smooth((nap-(bed.dir>0?.112:.035))/(bed.dir>0?.768:.939)):smooth((nap-.43)/.473)
      const visible=mix(blink,1,smooth((feeling.wink||0)*2))*(1-shield)*(1-sleepLid)
      expression(visible,mouth,false,0,{feeling:f||undefined,speaking,pulse:state.speech?.nod,covered:tasting>.42})
    }else expression(lid,mouth,nap<.4 && (closed||hello||speaking),state.eyes||0)
    for(const leg of legs) {
      const {thigh,shin,shoe,s}=leg
      if(pivotPose){
        const p=pivotPose.feet[s<0?0:1]
        thigh.rotation.set(p.thigh,0,p.sway,'ZXY')
        shin.rotation.set(p.knee,0,0)
        shoe.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        shoe.rotateY(p.yaw+s*.089)
        shoe.rotateX(-.026+p.lift*1.421)
        shoe.rotateZ(.041*s)
        continue
      }
      if(side){
        const k=s*side.lead
        const y=pelvis.position.y-sideHeel-Math.max(0,side.swing*k)
        const h=Math.hypot(y,side.x),z=k*side.z
        const knee=Math.acos(Math.max(-1,Math.min(1,(h*h+z*z-.257**2-.22**2)/(2*.257*.22))))
        const bend=-Math.atan2(z,h)-Math.atan2(.22*Math.sin(knee),.257+.22*Math.cos(knee))
        thigh.rotation.set(bend,0,Math.atan2(k*side.x,y),'ZXY')
        shin.rotation.set(knee,0,0)
        shoe.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        shoe.rotateY(s*.089)
        continue
      }
      thigh.rotation.order=climb?'ZXY':'XYZ'
      const f=foot(step,s,body,climb,state.ascending,pace?.span)
      const quiet=-1.49*sit-.32*drag+.055*wave*sit*s-.579*crouch-.394*air*(1-sit)-.137*brace+.057*push*s
      thigh.rotation.set(mix(quiet,f.thigh,walk),-s*.06*sit,mix(s*(.041+.082*drag),f.sway,walk))
      shin.rotation.set(mix(.019+(1.49+.084*wave*s+.105)*sit*(1-brace)+.34*drag+1.19*crouch+.845*air*(1-sit)+.224*brace,f.knee,walk),0,0)
      shoe.rotation.x=mix(-.045+.08*sit+.25*drag-.614*crouch+.278*air+.201*brace,f.ankle,walk)
      shoe.rotation.y=s*.089
      shoe.rotation.z=-f.sway*walk
      if(state.hands?.swingFeet)dangle(leg,clock,state.hands.swingFeet*sit*(1-Math.max(brace,air,crouch)))
      if(hop){
        const {sweep,tuck,trail,land}=hop,lead=s*sweep
        // 先收迎着座位的一条腿，另一条短暂留在身后。落座后鞋尖轻晃。
        thigh.rotation.x-=(.283+.224*lead)*tuck
        thigh.rotation.z+=s*.084*tuck
        shin.rotation.x+=(.361+.085*lead)*tuck-.127*land*sit
        shoe.rotation.x+=.161*tuck-.286*trail-.103*land*sit
      }
      if(bed)foldLeg(thigh,shin,shoe,s,bed,breath)
      if(pump){
        const kick=pump*(.335+.451*Math.sin(pendulum+.68+s*.103))
        thigh.rotation.x-=.079*kick
        shin.rotation.x-=.842*kick
        shoe.rotation.x+=.214*kick+.057*pump*Math.sin(pendulum-.413)
      }
    }
    const appear=smooth((hold-.137)/.719)
    for(const p of [props.dinner,props.cup,props.cube,props.spoon,props.album])p.scale.setScalar(Math.max(.001,appear))
    props.dinner.position.set(0,-.17*(1-hold),.292*(1-hold))
    props.dinner.visible=eat&&appear>0;props.cup.visible=drink&&appear>0
    props.cube.visible=cube&&appear>0;props.phone.visible=device>0
    props.album.visible=read&&appear>0
    const page=read?props.turn(t,breath,wave,hold):null
    props.cube.position.set(.03*breath,.381+.041*wave,.557+.023*breath)
    props.cube.position.z+=.23*(1-hold)
    const turn=cube?(duration?t*4/duration:t*.66):0
    const change=smooth((turn%1-.342)*3.48)
    props.layer.rotation.y=Math.PI*.5*(Math.floor(turn)+change)
    props.cube.rotation.set(.171+.176*wave,-.229+.196*Math.sin(beat(4.147,t)),.137*breath)
    if(transfer&&cube){
      // 先在躯干空间确定物件，再求双臂，确保手掌、物件和桌面使用同一份位置。
      const q=pelvis.quaternion.clone().invert()
      const here=v(transfer.x,transfer.y,transfer.z).sub(pelvis.position).applyQuaternion(q)
      const upper=chest.quaternion.clone().invert()
      here.sub(chest.position).applyQuaternion(upper)
      q.premultiply(upper).multiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),transfer.yaw))
      // 双手先竖直抬离桌面，再往怀里收。脚离地后才开始转动玩具。
      const clear=transfer.clear,turn=carry*clear
      const drift=carry*mix(.133,1,clear)
      props.cube.position.lerp(here,1-drift)
      props.cube.quaternion.slerp(q,1-turn)
      props.cube.scale.setScalar(mix(transfer.size/.336,1,turn))
      const lower=transfer.y+.104*smooth(carry*1.68)+.027*Math.sin(carry*Math.PI)
      const point=props.cube.position.clone().applyQuaternion(chest.quaternion).add(chest.position)
      point.applyQuaternion(pelvis.quaternion).add(pelvis.position)
      const delta=lower-point.y
      if(delta>0)props.cube.position.add(v(0,delta,0).applyQuaternion(pelvis.quaternion.clone().invert()).applyQuaternion(upper))
    }
    const cell=mobile?handsetPose(props,device,clock,pelvis,chest,breath,wave):null
    props.bowl.position.set(.071,.397+.017*breath,.58)
    props.bowl.quaternion.identity()
    const grip=v(-.261-.013*bite,.467+.129*bite,.567+.151*bite)
    const target=v(.011,.421,.571).lerp(lips.clone().add(rigOnly?v(.003,-.002,.006):v(.009,-.004,.012)),bite)
    target.y+=.029*Math.sin(bite*Math.PI)
    props.sticks.position.copy(grip)
    const dir=target.sub(grip)
    props.sticks.scale.x=dir.length()/.287
    props.sticks.quaternion.setFromUnitVectors(v(1,0,0),dir.normalize())
    props.sticks.visible=true
    props.spoon.visible=kitchen&&appear>0
    props.rice.visible=!!lunch&&lunch.scoop>.01
    if(lunch){
      props.rice.scale.setScalar(Math.max(.001,lunch.scoop))
      props.rice.scale.x/=props.sticks.scale.x
    }
    if(park){
      // 端着饭碗打招呼时，先把筷子搁回碗沿，腾出右手。
      props.sticks.position.lerp(props.bowl.position.clone().add(v(-.065,.047,.115)),park)
      props.sticks.position.y+=Math.sin(park*Math.PI)*.065
      props.sticks.quaternion.slerp(new T.Quaternion().setFromAxisAngle(v(1,0,0),Math.PI/2),park)
      props.sticks.scale.x=mix(props.sticks.scale.x,1,park)
      props.rice.visible=false
    }
    if(meal){
      const {carry}=meal
      const arc=Math.sin(carry*Math.PI)
      onTable(props.bowl,v(...meal.bowl),new T.Quaternion(),pelvis,chest,carry,carry,.091*arc)
      onTable(props.sticks,v(...meal.sticks),new T.Quaternion().setFromEuler(new T.Euler(...meal.rotation)),
        pelvis,chest,carry,smooth((carry-.171)/.774),.179*arc)
      props.sticks.scale.x=mix(1,props.sticks.scale.x,carry)
    }
    const raise=sip*hold
    props.cup.rotation.set(-.448*raise,0,0)
    const reachLip=lips.clone().sub(v(0,.13,-.148).applyQuaternion(props.cup.quaternion))
    reachLip.z+=rigOnly?.004:.006
    props.cup.position.set(.042*greeting,.377-.19*(1-hold),.594)
    props.cup.position.lerp(reachLip,raise)
    props.cup.position.z+=.059*Math.sin(raise*Math.PI)
    if(tea){
      const {carry,clear}=tea
      const amount=carry*mix(.133,1,clear)
      const q=new T.Quaternion().setFromAxisAngle(v(0,1,0),tea.yaw)
      const lift=(1-clear)*(.114*smooth(carry*1.68)+.034*Math.sin(carry*Math.PI))
      onTable(props.cup,v(tea.x,tea.y,tea.z),q,pelvis,chest,amount,carry*clear,lift)
    }
    if(props.cup.visible)props.brew(state.time??t,raise)
    const rim=kitchen?holdLadle(props.spoon,clock,pelvis,chest,hold):null
    for(const limb of arms){
      const {s,arm,fore,hand,palm,hold:fingers}=limb
      arm.position.set(s*.25,.409,0)
      arm.scale.setScalar(1)
      const pick=cube?grasp:tea?tea.grasp:meal?meal.grasp:(eat||drink||phone||type)?sit*hold:0
      const waveHand=s===(kitchen?1:-1)?(eat?smooth((greeting-.444)/.556):greeting):(mirror?hold:0)
      const show=smooth((waveHand-.17)*1.93)
      palm.visible=show>0
      palm.scale.setScalar(Math.max(.001,show))
      for(const part of fingers){part.visible=show<1;part.scale.setScalar(Math.max(.001,1-show))}
      arm.rotation.order='ZXY'
      arm.rotation.z=s*(.455+.031*wave+.064*walk+.561*drag-.331*sit+.719*air+.169*crouch)
      arm.rotation.x=.563*walk*phase*s-.098-.62*sit-.46*pick-.216*air+.395*crouch
      if(climb){
        arm.rotation.z+=s*walk*(state.ascending?.089:.157)
        arm.rotation.x-=walk*(.21*phase*s+.116)
      }
      arm.rotation.y=0
      if(pivot){
        arm.rotation.x+=.139*pivot.lead*s
        arm.rotation.z+=s*.118*Math.abs(pivot.lead)
      }
      if(hop){
        arm.rotation.z+=s*(.351*air-.13*hop.land)+.253*hop.sweep*air
        arm.rotation.x+=.248*hop.sweep*s*air-.313*hop.trail
        arm.rotation.y+=.114*hop.look
      }
      const relaxed=rigOnly?(1-walk)*(1-sit)*(1-nap)*(1-waveHand)*(1-air)*(1-drag):0
      if(personal){
        arm.position.x-=s*.034*relaxed
        arm.position.z+=.042*relaxed
      }
      arm.rotation.z+=s*(personal?.007:.018)*relaxed
      arm.position.y+=(personal?.078:.042)*relaxed
      arm.rotation.x+=(personal?.098:.312)*relaxed
      arm.scale.setScalar(1-(personal?.143:.167)*relaxed)
      fore.rotation.set(-.24-.06*walk-.44*sit-.43*pick+(personal?.224:-.443)*relaxed,0,0)
      hand.rotation.set(0,0,0)
      // 静坐时前臂向内收，手落在膝上。拿起物品前再从这个位置伸手。
      const rest=sit*(1-brace)*(1-nap)
      const lap=personal?v(.188*s,.131+.006*breath,.408):v(.216*s,.026+.006*breath,.338)
      if(rest&&(!pick||cell))reach(limb,lap,rest)
      if(cell){
        const {p,amount}=cell(s)
        reach(limb,p,amount,.895*(1-hold))
      }else if(pick) {
        const point=type ? atKeyboard(t,s,duration,state,pelvis,chest)
          : cube ? props.cube.position.clone().add(puzzleGrip(s,change,turn%1,carry*(transfer?.clear??1),props.cube.rotation)
            .applyQuaternion(props.cube.quaternion))
          : read ? page(s)
          : drink
          ? props.cup.position.clone().add(v(s*(.187+.01*raise-.0095*Math.sin(Math.PI*raise)),-.018,.003).applyQuaternion(props.cup.quaternion))
          : s<0 ? props.sticks.position.clone().add(v(.004,-.012,-.017))
          : props.bowl.position.clone().add(v(.218,-.052,-.016).applyQuaternion(props.bowl.quaternion))
        if(meal){
          const move=lap.lerp(point,pick)
          move.y+=.227*Math.sin(pick*Math.PI)
          reach(limb,move,1)
        }else if(transfer||tea){
          // 端起与放下都经过同一条弧线。先抬腕再把肘部收回，手背不扫过桌面。
          const pass=smooth((pick-.338)/.662)
          const arc=v(.336*s,.625,.205).lerp(point,pass)
          arc.y+=.082*Math.sin(Math.PI*pass)
          reach(limb,arc,smooth(pick/.435),.231*(1-pass))
        }else if(type){
          const move=lap.lerp(point,hold)
          move.y+=.316*Math.sin(hold*Math.PI)
          reach(limb,move,rest)
        }else if(rest&&!cube&&!tea)reach(limb,lap.lerp(point,hold),rest)
        else reach(limb,point,pick)
      }

      if(kitchen)reach(limb,s<0?props.spoon.position:rim,hold)
      if(brace)reach(limb,v(.397*s,-.282-.059*push,-.026+.137*rock*s),brace)
      if(nap){
        const rest=v(.136*s,.249+.012*breath+.017*s,.444+.009*breath)
        if(bed){
          const [x,z]=known.sleep.spot
          const dx=.107*s
          const [,py,pz]=quiltGrip(bed.cover==null?{cover:1}:bed,x+dx,breath,.008+.003*s)
          const palm=v(dx,py+.0371-.001*s-known.sleep.base,pz-z-.022)
            .multiplyScalar(1/PET_SCALE).sub(pelvis.position).applyQuaternion(pelvis.quaternion.clone().invert())
            .sub(chest.position).applyQuaternion(chest.quaternion.clone().invert())
          rest.lerp(palm,smooth((nap-.347)/.639))
        }
        reach(limb,rest,nap,bed?smooth((nap-.175)/.673):0)
      }
      if(bed?.dir)sleepReach(limb,bed,pelvis,chest,breath)
      if(personal&&state.hands&&!bed&&!kitchen&&!pick&&!climb&&!drag){
        const free=(1-waveHand)*(1-air)*(1-crouch)*(1-walk)
        mime(limb,state.hands,clock,lips,neck,free,reach,state.returnLook)
      }
      if(waveHand) {
        const swing=Math.sin(beat(s<0?8.2:4.6,state.waveTime??t))
        const goal=s<0||kitchen?v(s*(.558+.072*swing),.539+.032*Math.cos(beat(8.2,state.waveTime??t)),.728):v(.429+.043*swing,.541+.044*wave,.653)
        if(rigOnly&&s<0){goal.y+=.218;goal.z-=.095}
        reach(limb,goal,waveHand)
        const wrist=arm.quaternion.clone().multiply(fore.quaternion).invert()
        wrist.multiply(new T.Quaternion().setFromEuler(new T.Euler(.186,-s*.12,-s*(.154+.43*swing))))
        palm.quaternion.copy(wrist)
        palm.position.set(0,-.037,.008)
      }
    }
    if(!rigOnly){
      skirt.rotation.z=.045*phase*walk+.016*wave+.068*rock
      for(const m of skirt.children)if(m.morphTargetInfluences)m.morphTargetInfluences[0]=sit
      tail.t.rotation.set(-.196+.088*sway(1.7)+sit*.63-.377*air-.125*push,.156*sway(1.9)-.34-.588*sit,.077*wave)
      tail.end.rotation.set(.041+.25*sway(1.97),.06,.2*wave)
    }
    last=action
  }
  pose()
  return {root,pelvis,neck,head,chest,skirt,tail,arms,legs,hair,props,pose,get action(){return last},get faceState(){return expression.state}}
}
