import { T, TAU, v, rng, mesh, mat, block, ball, group, clamp, cyl, bar, oval, tube, spin, batch, smooth, mix, grid, painted, canvasTexture } from './loft-forms.mjs'
import { H,halfX,halfZ,gate,garden,pier,swing,easyChair,borderLights } from './loft-layout.mjs'
import { oak,honey,lightOak,darkWood,edge,cream,linen,enamel,mist,indigo,ink,brass,pot } from './loft-finish.mjs'
import { Scenery, tone } from './loft-scenery.mjs'
import { lawn } from './loft-bank.mjs'
import { mooredBoat,jetty,ropeRail } from './loft-skiff.mjs'
import { grow } from './loft-bloom.mjs'
import { cottage } from './loft-cottage.mjs'
import { crosses } from './loft-sight.mjs'

const teal=0x305771,deep=0x273e57,light=0xfdf1d6,lime=0x99a862,rope=0xd8b781
const {sin,cos,abs,pow,hypot,sqrt}=Math
// 靠近时仍有真实的磨砂灯罩、金属灯帽。光晕的深度取灯芯的位置，隔着墙看不到。
export function lamps(){
  const lamp=mat(0xffefcf,{emissive:0xffb053,emissiveIntensity:.1})
  lamp.userData.unique=true
  const halo=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{strength:{value:0}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv*2.-1.;
        vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
        centre.xy+=position.xy*length(modelMatrix[0].xyz);
        centre.z+=min(.165,abs(centre.z)*.135);
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      uniform float strength;
      varying vec2 st;
      void main(){
        float a=1.-smoothstep(0.,1.,length(st));
        gl_FragColor=vec4(1.,.556,.178,strength*a*a*.319);
        #include <colorspace_fragment>
      }`
  })
  const glows=[]
  const geo=new T.PlaneGeometry(1,1)
  function glow(g,x,y,z,size=1){
    const h=mesh(g,geo,halo,x,y,z)
    h.scale.setScalar(size);h.castShadow=h.receiveShadow=false;h.renderOrder=7
    h.userData.separate=true
    glows.push(h)
    return h
  }
  function lantern(g,x,y,z,scale=1){
    const tag=group(g,'黄铜风灯',x,y,z)
    tag.scale.setScalar(scale)
    cyl(tag,deep,0,-.14,0,.109,.052,.138,8)
    cyl(tag,brass,0,-.102,0,.099,.022,.116,8)
    cyl(tag,lamp,0,.026,0,.105,.235,.092,8)
    for(const dx of [-1,1])for(const dz of [-1,1])bar(tag,deep,[dx*.075,-.113,dz*.075],[dx*.083,.146,dz*.083],.009,.009,6)
    cyl(tag,deep,0,.147,0,.14,.026,.137,8)
    cyl(tag,teal,0,.197,0,.041,.081,.149,8)
    ball(tag,brass,0,.242,0,.023,.033,.023,8)
    glow(tag,0,.021,0,1.45)
    return tag
  }
  function lights(night){
    lamp.emissiveIntensity=night?1.946:.073
    halo.uniforms.strength.value=+night
    for(const h of glows)h.visible=night
  }
  return {lantern,lamp,glow,lights}
}

function woodwork(g,f,lights){
  const r=rng(8662),wood=group(g,'木露台与栈桥')
  const board=(x,y,z,w,h,d,c,r=.004)=>f.board(wood,c,x,y,z,w,h,d,r)
  const cols=[0xb77b50,0xc38659,0xc7915f,0xd79d68,0xca8b5c]
  function planks(cx,start,end,width,count,rail=false){
    const d=(start-end)/count
    for(let i=0;i<count;i++){
      const z=start-(i+.5)*d
      let left=cx-width/2
      while(left<cx+width/2-.01){
        let w=rail?width:2.242+r()*1.744
        if(!rail&&left===cx-width/2)w*=r()*.724+.392
        if(left+w>cx+width/2-.83)w=cx+width/2-left
        const c=cols[Math.floor(r()*cols.length)]
        board(left+w*.5,-.046,z,w-.007,.098,d-.005,c)
        left+=w
      }
    }
    board(cx,-.169,(start+end)*.5,width-.08,.174,start-end,edge,.015)
  }
  planks(0,-halfZ,garden.seam,garden.porch*2,15)
  planks(pier.x,garden.edge,pier.end,pier.half*2,18,true)
  const panels=new Scenery()
  for(const s of [-1,1]){
    const x=pier.x+s*(pier.half-.126)
    board(x,-.221,(garden.edge+pier.end)*.5,.158,.298,garden.edge-pier.end+.146,edge)
    for(let j=0;j<18;j++)for(const dz of [-.036,.036]){
      const z=garden.edge-(j+.5)*(garden.edge-pier.end)/18
      panels.tower(x-s*.064,0,z+dz,.011,.011,.0049,0x695344,7,2)
    }
    for(let i=0;i<=3;i++){
      const z=mix(garden.edge,pier.end+.125,i/3)
      cyl(wood,f.wood(0x93583c),x,-.793,z,.111,2.968,.128,12)
      cyl(wood,f.wood(0xc69164),x,.681,z,.128,.077,.129,12)
      cyl(wood,deep,x,.609,z,.118,.042,.119,12)
      for(let j=0;j<3;j++)oval(wood,rope,x,.478+j*.029,z,.116,.016,1,14).rotation.x=Math.PI/2
      if(i===0||i===3)lights.lantern(wood,x,.848,z,.81)
      if(i){
        const prev=mix(garden.edge,pier.end+.125,(i-1)/3)
        ropeRail(wood,x,prev,z)
      }
    }
    board(s*5.619,.904,-5.451,.129,.082,2.896,oak,.025)
    for(let j=0;j<12;j++){
      const scale=j%4===0||j===11?.118:.045
      board(s*5.618,.46,-4.061-j*.251,scale,.963,scale,honey)
    }
    const a=s<0?-5.62:5.62,b=pier.x+s*(pier.half+.081)
    for(let n=0;n<=3;n++){
      const px=mix(a,b,n/3)
      board(px,.284,garden.edge+.101,.103,.593,.111,honey)
      board(px,.596,garden.edge+.101,.135,.069,.137,oak)
    }
    for(const high of [.223,.477])board((a+b)*.5,high,garden.edge+.095,abs(b-a),.067,.062,honey)
  }
  panels.finish(wood,'船钉')
  for(const [x,y,z] of borderLights){
    cyl(wood,f.wood(oak),x,(y-.11)/2,z,.047,y-.09,.063,9)
    cyl(wood,deep,x,.104,z,.071,.209,.085,9)
    cyl(wood,brass,x,y-.152,z,.085,.064,.051,9)
    lights.lantern(wood,x,y,z,.766)
  }
  jetty(wood,f)
  batch(wood)
}

// 藤椅、靠垫、下午茶和海蓝色扇贝边遮阳伞。坐垫、落点和点击区域共用一套坐标。
function patio(land,f){
  const patio=group(land,'午后的露台')
  const chair=group(patio,'藤椅',easyChair.x,0,easyChair.z)
  chair.rotation.y=easyChair.angle
  const cane=0xce9157, wrap=0xe5b57a, dark=0x945532
  const lathe=new Scenery()
  for(const s of [-1,1]){
    for(const q of [-1,1]){
      lathe.rod([s*.412,.007,q*.338],[s*.361,.371,q*.285],.028,.039,dark)
      lathe.rod([s*.409,.017,q*.335],[s*.398,.083,q*.325],.03,.033,brass)
    }
    bar(chair,cane,[s*.381,.132,-.31],[s*.381,.178,.32],.021)
    bar(chair,cane,[s*.386,.163,.301],[-s*.356,.382,-.312],.014)
    const p=[[s*.416,.339,.283],[s*.437,.602,.271],[s*.458,.684,.182],[s*.462,.669,-.29],[s*.392,.398,-.296]]
    tube(chair,cane,p,.032,28,9)
    for(let i=0;i<11;i++){
      const u=i/10,z=mix(.192,-.265,u)
      lathe.rod([s*.402,.344,z],[s*.457,.669+.02*sin(u*Math.PI),z],.009,.008,i%2?wrap:cane,6)
    }
    for(let i=0;i<6;i++)lathe.rod([s*.46,.689,.124-i*.022],[s*.46,.69,.114-i*.022],.035,.035,wrap,9)
  }
  // 靠背纵向藤芯的间距随开口略微变宽，横向藤条逐根穿插。
  const arc=(u,w,extra=0)=>{
    const theta=1.528*u
    return [(mix(.406,.488,w)+extra)*sin(theta),mix(.349,1.088-.272*u*u,w),
      -.183*w-.113-(.242+.068*w+extra)*cos(theta)]
  }
  for(let j=0;j<=24;j++){
    const u=j/12-1
    lathe.rod(arc(u,0),arc(u,1),.012,.011,j%3?cane:wrap,6)
  }
  for(let j=1;j<=18;j++){
    let last
    for(let i=0;i<=24;i++){
      const p=arc(i/12-1,j/19,(i+j)%2?.009:-.009)
      if(i)lathe.rod(last,p,.007,.007,j%3===0?cane:wrap,5,0)
      last=p
    }
  }
  for(const [w,width] of [[.038,.026],[.98,.03],[1.044,.012]]){
    tube(chair,width<.02?dark:cane,Array.from({length:15},(_,i)=>arc(i/7-1,w)),width,32)
  }
  block(chair,dark,0,.335,-.013,.868,.071,.743,.034)
  block(chair,f.fabric(0xffedc5),0,.406,.006,.864,.119,.72,.059,4)
  const pad=group(chair,'靠背',-.039,.708,-.302)
  pad.rotation.set(-.283,.074,-.04)
  block(pad,f.plaid,0,-.008,0,.734,.575,.229,.114,4)
  for(const s of [-1,1])ball(pad,0xffeda9,.183*s,.032,.11,.025,.025,.009,10)
  lathe.finish(chair,'蜜色藤编',undefined,true)
  f.shadow(chair,0,.009,0,1.41,1.223,.26)
  const tea=group(patio,'柠檬汽水',4.643,0,-5.56)
  for(const a of [0,2.094,4.189]){
    bar(tea,deep,[.262*sin(a),.015,.262*cos(a)],[.159*sin(a),.614,.159*cos(a)],.02,.016)
  }
  cyl(tea,deep,0,.216,0,.186,.021,.186,16)
  cyl(tea,brass,0,.616,0,.399,.046,.41,38)
  cyl(tea,f.wood(lightOak),0,.65,0,.42,.053,.418,38)
  f.shadow(tea,0,.009,0,1.114,.975,.16)
  const saucer=group(tea,'甜点',-.2,.678,-.102)
  spin(saucer,enamel,0,0,0,[[0,.003],[.068,.003],[.125,.022],[.125,.03],[.07,.016],[0,.016]])
  for(const s of [-1,1]){
    const c=s<0?0xfabe74:0xef8685
    const x=s*.048,z=s*.019
    for(const q of [-1,1])ball(saucer,c,x,.052+.018*q,z,.05,.018,.047,12)
    cyl(saucer,0xf7e9c6,x,.05,z,.046,.021,.046,14)
  }
  const kettle=group(tea,'果汁瓶',.019,.678,.222)
  spin(kettle,0xffc957,0,0,0,[[.001,0],[.071,0],[.093,.084],[.067,.164],[.044,.193],[.046,.233],[.057,.253],[.045,.257],[.042,.244],[0,.239]])
  tube(kettle,enamel,[[.052,.208,0],[.113,.222,0],[.134,.154,0],[.083,.092,0]],.011,15)
  const lemon=group(kettle,'柠檬',-.028,.245,-.04)
  lemon.rotation.set(1.393,.031,-.6)
  cyl(lemon,0xffec99,0,0,0,.054,.015)
  cyl(lemon,0xffbf30,0,-.009,0,.049,.004)
  for(let i=0;i<7;i++)bar(lemon,light,[0,-.012,0],[.049*sin(TAU*i/7),-.012,.049*cos(TAU*i/7)],.0018,.0018,5)
  for(let i=0;i<4;i++)ball(kettle,i===0?0x488f65:0x88ac51,.01,.257+i*.012,.027,.015,.036,.008).rotation.z=i-.58
  const pole=group(tea,'条纹遮阳伞')
  pole.userData.moving=true
  cyl(pole,0x906644,0,1.476,0,.027,2.912,.039,12)
  cyl(pole,0xffda84,0,2.847,0,.053,.306,.047,12)
  ball(pole,brass,0,3.013,0,.069,.111,.069,14)
  const segments=14,shade=0x4f97ac
  const awning=new Scenery()
  for(let i=0;i<segments;i++){
    const color=i%2?shade:0xffefcb
    const at=(u,w,frill=0)=>{
      const a=(i+u)/segments*TAU
      const h=sin(u*Math.PI),rad=.022+w*(1.479-.033*h)
      return [rad*sin(a),2.954-.563*w**1.463-.041*h*w-frill*(.083+.101*h),rad*cos(a)]
    }
    for(let j=0;j<7;j++){
      const u=j/7,v=(j+1)/7
      for(let k=0;k<6;k++){
        const l=k/6,r=(k+1)/6
        awning.quad(at(u,l),at(v,l),at(v,r),at(u,r),color)
      }
      awning.quad(at(u,1),at(v,1),at(v,1,1),at(u,1,1),tone(color,.931))
      awning.rod(at(u,1,1),at(v,1,1),.009,.009,0xfdd594,5,0)
    }
    const under=(w)=>{const p=at(0,w);p[1]-=.026;return p}
    awning.rod([0,2.138,0],under(.651),.012,.012,light,6)
    for(let j=0;j<5;j++)awning.rod(under(j/5),under((j+1)/5),.012,.012,light,6)
    awning.mound(...at(0,1,1),.018,.043,.018,0xfed88e,6,3)
  }
  awning.finish(pole,'帆布伞',mat(0xffffff,{vertexColors:true,side:T.DoubleSide}),true)
  batch(pole);batch(patio)
  return (eye,cam)=>{
    // 帆面离相机太近时整把伞让开，保留杯碟，不在伞布中央挖洞。
    pole.visible=!crosses(eye,cam,tea.position,0,2.58,0,3.282,1.187,3.282)&&
      !crosses(eye,cam,tea.position,0,1.527,0,.534,1.77,.534)
  }
}

export function swingPower(life){
  if(life.key!=='swing'||life.motion&&life.phase!=='leave')return 0
  const stop=life.motion?1-smooth(life.motion.age/.419):1
  return smooth(life.age/.77)*stop
}
export function swingAt(life){
  const t=life.age
  return swingPower(life)*sin(2.246*t+.248)*(.144+.031*sin(t*.653))
}
export function swayPoint(angle){
  const along=1.736*sin(angle)
  return [along*sin(swing.angle),1.736*(1-cos(angle)),along*cos(swing.angle)]
}
function swingSet(g,f,lights){
  const base=group(g,'花架秋千',swing.x,0,swing.z)
  base.rotation.y=swing.angle
  const top=group(base,'花架')
  const posts=[]
  for(const s of [-1,1]){
    const upright=group(base,'藤架侧柱')
    posts.push(upright)
    for(const a of [-1,1]){
      const post=f.board(upright,light,s*1.135,1.229,a*.397,.118,2.537,.138,.015)
      post.rotation.x=-a*.145
      f.board(upright,teal,s*1.135,.116,a*.546,.167,.223,.167)
      f.board(upright,cream,s*1.135,.273,a*.531,.149,.078,.151)
      f.board(upright,light,s*1.135,2.438,a*.286,.166,.119,.214)
    }
    f.board(top,light,s*1.135,2.296,0,.152,.151,1.764)
    f.board(top,cream,0,2.335,s*.273,2.776,.172,.144,.022)
    lights.lantern(upright,s*1.13,.988,.574,.69)
    bar(upright,teal,[s*1.128,.817,.267],[s*1.128,.817,.587],.024)
    batch(upright)
  }
  for(let j=-5;j<=5;j++)f.board(top,lightOak,j*.268,2.441,0,.086,.136,1.822,.022)
  f.shadow(top,0,.014,0,3.03,1.97,.266)
  const suspended=group(base,'吊椅')
  for(const s of [-1,1]){
    f.board(suspended,light,s*.943,.538,0,.096,.34,.763)
    f.board(suspended,honey,s*.943,.716,0,.137,.063,.794,.019)
  }
  for(let i=-6;i<=6;i++)f.board(suspended,cream,i*.138,.683,-.372,.119,.578,.071,.014).rotation.x=-.089
  f.board(suspended,lightOak,0,.959,-.398,1.926,.084,.086)
  f.board(suspended,lightOak,0,.375,0,1.984,.083,.784)
  block(suspended,f.fabric(0x73a4b9),0,.429,.025,1.798,.103,.731,.05,3)
  block(suspended,f.plaid,-.61,.716,-.156,.491,.516,.217,.079,3).rotation.set(-.378,.173,.148)
  block(suspended,f.fabric(0xffdb9d),.646,.672,-.073,.439,.415,.239,.089,3).rotation.set(-.434,-.264,-.182)
  batch(top);batch(suspended)
  const lines=[]
  for(const s of [-1,1])for(const a of [-1,1]){
    const x=s*.943,z=a*.273
    const h=group(base,'吊索',x,2.24,z)
    const count=27
    for(let i=0;i<count;i++){
      const ring=oval(h,brass,0,-.053-i*.06262,0,.024,.0068,1.637,8)
      ring.rotation.y=i%2?Math.PI/2:0
    }
    for(const y of [-.022,-1.621])cyl(h,indigo,0,y,0,.033,.081)
    batch(h);lines.push(h)
  }
  const visible=[true,true,true]
  return (angle,eye,cam)=>{
    suspended.position.set(0,1.736*(1-cos(angle)),1.736*sin(angle))
    visible[2]=top.visible=!crosses(eye,cam,swing,0,2.393,0,3.23,1.145,2.461)
    for(const [i,o] of posts.entries()){
      visible[i]=o.visible=!crosses(eye,cam,swing,i?1.135:-1.135,1.264,0,.676,2.842,1.848)
    }
    for(const h of lines){
      h.rotation.x=-angle
      h.visible=!crosses(eye,cam,swing,h.position.x,1.336,h.position.z+.805*sin(angle),.513,1.946,.572)
    }
    return visible
  }
}

// 从海上回望时也能看见完整的木屋。墙洞和室内共用，窗内的床、窗帘与灯都是真实房间。
function exterior(g,f,lights){
  const frame=group(g,'向海的山墙')
  const y0=H+2.72
  const timber=0x996649,rim=0xffe8c5
  const z=-halfZ-.193
  const board=(c,x,y,d,w,h,t,r=.012)=>f.board(frame,c,x,y,d,w,h,t,r)
  for(const sign of [-1,1]){
    board(timber,sign*5.652,2.932,z,.22,5.919,.212)
    board(cream,gate.x+sign*1.889,1.438,z,.159,2.892,.184)
    board(cream,-2.441+sign*.767,1.77,z,.139,1.477,.127)
    board(rim,.54+sign*1.781,H+1.756,z,.143,1.529,.179)
    for(const [x,up] of [[-2.441+sign*1.084,false],[.54+sign*2.191,true]]){
      const row=up?H+1.728:1.77
      const w=up?.617:.424,h=up?1.46:1.342
      board(teal,x,row,z-.015,w,h,.076)
      for(let j=0;j<14;j++)board(0x54859a,x,row+((j+.5)/14-.5)*(h-.116),z-.065,w-.071,.052,.042,.006).rotation.x=.365
      for(const a of [-1,1])board(0x3b697f,x+a*(w/2-.026),row,z-.058,.063,h,.065,.009)
    }
    const lx=gate.x+sign*2.172
    board(timber,lx,1.711,z,.197,.39,.113)
    bar(frame,deep,[lx,1.87,z],[lx,1.87,z-.337],.031)
    lights.lantern(frame,lx,1.563,z-.267,1.118)
  }
  for(const [x,y,w,h] of [[-2.441,1.77,1.516,1.335],[.54,H+1.728,3.589,1.444]]){
    for(const sign of [-1,1])board(cream,x,y+sign*(h*.5+.036),z,w+.292,.127,sign<0?.352:.206)
    for(let j=-1;j<=1;j+=2)board(honey,x+j*w*.339,y-h*.5-.193,z-.02,.134,.31,.239)
  }
  board(timber,0,H,z,11.7,.243,.186)
  board(cream,0,H-.137,z-.016,11.771,.057,.173)
  board(light,gate.x,2.744,z,4.047,.148,.215)
  board(light,0,y0-.126,z,11.72,.183,.154)
  const roof=new Scenery(),clapboard=new Scenery()
  // 下层门廊和屋顶分别使用同样的错缝蓝瓦。
  const angle=Math.atan2(1.375,halfX)
  const colors=[0x33566c,0x446882,0x3e6581,0x34566f,0x4b738c,0x43657c]
  const r=rng(279)
  for(const sign of [-1,1]){
    const x0=sign*3.063,y=y0+1.375-3.063*Math.tan(angle)+.127
    board(teal,x0,y,0,6.381,.199,8.634).rotation.z=-sign*angle
    board(cream,x0,y-.059,-4.317,6.382,.173,.095).rotation.z=-sign*angle
    for(let i=0;i<22;i++){
      const x=(i+.5)*.284,h=y0+1.375-x*Math.tan(angle)+.236
      for(let j=0;j<19;j++){
        const start=-4.337+j*.462-(i%2)*.204
        roof.box(sign*x,h,start+.22,.305,.053,.453,colors[Math.floor(r()*6)],0,0,-sign*(angle+.078))
      }
    }
    for(const z0 of [-3.6,0,3.617])board(rim,sign*5.805,5.681,z0,.326,.16,.135).rotation.z=sign*.816
    board(timber,sign*5.822,5.81,0,.278,.207,8.316)
    const sx=sign*4.872
    board(cream,sx,2.944,z,.144,5.831,.123)
    board(timber,sign*3.422,6.278,z+.054,.066,.827,.314)
    board(rim,sign*2.05,6.094,z+.015,2.714,.098,.123).rotation.z=sign*.149
  }
  for(let j=0;j<22;j++)roof.rod([0,y0+1.623,-4.384+j*.396],[0,y0+1.623,-3.973+j*.396],.121,.116,teal,8)
  // 圆窗与阁楼的开孔相通。
  oval(frame,teal,0,6.553,z,.456,.067,1,52)
  oval(frame,lightOak,0,6.553,z-.071,.455,.059)
  for(const s of [-1,1])board(cream,0,6.553,z-.09,s<0?.062:.896,s<0?.896:.062,.053)
  // 木墙窄缝在远处也保留轻微的色差。
  for(let k=0;k<29;k++){
    const y=(k+.5)*.193
    const strips=[[-5.676,5.676]]
    for(const [x,lo,hi,w] of [[-2.441,1.056,2.49,.836],[gate.x,0,2.791,2.03],[.54,H+.952,H+2.46,1.861]]){
      if(y<lo||y>hi)continue
      const [left,right]=strips.pop()
      strips.push([left,x-w],[x+w,right])
    }
    for(const [lo,hi] of strips)clapboard.box((lo+hi)*.5,y,z+.016,hi-lo,.187,.019,k%3?0xf1e0c6:0xf8e4c7)
  }
  board(0xb87757,-3.912,6.667,1.75,.675,2.44,.633)
  for(let j=0;j<9;j++)board(0xe4ad8a,-3.912,6.16+j*.182,1.75,.683,.015,.644)
  board(0xa15942,-3.912,7.874,1.75,.78,.189,.774)
  board(teal,-3.912,8.004,1.75,.86,.093,.836)
  batch(frame)
  roof.finish(frame,'青瓦屋脊')
  clapboard.finish(frame,'奶油色挂板')
  const weather=cottage(frame)
  frame.traverse(o=>{if(o.isMesh)o.castShadow=false})
  return {house:frame,weather}
}

export function makeTerrace(scene,f){
  const land=group(scene,'庭院'),lights=lamps()
  lawn(land)
  woodwork(land,f,lights)
  const dinghy=mooredBoat(land,f,lights)
  const parasol=patio(land,f)
  const swingSeat=swingSet(land,f,lights)
  const {house,weather}=exterior(land,f,lights)
  const garden=grow(land,house,f,lights)
  land.traverse(o=>o.layers.enable(2))
  const eye=v()
  let dusk=false
  return {
    light(night){lights.lights(night);dusk=night},
    frame(camera,life,time,facade){
      dinghy(time)
      house.visible=!!facade
      const a=life?swingAt(life):0
      if(life)eye.set(life.x,life.y+.771,life.z)
      else eye.set(0,.761,0)
      if(a)eye.add(v(...swayPoint(a)))
      if(facade)weather(time,dusk,!crosses(eye,camera.position,gate,-gate.x,3.066,-.583,12.57,.736,1.044))
      parasol(eye,camera.position)
      garden(time,dusk,camera,life,swingSeat(a,eye,camera.position))
    }
  }
}
