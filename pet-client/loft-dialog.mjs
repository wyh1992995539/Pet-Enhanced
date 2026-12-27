import { directPlan,labels } from './loft-plan.mjs'
export { commandIn } from './loft-plan.mjs'

// 仅把短句转为数字节拍。按字和停顿控制嘴型，不在渲染状态保存原文。
export function speechBeats(text,limit=7){
  const beats=[]
  let duration=0
  for(const ch of String(text).trim()){
    if(duration>limit-.26)break
    if(/[，,：:；;、。…？！!?\s.]/u.test(ch)){
      duration+=/[。…？！!?\n.]/u.test(ch)?.245:.128
      continue
    }
    const round=/[哦喔唔我么说多好不无去屋鱼喝ouü]/iu.test(ch)
    const span=(round?.201:.166)+.016*(beats.length%3)
    beats.push([duration,span,round?3:beats.length%3===1?1:2])
    duration+=span
  }
  return {duration:Math.min(limit,duration+.085),beats}
}
// 音频只在对讲窗中播放。三维页根据播放器的实际时长缩放口型节拍，结束/取消时复位。
export function fitSpeech(phrase,seconds){
  if(!phrase||!Number.isFinite(seconds)||seconds<=0||seconds>60||!phrase.duration)return phrase
  const ratio=seconds/phrase.duration
  return {duration:seconds,beats:phrase.beats.map(([start,span,shape])=>[start*ratio,span*ratio,shape])}
}
export function speechAt(phrase,time){
  if(!phrase)return
  const item=phrase.beats.find(([start,span])=>time>=start&&time<start+span)
  if(!item)return {mouth:0,nod:0}
  const [start,span,shape]=item
  const t=(time-start)/span
  const nod=Math.sin(Math.PI*t)**2
  return {mouth:t<.11||t>.81?0:t<.27||t>.65?1:shape,nod}
}

const reasons={
  thinking:'她还在想上一句，请稍等。',focus:'桌宠正在专注，关闭专注模式后可以聊天。',
  'pet-offline':'桌宠不在线。','plugin-off':'桌宠插件已关闭。',disabled:'请先在桌宠面板打开对话框。',
  empty:'这次没有收到回复。',voice:'语音对讲正在进行。',busy:'上一条消息还在发送。',
  disconnected:'暂时没连上桌宠，请稍后再试。'
}
export function conversation({stage,bridge,arrange,readState,onOpen}) {
  const get=id=>document.getElementById(id)
  const panel=get('conversation'),box=get('messages'),form=get('compose'),info=get('hint'),status=get('connection')
  const talk=get('talk'),badge=talk.querySelector('i'),speech=get('speech')
  const input=form.querySelector('textarea'),submit=form.querySelector('button')
  const seen=new Set(),waiting=new Set()
  let busy=false,loaded=false,loading=false,hide,view=0,revision=0,beginActivity=null,voiceActive=false
  let voiceBeats=null
  function add(role,text,id,before=false){
    if(!text||id&&seen.has(id))return false
    if(id)seen.add(id)
    if(role!=='note')box.querySelector('.note')?.remove()
    const row=document.createElement('p')
    row.className=role==='user'?'user':role==='note'?'note':'pet'
    row.textContent=text
    if(before)box.prepend(row)
    else box.append(row)
    if(!before)box.scrollTop=box.scrollHeight
    while(box.childElementCount>140)box.firstElementChild.remove()
    if(seen.size>360)seen.delete(seen.values().next().value)
    return true
  }
  function speak(text){
    const phrase=speechBeats(text)
    stage.state.phrase=phrase
    stage.state.talk=phrase.duration
  }
  function showSpeech(text,ms=6500){
    speech.textContent=text.length>90?text.slice(0,88)+'…':text
    speech.hidden=false
    clearTimeout(hide);hide=setTimeout(()=>{speech.hidden=true},ms)
    speak(text)
  }
  function receive(message){
    if(!message?.text||!add('pet',message.text,message.messageId))return
    if(panel.hidden){badge.hidden=false;showSpeech(message.text)}
    else speak(message.text)
  }
  async function history(){
    if(loading||loaded)return
    if(!bridge){
      status.textContent='独立预览 · 本机动作'
      add('note','预览使用本机动作。试试“先吃饭，再上楼睡觉觉吧”。\n从桌宠进入时，这里沿用原来的对话和记忆。')
      input.placeholder='试试“先吃饭再上楼睡觉”'
      loaded=true
      return
    }
    const request=revision
    loading=true;submit.disabled=true
    try {
      const h=await bridge.history()
      if(request!==revision)return
      if(!h?.ok){
        if(h?.reason==='disabled'){info.textContent=reasons.disabled;status.textContent='对话未开启';return}
        throw Error()
      }
      info.textContent=''
      for(const item of [...h.items].reverse()){
        if(item.role==='user'&&waiting.has(item.text))continue
        add(item.role,item.text,item.messageId,true)
      }
      if(!box.children.length)add('note','这里和桌面上的大肥鱼共用同一段对话。')
      box.scrollTop=box.scrollHeight
      status.textContent='桌宠对话';loaded=true
    }catch{
      if(request!==revision)return
      status.textContent='暂未连接'
      info.textContent='取不到最近的对话，发送时会重试。'
    }finally{
      if(request===revision){loading=false;submit.disabled=busy||voiceActive}
    }
  }
  function open(){
    view++;panel.hidden=false;talk.hidden=true;badge.hidden=true;speech.hidden=true
    stage.state.chat=true;stage.life.attention()
    onOpen();history();input.focus();box.scrollTop=box.scrollHeight
  }
  function close(){
    view++;panel.hidden=true;talk.hidden=false;stage.state.chat=false
    input.blur()
  }
  function submitText(e){
    e.preventDefault()
    const value=input.value.trim().slice(0,500)
    if(!value)return
    const direct=directPlan(value),generation=view,request=revision,stamp=stage.life.revision
    if(busy||loading||voiceActive){
      // 正在等上一轮时仍可随时叫停，不发送第二个模型请求。
      if(direct?.mode==='stop'){
        arrange(direct);input.value='';bridge?.draft('')
      }
      return
    }
    stage.life.attention()
    if(!bridge){
      info.textContent=direct?(direct.steps?.map(s=>labels[s.key]).join(' → ')||''):'独立预览只执行本机动作，聊天需要从桌宠进入。'
      if(direct){arrange(direct);input.value=''}
      return
    }
    busy=true;submit.disabled=true;waiting.add(value)
    input.value='';bridge.draft('');info.textContent='大肥鱼正在想…'
    const row=document.createElement('p')
    row.className='user';row.textContent=value
    box.querySelector('.note')?.remove();box.append(row);box.scrollTop=box.scrollHeight
    let started=false
    const animate=plan=>{
      if(started||!plan||stamp!==stage.life.revision||request!==revision)return
      started=true;arrange(plan)
    }
    beginActivity=()=>animate(direct)
    const accepted=bridge.send(value,readState())
    Promise.resolve(accepted).then(d=>{
      if(request!==revision)return
      if(d?.closed){row.remove();info.textContent='';dismiss();return}
      animate(d?.housePlan)
      if(!d?.ok){
        info.textContent=reasons[d?.reason]||reasons.disconnected
        if(d?.reason!=='empty'){
          row.remove()
          if(!input.value)input.value=value
        }
        return
      }
      info.textContent=d.houseMissed?'这次只收到回复，没有新动作。可以直接说「上楼睡觉」。':''
      status.textContent='桌宠对话'
      receive(d)
    }).catch(()=>{
      if(request!==revision)return
      row.remove();if(!input.value)input.value=value
      info.textContent=reasons.disconnected
    }).finally(()=>{
      if(request!==revision)return
      beginActivity=null;waiting.delete(value);busy=false;submit.disabled=loading||voiceActive
      bridge.draft(input.value)
      if(generation===view&&!panel.hidden)input.focus()
    })
  }
  talk.addEventListener('click',open);speech.addEventListener('click',open)
  get('minimize').addEventListener('click',close)
  input.addEventListener('keydown',e=>{
    if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey)submitText(e)
  })
  input.addEventListener('input',()=>{stage.life.attention();bridge?.draft(input.value)})
  form.addEventListener('submit',submitText)
  function dismiss(){
    close();input.value='';badge.hidden=speech.hidden=true;clearTimeout(hide)
    stage.state.talk=0;stage.state.phrase=null
  }
  function disable(){
    revision++;dismiss();loaded=loading=busy=false;beginActivity=null;submit.disabled=false
    box.replaceChildren();seen.clear();waiting.clear();speech.textContent=''
    info.textContent=reasons.disabled;status.textContent='对话未开启'
  }
  function voice(active,msg){
    voiceActive=active;submit.disabled=busy||loading||active
    if(active)stage.life.attention()
    if(active&&msg.state==='speaking'&&voiceBeats){
      const phrase=fitSpeech(voiceBeats,msg.duration)
      stage.state.phrase=voiceBeats=phrase
      stage.state.talk=phrase.duration
    }
    if(!active&&voiceBeats){
      if(stage.state.phrase===voiceBeats){stage.state.talk=0;stage.state.phrase=null}
      voiceBeats=null
    }
  }
  function voiceReply({heard,text}){
    if(heard)add('user',heard)
    if(text){
      receive({text})
      voiceBeats=speechBeats(text,60)
    }
  }
  return {open,close,receive,showSpeech,disable,dismiss,voice,voiceReply,accepted(){beginActivity?.()},
    resume(text){if(!input.value)input.value=text||''},get shown(){return !panel.hidden}}
}
