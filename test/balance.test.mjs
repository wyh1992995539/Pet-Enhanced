import test from 'node:test'
import assert from 'node:assert/strict'
import { createBalanceService } from '../balance.mjs'

const fake = 'sk-balance-fixture-only'
const item = { currency: 'CNY', total_balance: '110.00', granted_balance: '10.00', topped_up_balance: '100.00' }
const body = (row = item, available = true) => ({ is_available: available, balance_infos: [row] })
const response = () => Response.json(body())
const service = request => createBalanceService({ getKey: () => fake, request })

test('只访问固定的 HTTPS 余额接口，凭据只在 Authorization 头，拒绝跳转', async () => {
  const requests = []
  const b = service(async (url, init) => { requests.push({ url, init }); return response() })
  assert.equal(b.configured(), true)
  assert.equal(requests.length, 0, '初始化和读状态不查询余额')
  const value = await b.check()
  assert.equal(requests.length, 1)
  const [{ url, init }] = requests
  assert.equal(url, 'https://api.deepseek.com/user/balance')
  assert.equal(init.method, 'GET')
  assert.equal(init.body, undefined)
  assert.equal(init.redirect, 'error')
  assert.equal(init.credentials, 'omit')
  assert.equal(init.cache, 'no-store')
  assert.deepEqual(init.headers, { Authorization: 'Bearer ' + fake, Accept: 'application/json' })
  assert.ok(init.signal instanceof AbortSignal)
  assert.deepEqual(value, { ok: true, text: '¥110.00\n充值  ¥100.00\n赠金  ¥10.00',
    balance: '110.00', currency: 'CNY', available: true,
    balances: [{ currency: 'CNY', total: '110.00', paid: '100.00', gifted: '10.00' }] })
})

test('零余额和不可用状态正常显示，允许负数、小数，避免浮点数舍入', async () => {
  const row = { currency: 'USD', total_balance: '0', topped_up_balance: '0.000', granted_balance: '0.0' }
  const zero = await service(() => Response.json(body(row, false))).check()
  assert.equal(zero.ok, true)
  assert.equal(zero.available, false)
  assert.equal(zero.text, '$0.00\n充值  $0.00\n赠金  $0.00\n当前账户不可用')
  for (const amount of ['0.000023', '-0.20', '9007199254740993.01']) {
    const v = await service(() => Response.json(body({ ...row, total_balance: amount, topped_up_balance: amount }))).check()
    assert.equal(v.balance, amount)
    assert.ok(v.text.includes('$' + amount))
  }
})

test('多币种分开显示，不换汇或相加，未知字段不透传', async () => {
  const data = body()
  data.balance_infos.push({ ...item, currency: 'USD', total_balance: '0.50', detail: fake })
  const v = await service(() => Response.json({ ...data, account: fake })).check()
  assert.equal(v.text, '¥110.00\n$0.50')
  assert.equal(v.balances.length, 2)
  assert.ok(!JSON.stringify(v).includes(fake))
})

test('缺密钥、空白及异常格式都不请求网络', async () => {
  let calls = 0
  for (const key of [undefined, '', '   ', 'not-valid', fake + '\nX: injected']) {
    const b = createBalanceService({ getKey: () => key, request: () => { calls++; return response() } })
    assert.equal((await b.check()).ok, false)
  }
  assert.equal(calls, 0)
})

test('上游错误、异常、超时都只输出预设说明，拒绝执行额外重试', async () => {
  for (const [status, reason] of [[302, 'service'], [401, 'unauthorized'], [403, 'forbidden'], [429, 'rate-limit'], [500, 'service']]) {
    let calls = 0
    const b = service(() => {
      calls++
      return new Response(fake, { status, headers: { location: 'https://example.invalid/' + fake } })
    })
    const r = await b.check()
    assert.equal(r.reason, reason)
    assert.ok(!JSON.stringify(r).includes(fake))
    assert.equal(calls, 1)
  }
  for (const [name, reason] of [['TimeoutError', 'timeout'], ['TypeError', 'network']]) {
    const b = service(() => { throw Object.assign(Error(fake), { name }) })
    const r = await b.check()
    assert.equal(r.reason, reason)
    assert.ok(!JSON.stringify(r).includes(fake))
  }
})

test('不合法响应或缺少字段不会伪造余额，不展示服务器原始文案', async () => {
  for (const data of [{}, null, { balance_infos: [item] }, { is_available: true, balance_infos: [] },
    { ...body(), balance_infos: [item, item] }, body({ ...item, granted_balance: undefined }),
    body({ ...item, currency: 'EUR' }), body({ ...item, total_balance: '1.0\n' + fake }),
    body({ ...item, currency: 'toString' }), body({ ...item, total_balance: 3 }), body({ ...item, total_balance: '' })]) {
    const r = await service(() => Response.json(data)).check()
    assert.equal(r.reason, 'invalid-response')
    assert.ok(!JSON.stringify(r).includes(fake))
  }
  assert.equal((await service(() => new Response('oops')).check()).reason, 'invalid-response')
  assert.equal((await service(() => new Response('{}', { headers: { 'content-length': '20000' } })).check()).reason, 'invalid-response')
})

test('并发点击只请求一次，成功缓存 30 秒，失败只缓存 5 秒，切换账户立即失效', async () => {
  let calls = 0, now = 0, key = fake
  const b = createBalanceService({ now: () => now, getKey: () => key, request: () => {
    calls++
    return calls === 2 ? new Response('', { status: 429 }) : response()
  } })
  const values = await Promise.all([b.check(), b.check(), b.check()])
  assert.ok(values.every(v => v.ok))
  assert.equal(calls, 1)
  now = 29_999
  assert.ok((await b.check()).ok)
  assert.equal(calls, 1)
  now = 30_000
  assert.equal((await b.check()).reason, 'rate-limit')
  now += 4999
  assert.equal((await b.check()).reason, 'rate-limit')
  assert.equal(calls, 2)
  now++
  assert.ok((await b.check()).ok)
  key += '-second'
  assert.ok((await b.check()).ok)
  assert.equal(calls, 4)
  key = ''
  assert.equal((await b.check()).reason, 'no-key')
  assert.equal(calls, 4)
})

test('清空缓存或更换密钥后，不返回前一账户的迟到结果', async () => {
  for (const changeKey of [true, false]) {
    let key = fake, release, signal
    const b = createBalanceService({ getKey: () => key, request: (_, options) => {
      signal = options.signal
      return new Promise(resolve => { release = resolve })
    } })
    const value = b.check()
    if (changeKey) key += '-second'
    else { b.clear(); assert.equal(signal.aborted, true) }
    release(response())
    const result = await value
    assert.equal(result.reason, 'cancelled')
    assert.equal(result.balance, undefined)
  }
})
