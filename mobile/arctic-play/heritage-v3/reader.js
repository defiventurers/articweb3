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
    ' illustrated tales · Try a discovery</span></span><span class="tales-art"><img src="' + g.thumbnail +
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
function discovery(chapter) {
  const make = (q,type,name) => !q ? '' : '<details class="hall-discovery"><summary>' + name +
    '</summary><div role="group" aria-label="' + textSafe(q.question) + '"><p>' + textSafe(q.question) + '</p>' +
    q.answers.map((answer,i) => '<button aria-pressed="false" data-discovery="' + type + '" data-choice="' + i +
      '">' + textSafe(answer) + '</button>').join('') +
    '<p role="status" aria-live="polite"></p><button class="hall-reset" data-discovery="' + type + '" data-choice="reset">Try again</button></div></details>';
  if (!chapter.question && !chapter.exercise) return '';
  return '<div class="hall-discoveries">' + make(chapter.question,'question','Try a discovery') +
    make(chapter.exercise,'exercise','Try a move') +
    (chapter.exercise ? '<button class="practice-start" data-drill="start">Play the position</button>' : '') + '</div>';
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
  if (e.target.open && e.target.matches?.('.hall-discovery')) {
    e.target.scrollIntoView({block:'nearest'});
  }
}, true);
