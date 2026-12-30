export const ranges=[[1,5],[1,10],[1,8],[6,14],[1,4],[1,12],[11,18],[5,6]], hardRanges=[[6,10],[8,14],[5,12],[11,18],[1,4],[9,12],[11,18],[5,6]]
export const pad=n=>String(n).padStart(2,'0')
export const all=Object.keys({A:18,B:12,C:6}).flatMap((k,i)=>Array.from({length:[18,12,6][i]},(_,j)=>k+pad(j+1)))
export const key='dmg.0016.ghost-mart.save.v1'
export const fresh=()=>({version:1,tutorial:false,bgm:true,se:true,reduce:false,characters:{},seen:{},found:{},miss:[{},{}],bag:[],stats:[{plays:0,wins:0,perfect:0},{plays:0,wins:0,perfect:0}],ends:[],badges:[],unlock:false})
export function decode(raw){
 const o=JSON.parse(raw),s=fresh()
 if(o?.version!==1)throw Error('version')
 const num=v=>Number.isSafeInteger(v)&&v>=0
 for(const k of ['bgm','se','reduce','tutorial','unlock']){if(typeof o[k]!=='boolean')throw Error(k);s[k]=o[k]}
 if(!Array.isArray(o.stats)||o.stats.length!==2||!Array.isArray(o.miss)||o.miss.length!==2)throw Error('schema')
 function map(m,valid=all){if(!m||typeof m!=='object'||Array.isArray(m))throw Error('map');if(!Object.entries(m).every(([k,v])=>valid.includes(k)&&num(v)))throw Error('entry');return {...m}}
 for(const k of ['seen','found'])s[k]=map(o[k])
 s.characters=map(o.characters,Array.from({length:12},(_,i)=>String(i)))
 for(let i=0;i<2;i++){
  s.miss[i]=map(o.miss?.[i])
  for(const k in s.stats[i]){if(!num(o.stats[i]?.[k]))throw Error('stats');s.stats[i][k]=o.stats[i][k]}
 }
 for(const [k,ids] of [['ends',[1,2,3,4]],['bag',[1,3,6]],['badges',Array.from({length:10},(_,i)=>i)]]){if(!Array.isArray(o[k])||new Set(o[k]).size!==o[k].length||o[k].some(v=>!ids.includes(v)))throw Error(k);s[k]=o[k]}
 return s
}
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export function start(s,h,random){
 let normal=-1
 if(!h&&random()<.8){
  if(!s.bag.length)s.bag=[1,3,6]
  normal=s.bag.splice(Math.floor(random()*s.bag.length),1)[0]
 }
 s.stats[+h].plays++;hit(s.characters,10)
 return {h:+h,normal,r:0,lives:h?1:3,used:[],right:0,random,limit:h?10:15}
}
export function hit(m,k){m[k]=(m[k]||0)+1}
export function question(s,u){
 let {r,h,used,random}=u
 if(r===u.normal)return 'NONE'
 let [lo,hi]=(h?hardRanges:ranges)[r],pool=[]
 for(let n=lo;n<=hi;n++){let id='AABACBAC'[r]+pad(n);if(!used.includes(id))pool.push(id)}
 let m=s.miss[h],urgent=pool.filter(x=>!s.found[x]&&m[x]>=5).sort((a,b)=>m[b]-m[a]||a.localeCompare(b))
 let weights=pool.flatMap(x=>Array(s.found[x]?1:s.seen[x]?4:5).fill(x))
 let id=urgent[0]||weights[Math.floor(random()*weights.length)]
 if(!id)throw Error('empty pool')
 for(const x of pool)if(!s.found[x])hit(m,x)
 m[id]=0;used.push(id);hit(s.seen,id);return id
}
export function answer(s,u,id,ok,sec){
 if(u.done||u.lock)return
 u.lock=true
 if(ok&&sec<u.limit){
  u.right++;if(id!=='NONE')hit(s.found,id)
  if(id==='C06')hit(s.characters,11)
  if(sec<=3)award(s,7)
 }else u.lives--
 if(!u.lives||u.r===7){
  const a=s.stats[u.h],p=u.right===8
  if(u.lives)a.wins++
  if(p){a.perfect++;if(!u.h)s.unlock=true}
  u.done=!u.lives?3:p?(Object.keys(s.found).length===36?4:2):1
  if(!s.ends.includes(u.done))s.ends.push(u.done)
 }
 badges(s)
}
function award(s,i){if(!s.badges.includes(i))s.badges.push(i)}
export function badges(s){
 const wins=s.stats[0].wins+s.stats[1].wins,n=Object.keys(s.found).length
 ;[s.stats.some(x=>x.plays),wins,s.stats.some(x=>x.perfect),wins>=10,Object.keys(s.characters).length===12,n>=18,n===36,false,s.found.C06,s.ends.length===4].forEach((v,i)=>{if(v)award(s,i)})
}
