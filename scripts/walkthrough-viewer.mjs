import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {createFinishMaterials} from '../src/model/pbr.ts'
import route from '../reports/walkthrough/camera-path.json'
import {muxMp4} from './walkthrough-mp4.mjs'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1280,720,false)
renderer.setPixelRatio(1)
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene()
scene.background=new T.Color('#dce4e8')
const camera=new T.PerspectiveCamera(59,16/9,.055,150)
const sky=new T.HemisphereLight('#f0f5ff','#96877a',1.4)
scene.add(sky)
const sun=new T.DirectionalLight('#fff0d5',3.0)
sun.position.set(-29,52,44);sun.target.position.set(0,0,-24)
sun.castShadow=true
sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-37,right:37,top:43,bottom:-43,far:140})
sun.shadow.bias=-.0002;sun.shadow.normalBias=.025
scene.add(sun,sun.target)
for(const [x,y,z,intensity,distance] of [[0,4.5,-3,35,13],[0,6,-14,50,17],[0,4.7,-28,42,18],[0,5.5,-39,55,16],[0,3.9,-48,20,16]]){
 const bounce=new T.PointLight('#ffe9ce',intensity,distance,2)
 bounce.position.set(x,y,z);scene.add(bounce)
}
const floor=new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshStandardMaterial({color:'#a29e90',roughness:1}))
floor.rotation.x=-Math.PI/2;floor.position.y=-.14;floor.receiveShadow=true;scene.add(floor)
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const assets=window.walkthroughAssets
const models=await Promise.all(['core','M03','M04','M05','environment-lite'].map(id=>loader.loadAsync(assets[id])))
for(let i=0;i<models.length;i++){
 const model=models[i].scene
 if(i===4){
  for(const object of [...model.children])if(!/^ENV\.(court|bank)\./.test(object.userData.id??''))model.remove(object)
 }
 scene.add(model)
 const materials=createFinishMaterials(model)
 for(const [object,variants] of materials){
  if(/^M01\.(entry\.leaf|paint)\./.test(object.userData.id)){object.visible=false;continue}
  object.material=variants.pbr
  object.receiveShadow=true
  object.castShadow=i!==4
 }
}
await new Promise(resolve=>{
 const interval=setInterval(()=>{if(T.DefaultLoadingManager.itemsLoaded===T.DefaultLoadingManager.itemsTotal){clearInterval(interval);resolve()}},100)
 setTimeout(()=>{clearInterval(interval);resolve()},5000)
})
const fields=['z','y','yaw','pitch','fov']
function slope(i,k){
 if(i===0||i===route.length-1)return 0
 const a=route[i-1],b=route[i],c=route[i+1]
 const p=(b[k]-a[k])/(b.time-a.time),q=(c[k]-b[k])/(c.time-b.time)
 return p*q>0?2*p*q/(p+q):0
}
function sample(t){
 let i=0
 while(i<route.length-2&&t>route[i+1].time)i++
 const a=route[i],b=route[i+1],dt=b.time-a.time,u=T.MathUtils.clamp((t-a.time)/dt,0,1)
 const out={}
 for(const k of fields)out[k]=(2*u**3-3*u**2+1)*a[k]+(u**3-2*u**2+u)*dt*slope(i,k)+(-2*u**3+3*u**2)*b[k]+(u**3-u**2)*dt*slope(i+1,k)
 return out
}
function renderAt(t){
 const p=sample(t),yaw=T.MathUtils.degToRad(p.yaw),pitch=T.MathUtils.degToRad(p.pitch)
 camera.position.set(0,p.y,p.z)
 camera.lookAt(Math.sin(yaw)*Math.cos(pitch)*5,p.y+Math.sin(pitch)*5,p.z-Math.cos(yaw)*Math.cos(pitch)*5)
 camera.fov=p.fov;camera.updateProjectionMatrix()
 renderer.render(scene,camera)
}
renderer.shadowMap.needsUpdate=true
renderAt(0)
window.walkthroughReady=true
window.renderWalkthrough=renderAt
window.encodeWalkthrough=async()=>{
 const fps=30,total=route.at(-1).time*fps,samples=[]
 let avcConfig,encoderError
 const config={codec:'avc1.42001f',width:1280,height:720,bitrate:10000000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
 const supported=await VideoEncoder.isConfigSupported(config)
 if(!supported.supported)throw Error('H264 encoder unavailable')
 const encoder=new VideoEncoder({output(chunk,metadata){
   if(metadata.decoderConfig?.description)avcConfig=new Uint8Array(metadata.decoderConfig.description)
   const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data)
   samples.push({data,key:chunk.type==='key',timestamp:chunk.timestamp})
 },error:e=>{encoderError=e}})
 encoder.configure(config)
 for(let i=0;i<total;i++){
  renderAt(i/fps)
  const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1000000/fps),duration:Math.round(1000000/fps)})
  encoder.encode(frame,{keyFrame:i%60===0});frame.close()
  if(i%30===29){await encoder.flush();if(encoderError)throw encoderError}
  if(i%150===0)console.log('rendered',i,total)
 }
 await encoder.flush();encoder.close()
 if(samples.length!==total||!avcConfig||samples.some((s,i)=>i>0&&s.timestamp<=samples[i-1].timestamp))throw Error('Unexpected sample sequence: '+samples.length)
 const blob=muxMp4(samples,avcConfig,1280,720,fps)
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='Longchuan-one-take.mp4';link.click()
 return {frames:samples.length,fps,duration:samples.length/fps,width:1280,height:720,bytes:blob.size}
}
