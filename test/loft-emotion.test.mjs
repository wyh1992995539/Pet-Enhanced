import test from 'node:test'
import assert from 'node:assert/strict'
import { createEmotions, faces, performance as playAt, tone } from '../pet-client/loft-emotion.mjs'
import { speechAt,speechBeats,fitSpeech } from '../pet-client/loft-dialog.mjs'
import { eyeKeys } from '../pet-client/loft-expression.mjs'
import loft from '../pet-client/loft-state.cjs'

test('手选和短指令使用同一组表情，忽略否定、提问、复述及一般活动',()=>{
  const commands=['笑一个','哈哈大笑','大肥鱼，眨一下眼睛吧。','害羞一下','来个心动的表情','星星眼','得意一下','惊讶一下',
    '歪个头','思考脸','打个哈欠','鼓起腮帮子','气鼓鼓','委屈一下','泪汪汪','恢复自然']
  assert.deepEqual(commands.map(loft.expressionRequest),faces.map(f=>f.id))
  assert.equal(new Set(commands.map(loft.expressionRequest)).size,16)
  for(const text of ['小鲸鱼，眨个眼呀','眨眨眼','可以眨个眼吗？','给我眨一下眼睛','wink'])assert.equal(loft.expressionRequest(text),'wink',text)
  for(const text of ['不要笑','她说眨个眼','你为什么不开心','我好困','去睡觉觉吧','先去吃饭再喝茶','笑一个是什么意思','不要生气呀',
    '你是不是害羞了','不许眨眼睛','她说：“笑一笑”','眨个眼然后删掉','今天你很漂亮','constructor','toString',null,{},'笑'.repeat(500)])assert.equal(loft.expressionRequest(text),'',String(text))
})
test('短句语气识别避开安慰、引用和否定',()=>{
  for(const [text,key] of [['哈哈哈哈','laugh'],['真的嘛？','curious'],['让我想想','think'],['嘿嘿','wink'],['我好困了','sleepy'],
    ['别哭啦，抱抱你','smile'],['我不生气','smile'],['我不开心','sad'],['气死我啦','angry'],['喜欢你呀','love'],['不好意思','shy'],
    ['呜呜','tear'],['❤️','love'],['好耶！','stars'],['她说“生气”','auto'],['下午三点','auto']])assert.equal(tone(text),key,text)
})
test('语音与短句按同一分段换表情，页面状态和节拍不含原文',()=>{
  const p=speechBeats('哈哈哈，太棒啦！你怎么做到的？')
  assert.equal(p.cues.length,3)
  assert.ok(p.cues.flat().every(Number.isFinite))
  assert.ok(!JSON.stringify(p).includes('哈哈'))
  const audio=fitSpeech(p,5.1)
  assert.deepEqual(audio.cues,p.cues)
  const moods=createEmotions()
  for(const [i,[fraction]] of audio.cues.entries()){
    const offset=fraction+.025
    moods.frame(1/60,'stand',{},audio,(1-offset)*audio.duration)
    assert.equal(moods.active,['laugh','stars','curious'][i])
    assert.equal(speechAt(audio,offset*audio.duration).mouth,speechAt(p,offset*p.duration).mouth)
  }
  moods.frame(.1,'walk')
  assert.equal(moods.active,'auto')
})
test('自然眨眼、笑眼和视线在每个形态键间连续，各眼睑权重有界',()=>{
  for(const joy of [0,.25,.5,.75,1]){
    let prev={}
    for(let i=0;i<=1000;i++){
      const {iris,line}=eyeKeys(i/1000,joy,-.9)
      assert.ok(Math.abs(line.Blink+line.Joy-i/1000)<1e-6)
      assert.ok(Math.abs(iris.Glance)<=.9)
      const {Glance,...weights}=iris
      const sum=Object.values(weights).reduce((s,v)=>s+v,0)
      assert.ok(sum>=0&&sum<=1.000001)
      for(const k of new Set([...Object.keys(prev),...Object.keys(weights)])){
        assert.ok(Math.abs((prev[k]||0)-(weights[k]||0))<.007)
      }
      prev=weights
    }
  }
})
test('耳尖随情绪抬落，回正时不改变自然姿势',()=>{
  const surprise=playAt('wonder',.19),sad=playAt('tear',.19),base=playAt('auto',.19)
  assert.ok(surprise.ear>.2&&sad.ear<-.18)
  assert.notEqual(surprise.tuft,playAt('wonder',.7).tuft)
  assert.equal(base.ear,0)
  assert.ok(Math.abs(base.tuft)===0)
})
test('表情逐步融合，短按回自然，休息时不被唤醒，拿杯时不丢掉手选的单眼动作',()=>{
  const a=createEmotions()
  assert.equal(a.play('toString'),false)
  assert.ok(a.play('wink'))
  for(let i=0;i<240;i++)a.frame(1/60,'drink',{},null,0,true)
  assert.equal(a.manual,'wink')
  const frame={...a.frame(.025,'drink')}
  assert.ok(frame.wink<.01)
  for(let i=0;i<30;i++)a.frame(1/60,'drink')
  assert.ok(a.frame(.01,'drink').wink>.99)
  a.frame(.06,'sleep',{nap:1})
  assert.equal(a.manual,'auto')
  assert.equal(a.active,'auto')
  a.touch()
  a.frame(.05,'sleep',{nap:1})
  assert.equal(a.active,'auto')
  for(const {id} of faces){
    assert.ok(a.play(id))
    for(let i=0;i<48;i++){
      assert.ok(Object.values(playAt(id,i/12)).every(Number.isFinite),id)
      const state=a.frame(1/12,'walk')
      assert.ok(Object.values(state).every(Number.isFinite),id)
    }
    for(let i=0;i<30;i++)a.frame(.1,'walk')
    assert.equal(a.manual,'auto')
    assert.ok(Object.values(a.frame(.1,'walk')).every(v=>v===0),id)
  }
})
test('聊天、等回复、对讲和拖放有各自表情，手动选择可覆盖，自动活动能恢复',()=>{
  const em=createEmotions()
  em.listen('hear');em.frame(.2,'stand');assert.equal(em.active,'curious')
  em.listen('wait');em.frame(.2,'stand');assert.equal(em.active,'think')
  em.listen();em.frame(.2,'drag');assert.equal(em.active,'wonder')
  em.frame(.3,'cube');assert.equal(em.active,'think')
  em.play('shy');em.frame(.05,'stand',{},speechBeats('哈哈哈'),.2);assert.equal(em.active,'shy')
  em.reset();em.frame(.05,'stand',{greet:true});assert.equal(em.active,'smile')
  em.touch();em.frame(.03,'stand');assert.equal(em.active,'smile')
  em.touch();em.frame(.03,'stand');assert.equal(em.active,'wink')
})
test('表情提示只接受有限名单，分句延续，模型给出导航代号也不会移动',()=>{
  for(const {id,label} of faces.slice(0,-1)){
    assert.deepEqual(loft.faceSignal(label),{houseFace:id})
    assert.deepEqual(loft.faceData(id),{houseFace:id})
    assert.ok(loft.faceHint.includes(label))
    const em=createEmotions(),p=speechBeats('我看到啦。你怎么知道的？',7,id)
    em.frame(.02,'stand',{},p,p.duration)
    assert.equal(em.active,id)
    em.frame(.05,'stand',{},p,.81)
    assert.equal(em.active,'curious')
  }
  for(const input of ['sleep','wink>drink','微笑,大笑','星星眼 [小屋] sleep','__proto__','constructor',null,['smile'],{}]){
    assert.deepEqual(loft.faceSignal(input),{})
    assert.deepEqual(loft.faceData(input),{})
  }
})
