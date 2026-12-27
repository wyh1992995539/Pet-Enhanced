// 小岛厨房的面包、曲奇、餐点。割包线与烘烤色均在同一个表皮曲面上，
// 桌面和烤箱只共享造型方法，食物不会被重复悬放在切口上。
import { T,TAU,group,mesh,mat,block,bar,tube,cyl,spin,oval,ball,sweep,grid,painted,clamp,shade,rng } from './loft-forms.mjs'
import { Scenery } from './loft-scenery.mjs'
import { oak,honey,edge,indigo,brass } from './loft-finish.mjs'
const {sin,cos,PI,pow,exp,max,abs}=Math
const crumb=0xf8ce82,creamWhite=0xfffcf2

// 椭圆小面包。顶部三条斜切口的深度和颜色都随离中心线的距离变化。
export function loaf(p,X,Y,Z,s=1,yaw=0,seed=1,light){
  const g=group(p,'黄油餐包',X,Y,Z),r=rng(532+seed)
  g.scale.setScalar(s);g.rotation.y=yaw
  const phase=seed*2.433
  function shape(u,t){
    const angle=u*TAU,radius=pow(max(0,sin(t*PI)),.586)
    const x=.068*radius*sin(angle),z=(t-.5)*.27
    const crown=cos(angle)*radius
    const ridge=pow(max(0,1-abs(x/.056)**2.2),.72)*clamp((crown-.162)*2.88)
    let slash=0,lip=0
    for(const k of [-1,0,1]){
      const distance=abs(z+.479*x-.0582*k+.0015*sin(x*68+phase))
      const cut=clamp(1-distance/(.001+.012*ridge))
      slash=max(slash,cut*ridge)
      lip=max(lip,exp(-(((distance-.012)/.0054)**2))*ridge)
    }
    const crust=.00143*sin(17*angle+91*z)*cos(39*z-phase)*radius
    const y=.032+(crown<0 ? .031 : .072)*crown+.0059*lip-.0124*slash+crust
    return {p:[x,y,z],slash,lip,crown}
  }
  const geo=grid(38,62,(u,t)=>shape(u,t).p,{flip:true})
  painted(geo,(x,y,z,u,t)=>{
    const {crown,slash,lip}=shape(u,t)
    const baking=.204+.709*pow(max(0,crown),.468)+.09*sin(16*x+z*48+phase)+r()*.081
    const base=shade(crumb,0xbb4e19,baking*.794)
    return shade(base,0xffe8ae,clamp(1.79*slash+.14*lip)).multiplyScalar(.914+.161*r())
  })
  const body=mesh(g,geo,light||mat(0xffffff,{vertexColors:true}))
  if(light)body.userData.separate=true
  // 小粒芝麻贴在朝上的表皮处，直接复用表面的采样位置。
  const grains=new Scenery()
  for(let j=0;j<19;j++){
    const u=(r()-.5)*.262,t=.227+r()*.553
    const a=shape(u,t)
    if(a.slash>.15)continue
    grains.mound(...a.p,.00232,.00172,.00524,j%3?0xf6cd83:0xffebae,6,4,r()*TAU,.05,0xffcf89,.64)
  }
  grains.finish(g,'芝麻',mat(0xffffff,{vertexColors:true}))
  return g
}

export function biscuits(p,x,y,z,scale=1){
  const g=group(p,'鲸鱼曲奇',x,y,z)
  g.scale.setScalar(scale);g.rotation.y=-.362
  ball(g,0xe7a35c,-.011,.012,0,.052,.019,.036,17)
  ball(g,0xffdf95,-.011,.021,0,.048,.014,.032,17)
  for(const a of [-1,1]){
    const fin=ball(g,0xf3bf75,.039,.012,a*.009,.029,.013,.013,12)
    fin.rotation.y=-a*.69
  }
  ball(g,0xe9f0da,-.011,.031,.014,.028,.006,.009,13)
  ball(g,0x774332,-.028,.034,-.004,.0047,.0031,.0045,9)
  ball(g,0xe28c79,-.027,.034,.006,.006,.0026,.0034,9)
  return g
}

function crock(g,x,y,z,r,c){
  const p=group(g,'小陶碗',x,y,z)
  const path=[[0,0],[.43,0],[.5,.105],[.718,.198],[.938,.511],[1,.849],[.958,.878],[.916,.848],[.838,.518],[.658,.362],[.418,.183],[0,.183]]
  spin(p,c,0,0,0,path.map(([a,b])=>[a*r,b*r]),34)
  for(const t of [.689,.755,.854]){
    oval(p,t>.8?brass:indigo,0,r*t,0,r*(t>.8 ? .969 : .992),.00254,1,37).rotation.x=PI*.5
  }
  return p
}
export function pastryStation(counter,f){
  const r=rng(612)
  const board=group(counter,'烘焙台',.638,.95,-.02)
  board.rotation.y=-.121
  block(board,f.plaid,0,.006,0,.777,.011,.566,.003)
  f.board(board,honey,.012,.028,-.008,.684,.033,.464,.014)
  f.board(board,0xd39c5e,.303,.029,.009,.131,.024,.171,.012)
  for(const dx of [-1,1])for(const dz of [-1,1])ball(board,edge,.314*dx,.045,dz*.207,.006,.0015,.006,7)
  const pin=group(board,'木擀面杖',-.041,.091,.093)
  pin.rotation.y=.112
  bar(pin,oak,[-.294,0,0],[.291,0,0],.019,.019,14)
  bar(pin,f.wood(0xe1aa69),[-.169,0,0],[.169,0,0],.044,.044,24)
  for(const s of [-1,1]){
    bar(pin,brass,[s*.173,0,0],[s*.187,0,0],.034,.028,16)
    bar(pin,edge,[s*.225,0,0],[s*.262,0,0],.02,.026,14)
    ball(pin,0x975738,s*.273,0,0,.027,.025,.024)
  }
  const flour=new Scenery()
  for(let j=0;j<221;j++){
    const x=(r()-.5)*.562,z=(r()-.5)*.39,b=.0011+r()*.0031
    flour.mound(x,.045,z,b,.00073,b*1.41,0xfff1ce,5,3,r()*TAU,.081,0xfffef5,.78)
  }
  flour.finish(board,'薄面粉',mat(0xffffff,{vertexColors:true}))
  const sheet=ball(board,0xffe0a6,-.136,.053,-.099,.145,.018,.092,22)
  sheet.rotation.y=-.162
  const stamp=group(board,'星星模具',-.111,.07,-.093)
  stamp.rotation.y=.528
  const points=[]
  for(let k=0;k<10;k++){
    const a=k*TAU/10,q=k%2 ? .035 : .059
    points.push([cos(a)*q,0,sin(a)*q])
  }
  for(let k=0;k<10;k++){
    const a=points[k],b=points[(k+1)%10]
    const dx=b[0]-a[0],dz=b[2]-a[2]
    block(stamp,0xc4d1d7,(a[0]+b[0])*.5,.013,(a[2]+b[2])*.5,Math.hypot(dx,dz)+.001,.031,.003).rotation.y=-Math.atan2(dz,dx)
    bar(stamp,brass,[a[0],.03,a[2]],[b[0],.03,b[2]],.0026)
  }
  biscuits(board,.092,.049,-.106)
  biscuits(board,.226,.048,-.063,.945)
  const eggs=crock(counter,.124,.95,.147,.123,creamWhite)
  for(let i=0;i<3;i++){
    const a=i*TAU/3
    const egg=ball(eggs,[0xf8d3a5,0xf3e2c8,0xd89862][i],.052*cos(a),.089,.052*sin(a),.043,.067,.044,20)
    egg.rotation.set(.173*sin(a),0,-.306*cos(a))
    const pos=egg.geometry.attributes.position
    for(let j=0;j<pos.count;j++){
      const b=1-pos.getY(j)*1.968
      pos.setXYZ(j,b*pos.getX(j),pos.getY(j),b*pos.getZ(j))
    }
  }
  const baker=group(counter,'面包砧板',-.484,.949,.019)
  baker.rotation.y=-.134
  f.board(baker,oak,0,.019,0,.607,.038,.436,.017)
  f.board(baker,honey,0,.038,0,.588,.008,.414,.004)
  for(const s of [-1,1])f.board(baker,edge,.252*s,.043,0,.006,.002,.407,.001)
  for(let i=0;i<3;i++){
    const x=(i-1)*.149
    const z=[.02,-.017,.009][i]
    loaf(baker,x,.042,z,[1.029,.969,1][i],-.115+r()*.251,i)
    f.shadow(baker,x,.044,z,.221,.368,.463)
  }
  f.shadow(counter,.129,.95,.141,.313,.347,.31)
  f.shadow(counter,-.496,.95,0,.83,.657,.313)
}

// 水果的凹蒂、叶脉和果皮色相随品种变化，果碗不再堆相交的正球。
function apple(g,x,y,z,w,h,kind,seed){
  const p=group(g,'果实',x,y,z)
  p.rotation.z=.173*cos(seed);p.rotation.y=seed
  const warm=kind===1
  const pal=[[0x9f2f23,0xe95e34,0xffba64],[0xcc7014,0xf99f28,0xffde54],[0x75903c,0xa5bc36,0xf2de66],[0xb48814,0xebb331,0xffdf72]][kind]
  const geo=grid(29,19,(u,b)=>{
    const a=u*TAU,t=b*PI,r=sin(t),y=-cos(t)
    const lobe=1+.039*sin(5*a+seed)*r*r+.126*y*(warm ? .33 : 1)
    const rad=pow(max(0,r),.776)*lobe*w
    return [cos(a)*rad,y*h*(1-pow(max(0,y),6)*.247-pow(max(0,-y),12)*.137),-sin(a)*rad]
  })
  painted(geo,(x,y,z,u,t)=>{
    const blotch=clamp(.136+.355*sin(TAU*(u+seed))+.391*t+.101*sin(11*u*TAU))
    const tint=shade(pal[0],pal[1],clamp(1.31*t+.12*sin(19*u*TAU)))
    return shade(tint,pal[2],.552*blotch)
  })
  mesh(p,geo,mat(0xffffff,{vertexColors:true}))
  bar(p,edge,[0,h*.714,0],[.013,h*1.149,.004],w*.071,w*.045,7)
  sweep(p,0x679243,[[.0086,h,.003,.001,.001],[-w*.285,h*1.209,.019,w*.195,w*.088],[-w*.75,h*1.176,.021,w*.158,w*.06],[-w*.9,h*1.274,.015,.001,.001]],[.012,1,.296],9,7)
  ball(p,warm?0xffd27b:kind?0xf7e394:0xf8ae8a,-w*.392,h*.425,w*.839,w*.116,h*.048,w*.042,10).rotation.z=.69
}

export function marketFruit(table,f){
  const p=crock(table,-.003,.831,.014,.167,0x90b0ba)
  for(const [x,y,z,w,h,k,a] of [[.008,.146,.081,.063,.082,0,1],[-.069,.143,-.043,.062,.078,2,4],[.071,.14,-.042,.061,.077,1,3],[-.006,.248,-.003,.066,.071,3,1.2]])apple(p,x,y,z,w,h,k,a)
  f.shadow(table,0,.828,.029,.493,.493,.52)
}
export function sunnyEgg(g,x,y,z,size=1){
  const egg=group(g,'荷包蛋',x,y,z)
  egg.scale.setScalar(size)
  const geo=grid(54,14,(u,t)=>{
    const a=u*TAU,dist=.106*t*(1+.074*cos(a*5)+.043*sin(a*7-.145)+.037*sin(a*11))
    const lace=.003*sin(24*a)*sin(9*a)*(t**6)
    return [dist*sin(a),.015-.009*t**4+lace,.825*dist*cos(a)]
  },{flip:true})
  const r=rng(33)
  painted(geo,(x,y,z,u,t)=>shade(0xfffdeb,0xcf7e33,clamp(t**17*(.411+r()*.517))))
  mesh(egg,geo,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  ball(egg,0xfff6d9,0,.008,0,.093,.011,.071,23)
  const yolk=ball(egg,0xffffff,-.008,.019,.001,.046,.029,.044,32)
  painted(yolk.geometry,(x,y,z)=>shade(0xdc5f12,0xffc43b,clamp((y+.023)*18)))
  yolk.material=mat(0xffffff,{vertexColors:true})
  ball(egg,0xffe6a0,.009,.045,.007,.011,.0026,.005,16).rotation.y=-.62
  ball(egg,0xffedb4,.019,.041,.018,.0045,.0017,.003,10)
  for(let j=0;j<17;j++){
    const a=r()*TAU,b=.052+r()*.027
    ball(egg,j%3?0xa1713b:0x507442,cos(a)*b,.0165,sin(a)*b*.773,.002,.0012,.0015,6)
  }
}
export function breakfast(table,f,x,z){
  const lunch=group(table,'煎蛋、吐司与沙拉',x,.86,z)
  const r=rng(49)
  const toast=group(lunch,'烤吐司',-.028,.005,.022)
  toast.rotation.y=.268
  block(toast,0xba602c,0,.008,0,.151,.021,.134,.016,3)
  block(toast,0xf9cb78,0,.019,0,.137,.006,.121,.004)
  for(let j=0;j<53;j++)ball(toast,j%4?0xe0a361:0xffdfa4,(r()-.5)*.139,.023,(r()-.5)*.106,.002,.0008,.0017,6)
  sunnyEgg(lunch,-.036,.027,.024,.914)
  for(let i=0;i<3;i++){
    const x=.096+.012*sin(i*1.72),z=.044-.061*i
    const tom=ball(lunch,0xffffff,x,.036,z,.032,.031,.031,18)
    tom.material=mat(0xffffff,{vertexColors:true})
    painted(tom.geometry,(x,y)=>shade(i===1?0xc2700a:0xb22d28,i===1?0xffcd32:0xff6339,clamp(.46+y*16)))
    ball(lunch,i===1?0xffeb7e:0xffb485,x+.013,.06,z+.012,.006,.002,.004,9)
    for(let k=0;k<5;k++){
      const a=k*TAU/5
      const stem=ball(lunch,0x4f8031,x+.009*sin(a),.066,z+.009*cos(a),.0028,.0018,.0112,6)
      stem.rotation.y=a
    }
    bar(lunch,0x45702e,[x,.064,z],[x+.004,.072,z-.006],.0026,.0018,5)
  }
  for(let i=0;i<7;i++){
    const x=.036-i*.021,z=-.079+.004*i
    const curve=grid(9,11,(u,t)=>{
      const q=u*2-1,d=(t-.5)*.09
      const w=.021*q*pow(max(0,sin(PI*t)),.572)*(1+.124*sin(27*t+2.25*q))
      return [w,.034*t+.006*(q*q+.73*cos(t*25+q*2.559)),d]
    },{wrap:false,flip:true})
    painted(curve,(xx,y,zz,a,t)=>shade(i%2?0x366245:0x558036,0xbbcc64,clamp(.231+t*.47+.28*abs(a-.6))))
    const leaf=mesh(lunch,curve,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),x,.024,z)
    leaf.rotation.y=(i-3)*.268
  }
  f.shadow(table,x,.835,z,.414,.414,.48)
}
