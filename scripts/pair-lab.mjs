import { chromium } from 'playwright'
import { existsSync,mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { colors } from '../src/controls.ts'
const exe=join(process.env.LOCALAPPDATA??'','ms-playwright/chromium-1243/chrome-win64/chrome.exe')
const browser=await chromium.launch({executablePath:existsSync(exe)?exe:undefined,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']})
mkdirSync('output/playwright',{recursive:true})
const page=await browser.newPage({viewport:{width:850,height:550}})
page.on('pageerror',e=>console.log(String(e)))
const read=()=>page.evaluate(()=>window.pairLab?.read())
const wait=ms=>page.waitForTimeout(ms)
const set=async (side,x,props={},user=0)=>{
  await page.evaluate(([side,x,props,user])=>{
    const h=window.pairLab.hands[user][side]
    h.position.x=x
    Object.assign(h,props)
  },[side,x,props,user])
  await wait(220)
}
const left=(x,props)=>set('left',x,props)
const grab=async(user,slot)=>{
  assert.ok(await page.evaluate(([user,slot])=>window.pairLab.grab(user,slot,'right'),[user,slot]))
  await wait(360)
}
const release=async user=>{
  await page.evaluate(i=>window.pairLab.release(i),user)
  await wait(350)
}
try{
  await page.goto('http://127.0.0.1:5486/?pairlab',{timeout:90000})
  await page.waitForFunction(()=>window.pairLab,null,{timeout:45000})
  await grab(0,'a')
  await left(.01)
  assert.equal((await read()).views[0][0].hint,'hint-near')
  await left(.01,{grip:true})
  assert.equal((await read()).views[0][0].hint,'hint-pull')
  await left(-.18)
  assert.equal((await read()).pair.b.follow.owner,'user0')
  await left(-.22,{trigger:true})
  await left(-.22,{trigger:false})
  for(const [a,b] of (await read()).views){
    assert.equal(a.color,colors[0])
    assert.equal(b.color,colors[1%colors.length])
    assert.ok(Math.abs(b.x+.22)<.01)
  }
  await page.screenshot({path:'output/playwright/pair.png'})
  console.log('split, independent color and remote follow OK')
  await left(-.22,{grip:false})
  assert.equal((await read()).pair.b.follow,null)
  await set('right',-.22,{},1)
  await grab(1,'b')
  await set('right',.08,{},1)
  await left(.02,{grip:true})
  await left(-.25)
  await wait(500)
  await left(.02,{grip:false})
  for(const [a,b] of (await read()).views){
    assert.ok(a && b && Math.abs(b.x-.08)<.01)
    assert.ok(!a.hint&&!b.hint)
  }
  assert.equal((await read()).pair.revision,2)
  console.log('guest grab, cannot steal, split or merge across users OK')
  await set('right',-.22,{},1)
  await release(1)
  await left(-.22)
  await left(-.22,{grip:true})
  assert.equal((await read()).pair.b.follow.owner,'user0')
  await left(.02)
  await left(-.18)
  assert.ok((await read()).pair.b)
  await left(.02)
  await page.waitForFunction(()=>window.pairLab.read().views[0][0]?.hint==='hint-ready',null,{timeout:4000})
  assert.ok((await read()).pair.b)
  await release(0)
  const final=await read()
  assert.equal(final.pair.a,null)
  for(const [a,b] of final.views){assert.equal(a,null);assert.equal(b.color,colors[1%colors.length])}
  console.log('retake, crossing, deliberate merge, surviving color OK')
  await left(-.13,{grip:false})
  assert.equal((await read()).pair.b.follow,null)
  await grab(1,'b')
  await set('right',.12,{},1)
  await set('left',.05,{},1)
  await set('left',.05,{grip:true},1)
  await set('left',-.25,{},1)
  assert.equal((await read()).pair.a.follow.owner,'user1')
  await set('left',-.25,{valid:false},1)
  await wait(950)
  assert.equal((await read()).pair.a.follow,null)
  console.log('survivor resplit by guest, tracking loss parks spare OK')
  await set('left',-.25,{valid:true,grip:false},1)
  await set('left',-.25,{grip:true},1)
  await set('left',.04,{},1)
  await page.waitForFunction(()=>window.pairLab.read().views[1][1]?.hint==='hint-ready',null,{timeout:4000})
  await set('left',.04,{grip:false},1)
  assert.equal((await read()).pair.a,null)
  await set('left',.04,{valid:false},1)
  await page.evaluate(()=>window.pairLab.use(1,true))
  await wait(1700)
  await page.evaluate(()=>window.pairLab.use(1,false))
  await wait(400)
  const spare=await read()
  assert.equal(spare.pair.a.follow,null)
  for(const [a,b] of spare.views){
    assert.equal(a.color,b.color)
    assert.ok(Math.abs(a.x-b.x)>.2)
  }
  console.log('opposite release and long-press fallback without tracking OK')
}catch(e){console.log(JSON.stringify(await read()));throw e}
finally{await browser.close()}
