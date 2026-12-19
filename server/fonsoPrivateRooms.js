// Opt-in guest rooms for FONSO. No accounts, profiles, purchases, chat or database writes.
// Existing signed-in rooms cannot be joined through this capability.
const {randomInt}=require('node:crypto');
const CAPABILITY='fonso-private-rooms-v1';
const TTL=12*60*60*1000;
const modes=new WeakMap();
function familyRooms(rooms,{enabled=process.env.FONSO_PRIVATE_ROOMS_ENABLED==='true',now=Date.now}={}){
  let state=modes.get(rooms);
  if(!state){state={global:new Map(),sockets:new WeakMap()};modes.set(rooms,state);}
  function sweep(){for(const [code,r] of rooms)if(r.fonsoGuest===true&&now()>=r.expiresAt)rooms.delete(code);}
  function rate(ws,kind,limit,total){
    const t=now(), period=60000;
    let per=state.sockets.get(ws);if(!per)state.sockets.set(ws,per=new Map());
    for(const [map,max] of [[per,limit],[state.global,total]]){
      let item=map.get(kind);
      if(!item||t-item.at>=period){item={at:t,count:0};map.set(kind,item);}
      if(++item.count>max)throw Error('Too many room requests. Try again in a minute.');
    }
  }
  function requested(payload){return Array.isArray(payload?.capabilities)&&payload.capabilities.includes(CAPABILITY);}
  function permit(payload){const isGuest=requested(payload);if(isGuest&&!enabled)throw Error('Across-device play is not available on this server yet. Please try local play.');return isGuest;}
  function match(room,isGuest){if(!room||!!room.fonsoGuest!==isGuest||isGuest&&now()>=room.expiresAt)throw Error('Room not found or expired. Ask your friend for a new code.');}
  function fresh(ws){
    sweep();rate(ws,'create',4,40);
    if([...rooms.values()].filter(r=>r.fonsoGuest).length>=400)throw Error('Private rooms are busy. Please try again later.');
    let code;do{code=String(randomInt(1000000)).padStart(6,'0');}while(rooms.has(code));
    return code;
  }
  function lookup(ws,code){sweep();rate(ws,'join',12,150);if(!/^\d{6}$/.test(String(code||'')))throw Error('Enter the six-digit room code.');}
  function mark(room){room.fonsoGuest=true;room.expiresAt=now()+TTL;return room;}
  return {enabled,permit,match,fresh,lookup,mark,sweep,requested};
}
module.exports={familyRooms,CAPABILITY};
