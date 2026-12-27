import { T,TAU,rng,clamp,mix,smooth } from './loft-forms.mjs'
import { Scenery,coastalPaint,blend } from './loft-scenery.mjs'
import { waterline,stone } from './loft-coast.mjs'

const {sin,cos,abs,max}=Math
// 三道山系彼此错开。近处有沙洲、裸岩、疏林，中景长着杉树，最远的山顶有雪。
// 在极坐标里闭合首尾，海峡和谷口单独下沉到海面下，水面反射仍能看到真实地形。
function profile(a,k){
  const q=a+2.176*k
  const crest=sin(q*5+.364)+.81*cos(q*9)+.37*sin(21*q-.42)
    +.154*sin(36*q-1.962)+.116*cos(64*q+1.43)+.058*cos(118*q)
  const gap=Math.acos(cos(a+.021))
  const opening=smooth((gap-[.051,.227,.464][k])/[.438,.46,.581][k])
  const cut=k===2?.966*smooth((cos(4*a+1.186)-.598)*2.82):k===1?.864*smooth((cos(6*a+.424)-.817)*6.44):0
  const shoulder=max(0,1+crest*.411+.097*cos(q*23))
  const top=[19.8,12.74,7.64][k]*shoulder*opening*(1.-cut)
  const far=k===0
  const base=[93.5,71.5,52.1][k]+4.72*sin(5*a+2*k)+3.52*cos(a*8+k*4.1)+1.89*sin(a*17+.238*k)
  return [base,top+(far?.87:-.73),smooth(.583+.519*cos(a*14+2.11))]
}

function hill(a,k,u,snow,r){
  const [base,h,stone]=profile(a,k)
  const f=sin(a*19+u*3.68+k)*.542+cos(9*a-2.04*u-.14*k)*.54
  const ridge=sin(a*33-u*2+.486*k)*.557+.388*sin(a*52+u*6.117)+cos(a*127+u*3.)*.105
  const near=k===2
  const d=base+u*[38,28,21][k]+f*1.43+ridge*.977+r()*.217
  const t=clamp((u-.031)/.831)
  const shape=mix(smooth(t),t,.582)
  const curve=sin(Math.PI*u)
  // 各条山脊有独立走向，陡坡和缓坡都不垂直挤出。
  const apron=near?.744*stone*smooth(u*7.88)+.224:0
  const crown=sin(6*a-.846*k)+.677*cos(11*a+2.33)
  const rough=curve*(f*1.36+ridge*(near?1.427:2.434))*(.682+.236*crown)
  const land=smooth(h/3.114)
  const shelf=u<.0625?-1.264:0
  const y=waterline+(h<=0?h-.681:mix(-.118,h,shape)+land*(apron*(1-u)+rough)
    +(r()-.5)*.195*land+shelf-smooth((u-.812)/.189)*h*.884)
  const height=y-waterline
  const rock=blend(0x5a737c,0x929594,stone)
  let tint
  if(near){
    const green=blend(0x3f7166,0x93ad71,clamp(.455+.244*crown+.236*ridge))
    const crag=stone*smooth((f-.154)*2.991)
    const shore=blend(0xe5c68e,rock,smooth((stone-.261)*1.811))
    tint=blend(shore,blend(green,rock,crag),smooth((height-.641-stone*.62)/.788))
  }else{
    tint=k?blend(0x487688,0x69988c,.582+.22*f+.237*ridge):blend(0x567899,0x83a5c3,.56+.26*ridge+.228*crown)
    if(!k)tint=blend(tint,snow,smooth((height-22.79-f*1.319-ridge*2.734)/1.829))
  }
  return {x:d*sin(a),z:-d*cos(a),y,height,tint,stone}
}

function stand(s,r,spot,near,depth){
  const {x,y,z,stone}=spot
  const open=sin(x*.392+z*.317)+.581*cos(.675*z+.26*x)
  if(open<-.94||r()<(near?.29:.337)+stone*.193)return false
  const pines=depth>.54||r()>.619
  const u=.458+r()*.743
  const sun=near?0xa6b76b:0x6d9d8d
  const shade=near?0x326b59:0x386377
  const c=blend(shade,sun,r()*.584+.106*open)
  if(pines){
    const height=(near?1.563:2.091)*u
    s.tower(x,y-.416,z,.546*u,.021,height+.36,c,6,0,.615)
    if(u>.724)s.tower(x,y+.245*height,z,.493*u,.013,height*.829,c,6,0,.762)
  }else{
    const width=1.013*u
    s.mound(x,y+.186*u,z,width,.984*u,width,c,6,4,0,.184,blend(c,sun,.521),.732)
  }
  return true
}

// 一圈岸线的径向距离存在单行纹理中。左右各补一个相同的样本，过滤时海峡接缝也连续。
function coastProfile(depth){
  const el=document.createElement('canvas')
  const n=depth.length
  el.width=n+2;el.height=1
  const ctx=el.getContext('2d'),row=ctx.createImageData(n+2,1)
  for(let i=0;i<n+2;i++){
    const d=depth[(i+n-1)%n]
    row.data.set([Math.round(clamp((d-32)/64)*255),d<96?255:0,0,255],i*4)
  }
  ctx.putImageData(row,0,0)
  const texture=new T.CanvasTexture(el)
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  return texture
}

export function ranges(g,uniforms){
  const r=rng(48276),terrain=new Scenery(),woods=new Scenery()
  const depth=new Float32Array(463).fill(96)
  for(let k=0;k<3;k++){
    const n=[528,498,depth.length][k],rows=k===2?16:13,start=terrain.p.length/3
    for(let i=0;i<n;i++){
      let last
      for(let j=0;j<=rows;j++){
        const u=j/rows,near=k===2
        const a=(i+.14*sin(u*4.8+i*1.448))*TAU/n
        const spot=hill(a,k,u,0xf0f6ff,r)
        const {x,y,z,height,tint,stone:rock}=spot
        if(near&&last&&last.y<waterline&&height>=0){
          const f=(waterline-last.y)/(y-last.y)
          depth[i]=Math.min(depth[i],Math.hypot(mix(last.x,x,f),mix(last.z,z,f)))
        }
        last=spot
        const tree=k&&height>1.08&&j>2&&j<rows-1&&stand(woods,r,spot,near,u)
        const boulder=near&&height>-.4&&height<1.718&&rock>.293&&j<=3&&r()>.54
        const v=terrain.vertex(x,y,z,0,1,0,tint,(.912+r()*.134)*(tree?.648:boulder?.613:1))
        if(j){
          const b=start+((i+1)%n)*(rows+1)+j
          if((i+j)%2)terrain.i.push(v-1,b-1,v,v,b-1,b)
          else terrain.i.push(v-1,b-1,b,v-1,b,v)
        }
        if(boulder){
          const w=.426+r()*1.184
          const low=Math.min(y-.391,waterline-.141)
          stone(woods,x,low,z,w,y-low+w*(.338+rock*.257),.985*w,r)
        }
      }
    }
  }
  const material=coastalPaint(uniforms,3)
  const mountain=terrain.finish(g,'远山与海岬',material)
  mountain.geometry.computeVertexNormals()
  woods.finish(g,'对岸的林地',material)
  return coastProfile(depth)
}
