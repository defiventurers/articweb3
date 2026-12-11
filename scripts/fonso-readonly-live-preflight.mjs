// Public endpoint checks only. No auth attempts, login, signup, wallet writes or transactions.
const base='https://articweb3.onrender.com';
const checks=[
 ['/healthz',j=>({ok:j.ok,schema:j.schema,check:j.check,status:j.status})],
 ['/readyz',j=>({ok:j.ok,schema:j.schema,check:j.check,status:j.status,database:j.dependencies?.database,startup:j.dependencies?.startup})],
 ['/arctic-play/health',j=>({ok:j.ok,buildCommit:j.buildCommit,version:j.version,games:j.games?.map(g=>g.id),capabilities:j.capabilities})],
 ['/runtime/status',j=>({launchMode:j.launchMode,highStakesAllowed:j.highStakesAllowed,legalPublicMainnetApproved:j.legalPublicMainnetApproved,chainId:j.chainId,databaseConfigured:j.databaseConfigured,nodeVersion:j.nodeVersion})],
 ['/arctic-play/v3/auth/para/config',j=>({enabled:j.enabled,provider:j.provider,environment:j.environment,chainId:j.chainId,earlyEnrollment:j.earlySignup?.enabled})],
 ['/arctic-play/v3/passport/delivery/config',j=>({enabled:j.enabled,ready:j.ready,status:j.status,chainId:j.chainId})],
 ['/arctic-play/wallet/',null]
];
for(const [route,select] of checks){
 try{
  const response=await fetch(base+route,{method:'GET',redirect:'error',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(75000)});
  const type=response.headers.get('content-type')||'',body=await response.text();
  const result={route,status:response.status,type};
  if(select&&type.includes('application/json'))result.data=select(JSON.parse(body));
  if(!select)result.portalHtml=type.includes('text/html')&&body.includes('/arctic-play/wallet/');
  console.log('FONSO_PUBLIC_PROBE '+JSON.stringify(result));
 }catch(error){console.log('FONSO_PUBLIC_PROBE '+JSON.stringify({route,error:error.name}));}
}
