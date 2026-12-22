import fs from 'node:fs'
import {MeshoptDecoder as dec,MeshoptEncoder as enc,MeshoptSimplifier as simplifier} from 'meshoptimizer'
await Promise.all([dec.ready,enc.ready,simplifier.ready])
const ext='EXT_meshopt_compression',uint=n=>Buffer.from(new Uint32Array([n]).buffer)
for(const name of ['core','environment']){
 const file=fs.readFileSync('assets/models/regions/'+name+'.glb')
 const end=20+file.readUInt32LE(12),doc=JSON.parse(file.subarray(20,end)),bin=file.subarray(end+8)
 const accessors=[],bufferViews=[],chunks=[]
 let packed=0,decoded=0,before=0,after=0
 function decode(index){
   const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],m=v.extensions[ext]
   const raw=new Uint8Array(m.count*m.byteStride)
   dec.decodeGltfBuffer(raw,m.count,m.byteStride,bin.subarray(m.byteOffset,m.byteOffset+m.byteLength),m.mode,m.filter)
   return {a,v,m,raw}
 }
 function write(source,raw,count){
   const {a,v,m}=source,bytes=enc.encodeGltfBuffer(raw,count,m.byteStride,m.mode)
   const padding=Buffer.alloc((-bytes.length)&3)
   const view={...v,byteOffset:decoded,byteLength:raw.length,extensions:{[ext]:{...m,byteOffset:packed,byteLength:bytes.length,count,filter:'NONE'}}}
   chunks.push(Buffer.from(bytes),padding);packed+=bytes.length+padding.length;decoded+=(raw.length+3)&~3
   return accessors.push({...a,count,bufferView:bufferViews.push(view)-1})-1
 }
 for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
   const position=decode(primitive.attributes.POSITION),index=decode(primitive.indices)
   const indices=index.m.byteStride===2?new Uint32Array(new Uint16Array(index.raw.buffer)):new Uint32Array(index.raw.buffer)
   before+=indices.length/3
   let reduced=indices
   if(indices.length>600){
     const target=Math.max(300,Math.floor(indices.length*.22/3)*3)
     ;[reduced]=simplifier.simplify(indices,new Float32Array(position.raw.buffer),3,target,.025)
   }
   const remap=new Map(),compact=new Uint32Array(reduced.length)
   for(let i=0;i<reduced.length;i++){const old=reduced[i];if(!remap.has(old))remap.set(old,remap.size);compact[i]=remap.get(old)}
   for(const [key,old] of Object.entries(primitive.attributes)){
     const src=decode(old),stride=src.m.byteStride,raw=new Uint8Array(remap.size*stride)
     for(const [from,to] of remap)raw.set(src.raw.subarray(from*stride,(from+1)*stride),to*stride)
     primitive.attributes[key]=write(src,raw,remap.size)
   }
   const raw=index.m.byteStride===2?new Uint8Array(new Uint16Array(compact).buffer):new Uint8Array(compact.buffer)
   primitive.indices=write(index,raw,compact.length);after+=compact.length/3
 }
 const json=Buffer.from(JSON.stringify({...doc,accessors,bufferViews,buffers:[{byteLength:packed},{byteLength:decoded}]})),pad=Buffer.alloc((-json.length)&3,32),l=json.length+pad.length
 const out=Buffer.concat([file.subarray(0,8),uint(28+l+packed),uint(l),Buffer.from('JSON'),json,pad,uint(packed),Buffer.from('BIN\0'),...chunks])
 fs.writeFileSync('assets/models/regions/'+name+'-lite.glb',out)
 console.log(name,{before,after,originalBytes:file.length,liteBytes:out.length})
}

