// 在原本的宽发片之间穿插短鬓、细卷和后发。束根藏在主发片内；沿长度平行
// 输运扁椭圆截面，发梢收尖。动作仍由同一副头、呆毛和三束后发的骨架驱动。
import {T,v,smooth,mix} from './loft-forms.mjs'
import {phase} from './loft-flow.mjs'

export function tendrils(parts,drivers){
  const xyz=[],normal=[],color=[],index=[],joints=[],weights=[],fold=[],breeze=[],lag=[]
  const pi=Math.PI,sin=Math.sin,cos=Math.cos
  const slot=k=>drivers.indexOf(k)
  const head=slot('Head'),crest=slot('Hinge_Crest'),back=slot('Hinge_Cascade')
  const side=[slot('Hinge_Tide_L'),slot('Hinge_Tide_R')]
  let n=0
  function lock(points,width,look,bright=1,turn=0,tuft=false){
    const curve=new T.CatmullRomCurve3(points.map(p=>v(...p).multiplyScalar(.01)))
    const steps=Math.max(24,Math.ceil(curve.getLength()*37)),sides=10
    const axis=v(...look).normalize(),t=v(),d=v(),q=v(),b=v()
    const first=xyz.length/3,twist=n++*.931
    for(let i=0;i<=steps;i++){
      const u=i/steps
      curve.getPointAt(u,q);curve.getTangentAt(u,t)
      axis.addScaledVector(t,-axis.dot(t)).normalize()
      d.copy(axis).applyAxisAngle(t,turn*sin(u*pi))
      b.crossVectors(t,d)
      const {x,y,z}=q
      const w=width*.01*(.009+.991*sin(pi*u)**.83*(1.26-.56*u))
      const long=smooth((1.653-y)/.712)
      const wing=long*smooth((Math.abs(x)-.213)/.252)*smooth((z+.703)/.376)
      const veil=(1-wing)*smooth((1.654-y)/.689)*smooth((-.276-z)/.088)
      const curl=tuft?smooth((y-2.37)/.121):0
      const tuck=smooth((1.706-y)/.251)*smooth((Math.abs(x)-.414)/.188)*smooth((.1-z)/.189)
      const tip=smooth((1.368-y)/.812)
      const root=new T.Color(z>.16?0x455995:0x304381)
      root.lerp(new T.Color(0x507cc6),tip)
      const fall=smooth(u)*(tuft?.0065:.0065+.033*long)
      const delay=twist+u*1.78
      for(let j=0;j<sides;j++){
        const a=2*pi*j/sides
        const pt=q.clone().addScaledVector(d,cos(a)*w*.56).addScaledVector(b,sin(a)*w)
        xyz.push(pt.x,pt.y,pt.z)
        const norm=d.clone().multiplyScalar(cos(a)).addScaledVector(b,.56*sin(a)).normalize()
        normal.push(norm.x,norm.y,norm.z)
        const dye=root.clone().multiplyScalar(bright*mix(.66,1.154,smooth((cos(a-.45)+.13)/1.13))*(.79+.21*smooth(u*2)))
        color.push(dye.r,dye.g,dye.b)
        joints.push(head,side[+(x>0)],back,crest)
        weights.push(1-wing-veil-curl,wing,veil,curl)
        fold.push(-.185*x*tuck,.0251*tuck,.01632*tuck)
        breeze.push(fall*cos(delay),fall*.37*sin(delay),.38*fall*sin(delay))
        lag.push(fall*sin(delay),-fall*.26*cos(delay),.29*fall*cos(delay))
        if(i){
          const a=first+(i-1)*sides+j,r=first+(i-1)*sides+(j+1)%sides
          index.push(a,r,a+sides,r,r+sides,a+sides)
        }
      }
    }
  }

  const front=[0,0,1],rear=[0,0,-1]
  // 弯刘海。一长一短，尖端顺着原本分缝让开眼睛。
  lock([[-3,223,23],[-10,210,38.5],[-13.3,193,43.8],[-14.5,178,42.6],[-11.2,168,41.4],[-6.2,164,39.6]],1.39,front,.93,-.35)
  lock([[1,221,25],[6.3,209,36.4],[10.4,196,39.8],[11.5,185,39.1],[10.2,177,38.8],[6.4,172,38.5]],.878,front,1.11,.16)
  lock([[-12.5,216,31],[-20,205,36],[-25.5,189,36.4],[-30.6,179,32.1],[-31.1,171.3,27]],.971,front,.91,.21)
  lock([[10.4,218,24],[18.7,206,31],[26,193,31],[31.4,178,26.3],[33.2,172,24.8]],1.11,front,.93,-.18)
  lock([[-.8,251.5,-8.8],[-1.7,255.8,-2.6],[-6.7,260.6,5.9],[-15.3,260.5,10.8],[-24.8,254.1,14.6],[-29.4,245.5,15.6],[-26.2,240.8,11.8]],1.14,front,1.12,.47,true)
  for(const side of [-1,1]){
    const mirror=pts=>pts.map(([x,y,z])=>[x*side,y+side*.74*sin(x*.08),z+(side<0?1.27:0)])
    const flank=[side*.54,0,.86],wind=[side*.47,0,-.88]
    lock(mirror([[22,214,16],[35,198,19.5],[42,174,20.3],[40.1,156,20.4],[34.1,147,23],[26.9,145.3,25],[22.6,147.1,26]]),1.885,flank,.98,-side*.47)
    lock(mirror([[44,188,11],[49,169,13],[49.3,154,13.9],[45.7,143,16.8],[40.2,139.8,18.3],[37,140.3,19.6]]),1.12,flank,1.131,.32)
    lock(mirror([[47,157,-7],[47,142,-7],[53,125,-14],[60.8,112,-24],[63.7,98,-32],[58,88.7,-34],[51.3,89.4,-32],[47.9,95.1,-29.8]]),3.37,flank,.98,side*.87)
    lock(mirror([[49.5,147,-25],[56.6,129,-24.4],[69.2,113,-33],[78,100.6,-42.7],[79.3,91,-46.7],[74.3,83.8,-46.2],[69.6,82,-44.8]]),1.57,flank,1.17,side*.64)
    lock(mirror([[55,124,-39],[63,112,-42.3],[68,98,-42],[66,85,-42],[60.4,73.7,-38],[62,65.6,-35.8],[70,63.2,-35.2],[74,65,-35.6]]),2.16,flank,.96,-side*.51)
    lock(mirror([[36,151,-54],[44.7,135,-66],[53.4,115,-68],[61,101,-63.5],[62,88,-67],[57,79,-69.7],[51.3,75.6,-72]]),2.22,wind,1.03,side*.27)
    lock(mirror([[33,220,-46],[43,204,-55],[50.5,186,-54],[52.1,165,-52.8],[56.4,142,-55.3],[64.6,125,-57.8],[67.2,112,-56.7]]),1.76,wind,.96,side*.21)
  }
  lock([[-4.7,227,-56],[-11.4,209,-72],[-13.8,187,-77.4],[-13.5,157,-76.8],[-7.2,131,-74],[6.2,107,-78],[11.4,90,-81.4],[7.4,80,-77]],1.47,rear,.958,.47)
  lock([[12,227,-57],[19,206,-74],[23.6,177,-76.3],[26,144,-74],[34.7,126,-69.2],[39.5,107,-76],[34,88,-80.5],[28,81,-79.6]],1.18,rear,1.03,.28)
  lock([[-18,214,-61],[-25,187,-74],[-27,162,-73],[-30,139,-70],[-35,115,-73],[-37,99,-80],[-31,85,-79]],1.475,rear,1.04,-.33)
  // 后发比刘海更厚。一绺贴着头型，另一绺只在转弯和发尾处分离。
  lock([[-3,222,-61],[-5,207,-74],[-5.7,190,-78.5],[-3.2,168,-79],[-.6,152,-78],[4.6,139,-77],[9.7,130,-74],[16,119,-71]],1.09,rear,1.06,-.53)
  lock([[5,212,-69],[9.7,201,-76],[13,183,-78.1],[14.4,159,-77.6],[17.9,143,-77.1],[25.1,122,-77.7],[27,109,-81.3],[24,95,-82],[17.8,88,-77]],1.78,rear,1.035,.6)
  lock([[-13,215,-64],[-20,201,-73.5],[-21.4,175,-76.2],[-21.8,151,-75.6],[-23,134,-77.1],[-28.6,119,-78],[-31,111,-76.9],[-28,103,-74]],.97,rear,1.135,-.33)
  lock([[-16.4,151,-71],[-14.1,133,-75],[-12,117,-78.1],[-14.2,101,-82.6],[-12,87.6,-83.7],[-7,80,-81],[-3,78,-79]],1.06,rear,1.03,.74)
  for(const side of [-1,1]){
    lock([[28,216,-55],[37,197,-62.2],[42,181,-65],[43.4,163,-66.7],[46,145,-65.2],[53.6,130,-63],[58,123,-59]]
      .map(([x,y,z])=>[x*side,y+side,z+side*.6]),1.03,[side*.4,0,-.91],1.094,side*.23)
  }
  const geo=new T.BufferGeometry()
  for(const [name,data,size] of [['position',xyz,3],['color',color,3],['normal',normal,3],['skinWeight',weights,4]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  geo.setIndex(index)
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[fold,breeze,lag].map((data,i)=>{
    const a=new T.Float32BufferAttribute(data,3)
    a.name=['Tuck','Breeze','Lag'][i]
    return a
  })
  const o=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.84}))
  o.name='细发 · 耳鬓与卷梢'
  o.castShadow=true;o.frustumCulled=false
  parts.Mantle.parent.add(o)
  o.bind(parts.Mantle.skeleton,new T.Matrix4())
  parts.Ringlets=o
  return ({time=0,cycle=0,nap=0,sit=0,walk=0,step=0,wind=0,pace})=>{
    const t=phase(time,cycle,2.27),run=walk*sin(step-.67)
    const strength=(1-nap)*(.21+.48*walk+.72*wind)*(1-.49*sit)
    o.morphTargetInfluences[1]=strength*(sin(t)+.56*run)
    o.morphTargetInfluences[2]=strength*(.68*cos(t)-.49*run)+.78*(pace?.lag||0)
  }
}
