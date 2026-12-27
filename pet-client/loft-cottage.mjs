// 迎海门廊。窗台与室内的窗洞对齐，外侧看得到真正的灯、书架和窗帘。
import { T, mat, mesh, rng, group, batch, ball, cyl, bar, block, oval } from './loft-forms.mjs'
import { halfX, halfZ, H } from './loft-layout.mjs'
import { Scenery, blend } from './loft-scenery.mjs'
import { star } from './loft-keepsakes.mjs'
import { Sprigs } from './loft-bloom.mjs'
const teal=0x365e73,denim=0x315470,rim=0xffedcd,wood=0x995c3b,brass=0xe3a554
const {sin,cos,PI}=Math

// 侧墙的轴线向着屋外。所有挂板都绕开窗洞，板口带有一小段下沿阴影。
const left=[{z:1.74,y:2.067,w:1.65,h:1.466},{z:-.014,y:H+1.695,w:1.673,h:1.403}]
const right=[{z:1.84,y:1.88,w:1.576,h:1.42}]
function sideWall(boards,greens,r,sign){
  const windows=sign<0?left:right
  const X=halfX+.182,near=X+.065
  const box=(a,y,z,d,h,w,c,angle=0)=>boards.box(a*sign,y,z,d,h,w,c,0,0,angle)
  for(let j=0;j<30;j++){
    const y=(j+.5)*.193
    const gap=windows.find(w=>Math.abs(y-w.y)<w.h/2+.094)
    const color=blend(0xe3cab0,0xffebd0,r()*.56+.18)
    const plank=(start,end)=>{
      box(X,y,(start+end)/2,.032,.194,end-start,color)
      box(X+.011,y+.086,(start+end)/2,.014,.024,end-start,0xd6bd9e)
    }
    if(gap){
      plank(-halfZ,gap.z-.5*gap.w)
      plank(gap.z+.5*gap.w,halfZ)
    }else plank(-halfZ,halfZ)
  }
  for(let row=0;row<3;row++){
    let start=-halfZ
    while(start<halfZ){
      const end=Math.min(halfZ,start+.286+.584*r())
      box(near,.082+row*.169,(start+end)/2,.12,.163,Math.max(.012,end-start-.009),blend(0x957d6e,0xe9ceb1,r()))
      start=end
    }
  }
  box(near,.545,0,.182,.098,halfZ*2,0xd7b28b)
  box(near,H,0,.158,.221,halfZ*2,wood)
  box(near,H-.112,0,.196,.064,halfZ*2,rim)
  for(const d of [-1,1]){
    box(X,d===1?2.938:2.88,d*3.885,.193,5.82,.273,wood)
    box(near,2.938,d*3.651,.124,5.82,.082,rim)
  }
  // 真正有厚度的白漆窗框、百叶、铜绊和种花的凹槽。
  for(const {z,y,w,h} of windows){
    const under=y-.5*h-.225
    for(const dir of [-1,1]){
      box(near,y,z+dir*(.5*w+.042),.141,h+.244,.118,rim)
      box(near,y+dir*(h/2+.051),z,.242,.146,w+.365,rim)
      const k=z+dir*(w*.5+.426)
      box(near,y,k,.113,h+.17,.492,teal)
      for(let i=0;i<14;i++)box(X+.149,y+(i-6.5)*.092,k,.047,.051,.415,0x588897,sign*.315)
      for(const d of [-1,1]){
        box(X+.154,y,k+d*.226,.047,h+.19,.055,denim)
        box(X+.188,y+d*(.5*h-.104),k-.099*dir,.047,.062,.317,0x52443d)
      }
    }
    box(near+.046,under,z,.291,.23,w+.042,0xaa6a43)
    box(near+.046,under+.102,z,.344,.043,w+.073,0xe8b47a)
    for(let k=0;k<14;k++){
      const v=z+((k+.5)/14-.5)*w,y0=under+.205+.109*r(),x0=near+.154
      greens.mound(sign*x0,y0,v,.153,.123,.158,0x2c5d35,6,4,r(),.1,0x98b657)
      for(let i=0;i<4;i++){
        const pos=sign*(x0+r()*.093),high=y0+r()*.123
        greens.mound(pos,high,v+(r()-.5)*.097,.066,.068,.073,k%3?0xea806b:0xf2c47e,6,3,r(),.277,k%3?0xffc1b3:0xfff8dd)
      }
    }
  }
  // 顺藤架爬上二楼的白蔷薇。
  const anchor=-2.327,width=1.254
  for(const a of [-1,1]){
    box(near,2.215,anchor+a*width/2,.115,3.288,.076,0x956146)
    for(let j=-2;j<=5;j++){
      const a0=Math.max(.64,.64+.512*j),a1=Math.min(3.854,.64+.512*j+width)
      const z0=anchor+a*(a0-.64-.512*j-width/2),z1=z0+a*(a1-a0)
      boards.rod([near*sign,a0,z0],[near*sign,a1,z1],.023,.023,0xb78154,5)
    }
  }
  for(let j=0;j<5;j++){
    let old=[sign*(near+.096),.036,anchor]
    for(let n=0;n<25;n++){
      const y=.21+n*.163+sin(j)*.141,z=anchor+.51*sin(n*.349+j)+.171*cos(n*.421-j)
      const x0=sign*(near+.076+.095*r())
      boards.rod(old,[x0,y,z],.024,.021,0x66482c,5)
      old=[x0,y,z]
      for(let i=0;i<11;i++){
        const twist=(r()-.5)*1.193
        const a=(sign<0?PI:0)+1.315*(i%2?1:-1)+twist
        const leafColor=blend(0x255c35,0xa7bc4e,.093+r()*.694)
        greens.leaf(x0,y+.086*r(),z,a,.158+.155*r(),.05+.064*r(),r()*.286-.139,leafColor,1.11,0x9ebd56,.279,twist)
      }
      if(r()>.711){
        const c=[0xdf786d,0xffc2a9,0xfff5df]
        greens.rosette(x0+sign*.131,y+.054,z,.089+r()*.033,c,21)
      }
    }
  }
}

function awning(s,r){
  const xRoof=5.926
  // 灰蓝色鱼鳞檐。压边和瓦唇分别保留一道亮边和阴影。
  const d=.773,cols=46,w=2*xRoof/cols
  const y=3.139,z=-4.436
  s.box(0,y-.014,z,2*xRoof,.123,d+.076,denim,0,-.334)
  s.box(0,2.981,-4.811,2*xRoof+.086,.101,.11,rim)
  s.box(0,2.925,-4.786,2*xRoof+.023,.061,.107,wood)
  for(let i=0;i<cols;i++)for(let k=0;k<4;k++){
    const x=-xRoof+(i+.5)*w
    const c=blend(0x2e5067,0x557f90,r())
    const z0=z+.278-k*.181
    const y0=y+.168-k*.064
    s.box(x,y0,z0,w-.003,.041,.231,c,0,-.267)
    s.rod([x,y0-.012,z0-.099],[x,y0-.068,z0-.084],w*.503,w*.499,c,12)
  }
  for(const x of [-5.586,-3.796,-.68,3.549,5.586]){
    s.box(x,2.799,-4.165,.126,.473,.141,wood)
    s.box(x,2.873,-4.42,.143,.128,.694,rim)
    s.rod([x,2.567,-4.16],[x,2.856,-4.62],.068,.061,wood,8)
  }
  // 在挂板上画出檐底逐行变淡的暖灰阴影，不增加室内的平行光投影开销。
  for(let i=0;i<7;i++)s.box(0,2.981-i*.033,-4.043,11.483,.034,.023,blend(0x9a694b,0xf1ddbd,i/6))
  for(const sign of [-1,1]){
    for(let j=0;j<12;j++){
      const k=-3.735+.677*j
      s.box(sign*5.965,5.722,k,.442,.156,.149,wood,0,0,-sign*.229)
      s.rod([sign*5.84,5.422,k],[sign*6.113,5.672,k],.058,.058,0xd8a679,6)
    }
    s.box(sign*6.187,5.796,0,.144,.128,8.685,rim)
    s.rod([sign*6.24,5.827,-4.393],[sign*6.24,5.827,4.393],.087,.087,teal,9)
    s.rod([sign*5.959,5.599,3.679],[sign*6.237,5.82,3.679],.054,.067,teal)
    s.tower(sign*5.96,.197,3.679,.061,.061,5.419,teal)
    for(let j=0;j<6;j++)s.tower(sign*5.96,.438+.958*j,3.679,.075,.075,.063,brass)
  }
}

// 黄铜小鲸风向标与门边搪瓷信箱用同一条手绘轮廓。
function whaleSign(g,x,y,z,size,ink,white,eye){
  const path=new T.Shape()
  path.moveTo(-.461,.119)
  path.bezierCurveTo(-.354,.295,-.101,.278,.048,.139)
  path.bezierCurveTo(.194,.013,.297,.019,.336,.156)
  path.bezierCurveTo(.258,.177,.229,.238,.241,.314)
  path.bezierCurveTo(.323,.3,.361,.259,.375,.219)
  path.bezierCurveTo(.409,.285,.471,.273,.547,.268)
  path.bezierCurveTo(.502,.167,.431,.135,.39,.142)
  path.bezierCurveTo(.351,-.141,.057,-.182,-.164,-.159)
  path.bezierCurveTo(-.459,-.134,-.543,-.016,-.461,.119)
  const face=mesh(g,new T.ExtrudeGeometry(path,{depth:.043,bevelThickness:.01,bevelSize:.008,bevelSegments:2}),ink,x,y,z)
  face.scale.setScalar(size)
  for(const k of [-1,1]){
    const plane=z+size*(.021+k*.037)
    ball(g,eye,x-size*.339,y+.078*size,plane,.019*size,.023*size,.009*size,9)
    ball(g,white,x-.082*size,y-.018*size,plane,.096*size,.034*size,.016*size,10).rotation.z=-.49
  }
  for(const k of [-1,0,1]){
    const mid=x-.198*size
    bar(g,ink,[mid,y+.231*size,z],[mid+k*.067*size,y+.313*size,z],size*.009)
    ball(g,white,mid+size*.104*k,y+size*(k?.345:.411),z,.021*size,.041*size,.028*size,7).rotation.z=-k*.626
  }
}
function vane(g){
  const base=group(g,'屋脊上的黄铜小鲸',0,7.555,-2.954)
  cyl(base,denim,0,.052,0,.096,.144,.171,12)
  cyl(base,denim,0,.355,0,.032,.741,.042,10)
  ball(base,brass,0,.174,0,.078,.082,.078,10)
  for(const d of [0,Math.PI*.5]){
    const x=.342*cos(d),z=.342*sin(d)
    bar(base,brass,[-x,.297,-z],[x,.297,z],.015)
    for(const a of [-1,1])ball(base,brass,x*a,.297,z*a,.03,.031,.03,7)
  }
  const sign=group(base,'海风')
  whaleSign(sign,0,.795,0,1.013,0xb77534,0xffd278,denim)
  bar(sign,brass,[-.742,.489,0],[.722,.489,0],.022)
  bar(sign,brass,[-.747,.489,0],[-.511,.489,0],.004,.113)
  for(const k of [-1,1])for(const x of [.489,.592,.69])bar(sign,brass,[x,.489,0],[x+.071,.489+k*.078,0],.028,.03)
  sign.userData.moving=true
  batch(sign);batch(base)
  return t=>{sign.rotation.y=-2.671+.301*sin(t*.456)+.077*cos(t*1.795)}
}

function mailbox(g){
  const letter=group(g,'鲸鱼信箱',-.962,1.046,-4.213)
  letter.rotation.y=PI
  block(letter,teal,0,0,0,.452,.471,.191,.036)
  block(letter,denim,0,.231,0,.51,.073,.281,.017).rotation.x=.264
  block(letter,0xe8a651,0,.122,.095,.349,.064,.022,.01)
  block(letter,0x332735,0,.121,.109,.299,.034,.016,.007)
  whaleSign(letter,0,-.033,.108,.247,rim,0x8ec1ca,teal)
  block(letter,brass,0,-.169,.096,.171,.037,.027,.01)
  for(const a of [-1,1])ball(letter,brass,a*.19,-.002,.097,.008,.008,.012,8)
  batch(letter)
}

// 暖色漏光平面只画在玻璃内侧，窗框、花盆和布帘仍可以遮挡它。
function evening(g){
  const pane=new Scenery()
  function glass(x,y,z,w,h,turn){
    const nx=sin(turn),nz=cos(turn)
    const k=pane.p.length/3
    for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){
      const d=(u-.5)*w
      pane.vertex(x+d*nz,y+(t-.5)*h,z-d*nx,nx,0,nz,0xffffff,1,u,t)
    }
    pane.i.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(const sign of [-1,1]){
    for(const {z,y,w,h} of (sign===-1?left:right))glass((halfX+.115)*sign,y,z,w,h,sign*PI/2)
  }
  glass(.54,H+1.728,-3.972,3.49,1.444,PI)
  glass(-2.441,1.77,-3.972,1.45,1.335,PI)
  for(const y of [1.791,H+1.791])glass(0,y,3.972,3.544,1.329,0)
  const glow=pane.finish(g,'窗内的灯光',new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      void main(){
        float shine=1.-smoothstep(.07,.8,length(st-vec2(.431,.573)));
        vec3 tint=mix(vec3(.64,.225,.036),vec3(1.,.633,.205),st.y*.65+.25*shine);
        gl_FragColor=vec4(tint,.161+.312*shine);
        #include <colorspace_fragment>
      }`
  }))
  glow.renderOrder=5
  return glow
}

function windRose(frame){
  const dial=group(frame,'蓝珐琅风玫瑰',-3.821,4.621,-4.101)
  dial.rotation.y=PI
  for(const [r,z,c] of [[.533,-.004,wood],[.481,.043,teal],[.363,.055,0x1e4359]]){
    cyl(dial,c,0,0,z,r,.054,r,48).rotation.x=PI/2
    oval(dial,brass,0,0,z+.031,r-.023,.012,1,50)
  }
  for(let k=0;k<16;k++){
    const a=k*PI/8,x=.397*sin(a),y=.397*cos(a)
    if(k%2)ball(dial,brass,x,y,.069,.016,.016,.013,8)
    else block(dial,rim,x,y,.074,.016,.053,.017).rotation.z=-a
  }
  star(dial,0x79bcca,0,0,.101,.301,4).rotation.z=PI/4
  star(dial,0xffdf96,0,0,.161,.364,4)
  ball(dial,brass,0,0,.234,.069,.069,.042,12)
  ball(dial,denim,0,0,.269,.031,.031,.015,10)
  batch(dial)
}

export function cottage(frame){
  const s=new Scenery(),garden=new Sprigs(rng(1537)),eaves=new Scenery(),r=rng(18053)
  for(const sign of [-1,1])sideWall(s,garden,r,sign)
  awning(eaves,r)
  for(const sign of [-1,1]){
    // 三角山墙的斜撑和铆钉。
    s.rod([sign*4.772,5.739,-4.144],[sign*5.648,5.132,-4.144],.073,.064,wood,8)
    s.rod([sign*.641,6.731,-4.115],[sign*3.413,6.269,-4.115],.037,.035,wood,8)
    for(const x of [3.439,4.914,5.643])s.mound(sign*x,5.812,-4.172,.042,.042,.031,brass,8,4)
    star(frame,brass,sign*1.298,6.463,-4.151,.156,4)
  }
  s.finish(frame,'百叶和爬藤架')
  const lip=eaves.finish(frame,'门廊雨檐')
  garden.finish(frame,'侧墙的白蔷薇',mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  mailbox(frame);windRose(frame)
  const wind=vane(frame),glow=evening(frame)
  return (time,dusk,awning)=>{wind(time);glow.visible=dusk;lip.visible=awning}
}
