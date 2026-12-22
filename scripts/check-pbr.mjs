import {preview} from 'vite'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const server=await preview({preview:{host:'127.0.0.1',port:5198,strictPort:true}})
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const issues=[], maps=new Set()
  page.on('response',r=>{
    if(r.status()>=400)issues.push(`${r.status()} ${r.url()}`)
    if(/\.(jpg|png)$/.test(r.url()))maps.add(r.url())
  })
  page.on('pageerror',e=>{issues.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){issues.push(m.text());console.error(m.text().slice(0,1200))}})
  await page.goto('http://127.0.0.1:5198/')
  console.log('page',await page.title()); await page.waitForFunction(()=>[...document.querySelectorAll('canvas,div')].some(o=>o.style.touchAction==='none'),null,{timeout:120000})
  console.log('canvas ready'); await page.waitForLoadState('networkidle',{timeout:180000})
  await page.waitForTimeout(2500)
  assert(maps.size>=20,`Loaded ${maps.size} PBR texture files`)
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await page.addStyleTag({content:'.app>*:not(.viewport){visibility:hidden!important}'})
    await page.screenshot({path:`reports/materials/${name}.png`,timeout:120000})
    await page.evaluate(()=>document.querySelectorAll('style').forEach(s=>{if(s.innerText.includes('.app>*:not(.viewport)'))s.remove()}))
    console.log(name)
  }
  await snap('overview')
  for(const part of ['wall','roof','carving','lion','paving','timber']){
    await page.getByLabel('材质特写').selectOption(`mat-${part}`)
    await page.waitForTimeout(800)
    await snap(part)
  }
  await page.getByRole('button',{name:'灰模',exact:true}).click()
  await snap('timber-grey')
  await page.getByRole('button',{name:'真实材质',exact:true}).click()
  await page.locator('.landmark').nth(1).click()
  await snap('gate')
  await page.locator('.roof-btn').click();await page.locator('.toggle-row').click()
  await snap('section')
  await page.locator('.roof-btn').click();await page.locator('.toggle-row').click()
  await page.locator('.landmark').nth(2).click();await page.locator('.mode-buttons button').nth(2).click()
  await page.keyboard.down('w');await page.waitForTimeout(700);await page.keyboard.up('w')
  await snap('walk')
  await page.locator('.reset-button').click()
  assert.equal(await page.locator('.mode-buttons button').first().getAttribute('aria-pressed'),'true')
  assert.deepEqual(issues,[])
  console.log('PASS',maps.size,'textures, material switch, closeups, roof layer, section, walk and reset')
}finally{await browser?.close();server.httpServer.close()}

