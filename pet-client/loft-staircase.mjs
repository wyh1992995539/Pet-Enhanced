import { T, TAU, v, rng, mesh, mat, group, block, ball, cyl, bar, spin, grid, shade, painted, canvasTexture, batch, clamp, smooth } from './loft-forms.mjs'
import { H, stairs as S } from './loft-layout.mjs'
import { treadAt, run as d, rise as h } from './loft-stride.mjs'
import { oak, honey, lightOak, darkWood, edge, brass, cream, mist, books, pot } from './loft-finish.mjs'

// 横向窄织带和海浪纹在踏面、圆角和踢面上连续，图案以每一级楼梯为单位循环。
function pattern(ctx,w,height){
  const seed=rng(65013)
  ctx.fillStyle='#758db2';ctx.fillRect(0,0,w,height)
  for(let i=0;i<8;i++){
    for(let j=-1;j<11;j++){
      const x=(j+(i%2)*.5)*108+26,y=i*52-29
      ctx.fillStyle=i%2?'#738cb1':'#758db2'
      ctx.beginPath();ctx.arc(x,y,54,Math.PI,TAU);ctx.fill()
      for(const r of [51,43,35,27,19]){
        ctx.beginPath();ctx.arc(x,y,r,Math.PI,TAU)
        ctx.lineWidth=3.5;ctx.strokeStyle='rgba(218,238,247,0.183)';ctx.stroke()
      }
    }
  }
  for(const s of [1,-1]){
    ctx.save();if(s<0){ctx.translate(w,0);ctx.scale(-1,1)}
    for(const [a,b,c] of [[0,73,'#405e81'],[3,5,'#d6d2b0'],[12,4,'#88acc5'],[62,6,'#f0d3a0'],[73,6,'#bdcfdd'],[84,2,'#dde8f1']]){
      ctx.fillStyle=c;ctx.fillRect(a,0,b,height)
    }
    for(let j=0;j<6;j++){
      const y=height/6*j+height/12
      ctx.fillStyle='#d4e1ec'
      ctx.beginPath()
      for(let k=0;k<8;k++){
        const angle=k*TAU/8,r=k%2?5:15
        ctx.lineTo(38+r*Math.cos(angle),y+r*1.31*Math.sin(angle))
      }
      ctx.closePath();ctx.fill()
      ctx.fillStyle='#eac188';ctx.beginPath();ctx.arc(38,y,4,0,TAU);ctx.fill()
    }
    ctx.restore()
  }
  // 随机纱线仅在构建材质时生成一次，运动时由贴图 mip 层抑制闪烁。
  const frame=ctx.getImageData(0,0,w,height)
  for(let i=0;i<height;i++)for(let j=0;j<w;j++){
    const off=(j+i*w)*4
    const fiber=seed()*21-10+(i%3?2:-5)+(j%2&&i%2?4:-4)
    for(let k=0;k<3;k++)frame.data[off+k]+=fiber
  }
  ctx.putImageData(frame,0,0)
}
function runner(g,m,i,z,y){
  const radius=.0165,front=z+d/2+.0305
  const cross=[[y-h+(i?.0115:.002),front],[y+.0115-radius,front]]
  for(let k=1;k<=5;k++){
    const t=k*Math.PI/10
    cross.push([y+.0115-radius+radius*Math.sin(t),front-radius*(1-Math.cos(t))])
  }
  const end=i===S.count-1?S.end-.005:front-d
  cross.push([y+.0115,end])
  const length=[0]
  for(let j=1;j<cross.length;j++){
    const [dy,dz]=cross[j-1]
    length.push(length.at(-1)+Math.hypot(cross[j][0]-dy,cross[j][1]-dz))
  }
  const surface=grid(4,cross.length-1,(u,t,k,j)=>[(u-.5)*1.057,cross[j][0],cross[j][1]],{wrap:false})
  const uv=surface.attributes.uv
  painted(surface,(x,y,z,u,t,n)=>{
    const j=Math.floor(n/5)
    uv.setY(n,length[j]/length.at(-1))
    return shade(0xc5cbd6,0xffffff,j===0?0:j<2?.481:Math.min(1,.55+j*.083))
  })
  mesh(g,surface,m,S.x,0,0)
  for(const s of [-1,1]){
    // 地毯两侧缝边，侧视不会看穿折弯。
    const hem=grid(1,cross.length-1,(u,t,k,j)=>[s*.5285,cross[j][0]-u*.012,cross[j][1]-u*.012],{wrap:false})
    mesh(g,hem,mat(0x3e5d7b,{side:T.DoubleSide}),S.x,0,0)
  }
  if(i){
    const level=y-h+.022
    bar(g,brass,[S.x-.546,level,front+.012],[S.x+.546,level,front+.012],.006,.006,8)
    for(const s of [-1,1])ball(g,brass,S.x+.546*s,level,front+.012,.013,.013,.013,8)
  }
}

function spindle(g,f,x,y,z,large=false,top=.916) {
  if(large){
    f.board(g,honey,x,y+top/2,z,.102,top,.102,.011)
    for(const a of [.112,top-.139,top+.007]){
      f.board(g,oak,x,y+a,z,.134,.054,.134,.012)
      block(g,brass,x,y+a+.033,z,.133,.011,.133,.004)
    }
    spin(g,honey,x,y+top+.036,z,[[.048,0],[.033,.031],[.049,.052],[.033,.069]],12)
    ball(g,lightOak,x,y+top+.118,z,.074)
  }else{
    for(const a of [.081,top-.081])f.board(g,honey,x,y+a,z,.055,.162,.055,.005)
    spin(g,honey,x,y,z,[[.036,.147],[.042,.177],[.033,.196],[.019,.23],[.035,top*.43],[.035,top*.47],
      [.019,top-.257],[.03,top-.22],[.043,top-.194],[.037,top-.158],[.03,top-.142]],10)
    cyl(g,brass,x,y+.16,z,.038,.016,.038,10)
  }
}
function millwork(g,f){
  // 楼梯内侧收纳在已有梯身碰撞区边缘。正面朝向客厅。
  const front=group(g,'梯下书格',S.x+S.width*.5+.007,0,.735)
  front.rotation.y=Math.PI/2
  f.board(front,oak,0,.067,0,3.478,.12,.062)
  for(const [i,x,rows] of [[0,-1.244,0],[1,-.396,1],[2,.452,2],[3,1.3,3]]){
    const y=.562+rows*.422
    f.board(front,honey,x,y/2+.055,0,.834,y-.09,.067,.011)
    f.board(front,oak,x,y,.044,.864,.049,.181,.012)
    f.board(front,0x8d5a40,x,.31,.037,.762,.388,.01,.003)
    f.board(front,0xd59a68,x,.31,.053,.746,.367,.048,.009)
    f.board(front,lightOak,x,.31,.082,.682,.301,.017,.01)
    f.board(front,0xd89b68,x,.31,.097,.635,.249,.018,.008)
    ball(front,brass,x,.321,.139,.031)
    if(!rows)continue
    f.board(front,0x865038,x,.543+rows*.211,.041,.774,.422*rows,.018)
    for(const s of [-1,1])f.board(front,honey,x+s*.403,.543+rows*.211,.079,.048,.422*rows,.145)
    for(let k=0;k<rows;k++){
      const level=.538+k*.422
      f.board(front,lightOak,x,level,.081,.813,.051,.167,.011)
      if(i===3&&k===2){
        pot(front,f,x-.114,level+.026,.126,.486,316,true)
        books(front,x+.064,level+.026,.083,3,129)
      }else if(i===2&&k===0){
        for(const s of [-1,1]){
          block(front,f.fabric(0xd2b995),x+s*.182,level+.164,.088,.337,.267,.164,.017)
          block(front,0xb18f69,x+s*.182,level+.245,.173,.137,.061,.011,.005)
          block(front,cream,x+s*.182,level+.245,.181,.103,.026,.004)
        }
      }else{
        books(front,x-.343,level+.026,.075,5+(k+i)%3,17*i+7*k)
        if(i===1&&k===0)pot(front,f,x+.227,level+.026,.107,.46,201,false,mist)
      }
    }
  }
}
export function stairFlight(scene,f){
  const g=group(scene,'木楼梯')
  const runnerMat=mat(0xffffff,{map:canvasTexture(1024,320,pattern),vertexColors:true})
  const lamps=group(g,'引路灯')
  lamps.userData.moving=true
  const glass=mat(0xffe0a1,{emissive:0xffa749,emissiveIntensity:.122})
  for(let i=0;i<S.count;i++){
    const a=S.start-(i+.5)*d,y=(i+1)*h
    f.board(g,honey,S.x,y/2-.02,a,S.width,y-.04,d+.01,.003)
    f.board(g,lightOak,S.x,y-.026,a,S.width+.012,.052,d+.038,.013)
    f.board(g,oak,S.x,y-.055,a+d/2+.008,S.width+.006,.016,.012,.005)
    runner(g,runnerMat,i,a,y)
    if(i%2===0||i===S.count-1)spindle(g,f,S.x+.662,y,a,i%8===0||i===S.count-1,.862)
    if(i%3===1){
      const x=S.x-.612,z=a+d/2+.007
      block(g,darkWood,x,y-.092,z,.113,.044,.015,.007)
      block(g,brass,x,y-.092,z+.006,.103,.034,.017,.005)
      block(lamps,glass,x,y-.094,z+.015,.086,.018,.01,.004)
    }
  }
  const length=Math.hypot(S.start-S.end,H)
  for(const [x,y,w,b,c] of [[.668,.937,.113,.092,honey],[.668,.885,.091,.022,oak],[.664,-.016,.118,.195,oak],[.666,.073,.124,.032,lightOak]]){
    const rail=f.board(g,c,S.x+x,H/2+y,(S.start+S.end)/2,w,b,length+.114,.016)
    rail.rotation.x=Math.atan2(H,S.start-S.end)
  }
  millwork(g,f)
  f.shadow(g,-4.23,.006,.586,.765,6.48,.351)
  batch(g);batch(lamps)
  return {stair:g,light:night=>{lamps.children[0].material.emissiveIntensity=night?2.73:.184}}
}
export function landingRail(g,f){
  for(let i=0;i<=14;i++)spindle(g,f,-4.052,.041,-1.34+i*.325,i%7===0,.881)
  f.board(g,honey,-4.052,.931,.946,.121,.109,4.747,.024)
  f.board(g,oak,-4.052,.048,.946,.114,.089,4.738,.013)
  for(let j=0;j<5;j++)spindle(g,f,-4.273-.31*j,.011,3.259,false,.917)
  f.board(g,honey,-4.87,.917,3.259,1.65,.092,.119)
}

// 用脚踝局部的后跟、前掌、鞋尖四个采样点估计接触阴影，裁到同一踏面的宽度。
export function bootShadows(scene,f){
  const marks=[0,1].map(()=>f.shadow(scene,0,0,0,1,1,.52,0x251728))
  const sole=v(),ankle=v(),q=new T.Quaternion()
  const contacts=[[-.03,-.046],[.028,-.047],[.059,-.048],[.078,-.042]]
  return legs=>{
    for(const [j,patch] of marks.entries()){
      const shoe=legs?.[j]?.shoe
      patch.visible=!!shoe
      if(!shoe)continue
      shoe.getWorldPosition(ankle);shoe.getWorldQuaternion(q)
      let ground=0,z=0,x=0,delta=Infinity
      for(const [toe,heel] of contacts){
        sole.set(0,heel,toe).applyQuaternion(q).add(ankle)
        const y=treadAt(sole.z)
        if(sole.y-y<delta){ground=y;delta=sole.y-y;z=sole.z;x=sole.x}
      }
      const step=Math.round(ground/h),edge=S.start+.0305-(step-1)*d
      const depth=.162+smooth(delta/.108)*.033
      if(ground>0&&ground!==H)z=clamp(z,edge-d+depth/2,edge-depth/2)
      patch.position.set(x,ground+.0017,z)
      patch.material.opacity=.55*(1-smooth(delta/.176))
      patch.scale.set(.198+.032*smooth(delta/.131),depth,1)
    }
  }
}
