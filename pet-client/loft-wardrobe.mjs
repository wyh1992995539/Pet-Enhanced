// 只接收由本机主进程核过长度和散列的嵌入式 GLB。可选模型在用户数据区，缺失时用内置造型。
import {T,smooth} from './loft-forms.mjs'
import {PET_SCALE,treadAt} from './loft-stride.mjs'
import {known} from './loft-layout.mjs'
import {silk} from './loft-silk.mjs'
import {tendrils} from './loft-locks.mjs'

const tools=new Set(['OpenBook','Gamepad','WateringCan','Pencil'])
function attachable(o){
  for(let a=o;a;a=a.parent)if(tools.has(a.name)||/^(Hand(_1)?)$/.test(a.name))return true
  return false
}
export async function fitLocal(pet,scene,bytes){
  if(!bytes)return null
  const loader=new T.GLTFLoader()
  loader.register(parser=>{
    parser.textureLoader=new T.TextureLoader(loader.manager)
    return {name:'LocalEmbeddedImages'}
  })
  const {scene:model,parser}=await loader.parseAsync(bytes,'')
  const spec=parser.json.extras
  if(spec?.format!=='pet-loft-local-1'||!Array.isArray(spec.drivers))throw Error('造型格式不符')
  const bones=spec.drivers.map(name=>scene.getObjectByName(name))
  if(bones.some(o=>!o))throw Error('动作关节不匹配')
  pet.root.updateMatrixWorld(true)
  // 延长肩至手腕的距离时，只沿手臂轴拉伸袖管，保留袖口和金边的宽度。
  const sleeves=[]
  for(const [i,name] of spec.drivers.entries()){
    if(!/^(Arm|Elbow)[LR]$/.test(name))continue
    const pivot=bones[i],upper=name.startsWith('Arm')?pivot:pivot.parent
    const bone=new T.Group()
    pivot.add(bone)
    bone.updateMatrixWorld(true)
    sleeves.push({bone,pivot,upper,length:upper.scale.y,lower:pivot===upper?1:pivot.scale.y})
    bones[i]=bone
  }
  const skeleton=new T.Skeleton(bones,bones.map(o=>o.matrixWorld.clone().invert()))
  const surfaces=Object.create(null)
  const rests=[],tucks=[]
  const panels=[],locks=[]
  model.traverse(o=>{
    if(!o.isMesh)return
    const id=o.userData.localName
    if(!o.isSkinnedMesh||!id||surfaces[id])throw Error('造型分区缺失或重名')
    surfaces[id]=o
    if(/^Palm_/.test(id))o.visible=false
    o.castShadow=true
    o.frustumCulled=false
    if(o.material.map)o.material.map.anisotropy=4
    o.bind(skeleton,new T.Matrix4())
    if(o.morphTargetDictionary?.Tuck!=null)locks.push(o)
    if(o.morphTargetDictionary?.Seat!=null)panels.push(o)
  })
  for(const k of ['Frock','Mantle','Tide_L','Tide_R','Palm_L','Palm_R','Mary_L','Mary_R','Caudal']){
    if(!surfaces[k])throw Error('缺少活动部件 '+k)
  }
  // 瞳孔与睫毛自行保留色相，避免半边脸迎光时眼球发灰。
  for(const m of new Set(['Eyes','Lashes','Brows','Voice','Skin'].map(k=>surfaces[k].material))){
    const ink=m.name==='Harbor_Ink'
    if(!ink)m.side=T.FrontSide
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = mix(outgoingLight,diffuseColor.rgb,'+(ink?'0.855':'0.315')+');\n#include <opaque_fragment>')
    }
    m.customProgramCacheKey=()=>ink?'harbor_ink':'harbor_skin'
  }
  const breeze=tendrils(surfaces,spec.drivers)
  locks.push(surfaces.Ringlets)
  const eyeLight=silk(surfaces)
  // 原有动作保留，场景、衣饰、手持物继续按原层级更新。仅替换角色的外观。
  scene.traverse(o=>{
    if(!o.isMesh||attachable(o))return
    o.layers.disableAll()
  })
  scene.add(model)
  const cloth=scene.getObjectByName('鲸纹围裙与百褶裙')
  const layers=['Eyes','Lashes','Brows','Voice'].map(k=>[surfaces[k],scene.getObjectByName(k)])
  pet.surfaces=surfaces
  // 用实际的卧姿和坐姿拟合接触形变。初次载入时将世界空间的位移沿骨骼
  // 混合矩阵的对应行投回原网格，此后只需更新权重，不逐帧重算蒙皮。
  function fit(parts,channel,axis,displacement,affected){
    pet.root.updateMatrixWorld(true)
    const root=new T.Matrix4().copy(pet.root.matrixWorld).invert(),p=new T.Vector3()
    for(const o of parts){
      if(!o)continue
      const g=o.geometry,{position,skinIndex,skinWeight}=g.attributes
      const prefix=root.clone().multiply(o.matrixWorld).multiply(o.bindMatrixInverse)
      const planes=bones.map((bone,i)=>prefix.clone().multiply(bone.matrixWorld)
        .multiply(skeleton.boneInverses[i]).multiply(o.bindMatrix).elements)
      const shift=new Float32Array(position.count*3)
      let any=false
      for(let j=0;j<position.count;j++){
        o.getVertexPosition(j,p).applyMatrix4(o.matrixWorld).applyMatrix4(root).multiplyScalar(PET_SCALE)
        const offset=displacement(p)
        if(Math.abs(offset)<.00001)continue
        let a=0,b=0,c=0
        for(let k=0;k<4;k++){
          const wt=skinWeight.getComponent(j,k)
          if(!wt)continue
          const e=planes[skinIndex.getComponent(j,k)]
          a+=wt*e[axis];b+=wt*e[4+axis];c+=wt*e[8+axis]
        }
        const d=offset/(PET_SCALE*Math.max(.01,a*a+b*b+c*c))
        shift[j*3]=a*d;shift[j*3+1]=b*d;shift[j*3+2]=c*d
        any=true
      }
      if(!any)continue
      const attr=new T.BufferAttribute(shift,3)
      attr.name=channel
      g.morphTargetsRelative=true
      g.morphAttributes.position??=[]
      o.morphTargetInfluences??=[]
      o.morphTargetDictionary??={}
      o.morphTargetDictionary[channel]=g.morphAttributes.position.length
      g.morphAttributes.position.push(attr)
      o.morphTargetInfluences.push(0)
      affected.push(o)
    }
  }
  pet.fitPillow=()=>{
    const parts=['Frock','Lining_0','Caudal','Lining_6','Cascade','Tide_L','Tide_R','Mantle','Ringlets']
    fit(parts.map(k=>surfaces[k]),'Pillow',1,p=>{
      const pressure=Math.exp(-((p.x/.471)**2)-(((p.z+.473)/.296)**2))
      const lift=.726+.133*pressure-known.sleep.base-p.y
      return lift<-.018?0:.903*(lift<.018?(lift+.018)**2/.072:lift)
    },rests)
    delete pet.fitPillow
  }
  pet.fitSkirt=()=>{
    // 前摆逐渐收拢在膝盖上。中心保留弧度，靠桌沿的两层花边一起弯曲。
    fit(panels,'Lap',2,p=>{
      const front=Math.max(0,p.z-.138)
      const free=.077+.008*smooth(Math.abs(p.x)/.208)
      return free*Math.tanh(front/free)-front
    },tucks)
    delete pet.fitSkirt
  }
  // 两层褶边都从各自原有顶点生成，腰线、花纹及纽扣不动。上台阶时收住
  // 前摆，下台阶时后摆不扫到前一阶。只作用于本次加载的几何体。
  for(const panel of panels){
    const g=panel.geometry,pos=g.attributes.position
    const result=new Float32Array(pos.count*3)
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
      const hem=smooth((1.063-y)/.502)
      const front=smooth((z+.172)/.54)
      result[3*j]=x*.027*hem
      result[3*j+1]=(.076+.073*front)*hem*(.88+.12*Math.cos(x*7.5))
      result[3*j+2]=-.113*z*hem
    }
    const tuck=new T.BufferAttribute(result,3)
    tuck.name='Tread'
    panel.morphTargetDictionary.Tread=g.morphAttributes.position.length
    g.morphAttributes.position.push(tuck)
    panel.morphTargetInfluences.push(0)
  }
  // 预览的原始步行动画按另一双鞋烘焙。这里只取脚踝完整驱动的鞋底顶点，
  // 在当前角色坐标系里找支撑脚，补偿两双鞋的前掌与后跟高度差。
  const soles=['L','R'].map(tag=>{
    const {position,skinIndex,skinWeight}=surfaces['Mary_'+tag].geometry.attributes
    const slot=spec.drivers.indexOf('Ankle_'+tag),points=[]
    for(let i=0;i<position.count;i++){
      if(skinIndex.getX(i)===slot&&skinWeight.getX(i)===1)
        points.push(position.getX(i),position.getY(i),position.getZ(i))
    }
    return {points:new Float32Array(points),slot}
  })
  const inverse=new T.Matrix4(),target=new T.Matrix4()
  pet.soleHeight=footing=>{
    pet.root.updateWorldMatrix(true,false)
    inverse.copy(pet.root.matrixWorld).invert()
    let low=Infinity
    const dx=footing?-Math.sin(footing.yaw)*PET_SCALE:0,dz=footing?Math.cos(footing.yaw)*PET_SCALE:0
    for(const {points,slot} of soles){
      const node=bones[slot]
      node.updateWorldMatrix(true,false)
      const e=target.multiplyMatrices(inverse,node.matrixWorld).multiply(skeleton.boneInverses[slot]).elements
      for(let i=0;i<points.length;i+=3){
        const x=points[i],y=points[i+1],z=points[i+2]
        let local=e[1]*x+e[5]*y+e[9]*z+e[13]
        if(footing){
          const d=footing.z+dx*(e[0]*x+e[4]*y+e[8]*z+e[12])+dz*(e[2]*x+e[6]*y+e[10]*z+e[14])
          local+=(footing.y-treadAt(d))/PET_SCALE
        }
        low=Math.min(low,local)
      }
    }
    return low
  }
  pet.syncExpression=()=>{
    eyeLight(pet.faceState)
    for(const [active,original] of layers){
      for(const [name,j] of Object.entries(original.morphTargetDictionary))
        active.morphTargetInfluences[active.morphTargetDictionary[name]]=original.morphTargetInfluences[j]
    }
  }
  return (fold=0,state={})=>{
    pet.syncExpression()
    breeze(state)
    for(const {bone,pivot,upper,length,lower} of sleeves){
      const extension=(upper.scale.y/length)*(pivot===upper?1:pivot.scale.y/lower)
      const width=Math.min(1.07,Math.max(.61,.19+.81/extension))
      bone.scale.set(width,1,width)
    }
    for(const o of locks)o.morphTargetInfluences[o.morphTargetDictionary.Tuck]=fold
    for(const o of rests)o.morphTargetInfluences[o.morphTargetDictionary.Pillow]=smooth(((state.nap||0)-.378)/.622)
    const lap=state.seat==='dine'?1:state.seat==='desk'?.623:0
    for(const o of tucks)o.morphTargetInfluences[o.morphTargetDictionary.Lap]=lap*(state.sit||0)
    for(const o of panels){
      const {Seat,Sway,Tread}=o.morphTargetDictionary
      o.morphTargetInfluences[Seat]=cloth.morphTargetInfluences[0]
      o.morphTargetInfluences[Sway]=cloth.morphTargetInfluences[1]
      o.morphTargetInfluences[Tread]=state.climb&&state.walk?state.walk*(.92+.08*Math.sin(2*(state.step||0)-.77)):0
    }
    if(state.footing&&state.walk){
      // 足跟和鞋尖滚动时在同一帧内校准鞋楦的弧度差，不累积位移。
      const correction=.00065/PET_SCALE-pet.soleHeight(state.footing)
      pet.pelvis.position.y+=Math.max(-.014,Math.min(.014,correction))*state.walk
    }else if(state.crouch>.0001||state.walk>0&&state.walk<1||state.pace?.turn){
      // 起步与蓄力先弯膝，足尖到足跟的支撑点在移动。只补足低于地面的距离。
      const lift=.0007/PET_SCALE-pet.soleHeight()
      pet.pelvis.position.y+=Math.max(0,Math.min(.024,lift))
    }
  }
}
