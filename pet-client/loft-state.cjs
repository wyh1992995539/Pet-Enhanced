'use strict'

// 启动器、生成签名与模块打包采用同一份固定清单，不扫用户目录。
const files = Object.freeze([
  'loft.html','loft.css','loft-preload.cjs','loft-window.cjs','loft-state.cjs',
  'loft-app.mjs','loft-stage.mjs','loft-engine.mjs','loft-icons.mjs','loft-dialog.mjs','loft-bubble.mjs','loft-plan.mjs',
  'loft-forms.mjs','loft-hair.mjs','loft-face.mjs','loft-outfit.mjs','loft-pet.mjs','loft-maid.mjs','loft-wardrobe.mjs','loft-expression.mjs','loft-flow.mjs','loft-maid-data.mjs','loft-art.md',
  'loft-room.mjs','loft-lounge.mjs','loft-living.mjs','loft-bedroom.mjs','loft-tableware.mjs',
  'loft-architecture.mjs','loft-finish.mjs','loft-light.mjs','loft-camera.mjs',
  'loft-layout.mjs','loft-path.mjs','loft-life.mjs','loft-stride.mjs',
])
const scenes = Object.freeze({
  sofa:'坐在沙发上',drink:'在沙发上喝茶',cube:'坐在沙发上玩魔方',dine:'在餐桌旁吃饭',
  desk:'坐在电脑前打字',kitchen:'在厨房里做点心',balcony:'在落地窗边看风景',play:'在家散步',
  upstairs:'上楼',sleep:'在床上睡觉',bedphone:'坐在床边看手机',wardrobe:'在照镜子',
  downstairs:'下楼',stand:'在屋里站着',walk:'在屋里走动',
})
function scene(value) {
  if(!value || typeof value!=='object'||typeof value.state!=='string'||!Object.hasOwn(scenes,value.state))return null
  if(value.floor!==1&&value.floor!==2)return null
  return {state:value.state,floor:value.floor,night:value.night===true}
}
function prompt(value) {
  const here=scene(value)
  if(!here)return ''
  return '【你是桌宠大肥鱼，正在自己的小屋里。你与桌面上的大肥鱼是同一个人。】\n'
    +'【此刻的小屋】'+(here.floor===1?'一楼':'二楼')+'，'+(here.night?'夜景':'日景')+'，你正'+scenes[here.state]+'。'
}
module.exports={files,scene,prompt}
