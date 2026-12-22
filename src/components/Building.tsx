import { Suspense,useLayoutEffect,useMemo,useRef,useState } from 'react'
import { useFrame,useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useSceneStore } from '../store'
import {useCinema} from '../config/cinema'
import {useAtmosphere} from '../config/weather'
import type { Layer } from '../config/scene'
import { createFinishMaterials } from '../model/pbr'

const urls=import.meta.glob('../../assets/models/regions/*.glb',{eager:true,query:'?url',import:'default'}) as Record<string,string>
const regionUrl=(id:string)=>urls[`../../assets/models/regions/${id}.glb`]
const indoor=['M03','M04','M05'] as const
export function Building(){
  const [active,setActive]=useState<string[]>([])
  const [near,setNear]=useState(false)
  const quality=useAtmosphere(s=>s.quality),section=useSceneStore(s=>s.section),roof=useSceneStore(s=>s.visible.roof),space=useSceneStore(s=>s.space)
  const full=near||quality==='high'||quality==='film'||section||!roof||space!=='all'
  const previous=useRef('')
  const check=useRef(0)
  useFrame(({camera,gl},dt)=>{
    check.current+=dt
    if(check.current<.15)return
    check.current=0
    const {space,section,visible,mode}=useSceneStore.getState(),quality=useAtmosphere.getState().quality
    const z=camera.position.z
    setNear(old=>Math.abs(camera.position.x)<(old?26:21)&&z<(old?26:20)&&z> -65&&camera.position.y<(old?22:17))
    const inside=camera.position.y<13&&z<2&&Math.abs(camera.position.x)<17
    const chosen=space!=='all'?[space.startsWith('M04')?'M04':space]:section||!visible.roof||quality==='film'||quality==='high'?[...indoor]:inside?indoor.filter(id=>Math.abs(z-({M03:-30,M04:-41.5,M05:-49}[id]))<25):[]
    const key=chosen.join(',')
    if(previous.current!==key){previous.current=key;setActive(chosen);gl.shadowMap.needsUpdate=true}
  })
  return <><Suspense fallback={<Suspense fallback={null}><Region id="core-lite"/></Suspense>}><Region key={full?"core":"core-lite"} id={full?"core":"core-lite"}/></Suspense><Suspense fallback={<Suspense fallback={null}><Region id="environment-lite"/></Suspense>}><Region key={quality==='high'||quality==='film'?"environment":"environment-lite"} id={quality==='high'||quality==='film'?"environment":"environment-lite"}/></Suspense>{indoor.filter(id=>active.includes(id)).map(id=><Suspense key={id} fallback={null}><Region id={id}/></Suspense>)}</>
}

import {applyAtmosphere,air} from '../model/atmosphere'

function waterFinish(material:THREE.MeshStandardMaterial){
  material.onBeforeCompile=shader=>{
    shader.uniforms.streamTime=air.airTime;shader.uniforms.streamRain=air.rainRate
    shader.vertexShader='varying vec3 streamPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n streamPoint=position;')
    shader.fragmentShader='uniform float streamTime,streamRain; varying vec3 streamPoint;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 p=streamPoint.xz;
      float wave=sin(9.*p.y+streamTime*.8+2.*sin(p.x*3.))+sin(18.*p.y+sin(p.x*4.));
      float fade=1.-smoothstep(.016,.17,length(fwidth(p)));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.027*sin(8.*p.x+p.y),0.,.063*wave+.06*streamRain*sin(37.*length(fract(p*3.)-.5)-streamTime*11.))*fade);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.51,.49),.5*pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.));
    `)
  }
}

function Region({id}: {id:string}){
  const {scene}=useGLTF(regionUrl(id),false,true)
  const {gl}=useThree()
  const finishes=useMemo(()=>{
    const materials=createFinishMaterials(scene,id.endsWith('-lite'))
    const unique=new Set([...materials.values()].flatMap(v=>[v.pbr,v.grey]))
    for(const material of unique){
      if(material.name==='Exterior_env_water')waterFinish(material)
      applyAtmosphere(material)
    }
    return materials
  },[scene])
  const instances=useMemo(()=>{
    const buckets=new Map<string,THREE.Mesh[]>()
    for(const [o] of finishes){
      const key=o.userData.instanceGroup
      if(!key)continue
      const group=buckets.get(key)??[];group.push(o);buckets.set(key,group)
    }
    const result=new Map<THREE.InstancedMesh,THREE.Mesh[]>()
    scene.updateMatrixWorld(true)
    for(const group of buckets.values()){
      if(group.length<2)continue
      const first=group[0],material=finishes.get(first)!.pbr
      if(group.some(o=>finishes.get(o)!.pbr!==material))continue
      const instance=new THREE.InstancedMesh(first.geometry,material,group.length)
      instance.userData={...first.userData,ids:group.map(o=>o.userData.id)}
      group.forEach((o,i)=>{o.updateMatrix();instance.setMatrixAt(i,o.matrix)})
      instance.computeBoundingSphere();instance.castShadow=instance.receiveShadow=true
      result.set(instance,group)
    }
    return result
  },[scene,finishes])
  const instanced=useMemo(()=>new Set([...instances.values()].flat()),[instances])
  useLayoutEffect(()=>{
    for(const [instance] of instances)scene.add(instance)
    return ()=>{for(const [instance] of instances)scene.remove(instance)}
  },[scene,instances])
  const visible=useSceneStore(s=>s.visible),section=useSceneStore(s=>s.section),position=useSceneStore(s=>s.sectionPosition),select=useSceneStore(s=>s.select)
  const mode=useSceneStore(s=>s.mode),walk=mode==='walk',space=useSceneStore(s=>s.space),quality=useAtmosphere(s=>s.quality),materialMode=useSceneStore(s=>s.materialMode)
  const visibilityTick=useRef(0)
  useFrame(({camera,gl},dt)=>{
    visibilityTick.current+=dt
    if(visibilityTick.current<.12)return
    visibilityTick.current=0
    const track=useCinema.getState().track,walking=walk||!!track?.walk
    const outside=camera.position.y>13||camera.position.z>2||Math.abs(camera.position.x)>17
    const limit=quality==='low'?17:quality==='realtime'?25:42
    let changed=false
    for(const [mesh] of finishes){
      const {id,layer,space:region,lod,category}=mesh.userData
      let show=visible[layer as Layer]&&(space==='all'||region===space||(space==='M04'&&region.startsWith('M04')))
      if(show&&walking&&/^M01\.(entry\.leaf|paint)\./.test(id))show=false
      if(show&&lod)show=camera.position.distanceToSquared(mesh.position)<(lod*(quality==='low'?.65:1)+(mesh.visible?3:0))**2
      if(show&&space==='all'&&!section&&['furniture','carvings'].includes(layer)&&category!=='stone_lions'&&!id.startsWith('M01.')&&(quality==='low'||quality==='realtime')){
        const selected=useSceneStore.getState().selected===id
        if(!selected)show=!outside&&Math.abs(mesh.position.z-camera.position.z)<limit
      }
      if(instanced.has(mesh)){mesh.visible=false;continue}
      if(mesh.visible!==show){mesh.visible=show;changed=true}
    }
    for(const [instance,group] of instances){
      const region=instance.userData.space,layer=instance.userData.layer as Layer
      const show=visible[layer]&&(space==='all'||region===space||(space==='M04'&&region.startsWith('M04')))
      if(instance.visible!==show){instance.visible=show;changed=true}
      instance.material=group[0].material

    }
    if(changed)gl.shadowMap.needsUpdate=true
  })
  const plane=useMemo(()=>new THREE.Plane(new THREE.Vector3(-1,0,0),position),[position])
  useLayoutEffect(()=>{
    gl.shadowMap.needsUpdate=true
    for(const [o,variants] of finishes){
      const layer=o.userData.layer as Layer
      o.visible=visible[layer]&&(space==='all'||o.userData.space===space||(space==='M04'&&o.userData.space.startsWith('M04')))&&!(walk&&/^M01\.(entry\.leaf|paint)\./.test(o.userData.id))
      if(instanced.has(o))o.visible=false
      o.receiveShadow=true
      o.castShadow=!/^ENV\.(DEM|grove|forest|water|district|terraces|lanes)/.test(o.userData.id)
      const material=materialMode==='pbr'?variants.pbr:variants.grey
      o.material=material
      material.clippingPlanes=section&&layer!=='environment'?[plane]:[]
      material.clipShadows=section
      material.needsUpdate=true
    }
  },[finishes,visible,section,plane,walk,materialMode,space,gl,instanced])
  return <primitive object={scene} dispose={null} onClick={(e:{object:THREE.Object3D;point:THREE.Vector3;instanceId?:number;stopPropagation:()=>void})=>{
    if(!e.object.visible||(section&&e.object.userData.layer!=='environment'&&plane.distanceToPoint(e.point)<0))return
    e.stopPropagation()
    select(e.instanceId!=null?e.object.userData.ids[e.instanceId]:e.object.userData.id)
  }}/>
}
