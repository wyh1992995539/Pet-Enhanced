// Blender 形态键控制眼睑、睫毛、瞳孔及口型。不同表情共用同一张曲面。
import {clamp} from './loft-forms.mjs'
export function expression(scene){
  const channels=['Eyes','Lashes','Voice','Brows'].map(name=>{
    const o=scene.getObjectByName(name)
    if(!o?.morphTargetDictionary)throw Error('缺少表情曲面 '+name)
    return [o.morphTargetInfluences,Object.entries(o.morphTargetDictionary)]
  })
  const seen=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m||seen.has(m)||!m.name.startsWith('Pearl_'))return
    seen.add(m)
    // 让角色接收小屋的光色，给阴影面保留足够的局部色，避免蓝色发丝在逆光中变灰。
    const crisp=['Pearl_Ink','Pearl_Eye'].includes(m.name)
    const silk=m.name==='Pearl_Hair'||m.name==='Pearl_Tail'
    const fabric=m.name.startsWith('Pearl_Fabric')
    const keep=crisp?'0.80':silk?'0.54':'0.48'
    // 让发束沿切线方向形成细而柔和的暗边。轮廓来自真实法线，转头时光斑跟着发束走。
    const edging=silk?`
      float cosine = abs(dot(normal, normalize(vViewPosition)));
      float edge = 1.0 - smoothstep(0.023, 0.31, cosine);
      float rim = 1.0 - smoothstep(0.09, 0.46, abs(cosine - 0.40));
      outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.16,0.19,0.32),edge);
      outgoingLight += diffuseColor.rgb*vec3(0.073,0.085,0.11)*rim*max(0.0,normal.y*0.61+0.29);
    `:fabric?`
      float pearl = smoothstep(0.50,0.90,min(diffuseColor.r,diffuseColor.g));
      outgoingLight += vec3(0.005,0.055,0.082)*pearl;
      float mark = smoothstep(0.56,0.88,diffuseColor.b) * (1.0 - smoothstep(0.21,0.58,diffuseColor.r));
      outgoingLight = mix(outgoingLight,vec3(0.15,0.31,0.76),mark*0.55);
    `:''
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = mix(outgoingLight, diffuseColor.rgb, '+keep+');\n'+edging+'\n#include <opaque_fragment>')
    }
    m.customProgramCacheKey=()=>crisp?'pearl-ink':silk?'pearl-silk':fabric?'pearl-cloth':'pearl-satin'
  })
  return ({lid=1,mouth=0,smile=false},look=0)=>{
    const close=1-clamp(lid)
    const values={Joy:smile?close:0,Blink:smile?0:close,Glance:clamp(look/3,-1,1)*lid,
      Open:mouth===1?.34:mouth===2?.87:0,Round:mouth===3?.94:0,Smile:smile?.86:mouth?.12:.042}
    // 眼白、虹膜和高光按眼睑实际扫过的区域收进皮肤，眼线仍按完整轨迹移动。
    const knots=[0,.32,.62,.84,1],names=smile?['','Glee1','Glee2','Glee3','Joy']:['','Doze1','Doze2','Doze3','Blink']
    const segment=close<.32?0:close<.62?1:close<.84?2:3
    const u=(close-knots[segment])/(knots[segment+1]-knots[segment])
    const iris={Glance:values.Glance*lid,[names[segment]]:1-u,[names[segment+1]]:u}
    for(const [weights,keys] of channels){
      const state=weights===channels[0][0]?iris:values
      for(const [label,i] of keys)weights[i]=state[label]??0
    }
  }
}
