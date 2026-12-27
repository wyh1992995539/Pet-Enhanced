import { T, v, clamp, mix, group, mesh, mat, smooth } from './loft-forms.mjs'
import { runnerLift,run,rise } from './loft-stride.mjs'
import { stairLift } from './loft-flow.mjs'
import { createMaid } from './loft-maid.mjs'
import { PET_SCALE } from './loft-pet.mjs'
import { createRoom } from './loft-room.mjs'
import { createLightPass } from './loft-light.mjs'
import { createCamera } from './loft-camera.mjs'
import { Life } from './loft-life.mjs'
import { createEmotions } from './loft-emotion.mjs'
import { handCues } from './loft-manners.mjs'
import { speechAt } from './loft-dialog.mjs'
import { H, activity, stairs, teaSpot, puzzleSpot, onDeck, swing, gate, outsideSeats, bedStep, seatWindow, aquarium, sofa, localXZ } from './loft-layout.mjs'
import { fishGaze } from './loft-reef.mjs'
import { deskGaze } from './loft-study.mjs'
import { swingAt, swingPower, swayPoint } from './loft-terrace.mjs'
import { walkable,preparePaths } from './loft-path.mjs'

// 低面数的交互体按实际高度参与深度比较。沙发前的地板、桌板与桌角处的点击分别处理。
const boxes=[null,[
  // 扶手比靠垫低，穿过扶手上方的射线仍可点到后面的厨房台面。
  ...[[0,.304,0,2.814,.518,1.042],[0,.814,-.301,2.792,.714,.49],
    ...[-1,1].flatMap(s=>[[1.284*s,.636,0,.285,.401,1.039],[s*.842,.824,.115,.611,.614,.412]])
  ].map(([u,y,w,b,h,d])=>{
    const [x,z]=localXZ(sofa,u,w)
    return ['sofa',x,y,z,b,h,d,sofa.angle]
  }),
  ['cube',-.326,.232,1.955,1.487,.464,.875],
  ['cube',puzzleSpot.x,puzzleSpot.y,puzzleSpot.z,.184,.184,.184,puzzleSpot.angle],
  ['album',-.039,.501,1.996,.353,.087,.333,-.236],
  ['drink',teaSpot.x,teaSpot.y,teaSpot.z,.197,.151,.16,teaSpot.angle],
  ['dine',3.128,.392,1.448,1.944,.791,1.192],
  ['dine',2.65,.575,.485,.625,1.15,.56],
  ['dine',3.78,.575,2.43,.631,1.15,.558,-.16],
  ['desk',5.183,.514,-1.34,.871,1,2.451],
  ['desk',4.25,.74,-1.34,.816,1.485,.69],
  ['desk',5.337,1.294,-1.34,.163,.725,1.134],
  ['balcony',1.42,1.266,-3.744,3.774,2.531,.184],
  ['swing',swing.x,1.157,swing.z,swing.w,2.313,swing.d,swing.angle],
  ['album',outsideSeats.x,.512,outsideSeats.z,outsideSeats.w,1.024,outsideSeats.d],
  ['kitchen',-3.54,.477,-3.45,4.146,.949,.85],
  ['kitchen',-4.465,1.864,-3.586,2.321,1.794,.473],
  ['kitchen',-2.14,.543,-1.451,2.371,1.082,.811],
  ['kitchen',-1.138,1.083,-3.413,.866,2.136,.914],
  ...Array.from({length:stairs.count},(_,i)=>['upstairs',stairs.x,rise*(i+1)*.5,stairs.start-run*(i+.5),1.4,rise*(i+1),run+.01]),
  ...Array.from({length:stairs.count},(_,i)=>['upstairs',stairs.x+.663,rise*(i+1)+.44,stairs.start-run*(i+.5),.149,.962,run+.01])
],[
  ['bedphone',.54,.421,.046,2.98,.842,.754],
  ['bedphone',.826,.892,-1.777,.471,.316,.358],
  ['sleep',.54,.453,-1.752,2.976,.91,2.871],
  ['sleep',.54,1.052,-2.937,2.814,.712,.776],
  ['sleep',bedStep.x,bedStep.h/2,bedStep.z,bedStep.w,bedStep.h,bedStep.d],
  ['wardrobe',4.224,1.21,-2.945,2.325,2.41,1.011],
  ['wardrobe',5.134,1.054,.22,.459,2.104,1.151,.201],
  ['wardrobe',-3.476,.931,-3.233,1.703,1.842,.769],
  ['nook',seatWindow.x,.4,seatWindow.z,seatWindow.w,.799,seatWindow.d],
  ['nook',-2.777,.778,3.64,1.639,1.556,.435],
  ['reef',aquarium.x,.937,aquarium.z,aquarium.w,1.833,aquarium.d,aquarium.angle],
  ['downstairs',-4.835,.24,.954,1.659,.475,4.628],
  ['downstairs',-4.052,.499,.946,.131,1.002,4.747],
  ['downstairs',-4.87,.487,3.259,1.65,.976,.124],
]]
function zone([id,x,y,z,w,h,d,a=0],base) {
  const half=v(w/2,h/2,d/2)
  const box=new T.Box3(half.clone().negate(),half)
  const inverse=new T.Matrix4().makeRotationY(a).setPosition(x,y+base,z).invert()
  return {id,box,inverse}
}
const areas=[[],boxes[1].map(b=>zone(b,0)),boxes[2].map(b=>zone(b,H))]
export function picker(camera,life,pet,room) {
  const cursor=new T.Vector2(),cast=new T.Raycaster(),floorPlane=new T.Plane(v(0,1,0),0)
  const head=v(),target=v(),test=v()
  function intersect(u,w,skipPet=false){
    if(life.stairs)return null
    cursor.set(u*2-1,1-w*2)
    cast.setFromCamera(cursor,camera)
    const ray=cast.ray,base=(life.floor-1)*H
    floorPlane.constant=-base-.025
    let closest=Infinity,hit=null
    function choose(id,dist,point){
      if(dist>=closest)return
      closest=dist;hit={id,point}
    }
    if(ray.intersectPlane(floorPlane,target)){
      if(Math.abs(target.x)<5.69&&Math.abs(target.z)<3.84||onDeck(life.floor,target.x,target.z))choose('floor',ray.origin.distanceTo(target),[target.x,target.z])
    }
    for(const item of areas[life.floor]){
      if((item.id==='nook'||item.id==='reef')&&room.hits.get(item.id)?.visible===false)continue
      if(item.id==='drink'&&life.pose==='drink'&&!skipPet)continue
      const r=ray.clone().applyMatrix4(item.inverse)
      if(r.intersectBox(item.box,test)){
        const id=item.id==='balcony'&&life.z<gate.z?'doorway':item.id
        choose(id,r.origin.distanceTo(test),activity(id).anchor)
      }
    }
    if(!skipPet){
      pet.head.getWorldPosition(head)
      for(const [center,radius] of [[head,.378],[v(life.x,life.y+.437,life.z),.334],[v(life.x,life.y+.174,life.z),.238]]){
        const dist=ray.distanceSqToPoint(center)
        if(dist<=radius**2){
          // 花架和座椅的可点击盒包含中间的空气，剖开的门也保留回屋入口。
          // 优先让人抓住头部中心或座位上的身体。松手时仍用原来的家具和地板判定。
          const seated=hit?.id===life.key&&['swing','desk','album'].includes(life.key)
          if(seated||(center===head&&dist<.281**2))return {id:'pet',point:life.pos}
          const front=ray.closestPointToPoint(center,test).distanceTo(ray.origin)-Math.sqrt(radius**2-dist)
          choose('pet',front,life.pos)
        }
      }
    }
    return hit
  }
  function grabPlane(u,w,depth){
    cursor.set(u*2-1,1-w*2);cast.setFromCamera(cursor,camera)
    return cast.ray.at(depth,v())
  }
  return {intersect,grabPlane}
}

// 先在相同的输出色彩空间预编译两层楼。只收集本次穿戴的造型，
// 不碰备用模型；离屏小样同时提交首批阴影和纹理，不推进动作或改动存档。
async function prepare(renderer,scene,rig,room,life,linear){
  if(!renderer.getContext().getExtension('KHR_parallel_shader_compile'))return preparePaths()
  const {camera}=rig
  rig.frame(life,0)
  room.frame(camera,life.floor,false,false,life,0,0)
  const sample=linear?new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}):null
  const warm=new T.Scene(),shore=new T.Scene(),textures=new Set()
  const reflected=camera.clone()
  reflected.layers.set(2)
  scene.traverse(o=>{
    if(!o.isMesh||!o.layers.test(camera.layers))return
    // 这里只提供给材质遍历器，不改变任何网格的父级和局部坐标。
    warm.children.push(o)
    if(o.layers.test(reflected.layers))shore.children.push(o)
    const tex=o.material?.map
    if(tex?.image&&!tex.isRenderTargetTexture)textures.add(tex)
  })
  try{
    renderer.setRenderTarget(sample)
    const jobs=[renderer.compileAsync(warm,camera,scene)]
    if(linear)jobs.push(renderer.compileAsync(shore,reflected,scene))
    // GPU 链接着色器的同时把寻路图建好，第一次放茶杯或上楼时只做路径搜索。
    preparePaths()
    for(const texture of textures)renderer.initTexture(texture)
    await Promise.all(jobs)
    for(const {g} of room.levels)g.visible=true
    renderer.render(scene,camera)
  }finally{
    renderer.setRenderTarget(null)
    sample?.dispose()
    room.frame(camera,life.floor,false,linear,life,0,0)
    rig.reset('room',true)
  }
}

export async function createStage(canvas,initial={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),rig=createCamera(areas),{camera}=rig
  const model=createMaid(),room=createRoom(scene,renderer)
  const pet=await model,emotions=createEmotions()
  const life=new Life(initial)
  scene.add(pet.root)
  pet.root.traverse(o=>{if(o.layers.isEnabled(0))o.layers.enable(3)})
  pet.root.scale.setScalar(PET_SCALE)
  const picking=picker(camera,life,pet,room)
  const mark=group(scene,'落点')
  const ring=mesh(mark,new T.RingGeometry(.219,.239,54),mat(0xfff5cf,{basic:true,transparent:true,opacity:.9,side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2;ring.castShadow=false
  mark.visible=false
  const gestures=handCues()
  const state={talk:0,phrase:null,drag:null,gaze:0,pitch:0,mark:0,quality:initial.quality!==false}
  let fx,clock=-1,lastLook=0,lastPitch=0,elapsed=0,lastTurn=0
  function resize(){
    const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight
    camera.aspect=width/height;camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,Math.sqrt((state.quality?2540000:1060000)/(width*height))))
    renderer.setSize(width,height,false)
  }
  function quality(enabled){
    state.quality=!!enabled
    if(state.quality&&!fx)fx=createLightPass(renderer,camera)
    if(!state.quality&&fx){fx.dispose();fx=null}
    resize()
  }
  function markAt(x,z){
    mark.position.set(x,(life.floor-1)*H+.04,z);state.mark=.94
  }
  function order(key,human=true){
    if(!human&&(life.sequence||state.drag))return false
    if(state.drag)releaseGrab(false)
    const ok=life.issue(key,human)
    if(ok&&key!=='wave'&&key!=='play'&&rig.mode!=='top'&&human)rig.reset(rig.mode==='portrait'?'portrait':'follow')
    return ok
  }
  function arrange(plan){
    if(state.drag)return false
    const ok=life.arrange(plan)
    if(ok&&['set','append'].includes(plan.mode)&&rig.mode!=='top'&&rig.mode!=='portrait')rig.reset('follow')
    return ok
  }
  function startGrab(u,w){
    if(!life.canDrag)return false
    const depth=camera.position.distanceTo(pet.head.getWorldPosition(v()))
    const anchor=picking.grabPlane(u,w,depth)
    state.drag={depth,offset:pet.root.position.clone().sub(anchor),pt:pet.root.position.clone(),hit:null}
    life.takeOver();life.frozen=true
    return true
  }
  function moving(u,w){
    const d=state.drag
    if(!d)return
    d.hit=picking.intersect(u,w,true)
    const p=picking.grabPlane(u,w,d.depth).add(d.offset)
    p.y=Math.max(p.y+.163,(life.floor-1)*H+.166)
    d.pt.copy(p)
    if(d.hit){
      const [x,z]=walkable(life.floor,...d.hit.point)
      markAt(x,z)
    }else state.mark=0
    return d.hit
  }
  function releaseGrab(commit=true){
    const d=state.drag
    if(!d)return
    life.frozen=false;state.drag=null;state.mark=0
    if(!d.hit||!commit)return false
    const {id,point}=d.hit
    return life.drop(...point,id==='floor'?'':id)
  }
  function steer(u,w){
    const h=pet.head.getWorldPosition(v()).project(camera)
    state.gaze=clamp((u*2-1-h.x)*.357,-.315,.315)
    state.pitch=clamp((w*2-1+h.y)*.209,-.146,.174)
    return picking.intersect(u,w)
  }
  // 取放时只传递顶层转角。桌面与双手的位置交接由角色解算器处理。
  const puzzleLayer=room.puzzle.getObjectByName('魔方顶层')
  let startingAngle=null
  function placePuzzle(action,amount){
    if(action!=='cube'){startingAngle=null;return}
    const {layer}=pet.props
    startingAngle??=puzzleLayer.rotation.y
    layer.rotation.y+=startingAngle
    const snapped=Math.round(layer.rotation.y/(Math.PI/2))*(Math.PI/2)
    puzzleLayer.rotation.y=snapped%(Math.PI*2)
    layer.rotation.y=mix(snapped,layer.rotation.y,amount)
  }
  function frame(dt=0){
    elapsed+=dt
    life.tick(dt)
    if(Math.floor(elapsed/5)!==clock){room.tick(new Date());clock=Math.floor(elapsed/5)}
    const {x,y,z,yaw,pose,nap,sit,age}=life
    const {drag}=state
    if(!drag)rig.frame(life,dt)
    const action=drag?'drag':pose
    const lookEnabled=!life.motion&&!drag&&!nap&&['drink','sofa','play','stand','upstairs','downstairs','cube','swing','doorway'].includes(action)
    lastLook=mix(lastLook,lookEnabled?state.gaze:0,1-Math.exp(-dt*6.65))
    lastPitch=mix(lastPitch,lookEnabled?state.pitch:0,1-Math.exp(-dt*6.65))
    state.talk=Math.max(0,state.talk-dt)
    if(!state.talk)state.phrase=null
    const speech=state.phrase?speechAt(state.phrase,state.phrase.duration-state.talk):undefined
    const extra=drag?{}:{...life.options(),look:lastLook,pitch:lastPitch,eyes:lastLook*9,talk:state.talk>0,speech}
    let turning=false
    if(!drag){
      extra.wind=smooth((-z-3.67)/3.22)
      extra.pump=swingPower(life)
      if(action==='reef')fishGaze(extra,age,elapsed)
      if(action==='reef'||action==='balcony'){
        if(state.talk||extra.greet||emotions.responding)
          life.faceVisitor(Math.atan2(camera.position.x-x,camera.position.z-z),rig.mode)
        const q=life.replyTurn
        if(q){
          // 近看期间把视线留给观众。退出近看后才回望海面，下一条指令可以直接带走她。
          if(action==='balcony'&&rig.mode==='portrait'&&q.mode!=='portrait'&&!q.back&&!life.motion)
            q.wait=Math.max(q.wait,.328)
          const dx=camera.position.x-x,dz=camera.position.z-z
          const dy=camera.position.y-y-.924
          const toward=Math.atan2(Math.sin(q.visitor-yaw),Math.cos(q.visitor-yaw))
          const eyeLine=Math.atan2(dy,Math.hypot(dx,dz))
          const f=extra.returnLook=q.amount*extra.hold
          extra.look=mix(extra.look,clamp(toward*.817,-.56,.56),f)
          extra.pitch=mix(extra.pitch,clamp(.042-.74*eyeLine,-.335,.223),f)
          extra.eyes=mix(extra.eyes,clamp(toward*2.26,-3.6,3.6),f)
          if(!extra.greet)extra.greeting*=1-f
          turning=!q.back&&q.duration>0&&q.age<q.duration+.083&&Math.abs(toward)>.833
        }
      }
      if(action==='desk')deskGaze(extra,extra.deskAge,rig.yaw-yaw)
      if(action==='album'||action==='nook'){
        // 目光先沿着两页移动，翻完一页后偶尔抬头看一眼大海。
        const w=age%13.6
        const up=smooth((w-6.2)/.92)*smooth((9.741-w)/.83)
        extra.pitch=(-.073-up*.38)*extra.hold
        extra.look=(.099-.267*up)*extra.hold
        extra.eyes=mix(1.971*Math.sin(1.855*age+.247),-1.16,up)
      }
    }
    extra.feeling=emotions.frame(dt,action,extra,state.phrase,state.talk,turning||pet.faceState?.covered)
    extra.busy=!!life.motion
    extra.hands=gestures(dt,action,extra,emotions.active,emotions.at,emotions.weight)
    const spin=drag||rig.faceToward==null?0:rig.faceToward-yaw
    lastTurn+=Math.atan2(Math.sin(spin-lastTurn),Math.cos(spin-lastTurn))*(dt?1-Math.exp(-dt*9):1)
    pet.root.rotation.y=drag?rig.yaw:yaw+lastTurn
    if(!drag)extra.stair=stairLift(x,z,pet.root.rotation.y,stairs)
    pet.pose(action,drag?elapsed:age,extra)
    if(drag)pet.root.position.copy(drag.pt)
    else pet.root.position.set(x,life.stairs?y+runnerLift(z,y,life.walk):y,z)
    const angle=drag?0:swingAt(life)
    if(angle)pet.root.position.add(v(...swayPoint(angle)))
    placePuzzle(action,extra.puzzle?.carry??1)
    const floorY=(life.floor-1)*H
    // 影子留在受力面，起跳时淡出。秋千与坐垫一起平移。
    const seat=!drag&&(sit>.5||nap||pose==='kitchen')
    const plane=({swing:.484,album:.469,nook:.501,desk:.599,dine:.546,kitchen:.539})[extra.seat]??.542
    const height=seat?plane+(angle?pet.root.position.y-y:0):.034
    const weight=drag?0:seat?(sit?smooth((sit-.51)*2.72):1):1-smooth((y-floorY)/.35)
    room.shadow(pet.root.position.x,floorY+height,pet.root.position.z,action,life.stairs?pet.legs:null,extra.sheets,weight*(1-smooth((extra.air??0)*1.65)),seat?yaw:null)
    room.adjustSeats(extra,action)
    room.lift(extra.sheets,elapsed,pet)
    room.frame(camera,life.floor,life.stairs,state.quality,life,elapsed,dt)
    state.mark=Math.max(0,state.mark-dt)
    mark.visible=state.mark>0
    if(mark.visible){
      mark.scale.setScalar(1+.131*Math.sin(elapsed*6.5))
      ring.material.opacity=clamp(state.mark*2)*.929
    }
    if(fx){
      const focus=pet.head.getWorldPosition(v()).applyMatrix4(camera.matrixWorldInverse)
      fx.draw(scene,room.night,-focus.z,floorY,!life.stairs)
    }
    else renderer.render(scene,camera)
  }
  quality(state.quality)
  initial.progress?.('正在点亮小屋…')
  await prepare(renderer,scene,rig,room,life,!!fx)
  function destroy(){
    fx?.dispose();room.dispose();renderer.dispose()
  }
  return {renderer,scene,rig,pet,room,life,state,emotions,order,arrange,quality,resize,markAt,picking,frame,
    startGrab,moving,releaseGrab,steer,destroy,get elapsed(){return elapsed}}
}
