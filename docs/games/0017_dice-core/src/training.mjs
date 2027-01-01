import {start,step} from './game.mjs'
export function training(){
 const x=start(7,'BURST')
 Object.assign(x,{enemy:5,ehp:36,hp:24,intent:{power:8,hits:1,shield:0}})
 x.dice.forEach((d,i)=>d.v=d.raw=6-2*i)
 return {stage:1,run:x}
}
export function coach(t,a){
 const {stage:n,run:r}=t
 const act=(x,b)=>step(x,{rev:x.rev,...b})
 const next=(run=r,stage=n+1)=>({stage,run})
 if([1,2,4].includes(n)&&a.type==='next')return next()
 if([3,5,6].includes(n)&&a.type==='place'&&a.id===a.slot&&a.id===[3,5,6].indexOf(n))return next(act(r,a))
 if(n===7&&a.type==='execute'){
  const x=act(r,a)
  x.intent={power:8,hits:1,shield:0}
  x.dice.forEach((d,i)=>d.v=d.raw=[2,3,1][i])
  return next(x)
 }
 if(n===8&&a.type==='reroll'&&a.ids.join()==='2'){
  const x=act(r,a);x.dice[2].v=x.dice[2].raw=4;return next(x)
 }
 if(n===9){
  if(a.type==='place'&&a.slot===[3,3,1][a.id])return next(act(r,a),9)
  if(a.type==='execute'&&r.dice.every(d=>d.slot!==null)){
   const x=act(r,a);x.energy+=6;return next(x)
  }
 }
 if(n===10&&a.type==='skill'){
  const x=act(r,a);x.options=[7,19,13];return next(x)
 }
 if(n===11&&a.type==='equip')return next(act(r,a))
 return t
}
