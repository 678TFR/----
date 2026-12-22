import * as T from 'three'
import {useMemo,useEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import edges from '../../data/rendering/drips.json'
import {surfaceHeight} from '../model/atmosphere'

export function Rain({quality}:{quality:boolean}){
  const count=quality?5200:2100
  const field=useMemo(()=>{
    let seed=71
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
    const drops=Array.from({length:count},(_,i)=>{
      const drip=i<count*.14&&edges.length>0
      const e=drip?edges[Math.floor(rand()*edges.length)]:null
      const x=e?e[0]:-39+rand()*78,z=e?e[2]:-65+rand()*94
      const bottom=surfaceHeight(x,z)+.035,top=e?e[1]:Math.max(22,bottom+5)
      return {x,z,bottom,span:Math.max(.01,top-bottom),phase:rand(),speed:drip?4:8+rand()*2}
    })
    const geometry=new T.BufferGeometry()
    const pos=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position',pos)
    return {drops,geometry,pos}
  },[count])
  useEffect(()=>()=>field.geometry.dispose(),[field])
  useFrame(({clock})=>{
    const t=clock.elapsedTime
    field.drops.forEach((d,i)=>{
      const h=d.span*(1-T.MathUtils.euclideanModulo(d.phase+t*d.speed/d.span,1))
      field.pos.setXYZ(i*2,d.x,d.bottom+h,d.z)
      field.pos.setXYZ(i*2+1,d.x,d.bottom+Math.max(0,h-.17),d.z)
    })
    field.pos.needsUpdate=true
  })
  return <lineSegments geometry={field.geometry} frustumCulled={false} raycast={()=>null}><lineBasicMaterial color="#b4c4ca" transparent opacity={.36} depthWrite={false}/></lineSegments>
}