import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {pathToFileURL,fileURLToPath} from 'node:url'
import loft from '../pet-client/loft-window.cjs'

const dir=fileURLToPath(new URL('../pet-client/',import.meta.url))
const view={width:1440,height:920}
const snapshot={floor:1,state:'drink',night:false}
function harness(opts={}){
  const ipcMain=new EventEmitter()
  const handlers=new Map(),calls=[],sent=[],replies=[],history=[],notes=[],drafts=[]
  const access={local:true,enabled:true,focus:false,voice:false,keyword:'收起对话'}
  ipcMain.handle=(name,fn)=>handlers.set(name,fn)
  class Window extends EventEmitter{
    constructor(options){
      super();this.options=options
      this.webContents=Object.assign(new EventEmitter(),{
        session:{setPermissionCheckHandler(fn){this.check=fn},setPermissionRequestHandler(fn){this.permit=fn}},
        setWindowOpenHandler(fn){this.spawn=fn},
        send(channel,data){sent.push([channel,data])},
      })
    }
    async loadFile(file){this.webContents.mainFrame={url:pathToFileURL(file).href}}
    show(){this.visible=true}
    focus(){}
    isVisible(){return !!this.visible}
    close(){this.closed=true;this.emit('closed')}
    isDestroyed(){return !!this.closed}
    destroy(){this.close()}
  }
  const api={
    async get(route){calls.push(route);return {ok:true,items:history}},
    post(route,data){calls.push({route,data})},
    async postAwait(route,data){calls.push({route,data});return {ok:true,text:'嗯',messageId:'p1'}},
    ...opts.api,
  }
  const shell=loft.installLoft({BrowserWindow:Window,ipcMain,dir,api,getAccess:()=>access,
    onReady:()=>notes.push('ready'),onLost:()=>notes.push('lost'),onLeave:out=>notes.push(out),
    onBusy:opts.onBusy||(()=>true),onReply:item=>replies.push(item),onVoice:opts.onVoice,
    onDraft:text=>drafts.push(text),onDismiss:()=>notes.push('dismiss'),
    onExit:(_,classic)=>notes.push(classic?'classic':'exit')})
  const win=shell.open(view)
  function origin(w=win){return {sender:w.webContents,senderFrame:w.webContents.mainFrame}}
  function send(e,k,...args){ipcMain.emit('pet:loft:'+k,e,...args)}
  function invoke(e,k,...args){return handlers.get('pet:loft:'+k)(e,...args)}
  return {win,shell,send,invoke,origin,access,api,calls,sent,replies,history,notes,drafts}
}
test('小屋只接收当前窗口主文档发来的请求，嵌套帧、其他来源和已关闭的窗口均被拒绝',async()=>{
  const q=harness(),p=q.win.webContents,e=q.origin()
  assert.deepEqual(p.spawn(),{action:'deny'})
  assert.equal(p.session.check(),false)
  p.session.permit(null,'media',x=>assert.equal(x,false))
  assert.equal(q.shell.open(view),q.win)
  const check=async o=>{
    q.send(o,'ready');q.send(o,'classic');q.send(o,'leave',true);q.send(o,'draft','草稿')
    q.send(o,'state',snapshot)
    assert.equal(await q.invoke(o,'wardrobe','host.json'),null)
    assert.equal((await q.invoke(o,'history')).ok,false)
    assert.equal((await q.invoke(o,'send','你好',snapshot)).ok,false)
  }
  await check({...e,sender:{}})
  await check({...e,senderFrame:{url:e.senderFrame.url}})
  q.send(e,'ready');assert.equal(q.shell.isReady(),true)
  const url=p.mainFrame.url
  p.mainFrame.url=url+'?next';await check(e)
  p.mainFrame.url=url
  assert.deepEqual(q.notes,['ready'])
  q.win.close();const w=q.shell.open(view)
  q.send(q.origin(w),'ready')
  await check(e)
  assert.deepEqual(q.notes,['ready','exit','ready'])
  assert.equal(q.calls.length+q.drafts.length,0)
  w.close()
})
test('个人造型只能在本机小屋就绪前取用，远程及已就绪窗口不能反复加载',async()=>{
  const q=harness(),e=q.origin()
  q.access.local=false
  assert.equal(await q.invoke(e,'wardrobe','../host.json'),null)
  q.access.local=true
  q.send(e,'ready')
  assert.equal(await q.invoke(e,'wardrobe'),null)
  assert.equal(q.calls.length,0)
  assert.equal(q.replies.length,0)
  q.win.close()
})
test('上报去重并丢弃外来字段，回顾只返回最后 50 条对话及白名单字段',async()=>{
  const q=harness(),e=q.origin()
  q.send(e,'ready')
  for(const data of [snapshot,{...snapshot,other:'不应转交'},null,{}, {state:'test',floor:1}])q.send(e,'state',data)
  assert.deepEqual(q.calls,[{route:'/house/state',data:snapshot}])
  q.send(e,'draft','鲸'.repeat(560))
  assert.equal(q.drafts[0].length,500)
  for(let i=0;i<61;i++)q.history.push({role:'user',text:String(i),messageId:'id'+i,internal:'本地'})
  const d=await q.invoke(e,'history')
  assert.equal(d.items.length,50)
  assert.deepEqual(d.items[0],{role:'user',text:'11',messageId:'id11'})
  q.win.close()
})
test('专注、语音、回环及对话开关受原桌宠限制，关闭词不调用模型',async()=>{
  const q=harness(),e=q.origin()
  q.send(e,'ready')
  for(const [field,value,reason] of [['voice',true,'voice'],['local',false,'disconnected'],['focus',true,'focus'],['enabled',false,'disabled']]){
    q.access[field]=value
    assert.equal((await q.invoke(e,'send','去喝茶',snapshot)).reason,reason)
    q.access[field]=!value
  }
  assert.ok((await q.invoke(e,'send','收起对话',snapshot)).closed)
  assert.equal(q.notes.at(-1),'dismiss')
  assert.equal(q.calls.length,0);assert.equal(q.sent.length,0)
  q.win.close()
})

test('语音入口仅限当前回环小屋，动作快照不把剩余安排写进长期房间状态',async()=>{
  const voice=[]
  const q=harness({onVoice:cancel=>{voice.push(cancel);return {ok:true}}}),e=q.origin()
  assert.equal((await q.invoke(e,'voice')).ok,false)
  q.send(e,'ready')
  assert.equal((await q.invoke({...e,senderFrame:{}},'voice')).ok,false)
  q.access.local=false
  assert.equal((await q.invoke(e,'voice')).ok,false)
  q.access.local=true;q.access.focus=true
  assert.equal((await q.invoke(e,'voice')).ok,false)
  q.access.focus=false
  q.send(e,'state',{...snapshot,stamp:3,remaining:[{key:'dine',junk:'private'}]})
  q.send(e,'state',{...snapshot,stamp:4,remaining:[{key:'sleep'}]})
  assert.deepEqual(q.shell.snapshot(),{house:{...snapshot,remaining:[{key:'sleep'}],paused:false},stamp:4})
  assert.deepEqual(q.calls,[{route:'/house/state',data:snapshot}])
  assert.equal((await q.invoke(e,'voice')).ok,true)
  q.access.voice=true
  await q.invoke(e,'voice',true)
  assert.deepEqual(voice,[false,true])
  q.win.close()
  assert.equal(q.shell.snapshot(),null)
  assert.equal((await q.invoke(e,'voice')).ok,false)
})
test('提交确认中切换专注时取消本次发送，恢复后可继续发送',async()=>{
  let change=true
  const q=harness({onBusy:()=>{q.access.focus=change;return true}}),e=q.origin()
  q.send(e,'ready')
  assert.equal((await q.invoke(e,'send','去吃饭',snapshot)).reason,'focus')
  assert.equal(q.calls.length,0)
  change=q.access.focus=false
  assert.ok((await q.invoke(e,'send','去吃饭',snapshot)).ok)
  assert.equal(q.calls.length,1)
  q.win.close()
})
test('接单在先，模型回复在后，并发请求只接受一条，离开小屋后迟到回复交给桌面端',async()=>{
  let resolve
  const q=harness({api:{postAwait:async()=>new Promise(done=>{resolve=done})}}),e=q.origin()
  q.send(e,'ready')
  const first=q.invoke(e,'send','去吃饭',snapshot)
  await Promise.resolve()
  assert.deepEqual(q.sent,[['pet:loft:message',{type:'accepted'}]])
  assert.equal((await q.invoke(e,'send','去喝茶',snapshot)).reason,'busy')
  q.win.close()
  resolve({ok:true,text:'好呀',messageId:'p1'})
  assert.equal((await first).ok,false)
  assert.deepEqual(q.replies,[{role:'pet',text:'好呀',messageId:'p1'}])
})

test('关闭对话或切走本机服务后，迟到的模型结果不会进入桌宠或小屋',async()=>{
  for(const mode of ['disabled','reopened','remote']){
    let finish
    const q=harness({api:{postAwait:()=>new Promise(resolve=>{finish=resolve})}}),e=q.origin()
    q.send(e,'ready')
    const pending=q.invoke(e,'send','去看风景',snapshot)
    await Promise.resolve()
    if(mode==='remote')q.access.local=false
    else {
      q.access.enabled=false
      q.shell.send({type:'disabled'})
      q.send(e,'draft','关闭后忽略')
      if(mode==='reopened')q.access.enabled=true
    }
    finish({ok:true,text:'迟到的回复',messageId:'late'})
    assert.equal((await pending).ok,false,mode)
    assert.deepEqual(q.replies,[])
    assert.deepEqual(q.drafts,[])
    q.win.close()
  }
})

test('对话停用后不会重放初始化队列或载入停用前请求的记录',async()=>{
  let finish
  const q=harness({api:{get:()=>new Promise(resolve=>{finish=resolve})}}),e=q.origin()
  q.shell.send({type:'chat',text:'之前的回复'})
  q.shell.send({type:'resume',text:'之前的草稿',open:true})
  q.shell.send({type:'disabled'})
  q.send(e,'ready')
  assert.deepEqual(q.sent,[['pet:loft:message',{type:'disabled'}]])
  const pending=q.invoke(e,'history')
  q.shell.send({type:'disabled'})
  finish({ok:true,items:[{text:'之前的会话'}]})
  assert.equal((await pending).ok,false)
  q.win.close()
})
