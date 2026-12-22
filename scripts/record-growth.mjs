import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const server=spawn(process.execPath,['scripts/serve-local.mjs'])
let browser
try{
 const url=await new Promise((r,j)=>{server.stdout.once('data',d=>r(String(d).trim().split(' ').at(-1)));server.once('exit',j)})
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true})
 page.setDefaultTimeout(180000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 await page.goto(url+'growth.html')
 await page.waitForFunction(()=>window.growthReady)
 for(const frame of [360,420,480]){
  await page.evaluate(n=>window.renderGrowthFrame(n),frame)
  await page.screenshot({path:'reports/growth/lighting-'+frame+'.png'})
 }
 console.log('stage previews ready')
 const pending=page.waitForEvent('download')
 const stats=await page.evaluate(()=>window.recordGrowth())
 const download=await pending
 await download.saveAs('reports/growth/'+download.suggestedFilename())
 await writeFile('reports/growth/lighting-check.json',JSON.stringify({...stats,errors,file:download.suggestedFilename()},null,2))
 console.log(stats,download.suggestedFilename(),errors)
}finally{await browser?.close();server.kill()}
