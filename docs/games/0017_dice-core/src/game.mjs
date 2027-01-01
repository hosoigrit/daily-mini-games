import {fullAttackBonus,version,streams,draw,combo,foes,intent,floors} from './rules.mjs'
import chips from './chips.mjs'
const has=(s,n)=>s.chips.includes(n)
const check=x=>{if(!x)throw Error('illegal action')}
const heal=(s,n)=>s.hp=Math.min(s.max,s.hp+n)
const charge=(s,n)=>s.energy=Math.min(12,s.energy+n)
const pick=(s,k,a)=>a[draw(s.rng,k,a.length)]
export function start(seed,skill){
 check(['BURST','AEGIS','REWRITE'].includes(skill))
 const s={version,rev:0,rng:streams(seed),skill,hp:30,max:30,energy:0,floor:0,
  chips:[],history:[],events:[],spent:false,turns:0,kills:0,maxHit:0}
 enter(s)
 return s
}
function enter(s){
 const pool=floors[s.floor++]
 s.dice=[]
 if(!pool.length){
  s.mode='event'
  s.event=pick(s,'event',[1,2,3,4,5,6,7,8].filter(n=>!s.events.includes(n)))
  s.events.push(s.event)
  return
 }
 s.enemy=pick(s,'enemy',pool)
 s.ehp=foes[s.enemy][1]
 Object.assign(s,{turn:0,cursor:0,phase:0,poison:0,carry:0,copied:false,bonus:!!s.nextBonus,nextBonus:false})
 if(has(s,25))charge(s,4)
 roll(s)
}
function survive(s){
 if(s.hp>0)return true
 s.hp=0
 if(has(s,15)&&!s.spent){s.spent=true;s.hp=Math.floor(s.max/2);return true}
 s.mode='lost'
 return false
}
function roll(s,status){
 s.turn++
 if(s.poison){s.poison--;s.hp-=2;if(!survive(s))return}
 if(has(s,16))heal(s,2)
 s.intent=intent(s)
 s.mode='input'
 s.used=s.aegis=false
 s.sealed=status==='seal'
 s.rerolls=1+Number(has(s,20))+Number(s.bonus)
 s.dice=Array.from({length:3+s.chips.filter(n=>n===19).length},(_,id)=>{
  const fixed=!id&&has(s,24)&&s.turn%3===0
  const raw=1+draw(s.rng,'dice',6)
  return {id,raw,v:fixed?6:raw,fixed,locked:fixed||(!id&&status==='lock'),slot:null}
 })
}
function offer(s,ranks='CRE',count=3){
 const out=[]
 for(let i=0;i<count;i++){
  const by={C:[],R:[],E:[]}
  chips.forEach((c,j)=>{
   const n=j+1
   if(out.includes(n)||s.history.filter(h=>h.n===n).length>=(n===19?2:1))return
   if(n===27&&s.skill!=='BURST'||n===23&&s.chips.filter(x=>x===19).length===2)return
   by[c[1].at(-1)].push(n)
  })
  const allowed=s.floor===5&&!i?'RE':ranks
  const bag=[...('C'.repeat(60)+'R'.repeat(30)+'E'.repeat(10))].filter(k=>by[k].length&&allowed.includes(k))
  out.push(pick(s,'chip',by[pick(s,'chip',bag)]))
 }
 return out
}
function acquire(s,n,old){
 if(old){
  check(has(s,old)&&![15,18,19].includes(old))
  s.chips.splice(s.chips.indexOf(old),1)
 }
 s.history.push({n,seq:s.history.length+1,source:s.floor,exchange:old?s.history.find(h=>h.n===old).seq:null})
 s.chips.push(n)
 if(n===18){s.max+=10;heal(s,10)}
}
function victory(s){
 s.kills++
 s.ehp=0
 if(s.floor===10)s.mode='won'
 else {s.mode='offer';s.options=offer(s)}
}
function hit(s,n){
 const actual=Math.min(n,s.ehp)
 s.ehp-=actual
 s.maxHit=Math.max(s.maxHit,actual)
 return actual
}
function resolve(s,forced){
 const c=n=>Number(has(s,n)), sums=[0,0,0,0]
 for(const d of s.dice){
  if(d.slot===null){check(forced!==undefined);continue}
  sums[d.slot]+=d.v===1&&c(21)?7:d.v
 }
 const [a,b,h,e]=sums,t=s.turn,f=Math.floor
 const kind=combo(s.dice),mult=kind==='STRAIGHT'?1.25:1
 const {power,hits,shield,status}=s.intent
 const def=f((b*(2+c(10))+3*c(7)+(t===1?8*c(9):0)+s.carry+(kind==='PAIR'?3:0))*mult)
 let damage=(s.dice.every(d=>d.slot===0)?fullAttackBonus(s.floor):0)+a*(2+c(1))+(a?c(29)*Math.min(t,5):0)
 damage*=mult*(kind==='TRIPLE'?2:1)
 if(c(3)&&s.hp*10<=3*s.max)damage*=1.5
 if(c(5)&&4*s.ehp<=foes[s.enemy][1])damage*=1.5
 if(c(6)&&t===1)damage*=1.5
 if(c(30)&&new Set(s.dice.map(x=>x.v)).size===s.dice.length)damage*=1.5
 const crit=!!(damage&&c(2)&&(forced??(draw(s.rng,'effect',100)<20)))
 if(crit)damage*=2
 const before=s.hp
 heal(s,f(h*(1+c(17))*mult)+(s.dice.some(x=>x.v===6)?3*c(13):0))
 const recovered=s.hp-before
 charge(s,kind==='JACKPOT'?12:f(e*(1+c(26))*mult)+(kind!=='NONE'?2*c(22):0))
 if(s.used&&s.skill==='REWRITE')s.energy=Math.min(11,s.energy)
 const dealt=hit(s,Math.max(0,f((damage-shield*(1-c(4)/2))*(status==='half'?0.5:1))))
 heal(s,f(dealt*15*c(14)/100))
 const direct=power*hits,immune=s.aegis||kind==='REVERSE'||(c(12)&&t%4===0)
 const attack=s.ehp&&!immune?direct:0
 const blocked=Math.min(attack,def),taken=Math.min(s.hp,attack-blocked)
 s.hp-=taken
 if(status==='drain')s.ehp=Math.min(foes[s.enemy][1],s.ehp+taken)
 const reflected=hit(s,s.aegis?direct:f(blocked*3*c(8)/10))
 s.carry=f((def-blocked)*c(11)/2)
 if(status==='poison')s.poison=2
 s.turns++
 const alive=survive(s)
 s.last={kind,crit,dealt,def,recovered,taken,reflected,hp:s.hp,enemy:s.ehp,energy:s.energy}
 if(alive&&forced===undefined){
  if(!s.ehp)victory(s)
  else roll(s,status)
 }
 return s.last
}
export function preview(state){
 check(state.mode==='input')
 return [false,true].map(v=>resolve(structuredClone(state),v))
}
function event(s,a){
 const id=s.event
 check(a.choice===0||a.choice===1)
 if(a.choice===0){
  if(id===2){check(s.hp>5);s.hp-=5}
  if(id===8){s.max-=5;heal(s,0)}
  if(id===4)check(a.old)
  if([2,4,7,8].includes(id))acquire(s,offer(s,id===2?'RE':id===8?'E':'CRE',1)[0],id===4?a.old:null)
  if([1,3,6].includes(id))heal(s,id===1?10:id===3?5:s.max)
  if(id===5)s.nextBonus=true
 }else{
  if(id===1)acquire(s,offer(s,'CRE',1)[0])
  if([2,3,7].includes(id))charge(s,id===2?4:id===3?8:12)
  if([4,5].includes(id))heal(s,8)
  if(id===6){s.max+=5;heal(s,5)}
 }
 enter(s)
}
// Commands are transactional. Never mutate the caller's snapshot.
export function step(state,a){
 const s=structuredClone(state)
 check(s.version===version&&a.rev===s.rev)
 s.rev++
 if(s.mode==='event'){check(a.type==='event');event(s,a);return s}
 if(s.mode==='offer'){
  check(a.type==='equip'&&s.options.includes(a.n))
  acquire(s,a.n);delete s.options;enter(s);return s
 }
 check(s.mode==='input')
 const d=s.dice[a.id]
 switch(a.type){
 case 'place':
  check(d&&[null,0,1,2,3].includes(a.slot));d.slot=a.slot;break
 case 'reroll':
  check(s.rerolls&&a.ids.length&&new Set(a.ids).size===a.ids.length)
  for(const id of [...a.ids].sort((a,b)=>a-b)){
   const x=s.dice[id];check(x&&!x.locked)
   x.raw=x.v=1+draw(s.rng,'dice',6);x.slot=null
  }
  s.rerolls--;break
 case 'copy':
  check(d&&has(s,23)&&!s.copied&&s.dice.length<5)
  s.copied=true
  s.dice.push({...d,id:s.dice.length,originalId:d.id,copy:true,locked:true,slot:null});break
 case 'skill':
  check(!s.sealed&&!s.used&&s.energy===12)
  s.used=true;s.energy=has(s,28)?3:0
  if(s.skill==='BURST'){
   hit(s,has(s,27)?52:35)
   if(!s.ehp)victory(s)
  }else if(s.skill==='AEGIS')s.aegis=true
  else for(const x of s.dice)Object.assign(x,{v:6,rewrite:true,locked:true})
  break
 case 'execute':resolve(s);break
 default:throw Error('unknown command')
 }
 return s
}
