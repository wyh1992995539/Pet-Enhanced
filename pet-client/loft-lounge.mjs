import { T, TAU, v, rng, mesh, mat, block, ball, group, cyl, tube, bar, oval, spin, batch, mix, grid, shade, painted, section, clamp } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass,pot } from './loft-finish.mjs'
import { sofa, cafe, puzzleSpot } from './loft-layout.mjs'

// 双面鼓起的软垫。中间饱满，四条边缝合收紧，角部微微翘起。
export function pillow(g,c,x,y,z,w,h,depth,slant=0,lean=-.164) {
  const p=group(g,'靠垫',x,y,z)
  p.rotation.z=slant;p.rotation.x=lean
  function point(u,t,sign){
    const i=u*2-1,j=t*2-1
    const k=Math.max(0,(1-i*i)*(1-j*j))
    const bulge=.12+.88*Math.pow(k,.455)
    const crease=.024*Math.sin(i*13+j*9)*k*Math.sin(j*8.24)
    return [i*w*.5*(1-.12*(1-j*j)),j*h*.5*(1-.12*(1-i*i)),depth*sign*bulge*.5+crease+.026*i*j]
  }
  for(const s of [-1,1]){
    const geo=grid(22,22,(u,t)=>point(u,t,s),{wrap:false,flip:s<0})
    painted(geo,(_x,_y,_z,u,t)=>{
      const dim=Math.pow(Math.sin(t*Math.PI)*Math.sin(u*Math.PI),.43)
      return new T.Color(0xffffff).multiplyScalar(.794+.256*dim)
    })
    const material=mat(c).clone();material.vertexColors=true
    mesh(p,geo,material)
  }
  const sides=[]
  for(const fn of [u=>[u,0],u=>[1,u],u=>[1-u,1],u=>[0,1-u]]) {
    for(let i=0;i<8;i++)sides.push(point(...fn(i/8),0))
    const geo=grid(16,2,(u,t)=>point(...fn(u),t*2-1),{wrap:false})
    mesh(p,geo,mat(0xd9bfaa,{side:T.DoubleSide}))
  }
  tube(p,0xf2dbc5,sides,.009,52,6,true)
  return p
}
export function roundRug(g,f,x,z,w,d) {
  const rug=mesh(g,new T.CircleGeometry(.5,96),f.rug,x,.018,z)
  rug.rotation.x=-Math.PI/2
  rug.scale.set(w,d,1)
  const r=oval(g,0xd2ad92,x,.017,z,w*.488,.018,d/w,120)
  r.rotation.x=-Math.PI/2
  const loop=group(g,'编织花边',x,.021,z)
  for(let i=0;i<131;i++){
    const a=i*TAU/131
    const m=ball(loop,i%2?0xefd6bc:0xf7dec2,w*.493*Math.cos(a),0,d*.493*Math.sin(a),.047,.018,.057,7)
    m.rotation.y=-a+.62
  }
  f.shadow(g,x,.003,z,w*1.23,d*1.23,.31)
}
function throwBlanket(g,f){
  const path=[[-1.12,.505],[-1.08,.778],[-1.14,.863],[-1.304,.861],[-1.419,.839],[-1.453,.731],[-1.458,.481],[-1.473,.161]]
  function pt(u,t){
    const [x,y]=section(path,t)
    const fall=Math.min(1,t*1.8)
    const fold=.017*Math.sin(u*TAU*6+1.32*t)+.014*Math.cos(u*TAU*2+.54*t)
    return [x+fold*fall,y+fold*(1-fall)+.038*Math.sin(8*u)*t**5,.031+u*.521+.055*Math.sin(t*3)]
  }
  const b=grid(60,40,pt,{wrap:false})
  painted(b,(x,y,z,u,t)=>shade(0x426187,0x8daacb,(.5+.45*Math.cos(u*TAU*6+1.8*t))*.64+.11))
  const m=f.fabric(0xffffff).clone()
  m.side=T.DoubleSide;m.vertexColors=true
  mesh(g,b,m)
  for(let i=0;i<31;i++){
    const a=pt((i+.5)/31,1)
    bar(g,0xf1d6b1,a,[a[0]-.013,a[1]-.078-.019*Math.sin(i),a[2]-.018],.0065,.004,6)
  }
  for(const u of [.012,.063,.945,.99]){
    const path=Array.from({length:29},(_,i)=>pt(u,i/28))
    tube(g,0xbfc9ce,path,.004,36,5)
  }
  for(const t of [.892,.925,.969]){
    const path=Array.from({length:64},(_,i)=>pt(i/63,t))
    tube(g,0xc8d1dc,path,.004,62,5)
  }
}
function sofaSet(g,f) {
  const p=group(g,'奶油沙发',sofa.x,0,sofa.z)
  p.rotation.y=sofa.angle
  for(const x of [-1.279,1.279])for(const z of [-.386,.386]){
    cyl(p,oak,x,.095,z,.061,.174,.042,12)
    f.shadow(p,x,.024,z,.36,.3,.42)
  }
  f.board(p,oak,0,.162,0,2.704,.114,1.004,.034)
  const base=f.fabric(0xedd7c1), seat=f.fabric(0xffead7)
  block(p,base,0,.269,0,2.802,.216,1.019,.087,3)
  block(p,base,0,.644,-.402,2.777,.927,.259,.123,4).rotation.x=-.124
  for(const s of [-1,1]){
    block(p,base,1.282*s,.504,.008,.279,.652,1.045,.103,4)
    block(p,seat,1.281*s,.787,.008,.26,.079,1.031,.039,3)
  }
  for(const x of [-.752,0,.752]){
    block(p,seat,x,.429,.119,.742,.22,.836,.093,4)
    const side=[[.322,.536],[-.323,.536],[-.36,.505],[-.365,.436],[-.369,-.156],[-.31,-.273],[.32,-.273],[.366,-.18],[.368,.423],[.36,.509]]
    tube(p,0xe5c4ab,side.map(([dx,z])=>[dx+x,.447,z]),.006,43,5,true)
    const o=block(p,f.fabric(0xffecdb),x,.803,-.228,.759,.697,.275,.136,4)
    o.rotation.x=-.183
    f.shadow(p,x,.541,-.079,.94,.441,.28)
  }
  pillow(p,f.fabric(0x6b8cad),-.866,.836,.082,.587,.59,.363,.137,-.251)
  pillow(p,f.plaid,.809,.846,.065,.573,.614,.335,-.268,-.265)
  pillow(p,f.fabric(0xf0d7b9),.997,.771,.267,.393,.395,.194,-.498,-.21)
  throwBlanket(p,f)
  f.shadow(p,0,.023,0,3.91,1.837,.56)
  f.shadow(p,0,.024,0,3.31,1.421,.58)
  return p
}
export function mug(g,x,y,z,r=.09,c=cream) {
  const m=group(g,'陶杯',x,y,z)
  spin(m,c,0,0,0,[[0,0],[r*.69,0],[r*.828,r*.147],[r*.853,1.53*r],[r*.736,r*1.53],[r*.723,.31*r],[0,.32*r]],20)
  oval(m,c,.918*r,.772*r,0,.438*r,r*.103,1.093,19)
  cyl(m,0x905731,0,r*1.36,0,r*.718,r*.01)
  return m
}
export function puzzle(g,size) {
  const cube=group(g,'魔方'),side=size/3
  const layer=group(cube,'魔方顶层')
  layer.userData.moving=true
  block(cube,ink,0,-side/2,0,size*.985,side*1.951,size*.985,size*.026)
  block(layer,ink,0,side,0,size*.985,side*.944,size*.985,size*.026)
  const pal=[0xc8493b,0xf8eacd,0xf2be49,0x2a967f,0x4178be,0xf68e41]
  for(let i=0;i<6;i++){
    for(const moving of [true,false]){
      const face=group(moving?layer:cube)
      face.rotation.set(i===4?-Math.PI/2:i===5?Math.PI/2:0,i<4?i*Math.PI/2:0,0)
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
        if((i===4||(i<4&&b===1))!==moving)continue
        block(face,pal[(18+i+a+3*b+3*a*b)%6],a*side,b*side,size/2,side*.869,side*.867,side*.07,size*.009,1)
      }
    }
  }
  batch(layer)
  return cube
}
function coffee(g,f) {
  const p=group(g,'圆几',cafe.x,0,cafe.z)
  for(const x of [-.484,.484])for(const z of [-.18,.18]){
    bar(p,oak,[x*1.131,.022,z*1.226],[x,.411,z],.026,.044,12)
    f.shadow(p,x*1.131,.027,z*1.226,.234,.209,.411)
  }
  const o=spin(p,f.wood(lightOak),0,.424,0,[[0,-.039],[.70,-.039],[.733,-.03],[.742,-.004],[.742,.018],[.729,.036],[0,.036]],64)
  // 端面改成平面木纹
  const {position:q,uv}=o.geometry.attributes
  for(let i=0;i<q.count;i++)uv.setXY(i,q.getX(i)*.64,q.getZ(i))
  o.scale.z=.609
  const cube=puzzle(p,puzzleSpot.size)
  cube.position.set(puzzleSpot.x-cafe.x,puzzleSpot.y,puzzleSpot.z-cafe.z)
  cube.rotation.y=puzzleSpot.angle
  batch(cube);cube.userData.moving=true
  const under=f.shadow(p,cube.position.x,.463,cube.position.z,.354,.317,.37)
  under.name='魔方投影';under.userData.moving=true
  const b=group(p,'画册',.223,.461,-.046)
  b.rotation.y=.212
  block(b,indigo,0,.018,0,.315,.031,.238,.004)
  block(b,cream,0,.021,0,.304,.021,.244)
  block(b,0xc5774e,.004,.045,.002,.296,.013,.221,.003).rotation.y=-.109
  block(b,0xfbf7e9,.044,.053,.023,.148,.002,.069)
  f.shadow(b,0,.001,0,.614,.472,.37)
  f.shadow(p,0,.025,0,1.838,1.276,.325)
  return p
}
export function makeLounge(level,f) {
  const g=group(level,'围坐区')
  roundRug(g,f,-.375,1.312,4.134,2.92)
  const couch=sofaSet(g,f),table=coffee(g,f)
  batch(couch);batch(table)
  // 地毯独立合并，避免把点击目标与地板焊接到一起。
  couch.userData.moving=table.userData.moving=true
  batch(g)
  return {couch,table}
}
