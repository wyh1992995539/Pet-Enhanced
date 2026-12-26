import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { dirname, join } from 'node:path'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import pet from '../index.mjs'
import { desktopPid, desktopSession, petChildEnv } from '../desktop-session.mjs'

test('桌宠子进程环境不继承余额密钥，Windows 变量名忽略大小写', () => {
  const source = { PATH: 'fixture', DeepSeek_Api_Key: 'fake', DEEPSEEK_API_KEY: 'fake' }
  assert.deepEqual(petChildEnv(source), { PATH: 'fixture' })
  assert.equal(source.DEEPSEEK_API_KEY, 'fake')
})

const desktop = { pid: 42, session: '42-123' }
const dir = fileURLToPath(new URL('../', import.meta.url))
const electron = process.platform === 'win32' ? 'electron.exe'
  : process.platform === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : 'electron'

async function until(check) {
  const deadline = Date.now() + 3000
  while (!check()) {
    if (Date.now() > deadline) assert.fail('超时，等待 ' + check)
    await delay(10)
  }
}

// 真正生成客户端、读写临时状态和本机端口。所有进程操作都由假进程表接收。
function fixture(t) {
  const data = mkdtempSync(join(tmpdir(), 'pet-enhanced-'))
  const path = (...parts) => join(data, ...parts)
  const read = name => JSON.parse(readFileSync(path(name), 'utf8'))
  const save = (name, json) => writeFileSync(path(name), JSON.stringify(json))
  const live = new Map()
  const launched = []
  const cleanups = []
  let longPoll = false
  const dispose = () => { for (const clean of cleanups.splice(0).reverse()) clean() }
  t.after(() => {
    dispose()
    rmSync(data, { recursive: true, force: true })
  })
  function load({ owner = desktop, remote = '', grace = 0, balanceKey, balanceRequest } = {}) {
    dispose()
    const hooks = {
      desktop: owner, startupGraceMs: grace, balanceKey, balanceRequest,
      probePid: pid => live.has(pid),
      kill(pid) {
        const child = live.get(pid)
        assert.ok(child)
        live.delete(pid)
        queueMicrotask(() => child.emit('exit', null, 'SIGTERM'))
      },
      spawn(cmd, args, opts) {
        const child = Object.assign(new EventEmitter(), { pid: 4100 + launched.length, unref() {} })
        launched.push({ cmd, args, opts, child })
        live.set(child.pid, child)
        return child
      },
    }
    const api = {
      dir, id: 'pet', version: '1.3.4', dataDir: path, __petTestHooks: hooks,
      config: () => ({}), settings: () => ({ ...pet.defaults, publicBaseUrl: remote }),
      onDispose: fn => cleanups.push(fn), every: () => () => {}, route() {},
      has: () => false, use: () => null,
      log: { info() {}, warn() {}, debug() {}, error() {} },
      core: { http: {
        query(req) {
          const query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams)
          if (query.wait) longPoll = true
          return query
        },
        send(res, status, json) { res.writeHead(status); res.end(JSON.stringify(json)) },
      } },
    }
    return pet.setup(api)
  }
  function prepare() {
    const mod = load({ owner: null })
    assert.ok(mod.installClient().ok)
    const exe = path('app', 'node_modules', 'electron', 'dist', electron)
    mkdirSync(dirname(exe), { recursive: true })
    writeFileSync(exe, 'inert executable placeholder')
    dispose()
  }
  return { load, launched, live, path, read, save, prepare, dispose, polling: () => longPoll }
}

test('只识别 Windows DSH 宿主，插件子进程使用桌面主进程 PID', async () => {
  const runtime = { platform: 'win32', execPath: 'X:\\DSH\\DeepSeek Harness.exe', pid: 50, ppid: 42 }
  assert.equal(desktopPid(runtime), 42)
  assert.equal(desktopPid({ ...runtime, type: 'browser' }), 50)
  for (const override of [{ execPath: 'node.exe' }, { platform: 'linux' }, { ppid: 0 }]) {
    assert.equal(desktopPid({ ...runtime, ...override }), null)
  }
  const id = await desktopSession(42, (cmd, args, opts, done) => {
    assert.ok(!Object.keys(opts.env).some(k => /^deepseek_api_key$/i.test(k)))
    assert.ok(opts.windowsHide)
    assert.match(args.at(-1), /Get-Process -Id 42 /)
    done(null, '123\r\n')
  })
  assert.deepEqual(id, desktop)
  assert.equal((await desktopSession(42, (c, a, o, done) => done(new Error()))).session, '42-0')
  assert.throws(() => desktopSession('42'), TypeError)
})

test('独立端口只允许带桌宠令牌的本地余额查询，轮询状态不触发查询', async t => {
  const f = fixture(t)
  const balanceKey = 'sk-balance-local-fixture'
  let calls = 0
  const mod = f.load({ balanceKey, balanceRequest: async (url, options) => {
    calls++
    assert.equal(url, 'https://api.deepseek.com/user/balance')
    assert.equal(options.headers.Authorization, 'Bearer ' + balanceKey)
    return Response.json({ is_available: true, balance_infos: [
      { currency: 'CNY', total_balance: '6.00', topped_up_balance: '4.00', granted_balance: '2.00' },
    ] })
  } })
  await until(() => mod.portReady())
  const host = f.read('host.json')
  assert.ok(!JSON.stringify(host).includes(balanceKey))
  const url = host.baseUrl + host.api
  const headers = { 'x-pet-token': host.token }
  const status = await (await fetch(url + '/status', { headers })).json()
  assert.equal(status.balanceConfigured, true)
  assert.ok(!JSON.stringify(status).includes(balanceKey))
  assert.equal((await fetch(url + '/balance')).status, 401)
  assert.equal((await fetch(url + '/balance', { headers: { ...headers, origin: 'https://example.invalid' } })).status, 403)
  assert.equal((await fetch(url + '/balance', { method: 'POST', headers })).status, 405)
  assert.equal(calls, 0)
  for (const path of ['/balance', '/ext/pet/balance']) {
    const result = await fetch(url + path, { headers })
    assert.equal(result.status, 200)
    assert.equal(result.headers.get('cache-control'), 'no-store')
    const data = await result.json()
    assert.equal(data.balance, '6.00')
    assert.ok(!JSON.stringify(data).includes(balanceKey))
  }
  assert.equal(calls, 1)
})

test('自动和手动启动共用一个入口，停止会清掉旧心跳，热重载保留本次停止', async t => {
  const f = fixture(t)
  f.prepare()
  const mod = f.load()
  await until(() => mod.status().pid === 4100)
  assert.equal(f.read('process.json').session, desktop.session)
  const host = f.read('host.json')
  const url = host.baseUrl + host.api + '/events?client=pet-test'
  const headers = { 'x-pet-token': host.token }
  const response = await fetch(url, { headers })
  const { cursor } = await response.json()
  assert.ok(mod.online().online)
  const waiting = fetch(url + '&since=' + cursor + '&wait=5000', { headers })
  await until(f.polling)
  assert.ok((await mod.launch()).alreadyRunning)
  assert.equal(f.launched.length, 1)
  assert.ok(mod.stop().ok)
  await (await waiting).json()
  assert.equal(mod.online().online, false)
  assert.equal(f.read('pet-stopped.json').session, desktop.session)
  const fresh = f.load()
  await until(() => fresh.portReady())
  assert.equal(f.launched.length, 1)
  const [a, b] = await Promise.all([fresh.launch(), fresh.launch()])
  assert.ok(a.ok && b.ok)
  assert.equal(a.pid, b.pid)
  assert.equal(f.launched.length, 2)
  for (const call of f.launched) {
    assert.deepEqual(call.args, ['main.js'])
    assert.equal(call.opts.env.AURABOT_PET_DESKTOP_PID, '42')
    assert.equal(call.opts.env.AURABOT_PET_SESSION, desktop.session)
    assert.equal(call.opts.env.AURABOT_PET_HOST, undefined)
    assert.equal(call.opts.env.ELECTRON_RUN_AS_NODE, undefined)
    assert.ok(!Object.keys(call.opts.env).some(k => /^deepseek_api_key$/i.test(k)))
  }
  assert.ok(fresh.stop().ok)
  const next = f.load({ owner: { ...desktop, session: '42-456' } })
  await until(() => next.status().pid === 4102)
  assert.equal(f.read('process.json').session, '42-456')
})

test('关闭自启仍能手动开启，热重载不关闭或重复启动已经运行的桌宠', async t => {
  const f = fixture(t)
  f.prepare()
  f.save('pet-enhanced.json', { autoStart: false })
  const mod = f.load()
  await until(() => mod.portReady())
  assert.equal(f.launched.length, 0)
  assert.ok((await mod.launch()).ok)
  assert.equal(f.launched[0].opts.env.AURABOT_PET_SESSION, desktop.session)
  f.save('pet-enhanced.json', { autoStart: true })
  const next = f.load()
  await until(() => next.portReady())
  assert.equal(next.status().pid, 4100)
  assert.equal(f.live.size, 1)
  assert.equal(f.launched.length, 1)
  assert.ok(next.stop().ok)
  assert.equal(f.live.size, 0)
})

test('启动检查期间点停止可以取消，旧计时器不会把进程写回', async t => {
  const f = fixture(t)
  f.prepare()
  const mod = f.load({ grace: 100 })
  await until(() => f.launched.length === 1)
  assert.ok(mod.stop().ok)
  await delay(140)
  assert.equal(f.live.size, 0)
  assert.equal(existsSync(f.path('process.json')), false)
  assert.equal(mod.status().pid, null)
})

test('重载后从托盘退出再从面板启动，旧心跳不能挡住手动启动', async t => {
  const f = fixture(t)
  f.prepare()
  const first = f.load()
  await until(() => first.status().pid === 4100)
  const mod = f.load()
  await until(() => mod.portReady())
  const host = f.read('host.json')
  const headers = { 'x-pet-token': host.token }
  await (await fetch(host.baseUrl + host.api + '/events?client=old', { headers })).json()
  assert.equal(mod.status().online, true)
  f.save('pet-stopped.json', { session: desktop.session })
  f.live.delete(4100)
  f.launched[0].child.emit('exit', 0)
  const started = await mod.launch()
  assert.equal(started.pid, 4101)
  assert.equal(f.launched.length, 2)
  assert.equal(mod.status().online, false)
})

test('用户在启动请求等待桌面会话时立刻停止，稍后不会冒出窗口', async t => {
  const f = fixture(t)
  f.prepare()
  const mod = f.load()
  const pending = mod.launch()
  assert.equal(mod.stop().ok, true)
  assert.equal((await pending).ok, false)
  await until(() => mod.portReady())
  assert.equal(f.read('pet-stopped.json').session, desktop.session)
  assert.equal(f.launched.length, 0)
})

test('缺少依赖、远端直连或用户改过客户端时跳过自动启动', async t => {
  const f = fixture(t)
  const empty = f.load()
  await until(() => empty.portReady())
  assert.equal(existsSync(f.path('app', 'main.js')), false)
  f.prepare()
  const remote = f.load({ remote: 'https://example.org' })
  assert.ok(remote.status().remoteClient)
  assert.equal(f.read('host.json').baseUrl, 'https://example.org')
  writeFileSync(f.path('app', 'main.js'), '// edited client')
  const edited = f.load()
  await until(() => edited.portReady())
  assert.equal(readFileSync(f.path('app', 'main.js'), 'utf8'), '// edited client')
  assert.equal(f.launched.length, 0)
})
