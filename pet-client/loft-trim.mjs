// 阁楼的圆窗与立面同心。窗内能看到实际海面和天空；拉开近侧墙时，
// 护墙板、窗帘、窗套、画框和搁架一起让开，避免留下悬在空中的摆件。
import { T,TAU,v,mat,mesh,group,block,ball,oval,bar,tube,grid,painted,shade,clamp,mix } from './loft-forms.mjs'
import { halfX as X } from './loft-layout.mjs'
import { oak,lightOak,darkWood,honey,brass,cream,mist } from './loft-finish.mjs'
const {sin,cos,PI}=Math

export function atticGable(g,f,h){
  const peak=1.375,cy=3.393,r=.429
  const tri=new T.Shape()
  tri.moveTo(-X,h);tri.lineTo(X,h);tri.lineTo(0,h+peak);tri.closePath()
  const cut=new T.Shape()
  cut.absarc(0,cy,r,0,TAU,true)
  tri.holes.push(cut)
  mesh(g,new T.ShapeGeometry(tri,30),mat(0xffecd6,{side:T.DoubleSide}))
  for(const s of [-1,1]){
    const x=s*X/2,y=h+peak*.5-.046
    const slope=-s*Math.atan2(peak,X)
    f.board(g,oak,x,y,.084,Math.hypot(X,peak),.101,.196,.015).rotation.z=slope
    f.board(g,lightOak,x,y-.066,.096,Math.hypot(X,peak),.034,.157,.007).rotation.z=slope
    f.board(g,honey,s*2.979,h+.279,.052,.117,.576,.106)
    for(let j=1;j<=20;j++){
      const dx=.465+.237*j,high=peak*(1-dx/X)-.117
      if(high>.021)block(g,0xe8c8ad,s*dx,h+high/2,.003,.007,high,.006)
    }
  }
  for(const [c,radius,width,z] of [[darkWood,r+.035,.064,.021],[lightOak,r+.031,.057,.059],
    [oak,r-.013,.021,.081],[brass,r+.071,.012,.095]]){
    oval(g,c,0,cy,z,radius,width,1,64)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    ball(g,brass,(r+.037)*sin(a),cy+(r+.037)*cos(a),.112,.012,.012,.007,8)
  }
  f.board(g,honey,0,cy,.001,.044,2*r,.059,.008)
  f.board(g,honey,0,cy,.001,2*r,.044,.059,.008)
  const glass=new T.Shape()
  glass.absarc(0,0,r,0,TAU,false)
  const pane=mesh(g,new T.ShapeGeometry(glass,32),mat(0x98d3f4,{transparent:true,opacity:.126,depthWrite:false}),0,cy,-.021)
  pane.castShadow=false
}

export function lowerPanels(g,f,width,k){
  const height=k===0?.897:.846
  const n=Math.round(width/.263)
  const step=width/n
  for(let i=0;i<n;i++){
    const c=[0xb6cdd7,0xc2d5db,0xbdd0df,0xc4d6de][(i+3*k)%4]
    f.board(g,c,-width/2+step*(i+.5),height*.518+.037,.023,step-.004,height-.061,.044,.006)
  }
  f.board(g,0x849caf,0,height-.014,.033,width,.045,.046)
  f.board(g,cream,0,height+.016,.049,width,.054,.087,.013)
  f.board(g,lightOak,0,height+.063,.065,width,.037,.123,.009)
  f.board(g,0xf9edd8,0,.11,.058,width,.052,.064)
}

// 内层是透光亚麻，外层束在两侧。纹理沿褶皱展开，折边与布片共享同一条采样曲线。
export function tiebacks(pane,f,s,w,h,top,z){
  const length=h+.236,base=s*(w*.481)
  const line=(u,t)=>{
    const tied=Math.exp(-(((t-.357)*7.87)**2))
    const a=(4*u+.085*sin(t*6.4+u*3.17))*TAU
    const width=.548+.19*(1-t)-.406*tied
    const x=base+s*(.055+.102*sin((1-t)*PI)+.035*tied)+(u-.5)*width
    const y=top-(1-t)*length-.014*cos(a)*(1-t)-.098*(.48-u)*s*(1-t)
    const d=(.062-.026*tied)*sin(a)+.023*sin(4*t+u*2.26)+.076*(1-t)
    return [x,y,z+.149+d]
  }
  const geo=grid(56,39,line,{wrap:false})
  painted(geo,(_x,_y,_z,u,t)=>{
    const edge=Math.min(u,1-u),lit=.49+.41*cos((u*4+.085*sin(t*6.4+u*3.17))*TAU)
    const base=shade(0x83a5c0,0xd7e6ea,lit)
    if(edge<.031||t<.032)base.lerp(new T.Color(0xfff6d8),.83)
    return base
  })
  const fabric=f.fabric(0xffffff).clone()
  fabric.vertexColors=true;fabric.side=T.DoubleSide
  mesh(pane,geo,fabric)
  for(const p of [.328,.375]){
    const pts=[]
    for(let j=0;j<=32;j++){
      const u=j/32
      pts.push([base+s*.189+(u-.5)*.279,top-(1-p)*length+.034*(u*2-1)**2,z+.204+.047*sin(u*PI)])
    }
    tube(pane,0xf7cf90,pts,.014,20,7)
  }
  const x=base+s*.088,y=top-.653*length
  tube(pane,brass,[[x,y+.05,z+.224],[x-s*.047,y-.028,z+.246],[x-s*.025,y-.111,z+.262]],.009)
  ball(pane,brass,x-s*.025,y-.117,z+.262,.024)
  for(let i=0;i<9;i++){
    const a=TAU*i/9
    bar(pane,i%3?0xffda96:cream,[x-s*.025,y-.133,z+.262],[x-s*.025+.034*sin(a),y-.227+.013*cos(a),z+.262+.034*cos(a)],.005,.009,5)
  }
}
