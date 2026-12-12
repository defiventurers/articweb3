const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]),out=process.argv[3]
const answers=require("./riddle-answers.json")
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
      const report=await page.evaluate(async answers=>{
        const stats={width:innerWidth,clues:0,riddles:0,reversible:0,scroll:[],overflow:[]}
        const one=q=>document.querySelector(q)
        const frame=()=>new Promise(requestAnimationFrame)
        const require=(ok,label)=>{if(!ok)throw Error(storyState.id+' '+label)}
        const check=(selector)=>{
          const el=one(selector),r=el.getBoundingClientRect()
          if(el.scrollWidth>el.clientWidth+2||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1||!r.height)
            stats.overflow.push(storyState.id+selector)
          if(selector==='.tale-prose'&&el.scrollHeight>el.clientHeight+3)stats.scroll.push(storyState.id+'p'+storyState.chapter)
        }
        const writing=()=>{
          const words=one('.hall-story').innerText
          require(!/[-‐‑–—]|\b(Green|Red|Blue|Pink)\b/.test(words),'copy '+words)
        }
        for(const [game,keys] of Object.entries(answers)){
          for(const [i,right] of keys.entries()){
            const id=game+'-t'+String(i+1).padStart(2,'0')
            showStory(id,0)
            await one('.art-main').decode()
            await frame()
            const pin=one('.picture-pin.placed')
            require(pin,'missing pin')
            const r=pin.getBoundingClientRect()
            require(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===pin,'covered pin')
            check('.tale-prose');check('.clue-toggle');writing()
            pin.click()
            require(!one('.tale-note').hidden&&one('.tale-prose').hidden&&pin.getAttribute('aria-expanded')==='true','toggle')
            check('.tale-note');writing()
            const action='[data-little="switch"]'
            if(one(action)){
              const status=()=>one('.little-example [role=status]').innerText
              const start=status()
              for(let i=0;i<2;i++){
                one(action).click()
                await Promise.all([...document.querySelectorAll('.little-example img')].map(img=>img.decode()))
                require((status()===start)===!!i,'switch')
                writing();check('.little-example');check(action)
              }
              stats.reversible++
            }
            require(gamesV3.back()&&one('.tale-note').hidden,'back')
            one('.clue-toggle').click()
            require(!one('.tale-note').hidden,'alternative')
            one('.clue-toggle').click()
            stats.clues++
            one('.story-next').click()
            require(storyState.id===id&&storyState.chapter===1,'next')
            check('.tale-prose');writing()
            one('.hall-discovery summary').click()
            const buttons=Array.from(document.querySelectorAll('[data-discovery=question]')).slice(0,2)
            const found=buttons.find(b=>b.textContent===right)
            require(found,'missing answer')
            buttons.find(b=>b!==found).click()
            const status=()=>one('.hall-discovery [role=status]').textContent
            require(status().startsWith('Try again.'),'distractor')
            found.click()
            require(status().startsWith('Correct.'),'answer')
            writing()
            require(gamesV3.back()&&!one('.hall-discovery').open,'riddle back')
            stats.riddles++
          }
        }
        return stats
      },answers)
      console.log(JSON.stringify(report))
      assert.equal(report.clues,45)
      assert.equal(report.riddles,45)
      assert.equal(report.reversible,7)
      assert.deepEqual(report.overflow,[])
      for(const id of ['shogi-t01','sanyou-t03','yanyi-t02','co-tu-lenh-t06']){
        await page.evaluate(id=>showStory(id,0),id)
        await page.locator('.picture-pin.placed').tap()
        await page.locator('[data-little="switch"]').tap()
        await page.waitForTimeout(120)
        await page.screenshot({path:path.join(out,width+'-'+id+'.png')})
        await page.keyboard.press('Escape')
        await page.locator('.tale-prose').waitFor({state:'visible'})
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem('arctic-play.v1.practice.dominion')),'preserved')
      assert.deepEqual(errors,[])
      await page.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
