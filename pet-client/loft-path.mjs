import { halfX,halfZ,sofa,dining,chairs,cafe,desk,bed,island,stairs } from './loft-layout.mjs'

// 碰撞按脚下实际占地计算。掐去矩形的直角，允许沿着椅背及桌角绕行。
const box=(x,z,w,d,angle=0)=>({x,z,w,d,angle})
const floors=[null,[
  box(-4.86,.535,1.49,4.985),box(-3.10,-3.43,5.20,.852),island,box(-2.12,-2.084,.491,.467),
  sofa,{...cafe,round:true},dining,...chairs.map(c=>({...c,w:.63,d:.606})),
  desk,box(4.23,-1.275,.854,.769),box(3.99,-3.14,.674,.65)
],[
  box(-4.88,.991,1.802,4.956),bed,
  box(.54,-2.955,5.03,.882),box(-3.476,-3.22,1.89,.77),
  box(-3.476,-2.551,.636,.601),box(4.25,-2.983,2.331,.988),
  box(5.192,.231,.678,1.242),{...box(2.68,.617,1.053,.986),round:true}
]]
// 两层仅通过这两个平台相连。普通地面点击不会落到楼梯洞里。
export const landing=[null,[stairs.x,3.426],[stairs.x,-1.919]]
const pad=.312,step=.137
const obstacles=floors.map(items=>items?.map(b=>({
  x:b.x,z:b.z,w:b.w/2,d:b.d/2,c:Math.cos(b.angle||0),s:Math.sin(b.angle||0),ellipse:b.round
})))
const inside=(x,z)=>Number.isFinite(x+z)&&Math.abs(x)<=halfX-pad&&Math.abs(z)<=halfZ-pad
const gap=(x,z,w,d)=>Math.max(0,Math.abs(x)-w)**2+Math.max(0,Math.abs(z)-d)**2
export const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])

// 连续检查整段脚下轨迹。圆角矩形的最小间距出现在端点、顶点，或两者直接相交处。
// 不能只沿线取样，否则急转弯处临时换指令可能从家具内部重新起步。
function clear(floor,ax,az,bx=ax,bz=az){
  if(!obstacles[floor]||!inside(ax,az)||!inside(bx,bz))return false
  for(const b of obstacles[floor]){
    const {w,d,c,s}=b
    const x=(ax-b.x)*c-(az-b.z)*s,z=(ax-b.x)*s+(az-b.z)*c
    const u=(bx-b.x)*c-(bz-b.z)*s,v=(bx-b.x)*s+(bz-b.z)*c
    const left=Math.max(Math.min(x,u),-Math.max(x,u))
    const near=Math.max(Math.min(z,v),-Math.max(z,v))
    if(left>w+pad||near>d+pad)continue
    if(b.ellipse){
      const px=x/(w+pad),pz=z/(d+pad),dx=(u-x)/(w+pad),dz=(v-z)/(d+pad)
      const t=Math.max(0,Math.min(1,-(px*dx+pz*dz)/(dx*dx+dz*dz||1)))
      if((px+dx*t)**2+(pz+dz*t)**2<1)return false
      continue
    }
    if(gap(x,z,w,d)<pad*pad||gap(u,v,w,d)<pad*pad)return false
    const dx=u-x,dz=v-z,len2=dx*dx+dz*dz
    if(!len2)continue
    if(left<=w&&near<=d&&Math.abs(x*dz-z*dx)<=w*Math.abs(dz)+d*Math.abs(dx))return false
    for(const px of [-w-x,w-x])for(const pz of [-d-z,d-z]){
      const along=px*dx+pz*dz
      if(along>0&&along<len2&&(px*dz-pz*dx)**2<pad*pad*len2)return false
    }
  }
  return true
}
export function direct(floor,a,b){
  return clear(floor,a[0],a[1],b[0],b[1])
}

// 首次交互时建立稀疏拓扑。格点用于找通路，渲染只跟随可直达的拐点。
const cache=new Map()
function network(floor) {
  if(cache.has(floor))return cache.get(floor)
  const nodes=[],lookup=new Map()
  for(let j=-25;j<=25;j++)for(let i=-39;i<=39;i++){
    const p=[i*step,j*step]
    if(!clear(floor,...p))continue
    const key=j*100+i,links=[],index=nodes.length
    for(const k of [-1,-101,-100,-99]){
      const neighbor=lookup.get(key+k)
      if(!neighbor||!direct(floor,p,neighbor.p))continue
      const size=distance(neighbor.p,p)
      links.push([neighbor.index,size]);neighbor.links.push([index,size])
    }
    const node={index,links,p,reached:false}
    lookup.set(key,node);nodes.push(node)
  }
  // 只允许落在与楼梯平台连通的区域，防止被拖进书桌和盆栽之间的孤立角落。
  const pending=nodes.filter(n=>distance(n.p,landing[floor])<step*1.5&&direct(floor,n.p,landing[floor]))
  for(const n of pending)n.reached=true
  for(const n of pending)for(const [i] of n.links){
    if(nodes[i].reached)continue
    nodes[i].reached=true;pending.push(nodes[i])
  }
  const result={nodes,lookup}
  cache.set(floor,result)
  return result
}
function nearest(floor,point,visible=false) {
  const [x,z]=point
  if(visible&&!clear(floor,x,z))return
  const {nodes,lookup}=network(floor)
  let best=Infinity,out
  function consider(node){
    if(!node?.reached)return
    const d=(node.p[0]-x)**2+(node.p[1]-z)**2
    if(d>=best||(visible&&!direct(floor,node.p,point)))return
    best=d;out=node
  }
  // 正常落脚点只需检查附近九格，狭窄转角和越界落点再搜索整层。
  const key=Math.round(z/step)*100+Math.round(x/step)
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)consider(lookup.get(key+j*100+i))
  if(best>step*step*2.25)for(const node of nodes)consider(node)
  return out
}
export function openFloor(floor,x,z){
  return !!nearest(floor,[x,z],true)
}
export function walkable(floor,x,z) {
  if(!obstacles[floor]||!Number.isFinite(x+z))return null
  return openFloor(floor,x,z)?[x,z]:nearest(floor,[x,z])?.p.slice()??null
}
export function route(floor,from,to){
  const a=nearest(floor,from,true),b=nearest(floor,to,true)
  if(!a||!b)return null
  if(direct(floor,from,to))return [to]
  const {nodes}=network(floor)
  const prev=new Int32Array(nodes.length).fill(-1)
  const scores=new Float64Array(nodes.length).fill(Infinity)
  scores[a.index]=0
  // A*。重复项由出队时的已知代价过滤。
  const queue=[]
  function enqueue(i,g){
    const entry={i,g,f:g+distance(nodes[i].p,b.p)}
    let lo=0,hi=queue.length
    while(lo<hi){
      const mid=lo+hi>>1
      if(queue[mid].f>entry.f)lo=mid+1
      else hi=mid
    }
    queue.splice(lo,0,entry)
  }
  enqueue(a.index,0)
  while(queue.length){
    const {i,g}=queue.pop()
    if(i===b.index)break
    if(g>scores[i])continue
    for(const [j,cost] of nodes[i].links) {
      const score=g+cost
      if(score>=scores[j])continue
      scores[j]=score;prev[j]=i;enqueue(j,score)
    }
  }
  if(!Number.isFinite(scores[b.index]))return null
  const chain=[to],path=[]
  for(let i=b.index;i!==-1;i=prev[i])chain.push(nodes[i].p)
  chain.push(from)
  for(let i=chain.length-1;i>0;) {
    let j=0
    while(j<i-1&&!direct(floor,chain[i],chain[j]))j++
    path.push(chain[j]);i=j
  }
  return path
}
