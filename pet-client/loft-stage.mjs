import { T, v, clamp, mix, group, mesh, mat } from './loft-forms.mjs'
import { runnerLift } from './loft-stride.mjs'
import { stairLift } from './loft-flow.mjs'
import { createMaid } from './loft-maid.mjs'
import { PET_SCALE } from './loft-pet.mjs'
import { createRoom } from './loft-room.mjs'
import { createLightPass } from './loft-light.mjs'
import { createCamera } from './loft-camera.mjs'
import { Life } from './loft-life.mjs'
import { createEmotions } from './loft-emotion.mjs'
import { speechAt } from './loft-dialog.mjs'
import { H, activity, stairs, teaSpot, puzzleSpot } from './loft-layout.mjs'
import { walkable } from './loft-path.mjs'

// 低面数的交互体按实际高度参与深度比较。沙发前的地板、桌板与桌角处的点击分别处理。
const boxes=[null,[
  ['sofa',-.93,.615,.54,2.845,1.094,1.074,.16],
  ['cube',-.326,.232,1.955,1.487,.464,.875],
  ['cube',puzzleSpot.x,puzzleSpot.y,puzzleSpot.z,.184,.184,.184,puzzleSpot.angle],
  ['drink',teaSpot.x,teaSpot.y,teaSpot.z,.197,.151,.16,teaSpot.angle],
  ['dine',3.128,.392,1.448,1.944,.791,1.192],
  ['dine',2.65,.575,.51,.625,1.15,.56],
  ['dine',3.78,.575,2.43,.631,1.15,.558,-.16],
  ['desk',5.183,.514,-1.34,.871,1,2.451],
  ['desk',4.25,.74,-1.34,.816,1.485,.69],
  ['desk',5.337,1.294,-1.34,.163,.725,1.134],
  ['balcony',1.42,1.266,-3.744,3.774,2.531,.184],
  ['kitchen',-3.54,.477,-3.45,4.146,.949,.85],
  ['kitchen',-2.14,.543,-1.451,2.371,1.082,.811],
  ['kitchen',-1.138,1.083,-3.413,.866,2.136,.914],
  ...Array.from({length:16},(_,i)=>['upstairs',stairs.x,H*(i+1)/32,stairs.start-.275*(i+.5),1.4,H*(i+1)/16,.285])
],[
  ['bedphone',.54,.421,.046,2.98,.842,.754],
  ['sleep',.54,.453,-1.752,2.976,.91,2.871],
  ['sleep',.54,1.052,-2.937,2.814,.712,.776],
  ['wardrobe',4.224,1.21,-2.945,2.325,2.41,1.011],
  ['wardrobe',5.134,1.054,.22,.459,2.104,1.151,.201],
  ['downstairs',-4.835,.24,.954,1.659,.475,4.628],
]]
function zone([id,x,y,z,w,h,d,a=0],base) {
  const half=v(w/2,h/2,d/2)
  const box=new T.Box3(half.clone().negate(),half)
  const inverse=new T.Matrix4().makeRotationY(a).setPosition(x,y+base,z).invert()
  return {id,box,inverse}
}
const areas=[[],boxes[1].map(b=>zone(b,0)),boxes[2].map(b=>zone(b,H))]
function picker(camera,life,pet) {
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
      if(Math.abs(target.x)<5.69&&Math.abs(target.z)<3.84)choose('floor',ray.origin.distanceTo(target),[target.x,target.z])
    }
    for(const item of areas[life.floor]){
      if(item.id==='drink'&&life.pose==='drink'&&!skipPet)continue
      const r=ray.clone().applyMatrix4(item.inverse)
      if(r.intersectBox(item.box,test))choose(item.id,r.origin.distanceTo(test),activity(item.id).anchor)
    }
    if(!skipPet){
      pet.head.getWorldPosition(head)
      for(const [center,radius] of [[head,.378],[v(life.x,life.y+.437,life.z),.334],[v(life.x,life.y+.174,life.z),.238]]){
        const dist=ray.distanceSqToPoint(center)
        if(dist<=radius**2){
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

export async function createStage(canvas,initial={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),rig=createCamera(areas),{camera}=rig
  const model=createMaid(),room=createRoom(scene,renderer)
  const pet=await model,emotions=createEmotions()
  const life=new Life(initial)
  scene.add(pet.root)
  pet.root.scale.setScalar(PET_SCALE)
  const picking=picker(camera,life,pet)
  const mark=group(scene,'落点')
  const ring=mesh(mark,new T.RingGeometry(.219,.239,54),mat(0xfff5cf,{basic:true,transparent:true,opacity:.9,side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2;ring.castShadow=false
  mark.visible=false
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
    const lookEnabled=!life.motion&&!drag&&!nap&&['drink','sofa','play','stand','upstairs','downstairs','cube'].includes(action)
    lastLook=mix(lastLook,lookEnabled?state.gaze:0,1-Math.exp(-dt*6.65))
    lastPitch=mix(lastPitch,lookEnabled?state.pitch:0,1-Math.exp(-dt*6.65))
    state.talk=Math.max(0,state.talk-dt)
    if(!state.talk)state.phrase=null
    const speech=state.phrase?speechAt(state.phrase,state.phrase.duration-state.talk):undefined
    const extra=drag?{}:{...life.options(),look:lastLook,pitch:lastPitch,eyes:lastLook*9,talk:state.talk>0,speech}
    extra.feeling=emotions.frame(dt,action,extra,state.phrase,state.talk,pet.faceState?.covered)
    const spin=drag||rig.faceToward==null?0:rig.faceToward-yaw
    lastTurn+=Math.atan2(Math.sin(spin-lastTurn),Math.cos(spin-lastTurn))*(dt?1-Math.exp(-dt*9):1)
    pet.root.rotation.y=drag?rig.yaw:yaw+lastTurn
    if(!drag)extra.stair=stairLift(x,z,pet.root.rotation.y,stairs)
    pet.pose(action,drag?elapsed:age,extra)
    if(drag)pet.root.position.copy(drag.pt)
    else pet.root.position.set(x,life.stairs?y+runnerLift(z,y,life.walk):y,z)
    placePuzzle(action,extra.puzzle?.carry??1)
    const floorY=(life.floor-1)*H
    const seat=sit||nap||pose==='kitchen'
    room.shadow(x,life.stairs?y+.026:seat?y+(pose==='kitchen'?.003:.221):floorY+.034,z,action)
    room.adjustSeats(extra)
    room.lift(drag?0:nap,drag?0:life.motion?.unfold)
    room.frame(camera,life.floor,life.stairs,state.quality)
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
  function destroy(){
    fx?.dispose();room.dispose();renderer.dispose()
  }
  return {renderer,scene,rig,pet,room,life,state,emotions,order,arrange,quality,resize,markAt,picking,frame,
    startGrab,moving,releaseGrab,steer,destroy,get elapsed(){return elapsed}}
}
