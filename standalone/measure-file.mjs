import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir='reports/standalone-hall'
const files=[
 ['before','versions/standalone-weather-before-optimization.html'],
 ['after','宗祠独立交互平台/打开胡氏宗祠.html']
]
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader'],timeout:30000,ignoreDefaultArgs:['--no-startup-window']})
const results={}
try{
 for(const [label,file] of files){
  const page=await browser.newPage({viewport:{width:960,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const start=Date.now()
  await page.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'load',timeout:120000})
  await page.waitForSelector('body[data-ready=true]',{state:'attached',timeout:120000})
  const readyMs=Date.now()-start
  await page.waitForTimeout(1000)
  const initial=await page.locator('#quality').inputValue()
  await page.locator('#weather-panel summary').click()
  async function sample(){
   return page.evaluate(()=>new Promise(resolve=>{
    const times=[]
    function next(t){
     times.push(t)
     if(times.length<36)requestAnimationFrame(next)
     else{
      const gaps=times.slice(4).map((v,i)=>v-times[i+3]).sort((a,b)=>a-b)
      const median=gaps[Math.floor(gaps.length/2)]
      resolve({fps:Math.round(10000/median)/10,medianMs:Math.round(median*10)/10,p95Ms:Math.round(gaps[Math.floor(gaps.length*.95)]*10)/10})
     }
    }
    requestAnimationFrame(next)
   }))
  }
  async function rotating(){
   await page.mouse.move(480,300)
   await page.mouse.down()
   const frames=sample()
   await page.mouse.move(585,325,{steps:40})
   await page.mouse.move(480,300,{steps:40})
   await page.mouse.up()
   return frames
  }
  const values={readyMs,defaultQuality:initial}
  values.defaultOrbit=await rotating()
  for(const quality of ['low','realtime']){
   await page.locator('#quality').selectOption(quality)
   await page.locator('[data-view=overview]').click()
   await page.waitForTimeout(700)
   values[quality+'Orbit']=await rotating()
   await page.locator('#weather').selectOption('rain')
   await page.locator('[data-view=M01]').click()
   await page.waitForTimeout(700)
   values[quality+'Rain']=await sample()
   await page.locator('#weather').selectOption('clear')
  }
  values.errors=errors
  results[label]=values
  console.log(label,JSON.stringify(values))
  await page.close()
 }
 fs.writeFileSync(dir+'/performance.json',JSON.stringify(results,null,2))
}finally{await browser.close()}
