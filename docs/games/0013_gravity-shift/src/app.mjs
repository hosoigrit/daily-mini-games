import {events, poses, soundPlans} from './presentation.mjs';
import {DATA} from './data.mjs';
import {prepare,initial,move,stars} from './engine.mjs';
import {createSave, KEY, settingIds} from './save.mjs';
const $=id=>document.getElementById(id),app=$('app');
const stages=DATA.stages.map(prepare),practice=DATA.tutorials.map(prepare);
const lines=id=>DATA.lines.filter(l=>l.id.startsWith(id+'-L'));
const titleNames={LUMI:'ルミ',NAVI:'ナビ',CORE:'コア'}, arrows={UP:'↑',DOWN:'↓',LEFT:'←',RIGHT:'→'}, chapterNames=['失われた記憶','壊れた世界','封印された真実','最後の重力'];
const memory={progress:new Map(),seen:new Map(),tutorial:'NOT_STARTED',supplement:new Map(),settings:{soundEnabled:true,soundVolume:.5,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}};
let saving, saveMessage='保存を確認しています。', saveReady=false;
try {
  saving=createSave({storage:window.localStorage,locks:navigator.locks,crypto:window.crypto,reducedMotion:memory.settings.reducedMotion});
} catch {}
function saveNotice(message){
  saveMessage=message;
  const node=$('save-status');
  if(node) node.textContent=message;
}
// Document-local overrides never enter the save envelope.
const temporarySettings=new Map();
function adoptSnapshot(data,replace=false){
  if(!data) return;
  const snap=data.snapshot;
  if(replace){memory.progress.clear();memory.seen.clear();memory.supplement.clear();}
  stages.forEach((stage,i)=>{
    const p=snap.progress.clearedStages[stage.id];
    if(p && (!memory.progress.has(i) || memory.progress.get(i).moves>p.bestMoves))
      memory.progress.set(i,{moves:p.bestMoves,stars:p.bestStars});
  });
  for(const [id,value] of Object.entries(snap.story)) {
    if(value==='COMPLETED'||value==='SKIPPED'&&!memory.seen.has(id)) memory.seen.set(id,value);
  }
  if(replace || memory.tutorial==='NOT_STARTED' || snap.tutorial.main==='COMPLETED') memory.tutorial=snap.tutorial.main;
  for(const [id,value] of Object.entries(snap.tutorial.supplementary)) {
    if(value==='COMPLETED'||value==='SKIPPED'&&!memory.supplement.has(id)) memory.supplement.set(id,value);
  }
  memory.settings={...snap.settings,...Object.fromEntries(temporarySettings)};
}
let rechecking=false, viewId=0;
async function readSave(confirm,replace=false,owner){
  const readOnly=owner!==undefined;
  let outcome=await saving?.load(confirm,readOnly);
  if(outcome?.status==='STALE_READ') outcome=await saving.load(confirm,readOnly);
  if(readOnly && owner!==viewId) return;
  const prior=savingGeneration;
  if(outcome?.data){
    savingGeneration=outcome.data.incarnation;
    saveReady=true;
    adoptSnapshot(outcome.data,replace || (!!prior && prior!==savingGeneration));
  }else saveReady=false;
  saveNotice(saveReady ? (saving.needsRetry()?'未保存の進捗があります。タイトルで「保留を再試行」を選んでください。':'保存データを確認しました。')
    :'永続保存停止。未保存の進捗はメモリに保持します。');
  return outcome;
}
let savingGeneration=null;
function saveOutcome({status}){
  if(['COMMITTED','CONFIRMED'].includes(status)) saveNotice('保存しました。');
  else if(['NO_CHANGE','SATISFIED_UNKNOWN'].includes(status)) saveNotice('保存済みの値が条件を満たしています。');
  else saveNotice('未保存の項目があります（'+status+'）。');
}
function saveEntity(id,value,generation=savingGeneration){
  const owner=session;
  const notify=outcome=>{
    if(session===owner && generation===savingGeneration) saveOutcome(outcome);
  };
  const status=generation?saving.submit([{id,value}],notify,generation,!saveReady):'STOPPED';
  if(!saveReady || saving?.needsRetry()){
    saveNotice(status!=='QUEUED'?'未保存の進捗はメモリのみです。保存できません。':
      saveReady?'未保存の進捗があります。タイトルで「保留を再試行」を選んでください。':
      '未保存の進捗があります。保存状態を再確認し、タイトルで保留を再試行してください。');
    return;
  }
  if(status!=='QUEUED') saveOutcome({status});
}
let retrying=false;
async function recheck(){
  if(rechecking || retrying) return;
  const owner=viewId;
  rechecking=true;
  try {
    await readSave(undefined,false,owner);
    if(owner!==viewId) return;
    if(screen==='title') title();
    else if(screen==='select') select();
    else if(saveReady) $('recheck-save')?.remove();
  } finally { rechecking=false; }
}
function storageTools(){
  return actions(btn('保存状態を確認',async()=>{
    if(!saveReady && saving?.needsRetry()) return recheck();
    const outcome=await readSave();
    if(outcome?.status==='CONFIRM_REQUIRED'){
      const detail=outcome.reasonCodes.length
        ? '修復理由 '+outcome.reasonCodes.join(', ')+'。影響対象 '+(outcome.excludedEntityIds.join(', ')||'未知項目')+'。元の文字列を隔離保全します。除外された記録は再攻略・再閲覧が必要です。'
        : '旧形式の保存を、値を保持したまま新形式に置き換えます。';
      if(window.confirm(detail)) await readSave({raw:outcome.raw},true);
    }
    if(screen==='title') title();
  }),btn('保留を再試行',async()=>{
    const statusNode=$('save-status');
    const generation=savingGeneration, settings=memory.settings, priorMessage=saveMessage;
    const hadPending=saving?.pending()>0;
    if(retrying || rechecking) return;
    if(!saveReady) return recheck();
    retrying=true;
    let outcome;
    try { outcome=await saving?.retry(); } finally { retrying=false; }
    if(generation!==savingGeneration) return;
    if(outcome?.status!=='RECHECKED'){
      if(outcome && statusNode?.isConnected) saveOutcome(outcome);
      return;
    }
    const data=saving.current();
    if(!data || data.incarnation!==generation) return;
    // Progress merges monotonically. Preserve settings changed while awaiting retry.
    const latest=memory.settings;
    adoptSnapshot(data);
    if(settings!==latest) memory.settings=latest;
    const message=saving.pending()>0?'未保存の項目が残っています。':
      hadPending?'再確認しました。保留中の項目はありません。':null;
    if(!message) return;
    if(statusNode?.isConnected) saveNotice(message);
    else if(saveMessage===priorMessage) saveMessage=message;
  }),btn('保留を破棄',()=>{
    if(window.confirm('未保存の保留を破棄しますか？')){saving?.discard();saveNotice('保存状態を確認してください。');}
  }));
}
let screen='title',session=null,dialog=null,tut=null,settingsReturn=null,draft=null,raf=0,epoch=0,audio=null;const voices=new Set();
let idleFrame=0;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
function add(parent,...nodes){parent.append(...nodes);return parent;}
function btn(text,fn,{primary=false,disabled=false,cls='',label}={}){const b=el('button',text,`${primary?'primary ':''}${cls}`);b.type='button';b.disabled=disabled;if(label)b.setAttribute('aria-label',label);b.addEventListener('click',()=>{if(!b.isConnected||b.disabled)return;unlockAudio();if(['title','select','pause','settings','replay'].includes(screen))tone('menu');fn();});return b;}
const actions=(...nodes)=>add(el('div',undefined,'actions'),...nodes), panel=(...nodes)=>add(el('section',undefined,'panel'),...nodes);
function heading(text){return el('h2',text);}
function newView(s){
  const owner=++viewId;
  screen=s;
  app.classList.toggle('reduced',memory.settings.reducedMotion);
  app.replaceChildren();
  queueMicrotask(()=>{
    if(screen!==s || !app.isConnected || owner!==viewId) return;
    if(!saveReady && ['title','select','game','pause','settings','clear','fail'].includes(s)){
      const box=el('section',undefined,'panel');
      box.id='recheck-save';
      app.append(add(box,el('p','保存できません。未保存の進捗は再読込や終了で失われます。'),btn('保存状態を再確認',recheck)));
    }
    if(app.contains(document.activeElement)) return;
    const target=app.querySelector('h1,h2');
    if(target){target.tabIndex=-1;target.focus({preventScroll:true});}
  });
}
function statusView(){
  const status=el('p',saveMessage,'note');
  status.id='save-status';
  status.setAttribute('role','status');
  return status;
}
function stopFrame(){
  epoch++;
  if(raf) cancelAnimationFrame(raf);
  if(idleFrame) cancelAnimationFrame(idleFrame);
  raf=0;
  idleFrame=0;
}
function idle(){
  if(memory.settings.reducedMotion || session?.phase!=='READY') return;
  const key=epoch, active=session, start=performance.now();
  const tick=now=>{
    if(key!==epoch || active!==session || active.phase!=='READY') return;
    paint(null,null,now-start);
    if(key===epoch) idleFrame=requestAnimationFrame(tick);
  };
  if(idleFrame) cancelAnimationFrame(idleFrame);
  idleFrame=requestAnimationFrame(tick);
}
function stopVoices(){for(const voice of voices){try{voice.stop();}catch{}}}
function unlockAudio(){if(!memory.settings.soundEnabled)return;try{const A=window.AudioContext||window.webkitAudioContext;if(A){audio??=new A();if(audio.state==='suspended')audio.resume().catch(()=>{});}}catch{}}
function tone(type){if(!audio||audio.state!=='running'||!memory.settings.soundEnabled||!memory.settings.soundVolume)return;try{const start=audio.currentTime;const play=(kind,a,b,len,delay)=>{const t=start+delay,o=audio.createOscillator(),g=audio.createGain();o.type=kind;o.frequency.setValueAtTime(a,t);o.frequency.linearRampToValueAtTime(b,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12*memory.settings.soundVolume,t+.01);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g);g.connect(audio.destination);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+len);};soundPlans[type]?.forEach(segment=>play(...segment));}catch{}}
function portrait(id,expression='EXP-01',animations=[]){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('role','img');svg.setAttribute('class',['portrait',id.toLowerCase(),expression,...animations].join(' '));svg.setAttribute('aria-label',titleNames[id]);const shape=(tag,attrs)=>{const p=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>p.setAttribute(k,v));svg.append(p);};const rect=(x,y,width,height,rx,fill)=>shape('rect',{x,y,width,height,rx,fill});if(id==='LUMI'){rect(21,13,58,74,24,'#a5f3fc');rect(29,23,42,34,12,'#0b1221');const facePaths={
 'EXP-02':'M37 39q4 -8 8 0m10 0q4 -8 8 0','EXP-03':'M38 37h6m12 0h6','EXP-04':'M37 35l7 3m12 0l7 -3','EXP-05':'M37 34l7 2m12 0l7 -2','EXP-06':'M37 39h7m12 0h7'};if(facePaths[expression])shape('path',{d:facePaths[expression],stroke:'#22d3ee','stroke-width':expression==='EXP-03'?6:2,'stroke-linecap':'round',fill:'none'});else{rect(37,32,7,13,3,'#22d3ee');rect(56,32,7,13,3,'#22d3ee');}rect(12,38,8,25,4,'#22d3ee');rect(80,38,8,25,4,'#22d3ee');shape('path',{d:({ 'EXP-02':'M43 47Q50 57 57 47','EXP-03':'M47 49a3 4 0 1 0 6 0a3 4 0 1 0 -6 0','EXP-04':'M48 50h4','EXP-05':'M45 50h10','EXP-06':''})[expression]??'M45 49Q50 53 55 49',stroke:'#22d3ee','stroke-width':2,fill:'none'});shape('circle',{cx:50,cy:73,r:5,fill:'#0891b2'});}else if(id==='NAVI'){shape('polygon',{points:'50,6 86,50 50,94 14,50',fill:expression==='EXP-04'?'#fb923c':expression==='EXP-02'?'#fde68a':'#fbbf24'});shape('polygon',{points:'50,20 74,50 50,80 26,50',fill:'#503a17'});shape('path',{d:'M41 39v10m18 -10v10M43 58Q50 66 57 58',stroke:'#fde68a','stroke-width':3,fill:'none','stroke-linecap':'round'});}else{shape('polygon',{points:'50,5 88,27 88,73 50,95 12,73 12,27',fill:'#252145',stroke:'#a78bfa','stroke-width':2});shape('ellipse',{cx:50,cy:50,rx:20,ry:12,fill:'#c4b5fd'});shape('ellipse',{cx:50,cy:50,rx:expression==='EXP-03'?11:expression==='EXP-05'?5:7,ry:11,fill:'#312e81'});}return svg;}
function title(){stopVoices();stopFrame();session=null;newView('title');const art=add(el('div',undefined,'hero-art'),portrait('LUMI'),portrait('NAVI'));app.append(add(el('section',undefined,'hero panel'),el('p','GRAVITY SHIFT','tag'),el('h1','重力迷宮'),el('p','重力の果てに、君がいる。'),art,el('p','歩けないなら、世界の重力を変えればいい。'),actions(btn('ゲーム開始',()=>prologue(()=>memory.progress.size?select():enter(0)),{primary:true}),btn('ステージ選択',()=>prologue(select)),btn('設定',()=>openSettings(title))),el('p','全20ステージ · 時間制限なし','muted'),statusView(),storageTools()));}
function resolved(id){return memory.seen.has(id);}
function playEvents(ids,done){const next=()=>{const id=ids.shift();if(!id){done();return;}if(resolved(id)){next();return;}dialog={id,rows:lines(id),index:0,done:next};renderDialog();};next();}
function prologue(done){playEvents(['EVT-01','EVT-02'],done);}
function renderDialog(){newView('story');const d=dialog,l=d.rows[d.index];if(!l){finishDialog('COMPLETED');return;}const [expression,...animations]=poses[l.id]??[];const scene=events[d.id];const art=add(el('div',undefined,'dialog-art'),...(scene?.visibleCharacters??[l.speakerId]).map(id=>portrait(id,id===l.speakerId?expression:undefined,id===l.speakerId?animations:[])));art.dataset.background=scene?.backgroundId??'';app.append(add(el('section',undefined,'story panel'),el('p',d.id+' · '+(d.index+1)+' / '+d.rows.length,'tag'),art,add(el('div',undefined,'dialogue'),heading(titleNames[l.speakerId]),el('p',l.text)),actions(btn(d.index===d.rows.length-1?'完了':'次へ',()=>{tone('story');d.index++;renderDialog();},{primary:true}),btn('スキップ',()=>finishDialog('SKIPPED')))));}
function finishDialog(status){const d=dialog;if(!d)return;dialog=null;if(!d.replay){memory.seen.set(d.id,status);saveEntity(d.id,status);}d.done();}
function select(){stopVoices();stopFrame();session=null;newView('select');app.append(heading('ステージ選択'),el('p',`クリア ${memory.progress.size} / 20　スター ${[...memory.progress.values()].reduce((a,v)=>a+v.stars,0)} / 60`));for(let c=0;c<4;c++){const grid=el('div',undefined,'stage-grid');for(let i=c*5;i<c*5+5;i++){const s=stages[i],p=memory.progress.get(i),enabled=i===0||memory.progress.has(i-1);const b=btn('',()=>enter(i),{disabled:!enabled});b.append(el('span',`${s.id} ${s.title}`),el('br'),el('span',p?'★'.repeat(p.stars)+'☆'.repeat(3-p.stars)+' · '+p.moves+'手':enabled?'未クリア':'未解放',p?'stars':'muted'));grid.append(b);}app.append(panel(heading(`${c+1}. ${chapterNames[c]}`),grid));}app.append(actions(btn('タイトルへ',title),btn('ストーリー再鑑賞',replayMenu)));}
function replayMenu(){
  newView('replay');
  const choices=[...memory.seen.keys()].sort().map(id=>btn(id,()=>{
    dialog={id,rows:lines(id),index:0,done:replayMenu,replay:true};
    renderDialog();
  }));
  app.append(heading('ストーリー再鑑賞'),actions(...choices,btn('ステージ選択へ',select)));
}
function enter(i){if(i<0||i>=stages.length||i>0&&!memory.progress.has(i-1))return;prologue(()=>{if(memory.tutorial==='NOT_STARTED'){startTutorial(false,()=>enter(i));return;}const chapterEvents=['EVT-04','EVT-05','EVT-06','EVT-07','EVT-08','EVT-09'].slice(0,Math.floor(i/5)*2);playEvents(chapterEvents,()=>{const sup=({5:'SUP-01',10:'SUP-02',13:'SUP-03'})[i];if(sup&&!memory.supplement.has(sup)){const row=lines(sup)[0];newView('supplement');app.append(add(el('section',undefined,'story panel'),portrait('NAVI',...(row ? [poses[row.id]?.[0],poses[row.id]?.slice(1)] : [])),heading('ナビからのヒント'),el('p',row.text),actions(btn('確認',()=>{memory.supplement.set(sup,'COMPLETED');startGame(i);saveEntity(sup,'COMPLETED');},{primary:true}),btn('スキップ',()=>{memory.supplement.set(sup,'SKIPPED');startGame(i);saveEntity(sup,'SKIPPED');}))))}else startGame(i);});});}
function startGame(i){stopVoices();stopFrame();session={i,saveGeneration:savingGeneration,board:stages[i],state:initial(stages[i]),phase:'READY',pending:null,practice:false};renderGame();}
function startTutorial(replay,done){stopFrame();session=null;tut={page:0,replay,done,intro:true};renderTutorial();}
function renderTutorial(){stopFrame();const t=tut;newView('tutorial');if(t.intro){const intro=lines('EVT-03');app.append(add(el('section',undefined,'story panel'),portrait('NAVI'),heading('重力の使い方'),...intro.map(l=>el('p',l.text)),actions(btn('練習へ',()=>{t.intro=false;newPractice();},{primary:true}),btn('すべてスキップ',()=>finishTutorial('SKIPPED')))));return;}newPractice();}
function newPractice(){stopFrame();const t=tut;session={board:practice[t.page],state:initial(practice[t.page]),phase:'READY',practice:true,pending:null};renderPractice();}
function renderPractice(){newView('tutorial');const t=tut,s=session;app.append(heading(`操作説明 ${t.page+1} / 4`),el('p',lines(s.board.id)[0].text),boardView(),hudView(),directionButtons(),actions(btn('練習リトライ',()=>newPractice()),btn('戻る',()=>{t.page--;newPractice();},{disabled:t.page===0}),btn(t.page===3?'完了':'次へ',()=>{if(t.page===3)finishTutorial('COMPLETED');else{t.page++;newPractice();}},{primary:true}),btn('すべてスキップ',()=>finishTutorial('SKIPPED'))));paintCurrent();idle();}
function finishTutorial(status){stopFrame();const t=tut;tut=null;session=null;if(!t.replay){memory.tutorial=status;saveEntity('main',status);}t.done();}
function boardView(){const b=session.board,canvas=el('canvas');canvas.id='board';canvas.className='board';canvas.width=b.w*48;canvas.height=b.h*48;canvas.setAttribute('aria-label','重力パズル盤面');return add(el('div',undefined,'board-wrap'),canvas,add(el('div',undefined,'legend'),el('span','◆ 出口','goal'),el('span','▲ 危険','haz'),el('span','● 鍵 / □ ゲート','key')));}
function hudView(){const box=el('div',undefined,'hud');for(const [id,label] of [['moves','手数'],['gravity','重力'],['goal','最短'],['best','ベスト']]){const d=el('div',label),v=el('strong');v.id=id;d.append(v);box.append(d);}return box;}
function directionButtons(){const d=el('div',undefined,'control');for(const dir of ['UP','LEFT','DOWN','RIGHT']){const b=btn(arrows[dir],()=>input(dir),{cls:dir.toLowerCase(),label:({UP:'上',DOWN:'下',LEFT:'左',RIGHT:'右'})[dir],disabled:session.phase!=='READY'});b.dataset.direction=dir;d.append(b);}return d;}
function renderGame(){const s=session;newView('game');app.append(heading(`${s.board.id}　${s.board.title}`));const side=add(el('section',undefined,'game-grid'),boardView(),hudView(),directionButtons(),actions(btn('リトライ',()=>retry(),{disabled:s.phase!=='READY'}),btn('ポーズ',pause),btn('ステージ選択',select,{disabled:s.phase!=='READY'})));app.append(side,statusView());paintCurrent();idle();}
function paintCurrent(){const s=session,p=s?.pending;if(!p){paint();return;}const dist=(p.duration===0?1:Math.min(1,p.elapsed/p.duration))*(p.path.length-1),i=Math.floor(dist),f=dist-i,a=p.path[i],b=p.path[Math.min(i+1,p.path.length-1)];let mask=p.oldMask;for(const e of p.events)if(e.type==='KEY_COLLECTED'&&e.pathIndex+1<=dist)mask|=1<<(e.groupId.charCodeAt(0)-65);paint([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],mask);}
function updateHud(){const s=session;if(!s||!$('moves'))return;$('moves').textContent=s.state.moves;$('gravity').textContent=arrows[s.state.gravity];$('goal').textContent=s.board.optimal??'練習';$('best').textContent=s.practice?'—':memory.progress.get(s.i)?.moves??'—';document.querySelectorAll('[data-direction]').forEach(b=>b.disabled=s.phase!=='READY');}
function paint(pos=null,mask=null,idleTime=null){const s=session,c=$('board');if(!s||!c)return;c.setAttribute('aria-label',`重力パズル盤面。現在位置 横${s.state.x+1}、縦${s.state.y+1}。重力 ${arrows[s.state.gravity]}。`);const ctx=c.getContext('2d');if(!ctx){stopFrame();s.phase='ERROR';newView('error');app.append(panel(heading('ERR-05'),el('p','盤面を描画できませんでした。'),actions(btn('リトライ',retry),btn('ステージ選択',select))));return;}const b=s.board,q=48;ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#0b1221';ctx.fillRect(0,0,c.width,c.height);const km=mask??s.state.keyMask;for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const tile=b.rows[y][x],xx=x*q,yy=y*q;ctx.fillStyle=tile==='#'?'#475569':'#17283d';ctx.fillRect(xx+1,yy+1,q-2,q-2);if(tile==='G'){ctx.fillStyle='#34d399';ctx.beginPath();ctx.moveTo(xx+24,yy+7);ctx.lineTo(xx+40,yy+24);ctx.lineTo(xx+24,yy+41);ctx.lineTo(xx+8,yy+24);ctx.closePath();ctx.fill();}else if(tile==='^'){ctx.fillStyle='#f87171';ctx.beginPath();ctx.moveTo(xx+24,yy+6);ctx.lineTo(xx+43,yy+41);ctx.lineTo(xx+5,yy+41);ctx.closePath();ctx.fill();}else if('abcABC'.includes(tile)){const obtained=km&(1<<(tile.toLowerCase().charCodeAt(0)-97));if(tile===tile.toLowerCase()&&obtained)continue;ctx.strokeStyle='#fbbf24';ctx.fillStyle='#fbbf24';ctx.lineWidth=3;if(tile===tile.toUpperCase()){ctx.strokeRect(xx+7,yy+7,34,34);if(obtained){ctx.strokeStyle='#34d399';ctx.beginPath();ctx.moveTo(xx+9,yy+39);ctx.lineTo(xx+39,yy+9);ctx.stroke();}}else{ctx.beginPath();ctx.arc(xx+24,yy+24,14,0,Math.PI*2);ctx.fill();}ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=tile===tile.toLowerCase()?'#0b1221':'#fbbf24';ctx.fillText(tile.toUpperCase(),xx+24,yy+24);}}
 const [x,y]=pos??[s.state.x,s.state.y];
 if(pos && !memory.settings.reducedMotion && s.pending){
   const amount=Math.min(1,s.pending.elapsed/s.pending.duration)*(s.pending.path.length-1);
   ctx.fillStyle='#22d3ee';
   for(let i=Math.max(0,Math.floor(amount)-3);i<Math.floor(amount);i++){
     const [px,py]=s.pending.path[i];
     ctx.globalAlpha=.12*(1-(amount-i)/5);
     ctx.beginPath();ctx.arc(px*q+24,py*q+24,9,0,2*Math.PI);ctx.fill();
   }
   ctx.globalAlpha=1;
 }
 const calm=idleTime===null?0:Math.sin(idleTime*2*Math.PI/1800);
 const blink=idleTime!==null && idleTime%3600>=3480;
 const stopAge=s.stoppedAt===undefined?Infinity:performance.now()-s.stoppedAt;
 const compression=memory.settings.reducedMotion||stopAge>=100?1:1-.15*Math.sin(Math.PI*stopAge/100);
 const keyAge=s.pending?.keyElapsed===undefined?Infinity:s.pending.elapsed-s.pending.keyElapsed;
 const joy=memory.settings.reducedMotion||keyAge>=320?1:1+.12*Math.sin(Math.PI*keyAge/320);
 ctx.save();ctx.translate(x*q+24,y*q+24);const angles={DOWN:0,LEFT:Math.PI/2,UP:Math.PI,RIGHT:-Math.PI/2};const from=angles[s.pending?.oldGravity??s.state.gravity], to=angles[s.state.gravity];const rotation=Math.atan2(Math.sin(to-from),Math.cos(to-from));if(!memory.settings.reducedMotion)ctx.rotate(from+rotation*Math.min(1,(s.pending?.elapsed??100)/100));const scale=.454*(1+.025*calm)*joy;ctx.scale(scale,scale*compression);ctx.translate(-50,-50);const rr=(x,y,w,h,r,fill)=>{ctx.fillStyle=fill;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();};rr(21,13,58,74,24,'#a5f3fc');rr(29,23,42,34,12,'#0b1221');rr(37,blink?39:32,7,blink?2:13,1,'#22d3ee');rr(56,blink?39:32,7,blink?2:13,1,'#22d3ee');rr(12,38,8,25,4,'#22d3ee');rr(80,38,8,25,4,'#22d3ee');ctx.strokeStyle='#22d3ee';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(45,49);ctx.quadraticCurveTo(50,53,55,49);ctx.stroke();ctx.fillStyle=calm>.35?'#22d3ee':'#0891b2';ctx.beginPath();ctx.arc(50,73,5,0,Math.PI*2);ctx.fill();ctx.restore();updateHud();}
function input(dir){const s=session;if(!s||!['game','tutorial'].includes(screen)||s.phase!=='READY')return;let result;try{result=move(s.board,s.state,dir);}catch(e){s.phase='ERROR';newView('error');app.append(panel(heading('操作エラー'),el('p','安全のため操作を停止しました。'),actions(btn('リトライ',retry),btn('ステージ選択',select))));return;}if(!result.accepted)return;const prev=s.state;s.state=result.nextState;s.phase='MOVING';if(!s.practice&&s.state.outcome==='CLEAR'){try{const st=stars(s.state.moves,s.board.optimal),old=memory.progress.get(s.i);if(!old||old.moves>s.state.moves)memory.progress.set(s.i,{moves:s.state.moves,stars:st});saveEntity(s.board.id,{bestMoves:s.state.moves,bestStars:st},s.saveGeneration);}catch{stopFrame();s.phase='ERROR';newView('error');app.append(panel(heading('ERR-10'),el('p','不正なクリア記録を拒否しました。'),actions(btn('リトライ',retry),btn('ステージ選択',select))));return;}}
 tone('gravity');tone('move');s.pending={path:[[prev.x,prev.y],...result.path],events:result.events,oldMask:prev.keyMask,oldGravity:prev.gravity,elapsed:0,duration:memory.settings.reducedMotion?0:Math.min(480,100+35*result.path.length),fired:new Set(),last:null};if(s.practice)renderPractice();else renderGame();if(s.phase==='MOVING')animate();}
function animate(){stopFrame();const s=session,p=s?.pending;if(!p)return;const key=epoch;let last=null;const tick=t=>{if(key!==epoch||session!==s||s.phase!=='MOVING')return;if(last!==null)p.elapsed+=Math.min(100,t-last);last=t;const f=p.duration===0?1:Math.min(1,p.elapsed/p.duration),distance=f*(p.path.length-1),idx=Math.floor(distance),frac=distance-idx,a=p.path[idx],b=p.path[Math.min(idx+1,p.path.length-1)];let km=p.oldMask;for(const e of p.events){if(e.pathIndex>=0&&e.pathIndex+1<=distance){if(e.type==='KEY_COLLECTED')km|=1<<(e.groupId.charCodeAt(0)-65);if(!p.fired.has(e)){p.fired.add(e);if(e.type==='KEY_COLLECTED'){p.keyElapsed=p.elapsed;tone('key');}if(e.type==='GATE_OPENED')tone('gate');}}}paint([a[0]+(b[0]-a[0])*frac,a[1]+(b[1]-a[1])*frac],km);if(s.phase!=='MOVING'||key!==epoch)return;if(f<1){raf=requestAnimationFrame(tick);return;}raf=0;s.pending=null;if(s.practice){s.phase=s.state.outcome==='NONE'?'READY':'TERMINAL';renderPractice();return;}if(s.state.outcome==='NONE'){s.phase='READY';s.stoppedAt=performance.now();tone('stop');renderGame();}else{const clear=s.state.outcome==='CLEAR';s.phase='TERMINAL';tone(clear?'clear':'fail');if(clear){const events=({4:['EVT-04'],9:['EVT-06'],14:['EVT-08'],19:['EVT-10','EVT-11']})[s.i]??[];playEvents(events,()=>resultView(true));}else resultView(false);}};raf=requestAnimationFrame(tick);}
function resultView(clear){newView(clear?'clear':'fail');const s=session,st=clear?stars(s.state.moves,s.board.optimal):0;app.append(add(el('section',undefined,'result panel'),portrait('LUMI',clear?'EXP-02':'EXP-03',[clear?'AN-06':'AN-07']),heading(clear?(s.i===19?'全ステージクリア！':'STAGE CLEAR'):'GAME OVER'),el('p',s.board.id+'　'+s.board.title),clear?el('p','★'.repeat(st)+'☆'.repeat(3-st),'stars'):el('p','赤い危険区域に接触しました。'),el('p',`今回 ${s.state.moves}手 / 最短 ${s.board.optimal}手`),el('p',`ベスト ${memory.progress.get(s.i)?.moves??'—'}手`),actions(...(clear&&s.i<19?[btn('次へ',()=>enter(s.i+1),{primary:true})]:[]),btn('リトライ',retry),btn('ステージ選択',select),...(clear&&s.i===19?[btn('タイトルへ',title)]:[]))));}
function retry(){const s=session;if(!s)return;if(s.practice)newPractice();else startGame(s.i);}
function pause(){if(!session||!['READY','MOVING'].includes(session.phase))return;stopVoices();stopFrame();session.beforePause=session.phase;session.phase='PAUSED';newView('pause');app.append(panel(heading('ポーズ'),actions(btn('再開',resume,{primary:true}),btn('リトライ',retry),btn('設定',()=>openSettings(pauseView)),btn('ステージ選択',select))));}
function pauseView(){newView('pause');app.append(panel(heading('ポーズ'),actions(btn('再開',resume,{primary:true}),btn('リトライ',retry),btn('設定',()=>openSettings(pauseView)),btn('ステージ選択',select))));}
function resume(){if(session?.phase!=='PAUSED')return;session.phase=session.beforePause;renderGame();if(session.phase==='MOVING')animate();}
let settingsBase, settingsSaving=false, settingsSource;
async function openSettings(back){
  settingsReturn=back;
  newView('settings-loading');
  app.append(heading('設定を読み込み中'));
  const outcome=await readSave();
  settingsBase=outcome?.data;
  settingsSource={...memory.settings};
  draft={...settingsSource};
  renderSettings();
}
function commitSettings(){
  if(settingsSaving) return;
  const changes=settingIds.filter(id=>draft[id]!==settingsSource[id]).map(id=>({
    id,value:draft[id],expected:settingsBase?.stamps[id].revision,
  }));
  if(!changes.length){settingsReturn();return;}
  if(!saveReady || !settingsBase || saving?.needsRetry()){
    for(const {id,value} of changes) temporarySettings.set(id,value);
    memory.settings={...draft};
    saveNotice('設定は今回のセッション内だけ有効です。');
    settingsReturn();
    return;
  }
  settingsSaving=true;
  const results=[];
  const status=saving.submit(changes,outcome=>{
    const change=changes[results.length];
    if(change && ['COMMITTED','CONFIRMED','NO_CHANGE','SATISFIED_UNKNOWN'].includes(outcome.status)){
      temporarySettings.delete(change.id);
    }
    results.push(outcome.status);
    if(results.length===changes.length || !['COMMITTED','CONFIRMED','NO_CHANGE','SATISFIED_UNKNOWN','STALE_CONFLICT','DEPENDENCY_MISSING'].includes(outcome.status)){
      settingsSaving=false;
      settingsBase=saving.current();
      adoptSnapshot(settingsBase);
      settingsSource={...memory.settings};
      saveNotice(results.join(' / '));
      if(screen==='settings') renderSettings();
    }
  },settingsBase.incarnation);
  if(status!=='QUEUED'){settingsSaving=false;saveOutcome({status});}
  renderSettings();
}
function renderSettings(){newView('settings');const box=el('section',undefined,'panel');for(const [key,label] of [['soundEnabled','効果音'],['soundVolume','音量'],['reducedMotion','演出軽減']]){const l=el('label',label,'setting'),i=el('input');i.type=key==='soundVolume'?'range':'checkbox';if(i.type==='range'){i.min='0';i.max='1';i.step='.01';i.value=draft[key];}else i.checked=draft[key];i.addEventListener('input',()=>draft[key]=i.type==='range'?Number(i.value):i.checked);i.disabled=settingsSaving;l.append(i);box.append(l);}app.append(heading('設定'),box,statusView(),actions(btn('設定確定',commitSettings,{primary:true,disabled:settingsSaving}),btn('破棄して戻る',()=>{if(!settingsSaving||window.confirm('受付済みの保存を続けたまま戻りますか？'))settingsReturn();}),btn('設定の競合保留を破棄',async()=>{if(window.confirm('未保存の設定競合を破棄しますか？')){saving?.discardConflicts();await openSettings(settingsReturn); }},{disabled:settingsSaving}),btn('操作説明',()=>{const back=()=>renderSettings();const savedSession=session;startTutorial(true,()=>{session=savedSession;back();});},{disabled:settingsSaving})));}
const keymap={ArrowUp:'UP',ArrowDown:'DOWN',ArrowLeft:'LEFT',ArrowRight:'RIGHT',w:'UP',s:'DOWN',a:'LEFT',d:'RIGHT'};
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(['game','tutorial'].includes(screen)&&Object.hasOwn(keymap,k)){e.preventDefault();unlockAudio();input(keymap[k]);}else if(k==='r'&&['game','tutorial','pause','clear','fail'].includes(screen)&&session?.phase!=='MOVING'){e.preventDefault();retry();}else if(k==='Escape'&&screen==='game'){e.preventDefault();pause();}else if(k==='Escape'&&screen==='pause'){e.preventDefault();resume();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game')pause();});
window.addEventListener('storage',event=>{
  if(event.key!==KEY && event.key!==null) return;
  saveNotice('別のタブで保存が変更されました。');
  const previous=screen;
  if(previous==='title'||previous==='select') void readSave().then(()=>{
    if(screen===previous && saveReady){if(previous==='title')title();else select();}
  });
});
app.append(heading('保存データを確認中'));
await readSave();
title();
