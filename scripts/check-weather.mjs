import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir='reports/rendering'
await mkdir(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:5199,strictPort:false}})
let browser
try{
  browser=await chromium.launch({channel:'msedge',executablePath:process.env.EDGE_BINARY,ignoreDefaultArgs:['--no-startup-window'],headless:true,args:['--enable-unsafe-swiftshader']})
  const page=await browser.newPage({viewport:{width:800,height:504},acceptDownloads:true})
  page.setDefaultTimeout(180000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,1100))}})
  await page.goto(server.resolvedUrls.local[0]);console.log('page loaded')
  await page.waitForFunction(()=>document.querySelector('canvas')?.style.touchAction==='none'||[...document.querySelectorAll('div')].some(d=>d.style.touchAction==='none'))
  await page.waitForLoadState('networkidle');console.log('assets ready')
  const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  const capture=async(event,file)=>{
    const promise=page.waitForEvent('download')
    await page.evaluate(name=>window.dispatchEvent(new Event(name)),event)
    await (await promise).saveAs(dir+'/'+file)
  }
  const frameTimes={}
  const measure=()=>page.evaluate(()=>new Promise(resolve=>{
    const times=[]
    const tick=t=>{times.push(t);if(times.length<22)requestAnimationFrame(tick);else{
      const gaps=times.slice(2).map((v,i)=>v-times[i+1]).sort((a,b)=>a-b)
      resolve({medianMs:gaps[10],p95Ms:gaps[18],samples:gaps.length})
    }}
    requestAnimationFrame(tick)
  }))
  const readShot=async()=>{
    const pending=page.waitForEvent('download')
    await page.evaluate(()=>window.dispatchEvent(new Event('longchuan:film')))
    const stream=await (await pending).createReadStream()
    const bytes=[]
    for await(const chunk of stream)bytes.push(chunk)
    return JSON.parse(Buffer.concat(bytes).toString())
  }
  for(const weather of ['clear','overcast','rain','clearing','mist','dusk','night']){
    await page.getByLabel('天气',{exact:true}).selectOption(weather)
    await page.waitForTimeout(4500)
    for(const [index,view] of ['gate','court','hall','carving','paving'].entries()){
      if(index<3)await page.locator('.landmark').nth(index+1).evaluate(b=>b.click())
      else await page.getByLabel('材质特写').selectOption('mat-'+view)
      await frames()
      assert.deepEqual(errors,[])
      await capture('longchuan:capture',view+'-'+weather+'.png')
      if(view==='gate'&&['clear','rain'].includes(weather))frameTimes[weather]=await measure()
      console.log(view,weather)
    }
  }
  await page.getByLabel('渲染',{exact:true}).selectOption('film')
  await page.getByLabel('天气',{exact:true}).selectOption('clearing')
  await page.locator('.landmark').nth(1).evaluate(b=>b.click())
  await page.getByLabel('对焦距离').fill('29')
  await frames()
  await capture('longchuan:film','shot.json')
  await capture('longchuan:capture','high-dof.png')
  await page.getByLabel('对焦距离').fill('0')
  await page.locator('.roof-btn').evaluate(b=>b.click())
  await page.locator('.toggle-row').evaluate(b=>b.click())
  await frames()
  await page.locator('.roof-btn').evaluate(b=>b.click())
  await page.locator('.toggle-row').evaluate(b=>b.click())
  await page.getByRole('button',{name:'灰模',exact:true}).evaluate(b=>b.click())
  await page.locator('.mode-buttons button').nth(2).evaluate(b=>b.click())
  await page.evaluate(()=>document.activeElement?.blur())
  await frames()
  const beforeWalk=await readShot()
  await page.keyboard.down('w');await page.waitForTimeout(800);await page.keyboard.up('w')
  await frames()
  const afterWalk=await readShot()
  assert(Math.hypot(...afterWalk.camera.position.map((v,i)=>v-beforeWalk.camera.position[i]))>.02)
  await page.locator('.reset-button').evaluate(b=>b.click())
  assert.equal(await page.locator('.mode-buttons button').first().getAttribute('aria-pressed'),'true')
  assert.deepEqual(errors,[])
  await writeFile(dir+'/web-check.json',JSON.stringify({captures:35,errors,highQualityDepthOfField:true,layerSectionWalkReset:true,frameTimes,viewport:[800,504]},null,2))
}finally{await browser?.close();await server.httpServer.close()}