import * as T from 'three'
import { presets, type Weather, type Quality } from '../src/config/weather'
import { solarPosition } from '../src/config/lighting'
import { makeSky } from '../src/model/sky'
import { air, applyAtmosphere, exposureReady, surfaceHeight } from '../src/model/atmosphere'
import { setFinishFiltering } from '../src/model/pbr'
import edges from '../data/rendering/standalone/drips.json'

export const weatherOptions = presets
export type { Weather, Quality }

export function createWeather(renderer: T.WebGLRenderer, scene: T.Scene, materials: Iterable<T.MeshStandardMaterial>, ground: T.MeshStandardMaterial, invalidate: () => void) {
  const hemisphere = new T.HemisphereLight('#fff8e9', '#8a7968', 1)
  const sun = new T.DirectionalLight('#fff3e0', 3)
  sun.target.position.set(0, 2, -22)
  sun.castShadow = true
  sun.shadow.camera.left = sun.shadow.camera.bottom = -44
  sun.shadow.camera.right = sun.shadow.camera.top = 44
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 185
  sun.shadow.bias = -.00012
  sun.shadow.normalBias = .018
  scene.add(hemisphere, sun, sun.target)
  const lanterns = [0,-4,4,-7.35,7.35].map(x => {
    const light = new T.PointLight('#ffe3cb', 1.9, 6, 2)
    light.position.set(x,3.93,.42)
    scene.add(light)
    return light
  })
  const courtyards = [-14.8,-41.4].map(z => {
    const light = new T.PointLight('#fff', 0, 22, 2)
    light.position.set(0,4.8,z)
    scene.add(light)
    return light
  })
  for (const material of new Set(materials)) applyAtmosphere(material)

  let weather: Weather = 'clear', date = '2026-09-15', time = presets.clear.time as string
  let quality: Quality = 'low', grade = 0, ev = 0, day = 1
  let lanternLayer=true
  let lastRainFrame=-Infinity
  let sky: T.DataTexture | undefined
  let probe: T.CubeCamera | undefined
  let probeDirty = true
  let solar = solarPosition(date,time)
  let rain: T.LineSegments | undefined
  let drops: {x:number;z:number;bottom:number;span:number;phase:number;speed:number}[] = []
  let rainPositions: T.BufferAttribute | undefined
  let rainStart = performance.now()

  function makeRain(high: boolean) {
    if (rain) {scene.remove(rain); rain.geometry.dispose(); (rain.material as T.Material).dispose()}
    const count = high ? 5200 : quality==='low'?1000:2100
    let seed = 71
    const rand = () => {seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
    drops = Array.from({length:count}, (_,i) => {
      const e = i<count*.14 && edges.length ? edges[Math.floor(rand()*edges.length)] : null
      const x = e ? e[0] : -22+rand()*44
      const z = e ? e[2] : -58+rand()*68
      const bottom = Math.max(-.1,surfaceHeight(x,z))+.035
      const top = e ? e[1] : Math.max(24,bottom+5)
      return {x,z,bottom,span:Math.max(.01,top-bottom),phase:rand(),speed:e?4:8+rand()*2}
    })
    const geometry = new T.BufferGeometry()
    rainPositions = new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position',rainPositions)
    rain = new T.LineSegments(geometry,new T.LineBasicMaterial({color:'#b4c4ca',transparent:true,opacity:.46,depthWrite:false}))
    rain.frustumCulled = false
    scene.add(rain)
    rainStart = performance.now()
  }
  function apply() {
    const p = presets[weather]
    const high = quality === 'high' || quality === 'film', low = quality === 'low'
    solar = solarPosition(date,time)
    day = T.MathUtils.smoothstep(solar.altitude,-6,5)
    const night = solar.altitude < 0
    const direction = new T.Vector3(...solar.direction)
    const actual = night ? new T.Vector3(-.48,.66,-.58).normalize() : direction
    const diffuse = (weather==='night'&&!night?.85:p.diffuse)*day+.23*(1-day)
    sun.position.copy(actual).multiplyScalar(96).add(sun.target.position)
    sun.intensity = night ? .38*(1-day) : p.sun*T.MathUtils.smoothstep(solar.altitude,-1,8)
    sun.color.set(night ? '#c6d8f3' : p.light)
    hemisphere.color.set(night?'#bccbde':p.horizon)
    hemisphere.intensity = diffuse*.82
    lanterns.forEach(light => {light.intensity=night?1.9*(1-day):0;light.visible=night&&lanternLayer})
    courtyards.forEach((light,i) => {light.color.set(p.horizon);light.intensity=diffuse*(i?34:68)})
    const nextSky = makeSky(weather,direction,day,high)
    scene.background = nextSky
    scene.environment = nextSky
    scene.environmentIntensity = diffuse*.72
    sky?.dispose()
    sky = nextSky
    if (high && p.wet > .4) {
      if (!probe) probe = new T.CubeCamera(.12,300,new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}))
      probeDirty = true
    } else if (probe) {
      probe.renderTarget.dispose()
      probe=undefined
    }
    scene.fog = new T.FogExp2(new T.Color(p.horizon).lerp(new T.Color('#1f2c40'),1-day),p.fog)
    ground.color.set('#e9e6dc').multiplyScalar(1-p.wet*.22)
    ground.roughness=1-p.wet*.26
    renderer.toneMappingExposure = (1+.95*(1-day))*Math.pow(2,ev)
    const shadowSize = high?4096:low?512:2048
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.mapSize.set(shadowSize,shadowSize)
    }
    renderer.shadowMap.needsUpdate = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,high?1.5:low?.65:1))
    setFinishFiltering(Math.min(renderer.capabilities.getMaxAnisotropy(),high?16:low?2:4))
    air.wetness.value = p.wet
    air.rainRate.value = p.rain
    air.scatter.value = night||low?0:p.dust
    air.lanternPower.value = night?1-day:0
    air.sampleCount.value = high?16:low?3:6
    air.grade.value = grade
    air.sunMatrix.value = sun.shadow.matrix
    if (p.rain) makeRain(high)
    else if (rain) rain.visible = false
    invalidate()
    return solar
  }
  function tick(now: number) {
    if (!presets[weather].rain || !rainPositions || !rain) return false
    if(quality==='low'&&now-lastRainFrame<1000/30)return false
    lastRainFrame=now
    const t = (now-rainStart)/1000
    air.airTime.value=t
    rain.visible=true
    drops.forEach((d,i) => {
      const h=d.span*(1-T.MathUtils.euclideanModulo(d.phase+t*d.speed/d.span,1))
      rainPositions!.setXYZ(i*2,d.x,d.bottom+h,d.z)
      rainPositions!.setXYZ(i*2+1,d.x,d.bottom+Math.max(0,h-.17),d.z)
    })
    rainPositions.needsUpdate=true
    return true
  }
  return {
    ready: exposureReady,
    update: (options: {weather:Weather;date:string;time:string;quality:Quality;grade:number;ev:number}) => {
      const unchanged=!!sky&&options.weather===weather&&options.date===date&&options.time===time&&options.quality===quality;
      ({weather,date,time,quality,grade,ev}=options)
      if(unchanged){
        air.grade.value=grade
        renderer.toneMappingExposure=(1+.95*(1-day))*Math.pow(2,ev)
        invalidate()
        return solar
      }
      return apply()
    },
    tick,
    invalidateProbe:()=>{probeDirty=true},
    prepare:(camera:T.Camera,settled:boolean)=>{
      if(!settled||!probe||!(probeDirty||probe.position.distanceToSquared(camera.position)>100))return
      scene.environment=sky??null
      probe.position.copy(camera.position)
      probe.update(renderer,scene)
      scene.environment=probe.renderTarget.texture
      probeDirty=false
    },
    setLanternsVisible: (visible:boolean) => {lanternLayer=visible;lanterns.forEach(light=>{light.visible=visible&&solar.altitude<0})}
  }
}
