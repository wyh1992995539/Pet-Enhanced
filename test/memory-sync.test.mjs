import assert from 'node:assert/strict'
import test from 'node:test'
import { createPetMemory } from '../memory-sync.mjs'

function setup() {
  const cfg = { ownerQQ: '100001', botQQ: '100002', persona: { current: 'sea' }, memory: {}, modules: {} }
  const settings = { petMemorySync: true }
  const chat = { kind: 'private', userId: cfg.ownerQQ, chatId: 'private:' + cfg.ownerQQ }
  const hooks = {}, facts = [], commands = []
  const mem = {
    remembers: () => true,
    add: row => { facts.push(row) },
    handleCommand: (chat, text) => commands.push(text),
    recallHint: () => '长期偏好',
  }
  const hub = { memoryResetAt: () => 0, personaOf: () => cfg.persona.current, chatOfSession: () => chat.chatId }
  const api = {
    config: () => cfg, settings: () => settings, use: () => mem,
    on: (name, fn) => { hooks[name] = fn }, onDispose: fn => { hooks.close = fn },
    core: { hub },
  }
  const sync = createPetMemory(api)
  const ask = (extra = {}) => hooks.prompt([], { chat, senderId: cfg.ownerQQ, queryText: '继续', sessionId: 's', ...extra })
  return { cfg, settings, hooks, mem, api, facts, commands, hub, sync, ask }
}

test('切换身份、清理记忆、卸载或停用后，不接收旧轮次的迟到回复', () => {
  for (const change of [
    e => { e.cfg.ownerQQ = '100099' }, e => { e.cfg.botQQ = '100099' },
    e => { e.cfg.persona.current = 'snow' }, e => { e.cfg.persona.dataOwner = 'snow' },
    e => { e.hub.memoryResetAt = () => 123 }, e => { e.cfg.debug = true },
    e => { e.cfg.safeMode = true }, e => { e.cfg.memory.enabled = false },
    e => { e.cfg.modules.memory = { enabled: false } }, e => { e.cfg.enabled = false },
    e => { e.mem.remembers = () => false }, e => { e.settings.petMemorySync = false },
    e => { e.api.use = () => null }, e => { e.hooks.close() },
  ]) {
    const e = setup()
    const s = e.sync.current()
    e.sync.finish(s, 'voice', '树下有什么', '秋千')
    assert.ok(e.ask().length)
    change(e)
    e.sync.finish(s, 'text', '我喜欢看海', '好呀')
    assert.deepEqual(e.facts, [], String(change))
    assert.equal(e.sync.context(s, 'voice'), '')
    assert.equal(e.sync.status().recent, 0)
  }
})

test('仅接入主人私聊，跳过外部来源、混合发言者、其他人格和敏感输入', () => {
  const { sync, ask, hub, hooks, cfg } = setup()
  const s = sync.current()
  sync.finish(s, 'voice', '下雨了吗', '外面是晴天')
  assert.match(ask()[0].text, /晴天/)
  for (const extra of [
    { senderId: undefined }, { senderId: '777' }, { speakers: [cfg.ownerQQ, '777'] }, { extraSenders: ['777'] },
    { assertAuthorized() {} }, { via: 'external' }, { queryText: '只在桌宠里说' },
  ]) assert.deepEqual(ask(extra), [])
  hub.personaOf = () => 'other'
  assert.deepEqual(ask(), [])
  hub.personaOf = () => cfg.persona.current
  hub.chatOfSession = () => 'group:5'
  assert.deepEqual(ask(), [])
  const row = { chatId: 'private:' + cfg.ownerQQ, text: '纸飞机', uid: cfg.ownerQQ, t: Date.now() }
  for (const extra of [{ via: 'external' }, { uid: '888' }, { personaId: 'other' }, { proactive: true }]) hooks['chat/log']({ ...row, ...extra })
  assert.doesNotMatch(sync.context(s, 'text'), /纸飞机/)
  assert.equal(sync.context(s, 'text', '忘掉：外面是晴天'), '')
  hooks['chat/log']({ ...row, text: '别记外面是晴天', forgottenAt: Date.now() })
  assert.equal(sync.status().recent, 0)
})

test('独立聊天仍能接话，重新开启时不分享之前的对话', async () => {
  const { sync, settings, ask, facts, commands } = setup()
  settings.petMemorySync = false
  const s = sync.current()
  sync.finish(s, 'text', '我喜欢看海', '好呀')
  assert.match(sync.context(s, 'text'), /看海/)
  assert.equal(sync.context(s, 'voice'), '')
  assert.equal(await sync.voiceHint(s, '想起来了吗'), '')
  assert.equal(sync.recall(s, '还记得吗'), '')
  assert.deepEqual(ask(), [])
  settings.petMemorySync = true
  assert.deepEqual(ask(), [])
  assert.equal(sync.context(sync.current(), 'text'), '')
  settings.petMemorySync = false
  sync.finish(sync.current(), 'text', '忘掉：金色海滩', '好')
  assert.deepEqual(commands, [])
  assert.deepEqual(facts, [])
})

test('文字和语音直接读当前人格的最新经历，不要求有近期对话，不复制到 QQ 或长期记忆', async () => {
  const { cfg, sync, mem, ask, facts } = setup()
  cfg.memory.shortTerm = false
  const session = sync.current()
  let rows = [{ source: 'event', at: Date.now(), kind: 'seen', text: '内部笔记',
    meta: { platform: 'bili', title: '月面考察', author: '松鼠观测站', url: 'https://example.org/hidden' } }]
  mem.recentEvents = (hours, limit) => {
    assert.deepEqual([hours, limit], [24, 4])
    return rows
  }
  const first = sync.recall(session, '刚才看了什么？')
  assert.match(first, /B站.*月面考察.*松鼠观测站/)
  assert.match(first, /长期偏好/)
  assert.doesNotMatch(first, /内部笔记|hidden/)
  rows = [{ source: 'event', at: Date.now(), text: '在抖音看了《红色风筝》' }]
  const second = await sync.voiceHint(session, '后来呢？')
  assert.match(second, /红色风筝/)
  assert.doesNotMatch(second, /月面考察/)
  assert.deepEqual(ask(), [])
  assert.deepEqual(facts, [])
  assert.equal(sync.status().recent, 0)
})

test('只带上最近四条，不依赖关键词检索成功，切换人格后不复用经历', () => {
  const { sync, mem, cfg } = setup()
  const session = sync.current()
  mem.recallHint = () => { throw Error('暂时无法检索') }
  mem.recentEvents = () => Array.from({ length: 5 }, (_, n) => ({
    source: 'event', text: '记录' + n, at: Date.now() - n * 60000,
  }))
  const hint = sync.recall(session, '最近怎么样？')
  assert.match(hint, /记录0.*记录1.*记录2.*记录3/s)
  assert.doesNotMatch(hint, /记录4/)
  cfg.persona.current = 'snow'
  assert.equal(sync.recall(session, '继续'), '')
})

test('近期经历遵守主人、人格、互通开关和保密边界，接口异常不影响关键词检索', async () => {
  const { cfg, sync, mem, settings } = setup()
  const s = sync.current()
  const row = { source: 'event', text: '松果灯塔', at: Date.now() }
  for (const patch of [
    { chatId: 'group:1' }, { about: '999' }, { chatId: 'private:999' }, { personaId: 'other' },
    { status: 'guess' }, { status: 'hearsay' }, { invalidAt: Date.now() },
    { at: Date.now() - 25 * 3600000 }, { text: '松果灯塔验证码 123456' },
    { text: '在抖音给小鱼发了私信：松果灯塔' },
  ]) {
    mem.recentEvents = () => [{ ...row, ...patch }]
    assert.equal(sync.recall(s, '最近呢？'), '长期偏好')
  }
  mem.recentEvents = () => { throw Error('暂时不可读') }
  assert.equal(sync.recall(s, '在吗'), '长期偏好')
  let reads = 0
  mem.recentEvents = () => { reads++; return [row] }
  assert.equal(sync.recall(s, '仅限桌宠'), '')
  assert.equal(await sync.voiceHint(s, '忘掉：松果灯塔'), '')
  cfg.persona.current = 'snow'
  assert.equal(sync.recall(s, '还记得吗'), '')
  settings.petMemorySync = false
  assert.equal(await sync.voiceHint(sync.current(), '还记得吗'), '')
  assert.equal(reads, 0)
})

test('不把模型杜撰、问题、敏感信息或禁用的命令写成事实', () => {
  const { sync, facts, commands, cfg, ask } = setup()
  const s = sync.current()
  cfg.memory.instantCommands = false
  for (const input of ['在吗', '我喜欢看海吗？', '我有三本书', '我喜欢看海，别记住这个', '记住：我的书是蓝色的']) {
    sync.finish(s, 'text', input, '好的', '主人养了猫')
  }
  assert.doesNotMatch(ask()[0].text, /别记住/)
  sync.finish(s, 'voice', '忘掉：蓝色的书', '好')
  assert.deepEqual(commands, [])
  assert.deepEqual(facts, [])
})

test('最多保留八条片段，释放时清空，记忆服务异常不打断对话', () => {
  const { sync, mem, hooks, ask } = setup()
  mem.add = mem.recallHint = () => { throw Error('offline') }
  const s = sync.current()
  for (let i = 0; i < 8; i++) sync.finish(s, 'text', '我喜欢茶' + i, '好的')
  assert.equal(sync.status().recent, 8)
  assert.equal(sync.recall(s, '茶'), '')
  assert.doesNotMatch(ask()[0].text, /茶3/)
  assert.match(ask()[0].text, /茶4/)
  hooks.close()
  assert.deepEqual(ask(), [])
})

test('切换人格时丢弃旧语音异步召回结果', async () => {
  const { sync, mem, cfg } = setup()
  delete mem.recallHint
  mem.recall = async () => [{ text: '上一个人格的内容' }]
  const answer = sync.voiceHint(sync.current(), '继续讲')
  cfg.persona.current = 'snow'
  assert.equal(await answer, '')
})
