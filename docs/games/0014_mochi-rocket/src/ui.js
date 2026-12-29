import {route} from './renderer.js'
import {portrait} from './character.js'
import {total,rating} from './progress.js'
import {worlds} from './stages.js'
const btn=(id,label,cls='',disabled=false)=>`<button data-id="${id}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`
const row=(...a)=>'<div class="row">'+a.join('')+'</div>'
const back=btn('home','もどる'),retry=btn('retry','やり直す')
export function screen({page,p,w,cast,ch,s,levels,index,hint,stuck}){
 let n=total(p),l=s?.level
 switch(page){
 case 'home':return row(btn('settings','設定'),n===60?btn('complete','♛ 60'):'',btn('help','遊び方'))+'<h1><span>ひっぱれ！</span>もち<b>ロケット</b></h1><div style="height:32%"></div>'+row(btn('friends','なかま'),'★ '+n+' / 60')+btn('map','あそぶ','primary')
 case 'map':return '<h2>'+worlds[w]+'</h2>'+route.map(([x,y],i)=>{
  let j=w*5+i,r=p.stages[levels[j].id],lock=j&&!p.stages[levels[j-1].id]
  return `<button style="left:${x/3.6}%;top:${y/6.4}%" class="stage ${!lock&&!r?'active':''}" data-id="L${j}" ${lock?'disabled':''}>${i+1}${r?'<i>★'+r.bestStars+'</i>':lock?'<i>鍵</i>':''}</button>`
 }).join('')+row(back,btn('prev','‹','',!w),[0,1,2,3].map(i=>i===w?'●':'○').join(' '),btn('next','›','',w===3))
 case 'play':return row(btn('pause','Ⅱ'),'<span class="pill">'+l.id+'　目標 '+l.par+'発</span>','<span class="pill">'+'★'.repeat(s.stars.length)+'☆'.repeat(3-s.stars.length)+'</span>')+(hint?'<div class="tip">'+l.tutorial+'</div>':'')+(stuck?btn('rescue','安全な場所へ'):'')+row(btn('retry','↻'),'<span class="pill">'+s.shots+' 発</span>','<span class="pill">空中発射 × '+s.air+'</span>')
 case 'pause':return '<h2>ひとやすみ</h2><p>'+l.name+'</p><div class="stack">'+btn('resume','つづける','primary')+retry+btn('map','面選択へ')+'</div>'
 case 'result':return '<h2>クリア！</h2><div style="height:47%"></div><p class="pill">'+s.shots+' 発　★ '+rating(s)+'　ベスト '+p.stages[l.id].bestShots+' 発</p>'+row(btn('retry','↻'),index===levels.length-1?btn('map','面選択','primary'):btn('advance','つぎへ','primary'))
 case 'complete':return '<h2>完全制覇！</h2><div style="height:48%"></div><p>★ 60 / 60<br>王冠と星の軌跡をゲット！</p>'+btn('home','タイトル','primary')
 case 'friends':return '<h2>なかま</h2><div class="grid">'+cast.map((a,i)=>`<button data-id="C${i}" style="background:${['#ace1ff','#fff0bb','#ffe1ea','#d9f2e4'][i]}" ${a.need>n?'disabled':''}><img alt="" src="${portrait(a)}"><span class="pill">${a===ch?'✓ ':''}${a.name}${a.need>n?' ★'+a.need:''}</span></button>`).join('')+'</div>'+btn('home','けってい','primary')
 case 'help':return '<div></div><p style="margin-top:auto;font-size:4cqw">空中で空白を長押ししてもう一度！<br>星３つ＋目標以内で最高評価</p>'+back
 case 'settings':return '<h2>設定</h2><div class="stack">'+Object.keys(p.settings).map((k,i)=>btn(k,['音楽','効果音','演出軽減'][i]+'　'+(p.settings[k]?'ON':'OFF'))).join('')+'</div>'+back
 }
}
