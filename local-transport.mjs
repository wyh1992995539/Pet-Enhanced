import { createServer } from 'node:http'

// DSH 桌面版的面板使用浏览器会话。独立 Electron 只持有桌宠令牌，走单独的本机端口。
// 这里仅复用客户端需要的处理器，安装、启停、打包和面板写操作始终留在宿主。
const BASE = '/aurabot/api'
const GET = new Set([
  '/config', '/events', '/status', '/pet/status', '/client/status', '/balance',
  '/house/manifest', '/house/state', '/chat/history', '/voice/talk/config',
])
const POST = new Set([
  '/playback', '/focus', '/whisper', '/house/state', '/chat', '/chat/state',
  '/voice/talk', '/behavior/env', '/behavior/reaction', '/behavior/icon/act',
])
const asset = (key) => key.startsWith('/asset/') || key.startsWith('/audio/') || key === '/house/manifest'
const LOOPBACK = '127.0.0.1'

export function createLocalTransport({ api, enabled, publicBase, authorize, onReady }) {
  const handlers = new Map()
  const localRequests = new WeakSet()
  let server, baseUrl = null, disposed = false
  const active = () => Boolean(enabled && !disposed && !publicBase())

  function route(key, handler, options) {
    const off = api.route(key, handler, options)
    if (!enabled || disposed || options?.access || !(GET.has(key) || POST.has(key) || asset(key))) return off
    handlers.set(key, handler)
    return () => {
      if (handlers.get(key) === handler) handlers.delete(key)
      off?.()
    }
  }

  async function dispatch(req, res) {
    const reject = (status) => { res.writeHead(status, { 'Cache-Control': 'no-store' }); res.end() }
    try {
      const headers = req.headers
      if (!active() || !baseUrl || req.socket.remoteAddress !== LOOPBACK ||
          'http://' + headers.host !== baseUrl ||
          Object.keys(headers).some((k) => k === 'forwarded' || k.startsWith('x-forwarded-'))) return reject(403)
      if (!req.url.startsWith(BASE + '/')) return reject(404)
      const path = req.url.split('?', 1)[0].slice(BASE.length)
      const key = path === '/ext/pet/balance' ? '/balance' : path
      const handler = handlers.get(key)
      if (!handler) return reject(404)
      const media = asset(key)
      const origin = headers.origin
      // 小屋的 file:// 页面会预检清单请求。只允许已注册素材的只读请求通过预检。
      if (origin !== undefined) {
        if (!media || (origin !== 'null' && origin !== 'file://')) return reject(403)
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Vary', 'Origin')
        if (req.method === 'OPTIONS') {
          if (headers['access-control-request-method'] !== 'GET' ||
              headers['access-control-request-headers']?.toLowerCase() !== 'x-pet-token') return reject(403)
          res.setHeader('Access-Control-Allow-Methods', 'GET')
          res.setHeader('Access-Control-Allow-Headers', 'x-pet-token')
          res.writeHead(204)
          return res.end()
        }
      }
      const permitted = req.method === 'GET' ? media || GET.has(key) : req.method === 'POST' && POST.has(key)
      if (!permitted) return reject(405)
      const credential = headers['x-pet-token'] ?? (media ? new URL(req.url, baseUrl).searchParams.get('token') : null)
      if (!credential || !authorize(credential)) return reject(401)
      if (req.method === 'POST') {
        if (headers['content-type']?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') return reject(415)
        // 客户端用 JSON 字符串发送，必带长度。语音允许 16 MiB 音频的 base64 开销。
        if (headers['content-length'] === undefined) return reject(411)
        if (Number(headers['content-length']) > (key === '/voice/talk' ? 24 : 1) * 1024 * 1024) return reject(413)
        req.setEncoding('utf8')
      }
      res.setHeader('Cache-Control', 'no-store')
      localRequests.add(req)
      await handler(req, res)
    } catch {
      if (!res.headersSent) reject(500)
      else if (!res.writableEnded) res.destroy()
    }
  }

  function dispose() {
    disposed = true
    baseUrl = null
    handlers.clear()
    if (server?.listening) server.close()
    server?.closeAllConnections()
  }

  function start() {
    if (!active() || server) return
    server = createServer({ requestTimeout: 30_000, headersTimeout: 10_000 }, dispatch)
    server.on('error', (error) => {
      baseUrl = null
      api.log.warn('桌宠本机接口启动失败', error.code)
    })
    server.listen(0, LOOPBACK, () => {
      if (disposed) return server.close()
      baseUrl = 'http://' + LOOPBACK + ':' + server.address().port
      if (active()) onReady()
    })
    server.unref()
  }

  // 初次加载可能处在远端模式，后续清空 publicBaseUrl 才会启动本机端口。
  if (enabled) api.onDispose(dispose)
  return {
    get active() { return active() },
    get baseUrl() { return baseUrl },
    isLocal: (req) => localRequests.has(req),
    route, start,
  }
}
