// GET and eth_* read-only probes. No sign-up, signer, account, mint or state changes.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const base='https://articweb3.onrender.com';
const sha='55b21462a73199cd699fd8d8df26a822deaa8038';
const output=(gate,data)=>console.log('EARLY_ACCESS_GATE '+JSON.stringify({gate,...data}));
async function get(url,type='json',status=200){
 const r=await fetch(url,{redirect:'error',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000)});
 assert.equal(r.status,status,url+' status');assert.match(r.headers.get('content-type')||'',type==='json'?/application\/json/:type==='js'?/javascript/:/text\/html/);
 return {r,body:type==='json'?await r.json():await r.text()};
}
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
async function website(){
 const site='https://antarcticgaming.co';
 const {r,body:html}=await get(site+'/early/','html');
 const {body:js}=await get(site+'/early/passport-launch.js','js');
 output('website',{scriptBlob:hash(js),reviewedScript:hash(js)==='190bb98c9f41c44a43b11ae40eb2631428702a49',newCacheVersion:html.includes('session-safety-20261211'),cspPresent:!!r.headers.get('content-security-policy')});
}
async function main(){
 const {body:h}=await get(base+'/healthz');
 const {body:r}=await get(base+'/readyz');
 const {body:g}=await get(base+'/arctic-play/health');
 assert.equal(h.ok,true);assert.equal(r.ok,true);assert.equal(r.schema,'artic.health.v1');assert.equal(r.dependencies.database.required,true);assert.equal(r.dependencies.database.status,'ready');assert.equal(g.buildCommit,sha);
 output('backend',{ready:true,commit:g.buildCommit});
 const {body:s}=await get(base+'/launch/status');assert.equal(s.lockedMatchMode,'off');assert.equal(s.highStakesAllowed,false);assert.equal(s.legalPublicMainnetApproved,false);
 output('paid-hold',{off:true});
 const {body:c}=await get(base+'/arctic-play/v3/auth/para/config');
 assert.equal(c.enabled,true);assert.equal(c.environment,'BETA');assert.equal(c.chainId,46630);
 output('para',{enabled:c.enabled,chainId:c.chainId,automaticEnrollment:c.earlySignup.enabled});
 const {body:d}=await get(base+'/arctic-play/v3/passport/delivery/config');
 output('sender',{enabled:d.enabled,ready:d.ready,status:d.status,checkStage:d.checkStage,chainId:d.chainId,contract:d.contract,signer:d.signer,minter:d.minter,funded:d.funded,eggReady:d.eggReady,kinds:d.kinds});
 const {body:p}=await get(base+'/arctic-play/v3/passport/metadata/46630/3.json');
 assert.equal(p.properties.chainId,46630);assert.equal(String(p.properties.tokenId),'3');
 output('passport-metadata',{name:p.name,chainId:p.properties.chainId});
 for(const n of [1,33]){
  const {body:e}=await get(base+'/arctic-play/v3/passport/egg-metadata/46630/'+n+'.json');
  assert.equal(e.properties.chainId,46630);
  output('egg-metadata',{edition:n,name:e.name});
 }
 await website();
 if(d.enabled){assert.equal(d.chainId,46630);assert.equal(d.contract?.toLowerCase(),'0xf059141a4e21ef5786e66e96f1c4357858a0de11');}
 output('result',{observationsComplete:true,senderReady:d.ready===true&&d.eggReady===true,automaticEnrollment:c.earlySignup.enabled});
}
main().catch(e=>{output('failure',{name:e.name,message:String(e.message).split('\n')[0].slice(0,220)});process.exitCode=1;});
