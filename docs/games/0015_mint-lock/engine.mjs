// Each edge has an action id. Timed edges receive only active elapsed time.
const bits=s=>s.l.join('')
const digits=s=>s.d.join('')
const switchGoal=pattern=>s=>bits(s)===pattern
const code=pattern=>s=>digits(s)===pattern
const pick=i=>s=>s.choice===i
export const stages=[
 null,
 [{l:[0,1,0]},switchGoal('111')],
 [{battery:0},s=>s.battery===50],
 [{water:0},s=>s.water===3],
 [{seq:'',play:0,history:''},s=>s.seq==='BCA'],
 [{d:[0,0,0,0]},code('0929')],
 [{d:[0,0]},code('32')],
 [{},pick(2)],
 [{l:[0,0,0,0]},switchGoal('1101')],
 [{l:[0,0,0,0]},switchGoal('1111')],
 [{l:[0,0,0,0]},switchGoal('0101')],
 [{v:[0,0]},s=>s.v[0]===4],
 [{v:[6,0,3]},s=>s.v.join('')==='333'],
 [{ms:null},s=>s.ms===5000],
 [{d:[0,0]},code('24')],
 [{hide:false},pick(1)],
 [{},pick(1)],
 [{l:[0,0,0,0],d:[0,0]},s=>bits(s)==='0110'&&digits(s)==='74'],
 [{l:[0,0,0,0,0]},switchGoal('10100')],
 [{d:[0,0,0,0]},code('8134')],
 [{water:0,battery:0,d:[0,0,0,0]},s=>s.water===6&&s.battery===70&&digits(s)==='6724']
]
export const initial=n=>structuredClone(stages[n][0])
export const solved=(n,s)=>stages[n][1](s)
export const rating=h=>Math.max(1,3-h)
export function step(n,state,id,dt=0){
 const s=structuredClone(state)
 const [a,k]=id.split(':')
 const i=Number(k)
 if(a==='reset')return initial(n)
 if(s.play){
   if(a==='tick'){
     s.play=Math.max(0,s.play-dt)
     s.history='BCA'.slice(0,1+Math.floor((2100-s.play)/700))
   }
   return s
 }
 switch(a){
 case 'lamp':
   s.l=s.l.map((x,j)=>x^Number(j===i||n===9&&Math.abs(i-j)===1||n===18&&j===(i+1)%5))
   break
 case 'up':case 'down':
   s.d[i]=(s.d[i]+10+(a==='up'?1:-1)*(n===14?-1:1))%10
   break
 case 'water':s.water=Math.min(8,Math.max(0,s.water+i));break
 case 'battery':s.battery=Math.min(100,Math.max(0,s.battery+i*10));break
 case 'choice':s.choice=i;break
 case 'hide':s.hide=!s.hide;break
 case 'letter':s.seq=(s.seq.length===3?'':s.seq)+k;break
 case 'play':return {...initial(4),play:2100,history:'B'}
 case 'fill':s.v[i]=[5,3][i];break
 case 'empty':s.v[i]=0;break
 case 'pour':{
   const j=(i+1)%s.v.length
   const amount=Math.min(s.v[i],n===12?1:[5,3][j]-s.v[j])
   s.v[i]-=amount
   s.v[j]+=amount
   break
 }
 case 'start':if(s.ms!==5000)s.ms=0;break
 case 'tick':if(s.ms!=null)s.ms=Math.min(5000,s.ms+dt)
 }
 return s
}
export const defaults=()=>({stars:Array(20).fill(0),sound:true,volume:40,reduce:false})
export function restore(raw){
 try{
  const x=JSON.parse(raw)
  if(Array.isArray(x.stars)&&x.stars.length===20&&x.stars.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=3&&(!v||!i||x.stars[i-1]))&&
    typeof x.sound==='boolean'&&typeof x.reduce==='boolean'&&Number.isInteger(x.volume)&&x.volume>=0&&x.volume<=100)return x
 }catch{}
 return defaults()
}
