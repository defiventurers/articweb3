'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {SOURCE,ANDROID_SOURCE,CONSENT,enrollment,androidEnrollment,recordEnrollment,createEarlySignup}=require('../earlySignup');
const input={consentVersion:CONSENT,adultConfirmed:true};
const newAccount=id=>({id,gameWallet:{provider:'para',chainId:46630}});
test('origins and adult consent remain separate',()=>{
 assert.throws(()=>androidEnrollment(input,'https://antarcticgaming.co',10),{status:403});
 assert.throws(()=>androidEnrollment({...input,adultConfirmed:false},'https://appassets.androidplatform.net',10));
 assert.throws(()=>enrollment(input,'https://appassets.androidplatform.net',10),{status:403});
 assert.throws(()=>recordEnrollment({id:'bad',gameWallet:{provider:'para',chainId:1}},androidEnrollment(input,'https://appassets.androidplatform.net',10),10),{status:409});
});
test('both channels share the first enrollment and same fulfillment worker',async()=>{
 const web=newAccount('a'),app=newAccount('b');
 recordEnrollment(web,enrollment(input,'https://antarcticgaming.co',10),10);
 recordEnrollment(web,androidEnrollment(input,'https://appassets.androidplatform.net',20),20);
 recordEnrollment(app,androidEnrollment(input,'https://appassets.androidplatform.net',13),13);
 recordEnrollment(app,enrollment(input,'https://antarcticgaming.co',25),25);
 assert.equal(web.earlySignup.source,SOURCE);assert.equal(web.earlySignup.firstAt,10);
 assert.equal(app.earlySignup.source,ANDROID_SOURCE);assert.equal(app.earlySignup.firstAt,13);
 const calls=[],accounts={a:web,b:app};
 const store={get:async(type,id)=>accounts[id]},passports={autoRegister:async(a,at)=>{calls.push([a.id,at]);await Promise.resolve()}};
 const service=createEarlySignup({store,passports,enabled:true,androidEnabled:true});
 await Promise.all([service.fulfill('a'),service.fulfill('a'),service.fulfill('b')]);
 assert.deepEqual(calls,[['a',10],['b',13]]);
 assert.equal((await service.fulfill('not-enrolled')).status,'consent_required');
 const disabled=createEarlySignup({store,passports,enabled:false,androidEnabled:true});assert.equal((await disabled.fulfill('b')).status,'disabled');
});
