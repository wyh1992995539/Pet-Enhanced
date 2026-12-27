'use strict'
const { contextBridge, ipcRenderer } = require('electron')

// 不向网页暴露 IPC 对象、文件系统、主机地址、令牌或任意请求能力。
if(process.isMainFrame)contextBridge.exposeInMainWorld('petLoft', {
  wardrobe:()=>ipcRenderer.invoke('pet:loft:wardrobe'),
  ready:()=>ipcRenderer.send('pet:loft:ready'),
  failure:()=>ipcRenderer.send('pet:loft:failed'),
  leave:outside=>ipcRenderer.send('pet:loft:leave',outside===true),
  classic:()=>ipcRenderer.send('pet:loft:classic'),
  state:here=>ipcRenderer.send('pet:loft:state',here),
  draft:text=>ipcRenderer.send('pet:loft:draft',text),
  voice:cancel=>ipcRenderer.invoke('pet:loft:voice',cancel===true),
  history:()=>ipcRenderer.invoke('pet:loft:history'),
  send:(text,here)=>ipcRenderer.invoke('pet:loft:send',text,here),
  observe:listener=>{
    const receive=(_event,message)=>listener(message)
    ipcRenderer.on('pet:loft:message',receive)
    return ()=>ipcRenderer.removeListener('pet:loft:message',receive)
  },
})
