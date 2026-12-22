import {presets,useAtmosphere,type Weather,type Quality} from '../config/weather'
import {solarPosition} from '../config/lighting'
export function WeatherControls(){
  const s=useAtmosphere(),set=useAtmosphere.setState
  const sun=solarPosition(s.date,s.time)
  return <details className="weather-controls" open><summary>天气与采光</summary>
    <label>天气<select aria-label="天气" value={s.weather} onChange={e=>s.setWeather(e.target.value as Weather)}>{Object.entries(presets).map(([id,v])=><option key={id} value={id}>{v.name}</option>)}</select></label>
    <label>北京时间<input type="date" value={s.date} onChange={e=>{if(e.target.value&&e.target.validity.valid)set({date:e.target.value})}}/></label>
    <label>时刻<input type="time" value={s.time} onChange={e=>{if(e.target.value)set({time:e.target.value})}}/></label>
    <small>太阳高度 {sun.altitude.toFixed(1)}° · 方位 {sun.azimuth.toFixed(1)}°</small>
    <label>渲染<select aria-label="渲染" value={s.quality} onChange={e=>set({quality:e.target.value as Quality})}><option value="low">低画质</option><option value="realtime">中画质</option><option value="high">高画质</option><option value="film">电影预览 · Cycles</option></select></label>
    <label>冷暖<input aria-label="冷暖" type="range" min="-1" max="1" step=".05" value={s.grade} onChange={e=>set({grade:+e.target.value})}/></label>
    <label>对焦距离（米）<input aria-label="对焦距离" type="number" min="0" max="300" step=".1" value={s.focus} onChange={e=>set({focus:Math.max(0,Math.min(300,+e.target.value))})}/></label>
    {s.quality==='film'&&<><button className="outline-btn" onClick={()=>window.dispatchEvent(new Event('longchuan:film'))}>导出 Cycles 镜头</button><small>导出的 JSON 可用项目内 blender/weather_film.py 打开为 Cycles 场景。</small></>}
  </details>
}