// 桌宠「语音对讲」（1.2.0）服务端测试（mods-fork/modules/pet/index.mjs）
//   推倒重做：旧的「打电话」产品形态已删（5 条 /client/call/* 路由、状态机、挂断写记忆、emit('call')），
//   底层引擎（ASR / TTS 三档 / RVC / memory hint / think prompt）保留复用成单轮语音对讲。
// 覆盖：
//   1. POST /voice/talk 一轮闭环 → heard/replyText/audioB64/engine 正确（fake 钩子，不打真网络、不真采音）
//   2. 字段名兼容：只发 {audioB64} 也能读（兜底），且 audio 优先
//   3. 错误结构：无 audio → ok:false error:'no-audio'；ASR 失败 → error:'asr-failed' + message 人话
//   4. GET /voice/talk/config → talkMode:'toggle'、hotkey 默认 Alt+Space、asrReady 布尔 + asrReason
//   5. emit('voiceTalk') 状态序列 listening→thinking→speaking→idle（经 /events 长轮询捕获）
//   6. status().voiceTalk 字段从 settings 读
// 全程 AURABOT_DATA_DIR 隔离，fake api 照 pet.test.mjs 的 makeApi 面（memory 补 recall），
// 用 petHooks 注入 callAsr/callTts/callRvc/asrProbe，不打真网络、不真采音。
import { test, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fromPlugin, PLUGIN } from '../support/panel-fixture.mjs'

let mod
const OWNER = '10000001'
const MODULE_DIR = fileURLToPath(new URL('../', import.meta.url))

before(async () => {
  mod = (await import('../index.mjs')).default
})

beforeEach(() => {
  process.env.AURABOT_DATA_DIR = mkdtempSync(join(tmpdir(), 'aurabot-pet-voicetalk-'))
})

// ---------- 假模块环境（对齐 pet.test.mjs / src/core/modules.js 的 makeApi 面） ----------

function startModule({ settings = {}, hooks = {} } = {}) {
  const s = { carrier: 'pet', modality: 'text', petFallbackToQQ: true, ...settings }
  const routes = new Map()
  const api = {
    id: 'pet',
    dir: MODULE_DIR,
    version: 'test',
    __petTestHooks: hooks, // 注入 callAsr / callTts / callRvc / asrProbe：不打真网络
    log: { info() {}, warn() {}, debug() {}, error() {} },
    dataDir: (...parts) => {
      const d = join(process.env.AURABOT_DATA_DIR, 'modules-data', 'pet')
      mkdirSync(d, { recursive: true })
      return join(d, ...parts)
    },
    config: () => ({ ownerQQ: OWNER, ownerName: '主人' }),
    settings: () => ({ ...s }),
    saveSettings: (patch) => { Object.assign(s, patch); return { ...s } },
    route: (path, handler) => { routes.set(path, handler) },
    every: () => () => {},
    onDispose: () => {},
    lib: (p) => {
      if (p !== 'voice/tts.js') throw new Error('测试不该走真 lib(): ' + p)
      const file = api.dataDir('fake-tts', 'out.wav')
      mkdirSync(join(file, '..'), { recursive: true })
      return { textToSpeech: async (t) => { writeFileSync(file, Buffer.from('tts:' + t)); return { file, engine: 'edge' } } }
    },
    dsh: { get: () => null }, // 默认没有 DSH 语音输入 provider；靠 hooks.asrProbe 让探活通过
    core: {
      http: {
        send: (res, code, body) => { res.statusCode = code; res.end(JSON.stringify(body)) },
        query: (req) => { try { return Object.fromEntries(new URL(req.url, 'http://x').searchParams) } catch { return {} } },
        body: async (req) => req.__json ?? {},
      },
    },
  }
  let moodValue = 75
  let memItems = []
  let recallHits = []
  let thinkReply = ''
  let thinkThrow = null
  const thinkCalls = []
  api.has = (id) => (id === 'mood') || (id === 'memory' && memItems.length >= 0)
  api.use = (id) => (id === 'mood' ? { current: () => moodValue }
    : id === 'memory' ? {
        list: (q) => (q ? memItems.filter((m) => String(m.text).includes(q)) : memItems.slice()),
        add: (o) => { return { id: 'm-fake' } },
        recall: async () => recallHits,
        recallHint: () => '',
      }
      : null)
  api.think = async (prompt, opts = {}) => {
    thinkCalls.push({ prompt, title: opts.title, noTools: opts.noTools, key: opts.key, timeoutMs: opts.timeoutMs })
    if (thinkThrow) throw new Error(thinkThrow)
    return thinkReply
  }
  const exports = mod.setup(api) ?? {}
  const token = readFileSync(api.dataDir('host-token'), 'utf8').trim()

  function req(path, { method = 'GET', json, token: tk = token } = {}) {
    return {
      method,
      url: path,
      headers: { host: '127.0.0.1:53210', ...(tk ? { 'x-pet-token': tk } : {}), ...(json ? { 'content-type': 'application/json' } : {}) },
      __json: json,
    }
  }
  async function call(path, opts = {}) {
    const handler = routes.get(path.split('?')[0])
    if (!handler) return { status: 404, json: { ok: false, message: 'no route ' + path } }
    const res = Object.assign(new EventEmitter(), { statusCode: 200, headers: {}, raw: null, setHeader() {}, end(b) { this.raw = b } })
    opts.onResponse?.(res)
    await handler(req(path, opts), res)
    let body = res.raw
    try { body = JSON.parse(res.raw) } catch {}
    return { status: res.statusCode, json: body }
  }
  return {
    api, exports, call, token, thinkCalls,
    setThinkReply: (t) => { thinkReply = t },
    throwThink: (e) => { thinkThrow = e },
    setRecall: (hits) => { recallHits = hits },
  }
}

// 一段够长的「录音」（>1600 字节）
const fakeWav = Buffer.alloc(4096, 7).toString('base64')
const fakeAsr = async () => '今晚一起去吃火锅吧'
const fakeTts = (text) => ({ bytes: Buffer.from('tts:' + text), mime: 'audio/wav', engine: 'fake' })
const asrReady = () => ({ ready: true, reason: '' })

test('语音与小屋共享同一次模型规划，合成只读回答，提前事件不含录音和识别文字', async () => {
  let heard='忙了这么久，自己给自己安排个放松的晚上吧'
  const env=startModule({hooks:{asrProbe:asrReady,callAsr:async()=>heard,callTts:fakeTts}})
  env.setThinkReply('我打算喝杯茶，看看风景再睡。\n[小屋] drink>balcony>sleep\n[记] 不要读')
  const json={audio:fakeWav,house:{floor:2,state:'desk',night:true},ticket:'a'.repeat(32)}
  const send=async data=>(await env.call('/voice/talk',{method:'POST',json:data})).json
  const base=await env.call('/events?client=t1')
  const d=await send(json)
  assert.equal(d.ok,true)
  assert.deepEqual(d.housePlan.steps.map(s=>s.key),['drink','balcony','sleep'])
  assert.equal(d.heard,heard)
  assert.equal(d.replyText,'我打算喝杯茶，看看风景再睡。')
  assert.equal(Buffer.from(d.audioB64,'base64').toString(),'tts:'+d.replyText)
  assert.equal(env.thinkCalls.length,1)
  assert.equal(env.thinkCalls[0].noTools,true)
  assert.match(env.thinkCalls[0].prompt,/二楼，夜景/)
  assert.match(env.thinkCalls[0].prompt,/dine=吃饭/)
  const after=await env.call('/events?client=t1&since='+base.json.cursor+'&wait=0')
  const plans=after.json.events.filter(e=>e.type==='loftPlan')
  assert.equal(plans.length,1)
  assert.deepEqual(plans[0].housePlan,d.housePlan)
  assert.equal(plans[0].ticket,json.ticket)
  assert.doesNotMatch(JSON.stringify(plans),/audio|text|识别|晚上|放松|安排|吃饭/)
  heard='去睡觉觉吧。'
  const direct=await send(json)
  assert.deepEqual(direct.housePlan,{mode:'set',steps:[{key:'sleep'}]})
  assert.equal((await send({audio:fakeWav})).housePlan,undefined)
  heard='不要去睡觉。'
  assert.equal((await send(json)).housePlan,undefined)
  heard='回小屋先吃饭再上楼睡觉。'
  const home=await send({audio:fakeWav,canEnter:true})
  assert.equal(home.houseEnter,true)
  assert.deepEqual(home.housePlan.steps.map(s=>s.key),['dine','sleep'])
})

test('语音识别短句在等待模型时可执行，合成失败不丢计划，识别失败不动', async () => {
  let heard='大肥鱼，去睡觉觉吧！'
  const env=startModule({hooks:{asrProbe:asrReady,callAsr:async()=>heard,callTts:async()=>{throw Error('no tts')}}})
  const json={audio:fakeWav,house:{floor:1,state:'drink',night:false},ticket:'b'.repeat(32)}
  const base=await env.call('/events?client=t1')
  let release,ready
  const wait=new Promise(resolve=>{ready=resolve})
  env.api.think=async()=>{ready();return new Promise(resolve=>{release=resolve})}
  const pending=env.call('/voice/talk',{method:'POST',json})
  await wait
  const after=await env.call('/events?client=t1&since='+base.json.cursor+'&wait=0')
  assert.equal(after.json.events.find(e=>e.type==='loftPlan').housePlan.steps[0].key,'sleep')
  release('马上就去！')
  const result=(await pending).json
  assert.equal(result.error,'tts-failed');assert.equal(result.replyText,'马上就去！')
  assert.equal(result.housePlan.steps[0].key,'sleep')
  heard=''
  const silent=(await env.call('/voice/talk',{method:'POST',json})).json
  assert.equal(silent.error,'asr-failed');assert.equal(silent.housePlan,undefined)
})

// ---------- 1. settings 面板：call* 键保留复用，删 PTT/VAD，新增 voiceHotkey ----------

test('语音对讲 settings：call* 键保留、voiceHotkey 新增、callPttKey/callVadSilence 已删', () => {
  const kept = ['callEngine', 'sovitsUrl', 'callRvc', 'callRvcVoice', 'callTalkMode', 'callMaxChars', 'callAsrUrl', 'callMicDeviceId', 'callSpeakerDeviceId', 'voiceHotkey']
  for (const k of kept) {
    const row = mod.settings.find((x) => x.key === k)
    assert.ok(row, `settings 面板缺 ${k}`)
    assert.ok(row.label, `${k} 要有中文 label`)
  }
  for (const k of ['callPttKey', 'callVadSilence']) {
    assert.equal(mod.settings.find((x) => x.key === k), undefined, `${k} 应当已从面板删除`)
    assert.equal(mod.defaults[k], undefined, `${k} 应当已从默认值删除`)
  }
  const d = mod.defaults
  assert.equal(d.callEngine, 'native')
  assert.equal(d.sovitsUrl, 'http://127.0.0.1:9880')
  assert.equal(d.callRvc, false)
  assert.equal(d.callRvcVoice, '')
  assert.equal(d.callTalkMode, 'toggle')
  assert.equal(d.voiceHotkey, 'Alt+Space')
  assert.equal(d.callMaxChars, 120)
  assert.equal(d.callAsrUrl, 'http://127.0.0.1:8000')
  assert.equal(d.callMicDeviceId, '')
  assert.equal(d.callSpeakerDeviceId, '')
  const manifest = JSON.parse(readFileSync(join(MODULE_DIR, 'module.json'), 'utf8'))
  assert.equal(mod.version, manifest.version, '模块代码与清单版本应一致')
  assert.match(mod.version, /^1\.1\.0(?:-enhanced\.\d+)?$/)
})

// ---------- 2. 一轮闭环：POST /voice/talk ----------

test('一轮闭环：POST {audio} 走 fake ASR/think/TTS → heard/replyText/audioB64/engine 正确', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady, callAsr: fakeAsr, callTts: fakeTts } })
  env.setThinkReply('好呀，想吃辣一点的！')
  env.setRecall([{ text: '上次也是他约的火锅' }])

  const r = await env.call('/voice/talk', { method: 'POST', json: { audio: fakeWav } })
  assert.equal(r.json.ok, true)
  assert.equal(r.json.heard, '今晚一起去吃火锅吧', 'heard 来自 fake ASR')
  assert.equal(r.json.replyText, '好呀，想吃辣一点的！', '回复来自 think')
  assert.ok(r.json.audioB64.length > 0, 'audioB64 非空')
  assert.equal(Buffer.from(r.json.audioB64, 'base64').toString(), 'tts:好呀，想吃辣一点的！', 'TTS 产物就是 fake 合成的那段')
  assert.equal(r.json.mime, 'audio/wav')
  assert.equal(r.json.engine, 'fake', 'engine 字段来自 fake TTS 的自报')
  assert.ok(r.json.ms && typeof r.json.ms.total === 'number')

  // think prompt：key=voiceTalk、title=语音对讲、场景行 + 旧事提示 + 桌宠状态 + 口语约束
  const t = env.thinkCalls.find((x) => x.key === 'voiceTalk')
  assert.ok(t, 'think 用 key:voiceTalk')
  assert.equal(t.title, '语音对讲')
  assert.equal(t.noTools, true)
  assert.ok(t.prompt.includes('语音对讲'), '场景行在 prompt 里')
  assert.ok(t.prompt.includes('【想起的旧事】'), '旧事提示进 prompt')
  assert.ok(t.prompt.includes('【你此刻的状态】'), '桌宠当下状态进 prompt')
  assert.ok(t.prompt.includes('他刚说：「今晚一起去吃火锅吧」'))
  assert.ok(t.prompt.includes('最多 120 字'), '限 callMaxChars 字')
  assert.ok(t.prompt.includes('不要 Markdown') && t.prompt.includes('不要 emoji'), '禁 Markdown/emoji/旁白')
})

test('字段名兼容：只发 {audioB64} 也能读（兜底），且 audio 优先于 audioB64', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady, callAsr: fakeAsr, callTts: fakeTts } })
  env.setThinkReply('收到')
  // 只有 audioB64：兜底也要能读
  const fallback = await env.call('/voice/talk', { method: 'POST', json: { audioB64: fakeWav } })
  assert.equal(fallback.json.ok, true, 'audioB64 兜底可读')
  // 两个字段都在：audio 优先（用不同内容标记，靠注入的 callAsr 记录拿到的是哪段）
  let heardBuf = null
  env.api.__petTestHooks.callAsr = async (buf) => { heardBuf = buf; return '听清了' }
  const both = await env.call('/voice/talk', {
    method: 'POST',
    json: { audio: Buffer.from('this-is-audio').toString('base64').padEnd(0), audioB64: fakeWav },
  })
  assert.equal(both.json.ok, true)
  assert.equal(Buffer.from(heardBuf || '').toString(), 'this-is-audio', 'audio 字段优先，audioB64 被忽略')
})

// ---------- 3. 错误结构 ----------

test('错误结构：无 audio → ok:false error:no-audio；ASR 失败 → asr-failed + 人话 message', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady, callTts: fakeTts } })
  // 无 audio
  const noAudio = await env.call('/voice/talk', { method: 'POST', json: {} })
  assert.equal(noAudio.json.ok, false)
  assert.equal(noAudio.json.error, 'no-audio')
  assert.ok(noAudio.json.message && noAudio.json.message.length > 0, 'message 是人话')

  // ASR 抛错 → asr-failed + 人话 message
  const env2 = startModule({ hooks: { asrProbe: asrReady, callAsr: async () => { throw new Error('识别服务 500') }, callTts: fakeTts } })
  const failed = await env2.call('/voice/talk', { method: 'POST', json: { audio: fakeWav } })
  assert.equal(failed.json.ok, false)
  assert.equal(failed.json.error, 'asr-failed')
  assert.ok(String(failed.json.message).includes('没听清'), 'message 是人话')

  // ASR 未就绪 → asr-not-ready + 人话原因
  const env3 = startModule({ hooks: { asrProbe: () => ({ ready: false, reason: '本地识别 127.0.0.1:8000 连不上，请在面板配 faster-whisper 或开 DSH 语音输入' }) } })
  const notReady = await env3.call('/voice/talk', { method: 'POST', json: { audio: fakeWav } })
  assert.equal(notReady.json.error, 'asr-not-ready')
  assert.ok(String(notReady.json.message).includes('连不上'))
})

// ---------- 4. GET /voice/talk/config ----------

test('/voice/talk/config：talkMode toggle、hotkey 默认 Alt+Space、asrReady 布尔 + asrReason', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady } })
  const c = await env.call('/voice/talk/config')
  assert.equal(c.status, 200)
  assert.equal(c.json.ok, true)
  assert.equal(c.json.talkMode, 'toggle')
  assert.equal(c.json.engine, 'native')
  assert.equal(c.json.rvc, false)
  assert.equal(c.json.hotkey, 'Alt+Space', 'hotkey 默认 Alt+Space')
  assert.equal(typeof c.json.asrReady, 'boolean')
  assert.equal(c.json.asrReady, true)
  assert.equal(typeof c.json.asrReason, 'string')
  // guard 口径不变：坏令牌 / 缺令牌 401
  assert.equal((await env.call('/voice/talk/config', { token: 'deadbeef' })).status, 401)
  assert.equal((await env.call('/voice/talk/config', { token: '' })).status, 401)

  // 未就绪时 asrReady:false + 人话原因
  const env2 = startModule({ hooks: { asrProbe: () => ({ ready: false, reason: '本地识别连不上，请在面板配 faster-whisper 或开 DSH 语音输入' }) } })
  const c2 = await env2.call('/voice/talk/config')
  assert.equal(c2.json.asrReady, false)
  assert.ok(String(c2.json.asrReason).includes('连不上'))
  // 自定义热键也透出
  const env3 = startModule({ settings: { voiceHotkey: 'Ctrl+K' }, hooks: { asrProbe: asrReady } })
  assert.equal((await env3.call('/voice/talk/config')).json.hotkey, 'Ctrl+K')
})

// ---------- 5. emit('voiceTalk') 状态序列（经 /events 捕获） ----------

test('emit(voiceTalk) 状态序列：listening→thinking→speaking→idle', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady, callAsr: fakeAsr, callTts: fakeTts } })
  env.setThinkReply('好嘞')
  // 先对齐水位拿 cursor
  const base = await env.call('/events?client=t1')
  const cursor = base.json.cursor
  // 跑一轮
  const r = await env.call('/voice/talk', { method: 'POST', json: { audio: fakeWav } })
  assert.equal(r.json.ok, true)
  // 拉新事件（wait=0 立即返回）
  const after = await env.call(`/events?client=t1&since=${cursor}&wait=0`)
  const states = after.json.events.filter((e) => e.type === 'voiceTalk').map((e) => e.state)
  assert.deepEqual(states, ['listening', 'thinking', 'speaking', 'idle'], '状态序列完整且顺序正确')
})

// ---------- 6. status().voiceTalk 字段从 settings 读 ----------

test('status().voiceTalk 字段从 settings 读（保留 call 兼容）', async () => {
  const env = startModule({
    settings: { callEngine: 'sovits', callRvc: true, callRvcVoice: '小鱼', voiceHotkey: 'Ctrl+Shift+M', callMaxChars: 60, callMicDeviceId: 'mic-9', callSpeakerDeviceId: 'spk-9' },
    hooks: { asrProbe: asrReady },
  })
  const st = env.exports.status()
  assert.ok(st.voiceTalk, 'status 有 voiceTalk 字段')
  assert.equal(st.voiceTalk.engine, 'sovits')
  assert.equal(st.voiceTalk.rvc, true)
  assert.equal(st.voiceTalk.rvcVoice, '小鱼')
  assert.equal(st.voiceTalk.talkMode, 'toggle')
  assert.equal(st.voiceTalk.hotkey, 'Ctrl+Shift+M')
  assert.equal(st.voiceTalk.maxChars, 60)
  assert.equal(st.voiceTalk.micDeviceId, 'mic-9')
  assert.equal(st.voiceTalk.speakerDeviceId, 'spk-9')
  assert.ok(st.call, 'call 字段保留兼容')
  // /status 路由同口径
  const route = await env.call('/status')
  assert.equal(route.json.voiceTalk.hotkey, 'Ctrl+Shift+M')
  assert.equal(route.json.voiceTalk.talkMode, 'toggle')
})

// ---------- 7. 删除确认：旧通话路由不再注册 ----------

test('旧通话路由已删除：/client/call/* 均 404，/voice/talk/config 存在', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady } })
  for (const p of ['/client/call/start', '/client/call/audio', '/client/call/interrupt', '/client/call/stop', '/client/call/state']) {
    assert.equal((await env.call(p)).status, 404, `${p} 应已删除`)
  }
  assert.equal((await env.call('/voice/talk/config')).status, 200)
  assert.equal((await env.call('/voice/talk/nope')).status, 404, '子路径没注册就是 404')
})

const postRecording = { method: 'POST', json: { audio: fakeWav } }

test('清空快捷键在配置、状态和对讲接口一致生效，关闭后仍须鉴权且不处理录音', async t => {
  const asr = t.mock.fn(fakeAsr)
  const env = startModule({ settings: { voiceHotkey: '' }, hooks: { asrProbe: asrReady, callAsr: asr } })
  const config = (await env.call('/config')).json
  assert.equal(config.voiceHotkey, '')
  for (const value of [
    config.voiceTalk, (await env.call('/voice/talk/config')).json, (await env.call('/status')).json.voiceTalk,
    env.exports.voiceTalkConfig(), env.exports.status().voiceTalk,
  ]) {
    assert.equal(value.hotkey, '')
    assert.equal(value.enabled, false)
  }
  assert.equal((await env.call('/voice/talk', { ...postRecording, token: '' })).status, 401)
  assert.equal((await env.call('/voice/talk', postRecording)).json.error, 'voice-disabled')
  env.api.saveSettings({ voiceHotkey: '  ' })
  assert.equal((await env.call('/voice/talk', postRecording)).json.error, 'voice-disabled')
  assert.equal(asr.mock.callCount(), 0)
  assert.equal(env.thinkCalls.length, 0)
})

test('DSH 需有完整接口且已选模型可用，旧接口可无快照，探测失败不禁用快捷键', async t => {
  const env = startModule({ settings: { voiceHotkey: 'Ctrl+K' } })
  const http = t.mock.method(globalThis, 'fetch', async () => Response.json({ ready: false }))
  const stt = { transcribe: fakeAsr }
  env.api.dsh.get = key => key === 'speechToText' && stt
  const config = async () => (await env.call('/voice/talk/config')).json
  assert.match((await config()).asrReason, /接口不完整/)
  stt.resolve = spec => spec
  assert.equal((await config()).asrSource, 'dsh')
  stt.snapshot = () => null
  assert.match((await config()).asrReason, /无法读取/)
  stt.snapshot = () => { throw new Error('插件加载中') }
  const unavailable = await config()
  assert.equal(unavailable.asrReady, false)
  assert.equal(unavailable.hotkey, 'Ctrl+K')
  assert.equal(unavailable.enabled, true)
  assert.match(unavailable.asrReason, /无法读取/)
  const provider = { id: 'fake', preparation: { phase: 'loading' } }
  stt.snapshot = () => ({ selection: { providerId: 'other' }, providers: [provider] })
  assert.equal((await config()).asrReady, false)
  stt.snapshot = () => ({ selection: { providerId: 'fake' }, providers: [provider] })
  assert.equal((await config()).asrReady, false)
  provider.preparation.phase = 'standby'
  assert.equal((await config()).asrReady, true)
  provider.enabled = false
  assert.equal((await config()).asrReady, false)
  assert.ok(http.mock.calls.every(({ arguments: [url, opts] }) => url.endsWith('/health') && opts.method === 'GET'))
})

test('DSH 先转换为 16k 单声道 PCM16，静音或识别异常时不转发给备选地址', { skip: !PLUGIN }, async t => {
  const wav = await fromPlugin('src/voice/wav.js')
  const env = startModule({ hooks: { callTts: fakeTts } })
  const http = t.mock.method(globalThis, 'fetch', async () => Response.json({ ready: true }))
  env.api.lib = path => path === 'voice/wav.js' && wav
  const stt = {
    snapshot: () => ({ selection: { providerId: 'fake' }, providers: [{ id: 'fake', preparation: { phase: 'ready' } }] }),
    resolve: t.mock.fn(async ({ audio }) => ({ input: audio })),
    transcribe: t.mock.fn(async () => ({ transcript: ' 测试 ' })),
  }
  env.api.dsh.get = key => key === 'speechToText' && stt
  env.setThinkReply('收到')
  const audio = wav.buildWav(new Int16Array(3200).fill(400), 32000).toString('base64')
  const send = async () => (await env.call('/voice/talk', { method: 'POST', json: { audio } })).json
  const result = await send()
  assert.equal(result.ok, true)
  assert.equal(result.heard, '测试')
  assert.equal(env.exports.status().voiceTalk.asrSource, 'dsh')
  const [spec, signal] = stt.transcribe.mock.calls[0].arguments
  assert.ok(signal instanceof AbortSignal)
  assert.ok(spec.input instanceof Uint8Array)
  const { rate, channels, bits, data } = wav.parseWav(Buffer.from(spec.input))
  assert.deepEqual([rate, channels, bits, data.length], [16000, 1, 16, 3200])
  assert.ok(env.thinkCalls[0].timeoutMs <= 55000)
  stt.transcribe = async () => ({ text: ' ' })
  assert.equal((await send()).error, 'asr-failed')
  stt.transcribe = async () => { throw new Error('识别服务报错') }
  assert.equal((await send()).error, 'asr-failed')
  const broken = Buffer.from(audio, 'base64')
  broken.writeUInt32LE(1, 24)
  const invalid = await env.call('/voice/talk', { method: 'POST', json: { audio: broken.toString('base64') } })
  assert.equal(invalid.json.error, 'asr-failed')
  assert.equal(stt.resolve.mock.callCount(), 3)
  assert.equal(env.thinkCalls.length, 1)
  assert.equal(http.mock.callCount(), 0)
})

test('旧客户端 WebM 保留已配置的识别服务，探活和上传均禁止跳转', async t => {
  const env = startModule({ settings: { callAsrUrl: 'http://127.0.0.1:9001/' }, hooks: { callTts: fakeTts } })
  const http = t.mock.method(globalThis, 'fetch', async (url, opts) =>
    opts.method === 'GET' ? Response.json({ status: 'ok' }) : Response.json({ text: '收到录音' }))
  env.setThinkReply('好')
  const result = await env.call('/voice/talk', postRecording)
  assert.equal(result.json.heard, '收到录音')
  assert.equal(env.exports.status().voiceTalk.asrSource, 'whisper')
  assert.deepEqual(http.mock.calls.map(({ arguments: [url, opts] }) => [url, opts.method, opts.redirect]), [
    ['http://127.0.0.1:9001/health', 'GET', 'error'],
    ['http://127.0.0.1:9001/v1/audio/transcriptions', 'POST', 'error'],
  ])
  assert.equal(http.mock.calls[1].arguments[1].body.get('file').name, 'speech.webm')
})

test('模型调用和语音合成异常各自报告正确阶段，未完成的语音不共享', async () => {
  const env = startModule({ hooks: { asrProbe: asrReady, callAsr: async () => '我喜欢看海', callTts: () => { throw new Error('合成异常') } } })
  let writes = 0
  const use = env.api.use
  env.api.use = id => id === 'memory' ? { ...use(id), add: () => { writes++ } } : use(id)
  env.setThinkReply('收到')
  assert.equal((await env.call('/voice/talk', postRecording)).json.error, 'tts-failed')
  env.throwThink('模型异常')
  assert.equal((await env.call('/voice/talk', postRecording)).json.error, 'think-failed')
  assert.equal(writes, 0)
  assert.equal(env.exports.status().chat.memorySync.recent, 0)
})

for (const reason of ['断连', '超时']) {
  test('对讲' + reason + '后及时恢复空闲，延迟识别结果不再触发模型', async t => {
    const entered = Promise.withResolvers()
    const delayed = Promise.withResolvers()
    const env = startModule({ hooks: { asrProbe: asrReady, callAsr: () => { entered.resolve(); return delayed.promise } } })
    const cursor = (await env.call('/events?client=t1')).json.cursor
    let response
    if (reason === '超时') t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
    const pending = env.call('/voice/talk', { ...postRecording, onResponse: res => { response = res } })
    await entered.promise
    if (reason === '断连') response.emit('close')
    else t.mock.timers.tick(55000)
    const { json } = await pending
    if (reason === '断连') assert.equal(json, null)
    else {
      assert.equal(json.error, 'asr-failed')
      assert.match(json.message, /超时/)
    }
    delayed.resolve('迟到的识别结果')
    const after = await env.call(`/events?client=t1&since=${cursor}&wait=0`)
    assert.deepEqual(after.json.events.filter(e => e.type === 'voiceTalk').map(e => e.state), ['listening', 'idle'])
    assert.equal(env.thinkCalls.length, 0)
    assert.equal(response.listenerCount('close'), 0)
  })
}
