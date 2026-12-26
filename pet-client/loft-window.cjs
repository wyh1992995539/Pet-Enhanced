'use strict'
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {scene}=require('./loft-state.cjs')

const offline=()=>({ok:false,reason:'disconnected'})
const limit=(value,n=500)=>typeof value==='string'?value.slice(0,n):''
const chatItem=item=>({
  role:item?.role==='user'?'user':'pet',text:limit(item?.text,2800),messageId:limit(item?.messageId,128),
})

function installLoft({BrowserWindow,ipcMain,dir,api,getAccess,onReady,onLost,onExit,onLeave,onBusy,onDraft,onReply,onDismiss}) {
  const file=path.join(dir,'loft.html'),url=pathToFileURL(file).href
  let current=null,ready=false,pending=[],busy=false,classic=false,lastReport='',revision=0
  const active=()=>!!current&&!current.isDestroyed()
  const owns=w=>!!w&&w===current
  const from=e=>{
    if(!active()||e.sender!==current.webContents)return false
    const frame=e.senderFrame
    return !!frame&&frame===e.sender.mainFrame&&frame.url===url
  }
  function send(data){
    if(data?.type==='disabled'){
      revision++
      pending=pending.filter(m=>!['chat','resume','open','toggle','accepted'].includes(m.type))
    }
    if(!active())return false
    if(!ready){pending.push(data);if(pending.length>32)pending.shift();return true}
    current.webContents.send('pet:loft:message',data)
    return true
  }
  function startClassic(){
    if(!active())return
    classic=true;current.close()
  }
  ipcMain.on('pet:loft:ready',e=>{
    if(!from(e)||ready)return
    ready=true;lastReport=''
    onReady(current)
    for(const data of pending)send(data)
    pending=[]
  })
  ipcMain.on('pet:loft:failed',e=>{
    if(!from(e))return
    ready=false;onLost()
    current.show()
  })
  ipcMain.on('pet:loft:leave',(e,drop)=>{if(from(e))onLeave(drop===true)})
  ipcMain.on('pet:loft:classic',e=>{if(from(e))startClassic()})
  ipcMain.on('pet:loft:draft',(e,text)=>{if(from(e)&&ready&&getAccess().enabled)onDraft(limit(text))})
  ipcMain.on('pet:loft:state',(e,data)=>{
    if(!from(e)||!ready||!getAccess().local)return
    const here=scene(data)
    if(!here||JSON.stringify(here)===lastReport)return
    lastReport=JSON.stringify(here)
    api.post('/house/state',here)
  })
  ipcMain.handle('pet:loft:history',async e=>{
    if(!from(e)||!ready)return offline()
    const access=getAccess()
    if(!access.local)return offline()
    if(!access.enabled)return {ok:false,reason:'disabled'}
    try{
      const request=revision
      const h=await api.get('/chat/history',{limit:50})
      const now=getAccess()
      if(!from(e)||!ready||request!==revision||!h?.ok||!Array.isArray(h.items)||!now.enabled||!now.local)return offline()
      return {ok:true,items:h.items.slice(-50).map(chatItem)}
    }catch{return offline()}
  })
  ipcMain.handle('pet:loft:send',async (e,raw,data)=>{
    if(!from(e)||!ready)return offline()
    const access=getAccess()
    if(!access.local)return offline()
    if(!access.enabled)return {ok:false,reason:'disabled'}
    if(access.voice)return {ok:false,reason:'voice'}
    const text=limit(raw).trim(),house=scene(data)
    if(!text||!house)return {ok:false,reason:'empty'}
    if(access.keyword&&text.includes(access.keyword)){
      onDismiss?.()
      return {ok:true,closed:true}
    }
    if(access.focus)return {ok:false,reason:'focus'}
    if(busy)return {ok:false,reason:'busy'}
    busy=true
    const request=revision
    try{
      // 首帧刚显示时，旧对话框的关闭回报仍可能在路上。先确认当前接收窗口再发送。
      const opened=await onBusy()
      if(!opened||!from(e)||!ready)return offline()
      const now=getAccess()
      if(!now.local)return offline()
      if(!now.enabled||request!==revision)return {ok:false,reason:'disabled'}
      if(now.focus||now.voice)return {ok:false,reason:now.focus?'focus':'voice'}
      // 本机确认接单即开始动作。慢回复不能把人物拉回一条已过时的指令。
      send({type:'accepted'})
      const result=await api.postAwait('/chat',{text,house})
      const after=getAccess()
      if(!after.local)return offline()
      if(!after.enabled||request!==revision)return {ok:false,reason:'disabled'}
      if(result?.closed){if(from(e))onDismiss?.();return {ok:true,closed:true}}
      if(!result?.ok||!result.text)return {ok:false,reason:limit(result?.reason,50)||'disconnected'}
      const item=chatItem(result)
      if(result.viaWindow!==false)onReply(item,e.sender)
      if(!from(e)||!ready)return offline()
      return {ok:true,...item}
    }catch{return offline()}
    finally{busy=false}
  })
  function open(area){
    if(active()){current.show();current.focus();return current}
    ready=classic=false;pending=[];lastReport=''
    const width=Math.min(1550,Math.floor(area.width*.894))
    const height=Math.min(Math.floor(area.height*.877),Math.round(width*9/16))
    const w=new BrowserWindow({
      width,height,useContentSize:true,minWidth:Math.min(660,width),minHeight:Math.min(450,height),
      title:'大肥鱼的家',show:false,acceptFirstMouse:true,autoHideMenuBar:true,backgroundColor:'#efe3d2',
      webPreferences:{
        sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,spellcheck:false,
        preload:path.join(dir,'loft-preload.cjs'),partition:'persist:pet-loft-local',
      },
    })
    current=w
    const wc=w.webContents
    let attempts=0,watchdog=null
    const arm=()=>{
      clearTimeout(watchdog)
      watchdog=setTimeout(()=>{if(owns(w)&&!ready&&!w.isDestroyed())startClassic()},30000)
      watchdog.unref?.()
    }
    function recover(){
      if(!owns(w)||w.isDestroyed()||classic)return
      ready=false;onLost()
      if(++attempts>1){startClassic();return}
      arm()
      setTimeout(()=>{if(owns(w)&&!w.isDestroyed())w.loadFile(file).catch(recover)},280).unref?.()
    }
    w.on('closed',()=>{
      clearTimeout(watchdog)
      if(!owns(w))return
      current=null;ready=false;pending=[]
      onExit(w,classic)
    })
    try{
      wc.setWindowOpenHandler(()=>({action:'deny'}))
      wc.on('will-navigate',event=>event.preventDefault())
      wc.on('will-attach-webview',event=>event.preventDefault())
      wc.on('context-menu',event=>event.preventDefault())
      wc.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false))
      wc.session.setPermissionCheckHandler(()=>false)
      wc.on('did-start-loading',()=>{
        if(ready&&owns(w)){ready=false;onLost();arm()}
      })
      wc.on('render-process-gone',recover)
      w.once('ready-to-show',()=>{if(owns(w)&&!w.isDestroyed())w.show()})
      arm()
      w.loadFile(file).then(()=>{
        if(owns(w)&&!w.isDestroyed()&&!w.isVisible())w.show()
      }).catch(recover)
    }catch{
      clearTimeout(watchdog);current=null;w.destroy()
      throw new Error('3D 小屋初始化失败')
    }
    return w
  }
  return {open,active,owns,send,isReady:()=>active()&&ready}
}
module.exports={installLoft}
