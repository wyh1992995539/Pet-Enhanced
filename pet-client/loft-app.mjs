import { faces } from './loft-emotion.mjs'
import { icon,faceIcon } from './loft-icons.mjs'
import { activity,garden,gate } from './loft-layout.mjs'
import { conversation } from './loft-dialog.mjs'
import { labels as activityLabels } from './loft-plan.mjs'
import { createStage } from './loft-stage.mjs'

const get=id=>document.getElementById(id)
const bridge=window.petLoft
const canvas=get('world'),overlay=get('overlay'),tag=get('tag')
const views=['room','follow','portrait','top']
const labels={...activityLabels,more:'更多',stand:'站立',walk:'走动'}
const status={
  sofa:'坐在沙发上',drink:'在沙发上喝茶',cube:'在玩魔方',dine:'在吃饭',desk:'在敲键盘',play:'在屋里散步',
  kitchen:'在做点心',balcony:'在栈桥上看海',swing:'在花架下荡秋千',doorway:'回到客厅了',bedphone:'在床边看手机',sleep:'在被窝里睡觉',
  wardrobe:'在照镜子',album:'在露台看画册',nook:'在阁楼窗边看书',reef:'在看小鱼',upstairs:'刚刚上楼',downstairs:'刚刚下楼',stand:'在等你'
}

const pref={
  read(key,fallback){
    try{return localStorage.getItem('pet.loft.'+key)??fallback}catch{return fallback}
  },
  write(key,value){try{localStorage.setItem('pet.loft.'+key,value)}catch{}}
}
let toastTimer,animation,stopped=false
function note(text,ms=2850){
  const t=get('toast');t.textContent=text;t.hidden=false
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},ms)
}
function exit(outside=false){
  if(bridge){bridge.leave(outside);return}
  if(/Electron\//.test(navigator.userAgent)||window.opener)window.close()
  else note('使用 Ctrl + W 关闭此预览标签页。')
}
function classic(){bridge?.classic()}
function failure(detail){
  stopped=true;cancelAnimationFrame(animation)
  overlay.hidden=true;get('boot').hidden=false
  get('load').textContent=detail||'小屋没有加载成功。可以重试，或回到桌面。'
  get('recover').hidden=false
  bridge?.failure()
}
get('retry').onclick=()=>location.reload()
get('back').onclick=()=>exit()
get('classic').onclick=classic;get('classic').hidden=!bridge
get('switchClassic').onclick=classic;get('switchClassic').hidden=!bridge
get('exit').onclick=()=>exit()
for(const el of document.querySelectorAll('[data-icon]'))icon(el,el.dataset.icon)
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();failure('图形上下文已丢失，请重试。')
})
function controls(stage){
  const {life,room,rig,state}=stage
  const extra=get('actions'),settings=get('settings'),dock=get('dock')
  let last='',lastState='',lastMode='',lastTime=-1,lighting=pref.read('lighting','day')
  if(!['day','night','clock'].includes(lighting))lighting='day'
  const onNight=()=>{
    const h=new Date().getHours()
    return lighting==='night'||lighting==='clock'&&(h>=18||h<6)
  }
  function light(mode,silent=false){
    lighting=mode;pref.write('lighting',mode)
    get('lighting').value=mode
    icon(get('time'),mode==='day'?'sun':mode==='night'?'moon':'clock')
    room.light(onNight(),life.floor)
    if(!silent)note(mode==='day'?'白天':mode==='night'?'夜晚':'跟随本机时间')
  }
  function menus(active){
    emotions.hidden=active!=='faces'
    emote.setAttribute('aria-expanded',String(!emotions.hidden))
    extra.hidden=active!=='actions'
    settings.hidden=active!=='settings'
    get('options').setAttribute('aria-expanded',String(!settings.hidden))
    dock.querySelector('[data-action="more"]')?.setAttribute('aria-expanded',String(!extra.hidden))
  }
  function visible(show){
    if(!show&&!get('voiceBar').hidden){note('对讲结束后可以隐藏操作栏。');return}
    overlay.hidden=!show;get('restore').hidden=show
    if(!show){menus();chat.close()}
  }
  function order(key,human=true){
    menus()
    const ok=stage.order(key,human)
    if(ok)syncState()
    if(!ok)note('这条路走不通，试试别的位置。')
    return ok
  }
  const readState=()=>({floor:life.floor,state:life.stairs?(life.motion.to===2?'upstairs':'downstairs'):life.motion?'walk':life.key,
    night:room.night,stamp:life.revision,...(life.sequence?{remaining:life.remaining,paused:life.sequence.paused}:{})})
  function syncState(){
    const snapshot=readState(),id=JSON.stringify(snapshot)
    if(lastState!==id){lastState=id;bridge?.state(snapshot)}
  }
  function arrange(plan){
    if(state.drag)return false
    const ok=stage.arrange(plan)
    if(ok)syncState()
    if(!ok)note(plan.mode==='append'?'安排太多了，最多保留 8 步。':plan.steps?'没能开始这项活动。':'现在没有待执行的安排。')
    else if(plan.mode==='stop')note('已停止，剩下的安排已取消。')
    else if(plan.mode==='append')note('已加到后面。')
    return ok
  }
  const chat=conversation({stage,bridge,arrange,readState,note,onOpen(){visible(true);menus();tag.hidden=true}})
  const emotions=get('emotions'),emote=get('emote'),zoom=get('faceZoom')
  const grid=get('expressionGrid'),choices=[]
  let selected='',previousView='follow'
  function showFace(key){
    if(key!=='auto'&&(life.nap>.32||life.pose==='sleep')){
      note('她睡着啦，等睡醒再试吧。')
      return
    }
    if(!stage.emotions.play(key))return
    life.attention(6)
    if(innerWidth<496||innerHeight<410)menus()
    updateFaces()
  }
  function updateFaces(){
    if(!emotions.hidden){
      const mode=rig.mode==='portrait'?'返回':'近看'
      if(zoom.textContent!==mode)zoom.textContent=mode
    }
    const id=stage.emotions.manual
    if(id===selected)return
    selected=id
    for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.face===id))
    faceIcon(get('faceMark'),id==='auto'?'wink':id)
  }
  for(const {id,label} of faces){
    const b=document.createElement('button'),i=document.createElement('span')
    b.dataset.face=id
    faceIcon(i,id);b.append(i,label)
    b.title=id==='auto'?'恢复自然表情':label
    b.onclick=()=>showFace(id)
    grid.append(b);choices.push(b)
  }
  grid.onkeydown=e=>{
    const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
    const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:columns,ArrowUp:-columns}[e.key]
    if(!step)return
    e.preventDefault()
    choices[(choices.indexOf(e.target)+step+choices.length)%choices.length].focus()
  }
  function toggleFaces(fromKey=false){
    const open=emotions.hidden
    if(open){visible(true);chat.close();get('toast').hidden=true;tag.hidden=true}
    menus(open?'faces':'')
    if(open&&fromKey)choices[0].focus({preventScroll:true})
    if(!open)emote.focus({preventScroll:true})
  }
  emote.onclick=e=>toggleFaces(e.detail===0)
  get('faceClose').onclick=()=>toggleFaces()
  zoom.onclick=()=>{
    const near=rig.mode==='portrait'
    if(!near)previousView=rig.mode
    rig.reset(near?previousView:'portrait')
    updateFaces()
  }
  document.addEventListener('pointerdown',e=>{
    if(!emotions.hidden&&!emotions.contains(e.target)&&!emote.contains(e.target))menus()
  },true)
  get('planStop').onclick=()=>arrange({mode:'stop'})
  get('planNext').onclick=()=>arrange({mode:'next'})
  get('planPause').onclick=()=>arrange({mode:life.sequence?.paused?'resume':'pause'})
  let lastPlan='',voiceSince=0,lastSecond=-1
  function updatePlan(){
    if(life.planError){
      note('没能到达「'+labels[life.planError]+'」的位置，已停止后续安排。')
      life.planError=''
    }
    const s=life.sequence
    const id=s?[life.revision,s.index,s.paused,life.phase].join('/'):''
    if(id===lastPlan)return
    lastPlan=id;get('itinerary').hidden=!s
    if(!s)return
    const names=life.remaining.map(step=>labels[step.key])
    get('planNow').textContent=(s.paused?'已暂停 · ':'')+(s.index+1)+' / '+s.steps.length+'　'+names[0]
    const next=names.slice(1,3).join(' → ')
    get('planThen').textContent=next?'接着 '+next+(names.length>3?' …':''):life.motion?'正在前往':''
    get('schedule').title=names.join(' → ')
    const button=get('planPause')
    icon(button,s.paused?'resume':'suspend')
    button.title=s.paused?'继续计划':'暂停计划'
    button.setAttribute('aria-label',button.title)
    get('planNext').hidden=names.length===1
  }
  async function mic(cancel){
    if(!bridge)return
    try{
      // 在同一帧里先取消旧计划再录音时，不能沿用上一个渲染帧的序号。
      syncState()
      const r=await bridge.voice(cancel)
      if(!r?.ok)note(({focus:'请先关闭专注模式。',busy:'请稍等上一句回复。',disabled:'请先开启桌宠语音对讲。'})[r?.reason]||'暂时没连上语音对讲。')
    }catch{note('暂时没连上语音对讲。')}
  }
  for(const id of ['mic','voiceSend'])get(id).onclick=()=>mic(false)
  get('voiceCancel').onclick=()=>mic(true)
  function voice(msg){
    const enabled=!!msg.enabled,active=enabled&&msg.state!=='idle',listening=active&&msg.state==='listening'
    if(active)visible(true)
    chat.voice(active,msg)
    const b=get('mic')
    b.hidden=!enabled
    b.setAttribute('aria-pressed',String(active))
    b.title=(listening?'发送录音':active?'取消对讲':'语音对讲')+(msg.hotkey?'  '+msg.hotkey:'')
    b.setAttribute('aria-label',b.title)
    for(const item of document.querySelectorAll('.voiceHelp'))item.hidden=!enabled
    const bar=get('voiceBar')
    bar.hidden=!active;bar.dataset.state=msg.state
    get('voiceSend').hidden=!listening
    get('level').style.removeProperty('--ring')
    voiceSince=listening?Number(msg.since)||Date.now():0;lastSecond=-1
    get('voiceState').textContent=({preparing:'正在准备麦克风…',listening:'正在听',sending:'正在发送…',
      thinking:'大肥鱼正在想…',speaking:'大肥鱼在说话'})[msg.state]||''
  }
  const primary=['play','sofa','drink','dine','sleep','more']
  const secondary=['cube','desk','kitchen','bedphone','wardrobe','nook','reef','balcony','album','swing','doorway','wave']
  const buttons=[]
  for(const [group,keys] of [[dock,primary],[extra,secondary]])for(const key of keys){
    const b=document.createElement('button'),i=document.createElement('span')
    icon(i,key);b.dataset.action=key;b.append(i,labels[key]);group.append(b)
    if(key==='more')b.setAttribute('aria-expanded','false')
    else buttons.push(b)
    b.addEventListener('click',()=>{
      if(key==='more'){
        menus(extra.hidden?'actions':'');get('toast').hidden=true
      }else order(key)
    })
  }
  get('options').onclick=()=>menus(settings.hidden?'settings':'')
  get('restore').onclick=()=>visible(true)
  get('floor').onclick=()=>order(life.floor===1?'upstairs':'downstairs')
  const cameras=[...document.querySelectorAll('[data-camera]')]
  for(const b of cameras)b.onclick=()=>{menus();rig.reset(b.dataset.camera)}
  function auto(flag,silent=false){
    if(!silent)life.setAuto(flag)
    get('auto').setAttribute('aria-pressed',String(flag))
    get('autoText').textContent=flag?'自主活动':'手动安排'
    pref.write('auto',String(flag))
    if(!silent)note(flag?'开启自主活动，随时可以叫她回来':'暂停自主活动')
  }
  get('auto').onclick=()=>auto(!life.auto)
  get('time').onclick=()=>light({day:'night',night:'clock',clock:'day'}[lighting])
  get('lighting').onchange=e=>light(e.target.value)
  get('quality').value=state.quality?'fine':'light'
  get('quality').onchange=e=>{pref.write('quality',e.target.value);stage.quality(e.target.value==='fine')}
  auto(life.auto,true);light(lighting,true)
  if(!bridge){get('exit').lastElementChild.textContent='关预览';get('exit').title='关闭独立预览'}
  function message(msg){
    if(msg?.type==='voice')voice(msg)
    if(msg?.type==='level'&&voiceSince)get('level').style.setProperty('--ring',(1+5*msg.level).toFixed(1)+'px')
    if(msg?.type==='notice')note(msg.text,5400)
    if(msg?.type==='voiceReply')chat.voiceReply(msg)
    if(msg?.type==='plan'&&msg.stamp===life.revision)arrange(msg.plan)
    if(msg?.type==='focus')life.takeOver()
    if(msg?.type==='chat')chat.receive(msg)
    if(msg?.type==='accepted'&&!msg.face)chat.accepted()
    if((msg?.type==='expression'||msg?.type==='accepted')&&msg.face)showFace(msg.face)
    if(msg?.type==='note'&&msg.text&&!chat.shown)chat.showSpeech(msg.text)
    if(msg?.type==='resume')chat.resume(msg.text)
    if(msg?.type==='open')chat.open()
    if(msg?.type==='toggle'){if(chat.shown)chat.close();else chat.open()}
    if(msg?.type==='close')chat.dismiss()
    if(msg?.type==='disabled'){chat.disable();life.takeOver()}
    const cmd=msg?.command
    if(msg?.type==='activity'&&cmd?.cmd==='state'&&activity(cmd.key))order(cmd.key,false)
  }
  const unsubscribe=bridge?.observe(message)
  function update(){
    updatePlan();updateFaces()
    if(voiceSince){
      const sec=Math.max(0,Math.floor((Date.now()-voiceSince)/1000))
      if(sec!==lastSecond){
        lastSecond=sec;get('voiceState').textContent='正在听　'+String(sec).padStart(2,'0')+' 秒'
      }
    }
    if(lastMode!==rig.mode){
      lastMode=rig.mode
      for(const c of cameras)c.setAttribute('aria-pressed',String(c.dataset.camera===rig.mode))
    }
    const minute=Math.floor(Date.now()/60000)
    if(lighting==='clock'&&lastTime!==minute&&onNight()!==room.night)room.light(onNight())
    lastTime=minute
    const place=life.stairs?'木楼梯':life.floor===2?'二楼 · 卧室':life.z<garden.edge?'海边 · 栈桥':life.z<garden.seam?'海边 · 花园':life.z<gate.z-.06?'一楼 · 露台':'一楼 · 客厅'
    const message=[place,life.phase,life.key,life.goal,!!state.drag].join('/')
    if(last!==message){
      last=message
      get('place').textContent=place
      get('status').textContent=state.drag?'松手把我放下':life.stairs?(life.motion.to===2?'正在上楼':'正在下楼'):
        life.motion?'准备'+(life.goal==='stand'?'走过去':labels[life.goal]):status[life.key]||'在小屋里'
      get('floor').title=life.floor===1?'上楼去卧室':'下楼去客厅'
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.action===life.goal))
    }
    syncState()
    chat.update()
  }
  return {menus,toggleFaces,order,arrange,chat,visible,update,message,unsubscribe,light,auto,syncState}
}

function pointers(stage,ui){
  const {life,rig,state}=stage
  let active=null,move=null,scroll=0
  canvas.oncontextmenu=e=>e.preventDefault()
  function hint(e,t){
    tag.hidden=!t||!get('emotions').hidden||!get('settings').hidden||!get('actions').hidden
    if(tag.hidden)return
    tag.textContent=t
    tag.style.left=Math.max(5,Math.min(e.clientX+16,innerWidth-172))+'px'
    tag.style.top=Math.max(8,Math.min(innerHeight-35,e.clientY+17))+'px'
  }
  canvas.onpointerdown=e=>{
    if(active||!e.isPrimary||e.button>2)return
    ui.menus();tag.hidden=true;move=null
    const u=e.clientX/innerWidth,w=e.clientY/innerHeight
    const hit=stage.picking.intersect(u,w)
    active={id:e.pointerId,x:e.clientX,y:e.clientY,u,w,hit,moved:false,pan:e.button!==0||e.shiftKey,button:e.button}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!active){move=e;return}
    if(e.pointerId!==active.id)return
    const dx=e.clientX-active.x,dy=e.clientY-active.y
    if(!active.moved){
      if(Math.hypot(dx,dy)<5)return
      active.moved=true;canvas.dataset.drag=''
      if(!active.pan&&active.hit?.id==='pet'&&stage.startGrab(active.u,active.w))ui.syncState()
    }
    if(state.drag){
      const h=stage.moving(e.clientX/innerWidth,e.clientY/innerHeight)
      const outside=e.clientX<0||e.clientY<0||e.clientX>=innerWidth||e.clientY>=innerHeight
      hint(e,outside&&bridge?'松手回桌面':h?.id==='floor'?'放在这里':labels[h?.id]||'松手回原位')
    }else if(active.pan)rig.move(dx,dy)
    else rig.rotate(dx,dy)
    active.x=e.clientX;active.y=e.clientY
  }
  function cancel(){
    if(state.drag)stage.releaseGrab(false)
    active=null;tag.hidden=true;delete canvas.dataset.drag
  }
  canvas.onpointerup=e=>{
    if(e.pointerId!==active?.id)return
    const {hit,button,moved}=active
    if(state.drag){
      const outside=e.clientX<0||e.clientY<0||e.clientX>=innerWidth||e.clientY>=innerHeight
      if(outside&&bridge){cancel();exit(true);return}
      stage.moving(e.clientX/innerWidth,e.clientY/innerHeight)
      stage.releaseGrab(!outside)
      ui.syncState()
    }else if(!moved&&button===0&&hit){
      if(hit.id==='pet'){life.attention();stage.emotions.touch()}
      else if(hit.id==='floor'){
        const destination=life.go(...hit.point)
        if(destination){stage.markAt(...destination);ui.syncState()}
      }else ui.order(hit.id)
    }
    cancel()
  }
  canvas.onlostpointercapture=cancel
  canvas.onpointercancel=cancel
  canvas.onpointerleave=()=>{tag.hidden=true;move=null;state.gaze=state.pitch=0}
  window.addEventListener('blur',cancel)
  canvas.addEventListener('wheel',e=>{scroll+=e.deltaY;tag.hidden=true;e.preventDefault()},{passive:false})
  window.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='escape'){
      if(active)cancel()
      else if(!get('emotions').hidden)ui.toggleFaces()
      else if(!get('actions').hidden||!get('settings').hidden)ui.menus()
      else if(ui.chat.shown)ui.chat.close()
      else if(ui.chat.speaking&&!overlay.hidden)ui.chat.hideSpeech()
      else ui.visible(true)
      return
    }
    if(['TEXTAREA','SELECT','INPUT'].includes(e.target.tagName))return
    if(k==='e'&&!e.repeat){e.preventDefault();ui.toggleFaces(true)}
    if(k==='h')ui.visible(overlay.hidden)
    if(k==='enter'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();ui.chat.open()}
    if(views[+k-1])rig.reset(views[+k-1])
    if(k==='+'||k==='=')rig.scale(-120)
    if(k==='-')rig.scale(120)
    if(k==='r')rig.reset()
  })
  return ()=>{
    if(scroll){rig.scale(scroll);scroll=0}
    if(move&&!active){
      const e=move;move=null
      const hit=stage.steer(e.clientX/innerWidth,e.clientY/innerHeight)
      canvas.dataset.hit=hit?.id==='pet'?'pet':hit?.id==='floor'?'floor':hit?'pick':''
      hint(e,hit?.id==='pet'?'拖动挪位置':labels[hit?.id])
    }
  }
}

// 导出的场景只含本地模型与控制器。网络、令牌与本机文件均留在主进程。
export let stage,ui
let last=0
export function pause(){cancelAnimationFrame(animation);animation=0}
async function start(){
  stage=await createStage(canvas,{auto:pref.read('auto','true')!=='false',quality:pref.read('quality','fine')==='fine',
    progress:text=>{get('load').textContent=text}})
  if(stopped)return
  ui=controls(stage)
  const input=pointers(stage,ui)
  window.addEventListener('resize',stage.resize)
  stage.frame()
  bridge?.ready()
  ui.update()
  get('boot').hidden=true;overlay.hidden=false
  if(!bridge||pref.read('tip','')!=='seen'){
    note('点地板移动 · 拖动她换位置 · 点「写字」聊天',5600);pref.write('tip','seen')
  }
  function loop(now){
    if(stopped)return
    animation=requestAnimationFrame(loop)
    const delta=last?now-last:0
    const interval=document.hidden?240:document.hasFocus()?15.5:32
    if(last&&delta<interval)return
    last=now
    try {
      input();stage.frame(Math.min(.251,delta/1000));ui.update()
    }catch(e){
      console.error(e);failure('渲染中断，请重试。')
    }
  }
  animation=requestAnimationFrame(loop)
  window.addEventListener('pagehide',()=>{
    stopped=true;pause();ui.unsubscribe?.();ui.chat.destroy();stage.destroy()
  },{once:true})
}
export const ready=start().catch(e=>{console.error(e);failure('没有成功启动三维画面。请检查显卡加速，或暂时使用原版小屋。')})
