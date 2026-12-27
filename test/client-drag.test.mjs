import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { setImmediate as flush } from 'node:timers/promises'

const main = new URL('../pet-client/main.js', import.meta.url)
const require = createRequire(main)
const run = new Function('require', '__dirname', 'process', 'Date', 'setTimeout', 'clearTimeout',
  'setInterval', 'clearInterval', 'fetch', readFileSync(main, 'utf8') + '\nreturn { cloudLayout, applyScale }')

// 真实客户端通过 IPC、长轮询和虚拟时钟驱动。只模拟 Electron 边界，不读写用户数据。
async function client({ releaseLand = true, dpi = 1, x = 800, y = 400, bounds, config = {} } = {}) {
  let now = 10_000
  const timers = new Set()
  const schedule = (fn, ms) => {
    const task = { fn, due: now + ms }
    timers.add(task)
    return task
  }
  function tick(ms) {
    const end = now + ms
    for (;;) {
      const next = [...timers].sort((a, b) => a.due - b.due)[0]
      if (!next || next.due > end) break
      timers.delete(next)
      now = Math.max(now, next.due)
      next.fn()
    }
    now = end
  }
  const area = { x: 0, y: 0, width: 1920, height: 1080 }
  const display = { bounds: bounds || area, workArea: area, scaleFactor: dpi }
  const cursor = { x: x + 140, y: y + 128 }
  const rect = {}
  const moves = []
  const scripts = []
  const messages = []
  const posts = []
  const commands = []
  const helper = Object.assign(new EventEmitter(), {
    stdout: new EventEmitter(),
    stdin: Object.assign(new EventEmitter(), { write: line => commands.push(line) }),
  })
  const ipcMain = Object.assign(new EventEmitter(), { handle() {} })
  const emit = (name, ...args) => ipcMain.emit('pet:' + name, { sender: renderer }, ...args)
  let renderer, window, zoom = 1
  const reportSpan = (left, right, sender = renderer, top) => ipcMain.emit('pet:span', { sender }, left, right, top)
  const electron = {
    ipcMain,
    app: Object.assign(new EventEmitter(), {
      requestSingleInstanceLock: () => true,
      whenReady: () => Promise.resolve(),
    }),
    screen: {
      getCursorScreenPoint: () => ({ ...cursor }),
      getAllDisplays: () => [display],
      getPrimaryDisplay: () => display,
      getDisplayNearestPoint: () => display,
    },
    BrowserWindow: class extends EventEmitter {
      constructor({ width, height }) {
        super()
        window = this
        renderer = this.webContents
        Object.assign(rect, { x, y: y + 264 - height, width, height })
      }
      webContents = Object.assign(new EventEmitter(), {
        getZoomFactor: () => zoom,
        setZoomFactor: factor => { zoom = factor },
        send: name => messages.push(name),
        executeJavaScript: async js => { scripts.push(js) },
      })
      isDestroyed() { return false }
      isVisible() { return !this.hidden }
      hide() { this.hidden = true; this.emit('hide') }
      show() { this.hidden = false; this.emit('show') }
      setAlwaysOnTop() {}
      setIgnoreMouseEvents() {}
      setResizable() {}
      loadFile() {}
      getPosition() { return [rect.x, rect.y] }
      getSize() { return [rect.width, rect.height] }
      getBounds() { return { ...rect } }
      setSize(width, height) { Object.assign(rect, { width, height }) }
      setPosition(x, y) { this.setBounds({ x, y }) }
      setBounds(bounds) {
        // 150% 缩放下模拟奇数 DIP 边缘向外取整。只改位置会反复使用上次放大的尺寸；
        // 同时传入目标宽高则每次最多偏 1 DIP。
        Object.assign(rect, bounds)
        if (dpi === 1.5) {
          rect.width += Math.abs(rect.x % 2)
          rect.height += Math.abs(rect.y % 2)
        }
        moves.push({ ...rect })
      }
    },
    Tray: class { setToolTip() {} isDestroyed() { return true } },
    nativeImage: { createFromBuffer() {} },
    session: { defaultSession: { setPermissionRequestHandler() {}, setPermissionCheckHandler() {} } },
  }
  const load = name => {
    if (name === 'electron') return electron
    if (name === 'node:child_process') return { spawn: () => helper }
    if (name === 'node:fs') return {
      readFileSync(file) {
        if (!file.endsWith('host.json')) throw new Error('fixture file not found')
        return JSON.stringify({ baseUrl: 'http://127.0.0.1:1234', token: 'a'.repeat(32), api: '/aurabot/api' })
      },
    }
    if (name.startsWith('./') || name === 'node:path') return require(name)
    throw new Error('Unexpected dependency ' + name)
  }
  let respond
  const response = data => ({ ok: true, json: async () => data })
  const fetch = async (url, options) => {
    if (url.includes('/events?')) return new Promise(resolve => { respond = resolve })
    if (options?.body) posts.push(JSON.parse(options.body))
    return response({ ok: true, releaseLand, voiceTalk: { enabled: false }, ...config })
  }
  const proc = Object.assign(new EventEmitter(), { env: {}, platform: 'win32' })
  // 仅手动触发鼠标轮询，避免后台环境上报。拖动、动画和物理使用上面的 timeout。
  let sampleCursor
  const interval = (fn, ms) => {
    if (ms === 400) sampleCursor = fn
    return {}
  }
  const { cloudLayout, applyScale } = run(load, 'app', proc, class extends Date { static now() { return now } },
    schedule, task => timers.delete(task), interval, () => {}, fetch)
  await flush()
  emit('fit', 264)
  async function events(...events) {
    await flush() // 先让上次长轮询的 sleep 回调注册下一次请求
    assert.ok(respond, '应当有等待中的长轮询')
    respond(response({ events }))
    respond = null
    await flush()
  }
  return {
    rect, cursor, scripts, messages, moves, emit, tick, reportSpan, cloudLayout, applyScale, window, posts, events, commands,
    helperReady: async () => { helper.stdout.emit('data', 'READY'); await flush() },
    wander: () => events({ type: 'behavior', action: 'wander' }),
    stall: ms => { now += ms },
    sample(ms, x = cursor.x) { now += ms; cursor.x = x; sampleCursor() },
  }
}

test('70% 页面缩放时三种紧凑云朵贴合实际头顶，拖动时仍然居中', async () => {
  const { cloudLayout, rect, reportSpan, window } = await client({ dpi: 1.5 })
  reportSpan(.1, .6, undefined, 85 / 264)
  for (const [mode, maxWidth, maxHeight] of [['chat', 370, 255], ['voice', 280, 160], ['bubble', 255, 150]]) {
    window.setPosition(rect.x + 3, rect.y + 5)
    const { above, bounds, anchor } = cloudLayout(mode)
    assert.ok(above && bounds.width <= maxWidth && bounds.height <= maxHeight)
    assert.equal(bounds.y + bounds.height, rect.y + 85)
    assert.equal(bounds.x + bounds.width / 2, rect.x + 98)
    assert.equal(anchor, .5)
  }
})

test('云朵定位兼容旧版轮廓，拒绝其他窗口和无效头顶坐标', async () => {
  const { cloudLayout, rect, reportSpan } = await client()
  for (const top of [undefined, NaN, Infinity, -1, 1, '0.3']) {
    reportSpan(.1, .6, undefined, top)
    reportSpan(.2, .8, {}, .5)
    const { bounds } = cloudLayout('chat')
    assert.equal(bounds.x + bounds.width / 2, rect.x + 98)
    assert.equal(bounds.y + bounds.height, rect.y + 8)
  }
})

test('顶部空间不足时云朵紧邻可见轮廓，靠屏幕两侧时避让角色', async () => {
  const { cloudLayout, rect, reportSpan, window } = await client({ x: 0, y: 0 })
  reportSpan(.1, .6, undefined, 85 / 264)
  for (const x of [0, 1620]) {
    window.setPosition(x, 0)
    const { bounds, above } = cloudLayout('chat')
    assert.equal(above, false)
    if (x === 0) assert.equal(bounds.x, rect.x + 168)
    else assert.equal(bounds.x + bounds.width, rect.x + 28)
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 1920)
  }
})

test('单次进入角色后指针不动，轮询超过两秒仍可摸摸，并遵守 30 秒冷却', async () => {
  const c = await client()
  const pats = () => c.posts.filter(p => p.kind === 'pat').length
  c.sample(0, 600) // 尚在角色外
  c.sample(411, 940)
  c.sample(1999)
  assert.equal(pats(), 0)
  c.sample(408)
  assert.equal(pats(), 1)
  c.sample(29_999)
  assert.equal(pats(), 1)
  c.sample(401)
  assert.equal(pats(), 2)
})

test('摸摸接受不等间隔小幅抖动，离开或在角色内大幅滑动后须重新计时', async () => {
  for (const excursion of [600, 1020]) {
    const c = await client()
    c.sample(0, 940)
    c.sample(810, excursion)
    c.sample(402, 940)
    c.sample(806, 945)
    c.sample(1180, 937)
    assert.ok(!c.posts.some(p => p.kind === 'pat'))
    c.sample(403, 938)
    assert.equal(c.posts.filter(p => p.kind === 'pat').length, 1)
  }
})

test('散步被拖动打断只回执一次，收进小屋后不能再次移动隐藏的桌面窗', async () => {
  const c = await client({ releaseLand: false })
  await c.wander()
  c.tick(160)
  c.emit('drag-start')
  c.emit('drag-end', false)
  await flush()
  assert.equal(c.posts.filter(p => p.reason === 'move-interrupted').length, 1)
  c.window.hide()
  const position = { ...c.rect }
  await c.wander()
  c.tick(640)
  assert.deepEqual(c.rect, position)
})

test('专注模式立即中断散步，屏蔽自动动作，保留面板强制试用', async () => {
  const config = { clickChase: true }
  const c = await client({ config })
  await c.wander()
  c.tick(160)
  config.focus = true
  await c.events({ type: 'focus', enabled: true })
  const position = { ...c.rect }
  c.tick(320)
  assert.deepEqual(c.rect, position)
  c.emit('click')
  await flush()
  assert.ok(!c.posts.some(p => p.kind === 'click'))
  await c.wander()
  c.tick(320)
  assert.deepEqual(c.rect, position)
  await c.events({ type: 'behavior', action: 'wander', force: true })
  c.tick(320)
  assert.notDeepEqual(c.rect, position)
})

test('自动散步不打断用户甩抛，失活的旧抛掷指令也不能打断拖动', async () => {
  const c = await client()
  c.emit('drag-start')
  const held = { ...c.rect }
  c.emit('throw', { vx: 900, vy: 350 })
  c.tick(160)
  assert.deepEqual(c.rect, held)
  c.emit('drag-end', true)
  await c.wander()
  c.tick(11_000)
  assert.equal(c.rect.x, held.x)
  assert.equal(c.rect.y + c.rect.height, 1080)
})

test('主线程长时间挂起后，散步超时不得瞬移到目标', async () => {
  const c = await client()
  await c.wander()
  c.tick(160)
  const previous = { ...c.rect }
  c.stall(95_000)
  c.tick(32)
  assert.deepEqual(c.rect, previous)
})

for (const action of ['chase_cursor', 'steal_cursor']) {
  test(action + ' 被拖动打断后，即使助手稍后才就绪也不能重新夹住鼠标', async () => {
    const c = await client()
    await c.events({ type: 'behavior', action })
    c.tick(16)
    await flush()
    c.tick(48)
    c.emit('drag-start')
    await c.helperReady()
    c.tick(128)
    assert.ok(!c.commands.some(s => s.includes('::Pin(')))
    assert.ok(c.posts.some(p => p.action === action && p.status === 'failed'))
  })
}

test('模拟助手就绪后，手动拖动立即终止追赶并保持指针释放', async () => {
  const c = await client()
  await c.events({ type: 'behavior', action: 'chase_cursor' })
  c.tick(16)
  await flush()
  await c.helperReady()
  c.tick(80)
  assert.ok(c.commands.at(-1).includes('::Pin('))
  c.emit('drag-start')
  assert.ok(c.commands.at(-1).includes('::Free('))
  const count = c.commands.length
  c.tick(320)
  assert.equal(c.commands.length, count)
})

test('渲染页先上报点击、再结束拖动时，仅显式开启点击追赶才会触发，慢拖不误触', async () => {
  for (const [config, moved, expected] of [
    [{}, false, false],
    [{ clickChase: true, behavior: { enabled: false } }, false, false],
    [{ clickChase: true }, true, false],
    [{ clickChase: true }, false, true],
  ]) {
    const c = await client({ config })
    c.emit('drag-start')
    if (moved) { c.cursor.x += 10; c.tick(16) }
    c.emit('click')
    await flush()
    assert.ok(!c.posts.some(p => p.kind === 'click'))
    c.emit('drag-end', true)
    await flush()
    assert.equal(c.posts.some(p => p.kind === 'click'), expected)
    assert.ok(!c.posts.some(p => p.reason === 'busy'))
  }
})

test('宽动画容纳默认包整帧，切换形象包和文字气泡保持舞台中心、脚底及云朵锚点', async () => {
  for (const zoom of [.7, 1]) {
    const { rect, emit, window, reportSpan, cloudLayout } = await client({ dpi: 1.5 })
    window.webContents.setZoomFactor(zoom)
    const start = { ...rect }
    const center = start.x + 140 * zoom
    const bottom = start.y + start.height
    emit('fit', 316, 52, true)
    const width = rect.width
    // 待机首帧包围盒 [213,426) × [63,330)，深度思考的气泡伸至 [94,552)。
    const k = 240 / 267
    assert.ok(width / zoom >= 640 * k)
    assert.ok(width / 2 > Math.max(319.5 - 94, 552 - 319.5) * k * zoom)
    reportSpan(.5 - 100 * zoom / width, .5 + 100 * zoom / width)
    for (const [h, padding] of [[368, 0], [316, 52]]) {
      emit('fit', h, padding, true)
      assert.equal(rect.width, width)
      assert.equal(rect.x + width / 2, center)
      assert.equal(rect.y + rect.height, bottom)
      const { bounds } = cloudLayout('chat')
      assert.equal(bounds.x + bounds.width / 2, center)
    }
    emit('fit', 264, 0, false)
    assert.deepEqual(rect, start)
  }
})

test('默认包随角色倍率缩放，透明区不会把人物推离原位', async () => {
  const { rect, emit, applyScale } = await client()
  emit('fit', 316, 52, true)
  const { width, height, x, y } = rect
  for (const scale of [.5, 1.25, 2, 1]) {
    applyScale(scale)
    assert.equal(rect.width, Math.round(width * scale))
    assert.equal(rect.height, Math.round(height * scale))
    assert.equal(rect.x + rect.width / 2, x + width / 2)
    assert.equal(rect.y + rect.height, y + height)
  }
})

test('拖动时暂缓换包，松手后宽动画的透明区仍能越过屏幕两侧', async () => {
  const { rect, emit, cursor, reportSpan, tick } = await client({ releaseLand: false })
  emit('drag-start')
  emit('fit', 316, 52, true)
  cursor.x += 50
  tick(48)
  assert.equal(rect.width, 280)
  emit('drag-end', false)
  const width = rect.width
  assert.equal(rect.x + width / 2, cursor.x)
  assert.ok(width > 280)
  reportSpan(.5 - 100 / width, .5 + 100 / width)
  for (const [x, center] of [[-2000, 100], [3000, 1820]]) {
    emit('drag-start')
    cursor.x = x
    tick(48)
    emit('drag-end', false)
    assert.equal(rect.width, width)
    assert.ok(Math.abs(rect.x + width / 2 - center) <= 1)
  }
})

test('透明的跳跃空间不挤占桌面，不改变上下边界和脚底', async () => {
  const { rect, cursor, emit, tick } = await client({ dpi: 1.5 })
  const bottom = rect.y + rect.height
  emit('fit', 316, 52)
  assert.equal(rect.y + rect.height, bottom)
  emit('drag-start')
  cursor.y = -600
  tick(200)
  assert.equal(rect.y + 52, 0)
  tick(200)
  emit('drag-end', false)
  tick(11_000)
  assert.equal(rect.y + rect.height, 1080)
  emit('fit', 264, 0)
  assert.equal(rect.y + rect.height, 1080)
})

test('只在首次触地时回传甩出速度，原地轻放不产生受惊信号', async () => {
  for (const vy of [0, 1450]) {
    const { emit, tick, scripts } = await client()
    emit('throw', { vx: 0, vy })
    const signals = () => scripts.filter(js => js.includes('__landReaction'))
    tick(64)
    assert.deepEqual(signals(), [])
    tick(11_000)
    assert.deepEqual(signals(), vy ? ['window.__landReaction?.(1450)'] : [])
  }
})

test('本地待机与行为大脑独立，遵守小动作禁用和隐藏状态', async () => {
  for (const [disabledActions, enabled] of [[[], true], [['idle_anim'], false]]) {
    const { scripts, window } = await client({ config: { naturalIdle: true, behavior: { enabled: false, disabledActions } } })
    const last = () => scripts.filter(js => js.includes('__setLife')).at(-1)
    const state = paused => 'window.__setLife?.(' + JSON.stringify({ enabled, paused, hover: true }) + ')'
    assert.equal(last(), state(false))
    window.hide()
    assert.equal(last(), state(true))
    window.show()
    assert.equal(last(), state(false))
  }
})

test('150% 缩放时靠右长拖再松手，窗口不越拖越大，落地不向左偏移', async () => {
  const { rect, cursor, messages, emit, tick } = await client({ dpi: 1.5, x: 1600 })
  emit('drag-start')
  for (let i = 0; i < 300; i++) {
    cursor.x = 1777 + (i % 2) * 2
    cursor.y = 529 + (i % 50) * 2
    if (i % 15 === 0) emit('drag-move')
    tick(16)
    assert.ok(Math.abs(rect.x - (cursor.x - 140)) <= 1, '拖动时保持抓取点')
    assert.ok(Math.abs(rect.width - 280) <= 1 && Math.abs(rect.height - 264) <= 1, '读回误差不能逐帧累积')
  }
  assert.equal(messages.filter(name => name === 'pet:dragged').length, 1)
  tick(240) // 停住再松手，排除水平甩抛初速
  emit('drag-end', false)
  tick(11_000)
  assert.ok(Math.abs(rect.x - 1639) <= 1, '落地时仍保持原横坐标')
  assert.ok(Math.abs(rect.width - 280) <= 1 && Math.abs(rect.height - 264) <= 1)
  assert.ok(rect.y >= 815, '确实落到了工作区底部')
})

test('拖住后鼠标暂停，服务端下发的散步不能抢走窗口', async () => {
  // 对照组确保同一条长轮询事件确实能引发移动。
  const idle = await client()
  const initial = { ...idle.rect }
  await idle.wander()
  idle.tick(640)
  assert.notDeepEqual(idle.rect, initial)
  const { rect, emit, tick, wander } = await client()
  emit('drag-start')
  const held = { ...rect }
  await wander()
  tick(640)
  assert.deepEqual(rect, held)
})

test('关闭松手落地时，拖动中的气泡高度变化在松手后补齐且脚底位置不变', async () => {
  const { rect, cursor, emit, tick } = await client({ releaseLand: false })
  emit('drag-start')
  cursor.y += 40
  tick(32)
  const bottom = rect.y + rect.height
  emit('fit', 360)
  emit('drag-end', false)
  tick(1000)
  assert.equal(rect.height, 360)
  assert.equal(rect.y + rect.height, bottom)
})

test('落地过程和停稳使用同一底边，原地松手不下沉再跳回', async () => {
  const { rect, emit, tick, moves } = await client({ y: 400 })
  emit('drag-start')
  emit('drag-end', false)
  tick(11_000)
  assert.equal(rect.y + rect.height, 1080)
  assert.equal(Math.max(...moves.map(m => m.y + m.height)), 1080)
  moves.length = 0
  emit('drag-start')
  emit('drag-end', true)
  tick(500)
  assert.ok(moves.every(m => m.y === rect.y))
})

test('首帧尚未上报时，靠右甩出和最终停靠都保留整窗保护', async () => {
  const { moves, emit, tick } = await client({ x: 1637, y: 792 })
  emit('throw', { vx: 850, vy: 500 })
  tick(11_000)
  // 子步可能在同一帧内触边后已经往回走，检查所有实际呈现帧以及反弹方向。
  assert.ok(moves.every(m => m.x + m.width <= 1920))
  assert.ok(moves.at(-1).x < 1637)
})

for (const side of ['左','右']) {
  test('页面缩放 70% 时允许透明区域越过' + side + '边，快速松手和落地不再把角色推回', async () => {
    const { cursor, rect, emit, tick, reportSpan } = await client({dpi: 1.5})
    // 280 DIP 的窗口内查看 400 CSS 像素。含按压余量的轮廓为 [40,240]，左右留白不同。
    reportSpan(40/400, 240/400)
    const target = side === '左' ? -28 : 1920 - 168
    emit('drag-start')
    for (let i=0; i<24; i++) {
      cursor.x += side === '左' ? -40 : 40
      tick(16)
    }
    assert.equal(rect.x, target)
    emit('drag-end', false)
    tick(11_000)
    assert.equal(rect.x, target)
    assert.equal(rect.y, 816)
    emit('drag-start')
    cursor.x += side === '左' ? 60 : -60
    tick(32)
    assert.equal(rect.x, target + (side === '左' ? 60 : -60))
    emit('drag-end', false)
  })
}

test('拒绝其他窗口与非法轮廓，不会把桌宠拖出屏幕', async () => {
  const { emit, rect, reportSpan } = await client()
  reportSpan(.1, .6, {})
  reportSpan(0, NaN)
  reportSpan(.6, .4)
  reportSpan(-.1, .3)
  emit('move', { x: 1900, y: 200 })
  assert.equal(rect.x, 1640)
})

test('分数缩放下即使显示器报告范围小于工作区，拖动仍能到达工作区右边', async () => {
  const { emit, rect, reportSpan, cursor, tick } = await client({
    dpi: 1.25, bounds: { x: 0, y: 0, width: 1536, height: 864 },
  })
  reportSpan(.1, .6)
  emit('drag-start')
  cursor.x = 1919
  tick(300)
  assert.equal(rect.x + 168, 1920)
  emit('drag-end', false)
  tick(11_000)
  assert.equal(rect.x + 168, 1920)
})

for (const [surface, y, vy] of [['地面', 750, 1800], ['顶部', 64, -1800]]) {
  test('高速撞' + surface + '时只有落地才触发挤压动画', async () => {
    const { rect, emit, tick, scripts } = await client({ y })
    emit('throw', { vx: 0, vy })
    tick(64)
    const contactY = rect.y
    tick(48)
    assert.ok(vy > 0 ? rect.y < contactY : rect.y > contactY, '确实撞击并反弹')
    assert.equal(scripts.some(s => s.includes('window.__squash(')), vy > 0)
  })
}
