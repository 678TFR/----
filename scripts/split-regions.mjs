import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const file=fs.readFileSync('assets/models/longchuan-detail-v0.6.glb')
const end=20+file.readUInt32LE(12),doc=JSON.parse(file.subarray(20,end))
const removed=new Set(JSON.parse(fs.readFileSync('data/architecture/removed-scene-parts.json')))
doc.nodes=doc.nodes.filter(node=>!removed.has(node.extras.id))
const bin=file.subarray(end+8),ext='EXT_meshopt_compression'
const uint=n=>Buffer.from(new Uint32Array([n]).buffer)
const regionFor=n=>{
 const {space,layer}=n.extras
 if(space==='ENV')return 'environment'
 if(['M03','M05','M04E','M04W'].includes(space)&&['timber','carvings','furniture'].includes(layer))return space.startsWith('M04')?'M04':space
 return 'core'
}
// Exact duplicate compressed geometry can share an instance draw call.
const groups=new Map()
for(const n of doc.nodes){
 if(!['timber','stone'].includes(n.extras.layer))continue
 const mesh=doc.meshes[n.mesh]
 if(mesh.primitives.length!==1)continue
 const p=mesh.primitives[0],hash=createHash('sha256')
 for(const index of [...Object.values(p.attributes),p.indices]){
   const m=doc.bufferViews[doc.accessors[index].bufferView].extensions[ext]
   hash.update(bin.subarray(m.byteOffset,m.byteOffset+m.byteLength))
 }
 const key=[n.extras.space,n.extras.layer,n.extras.category,p.material,hash.digest('hex')].join('/')
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(n)
}
let instanceCount=0,instanceGroups=0
for(const nodes of groups.values())if(nodes.length>1){
 const id='repeat-'+instanceGroups++
 for(const n of nodes)n.extras={...n.extras,instanceGroup:id}
 instanceCount+=nodes.length
}
console.log('Exact repeated geometry:',instanceGroups,'groups,',instanceCount,'nodes')
const folder='assets/models/regions'
fs.mkdirSync(folder,{recursive:true})
let total=0
for(const cat of new Set(doc.nodes.map(regionFor))){
 const nodes=doc.nodes.filter(o=>regionFor(o)===cat).map(n=>({...n}))
 const meshes=[],accessors=[],bufferViews=[],chunks=[]
 const copied=new Map()
 let original=0,packed=0
 function copy(index){
   if(copied.has(index))return copied.get(index)
   const a={...doc.accessors[index]},v=structuredClone(doc.bufferViews[a.bufferView])
   const m=v.extensions[ext],size=(m.byteLength+3)&~3
   chunks.push(bin.subarray(m.byteOffset,m.byteOffset+size))
   m.byteOffset=packed;packed+=size
   v.byteOffset=original;original+=(v.byteLength+3)&~3
   a.bufferView=bufferViews.push(v)-1
   const result=accessors.push(a)-1;copied.set(index,result);return result
 }
 for(const n of nodes){
   const mesh=structuredClone(doc.meshes[n.mesh])
   for(const p of mesh.primitives){for(const k in p.attributes)p.attributes[k]=copy(p.attributes[k]);p.indices=copy(p.indices)}
   n.mesh=meshes.push(mesh)-1
 }
 const json=Buffer.from(JSON.stringify({...doc,nodes,meshes,accessors,bufferViews,buffers:[{byteLength:packed},{byteLength:original}],scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}]}))
 const pad=Buffer.alloc((-json.length)&3,32),l=json.length+pad.length
 const out=Buffer.concat([file.subarray(0,8),uint(28+l+packed),uint(l),Buffer.from('JSON'),json,pad,uint(packed),Buffer.from('BIN\0'),...chunks])
 const result=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),'')
 if(result.scene.children.length!==nodes.length)throw Error(cat)
 fs.writeFileSync(folder+'/'+cat+'.glb',out);total+=nodes.length
 console.log(cat,nodes.length,out.length)
}
if(total!==doc.nodes.length)throw Error('Node count mismatch')
