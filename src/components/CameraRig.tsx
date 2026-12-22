import { useEffect, useRef } from 'react'
import { useFrame,useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { landmarks,materialViews } from '../config/scene'
import { cameraConfig,groundHeight,walkAllowed } from '../config/camera'
import {liveCamera,useCinema,sampleTrack,guide,startTrack} from '../config/cinema'
import {partById} from '../model/detail'
import { useSceneStore } from '../store'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

export function CameraRig(){
  const {camera,gl,scene}=useThree();const mode=useSceneStore(s=>s.mode),landmark=useSceneStore(s=>s.landmark),rev=useSceneStore(s=>s.viewRevision)
  const orbit=useRef<OrbitControlsImpl>(null);const keys=useRef(new Set<string>()),drag=useRef(false),yaw=useRef(0),pitch=useRef(0)
  const appliedHeight=useRef(0),lastTrack=useRef<object|null>(null)
  const ray=useRef(new THREE.Raycaster()),obstacles=useRef<THREE.Object3D[]>([]),desired=useRef(new THREE.Vector3()),direction=useRef(new THREE.Vector3()),side=useRef(new THREE.Vector3())
  useEffect(()=>{
    const item=landmarks.find(l=>l.id===landmark)??landmarks[0]
    const inspection=materialViews.find(view=>view.id===landmark)
    const from=inspection&&mode!=='walk'?inspection.position:mode==='walk'?item.walk:item.position,dest=inspection&&mode!=='walk'?inspection.target:mode==='walk'?item.direction:item.target
    const part=landmark.startsWith('part:')?partById.get(landmark.slice(5)):undefined
    if(part&&mode==='orbit'){
      let object:THREE.Object3D|undefined
      scene.traverse(child=>{if(child.userData.id===part.id&&!(child instanceof THREE.InstancedMesh))object=child})
      let center=new THREE.Vector3(...part.position),distance=1.8
      if(object){const bounds=new THREE.Box3().setFromObject(object);center=bounds.getCenter(center);distance=Math.max(1.2,Math.min(25,bounds.getSize(new THREE.Vector3()).length()*1.35))}
      camera.position.copy(center).add(new THREE.Vector3(-.7,.25,.8).normalize().multiplyScalar(distance));camera.lookAt(center)
      if(orbit.current){orbit.current.target.copy(center);orbit.current.update()}
      useCinema.setState({height:0,track:null,playing:false,pose:null})
      return
    }
    const cinema=useCinema.getState()
    if(mode==='tour'&&!cinema.track)startTrack(guide)
    if(mode==='fixed'&&cinema.pose){camera.position.set(...cinema.pose.position);camera.lookAt(...cinema.pose.target)}
    else camera.position.set(...from);if(!(mode==='fixed'&&cinema.pose))camera.lookAt(...dest);if(camera instanceof THREE.PerspectiveCamera){camera.fov=mode==='walk'?65:cameraConfig.fov;camera.updateProjectionMatrix()}const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');yaw.current=e.y;pitch.current=e.x;desired.current.copy(camera.position)
    if(orbit.current){orbit.current.target.set(...dest);if(mode==='orbit')orbit.current.update()}
    appliedHeight.current=0
  },[camera,mode,landmark,rev,scene])
  useEffect(()=>{
    const dom=gl.domElement
    function down(e:KeyboardEvent){if(['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName??''))return;keys.current.add(e.code);if(mode!=='orbit'&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()}
    function up(e:KeyboardEvent){keys.current.delete(e.code)}
    function start(e:PointerEvent){if((mode==='walk'||mode==='fly'||mode==='fixed')&&e.button===0){if(mode==='fixed'&&useCinema.getState().track){const cam=useCinema.getState(),euler=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');yaw.current=euler.y;pitch.current=euler.x;useCinema.setState({track:null,playing:false,pose:null,focalLength:sampleTrack(cam.track!,cam.time).focalLength})}drag.current=true;dom.setPointerCapture(e.pointerId);dom.style.cursor='grabbing'}}
    function end(e:PointerEvent){if(drag.current&&dom.hasPointerCapture(e.pointerId))dom.releasePointerCapture(e.pointerId);drag.current=false;dom.style.cursor=mode==='orbit'?'grab':'crosshair'}
    function move(e:PointerEvent){if(mode==='orbit'||mode==='tour'||!drag.current)return;yaw.current-=e.movementX*cameraConfig.lookSensitivity;pitch.current=THREE.MathUtils.clamp(pitch.current-e.movementY*cameraConfig.lookSensitivity,-1.42,1.42);camera.rotation.set(pitch.current,yaw.current,0,'YXZ')}
    function clear(){keys.current.clear();drag.current=false}
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);dom.addEventListener('pointerdown',start);dom.addEventListener('pointerup',end);dom.addEventListener('pointercancel',end);dom.addEventListener('pointermove',move);dom.style.cursor=mode==='orbit'?'grab':'crosshair'
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);dom.removeEventListener('pointerdown',start);dom.removeEventListener('pointerup',end);dom.removeEventListener('pointercancel',end);dom.removeEventListener('pointermove',move);clear()}
  },[gl,camera,mode])
  useFrame((_,dt)=>{
    const cinema=useCinema.getState()
    let focal=cinema.focalLength
    if((mode==='tour'||mode==='fixed')&&cinema.track){
      const track=cinema.track
      if(lastTrack.current!==track){lastTrack.current=track}
      const end=track.keys.at(-1)!.time
      const current=cinema.playing?Math.min(end,cinema.time+Math.min(dt,.2)):cinema.time
      if(cinema.playing)useCinema.setState({time:current,playing:current<end})
      const pose=sampleTrack(track,current)
      camera.position.set(...pose.position)
      if(track.walk)camera.position.y=groundHeight(camera.position.x,camera.position.z)+cameraConfig.eyeHeight
      else camera.position.y+=cinema.height
      camera.lookAt(...pose.target)
      focal=pose.focalLength
    }else if(mode==='fixed'&&cinema.pose&&lastTrack.current!==cinema.pose){
      lastTrack.current=cinema.pose;camera.position.set(...cinema.pose.position);camera.lookAt(...cinema.pose.target)
      const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');yaw.current=e.y;pitch.current=e.x;appliedHeight.current=0
    }
    if(camera instanceof THREE.PerspectiveCamera){
      const fov=THREE.MathUtils.radToDeg(2*Math.atan(36/(2*focal*camera.aspect)))
      if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
      if(mode!=='walk'&&!cinema.track){camera.position.y+=cinema.height-appliedHeight.current;appliedHeight.current=cinema.height}
      liveCamera.position=camera.position.toArray();liveCamera.target=camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(5)).toArray()
      liveCamera.fov=camera.fov;liveCamera.aspect=camera.aspect;liveCamera.quaternion=camera.quaternion.toArray()
    }
    if(mode==='orbit'||mode==='fixed'||mode==='tour')return
    const k=keys.current;const v=direction.current;camera.getWorldDirection(v);if(mode==='walk'){v.y=0;v.normalize()}side.current.crossVectors(v,new THREE.Vector3(0,1,0)).normalize()
    const movement=new THREE.Vector3();if(k.has('KeyW')||k.has('ArrowUp'))movement.add(v);if(k.has('KeyS')||k.has('ArrowDown'))movement.sub(v);if(k.has('KeyD')||k.has('ArrowRight'))movement.add(side.current);if(k.has('KeyA')||k.has('ArrowLeft'))movement.sub(side.current)
    if(mode==='fly'){if(k.has('KeyE')||k.has('Space'))movement.y+=1;if(k.has('KeyQ')||k.has('ControlLeft'))movement.y-=1}
    const speed=(mode==='walk'?cameraConfig.walkSpeed:cameraConfig.flySpeed)*(k.has('ShiftLeft')?2:1)
    if(movement.lengthSq()>0)movement.normalize().multiplyScalar(Math.min(dt,.05)*speed)
    if(mode==='walk'){
      const steps=Math.max(1,Math.ceil(movement.length()/.08))
      for(let i=0;i<steps;i++){
        if(walkAllowed(camera.position.x+movement.x/steps,camera.position.z))camera.position.x+=movement.x/steps
        if(walkAllowed(camera.position.x,camera.position.z+movement.z/steps))camera.position.z+=movement.z/steps
      }
      camera.position.y=THREE.MathUtils.lerp(camera.position.y,groundHeight(camera.position.x,camera.position.z)+cameraConfig.eyeHeight,Math.min(1,dt*12))
    }else if(movement.lengthSq()>0){
      const solids=obstacles.current;solids.length=0
      scene.traverse(o=>{if(o instanceof THREE.Mesh&&['walls','roof','doors','timber','stone','carvings'].includes(o.userData.layer))solids.push(o)})
      const distance=movement.length(),heading=movement.clone().normalize()
      ray.current.set(camera.position,heading);ray.current.near=0;ray.current.far=distance+.22
      const hit=ray.current.intersectObjects(solids,false)[0]
      if(hit)movement.multiplyScalar(Math.max(0,Math.min(1,(hit.distance-.22)/distance)))
      camera.position.add(movement);camera.position.y=Math.max(1,camera.position.y)
    }
  })
  return <OrbitControls ref={orbit} enabled={mode==='orbit'} enableDamping dampingFactor={.12} minDistance={1.2} maxDistance={345} minPolarAngle={.05} maxPolarAngle={Math.PI/2-.015} target={landmarks[0].target}/>
}

