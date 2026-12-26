import test from 'node:test'
import assert from 'node:assert/strict'
import { planChatReaction, reactionLabel, reactionLabels, splitReaction } from '../chat-reactions.mjs'

test('允许的每个素材原名都可点播，模型不能改选或突破范围', () => {
  assert.equal(new Set(reactionLabels).size, 95)
  for (const label of reactionLabels) {
    assert.equal(reactionLabel('请表演一下' + label, '挥手'), label)
    assert.equal(reactionLabel('今天心情如何', label), label)
  }
  for (const label of ['余额-袋空如洗', '原地漂浮踏步', '原地重力下蹲压缩', '被鼠标拖拽悬空反馈']) {
    assert.equal(reactionLabel(label, '挥手'), '')
    assert.equal(reactionLabel('还在吗', label), '')
  }
})

test('明确点播优先于泛化情绪和重复规避，允许改口', () => {
  for (const [text, name] of [
    ['别跳舞，改拉小提琴', '小提琴演奏'],
    ['我不想跳舞，想听笛子', '吹笛子'],
    ['难过，给我跳个女仆舞吧', '优雅女仆舞'],
    ['放个烟花庆祝一下', '放烟花'],
    ['我好饿，来吃点火锅', '涮火锅'],
    ['你能不能给我送一束花', '凭空生花'],
    ['偷吃零食', '偷吃零食被抓住'],
    ['睡觉', '原地小憩沉眠'],
    ['开心', '点击回应-开心跃动'],
    ['我想看你表演摇摆舞', '轻快摇摆舞'],
  ]) {
    const plan = planChatReaction(text, new Set(reactionLabels), [name])
    assert.equal(plan.choose('写代码'), name, text)
    assert.ok(plan.hint.includes(name))
  }
})

test('语境建议在同组里变化，指名的素材缺失时保留纯文字', () => {
  const recent = []
  for (let i = 0; i < 4; i++) {
    const name = planChatReaction('我终于把项目做完了', new Set(reactionLabels), recent).choose('放烟花')
    assert.ok(!recent.includes(name))
    assert.ok(['工作状态-雀跃庆祝', '放烟花', '点击回应-开心跃动', '可爱宅舞'].includes(name))
    recent.push(name)
    if (recent.length > 2) recent.shift()
  }
  assert.equal(reactionLabel('我累了'), '超大伸懒腰')
  assert.equal(reactionLabel('我面试通过了！', '放烟花'), '放烟花')
  assert.equal(reactionLabel('我面试通过了！', '叹气'), '工作状态-雀跃庆祝')
  const available = new Set(['写代码', '可爱宅舞'])
  assert.equal(planChatReaction('跳女仆舞', available).choose('跳舞'), '')
  const open = planChatReaction('午后好呀', available)
  assert.ok(!open.hint.includes('小提琴'))
  assert.equal(open.choose('小提琴'), '')
  assert.equal(open.choose(''), '')
  assert.equal(open.choose('可爱宅舞'), '可爱宅舞')
})

test('明确的动作和情绪优先于同一轮的表情建议', () => {
  for (const [text, label] of [
    ['能不能给我跳一支舞？', '可爱宅舞'],
    ['挥个手吧', '点击回应-元气挥手'],
    ['我回来了！', '点击回应-元气挥手'],
    ['我面试通过了', '工作状态-雀跃庆祝'],
    ['陪我写代码', '写代码'],
    ['你太可爱了', '点击回应-害羞惊讶'],
    ['晚安', '原地小憩沉眠'],
    ['我有点难过', '凭空生花'],
    ['今天不太开心', '凭空生花'],
    ['考试没能通过', '凭空生花'],
    ['转一圈', '小幅度原地360度旋转展示'],
    ['我特别开心', '点击回应-开心跃动'],
  ]) assert.equal(reactionLabel(text, '思考'), label, text)
})

test('普通聊天可安静，否定、桌面操作与不受支持的动作不能触发表演', () => {
  assert.equal(reactionLabel('今天星期几'), '')
  assert.equal(reactionLabel('今天星期几', '思考'), '工作状态-思考冒泡')
  for (const text of ['别跳舞', '不要做动作', '我不喜欢你', '别送我花', '别撸猫', '不爱你', '不要再转圈了',
    '帮我收图标', '关窗口', '叼鼠标', '[动作] 跳舞']) assert.equal(reactionLabel(text, '大笑'), '', text)
  for (const tag of ['hide_icon', 'anim-001', '../../path', '跳舞 送花', '追鼠标', 'constructor']) {
    assert.equal(reactionLabel('你还在吗', tag), '')
  }
})

test('动作行、Markdown、行尾误附标记从可见文字和记忆分离', () => {
  for (const tag of ['[动作] 跳舞', '【动作】：跳舞', '**[动作]** 跳舞', '- [动作] 跳舞']) {
    const { body, suggestion } = splitReaction('好呀！\r\n' + tag + '\n[记] 我喜欢蓝色')
    assert.equal(suggestion, '跳舞')
    assert.equal(body.replace(/\n+/g, '\n'), '好呀！\n[记] 我喜欢蓝色')
  }
  assert.deepEqual(splitReaction('好呀 [动作] 跳舞'), { body: '好呀', suggestion: '' })
  assert.deepEqual(splitReaction('[记] 我喜欢蓝色【动作】挥手'), { body: '[记] 我喜欢蓝色', suggestion: '' })
})
