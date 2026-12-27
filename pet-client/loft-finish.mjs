// 木纹、釉色、编织物与远景均为确定性的本地程序材质，无外部纹理请求。
import { braidTexture } from './loft-textiles.mjs'
import { Scenery,blend } from './loft-scenery.mjs'
import { T, TAU, v, rng, mesh, mat, block, ball, group, canvasTexture, clamp, cyl, bar, tube, sweep, spin, batch, mix } from './loft-forms.mjs'
export const oak=0xc48756, honey=0xe3a677, lightOak=0xe7b47f, darkWood=0x95583d, edge=0x74402d,
  cream=0xfff1d9, linen=0xf9e4cf, enamel=0x7291b1, mist=0xaec9d8, indigo=0x344965, ink=0x263349,
  brass=0xe2aa58, leaf=0x719858

const repeat=t=>{ t.wrapS=t.wrapT=T.RepeatWrapping;return t }
function grain(ctx,w,h) {
  const r=rng(34589)
  ctx.fillStyle='#f8f6f2';ctx.fillRect(0,0,w,h)
  for (let i=0;i<640;i++){
    const y=r()*h
    ctx.lineWidth=.45+Math.pow(r(),6)*3.26
    ctx.strokeStyle=i%4===0?'rgba(255,255,255,.72)':'rgba(118,82,63,'+(.022+r()*.082)+')'
    const j=r()*2.4, s=r()*4
    ctx.beginPath()
    for (let x=-5;x<=w+5;x+=4){
      const a=TAU*x/w, b=TAU*y/h
      const P=y+Math.sin(a*2+b*3+s*.22)*j+Math.sin(b+a*3)*.74+4.32*Math.cos(a+b*1.9)
      ctx.lineTo(x,P)
    }
    ctx.stroke()
  }
  for(let j=0;j<5;j++){
    const x=64+r()*(w-128),y=15+r()*(h-30)
    for(let i=0;i<7;i++){
      ctx.strokeStyle='rgba(142,99,56,'+(.035+r()*.048)+')'
      ctx.lineWidth=.63+r()*1.15
      ctx.beginPath();ctx.ellipse(x,y,i*6+1,i*1.53+.4,.022,0,TAU);ctx.stroke()
    }
  }
}
function weave(ctx,w,h) {
  const r=rng(67)
  ctx.fillStyle='#efede9';ctx.fillRect(0,0,w,h)
  for(let j=0;j<h;j+=4){
    ctx.fillStyle='#ffffff8d';ctx.fillRect(0,j,w,1);ctx.fillRect(j,0,1,h)
    for(let i=0;i<w;i+=4){
      ctx.fillStyle='rgba(88,71,92,'+(.018+r()*.135)+')'
      ctx.fillRect(i,j+(i%8?1:0),3,1.67)
    }
  }
}
function gingham(ctx,w,h) {
  weave(ctx,w,h)
  ctx.fillStyle='#4971a4b0'
  for(let i=0;i<w;i+=w/4) {
    ctx.fillRect(i,0,w/8,h);ctx.fillRect(0,i,w,h/8)
  }
  ctx.fillStyle='#fcf1dfae'
  for(let i=w/16;i<w;i+=w/4) {
    ctx.fillRect(i-1.25,0,2.5,h);ctx.fillRect(0,i-1.25,w,2.5)
  }
}
function photo(ctx,w,h){
  const r=rng(674)
  const grad=ctx.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#74abcc');grad.addColorStop(.48,'#fef1cb');grad.addColorStop(.51,'#9ad3d1');grad.addColorStop(1,'#357ca2')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fff3bf';ctx.beginPath();ctx.arc(w*.68,h*.337,w*.108,0,TAU);ctx.fill()
  for (let i=0;i<180;i++){
    const y=r()*h*.471
    ctx.fillStyle='rgba(255,243,208,'+(.15+r()*.55)+')'
    ctx.fillRect(w*.674+(r()-.5)*(.126*w+y*.741),h*.51+y,r()*w*.16,.77+r()*3)
  }
  ctx.fillStyle='#35516a'
  ctx.fill(new Path2D('M0 234 L73 221 L151 184 L195 211 L230 210 L312 238 L311 265 L0 270 Z'))
  ctx.fillStyle='#ffffef'
  ctx.fill(new Path2D('M331 326 L331 273 L353 326Z M326 331 L360 331 L354 336 L331 336Z M326 326 L298 326 L326 278 Z'))
}
export function finishes() {
  const grainTex=repeat(canvasTexture(1024,256,grain))
  const cloth=repeat(canvasTexture(256,256,weave))
  const check=repeat(canvasTexture(512,512,gingham))
  const colors=new Map()
  const surface=(c,tex)=>{
    const key=String(c)+tex.uuid
    if(!colors.has(key)) colors.set(key,mat(c,{map:tex}))
    return colors.get(key)
  }
  const wood=c=>surface(c,grainTex)
  const fabric=c=>surface(c,cloth)
  const plaid=surface(0xfff9f2,check)
  const rug=surface(0xfffcf6,canvasTexture(1536,1536,braidTexture))
  const art=canvasTexture(512,512,photo)
  const smudge=canvasTexture(128,128,(ctx,w,h)=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    for(const [p,a] of [[0,1],[.37,.804],[.63,.46],[.79,.19],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  })
  function shadow(g,x,y,z,w,d,a=.36,color=0x522f27){
    const m=mat(color,{basic:true,transparent:true,map:smudge,depthWrite:false,opacity:a})
    m.userData.combine=true
    const s=mesh(g,new T.PlaneGeometry(w,d),m,x,y,z)
    s.rotation.x=-Math.PI/2
    s.renderOrder=1
    return s
  }
  function board(g,c,x,y,z,w,h,d,r=.009) {
    const b=block(g,wood(c),x,y,z,w,h,d,r)
    // 按实际几何朝向贴图，长边沿木材纹理。
    const a=b.geometry.attributes
    const uv=a.uv,p=a.position,n=a.normal
    for(let i=0;i<p.count;i++){
      const xx=p.getX(i),yy=p.getY(i),zz=p.getZ(i)
      const X=Math.abs(n.getX(i)),Y=Math.abs(n.getY(i)),Z=Math.abs(n.getZ(i))
      let u,v
      if (Y>=X&&Y>=Z){u=w>=d?xx:zz;v=w>=d?zz:xx}
      else if(X>Z){u=h>d?yy:zz;v=h>d?zz:yy}
      else {u=w>=h?xx:yy;v=w>=h?yy:xx}
      uv.setXY(i,u*.53+.215*x,v*2.12+.34*y)
    }
    return b
  }
  return {wood,board,fabric,plaid,rug,art,shadow}
}

export function book(g,x,y,z,w,h,d,c,angle=0){
  const obj=group(g,'',x,y,z)
  obj.rotation.z=angle
  block(obj,c,0,h/2,0,w,h,d,.004)
  block(obj,cream,0,h*.51,-.006,w*.8,h*.98,d*.94)
  for (const off of [.15,.72,.80])block(obj,brass,0,off*h,d*.506,w*.72,.009,.008)
  return obj
}
export function books(g,x,y,z,count=6,seed=32){
  const rand=rng(seed),pal=[0x5f7b99,0xb68067,0xffe9cf,0x526470,0xb2ac89,0x9d685c,0x6c957f]
  for(let i=0;i<count;i++){
    const w=.048+rand()*.05
    book(g,x+w/2,y,z,w,.18+rand()*.135,.178,pal[(i+seed)%pal.length],i===count-1?-.24:0)
    x+=w+.004
  }
}
export function frame(g,f,x,y,z,w,h) {
  const b=group(g,'海与夏天',x,y,z)
  f.board(b,darkWood,0,0,0,w,h,.052,.013)
  block(b,cream,0,0,.024,w-.051,h-.051,.012)
  mesh(b,new T.PlaneGeometry(w-.124,h-.124),mat(0xfaf7f2,{map:f.art}),0,0,.032)
  return b
}
// 叶片的中脉接在枝条上。不同叶保留弧度和扭转，朝窗一侧略薄。
function foliage(leaves,base,theta,length,lift,width,curve,color,roll=.05){
  const dx=Math.sin(theta),dz=Math.cos(theta),span=Math.hypot(length,lift)
  const nx=-lift*dx/span,ny=length/span,nz=-lift*dz/span
  let last
  for(let i=0;i<=6;i++){
    const t=i/6,w=width*Math.sin(Math.PI*t)**.812*(1.25-.59*t),at=leaves.p.length/3
    const x=base[0]+dx*t*length,y=base[1]+t*lift+curve*Math.sin(t*Math.PI),z=base[2]+dz*t*length
    const hint=.803+.309*t
    for(const j of [-1,0,1]){
      const d=w*j,h=roll+.235*t,b=Math.abs(j)
      const n=.374*j-h
      leaves.vertex(x+dz*d,y+d*h-.213*w*b,z-dx*d,nx+dz*n,ny+.29,nz-dx*n,color,hint*(1-.165*b+.067*j),t,b)
    }
    if(i)for(let j=0;j<2;j++){
      const a=last+j,b=at+j
      leaves.i.push(a,b,a+1,a+1,b,b+1)
    }
    last=at
  }
}
function sprout(p,leaves){
  leaves.finish(p,'新叶',mat(0xffffff,{side:T.DoubleSide,vertexColors:true}),true)
}
export function pot(g,f,x,y,z,s=1,seed=3,flowers=false,c=0xf4e2c9){
  const r=rng(seed),leaves=new Scenery(),wood=new Scenery()
  const p=group(g,'盆栽',x,y,z)
  p.scale.setScalar(s)
  spin(p,c,0,0,0,[[0,0],[.117,.002],[.13,.034],[.15,.183],[.161,.192],[.161,.218],[.141,.219],[.132,.165],[0,.155]],26)
  cyl(p,0x725342,0,.19,0,.141,.019,.141,16)
  for(const dy of [.035,.061,.183]){
    const R=.127+dy*.154
    cyl(p,dy===.183?brass:mist,0,dy,0,R+.002,.007,R+.001,26)
  }
  for(let i=0;i<(flowers?8:17);i++){
    const a=i*TAU*.382,k=.064+r()*.165
    const dx=Math.sin(a),dz=Math.cos(a),h=(flowers?.438:.313)+r()*.239
    const top=[dx*k,h,dz*k],low=[dx*.028,.192,dz*.028]
    wood.rod(low,top,.006,.004,0x667136,5)
    for(let j=0;j<3;j++){
      const aa=a+(j===2?0:j?1.28:-1.146),t=[.411,.663,.982][j]
      const start=low.map((v,i)=>mix(v,top[i],t))
      const e=flowers?.686:1
      foliage(leaves,start,aa,(.089+r()*.092)*e,(.043+r()*.152)*e,(.039+r()*.049)*e,.026,
        blend(0x3e7452,0xabc469,.139+j*.213+r()*.352),r()-.47)
    }
    if(!flowers)continue
    const d=.054+r()*.046
    const flower=group(p,'小雏菊',...top)
    flower.rotation.order='YXZ'
    flower.rotation.y=a;flower.rotation.x=-.468-r()*.839
    for(let k=0;k<10;k++){
      const t=k*TAU/10
      const petal=ball(flower,i%3?0xfff9ec:0xffdcc2,Math.sin(t)*d*.606,Math.cos(t)*d*.606,.011,d*.184,d*.471,.013,7)
      petal.rotation.z=-t
    }
    ball(flower,0xe9b251,0,0,.015,d*.342,d*.342,.024,10)
  }
  wood.finish(p,'枝条',null,true)
  sprout(p,leaves)
  f.shadow(p,0,.004,0,.495,.4,.32)
  return p
}
export function olive(g,f,x,z) {
  const p=group(g,'橄榄树',x,0,z),r=rng(25),leaves=new Scenery(),wood=new Scenery()
  spin(p,cream,0,0,0,[[0,0],[.208,0],[.259,.027],[.292,.109],[.32,.221],[.309,.355],[.274,.458],[.254,.479],[.274,.501],[.274,.535],[.238,.533],[0,.3]],32)
  for(const [y,radius,height,tint] of [[.064,.276,.016,enamel],[.086,.286,.011,mist],[.422,.293,.012,brass],[.513,.276,.02,brass]]){
    spin(p,tint,0,y,0,[[radius-.009,-height/2],[radius,-height/2],[radius,height/2],[radius-.009,height/2]],36)
  }
  cyl(p,0x544436,0,.495,0,.238,.004)
  for(let i=0;i<56;i++){
    const a=i*2.39,d=.046+.163*r()
    wood.mound(d*Math.sin(a),.498,d*Math.cos(a),.026,.017,.02,[0x886c52,0xaa957a,0xaa815e][i%3],6,3,a,.11)
  }
  const trunk=new T.CatmullRomCurve3([[0,.433,0],[.03,.715,0],[-.051,1.021,.027],[.014,1.28,.032],[-.063,1.446,.031],[-.069,1.863,-.031]].map(pt=>v(...pt)))
  const point=t=>trunk.getPoint(t).toArray()
  for(let i=0;i<30;i++)wood.rod(point(i/30),point((i+1)/30),.045-.0012*i,.044-.0012*i,0x745033,10,0)
  for(let i=0;i<22;i++){
    const a=i*2.4,u=i/22,dx=Math.sin(a),dz=Math.cos(a)
    const start=point(.234+u*.736),L=(.246+r()*.169)*(1.112-.59*u*u)
    const end=[start[0]+dx*L,start[1]+(.234+r()*.191)*(1.28-.587*u),start[2]+dz*L]
    const along=t=>start.map((v,k)=>mix(v,end[k],t)-(k===1?.044*Math.sin(t*Math.PI):0))
    for(let k=0;k<6;k++)wood.rod(along(k/6),along((k+1)/6),.015-k*.002,.013-k*.002,0x735b3f,7,0)
    for(let k=0;k<6;k++){
      const u=.187+.153*k,here=along(u),side=a+(k%2?1:-1)*(.53+r()*1.106)
      const length=.086+r()*.086
      const tip=[here[0]+length*Math.sin(side),here[1]+.041+r()*.115,here[2]+length*Math.cos(side)]
      wood.rod(here,tip,.0049,.0028,0x81723f,5)
      for(let j=0;j<5;j++){
        const leaf=here.map((v,n)=>mix(v,tip[n],.282+.178*j))
        const axis=side+(j===4?0:(j%2?1:-1)*(1.4-.17*j))
        const green=blend(0x35634a,0x94b360,.12+.079*k+r()*.45)
        foliage(leaves,leaf,axis,.077+r()*.073,-.038+.163*r(),.021+r()*.014,.019,green,r()-.5)
      }
      if(k>1&&r()>.696){
        const o=[here[0]+.023*dx,here[1]-.047,here[2]+.023*dz]
        wood.rod(here,o,.003,.002,0x88874d,5)
        wood.mound(...o,.018,.027,.019,0x4b4d26,8,5,0,.02,r()>.318?0x929947:0x5c424a)
      }
    }
  }
  sprout(p,leaves)
  wood.finish(p,'木枝与果实',null,true)
  f.shadow(p,0,.006,0,1.21,.815,.48)
  return p
}
