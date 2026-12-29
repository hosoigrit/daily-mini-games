// Pure deterministic domain; no DOM, clock, storage, random or audio.
export const DIRS = Object.freeze({UP:[0,-1],DOWN:[0,1],LEFT:[-1,0],RIGHT:[1,0]});
export const MAX = Number.MAX_SAFE_INTEGER;
const bit = c => 1 << (c.toLowerCase().charCodeAt(0)-97);
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
export function prepare(stage){
 const r=stage.rows, h=r?.length, w=r?.[0]?.length;
 if(!Number.isInteger(h)||h<7||h>13||!Number.isInteger(w)||w<7||w>13) throw Error('INVALID_SIZE');
 let start,goal, keys={},gates={};
 for(let y=0;y<h;y++){
  if(typeof r[y]!=='string'||r[y].length!==w) throw Error('INVALID_ROW');
  for(let x=0;x<w;x++){
   const c=r[y][x]; if(!'#.PG^abcABC'.includes(c))throw Error('UNKNOWN_SYMBOL');
   if((x===0||y===0||x===w-1||y===h-1)&&c!=='#')throw Error('OUTER_WALL');
   if(c==='P'){if(start)throw Error('MULTIPLE_START');start=[x,y];}
   if(c==='G'){if(goal)throw Error('MULTIPLE_GOAL');goal=[x,y];}
   if('abc'.includes(c)){if(keys[c])throw Error('MULTIPLE_KEY');keys[c]=[x,y];}
   if('ABC'.includes(c))(gates[c]??=[]).push([x,y]);
  }
 }
 if(!start||!goal)throw Error('MISSING_START_OR_GOAL');
 for(const c of 'abc')if(Boolean(keys[c])!==Boolean(gates[c.toUpperCase()]))throw Error('UNPAIRED_KEY_GATE');
 if(!('#ABC'.includes(r[start[1]+1][start[0]])))throw Error('UNSTABLE_START');
 if(stage.optimal!==undefined&&(!Number.isSafeInteger(stage.optimal)||stage.optimal<=0))throw Error('INVALID_OPTIMAL');
 return Object.freeze({...stage,rows:Object.freeze(r.slice()),w,h,start:Object.freeze(start),goal:Object.freeze(goal),gates:Object.freeze(gates)});
}
export const initial = b => ({x:b.start[0],y:b.start[1],gravity:'DOWN',keyMask:0,moves:0,outcome:'NONE'});
function obstacle(b,x,y,mask){if(x<0||y<0||x>=b.w||y>=b.h)return 'BOUNDARY';const c=b.rows[y][x];return c==='#'?'WALL':'ABC'.includes(c)&&!(mask&bit(c))?'CLOSED_GATE':null;}
export function move(b,s,d){
 if(!s||!Number.isSafeInteger(s.moves)||s.moves<0||!Number.isInteger(s.x)||!Number.isInteger(s.y)||!own(DIRS,s.gravity)||!Number.isInteger(s.keyMask)||s.keyMask<0||s.keyMask>7||!['NONE','CLEAR','GAME_OVER'].includes(s.outcome)||obstacle(b,s.x,s.y,s.keyMask))throw Error('ERR-12');
 const reject=reason=>({accepted:false,rejectReason:reason,previousState:{...s},nextState:{...s},path:[],events:[],stopReason:'NONE'});
 if(s.outcome!=='NONE')return reject('TERMINAL');
 if(!own(DIRS,d))return reject('INVALID_DIRECTION');
 if(d===s.gravity)return reject('SAME_DIRECTION');
 const [dx,dy]=DIRS[d];let {x,y,keyMask}=s;let stop=obstacle(b,x+dx,y+dy,keyMask);if(stop)return reject(stop);
 if(s.moves===MAX)throw Error('ERR-12');
 let outcome='NONE',path=[],events=[{type:'GRAVITY_CHANGED',pathIndex:-1,direction:d}];
 while(!(stop=obstacle(b,x+dx,y+dy,keyMask))){
  x+=dx;y+=dy;path.push([x,y]);const i=path.length-1,c=b.rows[y][x];
  if('abc'.includes(c)&&!(keyMask&bit(c))){keyMask|=bit(c);events.push({type:'KEY_COLLECTED',pathIndex:i,groupId:c.toUpperCase()},{type:'GATE_OPENED',pathIndex:i,groupId:c.toUpperCase(),gates:b.gates[c.toUpperCase()].map(p=>p.slice())});}
  if(c==='G'||c==='^'){outcome=c==='G'?'CLEAR':'GAME_OVER';stop=outcome;events.push({type:c==='G'?'CLEARED':'FAILED',pathIndex:i});break;}
 }
 if(outcome==='NONE')events.push({type:'STOPPED',pathIndex:path.length-1,reason:stop});
 return {accepted:true,rejectReason:null,previousState:{...s},nextState:{x,y,gravity:d,keyMask,moves:s.moves+1,outcome},path,events,stopReason:stop};
}
export function stars(n,m){if(!Number.isSafeInteger(n)||!Number.isSafeInteger(m)||m<1||n<m)throw Error('ERR-10');let delta=n-m;return delta===0?3:delta<=3?2:1;}
