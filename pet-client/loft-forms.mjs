// 小屋和角色共用的造型工具。Y 向上，镜头初始在 +Z。
import * as T from './loft-engine.mjs'

export { T }
export const TAU = Math.PI * 2
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const mix = (a, b, x) => a + (b - a) * x
export function smooth(x) { x = clamp(x); return x * x * (3 - 2 * x) }
export const shade = (a, b, x) => new T.Color(a).lerp(new T.Color(b), clamp(x))
export function rng(seed) {
  let n = seed | 0
  return () => ((n = Math.imul(n, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
}

export function group(parent, name = '', x = 0, y = 0, z = 0, bone = false) {
  const g = bone ? new T.Bone() : new T.Group()
  g.name = name
  g.position.set(x, y, z)
  if (parent) parent.add(g)
  return g
}
export const joint = (parent, name, ...pos) => group(parent, name, ...pos, true)

const palette = new Map()
export function mat(color, props = {}) {
  if (color?.isMaterial) return color
  const { basic = false, ...rest } = props
  const Material = basic ? T.MeshBasicMaterial : T.MeshLambertMaterial
  if (Object.keys(props).length || color?.isColor) return new Material({ color, ...rest })
  if (!palette.has(color)) palette.set(color, new Material({ color }))
  return palette.get(color)
}
export function painted(geo, fn) {
  const pos = geo.attributes.position, uv = geo.attributes.uv
  const rgb = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i), uv?.getX(i), uv?.getY(i), i)
    ;(c?.isColor ? c : new T.Color(c)).toArray(rgb, 3*i)
  }
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  return geo
}
export function mesh(g, geo, material, x = 0, y = 0, z = 0) {
  const m = mat(material)
  const o = new T.Mesh(geo, m)
  o.position.set(x,y,z)
  o.castShadow = !m.transparent && !m.isMeshBasicMaterial
  o.receiveShadow = !m.isMeshBasicMaterial
  g.add(o)
  return o
}
// 同批的花瓣、栏杆、键帽等反复使用相同尺寸。仅在这次同步搭建期间复用形状，
// 每个部件有独立的顶点缓冲区，允许上色、改 UV、缩放。出栈后就释放样板。
const patterns=new Map()
function patterned(key,build){
  if(!patterns.size)queueMicrotask(()=>patterns.clear())
  if(!patterns.has(key))patterns.set(key,build())
  const source=patterns.get(key)
  const copy=new T.BufferGeometry().copy(source)
  copy.type=source.type
  return copy
}
export function ball(g,c,x,y,z,rx,ry=rx,rz=rx,n=16) {
  const geo = patterned('sphere'+n,()=>new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.68))))
  geo.scale(rx,ry,rz)
  return mesh(g,geo,c,x,y,z)
}
export function block(g,c,x,y,z,w,h,d,r=0,detail=1) {
  const geo = r>0?patterned([w,h,d,r,detail].join('/'),()=>new T.RoundedBoxGeometry(w,h,d,detail,Math.min(w/2,h/2,d/2,r))):new T.BoxGeometry(w,h,d)
  return mesh(g,geo,c,x,y,z)
}
export function cyl(g,c,x,y,z,rt,h,rb=rt,n=20) {
  return mesh(g,new T.CylinderGeometry(rt,rb,h,n),c,x,y,z)
}
export function bar(g,c,a,b,r,rt=r,n=10) {
  const dir = v(...b).sub(v(...a))
  const mid = v(...a).addScaledVector(dir,0.5)
  const m = cyl(g,c,mid.x,mid.y,mid.z,rt,dir.length(),r,n)
  m.quaternion.setFromUnitVectors(v(0,1,0),dir.normalize())
  return m
}
export function oval(g,c,x,y,z,r,tube,ny=1,n=32) {
  const geo = new T.TorusGeometry(r,tube,7,n)
  geo.scale(1,ny,1)
  return mesh(g,geo,c,x,y,z)
}
export function tube(g,c,p,r,segments=16,sides=7,closed=false) {
  const curve = new T.CatmullRomCurve3(p.map(a=>v(...a)),closed)
  return mesh(g,new T.TubeGeometry(curve,segments,r,sides,closed),c)
}

// 连续曲面缝合：闭合处保留两份 UV，平均法线，避免背面出现明显的竖线。
export function grid(nx,ny,fn,{flip=false,wrap=true}={}) {
  const pos=[],uv=[],idx=[]
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
    const a=i/nx, b=j/ny
    const p=fn(a,b,i,j)
    pos.push(p[0],p[1],p[2])
    uv.push(a,b)
    if (i===nx||j===ny) continue
    const k=j*(nx+1)+i,l=k+nx+1
    if(flip)idx.push(k,l,k+1,k+1,l,l+1)
    else idx.push(k,k+1,l,k+1,l+1,l)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  if(wrap) {
    const n=geo.attributes.normal
    for(let j=0;j<=ny;j++){
      const s=j*(nx+1), e=s+nx
      const m=v().fromBufferAttribute(n,s).add(v().fromBufferAttribute(n,e)).normalize()
      n.setXYZ(s,m.x,m.y,m.z)
      n.setXYZ(e,m.x,m.y,m.z)
    }
  }
  return geo
}
export function section(points,t) {
  const p=(points.length-1)*clamp(t), i=Math.min(points.length-2, Math.floor(p))
  const a=points[Math.max(i-1,0)], b=points[i], c=points[i+1], d=points[Math.min(points.length-1,i+2)]
  const f=p-i
  return b.map((n,j)=>n+0.5*f*(c[j]-a[j]+f*(2*a[j]-5*n+4*c[j]-d[j]+f*(3*(n-c[j])+d[j]-a[j]))))
}
// 变截面曲线。控制点依次为 x y z 横向半宽 纵深半径，可用于发束、叶片或织物。
export function sweepGeometry(points,front=[0,0,1],steps=18,n=10,twist=0) {
  points=points.map(([x,y,z,a,b=a])=>[x,y,z,a,b])
  let last=-1,center,right,normal,rx,rz,previous
  const facing=v(...front).normalize()
  return grid(n,steps,(u,t)=>{
    if(t!==last) {
      const p=section(points,t)
      const up=v(...section(points,t+0.001)).sub(v(...section(points,t-0.001))).normalize()
      // 沿中心线平行移动截面，避免向内卷起的发尾在切线跨过正面时翻转。
      right=previous?previous.clone().addScaledVector(up,-previous.dot(up)):v().crossVectors(facing,up)
      if(right.lengthSq()<1e-5)right.crossVectors(Math.abs(up.y)<.85?v(0,1,0):v(1,0,0),up)
      previous=right.normalize().clone()
      right.applyAxisAngle(up,t*twist)
      normal=v().crossVectors(up,right).normalize()
      center=v(...p)
      rx=Math.max(.0007,p[3])
      rz=Math.max(.0007,p[4]??p[3])
      last=t
    }
    const ang=(u-.5)*TAU
    return center.clone().addScaledVector(right,Math.sin(ang)*rx).addScaledVector(normal,Math.cos(ang)*rz).toArray()
  },{flip:true})
}
export function sweep(g,c,pts,front,steps,n,twist) {
  return mesh(g,sweepGeometry(pts,front,steps,n,twist),c)
}
export function spin(g,c,x,y,z,points,n=28) {
  const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
  return mesh(g,geo,c,x,y,z)
}
export function canvasTexture(w,h,draw) {
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  const ctx=el.getContext('2d')
  draw(ctx,w,h)
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

// 静态批合并只需要顶点数据。派生类型的 clone() 会先按默认参数重建圆角、
// 车削面和圆管，再用原数据覆盖。直接复制缓冲区，避免二次生成数千件小物。
function batchCopy(g){
  if(g.index)return new T.BufferGeometry().copy(g)
  const {position:p,normal:n,uv:t}=g.attributes
  // 圆角盒占了绝大多数未索引的三角形。沿用引擎的 1e-4 合并精度、初次出现顺序
  // 和位置/法线/UV 的全量比较。带颜色、蒙皮、形变或交错属性的网格走通用路径。
  if(g.type!=='RoundedBoxGeometry'||Object.keys(g.attributes).length!==3||
     Object.keys(g.morphAttributes).length||p?.itemSize!==3||n?.itemSize!==3||t?.itemSize!==2||
     [p,n,t].some(a=>a.normalized||a.isInterleavedBufferAttribute||!(a.array instanceof Float32Array)))return T.mergeVertices(g)
  const size=p.count,mask=2**Math.ceil(Math.log2(size*2))-1
  const slots=new Int32Array(mask+1),keys=new Int32Array(size*8)
  const index=new Uint32Array(size),first=new Uint32Array(size)
  let used=0
  for(let i=0;i<size;i++){
    const k=i*8
    for(let j=0;j<3;j++){
      keys[k+j]=p.array[i*3+j]*10000+.5
      keys[k+3+j]=n.array[i*3+j]*10000+.5
    }
    keys[k+6]=t.array[i*2]*10000+.5
    keys[k+7]=t.array[i*2+1]*10000+.5
    let code=0
    for(let j=0;j<8;j++)code=Math.imul(code^keys[k+j],16777619)
    let slot=(code^(code>>>16))&mask
    while(slots[slot]){
      const at=(slots[slot]-1)*8
      let j=0
      while(j<8&&keys[at+j]===keys[k+j])j++
      if(j===8)break
      slot=(slot+1)&mask
    }
    if(slots[slot])index[i]=index[slots[slot]-1]
    else{slots[slot]=i+1;index[i]=used;first[used++]=i}
  }
  const out=new T.BufferGeometry()
  const indices=used<65536?new Uint16Array(index):index
  out.setIndex(new T.BufferAttribute(indices,1))
  for(const [name,a] of Object.entries(g.attributes)){
    const copy=new T.BufferAttribute(new Float32Array(used*a.itemSize),a.itemSize)
    for(let i=0;i<used;i++)copy.copyAt(i,a,first[i])
    out.setAttribute(name,copy)
  }
  return out
}

// 保留可动关节，合并其下的静态网格。同种材质共用顶点色，减少绘制提交。
export function batch(root,{recursive=true}={}) {
  const buckets=new Map()
  const inv=new T.Matrix4()
  root.updateWorldMatrix(true,true)
  inv.copy(root.matrixWorld).invert()
  function collect(o){
    if (o!==root && (o.isBone || o.userData.moving)) return
    if(o.isMesh && !o.userData.separate && !o.isSkinnedMesh){
      const m=o.material
      if(Array.isArray(m)||(m.transparent&&!m.userData.combine)||m.emissiveMap||m.isShaderMaterial||m.userData.unique)return
      const key=[m.type,m.side,m.flatShading,m.roughness,m.metalness,o.castShadow,o.receiveShadow,o.renderOrder,m.depthWrite,m.emissive?.getHex(),m.emissiveIntensity,m.map?.uuid,m.opacity,m.alphaTest].join(':')
      if(!buckets.has(key)) buckets.set(key,[])
      buckets.get(key).push(o)
    }else if(o===root||recursive) o.children.forEach(collect)
  }
  collect(root)
  for(const objects of buckets.values()){
    if(objects.length<2)continue
    const gs=[]
    for(const o of objects){
      const geo=batchCopy(o.geometry)
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
      const c=o.material.color
      let colors=geo.attributes.color
      if(!colors)painted(geo,()=>c)
      else for(let j=0;j<colors.count;j++)colors.setXYZ(j,colors.getX(j)*c.r,colors.getY(j)*c.g,colors.getZ(j)*c.b)
      if(!geo.attributes.uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))
      gs.push(geo)
    }
    const merged=T.mergeGeometries(gs)
    if(!merged)throw Error('无法合并 '+root.name)
    const a=objects[0], mat=a.material.clone()
    mat.color.set(0xffffff);mat.vertexColors=true
    const m=mesh(root,merged,mat)
    m.name=root.name+' · geometry'
    m.castShadow=a.castShadow;m.receiveShadow=a.receiveShadow;m.renderOrder=a.renderOrder
    for(const o of objects) o.removeFromParent()
    for(const g of gs)g.dispose()
  }
  function prune(g){
    for(const child of [...g.children]){
      if(!child.isGroup||child.userData.moving)continue
      prune(child)
      if(!child.children.length)g.remove(child)
    }
  }
  prune(root)
  return root
}
export function release(root) {
  const resources=new Set()
  root.traverse(o=>{
    if(o.geometry)resources.add(o.geometry)
    if(o.skeleton)resources.add(o.skeleton)
    const m=o.material
    if(m){
      for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
      resources.add(m)
    }
  })
  for(const r of resources)r.dispose()
}
