// Replay existing profile test positions through all three implementations.
// The wrapper exists only in this isolated test process.
const {worker}=require('./drill-engines.cjs')
const assert=require('node:assert/strict')
const ct=require('../../../frontend/src/games/co-tu-lenh/rules.js')
const svc=require('../../../server/coTuLenhEngine.cjs')
const meta=require('../../../frontend/public/assets/co-tu-lenh/youtuber-rules-v1.json')
const apk=worker('co-tu-lenh-bot','{moves:K,apply:oe}').engine
const plain=v=>JSON.parse(JSON.stringify(v))
const compare=(a,b)=>assert.deepEqual(plain(a),plain(b))
const serverApply=svc.applyAction
assert.equal(meta.id,ct.DEFAULT_PROFILE)
assert.equal(meta.engineVersion,ct.VERSION)
assert.equal(meta.status,'Research Draft')
assert.equal(ct.VERSION,svc.VERSION)
const profileIds=Object.keys(ct.RULE_PROFILES)
assert.equal(profileIds.length,5)
const covered=new Set()
let actions=0
function verify(state,action){
  const before=JSON.stringify(state)
  const all=ct.allLegalActions(state)
  compare(svc.allLegalActions(state),all)
  compare(apk.moves(state),all)
  const next=serverApply(state,action)
  compare(apk.apply(state,action),next)
  compare(ct.applyAction(state,action),next)
  assert.equal(JSON.stringify(state),before)
  covered.add(state.rulesProfile)
  actions++
  return next
}
for(const id of profileIds){
  let s=ct.createInitialState(id)
  compare(s,svc.createInitialState(id))
  for(let i=0;i<6;i++){
    const choices=ct.allLegalActions(s)
    assert(choices.length)
    s=verify(s,choices[(17*i+3)%choices.length])
  }
}
assert.deepEqual([...covered].sort(),profileIds.sort())
svc.applyAction=verify
process.once('beforeExit',()=>{
  assert(actions>30,'No scenario replays')
  console.log('APK, server and client agree on',actions,'actions across',covered.size,'profiles')
})
import('../../../tests/co-tu-lenh-youtuber.test.mjs').catch(err=>{console.error(err);process.exitCode=1})
