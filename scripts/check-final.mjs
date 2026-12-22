import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir='reports/final'
await mkdir(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:5201,strictPort:false}})
let browser
try{
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader'],ignoreDefaultArgs:['--no-startup-window']})
 const page=await browser.newPage({viewport:{width:960,height:600},acceptDownloads:true})
 page.setDefaultTimeout(120000)
 const errors=[],regionRequests=new Set()
 page.on('response',r=>{if(r.url().endsWith('.glb')&&r.status()===200)regionRequests.add(r.url().split('/').at(-1))})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}})
 await page.goto(server.resolvedUrls.local[0])
 await page.waitForLoadState('networkidle')
 await page.waitForSelector('canvas')
 const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
 const capture=async(name)=>{
  const pending=page.waitForEvent('download')
  await page.evaluate(()=>window.dispatchEvent(new Event('longchuan:capture')))
  await (await pending).saveAs(dir+'/'+name+'.png')
 }
 const pose=async()=>{
  const pending=page.waitForEvent('download')
  await page.evaluate(()=>window.dispatchEvent(new Event('longchuan:film')))
  const stream=await (await pending).createReadStream(),bytes=[]
  for await(const chunk of stream)bytes.push(chunk)
  return JSON.parse(Buffer.concat(bytes).toString())
 }
 const choose=async id=>{await page.getByLabel('预设镜头').selectOption(id);await page.waitForTimeout(2000);await frames()}
 const images=[['aerial','01-aerial'],['lion','02-gate-lions'],['hall','03-hall'],['light','04-court-light'],['carving','05-carving'],['rain','06-rain-street'],['dusk','07-dusk'],['village','08-village']]
 const poses={}
 for(const [id,name] of images){
  await choose(id)
  if(id==='light'){await page.getByLabel('运镜时间').fill('3');await frames()}
  await page.getByLabel('曝光').fill(['lion','hall','carving'].includes(id)?'1.2':'0');await frames()
  if(id==='rain'){await page.getByLabel('运镜时间').fill('5');await page.waitForTimeout(2500)}
  await capture(name);poses[name]=await pose();console.log('capture',name)
 }
 await page.getByLabel('天气',{exact:true}).selectOption('clear')
 await page.locator('.landmark').nth(1).evaluate(b=>b.click());await page.waitForTimeout(1500);await frames();await capture('09-gate-front');poses['09-gate-front']=await pose()
 // Quality comparison at the same fixed front view.
 await page.getByLabel('天气',{exact:true}).selectOption('clear')
 await page.locator('.landmark').nth(1).evaluate(b=>b.click())
 const performance={}
 for(const quality of ['low','realtime','high','film']){
   await page.getByLabel('渲染',{exact:true}).selectOption(quality)
   await page.waitForTimeout(1200)
   performance[quality]=await page.evaluate(()=>new Promise(resolve=>{
    const times=[];function tick(t){times.push(t);if(times.length<18)requestAnimationFrame(tick);else {const gaps=times.slice(2).map((v,i)=>v-times[i+1]).sort((a,b)=>a-b);resolve({samples:gaps.length,medianMs:gaps[8],p95Ms:gaps[15]})}}
    requestAnimationFrame(tick)
   }));console.log(quality,performance[quality])
 }
 await page.getByLabel('渲染',{exact:true}).selectOption('realtime')
 await page.getByLabel('独立厅堂').selectOption('M03')
 await page.locator('.roof-btn').evaluate(b=>b.click())
 await page.locator('.toggle-row').evaluate(b=>b.click())
 await frames()
 await page.getByLabel('独立厅堂').selectOption('all')
 await page.locator('.roof-btn').evaluate(b=>b.click())
 await page.locator('.toggle-row').evaluate(b=>b.click())
 await choose('entrance')
 await page.getByLabel('运镜时间').fill('9')
 await frames()
 const entrance=await pose()
 assert(entrance.camera.position[2]<0)
 await page.locator('.mode-buttons button').nth(2).evaluate(b=>b.click())
 await page.locator('.landmark').nth(1).evaluate(b=>b.click())
 await page.evaluate(()=>document.activeElement?.blur())
 await frames()
 const before=await pose();await page.keyboard.down('w');await page.waitForTimeout(1200);await page.keyboard.up('w');await frames();const after=await pose()
 assert(Math.hypot(...after.camera.position.map((v,i)=>v-before.camera.position[i]))>.01)
 await page.getByRole('button',{name:'实景对照',exact:true}).evaluate(b=>b.click())
 await page.getByLabel('对照照片').selectOption('4')
 assert(await page.locator('.reference-image').evaluate(i=>i.complete&&i.naturalWidth>0))
 // A neutral synthetic 2:1 image exercises the import path without pretending to be captured heritage evidence.
 const data=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;c.getContext('2d').fillRect(0,0,256,128);return c.toDataURL('image/png').split(',')[1]})
 await page.getByLabel('导入全景').setInputFiles({name:'synthetic-test.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
 await page.locator('.panorama canvas').waitFor()
 await page.getByRole('button',{name:'定位三维相机至标定坐标'}).evaluate(b=>b.click())
 await frames();const aligned=await pose()
 assert(Math.hypot(...aligned.camera.position.map((n,i)=>n-[0,3.2,-24.5][i]))<.01)
 await page.getByRole('button',{name:'关闭 ×'}).evaluate(b=>b.click())
 await page.getByLabel('画幅').selectOption(String(2.39));await frames()
 const ratio=await pose();assert(Math.abs(ratio.camera.aspect-2.39)<.02)
 await page.getByLabel('画幅').selectOption('0')
 await page.getByLabel('等效焦距').fill('100');await frames()
 const tele=await pose();assert(tele.camera.fov<20)
 assert([...regionRequests].some(r=>r.startsWith('M03-')))

 await page.locator('.reset-button').evaluate(b=>b.click())
 await frames()
 await writeFile(dir+'/web-check.json',JSON.stringify({captures:images.length+1,poses,performance,entrance,beforeWalk:before.camera,afterWalk:after.camera,regionRequests:[...regionRequests],syntheticPanoramaAligned:aligned.camera.position,frameAspect:ratio.camera.aspect,telephotoVerticalFov:tele.camera.fov,errors,viewport:[960,600]},null,2))
 assert.deepEqual(errors,[])
}finally{await browser?.close();await server.httpServer.close()}
