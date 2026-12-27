import { T, TAU, v, group, joint, clamp, smooth, mix, batch, block, ball, bar } from './loft-forms.mjs'
import { makeFace,eyelids } from './loft-face.mjs'
import { makeHair } from './loft-hair.mjs'
import { outfit } from './loft-outfit.mjs'
import { puzzle } from './loft-lounge.mjs'
import { tableware } from './loft-tableware.mjs'

import { desk,known,keyboard,keystroke } from './loft-layout.mjs'
import { PET_SCALE,balance,foot } from './loft-stride.mjs'
export { PET_SCALE } from './loft-stride.mjs'
export const seatOffset=.578
export const seated=new Set(['sofa','drink','dine','desk','cube','bedphone','sofaDrink','sofaCube'])

function dishes(g) {
  const {dinner,bowl,sticks,rice,cup}=tableware(g)
  const cube=puzzle(g,.336),layer=cube.getObjectByName('魔方顶层')
  const phone=group(g,'手机')
  block(phone,0x1c2947,0,0,0,.203,.367,.033,.016,3)
  block(phone,0x749ed0,0,0,.015,.198,.36,.015,.007)
  block(phone,0x192539,.06,.146,.024,.059,.044,.009,.004)
  for(const i of [-1,1])ball(phone,0x4a6589,.06+i*.014,.146,.029,.009)
  block(phone,0x98d1ed,0,0,-.019,.183,.329,.012,.004)
  for(let i=0;i<5;i++)block(phone,i%2?0xe9f1fb:0xb3ead1,(i%2?-.023:.023),.121-i*.057,-.026,.109,.039,.004,.002)
  const spoon=group(g,'木匙')
  bar(spoon,0x99613c,[-.069,.094,-.054],[.166,-.179,.112],.018,.012,10)
  ball(spoon,0xb98058,.166,-.179,.112,.048,.058,.024,12).rotation.z=.565
  for(const b of [cube,phone,spoon])batch(b)
  return {dinner,bowl,sticks,rice,cup,cube,layer,phone,spoon}
}

// 双段逆运动学在上身局部空间求解。腕、碗、杯、筷子共享同一接触点。
const down=v(0,-1,0)
function reach({arm,fore,s},goal,amount) {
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
  const pole=v(s*.95,-1,-.24)
  pole.addScaledVector(d,-pole.dot(d)).normalize()
  const elbow=shoulder.clone().addScaledVector(d,u).addScaledVector(pole,w)
  const upper=new T.Quaternion().setFromUnitVectors(down,elbow.clone().sub(shoulder).normalize())
  const lower=new T.Quaternion().setFromUnitVectors(down,goal.clone().sub(elbow).normalize())
  arm.quaternion.slerp(upper,amount)
  fore.quaternion.slerp(upper.clone().invert().multiply(lower),amount)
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
    const bite=eat?smooth((.5-.5*Math.cos(t*TAU/3.75)-.17)/.68)*(meal?.taste??1)*(1-park):0
    const sip=drink?smooth((.5-.5*Math.cos(t*TAU/5.1)-.13)/.64)*(tea?.taste??1)*(1-smooth(greeting*2)):0
    const cube=action==='cube',phone=action==='bedphone',type=action==='desk'
    const mirror=action==='wardrobe',view=action==='balcony',kitchen=action==='kitchen'
    const transfer=state.puzzle,grasp=transfer?.grasp??1,carry=transfer?.carry??1
    const drag=action==='drag'?1:0
    const hold=state.hold??1,air=state.air||0,brace=state.brace||0
    const crouch=state.crouch||0,rock=state.rock||0,push=state.push||0
    const hello=greeting>.32
    const phase=Math.cos(step),climb=state.climb||0
    const body=balance(step,climb)
    const speaking=state.talk&&nap<.2&&sip<.32&&bite<.32
    const word=duration?(t/duration*13)%1:(t*4.5)%1
    const syllable=duration?Math.floor(t/duration*13):Math.floor(t*4.5)
    const voice=state.speech?.mouth??(word<.12||word>.86||syllable%6===5?0:
      word<.28||word>.69?1:syllable%4===2?3:2)
    const nod=speaking?.008*(state.speech?.nod??Math.sin(Math.PI*word)**2)+.024*sway(5.748):0
    pelvis.position.set(body.x*walk,mix(.578,body.y,walk)-.038*drag-.094*crouch,.033*sit)
    pelvis.rotation.set(-nap*1.565,body.turn*walk,.02*wave*drag+.036*rock)
    const side=state.side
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
    const interest=(.294*view*breath+.126*kitchen*wave)*hold
    const attention=1-.86*tasting
    neck.rotation.set((rigOnly?-.058:-.048)+.018*breath+.04*walk-.245*nap+lean+nod+.092*cube*Math.sin(hold*Math.PI)+(state.pitch||0)*attention,
      (.049*sway(1.23)+(state.look||0))*attention+interest,.025*sway(1.81)+.064*greeting-.083*rock)
    const feeling=state.feeling
    const rest=1-smooth(nap/.38)
    // 先转头再求双手。杯子、筷子靠近嘴时收住头部附加动作，侧移和楼梯上也不改变落脚。
    if(feeling){
      const free=rest*(1-smooth(tasting/.54))*(1-.81*walk)*(1-.82*crouch)*(1-.58*air)
      neck.rotation.x+=(feeling.pitch||0)*free
      neck.rotation.y+=(feeling.yaw||0)*free
      neck.rotation.z+=(feeling.roll||0)*free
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
      const shield=Math.max(taste,smooth((crouch-.68)/.21),+(action==='happy'))
      const f=rest&&{...feeling}
      if(f){
        if(rest<1)for(const k in f)f[k]*=rest
        if(shield){
          for(const k of ['wink','open','round','small','slant','lift','look','arch','wet','heart','star','cat','puff','smirk','quiver'])f[k]=(f[k]||0)*(1-shield)
          f.joy=mix(f.joy||0,1,shield)
          f.grin=mix(f.grin||0,.48,shield)
          f.warm=Math.max(f.warm||0,taste*.35)
        }
      }
      const blink=eyelids(duration?t:clock,duration,true)
      const visible=mix(blink,1,smooth((feeling.wink||0)*2))*(1-shield)*(1-smooth((nap-.18)/.33))
      expression(visible,mouth,false,0,{feeling:f||undefined,speaking,pulse:state.speech?.nod,covered:tasting>.42})
    }else expression(lid,mouth,nap<.4 && (closed||hello||speaking),state.eyes||0)
    for(const {thigh,shin,shoe,s} of legs) {
      if(side){
        const k=s*side.lead
        const y=pelvis.position.y-sideHeel-Math.max(0,side.swing*k)
        const h=Math.hypot(y,side.x),z=k*side.z
        const knee=Math.acos(Math.max(-1,Math.min(1,(h*h+z*z-.257**2-.22**2)/(2*.257*.22))))
        const bend=-Math.atan2(z,h)-Math.atan2(.22*Math.sin(knee),.257+.22*Math.cos(knee))
        thigh.rotation.set(bend,0,Math.atan2(k*side.x,y),'ZXY')
        shin.rotation.x=knee
        shoe.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
        shoe.rotateY(s*.089)
        continue
      }
      thigh.rotation.order='XYZ'
      const f=foot(step,s,body,climb,state.ascending)
      const quiet=-1.49*sit-.32*drag+.055*wave*sit*s-.579*crouch-.394*air*(1-sit)-.137*brace+.057*push*s
      thigh.rotation.set(mix(quiet,f.thigh,walk),-s*.06*sit,mix(s*(.041+.082*drag),f.sway,walk))
      shin.rotation.x=mix(.019+(1.49+.084*wave*s+.105)*sit*(1-brace)+.34*drag+1.19*crouch+.845*air*(1-sit)+.224*brace,f.knee,walk)
      shoe.rotation.x=mix(-.045+.08*sit+.25*drag-.614*crouch+.278*air+.201*brace,f.ankle,walk)
      shoe.rotation.y=s*.089
      shoe.rotation.z=-f.sway*walk
    }
    const appear=smooth((hold-.137)/.719)
    for(const p of [props.dinner,props.cup,props.cube,props.phone,props.spoon])p.scale.setScalar(Math.max(.001,appear))
    props.dinner.position.set(0,-.17*(1-hold),.292*(1-hold))
    props.dinner.visible=eat&&appear>0;props.cup.visible=drink&&appear>0
    props.cube.visible=cube&&appear>0;props.phone.visible=phone&&appear>0
    props.cube.position.set(.03*breath,.381+.041*wave,.557+.023*breath)
    props.cube.position.z+=.23*(1-hold)
    const turn=cube?(duration?t*4/duration:t*.66):0
    const change=smooth((turn%1-.342)*3.48)
    const gripTurn=change+1-smooth((turn%1)/.31)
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
    props.phone.position.set(.018*wave,.399+.023*breath,.568+.021*wave)
    props.phone.position.y-=.153*(1-hold)
    props.phone.rotation.set(-.329,.073*wave,.075*breath)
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
    props.rice.visible=eat&&bite<.94&&Math.sin(t*TAU/3.75)>0&&(!meal||meal.taste>.33)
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
    const stir=beat(4,t)
    props.spoon.position.set(-.248+.089*Math.cos(stir),.546+.021*wave,.697+.068*Math.sin(stir))
    props.spoon.rotation.z=.198*Math.sin(stir)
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
      arm.rotation.y=0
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
      if(rest&&!pick)reach(limb,lap,rest)
      if(pick) {
        const point=type ? atKeyboard(t,s,duration,state,pelvis,chest)
          : cube ? props.cube.position.clone().add(v(s*(.19+.015*Math.sin(change*Math.PI)*carry),
            (s*.062-.023*wave)*carry,(gripTurn-.5)*s*.057*carry).applyQuaternion(props.cube.quaternion))
          : phone ? props.phone.position.clone().add(v(s*.122,-.042+s*.041*Math.sin(beat(6,t)),-.021))
          : drink
          ? props.cup.position.clone().add(v(s*.173,-.018,.003).applyQuaternion(props.cup.quaternion))
          : s<0 ? props.sticks.position.clone().add(v(.004,-.012,-.017))
          : props.bowl.position.clone().add(v(.159,-.048,-.016).applyQuaternion(props.bowl.quaternion))
        if(meal){
          const move=lap.lerp(point,pick)
          move.y+=.227*Math.sin(pick*Math.PI)
          reach(limb,move,1)
        }else if(type){
          const move=lap.lerp(point,hold)
          move.y+=.316*Math.sin(hold*Math.PI)
          reach(limb,move,rest)
        }else if(rest&&!cube&&!tea)reach(limb,lap.lerp(point,hold),rest)
        else reach(limb,point,pick)
      }

      if(kitchen)reach(limb,s<0?props.spoon.position:v(.261,.484,.713),hold)
      if(brace)reach(limb,v(.397*s,-.282-.059*push,-.026+.137*rock*s),brace)
      if(nap)reach(limb,v(.136*s,.249+.012*breath+.017*s,.444+.009*breath),nap)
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
