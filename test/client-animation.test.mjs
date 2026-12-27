import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, Script } from 'node:vm'

const html = readFileSync(new URL('../pet-client/index.html', import.meta.url), 'utf8')
const page = new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1], { filename: 'index.html' })
const life = new Script(readFileSync(new URL('../pet-client/life.js', import.meta.url), 'utf8'), { filename: 'life.js' })
const pack = {
  anims: Object.fromEntries(['idle', 'walk', 'wave', 'say', 'tap', 'busy', 'ok'].map(id => [id, `https://pet.invalid/${id}.webm`])),
  pools: { idle: ['idle'], speak: ['say'], click: ['tap'] },
  workStatus: { working: 'busy', success: 'ok' },
}
const labels = {
  idle: '待机呼吸休闲', code: '写代码', tap: '点击回应-开心跃动',
  shy: '点击回应-害羞惊讶', laugh: '点击回应-挠痒咯咯笑', pout: '点击回应-傲娇生气',
  lifted: '被鼠标拖拽悬空反馈', startled: '被吓一跳',
}
const lifePack = {
  ...pack, labels,
  anims: { ...pack.anims, ...Object.fromEntries(Object.keys(labels).map(id => [id, `https://pet.invalid/${id}.webm`])) },
}
const enabled = { enabled: true, paused: false, hover: true }

// 执行真实渲染脚本。只替代 DOM、时钟和解码器，媒体事件由各用例按顺序送达。
function renderer(t, initialPack = pack, petBridge) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: new Date(2026, 0, 7, 9, 10).getTime() })
  const nodes = {}
  const getElementById = id => nodes[id] ??= Object.assign(new EventTarget(), {
    style: { display: 'none' }, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false } },
  })
  const video = getElementById('anim')
  const stage = getElementById('stage')
  stage.offsetLeft = 20
  stage.getBoundingClientRect = () => ({ top: 12, left: 20, width: 240, height: 240 })
  Object.defineProperty(video, 'src', {
    get() { return this.currentSrc },
    set(url) {
      Object.assign(this, { currentSrc: url, error: null, ended: false, currentTime: 0, readyState: 0, paused: true })
    },
  })
  video.src = ''
  video.removeAttribute = key => { if (key === 'src') video.src = '' }
  video.pause = () => { video.paused = true }
  video.play = async () => { video.paused = video.ended = false }
  function signal(type) {
    const event = new Event(type)
    video.dispatchEvent(event)
    video['on' + type]?.(event)
    t.mock.timers.tick(0)
  }
  function playing() {
    video.readyState = 4
    signal('playing')
  }
  function end() {
    if (video.readyState < 4) playing()
    video.ended = video.paused = true
    signal('ended')
  }
  function fail(code = 4) {
    video.error = { code }
    signal('error')
  }
  const api = Object.assign(new EventTarget(), { petBridge })
  const context = createContext({
    window: api, document: Object.assign(new EventTarget(), { getElementById }),
    innerWidth: 280, innerHeight: 264, Date, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame() {},
  })
  life.runInContext(context)
  page.runInContext(context)
  function pointer(type, clientX = 140, clientY = 120) {
    const event = Object.assign(new Event(type), { button: 0, pointerId: 1, clientX, clientY })
    stage.dispatchEvent(event)
  }
  api.__setPack(initialPack)
  playing()
  end()
  return { api, video, info: api.__playAnimInfo, playing, end, fail, pointer, stage, bubble: nodes.bubble, context }
}

test('默认包保留思考气泡空间，切换动作不改窗宽，普通气泡跟随舞台和屏幕边界', t => {
  const fits = []
  let area
  const { api, stage, bubble, context } = renderer(t, pack, {
    fitWindow: (...args) => fits.push(args),
    onBubbleArea: fn => { area = fn },
  })
  assert.deepEqual(fits.pop(), [264, 0, false])
  api.__setPack({
    labels: { 'anim-058': '待机呼吸休闲', 'anim-076': '深度思考碎碎念' },
    anims: { 'anim-058': 'file:///rest.webm', 'anim-076': 'file:///think.webm' },
    pools: { idle: ['anim-058'] },
  })
  assert.deepEqual(fits.pop(), [316, 52, true])
  context.innerWidth = 600
  stage.offsetLeft = 180
  api.dispatchEvent(new Event('resize'))
  assert.equal(bubble.style.left, '180px')
  assert.equal(api.__playAnim('anim-076'), true)
  assert.equal(fits.length, 0)
  bubble.classList.contains = name => name === 'show'
  bubble.offsetHeight = 80
  area(.35, 1)
  assert.equal(bubble.style.left, '212px')
  assert.deepEqual(fits.pop(), [364, 0, true])
  area(0, .65)
  assert.equal(bubble.style.left, '148px')
  bubble.classList.contains = () => false
  stage.offsetLeft = 20
  api.__setPack(pack)
  assert.deepEqual(fits.pop(), [264, 0, false])
  assert.equal(bubble.style.left, '20px')
})

test('自然待机按时段选片，播完先回呼吸立绘，再次空闲才继续', t => {
  const { api, info, end } = renderer(t, lifePack)
  api.__setLife(enabled)
  assert.equal(info().kind, 'still')
  t.mock.timers.tick(175_000)
  assert.equal(info().kind, 'idle')
  assert.equal(info().anim, 'code')
  end()
  assert.equal(info().anim, 'idle')
  end()
  assert.equal(info().kind, 'still')
})

test('专注时撤销已排好的自然待机，解除后恢复', t => {
  const { api, info } = renderer(t, lifePack)
  api.__setLife(enabled)
  api.__setLife({ ...enabled, paused: true })
  t.mock.timers.tick(175_000)
  assert.equal(info().kind, 'still')
  api.__setLife(enabled)
  t.mock.timers.tick(175_000)
  assert.equal(info().anim, 'code')
  api.__setLife({ ...enabled, paused: true })
  assert.equal(info().anim, 'idle')
  api.__playAnim('wave')
  api.__setLife(enabled)
  api.__setLife({ ...enabled, paused: true })
  assert.equal(info().anim, 'wave')
})

for (const [kind, activate] of [
  ['work', api => api.__setWork('working')],
  ['move', api => api.__startMoveAnim('walk')],
  ['menu', api => api.__playAnim('wave')],
]) {
  test(`自然待机和高速落地不能打断 ${kind}`, t => {
    const { api, info } = renderer(t, lifePack)
    api.__setLife(enabled)
    activate(api)
    t.mock.timers.tick(175_000)
    api.__landReaction(1450)
    assert.equal(info().kind, kind)
  })
}

test('按头、脸、身体映射实际动画，连续摸头逐步变换反应', t => {
  const { api, info } = renderer(t, lifePack)
  api.__setLife(enabled)
  for (const [zone, anim] of [['head', 'tap'], ['head', 'shy'], ['head', 'pout'], ['face', 'shy'], ['body', 'laugh']]) {
    t.mock.timers.tick(500)
    api.__playClick(zone, false)
    assert.equal(info().kind, 'click')
    assert.equal(info().anim, anim)
  }
})

test('头部悬停离开后取消，停留后只回应一次；实际点脸和身体仍可接续', t => {
  const { api, info, pointer, end } = renderer(t, lifePack)
  api.__setLife(enabled)
  pointer('pointermove', 140, 60)
  t.mock.timers.tick(1000)
  pointer('pointerleave')
  t.mock.timers.tick(2000)
  assert.equal(info().kind, 'still')
  pointer('pointermove', 140, 60)
  t.mock.timers.tick(2000)
  assert.equal(info().anim, 'tap')
  end()
  end()
  pointer('pointermove', 140, 60)
  t.mock.timers.tick(2000)
  assert.equal(info().kind, 'still')
  for (const [y, anim] of [[120, 'shy'], [210, 'laugh']]) {
    pointer('pointerdown', 140, y)
    pointer('pointerup', 140, y)
    assert.equal(info().anim, anim)
    t.mock.timers.tick(500)
  }
})

test('越过拖拽阈值才悬空，松手恢复，只有高速落地才受惊', t => {
  const { api, info, pointer, end } = renderer(t, lifePack)
  api.__setLife(enabled)
  pointer('pointerdown')
  pointer('pointermove', 143)
  assert.equal(info().kind, 'still')
  pointer('pointermove', 180)
  assert.equal(info().kind, 'drag')
  assert.equal(info().anim, 'lifted')
  end()
  assert.equal(info().kind, 'drag')
  pointer('pointerup', 180)
  assert.equal(info().anim, 'idle')
  end()
  api.__landReaction(150)
  assert.equal(info().kind, 'still')
  api.__landReaction(1450)
  assert.equal(info().kind, 'land')
  assert.equal(info().anim, 'startled')
  end()
  assert.equal(info().anim, 'idle')
})

test('旧包没有中文标签时保留点击池，拖动和落地不乱选素材', t => {
  const { api, info, pointer, end } = renderer(t)
  api.__setLife(enabled)
  api.__playClick('face', false)
  assert.equal(info().anim, 'tap')
  end()
  end()
  pointer('pointerdown')
  pointer('pointermove', 180)
  pointer('pointerup', 180)
  api.__landReaction(1450)
  t.mock.timers.tick(175_000)
  assert.equal(info().kind, 'still')
})

test('云朵显示正文时，桌宠主窗仍能播放指定动作并传回回执', t => {
  const { api, info, end } = renderer(t)
  api.__startMoveAnim('walk')
  const played = api.__cloudAnimation(['happy', 'wave', 'ack-7', 'whisper'])
  assert.equal(played.anim, 'wave')
  assert.equal(played.playbackId, 'ack-7')
  assert.equal(info().kind, 'speak')
  end()
  assert.equal(info().anim, 'walk')
  assert.equal(api.__cloudAnimation(['neutral', '', '', 'work']), null)
  assert.equal(info().kind, 'move')
})

for (const kind of ['menu', 'speak']) {
  test(`移动中插播 ${kind}，播完继续走动`, t => {
    const { api, info, end } = renderer(t)
    api.__startMoveAnim('walk')
    if (kind === 'menu') api.__playAnim('wave')
    else api.__bubble('你好')
    assert.equal(info().kind, kind)
    end()
    assert.equal(info().kind, 'move')
    assert.equal(info().anim, 'walk')
  })
}

test('停步只收走动动画，同名的菜单点播应继续', t => {
  const { api, info } = renderer(t)
  api.__startMoveAnim('walk')
  api.__playAnim('walk')
  api.__stopMoveAnim()
  assert.equal(info().kind, 'menu')
})

test('踏步素材也在待机池时，停步不能把仍在播放的视频标为定格', t => {
  const { api, video, info, playing } = renderer(t)
  api.__startMoveAnim('idle')
  playing()
  api.__stopMoveAnim()
  assert.notEqual(info().kind, 'move')
  if (info().kind === 'still') assert.equal(video.paused, true)
})

test('工作中点播结束后恢复工作', t => {
  const { api, info, end } = renderer(t)
  api.__setWork('working')
  api.__playAnim('wave')
  end()
  assert.equal(info().kind, 'work')
  assert.equal(info().anim, 'busy')
})

test('工作中开始走动先播踏步，停步后恢复工作动画', t => {
  const { api, info } = renderer(t)
  api.__setWork('working')
  api.__startMoveAnim('walk')
  assert.equal(info().kind, 'move')
  assert.equal(info().anim, 'walk')
  api.__stopMoveAnim()
  assert.equal(info().kind, 'work')
  assert.equal(info().anim, 'busy')
})

test('工作动画播放中换包，当前档位立即使用新映射', t => {
  const { api, info, playing } = renderer(t)
  api.__setWork('working')
  playing()
  assert.equal(info().anim, 'busy')
  api.__setPack({ ...pack, workStatus: { working: 'wave' } })
  assert.equal(info().kind, 'work')
  assert.equal(info().anim, 'wave')
})

test('只更新任务文案不重播同一档位', t => {
  const { api, video, playing } = renderer(t)
  api.__setWork('working', '甲')
  playing()
  video.currentTime = 0.6
  api.__setWork('working', '乙')
  assert.equal(video.currentTime, 0.6)
})

test('点播期间收到的工作状态等到播完再接手', t => {
  const { api, info, end } = renderer(t)
  api.__playAnim('wave')
  api.__setWork('working')
  assert.equal(info().kind, 'menu')
  end()
  assert.equal(info().anim, 'busy')
})

test('完工文字气泡保留终态动画，播一次后回待机', t => {
  const { api, info, end } = renderer(t)
  api.__setWork('success')
  api.__bubble('完成', '', 7, '', '', '干完啦', null, false, 'work')
  assert.equal(info().anim, 'ok')
  end()
  assert.equal(info().anim, 'idle')
})

test('摸摸优先选包内动作，缺省用点击池，不能打断手动点播', t => {
  const { api, info, end } = renderer(t)
  const pat = anim => api.__bubble('摸摸', '', 7, anim, '', '行为', null, false, 'pat')
  pat('')
  assert.equal(info().anim, 'tap')
  end()
  pat('wave')
  assert.equal(info().anim, 'wave')
  api.__playAnim('ok')
  pat('wave')
  assert.equal(info().anim, 'ok')
})

test('重复点播同一段从头开始', t => {
  const { api, video, playing } = renderer(t)
  api.__playAnim('wave')
  playing()
  video.currentTime = 0.7
  api.__playAnim('wave')
  assert.equal(video.currentTime, 0)
})

test('换包后相同 ID 必须使用新地址', t => {
  const { api, video } = renderer(t)
  api.__playAnim('wave')
  const wave = 'https://pet.invalid/new/wave.webm'
  api.__setPack({ ...pack, anims: { ...pack.anims, wave } })
  api.__playAnim('wave')
  assert.equal(video.src, wave)
})

test('唯一的点击动画重试仍失败，默认关闭轮播时也能回到可用待机', t => {
  const { api, info, fail } = renderer(t)
  api.__playClick()
  fail()
  assert.equal(info().anim, 'tap')
  fail()
  assert.equal(info().anim, 'idle')
})

test('待机池全部失败，关闭轮播时五分钟冷却后也能自动恢复立绘', t => {
  const { api, video, info, fail, end } = renderer(t)
  api.__playIdleOnce()
  fail()
  fail()
  t.mock.timers.tick(299_000)
  assert.equal(video.paused, true)
  t.mock.timers.tick(2_000)
  assert.equal(info().anim, 'idle')
  assert.equal(video.paused, false)
  end()
  assert.equal(info().kind, 'still')
})

test('A 首次失败后迅速切到 B 再切回 A，新的 A 仍有独立重试机会', t => {
  const { api, info, fail } = renderer(t)
  api.__playAnim('wave')
  fail()
  api.__playAnim('walk')
  api.__playAnim('wave')
  fail()
  assert.equal(info().anim, 'wave')
  fail()
  assert.equal(info().anim, 'idle')
})

test('唯一待机素材每次起播后都解码失败时，不能立即无限重播', t => {
  const { api, video, playing, fail } = renderer(t)
  api.__playIdleOnce()
  assert.equal(video.paused, false)
  for (let i = 0; i < 8 && !video.paused; i++) {
    playing()
    video.currentTime = 0.4
    fail(3)
  }
  assert.equal(video.paused, true)
})
