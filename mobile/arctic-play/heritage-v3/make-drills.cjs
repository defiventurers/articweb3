// Compile guided positions from the exact signed app workers. Only legal, replayed
// edges enter the lesson. Neither a second rules engine nor a save is needed in Games.
const {worker,e,lesson,shogi}=require('./drill-engines.cjs')
const assert=require('node:assert/strict')
const cases=require('./exercises.json')
const ct=require('../../../frontend/src/games/co-tu-lenh/rules.js')
const sh=require('../../../frontend/src/games/shanshui-xiangqi/rules.js')
const c=worker('co-tu-lenh-bot','{moves:K,apply:oe}').engine
const z=worker('shanshui-bot','{moves:D,apply:M}').engine
const boards={}, drills={}
const key=(x,y)=>x+','+y
const grid=(cols,rows,xy)=>Array.from({length:rows*cols},(_,i)=>{
  const x=i%cols,y=Math.floor(i/cols)
  return {id:key(x,y),label:'Column '+(x+1)+', row '+(y+1),...xy(x,y)}
})
boards['co-tu-lenh']={viewBox:'0 0 1199 1312',imageWidth:1199,imageHeight:1312,size:66,image:'art/co-tu-lenh/board/board-antarctic-11x12.webp',
  cells:grid(11,12,(x,y)=>({x:148+90.4*x,y:183+(11-y)*900/11,label:'Column '+x+', row '+y}))}
boards.shanshui={viewBox:'0 0 1536 1536',imageWidth:1536,imageHeight:1536,size:102,image:'art/shanshui/board-dark.webp',
  cells:grid(13,13,(x,y)=>({x:120+108*x,y:120+108*y}))}
function pieces(game,state){
  if(game==='co-tu-lenh')return state.pieces.filter(p=>p.alive&&!p.carrier).map(p=>({
    source:p.id,cell:key(p.x,p.y),sprite:'art/co-tu-lenh/pieces/'+p.team+'-'+p.type+'.webp',
    label:p.type,stack:state.pieces.some(q=>q.alive&&q.carrier===p.id)}))
  if(game==='shanshui')return state.pieces.filter(p=>p.row!=null&&p.col!=null&&!p.captured).map(p=>({
    source:p.id,cell:key(p.col,p.row),label:p.role,
    sprite:'art/'+(p.army==='purple'?'shanshui':'yanyi')+'/pieces/'+p.army+'-'+p.role.replace(/.*soldier$/,'soldier')+'.webp'}))
  return e.pieces(game,state)
}
function moves(g,s){
  if(g==='co-tu-lenh')return c.moves(s).map(a=>({source:a.id,target:key(a.x,a.y),kind:a.kind,play:()=>c.apply(s,a)}))
  if(g==='shanshui')return z.moves(s).filter(a=>a.to).map(a=>({source:a.pieceId,target:key(a.to.col,a.to.row),play:()=>z.apply(s,a).state}))
  return e.actions(g,s).map(a=>({...a,play:()=>e.apply(g,s,a.id)}))
}
function arrange(id,title,state){
  const game=id.split('-t0')[0]
  const b=boards[game]??(boards[game]=e.board(game))
  const cells=new Set(b.cells.map(v=>v.id))
  const drill=drills[id]={game,title,steps:[]}
  function snapshot(s){
    const list=pieces(game,s)
    return list.map(p=>{
      assert(cells.has(p.cell),id+' invalid piece '+p.cell)
      return {at:p.cell,sprite:p.sprite,rotation:p.rotation||0,stack:p.stack||false,
        transfer:!!(p.owner&&p.origin&&p.owner!==p.origin&&!p.inactive)}
    })
  }
  function auto(filter=()=>true){
    const a=moves(game,state).find(filter);assert(a,id+' missing reply')
    state=a.play();assert(state)
  }
  function turn(prompt,filter,success){
    const allowed=moves(game,state).filter(filter)
    assert(allowed.length,id+' missing move')
    const source=allowed[0].source
    const from=pieces(game,state).find(p=>p.source===source)
    assert(from||source==='hand:silver',id+' missing '+source)
    const step={prompt,from:from?.cell||null,label:from?.label||'Silver in hand',before:snapshot(state),choices:[],success}
    let next
    for(const move of allowed){
      assert.equal(source,move.source);assert(cells.has(move.target))
      assert(!step.choices.some(t=>t.to===move.target))
      next=move.play();assert(next)
      step.choices.push({to:move.target,after:snapshot(next)})
    }
    assert(!drill.steps.length||drill.steps.at(-1).choices.length===1,'Branch only at end')
    drill.steps.push(step)
    state=next
  }
  return {turn,auto,state:()=>state}
}
{
  const r=arrange('shogi-t05','Capture and return',shogi([[58,'red','silver'],[49,'blue','silver']]))
  r.turn('Take Blue’s silver with your red silver.',a=>a.raw.from===58&&a.raw.to===49,'You now have a silver in hand. Blue will move its king.')
  r.auto(a=>a.raw.from===0)
  r.turn('Blue has replied. Select your silver in hand and drop it on any marked square.',a=>a.source==='hand:silver'&&['29','33','56','60'].includes(a.target),
    'The captured silver returns for Red, unpromoted.')
}
arrange('shogi-t09','The last rank',shogi([[13,'red','pawn']])).turn('Move the red pawn onto the last rank.',a=>a.raw.from===13&&a.raw.to===4&&a.promote,
  'The pawn promoted automatically. A pawn cannot move forward from the last rank.')
for(const [n,name,role] of [['04','A change of command','icebreaker'],['05','The next turn','horse']]){
  const s=e.create('sanguo');s.turn='red';s.pending={defeated:'green',victor:'red',reason:'stalemate',matingPieceId:null}
  const r=arrange('sanguo-t'+n,name,s)
  r.auto(a=>a.kind==='claim')
  r.auto(a=>a.kind==='move')
  assert.equal(r.state().turn,'red')
  const legal=moves('sanguo',r.state()).filter(a=>a.source.startsWith('piece:green-'))
  const unit=legal.find(a=>a.source.includes(role))||legal.at(-1)
  r.turn('Red claimed Green’s army. Blue replied. Move the highlighted former Green unit for Red.',a=>a.source===unit.source,
    'The red rim marks control. The unit still moves by its own rules.')
}
arrange('sanyou-t03','Advance the flag',e.create('sanyou')).turn('Send the red Flag two steps straight ahead.',a=>a.source==='piece:red-flag-1',
  'The Flag has a clear two-step path from home.')
{
  const s=e.create('sanyou')
  const fire=a=>a.source==='piece:red-fire-1'
  s.pieces.find(p=>p.id==='red-fire-2').node=e.actions('sanyou',s).find(fire).target
  arrange('sanyou-t05','One diagonal left',s).turn('An ally blocks one diagonal. Move the highlighted Fire piece along the other.',fire,
    'You found the clear diagonal and left your ally in place.')
}
arrange('sannin-t03','Which way is forward?',{...e.create('sannin'),turn:'green'}).turn('Choose either forward route for Green’s pawn.',a=>a.source==='piece:green-pawn-1',
  'The pawn advances from Green’s edge of the hexagon.')
{
  const s=e.create('sannin');s.alliance=['green','red'];s.pieces.find(p=>p.id.includes('red-king')).cell='1,0'
  const r=arrange('sannin-t04','Inside the Garden',s)
  r.turn('Red and Green are allies. Move the red king into the central Garden.',a=>a.source.includes('king')&&a.target==='0,0',
    'The king is in the Garden. The alliance keeps the game going.')
  assert.notEqual(r.state().outcome?.type,'garden')
}
{
  const y=lesson('yanyi','special')
  const r=arrange('yanyi-t04','Awaken the Han court',y.state)
  r.turn('Use Red’s horse to activate the Han court.',a=>a.id===y.legal[0].id,'Han joins Red. The other kingdoms become allies.')
  assert.equal(r.state().hanOwner,'red')
  const s={...r.state(),turn:'red'}
  const unit=e.actions('yanyi',s).find(a=>a.source.startsWith('piece:han-chariot'))
  arrange('yanyi-t05','Two banners, one turn',s).turn('On Red’s next turn, move a Han chariot along a marked route.',a=>a.source===unit.source,
    'Red controls the chariot. Its Han identity remains.')
}
{
  const s=ct.createInitialState();assert.equal(s.rulesProfile,'youtuber_rules')
  arrange('co-tu-lenh-t05','A clear path',s).turn('Practice rules · Move the red Commander one point to the right.',a=>a.source==='red-01'&&a.kind==='move'&&a.target==='7,0',
    'That point is reachable. An empty diagonal alone does not make a legal move.')
  const r=arrange('co-tu-lenh-t06','Travel together',ct.createInitialState())
  r.turn('Practice rules · Move the highlighted piece onto its friendly carrier.',a=>a.source==='red-15'&&a.kind==='embark'&&a.target==='2,3',
    'The gold dot marks a passenger. Blue will reply.')
  r.auto(a=>a.source==='blue-01'&&a.kind==='move')
  r.turn('Blue has replied. Advance the carrier by one point.',a=>a.source==='red-10'&&a.kind==='move'&&a.target==='2,4',
    'Both pieces reached the new point together.')
  assert(r.state().pieces.some(p=>p.id==='red-15'&&p.carrier==='red-10'&&p.x===2&&p.y===4))
}
{
  const r=arrange('shanshui-t03','Follow the mountain',sh.createInitialState())
  const p=moves('shanshui',r.state()).find(a=>a.source.includes('mountain-soldier'))
  r.turn('Move the highlighted soldier towards the mountain.',a=>a.source===p.source,'The soldier stayed on the same row.')
  const v=arrange('shanshui-t05','The second army',sh.createInitialState({controlMode:'two'}))
  v.auto();v.auto();assert.equal(v.state().turn,'purple');assert.equal(sh.controllingSeat(v.state()),'red')
  const u=moves('shanshui',v.state()).find(a=>a.source.startsWith('purple-'))
  v.turn('Two players · Red and Blue have moved. Take Purple’s turn as the Red player.',a=>a.source===u.source,
    'Red and Purple share a player here. Four-player seats stay separate.')
}
assert.deepEqual(Object.keys(drills).sort(),cases.map(c=>c.tale).sort())
process.stdout.write(JSON.stringify({boards,drills}))
