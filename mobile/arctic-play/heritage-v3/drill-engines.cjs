// Offline arranged positions. Expose engine exports only in an isolated test copy in memory.
// No game files, saved games or browser storage are written.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const root=process.argv[2]
const hashes={'bot':'d59a9487d7e41b4d3b7bd53c28fdbf844d3518fe91af140638c6ba404482336d','learn':'2da2a951aab162694bfb173f2d4c8cc9469d6f941b5194f96673a93d6407f65f','shanshui-bot':'994891da67d3801fe1b7451c557923c1ded11eb5a40b28cf5bba2863d014dd8f','co-tu-lenh-bot':'d8e4b288fc0fc66cb4832ad376489c039f625a3f834e53cada11da71b83baccc'}
function worker(name,scope) {
  const raw=fs.readFileSync(path.join(root,name+'.js'),'utf8')
  assert.equal(createHash('sha256').update(raw).digest('hex'),hashes[name])
  const ctx={performance,structuredClone,self:{},crypto}
  vm.runInNewContext(raw.replace('self.onmessage=', 'self.engine='+scope+';self.onmessage='),ctx)
  return ctx.self
}
const e=worker('bot','Go').engine, learn=worker('learn','{}')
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
module.exports={e,worker,lesson,shogi}
