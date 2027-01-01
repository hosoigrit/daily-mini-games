const trackUrl=i=>'assets/sound/'+i+'.mp3'
let ctx,playing,mix,current=-1,started=false
const buffers=new Map()
export function audioOptions(){
 try{return JSON.parse(localStorage.getItem('dc17.audio'))||{music:35,sfx:52,motion:0,shake:true}}catch{return {music:35,sfx:52,motion:0,shake:true}}
}
export const levels=audioOptions()
function decode(n){
 if(!buffers.has(n)){
  const url=trackUrl(n)
  const data=url.startsWith('data:')?Promise.resolve(Uint8Array.from(atob(url.split(',')[1]),v=>v.charCodeAt(0)).buffer):fetch(url).then(r=>r.arrayBuffer())
  buffers.set(n,data.then(b=>ctx.decodeAudioData(b)))
 }
 return buffers.get(n)
}
export function unlock(){
 try{
  if(!ctx){
   ctx=new AudioContext()
   mix=ctx.createGain();mix.connect(ctx.destination)
   document.addEventListener('visibilitychange',()=>{if(document.hidden)ctx.suspend();else ctx.resume().catch(()=>{})})
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  if(!started){started=true;music(0)}
 }catch{}
}
export function music(n){
 if(!ctx)return
 mix.gain.setTargetAtTime(levels.music/100,ctx.currentTime,.05)
 if(n===current)return
 current=n
 if(playing){playing.stop();playing=null}
 decode(n).then(buf=>{
  if(current!==n||playing)return
  playing=ctx.createBufferSource();playing.buffer=buf;playing.loop=true;playing.connect(mix);playing.start()
 }).catch(()=>{})
}
export function sound(n){
 if(!ctx||!levels.sfx)return
 decode(5).then(buf=>{
  const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime
  source.buffer=buf;source.connect(gain);gain.connect(ctx.destination)
  const d=n===0?.22:.89
  gain.gain.value=levels.sfx/100
  gain.gain.setValueAtTime(gain.gain.value,t+d*.6)
  gain.gain.linearRampToValueAtTime(0,t+d)
  source.start(t,n,d)
 }).catch(()=>{})
}
