// 只接收由本机主进程核过长度和散列的嵌入式 GLB。可选模型在用户数据区，缺失时用内置造型。
import {T} from './loft-forms.mjs'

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
  // 原有动作保留，场景、衣饰、手持物继续按原层级更新。仅替换角色的外观。
  scene.traverse(o=>{
    if(!o.isMesh||attachable(o))return
    o.layers.disableAll()
  })
  scene.add(model)
  const cloth=scene.getObjectByName('鲸纹围裙与百褶裙')
  const layers=['Eyes','Lashes','Brows','Voice'].map(k=>[surfaces[k],scene.getObjectByName(k)])
  pet.surfaces=surfaces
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
  pet.soleHeight=()=>{
    pet.root.updateWorldMatrix(true,false)
    inverse.copy(pet.root.matrixWorld).invert()
    let low=Infinity
    for(const {points,slot} of soles){
      const node=bones[slot]
      node.updateWorldMatrix(true,false)
      const e=target.multiplyMatrices(inverse,node.matrixWorld).multiply(skeleton.boneInverses[slot]).elements
      for(let i=0;i<points.length;i+=3){
        low=Math.min(low,e[1]*points[i]+e[5]*points[i+1]+e[9]*points[i+2]+e[13])
      }
    }
    return low
  }
  pet.syncExpression=()=>{
    for(const [active,original] of layers){
      for(const [name,j] of Object.entries(original.morphTargetDictionary))
        active.morphTargetInfluences[active.morphTargetDictionary[name]]=original.morphTargetInfluences[j]
    }
  }
  return (fold=0)=>{
    pet.syncExpression()
    for(const {bone,pivot,upper,length,lower} of sleeves){
      const extension=(upper.scale.y/length)*(pivot===upper?1:pivot.scale.y/lower)
      const width=Math.min(1.07,Math.max(.61,.19+.81/extension))
      bone.scale.set(width,1,width)
    }
    for(const o of locks)o.morphTargetInfluences[o.morphTargetDictionary.Tuck]=fold
    for(const o of panels){
      const {Seat,Sway}=o.morphTargetDictionary
      o.morphTargetInfluences[Seat]=cloth.morphTargetInfluences[0]
      o.morphTargetInfluences[Sway]=cloth.morphTargetInfluences[1]
    }
  }
}
