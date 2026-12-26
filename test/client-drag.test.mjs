import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { setImmediate as flush } from 'node:timers/promises'

const main = new URL('../pet-client/main.js', import.meta.url)
const require = createRequire(main)
const run = new Function('require', '__dirname', 'process', 'Date', 'setTimeout', 'clearTimeout',
  'setInterval', 'clearInterval', 'fetch', readFileSync(main, 'utf8'))

// 真实客户端通过 IPC、长轮询和虚拟时钟驱动。只模拟 Electron 边界，不读写用户数据。
async function client({ releaseLand = true, dpi = 1, x = 800, y = 400, bounds } = {}) {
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
      now = next.due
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
  const ipcMain = Object.assign(new EventEmitter(), { handle() {} })
  const emit = (name, arg) => ipcMain.emit('pet:' + name, {}, arg)
  let renderer
  const reportSpan = (left, right, sender = renderer) => ipcMain.emit('pet:span', { sender }, left, right)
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
        renderer = this.webContents
        Object.assign(rect, { x, y: y + 264 - height, width, height })
      }
      webContents = Object.assign(new EventEmitter(), {
        send: name => messages.push(name),
        executeJavaScript: async js => { scripts.push(js) },
      })
      isDestroyed() { return false }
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
    if (name === 'node:child_process') return {}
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
  const fetch = async url => {
    if (url.includes('/events?')) return new Promise(resolve => { respond = resolve })
    return response({ ok: true, releaseLand, voiceTalk: { enabled: false } })
  }
  const proc = Object.assign(new EventEmitter(), { env: {}, platform: 'win32' })
  // 后台环境上报、闲置反应等 interval 不参与。拖动、动画和物理使用上面的 timeout。
  run(load, 'app', proc, class extends Date { static now() { return now } },
    schedule, task => timers.delete(task), () => ({}), () => {}, fetch)
  await flush()
  emit('fit', 264)
  return {
    rect, cursor, scripts, messages, moves, emit, tick, reportSpan,
    async wander() {
      respond(response({ events: [{ type: 'behavior', action: 'wander' }] }))
      await flush()
    },
  }
}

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
