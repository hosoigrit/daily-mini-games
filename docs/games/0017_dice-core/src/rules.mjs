export function fullAttackBonus(floor){return floor===10?19:11}
export const version='bucket-1'
export function draw(r,k,n){
 if(!Number.isInteger(n)||n<1||n>2**32||!Number.isInteger(r[k]))throw Error('rng')
 const q=Math.floor(2**32/n)
 do r[k]=(Math.imul(r[k],1664525)+1013904223)>>>0
 while(r[k]>=n*q)
 return Math.floor(r[k]/q)
}
export function streams(seed){
 return Object.fromEntries(['dice','enemy','chip','event','effect'].map((k,i)=>[k,(seed+Math.imul(i,0x9e3779b9))>>>0]))
}
export function combo(d){
 const h=Array(7).fill(0)
 for(const x of d)h[x.v]++
 if(d.filter(x=>x.v===6&&!x.copy&&!x.rewrite).length>=3)return 'JACKPOT'
 if(h[1]>=3)return 'REVERSE'
 if(Math.max(...h)>=3)return 'TRIPLE'
 if(h.some((v,i)=>v&&h[i+1]&&h[i+2]))return 'STRAIGHT'
 return h.includes(2)?'PAIR':'NONE'
}
export const floors=[[0,1],[1,2,3],[5,4],[],[12],[6,7,8],[9,10],[],[11,10],[13]]
// Direct attack, hits, shield and optional status. One list per form.
export const foes=[
 ['BIT',15,[[4]]],['NODE',20,[[3,2]]],['WALL',24,[[0,1,6],[6]]],
 ['LEECH',22,[[7],[7,1,0,'drain']]],['SPARK',36,[[0],[16]]],
 ['SENTINEL',48,[[10],[0,1,8],[14]]],['GLITCH',42,[[10],[6,1,0,'lock']]],
 ['VIRUS',40,[[0,1,0,'poison'],[9]]],['MIRAGE',38,[[0,1,0,'half'],[11]]],
 ['PHANTOM',55,[[6,1,0,'seal'],[13]]],['REAPER',58,[[16],[0],[22]]],
 ['CHAOS',65,[[14],[6,2],[8,1,6]]],
 ['CERBERUS',98,[[12],[8]],[[5,3],[9]],[[10,1,5],[16]]],
 ['OMEGA',172,[[12],[18]],[[10,1,0,'lock'],[16]],[[8],[0],[24]]]
]
export function intent(s){
 const [name,max,...forms]=foes[s.enemy]
 const phase=(s.enemy===12?[67,34]:s.enemy===13?[70,35]:[]).filter(x=>s.ehp*100<max*x).length
 if(s.phase!==phase)s.cursor=0
 s.phase=phase
 let i=s.cursor++%forms[phase].length
 if(name==='CHAOS'){
  const p=draw(s.rng,'enemy',100)
  i=p<50?0:p<80?1:2
 }
 const [power,hits=1,shield=0,status='']=forms[phase][i]
 return {power:power+(power&&s.floor>=5?Math.floor((2*(s.turn-1)+(s.floor===10?5:s.floor===5?2:6))/hits):0),hits,shield,status}
}
