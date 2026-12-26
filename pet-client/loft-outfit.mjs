import { T, TAU, v, mesh, group, joint, ball, cyl, bar, tube, oval, mat, spin, grid, painted, batch, sweep, clamp, shade, smooth, canvasTexture } from './loft-forms.mjs'
import { ribbon } from './loft-hair.mjs'

const indigo=0x212344, seam=0x141630, blue=0x32375e, milk=0xfff3ea, rose=0xd1aeb0
const gold=0xf1c375, skin=0xffd3b6
const dyed=mat(0xffffff,{vertexColors:true,side:T.DoubleSide})

// 裙面、金边和衬裙共用同一条钟形母线，所有图案附着在布料的 UV 上。
// t 从下摆走向腰带。内衬比外层短半径，抬腿时不会穿过外层褶裥。
function bell(t){
  return .568-.315*t+.069*Math.sin(Math.PI*t)
}
function pleat(a,t) {
  return (.72*Math.cos(14*a+.17*t)-.21*Math.cos(28*a+.34*t)+.11*Math.sin(7*a))*(1-.76*t)
}
function panel(a,t,edge=0) {
  const wave=pleat(a,t),r=bell(t)+.025*wave+edge
  return [r*(1.207-.19*t)*Math.sin(a),-.215+.355*t+.009*wave,.897*r*Math.cos(a)]
}
function trimMap(){
  return canvasTexture(2048,256,(ctx,w,h)=>{
    const fade=ctx.createLinearGradient(0,0,0,h)
    for(const [t,c] of [[0,'#241e44'],[.34,'#30305a'],[.61,'#39375f'],[.83,'#242346'],[1,'#151736']])fade.addColorStop(t,c)
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
    for(const [top,n,color] of [[220,2,'#887691'],[223,5,'#ecc486'],[228,1,'#fff6c9'],[243,3,'#403962'],[251,5,'#10132e'],[184,2,'#856979']]){
      ctx.fillStyle=color;ctx.fillRect(0,top,w,n)
    }
    for(let i=0;i<28;i++){
      ctx.save();ctx.translate((i+.5)*w/28,185)
      const light=i%2===0?'#f8ca80':'#c8a894'
      ctx.strokeStyle=light;ctx.lineWidth=2.4
      ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(-19,1);ctx.lineTo(0,-14);ctx.lineTo(19,1);ctx.lineTo(38,0);ctx.stroke()
      const diamond=new Path2D('M0 -29 Q5 -11 15 0 Q4 9 0 24 Q-3 10 -15 0 Q-5 -12 0 -29 Z')
      ctx.fillStyle=light;ctx.fill(diamond)
      ctx.fillStyle='#6a5264';ctx.fill(new Path2D('M0 -15 L7 0 L0 12 L-7 0 Z'))
      ctx.fillStyle='#ffe0aa';ctx.beginPath();ctx.arc(0,0,3.3,0,TAU);ctx.fill()
      for(const k of [-1,1]){
        ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(k*20,-8,3.3,6,k*.68,0,TAU);ctx.fill()
      }
      ctx.restore()
    }
  })
}
function skirtLayers(g){
  const silk=grid(224,22,(u,t)=>panel((u-.5)*TAU,t))
  painted(silk,(x,y,z,u,t)=>new T.Color(0xffffff).multiplyScalar(.894+.232*pleat((u-.5)*TAU,t)))
  mesh(g,silk,mat(0xffffff,{map:trimMap(),vertexColors:true,side:T.DoubleSide}))
  // 外裙边缘反折向内，收住衬裙的上边。
  const hem=grid(224,6,(u,t)=>{
    const p=panel((u-.5)*TAU,0,-.046*(1-t))
    p[1]-=.009*Math.sin(t*Math.PI)
    return p
  })
  painted(hem,(_x,_y,_z,_u,t)=>shade(0x171329,0x403660,t*.49))
  mesh(g,hem,dyed)
  const ruffle=(u,t,under=0)=>{
    const a=(u-.5)*TAU,cycle=28*a+.35,crest=.5+.5*Math.cos(cycle)
    const wave=pleat(a,0)
    const r=.527+.013*wave+.060*(1-t)+.011*Math.cos(cycle+.5)+under*.004
    const y=-.316+.143*t+.020*crest*(1-t)**2+.009*wave+.012*under
    return [r*Math.sin(a)*1.202,y,.898*r*Math.cos(a)]
  }
  const lower=grid(280,12,(u,t)=>ruffle(u,t))
  painted(lower,(_x,_y,_z,u,t)=>{
    const light=.83+.147*Math.sin(28*u*TAU+.12)-.51*smooth((t-.24)*1.6)
    return shade(0xb98c9d,0xfff7ed,light)
  })
  mesh(g,lower,dyed)
  for(const [t,color,width] of [[.006,0x916673,.004],[.066,0xfff2ea,.006],[.198,0xdebabb,.003]]){
    const points=Array.from({length:224},(_,i)=>ruffle(i/224,t,.32))
    tube(g,color,points,width,245,5,true)
  }
  // 贴着下缘的小圆孔和两道明线勾勒扇形花边。
  for(let j=0;j<28;j++){
    const p=ruffle((j+.44)/28,.336,.46)
    ball(g,0xba8f98,...p,.011,.012,.01,7)
  }
}
function frill(g,p,r,w,c=milk) {
  const geo=grid(36,4,(u,t)=>{
    const a=u*TAU,rad=r+w*t*.53+Math.sin(a*9)*w*.14,dy=w*(.5-t+.23*Math.cos(a*9))
    return [Math.sin(a)*rad,dy,Math.cos(a)*rad]
  },{flip:true})
  const o=mesh(g,geo,mat(c,{side:T.DoubleSide}),...p)
  return o
}
function embroidery(){
  // 柔白布料、蓝色鲸鱼和绣线整张铺在围裙上，裙摆形变时不会悬空。
  return canvasTexture(1024,512,(ctx)=>{
    const w=768,h=384
    ctx.scale(4/3,4/3)
    const paint=(d,c,b,n=4)=>{
      const path=new Path2D(d)
      if(c){ctx.fillStyle=c;ctx.fill(path)}
      if(b){ctx.strokeStyle=b;ctx.lineWidth=n;ctx.stroke(path)}
    }
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.fillStyle='#fff9f3';ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#e9cfd3';ctx.fillRect(0,0,w,9)
    ctx.fillStyle='#f3dfe1';ctx.fillRect(0,h-15,w,5)
    ctx.setLineDash([7,7]);ctx.lineWidth=2
    ctx.strokeStyle='#ddbdc1';ctx.strokeRect(21,17,w-42,h-39)
    ctx.setLineDash([])
    for(const side of [-1,1]){
      ctx.save();ctx.translate(side<0?0:w,0);ctx.scale(-side,1)
      paint('M42 104 Q69 197 42 277',null,'#f8e8e8',8)
      paint('M62 127 Q85 184 65 235',null,'#ebd8df',3)
      ctx.restore()
    }
    ctx.save();ctx.translate(379,215)
    const coat=ctx.createLinearGradient(0,-84,0,76)
    coat.addColorStop(0,'#6094ce');coat.addColorStop(.5,'#416fac');coat.addColorStop(1,'#2c5287')
    paint('M76 6 C112 6 118 -24 116 -40 Q83 -47 92 -89 Q121 -94 136 -63 Q149 -92 185 -89 Q178 -48 141 -41 Q142 25 77 49 Z',coat,'#314d82',5)
    paint('M-126 35 C-152 -43 -94 -86 -38 -83 C27 -82 54 -28 97 -16 Q109 -13 123 -21 C111 68 32 92 -43 84 Q-111 78 -126 35 Z',coat,'#2b4c85',5)
    paint('M-122 35 Q-98 11 -48 22 C12 38 49 75 105 19 Q68 83 -27 80 Q-90 80 -122 35 Z','#d0e4f9')
    paint('M-101 49 Q-79 61 -58 61 M-87 34 Q-60 47 -33 49 M-58 30 Q-19 44 -4 67',null,'#95b4d6',3.1)
    paint('M-1 -10 Q37 1 54 29 Q15 30 -1 -10 Z','#6c9ed1','#3c6096',3)
    paint('M-103 -33 Q-73 -69 -30 -68 M-18 -66 l9 4',null,'#afd7f1',6.5)
    for(const [x,y,r,c] of [[-88,-1,11,'#22395a'],[-91,-5,4,'#f5faff'],[-66,12,7,'#efb0b0']]){
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
    }
    for(const [x,y,t,s] of [[-33,-113,0,1],[-65,-109,-.7,.71],[-3,-103,.67,.69]]){
      ctx.save();ctx.translate(x,y);ctx.rotate(t);ctx.scale(s,s)
      paint('M0 8 C-4 1 -15 -9 -14 -23 C-10 -45 13 -40 14 -23 Q13 -8 0 8','#689ed3')
      ctx.restore()
    }
    ctx.restore()
    ctx.fillStyle='#7f608609'
    for(let i=0;i<h;i+=3)ctx.fillRect(0,i,w,1)
  })
}
function apron(skirt) {
  function surface(u,t){
    const a=(u-.5)*2
    const x=a*(.293-.072*t+.046*Math.sin(t*Math.PI))
    const y=-.124+.272*t+(.089*a*a+.043*a**6)*(1-t)**1.25
    const k=clamp((y+.215)/.355),r=bell(k)
    const angle=Math.asin(clamp(x/((1.207-.19*k)*r),-.98,.98))
    const z=.897*(r+.025*pleat(angle,k))*Math.cos(angle)+.023+.011*Math.cos(a*10)*(1-.56*t)
    return [x,y,z]
  }
  const geo=grid(78,26,surface,{wrap:false})
  painted(geo,(x,y,z,u,t)=>shade(0xcbadbc,0xfffcf8,.975-.247*Math.abs(u-.5)+.053*Math.cos(u*21)-.125*t**4))
  mesh(skirt,geo,mat(0xffffff,{map:embroidery(),vertexColors:true,side:T.DoubleSide}))
  function border(points,repeats) {
    const edge=(u,t)=>{
      const [x,y,z]=points(u)
      const w=u*TAU*repeats,k=.049*t*(1-.114*Math.cos(w))
      const side=clamp(x/.292,-1,1)
      return [x+side*k*.86,y+.004-(1-.34*side*side)*k,z+.004+.47*k+.01*Math.sin(t*1.91)*Math.sin(w)]
    }
    const frill=grid(10*repeats,6,edge,{wrap:false,flip:true})
    painted(frill,(_x,_y,_z,u,t)=>shade(0xb38599,0xfffffa,.725+.263*Math.sin(repeats*TAU*u)+.045*t))
    mesh(skirt,frill,dyed)
    for(const [t,c,w] of [[.082,0xf4d6d2,.005],[.915,0xceacb4,.0035]]){
      tube(skirt,c,Array.from({length:repeats*8+1},(_,i)=>edge(i/(8*repeats),t)),w,8*repeats,5)
    }
  }
  border(u=>surface(u,0),18)
  for(const s of [0,1])border(t=>surface(s,t),7)
}
function makeSkirt(pelvis) {
  const g=joint(pelvis,'裙摆',0,.022,0)
  ball(g,indigo,0,-.087,0,.43,.202,.394,24)
  skirtLayers(g)
  apron(g)
  batch(g)
  for(const o of g.children){
    if(!o.isMesh)continue
    const pos=o.geometry.attributes.position
    const target=pos.clone()
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const front=smooth((z+.035)/.325)
      const k=clamp((.141-y)/.452)
      const backY=Math.max(-.113,y*.67+.012)
      const degree=Math.max(0,z-.245)
      const seatY=.15-.324*k**1.49+.163*(z-.229-.28*k)
      const seatZ=.223+.165*Math.sin(k*1.9)+.72*(z-.229-.28*k)
      const y2=backY+(seatY-backY)*front
      target.setXYZ(i,x*(1+.034*(1-front)),y2,z+front*(seatZ-z)+degree*.03)
    }
    target.name='Sit'
    o.geometry.morphAttributes.position=[target]
    o.updateMorphTargets()
  }
  return g
}
function makeTail(pelvis) {
  const t=joint(pelvis,'鲸尾',0,.038,-.205)
  const geo=grid(26,23,(u,t)=>{
    const a=u*TAU,k=.136+.043*Math.cos(t*TAU)-.068*t
    return [Math.sin(a)*k+.50*t*t,.025-.267*Math.sin(t*2.48)+Math.cos(a)*k*.83,-.85*t]
  })
  painted(geo,(x,y,z,u,t)=>shade(Math.cos(TAU*u)<-.53?0xcadff4:0x20315d,0x3a6ba3,t*.65))
  mesh(t,geo,dyed)
  const end=joint(t,'尾鳍',.5,-.144,-.843)
  end.scale.set(1.05,1.062,1.024)
  for(const s of [-1,1]){
    sweep(end,0x28578e,[[0,0,0,.034,.03],[s*.10,.051,-.044,.079,.04],[s*.222,.104,-.11,.084,.043],[s*.315,.182,-.148,.048,.023],[s*.342,.245,-.171,.003]], [0,.66,1],15,9)
    tube(end,0x509aca,[[0,.009,.02],[s*.09,.091,-.016],[s*.21,.163,-.09],[s*.312,.194,-.126]],.009,10,5)
  }
  batch(end);batch(t)
  return {t,end}
}
function makeBodice(g){
  spin(g,indigo,0,0,0,[[0,-.019],[.26,0],[.23,.12],[.219,.25],[.248,.348],[.255,.406],[.22,.462],[.115,.526],[.085,.567],[0,.57]],32)
  cyl(g,skin,0,.553,0,.107,.225,.105)
  ball(g,blue,0,.333,.016,.26,.205,.233,20)
  // 胸前的压线沿着上衣弧度排布。金扣、绒带和肩带随上身一起抬起。
  const cut=(x,y,depth=.006)=>Math.max(.013,
    Math.sqrt(Math.max(0,(.25-.043*Math.sin(y*7))**2-x*x)),
    .016+.233*Math.sqrt(Math.max(0,1-(x/.26)**2-((y-.333)/.205)**2)),
    .029+.195*Math.sqrt(Math.max(0,1-(x/.272)**2)))+depth
  for(const s of [-1,1]){
    for(const x of [.014,.101]){
      const points=Array.from({length:19},(_,i)=>{
        const y=.091+.335*i/18
        return [s*x,y,cut(x,y,.012)]
      })
      tube(g,x>.05?0x3f436a:0x201e42,points,.005,18,5)
    }
    for(let i=0;i<3;i++){
      const x=s*.068,y=.157+i*.077,z=cut(x,y,.013)
      ball(g,seam,x,y,z,.02,.021,.009,9)
      ball(g,i===2?gold:0xfada9b,x,y,z+.007,.014,.015,.01,9)
      ball(g,0xfff1cc,x-.004,y+.004,z+.015,.005,.006,.004,7)
    }
    const apronStrap=(u,t)=>{
      const x=.124+.058*t+.025*Math.sin(t*Math.PI)+.051*(u-.5)
      const y=.102+.351*t
      return [s*x,y,cut(x,y,.038-.026*smooth((t-.785)/.215))]
    }
    const strap=grid(6,24,apronStrap,{wrap:false,flip:s<0})
    painted(strap,(_x,_y,_z,u,t)=>shade(0xcca9b1,0xfff9f4,.792+.142*Math.sin(u*Math.PI)-.1*t*t))
    mesh(g,strap,dyed)
    const fan=(u,t)=>{
      const [x,y,z]=apronStrap(1,t)
      const a=t*TAU*7
      const r=u*(.046+.014*Math.sin(a))
      return [x+s*r,y+.006*Math.cos(a)*u,z+.013*Math.cos(a)*u+.009*u]
    }
    const ruffle=grid(5,70,fan,{wrap:false,flip:s<0})
    painted(ruffle,(_x,_y,_z,u,t)=>shade(0xbe99a7,0xfffbf6,.692+.28*Math.cos(7*TAU*t+.7)+.04*u))
    mesh(g,ruffle,dyed)
    tube(g,0xd3aeb7,Array.from({length:71},(_,i)=>fan(1,i/70)),.003,72,5)
    tube(g,milk,Array.from({length:25},(_,i)=>apronStrap(.96,i/24)),.008,24,7)
    tube(g,milk,[apronStrap(.49,1),[s*.197,.493,.078],[s*.194,.491,-.037],[s*.174,.427,-.138],[s*.137,.112,-.188]],.033,23,8)
    ball(g,milk,s*.089,.45,.165,.107,.066,.081,16).rotation.z=s*.44
  }
  cyl(g,rose,0,.068,0,.253,.106,.279,36)
  cyl(g,milk,0,.073,0,.259,.082,.277,36)
  for(let i=-4;i<=4;i++){
    const a=i*.153
    const seam=[0,.039,.077].map(h=>[Math.sin(a)*(.282-.22*h),.033+h,Math.cos(a)*(.282-.22*h)])
    tube(g,0xe5c5cb,seam,.0035,4,5)
  }
  ribbon(g,0,.418,.252,1.073,0x182245,0xffda9b)
  ball(g,0x2c67ab,0,.422,.32,.017,.021,.009,10)
  ball(g,0xaadcf6,-.006,.43,.33,.006,.007,.003,7)
  const back=ribbon(g,0,.029,-.391,1.64,0xffeadf,0xe7b89e,Math.PI)
  back.children.filter(a=>a.material?.color.getHex()===0x21497e).forEach(m=>{m.material=mat(0xdab3ac)})
  back.rotation.z=.07
  batch(g)
}
function makeArm(chest,s) {
  const side=s===1?'左':'右'
  const arm=joint(chest,side+'肩',s*.25,.409,0)
  const fore=joint(arm,side+'肘',0,-.238,0)
  const hand=joint(fore,side+'腕',0,-.211,0)
  ball(arm,blue,0,-.07,0,.116,.165,.127,16)
  cyl(arm,indigo,0,-.177,0,.109,.13,.087)
  oval(arm,0x8d7785,0,-.21,0,.09,.009).rotation.x=Math.PI/2
  ball(fore,indigo,0,-.077,.004,.097,.166,.094,16)
  cyl(fore,blue,0,-.108,0,.093,.137,.11)
  oval(fore,gold,0,-.167,0,.104,.007).rotation.x=Math.PI/2
  frill(fore,[0,-.198,0],.081,.069)
  ball(hand,skin,0,-.044,.019,.078,.092,.076,16)
  ball(hand,skin,-s*.057,-.039,.062,.037,.057,.042,11).rotation.z=s*.38
  for(let i=-1;i<=1;i++)ball(hand,skin,i*.036,-.098,.038,.025,.042,.043,10)
  for(const b of [arm,fore,hand])batch(b)
  // 伸掌时转动手腕和拇指，四根手指保持圆润的指尖，收回时恢复抓握。
  const hold=hand.children.slice()
  const palm=joint(hand,side+'掌',0,0,0)
  ball(palm,skin,0,.061,.004,.084,.094,.052,19)
  ball(palm,skin,0,.004,0,.053,.064,.046,15)
  ball(palm,skin,-s*.074,.067,.011,.033,.068,.035,13).rotation.z=s*.773
  for(let i=0;i<4;i++){
    const x=(i-1.5)*s
    ball(palm,skin,x*.042,[.133,.143,.136,.117][i],.005,.024,.056,.026,14).rotation.z=-x*.172
  }
  batch(palm)
  return {arm,fore,hand,palm,hold,s}
}
function makeLeg(pelvis,s) {
  const side=s===1?'左':'右'
  const thigh=joint(pelvis,side+'髋',s*.124,.004,0)
  const shin=joint(thigh,side+'膝',0,-.257,0)
  const shoe=joint(shin,side+'踝',0,-.22,0)
  ball(thigh,skin,0,-.128,0,.114,.196,.104,14)
  ball(shin,skin,0,-.079,0,.102,.16,.098,15)
  cyl(shin,milk,0,-.16,0,.105,.163,.085)
  frill(shin,[0,-.087,0],.089,.043)
  oval(shin,0xe1bdba,0,-.118,0,.102,.004).rotation.x=Math.PI/2
  ball(shoe,seam,0,-.047,.061,.116,.059,.176,20)
  ball(shoe,0x252644,0,-.004,.066,.113,.074,.178,20)
  ball(shoe,0x242343,0,-.012,-.012,.111,.054,.107,20)
  oval(shoe,0x464164,0,.023,-.01,.087,.009,1.056,24).rotation.x=Math.PI/2
  ball(shoe,milk,0,.026,.048,.09,.077,.108)
  ball(shoe,0x20213f,0,-.005,.158,.112,.06,.091,18)
  tube(shoe,indigo,[[-.096,0,.067],[-.079,.065,.082],[0,.089,.09],[.079,.065,.082],[.096,0,.067]],.016,12,6)
  ball(shoe,gold,s*.094,.041,.08,.023,.023,.025,9)
  ball(shoe,0x77748d,-.035,.039,.203,.028,.007,.013,8)
  for(const b of [thigh,shin,shoe])batch(b)
  return {thigh,shin,shoe,s}
}
export function outfit(root) {
  const pelvis=joint(root,'腰',0,.578,0)
  const chest=joint(pelvis,'上身',0,.104,0)
  makeBodice(chest)
  const skirt=makeSkirt(pelvis)
  const tail=makeTail(pelvis)
  const arms=[-1,1].map(s=>makeArm(chest,s))
  const legs=[-1,1].map(s=>makeLeg(pelvis,s))
  return {pelvis,chest,skirt,tail,arms,legs}
}
