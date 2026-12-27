// 步长用房间米制，骨骼长度用角色本地单位。落地的一半周期内，脚踝与地板的相对位置固定。
import { H,stairs } from './loft-layout.mjs'
export const PET_SCALE=.46
export const FOOTSTEP=.242
const upper=.257, lower=.22, heel=.106
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const cosAngle=x=>Math.acos(Math.min(1,Math.max(-1,x)))
export function balance(phase,climb=0){
  const shift=Math.sin(phase)
  const drop=.016+.078*Math.cos(phase)**2
  return {x:.037*shift*(1-climb),y:.578-drop*(1-climb)-.034*climb,turn:-.034*Math.cos(phase)*(1-climb)}
}
export function foot(phase,s,body,climb=0,up=true){
  const cycle=(phase/Math.PI+(s===1?0:1))%2
  const u=Math.max(0,cycle-1),lift=Math.sin(Math.PI*u)**2
  const z=(cycle<1?.5-cycle:smooth(u)-.5)*FOOTSTEP/PET_SCALE
  const tap=Math.abs(Math.sin(phase))
  const lead=cycle<1
  // 上楼先提鞋头，越过地毯凸出的包边再向前送脚。下楼的支撑点在另一侧。
  const progress=cycle-Math.floor(cycle)
  const reach=up?.006+.131*smooth((progress-.305)/.243):.123
  const stairZ=tap*(lead?reach:(up?-.059:-.053))
  const stairLift=tap*(lead?.163:.038)
  const stepZ=z*(1-climb)+climb*stairZ
  const stepY=lift*.151*(1-climb)+climb*stairLift
  const roll=lift*(.064+.383*Math.sin(2*Math.PI*u))*(1-climb)+climb*tap*(lead?-.178:.212)
  const depth=stepZ+.124*s*Math.sin(body.turn)
  const height=body.y+.004-heel-stepY
  const d=Math.min(upper+lower,Math.hypot(height,depth))
  const thigh=-Math.atan2(depth,height)-cosAngle((d*d+upper*upper-lower*lower)/(2*d*upper))
  const knee=cosAngle((d*d-upper*upper-lower*lower)/(2*upper*lower))
  return {thigh,knee,ankle:roll-thigh-knee,sway:-Math.atan2(body.x,height),lift:stepY,planted:cycle<=1}
}

// 楼梯上逐级屈膝起跳。先提起重心，鞋头越过立板后再落进下一块踏面的中央。
// 下楼沿同一条轨迹反向行进，首末段保留平台上的平地步幅。
const run=(stairs.start-stairs.end)/stairs.count,rise=H/stairs.count
const approach=.45,period=.344,depart=.768
export const flightTime=approach+period*stairs.count+depart
// 顶端最后一级铺有 11.5 毫米厚的地毯，路线高度仍以楼面为基准。
// 转身时从直立过渡到屈膝，再短暂垫起脚跟，抵消两组关节角混合造成的下沉。
export function runnerLift(z,y,walk){
  const mat=smooth((z-stairs.end+.36)/.16)*smooth((stairs.end+.65-z)/.32)*smooth((y-H+.12)/.12)
  return .0115*mat+.010*4*walk*(1-walk)
}
export function stairPose(age,from,to,ascending){
  const t=clamp(age/flightTime)
  const clock=(ascending?t:1-t)*flightTime
  const low=ascending?from:to,high=ascending?to:from
  const first=stairs.start+run*.5,last=stairs.end+run*.5
  const p=(clock-approach)/period
  const n=Math.floor(p),u=p-n
  if(p<0||p>=stairs.count){
    const lowEnd=p<0
    const z=lowEnd?low[1]+(first-low[1])*smooth(clock/approach):
      last+(high[1]-last)*smooth((clock-approach-stairs.count*period)/depart)
    const amount=lowEnd?smooth(1+(clock-approach)/.246):smooth(1-(clock-approach-stairs.count*period)/.307)
    return {z,y:lowEnd?0:H,amount,step:Math.abs(z-(lowEnd?first:last))*Math.PI/FOOTSTEP*(lowEnd?-1:1)+Math.PI*stairs.count}
  }
  const shift=smooth((u-.217)/.752)
  const z=first-run*(n+shift)
  const lift=smooth(u/.525)
  const step=(n+u)*Math.PI
  const y=Math.min(H,rise*(n+lift)+.048*Math.sin(u*Math.PI)**2+.011*smooth(p)*smooth(stairs.count-p))
  return {z,y,amount:1,step}
}
