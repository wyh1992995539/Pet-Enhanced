import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readAutoStart, takeDesktopLink } from '../pet-client/desktop-link.cjs'

const main = new URL('../pet-client/main.js', import.meta.url)
const require = createRequire(main)
const run = new Function('require', '__dirname', 'process', 'setInterval', 'clearInterval',
  'setTimeout', 'clearTimeout', 'fetch', readFileSync(main, 'utf8'))
const linked = { AURABOT_PET_DESKTOP_PID: '42', AURABOT_PET_SESSION: '42-123' }
const record = { pid: 88, desktopPid: 42, session: '42-123', startedAt: 1234 }
const switchItem = items => items.find(i => i.label === '随 DSH 自动启动')
const quitItem = items => items.find(i => i.label === '退出桌宠')

// 用假的 Electron 和定时器运行真实菜单回调，不创建桌面窗口、调用系统命令或联网。
function client(t, { env = linked, primary = true, ownerError } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'pet-client-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const state = { dir, quits: 0, ownerError, probes: [] }
  const proc = Object.assign(new EventEmitter(), {
    pid: record.pid, env: { ...env },
    kill(pid, signal) {
      state.probes.push([pid, signal])
      if (state.ownerError) throw Object.assign(new Error(), { code: state.ownerError })
    },
  })
  const app = Object.assign(new EventEmitter(), {
    requestSingleInstanceLock: () => primary,
    quit() { state.quits++; app.emit('will-quit') },
    whenReady: () => ({ then: start => start() }),
  })
  const ipcMain = Object.assign(new EventEmitter(), { handle() {} })
  const electron = {
    app, ipcMain,
    BrowserWindow: class extends EventEmitter {
      webContents = new EventEmitter()
      isDestroyed() { return false }
      setAlwaysOnTop() {}
      setIgnoreMouseEvents() {}
      loadFile() {}
    },
    Tray: class {
      isDestroyed() { return false }
      setToolTip() {}
      setContextMenu(menu) { state.tray = menu.items }
    },
    Menu: { buildFromTemplate: items => ({ items, popup() { state.menu = items } }) },
    nativeImage: { createFromBuffer() {} },
    session: { defaultSession: { setPermissionRequestHandler() {}, setPermissionCheckHandler() {} } },
  }
  const load = name => {
    if (name === 'electron') return electron
    if (name === 'node:child_process') return {}
    if (name.startsWith('./') || name === 'node:fs' || name === 'node:path') return require(name)
    throw new Error('Unexpected dependency ' + name)
  }
  const schedule = (fn, ms) => {
    if (ms === 1000) state.tick = fn
    return { fn, unref() {} }
  }
  const cancel = timer => { if (timer?.fn === state.tick) state.tick = undefined }
  run(load, join(dir, 'app'), proc, schedule, cancel, () => {}, () => {}, undefined)
  assert.equal(proc.env.AURABOT_PET_DESKTOP_PID, undefined)
  assert.equal(proc.env.AURABOT_PET_SESSION, undefined)
  state.context = () => { ipcMain.emit('pet:menu'); return state.menu }
  state.closeWindows = () => app.emit('window-all-closed')
  return state
}

test('右键和托盘共享自启偏好，更改只影响下次启动', t => {
  const c = client(t)
  const item = switchItem(c.context())
  assert.equal(item.type, 'checkbox')
  assert.equal(item.checked, true)
  item.click({ checked: false })
  assert.equal(switchItem(c.tray).checked, false)
  assert.equal(readAutoStart(c.dir), false)
  switchItem(c.tray).click({ checked: true })
  assert.equal(switchItem(c.context()).checked, true)
  assert.equal(readAutoStart(c.dir), true)
  assert.deepEqual(readdirSync(c.dir), ['pet-enhanced.json'])
  assert.equal(c.quits, 0)
})

test('配置损坏或保存失败不误开启自启', t => {
  const c = client(t)
  const file = join(c.dir, 'pet-enhanced.json')
  writeFileSync(file, '{')
  assert.equal(readAutoStart(c.dir), false)
  rmSync(file)
  mkdirSync(file)
  const item = switchItem(c.context())
  item.checked = true
  item.click(item)
  assert.equal(item.checked, false)
  assert.equal(switchItem(c.tray).checked, false)
  assert.deepEqual(readdirSync(c.dir), ['pet-enhanced.json'])
})

test('DSH 窗口收起和探测暂时失败均不触发退出，主进程消失时清理并退出', t => {
  const c = client(t)
  writeFileSync(join(c.dir, 'process.json'), JSON.stringify(record))
  c.closeWindows()
  c.ownerError = 'EPERM'
  c.tick()
  assert.equal(c.quits, 0)
  c.ownerError = 'ESRCH'
  c.tick()
  assert.deepEqual(c.probes, [[42, 0], [42, 0], [42, 0]])
  assert.equal(c.quits, 1)
  assert.equal(c.tick, undefined)
  assert.deepEqual(readdirSync(c.dir), [])
})

test('两处菜单的退出都记录当前会话，旧实例不删除其他进程或会话记录', t => {
  for (const replacement of [{ pid: 89 }, { session: '42-456' }, { desktopPid: 43 }]) {
    const c = client(t)
    const file = join(c.dir, 'process.json')
    writeFileSync(file, JSON.stringify({ ...record, ...replacement }))
    quitItem(replacement.pid ? c.context() : c.tray).click()
    assert.equal(c.quits, 1)
    assert.equal(existsSync(file), true)
    assert.deepEqual(JSON.parse(readFileSync(join(c.dir, 'pet-stopped.json'))), { session: '42-123' })
  }
})

test('次实例和已失效的 DSH 启动请求不留菜单、定时器或停止标记', t => {
  for (const opts of [{ primary: false }, { ownerError: 'ESRCH' }]) {
    const c = client(t, opts)
    assert.equal(c.quits, 1)
    assert.equal(c.tray, undefined)
    assert.equal(c.tick, undefined)
    assert.deepEqual(readdirSync(c.dir), [])
  }
})

test('独立或自定义主机模式不接管 DSH，不接受无效进程号或会话', t => {
  for (const env of [{}, { ...linked, AURABOT_PET_HOST: 'unused' }]) {
    const c = client(t, { env })
    assert.equal(switchItem(c.context()), undefined)
    assert.equal(switchItem(c.tray), undefined)
    quitItem(c.tray).click()
    assert.deepEqual(c.probes, [])
    assert.deepEqual(readdirSync(c.dir), [])
  }
  for (const pid of ['0', '-1', '88', '1.5', '4294967295']) {
    assert.equal(takeDesktopLink({ pid: 88, env: { ...linked, AURABOT_PET_DESKTOP_PID: pid } }, '.'), null)
  }
  assert.equal(takeDesktopLink({ env: { ...linked, AURABOT_PET_SESSION: '../bad' } }, '.'), null)
})
