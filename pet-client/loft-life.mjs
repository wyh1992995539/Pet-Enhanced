import { H,stairs,sofa,bed,bedStep,keystroke,activity,puzzleSpot,reachSpot,teaSpot,teaReach,mealSpot } from './loft-layout.mjs'
import { FOOTSTEP,flightTime,stairPose,PET_SCALE,runnerLift } from './loft-stride.mjs'
import { route,distance,walkable,landing,openFloor } from './loft-path.mjs'
import { checkedPlan,MAX_STEPS } from './loft-plan.mjs'
import { bedMotion,bedStill,bedTime,isBed } from './loft-bedtime.mjs'
import { walkPath,walkPose,glanceBack,answering } from './loft-pace.mjs'
import { hop,seatTime } from './loft-hop.mjs'

const clamp=t=>Math.min(1,Math.max(0,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const angle=(a,b,t)=>a+delta(a,b)*t
const ground=floor=>(floor-1)*H
const sameSeat=(a,b)=>a.base&&a.spot===b.spot
const holding=new Set(['desk','bedphone','kitchen','wardrobe','balcony','album','nook','reef'])
const placed=new Set(['drink','dine','cube'])
const byTable=key=>key==='drink'||key==='cube'
const tableSpot=key=>key==='drink'?teaReach:reachSpot
// 下跳已落地、双手完全松开，下一帧才开始伸手。取放共用这个进度。
const emptyHands=.282
// 从真正落座、拿好道具或到达落点开始计时。移动和上下楼都不消耗本步时间。
const stay={kitchen:7,dine:10,drink:7,sofa:5,desk:8,cube:7,balcony:7,swing:10,doorway:2,album:14,wardrobe:5,bedphone:7,
  sleep:12,nook:14,reef:12,play:1.5,upstairs:.65,downstairs:.65,wave:2.1}
function intent(key){
  const a=activity(key)
  return a?{...a,key}:null
}
function loose(floor,p,yaw=0){
  return {key:'stand',label:'站立',floor,spot:p,anchor:p,yaw}
}
function stroll(floor,rnd){
  for(let i=0;i<38;i++){
    const p=[rnd()*9.1-4.1,rnd()*5.8-2.52]
    if(openFloor(floor,...p))return {...loose(floor,p,rnd()*1.34-.67),key:'play',label:'散步'}
  }
  return intent(floor===1?'play':'upstairs')
}
// 一次只安排几件有先后关系的小事。手动指令随时打断，睡觉和饭点按本机时间重新判断。
function schedule(hour,rnd,key,floor,recent,hungry) {
  if(hour>=23||hour<6){
    if(key==='sleep')return []
    return key==='bedphone'||floor===1||rnd()<.74?['sleep']:['bedphone','sleep']
  }
  const meal=[7,8,12,18,19].includes(hour)&&hungry
  if(key==='sleep')return meal?['wardrobe','kitchen','dine']:['wardrobe','balcony']
  if(key==='kitchen'&&hungry)return ['dine','drink']
  if(meal&&rnd()<.64)return ['kitchen','dine','drink']
  if(key==='desk'&&rnd()<.55)return ['balcony','drink']
  if(key==='dine')return ['drink','play']
  const pool=floor===1?
    [['play'],['balcony'],['desk','play'],['sofa','cube'],['drink'],['cube','play'],['play','desk'],['kitchen'],['bedphone','wardrobe'],['swing','album'],['album','balcony']]:
    [['wardrobe','play'],['play'],['bedphone'],['balcony','desk'],['drink','cube'],['desk'],['play','wardrobe'],['nook'],['reef','nook']]
  const options=pool.filter(([x])=>x!==key&&!recent.includes(x))
  const choice=options[Math.min(options.length-1,Math.floor(rnd()*options.length))]
  return choice||['play']
}

// 所有互动共用同一个状态机。正在迈上楼梯或爬上沙发时，新指令只替换后续路线。
export class Life {
  constructor({initial='drink',auto=true,random=Math.random,hour=()=>new Date().getHours()}={}){
    this.auto=auto;this.random=random;this.hour=hour
    this.elapsed=0;this.stride=0;this.motion=null;this.pending=null
    this.hold=0;this.next=50;this.wave=0;this.frozen=false
    this.agenda=[];this.recent=[];this.lastMeal=-Infinity
    this.revision=0;this.sequence=null;this.planError=''
    this.settle(intent(initial)||intent('sofa'))
  }
  get pos(){return [this.x,this.z]}
  get key(){return this.current.key}
  get goal(){return this.pending?.key||this.motion?.target?.key||this.key}
  get phase(){return this.motion?.kind||'rest'}
  get stairs(){return this.phase==='stairs'}
  get canDrag(){return !this.stairs&&!['enter','leave','collect','serve','shift'].includes(this.phase)}
  settle(a) {
    this.replyTurn=null
    const pickup=placed.has(a.key)&&['enter','handoff'].includes(this.phase)
    if(a.key==='dine')this.lastMeal=this.elapsed
    if(a.key!=='stand'&&this.recent.at(-1)!==a.key){
      this.recent.push(a.key)
      if(this.recent.length>3)this.recent.shift()
    }
    this.floor=a.floor;this.current=a;this.yaw=a.yaw
    this.x=a.spot[0];this.z=a.spot[1];this.y=ground(a.floor)+(a.base||0)
    this.sit=a.base&&!a.stand&&a.key!=='sleep'?1:0
    this.fresh=!!this.motion&&holding.has(a.key)&&a.key!=='bedphone'
    this.deskAge=0
    this.nap=+(a.key==='sleep');this.walk=0;this.age=0;this.motion=null
    this.next=this.elapsed+(a.key==='sleep'?160:23)+this.random()*45
    if(pickup)this.transfer(true,a)
  }
  attention(seconds=85) {
    this.hold=Math.max(this.hold,this.elapsed+seconds)
  }
  faceVisitor(yaw,mode){
    if(this.motion||this.frozen||!['reef','balcony'].includes(this.key))return
    if(!this.replyTurn)this.replyTurn={...glanceBack(this.yaw,yaw,this.key==='reef'),mode}
    else this.replyTurn.wait=Math.max(this.replyTurn.wait,.772)
  }
  turnStep(dt,leaving=false){
    const q=this.replyTurn
    const active=answering(q,dt,leaving)
    this.yaw=q.yaw
    if(!active)this.replyTurn=null
  }
  setAuto(enabled){
    this.auto=Boolean(enabled);this.agenda=[]
    if(this.auto){this.hold=0;this.next=this.elapsed+5}
  }
  // 主人给出的顺序与按钟点选取的 agenda 分开。revision 只在改口或接管时变化，
  // 不因自动走到下一步而丢掉正在等待模型回答的“再做一件事”。
  takeOver(){
    this.revision++;this.attention();this.agenda=[];this.sequence=null
    this.wave=0;this.planError=''
  }
  get remaining(){
    const s=this.sequence
    return s?s.steps.slice(s.index):[]
  }
  halt(){
    this.takeOver()
    const m=this.motion
    if(!m&&this.key==='stand')return true
    // 不在楼梯半途、半空或手持道具时瞬移。用现有离座和归还动画安全收尾。
    const floor=this.stairs?m.to:this.floor
    const p=this.stairs?landing[floor]:this.phase==='walk'?this.pos:
      m?.item?.anchor||this.current.anchor||this.pos
    return this.request(loose(floor,p.slice(),this.yaw),false)
  }
  arrange(data){
    const plan=checkedPlan(data)
    if(!plan||this.frozen)return false
    const s=this.sequence
    if(plan.mode==='stop')return this.halt()
    if(plan.mode==='pause'||plan.mode==='resume'){
      if(!s)return false
      this.revision++;s.paused=plan.mode==='pause'
      return true
    }
    if(plan.mode==='next'){
      if(!s)return false
      if(s.index+1>=s.steps.length)return this.halt()
      this.revision++;s.index++;s.paused=false
      return this.startStep()
    }
    if(plan.mode==='append'&&s){
      const rest=this.remaining
      if(rest.length+plan.steps.length>MAX_STEPS)return false
      this.revision++
      s.steps=rest.concat(plan.steps);s.index=0
      return true
    }
    this.takeOver()
    this.sequence={steps:plan.steps,index:0,paused:false,spent:0}
    return this.startStep()
  }
  startStep(){
    const s=this.sequence,{key}=s.steps[s.index]
    s.spent=0;this.wave=0
    if(this.issue(key,false))return true
    this.planError=key;this.sequence=null
    return false
  }
  continuePlan(dt){
    const s=this.sequence
    if(!s||s.paused||this.motion||this.pending)return
    const {key,seconds}=s.steps[s.index]
    if(key==='wave'&&this.key==='sleep'){
      this.issue('bedphone',false)
      return
    }
    if(key!=='wave'&&this.key!==key){
      this.planError=key;this.sequence=null;return
    }
    s.spent+=dt
    if(s.spent+1e-7<(seconds??stay[key])||this.wave>0)return
    if(s.index+1<s.steps.length){
      s.index++
      this.startStep()
    }else{
      this.sequence=null;this.attention(45)
      if(seconds!==undefined&&key!=='wave')this.halt()
    }
  }
  greet(human=true){
    if(human)this.takeOver()
    this.attention(60);this.wave=2.1
    if(this.key==='sleep'&&!this.motion)this.issue('bedphone',false)
  }
  go(x,z){
    const floor=this.stairs?this.motion.to:this.floor
    const p=walkable(floor,x,z)
    return p&&this.request(loose(floor,p))?p:false
  }
  issue(key,human=true){
    if(key==='wave'){this.greet(human);return true}
    const target=key==='play'?stroll(this.stairs?this.motion.to:this.floor,this.random):intent(key)
    return !!target&&this.request(target,human)
  }
  // 拖拽放手的落点单独校验，绝不从地面直接穿过楼板。
  drop(x,z,key){
    if(!this.canDrag)return false
    const item=intent(key)
    if(item&&item.floor!==this.floor)return this.issue(key)
    const p=item?.anchor||walkable(this.floor,x,z)
    if(!p)return false
    this.takeOver();this.motion=null;this.pending=null
    this.settle(loose(this.floor,p.slice(),item?.yaw||0))
    return !item||this.request(item,false)
  }
  request(a,human=true){
    if(human)this.takeOver()
    // 坐好尚未起身时可以直接改口，连原计划中的取物也不必启动。
    if(this.phase==='handoff'){
      if(byTable(a.key)){this.motion.target=a;return true}
      this.motion=null
    }
    if(this.motion&&this.motion.kind!=='walk'){this.pending=a;return true}
    this.pending=null
    if(this.motion){
      this.current=loose(this.floor,this.pos,this.yaw)
      this.motion=null
    }
    if(placed.has(this.key)){
      if(a.key!==this.key)this.transfer(false,a)
    }else if((this.key==='bedphone'&&a.key==='sleep')||(this.key==='sleep'&&a.key==='bedphone')){
      this.transition(intent('sleep'),a.key==='sleep',a)
      this.motion.sharedBed=true;this.motion.duration=bedTime('sleep',true)
    }else if(sameSeat(this.current,a)){
      if(this.key!==a.key)this.motion={kind:'handoff',item:this.current,target:a,age:0,duration:.373}
    }
    else if(this.current.base)this.transition(this.current,false,a)
    else if(this.key==='wardrobe'||this.key==='balcony'||this.key==='reef'){
      // 回话中途改口时，等已抬起的脚踩稳，直接从当前朝向出发。
      const q=this.replyTurn
      const duration=q?Math.max(.36,q.duration+.083-q.age):.36
      if(this.key!==a.key)this.motion={kind:'release',item:this.current,target:a,age:0,duration}
    }
    else return this.plan(a)
    return true
  }
  transfer(take,target){
    this.fresh=false
    const meal=this.key==='dine'
    // 手里的杯子或筷子先离开嘴边，再开始往回放。
    const delay=take||this.key==='cube'?0:.431
    this.motion={kind:meal?'serve':'collect',take,target,age:0,freeze:this.age,duration:meal?1.137:2.28,
      delay,carry:take?0:1,grasp:take?0:1,taste:take?0:1}
  }
  // 拿取点在沙发和茶几之间，普通寻路留出的转身半径放不下。先沿桌沿侧移到
  // 沙发前的通道，再由现有寻路接手。换另一件道具只在桌边挪一步。
  tableStep(from,target){
    const to=byTable(target.key)?target:null
    const item=from||to,start=this.pos,end=to?tableSpot(to.key):item.anchor
    const steps=Math.max(1,Math.round(distance(start,end)/.215))
    const startYaw=this.yaw,turn=Math.min(.47,Math.abs(delta(startYaw,item.yaw))*.177)
    this.current=loose(1,start,startYaw)
    this.sit=this.y=this.walk=this.age=0
    this.fresh=false
    this.motion={kind:from?(to?'shift':'leave'):'enter',table:true,item,target,to,start,end,
      age:0,startYaw,turn,duration:turn+.325*steps,steps,fold:from?1:0}
    this.moveAlongTable(this.motion,0)
  }
  moveAlongTable(m,dt){
    const t=clamp(((m.age+=dt)-m.turn)/(m.duration-m.turn))
    // 并步。靠目的地的脚先迈，另一只脚跟上，支撑脚始终停在原处。
    const cycles=t*m.steps,n=Math.floor(cycles),u=2*(cycles-n)
    const lead=smooth(u),follow=smooth(u-1),p=(n+(lead+follow)/2)/m.steps
    const dx=m.end[0]-m.start[0],dz=m.end[1]-m.start[1],yaw=m.item.yaw
    const x=Math.cos(yaw)*dx-Math.sin(yaw)*dz,z=Math.sin(yaw)*dx+Math.cos(yaw)*dz
    const d=(lead-follow)/2/m.steps/PET_SCALE
    const step=distance(this.pos,[m.start[0]+dx*p,m.start[1]+dz*p])
    this.x=m.start[0]+dx*p;this.z=m.start[1]+dz*p
    const toward=m.kind==='enter'?p:m.kind==='leave'?1-p:1
    m.fold=smooth(toward/.69)
    if(m.kind==='shift')m.lean=mix(+(m.item.key==='cube'),+(m.to.key==='cube'),p)
    m.anticipation=.29*smooth((toward-.75)*4)
    this.yaw=angle(m.startYaw,yaw,m.turn?smooth(m.age/m.turn):1)
    this.stride+=step*Math.PI/FOOTSTEP
    this.walk=.71*smooth(cycles/.44)*smooth((m.steps-cycles)/.44)
    m.side={x:x*d,z:z*d,lead:Math.sign(x),swing:(u<1?1:-1)*.094*Math.sin(u*Math.PI)**2}
    if(t<1)return
    const target=this.pending||m.target
    this.pending=null
    if(!m.to){
      this.settle(loose(1,m.end,this.yaw))
      this.plan(target)
    }else this.atTable(m.to,target)
  }
  atTable(item,target){
    if(item.key!==target.key&&target.key!=='sofa'){
      this.tableStep(item,target)
      return
    }
    this.current=item
    this.yaw=item.yaw
    this.walk=this.age=0
    const take=item.key===target.key
    this.transfer(take,target)
    const m=this.motion
    m.delay=m.carry=m.grasp=m.taste=0
    m.age=(take?emptyHands:1-emptyHands)*m.duration
    this.collect(m,0)
  }
  collect(m,dt){
    // 正放取回，倒放归位。只有双手已经抵达桌面才提起物品。
    m.age+=dt
    let t=clamp((m.age-m.delay)/m.duration)
    // 在起跳前的最后一个渲染帧改口，也要能在地面转向。
    if(m.take&&m.kind==='collect'&&this.pending&&this.pending.key!==this.key&&
       (m.age-dt)/m.duration<=.683)t=Math.min(t,.683)
    const p=m.take?t:1-t
    m.taste=m.delay?smooth(1-m.age/m.delay):0
    this.age=m.take?0:m.freeze
    if(m.kind==='serve'){
      m.grasp=smooth((p-.021)/.435)
      m.carry=smooth((p-.473)/.504)
      if(t<1)return
      const next=this.pending||(!m.take?m.target:null)
      this.pending=null
      if(m.take){
        this.settle(this.current)
        if(next)this.request(next,false)
      }else if(next.key==='dine')this.transfer(true,this.current)
      else this.transition(this.current,false,next)
      return
    }
    const reach=tableSpot(this.key)
    // 取物途中改口，若尚在桌边，沿原轨迹收手或放回物品，不带着它回座位。
    if(m.take&&this.pending&&this.pending.key!==this.key&&p>=emptyHands&&p<=.683){
      m.take=false;m.target=this.pending;this.pending=null
      m.age=(1-p)*m.duration
    }
    const nextAtTable=this.pending||m.target
    if(!m.take&&nextAtTable.key!=='sofa'&&p<=emptyHands&&this.y<.001&&this.sit===0){
      this.pending=null
      this.atTable(this.current,nextAtTable)
      return
    }
    const down=smooth((p-.035)/.246),up=smooth((p-.683)/.269)
    const across=down-up
    const a=this.current
    this.x=mix(a.spot[0],reach[0],across)
    this.z=mix(a.spot[1],reach[1],across)
    this.sit=1-smooth(down*1.47)+smooth((up-.32)/.68)
    m.air=across>=1?0:Math.sin(across*Math.PI)
    m.anticipation=.32*Math.sin(Math.PI*clamp((p-.237)/.103))**2+
      .59*Math.sin(Math.PI*clamp((p-.572)/.151))**2
    this.y=a.base*(1-across)+m.air*(p<.46?.27:.32)
    m.carry=smooth((p-.472)/.157)
    m.grasp=smooth((p-.283)/.181)
    if(t<1)return
    const next=this.pending||(!m.take?m.target:null)
    this.pending=null
    this.settle(m.take?a:intent('sofa'))
    this.fresh=false
    if(next)this.request(next,false)
  }
  plan(target){
    const cross=this.floor!==target.floor
    const to=cross?landing[this.floor]:target.anchor
    const path=route(this.floor,this.pos,to)
    if(!path){this.settle(loose(this.floor,this.pos,this.yaw));return false}
    if(distance(this.pos,to)<.001)this.arrive(target)
    else {
      const face=cross?(this.floor===1?Math.PI:0):isBed(target.key)?1.727:target.yaw
      const pathClock=walkPath(this.floor,this.pos,this.yaw,path,face)
      this.motion={kind:'walk',pathClock,target,age:0}
    }
    return true
  }
  arrive(target){
    if(this.floor!==target.floor){
      this.motion={kind:'stairs',to:target.floor,from:this.floor,target,age:0,initialYaw:this.yaw}
    }else if(byTable(target.key))this.tableStep(null,target)
    else if(target.base)this.transition(target,true,target)
    else {
      const left=this.yaw
      this.settle(target);this.yaw=left
    }
  }
  transition(item,enter,target){
    this.motion={kind:enter?'enter':'leave',item,target,age:0,initialYaw:this.yaw,
      duration:isBed(item.key)?bedTime(item.key):seatTime}
  }
  climb(m,dt){
    const from=landing[m.from],to=landing[m.to]
    const t=clamp((m.age+=dt)/flightTime)
    const k=stairPose(m.age,from,to,m.to===2)
    this.x=stairs.x;this.z=k.z;this.y=k.y
    this.yaw=angle(m.initialYaw,m.to===2?Math.PI:0,smooth(m.age/.29))
    this.stride=k.step;m.stepping=k.amount
    this.walk=smooth(m.age/.168)*smooth((flightTime-m.age)/.172)
    this.floor=this.y>=H*.54?2:1
    if(t>=1){
      this.settle(loose(m.to,to,this.yaw))
      this.plan(this.pending||m.target);this.pending=null
    }
  }
  poseTransition(m,dt) {
    const a=m.item,enter=m.kind==='enter'
    const t=clamp((m.age+=dt)/m.duration)
    if(isBed(a.key)){
      const b=bedMotion(a,enter,t*m.duration,m.initialYaw,m.sharedBed)
      m.bedding=b.bedding;m.anticipation=b.crouch;m.air=b.air;m.rock=b.rock
      this.x=b.x;this.y=H+b.y;this.z=b.z;this.yaw=b.yaw
      this.walk=0;this.sit=b.sit;this.nap=b.nap
    }else this.seatMotion(m,a,t,enter)
    if(t<1)return
    if(enter||m.sharedBed){
      this.settle(m.sharedBed?m.target:a)
      if(this.pending)this.request(this.pending,false)
    }else{
      this.settle(loose(a.floor,a.anchor,this.yaw))
      this.plan(this.pending||m.target);this.pending=null
    }
  }
  seatMotion(m,a,t,enter){
    const k=hop(a,t,enter)
    m.hop=k;m.anticipation=k.crouch;m.air=k.air
    m.slide=k.slide;m.armLift=k.armLift;m.fold=k.fold
    this.x=k.x;this.z=k.z;this.y=ground(a.floor)+k.y
    this.yaw=angle(m.initialYaw,a.yaw,smooth(t*2.97))
    this.walk=0;this.sit=k.sit;this.nap=0
  }
  advance(dt) {
    if(this.frozen)return
    this.elapsed+=dt;this.age+=dt;if(!this.motion)this.wave=Math.max(0,this.wave-dt)
    const m=this.motion
    if(!m){
      // 另记实际落键时间。等手伸到键盘上再写，挥手时停笔，手放回原位才续写。
      if(this.key==='desk'&&!this.wave)this.deskAge+=this.fresh?Math.max(0,Math.min(dt,this.age-.49)):dt
      if(this.age>.49)this.fresh=false
      if(this.replyTurn)this.turnStep(dt)
      else this.yaw=angle(this.yaw,this.current.yaw,1-Math.exp(-7.5*dt))
      if(this.sequence)this.continuePlan(dt)
      else if(this.auto&&this.elapsed>=Math.max(this.next,this.hold)){
        const hour=this.hour()
        const night=hour<6||hour>=23
        if(!this.agenda.length||night||this.agenda[0]==='sleep'){
          this.agenda=schedule(hour,this.random,this.key,this.floor,this.recent,this.elapsed-this.lastMeal>2700)
        }
        const action=this.agenda.shift()
        if(!action){this.next=this.elapsed+50;return}
        this.issue(action,false)
      }
    }else if(m.table)this.moveAlongTable(m,dt)
    else if(m.kind==='collect'||m.kind==='serve')this.collect(m,dt)
    else if(m.kind==='release'){
      if(this.replyTurn)this.turnStep(dt,true)
      if((m.age+=dt)>=m.duration){
        const goal=this.pending||m.target
        this.pending=null
        this.settle(loose(this.floor,this.pos,this.yaw))
        this.plan(goal)
      }
    }else if(m.kind==='handoff'){
      if((m.age+=dt)>=m.duration){
        this.settle(m.target)
        if(this.pending)this.request(this.pending,false)
      }
    }else if(m.kind==='stairs')this.climb(m,dt)
    else if(m.kind==='walk'){
      const here=walkPose(m.pathClock,m.age+=dt)
      this.x=here.p[0];this.z=here.p[1];this.yaw=here.yaw
      this.stride=here.step;this.walk=here.walk
      m.pace=here
      if(m.age>=m.pathClock.duration)this.arrive(m.target)
    }else this.poseTransition(m,dt)
  }
  tick(seconds){
    if(!Number.isFinite(seconds)||seconds<=0)return
    for(let left=seconds;left>0;left-=1/30)this.advance(Math.min(left,1/30))
  }
  get pose(){
    if(this.motion?.bedding?.device)return 'bedphone'
    if(['collect','serve','handoff','release'].includes(this.phase))return this.key
    if(this.motion?.table)return this.walk>.05?'walk':'stand'
    if(((this.phase==='leave'&&this.key!=='dine')||this.motion?.sharedBed)&&this.motion.age<.36)return this.key
    if(this.motion)return this.walk>.05?'walk':'stand'
    return this.key
  }
  options(){
    const m=this.motion
    const putAway=this.phase==='leave'||this.phase==='handoff'||this.phase==='release'||m?.sharedBed
    const weight=this.fresh?smooth(this.age/.49):1
    let puzzle,tea,meal
    if(m?.kind==='collect'){
      const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
      const pt=this.key==='drink'?teaSpot:puzzleSpot
      const x=(pt.x-this.x)/PET_SCALE,z=(pt.z-this.z)/PET_SCALE
      const item={x:x*c-z*s,y:(pt.y-this.y)/PET_SCALE,z:x*s+z*c,yaw:pt.angle-this.yaw,
        carry:m.carry,grasp:m.grasp,clear:smooth((this.y-.04)/.159)}
      if(this.key==='drink')tea={...item,taste:m.taste}
      else puzzle={...item,size:puzzleSpot.size/PET_SCALE}
    }
    if(m?.kind==='serve'){
      const local=([x,y,z])=>[(x-this.x)/PET_SCALE,(y-this.y)/PET_SCALE,(z-this.z)/PET_SCALE]
      meal={bowl:local(mealSpot.bowl),sticks:local(mealSpot.sticks),rotation:mealSpot.rotation,
        carry:m.carry,grasp:m.grasp,taste:m.taste}
    }
    // 进出座椅时动作名会经过 stand 和 walk，座位类型保持到过渡结束。
    const deskAge=this.deskAge
    const typing=this.pose==='desk'?[keystroke(deskAge,-1),keystroke(deskAge,1)]:null
    // 床板和坐垫前的最后半步也要收尾。走出狭窄区域后再展开。
    const rest=this.floor===1?sofa:bed
    const c=Math.cos(rest.angle||0),d=Math.sin(rest.angle||0)
    const x=this.x-rest.x,z=this.z-rest.z
    const edge=Math.hypot(Math.max(0,Math.abs(c*x-d*z)-rest.w/2),Math.max(0,Math.abs(d*x+c*z)-rest.d/2))
    const fridge=this.floor===1?smooth((.825-Math.hypot(Math.max(0,Math.abs(this.x+1.128)-.46),this.z+2.927))/.37)
      *smooth((Math.cos(this.yaw)+.21)/.99):0
    const narrow=Math.max(smooth((.97-edge)/.33),1.64*fridge)*(1-this.sit)*(1-this.nap)
    const away=this.floor===2?smooth((1.101-Math.hypot(this.x-bedStep.x,this.z-bedStep.z))/.351)
      *smooth((-Math.sin(this.yaw)+.162)/.813)*(1-this.nap):0
    return {side:m?.side||0,narrow,lean:m?.lean,seat:m?.item?.key??this.key,slide:m?.slide??0,armLift:m?.armLift??0,
      fold:m?.kind==='collect'?1:(m?.fold??0),typing,deskAge,step:this.stride,walk:this.walk,pace:m?.pace??this.replyTurn?.pace,
      nap:this.nap,sit:this.sit,time:this.elapsed,puzzle,tea,meal,
      sheets:m?.bedding??bedStill(this.key),atStool:Math.max(m?.bedding?.tail||0,away),
      hold:m?.bedding?.device?smooth((m.bedding.device-.133)/.79):weight*(putAway?smooth(1-m.age/.36):1),
      air:m?.air??0,hop:m?.hop,
      brace:m?.shuffle??0,push:m?.push??0,rock:m?.rock??0,crouch:m?.anticipation??0,
      climb:m?.stepping??0,ascending:m?.to===2,flight:this.stairs?clamp(m.age/flightTime):0,
      footing:this.stairs?{z:this.z,y:this.y+runnerLift(this.z,this.y,this.walk),yaw:this.yaw}:null,
      greet:this.wave>0&&!this.motion&&this.key!=='sleep',waveTime:2.1-this.wave,
      greeting:this.motion||this.key==='sleep'?0:smooth((2.1-this.wave)*3.75)*smooth(this.wave*3.75),climbing:this.stairs}
  }
}
