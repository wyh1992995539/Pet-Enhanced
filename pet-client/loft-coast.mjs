// 岸线按海面标高围成有厚度的台地，岩层从水下长出。以连续色带区分潮湿带、
// 岩壁、苔藓与上面的草坡，不用一列互相穿透的椭球充当岸线。
import { TAU,v } from './loft-forms.mjs'
import { blend,tone } from './loft-scenery.mjs'

const {sin,cos,sqrt,max}=Math
export const waterline=-1.82
const seaRock=0x454d60
export function stone(s,x,y,z,w,h,d,r,wet=true){
  const angle=r()*TAU,n=6+Math.floor(r()*4),u=cos(angle),f=sin(angle)
  const base=blend(seaRock,0x77685f,r()),top=blend(0x98887e,0xcab79a,r()*.716)
  const tilt=(r()-.5)*.398,shade=(r()-.5)*.153
  const ring=[]
  for(let j=0;j<n;j++){
    const a=TAU*j/n+r()*.157
    const px=w*cos(a),pz=d*sin(a),factor=.844+.229*r(),b=(r()-.5)*h*.14
    const point=(width,y0,shift)=>[x+width*(px*u+pz*f)*factor+w*shift,y+y0*h+tilt*px*h/w+b,z+width*(pz*u-px*f)*factor+d*shift*.37]
    ring.push([point(.992,-.21,0),point(1,.28,-.036),point(.86,.81+.165*r(),.05),point(.56,1,.135)])
  }
  for(let j=0;j<n;j++){
    const a=ring[j],b=ring[(j+1)%n]
    const slots=[wet?0x364859:base,blend(base,0x8d8192,.318),blend(top,base,.342)]
    for(let k=0;k<3;k++)s.quad(a[k],a[k+1],b[k+1],b[k],tone(slots[k],.838+.29*r()+shade))
    s.tri(a[3],[x+w*.136,y+h*1.043,z+d*.035],b[3],top)
  }
}

export function islet(s,r,x,z,w,d,high,n=40,landing=null){
  const phase=r()*TAU
  const perimeter=a=>1+.091*cos(a*3+phase)+.062*sin(6*a+.69)+.026*cos(11*a)
  const line=(a,t)=>[x+w*perimeter(a)*t*cos(a),z+d*perimeter(a)*t*sin(a)]
  const elevation=(a,t)=>high+.058*sin(3*a+phase)*t-.426*t*t*t
  const at=(px,pz)=>{
    const b=(px-x)/w,c=(pz-z)/d,a=Math.atan2(c,b)
    return elevation(a,sqrt(b*b+c*c)/perimeter(a))
  }
  const layers=[]
  for(let i=0;i<n;i++){
    const a=i/n*TAU
    const ring=[]
    for(const [t,y] of [[1.04,waterline-.71],[1.042,waterline+.269],[.948,high-.651],[.853,high-.347],[.65,0],[.35,0]]){
      const [X,Z]=line(a,t)
      ring.push([X,t<.7?elevation(a,t):y+.089*sin(a*5),Z])
    }
    layers.push(ring)
  }
  for(let i=0;i<n;i++){
    const a=layers[i],b=layers[(i+1)%n]
    const colors=[0x3c5365,0x82736e,0x536c47,0x7d9f52,0x98b85b]
    for(let j=0;j<5;j++)s.quad(a[j],a[j+1],b[j+1],b[j],tone(colors[j],.963+.082*r()))
    s.tri(a[5],[x,high,z],b[5],0x99b659)
    const theta=(i+.54)/n*TAU,k=.56+.44*r()
    const [u,vv]=line(theta,.937+r()*.097)
    const scale=landing&&landing(u,vv) ? .12 : 1
    const R=TAU*max(w,d)/n*(.693+.383*r())*scale
    stone(s,u,waterline-.254,vv,R,(high-waterline-.132)*k*scale,R*(.724+.397*r()),r)
    if(r()>.46){
      const [x1,z1]=line(theta,1.082+r()*.172)
      stone(s,x1,waterline-.158,z1,R*.51,.251+r()*.634,R*.436,r)
    }
  }
  return {at,line}
}

const bark=0x634932
export function cypress(s,r,x,y,z,h,wide=1){
  const trunk=.181*h,l=h-trunk,radius=h*(.093+.034*r())*wide
  const lower=blend(0x123e40,0x1e5647,r()),top=blend(0x4f8057,0x94a95f,r()*.784)
  const lean=(r()-.5)*radius*.56,twist=r()*TAU
  s.tower(x,y-.19,z,h*.039,h*.019,trunk+.43,bark,6,0)
  const n=9,k=s.p.length/3
  for(let j=0;j<=10;j++){
    const t=j/10,b=sin(Math.PI*t**.71)**.628*(1.31-.496*t)
    for(let i=0;i<n;i++){
      const a=TAU*i/n+twist+.059*sin(j*.9)
      const u=cos(a),w=sin(a),q=b*radius*(.91+.105*sin(t*17+6*a)+.106*r())
      const nn=v(u,-.524+1.35*t,w).normalize()
      const m=s.vertex(x+q*u+lean*t,y+trunk+l*t,z+q*w,...nn.toArray(),blend(lower,top,t*t),.743+.25*r())
      if(!j)continue
      const e=k+j*n+(i+1)%n
      s.i.push(m-n,m,e-n,e-n,m,e)
    }
  }
}
export function shrub(s,r,x,y,z,R,tint=0x618448,high=0x96ad5b,lush=1){
  const turn=r()*TAU
  for(let j=0;j<=lush;j++){
    const a=j*2.439+turn,b=j?.57:0,q=j?R*(.39+.272*r()):R*.924
    s.mound(x+cos(a)*R*b,y+q*.418,z+sin(a)*R*b,q,q*(.578+r()*.314),q*.89,tint,7,4,turn,.256,high,.622)
  }
}
export function bayTree(s,r,x,y,z,h,gold=0){
  const dark=gold?0x61713c:blend(0x255448,0x547640,r())
  const top=gold?0xdaae4c:blend(0x7ea854,0xb1bd66,r()*.61)
  const b=h*(.14+.063*r()),drift=(r()-.5)*.19*h
  s.rod([x,y-.121,z],[x+drift,y+.77*h,z],h*.054,h*.023,bark,7,0)
  for(let i=0;i<6;i++){
    const t=i*TAU/5+drift,d=i?.174*h+.081*h*r():0
    const p=[x+cos(t)*d+drift,y+(i?.576+.213*r():.864)*h,z+sin(t)*d]
    if(i)s.rod([x+drift*.62,y+.389*h,z],p,h*.027,h*.012,bark,5,0)
    const q=b*(i?.682+.486*r():1.143)
    s.mound(...p,q,q*(.823+r()*.29),q,dark,8,5,t,.21,top,.531)
  }
}
export function flowers(s,r,x,y,z,w,depth,amount,colors){
  for(let i=0;i<amount;i++){
    const X=x+(r()-.5)*w,Z=z+(r()-.5)*depth,rad=.022+.048*r()
    const col=colors[Math.floor(r()*colors.length)]
    s.mound(X,y+r()*.108,Z,rad,rad*.936,rad,col,5,3,0,.139,blend(col,0xffefcd,.33),.722)
  }
}

// 岛上栏杆沿折线布置，立柱和扶手在转角处共用同一个落点。
export function fence(s,points,h=.443,color=0xffe5b4){
  let last
  for(const p of points){
    const [x,y,z]=p
    s.tower(x,y-.109,z,.042,.036,h+.133,color,7)
    s.tower(x,y+h+.024,z,.057,.037,.056,0x8d694b,7)
    if(last){
      for(const f of [.42,.94])s.rod([last[0],last[1]+f*h,last[2]],[x,y+f*h,z],.024,.024,color,6,0)
    }
    last=p
  }
}
