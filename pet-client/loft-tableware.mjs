import { T, TAU, mesh, mat, canvasTexture, group, batch, ball, cyl, spin, oval, bar, rng, smooth } from './loft-forms.mjs'
import { PET_SCALE } from './loft-stride.mjs'
import { teaSpot, mealSpot } from './loft-layout.mjs'
import { teacup } from './loft-coffee.mjs'
import { Scenery } from './loft-scenery.mjs'

function porcelain(){
  // 青花折枝纹绕着杯壁绘一整圈，按实际曲率收窄到杯把。
  return canvasTexture(1024,256,(ctx,w,h)=>{
    ctx.fillStyle='#fff8ee';ctx.fillRect(0,0,w,h)
    const leaf=(x,y,r,b,a,c)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(a)
      ctx.beginPath();ctx.moveTo(-r,0);ctx.bezierCurveTo(-.62*r,-b,.16*r,-b,r,0)
      ctx.bezierCurveTo(.17*r,b,-.71*r,b,-r,0);ctx.fillStyle=c;ctx.fill();ctx.restore()
    }
    const azure='#4065a3',sky='#82b2d1',indigo='#234875'
    const spray=(x,y,scale,rotation)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(scale,scale)
      for(let i=0;i<7;i++){
        ctx.rotate(TAU/7)
        leaf(26,0,20,12,0,i%2?azure:sky)
        leaf(18,0,12,7,.06,indigo)
        leaf(34,-9,8,4,-.5,'#b2d2df')
      }
      leaf(0,0,8,10,0,'#c89344')
      ctx.restore()
    }
    ctx.fillStyle=sky
    for(const y of [5,244])ctx.fillRect(0,y,w,3)
    for(let i=0;i<3;i++){
      const x=i*w/3
      ctx.save();ctx.translate(x+19,134)
      ctx.strokeStyle=azure;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(0,1)
      ctx.bezierCurveTo(33,-97,89,89,167,0);ctx.bezierCurveTo(194,-82,249,40,287,-33);ctx.stroke()
      spray(147,0,1.06,.19);spray(56,-17,.573,.17);spray(239,-16,.67,.64)
      for(const [u,y,a] of [[18,-42,.86],[33,14,.28],[89,44,1.02],[109,61,.63],[85,-27,-1.02],[105,-42,-.39],[192,-48,-1.16],[220,-58,-.17],[180,43,1.08],[203,28,.57],[267,14,.73],[279,-45,-.78]]){
        leaf(u,y,19,11,a,azure);leaf(u+3,y-3,15,5,a,sky)
      }
      ctx.restore()
    }
  })
}

// 筷子进碗、夹起、入口和嚼饭分开计时。入口时米粒朝筷尖收拢，退筷后再动脸颊。
export function mouthful(time,power=1){
  const t=time%3.75
  const bite=power*smooth((.5-.5*Math.cos(t*TAU/3.75)-.17)/.68)
  const scoop=power*smooth((t-.19)/.224)*smooth((1.349-t)/.231)
  const full=power*smooth((t-2.163)/.454)*smooth((3.73-t)/.433)
  const chew=full*(.54+.46*Math.cos((t-2.391)*13.62))
  return {bite,scoop,chew,full}
}

function morsel(sticks){
  const rice=new Scenery(),rand=rng(293)
  rice.mound(0,0,0,.039,.024,.026,0xecd5b2,12,6,.11,.041,0xfff7df)
  for(let i=0;i<35;i++){
    const a=i*2.39996+.41*rand(),h=(i+.5)/17.5-1,r=Math.sqrt(1-h*h)
    rice.mound(.036*r*Math.sin(a),h*.024,.025*r*Math.cos(a),.013,.007,.0067,
      i===13?0x4b5d39:0xf3debb,7,4,rand()*TAU,.067,i===13?0x8ab253:0xfffdf4,.81)
  }
  const bite=rice.finish(sticks,'筷尖的一口饭')
  bite.position.set(.287,0,0)
  bite.userData.separate=true
  return bite
}

export function tableware(g) {
  const dinner=group(g,'米饭')
  const bowl=group(dinner,'碗')
  spin(bowl,0xfff5e3,0,0,0,[[0,-.14],[.074,-.14],[.079,-.129],[.084,-.119],[.122,-.098],[.147,-.071],[.163,-.029],[.171,0],[.17,.008],[.159,.008],[.15,-.04],[0,-.04]],32)
  oval(bowl,0x5383b8,0,-.018,0,.166,.005).rotation.x=Math.PI/2
  oval(bowl,0xdfa556,0,.006,0,.168,.0036).rotation.x=Math.PI/2
  oval(bowl,0x7ba1c3,0,-.036,0,.162,.003).rotation.x=Math.PI/2
  ball(bowl,0xe9d7b8,0,.002,0,.16,.053,.159,24)
  const grains=new Scenery(),rand=rng(712)
  for(let i=0;i<275;i++){
    const a=i*2.39996323+.074*(rand()-.5),r=.149*Math.sqrt((i+rand())/275)+.008*(rand()-.5),x=Math.sin(a)*r,z=Math.cos(a)*r
    const y=.003+.055*Math.sqrt(1-(r/.157)**2)+.006*(rand()-.5)
    grains.mound(x,y,z,.0126+.0031*rand(),.0073,.0079,rand()<.31?0xe5ceae:0xf2e0cb,7,4,rand()*TAU,.046,0xfffcf1,.73)
    if(rand()<(r<.082?.38:.057)){
      const [lo,hi]=[[0x243935,0x4b6755],[0x568544,0x99ba5b],[0xbe7537,0xf9be67],[0x743f2a,0xe67744]][Math.floor(rand()*4)]
      grains.mound(x,y+.007,z,.006+.006*rand(),.0039,.0049,lo,6,3,rand()*TAU,.12,hi,.687)
    }
  }
  for(let i=0;i<20;i++){
    const a=i*TAU/20
    grains.mound(.15*Math.cos(a),-.063,.15*Math.sin(a),.008,.012,.0079,0x416792,7,4,a,.04,0x85b7c7,.812)
  }
  grains.finish(bowl,'香米与芝麻',mat(0xffffff,{vertexColors:true}))
  const sticks=group(dinner,'筷子')
  for(const k of [-1,1]){
    const at=t=>[-.166+.456*t,k*(.023-.017*t),.011*(1-t)]
    bar(sticks,0x985737,at(0),at(1),.011,.006,10)
    bar(sticks,0x344c68,at(0),at(.223),.012,.011)
    for(const u of [.018,.056,.202])bar(sticks,0xe1ac5e,at(u),at(u+.012),.0127,.0127)
  }
  const rice=morsel(sticks)
  const cup=group(g,'蓝瓷杯')
  spin(cup,0xfffbf1,0,0,0,[[0,-.146],[.09,-.146],[.096,-.14],[.098,-.129],[.126,-.117],[.143,.101],[.153,.124],[.15,.132],[.14,.132],[.137,.124],[.118,-.091],[0,-.091]],48)
  mesh(cup,new T.CylinderGeometry(.154,.133,.232,54,1,true),mat(0xffffff,{map:porcelain()}),0,-.001,0)
  const brew=teacup(cup)
  oval(cup,0xfff5e7,.153,.003,0,.076,.02)
  oval(cup,0x638bb5,0,-.128,0,.104,.003).rotation.x=Math.PI/2
  for(const b of [bowl,sticks,cup])batch(b)
  return {dinner,bowl,sticks,rice,cup,brew}
}

export function setTable(parent){
  const {dinner,bowl,sticks,rice,cup,brew}=tableware(parent)
  rice.visible=false
  rice.removeFromParent()
  rice.geometry.dispose()
  cup.position.set(teaSpot.x,teaSpot.y,teaSpot.z)
  cup.rotation.y=teaSpot.angle
  cup.scale.setScalar(PET_SCALE)
  bowl.position.fromArray(mealSpot.bowl)
  sticks.position.fromArray(mealSpot.sticks)
  sticks.rotation.set(...mealSpot.rotation)
  for(const item of [bowl,sticks])item.scale.setScalar(PET_SCALE)
  return {dinner,cup,bowl,sticks,brew}
}
