import { T, v, clamp, mix, smooth } from './loft-forms.mjs'
import { H,stairs,stairHeight } from './loft-layout.mjs'

const orbit=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
// 视线中心、距离、水平角、俯角。桌面和床沿分别留出端碗及躺下后的高度。
const front={
  drink:[.25,.156],sofa:[.283,.161],cube:[.398,.19],dine:[-.392,.203],
  desk:[.186,.224],balcony:[.641,.242],kitchen:[-.203,.177],
  bedphone:[-.254,.195],sleep:[.402,.609],wardrobe:[-.995,.214]
}
// 在视线与扶手、靠垫相交时优先抬高视点，再寻找较小的侧向偏转。这一项只管自动构图。
function unobstructed(life,areas,a,t,r) {
  if(!areas?.length)return [a,t]
  const ray=new T.Raycaster().ray, hit=v()
  const clear=(angle,tilt)=>{
    const x=Math.sin(angle),z=Math.cos(angle),flat=Math.cos(tilt)
    for(const zone of areas){
      for(const off of [0,-.219,.219]){
        ray.origin.set(life.x+off*z+x*.285,life.y+.586,life.z-off*x+z*.285)
        ray.direction.set(x*flat,Math.sin(tilt),z*flat)
        ray.applyMatrix4(zone.inverse)
        if(ray.intersectBox(zone.box,hit)&&hit.distanceTo(ray.origin)<r+.08)return false
      }
    }
    return true
  }
  if(clear(a,t))return [a,t]
  let best=Infinity,view=[a,.827]
  for(const turn of [0,.236,-.236,.469,-.469,.701,-.701,.936,-.936,1.19,-1.19,1.55,-1.55,1.88,-1.88,2.24,-2.24,2.77,-2.77,3.14]){
    for(let lift=0;lift<=.444;lift+=.089){
      const score=Math.abs(turn)*.455+lift
      if(score>=best)break
      if(clear(a+turn,t+lift)){
        view=[a+turn,t+lift];best=score;break
      }
    }
  }
  return view
}
export function createCamera(areas){
  const camera=new T.PerspectiveCamera(35,1,.045,69)
  const pivot=v()
  let mode='room',yaw=0,pitch=0,radius=8,zoom=1,pan=v(),turn=0,tilt=0
  let first=true,faceToward=null,departure=Infinity
  function reset(next='room',snap=false){
    mode=next;zoom=1;turn=0;tilt=0;pan.set(0,0,0)
    if(snap){first=true;departure=Infinity}
  }
  function rotate(dx,dy){
    turn-=dx*.005
    tilt=clamp(tilt+dy*.004,-1.26,1.38)
  }
  function move(dx,dy){
    const s=radius*.00071
    pan.x=clamp(pan.x-s*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),-4.4,4.4)
    pan.z=clamp(pan.z+s*(dx*Math.sin(yaw)-dy*Math.cos(yaw)),-3.5,3.5)
  }
  function scale(delta){
    if(mode==='room'&&delta<0&&Math.abs(turn)<.1&&zoom<.635){
      reset('follow');zoom=1.52
    }
    zoom=clamp(zoom*Math.exp(clamp(delta*.00121,-.454,.454)),.313,1.89)
  }
  function frame(life,dt){
    const {x,y,z,floor,key,nap,motion}=life
    faceToward=null
    const base=H*(floor-1)
    const wide=Math.max(1,Math.min(1.724,1.598/camera.aspect))
    const stair=life.stairs
    let tx,ty,tz,r,a,t
    const toLanding=motion?.kind==='walk'&&motion.target.floor!==floor
    if(stair){
      // 从楼梯外侧看向屋内，楼板不会挡住上下楼的角色。
      departure=0
      // 台阶上的重心有腾空和缓冲，镜头只追随楼梯坡度，避免逐级上下颠簸。
      tx=stairs.x;ty=clamp(stairHeight(z)+H/(2*stairs.count),0,H)+.696;tz=z;r=3.639*wide
      a=motion.to===2?-1.887:-1.177;t=.171
    }else if(mode==='room'||mode==='top') {
      const up=floor===2
      tx=up?.17:-.414;ty=base+(up?1.272:1.425);tz=up?-.219:.426
      a=up?.018:-.061;t=up?.155:.11;r=up?8.623*Math.min(wide,1.058):10.374*Math.min(wide,1.028)
      if(mode==='top'){tx=.089;a=.084;t=.827;r=12.964*wide;ty=base+.382;tz=.017}
      if(mode==='room'){
        const screen=(up?4.06:5.461)*camera.aspect/1.777*Math.min(1.14,wide)
        tx+=Math.sign(x)*Math.max(0,Math.abs(x)-screen*.822)*1.45
        // 全景里让木梁保持入镜。走到前沿时略微低头，避免走动触发顶板反复剖开。
        const near=smooth((z-1.15)/2.32),walk=smooth(life.walk)
        const rear=up?0:smooth((-z-.19)/1.32)*smooth((1.047-x)/1.43)*smooth((x+3.31)/.9)
        ty-=(up?.078:.095)*walk+.18*near+.211*rear
        tz+=near*(up?.615:.534)-rear*.581
        r-=.885*rear
        t=Math.min(t+(up?.004:.01)*walk+.014*near+.044*rear,
          Math.asin(clamp((base+(up?2.581:2.79)-ty)/r,0,.95)))
      }
    }else{
      const close=mode==='portrait'
      const subject=motion?.kind==='enter'?motion.target.key:motion?.kind==='leave'?motion.item.key:key
      const preset=motion?.kind==='walk'?null:front[subject]
      a=preset?.[0]??(motion?.kind==='walk'?.195:life.current.yaw+.18)
      t=preset?.[1]??(motion?.kind==='walk'?.384:.214)
      r=(close&&subject!=='wardrobe'?2.046:close?2.18:preset?3.55:3.879)*Math.sqrt(wide)
      // 坐姿骨架比站立时低。近景沿入座进度落到眼睛附近，给头饰和手里的道具留空间。
      const portraitY=subject==='wardrobe'?.879:.801-.175*(life.sit??0)
      tx=x;ty=y+(close?portraitY:.695);tz=z+.036
      if(motion?.kind==='collect'){
        const reach=1-smooth(y/.321)
        a+=.392*reach;t+=.048*reach;tz+=.069*reach
      }
      if(motion?.table){
        // 继承手持物的近景。换物时平滑转到另一侧，走出茶几后接上跟走镜头。
        const weight=motion.lean??+(motion.item.key==='cube')
        const reach=motion.fold
        a=mix(.195,mix(front.drink[0],front.cube[0],weight)+.392,reach)
        t=mix(.397,mix(front.drink[1],front.cube[1],weight)+.048,reach)
        r=mix(5.04*wide,(close?2.046:3.55)*Math.sqrt(wide),reach)
        tz+=.069*reach
      }
      if(subject==='dine'||subject==='desk')ty+=.048
      if(subject==='kitchen')ty+=.036
      if(subject==='wardrobe'){tx+=.34;tz+=.065;ty+=.141}
      if(nap>0){ty=mix(ty,base+1.156,nap);tz=mix(tz,-2.293,nap)}
      if(motion?.kind==='walk'){
        r=5.04*wide
        t=.397+.193*smooth((-z+.22)/1.37)
        if(floor===2)t+=.146
      }else if(!motion&&!preset&&Math.abs(turn)+Math.abs(tilt)<.001&&pan.lengthSq()<.001){
        ;[a,t]=unobstructed(life,areas?.[floor],a,t,r*zoom)
        if(Math.abs(a-life.current.yaw)>.58)faceToward=a-.147
      }
    }
    // 从冰箱和岛台之间经过时沿右侧看进去。登上脚凳后镜头再落到料理台正面。
    if(floor===1&&!stair&&!toLanding&&mode!=='top'&&Math.abs(turn)+Math.abs(tilt)<.001){
      const aisle=smooth((-z-1.62)/.706)*smooth((-.082-x)/1.145)*smooth((x+3.793)/1.291)*(1-smooth(y/.544))
      if(aisle>0){
        const wideShot=mode==='room'
        const weight=wideShot?aisle*.793:aisle
        tx=mix(tx,x,weight);ty=mix(ty,.769,weight);tz=mix(tz,z,weight)
        t=mix(t,wideShot?.292:.682,weight);a=orbit(a,wideShot?.592:.947,weight)
        r=mix(r,(wideShot?7.217:4.518)*Math.sqrt(wide),weight)
      }
    }
    if(toLanding){
      const approach=clamp((2.57-Math.hypot(x-stairs.x,z-(floor===1?3.426:-1.919)))/2.32)
      const u=approach*approach*(3-2*approach)
      tx=mix(tx,x,u);ty=mix(ty,y+.69,u);tz=mix(tz,z,u)
      r=mix(r,3.67*wide,u);a=orbit(a,floor===1?-1.961:-1.083,u);t=mix(t,.142,u)
    }
    if(!stair){
      // 绕过平台立柱后再回到用户镜头，离开楼梯时不要用两三帧转完一百多度。
      if(departure<1.623){
        departure+=dt
        const emerging=smooth(departure/1.623),up=floor===2
        tx=mix(x,tx,emerging);ty=mix(y+.696,ty,emerging);tz=mix(z,tz,emerging)
        a=orbit(up?-1.887:-1.177,a,emerging)
        t=mix(.171,t,emerging)+(up?.296:.107)*Math.sin(Math.PI*emerging)
        if(up)ty+=.211*Math.sin(Math.PI*emerging)
        r=mix(3.639*wide,r,emerging)
      }
      a+=turn;t+=tilt;r=clamp(r*zoom,1.457,21)
      tx+=pan.x;tz+=pan.z
    }
    t=clamp(t,-.077,1.526)
    const k=first?1:1-Math.exp(-dt*(life.walk?8.5:6.9))
    first=false
    pivot.lerp(v(tx,ty,tz),k)
    radius=mix(radius,r,k);yaw=orbit(yaw,a,k);pitch=mix(pitch,t,k)
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    camera.position.multiplyScalar(radius).add(pivot)
    camera.position.y=Math.max(camera.position.y,(stair?0:base)+.218)
    camera.lookAt(pivot);camera.updateMatrixWorld()
  }
  return {camera,pivot,reset,rotate,move,scale,frame,get faceToward(){return faceToward},get mode(){return mode},get yaw(){return yaw},get radius(){return radius}}
}
