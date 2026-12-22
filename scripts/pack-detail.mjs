import fs from 'node:fs'
import {MeshoptEncoder as enc} from 'meshoptimizer'
await enc.ready
const file='assets/models/longchuan-detail-v0.6.glb'
const source=fs.readFileSync(file), end=20+source.readUInt32LE(12)
const doc=JSON.parse(source.subarray(20,end)),ext='EXT_meshopt_compression'
const packed=doc.extensionsRequired?.includes(ext)
for(const m of doc.materials){
  const tone=m.name.startsWith("Exterior_")?1:({roof:.20,ridge:.16,wood:.29,woodLight:.37,carving:.32,water:.36,plant:.35,plaster:.76,neighbor:.65,ground:.43})[m.name.split('_')[1].split('.')[0]]??.51
  m.pbrMetallicRoughness={baseColorFactor:[tone,tone,tone,1],roughnessFactor:m.name==='Exterior_env_water'?.29:.92,metallicFactor:0}
  m.doubleSided=true
}
for(const node of doc.nodes)node.extras.id=node.name
const chunks=[]
let offset=0
if(packed){
  chunks.push(source.subarray(end+8))
  offset=chunks[0].length
}else{
const colors=new Set(doc.meshes.flatMap(m=>m.primitives.map(p=>p.attributes.COLOR_0)).filter(i=>i!=null).map(i=>doc.accessors[i].bufferView))
let decoded=0
for(const [i,v] of doc.bufferViews.entries()){
  const a=doc.accessors.find(x=>x.bufferView===i)
  let input=source.subarray(end+8+v.byteOffset,end+8+v.byteOffset+v.byteLength)
  // Blender writes linear float RGB. Pack as aligned normalized RGBA, preserving a single selectable mesh.
  if(colors.has(i)&&a.componentType===5126&&a.type==='VEC3'){
    const bytes=Buffer.alloc(a.count*4,255)
    for(let j=0;j<a.count;j++)for(let c=0;c<3;c++)
      bytes[4*j+c]=Math.round(Math.min(1,Math.max(0,input.readFloatLE(12*j+4*c)))*255)
    input=bytes
    a.type='VEC4';a.componentType=5121;a.normalized=true
    v.byteLength=bytes.length
    if(v.byteStride)v.byteStride=4
  }
  v.byteOffset=decoded
  decoded+=(v.byteLength+3)&~3
  const mode=v.target===34963?'TRIANGLES':'ATTRIBUTES'
  const byteStride=v.byteLength/a.count
  const bytes=enc.encodeGltfBuffer(input,a.count,byteStride,mode)
  v.buffer=1
  v.extensions={[ext]:{buffer:0,byteOffset:offset,byteLength:bytes.length,byteStride,count:a.count,mode}}
  chunks.push(bytes,Buffer.alloc((-bytes.length)&3))
  offset+=(bytes.length+3)&~3
}
doc.buffers[0].byteLength=decoded
doc.buffers.unshift({byteLength:offset})
doc.extensionsUsed=[...doc.extensionsUsed??[],ext]
doc.extensionsRequired=[...doc.extensionsRequired??[],ext]
}
doc.asset.copyright='M01.paint: Siyuwj, Longchuan Village 2021-09-27 12, CC BY-SA 4.0, cropped and sampled into vertex colours. https://commons.wikimedia.org/wiki/File:Longchuan_Village,_2021-09-27_12.jpg https://creativecommons.org/licenses/by-sa/4.0/'
doc.asset.copyright+=' Environment derived from © OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright and Mapzen elevation tiles.'
const json=Buffer.from(JSON.stringify(doc)), padded=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)])
const u32=n=>Buffer.from(new Uint32Array([n]).buffer)
const output=Buffer.concat([source.subarray(0,8),u32(28+padded.length+offset),u32(padded.length),Buffer.from('JSON'),padded,u32(offset),Buffer.from('BIN\0'),...chunks])
const ids=doc.nodes.map(n=>({id:n.name,layer:n.extras.layer,space:n.extras.space,source:n.extras.partId,position:n.translation??[0,0,0]}))
if(new Set(ids.map(x=>x.id)).size!==ids.length)throw Error('Duplicate ID')
fs.writeFileSync('data/architecture/environment-registry.json',JSON.stringify(ids))
fs.writeFileSync(file,output)
console.log(ids.length,source.length,output.length)

