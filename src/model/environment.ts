import type { Part } from './types'
import type { Vec3 } from '../config/scene'
import type { MaterialKey } from '../config/materials'

const parts:Part[]=[]
let id=0
function add(shape:Part['shape'],p:Vec3,size:Vec3,material:MaterialKey,extra:Partial<Part>={}){parts.push({id:`ENV.${String(++id).padStart(3,'0')}`,space:'ENV',layer:'environment',shape,position:p,size,material,...extra})}
// River runs across the forecourt; geometry is illustrative pending surveyed geospatial boundaries.
add('box',[0,-.68,-36],[130,1.2,91],'ground')
add('box',[0,-.84,24],[130,.32,30],'ground')
add('box',[0,-.36,13.4],[130,.08,7.8],'water')
for(const z of [9.3,17.45])add('box',[0,-.35,z],[130,.7,.46],'stone')
add('box',[0,.04,6],[105,.08,6.0],'paving')
add('box',[0,.04,20],[105,.08,4.7],'paving')
// The bridge is an offset candidate, since the frontal photograph shows an unobstructed water view.
add('box',[18,.14,13.4],[4.4,.36,8.6],'stone');for(const side of [-1,1]){add('box',[18+side*2.05,.48,13.4],[.2,.4,8.6],'stone')}
// Screen wall beyond river, in the documented relative south position.
add('box',[0,1.50,24],[12,3.0,.45],'neighbor');add('roof',[0,3.0,24],[12.75,.67,1.35],'roof',{meta:{hip:.04,upturn:.15}})
function house(x:number,z:number,w:number,d:number,h:number,turn=0){
  add('box',[x,h/2,z],[w,h,d],'neighbor',{rotation:[0,turn,0]})
  add('roof',[x,h,z],[w+.75,1.65,d+.7],'roof',{rotation:[0,turn,0],meta:{hip:.07,upturn:.25}})
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){const zc=z-d/2+(i+.5)*d/3;const ht=.52+(i===1?.55:0);add('box',[x+side*(w/2-.15),h+ht/2,zc],[.38,ht,d/3+.04],'neighbor');add('box',[x+side*(w/2-.15),h+ht+.06,zc],[.59,.12,d/3+.10],'ridge')}
  }
  add('box',[x,.95,z+d/2+.02],[1.05,1.85,.10],'woodLight');
  for(const q of [-1,1])add('box',[x+q*w*.27,h*.68,z+d/2+.05],[.9,1.1,.09],'woodLight')
}
for(const [x,z,w,d,h] of [[-17,-3,8,9,5.1],[-27,-3,8,10,5.5],[-37,-3,9,11,5.9],[17,-3,8,10,5.1],[27,-3,8,9,5.6],[37,-3,9,11,5.4],[-20,-18,8,11,5.3],[-31,-20,9,12,5.7],[26,-17,8,10,5.8],[37,-20,8,13,5.1],[-20,-49,9,10,5.3],[-31,-50,8,11,5.9],[32,-45,9,14,5.4],[-8,-64,10,10,5.2],[4,-64,10,10,5.4],[18,-62,8,12,6],[-18,27,8,9,5.2],[18,27,8,9,5.1],[-31,28,10,10,5.6],[31,28,10,10,5.8]])house(x,z,w,d,h)
for(const [x,z] of [[-44,6],[44,6],[-26,19],[27,19],[-42,-27],[41,-30],[-23,-59],[26,-60]]){add('cylinder',[x,1.25,z],[.26,2.5,.26],'woodLight');add('sphere',[x,3.0,z],[4.1,3.25,4.1],'plant')}
export const environmentParts=parts
