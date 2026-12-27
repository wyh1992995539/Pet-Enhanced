// 茶几的实物摆设和青花瓷的茶汤、白汽。所有高度从实际桌面量起。
import { T,v,rng,TAU,group,mesh,mat,block,cyl,spin,oval,ball,tube,grid,painted,shade,clamp,canvasTexture } from './loft-forms.mjs'
import { cafe,teaSpot } from './loft-layout.mjs'
import { seascape } from './loft-keepsakes.mjs'
const {cos,sin,max,min,pow}=Math
const sheet=0xffefd4,azure=0x42649b,bronze=0xdfa049

export function steam(g,x,y,z,w,h,amount=.52){
  // 蒸汽有独立的世界上方向。端杯时仍向上漂散，沿杯壁渐隐。
  const uniforms={clock:{value:0},fade:{value:amount}}
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
    varying vec2 st;
    void main(){
      st=uv;
      vec4 anchor=modelMatrix*vec4(0.,0.,0.,1.);
      vec3 vx=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+.000001);
      vec3 p=anchor.xyz+length(modelMatrix[0].xyz)*(vx*position.x+vec3(0.,position.y,0.));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    uniform float clock;
    uniform float fade;
    varying vec2 st;
    void main(){
      float x=st.x-.5,h=st.y;
      float a=0.;
      for(int i=0;i<3;i++){
        float j=float(i)-1.,t=clock*(1.71+.17*j)+j*2.18;
        float c=(.173-.089*h)*j+sin(t-h*6.87)*(.026+.069*h)+.046*h*cos(t*1.794+1.8*h);
        float b=(x-c)/(.037+.127*h);
        float p=.556+.44*sin(t*1.37-h*9.);
        a+=exp(-1.82*b*b)*p;
      }
      float alpha=smoothstep(0.,.188,h)*(1.-smoothstep(.217,1.,h))*fade;
      gl_FragColor=vec4(1.,.934,.858,min(a,1.)*alpha);
      #include <colorspace_fragment>
    }`
  })
  const geo=new T.PlaneGeometry(w,h)
  geo.translate(0,h*.5,0)
  const mist=mesh(g,geo,m,x,y,z)
  mist.name='热气'
  mist.castShadow=mist.receiveShadow=false
  mist.renderOrder=4
  return (time,strength=1)=>{
    uniforms.clock.value=time
    uniforms.fade.value=clamp(strength)*amount
    mist.visible=uniforms.fade.value>.003
  }
}

export function teacup(cup){
  const n=48,k=7
  const drink=grid(n,k,(u,f)=>[sin(u*TAU)*f*.13,0,cos(u*TAU)*f*.13],{flip:true})
  painted(drink,(x,y,z,u,r)=>shade(0x8d4c24,0xd98a48,.186+.293*r+.074*sin(7*u*TAU)))
  const tea=mesh(cup,drink,mat(0xffffff,{vertexColors:true,side:T.DoubleSide}))
  tea.name='茶水'
  tea.userData.separate=true
  tea.castShadow=false
  const steamAt=steam(cup,0,.117,0,.268,.362,.404)
  const q=new T.Quaternion(),up=v(),coords=drink.attributes.position,colors=drink.attributes.color
  const inside=()=>up.set(0,1,0).applyQuaternion(cup.getWorldQuaternion(q).invert())
  return (time,sip=0)=>{
    inside()
    const dx=-up.x/max(.76,up.y),dz=-up.z/max(.76,up.y)
    const fullness=min(.056,.117-.136*Math.hypot(dx,dz))
    const breath=time*2.037
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      const u=i/n*TAU,r=j/k
      const b=sin(u),c=cos(u),tilt=b*dx+c*dz
      // 内壁上宽下窄。解平面与圆台的交点，茶水不会随杯倾斜穿出杯沿。
      const radius=(.126+.085*fullness)/(1-.085*tilt)
      const w=radius*r,edge=r**8
      const ripple=.00197*r*sin(3.7*r-2.366*breath+2*u)+.00183*sin(breath+u*3)*r*r
      const y=fullness+w*tilt+ripple+.0017*edge
      const index=j*(n+1)+i
      coords.setXYZ(index,b*w,y,c*w)
      const glint=pow(max(0,cos(u-.25*sin(breath)-1.312)),17)*r*r
      const glow=pow(max(0,cos(2*u+.213*cos(breath)-1.777)),8)*r*r*r
      colors.setXYZ(index,.364+.223*r+.464*glint+.211*edge,.093+.13*r+.404*glint+.086*glow,.026+.063*r+.319*glint+.103*glow)
    }
    drink.computeVertexNormals()
    coords.needsUpdate=colors.needsUpdate=true
    steamAt(time,clamp(1-1.283*sip))
  }
}

function souvenir(g,f){
  const anchor=group(g,'白帆湾手帐',.291,.464,.042)
  anchor.rotation.y=-.236
  const casebook=(p,y,W,D,H,c)=>{
    const inner=0xf9e8ca
    const spine=-W*.49
    for(const t of [0,H-.005])block(p,c,0,y+.0026+t,0,W,.005,D,.002)
    block(p,c,spine,y+H*.5,0,.013,H,D,.005,2)
    block(p,inner,0,y+H*.5,0,W-.014,H-.009,D-.011,.003)
    for(let j=0;j<5;j++){
      const h=y+.007+(H-.014)*j/4
      block(p,0xd9b895,.002,h,.5*(D-.01),W-.022,.00073,.0011)
    }
    for(const t of [-.41,-.312,.294,.399]){
      block(p,bronze,spine,y+H*.5,D*t,.014,H+.002,.01,.003)
    }
  }
  casebook(anchor,0,.329,.31,.038,0x304c67)
  const book=group(anchor,'海湾旅行册',.018,.038,0)
  book.rotation.y=.324
  casebook(book,0,.249,.288,.031,0xba5c42)
  const map=canvasTexture(512,600,(ctx,w,h)=>{
    seascape(ctx,w,h,0)
    ctx.strokeStyle='#ffe8b6';ctx.lineWidth=5
    ctx.strokeRect(10,10,w-20,h-20)
    ctx.fillStyle='#284864'
    ctx.font='bold 64px "Microsoft YaHei UI",sans-serif';ctx.textAlign='center'
    ctx.fillText('白帆湾',w/2,94)
    ctx.strokeStyle='#a65f39';ctx.lineWidth=2.5
    ctx.beginPath();ctx.moveTo(163,114);ctx.lineTo(352,114);ctx.stroke()
  })
  const cover=mesh(book,new T.PlaneGeometry(.212,.259),mat(0xffffff,{map}),.007,.03163,0)
  cover.rotation.x=-Math.PI/2
  block(book,0xdeb059,-.107,.032,0,.002,.001,.267)
  block(book,0xc35d4b,.046,.0175,.149,.019,.003,.086)
  ball(book,bronze,.046,.018,.194,.009,.004,.009)
  const photo=group(anchor,'帆船拍立得',-.176,-.002,.067)
  photo.rotation.y=.525
  block(photo,sheet,0,0,0,.146,.002,.159)
  const postcard=canvasTexture(224,256,(ctx,w,h)=>seascape(ctx,w,h,2))
  const print=mesh(photo,new T.PlaneGeometry(.131,.128),mat(0xffffff,{map:postcard}),0,.00151,-.009)
  print.rotation.x=-Math.PI/2
  f.shadow(anchor,0,.001,0,.51,.467,.56)
}

function shortbread(g,f){
  const p=group(g,'杏仁与果酱曲奇',-.242,.462,.137),r=rng(2481)
  spin(p,sheet,0,0,0,[[0,.001],[.102,.001],[.136,.018],[.138,.025],[.132,.026],[.113,.013],[0,.012]],44)
  oval(p,azure,0,.023,0,.128,.0024,1,46).rotation.x=-Math.PI/2
  for(let k=0;k<4;k++){
    const a=k*TAU/4+.504,x=.067*cos(a),z=.064*sin(a)
    const biscuit=group(p,'曲奇',x,.024,z)
    biscuit.rotation.y=a
    const dough=k===2?0x9d5937:k?0xe3a44d:0xf3c16e
    cyl(biscuit,dough,0,0,0,.041,.017,.043,28)
    for(let j=0;j<12;j++){
      const b=j*TAU/12
      ball(biscuit,dough,.038*cos(b),.003,.038*sin(b),.01,.009,.011,7)
    }
    if(k%2){
      ball(biscuit,0xce4434,0,.009,0,.023,.006,.024,13)
      ball(biscuit,0xffb090,-.006,.014,.007,.007,.0019,.003)
    }else for(let j=0;j<9;j++){
      const b=j*2.396,rad=.012+r()*.018
      ball(biscuit,k?sheet:0x643628,cos(b)*rad,.01,sin(b)*rad,.005,.003,.004,7)
    }
  }
  f.shadow(p,0,.0006,0,.391,.371,.44)
}

function budVase(g,f){
  const vase=group(g,'小雏菊',.391,.461,-.213)
  spin(vase,0x6497ae,0,0,0,[[0,0],[.045,0],[.057,.016],[.061,.059],[.048,.094],[.027,.105],[.024,.127],[.029,.132],[.023,.134],[.015,.127],[.012,.115]],24)
  for(const [y,rad] of [[.025,.059],[.032,.0596],[.086,.052],[.124,.025]]){
    oval(vase,y>.111?bronze:sheet,0,y,0,rad,.0024).rotation.x=-Math.PI/2
  }
  const r=rng(67)
  for(let k=0;k<7;k++){
    const a=k*2.404,b=(k ? .051 : .016)+.027*r()
    const x=cos(a)*b,z=sin(a)*b,y=k ? .174+.089*r() : .282
    const stem=[[0,.108,0],[.008*cos(a),.142,.008*sin(a)],[x*.676,.166+(y-.166)*.5,z*.716],[x,y,z]]
    tube(vase,0x598549,stem,.0023,9,5)
    const leaf=ball(vase,0x749657,x*.688,.179+r()*.023,z*.72,.035,.012,.008,8)
    leaf.rotation.set(-.181,-a,.631,'YXZ')
    const bloom=group(vase,'花冠',x,y,z)
    bloom.rotation.set(-.509,-a,.311)
    for(let i=0;i<9;i++){
      const a=i*TAU/9
      const bud=ball(bloom,k%3?0xfffaeb:0xffcf73,.017*cos(a),.017*sin(a),0,.014,.006,.0038,7)
      bud.rotation.z=a
    }
    ball(bloom,0xd28634,0,0,.004,.009,.009,.007,9)
  }
  f.shadow(vase,0,.002,0,.217,.193,.41)
}

export function teaService(p,f){
  const x=teaSpot.x-cafe.x,z=teaSpot.z-cafe.z
  const saucer=group(p,'青花碟',x,.46,z)
  spin(saucer,0xfff8ee,0,0,0,[[0,.0002],[.065,.0002],[.095,.008],[.095,.012],[.088,.013],[.054,.00151],[0,.00151]],48)
  oval(saucer,azure,0,.012,0,.087,.00193,1,39).rotation.x=-Math.PI/2
  f.shadow(saucer,0,.0006,0,.251,.239,.427)
  shortbread(p,f)
  souvenir(p,f)
  budVase(p,f)
}
