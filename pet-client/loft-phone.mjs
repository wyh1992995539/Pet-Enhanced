// 枕边的鲸鱼软座与手上的手机共用一个造型和放置变换。
// 屏幕是小屋自绘的海边画片，所有内容都在本机生成。
import { T,v,group,ball,bar,oval,mesh,block,batch,mat,canvasTexture,smooth } from './loft-forms.mjs'
import { seascape,star,whale } from './loft-keepsakes.mjs'
import { PET_SCALE } from './loft-stride.mjs'
import { bed,known } from './loft-layout.mjs'
const ink=0x21335a,sea=0x668dc9,light=0xafdff6,gold=0xf2c17b,ivory=0xfff4dc
const nest=v(.708,.91,-1.71)
const tilt=new T.Quaternion().setFromEuler(new T.Euler(-.208,.137,.026))
const sitting=known.bedphone
const dock=nest.clone().sub(v(sitting.spot[0],sitting.base,sitting.spot[1])).multiplyScalar(1/PET_SCALE)
const yaw=new T.Quaternion().setFromAxisAngle(v(0,1,0),-sitting.yaw)

function gallery(){
  const map=canvasTexture(256,3*478,(c,w,h)=>{
    c.fillStyle='#193659';c.fillRect(0,0,w,h)
    const step=h/3
    for(let k=0;k<3;k++){
      c.save();c.translate(0,k*step)
      c.fillStyle='#fff6e4'
      c.beginPath();c.roundRect(14,66,w-28,309,18);c.fill()
      c.save();c.translate(26,83);seascape(c,204,230,k);c.restore()
      c.fillStyle='#254265';c.font='bold 19px "Microsoft YaHei",sans-serif'
      c.fillText(['灯塔晚照','远航','白帆湾'][k],27,349)
      c.fillStyle='#f5927e';c.fillText('♥',204,349)
      for(let j=0;j<3;j++){
        c.fillStyle=j===k?'#ffd395':'#7eafd9'
        c.beginPath();c.arc(107+j*21,408,j===k?6:4,0,Math.PI*2);c.fill()
      }
      c.fillStyle='#fff7dd';c.fillRect(98,456,60,4)
      c.restore()
    }
  })
  map.wrapT=T.RepeatWrapping
  map.repeat.y=1/3
  return map
}
export function handset(parent,working=true){
  const phone=group(parent,'手机')
  const dark=0x142946
  block(phone,ink,0,0,0,.205,.37,.039,.019,4)
  block(phone,light,0,0,.012,.204,.369,.024,.012,4)
  block(phone,sea,0,0,.02,.191,.358,.013,.006,4)
  // 金边双摄和珐琅鲸鱼，亮点在玻璃内侧。
  block(phone,gold,.049,.126,.026,.077,.074,.017,.008,3)
  block(phone,ink,.049,.126,.033,.068,.067,.01,.005,3)
  for(const s of [-1,1]){
    const x=.049+.014*s,y=.126+.014*s
    ball(phone,dark,x,y,.038,.016,.016,.005)
    oval(phone,0x8ab1dc,x,y,.041,.013,.0016)
    ball(phone,light,x-.004,y+.004,.043,.0035,.004,.001)
    block(phone,gold,s*.103,.043+s*.039,-.002,.005,.052,.016,.002)
  }
  ball(phone,ivory,.063,.112,.04,.006,.006,.002)
  ball(phone,ivory,-.009,-.025,.027,.046,.031,.004)
  ball(phone,light,-.009,-.019,.029,.045,.023,.004)
  ball(phone,ink,-.029,-.019,.034,.0042,.0048,.0018)
  ball(phone,0x769bdd,.009,-.03,.034,.014,.007,.001).rotation.z=-.28
  for(const s of [-1,1]){
    ball(phone,ivory,.044+s*.009,.005,.03,.017,.007,.002).rotation.z=s*.641
    bar(phone,ivory,[-.015,.005,.03],[-.015+.009*s,.019,.03],.0021)
    ball(phone,light,-.015+.012*s,.023,.03,.004,.004,.001)
  }
  star(phone,gold,-.058,.058,.03,.016,4)
  star(phone,ivory,-.025,.079,.03,.009,4)
  star(phone,gold,.064,-.081,.03,.011,4)
  for(let i=0;i<3;i++)block(phone,light,.032*(i-1),-.13,.028,.021,.004,.002)
  block(phone,dark,0,0,-.019,.189,.35,.008,.004)
  batch(phone)
  let screen,map
  if(working&&typeof document!=='undefined'){
    map=gallery()
    screen=mat(0xffffff,{map,basic:true})
    const panel=mesh(phone,new T.PlaneGeometry(.181,.338),screen,0,0,-.0233)
    panel.rotation.y=Math.PI
    panel.userData.separate=true
    block(phone,0x10192b,0,.155,-.0242,.054,.013,.003,.001)
  }
  function scroll(at,on){
    const p=at/4.84,i=Math.floor(p),t=p-i
    const swap=smooth((t-.703)/.148)
    if(screen){
      map.offset.y=(2-i%3-swap)/3
      screen.color.setScalar(.078+.913*on)
    }
    return smooth((t-.603)/.08)*smooth((.954-t)/.102)
  }
  return {phone,scroll}
}
export function cradle(parent,f){
  const toy=group(parent,'枕边收纳座',nest.x-bed.x,.721,nest.z)
  const velvet=f.fabric(0x6680b2),bone=f.fabric(0xfff1d7)
  block(toy,velvet,.135,.039,-.092,.433,.083,.288,.04,4)
  block(toy,bone,.135,.065,-.092,.431,.031,.287,.015,3)
  block(toy,velvet,0,.113,-.052,.141,.107,.055,.026,4).rotation.x=-.213
  block(toy,velvet,0,.089,.033,.132,.032,.033,.014,3)
  whale(toy,f,.269,.067,-.132,.39,.564,0x5c82bd)
  star(toy,gold,0,.092,.049,.018)
  const {phone}=handset(parent,false)
  phone.name='枕边手机';phone.userData.moving=true
  phone.position.copy(nest);phone.position.x-=bed.x
  phone.quaternion.copy(tilt)
  phone.scale.setScalar(PET_SCALE)
  return phone
}
// 先用靠软座的手垂直拔出，再横向移到身前，另一只手此时才接住。
// 时钟来自场景，结束伸手到进入静坐的第一帧不会重置手机姿态。
export function handsetPose(props,amount,time,pelvis,chest,breath,wave){
  const {phone,scroll}=props
  const hand=smooth((amount-.003)/.186),move=smooth((amount-.289)/.641)
  const lift=smooth((amount-.221)/.167)
  const swipe=scroll(time,smooth((amount-.306)/.33))*move
  const hip=pelvis.quaternion.clone().invert(),top=chest.quaternion.clone().invert()
  phone.position.copy(dock)
  phone.position.y+=.139*lift
  phone.position.z+=.047*lift
  phone.position.applyQuaternion(yaw).sub(pelvis.position).applyQuaternion(hip)
    .sub(chest.position).applyQuaternion(top)
    .lerp(v(.018*wave,.429+.019*breath,.573+.021*wave),move)
  phone.position.y+=.114*Math.sin(Math.PI*move)
  phone.position.z+=.093*Math.sin(Math.PI*move)
  phone.quaternion.copy(top).multiply(hip).multiply(yaw).multiply(tilt)
    .slerp(new T.Quaternion().setFromEuler(new T.Euler(.382+.035*breath,.077*wave,.056*breath-.054*swipe)),move)
  return s=>{
    const right=s>0
    const grip=right?hand:smooth((move-.599)/.347)
    const direction=right?1:-1
    const glide=right?0:swipe
    const flick=smooth((time/4.84%1-.668)/.166)
    // 侧握时腕骨在机身外侧，转腕后换成指腹接触玻璃。滑动时先绕过包边。
    const pinch=.201-.052*smooth((amount-.387)/.333)+.022*smooth((amount-.737)/.116)
    const thumb=.17-.009*wave+.021*Math.sin(Math.PI*Math.min(1,glide/.616))+.011*(1-move)
    const p=v(direction*(right?pinch:thumb)+.084*glide,
      -.016+(right?.149*(1-move):.011*wave)+.151*(flick-.433)*glide,
      -.003-(.065+.005*flick)*glide-.035*Math.sin(Math.PI*glide)).applyQuaternion(phone.quaternion).add(phone.position)
    const arc=Math.sin(grip*Math.PI)
    p.y+=(right?.318:.141)*arc
    p.z+=(right?.418:-.11)*arc
    return {p,amount:grip}
  }
}
