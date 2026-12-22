import { useState } from 'react'
import {CinemaControls} from './components/CinemaControls'
import {ReferenceCompare} from './components/ReferenceCompare'
import {useCinema,guide,startTrack,liveCamera} from './config/cinema'
import { WeatherControls } from './components/WeatherControls'
import { Scene } from './components/Scene'
import { layers,landmarks,materialViews } from './config/scene'
import { allParts,partById,partNote } from './model/detail'
import { useSceneStore,type CameraMode } from './store'

const modes:{id:CameraMode;label:string;icon:string;tip:string}[]=[
  {id:'orbit',label:'外部观察',icon:'◉',tip:'拖动旋转 · 滚轮缩放 · 右键平移'},
  {id:'fly',label:'自由航拍',icon:'✧',tip:'W A S D 移动 · Q / E 升降 · 拖动转向'},
  {id:'walk',label:'第一人称',icon:'↟',tip:'W A S D / 方向键行走 · 拖动转向 · Shift 加速'},
  {id:'fixed',label:'固定摄影',icon:'▣',tip:'固定相机位置 · 拖动改变视向'},
  {id:'tour',label:'自动导览',icon:'▷',tip:'中轴自动运镜 · 右侧可暂停和定位'}
]
const spaceNames:Record<string,string>={M01:'门楼 · 仪门',M02:'前天井',M03:'享堂 · 正厅',M04:'后天井',M05:'寝楼',M06:'特祭祠（占位）',E01:'东廊庑',W01:'西廊庑',E02:'东厢房（轮廓推定）',W02:'西厢房（轮廓推定）',ENV:'周边环境'}

export function App(){
  const state=useSceneStore();const aspect=useCinema(s=>s.aspect);const [compare,setCompare]=useState(false);const [panel,setPanel]=useState(()=>window.innerWidth>=720);const [showLandmarks,setShowLandmarks]=useState(()=>window.innerWidth>=720);const [help,setHelp]=useState(false)
  const inspection=materialViews.find(v=>v.id===state.landmark);const landmark=landmarks.find(v=>v.id===state.landmark)??landmarks[0];const mode=modes.find(m=>m.id===state.mode)??modes[0]
  const note=state.selected?partNote(state.selected):undefined
  const chosen=state.selected?partById.get(state.selected):undefined
  return <main className={`app ${state.mode==='walk'?'interior-mode':''}`}>
    <div className="viewport" style={aspect?{width:`min(100vw, calc(100vh * ${aspect}))`,height:`min(100vh, calc(100vw / ${aspect}))`,inset:"50% auto auto 50%",transform:"translate(-50%,-50%)"}:undefined}><Scene/></div>
    <header className="topbar">
      <div className="brand"><div className="seal" aria-hidden="true">龙<br/>川</div><div><h1>龙川<span>·</span>宗祠纪</h1><p>LONGCHUAN ANCESTRAL HALL</p></div></div>
      <div className="project-header"><i/> 安徽 · 绩溪 · 龙川村 <span> / </span> 龙川水街</div>
      <div className="header-actions"><button className="text-button" onClick={()=>setCompare(v=>!v)}>实景对照</button><button className="guide-toggle" onClick={()=>setShowLandmarks(!showLandmarks)} aria-label={showLandmarks?'隐藏地标导览':'显示地标导览'} title="地标导览">⌖</button><button onClick={()=>window.dispatchEvent(new Event('longchuan:capture'))} className="text-button capture-btn" title="保存当前三维画面">保存视图</button><button onClick={()=>setHelp(!help)} className="text-button help-btn" aria-expanded={help}>操作指南 <span>?</span></button><button className="panel-toggle" onClick={()=>setPanel(!panel)} aria-label={panel?'隐藏场景设置':'显示场景设置'} title="场景设置">☷</button></div>
    </header>
    {showLandmarks&&<aside className="landmark-panel">
      <div className="panel-title"><span className="eyebrow">空间导览</span><span className="small-index">由南向北</span></div>
      <div className="route-line" aria-hidden="true"/>
      <nav aria-label="地标快速定位">
        {landmarks.map((l,i)=><button key={l.id} className={`landmark ${state.landmark===l.id?'active':''} ${l.id==='M06'?'annex':''}`} onClick={()=>state.go(l.id)} aria-current={state.landmark===l.id?'location':undefined}><span className="landmark-dot">{i===0?'✳':i===6?'＋':String(i).padStart(2,'0')}</span><span><strong>{l.name}</strong><small>{l.subtitle}</small></span><span className="arrow">›</span></button>)}
      </nav>
      <div className="landmark-foot"><span className="marker-green"/> {landmark.status}</div>
    </aside>}
    <div className={`view-label ${showLandmarks?'':'without-guide'}`}><div className="view-kicker"><span className="small-rule"/> 摄影漫游 <span className="version">V0.9</span></div><h2>{inspection?.name??landmark.name}</h2><p>{inspection?.subtitle??landmark.subtitle}</p></div>
    <div className="compass" title="场景采用北为 -Z、南为入口"><span>北</span><div className="compass-needle">▲</div><small>中轴参照</small></div>
    {panel&&<aside className="settings-panel"><div className="panel-title"><span className="eyebrow">场景构件</span><button onClick={()=>setPanel(false)} aria-label="关闭场景控制" className="close">×</button></div>
            <CinemaControls/><WeatherControls/><div className="section-title">材质检查 <span>PBR</span></div>
      <div className="material-mode" role="group" aria-label="材质检查模式"><button onClick={()=>state.setMaterialMode('pbr')} aria-pressed={state.materialMode==='pbr'}>真实材质</button><button onClick={()=>state.setMaterialMode('grey')} aria-pressed={state.materialMode==='grey'}>灰模</button></div>
      <select className="material-select" aria-label="材质特写" value={inspection?.id??''} onChange={e=>{if(e.target.value){state.setMode('orbit');state.go(e.target.value)}}}><option value="">选择材质特写</option>{materialViews.map(view=><option key={view.id} value={view.id}>{view.name}</option>)}</select>
      <div className="section-title">独立空间</div><select className="material-select" aria-label="独立厅堂" value={state.space} onChange={e=>state.setSpace(e.target.value)}><option value="all">全部空间</option>{Object.entries(spaceNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
      <div className="section-title">图层 <span>可独立隐藏</span></div>
      <div className="layer-list">{layers.map(l=><button key={l.id} className="layer" onClick={()=>state.toggle(l.id)} aria-pressed={state.visible[l.id]}><span className={`layer-check ${state.visible[l.id]?'checked':''}`}>{state.visible[l.id]?'✓':''}</span><span>{l.label}</span><small>{l.detail}</small></button>)}</div>
      <div className="separator"/><div className="section-title">建筑剖切 <span>沿南北轴</span></div>
      <button className="toggle-row" onClick={state.toggleSection} aria-pressed={state.section}><span>剖切观察</span><span className={`switch ${state.section?'on':''}`}><i/></span></button>
      {state.section&&<div className="range-wrap"><label htmlFor="cut">东西剖切位置 <span>{state.sectionPosition.toFixed(1)} m</span></label><input id="cut" type="range" min="-11" max="16" step=".2" value={state.sectionPosition} onChange={e=>state.setSection(Number(e.target.value))}/></div>}
      <button className="outline-btn roof-btn" onClick={()=>state.toggle('roof')}>{state.visible.roof?'隐藏屋顶':'显示屋顶'} <span>{state.visible.roof?'◒':'◉'}</span></button>
      <div className="separator"/><div className="model-note"><small>模型精度</small><strong>摄影漫游研究版</strong><p>民居轮廓、桥型、树位及室内分间为推定。</p></div>
    </aside>}
    {chosen&&<div className="selection-card"><button className="close" onClick={()=>state.select(null)} aria-label="关闭对象信息">×</button><small>{note?.title??"选定构件"}</small><strong>{spaceNames[chosen.space]??chosen.space} · {layers.find(l=>l.id===chosen.layer)?.label}</strong>{note&&<><p>{note.detail}</p><a href={note.url} target="_blank" rel="noreferrer">{note.reference} ↗</a></>}<button className="outline-btn" onClick={()=>state.inspect(chosen.id)}>近距离查看</button><code>{chosen.id}</code><p>坐标 {chosen.position.map(n=>n.toFixed(2)).join(' / ')} m</p></div>}
    {compare&&<ReferenceCompare onClose={()=>setCompare(false)}/>}
    {help&&<div className="help-card"><button className="close" onClick={()=>setHelp(false)} aria-label="关闭操作指南">×</button><h3>场景操作</h3>{modes.map(m=><div key={m.id}><strong>{m.label}</strong><p>{m.tip}</p></div>)}<p>左侧地标可快速切换观察位置。右侧图层与剖切可以独立控制，点击构件查看 ID。</p></div>}
    <footer className="bottom-dock"><div className="mode-buttons" role="group" aria-label="摄影机模式">{modes.map(m=><button key={m.id} onClick={()=>{if(m.id==='fixed'){useCinema.setState({track:null,playing:false,height:0,pose:{time:0,position:[...liveCamera.position],target:[...liveCamera.target],focalLength:useCinema.getState().focalLength}})}state.setMode(m.id);if(m.id==='tour')startTrack(guide)}} aria-pressed={state.mode===m.id} className={state.mode===m.id?'selected':''}><span>{m.icon}</span>{m.label}</button>)}<button className="reset-button" onClick={state.reset} title="摄影机复位"><span>↺</span>复位</button></div><div className="control-tip">{mode.tip}</div></footer>
    <div className="status-bar"><span><i/> 本地运行</span><span>{allParts.length.toLocaleString()} 个构件 · 米制坐标</span><span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" style={{color:"inherit"}}>© OpenStreetMap contributors</a> · 非测绘</span></div>
  </main>
}
