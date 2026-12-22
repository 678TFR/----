import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {solarPosition} from '../src/config/lighting.ts'
const h=await readFile('data/rendering/exposure.bin')
const probes=await readFile('data/rendering/sky-probes.bin')
const edges=JSON.parse(await readFile('data/rendering/drips.json','utf8'))
assert.equal(h.length,320*384);assert.equal(probes.length,35*13*61*2)
const top=(x,z)=>h[Math.floor((z+66)*4)*320+Math.floor((x+40)*4)]*.1-2
const sky=(x,y,z)=>probes[2*((z+57)*13*35+Math.round(y+.25)*35+x+15)]/255
const testLocations=[['gate',0,-5,8,12],['hall',0,-30,7,11],['screen',8.68,-25,6,10],['front court',0,-14,.8,1.3],['rear court',0,-41,1.4,1.9],['street',4,9,-.2,.3]]
const stops={}
for(const [name,x,z,min,max] of testLocations){stops[name]=top(x,z);assert(stops[name]>=min&&stops[name]<=max,name)}
assert(edges.length>0)
for(const [x,y,z] of edges)assert(y-top(x,z)>2.45)
const court=sky(0,3,-14),hall=sky(0,3,-30)
assert(court>hall)
const samples=Object.fromEntries(['06:25','12:00','17:10','21:30'].map(t=>[t,solarPosition('2026-09-15',t)]))
assert(samples['06:25'].direction[0]>.5 && samples['17:10'].direction[0]<-.5)
assert(samples['12:00'].altitude>55&&samples['21:30'].altitude<0)
for(const v of Object.values(samples))assert(Math.abs(Math.hypot(...v.direction)-1)<1e-8)
const results={stops,eaveOutlets:edges.length,probes:probes.length/2,skyVisibility:{court,hall},solar:samples}
await writeFile('reports/rendering/physical-check.json',JSON.stringify(results,null,2))
console.log(results)