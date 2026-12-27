// 碗、勺和手都使用同一条搅拌轨迹。坐标为厨房的米制世界坐标，
// 先确定勺尖在面糊中的位置，再按勺柄定长倒推手心，最后换回胸骨坐标。
import { T,v,TAU,smooth,group,mesh,mat,spin,oval,cyl,grid,painted,shade,canvasTexture } from './loft-forms.mjs'
import { known } from './loft-layout.mjs'
import { PET_SCALE } from './loft-stride.mjs'
const {sin,cos,sqrt,exp,PI}=Math
export const mixing={x:-2.119,y:1.043,z:-1.681,top:1.086,radius:.155}
export const ladleLength=.342

export function stirring(time){
  const p=3.358*time+.379*sin(time*1.421)+.322
  const c=cos(p),s=sin(p),r=.052+.008*cos(.714*time)
  const tip=v(mixing.x-.011+r*c,mixing.y-.0135+.0037*sin(p*2),mixing.z+r*.911*s)
  // 右手画的圈略小，手腕转动带着木匙绕过碗沿。
  const dx=.067+.017*c,dz=.064+.014*s
  const length=ladleLength*PET_SCALE
  const grip=tip.clone().add(v(-dx,sqrt(length*length-dx*dx-dz*dz),-dz))
  const other=v(mixing.x+.142,mixing.top+.031,mixing.z-.064)
  return {tip,grip,other,phase:p}
}

export function holdLadle(spoon,time,pelvis,chest,hold){
  const {grip,other,tip}=stirring(time)
  const seat=known.kitchen
  const base=v(seat.spot[0],seat.base,seat.spot[1])
  const hip=pelvis.quaternion.clone().invert(),q=chest.quaternion.clone().invert()
  const local=p=>p.sub(base).multiplyScalar(1/PET_SCALE)
    .sub(pelvis.position).applyQuaternion(hip).sub(chest.position).applyQuaternion(q)
  const lift=(1-hold)*.113
  grip.y+=lift;tip.y+=lift
  spoon.position.copy(local(grip))
  const axis=local(tip).sub(grip).normalize()
  spoon.quaternion.setFromUnitVectors(v(0,-1,0),axis)
  return local(other)
}

export function woodenSpoon(g){
  const spoon=group(g,'木匙')
  spin(spoon,0x965837,0,0,0,[[0,-.318],[.013,-.318],[.015,-.197],[.018,-.082],[.019,.035],[.022,.075],[.026,.119],[.022,.132],[0,.138]],13)
  for(const h of [-.253,-.239,.083,.091])cyl(spoon,0xe6a153,0,h,0,h<0 ? .016 : .025,.006,undefined,15)
  const dish=group(spoon,'匙头',0,-ladleLength,0)
  dish.rotation.x=-.237
  const face=grid(25,7,(u,t)=>{
    const a=u*TAU
    return [.052*cos(a)*t*(1+.17*sin(a)),.067*sin(a)*t,.029*t*t-.014]
  })
  painted(face,(x,y,z,a,t)=>shade(0x874524,0xd79457,t*t))
  mesh(dish,face,mat(0xffffff,{side:T.DoubleSide,vertexColors:true}))
  oval(dish,0xb77448,0,0,.014,.051,.0035,1.276,22)
  return spoon
}

const porcelain=0xe0eaf2
function glazing(){
  return canvasTexture(768,144,(ctx,w,h)=>{
    ctx.fillStyle='#799bc2';ctx.fillRect(0,0,w,h)
    for(const y of [8,16,119,131]){
      ctx.fillStyle=y%2?'#ffdd96':'#fff1dc';ctx.fillRect(0,y,w,y===16||y===119?3:5)
    }
    for(let j=0;j<16;j++){
      ctx.save();ctx.translate(j*48,68)
      for(let k=0;k<6;k++){
        ctx.rotate(TAU/6)
        ctx.fillStyle=j%2?'#b7d3e5':'#fffaf1'
        ctx.beginPath();ctx.ellipse(15,0,11,5.4,.131,0,TAU);ctx.fill()
      }
      ctx.fillStyle=j%2?'#496484':'#efc36c';ctx.beginPath();ctx.arc(0,0,5.713,0,TAU);ctx.fill();ctx.restore()
    }
  })
}
export function mixingBowl(g,f){
  const p=group(g,'搅拌碗',mixing.x,mixing.y,mixing.z)
  const profile=[[0,-.094],[.065,-.094],[.073,-.089],[.074,-.081],[.108,-.062],[.133,-.038],[.145,-.012],[.155,.025],[.156,.037],[.149,.043],[.146,.037],[.139,.004],[.115,-.032],[0,-.032]]
  spin(p,porcelain,0,0,0,profile,48)
  spin(p,mat(0xffffff,{map:glazing(),side:T.DoubleSide}),0,0,0,profile.slice(4,8).map(([r,y])=>[r+.001,y]),48)
  oval(p,0xfff2e5,0,.038,0,.152,.006,1,52).rotation.x=-PI/2
  for(const [rad,h] of [[.154,.029],[.094,-.07]])oval(p,0x3b678e,0,h,0,rad,.0031,1,52).rotation.x=-PI/2
  f.shadow(p,0,-.092,0,.46,.413,.4)
  const geo=grid(56,17,(u,t)=>[sin(u*TAU)*.139*t,0,cos(u*TAU)*.139*t],{flip:true})
  painted(geo,()=>0xffce83)
  const surface=mesh(p,geo,mat(0xffffff,{vertexColors:true}))
  surface.name='面糊'
  surface.userData.separate=true
  const pos=geo.attributes.position,col=geo.attributes.color
  let last=-1
  return (time,mixAmount)=>{
    if(last===0&&!mixAmount)return
    last=mixAmount
    const {phase,tip}=stirring(time)
    const a=tip.x-mixing.x,b=tip.z-mixing.z
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z)/.139
      const d=(x-a)**2+(z-b)**2
      const w=1-smooth((r-.77)/.238)
      const angle=Math.atan2(z,x)+r*3.461
      const spiral=sin((angle-phase)*2)*r*w
      const squeeze=exp(-d/.000842)
      const curl=exp(-d/.002739)
      const surface=mixAmount*(-.0115*squeeze+.0064*curl+.005*spiral-.005*exp(-r*r*4))*w+.0028*r**6
      const highlight=.56+.334*spiral*mixAmount-.17*squeeze*mixAmount+.065*sin(r*43.-2*angle+phase)*mixAmount
      pos.setY(i,surface)
      col.setXYZ(i,.81+highlight*.24,.471+.322*highlight,.184+.22*highlight)
    }
    geo.computeVertexNormals()
    pos.needsUpdate=col.needsUpdate=true
  }
}
