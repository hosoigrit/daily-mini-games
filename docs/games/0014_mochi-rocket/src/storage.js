import {total} from './progress.js'
export const key='dmg.game0014.save.v1'
export function storage(levels,cast,get=()=>localStorage){
 let p={version:1,selectedCharacter:'CH-01',stages:{},settings:{bgm:true,sfx:true,reducedMotion:false},tutorialSeen:[],completionShown:false}
 let original
 function write(){
  if(api.error)return
  try{
   const target=get()
   // Conflict or foreign version since startup: retain the newer bytes.
   if(target.getItem(key)!==original)throw Error('save conflict')
   const next=JSON.stringify(p)
   target.setItem(key,next)
   original=next
  }catch{api.error=true;api.notify?.()}
 }
 let api={p,error:false,save(){
  if(globalThis.navigator?.locks){
   navigator.locks.request(key,write).catch(()=>{api.error=true;api.notify?.()})
  }else write()
 }}
 try{
  let raw=original=get().getItem(key)
  if(raw===null)return api
  let v=JSON.parse(raw)
  if(v.version!==1||!v.stages||typeof v.stages!=='object'||Array.isArray(v.stages)||!v.settings||typeof v.settings!=='object'||Array.isArray(v.settings))throw Error()
  for(let l of levels){
   let r=v.stages[l.id]
   if(r?.cleared===true&&[1,2,3].includes(r.bestStars)&&Number.isSafeInteger(r.bestShots)&&r.bestShots>0)p.stages[l.id]=r
  }
  // Recover usable records in memory, but never rewrite a damaged snapshot.
  if(Object.keys(v.stages).length!==Object.keys(p.stages).length ||
     Object.keys(v.settings).some(k=>!Object.hasOwn(p.settings,k)||typeof v.settings[k]!=='boolean') ||
     ('completionShown' in v && typeof v.completionShown!=='boolean') ||
     ('tutorialSeen' in v && (!Array.isArray(v.tutorialSeen)||v.tutorialSeen.some(id=>!levels.some(l=>l.id===id)))) ||
     ('selectedCharacter' in v && !cast.some(a=>a.id===v.selectedCharacter&&total(p)>=a.need))) api.error=true
  for(let k in p.settings)if(typeof v.settings[k]==='boolean')p.settings[k]=v.settings[k]
  if(cast.some(a=>a.id===v.selectedCharacter&&total(p)>=a.need))p.selectedCharacter=v.selectedCharacter
  p.completionShown=v.completionShown===true
  if(Array.isArray(v.tutorialSeen))p.tutorialSeen=levels.map(l=>l.id).filter(id=>v.tutorialSeen.includes(id))
 }catch{api.error=true}
 return api
}
