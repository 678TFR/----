import {build} from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const result=await build({entryPoints:['src/config/camera.ts'],bundle:true,write:false,format:'esm'})
const {walkAllowed}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const tracks=JSON.parse(fs.readFileSync('data/rendering/camera-tracks.json','utf8'))
for(const track of tracks.filter(t=>t.walk)){
  let samples=0
  for(let i=1;i<track.keys.length;i++){
    const a=track.keys[i-1].position,b=track.keys[i].position
    const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.05))
    for(let j=0;j<=steps;j++){
      const x=a[0]+(b[0]-a[0])*j/steps,z=a[2]+(b[2]-a[2])*j/steps
      assert(walkAllowed(x,z),track.id+' blocked '+x+','+z);samples++
    }
  }
  console.log(track.id,samples)
}
