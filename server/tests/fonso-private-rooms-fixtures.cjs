// Test-only adapters. No credentials, real auth, DB, public chain or fair-proof services used.
// The room service, seat tokens, access model, rules, action validation and worker are untouched.
const Module=require('node:module'),original=Module._load;
Module._load=function(request,parent,isMain){
 if(parent?.filename?.endsWith('/arcticPlayService.js')&&request==='./companyService')return {createCompanyService:()=>({
  store:{configured:false,transact:async(kind,id,fn)=>{if(kind!=='account'||!id.startsWith('fixture-account-'))throw Error('Nonfixture data access');return fn({id,accessProgress:{},entitlements:{}})}},withAccountSession:async(token,fn)=>{if(!/^fixture-account-[a-z0-9-]+$/i.test(token||''))throw Error('Fixture sign-in required');return fn({id:token})},
  syncPassportAchievements:async()=>{},attachProofService:()=>{},handleHttp:()=>false,close:async()=>{}
 })};
 if(parent?.filename?.endsWith('/arcticPlayService.js')&&request==='./fairPlayService')return {createFairPlayService:()=>({
  enabled:()=>false,summary:()=>({available:false}),continuationBlockReason:()=>'',start:async room=>{if(room.fairEnabled)throw Error('Fixture does not test signed games')},
  apply:async()=>{throw Error('Signed games are not covered by this fixture')},validateKey:async()=>{throw Error('Signed games are not covered by this fixture')}
 })};
 return original.apply(this,arguments);
};
