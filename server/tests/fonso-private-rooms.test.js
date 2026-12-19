require("./fonso-private-rooms-fixtures.cjs");
const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createArcticPlayService}=require('../arcticPlayService');
const engine=require('../arcticPlayGames.cjs');
const {EventEmitter}=require('node:events');
const Module=require('node:module'),load=Module._load;
// Simulate the optional signed-proof service ONLY for the Commander Chess guest-room tests.
// Existing move engine, base room dispatch, token checks, seat selection and setup validation are real.
Module._load=function(id,parent,isMain){if(id==='./coTuLenhProofs'&&parent?.filename.endsWith('/coTuLenhService.js'))return {createCoTuLenhProofs:()=>({capability:'proof-test',summary:()=>({available:false}),attach(){throw Error('Guest must not attach proof')},dispatch(){throw Error('Guest must not call signed proof')},close:async()=>{}})};return load.apply(this,arguments)};
const {createCoTuLenhService}=require('../coTuLenhService');
const ctl=require('../coTuLenhEngine.cjs');
const {CAPABILITY}=require('../fonsoPrivateRooms');
const capabilities=[CAPABILITY,'chaturanga-long-dice-v1','dominion-teams-v1','shanshui-antarctic-v1'];
function harness(enabled=true){
 const rooms=new Map(),saved=[];let serial=0;
 const opts={rooms,send:(ws,p)=>ws.packets.push(p),ok:(ws,id,type,payload)=>ws.packets.push({requestId:id,type,payload}),fail:(ws,id,message)=>ws.packets.push({requestId:id,type:'error',payload:{message}}),saveRoomSafe:async r=>saved.push(structuredClone(r)),guestOptions:{enabled}};
 const ap=createArcticPlayService({...opts,requireLogin:true}),co=createCoTuLenhService(opts);
 const make=()=>{let ws=new EventEmitter();ws.readyState=1;ws.packets=[];return {ws,session:{playerId:randomUUID(),capabilities}}};
 async function call(c,type,p={},override){const req=String(++serial);let target=type.startsWith('ctl_')?co:ap;await target.dispatch(c.ws,req,type,{...c.session,...p,...override});const answer=c.ws.packets.find(x=>x.requestId===req);assert(answer);return answer;}
 async function good(c,type,p){const r=await call(c,type,p);assert.notEqual(r.type,'error',r.payload.message);return r.payload;}
 return {rooms,saved,ap,co,make,call,good,close(){ap.close();co.close()}};
}
const tableIds=['dominion','xiangqi','shogi','sannin','sanguo','sanyou','yanyi','shanshui','shanshui-2v2'];
for(const tableId of tableIds)test(tableId+' guest room, full-seat joins, legal turns, reconnect and no data writes',async t=>{
 const h=harness();t.after(()=>h.close());const {good,call,make}=h;const def=engine.game(tableId),players=Array.from({length:def.players},make);
 let code;
 for(const [i,c] of players.entries()){
  const a=await good(c,i?'ap_room_join':'ap_room_create',{tableId,roomCode:code,seat:def.seats[i],name:'DO NOT TRANSMIT USER NAME',...(tableId==='dominion'?{teamMode:'2v2',rulesProfile:'chaturanga-long-dice-v1'}:{})});
  code=a.room.roomCode;assert.match(code,/^\d{6}$/);assert(!JSON.stringify(a.room).includes('DO NOT TRANSMIT'));
  c.session.roomCode=code;c.session.seatToken=a.seatToken;c.seat=def.seats[i];
  await good(c,'ap_room_ready',{ready:true});
 }
 const host=players[0],room=h.rooms.get(code);
 assert.equal((await call(host,'ap_room_chat',{text:'personal information'})).type,'error');
 assert.equal((await call(host,'ap_room_get',{verifyStored:true})).type,'error');
 assert.equal((await call(host,'ap_room_get',{seatToken:'f'.repeat(64)})).type,'error');
 assert.equal((await call(host,'ap_room_get',{},{capabilities:[],cloudSession:'fixture-account-legacy'})).type,'error');
 await good(host,'ap_room_start');
 const moves=[];
 for(let k=0;k<Math.max(8,def.players*2);k++){
  const seat=engine.turn(room.gameState),c=players.find(p=>p.seat===seat);assert(c,seat);
  const legal=engine.actions(tableId,room.gameState);assert(legal.length);
  const act=legal.find(a=>a.kind==='roll')||legal.find(a=>a.kind==='move')||legal.find(a=>a.kind==='pass')||legal[0];
  let rev=room.revision;
  if(k===0){const wrong=players.find(p=>p!==c);assert.equal((await call(wrong,'ap_game_action',{revision:rev,actionId:act.id})).type,'error');}
  if(k===3){h.ap.disconnected(c.ws);c.ws.readyState=3;c.ws=make().ws;const restored=await good(c,'ap_room_get');assert.equal(restored.room.revision,rev);assert.deepEqual(restored.room.gameState,room.gameState);}
  const a=await good(c,'ap_game_action',{revision:rev,actionId:act.id});
  assert.equal(a.room.revision,rev+1);assert.equal((await call(c,'ap_game_action',{revision:rev,actionId:act.id})).type,'error');
  for(const peer of players){const last=peer.ws.packets.filter(p=>p.type==='ap_room_update').at(-1);assert(last);assert.equal(last.payload.room.revision,room.revision);assert.deepEqual(last.payload.room.gameState,room.gameState);}
  moves.push(seat);
 }
 assert(new Set(moves).size>1,'turn must pass');
 assert.equal(h.saved.length,0);assert.equal(room.fairEnabled,false);assert.deepEqual(room.chat,[]);
 console.log(tableId+' seats: '+moves.join(' → '));
});
test('Commander Chess: numeric codes, automatic open seat, server turn validation, reconnect, no persistence',async t=>{
 const h=harness();t.after(()=>h.close());const a=h.make(),b=h.make(),{call,good}=h;
 const token1='a'.repeat(64),token2='b'.repeat(64);
 for(const c of [a,b]){c.session.rulesVersion=ctl.VERSION;}
 const create=await good(a,'ctl_room_create',{team:'red',token:token1,name:'not permitted',mode:ctl.DEFAULT_PROFILE});const code=create.room.roomCode;
 assert.match(code,/^\d{6}$/);assert.equal(create.room.seats.red.name,'red commander');
 const preview=await good(b,'ap_room_preview',{roomCode:code});assert.equal(preview.tableId,'co-tu-lenh');
 const join=await good(b,'ctl_room_join',{team:'red',roomCode:code,token:token2,name:'not permitted'});assert.equal(join.team,'blue');
 Object.assign(a.session,{roomCode:code,token:token1});Object.assign(b.session,{roomCode:code,token:token2});
 assert.equal((await call(b,'ctl_room_sync',{token:'c'.repeat(64)})).type,'error');
 assert.equal((await call(b,'ctl_room_sync',{},{capabilities:[]})).type,'error');
 await good(a,'ctl_room_start');const room=h.rooms.get(code);let seats=[];
 for(let i=0;i<6;i++){let c=room.gameState.turn==='red'?a:b;let wrong=c===a?b:a;let rev=room.revision;let move=ctl.allLegalActions(room.gameState)[0];assert(move);
  assert.equal((await call(wrong,'ctl_game_action',{revision:rev,action:move})).type,'error');
  if(i===2){c.ws.readyState=3;c.ws.emit('close');c.ws=h.make().ws;let sync=await good(c,'ctl_room_sync');assert.equal(sync.room.revision,rev);}
  const next=await good(c,'ctl_game_action',{revision:rev,action:move});assert.equal(next.room.revision,rev+1);
  assert.equal((await call(c,'ctl_game_action',{revision:rev,action:move})).type,'error');seats.push(c===a?'red':'blue');
 }
 assert(new Set(seats).size>1);assert.equal(h.saved.length,0);console.log('Commander Chess: '+seats.join(' → '));
});
test('Default off flag, non-guest account requirement, expiry and code validation',async t=>{
 const off=harness(false);t.after(()=>off.close());let c=off.make();assert.equal((await off.call(c,'ap_room_create',{tableId:'shogi'})).type,'error');assert.equal((await off.call(c,'ctl_room_create',{rulesVersion:ctl.VERSION,token:'a'.repeat(64)})).type,'error');
 const h=harness();t.after(()=>h.close());c=h.make();assert.equal((await h.call(c,'ap_room_create',{tableId:'shogi'},{capabilities:[]})).type,'error');
 assert.equal((await h.call(c,'ap_room_preview',{roomCode:'ABCD23'})).type,'error');
 let a=await h.good(c,'ap_room_create',{tableId:'shogi'});h.rooms.get(a.room.roomCode).expiresAt=0;assert.equal((await h.call(c,'ap_room_preview',{roomCode:a.room.roomCode})).type,'error');assert.equal(h.rooms.size,0);
});
