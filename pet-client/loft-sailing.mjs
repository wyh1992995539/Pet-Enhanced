// 海湾内的风帆各走一条互不交叉的航线。船头始终顺着航向，
// 同一份位置和方向还驱动海面上的船影、船头水花和尾迹。
import { TAU,v,rng,group } from './loft-forms.mjs'
import { coastalPaint,Scenery,blend } from './loft-scenery.mjs'
import { waterline } from './loft-coast.mjs'
const {sin,cos,PI,max,atan2,abs}=Math
const teak=0x995335,keel=0x1e4560,cream=0xfff4d9,rope=0xc79666
const courses=[
  [ .28,-23.458,4.672,2.184,1.031,-.712,.0477,0xc8453d],
  [ .01,-31.41,3.828,1.616,.751,.837,-.062,0xda9444],
  [14.24,-26.764,4.652,2.34,.916,.802,-.071,0x326a9c],
  [-13.217,-29.491,3.164,1.496,.719,-.519,.049,0x368578],
  [26.761,-11.129,1.768,2.323,.827,-.58,.063,0xd57242]
]
export const wakeCount=courses.length
export function sailingFrame(route,t){
  const [x,z,w,d,size,angle,rate]=courses[route],a=angle+rate*t
  const X=x+w*sin(a),Z=z+d*cos(a),turn=atan2(rate*w*cos(a),-rate*d*sin(a))
  const roll=.054*sin(1.54*t+x)+.028*cos(.487*t+angle)
  const pitch=.017*sin(2.16*t+z)
  const lift=.022*sin(X*1.56-Z*2.4+t*1.44)+.016*sin(X*.73+Z*1.56+t*1.04)
  return {X,Z,size,turn,pitch,roll,lift}
}
function coaster(s,lights,r,col){
  const hull=(u,a,h)=>[a*.629*(1-u*u)*(.782+.441*h)*(1.011-.196*u),h-.117+u*u*.13,u*1.984]
  const up=v(0,1,0)
  for(const a of [-1,1]){
    for(let j=0;j<20;j++){
      const p=j/10-1,q=(j+1)/10-1
      const n=v(a,-.19,p*.57).normalize()
      for(const [h,k,c] of [[-.29,.159,keel],[.159,.225,col],[.225,.424,cream],[.424,.489,keel],[.489,.54,teak]]){
        s.quad(hull(p,a,h),hull(p,a,k),hull(q,a,k),hull(q,a,h),c,n)
      }
      s.quad(hull(p,a,.528),hull(q,a,.528),hull(q,0,.528),hull(p,0,.528),j%3?0xd5935b:0xe2a069,up)
    }
    let q
    for(let i=-5;i<=5;i++){
      const u=i*.185
      const p=hull(u,a,.498),b=[p[0],p[1]+.242,p[2]]
      s.rod(p,b,.017,.012,teak,6)
      if(q)s.rod(q,b,.012,.012,rope,6)
      q=b
    }
    for(const j of [-1,0,1]){
      const dx=.453*a,z=-.386+j*.279
      s.rod([dx-.051*a,.627,z],[dx+.014*a,.627,z],.092,.093,teak,12)
      s.rod([dx+.013*a,.627,z],[dx+.028*a,.627,z],.074,.074,keel,12)
      lights.rod([dx+.022*a,.627,z],[dx+.033*a,.627,z],.065,.065,0xffcb84,12)
    }
    for(const j of [-1,1])s.rod(hull(j*.403,a,.511),[0,3.7,.142],.006,.006,keel,5)
    for(const j of [-.304,.549]){
      const p=hull(j,a,.418)
      s.rod([p[0]+a*.066,p[1]-.149,p[2]],[p[0]+a*.066,p[1]+.089,p[2]],.062,.066,cream,9)
    }
  }
  s.box(0,.56,-.382,.882,.336,.961,cream)
  s.box(0,.739,-.382,.987,.081,1.135,teak)
  s.box(0,.781,-.382,.931,.049,1.063,cream)
  for(const a of [-1,1]){
    s.box(a*.212,.619,.103,.351,.144,.043,keel)
    lights.box(a*.212,.619,.128,.312,.102,.017,0xffd593)
  }
  s.rod([0,.396,.143],[0,4.289,.143],.044,.028,teak,9)
  s.rod([0,.942,.124],[.052,.942,-1.879],.036,.032,teak,8)
  s.rod([0,.494,1.948],[0,3.847,.143],.009,.009,rope,6)
  s.rod([0,.491,-1.921],[0,4.024,.143],.009,.009,rope,6)
  s.rod([0,4.206,.143],[0,4.287,.143],.057,.056,0xe69c49)
  lights.mound(0,4.272,.143,.052,.056,.052,0xffda8b)
  const pennant=(t,a)=>[.103*sin(8.33*t),4.165+.128*a*(1-t)+.046*sin(4.838*t),.143-.694*t]
  for(let j=0;j<12;j++){
    const a=j/12,b=(j+1)/12
    s.quad(pennant(a,-1),pennant(a,1),pennant(b,1),pennant(b,-1),j<2?cream:col,v(-1,.19,.07))
  }
  // 帆布按桁架收拢。法线随鼓起的弧度变化，滚边、缝线和图案沿帆面弯曲。
  for(const side of [-1,1]){
    const length=side<0?1.794:1.573
    const P=(t,u,extra=0)=>[.307*sin(PI*u)*(1-t)+extra,.973+t*(side<0?3.013:2.636)+.016*sin(u*PI),.143+side*(.059+(1-t)*u*length)]
    const normal=u=>v(.891,.3,-side*.494*cos(PI*u)).normalize()
    for(let i=0;i<22;i++)for(let j=0;j<13;j++){
      const a=i/22,b=(i+1)/22,u=j/13,w=(j+1)/13
      const c=side<0&&[1,3,4,19].includes(i)||side===1&&[1,2].includes(i)?col:blend(0xffdfae,0xfffbea,.728+.222*r())
      s.quad(P(a,u),P(a,w),P(b,w),P(b,u),c,normal((w+u)/2))
      if(!j||j===12)s.rod(P(a,j?1:0),P(b,j?1:0),.011,.011,0xbc815d,5,0)
      if(i===6||i===12)s.rod(P(a,u),P(a,w),.007,.007,rope,5,0)
    }
    if(side<0){
      const stamp=(x,y,a)=>P(.459+.239*y,.452+.848*x,a*.016)
      const n=normal(.461)
      // 小鲸鱼船徽。
      for(const a of [-1,1]){
        const O=(x,y)=>stamp(x,y,a)
        const curve=(i,b)=>O(-.028+.264*cos(i*PI/20),b*.224*sin(i*PI/20))
        for(let i=0;i<20;i++)s.quad(curve(i,-1),curve(i+1,-1),curve(i+1,1),curve(i,1),col,n)
        s.tri(O(.141,-.146),O(.346,.232),O(.129,.079),col,n)
        s.tri(O(.234,.038),O(.408,.303),O(.46,.115),col,n)
        s.tri(O(.236,.037),O(.241,.374),O(.353,.217),col,n)
        for(const dir of [-1,1]){
          s.rod(O(-.043,.182),O(-.043+dir*.102,.322),.01,.014,col,6)
          s.mound(...O(-.043+dir*.128,.343),.029,.025,.023,col,8,5)
        }
        s.mound(...stamp(-.158,.029,a*1.71),.021,.023,.023,cream,8,5)
      }
    }
  }
}

export function yachts(world,uniforms){
  const boats=[],r=rng(6821),hullMaterial=coastalPaint(uniforms),glow=coastalPaint(uniforms,2)
  const wake=new Float32Array(wakeCount*4)
  for(let i=0;i<wakeCount;i++){
    const hull=group(world,'海湾里的风帆')
    hull.scale.setScalar(courses[i][4])
    const s=new Scenery(),lights=new Scenery()
    coaster(s,lights,r,courses[i][7])
    s.finish(hull,'缆绳、风帆与船身',hullMaterial)
    const lamps=lights.finish(hull,'舷窗与桅灯',glow)
    boats.push(t=>{
      const {X,Z,size,turn,pitch,roll,lift}=sailingFrame(i,t)
      hull.position.set(X,waterline+lift,Z)
      hull.rotation.set(pitch,turn,roll,'YXZ')
      lamps.visible=!!uniforms.night.value
      wake[i*4]=X
      wake[i*4+1]=Z
      wake[i*4+2]=sin(turn)/size
      wake[i*4+3]=cos(turn)/size
    })
  }
  return {wake,update(t){for(const move of boats)move(t)}}
}

// 后方海鸥沿椭圆滑翔，翅根抬起后翼梢才跟上。身体、喙和尾羽共用小幅升降，
// 单独的顶点属性控制每只鸟的扇翅相位，不为每根羽毛开一个节点。
export function gulls(g,uniforms){
  const flock=group(g,'白鸥')
  const r=rng(932),flight=new Scenery(),white=0xfffbef,wing=0xdbe8ed
  for(let j=0;j<8;j++){
    const index=flight.p.length/3,phase=r()*TAU
    const size=.777+.314*r(),x=(j%2?1:-1)*(j*.568+r()*.181),y=r()*1.491,z=-1.144*j+r()*.369
    flight.mound(0,0,0,.076,.067,.237,wing,10,6,0,0,white)
    flight.mound(0,.044,.171,.067,.072,.094,white,9,5)
    flight.rod([0,.049,.231],[0,.044,.351],.041,.004,0xd88d3a,6)
    for(const a of [-1,1]){
      flight.mound(.054*a,.063,.202,.012,.014,.014,0x243441,6,4)
      flight.tri([a*.141,.019,-.317],[0,.018,-.327],[0,.037,-.042],white,v(0,1,0))
      const prev=flight.p.length/3
      const strip=[[.013,.035,.041,.108],[.168,.113,.049,.132],[.36,.161,.027,.117],[.578,.099,-.026,.097],[.849,-.022,-.172,0]]
      for(const [w,h,f,d] of strip)for(const u of [-1,0,1]){
        const ink=w>.64?0x414c62:w>.47?0xbac8d8:u<0?wing:white
        flight.vertex(w*a,h+(u?0:.034),f+d*u,.152*a,.938,.116,ink)
      }
      for(let k=0;k<4;k++)for(let m=0;m<2;m++){
        const n=prev+k*3+m
        flight.i.push(n,n+3,n+4,n,n+4,n+1)
      }
      for(let k=0;k<4;k++){
        const p=.476+.066*k
        flight.tri([a*p,.093-.03*k,-.041-.017*k],[a*(p+.073),.065-.03*k,-.063-.016*k],[a*(p+.121),.042-.03*k,-.181-.018*k],k<2?0xbccada:0x6e7991,v(0,1,0))
      }
    }
    for(let n=index;n<flight.p.length/3;n++){
      const sign=flight.p[3*n],w=max(0,abs(sign)-.073)
      flight.uv[n*2]=sign<0?-w*size:w*size
      flight.uv[n*2+1]=phase
      flight.p[n*3]=x+sign*size
      flight.p[n*3+1]=y+flight.p[n*3+1]*size
      flight.p[n*3+2]=z+flight.p[n*3+2]*size
    }
  }
  const cloth=coastalPaint(uniforms)
  cloth.vertexShader='uniform float clock;\n'+cloth.vertexShader
    .replace('pigment=color;',`pigment=color;
      float a=abs(uv.x), t=clock*(5.51+.21*cos(uv.y))+uv.y;
      float flutter=smoothstep(-.66,.321,sin(clock*.72+uv.y));
      float bank=.116*sin(clock*.44+uv.y*.761);
      float angle=flutter*(.559*sin(t-a*.783)+.16*sin(t*2.+a))+.102+bank*sign(uv.x);
      vec3 q=position;
      q.y+=sin(angle)*a+.248*sin(.864*clock+uv.y);
      q.x+=uv.x*(cos(angle)-1.);
      q.z+=sin(clock*.736+uv.y*.354)*.429-a*.092*cos(t);
    `)
    .replace('vec4(position,1.)','vec4(q,1.)')
  // 全景镜头绕到海上时，近到即将掠过镜头的海鸥渐隐。深度仍由场景测试。
  cloth.fragmentShader=cloth.fragmentShader.replace('vec3 c=pigment;',`
    if(distanceToEye<7.3){
      float coverage=smoothstep(2.69,7.3,distanceToEye);
      if(coverage<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
    }
    vec3 c=pigment;`)
  const birds=flight.finish(flock,'振翅和滑翔',cloth)
  birds.frustumCulled=false
  return t=>{
    const a=t*.071-.518
    flock.position.set(16.576*sin(a),4.727+1.153*cos(t*.172),-26.574-4.57*cos(a))
    flock.rotation.y=atan2(16.576*cos(a),4.57*sin(a))
    flock.rotation.z=.083*sin(a)*sin(a)
  }
}
