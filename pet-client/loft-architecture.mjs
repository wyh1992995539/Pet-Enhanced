import { T, TAU, v, rng, mesh, mat, block, ball, group, bar, oval, batch, grid, shade, painted, smooth } from './loft-forms.mjs'
import { H,halfX as X,halfZ as Z,gate } from './loft-layout.mjs'
import { stairFlight,landingRail } from './loft-staircase.mjs'
import { atticGable, lowerPanels, tiebacks } from './loft-trim.mjs'
import { parlor,drapery } from './loft-parlor.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass } from './loft-finish.mjs'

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
function windowFrame(g,f,x,y,w,h,{curtain=false,door=false,sash=false}={}) {
  const {board}=f
  const pane=group(g,door?'阳台推拉门':'木窗',x,y,0)
  for(const s of [-1,1]){
    board(pane,oak,s*(w/2-.04),0,.031,.109,h+.079,.19)
    if(!door||s>0)board(pane,honey,0,s*(h/2-.026),.046,w+.124,.097,.183)
  }
  if(door){
    // 两扇门分别滑到两侧的固定玻璃前，低轨道与平台齐平。
    board(pane,darkWood,0,-h/2+.003,-.029,w-.092,.012,.253,.003)
    for(const dz of [-.096,.027])block(pane,brass,0,-h/2+.01,dz,w-.094,.008,.01)
    for(const s of [-1,1]){
      board(pane,lightOak,s*w*.263,0,-.072,.061,h-.06,.087)
      const rail=group(pane,s===1?'右扇':'左扇',0,0,.032)
      rail.userData.moving=true
      for(const x of [.023,w*.261-.015])board(rail,honey,s*x,0,0,.05,h-.046,.073)
      for(const y of [h*.5-.08,-h*.5+.069])board(rail,honey,s*w*.131,y,0,w*.257,.089,.071)
      for(const side of [-1,1]){
        block(rail,edge,s*.045,-.196,side*.079,.024,.238,.031,.008)
        for(const y of [-.298,-.094])block(rail,brass,s*.045,y,side*.049,.034,.031,.069,.006)
      }
      batch(rail)
    }
  } else {
    board(pane,honey,0,0,.065,.071,h,.115)
    board(pane,lightOak,0,-h/2,.097,w+.145,.082,.363,.013)
  }
  if(curtain){
    const z=.239,top=h/2+.173
    const ends=Math.max(w*.55+(sash?.183:0),w*.451+(door?.401:.361))
    bar(pane,darkWood,[-ends,top,z],[ends,top,z],.022,.022,14)
    for(const s of [-1,1]){
      ball(pane,brass,s*ends,top,z,.057)
      drape(pane,f,s*w*.451,top-.039,z,h+.049,door?.662:.59,1+s)
      if(sash)tiebacks(pane,f,s,w,h,top-.029,z)
      else if(!door)drapery(pane,f,s,w,h,top,z)
    }
  }
}
function wall(g,f,width,h,openings,plaster=0xffead6) {
  let from=-width/2
  const panel=(x0,x1,y0,y1)=>{
    if(y1-y0<.002||x1-x0<.002)return
    const tile=block(g,plaster,(x0+x1)*.5,(y0+y1)*.5,-.082,x1-x0,y1-y0,.166)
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
// 正面和顶面按相机穿越墙面的方向剖开，房间主体与楼梯都保留真实纵深。
export function architecture(scene,f) {
  const {stair,light}=stairFlight(scene,f)
  const levels=[]
  for(const i of [0,1]){
    const g=group(scene,i?'阁楼':'起居室',0,i*H,0)
    const floor=group(g,'地板')
    floorboards(f,floor,i>0)
    if(i)landingRail(floor,f)
    batch(floor)
    const walls=[]
    const h=i?2.72:H
    for(let k=0;k<4;k++){
      const a=k*Math.PI*.5
      const p=group(g,'墙面 '+k,-X*Math.sin(a),0,-Z*Math.cos(a))
      p.rotation.y=a
      const width=k%2?2*Z:2*X
      let op=[]
      if(k===0)op=i?[{x:.54,y:1.728,w:3.49,h:1.444,curtain:true,sash:true}]:
        [{x:-2.441,y:1.77,w:1.45,h:1.335},{x:1.414,y:1.365,w:3.81,h:2.73,curtain:true,door:true}]
      if(k===1)op=i?[{x:.014,y:1.695,w:1.673,h:1.403}]:[{x:-1.74,y:2.067,w:1.65,h:1.466}]
      if(k===2)op=[{x:0,y:1.791,w:3.544,h:1.329,curtain:true,sash:!!i}]
      if(k===3 && !i)op=[{x:1.84,y:1.88,w:1.576,h:1.42,curtain:true}]
      wall(p,f,width,h,op,!i&&k===2?0xdac4ab:!i&&k===1?0xefd9c3:0xffead6)
      if(i)lowerPanels(p,f,width,k)
      else parlor(p,f,k,width)
      if(k===0) {
        for(const x of i?[-5.61,-1.565,2.693,5.61]:[-5.6,-.738,3.582,5.58]) f.board(p,oak,x,h/2,.064,.173,h,.152)
      }
      if(i&&!(k%2))atticGable(p,f,h)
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
  // 楼梯井从二楼能一直看到一楼地面。两层共用原来的木地板和左墙，
  // 避免隐藏起居室时把井底也一并移除。左墙仍服从相机剖切。
  const stairwell=group(scene,'楼梯间下层')
  stairwell.add(levels[0].floor,levels[0].walls[1])
  const lining=group(stairwell,'楼板封边')
  f.board(lining,oak,-4.072,H-.112,.948,.106,.202,4.782,.009)
  f.board(lining,honey,-4.114,H-.192,.948,.029,.035,4.78,.006)
  for(const z of [-1.454,3.358])f.board(lining,oak,-4.896,H-.105,z,1.596,.183,.087,.007)
  batch(lining)
  // 客厅正面的剖切机位会越过前墙。延续近景的木地板和顶梁，避免狭窄画幅里露出屋底。
  const approach=group(scene,'前廊'),under=group(approach,'延伸木地板'),beams=group(approach,'延伸顶梁')
  floorboards(f,under,false,19);batch(under)
  const length=4.85
  f.board(beams,0xe7b887,0,H+.042,Z+length*.5,X*2,.089,length)
  for(let x=-5;x<=5;x+=2)f.board(beams,oak,x,H-.063,Z+length*.5,.178,.164,length)
  for(let j=0;j<20;j++)f.board(beams,0xc28d62,0,H-.007,-Z+.244*(j+32),X*2,.012,.008,0)
  batch(beams)
  // 楼梯跟拍需要从左墙外侧看入。把靠近镜头的前墙、木地板和踢脚线连续铺到画面外。
  const hall=group(scene,'楼梯近景')
  block(hall,0xdac4ab,-X-2.847,H*.5,Z+.081,5.701,H,.166)
  f.board(hall,oak,-X-2.85,.063,Z-.026,5.708,.126,.081)
  f.board(hall,oak,-X-2.85,H-.141,Z-.024,5.709,.171,.177)
  for(let j=0;j<32;j++){
    f.board(hall,j%2?0xe5a87a:0xe1a275,-X-2.85,-.047,Z-(j+.5)*Z/16,5.7,.094,Z/16-.003,.0035)
  }
  f.shadow(hall,-X-1.445,.002,Z,7.893,.646,.296)
  batch(hall)
  // 贴着阁楼侧墙看鱼时镜头会越过近侧窗台。补出视锥内的墙角与木地板，
  // 以免在踢脚板下看见海水。俯看、外景和完整立面仍使用小屋的真实尺寸。
  const bay=group(levels[1].g,'窗台近景')
  floorboards(f,bay,false,12)
  for(const side of [-1,1]){
    const corner=group(bay,'墙角',side*X,0,Z+1.433)
    corner.rotation.y=-side*Math.PI/2
    wall(corner,f,2.872,2.72,[])
    lowerPanels(corner,f,2.872,3)
    f.board(corner,honey,-side*1.43,1.336,.058,.096,2.664,.114,.016)
  }
  batch(bay)
  bay.traverse(m=>{if(m.isMesh)m.castShadow=false})
  // 透过一楼楼梯口可见二楼墙面。
  const shaft=group(scene,'楼梯间上墙')
  block(shaft,0xffe1c6,-X,H+.954,.76,.117,2.113,5.62)
  block(shaft,0xf7d3b1,-4.934,H+.954,-2.076,1.68,2.113,.132)
  f.board(shaft,oak,-5.58,H+.089,.75,.147,.184,5.63)
  f.board(shaft,oak,-4.926,H+.089,-2.018,1.646,.184,.175)
  batch(shaft)
  for(const g of [hall,approach,shaft])g.traverse(o=>{if(o.isMesh)o.castShadow=false})
  const leaves=['左扇','右扇'].map(key=>levels[0].walls[0].getObjectByName(key))
  // 屋顶剖开也要保留屋檐投影，否则一转到沙发后面，整幅墙画会突然泛白。
  // 只投射阴影，不写入主画面的颜色、深度或交互拾取体。
  const shadeOnly=mat(0xffffff,{basic:true,transparent:true,opacity:0,depthWrite:false,colorWrite:false,side:T.DoubleSide})
  const eave=block(levels[0].g,shadeOnly,.993,H-.016,1.272,10.078,.032,5.496)
  eave.castShadow=true
  eave.name='起居室屋檐投影'
  function cut(camera,level,climbing=false,life){
    const {x,y,z}=camera.position
    const out=level===1&&!climbing&&life?.z<gate.z-.27
    const facade=out&&z<gate.z-.713
    const open=life&&level===1?smooth((2.39-Math.hypot(life.x-gate.x,life.z-gate.z))/1.47):0
    leaves[0].position.x=-gate.w*.5*open;leaves[1].position.x=gate.w*.5*open
    approach.visible=level===1&&!climbing&&z>Z-.334&&Math.abs(x)<X&&y<4.4
    hall.visible=x< -X+.31&&z<Z-.334&&y<H+1.7&&(climbing||level===1&&!out)
    const back=Z-.514
    bay.visible=level===2&&!climbing&&z>back&&Math.abs(x)<X-.211&&y<H+2.539&&life?.z>.953
    // 梁底低于楼板。镜头到达木梁下方之前就揭开顶面，避免跟拍时闪过整屏木纹。
    beams.visible=y<2.912
    lining.visible=level===2||climbing||facade
    shaft.visible=level===1&&!climbing&&y<2.912
    for(const [i,item] of levels.entries()){
      item.g.visible=(i+1===level)||climbing||facade
      item.walls.forEach((p,k)=>{
        const inside=[z>-Z+.344,x>-X+.31,z<(i?back:Z-.334),x<X-.354][k]
        p.visible=facade||inside
        if(!facade&&k===0&&out){
          const t=(gate.z-z)/(life.z-z||1)
          const through=Math.abs(x+(life.x-x)*t-gate.x)<.646&&y+(life.y+.83-y)*t<2.358
          p.visible=inside&&through&&open>.825
        }
      })
      item.ceiling.visible=facade||y<i*H+(i?2.472:2.912)&&!climbing
    }
    return facade
  }
  return {levels,stair,cut,light}
}
