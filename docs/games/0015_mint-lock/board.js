export const pad=n=>String(n).padStart(2,'0')
export function btn(id,label,cls='',disabled=false,name=''){
 return '<button data-id="'+id+'" class="'+cls+'" '+(disabled?'disabled':'')+(name?' aria-label="'+name+'"':'')+'>'+label+'</button>'
}
const row=x=>'<div class="row">'+x+'</div>'
const well=x=>'<div class="well">'+x+'</div>'
const time=x=>well('<strong>'+x+'</strong>')
export function board(n,s){
 const choices=list=>row(list.split(' ').map((x,i)=>btn('choice:'+i,(s.choice===i?'✓':'')+x,s.choice===i?'mint':'')).join(''))
 const digits=()=>row(s.d.map((x,i)=>'<div class="digit">'+btn('up:'+i,'＋','',false,(i+1)+'桁目 プラス')+x+btn('down:'+i,'−','',false,(i+1)+'桁目 マイナス')+'</div>').join(''))
 const lamps=(labels=[])=>row(s.l.map((x,i)=>btn('lamp:'+i,(labels[i]??i+1)+'<br>'+(x?'●':'○'),x?'mint':'',false,(labels[i]??i+1)+(x?' 点灯':' 消灯'))).join(''))
 function meter(key){
  const water=key==='water', value=s[key], percent=water?value*12.5:value
  return row(btn(key+':-1','−','',false,(water?'水':'電池')+' 減')+'<div class="meter">'+(water?'水 '+value+' / 8':'電池 '+value+'%')+'<div class="bar"><div style="width:'+percent+'%"></div></div></div>'+btn(key+':1','＋','',false,(water?'水':'電池')+' 増'))
 }
 switch(n){
 case 1:return '全灯へ'+lamps()
 case 2:return '空　 ┃ 　満'+meter('battery')
 case 3:return '水 ＝ '+[1,2,3].map(()=>'<svg width="24" height="30" viewBox="0 0 24 30"><path fill="#388675" d="M12 1 Q-9 28 12 29 Q33 28 12 1"/></svg>').join('')+meter('water')
 case 4:return btn('play','▷ 再生','',!!s.play)+well('履歴　'+s.history.split('').join(' → '))+row(['A','B','C'].map(x=>btn('letter:'+x,(s.play&&s.history.endsWith(x)?'● ':'○ ')+x,s.play&&s.history.endsWith(x)?'mint':'',!!s.play)).join(''))+'同じ順に　'+s.seq.padEnd(3,'＿')
 case 5:return time('09:29')+digits()
 case 6:return well('02　04　08　16　□')+'毎回 2 倍'+digits()
 case 7:return 'ひとつ選ぼう'+choices('月 月 日 月')
 case 8:return well('●○●●　┃鏡┃　'+s.l.map(x=>x?'●':'○').join(''))+'右側'+lamps()
 case 9:return '自分と両隣が反転 ・ 全灯へ'+lamps()
 case 10:case 17:{
   const w=n===10?[2,3,4,6]:[2,4,7,9], on=w.filter((_,i)=>s.l[i])
   const summary='合計 '+on.reduce((a,b)=>a+b,0)
   return n===10?'2台で 9 W'+lamps(w.map(x=>x+'W'))+summary+' W':
   '2台で和 11 ・ 差 3'+lamps(w)+summary+'　差 '+(on.length===2?on[1]-on[0]:'—')+'<br>大きい順に入力'+digits()
 }
 case 11:return 'A に 4 L ・ 限界まで移動'+well('A '+s.v[0]+'/5 L　 B '+s.v[1]+'/3 L')+['A','B'].map((x,i)=>row(btn('fill:'+i,x+'満')+btn('empty:'+i,x+'空')+btn('pour:'+i,x+'→'+'BA'[i]))).join('')
 case 12:return '1ずつ移して均等に'+row(s.v.map((x,i)=>'<div><div class="tube" style="--h:'+x*100/9+'%">'+ 'ABC'[i]+' '+x+'</div>'+btn('pour:'+i,['A→B','B→C','C→A'][i])+'</div>').join(''))
 case 13:return '静けさを5秒<br><small>待機中に盤面を操作すると最初から</small>'+well('<div id="ring"><span></span></div>')+btn('start',s.ms===null?'起動':'再起動','',s.ms===5000)
 case 14:return '↔ 鏡　目標 24'+digits()
 case 15:return well(s.hide?'星　鍵　滴':'星　月　鍵　滴')+btn('hide','切替')+'<p>消えたのは？</p>'+choices('星 月 鍵 滴')
 case 16:return '鍵は1か所 ・ 嘘は1枚'+well('● Aにある<br>● Bにある<br>● Aにはない')+choices('A B C')
 case 18:return '自分と時計回りの次が反転<br>目標 ●○●○○（1から時計回り）<div class="circle">'+lamps()+'</div>'
 case 19:return time('14:38')+'時十＝月　時一＝星<br>分十＝滴　分一＝鍵<p>鍵 → 月 → 滴 → 星</p>'+digits()
 case 20:return time('07:24')+'水 ＝ 分の各桁の和'+meter('water')+'電池 ＝ 時の一の位 × 10%'+meter('battery')+'水1桁・電池の十位・分2桁'+digits()
 }
}
