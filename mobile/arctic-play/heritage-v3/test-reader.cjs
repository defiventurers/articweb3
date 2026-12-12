const pw=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const folder=path.resolve(process.argv[2]+'/games-v3'),out=process.argv[3]
fs.mkdirSync(out,{recursive:true})
const ids=['dominion','xiangqi','shogi','sanguo','sanyou','sannin','yanyi','co-tu-lenh','shanshui']
;(async()=>{
 const browser=await pw.chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined})
 try{
 let page=await browser.newPage(),errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.route('**/*',r=>{let u=new URL(r.request().url());if(u.host==='appassets.androidplatform.net'&&u.pathname.startsWith('/assets/'))return r.fulfill({path:path.join(path.dirname(folder),u.pathname.slice(8))});return r.abort()})
 const reports=[]
 for (const [width,height] of [[393,852],[320,640],[430,932]]){
 await page.setViewportSize({width,height})
 await page.goto('https://appassets.androidplatform.net/assets/games-v3/index.html')
 await page.evaluate(ids=>{
   window.called=[]
   window.gamesV3.connect({games:ids.map(id=>({id,available:true,favorite:false,crown:false})),dawn:false,initial:{tab:'adventure',game:'dominion'},save(){},play:id=>called.push(['play',id]),learn:id=>called.push(['learn',id]),theme(){},navigate(){},favorite(){},setup(){},story(){},isAndroid:true})
 },ids)
 await page.emulateMedia({reducedMotion:'reduce'})
 const snap=async name=>{await page.waitForTimeout(350);await page.screenshot({path:out+'/'+width+name+'.png'})}
 const stats={width,height,pages:0,questions:0,exercises:0,sources:0,overflow:[],images:0}
 for(const [idx,id] of ids.entries()){
   if(idx)await page.locator('[data-action="next-game"]').click({timeout:2400})
   if(idx===2||idx===8||idx===6)await snap('-hero'+idx)
   const res=await page.evaluate(async({idx,id})=>{
    const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],click=s=>{const a=$(s);if(!a||a.disabled)throw Error('Missing '+s+' '+id);a.click()}
    const result={pages:0,questions:0,exercises:0,sources:0,overflow:[],images:0}
    const check=s=>{let a=$(s),b=a.getBoundingClientRect();if((a.scrollWidth>a.clientWidth+3||b.left< -1||b.right>innerWidth+1||b.height<1)&&!result.overflow.includes(s))result.overflow.push(s)}
    const image=async s=>{const im=$(s);await im.decode().catch(e=>{throw Error(s+' '+im.src+e.message)});if(im.naturalWidth<1)throw Error('bad image');result.images++}
    await image('#panel-adventure .hero-visual img')
    check('#panel-adventure .tales-entry')
    if (idx>=2){
      const bottom=$('#panel-adventure .tales-entry').getBoundingClientRect().bottom
      if(bottom>$('.bottom-nav').getBoundingClientRect().top+2)result.overflow.push('Entry below navigation')
      if($('.hero-card').scrollHeight>$('.hero-card').clientHeight+3)result.overflow.push('Card scroll')
    }
    click('#panel-adventure [data-play="'+id+'"]')
    click('#panel-adventure [data-learn="'+id+'"]')
    click('#panel-adventure [data-story]')
    const len=idx<2?16:idx===2?18:12
    for(let n=0;n<len;n++){
     check('.story-shell');check('.story-copy');check('.story-controls');check('.story-stage')
     if(idx>=2 && $('.story-next').getBoundingClientRect().bottom>innerHeight+1)result.overflow.push('Hidden next')
     if(!$('.story-meta').textContent.includes('Page '+(n+1)+' of '+len))throw Error('Count '+id+'/'+n)
     await image('.story-stage .art-main')
     if(!$('.story-stage .art-main').alt)throw Error('alt')
     if(idx>=2&&n%2===1&&!$('[data-discovery="question"]'))throw Error('No question')
     for(const details of all('.hall-discovery')){
      details.querySelector('summary').click()
      const buttons=details.querySelectorAll('button')
      const output=details.querySelector('[role="status"]')
      let correct=0,wrong=0
      for(const choice of [0,1]){
       buttons[choice].click();if(output.textContent.startsWith('Correct.'))correct++;else if(output.textContent.startsWith('Try again.'))wrong++
       buttons[2].click();if(output.textContent!=='Choose an answer.')throw Error('reset')
      }
      if(correct!==1||wrong!==1)throw Error('feedback')
      check('.story-copy')
      result[buttons[0].dataset.discovery==='question'?'questions':'exercises']++
      details.open=false
     }
     click('.story-source');check('.evidence-content')
     for (const a of all('.evidence-sources a'))if(!a.href.startsWith('https://'))throw Error('link: '+a.href)
     if(!$('.evidence-sources').textContent.trim())throw Error('no credit')
     if (idx>=2 && n===0) {
       click('.hall-art summary')
       await image('.hall-art img:first-of-type');await image('.hall-art img:last-of-type')
     }
     result.sources++;click('[data-action="story-return"]')
     result.pages++
     if(n<len-1)click('.story-next')
    }
    click('.story-next')
    if($('#detail-dialog').open)throw Error('Finish')
    return result
   },{idx,id})
   for(const k of ['pages','questions','exercises','images','sources'])stats[k]+=res[k]
   if(res.overflow.length)stats.overflow.push([id,res.overflow])
   if(idx===2){
    await page.locator('#panel-adventure [data-story]').click({timeout:2200})
    await snap('-story');await page.keyboard.press('ArrowRight')
    await page.locator('summary').first().click({timeout:2000});await snap('-quiz')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.tale-actions details[open]').count(),0)
    await page.keyboard.press('Escape')
   }
 }
 assert.deepEqual(stats.overflow,[]);assert.equal(stats.pages,122);assert.equal(stats.questions,45);assert.equal(stats.exercises,14)
 assert.equal(await page.evaluate(()=>called.length),18)
 await page.locator('[data-tab="catalogue"]').click()
 await snap('-catalogue')
 const cases=await page.evaluate(ids=>{
 let total=0
 for(const [i,id] of ids.entries()){
 if(i&&i%3===0)document.querySelector('[data-page="'+(i/3)+'"]').click()
 document.querySelector('.game-art[data-info="'+id+'"]').click()
 if(i>=2){
 document.querySelector('#dialog-body [data-story]').click()
 if(!document.querySelector('.hall-story'))throw Error('Missing tale '+id)
 total++}
 document.querySelector('#dialog-body .close-button').click()
 }return total
 },ids)
 assert.equal(cases,7);reports.push(stats);console.log(JSON.stringify(stats))
 }
 assert.deepEqual(errors,[])
 fs.writeFileSync(out+'/mobile.json',JSON.stringify({browser:browser.version(),reports,errors},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
