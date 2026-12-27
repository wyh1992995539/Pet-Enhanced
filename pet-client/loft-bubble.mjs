// 屋内只显示当前一句。三维头部投影采用 CSS 像素，与渲染分辨率和系统缩放无关。
const bound=(n,lo,hi)=>Math.min(Math.max(n,lo),Math.max(lo,hi))
const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c))

export function placeBubble({x,y,r,width,height,w,h,blocked=[],previous}){
  const margin=12,gap=16,reach=1.11*r+gap
  const maxLeft=width-w-margin,maxTop=height-h-margin
  let best
  // 优先头顶。如果近景没有留白，改放在脸侧。被界面挡住时沿边平移，不移动相机。
  function candidate(side,px,py,base){
    const vertical=side==='above'||side==='below'
    const left=bound(px,margin,maxLeft),top=bound(py,margin,maxTop)
    const tail=vertical?bound(x-left,20,w-20):bound(y-top,19,h-19)
    const tipX=vertical?left+tail:side==='left'?left+w:left
    const tipY=vertical?side==='above'?top+h:top:top+tail
    const dx=x-bound(x,left,left+w),dy=y-bound(y,top,top+h)
    const cut=Math.max(0,r+gap*.6-Math.hypot(dx,dy))
    let cost=base+(side===previous?-18:0)+Math.abs(Math.hypot(x-tipX,y-tipY)-reach)*.8
      +cut*9+Math.hypot(left-px,top-py)*.45
    for(const b of blocked){
      const area=overlap(left,left+w,b.left-8,b.right+8)*overlap(top,top+h,b.top-8,b.bottom+8)
      if(area)cost+=80+area*.22
    }
    if(!best||cost<best.cost)best={side,left,top,tail,cost}
  }
  function trySide(side,left,top,priority){
    candidate(side,left,top,priority)
    for(const b of blocked){
      const px=bound(left,margin,maxLeft),py=bound(top,margin,maxTop)
      if(px+w<=b.left-8||px>=b.right+8||py+h<=b.top-8||py>=b.bottom+8)continue
      candidate(side,b.left-w-9,top,priority+14)
      candidate(side,b.right+9,top,priority+14)
      candidate(side,left,b.top-h-9,priority+14)
      candidate(side,left,b.bottom+9,priority+14)
    }
  }
  trySide('above',x-w/2,y-reach-h,0)
  if(best.cost>12){
    trySide('right',x+reach,y-r*.3-h*.56,32)
    trySide('left',x-reach-w,y-r*.3-h*.56,34)
    trySide('below',x-w/2,y+reach,360)
  }
  return best
}

// 按实际字形宽度和行高测量。尽量在句末翻页，不能从中间拆开表情、组合字或链接文字的字符。
export function splitPages(text,fits){
  if(!text)return []
  if(fits(text))return [text]
  const chars=Array.from(new Intl.Segmenter('zh-CN',{granularity:'grapheme'}).segment(text),s=>s.segment)
  const pages=[]
  for(let start=0;start<chars.length;){
    let lo=start+1,hi=chars.length
    while(lo<hi){
      const n=Math.ceil((lo+hi)/2)
      if(fits(chars.slice(start,n).join('')))lo=n
      else hi=n-1
    }
    if(lo<chars.length){
      const min=start+Math.ceil((lo-start)*.66)
      for(let i=lo;i>=min;i--){
        if(/[。！？…；!?.\n]/u.test(chars[i-1])){lo=i;break}
      }
    }
    pages.push(chars.slice(start,lo).join(''))
    start=lo
  }
  return pages
}

export function createBubble(stage){
  const get=id=>document.getElementById(id)
  const el=get('speech'),words=get('reply'),dots=get('thinking'),pages=get('pages')
  const prev=get('prevPage'),next=get('nextPage'),label=get('pageNumber')
  const {head}=stage.pet,{camera}=stage.rig
  const point=head.position.clone()
  const controls=[...document.querySelectorAll('#floor,.toolbar,#itinerary,#voiceBar,#settings,#actions,#emote,#emotions,.views,#dock,#talk,#mic,#compose,#toast')]
  let dirty=true,reflow=false,boxes=[],w=0,h=0,side='',lastPoint=null
  let text='',parts=[],index=0,ttl=0,last=0,minimum=0,voiced=false
  const observer=new ResizeObserver(()=>{
    dirty=true
    if(!el.hidden&&!reflow)position()
  })
  for(const item of [el,...controls])observer.observe(item)
  function resize(){dirty=true;reflow=!!text}
  window.addEventListener('resize',resize)
  document.fonts.addEventListener('loadingdone',resize)
  function hide(){
    el.hidden=true;words.textContent='';text='';parts=[];reflow=false;side='';lastPoint=null
    dots.hidden=pages.hidden=true;voiced=false
  }
  function page(i){
    index=bound(i,0,parts.length-1)
    const part=parts[index]
    words.textContent=part
    pages.hidden=parts.length<2
    label.textContent=(index+1)+' / '+parts.length
    prev.disabled=!index;next.disabled=index===parts.length-1
    ttl=Math.max(minimum,6100,2300+Array.from(part).length*205)
    last=performance.now();dirty=true
  }
  function layout(){
    const offset=parts.slice(0,index).join('').length
    const maxLines=bound(Math.floor(innerHeight/142),3,5)
    const limit=maxLines*parseFloat(getComputedStyle(words).lineHeight)+1
    // 测量时不朗读临时试排的文字。分页完成后只把当前页交给辅助技术。
    words.setAttribute('aria-busy','true')
    words.style.removeProperty('max-width')
    pages.hidden=true
    parts=splitPages(text,s=>{words.textContent=s;return words.offsetHeight<=limit})
    let start=0,i=0
    while(i+1<parts.length&&start+parts[i].length<=offset)start+=parts[i++].length
    page(i)
    // 均衡换行只改变行长，浏览器仍可能保留单行的最大宽度。按最宽一行收拢短气泡。
    if(parts.length===1&&words.offsetHeight>parseFloat(getComputedStyle(words).lineHeight)+1){
      const range=document.createRange(),height=words.offsetHeight
      range.selectNodeContents(words)
      // Range 给出动画缩放后的屏幕宽度，CSS 的 max-width 使用缩放前的布局宽度。
      const scale=words.getBoundingClientRect().width/words.offsetWidth||1
      const widest=Math.max(0,...Array.from(range.getClientRects(),rect=>rect.width))/scale
      if(widest&&widest<words.clientWidth-12){
        words.style.maxWidth=Math.ceil(widest+4)+'px'
        if(words.offsetHeight>height)words.style.removeProperty('max-width')
      }
    }
    words.removeAttribute('aria-busy')
    reflow=false
  }
  prev.onclick=()=>page(index-1)
  next.onclick=()=>page(index+1)
  function show(value,ms=0,voice=false){
    if(!value)return
    text=value;parts=[];index=0;minimum=ms;voiced=voice
    el.hidden=false;dots.hidden=true;words.hidden=false
    reflow=true;update()
  }
  function wait(){
    hide()
    el.hidden=false;dots.hidden=false;words.hidden=true
    dirty=true;update()
  }
  function update(){
    if(el.hidden||get('overlay').hidden)return
    const now=performance.now()
    if(text){
      if(reflow)layout()
      // 悬停或选择文字时停留，录音播放完毕前保留最后一页。
      const selection=document.getSelection()
      const reading=el.matches(':hover')||el.querySelector('button:focus-visible')||
        selection&&!selection.isCollapsed&&selection.containsNode(words,true)
      if(!document.hidden&&!reading&&!(voiced&&index===parts.length-1))ttl-=Math.min(250,now-last)
      last=now
      if(ttl<=0){
        if(index+1===parts.length){hide();return}
        page(index+1)
      }
    }
    position()
  }
  function position(){
    if(get('overlay').hidden)return
    if(dirty){
      w=el.offsetWidth;h=el.offsetHeight
      boxes=controls.map(item=>item.getBoundingClientRect()).filter(b=>b.width&&b.height)
      dirty=false
    }
    head.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse)
    const unit=innerHeight*.5*camera.projectionMatrix.elements[5]/Math.max(.1,-point.z)
    point.applyMatrix4(camera.projectionMatrix)
    const x=bound((point.x+1)*innerWidth*.5,0,innerWidth)
    const y=bound((1-point.y)*innerHeight*.5,0,innerHeight)
    const r=bound(unit*.38,16,innerHeight*.48)
    // 滤掉呼吸和说话时的细小抖动，镜头或拖动出现大幅位移时直接跟随。
    if(!lastPoint||Math.hypot(x-lastPoint.x,y-lastPoint.y)>45)lastPoint={x,y}
    else{
      lastPoint.x+=(x-lastPoint.x)*.38;lastPoint.y+=(y-lastPoint.y)*.38
    }
    const p=placeBubble({...lastPoint,r,w,h,width:innerWidth,height:innerHeight,blocked:boxes,previous:side})
    side=p.side
    if(el.dataset.side!==side)el.dataset.side=side
    el.style.transform='translate3d('+Math.round(p.left)+'px,'+Math.round(p.top)+'px,0)'
    el.style.setProperty('--tail',Math.round(p.tail)+'px')
  }
  function destroy(){
    observer.disconnect()
    window.removeEventListener('resize',resize)
    document.fonts.removeEventListener('loadingdone',resize)
  }
  return {show,hide,wait,update,destroy,endVoice(){voiced=false},get visible(){return !el.hidden},
    get thinking(){return !el.hidden&&!dots.hidden}}
}
