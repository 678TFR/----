import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const server=spawn(process.execPath,['scripts/serve-local.mjs'])
let browser
try{
 const url=await new Promise((r,j)=>{server.stdout.once('data',d=>r(String(d).trim().split(' ').at(-1)));server.once('exit',j)})
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const page=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true})
 page.setDefaultTimeout(600000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}else if(m.text().startsWith('rendered'))console.log(m.text())})
 await page.goto(url+'walkthrough.html')
 await page.waitForFunction(()=>window.walkthroughReady)
 await page.waitForLoadState('networkidle')
 for(const t of [0,10,16,24,31,35,45,48]){
   await page.evaluate(t=>window.renderWalkthrough(t),t)
   await page.screenshot({path:'reports/walkthrough/preview-'+t+'.png'})
 }
 console.log('previews saved')
 if(process.argv.includes('--preview')){console.log(errors)}else{
 const pending=page.waitForEvent('download')
 const result=await page.evaluate(()=>window.encodeWalkthrough())
 const download=await pending
 await download.saveAs('reports/walkthrough/'+download.suggestedFilename())
 await writeFile('reports/walkthrough/render-check.json',JSON.stringify({...result,errors},null,2))
 console.log(result,errors)}
}finally{await browser?.close();server.kill()}

