import {useState} from 'react'
import {guide,liveCamera,startTrack,tracks,useCinema,type Track,type Keyframe} from '../config/cinema'
import {useAtmosphere} from '../config/weather'
import {useSceneStore} from '../store'

export function CinemaControls(){
 const s=useCinema(),set=useCinema.setState,scene=useSceneStore()
 const [selected,choose]=useState('street')
 const [interval,setInterval]=useState(6)
 const selectTrack=selected==='guide'?guide:tracks.find(t=>t.id===selected)??tracks[0]
 function play(track:Track,playing:boolean){
   useAtmosphere.getState().setWeather(track.weather)
   scene.setMode(playing?'tour':'fixed');startTrack(track,playing)
 }
 function capture(){
   const frame:Keyframe={time:s.custom.length?s.custom.at(-1)!.time+interval:0,position:[...liveCamera.position],target:[...liveCamera.target],focalLength:s.focalLength}
   set({custom:[...s.custom,frame]})
 }
 function exportTrack(){
   const data=s.custom.length?{id:'custom',name:'自定义运镜',weather:useAtmosphere.getState().weather,walk:false,keys:s.custom}:s.track??selectTrack
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   const link=document.createElement('a');link.href=url;link.download='longchuan-camera-track.json';link.click();window.setTimeout(()=>URL.revokeObjectURL(url),3000)
 }
 return <details className="weather-controls cinema-controls" open><summary>电影摄影与运镜</summary>
   <label>等效焦距 {s.focalLength} mm<input aria-label="等效焦距" type="range" min="24" max="200" step="1" value={s.focalLength} onChange={e=>{set({focalLength:+e.target.value,track:null,playing:false});if(scene.mode==='tour'){set({pose:{time:0,position:[...liveCamera.position],target:[...liveCamera.target],focalLength:+e.target.value}});scene.setMode('fixed')}}}/></label>
   <label>高度偏移（米）<input aria-label="摄影机高度" type="number" min="-2" max="150" step=".1" value={s.height} onChange={e=>set({height:+e.target.value})}/></label>
   <label>曝光 {s.ev.toFixed(1)} EV<input aria-label="曝光" type="range" min="-3" max="3" step=".1" value={s.ev} onChange={e=>set({ev:+e.target.value})}/></label>
   <label>景深强度<input aria-label="景深强度" type="range" min=".00005" max=".001" step=".00005" value={s.aperture} onChange={e=>set({aperture:+e.target.value})}/></label>
   <label>画幅<select aria-label="画幅" value={s.aspect} onChange={e=>set({aspect:+e.target.value})}><option value="0">随窗口</option><option value={16/9}>16:9</option><option value={2.39}>2.39:1</option><option value={4/3}>4:3</option><option value={1}>1:1</option></select></label>
   <label>预设镜头<select aria-label="预设镜头" value={selected} onChange={e=>{choose(e.target.value);const track=e.target.value==='guide'?guide:tracks.find(t=>t.id===e.target.value)!;play(track,false)}}>{[guide,...tracks].map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <div className="material-mode"><button onClick={()=>play(selectTrack,false)}>固定机位</button><button onClick={()=>play(selectTrack,true)}>播放运镜</button></div>
   {s.track&&<><label>时间 {s.time.toFixed(1)}s<input aria-label="运镜时间" type="range" min="0" max={s.track.keys.at(-1)!.time||1} step=".05" value={s.time} onChange={e=>set({time:+e.target.value,playing:false})}/></label><button className="outline-btn" onClick={()=>set({playing:!s.playing,time:s.time>=s.track!.keys.at(-1)!.time?0:s.time})}>{s.playing?'暂停':'继续'}</button></>}
   <label>关键帧间隔（秒）<input type="number" min="1" max="60" value={interval} onChange={e=>setInterval(Math.max(1,+e.target.value))}/></label>
   <div className="material-mode"><button onClick={capture}>记录关键帧 ({s.custom.length})</button><button onClick={()=>set({custom:[]})}>清空</button></div>
   <button className="outline-btn" disabled={s.custom.length<2} onClick={()=>play({id:'custom',name:'自定义运镜',weather:useAtmosphere.getState().weather,walk:false,keys:s.custom},true)}>播放自定义轨迹</button>
   <button className="outline-btn" onClick={exportTrack}>导出关键帧 JSON</button>
 </details>
}
