// 站立、行走和坐卧共用同一套局部转轴。相位由动作时钟给出，逐帧拖动和倒放也可复现。
const {sin,cos,PI}=Math
const tau=2*PI
export const hinges=['Crest','Cascade','Tide_L','Tide_R','Flippers_L','Flippers_R','Caudal','Flukes']
// 预览循环时取最接近的整数周期，保留中间段原来的快慢变化。
export function phase(time,cycle,speed){
  if(!cycle)return time*speed
  const u=tau*((time%cycle)/cycle),raw=speed*cycle/tau
  const n=Math.max(1,Math.round(raw))
  return n*u+Math.max(-.42,Math.min(.42,raw-n))*sin(u)
}
// 扫视时眼球先动，留出片刻停顿再回到正面。鼠标靠近时主要跟着鼠标看。
export function glance(time,cycle,aim=0,talking=false){
  const swing=phase(time,cycle,1.43)
  const dip=u=>{const x=Math.max(0,Math.min(1,3.2*(u-.66)));return x*x*(3-2*x)}
  const search=.94*dip(sin(swing-.36))-.71*dip(-sin(swing-.36))
  return aim+search*(talking?.35:1)*Math.max(0,1-Math.abs(aim)/2.2)
}
// 踏步上方需要给尾柄留出一截空间。按位置和朝向提前收尾，经过平台后平滑展开。
// 站在最下一阶前转身时也覆盖尾鳍伸回台阶的情况。
export function stairLift(x,z,yaw,stairs){
  const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
  const dx=x-stairs.x
  const lane=smooth((stairs.width*.5+.59-Math.abs(dx))/.44)
  const edge=smooth((z-stairs.end+.43)/.69)*smooth((stairs.start+.85-z)/.33)
  return lane*edge*smooth((cos(yaw)+.484)/1.07)
}
export function follow({time,cycle=0,step=phase(time,cycle,12.56),walk=0,sit=0,nap=0,drag=0,
  settle=0,stair=0,air=0,crouch=0,brace=0,greet=0,voice=0,look=0,turn=0,lag=0},set){
  const pulse=speed=>phase(time,cycle,speed)
  const swell=pulse(1.52),drift=pulse(2.07)
  const breath=sin(swell),sway=sin(drift),run=sin(step-.61)*walk
  const quiet=1-.74*nap,lift=drag*.08+air*.14
  const nod=voice*.56+greet
  const hop=sin(step*2-1.12)*walk
  const bounce=sin(pulse(4.93))*(.013+nod*.061)*quiet
  set('Crest',.04*sway-.07*nap-.077*hop+.13*air-.16*crouch,.037*breath+run*.115-.08*turn,
    .072*sway*quiet+.109*run+.059*drag+bounce+.167*lag)
  // The upper cap never moves away from the face. Let the back flare during a step.
  set('Cascade',.018*breath+.047*walk+.025*hop-.071*sit+.067*air-.035*crouch+.136*nap,
    -.14*turn-.074*look+.025*sway+.046*run-.128*lag,.022*sin(drift-.21)*quiet+.026*run+.06*lag,
    1,1-.066*sit-.279*nap,1-.19*sit-.39*nap)
  for(let i=0;i<2;i++){
    const s=i?1:-1,tag=i?'R':'L',wave=sin(swell-.42*s)
    set('Tide_'+tag,.019*wave*quiet+.056*walk+.064*run*s-.113*sit+.417*nap+.084*air-.03*crouch,
       .026*sway*quiet-.093*turn-.045*look+.029*run-.084*lag,
       s*(.016*wave+.041*sit+.364*nap+lift+.022*hop)+.032*run+.077*lag,
       1,1-.045*sit-.383*nap,1-.08*sit-.354*nap)
    set('Flippers_'+tag,-.028*wave*quiet+.09*nap+.035*hop,
       .014*breath+.028*run,s*(.044*wave*quiet-.111*nap+.048*hop+.17*greet+bounce+.057*air))
  }
  // When seated the tail swings out along the cushion. The flukes lift before the body lands.
  const away=sit*(1-.52*brace)
  // 在站姿下让尾柄向下垂，尾鳍展平。起步时先收尾，随后再向后摆。
  const rest=settle*Math.max(0,1-sit-nap-drag-air-crouch-walk)
  set('Caudal',-.141*rest+.016*breath+walk*(.168+.051*hop)+.023*nod+.39*away+.29*air+.21*crouch+.125*drag+.74*nap+stair*(1.11-.33*rest),
      .119*sway+.273*run+.073*drag+.828*away+.95*nap-.21*turn-.246*lag,
      .041*sin(drift-.64)+.082*run-.18*away+.116*nap,
      1-.12*nap,1-.136*away-.45*nap,1-.268*away-.52*nap-.144*stair)
  const turnTip=sin(swell-.57)*quiet,fold=sin(step-1.69)*walk
  set('Flukes',-.005*rest+.099*turnTip+.071*rest*(1-cos(swell))+.084*fold+.08*sit+.08*walk+.13*air-.66*stair,
    .147*sin(drift-.97)*quiet+.154*fold-.187*away-.137*lag,.067*rest+(.251-.164*rest)*sin(swell)+.263*fold+.143*sit+.147*air)
}
