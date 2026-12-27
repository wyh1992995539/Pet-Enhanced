// 表情按面部肌肉分通道。正的 roll 朝画面左侧歪头，pitch 低头，slant 提起外眼角。
// close 是两眼共同的闭合量，wink 只收一侧。嘴角、嘴宽和开口可叠加，不占用说话节拍。
const repertoire={
  smile:['微笑',{grin:1,width:.58,close:.115,joy:1,warm:.26,roll:-.076,nod:.04,shine:.24}],
  laugh:['大笑',{grin:1.35,width:.64,open:1,close:1,joy:1,warm:.58,pitch:-.074,roll:.073,nod:.085}],
  wink:['眨眼',{grin:1.1,width:.4,open:.46,joy:1,wink:1,warm:.43,roll:.176,pitch:-.038,shine:.72}],
  shy:['害羞',{grin:.63,width:-.09,close:.29,slant:-.27,look:-.82,pitch:.138,roll:-.094,warm:1,shine:.2}],
  love:['心动',{grin:.98,width:.27,open:.39,warm:.83,heart:1,lift:.27,roll:.11,nod:.038}],
  stars:['星星眼',{grin:.77,open:.58,round:.23,lift:.82,star:1,warm:.43,pitch:-.088,nod:.035}],
  proud:['得意',{grin:.88,smirk:1,width:.61,close:.43,joy:.72,slant:.35,look:.72,pitch:-.125,roll:-.101}],
  wonder:['惊讶',{round:1,open:.24,lift:1,small:1,pitch:-.09,warm:.18,shine:.37}],
  curious:['好奇',{round:.49,open:.05,lift:.42,arch:1,look:.59,roll:-.211,pitch:.034,shine:.31}],
  think:['思考',{slant:.32,close:.28,arch:1,look:-.88,grin:-.31,smirk:-.51,width:-.18,pitch:.053,roll:.104}],
  sleepy:['困困',{close:.56,slant:-.24,round:.81,open:.13,grin:-.12,warm:.22,pitch:.114,roll:-.096}],
  puff:['鼓脸',{puff:1,cat:1,warm:.71,close:.08,roll:.06,slant:.1,look:.32}],
  angry:['生气',{grin:-1.05,width:.42,slant:1,close:.22,warm:.59,pitch:.059,puff:.41,small:.38}],
  sad:['委屈',{grin:-1.04,width:.13,slant:-1,close:.105,warm:.46,pitch:.095,roll:.055,shine:.65}],
  tear:['泪汪汪',{grin:-.78,width:.17,open:.31,slant:-.71,wet:1,warm:.61,pitch:.022,shine:1}],
  auto:['自然',{}],
}
export const faces=Object.freeze(Object.keys(repertoire).map(id=>Object.freeze({id,label:repertoire[id][0]})))
const ids=faces.map(f=>f.id)
const fins={smile:.074,laugh:.136,wink:.083,shy:-.136,love:.127,stars:.202,proud:.087,
  wonder:.232,curious:.097,think:-.046,sleepy:-.143,puff:-.04,angry:.091,sad:-.18,tear:-.21}
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const span=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
const {sin,cos}=Math
// 发力、保持、回落的时机各异，脸颊比眼神起得慢。单眼眨两下，第二下更短。
export function performance(id,t){
  const f={...repertoire[id]?.[1]}
  const bounce=Math.sin(9*t)*Math.exp(-2*t)
  // 鳍耳跟着情绪抬落，呆毛晚一点回弹。保持期间让耳尖和头部呼吸错开半拍。
  const perk=fins[id]||0
  f.ear=perk*(1+.58*bounce+.096*sin(t*5+.35))
  f.tuft=perk*sin(t*6.8-.53)*(.35+.59*Math.exp(-t*.94))-(f.roll||0)*.39
  if(f.roll)f.roll*=1+.32*bounce+.081*sin(t*3.8)
  if(f.nod)f.pitch=(f.pitch||0)+f.nod*sin((id==='laugh'?12.9:5.05)*t)
  switch(id){
    case 'wink':
      f.wink=Math.max(span(t,.03,.16,1.09,1.29),span(t,1.39,1.51,1.78,2.03))
      f.roll*=.46+.54*f.wink;f.open*=f.wink
      break
    case 'laugh':
      f.open*=.72+.27*sin(12.9*t+.84);f.roll*=cos(4.8*t)
      f.close=1-.95*span(t,1.74,2,2.17,2.31);break
    case 'shy':
      f.warm*=.58+.42*ease(t/.58)
      f.look*=1-1.65*span(t,1.16,1.66,2.7,3.34)
      f.close+=.71*span(t,.16,.28,.46,.68);break
    case 'stars': f.star=.94+.17*cos(8*t);f.open+=.12*sin(5.6*t);break
    case 'love': f.heart=.94+.14*sin(6.4*t);f.grin+=.17*sin(5*t);break
    case 'puff': f.puff=.84+.16*sin(t*5);f.roll*=cos(4.67*t);break
    case 'angry': f.yaw=.105*sin(t*11)*Math.exp(-1.15*t);f.pitch+=.021*sin(t*6);break
    case 'sad': f.look=.45*sin(t*2.71);f.quiver=.29*sin(t*17);break
    case 'tear': f.quiver=.64*sin(t*14);f.wet*=.73+.27*ease(t/.8);f.pitch+=.032*sin(t*5.9);break
    case 'think': f.look*=1-1.7*span(t%4.8,1.32,1.61,3.45,3.71);break
    case 'curious': f.look*=1-1.55*ease(t/1.38);f.roll+=.05*sin(4.1*t);break
    case 'sleepy': {
      const yawn=span(t,.35,.94,1.52,2.34)
      f.close+=.44*yawn;f.round*=yawn;f.open*=yawn
      f.pitch+=-.19*yawn+.069*sin(3*t);break
    }
    case 'wonder': f.pitch-=.074*bounce;f.round*=1-.59*ease((t-.85)/1.26);break
  }
  return f
}

// 只匹配她自己的回复。轻微疑问与大笑分开，安慰、否定和引述不要触发相反的神态。
export function tone(line){
  const s=String(line).slice(0,500).replace(/[“「《][^”」》]*[”」》]/gu,'')
  if(/不喜欢|不开心|不高兴|不快乐|笑不出|开心不起来|不想笑|快哭/.test(s))return 'sad'
  if(/别哭|别难过|别伤心|不要哭|没关系|没事的|不生气|我陪着你|抱抱你|别害怕|不用担心|不哭|不困|不要怕/.test(s))return 'smile'
  if(/呜呜|大哭|要哭|泪汪汪|哭了|眼泪|[😭😢🥹]/u.test(s))return 'tear'
  if(/委屈|难过|伤心|心疼|抱歉|对不起|失落|[🥺😔😞]/u.test(s))return 'sad'
  if(/气死|生气|气鼓鼓|太过分|可恶|[😡😠💢]/u.test(s))return 'angry'
  if(/才不要|(?:^|[\s，。])哼(?:$|[！!，。~～])|鼓.*脸|[😤😗]/u.test(s))return 'puff'
  if(/困了|好困|好累|晚安|打哈欠|好想睡|[😴🥱💤]/u.test(s))return 'sleepy'
  if(/害羞|不好意思|脸红|别夸|[😳🙈]/u.test(s))return 'shy'
  if(/喜欢你|爱你|最喜欢|心动|亲亲|[❤💗💖💕😍😘🥰]/u.test(s))return 'love'
  if(/太棒|好棒|厉害|好耶|太好|超赞|好漂亮|好期待|[🤩✨🌟]/u.test(s))return 'stars'
  if(/哈{2,}|笑死|[🤣😂😆]/u.test(s))return 'laugh'
  if(/眨.*眼|嘻嘻|嘿嘿|[😉😜]/u.test(s))return 'wink'
  if(/当然啦|那当然|夸我|包在我身上|得意|[😏😎]/u.test(s))return 'proud'
  if(/哇|天[哪啊呐]|居然|竟然|吓一跳|没想到|[😮😲😱]/u.test(s))return 'wonder'
  if(/想想|想一想|思考|让我想|让我看看|琢磨|[🤔💭]/u.test(s))return 'think'
  if(/怎么|什么|为什么|真的[吗嘛]|[?？🧐]/u.test(s))return 'curious'
  if(/开心|谢谢|好呀|好[的哒啦哦嘛]|收到|早安|你好|辛苦|高兴|[😊😄🙂]/u.test(s))return 'smile'
  return 'auto'
}
// 与嘴型共用分句的开始时间。每个标记仅有数字（起点比例、表情序号），语音变速也能复用。
export function score(clauses,duration,preferred){
  const priority=ids.includes(preferred)&&preferred!=='auto'
  const cues=priority?[[0,ids.indexOf(preferred)]]:[]
  for(const [at,line] of clauses){
    const name=tone(line)
    if(priority&&(at<.85||name==='auto'&&at<1.65))continue
    const index=ids.indexOf(name)
    const prev=cues.at(-1)
    if(prev?.[1]===index)continue
    if(prev&&at-prev[0]*duration<.54){
      if(name!=='auto'&&['smile','auto','curious'].includes(ids[prev[1]]))prev[1]=index
      continue
    }
    cues.push([at/duration,index])
  }
  return cues
}
const contact=['smile','wink','shy','stars','puff','love']
const muscles=new Set(['yaw','quiver','ear','tuft'])
for(const [,params] of Object.values(repertoire))for(const k of Object.keys(params))muscles.add(k)
const rates={ear:9.1,tuft:7.6,warm:6.3,puff:9,roll:8,pitch:9,yaw:10,look:13,close:24,wink:36,quiver:36,wet:6}

// 身体时间轴上的短表演。进入睡眠、刚醒和低头拿手机走的是三条不同的曲线。
// 只在没有用户表情、说话口型和交互反馈时接手。
function settling(b){
  const {t,dir}=b
  if(b.device>.03)return null
  if(b.sleeping&&t>3.004){
    if(dir>0){
      // 扶好被角，吸气仰头，打完呵欠后有个小小的回落。
      const u=b.shared?(t-3.863)/.786:(t-3.041)/1.583
      const yawning=span(u,.227,.518,.683,.939)
      const end=span(u,.706,.946,1.096,1.22)
      const droop=span(u,.021,.314,.842,1.143)
      return ['sleepy',t,1,{
        close:.424*droop+.576*yawning+.198*end,
        open:.323*yawning,round:.851*yawning,slant:-.285*droop,
        grin:.34*end,warm:.337*droop,look:-.229*end,
        pitch:.093*droop-.248*yawning+.088*end,roll:-.071*droop+.096*end,
        ear:-.123*droop+.06*end,tuft:.112*droop-.156*end
      }]
    }
    const u=4.72-t
    const blink=span(u,.192,.295,.363,.554),nod=span(u,.076,.386,.417,.68)
    const soft=1-ease((u-.284)/.568),bright=span(u,.474,.849,1.147,1.706)
    return [u<.596?'sleepy':'smile',u,1,{
      close:.24*soft+.744*blink,grin:.589*bright,slant:-.143*soft,
      lift:.351*bright,shine:.322*bright,warm:.184*soft+.177*bright,
      look:.683*bright,roll:.091*nod-.116*bright,pitch:.123*nod-.052*bright,
      ear:-.068*nod+.08*bright,tuft:-.076*soft+.116*bright
    }]
  }
  if(t>2.79||b.shared)return null
  const jump=span(t,.263,.518,.694,.882)
  const effort=span(t,1.057,1.362,1.518,1.922)
  const peek=span(t,1.783,2.09,2.335,2.785)
  return ['curious',t,1,{pitch:.071*effort-.065*jump,open:.52*jump,round:.621*jump,
    lift:.748*jump,ear:.142*jump-.126*effort,tuft:.153*jump-.136*effort,
    close:.538*effort,puff:.435*effort,grin:.462*peek,look:-.349*dir*peek,
    yaw:-.165*dir*peek,warm:.314*effort+.164*peek}]
}

export function createEmotions(){
  let choice=null,hint=null,time=0,taps=0,watch='',at=0,task='',since=0
  let current='',cueTime=0,strength=0
  const face=Object.fromEntries(Array.from(muscles,k=>[k,0]))
  function play(key){
    if(!ids.includes(key))return false
    choice={key,from:time,until:time+(key==='auto'?.65:key==='wink'?2.58:key==='laugh'?3.16:4.45)}
    hint=null
    return true
  }
  function touch(){
    if(choice)return
    hint={key:contact[taps++%contact.length],from:time,until:time+2.25}
  }
  function listen(kind=''){
    if(kind!==watch){watch=kind;at=time}
  }
  function reset(){
    watch='';choice=hint=null;current='';cueTime=strength=0
  }
  function select(action,state,phrase,left){
    if(state.nap>.32||action==='sleep'){reset();return ['auto',0,0]}
    if(choice)return [choice.key,time-choice.from,1]
    if(hint&&time<hint.until)return [hint.key,time-hint.from,.87]
    if(action==='drag')return ['wonder',time-since,.82]
    if(phrase&&left>0){
      const offset=phrase.duration-left
      const mark=phrase.cues?.findLast(([u])=>u*phrase.duration<=offset+.025)
      const name=ids[mark?.[1]]??'auto'
      const age=offset-(mark?.[0]||0)*phrase.duration
      if(name==='auto')return ['smile',age,.29]
      return [name,age,(name==='laugh'||name==='wink'?1:.86)*(1-.61*ease((age-2.3)/.74))]
    }
    if(watch==='wait')return ['think',time-at,.78]
    if(watch==='hear')return ['curious',time-at,.59]
    if(state.greet||action==='wave')return ['smile',state.waveTime??time-since,.98]
    if(state.sheets?.dir){
      const part=settling(state.sheets)
      if(part)return part
    }
    if(state.climbing){
      const t=state.flight||0,up=state.ascending
      const glint=span(t,.328,.443,.524,.639)
      const finish=span(t,.683,.799,.866,.982)
      const effort=span(t,.083,.177,.256,.338)
      const look=up?1:-1
      return [glint||finish?'smile':'curious',t,1,{
        grin:.547*glint+.491*finish,lift:.322*glint+.241*finish,puff:up?.227*effort:0,
        round:.396*effort,open:.21*effort+.128*glint,
        ear:.086*glint+.077*finish-.071*effort,tuft:.067*effort-.072*glint,
        warm:.196*effort+.27*glint,look:look*(.489*glint+.233*finish)
      }]
    }
    const age=time-since
    if(action==='cube'||action==='desk'){
      const u=age%10.4
      if(u>7.82)return ['proud',u-7.82,.59*span(u,7.82,8.12,9.52,10.4)]
      return ['think',u,.42*span(u,.43,1.08,6.7,7.7)]
    }
    if(action==='wardrobe')return ['shy',age,.65*span(age,.25,.54,2.76,3.56)]
    if(action==='reef'){
      const u=age%15.3
      if(u>9)return ['smile',u-9,.72*span(u,9,9.8,11.91,14.22)]
      if(u>5.24)return ['wonder',u-5.24,.58*span(u,5.24,5.65,6.41,7.26)]
      return ['curious',u,.8*span(u,.37,1.17,3.82,5.17)]
    }
    if(action==='album'||action==='nook'){
      const u=age%13.6
      if(u>6.8)return ['smile',u-6.8,.8*span(u,6.8,7.3,9.36,11.33)]
      return ['curious',u,.52*span(u,.36,1.2,3.38,5)]
    }
    if(action==='swing'){
      const u=age%11.188
      return u>6?['laugh',u-6,.74*span(u,6,6.68,7.85,8.76)]:['smile',u,.66*span(u,.17,.56,4.73,6)]
    }
    if(action==='kitchen'||action==='balcony')return ['smile',age,.57]
    if(action==='sofa'||action==='stand'||action==='bedphone'){
      const u=age%27
      if(u<14)return ['smile',u,.44*span(u,4.75,5.63,8.21,9.76)]
      return ['curious',u-16,.39*span(u,16.2,17.1,19.44,20.55)]
    }
    return ['auto',0,0]
  }
  function frame(dt,action,state={},phrase=null,left=0,covered=false){
    time+=dt
    // 茶杯或筷子挡着嘴时保留这次手选的时长，放下后接着演。说话节拍仍按真实时长推进。
    if(covered&&choice&&choice.key!=='auto'){choice.from+=dt;choice.until+=dt}
    if(choice&&time>=choice.until)choice=null
    if(action!==task){task=action;since=time}
    const [key,t,weight,part]=select(action,state,phrase,left)
    current=key;cueTime=t;strength=weight
    const target=part??(weight>0?performance(key,Math.max(0,t)):{})
    for(const k of muscles){
      const to=(target[k]||0)*weight
      const rate=to===0&&k!=='wink'?Math.min(rates[k]||10,10):rates[k]||14
      face[k]+=(to-face[k])*(1-Math.exp(-dt*rate))
      if(Math.abs(to-face[k])<.0006)face[k]=to
    }
    return face
  }
  return {play,touch,listen,reset,frame,get manual(){return choice?.key??'auto'},get active(){return current||'auto'},
    get responding(){return !!(choice&&choice.key!=='auto'||hint&&time<hint.until||watch==='hear'||watch==='wait')},
    get at(){return cueTime},get weight(){return strength}}
}
