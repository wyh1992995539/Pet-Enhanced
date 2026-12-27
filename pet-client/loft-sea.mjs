import { T, group, mesh } from './loft-forms.mjs'
import { ranges } from './loft-ranges.mjs'
import { clouds } from './loft-clouds.mjs'
import { yachts, gulls, wakeCount } from './loft-sailing.mjs'
import { harbor } from './loft-harbor.mjs'
import { waterline } from './loft-coast.mjs'
import { skiffAt } from './loft-skiff.mjs'

export { waterline }
const {cos,sin}=Math
const noise=`
float hash(vec2 p){
  vec3 h=fract(p.xyx*vec3(.103,.0973,.1117));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float value(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}`

function skyDome(parent,uniforms){
  const m=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
    varying vec3 dir;
    void main(){
      dir=position;
      vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*dir,1.);
      gl_Position=clip.xyww;
    }`,
    fragmentShader:`
    ${noise}
    varying vec3 dir;
    uniform float clock;
    uniform float night;
    void main(){
      vec3 d=normalize(dir);
      float altitude=max(0.,d.y);
      vec3 sun=normalize(vec3(.424,.279,-1.));
      vec3 moon=normalize(vec3(-.248,.245,-1.));
      float g=length(d-sun);
      float b=length(d-moon);
      vec3 day=mix(vec3(.89,.916,.914),vec3(.284,.634,.987),1.-exp(-4.52*altitude));
      day=mix(day,vec3(.058,.237,.616),smoothstep(.14,.82,altitude));
      // 低空薄云，和近处有体积的积云分开运动。
      vec2 p=d.xz/(.086+altitude);
      p.x-=clock*.005;
      p+=vec2(.231,.184)*value(p*1.68);
      float cirrus=value(p*vec2(1.754,3.64))*.62+value(p*vec2(2.76,10.2))*.27+value(p*vec2(12.,31.))*.11;
      day=mix(day,vec3(1.,.968,.91),smoothstep(.52,.89,cirrus)*.39);
      day+=vec3(1.,.724,.447)*(.18*exp(-2.5*g)+.7*exp(-10.*g));
      day+=vec3(2.1,1.9,1.4)*(1.-smoothstep(.043,.0442,g));
      vec3 dark=mix(vec3(.159,.193,.344),vec3(.019,.047,.161),1.-exp(-6.32*altitude));
      dark=mix(dark,vec3(.004,.011,.063),smoothstep(.125,.71,altitude));
      // 通过接近天顶的投影压缩经线，星点有不同的半径、色温和微光。
      vec2 q=d.xz/(.84+max(-.112,d.y))*94.;
      float rnd=hash(floor(q));
      vec2 offset=vec2(hash(floor(q)+17.),hash(floor(q)-13.))-.5;
      vec2 delta=abs(fract(q)-.5-.482*offset);
      float radius=length(delta);
      float strength=smoothstep(.932,1.,rnd),twinkle=.72+.28*cos(clock*(1.793+.212*offset.y)+rnd*7821.);
      float stars=strength*(1.-smoothstep(.025,.075+.067*strength,radius));
      stars+=smoothstep(.996,1.,rnd)*(.42*exp(-radius*7.)+.327*exp(-min(delta.x,delta.y)*48.-radius*6.));
      dark+=mix(vec3(.61,.841,1.32),vec3(1.04,.884,.693),offset.x+.5)*stars*twinkle*smoothstep(.043,.26,altitude);
      dark+=vec3(.176,.161,.244)*pow(cirrus,4.4)+.093*vec3(.9,.96,1.4)*exp(-5.5*b)+vec3(.621,.566,.518)*exp(-19.*b);
      vec2 m=(d-moon).xy*31.;
      float mottling=.71*value(m*2.48)+.29*value(m*7.96);
      vec3 disk=mix(vec3(1.43,1.324,1.12),vec3(.665,.763,.934),smoothstep(.439,.942,mottling)*.679);
      disk*=1.-.28*smoothstep(.025,.0348,b)-.181*smoothstep(.184,.94,m.x-m.y*.549);
      dark=mix(dark,disk,1.-smoothstep(.0336,.0351,b));
      gl_FragColor=vec4(mix(day,dark,night),1.);
      #include <colorspace_fragment>
    }`
  })
  const sky=mesh(parent,new T.SphereGeometry(1,32,22),m)
  sky.name='天空与星月';sky.frustumCulled=false;sky.renderOrder=-25
  sky.castShadow=sky.receiveShadow=false
}
const waterShader={
 name:'HarborRipples',
 uniforms:{textureMatrix:{value:null},color:{value:null},tDiffuse:{value:null},night:{value:0},clock:{value:0},mirrored:{value:0},ships:{value:null}},
 vertexShader:`
   uniform mat4 textureMatrix;
   uniform float clock;
   varying vec3 pos;
   varying vec4 mirrorUV;
   void main(){
     vec3 p=position;
     p.z+=.022*sin(p.x*1.56+p.y*2.4+clock*1.44)+.016*sin(p.x*.73-p.y*1.56+clock*1.04);
     pos=(modelMatrix*vec4(p,1.)).xyz;
     mirrorUV=textureMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
 fragmentShader:`
   ${noise}
   uniform float night;
   uniform float clock;
   uniform float mirrored;
   uniform vec4 ships[${wakeCount}];
   uniform vec4 skiff;
   uniform sampler2D shoreline;
   uniform sampler2D tDiffuse;
   varying vec3 pos;
   varying vec4 mirrorUV;
   float swell(vec2 p,float t){
      return .55*value(p*vec2(.85,3.21)+vec2(t,-.413*t))+
        .29*value(mat2(.857,.515,-.515,.857)*p*vec2(2.1,6.16)-vec2(.48*t,t))+
        .16*value(p*vec2(3.93,12.41)+vec2(-t,.71*t));
   }
   void main(){
      vec3 ray=pos-cameraPosition;
      float D=length(ray);
      ray/=D;
      vec2 p=pos.xz;
      float t=clock*.48;
      float a=swell(p,t);
      float f=(a-.5);
      float r=value(p*vec2(3.7,21.3)+vec2(.87*t,-1.64*t));
      // 岛的高水线、木桩和浅滩各自起浪。留意小屋背面同样被海水包围。
      vec2 land=abs(p-vec2(0.,-2.612))-vec2(6.882,9.043);
      float edge=length(max(vec2(0.),land))+min(max(land.x,land.y),0.)-.534;
      float base=length((p-vec2(10.93,-39.67))*vec2(.87,1.147))-5.442;
      float mill=length((p-vec2(19.249,-18.526))*vec2(.87,1.19))-4.826;
      float pier=length((p-vec2(-13.663,-21.922))*vec2(.83,1.272))-4.678;
      float isle=length((p-vec2(-18.399,-19.206))*vec2(.887,1.19))-3.187;
      float coast=min(min(edge,base),min(mill,min(pier,isle)))+.36*value(p*1.61)+.25*sin(p.x*1.43+p.y*2.03);
      float offshore=37.;
      if(dot(p,p)>1249.){
        float span=float(textureSize(shoreline,0).x);
        float angle=fract(atan(p.x,-p.y)/6.2831853);
        float x=(angle*(span-2.)+1.5)/span;
        vec2 shore=textureLod(shoreline,vec2(x,.5),0.).rg;
        float radius=32.+64.*shore.r;
        float edge=abs(radius-length(p))+.327*f+sin(p.x*2.03+p.y*1.67)*.232;
        offshore=mix(offshore,edge,smoothstep(.798,.994,shore.g));
      }
      float depth=smoothstep(-.17,6.82,coast+f*.69);
      float tide=clamp(.7*depth+.3*smoothstep(5.,45.,D)+f*.126,0.,1.);
      vec3 c=mix(vec3(.078,.794,.774),vec3(.012,.334,.569),tide);
      c=mix(c,vec3(.031,.217,.445),smoothstep(12.,48.,D));
      c=mix(c,vec3(.091,.593,.631),.914*(1.-smoothstep(.227,5.456,offshore)));
      c*=mix(.94,1.13,smoothstep(.46,.64,a));
      c=mix(c,c*vec3(.118,.176,.344),night);
      // 斜视时才看见较远的天光。近岸能透出青绿浅滩。
      float rim=pow(1.-clamp(-ray.y,0.,1.),3.);
      vec2 coord=mirrorUV.xy/max(.000001,mirrorUV.w);
      vec2 flow=vec2(r-.5,f+(.5-r)*.11)*vec2(.012,.063)*(.52+rim);
      vec3 reflected=texture2D(tDiffuse,clamp(coord+flow,.002,.998)).rgb;
      float fade=smoothstep(.0,.046,min(min(coord.x,coord.y),min(1.-coord.x,1.-coord.y)));
      float fresnel=clamp(.119+.51*rim,0.,.64);
      c=mix(c,reflected,mirrored*fresnel*fade);
      float rip=smoothstep(.716,.738,a)*(1.-smoothstep(.753,.783,a))*.187;
      float swash=abs(fract(coast*.844+f*.67+clock*.22)-.5);
      float foam=(1.-smoothstep(.033,.114,swash))*(1.-smoothstep(.08,2.42,coast))+
        .63*(1.-smoothstep(.012,.34,coast+f*.84));
      foam*=.29+.831*smoothstep(.21,.76,.42*a+.58*r);
      float breaker=abs(fract(offshore*.615+t*.283+f*.65)-.5);
      foam+=.648*(1.-smoothstep(.061,.237,breaker))*(1.-smoothstep(.211,2.656,offshore))*(.459+r);
      if(p.y< -10. && p.y> -18. && abs(p.x)<4.5){
        vec2 local=p-skiff.xy;
        float u=dot(local,vec2(skiff.w,-skiff.z)),v=dot(local,skiff.zw);
        float d=abs(u)-.464*(1.-v*v*.351)*(1.+.156*v)+f*.08;
        float edge=1.-smoothstep(1.24,1.72,abs(v));
        foam+=edge*(1.-smoothstep(.012,.094,abs(d-.07)))*(.249+.43*r);
        c*=1.-edge*(1.-smoothstep(-.27,.37,d-.053))*.61;
        vec2 pile=vec2(abs(abs(p.x-1.414)-1.354),abs(fract((p.y+11.57)/1.132+.5)-.5)*1.132);
        float chop=value(p*21.+t*.711);
        float post=length(pile)+.079*f+.078*(chop-.5);
        float deck=(1.-smoothstep(1.424,1.917,abs(p.x-1.414+.05*r)))*smoothstep(-15.612,-15.,p.y);
        c*=1.-.427*deck;
        foam+=smoothstep(-15.5,-15.,p.y)*(.087+.54*chop*r)*(1.-smoothstep(.009,.045,abs(post-.158-.031*sin(t*4.+p.y*3.))));
      }
      // 每艘船的轴线就是尾迹位置。泡沫在艏部咬住水线，在后方逐渐散开。
      if(p.y< -6.){
        for(int i=0;i<${wakeCount};i++){
          vec4 boat=ships[i];
          vec2 rel=p-boat.xy;
          if(dot(rel,rel)>56.)continue;
          float u=abs(rel.x*boat.w-rel.y*boat.z),w=dot(rel,boat.zw);
          float edge=.522*(1.-w*w*.254)*(1.-.103*w);
          float travel=clamp((1.85-w)*.134,0.,1.);
          float cells=value(vec2(u*6.39,(w+clock*.74)*6.02));
          float back=(1.-smoothstep(.361,1.,travel))*(1.-smoothstep(1.56,2.05,w));
          float bow=(1.-smoothstep(.032,.196,abs(u-edge-.022+f*.12)))*smoothstep(-1.911,.346,w);
          float crest=.071+.28*(1.867-w)+.157*f;
          float trace=(1.-smoothstep(.038,.211+.29*travel,abs(u-crest)))*back;
          float flow=(1.-smoothstep(.034,.367+.376*travel,u))*back*smoothstep(1.12,2.16,-w);
          foam+=bow*(.47+.61*cells)+(.893*trace+.72*flow)*smoothstep(.162,.826,.58*cells+.42*r);
          c*=.593+.407*smoothstep(-.29,.393,u-edge-.187+f*.126);
        }
      }
      float streak=smoothstep(.58,.79,r+.58*f);
      vec2 sun=mix(vec2(.424,-1.),vec2(-.248,-1.),night);
      float across=length(normalize(ray.xz+.00001)-normalize(sun))+.087*(f-r);
      float glint=exp(-max(0.,across)*9.7)*(.069+streak+smoothstep(.81,.98,r)*1.15)*smoothstep(.19,.86,1.+ray.y);
      vec3 fog=mix(vec3(.59,.861,.95),vec3(.109,.145,.322),night);
      c=mix(c,fog,smoothstep(42.,137.,D)*.919);
      float far=1.-smoothstep(22.,81.,D);
      c+=mix(vec3(.944,.794,.58),vec3(.438,.56,.773),night)*glint;
      c+=mix(vec3(.911,1.,1.),vec3(.179,.367,.481),night)*far*(foam*.88+rip+.364*smoothstep(.976,1.,r+.193*f));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
   }`
}
export function makeSea(scene,canMirror,wake,shoreline){
  const geo=new T.PlaneGeometry(306,306,232,232)
  const surface=canMirror?new T.Reflector(geo,{shader:waterShader,textureWidth:608,textureHeight:360,multisample:0,clipBias:.00026}):
    mesh(scene,geo,new T.ShaderMaterial({...waterShader,uniforms:{...waterShader.uniforms,textureMatrix:{value:new T.Matrix4()}}}))
  surface.name='潮汐';surface.rotation.x=-Math.PI/2;surface.position.set(0,waterline,0)
  surface.castShadow=surface.receiveShadow=false
  const u=surface.material.uniforms
  u.ships={value:wake}
  u.shoreline={value:shoreline}
  u.skiff={value:new Float32Array(4)}
  let enabled=false
  if(canMirror){
    scene.add(surface)
    // 此图层只含海面以外的岸线、船和远景。不让地板和卧室镜子的反射相互递归。
    const mirror=surface.onBeforeRender
    surface.camera.layers.set(2)
    surface.onBeforeRender=(renderer,world,cam)=>{
      const live=enabled&&cam.layers.mask===1
      if(live)mirror.call(surface,renderer,world,cam)
      u.mirrored.value=+live
      surface.material.uniformsNeedUpdate=true
    }
  }
  return {
    frame(time,night,active){
      enabled=active;u.clock.value=time;u.night.value=+night
      const boat=skiffAt(time)
      const q=u.skiff.value
      q[0]=boat.x;q[1]=boat.z;q[2]=sin(boat.turn);q[3]=cos(boat.turn)
    },
    dispose(){shoreline.dispose();if(canMirror)surface.dispose()}
  }
}

export function scenery(scene,canMirror){
  const g=group(scene,'白帆湾'),uniforms={night:{value:0},clock:{value:0}}
  skyDome(g,uniforms)
  const sky=clouds(g,uniforms)
  const coast=ranges(g,uniforms)
  const lights=harbor(g,uniforms),ships=yachts(g,uniforms),birds=gulls(g,uniforms)
  g.traverse(o=>o.layers.enable(2))
  const sea=makeSea(scene,canMirror,ships.wake,coast)
  return {
    light(night){uniforms.night.value=+night;lights(night)},
    update(t,night,mirror){
      uniforms.clock.value=t
      sky.rotation.y=.143*sin(t*.012)
      ships.update(t);birds(t);lights.update(t)
      sea.frame(t,night,mirror)
    },
    dispose:sea.dispose
  }
}
