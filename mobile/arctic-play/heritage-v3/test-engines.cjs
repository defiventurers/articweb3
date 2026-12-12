// Offline arranged positions. Expose engine exports only in an isolated test copy in memory.
// No game files, saved games or browser storage are written.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const root=process.argv[2]
const cases = require('./exercises.json')
const hashes={'bot':'d59a9487d7e41b4d3b7bd53c28fdbf844d3518fe91af140638c6ba404482336d','learn':'2da2a951aab162694bfb173f2d4c8cc9469d6f941b5194f96673a93d6407f65f','shanshui-bot':'994891da67d3801fe1b7451c557923c1ded11eb5a40b28cf5bba2863d014dd8f','co-tu-lenh-bot':'d8e4b288fc0fc66cb4832ad376489c039f625a3f834e53cada11da71b83baccc'}
function worker(name,scope) {
  const raw=fs.readFileSync(path.join(root,name+'.js'),'utf8')
  assert.equal(createHash('sha256').update(raw).digest('hex'),hashes[name])
  const ctx={performance,structuredClone,self:{},crypto}
  vm.runInNewContext(raw.replace('self.onmessage=', 'self.engine='+scope+';self.onmessage='),ctx)
  return ctx.self
}
const e=worker('bot','Go').engine, learn=worker('learn','{}')
const check=(id,answer,fn)=>{
  const data=cases.find(c=>c.tale===id)
  assert.equal(data.answers[data.correctIndex],answer)
  fn()
  console.log('PASS',id)
}
const act=(k,s,fn)=>{const a=e.actions(k,s).find(fn);assert(a,'Missing action for '+k);return e.apply(k,s,a.id)}
function lesson(id,kind){
  let r
  learn.postMessage=x=>r=x
  learn.onmessage({data:{id,task:'lesson',kind}})
  assert(!r.error);return r
}
function shogi(layout) {
  let s=e.create('shogi');s.board.fill(null)
  for(const [pos,team,type] of [[80,'red','king'],[0,'blue','king'],...layout])s.board[pos]={id:team+type,side:team,type,promoted:false}
  return s
}
check('shogi-t05','Drop it from your hand on a legal empty square.',()=>{
  let s=shogi([[58,'red','silver'],[49,'blue','silver']])
  s=act('shogi',s,a=>a.raw.from===58 && a.raw.to===49)
  assert.equal(s.hands.red.silver,1)
  s=act('shogi',s,a=>a.raw.from===0)
  const a=e.actions('shogi',s).filter(a=>a.source==='hand:silver')
  assert(a.length>0 && a.every(x=>!s.board[x.target]))
  const after=e.apply('shogi',s,a[0].id)
  assert.equal(after.board[a[0].target].promoted,false)
  assert.equal(after.hands.red.silver,0)
  assert.throws(()=>e.apply('shogi',s,'drop|hand:silver|49|0'))
})
check('shogi-t09','The pawn',()=>{
  for (const [type,from,to,expected] of [['pawn',13,4,1],['bishop',31,21,2]]){
    const s=shogi([[from,'red',type]])
    const actions=e.actions('shogi',s).filter(a=>a.raw.from===from&&a.raw.to===to)
    assert.equal(actions.length,expected);assert(actions.some(a=>a.promote))
    for(const a of actions)assert.equal(e.apply('shogi',s,a.id).board[to].promoted,a.promote)
  }
})
const transferred=[]
check('sanguo-t04','Red',()=>{
  // Exercise all three mandatory transfer states at claim time.
  const seats=['red','green','blue']
  for(let i=0;i<3;i++){
    const victor=seats[i],defeated=seats[(i+1)%3]
    let s=e.create('sanguo');s.turn=victor;s.pending={defeated,victor,reason:'stalemate',matingPieceId:null}
    const after=act('sanguo',s,a=>a.kind==='claim')
    const army=after.pieces.filter(p=>p.sector===defeated&&p.role!=='king'&&!p.captured)
    assert.equal(army.length,15);assert(army.every(p=>p.controller===victor));assert(after.defeated.includes(defeated))
    transferred.push({victor,defeated,after})
  }
})
check('sanguo-t05','On Red’s turn, to a legal target',()=>{
  for(const {victor,defeated,after} of transferred){
    const owns=a=>a.source.startsWith('piece:'+defeated+'-')
    assert(!e.actions('sanguo',after).some(owns))
    const next=act('sanguo',after,a=>a.kind==='move')
    assert.equal(next.turn,victor)
    const a=e.actions('sanguo',next).find(owns);assert(a);assert.throws(()=>e.apply('sanguo',after,a.id))
    assert(e.apply('sanguo',next,a.id))
  }
})
check('sanyou-t03','Exactly two steps forward',()=>{
  for(const team of ['red','green','blue']){
    const s=e.create('sanyou');s.turn=team
    const options=e.actions('sanyou',s).filter(a=>a.source==='piece:'+team+'-flag-1')
    assert.equal(options.length,1);assert.equal(options[0].target,team+':L4-5')
    assert(e.apply('sanyou',s,options[0].id))
  }
})
check('sanyou-t05','Only the other clear diagonal',()=>{
  const s=e.create('sanyou')
  const fire=()=>e.actions('sanyou',s).filter(a=>a.source==='piece:red-fire-1')
  const before=fire();assert.equal(before.length,2)
  s.pieces.find(p=>p.id==='red-fire-2').node=before[0].target
  assert.equal(fire().length,1);assert.equal(fire()[0].target,before[1].target)
  assert.throws(()=>e.apply('sanyou',s,before[0].id))
})
check('sannin-t03','Use Green’s forward directions.',()=>{
  const s=e.create('sannin')
  let axes=[]
  for(const seat of ['red','green','blue']){
    s.turn=seat
    const unit=s.pieces.find(p=>p.id===seat+'-pawn-1')
    const moves=e.actions('sannin',s).filter(a=>a.source==='piece:'+unit.id)
    assert.equal(moves.length,2)
    axes.push(moves.map(a=>a.target.split(',').map((x,i)=>x-unit.cell.split(',')[i]).join(',')).sort().join('|'))
  }
  assert.equal(new Set(axes).size,3)
})
check('sannin-t04','No',()=>{
  for(const alliance of [null,['green','red']]){
    const s=e.create('sannin');s.alliance=alliance;s.pieces.find(x=>x.id.includes('red-king')).cell='1,0'
    const next=act('sannin',s,a=>a.source.includes('king')&&a.target==='0,0')
    assert.equal(next.outcome?.type==='garden',!alliance)
  }
})
let activated
check('yanyi-t04','Red',()=>{
  const r=lesson('yanyi','special')
  assert(!r.state.hanOwner);activated=e.apply('yanyi',r.state,r.legal[0].id)
  assert.equal(activated.hanOwner,'red');assert.equal(activated.alliance.length,2)
})
check('yanyi-t05','Red on its turn',()=>{
  const onTurn={...activated,turn:'red'}
  const pieces=onTurn.pieces.filter(p=>p.origin==='han')
  assert.equal(pieces.length,4)
  for(const p of pieces){
    assert.equal(p.owner,'red');const a=e.actions('yanyi',onTurn).find(a=>a.source==='piece:'+p.id)
    assert(a);assert.throws(()=>e.apply('yanyi',activated,a.id));assert(e.apply('yanyi',onTurn,a.id))
  }
})
const ct=require('../../../frontend/src/games/co-tu-lenh/rules.js')
const c=worker('co-tu-lenh-bot','{moves:K,apply:oe}').engine
check('co-tu-lenh-t05','No',()=>{
  const s=ct.createInitialState()
  const opts=c.moves(s).filter(a=>a.id==='red-01')
  assert(opts.some(a=>a.kind==='move'&&a.x===7&&a.y===0))
  assert(!opts.some(a=>a.kind==='move'&&a.x===5&&a.y===1))
})
check('co-tu-lenh-t06','Aboard the carrier at its new square',()=>{
  let s=ct.createInitialState()
  const step=fn=>{const a=c.moves(s).find(fn);assert(a);s=c.apply(s,a)}
  step(a=>a.id==='red-15'&&a.kind==='embark'&&a.x===2&&a.y===3)
  step(a=>a.id==='blue-01'&&a.kind==='move')
  step(a=>a.id==='red-10'&&a.kind==='move'&&a.x===2&&a.y===4)
  const p=s.pieces.find(p=>p.id==='red-15')
  assert.equal(p.carrier,'red-10');assert.equal(p.x,2);assert.equal(p.y,4)
})
const sh=require('../../../frontend/src/games/shanshui-xiangqi/rules.js')
const z=worker('shanshui-bot','{moves:D,apply:M}').engine
check('shanshui-t03','Along its row towards the mountain',()=>{
  const s=sh.createInitialState()
  for(const type of ['mountain','river']){
    const moves=z.moves(s).filter(x=>x.pieceId.includes(type+'-soldier'))
    assert(moves.length)
    for (const a of moves){
      const p=s.pieces.find(p=>p.id===a.pieceId),axis=type==='mountain'?'row':'col'
      assert.equal(p[axis],a.to[axis]);assert(z.apply(s,a).state)
    }
  }
})
check('shanshui-t05','Purple',()=>{
  const games=['two','four'].map(controlMode=>sh.createInitialState({controlMode}))
  for(const army of ['red','blue','purple','green']){
    const action=z.moves(games[0])[0]
    for(let i=0;i<2;i++){
      const s=games[i];assert.equal(s.turn,army)
      assert.equal(sh.controllingSeat(s),i?army:({red:'red',purple:'red',blue:'blue',green:'blue'})[army])
      const result=z.apply(s,action);assert(!result.error);games[i]=result.state
      assert(z.apply(result.state,action).error)
    }
  }
})
assert.equal(cases.length,14)
