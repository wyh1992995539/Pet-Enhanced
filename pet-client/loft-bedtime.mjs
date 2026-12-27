// 入床、起身和在床上看手机共用一个连续时间轴。坐起点是稳定姿态，可在此停留。
import { known,bedStep,bedside,bed } from './loft-layout.mjs'

const {PI,sin,cos,atan2}=Math
const TAU=2*PI
const clamp=t=>Math.min(1,Math.max(0,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const {bedphone:page,sleep:rest}=known
const sitting=3.864,asleep=5.591,handling=1.122
export const isBed=key=>key==='sleep'||key==='bedphone'
export const bedTime=(key,shared=false)=>shared?handling+asleep-sitting:key==='sleep'?asleep:sitting+handling
export const bedStill=key=>key==='sleep'?{cover:1,lap:0,open:0,nap:1,perch:0}:
  key==='bedphone'?{cover:0,lap:1,open:0,nap:0,perch:1,device:1}:null

const width=1.42,head=known.sleep.spot[0]-bed.x
export function quiltPoint(u,t,mode='flat') {
  const i=u*2-1,xx=i*1.652
  const over=Math.max(0,Math.abs(xx)-width+.061)
  const x=Math.sign(i)*(Math.min(Math.abs(xx),width-.061)+.134*Math.tanh(over*8.8))
  const a=x-head
  const shoulder=Math.exp(-((a/.482)**2)),sides=smooth((1.413-Math.abs(x))/.412)
  const fall=1-smooth((t+.011)/.477)
  const drape=(1-smooth((t-.066)/.24))*sides
  const ridge=.021*Math.sin(i*39+t*5)+.013*Math.sin(i*13+t*7)
  const quiltT=.5-.5*Math.cos((16*u+13.34*t)*TAU)
  const quiltS=.5-.5*Math.cos((16*u-13.34*t)*TAU)
  const arm=mode==='open'?1:0,lap=mode==='lap'?1:0,sleep=mode==='cover'?1:0
  const puff=mode==='tug'||mode==='breath'
  const rim=Math.exp(-(((Math.abs(a)-.233)/.161)**2))
  // 被角贴近锁骨，在两只前臂下各收出一个弧口。
  const armrest=Math.exp(-(((Math.abs(a)-.152)/.091)**2))*(1-smooth((t-.006)/.121))
  // 被口绕过枕边的软座，手握的中央一段仍可拉到下巴。
  const pocket=.426*Math.exp(-(((x-.311)/.337)**4))*(1-smooth((t+.017)/.423))
  const z=-1.986+2.68*t+.018*Math.cos(9*u)*(1-t)+pocket*(1-lap*.772-arm)
    +fall*(arm*(.884-.519*smooth((x-.011)/1.341)-.311*smooth((x+.586)/.233)*shoulder)
      +lap*(.239+.25*shoulder)+sleep*(.062-.069*shoulder-.058*rim+.085*armrest))
  const fold=arm*(.103+.029*Math.cos(i*23+t*7))*(1-smooth((t-.099)/.261))
  const body=(lap*.158+sleep*(.276+.031*smooth((Math.abs(a)-.108)/.18)))*shoulder*(1-smooth((t-.047)/.283))
  const hem=.029*Math.exp(-(((t-.034)/.061)**2))
  const hollow=sleep*.012*Math.exp(-(((Math.abs(a)-.097)/.068)**2)-(((t-.021)/.052)**2))
  const y=.776-hollow+sleep*(.019*shoulder-.041*armrest)+.015*Math.cos(i*5)*Math.cos(t*10)+.009*Math.sin(i*16+t*21)+.011*quiltT*quiltS
    -over*1.064*clamp(over*7)-Math.max(0,z-.173)**1.228*.94+ridge*(.34+over*5.7)+body+hem+fold
    +drape*.014*Math.sin(21*x+8*t)*(lap+sleep)
  if(puff){
    const height=mode==='tug'?.115*(1-smooth((t-.006)/.151)):.01*(1-smooth((t-.042)/.211))
    return [x,y+height*shoulder,z>.172?.172+.263*Math.tanh((z-.172)*5.3)+ridge:z]
  }
  return [x,y,z>.172?.172+.263*Math.tanh((z-.172)*5.3)+ridge:z]
}

// 织物、手腕和被沿使用一条关键帧曲线。接触点取包边顶部，
// 再按手掌的厚度偏移，两个手分别取样以保留左右细小的高度差。
export function quiltGrip(s,x,breath=0,t=.005){
  const u=.5+(x-bed.x)/3.304
  const p=quiltPoint(u,t)
  let y=p[1]+.011+.021*sin(PI*(t+.006)/.08)**.64,z=p[2]
  function add(mode,amount){
    if(!amount)return
    const q=quiltPoint(u,t,mode)
    y+=(q[1]-p[1])*amount
    z+=(q[2]-p[2])*amount
  }
  add('open',s.open)
  add('lap',s.lap)
  add('cover',s.cover)
  add('tug',s.tug)
  add('breath',(s.cover||0)*breath)
  return [x,y,z]
}

export function bedMotion(item,enter,age,firstYaw,shared=false){
  const end=bedTime(item.key,shared)
  const cursor=enter?age:end-age
  // 坐稳后单独留一段伸手时间。手机完全归位后才抓被子，反向也一样。
  const device=shared?1-clamp(cursor/handling):item.key==='bedphone'?clamp((cursor-sitting)/handling):0
  const t=shared?sitting+Math.max(0,cursor-handling):item.key==='bedphone'?Math.min(sitting,cursor):cursor
  const progress=(a,b)=>clamp((t-a)/(b-a))
  const ease=(a,b)=>smooth(progress(a,b))
  const bump=(a,b)=>sin(PI*progress(a,b))**2
  const gate=(a,b,c,d)=>ease(a,b)*(1-ease(c,d))
  const dir=enter?1:-1

  // 踏凳的第一跳按落差和腾空时间求抛物线，落地先压膝，再伸手扶住床垫。
  const airTime=progress(.342,.878),jump=4*airTime*(1-airTime)
  const crouch=.874*bump(.049,.359)+.647*bump(.851,1.166)
  const air=.924*jump
  const step=bedStep.x+(enter?.061:-.084)
  const near=mix(bedside[0],step,mix(airTime,smooth(airTime),.437))
  const rise=ease(1.13,1.702),mount=ease(1.311,1.826),pull=bump(1.188,1.743)
  const knee=gate(1.212,1.62,2.912,3.522)
  // 两手和膝盖先后换支撑，沿床侧向枕边移动。转身时减小横向速度。
  const carry=progress(1.709,2.963),beat=carry*PI*3
  const passing=(carry-.045*sin(beat*2)/PI)
  const move=mix(carry,smooth(passing),.873)
  const rocks=sin(beat)*sin(PI*carry)
  const lap=ease(2.929,3.522)
  const sleep=ease(4.221,5.434)
  const perch=lap*(1-sleep)
  const x=mix(mix(near,-.612,mount),page.spot[0]-.043,move)+.043*ease(2.922,3.448)
  const z=mix(bedside[1],page.spot[1],ease(1.191,3.272))+.029*rocks+sleep*(rest.spot[1]-page.spot[1])
  const base=mix(bedStep.h*airTime+.322*jump,.618,rise)+.083*pull+.009*rocks**2
  const y=mix(base,page.base,lap)+.022*bump(2.937,3.557)-.004*bump(3.463,3.778)+sleep*(rest.base-page.base)
  const look=dir>0?1.727:-1.326
  const align=enter?look+atan2(sin(firstYaw-look),cos(firstYaw-look))*(1-ease(0,.289)):look
  const yaw=mix(mix(align,dir*1.389,ease(2.311,2.834)),page.yaw,ease(2.746,3.494))
    +.081*rocks-sleep*page.yaw

  // 被角先向床尾收拢，再由膝头提到胸口。掖好被角后才完全闭眼。
  const unfold=ease(.984,1.686)
  const tuck=ease(3.272,3.786),cover=ease(4.106,5.247)
  const bedding={x,y,z,yaw,device,t,shared,sleeping:item.key==='sleep',
    open:unfold*(1-tuck),lap:tuck*(1-cover),cover,nap:sleep,perch,
    hand:gate(.811,1.155,1.522,1.779),knee,beat,rocks,dir,
    lean:gate(.859,1.311,2.873,3.442),seat:lap,
    tug:bump(3.237,3.811)+bump(4.102,5.329),
    grip:item.key==='sleep'&&!shared?gate(3.068,3.356,5.047,5.445):
      gate(3.068,3.356,3.613,3.857)+gate(3.918,4.233,5.047,5.445),
    openArm:gate(1.507,1.769,2.853,3.218),turn:ease(2.61,3.476),hop:airTime,
    mount:gate(1.021,1.244,1.784,2.119),sweep:gate(2.607,2.932,3.553,3.771)}
  if(!enter&&t<2.893){
    // 醒来先面向床沿坐好，伸脚探向踏凳。脚离开床边后再下放，尾鳍同时向内卷。
    const shift=ease(1.725,2.142),over=ease(1.174,1.833)
    const edge=ease(1.124,1.649),sit=gate(1.169,1.739,1.934,2.52)
    const advance=ease(1.981,2.667)
    const at=mix(near,-.773,over)+.195*shift
    const raised=mix(bedStep.h*airTime+.322*jump,page.base+.005,edge)+.067*bump(1.221,1.763)
    const slide=mix(at,x,advance),level=mix(raised,y,ease(1.936,2.508))+.025*bump(1.925,2.596)
    const tail=gate(0,.143,1.824,2.206)
    const kneel=ease(1.93,2.509)
    Object.assign(bedding,{x:slide,y:level,hand:0,tail,seat:sit,knee:kneel,
      lean:gate(1.147,1.488,1.589,1.841)*.27+gate(1.914,2.53,2.873,3.442),
      sideSeat:sit,feet:ease(1.647,2.089),sweep:Math.max(bedding.sweep,gate(1.706,1.908,2.481,2.751)),
      openArm:bedding.openArm*kneel,perch:sit,mount:0,edge:gate(1.256,1.564,1.945,2.51)})
    return {x:slide,y:level,z,yaw,air,crouch,sit,nap:0,rock:rocks,bedding}
  }
  return {x,y,z,yaw,air,crouch,sit:perch,nap:sleep,rock:rocks,bedding}
}
