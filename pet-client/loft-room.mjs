import { T, group, v, smooth, mix, mat, batch, release } from './loft-forms.mjs'
import { H,island,desk } from './loft-layout.mjs'
import { crosses } from './loft-sight.mjs'
import { finishes } from './loft-finish.mjs'
import { architecture } from './loft-architecture.mjs'
import { bootShadows } from './loft-staircase.mjs'
import { scenery } from './loft-sea.mjs'
import { makeTerrace } from './loft-terrace.mjs'
import { makeLounge } from './loft-lounge.mjs'
import { makeLiving } from './loft-living.mjs'
import { makeBedroom } from './loft-bedroom.mjs'
import { attic } from './loft-attic.mjs'
import { setTable } from './loft-tableware.mjs'
import { shellLamp,moteLight } from './loft-lantern.mjs'

// 每改变一次可见点光源数，WebGL 就要为所有灯光材质重编着色器。
// 保留每盏灯的世界坐标，切换楼层只关掉光强。跨楼梯时两层照明可同时生效。
function houseLights(scene,levels){
  const lights=[]
  for(const {g} of levels)g.traverse(o=>{
    if(!o.isPointLight)return
    const lamp=new T.PointLight(o.color,o.intensity,o.distance,o.decay)
    o.getWorldPosition(lamp.position)
    o.visible=false
    scene.add(lamp)
    lights.push({source:o,lamp})
  })
  return ()=>{
    for(const {source,lamp} of lights){
      let visible=true
      for(let p=source.parent;p&&visible;p=p.parent)visible=p.visible
      lamp.intensity=visible?source.intensity:0
    }
  }
}

export function createRoom(scene,renderer) {
  const f=finishes()
  const {levels,cut,stair,light:guide}=architecture(scene,f)
  const [living,upper]=levels.map(l=>l.g)
  const reflections=renderer?.getContext()?.getExtension('EXT_color_buffer_float')
  const sea=scenery(scene,!!reflections)
  const yard=makeTerrace(scene,f)
  const sheen=woodReflection(living)
  const {couch,table,pressure}=makeLounge(living,f)
  const puzzle=table.getObjectByName('魔方'),under=table.getObjectByName('魔方投影')
  const {kitchenSet,dine,work,shelf,tick,adjustSeats,light:lamps}=makeLiving(living,f,levels[0].walls[3],levels[0].walls[0])
  const plates=setTable(living)
  const hanging=kitchenSet.getObjectByName('陶瓷吊灯')
  const fridge=kitchenSet.getObjectByName('冰箱')
  const ledge=kitchenSet.getObjectByName('窗边小搁板')
  const cooler={x:fridge.position.x,z:fridge.position.z},eye=v()
  const hits=new Map([['sofa',couch],['cube',table],['stairs',stair],['kitchen',kitchenSet],['dine',dine],['desk',work]])
  const retreat=attic(upper,f,levels[1].walls)
  const bedroom=makeBedroom(upper,f,levels[1].walls[0],retreat.lights)
  const shell=shellLamp(living,levels[0].ceiling)
  const motes=moteLight(scene)
  const illuminate=houseLights(scene,levels)
  hits.set('nook',retreat.nook)
  hits.set('reef',retreat.reef)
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
  const boots=bootShadows(scene,f)
  // 清漆反光会模糊十多个像素。保留天光、家具与完整角色，避免每帧把看不清的
  // 海港街屋、浪花和近百万片花草再画一遍。穿衣镜仍渲染室外和全部造型。
  sheen.camera.layers.set(3)
  scene.traverse(o=>{
    if(!o.layers.isEnabled(0)||o.isReflector)return
    if(!o.layers.isEnabled(2)||o.name==='天空与星月')o.layers.enable(3)
  })
  const changes=[bedroom.light,lamps,yard.light,guide,retreat.light,shell.lights]
  let night=false,level=1
  function light(isNight,on=level) {
    night=Boolean(isNight);level=on
    sea.light(night)
    const y=(on-1)*H
    sun.position.set(5.92,y+5.91,-10.8)
    sun.target.position.set(0,y+.34,.43)
    sun.color.set(night?0x88aeff:0xffe2ad);sun.intensity=night?.917:5.04
    ambient.color.set(night?0x9ab6f4:0xf5f6ff);ambient.intensity=night?.878:1.623
    ambient.groundColor.set(night?0x8a7eae:0xffc3a7)
    fill.color.set(night?0xffddc0:0xffefd6);fill.intensity=night?.501:1.021
    rim.intensity=night?.489:.623
    warm.position.y=y+2.364;warm.intensity=night?4.079:.809
    scene.background=new T.Color(night?0x232a49:0xfcdebe)
    for(const fn of changes)fn(night,on)
  }
  light(false)
  function shadow(x,y,z,pose='stand',legs,sheets,weight=1,seatAngle=null) {
    pressure(x,y,z,seatAngle==null?0:weight)
    puzzle.visible=under.visible=pose!=='cube'
    plates.cup.visible=pose!=='drink'
    plates.dinner.visible=pose!=='dine'
    shade.visible=!legs&&(!sheets||sheets.y<.37)&&weight>.01
    shade.material.opacity=.56*weight
    boots(legs)
    const perched=seatAngle!=null&&!sheets&&pose!=='kitchen'
    const back=perched?.139:0
    shade.position.set(x-back*Math.sin(seatAngle),sheets?H+.027:y,z-back*Math.cos(seatAngle))
    shade.rotation.set(-Math.PI/2,seatAngle||0,0,'YXZ')
    shade.scale.set(perched?.791:1.08,perched?.848:1.22,1)
  }
  function frame(camera,on=level,climbing=false,quality=true,life,time=0,dt=0) {
    if(level!==on)light(night,on)
    sea.update(time,night,quality&&life?.z< -3.84&&on===1&&!climbing)
    if(plates.cup.visible&&on===1)plates.brew(time)
    const facade=cut(camera,on,climbing,life)
    motes(time,on,quality&&!night&&!climbing&&(life?.z??0)>-3.79)
    retreat.frame(camera,life,time)
    bedroom.fitting(life,dt)
    illuminate()
    if(life){
      // 横跨门廊时只剖开正在遮挡的高物。保持原有轨迹，避免推开门时突然转动和推近。
      eye.set(life.x,life.y+.819,life.z)
      shell.frame(eye,camera.position)
      // 绿萝比墙面更靠近人。旋到显示器上方时只隐去壁架，不剖开整面墙。
      shelf.visible=!crosses(eye,camera.position,desk,.307,2.191,-.023,.77,1.31,2.645)
      hanging.visible=!crosses(eye,camera.position,island,0,2.607,0,.898,1.176,.898)
      fridge.visible=!crosses(eye,camera.position,cooler,0,1.121,0,1.296,2.602,1.256)
      ledge.visible=!crosses(eye,camera.position,ledge.position,0,2.709,0,1.958,1.042,.787)
    }
    const coast=on===1&&!climbing?smooth((-(life?.z??0)-2.77)/7.69):0
    const off=Math.round(coast*11.96*128)/128,base=climbing&&life?life.y:(on-1)*H
    const upstairs=smooth(base/H)
    warm.position.set(mix(-1.142,.58,upstairs),base+mix(2.473,2.364,upstairs),mix(1.654,-.027,upstairs))
    warm.intensity=night?mix(5.121,4.079,upstairs):.668
    warm.color.set(night?0xffb158:0xffcb89)
    sun.position.set(5.92+coast,base+5.91,-10.8-off)
    sun.target.position.set(coast,base+.34,.43-off)
    sun.intensity=night?.917:mix(5.04,3.16,coast)
    yard.frame(camera,life,time,facade)
    bedroom.silver.visible=Boolean(reflections&&on===2&&quality&&!climbing)
    bedroom.glass.visible=bedroom.silver.visible&&camera.position.z> -3.16&&camera.position.x<.154
    sheen.visible=Boolean(reflections&&on===1&&quality&&!climbing&&camera.position.y<5&&coast<.26)
    sheen.material.uniforms.power.value=night?.186:.205
  }
  function dispose() {
    sun.shadow.dispose()
    sea.dispose()
    bedroom.silver.dispose();bedroom.glass.dispose();sheen.dispose()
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
        // 先在反射纹理的小尺寸层级滤掉细小的灯芯，再沿木纹作椭圆散射。
        // 防止点状高光变成一圈会随视点跳动的副本。
        vec3 c=vec3(0.);
        float weight=0.;
        for(int i=-3;i<=3;i++){
          float a=float(i);
          float k=1.-.089*a*a;
          c+=k*min(vec3(1.85),textureLod(tDiffuse,uv+vec2(.00018,.0123)*a,2.625).rgb);
          weight+=k;
        }
        c/=weight;
        float fresnel=pow(max(0.,1.-abs(normalize(ray).y)),2.);
        float glow=dot(c,vec3(.35,.47,.18));
        gl_FragColor=vec4(c*vec3(1.064,1.018,.956),power*(.32+fresnel+.75*min(1.,glow)));
        #include <colorspace_fragment>
      }`
  }
  const mesh=new T.Reflector(new T.PlaneGeometry(11.39,7.695),{
    shader,textureWidth:512,textureHeight:320,multisample:0,clipBias:.0001,
  })
  const reflected=mesh.getRenderTarget().texture
  reflected.generateMipmaps=true
  reflected.minFilter=new T.CanvasTexture().minFilter // 与引擎的三线性缩小过滤一致。
  mesh.material.transparent=true;mesh.material.depthWrite=false;mesh.rotation.x=-Math.PI*.5
  mesh.position.y=.0018;mesh.name='地板清漆';mesh.visible=false
  parent.add(mesh)
  return mesh
}
