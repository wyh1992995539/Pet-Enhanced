// Aurabot 桌宠 · 隐藏对讲窗。只在用户确认结束录音后才提交，超时、取消、设备断开都丢弃。
// 每轮持有自己的录音、请求、播放和定时器，所有异步回调都先检查是否仍是当前轮。
const { ipcRenderer } = require('electron')
const { Buffer } = require('node:buffer')

const RATE = 16_000
const MIC_TIMEOUT_MS = 8_000
const REC_MAX_MS = 60_000
const NET_TIMEOUT_MS = 61_000 // 主进程在 60 秒时先中止 fetch
const PLAY_TIMEOUT_MS = 15_000

let cfg = { enabled: true }
let active = null
let nextRequestId = 0
const state = (name,duration) => ipcRenderer.send('voice:state', name, duration)

function deadline(turn, ms, message) {
  clearTimeout(turn.timer)
  turn.timer = setTimeout(() => finish(turn, message), ms)
}

function releaseMic(stream) {
  for (const track of stream?.getTracks() || []) {
    track.onended = null
    try { track.stop() } catch {}
  }
}

function stopMeter(turn) {
  const meter = turn.meter
  if (!meter) return
  turn.meter = null
  clearInterval(meter.timer)
  try { meter.source?.disconnect() } catch {}
  try { meter.analyser?.disconnect() } catch {}
  try { meter.context.close().catch(() => {}) } catch {}
}

// 只给对话框发送音量值。分析器复用当前录音流，不连接扬声器，失败时不影响录音。
async function startMeter(turn) {
  if (typeof AudioContext !== 'function') return
  try {
    const meter = turn.meter = { context: new AudioContext() }
    if (meter.context.state === 'suspended') await meter.context.resume()
    if (turn.meter !== meter) return // 等待恢复期间已取消或确认
    meter.source = meter.context.createMediaStreamSource(turn.stream)
    meter.analyser = meter.context.createAnalyser()
    meter.analyser.fftSize = 4096
    meter.source.connect(meter.analyser)
    const samples = new Float32Array(meter.analyser.fftSize)
    meter.timer = setInterval(() => {
      if (turn.meter !== meter || active !== turn || turn.phase !== 'recording') return
      try {
        meter.analyser.getFloatTimeDomainData(samples)
        let energy = 0
        for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i]
        // 均方值转 dBFS，再将 -60 到 -6 dBFS 映射到 0..1，保留轻声说话的起伏。
        const db = 10 * Math.log10(energy / samples.length)
        const level = Number.isFinite(db) ? Math.min(1, Math.max(0, (db + 60) / 54)) : 0
        ipcRenderer.send('voice:level', level)
      } catch { stopMeter(turn) }
    }, 64)
  } catch { stopMeter(turn) }
}

function finish(turn, message = '') {
  if (!turn || active !== turn) return
  active = null
  clearTimeout(turn.timer)
  clearInterval(turn.heartbeat)
  stopMeter(turn)
  if (turn.requestId) ipcRenderer.send('voice:cancel', turn.requestId)
  const { recorder, audio } = turn
  if (recorder) {
    recorder.onstop = recorder.onerror = recorder.ondataavailable = null
    try { if (recorder.state !== 'inactive') recorder.stop() } catch {}
  }
  releaseMic(turn.stream)
  turn.chunks.length = 0
  if (audio) {
    audio.onended = audio.onerror = null
    try { audio.pause(); audio.removeAttribute('src'); audio.load() } catch {}
  }
  state(message ? 'error' : 'idle')
  if (message) ipcRenderer.send('voice:message', message)
  ipcRenderer.send('voice:done')
}

async function request(turn, path, body) {
  const requestId = ++nextRequestId
  turn.requestId = requestId
  try {
    return await ipcRenderer.invoke('voice:request', { requestId, path, body })
  } finally {
    turn.requestId = null
  }
}

function micError(err) {
  switch (err?.name) {
    case 'PermissionDeniedError':
    case 'NotAllowedError': return '麦克风权限被拒绝了，请在系统设置里允许桌宠使用麦克风'
    case 'OverconstrainedError':
    case 'DevicesNotFoundError':
    case 'NotFoundError': return '没找到指定的麦克风，请检查连接和输入设备设置'
    case 'NotReadableError':
    case 'TrackStartError': return '麦克风打不开，请检查是否被其他程序占用'
    default: return '无法启动录音，请检查麦克风和录音权限'
  }
}

async function start(turn) {
  deadline(turn, MIC_TIMEOUT_MS, '检查语音识别超时，未开始录音')
  const probe = await request(turn, '/voice/talk/config')
  if (active !== turn) return
  if (probe?.enabled === false) return finish(turn, '语音对讲已关闭，未开始录音')
  if (!probe?.ok || probe.asrReady !== true) {
    return finish(turn, probe?.asrReason || probe?.message || '语音识别未就绪，未开始录音')
  }
  const mic = probe.micDeviceId ?? cfg.micDeviceId
  turn.speaker = probe.speakerDeviceId ?? cfg.speakerDeviceId
  deadline(turn, MIC_TIMEOUT_MS, '麦克风没有响应，请检查录音权限和设备')
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1,
        ...(mic ? { deviceId: { exact: mic } } : {}),
      },
    })
    // 授权提示不能靠清除定时器撤回。超时、禁用或取消后才拿到的麦克风也要立即释放。
    if (active !== turn) { releaseMic(stream); return }
    turn.stream = stream
    const track = stream.getAudioTracks()[0]
    if (!track || track.readyState === 'ended') return finish(turn, '没有可用的麦克风')
    track.onended = () => finish(turn, '麦克风已断开，本次录音未发送')
    const recorder = turn.recorder = new MediaRecorder(stream)
    recorder.ondataavailable = e => {
      if (active === turn && e.data?.size) turn.chunks.push(e.data)
    }
    recorder.onerror = () => finish(turn, '录音出错，本次录音未发送')
    recorder.onstop = () => {
      if (active !== turn) return
      if (turn.phase !== 'encoding') return finish(turn, '录音意外中断，本次录音未发送')
      submit(turn).catch(() => finish(turn, '语音对讲处理失败，请重试'))
    }
    recorder.start(250)
    turn.phase = 'recording'
    state('listening')
    startMeter(turn)
    deadline(turn, REC_MAX_MS, '录音已满 60 秒，已停止并丢弃，未发送')
    turn.heartbeat = setInterval(() => {
      if (active === turn && turn.phase === 'recording') state('listening')
    }, 10_000)
  } catch (error) { finish(turn, micError(error)) }
}

function confirmRecording(turn) {
  if (turn.recorder.state !== 'recording' || turn.stream.getAudioTracks()[0]?.readyState === 'ended') {
    return finish(turn, '录音意外中断，本次录音未发送')
  }
  turn.phase = 'encoding'
  clearInterval(turn.heartbeat)
  stopMeter(turn)
  deadline(turn, MIC_TIMEOUT_MS, '录音处理超时，未发送')
  state('thinking')
  try { turn.recorder.stop() } catch { return finish(turn, '停止录音失败，本次录音未发送') }
  // 最后一块数据和 stop 事件由录音器异步交付，麦克风无需等它们。
  releaseMic(turn.stream)
  turn.stream = null
}

// Chromium 的 MediaRecorder 常输出 WebM/Opus。DSH 语音输入只接收单声道 PCM16 WAV。
// decodeAudioData 按离线上下文的采样率重采样，这里只做混声、量化和封装。
function wav16k(decoded) {
  if (!decoded.length || !decoded.numberOfChannels) return ''
  const channels = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i))
  const wav = Buffer.alloc(44 + decoded.length * 2)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(RATE, 24)
  wav.writeUInt32LE(RATE * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(wav.length - 44, 40)
  let audible = false
  for (let i = 0; i < decoded.length; i++) {
    let sum = 0
    for (const channel of channels) sum += channel[i]
    const value = Math.max(-32768, Math.min(32767, Math.round(sum / channels.length * 32768)))
    if (value) audible = true
    wav.writeInt16LE(value, 44 + i * 2)
  }
  return audible ? wav.toString('base64') : ''
}

async function submit(turn) {
  if (!turn.chunks.length) return finish(turn, '没有录到声音，请检查麦克风后重试')
  let audio
  try {
    const bytes = await new Blob(turn.chunks, { type: turn.recorder.mimeType }).arrayBuffer()
    turn.chunks.length = 0
    if (active !== turn) return
    const decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes)
    if (active !== turn) return
    audio = wav16k(decoded)
  } catch { return finish(turn, '录音解码失败，未发送，请重新录音') }
  if (!audio) return finish(turn, '录音里没有声音，请检查麦克风是否静音或选错了输入设备')
  turn.phase = 'request'
  deadline(turn, NET_TIMEOUT_MS, '语音请求超时，请稍后重试')
  const res = await request(turn, '/voice/talk', { audio, mime: 'audio/wav' })
  if (active !== turn) return
  if (!res?.ok) return finish(turn, res?.message || '语音服务请求失败，请重试')
  if (!res.audioB64) return finish(turn, '语音服务没有返回可播放的声音')
  turn.phase = 'playing'
  const el = turn.audio = new Audio('data:' + (res.mime || 'audio/wav') + ';base64,' + res.audioB64)
  const failed = () => finish(turn, '回答播放失败，请检查扬声器和输出设备')
  el.onended = () => finish(turn)
  el.onerror = failed
  deadline(turn, PLAY_TIMEOUT_MS, '回答播放超时，请检查扬声器和输出设备')
  try {
    if (turn.speaker && el.setSinkId) await el.setSinkId(turn.speaker)
  } catch {} // 设备失效时沿用系统默认输出
  if (active !== turn) return
  try { await el.play() } catch { return failed() }
  if (active !== turn) return
  state('speaking', el.duration)
  const duration = Number.isFinite(el.duration) ? el.duration * 1000 : 0
  deadline(turn, Math.min(60_000, Math.max(PLAY_TIMEOUT_MS, duration + 5000)), '回答播放超时，已停止')
}

window.__voiceStop = () => finish(active)
window.__voiceCfg = c => {
  if (!c || typeof c !== 'object') return
  cfg = { ...c, enabled: c.enabled !== false }
  if (!cfg.enabled) window.__voiceStop()
}
window.__voiceToggle = () => {
  if (!cfg.enabled) return
  if (active) {
    if (active.phase === 'recording') confirmRecording(active)
    else window.__voiceStop()
    return
  }
  const turn = active = { phase: 'preparing', chunks: [] }
  start(turn).catch(() => finish(turn, '语音服务未连接，未开始录音'))
}
window.addEventListener('pagehide', window.__voiceStop)
