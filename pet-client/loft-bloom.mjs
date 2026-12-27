import { T, TAU, group, v, rng, mesh, mat, smooth, clamp, mix, batch, block, grid } from './loft-forms.mjs'
import { Scenery, tone, blend } from './loft-scenery.mjs'
import { crosses } from './loft-sight.mjs'
import { steppingStones } from './loft-bank.mjs'
import { garden, gate, pier, grove, borders, outsideSeats, swing, localXZ, H } from './loft-layout.mjs'
import { lightOak, oak, honey, edge, indigo, brass, cream, mist } from './loft-finish.mjs'
const {sin,cos,sqrt,abs,hypot,pow}=Math
const up=v(0,1,0)
const rose=[0xf07881,0xffb7ab,0xffe9cf],violet=[0x7364ae,0xb199f4,0xffddff]
const blue=[0x475f9e,0x749dde,0xdeefff],ivory=[0xedbb59,0xffedab,0xfff9ee]
const palette=[blue,blue,blue,violet,violet,rose,ivory]
const pick=(r,set)=>set[Math.floor(r()*set.length)]

function gardenMaterial(clock,breeze,cutout){
  const material=mat(0xffffff,{side:T.DoubleSide,vertexColors:true})
  // 共用一条风场，叶柄基本不动，叶缘、花梢会随风微微迟滞。
  material.onBeforeCompile=program=>{
    program.uniforms.windClock=clock
    program.uniforms.breeze={value:breeze}
    program.uniforms.occlusion=cutout
    program.vertexShader='uniform float windClock;uniform float breeze;varying float isTurf;\n'+program.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        isTurf=step(uv.x,-.5);
        float gust=sin(position.x*1.317+position.z*.691+windClock*1.624)+.61*cos(windClock*2.312-position.x*.826+position.z*.461);
        float drift=breeze*uv.y*(.59+.38*min(3.,max(0.,position.y)));
        transformed.x+=drift*gust;
        transformed.y+=drift*.31*sin(windClock*2.414+position.z*2.91+position.x);
        transformed.z+=drift*(gust*.486+.244*sin(position.y*4.51+windClock*1.31));
      `)
    // 高于镜头的枝叶会从视线附近自然让开，地被不参与。
    program.fragmentShader='uniform vec4 occlusion;varying float isTurf;\n'+program.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(occlusion.w>0. && vViewPosition.z<occlusion.w){
          vec2 d=vViewPosition.xy/max(.012,vViewPosition.z)+occlusion.xy;
          float alpha=smoothstep(.087,occlusion.z,length(d))*
            smoothstep(.092,.66,vViewPosition.z);
          if(alpha<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
        }
      `).replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(isTurf>.5)normal=normalize(vNormal);
      `)
  }
  material.customProgramCacheKey=()=> 'hydrangeas-2'
  return material
}

export class Sprigs extends Scenery{
  constructor(random){super();this.r=random}
  // 一片带中脊的叶 / 花瓣。长轴指向末梢，短轴横跨叶面。
  leaf(x,y,z,a,len,width,lift,c,hint=1,tip=null,curve=.166,tilt=0){
    const dx=cos(a),dz=sin(a),ax=dx*len,az=dz*len
    const rad=1/(hypot(len,lift)||1)
    const nx=-lift*rad*dx,ny=len*rad,nz=-lift*rad*dz
    const k=this.vertex(x,y,z,nx,ny,nz,c,.762*hint,0,.13)
    this.vertex(x+ax*.47,y+lift*.48+width*curve,z+az*.47,nx,ny,nz,c,1.062*hint,0,.643)
    for(const s of [-1,1]){
      const t=s*width,shade=(.917+s*.049)*hint
      this.vertex(x+ax*.428-dz*t,y+lift*.418+tilt*t,z+az*.428+dx*t,nx-dz*s*.312,ny+.103,nz+dx*s*.312,c,shade,0,.792)
    }
    this.vertex(x+ax,y+lift,z+az,nx,ny,nz,tip??c,1.041*hint,0,1)
    this.i.push(k,k+1,k+2,k,k+3,k+1,k+1,k+4,k+2,k+3,k+4,k+1)
  }
  shrub(x,y,z,rx,ry,rz,seed,hedge=false){
    const r=rng(seed)
    this.mound(x,y-.016,z,rx*.873,.856*ry,rz*.874,0x20452f,11,6,r()*TAU,.128,0x689441,.663)
    const count=hedge?106:76
    // 贴枝内叶较暗。边缘的两层叶簇交叉伸出树冠，不让花球直接顶在光滑圆球上。
    for(let i=0;i<count;i++){
      const a=2.399963*i+r()*.37,m=(i+.41)/count,ny=1.348*m-.364
      const w=sqrt(1-ny*ny)
      const d=(.697+.271*r())*w
      const A=x+rx*d*cos(a),B=y+ry*ny*(.761+r()*.208),C=z+rz*d*sin(a)
      const scale=(.079+.087*r())*(hedge?1.02:1.159)
      const u=.36*ny+.453*r()
      const col=blend(0x286343,0x96b660,u),hint=blend(0x4a783a,0xbcd35f,u+.146)
      for(const s of [-1,1]){
        const turn=a+s*(.498+.414*r()),L=scale*(.876+.182*r())
        this.leaf(A,B,C,turn,L,.422*L,L*(.081+ny*.727+.414*(r()-.5)),col,1.007,hint,.613,(r()-.5)*1.462)
      }
    }
  }
  // 小瓣沿斜开的花托排布。把花芯和花瓣合入同一顶点缓冲。
  cherry(x,y,z,radius,theta,lift,col){
    const w=sqrt(1-lift*lift),a=cos(theta),b=sin(theta)
    const sx=-lift*a,sz=-lift*b
    const dot=(x0,y0,h,c,shade)=>{
      const v=radius*x0,u=radius*y0,d=h*radius
      return this.vertex(x-b*v+sx*u+a*d*w,y+w*u+lift*d,z+a*v+sz*u+b*d*w,
        a*w*.7-.34*b*x0+.114*sx*y0,.411+.714*lift+.263*w*y0,b*w*.729+.34*a*x0+.114*sz*y0,c,shade,0,.86)
    }
    const root=dot(0,0,0,0xffaf7d,.994)
    const head=blend(0xfff6e3,col,.264)
    for(let i=0;i<5;i++){
      const az=i*TAU/5+theta*.486
      const k=dot(cos(az-.577)*.684,sin(az-.577)*.684,.12,col,.972)
      dot(.971*cos(az-.259),.971*sin(az-.259),.349,head,1.03)
      dot(.956*cos(az+.236),.956*sin(az+.236),.284,head,1.016)
      dot(.745*cos(az+.518),.745*sin(az+.518),.13,col,.998)
      this.i.push(root,k+1,k,root,k+2,k+1,root,k+3,k+2)
    }
  }
  // 叶轮包住半球形的绣球花序。背光一侧用更冷的花萼。
  rosette(x,y,z,R,scheme,full=34){
    const r=this.r
    for(let i=0;i<13;i++){
      const a=TAU*i/13+r()*.26
      this.leaf(x,y-R*.576,z,a,R*(1.231+r()*.79),R*(.31+.236*r()),R*(-.724+r()*1.126),blend(0x215341,0x609354,r()),.94,0x95b159,.424,r()-.5)
    }
    const color=blend(scheme[0],scheme[1],.49)
    this.mound(x,y,z,R*.824,R*.819,R*.824,scheme[0],9,5,0,.052,scheme[1],.648)
    for(let i=0;i<full;i++){
      const a=i*2.399952+z,h=1.04*(i+.33)/full-.124,flat=sqrt(1-h*h)
      const dx=cos(a)*flat,dz=sin(a)*flat,rad=R*(.896+.139*r())
      const px=x+dx*rad,py=y+rad*h,pz=z+dz*rad
      const size=R*(.182+.133*r()),rot=r()*TAU
      const tint=blend(color,scheme[2],.12+.329*h+.352*r())
      const scale=.816+.206*h
      const m=v(dx,h,dz),u=v(sin(a),0,-cos(a)),w=v().crossVectors(m,u)
      const k=this.vertex(px,py,pz,dx,h,dz,0xffe2a1,scale,0,.857)
      const petals=4
      for(let j=0;j<petals;j++){
        const theta=rot+TAU*j/petals
        for(let l=0;l<3;l++){
          const t=theta+(l-1)*.56
          const L=size*(l===1?1.11:.771),a=L*cos(t),b=L*sin(t)
          const offset=size*(l===1?.451:.237)
          this.vertex(px+u.x*a+w.x*b+dx*offset,py+w.y*b+h*offset,pz+u.z*a+w.z*b+dz*offset,
            dx*.591,.537+.51*h,dz*.591,tint,scale*(l===1?1.144:1),0,1)
        }
        const p=k+1+3*j
        this.i.push(k,p,p+1,k,p+1,p+2)
      }
    }
  }
  blossom(x,y,z,R,palette,petals=6){
    const r=this.r,rot=r()*TAU,c=pick(r,palette)
    for(let j=0;j<petals;j++){
      const a=TAU*j/petals+rot
      this.leaf(x,y,z,a,R*(.88+.31*r()),R*(petals<6?.41:.26),R*(-.079+r()*.596)+R*.43*sin(a+rot),c,1.026,0xfff1cd,.513)
    }
    this.mound(x,y+R*.107,z,R*.337,R*.222,R*.337,0xbf6825,5,3,0,.087,0xffd14d)
  }
  daisies(x,y,z,h,radius,n,colors=[0xffedb4,0xfffaf2,0xfdf9dc]){
    const r=this.r
    for(let i=0;i<n;i++){
      const a=i*2.39996+r()*.31,rad=radius*sqrt((i+.5)/n)
      const px=cos(a)*rad,pz=sin(a)*rad,py=h*(.63+.47*r())
      const dx=x+px,dz=z+pz
      this.rod([x+.8*px,y,z+.78*pz],[dx,y+py,dz],.004,.002,0x52734a,4,0)
      this.leaf(x+.89*px,y+py*.352,z+.9*pz,a,h*.393,h*.121,h*.34,0x6f963f)
      this.blossom(dx,y+py,dz,h*(.126+.124*r()),colors,i%3?7:5)
    }
  }
  grass(x,y,z,d,spread,h,c=0x8baf4c){
    const r=this.r
    for(let i=0;i<d;i++){
      const a=r()*TAU,q=h*(.48+r()*.767),dx=x+(r()-.5)*spread,dz=z+(r()-.5)*spread
      const u=cos(a),w=sin(a),t=q*.096,len=q*(.27+.842*r())
      const id=this.vertex(dx-w*t,y,dz+u*t,-.2*u,.84,.2*w,c,.691,-1,0)
      this.vertex(dx+w*t,y,dz-u*t,-.2*u,.86,.2*w,c,.729,-1,0)
      for(const side of [-1,1]){
        const b=side*t*.603
        this.vertex(dx+u*len*.326+w*b,y+q*.697,dz+w*len*.326-u*b,-u*.194,.91,-w*.196,c,.939,-1,.17)
      }
      this.vertex(dx+u*len,y+q,dz+w*len,-u*.283,.89,-w*.281,0xc7d875,.933+r()*.15,-1,.764)
      this.i.push(id,id+1,id+2,id+2,id+1,id+3,id+2,id+3,id+4)
    }
  }
  tassel(x,y,z,h,scheme){
    const r=this.r,rad=.052+h*.024,a=r()*TAU
    this.rod([x,y,z],[x+.027,y-h*.994,z],.004,.002,0x6c863e,5,0)
    const count=Math.ceil(h*46)
    for(let i=0;i<count;i++){
      const u=i/count,t=a+i*2.4,rd=(1-u*.81)*rad
      const px=x+cos(t)*rd*.437+.027*u,py=y-u*h,pz=z+sin(t)*rd*.461
      const color=blend(scheme[0],scheme[1],u+.291*r())
      this.leaf(px,py,pz,t,rd,rd*.631,-.062+u*.037,color,1.13,scheme[2],.97)
      this.leaf(px,py+.023,pz,t-.29,rd*.674,rd*.512,-.065+u*.036,scheme[1],1.155,scheme[2],.85)
    }
  }
}

// 攀藤与紫藤花序沿着顶梁生长，留出中间的观景窗口。
function arbor(root,leaf,wood,side){
  const r=leaf.r
  root.position.set(swing.x,0,swing.z);root.rotation.y=swing.angle
  for(const s of side?[side]:[]){
    let base=[s*1.106,.018,.571]
    for(let i=1;i<=27;i++){
      const y=i/27*2.45,a=i*.522+s
      const tip=[1.143*s+.114*cos(a),y,.581-y*.142+.115*sin(a)]
      wood.rod(base,tip,.018,.016,0x70512c,6,0)
      base=tip
      for(let j=0;j<3;j++)leaf.leaf(...tip,r()*TAU,.138+r()*.108,.064,.03+.162*(r()-.5),blend(0x437849,0x97b953,r()),.94,0x9cbf59,.348)
    }
    for(let j=0;j<10;j++)leaf.tassel(s*(1.23+.2*(r()-.5)),2.52,(r()-.5)*1.583,.22+.626*r(),pick(r,[violet,violet,blue]))
  }
  if(side)return
  for(let k=0;k<84;k++){
    const x=(r()-.5)*2.77,y=2.525+r()*.16,z=(r()-.5)*1.594
    if(r()>.411)leaf.mound(x,y,z,.304,.173,.251,0x2e5c40,8,4,0,.15,0x729749)
    for(let j=0;j<8;j++)leaf.leaf(x,y+.089,z,j*.797,.172+r()*.21,.074,r()*.156-.063,blend(0x508243,0x9eb94c,r()),1,0xb7c760,.281,r()-.5)
  }
  for(let i=0;i<51;i++){
    const x=(r()-.5)*2.77,z=i%2?.74+r()*.122:-.818+r()*.164
    const h=(.26+r()*.438)*(.64+.36*abs(x))
    leaf.tassel(x,2.614,z,h,pick(r,[violet,violet,violet,blue,[0x8f8fce,0xddc5ff,0xfff4f7]]))
  }
}

// 连续树皮截面穿过弯曲的主干，枝杈两端略有重叠，近处看没有圆柱接头。
function limb(wood,points,w,h,bark,n=9,rings=12){
  const path=new T.CatmullRomCurve3(points.map(p=>v(...p)))
  let axis=v(1,0,0),start
  for(let i=0;i<=rings;i++){
    const t=i/rings
    const pos=path.getPoint(t),dir=path.getTangent(t)
    axis.addScaledVector(dir,-axis.dot(dir))
    if(axis.lengthSq()<1e-6)axis.set(0,0,1).cross(dir)
    axis.normalize()
    const cross=v().crossVectors(dir,axis),base=wood.p.length/3
    for(let j=0;j<n;j++){
      const a=j*TAU/n+.106*t
      const unit=axis.clone().multiplyScalar(cos(a)).addScaledVector(cross,sin(a))
      const radius=mix(w,h,Math.pow(t,.712))*(1+.049*sin(a*4+.47)+.075*cos(a*7-t))
      const p=pos.clone().addScaledVector(unit,radius)
      const m=unit.addScaledVector(dir,.08).normalize()
      wood.vertex(p.x,p.y,p.z,m.x,m.y,m.z,bark,.894+.131*sin(j*1.726)+.072*t)
    }
    if(i)for(let j=0;j<n;j++){
      const k=(j+1)%n
      wood.i.push(start+j,start+k,base+j,base+j,start+k,base+k)
    }
    start=base
  }
}

function tree(s,b,r,x,y,z,scale,kind){
  const sakura=kind===1,orange=kind===2
  const local=(a,h,c)=>[x+scale*a,y+scale*h,z+scale*c]
  const col=sakura?0x734838:0x735039
  const p0=local(0,-.119,0),p1=local(.119,.854,.047),p2=local(-.076,1.326,.094),p3=local(-.097,2.127,.216)
  limb(b,[p0,local(.065,.364,-.021),p1,p2,local(-.04,1.836,.156),p3,local(-.116,2.397,.18)],.218*scale,.046*scale,col,15,36)
  for(let j=0;j<7;j++){
    const a=j*TAU/7
    limb(b,[local(.03,.266,.012),local(.099*cos(a),.147,.093*sin(a)),local(.232*cos(a),.057,.212*sin(a)),local(cos(a)*.449,-.026,sin(a)*.417)],.095*scale,.012*scale,col,7,8)
  }
  const outline=kind===0?10:16
  const color=sakura?[0xb9596e,0xe78493,0xffb6b1,0xffe2d8]:[0x225348,0x3f8045,0x89a945,0xbcc550]
  for(let i=0;i<outline;i++){
    const a=i*2.399+.3*r(),d=(.878+r()*.77)*(i>outline*.77?.43:1)
    const ex=d*cos(a),ez=d*sin(a)
    const h=2.107+i/outline*1.167+r()*.427
    const start=i<outline*.41?p2:p3
    const fork=local(ex*.611-.09,h*.769,ez*.61+.116)
    const bend=local(ex*.265-.046,i<outline*.41?1.563:2.176,ez*.237+.198)
    limb(b,[start,bend,fork],.087*scale,.031*scale,col,8,10)
    for(let j=0;j<3;j++){
      const phi=a+j*2.244,dx=cos(phi)*.38,dz=sin(phi)*.438
      const tip=local(ex+dx,h+r()*.218-.1,ez+dz)
      const joint=local(.814*ex+.387*dx,.873*h,.821*ez+.496*dz)
      limb(b,[fork,joint,tip],.036*scale,.013*scale,col,7,7)
      const [xx,yy,zz]=tip
      const R=(.365+r()*.295)*scale
      const bright=blend(color[1],color[2],r()*.811+.095)
      const cap=R*(.622+r()*.146)
      // 远处按密实的树冠投影，叶片和花瓣保留受光和随风摆动。
      b.mound(xx,yy,zz,.879*R,cap*.904,R*.792,color[0],12,7,phi,.264,bright,.74)
      const count=kind===0?31:sakura?81:47
      for(let k=0;k<count;k++){
        const t=k*2.399+r()*.34,cy=1.956*(k+.5)/count-.96,cz=sqrt(1-cy*cy),radius=R*(.769+.275*r())
        const px=xx+radius*cz*cos(t),py=yy+radius*.664*cy,pz=zz+radius*.896*cz*sin(t)
        const tint=blend(color[1],color[3],.327+cy*.254+(r()-.5)*.822)
        const size=(sakura?.109:.146)*scale
        if(sakura){
          // 半透明感来自尖端的暖白与花心的珊瑚色，阴影侧仍有花瓣轮廓。
          const rad=size*(.668+.441*r())
          s.mound(px,py,pz,rad*1.257,rad*.86,rad,tint,5,3,t,.257,blend(tint,color[3],.295),.867)
          for(let m=0;m<(k%3?2:3);m++){
            const q=t+m*2.842,tip=rad*(.682+.364*r())
            const dir=cy*.725+.261*(r()-.233)
            s.cherry(px+cos(q)*tip,py+cy*rad*.724,pz+sin(q)*tip,rad*(.716+r()*.426),q,dir,tint)
          }
        }else{
          s.leaf(px,py,pz,t,size*1.33,size*.492,size*(cy+.186),tint,1.044,bright,.411,(r()-.5)*1.146)
          s.leaf(px,py,pz,t+1.31,size*1.238,size*.448,size*(cy-.312),bright,1.099,tint,.341)
          if(k%3===0)s.leaf(px,py,pz,t-1.117,size*1.192,size*.531,size*cy,tint,1.054,bright,.494)
        }
        if(orange&&cy<.19&&k%15===4){
          const n=(.069+r()*.039)*scale
          s.mound(px,py-n,pz,n,n*1.06,n,0xc25912,10,7,0,.036,0xffbc36)
        }
      }
    }
  }
}
function plantsInBed(leaf,bush,spot,k){
  const r=leaf.r,{x,z,w,d}=spot
  const count=Math.ceil(w/.404)
  for(let j=0;j<count;j++){
    const u=(j+.5)/count
    for(let row=0;row<2;row++){
      const [xx,zz]=localXZ(spot,(u-.5)*w,d*(row-.59)*.519)
      const rad=.218+.212*r(),h=(k===3?.256:.39)+r()*.377
      leaf.shrub(xx,h*.253,zz,rad+.159,h*.527,rad+.097,481*k+14*j+row)
      for(let i=0;i<6;i++){
        const phi=r()*TAU,X=xx+rad*r()*cos(phi),Z=zz+rad*r()*sin(phi)
        leaf.leaf(X,.139,Z,phi,.173+r()*.188,.089,.056+r()*.376,blend(0x3e8147,0x89ad4c,r()),1,0xc7ce66,.553)
        leaf.grass(X,0,Z,7,.143,.14+.137*r())
      }
      const theme=k===0?pick(r,palette):k===2?pick(r,[rose,ivory,rose]):pick(r,[blue,blue,violet])
      leaf.rosette(xx,h*.739,zz,.153+r()*.087,theme,42)
      if(w>1&&row===1)leaf.daisies(xx,.035,zz+d*.299,.166+r()*.189,.207,3)
    }
  }
}
function flourish(s,r,x,z,radius,colors){
  for(let i=0;i<31;i++){
    const t=i/31*TAU,rad=radius*(.53+.462*r())
    const X=x+cos(t)*rad,Z=z+sin(t)*rad
    s.grass(X,-.016,Z,8,.17,.15+.26*r())
    if(i%3===0)s.daisies(X,0,Z,.226+.089*r(),.194,4,colors)
    if(i%4===0)s.rosette(X,.248,Z,.123+.075*r(),pick(r,[rose,ivory,violet]),22)
  }
}
function lattice(root,r,fx,windowLights){
  const x=gate.x-2.363,z=gate.z-.339
  const flower=new Sprigs(r),timber=new Scenery()
  // 木窗下的香草盆、碎花和两侧的爬蔷薇。
  for(const [xx,yy,w] of [[-2.441,.918,1.49],[.54,H+.891,3.53]]){
    timber.box(xx,yy,z,w,.231,.267,0xb57748)
    timber.box(xx,yy+.104,z,w+.073,.046,.296,0xf0bb7b)
    for(let i=0;i<Math.floor(11*w);i++){
      const x=xx+((i+.5)/Math.floor(11*w)-.5)*w
      const c=pick(r,[0x2d6b3c,0x629039,0x628849])
      const h=yy+.09+r()*.199
      flower.mound(x,h,z-.068,.151,.133,.141,0x285339,6,4,0,.15,c)
      for(let j=0;j<4;j++)flower.leaf(x,h,z-.156,j*1.64,.121,.05,r()*.17-.077,c)
      flower.blossom(x,h+.137,z-.155,.074,[0xff8691,0xff9383,0xffded1],5)
    }
  }
  for(const [cx,h] of [[-5.49,4.23],[4.792,4.968],[x-.269,2.817]]){
    let prev=[cx,.126,z]
    for(let i=1;i<=21;i++){
      const y=i/21*h
      const xx=cx+.217*sin(y*4.253)+.19*cos(y*2.353)-(h<3?.192*smooth((.614-abs(y-1.173))/.348):0)
      const tip=[xx,y,z-r()*.042]
      timber.rod(prev,tip,.016,.014,0x64502c,6,0)
      prev=tip
      for(let j=0;j<8;j++){
        const X=xx+.626*(r()-.5),dy=(r()-.5)*.225
        flower.leaf(X,y+dy,z,j*1.23,.154,.069,-.147+.411*r(),blend(0x3b7336,0x8ead54,r()),1,0x8fba72,.48)
        if(j===0&&i%2===0)flower.rosette(X,y+dy,z-.083,.105,rose,18)
      }
    }
  }
  timber.finish(root,'花箱')
  flower.finish(root,'窗台花与攀藤',fx)
  const wire=new Scenery()
  for(let i=-9;i<=9;i++){
    const x=i*.553
    const y=2.961-.321*sin((x+5.1)*Math.PI/5.112)**2
    const h=2.961-.321*sin((x+5.1-.553)*Math.PI/5.112)**2
    if(i!==-9)wire.rod([x-.553,h,-4.427],[x,y,-4.427],.008,.008,0x4d423a,4,0)
    wire.rod([x,y,-4.427],[x,y-.115,-4.427],.009,.013,0x564233,6,1)
    windowLights.bulb(x,y-.149,-4.427,.041)
  }
  for(const s of [-1,1])wire.rod([s*4.978,2.948,-4.427],[s*4.978,2.968,-4.015],.021,.022,0x765239,6)
  wire.finish(root,'檐下灯串')
}

// 每片海樱从自己的花枝缓缓落下，在气流里翻面，落地前减速。
// 用局部的曲面花瓣，避免近看时变成正对相机的小方片。
function drift(root,clock,cutout){
  const r=rng(24731),s=new Scenery()
  for(let i=0;i<87;i++){
    const q=i*2.4,rad=1.873*sqrt(r())
    const x=grove.x+rad*cos(q),z=grove.z+rad*sin(q)
    const y=2.35+1.972*r(),scale=.017+r()*.022
    const k=s.p.length/3
    const color=blend(0xf5888e,0xfff5dd,r())
    for(const [a,b,c] of [[0,0,.23],[0,-1,0],[.63,-.163,-.142],[.512,.758,.087],[.212,1,.084],[0,.818,.134],[-.319,.996,.076],[-.55,.676,.135],[-.644,-.076,-.044]]){
      s.vertex(x,y,z,a*scale,b*scale,c*scale,color,.879+.194*b,q,i/87)
    }
    for(let j=1;j<=8;j++)s.i.push(k,k+j,k+1+j%8)
  }
  const shader=new T.ShaderMaterial({
    uniforms:{clock,cutout},side:T.DoubleSide,vertexColors:true,
    vertexShader:`
    varying vec3 tint;
    uniform float clock;
    uniform vec4 cutout;
    void main(){
      float q=uv.x, t=clock*(.117+.024*sin(q*3.13));
      float w=fract(t+uv.y), a=clock*1.552+q, b=clock*3.055-q;
      vec3 p=position;
      p.y*=1.-w*(1.+w*.817*(1.-w));
      p.x+=.373*sin(a)+.156*sin(b)+w*(.77*sin(q*4.75)-2.67);
      p.z+=.19*sin(1.557*a)+.24*cos(1.257*b)+w*.914*cos(q*6.313);
      float scale=smoothstep(.0,.09,w)*(1.-smoothstep(.89,1.,w));
      vec4 eye=modelViewMatrix*vec4(p,1.);
      scale*=smoothstep(.86,2.41,-eye.z);
      if(cutout.w>0. && -eye.z<cutout.w+.39){
        vec2 delta=eye.xy/max(.1,-eye.z)-cutout.xy;
        scale*=smoothstep(.147,cutout.z+.16,length(delta));
      }
      vec3 n=normal*scale;
      vec3 side=vec3(cos(b),sin(b),0.);
      vec3 axis=vec3(-sin(b)*cos(a),cos(b)*cos(a),sin(a));
      p+=side*n.x+axis*n.y+cross(side,axis)*n.z;
      tint=color*(.784+.293*abs(cos(a)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  })
  const petals=s.finish(root,'随风落樱',shader)
  petals.geometry.boundingSphere.radius+=5
  return petals
}

function fireflies(root,uniforms,r){
  const put=new Scenery()
  for(let i=0;i<71;i++){
    const x=(i%2?-3.141:4.66)+(r()-.5)*4.06,y=.245+r()*1.183,z=-7.269-r()*4.148
    const k=put.p.length/3
    for(const a of [-1,1])for(const b of [-1,1])put.vertex(x,y,z,0,1,0,0xffe488,1,a,b)
    put.i.push(k,k+2,k+1,k+2,k+3,k+1)
  }
  const shader=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
    varying vec2 st;
    varying float alpha;
    uniform float clock;
    void main(){
      st=uv;vec3 p=position;float id=position.x*11.36+position.z*143.;
      alpha=smoothstep(.04,.986,cos(id+clock*2.188));
      p.y+=sin(id+clock*.95)*.219;p.x+=.339*sin(clock*1.129+id);p.z+=.389*cos(clock*.816+id);
      vec4 centre=modelViewMatrix*vec4(p,1.);
      centre.xy+=st*(.074+.015*sin(id));
      gl_Position=projectionMatrix*centre;
    }`,
    fragmentShader:`
    varying vec2 st;
    varying float alpha;
    void main(){
      float k=length(st);
      float glow=1.-smoothstep(0.,1.,k);
      gl_FragColor=vec4(1.33,.916,.34,alpha*(.32*glow*glow+.78*(1.-smoothstep(.02,.233,k))));
      #include <colorspace_fragment>
    }`
  })
  return put.finish(root,'萤火虫',shader)
}

// 屏风、风吹的树冠和花坛分成几块，室内特写时让视锥体分别剔除。
export function grow(land,house,f,lights){
  const r=rng(482632),clock={value:0},cutout={value:new Float32Array([0,0,.21,0])}
  const wind=gardenMaterial(clock,.014,cutout),soft=gardenMaterial(clock,.006,cutout)
  const trees=[]
  function make(parent,name){
    const g=group(parent,name),petals=new Sprigs(r),branches=new Scenery()
    const finish=(cast=true,plant=soft)=>{
      petals.finish(g,name+' · 花叶',plant,cast&&name!=='海樱'&&name!=='庭树')
      branches.finish(g,name+' · 支架',undefined,cast)
    }
    return [g,petals,branches,finish]
  }
  const vine=[-1,1,0].map(side=>{
    const [pergola,tassels,poles,bind]=make(land,'紫藤花架')
    arbor(pergola,tassels,poles,side)
    bind(true,wind)
    return pergola
  })
  for(const [i,spot] of borders.entries()){
    const [bed,s,under,done]=make(land,'花境 '+i)
    plantsInBed(s,under,spot,i)
    f.shadow(bed,spot.x,.021,spot.z,spot.w*1.29,spot.d*1.73,.43,0x365134)
    done(true)
  }
  for(const [cx,cz,scale,type] of [[grove.x,grove.z,1.164,1],[-6.451,-2.116,1.36,0],[6.628,2.754,1.39,0],[1.862,5.886,1.236,2],[-5.087,5.719,1.026,0],[borders[1].x,borders[1].z,.977,2]]){
    const [canopy,s,wood,done]=make(land,type===1?'海樱':'庭树')
    tree(s,wood,r,cx,.015,cz,scale,type)
    // 外侧的枝杈接近墙时逐渐向外展开，避免硬切叶缘。
    if(type!==1){
      for(const obj of [s,wood]){
        for(let i=0;i<obj.p.length;i+=3){
          const back=abs(cz)>4,sign=Math.sign(back?cz:cx),k=i+(back?2:0),limit=back?4.138:5.977
          const gap=sign*obj.p[k]-limit
          if(gap<.763)obj.p[k]=sign*(limit+.763*Math.exp((gap-.763)/.763))
        }
      }
    }
    trees.push({canopy,cx,cz,scale})
    if(type===1){
      const grass=new Sprigs(r)
      flourish(grass,r,cx,cz,1.267,[0xfff6ba,0xf5f1db,0xffd956])
      const picker=rng(4398)
      for(let j=0;j<115;j++){
        const a=j*2.4,q=1.673*sqrt(picker())
        const x=cx+q*cos(a)-.411,z=cz+q*sin(a)
        grass.leaf(x,.049,z,a,.057+picker()*.024,.023,.01,0xffacbb,1.04,0xffe3cd)
      }
      grass.finish(canopy,'树下的小花',wind,true)
      wood.tower(cx,-.033,cz,1.271,1.271,.075,0x7d7b45,30,2)
      f.shadow(canopy,cx,.077,cz,3.126,2.941,.48,0x253c32)
    }
    done(true,wind)
  }
  const [banks,petals,ground,finish]=make(land,'篱边繁花')
  for(const s of [-1,1]){
    for(const x of [s*6.321,s*5.64]){
      for(let i=0;i<9;i++){
        const z= garden.edge+.565*i+.4
        if(z>garden.seam)continue
        const rad=.233+r()*.313
        if(x*s>6)petals.shrub(x,z< -9?.134:.186,z,rad,.24+.22*r(),.416,4167+s*(7+i),true)
        if(s*x>6)petals.rosette(x,.367+r()*.357,z,rad*.442,pick(r,palette),21)
        petals.grass(x,.004,z,23,.443,.242)
      }
    }
    for(const z of [-9.682,-8.17,-7.134]){
      const [x,y]=localXZ(swing,s*1.222,z+8.556)
      petals.grass(x,.016,y,37,.429,.261)
      petals.daisies(x,.008,y,.243,.251,4)
    }
  }
  for(let i=0;i<225;i++){
    const x=(r()-.5)*13.41,z=mix(garden.edge+.341,garden.seam-.134,r())
    if(abs(x-gate.x)<.923||abs(z+8.168)<.49&&x> -3.57&&x<3.464)continue
    const small=(x> -3.01&&x<3.664&&z>garden.edge+.857)
    petals.grass(x,-.019,z,5+r()*8,.25,small?.052:.151)
    if(i%5===0&&!small)petals.daisies(x,0,z,.17+r()*.07,.155,2)
  }
  for(let i=0;i<8;i++){
    const x=gate.x-.93-.177*r(),z=garden.edge+.491+i*.531
    petals.grass(x,0,z,7,.126,.09)
    petals.grass(2*gate.x-x,0,z,7,.148,.121)
  }
  for(let i=0;i<14;i++){
    const z=-11.12+.255*(i%2),x=3.197+i*.213
    petals.daisies(x,.003,z,.246+r()*.226,.164,4,[0xffd340,0xffd981,0xfff3a7])
    petals.grass(x,0,z,19,.341,.303)
  }
  // 台阶两侧与花坛边缘长出矮草。草尖在石缝处数厘米高，板面和甲板上不长草。
  const pads=steppingStones().map(([x,z,a,w,d])=>[x,z,cos(a),sin(a),w*.5,d*.5])
  const field=rng(8864)
  for(let i=0;i<2237;i++){
    const x=(field()-.5)*13.44,z=mix(garden.edge+.142,garden.seam-.074,field())
    let gap=1
    for(const [px,pz,u,w,m,n] of pads){
      const dx=x-px,dz=z-pz
      gap=Math.min(gap,Math.max(abs(dx*u-dz*w)-m,abs(dx*w+dz*u)-n))
    }
    if(gap<.029)continue
    const hue=blend(0x598a3e,0xbac85c,field())
    const size=Math.min(.161,.018+.423*gap)*(.284+.437*field())
    petals.grass(x,-.018,z,6+7*field(),Math.min(gap,.109),size,hue)
    if(i%25===1&&gap>.112){
      petals.daisies(x,-.006,z,.085+.074*field(),.089,3)
    }
  }
  finish(false,wind)
  const bulbs=new Scenery()
  lattice(house,r,soft,{bulb(x,y,z,radius){
    bulbs.mound(x,y,z,radius,radius*1.21,radius,0xffffff,8,5,0,0,0xffffff,1)
    if(abs(x)>.9)lights.glow(house,x,y,z,.577)
  }})
  const bulbMaterial=lights.lamp.clone();bulbMaterial.vertexColors=true
  const wire=bulbs.finish(house,'檐灯',bulbMaterial)
  const flies=fireflies(banks,{clock},r)
  const falling=drift(land,clock,cutout)
  return (time,night,cam,life,frame)=>{
    clock.value=time
    for(let i=0;i<vine.length;i++)vine[i].visible=frame[i]
    // 院后、东西两侧的树在剖开的那一侧移出画面，仍保留远窗外景。
    const a=cam.position,look=life?v(life.x,life.y+.731,life.z):null
    for(const {canopy,cx,cz,scale} of trees){
      const front=life?.z>=-3.68||life?.floor===2
      const behind=cz>4&&a.z>3.57||abs(cx)>6&&a.x*cx>0&&abs(a.x)>5.275
      const blocking=cz< -4&&front&&a.z< -3.37
      const crown=hypot(a.x-cx,a.z-cz)<2.19*scale&&a.y<4.855*scale
      const near=look&&crosses(look,a,{x:cx,z:cz},0,2.517*scale,0,4.654*scale,4.351*scale,4.598*scale)
      canopy.visible=!(behind||blocking||crown||near||front&&a.y>6&&abs(cx)>6)
    }
    flies.visible=night
    falling.visible=!night&&trees[0].canopy.visible
    bulbMaterial.emissiveIntensity=lights.lamp.emissiveIntensity
    const c=cutout.value
    if(!life){c[3]=0;return}
    const eye=look.applyMatrix4(cam.matrixWorldInverse)
    const depth=-eye.z
    c[0]=eye.x/depth;c[1]=eye.y/depth;c[2]=clamp(1.103/depth,.151,.39)
    c[3]=life.floor===1&&depth>.16&&cam.position.z<0?depth-.17:0
  }
}
