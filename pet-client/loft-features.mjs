// 只变换当前实例的曲面，保留原 GLB 和形态键索引。两套造型共享眼环、睫毛和口型拓扑。
import {ball,group,mat,clamp,mix,smooth} from './loft-forms.mjs'

// 从面部正面三角形一次性采样高度场。偏转的嘴角、睫毛与高光都要跟随脸颊前后起伏。
function sampleSkin(geometry,unit,yCenter){
  const size=224,scale=3.5/unit,mid=size/2
  const height=new Float32Array(size*size)
  const {position:p}=geometry.attributes,index=geometry.index.array
  const X=new Float32Array(p.count),Y=new Float32Array(p.count)
  for(let i=0;i<p.count;i++){X[i]=p.getX(i)*scale+mid;Y[i]=(p.getY(i)-yCenter)*scale+mid}
  for(let k=0;k<index.length;k+=3){
    const a=index[k],b=index[k+1],c=index[k+2]
    const u=X[b]-X[a],v=Y[b]-Y[a],s=X[c]-X[a],t=Y[c]-Y[a],det=u*t-v*s
    if(Math.abs(det)<1e-7)continue
    const x0=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[c]))),x1=Math.min(size-1,Math.max(X[a],X[b],X[c]))
    const y0=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[c]))),y1=Math.min(size-1,Math.max(Y[a],Y[b],Y[c]))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const l=((x-X[a])*t-(y-Y[a])*s)/det,m=((y-Y[a])*u-(x-X[a])*v)/det
      if(l<-.00001||m<-.00001||m+l>1.00001)continue
      const at=y*size+x,z=p.getZ(a)*(1-l-m)+p.getZ(b)*l+p.getZ(c)*m
      if(z>height[at])height[at]=z
    }
  }
  return (x,y)=>{
    const a=clamp(x*scale+mid,0,size-1.01),b=clamp((y-yCenter)*scale+mid,0,size-1.01)
    const i=Math.floor(a),j=Math.floor(b),k=j*size+i
    return mix(mix(height[k],height[k+1],a-i),mix(height[k+size],height[k+size+1],a-i),b-j)
  }
}
function channel(attr){
  const rest=attr.array.slice()
  return {attr,rest,restore(){attr.array.set(rest);attr.needsUpdate=true}}
}
const gaussian=(x,y)=>Math.exp(-x*x-y*y)
function cheeks(skin,unit,local){
  const {position,color}=skin.geometry.attributes,points=[]
  const y0=local?241-120.8:98-130.5
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i)
    const d=Math.abs(x)/unit,h=y/unit-y0
    if(z<unit*7||Math.abs(h)>10||d>30)continue
    const weight=gaussian((d-(local?15.8:19.4))/(local?7.5:9.3),h/(local?2.73:3.41))
    const puff=gaussian((d-(local?13.2:20))/8.1,(h+2)/3.68)*smooth((-h+1.6)/3)
    if(weight+puff<.003)continue
    points.push({i,x,z,weight,puff,sign:Math.sign(x),r:color.getX(i),g:color.getY(i),b:color.getZ(i)})
  }
  let glow=0,round=0
  return (warm=0,puff=0)=>{
    if(warm===glow&&puff===round)return
    for(const pt of points){
      const {i,x,z,weight,sign,r,g,b}=pt
      if(warm!==glow){
        const w=warm*weight
        color.setXYZ(i,mix(r,1,.35*w),g*(1-.65*w),b*(1-.49*w))
      }
      if(puff!==round){
        const w=puff*pt.puff*unit
        position.setX(i,x+w*sign*1.44);position.setZ(i,z+w*1.41)
      }
    }
    if(warm!==glow)color.needsUpdate=true
    if(puff!==round)position.needsUpdate=true
    glow=warm;round=puff
  }
}
// 眼角含泪时才显示的水珠。与脸部共用头骨空间，转到侧面仍在下眼睑边缘。
function dew(skin,unit,xScale,yScale,origin,height){
  const anchor=group(skin,'眼角')
  if(skin.isSkinnedMesh){
    const slot=skin.geometry.attributes.skinIndex.getX(0)
    skin.skeleton.bones[slot].add(anchor)
    anchor.matrixAutoUpdate=false
    anchor.matrix.copy(skin.skeleton.boneInverses[slot]).multiply(skin.bindMatrix)
  }
  anchor.visible=false
  const glass=mat(0x74c6f9,{transparent:true,opacity:.92,depthWrite:false})
  const rim=mat(0xf5fcff,{basic:true})
  const drops=[-1,1].map(s=>{
    const a=group(anchor,'水珠')
    ball(a,glass,0,0,0,2.22,1.43,1.17,20)
    ball(a,rim,-.60,.62,1.08,.74,.31,.21,12)
    ball(a,rim,.75,-.32,.89,.21,.15,.13,10)
    return {a,s}
  })
  return (wet=0,slant=0,quiver=0)=>{
    anchor.visible=wet>.032
    if(!anchor.visible)return
    for(const {a,s} of drops){
      const x=s*19.58*xScale,y=origin-(124.47-slant*.53+.19*quiver*s)*yScale
      a.position.set(x,y,height(x,y)+unit*.84)
      a.rotation.y=s*.42
      a.scale.setScalar(unit*wet*(s<0?.89:1.06))
      a.scale.y*=1+(.22+.13*quiver)*wet
    }
  }
}
// 每只眼依次为眼白、虹膜、下反光和三颗高光。最后四片是 36×9 的同心环。
// 从这些圆环本身向外拉出星芒或心形，闭眼时由同一套形态键遮回眼睑下。
function rings(){
  return Array.from({length:324},(_,i)=>{
    const t=i%36*Math.PI/18,r=Math.floor(i/36)/8,c=Math.cos(t),s=Math.sin(t)
    const axis=r*(.405+.595*(c**8+s**8))
    const heart=.812*s-.312*Math.cos(2*t)+.125*Math.sin(3*t)+.063*Math.cos(4*t)
    return {starX:axis*c*3.67,starY:axis*s*3.95,heartX:r*c**3*3.58,heartY:r*heart*3.43}
  })
}
function shifts(mesh){
  const {morphTargetDictionary:keys,morphTargetInfluences:values}=mesh
  const deltas=mesh.geometry.morphAttributes.position
  const entries=Object.entries(keys).map(([key,i])=>({key,i,attr:deltas[i]}))
  return state=>{
    const list=[]
    for(const {key,i,attr} of entries){
      const w=state?state[key]||0:values[i]
      if(w)list.push({w,attr})
    }
    return list
  }
}
function eyes(mesh,name,unit,xs,ys,origin,height){
  const eye=name==='Eyes',brow=name==='Brows'
  const {position:p,color:c}=mesh.geometry.attributes
  const points=channel(p),colors=channel(c),base=points.rest,paint=colors.rest
  const blend=shifts(mesh),shapes=eye?rings():null
  let active=false,tinted=false
  const restore=()=>{
    if(active)points.restore()
    if(tinted)colors.restore()
    active=tinted=false
  }
  return {restore,apply({f,close,other}){
    const {wink=0,slant=0,arch=0,lift=0,small=0,shine=0,star=0,heart=0,wet=0}=f
    if(!(slant||arch||lift||small||shine||star||heart||wet||wink))return restore()
    const source=blend(),alt=wink&&!brow?blend(eye?other.iris:other.line):source
    const tint=eye&&!!(star||heart||wet||shine)
    if(tinted&&!tint)colors.restore()
    for(let i=0,j=0;i<p.count;i++,j+=3){
      const sign=Math.sign(base[j]),side=sign<0
      const local=side?alt:source
      let x=base[j],y=base[j+1],z=base[j+2]
      for(let k=0;k<local.length;k++){
        const {w,attr}=local[k]
        x+=attr.getX(i)*w;y+=attr.getY(i)*w;z+=attr.getZ(i)*w
      }
      // Three.js 仍会加上共同的形态键。只给另一边写入两套眼睑位置之差。
      let ax=x,ay=y,az=z
      if(local!==source){
        ax=base[j];ay=base[j+1];az=base[j+2]
        for(const {w,attr} of source){ax+=attr.getX(i)*w;ay+=attr.getY(i)*w;az+=attr.getZ(i)*w}
      }
      const lid=(1-close)*(side?1-wink:1)
      const x0=x/xs,y0=(origin-y)/ys,ratio=clamp((Math.abs(x0)-16.85)/9.9,-1.12,1.13)
      let dx=0,dy=0,dz=0
      if(brow&&y0<106){
        dy=(-slant*3.65*ratio-arch*sign*1.58-lift*1.65)*lid
      }else if(!brow||y0<125){
        dy=-(slant*3.5*ratio+arch*sign*1.56+lift*2.02)*smooth((126-y0)/10)*lid
        if(eye){
          const part=i%4510
          if(part>=1292){
            const xx=x0-16.37*sign,yy=y0-117.32
            const focus=small*lid
            dx-=xx*.19*focus;dy-=yy*.153*focus;dz+=focus*.23
            const sparkle=shine+star+heart+wet
            if(part>=3214){
              const pi=(part-3214)%324,zone=Math.floor((part-3214)/324)
              const visible=smooth((lid-.49)/.51)
              if(zone===1){
                const shape=shapes[pi],sx=base[j]/xs-16.37*sign,sy=(origin-base[j+1])/ys-117.32
                const st=clamp(star),love=clamp(heart)
                dx+=((shape.starX*star+.47-sx)*st+(shape.heartX*heart+.36-sx)*love+(sx-.68)*.38*shine)*visible
                dy+=((shape.starY*star-1.52-sy)*st+(shape.heartY*heart-1.58-sy)*love+(sy+4.21)*.38*shine)*visible
                dz+=(.23*shine+.78*(star+heart)+.25*wet)*visible
              }else if(zone===2){
                dx+=(-3.91+.24*(xx-.67))*clamp(sparkle)*visible
                dy+=1.69*clamp(sparkle)*visible
                dz+=.36*clamp(sparkle)*visible
              }else if(zone===0){
                dx+=(xx-.09)*(.21*wet-.17*(heart+star))*visible
                dy+=(-.42*wet+.17*(star+heart))*visible
                dz+=(.26*wet+.04*(star+heart))*visible
              }else{
                dx+=(xx+3.48)*clamp(sparkle)*visible
                dy+=(yy-2.56)*.54*clamp(sparkle)*visible
              }
            }
            if(tint){
              const shineDot=part>=3538&&part<3862
              const rose=clamp(heart)*(shineDot?1:part<3214?.092:0)
              const light=clamp(star)*(shineDot?1:0)
              const glow=part>=3214?clamp(shine+wet)*.24:0
              c.setXYZ(i,mix(paint[j],1,rose+light+glow),
                mix(paint[j+1],shineDot?.37:.17,rose)+glow*.46+light*.06,
                mix(paint[j+2],.49,rose)+glow*.59-light*.41)
            }
          }
        }
      }
      const nx=x+dx*xs,ny=y-dy*ys
      // 只补偿皮肤的深度差，保留虹膜、睫毛与眼白原本的分层距离。
      const offset=dx||dy?clamp(height(nx,ny)-height(x,y),-4*unit,4*unit):0
      p.setXYZ(i,base[j]+nx-ax,base[j+1]+ny-ay,base[j+2]+z-az+offset+dz*unit)
    }
    p.needsUpdate=true;active=true
    if(tint)c.needsUpdate=true
    tinted=tint
  }}
}
function lips(mesh,unit,local,height){
  const {position:p}=mesh.geometry.attributes
  const points=channel(p),base=points.rest,blend=shifts(mesh)
  const cx=local?-.04*unit:0,cy=(local?241-125.02:98-132.89)*unit
  const xs=unit*(local?1.04:1),ys=unit*(local?.76:1)
  let active=false
  const restore=()=>{if(active)points.restore();active=false}
  return {restore,apply({f,speaking}){
    const {grin=0,width=0,cat=0,quiver=0,smirk=0,open=0,round=0}=f
    if(!(grin||width||cat||quiver||smirk||open||round))return restore()
    const source=blend(),strength=speaking?.62:1
    for(let i=0,j=0;i<p.count;i++,j+=3){
      let x=base[j],y=base[j+1],z=base[j+2]
      for(const {w,attr} of source){
        x+=attr.getX(i)*w;y+=attr.getY(i)*w;z+=attr.getZ(i)*w
      }
      // u 是沿唇线的位置，v 是上下唇截面。小嘴鼓起时也不挤掉原本的唇色渐变。
      const u=clamp((base[j]-cx)/(xs*1.47),-1,1),r=Math.abs(u),curve=.5-r**1.84
      const v=((cy-base[j+1])/ys-.055*curve)/.176
      const dx=(width*1.42+cat*1.85+Math.max(0,-grin)*.65)*u+smirk*.72
      const bend=grin<0?grin*2.05:grin*.92
      const dy=bend*curve+smirk*(-u*.88+.3)+cat*(.68*Math.sin(Math.PI*r)-.31)
        +quiver*Math.cos(u*5.92)*.48+v*(.15*Math.abs(grin)+cat*.18+round*.27+open*.52)
      const nx=x+strength*dx*xs,ny=y-strength*dy*ys
      // 微笑时嘴角比中心更靠后。沿脸部重新求深度，避免大笑、说话和转身时穿进下巴。
      const nz=height(nx,ny)+unit*(local?.235:.18)
      p.setXYZ(i,base[j]+nx-x,base[j+1]+ny-y,base[j+2]+nz-z)
    }
    p.needsUpdate=true;active=true
  }}
}
export function features(scene,surfaces){
  const get=id=>surfaces?.[id]||scene.getObjectByName(id)
  const local=!!surfaces,skin=get(local?'Skin':'Porcelain')
  const unit=local?.01255:.008835
  const xs=unit*(local?.932:1),ys=unit*(local?.875:1)
  const origin=local?(241-112.15)*unit+117.32*ys:98*unit
  const height=sampleSkin(skin.geometry,unit,origin-119*ys)
  const blush=cheeks(skin,unit,local),tears=dew(skin,unit,xs,ys,origin,height)
  const parts=['Eyes','Lashes','Brows'].map(name=>eyes(get(name),name,unit,xs,ys,origin,height))
  parts.push(lips(get('Voice'),unit,local,height))
  return frame=>{
    for(const part of parts)if(frame)part.apply(frame);else part.restore()
    blush(frame?.f.warm,frame?.f.puff)
    tears(frame?.f.wet,frame?.f.slant,frame?.f.quiver)
  }
}
