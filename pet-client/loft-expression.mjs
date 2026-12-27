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
  return ({lid=1,mouth=0,smile=false,feeling:f,speaking,pulse=1},look=0)=>{
    const close=1-clamp(lid)*(1-clamp(f?.close||0))
    const joy=f?clamp(f.joy||0):+smile
    const gaze=clamp(look/3+(f?.look||0),-1,1)
    const eyes=eyeKeys(close,joy,gaze)
    const open=mouth===1?.34:mouth===2?.87:0,round=mouth===3?.94:0
    const v=speaking?.58+.42*pulse:1
    const values={...eyes.line,Open:f&&!speaking?Math.max(open,f.open||0):open*v,
      Round:f&&!speaking?f.round||0:round*v,Smile:f?clamp(.042+(f.grin||0)*.92):smile?.86:mouth?.12:.042}
    if(f){
      // 避免开口、圆唇和嘴角三者同时满权重，笑着说话仍能看清元音。
      const size=Math.max(1,values.Open+values.Round)
      values.Open/=size;values.Round/=size
      values.Smile*=1-.63*(values.Open+values.Round)
    }
    for(const [weights,keys] of channels){
      const state=weights===channels[0][0]?eyes.iris:values
      for(const [label,i] of keys)weights[i]=state[label]??0
    }
    if(!f)return
    const wink=clamp(f.wink||0)
    const other=wink>0?eyeKeys(close+(1-close)*wink,joy+(1-joy)*wink,gaze):eyes
    return {f,close,other,speaking}
  }
}

// 眼白、虹膜和高光沿原有的四段眼睑轨迹收进皮肤。笑眼与休息时的眼弧可以连续混合。
const knots=[0,.32,.62,.84,1],doze=['','Doze1','Doze2','Doze3','Blink'],glee=['','Glee1','Glee2','Glee3','Joy']
export function eyeKeys(close,joy,gaze){
  const i=close<.32?0:close<.62?1:close<.84?2:3
  const u=(close-knots[i])/(knots[i+1]-knots[i])
  const iris={Glance:gaze*(1-close)**2}
  if(i){iris[doze[i]]=(1-u)*(1-joy);iris[glee[i]]=(1-u)*joy}
  iris[doze[i+1]]=u*(1-joy);iris[glee[i+1]]=u*joy
  return {iris,line:{Blink:close*(1-joy),Joy:close*joy}}
}
