// 手工小物。海图、装裱画和针织花纹由离屏画布生成，鲸鱼、风帆和灯具是独立的立体几何。
import { T,TAU,v,rng,group,mesh,mat,block,ball,cyl,spin,sweep,tube,oval,bar,grid,shade,painted,canvasTexture,batch,clamp } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass,book,books,pot } from './loft-finish.mjs'
import { Scenery } from './loft-scenery.mjs'
const {sin,cos,PI}=Math

export function star(g,c,x,y,z,r,n=5){
  const path=new T.Shape()
  for(let i=0;i<=n*2;i++){
    const a=i*PI/n,l=(i%2?(n===4?.336:.548):1)*r
    path[i?'lineTo':'moveTo'](sin(a)*l,cos(a)*l)
  }
  const bevel=.08*r
  return mesh(g,new T.ExtrudeGeometry(path,{depth:r*.215,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1}),c,x,y,z-.1*r)
}

// 圆鼓鼓的露脐小鲸。背部和肚皮属于一张渐变织物表面，留一条白线绣出嘴角。
export function whale(g,f,x,y,z,scale=1,turn=0,blue=0x638ebd){
  const toy=group(g,'小鲸玩偶',x,y,z)
  toy.scale.setScalar(scale);toy.rotation.y=turn
  const geo=grid(36,24,(u,t)=>{
    const a=TAU*u,b=(t-.5)*PI
    const q=cos(b),h=sin(b)
    return [.324*q*sin(a),.239+.241*h,.376*q*cos(a)-.075*(1-cos(a))*q*q]
  })
  painted(geo,(x,y,z,u,t)=>{
    const sea=shade(blue,0xacdaec,.187+.269*t)
    const belly=clamp((.183-y-.045*(x/.324)**2)*108)
    return sea.lerp(new T.Color(0xfff4df),belly)
  })
  const cloth=f.fabric(0xffffff).clone()
  cloth.vertexColors=true
  mesh(toy,geo,cloth)
  const upper=f.fabric(blue)
  sweep(toy,upper,[[0,.23,-.281,.172],[0,.213,-.467,.127],[0,.267,-.627,.062],[0,.393,-.684,.033]],[0,1,0],17,11)
  for(const s of [-1,1]){
    sweep(toy,upper,[[0,.383,-.68,.03],[s*.087,.434,-.697,.065,.038],[s*.168,.491,-.716,.036,.027],[s*.201,.528,-.73,.004]],[0,0,1],14,10)
    sweep(toy,upper,[[s*.252,.227,.036,.065],[s*.331,.183,-.023,.096,.045],[s*.392,.149,-.106,.046,.038],[s*.421,.155,-.144,.004]],[0,1,0],16,10)
    ball(toy,0x24395b,s*.151,.259,.332,.023,.029,.016,11)
    ball(toy,0xfffbf1,s*.147,.266,.346,.007)
    ball(toy,0xffb7a5,s*.193,.206,.298,.033,.016,.013,12).rotation.y=s*.66
    tube(toy,indigo,[[0,.217,.376],[s*.018,.211,.377],[s*.035,.214,.375],[s*.046,.223,.372]],.0043,9,5)
    for(let i=0;i<3;i++){
      const a=.65+.216*i,r=.024-i*.004
      ball(toy,0xddeefa,s*(.327*cos(a)),.24+.24*sin(a),-.09,r,.007,r*1.36,8).rotation.z=-s*(1.35-a)
    }
  }
  return toy
}

export function ship(g,f,x,y,z,scale=.85,turn=0){
  const model=group(g,'帆船摆件',x,y,z)
  model.rotation.y=turn;model.scale.setScalar(scale)
  f.board(model,darkWood,0,.023,0,.509,.042,.19,.013)
  for(const s of [-1,1])cyl(model,brass,s*.162,.084,0,.014,.083,.023,8)
  for(const [h,r,c] of [[.154,.09,indigo],[.199,.065,cream],[.235,.032,0xb66446]]){
    ball(model,c,0,h,0,.367,r,.121,24)
  }
  bar(model,oak,[-.025,.205,0],[-.025,.788,0],.014,.009)
  for(const s of [-1,1]){
    const sail=grid(10,10,(a,b)=>[s*(.033+.292*a*(1-b))-.017,.287+(s>0?.439:.362)*b+.036*a*(1-b),.058*sin(PI*a)*(1-b)])
    mesh(model,sail,mat(s>0?cream:mist,{side:T.DoubleSide}))
  }
  const pennant=new T.Shape()
  pennant.moveTo(0,0);pennant.lineTo(-.184,-.028);pennant.lineTo(0,-.069)
  mesh(model,new T.ShapeGeometry(pennant),mat(0xe37250,{side:T.DoubleSide}),-.026,.776,0)
  for(let j=0;j<4;j++)ball(model,brass,(j-1.5)*.109,.195,.113,.014)
  return model
}

export function basket(g,x,y,z,w,h,d){
  const box=group(g,'海草编篮',x,y,z)
  block(box,0x986543,0,h*.49,0,w*.973,h*.97,d*.943,.052,2)
  const field=new Scenery()
  const n=Math.max(4,Math.round(w/.049)),rows=Math.max(5,Math.round(h/.031))
  for(const s of [-1,1]){
    for(let i=0;i<=n;i++){
      const px=w*(i/n-.5)*.961
      field.rod([px,.013,s*d*.465],[px,h,s*d*.491],.012,.013,0xc89060,5)
    }
    for(let j=0;j<rows;j++){
      let a
      for(let i=0;i<=n;i++){
        const p=[w*(i/n-.5),h*(.047+.932*j/rows),s*(d*(.463+.029*j/rows)+((i+j)%2?.015:.003))]
        if(a)field.rod(a,p,.0125,.0125,[0xe8b47a,0xd8a06d,0xd9a571][j%3],6,0)
        a=p
      }
      field.rod([w*.49*s,h*(.047+.932*j/rows),-.49*d],[w*.49*s,h*(.047+.932*j/rows),.49*d],.012,.013,0xd59c65,6)
    }
  }
  field.finish(box,'藤条')
  block(box,0xe2b27f,0,h,0,w+.026,.044,d+.036,.021)
  block(box,0x944b32,0,h*.612,d*.502,w*.29,.085,.028,.015)
  block(box,cream,0,h*.616,d*.502+.019,w*.216,.051,.024,.012)
  return box
}

export function trailing(g,f,x,y,z,radius=.86,seed=89){
  const top=group(g,'绿萝',x,y,z)
  top.scale.setScalar(radius)
  const r=rng(seed)
  spin(top,cream,0,0,0,[[0,.002],[.116,.003],[.161,.067],[.177,.208],[.17,.241],[.136,.234],[.139,.178],[0,.178]],22)
  for(let i=0;i<3;i++)cyl(top,i===0?mist:enamel,0,.084+i*.023,0,.166+i*.004,.009,.165+i*.004)
  cyl(top,darkWood,0,.203,0,.146,.025)
  const sprite=new Scenery()
  function leaf(from,a,size,down){
    const [x,y,z]=from,dx=sin(a),dz=cos(a)
    const reach=size*(down?.47:.89),dy=size*(down?-.97:.68)
    const c=[0x62834a,0x82a950,0x55875a,0x98b960,0x6c9958][Math.floor(r()*5)]
    const tip=[x+dx*reach,y+dy,z+dz*reach]
    const mid=[x+dx*reach*.531,y+dy*.413+.029,z+dz*reach*.533]
    for(const s of [-1,1]){
      const side=[x+dx*reach*.394+s*.33*size*dz,y+dy*.4,z+dz*reach*.395-s*.33*size*dx]
      const wing=[x+dx*reach*.16+s*.26*size*dz,y+dy*.087,z+dz*reach*.16-s*.26*size*dx]
      sprite.tri(from,wing,mid,c);sprite.tri(wing,side,mid,c);sprite.tri(mid,side,tip,c)
    }
  }
  for(let j=0;j<31;j++){
    const a=j*TAU*.381
    leaf([.139*sin(a),.21+r()*.062,.139*cos(a)],a,.082+r()*.148,false)
  }
  for(let j=0;j<5;j++){
    const a=(j-2)*.487,len=.448+.531*r(),px=sin(a)*.247,pz=.29+.055*cos(a)
    let last=[0,.206,0]
    for(let i=0;i<13;i++){
      const u=i/12,dx=sin(u*7+a)*.053
      const p=[px+dx,.228-len*u,pz+.04*cos(u*5.)]
      sprite.rod(last,p,.004,.004,0x70834f,5)
      leaf(p,a+(i%2?-.843:.925),(.149+r()*.063)*(1-.49*u),true)
      last=p
    }
  }
  sprite.finish(top,'垂叶',mat(0xffffff,{side:T.DoubleSide,vertexColors:true}),true)
  return top
}

// 装裱一对原创海边小画。三维相框、卡纸和画心之间留一条压边阴影。
export function seascape(ctx,w,h,version){
  const c=ctx,r=rng(406+version)
  c.save();c.scale(w/540,h/623)
  function disc(x,y,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  function shape(path,fill){c.fillStyle=fill;c.fill(new Path2D(path))}
  if(version===0){
    c.fillStyle='#f9e2b9';c.fillRect(0,0,540,623)
    disc(307,241,122,'#ef925b')
    shape('M0 335 Q158 132 361 329 Q440 252 540 268V623H0Z','#7d9b9d')
    shape('M0 349 Q95 267 230 340 T540 312 V623H0Z','#436577')
    c.fillStyle='#73abc0';c.fillRect(0,358,540,265)
    for(let i=0;i<37;i++){
      const y=363+6*i
      c.fillStyle=i%3?'#bcd6d6':'#fcdea0';c.fillRect(266+r()*95-4*i,y,13+2.5*i,3+r()*4)
    }
    shape('M0 412 Q212 373 540 444 L540 623H0Z','#35526a')
    shape('M0 473 Q371 353 540 467 V623H0Z','#f8e7c9')
    shape('M386 406 L401 161 L437 161 L457 415Z','#fff4d8')
    for(const y of [206,291])shape('M'+(402-(y-160)*.065)+' '+y+'h'+(37+(y-160)*.145)+'l4 36h-'+(41+(y-160)*.147)+'Z','#d36751')
    c.fillStyle='#26455c';c.fillRect(394,143,53,29)
    shape('M388 148L420 113L453 148Z','#c95a43')
    c.fillStyle='#ffc86a';c.fillRect(406,149,27,18)
    for(let j=0;j<7;j++)disc(51+j*13,195-34*cos(j*.54),4,'#467583')
  }else if(version===1){
    c.fillStyle='#244461';c.fillRect(0,0,540,623)
    disc(399,133,72,'#ffe0a3');disc(420,117,64,'#244461')
    for(let k=0;k<83;k++)disc(r()*540,r()*430,r()*2.94+.65,'#ffefb8')
    shape('M11 334 Q34 371 113 333 C243 201 411 210 499 351 Q519 405 471 431 C379 513 156 434 113 368 Q77 417 43 412 Q25 365 87 352Z','#82b9cd')
    shape('M122 370 Q278 412 504 366 C481 519 210 494 122 370Z','#f8ead5')
    shape('M236 351Q317 375 238 429Q204 391 236 351Z','#628ba4')
    disc(416,332,12,'#1e3857');disc(420,328,4,'#f3faf6')
    for(let y of [494,531,570]){
      c.strokeStyle=y===531?'#99c8d0':'#51899f';c.lineWidth=5
      c.stroke(new Path2D('M0 '+y+'q27 -17 54 0t54 0t54 0t54 0t54 0t54 0t54 0t54 0t54 0t54 0'))
    }
  }else{
    c.fillStyle='#f7ead3';c.fillRect(0,0,540,623)
    disc(281,275,193,'#ecbd85');disc(281,275,177,'#d4dcda')
    shape('M57 312 Q233 262 480 328 Q342 481 150 422Z','#6693ae')
    shape('M202 312 L435 311 L385 376 L247 376Z','#335268')
    shape('M184 299 L296 119 V299Z M319 141 V299 H396Z','#ffffea')
    shape('M300 321 V101 H306V321Z M300 99L231 121L300 143Z','#b8664d')
    for(let i=0;i<4;i++){
      c.strokeStyle=i%2?'#709aa4':'#d6e7db';c.lineWidth=7
      c.stroke(new Path2D('M54 '+(386+34*i)+'q54 -31 108 0 t108 0t108 0t108 0'))
    }
  }
  for(let i=0;i<13062;i++){
    c.fillStyle=i%2?'rgba(78,47,34,.039)':'rgba(255,251,211,.071)'
    c.fillRect(r()*540,r()*623,r()*3+1,r()*3)
  }
  c.restore()
}

export function gallery(f){
  const maps=new Map()
  return (g,x,y,z,w,h,version,angle=0)=>{
    const art=group(g,'装裱画',x,y,z)
    art.rotation.z=angle
    f.board(art,version===1?darkWood:oak,0,0,0,w,h,.068,.018)
    block(art,cream,0,0,.036,w-.054,h-.054,.012)
    const edge=Math.min(w,h)*.219
    if(!maps.has(version)){
      const map=canvasTexture(448,512,(c,w,h)=>seascape(c,w,h,version))
      maps.set(version,mat(0xfffcf2,{map}))
    }
    mesh(art,new T.PlaneGeometry(w-edge,h-edge),maps.get(version),0,0,.045)
    return art
  }
}
