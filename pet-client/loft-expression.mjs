import {T,smooth} from './loft-forms.mjs'

// 同一张脸连续眨眼、咀嚼与说话。坐标用原图集正脸区域的双倍像素，便于手工标定眼角。
// 复用睁眼材质，避免低分辨率的替换脸让发丝闪烁，也避免半闭眼贴图在睡眠时露出虹膜。
const paint=`
  vec2 p=(vMapUv-vec2(.506,0.))*vec2(3072.,1536.);
  float y=640.-p.y, x=abs(p.x);
  float a=(x-175.)/119.;
  vec3 cream=vec3(.985,.827,.72);
  vec3 ink=vec3(.049,.014,.022);
  if(lids.x<.999 && x>46. && x<365. && y>112. && y<480.){
    float inner=116.-38.*smoothstep(145.,244.,y)-10.*smoothstep(245.,319.,y);
    float outer=238.+109.*smoothstep(124.,232.,y)-29.*smoothstep(260.,399.,y);
    float mask=smoothstep(inner-14.,inner,x)*(1.-smoothstep(outer,outer+15.,x))
       *smoothstep(119.,139.,y)*(1.-smoothstep(439.,474.,y));
    float curve=mix(-36.,42.,lids.z);
    float at=mix(329.+curve*(a*a-.62),153.+45.*a*a,lids.x);
    float weight=(1.-smoothstep(at+6.,at+18.,y))*(1.-smoothstep(.73,1.,lids.x));
    if(lids.x<.01)weight=1.;
    vec3 skin=mix(cream,vec3(.96,.60,.53),smoothstep(342.,481.,y)*smoothstep(80.,213.,x));
    outgoingLight=mix(outgoingLight,skin,mask*weight);
    float stroke=(1.-smoothstep(11.,18.,abs(y-at)+a*a*9.))*(1.-smoothstep(.91,1.06,abs(a)));
    stroke=max(stroke,(1.-smoothstep(3.,9.,abs(y-at+max(0.,a-.68)*60.)))*smoothstep(.56,.79,a)*(1.-smoothstep(.83,.96,a)));
    outgoingLight=mix(outgoingLight,ink,stroke*(1.-smoothstep(.74,1.,lids.x)));
  }
  if(x<65. && y>451. && y<594.){
    float t=p.x/34.;
    float center=510.-14.*t*t;
    float open=lids.y;
    float d=length(vec2(t,(y-center)/(7.+open*38.)));
    float mask=(1.-smoothstep(18.,33.,abs(y-510.)))*(1.-smoothstep(14.,28.,x));
    outgoingLight=mix(outgoingLight,cream,mask*.97);
    vec3 mouth=mix(vec3(.21,.035,.049),vec3(.98,.29,.31),smoothstep(0.,24.,y-center)*open);
    outgoingLight=mix(outgoingLight,mouth,1.-smoothstep(.73,1.06,d));
  }
`

export function expression(n){
  // 拉平眼睛下方的突折，让下巴向前圆转，连同描边一起调整。
  const seen=new Set()
  for(const i of [3,4,5,6,7,8]){
    const geo=n[i].geometry
    if(seen.has(geo))continue
    seen.add(geo)
    const pos=geo.attributes.position
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
      const lower=smooth((-y-.213)/.17),front=smooth((z+.025)/.244)
      const boost=lower*front
      pos.setXYZ(j,x*(1+boost*.067),y-.022*boost,z+boost*.089+.014*front*Math.exp(-(((y+.179)/.062)**2)))
    }
    pos.needsUpdate=true
    geo.computeVertexNormals()
  }
  const lids={value:new T.Vector3(1,0,0)}
  n[3].material.onBeforeCompile=shader=>{
    shader.uniforms.lids=lids
    shader.fragmentShader='uniform vec3 lids;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',paint+'\n#include <opaque_fragment>')
  }
  return ({lid,mouth,smile})=>lids.value.set(lid,[0,.285,.64,1][mouth]??0,+smile)
}
