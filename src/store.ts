import { create } from 'zustand'
import {useCinema} from './config/cinema'
import { layers,type Layer } from './config/scene'
export type MaterialMode='pbr'|'grey'
export type CameraMode='orbit'|'fly'|'walk'|'fixed'|'tour'
type State={space:string;setSpace:(space:string)=>void;inspect:(id:string)=>void;materialMode:MaterialMode;setMaterialMode:(mode:MaterialMode)=>void;mode:CameraMode;landmark:string;viewRevision:number;visible:Record<Layer,boolean>;section:boolean;sectionPosition:number;selected:string|null;setMode:(mode:CameraMode)=>void;go:(id:string)=>void;reset:()=>void;toggle:(layer:Layer)=>void;toggleSection:()=>void;setSection:(v:number)=>void;select:(id:string|null)=>void}
const inspectionWalk:Record<string,string>={'mat-wall':'M01','mat-roof':'M01','mat-carving':'M03','mat-paving':'creek','mat-timber':'M03'}
const initial=Object.fromEntries(layers.map(l=>[l.id,true])) as Record<Layer,boolean>
export const useSceneStore=create<State>(set=>({
 space:'all',setSpace:space=>set({space}),inspect:id=>set(s=>({mode:'orbit',landmark:'part:'+id,viewRevision:s.viewRevision+1})),
 materialMode:'pbr',setMaterialMode:(materialMode)=>set({materialMode}),
 mode:'orbit',landmark:'overview',viewRevision:0,visible:initial,section:false,sectionPosition:1.2,selected:null,
 setMode:(mode)=>{if(mode!=='tour'&&mode!=='fixed')useCinema.setState({track:null,playing:false,pose:null});set(s=>({mode,landmark:mode==='walk'?(inspectionWalk[s.landmark]??(s.landmark==='M06'?'M03':s.landmark)):s.landmark,viewRevision:s.viewRevision+1}))},
 go:(landmark)=>{useCinema.setState({track:null,playing:false,pose:null});set(s=>({landmark,mode:(landmark==='M06'&&s.mode==='walk')||s.mode==='tour'?'orbit':s.mode,viewRevision:s.viewRevision+1,selected:null}))},
 reset:()=>{useCinema.setState({track:null,playing:false,pose:null,height:0,aspect:0,focalLength:35});set(s=>({mode:'orbit',landmark:'overview',viewRevision:s.viewRevision+1,selected:null,space:'all'}))},
 toggle:(layer)=>set(s=>({visible:{...s.visible,[layer]:!s.visible[layer]}})),toggleSection:()=>set(s=>({section:!s.section})),setSection:(sectionPosition)=>set({sectionPosition}),select:(selected)=>set({selected})
}))


