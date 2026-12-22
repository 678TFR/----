import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {resolve,extname,sep,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../dist')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.bin':'application/octet-stream','.wasm':'application/wasm','.webp':'image/webp'}
await stat(resolve(root,'index.html'))
const server=createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return}
    const info=await stat(file)
    if(!info.isFile()){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Content-Length':info.size,'Cache-Control':'no-cache'})
    if(req.method==='HEAD'){res.end();return}
    createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404).end('Not found')}
})
server.on('error',error=>{console.error(error.message);process.exitCode=1})
server.listen(0,'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/'
  console.log('Platform ready: '+url)
  if(process.argv.includes('--open'))spawn('cmd.exe',['/d','/c','start','',url],{windowsHide:true,stdio:'ignore'}).unref()
})

