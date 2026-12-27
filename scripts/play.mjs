import { chromium } from 'playwright'
import { existsSync,mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { colors } from '../src/controls.ts'
import { LONG_PRESS_MS } from '../src/settings.ts'
const [first, second, third] = [0,1,2].map(i=>colors[i%colors.length])
const exe=join(process.env.LOCALAPPDATA??'','ms-playwright/chromium-1243/chrome-win64/chrome.exe')
const browser=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
const out='output/playwright'
mkdirSync(out,{recursive:true})
try {
  for (const touch of [true,false]) {
    const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width:1080,height:720}})
    page.setDefaultTimeout(20000)
    page.setDefaultNavigationTimeout(90000)
    page.on('console',m=>{ if(m.type()==='error'||m.text().includes('[penlight]'))console.log(m.text().slice(0,450)) })
    page.on('pageerror',e=>console.log(String(e)))
    const read=()=>page.evaluate(()=>window.lab)
    const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
    const wait=ms=>page.waitForTimeout(ms)
    await page.goto('http://127.0.0.1:5486/?play')
    try {
      await page.waitForFunction(()=>window.lab?.mode==='rest',null,{timeout:60000})
      await wait(1800)
      console.log(await read(),await page.locator('body').innerText())
      if(!touch) {
        await page.mouse.click(540,360)
        await wait(900)
        await page.keyboard.press('g')
        await wait(600)
        console.log('PC G',await page.evaluate(()=>!!document.pointerLockElement),await read())
        continue
      }
      await shot('ready')
      const tap=async pattern=>{await page.getByText(pattern).first().tap();await wait(420)}
      await tap(/掴む|Grab/i)
      await shot('waving')
      const a=await read()
      console.log('grab',a,await page.locator('body').innerText())
      assert.equal(a.mode,'pen')
      const samples=[]
      for(let i=0;i<12;i++){await wait(75);samples.push(await read())}
      assert.ok(samples.every(s=>s.x===0 && s.roll===0))
      const heights=samples.map(s=>s.lift)
      assert.ok(Math.max(...heights)-Math.min(...heights)>.12)
      console.log('vertical range',Math.min(...heights),Math.max(...heights))
      await tap(/使う|^Use$/i)
      const b=await read()
      console.log('color',b)
      assert.equal(b.color,second)
      assert.deepEqual(b.tints,[second.toLowerCase(),second.toLowerCase()])
      assert.equal(b.second,first)
      const stage=async cue=>{await page.evaluate(c=>window.lab.cue(c),cue);await wait(400)}
      await stage({id:'intro',color:'#00ffee'})
      const c=await read()
      console.log('stage',c)
      assert.equal(c.color,'#00ffee')
      assert.deepEqual(c.tints,['#00ffee','#00ffee'])
      assert.equal(c.second,'#00ffee')
      await shot('stage')
      await tap(/使う|^Use$/i)
      assert.equal((await read()).color,third)
      assert.equal((await read()).second,'#00ffee')
      await stage({id:'outro',color:'#2300fe'})
      assert.equal((await read()).color,'#2300fe')
      await stage(null)
      assert.equal((await read()).color,third)
      assert.equal((await read()).second,first)
      const rect=await page.getByText(/使う|^Use$/i).first().boundingBox()
      const client=await page.context().newCDPSession(page)
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]})
      await wait(LONG_PRESS_MS+160)
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await wait(450)
      console.log('long',await read())
      assert.equal((await read()).holder.wave,false)
      const hold=async ms=>{
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]})
        await wait(ms)
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
        await wait(550)
        return read()
      }
      const split=await hold(1700)
      assert.equal(split.pair.b.follow.hand,'desktop')
      assert.equal(split.twin,third)
      await shot('desktop-pair')
      const parked=await hold(1700)
      assert.equal(parked.pair.b.follow,null)
      assert.equal(parked.twin,third)
      assert.equal((await hold(1700)).pair.b.follow.hand,'desktop')
      const folded=await hold(2800)
      assert.equal(folded.pair.b,null)
      assert.equal(folded.twin,undefined)
      assert.equal(folded.second,first)
      console.log('split, park, retake, fold OK')
      await tap(/離す|Release/i)
      assert.equal((await read()).mode,'rest')
      assert.ok(Math.abs((await read()).angle)<.001)
      console.log('touch checks OK')
    } catch(err) { await shot('error');console.log(await read(),await page.locator('body').innerText());throw err }
  }
} finally {await browser.close()}
