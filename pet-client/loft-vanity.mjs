// 楼梯转角旁的梳妆台。镜子有木背、活动轴和双层铜口，台面上的小件都在前沿之内。
import {T, TAU, group, mat, block, mesh, bar, cyl, oval, spin, ball, canvasTexture, rng, tube} from './loft-forms.mjs'
import {brass, oak, honey, lightOak, darkWood, mist, enamel, cream, indigo} from './loft-finish.mjs'
import {star} from './loft-keepsakes.mjs'

const {sin,cos,PI}=Math
const ivory=0xffedce, blush=0xedaa97, ribbon=0x4476a3

// 反射相机沿镜面翻转，投影到镜上的点和主相机左右相反。把反射视锥
// 收到四个镜角，不把大部分纹理花在镜框之外。镜片穿过近截面时用全幅投影。
export function fitGlass(projection,localToView,halfW,halfH,out){
  const m=localToView.elements,p=projection.elements
  let x0=1,x1=-1,y0=1,y1=-1
  for(const a of [-halfW,halfW])for(const b of [-halfH,halfH]){
    const depth=-(m[2]*a+m[6]*b+m[14])
    if(depth<=.015)return out.copy(projection)
    const x=-(m[0]*a+m[4]*b+m[12])*p[0]/depth-p[8]
    const y=(m[1]*a+m[5]*b+m[13])*p[5]/depth-p[9]
    x0=Math.min(x,x0);x1=Math.max(x,x1)
    y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  x0=Math.max(-1,x0);y0=Math.max(-1,y0)
  x1=Math.min(1,x1);y1=Math.min(1,y1)
  if(x1<=x0||y1<=y0)return out.copy(projection)
  const w=Math.max(.04,(x1-x0)*.507),h=Math.max(.04,(y1-y0)*.507)
  return out.set(1/w,0,0,-(x1+x0)*.5/w, 0,1/h,0,-(y1+y0)*.5/h, 0,0,1,0, 0,0,0,1).multiply(projection)
}
const silverShader={
  ...T.Reflector.ReflectorShader,name:'PearlGlass',
  fragmentShader:`
    uniform sampler2D tDiffuse;
    varying vec4 vUv;
    void main(){
      vec3 c=texture2DProj(tDiffuse,vUv).rgb*vec3(.935,.949,.957);
      // 保留窗前受光的皮肤、白色围裙和发箍层次，不叠加第二次全屏高光。
      vec3 hi=max(c-.286,vec3(0.));
      c=min(c,vec3(.286))+.76*hi/(hi+.76);
      gl_FragColor=vec4(c+.003,1.);
      #include <colorspace_fragment>
    }`
}
export function silverGlass(geometry,w,h,width,height,bias){
  const glass=new T.Reflector(geometry,{shader:silverShader,textureWidth:width,textureHeight:height,clipBias:bias,multisample:2})
  const tex=glass.getRenderTarget().texture
  tex.generateMipmaps=true;tex.minFilter=new T.CanvasTexture().minFilter
  const render=glass.onBeforeRender,localToView=new T.Matrix4(),lens=new T.PerspectiveCamera()
  glass.onBeforeRender=function(renderer,scene,camera,...rest){
    if(!camera.isPerspectiveCamera)return render.call(this,renderer,scene,camera,...rest)
    localToView.multiplyMatrices(camera.matrixWorldInverse,this.matrixWorld)
    lens.matrixWorld.copy(camera.matrixWorld)
    lens.far=camera.far;lens.viewport=camera.viewport
    fitGlass(camera.projectionMatrix,localToView,w/2,h/2,lens.projectionMatrix)
    render.call(this,renderer,scene,lens,...rest)
  }
  return glass
}

function lookingGlass(vanity){
  const stand=group(vanity,'珍珠镜',-.392,.848,.209)
  stand.rotation.y=.108
  spin(stand,oak,0,0,0,[[.001,.001],[.131,.002],[.135,.013],[.124,.026],[.108,.029],[.097,.024],[.028,.024],[.018,.036],[.001,.036]],32)
  oval(stand,brass,0,.025,0,.123,.004,1,44).rotation.x=PI/2
  spin(stand,brass,0,0,0,[[.049,.03],[.048,.039],[.03,.046],[.02,.091]],24)
  tube(stand,brass,[[-.229,.303,0],[-.22,.17,0],[-.149,.089,0],[0,.067,0],[.149,.089,0],[.22,.17,0],[.229,.303,0]],.01,36,8)
  const pivot=group(stand,'镜轴',0,.307,0)
  pivot.rotation.x=-.191
  for(const s of [-1,1]){
    ball(stand,brass,s*.23,.306,0,.022,.022,.022)
    ball(stand,ivory,s*.23,.306,.017,.013,.013,.009)
    bar(stand,darkWood,[s*.189,.306,0],[s*.227,.306,0],.012)
  }
  const disk=cyl(pivot,honey,0,0,-.01,.2,.029,.2,60)
  disk.scale.z=1.17;disk.rotation.x=PI/2
  oval(pivot,darkWood,0,0,-.004,.197,.009,1.17,60)
  oval(pivot,brass,0,0,.006,.194,.009,1.17,60)
  oval(pivot,ivory,0,0,.012,.186,.0037,1.17,60)
  const pane=canvasTexture(192,256,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(15,0,w*.82,h)
    ;['#6e8eb7','#c0deea','#faf3d7','#c19074','#eeb783'].forEach((c,i)=>grad.addColorStop(i/4,c))
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#fffef65e'
    ctx.rotate(.491)
    for(const [x,a] of [[128,27],[169,5],[68,6]])ctx.fillRect(x,-160,a,h*2)
  })
  const diskGeo=()=>new T.CircleGeometry(.182,58).scale(1,1.17,1)
  mesh(pivot,diskGeo(),mat(0xfffaf7,{map:pane,emissive:0x3b4a58}),0,0,.006).castShadow=false
  const glass=silverGlass(diskGeo(),.364,.426,312,360,.00087)
  glass.name='梳妆小镜'
  glass.userData.separate=true;glass.visible=false
  glass.position.z=.009
  // 只取室内与天空，和地板反射沿用同一层，镜子之间不反复绘制。
  glass.camera.layers.set(3)
  pivot.add(glass)
  for(let i=-7;i<=7;i++){
    const a=i*.119
    ball(pivot,i%3===0?ivory:brass,.196*sin(a),.232*cos(a),.013,.009,.009,.008,8)
  }
  star(pivot,brass,0,.236,.022,.036,4)
  ball(pivot,cream,0,.236,.032,.009)
}

function brushPot(vanity){
  const cup=group(vanity,'化妆刷',.528,.851,.132)
  spin(cup,enamel,0,0,0,[[.004,0],[.072,0],[.077,.013],[.082,.131],[.087,.139],[.085,.146],[.076,.146],[.066,.023],[0,.021]],24)
  for(const y of [.016,.138])oval(cup,brass,0,y,0,.077+y*.061,.004).rotation.x=PI/2
  for(let i=0;i<5;i++)star(cup,ivory,Math.sin(i-2)*.08,.064+.027*(i%2),Math.cos(i-2)*.081,.014,4).rotation.y=i-2
  const rand=rng(603)
  for(let j=0;j<6;j++){
    const a=j*TAU/6
    const h=.128+rand()*.069
    const brush=group(cup,'刷毛',sin(a)*.044,.082,cos(a)*.044)
    brush.rotation.set(cos(a)*.29,0,-sin(a)*.265)
    cyl(brush,j%2?ivory:blush,0,h/2,0,.012,h,.008)
    spin(brush,brass,0,h,0,[[.013,-.027],[.014,-.021],[.014,.013],[.017,.017],[.017,.035]],14)
    spin(brush,0x734c43,0,h,0,[[.017,.031],[.021,.05],[.026,.061]],14)
    spin(brush,j%2?0xefb89a:0xfbd9b4,0,h,0,[[.026,.06],[.026,.066],[.021,.079],[.01,.086],[0,.088]],14)
  }
}

function dresserTray(vanity){
  const tray=group(vanity,'香水与首饰',.115,.849,.158)
  block(tray,ivory,0,.008,0,.562,.018,.337,.008)
  for(const s of [-1,1]){
    block(tray,brass,s*.276,.021,0,.011,.022,.339,.004)
    block(tray,brass,0,.021,s*.164,.553,.022,.012,.004)
  }
  for(const [x,h,r,c] of [[-.148,.128,.073,blush],[.013,.183,.063,mist],[.158,.093,.068,0xc3accc]]){
    const o=group(tray,'香氛',x,.017,-.057)
    spin(o,ivory,0,0,0,[[.7*r,0],[r,.008],[.961*r,.027],[0,.027]],20)
    spin(o,c,0,0,0,[[.943*r,.017],[r,.03],[r,h*.83],[.866*r,h*.94],[.42*r,h]],24)
    cyl(o,brass,0,h+.014,0,.027,.031,.027,14)
    ball(o,ivory,0,h+.04,0,.028,.024,.027,12)
    block(o,cream,0,h*.536,r,.069,.044,.003,.001)
    star(o,brass,0,h*.536,r+.003,.015,4)
  }
  const box=group(tray,'贝壳粉盒',.107,.019,.076)
  cyl(box,brass,0,.016,0,.07,.032,.063,32)
  cyl(box,0xf4a28f,0,.034,0,.063,.008,.062,32)
  for(let i=0;i<23;i++){
    const a=i*TAU/23
    ball(tray,i%8?cream:brass,-.111+cos(a)*.092,.03,.081+sin(a)*.052,.011,.011,.011,8)
  }
  star(tray,ribbon,-.115,.042,.112,.023).rotation.x=-PI/2
  oval(tray,brass,-.115,.041,.131,.0065,.002).rotation.y=PI/2
  ball(tray,brass,-.115,.046,.112,.005,.003,.005)
}

export function vanityDetails(vanity,f){
  const {board}=f
  lookingGlass(vanity);dresserTray(vanity);brushPot(vanity)
  // 两只小抽屉和上层的布面旅行箱。
  board(vanity,oak,0,.699,.02,1.421,.138,.588,.014)
  for(const s of [-1,1]){
    board(vanity,lightOak,s*.344,.698,.321,.665,.12,.039,.012)
    bar(vanity,darkWood,[s*.344,.699,.34],[s*.344,.699,.371],.013)
    ball(vanity,brass,s*.344,.699,.371,.033,.023,.02)
    board(vanity,honey,.304+s*.201,2.244,-.144,.041,.263,.348,.009)
    block(vanity,brass,.304+s*.201,2.25,.034,.058,.041,.009,.004)
    board(vanity,lightOak,s*.749,.066,0,.122,.082,.652,.009)
    for(const y of [1.25,1.665,2.06])block(vanity,brass,s*.754,y,.045,.061,.027,.011,.004)
  }
  board(vanity,lightOak,.304,2.384,-.144,.608,.038,.358,.009)
  board(vanity,honey,.304,2.251,-.144,.602,.026,.348,.009)
  block(vanity,brass,.304,2.252,.04,.11,.076,.017,.006)
  block(vanity,cream,.304,2.252,.054,.092,.052,.009,.004)
  // 绗缝软凳。包边、压线和铜脚帽在近距离也有轮廓。
  board(vanity,oak,0,.403,1.014,.533,.05,.533,.024)
  block(vanity,f.fabric(0x7794bb),0,.481,1.014,.586,.147,.569,.072,4)
  for(const s of [-1,1])for(const k of [-1,1]){
    ball(vanity,0x557291,s*.092,.557,1.014+k*.088,.016,.005,.016)
    cyl(vanity,brass,s*.217,.027,1.014+.208*k,.033,.054,.032,12)
  }
  const cord=Array.from({length:48},(_,i)=>{
    const u=TAU*i/48,r=.979/Math.pow(Math.abs(sin(u))**6+Math.abs(cos(u))**6,1/6)
    return [.299*r*sin(u),.488,1.014+.291*r*cos(u)]
  })
  tube(vanity,ivory,cord,.005,72,6,true)
}
