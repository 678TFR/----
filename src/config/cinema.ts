import {create} from 'zustand'
import type {Vec3} from './scene'
import type {Weather} from './weather'
import data from '../../data/rendering/camera-tracks.json'
export type Keyframe={time:number;position:Vec3;target:Vec3;focalLength:number}
export type Track={id:string;name:string;weather:Weather;walk:boolean;keys:Keyframe[]}
export const tracks=data as Track[]
export const guide:Track={id:'guide',name:'中轴自动导览',weather:'clear',walk:true,keys:[
 {time:0,position:[0,1.65,6],target:[0,3,-2],focalLength:24},
 {time:10,position:[0,2.6,-6],target:[0,3,-14],focalLength:24},
 {time:22,position:[0,2.7,-18],target:[0,4,-28],focalLength:24},
 {time:36,position:[0,3.2,-32],target:[0,4,-42],focalLength:24},
 {time:47,position:[0,3.2,-43],target:[0,4,-51],focalLength:24},
 {time:54,position:[0,3.5,-50],target:[0,4,-53],focalLength:24}
]}
type Cinema={focalLength:number;height:number;ev:number;aperture:number;aspect:number;track:Track|null;playing:boolean;time:number;custom:Keyframe[];pose:Keyframe|null}
export const useCinema=create<Cinema>(()=>({focalLength:35,height:0,ev:0,aperture:.00018,aspect:0,track:null,playing:false,time:0,custom:[],pose:null}))
export function startTrack(track:Track,playing=true){useCinema.setState({track,playing,time:0,focalLength:track.keys[0].focalLength,height:0,pose:null})}
export function sampleTrack(track:Track,time:number):Keyframe{
 const keys=track.keys
 const index=Math.max(0,keys.findIndex(k=>k.time>=time))
 const a=keys[Math.max(0,index-1)],b=keys[index]
 if(time>=keys.at(-1)!.time)return keys.at(-1)!
 const t=a===b?0:(time-a.time)/(b.time-a.time)
 const u=t*t*(3-2*t)
 const lerp=(x:Vec3,y:Vec3)=>x.map((v,i)=>v+(y[i]-v)*u) as Vec3
 return {time,position:lerp(a.position,b.position),target:lerp(a.target,b.target),focalLength:a.focalLength+(b.focalLength-a.focalLength)*u}
}
export const liveCamera={position:[0,0,0] as Vec3,target:[0,0,-1] as Vec3,fov:48,aspect:1,quaternion:[0,0,0,1] as [number,number,number,number]}
