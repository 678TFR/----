import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { layers, landmarks } from '../src/config/scene'
import { walkAllowed, groundHeight } from '../src/config/camera'
import { createFinishMaterials } from '../src/model/pbr'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { guide, tracks, sampleTrack, type Track, type Keyframe } from '../src/config/cinema'
import { createWeather, weatherOptions, type Weather, type Quality } from './weather'

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const canvas = byId<HTMLCanvasElement>('scene')
const status = byId('status')
const views = landmarks.filter(v => !['creek', 'bridge', 'valley'].includes(v.id))
const layerOptions = layers.filter(l => l.id !== 'environment')
const spaceNames = Object.fromEntries(views.map(v => [v.id, v.name]))

async function start() {
  let dirty = true
  const invalidate = () => { dirty = true }
  let lastMotion = -Infinity
  const moving = () => {lastMotion=performance.now();invalidate()}
  THREE.DefaultLoadingManager.onLoad = invalidate
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#e9e6dc')
  const camera = new THREE.PerspectiveCamera(48, 1, .08, 300)
  camera.position.set(45, 38, 45)
  const orbit = new OrbitControls(camera, canvas)
  orbit.target.set(0, 2, -24)
  orbit.enableDamping = true
  orbit.maxPolarAngle = Math.PI * .495
  orbit.minDistance = 1
  orbit.maxDistance = 155
  orbit.update()
  orbit.addEventListener('change', moving)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({color: '#e9e6dc', roughness: 1}))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, -.13, -24)
  ground.receiveShadow = true
  scene.add(ground)

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const hall = new THREE.Group()
  scene.add(hall)
  for (const name of ['core', 'M03', 'M04', 'M05']) {
    status.textContent = '正在读取建筑模型…'
    await new Promise(resolve => requestAnimationFrame(resolve))
    const tag = byId('asset-' + name)
    const raw = atob(tag.textContent!.trim())
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    tag.remove()
    const gltf = await loader.parseAsync(bytes.buffer, '')
    hall.add(gltf.scene)
  }
  const finishes = createFinishMaterials(hall, true)
  const atmosphere = createWeather(renderer, scene, [...finishes.values()].flatMap(v=>[v.pbr,v.grey]), ground.material, invalidate)
  await atmosphere.ready
  const meshes = [...finishes.keys()]
  if (meshes.length !== 1056 || meshes.some(mesh => mesh.userData.space === 'ENV' || ['vegetation', 'stone_lions'].includes(mesh.userData.category))) {
    throw new Error('宗祠模型范围检查失败')
  }
  const lodSource=byId('asset-lod')
  const lodData=JSON.parse(lodSource.textContent!) as Record<string,[number,number,string]>
  lodSource.remove()
  const details=new Map<THREE.BufferGeometry,{full:THREE.BufferAttribute;light:THREE.BufferAttribute}>()
  for (const mesh of meshes) {
    const data=lodData[mesh.userData.id]
    const full=mesh.geometry.index
    if (!data || !full) continue
    const [count,stride,encoded]=data
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    const raw=new Uint8Array(count*stride)
    MeshoptDecoder.decodeGltfBuffer(raw,count,stride,bytes,'TRIANGLES','NONE')
    const light=new THREE.BufferAttribute(stride===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer),1)
    details.set(mesh.geometry,{full,light})
  }
  let lightweight=false
  function setLightweight(next:boolean) {
    if(next===lightweight)return
    lightweight=next
    for(const [geometry,indices] of details) geometry.setIndex(next?indices.light:indices.full)
    document.body.dataset.geometry=next?'lightweight':'full'
    renderer.shadowMap.needsUpdate=true
    atmosphere.invalidateProbe()
    invalidate()
  }
  const clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.2)
  const hidden = new Set<string>()
  let grey = false, section = false, walking = false, current = 'overview'
  let activeTrack: Track | undefined, playing = false, trackTime = 0, heightOffset = 0
  let custom: Keyframe[] = []
  let composer: EffectComposer | undefined
  const keys = new Set<string>()
  const euler = new THREE.Euler(0, 0, 0, 'YXZ')
  const ray = new THREE.Raycaster()
  let selected: THREE.Mesh | undefined
  const highlight = new THREE.BoxHelper(new THREE.Mesh(), '#a58b5c')
  highlight.visible = false
  scene.add(highlight)
  // The source registry already identifies groups whose exact geometry can share one draw call.
  const groups = new Map<string,THREE.Mesh[]>()
  for(const mesh of meshes) {
    const key=mesh.userData.instanceGroup
    if(!key)continue
    const group=groups.get(key)??[]
    group.push(mesh)
    groups.set(key,group)
  }
  const instances = new Map<THREE.InstancedMesh,THREE.Mesh[]>()
  const instanced = new Set<THREE.Mesh>()
  hall.updateMatrixWorld(true)
  for(const group of groups.values()) {
    if(group.length<2)continue
    const first=group[0], variant=finishes.get(first)!
    if(group.some(mesh=>finishes.get(mesh)!.pbr!==variant.pbr||mesh.userData.layer!==first.userData.layer))continue
    const instance=new THREE.InstancedMesh(first.geometry,variant.pbr,group.length)
    group.forEach((mesh,i)=>{instance.setMatrixAt(i,mesh.matrixWorld);instanced.add(mesh)})
    instance.computeBoundingSphere()
    instance.castShadow=instance.receiveShadow=true
    instances.set(instance,group)
    hall.add(instance)
  }
  const visibleMeshes = new Set<THREE.Mesh>()

  function updateModel() {
    const updatedMaterials=new Set<THREE.MeshStandardMaterial>()
    visibleMeshes.clear()
    for (const [mesh, variants] of finishes) {
      const {id, layer} = mesh.userData
      const visible=!hidden.has(layer) && !((walking||activeTrack?.walk) && /^M01\.(entry\.leaf|paint)\./.test(id))
      if(visible)visibleMeshes.add(mesh)
      mesh.visible = visible&&!instanced.has(mesh)
      mesh.castShadow = mesh.receiveShadow = true
      const material = grey ? variants.grey : variants.pbr
      mesh.material = material
      if(!updatedMaterials.has(material)){
        updatedMaterials.add(material)
        if(material.clipShadows!==section){
          material.clippingPlanes=section?[clip]:[]
          material.clipShadows=section
          material.needsUpdate=true
        }
      }
    }
    for(const [instance,group] of instances) {
      instance.visible=visibleMeshes.has(group[0])
      instance.material=group[0].material
    }
    if (selected && !visibleMeshes.has(selected)) clearSelection()
    renderer.shadowMap.needsUpdate = true
    atmosphere.setLanternsVisible(!hidden.has('timber'))
    atmosphere.invalidateProbe()
    invalidate()
  }
  function clearSelection() {
    selected = undefined
    highlight.visible = false
    byId('selection').textContent = '点击构件查看编号与所属空间'
    invalidate()
  }
  function syncWalk() {
    byId('walk').classList.toggle('active', walking)
    byId('walk').textContent = walking ? '退出漫游' : '第一人称'
    byId('hint').textContent = walking ? '按住鼠标左键转向 · WASD 移动 · Esc 退出' : '左键旋转 · 右键平移 · 滚轮缩放 · 点击选取'
    orbit.enabled = !walking && !activeTrack
    keys.clear()
    updateModel()
  }
  function go(id: string) {
    stopTrack()
    current = id
    const view = views.find(v => v.id === id) || views[0]
    if (walking) {
      const walk = view.id === 'M06' ? views[3] : view
      camera.position.fromArray(walk.walk)
      camera.lookAt(new THREE.Vector3().fromArray(walk.direction))
      euler.setFromQuaternion(camera.quaternion)
    } else {
      camera.position.fromArray(view.position)
      camera.position.y += heightOffset
      orbit.target.fromArray(view.target)
      orbit.update()
    }
    document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', (button as HTMLElement).dataset.view === id))
    clearSelection()
    moving()
  }
  const weatherSelect = byId<HTMLSelectElement>('weather')
  const dateField = byId<HTMLInputElement>('date')
  const timeField = byId<HTMLInputElement>('time')
  const qualityField = byId<HTMLSelectElement>('quality')
  const gradeField = byId<HTMLInputElement>('grade')
  const evField = byId<HTMLInputElement>('ev')
  const focalField = byId<HTMLInputElement>('focal')
  const heightField = byId<HTMLInputElement>('camera-height')
  const focusField = byId<HTMLInputElement>('focus')
  const apertureField = byId<HTMLInputElement>('aperture')
  const aspectField = byId<HTMLSelectElement>('aspect')
  const trackField = byId<HTMLSelectElement>('track')
  const progressField = byId<HTMLInputElement>('track-progress')
  const cameraTracks = [guide, ...tracks.filter(t=>!['street','lion','village'].includes(t.id)).map(t=>t.id==='aerial'?{...t,name:'高空俯瞰宗祠'}:t)]
  for (const [value, preset] of Object.entries(weatherOptions)) weatherSelect.add(new Option(preset.name,value))
  for (const track of cameraTracks) trackField.add(new Option(track.name,track.id))

  function updateWeather() {
    if (!dateField.value || !timeField.value) return
    const solar = atmosphere.update({weather:weatherSelect.value as Weather,date:dateField.value,time:timeField.value,quality:qualityField.value as Quality,grade:+gradeField.value,ev:+evField.value})
    byId('solar').textContent = '太阳高度 '+solar.altitude.toFixed(1)+'° · 方位 '+solar.azimuth.toFixed(1)+'°'
    byId('grade-value').textContent = (+gradeField.value).toFixed(2)
    byId('ev-value').textContent = (+evField.value).toFixed(1)+' EV'
    resize()
  }
  function selectWeather(weather: Weather) {
    weatherSelect.value = weather
    timeField.value = weatherOptions[weather].time
    updateWeather()
  }
  weatherSelect.onchange = () => selectWeather(weatherSelect.value as Weather)
  for (const field of [dateField,timeField,qualityField,gradeField,evField]) field.onchange = updateWeather
  function setFocal(focal: number) {
    focalField.value = String(Math.round(focal))
    byId('focal-value').textContent = Math.round(focal)+' mm'
    camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(36/(2*focal*camera.aspect)))
    camera.updateProjectionMatrix()
    invalidate()
  }
  focalField.oninput = () => {stopTrack();setFocal(+focalField.value)}
  function setDepthOfField() {
    if (composer) {composer.passes.forEach(pass=>pass.dispose());composer.dispose();composer=undefined}
    const focus = Math.max(0,Math.min(300,+focusField.value))
    if (focus>0) {
      composer = new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene,camera))
      composer.addPass(new BokehPass(scene,camera,{focus,aperture:+apertureField.value,maxblur:.013}))
      composer.addPass(new OutputPass())
    }
    resize()
  }
  focusField.onchange = apertureField.onchange = setDepthOfField
  aspectField.onchange = resize
  heightField.onchange = () => {
    const next = Math.max(-2,Math.min(150,+heightField.value))
    if (!walking) camera.position.y += next-heightOffset
    heightOffset=next
    if(activeTrack) applyTrack()
    else orbit.update()
    invalidate()
  }
  function selectedTrack() {return cameraTracks.find(t=>t.id===trackField.value) || guide}
  function syncTrackControls() {
    byId('track-position').hidden = !activeTrack
    byId<HTMLButtonElement>('pause-track').disabled = !activeTrack
    byId<HTMLButtonElement>('stop-track').disabled = !activeTrack
    byId('pause-track').textContent = playing?'暂停':'继续'
    if (activeTrack) {
      progressField.max=String(activeTrack.keys.at(-1)!.time)
      progressField.value=String(trackTime)
      byId('track-time').textContent=trackTime.toFixed(1)+'s'
    }
  }
  function stopTrack() {
    if(!activeTrack)return
    activeTrack=undefined
    playing=false
    orbit.enabled=!walking
    syncTrackControls()
    updateModel()
    invalidate()
  }
  function applyTrack() {
    if(!activeTrack)return
    const pose=sampleTrack(activeTrack,trackTime)
    camera.position.fromArray(pose.position)
    camera.position.y+=heightOffset
    camera.lookAt(new THREE.Vector3().fromArray(pose.target))
    orbit.target.fromArray(pose.target)
    setFocal(pose.focalLength)
    syncTrackControls()
    if(playing)moving()
  }
  function beginTrack(track:Track,play:boolean) {
    walking=false
    activeTrack=track
    playing=play
    trackTime=0
    syncWalk()
    selectWeather(track.weather)
    applyTrack()
    clearSelection()
  }
  byId('fixed-track').onclick=()=>beginTrack(selectedTrack(),false)
  byId('play-track').onclick=()=>beginTrack(selectedTrack(),true)
  trackField.onchange=()=>beginTrack(selectedTrack(),false)
  byId('stop-track').onclick=stopTrack
  byId('pause-track').onclick=()=>{
    if(!activeTrack)return
    if(trackTime>=activeTrack.keys.at(-1)!.time)trackTime=0
    playing=!playing
    syncTrackControls()
  }
  progressField.oninput=()=>{if(activeTrack){trackTime=+progressField.value;playing=false;applyTrack()}}
  function syncCustom() {
    byId('capture-keyframe').textContent='记录 ('+custom.length+')'
    byId<HTMLButtonElement>('play-custom').disabled=custom.length<2
  }
  function customTrack():Track {
    return {id:'custom',name:'自定义运镜',weather:weatherSelect.value as Weather,walk:false,keys:custom}
  }
  byId('capture-keyframe').onclick=()=>{
    const interval=Math.max(1,+byId<HTMLInputElement>('keyframe-interval').value)
    const position=camera.position.clone()
    position.y-=heightOffset
    const target=walking?camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(5)):orbit.target
    custom.push({time:custom.length?custom.at(-1)!.time+interval:0,position:position.toArray(),target:target.toArray(),focalLength:+focalField.value})
    syncCustom()
  }
  byId('clear-keyframes').onclick=()=>{custom=[];syncCustom()}
  byId('play-custom').onclick=()=>{if(custom.length>1)beginTrack(customTrack(),true)}
  byId('export-track').onclick=()=>download(new Blob([JSON.stringify(custom.length?customTrack():activeTrack??selectedTrack(),null,2)],{type:'application/json'}),'胡氏宗祠-摄影轨迹.json')
  function download(blob:Blob,name:string){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download=name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  for (const view of views) {
    const button = document.createElement('button')
    button.dataset.view = view.id
    button.append(document.createTextNode(view.name))
    const sub = document.createElement('small')
    sub.textContent = view.id === 'overview' ? '宗祠全貌' : view.subtitle
    button.append(sub)
    button.onclick = () => go(view.id)
    byId('views').append(button)
  }
  for (const layer of layerOptions) {
    const label = document.createElement('label')
    const field = document.createElement('input')
    field.type = 'checkbox'
    field.checked = true
    field.dataset.layer = layer.id
    field.onchange = () => {
      if (field.checked) hidden.delete(layer.id)
      else hidden.add(layer.id)
      updateModel()
    }
    label.append(field, document.createTextNode(layer.label))
    byId('layers').append(label)
  }
  byId('section').onclick = () => {
    section = !section
    byId('section').classList.toggle('active', section)
    byId('section-panel').hidden = !section
    updateModel()
  }
  const slider = byId<HTMLInputElement>('section-slider')
  slider.oninput = () => { clip.constant = Number(slider.value); byId('section-value').textContent = slider.value + ' m'; renderer.shadowMap.needsUpdate = true; atmosphere.invalidateProbe(); invalidate() }
  byId('grey').onclick = () => { grey = !grey; byId('grey').classList.toggle('active', grey); updateModel() }
  byId('walk').onclick = () => { walking = !walking; syncWalk(); go(current) }
  byId('top').onclick = () => {
    stopTrack()
    walking = false
    syncWalk()
    camera.position.set(0, 73, -23.9)
    orbit.target.set(0, 0, -24)
    orbit.update()
  }
  byId('reset').onclick = () => {
    walking = section = grey = false
    hidden.clear()
    document.querySelectorAll<HTMLInputElement>('[data-layer]').forEach(field => {field.checked = true})
    byId('grey').classList.remove('active')
    byId('section').classList.remove('active')
    byId('section-panel').hidden = true
    slider.value = '1.2'; clip.constant = 1.2; byId('section-value').textContent = '1.2 m'
    heightOffset=0;heightField.value='0'
    focalField.value='27';evField.value=gradeField.value=focusField.value=aspectField.value='0'
    apertureField.value='.00018';dateField.value='2026-09-15';qualityField.value='low'
    setDepthOfField()
    selectWeather('clear')
    syncWalk()
    go('overview')
  }
  byId('fullscreen').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  byId('screenshot').onclick = () => {
    renderScene(true)
    canvas.toBlob(blob => {
      if (!blob) return
      download(blob,'胡氏宗祠-'+weatherSelect.value+'.png')
    })
  }
  let down: {x: number, y: number} | undefined
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return
    down = {x: event.clientX, y: event.clientY}
    if (walking) canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', event => {
    if (!walking || !down || !(event.buttons & 1)) return
    euler.y -= event.movementX * .004
    euler.x = THREE.MathUtils.clamp(euler.x - event.movementY * .004, -1.44, 1.44)
    camera.quaternion.setFromEuler(euler)
    moving()
  })
  canvas.addEventListener('pointerup', event => {
    if (event.button !== 0 || !down) return
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y)
    down = undefined
    if (moved > 5) return
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2((event.clientX-r.left)/r.width*2-1, 1-(event.clientY-r.top)/r.height*2), camera)
    const hit = ray.intersectObjects([...visibleMeshes], false).find(h => !section || clip.distanceToPoint(h.point) >= 0)
    if (!hit) { clearSelection(); return }
    selected = hit.object as THREE.Mesh
    highlight.setFromObject(selected)
    highlight.visible = true
    invalidate()
    const {id, space, layer} = selected.userData
    byId('selection').textContent = (spaceNames[space] || space) + ' · ' + (layerOptions.find(l => l.id === layer)?.label || layer) + ' | ' + id
  })
  canvas.addEventListener('pointercancel', () => {down = undefined})
  window.addEventListener('keydown', event => {
    if (!walking) return
    if (event.code === 'Escape') { walking = false; syncWalk(); go(current); return }
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) {
      event.preventDefault()
      keys.add(event.code)
    }
  })
  window.addEventListener('keyup', event => keys.delete(event.code))
  window.addEventListener('blur', () => keys.clear())
  function resize() {
    const framing=+aspectField.value
    document.body.style.background=framing?'#181815':'#e9e6dc'
    const width=framing?Math.min(window.innerWidth,window.innerHeight*framing):window.innerWidth
    const height=framing?Math.min(window.innerHeight,window.innerWidth/framing):window.innerHeight
    canvas.style.width=width+'px'
    canvas.style.height=height+'px'
    canvas.style.left=(window.innerWidth-width)/2+'px'
    canvas.style.top=(window.innerHeight-height)/2+'px'
    canvas.style.right='auto'
    canvas.style.bottom='auto'
    renderer.setSize(width, height, false)
    camera.aspect = width / Math.max(height, 1)
    setFocal(+focalField.value)
    composer?.setPixelRatio(renderer.getPixelRatio())
    composer?.setSize(width,height)
    invalidate()
  }
  function renderScene(force=false) {
    const recent=performance.now()-lastMotion<220
    atmosphere.prepare(camera,force||!recent)
    if(composer&&(!recent||force||['high','film'].includes(qualityField.value)))composer.render()
    else renderer.render(scene,camera)
  }
  window.addEventListener('resize',resize)
  selectWeather('clear')
  go('overview')
  updateModel()
  byId('loading').hidden = true
  status.textContent = meshes.length.toLocaleString() + ' 个构件'
  document.body.dataset.ready = 'true'
  document.body.dataset.fullTriangles=String(meshes.reduce((sum,mesh)=>sum+(mesh.geometry.index?.count??0)/3,0))
  document.body.dataset.instanced=String(instanced.size)
  setLightweight(true)
  let last = performance.now()
  function render(now: number) {
    const elapsed = (now - last)/1000
    const dt = Math.min(.05, elapsed)
    last = now
    if (activeTrack) {
      if (playing) {
        trackTime=Math.min(activeTrack.keys.at(-1)!.time,trackTime+Math.min(elapsed,.2))
        playing=trackTime<activeTrack.keys.at(-1)!.time
        applyTrack()
      }
    } else if (walking) {
      const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'))
      const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))
      if (forward || right) {
        moving()
        const move = new THREE.Vector3(-Math.sin(euler.y)*forward + Math.cos(euler.y)*right, 0, -Math.cos(euler.y)*forward - Math.sin(euler.y)*right)
        move.normalize().multiplyScalar(dt*3.2)
        const p = camera.position
        const valid = (x: number,z: number) => z <= 6.5 && walkAllowed(x,z)
        if (valid(p.x+move.x,p.z)) p.x += move.x
        if (valid(p.x,p.z+move.z)) p.z += move.z
        p.y = groundHeight(p.x,p.z) + 1.65
      }
    } else orbit.update()
    const recent=now-lastMotion<220
    const near=Math.abs(camera.position.x)<26&&camera.position.z<24&&camera.position.z> -65&&camera.position.y<24
    const quality=qualityField.value
    setLightweight(quality==='low'||(quality==='realtime'&&(recent||!near)))
    if(atmosphere.tick(now))invalidate()
    if(recent!==wasMoving){wasMoving=recent;invalidate()}
    if (dirty) {
      dirty = false
      renderScene()
    }
    requestAnimationFrame(render)
  }
  let wasMoving=true
  requestAnimationFrame(render)
}

start().catch(error => {
  console.error(error)
  byId('loading').hidden = false
  byId('loading').textContent = '模型加载失败：' + error.message
  status.textContent = '加载失败'
})
