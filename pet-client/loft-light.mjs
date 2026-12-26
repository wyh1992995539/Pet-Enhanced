import { T } from './loft-forms.mjs'

// 深度缓冲只在显卡内使用。还原视空间位置，估算近距离接触遮蔽，并给高亮处保留柔和的过渡。
const screen=`
varying vec2 coords;
void main() {
  coords=uv;
  gl_Position=vec4(position.xy,0.,1.);
}`
const light=`
varying vec2 coords;
uniform sampler2D surface;
uniform sampler2D depthMap;
uniform vec2 texel;
uniform vec2 frustum;
uniform vec2 limits;
uniform float strength;
uniform float night;
uniform mat4 cameraWorld;
uniform float floorY;
uniform float haze;
vec3 point(vec2 p){
  float z=textureLod(depthMap,p,0.).r;
  float d=limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
  return vec3((2.*p-1.)*frustum,-1.)*d;
}
vec3 tangent(vec3 here,vec2 v){
  vec3 a=point(coords+v)-here;
  vec3 b=here-point(coords-v);
  return abs(a.z)<abs(b.z)?a:b;
}
float contact(){
  vec3 origin=point(coords);
  if(origin.z< -18.)return 1.;
  vec3 n=cross(tangent(origin,vec2(texel.x,0.)),tangent(origin,vec2(0.,texel.y)));
  n*=inversesqrt(max(1e-22,dot(n,n)));
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 v=vec2(cos(jitter*6.28),sin(jitter*6.28));
  float s=0.;
  vec2 R=min(vec2(.131)*vec2(frustum.y/frustum.x,1.),-.196/(origin.z*frustum));
  for(int i=0;i<18;i++){
    float r=(float(i)+.68)/18.;
    vec2 sampleUV=coords+v*(texel*1.21+R*r*r);
    vec3 delta=point(sampleUV)-origin;
    float d2=dot(delta,delta);
    float hemi=max(dot(n,delta)*inversesqrt(.000002+d2)-.091,0.);
    s+=hemi*max(0.,1.-d2*4.9);
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  return max(.31,1.-s*(strength/18.));
}
// 从深度重建每个像素的观察射线，沿射线积分透过格窗的阳光。
float aperture(vec3 p){
  vec2 point=p.xy+vec2(.526,.494)*(p.z+3.77);
  float high=step(1.,floorY);
  vec2 frame=(point-vec2(mix(1.414,.54,high),mix(1.365,1.728,high)+floorY))
    /mix(vec2(1.905,1.365),vec2(1.745,.722),high);
  float lit=(1.-smoothstep(.873,1.002,abs(frame.x)))*(1.-smoothstep(.891,1.,abs(frame.y)));
  float bars=smoothstep(.024,.088,abs(fract(frame.x*2.)-.5));
  return lit*(.45+.55*bars);
}
vec3 lightVolume(){
  if(night>.5||haze==0.)return vec3(0.);
  vec3 eye=cameraWorld[3].xyz;
  vec3 ray=mat3(cameraWorld)*point(coords);
  float dist=min(16.,length(ray));
  ray=normalize(ray);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float density=0.;
  for(int i=0;i<10;i++){
    vec3 p=eye+ray*((float(i)+jitter)*dist*.1);
    float inside=step(abs(p.z),3.77)*step(abs(p.x),5.69)*step(floorY,p.y);
    density+=aperture(p)*inside*exp(-.248*(p.z+3.77));
  }
  float forward=pow(max(dot(ray,normalize(vec3(.526,.494,-1.))),0.),4.);
  return vec3(1.,.825,.583)*min(.169,density*dist*(.002+.0049*forward));
}
void main() {
  vec3 c=texture2D(surface,coords).rgb+lightVolume();
  float q=contact();
  gl_FragColor=vec4(c,q);
}`
const finish=`
varying vec2 coords;
uniform sampler2D shaded;
uniform vec2 texel;
uniform float night;
uniform sampler2D depthMap;
uniform vec2 limits;
uniform float focus;
float depth(vec2 p){
  float z=textureLod(depthMap,p,0.).r;
  return limits.x*limits.y/(limits.y-z*(limits.y-limits.x));
}
void main(){
  vec4 base=texture2D(shaded,coords);
  // 近景以头部为焦平面，保留手和道具的清晰度，远处家具采用柔和散焦。
  if(focus>0.&&focus<5.75){
    float z=depth(coords);
    float blur=smoothstep(.428,4.69,abs(z-focus))*(1.-smoothstep(2.63,5.75,focus));
    if(blur>.003){
      vec3 sum=base.rgb;
      float total=1.;
      vec2 dir=vec2(.84,.532);
      for(int j=0;j<15;j++){
        vec2 p=coords+texel*dir*blur*1.87*sqrt(float(j)+.75);
        float k=smoothstep(.193,.442,abs(depth(p)-focus));
        sum+=texture2D(shaded,p).rgb*k;total+=k;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      base.rgb=sum/total;
    }
  }
  float occ=base.a*2.,w=2.;
  vec3 bloom=vec3(0.);
  for(int i=0;i<8;i++){
    float a=float(i)*.785398;
    vec2 v=vec2(sin(a),cos(a));
    vec4 other=texture2D(shaded,coords+texel*v*1.86);
    float k=1.-.85*smoothstep(.04,.22,length(other.rgb-base.rgb));
    occ+=k*other.a;
    w+=k;
    vec3 g=texture2D(shaded,coords+texel*v*(3.1+float(i)*1.05)).rgb;
    bloom+=max(g-.719,0.)*.026;
  }
  float shade=occ/w;
  vec3 c=(base.rgb+bloom)*mix(vec3(.978,.974,1.025),vec3(1.01,1.,1.052),night);
  c*=mix(vec3(.044,.022,.016),vec3(1.),shade);
  vec3 excess=max(vec3(0.),c-.743);
  c=min(c,vec3(.743))+.257*(1.-exp(-excess*3.89));
  vec2 d=coords-.5;
  c*=1.055-.506*dot(d,d);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function createLightPass(renderer,camera){
  const gl=renderer.getContext()
  if(!gl.getExtension('EXT_color_buffer_float'))return null
  const screenScene=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const view=new T.WebGLRenderTarget(1,1,{samples:Math.min(renderer.capabilities.maxSamples,4),type:T.HalfFloatType})
  view.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const shade=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
  const texel={value:new T.Vector2(1,1)}
  const uniforms={surface:{value:view.texture},depthMap:{value:view.depthTexture},
    limits:{value:new T.Vector2(camera.near,camera.far)},frustum:{value:new T.Vector2()},
    strength:{value:2.069},cameraWorld:{value:camera.matrixWorld},floorY:{value:0},haze:{value:0},focus:{value:0},texel,shaded:{value:shade.texture},night:{value:0}}
  const make=fragmentShader=>new T.ShaderMaterial({vertexShader:screen,fragmentShader,uniforms,depthWrite:false,depthTest:false})
  const pass=make(light),grade=make(finish)
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),pass)
  plane.frustumCulled=false;screenScene.add(plane)
  const size=new T.Vector2()
  function draw(scene,night,focus=0,floorY=0,haze=true){
    uniforms.focus.value=focus;uniforms.floorY.value=floorY;uniforms.haze.value=haze?1:0
    renderer.getDrawingBufferSize(size)
    if(view.width!==size.x||view.height!==size.y){
      view.setSize(size.x,size.y);shade.setSize(size.x,size.y)
      texel.value.set(1/size.x,1/size.y)
    }
    const f=Math.tan(camera.fov*Math.PI/360)
    uniforms.frustum.value.set(camera.aspect*f,f)
    uniforms.night.value=night?1:0
    renderer.setRenderTarget(view);renderer.render(scene,camera)
    plane.material=pass;renderer.setRenderTarget(shade);renderer.render(screenScene,lens)
    plane.material=grade;renderer.setRenderTarget(null);renderer.render(screenScene,lens)
  }
  return {draw,dispose(){view.dispose();shade.dispose();plane.geometry.dispose();pass.dispose();grade.dispose()}}
}
