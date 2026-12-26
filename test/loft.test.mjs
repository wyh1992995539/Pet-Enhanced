import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync,readFileSync } from 'node:fs'
import { H,activity,known,stairs,puzzleSpot,reachSpot } from '../pet-client/loft-layout.mjs'
import { direct,openFloor,route,landing,walkable } from '../pet-client/loft-path.mjs'
import { Life } from '../pet-client/loft-life.mjs'
import { balance,foot,FOOTSTEP,PET_SCALE,stairPose,flightTime } from '../pet-client/loft-stride.mjs'
import { commandIn } from '../pet-client/loft-dialog.mjs'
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
test('实时时序下先离座、绕路、沿楼梯逐阶升高、上床、盖被，反程回一楼',()=>{
  const l=new Life({initial:'dine',auto:false})
  for(const goal of ['sleep','sofa','bedphone','desk','cube','kitchen','wardrobe','balcony']){
    const phases=new Set(),before=l.floor
    assert.ok(l.issue(goal))
    for(let n=0;n<1100&&l.motion;n++){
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
