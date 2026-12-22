import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {writeFile,mkdir} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const server=spawn(process.execPath,['scripts/serve-local.mjs'])
let browser
const output='reports/performance'
await mkdir(output,{recursive:true})
try{
 const url=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(String(d).trim().split(' ').at(-1)));server.once('exit',reject)})
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:960,height:600}})
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.url().endsWith('.glb'))requests.push({file:r.url().split('/').at(-1),status:r.status()})})
 const start=Date.now()
 await page.goto(url)
 await page.waitForSelector('canvas')
 await page.waitForLoadState('networkidle')
 const loadMs=Date.now()-start
 const measure=()=>page.evaluate(()=>new Promise(resolve=>{
   const frames=[];function tick(t){frames.push(t);if(frames.length<32)requestAnimationFrame(tick);else{const gaps=frames.slice(2).map((v,i)=>v-frames[i+1]).sort((a,b)=>a-b);const median=gaps[Math.floor(gaps.length/2)];resolve({samples:gaps.length,medianMs:median,p95Ms:gaps[Math.floor(gaps.length*.95)],fps:1000/median})}}
   requestAnimationFrame(tick)
 }))
 const results={}
 async function record(name){await page.waitForTimeout(1200);await page.waitForLoadState('networkidle');results[name]=await measure();await page.screenshot({path:output+'/'+name+'.png'});console.log(name,results[name])}
 await record('overview-low')
 await page.locator('.landmark').nth(1).evaluate(b=>b.click())
 await record('gate-low')
 await page.getByLabel('渲染',{exact:true}).selectOption('realtime')
 await record('gate-medium')
 await page.getByLabel('渲染',{exact:true}).selectOption('high')
 await record('gate-high')
 await page.getByLabel('渲染',{exact:true}).selectOption('film')
 await record('gate-film')
 await page.getByLabel('渲染',{exact:true}).selectOption('low')
 await page.locator('.landmark').nth(3).evaluate(b=>b.click())
 await record('hall-low')
 await page.getByLabel('渲染',{exact:true}).selectOption('high')
 await record('hall-high')
 await page.getByLabel('渲染',{exact:true}).selectOption('low')
 await page.locator('.landmark').first().evaluate(b=>b.click())
 await page.getByRole('button',{name:/自由航拍/}).click()
 await page.evaluate(()=>document.activeElement?.blur())
 await page.waitForTimeout(600)
 await page.keyboard.down('KeyE')
 results['flight-low']=await measure()
 await page.keyboard.up('KeyE')
 await page.screenshot({path:output+'/flight-low.png'})
 await page.locator('.landmark').nth(1).evaluate(b=>b.click())
 await page.getByRole('button',{name:/第一人称/}).click()
 await page.evaluate(()=>document.activeElement?.blur())
 await page.waitForTimeout(1000)
 await page.keyboard.down('KeyW')
 results['walk-low']=await measure()
 await page.keyboard.up('KeyW')
 await page.screenshot({path:output+'/walk-low.png'})
 console.log('movement',results['flight-low'],results['walk-low'])
 await writeFile(output+'/results.json',JSON.stringify({viewport:[960,600],loadMs,results,requests,errors},null,2))
 console.log('loadMs',loadMs,'errors',errors)
}finally{await browser?.close();server.kill()}
