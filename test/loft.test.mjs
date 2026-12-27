import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import { readdirSync,readFileSync } from 'node:fs'
import { H,activity,known,stairs,puzzleSpot,reachSpot,keyboard,keystroke,movingKeys } from '../pet-client/loft-layout.mjs'
import { direct,openFloor,route,landing,walkable } from '../pet-client/loft-path.mjs'
import { directPlan } from '../pet-client/loft-plan.mjs'
import { Life } from '../pet-client/loft-life.mjs'
import { balance,foot,FOOTSTEP,PET_SCALE,stairPose,flightTime,runnerLift,treadAt } from '../pet-client/loft-stride.mjs'
import { commandIn,speechBeats,speechAt } from '../pet-client/loft-dialog.mjs'
import { eyelids } from '../pet-client/loft-face.mjs'
import {follow,glance,hinges,stairLift} from '../pet-client/loft-flow.mjs'
import loft from '../pet-client/loft-state.cjs'

const names=Object.keys(known)
const client=new URL('../pet-client/',import.meta.url)
function finish(life){
  for(let i=0;i<1400&&life.motion;i++)life.tick(1/30)
  assert.ok(!life.motion,'导航必须收敛')
}
test('3D 小屋离线模板及资源完整，前端不能读取本地凭据',()=>{
  const files=readdirSync(client).filter(s=>/^loft[-.]/.test(s))
  assert.deepEqual([...loft.files].sort(),files.sort())
  const html=readFileSync(new URL('loft.html',client),'utf8')
  assert.match(html,/connect-src 'none'/)
  assert.match(html,/script-src 'self'/)
  for(const file of files.filter(s=>s!=='loft-engine.mjs'&&s.endsWith('.mjs'))){
    const code=readFileSync(new URL(file,client),'utf8')
    assert.doesNotMatch(code.replace('http://www.w3.org/2000/svg',''),/https?:\/\/|x-pet-token|host\.json|ipcRenderer|\bfetch\s*\(|window\.require|\binnerHTML\s*=/)
    for(const [,dep] of code.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(files.includes(dep),file+' → '+dep)
  }
  assert.match(readFileSync(new URL('loft-engine.mjs',client),'utf8').slice(0,1600),/MIT License/)
})
test('内嵌精修模型的来源、头发骨架、五官和坐姿变形完整，所需资源全部内置',async()=>{
  const {default:parts}=await import('../pet-client/loft-maid-data.mjs')
  const raw=gunzipSync(Buffer.from(parts.join(''),'base64'))
  assert.equal(createHash('sha256').update(raw).digest('hex'),'dc9872bc8c48ceaacfcfe60ffd72bb81858897f57c8bb3cf50fabd6bbc2e69f1')
  assert.equal(raw.toString('ascii',0,4),'glTF')
  const {images,buffers,nodes,meshes,animations,skins,extras:{driver}}=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)))
  assert.ok([...images,...buffers].every(o=>!o.uri))
  assert.equal(animations.length,16)
  for(const name of ['idle','walk','sleep','bench'])assert.ok(animations.some(a=>a.name===name))
  assert.equal(driver.length,nodes.length)
  assert.equal(new Set(driver).size,driver.length)
  const bone=i=>nodes[driver.indexOf(i)],named=s=>nodes.find(o=>o.name===s)
  assert.deepEqual([1,2,88,102,163,178].map(i=>bone(i).name),['Body','Head','ArmL','ArmR','LegL','LegR'])
  assert.equal(named('WhaleFace'),undefined)
  for(const i of [123,124,128,131,132])assert.ok(meshes[bone(i).mesh].primitives[0].targets[0].POSITION!=null)
  for(const name of ['Ribbons','Buckles','Piping'])assert.equal(meshes[named(name).mesh].primitives[0].targets.length,2)
  for(const [name,keys] of Object.entries({Eyes:['Blink','Joy','Glance','Doze1','Doze2','Doze3','Glee1','Glee2','Glee3'],
    Lashes:['Blink','Joy'],Brows:['Joy'],Voice:['Open','Round','Smile']})){
    const o=named(name),mesh=meshes[o.mesh]
    assert.deepEqual(mesh.extras.targetNames,keys)
    assert.equal(mesh.primitives[0].targets.length,keys.length)
    assert.equal(mesh.primitives[0].attributes.TEXCOORD_0,undefined)
    assert.ok(mesh.primitives[0].attributes.COLOR_0!=null)
    assert.ok(animations.every(anim=>anim.channels.some(c=>nodes[c.target.node]===o&&c.target.path==='weights')))
  }
  for(const name of ['Crest','Mantle','Cascade','Tide_L','Tide_R','Caudal','Mary_L','Mary_R'])assert.ok(named(name))
  assert.equal(skins[named('Caudal').skin].joints.length,2)
  for(const key of hinges){
    const hinge=named('Hinge_'+key)
    assert.ok(hinge)
    for(const path of ['rotation','scale'])assert.ok(animations.every(a=>a.channels.some(c=>nodes[c.target.node]===hinge&&c.target.path===path)))
  }
})

test('尚未离开沙发就改口时跳过错误的取物动作，临近起跳也能在地面收手',()=>{
  for(const k of ['drink','cube']){
    const life=new Life({initial:'sofa',auto:false})
    life.issue(k);life.tick(.12)
    life.issue('sofa')
    assert.equal(life.phase,'rest')
    life.issue(k);life.tick(.21)
    life.issue('sleep')
    assert.equal(life.phase,'leave')
    assert.equal(life.options().seat,'sofa')
    const last=new Life({initial:'sofa',auto:false})
    last.issue(k)
    while(last.phase==='handoff')last.tick(1/30)
    last.tick(.6829*last.motion.duration)
    assert.equal(last.y,0)
    last.issue('sleep')
    for(let i=0;i<420&&!last.stairs;i++){
      last.tick(1/30)
      assert.equal(last.y,0)
      assert.equal(last.sit,0)
    }
    assert.ok(last.stairs)
  }
})

test('外卷、左右侧发和尾鳍的两端绑定正确，过渡区的骨骼权重完整',async()=>{
  const {default:chunks}=await import('../pet-client/loft-maid-data.mjs')
  const data=gunzipSync(Buffer.from(chunks.join(''),'base64')),end=20+data.readUInt32LE(12)
  const {nodes,skins,meshes,bufferViews,accessors}=JSON.parse(data.toString('utf8',20,end))
  function values(index,type,dim){
    const a=accessors[index],v=bufferViews[a.bufferView]
    assert.equal(a.componentType,type)
    assert.equal(a.type,dim===4?'VEC4':'VEC3')
    const View=type===5126?Float32Array:Uint16Array
    const stride=View.BYTES_PER_ELEMENT*dim
    assert.equal(v.byteStride??stride,stride)
    const offset=(v.byteOffset??0)+(a.byteOffset??0)
    return new View(data.buffer,data.byteOffset+end+8+offset,a.count*dim)
  }
  for(const name of ['Cascade','Tide_L','Tide_R','Caudal']){
    const part=nodes.find(n=>n.name===name),tail=name==='Caudal'
    const ids=skins[part.skin].joints.map(i=>nodes[i].name)
    assert.deepEqual(ids,tail?['Hinge_Caudal','Hinge_Flukes']:['Pearl','Hinge_'+name])
    const attr=meshes[part.mesh].primitives[0].attributes
    const pos=values(attr.POSITION,5126,3),w=values(attr.WEIGHTS_0,5126,4),j=values(attr.JOINTS_0,5123,4)
    assert.equal(w.length,j.length)
    assert.equal(pos.length/3,w.length/4)
    let root=0,blend=0,tip=0,lastDepth=-Infinity,lastWeight=-1
    const rows=[]
    for(let i=0;i<w.length;i+=4){
      const depth=-pos[3*i/4+(tail?2:1)]
      const valid=Number.isFinite(depth)&&w[i]>=0&&w[i+1]>=0&&Math.abs(w[i]+w[i+1]-1)<1e-6
      assert.ok(valid&&w[i+2]===0&&w[i+3]===0)
      assert.ok(j[i]===0&&(w[i+1]<=1e-7||j[i+1]===1))
      rows.push([depth,w[i+1]])
      if(w[i+1]===0)root++
      else if(w[i+1]===1)tip++
      else blend++
    }
    // 以绑定姿势下的纵向距离排序，检测左右侧发或尾尖从远端骨骼突然跳回根部的情况。
    rows.sort((a,b)=>a[0]-b[0])
    for(const [depth,weight] of rows){
      assert.ok(weight>=lastWeight-1e-5&&weight-lastWeight<=.02+8*(depth-lastDepth),name)
      lastDepth=depth
      lastWeight=weight
    }
    assert.ok(root&&tip&&blend,name)
  }
})

test('头饰、发束和尾鳍在动作循环处连续，拖动时间轴可重复采样',()=>{
  function sample(time,cycle,pose){
    const result=new Map()
    follow({time,cycle,settle:1,...pose},(key,...values)=>{
      assert.ok(values.every(Number.isFinite),key)
      assert.ok(values.slice(3).every(x=>x>0),key)
      result.set(key,values)
    })
    assert.deepEqual([...result.keys()].sort(),[...hinges].sort())
    return [...result.values()].flat()
  }
  for(const pose of [{},{walk:1},{nap:1},{sit:.7,greet:.9},{air:1},{crouch:.92},{brace:1,drag:1}]){
    const start=sample(0,4.25,pose)
    const middle=sample(1.25,4.25,pose)
    assert.notDeepEqual(start,middle)
    assert.deepEqual(sample(4.25,4.25,pose),start)
    assert.deepEqual(sample(1.25,4.25,pose),middle)
  }
  const aims=Array.from({length:150},(_,i)=>glance(i/30,5))
  assert.ok(Math.min(...aims)<-.5&&Math.max(...aims)>.7)
  assert.equal(glance(0,5),glance(5,5))
  assert.equal(glance(2,5,2.2),2.2)
})

test('所有动作有唯一合法落点，楼梯、家具、墙体不能作为普通地板',()=>{
  for(const key of names){
    const {floor,anchor,spot}=activity(key)
    assert.ok(openFloor(floor,...anchor),key)
    assert.ok(spot.every(Number.isFinite))
    assert.ok(loft.scene({state:key,floor}),key)
  }
  for(const [x,z] of [[0,99],[-4.864,.05],[Infinity,0],[0,NaN]])for(const n of [1,2])assert.equal(openFloor(n,x,z),false)
  assert.equal(openFloor(1,3,1.4),false)
  assert.equal(openFloor(2,.53,-1.86),false)
  assert.equal(activity('__proto__'),undefined)
  assert.equal(walkable(1,NaN,0),null)
})
test('楼层内两两寻路都可直达下一拐点，长距离路径留出桌椅和楼梯井',()=>{
  for(const f of [1,2]){
    const points=[...names.map(activity).filter(a=>a.floor===f).map(a=>a.anchor),landing[f]]
    for(const start of points)for(const end of points){
      const path=route(f,start,end)
      assert.ok(path)
      assert.deepEqual(path.at(-1),end)
      let p=start
      for(const next of path){
        assert.ok(direct(f,p,next))
        p=next
      }
    }
  }
  assert.equal(route(1,[1,1],[3,1.45]),null)
})
test('点击和拖到书桌后方都改用最近可达位置，此后能上楼和回到沙发',()=>{
  const corner=[4.93,-3.04],f=1
  assert.equal(direct(f,corner,corner),true,'角落的实际几何是空的')
  assert.equal(openFloor(f,...corner),false,'但与楼梯不连通')
  const point=walkable(f,...corner)
  assert.ok(openFloor(f,...point))
  assert.ok(Math.hypot(point[0]-corner[0],point[1]-corner[1])<1)
  const l=new Life({auto:false})
  assert.deepEqual(l.go(...corner),point)
  finish(l);assert.deepEqual(l.pos,point)
  assert.ok(l.drop(...corner));assert.deepEqual(l.pos,point)
  for(const target of ['sleep','sofa']){
    assert.ok(l.issue(target));finish(l);assert.equal(l.key,target)
  }
})
test('擦过楼梯底部圆角的短弦不能直走，任意一段转弯均可随时改道',()=>{
  const a=[-4.521,-2.603],b=[-3.699,-2.055]
  assert.equal(direct(1,a,b),false)
  assert.equal(direct(1,b,a),false)
  const path=route(1,a,b)
  assert.ok(path?.length>1)
  let start=a
  for(const end of path){
    assert.ok(direct(1,start,end)&&direct(1,end,start))
    for(let i=0;i<=200;i++){
      const p=start.map((x,k)=>x+(end[k]-x)*i/200)
      assert.ok(openFloor(1,...p))
      assert.ok(route(1,p,activity('sofa').anchor))
    }
    start=end
  }
})
test('实时时序下先离座、绕路、沿楼梯逐阶升高、上床、盖被，反程回一楼',()=>{
  const l=new Life({initial:'dine',auto:false})
  for(const goal of ['sleep','sofa','bedphone','desk','cube','kitchen','wardrobe','balcony']){
    const phases=new Set(),before=l.floor
    assert.ok(l.issue(goal))
    // 照镜子后去看海要多走十米露台和栈桥，其余动作保留原时间预算。
    const budget=goal==='balcony'?Math.ceil(41*33):1100
    for(let n=0;n<budget&&l.motion;n++){
      phases.add(l.phase)
      const [x,z]=l.pos,y=l.y
      l.tick(1/33)
      assert.ok(Math.hypot(l.x-x,l.z-z,l.y-y)<.23,goal+' 不应闪现')
      if(l.stairs){assert.equal(l.x,stairs.x);assert.ok(l.y>=0&&l.y<=H+.002)}
      if(l.phase==='walk')assert.ok(openFloor(l.floor,...l.pos))
    }
    assert.equal(l.key,goal)
    assert.equal(l.floor,activity(goal).floor)
    assert.equal(l.nap,+(goal==='sleep'))
    assert.equal(phases.has('stairs'),before!==l.floor)
    if(activity(goal).base)assert.ok(phases.has('enter'))
  }
})
test('拖拽吸附和中途改主意，不穿楼板，手动指令优先于自主行动',()=>{
  const l=new Life({random:()=>.1,hour:()=>23})
  assert.ok(l.drop(3.1,1.5,'dine'))
  l.tick(.3);assert.equal(l.canDrag,false)
  l.issue('sleep')
  for(let i=0;i<500&&!l.stairs;i++)l.tick(.06)
  assert.ok(l.stairs)
  l.issue('bedphone');l.issue('desk')
  assert.equal(l.drop(0,0),false)
  finish(l)
  assert.equal(l.key,'desk')
  assert.ok(l.go(3.1,1.5))
  finish(l)
  assert.ok(openFloor(l.floor,...l.pos))
  l.tick(21);assert.equal(l.key,'stand')
  l.tick(120);assert.equal(l.key,'sleep')
  l.greet();finish(l);assert.equal(l.key,'bedphone')
  l.setAuto(false);l.tick(400);assert.equal(l.key,'bedphone')
  l.setAuto(true);l.tick(55);assert.equal(l.key,'sleep')
  assert.equal(l.issue('constructor'),false)
})
test('小屋上下文只接受预定的位置与动作，无活动原文或本地隐私字段',()=>{
  assert.match(loft.prompt({floor:2,state:'sleep',night:true}),/二楼，夜景，你正在床上睡觉/)
  for(const state of ['toString','__proto__','传入的任意提示语',1,null,[]])assert.equal(loft.prompt({floor:2,state}),'')
  assert.equal(loft.scene({floor:3,state:'sleep'}),null)
  assert.deepEqual(loft.scene({floor:1,state:'sofa',say:'private',night:'yes'}),{floor:1,state:'sofa',night:false})
})
test('对话只触发明确的动作短句，叙述和否定不能触发',()=>{
  for(const [phrase,action] of [['大肥鱼，去喝茶吧！','drink'],['你上楼吧','upstairs'],['请去吃饭','dine'],['睡觉吧','sleep'],['坐在沙发上','sofa'],['去做点心','kitchen'],['看一会儿手机','bedphone'],['去看风景','balcony'],['去给我做饭','kitchen'],['去餐桌吃饭吧','dine'],['上楼睡觉','sleep'],['请休息一下','sleep'],['随便走走','play']]){
    assert.equal(commandIn(phrase),action,phrase)
  }
  for(const phrase of ['不要去睡觉','昨天你吃饭了吗','我准备去吃饭','一起喝茶这件事你还记得吗','睡觉之前陪我聊聊','去下楼关电脑','打开网站'])assert.equal(commandIn(phrase),'')
})

test('各段动作的眼睑闭合时间相同，长循环没有半闭眼停顿',()=>{
  for(const seconds of [3,4.25,4.5,5.1,6.061]){
    const levels=new Set()
    let frames=0
    for(let ms=0;ms<seconds*1000;ms++){
      const lid=eyelids(ms/1000,seconds)
      levels.add(lid)
      if(lid<1)frames++
    }
    assert.deepEqual([...levels],[1,.74,.36,0])
    assert.ok(frames>=214&&frames<=216)
    assert.equal(eyelids(seconds,seconds),1)
  }
  assert.equal(eyelids(2.999),.36)
  assert.equal(eyelids(3.057),0)
  assert.equal(eyelids(3.191),1)
})
test('回复按字开口、标点停顿，动画只保留短时数字节拍',()=>{
  const p=speechBeats('哦，小屋。早安！')
  assert.equal(p.beats.length,5)
  assert.ok(p.beats.flat().every(Number.isFinite))
  assert.equal(speechAt(p,.103).mouth,3)
  assert.equal(speechAt(p,.261).mouth,0)
  assert.equal(speechAt(p,p.duration).mouth,0)
  assert.ok(p.beats[3][0]-p.beats[2][0]>.36)
  assert.equal(speechAt(p,-1).nod,0)
  const long=speechBeats('今天想做点心吗？'.repeat(128))
  assert.ok(long.duration<=7&&long.beats.length<=42)
})
test('步幅与脚底定位相符，两侧支撑相的前后漂移及离地误差小于 1 毫米',()=>{
  for(const s of [-1,1])for(let i=0;i<=100;i++){
    const t=i/100,phase=Math.PI*(t+(s===1?0:1))
    const hip=balance(phase),pose=foot(phase,s,hip)
    const a=pose.thigh,b=a+pose.knee
    const z=-.257*Math.sin(a)-.22*Math.sin(b)-s*.124*Math.sin(hip.turn)
    const y=hip.y+.004-.257*Math.cos(a)-.22*Math.cos(b)
    assert.ok(Math.abs(z*PET_SCALE+FOOTSTEP*(t-.5))<.001)
    assert.ok(Math.abs(y-.106)*PET_SCALE<.001)
    assert.ok(Math.abs(b+pose.ankle)<.001)
  }
})
test('上下楼先抬脚越过踏面前缘再落脚，每级都有支撑，双脚着地时不能随髋部漂移',()=>{
  function checkFlight(up,samples=7600){
    const dir=up?-1:1,from=landing[up?1:2],to=landing[up?2:1]
    const marks=new Set(),holds=[0,0],slips=[0,0]
    let margin=Infinity,gap=-Infinity,maxKnee=0,penetrated=0,unweighted=0
    const last=[null,null]
    // 足弓、前掌、鞋头、后跟在同一双鞋局部坐标下的下缘。正的 roll 让脚尖向下。
    const profile=[[-.042,-.042],[-.023,-.046],[0,-.0468],[.045,-.0478],[.059,-.0481],[.073,-.046],[.079,-.042],[.085,-.03]]
    for(let i=0;i<=samples;i++){
      const m=stairPose(i*flightTime/samples,from,to,up)
      const hip=balance(m.step,1,up,m.z)
      let closest=Infinity
      for(const s of [-1,1]){
        const f=foot(m.step,s,hip,1,up)
        const a=f.thigh,b=f.thigh+f.knee,roll=b+f.ankle
        const z=m.z+dir*PET_SCALE*(hip.z-.257*Math.sin(a)-.22*Math.sin(b))
        const y=m.y+runnerLift(m.z,m.y,1)+PET_SCALE*(hip.y+.004-.257*Math.cos(a)-.22*Math.cos(b))
        let low=Infinity,at
        for(const [x,h] of profile){
          const zz=z+dir*(x*Math.cos(roll)+h*Math.sin(roll))
          const dy=y+h*Math.cos(roll)-x*Math.sin(roll)-treadAt(zz)
          if(dy<low){low=dy;at=zz}
        }
        maxKnee=Math.max(f.knee,maxKnee)
        const k=s===1?1:0
        if(low<.003){
          const step=Math.round(treadAt(at)*stairs.count/H)
          marks.add(step);holds[k]++
          const contact=z+dir*(.0713*Math.cos(roll)-.0461*Math.sin(roll))
          const prev=last[k]
          if(prev&&prev.step===step&&prev.i===i-1&&Math.abs(roll)<.035)slips[k]=Math.max(slips[k],Math.abs(prev.contact-contact))
          last[k]={step,contact,i}
        }
        closest=Math.min(low,closest)
      }
      if(closest<-.001)penetrated++
      if(closest>.004)unweighted++
      margin=Math.min(margin,closest);gap=Math.max(gap,closest)
    }
    return {up,n:marks.size,margin,gap,holds,maxKnee,penetrated,unweighted,slips}
  }
  for(const up of [true,false]){
    const r=checkFlight(up)
    assert.equal(r.n,stairs.count+1)
    assert.ok(r.margin>=-.001&&r.gap<.002,JSON.stringify(r))
    assert.equal(r.penetrated,0);assert.equal(r.unweighted,0)
    assert.ok(r.maxKnee<2.77&&r.holds.every(n=>n>3000))
    assert.ok(r.slips.every(m=>m<.002))
  }
})
test('顶端地毯与平台过渡平滑',()=>{
  assert.equal(runnerLift(stairs.end,H,1),.0115)
  assert.equal(runnerLift(stairs.end-.5,H,1),0)
  assert.equal(runnerLift(stairs.start,0,1),0)
  assert.equal(runnerLift(stairs.start,0,.5),.010)
  for(let i=0;i<600;i++){
    const z=stairs.end-.6+i*.002
    assert.ok(Math.abs(runnerLift(z+.002,H,1)-runnerLift(z,H,1))<.00023)
  }
})

test('上下楼收尾随位置和朝向过渡，回到开阔处恢复自然尾摆',()=>{
  const {x,start,end}=stairs,z=(start+end)/2
  assert.equal(stairLift(x,z,0,stairs),1)
  assert.equal(stairLift(x,z,Math.PI,stairs),0)
  assert.equal(stairLift(x,start+.98,0,stairs),0)
  assert.equal(stairLift(x,end-.6,0,stairs),0)
  assert.equal(stairLift(x+1.5,z,0,stairs),0)
  assert.ok(stairLift(x,start+.35,0,stairs)>.99)
  let prev=1
  for(let i=1;i<=300;i++){
    const k=stairLift(x,z,Math.PI*i/300,stairs)
    assert.ok(k<=prev&&prev-k<.015)
    prev=k
  }
})

test('正反方向在同一条楼梯轨迹，逐级触及踏面中心',()=>{
  const touched=new Set(),step=(stairs.start-stairs.end)/stairs.count
  let z=landing[1][1]
  for(let i=0;i<=1800;i++){
    const t=i/1800*flightTime
    const a=stairPose(t,landing[1],landing[2],true)
    const b=stairPose(flightTime-t,landing[2],landing[1],false)
    assert.ok(Math.abs(a.z-b.z)<1e-5&&Math.abs(a.y-b.y)<1e-5)
    assert.ok(a.z<=z+.0001)
    z=a.z
    const n=Math.round(a.y*stairs.count/H)
    if(Math.abs(a.y-H*n/stairs.count)<.014&&Math.abs(a.z-(stairs.start-step*(n-.5)))<.018)touched.add(n)
  }
  for(let i=1;i<=stairs.count;i++)assert.ok(touched.has(i),'楼梯第 '+i+' 级')
})

test('茶杯和碗筷在拿稳后才离桌，换活动先松口再将原物放回',()=>{
  const l=new Life({initial:'sofa',auto:false})
  for(const [key,item,part] of [['drink','tea','collect'],['dine','meal','serve']]){
    l.issue(key)
    for(const take of [true,false]){
      if(!take){
        l.tick(key==='drink'?2.5:1.8)
        l.issue('sofa')
        l.tick(.21)
        const first=l.options()[item]
        assert.ok(first.taste>.45&&first.taste<.55)
        assert.equal(first.carry,1)
      }
      let grabbed=false,across=false,rested=false
      for(let n=0;n<1900&&l.motion;n++){
        if(l.phase===part&&l.key===key){
          const a=l.options()[item]
          assert.equal(l.canDrag,false);assert.equal(l.motion.take,take)
          if(a.carry>0)assert.equal(a.grasp,1)
          if(a.carry===0&&a.grasp===1)grabbed=true
          if(a.carry===0&&a.grasp<.02)rested=true
          if(a.carry===1)across=true
        }
        l.tick(1/60)
      }
      assert.ok(grabbed&&across&&rested)
      assert.equal(l.key,take?key:'sofa')
    }
  }
})
test('取餐和归还时连续插入安排，最后一条优先，回到餐桌后可再次使用餐具',()=>{
  const l=new Life({initial:'dine',auto:false})
  l.issue('drink');l.tick(.853)
  assert.equal(l.phase,'serve')
  l.issue('sofa');l.issue('dine')
  finish(l)
  assert.equal(l.key,'dine')
  l.issue('sleep');l.tick(.74);l.issue('drink')
  finish(l)
  assert.equal(l.key,'drink')
  l.issue('cube');l.tick(1.27);l.issue('desk');l.issue('dine')
  finish(l)
  assert.equal(l.key,'dine');assert.equal(l.pending,null)
})
test('双手从茶几取放魔方，在两次落座间只交接一次物件',()=>{
  const l=new Life({initial:'sofa',auto:false})
  for(const key of ['cube','sofa']){
    assert.ok(l.issue(key))
    let sawTable=false,gripped=false,carried=false,samples=0,last
    for(let i=0;i<340&&l.motion;i++){
      l.tick(1/60)
      const p=l.options().puzzle
      if(l.phase!=='collect'){assert.equal(p,undefined);continue}
      assert.equal(l.canDrag,false)
      assert.equal(l.pose,'cube')
      assert.ok(l.y>=0&&l.sit>=0&&l.sit<=1)
      const x=l.x+PET_SCALE*(Math.cos(l.yaw)*p.x+Math.sin(l.yaw)*p.z)
      const z=l.z+PET_SCALE*(Math.cos(l.yaw)*p.z-Math.sin(l.yaw)*p.x)
      assert.ok(Math.hypot(x-puzzleSpot.x,z-puzzleSpot.z,p.y*PET_SCALE+l.y-puzzleSpot.y)<1e-6)
      if(p.carry>0)assert.equal(p.grasp,1,'物件离桌时手应在物件上')
      if(p.carry===0&&p.grasp===1)gripped=true
      if(p.carry===1&&l.y===0)carried=true
      if(l.y===0){assert.ok(Math.hypot(l.x-reachSpot[0],l.z-reachSpot[1])<.001);sawTable=true}
      if(last!=null)assert.ok(key==='cube'?last<=p.carry:last>=p.carry)
      last=p.carry;samples++
    }
    assert.ok(sawTable&&gripped&&carried&&samples>120)
    assert.equal(l.key,key);assert.equal(l.sit,1);assert.equal(l.canDrag,true)
  }
})

test('换活动时先把魔方放回，期间只执行最后一条安排',()=>{
  const l=new Life({initial:'cube',auto:false})
  l.issue('dine');l.tick(.436)
  assert.equal(l.phase,'collect')
  assert.equal(l.drop(0,0),false)
  l.issue('bedphone');l.issue('desk')
  assert.equal(l.goal,'desk')
  finish(l)
  assert.equal(l.key,'desk');assert.equal(l.pending,null)
  l.issue('cube')
  for(let i=0;i<600&&l.phase!=='collect';i++)l.tick(.05)
  assert.equal(l.phase,'collect')
  l.issue('sofa');finish(l)
  assert.equal(l.key,'sofa');assert.equal(l.options().puzzle,undefined)
})

test('窗边与镜前先收回手势，面向下一项活动后再起步',()=>{
  for(const initial of ['wardrobe','balcony']){
    const l=new Life({initial,auto:false})
    l.issue('drink')
    assert.equal(l.phase,'release')
    assert.equal(l.pose,initial)
    assert.equal(l.options().hold,1)
    l.tick(.18)
    assert.ok(Math.abs(l.options().hold-.5)<.001)
    l.issue('dine');finish(l);assert.equal(l.key,'dine')
  }
})

test('床边看手机和入睡之间直接收放被子，双向切换无需下床',()=>{
  const l=new Life({initial:'bedphone',auto:false})
  for(const key of ['sleep','bedphone']){
    l.issue(key)
    let last=[l.x,l.y,l.z]
    for(let i=0;i<360&&l.motion;i++){
      l.tick(1/60)
      assert.ok(l.y>H+.51&&l.z<.42)
      const p=[l.x,l.y,l.z]
      assert.ok(Math.hypot(...p.map((v,j)=>v-last[j]))<.122)
      last=p
    }
    assert.equal(l.key,key)
  }
})

test('自主安排饭前备餐、饭后喝茶，手动指令能取消未开始的活动',()=>{
  let hour=12
  const l=new Life({initial:'sofa',random:()=>.05,hour:()=>hour})
  function advance(){
    l.tick(l.next-l.elapsed+.034);finish(l)
    return l.key
  }
  assert.equal(advance(),'kitchen')
  assert.deepEqual(l.agenda,['dine','drink'])
  assert.equal(advance(),'dine')
  assert.equal(advance(),'drink')
  assert.notEqual(advance(),'kitchen','刚吃过饭，不要马上再做饭')
  l.issue('desk');finish(l)
  l.setAuto(true);l.tick(5.1);finish(l)
  assert.equal(l.key,'balcony')
  assert.deepEqual(l.agenda,['drink'])
  l.issue('cube');finish(l)
  assert.deepEqual(l.agenda,[])
  assert.equal(l.key,'cube')
  l.setAuto(true);hour=23;l.tick(57)
  assert.equal(l.key,'sleep')
  l.tick(8*3600);assert.equal(l.key,'sleep')
  hour=7
  assert.equal(advance(),'wardrobe')
  assert.deepEqual(l.agenda,['kitchen','dine'])
  assert.equal(advance(),'kitchen')
  assert.equal(advance(),'dine')
})

test('连续活动可由拖动或关闭自主活动打断，不恢复旧计划',()=>{
  const l=new Life({initial:'sofa',random:()=>.1,hour:()=>12})
  l.tick(28);finish(l)
  assert.deepEqual(l.agenda,['dine','drink'])
  assert.ok(l.drop(1.3,2.4))
  assert.deepEqual(l.agenda,[])
  l.setAuto(true);l.tick(6)
  assert.ok(l.agenda.length>0)
  l.setAuto(false);finish(l)
  assert.deepEqual(l.agenda,[])
  const previous=l.key;l.tick(120);assert.equal(l.key,previous)
})

test('座椅在起跳前滑出，扶手避让，改道后两件家具都复位',()=>{
  const l=new Life({initial:'sofa',auto:false,hour:()=>14,random:()=>.36})
  const peaks={dine:0,desk:0},directions=new Set()
  let angle=0
  function run(key,reroute){
    l.issue(key)
    let prev=l.options(),queued=false
    for(let i=0;l.motion&&i<1800;i++){
      l.tick(1/60)
      const curr=l.options()
      assert.ok(Math.abs(curr.slide-prev.slide)<.026)
      assert.ok(Math.abs(curr.armLift-prev.armLift)<.20)
      if(curr.slide>0){
        assert.ok(curr.seat==='desk'||curr.seat==='dine')
        assert.ok(l.phase==='enter'||l.phase==='leave')
        directions.add(curr.seat+'-'+l.phase)
        peaks[curr.seat]=Math.max(peaks[curr.seat],curr.slide)
      }
      if(curr.armLift>0)assert.equal(curr.seat,'desk')
      if(curr.seat==='kitchen')assert.equal(curr.fold,0)
      if(reroute&&!queued&&curr.seat==='desk'&&curr.armLift>1){
        queued=true
        l.issue(reroute)
      }
      angle=Math.max(angle,curr.armLift)
      prev=curr
    }
    assert.equal(l.key,reroute||key)
    assert.equal(l.motion,null)
    assert.equal(l.options().slide,0)
    assert.equal(l.options().armLift,0)
  }
  run('dine');run('desk','kitchen')
  assert.equal(directions.size,4)
  assert.deepEqual(peaks,{dine:.204,desk:.204})
  assert.equal(angle,1.496)
})

test('交替敲击两排键帽，跨周期保持位移与按下深度连续',()=>{
  const seen=new Set()
  for(let i=0;i<3300;i++){
    const t=i/1000,keys=[keystroke(t,-1),keystroke(t,1)]
    assert.notEqual(keys[0].id,keys[1].id)
    assert.ok(Math.min(...keys.map(k=>k.depth))===0)
    for(const [j,k] of keys.entries()){
      const s=j*2-1
      assert.ok(k.depth>=0&&k.depth<=.0034&&k.lift>=0&&k.lift<=.028)
      if(k.depth>0){
        seen.add(k.id)
        assert.equal(k.lift,0)
        assert.equal(k.x,keyboard.x+(k.id%13)*keyboard.dx)
        assert.equal(k.z,keyboard.z+Math.floor(k.id/13)*keyboard.dz)
      }
      for(const prop of ['x','z','lift','depth']){
        assert.ok(Math.abs(k[prop]-keystroke(t+3.3,s)[prop])<1e-10)
        assert.ok(Math.abs(k[prop]-keystroke(t+.001,s)[prop])<.001)
      }
    }
  }
  assert.deepEqual(seen,movingKeys)
  const l=new Life({initial:'desk',auto:false})
  l.tick(.96)
  assert.ok(l.options().typing[0].depth>.003)
  l.issue('sofa');finish(l)
  assert.equal(l.options().typing,null)
})

test('喝茶和玩魔方后去睡觉、吃饭或走开，松手就从地面出发，不二次回座',()=>{
  for(const initial of ['drink','cube'])for(const hz of [30,60,89])for(const goal of ['sleep','desk','dine','stand','night']){
    const life=new Life({initial,auto:goal==='night',hour:()=>0,random:()=>.3})
    if(goal==='sleep')assert.ok(life.arrange(directPlan('去睡觉觉吧')))
    else if(goal==='stand')assert.ok(life.go(-2.22,2.48))
    else if(goal==='night'){life.next=0;life.tick(1/hz)}
    else assert.ok(life.issue(goal))
    let grounded=false,released=false,walking=false,prev=1
    for(let i=0;i<45*hz&&life.motion;i++){
      const state=life.options(),prop=state.puzzle||state.tea
      if(life.stairs||life.phase==='enter')break
      if(life.y<1e-6)grounded=true
      if(grounded){
        assert.equal(life.sit,0)
        assert.ok(life.y<1e-6&&state.air===0)
        assert.notEqual(life.key,'sofa')
      }
      if(prop){
        assert.ok(!released&&prop.carry<=prev)
        prev=prop.carry
        if(prop.carry===0)assert.ok(grounded)
      }else{
        assert.equal(prev,0)
        assert.ok(grounded)
        released=true
      }
      if(life.motion.table){assert.ok(!life.canDrag&&released&&state.side);assert.ok(!walking)}
      if(life.phase==='walk'){walking=true;assert.ok(openFloor(1,...life.pos))}
      const [x,z]=life.pos
      life.tick(1/hz)
      assert.ok(Math.hypot(x-life.x,z-life.z)<3/hz,'落地后不可瞬移')
    }
    assert.ok(grounded&&released&&walking)
    finish(life)
    assert.equal(life.key,goal==='night'?'sleep':goal)
  }
})

test('喝茶和玩魔方互换只下一次、上一次，直接坐沙发仍回座，外面走来先取物再上座',()=>{
  for(const initial of ['drink','cube','sofa','desk'])for(const goal of ['drink','cube','sofa']){
    if(initial===goal||initial==='desk'&&goal==='sofa')continue
    const life=new Life({initial,auto:false})
    assert.ok(life.issue(goal))
    let previous=initial==='desk'?0:1,down=0,up=0,shift=0
    const transfers=[]
    for(let i=0;life.motion&&i<1800;i++){
      const s=life.options()
      if(s.seat!=='desk'){
        if(s.seat==='sofa'&&initial==='desk')assert.fail('取物前不应先坐下')
        assert.ok(!s.tea||!s.puzzle)
        if(s.tea||s.puzzle){
          const id=[life.key,life.motion.take].join('/')
          if(transfers.at(-1)!==id)transfers.push(id)
        }
        if(life.phase==='shift'){shift++;assert.ok(!s.tea&&!s.puzzle&&!s.sit&&!life.y)}
        if(previous>.5&&s.sit<=.5)down++
        if(previous<=.5&&s.sit>.5)up++
        previous=s.sit
      }
      life.tick(1/60)
    }
    assert.equal(life.key,goal)
    assert.equal(up,1)
    assert.equal(down,initial==='desk'?0:1)
    const expected=[]
    if(initial==='drink'||initial==='cube')expected.push(initial+'/false')
    if(goal!=='sofa')expected.push(goal+'/true')
    assert.deepEqual(transfers,expected)
    assert.equal(shift>0,expected.length===2)
  }
})

test('连续计划从茶杯换到魔方再上楼，只有实际拿稳的时间计入每步',()=>{
  const life=new Life({initial:'sofa',auto:false})
  assert.ok(life.arrange(directPlan('先喝茶1秒，再玩魔方2秒，然后去睡觉')))
  const settled=[],spent={drink:0,cube:0}
  let jumps=0
  for(let i=0;i<3600&&life.sequence;i++){
    if(!life.motion){
      if(settled.at(-1)!==life.key)settled.push(life.key)
      if(life.key in spent)spent[life.key]++
    }
    const seat=life.floor===1&&life.sit>.5
    life.tick(1/60)
    if(!seat&&life.floor===1&&life.sit>.5)jumps++
  }
  assert.equal(life.planError,'')
  assert.equal(life.sequence,null)
  assert.deepEqual(settled,['drink','cube','sleep'])
  assert.deepEqual(spent,{drink:60,cube:120})
  assert.equal(jumps,2)
  assert.equal(life.key,'sleep')
})

test('取放和换物期间临时改口或停止，不补跳、不带走道具、不恢复旧指令',()=>{
  for(const initial of ['cube','drink'])for(const change of ['reach','carry','return','shift','leave','stop']){
    const picking=['reach','carry'].includes(change)
    const life=new Life({initial:picking?'sofa':initial,auto:false})
    life.issue(picking?initial:change==='shift'?(initial==='cube'?'drink':'cube'):'desk')
    const ready=()=>{
      const m=life.motion
      if(change==='reach')return m.take&&m.grasp>.43&&m.carry===0
      if(change==='carry')return m.take&&m.carry>.5
      if(change==='return')return !m.take&&m.carry<.6&&m.carry>0
      return life.phase===(change==='stop'?'leave':change)&&m.age>.12
    }
    for(let i=0;i<500&&life.motion&&!ready();i++)life.tick(1/60)
    assert.ok(life.motion&&ready(),change)
    life.issue('dine')
    assert.ok(change==='stop'?life.halt():life.issue('sleep'))
    for(let i=0;i<800&&life.motion&&!life.stairs;i++){
      assert.equal(life.sit,0)
      assert.equal(life.y,0)
      assert.notEqual(life.key,'sofa')
      life.tick(1/60)
    }
    finish(life)
    assert.equal(life.key,change==='stop'?'stand':'sleep')
    assert.equal(life.pending,null)
  }
})
