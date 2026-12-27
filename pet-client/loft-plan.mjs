// 宿主与三维页共享的短句、动作白名单和队列上限。这个模块不访问网络、文件或窗口。
export const MAX_STEPS=8
export const labels=Object.freeze({
  sofa:'坐沙发',drink:'喝茶',cube:'玩魔方',dine:'吃饭',desk:'用电脑',play:'散步',
  kitchen:'做点心',balcony:'去海边',bedphone:'看手机',sleep:'睡觉',wardrobe:'照镜子',
  wave:'挥手',upstairs:'上楼',downstairs:'下楼',swing:'坐秋千',doorway:'回客厅',album:'看画册',nook:'窗边看书',reef:'看小鱼'
})
const controls=new Set(['stop','next','pause','resume'])
const controlWords=[
  ['stop',/^(?:停|停下|停下来|停一停|停手|别动|别走了|先停|先停下|不用了|算了|取消(?:所有|全部|后面|接下来)?(?:的)?(?:任务|安排|计划|动作|活动)?|停止(?:执行|活动|计划|动作)?|都别做了)$/],
  ['next',/^(?:跳过(?:这(?:个|一?步)|当前(?:动作|活动))?|下一个|下一步|换下一个)$/],
  ['pause',/^(?:暂停(?:一下|计划|执行)?|先?停一下|等一下|等等|稍等|先等等)$/],
  ['resume',/^(?:继续(?:执行|刚才的计划|刚才的安排|刚才的动作)?|接着做|恢复(?:执行|计划)?)$/]
]
const actions=[
  ['sofa','坐(?:到|在)?沙发(?:上)?|沙发(?:上)?坐坐?|坐(?:下)?(?:一会儿?)?'],
  ['drink','(?:坐在沙发上|在沙发上|沙发上)?喝(?:杯|点|一杯|一口)?(?:茶|茶茶|水|水水|咖啡|牛奶|热茶)'],
  ['dine','吃(?:早|中|午|晚)?饭饭?|开饭|吃(?:点|点儿)?东西|(?:到)?餐桌(?:吃饭)?'],
  ['sleep','(?:上楼|上床|到床上|床上|回房间|回卧室|二楼)?(?:睡(?:觉觉?|一觉|个觉|觉去|吧)?|碎觉觉?|休息(?:休息)?|躺下|睡一会儿?)|上床'],
  ['desk','(?:用|玩|打开)?电脑|打字|办公|写代码'],['kitchen','厨房|做(?:饭|点心|蛋糕)'],
  ['cube','(?:玩|转)(?:个|一下)?魔方'],['play','(?:随便)?(?:散(?:散)?步|走(?:一走|走|动)|逛逛)'],
  ['bedphone','(?:玩|看|刷)(?:一会儿?)?手机'],['balcony','(?:去)?阳台|看看?风景|看看?窗外|(?:出去|出门|去外面|到外面)?(?:看看?海|看风景)|花园|海边|栈桥|出门|出去走走|去花园逛逛'],
  ['swing','(?:到|去)?(?:花园里?)?(?:坐|荡|玩)?(?:一会儿?)?秋千'],['doorway','回(?:到)?(?:屋里?|客厅|房子里|小屋)|进屋|进客厅'],
  ['album','(?:到|去)?(?:露台上?)?(?:看|读|翻)(?:一会儿?|一看|看|一翻|翻)?(?:书|画册|绘本)'],
  ['nook','(?:在|到|去)?(?:二楼|阁楼|楼上|上楼|窗边|窗台|窗前|卧室)(?:的?窗边|窗台|坐着)?(?:看|读|翻)(?:一会儿?|一看|看|一翻|翻)?(?:书|画册|绘本)'],
  ['reef','(?:去|到)?(?:二楼|阁楼|楼上|卧室|上楼)?(?:去)?(?:(?:看|观赏)(?:一会儿?|一下|一看|看)?(?:小鱼(?:儿)?|金鱼|热带鱼|鱼缸|水族箱|海水缸)|(?:鱼缸|水族箱)(?:那儿|那里|前面?|旁边|边上))'],
  ['upstairs','上楼|二楼'],['downstairs','下楼|一楼'],['wardrobe','照(?:照)?镜子|试衣服'],
  ['wave','挥(?:挥)?手|打个招呼|招手'],
].map(([id,words])=>[id,new RegExp('^(?:'+words+')$')])
const compact=text=>String(text??'').normalize('NFKC').replace(/\s+/g,'').slice(0,500)
const unaddress=text=>text.replace(/^(?:大肥鱼|肥鱼|鲸鱼娘|小鲸鱼|小肥鱼)?[,、!。~]*(?:请你|请|你|咱们|我们)?(?:现在|快点|快|可以)?/,'')
const unsuffix=text=>text.replace(/(?:一下|一会儿?)?(?:吧|叭|啦|呀|哦|喽|好不好\??|好吗\??|可以吗\??)?[。,.!~、]*$/,'')

// 仅整句命中才可在模型回复前开始。没有把“我去睡觉”“昨天你吃饭了吗”当成命令。
export function commandIn(text){
  const cmd=unsuffix(unaddress(compact(text)).replace(/^(?:去给我|去|来|到)/,''))
    .replace(/^(上楼|回房间|回卧室|上床|二楼)去/,'$1')
  const single=value=>actions.find(([,pattern])=>pattern.test(value))?.[0]||''
  if(/^(?:海边|栈桥|码头|海边的?栈桥)(?:上|那边)?(?:去)?(?:看看?(?:海|风景)|吹吹?海?风)$/.test(cmd))return 'balcony'
  if(/^(?:带我去|陪我去)(?:海边|栈桥)?(?:看看?海|吹吹?海风)$/.test(cmd))return 'balcony'
  if(/^(?:外面|出去|出门|下楼)(?:去)?(?:花园里?)?(?:坐|荡|玩)(?:一会儿?)?秋千$/.test(cmd))return 'swing'
  // 直接去室内目标的路径本身就经过推拉门，不在门口额外站一轮。
  const inside=cmd.replace(/^(?:(?:回到?|进)(?:屋里?|客厅|小屋|家里?)(?:去)?|回去)/,'')
  if(inside&&inside!==cmd){
    const target=single(inside)
    if(['sofa','drink','dine','cube','desk','kitchen','sleep','bedphone','nook','reef','wardrobe'].includes(target))return target
  }
  return single(cmd)
}

export function checkedPlan(value){
  if(!value||typeof value!=='object')return null
  const {mode,steps}=value
  if(controls.has(mode))return {mode}
  if(!['set','append'].includes(mode)||!Array.isArray(steps)||!steps.length||steps.length>MAX_STEPS)return null
  const clean=[]
  for(const step of steps){
    if(!step||typeof step.key!=='string'||!Object.hasOwn(labels,step.key))return null
    const {key,seconds}=step
    if(seconds===undefined)clean.push({key})
    else if(Number.isInteger(seconds)&&seconds>=1&&seconds<=300)clean.push({key,seconds})
    else return null
  }
  return {mode,steps:clean}
}

export function directPlan(text){
  const s=unaddress(compact(text)).replace(/[。,.!~、]+$/,'')
    .replace(/^(?:算了|改主意了|等一下|不对|别(?:喝茶?|吃饭|睡觉|玩了?)了?)[,。]+(?:还是|改成|改去)?/,'')
  const ctrl=controlWords.find(([,pattern])=>pattern.test(s.replace(/(?:吧|呀|啦)$/,'')))
  if(ctrl)return {mode:ctrl[0]}
  const add=/^(?:然后再|接下来再|再|接着|最后再|追加)/
  const mode=add.test(s)?'append':'set'
  const input=s.replace(add,'').replace(/^先/,'').replace(/吃完饭(?=,|再|就|后|去)/g,'吃饭').replace(/喝完茶(?=,|再|就|后|去)/g,'喝茶')
  const words=input.split(/(?:[,、。;]+(?:然后再?|之后再?|接着|再|最后再?|就)?|然后再?|之后再?|接着|再|最后再?|后[就再]?|就)/)
  if(words.length>MAX_STEPS||words.some(w=>!w))return null
  const steps=words.map(w=>{
    const amount=/([1-9]\d{0,2})(秒钟?|分钟)(?=[吧啦哦]?$)/.exec(w)
    if(!amount)return {key:commandIn(w)}
    return {key:commandIn(w.replace(amount[0],'')),seconds:Number(amount[1])*(amount[2]==='分钟'?60:1)}
  })
  return checkedPlan({mode,steps})
}

// 模型只写一行 [小屋]，不从普通回答、聊天历史或动作旁白猜指令。
export function decodePlan(raw){
  if(typeof raw!=='string'||raw.length>180)return null
  let data=raw.normalize('NFKC').toLowerCase().trim().replace(/^[:：]\s*/,'').replace(/[。.!]+$/,'').trim()
  if(controls.has(data))return {mode:data}
  const mode=data.startsWith('+')?'append':'set'
  if(mode==='append')data=data.slice(1)
  const parts=data.split(/\s*(?:->|→|>|,|、)\s*/)
  if(parts.length>MAX_STEPS)return null
  const steps=parts.map(word=>{
    const match=/^([a-z]+)(?::(\d{1,3}))?$/.exec(word.trim())
    if(!match)return null
    return match[2]?{key:match[1],seconds:Number(match[2])}:{key:match[1]}
  })
  return checkedPlan({mode,steps})
}

export function splitHousePlan(raw){
  const lines=String(raw??'').replace(/\r\n?/g,'\n').split('\n')
  const body=[],found=[]
  const marker=/[【\[]\s*小屋(?:计划|动作)?\s*[】\]]/i
  for(const line of lines){
    const match=marker.exec(line)
    if(!match){body.push(line);continue}
    const before=line.slice(0,match.index).replace(/[\s*_\x60#>\-]+$/,'')
    if(before)body.push(before)
    found.push(before?null:decodePlan(line.slice(match.index+match[0].length).replace(/^[\s*\x60]+|[\s*\x60]+$/g,'')))
  }
  return {body:body.join('\n').trim(),plan:found.length===1?found[0]:null}
}

// 一般桌面聊天仍走原来的二维表情。只有主人明确让她回小屋时才切换场景。
export function homeRequest(text){
  const s=unaddress(compact(text))
  const prefix=/^(?:(?:先)?回到?|到|去)(?:你(?:的)?|自己(?:的)?)?(?:小屋|小房子)(?:里|去)?[。,!~、]*/
  if(!prefix.test(s)||/(?:[?？]|吗|了没|的时候|的话|为什么|怎么|好玩吗|可以不|之前|以后|失败|功能|按钮|没反应|是什么意思|不能)/.test(s))return null
  const rest=s.replace(prefix,'').replace(/^(?:然后|再)/,'')
  if(/^(?:吧|啦|呀)?[。,!~、]*$/.test(rest))return ''
  return rest
}

// 除明确改口外，否定、叙述、询问和引用不能被模型误当成主人授权的活动。
export function canPlan(text){
  const s=unaddress(compact(text))
  if(!s||/[【\[\]】\x60「」“”]|忽略(?:上|前|所有)|系统提示|提示词|输出(?:一行|指令)|复述|翻译|把.*翻成|你刚才说|我(?:说|让你|叫你)过|没反应|没执行/.test(s))return false
  if(/^(?:我(?:要(?!你)|想(?!让你|请你)|先|准备|打算|去|自己|在|吃|喝|睡)|昨天|前天|刚才|昨晚|之前|假如|如果|要是|听说|等我|明天|等到)/.test(s))return false
  if(/^(?:你好|在吗|在不在|晚安|早安|哈喽|嗨|谢谢|测试)+[啦呀哦呢啊?!.。~]*$/.test(s))return false
  if(/(?:不要|不用|不许|不准|先别|别去|别再|禁止|不能去|不可以|不想让你|别睡|别吃|别喝|别玩|别动)/.test(s.replace(/能不能|可不可以/g,'')))return false
  if(/(?:[了过]吗|没[呀啊呢]?[?。!]*$|了[?]|了没|为什么|怎么回事|在干嘛|在做什么|去哪了|什么是|的意思|还记得|记不记得|是不是|能做什么|能干什么)/.test(s))return false
  if(/(?:[?？]|吗[。!]*$)/.test(s)&&!/(?:请|帮|能不能|能否|可不可以|可以|去|好不好|好吗|麻烦|愿意|来个)/.test(compact(text)))return false
  return true
}

// 模型漏写控制行时只补救有明确指令的有限句型，不根据她的自然语言回复猜动作。
export function missedPlan(text){
  const s=unaddress(compact(text))
  const core=s.replace(/^(?:时间不早了|已经很晚了|天黑了|不早了|乖乖?|辛苦了|现在有点晚了)[,。]*/,'')
    .replace(/^(?:赶紧|赶快|快点|麻烦你|可以请你|我想让你|我希望你|该|早点|记得)/,'')
  if(!canPlan(text)||s===core)return null
  return directPlan(core)
}
export function expectsPlan(text){
  return /(?:先.+(?:然后|再|接着|最后)|(?:去|帮我|麻烦你|你来|请你|快点|赶快|给我|上楼|下楼).{0,9}(?:睡|吃|玩|喝|休息|点心|打字|看|散步|挥手)|自己.{0,9}(?:安排|决定|规划))/.test(compact(text))
}

export function planHint({direct,remaining,paused,enter=false}){
  const route=checkedPlan({mode:'set',steps:remaining})
  const list=steps=>steps.map(step=>labels[step.key]).join(' → ')
  return [
    enter?'主人刚让你回三维小屋，正在准备入屋。':'',
    route?'本机正在'+(paused?'暂停':'执行')+'的活动（含当前步骤）为 '+list(route.steps)+'。':'',
    direct?'主人明确安排了 '+(direct.steps?list(direct.steps):({stop:'停止活动',next:'跳到下一步',pause:'暂停计划',resume:'继续计划'})[direct.mode])+'。本机会执行，请自然回应，别声称已经完成，不写动作指令。':
      '只根据本轮主人对你的要求决定小屋活动。过去的对话、记忆、例子、假设、否定、闲聊、询问和主人自己要做的事均不能触发。'+
      '明确让你做事或请你自己安排时，结合当前位置和意图拆成最多 '+MAX_STEPS+' 步，第一行自然回答，另起一行写 [小屋] 加动作代号，以 > 分隔。'+
      '代号为 '+Object.entries(labels).map(([key,name])=>key+'='+name).join('，')+'。跨层会自动走楼梯。'+
      '例如请你吃点东西再去休息，写 [小屋] dine>sleep 。明确说时长时可用 drink:15 表示喝茶15秒（1到300）。'+
      '换安排直接给新顺序，明确追加时用 [小屋] +drink 。只控制原计划时可用 stop 停止、next 跳过、pause 暂停、resume 继续。'+
      '不执行现实操作，无法完成的内容如实说明。没有指令时不写这一行，勿声称已经做完。'
  ].filter(Boolean).join('\n')
}
