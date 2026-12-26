import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'

const html = readFileSync(new URL('../pet-client/index.html', import.meta.url), 'utf8')
const page = new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1], { filename: 'index.html' })
const pack = {
  anims: Object.fromEntries(['idle', 'walk', 'wave', 'say', 'tap', 'busy', 'ok'].map(id => [id, `https://pet.invalid/${id}.webm`])),
  pools: { idle: ['idle'], speak: ['say'], click: ['tap'] },
  workStatus: { working: 'busy', success: 'ok' },
}

// 执行真实渲染脚本。只替代 DOM、时钟和解码器，媒体事件由各用例按顺序送达。
function renderer(t) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 10_000 })
  const nodes = {}
  const getElementById = id => nodes[id] ??= Object.assign(new EventTarget(), {
    style: { display: 'none' }, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false } },
  })
  const video = getElementById('anim')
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
  const api = new EventTarget()
  page.runInNewContext({
    window: api, document: Object.assign(new EventTarget(), { getElementById }),
    innerWidth: 280, innerHeight: 264, Date, setTimeout, clearTimeout, requestAnimationFrame() {},
  })
  api.__setPack(pack)
  playing()
  end()
  return { api, video, info: api.__playAnimInfo, playing, end, fail }
}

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
