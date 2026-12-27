import { T, v, clamp, mix, smooth } from './loft-forms.mjs'
import { H,stairs,landing,gate,pier,swing,easyChair } from './loft-layout.mjs'
import { clearPitch,outWeight,spring,overlook } from './loft-sight.mjs'
import { walkPose } from './loft-pace.mjs'

const orbit=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
// 正面近景已经越过碗沿和枕头。手动环绕仍以这个已验证的观察点起步，
// 转向遮挡物才逐渐启用宽松的包围体。绕完一圈后回到同一位置。
function orbitClearance(subject,turn,tilt){
  const angle=Math.atan2(Math.sin(turn),Math.cos(turn))
  const side=Math.abs(angle),down=Math.max(0,-tilt)
  if(subject==='desk'){
    // 屏幕在正面偏右，左边可以直接看到手和键盘。
    return smooth((side-.047)/(angle>0?.207:.472)+down/.32)
  }
  if(subject==='dine')return smooth((side-.124)/(angle>0?.598:.892)+down/.407)
  if(subject==='bedphone'||subject==='sleep')return smooth((side-.181)/.736+down/.371)
  return smooth((side+down)/.194)
}
// 接近画面边沿时逐渐减小移动量，边界处速度连续。
function margin(value,edge){
  const over=Math.max(0,Math.abs(value)-edge)
  return Math.sign(value)*(over-.116*Math.tanh(over/.116))
}
// 视线中心、距离、水平角、俯角。桌面和床沿分别留出端碗及躺下后的高度。
const front={
  drink:[.25,.156],sofa:[.283,.161],cube:[.398,.19],dine:[-.392,.203],
  desk:[.655,.162],balcony:[.081,.11],swing:[.601,.163],album:[-1.942,.209],kitchen:[-.203,.177],
  bedphone:[-.154,.314],sleep:[.295,.927],wardrobe:[-.995,.214],nook:[2.951,.171],reef:[-.738,.193]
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
  const camera=new T.PerspectiveCamera(35,1,.047,178)
  const pivot=v(),shiftScreen=v()
  const azimuth=spring(),elevation=spring(),dolly=spring()
  let gesture=0
  let mode='room',yaw=0,pitch=0,radius=8,zoom=1,pan=v(),turn=0,tilt=0
  let first=true,faceToward=null,departure=Infinity
  function reset(next='room',snap=false){
    mode=next;zoom=1;turn=0;tilt=0;pan.set(0,0,0)
    gesture=0
    if(snap){first=true;departure=Infinity}
  }
  function rotate(dx,dy){
    gesture=.213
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
    gesture=.317
  }
  function frame(life,dt){
    const {x,y,z,floor,key,nap,motion}=life
    const subject=motion?.kind==='enter'?motion.target.key:motion?.kind==='leave'?motion.item.key:key
    const turnAngle=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))
    const control=smooth((turnAngle+Math.abs(tilt))/.195)
    faceToward=null
    const base=H*(floor-1)
    const wide=Math.max(1,Math.min(1.724,1.598/camera.aspect))
    const stair=life.stairs
    let tx,ty,tz,r,a,t
    const toLanding=motion?.kind==='walk'&&motion.target.floor!==floor
    if(stair){
      // 从楼梯外侧看向屋内，楼板不会挡住上下楼的角色。
      departure=0
      // 镜头只追随楼梯坡度，避免随每步换脚的重心起伏上下颠簸。
      const up=motion.to===2,close=mode==='portrait',progress=y/H
      tx=stairs.x;ty=y+.632;tz=z+.05
      r=(close?2.793:3.376)*Math.sqrt(wide)
      a=up?mix(-1.19,-1.659,smooth((progress-.066)/.837)):mix(-1.296,-.995,smooth(progress))
      // 逐渐走到前侧，保留侧脸和脚下的阶差，进出平台时回到原有视线。
      const side=smooth((progress-.012)/.322)*smooth((.998-progress)/.256)
      a+=side*(up?-.457:.152)
      a=mix(a,-1.779,smooth((z-2.023)/1.112))
      t=(up?.299:.242)+.049*Math.sin(progress*Math.PI)
    }else if(mode==='room'||mode==='top') {
      const up=floor===2
      // 沙发接近中轴，左边保留整段楼梯，右边的玻璃门能直接望见栈桥。
      tx=up?.17:-.762;ty=base+(up?1.272:1.042);tz=up?-.219:.935
      a=up?.018:-.112;t=up?.155:.177;r=up?8.623*Math.min(wide,1.058):9.283*Math.min(wide,1.138)
      if(mode==='top'){tx=.089;a=.084;t=.827;r=12.964*wide;ty=base+.382;tz=.017}
      if(mode==='room'){
        const screen=(up?4.06:4.758)*camera.aspect/1.777*Math.min(1.14,wide)
        tx+=Math.sign(x)*Math.max(0,Math.abs(x)-screen*.822)*1.45
        // 全景里让木梁保持入镜。走到前沿时略微低头，避免走动触发顶板反复剖开。
        const near=smooth((z-1.15)/2.32),walk=smooth(life.walk)
        const rear=up?0:smooth((-z-.19)/1.32)*smooth((1.047-x)/1.43)*smooth((x+3.31)/.9)
        ty-=(up?.078:.095)*walk+.18*near+.211*rear
        tz+=near*(up?.615:.534)-rear*.581
        r-=.885*rear
        t=Math.min(t+(up?.004:.01)*walk+.014*near+.044*rear,
          Math.asin(clamp((base+(up?2.581:2.79)-ty)/r,0,.95)))
        if(up&&nap){
          t=mix(t,.583,nap);ty-=.195*nap;tz-=1.159*nap
          r-=.983*nap;a+=.21*nap
        }
      }
    }else{
      const close=mode==='portrait'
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
      if(motion?.item?.key==='desk'){
        const phase=motion.age/motion.duration
        const leave=motion.kind==='leave'?phase:1-phase
        const floor=smooth((leave-.117)/.588)
        // 桌角在离座时高过视线，先从椅子敞开的这一侧看过去。
        a=mix(a,.134,floor);t=mix(t,.421,floor)
      }
      if(subject==='kitchen')ty+=.036
      // 给镜子和鱼缸旁边的站姿留出底部操作栏，近景仍然围绕眼睛构图。
      if(subject==='wardrobe'){
        tx+=.34;tz+=.065;ty+=close?.141:.053
        if(!close)r=3.965*Math.sqrt(wide)
      }
      if(subject==='reef'){
        tx+=close?.286:.381;tz+=.033;ty+=close?.178:.064
        if(close){a=-.227;t=.113;r=2.723*Math.sqrt(wide)}
        else r=4.084*Math.sqrt(wide)
      }
      const sheets=motion?.bedding
      if(sheets||subject==='bedphone'||subject==='sleep'){
        const turning=sheets?.turn??1
        const side=sheets?.dir===-1?-.538:.166
        a=mix(side,mix(front.bedphone[0],front.sleep[0],nap),turning)
        t=mix(.393,mix(front.bedphone[1],front.sleep[1],nap),turning)
        r=mix((close?2.627:4.047)*Math.sqrt(wide),r,turning)
        ty=mix(ty,base+(close?1.123:1.067),nap)
        tz=mix(tz,-2.258,nap)
        tx+=.119*(1-turning)
      }
      if(motion?.kind==='walk'){
        r=5.04*wide
        t=.397+.193*smooth((-z+.22)/1.37)
        if(floor===2)t+=.146
        if(floor===2&&motion.target.key==='nook'){
          // 入座前沿床边先绕至正面，跳上软榻时不再横穿灯罩。
          const turn=smooth((3.973-Math.hypot(x,z-1.908))/3.577)
          a=orbit(a,-2.846,turn);t+=.174*Math.sin(Math.PI*turn)
        }
      }else if(!motion&&!preset&&pan.lengthSq()<.001){
        ;[a,t]=unobstructed(life,areas?.[floor],a,t,r*zoom)
        if(Math.abs(a-life.current.yaw)>.58)faceToward=a-.147
      }
    }
    // 从冰箱和岛台之间经过时沿右侧看进去。登上脚凳后镜头再落到料理台正面。
    if(floor===1&&!stair&&mode!=='top'&&control<1){
      // 沿靠背去楼梯时从沙发短边看入。提早转向，避免来回急甩相机。
      if(motion?.kind==='walk'&&mode!=='room'){
        const short=(1-control)*smooth((.72-x)/2.493)*smooth((x+4.23)/1.361)
          *smooth((.973-z)/1.057)*smooth((z+1.687)/.951)
        a=orbit(a,-.928,short)
        t=mix(t,.583,short)
      }
      // 离开脚凳时相机先向过道横移。等鞋落地才避让，桌上的面板会挡住眼睛。
      const atBench=motion?.item?.key==='kitchen'
      const leaving=motion?.kind==='leave'
      const progress=atBench?motion.age/motion.duration:0
      const shift=atBench?(leaving?smooth(progress/.574):1-smooth((progress-.437)/.563)):1-smooth(y/.544)
      const aisle=smooth((-z-1.498)/.758)*smooth((.137-x)/1.174)*smooth((x+3.793)/1.291)*shift
      if(aisle>0){
        const wideShot=mode==='room'
        const weight=(wideShot?aisle*.793:aisle)*(1-control)
        tx=mix(tx,x,weight);ty=mix(ty,y+.769,weight);tz=mix(tz,z,weight)
        t=mix(t,wideShot?.593:.682,weight);a=orbit(a,wideShot?.83:.947,weight)
        r=mix(r,(wideShot?7.217:4.518)*Math.sqrt(wide),weight)
      }
    }
    if(floor===1&&!stair&&z< -1.72){
      const onto=outWeight(x,z)
      const walk=motion?.kind==='walk'
      const open=smooth((-z-4.19)/3.482)
      const view=smooth((-z-8.977)/4.64)*smooth((3.695-Math.abs(x-pier.x))/2.44)
      if(mode==='top'){
        tx=mix(tx,0,onto);tz=mix(tz,z*.892,onto);r=mix(r,15.76*wide,onto)
      }else if(mode==='room'){
        const turnToSea=smooth((-z-3.49)/5.264)
        const over=Math.sin(Math.PI*turnToSea)
        // 全景同时收进烟囱、码头和舷边小艇。把小艇留在底栏左侧。
        tx=mix(tx,mix(.38,-.765,turnToSea),onto)
        tz=mix(tz,mix(-4.193,-7.235,turnToSea),onto)
        ty=mix(ty,mix(2.023,1.124,turnToSea),onto)
        a=orbit(a,-2.532,turnToSea);t=mix(t,.358+.493*over,onto)
        r=mix(r,mix(13.71*wide,28.785*Math.max(1,1.385/camera.aspect),turnToSea),onto)
      }else if(onto>0){
        const k=mode==='portrait'&&!walk
        const porch=1-open,bench=motion?.item?.key==='swing'||(!motion&&key==='swing')
        // 往返栈桥都在同一侧跟拍。回屋时她面向镜头，不因目的地翻转两次。
        const along=bench?.648:k&&z> -11.1?life.current.yaw+.312:.212
        const look=k?0:view
        const aim=orbit(along,.052,look)
        a=orbit(a,orbit(aim,0,porch),onto)
        t=mix(t,mix(mix(bench?.151:k?.137:.297,-.061,look),.165,porch),onto)
        r=mix(r,(k?2.163:mix(4.436,6.773,look))*Math.sqrt(wide),onto)
        tx=mix(tx,mix(x,gate.x,porch*.75),onto)
        ty=mix(ty,y+(k?.806-.164*(life.sit||0):bench?.737:mix(.937,1.381,look)),onto)
        tz=mix(tz,z+.041,onto)
        if(mode==='portrait'){
          const turn=smooth((-z-9.52)/4.18)
          a=orbit(a,Math.PI+.027,turn);t=mix(t,.149,turn)
          // 她已朝岸上回头时从当前视线推近。默认海面机位此时只能看见背影。
          const q=life.replyTurn
          if(q&&q.mode!=='portrait')a=orbit(q.visitor,a,q.back?smooth(q.age/(q.duration+.083)):0)
          r=mix(r,2.277*Math.sqrt(wide),turn)
          ty=mix(ty,y+.743,turn)
        }
      }
    }
    // 她从栈桥或鱼缸回头时，跟拍镜头在换脚之后才慢慢靠近。
    // 用户选的全景、近景、平移、手动缩放和观察方向保持优先。
    if(life.replyTurn&&mode==='follow'){
      const q=life.replyTurn
      const hand=smooth((turnAngle+Math.abs(tilt)+pan.length()+Math.abs(zoom-1))/.364)
      const fade=motion?smooth(1-motion.age/motion.duration):1
      const wait=q.back?1-smooth(q.age/.781):smooth((q.age-.131)/.974)
      const focus=wait*fade*(1-hand)
      const shore=key==='balcony'
      tx=mix(tx,x+(shore?0:.158),focus)
      ty=mix(ty,y+(shore?.764:.712),focus)
      t=mix(t,shore?-.027:.127,focus)
      r=mix(r,(shore?3.9:3.43)*Math.sqrt(wide),focus)
    }
    const arrival=motion?.kind==='walk'&&motion.target.key==='album'
    if((readingOnPorch(life)||arrival)&&mode!=='room'&&mode!=='top'){
      const approach=arrival?smooth((3.145-Math.hypot(x-easyChair.x,z-easyChair.z))/2.391):1
      const close=mode==='portrait'
      t=mix(t,close?.102:.159,approach);a=orbit(a,close?-2.302:-2.077,approach)
      r=mix(r,(close?2.157:3.849)*Math.sqrt(wide),approach)
      tx=mix(tx,x,approach);ty=mix(ty,y+(close?.624:.704),approach);tz=mix(tz,z,approach)
    }
    if(toLanding){
      const range=Math.hypot(x-stairs.x,z-landing[floor][1])
      const approach=clamp((2.57-range)/2.32)
      const u=approach*approach*(3-2*approach)
      tx=mix(tx,x,u);ty=mix(ty,y+.69,u);tz=mix(tz,z,u)
      r=mix(r,3.67*wide,u);a=orbit(a,floor===1?-1.779:-1.083,u);t=mix(t,.142,u)
      // 从二楼朝平台转弯会先经过两根立柱，过柱后再收回楼梯侧面的机位。
      if(floor===2)t=Math.max(t,.904*smooth((2.84-range)/1.523)*smooth(range/.791))
    }
    if(!stair){
      // 绕过平台立柱后再回到用户镜头，离开楼梯时不要用两三帧转完一百多度。
      if(departure<1.623){
        departure+=dt
        const emerging=smooth(departure/1.623),up=floor===2
        tx=mix(x,tx,emerging);ty=mix(y+.696,ty,emerging);tz=mix(z,tz,emerging)
        a=orbit(up?-1.659:-1.779,a,emerging)
        t=mix(.171,t,emerging)+(up?.296:.107)*Math.sin(Math.PI*emerging)
        if(up)ty+=.211*Math.sin(Math.PI*emerging)
        r=mix(3.639*wide,r,emerging)
      }
      a+=turn;t+=tilt;r=clamp(r*zoom,1.457,z< -3.8?(mode==='room'?39:31):21)
      tx+=pan.x;tz+=pan.z
    }
    const manual=turnAngle+Math.abs(tilt)>.003
    if(!manual&&!stair&&pan.lengthSq()<.001&&zoom===1&&(mode==='follow'||mode==='room')){
      // 超宽小窗的横向操作栏占据更多画面高度，抬高画面里的脚尖。
      const compact=smooth((camera.aspect-1.86)/.43)
      ty-=compact*(mode==='room'?.154:.079)
      r*=1+.034*compact
    }
    const high=mode==='room'||mode==='top'
    if(!stair&&high&&pan.lengthSq()<.001&&(manual||Math.abs(zoom-1)>.006)){
      // 从室内建立镜头逐渐转成绕她观察。拉近时把旋转中心移进她身边。
      const rotation=Math.hypot(turnAngle,tilt),dolly=Math.max(0,1-zoom)
      const focus=smooth(dolly/.51)
      const amount=smooth(rotation/.379+dolly/.253)
      const reach=amount*(.491+.509*focus)
      tx=mix(tx,x,reach);tz=mix(tz,z-.457*nap,reach)
      ty=mix(ty,y+.771-.289*nap,reach)
      t=clamp(t,mode==='top'?.54:.043,1.496)
      t=mix(t,overlook(life,tx,ty,tz,a,r,t),amount)
    }
    if(!stair&&mode!=='room'&&mode!=='top'&&pan.lengthSq()<.001){
      const walking=motion?.kind==='walk'
      t=clamp(t,-.077,1.526)
      if(manual||walking){
        const center=manual?smooth(turnAngle/.687)*(1-nap):0
        if(manual){
          tx=mix(tx,x,center);ty=mix(ty,y+.747,center);tz=mix(tz,z,center)
        }
        // 卧姿下头靠枕头。绕到床头的那侧提前越过靠枕，避免钻进床头板。
        const fromBehind=smooth((.169-Math.cos(a))/1.01)
        const incline=mix(.458,1.068,fromBehind)
        let aim=manual&&!walking?clearPitch(floor,tx,ty,tz,a,r,t):clearPitch(floor,x,y+.774,z,a,r,t)
        if(walking&&motion.pathClock){
          // 阻尼相机需要一小段追赶时间。只预判俯角，人物停下或改口也不会把镜头带走。
          const ahead=walkPose(motion.pathClock,Math.min(motion.age+.426,motion.pathClock.duration)).p
          aim=Math.max(aim,clearPitch(floor,ahead[0],y+.774,ahead[1],a,r,t))
        }
        const target=mix(aim,Math.max(t,incline),nap)
        const fade=toLanding?smooth((2.134-Math.hypot(x-stairs.x,z-landing[floor][1]))/1.609):0
        const amount=walking?mix(.971-.511*fade,1,control):orbitClearance(subject,turn,tilt)
        const extra=manual?target:Math.min(1.184,target)
        t=mix(t,extra,amount)
        if(manual){
          if(z< -9.56){
            const show=smooth((-z-9.56)/1.982)*center
            t=mix(t,Math.max(t,.173),show)
            r=mix(r,Math.min(r,4.025*Math.sqrt(wide)*zoom),show)
          }
        }
      }
    }
    t=clamp(t,-.077,1.526)
    const k=first?1:1-Math.exp(-dt*(life.walk?8.5:6.9))
    pivot.lerp(v(tx,ty,tz),k)
    const pull=smooth(gesture/.178)
    const rate=13.3+18.7*pull
    yaw=azimuth(yaw,a,rate,1.497+6.322*pull,dt,first,true)
    pitch=elevation(pitch,t,rate,1.158+4.67*pull,dt,first)
    radius=dolly(radius,r,rate,(high?10.43:Math.max(2.978,radius*1.184))+13*pull,dt,first)
    gesture=Math.max(0,gesture-dt)
    first=false
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    camera.position.multiplyScalar(radius).add(pivot)
    camera.position.y=Math.max(camera.position.y,(stair?0:base)+.218)
    camera.lookAt(pivot);camera.updateMatrixWorld()
    if(high&&!stair&&!manual&&pan.lengthSq()<.001&&Math.abs(zoom-1)<.001){
      // 下楼离开侧视镜头时，俯视镜头的半径和转角尚未复位。限定她在画面内的
      // 位置，只平移取景框，不硬切方向，不覆盖用户的环绕、缩放或拖动操作。
      const point=shiftScreen.set(x,y+.654-.168*nap,z-.432*nap).applyMatrix4(camera.matrixWorldInverse)
      const half=-point.z*Math.tan(camera.fov*Math.PI/360)
      if(half>.001){
        const width=half*camera.aspect
        const dx=margin(point.x/width,.658)*width
        const dy=margin(point.y/half,point.y>0?.579:.447)*half
        if(dx||dy){
          shiftScreen.set(dx,dy,0).applyQuaternion(camera.quaternion)
          shiftScreen.y=Math.max(shiftScreen.y,base+.218-camera.position.y)
          pivot.add(shiftScreen);camera.position.add(shiftScreen)
          camera.updateMatrixWorld()
        }
      }
    }
  }
  return {camera,pivot,reset,rotate,move,scale,frame,get faceToward(){return faceToward},get mode(){return mode},get yaw(){return yaw},get radius(){return radius}}
}
function readingOnPorch(life){
  return (life.motion?.item?.key??(!life.motion&&life.key))==='album'
}
