// 木纹、釉色、编织物与远景均为确定性的本地程序材质，无外部纹理请求。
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
function rugs(ctx,w,h){
  const rand=rng(4892)
  ctx.fillStyle='#f6eadd'
  ctx.fillRect(0,0,w,h)
  ctx.translate(w/2,h/2)
  for(let r=3;r<w*.506;r+=9.83){
    const n=Math.ceil(TAU*r/8)
    ctx.strokeStyle='#bfa087'
    ctx.lineWidth=10;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()
    for(let j=0;j<n;j++){
      const a=j*TAU/n
      ctx.save();ctx.rotate(a);ctx.translate(r,0);ctx.rotate(.7)
      ctx.beginPath();ctx.ellipse(0,0,6.2,2.89,0,0,TAU)
      ctx.fillStyle=rand()>.4?'#efdbca':'#efd6bd'
      ctx.fill();ctx.strokeStyle='#fff5e5';ctx.lineWidth=1.47
      ctx.beginPath();ctx.ellipse(0,-1.16,5.27,1.21,0,3.43,6.32);ctx.stroke()
      ctx.restore()
    }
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
  const rug=surface(0xfff6e5,canvasTexture(1024,1024,rugs))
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
export function pot(g,f,x,y,z,s=1,seed=3,flowers=false,c=0xf4e2c9){
  const r=rng(seed)
  const p=group(g,'盆栽',x,y,z)
  p.scale.setScalar(s)
  spin(p,c,0,0,0,[[.09,0],[.124,.012],[.148,.107],[.15,.193],[.159,.196],[.158,.218],[.139,.22],[.132,.165],[0,.155]],20)
  cyl(p,0x725342,0,.19,0,.141,.019,.141,16)
  cyl(p,0xbd9c76,0,.204,0,.159,.014)
  for(let i=0;i<(flowers?9:16);i++){
    const a=i*TAU*.382,k=.06+r()*.195
    const dx=Math.sin(a),dz=Math.cos(a),h=(flowers?.44:.334)+r()*.259
    const top=[dx*k,h,dz*k]
    bar(p,0x667136,[0,.176,0],top,.005,.004,5)
    for(let j=1;j<=2;j++){
      const st=[dx*k*.68,.169+(h-.169)*.65,dz*k*.68]
      const face=[dx+.38*(r()-.5),.12,dz+.38*(r()-.5)]
      const pt=[st[0]+.1*dx,st[1]+.122,st[2]+.106*dz]
      const t=j===1?pt:top
      const o=ball(p,[0x51763c,0x739747,0x82a157,0x97ae61,0x4d6f42][Math.floor(r()*5)],...t,.043,.131,.015,7)
      o.rotation.order='YXZ'
      o.rotation.y=a+j*.14;o.rotation.x=.37+r()*.86
    }
    if(flowers){
      const flower=group(p,'',...top);flower.rotation.y=a;flower.rotation.x=-.58
      for(let k=0;k<6;k++)ball(flower,i%2?0xfffcee:0xffe3cb,Math.sin(k*TAU/6)*.038,Math.cos(k*TAU/6)*.038,0,.027,.039,.019,7).rotation.z=-k*TAU/6
      ball(flower,0xe9b251,0,0,.009,.026,.025,.021,8)
    }
  }
  f.shadow(p,0,.004,0,.495,.4,.32)
  return p
}
export function olive(g,f,x,z) {
  const p=group(g,'橄榄树',x,0,z),r=rng(25)
  spin(p,cream,0,0,0,[[.21,0],[.269,.017],[.334,.19],[.30,.436],[.255,.478],[.277,.494],[.276,.54],[.238,.522],[0,.30]],24)
  cyl(p,0x5a4130,0,.495,0,.238,.004)
  tube(p,0x745033,[[0,.44,0],[.015,.71,0],[-.056,1.03,.004],[.05,1.24,0],[.124,1.68,-.04]],.032,13,6)
  for(let i=0;i<16;i++){
    const a=i*2.4,h=.67+i*.057,dx=Math.sin(a),dz=Math.cos(a),l=.218+r()*.305
    const start=[.037,h,0],end=[l*dx,h+.328+r()*.237,l*dz]
    bar(p,0x795336,start,end,.014,.004,6)
    for(let j=0;j<11;j++){
      const k=.25+r()*.78
      const ax=a+(j%2?1:-1)*(.55+r()*.98)
      const p0=start.map((u,i)=>mix(u,end[i],k))
      const off=[.102*Math.sin(ax),.065+r()*.108,.113*Math.cos(ax)]
      const p1=p0.map((x,i)=>x+off[i])
      const o=ball(p,[0x50723d,0x759043,0x576f36,0x8c984b,0x8aaa58][j%5],...p1,.049,.128,.014,7)
      o.rotation.order='YXZ';o.rotation.y=ax;o.rotation.x=1.35-r()*.79
      bar(p,0x66743c,p0,p1,.004,.003,4)
    }
  }
  f.shadow(p,0,.006,0,1.21,.815,.48)
  return p
}
