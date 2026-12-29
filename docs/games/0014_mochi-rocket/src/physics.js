import {dt,gravity,max} from './config.js'
import {contact,moving} from './gimmicks.js'
import {rescue} from './state.js'
import {shoot} from './input.js'
function cap(s){
 const k=Math.max(1,Math.hypot(s.vx,s.vy)/max)
 s.vx/=k;s.vy/=k
}
function fail(s){s.mode='fail';s.wait=42;s.events.push('fail')}
export function tick(s){
 const l=s.level
 s.t++
 if(s.ride)s.x=moving(s.ride,s.t).x+s.offset
 // Evaluate lock at the beginning of each tick, including rest on a platform.
 if(s.lock&&s.t-1>=s.unlockAt&&l.portals.every(a=>Math.hypot(s.x-a.x,s.y-a.y)>31))s.lock=0
 if(s.mode==='fail'){if(!--s.wait)rescue(s);return}
 if(s.mode==='settle'){if(++s.rest>=12)s.mode='ready';return}
 if(s.mode!=='fly')return
 for(const a of l.winds)if(s.x>=a.x&&s.x<a.x+a.w&&s.y>=a.y&&s.y<a.y+a.h){
  s.vx+=a.ax*dt;s.vy+=a.ay*dt
 }
 s.vy+=gravity*dt;cap(s)
 let time=dt
 for(let i=0;time>1e-10;i++){
  if(i>12)return fail(s)
  let u=time*s.vx,v=time*s.vy,h=contact(s,u,v),t=h?.t??1
  s.x+=u*t;s.y+=v*t;time*=1-t
  if(s.y>575)return fail(s)
  if(!h)return
  const {p,n,m,o}=h
  if(!p)return fail(s)
  if(p===1){s.stars.push(o.id);s.events.push('star');continue}
  if(p===2){s.events.push('goal');s.mode='clear';return}
  if(p===3){
   let a=l.portals.find(a=>a.id===o.to),d=Math.hypot(s.vx,s.vy)||1
   s.x=a.x+33*s.vx/d;s.y=a.y+33*s.vy/d;s.lock=1;s.unlockAt=s.t-time/dt+30;s.events.push('warp');continue
  }
  let wall=o.kind==='wall'||o.points||Math.abs(n)>.9
  let f=(s.vx*n+s.vy*m)*(wall?1.78:1.25)
  let incoming=s.vy
  s.vx-=n*f;s.vy-=m*f;s.x+=n*.0001;s.y+=m*.0001
  if(o.kind==='spring'&&m<-.9){s.vy=-Math.max(580,incoming*1.2);cap(s);s.events.push('spring')}
  else{
   s.events.push('bounce')
   if(m<-.999&&!wall){
    s.vx*=.66
    if(Math.hypot(s.vx,s.vy)<35){
     s.mode='settle';s.vx=s.vy=0
     if(o.period){s.ride=l.movingPlatforms.find(a=>a.id===o.id);s.offset=s.x-o.x}
     else if(l.hazards.every(h=>h.points.every(([x,y])=>Math.hypot(s.x-x,s.y-y)>45)))s.safe={x:s.x,y:s.y}
     return
    }
   }
  }
 }
}
export function predict(s,a,b){
 const q={...s,events:[],stars:[...s.stars]},out=[]
 if(shoot(q,a,b,180))for(let i=1;i<=144;i++){
  tick(q)
  if(q.events.some(e=>!['launch','star'].includes(e)))break
  if(i%9===0)out.push([q.x,q.y])
 }
 return out
}
