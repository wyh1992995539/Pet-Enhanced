import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {placeBubble,splitPages} from '../pet-client/loft-bubble.mjs'

test('写字只用一条输入栏，角色点击、气泡和旧的侧栏均不唤起输入',()=>{
  const read=name=>readFileSync(new URL('../pet-client/'+name,import.meta.url),'utf8')
  const html=read('loft.html'),app=read('loft-app.mjs'),chat=read('loft-dialog.mjs')
  assert.match(html,/id="writeLabel">写字</)
  assert.match(html,/aria-controls="compose"/)
  assert.match(html,/id="reply" role="status"/)
  assert.match(html,/rows="1" maxlength="500"/)
  assert.equal([...html.matchAll(/<textarea/g)].length,1)
  assert.doesNotMatch(html,/id="(?:messages|conversation|connection|chatMic)"|role="log"/)
  assert.doesNotMatch(chat,/\.history\(|\.innerHTML|localStorage|sessionStorage|speech\.addEventListener/)
  assert.doesNotMatch(app,/hit\.id==='pet'\)ui\.chat\.open|点击对话|打开对话/)
  assert.match(chat,/isComposing/)
  assert.match(chat,/messageId&&seen\.has/)
  assert.doesNotMatch(read('loft-camera.mjs'),/if\(chat\)/)
})
test('短句保持完整，长回复能原样拼回，不丢标点、换行或组合表情',()=>{
  const s=new Intl.Segmenter('zh-CN',{granularity:'grapheme'})
  const pieces=t=>[...s.segment(t)].map(c=>c.segment)
  for(const raw of ['好呀！','来，喝茶。🍵','早安🌞\n祝你今天开心！\n','你好。我的头发是蓝色的。'.repeat(35),
    '小鲸鱼👩‍👩‍👧‍👧带着一只小猫🐈‍⬛来啦e\u0301！'.repeat(16),'𠮷'.repeat(300)]){
    const chars=pieces(raw)
    for(const size of [1,9,37,70,500]){
      const parts=splitPages(raw,p=>pieces(p).length<=size)
      assert.equal(parts.join(''),raw)
      assert.deepEqual(parts.flatMap(pieces),chars)
      assert.ok(parts.every(part=>part.length>0&&pieces(part).length<=size))
      if(chars.length<=size)assert.deepEqual(parts,[raw])
    }
  }
  assert.deepEqual(splitPages('',()=>true),[])
  assert.deepEqual(splitPages('今天想去阳台。你呢？',t=>t.length<=8),['今天想去阳台。','你呢？'])
})
test('全景贴近头顶，特写移到脸侧，窗口边缘限制气泡和尾巴',()=>{
  const normal={x:660,y:325,r:124,w:310,h:50,width:1323,height:744}
  assert.equal(placeBubble(normal).side,'above')
  assert.equal(placeBubble(normal).tail,155)
  const close={...normal,y:231,r:223,h:152}
  assert.equal(placeBubble(close).side,'right')
  assert.equal(placeBubble({...close,previous:'left'}).side,'left')
  assert.equal(placeBubble({...close,x:1080}).side,'left')
  for(const [width,height] of [[660,450],[800,540],[1440,810],[2048,1152]]){
    const w=Math.min(320,width*.33),h=height>700?174:115
    for(let i=0;i<=12;i++)for(let j=0;j<=8;j++){
      const pos=placeBubble({x:width*i/12,y:height*j/8,r:height*.18,width,height,w,h})
      assert.ok(pos.left>=12&&pos.left+w<=width-11.99)
      assert.ok(pos.top>=12&&pos.top+h<=height-11.99)
      assert.ok(pos.tail>=19&&pos.tail<=(['above','below'].includes(pos.side)?w:h)-19)
    }
  }
})
test('紧凑模式的气泡避开多行输入、镜头组、楼层和工具栏',()=>{
  const blocked=[{left:12,top:12,right:203,bottom:66},{left:344,top:12,right:648,bottom:65},
    {left:74,top:340,right:493,bottom:438},{left:12,top:242,right:61,bottom:438}]
  for(const [y,r,h] of [[190,74,66],[161,133,113],[195,74,44]]){
    const w=218,q=placeBubble({width:660,height:450,x:330,y,r,w,h,blocked})
    for(const b of blocked)assert.ok(q.left>=b.right||q.left+w<=b.left||q.top>=b.bottom||q.top+h<=b.top)
    assert.ok(['above','left','right'].includes(q.side))
  }
})
