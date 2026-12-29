export function transform(s,aim,age,e,reduced,t){
 let a=1,b=1,angle=0,face='',j=0
 if(aim){
  let dx=aim.a[0]-aim.b[0],dy=aim.a[1]-aim.b[1],f=Math.min(1,Math.hypot(dx,dy)/110)
  angle=Math.atan2(dy,dx);a=1+.8*f;b=1-.35*f
  if(t-aim.time<100)b*=.83
  if(f>.88&&!reduced)j=Math.sin(t*Math.PI/60)*1.6
 }else if(s.mode==='clear')face='happy'
 else if(s.mode==='fail'){face='ouch';a=b=Math.max(.05,s.wait/42)}
 else if(e==='warp'&&age<240){angle=age/38;a=b=.4+.6*age/240}
 else if(['bounce','spring'].includes(e)&&age<380){
  if(age<100){a=1.55;b=.6;face='ouch'}else{a=1+.1*(380-age)/280;b=1-.05*(380-age)/280}
 }else if(s.mode==='fly'){
  let f=e==='launch'&&age<80?1:Math.min(1,Math.hypot(s.vx,s.vy)/880)
  a=1+.35*f;b=1-.18*f;angle=Math.atan2(s.vy,s.vx)
 }else{b+=.04*Math.sin(t*Math.PI/1200);if(t%4300<130)face='blink'}
 if(reduced){a=1+(a-1)*.2;b=1+(b-1)*.2}
 return [face,angle,a,b,j]
}
