import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {type Vec3} from '../config/scene'
import {liveCamera,useCinema} from '../config/cinema'
import {useSceneStore} from '../store'
const photos=[
 ['正门与墙体','exterior/W06.jpg','M01'],['仪门','interior/W12.jpg','M01'],['厅堂','interior/W07.jpg','M03'],['天井','interior/W08.jpg','M02'],['木雕','carvings/C02.jpg','mat-carving'],['屋架与梁枋','interior/W09.jpg','mat-timber'],['周边','surroundings/U03.png','creek']
]
const sources=import.meta.glob(['../../references/exterior/W06.jpg','../../references/interior/W{07,08,09,12}.jpg','../../references/carvings/C02.jpg','../../references/surroundings/U03.png'],{eager:true,query:'?url',import:'default'}) as Record<string,string>
export function ReferenceCompare({onClose}:{onClose:()=>void}){
 const [photo,setPhoto]=useState(0),[url,setUrl]=useState(''),[error,setError]=useState(''),[yaw,setYaw]=useState(0)
 const [position,setPosition]=useState<Vec3>([0,3.2,-24.5])
 const host=useRef<HTMLDivElement>(null),yawRef=useRef(0)
 yawRef.current=yaw
 useEffect(()=>{
   if(!url||!host.current)return
   const el=host.current,renderer=new T.WebGLRenderer({antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.1,20)
   renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));el.appendChild(renderer.domElement)
   const texture=new T.TextureLoader().load(url,tex=>{
     const image=tex.image as HTMLImageElement
     if(Math.abs(image.width/image.height-2)>.03)setError('图像不是标准 2:1 等距柱状全景，请核对原始文件。')
   },undefined,()=>setError('图片读取失败'))
   texture.colorSpace=T.SRGBColorSpace
   texture.mapping=T.EquirectangularReflectionMapping
   scene.background=texture
   let raf=0
   function draw(){
     const w=el.clientWidth,h=el.clientHeight
     if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h)
     camera.aspect=w/Math.max(1,h)
     camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(liveCamera.fov/2))*liveCamera.aspect/camera.aspect))
     camera.quaternion.fromArray(liveCamera.quaternion)
     camera.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),T.MathUtils.degToRad(yawRef.current)))
     camera.updateProjectionMatrix();renderer.render(scene,camera);raf=requestAnimationFrame(draw)
   }
   draw()
   return ()=>{cancelAnimationFrame(raf);texture.dispose();renderer.dispose();renderer.domElement.remove()}
 },[url])
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 function align(){
   const state=useSceneStore.getState()
   const dir=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion().fromArray(liveCamera.quaternion))
   useCinema.setState({track:null,playing:false,height:0,pose:{time:0,position,target:new T.Vector3(...position).add(dir.multiplyScalar(5)).toArray(),focalLength:useCinema.getState().focalLength}})
   state.setMode('fixed')
 }
 return <aside className="reference-compare"><div className="panel-title"><strong>实景对照</strong><button onClick={onClose}>关闭 ×</button></div>
   <p>已缓存照片仅用于近似视角对照。全景需取得许可并标定机位、朝向后使用。</p>
   <select aria-label="对照照片" className="material-select" value={photo} onChange={e=>{
     const i=+e.target.value;setPhoto(i);useSceneStore.getState().setMode('orbit');useSceneStore.getState().go(photos[i][2])
   }}>{photos.map((p,i)=><option key={p[0]} value={i}>{p[0]}</option>)}</select>
   {!url&&<img className="reference-image" src={sources['../../references/'+photos[photo][1]]} alt={photos[photo][0]}/>}
   <p><a href="https://www.360cities.net/image/china-longchuan781-anhui-province" target="_blank" rel="noreferrer">真实球形全景网页 · Dxinwei（需授权）</a></p>
   <label>导入获许可的 2:1 全景<input aria-label="导入全景" type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setError('');setUrl(URL.createObjectURL(f))}}}/></label>
   {url&&<><div className="panorama" ref={host}/><small>{error||'全景与三维同步视向、横向视场。以下位置需实测配准。'}</small>
     <div className="reference-coordinates">{position.map((v,i)=><label key={i}>{['东 X','高 Y','北 −Z'][i]}<input type="number" step=".1" value={v} onChange={e=>setPosition(p=>p.map((v,j)=>i===j?+e.target.value:v) as Vec3)}/></label>)}</div>
     <label>全景朝向校准 {yaw}°<input type="range" min="-180" max="180" value={yaw} onChange={e=>setYaw(+e.target.value)}/></label>
     <button className="outline-btn" onClick={align}>定位三维相机至标定坐标</button><button className="outline-btn" onClick={()=>setUrl('')}>移除本地全景</button>
   </>}
 </aside>
}
