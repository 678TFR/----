import site from '../../data/geospatial/local.json'
import { sections } from './scene'
import { architectureParts } from '../model/architecture'

export const cameraConfig={fov:48,near:.08,far:3400,walkSpeed:3.2,flySpeed:12,lookSensitivity:.0035,eyeHeight:1.65}
const regions=[

  [-10.35,10.35,-8,0],[-10.35,10.35,-22,-8],[-10.35,10.35,-39,-22],[-10.35,10.35,-44,-39],[-10.35,10.35,-53.4,-44],
  [10.2,14.75,-33.7,-27.1],[-14.75,-10.2,-33.7,-27.1]
]
const arch=site.bridges[0].x
function creek(x:number){
  const i=site.stream.findIndex(p=>p[0]>=x)
  if(i<1)return Infinity
  const [a,b]=site.stream[i-1],[u,v]=site.stream[i]
  return -b-(x-a)*(v-b)/(u-a)
}
function street(x:number,z:number){
  const d=z-creek(x),span=Math.abs(d)
  if(x < -44||x>30)return false
  if(Math.abs(x-arch)<1.28&&span<site.archRun)return Math.abs(x-arch)<.66
  if(span<site.halfWidth+.27)return Math.abs(x-site.plankX)<.36
  if(d>0){
    if(d>7.9&&!(Math.abs(x)<16&&z<23.33))return false
    if(Math.abs(Math.abs(x)-10)<1.56&&Math.abs(z-21.3)<.52)return false
    return true
  }
  if(Math.abs(x)>12.15&&z<4.96&&Math.abs(x)<24)return false
  if(Math.abs(x)>=24&&z<5.2)return false
  return span<7.94||Math.abs(x)<12.15||z>=5.2
}
export function groundHeight(x:number,z:number){
  if(Math.abs(x)<=2.6&&z>=0&&z<=2.65)return sections.gate.floor*(1-z/2.65)
  if(z>0){
    const d=Math.abs(z-creek(x))
    if(Math.abs(x-arch)<.94)return site.archRise*Math.min(1,Math.max(0,(site.archRun-d)/3.8))
    return Math.abs(x-site.plankX)<.6&&d<4.5?.129:0
  }
  if(Math.abs(x)>6.75&&z<=-8&&z>=-22)return 1.08
  if(Math.abs(x)>6.75&&z<=-39&&z>=-44)return 1.68
  if(Math.abs(x)<1.30&&z<=-8&&z>=-20.6)return 1.028
  if(Math.abs(x)<1.30&&z<=-39&&z>=-43.05)return 1.62
  if(z>=-20.6)return .95
  if(z>=-22)return .95+.6*(-20.6-z)/1.4
  if(z>=-43.05)return 1.55
  if(z>=-44)return 1.55+.3*(-43.05-z)/.95
  return 1.85
}
const blockers=architectureParts.filter(p=>p.collision&&(p.shape==='box'||p.shape==='cylinder'))
export function walkAllowed(x:number,z:number){
  const ax=Math.abs(x)
  if(ax>.94&&ax<2.2&&Math.abs(z+.39)<.32)return false
  if(Math.abs(ax-2.73)<.4&&Math.abs(z+.4)<.66)return false
  if(Math.abs(ax-2.694)<.29&&z>0&&z<2.68)return false
  if(Math.abs(ax-8.68)<.28&&((z< -22.34&&z> -28.87)||(z< -31.58&&z> -38.8)))return false
  if(Math.abs(x+4.48)<1.55&&Math.abs(z+7.21)<.48)return false
  if(ax>1.10&&Math.abs(z+38.65)<.34)return false
  if(Math.abs(z+38.28)<.47&&[3.4,6.2,9.6].some(v=>Math.abs(ax-v)<.47))return false
  if(z<=0&&Math.abs(ax-10.83)<.46&&Math.abs(z+30.225)>1.28)return false
  if(Math.abs(ax-2.02)<.27&&Math.abs(z+44.8)<.78)return false
  if(Math.abs(x-3.8)<1.09&&Math.abs(z+19)<1.09)return false
  if(Math.abs(ax-5.6)<1.62&&Math.abs(z+35.8)<.72)return false
  if(Math.abs(ax-4.6)<1.72&&Math.abs(z+51.5)<.73)return false
  if(Math.abs(ax-2.02)<.26&&(Math.abs(z+.9)<.775||Math.abs(z+8.2)<.775))return false
  if(z>0 ? !street(x,z) : !regions.some(([x0,x1,z0,z1])=>x>=x0+.04&&x<=x1-.04&&z>=z0-.06&&z<=z1+.06))return false
  const radius=.20,base=groundHeight(x,z)
  return !blockers.some(p=>{
    const [px,py,pz]=p.position,[w,h,d]=p.size
    if(py-h/2>base+1.85||py+h/2<base+.1)return false
    return Math.abs(x-px)<w/2+radius&&Math.abs(z-pz)<d/2+radius
  })
}
