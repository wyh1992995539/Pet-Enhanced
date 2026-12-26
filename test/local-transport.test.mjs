import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { createLocalTransport } from '../local-transport.mjs'
import pet from '../index.mjs'

async function ready(readUrl) {
  for (let i = 0; i < 100 && !readUrl(); i++) await delay(10)
  const url = readUrl()
  assert.match(url || '', /^http:\/\/127\.0\.0\.1:\d+$/)
  return url + '/aurabot/api'
}

async function harness(t) {
  const routes = new Map()
  let dispose, remote = false, starts = 0
  const local = createLocalTransport({
    api: {
      route(key, handler) { routes.set(key, handler); return () => routes.delete(key) },
      onDispose(fn) { dispose = fn }, log: { warn: assert.fail },
    },
    enabled: true, publicBase: () => remote, authorize: (v) => v === 'fixture',
    onReady() { starts++ },
  })
  local.start()
  t.after(() => dispose())
  local.start()
  const base = await ready(() => local.baseUrl)
  assert.equal(starts, 1)
  const respond = (req, res) => { assert.ok(local.isLocal(req)); res.end('OK') }
  return { base, local, respond, routes, setRemote() { remote = true }, dispose }
}

const headers = { 'x-pet-token': 'fixture' }
const post = { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: '{}' }

test('本机端口只转发已登记的客户端操作，保留所有原宿主路由', async (t) => {
  const { base, local, respond, routes, setRemote } = await harness(t)
  for (const key of ['/chat', '/whisper', '/voice/talk', '/behavior/icon/act', '/balance', '/config']) local.route(key, respond)
  assert.equal(local.isLocal({}), false)
  for (const key of ['/chat', '/whisper', '/voice/talk', '/behavior/icon/act']) {
    assert.equal(await (await fetch(base + key, post)).text(), 'OK')
  }
  assert.equal((await fetch(base + '/ext/pet/balance', { headers })).status, 200)
  for (const key of ['/launch', '/stop', '/client-package', '/electron-install', '/behavior', '/behavior/icon/restore']) {
    local.route(key, respond)
    assert.equal(routes.get(key), respond)
    assert.equal((await fetch(base + key, post)).status, 404)
  }
  local.route('/events', respond, { access: 'panel' })
  assert.equal((await fetch(base + '/events', { headers })).status, 404)
  assert.equal((await fetch(base + '/config', post)).status, 405)
  assert.equal((await fetch(base + '/chat', { headers })).status, 405)
  assert.equal((await fetch(base + '/chat', { ...post, headers })).status, 415)
  assert.equal((await fetch(base + '/config?token=fixture')).status, 401)
  assert.equal((await fetch(base + '/config', { headers: { 'x-pet-token': 'wrong' } })).status, 401)
  for (const extra of [{ origin: 'https://example.org' }, { 'x-forwarded-host': 'example.org' }, { forwarded: 'for=localhost' }]) {
    assert.equal((await fetch(base + '/config', { headers: { ...headers, ...extra } })).status, 403)
  }
  const code = await new Promise((resolve, reject) => {
    request(base + '/config', { headers: { ...headers, host: 'example.org' } }, (res) => {
      res.resume()
      resolve(res.statusCode)
    }).on('error', reject).end()
  })
  assert.equal(code, 403)
  setRemote()
  assert.equal(local.active, false)
  assert.equal((await fetch(base + '/config', { headers })).status, 403)
})

test('素材、语音与小屋支持带令牌的读取，小屋清单的预检不返回内容', async (t) => {
  const { base, local, respond } = await harness(t)
  for (const key of ['/asset/house/manifest.json', '/asset/default/' + encodeURIComponent('待机.webm'), '/audio/sample.wav']) {
    const unregister = local.route(key, respond)
    assert.equal((await fetch(base + key)).status, 401)
    assert.equal((await fetch(base + key + '?token=fixture')).status, 200)
    assert.equal((await fetch(base + key + '?token=fixture', post)).status, 405)
    unregister()
    assert.equal((await fetch(base + key, { headers })).status, 404)
  }
  const path = '/asset/house/manifest.json'
  local.route(path, respond)
  const opts = { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-pet-token' }
  const preflight = await fetch(base + path, { method: 'OPTIONS', headers: opts })
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-headers'), 'x-pet-token')
  const manifest = await fetch(base + path, { headers: { ...headers, origin: 'null' } })
  assert.equal(manifest.headers.get('access-control-allow-origin'), 'null')
  assert.equal(manifest.status, 200)
  assert.equal((await fetch(base + path, { method: 'OPTIONS', headers: { ...opts, 'access-control-request-method': 'POST' } })).status, 403)
})

test('卸载关闭监听端口和待处理的长轮询，远端或非桌面启动不监听', async (t) => {
  const { base, local, dispose } = await harness(t)
  const started = Promise.withResolvers()
  local.route('/events', () => started.resolve())
  const result = assert.rejects(fetch(base + '/events', { headers, signal: AbortSignal.timeout(2500) }), TypeError)
  await started.promise
  dispose()
  await result
  assert.equal(local.baseUrl, null)
  await assert.rejects(fetch(base + '/events', { headers }), TypeError)
  for (const enabled of [true, false]) {
    const idle = createLocalTransport({ api: { onDispose() {} }, enabled, publicBase: () => enabled ? 'https://example.org' : null })
    idle.start()
    assert.equal(idle.active, false)
    assert.equal(idle.baseUrl, null)
  }
})

test('远端转回本机可延迟启动，端口就绪前卸载不会覆盖新模块的地址', async (t) => {
  let remote = true, callbacks = 0
  const make = () => {
    let dispose
    const local = createLocalTransport({
      api: { onDispose(fn) { dispose = fn }, log: { warn: assert.fail } },
      enabled: true, publicBase: () => remote, onReady() { callbacks++ },
    })
    t.after(dispose)
    local.start()
    assert.equal(local.baseUrl, null)
    return { local, dispose }
  }
  const previous = make()
  const current = make()
  remote = false
  previous.local.start()
  previous.dispose()
  previous.local.start()
  current.local.start()
  await ready(() => current.local.baseUrl)
  assert.equal(previous.local.baseUrl, null)
  assert.equal(callbacks, 1)
})

test('模块集成：随机本机端口保持独立，认证、事件、对话框和小屋上报走原处理器', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'pet-local-'))
  const cleanups = []
  t.after(() => {
    for (const clean of cleanups.reverse()) clean()
    rmSync(dir, { recursive: true, force: true })
  })
  const dataDir = (...parts) => join(dir, ...parts)
  const readHost = () => JSON.parse(readFileSync(dataDir('host.json'), 'utf8'))
  const settings = { ...pet.defaults }
  mkdirSync(dataDir('house'))
  writeFileSync(dataDir('house', 'manifest.json'), '{"test":true}')
  const mod = pet.setup({
    id: 'pet', dir: fileURLToPath(new URL('../', import.meta.url)), version: 'test', dataDir,
    __petTestHooks: {
      localTransport: true,
      asrProbe: () => ({ ready: true }),
      callAsr: (audio) => audio.toString(),
      callTts: (text) => ({ bytes: Buffer.from(text), mime: 'audio/wav', engine: 'fake' }),
    },
    think: async () => '听见啦',
    settings: () => settings, config: () => ({}), route() {},
    onDispose(fn) { cleanups.push(fn) }, every: () => () => {},
    use: () => null, has: () => false,
    log: { info() {}, warn() {}, debug() {}, error() {} },
    core: { http: {
      send(res, code, body) { res.writeHead(code); res.end(JSON.stringify(body)) },
      query: (req) => Object.fromEntries(new URL(req.url, 'http://localhost').searchParams),
      async body(req) {
        let json = ''
        for await (const chunk of req) json += chunk
        return JSON.parse(json)
      },
    } },
  })
  const base = await ready(() => readHost().baseUrl)
  const auth = { 'x-pet-token': readHost().token }
  mod.setWebPort(1234)
  assert.equal(readHost().baseUrl + readHost().api, base)
  assert.equal((await fetch(base + '/config')).status, 401)
  for (const path of ['/config', '/events?client=test&wait=0', '/chat/history', '/asset/house/manifest.json', '/voice/talk/config']) {
    const response = await fetch(base + path, { headers: auth })
    assert.equal(response.status, 200, path)
    await response.json()
  }
  assert.ok(mod.status().online)
  const send = (path, data) => fetch(base + path, {
    method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify(data),
  })
  const state = await send('/house/state', { say: '你好' })
  assert.equal((await state.json()).state.lastSay, '你好')
  const talk = await (await send('/voice/talk', { audio: Buffer.from('测试').toString('base64') })).json()
  assert.equal(talk.heard, '测试')
  assert.equal(Buffer.from(talk.audioB64, 'base64').toString(), '听见啦')
  assert.equal((await send('/behavior/icon/act', { mode: 'hide', force: true, playbackId: 'unknown' })).status, 403)
  assert.equal(readHost().baseUrl + readHost().api, base)
  mod.rotateToken()
  assert.equal((await fetch(base + '/config', { headers: auth })).status, 401)
  const fresh = { 'x-pet-token': readHost().token }
  assert.equal((await fetch(base + '/config', { headers: fresh })).status, 200)
  settings.tokenTtlDays = 1e-10
  assert.equal((await fetch(base + '/config', { headers: fresh })).status, 401)
})
