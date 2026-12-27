// 木柜上的海水缸。体色分区、鱼鳍和游动路径由几何生成，转身时两侧都能看到。
// 主鱼的朝向沿游动曲线的切线，眼神与体态和它用同一个时钟。
import { T,TAU,v,group,mesh,block,cyl,mat,smooth,rng,batch } from './loft-forms.mjs'
import { H,aquarium } from './loft-layout.mjs'
import { Scenery,blend } from './loft-scenery.mjs'
import { honey,lightOak,oak,darkWood,brass,indigo } from './loft-finish.mjs'
import { basket } from './loft-keepsakes.mjs'
import { crosses } from './loft-sight.mjs'
const {cos,sin,sqrt,hypot,atan2,pow,abs}=Math

// 轨迹分层，避开石拱、玻璃和悬在头顶的水面。距离单位与屋内相同。
const pools=[
  // 相位，游速，半长轴，层高，水深中心，起伏，转弯半径，体长倍率，种类
  [0,.491,.69,1.273,.035,.048,.154,.953,0],
  [2.61,.349,.747,1.538,.119,.021,.103,.558,1],
  [2.07,.349,.684,1.545,-.113,.028,.127,.493,1],
  [1.196,.349,.669,1.442,-.038,.011,.112,.491,1],
  [2.9,.519,.734,1.046,.138,.026,.115,.563,2],
  [3.479,.519,.614,1.086,-.036,.022,.11,.425,2],
  [3.141,.491,.649,1.269,-.091,.035,.145,.626,3]
]
export function finPath(t,i=0){
  const [offset,speed,a,h,z0,b,d]=pools[i]
  const r=offset+t*speed,tilt=r*2+i
  return {x:a*sin(r),y:h+b*sin(tilt),z:z0+d*cos(r),
    yaw:atan2(d*sin(r),a*cos(r)),roll:atan2(2*b*cos(tilt),hypot(a*cos(r),d*sin(r)))*.442}
}
export function fishGaze(extra,age,t){
  const fish=finPath(t-.149)
  const reach=aquarium.x-4.174-fish.z
  const yaw=-atan2(fish.x+aquarium.z-2.273,reach)
  const w=age%15.3
  extra.look=.591*yaw*extra.hold
  extra.pitch=-atan2(fish.y-.907,hypot(reach,fish.x))*.696*extra.hold
  extra.eyes=yaw*3.31*extra.hold
  if(!extra.greet&&w>8.36&&w<10.63){
    extra.greeting=.91*smooth((w-8.36)/.37)*smooth((10.63-w)/.424)*extra.hold
    extra.waveTime=w-8.36
  }
}
const lightVertex=`
  varying vec3 dye;
  varying vec3 p;
  varying vec3 N;
  varying vec3 V;
  uniform float clock;
  uniform float lag;
  void main(){
    vec3 loc=position;
    #if KIND==1
      float back=smoothstep(.0,.30,.12-loc.x);
      loc.z+=back*back*(.06*sin(clock*6.4+lag+loc.x*13.)+.022*sin(clock*3.1+lag+loc.y*9.));
      loc.y+=back*.008*sin(clock*4.+loc.x*16.);
    #elif KIND==2
      float top=smoothstep(.82,1.54,loc.y);
      loc.x+=top*(.043*sin(clock*1.4+loc.y*4.+loc.z*5.)+.021*sin(clock*.75+loc.x*4.));
      loc.z+=top*.016*sin(clock*1.1+loc.x*6.+loc.y*4.);
    #elif KIND==3
      float phase=fract(uv.x+clock*uv.y);
      loc.y+=phase*.836;
      loc.x+=.016*sin(phase*16.+uv.x*49.);
    #endif
    dye=color;
    p=loc;
    vec4 world=modelMatrix*vec4(loc,1.);
    N=normalize(mat3(modelMatrix)*normal);
    V=cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const caustic=`
  float lace(vec2 st){
    vec2 q=st*vec2(8.1,10.1);
    q+=.59*vec2(sin(q.y*1.3+clock*.846),cos(q.x*1.54-clock*.68));
    float v=sin(1.57*q.x+q.y*.6-clock*.67)+sin(q.y*1.92+clock*.79)*.96+sin(1.34*(q.x-q.y)+clock*.36)*.57;
    return pow(clamp(1.-abs(v)*.565,0.,1.),7.);
  }`
function lightPaint(clock,kind,lag=0){
  return new T.ShaderMaterial({
    defines:{KIND:kind},vertexColors:true,side:T.DoubleSide,
    transparent:kind===3,depthWrite:kind!==3,
    uniforms:{clock,lag:{value:lag}},
    vertexShader:lightVertex,
    fragmentShader:`
      varying vec3 dye;
      varying vec3 p;
      varying vec3 N;
      varying vec3 V;
      uniform float clock;
      ${caustic}
      void main(){
        vec3 eye=normalize(V),n=normalize(N)*(gl_FrontFacing?1.:-1.);
        float rim=1.-max(dot(eye,n),0.);
        float diffuse=clamp(dot(n,normalize(vec3(-.38,.88,.16))),0.,1.);
        vec3 col=dye*(.83+.38*diffuse);
        float alpha=1.;
        #if KIND==3
          col=mix(vec3(.275,.81,1.),vec3(1.),smoothstep(.26,.86,rim)+diffuse*.32);
          alpha=(.064+.84*pow(rim,1.56)+.41*pow(diffuse,8.))*smoothstep(.849,.952,p.y)*(1.-smoothstep(1.584,1.674,p.y));
        #elif KIND==1
          col+=.139*pow(rim,3.)*vec3(.79,1.,1.);
        #else
          float glow=lace(p.xz+p.y*vec2(.23,.77))*.23*diffuse;
          col=col*(.81+.185*p.y)+glow*vec3(.72,1.,1.)+.049*pow(rim,3.)*vec3(.52,.83,1.);
          col=mix(col,vec3(.026,.31,.46),smoothstep(-.26,.296,-p.z)*.259);
        #endif
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  })
}
function swimmer(g,i,clock){
  const school=new Scenery()
  const [size,kind]=pools[i].slice(7)
  const [base,tip,belly]=[
    [0xff7328,0xffc46a,0xfff1c2],[0x387ddf,0xffd559,0x8de9ff],
    [0xff652f,0xffaf55,0xffd7ae],[0x693685,0xff86b6,0xffd0cf]
  ][kind]
  const thin=kind===1
  const height=thin?.046:.076
  const n=kind?32:54,count=kind?38:64
  // 梭形身体，头圆尾窄。条纹按身体截面分色，鱼鳍另做放射状细褶。
  for(let j=0;j<=count;j++){
    const t=j/count,r=sin(Math.PI*t),x=-.145+.279*(1-cos(Math.PI*t))*.5
    const amp=r*(.88-.254*cos(Math.PI*t))+.14*(1-t)**3
    for(let k=0;k<n;k++){
      const a=TAU*k/n,wy=cos(a),wz=sin(a)
      let dye=blend(base,belly,smooth((-wy+.136)*1.33))
      if(!kind){
        const u=t-.047*wy-.012*cos(4*a)
        dye=blend(dye,0xfffaee,.98*smooth((u-.557)/.044)*smooth((.747-u)/.038))
      }
      if(kind===2&&(t>.574&&t<.704||t>.311&&t<.372))dye=blend(dye,0xfffaee,.98)
      if(thin&&abs(wy)<.144&&t>.214&&t<.85)dye=blend(dye,0x53f7ff,.879)
      if(kind===3&&wy>.44)dye=blend(dye,tip,.86)
      const normal=v(-cos(Math.PI*t)*.51,wy*r,wz*r*1.658).normalize()
      const l=school.vertex(x,height*wy*amp,.05*wz*amp,...normal.toArray(),dye)
      if(!j)continue
      const e=n*j+(k+1)%n
      school.i.push(l-n,e-n,l,l,e-n,e)
    }
  }
  const eyeX=.078,eyeY=.014,eyeZ=.0447
  for(const s of [-1,1]){
    school.mound(eyeX,eyeY,s*eyeZ,.018,.018,.008,belly,12,7)
    school.mound(eyeX+.003,eyeY,s*(eyeZ+.004),.014,.015,.009,0x142335,12,7)
    school.mound(eyeX+.006,eyeY+.005,s*(eyeZ+.012),.0046,.0048,.0034,0xffffff,9,5)
    school.mound(.045,-.012,s*.047,.038,.012,.009,tip,16,7,s*.19,0,belly)
  }
  function fan(rays,cuts,fn){
    for(let j=0;j<=rays;j++)for(let a=0;a<=cuts;a++){
      const t=a/cuts,w=j/rays
      const at=fn(w*2-1,t)
      const l=school.vertex(...at,0,0,1,blend(tip,t>.828?belly:base,1-t+.275),.91+.096*cos(9*w*Math.PI))
      if(a&&j)school.i.push(l-cuts-2,l-1,l,l-cuts-2,l,l-cuts-1)
    }
  }
  fan(24,10,(s,t)=>[-.132-t*(.071+.061*abs(s)),(.011+.087*t)*s+.012*t,.021*t*cos(s*5)])
  fan(14,7,(s,t)=>[-.014+.069*s-.057*t,.038+(1-.621*s*s)*.083*t,.008*t*sin(s*6)])
  fan(10,5,(s,t)=>[-.067+.047*s-.032*t,-.03-(1-.781*s*s)*.061*t,.006*t*cos(s*6)])
  const o=school.finish(g,'海水鱼 '+i,lightPaint(clock,1,i*2.39))
  o.scale.setScalar(size)
  o.frustumCulled=false
  return t=>{
    const p=finPath(t,i)
    o.position.set(p.x,p.y,p.z)
    o.rotation.set(0,p.yaw,p.roll,'YZX')
  }
}
// 海床、水草和气泡各一次绘制，鱼鳍轻摆，气泡用同一条竖直流线循环上升。
function seabed(root,clock){
  const gravel=new Scenery(),kelp=new Scenery(),air=new Scenery(),rand=rng(2038)
  const sand=(x,z)=>.753+.044*sin(4.073*x+.463)+cos(x*6+z*9)*.016-.04*z
  const nx=60,nz=19
  for(let i=0;i<=nz;i++)for(let j=0;j<=nx;j++){
    const x=(j/nx-.5)*2.084,z=(i/nz-.5)*.665
    const a=gravel.vertex(x,sand(x,z),z,-.18*cos(4.073*x+.463),1,.045,blend(0xe4b986,0xffedd0,rand()))
    if(i&&j)gravel.i.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1)
  }
  gravel.box(0,.677,0,2.077,.022,.657,0xdfb07a)
  for(const s of [-1,1]){
    for(let i=0;i<nx;i++){
      const x=(i/nx-.5)*2.084,b=x+2.084/nx,z=.332*s
      gravel.quad([x,.662,z],[b,.662,z],[b,sand(b,z),z],[x,sand(x,z),z],0xedc99c)
    }
    for(let i=0;i<nz;i++){
      const z=(i/nz-.5)*.665,b=z+.665/nz,x=1.042*s
      gravel.quad([x,.662,z],[x,.662,b],[x,sand(x,b),b],[x,sand(x,z),z],0xebbd95)
    }
  }
  for(let j=0;j<126;j++){
    const x=.979-rand()*1.958,z=rand()*.585-.29,r=.009+.041*rand()**3
    const c=[0xb89283,0xffe6bf,0xd0887a,0x8edad3,0x6f9bab][j%5]
    gravel.mound(x,sand(x,z),z,r*1.377,r*.564,r*.857,c,7,4,rand()*3,.158,blend(c,0xffe4bc,.38))
  }
  // 低矮的珊瑚礁。中间留出一条通道，让前景鱼群通过。
  for(const [x,z,r,h] of [[-.74,-.173,.196,.196],[-.561,-.102,.145,.108],[.62,-.134,.206,.171],[.852,-.134,.143,.157],[.522,.034,.134,.079],[-.126,-.25,.189,.171]]){
    const y=sand(x,z)
    gravel.mound(x,y,z,r,h,.113,0x2f5079,14,9,x,.149,0x72a2b8)
    for(let j=0;j<14;j++){
      const k=TAU*rand(),d=.603+rand()*.322
      const a=x+cos(k)*r*d,c=z+sin(k)*.126*d,b=y+h*sqrt(1-d*d)
      gravel.mound(a,b,c,.042,.03,.036,j%3?0x1c9997:0x45ccac,8,4,0,.18,0x8ccf7e)
    }
  }
  function coral(a,b,r,alpha,s,depth,tone){
    const dx=sin(alpha)*s,dy=cos(alpha)*s,dz=.049*sin(rand()*TAU)
    const p=[a[0]+dx,a[1]+dy,a[2]+dz]
    const c=blend(b,tone,(4-depth)*.224)
    gravel.rod(a,p,r,r*.739,c,7,0)
    gravel.mound(...p,r*.824,r*.91,r*.824,c,7,4)
    if(depth>0){
      coral(p,b,.76*r,alpha*.684+.069*(rand()-.5),.791*s,depth-1,tone)
      coral(p,b,.687*r,alpha*.732+(rand()<.5?-.893:.893),.779*s,depth-1,tone)
    }
  }
  for(const [x,z,size,color,c] of [[-.883,.049,1,0xef5d61,0xffbea1],[-.307,-.19,.711,0xe95068,0xffdbaf],[.824,.12,.747,0xfb7780,0xf5c5cc],[.38,-.182,.962,0x9f6baf,0xffc1cb]]){
    for(const i of [-1,0,1])coral([x,sand(x,z),z],color,.024*size,.549*i,(i?.093:.123)*size,3,c)
  }
  for(const [x,z,scale] of [[.944,-.228,.696],[.616,-.257,.493],[-.442,-.258,.433],[-.927,-.156,.727],[-.159,-.261,.277],[.139,-.122,.211],[.761,.221,.15],[-.474,.138,.138],[-.952,.18,.253]]){
    for(let j=0;j<13;j++){
      const y=sand(x,z)-.046,theta=j/13*TAU,r=rand(),span=scale*(.56+.537*r)
      const d=.09*cos(theta),b=.066*sin(theta),w=.017+rand()*.038
      for(let k=0;k<=12;k++){
        const t=k/12,p=x+d*(1+t*.111)+sin(6.161*t+theta)*.066*t,q=z+b*.654
        const col=blend(j%2?0x096d75:0x167780,j%3?0x5de6b4:0xc2e78e,t)
        for(let a=-1;a<=1;a++){
          const u=sin(Math.PI*pow(t,.887))**.688
          const l=kelp.vertex(Math.min(.982,Math.max(-.982,p+a*w*u)),y+span*t,q+abs(a)*u*.034,a*-.367,.173,1,col,a?.934:1.169)
          if(k&&a>-1)kelp.i.push(l-4,l-3,l,l-4,l,l-1)
        }
      }
    }
  }
  // 海星的五只脚是立体小锥体，外圈伸在沙面上。
  for(const [x,z,r,c] of [[-.657,.211,.071,0xff8053],[.246,.227,.09,0xff8962],[.326,.262,.05,0xf6b369]]){
    const y=sand(x,z)
    for(let j=0;j<5;j++){
      const a=j/5*TAU-1.29
      const px=x+cos(a)*r,pz=z+sin(a)*r*.323
      const py=Math.max(y+.063+sin(a)*r*.851,sand(px,pz)+.006)
      gravel.rod([x,y+.066,z],[px,py,pz],r*.363,.006,c,9)
      gravel.mound(px,py,pz,.007,.007,.007,c,7,5)
      for(let k=1;k<=3;k++){
        const u=k*.256
        gravel.mound(x+(px-x)*u,y+.066+(py-y-.066)*u,z+(pz-z)*u+r*.37*(1.11-u),.004,.004,.004,0xffd5a9,6,4)
      }
    }
    gravel.mound(x,y+.066,z,r*.34,r*.34,r*.363,c,10,6,0,0,0xffbb8c)
  }
  for(const [x,z] of [[-.59,.075],[.519,.126],[-.994,-.021]]){
    for(let i=0;i<16;i++){
      const k=air.uv.length,r=.005+.017*rand()**1.3
      const u=rand(),speed=.166+rand()*.154
      air.mound(x+(rand()-.5)*.121,.838,z+(rand()-.5)*.109,r,1.05*r,r,0xe9ffff,9,6)
      for(let j=k;j<air.uv.length;j+=2){air.uv[j]=u;air.uv[j+1]=speed}
    }
  }
  gravel.finish(root,'珊瑚和海星',lightPaint(clock,0))
  kelp.finish(root,'水草',lightPaint(clock,2))
  const bubbles=air.finish(root,'上浮的气泡',lightPaint(clock,3))
  bubbles.frustumCulled=false
}
function pane(clock,front,side=false){
  return new T.ShaderMaterial({
    defines:{GLASS:+front,SIDE:+side},uniforms:{clock},transparent:front,side:T.DoubleSide,depthWrite:!front,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 st;
      ${caustic}
      void main(){
        vec3 col;
        float alpha=1.;
        #if GLASS==1
          vec2 edge=min(st,1.-st);
          float glint=1.-smoothstep(.0,.035,min(edge.x*1.9,edge.y));
          float x=st.x-st.y*.196+.009*sin(st.y*4.6+clock*.57);
          float line=smoothstep(.05,.06,x)*(1.-smoothstep(.1,.116,x));
          line+=.68*smoothstep(.135,.14,x)*(1.-smoothstep(.154,.16,x));
          line+=.36*smoothstep(.568,.595,x)*(1.-smoothstep(.79,.82,x));
          float top=.957+.005*sin(st.x*16.+clock*1.33)+.006*cos(st.x*8.-clock*1.6);
          float lip=1.-smoothstep(.0,.013,abs(st.y-top));
          alpha=.036+.19*glint+.159*line+.44*lip;
          col=mix(vec3(.34,.913,.99),vec3(.77,1.,1.),clamp(lip+line,0.,1.));
          #if SIDE==1
            float depth=gl_FrontFacing?.16:.882;
            alpha+=(1.-alpha)*depth;
            vec3 tone=mix(vec3(.013,.063,.15),vec3(.054,.661,.791),st.y)+vec3(.27,.72,1.)*.191*lace(st*vec2(.63,1.));
            col=mix(tone,col,.113+.38*lip+.076*glint);
          #endif
        #else
          float edge=smoothstep(.32,.81,abs(st.x-.5));
          float shaft=st.x-.231*st.y+.011*sin(clock*.36+st.y*7.);
          float lines=.4+.33*sin(shaft*49.+clock*.4)+.142*cos(shaft*127.-clock*.577)+.124*sin(shaft*87.);
          col=mix(vec3(.008,.052,.16),vec3(.043,.466,.579),st.y*.865);
          col+=.39*vec3(.13,.88,1.)*lines*st.y;
          col+=vec3(.61,.86,1.)*(.16+.34*pow(st.y,5.))*lace(vec2(st.x*2.,st.y*1.293))*.53;
          col+=vec3(.39,.77,1.)*.368*pow(st.y,12.);
          col*=1.-edge*.462;
        #endif
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }`
  })
}
export function makeReef(level,f){
  const root=group(level,'潮汐海水缸',aquarium.x,0,aquarium.z)
  root.rotation.y=aquarium.angle
  const clock={value:0},oakTrim=group(root,'小鱼的橡木柜')
  const {board}=f
  const blue=0x456578
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      const x=s*.949,z=a*.281
      cyl(oakTrim,oak,x,.083,z,.055,.157,.039,10)
      cyl(oakTrim,brass,x,.024,z,.043,.044,.039,10)
      f.shadow(oakTrim,x,.007,z,.325,.224,.48)
    }
    board(oakTrim,lightOak,s*1.044,.366,0,.079,.472,.676)
    board(oakTrim,honey,s*.395,.349,.01,.051,.436,.66)
    board(oakTrim,blue,s*.708,.347,.329,.574,.354,.047,.02)
    for(const a of [-1,1]){
      board(oakTrim,0x5b7988,s*.708,.349+a*.136,.362,.524,.031,.026)
      board(oakTrim,0x5b7988,s*.708+a*.244,.349,.362,.035,.278,.026)
    }
    const handle=group(oakTrim,'圆铜把手',s*.558,.348,.37)
    handle.rotation.x=Math.PI/2
    cyl(handle,brass,0,0,0,.018,.057)
    cyl(handle,brass,0,.029,0,.037,.019)
  }
  board(oakTrim,oak,0,.136,0,2.188,.078,.727,.021)
  board(oakTrim,darkWood,0,.375,-.295,2.064,.428,.061)
  board(oakTrim,honey,0,.568,0,2.23,.078,.742,.026)
  f.shadow(oakTrim,0,.008,0,2.94,1.264,.41)
  basket(oakTrim,0,.172,.032,.624,.256,.462)
  board(oakTrim,indigo,0,.642,0,2.153,.08,.728,.017)
  board(oakTrim,brass,0,.69,0,2.156,.02,.726,.007)
  board(oakTrim,indigo,0,1.734,0,2.166,.087,.729,.017)
  board(oakTrim,brass,0,1.691,0,2.163,.016,.729,.007)
  board(oakTrim,lightOak,0,1.799,0,2.213,.053,.765,.019)
  for(const s of [-1,1])for(const a of [-1,1]){
    const x=s*1.04,z=a*.33
    board(oakTrim,a>0?0xe0ca93:indigo,x,1.184,z,.031,1.032,.033)
    for(const y of [.722,1.656])board(oakTrim,brass,x,y,z,.049,.063,.053)
  }
  const gleam=mat(0xbdffff,{basic:true})
  block(oakTrim,gleam,0,1.681,.327,2.066,.015,.019)
  batch(oakTrim)
  const aqua=group(root,'小小海湾')
  const back=mesh(aqua,new T.PlaneGeometry(2.08,1.013),pane(clock,false),0,1.184,-.33)
  back.castShadow=back.receiveShadow=false
  const glass=pane(clock,true),edgeGlass=pane(clock,true,true)
  for(const s of [-1,0,1]){
    const p=mesh(aqua,new T.PlaneGeometry(s?.66:2.086,1.022),s?edgeGlass:glass,s*1.043,1.186,s?0:.337)
    p.rotation.y=s*Math.PI*.5
    p.renderOrder=s?1:3
    p.castShadow=p.receiveShadow=false
  }
  const surface=mesh(aqua,new T.PlaneGeometry(2.079,.66),pane(clock,false),0,1.67,0)
  surface.rotation.x=Math.PI/2
  surface.castShadow=surface.receiveShadow=false
  seabed(aqua,clock)
  const school=pools.map((_,i)=>swimmer(aqua,i,clock))
  const shine=new T.PointLight(0x6ae2fc,0,2.687,1.56)
  shine.position.set(.01,1.376,.426)
  root.add(shine)
  const eye=v()
  let night=false
  return {root,
    light(dark){night=dark},
    frame(camera,life,t){
      if(life){
        eye.set(life.x,life.y+.736,life.z)
        root.visible=!crosses(eye,camera.position,aquarium,0,H+.931,0,2.641,2.03,1.039)
      }
      if(!root.visible||!level.visible)return
      clock.value=t
      shine.intensity=(night?.864:.114)*(1+.067*cos(t*2.286)+.048*sin(t*2.82))
      for(const update of school)update(t)
    }
  }
}
