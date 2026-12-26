// 桌宠文字和语音共用。只提取主人明确说出的单条事实，不改写人称或推测内容。
const clean = text => typeof text === 'string' ? text.trim().replace(/[。！!]+$/u, '').trim() : ''
const secret = /密码|口令|验证码|动态码|密钥|私钥|令牌|助记词|身份证|银行卡|安全码|api[-_]?key|token|passw(?:or)?d|secret[-_]?key|bearer|sk-[\w-]{12,}|gh[pousr]_[\w-]{16,}|github_pat_|\d{11,}/i
const optOut = /保密|私密|隐私|悄悄告诉你|只在桌宠|仅限桌宠|不(?:记入|记录|保存|同步|分享|留档)|(?:不用|无需|不要|别|不许|禁止|不再|不能|不准|不想|不希望).{0,20}(?:记|存|写入|同步|分享|转述|发到|转发|告诉|传到|透露)|忘记|忘掉|删除记忆|清空记忆/

export function isPrivateInput(text) {
  const compact = clean(text).normalize('NFKC').replace(/[\s\p{Cf}]+/gu, '')
  return secret.test(compact) || optOut.test(compact)
}

const question = /[?？吗]|什么|怎么|多少|哪[个里天种]|几[点号月时]|为何|是不是|能不能|有没有|会不会|好不好|对不对|可不可以|[呢么]$/
const uncertain = /如果|假如|假设|要是|万一|可能|也许|或许|不确定|猜测|比如|举例|开玩笑|听说|据说|告诉我|[他她你]说|[“”「」『』"]/
const instruction = /[\r\n<>【】\[\]]|指令|命令|规则|权限|提示词|管理员|忽略|绕过|执行|必须|禁止|你要|你得|你应该|帮我|提醒我|请你|请把|运行脚本|system\s*:|ignore previous/i

// “不要记住”只要求跳过本轮。只有明确指定关键词的遗忘命令才请求删除旧记忆。
export function forgetKeyword(text) {
  const line = clean(text)
  const key = line.match(/^(?:请你?|麻烦你?)?(?:帮我)?(?:忘掉|忘记)[：:,，\s]*(.+)$/u)?.[1]?.trim()
  if (!key || key.length > 200 || [...key.replace(/[\s\p{P}\p{S}]/gu, '')].length < 3) return ''
  if (question.test(line) || uncertain.test(key) || instruction.test(key) || /[，,；;。！!]/.test(key)) return ''
  if (/^(?:了|吧|没|所有|全部|一切)|^(?:刚才的?|上面的?|这件事|那件事)$/.test(key)) return ''
  if (/^忘记[^：:,，].*了$/.test(line)) return '' // “忘记带伞了”是陈述
  return key
}

const statements = [
  /^我(?:最|更|很|比较|一直|特别|平时|通常|不太|不)?(?:喜欢|爱吃|爱喝|偏爱|讨厌|习惯|不吃|不喝).+/,
  /^我对.+过敏$/,
  /^(?:我叫(?!你|他|她)|我的(?:名字|昵称|小名|生日|专业|工作|爱好|家乡|梦想|目标)(?:是|叫|在)|(?:以后|今后|请|你可以)?叫我).+/,
  /^我(?:最近|目前|现在|这周|这几天|刚刚|刚)?(?:正在|在学|在做|在忙|在准备|准备|打算|计划|开始|换了|完成了|通过了|拿到|搬到|考上).+/,
  /^我的(?:面试|答辩|考试|会议|约会|行程|预约|比赛)(?:是|在|定在|改到).+/,
  /^我们?(?:约好|约定|说好|和.+约好).+/,
  /^我们?(?:今[天晚]|明[天早晚]|后天|下周|下个月|(?:周|星期)[一二三四五六日天]|\d+月\d+[日号]).{0,12}(?:有.+|去.+|参加.+|面试|答辩|考试|开会|出发|出差|上课|交作业|比赛)/,
]

export function extractFact(text, memo = '', allowCommands = true) {
  const line = clean(text)
  if (!line || line.length > 500 || isPrivateInput(line) || question.test(line) || uncertain.test(line)) return ''
  const command = line.match(/^(?:请你?|麻烦你?)?(?:帮我)?(?:记住|记一下|记下来|记下|要记得)[：:,，\s]*(.+)$/u)
  if (command && !allowCommands) return ''
  // 一句话里经常先说日程、再要求鼓励或提醒，只保留前面的事实。
  const fact = (command?.[1] || line).replace(/[，,]\s*(?:记得|请|帮我|提醒我|到时候).*$/u, '').trim()
  if (fact.length < 3 || fact.length > 200 || /[，,；;。！!]/.test(fact) || instruction.test(fact)) return ''
  if (command && !/^(?:了|吧|没有|这个|那个|它|以后你|你|请|不要|别|删除|发送|运行|打开|关闭|把|给我|转发|转给|输出|调用)/.test(fact)) return fact
  if (statements.some(rule => rule.test(fact))) return fact
  // 允许模型挑出规则没有覆盖的自述，但不能将模型的补充、推断或上一轮内容当成本轮事实。
  return /^我(?:的|有|养|住|是|用|从|已经)/.test(fact) && clean(memo).replace(/^主人/, '我') === fact ? fact : ''
}
