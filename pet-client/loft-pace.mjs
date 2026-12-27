// 把导航折线变成一条按路程计时的短轨迹。拐弯时先看向前方再换脚，
// 大幅度的起止转向在原地完成，不让刚落地的脚跟一下划过半个圆。
import { direct,distance } from './loft-path.mjs'
import { FOOTSTEP } from './loft-stride.mjs'

const {PI,sin,cos,atan2,abs,min,max,sqrt}=Math
const clamp=x=>min(1,max(0,x))
const ease=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+(b-a)*t
const arc=(a,b)=>atan2(sin(b-a),cos(b-a))
const blend=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)]
function corners(floor,raw){
  const line=[raw[0]]
  for(let i=1;i<raw.length-1;i++){
    const a=raw[i-1],b=raw[i],c=raw[i+1]
    const before=distance(a,b),after=distance(b,c)
    let r=min(.473,.438*min(before,after)),rounded=false
    for(;r>.019;r*=.57){
      const start=blend(b,a,r/before),end=blend(b,c,r/after),piece=[start]
      let free=true
      const n=max(3,Math.ceil(r/.022))
      for(let j=1;j<=n;j++){
        const t=j/n,pt=blend(blend(start,b,t),blend(b,end,t),t)
        if(!direct(floor,piece.at(-1),pt)){free=false;break}
        piece.push(pt)
      }
      if(free){line.push(...piece);rounded=true;break}
    }
    if(!rounded)line.push(b)
  }
  line.push(raw.at(-1))
  return line
}

function mark(line){
  let length=0
  const marks=[{p:line[0],d:0}]
  for(let j=1;j<line.length;j++){
    const a=line[j-1],b=line[j],d=distance(a,b)
    if(d<1e-9)continue
    const n=Math.ceil(d/.04)
    for(let k=1;k<=n;k++)marks.push({p:blend(a,b,k/n),d:length+d*k/n})
    length+=d
  }
  // 极短的路径也必须有加速和减速的余地。
  if(marks.length===2)marks.splice(1,0,{p:blend(line[0],line.at(-1),.5),d:length*.5})
  return marks
}

function pointAt(marks,d,i){
  if(d<=0)return marks[0].p
  if(d>=marks.at(-1).d)return marks.at(-1).p
  while(i>0&&marks[i].d>d)i--
  while(i+1<marks.length-1&&marks[i+1].d<d)i++
  const a=marks[i],b=marks[i+1]
  return blend(a.p,b.p,(d-a.d)/(b.d-a.d))
}
function heading(marks,d,i){
  const a=pointAt(marks,d-.234,i),b=pointAt(marks,d+.234,i)
  return atan2(b[0]-a[0],b[1]-a[1])
}
function timePath(marks){
  // 以速度平方约束弯道和制动距离，由前往后加速，反向一遍提前减速。
  for(let i=0;i<marks.length;i++){
    const a=marks[i],b=marks[i-1],d=a.d
    const yaw=heading(marks,d,i)
    const speed=1.061+.168*ease((-a.p[1]-4.12)/1.65)
    a.yaw=b?b.yaw+arc(b.yaw,yaw):yaw
    a.bend=arc(heading(marks,d-.16,i),heading(marks,d+.24,i))
    const curve=abs(a.bend)
    a.lead=arc(yaw,heading(marks,d+.344,i))
    a.speed=b?min(speed/(1+.359*curve),sqrt(b.speed**2+8.4*(d-b.d))):0
    if(!b)continue
    const angular=abs(a.yaw-b.yaw)
    if(angular>.00001)a.speed=min(a.speed,5.431*(a.d-b.d)/angular)
  }
  marks.at(-1).speed=0
  for(let i=marks.length-2;i>0;i--){
    const a=marks[i],b=marks[i+1]
    a.speed=min(a.speed,sqrt(b.speed**2+7.393*(b.d-a.d)))
  }
  marks[0].t=0
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i]
    const dt=2*(b.d-a.d)/(b.speed+a.speed)
    b.t=a.t+dt
  }
}

// 两次换步对齐约九十度，转过身用四次。先抬离转向更近的那只脚。
export function pivotPose(angle,at){
  const count=abs(angle)>1.741?4:2
  const t=clamp(at),n=t*count
  const k=min(count-1,Math.floor(n)),w=n-k,dir=angle<0?-1:1
  const easeStep=ease(w),pair=Math.floor(k/2)
  const yaw=angle*ease((t-.064)/.902)
  const progress=2*(pair+(k%2?1:easeStep))/count
  const other=2*(pair+(k%2?easeStep:0))/count
  const rise=sin(PI*w)**2*min(1,abs(angle)*1.08)
  const shift=-.033*dir*sin(n*PI)*min(1,abs(angle))
  const lead=dir*min(1,abs(angle)*.872)*sin(PI*clamp(t/.844))**1.3
  // 发梢在头部转过一小段后才跟上，回正前会有一次很轻的反向摆动。
  const lag=dir*min(1,abs(angle)*.68)*sin(PI*t)**1.13*(1-.92*ease((t-.57)/.23)-.958*ease((t-.733)/.181))
  return {yaw,dir,lead,rise,shift,lag,free:dir*(k%2?-1:1),
    near:arc(yaw,angle*progress),far:arc(yaw,angle*other)}
}
function pivot(a,b){
  const delta=arc(a,b),size=abs(delta)
  return {start:a,delta,duration:size<.328?0:.187+.184*size}
}
function spin(p,t){
  const turn=pivotPose(p.delta,t/p.duration)
  return {yaw:p.start+turn.yaw,turn,lead:.468*turn.lead,lean:0,lag:turn.lag}
}
// 看海、看鱼时从背面叫她，先看过来，再换脚。只在招呼开始时选一次方向，
// 避免拖着镜头走时角色原地打转。鱼缸旁只转约九十度，给鲸尾留出墙边的空间。
export function glanceBack(home,visitor,byGlass){
  const direction=arc(home,visitor)
  const limit=byGlass?1.554:2.642
  const size=min(limit,max(0,abs(direction)-.354))
  const delta=size<.384?0:Math.sign(direction)*size
  const duration=delta?.273+.222*size:0
  return {visitor,delta,duration,start:home,age:0,wait:1.48,back:false,amount:0}
}
export function answering(q,dt,leaving){
  q.wait-=dt
  q.age+=dt
  const t=max(0,q.age-.083)
  q.amount=q.back?1-ease(t/.467):ease(q.age/.239)
  const moving=t<q.duration
  q.pace=moving?spin(q,t):null
  q.yaw=q.pace?.yaw??(q.start+q.delta)
  if(leaving||moving||q.wait>0&&!q.back)return true
  if(q.back)return t<.467
  q.back=true;q.start=q.yaw;q.delta=-q.delta;q.age=0
  return true
}
export function walkPath(floor,start,yaw,path,goalYaw){
  const marks=mark(corners(floor,[start,...path]))
  timePath(marks)
  const end=marks.at(-1)
  const first=pivot(yaw,marks[0].yaw),last=pivot(end.yaw,goalYaw)
  const steps=max(1,Math.round(end.d/FOOTSTEP))
  return {marks,first,last,steps,duration:first.duration+end.t+last.duration}
}
export function walkPose(track,age){
  const {first,last,steps,marks}=track,end=marks.at(-1),t=age-first.duration
  if(t<0)return {p:marks[0].p,walk:0,step:.5*PI,...spin(first,age)}
  if(last.duration&&t>end.t)return {p:end.p,walk:0,step:PI*(steps+.5),...spin(last,t-end.t)}
  let lo=0,hi=marks.length-1
  while(hi-lo>1){
    const i=(lo+hi)>>1
    if(marks[i].t<=t)lo=i
    else hi=i
  }
  const a=marks[lo],b=marks[hi],dt=b.t-a.t
  const w=clamp((t-a.t)/dt)
  const u=clamp((a.speed+.5*(b.speed-a.speed)*w)*w*dt/(b.d-a.d))
  const d=mix(a.d,b.d,u)
  const start=ease(d/.112),stop=ease((end.d-d)/.158)
  const walk=start*stop,step=PI*(.5+steps*d/end.d)
  const bend=mix(a.bend,b.bend,u)
  let yaw=mix(a.yaw,b.yaw,u)
  if(!first.duration)yaw-=first.delta*(1-ease(t/.214))
  if(!last.duration)yaw+=last.delta*(1-ease((end.t-t)/.243))
  const lead=mix(a.lead,b.lead,u)*min(1,walk*2)
  return {p:blend(a.p,b.p,u),walk,step,turn:null,yaw,lead:max(-.81,min(.81,lead)),
    lean:max(-1,min(1,bend))*walk,lag:max(-.65,min(.65,bend*.641))*walk,
    span:min(FOOTSTEP*1.012,end.d/steps)}
}
