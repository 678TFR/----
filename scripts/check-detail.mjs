import {preview} from 'vite'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const server=await preview({preview:{host:'127.0.0.1',port:5197,strictPort:true}})
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  const glb=page.waitForResponse(r=>r.url().endsWith('.glb'))
  await page.goto('http://127.0.0.1:5197/')
  assert.equal((await glb).status(),200)
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(1))))))
    await page.screenshot({path:'reports/environment/web-'+name+'.png'})
    console.log(name)
  }
  await page.waitForFunction(()=>[...document.querySelectorAll('canvas,div')].some(o=>o.style.touchAction==='none'),null,{timeout:90000})
  await snap('overview')
  await page.locator('.layer').last().click()
  await snap('isolated')
  await page.locator('.layer').last().click()
  for(const [i,name] of [[7,'street'],[8,'arch'],[9,'valley'],[2,'court']]){
    await page.locator('.landmark').nth(i).click()
    await snap(name)
    if(name==='valley'){
      await page.locator('.mode-buttons button').nth(2).click()
      await snap('outward')
      await page.locator('.mode-buttons button').first().click()
    }
  }
  await page.locator('.landmark').nth(1).click()
  await page.waitForTimeout(1800)
  await snap('portal')
  await page.locator('.roof-btn').click()
  await page.locator('.toggle-row').click()
  await snap('cut')
  await page.locator('.roof-btn').click()
  await page.locator('.toggle-row').click()
  await page.locator('.mode-buttons button').nth(2).click()
  await snap('gate-walk')
  await page.locator('.landmark').nth(2).click()
  await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w')
  await snap('walk')
  await page.locator('.landmark').nth(3).click()
  await snap('hall')
  await page.mouse.click(640,288)
  await page.locator('.selection-card').waitFor({timeout:15000})
  await page.locator('.selection-card a').waitFor({timeout:5000})
  assert.match(await page.locator(".selection-card").innerText(),/M03\.plaque/)
  await snap('plaque')
  await page.locator('.mode-buttons button').nth(1).click()
  await page.locator('.reset-button').click()
  assert.equal(await page.locator('.mode-buttons button').first().getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
}finally{await browser?.close();server.httpServer.close()}
