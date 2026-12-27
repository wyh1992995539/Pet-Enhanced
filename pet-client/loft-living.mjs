import { T, TAU, rng, v, group, mat, mesh, ball, tube, bar, block, spin, oval, cyl, grid, painted, shade, batch, canvasTexture } from './loft-forms.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass, books,frame,pot,olive } from './loft-finish.mjs'
import { dining,chairs,desk,island,keyboard,movingKeys } from './loft-layout.mjs'
import { mug } from './loft-lounge.mjs'
const china=0xeef0eb, glaze=0xc6d6d8, iron=0x3b3b45,steel=0xbac3c8
function bowl(g,x,y,z,r,c=china) {
  return spin(g,c,x,y,z,[[0,0],[r*.42,0],[r*.43,r*.137],[r*.81,r*.35],[r*.97,r*.68],[r,r*.867],[r*.88,r*.79],[r*.797,r*.45],[0,r*.114]],19)
}
function cupboard(g,x,y,z,w,h,c,knob=1) {
  const p=group(g,'',x,y,z)
  block(p,c,0,0,0,w,h,.048,.012)
  block(p,c,0,0,.022,w-.108,h-.087,.018,.009)
  for(const s of [-1,1]){
    block(p,c,s*(w/2-.029),0,.025,.051,h-.025,.023,.006)
    block(p,c,0,s*(h/2-.03),.024,w-.042,.047,.022,.006)
  }
  if(knob===0) {
    for(const s of [-1,1])bar(p,brass,[s*.068,0,.022],[s*.068,0,.075],.009)
    bar(p,brass,[-.086,0,.073],[.086,0,.073],.011)
  } else {
    const xx=(w*.5-.062)*Math.sign(knob)
    const yy=knob>1||knob<-1?-h*.37:h*.33
    bar(p,darkWood,[xx,yy,.02],[xx,yy,.069],.012)
    ball(p,brass,xx,yy,.073,.023)
  }
}
function ceilingLamp(g,f,x,z,h,r=.273,glow=cream) {
  const lamp=group(g,'陶瓷吊灯',x,0,z)
  cyl(lamp,edge,0,3.108,0,.077,.084)
  cyl(lamp,edge,0,(h+3.093)/2,0,.009,3.093-h,.009,7)
  cyl(lamp,brass,0,h+.04,0,.043,.124)
  spin(lamp,glow,0,h,0,[[r,-.144],[r,-.103],[r*.94,-.064],[r*.71,-.002],[r*.33,.03],[0,.04]],36)
  cyl(lamp,mat(0xffe4a6,{basic:true}),0,h-.142,0,r*.956,.011,r*.956,32).castShadow=false
  ball(lamp,mat(0xfff4ce,{basic:true}),0,h-.134,0,.07,.073,.07)
  return lamp
}
function range(g,f,x) {
  const p=group(g,'炉灶',x,0,-3.433)
  block(p,iron,0,.471,.32,1.087,.676,.108,.033)
  block(p,ink,0,.438,.385,.849,.404,.037,.021)
  block(p,0x30323c,0,.418,.41,.764,.297,.018,.018)
  bar(p,brass,[-.396,.623,.464],[.396,.623,.464],.019)
  for(let i=0;i<5;i++)cyl(p,steel,-.384+i*.191,.758,.394,.047,.067,.042,12).rotation.x=Math.PI/2
  block(p,iron,0,.914,.054,1.138,.05,.526,.03)
  for (const s of [-1,1]) {
    cyl(p,steel,s*.267,.943,.054,.171,.019)
    cyl(p,ink,s*.267,.96,.054,.108,.013)
    for(let i=0;i<4;i++)block(p,iron,s*.267,.97,.054,.431,.027,.014).rotation.y=i*TAU/8
  }
  const soup=group(p,'炖锅',-.202,.97,.01)
  spin(soup,china,0,0,0,[[.151,0],[.182,.028],[.198,.192],[.198,.218],[.187,.224],[.184,.254],[.11,.275],[0,.293]],24)
  oval(soup,iron,0,.219,0,.192,.012).rotation.x=Math.PI/2
  ball(soup,iron,0,.307,0,.048,.024,.041)
  for(const s of [-1,1])ball(soup,iron,s*.208,.19,0,.072,.021,.034)
  const pan=group(p,'平底锅',.276,.978,.068)
  spin(pan,iron,0,0,0,[[.137,0],[.191,.077],[.164,.069],[.135,.015],[0,.015]],24)
  bar(pan,edge,[.158,.046,.048],[.391,.113,.146],.024,.029)
  block(p,china,0,2.343,-.17,.634,.707,.394,.021)
  const hood=block(p,china,0,2.037,-.142,1.167,.213,.516,.038)
  hood.rotation.x=-.17
  block(p,steel,0,1.94,-.114,1.184,.093,.584,.015)
  const pole=-.224
  bar(p,brass,[-.486,1.754,pole],[.56,1.754,pole],.011)
  for (let i=0;i<6;i++){
    const xx=-.412+i*.175,y=1.398+Math.sin(i)*.077
    oval(p,brass,xx,1.751,pole,.028,.006).rotation.y=1.57
    bar(p,i%2?oak:steel,[xx,1.746,pole],[xx,y,pole],.012)
    if(i%2)ball(p,oak,xx,y,pole,.054,.084,.015,12)
    else block(p,steel,xx,y,pole,.086,.114,.018,.006)
  }
}
function kitchen(level,f,glow) {
  const p=group(level,'灰蓝厨房')
  block(p,0x405573,-3.581,.419,-3.468,4.019,.836,.723)
  f.board(p,lightOak,-3.565,.878,-3.448,4.071,.082,.817,.017)
  for(const x of [-5.228,-3.589,-3.021,-2.451,-1.881])cupboard(p,x,.459,-3.089,.556,.767,enamel,x< -3.2?1:-1)
  f.shadow(p,-3.688,.006,-3.069,6.119,.745,.483)
  const tiled=(x,y,w,h)=>{
    block(p,0xdfd2bb,x,y,-3.834,w,h,.03)
    const n=Math.ceil(w/.221),m=Math.ceil(h/.131)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      block(p,(i+j)%5?0xffecd4:0xf4e2d1,x+w*((i+.5)/n-.5),y+h*((j+.5)/m-.5),-3.807,w/n-.004,h/m-.005,.026)
    }
  }
  tiled(-4.446,1.464,2.332,1.081)
  tiled(-2.36,.992,1.797,.135)
  for(const x of [-5.322,-3.609]) {
    block(p,0x7895b0,x,2.323,-3.65,.562,.914,.401,.019)
    cupboard(p,x,2.321,-3.437,.553,.921,mist,x<-4?2:-2)
  }
  range(p,f,-4.451)
  // 水池、龙头和晾碗架
  block(p,steel,-2.476,.931,-3.414,.802,.032,.477,.016)
  block(p,0x819ba1,-2.476,.946,-3.414,.732,.014,.393)
  tube(p,steel,[[-2.485,.938,-3.674],[-2.485,1.192,-3.674],[-2.485,1.291,-3.55],[-2.485,1.239,-3.438],[-2.485,1.159,-3.438]],.019,18,9)
  for(const x of [-2.599,-2.38])cyl(p,brass,x,.988,-3.663,.026,.091)
  pot(p,f,-2.945,1.148,-3.668,.633,2)
  const rice=group(p,'电饭锅',-3.371,.919,-3.487)
  block(rice,china,0,.158,0,.441,.313,.401,.093,3)
  block(rice,iron,0,.25,0,.432,.019,.397,.009)
  block(rice,indigo,0,.154,.198,.147,.048,.015,.006)
  f.board(p,honey,-3.746,1.106,-3.689,.242,.382,.041,.02).rotation.z=.155
  for (let i=0;i<3;i++){
    const x=-1.723-.109*i
    cyl(p,i===1?mist:cream,x,1.024,-3.566,.051,.201)
    cyl(p,oak,x,1.141,-3.566,.052,.035)
  }
  const fridge=group(p,'冰箱',-1.128,0,-3.413)
  block(fridge,0xd5d2c9,0,1.076,0,.867,2.151,.813,.071,3)
  for(const [h,y] of [[1.377,1.447],[.679,.389]]) {
    block(fridge,0xf2ede3,0,y,.373,.85,h,.158,.047,3)
    block(fridge,steel,-.333,y-(y>1?.24:-.121),.474,.031,h*.389,.04,.011)
  }
  f.board(fridge,oak,.068,2.232,-.038,.485,.158,.463,.023)
  for (let i=0;i<3;i++){
    const x=.19-.109*i,y=1.759-.15*i
    if(i===1)block(fridge,0xffedac,x,1.532,.464,.187,.261,.008).rotation.z=.175
    ball(fridge,[0xd47763,enamel,brass][i],x,y,.476,.031,.032,.012,12)
  }
  const counter=group(p,'中岛',island.x,0,island.z)
  block(counter,0x7594ac,0,.443,0,2.215,.839,.71,.015)
  for(let i=0;i<4;i++)cupboard(counter,-.821+i*.547,.464,.342,.538,.727,enamel,i%2?-1:1)
  f.board(counter,lightOak,0,.903,0,island.w,.09,island.d,.021)
  for (const s of [-1,1])f.board(counter,oak,s*1.073,.445,0,.076,.873,.767,.012)
  // 她从右手边跳上踏凳。高花束放到面包后面，动作前景只摆低矮的烘焙工具。
  pot(counter,f,-.93,.951,-.166,.873,88,true)
  const pastry=group(counter,'烘焙台',.649,.951,-.047)
  pastry.rotation.y=-.193
  block(pastry,f.plaid,0,.006,0,.716,.011,.48,.004)
  f.board(pastry,lightOak,.016,.027,-.006,.655,.034,.421,.014)
  const pin=group(pastry,'擀面杖',-.041,.087,.083)
  pin.rotation.y=.162
  bar(pin,oak,[-.297,0,0],[.301,0,0],.02,.02,14)
  bar(pin,honey,[-.181,0,0],[.181,0,0],.044,.044,21)
  for(const s of [-1,1])bar(pin,brass,[s*.181,0,0],[s*.196,0,0],.032,.029,14)
  for(const [x,z,r] of [[-.197,-.102,.079],[-.016,-.074,.072],[.14,-.106,.066]]){
    ball(pastry,0xffe5b9,x,.06,z,r,r*.711,r*.91,15)
    f.shadow(pastry,x,.045,z,r*2.741,r*2.741,.384)
  }
  bowl(counter,.131,.952,.105,.112,china)
  for(const s of [-1,1])ball(counter,0xefcca7,.131+.044*s,1.04,.103,.043,.063,.044,12).rotation.z=-.28*s
  f.board(counter,honey,-.487,.968,.001,.59,.039,.414,.017).rotation.y=-.18
  for(let i=0;i<3;i++){
    const bag=ball(counter,0xdc8c43,-.61+i*.106,1.052,.031,.066,.068,.146,12)
    bag.rotation.y=-.18
    for(let j=0;j<3;j++)ball(counter,0xffd593,bag.position.x,1.116,.031-.069+j*.062,.042,.012,.011,7).rotation.y=-.49
  }
  const stool=group(p,'踏凳',-2.119,0,-2.084)
  for(const x of [-.186,.186])for(const z of [-.169,.169])f.board(stool,oak,x,.232,z,.051,.46,.056)
  f.board(stool,lightOak,0,.488,0,.491,.096,.467,.023)
  f.board(stool,honey,0,.181,-.147,.402,.064,.054)
  f.shadow(stool,0,.027,0,.824,.764,.562)
  bowl(p,-2.119,.949,-1.681,.155,0xb0c5df)
  cyl(p,0xffdb91,-2.119,1.039,-1.681,.119,.014)
  ceilingLamp(p,f,island.x,island.z,2.292,.256,glow)
  const runner=block(p,f.plaid,-2.711,.012,-2.35,2.963,.014,.836,.006)
  f.shadow(p,island.x,.011,island.z,3.779,1.476,.485)
  return batch(p)
}

function kitchenChair(g,f,c) {
  const chair=group(g,'餐椅',c.x,0,c.z)
  chair.rotation.y=c.angle
  const {board}=f
  for(const x of [-.256,.256])for(const z of [-.212,.212]) {
    board(chair,oak,x,.244,z,.065,.488,.065,.009)
    f.shadow(chair,x,.006,z,.196,.174,.43)
  }
  board(chair,honey,0,.474,0,.615,.084,.548,.018)
  block(chair,f.fabric(0x708aaa),0,.533,0,.608,.086,.534,.042,3)
  for(const x of [-.257,.257])board(chair,oak,x,.777,-.245,.06,.741,.068).rotation.x=-.107
  for(let i=0;i<4;i++)board(chair,honey,-.158+i*.105,.794,-.246,.034,.555,.042).rotation.x=-.107
  board(chair,honey,0,1.047,-.269,.594,.163,.075,.019)
  return chair
}
function diningArea(level,f,seats) {
  const p=group(level,'餐厅')
  for(const c of chairs){
    const chair=kitchenChair(p,f,c)
    if(c===chairs[0]){
      chair.userData.moving=true
      seats.dine=batch(chair)
    }
  }
  const table=group(p,'餐桌',dining.x,0,dining.z)
  table.scale.y=.878
  const {board}=f
  for(const x of [-.853,.853]) for(const z of [-.476,.476]) {
    board(table,oak,x,.37,z,.091,.744,.096,.013)
    f.shadow(table,x,.006,z,.295,.261,.377)
  }
  board(table,oak,0,.667,0,1.802,.129,1.025)
  board(table,lightOak,0,.77,0,dining.w,.091,dining.d,.025)
  block(table,f.fabric(0xe4c4a3),0,.821,0,.437,.009,1.176)
  for(const s of [-1,1]) {
    const x=s*.51
    block(table,f.fabric(0x7890ab),x,.824,zs(s),.638,.011,.455,.005)
    const plate=spin(table,china,x,.832,zs(s),[[0,.009],[.132,0],[.166,.037],[.151,.041],[.138,.026],[0,.022]],28)
    oval(table,enamel,x,.867,zs(s),.158,.003).rotation.x=Math.PI/2
    if(s===-1){
      const lunch=group(table,'煎蛋和小菜',x,.858,zs(s))
      const egg=ball(lunch,0xfff8db,-.031,.009,.026,.098,.018,.088,22)
      const p=egg.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getZ(i),k=1+.073*Math.sin(6*Math.atan2(z,x))
        p.setXYZ(i,x*k,p.getY(i),z*k)
      }
      ball(lunch,0xffae32,-.038,.031,.028,.048,.031,.049,18)
      ball(lunch,0xffdb87,-.059,.059,.023,.012,.004,.008,9)
      for(let i=0;i<3;i++){
        const a=.929*i
        const x=.085+.018*Math.sin(a),z=.045-.055*i
        ball(lunch,[0xde5735,0xe8ad32,0xc9442f][i],x,.029,z,.03,.032,.031,14)
        for(let k=0;k<4;k++)ball(lunch,0x719948,x,.059,z,.004,.005,.016,7).rotation.y=k*1.571
      }
      for(let i=0;i<5;i++){
        const leaf=ball(lunch,i%2?0x9bb951:0x618c4b,.023-i*.024,.025,-.069+.006*i,.023,.012,.05,12)
        leaf.rotation.y=(i-2)*.391;leaf.rotation.x=.32
      }
    }
    if(s===1)for(let j=0;j<2;j++)bar(table,darkWood,[x+.221+j*.028,.843,zs(s)-.173],[x+.224+j*.028,.846,zs(s)+.152],.006)
  }
  function zs(s){return s*.269}
  const fruit=bowl(table,-.01,.832,.045,.158,0x7295a6)
  for(let i=0;i<4;i++){
    const a=i*TAU/3
    const x=i<3?.072*Math.sin(a):0,y=i<3?.969:1.039,z=.045+(i<3?.066*Math.cos(a):0)
    ball(table,[0xd35b37,0xeeaa35,0xa4b54f,0xf5be55][i],x,y,z,.066)
    bar(table,darkWood,[x,y+.059,z],[x+.009,y+.091,z-.005],.006,.004,6)
    ball(table,0x76933f,x-.013,y+.079,z,.025,.006,.014,10).rotation.z=-.313
  }
  mug(table,.573,.823,-.126,.075,0x859a96)
  f.shadow(table,0,.011,0,2.947,1.894,.257)
  return batch(p)
}

function computer(level,f,glow,seats) {
  const p=group(level,'书桌',desk.x,0,desk.z)
  p.rotation.y=-Math.PI/2
  const {board}=f
  board(p,lightOak,0,.771,0,desk.d,.086,desk.w,.023)
  for (const x of [-.982,.982]){
    board(p,oak,x,.365,0,.453,.728,.703)
    for(let i=0;i<3;i++){
      board(p,honey,x,.188+i*.212,.358,.432,.197,.042,.014)
      ball(p,brass,x,.196+i*.212,.399,.026)
    }
  }
  block(p,ink,0,.829,-.162,.49,.039,.296,.012)
  block(p,iron,0,1.032,-.216,.094,.384,.065,.012)
  block(p,ink,0,1.304,-.184,1.113,.64,.062,.018)
  const wallpaper=mat(0xf4fffd,{basic:true,map:f.art})
  mesh(p,new T.PlaneGeometry(1.062,.575),wallpaper,0,1.309,-.151)
  block(p,0xdadcd6,-.014,.842,.261,.69,.034,.242,.012)
  const rows=['1234567890-=←','⇥QWERTYUIOP[]',"↑ASDFGHJKL;'↵",'⇧ZXCVBNM,./↑→']
  const labels=canvasTexture(832,256,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 36px "Segoe UI",sans-serif'
    c.fillStyle='#344f73'
    rows.forEach((row,j)=>Array.from(row).forEach((ch,i)=>c.fillText(ch,i*64+32,j*64+32)))
  })
  const letters=mat(0xffffff,{map:labels,alphaTest:.31})
  for(let j=0;j<4;j++)for(let i=0;i<13;i++){
    const x=keyboard.x+i*keyboard.dx,z=keyboard.z+keyboard.dz*j
    const color=j===2&&i===12?0xffcf7f:!i||i>=11||j===0?mist:cream
    const key=block(p,color,x,keyboard.y,z,.044,.011,.038,.0035)
    const id=j*13+i,active=movingKeys.has(id)
    if(active){
      key.name='键帽 '+id
      key.userData.moving=true
      seats.keys.set(id,key)
    }
    const shape=new T.PlaneGeometry(.029,.029)
    const uv=shape.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setXY(k,(i+uv.getX(k))/13,(3-j+uv.getY(k))/4)
    const label=mesh(active?key:p,shape,letters,active?0:x,keyboard.top+.00045-(active?keyboard.y:0),active?0:z)
    label.rotation.x=-Math.PI/2
    label.castShadow=false
  }
  ball(p,china,.473,.839,.176,.056,.036,.091)
  ball(p,indigo,.473,.870,.145,.008,.003,.023)
  cyl(p,ink,.473,.872,.146,.015,.011).rotation.z=Math.PI/2
  mug(p,.81,.814,.179,.09,0xe9caa8)
  for(let i=0;i<8;i++){
    bar(p,[enamel,0xf6a85c,indigo,0xca6957][i%4],[.812,.849,.169],[.812+.082*Math.cos(i*2.4),1.086+Math.sin(i)*.044,.167+.062*Math.sin(i*2.4)],.009)
  }
  books(p,-1.127,.821,-.121,6,19)
  // 阅读灯
  cyl(p,brass,1.061,.834,-.165,.128,.045)
  bar(p,brass,[1.073,.853,-.176],[1.087,1.383,-.155],.014)
  bar(p,brass,[1.087,1.383,-.155],[.832,1.526,-.098],.014)
  ball(p,darkWood,1.087,1.383,-.155,.03)
  const lamp=group(p,'阅读灯',.795,1.482,-.046)
  lamp.rotation.z=-.437
  cyl(lamp,glow,0,0,0,.063,.148,.133)
  cyl(lamp,brass,0,.082,0,.064,.016)
  ball(lamp,mat(0xffedb6,{basic:true}),0,-.063,0,.086,.054,.086)
  oval(lamp,brass,0,-.074,0,.132,.005).rotation.x=Math.PI/2
  // 升降椅
  const chair=group(p,'工作椅',.015,.05,.856)
  cyl(chair,iron,0,.281,0,.044,.478)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const pt=[.338*Math.cos(a),.061,.338*Math.sin(a)]
    bar(chair,iron,[0,.127,0],pt,.035,.026)
    ball(chair,ink,...pt,.045)
  }
  block(chair,f.fabric(0x607c9f),0,.511,0,.647,.117,.61,.056,3)
  block(chair,f.fabric(0x6784a4),0,.88,.301,.653,.715,.133,.061,3).rotation.x=.117
  block(chair,f.fabric(0x7392ac),0,1.321,.372,.364,.208,.115,.056,3)
  for(const s of [-1,1]){
    // 两侧都有转轴。上椅前把扶手向后翻起，落座后再回到水平。
    bar(chair,iron,[s*.319,.485,.177],[s*.319,.8,.177],.025)
    cyl(chair,iron,s*.319,.8,.177,.035,.079).rotation.z=Math.PI/2
    cyl(chair,brass,s*.356,.8,.177,.017,.009).rotation.z=Math.PI/2
    const hinge=group(chair,s>0?'左扶手':'右扶手',s*.319,.8,.177)
    hinge.userData.moving=true
    block(hinge,ink,0,0,-.158,.073,.041,.312,.017)
    seats.arms.push(hinge)
  }
  f.shadow(p,0,.009,.343,3.345,1.781,.375)
  f.shadow(chair,0,.01,0,1.139,1.12,.311)
  chair.userData.moving=true
  seats.desk=batch(chair)
  return batch(p)
}
export function makeLiving(level,f,wallR,wallB) {
  const lampShade=mat(0xffebcb,{emissive:0xffab47,emissiveIntensity:0})
  lampShade.userData.unique=true
  const pendant=new T.PointLight(0xffbc67,1,3.3,1.71)
  const reader=new T.PointLight(0xffbe69,1,2.45,1.73)
  const monitor=new T.PointLight(0xabcaff,1,1.35,1.65)
  pendant.position.set(island.x,2.02,island.z)
  reader.position.set(5.06,1.325,-.607)
  monitor.position.set(5.041,1.258,-1.361)
  level.add(pendant,reader,monitor)
  const seats={arms:[],keys:new Map()}
  const kitchenSet=kitchen(level,f,lampShade),dine=diningArea(level,f,seats),work=computer(level,f,lampShade,seats)
  const origin=seats.desk.position.z
  function adjustSeats({seat,slide=0,armLift=0,typing,hold=1,greeting=0}){
    seats.dine.position.z=chairs[0].z-(seat==='dine'?slide:0)
    seats.desk.position.z=origin+(seat==='desk'?slide:0)
    for(const arm of seats.arms)arm.rotation.x=seat==='desk'?armLift:0
    for(const key of seats.keys.values())key.position.y=keyboard.y
    if(typing&&hold>.98)for(let i=0;i<2;i++){
      const {id,depth}=typing[i]
      if(i||!greeting)seats.keys.get(id).position.y-=depth
    }
  }
  const green=olive(level,f,3.99,-3.141)
  batch(green)
  const extra=group(wallB,'挂钟')
  const clock=group(extra,'',4.783,2.138,.079)
  cyl(clock,darkWood,0,0,0,.331,.091,.33,46).rotation.x=1.571
  cyl(clock,cream,0,0,.051,.296,.013,.296,46).rotation.x=1.571
  for(let i=0;i<12;i++) {
    const a=i*TAU/12
    block(clock,ink,.248*Math.sin(a),.248*Math.cos(a),.066,.011,i%3?.038:.068,.009).rotation.z=-a
  }
  batch(extra)
  const hour=group(extra,'时针',4.783,2.138,.162)
  const minute=group(extra,'分针',4.783,2.138,.169)
  block(hour,ink,0,.065,0,.019,.171,.008)
  block(minute,ink,0,.083,0,.013,.248,.008)
  ball(minute,brass,0,0,.006,.023,.023,.009)
  const shelf=group(wallR,'墙架')
  f.board(shelf,oak,-1.363,2.156,.156,2.131,.067,.284)
  pot(shelf,f,-.621,2.19,.172,.765,58)
  books(shelf,-2.213,2.195,.156,10,81)
  frame(shelf,f,-1.108,2.39,.088,.364,.431)
  batch(shelf)
  function tick(date){
    minute.rotation.z=-date.getMinutes()*TAU/60
    hour.rotation.z=-(date.getHours()+date.getMinutes()/60)*TAU/12
  }
  tick(new Date())
  return {kitchenSet,dine,work,tick,adjustSeats,light(night){
    pendant.intensity=night?3.29:.315
    reader.intensity=night?1.757:.167
    monitor.intensity=night?.26:.045
    lampShade.emissiveIntensity=night?1.335:.147
  }}
}
