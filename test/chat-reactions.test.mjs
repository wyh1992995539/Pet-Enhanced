import test from 'node:test'
import assert from 'node:assert/strict'
import { reactionLabel, splitReaction } from '../chat-reactions.mjs'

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
