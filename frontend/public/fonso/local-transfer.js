/* Device-local migration. Never transfer sessions, wallets, entitlements, online rooms or raw game state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FonsoLocalTransfer=api;})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const SCHEMA='fonso-local-transfer-v1',LEGACY='xyz.arcticdominion.play',FONSO='antarcticgaming.co.fonso',PREFIX='arctic-play.v1.',MAX=256*1024;
 const GAMES=['dominion','xiangqi','shogi','sannin','sanguo','sanyou','yanyi'];
 const CATALOG=[...GAMES,'co-tu-lenh','shanshui'];
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
 const check=(v,m)=>{if(!v)throw Error(m);};
 const keys=(o,list)=>obj(o)&&Object.keys(o).every(k=>list.includes(k))&&list.every(k=>Object.hasOwn(o,k));
 const clone=v=>JSON.parse(JSON.stringify(v));
 const canon=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?'['+v.map(x=>canon(x)).join(',')+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}';
 const same=(a,b)=>canon(a)===canon(b);
 const size=v=>new TextEncoder().encode(v).length;
 const read=(store,key)=>{try{return JSON.parse(store.getItem(PREFIX+key));}catch{return null;}};
 function preferences(theme,favorites){check(['dark','light'].includes(theme),'Invalid theme');check(Array.isArray(favorites)&&favorites.length<=CATALOG.length&&favorites.every(x=>CATALOG.includes(x))&&new Set(favorites).size===favorites.length,'Invalid favourites');return{theme,favorites:[...favorites]};}
 function validateConfig(record,engine){
  check(keys(record,['id','mode','humans','teamMode','rulesProfile','actions']),'Invalid local match record');
  const id=record.id;check(GAMES.includes(id),'Unsupported local game');
  const seats=engine.seats(id);check(Array.isArray(seats)&&seats.length>=2&&seats.length<=4,'Invalid game seats');
  check(['hotseat','bots'].includes(record.mode),'Only local practice can be transferred');
  check(Array.isArray(record.humans)&&record.humans.every(s=>seats.includes(s))&&new Set(record.humans).size===record.humans.length,'Invalid local players');
  check(record.mode==='hotseat'?same([...record.humans].sort(),[...seats].sort()):record.humans.length===1,'Invalid local mode');
  if(id==='dominion')check(['2v2','free-for-all'].includes(record.teamMode)&&['chaturanga-long-dice-v1','retained-legacy'].includes(record.rulesProfile),'Invalid Chaturanga rules');
  else check(record.teamMode===null&&record.rulesProfile===null,'Unexpected rules variant');
  check(Array.isArray(record.actions)&&record.actions.length<=400,'Local match exceeds the replay limit');
  for(const action of record.actions){check(keys(action,['id','roll'])&&typeof action.id==='string'&&action.id.length>0&&action.id.length<=240,'Invalid action');check(action.roll===null||Array.isArray(action.roll)&&action.roll.length>=1&&action.roll.length<=2&&action.roll.every(n=>Number.isInteger(n)&&n>=1&&n<=6),'Invalid dice');}
 }
 function replay(record,engine){
  validateConfig(record,engine);let state=engine.initial(record.id,record.teamMode,record.rulesProfile),history=[],actionLog=[];
  for(const action of record.actions){
   check(!engine.finished(state),'A completed game cannot be transferred');
   const legal=engine.legal(record.id,state).find(x=>x.id===action.id);check(legal,'A replayed action is not legal');
   if(legal.kind==='roll'){
    check(record.id==='dominion'&&action.roll!==null,'Dice replay is incomplete');
    const range=record.rulesProfile==='chaturanga-long-dice-v1'?[2,3,4,5]:[1,2,3,4,5,6];
    check(action.roll.every(n=>range.includes(n)),'Invalid dice for this ruleset');
    check(action.roll.length===(record.rulesProfile==='chaturanga-long-dice-v1'?2:legal.raw?.count===1?1:2),'Invalid dice count');
   }else check(action.roll===null,'Unexpected dice for this move');
   history.push(clone(state));if(history.length>40)history.shift();
   state=engine.apply(record.id,state,action.id,action.roll);actionLog.push(action.id);
  }
  check(!engine.finished(state),'A completed game cannot be transferred');
  return {state,history,actionLog};
 }
 function encodeMatch(saved,id,engine){
  check(obj(saved)&&saved.id===id&&obj(saved.state)&&Array.isArray(saved.actionLog)&&Array.isArray(saved.history),'Unrecognised practice record');
  check(!engine.finished(saved.state),'Completed matches stay in the original app');
  const record={id,mode:saved.mode,humans:clone(saved.humans),teamMode:id==='dominion'?saved.state.teamMode:null,rulesProfile:id==='dominion'?(saved.state.rulesProfile==='chaturanga-long-dice-v1'?'chaturanga-long-dice-v1':'retained-legacy'):null,actions:[]};
  const logs=saved.actionLog;check(logs.length<=400&&logs.every(x=>typeof x==='string'),'Replay unavailable');
  let state=engine.initial(id,record.teamMode,record.rulesProfile);
  for(let i=0;i<logs.length;i++){
   const action=engine.legal(id,state).find(x=>x.id===logs[i]);check(action,'Saved action history cannot be replayed');let roll=null;
   if(action.kind==='roll'){
    // The original retains the last 40 states. Do not guess missing historical dice.
    const offset=logs.length-saved.history.length,next=i+1===logs.length?saved.state:saved.history[i+1-offset];
    check(i>=offset&&next&&Array.isArray(next.mobileLastRoll?.values),'Historical dice unavailable');roll=[...next.mobileLastRoll.values];
   }
   record.actions.push({id:action.id,roll});state=engine.apply(id,state,action.id,roll);
  }
  const reconstructed=replay(record,engine);check(same(reconstructed.state,saved.state),'Saved board differs from its verified replay');return record;
 }
 function createExport(store,engine){
  const favorites=read(store,'favorites');const payload={schema:SCHEMA,source:LEGACY,preferences:preferences(read(store,'theme')==='light'?'light':'dark',Array.isArray(favorites)?favorites.filter((x,i)=>CATALOG.includes(x)&&favorites.indexOf(x)===i):[]),matches:[]},skipped=[];
  for(const id of GAMES){const saved=read(store,'practice.'+id);if(!saved)continue;try{const record=encodeMatch(saved,id,engine);payload.matches.push(record);if(size(JSON.stringify(payload))>MAX){payload.matches.pop();skipped.push(id+': file limit');}}catch(e){skipped.push(id+': '+e.message);}}
  return {payload,skipped};
 }
 function parseTransfer(text,engine){
  check(typeof text==='string'&&size(text)<=MAX,'Transfer file is too large');const value=JSON.parse(text);
  check(keys(value,['schema','source','preferences','matches'])&&value.schema===SCHEMA&&value.source===LEGACY,'Unrecognised transfer file');
  check(keys(value.preferences,['theme','favorites']),'Invalid preferences');const prefs=preferences(value.preferences.theme,value.preferences.favorites);
  check(Array.isArray(value.matches)&&value.matches.length<=GAMES.length,'Invalid match list');const seen=new Set(),matches=[];
  for(const record of value.matches){check(!seen.has(record?.id),'Duplicate local game');const restored=replay(record,engine);seen.add(record.id);matches.push({record,restored});}
  return {preferences:prefs,matches};
 }
 function importTransfer(text,engine,store,uuid,approve){
  const data=parseTransfer(text,engine),writes=[['theme',data.preferences.theme],['favorites',data.preferences.favorites]],skipped=[];
  for(const {record,restored} of data.matches){const key='practice.'+record.id;if(read(store,key)!==null){skipped.push(record.id);continue;}writes.push([key,{id:record.id,matchId:uuid(),...restored,mode:record.mode,humans:[...record.humans],guide:false,progressEligible:false,migratedLocal:true}]);}
  const count=writes.length-2;if(!approve({count,skipped,preferences:data.preferences}))return {cancelled:true,count:0,skipped};
  const prior=new Map();try{for(const [key,value] of writes){const full=PREFIX+key;prior.set(full,store.getItem(full));store.setItem(full,JSON.stringify(value));}}catch(error){for(const [key,value] of prior){try{value===null?store.removeItem(key):store.setItem(key,value);}catch{}}throw Error('Could not save the transfer. Existing matches were not intentionally replaced.');}
  return {cancelled:false,count,skipped};
 }
 let engine=null,pending=false;
 const api={createExport,parseTransfer,importTransfer,replay,encodeMatch,setEngine(value){engine=value;},
  export(){try{check(engine,'Game engine is not ready');const {payload,skipped}=createExport(localStorage,engine);const note=skipped.length?'\n\nThese saves stay only in the old app:\n'+skipped.join('\n'):'';if(!confirm('Export theme, favourites and '+payload.matches.length+' verified local practice match(es)? Account details and online rooms are excluded.'+note+'\nKeep the old app installed.'))return;check(window.Android?.exportLocalTransfer?.(JSON.stringify(payload)),'Open this in the legacy transfer build.');}catch(e){alert(e.message);}},
  import(){try{check(engine,'Game engine is not ready');pending=true;if(!window.Android?.importLocalTransfer?.()){pending=false;throw Error('Open this in FONSO on Android.');}}catch(e){alert(e.message);}},
  receive(encoded){if(!pending)return;pending=false;try{check(typeof encoded==='string'&&encoded.length<=Math.ceil(MAX*4/3)+4,'Invalid transfer');const text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)));const result=importTransfer(text,engine,localStorage,()=>window.Android?.newUuid?.()||crypto.randomUUID(),({count,skipped})=>confirm('Restore theme and favourites, plus '+count+' verified local practice match(es)? Imported matches are non-competitive and cannot earn progression. '+(skipped.length?'Existing saves are kept: '+skipped.join(', ')+'. ':'')+'FONSO will reopen.'));if(!result.cancelled){alert('Local transfer saved. Your existing account and collectibles are restored separately by signing in.');location.reload();}}catch(e){alert('Transfer rejected: '+e.message);}}};
 if(typeof window!=='undefined')window.fonsoLocalTransferReceive=value=>api.receive(value);
 return api;
});
