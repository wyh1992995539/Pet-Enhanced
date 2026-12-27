// PekolandBBQ 大肥鱼 v1.0.2 · 模型与动作 CC BY-NC-SA 4.0，署名详见 THIRD-PARTY-NOTICES.md。
import {T,v,group,ball} from './loft-forms.mjs'
import {createPet,seated} from './loft-pet.mjs'
import {follow,hinges,phase,glance} from './loft-flow.mjs'
import {expression} from './loft-expression.mjs'
import {features} from './loft-features.mjs'
import {fitLocal} from './loft-wardrobe.mjs'
import encoded from './loft-maid-data.mjs'

async function decode(){
  const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded.join('')):new Uint8Array(encoded.length*6144)
  if(!Uint8Array.fromBase64){
    let offset=0
    for(const part of encoded){
      const decoded=atob(part)
      for(let j=0;j<decoded.length;j++)bytes[offset++]=decoded.charCodeAt(j)
    }
    return parse(bytes.subarray(0,offset))
  }
  return parse(bytes)
}
async function parse(bytes){
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const loader=new T.GLTFLoader()
  // 使用 img 解码内嵌 PNG，受限于页面 img-src。整个小屋维持 connect-src none。
  loader.register(parser=>{
    parser.textureLoader=new T.TextureLoader(loader.manager)
    return {name:'LocalEmbeddedImages'}
  })
  return loader.parseAsync(data,'')
}

async function personalModel(){
  try{
    const data=await globalThis.petLoft?.wardrobe?.()
    return data instanceof ArrayBuffer?data:null
  }catch{return null}
}
export async function createMaid(local){
  let dress,detail
  const [base,model]=await Promise.all([decode(),local===undefined?personalModel():local])
  const {scene,animations,parser}=base,n=[]
  scene.traverse(o=>{
    const i=parser.associations.get(o)?.nodes
    if(i!=null)n[parser.json.extras.driver[i]]=o
    if(o.isMesh){
      o.castShadow=true
      if(o.isSkinnedMesh)o.frustumCulled=false
      if(o.material.map)o.material.map.anisotropy=4
    }
  })
  const pet=createPet(true),{chest,pelvis,neck,head,arms,legs}=pet
  const unit=1.346,body=n[1],face=n[2]
  pelvis.add(scene)
  scene.scale.setScalar(unit)
  // 基础骨架负责接触，衣料使用原动作混合。发束、呆毛、鳍耳和鲸尾各有局部转轴。
  const joints=Object.fromEntries(hinges.map(k=>[k,scene.getObjectByName('Hinge_'+k)]))
  const vertical=v(0,1,0),sideTurn=new T.Quaternion()
  const apply=(key,x,y,z,sx=1,sy=1,sz=1)=>{
    const obj=joints[key]
    obj.rotation.set(x,y,z)
    obj.scale.set(sx,sy,sz)
  }
  const mixer=new T.AnimationMixer(scene)
  const secondary=['idle','walk','bench','sleep'].map(name=>{
    const clip=animations.find(c=>c.name===name)
    const tracks=clip.tracks.filter(t=>/^(Petticoat|坐姿衬裙)/.test(t.name)||
      (t.name.endsWith('.morphTargetInfluences')&&!/^(Eyes|Lashes|Voice|Brows)\./.test(t.name)))
    const act=mixer.clipAction(new T.AnimationClip(name,clip.duration,tracks)).play()
    act.paused=true
    return act
  })
  const emote=expression(scene)
  // 按沙发深度重塑坐姿下摆，保留原来的站姿和褶皱。在膝盖处收住，鞋尖可以自然摆动。
  const adjusted=new Set()
  const drapery=[...[123,124,128,131,132].map(i=>n[i]),...['Buckles','Ribbons','Piping'].map(k=>scene.getObjectByName(k))]
  for(const panel of drapery){
    const geo=panel.geometry,attr=geo.morphAttributes.position[0]
    if(adjusted.has(attr))continue
    adjusted.add(attr)
    const base=geo.attributes.position
    for(let j=0;j<attr.count;j++){
      const y=base.getY(j)
      const hem=Math.max(0,Math.min(1,(-y+.018)/.41))
      attr.setY(j,attr.getY(j)+hem*.132)
      attr.setZ(j,attr.getZ(j)*.36)
    }
    attr.needsUpdate=true
  }
  // 原手型适合握东西。挥手时四指随手腕伸展，收回手掌时逐渐屈指。
  const fingers=[90,104].map(index=>{
    const hand=n[index]
    const digits=[]
    const web=group(hand,'掌缘',0,-.023,0)
    ball(web,0xfbe0d3,0,0,0,.019,.022,.034,18).material=hand.material
    digits.push(web)
    for(let k=0;k<4;k++){
      const finger=group(hand,'指节',0,-.029,(k-1.5)*.0146)
      const length=[.031,.041,.045,.038][k]
      ball(finger,0xfbe0d3,0,-length*.43,0,.0084,length*.63,.0076,16).material=hand.material
      finger.userData.open=-(k-1.5)*.105
      digits.push(finger)
    }
    return digits
  })
  const armSize=body.scale.clone().multiplyScalar(unit)
  const relative=v(),delta=v()
  const drive=pet.pose
  let sample
  // 造型查看器可单独检查原作的动作。离开查看器动作时恢复骨架，再按家具位置解算。
  pet.clips=animations.map(({name,duration})=>({name,duration}))
  const pivot=group(pet.root,'原作动作')
  pivot.scale.setScalar(unit)
  const source=new T.AnimationMixer(scene)
  // 试穿版的尾鳍比原骨架长。只微调当前取样，下一次取样前恢复原轨道。
  let rawTail
  function undoTail(){
    if(rawTail){joints.Caudal.quaternion.copy(rawTail);rawTail=null}
  }
  pet.preview=(name,time)=>{
    detail?.()
    undoTail()
    if(sample?.getClip().name!==name){
      sample?.stop()
      if(!sample){
        mixer.stopAllAction()
        pivot.add(scene)
        scene.scale.setScalar(1)
        pelvis.visible=false
        n[125].visible=true;n[127].visible=false
        // 上游动画没有给换装脚踝打关键帧。清除上一段拖动或坐姿留下的局部转角。
        for(const i of [166,181])n[i].quaternion.identity()
        fingers.flat().forEach(o=>o.visible=false)
      }
      const clip=animations.find(c=>c.name===name)
      sample=source.clipAction(clip).play()
      sample.paused=true
    }
    sample.time=time
    source.update(0)
    if(dress){
      rawTail=joints.Caudal.quaternion.clone()
      joints.Caudal.rotation.x+=.048
      pivot.position.y=0
      if(name==='walk')pivot.position.y=.0005-pet.soleHeight()
    }
    // 形态键与发饰转轴已随原动作烘焙到 GLB，逐帧预览直接取样。
    dress?.()
    return face
  }
  function pose(action='stand',t=0,state={}){
    if(sample){
      undoTail()
      sample.stop();sample=null
      pivot.position.y=0
      pelvis.add(scene);scene.scale.setScalar(unit)
      pelvis.visible=true
      secondary.forEach(a=>a.play())
    }
    drive(action,t,state,!!model)
    const clock=state.time??t
    const sit=state.sit??+seated.has(action),nap=state.nap??+(action==='sleep')
    const walk=state.walk??+(action==='walk')
    const weights=[(1-walk)*(1-sit)*(1-nap),walk*(1-sit)*(1-nap),sit*(1-nap),nap]
    secondary.forEach((act,i)=>{
      const duration=act.getClip().duration
      const time=state.cycle>0?duration*t/state.cycle:i===1&&state.step!=null?duration*state.step/(14*Math.PI):clock
      act.time=(time%duration+duration)%duration
      act.setEffectiveWeight(weights[i])
    })
    mixer.update(0)
    n[125].visible=sit<.994;n[127].visible=false
    follow({settle:1,stair:state.stair,time:clock,cycle:state.cycle,step:state.step,walk,sit,nap,drag:+(action==='drag'),
      air:state.air,crouch:state.crouch,brace:state.brace,look:state.look,turn:chest.rotation.y,lag:state.pace?.lag,
      greet:action==='wave'?1:(state.greeting??+!!state.greet),voice:+!!state.talk},apply)
    const f=pet.faceState.feeling
    if(f){
      const perk=(f.ear||0)*(1-nap)
      const tilt=(f.wink||0)*.112-(f.arch||0)*.051
      joints.Flippers_L.rotation.z-=perk+tilt
      joints.Flippers_R.rotation.z+=perk-tilt
      joints.Crest.rotation.z+=f.tuft||0
    }
    // 尾柄先贴着坐垫转向侧面，再弯曲尾端。反过来会把尾尖甩进椅背。
    // 以连续的坐姿、卧姿权重驱动，避免到达座位的那一帧突然变形。
    const chair=sit*(1-(state.brace||0))
    const office=(state.seat??action)==='desk'
    const air=state.air||0
    const curl=Math.max(chair,state.fold||0)
    if(curl||nap||air){
      const lift=air*(1-curl)*(office?.51:1.195)
      const tail=joints.Caudal.rotation
      tail.x+=(office?.224:.277)*chair+.952*nap+lift+.524*air*(state.fold||0)*(1-chair)
      tail.y-=.828*chair
      tail.z+=.18*chair
      joints.Caudal.quaternion.premultiply(sideTurn.setFromAxisAngle(vertical,1.582*curl+.416*curl*(1-chair)))
      joints.Flukes.rotation.x-=(office?.644:.466)*chair
      // 鳍面在窄扶手下合拢些。等离开椅面再慢慢展开。
      joints.Flukes.scale.y-=.246*chair*(office?1:.21)+.124*nap
      joints.Flukes.scale.x-=.062*nap
    }
    // 让两边的长发向内弯曲，避开办公椅的扶手，保留发顶的宽度。
    if(chair){
      if((state.seat??action)==='dine')joints.Cascade.scale.z-=.047*chair
      joints.Tide_L.scale.y-=.055*chair
      joints.Tide_R.scale.y-=.055*chair
    }
    // 下楼时让后发的外卷跟着抬尾向前收，越过后面的台阶。
    if(state.stair){
      const sweep=state.stair
      const tucked=(state.climb||0)*walk*sweep
      joints.Cascade.scale.z-=.27*sweep+.056*tucked
      joints.Cascade.scale.y-=.089*sweep+.057*tucked
      joints.Tide_L.scale.y-=.031*tucked
      joints.Tide_R.scale.y-=.031*tucked
      joints.Tide_L.scale.z-=.21*sweep
      joints.Tide_R.scale.z-=.21*sweep
    }
    // 躺下时，后发从枕边滑开，避免外卷压入床面。
    if(nap){
      joints.Cascade.scale.z-=.085*nap
      joints.Cascade.scale.y-=.045*nap
      joints.Cascade.rotation.x-=.054*nap
    }
    const scoot=curl*(1-chair)
    if(scoot){
      joints.Cascade.scale.y-=.223*scoot
      const lean=state.lean==null?((state.seat??action)==='drink'?.16:1):.16+.84*state.lean
      joints.Cascade.rotation.x-=.232*scoot*lean
      joints.Tide_R.rotation.x-=.151*scoot*lean
      joints.Tide_L.rotation.x-=.151*scoot*lean
      // 内置造型的发梢更长。身体移到茶几旁时再抬高些，避免擦过坐垫。
      const gather=(dress ? .249 : .292)*scoot
      joints.Tide_L.scale.y-=gather
      joints.Tide_R.scale.y-=gather
    }
    if(office&&(chair||air)){
      const fold=Math.min(1,chair+air*1.045)
      joints.Caudal.scale.x-=.076*fold
      joints.Caudal.scale.z-=.028*fold
      joints.Cascade.scale.x-=.316*fold
      joints.Tide_L.rotation.z+=.498*fold+.14*(state.armLift||0)
      joints.Tide_R.rotation.z-=.498*fold+.14*(state.armLift||0)
      joints.Tide_L.scale.y-=.086*fold
      joints.Tide_R.scale.y-=.086*fold
    }
    const narrow=(state.narrow||0)*(1-.75*curl)
    const scooped=(state.atStool||0)*(1-chair)
    if(scooped){
      joints.Caudal.rotation.x+=.652*scooped*(1-.69*air)
      joints.Caudal.quaternion.premultiply(sideTurn.setFromAxisAngle(vertical,1.649*scooped))
      joints.Caudal.scale.z-=.106*scooped
      joints.Flukes.scale.z-=.145*scooped
      joints.Cascade.scale.z-=.312*scooped
      joints.Tide_L.scale.z-=.157*scooped
      joints.Tide_R.scale.z-=.157*scooped
    }
    joints.Caudal.scale.z-=.221*narrow
    joints.Flukes.scale.z-=.072*narrow
    if(dress){
      // 展示模型的尾尖更长，离开座位与经过楼梯时在原动作上略抬尾柄。
      const ramp=state.stair||0
      joints.Caudal.scale.x-=.147*nap
      joints.Caudal.rotation.x+=.071*(1-chair)*(1-nap)+.199*ramp
      const idle=Math.max(0,1-walk-chair-nap-air-(state.crouch||0)-(state.fold||0))
      joints.Caudal.rotation.x+=idle*(.044+(state.pace?.turn?.rise||0)*.081)+.092*Math.abs(state.pace?.lag||0)
      joints.Caudal.scale.z-=.117*ramp+.082*air+.342*(state.crouch||0)+.059*scoot
      joints.Flukes.scale.z-=.258*scoot+.068*chair
      joints.Cascade.scale.y-=.208*scoot
      joints.Cascade.scale.z-=.114*nap+.173*scoot
      if(office){
        const lift=Math.min(1,chair+air)
        joints.Tide_L.scale.y-=.051*lift
        joints.Tide_R.scale.y-=.051*lift
      }
    }
    body.position.copy(chest.position).multiplyScalar(1/unit)
    body.position.add(delta.set(0,.044,0).applyQuaternion(chest.quaternion))
    body.quaternion.copy(chest.quaternion)
    face.position.copy(head.position).applyQuaternion(neck.quaternion).add(neck.position)
    face.position.y-=.044*unit
    face.position.divide(armSize)
    face.quaternion.copy(neck.quaternion)
    const aim=(state.eyes??0)+2.761*(state.pace?.lead||0)
    const attentive=!nap&&!walk&&!state.sheets?.dir&&['stand','sofa','wave','wardrobe','balcony'].includes(action)
    const frame=emote(pet.faceState,attentive?glance(clock,state.cycle,aim,state.talk):aim)
    for(const {s,arm,fore,palm:handPose} of arms){
      const i=s<0?88:102,upper=n[i],lower=n[i+1]
      upper.position.copy(arm.position)
      upper.position.y-=.044*unit
      upper.position.divide(armSize)
      upper.quaternion.copy(arm.quaternion)
      lower.quaternion.copy(fore.quaternion)
      upper.scale.setScalar(arm.scale.x*1.124)
      // 贴合肘与手心的目标点。分量缩放先换回肩膀局部，避免体型比例使手指离开杯壁。
      relative.set(0,-.238*arm.scale.x,0).applyQuaternion(arm.quaternion).divide(armSize)
      lower.position.copy(relative).applyQuaternion(deltaQ.copy(arm.quaternion).invert()).multiplyScalar(1/(1.124*arm.scale.x))
      const q=deltaQ.copy(arm.quaternion).multiply(fore.quaternion)
      const palm=relative.set(0,-.264,0).applyQuaternion(q).divide(armSize).applyQuaternion(q.invert()).multiplyScalar(1/1.124)
      lower.scale.setScalar(palm.length()/.168)
      const hand=n[i+2]
      hand.position.copy(palm).multiplyScalar(1/lower.scale.x)
      hand.quaternion.identity()
      for(const digit of fingers[s<0?0:1]){
        digit.visible=handPose.visible
        digit.scale.y=handPose.scale.x
        digit.rotation.x=(digit.userData.open||0)*handPose.scale.x+(1-handPose.scale.x)*1.54
      }
      if(handPose.visible){
        // handPose 已经在前臂局部坐标系，重新应用前臂的逆旋转会让挥手变成攥拳。
        const target=deltaQ.copy(handPose.quaternion).multiply(turnPalm[s<0?0:1])
        hand.quaternion.slerp(target,handPose.scale.x)
      }
    }
    for(const {s,thigh,shin,shoe} of legs){
      const i=s<0?163:178
      n[i].position.copy(thigh.position)
      n[i].position.z+=state.sheets ? .032*sit : .137*sit+.05*chair
      n[i].position.multiplyScalar(1/unit)
      n[i].quaternion.copy(thigh.quaternion)
      n[i].scale.setScalar(1.56/unit)
      n[i+1].position.y=-.257/1.56
      n[i+1].quaternion.copy(shin.quaternion)
      if(!state.sheets)n[i+1].rotateX(-sit*(.34+.133*s*Math.sin(phase(clock,state.cycle,3.12))))
      n[i+3].quaternion.copy(shoe.quaternion)
    }
    dress?.(office?Math.min(1,chair+air):0,state)
    detail?.(frame)
  }
  const deltaQ=new T.Quaternion(),turnPalm=[-1,1].map(s=>new T.Quaternion().setFromAxisAngle(v(0,0,1),Math.PI)
    .multiply(new T.Quaternion().setFromAxisAngle(vertical,s*Math.PI/2)))
  pet.pose=pose
  pose()
  if(model){
    try{
      dress=await fitLocal(pet,scene,model)
      pose('sleep',0,{nap:1,sit:0,sheets:{nap:1}})
      pet.fitPillow()
      pose('stand',0,{sit:1,seat:'dine'})
      pet.fitSkirt()
      pose()
    }catch{
      // 绑定中途出错时舍弃已改过的骨架，重新解码一次内置造型。
      return createMaid(null)
    }
  }
  detail=features(scene,pet.surfaces)
  return pet
}
