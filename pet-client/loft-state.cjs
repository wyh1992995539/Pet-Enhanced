'use strict'

// 启动器、生成签名与模块打包采用同一份固定清单，不扫用户目录。
const files = Object.freeze([
  'loft.html','loft.css','loft-preload.cjs','loft-window.cjs','loft-state.cjs',
  'loft-app.mjs','loft-stage.mjs','loft-engine.mjs','loft-icons.mjs','loft-dialog.mjs','loft-bubble.mjs','loft-plan.mjs',
  'loft-forms.mjs','loft-hair.mjs','loft-face.mjs','loft-outfit.mjs','loft-pet.mjs','loft-maid.mjs','loft-wardrobe.mjs','loft-expression.mjs','loft-emotion.mjs','loft-features.mjs','loft-flow.mjs','loft-maid-data.mjs','loft-art.md',
  'loft-room.mjs','loft-lounge.mjs','loft-living.mjs','loft-bedroom.mjs','loft-bedtime.mjs','loft-phone.mjs','loft-tableware.mjs',
  'loft-attic.mjs','loft-keepsakes.mjs','loft-reef.mjs','loft-atelier.mjs','loft-vanity.mjs',
  'loft-textiles.mjs','loft-coffee.mjs','loft-baking.mjs','loft-pastry.mjs','loft-pantry.mjs','loft-study.mjs',
  'loft-parlor.mjs','loft-cottage.mjs','loft-lantern.mjs','loft-ranges.mjs','loft-manners.mjs',
  'loft-architecture.mjs','loft-trim.mjs','loft-staircase.mjs','loft-finish.mjs','loft-light.mjs','loft-camera.mjs','loft-sight.mjs',
  'loft-gait.mjs','loft-silk.mjs','loft-locks.mjs','loft-scenery.mjs','loft-sea.mjs','loft-terrace.mjs','loft-bloom.mjs',
  'loft-coast.mjs','loft-harbor.mjs','loft-clouds.mjs','loft-sailing.mjs','loft-bank.mjs','loft-skiff.mjs',
  'loft-layout.mjs','loft-path.mjs','loft-life.mjs','loft-stride.mjs','loft-pace.mjs','loft-hop.mjs',
])
const scenes = Object.freeze({
  sofa:'坐在沙发上',drink:'在沙发上喝茶',cube:'坐在沙发上玩魔方',dine:'在餐桌旁吃饭',
  desk:'坐在电脑前打字',kitchen:'在厨房里做点心',balcony:'在海边栈桥看风景',play:'在家散步',
  swing:'在花园里坐秋千',doorway:'刚回到客厅',album:'坐在露台的藤椅上看画册',
  nook:'坐在阁楼窗边的软榻上看书',reef:'在阁楼的水族箱前看小鱼',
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
// 只处理独立的祈使短句。识别结果是有限的表情代号，语音原文不转至三维窗口。
const requests=[
  ['wink',/^(?:给我)?(?:眨(?:一眨|一?下|一?个|眨)?(?:单眼|眼睛|眼)|抛个媚眼|wink)$/i],
  ['smile',/^(?:微笑(?:一下)?|笑(?:一笑|一?个|一下|给我看)?|露出(?:一个)?微笑)$/],
  ['laugh',/^(?:大笑(?:一个|一下|起来)?|开怀大笑|哈哈大笑|笑开怀)$/],
  ['shy',/^(?:害羞|脸红)(?:一下|一个)?$/],['love',/^(?:心动|爱心眼|比个心动的表情)$/],
  ['stars',/^(?:来个|变成|露出)?星星眼$/],['proud',/^得意(?:一下)?$/],
  ['wonder',/^(?:惊讶|吃惊)(?:一下)?$/],['curious',/^(?:好奇|歪(?:个|一下)?头)(?:一下)?$/],
  ['think',/^(?:思考脸|思考的表情)$/],['sleepy',/^(?:打(?:一?个)?哈欠|困困|犯困)$/],
  ['puff',/^(?:鼓(?:一?鼓|起|一?下)?(?:脸(?:颊|蛋)?|腮(?:帮子?)?)|嘟(?:个|嘟)?嘴|卖个萌)$/],
  ['angry',/^(?:生气|气鼓鼓|凶一个)(?:一下)?$/],['sad',/^(?:委屈|撇撇嘴)(?:一下)?$/],
  ['tear',/^(?:泪汪汪|哭一个|哭给我看|哭哭)$/],['auto',/^(?:恢复自然|恢复正常表情|收起表情)$/],
]
function expressionRequest(raw){
  if(typeof raw!=='string'||raw.length>48)return ''
  const text=raw.replace(/[\s！!，,。.?？~～]/gu,'')
    .replace(/^(?:大肥鱼|小鲸鱼|鲸鱼娘)?(?:你)?(?:可以|请|能不能)?(?:给我|帮我|让我看看)?(?:来个|做个|做一个|表演一下)?/u,'')
    .replace(/思考的表情/u,'思考脸')
    .replace(/(?:的表情)?(?:给我看)?(?:吧|呀|嘛|啊|呗|好不好|可以吗|好吗|吗)?$/u,'')
  return requests.find(([,pattern])=>pattern.test(text))?.[0]||''
}
// 复用对话原有的 [动作] 行，只认可明确的表情名。它没有导航或执行其它动作的权限。
const expressions=Object.freeze({微笑:'smile',大笑:'laugh',眨眼:'wink',害羞:'shy',心动:'love',星星眼:'stars',
  得意:'proud',惊讶:'wonder',好奇:'curious',思考:'think',困困:'sleepy',鼓脸:'puff',生气:'angry',委屈:'sad',泪汪汪:'tear'})
const faceHint='你可以根据语境做一个表情。主人想看表情，或你的反应很鲜明时，回复之后单独写一行 [动作] 表情名。'
  +'只选一个，限 '+Object.keys(expressions).join('、')+'。平常聊天可省略，不加旁白，表情不要写在 [小屋] 里。'
function faceSignal(name){
  return typeof name==='string'&&Object.hasOwn(expressions,name)?{houseFace:expressions[name]}:{}
}
const valid=new Set(Object.values(expressions))
function faceData(id){
  return valid.has(id)?{houseFace:id}:{}
}
module.exports={files,scene,prompt,expressionRequest,faceSignal,faceHint,faceData}
