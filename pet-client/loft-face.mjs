// 面部是贴合头部曲率的表情纹理。以眼球方向和脸颊纬度定位五官，转身时自然缩短。
import { T, TAU, clamp, grid, mesh, mat, canvasTexture, ball } from './loft-forms.mjs'

// 眼睑闭合用实际秒数，与动作片段的长度分开。循环动作首尾保持睁眼。
const blinks=[3.03,8.46,12.71,13.06,18.57,23.16,29.4,33.84]
export function eyelids(time,cycle=0,continuous=false){
  const at=cycle?time%cycle:time%37.6
  let d=Infinity
  if(cycle){
    if(cycle<2.5)return 1
    d=at-.687*cycle
  }else{
    for(const t of blinks)if(at>=t-.068&&at<t+.147){d=at-t;break}
  }
  if(continuous){
    // 实时加载的曲面能在形态键之间插值，沿原眨眼窗口先快收再慢放。
    const t=clamp(d<0?-d/.068:(d-.041)/.106)
    return t*t*(3-2*t)
  }
  return d<-.068||d>=.147?1:d<-.035||d>=.104?.74:d<0||d>=.064?.36:0
}

function ellipse(ctx,x,y,a,b,fill) {
  ctx.beginPath(); ctx.ellipse(x,y,a,b,0,0,TAU)
  ctx.fillStyle=fill;ctx.fill()
}
function path(ctx,d,fill,stroke,width=1) {
  const p=new Path2D(d)
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
}
function gradient(ctx,y1,y2,stops) {
  const g=ctx.createLinearGradient(0,y1,0,y2)
  stops.forEach(([p,c])=>g.addColorStop(p,c))
  return g
}
function blush(ctx,x,y,rx,ry,alpha) {
  ctx.save()
  ctx.translate(x,y);ctx.scale(rx,ry)
  const g=ctx.createRadialGradient(0,0,.01,0,0,1)
  g.addColorStop(0,'rgba(255,103,114,'+alpha+')')
  g.addColorStop(1,'rgba(255,101,118,0)')
  ellipse(ctx,0,0,1,1,g)
  ctx.restore()
}
function eye(ctx,lid,smile,look) {
  // 深色上眼线、浅色下缘、虹膜高光。五官只随头部转动，不朝镜头旋转。
  const brow=smile?'M27 19 Q44 5 63 14':'M30 14 Q47 7 64 14'
  path(ctx,brow,null,'#83504bbd',2.2)
  ctx.save()
  ctx.translate(51,53)
  if(lid===0) {
    path(ctx,smile?'M-23 7 Q-8 -19 21 0 L30 -4 L26 3 L31 3 Q25 8 17 6 Q-3 -5 -21 10 Z':'M-22 1 Q-5 16 21 1 L28 -4 L26 2 L32 1 Q17 17 -6 12 Q-22 9 -22 1','#372636')
    ctx.restore()
    return
  }
  // 上眼睑下移，虹膜在眼皮后保持原来的半径。
  const offset=8*(1-lid)
  ctx.translate(0,offset)
  ctx.scale(.925,lid*.981)
  const opening='M-23 -5 C-21 -29 20 -29 25 -8 C31 14 17 25 -4 24 C-20 22 -26 8 -23 -5Z'
  path(ctx,opening,gradient(ctx,-23,24,[[0,'#cfb2ad'],[.29,'#f5dad6'],[.78,'#fffaf0'],[1,'#fff2e6']]))
  ctx.save();ctx.clip(new Path2D(opening))
  ctx.scale(1,1/lid)
  ctx.translate(look,1-offset/.981)
  ellipse(ctx,-1,-1,22,25,'#242038')
  ellipse(ctx,-1,-1,20.5,23,gradient(ctx,-23,23,[[0,'#100f2e'],[.36,'#172043'],[.60,'#2f4e80'],[.8,'#518db6'],[1,'#8fe0f7']]))
  path(ctx,'M-20 3 Q-7 25 18 2 Q16 19 -2 21 Q-17 21 -20 3','#86d4f279')
  ellipse(ctx,-2,-4,10.6,15.5,gradient(ctx,-16,12,[[0,'#19182f'],[.64,'#1c2544'],[1,'#325679']]))
  for(let i=0;i<13;i++){
    const a=.26+i*.224
    const l=12.8+Math.sin(i*26)*1.8
    ctx.beginPath()
    ctx.moveTo(-1+Math.cos(a)*l,Math.sin(a)*(l+1))
    ctx.lineTo(-1+Math.cos(a)*18,Math.sin(a)*19.8)
    ctx.lineWidth=i%3===0?1.45:.75
    ctx.strokeStyle='#bceeff55';ctx.stroke()
  }
  ellipse(ctx,-8.3,-10.2,5.26,4.76,'#fffdf6')
  ellipse(ctx,12,7,3.2,2.8,'#eefeff')
  ellipse(ctx,7.5,12,1.4,1.3,'#fff')
  ellipse(ctx,-12,12,2.7,1.6,'#a0f5ff')
  path(ctx,'M9 -12 L10 -9 L13 -8 L10 -7 L9 -4 L8 -7 L5 -8 L8 -9Z','#d1defdee')
  ctx.restore()
  path(ctx,'M-24 -3 Q-22 -24 -1 -25 Q14 -28 23 -19 L30 -23 L28 -18 L34 -18 Q32 -12 26 -10 Q30 -4 25 8 Q21 -16 8 -16 Q-16 -22 -24 -3Z','#2a2030')
  path(ctx,'M-24 -2 Q-22 -23 -2 -24 Q14 -26 23 -18 Q16 -23 7 -21 Q-16 -22 -24 -2','#422c39')
  path(ctx,'M-19 17 Q-12 24 -5 24 M15 20 Q22 18 24 12',null,'#954f50',1.1)
  path(ctx,'M-19 -24 Q-1 -35 15 -29',null,'#c7827688',1.6)
  ctx.restore()
}
function portrait(ctx,w,h,lid=1,mouth=0,smile=false,look=0) {
  ctx.save()
  ctx.clearRect(0,0,w,h)
  ctx.translate(w/2,h/2);ctx.scale(w/640,h/320)
  ctx.fillStyle=gradient(ctx,-50,160,[[0,'#efb599'],[.35,'#ffdbc4'],[.55,'#ffebd9'],[.86,'#ffe6d4'],[1,'#f6b6ab']])
  ctx.fillRect(-330,-164,660,328)
  ctx.lineCap='round';ctx.lineJoin='round'
  for(const side of [-1,1]) {
    ctx.save()
    ctx.scale(side,1)
    blush(ctx,76,75,34,18,smile?.52:.33)
    for(let j=0;j<4;j++){
      const x=62+j*5
      path(ctx,'M'+x+' 75 l-3 6',null,'#d86f6a96',1.65)
    }
    ellipse(ctx,73,70,3,1.3,'#ffefe1dd')
    eye(ctx,lid,smile,look*side)
    ctx.restore()
  }
  blush(ctx,0,72,8,5,.15)
  path(ctx,'M-2 70 Q0 69 2 70',null,'#fff0d7',1.2)
  if(mouth===3){
    ellipse(ctx,0,91,4.33,5.37,'#8a3e49')
    ellipse(ctx,0,93.43,2.95,1.98,'#ff9d91')
  }else if(mouth>0){
    ctx.save();ctx.translate(0,88.1);ctx.scale(mouth===2?1.15:.71,mouth===2?1.22:.65)
    path(ctx,'M-12 -3 Q0 1 12 -3 C11 14 -10 14 -12 -3Z','#933c4b','#793840',1.5)
    path(ctx,'M-8 5 Q0 1 8 5 Q1 13 -8 5','#ff9a91')
    ctx.restore()
  } else {
    path(ctx,smile?'M-11 89 Q0 99 11 89':'M-6.6 89 Q0 94.8 6.6 89',null,'#8a4748',2)
  }
  ctx.restore()
}

export function makeFace(head) {
  const tex=canvasTexture(2048,1024,()=>{})
  tex.generateMipmaps=true
  const skin=mat(0xffffff,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.22})
  const geo=grid(112,80,(u,t)=>{
    const a=(u-.5)*TAU,b=(t-.5)*Math.PI
    // 幼圆脸：下半部横向更饱满，面颊向前鼓，颏底保持连续弧度。
    const y=Math.sin(b), r=Math.pow(Math.max(0,Math.cos(b)),y<0?.734:1)
    const cheek=1+.076*Math.exp(-((y+.57)**2)/.068)
    const x=.628*Math.sin(a)*r*cheek
    // 下颌的中心随纬度前移。下巴底点在嘴唇下方偏内，避免半球收在脖子中央。
    const jaw=Math.max(-y,0)
    const front=Math.cos(a),chin=.331*Math.pow(jaw,2.69)+.025*jaw**16
    const z=.606*front*r*(1+.226*Math.max(front,0)*Math.sin(a)**2)
    const chinY=.566*y-.016*jaw*jaw+.165*x*x*jaw**4
    // 侧面只留很浅的鼻尖、唇峰，口腔下方的轮廓继续向前圆转。
    const nose=.019*Math.exp(-((x/.061)**2+((chinY+.32)/.04)**2))
    const lip=.011*Math.exp(-((x/.098)**2+((chinY+.417)/.029)**2))
    return [x,chinY,z+.055+chin+Math.max(0,front)*(nose+lip)]
  })
  // 局部正投影 UV 保持虹膜正圆。仅烘到前半球，头转动时跟随网格。
  const pos=geo.attributes.position,uv=geo.attributes.uv
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i)
    if(Math.abs(uv.getX(i)-.5)<.25)uv.setXY(i,.5+x/(640*.0047),.5+y/(320*.00463))
  }
  const face=mesh(head,geo,skin)
  face.name='脸颊 · 表情'
  face.receiveShadow=false
  for(const s of [-1,1]) {
    ball(head,0xfbb199,s*.61,-.22,.014,.10,.136,.090)
    ball(head,0xe78982,s*.653,-.22,.074,.049,.068,.026)
  }
  let prev=null
  const set=(lid=1,mouth=0,smile=false,look=0)=>{
    const key=[lid,mouth,+smile,look].join('/')
    if(key===prev)return
    prev=key;set.state={lid,mouth,smile}
    const canvas=tex.image
    portrait(canvas.getContext('2d'),canvas.width,canvas.height,lid,mouth,smile,clamp(look,-4,4))
    tex.needsUpdate=true
  }
  set()
  return set
}
