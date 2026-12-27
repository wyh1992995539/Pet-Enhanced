// 房间长度单位为米，关节使用角色本地单位。脚底接触按两条腿分别计算。
import { H,stairs,landing } from './loft-layout.mjs'
import { up,down,knots,treads } from './loft-gait.mjs'
export const PET_SCALE=.46
export const FOOTSTEP=.242
const upper=.257,lower=.22,heel=.106
const {PI,cos,sin,min,max,hypot,atan2,sqrt}=Math
const clamp=t=>min(1,max(0,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const mix=(a,b,t)=>a+t*(b-a)
const cosAngle=x=>Math.acos(min(1,max(-1,x)))

export const run=(stairs.start-stairs.end)/stairs.count,rise=H/stairs.count
const turn=.254,period=.309,carpet=.0115
const zero=stairs.start+run*.5
const bottom=1.5,top=3.5
export const flightTime=turn*2+period*(treads+bottom+top)
const toe=.0305
export function treadAt(z){
  if(z<stairs.end-.005)return H
  const level=Math.ceil((stairs.start+toe-z)/run)
  return level<1?0:rise*min(treads,level)+carpet
}
// 按相同楼梯坐标展开两端上步、收步和中间的周期。位置在足底前沿的
// 实际踏面上求解，鞋尖抬起时不会让另一只脚随角色原点一起向前漂。
function bank(data,dir){
  const count=(treads+bottom+top)*knots
  const frames=[]
  for(let i=0;i<=count;i++){
    const index=i+(dir>0?-1:-treads-3)*knots
    const p=dir*(index/knots-.5)
    let row,level=0,shift=0,swap=false
    if(p<=1){
      row=data.base[index+(dir>0?knots:knots/2)]
    }else if(p>=treads-1){
      row=data.top[index-dir*treads*knots+(dir>0?knots/2:knots*3)]
      shift=treads*run;level=H+carpet
    }else{
      const n=Math.floor(index/knots)
      row=data.cycle[index-n*knots]
      shift=dir*n*run;level=dir*n*rise+carpet
      swap=n%2!==0
    }
    const j=swap?5:2,k=swap?2:5
    frames.push([zero+toe-shift-dir*row[0]*.00001,level+row[1]*.00001,
      row[j]*.00001,row[j+1]*.00001,row[j+2]*.00001,row[k]*.00001,row[k+1]*.00001,row[k+2]*.00001])
  }
  return frames
}
const ascent=bank(up,1),descent=bank(down,-1)
function sample(p,ascending){
  const frames=ascending?ascent:descent
  const mark=max(0,min(frames.length-1,(ascending?p+bottom:treads+top-p)*knots))
  const n=Math.floor(mark),u=mark-n
  const a=frames[max(0,n-1)],b=frames[n],c=frames[min(n+1,frames.length-1)],d=frames[min(n+2,frames.length-1)]
  // Catmull-Rom 插值与帧率无关，髋膝与鞋尖共用时钟，调速或暂停不影响支撑点。
  return b.map((x,i)=>x+.5*u*(c[i]-a[i]+u*(2*a[i]-5*x+4*c[i]-d[i]+u*(-a[i]+3*x-3*c[i]+d[i]))))
}

export function runnerLift(z,y,walk){
  const mat=smooth((z-stairs.end+.36)/.16)
  return carpet*smooth(y/rise)*mat+.010*4*walk*(1-walk)
}

function reference(p,low,high){
  if(p<0)return mix(zero,low,-p/bottom)
  if(p>treads)return mix(zero-run*treads,high,(p-treads)/top)
  return zero-run*p
}
// 路径与相机采用不带重心起伏的参考线。真正的脚底和髋部位置由关节曲线还原。
export function stairPose(age,from,to,ascending){
  const clock=ascending?age:flightTime-age
  const p=max(-bottom,min(treads+top,(clock-turn)/period-bottom))
  const z=reference(p,ascending?from[1]:to[1],ascending?to[1]:from[1])
  const y=clamp(p/treads)*H
  return {z,y,amount:1,step:p*PI,progress:p}
}

export function balance(phase,climb=0,ascending=true,referenceZ){
  if(climb){
    const p=phase/PI,q=sample(p,ascending),y=H*clamp(p/treads)
    const z=referenceZ??reference(p,landing[1][1],landing[2][1])
    return {q,x:-.012*cos(phase),y:(q[1]-y-runnerLift(z,y,1))/PET_SCALE-.004,
      z:(ascending?-1:1)*(q[0]-z)/PET_SCALE,turn:0}
  }
  const shift=sin(phase)
  const drop=.036+.058*cos(phase)**2
  return {x:.037*shift,y:.578-drop,z:0,turn:-.034*cos(phase)}
}
export function foot(phase,s,body,climb=0,ascending=true,span=FOOTSTEP){
  if(climb){
    const q=body.q??sample(phase/PI,ascending),k=s<0?2:5
    const thigh=q[k],knee=q[k+1],roll=q[k+2]
    const lift=body.y+.004-upper*cos(thigh)-lower*cos(thigh+knee)-heel
    return {thigh,knee,ankle:roll-thigh-knee,sway:body.x*-.932,lift,planted:s*cos(phase)<0}
  }
  const cycle=((phase/PI+(s===1?0:1))%2+2)%2
  const u=max(0,cycle-1),lift=sin(PI*u)**2
  // 离地和着地瞬间，鞋相对于身体向后运动的速度和步速相等。
  // 支撑、后蹬、回摆共用一条连续的速度曲线。
  const z=(cycle<1?.5-cycle:2*smooth(u)-u-.5)*span/PET_SCALE
  const y=lift*.137,roll=lift*(.064+.332*sin(2*PI*u))
  const advance=z+.124*s*sin(body.turn)
  const height=body.y+.004-heel-y
  const d=min(upper+lower,hypot(height,advance))
  const thigh=-atan2(advance,height)-cosAngle((d*d+upper*upper-lower*lower)/(2*d*upper))
  const knee=cosAngle((d*d-upper*upper-lower*lower)/(2*upper*lower))
  return {thigh,knee,ankle:roll-thigh-knee,sway:-atan2(body.x,height),lift:y,planted:cycle<=1}
}

// 脚尖的转向和腰部转向分开。取支撑鞋相对于身体的新方位，再反解双腿。
export function turnFeet(turn){
  const ankles=[],height=.4765
  let hip=height
  for(const s of [-1,1]){
    const yaw=s===turn.dir?turn.near:turn.far
    const x=s*(.14355*cos(yaw)-.124)-turn.shift,z=-s*.14355*sin(yaw)
    const lift=s===turn.free?.081*turn.rise:0
    hip=min(hip,sqrt(max(0,.47699**2-x*x-z*z))+lift)
    ankles.push({x,z,yaw,lift})
  }
  hip-=.018*turn.rise
  for(const shoe of ankles){
    const {x,z,lift}=shoe
    const y=hip-lift,h=hypot(x,y)
    shoe.knee=cosAngle((h*h+z*z-upper*upper-lower*lower)/(2*upper*lower))
    shoe.thigh=-atan2(z,h)-atan2(lower*sin(shoe.knee),upper+lower*cos(shoe.knee))
    shoe.sway=atan2(x,y)
  }
  return {y:hip+.1015,feet:ankles}
}
