// 顺着海岬排开的实体街屋。每栋房屋的尺寸和坡顶各异，临海面有窗棂、
// 百叶、花箱、挑篷和入户台阶。照明单独合批，日间不提交发光窗。
import { TAU,v,group,mesh,T,rng,mix } from './loft-forms.mjs'
import { Scenery,blend,tone,coastalPaint } from './loft-scenery.mjs'
import { waterline,stone,islet,bayTree,cypress,shrub,flowers,fence } from './loft-coast.mjs'
const {cos,sin,PI,max,min,abs,hypot,floor}=Math
const trim=0xffedc3,seaGlass=0x305971,navy=0x254762,iron=0x333d4b
const timber=0x8e5039,amber=0xffd396,darkWood=0x573f37
const roofPalette=[0xc45740,0xa54242,0x39707a,0x316078,0xc0825d,0xab5056,0xbf6441,0x5c7982]
const paint=[0xffd9a4,0xf7ead5,0xf0b098,0xfff3db,0xecd69a,0xc6e1d8,0xe6e9e6,0xf6c193]
const awnings=[0xd45e4a,0x38827d,0xb94e48,0x4278a1,0xcf7a39]
const blossom=[0xff8c7e,0xffd496,0xffe6b9,0xf8a786,0xeb8598]
const pick=(r,values)=>values[floor(r()*values.length)]

function frame(s,x,y,z,yaw){
  const u=cos(yaw),w=sin(yaw),right=v(u,0,-w)
  const at=(a,b,c)=>[x+u*a+w*c,y+b,z-w*a+u*c]
  return {
    at,yaw,
    pane:(a,b,c,W,H,color,target=s)=>target.tile(v(...at(a,b,c)),right.clone().multiplyScalar(W/2),v(0,H/2,0),color),
    box:(a,b,c,l,h,d,color,tilt=0,pitch=0)=>s.box(...at(a,b,c),l,h,d,color,yaw,pitch,tilt)
  }
}

function cottage(s,glow,r,x,y,z,W,H,D,yaw,roof,body,opts={}){
  const {at,box,pane}=frame(s,x,y,z,yaw)
  const {levels=H>3.25?2:1,shop=false,rich=true}=opts
  const half=W*.5,d=D*.5,e=H/levels
  const angle=.51+.196*r(),rise=half*Math.tan(angle),peak=H+rise
  const shadow=tone(roof,.431),border=blend(body,trim,.61)
  const blinds=pick(r,[navy,0x357570,0x37667b,0x678452,0x954c37,0x385478])
  const awning=pick(r,awnings)
  const glass=blend(seaGlass,0x9fcbcd,.11+.21*r())
  const detail=rng(147029+floor(139*x+31*z))
  const shutters=detail()>.409,planters=detail()>.365
  // 墙基向下埋进台地。檐下的深色带和窗楣投影随房屋尺寸变化。
  box(0,H*.5-.13,0,W,H+.26,D,body)
  box(0,-.079,0,W+.11,.363,D+.137,0x958575)
  box(0,.097,0,W+.136,.085,D+.159,0xd3b79d)
  if(levels===2)box(0,e-.02,0,W+.047,.083,D+.062,blend(body,0xb9764d,.411))
  for(const a of [-1,1]){
    const face=v(sin(yaw)*a,0,cos(yaw)*a)
    s.tri(at(-half,H,a*d),at(half,H,a*d),at(0,peak,a*d),body,face)
    const length=(half+.165)/cos(angle)
    box(a*(half+.165)/2,peak-(half+.165)*Math.tan(angle)*.5,0,length,.173,D+.345,roof,-a*angle)
    box(a*(half+.156),H-.16,0,.108,.152,D+.38,shadow)
    for(const f of [-1,1]){
      box(a*(half+.137)/2,peak-(half+.137)*Math.tan(angle)*.5-.046,f*(d+.174),length,.128,.083,shadow,-a*angle)
      box(a*(half+.137)/2,peak-(half+.137)*Math.tan(angle)*.5+.027,f*(d+.196),length,.075,.062,border,-a*angle)
    }
    // 瓦列与烟囱，不沿墙面铺重复贴片。
    const count=rich?7:3
    for(let j=1;j<=count;j++){
      const dx=(half+.165)*j/(count+1)
      box(a*dx,peak-dx*Math.tan(angle)+.097,0,.043,.047,D+.287,tone(roof,.77+.35*r()),-a*angle)
    }
    box(a*half,H*.5,d,.119,H,.084,border)
    box(a*half,H-.114,0,.094,.16,D+.038,blend(body,shadow,.41))
  }
  box(0,peak+.048,0,.171,.167,D+.476,roof)
  if(rich||r()>.28){
    const dx=(r()>.5?-1:1)*W*.286,zz=-.221*D
    const brick=blend(roof,0xca774a,.733)
    box(dx,peak-.048,zz,.337,rise+.577,.353,brick)
    box(dx,peak+rise*.5+.193,zz,.429,.159,.438,shadow)
    box(dx,peak+rise*.5+.282,zz,.394,.052,.397,trim)
  }
  const lite=(a,b,c,w,h,side=false)=>{
    const {pane:panel}=side?frame(s,...at(a,b,c),yaw+PI/2):frame(s,...at(a,b,c),yaw)
    panel(0,0,.001,w+.11,h+.135,blend(0x4d403b,body,.24))
    panel(0,0,.01,w+.061,h+.069,border)
    panel(0,0,.021,w,h,glass)
    const lit=r()>.272
    if(lit)panel(0,0,.029,w*.946,h*.96,pick(r,[amber,0xffb66b,0xffedb5]),glow)
    panel(0,.046*h,.038,w,.043,trim)
    panel(0,0,.041,.042,h,trim)
    if(!side){
      box(a,b-h/2-.041,c+.052,w+.17,.077,.134,border)
      if(!rich&&h>.66){
        if(shutters){
          for(const sign of [-1,1]){
            const side=sign*(w*.691+.034)
            panel(side,0,.031,w*.303,h+.043,blinds)
            for(const t of [-1,1])panel(side,t*h*.296,.04,w*.314,.063,tone(blinds,1.53))
          }
        }else{
          box(a,b+h*.5+.074,c+.077,w+.189,.124,.241,blend(roof,body,.337))
        }
        if(planters){
          box(a,b-h*.5-.029,c+.102,w+.11,.149,.231,0xa75b45)
          for(let i=-1;i<=1;i++){
            const x=a+i*w*.324
            s.mound(...at(x,b-h*.5+.097,c+.157),.161,.145,.138,0x315849,6,4,0,.09,0x93aa55)
            panel(x-a+.014,.177-h*.5,.272,.142,.097,pick(detail,blossom))
          }
        }
      }
      if(rich){
        for(const sign of [-1,1])panel(sign*(w*.73+.029),0,.031,w*.344,h+.054,blinds)
        if(r()>.349){
          box(a,b-h/2-.032,c+.11,w*1.112,.144,.168,0x955a42)
          box(a,b-h/2+.053,c+.11,w*1.191,.095,.153,0x45603a)
          for(let k=0;k<5;k++)panel((k-2)*w*.241,-h*.5+.102+.069*r(),.21,.096,.084,pick(r,blossom))
        }
      }
    }
  }
  const topWidth=min(.535,W*.185)
  if(rise>.667){
    lite(0,H+rise*.353,d+.017,topWidth,topWidth*.942)
    if(rich)box(0,H+.712*rise,d+.061,topWidth*1.291,.074,.165,border)
  }
  const count=rich&&W>3.07?3:2
  for(let j=0;j<levels;j++){
    const yy=e*(j+.517),ht=min(e*.456,1.09)
    for(let n=0;n<count;n++){
      const xx=W*((n+.5)/count-.5)
      if(!j&&n===(count===3?1:0)){
        const h=min(e*.768,1.674),w=min(.788,W*.246)
        box(xx,h/2+.078,d+.031,w+.134,h+.197,.089,border)
        box(xx,h/2+.078,d+.087,w,h+.053,.067,blinds)
        pane(xx,h*.724,d+.13,w*.694,h*.31,seaGlass)
        pane(xx,h*.724,d+.14,w*.698,.048,trim)
        pane(xx,h*.724,d+.143,.044,h*.315,trim)
        pane(xx+.249*w,h*.393,d+.14,.081,.089,0xe7ae53)
        box(xx,.091,d+.228,w+.25,.192,.396,0xad9377)
        continue
      }
      lite(xx,yy,d+.013,min(.688,.507*W/count),ht)
    }
    if(rich){
      for(const far of [-.229,.229])lite(half+.012,yy,D*far,.55,ht*.929,true)
    }
    if(!j&&shop){
      const h=e*.836,w=(W-.166)/9
      for(let k=0;k<9;k++){
        const c=k%2?trim:awning
        box((k-4)*w,h-.108,d+.312,w,.076,.724,c,0,.32)
        box((k-4)*w,h-.317,d+.624,w,.194,.061,c)
      }
    }else if(j===1&&rich&&!shop&&r()>.55){
      const z=d+.479
      box(0,e+.059,d+.224,W-.29,.119,.516,timber)
      box(0,e+.581,z,W-.311,.047,.063,blinds)
      for(let i=-5;i<=5;i++)box(i*(W-.426)/10,e+.327,z,.043,.508,.045,blinds)
    }
  }
}

// 港口码头的信号旗绳，两根圆杆之间按索的垂度排布。
function pennants(s,at,index){
  const colors=[0xc64b38,0xf9e7b5,0x2c7196,0xf6b72f,0x58a997]
  for(const sign of [-1,1]){
    const X=sign*1.854
    s.tower(...at(X,.013,0),.044,.035,2.476,navy,8)
    s.tower(...at(X,2.43,0),.065,.028,.139,trim,8)
  }
  const height=t=>2.427-1.706*t*(1-t)
  const span=t=>at(3.708*t-1.854,height(t),0)
  for(let i=0;i<11;i++){
    const a=span(i/11),b=span((i+1)/11)
    s.rod(a,b,.011,.011,timber,5,0)
    const hook=at(3.708*(i+.59)/11-1.854,height((i+.5)/11)-.291,.08+.068*sin(2.13*i))
    s.tri(span((i+.073)/11),hook,span((i+.929)/11),colors[(i+index)%5])
  }
}

function lamppost(s,lights,x,y,z,h=.93){
  s.tower(x,y,z,.047,.03,h,navy,7)
  s.tower(x,y+.801*h,z,.106,.121,.183*h,0xeba660,8)
  s.tower(x,y+.976*h,z,.159,.027,.137*h,navy,8)
  lights.mound(x,y+h*.88,z,.128,.106,.12,0xffca75,8,6)
}

// 街道的前缘和挡土墙按相同半径衔接，坡地伸入海中，避免高处看见浮空的地基。
function waterfront(s,lit,r){
  for(const side of [-1,1]){
    const count=side<0?12:10
    const start=side<0?.298:.755
    for(let line=0;line<3;line++){
      const R=42+5.14*line
      for(let j=0;j<count;j++){
        const a=side*(start+j*.108+.046*(line%2))
        const high=-.447+line*2.308+.385*sin(3.2*a+.29*line)+.13*r()
        const x=R*sin(a),z=-R*cos(a),yaw=-a
        const {at,box}=frame(s,x,high,z,yaw)
        const size=R*.108
        const dw=high-waterline+.673
        const width=2.918+.719*r(),depth=2.347+.782*r()
        const stages=r()>.53-.128*line?2:1
        const h=(1.786+.586*r())*stages
        const advance=(r()-.5)*.41
        const shift=(r()-.37)*.62
        const walkway=line?2.823:3.36
        const brick=blend(0x897870,0xac9c87,r())
        box(0,-dw/2-.045,walkway-3.185,size+.37,dw,6.37,brick)
        box(0,-.142,walkway-3.152,size+.36,.187,6.381,0x6b8162)
        box(0,-.042,walkway-2.787,size+.335,.116,5.627,0x91aa5f)
        box(0,-.049,walkway-.73,size+.095,.17,1.519,line?0xceaf8c:0xd5b99b)
        box(0,-.032,walkway+.013,size+.008,.178,.195,0xc4ac91)
        if(!j||j===count-1){
          const end=(j?side:-side),lip=size*.5+.122,beach=rng(4437+line*382+j)
          // 台阶尽头的矮墙、岩棚与海松遮住街屋两侧裸露的填海土层。
          const rocks=9
          for(let k=0;k<rocks;k++){
            const u=k/(rocks-1),w=walkway-5.86+5.62*u
            const out=end*(lip+.135+.394*beach())
            const h=max(.433,(high-waterline+.414)*(.74+.232*beach()))
            stone(s,...at(out,waterline-high-.132,w),.918,h,1.021,beach)
            if(k%2)stone(s,...at(out+end*.759,waterline-high-.161,w),.636,h*.464,.673,beach)
            shrub(s,beach,...at(end*(lip-.056),-.333,w),.745+.114*beach(),0x375c39,0x7d9958,2)
            if(k===2||k===6)cypress(s,beach,...at(end*(lip-.374),-.097,w),2.179+1.878*beach())
          }
          if(line>0){
            for(let k=0;k<6;k++){
              const w=end*size*(.51-k*.17),b=.873+.407*beach()
              const d=walkway+.395
              stone(s,...at(w,waterline-high-.112,d),b,(high-waterline+.368)*(.742+.084*beach()),b*.734,beach)
              shrub(s,beach,...at(w,-.696,d-.352),b,0x36583b,0x8dac62,2)
            }
            bayTree(s,beach,...at(end*(lip-.912),-.488,walkway-.021),3.24)
          }
        }
        cottage(s,lit,r,...at(advance,.035,shift),width,h,depth,yaw,pick(r,roofPalette),pick(r,paint),{shop:!line&&r()>.262,rich:line<1})
        const u=-size*.503
        const [xt,yt,zt]=at(u,0,.047-r())
        if(j===0||r()>.292)cypress(s,r,xt,yt,zt,2.46+r()*3.27,.78)
        if((line||j%2)&&r()>.393)bayTree(s,r,...at(u+.37,0,1.68),1.545+r()*1.716,r()>.826)
        for(const k of [0,1,2])shrub(s,r,...at(u+r()*.493,0,1.322+.463*k),.317+.308*r(),0x366042,0x97ac62,0)
        if(line){
          if(j%3)box(.4,.241,2.604,2.42,.399,.308,0x6b8549)
          if(r()>.784)lamppost(s,lit,...at(-1.17,.018,2.551),1.393)
          continue
        }
        for(let k=0;k<5;k++){
          const dx=-(size-.338)/2+k*(size-.338)/4
          box(dx,-.257,walkway+.029,.921,.353,.087,blend(brick,0x9d8762,r()))
          box(dx+.375,-.634,walkway+.027,.922,.342,.098,blend(brick,0x706561,r()*.66))
        }
        box(0,-dw+.662,walkway+.073,size-.03,.393,.173,0x456369)
        for(const q of [-1,1]){
          box(q*size*.338,-dw*.411,walkway+.148,.185,dw*.926,.199,darkWood)
          box(q*size*.338,.081,walkway+.148,.232,.14,.233,trim)
          if(j%3)stone(s,...at(q*1.061,waterline-high-.166,walkway+.63),.463,.344+.53*r(),.773,r)
        }
        lamppost(s,lit,...at(u+.204,.033,walkway-.176),1.574)
        if(j%4===1)pennants(s,(x,y,z)=>at(x,y,walkway-.363+z),j)
        if(j%3===0){
          slipway(s,at,box,walkway,waterline-high,3.449)
          dinghy(s,...at(1.237,waterline-high,walkway+2.089),yaw+.135,pick(r,roofPalette))
        }else if(j%3===1){
          fence(s,[-1.727,-.653,.37,1.403].map(m=>at(m,.038,walkway-.146)),.519,0x577278)
        }
      }
    }
  }
}

function dinghy(s,x,y,z,yaw,c){
  const {at,box}=frame(s,x,y,z,yaw)
  const spot=(t,u,h)=>at(u*.361*(.88-.827*t*t)*(1+h*.681),h+.125*t*t-.057,1.178*t)
  const up=v(0,1,0)
  for(const sign of [-1,1])for(let i=0;i<8;i++){
    const a=i*.25-1,b=a+.25
    for(const [lo,hi,coat] of [[-.09,.17,navy],[.17,.276,c],[.276,.339,trim]]){
      const f=v(sign*cos(yaw)+a*sin(yaw),.169,a*cos(yaw)-sign*sin(yaw)).normalize()
      s.quad(spot(a,sign,lo),spot(a,sign,hi),spot(b,sign,hi),spot(b,sign,lo),coat,f)
    }
    s.quad(spot(a,sign,.309),spot(a,0,.309),spot(b,0,.309),spot(b,sign,.309),timber,up)
  }
  for(const zz of [-.511,0,.511])box(0,.314,zz,zz?.576:.772,.085,.163,0xdda968)
  s.rod(at(-.124,.41,-.815),at(.248,.43,.942),.029,.027,darkWood,5)
}

function slipway(s,at,box,edge,base,len){
  const n=Math.ceil(len/.269)
  for(let i=0;i<n;i++){
    box(0,base+.488,edge+(i+.5)*len/n,1.181,.14,len/n-.019,i%2?0xb37547:0xcd8859)
  }
  for(const a of [-1,1]){
    box(a*.423,base+.367,edge+len/2,.097,.183,len,timber)
    for(let j=0;j<=3;j++){
      const p=at(a*.591,base-.268,edge+.117+(len-.221)*j/3)
      s.tower(...p,.089,.093,1.137,darkWood,7)
      s.tower(p[0],p[1]+1.111,p[2],.114,.106,.092,trim,7)
    }
    for(let j=0;j<3;j++)box(.336*a,base+.656+.14*j,edge+.721-.25*j,.545,.173,.302,timber)
  }
}

function path(s,dots,wide,col){
  const n=v(0,1,0)
  let prev
  for(let j=0;j<dots.length;j++){
    const a=dots[max(j-1,0)],b=dots[min(j+1,dots.length-1)]
    const dx=b[0]-a[0],dz=b[2]-a[2],q=.5*wide/max(.001,hypot(dx,dz))
    const [x,y,z]=dots[j],left=[x+q*dz,y+.052,z-q*dx],right=[x-q*dz,y+.052,z+q*dx]
    if(j)s.quad(prev.left,prev.right,right,left,col,n)
    prev={left,right}
  }
}

function beaconHill(s,lights,r,px,pz){
  const tile=0xbd483d,powder=0xfff6d8
  const hill=islet(s,r,10.93,-39.67,5.93,4.29,.94,40,(x,z)=>z>-37.2&&abs(x-8.736+.48*(z+36.865))<1.19)
  const h=hill.at(px,pz),yaw=-.395
  const {at,box,pane}=frame(s,px,h,pz,yaw)
  const ring=(y,r0,r1,d,c=powder,n=36)=>s.tower(...at(0,y,0),r0,r1,d,c,n)
  ring(-.291,1.986,1.91,.525,0x877769)
  ring(.234,1.933,1.895,.149,0xcdb393)
  ring(.38,1.636,1.491,.355,navy)
  const radius=u=>1.493-.081*(u-.71)
  const levels=[.716,2.478,3.863,5.495,6.487]
  for(let j=0;j<4;j++){
    const a=levels[j],b=levels[j+1]
    ring(a,radius(a),radius(b),b-a,j%2?tile:powder)
    if(j<3)ring(b-.067,radius(b)+.043,radius(b)+.035,.079,j%2?0xa33d3b:0xdcc49a)
  }
  const entry=1.499
  box(0,1.255,entry-.039,.979,1.667,.192,0xdab585)
  box(0,1.243,entry+.03,.735,1.521,.124,navy)
  pane(0,1.51,entry+.105,.447,.435,0x79a0ac)
  pane(0,1.51,entry+.114,.415,.414,amber,lights)
  pane(0,1.51,entry+.126,.044,.432,powder)
  pane(0,1.51,entry+.127,.449,.043,powder)
  box(0,2.086,entry+.071,1.261,.148,.445,navy,0,.19)
  for(let j=0;j<4;j++)box(0,.288-.122*j,1.771+.222*j,1.193,.17,.255,0x98867a)
  for(const turn of [-1.32,.14,1.61,3.11])for(const y of [2.904,4.437,5.914]){
    const search=frame(s,px,h,pz,yaw+turn)
    const d=radius(y)+.031
    search.box(0,y,d-.033,.463,.755,.136,powder)
    search.pane(0,y,d+.043,.315,.539,seaGlass)
    if(turn<0||y===4.437)search.pane(0,y,d+.048,.285,.512,amber,lights)
    search.pane(0,y,d+.071,.042,.543,powder)
    search.pane(0,y,d+.072,.358,.037,powder)
    search.box(0,y-.32,d+.081,.535,.113,.158,navy)
  }
  ring(6.455,1.088,1.447,.254,navy)
  ring(6.701,1.48,1.471,.143,powder)
  ring(6.84,1.476,1.486,.152,navy)
  ring(6.992,.969,.929,.298,tile)
  ring(7.286,.942,.942,.127,navy)
  ring(7.373,.882,.881,1.093,0x65a3ac,14)
  lights.tower(...at(0,7.393,0),.89,.89,1.058,amber,14)
  ring(8.414,1.095,1.115,.109,navy)
  ring(8.518,1.129,1.045,.137,0x933c38)
  ring(8.641,1.08,.15,.714,tile)
  ring(9.315,.181,.119,.17,navy)
  ring(9.436,.031,.019,.852,navy,8)
  s.mound(...at(0,10.333,0),.081,.094,.081,amber)
  s.tri(at(0,10.193,0),at(.689,10.071,0),at(0,9.891,0),tile,v(0,.41,1))
  const railing=(count,rad,lo,hi,radius)=>{
    let prev
    for(let j=0;j<=count;j++){
      const a=j/count*TAU,dx=cos(a)*rad,dz=sin(a)*rad
      const b=at(dx,lo,dz),p=at(dx,hi,dz)
      if(j)s.rod(p,prev,radius,radius,iron,6)
      if(j)s.rod(b,p,radius*.835,radius*.835,iron,6)
      prev=p
    }
  }
  railing(28,1.428,6.92,7.546,.031)
  railing(14,.913,7.321,8.427,.054)
  const house=[13.365,-39.184]
  cottage(s,lights,r,house[0],hill.at(...house),house[1],2.659,2.122,2.433,-.487,tile,0xf6ce90)
  const dots=[[8.965,-36.588],[9.28,-36.891],[10.395,-37.206],[11.725,-37.428],[12.663,-37.517]]
  const placed=(xx,zz)=>[xx,hill.at(xx,zz),zz]
  path(s,dots.map(([xx,zz])=>placed(xx,zz)),.681,0xe6c68d)
  for(const [lo,hi,k] of [[.155,1.891,13],[2.209,3.351,8]]){
    fence(s,Array.from({length:k},(_,i)=>placed(...hill.line(mix(lo,hi,i/(k-1)),.814))),.487,powder)
  }
  lamppost(s,lights,...placed(11.372,-36.714),1.346)
  for(const [x,z,H] of [[6.837,-39.515,3.815],[7.626,-39.45,2.59],[8.22,-40.126,4.29],[9.196,-41.57,3.422],[14.825,-40.868,3.512],[15.052,-40.04,2.926]]){
    cypress(s,r,...placed(x,z),H)
  }
  for(const [x,z,H] of [[7.22,-38.39,2.073],[15.213,-39.39,2.884],[8.038,-40.88,2.826]])bayTree(s,r,...placed(x,z),H)
  for(let j=0;j<34;j++){
    const t=j/34*TAU
    if(t>1.85&&t<2.162)continue
    const [x,z]=hill.line(t,.736+r()*.189),y=hill.at(x,z),rad=.329+r()*.363
    shrub(s,r,x,y-.076,z,rad,0x45673e,0x86a34d,2)
    if(j%3)flowers(s,r,x,y+rad*.845,z,rad,.372,8,blossom)
  }
  // 挡浪堤与石阶。
  const stair=frame(s,8.736,.637,-36.865,-.449)
  for(let j=0;j<15;j++){
    stair.box(0,-1.131-.0693*j,.241*j,.924,2.26-.1386*j,.26,j%2?0xa79075:0xbdab8d)
    if(j%2===0)stair.box(-.499,-.079-.132*j,.241*j,.131,.54,.175,trim)
  }
  const pier=frame(s,...stair.at(.015,0,3.477),-.449)
  slipway(s,pier.at,pier.box,0,waterline-.637,2.171)
  dinghy(s,...pier.at(1.112,waterline-.637,1.711),-.649,0xce6941)
  return h+7.92
}

function mill(s,lights,g,uniforms,r){
  const x=19.759,z=-18.052,yaw=-1.009
  const hill=islet(s,r,19.249,-18.526,5.237,3.613,.641)
  const y=hill.at(x,z),{at,box,pane}=frame(s,x,y,z,yaw)
  const roof=0x37536d
  const collar=(base,a,b,h,tint,n=18)=>s.tower(...at(0,base,0),a,b,h,tint,n)
  collar(-.323,1.244,1.119,.702,0x977f72)
  collar(.325,1.191,1.136,.164,0xab5d45)
  collar(.476,1.112,.785,3.231,0xffdfb8)
  collar(3.618,.964,.968,.189,timber)
  collar(3.807,1.077,.717,.838,roof)
  collar(4.634,.711,.163,.655,navy)
  collar(5.281,.163,.085,.131,0xd7944e)
  box(0,.864,1.062,.701,1.43,.169,0x984f3a)
  pane(0,.84,1.166,.542,1.282,navy)
  pane(0,1.115,1.171,.397,.413,amber,lights)
  for(const a of [-1.394,0,1.394]){
    const fs=frame(s,x,y,z,yaw+a)
    fs.box(0,2.461,.918,.582,.786,.142,0xc37653)
    fs.pane(0,2.461,1.009,.423,.677,seaGlass)
    fs.pane(0,2.461,1.011,.386,.641,amber,lights)
    fs.pane(0,2.461,1.018,.045,.647,trim)
    fs.pane(0,2.461,1.027,.394,.044,trim)
  }
  for(let j=0;j<4;j++)box(0,.128-.078*j,1.211+.174*j,.823,.173,.204,timber)
  s.rod(at(0,3.813,.025),at(0,3.813,1.391),.201,.179,timber)
  const hub=group(g,'海岬磨坊',...at(0,3.813,1.366))
  hub.rotation.y=yaw
  const rotor=new Scenery()
  rotor.rod([0,0,-.128],[0,0,.21],.254,.213,0xab563b,16)
  rotor.rod([0,0,.19],[0,0,.261],.133,.087,0xffcb77,16)
  for(let k=0;k<4;k++){
    const turn=k*PI/2
    const slot=(x0,y0,w,h,d,z0,c)=>rotor.box(x0*cos(turn)-y0*sin(turn),x0*sin(turn)+y0*cos(turn),z0,w,h,d,c,0,0,turn)
    slot(0,1.414,.081,2.811,.123,0,timber)
    slot(.277,1.716,.52,2.041,.049,0,0xfceccb)
    slot(.535,1.722,.057,2.136,.082,0,0x874c40)
    for(let i=0;i<7;i++)slot(.261,.689+i*.343,.747,i===6?.14:.046,.072,.026,i===6?0xbf5842:0xae7553)
  }
  const wheel=rotor.finish(hub,'风帆与轮轴',coastalPaint(uniforms))
  const place=(xx,zz)=>[xx,hill.at(xx,zz),zz]
  for(const [u,w,h] of [[15.98,-18.477,2.395],[16.872,-18.395,3.148],[17.624,-18.746,2.171],[21.912,-18.55,2.847],[21.174,-16.83,2.361]]){
    bayTree(s,r,...place(u,w),h,u>21)
  }
  for(const [u,w,h] of [[16.42,-19.452,3.175],[17.897,-20.259,3.919],[20.79,-20.12,2.95],[20.201,-16.603,3.245],[19.733,-16.189,2.717]])cypress(s,r,...place(u,w),h)
  for(let i=0;i<20;i++){
    const [xx,zz]=hill.line(.721+i*.157,.668+r()*.169)
    const yy=hill.at(xx,zz),q=.312+r()*.277
    shrub(s,r,xx,yy-.046,zz,q,0x346344,0x9bb946,3)
    flowers(s,r,xx,yy+.8*q,zz,q,.281,11,i%4?[0xffda5a,0xffb44d,0xf9efac]:blossom)
  }
  fence(s,[.847,1.081,1.321,1.553,1.739,1.943,2.113,2.331,2.51,2.703,2.941,3.182].map(a=>place(...hill.line(a,.828))),.621,trim)
  const dots=[[18.212,-17.236],[17.901,-16.749],[17.314,-16.735],[16.411,-17.17],[15.757,-17.289]]
  path(s,dots.map(([u,w])=>place(u,w)),.582,0xe6b072)
  lamppost(s,lights,...place(17.868,-17.21),1.171)
  return t=>{wheel.rotation.z=-.217*t+.432}
}

function cove(s,lights,r){
  const island=islet(s,r,-13.663,-21.922,5.33,3.217,.012,40,(x,z)=>z>-19.94&&abs(x+13.242-.75*(z+21.947))<1.571)
  const point=(x,z)=>[x,island.at(x,z),z]
  const shed=point(-13.242,-21.947),yaw=.643
  cottage(s,lights,r,...shed,2.673,1.88,2.261,yaw,0xa74837,0xffe4b8,{shop:true})
  const porch=frame(s,...shed,yaw)
  porch.box(0,.026,1.937,3.695,.215,1.819,0xbc7548)
  porch.box(0,-.195,2.718,3.837,.287,.198,timber)
  for(let j=0;j<9;j++)porch.box(0,.146,1.212+.191*j,3.707,.04,.161,j%2?0xcc8750:0xe39360)
  for(const u of [-1.717,-.724,.724,1.717]){
    porch.box(u,-.872,2.761,.181,2.139,.176,timber)
    if(abs(u)>1)lamppost(s,lights,...porch.at(u,.164,2.653),1.473)
    else porch.box(u,.357,2.724,.141,.537,.132,darkWood)
  }
  const side=frame(s,...porch.at(.121,.161,3.839),yaw)
  side.box(0,-.081,-.557,1.347,.154,1.143,0xcd8a56)
  for(let k=0;k<9;k++)side.box(0,-.058-k*.168,.151+k*.237,1.144,.152,.281,0xb47c51)
  for(const dx of [-.574,.574]){
    side.box(dx,-1.119,-.17,.097,2.573,.131,darkWood)
    s.rod(side.at(dx,-.014,-.039),side.at(dx,-1.481,2.132),.077,.081,darkWood)
    s.rod(side.at(dx,.461,-.039),side.at(dx,-1.017,2.132),.032,.032,trim)
  }
  slipway(s,side.at,side.box,2.074,waterline-shed[1]-.161,2.115)
  dinghy(s,...side.at(-1.095,waterline-shed[1]-.161,3.412),yaw+.175,0xbf533e)
  const hill=islet(s,r,-18.399,-19.206,3.414,2.583,.384,31)
  for(const [u,w,H] of [[-14.948,-22.238,2.619],[-12.937,-23.437,3.381],[-11.649,-23.577,2.802],[-17.299,-19.711,3.396],[-19.236,-19.114,3.241],[-10.822,-21.626,1.993]]){
    cypress(s,r,u,(u<-16?hill:island).at(u,w),w,H)
  }
  for(const [u,w,H] of [[-11.091,-22.684,2.573],[-14.906,-20.626,2.352],[-17.308,-18.79,2.441],[-18.824,-19.764,3.117],[-19.172,-18.468,1.868]]){
    bayTree(s,r,u,(u<-16?hill:island).at(u,w),w,H,u<-18)
  }
  for(const bank of [island,hill])for(let j=0;j<22;j++){
    const a=j*TAU/22
    if(bank===island&&a>.667&&a<1.426)continue
    const [xx,zz]=bank.line(a,.724+r()*.132)
    const yy=bank.at(xx,zz),q=.298+r()*.383
    shrub(s,r,xx,yy-.111,zz,q,0x3f6537,0x97ae59,2)
    if(j%4)flowers(s,r,xx,yy+.79*q,zz,q,.29,8,blossom)
  }
  for(const [lo,hi,n] of [[1.434,2.11,5],[.103,.739,5]])fence(s,Array.from({length:n},(_,i)=>point(...island.line(mix(lo,hi,i/(n-1)),.767))),.438,0xffebc9)
}

export function harbor(g,uniforms){
  const s=new Scenery(),light=new Scenery(),px=10.141,pz=-39.711
  waterfront(s,light,rng(17172))
  cove(s,light,rng(523))
  const wheel=mill(s,light,g,uniforms,rng(813))
  const height=beaconHill(s,light,rng(122),px,pz)
  s.finish(g,'白帆湾街道、岛礁和港口',coastalPaint(uniforms))
  const windows=light.finish(g,'亮着灯的窗',coastalPaint(uniforms,2))
  const beacon=group(g,'灯塔旋灯',px,height,pz)
  const flare=mesh(beacon,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 st;varying float a;uniform float clock;
    void main(){
      st=uv*2.-1.;
      vec3 p=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
      vec4 eye=viewMatrix*vec4(p,1.);
      vec2 direction=normalize(cameraPosition.xz-p.xz);
      a=pow(max(dot(direction,vec2(sin(clock*.67),cos(clock*.67))),0.),12.);
      eye.xy+=st*(1.63+a*2.2);
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`varying vec2 st;varying float a;uniform float night;
    void main(){
      float light=1.-smoothstep(0.,1.,length(st));
      float rays=exp(-abs(st.y)*30.)*light;
      gl_FragColor=vec4(1.,.654,.273,night*(light*light*(.53+a*.38)+a*rays*.341));
      #include <colorspace_fragment>
    }`
  }))
  flare.castShadow=flare.receiveShadow=false
  const show=night=>{beacon.visible=windows.visible=night}
  show.update=wheel
  return show
}
