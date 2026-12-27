import assert from 'node:assert/strict'
import test from 'node:test'
import {H,gate,bed,bedStep,bedside,garden,pier,known,activity,onDeck} from '../pet-client/loft-layout.mjs'
import {openFloor,direct,route,walkable} from '../pet-client/loft-path.mjs'
import {Life} from '../pet-client/loft-life.mjs'
import {bedMotion,bedTime,quiltPoint,quiltGrip} from '../pet-client/loft-bedtime.mjs'
import {hop,seatTime} from '../pet-client/loft-hop.mjs'
import {swingAt,swingPower,swayPoint} from '../pet-client/loft-terrace.mjs'
import {crosses} from '../pet-client/loft-sight.mjs'
import {createCamera} from '../pet-client/loft-camera.mjs'
import {picker} from '../pet-client/loft-stage.mjs'
import {swing,localXZ} from '../pet-client/loft-layout.mjs'
import {T,v,batch,block} from '../pet-client/loft-forms.mjs'
import {finPath,fishGaze} from '../pet-client/loft-reef.mjs'
import {sailingFrame,wakeCount} from '../pet-client/loft-sailing.mjs'
import {skiffAt,innerWidth} from '../pet-client/loft-skiff.mjs'
import {waterline} from '../pet-client/loft-coast.mjs'
import {directPlan} from '../pet-client/loft-plan.mjs'
import {typeLine,keystroke} from '../pet-client/loft-layout.mjs'
import {mixing,ladleLength,stirring} from '../pet-client/loft-baking.mjs'
import {PET_SCALE,turnFeet,FOOTSTEP,balance,foot} from '../pet-client/loft-stride.mjs'
import {walkPath,walkPose,pivotPose} from '../pet-client/loft-pace.mjs'
import {landing} from '../pet-client/loft-layout.mjs'
import {seatPressure} from '../pet-client/loft-textiles.mjs'
import {deskGaze} from '../pet-client/loft-study.mjs'
import {createEmotions} from '../pet-client/loft-emotion.mjs'
import {handCues} from '../pet-client/loft-manners.mjs'
import {mouthful} from '../pet-client/loft-tableware.mjs'
import {fitGlass} from '../pet-client/loft-vanity.mjs'

const almost=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<e,a+' 与 '+b+' 距离过大')
const lifeAt=initial=>new Life({initial,auto:false,random:()=>.31})

test('穿衣镜仅渲染可见镜面，四角和身影都在反射纹理内，侧身和近裁面不跳动',()=>{
  for(const aspect of [.8,1.33,1.778,2.4])for(const x of [-2.5,-.65,0,.47,1.26,2.65]){
    const camera=new T.PerspectiveCamera(40,aspect,.046,60),p=camera.projectionMatrix
    const saved=p.elements.slice()
    const mv=new T.Matrix4().makeRotationY(.35*x).setPosition(x,.142,-3.4)
    const fitted=fitGlass(p,mv,.529,.956,new T.Matrix4())
    assert.deepEqual(saved,p.elements)
    assert.ok(fitted.elements.every(Number.isFinite))
    if(!x)assert.ok(fitted.elements[0]>p.elements[0]*1.76)
    for(let i=-8;i<=8;i++)for(let j=-10;j<=10;j++){
      const pt=v(.529*i/8,.956*j/10,0).applyMatrix4(mv)
      pt.x=-pt.x
      const a=pt.clone().applyMatrix4(p),b=pt.applyMatrix4(fitted)
      if(Math.abs(a.x)<=1&&Math.abs(a.y)<=1)assert.ok(Math.abs(b.x)<1&&Math.abs(b.y)<1)
      almost(a.z,b.z,1e-8)
    }
    mv.setPosition(0,0,0)
    assert.deepEqual(fitGlass(p,mv,.529,.956,new T.Matrix4()).elements,saved)
  }
})

test('批量搭建的圆角构件保留原有材质边界，重复尺寸的部件可以独立修改',()=>{
  for(const d of [1,2,3,5]){
    const g=new T.Group()
    const first=block(g,0xffdead,.1,.2,.3,.35,.1,.244,.027,d)
    const second=block(g,0xffdead,.9,.7,.2,.35,.1,.244,.027,d)
    first.rotation.set(.2,-.432,.071)
    first.geometry.scale(.85,.92,1.4)
    const raw=new T.RoundedBoxGeometry(.35,.1,.244,d,.027)
    assert.deepEqual(second.geometry.attributes.position.array,raw.attributes.position.array)
    const expected=new T.Group()
    for(const src of [first,second]){
      const shape=T.mergeVertices(src.geometry)
      const m=new T.Mesh(shape,src.material)
      m.position.copy(src.position);m.rotation.copy(src.rotation)
      m.castShadow=src.castShadow;m.receiveShadow=src.receiveShadow
      expected.add(m)
    }
    batch(g);batch(expected)
    assert.equal(g.children.length,1)
    const a=g.children[0].geometry,b=expected.children[0].geometry
    assert.deepEqual(a.index.array,b.index.array)
    for(const k of ['position','normal','uv','color'])assert.deepEqual(a.attributes[k].array,b.attributes[k].array)
  }
})

test('回头应答先换脚再回到原朝向，镜头转动不改变已选方向，鱼缸旁给尾鳍留空间',()=>{
  const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
  for(const initial of ['reef','balcony'])for(const target of [-.738,.081,2.91,-2.61]){
    const l=lifeAt(initial),home=l.yaw,[x,z]=l.pos
    l.faceVisitor(target)
    const p=l.replyTurn
    for(let i=0;i<630;i++){
      if(i<241)l.faceVisitor(target+Math.sin(i*.026))
      const a=l.yaw
      l.tick(1/120)
      assert.ok(Math.abs(delta(a,l.yaw))<.052)
      assert.deepEqual(l.pos,[x,z])
      if(i===211){
        almost(l.yaw,home+p.delta)
        almost(l.replyTurn.visitor,target)
        assert.ok(Math.abs(delta(l.yaw,target))<=Math.abs(delta(home,target))+1e-6)
      }
      if(initial==='reef')assert.ok(Math.abs(delta(home,l.yaw))<1.56)
      if(l.options().pace?.turn){
        const feet=turnFeet(l.options().pace.turn).feet
        assert.ok(feet.every(f=>Number.isFinite(f.thigh+f.knee+f.yaw)))
        assert.ok(feet.some(f=>Math.abs(f.lift)<1e-6))
      }
    }
    almost(l.yaw,home)
    assert.equal(l.replyTurn,null)
    assert.equal(l.key,initial)
  }
  for(const initial of ['sleep','sofa','desk','swing','nook']){
    const l=lifeAt(initial)
    l.faceVisitor(.234)
    assert.equal(l.replyTurn,null)
  }
})

test('换脚中改口，脚落稳后继续去目标点，没有多转半圈或退回原位',()=>{
  for(const initial of ['balcony','reef'])for(let i=0;i<32;i++){
    const l=lifeAt(initial)
    l.faceVisitor(initial==='balcony'?.062:-.73)
    l.tick(i/11)
    const y=l.yaw
    assert.ok(l.issue('doorway'))
    assert.equal(l.phase,'release')
    almost(y,l.yaw)
    let frames=0
    while(l.phase==='release'&&frames++<130){
      const a=l.yaw
      l.tick(1/120)
      assert.ok(Math.abs(Math.atan2(Math.sin(l.yaw-a),Math.cos(l.yaw-a)))<.052)
    }
    assert.ok(frames<=120)
    assert.equal(l.replyTurn,null)
    assert.equal(l.phase,'walk')
    l.tick(51)
    assert.equal(l.key,'doorway')
  }
})

test('看海回头时跟拍略微推近，用户的全景、俯视和近景不被接管',()=>{
  for(const mode of ['follow','room','portrait','top']){
    const l=lifeAt('balcony'),r=createCamera()
    r.camera.aspect=16/9;r.reset(mode,true);r.frame(l,.01)
    const radius=r.radius
    for(let i=0;i<360;i++){
      if(i<120)l.faceVisitor(.052)
      l.tick(1/60);r.frame(l,1/60)
      if(i===110){
        if(mode==='follow')assert.ok(r.radius>3.81&&r.radius<4.04)
        else almost(r.radius,radius)
      }
    }
    almost(r.radius,radius,.0002)
  }
})

test('从海边回屋有明确家具时直接抵达，不在推拉门旁停留一轮',()=>{
  for(const phrase of ['先坐秋千，再去海边，最后回屋喝茶','先去坐秋千，再去海边看风景，然后回屋喝茶','先去花园荡秋千，再到栈桥上吹吹海风，最后回到客厅喝杯茶']){
    assert.deepEqual(directPlan(phrase)?.steps.map(s=>s.key),['swing','balcony','drink'])
  }
  assert.deepEqual(directPlan('先去海边，再坐秋千，最后回客厅')?.steps.map(s=>s.key),['balcony','swing','doorway'])
  for(const line of ['先到外面去坐秋千，再去海边吹吹风，最后回家睡觉','先出去荡秋千，再带我去看海，最后回去睡觉觉吧']){
    assert.deepEqual(directPlan(line)?.steps.map(s=>s.key),['swing','balcony','sleep'])
  }
  for(const line of ['我回去睡觉','回家','我要去海边吹吹风','你上次带我去看海','我不想出去荡秋千'])assert.equal(directPlan(line),null)
  for(const line of ['我回屋喝茶','不要回屋喝茶','回屋喝茶了吗','刚才去海边看风景','你想去海边看风景吗'])assert.equal(directPlan(line),null)
})

test('米饭从碗里夹起，送到嘴边时收拢，退筷后咀嚼，转到其他动作不会空嚼',()=>{
  for(const power of [0,.28,1]){
    let prev=mouthful(0,power)
    for(let i=1;i<=450;i++){
      const next=mouthful(i/120,power)
      for(const k of Object.keys(next)){
        assert.ok(next[k]>=0&&next[k]<=power)
        assert.ok(Math.abs(next[k]-prev[k])<.069,k)
      }
      if(next.chew>0)assert.equal(next.scoop,0)
      prev=next
    }
    assert.deepEqual(prev,mouthful(0,power))
  }
  assert.equal(mouthful(.56).scoop,1)
  assert.equal(mouthful(1.55).scoop,0)
  assert.equal(mouthful(1.55).bite,1)
  assert.equal(mouthful(2.87).full,1)
})

test('轻拖一像素从原机位平滑起步，完整环绕回到原构图，餐桌和床边不跳成顶视图',()=>{
  for(const mode of ['follow','portrait','room','top'])for(const k of Object.keys(known)){
    const life=lifeAt(k),rig=createCamera()
    rig.camera.aspect=1.778
    const pose=(x,y)=>{
      rig.reset(mode,true);rig.rotate(x,y);rig.frame(life,1/60)
      return rig.camera.quaternion.clone()
    }
    const q=pose(0,0)
    for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]])assert.ok(pose(x,y).angleTo(q)<.017,k+' '+mode)
    assert.ok(pose(400*Math.PI,0).angleTo(q)<.0001,k+' '+mode)
  }
})

test('空手时手势稍晚跟上神态，起身前平滑收手，拿杯、翻书和睡眠时不抢占双手',()=>{
  for(const fps of [30,60,120]){
    const dt=1/fps
    for(const [key,channel] of Object.entries({shy:'shy',think:'ponder',wink:'cheek',laugh:'giggle',love:'heart',proud:'proud',sad:'together',wonder:'astonish',puff:'puff',stars:'bright'})){
      const e=createEmotions(),gesture=handCues()
      assert.equal(e.play(key),true)
      const tick=(action='sofa',state={})=>{
        e.frame(dt,action,state)
        return gesture(dt,action,state,e.active,e.at,e.weight)
      }
      const c=tick()
      assert.equal(c[channel],0)
      for(let i=1;i<fps;i++)tick()
      assert.ok(c[channel]>.99&&c.swingFeet>.98,key)
      const busy=()=>tick('sofa',{busy:true})
      busy()
      assert.ok(c[channel]>.94&&c[channel]<1)
      for(let i=1;i<fps*.2;i++)busy()
      assert.ok(c[channel]>.13&&c[channel]<.35)
      for(let i=0;i<fps*.13;i++)busy()
      assert.ok(Object.values(c).every(x=>x===0))
      for(const action of ['drink','cube','album','bedphone','dine','desk','kitchen','nook','walk','sleep']){
        tick(action)
        assert.ok(Object.values(c).every(x=>x===0),action)
      }
      assert.equal(e.manual,'auto')
    }
  }
})

test('上楼轻轻回头，上床收被打哈欠，醒来回神，用户选择表情优先',()=>{
  const eye=createEmotions()
  const observe=(action,x)=>{for(let n=0;n<42;n++)eye.frame(1/60,action,x)}
  for(const ascending of [true,false]){
    const x={climbing:true,ascending,flight:.474}
    observe('walk',x)
    const face=eye.frame(.016,'walk',x)
    assert.equal(eye.active,'smile')
    assert.ok(ascending?face.look>.43:face.look<-.43)
  }
  const sheets={sleeping:true,t:3.89,dir:1,device:0}
  observe('bedphone',{sheets})
  const face=eye.frame(.016,'bedphone',{sheets})
  assert.ok(face.close>.94&&face.round>.78&&face.pitch<-.07)
  sheets.dir=-1
  observe('bedphone',{sheets})
  assert.ok(face.grin>.52&&face.close<.02)
  eye.play('love')
  observe('bedphone',{sheets})
  assert.equal(eye.active,'love')
  observe('sleep',{nap:1})
  assert.equal(eye.active,'auto')
})

test('行走的转角避开家具与墙，起步有加速、停步制动，大幅度转向先换脚',()=>{
  const hz=60
  for(const src of Object.keys(known))for(const dst of Object.keys(known)){
    const first=activity(src),last=activity(dst)
    const floor=first.floor,a=first.anchor
    const cross=last.floor!==floor,b=cross?landing[floor]:last.anchor
    const face=cross?(floor===1?Math.PI:0):last.yaw
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.001)continue
    const track=walkPath(floor,a,first.yaw,route(floor,a,b),face)
    assert.ok(track.duration>0&&track.duration<28)
    let old=walkPose(track,0),speed=0
    for(let i=1;i<=Math.ceil(track.duration*hz);i++){
      const s=walkPose(track,i/hz),delta=s.yaw-old.yaw
      const rate=Math.atan2(Math.sin(delta),Math.cos(delta))*hz
      const v=Math.hypot(s.p[0]-old.p[0],s.p[1]-old.p[1])*hz
      assert.ok(openFloor(floor,...s.p))
      assert.ok(Math.abs(rate)<6.93)
      assert.ok(v<1.231&&Math.abs(v-speed)*hz<4.4)
      old=s;speed=v
    }
    almost(old.p[0],b[0]);almost(old.p[1],b[1])
    almost(old.walk,0)
    almost(Math.cos(old.yaw-face),1)
  }
})

test('原地掉头时支撑脚留在原处，鞋尖摆动不超过膝关节的活动范围',()=>{
  for(const angle of [-Math.PI,-1.7,-.47,.451,1.661,2.672,Math.PI]){
    const planted=[null,null]
    for(let i=0;i<=300;i++){
      const turn=pivotPose(angle,i/300),stance=turnFeet(turn)
      for(const [j,p] of stance.feet.entries()){
        const s=j?1:-1
        assert.ok(p.knee>.001&&p.knee<1.45)
        const h=.257*Math.cos(p.thigh)+.22*Math.cos(p.thigh+p.knee)
        const z=-.257*Math.sin(p.thigh)-.22*Math.sin(p.thigh+p.knee)
        const x=turn.shift+.124*s+h*Math.sin(p.sway)
        almost(stance.y+.004-h*Math.cos(p.sway),.1055+p.lift)
        if(p.lift>0){planted[j]=null;continue}
        const fixed=[x*Math.cos(turn.yaw)+z*Math.sin(turn.yaw),-x*Math.sin(turn.yaw)+z*Math.cos(turn.yaw)]
        if(planted[j])assert.ok(Math.hypot(fixed[0]-planted[j][0],fixed[1]-planted[j][1])<.0001)
        else planted[j]=fixed
      }
    }
  }
})

test('平地抬脚和落脚前后，鞋尖纵向速度连续',()=>{
  function at(u){
    const phase=Math.PI*u,hip=balance(phase),pose=foot(phase,1,hip)
    const a=pose.thigh,b=a+pose.knee
    return (-.257*Math.sin(a)-.22*Math.sin(b)-.124*Math.sin(hip.turn))*PET_SCALE+u*FOOTSTEP
  }
  for(const edge of [0,1,2]){
    for(const dt of [-.0001,.0001])assert.ok(Math.abs(at(edge+dt)-at(edge))<2e-8)
  }
})

test('小艇随水面上下浮动，舷边避开木桩，船头不撞岸',()=>{
  for(let i=0;i<9600;i++){
    const t=i/37, {x,y,z,turn,pitch,roll}=skiffAt(t)
    const swell=.022*Math.sin(x*1.56-z*2.4+t*1.44)+.016*Math.sin(x*.73+z*1.56+t*1.04)
    almost(y,waterline+swell,1e-7)
    assert.ok(Math.abs(roll)<.07&&Math.abs(pitch)<.02)
    assert.ok(x+.71+1.746*Math.abs(Math.sin(turn))+.043<pier.x-pier.half-.063)
    assert.ok(z+1.749+.74*Math.abs(Math.sin(turn))<garden.edge-.443)
  }
  for(const z of [-1,-.3,0,.34,1]){
    assert.ok(innerWidth(z,0)>.19)
    assert.ok(innerWidth(z,.321)>innerWidth(z,0))
  }
})

test('从栈桥看全景时小鲸风向标、船首和花园端点在画内',()=>{
  const rig=createCamera(),l=lifeAt('balcony')
  for(const ratio of [1.22,1.45,1.61,16/9,2.34]){
    rig.camera.aspect=ratio;rig.camera.updateProjectionMatrix()
    rig.reset('room',true);rig.frame(l,1/60)
    for(const point of [[0,8.76,-2.954],[-3.912,8.051,1.75],[-1.621,-1.842,-16.243],
      [-6.47,-1.82,garden.edge],[6.74,0,garden.edge],[l.x,l.y+.65,l.z]]){
      const p=v(...point).project(rig.camera)
      assert.ok(Math.abs(p.x)<.981&&Math.abs(p.y)<.978&&p.z<1,ratio+' '+point+' '+p.toArray())
    }
  }
})

test('书桌的每一个字都与一次真实落键对应，入座及挥手时停笔',()=>{
  for(let line=0;line<4;line++){
    const start=line*3.3
    let previous=0
    for(let i=0;i<3300;i++){
      const time=start+i/1000
      const beat=typeLine(time)
      assert.equal(beat.line,line)
      if(beat.count!==previous){
        assert.equal(beat.count,previous+1)
        assert.ok([-1,1].some(s=>keystroke(time,s).depth>.00339))
        previous=beat.count
      }
    }
    assert.equal(previous,13)
  }
  const l=lifeAt('play')
  l.issue('desk')
  for(let n=0;l.motion&&n<1800;n++)l.tick(1/60)
  assert.equal(l.key,'desk')
  l.tick(.45)
  assert.equal(l.options().deskAge,0)
  l.tick(.33)
  const before=l.options().deskAge
  almost(before,.29,.02)
  l.greet()
  l.tick(1.93)
  assert.equal(l.options().deskAge,before)
  l.tick(.81)
  almost(l.options().deskAge,before+.64,.038)
  const state={hold:1,greeting:0}
  for(const yaw of [-.96,.98]){
    deskGaze(state,6.21,yaw)
    assert.ok(Math.abs(state.look)>.57&&state.look*yaw>0)
    deskGaze(state,6.6,yaw)
    assert.ok(Math.abs(state.look)<.11)
  }
})

test('木匙尖始终在面糊内，另一只手扶碗，勺柄定长',()=>{
  for(let frame=0;frame<=2400;frame++){
    const {tip,grip,other}=stirring(frame/90)
    almost(tip.distanceTo(grip),ladleLength*PET_SCALE)
    assert.ok(mixing.y-tip.y>.009&&mixing.y-tip.y<.018)
    const radius=p=>Math.hypot(p.x-mixing.x,p.z-mixing.z)
    assert.ok(radius(tip)+.033<mixing.radius)
    const path=tip.clone().lerp(grip,(mixing.top-tip.y)/(grip.y-tip.y))
    assert.ok(radius(path)+.021<mixing.radius)
    almost(radius(other),mixing.radius,.002)
  }
})

test('沙发中间坐垫按落座比例下沉，离开或走过高层时复位',()=>{
  const {x,y,z}=lifeAt('drink')
  for(const w of [0,.15,.5,.98,1])almost(seatPressure(x,y,z,w),w)
  assert.equal(seatPressure(x+.4,y,z,1),0)
  assert.equal(seatPressure(x,H+y,z,1),0)
  assert.equal(seatPressure(x,y+.59,z,1),0)
})

test('帆船朝向与潮汐跟随航道变化，不同周期间的船体包围圆不相交',()=>{
  const extent=[]
  for(let i=0;i<wakeCount;i++){
    const sweep=[]
    for(let n=0;n<=640;n++){
      const t=n/4
      const a=sailingFrame(i,t),b=sailingFrame(i,t+.002)
      const dx=b.X-a.X,dz=b.Z-a.Z
      assert.ok(dx*Math.sin(a.turn)+dz*Math.cos(a.turn)>0)
      assert.ok(Math.abs(dx*Math.cos(a.turn)-dz*Math.sin(a.turn))<.000001)
      assert.ok(Math.abs(a.lift)<=.038001&&Math.abs(a.roll)<=.082001)
      if(n%5===0)sweep.push(a)
    }
    for(const path of extent)for(const a of sweep)for(const b of path){
      assert.ok(Math.hypot(a.X-b.X,a.Z-b.Z)>2.036*(a.size+b.size)+.175)
    }
    extent.push(sweep)
  }
})

test('水族箱和窗台共用家具的寻路、语句识别、释放和停留规则',()=>{
  for(const line of ['上楼去看小鱼','去看看金鱼','去水族箱那儿','到鱼缸旁边','去二楼看一看热带鱼','看一下海水缸']){
    assert.deepEqual(directPlan(line),{mode:'set',steps:[{key:'reef'}]})
  }
  for(const line of ['小鱼好可爱','你想看小鱼吗','我去看鱼缸'])assert.equal(directPlan(line),null)
  const plan=directPlan('去阁楼看小鱼再去窗边看书然后去睡觉觉吧')
  assert.deepEqual(plan.steps.map(a=>a.key),['reef','nook','sleep'])
  assert.equal(openFloor(2,5.18,2.32),false)
  assert.equal(openFloor(2,.35,3.193),false)
  const l=lifeAt('nook')
  l.issue('reef')
  for(let i=0;l.motion&&i<2000;i++)l.tick(.017)
  assert.equal(l.key,'reef')
  l.tick(.72);almost(l.options().hold,1)
  l.issue('wardrobe')
  assert.equal(l.phase,'release')
  l.tick(.18);almost(l.options().hold,.5)
})
test('海水缸的鱼体中心在水下连续游动，转头跟随主鱼，收势与手动挥手互不抢占',()=>{
  for(let j=0;j<=1440;j++){
    const t=j/24
    for(let i=0;i<7;i++){
      const p=finPath(t,i),q=finPath(t+.001,i)
      assert.ok(Math.abs(p.x)<.84&&p.y>.93&&p.y<1.612&&Math.abs(p.z)<.263)
      assert.ok((q.x-p.x)*Math.cos(p.yaw)-(q.z-p.z)*Math.sin(p.yaw)>0)
    }
    const extra={hold:1}
    fishGaze(extra,t,t)
    assert.ok(Math.abs(extra.look)<.49&&Math.abs(extra.pitch)<.42&&Math.abs(extra.eyes)<2.8)
  }
  const silent={hold:0}
  fishGaze(silent,9,2.937)
  almost(silent.greeting,0);almost(silent.look,0);almost(silent.pitch,0)
  const manual={hold:1,greet:true,waveTime:.391}
  fishGaze(manual,9,2.937)
  almost(manual.waveTime,.391)
})

test('海岸线、围栏、墙体与推拉门的连续判定和落点一致',()=>{
  assert.ok(direct(1,[gate.x,gate.z+1.164],[pier.x,pier.end+.449]))
  for(const s of [-1,1]){
    const x=gate.x+s*1.372
    assert.equal(direct(1,[x,gate.z+.98],[x,gate.z-1.33]),false)
    assert.equal(openFloor(1,pier.x+s*(pier.half-.04),pier.end+.848),false)
    assert.equal(openFloor(1,s*(garden.half+.55),garden.edge+.6),false)
    assert.equal(onDeck(2,gate.x,gate.z-.2),false)
    const point=walkable(1,gate.x+s*6,pier.end-12)
    assert.ok(openFloor(1,...point)&&onDeck(1,...point))
  }
  for(const key of ['album','swing','balcony']){
    const start=activity('doorway').anchor,target=activity(key).anchor
    assert.ok(onDeck(1,...activity(key).spot))
    const path=route(1,start,target)
    assert.deepEqual(path.at(-1),target)
    let p=start,passed=0
    for(const next of path){
      assert.ok(direct(1,p,next))
      if((p[1]-gate.z)*(next[1]-gate.z)<=0){
        const u=(gate.z-p[1])/(next[1]-p[1])
        const x=p[0]+u*(next[0]-p[0])
        assert.ok(Math.abs(x-gate.x)<gate.w/2-.27)
        passed++
      }
      p=next
    }
    assert.equal(passed,1)
  }
})
test('秋千的座位和乘客走同一条圆弧，换目标时收住摆幅',()=>{
  const l=lifeAt('swing')
  almost(swingPower(l),0)
  let sweep=0
  for(let i=0;i<400;i++){
    l.tick(.024)
    const [x,y,z]=swayPoint(swingAt(l))
    almost(Math.hypot(x,1.736-y,z),1.736)
    sweep=Math.max(sweep,Math.abs(x))
  }
  assert.ok(sweep>.21&&sweep<.311)
  l.issue('album')
  l.tick(.443);almost(swingAt(l),0)
  l.tick(30)
  assert.equal(l.key,'album');almost(swingAt(l),0)
})
test('床边踏凳和床垫属于实际障碍，脚下路线只到床侧，双手先支撑再掖被子',()=>{
  assert.equal(openFloor(2,bedStep.x,bedStep.z),false)
  assert.equal(openFloor(2,bed.x,bed.z),false)
  assert.ok(openFloor(2,...bedside))
  for(const key of ['bedphone','sleep']){
    const item={...known[key],key},duration=bedTime(key)
    for(const enter of [true,false]){
      let prev,stage=new Set()
      for(let j=0;j<=1200;j++){
        const a=bedMotion(item,enter,j*duration/1200,1.136)
        const k=a.bedding
        for(const v of Object.values(a).filter(v=>typeof v==='number'))assert.ok(Number.isFinite(v))
        for(const w of [a.sit,a.nap,k.lap,k.cover,k.open,k.knee,k.tug,k.grip])assert.ok(w>=-1e-8&&w<=1.000001)
        assert.ok(k.lap+k.cover+k.open<=1.00001)
        if(k.hop===1&&Math.abs(a.y-bedStep.h)<.01)stage.add('step')
        if(k.hand>.9)stage.add('hand')
        if(k.knee>.94)stage.add('knee')
        if(k.sideSeat>.94)stage.add('edge')
        if(k.grip>.95)stage.add('tuck')
        if(a.nap>.95)stage.add('sleep')
        if(prev){
          assert.ok(Math.hypot(a.x-prev.x,a.y-prev.y,a.z-prev.z)<.022)
          assert.ok(Math.abs(a.yaw-prev.yaw)<.062)
          assert.ok(Math.abs(a.nap-prev.nap)<.013)
        }
        prev=a
      }
      for(const name of ['step','knee','tuck',enter?'hand':'edge'])assert.ok(stage.has(name),name)
      assert.equal(stage.has('sleep'),key==='sleep')
      almost(prev.x,enter?item.spot[0]:bedside[0])
      almost(prev.z,enter?item.spot[1]:bedside[1])
      almost(prev.y,enter?item.base:0)
    }
  }
})
test('掀起被沿的两只手和被面混合相位一致，坐卧过渡中不跳点',()=>{
  for(const enter of [true,false])for(const side of [-1,1]){
    const item={...known.sleep,key:'sleep'},x=item.spot[0]+.157*side,u=.5+(x-bed.x)/3.304
    let prev
    for(let i=0;i<=1350;i++){
      const s=bedMotion(item,enter,bedTime('sleep')*i/1350,.5).bedding
      const p=quiltGrip(s,x,.392)
      const flat=quiltPoint(u,.005)
      let z=flat[2],y=flat[1]
      for(const k of ['open','lap','cover','tug','breath']){
        const q=quiltPoint(u,.005,k),weight=k==='breath'?.392*s.cover:s[k]
        y+=(q[1]-flat[1])*weight
        z+=(q[2]-flat[2])*weight
      }
      almost(x,p[0]);almost(z,p[2])
      assert.ok(p[1]-y>.011&&p[1]-y<.033)
      if(prev)assert.ok(Math.hypot(p[1]-prev[1],p[2]-prev[2])<.008)
      prev=p
    }
  }
})
test('七个落点先蓄力再起跳，越过座面后吸震，离开沿原空间弧线返回',()=>{
  for(const key of ['sofa','dine','desk','kitchen','swing','album','nook']){
    const item={...known[key],key}
    let prev,peak=0,tuck=0,dip=0,look=0,bounce=0
    for(let i=0;i<=1200;i++){
      const t=i/1200,k=hop(item,t,true),back=hop(item,1-t,false)
      for(const j of ['x','y','z','sit','slide','armLift','air'])almost(k[j],back[j])
      for(const w of Object.values(k))assert.ok(Number.isFinite(w))
      assert.ok(k.y>=0&&k.slide<=.204)
      if(i===0){almost(k.x,item.anchor[0]);almost(k.z,item.anchor[1]);almost(k.y,0)}
      if(prev){
        const speed=Math.hypot(k.x-prev.x,k.y-prev.y,k.z-prev.z)*1200/seatTime
        assert.ok(speed<3.8)
        assert.ok(i>=200||speed===0)
      }
      if(t<.2)dip=Math.max(dip,k.crouch)
      if(t>.77)bounce=Math.max(bounce,k.land)
      peak=Math.max(peak,k.y);tuck=Math.max(tuck,k.tuck);look=Math.max(look,Math.abs(k.look))
      prev=k
    }
    assert.ok(peak>item.base+.11&&peak<.72&&dip>.92&&tuck>.57&&look>.62&&bounce>.96)
    almost(prev.x,item.spot[0]);almost(prev.z,item.spot[1]);almost(prev.y,item.base)
    almost(prev.sit,item.stand?0:1);almost(prev.air,0)
  }
})
test('在被窝里收起手机后就寝，醒来不下床。途中停下、改口也能顺利回到地面',()=>{
  for(const fps of [17,30,60,144]){
    const l=lifeAt('bedphone')
    for(const goal of ['sleep','bedphone']){
      assert.ok(l.issue(goal))
      while(l.motion){
        l.tick(1/fps)
        const s=l.options().sheets
        assert.ok(l.y>H+.514&&l.x>.29&&l.z< -1.78)
        almost(s.lap+s.cover,1)
      }
      assert.equal(l.key,goal)
    }
    l.issue('sleep');l.tick(.63);l.issue('doorway')
    l.tick(55)
    assert.equal(l.key,'doorway');assert.equal(l.floor,1)
    assert.equal(l.options().sheets,null)
  }
})
test('软座与双手交接的是同一部手机，收好以后才拉被子，起身前不带走它',()=>{
  for(const initial of ['bedphone','sleep','upstairs'])for(const goal of ['bedphone','sleep','upstairs']){
    if((initial==='bedphone')===(goal==='bedphone'))continue
    const l=lifeAt(initial)
    let prev=l.options().sheets?.device||0,carry=0
    l.issue(goal)
    for(let i=0;i<3000&&l.motion;i++){
      l.tick(1/90)
      const state=l.options(),b=state.sheets
      const device=b?.device||0
      assert.ok(Math.abs(device-prev)<.012)
      assert.ok(goal==='bedphone'?device>=prev-1e-9:device<=prev+1e-9)
      if(device>0){
        assert.equal(l.pose,'bedphone')
        almost(l.x,known.bedphone.spot[0]);almost(l.z,known.bedphone.spot[1])
        almost(l.y,H+known.bedphone.base);almost(l.nap,0);almost(b.lap,1);almost(b.grip||0,0)
      }
      if(device>.01&&device<.99)carry++
      prev=device
    }
    assert.equal(l.key,goal)
    assert.equal(prev,goal==='bedphone'?1:0)
    assert.ok(carry>90)
  }
})
test('视线穿过真实近侧物件才剖开，转到后面恢复',()=>{
  const a={x:0,y:1,z:0},b={x:0,y:1,z:3},origin={x:0,z:1,angle:.2}
  assert.ok(crosses(a,b,origin,0,1,0,.74,.98,.77))
  assert.ok(!crosses(a,b,origin,0,1,-3,.74,.98,.77))
  assert.ok(!crosses(a,b,origin,0,3,0,.74,.98,.77))
})
test('贴近床角、餐桌和花箱的低视角能看到人物。全景手动环绕不丢掉观察对象',()=>{
  const rig=createCamera(),dt=1/60
  rig.camera.aspect=1.671;rig.camera.updateProjectionMatrix()
  for(const [k,mode,i,minY] of [
    ['drink','follow',20,1.13],['bedphone','follow',5,H+1.282],
    ['doorway','follow',11,.911],['upstairs','portrait',1,H+.954],['sleep','portrait',13,H+2.37],
  ]){
    const l=lifeAt(k)
    rig.reset(mode,true);rig.rotate((i-1)*Math.PI*400/24,-158);rig.scale(258);rig.frame(l,dt)
    assert.ok(rig.camera.position.y>minY,k+' 的镜头过低 '+rig.camera.position.y)
  }
  const head=v()
  for(const k of Object.keys(known)){
    const l=lifeAt(k)
    for(const mode of ['room','top'])for(let i=1;i<24;i++){
      rig.reset(mode,true);rig.rotate(i*Math.PI*400/24,-158);rig.frame(l,dt)
      head.set(l.x,l.y+.816-.33*l.nap,l.z-.49*l.nap).project(rig.camera)
      assert.ok(Math.abs(head.x)<.96&&Math.abs(head.y)<.96,k+' '+i+' 失去观察对象')
    }
  }
})
test('秋千、书桌椅和露台上能直接捏住角色，点空座和松手仍选中家具',()=>{
  for(const k of ['swing','desk','album'])for(const mode of ['follow','room','portrait','top']){
    const l=lifeAt(k),rig=createCamera(),head=new T.Group()
    head.position.set(l.x,l.y+.711,l.z)
    rig.camera.aspect=1.78;rig.camera.updateProjectionMatrix()
    rig.reset(mode,true);rig.frame(l,.03)
    const picking=picker(rig.camera,l,{head},{hits:new Map()})
    const hit=(pt,skip=false)=>{
      const p=pt.clone().project(rig.camera)
      return picking.intersect((p.x+1)/2,(1-p.y)/2,skip)?.id
    }
    assert.equal(hit(head.position),'pet',k+' '+mode)
    assert.equal(hit(v(l.x,l.y+.425,l.z)),'pet')
    assert.equal(hit(head.position,true),k==='album'&&mode==='top'?'doorway':k)
    if(k==='swing'){
      const [x,z]=localXZ(swing,.91,0)
      assert.equal(hit(v(x,1.224,z)),'swing')
    }
  }
})
test('窄窗口压低近景后，窗榻和水族箱两侧的镜头都越过床尾被沿',()=>{
  const rig=createCamera()
  for(const [k,i] of [['reef',7],['nook',1]])for(const aspect of [.84,1,1.2,1.33]){
    const l=lifeAt(k)
    rig.camera.aspect=aspect;rig.camera.updateProjectionMatrix()
    for(const delta of [-.13,0,.13]){
      rig.reset('portrait',true)
      rig.rotate((i+delta)*Math.PI*400/24,-158);rig.scale(258)
      rig.frame(l,.03)
      const lens=rig.camera.position
      assert.ok(lens.y>H+1.07,k+' 低机位靠近床尾 '+aspect+' '+lens.y)
      const head=v(l.x,l.y+.742,l.z).project(rig.camera)
      assert.ok(Math.abs(head.x)<.35&&Math.abs(head.y)<.49)
    }
  }
})
test('楼梯、推拉门和床边跟拍在不同帧率连续，不因遮挡突然翻转',()=>{
  for(const mode of ['follow','portrait'])for(const hz of [30,60]){
    const l=lifeAt('drink'),rig=createCamera(),dt=1/hz,q=rig.camera.quaternion
    rig.camera.aspect=1.7;rig.camera.updateProjectionMatrix()
    rig.reset(mode,true);rig.frame(l,dt)
    const previous=q.clone(),head=v()
    for(const k of ['album','swing','balcony','sleep','bedphone','kitchen','desk']){
      l.issue(k)
      for(let j=0;j<60*hz&&(l.motion||l.age<.45);j++){
        l.tick(dt);rig.frame(l,dt)
        const rate=q.angleTo(previous)/dt
        assert.ok(rate<2.02,k+' 每秒 '+rate+' 弧度')
        previous.copy(q)
        head.set(l.x,l.y+.811-l.nap*.223,l.z-l.nap*.494).project(rig.camera)
        assert.ok(Math.abs(head.y)<.96&&Math.abs(head.x)<.96,k+' 不能丢出画面')
      }
      assert.equal(l.key,k)
    }
  }
})
