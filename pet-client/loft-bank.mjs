// 靠近院子的海岸按水位、潮痕、裸岩、草根分层。步行区域和栈桥入口保留水平。
import { T,TAU,rng,mesh,mat,grid,painted,clamp,mix,v } from './loft-forms.mjs'
import { gate,pier,garden } from './loft-layout.mjs'
import { Scenery,blend,tone } from './loft-scenery.mjs'
import { stone,waterline } from './loft-coast.mjs'
const {sin,cos,PI,abs,sqrt,min,max}=Math
const back=6.4,edge=garden.edge,W=garden.half,radius=.817
const Y=waterline
const up=v(0,1,0)

function margin(bank,film,r){
  const knots=[]
  function knot(x,z,dx,dz){
    const mouth=z< -11&&abs(x-pier.x)<pier.half+.22
    const u=clamp((abs(x-pier.x)-pier.half+.08)/.591)
    const n=.091*sin(x*4.852+z*2.07)+.158*cos(x*2.623-z*3.584)
    const dis=mix(.614,.832,n*1.36+r()*.68)
    const top=.141+.134*r()+.37*n
    const p=(d,y)=>[x+dx*d,y,z+dz*d]
    const v=.101*cos(x*2+z*2.9)+.21*r()
    const drift=mouth?.087:1
    const cross=[
      p(dis+.094,Y-.67),p(dis+.018,Y+.091+v*.41),
      p(dis*(.673+r()*.241),Y+.247+v),
      p(dis*(.451+.309*r()),Y+.923+.16*n-.205*r()),
      p(.314+r()*.243+n*.53,-.489+r()*.196),
      p(.218+top*.916,-.231+.067*r()),p(top,-.112+.053*r()),
      p(top*.54,-.037+.035*r()*drift),p(-.365,-.058)
    ]
    knots.push({cross,n,mouth})
    if(r()>.53&&!mouth){
      const q=.21+r()*.29,xz=(.562+r()*.616)*u
      stone(bank,x+dx*xz,Y-.146,z+dz*xz,q,.183+r()*.437,q*.852,r)
    }
    // 悬崖边的裂隙和湿水线保留暗边。藤蔓沿小凹槽垂下，入口完全留空。
    if(!mouth&&r()>.54){
      const count=1+Math.floor(4*r()),u=r()*TAU
      for(let k=0;k<count;k++){
        const t=(k-count*.5+.5)*.102
        let previous=p(.012,-.032)
        const len=6+r()*18
        for(let i=1;i<len;i++){
          const d=.133+.213*Math.min(1,i/5)+i*.0055+.31*top
          const at=p(d,-.019*i-.024*Math.max(0,i-3))
          const drift=t+.041*cos(i*.637+u)+.123*sin(i*.181+u)
          at[0]+=dz*drift;at[2]-=dx*drift
          film.rod(previous,at,.004,.003,0x415e37,4,0)
          const L=(.072+.055*r())*(1-.396*i/len),s=i%2?1:-1
          const leaf=(w,l,h)=>[at[0]+(dz*w*s+dx*h)*L,at[1]-l*L,at[2]+(-dx*w*s+dz*h)*L]
          const c=blend(0x32724e,0x90ac4e,r())
          const mid=leaf(.431,.378,.401),tip=leaf(.914,.779,.334)
          for(const a of [-1,1]){
            const wing=leaf(.401+.282*a,.469-.266*a,.218)
            film.tri(at,wing,mid,c)
            film.tri(wing,tip,mid,tone(c,1.18))
          }
          previous=at
        }
      }
    }
  }
  // 正面从左至右，转角用同一条折线连续包住台地。
  const corners=[[W-radius,edge+radius],[W-radius,back-radius],[-W+radius,back-radius],[-W+radius,edge+radius]]
  for(let s=0;s<4;s++){
    const prev=corners[(s+3)%4],here=corners[s],a=(s-1)*PI*.5
    const steps=Math.ceil(Math.hypot(here[0]-prev[0],here[1]-prev[1])/.431)
    for(let i=0;i<steps;i++){
      const f=(i+.414*r())/steps
      knot(mix(prev[0],here[0],f)+radius*cos(a),mix(prev[1],here[1],f)+radius*sin(a),cos(a),sin(a))
    }
    for(let i=0;i<6;i++){
      const b=a+i*PI/12
      knot(here[0]+radius*cos(b),here[1]+radius*sin(b),cos(b),sin(b))
    }
  }
  for(let i=0;i<knots.length;i++){
    const {cross:a,mouth,n}=knots[i],b=knots[(i+1)%knots.length].cross
    const low=blend(0x49485b,0x8b7873,r()),dry=blend(0x928376,0xb9a38b,r())
    const grass=blend(0x517134,0x9caa51,.517+n+r()*.34)
    const cols=[0x35485b,0x405568,low,blend(low,dry,.476),dry,0x635b47,grass,tone(grass,.894)]
    for(let j=0;j<a.length-1;j++){
      const c=tone(cols[j],.877+r()*.18)
      const p=a[j],q=b[j],u=a[j+1],w=b[j+1]
      bank.tri(p,u,w,c)
      bank.tri(p,w,q,tone(c,1.028))
    }
    const from=a[3],width=.315+r()*.27
    if(!mouth&&r()>.66)
      stone(bank,from[0],Y-.24,from[2],width,.594+r()*.791,width*.71,r,true)
  }
}

// 石板的八边轮廓、错落的小倒角、嵌在边缝的碎石。鞋底只跨过约三毫米的高差。
function slab(body,r,x,z,w,d,yaw,col){
  const c=cos(yaw),s=sin(yaw),height=.0018+r()*.0016
  const point=(u,h,b)=>[x+c*u+s*b,h,z-s*u+c*b]
  const rim=[],chip=.038+min(w,d)*.117
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const d1=.014+r()*chip,d2=.023+r()*chip
    for(const t of a*b<0?[0,1]:[1,0]){
      const u=a*(w*.5-(t?.002:d1)),v=b*(d*.5-(t?d2:.002))
      rim.push([point(u,-.059,v),point(u,height-.013,v),point(u-a*.011,height,v-b*.011)])
    }
  }
  const center=point(0,height,0)
  for(let i=0;i<rim.length;i++){
    const p=rim[i],q=rim[(i+1)%rim.length]
    body.quad(p[0],p[1],q[1],q[0],tone(col,.496))
    body.quad(p[1],p[2],q[2],q[1],tone(col,.897))
    body.tri(p[2],center,q[2],col,up)
  }
  for(let i=0;i<16;i++){
    const u=(r()-.5)*(w-.116),b=(r()-.5)*(d-.091)
    const size=(.002+r()*.009)
    const p=point(u,height+.0008,b)
    body.tri(p,point(u-size,p[1],b+size),point(u+size*1.51,p[1],b+.436*size),tone(col,r()>.5?.827:1.16),up)
  }
}

export function steppingStones(){
  const r=rng(4601),parts=[]
  const W=1.586,D=(garden.seam-edge)/8
  let previous=.5
  for(let j=0;j<8;j++){
    const z=garden.seam-D*(j+.5)
    const split=previous<.5?.527+.158*r():.315+.137*r()
    previous=split
    const x=gate.x+.046*sin(j*1.043)-W*.5
    for(const [w,dx] of [[split,0],[1-split,split]]){
      parts.push([x+W*(dx+w*.5),z,.019*(r()-.5),W*w-.027,D-.034])
    }
  }
  parts.push([-.048,-8.422,.142,.77,.648],[-.858,-8.23,-.091,.62,.594],[-1.609,-8.051,.083,.728,.544],[-2.441,-7.888,-.043,.676,.594],[-3.154,-7.762,-.028,.523,.538],[2.68,-8.44,.21,.631,.537],[3.319,-8.028,-.28,.498,.429])
  return parts
}

export function lawn(g){
  const r=rng(4717),stonework=new Scenery(),bank=new Scenery(),film=new Scenery()
  margin(bank,film,r)
  bank.finish(g,'潮痕与海蚀基岩',mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  film.finish(g,'岩缝垂藤',mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  const grass=grid(136,167,(u,w)=>{
    const z=back+w*(edge-back),curve=max(0,radius-min(z-edge,back-z))
    const x=(2*u-1)*(W-radius+sqrt(max(0,radius*radius-curve*curve)))
    const rough=.008*sin(x*4.49+z*3.36)*sin(z*5.62-.2*x)
    const rim=clamp(1-min(W-abs(x),z-edge,back-z)*10)
    return [x,-.012+rough-.005*r()-.044*rim,z]
  },{wrap:false})
  painted(grass,(x,y,z)=>{
    const t=.519+.086*sin(7.7*x-3.37*z)+.121*cos(6*z+4*x)+(r()-.5)*.212+.187*sin(1.923*x+z*1.318)
    const blendTo=clamp((abs(x-gate.x)-.731)/.97)
    const edgeFade=clamp(min(W-abs(x),z-edge,back-z)*2.33)
    return tone(blend(0x468449,0xc9cb73,t),mix(1,.879,blendTo)*mix(.817,1,edgeFade))
  })
  mesh(g,grass,mat(0xffffff,{vertexColors:true})).castShadow=false
  stonework.box(0,-.452,0,11.59,.79,7.75,0x9e7e6c)
  const stones=[0xc9b18f,0xdfc8a7,0xd3bba0,0xd2b48d,0xd4b795,0xf0d5b0]
  for(const [i,[x,z,angle,w,d]] of steppingStones().entries()){
    slab(stonework,r,x,z,w,d,angle,stones[(i*5+Math.floor(r()*3))%stones.length])
  }
  stonework.finish(g,'石灰岩小径',mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
}
