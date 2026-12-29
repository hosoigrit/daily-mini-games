// Original two-voice Web Audio loops and gesture cues
const cues={tap:460,pull:290,launch:520,bounce:235,spring:360,star:1047,warp:730,fail:180,goal:784,win:1320}
const songs=[[76,79,83,81,0,74,78,81,79,0,71,74,76,72,0,67],[72,0,79,76,83,79,74,78,81,0,76,79,86,84,79,74]]
export function sound(settings){
 let ctx,i=0,job,track,voices=new Set()
 function note(f,d,g,type,end=f){
  if(!ctx||document.hidden)return
  const t=ctx.currentTime,o=ctx.createOscillator(),v=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(v).connect(ctx.destination);o.start();o.stop(t+d);voices.add(o);o.onended=()=>voices.delete(o)
 }
 function sync(game){
  clearInterval(job)
  for(const o of voices)o.stop()
  if(!ctx||document.hidden||!settings.bgm)return
  if(track!==game)i=0
  track=game
  job=setInterval(()=>{
   const n=songs[+game][i%16],hz=n=>440*2**((n-69)/12)
   if(n)note(hz(n),.32,.042,'sine')
   if(!(i%4))note(hz([48,50,45,43][i%16/4]),.65,.033,'triangle')
   i++
  },game?175:250)
 }
 return {sync,unlock(game){try{if(!ctx){ctx=new AudioContext();sync(game)}ctx.resume()}catch{}},play(e){
  let f=cues[e]
  if(settings.sfx&&f)note(f,e==='tap'?.09:.32,.065,'sine',f*(['bounce','fail'].includes(e)?.45:1.7))
 }}
}
