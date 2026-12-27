import { T,TAU,mat,rng,group,grid,mesh,tube,oval,ball,cyl,section,batch,painted,shade } from './loft-forms.mjs'
import { dining,H } from './loft-layout.mjs'
import { crosses } from './loft-sight.mjs'
import { brass,darkWood,indigo } from './loft-finish.mjs'

// 贝壳形灯罩。十二片乳白玻璃从黄铜灯座向外舒展，花边和玻璃共用曲线。
export function shellLamp(living,ceiling){
  const shadeMat=mat(0xffffff,{side:T.DoubleSide,vertexColors:true,emissive:0xffb252})
  shadeMat.userData.unique=true
  const pearly=mat(0xfff1d2,{emissive:0xffb85c})
  pearly.userData.unique=true
  const top=group(ceiling,'沙发吸顶灯',-1.142,2.986,1.654)
  cyl(top,darkWood,0,.011,0,.253,.043,.239,48)
  cyl(top,brass,0,-.017,0,.23,.021,.221,48)
  ball(top,pearly,0,-.027,0,.214,.079,.214,32)
  const y=2.365
  const g=group(living,'贝壳餐灯',dining.x,y,dining.z)
  const light=new T.PointLight(0xffba66,1,3.289,1.73)
  light.position.set(dining.x,y-.311,dining.z)
  living.add(light)
  cyl(g,brass,0,2.989-y,0,.093,.08,.075)
  cyl(g,indigo,0,(2.956-y+.148)/2,0,.009,2.956-y-.148)
  cyl(g,brass,0,.137,0,.027,.122,.043)
  ball(g,indigo,0,.067,0,.095,.038,.095)
  cyl(g,brass,0,.038,0,.089,.027,.108)
  const curve=[[.074,.041],[.163,.018],[.235,-.039],[.286,-.122],[.313,-.184],[.345,-.218]]
  const petal=(a,t)=>{
    const theta=TAU*a
    const [d,h]=section(curve,t)
    const b=.5+.5*Math.cos(theta*12)
    const r=d-.013*b*Math.sin(t*Math.PI)
    return [r*Math.sin(theta),h+.026*b*t**3,r*Math.cos(theta)]
  }
  const cap=grid(144,30,petal,{flip:true})
  painted(cap,(_,y,z,a,t)=>shade(t>.895?0x6283a0:0xfef1d9,t>.895?0x24435f:0xdba563,
      .37*Math.cos(TAU*a*12)+.43))
  mesh(g,cap,shadeMat)
  for(let i=0;i<12;i++){
    const a=i/12,tip=petal(a,1)
    tube(g,brass,Array.from({length:9},(_,j)=>petal(a,j/8)),.0042,20,6)
    ball(g,brass,...tip,.008)
    const [x,h,z]=petal(a+.5/12,.781)
    ball(g,0x6394a4,x*1.006,h,z*1.006,.014,.017,.014,10)
  }
  tube(g,brass,Array.from({length:96},(_,i)=>petal(i/96,1)),.006,144,7,true)
  tube(g,brass,Array.from({length:96},(_,i)=>petal(i/96,.894)),.004,144,6,true)
  ball(g,pearly,0,-.135,0,.126,.111,.126,28)
  oval(g,brass,0,-.14,0,.144,.005).rotation.x=Math.PI/2
  for(let i=0;i<3;i++){
    const a=i*TAU/3
    tube(g,brass,[[0,.01,0],[.115*Math.sin(a),-.023,.115*Math.cos(a)],
      [.145*Math.sin(a),-.141,.145*Math.cos(a)]],.004,12,6)
  }
  g.traverse(o=>{o.castShadow=false})
  batch(g)
  return {
    lights(night){
      shadeMat.emissiveIntensity=night?.731:.068
      pearly.emissiveIntensity=night?2.239:.323
      light.intensity=night?3.246:.103
    },
    frame(eye,cam){
      g.visible=ceiling.visible&&!crosses(eye,cam,dining,0,2.547,0,1.145,1.493,1.145)
    }
  }
}

// 两扇窗的浮尘沿入射光柱慢慢漂移。近镜头、地面和窗框边缘渐隐，不穿过人物。
export function moteLight(scene){
  const r=rng(6747),points=[],phases=[],uv=[],index=[]
  for(let i=0;i<382;i++){
    const up=i>218
    const t=r(),fall=t*(up?4.815:4.997)
    const height=up?1.033+r()*1.398:r()*2.619
    if(height-fall*.494<.13)continue
    const x=(up?.54:1.414)+(r()-.5)*(up?3.36:3.57)-fall*.526
    const k=points.length/3,seed=[TAU*r(),.113+.146*r(),.326+.674*r(),up?1:0]
    for(const a of [-1,1])for(const b of [-1,1]){
      points.push(x,height-fall*.494+(up?H:0),fall-3.59)
      phases.push(...seed)
      uv.push(a,b)
    }
    index.push(k,k+2,k+1,k+2,k+3,k+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phases,4))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  const clock={value:0},story={value:0}
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{clock,story},
    vertexShader:`
      uniform float clock;
      uniform float story;
      attribute vec4 phase;
      varying float alpha;
      varying vec2 st;
      void main(){
        st=uv;
        float tick=phase.x+clock*phase.y;
        vec3 p=position+vec3(.127*sin(tick),.151*cos(tick*.68),.104*sin(tick*1.24));
        vec4 pos=modelViewMatrix*vec4(p,1.);
        pos.xy+=st*(.0056*phase.z+.0012);
        gl_Position=projectionMatrix*pos;
        alpha=.61*phase.z*(.56+.44*sin(phase.x+1.914*tick))*smoothstep(1.,2.6,-pos.z)
          *(1.-smoothstep(7.,13.,-pos.z))*(1.-abs(phase.w-story));
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec2 st;
      void main(){
        float k=length(st);
        gl_FragColor=vec4(1.,.812,.481,alpha*(1.-smoothstep(.03,1.,k)));
        #include <colorspace_fragment>
      }`})
  const dust=mesh(scene,geo,material)
  dust.name='窗前的浮光'
  dust.renderOrder=2
  return (time,on,show)=>{
    clock.value=time;story.value=on-1;dust.visible=show
  }
}
