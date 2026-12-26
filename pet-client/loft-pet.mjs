import { T, TAU, v, mesh, mat, canvasTexture, group, joint, clamp, smooth, mix, batch, block, ball, cyl, spin, oval, tube, bar } from './loft-forms.mjs'
import { makeFace } from './loft-face.mjs'
import { makeHair } from './loft-hair.mjs'
import { outfit } from './loft-outfit.mjs'
import { puzzle } from './loft-lounge.mjs'

import { balance,foot } from './loft-stride.mjs'
export { PET_SCALE } from './loft-stride.mjs'
export const seatOffset=.578
export const seated=new Set(['sofa','drink','dine','desk','cube','bedphone','sofaDrink','sofaCube'])

function porcelain(){
  // 青花折枝纹绕着杯壁绘一整圈，按实际曲率收窄到杯把。
  return canvasTexture(1024,256,(ctx,w,h)=>{
    ctx.fillStyle='#fff8ee';ctx.fillRect(0,0,w,h)
    const leaf=(x,y,r,b,a,c)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(a)
      ctx.beginPath();ctx.moveTo(-r,0);ctx.bezierCurveTo(-.62*r,-b,.16*r,-b,r,0)
      ctx.bezierCurveTo(.17*r,b,-.71*r,b,-r,0);ctx.fillStyle=c;ctx.fill();ctx.restore()
    }
    const azure='#4065a3',sky='#82b2d1',indigo='#234875'
    const spray=(x,y,scale,rotation)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(scale,scale)
      for(let i=0;i<7;i++){
        ctx.rotate(TAU/7)
        leaf(26,0,20,12,0,i%2?azure:sky)
        leaf(18,0,12,7,.06,indigo)
        leaf(34,-9,8,4,-.5,'#b2d2df')
      }
      leaf(0,0,8,10,0,'#c89344')
      ctx.restore()
    }
    ctx.fillStyle=sky
    for(const y of [5,244])ctx.fillRect(0,y,w,3)
    for(let i=0;i<3;i++){
      const x=i*w/3
      ctx.save();ctx.translate(x+19,134)
      ctx.strokeStyle=azure;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(0,1)
      ctx.bezierCurveTo(33,-97,89,89,167,0);ctx.bezierCurveTo(194,-82,249,40,287,-33);ctx.stroke()
      spray(147,0,1.06,.19);spray(56,-17,.573,.17);spray(239,-16,.67,.64)
      for(const [u,y,a] of [[18,-42,.86],[33,14,.28],[89,44,1.02],[109,61,.63],[85,-27,-1.02],[105,-42,-.39],[192,-48,-1.16],[220,-58,-.17],[180,43,1.08],[203,28,.57],[267,14,.73],[279,-45,-.78]]){
        leaf(u,y,19,11,a,azure);leaf(u+3,y-3,15,5,a,sky)
      }
      ctx.restore()
    }
  })
}

function dishes(g) {
  const dinner=group(g,'米饭')
  const bowl=group(dinner,'碗')
  spin(bowl,0xfff5e3,0,0,0,[[0,-.14],[.074,-.14],[.079,-.129],[.084,-.119],[.122,-.098],[.147,-.071],[.163,-.029],[.171,0],[.17,.008],[.159,.008],[.15,-.04],[0,-.04]],32)
  oval(bowl,0x5383b8,0,-.018,0,.166,.005).rotation.x=Math.PI/2
  ball(bowl,0xfffcf4,0,.005,0,.16,.055,.159,20)
  for(let i=0;i<46;i++){
    const a=i*2.399, r=.15*Math.sqrt(i/46)
    ball(bowl,0xfff9ec,Math.sin(a)*r,.055-.042*(r/.15)**2,Math.cos(a)*r,.019,.011,.01,7).rotation.y=a
  }
  const sticks=group(dinner,'筷子')
  for (const k of [-1,1])bar(sticks,0x8c4b32,[-.166,k*.023,.011],[.29,k*.006,0],.011,.006,8)
  const rice=ball(sticks,0xfff8e3,.287,0,0,.047,.037,.038)
  rice.userData.separate=true
  const cup=group(g,'蓝瓷杯')
  spin(cup,0xfffbf1,0,0,0,[[0,-.146],[.09,-.146],[.096,-.14],[.098,-.129],[.126,-.117],[.143,.101],[.153,.124],[.15,.132],[.14,.132],[.137,.124],[.118,-.091],[0,-.091]],48)
  mesh(cup,new T.CylinderGeometry(.154,.133,.232,54,1,true),mat(0xffffff,{map:porcelain()}),0,-.001,0)
  cyl(cup,0xa9623c,0,.043,0,.128,.008)
  oval(cup,0xfff5e7,.153,.003,0,.076,.02)
  oval(cup,0x638bb5,0,-.128,0,.104,.003).rotation.x=Math.PI/2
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
  for(const b of [bowl,sticks,cup,cube,phone,spoon])batch(b)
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

// 模型本地单位以脚底为零。根负责场景位置与朝向，骨骼在本地负责姿态。
export function createPet() {
  const root=group(null,'大肥鱼')
  const {pelvis,chest,skirt,tail,arms,legs}=outfit(root)
  const neck=joint(chest,'颈',0,.543,.023)
  const head=joint(neck,'头',0,.568,.012)
  const expression=makeFace(head)
  const hair=makeHair(head)
  const props=dishes(chest)
  batch(head)
  let last='stand'
  function pose(action='stand',seconds=0,state={}) {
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
    const bite=eat?smooth((.5-.5*Math.cos(t*TAU/3.75)-.17)/.68):0
    const sip=drink?smooth((.5-.5*Math.cos(t*TAU/5.1)-.13)/.64):0
    const cube=action==='cube',phone=action==='bedphone',type=action==='desk'
    const mirror=action==='wardrobe',view=action==='balcony',kitchen=action==='kitchen'
    const transfer=state.puzzle,grasp=transfer?.grasp??1,carry=transfer?.carry??1
    const drag=action==='drag'?1:0
    const hold=state.hold??1,air=state.air||0,brace=state.brace||0
    const crouch=state.crouch||0,rock=state.rock||0,push=state.push||0
    const greeting=action==='wave'?1:(state.greeting??+!!state.greet)
    const hello=greeting>.32
    const phase=Math.cos(step),climb=state.climb||0
    const body=balance(step,climb)
    const speaking=state.talk && nap<.2
    pelvis.position.set(body.x*walk,mix(.578,body.y,walk)-.038*drag-.094*crouch,.033*sit)
    pelvis.rotation.set(-nap*1.565,body.turn*walk,.02*wave*drag+.036*rock)
    chest.rotation.set(.05*walk+.024*breath+.038*sit+.712*nap+.016*type*hold+.083*phone*hold+.226*crouch-.082*air+.109*push-.143*brace,.028*wave+.154*mirror*wave*hold+.136*walk*phase,.015*breath+.032*walk*phase)
    chest.position.y=.104+.009*breath
    const lean=hold*(.105*eat-.061*sip+.175*phone+.128*cube*grasp*(.498+.502*(transfer?.clear??1))-.009*type-.147*view+.065*kitchen+.079*mirror*breath)
    const tasting=(sip+bite)*hold
    const interest=(.294*view*breath+.126*kitchen*wave)*hold
    const attention=1-.86*tasting
    neck.rotation.set(-.048+.018*breath+.04*walk-.245*nap+lean+.092*cube*Math.sin(hold*Math.PI)+(state.pitch||0)*attention,
      (.049*sway(1.23)+(state.look||0))*attention+interest,.025*sway(1.81)+.064*greeting-.083*rock)
    // 唇中心位于脸颊网格的正投影 UV 上。先换算到手臂和道具使用的胸骨空间。
    const lips=v(0,-.414,.664).applyQuaternion(head.quaternion).add(head.position).applyQuaternion(neck.quaternion).add(neck.position)
    const backswing=.035*sway(1.75)+.054*walk*Math.sin(step-.53)
    hair.ahoge.rotation.z=backswing*1.46
    hair.back.rotation.x=backswing+.094*walk-.072*sit+.068*air-.037*crouch
    hair.back.scale.set(1,1-.102*nap,1-.112*sit-.321*nap)
    hair.back.rotation.z=.04*wave
    hair.sides.forEach((b,i)=>{
      b.rotation.x=-.029*breath+.089*walk*Math.cos(step+i*Math.PI)-.294*sit-.473*nap-.086*air+.086*crouch
      b.rotation.z=(i?1:-1)*(.016*wave+.062*sit+.067*drag+.052*nap)
    })
    const closed=nap>.47||crouch>.862||(eat&&bite*hold>.83)||(drink&&sip*hold>.86)||action==='happy'
    const blink=duration?(duration<2.5?2:(t+.347*duration)%duration):(clock+1.68)%4.68
    const lid=closed||blink<.102?0:blink<.16||blink>4.63?.44:1
    const mouth=nap>.42?0:speaking?1+Math.round(.5+.5*Math.sin(beat(18,t)+.13)):hello||action==='happy'?2:eat&&bite>.8?1:0
    expression(lid,mouth,nap<.4 && (closed||hello||speaking),state.eyes||0)
    for(const {thigh,shin,shoe,s} of legs) {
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
    const grip=v(-.261-.013*bite,.467+.129*bite,.567+.151*bite)
    const target=v(.011,.421,.571).lerp(lips.clone().add(v(.009,-.004,.012)),bite)
    target.y+=.029*Math.sin(bite*Math.PI)
    props.sticks.position.copy(grip)
    const dir=target.sub(grip)
    props.sticks.scale.x=dir.length()/.287
    props.sticks.quaternion.setFromUnitVectors(v(1,0,0),dir.normalize())
    props.sticks.visible=!hello
    props.spoon.visible=kitchen&&!hello&&appear>0
    props.rice.visible=eat&&bite<.94&&Math.sin(t*TAU/3.75)>0
    const raise=sip*hold
    props.cup.rotation.x=-.448*raise
    const reachLip=lips.clone().sub(v(0,.13,-.148).applyQuaternion(props.cup.quaternion))
    reachLip.z+=.006
    props.cup.position.set(.042*greeting,.377-.19*(1-hold),.594)
    props.cup.position.lerp(reachLip,raise)
    props.cup.position.z+=.059*Math.sin(raise*Math.PI)
    const stir=beat(4,t)
    props.spoon.position.set(-.248+.089*Math.cos(stir),.546+.021*wave,.697+.068*Math.sin(stir))
    props.spoon.rotation.z=.198*Math.sin(stir)
    for(const limb of arms){
      const {s,arm,fore,hand,palm,hold:fingers}=limb
      arm.position.set(s*.25,.409,0)
      arm.scale.setScalar(1)
      const pick=cube?grasp:(eat||drink||phone||type)?sit*hold:0
      const waveHand=s===-1?greeting:(mirror?hold:0)
      const show=smooth((waveHand-.17)*1.93)
      palm.visible=show>0
      palm.scale.setScalar(Math.max(.001,show))
      for(const part of fingers){part.visible=show<1;part.scale.setScalar(Math.max(.001,1-show))}
      arm.rotation.order='ZXY'
      arm.rotation.z=s*(.455+.031*wave+.064*walk+.561*drag-.331*sit+.719*air+.169*crouch)
      arm.rotation.x=.563*walk*phase*s-.098-.62*sit-.46*pick-.216*air+.395*crouch
      arm.rotation.y=0
      fore.rotation.set(-.24-.06*walk-.44*sit-.43*pick,0,0)
      hand.rotation.set(0,0,0)
      // 静坐时前臂向内收，手落在膝上。拿起物品前再从这个位置伸手。
      const rest=sit*(1-brace)*(1-nap)
      const lap=v(.216*s,.026+.006*breath,.338)
      if(rest&&!pick)reach(limb,lap,rest)
      if(pick) {
        const point=type ? v(.211*s+.063*Math.sin(beat(3.6,t)+s),.406+.028*Math.sin(beat(17,t)+2*s),.795+.04*Math.sin(beat(8,t)+s))
          : cube ? props.cube.position.clone().add(v(s*(.19+.015*Math.sin(change*Math.PI)*carry),
            (s*.062-.023*wave)*carry,(gripTurn-.5)*s*.057*carry).applyQuaternion(props.cube.quaternion))
          : phone ? props.phone.position.clone().add(v(s*.122,-.042+s*.041*Math.sin(beat(6,t)),-.021))
          : drink
          ? props.cup.position.clone().add(v(s*.173,-.018,.003))
          : s<0 ? grip.clone().add(v(.004,-.012,-.017)) : props.bowl.position.clone().add(v(.159,-.048,-.016))
        if(rest&&!cube)reach(limb,lap.lerp(point,hold),rest)
        else reach(limb,point,pick)
      }

      if(kitchen)reach(limb,s<0?props.spoon.position:v(.261,.484,.713),hold)
      if(brace)reach(limb,v(.397*s,-.282-.059*push,-.026+.137*rock*s),brace)
      if(nap)reach(limb,v(.136*s,.249+.012*breath+.017*s,.444+.009*breath),nap)
      if(waveHand) {
        const swing=Math.sin(beat(s<0?8.2:4.6,state.waveTime??t))
        const goal=s<0?v(-.558-.072*swing,.539+.032*Math.cos(beat(8.2,state.waveTime??t)),.728):v(.429+.043*swing,.541+.044*wave,.653)
        reach(limb,goal,waveHand)
        const wrist=arm.quaternion.clone().multiply(fore.quaternion).invert()
        wrist.multiply(new T.Quaternion().setFromEuler(new T.Euler(.186,-s*.12,-s*(.154+.43*swing))))
        palm.quaternion.copy(wrist)
        palm.position.set(0,-.037,.008)
      }
    }
    skirt.rotation.z=.045*phase*walk+.016*wave+.068*rock
    for(const m of skirt.children)if(m.morphTargetInfluences)m.morphTargetInfluences[0]=sit
    tail.t.rotation.set(-.196+.088*sway(1.7)+sit*.63-.377*air-.125*push,.156*sway(1.9)-.34-.588*sit,.077*wave)
    tail.end.rotation.set(.041+.25*sway(1.97),.06,.2*wave)
    last=action
  }
  pose()
  return {root,pelvis,neck,head,chest,skirt,tail,arms,legs,hair,props,pose,get action(){return last},get faceState(){return expression.state}}
}
