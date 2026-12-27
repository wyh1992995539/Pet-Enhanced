// 起跳前先看落点并收膝。离地仅有很短的蹬伸、吸震段，中间的重心沿抛物线前进。
// 进出同一把椅子共用空间曲线和扶手相位，姿态、视线与预备动作按方向处理。
const clip=x=>Math.max(0,Math.min(1,x))
const ease=x=>clip(x)**2*(3-2*clip(x))
const pulse=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b))
function coast(u,ramp){
  const low=Math.min(u,1-u)
  const d=(low<ramp?.5*low*low/ramp:low-.5*ramp)/(1-ramp)
  return u<=.5?d:1-d
}
export const seatTime=1.176
export function hop(item,progress,enter){
  const t=enter?progress:1-progress
  const office=item.key==='desk',meal=item.key==='dine',lateral=office||meal
  const u=clip((t-.203)/.561)
  const q=coast(u,.106)
  const air=q===0||q===1?0:Math.sin(Math.PI*q)
  const slide=lateral?.204*ease(t/.368)*ease((1-t)/.218):0
  const armLift=office?1.496*ease(t/.322)*ease((1-t)/.18):0
  const fold=lateral||item.stand?0:ease(t/.194)
  const dx=item.spot[0]-item.anchor[0],dz=item.spot[1]-item.anchor[1]
  const side=Math.sign(dx*Math.cos(item.yaw)-dz*Math.sin(item.yaw))||1
  const cross=coast(u,lateral?.281:.181)
  const x=item.anchor[0]+dx*cross+(office?.046*air-slide*cross:0)
  const z=item.anchor[1]+dz*cross+(meal?.082*air-slide*cross:0)
  const impact=pulse(t,.698,.807,.964)
  const dip=pulse(t,.018,.155,.303)
  const crouch=(enter?.95:.72)*dip+(item.stand?.54:0)*impact
  const sit=item.stand?0:ease((u-.274)/.633)
  const apex=office?.497:meal?.441:item.stand?.347:.398
  const y=item.base*q+apex*4*q*(1-q)-(item.stand?0:.009)*impact+.004*pulse(t,.832,.922,1)
  const look=(lateral?1:.63)*side*(enter?1:-1)*pulse(progress,.002,.224,.651)
  const trail=enter?air*(1-2*q):air*(2*q-1)
  const tuck=pulse(u,.07,.394,.816)*(item.stand?.59:1)
  const sweep=(enter?1:-1)*side
  const land=enter?impact:dip,load=enter?dip:impact
  return {x,z,y,sit,air,slide,armLift,fold,crouch,look,trail,tuck,sweep,land,load}
}
