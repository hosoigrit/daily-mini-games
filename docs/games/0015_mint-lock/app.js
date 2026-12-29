import {clues} from './data.js'
import {btn,pad,board} from './board.js'
import {initial,step,solved,rating,restore,defaults} from './engine.mjs'
const root=document.querySelector('main'), key='mintlock.v1'
const warn=()=>document.querySelector('aside').textContent='保存できません。この画面内で続行します'
let prefs=defaults(), memory=false
try{prefs=restore(localStorage.getItem(key))}catch{memory=true;warn()}
function mergeStars(raw){
 const other=restore(raw)
 prefs.stars=prefs.stars.map((v,i)=>Math.max(v,other.stars[i]))
}
window.addEventListener('storage',event=>{
 if(event.key===key){
  mergeStars(event.newValue)
  if(['home','list'].includes(page))draw(document.activeElement.dataset.id)
 }
})
function save(){
 if(!memory)try{mergeStars(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify(prefs))}catch{memory=true;warn()}
}
const music=new Audio('./ambient.mp3')
music.loop=true
let ctx
function sound(tap=false){
 if(!prefs.sound||document.hidden||!prefs.volume){music.pause();ctx?.suspend();return}
 music.volume=prefs.volume/200
 if(music.paused)music.play().catch(()=>{})
 if(!window.AudioContext)return
 ctx??=new AudioContext()
 ctx.resume()
 if(tap){
  const o=ctx.createOscillator(),g=ctx.createGain()
  o.frequency.value=620
  g.gain.value=prefs.volume/800
  g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.1)
  o.connect(g).connect(ctx.destination)
  o.start();o.stop(ctx.currentTime+.11)
 }
}
let page='home',n=1,chapter=0,s,h,frame,last,started=false
const total=()=>prefs.stars.reduce((a,b)=>a+b,0)
const next=()=>prefs.stars.indexOf(0)+1
const stars=x=>'<div class="stars">'+'★'.repeat(x)+'☆'.repeat(3-x)+'</div>'
const lock=open=>'<div class="lock '+(open?'open':'')+'"><i></i></div>'
const action=(id,text)=>btn(id,text,'wide mint')
const select=()=>btn('list','ステージ選択','wide')
const icon=path=>'<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24"><path d="'+path+'" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" fill="none"/></svg>'
const keyhole=icon('M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 14V17')
const bulb=icon('M9 17Q9 15 7 13A7 7 0 1 1 17 13Q15 15 15 17Z M10 21H14')
function view(){
 switch(page){
 case 'home':return lock(false)+'<h1>MINT LOCK</h1><b>秘密の解除盤</b><section>'+action('go',prefs.stars[0]?'つづきから':'はじめる')+select()+'</section>'+btn('mute',prefs.sound?'♫ 音あり':'× 消音')+btn('settings','⚙ 設定')
 case 'settings':return '<h2>設定</h2>'+btn('reduce','動き低減　'+(prefs.reduce?'ON':'OFF'))+'<p>音量 '+prefs.volume+'%</p>'+btn('less','−')+btn('more','＋')+action('home','戻る')
 case 'intro':return lock(false)+'<h3>すべてのボタンに、意味がある。</h3>'+action('first','STAGE 01 へ')
 case 'list':return '<header>'+btn('home','‹','',false,'タイトルへ')+'ステージ選択<span></span></header><nav>'+btn('prev','‹','',!chapter,'前の章')+'<div><small>CHAPTER '+pad(chapter+1)+'</small><br>'+['触れる','気づく','つなげる','ひらめく','解き放つ'][chapter]+'</div>'+btn('forward','›','',chapter===4,'次の章')+'</nav><div class="grid">'+[1,2,3,4].map(i=>{
 const j=chapter*4+i,x=prefs.stars[j-1],blocked=j>1&&!prefs.stars[j-2]
 return btn('stage:'+j,pad(j)+(x?stars(x):blocked?'<div class="tiny"></div>':'<div>◷</div>'),j===next()?'mint':'',blocked)
 }).join('')+'</div><p>'+[0,1,2,3,4].map(i=>chapter===i?'<span class=here>●</span>':'○').join('　')+'</p><b>⭐　'+total()+' / 60</b>'
 case 'hint':return '<b>STAGE '+pad(n)+'　ヒント</b>'+clues[n].slice(1,h+1).map(x=>'<p>'+x+'</p>').join('')+(h<3?action('show','ヒント '+(h+1)+' を見る（★'+rating(h+1)+'）'):'')+btn('back','盤面へ','wide')
 case 'game':return '<header>'+btn('list','‹','',false,'選択へ')+'STAGE '+pad(n)+btn('reset','↻','',!!s.play,'リセット')+'</header><h2>'+clues[n][0]+'</h2><article>'+board(n,s)+'</article>'+btn('unlock',keyhole+' 解除する','wide mint',!!s.play)+'<div role="alert"></div>'+btn('hint',bulb+' ヒント','hint',!!s.play)
 case 'win':return '<b>STAGE '+pad(n)+'</b>'+lock(true)+'<h1>'+(n===20?'すべての鍵が開きました':'ロック解除！')+'</h1>'+stars(rating(h))+(n===20?'<p>合計 '+total()+' / 60</p>'+action('home','タイトルへ'):action('next','次のステージ'))+select()
 }
}
function enter(i){n=i;chapter=Math.floor((n-1)/4);s=initial(n);h=0;page='game'}
function ring(){
 const el=document.querySelector('#ring')
 if(el){el.style.setProperty('--p',s.ms*0.072+'deg');el.firstChild.textContent=s.ms===5000?'完了':(Math.floor((s.ms||0)/10)/100).toFixed(2)+' 秒'}
}
function draw(focus){
 cancelAnimationFrame(frame)
 document.body.classList.toggle('reduce',prefs.reduce)
 root.innerHTML='<div>'+view()+'</div>'
 const target=[...root.querySelectorAll('button')].find(b=>b.dataset.id===focus&&!b.disabled)
 if(target)target.focus({preventScroll:true})
 else {root.focus({preventScroll:true});if(!focus)scrollTo(0,0)}
 last=performance.now()
 if(page==='game'){ring();schedule()}
}
function schedule(){
 if(!document.hidden&&(s.play||s.ms!=null&&s.ms<5000))frame=requestAnimationFrame(()=>{
  const history=s.history,play=s.play
  advance()
  if(history!==s.history||play&&!s.play)draw('play')
  else {ring();schedule()}
 })
}
function advance(){
 const now=performance.now()
 if(page==='game'&&(s.play||s.ms!=null))s=step(n,s,'tick',now-last)
 last=now
}
document.addEventListener('visibilitychange',()=>{
 cancelAnimationFrame(frame)
 if(document.hidden)advance()
 else {last=performance.now();if(page==='game')draw('resume')}
 if(started)sound()
})
root.onclick=e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 const id=b.dataset.id
 if(s?.play&&page==='game'&&id!=='list')return
 if(!document.hidden)advance()
 started=true
 const old=page
 switch(id){
 case 'home':case 'settings':case 'list':case 'hint':page=id;break
 case 'go':if(!prefs.stars[0])page='intro';else if(next())enter(next());else page='list';break
 case 'first':enter(1);break
 case 'forward':chapter++;break
 case 'prev':chapter--;break
 case 'next':enter(n+1);break
 case 'back':page='game';break
 case 'show':h++;break
 case 'mute':prefs.sound=!prefs.sound;save();break
 case 'reduce':prefs.reduce=!prefs.reduce;save();break
 case 'more':case 'less':prefs.volume=Math.max(0,Math.min(100,prefs.volume+(id==='more'?10:-10)));save();break
 case 'unlock':
  if(solved(n,s)){
   prefs.stars[n-1]=Math.max(prefs.stars[n-1],rating(h));save();page='win'
  }else{
   if(n===13&&s.ms!==null)s.ms=0
   root.querySelector('[role=alert]').textContent='まだ開きません'
   if(!prefs.reduce)root.querySelector('article').animate([{translate:'0'},{translate:'-6px'},{translate:'6px'},{translate:'0'}],220)
   sound(true);return
  }
  break
 default:if(id.startsWith('stage:'))enter(Number(id.split(':')[1]));else s=step(n,s,id)
 }
 draw(page===old?id:null)
 sound(true)
}
draw()
