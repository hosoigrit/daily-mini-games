import {DATA} from './data.mjs';
import {MAX, stars} from './engine.mjs';

export const KEY = 'daily-mini-games:0013:save';
const LOCK = KEY + '-lock';
const stageIds = DATA.stages.map(stage => stage.id);
const storyIds = ['EVT-01','EVT-02','EVT-04','EVT-05','EVT-06','EVT-07','EVT-08','EVT-09','EVT-10','EVT-11'];
const supplements = ['SUP-01','SUP-02','SUP-03'];
export const settingIds = ['soundEnabled','soundVolume','reducedMotion'];
const ids = [...stageIds,...storyIds,'main',...supplements,...settingIds];
const emptyStamp = () => ({revision:0,lastIntentId:null});
const record = (keys, value) => Object.fromEntries(keys.map(key => [key,value(key)]));
const own = Object.hasOwn;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const hex = value => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
const stringify = JSON.stringify;
const fail = code => {throw Error(code);};
const defaults = reducedMotion => ({soundEnabled:true,soundVolume:.5,reducedMotion});
const dependencies = {
  'EVT-02':['EVT-01'],main:['EVT-01','EVT-02'],
  'EVT-04':['S05','main'],'EVT-05':['S05','EVT-04'],
  'EVT-06':['S10','EVT-05'],'EVT-07':['S10','EVT-06'],
  'EVT-08':['S15','EVT-07'],'EVT-09':['S15','EVT-08'],
  'EVT-10':['S20','EVT-09'],'EVT-11':['EVT-10'],
  'SUP-01':['S05','EVT-05'],'SUP-02':['S10','EVT-07'],'SUP-03':['S13'],
};
const unmet = (snapshot,id) => (dependencies[id] ?? []).filter(key =>
  stageIds.includes(key) ? !own(snapshot.progress.clearedStages,key) :
    !['COMPLETED','SKIPPED'].includes(snapshot.story[key] ?? snapshot.tutorial.main));
const validSetting = (id,value) => id === 'soundVolume'
  ? Number.isFinite(value) && value >= 0 && value <= 1 : typeof value === 'boolean';

// Parse with the native grammar first, then check decoded member names per object.
function parse(raw){
  const value = JSON.parse(raw);
  const stack = [];
  for(const match of raw.matchAll(/"(?:[^"\\]|\\.)*"|[{}\[\]]/gs)){
    const token = match[0];
    if(token === '{') stack.push(new Set());
    else if(token === '[') stack.push(null);
    else if(token === '}' || token === ']') stack.pop();
    else if(stack.at(-1) && /^\s*:/.test(raw.slice(match.index+token.length))){
      const key = JSON.parse(token);
      if(stack.at(-1).has(key)) fail('DUPLICATE_KEY');
      stack.at(-1).add(key);
    }
  }
  return value;
}
function project(input, reducedMotion = false){
  if(!object(input) || input.schemaVersion !== 1 || input.gameId !== 'GAME-0013') fail('INVALID_SNAPSHOT');
  const reasons = new Set(), excluded = new Set();
  function mark(reason, entities = []){
    reasons.add(reason);
    entities.forEach(entity => excluded.add(entity));
  }
  function structure(parent,key,fields,entities){
    if(!own(parent,key)){mark('MISSING_FIELD',entities);return null;}
    const value = parent[key];
    if(!object(value)){mark('INVALID_VALUE',entities);return null;}
    if(Object.keys(value).some(field => !fields.includes(field))) mark('UNKNOWN_FIELD');
    return value;
  }
  function field(parent,key,valid,fallback){
    if(!parent) return fallback;
    if(!own(parent,key)){mark('MISSING_FIELD',[key]);return fallback;}
    if(!valid(parent[key])){mark('INVALID_VALUE',[key]);return fallback;}
    return parent[key];
  }
  if(Object.keys(input).some(key => !['schemaVersion','gameId','progress','story','tutorial','settings'].includes(key))) fail('UNKNOWN_SNAPSHOT_FIELD');
  const progress = structure(input,'progress',['clearedStages'],stageIds);
  const source = progress && structure(progress,'clearedStages',stageIds,stageIds);
  const clearedStages = {};
  stageIds.forEach((id,index) => {
    if(!source || !own(source,id)) return;
    const value = structure(source,id,['bestMoves','bestStars'],[id]);
    const optimal = DATA.stages[index].optimal;
    if(!value) return;
    if(!own(value,'bestMoves')){mark('MISSING_FIELD',[id]);return;}
    if(!integer(value.bestMoves) || value.bestMoves < optimal){mark('INVALID_VALUE',[id]);return;}
    const bestStars = stars(value.bestMoves,optimal);
    if(!own(value,'bestStars')) mark('MISSING_FIELD',[id]);
    else if(![1,2,3].includes(value.bestStars)) mark('INVALID_VALUE',[id]);
    if(value.bestStars !== bestStars) mark('STAR_CORRECTED',[id]);
    if(index && !own(clearedStages,stageIds[index-1])){mark('NONPREFIX_CLEAR',[id]);return;}
    clearedStages[id] = {bestMoves:value.bestMoves,bestStars};
  });
  const storySource = structure(input,'story',storyIds,storyIds);
  const tutorialSource = structure(input,'tutorial',['main','supplementary'],['main',...supplements]);
  const supSource = tutorialSource && structure(tutorialSource,'supplementary',supplements,supplements);
  const settingsSource = structure(input,'settings',settingIds,settingIds);
  const history = (parent,id,initial) => field(parent,id,value => [initial,'COMPLETED','SKIPPED'].includes(value),initial);
  const story = record(storyIds,id => history(storySource,id,'NOT_SEEN'));
  const tutorial = {main:history(tutorialSource,'main','NOT_STARTED'),supplementary:record(supplements,id => history(supSource,id,'NOT_STARTED'))};
  const first = defaults(reducedMotion);
  const settings = record(settingIds,id => field(settingsSource,id,value => validSetting(id,value),first[id]));
  const snapshot = {schemaVersion:1,gameId:'GAME-0013',progress:{clearedStages},story,tutorial,settings};
  for(const id of [...storyIds.slice(0,2),'main',...storyIds.slice(2),...supplements]){
    const target = storyIds.includes(id) ? story : id === 'main' ? tutorial : tutorial.supplementary;
    if(['COMPLETED','SKIPPED'].includes(target[id]) && unmet(snapshot,id).length){
      target[id] = target === story ? 'NOT_SEEN' : 'NOT_STARTED';
      mark('FUTURE_HISTORY',[id]);
    }
  }
  return {snapshot,reasonCodes:[...reasons].sort(),excludedEntityIds:[...excluded].sort()};
}
const blank = reducedMotion => ({
  schemaVersion:1,gameId:'GAME-0013',progress:{clearedStages:{}},
  story:record(storyIds,()=> 'NOT_SEEN'),
  tutorial:{main:'NOT_STARTED',supplementary:record(supplements,()=> 'NOT_STARTED')},
  settings:defaults(reducedMotion),
});
const entity = (s,id) => stageIds.includes(id) ? s.progress.clearedStages :
  storyIds.includes(id) ? s.story : id === 'main' ? s.tutorial :
    supplements.includes(id) ? s.tutorial.supplementary : s.settings;
const same = (a,b) => stringify(a) === stringify(b);
const rank = value => ['SKIPPED','COMPLETED'].indexOf(value);
const dominates = (id,a,b) => stageIds.includes(id) ? !b || !!a && a.bestMoves <= b.bestMoves : rank(a) >= rank(b);
const envelope = (incarnation,snapshot,quarantine = null) => ({
  formatVersion:2,incarnation,revision:0,snapshot,stamps:record(ids,emptyStamp),quarantine,
});
const capacity = (raw,isolated) => KEY.length+raw.length <= (isolated ? 262144 : 32768);
const exact = (value,keys) => object(value) && Object.keys(value).length === keys.length && keys.every(key => own(value,key));
const validIntentId = value => typeof value === 'string' && /^[0-9a-f]{32}:[1-9][0-9]{0,15}$/.test(value) && integer(Number(value.split(':')[1]));
function inspect(raw){
  if(!capacity(raw,true)) fail('CAPACITY');
  const data = parse(raw);
  if(!object(data)) fail('INVALID_SAVE');
  if(!own(data,'formatVersion')){
    if(raw.length > 65536) fail('CAPACITY');
    return {version:1,...project(data)};
  }
  if(data.formatVersion !== 2 || !exact(data,['formatVersion','incarnation','revision','snapshot','stamps','quarantine']) ||
    !hex(data.incarnation) || !integer(data.revision) || !exact(data.stamps,ids)) fail('INVALID_ENVELOPE');
  if(!capacity(raw,data.quarantine !== null)) fail('CAPACITY');
  const revisions = new Set(), intentIds = new Set();
  const stamps = record(ids,id => {
    const stamp = data.stamps[id];
    if(!exact(stamp,['revision','lastIntentId']) || !integer(stamp.revision) || stamp.revision > data.revision ||
      (stamp.revision === 0 ? stamp.lastIntentId !== null : !validIntentId(stamp.lastIntentId) ||
        revisions.has(stamp.revision) || intentIds.has(stamp.lastIntentId))) fail('INVALID_STAMP');
    if(stamp.revision){revisions.add(stamp.revision);intentIds.add(stamp.lastIntentId);}
    return {revision:stamp.revision,lastIntentId:stamp.lastIntentId};
  });
  if(data.revision && !revisions.has(data.revision)) fail('INVALID_REVISION');
  const projected = project(data.snapshot);
  const normalized = {...envelope(data.incarnation,projected.snapshot,data.quarantine),revision:data.revision,stamps};
  if(!same(Object.keys(normalized),Object.keys(data)) || !same(stamps,data.stamps) ||
    !same(Object.keys(stamps),Object.keys(data.stamps))) fail('NONCANONICAL');
  // Reject contradictory source stamps before the repairable-snapshot branch.
  // Inspect the source, not the projection: legitimate projection may exclude
  // a present but invalid/nonprefix record or a resolved future history.
  for(const id of ids){
    if(!stamps[id].revision || settingIds.includes(id)) continue;
    if(stageIds.includes(id)){
      const source = data.snapshot?.progress?.clearedStages;
      if(!object(source) || !own(source,id)) fail('INVALID_STAMP');
    }else{
      const source = storyIds.includes(id) ? data.snapshot?.story :
        id === 'main' ? data.snapshot?.tutorial : data.snapshot?.tutorial?.supplementary;
      if(!object(source) || !own(source,id) || rank(source[id]) < 0) fail('INVALID_STAMP');
    }
  }
  if(projected.reasonCodes.length){
    if(data.quarantine !== null || raw.length > 65536) fail('INVALID_ISOLATED_SAVE');
    return {version:2,...projected};
  }
  for(const id of ids){
    const value = entity(projected.snapshot,id)[id];
    if(stamps[id].revision && !settingIds.includes(id) && (!value || rank(value) < 0 && !stageIds.includes(id))) fail('INVALID_STAMP');
  }
  if(stringify(normalized) !== raw) fail('NONCANONICAL');
  return {data:normalized};
}
async function digest(raw,crypto){
  const bytes = new Uint8Array(raw.length*2), view = new DataView(bytes.buffer);
  for(let i=0;i<raw.length;i++) view.setUint16(i*2,raw.charCodeAt(i),true);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
async function isolation(raw,found,crypto){
  return {rawOriginal:raw,rawSHA256:await digest(raw,crypto),reasonCodes:found.reasonCodes,
    excludedEntityIds:found.excludedEntityIds,sourceFormatVersion:found.version};
}
async function verified(raw,crypto){
  const found = inspect(raw), q = found.data?.quarantine;
  if(q !== undefined && q !== null){
    if(!object(q) || typeof q.rawOriginal !== 'string' || q.rawOriginal.length > 65536) fail('INVALID_QUARANTINE');
    const origin = inspect(q.rawOriginal);
    if(!origin.reasonCodes?.length || !same(q,await isolation(q.rawOriginal,origin,crypto))) fail('INVALID_QUARANTINE');
    for(const id of ids){
      const a = entity(found.data.snapshot,id)[id], b = entity(origin.snapshot,id)[id];
      if(found.data.stamps[id].revision === 0 ? !same(a,b) : !settingIds.includes(id) && !dominates(id,a,b)) fail('REPAIR_REGRESSION');
    }
  }
  return found;
}

export function createSave({storage,locks,crypto,reducedMotion = false}){
  const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  let observed = null, writer, sequence = 0, stopped = false, busy = false;
  const generations = new Set(), queue = [], held = [];
  function read(){
    for(let i=0;i<storage.length;i++) if(storage.key(i)?.startsWith(KEY+':writer:')) fail('LEGACY_WRITER');
    return storage.getItem(KEY);
  }
  function locked(operation){
    if(!locks?.request) fail('NO_LOCKS');
    const controller = new AbortController();
    let expired = false;
    const deadline=performance.now()+2000;
    const timer = setTimeout(()=>{expired=true;controller.abort();},2000);
    return Promise.resolve().then(()=>locks.request(LOCK,{mode:'exclusive',signal:controller.signal},()=>{
      if(expired || performance.now()>=deadline) fail('LOCK_TIMEOUT');
      clearTimeout(timer);
      return operation();
    })).finally(()=>clearTimeout(timer));
  }
  function newEnvelope(snapshot,q){
    const incarnation = random();
    if(generations.has(incarnation)) fail('INCARNATION_COLLISION');
    return envelope(incarnation,snapshot,q);
  }
  function adopt(data){
    if(observed && observed.incarnation !== data.incarnation && generations.has(data.incarnation)) fail('STALE_GENERATION');
    if(observed?.incarnation === data.incarnation &&
      (observed.revision > data.revision || !same(observed.quarantine,data.quarantine) ||
       observed.revision === data.revision && !same(observed,data))) fail('SAVE_REGRESSION');
    generations.add(data.incarnation);
    observed = structuredClone(data);
    return data;
  }
  function write(old,data){
    const raw = stringify(data);
    if(!capacity(raw,data.quarantine !== null) || !inspect(raw).data) fail('CAPACITY');
    try{storage.setItem(KEY,raw);}catch{}
    let actual;
    try{actual=read();}catch{return 'UNKNOWN';}
    if(actual === raw){adopt(data);return 'COMMITTED';}
    return actual === old ? 'FAILED_UNSAVED' : 'UNKNOWN';
  }
  const result = (status,extra={}) => ({status,...extra});
  // Rechecking never initializes or repairs storage.
  // Share the revision only across deferred entries. Advance it only after our own commit.
  const recovery = () => [...queue,...held].find(entry=>entry.intent.guard)?.intent.guard;
  function matches(data,guard){
    return data && data.incarnation===guard.incarnation && data.revision===guard.revision;
  }
  async function load(confirm,readOnly=false){
    try{
      const raw = await locked(()=>read());
      const found = raw === null ? null : await verified(raw,crypto);
      if(recovery() && !matches(found?.data,recovery())) return result('RECOVERY_CONFLICT');
      if(readOnly && !found?.data) return result('READ_BLOCKED');
      if(found && !found.data && !confirm) return result('CONFIRM_REQUIRED',{raw,...found});
      if(confirm && confirm.raw !== raw) return result('STALE_CONFIRMATION');
      const q = found?.reasonCodes?.length ? await isolation(raw,found,crypto) : null;
      return await locked(()=>{
        if(read() !== raw) return result('STALE_READ');
        if(found?.data) return result('LOADED',{data:structuredClone(adopt(found.data))});
        if(raw === null && observed) fail('SAVE_MISSING');
        const data = newEnvelope(found?.snapshot ?? blank(reducedMotion),q);
        const status = write(raw,data);
        return result(status,status === 'COMMITTED' ? {data:structuredClone(data)} : {});
      });
    }catch(error){return result('ERROR',{reason:error.message});}
  }
  async function apply(intent){
    try{
      const raw = await locked(()=>read());
      if(raw === null) fail('SAVE_MISSING');
      const {data} = await verified(raw,crypto);
      if(!data) fail('SAVE_NEEDS_CONFIRMATION');
      return await locked(()=>{
        if(read() !== raw) return result('STALE_READ');
        if(intent.guard && !matches(data,intent.guard)) return result('RECOVERY_CONFLICT');
        adopt(data);
        const {id,value,expected,incarnation,intentId} = intent;
        if(data.incarnation !== incarnation) return result('STALE_INCARNATION');
        const old = entity(data.snapshot,id)[id], stamp = data.stamps[id];
        const missing = stageIds.includes(id)
          ? stageIds.slice(0,stageIds.indexOf(id)).filter(key=>!own(data.snapshot.progress.clearedStages,key))
          : unmet(data.snapshot,id);
        if(missing.length) return result('DEPENDENCY_MISSING',{missing});
        const owner = ids.find(key=>data.stamps[key].lastIntentId === intentId);
        if(owner) return result(owner === id && same(old,value) ? 'CONFIRMED' : 'ERROR');
        if(settingIds.includes(id)){
          if(stamp.revision !== expected) return result(same(old,value) ? 'SATISFIED_UNKNOWN' : 'STALE_CONFLICT');
          if(same(old,value)) return result('NO_CHANGE');
        }else if(old && dominates(id,old,value)) return result('SATISFIED_UNKNOWN');
        if(data.revision === MAX) fail('MAX_REVISION');
        data.revision++;
        entity(data.snapshot,id)[id]=value;
        data.stamps[id]={revision:data.revision,lastIntentId:intentId};
        const status=write(raw,data);
        if(intent.guard && status==='COMMITTED') intent.guard.revision=data.revision;
        return result(status);
      });
    }catch(error){return result('ERROR',{reason:error.message});}
  }
  const terminal = ['COMMITTED','CONFIRMED','NO_CHANGE','SATISFIED_UNKNOWN'];
  async function drain(explicitLimit=0){
    if(busy || stopped) return;
    busy = true;
    try{
      while(queue.length && !stopped){
        const entry = queue[0];
        if(entry.intent.guard && entry.intent.sequence>explicitLimit) break;
        let outcome = await apply(entry.intent);
        if(outcome.status === 'STALE_READ') outcome = await apply(entry.intent);
        if(terminal.includes(outcome.status)) queue.shift();
        else if(['STALE_CONFLICT','DEPENDENCY_MISSING'].includes(outcome.status)) held.push({...queue.shift(),outcome});
        else stopped = true;
        entry.notify(outcome);
      }
    }finally{busy=false;}
  }
  function submit(changes,notify=()=>{},incarnation=observed?.incarnation,defer=false){
    if(!observed || stopped) return 'STOPPED';
    if(queue.length+held.length+changes.length > 64) return 'QUEUE_FULL';
    if(changes.some(({id})=>held.some(entry=>entry.intent.id===id && entry.outcome.status==='STALE_CONFLICT'))) return 'CONFLICT_HELD';
    if(sequence+changes.length > MAX){stopped=true;return 'MAX_INTENT';}
    if(!changes.every(({id,value,expected})=>ids.includes(id) && (settingIds.includes(id) ?
      validSetting(id,value) && integer(expected) : stageIds.includes(id) ?
        integer(value?.bestMoves) && value.bestMoves >= DATA.stages[stageIds.indexOf(id)].optimal &&
        value.bestStars === stars(value.bestMoves,DATA.stages[stageIds.indexOf(id)].optimal) :
        ['COMPLETED','SKIPPED'].includes(value)))) return 'INVALID_INTENT';
    try{writer ??= random();}catch{stopped=true;return 'ERROR';}
    const guard=recovery() ?? (defer ? {incarnation,revision:observed.revision} : undefined);
    queue.push(...changes.map(change=>({notify,intent:{...structuredClone(change),incarnation,guard,intentId:writer+':'+(++sequence),sequence}})));
    void drain();
    return 'QUEUED';
  }
  return {
    load,submit,needsRetry:()=>!!recovery(),
    current:()=>observed && structuredClone(observed),
    pending:()=>queue.length+held.length,
    discardConflicts:()=>{for(let i=held.length-1;i>=0;i--) if(held[i].outcome.status==='STALE_CONFLICT') held.splice(i,1);},
    retry:async()=>{
      if(busy) return;
      const limit=sequence;
      const latest=await load();
      if(!latest.data) return latest;
      if([...queue,...held].some(({intent})=>intent.incarnation!==latest.data.incarnation)) return result('STALE_INCARNATION');
      for(let i=held.length-1;i>=0;i--) if(held[i].outcome.status==='DEPENDENCY_MISSING') queue.push(held.splice(i,1)[0]);
      queue.sort((a,b)=>a.intent.sequence-b.intent.sequence);
      stopped=false;
      await drain(limit);
      return result(stopped?'STOPPED':'RECHECKED');
    },
    discard:()=>{if(!busy){queue.length=0;held.length=0;stopped=false;}},
  };
}
