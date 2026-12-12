// Read-only checks of exact retained runtimes and the pinned unsigned correction.
// Account, HTTP, images and native bridge are fixtures. Workers are APK bytes.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifiedAccount} from './account-fixture.mjs';

const require=createRequire(new URL('../build-deps/package.json',import.meta.url));
const {JSDOM,VirtualConsole}=require('jsdom');
const assets=process.argv[2]&&path.resolve(process.argv[2]);
if(!assets)throw Error('Supply an unchanged extracted retained or guarded-preparation asset directory.');
const source=fs.readFileSync(path.join(assets,'app.js'),'utf8');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const appHash=sha(source);
const versions={
 d54a6d6e9d10fccf9b15736d80c2950c4174e75cd8722595ee2b186f94eea826:'5.10.2',
 '982f167b4e4bcd9be7a11366d0ed36893dc9adcfc7595437ab49337e12b12d3e':'5.11.1',
 '7e2e25a06577262bd2cfba8ff753a0e1608f3df6037aa6bcda2afbb74bd0081f':'5.11.2',
};
const migration=true;
versions['86ccbd88ebafd4214e2cb920e09e9a90a7107aa6d1b642689c4eee84526087b1']='5.12.5';
versions['345bfd6a68f47b71943e11f4f1a59166c6247ff96e560897ea731ef0e47d9a80']='5.12.4';
versions['79725d99c2a876b6823f374b74197c6bd668210892faaa680f867f5e2431faf3']='5.12.1';
versions['4c43de24fb9d7582e59ec076154ccab358bc72f9855a020d285a8a5167bd8f36']='5.12.3';
versions['b89fa19ed1154d750ac099b541b44863bc8704ea69fa93bdbf26a80d406ffd35']='5.12.2';
versions['af6ba7f56c95ae89ab421ea4ca15450107f0d78ddd2ad7cf0041e0c4194c448e']='5.12.0';
assert.ok(versions[appHash],'This harness requires an exact pinned app.js; unknown inputs are rejected.');
const unsignedPreparation=versions[appHash]==='5.11.2';
if(unsignedPreparation){
 assert.equal(sha(fs.readFileSync(path.join(assets,'app.css'))),'19b95ee469b9bc1a1239e4c36336b381d5b5d5d2c1a48e2f0a85f2c2f8a7c078');
 const metadata=JSON.parse(fs.readFileSync(path.join(assets,'app-version.json'),'utf8'));
 assert.equal(metadata.version,'5.11.2');assert.equal(metadata.versionCode,112);
}
const workerSources=Object.fromEntries(['bot.js','learn.js'].map(name=>[name,fs.readFileSync(path.join(assets,name),'utf8')]));
const expectedWorkers={
 'bot.js':'d59a9487d7e41b4d3b7bd53c28fdbf844d3518fe91af140638c6ba404482336d',
 'learn.js':'2da2a951aab162694bfb173f2d4c8cc9469d6f941b5194f96673a93d6407f65f',
};
for(const [name,expected] of Object.entries(expectedWorkers))assert.equal(sha(workerSources[name]),expected,'Expected the unchanged retained APK '+name);
const copy=value=>JSON.parse(JSON.stringify(value));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(test,label){
 for(let attempt=0;attempt<700;attempt++){if(test())return;await sleep(10);}
 throw Error('Timed out: '+label);
}

function workerContext(name,reply){
 let draws=0;
 const context=vm.createContext({
  crypto:{getRandomValues(bytes){for(let i=0;i<bytes.length;i++)bytes[i]=[3,1][draws++%2];return bytes;}},
  TextEncoder,TextDecoder,URL,AbortController,atob,btoa,setTimeout,clearTimeout,
  postMessage:data=>reply(copy(data)),
 });
 context.self=context;
 vm.runInContext(workerSources[name],context,{filename:name});
 return context;
}

const previous=process.env.FONSO_UPGRADE_FROM;
const initialSource=previous?fs.readFileSync(path.join(previous,'app.js'),'utf8'):source;
const initialVersion=versions[sha(initialSource)];
if(previous){
 assert.ok(['5.12.4','5.12.5'].includes(versions[appHash]));
 assert.ok(['5.12.1','5.12.2','5.12.3','5.12.4'].includes(initialVersion));
 for(const name of ['local-transfer.js',...Object.keys(expectedWorkers)]){
   assert.equal(sha(fs.readFileSync(path.join(previous,name))),sha(fs.readFileSync(path.join(assets,name))),name);
 }
}
function open({stored={},signedIn=true,unavailable=false,scenario='',script=source}={}){
 const nativeVersion=versions[sha(script)];
 const nativeCode={'5.12.1':121,'5.12.2':122,'5.12.3':123,'5.12.4':124,'5.12.5':125}[nativeVersion];
 const errors=[],requests=[],workerRequests=[],authOpens=[];
 const virtualConsole=new VirtualConsole();
 virtualConsole.on('jsdomError',error=>errors.push(error.message));
 let nativeSession=null,exchanges=0;
 const accountId='11111111-1111-4111-8111-111111111111';
 const ok=body=>({ok:true,status:200,json:async()=>body});
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{
  url:'https://appassets.androidplatform.net/assets/index.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole,
  beforeParse(w){
   w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
   Object.defineProperty(w,'crypto',{value:webcrypto});
   w.WebSocket=undefined;
   w.XMLHttpRequest=class{open(){throw Error('External XHR is prohibited in retained APK fixtures.');}};
   w.HTMLElement.prototype.scrollIntoView=function(){};
   w.HTMLElement.prototype.scrollTo=function(){};
   w.Android={appReady(){},setDarkTheme(){},...(migration?{getAppInfo:()=>JSON.stringify({packageName:'antarcticgaming.co.fonso',versionName:nativeCode?nativeVersion:'5.12.0',versionCode:nativeCode||120})}:{}),openAuth(url){if(migration){const u=new URL(url);assert.equal(u.searchParams.get('client'),'fonso');assert.equal(u.searchParams.get('provider'),'para');}authOpens.push(url);return true;}};
   w.Image=class{
    constructor(){this.complete=true;this.naturalWidth=1200;this.naturalHeight=800;}
    set src(value){this._src=value;queueMicrotask(()=>this.onload?.());}
    get src(){return this._src;}
    decode(){return Promise.resolve();}
   };
   w.Worker=class{
    constructor(url){
     const name=path.basename(String(url));
     assert.ok(workerSources[name],'Unexpected worker: '+name);
     this.context=workerContext(name,data=>queueMicrotask(()=>{if(!this.dead)this.onmessage?.({data});}));
    }
    postMessage(data){workerRequests.push(copy(data));queueMicrotask(async()=>{if(!this.dead)await this.context.onmessage({data:copy(data)});});}
    terminate(){this.dead=true;}
   };
   w.localStorage.setItem('arctic-play.v1.profile',JSON.stringify({id:'retained-fixture',name:'Retained QA',avatar:'red'}));
   const extraFetch=async(input,options={})=>{
    const url=String(input),endpoint=url.split('/v3')[1]||url;
    requests.push({endpoint,method:options.method||'GET'});
    if(endpoint==='/capabilities')return ok({version:2,cloud:!unavailable,accountPlay:!unavailable});
    if(endpoint==='/auth/para/config')return ok({enabled:true,environment:'BETA',chain:{id:46630,name:'Robinhood Chain Testnet'}});
    if(endpoint==='/auth/providers')return ok({paraWallet:true,google:false,email:false,recovery:true});
    if(endpoint==='/auth/para/start'){
     const body=JSON.parse(options.body);assert.equal(body.platform,migration?'android-fonso':'android');assert.equal(body.purpose,'login');
     assert.match(body.challenge,/^[\w-]{43}$/);
     return ok({url:'https://articweb3.onrender.com/arctic-play/wallet/?attempt='+'a'.repeat(43)+(migration?'&provider=para&client=fonso':'')});
    }
    if(endpoint==='/auth/exchange'){
     exchanges++;const body=JSON.parse(options.body);
     const handoff=JSON.parse(w.localStorage.getItem('arctic-play.v1.auth-handoff'));
     assert.equal(body.verifier,handoff.verifier);assert.match(body.ticket,/^[\w-]{43}$/);
     await sleep(20);
     nativeSession={accountId,session:accountId+'.'+'q'.repeat(43),displayName:'Retained QA',marketingChoiceNeeded:false};
     return ok(nativeSession);
    }
    if(scenario){
      const pause=()=>({ok:false,status:503,json:async()=>({code:scenario==='outage'?'UNAVAILABLE':'LAUNCH_RESET_PAUSED',paused:true,error:'Registration unavailable'})});
      if(endpoint==='/play-access'){
        if(scenario==='denied')return {ok:false,status:403,json:async()=>({error:'Account is unavailable'})};
        return ok({accountId,online:true,leaseSeconds:60,offlineOwned:false,marketingChoiceNeeded:scenario==='consent'});
      }
      if(endpoint==='/communication-preferences')return ok({choiceSet:false});
      if(endpoint==='/passport'&&options.method!=='POST')return ok({identity:{accountId:scenario==='wrong-id'?'different':accountId,
        displayName:'Retained QA',wallet:{provider:'para',address:'0x1234567890123456789012345678901234567890',chainId:46630}},passport:null});
      if(endpoint==='/passport/config')return ['enabled','race','other-chain'].includes(scenario)?
        ok({registration:true,chainId:scenario==='other-chain'?11124:46630}):pause();
      if(endpoint==='/passport'&&options.method==='POST'){
        const payload=JSON.parse(options.body)
        assert.equal(payload.consentVersion,'antarctic-visa-v2')
        assert.equal(payload.walletMode,'embedded')
        if(scenario==='race'||scenario==='pause')return pause();
      }
    }
    if(endpoint==='/passport')return ok({identity:{accountId,displayName:'Retained QA'},passport:{id:'retained-fixture',number:'QA',playerName:'Retained QA',wallet:'0x1234567890123456789012345678901234567890',deliveries:[]}});
    if(endpoint==='/play-access')return ok({accountId,online:true,leaseSeconds:60,offlineOwned:false});
    if(endpoint==='/progress')return ok({progress:{}});
    if(endpoint==='/account')return ok({accountId,entitlements:{}});
    throw Error('Unmocked request blocked: '+endpoint);
   };
   if(signedIn)verifiedAccount(w,{fetchImpl:extraFetch});else w.fetch=extraFetch;
   for(const [key,value] of Object.entries(stored))w.localStorage.setItem(key,value);
  },
 });
 const w=dom.window,d=w.document;
 w.eval(fs.readFileSync(path.join(assets,'local-transfer.js'),'utf8'));
 const register=w.FonsoLocalTransfer.setEngine; w.FonsoLocalTransfer.setEngine=engine=>{w.__testEngine=engine;register(engine);};
 w.eval(script);
 return{dom,w,d,errors,requests,workerRequests,authOpens,get exchanges(){return exchanges;},get nativeSession(){return nativeSession;},
  snapshot:()=>Object.fromEntries(Array.from({length:w.localStorage.length},(_,i)=>{const key=w.localStorage.key(i);return[key,w.localStorage.getItem(key)];})),
 };
}
const button=(d,label)=>[...d.querySelectorAll('button')].find(item=>item.textContent.trim()===label);
const containing=(d,label)=>[...d.querySelectorAll('button')].find(item=>item.textContent.includes(label));
const saved=h=>JSON.parse(h.w.localStorage.getItem('arctic-play.v1.practice.dominion'));
const checks=[];
let first,restored,login,held;
try{
 first=open({script:initialSource});await waitFor(()=>first.d.querySelector('.home-chaturanga'),'retained Home');
 first.d.querySelector('.home-chaturanga').click();
 await waitFor(()=>first.d.querySelector('.cg-panel[data-game=dominion]'),'Chaturanga setup');
 button(first.d,'Learn').click();await waitFor(()=>containing(first.d,'How to play'),'retained Learn tab');
 const learn=containing(first.d,'How to play');assert.ok(learn,'Setup buttons: '+[...first.d.querySelectorAll('.cg-panel button')].map(b=>b.textContent.trim()).join(' | '));learn.click();
 await waitFor(()=>first.d.querySelector('[aria-label="Back from How to Play"]'),'How-to-Play entry');
 assert.match(first.d.body.textContent,/How to play/);
 first.d.querySelector('[aria-label="Back from How to Play"]').click();
 await waitFor(()=>first.d.querySelector('.home-chaturanga'),'return from How-to-Play');
 checks.push('Retained Home opens How-to-Play and returns through its original callback.');

 first.d.querySelector('.home-chaturanga').click();
 await waitFor(()=>containing(first.d,'On this phone'),'local setup');containing(first.d,'On this phone').click();
 await waitFor(()=>saved(first)&&first.d.querySelector('[data-screen="match"]'),'local Chaturanga');
 assert.equal(saved(first).mode,'hotseat');
 assert.deepEqual([...saved(first).humans].sort(),['blue','green','red','yellow']);
 assert.equal(saved(first).state.rulesProfile,'chaturanga-long-dice-v1');
 await waitFor(()=>button(first.d,'Roll both dice'),'retained paired-roll prompt');button(first.d,'Roll both dice').click();
 await waitFor(()=>saved(first).state.dice.rolled,'paired dice roll');
 const rolled=copy(saved(first).state);
 assert.equal(rolled.dice.values.length,2);assert.ok(rolled.dice.values.every(value=>[2,3,4,5].includes(value)));
 let result;
 const canonical=workerContext('bot.js',reply=>{result=reply;});
 await canonical.onmessage({data:{task:'legal',id:'dominion',state:copy(rolled),requestId:'legal'}});
 const legal=result.legal;assert.ok(legal.length);
 const move=legal.find(action=>action.kind==='move');assert.ok(move);
 await canonical.onmessage({data:{task:'apply',id:'dominion',state:copy(rolled),actionId:'invented-retained-fixture-move',requestId:'invalid'}});
 assert.ok(result.error,'Bundled worker must reject an invented move.');
 const guideBack=button(first.d,'Back to the board');if(guideBack)guideBack.click();
 await waitFor(()=>!first.d.querySelector('.ch-roll-guide'),'close post-roll guide');
 const unit=first.d.querySelector('[data-piece="'+move.source.replace(/^piece:/,'')+'"]');assert.ok(unit);
 await waitFor(()=>unit.getAttribute('tabindex')==='0','legal piece becomes actionable');
 unit.dispatchEvent(new first.w.MouseEvent('click',{bubbles:true}));
 await waitFor(()=>unit.getAttribute('aria-pressed')==='true','legal piece selection');
 const target=first.d.querySelector('[data-cell="'+move.target+'"]');assert.ok(target);
 await waitFor(()=>target.getAttribute('tabindex')==='0','legal target becomes actionable');
 target.dispatchEvent(new first.w.MouseEvent('click',{bubbles:true}));
 await waitFor(()=>JSON.stringify(saved(first).state)!==JSON.stringify(rolled),'actual legal board move');
 await canonical.onmessage({data:{task:'apply',id:'dominion',state:copy(rolled),actionId:move.id,requestId:'expected'}});
 assert.deepEqual(saved(first).state,result.state,'UI move must match the APK worker result.');
 checks.push('Local Chaturanga rolls two valid dice, accepts a bundled-worker legal move and rejects an invented move.');

 const beforeBack=copy(saved(first));
 first.d.querySelector('[aria-label="Match options"]').click();await waitFor(()=>first.d.querySelector('.sheet'),'match options');
 assert.equal(first.w.arcticBack(),true);await waitFor(()=>!first.d.querySelector('.sheet'),'native JS Back closes modal');
 assert.equal(first.w.arcticBack(),true);await waitFor(()=>first.d.querySelector('.app[data-screen="lobby"][data-tab="games"]'),'native JS Back returns Games');
 assert.equal(first.w.arcticBack(),true);await waitFor(()=>first.d.querySelector('.home-chaturanga'),'native JS Back returns Home');
 assert.deepEqual(saved(first),beforeBack,'Backing out must preserve the saved match.');
 const transfer=first.w.FonsoLocalTransfer.createExport(first.w.localStorage,first.w.__testEngine);
 assert.equal(transfer.skipped.length,0,JSON.stringify(transfer.skipped)); assert.equal(transfer.payload.matches.length,1); assert.equal(transfer.payload.matches[0].id,'dominion');
 const transferText=JSON.stringify(transfer.payload);
 assert.deepEqual(copy(first.w.FonsoLocalTransfer.parseTransfer(transferText,first.w.__testEngine).matches[0].restored.state),beforeBack.state);
 const stored=first.snapshot();assert.deepEqual(first.errors,[]);first.dom.window.close();first=null;
 restored=open({stored});await waitFor(()=>restored.d.querySelector('.home-chaturanga'),'restart Home');
 assert.deepEqual(saved(restored),beforeBack,'Cold JS restart must preserve stored match bytes.');
 restored.d.querySelector('.home-chaturanga').click();await waitFor(()=>restored.d.querySelector('[data-screen="match"]'),'resume retained match');
 assert.deepEqual(saved(restored),beforeBack,'Resume must keep board, turn, history and match identity.');
 const transferStore=(()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),map};})();
 const api=restored.w.FonsoLocalTransfer,eng=restored.w.__testEngine;
 let receipt=api.importTransfer(transferText,eng,transferStore,()=> 'transfer-fixture',()=>false);assert.equal(receipt.cancelled,true);assert.equal(transferStore.map.size,0);
 receipt=api.importTransfer(transferText,eng,transferStore,()=> 'transfer-fixture',()=>true);assert.equal(receipt.count,1);
 const imported=JSON.parse(transferStore.getItem('arctic-play.v1.practice.dominion'));assert.deepEqual(imported.state,beforeBack.state);assert.equal(imported.migratedLocal,true);assert.equal(imported.progressEligible,false);
 const importedBytes=transferStore.getItem('arctic-play.v1.practice.dominion');receipt=api.importTransfer(transferText,eng,transferStore,()=> 'other',()=>true);assert.equal(receipt.count,0);assert.equal(transferStore.getItem('arctic-play.v1.practice.dominion'),importedBytes);
 const tampered=JSON.parse(transferText);tampered.matches[0].actions[1].id='impossible-action';assert.throws(()=>api.parseTransfer(JSON.stringify(tampered),eng));
 tampered.matches[0].actions[1].id=JSON.parse(transferText).matches[0].actions[1].id;tampered.matches[0].wallet='secret';assert.throws(()=>api.parseTransfer(JSON.stringify(tampered),eng));
 checks.push('Verified local practice transfer reproduces real saved Chaturanga board; consent, no overwrite, non-competitive status and malformed action/extra-field rejection pass.');
 if(previous)checks.push('Chaturanga save from '+initialVersion+' resumed in '+versions[appHash]+' with identical board, turn, history and match identity in JS.');
 checks.push('JS Android-Back closes the modal, returns Home, and a fresh app realm restores the same saved match.');

 const practiceBefore=JSON.stringify(saved(restored));
 const botState=copy(saved(restored).state);
 await canonical.onmessage({data:{task:'legal',id:'dominion',state:botState,requestId:'bot-legal'}});
 const botLegal=result.legal;
 await canonical.onmessage({data:{id:'dominion',state:botState,sequence:1}});
 assert.ok(!result.error);assert.ok(result.action&&botLegal.some(action=>action.id===result.action));assert.ok(result.state);
 assert.equal(JSON.stringify(saved(restored)),practiceBefore,'Isolated bot check cannot change the saved UI match.');
 let lesson;
 const learner=workerContext('learn.js',reply=>{lesson=reply;});
 for(const role of ['king','pawn','horse','elephant','ship']){
  await learner.onmessage({data:{task:'solo',id:'dominion',role,requestId:'solo-'+role}});
  assert.equal(lesson.error,undefined,role);assert.ok(lesson.legal.length,role+' practice moves');
 }
 checks.push('Actual APK bot selects a legal action; all five bundled single-piece practice lessons return legal moves.');

 login=open({signedIn:false});
 await waitFor(()=>containing(login.d,'Sign in or create account')&&!containing(login.d,'Sign in or create account').disabled,'unsigned retained entry');
 assert.equal(login.d.querySelector('.home-chaturanga'),null);
 containing(login.d,'Sign in or create account').click();await waitFor(()=>login.authOpens.length,'mocked Android Para handoff');
 assert.equal(login.authOpens.length,1);assert.match(login.authOpens[0],/^https:\/\/articweb3\.onrender\.com\/arctic-play\/wallet\/\?attempt=/);
 assert.ok(typeof login.w.arcticAuth==='function');
 await Promise.all([login.w.arcticAuth('t'.repeat(43)),login.w.arcticAuth('t'.repeat(43))]);
 await waitFor(()=>login.d.querySelector('.home-chaturanga'),'mocked authenticated return');
 assert.equal(login.exchanges,1,'Duplicate native callbacks must exchange only once.');
 assert.equal(login.w.localStorage.getItem('arctic-play.v1.auth-handoff'),'null');
 checks.push('Unsigned app stays gated; mocked Para PKCE handoff and duplicate native callbacks establish exactly one fixture session.');

 if(['5.12.4','5.12.5'].includes(versions[appHash])){
  if(previous && initialVersion!=='5.12.4'){
   const older=open({signedIn:false,scenario:'pause',script:initialSource});
   try{
    const ready=()=>containing(older.d,'Sign in or create account');
    await waitFor(()=>ready()&&!ready().disabled,'earlier login button');
    ready().click();
    await waitFor(()=>older.authOpens.length,'earlier handoff');
    await older.w.arcticAuth('t'.repeat(43));
    await waitFor(()=>older.d.querySelector('[data-visa-error]'),'reproduce registration pause on '+initialVersion);
    assert(!older.d.querySelector('.home-chaturanga'));
    assert.equal(older.exchanges,1);
    assert(older.requests.some(r=>r.endpoint==='/passport'&&r.method==='POST'));
    checks.push('Prior '+initialVersion+' reproduced the enrollment stop after the mock callback. No automatic Home transition.');
   }finally{older.dom.window.close()}
  }
  for(const scenario of ['pause','denied','outage','consent','wrong-id','enabled','race','other-chain']){
   const trial=open({signedIn:false,scenario});
   try{
    const ready=()=>containing(trial.d,'Sign in or create account');
    await waitFor(()=>ready()&&!ready().disabled,'start '+scenario);
    ready().click();
    await waitFor(()=>trial.authOpens.length,'handoff '+scenario);
    await trial.w.arcticAuth('t'.repeat(43));
    const count=(path,method='GET')=>trial.requests.filter(r=>r.endpoint===path&&r.method===method).length;
    await waitFor(()=>count('/passport')&&count('/play-access','POST'),'authenticated reads '+scenario);
    const home=()=>trial.d.querySelector('.home-chaturanga');
    if(['pause','race','enabled'].includes(scenario)){
      await waitFor(home,'Home '+scenario);
      assert(!trial.d.body.textContent.includes('Registration unavailable'));
    }else{
      await waitFor(()=>trial.d.querySelector('[data-visa-error]')||!trial.d.querySelector('.passport-entry'),'blocked '+scenario);
      await sleep(80);
      assert.equal(home(),null,scenario);
    }
    assert.equal(trial.exchanges,1);
    assert.equal(count('/passport/config'),scenario==='wrong-id'?0:1,scenario);
    assert.equal(count('/passport','POST'),['race','enabled'].includes(scenario)?1:0,scenario);
    assert.equal(count('/early/signup','POST'),0);
    const stored=trial.snapshot();
    if(scenario!=='enabled')assert(!Object.keys(stored).some(k=>k.includes('antarctic-visa.v1.')),scenario);
    assert.deepEqual(trial.errors,[]);
   }finally{trial.dom.window.close()}
  }
  checks.push('Paused enrollment permits authorized play without a registration write. Tests also cover a late pause, enabled enrollment, wrong chain, failed access, pending consent, identity mismatch and generic outage.');
 }
 held=open({signedIn:false,unavailable:true});
 await waitFor(()=>held.d.body.textContent.includes('The account service is unavailable'),'unavailable-service entry');
 assert.equal(held.d.querySelector('.home-chaturanga'),null);assert.equal(held.authOpens.length,0);
 assert.ok(held.requests.some(request=>request.endpoint==='/capabilities'));
 checks.push('Unavailable account service cannot expose Home or open an authentication browser.');
 for(const h of [restored,login,held])assert.deepEqual(h.errors,[]);
 console.log(JSON.stringify({version:versions[appHash],inputProfile:migration?'fonso-package-migration-fixture':unsignedPreparation?'unsigned-corrective-preparation':'original-retained-apk',appSha256:appHash,workerSha256:Object.fromEntries(Object.entries(workerSources).map(([name,value])=>[name,sha(value)])),passed:checks.length,checks,pinnedRuntimeJavaScript:true,actualAPKJavaScript:true,actualAPKWorkers:true,imagesDecoded:false,nativeAndroidExecuted:false,physicalDevice:false,livePara:false,network:'fixtures only; WebSocket and XMLHttpRequest disabled'},null,2));
}finally{for(const h of [first,restored,login,held])h?.dom.window.close();}
