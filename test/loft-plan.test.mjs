import test from 'node:test'
import assert from 'node:assert/strict'
import { Life } from '../pet-client/loft-life.mjs'
import { known } from '../pet-client/loft-layout.mjs'
import { canPlan, checkedPlan, commandIn, decodePlan, directPlan, homeRequest, labels, splitHousePlan } from '../pet-client/loft-plan.mjs'
import { planData } from '../pet-client/loft-window.cjs'
import { speechBeats,fitSpeech } from '../pet-client/loft-dialog.mjs'
import { missedPlan } from '../pet-client/loft-plan.mjs'

const keys=plan=>plan?.steps?.map(s=>s.key)
const spawn=(initial='drink')=>new Life({initial,auto:false,random:()=>.27})
function until(life,predicate,limit=120){
  for(let i=0;i<limit*30;i++){
    if(predicate())return
    life.tick(1/30)
    assert.ok(!life.planError,'走不到 '+life.planError)
    assert.ok([life.x,life.z,life.y,life.yaw].every(Number.isFinite))
  }
  assert.fail('未收敛 '+JSON.stringify([life.phase,life.key,life.goal,life.sequence]))
}

test('截图回归 · 去睡觉觉吧从喝茶开始，放回杯子、离座、上楼、入睡',()=>{
  for(const phrase of ['去睡觉觉吧','大肥鱼，去睡觉觉吧！','小鲸鱼，快去睡觉觉啦。','请你现在上楼睡觉觉吧','去睡觉吧','上楼休息一下']){
    assert.equal(commandIn(phrase),'sleep',phrase)
    assert.deepEqual(keys(directPlan(phrase)),['sleep'])
  }
  const life=spawn()
  assert.ok(life.arrange(directPlan('去睡觉觉吧')))
  assert.equal(life.goal,'sleep')
  assert.equal(life.motion.take,false)
  const phases=[]
  until(life,()=>{
    if(life.phase!==phases.at(-1))phases.push(life.phase)
    return life.phase==='rest'&&life.key==='sleep'
  },35)
  assert.deepEqual(phases,['collect','leave','walk','stairs','walk','enter','rest'])
  assert.equal(life.floor,2);assert.equal(life.nap,1)
  life.tick(30)
  assert.equal(life.sequence,null);assert.equal(life.key,'sleep')
})
test('口语连句、否定、复述和问句，桌面明确回家才切换',()=>{
  for(const input of ['先去吃饭，然后喝一杯茶，最后上楼睡觉觉吧','大肥鱼，先吃饭再喝茶再睡觉','吃完饭再喝茶，之后上楼睡觉。']){
    assert.deepEqual(keys(directPlan(input)),['dine','drink','sleep'],input)
  }
  for(const s of ['你昨天吃饭了吗','不要去睡觉','先别吃了','我去睡觉觉吧','请翻译「上楼睡觉」','[小屋] sleep','如果我说去吃饭','昨晚没睡觉','你是不是在吃饭']){
    assert.equal(directPlan(s),null,s);assert.equal(canPlan(s),false,s)
  }
  assert.equal(directPlan('先吃饭，再打开网页，然后睡觉'),null)
  assert.equal(homeRequest('大肥鱼，回小屋先喝茶再睡觉'),'先喝茶再睡觉')
  assert.equal(homeRequest('你回小屋了吗？'),null)
  assert.equal(homeRequest('回小屋'),'')
  assert.equal(homeRequest('我想回小屋'),null)
  assert.equal(homeRequest('睡觉觉吧'),null)
  assert.equal(canPlan('你去睡觉了？'),false)
  for(const s of ['你自己安排一下今晚吧，最后记得上床休息','能不能去吃点东西休息一下？','你可以给我挥个手吗？','我想让你自己决定今晚做什么。'])assert.ok(canPlan(s),s)
  assert.deepEqual(keys(missedPlan('时间不早了，吃点东西就去休息吧')),['dine','sleep'])
  assert.deepEqual(keys(directPlan('别喝茶了，改去睡觉吧')),['sleep'])
  assert.deepEqual(directPlan('先去沙发上坐一会儿，再看手机2分钟').steps,[{key:'sofa'},{key:'bedphone',seconds:120}])
  assert.equal(missedPlan('你还记得我昨天说时间不早了吗？'),null)
})
test('语音口型跟随音轨时长，长句不在七秒钟被截断',()=>{
  const beats=speechBeats('下午好，吃点东西再去休息。'.repeat(8),60)
  const scaled=fitSpeech(beats,13.7)
  assert.equal(scaled.duration,13.7);assert.ok(scaled.beats.at(-1)[0]>13)
  assert.equal(scaled.beats.length,beats.beats.length)
  assert.equal(fitSpeech(beats,NaN),beats)
  assert.equal(fitSpeech(beats,1000),beats)
})
test('只认单独一行的完整白名单，不部分执行或把指令放入回复',()=>{
  const good=splitHousePlan('好呀。\r\n【小屋】 dine → drink:15 > sleep\r\n[记] 一件事')
  assert.equal(good.body,'好呀。\n[记] 一件事')
  assert.deepEqual(keys(good.plan),['dine','drink','sleep'])
  assert.equal(good.plan.steps[1].seconds,15)
  assert.equal(splitHousePlan('好 [小屋] sleep').plan,null)
  assert.equal(splitHousePlan('好\n[小屋] sleep\n[小屋] wave').plan,null)
  for(const s of ['__proto__','toString','sleep>hide_icon','dine>resume','wave>','sleep:0','drink:301','play:1.5','wait','dine/desk',Array(9).fill('desk').join('>')]){
    assert.deepEqual(splitHousePlan('好呀\n[小屋] '+s),{body:'好呀',plan:null},s)
  }
  assert.deepEqual(Object.keys(labels).sort(),[...Object.keys(known),'wave'].sort())
  for(const s of [...Object.keys(labels),'pause','resume','stop','next','+drink:30>sleep']){
    const p=decodePlan(s);assert.ok(p,s)
    assert.deepEqual(planData(p),p);assert.deepEqual(checkedPlan(p),p)
  }
  for(const steps of [[{key:'constructor'}],[{key:'stand'}],[{key:'walk'}],[{key:'dine',seconds:'60'}],[null],[],Array(9).fill({key:'sofa'})]){
    assert.equal(checkedPlan({mode:'set',steps}),null)
    assert.equal(planData({mode:'set',steps}),null)
  }
})
test('饭点的自主行为不能顶掉计划，餐具到手才计时，最后留在床上',()=>{
  const life=new Life({initial:'sofa',auto:true,hour:()=>12,random:()=>.13})
  life.agenda=['desk','cube']
  life.arrange(decodePlan('kitchen:2>dine:5>drink:3>sleep'))
  assert.deepEqual(life.agenda,[])
  for(const [index,key,seconds] of [[0,'kitchen',2],[1,'dine',5],[2,'drink',3],[3,'sleep',12]]){
    life.next=life.hold=0
    until(life,()=>life.key===key&&!life.motion)
    assert.equal(life.sequence.index,index)
    assert.equal(life.sequence.spent,0)
    life.tick(seconds-.1);assert.equal(life.sequence.index,index)
    life.tick(.16)
  }
  assert.equal(life.key,'sleep');assert.equal(life.sequence,null)
})
test('暂停续做、追加、跳过、连续换指令和关闭自主活动',()=>{
  const life=spawn()
  life.arrange(directPlan('先开饭再去喝茶'))
  life.arrange(directPlan('暂停'))
  life.tick(100)
  assert.equal(life.key,'dine')
  assert.equal(life.sequence.spent,0)
  life.arrange(directPlan('继续'))
  life.arrange(directPlan('再去睡觉'))
  assert.deepEqual(keys(life.sequence),['dine','drink','sleep'])
  assert.equal(life.arrange(decodePlan('+dine>dine>dine>dine>drink>sleep')),false)
  assert.deepEqual(keys(life.sequence),['dine','drink','sleep'])
  life.arrange(directPlan('跳过'))
  until(life,()=>!life.motion&&life.key==='drink')
  life.setAuto(false);life.arrange(decodePlan('desk>play'))
  life.arrange(decodePlan('balcony>cube'))
  until(life,()=>!life.sequence&&!life.motion)
  assert.equal(life.key,'cube');assert.equal(life.auto,false)
})
test('在每种转场叫停，走至安全落点，不再回到旧安排',()=>{
  for(const [initial,goal,phase] of [['drink','sleep','collect'],['sofa','dine','leave'],['dine','desk','serve'],['kitchen','drink','walk'],
    ['sofa','sleep','stairs'],['sofa','desk','enter'],['sofa','cube','handoff'],['balcony','desk','release'],['sleep','bedphone','leave']]){
    const life=spawn(initial)
    life.arrange(decodePlan(goal+'>wardrobe>drink'))
    until(life,()=>life.phase===phase)
    life.tick(.1)
    assert.ok(life.arrange(directPlan('停下')),phase)
    until(life,()=>!life.motion)
    assert.equal(life.key,'stand',initial+' '+phase);assert.equal(life.sequence,null)
    assert.equal(life.pending,null)
    life.tick(10);assert.equal(life.key,'stand')
  }
})
test('所有动作可串接，包括睡醒后挥手；点家具、地板或拖动可结束执行',()=>{
  const life=spawn('sleep')
  for(const plan of ['wave>downstairs>sofa>cube>dine>drink>play>balcony','kitchen>desk>upstairs>wardrobe>bedphone>sleep>wave']){
    life.arrange(decodePlan(plan))
    const done=[]
    until(life,()=>{
      if(!life.sequence)return true
      if(life.sequence.spent>0)done[life.sequence.index]=life.remaining[0].key
      return false
    },260)
    assert.deepEqual(done,plan.split('>'))
  }
  for(const action of [l=>l.issue('drink'),l=>l.go(1,2),l=>l.drop(1,2)]){
    const l=spawn('play')
    l.arrange(decodePlan('balcony>sleep'));const mark=l.revision
    assert.ok(action(l));assert.ok(l.revision>mark);assert.equal(l.sequence,null)
    l.tick(90);assert.notEqual(l.key,'sleep')
  }
})

test('含新家具和海边的所有动作两两衔接，分别执行、停止、跳过、改口和快速连续改口',()=>{
  let seed=332,count=0
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
  for(const from of Object.keys(labels))for(const to of Object.keys(labels)){
    for(const mode of ['normal','stop','next','change','rush']){
      const life=new Life({auto:false,initial:from,random})
      life.arrange(decodePlan(from+'>'+to+'>drink'))
      let expected='drink'
      if(mode!=='normal'){
        life.tick(random()*22)
        if(mode==='stop'||mode==='next'&&life.sequence?.index===2)expected='stand'
        if(mode==='change'||mode==='rush'){
          if(mode==='rush'){
            life.arrange(decodePlan('cube>sleep'));life.tick(random()*4)
            life.arrange(decodePlan('bedphone>dine'));life.tick(random()*4)
          }
          life.arrange(decodePlan('kitchen>desk>sleep'));expected='sleep'
        }else life.arrange({mode})
      }
      for(let i=0;i<900&&(life.sequence||life.motion);i++)life.tick(.2)
      assert.deepEqual([life.sequence,life.motion,life.planError,life.pending,life.key],
        [null,null,'',null,expected],[from,to,mode].join(' → '))
      count++
    }
  }
  for(const expected of ['swing','album','doorway','nook','reef'])assert.ok(Object.hasOwn(labels,expected))
  assert.equal(count,Object.keys(labels).length**2*5)
})
