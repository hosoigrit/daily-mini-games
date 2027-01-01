import {version} from './rules.mjs'
import {step} from './game.mjs'
export function open(name='dmg-0017-dice-core'){
 return new Promise((ok,no)=>{
  const r=indexedDB.open(name,1)
  r.onupgradeneeded=()=>['control','runs','meta','backup','tutorial'].forEach(k=>r.result.createObjectStore(k))
  r.onsuccess=()=>ok(r.result)
  r.onerror=()=>no(r.error)
 })
}
function valid(x){
 const s=x?.run
 const num=(v,l=0,h=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=l&&v<=h
 const list=(a,l,h)=>Array.isArray(a)&&a.every(v=>num(v,l,h))
 return x?.schema===1&&Number.isInteger(x.revision)&&s?.version===version&&num(x.revision)&&num(s.rev)&&num(s.floor,1,10)&&
 ['BURST','AEGIS','REWRITE'].includes(s.skill)&&num(s.hp)&&num(s.max,1,50)&&num(s.energy)&&
 list(s.chips,1,30)&&Array.isArray(s.history)&&s.history.every(h=>num(h?.n,1,30))&&list(s.events,1,8)&&
 list(x.meta?.book,1,30)&&list(x.meta?.enemies,0,13)&&list(x.meta?.memory??[],1,8)&&list(x.meta?.ends??[],0,2)&&
 num(s.enemy,0,13)&&num(s.ehp)&&num(s.turn,1)&&num(s.turns)&&num(s.kills)&&
 (s.mode!=='input'||(num(s.intent?.power)&&num(s.intent.hits,1)&&num(s.intent.shield)&&num(s.dice?.length,3,5)&&num(s.ehp,1)))&&
 (s.mode!=='offer'||(list(s.options,1,30)&&new Set(s.options).size===3))&&
 (s.mode!=='event'||num(s.event,1,8))&&
 ['input','event','offer','won','lost'].includes(s.mode)&&s.hp>=0&&s.hp<=s.max&&s.energy>=0&&s.energy<=12&&
 ['dice','enemy','effect','event','chip'].every(k=>Number.isInteger(s.rng?.[k]))&&
 Array.isArray(s.dice)&&s.dice.every((d,i)=>d?.id===i&&num(d.v,1,6)&&[null,0,1,2,3].includes(d.slot))
}
// Compute inside the same transaction as revision check, including both stores.
function transact(db,write,fn){
 return new Promise((ok,no)=>{
  const tx=db.transaction(['control','runs','meta','backup'],write?'readwrite':'readonly')
  let result,err
  tx.oncomplete=()=>ok(result)
  tx.onabort=()=>no(err||tx.error||Error('aborted'))
  const table=k=>tx.objectStore(k)
  const keys=['runs','meta','backup','control']
  const req=keys.map(k=>table(k).get('active'))
  req[3].onsuccess=()=>{
   try{
    const [run,meta,backup,control]=req.map(r=>r.result)
    const old=control?{...control,run,meta}:null
    if(control&&control.schema!==1)throw Error('version')
    if(!control&&(run||meta||backup))throw Error("invalid")
    result=fn(old,backup,table)
   }catch(e){err=e;tx.abort()}
  }
 })
}
export const load=db=>transact(db,false,(x,b)=>{
 if(x&&!valid(x)){const e=Error(valid(b)&&x.run?.version===version?'restore available':'invalid');if(valid(b)&&x.run?.version===version)e.revision=x.revision;throw e}
 return x
})
export const save=(db,revision,action)=>transact(db,true,(x,b,table)=>{
 if((x?.revision??0)!==revision)throw Error('conflict')
 if(x&&x.run?.version!==version)throw Error('version')
 const restore=action.type==='restore'
 if(restore?!valid(b):x&&!valid(x))throw Error('invalid')
 const base=restore?b:x
 const meta=base?.meta??{attempts:0,wins:0,losses:0,book:[],enemies:[]}
 let run
 if(restore)run=b.run
 else if(action.type==='start'){
  if(x&&!action.confirm)throw Error('confirm')
  run=action.run;meta.attempts++
 }else if(action.type==='finish'){
  if(!x||x.run.mode!=='won'||x.run.settled||![0,1,2].includes(action.id))throw Error('invalid ending')
  const needed=[0,6,8][action.id]
  if((meta.memory||[]).length<needed)throw Error('locked ending')
  run={...x.run,settled:true,ending:action.id}
  meta.ends=[...new Set([...(meta.ends||[]),action.id])]
  meta.memory=[...new Set([...meta.memory,6])]
 }else{
  if(!x)throw Error('empty')
  run=step(x.run,action)
  if(run.mode==='won')meta.wins++
  if(run.mode==='lost')meta.losses++
 }
 if(!restore&&action.type!=='finish'){
  run.elapsedMs=(run.elapsedMs||0)+Math.max(0,Math.floor(action.elapsed||0))
  meta.highest=Math.max(meta.highest||0,run.floor)
  meta.kills=(meta.kills||0)+Math.max(0,run.kills-(action.type==='start'?0:x.run.kills))
  meta.maxHit=Math.max(meta.maxHit||0,run.maxHit)
  meta.memory??=[]
  for(const [floor,id] of [[1,1],[4,2],[6,3],[8,4],[10,5],[4,7],[8,8]]){
   if(run.floor>=floor&&(id<7||meta.memory.includes(6))&&!meta.memory.includes(id))meta.memory.push(id)
  }
  if(run.mode==='won'){
   meta.bySkill??={}
   meta.bySkill[run.skill]=(meta.bySkill[run.skill]||0)+1
   meta.bestTurns=Math.min(meta.bestTurns??Infinity,run.turns)
   meta.bestMs=Math.min(meta.bestMs??Infinity,run.elapsedMs)
  }
 }
 meta.book=[...new Set([...meta.book,...run.chips])]
 meta.enemies=[...new Set([...meta.enemies,run.enemy])]
 const ctrl={schema:1,revision:revision+1}
 const next={...ctrl,run,meta}
 if(!valid(next))throw Error('invalid')
 if(x&&!restore)table('backup').put(x,'active')
 for(const [k,v] of Object.entries({runs:run,meta,control:ctrl}))table(k).put(v,'active')
 return next
})
