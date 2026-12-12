// Practice uses a local board only. Returning to a tale discards the position.
let practice = null;
function leavePractice() {
  if (!dialog.querySelector('.practice-board')) return false;
  practice = null;
  renderStory();
  dialog.querySelector('[data-drill="start"]')?.focus();
  return true;
}
function drawPractice() {
  const {book,index,selected,result} = practice;
  const step = book.steps[index], b = positions.boards[book.game];
  const cells = new Map(b.cells.map(v => [v.id,v]));
  const size = p => p.size || b.size;
  const ring = (p,colour,scale) => `<circle cx="${p.x}" cy="${p.y}" r="${size(p)*scale}" stroke="#07182d" stroke-width="${size(p)*0.16}" fill="none"/><circle cx="${p.x}" cy="${p.y}" r="${size(p)*scale}" stroke="${colour}" stroke-width="${size(p)*0.09}" fill="none"/>`;
  const paint = (src,x,y,w,h,r=0) => `<image href="../${textSafe(src)}" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" transform="rotate(${r} ${x} ${y})"/>`;
  const boardImage = src => paint(src,b.imageWidth/2,b.imageHeight/2,b.imageWidth,b.imageHeight);
  const tokens = (result?.after || step.before).map(piece => {
    const p=cells.get(piece.at), w=size(p);
    return paint(piece.sprite,p.x,p.y,w,w,piece.rotation) +
      (piece.transfer ? ring(p,'#f84c4c',.45) : '') +
      (piece.stack ? `<circle cx="${p.x+w*.31}" cy="${p.y-w*.31}" r="${w*.18}" fill="#ffdc68" stroke="#07182d" stroke-width="4"/>` : '');
  }).join('');
  const active = result?.to || step.from;
  const marks = selected && !result ? step.choices.map((a,i) => {
    const p=cells.get(a.to),w=size(p);
    const occupied=step.before.some(piece=>piece.at===a.to);
    const x=p.x+(occupied?w*.36:0),y=p.y-(occupied?w*.34:0);
    return `<g data-destination="${i}">${ring(p,'#6ffff4',.44)}<circle cx="${x}" cy="${y}" r="${w*.29}" fill="#062e43"/><text text-anchor="middle" x="${x}" y="${y+w*.15}" fill="white" font-size="${w*.43}" font-weight="800">${i+1}</text></g>`;
  }).join('') : '';
  const last = index+1===book.steps.length;
  const instruction = result ? step.success : step.prompt;
  const status = result ? (last?'Position complete':'Move complete') : selected ? 'Choose a numbered destination.' : step.from ? 'Select the gold ring or use the button.' : 'Choose the silver in your hand.';
  const controls = result ? `<button data-drill="${last?'return':'next'}">${last?'Finish and return':'Play next move'}</button>` :
    selected ? step.choices.map((a,i)=>`<button data-drill="move" data-index="${i}">${i+1} · ${textSafe(cells.get(a.to).label || a.to)}</button>`).join('') :
      `<button data-drill="select">Select ${textSafe(step.label.replaceAll('-',' '))}</button>`;
  openDialog(`<section class="practice-board" aria-labelledby="practice-title">
    <header><button data-drill="return">‹ Tale</button><span>Practice · ${index+1} / ${book.steps.length}</span><button data-drill="reset">Reset</button></header>
    <h2 tabindex="-1" id="practice-title">${textSafe(book.title)}</h2>
    <p class="practice-goal">${textSafe(instruction)}</p>
    <svg viewBox="${b.viewBox}" role="img" aria-label="${textSafe(instruction)} Use the controls below the board for the same moves.">
      ${boardImage(b.image)}${b.overlay?boardImage(b.overlay):''}${tokens}
      ${active?`<g data-current>${ring(cells.get(active),result?'#8eff9f':'#ffdc68',.55)}</g>`:''}${marks}
    </svg>
    <p class="practice-status" role="status" aria-live="polite">${status}</p>
    <div class="practice-controls">${controls}</div>
    <small>Guided position · Your saved games stay unchanged.</small></section>`,true);
  dialog.querySelector('#practice-title').focus({preventScroll:true});
}
function practiceAction(action,choice) {
  if (action==='start' || action==='reset') {
    const book = positions.drills[storyState.id];
    if (!book) return;
    practice = {book,index:0};
  } else if (!practice) return;
  else if (action==='return') return leavePractice();
  else if (action==='select') practice.selected=true;
  else if (action==='move' && practice.selected) {
    practice.result=practice.book.steps[practice.index].choices[choice];
  } else if (action==='next' && practice.result && practice.index+1<practice.book.steps.length) {
    practice = {book:practice.book,index:practice.index+1};
  } else return;
  drawPractice();
}
dialog.addEventListener('click',event=>{
  const svg=event.target.closest('.practice-board svg');
  if (!svg || !practice || practice.result) return;
  const {book,index,selected}=practice;
  const step=book.steps[index], b=positions.boards[book.game];
  const point=svg.createSVGPoint();
  point.x=event.clientX; point.y=event.clientY;
  const local=point.matrixTransform(svg.getScreenCTM().inverse());
  const distance=p=>Math.hypot(local.x-p.x,local.y-p.y);
  const near=b.cells.reduce((p,q)=>distance(p)<distance(q)?p:q);
  if(distance(near)<(near.size || b.size)*.78){
    if(!selected && near.id===step.from) return practiceAction('select');
    const choice=step.choices.findIndex(a=>a.to===near.id);
    if(selected && choice>=0) return practiceAction('move',choice);
  }
  dialog.querySelector('.practice-status').textContent = selected?'Try a numbered point for this task.':step.from?'Start with the piece in the gold ring.':'Select the silver in hand below.';
});
dialog.addEventListener('cancel',event=>{ if(leavePractice() || closeReadingLayer())event.preventDefault(); });
dialog.addEventListener('close',()=>{practice=null;});

// Handle a nested page before the browser consumes Escape as a modal dismissal.
// Native Android Back and the dialog cancel event use the same layer order.
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||event.isComposing)return;
  if(leavePractice()||closeReadingLayer())event.preventDefault();
});
