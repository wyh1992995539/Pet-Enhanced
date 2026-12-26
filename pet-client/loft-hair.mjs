import { T, TAU, ball, group, joint, mat, mesh, v, tube, sweep, sweepGeometry, grid, painted, batch, shade, clamp, smooth, section, mix, canvasTexture } from './loft-forms.mjs'

// 两层发片有独立的前后厚度和明暗。末端的渐变和断开的反光带跟着各自的曲面走。
const strandMat = mat(0xffffff,{vertexColors:true})
const edgeMat = mat(0x171932,{side:T.BackSide})
function hairEdge(g,geo,amount=.006) {
  const shell=geo.clone()
  const n=shell.attributes.normal,p=shell.attributes.position
  for(let i=0;i<p.count;i++){
    p.setXYZ(i,p.getX(i)+amount*n.getX(i),p.getY(i)+amount*n.getY(i),p.getZ(i)+amount*n.getZ(i))
  }
  shell.deleteAttribute('color')
  const m=mesh(g,shell,edgeMat)
  m.castShadow=false;m.receiveShadow=false
  return m
}
const tones=[
  [0x28376c,0x4862a0,0x558bc1],
  [0x223365,0x385294,0x5696d1],
  [0x1c2b5d,0x3b508b,0x568cc2],
  [0x2b3b69,0x5172b3,0x6ca7dc],
]
function lock(g,points,which=0,front=[0,0,1],twist=0,kind='curl',edge=true) {
  const geo=sweepGeometry(points,front,kind==='bang'?34:32,16,twist)
  const [a,b,c]=tones[which]
  painted(geo,(x,y,z,u,t)=>{
    const cross=Math.abs(u-.5)*2
    const shine=.26+.69*Math.pow(Math.abs(Math.cos((u-.5)*TAU)),1.2)
    const crown=kind==='bang'?1-smooth((t-.65)*2.9):.77
    const col=shade(a,b,shine*crown+.13)
    if(kind!=='bang')col.lerp(new T.Color(c),.92*smooth((t-.3)/.61)*(.55+.5*shine))
    else col.lerp(new T.Color(0x5773b1),.32*smooth(t))
    const band=kind==='bang'?.181:.16
    const glint=Math.exp(-(((y-band+.067*cross+Math.sin(x*24)*.014)/.059)**2))
    col.lerp(new T.Color(0x93a8e6),glint*.334*shine)
    const streak=Math.pow(Math.cos((u+.018*Math.sin(3*t))*Math.PI*6),8)
    col.multiplyScalar(.975+.08*Math.cos(u*32)+.09*streak)
    return col
  })
  const m=mesh(g,geo,strandMat)
  m.name='发束'
  m.receiveShadow=false
  if(edge)hairEdge(g,geo,.006)
  return m
}

// 发带和围裙的蓝丝带采用相同的滚边和金扣。
export function ribbon(g,x,y,z,scale=1,col=0x368cd1,knot=0xffcd75,theta=0) {
  const r=group(g,'丝结',x,y,z)
  r.scale.setScalar(scale);r.rotation.y=theta
  for(const s of [-1,1]){
    ball(r,0x192849,s*.055,.006,0,.065,.062,.035).rotation.z=s*.45
    ball(r,col,s*.061,.009,.009,.061,.057,.034).rotation.z=s*.45
    ball(r,0x21497e,s*.053,-.005,.041,.033,.009,.005).rotation.z=s*.24
    ball(r,0x9bdbef,s*.063,.034,.038,.029,.006,.006).rotation.z=s*.33
    sweep(r,col,[[0,0,0,.021,.012],[s*.035,-.06,-.006,.032,.014],[s*.082,-.121,.013,.023,.012],[s*.092,-.143,.008,.002]],undefined,9,7)
  }
  ball(r,0x162840,0,0,.035,.032,.039,.023)
  ball(r,knot,0,.004,.047,.027,.031,.019)
  ball(r,0xfff1c0,-.008,.015,.064,.008)
  return r
}
function maidBand(g){
  // 立起的白色褶边与内层深色发箍
  const p=(u,w=0)=>[Math.sin(u)*(.747+w),Math.cos(u)*(.665+w)-.005,.018+.115*Math.cos(u)]
  const arc=Array.from({length:25},(_,i)=>p(-1.56+i*3.12/24))
  tube(g,0x1c2651,arc,.047,46,8)
  for(let i=0;i<21;i++){
    const a=(i-10)*.135
    const fold=group(g,'',...p(a,.027))
    fold.rotation.z=-a
    fold.rotation.y=a*.15
    ball(fold,0xf3cbbc,0,.018,-.022,.093,.099,.038,12)
    ball(fold,0xf6dadd,0,.022,-.01,.091,.094,.049,14)
    ball(fold,0xfff4e8,-.009,.037,.008,.083,.078,.043,12)
    ball(fold,0xe3bcb9,.022,.008,.044,.012,.05,.01,8).rotation.z=.32
    ball(fold,0xfff9ef,-.018,.05,.044,.037,.043,.016,9)
    if(i%2===0)ball(fold,0xffd699,0,.1,0,.014,.016,.012,8)
  }
  tube(g,0x222957,arc.map(a=>[a[0],a[1]-.011,a[2]+.059]),.032,50,8)
  tube(g,0x7588be,arc.map(a=>[a[0],a[1]-.007,a[2]+.079]),.012,50,7)
}
function fin(g,s) {
  const root=group(g,'鳍',s*.645,-.132,.106)
  root.rotation.y=s*.39
  root.rotation.z=s*-.10
  sweep(root,0x181e46,[[0,.07,.02,.12,.1],[.17*s,.006,0,.099,.062],[s*.31,-.042,-.02,.05,.034],[s*.436,-.012,-.015,.003]])
  sweep(root,0x2e447d,[[0,.082,.05,.10,.082],[.17*s,.014,.035,.095,.058],[s*.3,-.035,.028,.036,.02],[s*.414,-.013,0,.003]])
  for(let i=0;i<4;i++){
    const a=.026*i
    sweep(root,0xffefe4,[[s*(.026+a),.01-i*.018,.032,.05,.038],[s*(.14+i*.044),-.116+.004*i,.035,.04,.018],[s*(.21+i*.053),-.104-.017*Math.cos(i),.032,.004]],undefined,10,7)
  }
  if(s===1)ribbon(root,-.019,.117,.333,1.009,0x549ad7,0xffc864,.32)
}

// 发尖的分缝藏在同一张弧面上，不会在逆光下浮起来。横坐标按弧度，纵坐标按发长。
function comb(){
  return canvasTexture(2048,1024,(ctx,w,h)=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
    for(const x of [0,w]){
      ctx.setTransform(w/TAU,0,0,1.46*h/3.029,x,1.569*h/3.029)
      function ink(d,color){
        ctx.fillStyle=color
        ctx.fill(new Path2D(d))
      }
      ink('M-.18 .389 Q.053 .319 -.004 .121 Q.045 .207 .023 .268 Q.113 .214 .134 .153 C.131 .272 .015 .361 -.18 .389','#5b70a044')
      ink('M-.163 .38 Q-.01 .345 .006 .218 Q-.004 .339 -.163 .38','#30528b68')
      ink('M-.501 .519 C-.295 .471 -.363 .554 -.018 .411 Q-.258 .547 -.501 .519','#5770ac43')
      ink('M-.049 .661 Q.039 .547 .394 .462 Q.303 .506 .318 .504 Q.007 .611 -.049 .661','#364a8355')
      ink('M.36 .478 Q.448 .463 .504 .39 Q.467 .47 .36 .478','#3d62a934')
      for(let i=-4;i<=4;i++){
        ctx.save()
        ctx.translate(.339*i,.038*Math.cos(i*3.7))
        ink('M-.141 .815 C-.22 .653 .027 .591 .122 .538 C.022 .629 -.111 .632 -.141 .815','#4468aa39')
        ink('M.01 .73 Q.045 .639 .178 .608 Q.062 .65 .01 .73','#355b9843')
        ctx.restore()
      }
    }
  })
}

export function makeHair(head) {
  const crown=joint(head,'发冠',0,0,0)
  // 一条弧线同时控制后脑、披肩和外翻的发梢。各列取不同长度，卷发随毛流收拢。
  const profile=[
    [.75,0,.741,.056],[.747,-.164,.741,.079],[.75,-.342,.768,.114],
    [.785,-.507,.854,.196],[.865,-.693,.945,.286],[.856,-.816,1.014,.34],
    [.801,-.916,.983,.354],[.748,-.97,.881,.327],[.618,-.905,.686,.298]
  ]
  const flow=(a,u)=>a*18+.916*Math.sin(u*6.4+.52)+1.642*smooth((u-.43)*2.6)+.207*Math.sin(a*7)
  const cap=grid(224,84,(u,t)=>{
    const a=(u-.5)*TAU
    const k=smooth((Math.abs(a)-.58)/.88)
    const phi=1.569*t+(1-t)*(.27-1.73*k),r=Math.cos(phi)
    const h=clamp(-phi/1.46),rear=smooth((Math.abs(a)-.895)/1.094)
    const bend=rear*smooth(h*4.5)
    const [w,y,d,side]=section(profile,h)
    const s=flow(a,h),strand=Math.cos(s)
    const ripple=(.011*strand-.012*Math.pow(.5-.5*strand,7))*smooth((h-.309)*2.25)
    const flick=smooth((h-.514)*2.3)
    const fringe=flick*(.055*Math.pow(.5-.5*strand,2)+.06*Math.cos(a)**8+.034*Math.sin(a*5+.8)+.015*Math.cos(a*9+.4))
    const x=mix(.749*r,w+ripple,bend)*Math.sin(a)
    return [x+bend*(.042*Math.sin(h*6.6)*h-.127*flick+.022*Math.sin(s)*flick),
      mix(.655*Math.sin(phi)+.01,y+fringe,bend),
      mix(.69*r*Math.cos(a)-.048,(d-side+ripple)*Math.cos(a)-side,bend)]
  })
  painted(cap,(x,y,z,u,t)=>{
    const a=(u-.5)*TAU,k=smooth((Math.abs(a)-.58)/.88)
    const h=clamp(-(1.569*t+(1-t)*(.27-1.73*k))/1.46)
    const s=flow(a,h),tip=smooth((h-.34)*2.14)
    const glint=Math.exp(-(((y-.216+.063*Math.cos(a*2)+.019*Math.sin(a*16))/.069)**2))
    const streak=.046*Math.cos(s)*smooth(.68-y)+.029*Math.sin(36*a-2*y)+.017*Math.sin(71*a+6*h)
    const color=shade(0x293869,0x526eae,.58+.328*y+streak+.187*glint)
    color.lerp(new T.Color(0x689ed7),(.603+.147*Math.sin(s+.83))*tip)
    color.multiplyScalar(1-.247*tip*Math.pow(.5-.5*Math.cos(s),6))
    // 一组窄长的冷色反光沿后脑弧线排列，跟随双骨蒙皮。
    const l=Math.abs(Math.PI-Math.abs(a))
    for(const [q,e,w,r] of [[.59,.239,.087,.053],[.696,.257,.054,.031],[.816,.262,.053,.066],[.91,.246,.022,.031],[.473,.226,.029,.025]]){
      const dot=Math.exp(-((l-q-(y-e)*.42)**2/w**2+(y-e)**2/r**2))
      color.lerp(new T.Color(0x8ca6e7),dot*.67)
    }
    return color
  })
  const back=joint(head,'长发 · 后层',0,.01,-.33)
  // 发顶固定在头上，后脑以下平滑地交给长发骨。坐姿也保持连续的头发轮廓。
  const body=mesh(crown,cap,mat(0xffffff,{map:comb(),vertexColors:true}))
  body.receiveShadow=false
  const rim=hairEdge(crown,cap,.009)
  function skin(o){
    const geo=o.geometry,p=geo.attributes.position
    const indices=[],weights=[]
    for(let i=0;i<p.count;i++){
      const a=smooth((-p.getY(i)+.038)/.606)*smooth((.041-p.getZ(i))/.376)
      indices.push(0,1,0,0);weights.push(1-a,a,0,0)
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    const obj=new T.SkinnedMesh(geo,o.material)
    obj.name=o===body?'后发 · 发冠':'后发 · 轮廓'
    obj.receiveShadow=false;obj.castShadow=o.castShadow
    crown.remove(o);crown.add(obj)
    head.updateWorldMatrix(true,true)
    obj.bind(new T.Skeleton([crown,back]))
    obj.frustumCulled=false
  }
  skin(body);skin(rim)
  // 脑后发片从颈侧连到肩胛，外层卷发由它托住。末端向两侧分缝，露出腰结。
  const mantle=grid(64,27,(u,t)=>{
    const a=(u-.5)*TAU,outer=1-Math.cos(a)
    const width=.632+.036*Math.sin(t*Math.PI)-.156*t**4
    const lobe=.032*Math.cos(9*a+.36*t)
    const r=1-.56*(1-t)**4-.274*t**7
    return [Math.sin(a)*width*r,
      .175-1.322*t+(.044*Math.cos(8*a)+.121*Math.abs(Math.cos(a))**8)*t**5,
      -.057+(.239+lobe)*Math.cos(a)*r+.041*Math.sin(3*t)+.019*outer]
  },{flip:true})
  painted(mantle,(x,y,z,u,t)=>shade(0x1d295c,0x4f77b3,.16+.632*t+.067*Math.sin(u*37.7)))
  mesh(back,mantle,strandMat).receiveShadow=false
  // 发尾内层跟着披肩摆动，末端向前卷。弧线在腰结处留出一段空隙。
  for(let i=-3;i<=3;i++){
    const k=i/3, a=Math.abs(k), strand=.089*(1-a)+.03*Math.sin(3.6*i+1)
    lock(back,[
      [k*.49+.017,-.42,-.058+.032*a,.046,.021],
      [k*.58+.054,-.686,-.095+.114*a,.131,.082],
      [k*.668+.023,-.864+strand,-.177+.149*a,.146,.089],
      [k*.648-.001,-.986+strand,-.221+.208*a,.122,.078],
      [k*.679-.077,-1.092+strand,-.193+.181*a,.083,.058],
      [k*.734-.107,-1.138+strand,-.092+.182*a,.053,.048],
      [k*.786-.044,-1.126+strand,-.029+.166*a,.028,.024],
      [k*.803-.022,-1.064+strand,-.018+.143*a,.002,.002]
    ],i%2===0?0:1,[k*.57,0,-1],k*.28,'curl',false)
  }
  const sides=[]
  for(const s of [-1,1]){
    const h=joint(head,s>0?'左发束':'右发束',0,0,0)
    sides.push(h)
    const wig=(pts,color,normal,twist,kind,outline)=>lock(h,pts.map(([x,...p])=>[x*s,...p]),color,normal??[.39*s,0,1],s*twist,kind,outline)
    wig([[.317,.236,-.071,.067,.096],[.448,-.253,-.052,.189,.151],[.436,-.49,-.039,.195,.148],[.369,-.696,.131,.136,.136],[.396,-.785,.225,.082,.088],[.499,-.815,.288,.051,.055],[.547,-.776,.338,.001]],1,null,.18)
    wig([[.34,.244,-.116,.105,.071],[.437,-.064,-.132,.133,.107],[.544,-.44,-.221,.13,.125],[.688,-.757,-.119,.121,.092],[.889,-.984,-.131,.115,.094],[.954,-1.134,-.123,.053,.048],[1.044,-1.133,-.11,.032,.026],[1.082,-1.044,-.115,.001]],2,null,.21)
    wig([[.486,.093,.037,.079,.093],[.602,-.21,.047,.148,.125],[.683,-.52,-.018,.144,.122],[.786,-.81,-.072,.142,.11],[.708,-1.06,.086,.143,.093],[.748,-1.258,.096,.1,.07],[.914,-1.244,.15,.045,.024],[.913,-1.161,.16,.001]],1,null,-.37)
    wig([[.47,.012,.124,.068,.082],[.516,-.32,.125,.163,.162],[.532,-.582,.144,.122,.124],[.433,-.877,.12,.103,.089],[.501,-1.086,.108,.087,.055],[.628,-1.102,.198,.047,.036],[.654,-1.012,.247,.003]],0,null,.12)
    wig([[.52,.02,-.161,.03,.031],[.729,-.413,-.029,.037,.038],[.944,-.708,.046,.033,.028],[1.063,-.948,.056,.046,.033],[1.042,-1.051,.043,.047,.031],[.948,-1.081,.056,.034,.024],[.868,-.983,.036,.001]],3,null,-.4)
    wig([[.58,-.185,.15,.027,.023],[.713,-.467,.1,.083,.048],[.668,-.7,.21,.073,.046],[.69,-.882,.2,.037,.027],[.78,-.903,.187,.003]],3,null,-.05)
    fin(crown,s)
    // 侧刘海贴颊，结尾露出面部弧线
    lock(crown,[[s*.24,.472,.235,.067,.058],[s*.492,.332,.351,.151,.105],[s*.616,.051,.34,.142,.117],[s*.618,-.264,.336,.136,.119],[s*.545,-.421,.433,.084,.056],[s*.464,-.465,.446,.022,.016],[s*.373,-.462,.448,.001]],0,[s*.54,0,1],-.1*s,'bang')
    lock(crown,[[s*.245,.536,.251,.034,.019],[s*.474,.367,.455,.103,.084],[s*.54,.053,.478,.092,.078],[s*.498,-.273,.494,.051,.045],[s*.449,-.376,.482,.021,.012],[s*.405,-.39,.475,.001]],1,[s*.56,0,1],0,'bang',false)
    // 细碎发丝
    sweep(crown,0x1b264f,[[s*.45,.442,.352,.009],[s*.664,.235,.276,.011],[s*.77,-.124,.249,.007],[s*.746,-.257,.19,.001]],undefined,20,6)
  }
  for(const s of [-1,1]){
    const p=(pts,tone,turn=0)=>lock(crown,pts.map(([x,...a])=>[x*s,...a]),tone,[s*.47,0,1],turn*s,'bang')
    p([[.041,.579,.041,.017,.025],[.216,.516,.302,.128,.07],[.342,.35,.523,.171,.077],[.389,.108,.571,.131,.084],[.423,-.079,.529,.084,.056],[.468,-.208,.497,.001]],1)
    p([[.02,.582,.061,.029,.037],[.172,.491,.411,.151,.069],[.22,.281,.607,.133,.065],[.262,.112,.649,.098,.043],[.348,-.018,.626,.043,.03],[.417,-.028,.56,.002]],0)
  }
  lock(crown,[[-.131,.577,.212,.047,.044],[-.085,.477,.471,.156,.103],[-.028,.205,.644,.155,.085],[-.023,.009,.696,.124,.057],[.022,-.117,.692,.062,.041],[.079,-.17,.68,.018,.013],[.121,-.153,.672,.001]],0,[0,0,1],.1,'bang')
  lock(crown,[[.101,.586,.274,.029,.021],[.142,.383,.583,.096,.053],[.133,.181,.702,.089,.054],[.129,.044,.728,.056,.035],[.181,-.071,.694,.002]],1,[.07,0,1],0,'bang',false)
  // 从发面求交点，反光粘在真实的刘海上。避免侧看时高光和头发分离。
  crown.updateWorldMatrix(true,true)
  const hairSurface=crown.children.filter(m=>m.name==='发束')
  const lightRay=new T.Raycaster()
  for(const s of [-1,1]){
    for(const [x,y,z,w,h] of [[.07,.148,.738,.033,.028],[.126,.156,.757,.014,.016],[.237,.193,.701,.022,.023],[.28,.213,.689,.014,.009],[.34,.207,.65,.019,.009],[.54,.14,.506,.018,.012],[.613,.12,.461,.024,.01]]){
      const px=x*s,py=y+(s<0?-.018:0)
      lightRay.set(crown.localToWorld(v(px,py,1.8)),v(0,0,-1))
      const hit=lightRay.intersectObjects(hairSurface,false)[0]
      if(!hit)continue
      const p=crown.worldToLocal(hit.point)
      const m=ball(crown,0x788fce,p.x,p.y,p.z-.001,w,h,.004,9)
      m.quaternion.setFromUnitVectors(v(0,0,1),hit.face.normal)
      m.receiveShadow=m.castShadow=false
    }
  }
  maidBand(crown)
  const ahoge=joint(head,'呆毛',0,.678,.101)
  ahoge.scale.set(.88,.96,.86)
  lock(ahoge,[[-.126,-.055,0,.019,.022],[-.194,.114,-.002,.035,.019],[-.121,.206,.014,.03,.019],[.057,.248,.021,.037,.02],[.203,.19,.018,.037,.019],[.212,.123,.013,.021,.011],[.156,.081,.008,.002]],1,[0,0,1],.55,'bang')
  for(const part of [crown,back,ahoge,...sides])batch(part)
  // 后发沿肩膀向后梳开，在腰结上方分束。坐下时由两侧发骨把发梢带到身侧。
  for(const part of [back,...sides])for(const obj of part.children) {
    const geo=obj.geometry
    if(!geo)continue
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const sweep=smooth((-y-.106)/.986)
      const out=smooth((Math.abs(x)-.394)*1.6)
      const lift=part===back?.077:.049
      const rear=part===back?.294:.298
      pos.setXYZ(i,x*(1+.046*sweep),y+sweep*(lift+.074*(1-out)),z-sweep*(rear-.061*out))
    }
    geo.computeVertexNormals();geo.computeBoundingSphere()
  }
  return {crown,back,ahoge,sides}
}
