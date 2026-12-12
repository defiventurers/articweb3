"""Scope additions to the authenticated Games v3 assets."""
from pathlib import Path
import json, html, subprocess, tempfile
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parent
GAMES='assets/games-v3/'
IDS=['shogi','sanguo','sanyou','sannin','yanyi','co-tu-lenh','shanshui']
def check(ok,why):
    if not ok:raise ValueError(why)
def compact(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False).encode()
def change(s,old,new):
    check(s.count(old)==1,'Mismatched base marker '+str(old)[:65])
    return s.replace(old,new,1)
def story_data(files):
    books={}
    answers=json.loads((ROOT/'riddle-answers.json').read_text())
    moves=json.loads((ROOT/'exercises.json').read_text())
    check(len(moves)==14 and len({m['tale'] for m in moves})==14,'Move checks')
    for game in IDS:
        b=json.loads((ROOT/'books'/f'{game}.json').read_text())
        check(b['gameId']==game and len(b['tales'])==(9 if game=='shogi' else 6),'Book mismatch')
        for img in (ROOT/'images'/game).glob('*.webp'):
            raw=img.read_bytes()
            check(raw[:4]==b'RIFF' and raw[8:12]==b'WEBP','Invalid WebP')
            files[GAMES+'assets/heritage/'+game+'/'+img.name]=raw
        count=0
        for i,t in enumerate(b['tales'],1):
            check(t['id']==f'{game}-t{i:02d}' and len(t['chapters'])==2,'Missing chapter')
            for p in t['chapters']:
                check(GAMES+p['image'] in files and p['alt'],'Scene or alt text missing')
                for key in ('title','alt','text','image'): p[key]=html.escape(p[key])
            for key in ('title','label','date','dateKind','dateContext','navTitle'):t[key]=html.escape(t[key])
            for key in ('artNote','summary'):t['evidence'][key]=html.escape(t['evidence'][key])
            for s in t['evidence']['sources']:
                u=urlsplit(s['url'])
                check(not s['url'] or (u.scheme=='https' and u.hostname and not u.username),'Only HTTPS references')
            clue=t['chapters'][0]['clue']
            check(clue['name'] and clue['note'] and all(0 < clue[k] < 100 for k in ('x','y')),'Missing picture clue')
            page=t['chapters'][-1]
            check(page['question']['correctIndex'] in (0,1),'Missing reading interaction')
            q=page['question']
            check(len(set(q['answers']))==2 and q['answers'][q['correctIndex']]==answers[game][i-1],'Wrong answer for '+t['id'])
            exercise=next((m for m in moves if m['tale']==t['id']),None)
            if exercise:
                page['exercise']=exercise; count+=1
        check(count==2,'Expected two moves per game')
        books[game]=b
    check(len([n for n in files if n.startswith(GAMES+'assets/heritage/')])==111,'Wrong artwork set')
    return 'const heritageBooks = '+compact(books).decode()+';\n'+(ROOT/'reader.js').read_text()+'\n'
def drills(files):
    with tempfile.TemporaryDirectory() as tmp:
        for name in ('bot.js','learn.js','co-tu-lenh-bot.js','shanshui-bot.js'):
            (Path(tmp)/name).write_bytes(files['assets/'+name])
        data=json.loads(subprocess.check_output(['node',ROOT/'make-drills.cjs',tmp]))
    for b in data['boards'].values():
        for k in ('image','overlay'):
            if b.get(k):check('assets/'+b[k] in files,'Missing board')
    for d in data['drills'].values():
        for step in d['steps']:
            for state in [step['before'],*[a['after'] for a in step['choices']]]:
                for p in state:check('assets/'+p['sprite'] in files,'Missing sprite')
    return 'const positions = '+compact(data).decode()+';\n'+(ROOT/'drills.js').read_text()+'\n'
def passport_hold(raw):
    """Defer only a confirmed pause. Preserve existing identity, play access and consent checks."""
    js=raw.decode()
    def sub(old,new):
        nonlocal js
        js=change(js,old,new)
    # Propagate one typed signal through both layers of the retained HTTP client.
    # A generic outage, stale session or string match must never select this path.
    sub("{status:a.status}", """{status:a.status,passportHold:a.status===503&&
      (e==='/passport/config'||(e==='/passport'&&t==='POST'))&&
      s.code==='LAUNCH_RESET_PAUSED'&&s.paused===true}""")
    sub("{status:e.status}", "{status:e.status,passportHold:e.passportHold===true}")
    sub("      let name = String(identity.displayName", """      const config = await cloudRequest('/passport/config', {token});
      if (!active) return;
      if (config?.registration !== true || config.chainId !== identity.wallet.chainId) {
       throw Error('Passport registration is unavailable for this network.');
      }
      let name = String(identity.displayName""")
    sub("     if (active) setState({accountId, record: cached, checking: false, error: error.message});",
        """     if (active) setState({accountId, record: cached, checking: false,
       paused: error.passportHold === true, error: error.passportHold === true ? '' : error.message});""")
    sub("   error: current?.error || '',", """   paused: !!accountId && current?.paused === true,
   error: current?.error || '',""")
    sub("!l.record&&akDeferredPassport!==c.accountId", "!l.record&&!l.paused&&akDeferredPassport!==c.accountId")
    sub(" function PendingPassport({visa}) {", """ function PendingPassport({visa}) {
  if (visa.paused) return h('div', null,
   h('p', {role:'status'}, 'New Passport registration is paused. You can keep playing with your account.'),
   h('button', {className:'secondary full', onClick:visa.retry}, 'Check availability'));""")
    return js.encode()
def adapt(files):
    js=files[GAMES+'games.js'].decode()
    def sub(old,new):
        nonlocal js
        js=change(js,old,new)
    sub("return taleId?.startsWith", "if (extendedTales.has(taleId)) return extendedTales.get(taleId).tales;\n  return taleId?.startsWith")
    sub("'xiangqi-visual' : 'other-game'", "'xiangqi-visual' : heritageBooks[g.id] ? 'hall-visual' : 'other-game'")
    sub(' : `${g.title} artwork from', ' : heritageBooks[g.id] ? textSafe(heritageBooks[g.id].heroAlt) : `${g.title} artwork from')
    sub('${isXiangqi ? `<button class="tales-entry','${heritageBooks[g.id] ? hallEntry(g) : isXiangqi ? `<button class="tales-entry')
    sub("const isXiangqi = book === xiangqiStories;", "const isXiangqi = book === xiangqiStories;\n  const hall = extendedTales.get(storyState.id);")
    sub("${isXiangqi ? 'Tales of Xiangqi'", "${hall ? 'Tales of ' + textSafe(hall.title) : isXiangqi ? 'Tales of Xiangqi'")
    sub('evidence-shell chronological-evidence','evidence-shell chronological-evidence ${hall ? "hall-evidence" : ""}')
    sub('${s.evidence.sources.map','${hall ? hallSources(s) : s.evidence.sources.map')
    sub("${isXiangqi ? 'Dates identify", "${hall ? 'Dates refer to the named source, setting or edition. Lantern Harbor scenes and host dialogue are fictional.' : isXiangqi ? 'Dates identify")
    sub("chronological-story ${isXiangqi", "chronological-story ${hall ? 'hall-story' : isXiangqi")
    sub(" : isXiangqi ? `${xiangqiLesson", " : hall ? discovery(c) : isXiangqi ? `${xiangqiLesson")
    sub("if (tab) return changeTab(tab);", "if (button.dataset.discovery) return answerDiscovery(button);\n  if (tab) return changeTab(tab);")
    sub("if (c.interaction === 'grain') {", """if (hall) {
      layOutScene(c,s);
      const strip = dialog.querySelector('.timeline-index');
      const active = strip.querySelector('[aria-current]');
      strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
    }
    if (c.interaction === 'grain') {""")
    old="""${g.id === 'xiangqi' ? `<button class="secondary-button favorite-button" data-story="""
    sub(old,'${heritageBooks[g.id] ? `<button class="secondary-button favorite-button" data-story="${heritageBooks[g.id].tales[0].id}">${icon("book")}Read Tales of ${g.title}</button>` : '+old[2:])
    sub('function bookFor(taleId) {',story_data(files)+'function bookFor(taleId) {')
    sub("function openDialog(html, storyMode = false) {",drills(files)+"function openDialog(html, storyMode = false) {")
    sub("if (button.dataset.discovery)", "if (button.dataset.little) return playLittleScene(button);\n  if (button.dataset.drill) return practiceAction(button.dataset.drill, Number(button.dataset.index));\n  if (button.dataset.discovery)")
    sub("!dialog.classList.contains('story-dialog') ||","dialog.querySelector('.practice-board') || !dialog.classList.contains('story-dialog') ||")
    sub("if (!dialog.open) return false;", "if (!dialog.open) return false;\n    if (leavePractice() || closeReadingLayer()) return true;")
    files[GAMES+'games.js']=js.encode()
    files[GAMES+'games.css']+=b'\n'+(ROOT/'reader.css').read_bytes()+b'\n'+(ROOT/'drills.css').read_bytes()
    files['assets/app.js']=change(files['assets/app.js'],b'versionName:`5.12.1`,versionCode:121',b'versionName:`5.12.5`,versionCode:125')
    files['assets/app.js']=passport_hold(files['assets/app.js'])
    files['assets/game-assets-sw.js']=change(files['assets/game-assets-sw.js'],b'5.12.1-fonso',b'5.12.5-fonso')
    for path in ('assets/app-version.json','assets/game-assets.json'):
        doc=json.loads(files[path]);check(doc['version']=='5.12.1','Unexpected embedded version')
        doc['version']='5.12.5'
        if 'assets' in doc:
            for r in doc['assets']:r['bytes']=len(files['assets/'+r['url']])
        else:doc['versionCode']=125
        files[path]=compact(doc)
