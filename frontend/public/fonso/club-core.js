/* FONSO 5.14 / Private club. Deterministic training exercises use the packaged rules.
   This module has no player, wallet, storage, purchase or network dependencies. */
(function (root) {
'use strict';
const api=()=>root.AKChaturangaRelease;
const teams=['green','red','yellow','blue'], types=['king','pawn','ship','horse','elephant'];
const names={ship:'Boat',horse:'Knight',elephant:'Rook',king:'King',pawn:'Pawn'};
const art={ship:'icebreaker',horse:'aurora-unicorn',elephant:'war-mammoth',king:'frost-king',pawn:'snow-guard'};
const halls=['sanyou','sanguo','sannin','yanyi'];
const titles={dominion:'Chaturanga',xiangqi:'Xiangqi',shogi:'Shogi',sanyou:'San You Qi',sanguo:'Sanguo Qi',sannin:'Sannin Shogi',yanyi:'Sanguo Yan Yi Qi','co-tu-lenh':'Cờ Tư Lệnh',shanshui:'Shanshui Xiangqi'};
const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const coord=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
const square=k=>(8-Number(k[1]))*8+k.charCodeAt(0)-97;
const from=m=>m.raw.fromRow*8+m.raw.fromCol, to=m=>m.raw.toRow*8+m.raw.toCol;
const isMove=m=>m.kind==='move';
function demand(ok){if(!ok)throw Error('Use a complete turn code from FONSO.');}
function moves(f){return api().longDiceActions(f).filter(isMove)}
function advance(f,m){return api().applyLongDice(f,m)}
function sprite(p){return p.type==='pawn'?'art/chaturanga-final-four/pawns/'+(p.team==='yellow'?'pink':p.team)+'.webp':'art/chaturanga-final-four/figures/'+(p.team==='yellow'?'pink':p.team)+'-'+art[p.type]+'.webp'}
function setup(team,dice,board,mode='2v2',single=false){
  const f=api().createLongDiceGame({teamMode:mode});
  f.turn=team;f.currentPlayerIndex=teams.indexOf(team);f.mobileTurnNumber=f.currentPlayerIndex;
  f.board=Array.from({length:8},(_,i)=>board.slice(i*8,i*8+8));
  const roll=api().longDiceActions(f).find(m=>m.kind==='roll');demand(roll);
  const state=api().applyLongDice(f,roll,{values:[...dice]});
  if(single)state.dice.used[1]=true;
  return state
}
function piece(team,type,id){return {team,type,id:team+'-'+type+'-'+id,isRoyal:type==='king'}}
const patterns=[
 {name:'Clear the file',dice:[3,4],goal:'Take the green boat with your rook.',pieces:{d2:'rR',d4:'rN',d7:'gB'},targets:['d7'],explain:'The knight steps out of the way. Your rook can travel straight up the open file.'},
 {name:'Jump the guard',dice:[2,5],single:true,goal:'Leap over your knight. Take the green rook.',pieces:{c3:'rB',d4:'rN',e5:'gR',b4:'gP'},targets:['e5'],explain:'The boat jumps exactly two squares diagonally, even over a friendly piece.'},
 {name:'Two captures',dice:[4,2],goal:'Take the green knight and rook in one turn.',pieces:{b2:'rR',b4:'rB',d6:'gR',b7:'gN',c5:'rP'},targets:['d6','b7'],explain:'The boat takes the rook and clears the path. Your rook can now reach the knight.'}
];
function exercise(index){
 demand(Number.isInteger(index)&&index>=0&&index<24);
 const p=patterns[index%3],d=Math.floor(index/3);
 function turn(k){
   let i=square(k),x=i%8,y=Math.floor(i/8);if(d&1)x=7-x;if(d&2)y=7-y;
   return d&4?x*8+y:y*8+x
 }
 const b=Array(64).fill(null);
 for(const [k,a] of Object.entries({a4:'gK',g1:'rK',h5:'bK',b8:'yK',...p.pieces})){
  let i=turn(k);b[i]=piece(({r:'red',g:'green',b:'blue',y:'yellow'})[a[0]],({K:'king',B:'ship',P:'pawn',R:'elephant',N:'horse'})[a[1]],i)
 }
 const state=setup('red',p.dice,b,'2v2',p.single);
 return {...p,state,targets:p.targets.map(turn),count:p.targets.length,index}
}
function goal(task,f,hits){
 return task.index===0||task.targets&&task.index%3===0?
 task.targets.every(i=>f.board.flat()[i]?.team===task.state.turn&&f.board.flat()[i].type==='elephant'):
 hits>=task.count&&(!task.targets||task.targets.every(i=>f.board.flat()[i]?.team===task.state.turn))
}
function solution(task,start=task.state,hits=0,used=0){
 if(goal(task,start,hits))return [];
 if(used>=2||start.turn!==task.state.turn||start.mobileTurnNumber!==task.state.mobileTurnNumber||start.gameOver||!start.dice.rolled)return null;
 const options=moves(start).sort((a,b)=>Number(!!b.raw.captured)-Number(!!a.raw.captured));
 for(const m of options){
  if(task.count-hits>=2-used&&!m.raw.captured)continue;
  const after=advance(start,m),next=solution(task,after,hits+Number(!!m.raw.captured),used+1);
  if(next)return [m,...next]
 }
 return null
}
// The payload is limited to public piece descriptors, side, roll, goal and mode.
// No game IDs, player data, chat messages, tokens or executable input are accepted.
function encode(t){
 const f=t.state;demand(f.dice.rolled&&f.dice.values.every(v=>v>=2&&v<=5));
 const cells=f.board.flat().map(p=>!p?'.':chars[teams.indexOf(p.team)*5+types.indexOf(p.type)]).join('');
 return 'FR1'+teams.indexOf(f.turn)+(f.teamMode==='2v2'?0:1)+f.dice.values.join('')+Number(f.dice.used[1])+t.count+cells
}
function decode(input,check=true){
 const raw=input.trim();demand(raw.length<1600);
 let code=raw.match(/FR1[0-3][01][2-5]{2}[01][12][.A-T]{64}(?![A-Za-z0-9_-])/)?.[0];demand(code?.length===73);
 const own=teams[+code[3]],kings=Array(4).fill(0),men=Array(4).fill(0);
 let cells=Array.from(code.slice(9),(ch,i)=>{
  if(ch==='.')return null;
  const id=chars.indexOf(ch),t=Math.floor(id/5),r=types[id%5];men[t]++;if(r==='king')kings[t]++;
  return piece(teams[t],r,i)
 });
 demand(kings.every(n=>n===1)&&men.every(n=>n<=8));
 const state=setup(own,[+code[5],+code[6]],cells,code[4]==='0'?'2v2':'free-for-all',code[7]==='1');
 const count=+code[8],task={state,count,name:'Same roll',goal:count===2?'Find two captures in one turn.':'Find a capture this turn.',explain:'Same position, same dice. Compare the two lines.'};
 if(check)demand(solution(task));
 return task
}
function describe(line){
 return line.map(m=>coord(from(m))+(m.raw.captured?'×':'–')+coord(to(m))).join('   ')
}
function lineCode(line){return line.map(m=>chars[from(m)]+chars[to(m)]).join('')}
function verifyLine(task,str){
 demand(/^[A-Za-z0-9_-]{2}([A-Za-z0-9_-]{2})?$/.test(str));
 let state=task.state,hits=0,line=[];
 for(let i=0;i<str.length;i+=2){
  demand(state.turn===task.state.turn&&state.mobileTurnNumber===task.state.mobileTurnNumber);
  const m=moves(state).find(m=>from(m)===chars.indexOf(str[i])&&to(m)===chars.indexOf(str[i+1]));demand(m);
  line.push(m);if(m.raw.captured)hits++;state=advance(state,m)
 }
 demand(goal(task,state,hits));return line
}
function bestTurn(history,end,player){
 let best=null,frames=[...history.slice(-40),end];
 for(let i=frames.length-2;i>=0;i--){
  const f=frames[i];
  if(!f?.dice?.rolled||f.dice.used.some(Boolean)||f.turn!==player||f.frozenTeams?.length||f.gameOver||f.revivalAvailable?.length||f.revivalPassRequired||!api().isLongDiceState(f))continue;
  if(f.board.flat().some(p=>p&&(p.isRoyal!==(p.type==='king')||!types.includes(p.type))))continue;
  const line=[];let s=f,hits=0;
  for(let j=i+1;j<frames.length&&j<=i+2;j++){
   const after=frames[j],flat=after.board.flat(),src=s.board.flat();
   const m=moves(s).find(m=>!flat[from(m)]&&flat[to(m)]?.id===src[from(m)]?.id);
   if(!m)break;
   line.push(m);if(m.raw.captured)hits++;
   if(after.turn!==player||after.mobileTurnNumber!==f.mobileTurnNumber||after.gameOver)break;
   s=after
  }
  if(!hits||hits<=(best?.count||0))continue;
  try{const code=encode({state:f,count:hits}),task=decode(code,false),answer=lineCode(line);
   verifyLine(task,answer);best={code,answer,count:hits};if(hits===2)return best;
  }catch{}
 }
 return best
}
function pricing(locks,keys,one=49,bundle=129){
 const remaining=Math.max(locks-keys,0),offer=keys===0&&remaining>0;
 const saving=remaining*one-bundle;return {single:offer?one:null,bundle:offer&&saving>0?bundle:null,saving:offer?Math.max(0,saving):0}
}
function progressKey(s){return !s.claimed&&[0,1,2].every(i=>s.solved.includes(i))}
function tally(s,kind,unique,day){
 const entry=s.daily[day]||(s.daily[day]={tactics:[],games:[]});
 const list=kind==='game'?entry.games:entry.tactics;
 if(list.includes(unique)||list.length>=(kind==='game'?2:1))return 0;
 list.push(unique);const xp=kind==='game'?20:10;s.xp+=xp;return xp
}
root.FonsoRules=Object.freeze({coord,square,from,to,teams,titles,names,halls,sprite,moves,advance,exercise,goal,solution,encode,decode,lineCode,verifyLine,describe,bestTurn,pricing,progressKey,tally})
})(globalThis);
