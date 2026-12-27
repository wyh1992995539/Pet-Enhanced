// 房间以米为单位。家具本体、寻路和交互共享这些坐标；楼梯以两层共用的绝对高度计算。
export const H = 3.16
export const halfX = 5.7, halfZ = 3.85
export const stairs = { x:-4.86, width:1.39, start:3.02, end:-1.38, count:22 }
// 两层仅通过这两个平台相连。普通地面点击不会落到楼梯洞里。
export const landing=[null,[stairs.x,3.426],[stairs.x,-1.919]]
export const sofa = { x:-.94, z:.51, angle:.16, w:2.83, d:1.04 }
export const dining = { x:3.12, z:1.45, w:1.91, d:1.18 }
export const bed = { x:.54,z:-1.45, w:2.81,d:3.55 }
export const bedStep={x:-1.176,z:-1.598,w:.551,d:.863,h:.313}
export const bedside=[-1.884,bedStep.z]
export const seatWindow={x:0,z:3.276,w:3.561,d:.921,angle:Math.PI}
export const aquarium={x:5.175,z:2.307,w:2.245,d:.751,angle:-Math.PI*.5}
export const cafe = { x:-.33,z:1.954, w:1.47,d:.868 }
// 桌角的魔方与她落脚的空隙共用一个基准，抓取时两手不需要隔空取物。
export const puzzleSpot = { x:cafe.x-.33,y:.546,z:cafe.z-.228,angle:-.254,size:.168 }
export const teaSpot = {x:cafe.x-.546,y:.5292,z:cafe.z-.067,angle:.235}
export const mealSpot = {
  bowl:[2.79,.794,.976],sticks:[2.413,.732,.986],rotation:[-Math.PI/2,-Math.PI/2,0,'YXZ']
}
const reachFrom=(point,reach)=>[point.x-reach*Math.sin(sofa.angle),point.z-reach*Math.cos(sofa.angle)]
export const reachSpot=reachFrom(puzzleSpot,.364), teaReach=reachFrom(teaSpot,.428)
export const island = {x:-2.14,z:-1.431,w:2.36,d:.824}
export const desk = {x:5.18,z:-1.34,w:.823,d:2.469}
// 阳台门、甲板、花园和海边栈桥在同一个世界里。鞋底走过的接缝齐平。
export const gate={x:1.414,z:-halfZ,w:1.842,depth:.42}
export const garden={half:6.86,porch:5.72,seam:-6.83,edge:-11.57}
export const pier={x:gate.x,half:1.48,end:-15.09}
export const swing={x:-4.387,z:-8.697,angle:1.016,w:2.493,d:1.392}
export const outsideSeats={x:4.132,z:-5.321,w:1.87,d:1.352,round:true}
export const easyChair={x:3.712,z:-5.054,angle:-2.427}
export const grove={x:5.113,z:-9.326,w:2.68,d:2.742,round:true}
export const borders=[
  {x:-2.851,z:-11.106,w:4.194,d:1.163,angle:-.021},
  {x:-5.239,z:-5.419,w:.796,d:2.268},
  {x:5.064,z:-7.487,w:2.143,d:.741,angle:-.22},
  {x:-1.579,z:-6.623,w:1.654,d:.652,round:true}
]
export function onDeck(floor,x,z){
  if(floor!==1||z>-halfZ||z<pier.end)return false
  if(z<garden.edge)return Math.abs(x-pier.x)<=pier.half
  return Math.abs(x)<=(z<garden.seam?garden.half:garden.porch)
}
export function localXZ(item,x,z){
  const a=item.angle||0
  return [item.x+x*Math.cos(a)+z*Math.sin(a),item.z+z*Math.cos(a)-x*Math.sin(a)]
}
// 宿根花丛和海樱树下的低灯。柱基收在不可行走区，灯身和夜晚的光斑共用位置。
export const borderLights=[
  [0,1.865,.395,.834],[2,-.914,.257,.832],[3,.688,-.034,.704],
].map(([i,x,z,y])=>{
  const [u,v]=localXZ(borders[i],x,z)
  return [u,y,v]
}).concat([[grove.x-.692,.672,grove.z-.722]])
export const chairs=[
  {x:2.65,z:.485,angle:0},
  {x:3.79,z:2.42,angle:Math.PI-.16}
]
export const known = {
  sofa: {label:'坐沙发',floor:1,spot:localXZ(sofa,-.11,.472),yaw:sofa.angle,anchor:[-1.74,1.79],base:.321},
  drink:{label:'喝茶',copy:'sofa'}, cube:{label:'玩魔方',copy:'sofa'},
  dine: {label:'吃饭',floor:1,spot:[chairs[0].x,.624],yaw:0,anchor:[1.715,.402],base:.333},
  desk: {label:'用电脑',floor:1,spot:[4.514,-1.32],yaw:Math.PI*.5,anchor:[4.384,-.478],base:.386},
  kitchen:{label:'做点心',floor:1,spot:[-2.119,-2.058],yaw:0,anchor:[-1.5,-2.444],base:.536,stand:true},
  balcony:{label:'去海边',floor:1,spot:[pier.x,-13.907],yaw:Math.PI-.29,anchor:[pier.x,-13.907]},
  swing:{label:'坐秋千',floor:1,spot:localXZ(swing,0,.272),yaw:swing.angle,anchor:localXZ(swing,0,1.302),base:.273},
  album:{label:'看画册',floor:1,spot:localXZ(easyChair,0,.263),yaw:easyChair.angle,anchor:localXZ(easyChair,0,1.277),base:.264},
  doorway:{label:'回客厅',floor:1,spot:[gate.x,-2.426],yaw:.12,anchor:[gate.x,-2.426]},
  play:{label:'散步',floor:1,spot:[.949,1.207],yaw:-.414,anchor:[.949,1.207]},
  upstairs:{label:'上楼',floor:2,spot:[-2.88,-1.88],yaw:.678,anchor:[-2.88,-1.88]},
  sleep:{label:'睡觉',floor:2,spot:[.317,-1.869],yaw:0,anchor:bedside,base:.595},
  bedphone:{label:'看手机',floor:2,spot:[.317,-1.847],yaw:.035,anchor:bedside,base:.528},
  wardrobe:{label:'照镜子',floor:2,spot:[4.093,.37],yaw:1.54,anchor:[4.093,.37]},
  reef:{label:'看小鱼',floor:2,spot:[4.174,2.273],yaw:Math.PI/2,anchor:[4.174,2.273]},
  nook:{label:'窗边看书',floor:2,spot:localXZ(seatWindow,0,.32),yaw:seatWindow.angle,anchor:localXZ(seatWindow,0,1.368),base:.294},
  downstairs:{label:'下楼',floor:1,spot:[-3.367,2.72],yaw:1.25,anchor:[-3.367,2.72]},
}
export function activity(key) {
  const item=known[key]
  if(!Object.hasOwn(known,key))return
  return item?.copy?{...known[item.copy],label:item.label}:item
}
export const destinations=['sofa','drink','dine','sleep','desk','play','balcony','kitchen','cube','bedphone','wardrobe','swing','album','doorway','nook','reef']
export function stairHeight(z) {
  return H*Math.max(0, Math.min(1,(stairs.start-z)/(stairs.start-stairs.end)))
}

// 键帽、落手点和按键时钟共用一份键盘尺寸。两手交错，打完一小段后停顿。
export const keyboard={x:-.296,z:.192,dx:.049,dz:.047,y:.862,top:.8675}
const strokes=[
  [[.16,8,2],[.57,9,2],[.96,8,3],[1.33,7,2],[1.81,8,2],[2.16,9,3],[2.58,8,2]],
  [[.34,4,2],[.746,3,2],[1.13,4,3],[1.56,5,2],[1.989,4,2],[2.372,3,3]]
]
export const movingKeys=new Set(strokes.flat().map(([,i,j])=>13*j+i))
const beatTimes=strokes.flat().map(([time])=>time).sort((a,b)=>a-b)
const loop=3.3
export function typeLine(age){
  const line=Math.floor((age+1e-9)/loop),phase=Math.max(0,age-line*loop)
  let count=0
  while(count<beatTimes.length&&phase>=beatTimes[count]-1e-6)count++
  return {line,count,phase}
}
export function keystroke(time,side,cycle=0){
  const period=loop,bar=cycle>0?cycle:period,t=((time%bar+bar)%bar)*period/bar
  const track=strokes[side<0?0:1]
  let i=track.findIndex(([at])=>at>t)
  if(i<0)i=0
  const a=track[(i+track.length-1)%track.length],b=track[i]
  const before=t-a[0]+(a[0]>t?period:0),after=b[0]-t+(b[0]<=t?period:0)
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const gap=Math.min(before,after),f=ease((before-.098)/(before+after-.196))
  const col=a[1]+(b[1]-a[1])*f,row=a[2]+(b[2]-a[2])*f
  const key=before<after?a:b
  const lift=gap<=.036?0:.019*ease((gap-.036)/.072)+.008*Math.sin(f*Math.PI)**2
  const depth=.0034*(1-ease(gap/.036))
  return {id:key[2]*13+key[1],lift,depth,x:keyboard.x+keyboard.dx*col,z:keyboard.z+keyboard.dz*row}
}
