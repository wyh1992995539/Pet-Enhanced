import { T, group, v, clamp, mix, mat, batch, release } from './loft-forms.mjs'
import { H,activity } from './loft-layout.mjs'
import { finishes } from './loft-finish.mjs'
import { architecture, viewOutside } from './loft-architecture.mjs'
import { makeLounge } from './loft-lounge.mjs'
import { makeLiving } from './loft-living.mjs'
import { makeBedroom } from './loft-bedroom.mjs'
import { setTable } from './loft-tableware.mjs'

export function createRoom(scene,renderer) {
  const f=finishes(),daylight=viewOutside(scene)
  const {levels,cut,stair}=architecture(scene,f)
  const [living,upper]=levels.map(l=>l.g)
  const reflections=renderer?.getContext()?.getExtension('EXT_color_buffer_float')
  const sheen=woodReflection(living)
  const {couch,table}=makeLounge(living,f)
  const puzzle=table.getObjectByName('魔方'),under=table.getObjectByName('魔方投影')
  const {kitchenSet,dine,work,tick,adjustSeats,light:lamps}=makeLiving(living,f,levels[0].walls[3],levels[0].walls[0])
  const plates=setTable(living)
  const hits=new Map([['sofa',couch],['cube',table],['stairs',stair],['kitchen',kitchenSet],['dine',dine],['desk',work]])
  const bedroom=makeBedroom(upper,f,levels[1].walls[0])
  hits.set('sleep',bedroom.bed);hits.set('bedphone',bedroom.cover);hits.set('wardrobe',bedroom.closet)
  const sun=new T.DirectionalLight(0xffe3b7,3.64)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-8,right:8,top:7.1,bottom:-7.1,near:.5,far:34})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00031;sun.shadow.normalBias=.014;sun.shadow.radius=3
  const ambient=new T.HemisphereLight(0xfff3e8,0xf4c4b3,1.838)
  const fill=new T.DirectionalLight(0xfff2de,1.129)
  fill.position.set(-3.4,4.91,6.83)
  const warm=new T.PointLight(0xffc27a,1,8,1.84)
  warm.position.set(.58,2.86,-.027)
  const rim=new T.DirectionalLight(0xcbe2ff, .622)
  rim.position.set(4,2,-3)
  scene.add(ambient,sun,sun.target,fill,warm,rim)
  const shade=f.shadow(scene,0,.033,0,1,.473,.56)
  const changes=[bedroom.light,lamps]
  let night=false,level=1
  function light(isNight,on=level) {
    night=Boolean(isNight);level=on
    daylight(night,on)
    const y=(on-1)*H
    sun.position.set(5.92,y+5.91,-10.8)
    sun.target.position.set(0,y+.34,.43)
    sun.color.set(night?0x88aeff:0xffe2ad);sun.intensity=night?.917:5.04
    ambient.color.set(night?0xb8c9fc:0xfff7ed);ambient.intensity=night?1.19:1.816
    ambient.groundColor.set(night?0xb588a0:0xffd2c2)
    fill.color.set(night?0xffdebe:0xfff3e9);fill.intensity=night?.659:1.101
    rim.intensity=night?.538:.572
    warm.position.y=y+2.364;warm.intensity=night?4.162:.779
    scene.background=new T.Color(night?0x232a49:0xfcdebe)
    for(const fn of changes)fn(night,on)
  }
  light(false)
  function shadow(x,y,z,pose='stand') {
    puzzle.visible=under.visible=pose!=='cube'
    plates.cup.visible=pose!=='drink'
    plates.dinner.visible=pose!=='dine'
    shade.position.set(x,y,z)
    shade.scale.set(pose==='sleep'?2.05:1.08,pose==='sleep'?2.93:1.22,1)
  }
  function frame(camera,on=level,climbing=false,quality=true) {
    if(level!==on)light(night,on)
    cut(camera,on,climbing)
    bedroom.silver.visible=Boolean(reflections&&on===2&&quality&&!climbing)
    sheen.visible=Boolean(reflections&&on===1&&quality&&!climbing&&camera.position.y<5)
    sheen.material.uniforms.power.value=night?.186:.205
  }
  function dispose() {
    sun.shadow.dispose()
    bedroom.silver.dispose();sheen.dispose()
    release(scene)
  }
  return {levels,light,adjustSeats,shadow,frame,hits,puzzle,plates,tick,dispose,lift:bedroom.lift,get night(){return night},get floor(){return level}}
}

function woodReflection(parent){
  // 半哑光清漆。先按真实地板面投影，再沿木纹方向扩散反射。
  const shader={
    name:'OakVarnish',uniforms:{
      textureMatrix:{value:null},color:{value:null},tDiffuse:{value:null},power:{value:.14}
    },
    vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 p;
      varying vec3 ray;
      varying vec2 wood;
      void main(){
        p=textureMatrix*vec4(position,1.);
        ray=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        wood=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform float power;
      varying vec4 p;
      varying vec3 ray;
      varying vec2 wood;
      void main(){
        float grain=.0009*sin(wood.x*4.+wood.y*94.)+.0004*cos(wood.y*225.);
        vec2 uv=p.xy/p.w+vec2(grain,grain*2.);
        vec3 c=texture2D(tDiffuse,uv).rgb*2.;
        for(int i=0;i<12;i++) {
          float a=float(i)*2.4;
          vec2 shift=vec2(cos(a)*.006,sin(a)*.012)*sqrt(float(i)+1.);
          c+=texture2D(tDiffuse,uv+shift).rgb;
        }
        c/=14.;
        float fresnel=pow(max(0.,1.-abs(normalize(ray).y)),2.);
        float glow=dot(c,vec3(.35,.47,.18));
        gl_FragColor=vec4(c*vec3(1.064,1.018,.956),power*(.32+fresnel+.75*min(1.,glow)));
        #include <colorspace_fragment>
      }`
  }
  const mesh=new T.Reflector(new T.PlaneGeometry(11.39,7.695),{
    shader,textureWidth:512,textureHeight:320,multisample:0,clipBias:.0001,
  })
  mesh.material.transparent=true;mesh.material.depthWrite=false;mesh.rotation.x=-Math.PI*.5
  mesh.position.y=.0018;mesh.name='地板清漆';mesh.visible=false
  parent.add(mesh)
  return mesh
}
