// Keep original world transforms and the same compressed vertex streams as the app.
import fs from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
const file=fs.readFileSync('assets/models/longchuan-detail-v0.6.glb')
const end=20+file.readUInt32LE(12),doc=JSON.parse(file.subarray(20,end))
const bin=file.subarray(end+8),ext='EXT_meshopt_compression'
const uint=n=>Buffer.from(new Uint32Array([n]).buffer)
for(const cat of new Set(doc.nodes.map(o=>o.extras.category))){
 if(cat!=='environment')continue
 const nodes=doc.nodes.filter(o=>o.extras.category===cat).map(n=>({...n}))
 const meshes=[],accessors=[],bufferViews=[],chunks=[]
 let original=0,packed=0
 function copy(index){
   const a={...doc.accessors[index]},v=structuredClone(doc.bufferViews[a.bufferView])
   const m=v.extensions[ext]
   const size=(m.byteLength+3)&~3
   chunks.push(bin.subarray(m.byteOffset,m.byteOffset+size))
   m.byteOffset=packed;packed+=size
   v.byteOffset=original;original+=(v.byteLength+3)&~3
   a.bufferView=bufferViews.push(v)-1
   return accessors.push(a)-1
 }
 for(const n of nodes){
   const mesh=structuredClone(doc.meshes[n.mesh])
   for(const p of mesh.primitives){
     for(const k in p.attributes)p.attributes[k]=copy(p.attributes[k])
     p.indices=copy(p.indices)
   }
   n.mesh=meshes.push(mesh)-1
 }
 const json=Buffer.from(JSON.stringify({...doc,nodes,meshes,accessors,bufferViews,buffers:[{byteLength:packed},{byteLength:original}],scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}]}))
 const pad=Buffer.alloc((-json.length)&3,32),l=json.length+pad.length
 const out=Buffer.concat([file.subarray(0,8),uint(28+l+packed),uint(l),Buffer.from('JSON'),json,pad,uint(packed),Buffer.from('BIN\0'),...chunks])
 const result=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(out.buffer.slice(out.byteOffset,out.byteOffset+out.length),'')
 if(result.scene.children.length!==nodes.length)throw Error(cat)
 fs.writeFileSync('blender/'+cat+'/'+cat+'.glb',out)
 console.log(cat,nodes.length,out.length)
}
