import { create } from 'zustand'

export const presets = {
  clear: {name:'自然晴天',time:'10:00',sun:3.1,sky:'#619ad2',horizon:'#dae6ed',light:'#fff3dd',diffuse:.84,fog:.00055,cloud:.12,wet:0,rain:0,dust:.006},
  mist: {name:'清晨薄雾',time:'06:25',sun:2.3,sky:'#9baebf',horizon:'#e6d8c5',light:'#ffdbac',diffuse:.55,fog:.0058,cloud:.28,wet:.12,rain:0,dust:.018},
  overcast: {name:'阴天',time:'11:00',sun:.24,sky:'#aab5bf',horizon:'#cdd1d0',light:'#eff3f4',diffuse:1.22,fog:.002,cloud:.94,wet:0,rain:0,dust:.001},
  rain: {name:'烟雨徽州',time:'10:30',sun:.12,sky:'#818f9d',horizon:'#aebbbc',light:'#d9e4ec',diffuse:1.0,fog:.0042,cloud:.98,wet:1,rain:1,dust:.001},
  clearing: {name:'雨后初晴',time:'15:45',sun:2.6,sky:'#81a8c5',horizon:'#d6ddda',light:'#fff0cc',diffuse:.86,fog:.0018,cloud:.58,wet:.77,rain:0,dust:.012},
  dusk: {name:'黄昏',time:'17:10',sun:2.25,sky:'#879ab6',horizon:'#e3c4ad',light:'#ffc18a',diffuse:.52,fog:.0016,cloud:.25,wet:0,rain:0,dust:.009},
  night: {name:'夜间',time:'21:30',sun:2.6,sky:'#19283d',horizon:'#364052',light:'#bdcee5',diffuse:.24,fog:.0013,cloud:.2,wet:0,rain:0,dust:0}
} as const
export type Weather = keyof typeof presets
export type Quality = 'low'|'realtime'|'high'|'film'
type Atmosphere={weather:Weather,date:string,time:string,quality:Quality,grade:number,focus:number,setWeather:(w:Weather)=>void}
export const useAtmosphere=create<Atmosphere>(set=>({
  weather:'clear',date:'2026-09-15',time:presets.clear.time,quality:'low',grade:0,focus:0,
  setWeather:weather=>set({weather,time:presets[weather].time})
}))