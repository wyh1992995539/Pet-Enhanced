// 起居室的布艺。织纹是本地生成的材质，压痕和滚边沿实物建模。
import { T,TAU,clamp,smooth,rng,group,mesh,mat,grid,painted,canvasTexture,tube,ball } from './loft-forms.mjs'
import { sofa } from './loft-layout.mjs'
const {cos,sin,pow,exp,sqrt,abs,max,PI}=Math
const deep='#32577b',warm='#fcdf9d',ivory='#ffefd3'
function embroidery(ctx,w,h){
  const r=rng(912),step=4
  for(let j=0;j<h;j+=step){
    ctx.fillStyle='#fff7df30'
    ctx.fillRect(0,j,w,.881)
    ctx.fillStyle='#34274719'
    ctx.fillRect(0,j+2.61,w,1.016)
  }
  for(let i=0;i<w;i+=step){
    ctx.fillStyle='#fff7ed22'
    ctx.fillRect(i,0,1.15,h)
  }
  for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step){
    ctx.fillStyle=r()>.5?'#40291a11':'#ffeacf22'
    ctx.fillRect(i+(j/step%2)*2,j,1.847,2.895)
  }
}
// 同一套小鲸鱼绣花和灯塔图案也用在茶几上的海湾旅行册。
export function whaleMark(ctx,x,y,size,back=ivory,tummy='#c2dce4',eye=deep){
  ctx.save()
  ctx.translate(x,y);ctx.scale(size/240,size/240)
  const trace=(d,col)=>{ctx.fillStyle=col;ctx.fill(new Path2D(d))}
  trace('M-117 1 C-112 -69 -21 -80 24 -44 Q43 -22 40 10 Q60 11 75 -7 Q71 -28 61 -39 Q97 -44 98 -14 Q119 -39 138 -22 Q127 1 98 3 C98 35 64 60 -3 64 C-61 70 -121 49 -117 1Z',back)
  trace('M-116 11 C-87 37 -52 21 -12 28 C23 35 50 36 73 30 C32 76 -100 81 -116 11Z',tummy)
  trace('M-1 8 Q19 13 33 36 Q14 46 -7 30Z',back)
  ctx.strokeStyle=eye;ctx.lineCap='round';ctx.lineWidth=4
  ctx.beginPath();ctx.arc(-66,-4,9.6,3.53,5.8);ctx.stroke()
  ctx.beginPath();ctx.arc(-96,2,13,1.19,2.69);ctx.stroke()
  ctx.fillStyle='#e49b84';ctx.beginPath();ctx.ellipse(-64,13,10.7,5.42,0,0,TAU);ctx.fill()
  for(const c of [-1,1]){
    ctx.strokeStyle=tummy;ctx.lineWidth=5.6
    ctx.beginPath();ctx.moveTo(-34,-74);ctx.quadraticCurveTo(-35+c*7,-111,-37+c*34,-93);ctx.stroke()
    ctx.fillStyle=back;ctx.beginPath();ctx.ellipse(-37+c*36,-91,7.8,5.6,.59*c,0,TAU);ctx.fill()
  }
  ctx.restore()
}

function compass(ctx,x,y,r,col,spin=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(spin);ctx.beginPath()
  for(let i=0;i<=8;i++){
    const a=i*TAU/8,t=i%2?.335:1
    ctx.lineTo(cos(a)*r*t,sin(a)*r*t*1.172)
  }
  ctx.closePath();ctx.fillStyle=col;ctx.fill();ctx.restore()
}
export function seasidePillow(){
  const map=canvasTexture(512,512,(ctx,w,h)=>{
    const r=rng(874)
    const b=ctx.createLinearGradient(0,0,55,h)
    b.addColorStop(0,'#587ca3');b.addColorStop(.59,'#486d96');b.addColorStop(1,'#335980')
    ctx.fillStyle=b;ctx.fillRect(0,0,w,h)
    ctx.lineJoin='round'
    for(let j=0;j<4;j++){
      ctx.beginPath()
      for(let i=0;i<=w;i+=4){
        const y=364+j*39+13.16*sin(i*.048+j)+3.41*cos(i*.113+1.71*j)
        ctx.lineTo(i,y)
      }
      ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.lineWidth=5;ctx.strokeStyle='#9fb9d3';ctx.stroke()
      ctx.fillStyle=['#6f96ae','#476f8e','#81adbe','#345779'][j];ctx.fill()
    }
    for(let j=0;j<27;j++){
      const x=42+r()*417,y=45+r()*282
      if(y>121&&abs(246-x)<141)continue
      compass(ctx,x,y,3.16+r()*8.345,j%3?ivory:warm,r()*.363)
    }
    ctx.strokeStyle='#ebd193';ctx.lineWidth=3.4
    ctx.setLineDash([9,6])
    ctx.strokeRect(19,19,474,474)
    ctx.setLineDash([])
    whaleMark(ctx,249,265,285,ivory,'#c7deef')
    embroidery(ctx,w,h)
  })
  return mat(0xffffff,{map})
}

export function dandelion(){
  return mat(0xffffff,{map:canvasTexture(448,448,(ctx,w,h)=>{
    ctx.fillStyle='#f6e2bf';ctx.fillRect(0,0,w,h)
    const r=rng(624)
    for(let j=0;j<7;j++)for(let i=0;i<6;i++){
      ctx.save();ctx.translate(i*96+48*(j%2),j*78)
      ctx.rotate(r()*TAU)
      for(let k=0;k<7;k++){
        ctx.rotate(TAU/7)
        ctx.fillStyle=k%2?'#fff8e8':'#fdf4e7'
        ctx.beginPath();ctx.ellipse(18,0,12.36,6.4,.195,0,TAU);ctx.fill()
      }
      ctx.fillStyle=r()>.36?'#cf804a':'#7393ae'
      ctx.beginPath();ctx.arc(0,0,9,0,TAU);ctx.fill()
      ctx.restore()
    }
    embroidery(ctx,w,h)
  })})
}

export function jacquard(){
  return mat(0xffffff,{side:T.DoubleSide,map:canvasTexture(512,1024,(ctx,w,h)=>{
    const r=rng(45)
    ctx.fillStyle='#47688e';ctx.fillRect(0,0,w,h)
    for(const base of [11,42,93,152,191,246,831,893,940,983]){
      ctx.fillStyle=(base%2?'#bacee0':'#7799b9')
      ctx.fillRect(0,base,w,4.55)
      ctx.fillStyle='#31597b'
      ctx.fillRect(0,base+6.7,w,3.1)
    }
    for(let j=0;j<9;j++){
      const delta=j*61
      ctx.save();ctx.translate(delta,0)
      ctx.fillStyle='#bad3ed8f'
      ctx.fillRect(0,0,3.3,h)
      for(let y=0;y<h;y+=11.3){
        ctx.strokeStyle=r()>.45?'#a3c5d953':'#dbe3eb59';ctx.lineWidth=2.86
        ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(28.5,y+9.13);ctx.lineTo(49,y);ctx.stroke()
      }
      ctx.restore()
    }
    for(let j=0;j<8;j++){
      const dx=34+j*63
      compass(ctx,dx,71,14.5,ivory)
      compass(ctx,dx,220,9.4,warm)
    }
    embroidery(ctx,w,h)
  }),vertexColors:true})
}

// 棉麻垫具备六面连续的圆角和实际厚度。圆角外沿多布点，布面可单独向内凹陷。
function sofaPad(p,material,x,y,z,w,h,d,r,isBack,index){
  const side=[w/2,h/2,d/2],inner=side.map(n=>n-r)
  const impact=[],buffers=[]
  function point(coords){
    const local=coords.map((v,k)=>v*side[k])
    const b=local.map((v,k)=>clamp(v,-inner[k],inner[k]))
    const d=local.map((v,k)=>v-b[k])
    const norm=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])||.001
    const q=b.map((v,k)=>v+r*d[k]/norm)
    const X=coords[0],Y=isBack?coords[1]:coords[2],T=isBack?coords[2]:coords[1]
    const rim=max(0,1-X*X),vertical=max(0,1-Y*Y),full=pow(rim*vertical,.794)
    const a=13*X+Y*6+index*2.93
    const gather=.0039*(sin(a*1.37+.65*cos(Y*15))+cos(Y*22.14-X*2.149))*(1-full)*smooth(T)
    // 两道接缝处略有起伏，不沿矩形六面重复放大整张经纬纹。
    q[isBack?2:1]+=full*(T>0 ? (isBack ? .051 : .032) : .009)*T+gather
    q[0]+=.0048*X*(1-T*T)*sin(Y*10+index)
    return q
  }
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const u=(axis+1)%3,v=(axis+2)%3
    const samples=i=>(isBack?i===2:i===1)?12:26
    const geo=grid(samples(u),samples(v),(a,b)=>{
      const c=[0,0,0]
      c[axis]=sign
      c[u]=sin((a-.5)*PI)
      c[v]=sin((b-.5)*PI)
      return point(c)
    },{wrap:false,flip:sign<0})
    const uv=geo.attributes.uv
    painted(geo,(xx,yy,zz,u0,v0,i)=>{
      const xyz=[xx,yy,zz]
      uv.setXY(i,xyz[u]*2.143,xyz[v]*2.143)
      const R=xyz[isBack?2:1]/side[isBack?2:1],V=isBack?yy/h:zz/d
      const dim=smooth((R+.7)*.693)
      const edge=.12*smooth((abs(xx)/w-.291)*5.21)
      const value=.794+.236*dim-edge-.137*smooth((-V-.231)*4.21)+.018*sin(24.21*V-xx*8.48)
      return new T.Color(0xfff1e1).multiplyScalar(value)
    })
    buffers.push(geo)
  }
  const panel=T.mergeGeometries(buffers)
  for(const part of buffers)part.dispose()
  const move=!isBack&&index===0
  if(move){
    const a=panel.attributes.position
    for(let i=0;i<a.count;i++){
      const dx=a.getX(i),dy=a.getY(i),dz=a.getZ(i)
      const contact=exp(-((dx+.089)**2/.061+(dz-.229)**2/.048))
      const amount=contact*smooth((dy+.067)/.121)
      impact.push(dx,dy-.0153*amount,dz+.002*amount)
    }
    panel.morphAttributes.position=[new T.Float32BufferAttribute(impact,3)]
  }
  const fabric=material.clone()
  fabric.vertexColors=true
  const pad=mesh(p,panel,fabric,x,y,z)
  pad.userData.separate=move
  if(isBack)pad.rotation.x=-.192
  const rail=group(p,'嵌绳',x,y,z)
  rail.rotation.x=pad.rotation.x
  const section=(a,b,c)=>point(isBack?[a,b,c]:[a,c,b])
  const seam=t=>{
    const route=[]
    for(let j=0;j<4;j++)for(let k=0;k<18;k++){
      const u=sin((k/18-.5)*PI)
      const x=j===0?u:j===1?1:j===2?-u:-1
      const h=j===0?-1:j===1?u:j===2?1:-u
      route.push(section(x,h,t))
    }
    return route
  }
  for(const n of isBack?[.717]:[-.457,.479]){
    tube(rail,0xf7dac0,seam(n),.0057,106,6,true)
    tube(rail,0xd7b59f,seam(n-.067),.00285,106,5,true)
  }
  return pad
}

export function seatPressure(x,supportHeight,z,weight){
  const dx=x-sofa.x,dz=z-sofa.z,c=cos(sofa.angle),s=sin(sofa.angle)
  const across=dx*c-dz*s+.11,front=dx*s+dz*c-.472
  return smooth((.319-Math.hypot(across,front))/.246)*smooth((.812-supportHeight)/.214)*clamp(weight)
}
export function cushions(p,f){
  const linen=f.fabric(0xfffbef)
  let center
  for(const index of [-1,0,1]){
    const x=index*.752
    const pad=sofaPad(p,linen,x,.428,.119,.747,.195,.836,.065,false,index)
    if(!index)center=pad
    sofaPad(p,linen,x,.811,-.228,.765,.714,.243,.084,true,index)
    f.shadow(p,x,.552,-.103,.952,.442,.246)
  }
  return (x,y,z,w)=>{
    center.morphTargetInfluences[0]=seatPressure(x,y,z,w)
  }
}

// 编绳图案按等弧长排布。两股棉线交错压在彼此上方，浅蓝与杏色仅作滚边。
export function braidTexture(ctx,w,h){
  const r=rng(41868),half=w*.5
  ctx.fillStyle='#e1c8a7';ctx.fillRect(0,0,w,h)
  ctx.translate(half,half)
  const colors=[
    ['#bfa489','#eddbc7','#fff5de'],
    ['#829cae','#adc5ce','#e5f1ea'],
    ['#7b838e','#90a1b3','#d0e2ed'],
    ['#c6926b','#f0c89b','#fff4cd']
  ]
  const yarn=(d,base,stitch,highlight,twist,span)=>{
    const n=Math.ceil(TAU*d/(span*.706))
    ctx.lineWidth=span*1.105
    ctx.beginPath();ctx.arc(0,0,d,0,TAU);ctx.strokeStyle=base;ctx.stroke()
    for(let j=0;j<n;j++){
      const a=j*TAU/n,x=(r()-.5)*.916
      ctx.save();ctx.rotate(a);ctx.translate(d+x,0)
      ctx.rotate(twist+.084*(r()-.5))
      ctx.beginPath();ctx.ellipse(0,0,.574*span,.289*span,.04,0,TAU)
      ctx.fillStyle=stitch;ctx.fill()
      ctx.lineWidth=1.162
      ctx.strokeStyle=highlight
      ctx.beginPath();ctx.ellipse(-.751,-.646,.511*span,.197*span,.086,3.257,6.201);ctx.stroke()
      ctx.beginPath();ctx.ellipse(-.117,.969,.458*span,.138*span,.051,3.181,6.027);ctx.stroke()
      if(j%7===3){
        ctx.lineWidth=.583
        ctx.strokeStyle='#b08f754f'
        ctx.beginPath();ctx.ellipse(.631,.18,.317*span,.156*span,.064,3.719,6.031);ctx.stroke()
      }
      ctx.restore()
    }
  }
  const count=52,span=half/(count-.26)
  for(let n=0;n<count;n++){
    const d=span*(n+.384)
    let col=0
    if(n===31||n===46)col=3
    if([33,35,44,47].includes(n))col=1
    if(n===34||n===45)col=2
    yarn(d,...colors[col],n%2?.834:-.831,span)
  }
  ctx.lineCap='round'
  for(let j=0;j<46;j++){
    const angle=j*TAU/46
    ctx.save();ctx.rotate(angle);ctx.translate(span*39.727,0)
    for(let k=0;k<8;k++){
      ctx.rotate(TAU/8)
      ctx.beginPath();ctx.ellipse(span*1.781,0,span*1.55,span*.556,.07,0,TAU)
      ctx.lineWidth=5.586;ctx.strokeStyle='#b6936e98';ctx.stroke()
      ctx.lineWidth=4.635;ctx.strokeStyle='#fff2d9';ctx.stroke()
      ctx.lineWidth=1.251;ctx.strokeStyle='#fffbed';ctx.stroke()
    }
    ctx.beginPath();ctx.arc(0,0,span*.462,0,TAU);ctx.fillStyle=j%2?'#698ba0':'#c18957';ctx.fill()
    ctx.strokeStyle='#ffeed1';ctx.lineWidth=3.926;ctx.stroke();ctx.restore()
  }
}

export function cottonFringe(g,f,x,z,w,d){
  const loop=group(g,'环编与钩花',x,.018,z)
  const total=132,steps=total*7
  const sample=(j,mode)=>{
    const u=j/steps,a=u*TAU
    const pitch=TAU*total*u
    const scallop=mode===0?.021*(.5+.5*cos(pitch)):.0037*mode*cos(pitch)
    const t=mode===0?.489:.472
    const bias=mode===0?.013:.012+.0047*mode*sin(pitch)
    return [(w*t+scallop)*cos(a),bias,(d*t+scallop)*sin(a)]
  }
  for(const s of [-1,0,1]){
    const pts=Array.from({length:steps},(_,i)=>sample(i,s))
    tube(loop,s<0?0xd6baa0:s?0xffeed5:0xffe2bc,pts,s ? .008 : .012,steps,5,true)
  }
  for(let j=0;j<total;j++){
    const a=j*TAU/total
    ball(loop,j%2?0xf3dabc:0xffedd4,w*.503*cos(a),.0032,d*.503*sin(a),.037,.013,.019,8).rotation.y=-a
  }
  f.shadow(g,x,.003,z,w*1.181,d*1.199,.371)
}
