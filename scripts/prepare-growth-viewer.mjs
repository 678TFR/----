import fs from 'node:fs'
const assets={}
for(const id of ['core','M03','M04','M05'])assets[id]='/assets/'+fs.readdirSync('dist/assets').find(f=>f.startsWith(id+'-')&&!f.includes('-lite-')&&f.endsWith('.glb'))
fs.writeFileSync('dist/growth.html','<!doctype html><html><meta charset="utf-8"><link rel="icon" href="data:,"><body style="margin:0;background:#e6e2d9"><canvas style="display:block;width:1280px;height:720px"></canvas><script>window.growthAssets='+JSON.stringify(assets)+'</script><script type="module" src="/growth-viewer.js"></script></body></html>')
