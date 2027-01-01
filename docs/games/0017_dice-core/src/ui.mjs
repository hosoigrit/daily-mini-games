import {frame,emblem} from './art.mjs'
import {levels,unlock,sound,music} from './sound.mjs'
import {start,step,preview} from './game.mjs'
import {fullAttackBonus,foes} from './rules.mjs'
import chips from './chips.mjs'
import {training,coach} from './training.mjs'
import {script} from './script.mjs'
import {open as connect,load,save} from './storage.mjs'
let sceneKey=0,sceneLog=[],scenePage=0,settingsReturn='home',logReturn='talk',endingArt=8
const artTile=(id,i,cls='')=>frame(image(id),id,i,cls)
const foeTile=(id,phase=0)=>artTile(13,id<12?id:id===12?12+phase:15+phase,'foe')
function actorArt(name){
 if(name==='OMEGA')return '<div class="omegaCast" role="img" aria-label="OMEGA">'+artTile(13,17,'machine')+'</div>'
 if(!name.startsWith('ルナ'))return ''
 // Coordinates follow Luna's original illustration. Keep the hand and the floating die.
 return `<svg class="lunaCast" viewBox="0 0 468 675" preserveAspectRatio="xMidYMax meet" role="img" aria-label="ルナ">
 <defs><clipPath id="lunaShape"><path d="M231 32 C186 13 125 92 109 172 Q86 194 70 224 Q15 220 21 274 Q21 235 70 232 Q57 253 77 279 Q65 250 95 238 Q60 297 110 301 Q90 283 106 252 Q122 288 152 299 L116 300 Q89 291 79 352 L65 362 L65 400 L82 410 L82 419 C62 419 34 398 16 404 Q4 410 26 417 L54 448 Q44 468 70 470 L28 521 L49 555 L35 579 L33 615 L13 676 L96 631 Q156 581 157 555 L181 570 L157 606 L145 613 L97 676 H399 L347 613 L349 590 L375 611 L418 609 L445 664 L420 586 L449 550 L413 440 L412 370 Q412 346 385 345 L344 335 L380 304 L328 285 Q378 265 360 202 Q394 266 366 282 Q404 260 354 172 Q358 107 292 52 Q259 24 231 32 Z M290 235 L289 270 L326 281 Q348 261 347 224 Q333 279 294 270 Z M131 271 Q112 265 116 236 L135 223 L158 254 Z " clip-rule="evenodd"/></clipPath></defs>
 <image href="${image(6)}" width="468" height="841" preserveAspectRatio="none" clip-path="url(#lunaShape)"/></svg>`
}
function stageArt(id,index,name,cls=''){
 return '<div class="scene '+cls+'">'+artTile(id,index,'backdrop')+actorArt(name)+'</div>'
}
function sceneArt(name){
 const index=sceneKey>=20?endingArt:([1,0,1,1,2,5,3,3,4,5,6,7,7,0,1][sceneKey]??1)
 return stageArt(15,index,name)
}
function effects(a,r){
 const next=state()
 if(!next)return
 const strike=a.type==='execute',skill=a.type==='skill'
 const loss=next.mode==='lost',gain=next.mode==='offer'||next.mode==='won'
 const index=loss?7:gain?6:skill?5:a.type==='reroll'?1:strike?2:a.type==='place'?[0,3,4,0][a.slot]??0:0
 sound(index)
 const arenaEl=app.querySelector?.('.arena')
 if(!arenaEl||levels.motion===2)return
 if(strike||a.type==='reroll')app.querySelector('.battle').classList.add('pulse')
 if(!strike&&!skill)return
 if(levels.shake)arenaEl.classList.add('hit')
 const glow=skill?'#b892ff':'#ff8699'
 const result=skill?r.skill:'−'+next.last.dealt+'　被弾 '+next.last.taken
 const rays=levels.motion===0?Array.from({length:skill?30:12},(_,i)=>'<i class="spark" style="--glow:'+glow+';--dir:'+i*137+'deg"></i>').join(''):''
 arenaEl.insertAdjacentHTML('beforeend','<div class="fx">'+result+'</div>'+rays)
}
function musicScene(){
 if(screen==='talk')return sceneKey>=20?4:3
 if(['result','ending','branch'].includes(screen))return 4
 if(['play','pause'].includes(screen))return state()?.enemy>=12?2:1
 if(['log','settings'].includes(screen))return null
 return 0
}
function clock(t){return pad(Math.floor(t/60000))+':'+pad(Math.floor(t/1000)%60)}
let timeMark=0,unsaved=0
function tickTime(){
 const now=Date.now()
 if(timeMark)unsaved+=Math.max(0,now-timeMark)
 timeMark=screen==='play'&&!practice&&!document.hidden?now:0
}
document.addEventListener?.('visibilitychange',tickTime)
const app=document.querySelector('main')
const image=n=>'assets/'+n+'.webp'
const crop=(n,box)=>`<svg viewBox="${box}" aria-hidden="true"><image href="${image(n)}" width="${dims[n][0]}" height="${dims[n][1]}"/></svg>`
const dims=[0,[963,1632],[910,1729],[910,1728],[910,1728],[961,1637],[936,1681],[941,1672],[937,1679],[936,1681],[936,1681],[941,1672]]
const paths=['M3 3l5 1 13 14-3 3L4 8zM21 3l-5 1-5 6m-1 4-6 7-2-3 6-6m6 6 5-5M5 13l6 6','M12 2l9 4q0 12-9 16Q3 18 3 6z','M12 21C-8 8 6-2 12 7 18-2 32 8 12 21Z','M14 2L4 14h7l-1 8 10-12h-7z','M12 1L22 7v10l-10 6-10-6V7zM2 7h20L12 23zM2 17L12 1l10 16','M4 6a10 10 0 0 1 17 6M4 2v5h5M20 18a10 10 0 0 1-17-6m17 10v-5h-5']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>`
const btn=(id,title,c='',disabled=false)=>`<button data-c="${id}" class="${c}" ${disabled?'disabled':''}>${title}</button>`
const brand=`<div class="brand">${icon(4)} DICE CORE</div>`
const pad=n=>String(n).padStart(2,'0')
const head=(title='',action='home',name='戻る')=>`<header>${brand}<span>${title}</span>${btn(action,name)}</header>`
const stack=(body,c='')=>`<section class="stack ${c}">${body}</section>`
const luna=`<img class="avatar" alt="ルナ" src="${image(6)}">`
const moves=['攻撃','防御','回復','充電'],colors=['#ff8a9b','#70e5ff','#68f0c1','#c593ff']
const skills=['BURST','AEGIS','REWRITE'],skillText=['防御を貫いて35ダメージ','直接攻撃を無効化して反射','全出目を6に変更。このターンの充電上限は11']
const titles=['解放','調和','最後のダイス']
let db,snapshot,screen='home',practice=null,selected=null,picks=[],reroll=false,chosen=null,tip='',busy=false,dialog=[],after,auto=false,timer,tab=0,drag=null
const state=()=>practice?.run||snapshot?.run
let local=false, restoreRevision=null
function pref(k,value){
 try{if(value!==undefined)localStorage.setItem('dc17r1.'+k,JSON.stringify(value))
 return JSON.parse(localStorage.getItem('dc17r1.'+k))}catch{return null}
}
let records=pref('records')||{memory:[],ends:[],read:[],archive:[],skip:false}
function remember(){if(!local)pref('records',records)}
function reset(){tip='';selected=chosen=null;reroll=false;picks=[]}
function go(dest){tickTime();screen=dest;timeMark=0;tickTime();reset();app.scrollTop=0;render()}
function story(lines,callback,key=''){
 if(key&&key<20){
  if(!records.archive.includes(key))records.archive.push(key)
  remember()
  if(records.skip&&records.read.includes(key))return callback()
 }
 sceneKey=key%100;scenePage=0;sceneLog=lines.slice();dialog=lines.slice();auto=false
 if(key>2&&key<13&&!local)pref('page',{rev:snapshot?.revision,key,page:0})
 after=done=>{
  if(key>2&&key<13&&!local)pref('page',null)
  if(key>100&&done&&!records.read.includes(key-100)){records.read.push(key-100);remember()}
  if(key&&key<20&&done&&!records.read.includes(key)){records.read.push(key);remember()}
  callback()
 }
 go('talk')
}
function narrate(ids,callback){
 if(!ids.length)return callback()
 const [id,...rest]=ids
 story(script.stories[id-1],()=>narrate(rest,callback),id)
}
function beginPractice(replay){
 practice={...training(),replay}
 go('play')
}
function finishPractice(){
 const replay=practice.replay
 practice=null;pref('trained',true)
 go(replay?'home':'skills')
}
function route(before){
 const r=state(),mem=records.memory
 function unlock(id){if(!mem.includes(id))mem.push(id)}
 if(r.mode==='won'){
  unlock(5);remember()
  return narrate([12],()=>go('ending'))
 }
 if(r.mode==='lost')return go('result')
 if(before!==r.floor){
  if(r.floor===1)unlock(1)
  if(r.floor===4){unlock(2);if(mem.includes(6))unlock(7)}
  if(r.floor===6)unlock(3)
  if(r.floor===8){unlock(4);if(mem.includes(6))unlock(8)}
  if(r.floor===10)unlock(5)
  remember()
  return narrate([[],[3],[],[4],[5],[6],[7,8],[],[9],[10],[11]][r.floor],()=>go('play'))
 }
 go('play')
}
async function send(a){
 if(busy)return
 const r=state()
 if(practice){
  const n=coach(practice,a)
  if(n===practice){tip='光っている場所を選んでください';return render()}
  practice={...n,replay:practice.replay}
  reset();render();effects(a,r);return
 }
 busy=true
 try{
  a.rev=r?.rev;tickTime();a.elapsed=a.type==='start'?0:unsaved
  if(local){
   const run=a.run||step(r,a)
   const m=snapshot?.meta||{book:[],enemies:[]}
   snapshot={run,meta:{book:[...new Set([...m.book,...run.chips])],enemies:[...new Set([...m.enemies,run.enemy])]}}
  }else snapshot=await save(db,snapshot?.revision||0,a)
  unsaved=0;route(a.type==='start'?0:r.floor);effects(a,r)
 }catch(e){tip=e.message;screen='error';render()}
 finally{busy=false}
}
function home(){
 const r=snapshot?.run
 const active=r&&r.mode!=='lost'&&!(r.mode==='won'&&(local?records.complete===records.run:r.settled))
 return stack(`<div class="logo">${btn("settings","設定")}${icon(4)}</div><h1>DICE CORE</h1><div>運命は、振ったあとに決まる。</div>
 <svg class="hero" viewBox="0 337 963 699" style="aspect-ratio:963/699;flex:none;height:auto;max-height:39dvh"><image width="963" height="1632" href="${image(1)}"/></svg>
 ${btn('new','ゲーム開始','primary')}${btn('resume','続きから','',!active)}
 <div class="row equal">${btn('practice','操作練習')}${btn('archive','図鑑・回想')}</div>
 <div class="sub">${local?'一時プレイ · 終了時に進行を破棄':'自動保存 · このブラウザのみ'}　/　#0017</div>`,'center title')
}
function die(d,n){
 const patterns=['','5','37','357','1379','13579','134679']
 const lit=reroll?picks.includes(d.id):selected===d.id
 const aim=({3:0,5:1,6:2,8:2})[n]===d.id&&selected===null&&(!reroll||!picks.length)
 const pips=[...patterns[d.v]].map(z=>`<i class="pip" style="grid-area:${Math.ceil(z/3)}/${(z-1)%3+1}"></i>`).join('')
 return `<button class="die ${lit||aim?'lit':''}" aria-label="ダイス${d.id+1} 出目${d.v} ${moves[d.slot]||'未配置'}" data-c="d${d.id}">${pips}${d.locked?'<sup>固定</sup>':''}${d.slot===null?'':`<label style="--t:${colors[d.slot]}">${moves[d.slot]}</label>`}</button>`
}
function arena(r,n){
 const [name,max]=foes[r.enemy],boss=r.enemy>=12
 const {power,hits,shield,status}=r.intent
 const effects={drain:'吸収',half:'半減',poison:'毒 2×2',lock:'固定',seal:'封印'}
 const art=foeTile(r.enemy,r.phase)
 const phase=boss?'PHASE '+(r.phase+1):'TURN '+pad(r.turn)
 return `<div class="plate arena"><div class="edge left">${name}<br><em>${phase}</em></div>
 <div class="dial" style="--pct:${r.ehp/max*100}%;--hue:${boss?'#ff5076':'#ac7bff'}">${art}<b>${r.ehp} / ${max} <small>HP</small></b></div>
 <div class="edge right">${icon(0)}<br>次の攻撃<strong>${power}${hits>1?'×'+hits:''}</strong>${shield?'盾 '+shield:effects[status]||''}</div></div>`
}
function battle(r,n){
 const [p,q]=preview(r),ready=r.dice.every(d=>d.slot!==null)
 const can=r.energy===12&&!r.used&&!r.sealed
 const guide=({3:0,5:1,6:2})[n]??(n===9&&selected!==null?[3,3,1][selected]:null)
 const msg=tip|| (n===8?(reroll?'1を選び、確定を押してください。':'振り直しボタンを押してください。'):n===9?'2と3を充電、4を防御に置いて実行。':script.tutorial[n-1])
 const stat=(v,max,color,label)=>`<span class="row"><span style="color:${color}">${label}</span>${v} / ${max}</span><div class="bar" style="color:${color}"><i style="width:${100*v/max}%"></i></div>`
 const info=n?`<div class="plate coach">${luna}<span>${msg}</span>${[1,2,4].includes(n)?btn('next','次へ'):''}</div>`:`<div class="info">${tip||(reroll?'振り直すダイスを選択 → 確定':selected!==null?'配置先を選択 ・ 同じダイスで解除':r.dice.every(d=>d.slot===0)?'全攻撃＋'+fullAttackBonus(r.floor)+' '+(p.kind==='NONE'?'':p.kind):p.kind!=='NONE'?'<em>'+p.kind+'</em>':'ダイスを選んで配置')}<br>与 ${p.dealt}${q.dealt!==p.dealt?'〜'+q.dealt:''}　盾 ${p.def}　回 ${p.recovered}　被 ${p.taken}${q.taken!==p.taken?' / '+q.taken:''}　HP→${p.hp}${q.hp!==p.hp?'〜'+q.hp:''}</div>`
 const dice=r.dice.map(d=>die(d,n)).join('')
 const rollBtn=btn('roll',reroll?(picks.length?'確定':'取消'):icon(5)+'<br>振り直し ×'+r.rerolls,'reroll '+(n===8?'lit':''),!r.rerolls||r.dice.every(d=>d.locked)||!!n&&n!==8)
 const actions=moves.map((name,i)=>{
  let sum=r.dice.filter(d=>d.slot===i).reduce((x,d)=>x+(d.v===1&&r.chips.includes(21)?7:d.v),0)
  return `<button data-c="a${i}" style="--t:${colors[i]}" class="${guide===i?'lit':''}">${icon(i)}<b>${name}</b><small>×${(i<2?2:1)+Number(r.chips.includes([1,10,17,26][i]))}</small><span>${sum||''}</span></button>`
 }).join('')
 return `<section class="battle">${n?head(pad(n)+' / 12','skip','スキップ'):head('FLOOR '+pad(r.floor)+' / 10','pause','Ⅱ')}
 ${arena(r,n)}
 <div class="plate stats row"><div>${stat(r.hp,r.max,colors[2],'♥ HP')}</div>${btn('skill',stat(r.energy,12,colors[3],r.sealed?'封印':r.skill),can?'lit':'')}</div>
 ${info}<div class="dice">${dice}${r.dice.length===5?'':rollBtn}</div>
 <div class="actions">${actions}</div>
 <div class="row equal">${r.dice.length===5?rollBtn:''}${r.chips.includes(23)&&!r.copied&&r.dice.length<5?btn('copy','複製'):''}${btn('execute','ターン実行','primary go',!ready||!!n&&![7,9].includes(n))}</div></section>`
}
function chipCard(n,i){
 const [,label,desc]=chips[n-1]
 const rank=label.at(-1)
 const art=emblem(n)
 return btn('c'+i,art+`<div><span class="tag">${rank}　${chosen===i?'✓ 選択中':''}</span><b>${label.slice(0,-2)}</b><small>${desc}</small></div>`,'card '+(chosen===i?'lit':''))
}
function play(){
 const r=state(),n=practice?.stage
 if(n===12)return stack(head('12 / 12','skip','スキップ')+stageArt(15,1,'ルナ')+'<h2>接続完了</h2>'+script.tutorial[11]+btn('skip',practice.replay?'タイトルへ':'本編へ','primary'),'center')
 if(r.mode==='offer')return stack((n?head('11 / 12','skip','スキップ'):head('FLOOR '+pad(r.floor),'pause','Ⅱ'))+'<h2>強化チップ選択</h2>'+(n?script.tutorial[10]:'1つ選んでください')+r.options.map(chipCard).join('')+btn('equip','このチップを装備','primary',chosen===null))
 if(r.mode==='event'){
  const [title,line,a,b]=script.events[r.event-1]
  const blockA=[1,3,6].includes(r.event)&&r.hp===r.max||r.event===2&&r.hp<=5||r.event===4&&!r.chips.some(x=>![15,18,19].includes(x))
  const blockB=[2,3,7].includes(r.event)&&r.energy===12||[4,5].includes(r.event)&&r.hp===r.max
  const list=r.chips.filter(x=>![15,18,19].includes(x))
  return stack(head('FLOOR '+pad(r.floor),'pause','Ⅱ')+'<h2>'+title.slice(5)+'</h2>'+stageArt(14,r.event-1,'ルナ','eventpic')+'<div class="row"><b>ルナ</b>　'+line+'</div>'+btn('event0',a,'',blockA)+btn('event1',b,'',blockB)+(blockA&&blockB?btn('pass','先へ進む'):''))
 }
 return battle(r,n)
}
function render(){
 clearTimeout(timer)
 const r=state(),m=snapshot?.meta
 let html=''
 switch(screen){
 case 'home':html=home();break
 case 'settings':{
  const slider=(name,k)=>'<label class="plate pad range">'+name+'<input type="range" min="0" max="100" data-level="'+k+'" value="'+levels[k]+'"></label>'
  html=stack(head('','settingBack')+'<h2>設定</h2>'+slider('BGM','music')+slider('効果音','sfx')+btn('motion','演出　'+['標準','軽量','動き軽減'][levels.motion])+btn('shake','画面振動　'+(levels.shake?'ON':'OFF'))+btn('read','既読スキップ　'+(records.skip?'ON':'OFF'))+btn('stats','戦績を見る'))
  break}
 case 'stats':{
  const fields=[['挑戦回数',m?.attempts],['クリア数',m?.wins],['クリア率',Math.round(100*(m?.wins||0)/(m?.attempts||1))+'%'],['最高到達階層',m?.highest],['累計撃破',m?.kills],['最大ダメージ',m?.maxHit],['最少ターン',m?.bestTurns||'—'],['最短クリア',m?.bestMs?clock(m.bestMs):'—'],...skills.map(k=>[k+' 勝利',m?.bySkill?.[k]])]
  html=stack(head('','settings')+'<h2>戦績</h2>'+fields.map(([k,v])=>'<div class="plate row pad">'+k+'<em>'+(v??0)+'</em></div>').join(''));break}
 case 'log':html=stack(head('','closeLog')+'<h2>会話ログ</h2>'+sceneLog.slice(0,scenePage+1).map(l=>'<p class="plate pad log">'+l+'</p>').join(''));break
 case 'play':html=play();break
 case 'talk':{
  const line=dialog[0],name=line.startsWith('Ω')?'OMEGA':line.startsWith('地')?'2189 / LOG':'ルナ　/　LUNA'
  html=stack(head('STORY','fast','スキップ')+`${sceneArt(name)}<div class="plate pad dialog"><h3>${name}</h3><p>${line.replace(/^[Ω地]?「|^ルナ「|」$/g,'')}</p></div>`+'<div class="row equal">'+btn('log','ログ')+btn('auto',auto?'停止':'オート')+btn('more','次へ ›','primary')+'</div>')
  if(auto)timer=setTimeout(()=>click('more'),Math.max(2200,line.length*120))
  break}
 case 'skills':html=stack(head()+'<h2>必殺技を選択</h2><p>充電が12になったら、戦闘中に発動できます。</p>'+skills.map((s,i)=>btn('s'+i,emblem(31+i)+'<div><b>'+s+'</b><small>'+skillText[i]+'</small></div>','card')).join(''));break
 case 'pause':html=stack(head('','back','再開')+'<h2>戦闘のヒント</h2><div class="plate pad">すべて攻撃に置くと基本ダメージが増えます。<br>1〜9階 ＋11　10階 ＋19<br>5階から敵の直接攻撃が強化され、長期戦ほど不利になります。次の攻撃を見て防御を決めましょう。</div><h2>装備チップ</h2>'+r.chips.map(n=>'<div class="plate pad">'+chips[n-1][1]+'<br>'+chips[n-1][2]+'</div>').join('')+btn('settings','設定')+btn('back','戻る','primary')+btn('home','タイトルへ'));break
 case 'exchange':html=stack(head('','back','取消')+'<h2>手放すチップ</h2>'+r.chips.filter(x=>![15,18,19].includes(x)).map(n=>btn('x'+n,chips[n-1][1])).join(''));break
 case 'ending':html=stack(stageArt(15,7,'ルナ')+'<h2>未来を選んでください</h2>'+['破壊する','共存する','真実を選ぶ'].map((s,i)=>btn('e'+i,s,'primary',records.memory.length<[0,6,8][i])).join(''),'center');break
 case 'branch':html=stack(stageArt(15,10,'ルナ')+'<h2>最後のダイス</h2>'+btn('sea','海へ','primary')+btn('station','駅に残る'),'center');break
 case 'result':{
  const win=r.mode==='won'
  html=stack('<h1>'+(win?'ALL CLEAR':'GAME OVER')+'</h1><h2>'+(win?titles[records.last]:'強制切断')+'</h2>'+crop(win?5:10,win?'179 269 596 582':'100 290 742 492').replace('<svg','<svg class="hero"')+`<div class="plate pad">${clock(r.elapsedMs||0)}　到達 ${r.floor} / 10　 戦闘 ${r.turns} ターン<br>撃破 ${r.kills}　獲得チップ ${r.history.length}</div>`+(win?'':'まだ、別の道があります。')+btn('retry','再挑戦','primary')+btn('home','タイトルへ'),'center');break}
 case 'archive':{
  let list=tab===0?foes.map(([s,h],i)=>m?.enemies.includes(i)?s+'　HP '+h:'???'):tab===1?chips.map(([,s,d],i)=>m?.book.includes(i+1)?s+'　'+d:'???'):script.memory.map((s,i)=>records.memory.includes(i+1)?s:'???').concat(titles.map((s,i)=>records.ends.includes(i)?'END 0'+(i+1)+'　'+s:'???'))
  html=stack(head()+'<h2>図鑑・回想　'+((m?.book.length||0)+(m?.enemies.length||0)+records.memory.length+records.ends.length)+' / 55</h2><div class="row equal">'+['敵','チップ','回想'].map((s,i)=>btn('tab'+i,s,tab===i?'lit':'')).join('')+'</div>'+btn('read','既読スキップ　'+(records.skip?'ON':'OFF'))+list.map((s,i)=>'<div class="plate shelf">'+(s==='???'?'':tab===0?foeTile(i):tab===1?emblem(i+1):artTile(15,i))+'<em>'+pad(i+1)+'</em>　'+s+'</div>').join('')+(tab===2?records.archive.map(i=>btn('story'+i,'▶　STORY '+pad(i))).join('')+records.ends.map(i=>btn('recap'+i,'▶　'+titles[i])).join(''):''))
  break}
 case 'confirm':html=stack('<h2>中断データを上書きしますか？</h2><p>必殺技を選ぶと前の周回が終了します。</p>'+btn('home','キャンセル')+btn('accept','新しく始める','primary'),'center');break
 case 'error':html=stack('<h2>保存を確認できません</h2><p>既存のデータは削除しません。</p>'+(restoreRevision===null?'':btn('restore','直前の保存に戻す'))+btn('reload','再読み込み')+btn('temp','保存なしで試す'),'center');break
 }
 app.innerHTML=html
 app.setAttribute?.('data-motion',levels.motion)
 const track=musicScene();if(track!==null)music(track)
}
async function end(id){
 if(!local){
  busy=true
  try{snapshot=await save(db,snapshot.revision,{type:'finish',id})}
  catch{go('error');return}
  finally{busy=false}
 }

 records.last=id
 if(!records.ends.includes(id))records.ends.push(id)
 if(!records.memory.includes(6))records.memory.push(6)
 records.complete=records.run;remember()
 endingArt=8+id;story(script.endings[id].slice(0,id===2?3:undefined),()=>go(id===2?'branch':'result'),20+id)
}
function intro(){
 narrate([1,2],()=>pref('trained')?go('skills'):beginPractice(false))
}
function click(id){
 if(busy||!id)return
 if(id==='settings'){if(screen!=='stats')settingsReturn=screen;return go('settings')}
 if(id==='settingBack')return go(settingsReturn)
 if(id==='stats')return go('stats')
 if(id==='log'){auto=false;return go('log')}
 if(id==='closeLog')return go('talk')
 if(id==='motion'||id==='shake'){
  levels[id]=id==='motion'?(levels.motion+1)%3:!levels.shake
  pref('audio',levels);return render()
 }
 const r=state()
 if(id==='temp'){records={memory:[],ends:[],read:[],archive:[],skip:false};local=true;db=null;snapshot=null;go('home');return}
 if(id==='restore'){
  busy=true
  save(db,restoreRevision,{type:'restore'}).then(x=>{snapshot=x;syncBook();restoreRevision=null;go('home')}).catch(()=>location.reload()).finally(()=>busy=false)
  return
 }
 if(id==='reload')return location.reload()
 if(id==='home'||id==='archive'||id==='pause')return go(id)
 if(id==='new')return snapshot&&r.mode!=='lost'&&!(r.mode==='won'&&(local?records.run===records.complete:r.settled))?go('confirm'):intro()
 if(id==='accept')return intro()
 if(id==='resume'){
  const mark=local?null:pref('page')
  if(mark&&mark.rev===snapshot.revision&&mark.key>=3&&mark.key<=12&&script.stories[mark.key-1]?.[mark.page]){
   const key=mark.key
   narrate(key===7?[7,8]:[key],()=>go(key===12?'ending':'play'))
   if(screen==='talk'&&sceneKey===key){scenePage=mark.page;dialog=sceneLog.slice(scenePage);pref('page',mark);render()}
   return
  }
  return route(r.floor)
 }
 if(id==='practice')return beginPractice(true)
 if(id==='skip')return finishPractice()
 if(id==='next')return send({type:'next'})
 if(id==='fast')return after(false)
 if(id==='auto'){auto=!auto;return render()}
 if(id==='more'){scenePage++;dialog.shift();if(dialog.length&&!local&&snapshot&&sceneKey>2&&sceneKey<13&&screen==='talk'&&pref('page')?.key===sceneKey)pref('page',{rev:snapshot.revision,key:sceneKey,page:scenePage});return dialog.length?render():after(true)}
 if(id==='back')return go('play')
 if(id==='retry')return story([records.memory.length===8?'「記録は揃いました。今日はどの未来を試しますか？」':r.mode==='lost'?'「おかえりなさい。今度は私が、ちゃんと覚えています。」':'「またあの朝ですね。今日はどの未来を試しますか？」'],()=>go('skills'))
 if(id==='read'){records.skip=!records.skip;remember();return render()}
 if(id.startsWith('tab')){tab=+id[3];return render()}
 if(id.startsWith('recap')){
  const k=Number(id.slice(-1))
  endingArt=8+k
  const pages=script.endings[k].slice()
  if(k===2)pages[3]='地「波の音の中で、ルナが初めて笑った。」／地「次に迷う誰かのために、二人で改札を開けた。」'
  return story(pages,()=>go('archive'),20+k)
 }
 if(id.startsWith('story')){
  const k=+id.slice(5)
  return story(script.stories[k-1],()=>go('archive'),k+100)
 }
 if(id==='sea'||id==='station'){endingArt=id==='sea'?10:11;return story([id==='sea'?'地「波の音の中で、ルナが初めて笑った。」':'地「次に迷う誰かのために、二人で改札を開けた。」',script.endings[2][4]],()=>go('result'),22)}
 if(/^s\d$/.test(id)){
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]
  records.run=seed;remember()
  return send({type:'start',run:start(seed,skills[+id[1]]),confirm:true})
 }
 if(/^e\d$/.test(id))return end(+id[1])
 if(id==='pass')return send({type:'event',choice:1})
 if(id==='event0'&&r.event===4)return go('exchange')
 if(id.startsWith('event'))return send({type:'event',choice:+id[5]})
 if(/^x\d/.test(id))return send({type:'event',choice:0,old:+id.slice(1)})
 if(/^c\d$/.test(id)){chosen=+id[1];return render()}
 if(id==='equip'&&chosen!==null)return send({type:'equip',n:r.options[chosen]})
 if(id==='execute')return send({type:'execute'})
 if(id==='skill'){
  if(r.energy===12&&!r.used&&!r.sealed)return send({type:'skill'})
  tip=skillText[skills.indexOf(r.skill)];return render()
 }
 if(id==='copy'){
  if(selected!==null)return send({type:'copy',id:selected})
  tip='複製するダイスを先に選択';return render()
 }
 if(id==='roll'){
  if(reroll&&picks.length)return send({type:'reroll',ids:picks})
  selected=null;tip='';reroll=!reroll;return render()
 }
 if(/^d\d$/.test(id)){
  const i=+id[1]
  tip=''
  if(reroll){if(!r.dice[i].locked&&(!practice||i===2))picks=picks.includes(i)?picks.filter(k=>k!==i):[...picks,i]}
  else if(practice&&[3,5,6].includes(practice.stage)&&i!==[3,5,6].indexOf(practice.stage)){tip='光っているダイスを選んでください'}
  else if(selected===i){
   if(r.dice[i].slot!==null&&!practice)return send({type:'place',id:i,slot:null})
   selected=null
  }else selected=i
  return render()
 }
 if(/^a\d$/.test(id)&&selected!==null&&!reroll)return send({type:'place',id:selected,slot:+id[1]})
}
app.addEventListener('input',e=>{
 const k=e.target.dataset.level
 if(!['music','sfx'].includes(k))return
 unlock();levels[k]=Number(e.target.value);pref('audio',levels)
 music(settingsReturn==='pause'?(state().enemy>=12?2:1):0)
})
app.addEventListener('click',e=>{
 const id=e.target.closest('button')?.dataset.c
 if(!id)return
 unlock()
 if(!['execute','skill','roll'].includes(id))sound(0)
 click(id)
})
app.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.die')
 if(!el||reroll||!e.isPrimary||busy)return
 drag={el,id:+el.dataset.c[1],x:e.clientX,y:e.clientY}
 el.setPointerCapture(e.pointerId)
})
app.addEventListener('pointermove',e=>{
 if(!drag||!e.isPrimary)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(Math.hypot(x,y)>8){
  drag.moved=true
  Object.assign(drag.el.style,{transform:'translate('+x+'px,'+y+'px)',pointerEvents:'none',zIndex:10})
 }
})
app.addEventListener('pointerup',e=>{
 if(!drag||!e.isPrimary)return
 const d=drag;drag=null
 if(!d.moved)return
 const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.actions button')
 render()
 if(dest)send({type:'place',id:d.id,slot:+dest.dataset.c[1]})
})
app.addEventListener('pointercancel',()=>{drag=null;render()})
function syncBook(){
 records.memory=snapshot?.meta.memory?.slice()||[]
 records.ends=snapshot?.meta.ends?.slice()||[]
 records.last=snapshot?.run.ending
 remember()
}
async function boot(){
 try{db=await connect('dmg-0017-dice-core-r1');snapshot=await load(db);syncBook();render()}
 catch(e){restoreRevision=e.revision??null;go('error')}
}
boot()
