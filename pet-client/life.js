// 纯本地选片。使用形象包的中文原名，只返回候选动画，不移动桌宠或调用行为接口。
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.PetLife = factory()
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict'

  const rest = '待机呼吸休闲'
  const night = ['原地小憩沉眠', '哈欠连天', rest]
  const calm = [rest, '东张西望', '超大伸懒腰']
  const play = ['原地专心玩魔方', '撸猫', '荡秋千', '原地蹲下玩玩具汽车']
  // 时段按本机小时划分，右端点不含在内。
  const periods = [
    [6, night],
    [9, ['晨间刷牙', '吃早餐', '超大伸懒腰']],
    [11, ['写代码', '轻快记录']],
    [14, ['吃午餐', '原地小憩沉眠']],
    [17, ['哈欠连天', '超大伸懒腰', '轻快记录']],
    [20, ['吃晚餐', '悠闲哼歌']],
    [23, ['悠闲哼歌', '照镜子', '撸猫']],
    [24, night],
  ]
  const holiday = { '1-1': '写福字', '10-31': '讨糖南瓜灯', '12-24': '装点圣诞树', '12-25': '拆礼物' }
  const once = new Set(['晨间刷牙', '吃早餐', '吃午餐', '吃晚餐', ...Object.values(holiday)])
  const happy = '点击回应-开心跃动'
  const shy = '点击回应-害羞惊讶'
  const laugh = '点击回应-挠痒咯咯笑'
  const wave = '点击回应-元气挥手'
  const pout = '点击回应-傲娇生气'

  function createLife({ random = Math.random } = {}) {
    let day = ''
    const seenToday = new Set()
    const recent = []
    let lastHead = -Infinity, headCount = 0, lastPout = -Infinity

    function idle({ now = Date.now(), available, quietFor = 0, first = false }) {
      const date = new Date(now)
      const today = date.toDateString()
      if (today !== day) { day = today; seenToday.clear(); recent.length = 0 }
      const [, period] = periods.find(([until]) => date.getHours() < until)
      const special = holiday[(date.getMonth() + 1) + '-' + date.getDate()]
      const canPlay = name => !seenToday.has(name) && available(name)
      let prefer = period
      if (period !== night && !first) {
        if (special && canPlay(special) && random() < 0.08) prefer = [special]
        else if (quietFor >= 300_000 && random() < 0.35) prefer = play
        else if (random() >= 0.5) prefer = calm
      }
      // 优先避开最近两段。素材不足时宁可留在原位，不拿说话、移动或系统反馈补位。
      const fallback = period === night ? night : [...new Set([...period, ...calm])]
      const fresh = names => names.filter(name => !recent.includes(name) && canPlay(name))
      let options = fresh(prefer)
      if (!options.length) options = fresh(fallback)
      if (!options.length) options = fallback.filter(name => name !== recent.at(-1) && canPlay(name))
      if (!options.length) { recent.length = 0; return '' }
      const name = options[Math.floor(random() * options.length)]
      if (once.has(name)) seenToday.add(name)
      recent.push(name)
      if (recent.length > 2) recent.shift()
      return name
    }

    function touch({ now = Date.now(), available, zone, hover = false }) {
      // 悬停只做轻回应，不计入连续摸头；短时间内至多闹一次小脾气。
      if (hover) return [zone === 'head' ? happy : shy, wave].find(available) || ''
      if (zone !== 'head') {
        headCount = 0
        return (zone === 'face' ? [shy, wave, happy] : [laugh, happy, wave]).find(available) || ''
      }
      headCount = now >= lastHead && now - lastHead <= 12_000 ? headCount + 1 : 1
      lastHead = now
      if (headCount >= 3 && now - lastPout >= 30_000 && available(pout)) {
        lastPout = now
        headCount = 0
        return pout
      }
      return (headCount % 2 ? [happy, wave, shy] : [shy, laugh, wave]).find(available) || ''
    }

    function delay(rate = 1, now = Date.now()) {
      const pace = Math.min(2, Math.max(0.5, Number(rate) || 1))
      const hour = new Date(now).getHours()
      return Math.round((40_000 + random() * 45_000) * (hour >= 23 || hour < 6 ? 2 : 1) / pace)
    }

    return { idle, touch, delay }
  }
  return { createLife }
})
