import {quad,topHit,plan,zones} from './layout.mjs'
import {key,all,start,question,answer,hit,badges,pad,decode,fresh,rng} from './engine.mjs'
import {cast,prompts,titles} from './data.mjs'
const app=document.querySelector('#app'),$=q=>app.querySelector(q),now=()=>performance.now(),btn=(v,k,cl='')=>'<button class="'+cl+'" data-k="'+k+'">'+v+'</button>',asset=k=>'assets/'+k+'.svg',pic=k=>'<img alt="" draggable=false src="'+asset(k)+'">',box=(x,y,w,h)=>'left:'+x/3.6+'%;top:'+y/6.4+'%;width:'+w/3.6+'%;height:'+h/6.4+'%;'
let s=fresh(),temp=false,u,id,stage,waiting=0,level=0,paused=false,training=false,elapsed=0,last=0,locked=false,tracks=[],targets=[],reduced,compare=0,origin=0,stamp=0,stopAt=0,gameMode=0,music,musicId,fx=[],pending=false,serial=0,notice=''
try{const raw=localStorage.getItem(key);if(raw!==null)s=decode(raw);else s.reduce=matchMedia('(prefers-reduced-motion:reduce)').matches}catch{temp=true}
function save(){if(!temp)try{localStorage.setItem(key,JSON.stringify(s))}catch{temp=true}warn()}
function warn(){if(temp&&!$('.warn'))app.insertAdjacentHTML('beforeend','<div class="warn">一時プレイ・保存停止中</div>')}
function sound(n){if(!s.se||document.hidden)return
 fx=fx.filter(x=>!x.ended);if(fx.length>=4)fx.shift().pause()
 let a=new Audio('audio/s'+n+'.mp3');fx.push(a);a.volume=.36;a.play().catch(()=>{})}
function bg(n){if(n!==musicId){music?.pause();musicId=n;music=new Audio('audio/b'+n+'.mp3');music.preload='none';music.loop=n<5;music.volume=.23}
 if(!navigator.userActivation?.hasBeenActive||!s.bgm||paused||document.hidden)music.pause();else music.play().catch(()=>{})}
function show(view,html){serial++;stage=view;tracks=[];targets=[];pending=false;locked=false;paused=false;stopAt=0;app.innerHTML=html;warn();origin=now()}
function panel(title,body,actions=''){return '<div class="panel"><h2>'+title+'</h2>'+body+'<div>'+actions+'</div></div>'}
function street(){return '<div class="bg street"></div>'}
function sprite(x,y,w,h,html,style='',cl=''){
 const o=document.createElement('div');o.className='sprite '+cl;o.style.cssText=box(x,y,w,h)+style;o.innerHTML=html;app.append(o);return o}
function move(o,f){tracks.push([o,f]);return o}
function person(k){let a=cast[k];return 'background-image:url(assets/'+a[1]+'.webp);background-position:'+a[2]*50+'% 0;'}
function guest(k,x,y,w,drift=true){
 let a=sprite(x-w/2,y,w,w,'',person(k))
 if(drift&&!s.reduce)move(a,t=>'translateY('+3*Math.sin(t*2+x)+'%)')
 return a}
function home(){
 training=false;show('home',street()+'<div class="title">深夜の<br>コンビニ<b>おばけのお客様</b></div>')
 ;[[10,178,267,77],[7,73,309,102],[4,275,314,103],[2,140,342,122],[0,215,359,112]].forEach(v=>guest(...v))
 for(let i=0;i<18;i++)guest((i*7+3)%10,i%6*69+6+Math.floor(i/6)*6,390+Math.floor(i/6)*90+(i%2)*11,119)
 app.insertAdjacentHTML('beforeend','<div class="foot start">'+btn('夜勤を始める','go')+'<div>'+btn('おばけ図鑑','cast')+btn('異変図鑑','book')+btn('設定','settings')+'</div><div>'+btn('実績','awards')+btn('遊び方','lesson')+(s.unlock?btn('裏夜勤','hard'):'')+'</div><a href="../../index.html">ゲーム一覧へ</a></div>');bg(1)}
const names=['新人アルバイト','初めての朝','優秀な店員','ベテラン店員','常連さんの友達','異変ハンター','名探偵','神速の店員','人間発見','伝説の夜勤店員'],desc=['笑うとレジの明かりまで暖かくなる。','買いたかったパンは今日も売り切れ。','何を買いに来たか忘れちゃった。','怒って見えるけど、本当は照れ屋。','落とし物を届ける優しい常連。','人間の足音がちょっと苦手。','夜になると眠たくなる。','ツナマヨをほおばるのが大好き。','お会計のたびに緊張する。','新商品が気になって仕方ない。','夜明けまでお店を守る案内役。','白い布を脱いだら、普通の人間でした。']
function menu(k,title,body){show(k,street()+panel(title,body,btn('タイトルへ','home')))}
function catalog(type,i=-1){
 let g=type==='cast',list=g?cast.map((_,i)=>i):all,map=g?s.characters:s.found,got=list.filter(k=>map[k]),name=k=>g?cast[k][0]:titles[k],icon=k=>g?'<div class="sprite" style="width:100%;aspect-ratio:1;'+person(k)+'"></div>':pic(k+'-odd')
 if(i>=0){let k=list[i],pos=got.indexOf(k);if(pos<0)return
 const link=step=>type+':'+list.indexOf(got[(pos+step+got.length)%got.length])
 menu('detail',name(k),(g?'<div style="width:45%;margin:auto">'+icon(k)+'</div>':icon(k))+'<p>'+(g?desc[k]:explain[k])+'</p><p>'+(g?'出会い':'発見')+'　'+map[k]+'回</p>'+btn('前',link(-1))+btn('一覧',type)+btn('次',link(1)))}else
 menu(type,g?'おばけ図鑑':'異変図鑑','<p>'+got.length+' / '+list.length+'　'+(got.length/list.length*100).toFixed(1)+'%</p><div class="grid">'+list.map((k,j)=>map[k]?btn(icon(k)+name(k),type+':'+j):'<button disabled>？<br>未発見</button>').join('')+'</div>')
}
function settings(){
 let b=['bgm','se','reduce'].map((k,i)=>btn(['BGM','効果音','動作軽減'][i]+' '+(s[k]?'オン':'オフ'),'toggle:'+k)).join('<br>')+'<p>動作軽減は次の問題から反映します。</p>'
 if(paused)$('.modal').innerHTML=panel('設定',b,btn('戻る','pause'))
 else menu('settings','設定',b+btn('記録の初期化','erase','cream')+'<br>')}
function lesson(){menu('intro','夜勤のしおり','<div class="sprite" style="width:32%;aspect-ratio:1;'+person(10)+'"></div><p>こんばんは。お客様はみんなおばけです。<br>いつもと違う場所をタップ。何もなければ「異常なし」。行列では気になる子を１体選んでね。</p><p>８問で朝６時。ミス３回で勤務終了。<br>それと……人間には気をつけて。</p>'+btn('練習する','practice')+btn('練習をとばす','normal','cream'))}
function normal(h){training=false;s.tutorial=true;save();gameMode=h;show('normal','<div class="bg"></div>');store('NONE',true);app.insertAdjacentHTML('beforeend','<div class="hud"><div class="line">02:00　'+(h?'裏夜勤':'通常夜勤')+'</div><div class="call">いつもの店内を覚えよう</div></div><div class="foot">'+btn(h?'１ライフ・10秒で開始':'確認した！ 勤務開始','begin')+btn('戻る','home')+'</div>')}
function begin(){u=start(s,gameMode,rng(Date.now()));badges(s);save();sound(2);prepare()}
function prepare(){u.lock=false;id=question(s,u);save();renderRound()}
const hints=['海苔の上に目と口があるよ。','パンが大きくなっている。','キャップが下向きだ。','飲料の列に小さなお客様。','三日月がふたつ。','レジから手が伸びた！','文字盤に数字がない。','棚からおにぎりが浮いた。','冷蔵庫にお客様がいる。','笑顔が消えてしまった。','窓から大きな目がのぞいていた。','看板が左右反転。','秒針が左に進んだ。','誰もいないのにかごが動いた。','影だけが床を歩いた。','レンズがこちらを見ていた。','窓に姿が映っていない。','床に人間の足跡が！','目が横に３つ。','大きな目が１つ。','口が上下に２つ。','頭が下を向いている。','体の向こうが透けている。','目を閉じて眠っている。','頭の上に王冠。','裾を見てみよう。','周りと逆に浮いた。','この子だけ目を閉じなかった。','頭の線が切れている。','影に手足がある。','映像にだけ顔がある。','中央の商品が消えた。','眠ったまま浮き上がった。','遅れて目を開けた。','裾から靴が見えていた。','縫い目と両手が見えていた。']
const explain=Object.fromEntries(all.map((k,i)=>[k,hints[i]]))
function area(o,correct=true,scale=1){targets.push({o,correct,scale});return o}
function store(code,baseline=false){
 const has=k=>code==='A'+pad(k)
 function tile(k,x,y,w,h,cl=''){
 const v=has(k),o=sprite(x,y,w,h,pic('A'+pad(k)+(v?'-odd':'-normal')),'',cl)
 if(v)area(o);return o}
 sprite(3,211,80,25,'ドリンク','transform:rotate(8deg)','label')
 sprite(154,233,44,22,'パン','','label')
 tile(5,34,159,64,50,'night')
 tile(11,103,152,48,43)
 tile(16,195,149,56,47)
 tile(12,219,198,71,44)
 tile(10,295,194,56,45)
 const clock=tile(7,264,92,94,75)
 let hour=baseline||training?2:2+Math.floor(u.r/2)
 let half=baseline||training?0:u.r%2
 let src=clock.querySelector('img')
 let cc=sprite(264,92,94,75,'<svg viewBox="0 0 140 108" width="100%" height="100%"><g stroke="#0b2138" stroke-width="4" stroke-linecap="round"><path d="M70 54V37" transform="rotate('+(30*hour+15*half)+' 70 54)"/><path d="M70 54V30" transform="rotate('+half*180+' 70 54)"/><path class="needle" d="M70 54V29" stroke="#ef6646" stroke-width="3"/></g></svg>')
 if(has(13))area(cc)
 tracks.push([cc,t=>{cc.querySelector('.needle').setAttribute('transform','rotate('+((has(13)?-1:1)*30*t)+' 70 54)');return ''}])
 tile(17,89,195,71,61)
 tile(4,7,248,73,48,'night')
 tile(3,30,296,41,43,'night')
 tile(9,12,341,59,59,'night')
 tile(2,149,300,56,62,'night')
 for(let i=0;i<9;i++){
 let v=i===4,o=sprite(204+i%3*49,249+Math.floor(i/3)*54,58,44,pic(v&&has(1)?'A01-odd':'A01-normal'))
 if(v&&has(1))area(o)
 if(v&&has(8))move(area(o),t=>'translateY('+(-23*(1-Math.cos(Math.PI*t/1.6)))+'%)')
 }
 tile(6,3,453,84,59)
 if(has(18))area(sprite(162,443,80,64,pic('A18-odd')))
 if(has(15))move(area(sprite(191,492,80,70,pic('shadow'))),t=>'translateX('+(45*(1-Math.cos(Math.PI*t/1.8)))+'%) skewX(-22deg) scaleY(.76)')
 let cart=sprite(83,445,94,77,pic('A14-normal'))
 if(has(14))move(area(cart),t=>'translateX('+(47*(1-Math.cos(Math.PI*t/1.8)))+'%)')
 const body=guest(2,114,259,91,false);if(has(17))area(body);guest(0,164,360,102,false);guest(1,274,393,102,false)
 if(!baseline&&!training)for(let k of [0,1,2])hit(s.characters,k)
}
function camera(){
 for(let j=0;j<2;j++){
  sprite(50,110+j*223,260,32,j?'防犯カメラ':'店内','', 'hint')
  const o=sprite(57,137+j*223,246,192,pic(id+(j?'-odd':'-normal')))
  // Bounds in the original 140 by 108 SVG, including the outline.
  const [left,top,right,bottom]=id==='C01'?[65,29,111,83]:[44,40,97,81]
  const scale=246/140
  const a=sprite(57+left*scale,137+j*223+(192-108*scale)/2+top*scale,(right-left)*scale,(bottom-top)*scale,'')
  if(j||id==='C02')area(a)
 }
}
function crowd(){
 const special=id==='C05'||id==='C06',motion=['B09','B10','C03','C04'].includes(id)
 let count=special?8:id==='B12'?12:u.r===2||id[0]==='C'?12:u.h&&app.clientWidth>=390?40:app.clientWidth<350?20:30
 const layout=plan(id,count,app.getBoundingClientRect().width,rng(173+u.r))
 if(!layout){menu('error','画面が小さすぎます','<p>縦向きか大きな画面で再開してください。</p>'+btn('同じ問題へ','reflow'));return false}
 count=layout.n
 let pick=special?6+Math.floor(u.random()*2):id==='B12'?10:Math.floor(u.random()*count)
 let chars=Array.from({length:10},(_,j)=>j).sort((a,b)=>(s.characters[a]||0)-(s.characters[b]||0))
 let ordinary=0
 sprite(0,140,360,429,'','background:linear-gradient(#143352b0,#7ea2ac)')
 for(let j=0;j<count;j++){
  const {front,x,y,h:w,w:ww}=layout.slots[j],selected=j===pick,z=id==='B12'&&j>=9
  let k=chars[ordinary%10],o
  if(!selected)ordinary++
  if(!motion&&id!=='B12'&&!selected&&!front&&j%3!==1){
   if(id==='B06'&&k===6)k=0
   if(id==='B08'&&k===7)k=2
   o=guest(k,x,y-w*.5,w,false);hit(s.characters,k)
  }else{
   let icon=motion?'B01-normal':selected?id+'-odd':z?'B12-normal':front?id+'-normal':'B01-normal'
   o=sprite(x-ww/2,y-w/2,ww,w,pic(icon))
   if(motion){
    let img=o.firstChild
    move(o,t=>{
     let shut=id==='C03'||id==='C04'&&t%5<(selected?3.5:2)||id==='B10'&&!selected&&Math.abs((t+1)%2.5-0)<.35
     let f=asset(shut?'B10-normal':'B01-normal')
     if(img.getAttribute('src')!==f)img.setAttribute('src',f)
     let d=id==='B09'?(selected?1:-1)*9*Math.sin(Math.PI*t/1.6):id==='C03'&&selected?9*Math.cos(Math.PI*t):0
     return 'translateY('+d/3.6+'cqw)'
    })
   }
  }
  area(o,selected);targets.at(-1).zones=zones(id,front||z)
 }
}
const still={A08:1.6,A13:1,A14:1.8,A15:1.8,B09:.8,B10:1.55,C03:1,C04:2.6}
function renderRound(){
 show('round','<div class="bg"></div>');pending=true
 let token=serial;elapsed=0;compare=0;reduced=s.reduce
 let st=id==='NONE'||id[0]==='A',cm=['C01','C02'].includes(id)
 if(st)store(id);else if(cm)camera();else if(crowd()===false)return
 if(!training){badges(s);save()}
 let msg=training?'練習　顔のあるおにぎりをタップ':prompts[id]||prompts.A01
 let foot=training?btn('練習を終了','normal'):st?btn('異常なし','none'):''
 if(reduced&&still[id])foot+=btn('前','pre','cream')+btn('後','post','cream')
 app.insertAdjacentHTML('beforeend','<div class="hud"><div class="line">'+pad(2+Math.floor(u.r/2))+':'+(u.r%2?'30':'00')+'<span>'+'♥'.repeat(u.lives)+'</span>'+btn('Ⅱ','pause')+'</div><div class="call">'+msg+'</div><div class="time"></div></div><div class="foot">'+foot+'</div>')
 bg(st?2:cm||id[0]==='C'?4:3)
 if(training)ring(targets[0].o)
 const imgs=[...app.querySelectorAll('img')];if(still[id]&&!st){let pre=new Image;pre.src=asset('B10-normal');imgs.push(pre)}
 Promise.all(imgs.map(v=>v.decode())).then(()=>{
 if(serial!==token)return
 waiting=training?0:1800;last=now();pending=false
 }).catch(()=>{if(serial===token)menu('error','素材を読み込めません','<p>勤務を中止しました。接続を確認してください。</p>')})
}
function rect(o){let a=app.getBoundingClientRect(),b=o.getBoundingClientRect();return [(b.left-a.left)*360/a.width,(b.top-a.top)*640/a.height,b.width*360/a.width,b.height*640/a.height]}
function ring(o){let [x,y,w,h]=rect(o);sprite(x,y,w,h,'','','spot')}
function drawTracks(n){
 for(let [o,f] of tracks)o.style.transform=f(stage==='round'?(reduced?(compare?still[id]||0:0):elapsed/1000):(n-origin)/1000)
}
function tick(){
 let n=now(),dt=n-last;last=n
 if(!paused&&!locked&&!pending){
 if(stage==='round'){
  if(waiting>0){$('.line span').textContent=waiting>60?'まもなく開始':'♥'.repeat(u.lives);let old=waiting;waiting=Math.max(0,waiting-dt);if(!waiting)$('.line span').textContent='♥'.repeat(u.lives);dt=Math.max(0,dt-old);if(reduced&&still[id])compare=waiting<900?1:0}
  if(!training)elapsed+=dt
  let time=$('.time');if(time)time.style.width=Math.max(0,100-elapsed/u.limit/10)+'%'
  if(!training&&elapsed>=u.limit*1000)judge(false,true)
  else if(!training&&elapsed>u.limit*1000-3000&&!u.warned){u.warned=true;sound(5)}
 }
 if(!locked)drawTracks(n)
 }
 if(stopAt&&n>=stopAt&&!paused)advance()
 requestAnimationFrame(tick)
}
function judge(ok,timeout=false){
 if(stage!=='round'||locked||paused||pending||waiting>0)return
 let sec=(elapsed+Math.max(0,now()-last))/1000
 if(sec>=u.limit&&!training){timeout=true;ok=false}
 locked=true;stamp=now()
 let newly=!s.found[id]&&id!=='NONE'&&ok&&!training,old=s.badges.length
 if(!training){let copy=structuredClone(s);answer(copy,u,id,ok,sec);s=copy;save()}
 sound(timeout?6:ok?3:4)
 if(newly||old<s.badges.length){let tag=serial;setTimeout(()=>{if(tag===serial)sound(old<s.badges.length?8:7)},410)}
 if(!training)targets.filter(v=>v.correct).forEach(v=>ring(v.o))
 $('.foot').remove()
 $('.line').textContent=training?'練習':'♥'.repeat(u.lives)||'勤務終了'
 $('.call').textContent=timeout?'時間切れ':ok?'正解！':'おしい！'
 app.insertAdjacentHTML('beforeend','<div class="result"><strong>'+(titles[id]||'異常なし')+'</strong>'+btn('次へ','advance')+'<small>'+(explain[id]||'いつも通りの店内でした。')+(newly?'　図鑑に登録！':'')+(old<s.badges.length?'　実績解除！':'')+'</small></div>')
 if(!training)stopAt=stamp+2800
}
function advance(){if(!locked||now()-stamp<300)return;stopAt=0;if(training)return normal(0)
 if(u.done)return ending()
 u.r++;u.warned=false;prepare()}
const endings=['お疲れさまでした','今月の優秀店員','あなたもこちら側','最後の秘密'],messages=['朝になったね。今日もありがとう。<br>また明日の夜、会おうね。','一度も見逃さなかったね！<br>記念に、このおにぎりをあげよう。','君も、すっかりこっち側だから。','どうして自分が人間だと思っていたの？<br>鏡には、白くて丸いおばけが映っていた。']
function ending(){let i=u.done;show('end','<div class="bg" style="background-image:url(assets/end0'+i+'.webp);background-size:cover"></div><div class="end">END '+pad(i)+'<h2>'+endings[i-1]+'</h2><p>'+messages[i-1]+'</p>'+btn('勤務結果','summary')+'</div>');bg(i===3?6:5);sound(i===3?9:i===2?12:11)}
function summary(){menu('summary','勤務結果','<p>'+(u.h?'裏夜勤':'通常夜勤')+'　正解 '+u.right+' / '+(u.r+1)+'</p><p>異変図鑑 '+Object.keys(s.found).length+' / 36<br>おばけ図鑑 '+Object.keys(s.characters).length+' / 12<br>結末 '+s.ends.length+' / 4</p><p>累計 '+s.stats[u.h].wins+' 回クリア</p>'+(s.unlock?'裏夜勤が選べます。<br>':'')+btn('もう一度','retry'))}
function pause(){
 if(stage!=='round'||locked)return
 if(!paused&&!pending&&!training){
  const at=now(),dt=Math.max(0,at-last)
  elapsed+=Math.max(0,dt-waiting);waiting=Math.max(0,waiting-dt);last=at
  if(elapsed>=u.limit*1000){judge(false,true);return}
 }
 if(!paused){paused=true;music?.pause();fx.forEach(a=>a.pause());app.insertAdjacentHTML('beforeend','<div class="modal"></div>')}
 $('.modal').innerHTML=panel('ひと休み','<p>第 '+(u.r+1)+' 問　／　全８問</p>'+btn('再開する','resume')+'<br>'+btn('設定','settings')+'<br>'+btn('勤務をやめる','quit','cream'))
}
function action(code){
 let [k,v]=code.split(':')
 if(locked&&k!=='advance')return
 if(stage==='home')bg(1)
 if(k!=='none'&&!paused)sound(1)
 switch(k){
 case 'reflow':return renderRound()
 case 'home':return home()
 case 'go':return s.tutorial?normal(0):lesson()
 case 'hard':if(s.unlock)normal(1);break
 case 'lesson':return lesson()
 case 'practice':training=true;u={limit:15,r:0,lives:3};id='A01';return renderRound()
 case 'normal':return normal(0)
 case 'retry':return normal(gameMode)
 case 'begin':return begin()
 case 'advance':return advance()
 case 'summary':return summary()
 case 'cast':case 'book':sound(10);return catalog(k,v===undefined?-1:+v)
 case 'awards':menu('awards','実績 '+s.badges.length+' / 10',names.map((name,i)=>'<p>'+(s.badges.includes(i)?'★ ':'☆ ')+name+'</p>').join(''));break
 case 'settings':return settings()
 case 'toggle':s[v]=!s[v];save();bg(musicId);return settings()
 case 'pause':return pause()
 case 'resume':$('.modal').remove();last=now();paused=false;bg(musicId);break
 case 'quit':$('.modal').innerHTML=panel('勤務を終了しますか？','<p>この勤務の続きは遊べません。</p>',btn('続ける','resume')+btn('終了','home'));break
 case 'erase':menu('ask','記録を消しますか？','<p>このゲームの図鑑・設定・実績を消去します。</p>'+btn('確認へ','confirm')+btn('戻る','settings'));break
 case 'confirm':menu('confirm','最後の確認','<p>消した記録は元に戻せません。</p>'+btn('記録を消去','reset')+btn('取り消す','settings'));break
 case 'reset':try{localStorage.removeItem(key);s=fresh();temp=false}catch{temp=true}home();break
 case 'pre':case 'post':if(!pending&&!paused&&!waiting&&stage==='round'&&reduced&&still[id]){
  compare=+(k==='post');drawTracks(now())
 }break
 case 'none':return judge(id==='NONE')
 }}
app.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(b){action(b.dataset.k);return}
 if(stage!=='round'||locked||pending||paused||waiting>0||e.target.closest('.hud,.foot,.modal,.warn'))return
 const bounds=app.getBoundingClientRect(),x=(e.clientX-bounds.left)*360/bounds.width,y=(e.clientY-bounds.top)*640/bounds.height
 const min=44*360/bounds.width
 const chosen=topHit(targets.map(v=>{
  const [l,t,w,h]=rect(v.o)
  const shape=v.zones?.tap||quad(0,0,1,1)
  const poly=shape.map(([a,b])=>[l+w/2+Math.sign(a-.5)*Math.max(min/2,w*Math.abs(a-.5)),t+h/2+Math.sign(b-.5)*Math.max(min/2,h*Math.abs(b-.5))])
  return {poly,ok:v.correct}
 }),x,y)
 if(chosen)judge(chosen.ok)
 else if(id==='NONE'||id.startsWith('A')||id==='C01'||id==='C02')judge(false)
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();music?.pause();fx.forEach(a=>a.pause())}else if(!paused)bg(musicId)})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&stage==='round')action(paused?'resume':'pause')})
home();tick()
