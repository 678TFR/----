import fs from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const result=await build({entryPoints:['src/config/camera.ts'],bundle:true,write:false,format:'esm'})
const {walkAllowed,groundHeight}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for(let i=-60;i<=520;i++)assert(walkAllowed(0,-i/10),'axis '+i)
for(const x of [-1,1]){
  for(let i=0;i<145;i++)assert(walkAllowed(i*.1*x,-30),'side '+i)
  for(const [a,b] of [[1.5,-.39],[2.73,-.4],[2.69,1.5],[8.68,-24],[3.4,-27],[4.6,-51.5],[1.8,-38.65],[3.4,-38.28],[8.68,-28],[8.68,-37]])assert(!walkAllowed(a*x,b))
  assert(walkAllowed(3.2*x,-1.68))
}
assert(!walkAllowed(-4.48,-7.21))
for(const x of [-8,8])for(let j=91;j<208;j++)assert(walkAllowed(x,-j/10))
const {bridges,plankX,archRise,stream}=JSON.parse(fs.readFileSync('data/geospatial/local.json'))
for(const x of [bridges[0].x,plankX]){
 const i=stream.findIndex(([a])=>a>=x)
 const [a,b]=stream[i-1],[u,v]=stream[i]
 const z=-b-(x-a)*(v-b)/(u-a)
 for(let j=-68;j<=68;j++)assert(walkAllowed(x,z+j/10),'bridge '+x+' step '+j)
 assert(!walkAllowed(x+1.8,z))
 assert(Math.abs(groundHeight(x,z)-(x===plankX?.129:archRise))<.001)
}
assert(!walkAllowed(0,13))
assert(walkAllowed(-25,8.9))
assert(!walkAllowed(10,21.3))
for(let i=-180;i<=215;i++)assert(walkAllowed(i/10,6),'street '+i)
const buffer=fs.readFileSync('assets/models/longchuan-detail-v0.6.glb')
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'')
const reg=new Map(JSON.parse(fs.readFileSync('data/architecture/environment-registry.json')).map(p=>[p.id,p]))
let triangles=0
const categories={}
scene.traverse(o=>{
 if(!o.isMesh)return
 const {id,category}=o.userData
 const part=reg.get(id)
 assert(part&&part.layer===o.userData.layer)
 assert.deepEqual(o.position.toArray(),part.position)
 reg.delete(id)
 const g=o.geometry
 if(id.startsWith('M01.paint.')||category==='stone_lions'||(category==='roof_tiles'&&part.space!=='ENV')){
   assert.equal(g.attributes.color.count,g.attributes.position.count,id)
   assert(g.attributes.color.normalized,id)
 }
 if(category==='environment'){
   assert.equal(part.layer,'environment')
   if(!/^ENV\.\d+$/.test(id))assert.equal(g.attributes.color.count,g.attributes.position.count)
   if(id.startsWith('ENV.joinery'))assert(o.userData.lod>0)
 }
 g.computeBoundingSphere()
 assert(Number.isFinite(g.boundingSphere.radius))
 triangles+=g.index.count/3
 categories[category]=(categories[category]||0)+1
})
assert.equal(reg.size,0)
console.log({categories,triangles})
const removed=new Set(JSON.parse(fs.readFileSync('data/architecture/removed-scene-parts.json')))
const originalIds=JSON.parse(fs.readFileSync('data/architecture/environment-registry.json')).map(p=>p.id)
const activeIds=new Set(originalIds.filter(id=>!removed.has(id)))
const regionIds=new Set()
for(const name of ['core','environment','M03','M04','M05','core-lite','environment-lite']){
 const file=fs.readFileSync('assets/models/regions/'+name+'.glb')
 const result=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
 const ids=new Set()
 result.scene.traverse(o=>{
   if(!o.isMesh)return
   assert(activeIds.has(o.userData.id),name+' '+o.userData.id)
   ids.add(o.userData.id)
 })
 if(name.endsWith('-lite')){
   const full=fs.readFileSync('assets/models/regions/'+name.replace('-lite','')+'.glb')
   const doc=JSON.parse(full.subarray(20,20+full.readUInt32LE(12)))
   assert.deepEqual(ids,new Set(doc.nodes.map(n=>n.extras.id)))
 }else for(const id of ids){assert(!regionIds.has(id));regionIds.add(id)}
}
assert.deepEqual(regionIds,activeIds)
console.log('Active region nodes:',regionIds.size,'removed:',removed.size)
