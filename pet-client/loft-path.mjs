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
const pad=.312
export function openFloor(floor,x,z){
  if(!floors[floor] || !Number.isFinite(x+z) || Math.abs(x)>halfX-pad || Math.abs(z)>halfZ-pad)return false
  for(const b of floors[floor]){
    const c=Math.cos(b.angle||0),s=Math.sin(b.angle||0)
    const u=Math.abs((x-b.x)*c-(z-b.z)*s),v=Math.abs((x-b.x)*s+(z-b.z)*c)
    if(b.round) {
      if((u/(b.w/2+pad))**2+(v/(b.d/2+pad))**2<1)return false
    }else if(Math.max(0,u-b.w/2)**2+Math.max(0,v-b.d/2)**2<pad*pad)return false
  }
  return true
}
export const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
export function direct(floor,a,b){
  const n=Math.max(1,Math.ceil(distance(a,b)/.035))
  for(let i=0;i<=n;i++){
    const t=i/n
    if(!openFloor(floor,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false
  }
  return true
}

// 首次交互时建立稀疏拓扑。格点用于找通路，渲染只跟随可直达的拐点。
const cache=new Map()
function network(floor) {
  if(cache.has(floor))return cache.get(floor)
  const nodes=[],lookup=new Map(),step=.137
  for(let j=-25;j<=25;j++)for(let i=-39;i<=39;i++){
    const p=[i*step,j*step]
    if(!openFloor(floor,...p))continue
    const key=j*100+i,links=[],index=nodes.length
    for(const k of [-1,-101,-100,-99]){
      const neighbor=lookup.get(key+k)
      if(!neighbor||!direct(floor,p,neighbor.p))continue
      const size=distance(neighbor.p,p)
      links.push([neighbor.index,size]);neighbor.links.push([index,size])
    }
    const node={index,links,p}
    lookup.set(key,node);nodes.push(node)
  }
  cache.set(floor,nodes)
  return nodes
}
function nearest(floor,point,visible=false) {
  if(visible){
    const first=nearest(floor,point)
    if(first&&direct(floor,first.p,point))return first
  }
  let best=Infinity,out
  for(const node of network(floor)){
    const d=(node.p[0]-point[0])**2+(node.p[1]-point[1])**2
    if(d>=best||(visible&&!direct(floor,node.p,point)))continue
    best=d;out=node
  }
  return out
}
export function walkable(floor,x,z) {
  if(!floors[floor]||!Number.isFinite(x+z))return null
  return openFloor(floor,x,z)?[x,z]:nearest(floor,[x,z])?.p.slice()??null
}
export function route(floor,from,to){
  if(!openFloor(floor,...from)||!openFloor(floor,...to))return null
  if(direct(floor,from,to))return [to]
  const nodes=network(floor),a=nearest(floor,from,true),b=nearest(floor,to,true)
  if(!a||!b)return null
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
