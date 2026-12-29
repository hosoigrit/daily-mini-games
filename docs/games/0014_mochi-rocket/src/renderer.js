import {mochi} from './character.js'
import {transform} from './effects.js'
import {moving} from './gimmicks.js'
import {predict} from './physics.js'
import {rating,total} from './progress.js'
export function renderer(canvas){
 const c=canvas.getContext('2d')
 c.scale(3,3);c.lineJoin=c.lineCap='round'
 const ink='#242221',gold='#ffd83d',milk='#fffcfa',mint='#7dceab'
 function box(x,y,w,h,color,r=16){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function line(ps,color,w=3,fill=false){
  c.beginPath();ps.forEach(p=>c.lineTo(...p));c.strokeStyle=c.fillStyle=color;c.lineWidth=w
  if(fill){c.closePath();c.fill()}c.stroke()
 }
 function star(x,y,r,color=gold){
  let p=Array.from({length:10},(_,i)=>[x+Math.sin(i*.6283)*r*(i%2?.57:1),y-Math.cos(i*.6283)*r*(i%2?.57:1)])
  line(p,milk,r*.43,true);line(p,color,r*.28,true)
 }
 function cloud(x,y,r){
  dot(x,y,r,milk);dot(x+r,y+r*.3,r*.7,milk);dot(x-r,y+r*.35,r*.65,milk);box(x-r,y,r*2,r,milk)
 }
 function cheer(x,y){
  for(let i=0;i<3;i++)line([[x+i*10,y-i*5],[x+i*14-5,y-i*4-11]],gold,5)
 }
 function hills(){
  for(let i=0;i<6;i++)dot(i*80,498+Math.sin(i*1.6)*40,75,'#91dfba')
  dot(180,805,340,'#ffedae')
 }
 return function draw({page,s,ch,p,aim,fx,trail,w,elapsed},t){
  let crown=total(p)===60,reduce=p.settings.reducedMotion
  box(0,0,360,640,milk,0)
  if(page==='home'){
   for(let i=0;i<6;i++)dot(i*87,565+Math.sin(i)*22,68,'#ffedab')
   line([[16,522],[133,344],[242,294],[265,380],[125,422]],'#ffe15e',2,true)
   line([[30,516],[116,385],[194,348]],milk,4)
   for(let [x,y,r] of [[46,322,9],[90,304,15],[72,357,6],[267,461,14],[224,476,6],[304,267,9]])star(x,y,r)
   mochi(c,230,356,72,ch,t%4300<130?'blink':'',-.42,1,1+.03*Math.sin(t/380),crown)
   cheer(271,107)
  }
  if(page==='map'){
   cloud(44,147,36)
   dot(274,446,340,['#ffe58a','#b7e1d1','#a9d3ff','#d9d1ff'][w])
   for(let i=0;i<15;i++){
    let x=16+i*23,y=252+i*89%270
    line([[x,y],[x-3,y-6]],'#88be92');line([[x+4,y],[x+7,y-5]],'#88be92')
   }
   c.setLineDash([2,12]);line(route,milk,6);c.setLineDash([])
   for(let i=0;i<4;i++)dot(259+i*43,554-i*14,48,'#8adcb4')
   dot(172,1061,526,milk)
  }
  if(page==='help'){
   for(let i=0;i<3;i++){
    let y=148+i*147,f=reduce?.5:(t%2000)/2000
    line([[23,y+55],[337,y+55]],'#efe5da',2)
    if(!i){line([[228,y],[89,y+25]],'#ffd4b5',27);mochi(c,236-f*28,y,38,ch,'',-.25,1+f*.8,1-f*.3)}
    if(i===1){let x=126+f*150;line([[x-87,y+32],[x,y-21],[x,y+16]],gold,2,true);mochi(c,x,y,39,ch,'',-.3,1.3,.85)}
    if(i===2){box(98,y+19,192,23,mint);mochi(c,194,y-8,40,ch,'happy',0,1+f*.4,1-f*.4)}
    c.fillStyle=ink;c.font='900 22px sans-serif';c.fillText(['ひっぱる','はなす','ぽよん'][i],22,y-35)
   }
  }
  if(['result','complete'].includes(page)){
   hills()
   for(let i=0;i<3;i++)star(78+i*102,165-Math.sin(i*1.57)*22,37,page==='complete'||i<rating(s)?gold:'#e3dad3')
   dot(180,405,31,'#ffda65')
   mochi(c,180,320-(reduce?0:44*Math.abs(Math.sin(Math.min(elapsed,800)*Math.PI/400))),75,ch,'happy',-.3,1,1,crown)
   if(!reduce&&elapsed<(page==='result'?1500:3000))for(let i=0;i<54;i++)box(i*97%360,(i*79+elapsed*.26)%650,9,6,[gold,mint,'#ffa5b5','#93cfff'][i%4],2)
  }
  if(page!=='play'&&page!=='pause')return
  let l=s.level
  box(0,0,360,640,['#9cdaff','#b7e1d1','#a9d3ff','#b4aff4'][l.world-1],0)
  cloud(18,157,32);cloud(316,94,26);cloud(334,545,69);cloud(11,615,86)
  if(l.world===4)for(let i=0;i<28;i++)dot(i*89%360,i*117%600,1.6,milk)
  for(let a of l.winds){
   box(a.x,a.y,a.w,a.h,'#ffffff40')
   for(let i=0;i<9;i++){
    c.save();c.translate(a.x+22+i%3*34,a.y+34+Math.floor(i/3)*66);c.rotate(Math.atan2(a.ay,a.ax));line([[-5,-6],[2,0],[-5,6]],milk,4);c.restore()
   }
  }
  for(let a of [...l.platforms,...l.movingPlatforms.map(o=>moving(o,s.t))]){
   if(a.points){line(a.points,'#539c80',12);line(a.points,mint,8);continue}
   let {x,y,w,h}=a
   if(a===l.platforms[0])box(x+10,y+4,w-20,120,'#fff1d1',28)
   box(x,y,w,h,a.period?milk:a.kind?'#ff829f':mint)
   if(a.kind)for(let i=10;i<w-3;i+=16)line([[x+i,y+4],[x+i-4,y+12]],milk,4)
   if(a.period)line([[x+20,y+7],[x+w-20,y+7]],'#a9d3ff')
  }
  for(let h of l.hazards)line(h.points,'#e95d76',2,true)
  for(let [i,a] of l.portals.entries()){
   dot(a.x,a.y,19,milk);dot(a.x,a.y,16,i<2?'#8869dc':'#e471ab')
   c.beginPath();c.arc(a.x,a.y,10,t/300,t/300+4);c.strokeStyle=milk;c.lineWidth=3;c.stroke()
  }
  let {x,y}=l.goal
  box(x+3,y+10,38,32,milk,4);line([[x-2,y+13],[x+22,y-9],[x+46,y+13]],gold,3,true)
  for(let u of [15,26])box(x+u,y+21,5,10,ink)
  for(let a of l.stars)if(!s.stars.includes(a.id))star(a.x,a.y,12)
  for(let [i,a] of trail.entries())if(crown&&i%4===0)star(...a,6);else dot(...a,1+i*.4,'#fff9')
  if(aim){
   line([[s.x,s.y],aim.b],'#fff6',8)
   for(let [a,b] of predict(s,aim.a,aim.b))dot(a,b,3.6,milk)
  }
  for(let e of fx)if(e.name==='star'&&t-e.time<300)star(e.x,e.y-(t-e.time)/8,18-(t-e.time)/20)
  let e=fx.findLast(a=>a.name!=='star')
  let [face,angle,a,b,j]=transform(s,aim,t-e?.time,e?.name,reduce,t)
  mochi(c,s.x+j,s.y,16,ch,face,angle,a,b,crown)
  if(s.mode==='ready')cheer(s.x+14,s.y-18)
  if(page==='pause')box(0,0,360,640,'#fffcfae8',0)
 }
}
export const route=[[74,480],[125,393],[206,307],[146,220],[234,137]]
