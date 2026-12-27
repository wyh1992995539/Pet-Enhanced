// 只给实际穿上的本机模型加材质层。所有坐标均固定在绑定姿势中，转头、
// 眨眼、半闭眼、星形与爱心都和原来的顶点一起运动，不用屏幕空间贴片。
import {T} from './loft-forms.mjs'

function varnish(material,name,vertex,fragment,eyelid){
  const m=material.clone()
  m.customProgramCacheKey=()=>name
  m.onBeforeCompile=shader=>{
    if(eyelid){
      shader.uniforms.eyeLight=eyelid
      shader.fragmentShader='uniform vec2 eyeLight;\n'+shader.fragmentShader
    }
    const [input,value]=vertex
    shader.vertexShader='varying vec3 vPet;\n'+input+'\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvPet='+value+';')
    shader.fragmentShader='varying vec3 vPet;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',fragment+'\n#include <opaque_fragment>')
  }
  return m
}

// 眼白、虹膜、下反光和三个小高光分别占据独立环。保留上层已有的表情形变，
// 把原本一大块不透明的下反光改成水蓝的内圈、焦散和两个很小的窗光点。
function glass(eye){
  const p=eye.geometry.attributes.position
  if(p.count!==9020)return ()=>{}
  const eyelid={value:new T.Vector2(1,1)}
  const data=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const a=i%4510,x=p.getX(i)
    data[3*i]=x/(.01255*.932)-16.37*Math.sign(x)
    data[3*i+1]=(128.85-p.getY(i)/.01255)/.875
    data[3*i+2]=(a<1292?0:a<3214?1:a<3538?2:3)+(x<0?4:0)
  }
  eye.geometry.setAttribute('iris',new T.BufferAttribute(data,3))
  eye.material=varnish(eye.material,'harbor_eye',['attribute vec3 iris;','iris'],`
    vec3 ink=mix(outgoingLight,diffuseColor.rgb,.855);
    float layer=mod(vPet.z,4.);
    float openEye=vPet.z>3.5?eyeLight.x:eyeLight.y;
    float daylight=smoothstep(.076,.747,openEye);
    if(layer>.5 && layer<2.5) {
      vec2 q=vPet.xy;
      // 眼睑降下时，角膜上的窗光先被遮住，虹膜暗部略向下移。
      q.y-=1.927*(1.-daylight);
      float edge=pow(pow(abs(q.x/6.14),2.9)+pow(abs((q.y+.47)/7.62),2.9),.34483);
      float ring=length((q+vec2(0.,1.19))/vec2(3.27,4.34));
      float low=smoothstep(-1.72,6.62,q.y+.45*abs(q.x));
      vec3 tint=mix(vec3(.025,.035,.131),vec3(.054,.153,.506),smoothstep(-5.8,1.83,q.y));
      tint=mix(tint,vec3(.175,.578,.867),low*low);
      float angle=atan(q.x,q.y+1.19);
      tint+=vec3(.02,.095,.13)*smoothstep(.23,1.,low)*
        (.44*sin(angle*23.)+.33*sin(angle*34.+1.7)+.28*sin(angle*46.-.84));
      tint=mix(tint,vec3(.016,.023,.084)+vec3(.017,.014,.085)*low,1.-smoothstep(.65,1.,ring));
      tint+=vec3(.061,.11,.18)*exp(-pow(9.*abs(ring-1.035),2.))*low;
      tint*=1.-.62*smoothstep(.835,1.015,edge);
      tint=mix(tint,vec3(.013,.017,.061),.81*smoothstep(.955,1.015,edge));
      vec2 ray=q-vec2(1.68,-3.13);
      tint+=vec3(.13,.132,.22)*exp(-dot(ray,ray)*.45);
      float spark=1.-smoothstep(.32,.68,length(q-vec2(2.48,-2.72)));
      spark+=1.-smoothstep(.38,.75,length(q-vec2(2.63,3.05)));
      spark+=1.-smoothstep(.09,.38,length(q+vec2(2.82,2.64)));
      tint+=vec3(.75,.8,.88)*spark*daylight;
      if(layer>1.5) {
        vec2 shine=(q-vec2(-.98,4.52))/vec2(1.15,.83);
        tint+=vec3(.59,.43,.37)*exp(-dot(shine,shine));
        tint+=vec3(.19,.18,.13)*exp(-abs(q.y-5.14+.21*q.x*q.x)*1.95);
      }
      ink=mix(tint,ink,layer>1.5?.036:.145);
    }
    float lit=layer<.5?smoothstep(.036,.418,openEye):daylight;
    outgoingLight=mix(vec3(.031,.041,.115)+ink*vec3(.152,.117,.129),ink,lit);
  `,eyelid)
  return ({lid=1,feeling}={})=>{
    const opening=lid*(1-(feeling?.close||0))
    eyelid.value.set(opening*(1-(feeling?.wink||0)),opening)
  }
}

// 冷色发束的双层反射带。第一层随弧线走，第二层由法线和观察方向调制。
// 保留蓝发贴图的手绘明暗和烘焙阴影，白头饰、星扣与蝴蝶结不改色。
const sheen=`
  vec3 dye=diffuseColor.rgb;
  float hair=smoothstep(.015,.058,dye.b-dye.r)*(1.-smoothstep(.38,.68,dye.g));
  float pixelSpan=length(fwidth(vPet));
  if (hair>.002) {
    vec3 p=vPet;
    vec3 viewRay=normalize(vViewPosition);
    float edge=1.-abs(dot(normal,viewRay));
    // 侧逆光时仅保留通透的蓝色轮廓。白色镜面高光到发片边缘会碎成断线。
    vec3 fiber=outgoingLight-reflectedLight.directSpecular*(.54+.44*smoothstep(.29,.8,edge));
    float rim=smoothstep(.42,.93,edge);
    fiber=mix(fiber,min(fiber,1.57*dye+.009),.72*rim);
    float lightness=dot(fiber,vec3(.27,.54,.19));
    float faceLight=smoothstep(.009,.116,lightness);
    float front=smoothstep(-.075,.245,p.z);
    float tip=1.-smoothstep(.61,1.496,p.y);
    float back=1.-front;
    float drift=p.x-.098*sin(p.y*4.03+p.z*2.15)*back-.185*p.x*(1.87-p.y)*front;
    float w=drift+sin(6.5*p.y+drift*4.1)*.021+sin(p.z*6.)*.023;
    float thread=sin(111.*w+.41*sin(w*37.))*sin(43.*w+2.)*.37+.52*sin(49.*w+1.88)+.22*sin(171.*w);
    float hilite=p.y-1.962-.32*p.x*p.x+.045*normal.y+.048*normal.x+.021*sin(24.*w)+back*.032;
    float wide=exp(-pow(abs(hilite)*7.76,2.));
    float blade=exp(-pow(abs(hilite+.014*thread)*29.,2.));
    float gloss=pow(max(0.,1.-abs(normal.x+.018)*.85),3.);
    float shine=(.112*wide+.085*blade)*(.41+.59*gloss)*(.85+.42*thread);
    shine+=.058*exp(-pow(abs(hilite+.119)*84.,2.))*gloss*gloss;
    float fly=smoothstep(2.358,2.561,p.y);
    float wave=smoothstep(.34,.89,normal.y*.52+.54)*fly;
    // 在弯曲的亮带上分出不等宽的发丝。像素不足以表示单根时平滑退回整束的明暗。
    float split=w+.0048*sin(w*58.+1.78*p.y)+.0032*sin(w*112.);
    float crisp=1.-smoothstep(.006,.022,pixelSpan);
    float tuft=smoothstep(.38,1.,sin(split*39.+.17)*.64+.36*cos(67.*split));
    float brush=smoothstep(.64,1.,cos(split*201.+sin(61.*split)))*(.27+.73*tuft);
    float ribbon=exp(-pow(abs(hilite-.036*thread)*17.,2.));
    shine+=(.187*tuft+.101*brush*crisp)*ribbon*(.61+.39*back);
    vec3 col=fiber*vec3(.823,.96,1.147);
    col*=1.+crisp*(.071*brush-.019)*(.4+wide+.27*back);
    col+=vec3(.018,.036,.065)*smoothstep(.009,.15,dye.b)*tip*back;
    col*=1.+(.037+.025*wide)*thread;
    col+=vec3(.015,.048,.111)*tip;
    col+=vec3(.484,.665,1.)*(shine+.082*wave)*faceLight;
    col+=vec3(.032,.078,.17)*smoothstep(.22,.99,edge)*(.65+tip)*faceLight;
    col+=vec3(.162,.318,.51)*exp(-pow(abs(p.y-.88)*9.,2.))*.12*tip*gloss;
    outgoingLight=mix(outgoingLight,col,hair);
  }
`

export function silk(parts){
  const strands=parts.Ringlets
  strands.material=varnish(strands.material,'harbor_hair',['','position'],sheen)
  const m=varnish(parts.Mantle.material,'harbor_silk',['','position'],sheen)
  for(const name of ['Porcelain','Mantle','Crest','Cascade','Tide_L','Tide_R']){
    if(parts[name])parts[name].material=m
  }
  return glass(parts.Eyes)
}
