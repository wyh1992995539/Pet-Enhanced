import { T, TAU, mesh, mat, canvasTexture, group, batch, ball, cyl, spin, oval, bar } from './loft-forms.mjs'
import { PET_SCALE } from './loft-stride.mjs'
import { teaSpot, mealSpot } from './loft-layout.mjs'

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

export function tableware(g) {
  const dinner=group(g,'米饭')
  const bowl=group(dinner,'碗')
  spin(bowl,0xfff5e3,0,0,0,[[0,-.14],[.074,-.14],[.079,-.129],[.084,-.119],[.122,-.098],[.147,-.071],[.163,-.029],[.171,0],[.17,.008],[.159,.008],[.15,-.04],[0,-.04]],32)
  oval(bowl,0x5383b8,0,-.018,0,.166,.005).rotation.x=Math.PI/2
  ball(bowl,0xfffcf4,0,.005,0,.16,.055,.159,20)
  for(let i=0;i<46;i++){
    const a=i*2.399, r=.15*Math.sqrt(i/46)
    ball(bowl,0xfff9ec,Math.sin(a)*r,.055-.042*(r/.15)**2,Math.cos(a)*r,.019,.011,.01,7).rotation.y=a
  }
  const sticks=group(dinner,'筷子')
  for (const k of [-1,1])bar(sticks,0x8c4b32,[-.166,k*.023,.011],[.29,k*.006,0],.011,.006,8)
  const rice=ball(sticks,0xfff8e3,.287,0,0,.047,.037,.038)
  rice.userData.separate=true
  const cup=group(g,'蓝瓷杯')
  spin(cup,0xfffbf1,0,0,0,[[0,-.146],[.09,-.146],[.096,-.14],[.098,-.129],[.126,-.117],[.143,.101],[.153,.124],[.15,.132],[.14,.132],[.137,.124],[.118,-.091],[0,-.091]],48)
  mesh(cup,new T.CylinderGeometry(.154,.133,.232,54,1,true),mat(0xffffff,{map:porcelain()}),0,-.001,0)
  cyl(cup,0xa9623c,0,.043,0,.128,.008)
  oval(cup,0xfff5e7,.153,.003,0,.076,.02)
  oval(cup,0x638bb5,0,-.128,0,.104,.003).rotation.x=Math.PI/2
  for(const b of [bowl,sticks,cup])batch(b)
  return {dinner,bowl,sticks,rice,cup}
}

export function setTable(parent){
  const {dinner,bowl,sticks,rice,cup}=tableware(parent)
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
  return {dinner,cup,bowl,sticks}
}
