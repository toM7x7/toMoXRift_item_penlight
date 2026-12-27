import { chromium } from 'playwright'
import { LONG_PRESS_MS } from '../src/settings.ts'
import { mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const path = join(process.env.LOCALAPPDATA??'', 'ms-playwright/chromium-1243/chrome-win64/chrome.exe')
const browser = await chromium.launch({ executablePath: existsSync(path)?path:undefined, args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'] })
const out = 'output/playwright'
mkdirSync(out,{recursive:true})
try {
  const page = await browser.newPage({viewport:{width:512,height:512}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.text().includes('印刷画像を読み込めない'))errors.push(m.text())})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
  const offline=process.argv.includes('--offline')
  for(const card of offline?[false]:[true,false]){
    if(!card)await page.setViewportSize({width:960,height:800})
    await page.goto(offline?new URL('../output/penlight.html',import.meta.url).href:'http://127.0.0.1:5486/'+(card?'?card':''))
    await page.waitForSelector('canvas',{timeout:30000})
    await page.waitForTimeout(1100)
    await page.screenshot({path:card?'public/thumbnail.png':out+'/studio.png'})
    if(!card){
      await page.getByRole('button',{name:'次の色'}).click()
      await page.locator('.dot[aria-pressed="true"]').waitFor()
      await page.getByText('ステージ 連動テスト').click()
      await page.waitForTimeout(400)
      await page.screenshot({path:out+'/green.png'})
      await page.getByText('ステージ 解除').click()
      await page.locator('.dot[aria-pressed="true"]').waitFor()
      await page.getByRole('button',{name:'次の色'}).click({delay:LONG_PRESS_MS+150})
      await page.getByText('自動振り OFF').waitFor()
      for(const row of await page.locator('.row:has(button[aria-pressed])').all()) {
        const alternate=row.locator('button[aria-pressed="false"]').first()
        if(await alternate.count()) await alternate.click()
      }
      await page.locator('.dot[aria-pressed="true"]').waitFor()
      await page.waitForTimeout(500)
      await page.screenshot({path:out+'/midnight.png'})
      await page.locator('input[type=file]').setInputFiles('public/thumbnail.png')
      await page.getByText('元に戻す').waitFor()
      await page.waitForTimeout(400)
      await page.screenshot({path:out+'/custom.png'})
      await page.getByText('元に戻す').click()
      await page.setViewportSize({width:390,height:844})
      await page.waitForTimeout(400)
      await page.screenshot({path:out+'/phone.png',fullPage:true})
      if(errors.length)throw Error(errors.join(' / '))
      console.log('studio: color, stage, long press, design, palette, print and reset OK')
    }
  }
} finally { await browser.close() }
