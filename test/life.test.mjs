import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import life from '../pet-client/life.js'

const at = (hour, day = 26) => new Date(2026, 11, day, hour).getTime()
const available = () => true
const fixed = () => life.createLife({ random: () => 0 })

test('渲染页可独立加载选片逻辑，白天与夜间间隔服从动作倍率', () => {
  const window = {}
  runInNewContext(readFileSync(new URL('../pet-client/life.js', import.meta.url), 'utf8'), { window })
  const actor = window.PetLife.createLife({ random: () => 0 })
  assert.equal(actor.delay(1, at(6)), 40_000)
  assert.equal(actor.delay(1, at(23)), 80_000)
  assert.equal(actor.delay(2, at(5)), 40_000)
  assert.equal(actor.delay(0.5, at(12)), 80_000)
  assert.equal(actor.delay(5, at(12)), 20_000)
  assert.equal(life.createLife({ random: () => 0.99 }).delay(1, at(22)), 84_550)
})

test('首次按本机时段挑选，夜间安静，满五分钟后白天才加入玩耍', () => {
  for (const [hour, label] of [
    [5, '原地小憩沉眠'], [6, '晨间刷牙'], [9, '写代码'], [11, '吃午餐'],
    [14, '哈欠连天'], [17, '吃晚餐'], [20, '悠闲哼歌'], [23, '原地小憩沉眠'],
  ]) assert.equal(fixed().idle({ now: at(hour), available, first: true, quietFor: 600_000 }), label)
  const idle = (hour, quietFor) => fixed().idle({ now: at(hour), quietFor, available })
  assert.notEqual(idle(10, 299_999), '原地专心玩魔方')
  assert.equal(idle(10, 300_000), '原地专心玩魔方')
  assert.equal(idle(1, 600_000), '原地小憩沉眠')
})

test('不重复最近两段，午餐和节日动作一天最多一次，跨日可重新选用', () => {
  const actor = fixed()
  const pick = day => actor.idle({ now: at(12, day), available })
  const day = Array.from({ length: 10 }, () => pick(25))
  assert.equal(day[0], '拆礼物')
  assert.equal(day.filter(name => name === '拆礼物').length, 1)
  assert.equal(day.filter(name => name === '吃午餐').length, 1)
  for (let i = 2; i < day.length; i++) assert.ok(!day.slice(i - 2, i).includes(day[i]))
  assert.equal(actor.idle({ now: at(12, 26), available, first: true }), '吃午餐')
  assert.equal(fixed().idle({ now: at(12, 24), available }), '装点圣诞树')
})

test('缺素材时不取无关动画，候选只有一段时留出安静间隔', () => {
  const actor = fixed()
  const none = name => ['被鼠标拖拽悬空反馈', '原地漂浮踏步', '余额-金袋叮当'].includes(name)
  assert.equal(actor.idle({ now: at(12), available: none }), '')
  assert.equal(actor.touch({ now: at(12), zone: 'head', available: none }), '')
  const single = () => actor.idle({ now: at(12), available: name => name === '东张西望' })
  assert.deepEqual([single(), single(), single()], ['东张西望', '', '东张西望'])
})

test('点击分区，连续摸头先开心再害羞，第三次闹脾气，悬停不积累，冷却后恢复', () => {
  const actor = fixed()
  const tap = (seconds, zone = 'head', hover = false) =>
    actor.touch({ now: at(10) + seconds * 1000, zone, available, hover })
  const happy = '点击回应-开心跃动'
  const shy = '点击回应-害羞惊讶'
  const pout = '点击回应-傲娇生气'
  assert.equal(tap(0, 'body'), '点击回应-挠痒咯咯笑')
  assert.equal(tap(1, 'face'), shy)
  for (let i = 2; i < 6; i++) assert.equal(tap(i, 'head', true), happy)
  assert.deepEqual([tap(6), tap(10), tap(15)], [happy, shy, pout])
  for (const i of [16, 18, 21, 24]) assert.notEqual(tap(i), pout)
  assert.deepEqual([tap(40), tap(44), tap(48)], [happy, shy, pout])
  assert.deepEqual([tap(70), tap(85)], [happy, happy])
})
