/* FONSO / Lantern Harbor club • private Android pilot */
(function(W){
'use strict';
const R=W.FonsoRules, {halls,titles}=R, today=()=>new Date().toISOString().slice(0,10);
let scope='device', api={}, box=null, oldFocus, view='', active=null, busy=false, note='', draft='', broken=false;
const blank=()=>({v:1,solved:[],perfect:[],claimed:null,xp:0,daily:{},games:[],matches:0,requests:[],sent:[],inbox:[],weekly:[],saved:[],crest:'lantern',profile:false,metrics:[],mode:'turn'});
const clubKey=id=>'arctic-play.v1.fonso-club.1.'+id;
function load(id){
 try{
  let raw=localStorage.getItem(clubKey(id));if(!raw)return blank();
  let v=JSON.parse(raw);if(v.v!==1||!Array.isArray(v.solved)||!v.solved.every(i=>[0,1,2].includes(i))||
      !Array.isArray(v.games)||!v.daily||typeof v.daily!=='object'||
      !Number.isSafeInteger(v.xp)||v.xp<0)throw Error();
  for(const k of ['weekly','perfect','sent','inbox','saved','metrics'])if(!Array.isArray(v[k]))throw Error();
  return {...blank(),...v}
 }catch{broken=true;return blank()}
}
let data=load(scope);
function write(next){
 try{if(broken)throw Error();localStorage.setItem(clubKey(scope),JSON.stringify(next));data=next;W.dispatchEvent(new Event('fc-change'));return true}
 catch{note='Storage unavailable. Reopen after freeing space. No credit was saved.';return false}
}
function change(edit){let next=JSON.parse(JSON.stringify(data));edit(next);return write(next)}
function event(d,k){
 if(d.profile)d.metrics=[...d.metrics,{event:k,time:Date.now()}];if(d.metrics.length>1000)d.metrics=[...d.metrics.slice(0,200),...d.metrics.slice(-800)]
}
function log(k){if(data.profile)change(d=>event(d,k))}
function once(l,v,n=100){return [...l.filter(t=>t!==v),v].slice(-n)}
function dayXP(d,kind,id){
 let delta=R.tally(d,kind,id,today());
 for(const key of Object.keys(d.daily).sort().slice(0,-45))delete d.daily[key];
 return delta
}
function count(){return new Set(data.solved).size}
const key=()=>R.progressKey(data);
const name=id=>titles[id]||'the hall';
const weekN=()=>Math.floor((Date.now()-Date.UTC(2026,11,14))/604800000);
function week(){return 3+((weekN()*8)%21+21)%21}
function earned(){return key()?1:0}
function canUse(id){return halls.includes(id)&&api.ready&&api.halls.scope===scope&&!api.halls.allowed(id).open}
function choices(){return halls.filter(canUse)}
function switchTo(id){
 if(scope===id)return;
 close();let guest=scope==='device'&&id!=='device'?data:null;
 scope=id;broken=false;data=load(id);queueMicrotask(()=>W.dispatchEvent(new Event("fc-change")));
 if(guest&&guest.solved.length&&!guest.claimed&&!doingTransfer()){
  const a=guest.solved.filter(x=>[0,1,2].includes(x));
  if(a.length&&change(d=>{d.solved=[...new Set([...d.solved,...a])];d.perfect=[...new Set([...d.perfect,...guest.perfect.filter(x=>a.includes(x))])];if(guest.daily[today()]?.tactics?.length)dayXP(d,'tactic','welcome');d.migrated=true})){
    try{localStorage.setItem(clubKey('device'),JSON.stringify({...guest,solved:[],perfect:[],moved:true}))}catch{}
  }
 }
 function doingTransfer(){return guest?.moved||data.migrated||guest?.member}
}
function recordMatch(info){
 if(!info||!info.valid||!info.uid||data.games.includes(info.uid)||!Number.isSafeInteger(info.actions)||info.actions<4)return;
 let turn;
 if(info.id==='dominion'&&info.history)try{turn=R.bestTurn(info.history,info.end,info.player)}catch{}
 change(d=>{
  d.games=once(d.games,info.uid,1000);d.matches++;d.gamesByHall=once(d.gamesByHall||[],info.id,9);
  d.lastGame={title:info.id,xp:dayXP(d,'game',info.uid),id:info.uid};
  if(turn){d.turn={...turn,uid:info.uid};d.turns=[d.turn,...(d.turns||[]).filter(x=>x.code!==turn.code)].slice(0,4)}
  event(d,'match_finished')
 })
}
function bind(args){
 switchTo(args.scope);
 api=args;
 if(args.ready&&!data.member)change(d=>{d.member=true});
 if(args.finished)recordMatch(args.finished)
}
function markPuzzle(i){
 if(!Number.isInteger(i)||i<0||i>=36)return;
 change(d=>{dayXP(d,'tactic','piece'+i);d.lastPiece=i;event(d,'piece_solved')})
}
function offer(id){
 let locks=choices().length,keys=Number(api.keys||0)+earned();
 return R.pricing(locks,keys)
}
function hall(id){return scope===id&&halls.includes(data.claimed)?data.claimed:null}
function saveHall(id){
 if(!key()||!canUse(id)){note='This hall or key changed. Check your collection.';return hub()}
 if(!change(d=>{d.claimed=id;event(d,'key_spent')}))return hub();
 api.refresh?.();
 page('unlocked','The hall is yours',art(id)+
   para('You opened '+name(id)+' for play on this phone. Online rooms still check account access.')+
   btn('Play '+name(id),'play:'+id,'primary')+btn('Learn a piece','sample:'+id)+btn('Return to the club','hub'));
}
let loaded=false;
function preload(){
 if(loaded)return;loaded=true;
 for(const file of ['red-aurora-unicorn','red-war-mammoth','green-icebreaker','green-frost-king','pink-frost-king','red-frost-king','blue-frost-king','pasa/face-3','pasa/face-4','pasa/face-2','green-war-mammoth','green-snow-guard','red-icebreaker','green-aurora-unicorn','red-snow-guard']){
  const e=new Image();e.src=file.startsWith('pasa/')?'art/dominion/'+file+'.webp':file.endsWith('-snow-guard')?'art/chaturanga-final-four/pawns/'+file.split('-')[0]+'.webp':'art/chaturanga-final-four/figures/'+file+'.webp'
 }
}
function hook(kind,id){
 if(kind==='home'||kind==='entry')preload();
 const h=W.__AKReact.createElement;
 function act(t,cb,cls,children){return h('button',{type:'button',className:'fc-hook '+cls,onClick:cb,'aria-label':t},children||t)}
 if(W.FonsoRelease?.family&&kind!=='shop')return null;
 const n=count(),title=n<3?['Take the boat','Jump the guard','Two captures'][n]:key()?'Use your Lantern Key':'This week’s turn';
 const space=(k,heading,small,img,handler)=>act(heading,handler,k,[h('img',{key:'i',alt:'',src:img}),h('span',{key:'s'},h('strong',null,heading),h('small',null,small)),h('b',{key:'a','aria-hidden':true},'›')]);
 const img='art/chaturanga-final-four/figures/red-'+(n===1?'icebreaker':n===2?'war-mammoth':'aurora-unicorn')+'.webp';
 if(kind==='entry')return h('div',{className:'fc-entry'},act(n<3?'Play a turn · Free':key()?'1 key ready · View':'Open challenges',start,'fc-free'),act('Turn code',()=>importCode(),'fc-small'));
 if(kind==='home'){
   return h('div',{className:'fc-home-wrap'},space('fc-home',title,n<3?n+' of 3  ·  Earn a Lantern Key':key()?'Choose your next game':data.xp+' XP  ·  Play the club challenge',img,start),act('Club',()=>hub(),'fc-visit'))
 }
 if(kind==='passport')return space('fc-pass',data.xp+' XP  ·  My club',earned()?'A Lantern Key is ready':data.matches+' games  ·  Rewards and crests',crestSrc(),()=>profile());
 if(kind==='chats')return space('fc-inbox','Challenge a friend',data.inbox.length?data.inbox.length+' saved  ·  Compare your moves':'Same dice, same position','art/home-v1/join-friends.webp',()=>friends());
 if(kind==='result'){
  const last=data.lastGame?.id===id?data.lastGame:null;
  return h('div',{className:'fc-after'},last&&h('small',null,last.xp?'+'+last.xp+' XP  ·  '+data.xp+' total':'Game saved  ·  '+data.xp+' XP'),
    act(data.turn?.uid===id?'Send this turn':'Challenge a friend',()=>data.turn?.uid===id?sharePage(data.turn):friends(),'fc-compact'),
    act(count()<3?'Earn a key':'Weekly challenge',start,'fc-compact'))
 }
 if(kind==='lock'){
  const label='Try '+({sanyou:'Fire',sanguo:'a Horse',sannin:'a Lance',yanyi:'an Advisor'})[id]+' free';
  let number=Number(api.formations||0)%3;
  return h('div',{className:'fc-route'},
   act(label,()=>sample(id),'fc-compact'),
   key()?act('Use my tactics key',()=>confirmHall(id),'fc-gold'):
   count()<3?act(count()+'/3  ·  Earn a key',start,'fc-compact'):h('small',null,'Formations  '+number+'/3'))
 }
 if(kind==='access')return h('div',{className:'fc-route'},act('View access options',()=>access(id),'fc-compact'));
 if(kind==='shop'){
   // Marketplace marks are confined to the design preview until written brand-use clearance.
   const showMarks=W.FonsoRelease?.marketplaceLogos===true;
   const markets=[
     ['instamart','Swiggy Instamart'],['zepto','Zepto'],['blinkit','Blinkit'],
     ['amazon','Amazon'],['flipkart-minutes','Flipkart Minutes']
   ];
   return h('section',{className:'fc-shop','aria-label':'Physical board games'},
     h('div',{className:'fc-shop-intro'},h('h2',null,'Physical Board Games coming soon.'),h('p',null,'Planned marketplaces · availability not confirmed.')),
     h('ul',{className:'fc-marketplaces'+(showMarks?' fc-marketplaces-with-logos':''),'aria-label':'Planned marketplaces'},
       ...markets.map(([id,label])=>h('li',{key:id,className:'fc-marketplace'},
         showMarks&&h('div',{className:'fc-marketplace-logo'},h('img',{src:'art/marketplaces/'+id+'.png',alt:'',width:128,height:64,decoding:'async'})),
         h('strong',null,label)))),
     !W.FonsoRelease?.family&&act('Try the tabletop challenge',()=>table(),'fc-gold'));
 }
}
function crestSrc(){return 'art/passport-book-v2/'+({lantern:'lantern-chaturanga-new-winter',observatory:'lantern-sanyou-three-signals',river:'lantern-xiangqi-river',garden:'lantern-sannin-third-path'})[data.crest]+'.webp'}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'"':'&quot;','&':'&amp;' ,'<':'&lt;','>':'&gt;',"'":'&#39;'}[c]))}
const btn=(t,a,s='')=>'<button type="button" class="fc-btn '+s+'" data-do="'+esc(a)+'">'+esc(t)+'</button>';
const para=s=>'<p>'+esc(s)+'</p>';
const label=s=>'<div class="fc-eyebrow">'+esc(s)+'</div>';
const pair=(a,b)=>'<div class="fc-pair">'+a+b+'</div>';
const art=id=>'<img class="fc-scene" alt="" src="art/'+(id==='dominion'?'chaturanga-heritage-v1/cover':'prints/'+id)+'.webp">';
const tile=(id,title,sub,act)=>'<button type="button" class="fc-tile" data-do="'+esc(act)+'">'+art(id)+'<span><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></span><b>›</b></button>';
function close(){
 if(!box)return false;
 if(practiceRoot){practiceRoot.unmount();practiceRoot=null}let prev=box;box=null;active=null;view='';busy=false;draft='';note='';
 prev.close?.();prev.remove();if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true});return true
}
function page(id,title,html,eyebrow='LANTERN HARBOR',keep=false){
 if(practiceRoot){practiceRoot.unmount();practiceRoot=null}
 if(!box){
  oldFocus=document.activeElement;box=document.createElement('dialog');box.className='fc-dialog';box.setAttribute('aria-labelledby','fc-title');document.body.append(box);
  box.addEventListener('cancel',e=>{e.preventDefault();close()});
  box.addEventListener('click',e=>{const a=e.target.closest('[data-do]');if(a&&!busy)dispatch(a.dataset.do)});
  if(typeof box.showModal==='function')box.showModal();else box.setAttribute('open','');
 }
 const top=keep?box.querySelector('.fc-page')?.scrollTop:0;
 view=id;
 box.innerHTML='<div class="fc-shell" data-view="'+id+'"><header><div>'+label(eyebrow)+'<h2 id="fc-title">'+esc(title)+'</h2></div><button type="button" data-do="close" aria-label="Close club" class="fc-x">×</button></header><section class="fc-page">'+(note?'<div class="fc-notice" role="status">'+esc(note)+'</div>':'')+html+'</section></div>';
 box.querySelector('.fc-page').scrollTop=top||0;note='';
}
function start(){log('start_tactic');if(count()<3)return begin(R.exercise([0,1,2].find(n=>!data.solved.includes(n))),'course');if(key())return choose();return weekly()}
function hub(){
 const msg=count()<3?count()+' of 3 solved  ·  1 Lantern Key':key()?'Choose your hall':'Your key opened '+name(data.claimed);
 page('hub','The club',tile('dominion',count()<3?'Three Chaturanga turns':key()?'A key is ready':'Replay the three turns',msg,count()===3&&!key()?'course:0':'start')+
 tile('sanyou','Weekly challenge','Play on your own or pass the phone','week')+
 tile('xiangqi','Challenge a friend','Send a turn or enter a code','friends')+
 tile('shogi','Club Passport',data.xp+' XP  ·  Crests and achievements','profile')+
 pair(btn('Try a game','tour'),btn('Tabletop','table'))+
 (!api.ready?btn('Back to sign-in','close','link'):'')+btn('Review panel','pilot','link'))
}
function choose(){
 if(!api.ready)return page('key','You earned a key',art('sanyou')+para('Sign in to choose a locked hall. Your three solutions are saved on this phone. The key moves to the next account that signs in here.')+btn('Continue to Passport','close','primary')+btn('Preview all games','tour')+btn('Other challenges','hub'));
 if(!key())return hub();
 const options=choices();
 page('key','One key. Your choice.',para(options.length?'Select a hall to preview it. You will confirm before spending.':'All four halls are open right now. Keep the key for later.')+
   options.map((id,i)=>tile(id,name(id),['Try the Fire piece','Move the Horse','Learn the hex board','Explore the palace'][halls.indexOf(id)],'confirm:'+id)).join('')+
   btn('Keep my key','hub','link'))
}
function confirmHall(id){
 if(!canUse(id)||!key())return choose();
 page('confirm',name(id),art(id)+para('Spend your one-time Chaturanga key? This unlock stays on this phone while its app data is kept. Online rooms check your account separately.')+
  btn('Use 1 key for '+name(id),'spend:'+id,'primary')+btn('Try a free move','sample:'+id)+btn('Choose another game','choose','link'))
}
function access(id){
 let price=offer(id);
 const already=id==='yanyi'&&['sanyou','sanguo'].find(k=>api.halls.allowed(k).open);
 const free=key()?'Use your Chaturanga key':api.keys?'Use a formation key':already?'Win '+name(already)+' or solve three different formations.':id==='yanyi'?'Start in Xiangqi, then win San You Qi or Sanguo Qi.':'Earn a key with three formation puzzles.';
 page('access','Ways to play',label('FREE ROUTE')+para(free)+btn(key()?'View key':'See free routes',key()?'choose':'free:'+id,'primary')+
 (price.single?label('PRIVATE PRICE STUDY')+para('Single hall ₹49 once.'+(price.bundle?' All remaining halls ₹129 once, saving ₹'+price.saving+'.':'')+' These are sample prices. No payments are available.')+
   para('The seven-hall collection excludes the two extra games, future games and Offline Access. Stamps always require play.')+btn('I would choose one hall','interest:single')+(price.bundle?btn('I would choose the collection','interest:bundle'):'')+btn('I prefer to earn access','interest:free'):'')+
 btn('Close','close','link'))
}


function begin(task,mode){
 active={task,mode,f:task.state,history:[],line:[],hits:0,selected:-1,tip:'',hint:false};
 draw()
}
function rulesFor(m,f){
 const t=f.board.flat()[R.from(m)].type;
 return ({horse:'Knight · Jump two squares, then one sideways.',elephant:'Rook · Slide straight through clear squares.',ship:'Boat · Jump exactly two squares diagonally.',pawn:'Pawn · Follow the marked legal steps.',king:'King · Move one square.'})[t]
}
function grid(f,hot=[],sel=-1,go=[],last=-1,editable=false){
 const cells=f.board.flat();
 return '<div class="fc-grid" role="group" aria-label="Chaturanga board">'+cells.map((p,i)=>{
  const classes=['fc-square',((i%8+Math.floor(i/8))%2?'odd':''),hot.includes(i)?'target':'',sel===i?'chosen':'',go.includes(i)?'step':'',last===i?'last':''].join(' ');
  const a=R.coord(i),text=a+(p?' '+(p.team==='yellow'?'pink':p.team)+' '+R.names[p.type]:' empty')+(go.includes(i)?' legal destination':'');
  return '<button type="button" data-do="'+(editable?'cell:'+i:'noop')+'" '+(editable?'':'disabled')+' class="'+classes+'" aria-label="'+esc(text)+'">'+
  (p?'<img alt="" src="'+R.sprite(p)+'">':'')+(i%8===0?'<i>'+a[1]+'</i>':'')+(i>=56?'<em>'+a[0]+'</em>':'')+'</button>'
 }).join('')+'</div>'
}
function draw(){
 let {task,f,line,selected,mode,tip}=active;
 const legal=R.moves(f);
 const goals=legal.filter(m=>R.from(m)===selected).map(R.to);
 const turn=f.turn==='yellow'?'Pink':f.turn[0].toUpperCase()+f.turn.slice(1);
 const dice=f.dice.values.map((v,i)=>{
  if(task.single&&i===1)return '';
  return '<button class="fc-die '+(f.dice.used[i]?'spent':'')+'" data-do="die:'+i+'" '+(f.dice.used[i]?'disabled':'')+'><img alt="" src="art/dominion/pasa/face-'+v+'.webp"><span>'+v+' · '+['Boat','Knight','Rook','Pawn / King'][v-2]+'</span></button>'
 }).join('');
 page('turn',task.name,'<p class="fc-goal">'+esc(task.goal)+'</p><div class="fc-dice">'+dice+'</div>'+
   grid(f,task.targets||[],selected,goals,line.length?R.to(line.at(-1)):-1,true)+
   '<div class="fc-tip" role="status">'+esc(tip||'You are '+turn+'. Tap a die or a piece, then its destination.')+'</div>'+
   pair(btn('Hint','hint'),btn('Retry','retry'))+pair(btn('Club','hub','link'),btn('Turn code','import','link')),
   mode==='course'?'CHATURANGA   /   TURN '+(task.index+1)+' OF 3':mode==='week'?'CLUB TABLE   /   WEEKLY':'PRIVATE CHALLENGE',true)
}
function actionCell(i,die=false){
 if(!active||view!=='turn')return;
 const a=active,legal=R.moves(a.f);
 if(die){
  const use=legal.filter(m=>m.raw.dieIndex===i||a.f.dice.values[m.raw.dieIndex]===a.f.dice.values[i]);
  let picks=new Set(use.map(R.from));
  if(picks.size===1)i=[...picks][0];
  else{a.selected=-1;a.tip=picks.size?'Choose a piece at '+[...picks].map(R.coord).join(', ')+'.':'No available move with that die.';return draw()}
 }
 const act=!die&&legal.find(m=>R.from(m)===a.selected&&R.to(m)===i);
 if(act){
  const s=R.advance(a.f,act),hits=a.hits+Number(!!act.raw.captured);
  if(!R.goal(a.task,s,hits)&&!R.solution(a.task,s,hits,a.line.length+1)){
   a.tip=a.task.index===1?'Jump two squares diagonally onto the gold target.':'That move is legal but leaves no route to the goal. Try a different move.';
   a.selected=-1;W.FonsoAudio?.cue('warning');return draw()
  }
  if(!a.line.length)log('first_move');a.line.push(act);a.f=s;a.hits=hits;a.selected=-1;
  if(R.goal(a.task,s,hits))return solved();
  W.FonsoAudio?.cue('puzzle',true);
  a.tip=R.describe(a.line)+'  ·  One die left. Find the capture.';return draw()
 }
 let list=legal.filter(m=>R.from(m)===i);
 if(list.length){a.selected=i;a.tip=rulesFor(list[0],a.f)}
 else {a.tip=a.selected>=0?'That square is out of reach. Follow the highlighted moves.':'Tap one of your pieces or try a die.'}
 draw()
}
function hint(){
 if(!active)return;
 let a=active;a.hint=true;if(a.mode==='week'&&a.task.index===week())change(d=>{d.usedHints=once(d.usedHints||[],weekN())});
 let m=R.solution(a.task,a.f,a.hits,a.line.length)?.[0];
 if(m){a.selected=R.from(m);a.tip='Try '+R.names[a.f.board.flat()[a.selected].type]+' from '+R.coord(a.selected)+' to '+R.coord(R.to(m))+'.';draw()}
}
function solved(){
 const a=active,t=a.task,code=R.encode(t),answer=R.lineCode(a.line);
 let xp=0,progress=false;
 a.done={code,answer,count:t.count};
 let ok=change(d=>{
   if(a.mode==='course'&&!d.solved.includes(t.index)){
    d.solved=once(d.solved,t.index);progress=true;
    if(!a.hint)d.perfect=once(d.perfect,t.index);
    if(d.solved.length===3)event(d,'key_earned')
   }
   if(a.mode==='week'&&week()===t.index){
    if(!d.weekly.includes(weekN())&&!a.hint&&!d.usedHints?.includes(weekN()))d.cleanWeeks=(d.cleanWeeks||0)+1;
    d.weekly=once(d.weekly,weekN());
   }
   if(a.mode==='friend'){
    d.inbox=[{code,answer},...d.inbox.filter(o=>o.code!==code)].slice(0,10);event(d,'challenge_solved')
   }
   d.favourite={code,answer,count:t.count};
   xp=dayXP(d,'tactic',code);event(d,'tactic_solved')
 });
 W.FonsoAudio?.cue('stamp',true);
 let action=a.mode==='course'?(count()<3?btn('Next turn   ›','start','primary'):
  key()?btn('Choose your next hall','choose','primary'):btn('Return to club','hub','primary')):
  a.mode==='friend'?btn('Send my answer','reply','primary'):btn('Challenge a friend','send','primary');
 page('solved',t.count===2?'Two captures!':'You found it!', '<div class="fc-line">'+esc(R.describe(a.line))+'</div>'+grid(a.f,[], -1,[],R.to(a.line.at(-1)))+
   para(t.explain)+action+(a.mode!=='week'?btn('Send this challenge','send'):'')+
   pair(btn('Replay','retry','link'),btn('Club','hub','link')),
  (ok&&xp?'+'+xp+' XP   /   ':'')+(a.mode==='course'?(count()+'/3 TURNS'+(key()?'   /   KEY READY':'')):'TURN COMPLETE'))
}
function weekly(){
 const i=week();
 page('week','This week’s position',art('dominion')+label(data.weekly.includes(weekN())?'SOLVED   /   TRY ANOTHER LINE':'SAME ROLL FOR EVERY PLAYER')+
   para(R.exercise(i).goal+' Compare your line with a friend. A new position arrives on Monday UTC. You can always practise past turns.')+
   btn('Play this week','weekly:'+i,'primary')+btn('Past challenges','past')+btn('My club','hub','link'))
}
function past(){
 page('past','Past challenges',Array.from({length:7},(_,n)=>{
  let i=3+(((weekN()-n-1)*8)%21+21)%21;
  return btn((n+1)+' week'+(n?'s':'')+' ago  ·  '+R.exercise(i).name,'weekly:'+i)
 }).join('')+btn('Back','week','link'))
}
function tour(){
 page('tour','Try any game',para('Learn one piece before you decide. These short exercises are free.')+
  ['dominion',...halls,'xiangqi','shogi','co-tu-lenh','shanshui'].map(id=>tile(id,name(id),({dominion:'Knight',sanyou:'Fire',sanguo:'Horse',sannin:'Lance',yanyi:'Advisor',xiangqi:'Cannon',shogi:'Silver General','co-tu-lenh':'Tank',shanshui:'Mountain infantry'})[id],'sample:'+id)).join('')+btn('My club','hub','link'))
}
let practiceRoot=null;
function sample(id){
 if(!Object.hasOwn(titles,id))return;
 log('preview_start');
 page('sample',name(id),'<div id="fc-exercise"></div>'+pair(btn('All games','tour'),btn('Continue','after:'+id,'primary')),'FREE PIECE PREVIEW');
 practiceRoot=api.preview?.(box.querySelector('#fc-exercise'),id,close)
}
function afterSample(id){
 if(!api.ready)return hub();
 if(key()&&canUse(id))return confirmHall(id);
 if(!api.halls.allowed(id).open&&halls.includes(id))return gate(id);
 go(id)
}
function go(id){if(api.ready&&Object.hasOwn(titles,id)){close();api.play(id)}else close()}
function gate(id){if(!api.ready)return hub();close();api.play(id)}
function friends(){
 const sent=data.sent.slice(0,3);
 page('friends','Same roll',para('Send a position privately. Your friend gets the same dice and no solution. They can play before signing in.')+
 btn('Enter a turn or answer code','import','primary')+(data.turn?btn('My best match turn','best'):'')+
 btn('Send the double capture','classic')+
 (sent.length?label('YOUR LAST CHALLENGES')+sent.map((x,i)=>btn(x.reply?'Compare both lines':'Waiting for a reply  ·  '+x.count+' capture'+(x.count===1?'':'s'),'sent:'+i)).join(''):'')+
 (data.inbox.length?label('SAVED ON THIS PHONE')+data.inbox.slice(0,3).map((x,i)=>btn('Replay challenge '+(i+1),'received:'+i)).join(''):'')+
 (api.ready?btn('Invite to a room','join'):'')+btn('My club','hub','link'))
}
function sharePage(item){
 const t=R.decode(item.code);const text='Can you find '+t.count+' capture'+(t.count===1?'':'s')+' with '+t.state.dice.values.filter((v,i)=>!t.state.dice.used[i]).join(' and ')+'? Open FONSO 5.14 → Turn code and paste this message.\n'+item.code;
 active={done:item,text};
 page('share','Challenge a friend',label('ONLY THE BOARD AND ROLL ARE SHARED')+para('The recipient can paste the whole message into Turn code on the welcome screen or in Chats.')+
  '<textarea readonly aria-label="Challenge message">'+esc(text)+'</textarea>'+btn('Share privately','out','primary')+btn('Copy message','copy')+pair(btn('Play here','local-replay'),btn('Challenges','friends')))
}
function importCode(){
 page('import','Enter a turn code',para('Paste your friend’s message, including the FR1 code. An answer also includes a move line.')+
 '<textarea autocomplete="off" spellcheck="false" aria-label="Turn code" maxlength="1600" placeholder="Paste a challenge or reply">'+esc(draft)+'</textarea>'+btn('Open turn','decode','primary')+btn('My challenges','friends')+btn('Back to club','hub','link'));
}
function receive(){
 draft=box.querySelector('textarea').value;
 try{
  let t=R.decode(draft),code=R.encode(t);
  if(draft.includes('ANS-')){
    let a=draft.match(/ANS-([A-Za-z0-9_-]{2,4})(?![A-Za-z0-9_-])/);if(!a)throw Error();
    let item=data.sent.find(x=>x.code===code);if(!item){note='That reply belongs on the device that sent the turn.';return importCode()}
    R.verifyLine(t,a[1]);const v={...item,reply:a[1]};
    change(d=>{d.sent=[v,...d.sent.filter(x=>x.code!==code)];event(d,'reply_opened')});return compare(v)
  }
  log('challenge_opened');draft='';begin(t,'friend')
 }catch{note='That code is incomplete or the turn cannot be replayed.';importCode()}
}
function compare(item){
 let t=R.decode(item.code);
 page('comparison','Compare the lines',grid(t.state)+label('YOUR MOVES')+para(R.describe(R.verifyLine(t,item.answer)))+label('FRIEND’S REPLY')+para(R.describe(R.verifyLine(t,item.reply)))+btn('Play another turn','week','primary')+btn('Back','friends','link'))
}
async function outgoing(onlyCopy=false){
 let o=active?.done,text=active?.text;if(!text||!o)return;
 if(!active.reply){
  change(d=>{let old=d.sent.find(x=>x.code===o.code);d.sent=[{...old,...o},...d.sent.filter(x=>x.code!==o.code)].slice(0,10);event(d,'challenge_prepared')})
 }
 try{
  if(!onlyCopy&&W.Android?.shareText){W.Android.shareText('FONSO',text);return}
  if(!onlyCopy&&navigator.share){await navigator.share({title:'FONSO',text});return}
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);
  else throw Error();
  if(active?.text===text)box.querySelector('[data-do=copy]').textContent='Copied'
 }catch(e){
  if(e.name==='AbortError'||active?.text!==text)return;
  let el=box.querySelector('textarea');el.focus();el.select();
  let copied=false;try{copied=document.execCommand('copy')}catch{}
  box.querySelector('[data-do=copy]').textContent=copied?'Copied':'Select and copy above'
 }
}
function reply(){
 const item=active.done;
 const text='My answer in FONSO. Paste into Turn code to compare.\n'+item.code+'\nANS-'+item.answer;
 active={done:item,text,reply:true};
 page('share','Send your solution','<textarea readonly aria-label="Answer message">'+esc(text)+'</textarea>'+btn('Share answer','out','primary')+btn('Copy message','copy')+btn('Back','friends'))
}


function cards(){
 const ex=data.gamesByHall||[];
 return [
  {art:'chaturanga-new-winter',title:'Double capture',amount:count(),total:3,desc:'Finish the three opening turns. Your last move frees a rook for a second capture.',act:count()===3?'course:2':'start',cta:count()===3?'Replay the double capture':'Play the next turn'},
  {art:'sanyou-three-signals',title:'Three tables',amount:ex.length,total:3,desc:'Finish qualifying games in three different halls. Open games count just as much as earned ones.',act:'tour',cta:'Try another hall'},
  {art:'sannin-third-path',title:'Clear sight',amount:data.cleanWeeks||0,total:3,desc:'Solve the featured position in three separate weeks without a hint. Your weeks do not have to be consecutive.',act:'week',cta:'See this week’s turn'},
  {art:'xiangqi-river',title:'River companion',amount:data.xp,total:100,desc:'Reach 100 XP and choose a crest. Daily puzzles and completed matches both count.',act:'profile',cta:'See my progress'}
 ]
}
function album(){
 return '<div class="fc-album">'+cards().map((c,i)=>{
   let got=c.amount>=c.total;
   return '<button type="button" data-do="card:'+i+'" class="'+(got?'won':'waiting')+'"><img alt="" src="art/passport-book-v2/lantern-'+c.art+'.webp"><span>'+esc(c.title)+'</span><small>'+(got?'Earned':c.amount+' / '+c.total)+'</small></button>'
 }).join('')+'</div>'
}
function card(i){
 let c=cards()[i];if(!c)return;
 let got=c.amount>=c.total;
 page('card',c.title,'<div class="fc-art-card '+(got?'won':'waiting')+'"><img alt="" src="art/passport-book-v2/lantern-'+c.art+'.webp">'+label(got?'IN YOUR COLLECTION':'IN PROGRESS  ·  '+c.amount+' / '+c.total)+'</div>'+para(c.desc)+btn(c.cta,c.act,'primary')+
  (got&&i===0?btn('Challenge a friend','classic'):'')+btn('Back to Passport','profile','link'),'CLUB KEEPSAKE   /   '+(i+1)+' OF 4')
}
function interest(id){
 if(!['dominion','sanyou'].includes(id))return;
 const text='FONSO board interest · '+name(id)+'\nPlease let me know when a physical sample is ready for a club demonstration. I understand this is an enquiry only, with no payment or reservation.';
 active={text,done:{},reply:true};
 page('request','Request a board demo',para('Choose your club organiser in the share menu. They will see the contact details used by the app you select. No information goes to a retailer.')+
 '<textarea aria-label="Demo request" readonly>'+esc(text)+'</textarea>'+btn('Choose recipient','out','primary')+btn('Copy request','copy')+btn('Go back','physical:'+id,'link'))
}
function replaySaved(){
 const item=data.favourite;
 if(!item)return profile();
 const t=R.decode(item.code),line=R.verifyLine(t,item.answer);
 active={task:t,line,step:0,done:item};
 function frame(step){
  let s=t.state;
  for(let i=0;i<step;i++)s=R.advance(s,line[i]);
  page('replay','My last solution',grid(s,[],step<line.length?R.from(line[step]):-1,[],step?R.to(line[step-1]):-1)+
    '<div class="fc-line">'+esc(step?R.describe(line.slice(0,step)):'Starting position')+'</div>'+
    pair(btn('Restart','frame:0'),btn(step===line.length?'Try it myself':'Next move',step===line.length?'local-replay':'frame:'+(step+1),'primary'))+btn('My Passport','profile','link'),
    'REPLAY   /   '+step+' OF '+line.length)
 }
 active.frame=frame;frame(0)
}

function profile(){
 const day=data.daily[today()]||{games:[],tactics:[]};
 page('profile','My club Passport',
 '<div class="fc-member"><img src="'+esc(crestSrc())+'" alt=""><div>'+label('SAVED ON THIS PHONE')+'<strong>'+data.xp+' XP</strong><p>'+data.matches+' qualifying games</p></div></div>'+
 '<div class="fc-meter"><i style="width:'+Math.min(100,data.xp)+'%"></i></div>'+
 para(data.xp>=100?'Choose your club crest below.':(100-data.xp)+' XP to choose your crest.')+
 (data.xp>=100?pair(btn('Observatory','crest:observatory'),btn('River','crest:river'))+pair(btn('Garden','crest:garden'),btn('Lantern','crest:lantern')):'')+
 label('TODAY · RESETS AT MIDNIGHT UTC')+
 tile('dominion','Daily tactic  ·  '+(day.tactics.length?'10/10':'0/10')+' XP','Play a course or weekly position','week')+
 tile('shogi','Completed games  ·  '+(day.games.length*20)+'/40 XP','Win or lose  ·  First two eligible games','eligibility')+
 label('CLUB COLLECTION')+album()+
 (data.favourite?btn('Replay my latest solution','favourite'):'')+btn('Founding players & host benefits','benefits')+
 pair(btn('Club','hub','link'),btn('Review panel','pilot','link')))
}
function benefits(){
 page('benefits','Founding players',art('sanyou')+label('PROPOSED CLUB BENEFITS')+
 para('Founding Player is planned for the first 1,000 verified players who solve a tactic and complete a qualifying game. This preview cannot reserve a number.')+
 para('A future optional NFT would show the same achievement. No wallet is needed to play these challenges. No claims or minting are open.')+
 label('CLUB HOSTS AND MENTORS')+para('Teach or host three free sessions. The proposed first 100 verified hosts would receive 10% off one board, up to ₹300. Pending approval. No discount codes are being issued.')+
 btn('Practise a club session','table','primary')+btn('My Passport','profile','link'))
}
function physical(id){
 let isCh=id==='dominion',saved=data.saved.includes(id);
 log('board_'+id);page('physical',name(id),'<img class="fc-table-img" src="art/tables-3d-v3/'+id+'.webp" alt="Illustrated board concept">'+
 label(isCh?'FOUR PLAYERS   /   TWO LONG DICE':'THREE PLAYERS   /   THREE WINGS')+
 para(isCh?'Set up a double capture. Give your friend the same roll and compare your choices.':'A mountain divide, three approaches and a Fire piece that cannot retreat. Try it before your next games night.')+
 btn(isCh?'Play at the table':'Try Fire',''+(isCh?'table':'sample:sanyou'),'primary')+
 btn(saved?'Remove from my wishlist':'Save to my wishlist','save:'+id)+
 para(saved?'Saved locally. No reservation or payment.':'Concept illustration. The physical board is in development. No stock or pricing has been confirmed.')+
 btn('Request a demo','request:'+id)+pair(btn('Host benefits','benefits','link'),btn('Back','close','link')))
}
function table(show=false){
 const task=data.turn&&data.tableCustom?R.decode(data.turn.code):R.exercise(2);
 const line=data.turn&&data.tableCustom?R.verifyLine(task,data.turn.answer):R.solution(task);
 const colors={yellow:'Pink',red:'Red',blue:'Blue',green:'Green'};
 page('table','Across the table',para(colors[task.state.turn]+' to move   ·   '+task.state.dice.values.join(' and ')+'   ·   '+task.goal)+
 grid(task.state,task.targets)+
 (show?'<div class="fc-line">'+esc(R.describe(line))+'</div>':label('COVER YOUR ANSWER AND PASS THE PHONE'))+
 pair(btn(show?'Hide answer':'Show answer','table:'+(show?'hide':'show')),btn('Try it','table-play','primary'))+
 (data.turn?btn(data.tableCustom?'Use the club position':'Use my match turn','switch-table'):'')+
 btn('My club','hub','link'),'CHESS NIGHT   /   PRACTICE')
}
function pilot(){
 page('pilot','Private playtest',label(data.profile?'LOCAL LOG ON':'LOCAL LOG OFF')+
 para('Optional. For chess players testing this build. Record dates and play actions on this phone only. No account, chat, wallet or board contents are included. You choose whether to share a report.')+
 (data.profile?para(data.metrics.length+' events on this device.')+btn('Show my test report','report','primary')+btn('Stop & erase test log','stop'):
 btn('I play chess · Start local log','optin','primary'))+
 para('Completed games count after four actions. One completed game and one tactic within seven days count as activation. Review the return rate after the second week.')+
 (api.ready?btn('Review sample pricing','pricing'):'')+btn('Back to club','hub','link'))
}
function report(){
 if(!data.profile)return pilot();
 const s=JSON.stringify({schema:1,build:138,participant:data.pseudonym,events:data.metrics});
 page('report','My test report',para('This random test ID separates sessions. Review before sending to the organiser.')+
 '<textarea aria-label="Local event report" readonly>'+esc(s)+'</textarea>'+btn('Share report','out','primary')+btn('Copy','copy')+btn('Back','pilot','link'));
 active={text:s,done:{},reply:true}
}
function spendFormation(title,callback){
 active={accept:callback};
 page('spend','Open '+title+'?',para('Use one of your formation keys for permanent access to this hall?')+
   btn('Confirm and use key','undo-yes','primary')+btn('Save key for later','close'))
}
function undo(cb){
 active={accept:cb};page('undo','Undo this move?',para('Undo changes this bot game to practice. You can keep playing, but the result will not earn XP or a hall unlock. Start a fresh bot game to qualify again.')+btn('Keep playing','close','primary')+btn('Undo and practise','undo-yes'))
}
function dispatch(keyName){
 const [k,v]=keyName.split(':');
 if(k==='close')return close();
 if(k==='cell'||k==='die')return actionCell(+v,k==='die');
 if(k==='course')return begin(R.exercise(+v),'course');
 if(k==='weekly')return begin(R.exercise(+v),'week');
 if(k==='sample')return sample(v);
 if(k==='after')return afterSample(v);
 if(k==='confirm')return confirmHall(v);
 if(k==='spend')return saveHall(v);
 if(k==='play')return go(v);
 if(k==='out'||k==='copy')return outgoing(k==='copy');
 if(k==='sent'){const i=data.sent[+v];return i.reply?compare(i):sharePage(i)}
 if(k==='received')return begin(R.decode(data.inbox[+v].code),'friend');
 if(k==='card')return card(+v);
 if(k==='frame')return active?.frame?.(+v);
 if(k==='physical')return physical(v);
 if(k==='request')return interest(v);
 if(k==='table')return table(v==='show');
 if(k==='save'){change(d=>{d.saved=d.saved.includes(v)?d.saved.filter(x=>x!==v):once(d.saved,v);event(d,(d.saved.includes(v)?'saved_':'removed_')+v)});return physical(v)}
 if(k==='crest'){if(data.xp>=100)change(d=>d.crest=v);return profile()}
 if(k==='interest'){if(data.profile){log('interest_'+v);note='Preference recorded in your local test log. No charge.'}else note='Thanks for trying the price study. Nothing was saved or charged.';return hub()}
 if(k==='free'){
  const tab=document.querySelector('.locked-hall .fo-sections button');if(tab){close();tab.click()}else if(canUse(v)){gate(v)}else hub();return
 }
 if(k==='pricing'){if(!choices().length){note='All current halls are available.';return hub()}return access(choices()[0])}
 if(k==='optin'){
  let id=Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>n.toString(16).padStart(2,'0')).join('');
  change(d=>{d.profile=true;d.pseudonym=id;d.metrics=[];event(d,'pilot_started')});return pilot()
 }
 if(k==='stop'){change(d=>{d.profile=false;d.metrics=[];delete d.pseudonym});return pilot()}
 if(k==='switch-table'){change(d=>{d.tableCustom=!d.tableCustom});return table()}
 if(k==='table-play')return data.turn&&data.tableCustom?begin(R.decode(data.turn.code),'friend'):begin(R.exercise(2),'table');
 if(k==='retry'){
  let a=active;if(!a?.task)return;
  const hint=a.hint;begin(a.task,a.mode);active.hint=hint;return
 }
 if(k==='send')return sharePage(active.done);
 if(k==='classic'){const task=R.exercise(2);return sharePage({code:R.encode(task),count:2,answer:R.lineCode(R.solution(task))})}
 if(k==='best')return sharePage(data.turn);
 if(k==='local-replay')return begin(R.decode(active.done.code),'friend');
 if(k==='favourite')return replaySaved();
 if(k==='join'){close();return api.join()}
 if(k==='undo-yes'){const cb=active.accept;close();return cb()}
 if(k==='eligibility')return page('help','Qualifying games',para('Finish a fresh bot game without Undo or a completed online match in the seven-hall collection. Play at least four actions. Local pass-and-play, restored legacy games and spectator seats do not earn match XP.')+btn('Back','profile'));
 const screens={start,hub,hint,choose,week:weekly,past,profile,tour,benefits,friends,import:importCode,decode:receive,reply,pilot,report};
 if(Object.hasOwn(screens,k))screens[k]()
}
W.addEventListener('ak-passport-back',e=>{if(box){e.preventDefault();e.stopImmediatePropagation();close()}},true);
W.FonsoClub=Object.freeze({bind,hook,hall,markPuzzle,undo,spendFormation,close,earned,offer})
})(window);
