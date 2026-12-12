const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]),out=process.argv[3]
const tales=require('./exercises.json').map(q=>q.tale)
fs.mkdirSync(out,{recursive:true})
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
  try{
    for(const [width,height] of [[320,640],[393,852],[430,932]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'})
      page.setDefaultTimeout(3500)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
      await page.route('**/*',r=>{
        const u=new URL(r.request().url()),p=path.resolve(root,u.pathname.slice(8))
        if(u.host==='appassets.androidplatform.net'&&u.pathname.startsWith('/assets/')&&p.startsWith(root+path.sep)&&fs.existsSync(p))return r.fulfill({path:p})
        errors.push(u.pathname);return r.abort()
      })
      await page.goto('https://appassets.androidplatform.net/assets/games-v3/index.html')
      await page.evaluate(()=>{
        gamesV3.connect({games:games.map(({id})=>({id,available:true})),dawn:false,initial:{tab:'adventure',game:'shogi'},save(){},isAndroid:true})
        localStorage.setItem('arctic-play.v1.practice.dominion','preserved')
      })
      const button=action=>page.locator('[data-drill="'+action+'"]').first()
      const touch=async selector=>{
        const coords=await page.locator(selector).first().evaluate(node=>{
          const p=node.ownerSVGElement.createSVGPoint()
          p.x=node.cx.baseVal.value;p.y=node.cy.baseVal.value
          const {x,y}=p.matrixTransform(node.getScreenCTM())
          return [x,y]
        })
        await page.touchscreen.tap(...coords)
      }
      let count=0,choices=0
      for(const id of tales){
        await page.evaluate(id=>showStory(id,1),id)
        await button('start').tap()
        await page.keyboard.press('ArrowLeft')
        assert(await page.locator('.practice-board').isVisible())
        assert(await page.evaluate(()=>gamesV3.back()))
        await button('start').tap()
        await button('select').tap()
        await button('reset').tap()
        const length=await page.evaluate(()=>practice.book.steps.length)
        for(let i=0;i<length;i++){
          const svg=page.locator('.practice-board svg')
          await svg.tap({position:{x:4,y:4}})
          assert.equal(await page.evaluate(()=>!!practice.result||!!practice.selected),false)
          if(width!==430&&await page.locator('[data-current]').count())await touch('[data-current] circle')
          else await button('select').tap()
          const n=await page.locator('[data-drill="move"]').count()
          assert(n>0,'No targets '+id)
          choices+=n
          if(id==='co-tu-lenh-t06')assert.equal((await button('move').innerText()).trim(),'1 · Column 2, row '+(3+i))
          if(i===0) {
            await svg.tap({position:{x:5,y:5}})
            assert(await page.evaluate(()=>practice.selected&&!practice.result))
          }
          assert(await page.evaluate(()=>{
            const board=document.querySelector('.practice-board')
            return board.scrollWidth<=board.clientWidth+1 && [...board.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)
          }),'Layout '+id)
          if(width===393||id==='shogi-t05')await page.screenshot({path:path.join(out,width+'-'+id+'-'+i+'.png')})
          if(width===430)await page.locator('[data-drill="move"]').last().tap()
          else await touch('[data-destination] circle')
          assert(await page.evaluate(()=>!!practice.result),'Missed tap '+id)
          count++
          await button(i+1===length?'return':'next').tap()
        }
        assert.equal(await page.evaluate(()=>storyState.id),id)
        assert.equal(await page.evaluate(()=>storyState.chapter),1)
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem('arctic-play.v1.practice.dominion')),'preserved')
      assert.deepEqual(errors,[])
      console.log(JSON.stringify({width,height,tales:tales.length,count,choices,errors}))
      await page.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
