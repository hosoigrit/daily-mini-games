export const rating=s=>s.mode!=='clear'?0:s.stars.length<3?1:s.shots<=s.level.par?3:2
export const total=p=>Object.values(p.stages).reduce((a,b)=>a+b.bestStars,0)
export function record(p,s){
 const id=s.level.id,r=p.stages[id],v=rating(s)
 if(v)p.stages[id]={cleared:true,bestStars:Math.max(v,r?.bestStars||0),bestShots:Math.min(s.shots,r?.bestShots??Infinity)}
}
