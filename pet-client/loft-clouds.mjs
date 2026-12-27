// 在每一团积云内累加一簇带偏置的气泡体积，再沿密度等值面提取共顶点外壳。
// 底面在不同的高度逐渐隐入天空，没有穿过球心的平板，也不需要每帧重建。
import { TAU,clamp,mix,rng } from './loft-forms.mjs'
import { blend,coastalPaint,Scenery } from './loft-scenery.mjs'
const {sin,cos,abs,sqrt,floor,min,max}=Math

function billow(s,r,angle,distance,h,scale,span,tall){
  const N=46,H=20,Z=20,S=N*H,D=S*Z
  const density=new Float32Array(D),indices=new Int32Array(D).fill(-1)
  const drop=(x,y,z,w,b,d,amount)=>{
    // 只处理潜在相交的小块，细小卷云不会让整个网格重复采样。
    const left=max(1,floor(x-w)),right=min(N-2,x+w)
    for(let k=max(1,floor(z-d));k<=min(Z-2,z+d);k++){
      const z2=(k-z)**2/(d*d)
      for(let j=max(1,floor(y-b));j<=min(H-2,y+b);j++){
        const a=1-z2-(j-y)**2/(b*b)
        if(a<=0)continue
        const index=k*S+j*N
        for(let i=left;i<=right;i++){
          const f=a-(i-x)**2/(w*w)
          if(f>0)density[index+i]+=amount*f*f
        }
      }
    }
  }
  const focus=.34+r()*.32
  for(let j=0;j<11;j++){
    const u=j/10,crest=1-abs(u-focus)*1.582
    const rad=1.75+max(.0,crest)*(3.68+2.956*r())
    const x=4+37*u,y=4.39+.448*rad,z=9.22+2.78*(r()-.5)
    drop(x,y,z,rad*1.068,rad*(.761+.34*r()),.932*rad,1.07)
    drop(x+.394,4.286,z,rad*1.387,rad*.406,rad,1.138)
    const num=5+floor(rad)
    for(let k=0;k<num;k++){
      const a=k/num*TAU*r()+1.197*k
      const side=r()<.51?-1:1
      const big=rad*(.264+.417*r()),dx=cos(a)*rad*.726,dy=sin(a)*rad*.698
      drop(x+dx,max(y+dy,4.137+r()),z+side*rad*(.475+r()*.232),big,big*.867,big*.938,.883)
    }
  }
  // 单位网格的八个角、十二条棱。每个穿过等值面的单元只产生一个共享顶点。
  const corner=[0,1,N,N+1,S,S+1,S+N,S+N+1]
  const edges=[]
  for(let i=0;i<8;i++)for(const j of [1,2,4])if(!(i&j))edges.push([i,i|j])
  const F=new Float32Array(8),threshold=.247
  const sx=scale*span,sy=scale*tall,sz=scale
  const ca=cos(angle),sa=sin(angle),midX=sa*distance,midZ=-ca*distance
  const base=blend(0xcbdcef,0xd5d7ea,r()),white=blend(0xfefef5,0xffeed9,r()*.338)
  for(let k=0;k<Z-1;k++)for(let j=0;j<H-1;j++)for(let i=0;i<N-1;i++){
    const o=k*S+j*N+i
    let mask=0
    for(let b=0;b<8;b++){
      F[b]=density[o+corner[b]]-threshold
      if(F[b]>0)mask|=1<<b
    }
    if(!mask||mask===255)continue
    let x=0,y=0,z=0,count=0
    for(const [a,b] of edges){
      if((F[a]>0)===(F[b]>0))continue
      const ratio=F[a]/(F[a]-F[b])
      x+=mix(a&1,b&1,ratio)
      y+=mix((a>>1)&1,(b>>1)&1,ratio)
      z+=mix(a>>2,b>>2,ratio)
      count++
    }
    x=(i+x/count-N*.5)*sx
    y=(j+y/count-4)*sy
    z=(k+z/count-Z*.5)*sz
    const dx=(F[0]+F[2]+F[4]+F[6]-F[1]-F[3]-F[5]-F[7])/sx
    const dy=(F[0]+F[1]+F[4]+F[5]-F[2]-F[3]-F[6]-F[7])/sy
    const dz=(F[0]+F[1]+F[2]+F[3]-F[4]-F[5]-F[6]-F[7])/sz
    const len=1/(sqrt(dx*dx+dy*dy+dz*dz)||1)
    const col=blend(base,white,clamp((y/sy+1.33)*.172+.147*dy*len))
    const index=s.vertex(midX+x*ca-z*sa,h+y,midZ+x*sa+z*ca,(ca*dx-sa*dz)*len,dy*len,(sa*dx+ca*dz)*len,col)
    indices[o]=index
    for(const [dir,u,v] of [[1,S,N],[2,1,S],[4,N,1]]){
      if((F[0]>0)===(F[dir]>0))continue
      const l=indices[o-u],c=indices[o-v-u],b=indices[o-v]
      if(l>=0&&c>=0&&b>=0)s.i.push(index,l,c,index,c,b)
    }
  }
}

export function clouds(g,uniforms){
  const s=new Scenery(),r=rng(5372),cloth=coastalPaint(uniforms,1)
  // 栈桥正对的海峡保留空隙，云沿高空掠过，月亮附近仅有薄云。
  billow(s,r,.106,78,15.419,.62,1.057,1.127)
  for(let i=1;i<17;i++){
    if(i===1||i===16)continue
    const a=TAU*i/17+(r()-.5)*.099
    billow(s,r,a,77+16*r(),9.873+26.452*r(),.688+.322*r(),.838+.317*r(),.93+.531*r())
    if(i%3===1)billow(s,r,a+.184,81,12+6.68*r(),.386,1.17,.64)
  }
  return s.finish(g,'海峡上空的积云',cloth)
}
