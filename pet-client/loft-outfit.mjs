import { T, TAU, v, mesh, group, joint, ball, cyl, bar, tube, oval, mat, spin, grid, painted, batch, sweep, clamp, shade, smooth } from './loft-forms.mjs'
import { ribbon } from './loft-hair.mjs'

const indigo=0x212344, seam=0x141630, blue=0x32375e, milk=0xfff3ea, rose=0xd1aeb0
const gold=0xf1c375, skin=0xffd3b6
const dyed=mat(0xffffff,{vertexColors:true,side:T.DoubleSide})

// 立体裙摆。沿每层布边单独绘滚边，坐姿用同一网格的形变目标包住大腿。
function fabric(g,y0,y1,r0,r1,color,wave=0,folds=16,drop=0,offs=0) {
  const geo=grid(96,6,(u,t)=>{
    const a=(u-.5)*TAU, w=Math.sin(folds*a+offs)
    const r=r0+(r1-r0)*t+wave*w
    return [(1+.201*smooth((r-.244)/.355))*r*Math.sin(a),y0+(y1-y0)*t+drop*w, .886*r*Math.cos(a)]
  })
  painted(geo,(_x,_y,_z,u,t)=>new T.Color(color).multiplyScalar(.9+.1*t+.115*Math.sin((u-.5)*TAU*folds+offs+.2)))
  return mesh(g,geo,dyed)
}
function frill(g,p,r,w,c=milk) {
  const geo=grid(36,4,(u,t)=>{
    const a=u*TAU,rad=r+w*t*.53+Math.sin(a*9)*w*.14,dy=w*(.5-t+.23*Math.cos(a*9))
    return [Math.sin(a)*rad,dy,Math.cos(a)*rad]
  },{flip:true})
  const o=mesh(g,geo,mat(c,{side:T.DoubleSide}),...p)
  return o
}
function apron(skirt) {
  // 白色围裙的褶边沿着小鲸鱼外圈翻折，花边同裙面一起参与坐姿形变。
  function surface(u,t){
    const a=(u-.5)*2,k=a*a
    const x=a*(.302-.083*t+.019*Math.sin(t*Math.PI))
    const y=-.079+.22*t+.112*k*(1-t)
    const r=.308+1.082*(.142-y)
    const z=.877*Math.sqrt(Math.max(.014,r*r-.565*x*x))+.047
    return [x,y,z+.013*Math.cos(11*a)*(1-.62*t)]
  }
  const geo=grid(52,18,surface,{wrap:false})
  painted(geo,(x,y,z,u,t)=>shade(0xd5b6c7,0xfffaf2,.89-.23*Math.abs(u-.5)+.082*Math.cos(u*21)))
  mesh(skirt,geo,dyed)
  const lace=(u,t)=>{
    const [x,y,z]=surface(u,0)
    const edge=Math.sin(19*TAU*u),w=t*(.055+.005*edge)
    return [x+(u-.5)*w*1.64,y+.005-w*.739,z+.004+w*.661+.013*Math.sin(t*2.69)*edge]
  }
  const frill=grid(114,6,lace,{wrap:false,flip:true})
  painted(frill,(x,y,z,u,t)=>shade(0xcaa2b4,0xfffff9,.61+.32*Math.sin(19*TAU*u)+.065*t))
  mesh(skirt,frill,dyed)
  tube(skirt,0xfff7ef,Array.from({length:45},(_,i)=>lace(i/44,.087)), .0078,60,6)
  tube(skirt,0xba98a4,Array.from({length:100},(_,i)=>lace(i/99,.978)),.0032,100,5)
  for(const s of [0,1])for(let i=0;i<8;i++){
    const [x,y,z]=surface(s,i/7)
    ball(skirt,rose,x,y,z,.034,.023,.022,10)
    ball(skirt,milk,x,y+.006,z+.011,.032,.023,.021,10)
  }
  // 小鲸鱼刺绣的腹线与水花，贴在围裙的切平面。
  const w=group(skirt,'小鲸鱼刺绣',0,.032,.455)
  w.rotation.x=-.776
  ball(w,0x4369a7,-.018,0,.015,.084,.049,.012,20)
  ball(w,0x80b4e0,-.012,-.022,.022,.073,.026,.009,16)
  ball(w,0x263660,-.066,.011,.026,.009,.011,.005,8)
  ball(w,0x416ea7,.072,.012,.021,.047,.017,.008,10).rotation.z=.45
  for(const s of [-1,1])ball(w,0x416ea7,.102+s*.021,.05,.02,.032,.013,.009,10).rotation.z=s*.65
  for(let i=0;i<3;i++)ball(w,0x5e9bd7,-.046+i*.019,.074+Math.sin(i*2)*.016,.027,.007,.012,.004,8)
  tube(w,0xa3cdeb,[[-.088,.016,.026],[-.072,.028,.026],[-.033,.037,.027]],.0035,9,5)
  // 将绣线压到布面，每个顶点保留自身相对高度。
  w.updateMatrix()
  const inverse=w.matrix.clone().invert()
  for(const m of w.children){
    const p=m.geometry.attributes.position
    m.updateMatrix()
    const invMesh=m.matrix.clone().invert()
    for(let i=0;i<p.count;i++){
      const q=v().fromBufferAttribute(p,i).applyMatrix4(m.matrix)
      const thickness=q.z
      q.applyMatrix4(w.matrix)
      const a=q.x/.261
      const u=clamp(.5+.5*a)
      const t=clamp((q.y+.079-.112*a*a)/(.22-.112*a*a))
      q.z=surface(u,t)[2]+.004+.71*thickness
      q.applyMatrix4(inverse).applyMatrix4(invMesh)
      p.setXYZ(i,q.x,q.y,q.z)
    }
    m.geometry.computeVertexNormals()
  }
}
function makeSkirt(pelvis) {
  const g=joint(pelvis,'裙摆',0,.022,0)
  // 下层衬裙、两道荷叶花边、海军蓝裙面和绣线
  ball(g,indigo,0,-.087,0,.43,.202,.394,24)
  fabric(g,-.296,-.174,.584,.451,0xb48798,.019,24,.016,.3)
  fabric(g,-.294,-.267,.585,.592,rose,.019,24,.016,.3)
  fabric(g,-.268,-.139,.592,.472,milk,.019,24,.016,.3)
  fabric(g,-.244,-.235,.595,.592,0xd7b1b7,.019,24,.016,.3)
  fabric(g,-.225,.106,.572,.26,seam,.021,14,.011)
  fabric(g,-.193,.12,.58,.251,blue,.021,14,.011)
  fabric(g,-.182,-.15,.585,.568,indigo,.021,14,.011)
  fabric(g,-.169,-.162,.589,.579,gold,.021,14,.011)
  fabric(g,-.132,-.121,.537,.533,0x8b7182,.021,14,.011)
  for(let i=0;i<32;i++){
    const a=i*TAU/32,r=.524+.019*Math.sin(a*14)
    const o=group(g,'',Math.sin(a)*r*1.185,-.121+.01*Math.sin(a*14),Math.cos(a)*r*.89)
    o.rotation.y=a;o.rotation.x=-.756
    const stitches=i%2===0?gold:0xb1a0a3
    for(const k of [-1,1])ball(o,stitches,0,0,0,.006,i%2?.021:.037,.009,6).rotation.z=k*.72
    if(i%2===0){
      ball(o,0xfbd494,0,.014,.011,.016,.037,.007,9)
      ball(o,seam,0,.013,.018,.007,.015,.006,7)
    }
  }
  // 白色衬裙上挽起的花边
  for(let j=0;j<28;j++) {
    const pts=[]
    for(let k=0;k<7;k++){
      const a=TAU*(j+k/6)/28,r=.591+.019*Math.sin(a*24+.3)
      pts.push([r*Math.sin(a)*1.212,-.217-.043*Math.sin(k/6*Math.PI)+.016*Math.sin(a*24+.3),.901*r*Math.cos(a)])
    }
    tube(g,0xcfacb4,pts,.006,7,5)
  }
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
      const seatY=.149-.288*k*k+.17*(z-.229-.28*k)
      const seatZ=.223+.15*Math.sin(k*1.85)+.72*(z-.229-.28*k)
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
  for(const s of [-1,1]){
    const edge=[[s*.13,.062,.198],[s*.166,.276,.186],[s*.198,.427,.135],[s*.191,.487,.051],[s*.173,.435,-.135],[s*.145,.116,-.186]]
    tube(g,milk,edge,.034,22,8)
    for(let i=0;i<7;i++) {
      const f=i/6
      ball(g,milk,s*(.169+.057*f),.145+.317*f,.16+.021*Math.cos(3*f),.041,.046,.03,9)
    }
    for(let i=0;i<3;i++)ball(g,gold,s*.062,.215+i*.072,.241,.012,.013,.01,9)
    ball(g,milk,s*.093,.449,.145,.101,.066,.085,16).rotation.z=s*.44
  }
  cyl(g,rose,0,.065,0,.251,.113,.275,28)
  cyl(g,milk,0,.076,0,.26,.082,.274,32)
  ribbon(g,0,.424,.247,1.01,0x182245,0xffda9b)
  ball(g,0x2c67ab,0,.43,.312,.015,.021,.009,10)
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
  cyl(shin,milk,0,-.167,0,.105,.175,.094)
  frill(shin,[0,-.087,0],.089,.043)
  oval(shin,0xe1bdba,0,-.118,0,.102,.004).rotation.x=Math.PI/2
  ball(shoe,seam,0,-.047,.061,.116,.059,.176,20)
  ball(shoe,0x252644,0,-.004,.074,.113,.074,.164,20)
  ball(shoe,milk,0,.026,.04,.091,.077,.109)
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
