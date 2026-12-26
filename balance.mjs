import { createHash } from 'node:crypto'

// 只接受 DeepSeek 余额接口的字段。上游的正文、报错和请求头一律不透给客户端。
const endpoint = 'https://api.deepseek.com/user/balance'
const failed = (reason, message) => ({ ok: false, reason, message })
const offline = () => failed('network', '连接 DeepSeek 失败，请稍后再试')
const invalid = () => failed('invalid-response', 'DeepSeek 暂未返回有效余额')
const expired = () => failed('cancelled', '余额查询已取消')
const currencySigns = { CNY: '¥', USD: '$' }

function money(value) {
  // 官方金额为十进制字符串，小额余额不要四舍五入成零，也不转换成浮点数。
  if (typeof value !== 'string' || !/^-?\d{1,16}(?:\.\d{1,16})?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  return whole + '.' + fraction.replace(/0+$/, '').padEnd(2, '0')
}

function toBalance(body) {
  const infos = body?.balance_infos
  if (typeof body?.is_available !== 'boolean' || !Array.isArray(infos) || !infos.length || infos.length > 2) return invalid()
  const balances = []
  for (const row of infos) {
    const currency = row?.currency
    if (!['CNY', 'USD'].includes(currency) || balances.some(b => b.currency === currency)) return invalid()
    const total = money(row.total_balance)
    const gifted = money(row.granted_balance)
    const paid = money(row.topped_up_balance)
    if (!total || !gifted || !paid) return invalid()
    balances.push({ currency, total, gifted, paid })
  }
  // 按币种分开，不换算或加总。旧版客户端仍可用 balance 和 currency 显示首项。
  const first = balances[0]
  const symbol = currencySigns[first.currency]
  const lines = balances.map(b => currencySigns[b.currency] + b.total)
  if (balances.length === 1) lines.push('充值  ' + symbol + first.paid, '赠金  ' + symbol + first.gifted)
  if (!body.is_available) lines.push('当前账户不可用')
  return { ok: true, text: lines.join('\n'), balance: first.total, currency: first.currency, available: body.is_available, balances }
}

async function query(key, request, cancel) {
  const timeout = AbortSignal.timeout(12_000)
  try {
    const response = await request(endpoint, {
      method: 'GET', headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
      redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.any([cancel, timeout]),
    })
    if (response.status !== 200) {
      await response.body?.cancel()
      switch (response.status) {
        case 401: return failed('unauthorized', 'DeepSeek 密钥无效，请检查后重启 DSH')
        case 403: return failed('forbidden', '此密钥无权查询 DeepSeek 余额')
        case 429: return failed('rate-limit', '查询过于频繁，请稍后再试')
        default: return failed('service', 'DeepSeek 暂时无法查询余额')
      }
    }
    if (Number(response.headers?.get('content-length')) > 16_384) {
      await response.body?.cancel()
      return invalid()
    }
    return toBalance(await response.json())
  } catch (error) {
    if (cancel.aborted) return expired()
    if (timeout.aborted || error?.name === 'TimeoutError') return failed('timeout', '查询余额超时，请稍后再试')
    return error?.name === 'SyntaxError' ? invalid() : offline()
  }
}

// 在获准的本地查询到达后才访问账户。并发点击共用请求，切换密钥不复用上一账户的结果。
export function createBalanceService({ getKey, request = globalThis.fetch, now = Date.now }) {
  let entry
  const read = () => String(getKey() || '').trim()
  function clear() {
    entry?.controller.abort()
    entry = undefined
  }
  async function check() {
    try {
      const key = read()
      if (!key || !/^sk-[\w-]{10,256}$/.test(key)) {
        clear()
        return key ? failed('invalid-key', '请检查 DeepSeek API 密钥格式')
          : failed('no-key', '请设置 DEEPSEEK_API_KEY 后重启 DSH')
      }
      const id = createHash('sha256').update(key).digest('hex')
      if (entry?.id === id && now() < entry.expires) return entry.promise
      clear()
      const current = entry = { id, controller: new AbortController(), expires: Infinity }
      current.promise = query(key, request, current.controller.signal).then(result => {
        if (entry !== current || read() !== key) return expired()
        current.expires = now() + (result.ok ? 30_000 : 5_000)
        return result
      })
      return await current.promise
    } catch {
      clear()
      return offline()
    }
  }
  return { check, clear, configured: () => Boolean(read()) }
}
