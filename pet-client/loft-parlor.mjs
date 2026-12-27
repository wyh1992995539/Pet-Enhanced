// 朝屋内看的一面。墙裙和装饰都装在对应的墙体上，与近侧墙一起让开视线。
import { T,TAU,rng,group,mesh,mat,block,ball,cyl,spin,bar,oval,tube,grid,painted,shade,batch,canvasTexture } from './loft-forms.mjs'
import { oak,lightOak,darkWood,cream,indigo,enamel,brass,mist,pot } from './loft-finish.mjs'
import { star,ship,trailing,gallery } from './loft-keepsakes.mjs'
import { whaleMark } from './loft-textiles.mjs'
const {sin,cos,PI,abs}=Math
function tideChart(c){
  const r=rng(182)
  c.fillStyle='#b9d5d0';c.fillRect(0,0,1216,800)
  c.lineWidth=1.2;c.strokeStyle='#ecf3da'
  for(let i=0;i<16;i++){
    c.beginPath();c.moveTo(8+i*80,0);c.lineTo(8+i*80,800);c.stroke()
    c.beginPath();c.moveTo(0,i*80);c.lineTo(1216,i*80);c.stroke()
  }
  function shape(d,color){
    c.fillStyle=color;c.fill(new Path2D(d))
  }
  function island(d){
    const shape=new Path2D(d)
    for(const [width,color] of [[47,'#abd1ce'],[31,'#d0e6d8'],[19,'#849fa1'],[15,'#fff1c8']]){
      c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.stroke(shape)
    }
    c.fillStyle='#a2ac79';c.fill(shape)
    c.save();c.clip(shape)
    for(let k=0;k<135;k++){
      const x=r()*1216,y=r()*800,q=9+r()*19
      c.fillStyle=k%2?'#789365':'#899c62'
      c.beginPath();c.moveTo(x-q,y);c.lineTo(x,y-q*1.6);c.lineTo(x+q,y);c.fill()
    }
    c.restore()
  }
  island('M-20 192 C90 225 121 255 207 231 Q291 197 332 252 T413 330 C449 373 366 379 350 399 T237 418 Q181 423 166 490 T111 546 L-21 594Z')
  island('M1223 214Q1114 205 1092 271Q1075 307 1013 294Q918 279 937 379T842 507Q781 544 786 652Q774 703 707 733L532 844H1230Z')
  island('M496 446 Q516 414 570 437 Q629 424 640 474 L620 545L518 562L482 513Z')
  island('M610 257Q650 207 701 212L774 165L814 197Q868 245 820 295Q777 321 702 284L653 299Z')
  island('M195 749Q227 705 208 686 Q184 655 231 625 L346 674 Q391 737 363 769L347 814H101Z')
  for(const [x,y,s] of [[142,329,1.18],[208,312,1],[1085,429,.83],[939,604,1.23],[997,593,.82],[529,477,1.11],[699,249,.75]]){
    c.save();c.translate(x,y);c.scale(s,s)
    shape('M-23 12H23V-19L0-38L-23-19Z','#fff2d8')
    shape('M-34 -17L0 -44L34 -17L26 -16L0 -34L-25 -16Z','#9b5439')
    shape('M-6 12V-8H6V12Z M-18 -11H-10V-3H-18Z M11 -11H18V-3H11Z','#335776')
    c.restore()
  }
  c.lineWidth=4;c.setLineDash([11,13]);c.lineCap='round';c.strokeStyle='#a4543f'
  c.stroke(new Path2D('M583 447 Q608 343 503 325Q474 313 418 362 M626 461C732 467 772 396 761 298 M630 525Q716 617 794 592'))
  c.setLineDash([])
  for(const [x,y] of [[583,447],[418,362],[626,461],[761,298],[630,525],[794,592]]){
    c.beginPath();c.arc(x,y,8,0,TAU);c.stroke();c.fillStyle='#fff3cd';c.fill()
  }
  for(const [x,y,s] of [[264,532,.8],[880,343,.63],[707,463,.74]]){
    c.save();c.translate(x,y);c.scale(s,s)
    shape('M-41 0H46L32 17H-29Z','#3b6078');shape('M-33 -6L-3 -67V-6Z M2 -6V-58L35 -6Z','#fff9dc')
    shape('M-4 -67V-82L-32 -73Z','#cc6850');c.restore()
  }
  whaleMark(c,512,674,154,'#436e91','#f9ecd0','#19385c')
  c.save();c.translate(1032,142)
  c.strokeStyle='#5a746c';c.lineWidth=3
  for(const rad of [63,71]){c.beginPath();c.arc(0,0,rad,0,TAU);c.stroke()}
  for(let j=0;j<8;j++){
    c.save();c.rotate(j*PI/4)
    const len=j%2?58:94
    shape('M0 0L-13 -13L0 -'+len+'Z',j%2?'#a76e52':'#355d76')
    shape('M0 0L13 -13L0 -'+len+'Z','#fff3cc');c.restore()
  }
  c.restore()
  c.fillStyle='#31546b';c.textAlign='center';c.font='bold 64px "SimSun",serif';c.fillText('白 帆 湾',288,117)
  c.font='17px Georgia,serif';c.fillText('T H E   S A I L O R ’ S   C H A R T',287,159)
  c.font='bold 26px "Microsoft YaHei",sans-serif'
  for(const [x,y,s] of [[552,610,'小鲸屿'],[743,130,'风车岛'],[358,462,'灯塔岬'],[949,691,'海岸小镇']])c.fillText(s,x,y)
  for(let j=0;j<25893;j++){
    c.fillStyle=j%2?'#ffefca26':'#7c462315'
    c.fillRect(r()*1216,r()*800,1+r()*4,1+r()*4)
  }
}
function chart(g,f,x){
  const p=group(g,'白帆湾海图',x,1.925,.066)
  f.board(p,darkWood,0,0,0,1.959,1.36,.084,.021)
  block(p,cream,0,0,.044,1.869,1.269,.014,.007)
  const map=canvasTexture(1216,800,tideChart)
  mesh(p,new T.PlaneGeometry(1.739,1.144),mat(0xf6edd6,{map}),0,0,.052)
  for(const s of [-1,1]){
    bar(p,brass,[s*.924,-.628,.054],[s*.924,.628,.054],.006)
    bar(p,brass,[-.926,s*.624,.054],[.926,s*.624,.054],.006)
    for(const t of [-1,1])ball(p,brass,s*.924,t*.621,.059,.016)
  }
}
function helm(g,x,y){
  const h=group(g,'舵轮',x,y,.075)
  cyl(h,oak,0,0,0,.139,.117,.14,32).rotation.x=PI/2
  cyl(h,brass,0,0,.074,.101,.061).rotation.x=PI/2
  star(h,indigo,0,0,.11,.071,4)
  for(let i=0;i<8;i++){
    const spoke=group(h,'')
    spoke.rotation.z=TAU*i/8
    spin(spoke,darkWood,0,0,0,[[.043,.086],[.04,.157],[.021,.184],[.023,.247],[.04,.317],[.027,.352],[.021,.407],[.037,.464],[.034,.511],[.017,.524],[0,.526]],10)
    cyl(spoke,brass,0,.395,0,.034,.054)
    ball(spoke,brass,0,.341,.049,.013)
  }
  oval(h,oak,0,0,0,.341,.049)
  for(const d of [-1,1])oval(h,brass,0,0,.036,.341+d*.03,.006)
}

function wainscot(g,f,x,w){
  const p=group(g,'护墙板',x,0,0),n=Math.max(1,Math.round(w/.815))
  const width=w/n
  block(p,0xa5b7bd,0,.459,.014,w,.706,.027)
  for(let i=0;i<n;i++){
    const u=-w*.5+(i+.5)*width
    block(p,0x78959f,u,.443,.028,width-.078,.574,.024,.011)
    block(p,0xc1d0cc,u,.445,.038,width-.111,.541,.023,.011)
    block(p,0xb0c3c8,u,.445,.047,width-.169,.489,.021,.01)
  }
  f.board(p,0x76929f,0,.788,.039,w,.063,.049)
  f.board(p,0xffedcf,0,.822,.044,w,.037,.077,.009)
  f.board(p,lightOak,0,.862,.043,w,.044,.101,.011)
}

function china(g,x,y,r,fruit=false){
  const p=group(g,'手绘陶盘',x,y,.048)
  p.scale.setScalar(r)
  const dish=spin(p,cream,0,0,0,[[0,-.09],[.43,-.113],[.829,.007],[.982,.153],[1,.221],[.965,.244],[.675,.034],[0,.02]],36)
  dish.rotation.x=PI/2
  oval(p,enamel,0,0,.216,.956,.024)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    ball(p,i%2?mist:enamel,.787*sin(a),.787*cos(a),.132,.059,.091,.019,8).rotation.z=-a
  }
  if(!fruit){
    const map=canvasTexture(256,256,c=>whaleMark(c,123,139,222,'#446e97','#88b6cc','#122e54'))
    const whale=mesh(p,new T.PlaneGeometry(1.24,1.24),mat(0xffffff,{map,alphaTest:.36}),0,0,.062)
    whale.castShadow=false
  }else{
    ball(p,0xf5a745,0,-.104,.061,.395,.358,.041)
    bar(p,darkWood,[0,.201,.064],[.116,.429,.071],.027)
    ball(p,0x588261,-.159,.308,.066,.203,.103,.033).rotation.z=-.467
  }
}
export function parlor(g,f,k,width){
  if(k===0)wainscot(g,f,4.582,1.927)
  if(k===2||k===3)wainscot(g,f,0,width)
  if(k===2){
    chart(g,f,-3.906)
    helm(g,3.333,2.112)
    const shelf=group(g,'航海纪念架',3.39,1.291,.026)
    f.board(shelf,lightOak,0,0,.113,1.897,.069,.254,.015)
    for(const s of [-1,1]){
      bar(shelf,brass,[s*.692,-.294,0],[s*.692,-.039,.197],.014)
      block(shelf,darkWood,s*.692,-.15,.018,.057,.293,.039,.009)
    }
    ship(shelf,f,-.518,.036,.126,.617,.173)
    trailing(shelf,f,.592,.036,.127,.665,471)
    for(let i=0;i<3;i++)block(shelf,[0x876357,mist,enamel][i],.036,.06+i*.046,.128,.319,.046,.156,.008).rotation.y=.096*i
    pot(g,f,-1.026,1.17,.168,.544,357,true)
    pot(g,f,-.733,1.17,.192,.446,724)
  }
  if(k===3){
    for(const [x,y,r,k] of [[3.243,2.327,.177,1],[3.436,1.874,.264,0],[3.263,1.448,.164,1]])china(g,x,y,r,k)
    const frame=gallery(f)
    frame(g,.258,1.932,.061,.571,.702,2,-.021)
    pot(g,f,1.713,1.213,.135,.588,85,true,0xa7c5c3)
    pot(g,f,2.025,1.213,.16,.463,672)
  }
  if(k===1){
    // 跟着踏步升高的相框。楼梯口不放会侵入通行区域的搁板。
    const frame=gallery(f)
    frame(g,-.166,2.442,.038,.542,.627,1)
    frame(g,-.737,1.975,.04,.442,.516,0,-.061)
    frame(g,-.019,1.636,.038,.425,.448,2,.022)
  }
}

export function clockFace(g){
  const map=canvasTexture(384,384,c=>{
    c.fillStyle='#fff5d8';c.fillRect(0,0,384,384)
    c.fillStyle='#263c5a';c.textAlign='center';c.textBaseline='middle';c.font='bold 38px Georgia,serif'
    for(let i=1;i<=12;i++){
      const a=TAU*i/12
      c.fillText(String(i),192+sin(a)*138,194-cos(a)*138)
    }
    for(let i=0;i<60;i++){
      c.save();c.translate(192,192);c.rotate(i*TAU/60)
      c.fillRect(-1.5,-178,3,i%5===0?14:7);c.restore()
    }
    whaleMark(c,191,254,72,'#5687a5','#afc8c9','#223c60')
  })
  mesh(g,new T.CircleGeometry(.289,64),mat(0xffffff,{map}),0,0,.06)
  oval(g,brass,0,0,.05,.303,.012,1,56)
  oval(g,oak,0,0,.039,.322,.016,1,56)
}

export function drapery(pane,f,s,w,h,top,z){
  const x0=s*(.459*w+.022)
  const cloth=grid(48,32,(u,t)=>{
    const q=TAU*4*u
    const x=x0+(u-.5)*(.325+.172*(1-t)-.151*sin(PI*t)**2)+.115*s*sin(PI*t)
    const y=top-.039-(1-t)*(h+.226)+.026*sin(q)*((1-t)**2)
    const d=z+.073+.058*cos(q)+.013*sin(7*t)+.069*(1-t)
    return [x,y,d]
  },{wrap:false})
  painted(cloth,(_x,_y,_z,u,t)=>{
    const color=shade(0x79949f,0xcbd6cf,.52+.464*cos(u*TAU*4))
    if(t<.035||t>.96||Math.min(u,1-u)<.024)return new T.Color(cream)
    if(t<.074||Math.min(u,1-u)<.048)return new T.Color(0xdaaa6a)
    return color
  })
  const m=f.fabric(0xffffff).clone()
  m.vertexColors=true;m.side=T.DoubleSide
  mesh(pane,cloth,m)
  const x=x0+.115*s,y=top-h*.54-.161
  oval(pane,brass,x,y,z+.121,.136,.012,.643).rotation.x=PI/2
  star(pane,brass,x,y,z+.213,.062,5)
  tube(pane,0xefcd89,[[x,y,z+.218],[x+.043*s,y-.111,z+.214],[x-.04*s,y-.209,z+.225]],.007,12)
  ball(pane,brass,x-.04*s,y-.207,z+.225,.02)
}
