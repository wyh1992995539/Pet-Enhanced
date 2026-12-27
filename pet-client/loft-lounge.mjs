import { T, TAU, v, rng, mesh, mat, block, ball, group, cyl, tube, bar, oval, spin, batch, mix, grid, shade, painted, section, clamp } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass,pot } from './loft-finish.mjs'
import { sofa, cafe, puzzleSpot } from './loft-layout.mjs'
import { cushions,seasidePillow,dandelion,jacquard,cottonFringe } from './loft-textiles.mjs'
import { teaService } from './loft-coffee.mjs'

// 双面鼓起的软垫。中间饱满，四条边缝合收紧，角部微微翘起。
export function pillow(g,c,x,y,z,w,h,depth,slant=0,lean=-.164,soft=false) {
  const p=group(g,'靠垫',x,y,z)
  p.rotation.z=slant;p.rotation.x=lean
  function point(u,t,sign){
    const i=u*2-1,j=t*2-1
    const k=Math.max(0,(1-i*i)*(1-j*j))
    if(soft){
      const brim=1-.095*(i*i*j*j)**3
      const tuck=(1-k)*(.0047*Math.sin(13.45*i-18.4*j)+.0037*Math.cos(j*13+19.83*i))
      const fullness=(.092+.908*Math.pow(k,.378))*depth*.5+tuck
      return [i*w*.5*(.953+.047*j*j)*brim,j*h*.5*(.95+.05*i*i)*brim,sign*fullness+.014*i*j]
    }
    const bulge=.12+.88*Math.pow(k,.455)
    const crease=.024*Math.sin(i*13+j*9)*k*Math.sin(j*8.24)
    return [i*w*.5*(1-.12*(1-j*j)),j*h*.5*(1-.12*(1-i*i)),depth*sign*bulge*.5+crease+.026*i*j]
  }
  for(const s of [-1,1]){
    const geo=grid(soft?36:22,soft?36:22,(u,t)=>point(u,t,s),{wrap:false,flip:s<0})
    painted(geo,(_x,_y,_z,u,t)=>{
      const dim=Math.pow(Math.sin(t*Math.PI)*Math.sin(u*Math.PI),.43)
      return new T.Color(0xffffff).multiplyScalar(.794+.256*dim-(soft ? .171*(1-t)**3:0))
    })
    const material=mat(c).clone();material.vertexColors=true
    mesh(p,geo,material)
  }
  const sides=[]
  for(const fn of [u=>[u,0],u=>[1,u],u=>[1-u,1],u=>[0,1-u]]) {
    for(let i=0;i<16;i++)sides.push(point(...fn(i/16),0))
    const geo=grid(16,2,(u,t)=>point(...fn(u),t*2-1),{wrap:false})
    mesh(p,geo,mat(0xd9bfaa,{side:T.DoubleSide}))
  }
  tube(p,0xf2dbc5,sides,soft ? .006 : .009,78,6,true)
  return p
}
export function roundRug(g,f,x,z,w,d) {
  const rug=mesh(g,new T.CircleGeometry(.5,96),f.rug,x,.018,z)
  rug.rotation.x=-Math.PI/2
  rug.scale.set(w,d,1)
  cottonFringe(g,f,x,z,w,d)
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
  painted(b,(x,y,z,u,t)=>shade(0xc0c8de,0xfffffd,.54+.42*Math.cos(u*TAU*6+1.8*t)))
  const m=jacquard()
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
  const pressure=cushions(p,f)
  pillow(p,seasidePillow(),-.846,.809,.119,.586,.585,.331,.165,-.326,true)
  pillow(p,f.plaid,.794,.824,.064,.573,.602,.337,-.172,-.254,true)
  pillow(p,dandelion(),.932,.736,.251,.402,.398,.207,-.319,-.25,true)
  throwBlanket(p,f)
  f.shadow(p,0,.023,0,3.91,1.837,.56)
  f.shadow(p,0,.024,0,3.31,1.421,.58)
  return {couch:p,pressure}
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
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
    block(y===1?layer:cube,0x1f2a35,x*side,y*side,z*side,side*.982,side*.982,side*.982,side*.112,2)
  }
  const pal=[0xc8493b,0xf8eacd,0xf2be49,0x2a967f,0x4178be,0xf68e41]
  for(let i=0;i<6;i++){
    for(const moving of [true,false]){
      const face=group(moving?layer:cube)
      face.rotation.set(i===4?-Math.PI/2:i===5?Math.PI/2:0,i<4?i*Math.PI/2:0,0)
      for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
        if((i===4||(i<4&&b===1))!==moving)continue
        block(face,pal[(18+i+a+3*b+3*a*b)%6],a*side,b*side,size/2,side*.887,side*.887,side*.062,side*.031,2)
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
  teaService(p,f)
  f.shadow(p,0,.025,0,1.838,1.276,.325)
  return p
}
export function makeLounge(level,f) {
  const g=group(level,'围坐区')
  roundRug(g,f,-.375,1.312,4.134,2.92)
  const {couch,pressure}=sofaSet(g,f),table=coffee(g,f)
  batch(couch);batch(table)
  // 地毯独立合并，避免把点击目标与地板焊接到一起。
  couch.userData.moving=table.userData.moving=true
  batch(g)
  return {couch,table,pressure}
}
