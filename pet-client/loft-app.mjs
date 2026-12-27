import { icon } from './loft-icons.mjs'
import { activity } from './loft-layout.mjs'
import { conversation } from './loft-dialog.mjs'
import { createStage } from './loft-stage.mjs'

const get=id=>document.getElementById(id)
const bridge=window.petLoft
const canvas=get('world'),overlay=get('overlay'),tag=get('tag')
const views=['room','follow','portrait','top']
const labels={
  sofa:'坐沙发',drink:'喝茶',cube:'玩魔方',dine:'吃饭',desk:'用电脑',play:'散步',
  kitchen:'做点心',balcony:'看风景',bedphone:'看手机',sleep:'睡觉',wardrobe:'照镜子',wave:'挥手',
  upstairs:'上楼',downstairs:'下楼',more:'更多',stand:'站立',walk:'走动'
}
const status={
  sofa:'坐在沙发上',drink:'在沙发上喝茶',cube:'在玩魔方',dine:'在吃饭',desk:'在敲键盘',play:'在屋里散步',
  kitchen:'在做点心',balcony:'在窗边看风景',bedphone:'在床边看手机',sleep:'在被窝里睡觉',
  wardrobe:'在照镜子',upstairs:'刚刚上楼',downstairs:'刚刚下楼',stand:'在等你'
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
    extra.hidden=active!=='actions'
    settings.hidden=active!=='settings'
    get('options').setAttribute('aria-expanded',String(!settings.hidden))
    dock.querySelector('[data-action="more"]')?.setAttribute('aria-expanded',String(!extra.hidden))
  }
  function visible(show){
    overlay.hidden=!show;get('restore').hidden=show
    if(!show){menus();chat.close()}
  }
  function order(key,human=true){
    menus()
    const ok=stage.order(key,human)
    if(!ok)note('这条路走不通，试试别的位置。')
    return ok
  }
  const readState=()=>({floor:life.floor,state:life.stairs?(life.motion.to===2?'upstairs':'downstairs'):life.motion?'walk':life.key,night:room.night})
  const chat=conversation({stage,bridge,order,readState,onOpen(){visible(true);menus();if(rig.mode==='room')rig.reset('follow')}})
  const primary=['play','sofa','drink','dine','sleep','more'],secondary=['cube','desk','kitchen','balcony','bedphone','wardrobe','wave']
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
    if(msg?.type==='chat')chat.receive(msg)
    if(msg?.type==='accepted')chat.accepted()
    if(msg?.type==='note'&&msg.text&&!chat.shown)chat.showSpeech(msg.text)
    if(msg?.type==='resume'){chat.resume(msg.text);if(msg.open)chat.open()}
    if(msg?.type==='open')chat.open()
    if(msg?.type==='toggle'){if(chat.shown)chat.close();else chat.open()}
    if(msg?.type==='close')chat.dismiss()
    if(msg?.type==='disabled')chat.disable()
    const cmd=msg?.command
    if(msg?.type==='activity'&&cmd?.cmd==='state'&&activity(cmd.key))order(cmd.key,false)
  }
  const unsubscribe=bridge?.observe(message)
  function update(){
    if(lastMode!==rig.mode){
      lastMode=rig.mode
      for(const c of cameras)c.setAttribute('aria-pressed',String(c.dataset.camera===rig.mode))
    }
    const minute=Math.floor(Date.now()/60000)
    if(lighting==='clock'&&lastTime!==minute&&onNight()!==room.night)room.light(onNight())
    lastTime=minute
    const message=[life.floor,life.phase,life.key,life.goal,!!state.drag].join('/')
    if(last!==message){
      last=message
      get('place').textContent=life.stairs?'木楼梯':life.floor===1?'一楼 · 客厅':'二楼 · 卧室'
      get('status').textContent=state.drag?'松手把我放下':life.stairs?(life.motion.to===2?'正在上楼':'正在下楼'):
        life.motion?'准备'+(life.goal==='stand'?'走过去':labels[life.goal]):status[life.key]||'在小屋里'
      get('floor').title=life.floor===1?'上楼去卧室':'下楼去客厅'
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.action===life.goal))
    }
    const snapshot=readState(),id=JSON.stringify(snapshot)
    if(lastState!==id){lastState=id;bridge?.state(snapshot)}
    if(!get('speech').hidden){
      const p=stage.pet.head.position.clone()
      stage.pet.head.getWorldPosition(p);p.y+=.438;p.project(rig.camera)
      const x=Math.min(innerWidth-146,Math.max(146,(p.x+1)*.5*innerWidth))
      const y=Math.max(get('speech').offsetHeight+22,Math.min(innerHeight-154,(1-p.y)*.5*innerHeight))
      get('speech').style.left=x+'px';get('speech').style.top=y+'px'
    }
  }
  return {menus,order,chat,visible,update,message,unsubscribe,light,auto}
}

function pointers(stage,ui){
  const {life,rig,state}=stage
  let active=null,move=null,scroll=0
  canvas.oncontextmenu=e=>e.preventDefault()
  function hint(e,t){
    tag.hidden=!t||!get('settings').hidden||!get('actions').hidden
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
      if(!active.pan&&active.hit?.id==='pet')stage.startGrab(active.u,active.w)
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
    }else if(!moved&&button===0&&hit){
      if(hit.id==='pet')ui.chat.open()
      else if(hit.id==='floor'){
        const destination=life.go(...hit.point)
        if(destination)stage.markAt(...destination)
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
    if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='escape'){
      if(active)cancel()
      else if(!get('actions').hidden||!get('settings').hidden)ui.menus()
      else if(ui.chat.shown)ui.chat.close()
      else ui.visible(true)
      return
    }
    if(['TEXTAREA','SELECT','INPUT'].includes(e.target.tagName))return
    if(k==='h')ui.visible(overlay.hidden)
    if(k==='enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();ui.chat.open()}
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
      hint(e,hit?.id==='pet'?'点击对话 · 拖动挪位置':labels[hit?.id])
    }
  }
}

// 导出的场景只含本地模型与控制器。网络、令牌与本机文件均留在主进程。
export let stage,ui
let last=0
export function pause(){cancelAnimationFrame(animation);animation=0}
async function start(){
  stage=await createStage(canvas,{auto:pref.read('auto','true')!=='false',quality:pref.read('quality','fine')==='fine'})
  ui=controls(stage)
  const input=pointers(stage,ui)
  window.addEventListener('resize',stage.resize)
  stage.frame()
  bridge?.ready()
  ui.update()
  get('boot').hidden=true;overlay.hidden=false
  if(!bridge||pref.read('tip','')!=='seen'){
    note('点地板移动 · 拖动她换位置 · 滚轮缩放',5600);pref.write('tip','seen')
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
    stopped=true;pause();ui.unsubscribe?.();stage.destroy()
  },{once:true})
}
export const ready=start().catch(e=>{console.error(e);failure('没有成功启动三维画面。请检查显卡加速，或暂时使用原版小屋。')})
