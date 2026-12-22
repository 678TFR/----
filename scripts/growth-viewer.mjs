import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1280,720,false)
renderer.setPixelRatio(1)
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.25
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene()
scene.background=new T.Color('#e6e2d9')
const camera=new T.OrthographicCamera(-40,40,22.5,-22.5,.1,300)
const target=new T.Vector3(0,2.3,-25.5)
const ambient=new T.HemisphereLight('#fff8e9','#8d867b',2.25)
scene.add(ambient)
const key=new T.DirectionalLight('#fff3e0',3.2)
key.position.set(-33,65,48);key.target.position.set(0,0,-26)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
key.shadow.camera.left=-48;key.shadow.camera.right=48;key.shadow.camera.top=48;key.shadow.camera.bottom=-48
key.shadow.camera.far=170;key.shadow.bias=-.0004
scene.add(key,key.target)
const fill=new T.DirectionalLight('#eef1f4',1.15);fill.position.set(48,35,-50);scene.add(fill)
const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:'#e6e2d9',roughness:1}))
floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor)
const stages={stone:[7,43],walls:[39,96],timber:[75,149],doors:[126,181],carvings:[155,214],roof:[195,265],furniture:[240,285]}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const entries=[]
const assets=window.growthAssets
for(const name of ['core','M03','M04','M05']){
 const gltf=await loader.loadAsync(assets[name])
 scene.add(gltf.scene);gltf.scene.updateMatrixWorld(true)
 gltf.scene.traverse(o=>{
  if(!o.isMesh)return
  if(o.userData.category==='vegetation'||o.userData.category==='environment'){o.visible=false;return}
  const stage=o.userData.category==='stone_lions'?'furniture':o.userData.layer
  const [begin,end]=stages[stage]??stages.timber
  const position=o.position.clone(),scale=o.scale.clone()
  const start=Math.round(begin+Math.max(0,Math.min(1,-position.z/55))*(end-begin-22))
  const bottom=new T.Box3().setFromObject(o).min.y
  const startScale=scale.clone(),startPosition=position.clone()
  if(['roof','carvings','furniture'].includes(stage)){
    startScale.multiplyScalar(.05);startPosition.y+=stage==='roof'?1.5:.4
  }else{
    startScale.y*=.025;startPosition.y=bottom+(position.y-bottom)*.025
    if(stage==='stone'){startScale.x*=.65;startScale.z*=.65}
  }
  o.castShadow=true;o.receiveShadow=true
  entries.push({o,start,end:Math.min(end,start+22),position,scale,startScale,startPosition})
 })
}
const views=[[1,61,49,39,84],[85,54,46,44,81],[170,48,45,49,79],[265,37,43,57,76],[360,28,38,61,73],[480,24,31,67,68]]
function ease(t){return t*t*(3-2*t)}
function frame(value){
 const evening=ease(T.MathUtils.clamp((value-350)/100,0,1))
 key.position.lerpVectors(new T.Vector3(-33,65,48),new T.Vector3(-56,29,36),evening)
 key.color.set('#fff3e0').lerp(new T.Color('#ffc78b'),evening)
 key.intensity=T.MathUtils.lerp(3.2,4.0,evening)
 ambient.color.set('#fff8e9').lerp(new T.Color('#d9e3fa'),evening)
 ambient.groundColor.set('#8d867b').lerp(new T.Color('#8d6951'),evening)
 ambient.intensity=T.MathUtils.lerp(2.25,.95,evening)
 fill.color.set('#eef1f4').lerp(new T.Color('#b1c8ec'),evening)
 fill.intensity=T.MathUtils.lerp(1.15,.75,evening)
 scene.background.set('#e6e2d9').lerp(new T.Color('#d0b79c'),evening)
 floor.material.color.set('#e6e2d9').lerp(new T.Color('#d0b79c'),evening)
 renderer.toneMappingExposure=T.MathUtils.lerp(1.25,1.05,evening)

 for(const e of entries){
  e.o.visible=value>=e.start
  if(e.o.visible){
   const u=ease(T.MathUtils.clamp((value-e.start)/(e.end-e.start),0,1))
   e.o.position.lerpVectors(e.startPosition,e.position,u);e.o.scale.lerpVectors(e.startScale,e.scale,u)
  }
 }
 let a=views[0],b=views[1]
 for(let i=1;i<views.length;i++){a=views[i-1];b=views[i];if(value<=b[0])break}
 const u=ease(T.MathUtils.clamp((value-a[0])/(b[0]-a[0]),0,1))
 camera.position.set(T.MathUtils.lerp(a[1],b[1],u),T.MathUtils.lerp(a[2],b[2],u),T.MathUtils.lerp(a[3],b[3],u))
 camera.lookAt(target)
 const width=T.MathUtils.lerp(a[4],b[4],u)
 camera.left=-width/2;camera.right=width/2;camera.top=width*9/32;camera.bottom=-width*9/32
 camera.updateProjectionMatrix()
 renderer.shadowMap.needsUpdate=true
 renderer.render(scene,camera)
}
window.renderGrowthFrame=frame
window.growthReady=true
frame(480)
window.recordGrowth=async()=>{
 const stream=canvas.captureStream(24)
 const mime=['video/mp4;codecs=avc1.420034','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:11000000})
 const chunks=[]
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 const result=new Promise(resolve=>recorder.onstop=()=>resolve(new Blob(chunks,{type:mime})))
 frame(1)
 recorder.start()
 const start=performance.now()
 await new Promise(resolve=>{
   function tick(now){const t=Math.min(480,1+(now-start)*24/1000)
     frame(t);if(t<480)requestAnimationFrame(tick);else resolve()}
   requestAnimationFrame(tick)
 })
 await new Promise(r=>setTimeout(r,650))
 recorder.stop()
 const blob=await result
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='Longchuan-growth-lighting.'+(mime.includes('mp4')?'mp4':'webm');link.click()
 return {mime,bytes:blob.size,objects:entries.length}
}
