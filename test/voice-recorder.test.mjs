import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'
import { setImmediate as flush } from 'node:timers/promises'

// 运行实际隐藏窗脚本。所有设备、解码和 IPC 均在内存中模拟。
const script = new Script(readFileSync(new URL('../pet-client/voice-talk.js', import.meta.url), 'utf8'), { filename: 'voice-talk.js' })
const probe = { ok: true, enabled: true, asrReady: true }
const reply = { ok: true, audioB64: 'AQID', mime: 'audio/wav' }
const decoded = (samples = [0.25, -0.25]) => ({
  numberOfChannels: 1, length: samples.length, getChannelData: () => Float32Array.from(samples),
})

function mic() {
  const track = { readyState: 'live', stop() { this.readyState = 'ended' } }
  return { track, getTracks: () => [track], getAudioTracks: () => [track] }
}

function recorder(t, options = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const win = new EventTarget()
  const events = [], requests = [], inputs = [], outputs = [], devices = []
  const ipcRenderer = {
    send(channel, payload) { events.push([channel, payload]) },
    async invoke(channel, req) {
      assert.equal(channel, 'voice:request')
      requests.push(req)
      if (req.path === '/voice/talk/config') return options.probe ?? probe
      assert.equal(req.path, '/voice/talk')
      return options.reply ?? reply
    },
  }
  const mediaDevices = {
    async getUserMedia(constraints) {
      const stream = options.mic ?? mic()
      inputs.push({ constraints, stream })
      return stream
    },
  }
  class MediaRecorder {
    state = 'inactive'
    mimeType = 'audio/webm;codecs=opus'
    constructor() { devices.push(this) }
    start() { this.state = 'recording' }
    stop() {
      this.state = 'inactive'
      if (options.noStop) return
      queueMicrotask(() => {
        this.ondataavailable?.({ data: new Blob(['mock-webm']) })
        this.onstop?.()
      })
    }
  }
  class OfflineAudioContext {
    constructor(channels, frames, rate) { assert.equal(rate, 16000) }
    async decodeAudioData(bytes) {
      assert.equal(Buffer.from(bytes).toString(), 'mock-webm')
      return options.decode ?? decoded()
    }
  }
  class Audio {
    constructor(src) { this.src = src; outputs.push(this) }
    async setSinkId(id) { this.sink = id; return options.sink }
    async play() { this.played = true; return options.play }
    pause() { this.paused = true }
    removeAttribute(key) { delete this[key] }
    load() {}
  }
  script.runInNewContext({
    window: win, navigator: { mediaDevices }, Blob, MediaRecorder, OfflineAudioContext, Audio,
    setTimeout, clearTimeout, setInterval, clearInterval,
    require(name) {
      if (name === 'electron') return { ipcRenderer }
      if (name === 'node:buffer') return { Buffer }
      throw new Error('意外依赖 ' + name)
    },
  })
  const messages = channel => events.filter(([name]) => name === 'voice:' + channel).map(([, value]) => value)
  const toggle = async () => { win.__voiceToggle(); await flush() }
  const posts = () => requests.filter(r => r.path === '/voice/talk')
  return { win, toggle, messages, requests, posts, inputs, devices, outputs, tick: ms => t.mock.timers.tick(ms) }
}

test('确认后发送单声道 PCM16 WAV，保留低音量且仅向指定设备播放一次', async t => {
  const c = recorder(t, {
    probe: { ...probe, micDeviceId: 'mic-1', speakerDeviceId: 'speaker-2' },
    decode: decoded([0, 1 / 32768, -1 / 32768, 1, -1]),
  })
  await c.toggle()
  assert.equal(c.inputs[0].constraints.audio.deviceId.exact, 'mic-1')
  assert.equal(c.posts().length, 0)
  await c.toggle()
  assert.equal(c.inputs[0].stream.track.readyState, 'ended')
  assert.equal(c.posts().length, 1)
  const { body } = c.posts()[0]
  assert.equal(body.mime, 'audio/wav')
  const wav = Buffer.from(body.audio, 'base64')
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ')
  assert.equal(wav.readUInt32LE(4), wav.length - 8)
  assert.equal(wav.readUInt16LE(20), 1)
  assert.equal(wav.readUInt16LE(22), 1)
  assert.equal(wav.readUInt32LE(24), 16000)
  assert.equal(wav.readUInt16LE(34), 16)
  assert.equal(wav.readUInt32LE(40), wav.length - 44)
  assert.deepEqual([44, 46, 48, 50, 52].map(i => wav.readInt16LE(i)), [0, 1, -1, 32767, -32768])
  assert.equal(c.outputs.length, 1)
  assert.equal(c.outputs[0].sink, 'speaker-2')
  assert.ok(c.outputs[0].played)
  c.outputs[0].onended()
  c.tick(90_000)
  assert.deepEqual(c.messages('state'), ['listening', 'thinking', 'speaking', 'idle'])
  assert.equal(c.messages('done').length, 1)
})

for (const [name, response] of [
  ['对讲关闭', { ...probe, enabled: false }],
  ['识别离线', { ...probe, asrReady: false, asrReason: '模拟离线' }],
  ['探活失败', { ok: false }],
]) {
  test(name + '时提示原因，不申请麦克风', async t => {
    const c = recorder(t, { probe: response })
    await c.toggle()
    assert.equal(c.inputs.length, 0)
    assert.equal(c.messages('message').length, 1)
    assert.equal(c.messages('done').length, 1)
  })
}

test('准备中再按立即取消探活，迟到的肯定答复不能启动录音', async t => {
  const pending = Promise.withResolvers()
  const c = recorder(t, { probe: pending.promise })
  await c.toggle()
  await c.toggle()
  assert.deepEqual(c.messages('cancel'), [c.requests[0].requestId])
  pending.resolve(probe)
  await flush()
  assert.equal(c.inputs.length, 0)
  assert.deepEqual(c.messages('state'), ['idle'])
  assert.equal(c.messages('done').length, 1)
})

test('探活无响应时中止请求，不留开麦权限', async t => {
  const pending = Promise.withResolvers()
  const c = recorder(t, { probe: pending.promise })
  await c.toggle()
  c.tick(8_001)
  pending.resolve(probe)
  await flush()
  assert.deepEqual(c.messages('cancel'), [c.requests[0].requestId])
  assert.equal(c.inputs.length, 0)
  assert.match(c.messages('message')[0], /超时/)
  assert.equal(c.messages('done').length, 1)
})

for (const action of ['超时', '禁用']) {
  test('申请麦克风' + action + '后迟到的流立即释放，不影响下一轮', async t => {
    const pending = Promise.withResolvers()
    const options = { mic: pending.promise }
    const c = recorder(t, options)
    await c.toggle()
    if (action === '超时') c.tick(8_001)
    else c.win.__voiceCfg({ enabled: false })
    assert.equal(c.messages('done').length, 1)
    c.win.__voiceCfg({ enabled: true })
    options.mic = mic()
    await c.toggle()
    const late = mic()
    pending.resolve(late)
    await flush()
    assert.equal(late.track.readyState, 'ended')
    assert.equal(options.mic.track.readyState, 'live')
    assert.equal(c.devices.length, 1)
    c.win.__voiceStop()
    assert.equal(options.mic.track.readyState, 'ended')
    assert.equal(c.posts().length, 0)
  })
}

for (const [name, cancel] of [
  ['超时', c => c.tick(60_001)],
  ['设备断开', c => c.inputs[0].stream.track.onended()],
  ['录音器出错', c => c.devices[0].onerror()],
  ['关闭对讲', c => c.win.__voiceCfg({ enabled: false })],
  ['窗口卸载', c => c.win.dispatchEvent(new Event('pagehide'))],
]) {
  test('录音期间' + name + '释放麦克风且不提交', async t => {
    const c = recorder(t)
    await c.toggle()
    cancel(c)
    c.win.__voiceStop()
    await flush()
    c.tick(90_000)
    assert.equal(c.inputs[0].stream.track.readyState, 'ended')
    assert.equal(c.devices[0].state, 'inactive')
    assert.equal(c.posts().length, 0)
    assert.equal(c.messages('done').length, 1)
  })
}

test('静音录音提示检查麦克风，不提交音频', async t => {
  const c = recorder(t, { decode: decoded([0, 0]) })
  await c.toggle()
  await c.toggle()
  assert.equal(c.posts().length, 0)
  assert.match(c.messages('message')[0], /静音/)
})

test('录音器停机回调丢失也立即释放麦克风，超时复位', async t => {
  const c = recorder(t, { noStop: true })
  await c.toggle()
  await c.toggle()
  assert.equal(c.inputs[0].stream.track.readyState, 'ended')
  c.tick(8_001)
  assert.equal(c.posts().length, 0)
  assert.equal(c.messages('done').length, 1)
})

test('解码中取消不提交，旧回调不能终止新录音', async t => {
  const pending = Promise.withResolvers()
  const c = recorder(t, { decode: pending.promise })
  await c.toggle()
  await c.toggle()
  await c.toggle()
  await c.toggle()
  pending.resolve(decoded())
  await flush()
  assert.equal(c.posts().length, 0)
  assert.equal(c.messages('done').length, 1)
  assert.equal(c.devices.at(-1).state, 'recording')
  c.win.__voiceStop()
})

for (const action of ['取消', '超时']) {
  test('请求中' + action + '按编号中止上传，迟到的语音回复不播放', async t => {
    const pending = Promise.withResolvers()
    const c = recorder(t, { reply: pending.promise })
    await c.toggle()
    await c.toggle()
    if (action === '取消') await c.toggle()
    else c.tick(61_001)
    assert.deepEqual(c.messages('cancel'), [c.posts()[0].requestId])
    assert.notEqual(c.posts()[0].requestId, c.requests[0].requestId)
    pending.resolve(reply)
    await flush()
    assert.equal(c.outputs.length, 0)
    assert.equal(c.messages('done').length, 1)
  })
}

test('输出设备切换中取消，迟到的切换完成不能开始播放', async t => {
  const pending = Promise.withResolvers()
  const c = recorder(t, { sink: pending.promise, probe: { ...probe, speakerDeviceId: 'speaker' } })
  await c.toggle()
  await c.toggle()
  c.win.__voiceStop()
  pending.resolve()
  await flush()
  assert.equal(c.outputs[0].played, undefined)
  assert.equal(c.outputs[0].paused, true)
  assert.equal(c.messages('done').length, 1)
})

test('播放中关闭，立即停播并清空音源，旧回调不能影响下一轮', async t => {
  const c = recorder(t)
  await c.toggle()
  await c.toggle()
  const [audio] = c.outputs
  const stale = audio.onended
  c.win.__voiceCfg({ enabled: false })
  await c.toggle()
  assert.equal(c.inputs.length, 1)
  assert.equal(audio.paused, true)
  assert.equal(audio.src, undefined)
  c.win.__voiceCfg({ enabled: true })
  await c.toggle()
  stale()
  c.tick(16_000)
  assert.equal(c.devices.at(-1).state, 'recording')
  assert.equal(c.messages('done').length, 1)
  c.win.__voiceStop()
})

test('播放启动超时后停播，迟到的播放成功信号不能再上报说话状态', async t => {
  const pending = Promise.withResolvers()
  const c = recorder(t, { play: pending.promise })
  await c.toggle()
  await c.toggle()
  c.tick(15_001)
  assert.equal(c.outputs[0].paused, true)
  pending.resolve()
  await flush()
  assert.deepEqual(c.messages('state'), ['listening', 'thinking', 'error'])
  assert.equal(c.messages('done').length, 1)
})
