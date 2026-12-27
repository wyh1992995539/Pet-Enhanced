import { H, stairs, sofa, desk, bed, gate, pier, garden, island, swing, easyChair, localXZ, chairs, cafe, borders } from './loft-layout.mjs'

const {sin,cos,min,max,abs,hypot,atan2,sqrt}=Math
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// 物件下半部用真实碰撞盒，视线只取遮住脸的上沿。靠背与桌面、台阶与扶手分别计算。
// 用一系列短圆柱近似细长部件；从边缘掠过时俯角连续变化，避免碰到一个点相机就弹开。
const rooms=[[],[],[]]
function strip(level,x,z,height,radius,width=0,yaw=0){
  const n=Math.ceil(width/max(.117,1.27*radius))
  for(let j=0;j<=n;j++){
    const t=width*((n?j/n:0)-.5)
    rooms[level].push([x+t*cos(yaw),z-t*sin(yaw),height,radius])
  }
}
const bar=(f,item,x,z,h,R,w=0,a=0)=>strip(f,...localXZ(item,x,z),h,R,w,(item.angle||0)+a)
strip(1,-1.122,-3.37,2.31,.477)
strip(1,-3.573,-3.441,1.19,.364,1.875)
strip(1,-4.452,-3.622,2.836,.224,1.835)
strip(1,-4.002,-2.325,1.19,.271,.925,Math.PI/2)
bar(1,island,0,0,1.064,.368,1.72)
bar(1,island,.669,-.11,1.426,.142)
bar(1,island,-.928,-.157,1.654,.153)
bar(1,sofa,0,-.311,1.272,.199,2.367)
bar(1,sofa,0,-.112,1.123,.122,2.051)
for(const s of [-1,1])bar(1,sofa,s*1.257,.074,.885,.134,.724,Math.PI/2)
strip(1,3.99,-3.141,2.189,.496)
bar(1,desk,.182,0,1.629,.063,1.071,Math.PI/2)
bar(1,desk,-1.154,.013,1.313,.079,.569,Math.PI/2)
bar(1,desk,-1.229,.013,1.481,.066,.324,Math.PI/2)
bar(1,desk,.046,-.789,1.587,.132)
bar(1,desk,-.152,-.871,1.172,.143)
for(const c of chairs)bar(1,c,0,-.256,1.142,.055,.541)
strip(1,3.12,1.451,.962,.561,1.027)
strip(1,3.113,1.494,1.164,.186)
bar(1,cafe,0,0,.569,.355,.781)
bar(1,cafe,-.41,-.13,.683,.137,.196)
const d=(stairs.start-stairs.end)/stairs.count
for(let j=0;j<stairs.count;j++){
  const h=(j+1)*H/stairs.count,z=stairs.start-(j+.5)*d
  strip(1,stairs.x,z,h,.158,1.184)
  strip(1,stairs.x+.673,z,h+.91,.092)
}
strip(2,-4.053,.932,1.032,.081,4.624,Math.PI/2)
strip(2,-4.877,3.26,1.012,.062,1.611)
strip(2,-3.471,-3.392,2.411,.263,1.426)
bar(2,bed,0,-1.597,1.381,.123,2.751)
bar(2,bed,0,-1.346,1.423,.294,2.121)
bar(2,bed,0,-.056,.942,1.309,.814,Math.PI/2)
// 床尾是方角，包围床心的圆弧没有覆盖垂下的被沿。低机位靠近这里时先越过整条被沿。
bar(2,bed,0,1.628,.981,.249,2.584)
strip(2,4.228,-2.951,2.483,.525,1.99)
for(const side of [-1,1])strip(2,4.249+side*.856,-2.324,2.334,.233,.424,Math.PI/2)
strip(2,5.109,.276,2.149,.116,1.128,.201+Math.PI/2)
strip(2,-2.777,3.612,2.196,.244,1.402)
strip(2,2.193,3.208,1.943,.224,.398)
strip(2,0,3.598,.881,.139,3.431)
for(const x of [-1.226,1.237])strip(2,x,3.377,1.079,.279,.443)
for(const s of [-1,1]){
  bar(2,bed,s*1.286,.161,.949,.208,2.871,Math.PI/2)
  bar(2,bed,s*2.021,-1.494,.842,.457,.181)
  bar(2,bed,s>0?1.95:-1.861,-1.564,s>0?1.392:1.618,.342)
  strip(1,5.618*s,-5.432,.969,.089,2.837,Math.PI/2)
  bar(1,swing,s*1.123,.571,1.182,.089)
  const px=pier.x+s*(pier.half-.126),spacing=(pier.end+.125-garden.edge)/3
  for(let j=0;j<=3;j++){
    const z=garden.edge+j*spacing
    strip(1,px,z,j===0||j===3?1.057:.729,.126)
    if(j>0)strip(1,px,z-spacing*.5,.558,.047,-spacing,Math.PI/2)
  }
}
bar(1,swing,0,-.381,1.135,.128,1.863)
bar(1,easyChair,0,-.433,1.071,.144,.746)
strip(1,4.64,-5.56,.937,.392)
for(const b of borders){
  const radius=min(b.w,b.d)*.5
  bar(1,b,0,0,.836,radius,Math.max(b.w,b.d)-radius,b.d>b.w?Math.PI/2:0)
}

// 在最终水平角上估计障碍的视角高度。不向左右擅自改变用户选的观察方向。
// 相机已经在障碍前方、路线在角色身后或视线从旁边通过时，修正量平滑消失。
export function clearPitch(floor,px,py,pz,yaw,radius,pitch){
  const sx=sin(yaw),sz=cos(yaw)
  // 栈桥两侧的缆绳和木桩会挡住裙摆与脚步，低机位从绳栏上方越过。
  const atPier=floor===1?smooth((garden.edge+.497-pz)/.864):0
  const bottom=py-H*(floor-1)-.243-.419*atPier
  let best=pitch
  for(const [x,z,h,r] of rooms[floor]){
    const dx=x-px,dz=z-pz
    const along=dx*sx+dz*sz
    // 仰视时远端桌面可能在镜头和视线之间，即使它低于人物的眼睛。
    if(h<bottom+min(0,pitch)*min(radius,along+r)||along<.017||along>radius+r+.197)continue
    const across=abs(dx*sz-dz*sx)
    const pad=.291+min(along*.048,.195)
    if(across>=r+pad+.204)continue
    const start=max(.071,along-sqrt(max(0,r*r-across*across)))
    const t=min(1.24,atan2(h-bottom+.108,h>=bottom?start:along+r))
    if(t<=best)continue
    const near=smooth((radius-start+.217)/.53)*smooth((along-.017)/.292)
    const width=smooth((r+pad+.204-across)/.385)
    const visible=smooth((.714-max(0,start-radius*cos(pitch)))/.441)
    best=max(best,pitch+(t-pitch)*near*width*visible)
  }
  return best
}

// 全景的旋转中心在房间里，不在角色头上。每次用新的相机投影反算从她眼睛
// 出发的视线，直到确实越过家具。只增加俯角，不替用户转向或改变焦距。
export function overlook(life,x,y,z,a,r,start){
  const rest=life.nap||0,dx=x-life.x,dz=z-life.z+.479*rest
  const eye=life.y+.786-.321*rest,sa=sin(a),ca=cos(a)
  let t=max(start,.043)
  for(let j=0;j<4;j++){
    const span=cos(t)*r,hx=dx+sa*span,hz=dz+ca*span
    const horizontal=max(.009,hypot(hx,hz)),height=y+r*sin(t)-eye
    const yaw=atan2(hx,hz),pitch=atan2(height,horizontal)
    const clear=clearPitch(life.floor,life.x,eye,life.z-.479*rest,yaw,hypot(horizontal,height),pitch)
    const behind=smooth((.271-cos(yaw))/1.136)
    const target=clear*(1-rest)+(.403+.639*behind)*rest
    if(pitch>=target-.002)break
    t=min(1.37,t+min(.617,(target-pitch)*max(.677,hypot(horizontal,height)/r)+.018))
  }
  return max(start,t)
}

// 门外侧都按庭院构图。屋内仅在门口预调镜头，去书桌和冰箱时不扫到另一边。
export function outWeight(x,z){
  const central=smooth((2.742-abs(x-gate.x))/1.794)
  const thrown=smooth((-z-3.246)/.96)
  return smooth((-z-1.721)/1.977)*(central+(1-central)*thrown)
}

// 用从眼睛到相机的有限视线段判断是否切开屋檐、顶棚或近侧花架。
// 横向截面采用实际物件朝向，不把两根立柱包成一堵墙。
export function crosses(eye,cam,origin,x,y,z,w,h,d){
  const yaw=origin.angle||0,c=cos(yaw),s=sin(yaw)
  const ex=eye.x-origin.x,ez=eye.z-origin.z,dx=cam.x-eye.x,dz=cam.z-eye.z
  const xs=ex*c-ez*s-x,zs=ez*c+ex*s-z
  let lo=.006,hi=1.048
  function slab(value,speed,half){
    if(abs(speed)<.00001)return abs(value)<half
    const a=(-half-value)/speed,b=(half-value)/speed
    lo=max(lo,min(a,b));hi=min(hi,max(a,b))
    return lo<hi
  }
  return slab(xs,dx*c-dz*s,w*.5)&&slab(zs,dz*c+dx*s,d*.5)&&slab(eye.y-y,cam.y-eye.y,h*.5)
}

// 临界阻尼。把远距离误差限制在速度上限对应的范围内，镜头仍在追随时
// 允许用户反向拖动，也不把 180 度的构图变化在一两帧里走完。
export function spring(){
  let speed=0
  return (now,to,k,limit,dt,snap=false,angular=false)=>{
    if(snap){speed=0;return to}
    if(!(dt>0))return now
    let d=to-now
    if(angular)d=atan2(sin(d),cos(d))
    const width=2*limit/k
    const step=min(width,max(-width,d))
    const decay=Math.exp(-k*dt),coast=(k*step-speed)*dt
    const move=step-(step+coast)*decay
    speed=(speed+k*coast)*decay
    return now+move
  }
}
