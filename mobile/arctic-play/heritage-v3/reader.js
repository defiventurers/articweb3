// Integrated in the existing Games v3 lexical scope. All content is packaged offline.
const extendedTales = new Map();
const textSafe = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[m]));
for (const g of games) {
  const b = heritageBooks[g.id];
  if (!b) continue;
  g.image = 'assets/heritage/' + g.id + '/' + g.id + '-hero.webp';
  g.thumbnail = 'assets/heritage/' + g.id + '/' + g.id + '-cover.webp';
  for (const tale of b.tales) extendedTales.set(tale.id, b);
}
function hallEntry(g) {
  const b = heritageBooks[g.id];
  return '<button class="tales-entry heritage-tales" data-story="' + b.tales[0].id + '"><span class="tales-copy"><small>' +
    textSafe(b.hall) + '</small><strong>Tales of ' + textSafe(b.title) + '</strong><span>' + b.tales.length +
    ' illustrated tales · Find clues and play</span></span><span class="tales-art"><img src="' + g.thumbnail +
    '" alt=""></span><span class="tales-arrow">' + icon('right') + '</span></button>';
}
function hallSources(s) {
  const book = extendedTales.get(s.id);
  const prefix = 'assets/heritage/' + book.gameId + '/' + book.gameId;
  const art = '<details class="hall-discovery hall-art"><summary>Inside ' + textSafe(book.hall) +
    '</summary><img src="' + prefix + '-hero.webp" alt="' + textSafe(book.heroAlt) +
    '"><img src="' + prefix + '-costume.webp" alt="Costume study for the ' +
    textSafe(book.title) + ' host"><p>Lantern Harbor costume concept. The host and setting are fictional.</p></details>';
  return s.evidence.sources.map(source => {
    const content = icon('book') + '<span>' + textSafe(source.label) + '<small>' + textSafe(source.locator) + '</small></span>';
    return source.url && /^https:\/\//.test(source.url) ?
      '<a href="' + textSafe(source.url) + '" target="_blank" rel="noopener noreferrer">' + content + icon('right') + '</a>' :
      '<div class="hall-credit">' + content + '</div>';
  }).join('') + art;
}
// A scene has an accessible action even if the reader cannot tap its illustration.
// The artwork is contained, so measure the painted area before placing the ring.
const littleScenes = {
  'shogi-t01':['Turn the silver','This silver faces your rival.','Now it faces you. The point tells you who plays it.'],
  'sanguo-t04':['Claim the chariot','This chariot belongs to your rival.','The new rim puts the same chariot under your command.'],
  'sannin-t04':['Make an alliance','A safe king entering alone can win here.','Your king is still in the Garden. The alliance prevents a Garden win.'],
  'sanyou-t03':['Move the Flag','Count two steps along the clear path.','One turn. Two steps. The middle point is behind you.'],
  'yanyi-t02':['Count the court','Three armies of 16 make 48.','Five more for Han. That makes 53 pieces.'],
  'co-tu-lenh-t06':['Carry the passenger','The passenger is aboard. Watch the little dot.','The boat has moved one point. The dot travelled with it.'],
  'shanshui-t04':['Find your partner','You sit in the upper right corner.','Look across the diagonal. The lower left corner is yours too.']
};
function toyPicture(id,changed){
  const img=p=>`<img alt="" src="../art/${p}">`;
  switch(id){
    case 'shogi-t01':return img('shogi/red-silver.webp');
    case 'sanguo-t04':return img('tokens/token-sanguo-green-chariot.webp');
    case 'sannin-t04':return `${img('sannin/red-king.webp')}<span>${changed?'Two allies':'One king'}</span>`;
    case 'sanyou-t03':return [0,1,2].map(i=>`<i>${i===(changed?2:0)?img('sanyou-gold-v2/red_flag.webp'):'·'}</i>`).join('');
    case 'yanyi-t02':return changed ? ['chariot-imperial','chariot-vanguard','chariot-imperial','cannon','emperor'].map(p=>img('yanyi/pieces/han-'+p+'.webp')).join('') : '<span>16 + 16 + 16</span>';
    case 'co-tu-lenh-t06':return [0,1].map(i=>`<i>${i===Number(changed)?img('co-tu-lenh/pieces/red-navy.webp')+'<b></b>':'·'}</i>`).join('');
    case 'shanshui-t04':return '<span class="tea-table"><i></i><i></i><i></i><i></i></span>';
  }
}
function littleLesson(id,changed=false){
  const toy=littleScenes[id];
  if(!toy)return '';
  return `<div class="little-example" data-kind="${id}" data-changed="${changed}">
    <div class="little-figure" aria-hidden="true">${toyPicture(id,changed)}</div>
    <button type="button" data-little="switch">${changed?'Reset':toy[0]}</button>
    <p role="status">${toy[changed?2:1]}</p></div>`;
}
function discovery(chapter) {
  if(chapter.clue){
    const clue=chapter.clue;
    return `<section class="tale-note" id="tale-clue" hidden><h3>${textSafe(clue.name)}</h3>
      <p>${textSafe(clue.note)}</p>${littleLesson(storyState.id)}</section>
      <div class="tale-actions"><button class="clue-toggle" data-little="toggle" aria-controls="tale-clue" aria-expanded="false">${textSafe(clue.name)}</button></div>`;
  }
  const make=(q,type,name)=>!q?'':`<details class="hall-discovery" name="tale-choice"><summary>${name}</summary>
    <div role="group" aria-label="${textSafe(q.question)}"><p>${textSafe(q.question)}</p>
    ${q.answers.map((answer,i)=>`<button aria-pressed="false" data-discovery="${type}" data-choice="${i}">${textSafe(answer)}</button>`).join('')}
    <p role="status" aria-live="polite"></p><button class="hall-reset" data-discovery="${type}" data-choice="reset">Try again</button></div></details>`;
  return `<div class="tale-actions hall-discoveries">${make(chapter.question,'question','Riddle')}${make(chapter.exercise,'exercise','Rules')}${chapter.exercise?'<button class="practice-start" data-drill="start">Play the move</button>':''}</div>`;
}
let sceneObserver;
function layOutScene(chapter,tale){
  sceneObserver?.disconnect();
  const shell=dialog.querySelector('.hall-story');
  const copy=shell.querySelector('.story-copy'),stage=shell.querySelector('.story-stage');
  const intro=document.createElement('article');
  intro.className='tale-prose';
  intro.append(...copy.querySelectorAll(':scope > .chapter-kicker,:scope > h3,:scope > p'));
  copy.prepend(intro);
  const kicker=intro.querySelector('.chapter-kicker');
  kicker.textContent='Part '+(storyState.chapter+1)+' of 2';
  shell.querySelector('.chronology-center strong').innerHTML=tale.title;
  shell.querySelector('.chronology-center > span:last-child').innerHTML=tale.navTitle+' · '+tale.date;
  shell.querySelector('.story-meta > span:nth-child(2)').textContent='Swipe to read';
  const details=copy.querySelectorAll('details');
  for(const item of details){
    item.addEventListener('toggle',()=>{
      if(item.open){
        for(const other of details) if(other!==item) other.open=false;
        item.querySelector('[role="group"]').scrollTop=0;
      }
      intro.hidden=[...details].some(d=>d.open);
    });
  }
  if(!chapter.clue)return;
  const img=stage.querySelector('.art-main'),clue=chapter.clue;
  const pin=document.createElement('button');
  pin.type='button';pin.className='picture-pin';pin.dataset.little='toggle';
  pin.setAttribute('aria-label',clue.name);
  pin.setAttribute('aria-controls','tale-clue');
  pin.setAttribute('aria-expanded','false');
  stage.append(pin);
  function fit(){
    if(!img.isConnected || !img.naturalWidth || !img.clientHeight)return;
    const w=img.clientWidth,h=img.clientHeight;
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
    const x=w/2+(clue.x/100-.5)*img.naturalWidth*scale;
    const y=h/2+(clue.y/100-.5)*img.naturalHeight*scale;
    pin.style.left=x+'px';pin.style.top=y+'px';
    img.style.transformOrigin=x+'px '+y+'px';
    pin.classList.add('placed');
  }
  if(typeof ResizeObserver==='function'){
    sceneObserver=new ResizeObserver(fit);
    sceneObserver.observe(img);
  }
  img.addEventListener('load',fit,{once:true});fit();
}
function playLittleScene(button){
  const shell=button.closest('.hall-story');
  if(!shell)return;
  if(button.dataset.little==='switch'){
    const box=button.closest('.little-example');
    box.outerHTML=littleLesson(storyState.id,box.dataset.changed!=='true');
    shell.querySelector('[data-little="switch"]').focus({preventScroll:true});
    shell.querySelector('.little-example').scrollIntoView({block:'nearest'});
    return;
  }
  const note=shell.querySelector('.tale-note'),show=note.hidden;
  const toggle=shell.querySelector('.clue-toggle');
  if(!toggle.dataset.name)toggle.dataset.name=toggle.textContent;
  toggle.textContent=show?'Back to story':toggle.dataset.name;
  shell.querySelector('.tale-prose').hidden=show;
  note.hidden=!show;note.scrollTop=0;
  shell.classList.toggle('looking',show);
  shell.querySelectorAll('[data-little="toggle"]').forEach(b=>b.setAttribute('aria-expanded',String(show)));
  const pin=shell.querySelector('.picture-pin');
  pin.setAttribute('aria-label',toggle.textContent);
  if(show){
    note.setAttribute('tabindex','-1');
    note.focus({preventScroll:true});
  }else toggle.focus({preventScroll:true});
}
function closeReadingLayer(){
  const shell=dialog.querySelector('.hall-story');
  if(!shell)return false;
  const details=shell.querySelector('.tale-actions details[open]');
  if(details){details.open=false;details.querySelector('summary').focus();return true}
  if(shell.classList.contains('looking')){playLittleScene(shell.querySelector('.clue-toggle'));return true}
  return false;
}

function answerDiscovery(button) {
  const b = extendedTales.get(storyState.id);
  const current = b?.tales.find(t => t.id === storyState.id)?.chapters[storyState.chapter];
  const q = current?.[button.dataset.discovery];
  if (!q) return;
  const group = button.closest('[role="group"]');
  const output = group.querySelector('[role="status"]');
  const options = group.querySelectorAll('[aria-pressed]');
  for (const option of options) option.setAttribute('aria-pressed',String(option === button));
  if (button.dataset.choice === 'reset') {
    output.textContent = 'Choose an answer.';
    options[0].focus();
  } else {
    output.textContent = Number(button.dataset.choice) === q.correctIndex ?
      'Correct. ' + q.success : 'Try again. ' + q.retry;
    output.scrollIntoView({block:'nearest'});
  }
}
document.addEventListener('toggle', e => {
  if (e.target.open && e.target.matches?.('.hall-art')) {
    e.target.scrollIntoView({block:'nearest'});
  }
}, true);
