import { T, TAU, v, rng, mesh, mat, block, ball, group, canvasTexture, clamp, cyl, tube, bar, oval, spin, batch, mix, grid, shade, painted } from './loft-forms.mjs'
import { H,halfX as X,halfZ as Z,stairs as S } from './loft-layout.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass } from './loft-finish.mjs'

function skyline(night){
  return canvasTexture(2560,1280,(ctx,w,h)=>{
    const r=rng(342)
    const sky=ctx.createLinearGradient(0,0,0,h)
    const stops=night?['#141731','#1e305a','#4b649a','#a795ac','#3d5192']:['#699acc','#92c6f3','#c1e3ff','#ffecd7','#f2dfd6']
    ;[0,.25,.454,.562,1].forEach((t,i)=>sky.addColorStop(t,stops[i]))
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
    const circle=(x,y,r,c)=>{
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
    }
    for(let i=0;i<600;i++){
      const x=r()*w,y=r()*h*.46,R=.25+r()*1.12
      if(night)circle(x,y,R,'#f6ebcebb')
    }
    circle(w*.531,h*.381,night?26:71,night?'#fff6d8':'#fffadf')
    for(let i=0;i<22;i++) {
      const x=r()*w,y=(.245+r()*.205)*h
      for(let j=0;j<29;j++){
        const dx=116*(r()-.5)*2.41
        const radius=(9+Math.pow(r(),3)*63)*(1-Math.abs(dx)/178)
        circle(x+dx,y-radius*.547+r()*7,radius,night?'#819abe13':'#ffffff47')
      }
    }
    for(let i=0;i<4;i++){
      const y=(.499+i*.024)*h
      ctx.beginPath();ctx.moveTo(0,h)
      for(let x=0;x<=w;x+=17){
        ctx.lineTo(x,y-Math.cos(x/111+i*3)*26-Math.cos(x/54+i*3)*14-16*r())
      }
      ctx.lineTo(w,h)
      ctx.fillStyle=night?['#495a88','#3d4a78','#35476c','#303d5d'][i]:['#bccfdf','#b7c9d3','#abbfbe','#8faeac'][i]
      ctx.fill()
    }
    for(let row=0;row<3;row++) for(let x=-2;x<w;){
      const W=10+r()*55,Y=h*(.502+row*.069+r()*.093),H=422
      const color=night?['#3b4770','#48537a','#243555','#374168']:['#ecdfce','#d5d6db','#aabbd0','#b6c8d7']
      ctx.fillStyle=color[(r()*4)|0]
      ctx.fillRect(x,Y,W,H)
      ctx.fillStyle=night?'#233354':'#879dbb'
      ctx.fillRect(x,Y,.225*W,H)
      ctx.fillRect(x-1,Y-2,W+2,3)
      for(let a=7;a<W-6;a+=8)for(let b=9;b<225;b+=12) {
        const lit=r()
        ctx.fillStyle=night?(lit<.41?'#ffdda4':'#283156'):(lit<.3?'#f3eadb':'#7392ad')
        ctx.fillRect(x+a,Y+b,4,6)
      }
      x+=W+2
    }
    for(let i=0;i<520;i++){
      const x=r()*w,y=h*(.635+.32*r()),rad=20+r()*60
      const palette=night?['#28364c','#223249','#152f3d']:['#789886','#93aa7c','#6b9085']
      circle(x,y,rad,palette[i%3])
    }
  })
}

// 远处天空随视角转动，无论相机如何绕行，窗框、栏杆与近处树木都有独立视差。
export function viewOutside(scene) {
  const sky=group(scene,'远景')
  const maps=[skyline(false),skyline(true)]
  const m=mat(0xffffff,{map:maps[0],side:T.BackSide,basic:true,fog:false})
  const dome=mesh(sky,new T.CylinderGeometry(28,28,28,72,1,true),m,0,1.08,0)
  const trees=group(sky,'窗外桂树')
  const r=rng(286)
  for(const [x,z,scale] of [[-1.15,-7.56,.97],[5.72,-7.71,1.09],[-4.45,-7.28,1.06],[-13.35,-2.52,1.09],[13.82,-5.94,1.12]]){
    const tree=group(trees,'',x,-3.8,z);tree.scale.setScalar(scale)
    bar(tree,0x8b5d40,[0,0,0],[0,4.5,0],.19,.072,7)
    for(let j=0;j<27;j++){
      const a=r()*TAU,L=.24+1.55*r(),h=3.7+r()*2.72
      const tip=[Math.cos(a)*L,h,Math.sin(a)*L]
      bar(tree,0x8c6043,[0,h-2,0],tip,.05,.022,6)
      for(let i=0;i<14;i++){
        const [dx,dy,dz]=tip.map((q,k)=>q+(r()-.5)*(k===1?.85:1.24))
        const colors=[0x547d4d,0x799648,0xb1bd5e,0xd9b761,0x87a754]
        if(i%3===0)bar(tree,0x986d47,tip,[dx,dy,dz],.015,.009,5)
        for(let q=0;q<3;q++) {
          const a=j*2.3+i+q*2.094
          const b=ball(tree,colors[(i+q)%5],dx+.094*Math.cos(a),dy+r()*.11,dz+.091*Math.sin(a),.159,.089,.027,5)
          b.rotation.set(r()*1.9-.94,a,r()*2.2-1)
          b.castShadow=false
        }
      }
    }
  }
  batch(trees)
  return (night,level)=>{m.map=maps[+night];dome.position.y=(level-1)*H+.98;trees.position.y=(level-1)*H*.52}
}

function floorboards(f,g,up,extension=0) {
  const seed=rng(4149+extension)
  const {board}=f
  const n=32,D=2*Z/n
  for(let i=0;i<(extension||n);i++){
    const z=(extension?Z:-Z)+(i+.5)*D
    const start=up&&z>-1.544&&z<3.38?-4.096:-X
    let x=start
    while(x<X-.01) {
      let w=1.409+1.82*seed()
      if(x===start)w*=.35+seed()*.65
      if(x+w>X-.49)w=X-x
      const c=[0xe3ab7c,0xd79a69,0xe2a671,0xe1a275,0xe8b17c,0xdd9b66,0xf0b383][Math.floor(7*seed())]
      board(g,c,x+w/2,-.047,z,w-.004,.094,D-.003,.0035)
      x+=w
    }
  }
  if(extension)return
  block(g,darkWood,up?.82:0,-.108,0,up?9.82:X*2,.058,Z*2)
  if(up) {
    block(g,darkWood,-4.899,-.108,-2.659,1.61,.058,2.381)
    block(g,darkWood,-4.899,-.108,3.608,1.61,.058,.483)
  }
  // 墙脚的漫射遮蔽
  for(const s of [-1,1]){
    if(up||s<0)f.shadow(g,0,.001,s*Z,19,.64,.32)
    f.shadow(g,s*X,.001,0,.82,13,.28)
  }
}

function drape(g,f,x,top,z,length,width,phase) {
  const geo=grid(42,30,(u,t)=>{
    const a=TAU*(u*5+.06*Math.sin(t*5+u*2))
    const rad=.045+.037*(1-t)**2
    const offset=.039*Math.sin(a*.5+phase)*(1-t)
    return [(u-.5)*width*(1.31-.34*t)+offset, (t-1)*length+.024*Math.cos(a)*(1-t),Math.sin(a)*rad+.042*Math.cos(t*8+phase)]
  },{wrap:false})
  painted(geo,(x,y,z,u,t)=>shade(0xddbda9,0xfffaf0,.5+.43*Math.cos(u*TAU*5)+.07*t))
  const m=mat(0xffffff,{side:T.DoubleSide,vertexColors:true,transparent:true,opacity:.87,depthWrite:false})
  const b=mesh(g,geo,m,x,top,z)
  b.castShadow=false;b.renderOrder=3
  for(let i=0;i<6;i++){
    const o=oval(g,darkWood,x+width*(i/5-.5),top+.027,z,.051,.008,1,14)
    o.rotation.y=Math.PI/2
  }
}
function windowFrame(g,f,x,y,w,h,{curtain=false,door=false}={}) {
  const {board}=f
  const pane=group(g,door?'阳台推拉门':'木窗',x,y,0)
  for(const s of [-1,1]){
    board(pane,oak,s*(w/2-.04),0,.031,.109,h+.079,.19)
    board(pane,honey,0,s*(h/2-.026),.046,w+.124,.097,.183)
  }
  board(pane,honey,0,0,.065,.071,h,.115)
  if(door){
    for(const s of [-1,1]){
      board(pane,lightOak,s*w*.263,0,.034,.055,h-.06,.093)
      block(pane,darkWood,s*.061,-.139,.143,.021,.204,.028,.009)
    }
  } else board(pane,lightOak,0,-h/2,.097,w+.145,.082,.363,.013)
  if(curtain){
    const z=.239,top=h/2+.173
    bar(pane,darkWood,[-w*.55,top,z],[w*.55,top,z],.022,.022,14)
    for(const s of [-1,1]){
      ball(pane,brass,s*w*.55,top,z,.057)
      drape(pane,f,s*w*.451,top-.039,z,h+.049,door?.662:.59,1+s)
    }
  }
}
function wall(g,f,width,h,openings) {
  let from=-width/2
  const panel=(x0,x1,y0,y1)=>{
    if(y1-y0<.002||x1-x0<.002)return
    const tile=block(g,0xffead6,(x0+x1)*.5,(y0+y1)*.5,-.082,x1-x0,y1-y0,.166)
    if(y0===0)f.board(g,oak,(x0+x1)/2,.063,.026,x1-x0,.126,.081)
    if(y1===h)f.board(g,oak,(x0+x1)/2,h-.141,.024,x1-x0,.171,.177)
    return tile
  }
  for(const a of openings) {
    const {x,y,w,h:wh}=a
    panel(from,x-w/2,0,h);panel(x-w/2,x+w/2,0,y-wh/2)
    panel(x-w/2,x+w/2,y+wh/2,h)
    windowFrame(g,f,x,y,w,wh,a)
    from=x+w/2
  }
  panel(from,width/2,0,h)
  f.board(g,oak,0,h-.095,.044,width,.17,.192)
}
function stairFlight(g,f) {
  const {board}=f
  const h=H/S.count,d=(S.start-S.end)/S.count
  for(let i=0;i<S.count;i++){
    const a=S.start-(i+.5)*d,y=(i+1)*h
    board(g,honey,S.x,y/2-.02,a,S.width,y-.04,d+.01,.003)
    board(g,lightOak,S.x,y-.026,a,S.width+.012,.052,d+.038)
    block(g,f.fabric(0x7b91b4),S.x,y+.005,a+.016,1.057,.013,d+.029,.005)
    block(g,f.fabric(0x677f9f),S.x,y-h*.5,a+d/2+.006,1.057,h,.013)
    for(const s of [-1,1]){
      block(g,f.fabric(0xf2d39b),S.x+s*.47,y+.012,a+.008,.014,.006,d+.006)
      block(g,f.fabric(0xf2d39b),S.x+s*.47,y-h/2,a+d/2+.013,.014,h,.007)
    }
    if(i%2===0||i===S.count-1){
      const x=S.x+.662
      const b=i%8===0||i===S.count-1
      board(g,honey,x,y+.419,a,b?.103:.049,.865,b?.106:.051)
      if(b)ball(g,oak,x,y+.92,a,.083)
    }
  }
  const rail=board(g,honey,S.x+.668,H/2+.937,(S.start+S.end)/2,.109,.092,Math.hypot(S.start-S.end,H)+.123,.024)
  rail.rotation.x=Math.atan2(H,S.start-S.end)
  const trim=board(g,oak,S.x+.664,H/2-.016,(S.start+S.end)/2,.118,.195,Math.hypot(S.start-S.end,H),.009)
  trim.rotation.x=rail.rotation.x
  f.shadow(g,-4.23,.006,.586,.765,6.48,.351)
}
function landing(g,f) {
  for(let i=0;i<=14;i++){
    const z=-1.34+i*.325,large=i%7===0
    f.board(g,honey,-4.052,.472,z,large?.115:.064,.943,large?.115:.064)
    if(large)ball(g,oak,-4.052,1.02,z,.078)
  }
  f.board(g,honey,-4.052,.931,.946,.121,.109,4.747,.024)
  f.board(g,oak,-4.052,.048,.946,.114,.089,4.738,.013)
  for(let i=0;i<5;i++)f.board(g,honey,-4.273-.31*i,.45,3.259,.058,.914,.059)
  f.board(g,honey,-4.87,.917,3.259,1.65,.092,.119)
}

// 正面和顶面按相机穿越墙面的方向剖开，房间主体与楼梯都保留真实纵深。
export function architecture(scene,f) {
  const stair=group(scene,'木楼梯')
  stairFlight(stair,f);batch(stair)
  const levels=[]
  for(const i of [0,1]){
    const g=group(scene,i?'阁楼':'起居室',0,i*H,0)
    const floor=group(g,'地板')
    floorboards(f,floor,i>0)
    if(i)landing(floor,f)
    batch(floor)
    const walls=[]
    const h=i?2.72:H
    for(let k=0;k<4;k++){
      const a=k*Math.PI*.5
      const p=group(g,'墙面 '+k,-X*Math.sin(a),0,-Z*Math.cos(a))
      p.rotation.y=a
      const width=k%2?2*Z:2*X
      let op=[]
      if(k===0)op=i?[{x:.54,y:1.728,w:3.49,h:1.444,curtain:true}]:
        [{x:-2.441,y:1.77,w:1.45,h:1.335},{x:1.414,y:1.365,w:3.81,h:2.73,curtain:true,door:true}]
      if(k===1)op=i?[{x:.014,y:1.695,w:1.673,h:1.403}]:[{x:-1.74,y:2.067,w:1.65,h:1.466}]
      if(k===2)op=[{x:0,y:1.791,w:3.544,h:1.329,curtain:true}]
      if(k===3 && !i)op=[{x:1.84,y:1.88,w:1.576,h:1.42,curtain:true}]
      wall(p,f,width,h,op)
      if(k===0) {
        for(const x of i?[-5.61,-1.565,2.693,5.61]:[-5.6,-.738,3.582,5.58]) f.board(p,oak,x,h/2,.064,.173,h,.152)
        if(!i) {
          f.board(p,oak,1.38,-.069,-.714,4.326,.119,1.424)
          for(let n=0;n<=15;n++)f.board(p,oak,-.557+.259*n,.48,-1.31,.048,.965,.048)
          f.board(p,honey,1.39,.972,-1.31,4.03,.089,.116)
        }
      }
      if(i&&!(k%2)){
        const tri=new T.Shape()
        tri.moveTo(-X,h);tri.lineTo(X,h);tri.lineTo(0,h+1.375);tri.closePath()
        mesh(p,new T.ShapeGeometry(tri),mat(0xffebd5,{side:T.DoubleSide}))
        f.board(p,oak,0,h+.627,.025,.173,1.392,.149)
      }
      batch(p); walls.push(p)
    }
    const ceiling=group(g,'顶梁')
    if(!i){
      const trim=-4.096,start=-1.47,end=3.344
      f.board(ceiling,0xe7b887,(trim+X)/2,H+.042,0,X-trim,.089,2*Z)
      for(const [lo,hi] of [[-Z,start],[end,Z]]){
        f.board(ceiling,0xe7b887,(trim-X)/2,H+.042,(hi+lo)/2,X+trim,.089,hi-lo)
        f.board(ceiling,oak,-5,H-.063,(hi+lo)/2,.178,.164,hi-lo)
      }
      for(let j=-3;j<=5;j+=2)f.board(ceiling,oak,j,H-.063,0,.178,.164,2*Z)
      for(let j=0;j<32;j++){
        const z=-Z+.244*j,left=z>start&&z<end?trim:-X
        f.board(ceiling,0xc28d62,(left+X)/2,H-.007,z,X-left,.012,.008,0)
      }
    }else{
      for(const s of [-1,1]){
        const angle=-s*Math.atan2(1.375,X)
        const ww=Math.hypot(X,1.375)
        const r=group(ceiling,'',s*X*.5,h+.687,0)
        r.rotation.z=angle
        f.board(r,0xe7b280,0,.038,0,ww,.082,2*Z)
        for(let j=-3.77;j<3.84;j+=1.89)f.board(r,oak,0,-.081,j,ww,.176,.164)
        for(let j=0;j<26;j++)f.board(r,0xbe835c,-ww*.5+j*.234,-.007,0,.009,.018,2*Z,0)
      }
      f.board(ceiling,oak,0,h+1.211,0,.21,.253,2*Z)
    }
    ceiling.traverse(m=>{if(m.isMesh)m.castShadow=false})
    batch(ceiling)
    levels.push({g,walls,ceiling,floor})
  }
  // 客厅正面的剖切机位会越过前墙。延续近景的木地板和顶梁，避免狭窄画幅里露出屋底。
  const approach=group(scene,'前廊'),under=group(approach,'延伸木地板'),beams=group(approach,'延伸顶梁')
  floorboards(f,under,false,19);batch(under)
  const length=4.85
  f.board(beams,0xe7b887,0,H+.042,Z+length*.5,X*2,.089,length)
  for(let x=-5;x<=5;x+=2)f.board(beams,oak,x,H-.063,Z+length*.5,.178,.164,length)
  for(let j=0;j<20;j++)f.board(beams,0xc28d62,0,H-.007,-Z+.244*(j+32),X*2,.012,.008,0)
  batch(beams)
  // 透过一楼楼梯口可见二楼墙面。
  const shaft=group(scene,'楼梯间上墙')
  block(shaft,0xffe1c6,-X,H+.954,.76,.117,2.113,5.62)
  block(shaft,0xf7d3b1,-4.934,H+.954,-2.076,1.68,2.113,.132)
  f.board(shaft,oak,-5.58,H+.089,.75,.147,.184,5.63)
  f.board(shaft,oak,-4.926,H+.089,-2.018,1.646,.184,.175)
  batch(shaft)
  for(const g of [approach,shaft])g.traverse(o=>{if(o.isMesh)o.castShadow=false})
  function cut(camera,level,climbing=false){
    const {x,y,z}=camera.position
    approach.visible=level===1&&!climbing&&z>Z-.334&&Math.abs(x)<X&&y<4.4
    beams.visible=y<3.07
    shaft.visible=level===1&&!climbing&&y<3.07
    for(const [i,item] of levels.entries()){
      item.g.visible=(i+1===level)||climbing
      item.walls.forEach((p,k)=>{
        const inside=[z>-Z+.344,x>-X+.31,z<Z-.334,x<X-.354][k]
        p.visible=inside
      })
      item.ceiling.visible=y<i*H+(i?2.65:3.07)&&!climbing
    }
  }
  return {levels,stair,cut}
}
