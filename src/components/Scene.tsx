import * as T from 'three'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {solarPosition} from '../config/lighting'
import {presets,useAtmosphere} from '../config/weather'
import {landmarks} from '../config/scene'
import {cameraConfig} from '../config/camera'
import {Building} from './Building'
import {CameraRig} from './CameraRig'
import {Rain} from './Rain'
import {air,exposureReady} from '../model/atmosphere'
import {setFinishFiltering} from '../model/pbr'
import {makeSky} from '../model/sky'
import {useCinema} from '../config/cinema'
import {useSceneStore} from '../store'

function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function Environment(){
  const {gl,scene,camera,size}=useThree()
  const {weather,date,time,quality,focus,grade}=useAtmosphere()
  const low=quality==='low',high=quality==='high'||quality==='film',p=presets[weather]
  const solar=useMemo(()=>solarPosition(date,time),[date,time])
  const day=T.MathUtils.smoothstep(solar.altitude,-6,5)
  const night=solar.altitude<0
  const sun=useMemo(()=>new T.Vector3(...solar.direction),[solar])
  const dir=night?new T.Vector3(-.48,.66,-.58).normalize():sun
  const intensity=night?.38*(1-day):p.sun*T.MathUtils.smoothstep(solar.altitude,-1,8)
  const color=night?'#c6d8f3':p.light
  const diffuse=(weather==='night'&&!night?.85:p.diffuse)*day+.23*(1-day)
  const ev=useCinema(s=>s.ev),aperture=useCinema(s=>s.aperture)
  const exposure=(1+.95*(1-day))*Math.pow(2,ev)
  const sky=useMemo(()=>makeSky(weather,sun,day,high),[weather,sun,day,high])
  const key=useRef<T.DirectionalLight>(null),capture=useRef(false)
  const [ready,setReady]=useState(false)
  useEffect(()=>{exposureReady.then(()=>setReady(true))},[])
  const target=useMemo(()=>{const o=new T.Object3D();o.position.set(0,2,-22);return o},[])
  const visible=useSceneStore(s=>s.visible),section=useSceneStore(s=>s.section),cut=useSceneStore(s=>s.sectionPosition),mode=useSceneStore(s=>s.mode)
  useLayoutEffect(()=>{
    gl.toneMappingExposure=exposure
    scene.background=sky;scene.environment=sky;scene.environmentIntensity=diffuse*.72
    scene.fog=new T.FogExp2(new T.Color(p.horizon).lerp(new T.Color('#1f2c40'),1-day),p.fog)
    gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true
    return ()=>{scene.environment=null;scene.background=null;sky.dispose()}
  },[sky,scene,gl,diffuse,p,day,exposure])
  useEffect(()=>{gl.shadowMap.needsUpdate=true},[gl,visible,section,cut,mode,solar,quality,ready])
  const landmark=useSceneStore(s=>s.landmark),space=useSceneStore(s=>s.space)
  useEffect(()=>{gl.shadowMap.needsUpdate=true},[gl,space])
  const localProbe=useMemo(()=>{
    if(!high||p.wet<.4)return null
    const buffer=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    return new T.CubeCamera(.12,420,buffer)
  },[high,p.wet])
  const refreshProbe=useRef(true)
  useEffect(()=>{refreshProbe.current=true},[localProbe,landmark,sky,visible,section,cut,mode])
  useEffect(()=>()=>localProbe?.renderTarget.dispose(),[localProbe])
  useEffect(()=>{setFinishFiltering(Math.min(gl.capabilities.getMaxAnisotropy(),high?16:low?2:4))},[high,low,gl])
  const composer=useMemo(()=>{
    if(focus<=0)return null
    const chain=new EffectComposer(gl)
    const render=new RenderPass(scene,camera),bokeh=new BokehPass(scene,camera,{focus,aperture,maxblur:.013}),output=new OutputPass()
    chain.addPass(render);chain.addPass(bokeh);chain.addPass(output)
    return chain
  },[gl,scene,camera,focus,aperture])
  useEffect(()=>{composer?.setSize(size.width,size.height)},[composer,size])
  useEffect(()=>()=>{composer?.passes.forEach(pass=>pass.dispose());composer?.dispose()},[composer])
  useEffect(()=>{
    const save=()=>{capture.current=true}
    const film=()=>{
      const cam=camera as T.PerspectiveCamera,s=useSceneStore.getState()
      const shot={version:1,model:'Longchuan-v0.7-pbr.blend',weather,date,time,solar,light:{direction:dir.toArray(),color,intensity},sky:p.sky,horizon:p.horizon,cloud:p.cloud,day,skySun:p.sun,diffuse,fog:p.fog,scatter:p.dust*day,exposure,wet:air.wetness.value,rain:p.rain,grade,focus,visible:s.visible,section:s.section,cut:s.sectionPosition,mode:s.mode,material:s.materialMode,camera:{position:cam.position.toArray(),forward:cam.getWorldDirection(new T.Vector3()).toArray(),up:new T.Vector3(0,1,0).applyQuaternion(cam.quaternion).toArray(),fov:cam.fov,aspect:cam.aspect}}
      download(new Blob([JSON.stringify(shot,null,2)],{type:'application/json'}),'longchuan-shot.json')
    }
    window.addEventListener('longchuan:capture',save);window.addEventListener('longchuan:film',film)
    return ()=>{window.removeEventListener('longchuan:capture',save);window.removeEventListener('longchuan:film',film)}
  })
  useFrame(({clock},dt)=>{
    air.wetness.value=T.MathUtils.damp(air.wetness.value,p.wet,1.25,Math.min(dt,2))
    air.airTime.value=clock.elapsedTime;air.rainRate.value=p.rain;air.scatter.value=night||low?0:p.dust
    air.lanternPower.value=night?1-day:0
    air.sampleCount.value=high?16:low?3:6;air.grade.value=grade
    if(key.current)air.sunMatrix.value=key.current.shadow.matrix
    if(localProbe&&(refreshProbe.current||localProbe.position.distanceToSquared(camera.position)>100)){
      scene.environment=sky
      localProbe.position.copy(camera.position)
      localProbe.update(gl,scene)
      scene.environment=localProbe.renderTarget.texture
      refreshProbe.current=false
    }
    if(composer)composer.render(dt);else gl.render(scene,camera)
    if(capture.current){capture.current=false;gl.domElement.toBlob(b=>{if(b)download(b,'longchuan-'+useSceneStore.getState().landmark+'-'+weather+'.png')})}
  },1)
  return <><primitive object={target}/><hemisphereLight args={[night?'#bccbde':p.horizon,'#8a7968',diffuse*.82]}/>
    <directionalLight key={String(high)} ref={key} target={target} position={dir.clone().multiplyScalar(96).add(target.position)} intensity={intensity} color={color} castShadow shadow-mapSize-width={high?4096:low?512:2048} shadow-mapSize-height={high?4096:low?512:2048} shadow-camera-left={-44} shadow-camera-right={44} shadow-camera-top={44} shadow-camera-bottom={-44} shadow-camera-near={1} shadow-camera-far={185} shadow-bias={-.00012} shadow-normalBias={.018}/>
    {night&&visible.timber&&[0,-4,4,-7.35,7.35].map(x=><pointLight key={x} position={[x,3.93,.42]} distance={6} decay={2} intensity={1.9} color="#ffe3cb"/>)}
    {[-14.8,-41.4].map(z=><pointLight key={z} position={[0,4.8,z]} distance={22} decay={2} color={p.horizon} intensity={diffuse*(z< -40?34:68)}/>)}
    {ready&&p.rain>0&&<Rain quality={high}/>}
  </>
}
export function Scene(){
  const select=useSceneStore(s=>s.select),quality=useAtmosphere(s=>s.quality)
  return <Canvas shadows dpr={quality==='low'?[.50,.65]:quality==='realtime'?[.8,1.25]:quality==='film'?[1,2]:[1,1.5]} camera={{position:landmarks[0].position,...{fov:cameraConfig.fov,near:cameraConfig.near,far:cameraConfig.far}}} gl={{antialias:false,localClippingEnabled:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace}} onPointerMissed={()=>select(null)}>
    <Suspense fallback={null}><Building/><CameraRig/><Environment/></Suspense>
  </Canvas>
}