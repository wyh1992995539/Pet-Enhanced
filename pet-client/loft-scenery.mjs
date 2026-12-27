// 海湾里的小体块合成带顶点色的网格，草木、船帆和瓦片各自只有一次绘制。
// 用共享顶点保留曲面的朝向和高度渐变。尺寸为米，颜色输入按 sRGB。
import { T, TAU, v, mesh, mat, mix, clamp } from './loft-forms.mjs'

const ink=new Map()
export function paint(c){
  if(c?.isColor)return c
  if(!ink.has(c))ink.set(c,new T.Color(c))
  return ink.get(c)
}
export const tone=(c,t)=>paint(c).clone().multiplyScalar(t)
export const blend=(a,b,t)=>paint(a).clone().lerp(paint(b),clamp(t))
const axis=v(0,1,0),side=v(1,0,0)
const {cos,sin,sqrt}=Math

export class Scenery{
  constructor(){
    this.p=[];this.n=[];this.c=[];this.i=[];this.uv=[]
  }
  vertex(x,y,z,nx,ny,nz,rgb,t=1,u=0,w=0){
    const c=paint(rgb),k=this.p.length/3
    this.p.push(x,y,z)
    this.n.push(nx,ny,nz)
    this.c.push(c.r*t,c.g*t,c.b*t)
    this.uv.push(u,w)
    return k
  }
  // u、v 是局部两条边的半长向量。
  tile(mid,u,w,c,shade=1) {
    const n=v().crossVectors(u,w).normalize()
    const k=this.p.length/3
    for(let j=0;j<4;j++){
      const a=j===0||j===3?-1:1,b=j<2?-1:1
      this.vertex(mid.x+a*u.x+b*w.x,mid.y+a*u.y+b*w.y,mid.z+a*u.z+b*w.z,n.x,n.y,n.z,c,shade,(a+1)/2,(b+1)/2)
    }
    this.i.push(k,k+1,k+2,k,k+2,k+3)
  }
  quad(a,b,c,d,color,normal){
    const n=normal??v().crossVectors(v(...b).sub(v(...a)),v(...c).sub(v(...a))).normalize()
    const k=this.p.length/3
    for(const p of [a,b,c,d])this.vertex(...p,n.x,n.y,n.z,color)
    this.i.push(k,k+1,k+2,k,k+2,k+3)
  }
  tri(a,b,c,color,normal){
    const n=normal??v().crossVectors(v(...b).sub(v(...a)),v(...c).sub(v(...a))).normalize()
    const k=this.p.length/3
    for(const p of [a,b,c])this.vertex(...p,n.x,n.y,n.z,color)
    this.i.push(k,k+1,k+2)
  }
  box(x,y,z,w,h,d,c,yaw=0,slope=0,roll=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(slope,yaw,roll,'YXZ'))
    const u=v(w*.5,0,0).applyQuaternion(q),b=v(0,h*.5,0).applyQuaternion(q),f=v(0,0,d*.5).applyQuaternion(q)
    for(const s of [-1,1]){
      this.tile(v(x,y,z).addScaledVector(f,s),u.clone().multiplyScalar(s),b,c)
      this.tile(v(x,y,z).addScaledVector(u,s),b.clone().multiplyScalar(s),f,c)
      this.tile(v(x,y,z).addScaledVector(b,s),f.clone().multiplyScalar(s),u,c)
    }
  }
  // 树枝、立柱、塔的轴向拉伸，末端半径可小至 0。
  rod(a,b,ra,rb,c,count=8,cap=3,base=1){
    const dir=v(...b).sub(v(...a)),len=dir.length()
    if(len<.00001)return
    dir.normalize()
    const u=v().crossVectors(dir,Math.abs(dir.y)<.88?axis:side).normalize(),w=v().crossVectors(dir,u)
    const k=this.p.length/3
    for(let j=0;j<count;j++){
      const t=j*TAU/count,at=(j+1)%count
      const r=u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t))
      const n=r.clone().addScaledVector(dir,(ra-rb)/len).normalize()
      this.vertex(a[0]+ra*r.x,a[1]+ra*r.y,a[2]+ra*r.z,n.x,n.y,n.z,c,base)
      this.vertex(b[0]+rb*r.x,b[1]+rb*r.y,b[2]+rb*r.z,n.x,n.y,n.z,c)
      const i=k+2*j,l=k+2*at
      this.i.push(i,l,i+1,i+1,l,l+1)
    }
    for(const s of [0,1]){
      if(!(cap&(s+1))||!(s?rb:ra))continue
      const t=this.p.length/3,h=s?1:-1
      for(let j=0;j<count;j++){
        const i=(k+2*j+s)*3
        this.vertex(this.p[i],this.p[i+1],this.p[i+2],h*dir.x,h*dir.y,h*dir.z,c,s?1:base)
        if(j>=2)this.i.push(t,t+j-(s?1:0),t+j-(s?0:1))
      }
    }
  }
  tower(x,y,z,r0,r1,h,c,count=12,cap=3,base=1){
    this.rod([x,y,z],[x,y+h,z],r0,r1,c,count,cap,base)
  }
  // 旋转椭球。可选的参差轮廓和底部颜色用于海岛、树冠和云。
  mound(x,y,z,rx,ry,rz,c,n=9,m=5,yaw=0,noise=0,high=c,base=.7){
    const k=this.p.length/3,cp=cos(yaw),sp=sin(yaw),seed=x*17+y*7+z*2
    for(let j=0;j<=m;j++){
      const t=j*Math.PI/m,yr=-cos(t),r=sin(t)
      const col=blend(c,high,(yr+1)*.5)
      for(let i=0;i<n;i++){
        const a=TAU*(i+(j%2)*.38)/n,dx=cos(a)*r,dz=-sin(a)*r
        const rad=1+noise*(sin(dx*4.87+seed)*.62+cos(dz*5.39-yr*3.07)*.38)
        const px=dx*rx*rad,pz=dz*rz*rad
        const nx=dx/rx,ny=yr/ry,nz=dz/rz,inverse=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
        const l=this.vertex(x+cp*px+sp*pz,y+yr*ry*rad,z+cp*pz-sp*px,(nx*cp+nz*sp)*inverse,ny*inverse,(nz*cp-nx*sp)*inverse,col,mix(base,1,(yr+1)*.5),i/n,j/m)
        if(!j)continue
        const d=k+j*n+(i+1)%n
        if(j>1)this.i.push(l-n,d-n,l)
        if(j<m)this.i.push(l,d-n,d)
      }
    }
  }
  finish(g,name,material,shadow=false){
    if(!this.i.length)return
    const geo=new T.BufferGeometry()
    geo.setIndex(this.i)
    geo.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.computeBoundingSphere()
    const o=mesh(g,geo,material||mat(0xffffff,{vertexColors:true}))
    o.name=name
    o.castShadow=shadow;o.receiveShadow=!material?.isShaderMaterial
    this.p=this.n=this.i=this.uv=this.c=null
    return o
  }
}

// 远处的山崖和小镇使用与室内相同的光向。远景使用单次散射近似，避免发灰的白雾。
export function coastalPaint(uniforms,kind=0){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms,defines:{STYLE:kind},
    vertexShader:`
    varying vec3 pigment;
    varying vec3 world;
    varying vec3 facing;
    void main(){
      pigment=color;
      world=(modelMatrix*vec4(position,1.)).xyz;
      facing=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:`
    uniform float night;
    uniform float clock;
    varying vec3 world;
    varying vec3 facing;
    varying vec3 pigment;
    void main(){
      vec3 n=normalize(facing);
      float sun=clamp(dot(n,normalize(vec3(.52,.59,-.87))),0.,1.);
      float pale=.5+.5*n.y;
      float distanceToEye=distance(world,cameraPosition);
      vec3 c=pigment;
      #if STYLE==1
        vec3 toEye=normalize(cameraPosition-world);
        float silver=pow(max(0.,1.-abs(dot(n,toEye))),2.);
        c*=mix(vec3(.834,.885,.974),vec3(1.17,1.121,1.014),pale*.63+.37*sun);
        c+=vec3(.182,.171,.118)*silver;
        c*=mix(vec3(1.),vec3(.096,.143,.294)+vec3(.078,.081,.108)*silver,night);
      #elif STYLE==2
        c*=mix(vec3(.94,1.05,1.13),vec3(3.4,2.58,1.43),night);
      #else
        vec3 diffuse=vec3(.50,.59,.70)+pale*vec3(.37,.34,.26)+sun*vec3(.58,.497,.35);
        vec3 moon=vec3(.061,.091,.174)+pale*vec3(.075,.111,.21)+sun*vec3(.126,.19,.32);
        c*=mix(diffuse,moon,night);
      #endif
      float d=max(0.,distanceToEye-9.);
      float haze=1.-exp(-.0057*d*(.745+.0048*d));
      #if STYLE==1
        haze*=.44;
      #elif STYLE==2
        haze*=.35;
      #elif STYLE==3
        // 远山的雾留在谷地，山脊与树梢仍有冷暖和明暗之分。
        haze=1.-exp(-.0068*d*(1.19+.002*d)-.121*exp(-max(world.y,0.)*.237));
        c*=vec3(.981,1.034,1.043);
      #endif
      vec3 air=mix(vec3(.60,.79,.92),vec3(.061,.102,.232),night);
      c=mix(c,air,haze);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
}
