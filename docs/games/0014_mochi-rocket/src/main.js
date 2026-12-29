import {load} from './stages.js'
import {storage} from './storage.js'
import {record,total} from './progress.js'
import {sound} from './audio.js'
import {renderer} from './renderer.js'
import {screen} from './ui.js'
import {point,shoot,can,legal} from './input.js'
import {start,rescue} from './state.js'
import {tick} from './physics.js'
const [levels,cast]=await Promise.all(['stages','characters'].map(load))
const db=storage(levels,cast),p=db.p,audio=sound(p.settings)
const canvas=document.querySelector('canvas'),ui=document.querySelector('section'),draw=renderer(canvas)
const v={levels,cast,p,w:0,fx:[],trail:[],page:'home',ch:cast.find(a=>a.id===p.selectedCharacter)}
let pointer,generation=0,begin=0,last=0,acc=0,active=0
const now=()=>performance.now()
function refresh(){
 ui.className=v.page
 ui.innerHTML=screen(v)
 document.querySelector('small').textContent=db.error?'保存できません・一時プレイ中':''
}
function cancel(){
 clearTimeout(pointer?.timer);pointer=v.aim=null;generation++
}
function go(page){
 cancel();v.page=page;begin=last=now();acc=0
 audio.sync(page==='play');refresh()
}
function play(i){
 v.index=i;v.w=Math.floor(i/5);v.s=start(levels[i]);v.fx=[];v.trail=[];v.stuck=false
 v.hint=levels[i].tutorial&&!p.tutorialSeen.includes(levels[i].id)
 active=0;go('play')
}
db.notify=()=>{document.querySelector('small').textContent='保存競合またはエラー・一時プレイ中'}
const secondary=new Set()
ui.onpointerdown=e=>{
 if(!e.isPrimary||pointer){secondary.add(e.pointerId);e.preventDefault()}
 else secondary.delete(e.pointerId)
}
ui.onclick=e=>{
 if(e.detail!==0&&(pointer||secondary.has(e.pointerId)))return
 let k=e.target.closest('button')?.dataset.id
 if(!k)return
 audio.unlock(v.page==='play')
 if(k in p.settings){p.settings[k]=!p.settings[k];db.save();audio.sync(false);refresh()}
 else if(k[0]==='C'){
  let a=cast[+k.slice(1)]
  if(total(p)>=a.need){v.ch=a;p.selectedCharacter=a.id;db.save();refresh()}
 }else if(k[0]==='L')play(+k.slice(1))
 else if(k==='prev'||k==='next'){v.w+=k==='prev'?-1:1;refresh()}
 else if(k==='retry'||k==='advance')play(v.index+ +(k==='advance'))
 else if(k==='rescue'){cancel();rescue(v.s);active=v.s.t;v.stuck=false;refresh()}
 else go(k==='resume'?'play':k)
 audio.play(k==='complete'?'win':'tap')
}
const pos=e=>point(e.clientX,e.clientY,canvas.getBoundingClientRect())
canvas.onpointerdown=e=>{
 if(pointer||!e.isPrimary||e.button||v.page!=='play'||!can(v.s,pos(e),180))return
 canvas.setPointerCapture(e.pointerId)
 const id=++generation,a=pos(e)
 pointer={id:e.pointerId,a,b:a,time:now(),stamp:e.timeStamp}
 function aim(){
  if(generation!==id)return
  if(!can(v.s,a,180))return cancel()
  v.aim=pointer;audio.play('pull')
 }
 if(v.s.mode==='ready')aim()
 else pointer.timer=setTimeout(()=>{
  if(generation!==id)return
  if(v.s.mode==='fly')aim();else cancel()
 },180)
}
function matches(e){return pointer?.id===e.pointerId&&e.timeStamp>=pointer.stamp}
canvas.onpointermove=e=>{if(matches(e))pointer.b=pos(e)}
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(matches(e))cancel()}
function effect(name){
 audio.play(name);v.fx.push({name,time:now(),x:v.s.x,y:v.s.y})
}
canvas.onpointerup=e=>{
 if(!matches(e))return
 if(v.aim&&shoot(v.s,pointer.a,pos(e),now()-pointer.time)){
  active=v.s.t;v.stuck=false;effect('launch')
  if(v.hint){v.hint=false;p.tutorialSeen.push(v.s.level.id);db.save()}
  refresh()
 }
 cancel()
}
function pause(){if(v.page==='play')go('pause')}
window.onblur=pause
document.onvisibilitychange=()=>{if(document.hidden)pause();audio.sync(v.page==='play');last=now()}
function step(){
 let s=v.s
 if(!s.shots)return
 let n=s.events.length
 tick(s)
 if(s.mode==='fly'&&s.t%2===0)v.trail.push([s.x,s.y])
 if(v.trail.length>12||s.mode!=='fly')v.trail.shift()
 if(n<s.events.length){
  s.events.slice(n).forEach(effect)
  if(s.mode==='clear'){
   record(p,s)
   let win=total(p)===60&&!p.completionShown
   if(win)p.completionShown=true
   db.save();go(win?'complete':'result');audio.play(win?'win':'goal')
  }else refresh()
 }
 if(!v.stuck&&s.t-active>=960){v.stuck=true;refresh()}
}
function frame(t){
 if(v.page==='play'&&!v.aim&&!document.hidden){
  acc+=Math.min(100,Math.max(0,t-last))*120
  while(acc+1e-7>=1000&&v.page==='play'){acc-=1000;step()}
 }
 last=t;v.elapsed=t-begin;v.fx=v.fx.filter(e=>t-e.time<450)
 draw(v,t);requestAnimationFrame(frame)
}
refresh();requestAnimationFrame(frame)
