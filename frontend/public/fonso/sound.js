/* FONSO audio is an observer. It never dispatches a game action. */
(()=>{
 'use strict';
 const tracks={"harbor":{"title":"Lanterns Afloat","bpm":99,"beats":4,"seconds":77.576,"voices":["bar","air"]},"passport":{"title":"Pages of Ice","bpm":76,"beats":3,"seconds":75.789,"voices":["bell","lute"]},"dominion":{"title":"Four Crowns","bpm":92,"beats":4,"seconds":83.478,"voices":["wire","air"]},"xiangqi":{"title":"Across the River","bpm":83,"beats":4,"seconds":92.53,"voices":["air","silk"]},"shogi":{"title":"Snow on Cedar","bpm":71,"beats":4,"seconds":108.169,"voices":["silk","air"]},"sanguo":{"title":"Three Banners","bpm":100,"beats":4,"seconds":76.8,"voices":["bow","hammer"]},"sanyou":{"title":"Observatory Waltz","bpm":87,"beats":3,"seconds":66.207,"voices":["hammer","bell"]},"sannin":{"title":"Garden of Three Paths","bpm":87,"beats":3,"seconds":66.207,"voices":["silk","bar"]},"yanyi":{"title":"Yellow Lantern Court","bpm":80,"beats":4,"seconds":96.0,"voices":["reed","bell"]},"co-tu-lenh":{"title":"Harbor Patrol","bpm":104,"beats":4,"seconds":73.846,"voices":["bar","wire"]},"shanshui":{"title":"Mist over the Pass","bpm":70,"beats":4,"seconds":109.714,"voices":["air","bow"]}}, cues={"tap":[0.0,0.121],"page":[0.171,0.239],"back":[0.46,0.21],"open":[0.72,0.494],"arrive":[1.264,1.097],"choice":[2.411,0.145],"undo":[2.606,0.39],"turn":[3.046,0.496],"promote":[3.592,0.912],"draw":[4.554,1.2],"finish":[5.804,1.562],"hint":[7.416,0.548],"warning":[8.014,0.297],"check":[8.361,0.644],"puzzle":[9.055,0.538],"hello":[9.643,0.512],"stamp":[10.205,0.82],"paper":[11.075,0.357],"roll":[11.482,0.74],"capture":[12.272,0.506],"slide":[12.828,0.217],"move-dominion":[13.095,0.267],"move-xiangqi":[13.412,0.267],"move-shogi":[13.729,0.267],"move-sannin":[14.046,0.267],"move-sanguo":[14.363,0.267],"move-sanyou":[14.68,0.267],"move-yanyi":[14.997,0.267],"move-co-tu-lenh":[15.314,0.267],"move-shanshui":[15.631,0.267]};
 const storage='fonso.audio.v1', defaults={music:32,effects:62,mute:false};
 let prefs={...defaults};
 const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
 try{
   const p=JSON.parse(localStorage.getItem(storage));
   if(p){
     for(const k of ['music','effects'])if(Number.isFinite(p[k]))prefs[k]=clamp(p[k]);
     prefs.mute=p.mute===true;
   }
 }catch{}
 const valid=id=>Object.prototype.hasOwnProperty.call(tracks,id);
 let ctx,bus,bed,fx,sprite,fetching,active,waiting,revision=0,lastTap=0,lastEffect=0;
 let visible=!document.hidden,unlocked=false,scene='harbor',view='entry',game='harbor',catalog='harbor',playing=false,overlay=false;
 let board=null,seq=0,manual=[],panel,failed=false,previousFocus,delayed,duckTimer;
 const voices=new Set();
 const attempt=fn=>(...args)=>{try{return fn(...args)}catch{return undefined}};
 const ramp=(node,v,d=.05)=>{
    const t=ctx.currentTime,g=node.gain;
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);
    else{const now=g.value;g.cancelScheduledValues(t);g.setValueAtTime(now,t)}
    g.linearRampToValueAtTime(v,t+d);
 };
 function volumes(){
   if(!ctx)return;
   ramp(bus,visible&&!prefs.mute ? .90 : 0);
   ramp(fx,prefs.effects/100);
   ramp(bed,prefs.music/100*(playing ? .56 : overlay ? .66 : .88),.24);
 }
 const decode=async path=>{
    // AAC preferred only when the browser does not advertise Vorbis. Both encodings carry the same supplied track.
    const codec=document.createElement('audio');
    const candidates=path.endsWith('.ogg')?[path,path.replace(/\.ogg$/,'.m4a')]:[path];
    if(candidates.length===2&&!codec.canPlayType('audio/ogg; codecs="vorbis"')&&codec.canPlayType('audio/mp4; codecs="mp4a.40.2"'))candidates.reverse();
    let error;
    for(const name of candidates){
      try{
        const r=await fetch('art/audio/'+name,{credentials:'omit'});
        if(!r.ok)throw Error('Missing sound');
        const bytes=await r.arrayBuffer();
        return await new Promise((resolve,reject)=>{const pending=ctx.decodeAudioData(bytes,resolve,reject);if(pending?.then)pending.then(resolve,reject)});
      }catch(e){error=e}
    }
    throw error||Error('Cannot load sound');
 };
 function prime(){
    if(sprite||fetching||!ctx||prefs.mute||!prefs.effects)return;
    fetching=decode('cues.wav').then(b=>sprite=b).catch(()=>{failed=true;refresh()}).finally(()=>{fetching=null});
 }
 function fade(node){
    if(!node)return;
    const {source,gain}=node;
    ramp(gain,0,.46);source.stop(ctx.currentTime+.5);
 }
 function music(){
    if(!ctx||!unlocked)return;
    if(!visible)return;
    if(!prefs.music||prefs.mute){
      revision++;waiting=null;clearTimeout(delayed);
      fade(active);active=null;return;
    }
    const name=scene;
    if(waiting===name)return;
    const rev=++revision;clearTimeout(delayed);waiting=null;
    if(active?.name===name)return;
    waiting=name;
    delayed=setTimeout(async()=>{
      if(rev!==revision||!visible){if(rev===revision)waiting=null;return}
      try{
        const buffer=await decode(name+'.ogg');
        if(rev!==revision||!visible)return;
        // Soften codec boundary transients without introducing a beat of silence.
        const pcm=buffer.getChannelData(0),n=Math.round(buffer.sampleRate*.004);
        for(let i=0;i<n;i++){pcm[i]*=i/n;pcm[pcm.length-1-i]*=i/n}
        const gain=ctx.createGain(),source=ctx.createBufferSource();
        source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(bed);
        gain.gain.value=0;source.onended=()=>{source.disconnect();gain.disconnect()};
        source.start();ramp(gain,1,.72);fade(active);
        active={name,gain,source};failed=false;
      }catch{if(rev===revision)failed=true}
      finally{if(rev===revision){waiting=null;refresh()}}
    },active?285:30);
 }
 function start(){
    if(document.hidden)return;
    const wasHidden=!visible;visible=true;
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio){failed=true;refresh();return}
      try{ctx=new Audio({latencyHint:'interactive'})}catch{try{ctx=new Audio()}catch{failed=true;refresh();return}}
      bus=ctx.createGain();bed=ctx.createGain();fx=ctx.createGain();
      bus.gain.value=0;bed.gain.value=0;fx.gain.value=0;
      bed.connect(bus);fx.connect(bus);bus.connect(ctx.destination);
      volumes();
    }
    unlocked=true;if(wasHidden)volumes();
    if(ctx.state!=='running')ctx.resume().then(()=>{failed=false;refresh()}).catch(()=>{failed=true;refresh()});
    prime();music();
 }
 function play(name,force=false){
    if(!ctx||!visible||prefs.mute||!prefs.effects||!cues[name])return;
    if(!sprite){
      const until=performance.now()+280;
      prime();fetching?.then(()=>{if(sprite&&performance.now()<until)play(name,force)});return;
    }
    const now=performance.now();
    if(!force&&now-lastEffect<58)return;
    if(voices.size>=7)return;
    lastEffect=now;
    const [offset,duration]=cues[name],source=ctx.createBufferSource();
    source.buffer=sprite;
    if(name.startsWith('move-')||name==='choice'||name==='tap')source.playbackRate.value=[1,.975,1.025,1.008][seq++%4];
    source.connect(fx);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect()};
    source.start(0,offset,duration);
    if(['roll','finish','promote','arrive','stamp','capture','draw'].includes(name)){
      ramp(bed,prefs.music*.002,.05);clearTimeout(duckTimer);duckTimer=setTimeout(volumes,Math.min(duration*1000,900));
    }
 }
 function change(){
    let name=valid(game)?game:'harbor';
    if(view==='lobby'&&game==='games')name=catalog;
    if(name!==scene){scene=name;music()}
    volumes();refresh();
 }
 function route(screen,id,sheet){
    const old=view,was=playing;
    view=screen;game=id;overlay=!!sheet;
    playing=screen==='match'||screen==='learn'||screen==='story'||screen==='shanshui'||screen==='co-tu-lenh';
    if(!playing||old!==screen)board=null;
    change();
    if(old==='entry'&&screen==='lobby')play('arrive',true);
    else if(sheet==='hall-opened')play('stamp',true);
    else if(playing&&!was)play('open',true);
 }
 function gallery(id){
    catalog=valid(id)?id:'harbor';
    if(game==='games')change();
 }
 function observe(id,state,count,done,key,selected){
   if(!state||!valid(id)||!playing)return;
   const a=state.lastAction||state.lastMove||{};
   const roll=state.dice?.rolled||false;
   const step=state.ply??state.moveNumber??state.moveLog?.length??0;
   const turn=state.mobileTurnNumber??0;
   const used=state.dice?.used?.filter(Boolean).length||0;
   const positions=(key==='practice'||key==='learn'||key==='explore')?state.pieces?.map(p=>[p?.x,p?.y,p?.row,p?.col,p?.cell].join(',')).join('|'):null;
   const prev=board;
   board={id,count,step,roll,used,turn,done:!!done,key,selected,positions};
   if(!prev||id!==prev.id||prev.key!==key)return;
   if(done&&!prev.done){play(done.draw||done.type==='draw'?'draw':'finish',true);return}
   if(prev.done&&!done){play('undo',true);return}
   if(turn<prev.turn||(turn===prev.turn&&(step<prev.step||prev.roll&&!roll&&id==='dominion'&&used<prev.used))){play('undo',true);return}
   if(roll&&!prev.roll){play('roll',true);return}
   if((positions&&prev.positions&&positions!==prev.positions)||count<prev.count||step>prev.step||used>prev.used||turn!==prev.turn||count>prev.count){
      let cue='move-'+id;
      if(count<prev.count||a.captured||a.capture)cue='capture';
      else if(a.promote||a.promoted)cue='promote';
      else if(a.gaveCheck||/\bcheck\b/i.test(state.note||''))cue='check';
      else if(a.kind==='pass'||a.kind==='end-turn'||(turn!==prev.turn&&step===prev.step))cue='turn';
      play(cue,true);return;
   }
   if(selected&&prev.selected!==selected)play('choice');
 }
 function stopMotif(){
    manual.forEach(o=>{try{o.stop()}catch{}});manual=[];
 }
 function motif(id,original){
    start();stopMotif();
    if(!ctx||!prefs.effects||prefs.mute)return false;
    original.notes.forEach((freq,i)=>{
      const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.18;
      o.frequency.value=freq;o.type=original.wave;g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(.14,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.54);
      o.connect(g);g.connect(fx);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.55);manual.push(o);
    });return true;
 }
 function suspend(){
    visible=false;clearTimeout(duckTimer);clearTimeout(delayed);waiting=null;revision++;
    if(!ctx)return;
    stopMotif();voices.forEach(o=>{try{o.stop()}catch{}});
    bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setValueAtTime(0,ctx.currentTime);
    ctx.suspend().catch(()=>{});
 }
 function resume(){
    if(document.hidden||visible)return;
    visible=true;if(unlocked){start();volumes()}
 }
 function clicked(e){
    const el=e.target.closest?.('button,[role="button"],summary,[data-action],a[href]');
    if(!el||el.disabled||el.closest('.fo-mixer,.board-viewport,.shanshui-board,.ctl-board-wrap,.hall-audio,[data-mix]'))return;
    const now=performance.now();if(now-lastTap<85)return;lastTap=now;
    const label=[el.className,el.getAttribute('aria-label'),el.dataset.action,el.innerText?.slice(0,48)].join(' ').toLowerCase();
    if(/roll dice|roll the dice|undo|hear |sound motif/.test(label))return;
    const cue=/pp-book-opening|stamp|hall-opened/.test(label)?'stamp':
      /pp-pagination|chapter|story-next|tales|next page|previous page/.test(label)?'paper':
      /mascot|penguin|guide me|companion/.test(label)?'hello':
      /hint|show me|help/.test(label)?'hint':
      /cancel|close|back|return/.test(label)?'back':
      /settings|how to play|invite|setup/.test(label)?'open':
      /tab|nav|game|adventure|filter|pagination|fo-sections/.test(label)?'page':
      /puzzle|mission/.test(label)?'puzzle':'tap';
    play(cue);
 }
 function listen(doc){
    for(const ev of ['pointerdown','touchend','keydown','click'])doc.addEventListener(ev,attempt(start),{capture:true,passive:true});
    doc.addEventListener('click',attempt(clicked),true);
 }
 function store(){
   try{localStorage.setItem(storage,JSON.stringify(prefs))}catch{}
   volumes();prime();music();refresh();
 }
 function refresh(){
   if(!panel)return;
   const get=s=>panel.querySelector(s);
   get('.fo-playing').textContent=failed?'Audio unavailable · Tap to retry':tracks[scene].title;
   get('[data-master]').setAttribute('aria-pressed',String(prefs.mute));
   get('[data-master]').textContent=prefs.mute?'Unmute all':'Mute all';
   for(const key of ['music','effects']){
     const v=prefs[key];get('#fo-'+key).value=v;get('[for=fo-'+key+'] output').textContent=v+'%';
   }
 }
 function open(){
    start();
    if(!panel){
      panel=document.createElement('dialog');panel.className='fo-mixer';panel.setAttribute('aria-labelledby','fo-sound-title');
      panel.innerHTML='<header><h2 id="fo-sound-title">Sound</h2><button aria-label="Close sound settings" data-close>×</button></header><div class="fo-now">CURRENT THEME</div><div class="fo-playing"></div>'+
       ['music','effects'].map((key,i)=>'<label for="fo-'+key+'">'+(i?'Sound effects':'Music')+'<output></output></label><input type="range" min="0" max="100" step="1" id="fo-'+key+'" />').join('')+
       '<div><button data-master aria-pressed="false">Mute all</button><button data-test>Test sound</button></div><button data-done>Done</button>';
      document.body.append(panel);
      const close=()=>{if(panel.close)panel.close();else panel.removeAttribute('open');previousFocus?.focus?.({preventScroll:true})};
      panel.querySelector('[data-close]').onclick=close;panel.querySelector('[data-done]').onclick=close;
      panel.querySelector('[data-master]').onclick=()=>{prefs.mute=!prefs.mute;store();if(!prefs.mute)play('page',true)};
      panel.querySelector('[data-test]').onclick=()=>{start();play('hello',true)};
      panel.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
      panel.oncancel=()=>{previousFocus?.focus?.({preventScroll:true})};
      panel.oninput=e=>{if(e.target.type==='range'){prefs[e.target.id.slice(3)]=clamp(+e.target.value);store()}};
      panel.onchange=e=>{if(e.target.id==='fo-effects')play('page',true)};
      panel.onclick=e=>{if(e.target===panel&&e.clientY<panel.getBoundingClientRect().top)close()};
    }
    previousFocus=document.activeElement;refresh();
    if(!panel.open){if(panel.showModal)panel.showModal();else panel.setAttribute('open','')}
 }
 listen(document);
 window.addEventListener('pagehide',attempt(suspend));
 window.addEventListener('pageshow',attempt(resume));
 window.addEventListener('focus',attempt(resume));
 document.addEventListener('visibilitychange',attempt(()=>document.hidden?suspend():resume()));
 window.FonsoAudio=Object.freeze({route:attempt(route),board:attempt(observe),motif:attempt(motif),stopMotif:attempt(stopMotif),open:attempt(open),gallery:attempt(gallery),listen:attempt(listen),cue:attempt(play)});
})();

