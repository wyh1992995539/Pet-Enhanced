const ns='http://www.w3.org/2000/svg'
// 24 × 24 的本地线稿图标，离线运行不依赖字体或 CDN。
const outlines={
  whale:'M18 11c.3-3.1 1.7-4.8 4.8-4.6.2 2.5-.6 4-2.5 4.9 1.5.9 2 2 1.8 3.4-1.5.2-2.8-.2-3.6-1.1C17 18 13.9 20 9 19.7 3.9 19.4 1.4 16.3 1.6 13c.2-3 2.8-5.4 6.9-5.2 4.4.2 6.2 3.9 9.5 3.2ZM2.1 14.6c3.7.8 5.8-.3 7-1.2M6.7 11.3h.1M8 4.9C7.1 3.3 5 3 4.3 3.4M10.2 5c.4-1.9 2-2.6 3.1-2.5',
  stairs:'M2 18h5v-5h5V8h5V3h5M3 10l6-6m-5 0h5v5',
  sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 1.8v2.3M12 19.9v2.3M1.8 12h2.3M19.9 12h2.3M4.8 4.8l1.6 1.6m11.2 11.2 1.6 1.6M4.8 19.2l1.6-1.6M17.6 6.4l1.6-1.6',
  moon:'M21.4 14.7a9.7 9.7 0 0 1-12-12A9.8 9.8 0 1 0 21.4 14.7ZM17.3 2v6m-3-3h6',
  clock:'M21.6 12a9.6 9.6 0 1 1-19.2 0 9.6 9.6 0 0 1 19.2 0ZM12 6v6l4 2',
  exit:'M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6M10 12h11m-5-5 5 5-5 5',
  focus:'M3 9V5c0-1 1-2 2-2h4m6 0h4q2 0 2 2v4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  home:'M2 11.3 10.8 4a2 2 0 0 1 2.4 0l8.8 7.3M4.3 9.5v9.2a2 2 0 0 0 2 2h3.3v-6a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1v6h3.3a2 2 0 0 0 2-2V9.5',
  face:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM8.7 10v1.3m6.6-1.3v1.3M8.8 15q3.2 3 6.4 0M2.6 9Q9 9 11 3q3.1 5 9.8 5',
  plan:'M3 3h18v18H3ZM3 13h6m3 0h2m0 8v-8m0-5V3',
  tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0Zm6 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0Z',
  write:'m3.4 16.1-.9 4.8 4.8-.9L20.5 6.8a2.05 2.05 0 0 0 0-2.9l-1-1a2.05 2.05 0 0 0-2.9 0ZM14.6 5l3.9 3.9M11 20.7h10.4',
  chevron:'m9 5 7 7-7 7',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6',
  cancel:'M6 6l12 12M6 18 18 6',
  next:'M6 5v14l10-7ZM18 5v14',
  suspend:'M8 5v14M16 5v14',
  resume:'M6 5v14l12-7Z',
  send:'m2.1 11.5 19-9-6.3 19.3-3.5-8-9.2-2.3ZM21.1 2.5l-9.8 11.3',
  eye:'M1.6 12Q12-3.3 22.4 12 12 27.3 1.6 12ZM15.2 12a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z',
  play:'M15.1 4a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0ZM4.6 13l2-4 4.7-1.6 3.3 4.3 4.8.5M11.6 7.6l-1.5 6.2 5.1 3.2 1.1 4.8M10.1 13.8l-2.4 5-4 2',
  sofa:'M4 10V7q0-3 3-3h10q3 0 3 3v3M6 14h12v-2a2 2 0 0 1 4 0v5q0 2-2 2H4q-2 0-2-2v-5a2 2 0 0 1 4 0ZM5 19v2m14-2v2M12 4v6',
  drink:'M3 9h14v4a7 7 0 0 1-14 0ZM17 10h2a3 3 0 1 1-2 5M3 21h15M7 6C5 4 8 4 7 2m5 4c-2-2 1-2 0-4',
  dine:'M2 11h20q-.5 7-7.5 8.5V21h-5v-1.5Q2.5 18 2 11ZM4 11q.1-4 4-4Q11 3 15 7q4 0 5 4M12 6l8-4M15 7l7-2',
  sleep:'M2 20V8m20 12v-6q0-3-3-3H9v5m-7 0h20M7 12.4a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0ZM12 3h4l-4 5h4',
  desk:'M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM8 21h8m-4-4v4M2 13h20',
  balcony:'M2 20q2 2 5 0t5 0 5 0 5 0M4 16h16l-3 2M12 14V2L4 13h8M15 5l5 8h-5',
  swing:'M2 21 6 3h12l4 18M4 3h16M9 3 7 15M15 3l2 12M6 15q6 2 12 0v2.5q-6 2-12 0Z',
  album:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1M5 12l3 .6M15 9l4-1M16 12l3-.6',
  doorway:'M2 10 12 2l10 8M5 8v13h14V8M10 21v-8h4v8',
  nook:'M3 10V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5M3 7h18M12 3v7M12 14Q8 11 2 12v8q6-1 10 2 4-3 10-2v-8q-6-1-10 2v8',
  reef:'M3 13q7-10 14-1l5-4-1 5 1 5-5-4q-7 9-14-1ZM8 12v.1M15 10q-2 3 .2 6M3 4a1.3 1.3 0 1 0 2.6 0A1.3 1.3 0 0 0 3 4M9 6v.1',
  kitchen:'M6 15q-5 0-4-5.7.9-3.8 5-3.2a5.2 5.2 0 0 1 10 0q4-.7 5 3.2.8 5.3-4 5.7v6H6Zm0 2h12M10 11v3m4-3v3',
  cube:'M12 1.7 21 7v10l-9 5.3-9-5.3V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5v5m-9 5v-5L3 12',
  bedphone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4',
  wardrobe:'M19 10a7 8 0 1 1-14 0 7 8 0 0 1 14 0ZM12 18v4M8 22h8M9 10l3-4m-1 7 4-5',
  wave:'M4.5 12C1 6 4 5 6.5 8l3 3L6 4.5C5 2 8 2 9 3l4 6-2-5q0-3 2.6-1.4L17 9l-.5-2q-.7-2 1.6-1.6Q23 12 20 17c-3 6-9 6-13 2l-5-5q-1-3 2.5-2ZM3 2 1 5m21 14-2 3',
  more:'M6.5 6h.1m10.8 0h.1m-11 12h.1m10.8 0h.1M6.5 12h.1m10.8 0h.1',
}
export function icon(el,key){
  const svg=document.createElementNS(ns,'svg')
  const p=document.createElementNS(ns,'path')
  p.setAttribute('d',outlines[key]||outlines.home)
  if(key==='more')p.setAttribute('stroke-width','3.5')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
  svg.append(p);el.replaceChildren(svg)
}

const eyes='M8 11v1.8M16 11v1.8',joy='M6.5 12q1.8-3 3.5 0m4 0q1.8-3 3.5 0'
const smile='M9.5 15q2.5 2.8 5 0',round='M13.4 16a1.4 1.6 0 1 1-2.8 0 1.4 1.6 0 1 1 2.8 0Z'
const expressions={
  smile:[eyes,smile],
  laugh:[joy,'M8.5 14.5h7q-.7 3.6-3.5 3.6t-3.5-3.6Z'],
  wink:['M6.5 12.2 9.4 11 6.5 9.7M16 10.5v2.1',smile],
  shy:['M7 11q1 2 2 .2m6 0q1 2 2-.2','M10.6 15.3q1.5 1.3 2.9 0','M5.3 15l1-1.5m.9 1.8 1-1.5m7.7 1.5 1-1.5m.9 1.5 1-1.5'],
  love:['',smile,'M8.1 13.5 5.6 11C4.2 9 7 7.2 8.1 9.1 9.3 7.2 12 9 10.6 11ZM16 13.5 13.5 11C12 9 14.8 7.2 16 9.1 17.3 7.2 20 9 18.5 11Z'],
  stars:['',smile,'M8 8l.8 2.4L11 11l-2.2.8L8 14l-.8-2.2L5 11l2.2-.6ZM16 8l.8 2.4L19 11l-2.2.8L16 14l-.8-2.2L13 11l2.2-.6Z'],
  proud:['M6.5 11.5h3m5 0h3M8 12v.8m8-.8v.8','M10 15.7q3 .7 5-1.5'],
  wonder:['M9.4 11a1.3 1.4 0 1 1-2.6 0 1.3 1.4 0 0 1 2.6 0Zm8 0a1.3 1.4 0 1 1-2.6 0 1.3 1.4 0 0 1 2.6 0Z',round],
  curious:[eyes,round,'M16 7a3 3 0 1 1 4 2.4q-1 .4-1 1.5m0 2.1h.1'],
  think:['M6 11.5h3m5-1.5 3-1.1M7 12v.7m8-1.9v1.3','M10.4 16q1-1.4 3-.8','M16 17.9l2.2-2.4q1.8-1.4 2 1l-1.8 3.1'],
  sleepy:['M6.4 12q1.7 2 3.6 0m4 0q1.7 2 3.6 0',round,'M16.7 4h4l-4 4h4'],
  puff:[eyes,'M9.3 15.2q1.4 2.3 2.7.2 1.3 2.1 2.7-.2','M5.6 14.5q-1.6 1.5.6 2.4m12.2-2.4q1.6 1.5-.6 2.4'],
  angry:['M6 9.6l4 2.2m-2.2 0v1m10-3.2-4 2.2m2.2 0v1','M10 16.5q2-2 4 0'],
  sad:['M6.5 10.8 9 9.2m8.5 1.6L15 9.2M8 12v.9m8-.9v.9','M10 16.3q2-2 4 0'],
  tear:['M6.5 11q1.5 1.6 3-.9m5 0q1.5 2.5 3 .9','M10 16.5q2-2 4 0','M7 13.5q-2.5 3.4 0 3.4t0-3.4Zm10 0q-2.5 3.4 0 3.4t0-3.4Z'],
  auto:[eyes,'M11 15.3h2'],
}
export function faceIcon(el,id){
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
  const [eyes,mouth,mark]=expressions[id]
  for(const [i,d] of ['M21.2 12.2c0 5.1-3.6 8.4-9.2 8.4s-9.2-3.3-9.2-8.4c0-5.7 4.2-8.5 9.2-8.5s9.2 2.8 9.2 8.5ZM11.6 3.5q.5-3.1 3.5-2',eyes+mouth,mark].entries()){
    if(!d)continue
    const path=document.createElementNS(ns,'path')
    path.setAttribute('d',d)
    if(i===2)path.setAttribute('stroke',({love:'#cd6271',stars:'#b87629',shy:'#d27c77',tear:'#3685b3'})[id]||'currentColor')
    svg.append(path)
  }
  el.replaceChildren(svg)
}
