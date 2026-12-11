// Rehearse the signed FONSO client's exact login contract through the real
// startup/bootstrap path. Loopback only; no live Para, credentials, database or mint.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {generateKeyPairSync,randomBytes,createHash,sign} = require('node:crypto');
const {Wallet} = require('ethers');
const {startFreeBackend} = require('./helpers/free-multiplayer-fixture.cjs');
const ANDROID='https://appassets.androidplatform.net',PORTAL='https://articweb3.onrender.com';
const hash=x=>createHash('sha256').update(x).digest('hex');

test('FONSO signed-client contract: actual boot, compiled wallet portal, isolated PKCE and legacy identity continuity', {timeout:60000}, async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'fonso-auth-fixture-'));
 const file=path.join(dir,'accounts.json');
 const pair=generateKeyPairSync('rsa',{modulusLength:2048});
 const jwk={...pair.publicKey.export({format:'jwk'}),kid:'fonso-fixture',alg:'RS256',use:'sig'};
 const wallet=Wallet.createRandom();
 const backend=await startFreeBackend(t,{companyFile:file,paraJwk:jwk,registrationPaused:true});
 t.after(async()=>{await backend.close();await fs.rm(dir,{recursive:true,force:true});});
 const call=async(route,data,session,origin=ANDROID)=>{
  const response=await fetch(backend.base+'/arctic-play/v3'+route,{
   method:data===undefined?'GET':'POST',
   headers:{Origin:origin,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session}:{})},
   ...(data===undefined?{}:{body:JSON.stringify(data)}),redirect:'error',signal:AbortSignal.timeout(10000)});
  assert.match(response.headers.get('content-type')||'',/^application\/json\b/);
  assert.equal(response.headers.get('access-control-allow-origin'),origin);
  assert.match(response.headers.get('cache-control')||'',/no-store/);
  return {status:response.status,body:await response.json()};
 };
 function token(){
  const now=Math.floor(Date.now()/1000),header={alg:'RS256',kid:jwk.kid};
  const claims={aud:'qa-app-key',sub:'existing-fixture-identity',iat:now,exp:now+600,data:{userId:'existing-fixture-identity',authType:'email',email:'fixture@example.test',wallets:[{id:'fixture-wallet',type:'EVM',address:wallet.address}]}};
  const raw=[header,claims].map(x=>Buffer.from(JSON.stringify(x)).toString('base64url')).join('.');
  return raw+'.'+sign('RSA-SHA256',Buffer.from(raw),pair.privateKey).toString('base64url');
 }
 const begin=async platform=>{
  const verifier=randomBytes(32).toString('base64url');
  const start=await call('/auth/para/start',{platform,purpose:'login',challenge:createHash('sha256').update(verifier).digest('base64url')});
  assert.equal(start.status,200);
  const u=new URL(start.body.url);
  assert.equal(u.origin,PORTAL);assert.equal(u.pathname,'/arctic-play/wallet/');
  assert.equal(u.searchParams.get('provider'),'para');
  assert.equal(u.searchParams.get('client'),platform==='android-fonso'?'fonso':null);
  const attempt=u.searchParams.get('attempt');assert.match(attempt,/^[A-Za-z0-9_-]{43}$/);
  const next=await call('/auth/para/attempt',{attempt},undefined,PORTAL);assert.equal(next.status,200);
  assert.equal(next.body.chainId,46630);
  const done=await call('/auth/para/complete',{attempt,idToken:token(),address:wallet.address,signature:await wallet.signMessage(next.body.message)},undefined,PORTAL);
  assert.equal(done.status,200);
  const callback=new URL(done.body.returnTo);assert.equal(callback.protocol,platform==='android-fonso'?'antarcticgaming.co.fonso:':'arcticplay:');
  assert.equal(callback.hostname,'auth');
  const ticket=callback.searchParams.get('ticket');assert.match(ticket,/^[A-Za-z0-9_-]{43}$/);
  assert.equal((await call('/auth/para/complete',{attempt,idToken:token(),address:wallet.address,signature:await wallet.signMessage(next.body.message)},undefined,PORTAL)).status,401);
  return {ticket,verifier};
 };
 const cfg=await call('/auth/para/config');assert.equal(cfg.status,200);assert.equal(cfg.body.enabled,true);assert.equal(cfg.body.earlySignup.enabled,false);
 const caps=await call('/capabilities');assert.equal(caps.body.accountPlay,true);
 const old=await begin('android');
 const oldLogin=await call('/auth/exchange',old);assert.equal(oldLogin.status,200);
 const saved=await call('/progress',{progress:{'how-to-play.v1':{dominion:{completed:1}}}},oldLogin.body.session);
 assert.equal(saved.status,200);
 const next=await begin('android-fonso');
 assert.equal((await call('/auth/exchange',{ticket:next.ticket,verifier:old.verifier})).status,401);
 const restored=await call('/auth/exchange',next);assert.equal(restored.status,200);
 assert.equal(restored.body.accountId,oldLogin.body.accountId);assert.equal(restored.body.wallet.address,oldLogin.body.wallet.address);
 assert.equal(restored.body.isNew,false);assert.equal((await call('/auth/exchange',next)).status,401);
 const progress=await call('/progress',undefined,restored.body.session);
 assert.equal(progress.status,200);assert.equal(progress.body.progress['how-to-play.v1'].dominion.completed,1);
 const docs=JSON.parse(await fs.readFile(file,'utf8'));
 assert.equal(Object.keys(docs).filter(k=>k.startsWith('account:')).length,1);
 assert.equal(Object.keys(docs).filter(k=>k.startsWith('auth-identity:')).length,1);
 assert.equal(docs['account:'+restored.body.accountId].earlyEnrollment,undefined);
 const {isAllowedWalletReturn}=await import('../wallet-build/auth-return.mjs');
 assert.equal(isAllowedWalletReturn('antarcticgaming.co.fonso://auth?ticket='+next.ticket,PORTAL),true);
 assert.equal(isAllowedWalletReturn('https://external.example/collect?ticket='+next.ticket,PORTAL),false);

 // The provider build must be the one actually served by the startup wrapper,
 // not merely a patched source module or a stale checked-in HTML placeholder.
 const portal=await fetch(backend.base+'/arctic-play/wallet/',{redirect:'error'});
 assert.equal(portal.status,200);assert.match(portal.headers.get('content-type')||'',/^text\/html\b/);
 assert.match(portal.headers.get('cache-control')||'',/no-store/);
 assert.equal(portal.headers.get('referrer-policy'),'no-referrer');
 const html=await portal.text();
 assert.match(html,/\/arctic-play\/wallet\/assets\/[^"']+\.js/);
 const assetDir=path.resolve(__dirname,'../gameWalletWeb/assets');
 let callbacks=0;
 for(const name of await fs.readdir(assetDir)){
  if(!name.endsWith('.js'))continue;
  const bytes=await fs.readFile(path.join(assetDir,name));
  if(!bytes.includes('antarcticgaming.co.fonso:'))continue;
  const res=await fetch(backend.base+'/arctic-play/wallet/assets/'+encodeURIComponent(name),{redirect:'error'});
  assert.equal(res.status,200);
  assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(bytes));
  callbacks++;
 }
 assert.ok(callbacks>0,'Built and served wallet portal must contain the FONSO callback');
 console.log('FONSO_BOOTSTRAP_LOGIN_VERIFIED: separate legacy/FONSO callbacks; same fixture account and wallet; progress retained; one-use PKCE; compiled portal served; enrollment and senders off.');
});
