import { score } from './loft-emotion.mjs'
import { createBubble } from './loft-bubble.mjs'
import { directPlan,labels } from './loft-plan.mjs'
export { commandIn } from './loft-plan.mjs'

// 仅把短句转为数字节拍。按字和停顿控制嘴型，不在渲染状态保存原文。
export function speechBeats(text,limit=7,houseFace){
  const beats=[],clauses=[]
  let duration=0,line='',from=0
  for(const ch of String(text).trim()){
    if(duration>limit-.26)break
    line+=ch
    if(/[，,：:；;、。…？！!?\s.]/u.test(ch)){
      duration+=/[。…？！!?\n.]/u.test(ch)?.245:.128
      if(/[，,；;。…？！!?\n.]/u.test(ch)){
        if(line.trim())clauses.push([from,line])
        from=duration;line=''
      }
      continue
    }
    const round=/[哦喔唔我么说多好不无去屋鱼喝ouü]/iu.test(ch)
    const span=(round?.201:.166)+.016*(beats.length%3)
    beats.push([duration,span,round?3:beats.length%3===1?1:2])
    duration+=span
  }
  if(line.trim())clauses.push([from,line])
  duration=Math.min(limit,duration+.085)
  return {duration,beats,cues:score(clauses,duration,houseFace)}
}
// 音频只在对讲窗中播放。三维页根据播放器的实际时长缩放口型节拍，结束/取消时复位。
export function fitSpeech(phrase,seconds){
  if(!phrase||!Number.isFinite(seconds)||seconds<=0||seconds>60||!phrase.duration)return phrase
  const ratio=seconds/phrase.duration
  return {...phrase,duration:seconds,beats:phrase.beats.map(([start,span,shape])=>[start*ratio,span*ratio,shape])}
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
  'pet-offline':'桌宠不在线。','plugin-off':'桌宠插件已关闭。',disabled:'请先在桌宠面板启用文字对话。',
  empty:'这次没有收到回复。',voice:'语音对讲正在进行。',busy:'上一条消息还在发送。',
  disconnected:'暂时没连上桌宠，请稍后再试。'
}
export function conversation({stage,bridge,arrange,readState,onOpen,note}){
  const get=id=>document.getElementById(id)
  const form=get('compose'),input=form.querySelector('textarea'),submit=form.querySelector('button')
  const talk=get('talk'),draft=talk.querySelector('i'),label=get('writeLabel')
  const bubble=createBubble(stage),seen=new Set()
  let busy=false,composing=false,revision=0,beginActivity=null,voiceActive=false,voiceBeats=null
  let waitTimer=0
  const isStop=()=>directPlan(input.value)?.mode==='stop'
  function updateEditor(){
    const open=!form.hidden
    draft.hidden=open||!input.value.trim()
    label.textContent=open?'收起':'写字'
    talk.title=open?'收起写字栏  Esc':draft.hidden?'写字  Enter':'继续写字  Enter'
    talk.setAttribute('aria-expanded',String(open))
    talk.querySelector('[data-icon="write"]').hidden=open
    talk.querySelector('[data-icon="cancel"]').hidden=!open
    submit.disabled=!input.value.trim()||((busy||voiceActive)&&!isStop())
    input.placeholder=busy?'大肥鱼正在想…':voiceActive?'正在语音对讲…':bridge?'和大肥鱼说说话…':'试试「先吃饭，再上楼睡觉」'
    if(open){
      input.style.height='auto'
      input.style.height=input.scrollHeight+'px'
    }
  }
  function open(){
    onOpen();form.hidden=false
    stage.life.attention();updateEditor();input.focus({preventScroll:true})
  }
  function close(){
    input.blur();form.hidden=true;composing=false;updateEditor()
  }
  function clearWait(){
    clearTimeout(waitTimer)
    if(!voiceActive)stage.emotions.listen()
    if(bubble.thinking)bubble.hide()
  }
  function showSpeech(text,ms,voiced=false,houseFace){
    if(!text)return
    clearWait()
    bubble.show(text,ms,voiced)
    const phrase=speechBeats(text,7,houseFace)
    stage.state.phrase=phrase;stage.state.talk=phrase.duration
  }
  function receive({text,messageId,houseFace}={}){
    // 本机请求返回和桌宠推送可能以任一顺序到达，同一句只播一次。
    if(!text||messageId&&seen.has(messageId))return
    if(messageId){
      seen.add(messageId)
      if(seen.size>128)seen.delete(seen.values().next().value)
    }
    showSpeech(text,undefined,false,houseFace)
  }
  function dismiss(){
    clearWait();bubble.hide();input.value='';close()
    stage.state.talk=0;stage.state.phrase=null;stage.emotions.reset()
  }
  function disable(){
    revision++;busy=false;beginActivity=null;seen.clear();dismiss()
  }
  function finishWriting(){
    input.value='';bridge?.draft('');close()
  }
  async function submitText(e){
    e.preventDefault()
    if(composing||form.hidden)return
    const value=input.value.trim().slice(0,500)
    if(!value)return
    const direct=directPlan(value)
    if(busy||voiceActive){
      if(direct?.mode==='stop'){arrange(direct);finishWriting()}
      else note(voiceActive?reasons.voice:reasons.busy)
      return
    }
    stage.life.attention()
    if(!bridge){
      if(!direct){note('独立预览只支持本机动作。聊天请从桌宠进入小屋。');return}
      if(arrange(direct)){
        finishWriting()
        if(direct.steps)note(direct.steps.map(s=>labels[s.key]).join(' → '))
      }
      return
    }
    const request=revision,stamp=stage.life.revision
    busy=true;finishWriting();bubble.hide()
    waitTimer=setTimeout(()=>{if(busy&&revision===request){bubble.wait();stage.emotions.listen('wait')}},420)
    let started=false
    const animate=plan=>{
      if(started||!plan||stamp!==stage.life.revision||request!==revision)return
      started=true;arrange(plan)
    }
    beginActivity=()=>animate(direct)
    let result
    try{result=await bridge.send(value,readState())}
    catch{result={ok:false,reason:'disconnected'}}
    if(request!==revision)return
    clearWait();beginActivity=null;busy=false
    if(result?.closed){dismiss();return}
    animate(result?.housePlan)
    if(result?.ok){
      receive(result)
      if(result.houseMissed)note('这次只收到回复，没有新动作。可以直接说「上楼睡觉」。',4700)
    }else{
      // 发不出去时保留原文。若等待期间已另写了一句，绝不覆盖它。
      const keep=result?.reason!=='empty'&&!input.value
      if(keep){input.value=value;bridge.draft(value)}
      note((reasons[result?.reason]||reasons.disconnected)+(keep?' 原文已保留。':''),4700)
    }
    updateEditor()
  }
  talk.onclick=()=>form.hidden?open():close()
  form.addEventListener('submit',submitText)
  input.addEventListener('compositionstart',()=>{composing=true})
  input.addEventListener('compositionend',()=>{composing=false})
  input.addEventListener('keydown',e=>{
    if(composing||e.isComposing||e.keyCode===229){e.stopPropagation();return}
    if(e.key==='Enter'&&!e.shiftKey)submitText(e)
  })
  input.addEventListener('input',()=>{
    stage.life.attention();bridge?.draft(input.value);updateEditor()
  })
  window.addEventListener('resize',()=>{if(!form.hidden)updateEditor()})
  document.addEventListener('pointerdown',e=>{
    if(!form.hidden&&!form.contains(e.target)&&!talk.contains(e.target)&&!get('speech').contains(e.target))close()
  },true)
  function voice(active,msg){
    voiceActive=active
    stage.emotions.listen(!active?'':msg.state==='listening'?'hear':['thinking','sending'].includes(msg.state)?'wait':'')
    if(active)stage.life.attention()
    if(active&&msg.state==='speaking'&&voiceBeats){
      const phrase=fitSpeech(voiceBeats,msg.duration)
      stage.state.phrase=voiceBeats=phrase
      stage.state.talk=phrase.duration
    }
    if(!active&&voiceBeats){
      if(stage.state.phrase===voiceBeats){stage.state.talk=0;stage.state.phrase=null}
      voiceBeats=null;bubble.endVoice()
    }
    updateEditor()
  }
  function voiceReply({text,houseFace}){
    if(text){
      showSpeech(text,0,voiceActive,houseFace)
      voiceBeats=speechBeats(text,60,houseFace)
    }
  }
  updateEditor()
  return {open,close,receive,disable,dismiss,voice,voiceReply,accepted(){beginActivity?.()},
    resume(text){if(!input.value)input.value=text||'';updateEditor()},
    showSpeech(text){if(!busy&&!bubble.visible)showSpeech(text,6500)},
    update:bubble.update,destroy:bubble.destroy,hideSpeech:bubble.hide,
    get shown(){return !form.hidden},get speaking(){return bubble.visible&&!bubble.thinking}}
}
