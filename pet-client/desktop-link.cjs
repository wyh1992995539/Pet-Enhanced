// 这三个文件都在 modules-data/pet/，重新生成 app/ 不会改掉启动偏好。
// 宿主也用本文件读写状态。仅在 Electron 主进程显式调用时才消费环境变量。
const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

function readAutoStart(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'pet-enhanced.json'), 'utf8'))?.autoStart === true
  } catch (error) {
    // 首次安装默认开启。配置损坏或读不到时，不在用户不知情的情况下启动。
    return error.code === 'ENOENT'
  }
}

function writeState(file, state) {
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    fs.writeFileSync(temp, JSON.stringify(state) + '\n', { flag: 'wx', mode: 0o600 })
    fs.renameSync(temp, file)
  } catch (error) {
    try { fs.unlinkSync(temp) } catch {}
    throw error
  }
}

function markStopped(dir, session) {
  writeState(path.join(dir, 'pet-stopped.json'), { session })
}

function takeDesktopLink(proc, dir) {
  const { AURABOT_PET_DESKTOP_PID: rawPid, AURABOT_PET_SESSION: session } = proc.env
  delete proc.env.AURABOT_PET_DESKTOP_PID
  delete proc.env.AURABOT_PET_SESSION
  const desktopPid = Number(rawPid)
  if (proc.env.AURABOT_PET_HOST || !/^[1-9]\d{0,9}$/.test(rawPid || '') ||
      desktopPid > 0x7fffffff || desktopPid === proc.pid ||
      !/^[A-Za-z0-9_-]{1,80}$/.test(session || '')) return null
  return {
    // 信号 0 只探测 DSH 主进程，不依赖窗口是否可见，也不依赖插件连接。
    isAlive() {
      try { proc.kill(desktopPid, 0); return true }
      catch (error) { return error.code !== 'ESRCH' }
    },
    autoStart: () => readAutoStart(dir),
    setAutoStart: (enabled) => writeState(path.join(dir, 'pet-enhanced.json'), { autoStart: enabled }),
    markStopped: () => markStopped(dir, session),
    clearProcess() {
      const file = path.join(dir, 'process.json')
      try {
        const current = JSON.parse(fs.readFileSync(file, 'utf8'))
        if (current?.pid === proc.pid && current.desktopPid === desktopPid && current.session === session) {
          fs.unlinkSync(file)
        }
      } catch {} // 宿主可能已经清理了记录。
    },
  }
}

module.exports = { readAutoStart, markStopped, takeDesktopLink }
