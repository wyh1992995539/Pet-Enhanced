// 书桌上的屏保与键盘共用两只手的落键时间。全部是固定小诗，不读取聊天或电脑内容。
import { T,TAU,v,group,mat,mesh,block,cyl,rng,spin,bar,tube,ball,oval,canvasTexture,mix,smooth } from './loft-forms.mjs'
import { darkWood,cream,mist,indigo,ink,enamel,brass,books } from './loft-finish.mjs'
import { star,whale } from './loft-keepsakes.mjs'
import { typeLine } from './loft-layout.mjs'
const { PI,cos,sin }=Math
const notes=[
  '今天的海风，吹来了新朋友。','小海鸥把白云借给了小帆船。','风把我的裙角吹成小小浪花。','我画了一片海，想和你分享。',
  '星星一闪一闪，落进了海里。','等灯塔亮起来，我们就回家。','月亮悄悄藏进了我的茶杯里。','晚安，明天还要一起看海呀。'
]
function postcard(c,night){
  const rand=rng(2209)
  function path(d,color){c.fillStyle=color;c.fill(new Path2D(d))}
  function disc(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
  const grad=c.createLinearGradient(0,0,0,450)
  const palette=night?['#181f4c','#4e66a4','#efb5a9','#6986b1','#161e46']:['#76b8dd','#faead0','#fec887','#78b5c0','#17476a']
  ;[0,.44,.576,.581,1].forEach((n,i)=>grad.addColorStop(n,palette[i]))
  c.fillStyle=grad;c.fillRect(0,0,832,450)
  if(night)for(let i=0;i<144;i++)disc(rand()*832,rand()*211,rand()*1.9+.32,'#fffad9b0')
  const glow=c.createRadialGradient(615,179,42,615,179,156)
  glow.addColorStop(0,'#ffedabb3');glow.addColorStop(1,'#ffdc8800')
  disc(615,179,156,glow)
  disc(615,179,53,night?'#fff8dc':'#fff5c7')
  path('M0 156 Q40 145 112 190 T239 220 Q333 213 421 245 L503 262 H0Z',night?'#504c73':'#8fa7ae')
  path('M0 147 Q92 151 249 238 L316 269 H0Z',night?'#292d56':'#477890')
  path('M832 191 Q766 230 716 226 C677 225 654 258 597 269 H832Z',night?'#433e69':'#577f92')
  for(let i=0;i<155;i++){
    c.fillStyle=i%2?'#fffaf335':'#15387620'
    c.fillRect(rand()*832,271+rand()*155,14+rand()*65,rand()*2.8)
  }
  for(let i=0;i<119;i++){
    const d=rand()
    c.fillStyle=i%2?'#fff7d9ae':'#ffde94b8'
    c.fillRect(589+(rand()-.5)*(56+134*d),265+160*d,6+rand()*48,rand()*3.8)
  }
  path('M832 236L783 241L758 254L718 253L693 275L643 293H832Z',night?'#212846':'#2c5265')
  path('M738 253L749 146H765L777 253Z','#fff1d6')
  path('M743 207L746 183L770 183L772 207Z M748 164L750 147H765L767 164Z','#cb644e')
  path('M738 146H776V137H738Z M743 135V115L757 101L771 115V136Z M752 254V235H762V254Z','#263052')
  path('M748 133V117H766V133Z','#ffdf80')
  if(night){
    path('M749 123L516 65V141L749 128Z','#fffac726')
    disc(758,124,23,'#fff3b55a')
  }
  for(let j=0;j<3;j++){
    c.save()
    c.translate(427+58*j,152-j*29);c.scale(1.4-j*.29,1.4-j*.29)
    path('M-20 1Q-6 -3 0 4Q10 -6 22 -2Q6 0 0 11Q-7 3 -20 1Z',night?'#ffe8cc':'#315069')
    c.restore()
  }
  path('M398 331H519L501 349H412Z','#19325a')
  path('M402 325H464L463 223Z M471 239V324H508Z','#fff3d3')
  path('M462 224L432 235L462 241Z','#d87455')
  path('M0 307Q84 326 143 379T392 425L582 450H0Z',night?'#161b3d':'#173759')
  for(let i=0;i<40;i++){
    const x=rand()*214,y=346+.427*x+rand()*32
    disc(x,y,5+rand()*12,i%2?'#395374':'#24446b')
    disc(x,y,rand()*4,night?'#ffe499':'#fab89c')
  }
}
function typeScreen(p){
  const map=canvasTexture(832,450,c=>postcard(c,false))
  const ctx=map.image.getContext('2d')
  const view=mat(0xffffff,{basic:true,map})
  view.userData.unique=true
  mesh(p,new T.PlaneGeometry(1.062,.575),view,0,1.309,-.151)
  const bg=document.createElement('canvas')
  bg.width=832;bg.height=450
  const sky=bg.getContext('2d')
  let skyNight,seen=''
  return (age,active,night)=>{
    const {count,line,phase}=typeLine(age)
    const flash=phase<2.89||phase>3.174
    const stamp=night+'-'+(active?[count,line,flash].join('-'):'still')
    if(stamp===seen)return
    seen=stamp
    if(skyNight!==night){
      postcard(sky,night)
      skyNight=night
    }
    ctx.drawImage(bg,0,0)
    if(active){
      const offset=night?4:0,index=line%4
      ctx.fillStyle=night?'#181f46e0':'#fff7e5f0'
      ctx.beginPath();ctx.roundRect(36,37,399,197,22);ctx.fill()
      ctx.fillStyle=night?'#ffdc94':'#a2543c'
      ctx.font='bold 22px "Microsoft YaHei", sans-serif'
      ctx.fillText('海 风 手 记     /     0'+(index+1),64,83)
      ctx.fillRect(65,102,340,2)
      ctx.font='24px "Microsoft YaHei", sans-serif'
      ctx.fillStyle=night?'#e6f1ff':'#203c5c'
      if(index%2)ctx.fillText(notes[offset+index-1],65,150)
      const text=notes[offset+index].slice(0,count)
      const y=index%2?197:150
      ctx.fillText(text,65,y)
      if(flash)ctx.fillRect(67+ctx.measureText(text).width,y-22,3,27)
    }
    map.needsUpdate=true
  }
}

// 先沿字符看向一侧，再在每两行末尾歪头。停笔时眼睛比脖子先转向。
export function deskGaze(extra,age,relative){
  const {line,phase}=typeLine(age)
  const glance=(line%2?smooth((phase-2.36)/.397)*smooth((3.3-phase)/.281):0)
  const angle=Math.max(-.78,Math.min(.78,Math.atan2(sin(relative),cos(relative))))
  const turn=Math.max(glance,extra.greeting)
  const read=.099-.071*phase
  extra.look=mix(read,angle*.833,turn)*extra.hold
  extra.eyes=mix(14*read,angle*4.98,Math.max(turn,line%2?smooth((phase-2.264)/.257)*smooth((3.26-phase)/.263):0))
  extra.pitch=(-.028-.123*turn+.107*smooth((.614-phase)/.38)*smooth(phase/.16))*extra.hold
}

function stationery(p,f){
  const tin=group(p,'水彩笔筒',.936,.814,-.193)
  spin(tin,0xb1cfd4,0,0,0,[[0,0],[.06,.001],[.071,.012],[.075,.144],[.073,.15],[.066,.15],[.061,.013],[0,.013]],32)
  for(const y of [.024,.14])oval(tin,brass,0,y,0,.073,.0034).rotation.x=PI/2
  for(let i=0;i<19;i++){
    const a=i*TAU/19
    bar(tin,cream,[.071*sin(a),.032,.071*cos(a)],[.074*sin(a),.132,.074*cos(a)],.0025)
  }
  for(let i=0;i<7;i++){
    const pencil=group(tin,'',.014*cos(i*2.4),.015,.012*sin(i*2.4))
    const length=.221+sin(i)*.037
    const axis=v(.065*cos(i*2.4),length,.069*sin(i*2.4)).normalize()
    pencil.quaternion.setFromUnitVectors(v(0,1,0),axis)
    const color=[enamel,0xf4ae53,0x498983,0xd06e65,0x96527c,0xe9e4d6,indigo][i]
    cyl(pencil,color,0,length/2,0,.009,length,.009,6)
    cyl(pencil,0xf3d3a8,0,length+.011,0,.002,.022,.009,6)
    cyl(pencil,color,0,length+.024,0,.0004,.006,.002,6)
  }
  f.shadow(p,.936,.816,-.193,.267,.264)
  const pad=group(p,'鼠标垫',.491,.815,.184)
  block(pad,f.fabric(0x587990),0,.003,0,.259,.006,.362,.003)
  block(pad,f.fabric(0xadc9cc),0,.0061,0,.247,.0011,.35)
  star(pad,cream,.082,.0075,.112,.026,4).rotation.x=-PI/2
  star(pad,cream,.051,.0073,.141,.013,4).rotation.x=-PI/2
  ball(pad,indigo,-.012,.019,0,.057,.018,.093)
  ball(pad,cream,-.012,.027,0,.057,.033,.094)
  bar(pad,indigo,[-.012,.061,0],[-.012,.044,-.08],.001)
  cyl(pad,ink,-.012,.06,-.033,.015,.011).rotation.z=PI/2
  books(p,-1.157,.815,-.141,6,19)
  for(const s of [-1,1]){
    const x=-.889+s*.293
    block(p,indigo,x,.971,-.142,.018,.314,.211,.007)
    bar(p,brass,[x,.832,-.037],[x,1.114,-.037],.005)
  }
  // 耳机挂在书挡前的小支架上。
  const phones=group(p,'耳机',-.873,.814,.152)
  phones.rotation.y=.364
  cyl(phones,darkWood,0,.014,0,.121,.028)
  cyl(phones,brass,0,.029,0,.11,.004)
  bar(phones,brass,[0,.03,0],[0,.293,0],.012)
  bar(phones,darkWood,[-.04,.291,0],[.04,.291,0],.024)
  const arch=[[-.138,.161,0],[-.129,.24,0],[-.078,.306,0],[0,.329,0],[.078,.306,0],[.129,.24,0],[.138,.161,0]]
  tube(phones,indigo,arch,.021,24,10)
  tube(phones,mist,arch.map(([x,y])=>[x*1.11,y+.009,.01]),.006,24,7)
  for(const s of [-1,1]){
    const cup=group(phones,'',s*.127,.137,0)
    cup.rotation.z=s*.188
    ball(cup,mist,0,0,0,.036,.083,.069)
    ball(cup,ink,-s*.027,0,0,.029,.081,.068)
    oval(cup,indigo,-s*.049,0,0,.044,.013,1.28).rotation.y=PI/2
    cyl(cup,brass,s*.036,0,0,.034,.009).rotation.z=PI/2
    star(cup,cream,s*.043,0,0,.024).rotation.y=s*PI/2
  }
}
export function studyDetails(p,f){
  stationery(p,f)
  // 理线和支座。键盘与按键仍按落键轨迹的实际高度装配。
  block(p,indigo,0,.818,.251,.723,.008,.303,.004)
  block(p,0x92acbd,0,.824,.254,.715,.008,.291,.004)
  tube(p,ink,[[-.236,.84,.147],[-.328,.835,.024],[-.283,.826,-.221],[-.07,.833,-.317],[-.016,.886,-.222]],.006,28)
  f.shadow(p,0,.816,-.114,.942,.624)
  star(p,brass,0,.997,-.15,.011)
  ball(p,mat(0x79eac4,{basic:true}),.498,.999,-.15,.005)
  for(let i=0;i<15;i++)block(p,0x53627a,(i-7)*.036,1.486,-.215,.019,.005,.004)
  // 可旋转视角也能看到的机背贴纸。
  for(const [x,y,r] of [[-.422,1.485,.036],[-.365,1.527,.019],[.407,1.112,.029]])star(p,0xe1b769,x,y,-.219,r,4)
  const mini=whale(p,f,.732,.815,-.098,.249,-.472)
  mini.name='显示器旁的小鲸'
  f.shadow(p,.732,.816,-.091,.361,.369,.39)
  const pad=group(p,'速写簿',.998,.815,.171)
  pad.rotation.y=-.149
  block(pad,indigo,0,.017,0,.257,.032,.346,.008)
  block(pad,cream,0,.036,0,.246,.017,.336,.006)
  for(let i=0;i<8;i++)oval(pad,brass,-.123,.026,i*.04-.14,.027,.003,1,12)
  for(let i=0;i<10;i++)block(pad,0xbfcad0,.008,.0448,.133-.029*i,.193,.0005,.001)
  bar(pad,0x957462,[.054,.052,-.131],[-.043,.052,.09],.008)
  bar(pad,0xedbc89,[-.043,.052,.09],[-.051,.052,.109],.008,.001)
  return typeScreen(p)
}

export function casters(chair,f){
  // 椅根高 5cm，轮缘最低点落在地板上，椅子抽拉时整组同步移动。
  cyl(chair,ink,0,.232,0,.055,.239)
  cyl(chair,0x95a9b8,0,.361,0,.035,.141)
  cyl(chair,brass,0,.317,0,.056,.011)
  cyl(chair,ink,0,.412,0,.19,.047)
  for(let i=0;i<5;i++){
    const caster=group(chair,'脚轮')
    caster.rotation.y=i*TAU/5
    tube(caster,indigo,[[0,.16,0],[.131,.138,0],[.249,.103,0],[.334,.086,0],[.338,.058,0]],.029,12)
    bar(caster,0x95a9b8,[.338,.071,0],[.338,.012,0],.014)
    bar(caster,ink,[.337,.031,0],[.357,-.006,0],.021)
    for(const s of [-1,1]){
      cyl(caster,ink,.357,-.006,s*.023,.044,.026).rotation.x=PI/2
      cyl(caster,enamel,.357,-.006,s*.037,.026,.003).rotation.x=PI/2
      cyl(caster,brass,.357,-.006,s*.039,.012,.002).rotation.x=PI/2
    }
    f.shadow(caster,.357,-.048,0,.235,.185,.57)
  }
  f.shadow(chair,0,-.047,0,1.156,1.16,.365)
}
export function seatTrim(chair,f){
  const supports=group(chair,'腰托',0,.884,.378)
  supports.rotation.x=.117
  block(supports,indigo,0,-.02,0,.217,.755,.045,.018)
  for(const s of [-1,1]){
    tube(supports,enamel,[[0,-.306,.018],[.107*s,-.244,.018],[.239*s,-.146,.004],[.262*s,.249,-.018]],.019)
    bar(supports,ink,[s*.104,.24,0],[s*.104,.418,-.052],.011)
    oval(supports,brass,s*.252,-.181,0,.022,.006)
    tube(chair,0x99bbc2,[[.301*s,.491,.246],[.32*s,.491,.152],[.32*s,.491,-.198],[.3*s,.491,-.28],[.22*s,.491,-.305],[0,.491,-.305]],.005,23)
    tube(supports,0xa4bfce,[[.293*s,-.34,-.079],[.325*s,-.26,-.079],[.325*s,.143,-.079],[.302*s,.322,-.079],[.222*s,.349,-.079],[0,.349,-.079]],.005,22)
  }
  star(supports,brass,0,.19,.024,.048,4)
  for(const x of [-.071,.071])block(supports,mist,x,.112,.024,.025,.006,.006)
}
