// 系在栈桥西侧的划艇。船壳、龙骨、肋骨、桨座和缆绳共用局部坐标。
// 两个缆环固定在船上，另两端固定在木桩上，水线与海面的两个谐波一致。
import { T,TAU,v,group,mat,mesh,grid,block,ball,bar,cyl,oval,tube,sweep,batch,painted,mix } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,cream,brass } from './loft-finish.mjs'
import { waterline } from './loft-coast.mjs'
import { pier,garden } from './loft-layout.mjs'

const {sin,cos,abs,PI,sqrt}=Math
const teal=0x2b6377,navy=0x213d53,cherry=0xc95f41,flax=0xe3c597,cord=0xb59362
const hullX=-1.257,hullZ=-14.534,length=1.693
export function skiffAt(t){
  const x=hullX+.031*sin(.871*t),z=hullZ+.067*sin(.511*t-.16)
  const heave=.022*sin(x*1.56-z*2.4+t*1.44)+.016*sin(x*.73+z*1.56+t*1.04)
  return {x,z,y:waterline+heave,roll:.043*sin(1.432*t)+.026*sin(.864*t-.7),
    turn:.121+.048*sin(.469*t),pitch:.017*cos(1.042*t+1.63)}
}

function sheer(u){return .396+.177*u*u-.048*u}
function beam(u){return .626*(1-u*u)*(1+.262*u)}
function skin(u,t,side=1,gap=0){
  const breadth=beam(u)*(.306+.694*sin(t*1.224)/.941)
  return [side*(breadth+gap),mix(-.375+.248*u*u,sheer(u),t),u*length]
}
export function innerWidth(z,y){
  const u=z/length,keel=-.375+.248*u*u
  return Math.max(.001,skin(u,(y-keel)/(sheer(u)-keel),1,-.022)[0])
}
function hull(g,f){
  const paint=mat(0xffffff,{vertexColors:true,side:T.DoubleSide})
  const wood=f.wood(oak).clone()
  wood.side=T.DoubleSide
  const colors=[navy,teal,teal,0x356883,cream,cream,0x2e7188,0x31516b]
  for(const side of [-1,1]){
    // 各片船板在下缘留一个小搭口，木色内壁与外侧漆面独立。
    for(let k=0;k<8;k++){
      const surface=grid(38,3,(a,t)=>skin(2*a-1,(k+t)/8,side,.013*(1-t)),{wrap:false,flip:side>0})
      const color=new T.Color(colors[k])
      painted(surface,(_x,_y,_z,_u,w)=>color.clone().multiplyScalar(.782+.218*w))
      mesh(g,surface,paint)
    }
    mesh(g,grid(38,9,(a,t)=>skin(2*a-1,t,side,-.024),{wrap:false,flip:side<0}),wood)
    const rim=[]
    for(let i=0;i<=32;i++)rim.push(skin(i/16-1,1,side,-.003))
    tube(g,lightOak,rim,.039,44,9)
    tube(g,navy,rim.map(([x,y,z])=>[x+side*.018,y-.027,z]),.019,44,8)
    for(let i=1;i<12;i++){
      const pts=[],u=i/6-1
      for(let j=0;j<7;j++)pts.push(skin(u,.262+.708*j/6,side,-.036))
      tube(g,darkWood,pts,.021,10,7)
    }
    for(let i=0;i<10;i++){
      const a=-.819+i*.1791
      ball(g,brass,...skin(a,.789,side,.009),.01,.011,.011,7)
    }
    const nose=side*length
    tube(g,darkWood,[[0,-.249,nose*.92],[0,-.14,nose],[0,sheer(side),nose]],.044,13,8)
  }
  // 每片坐板按截面裁短，特别是收尖的船首与船尾，不从外侧漆面露出端面。
  const plank=(col,y,z,h,d)=>{
    const m=f.board(g,col,0,y,z,1,h,d,.008)
    const pos=m.geometry.attributes.position
    for(let k=0;k<pos.count;k++){
      const w=innerWidth(pos.getZ(k)+z,pos.getY(k)+y)
      pos.setX(k,pos.getX(k)*2*w)
    }
    m.geometry.computeVertexNormals()
    return m
  }
  const floor=grid(4,58,(a,b)=>{
    const z=(2*b-1)*length,y=.145+.047*(z/length)**4
    return [(2*a-1)*innerWidth(z,y),y,z]
  },{wrap:false,flip:true})
  mesh(g,floor,wood)
  for(let j=-4;j<=4;j++){
    const x=j*.116
    const end=sign=>{
      let z=0
      while(z<length-.022&&innerWidth((z+.012)*sign,.148)>abs(x)+.058)z+=.012
      return z*sign
    }
    const a=end(-1),b=end(1)
    f.board(g,j%2===0?lightOak:honey,x,.154,(a+b)/2,.109,.023,b-a,.006)
  }
  for(const t of [-.604,-.062,.54]){
    plank(oak,.232,length*t,.044,.244)
    for(let i=0;i<3;i++)plank(i===1?lightOak:honey,.269,length*t+(i-1)*.092,.038,.09)
    for(const s of [-1,1])ball(g,brass,s*(innerWidth(length*t,.283)-.068),.29,length*t,.011,.006,.011,8)
  }
  for(const s of [-1,1]){
    const lock=group(g,'桨架',s*beam(.138),sheer(.138)+.072,.138*length)
    cyl(lock,brass,0,0,0,.012,.083)
    oval(lock,brass,0,.071,0,.046,.01,1,20)
    // 桨叶和桨杆是一条连续变截面圆弧。平放在座板上，桨柄朝船尾。
    const blade=group(g,'白桦木桨',s*.186,.318,.129)
    blade.rotation.y=s*.052
    sweep(blade,lightOak,[[0,0,-1.256,.021,.007],[0,0,-1.189,.101,.018],[0,0,-.874,.089,.021],[0,0,-.741,.042,.028],[0,0,-.528,.027,.027],[0,0,.539,.022,.022],[0,0,.96,.019,.019],[0,0,1.123,.023,.023],[0,0,1.152,.004,.004]],[0,1,0],40,12)
    for(const d of [-1,1])block(blade,teal,0,.016,-1.131+d*.033,.189,.012,.027,.005)
    bar(blade,navy,[0,0,.87],[0,0,1.082],.026)
    bar(blade,brass,[0,0,.848],[0,0,.881],.027)
  }
  // 小浮球和坐板下的麻绳圈。
  for(let i=0;i<8;i++){
    const r=.073+.021*(i%4)
    oval(g,i%2?cord:flax,.011,.178+Math.floor(i/4)*.024,.475,r,.012,.816,24).rotation.x=PI/2
  }
  for(const s of [-1,1]){
    const u=s*.318,x=-beam(u)-.086
    ball(g,cream,x,.154,u*length,.081,.197,.081)
    cyl(g,cherry,x,.196,u*length,.08,.04,.084)
    tube(g,cord,[[x,.34,u*length],[x+.023,.423,u*length],[x+.089,.448,u*length],[x+.161,.354,u*length]],.012)
  }
}
function mooring(root,boat,side){
  const along=side>0?.642:-.293
  const ring=v(...skin(along,1,1))
  ring.y+=.048
  oval(boat,brass,...ring.toArray(),.043,.013,1,20).rotation.y=PI/2
  const x=pier.x-pier.half-.033
  const z=side>0?mix(garden.edge,pier.end+.125,1/3):pier.end+.125
  const a=v(x,-.345,z),b=v(),sideway=v(),axis=v(),second=v(),normal=v(),up=v(0,1,0)
  oval(root,brass,x,-.343,z,.063,.013,1,22)
  block(root,navy,x+.053,-.351,z,.047,.102,.118,.017)
  const n=16,m=7,geo=grid(m,n,(u,w)=>[cos(u*TAU)*.016,w,sin(u*TAU)*.016],{flip:true})
  const rope=mesh(root,geo,mat(flax,{side:T.DoubleSide}))
  rope.frustumCulled=false
  rope.name='泊艇缆绳'
  const pos=geo.attributes.position,N=geo.attributes.normal
  return ()=>{
    b.copy(ring).applyQuaternion(boat.quaternion).add(boat.position)
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    const slack=.128+.07*(1.4-b.distanceTo(a))
    sideway.set(dx,0,dz).cross(up).normalize()
    for(let i=0;i<=n;i++){
      const t=i/n,h=4*t*(1-t)*slack
      axis.set(dx,dy-4*slack*(1-2*t),dz).normalize()
      second.crossVectors(axis,sideway)
      for(let j=0;j<=m;j++){
        const angle=j*TAU/m,k=i*(m+1)+j
        normal.copy(sideway).multiplyScalar(cos(angle)).addScaledVector(second,sin(angle))
        pos.setXYZ(k,a.x+dx*t+normal.x*.016,a.y+dy*t-h+normal.y*.016,a.z+dz*t+normal.z*.016)
        N.setXYZ(k,normal.x,normal.y,normal.z)
      }
    }
    pos.needsUpdate=N.needsUpdate=true
    geo.computeBoundingSphere()
  }
}

export function mooredBoat(root,f,lights){
  const boat=group(root,'小鲸号')
  hull(boat,f)
  const port=mooring(root,boat,-1),starboard=mooring(root,boat,1)
  const lamp=lights.lantern(boat,0,.408,.909,.74)
  lamp.rotation.y=.26
  batch(boat)
  const update=time=>{
    const m=skiffAt(time)
    boat.position.set(m.x,m.y,m.z)
    boat.rotation.set(m.pitch,m.turn,m.roll,'YXZ')
    port();starboard()
  }
  update(0)
  return update
}


function preserver(g,x,y,z,yaw,scale){
  const p=group(g,'救生圈',x,y,z)
  p.scale.setScalar(scale)
  p.rotation.y=yaw
  const geo=grid(112,14,(a,t)=>{
    const u=a*TAU,v=t*TAU,R=.227+.061*cos(v)
    return [R*cos(u),R*sin(u),.061*sin(v)]
  })
  painted(geo,(_x,_y,_z,u)=>abs(sin(u*TAU*2))<.379?cream:cherry)
  mesh(p,geo,mat(0xffffff,{vertexColors:true}))
  const loops=[]
  for(let i=0;i<36;i++){
    const a=TAU*i/36,n=.329-.054*cos(4*a)
    loops.push([n*cos(a),n*sin(a),.012*sin(8*a)])
  }
  tube(p,flax,loops,.01,88,6,true)
  for(let k=0;k<4;k++){
    const ring=group(p,'')
    ring.rotation.z=k*PI/2
    for(const j of [-1,1]){
      const band=group(ring,'')
      band.rotation.z=j*.163
      oval(band,navy,.224,0,0,.064,.006,1,20).rotation.x=PI/2
    }
  }
  tube(p,cord,[[-.075,.251,-.054],[-.055,.381,-.021],[0,.392,.004],[.056,.381,-.021],[.075,.251,-.054]],.012,14)
}

export function ropeRail(wood,x,z1,z2){
  // 三股搓绳沿悬垂线拧合，靠近柱子的两端在绳圈里收紧。
  const count=14
  for(let j=0;j<3;j++){
    const points=[]
    for(let i=0;i<=count*7;i++){
      const u=i/(count*7),a=TAU*(i/7+j/3)
      const d=.646*(2*u-1),n=1/sqrt(1+d*d)
      points.push([x+.0119*sin(a),.556-.729*u*(1-u)+.0119*cos(a)*n,mix(z1,z2,u)+.0119*cos(a)*d*n])
    }
    tube(wood,[flax,0xe7ca96,0xc9a369][j],points,.0139,points.length,5)
  }
}
export function jetty(wood,f){
  const {x,half,end}=pier
  const a=garden.edge,b=end+.125
  preserver(wood,x+half+.749,.401,a-.008,PI,.916)
  f.board(wood,honey,x+half+.749,.397,a+.101,.097,.819,.118,.014)
  bar(wood,navy,[x+half+.749,.759,a+.059],[x+half+.749,.759,a-.064],.026)
  ball(wood,brass,x+half+.749,.759,a-.064,.031)
  // 外侧三角撑、湿水线、防撞铜条和嵌在木桩里的螺栓。
  for(const s of [-1,1]){
    const px=x+s*(half-.126)
    const py=f.wood(0x834f39)
    for(let i=1;i<=3;i++){
      const z=mix(a,b,i/3)
      f.board(wood,0x865538,x,-.324,z,2*half-.086,.184,.142,.016)
      cyl(wood,0x32494b,px,-1.935,z,.126,.71,.136,16)
      cyl(wood,navy,px,-.593,z,.125,.149,.129,16)
      cyl(wood,brass,px,-.558,z,.128,.02,.13,16)
      for(const h of [.026,.132]){
        cyl(wood,navy,px,h,z,.12,.054,.12,16)
        cyl(wood,brass,px,h+.024,z,.121,.009,.121,16)
      }
      f.shadow(wood,px,.005,z,.483,.478,.51)
      for(let j=0;j<8;j++){
        const t=j*TAU/8
        ball(wood,brass,px+.118*cos(t),.601,z+.118*sin(t),.01,.011,.01,7)
      }
      const p=group(wood,'',px,-.365,z)
      bar(p,py,[0,-.606,0],[-s*.701,.042,0],.076,.076,6)
      for(const h of [-.569,0]){
        cyl(p,navy,h?0:-s*.694,h,-.081,.034,.021,.034,6).rotation.x=PI/2
      }
    }
    // 独立侧梁和扣件，避开中间通道。
    for(let j=1;j<3;j++){
      const z=mix(a,b,j/3)
      bar(wood,py,[px,-1.221,z],[px,-.31,z-1.11],.068,.063,6)
      f.board(wood,darkWood,px,-1.244,z-.564,.097,.108,1.175,.018)
    }
    for(let i=0;i<4;i++){
      const z=mix(a,b,i/3)
      const r=s<0?.112:.108
      for(let k=0;k<4;k++)oval(wood,0xa57346,px,.7196,z,r*(.19+.174*k),.002,1.084,24).rotation.x=PI/2
      ball(wood,brass,px,.7194,z,.013,.005,.013,9)
    }
  }
  // 平台侧面挂的绳梯，末端浸入潮水。避开正面视野。
  const ladder=group(wood,'下水梯',x+half+.086,0,b+.564)
  for(const t of [-1,1]){
    tube(ladder,navy,[[-.173,.076,t*.21],[-.013,.237,t*.21],[.091,.108,t*.21],[.073,-.914,t*.21],[.043,-1.99,t*.21]],.024,26)
    cyl(ladder,brass,.074,-.361,t*.21,.026,.086)
  }
  for(let i=0;i<7;i++){
    const y=-.071-i*.266
    f.board(ladder,i>5?darkWood:honey,.085-.004*i,y,0,.118,.056,.476,.013)
    for(const t of [-1,1])ball(ladder,brass,.144-.004*i,y,t*.206,.012, .016,.016,8)
  }
}
