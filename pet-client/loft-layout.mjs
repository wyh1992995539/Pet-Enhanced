// 房间以米为单位。家具本体、寻路和交互共享这些坐标；楼梯以两层共用的绝对高度计算。
export const H = 3.16
export const halfX = 5.7, halfZ = 3.85
export const stairs = { x:-4.86, width:1.39, start:3.02, end:-1.38, count:16 }
export const sofa = { x:-.94, z:.51, angle:.16, w:2.83, d:1.04 }
export const dining = { x:3.12, z:1.45, w:1.91, d:1.18 }
export const bed = { x:.54,z:-1.45, w:2.81,d:3.55 }
export const cafe = { x:-.33,z:1.954, w:1.47,d:.868 }
// 桌角的魔方与她落脚的空隙共用一个基准，抓取时两手不需要隔空取物。
export const puzzleSpot = { x:cafe.x-.33,y:.546,z:cafe.z-.228,angle:-.254,size:.168 }
export const teaSpot = {x:cafe.x-.546,y:.5292,z:cafe.z-.067,angle:.235}
export const mealSpot = {
  bowl:[2.79,.794,.976],sticks:[2.413,.732,.986],rotation:[-Math.PI/2,-Math.PI/2,0,'YXZ']
}
const reachFrom=point=>[point.x-.364*Math.sin(sofa.angle),point.z-.364*Math.cos(sofa.angle)]
export const reachSpot=reachFrom(puzzleSpot), teaReach=reachFrom(teaSpot)
export const island = {x:-2.14,z:-1.431,w:2.36,d:.824}
export const desk = {x:5.18,z:-1.34,w:.823,d:2.469}
export function localXZ(item,x,z){
  const a=item.angle||0
  return [item.x+x*Math.cos(a)+z*Math.sin(a),item.z+z*Math.cos(a)-x*Math.sin(a)]
}
export const chairs=[
  {x:2.65,z:.51,angle:0},
  {x:3.79,z:2.42,angle:Math.PI-.16}
]
export const known = {
  sofa: {label:'坐沙发',floor:1,spot:localXZ(sofa,-.11,.472),yaw:sofa.angle,anchor:[-1.74,1.79],base:.321},
  drink:{label:'喝茶',copy:'sofa'}, cube:{label:'玩魔方',copy:'sofa'},
  dine: {label:'吃饭',floor:1,spot:[chairs[0].x,.624],yaw:0,anchor:[1.715,.402],base:.333},
  desk: {label:'用电脑',floor:1,spot:[4.514,-1.32],yaw:Math.PI*.5,anchor:[4.384,-.478],base:.386},
  kitchen:{label:'做点心',floor:1,spot:[-2.119,-2.058],yaw:0,anchor:[-1.5,-2.444],base:.536,stand:true},
  balcony:{label:'看风景',floor:1,spot:[1.64,-3.157],yaw:Math.PI-.21,anchor:[1.64,-3.157]},
  play:{label:'散步',floor:1,spot:[.949,1.207],yaw:-.414,anchor:[.949,1.207]},
  upstairs:{label:'上楼',floor:2,spot:[-2.88,-1.88],yaw:.678,anchor:[-2.88,-1.88]},
  sleep:{label:'睡觉',floor:2,spot:[.54,-1.83],yaw:0,anchor:[.54,.921],base:.554},
  bedphone:{label:'看手机',floor:2,spot:[.49,.411],yaw:.03,anchor:[.49,.921],base:.527},
  wardrobe:{label:'照镜子',floor:2,spot:[4.093,.37],yaw:1.54,anchor:[4.093,.37]},
  downstairs:{label:'下楼',floor:1,spot:[-3.367,2.72],yaw:1.25,anchor:[-3.367,2.72]},
}
export function activity(key) {
  const item=known[key]
  if(!Object.hasOwn(known,key))return
  return item?.copy?{...known[item.copy],label:item.label}:item
}
export const destinations=['sofa','drink','dine','sleep','desk','play','balcony','kitchen','cube','bedphone','wardrobe']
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
export function keystroke(time,side,cycle=0){
  const period=3.3,bar=cycle>0?cycle:period,t=((time%bar+bar)%bar)*period/bar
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
