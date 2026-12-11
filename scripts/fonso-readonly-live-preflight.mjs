// Post-deploy verification only. No provider authentication, account creation,
// signup, wallet actions, collectible sends, live gameplay or transactions.
// One expiring PKCE attempt is created only after every read-only hold passes.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
const base='https://articweb3.onrender.com',expected='55b21462a73199cd699fd8d8df26a822deaa8038',origin='https://appassets.androidplatform.net';
const emit=(label,data)=>console.log('FONSO_LIVE_GATE '+JSON.stringify({label,...data}));
async function get(path,kind='json',headers={}){
 const r=await fetch(base+path,{redirect:'error',headers:{'Cache-Control':'no-cache',...headers},signal:AbortSignal.timeout(75000)});
 assert.equal(r.status,200,path+' status');
 assert.match(r.headers.get('content-type')||'',kind==='json'?/^application\/json\b/:kind==='html'?/^text\/html\b/:/javascript/,path+' content type');
 return {r,body:kind==='json'?await r.json():await r.text()};
}
try {
 const {body:h}=await get('/healthz');
 assert.equal(h.schema,'artic.health.v1');assert.equal(h.service,'artic-web3-server');assert.equal(h.check,'liveness');assert.equal(h.ok,true);assert.equal(h.status,'alive');
 emit('liveness',{passed:true,schema:h.schema});
 const {body:r}=await get('/readyz');
 assert.equal(r.schema,'artic.health.v1');assert.equal(r.service,'artic-web3-server');assert.equal(r.check,'readiness');assert.equal(r.ok,true);assert.equal(r.status,'ready');assert.equal(r.dependencies.database.required,true);assert.equal(r.dependencies.database.status,'ready');assert.equal(r.dependencies.startup.status,'ready');
 emit('readiness',{passed:true,database:r.dependencies.database,startup:r.dependencies.startup});
 const {body:g}=await get('/arctic-play/health');
 assert.equal(g.ok,true);assert.equal(g.buildCommit,expected);
 for(const c of ['account-play-v1','browser-play-v1','chaturanga-long-dice-v1','fair-play-v1'])assert.ok(g.capabilities.includes(c),c);
 emit('runtime',{passed:true,commit:g.buildCommit,gameCount:g.games.length,capabilities:g.capabilities});
 const {body:s}=await get('/launch/status');
 assert.equal(s.lockedMatchMode,'off');assert.equal(s.highStakesAllowed,false);assert.equal(s.legalPublicMainnetApproved,false);
 emit('paid-hold',{passed:true,mode:s.lockedMatchMode,highStakesAllowed:s.highStakesAllowed,publicApproved:s.legalPublicMainnetApproved});
 const {body:c}=await get('/arctic-play/v3/auth/para/config','json',{Origin:origin});
 assert.equal(c.enabled,true);assert.equal(c.provider,'para');assert.equal(c.environment,'BETA');assert.equal(c.chainId,46630);assert.equal(c.earlySignup.enabled,false);
 emit('para-config',{passed:true,provider:c.provider,environment:c.environment,chainId:c.chainId,automaticEnrollment:c.earlySignup.enabled});
 const {body:d}=await get('/arctic-play/v3/passport/delivery/config');
 assert.equal(d.enabled,false);assert.equal(d.ready,false);assert.equal(d.status,'disabled');
 emit('sender-hold',{passed:true,enabled:d.enabled,ready:d.ready,status:d.status});
 const {body:cap}=await get('/arctic-play/v3/capabilities','json',{Origin:origin});
 assert.equal(cap.accountPlay,true);assert.equal(cap.cloud,true);
 emit('account-store',{passed:true,cloud:cap.cloud,accountPlay:cap.accountPlay});
 // Verify the actually served wallet portal, including compiled callback guard.
 const {r:portal,body:html}=await get('/arctic-play/wallet/','html');
 assert.match(portal.headers.get('cache-control')||'',/no-store/);assert.equal(portal.headers.get('referrer-policy'),'no-referrer');
 const entries=[...html.matchAll(/(?:src|href)=["'](\/arctic-play\/wallet\/assets\/[^"']+\.js)["']/g)].map(m=>m[1]);
 assert.ok(entries.length,'Missing compiled portal assets');
 let hasFonso=false,hasLegacy=false,checked=0;
 const visited=new Set(),todo=[...new Set(entries)];
 while(todo.length&&checked<24&&!(hasFonso&&hasLegacy)){
   const path=todo.shift();if(visited.has(path))continue;visited.add(path);
   const {body}=await get(path,'js');checked++;
   hasFonso ||= body.includes('antarcticgaming.co.fonso:');
   hasLegacy ||= body.includes('arcticplay:');
   for(const match of body.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)["'](\.\/[A-Za-z0-9._-]+\.js)["']/g)){
    const next=new URL(match[1],base+path).pathname;
    if(next.startsWith('/arctic-play/wallet/assets/')&&!visited.has(next))todo.push(next);
   }
 }
 assert.ok(hasFonso&&hasLegacy,'Compiled portal callback compatibility not established');
 emit('wallet-portal',{passed:true,compiledAssetsChecked:checked,fonsoCallback:hasFonso,legacyCallback:hasLegacy});
 // No identity supplied and no completion/exchange: only an expiring login
 // attempt (same request as the APK). Never print the attempt or its verifier.
 const challenge=createHash('sha256').update(randomBytes(32).toString('base64url')).digest('base64url');
 const response=await fetch(base+'/arctic-play/v3/auth/para/start',{method:'POST',redirect:'error',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({platform:'android-fonso',purpose:'login',challenge}),signal:AbortSignal.timeout(15000)});
 assert.equal(response.status,200,'FONSO auth start');assert.match(response.headers.get('content-type')||'',/^application\/json\b/);
 assert.equal(response.headers.get('access-control-allow-origin'),origin);assert.match(response.headers.get('cache-control')||'',/no-store/);
 const result=await response.json();const url=new URL(result.url);
 assert.equal(url.origin,base);assert.equal(url.pathname,'/arctic-play/wallet/');assert.equal(url.searchParams.get('provider'),'para');assert.equal(url.searchParams.get('client'),'fonso');assert.match(url.searchParams.get('attempt')||'',/^[A-Za-z0-9_-]{43}$/);
 emit('signed-client-start',{passed:true,client:'fonso',provider:'para',originAllowed:true,accountCreated:false,completionAttempted:false});
 emit('result',{passed:true,existingAccountDeviceTestRequired:true});
}catch(e){
 // Do not print error values that might include credentials, attempt URLs, or server bodies.
 emit('result',{passed:false,error:e.name,gate:String(e.message||'').split('\n')[0].slice(0,180).replace(/(?:https?:\/\/[^\s]+|[A-Za-z0-9_-]{43,})/g,'[redacted]')});process.exitCode=1;
}
