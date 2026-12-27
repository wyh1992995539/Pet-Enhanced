import { v,clamp,smooth,mix } from './loft-forms.mjs'

const {sin,PI}=Math
const hands={
  wink:'cheek',shy:'shy',laugh:'giggle',
  curious:'ponder',think:'ponder',sleepy:'ponder',
  sad:'together',tear:'together',love:'heart',puff:'puff',
  stars:'bright',wonder:'astonish',proud:'proud'
}

// 手比神态稍晚到位。改变主意或立即去拿东西时，先收手，沿原动作接上下个姿势。
// 朝向、行走、拿取、落脚的时钟在外部驱动，不在这里增加一段不可打断的动作。
export function handCues(){
  const channels=Object.fromEntries([...new Set(Object.values(hands)),'swingFeet'].map(k=>[k,0]))
  let left=0,previous=null
  return (dt,action,state,key,t,weight)=>{
    const watching=action==='reef'&&state.returnLook>.36
    const free=!state.busy&&!state.greet&&(watching||['play','sofa','swing','stand','balcony','doorway','upstairs','downstairs'].includes(action))
    // 跳离沙发前 0.27 秒仍在屈膝。让主动收手有加速和刹停两个阶段。
    if(!free){
      if(!previous){previous={...channels};left=1}
      if(left>0){
        left=Math.max(0,left-dt/(state.greet?.22:.295))
        for(const id in channels)channels[id]=previous[id]*smooth(left)
      }
      return channels
    }
    previous=null
    const mode=free?hands[key]:null
    const release=smooth((3.876-t)/.679),lift=smooth((t-.038)/.391)
    const strength=release*lift*weight
    for(const id in channels){
      const feet=id==='swingFeet'
      const want=feet?+(free&&action==='sofa'):id===mode?strength:0
      const rate=feet?5.2:want>channels[id]?10.4:8.9
      channels[id]+=(want-channels[id])*(1-Math.exp(-dt*rate))
      if(Math.abs(channels[id]-want)<.0005)channels[id]=want
    }
    return channels
  }
}

// 坐着看向人时偶尔晃一会儿脚尖，动作从大腿传到小腿，鞋跟稍后跟上。
// 只向前踢，避免后跟扫过沙发底座。
export function dangle(leg,time,power){
  const {s,thigh,shin,shoe}=leg
  const phase=time%17.37
  const bout=smooth((phase-.548)/1.057)*smooth((5.184-phase)/1.067)
    +.837*smooth((phase-8.696)/1.264)*smooth((12.293-phase)/.917)
  if(!bout)return
  const a=time*4.716+.257*sin(1.551*time)+(s>0?PI*.939:0)
  const beat=power*bout
  thigh.rotation.x-=.043*beat*(1+sin(a+.335))
  shin.rotation.x-=.238*beat*(1+sin(a))
  shoe.rotation.x+=beat*(.107+.143*sin(a-.45))
  shoe.rotation.y+=s*.059*beat
}

// 先把目标变换到胸口坐标系。转头和抬头时手势跟着下巴移动，留出发梢和袖口的厚度。
export function mime(limb,cues,clock,lips,neck,free,reach,turn=0){
  const {s}=limb,c=cues
  const a=s<0?c.cheek:0,b=s>0?c.ponder:0,d=c.together,e=c.bright
  const f=s<0?c.giggle:0,h=c.heart,g=c.shy,i=c.astonish,j=c.proud,k=c.puff
  const total=a+b+d+e+f+g+h+i+j+k
  if(total<.0001||!free)return
  const weight=clamp(total)*free
  const p=v()
  const beat=sin(clock*5.729),breath=sin(clock*1.449)
  if(a)p.addScaledVector(v(-.212,.025+.008*breath,.125).applyQuaternion(neck.quaternion).add(lips),a)
  if(b)p.addScaledVector(v(.071,-.092+.007*beat-.009*turn,.009+.004*turn).applyQuaternion(neck.quaternion).add(lips),b)
  if(d)p.addScaledVector(v(.096*s,.329+.021*breath,.427+.011*beat),d)
  if(e)p.addScaledVector(v((.396+.019*breath)*s,.658+.063*sin(clock*7.19+s*.672),.402),e)
  if(f)p.addScaledVector(v(-.098,-.029+.018*sin(clock*12.632),.128).applyQuaternion(neck.quaternion).add(lips),f)
  if(g){
    // 仰头时下巴靠近弯曲的手腕，转头时内侧手的指节更贴脸。
    const z=-.006+.009*turn+.024*smooth((.012-neck.rotation.x)/.166)+.014*smooth((s*neck.rotation.y+.043)/.34)
    p.addScaledVector(v(.224*s,.025+.008*s+.011*breath,z).applyQuaternion(neck.quaternion).add(lips),g)
  }
  if(h)p.addScaledVector(v((.074+.007*beat)*s,.462+.035*breath,.457+.018*beat),h)
  if(i)p.addScaledVector(v(.153*s,-.077+.007*beat,.13).applyQuaternion(neck.quaternion).add(lips),i)
  if(j)p.addScaledVector(v(.338*s,.237+.011*breath,.297),j)
  if(k)p.addScaledVector(v(.146*s,.348+.022*beat,.521-.038*s),k)
  p.multiplyScalar(1/total)
  const arc=4*weight*(1-weight)
  p.z+=.104*arc
  p.x+=s*.063*arc
  reach(limb,p,weight,mix(.321,.612,e)+.945*j+.226*k,true)
}
