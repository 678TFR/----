import { writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { allParts as parts,modelModules } from '../src/model/modules'
import { walkAllowed } from '../src/config/camera'
import { geometryFor,transformFor } from '../src/model/geometry'
import { materials } from '../src/config/materials'

// GLTFExporter uses browser FileReader for its asynchronous binary conversion.
class FileReaderShim {
  result:ArrayBuffer|null=null
  onloadend:(()=>void)|null=null
  readAsArrayBuffer(blob:Blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.()})}
}
Object.defineProperty(globalThis,'FileReader',{value:FileReaderShim,configurable:true})
const root=new THREE.Group();root.name='Longchuan white model v0.2';root.userData={stage:2,units:'metre',coordinateSystem:'X east, Y up, -Z north',status:'research white model, unmeasured dimensions provisional'}
const groups=new Map<string,THREE.Group>();const matCache=new Map<string,THREE.MeshStandardMaterial>()
for(const part of parts){
  let group=groups.get(part.layer);if(!group){group=new THREE.Group();group.name=part.layer;root.add(group);groups.set(part.layer,group)}
  const matKey=part.material+'/'+part.shape;let material=matCache.get(matKey);if(!material){material=new THREE.MeshStandardMaterial({...materials[part.material],side:part.shape==='roof'?THREE.DoubleSide:THREE.FrontSide});material.name=part.material;matCache.set(matKey,material)}
  const mesh=new THREE.Mesh(geometryFor(part),material);mesh.name=part.id;mesh.userData={space:part.space,layer:part.layer,material:part.material,shape:part.shape};const transform=transformFor(part);mesh.position.copy(transform.position);mesh.quaternion.copy(transform.quaternion);group.add(mesh)
}
const ids=new Set(parts.map(part=>part.id));if(ids.size!==parts.length)throw new Error('Duplicate object IDs')
for(let z=6;z>-52;z-=.1)if(!walkAllowed(0,z))throw new Error(`Axial route obstructed at z=${z.toFixed(2)}`)
for(const x of [-7.6,7.6])for(let z=-8.6;z>-21.4;z-=.1)if(!walkAllowed(x,z))throw new Error(`Corridor route obstructed (${x},${z.toFixed(2)})`)
for(const side of [-1,1])for(let x=0;x<14.1;x+=.1)if(!walkAllowed(side*x,-29.4))throw new Error(`Side bay route obstructed (${side*x},-29.4)`)
console.log('Validated axial route, both covered corridors, and both side-bay entrances.')
const data=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true});if(!(data instanceof ArrayBuffer))throw new Error('Expected binary glTF')
writeFileSync('assets/models/longchuan-white-v0.2.glb',Buffer.from(data))
writeFileSync('data/architecture/white-model-v0.2.json',JSON.stringify({version:'0.2.0',stage:2,status:'research_white_model',units:'m',axes:{x:'east',y:'up',z:'south'},objectCount:parts.length,modules:Object.fromEntries(Object.entries(modelModules).map(([key,items])=>[key,items.map(p=>p.id)])),parts},null,2))
console.log(`Saved ${parts.length} independent model objects and GLB (${data.byteLength.toLocaleString()} bytes).`)
