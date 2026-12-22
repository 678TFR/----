import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
const textureRoot='assets/materials/pbr'
const mapping={}
for(const file of fs.readdirSync(textureRoot,{recursive:true,withFileTypes:true})){
 if(!file.isFile()||!/\.(jpg|png)$/i.test(file.name))continue
 const source=path.join(file.parentPath,file.name)
 const relative=path.relative(textureRoot,source).split(path.sep).join('/')
 const destination='dist/walkthrough-textures/'+relative
 fs.mkdirSync(path.dirname(destination),{recursive:true})
 fs.copyFileSync(source,destination)
 mapping['../../assets/materials/pbr/'+relative]='/walkthrough-textures/'+relative
}
await build({entryPoints:['scripts/walkthrough-viewer.mjs'],bundle:true,format:'esm',outfile:'dist/walkthrough-viewer.js',plugins:[{name:'texture-urls',setup(build){
 build.onLoad({filter:/[\\/]pbr\.ts$/},async({path})=>{
  const code=fs.readFileSync(path,'utf8').replace(/const paths = import\.meta\.glob\([^\n]+/, 'const paths = '+JSON.stringify(mapping)+' as Record<string,string>')
  return{contents:code,loader:'ts'}
 })
}}]})
const assets={}
for(const id of ['core','M03','M04','M05','environment-lite']){
 const name=fs.readdirSync('dist/assets').find(f=>f.startsWith(id+'-')&&(id==='environment-lite'||!f.includes('-lite-'))&&f.endsWith('.glb'))
 if(!name)throw Error('Missing '+id)
 assets[id]='/assets/'+name
}
fs.writeFileSync('dist/walkthrough.html','<!doctype html><html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#dce4e8"><canvas style="display:block;width:1280px;height:720px"></canvas><script>window.walkthroughAssets='+JSON.stringify(assets)+'</script><script type="module" src="/walkthrough-viewer.js"></script></body></html>')
