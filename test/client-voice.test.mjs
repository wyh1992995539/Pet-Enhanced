import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { setImmediate as flush } from 'node:timers/promises'

const main = new URL('../pet-client/main.js', import.meta.url)
const require = createRequire(main)
const run = new Function('require', '__dirname', 'process', 'Date', 'fetch', 'setTimeout', 'clearTimeout', 'setInterval',
  readFileSync(main, 'utf8') + '\nreturn { config: updateVoiceConfig, menu: voiceMenuItems, canUseMic }')

function fixture(t, dir = mkdtempSync(join(tmpdir(), 'pet-voice-'))) {
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const host = join(dir, 'host.json')
  writeFileSync(host, JSON.stringify({ baseUrl: 'http://127.0.0.1:10000', token: 'a'.repeat(32) }))
  const proc = Object.assign(new EventEmitter(), { env: { AURABOT_PET_HOST: host } })
  const app = Object.assign(new EventEmitter(), { requestSingleInstanceLock: () => true, whenReady: () => new Promise(() => {}) })
  const ipcMain = Object.assign(new EventEmitter(), { handle(key, fn) { this[key] = fn } })
  const keys = new Map()
  const globalShortcut = {
    register(key, fn) { keys.set(key, fn); return true },
    unregister(key) { keys.delete(key) }, unregisterAll() { keys.clear() },
  }
  const windows = []
  class BrowserWindow extends EventEmitter {
    webContents = Object.assign(new EventEmitter(), {
      executeJavaScript: async js => this.scripts.push(js),
    })
    scripts = []
    constructor(opts) { super(); assert.equal(opts.show, false); windows.push(this) }
    isDestroyed() { return !!this.closed }
    destroy() { this.closed = true; this.emit('closed') }
    loadFile() { return new Promise(resolve => { this.ready = resolve }) }
    send(key, val) { ipcMain.emit('voice:' + key, { sender: this.webContents }, val) }
    request(path = '/voice/talk/config', id = 1) {
      return ipcMain['voice:request']({ sender: this.webContents }, { path, requestId: id })
    }
  }
  const electron = { ipcMain, app, BrowserWindow, globalShortcut }
  let now = 100_000, guard
  const requests = []
  const fetch = async (url, opts) => {
    requests.push({ url, ...opts })
    if (opts.method === 'GET') return { ok: true, json: async () => ({ ok: true, asrReady: true }) }
    return new Promise((_, reject) => opts.signal.addEventListener('abort', () => reject(opts.signal.reason)))
  }
  const methods = run(name => name === 'electron' ? electron : require(name), dir, proc,
    class extends Date { static now() { return now } }, fetch,
    fn => (guard = fn), () => { guard = null }, () => ({}))
  methods.config({})
  return { ...methods, dir, keys, windows, requests, app, timeout: () => guard(),
    press(ms = 400) { now += ms; keys.get('Alt+Space')() },
    click(label) { methods.menu().find(x => x.label === label).click() } }
}

test('右键关对讲，配置轮询、换键和重启都不再注册，重新开启只待命', t => {
  const c = fixture(t)
  const auto = join(c.dir, 'pet-enhanced.json')
  writeFileSync(auto, '{"autoStart":false}')
  c.click('关闭语音对讲')
  c.config({ voiceTalk: { enabled: true, hotkey: 'Ctrl+Shift+J' } })
  assert.equal(c.keys.size, 0)
  const next = fixture(t, c.dir)
  assert.equal(next.keys.size, 0)
  next.click('开启语音对讲')
  assert.deepEqual([...next.keys.keys()], ['Alt+Space'])
  assert.equal(next.windows.length, 0)
  assert.equal(readFileSync(auto, 'utf8'), '{"autoStart":false}')
})

test('空热键、服务端关闭或损坏的本地偏好都不注册', t => {
  const c = fixture(t)
  for (const cfg of [{ voiceHotkey: '' }, { voiceTalk: { hotkey: ' ' } }, { voiceTalk: { enabled: false } }]) {
    c.config(cfg)
    assert.equal(c.keys.size, 0)
    assert.equal(c.menu()[0].enabled, false)
    c.config({})
  }
  writeFileSync(join(c.dir, 'pet-voice.json'), 'invalid')
  assert.equal(fixture(t, c.dir).keys.size, 0)
})

test('冷启动按一次即可启动预检，只有预检成功的本轮录音窗能取麦', async t => {
  const c = fixture(t)
  c.press()
  c.press(80)
  const w = c.windows[0]
  assert.deepEqual(w.scripts, [])
  w.ready()
  await flush()
  assert.equal(w.scripts.length, 1)
  assert.match(w.scripts[0], /__voiceCfg.*__voiceToggle/)
  const mic = () => c.canUseMic(w.webContents, 'media', { mediaTypes: ['audio'] })
  assert.equal(mic(), false)
  assert.equal((await w.request('/voice/talk')).ok, false)
  assert.equal((await w.request()).ok, true)
  assert.equal(mic(), true)
  assert.equal(c.canUseMic({}, 'media'), false)
  assert.equal(c.canUseMic(w.webContents, 'media', { mediaTypes: ['video', 'audio'] }), false)
  assert.equal(c.canUseMic(w.webContents, 'media', { mediaType: 'video' }), false)
  w.send('state', 'listening')
  c.press()
  assert.equal(mic(), false)
  assert.equal(w.scripts.length, 2)
  w.send('state', 'thinking')
  const pending = w.request('/voice/talk', 2)
  assert.equal(c.requests.length, 2)
  w.send('cancel', 1)
  assert.equal(c.requests[1].signal.aborted, false)
  c.click('关闭语音对讲')
  assert.equal(c.requests[1].signal.aborted, true)
  assert.equal((await pending).ok, false)
  assert.equal(w.isDestroyed(), true)
  assert.equal(c.keys.size, 0)
})

test('取消加载后迟到的回调、IPC 和窗口退出不会影响新一轮', async t => {
  const c = fixture(t)
  c.press()
  const old = c.windows[0]
  c.click('取消本次对讲')
  c.press()
  const w = c.windows[1]
  old.ready()
  old.send('done')
  w.ready()
  await flush()
  assert.deepEqual(old.scripts, [])
  assert.equal((await old.request()).ok, false)
  assert.equal(w.scripts.length, 1)
  await w.request()
  w.send('state', 'listening')
  c.config({ voiceHotkey: '' })
  assert.equal(c.keys.size, 0)
  assert.equal(w.isDestroyed(), true)
  assert.equal(c.requests.length, 1)
})

for (const mode of ['timeout', 'quit', 'hotkey', 'crash']) {
  test('对讲异常或中断后释放隐藏窗和麦克风 ' + mode, async t => {
    const c = fixture(t)
    c.press()
    const w = c.windows[0]
    w.ready()
    await flush()
    await w.request()
    if (mode === 'timeout') c.timeout()
    if (mode === 'quit') c.app.emit('will-quit')
    if (mode === 'hotkey') c.press()
    if (mode === 'crash') w.webContents.emit('render-process-gone')
    assert.equal(w.isDestroyed(), true)
    assert.equal(c.canUseMic(w.webContents, 'media'), false)
    assert.equal(c.requests.length, 1)
  })
}
